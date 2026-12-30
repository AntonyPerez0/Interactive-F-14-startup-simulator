/* The stick and the throttle as pictures: is every switch where the picture has it, and can every
   place it goes to be pressed? What it looks like in the page: tools/look-grips.mjs.
   node tests/grips.mjs [aircraft] */
import { readFileSync } from 'node:fs';
import { aircraft } from '../src/aircraft/registry.js';
import { createGrips } from '../src/core/grips.js';
import { legend, placard } from '../src/core/howto.js';

let failed = 0;
const ok = (label, bad) => { console.log((bad.length ? '  FAIL  ' : '  PASS  ') + label.padEnd(64) + bad.join('; ')); if (bad.length) failed++; };
/* width and height of a lossy or extended webp */
const size = f => { const b = readFileSync(new URL('../' + f, import.meta.url)), k = b.toString('latin1', 12, 16);
  return k === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : k === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [0, 0]; };
/* as much of a page as the pictures want */
globalThis.window = globalThis.window || {};
const el = (tag, cls = '', more = {}) => {
  const names = new Set(cls.split(' ').filter(Boolean)), n = { tag, children: [], dataset: {}, attrs: {}, offsetWidth: 0, style: { setProperty() {} }, parentNode: null,
    classList: { add: c => names.add(c), contains: c => names.has(c), toggle: (c, on) => on ? names.add(c) : names.delete(c) },
    appendChild(c) { c.parentNode = n; n.children.push(c); return c; }, setAttribute(k, v) { n.attrs[k] = v; }, getBoundingClientRect: () => ({ width: 0 }), ...more };
  return n;
};
const DIR = /^(nn?|ss?|ee?|ww?|c)$/;

for (const ac of aircraft.filter(a => a.grips && (!process.argv[2] || a.id === process.argv[2]))) {
  console.log('\n' + ac.name + ': stick and throttle\n' + '-'.repeat(40));
  const control = id => ac.controls.find(c => c.id === id), seen = {}, all = [];
  for (const g of ac.grips) {
    const [x0, y0, x1, y1] = g.crop, [w, h] = size(g.src), bad = [];
    if (Math.abs(w / h - (x1 - x0) / (y1 - y0)) > .01) bad.push(`${g.src} is ${w}x${h}, not ${x1 - x0}x${y1 - y0}`);
    ok(`${g.name}: the picture is what was measured`, bad);
    for (const [key, at] of Object.entries(g.at)) {
      const own = control(key), more = Object.entries(at.with || {}).map(([id, d]) => [id, [].concat(d)[0]]);
      all.push({ g, key, at, own });
      [own && key, ...more.map(m => m[0])].filter(Boolean).forEach(id => (seen[id] = seen[id] || []).push(key));
    }
  }
  const each = f => all.flatMap(a => { const r = f(a); return r ? [`${a.key}: ${r}`] : []; });
  ok('every ring is inside its picture', each(({ g: { crop: [x0, y0, x1, y1] }, at }) => at.x - at.r * .6 < x0 || at.x + at.r * .6 > x1 || at.y - at.r * .6 < y0 || at.y + at.r * .6 > y1 ? 'outside' : ''));
  ok('every one is a control no photo shows', each(({ at, own }) => (own ? !own.tray && 'in a photo' : !at.with && 'no such control') || Object.keys(at.with || {}).filter(id => !(control(id) || {}).tray).join(', ')));
  ok('and is there once', Object.entries(seen).filter(([, k]) => k.length > 1).map(([id, k]) => `${id} on ${k.join(' and ')}`));
  ok('a hat has every place it goes to, but the one it springs back to', each(({ at, own }) => own && own.states.length > 2 &&
    own.states.filter(s => !(at.to || {})[s] && !(own.spring && s === own.init)).join(', ')));
  ok('and so has another control on the same hat', each(({ at }) => Object.entries(at.with || {}).filter(([id, d]) => { const c = control(id); if (!c) return true;
    return typeof d === 'object' && !Array.isArray(d) ? c.states.some(s => !d[s] && !(c.spring && s === c.init)) || Object.keys(d).some(s => !c.states.includes(s)) : c.states.length > 2; }).map(([id]) => id).join(', ')));
  ok('a hat goes only where it can, and no two places are one', each(({ at, own }) => {
    const dirs = [...Object.values(at.to || {}), ...Object.values(at.with || {}).flatMap(d => typeof d === 'object' && !Array.isArray(d) ? Object.values(d) : [].concat(d)[0])];
    return Object.keys(at.to || {}).filter(s => !own || !own.states.includes(s)).join(', ') || dirs.filter((d, i) => !DIR.test(d) || dirs.indexOf(d) !== i).join(', ');
  }));
  /* and put together, as the page does */
  const G = createGrips({ ac, el, legend, placard }), mine = ac.controls.filter(c => c.tray && G.of(c.id)), nodes = {}, row = el('div');
  const levers = G.build(mine, row, nodes), inside = n => n === row || !!n.parentNode && inside(n.parentNode);
  ok('every one of them is on its picture, once', mine.filter(c => levers.filter(l => l.c === c).length !== 1 || !inside(nodes['tray:' + c.id])).map(c => c.id));
  ok('a step that wants one opens it and rings the place to press', levers.flatMap(l => (l.kind === 'modes' ? l.c.states.filter(s => !((l.c.spring || l.c.kind === 'push') && s === l.c.init)) : [null]).filter(s => {
    G.leave(''); const n = G.cue(l, s === null ? -1 : l.c.states.indexOf(s)), k = n.dataset;
    return !inside(n) || (l.hat.gate ? !l.hat.isOpen : false) || (s === null ? k.tray !== l.c.id : k.lever !== l.c.id || k.to !== s);
  }).map(s => l.c.id + (s ? ' ' + s : ''))));
  ok('who shuts it has shut it, and the next step shuts what it opened', levers.filter(l => l.hat.gate).filter(l => {
    G.leave(''); G.cue(l, 0); const was = l.hat.isOpen; G.open(null); const ring = G.cue(l, 0) === l.hat.ring && !l.hat.isOpen;
    G.leave(''); G.cue(l, 0); G.leave('somethingElse'); return !(was && ring && !l.hat.isOpen);
  }).map(l => l.c.id));
  ok('its own places are only given to one with more than two, or one that has another on its hat', each(({ at, own }) => at.to && own && own.states.length < 3 && !at.with && 'two places: it is worked by the ring'));
}
console.log(failed ? `\n${failed} FAILURE(S)\n` : '\nEverything on the stick is where it belongs\n');
process.exit(failed ? 1 : 0);
