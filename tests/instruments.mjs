/* ============================================================
   THE INSTRUMENTS · every dial and display, through every checklist.

   An instrument is three small functions, and each can go wrong only in some
   state of the jet: a needle at NaN is not drawn at all, a display that throws
   goes blank. So every procedure is worked from end to end, and at each moment
   every instrument is asked for its data, its words and its picture. The canvas
   is a stand-in that draws nothing and refuses what a browser would swallow.
   ============================================================ */
import { existsSync, readFileSync } from 'node:fs';
import { createSim } from '../src/core/sim.js';
import { aircraft } from '../src/aircraft/registry.js';
import { flyTo } from '../src/core/flight.js';
import { placeLabel } from '../src/core/labels.js';
import { student } from './kit.mjs';

let bad = 0;
const ok = (m, cond, note = '') => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${m.padEnd(56)} ${note}`);
  if (!cond) bad++;
};
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

/* ---------------- a canvas that only checks ---------------- */
const NUMBERS = new Set(['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect',
  'quadraticCurveTo', 'bezierCurveTo', 'fillRect', 'strokeRect', 'clearRect', 'translate', 'rotate', 'scale',
  'transform', 'setTransform', 'fill', 'stroke', 'clip', 'setLineDash', 'drawImage', 'fillText', 'strokeText']);
const flat = a => a.flatMap(v => Array.isArray(v) ? flat(v) : [v]);
function pen() {
  let depth = 0;
  const own = { canvas: { width: 1, height: 1 },
    save() { depth++; }, restore() { if (--depth < 0) throw new Error('restore() without save()'); },
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), measureText: s => ({ width: String(s).length * 6 }),
    globalAlpha: 1 };
  const gradient = name => (...a) => {
    if (a.some(v => !Number.isFinite(v))) throw new Error(name + '(' + a.join() + ')');
    return { addColorStop(at, colour) { if (!(at >= 0 && at <= 1) || /NaN|undefined/.test(colour)) throw new Error('addColorStop(' + at + ', ' + colour + ')'); } };
  };
  own.createLinearGradient = gradient('createLinearGradient');
  own.createRadialGradient = gradient('createRadialGradient');
  return new Proxy(own, {
    get(t, k) {
      if (k === 'depth') return depth;
      if (k in t) return t[k];
      if (!NUMBERS.has(k)) throw new Error('a canvas has no ' + String(k));
      return (...a) => {
        const all = flat(a);
        if (all.some(v => v === undefined || Number.isNaN(v) || Math.abs(v) === Infinity || /NaN|undefined/.test(typeof v === 'string' ? v : '')))
          throw new Error(k + '(' + all.map(v => typeof v === 'object' ? 'image' : v).join() + ')');
      };
    },
    set(t, k, v) {
      if (v === undefined || v !== v || (typeof v === 'string' && /NaN|undefined/.test(v))) throw new Error(k + ' = ' + v);
      t[k] = v; return true;
    },
  });
}
globalThis.document ??= { baseURI: 'http://x/', createElement: () => ({ width: 0, height: 0, getContext: pen }) };

/* What draw() is given to lay its cut-outs with. One that is not on the sheet is
   simply not drawn in the browser, which looks like a needle that fell off. */
const cutouts = art => {
  const need = (kind, name) => { if (!art || !art[kind][name]) throw new Error('no cut-out called ' + name); };
  const sane = o => { for (const [k, v] of Object.entries(o)) if (v !== undefined && !Number.isFinite(v)) throw new Error(k + ' = ' + v); };
  return {
    face: name => need('faces', name),
    put: (name, how = {}) => { need('sprites', name); sane(how); },
    cut: name => need('sprites', name),
    within: (name, fn) => { need('sprites', name); fn(); },
    drum: (name, at, box, n = 10) => { need('sprites', name); sane({ at, x: box[0], y: box[1], w: box[2], h: box[3], n }); },
    has: name => !!(art && (art.sprites[name] || art.faces[name])),
  };
};

/* every number in what data() returns, however deep */
function holes(v, at = '') {
  if (v === undefined || (typeof v === 'number' && !Number.isFinite(v)) || (typeof v === 'string' && /NaN|undefined/.test(v))) return at || 'it';
  if (v && typeof v === 'object') for (const k in v) { const h = holes(v[k], at + '.' + k); if (h) return h; }
  return '';
}

/* ---------------- working a procedure ----------------
   Not a proof that it can be finished, other suites are that. This one is after
   the states you pass through on the way. */
function work(ac, proc, look) {
  const sim = createSim(ac);
  sim.S.rioSeat = proc.meta.crew === 'rio';
  proc.setup?.(sim);
  const S = sim.S, L = proc.steps, has = id => ac.controls.find(c => c.id === id && c.states);
  let done = 0;
  const run = seconds => { for (let i = 0; i < seconds * 4; i++) sim.tick(0.25); };
  look(S, 'at the start');
  L.forEach((step, i) => {
    const met = () => { try { return !!(step.done && step.done(S)); } catch (e) { return false; } };
    flyTo(S, L, i);
    for (const m of String(step.done || '').matchAll(/\.sw\.(\w+)\s*===\s*['"]([^'"]+)['"]/g)) {
      if (has(m[1]) && has(m[1]).states.includes(m[2])) { sim.set(m[1], m[2]); run(.5); }
    }
    for (let n = 0; n < 24 && !met(); n++) {
      const t = typeof step.tgt === 'function' ? step.tgt(S) : step.tgt;
      if (!has(t) || (typeof step.tgt === 'string' && n >= has(t).states.length)) break;
      sim.click(t, 1);
      for (let q = 0; q < 24 && !met(); q++) run(.5);          // some take a while to answer
      look(S, 'step ' + (i + 1));
    }
    const menu = typeof step.tgt === 'string' && step.tgt.startsWith('comms:') && ac.menus[step.tgt.slice(6)];
    if (menu) for (const m of Array.isArray(menu) ? menu : Object.values(menu).flat())
      if (m && m.act && !met()) { ac.radio(sim, m.act); run(1); }
    // what a radar track needs is a press on the glass
    if (!met()) for (const g of ac.gauges) for (const h of g.hits ? g.hits(S) : []) if (!met() && ac.hook) { ac.hook(sim, h.id); run(.5); }
    look(S, 'step ' + (i + 1));
    for (let n = 0; n < (step.ack || step.fly ? 3 : 60) && !(n > 2 && met()); n++) { run(n < 4 ? 2 : 10); look(S, 'step ' + (i + 1)); }
    if (step.ack || met()) done++;
  });
  return done;
}

console.log('\nInstruments');
console.log('-----------');

const worker = read('sw.js');
const onlyJet = process.argv[2];
for (const ac of aircraft.filter(a => !onlyJet || a.id === onlyJet)) {
  console.log('\n' + ac.name);
  const G = ac.gauges, views = new Set(ac.views.map(v => v.id));
  const list = (a, f = g => g.id) => a.slice(0, 5).map(f).join(', ');

  const old = G.filter(g => g.kind !== 'inst');
  ok('all of them are instruments, none of an older kind', G.length > 0 && !old.length, list(old, g => g.id + ' ' + g.kind) || G.length + ' of them');
  const part = G.filter(g => ['data', 'draw'].concat(g.deco ? [] : ['read']).some(k => typeof g[k] !== 'function'));
  ok('each has its data, its drawing and its words', !part.length, list(part));
  const nameless = G.filter(g => !g.deco && !(g.name && g.name.trim()));
  ok('each has a name', !nameless.length, list(nameless));
  const off = G.filter(g => !views.has(g.view) || ![g.x, g.y, g.w, g.h].every(Number.isFinite) || g.w <= 0 || g.h <= 0 || g.x < 0 || g.y < 0 || g.x + g.w > 1920 || g.y + g.h > 1080);
  ok('each is on one of the photos, inside the frame', !off.length, list(off));
  const ids = G.map(g => g.id).concat(ac.controls.map(c => c.id)), twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  ok('no name is used twice, by a switch either', !twice.length, twice.join(', '));
  const decor = new Set(G.filter(g => g.deco).map(g => g.id));
  const aimed = [];
  ac.procedures.forEach(p => p.steps.forEach((s, i) => { for (const t of [s.tgt].concat(s.ctx || [])) if (decor.has(t)) aimed.push(p.meta.id + ' #' + (i + 1)); }));
  ok('no step points at a picture you cannot point at', !aimed.length, aimed.join(', '));

  const sheets = [...new Set(G.map(g => g.art && g.art.src).filter(Boolean))];
  const missing = sheets.filter(s => !existsSync(new URL('../' + s, import.meta.url)));
  ok('every sheet of cut-outs is on the disk', !missing.length, missing.join(', ') || sheets.length + ' sheets');
  const uncached = sheets.filter(s => !worker.includes(s));
  ok('and the service worker knows of it', !uncached.length, uncached.join(', ') || 'yes');

  /* ---------------- through every checklist ---------------- */
  const faults = new Map(), seen = new Map(G.map(g => [g.id, new Set()])), last = new Map();
  const c = pen();
  const look = (S, where) => {
    for (const g of G) {
      const wrong = what => { if (!faults.has(g.id)) faults.set(g.id, `${g.id} ${where}: ${what}`); };
      try {
        const d = g.data(S), h = holes(d);
        if (h) wrong(`data${h} is not there`);
        if (g.read) {
          const w = g.read(S);
          // nothing to read is '', and then the label is the name alone
          if (typeof w !== 'string' || holes(w)) wrong(`reads "${w}"`);
          else seen.get(g.id).add(w);
        }
        const deep = c.depth, same = JSON.stringify(d);
        if (last.get(g.id) !== same) { last.set(g.id, same); g.draw(c, { ...d }, cutouts(g.art)); }      // as on the page: it is painted again only when what it shows has changed
        if (c.depth !== deep) wrong('save() without restore()');
        for (const t of g.hits ? g.hits(S) : [])
          if (holes(t) || t.x < g.x || t.y < g.y || t.x + t.w > g.x + g.w || t.y + t.h > g.y + g.h) wrong(`a track off the glass, ${JSON.stringify(t)}`);
      } catch (e) { wrong(e.message); }
    }
  };
  for (const p of ac.procedures) {
    faults.clear();
    const done = work(ac, p, (S, where) => look(S, where));
    ok(p.meta.name + (p.meta.crew ? ', ' + p.meta.crew : ''), !faults.size, [...faults.values()].slice(0, 4).join(' | ') || `${done} of ${p.steps.length} steps worked`);
  }
  /* If nothing about it ever changes it is not connected to anything. */
  const still = () => G.filter(g => g.read && !g.deco && seen.get(g.id).size < 2);
  /* what only comes when a drill is done right, as the picture of the hit does: by somebody who can */
  for (const p of still().length ? ac.procedures.filter(q => q.meta.phase === 'combat') : []) if (still().length) student(ac, p).run({ watch(S) { for (const g of still()) seen.get(g.id).add(g.read(S)); } });
  const stuck = still();
  ok('every one of them moves at some point', !stuck.length, list(stuck, g => `${g.id} "${[...seen.get(g.id)][0]}"`));

  /* ---------------- the flying ---------------- */
  const parkedWrong = [], flownWrong = [];
  let flown = 0;
  for (const p of ac.procedures) {
    const sim = createSim(ac);
    p.setup?.(sim);
    const air = sim.S.air;
    if (!p.steps.some(s => s.fly) && air.ias < 40 && (air.ias || Math.abs(air.alt - air.ground) > 1 || air.vs || air.bank)) parkedWrong.push(p.meta.id);
    let want = {};
    p.steps.forEach((s, i) => {
      // the levers where the step wants them: a jet that is not fit to land does not
      for (const [, id, to] of String(s.done).matchAll(/s\.sw\.(\w+)\s*===\s*'(\w+)'/g)) sim.S.sw[id] = to;
      if (!s.fly) return;
      want = { ...want, ...s.fly }; flown++;
      flyTo(sim.S, p.steps, i);
      for (let n = 0; n < 4 * 400; n++) sim.tick(0.25);
      const a = sim.S.air;
      const miss = [['ias', 3], ['alt', 15], ['hdg', 1]].filter(([k, by]) => want[k] !== undefined && Math.abs(a[k] - want[k]) > by);
      if (miss.length) flownWrong.push(`${p.meta.id} #${i + 1} ${miss.map(([k]) => k + ' ' + Math.round(a[k]) + ' not ' + want[k]).join(', ')}`);
    });
  }
  ok('a parked jet reads parked', !parkedWrong.length, parkedWrong.join(', '));
  ok('and a flown one gets to the numbers each step gives', flown > 0 && !flownWrong.length, flownWrong.slice(0, 3).join(' | ') || flown + ' steps');
}

