#!/usr/bin/env node
/* Turns a jet sheet, tools/jets/<id>.json, into src/aircraft/<id>/index.js.

     node tools/build-jet.mjs                 every jet that has a sheet
     node tools/build-jet.mjs f16c            just one
     node tools/build-jet.mjs --check         fail if any is out of date
     node tools/build-jet.mjs --boxes f16c    where everything goes, for tools/draw-jet.py

   What a sheet holds is described in tools/jets/README.md. How the jet behaves is
   written by hand in src/aircraft/<id>/systems.js. */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url), at = p => new URL(p, ROOT);
const args = process.argv.slice(2), only = args.filter(a => a[0] !== '-');
const sheets = () => readdirSync(at('tools/jets')).filter(f => /^[a-z0-9]+\.json$/.test(f)).map(f => f.slice(0, -5)).filter(id => !only.length || only.includes(id));

/* ---------------- where a control is, and how big ----------------
   x and y in a sheet are the middle of the thing. */
export const LOOKS = { sw: 'toggle', knob: 'knob', push: 'push', lamp: 'lamp', lever: 'lever' };
export function geometry(c) {
  const look = c.look || LOOKS[c.kind], k = (c.size || 1) * 1.4, side = c.axis === 'x';
  let w, h;
  if (look === 'toggle') [w, h] = [46 * k, 84 * k];
  else if (look === 'guard') [w, h] = [54 * k, 100 * k];
  else if (look === 'knob' || look === 'wheel') w = h = 2 * (c.r || (look === 'wheel' ? 44 : 34)) + 8;
  else if (look === 'push') [w, h] = c.r ? [2 * c.r + 6, 2 * c.r + 6] : [c.w || 56, c.h || 48];
  else if (look === 'lamp') [w, h] = [c.w || 92, c.h || 40];
  else if (look === 'lever') [w, h] = [c.w || 72, (c.len || 120) + (c.grip || 48)];
  else if (look === 'pull') [w, h] = [c.w || 120, c.h || 60];
  else throw new Error(`${c.id}: no such look as ${look}`);
  if (side) [w, h] = [h, w];
  return { look, x: Math.round(c.x - w / 2), y: Math.round(c.y - h / 2), w: Math.round(w), h: Math.round(h) };
}
export function anglesOf(c) {
  if (c.angles) return c.angles;
  const n = c.states.length, step = Math.min(n === 2 ? 90 : 45, 270 / Math.max(1, n - 1));
  return c.states.map((_, i) => Math.round((i - (n - 1) / 2) * step));
}

/* ---------------- rows ----------------
   A panel may list what is on it, `rows: [["battSw","genL"],["engFeed"]]`, and it is spread
   out to fit, with room for the lettering. "-" leaves a gap, and { "id":…, "dx":…, "dy":… }
   nudges one. What has an x and a y of its own stays where it is. */
const across = (s, px) => Math.max(...String(s).split(/[|\n]/).map(l => l.length)) * px * .46;
function room(o) {
  if (o.type) {                                           // an instrument
    const under = o.plate ? 30 : 0;
    return o.r && !o.w ? { l: o.r + 9, r: o.r + 9, t: o.r + 9, b: o.r + 9 + under } : { l: o.w / 2 + 16, r: o.w / 2 + 16, t: o.h / 2 + 16, b: o.h / 2 + 16 + under };
  }
  const g = geometry({ ...o, x: 0, y: 0 }), px = o.markSize || 16, side = o.axis === 'x';
  const out = { l: g.w / 2 + 3, r: g.w / 2 + 3, t: g.h / 2 + 3, b: g.h / 2 + 3 };
  out.t += { toggle: 9 * (o.size || 1), guard: 10 * (o.size || 1), lever: 16, pull: 12 }[g.look] || 0;      // it stands up, and leans over what is above it
  const word = s => String((o.marks || {})[s] ?? (o.lab || {})[s] ?? s.toUpperCase()).split(' \u00b7 ')[0];
  const marked = o.marks !== false && !['push', 'lamp'].includes(o.kind) && g.look !== 'pull';
  if (marked && ['knob', 'wheel'].includes(g.look)) {
    anglesOf(o).forEach((a, i) => { const w = across(word(o.states[i]), px), x = Math.sin(a * Math.PI / 180), y = -Math.cos(a * Math.PI / 180), R = g.w / 2 + 5;
      if (x > .35) out.r = Math.max(out.r, x * R + w + 3); else if (x < -.35) out.l = Math.max(out.l, -x * R + w + 3); else { out.l = Math.max(out.l, w / 2); out.r = Math.max(out.r, w / 2); }
      if (y < 0) out.t = Math.max(out.t, -y * R + px * .8); else out.b = Math.max(out.b, y * R + px * .8); });
  } else if (marked && side) out.t += px + 2;
  else if (marked) out.r += Math.max(...o.states.map(s => across(word(s), px))) + 2;
  if (o.plate) {
    const n = String(o.plate).split('|').length * (o.plateSize || 18) * 1.05 + 5, w = across(o.plate, o.plateSize || 18) / 2 + 3;
    if (o.plateAt === 'below') out.b += n; else out.t += n;
    out.l = Math.max(out.l, w); out.r = Math.max(out.r, w);
  }
  return out;
}
export function place(J) {
  const all = Object.fromEntries([...J.controls, ...(J.gauges || [])].map(o => [o.id, o])), bad = [];
  for (const v of J.views) for (const p of v.panels || []) {
    const rows = (p.rows || []).map(r => r.map(i => typeof i === 'string' ? { id: i } : i).map(i => {
      const o = all[i.id];
      if (i.id !== '-' && !o) { bad.push(`${v.id} ${p.title || 'panel'}: nothing called ${i.id}`); return null; }
      if (o) { o.view = v.id; }
      return { ...i, o, m: o ? room(o) : { l: (i.w || 40) / 2, r: (i.w || 40) / 2, t: 0, b: 0 } };
    }).filter(Boolean));
    if (!rows.length) continue;
    const pad = p.pad ?? 12, head = p.title ? p.titleAt === 'bottom' ? 0 : 24 : 0, foot = p.title && p.titleAt === 'bottom' ? 24 : 0;
    const x0 = p.x + pad, x1 = p.x + p.w - pad, y0 = p.y + pad + head, y1 = p.y + p.h - pad - foot;
    const tall = rows.map(r => Math.max(...r.map(i => i.m.t)) + Math.max(...r.map(i => i.m.b))), spareY = (y1 - y0 - tall.reduce((a, b) => a + b, 0)) / rows.length;
    if (spareY < -1) bad.push(`${v.id} ${p.title || 'panel'}: the rows need ${Math.ceil(-spareY * rows.length)} px more height`);
    let y = y0;
    rows.forEach((r, k) => {
      const wide = r.reduce((a, i) => a + i.m.l + i.m.r, 0), spare = (x1 - x0 - wide) / r.length;
      if (spare < -1) bad.push(`${v.id} ${p.title || 'panel'}, row ${k + 1}: needs ${Math.ceil(-spare * r.length)} px more width`);
      const mid = y + spareY / 2 + Math.max(...r.map(i => i.m.t));
      let x = x0;
      for (const i of r) {
        const cx = x + spare / 2 + i.m.l; x += spare + i.m.l + i.m.r;
        if (!i.o) continue;
        const X = Math.round(cx + (i.dx || 0)), Y = Math.round(mid + (i.dy || 0)), corner = i.o.type && !(i.o.r && !i.o.w);
        i.o.x = corner ? X - i.o.w / 2 : X; i.o.y = corner ? Y - i.o.h / 2 : Y;
      }
      y += tall[k] + spareY;
    });
  }
  return bad;
}

const q = v => JSON.stringify(v);
let complain = () => {};
const sound = (v, args) => { try { new Function('own', 'nextOf', 'waitFor', 'slowTo', args, `return (${v}\n)`); } catch (e) { complain(`"${v}" is not code (${e.message}); words want quotes round them`); } return v; };
const fn = (v, args = 'S') => `${args} => (${sound(v, args)})`;
const words = v => String(v).toUpperCase();