/* ---------------- the page around them ---------------- */
console.log('\nOn the page');
{
  const node = () => {
    const n = { cls: new Set(), kids: [], attrs: {}, style: {}, dataset: {}, textContent: '',
      set className(v) { v.split(' ').forEach(c => n.cls.add(c)); },
      classList: { toggle: (c, on) => on ? n.cls.add(c) : n.cls.delete(c) },
      setAttribute: (k, v) => { n.attrs[k] = v; }, appendChild: k => { n.kids.push(k); return k; },
      querySelectorAll: () => [], getContext: pen, width: 0, height: 0 };
    return n;
  };
  globalThis.document = { baseURI: 'http://x/', createElement: node };
  const { mountInstrument, grown } = await import('../src/core/instruments.js');
  const base = { id: 'x', view: 'v', kind: 'inst', x: 10, y: 10, w: 100, h: 50, name: 'TEST', read: S => S.v + ' units' };

  let draws = 0;
  const a = mountInstrument({ ...base, data: S => ({ v: S.v }), draw: () => { draws++; } });
  a.render({ v: 1 }, 1); a.render({ v: 1 }, 1); a.render({ v: 1 }, 1);
  ok('it is painted once, not on every frame', draws === 1, draws + ' times');
  a.render({ v: 2 }, 1);
  ok('and again when it reads something else', draws === 2);
  ok('its label is its name and what it reads', a.node._val.textContent === 'TEST: 1 units', a.node._val.textContent);
  a.render({ v: 3 }, 1, { x: 500, y: 500, w: 100, h: 100 });
  ok('out of sight it is left alone', draws === 2);

  const log = console.error; let logged = 0; console.error = () => { logged++; };
  let broken = true;
  const b = mountInstrument({ ...base, data: S => { if (broken) throw new Error('no'); return { v: S.v }; }, draw: () => {} });
  let threw = false;
  try { b.render({ v: 1 }, 1); b.render({ v: 1 }, 1); } catch (e) { threw = true; }
  ok('one that throws does not stop the rest, and says so once', !threw && b.lost && logged === 1, logged + ' in the console');
  broken = false; b.render({ v: 1 }, 1);
  ok('and it comes back when it can', !b.lost && !b.node.cls.has('lost'));
  console.error = log;

  const d = mountInstrument({ ...base, read: undefined, deco: true, data: () => ({}), draw: () => {} });
  ok('a picture has no label and is not read out', !d.node._val && d.node.attrs['aria-hidden'] === 'true' && d.node.cls.has('deco'));

  const wide = mountInstrument({ ...base, w: 1000, h: 1000, data: () => ({}), draw: () => {} });
  wide.render({}, 5);
  const cv = wide.node.kids[0];
  ok('zoomed right in, a canvas stays a reasonable size', cv.width * cv.height <= 4.1e6, cv.width + 'x' + cv.height);

  const view = mountInstrument({ ...base, w: 1920, h: 1080, data: S => ({ v: S.v }), draw: () => {} }), sheet = view.node.kids[0];
  view.render({ v: 1 }, 1.115);
  ok('the view outside has the pixels the screen shows, and hardly more', sheet.width >= 1920 * 1.115 && sheet.width <= 1920 * 1.25, sheet.width + ' for ' + Math.round(1920 * 1.115));
  view.render({ v: 2 }, .6);
  ok('and far fewer when it is shown small', sheet.width >= 1920 * .6 && sheet.width <= 1920 * .75, sheet.width + ' for ' + 1920 * .6);

  /* how finely that view is painted on a machine that is slow: ms a frame as a function of how finely, for so many seconds */
  const { easing } = await import('../src/core/views.js');
  const played = (takes, secs = 12, moving = true) => { const ease = easing(); let fine = 1, pace = 16, now = 1000; for (const end = now + secs * 1000; now < end;) { const ms = takes(fine); pace += (ms - pace) * .1; now += ms; fine = ease(now, pace, moving); } return fine; };
  ok('at 60 and at 48 a second the view stays as sharp as it was', played(() => 16.7) === 1 && played(() => 21) === 1);
  ok('where fewer pixels help, it gets coarser until it keeps up', played(f => 8 + 30 * f * f) === .7, played(f => 8 + 30 * f * f));
  ok('and never coarser than half', played(f => 20 + 80 * f * f) > .45, played(f => 20 + 80 * f * f).toFixed(2));
  ok('where they do not help, it is sharp again', played(() => 33.3) === 1);
  ok('and a view that stands still is left alone', played(() => 50, 12, false) === 1);

  const [one] = grown([{ x: 100, y: 100, w: 10, h: 10 }], .3);
  ok('a track is big enough for a finger on a phone', one.w * .3 >= 23.9 && Math.abs(one.x + one.w / 2 - 105) < .1, (one.w * .3).toFixed(0) + 'px');
  const two = grown([{ x: 100, y: 100, w: 10, h: 10 }, { x: 130, y: 100, w: 10, h: 10 }], .3);
  ok('but never lies over the next one', two[0].x + two[0].w <= two[1].x);
  ok('and gives up room only on that side', two[0].x < 60 && two[0].h * .3 >= 31.9, `${(two[0].w * .3).toFixed(0)} by ${(two[0].h * .3).toFixed(0)} px`);

  /* A sheet that would not come is asked for again when the photo is next opened. */
  const asked = [];
  let up = false;
  globalThis.Image = class { set src(v) { asked.push(v); queueMicrotask(() => up ? this.onload() : this.onerror()); } };
  const soon = globalThis.setTimeout, settle = () => new Promise(r => soon(r, 0));
  globalThis.setTimeout = (fn, ms, ...a) => soon(fn, 0, ...a);
  const needle = { ...base, art: { src: 'needles.webp', sprites: {}, faces: {} }, data: S => ({ v: S.v }), draw: () => {} };
  const first = mountInstrument(needle);
  await settle(); await settle();
  const lost = first.lost;
  up = true;
  const second = mountInstrument(needle);
  await settle();
  second.render({ v: 1 }, 1);
  ok('needles that did not load are asked for again next time', lost && second.ready === true && !second.lost && asked.length === 3, asked.length + ' times');
  globalThis.setTimeout = soon;

  const seen = { x: 0, y: 0, w: 1920, h: 1080 }, box = { x: 900, y: 500, w: 40, h: 40 };
  const above = { x: 850, y: 440, w: 140, h: 50 };
  const at = placeLabel(box, { w: 120, h: 20 }, [above], seen, 6);
  ok('a name keeps off the instrument above it', at.y >= box.y + box.h || at.x >= box.x + box.w || at.x + 120 <= box.x, JSON.stringify(at));
  const edge = placeLabel({ x: 0, y: 0, w: 30, h: 30 }, { w: 200, h: 20 }, [], seen, 6);
  ok('and stays on the screen', edge.x >= 0 && edge.y >= 0);

  const core = ['views.js', 'instruments.js', 'app.js', 'style.css'].map(f => read('src/core/' + f)).join('\n');
  const left = core.match(/kind === '(tape|chip|needle|screen)'|insPanel|TAPE_CH|instrack|gchip|\btrk-|\.digi\b/g) || [];
  ok('nothing is left of the older kinds in the core', !left.length, left.join(', '));
}

console.log(bad ? `\n${bad} FAILURE(S)\n` : '\nInstrument checks passed\n');
process.exit(bad ? 1 : 0);