/* a row of a radio menu may have `when`, code: it is only there while that holds. `at` beside `title`, code: the page it opens on, '' for the first */
const menuCode = M => `{${Object.entries(M || {}).map(([id, m]) => `${q(id)}:{${Object.entries(m).map(([p, v]) => `${q(p)}:${Array.isArray(v) ? `[${v.map(r => r.when ? `${q({ ...r, when: undefined }).slice(0, -1)},"when":${fn(r.when, 's')}}` : q(r)).join(',')}]` : p === 'at' ? fn(v, 's') : q(v)}`).join(',')}}`).join(',')}}`;

function build(id) {
  const J = JSON.parse(readFileSync(at(`tools/jets/${id}.json`), 'utf8')), bad = [];
  const say = m => bad.push(m);
  complain = say;
  const draft = args.includes('--draft'), shots = {};
  if (J.photo) {
    /* a jet on photos: where each thing is was measured, one file for each picture, tools/jets/<id>/<view>.json:
       { "controls":{ "battSw":{ "box":[x,y,w,h], "angles":[…] } }, "gauges":["rpm",…] } */
    let spare = 0;
    for (const v of J.views) {
      const f = at(`tools/jets/${id}/${v.id}.json`);
      shots[v.id] = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { controls: {}, gauges: [] };
      for (const [k, m] of Object.entries(shots[v.id].controls)) { const c = J.controls.find(x => x.id === k); if (!c) say(`${v.id}: no control called ${k}`); else if (c.view !== v.id) say(`${v.id}: ${k} belongs to ${c.view}`); else Object.assign(c, m); }
    }
    for (const c of J.controls) if (!c.tray && !c.box) { if (!draft) say(`${c.id}: not measured in ${c.view}`); c.box = [40 + spare % 30 * 60, 1010 - Math.floor(spare++ / 30) * 60, 50, 50]; }
    J.gauges = Object.entries(shots).flatMap(([view, m]) => m.gauges.map(g => ({ id: g, view })));
  } else place(J).forEach(say);
  const C = Object.fromEntries(J.controls.map(c => [c.id, c]));
  const G = Object.fromEntries((J.gauges || []).map(g => [g.id, g]));
  const views = new Set(J.views.map(v => v.id));
  if (Object.keys(C).length !== J.controls.length) say('two controls share an id');

  /* ---------------- controls ---------------- */
  const controls = J.controls.map(c => {
    const o = { id: c.id };
    if (c.tray) Object.assign(o, { tray: true, place: c.tray });
    else {
      if (!views.has(c.view)) { say(`${c.id}: on no panel, and no view called ${c.view}`); return ''; }
      if (!J.photo && (!Number.isFinite(c.x) || !Number.isFinite(c.y))) { say(`${c.id}: in no row, and no x and y`); return ''; }
      const g = J.photo ? { x: c.box[0], y: c.box[1], w: c.box[2], h: c.box[3] } : geometry(c);
      Object.assign(o, { view: c.view, x: g.x, y: g.y, w: g.w, h: g.h });
      if (g.x < 8 || g.y < 8 || g.x + g.w > 1912 || g.y + g.h > 1072) say(`${c.id}: off the picture`);
    }
    o.kind = c.kind; o.name = c.name;
    if (c.kind !== 'lamp') {
      if (!(c.states && c.states.length > 1)) say(`${c.id}: needs two states or more`);
      o.states = c.states;
      o.lab = Object.fromEntries((c.states || []).map(s => [s, c.lab && c.lab[s] !== undefined ? c.lab[s] : c.kind === 'push' && s === 'out' ? '\u2014' : c.kind === 'push' && s === 'in' ? 'PRESSED' : words(s)]));
      o.init = c.init ?? c.states[0];
      if (!c.states.includes(o.init)) say(`${c.id}: starts at ${o.init}, which it does not have`);
      if (c.kind === 'knob' && !c.tray) o.angles = anglesOf(c);
      if (o.angles && o.angles.length !== c.states.length) say(`${c.id}: one angle for each state`);
    }
    for (const k of ['axis', 'latch', 'spring', 'sets', 'color', 'reverse', 'pb', 'beside']) if (c[k] !== undefined) o[k] = c[k];
    let s = q(o).slice(0, -1);
    if (c.watch) s += `,"watch":${/^\w+$/.test(c.watch) ? q(c.watch) : fn(c.watch, 's')}`;
    if (c.holdFor) s += `,"holdFor":${typeof c.holdFor === 'number' ? c.holdFor : fn(c.holdFor, 's')}`;
    for (const k of ['live', 'says']) if (c[k]) s += `,"${k}":${fn(c[k], 's')}`;
    if (c.beside && !G[c.beside]) say(`${c.id}: stands beside ${c.beside}, and there is no such display`);
    return '  ' + s + '},';
  });

  /* ---------------- instruments ---------------- */
  const KIND = { dial: 'dial', altimeter: 'altimeter', climb: 'climb', horizon: 'horizon', compass: 'compass', digits: 'digits', captions: 'captions', screen: 'screen', hud: 'hud' };
  const gauges = J.photo ? [] : (J.gauges || []).map(g => {
    if (!KIND[g.type]) { say(`${g.id}: no such instrument as ${g.type}`); return ''; }
    if (!views.has(g.view)) say(`${g.id}: no view called ${g.view}`);
    const { type, on, value, page, hands, pages, note, ...rest } = g;
    let s = q(rest).slice(0, -1);
    if (on) s += `,on:${fn(on)}`;
    if (value) s += `,value:${fn(value)}`;
    if (page) s += `,page:${fn(page)}`;
    if (note) s += `,note:${fn(note)}`;
    if (hands) s += `,hands:[${hands.map(h => q({ ...h, value: undefined }).slice(0, -1) + (Object.keys(h).length > 1 ? ',' : '') + `value:${fn(h.value)}}`).join(',')}]`;
    if (pages) s += `,pages:{${Object.entries(pages).map(([k, p]) => `${q(k)}:${q({ ...p, rows: undefined }).slice(0, -1)}${Object.keys(p).filter(x => x !== 'rows').length ? ',' : ''}${p.rows ? `rows:${fn('[' + p.rows.map(r => `[${q(r[0])}${r[1] !== undefined ? ',' + r[1] : ''}]`).join(',') + ']')}` : ''}}`).join(',')}}`;
    return `  ${KIND[type]}(${s}}),`;
  });

  /* ---------------- checklists ---------------- */
  const procs = J.procedures.map(p => {
    const setup = p.setup || { kind: 'cold' }, wrong = setup.sw || {};
    for (const [k, v] of Object.entries(wrong)) if (!C[k] || !C[k].states.includes(v)) say(`${p.id} setup: ${k} has no ${v}`);
    if (!views.has(p.view || J.views[0].id)) say(`${p.id}: no view called ${p.view}`);
    const meta = { id: p.id, crew: p.crew || 'pilot', phase: p.phase, name: p.name, view: p.view || J.views[0].id };
    if (p.brief) meta.brief = p.brief; else say(`${p.id}: no brief, the line under its name in the menu`);
    if (p.variant) meta.variant = p.variant;
    if (p.fight) meta.fight = p.fight;
    if (p.group) meta.group = p.group;
    if (p.keep) meta.keep = p.keep;
    if (p.scramble) meta.scramble = p.scramble;
    meta.ending = p.ending;
    if (!p.ending || !p.ending.title) say(`${p.id}: no ending`);
    const steps = p.steps.map((s, i) => {
      for (const k of ['when', 'wait', 'first', 'way', 'say']) if (s[k]) sound(s[k], 's');
      const w = `${p.id} #${i + 1}`, want = Object.entries(s.want || {});
      for (const [k, v] of want) if (!C[k]) say(`${w}: no control ${k}`); else if (!C[k].states || !C[k].states.includes(v)) say(`${w}: ${k} has no ${v}`);
      const ids = want.map(([k]) => k), buttons = ids.filter(k => C[k] && C[k].kind === 'push' && !C[k].latch || C[k] && C[k].spring);
      if (buttons.length > 1 || buttons.length && buttons[0] !== ids[ids.length - 1]) say(`${w}: a button or a sprung switch lets go again, so one to a step, and last`);
      const look = [].concat(s.look || []);
      for (const k of look.concat(s.ctx || [])) if (!C[k] && !G[k]) (draft && J.photo ? () => {} : say)(`${w}: nothing called ${k}`);
      const lookViews = [...new Set(look.map(k => (C[k] || G[k] || {}).view).filter(Boolean))];
      if (lookViews.length > 1) say(`${w}: looks at two pictures at once, ${lookViews.join(' and ')}`);
      const o = { n: i + 1, g: s.g, t: s.t };
      if (s.note) o.note = s.note;
      if (s.key) o.key = s.key;
      if (s.fly) o.fly = s.fly;
      if (look.length) o.look = look;
      if (s.keeps) o.keeps = s.keeps;
      if (s.together) o.together = true;
      if (s.hold !== undefined) o.hold = s.hold;
      if (typeof s.how === 'string') o.how = s.how;
      const first = ids[0] || s.at || look[0];
      const on = C[first] || G[first];
      if (on && on.view) o.view = on.view;
      const ctx = [...new Set([...(s.ctx || []), ...ids.slice(1)])];
      if (ctx.length) o.ctx = ctx;
      let t = '    ' + q(o).slice(0, -1);
      if (s.call) {
        if (!J.menus || !Object.values(J.menus.ground || {}).flat().concat(Object.values(J.menus.pilot || {}).flat()).some(r => r && r.act === s.call)) say(`${w}: no menu has ${s.call}`);
        const menu = Object.values((J.menus || {}).ground || {}).flat().some(r => r && r.act === s.call) ? 'ground' : 'pilot';
        t += `,"tgt":"comms:${menu}","done":s => ${s.when || `!!s.call.${s.call}`}`;
      } else if (ids.length) {
        t += ids.length > 1 ? `,"tgt":s => nextOf(s,[${want.map(([k, v]) => `['${k}','${v}']`).join(',')}])` : `,"tgt":"${ids[0]}"`;
        const done = want.map(([k, v]) => `s.sw.${k}==='${v}'`).join(' && ') + (s.when ? ` && (${s.when})` : '');
        t += `,"done":s => ${done}`;
      } else if (s.when) t += `${s.at ? `,"tgt":"${s.at}"` : look.length ? `,"tgt":"${look[0]}"` : ''},"done":s => !!(${s.when})`;
      else {
        t += (s.at || look[0]) && !s.fly ? `,"tgt":"${s.at || look[0]}","ack":true` : ',"ack":true';
        if (!s.fly && !look.length) say(`${w}: a check needs something to look at`);
      }
      if (s.fly && !look.length && !ids.length) say(`${w}: a flown step needs the dial it is flown by, in look`);
      if (s.wait) t += `,"wait":s => ${s.wait}`;
      if (s.first) t += `,"first":s => ${s.first}`;
      if (s.say) t += `,"how":s => ${s.say}`;
      if (s.still || s.way) t += `,"way":function(s){return ${s.still ? 'this.wait(s)?" ":' : ''}${s.way || '""'}}`;                       // while it waits nothing is to be pressed, whatever its title says
      return t + '},';
    });
    const kind = setup.kind || 'cold';
    const over = `sim => sys.ready(sim, ${q(kind)}, ${q(wrong)}, ${q(setup.air || {})})`;
    return `  { meta:${q(meta)},\n` + (kind === 'cold' ? '' : `    setup:${over},\n`) + `    steps:[\n${steps.join('\n')}\n  ] },`;
  });

  for (const [k, v] of Object.entries(J.scramble || {})) if (!C[k] || !C[k].states.includes(v)) say(`scramble: ${k} has no ${v}`);
  for (const p of J.procedures) for (const k of p.scramble || []) if (!(k in (J.scramble || {}))) say(`${p.id}: ${k} is not in scramble`);

  const used = [...new Set((J.gauges || []).map(g => KIND[g.type]).filter(Boolean))].sort();
  const boards = J.photo ? J.views.map(v => v.id).filter(v => existsSync(at(`src/aircraft/${id}/instruments/${v}.js`))) : [];
  const grips = existsSync(at(`src/aircraft/${id}/grips.js`));      // the stick and the throttle as pictures
  const js = `/* Written by tools/build-jet.mjs from tools/jets/${id}.json. Do not edit. */
import { nextOf, waitFor, slowTo } from '../kit/systems.js';
${J.photo ? boards.map(v => `import { gauges as ${v}Gauges } from './instruments/${v}.js';`).join('\n') : `import { ${used.join(', ')} } from '../kit/dials.js';`}
import * as own from './systems.js';
import { parts } from './parts.js';
${grips ? "import { grips } from './grips.js';\n" : ''}
const { sys } = own;
const controls = [
${controls.join('\n')}
];
const gauges = [${J.photo ? boards.map(v => `...${v}Gauges`).join(', ') : `
${gauges.join('\n')}
`}];
const procedures = [
${procs.join('\n')}
];
sys.know(controls);

export default {
  id:${q(id)}, name:${q(J.name)},${J.short ? ` short:${q(J.short)},` : ''} source:${q(J.source)}, pictures:${q(J.pictures || '')}, ${J.photo ? 'kit:true' : 'kit:true, drawn:true'},
  views:${q(J.views.map(v => ({ id: v.id, crew: v.crew || 'pilot', label: v.label, src: `assets/${id}/${v.id}-${v.rev || 1}.jpg` })))},
  sharedViews:{},
  controls, gauges, parts, procedures,${grips ? ' grips,' : ''}
  initState:sys.initState, onChange:sys.onChange, tick:sys.tick, insPct:sys.insPct, radio:sys.radio, hear:sys.hear, seeker:sys.seeker, marks:sys.marks,
  sound:${q(J.sound ? { ...J.sound, why: undefined } : null)},
  start:${J.start ? `{ ${Object.entries(J.start).map(([k, v]) => `${k}:${v}`).join(', ')} }` : 'null'},
  menus:${J.menus && menuCode(J.menus)},
  kneeboard:${q({ pages: J.kneeboard })},
  scramble:${q(J.scramble || {})},
  strip:[
${(J.strip || []).map(([k, v]) => `    { k:${q(k)}, read:s => ${v} },`).join('\n')}
  ],
  cautions:${q(J.cautions || [])},
};
`;
  if (draft) J.photo && process.env.JET_NOTES && bad.forEach(b => console.log('note ' + b));
  return { J, js, bad };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  if (args.includes('--boxes')) {
    const { J } = build(only[0]);
    console.log(JSON.stringify({ ...J, procedures: undefined, kneeboard: undefined, controls: J.controls.map(c => c.tray ? c : { ...c, box: geometry(c), angles: c.kind === 'knob' ? anglesOf(c) : undefined }) }));
  } else {
    let wrong = 0;
    for (const id of sheets()) {
      const { js, bad } = build(id), out = at(`src/aircraft/${id}/index.js`);
      const stale = !existsSync(out) || readFileSync(out, 'utf8') !== js;
      if (args.includes('--check')) { if (stale) bad.push('out of date: node tools/build-jet.mjs ' + id); }
      else if (!bad.length && stale) { mkdirSync(at(`src/aircraft/${id}/`), { recursive: true }); writeFileSync(out, js); if (!existsSync(at(`src/aircraft/${id}/parts.js`))) writeFileSync(at(`src/aircraft/${id}/parts.js`), 'export const parts = {};\n'); }
      console.log(`  ${bad.length ? 'FAIL' : 'PASS'}  ${id}: the jet sheet${bad.length ? '' : ' and its code'}`);
      bad.forEach(b => console.log('          ' + b));
      wrong += bad.length;
    }
    process.exit(wrong ? 1 : 0);
  }
}
