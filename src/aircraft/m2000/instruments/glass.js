/* ============================================================
   MIRAGE 2000C · THE GLASS
   What is drawn with light, or counted on little wheels, and shows in more than one photo: the
   caution panel, the two lines and the lit keys of the PCN, the weapon panels PCA and PPA, the
   radar screen (VTB), the HUD (VTH), the radar warning scope, the radios, the lamps at the gear
   lever, PANNE, PC and DEMAR, the fuel flow, JAUG and DETOT, the strip of the angle of attack.
   A photo gives the corners of a thing; it is drawn on a flat sheet of its own and laid into
   them. What each shows comes from the systems file, as plain values.

   Nearly all of the photos were taken in the air, with a good deal alight. What is burned in is
   painted over in the color its dark window has in that photo (`GLASS`), lit or not, so nothing
   shows through. Every function also takes a `face`, the name of a clean cut-out in `art`: then
   that is laid down first and nothing is painted over it, only what is lit is added. The HUD,
   with a landscape behind it, needs one. `clean: true` says that the photo's own window is dark already.

   Corners are top left, top right, bottom left, bottom right, in photo pixels, read off each photo
   at three to eight times its size; where a photo shows only a part of a thing they lie outside it.
   `clip` is the part that can be seen, where something stands in front.
   ============================================================ */
import * as own from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
const GREEN = '#34da58', GLOW = 'rgba(0,120,30,.8)', WHEEL = '#e2e1da', HUDGREEN = 'rgba(112,255,190,.95)';

/* ---------------- laying a flat sheet into a photo ----------------
   in pieces, each with the lie of its own middle, because a canvas knows no perspective */
function homography([[x0, y0], [x1, y1], [x3, y3], [x2, y2]], w, h) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const at = (x, y) => { const u = x / w, v = y / h, z = g * u + k * v + 1; return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z]; };
  const lie = (x, y) => { const z = g * x / w + k * y / h + 1, [X, Y] = at(x, y), m = [(a - X * g) / z / w, (d - Y * g) / z / w, (b - X * k) / z / h, (e - Y * k) / z / h]; return [...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y]; };
  return { at, lie };
}
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
function lay(c, q, w, h, paint) { c.save(); c.transform(...homography(q, w, h).lie(w / 2, h / 2)); paint(c); c.restore(); }
/* a finished picture, with a margin of `past` round it, in n by n pieces. They overlap, and what lies over the edge of one is the same picture, so no seam shows */
function spread(c, q, w, h, img, past = 0, n = 7) {
  const m = homography(q, w, h), k = img.width / (w + 2 * past), over = w / 500, wide = w + 2 * past, high = h + 2 * past;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = Math.max(0, wide / n * i - over) - past, y = Math.max(0, high / n * j - over) - past, X = Math.min(wide, wide / n * (i + 1) + over) - past, Y = Math.min(high, high / n * (j + 1) + over) - past, P = [[x, y], [X, y], [X, Y], [x, Y]].map(p => m.at(...p)), U = P.map(p => p[0]), V = P.map(p => p[1]);
    if (Math.max(...U) < 0 || Math.max(...V) < 0 || Math.min(...U) > W || Math.min(...V) > H) continue;
    c.save(); c.transform(...m.lie((x + X) / 2, (y + Y) / 2)); c.drawImage(img, (x + past) * k, (y + past) * k, (X - x) * k, (Y - y) * k, x, y, X - x, Y - y); c.restore();
  }
}
/* a sheet to draw on out of sight; nothing where there is no canvas */
const canvas = (w, h) => { if (typeof document === 'undefined') return null; const v = document.createElement('canvas'); v.width = w; v.height = h; return v.getContext && v.getContext('2d') ? v : null; };
const four = q => [q[0], q[1], q[3], q[2]];                                 // round the edge
const frame = (pts, by = 2) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X) - by)), y = Math.max(0, Math.floor(Math.min(...Y) - by));
  return { x, y, w: Math.min(W, Math.ceil(Math.max(...X) + by)) - x, h: Math.min(H, Math.ceil(Math.max(...Y) + by)) - y }; };
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
const spot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const middle = q => [0, 1].map(k => q.reduce((n, p) => n + p[k], 0) / q.length);
/* A button sinks under the finger, and the page does that to its cut-out by itself (parts.js). What is lit in it has to go along: is
   the one that has the middle of q going in? One that stays in counts too. A lamp that fills the cap is shaded with it; `words` on it keep their light */
const pushed = q => { if (typeof document === 'undefined' || !document.querySelectorAll) return 0; const [x, y] = middle(q);
  for (const { style: b } of document.querySelectorAll('.part.button.in')) { const l = x - parseFloat(b.left), t = y - parseFloat(b.top); if (l > 0 && t > 0 && l < parseFloat(b.width) && t < parseFloat(b.height)) return 1; } return 0; };
function sunk(c, q, on, paint, words) {
  if (!on) return paint();
  const [x, y] = middle(q); c.save(); c.translate(x, y + .6); c.scale(.93, .93); c.translate(-x, -y); paint(); if (!words) { c.fillStyle = 'rgba(0,0,0,.28)'; path(c, four(q)); c.fill(); } c.restore();
}
const record = (g, name, edge, rest, by) => ({ id: g.id, view: g.view, kind: 'inst', name: g.name || name, deco: g.deco, art: g.art, ...frame(edge, by), ...rest });
/* The photo `fight` (tools/instruments/m2000/hud-photo.py) is two of the others in one, so what they have measured holds there too: its glass and the top of its panel are
   those of `hud`, .92 as big, its main panel is that of `main`, seen flat. `lie` is how the main panel lies round a place, for a dial that has a drawing of its own */
const MAIN = [.514843, -.0867454, 457.389, .00543073, .39623, 736.046, 1.692e-5, -9.71147e-5];
export const SEAT = {
  hud: ([x, y]) => [x * .92 + 76.8, (y - 54) * .92],
  main: ([x, y]) => { const [a, b, u, d, e, v, g, k] = MAIN, z = g * x + k * y + 1; return [(a * x + b * y + u) / z, (d * x + e * y + v) / z]; },
  lie: (x, y) => { const [a, b, , d, e, , g, k] = MAIN, z = g * x + k * y + 1, [X, Y] = SEAT.main([x, y]), m = [(a - X * g) / z, (d - Y * g) / z, (b - X * k) / z, (e - Y * k) / z]; return [...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y]; },
};
/* everything of `s` that is a place, taken there; `more` is what is not, or is better otherwise */
const seen = (to, s, more) => { const go = v => !Array.isArray(v) ? v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, go(q)])) : v : v.length === 2 && typeof v[0] === 'number' ? to(v) : v.map(go); return { ...go(s), ...more }; };
const rect = (x, y, X, Y) => [[x, y], [X, y], [x, Y], [X, Y]];

/* ---------------- letters made of strokes ----------------
   on a grid 4 wide and 6 high, two figures to a point: the radar screen and the HUD. A has a round top there and 1 a foot;
   a point, a colon and a degree are little rings */
const STROKES = {
  A: '060110304146 0343', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110', 1: '112026 1636', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '300444 3236', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '-': '1333', '\u2013': '0343', '+': '0343 2125', '/': '0640', ',': '2516', '*': '2026 0343 0145 0541', "'": '2021', '%': '0640', '\u03b1': '4125150402112145', '|': '2026', '(': '30212536', ')': '10212516', '=': '0242 0444',
};
/* x, y is the middle of the word, or of its first or last letter; w and h of a letter and p from one to the next. Wider than `most`, and it is squeezed */
const RINGS = { '.': [[2, 5.5]], ':': [[2, 1.6], [2, 4.4]], '\u00b0': [[2, 1]], '%': [[.8, 1], [3.2, 5]] };
function words(c, s, x, y, { w = 5, h = 8.7, p = w * 1.3, ink, align = 'center', thick = h * .14, box, most } = {}) {
  s = String(s);
  if (most && p * (s.length - 1) + w > most) { const k = most / (p * (s.length - 1) + w); w *= k; p *= k; }
  const x0 = align === 'left' ? x : align === 'right' ? x - p * (s.length - 1) : x - p * (s.length - 1) / 2;
  if (ink) c.strokeStyle = ink;
  c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  [...s].forEach((ch, i) => { const X = x0 + i * p - w / 2, Y = y - h / 2; for (const [u, v] of RINGS[ch] || []) { const r = w * (ch === '\u00b0' ? .25 : ch === '%' ? .15 : .11); c.moveTo(X + u * w / 4 + r, Y + v * h / 6); c.arc(X + u * w / 4, Y + v * h / 6, r, 0, 7); } for (const run of (STROKES[ch] || '').split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6); });
  c.stroke();
  if (box) { const b = Math.max(44, p * s.length + 8); c.strokeRect(x0 + p * (s.length - 1) / 2 - b / 2, y - 8.7, b, 17.4); }
}
/* the letters printed on the lights, thinner and rounder */
const PRINT = {
  A: 'M0,6L2,0L4,6M.8,4L3.2,4', B: 'M0,0L0,6L2.2,6C4.5,6 4.5,2.9 2.2,2.9L0,2.9M2.2,2.9C4.1,2.9 4.1,0 2.2,0L0,0', C: 'M4,1.2C3,-.6 0,-.5 0,3C0,6.5 3,6.6 4,4.8', D: 'M0,0L0,6L1.6,6C4.9,6 4.9,0 1.6,0L0,0', E: 'M3.6,0L0,0L0,6L3.6,6M0,2.9L3.2,2.9', F: 'M3.6,0L0,0L0,6M0,2.9L3.1,2.9',
  G: 'M4,1.2C3,-.6 0,-.5 0,3C0,6.6 3.2,6.7 4,4.8L4,3.3L2.3,3.3', H: 'M0,0L0,6M4,0L4,6M0,2.9L4,2.9', I: 'M2,0L2,6', J: 'M3.2,0L3.2,4.4C3.2,6.5 .2,6.5 .2,4.3', K: 'M0,0L0,6M3.8,0L0,3.7M1.3,2.5L4,6', L: 'M.2,0L.2,6L3.6,6', M: 'M0,6L0,0L2,4.4L4,0L4,6', N: 'M0,6L0,0L4,6L4,0', O: 'M2,0C-.7,0 -.7,6 2,6C4.7,6 4.7,0 2,0',
  P: 'M0,6L0,0L2.2,0C4.6,0 4.6,3.3 2.2,3.3L0,3.3', R: 'M0,6L0,0L2.2,0C4.6,0 4.6,3.3 2.2,3.3L0,3.3M2,3.3L4,6', S: 'M3.8,1.1C3,-.4 .2,-.4 .2,1.5C.2,3.3 4,2.7 4,4.5C4,6.5 .8,6.5 0,4.8', T: 'M0,0L4,0M2,0L2,6', U: 'M0,0L0,4C0,6.7 4,6.7 4,4L4,0', V: 'M0,0L2,6L4,0', W: 'M-.3,0L1,6L2,1.4L3,6L4.3,0', X: 'M0,0L4,6M4,0L0,6', Y: 'M0,0L2,3L4,0M2,3L2,6', Z: 'M0,0L4,0L0,6L4,6',
  0: 'M2,0C-.7,0 -.7,6 2,6C4.7,6 4.7,0 2,0', 1: 'M1.2,1L2.2,0L2.2,6', 2: 'M.2,1.7C.3,-.6 3.8,-.6 3.7,1.8C3.6,3 1.4,4.4 .1,6L3.8,6', 5: 'M3.6,0L.7,0L.3,2.8C1.6,1.7 4,2.2 4,4C4,6.3 .8,6.7 0,4.9', '/': 'M0,6L4,0', '-': 'M.6,3L3.4,3', 7: 'M0,0L4,0L1.4,6', '.': 'M.4,5.9L.6,6.1', 3: 'M.4,0L3.6,0L1.9,2.4C4.5,2.3 4.5,6 2,6C.9,6 .2,5.5 0,4.7', 4: 'M2.9,6L2.9,0L0,4.4L4,4.4', 6: 'M3,0L.5,3.2M4,4.1C4,6.7 0,6.7 0,4.1C0,1.6 4,1.6 4,4.1', 8: 'M2,0C-.1,0 -.1,2.7 2,2.7C4.1,2.7 4.1,0 2,0M2,2.7C-.7,2.7 -.7,6 2,6C4.7,6 4.7,2.7 2,2.7', 9: 'M4,1.9C4,4.4 0,4.4 0,1.9C0,-.6 4,-.6 4,1.9M3.5,2.8L1,6', m: 'M0,6L0,2.4M0,3.4C.5,2.2 2,2.2 2,3.4L2,6M2,3.4C2.5,2.2 4,2.2 4,3.4L4,6', n: 'M.4,6L.4,2.4M.4,3.6C.9,2.1 3.6,2.1 3.6,3.8L3.6,6', '\u221d': 'M4.6,.8C2.6,.8 2,5.2 .6,5.2C-1,5.2 -1,.8 .6,.8C2,.8 2.6,5.2 4.6,5.2',
};
for (const k in PRINT) PRINT[k] = PRINT[k].match(/[MLC][^MLC]*/g).map(t => [{ M: 'moveTo', L: 'lineTo', C: 'bezierCurveTo' }[t[0]], t.slice(1).match(/-?[\d.]+/g).map(Number)]);
/* words that shine: `under` is the darker color they fade into, a little wider than the letters */
function shine(c, s, x, y, o, ink, under) { const a = c.globalAlpha; c.globalAlpha = a * .5; c.strokeStyle = under; print(c, s, x, y, { ...o, thick: o.thick * 1.75 }); c.globalAlpha = a; glow(c); c.strokeStyle = ink; print(c, s, x, y, o); }
const SLIM = { I: .3, 1: .5, '.': .24, L: .9, ' ': .7, M: 1.12, W: 1.2, '-': .8 };
/* x, y the middle of the word; the letters are as wide as they need */
function print(c, s, x, y, { w, h, gap = w * .42, thick = h * .13, most }) {
  const wide = ch => (SLIM[ch] || 1) * w; let all = [...s].reduce((n, ch) => n + wide(ch) + gap, -gap), k = most && all > most ? most / all : 1;
  let at = x - all * k / 2; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  for (const ch of s) { const v = wide(ch), slim = ch === 'I' || ch === '1'; for (const [f, p] of PRINT[ch] || []) c[f](...p.map((u, i) => i % 2 ? y + (u - 3) * h / 6 : at + k * (slim ? v / 2 + (u - 2) * w / 4 : u * v / 4))); at += (v + gap) * k; }
  c.stroke();
}

export { print as letters };

/* ---------------- figures on little wheels ---------------- painted, white, thin and round, on a grid 4 wide and 6 high */
const FIGURE = {
  0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); }, 1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(2.9, 6); c.lineTo(2.9, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(3, 0); c.lineTo(.5, 3.2); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); },
  8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.5, 2.8); c.lineTo(1, 6); },
};
function figure(c, n, x, y, w, h, ink = WHEEL, thick = h * .13) { if (!FIGURE[n]) return; c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); FIGURE[n](c); c.restore(); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.stroke(); }

/* the color of a dark window, laid over what is burned in, its edge soft */
const grow = (q, by) => { return q.map(([u, v], i) => { const a = q[i ^ 1], b = q[i ^ 2], la = Math.hypot(u - a[0], v - a[1]), lb = Math.hypot(u - b[0], v - b[1]); return [u + (u - a[0]) / la * by + (u - b[0]) / lb * by, v + (v - a[1]) / la * by + (v - b[1]) / lb * by]; }); };
function pane(c, q, ink, soft = 1.2) { c.save(); c.fillStyle = ink; c.globalAlpha *= .4; path(c, four(grow(q, soft * 1.9))); c.fill(); c.globalAlpha /= .4; path(c, four(grow(q, soft * .8))); c.fill(); c.restore(); }
/* one thing on a long sheet, with the lie of its own place */
const put = (c, m, x, y, paint) => { c.save(); c.transform(...m.lie(x, y)); paint(c); c.restore(); };
const rgb = a => `rgb(${a.join()})`;
const glow = (k, on, by) => { k.shadowColor = on || 'transparent'; k.shadowBlur = on ? by : 0; };

/* ---------------- figures and letters made of bars ----------------
   seven bars for the figures of the PCN, the fuel flow and the PPA; sixteen for the words of the PCA. a A top, b c right,
   d D bottom, e f left, g G middle, i l the post, h j k m the slanting ones */
const BAR = { a: [0, 0, .5, 0], A: [.5, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, .5, 1], D: [.5, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, .5, .5], G: [.5, .5, 1, .5], h: [0, 0, .5, .5], i: [.5, 0, .5, .5], j: [1, 0, .5, .5], k: [0, 1, .5, .5], l: [.5, .5, .5, 1], m: [1, 1, .5, .5] };
const SEVEN = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' }, LONG = { a: [0, 0, 1, 0], d: [0, 1, 1, 1], g: [0, .5, 1, .5] };
const SIXTEEN = { E: 'aAefgdD', N: 'bcefhm', V: 'efjk', A: 'aAbcefgG', B: 'aAbcdDilG', D: 'aAbcdDil', F: 'aAefg', G: 'aAcdDefG', L: 'dDef', M: 'bcefhj', O: 'aAbcdDef', P: 'aAbefgG', R: 'aAbefgGm', T: 'aAil', 0: 'aAbcdDefjk', 3: 'aAbcdDgG', 5: 'aAcdDfgG' };
function bars(k, s, x, y, w, h, { ink = GREEN, thick = h * .1, gap = thick * .85, table = SEVEN, lean = 0 } = {}) {      // x, y the middle of a figure
  k.strokeStyle = ink; k.lineCap = 'round'; k.beginPath();
  for (const b of table[s] || '') { const [u, v, U, V] = table === SEVEN && LONG[b] || BAR[b], Y = y + (v - .5) * h, X = x + (u - .5) * w - lean * (Y - y), dy = (V - v) * h, dx = (U - u) * w - lean * dy, l = Math.hypot(dx, dy), e = Math.min(.42, gap / l); k.moveTo(X + dx * e, Y + dy * e); k.lineTo(X + dx * (1 - e), Y + dy * (1 - e)); }
  const a = k.globalAlpha, halo = k.shadowColor; k.lineWidth = thick * .8; k.stroke(); k.shadowColor = 'transparent';
  for (const [by, on] of [[2.1, .11], [1.8, .14], [1.5, .2], [1.2, .36], [.85, 1]]) { k.globalAlpha = a * on; k.lineWidth = thick * by; k.stroke(); }      // its edges are soft
  k.globalAlpha = a; k.shadowColor = halo;
}
/* and letters made of dots, five by seven, for the radios */
const GRID = { F: ['11111', '1', '1', '1111', '1', '1', '1'], P: ['1111', '10001', '10001', '1111', '1', '1', '1'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'], Q: ['0111', '10001', '10001', '10001', '10101', '1001', '01101'], S: ['01111', '1', '1', '0111', '00001', '00001', '1111'], V: ['10001', '10001', '10001', '10001', '10001', '0101', '001'], D: ['1111', '10001', '10001', '10001', '10001', '10001', '1111'], L: ['1', '1', '1', '1', '1', '1', '11111'], G: ['0111', '10001', '1', '10111', '10001', '10001', '0111'], E: ['11111', '1', '1', '1111', '1', '1', '11111'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  0: ['0111', '10001', '10011', '10101', '11001', '10001', '0111'], 1: ['001', '011', '001', '001', '001', '001', '0111'], '*': ['', '0101', '001', '11111', '001', '0101', ''] };
function dotted(k, s, x, y, p, w, h, ink = GREEN, fat = 14.5) {                          // x, y the middle of the first letter, p from one to the next
  k.fillStyle = ink; const r = Math.max(.42, h / fat);
  [...s].forEach((ch, i) => (GRID[ch] || []).forEach((row, v) => [...row].forEach((b, u) => { if (b === '1') spot(k, x + i * p + (u / 4 - .5) * w, y + (v / 6 - .5) * h, r); })));
}
/* a counter: the middles of its first and last wheel, what it says, how wide and high a figure is. For the wheels in the dials of other files too.
   `glass` is the color behind them, for a photo that has other figures there. Big ones are painted fat, as on the HSI */
export function counter(c, s, a, b, w, h, { ink = WHEEL, glass, lean = 0, thick } = {}) {
  if (thick && h >= 20) thick = Math.max(thick, h * .165);
  const n = s.length; [...s].forEach((t, i) => { const f = n > 1 ? i / (n - 1) : 0, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; c.save(); c.translate(x, y); c.transform(1, 0, -lean, 1, 0, 0);
    if (glass) { c.fillStyle = glass; c.save(); c.globalAlpha *= .5; c.fillRect(-w * .84, -h * .78, w * 1.68, h * 1.56); c.restore(); c.fillRect(-w * .72, -h * .7, w * 1.44, h * 1.4); }
    figure(c, t, 0, 0, w, h, ink, thick); c.restore(); });
}

/* ============================================================
   THE CAUTION PANEL      cautPanel({ id, view, name, deco, face, art })
   Five columns of windows, `rows` as many as they have, green and dark in all the photos. Lit ones are yellow or red with
   black letters, brightest in the middle (pages 28 and 74).
   ============================================================ */
const at4 = (x, y, k, P) => P.map(([u, v]) => [x + u / k, y + v / k]);       // read off an enlargement: its corner, how many times
export const PANELS = {
  caut: { glass: [52, 77, 65], q: [[[62, 343], [268, 262], [148, 1600], [368, 1535]], [[365, 262], [555, 185], [455, 1640], [660, 1580]], [[650, 158], [838, 97], [745, 1535], [940, 1480]], [[938, 73], [1112, 20], [1015, 1440], [1210, 1372]], [[1205, 134], [1375, 92], [1265, 1198], [1450, 1145]]].map(P => at4(690, 560, 5, P)) },
  nav: { glass: [45, 54, 49], q: [[[433, -56], [498, -72], [478, 252], [539, 224]], [[531, -86], [581, -105], [565, 256], [626, 228]], [[608, -124], [667, -147], [649, 214], [708, 186]], [[702, -157], [751, -183], [730, 176], [790, 150]], [[780, -156], [837, -179], [801, 103], [862, 80]]] },
  pit: { glass: [58, 71, 64], q: [[[193, 273], [297, 268], [120, 705], [235, 700]], [[317, 264], [429, 259], [235, 750], [343, 745]], [[452, 262], [559, 259], [370, 748], [475, 745]], [[580, 262], [702, 260], [505, 748], [605, 745]], [[716, 328], [825, 326], [640, 692], [738, 690]]].map(P => at4(1300, 520, 6, P)) },
};
const bits = (S, l) => l.map(([k]) => k && S.caution[k] ? 1 : 0).join('');
function caption(c, m, i, word, red, small) {
  const y = i * 40 + 6.5, h = 28, X = 5, w = 90, P = [[X, y], [X + w, y], [X, y + h], [X + w, y + h]].map(p => m.at(...p));
  lay(c, P, w, h, k => {
    const f = k.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * .56);
    (red ? ['#ffd06a', '#ff7436', '#e02a14'] : ['#fffbd0', '#ffe45a', '#eb9a14']).forEach((v, n) => f.addColorStop(n / 2, v));
    k.fillStyle = f; glow(k, red ? 'rgba(255,50,20,.75)' : 'rgba(255,190,40,.75)', small ? 2 : 9); k.fillRect(0, 0, w, h); glow(k);
    k.strokeStyle = red ? '#4a0a04' : '#2c1c02'; print(k, word, w / 2, h / 2, { w: 10.4, h: 18, thick: small ? 2.6 : 2.1, gap: 4.6, most: 78 });
  });
}
export const cautPanel = g => { const s = PANELS[g.view], M = s.q.map((q, u) => homography(q, 100, own.PANEL[u].length * 40)), flat = own.PANEL.flat(); return record(g, 'CAUTION PANEL', s.q.flat().map(([x, y]) => [Math.max(0, x), Math.max(0, y)]), {
  data: S => ({ on: bits(S, flat) }),
  draw(c, d, A) { if (g.face) A.face(g.face); let n = 0; own.PANEL.forEach((col, u) => col.forEach(([k, w, red], i) => { if (d.on[n++] === '1' && M[u].at(50, i * 40 + 38)[1] > 0) caption(c, M[u], i, w, red, g.view === 'pit'); })); },
  read: own.panelSays,
}); };

/* ============================================================
   THE PCN      pcn({ id, view, name, deco, face, art })
   Two long windows, 480 by 42 on their sheet, and the lamps in its keys. All keys are lit in the photos: without power they are shaded,
   if the view has no cut-outs of dark ones (`prep` or `keysDark`) that it lays down itself: then `keys` in the data says so. Where everything
   stands was read off the photos and the pictures on pages 76 to 81, laid flat. `foot` is how far the lower figures stand off in one photo.
   ============================================================ */
export const PCNS = {
  nav: { glass: [44, 61, 61], u: [[571.7, 366], [996.7, 150.7], [601, 398.6], [1023.4, 178.4]], l: [[608.3, 415], [1037.3, 192.7], [641, 453.8], [1069.6, 227.4]],
    yellow: [[[683.3, 451.7], [721.7, 426.7], [706.7, 476.7], [745, 455]], [[850, 359], [889.3, 338.3], [873.3, 386.7], [913.3, 365]]], round: [[1225, 415, 23, 21], [1101, 484, 22.5, 21]],
    two: [[[902.7, 448.3], [953.3, 421.7], [928.3, 471.7], [976.7, 445]], [[945.7, 496], [992, 469.3], [967.3, 516], [1016.7, 493.3]], [[986.7, 543.3], [1032.3, 515], [1007.3, 563.3], [1055, 537.3]], [[885, 598.3], [931.7, 569.3], [906, 619.3], [956, 592.3]]] },
  caut: { foot: -7.5, glass: [43, 59, 61], u: [[795.6, 960.6], [1084, 828.4], [817.4, 975], [1102.6, 842.8]], l: [[826.7, 984], [1118.3, 850.7], [849.8, 1005.6], [1143, 867.4]],
    yellow: [[[881.7, 991.7], [911.7, 977.3], [901.7, 1006.7], [930.7, 993.3]], [[1000, 936], [1026, 923.3], [1020.7, 951.7], [1046.7, 937.7]]], round: [[1277.7, 962.3, 17, 11.5], [1194.3, 1006, 17.5, 12]],
    two: [[[1045, 998.3], [1076.7, 980], [1062.7, 1009.3], [1094, 993.3]], [[1079.3, 1023.3], [1109.3, 1006], [1096, 1035.7], [1129, 1020]], [[1113.3, 1049.3], [1145, 1031], [1131.7, 1061], [1163.3, 1045]], [[1053, 1079], [1078, 1065], [1070, 1092], [1094, 1078]]] },
  pit: { foot: -3, glass: [41, 56, 58], u: [[1331.7, 670.8], [1453, 660.8], [1334.2, 678.3], [1455.8, 670]], l: [[1337, 684.2], [1458.3, 674.2], [1339.7, 694.2], [1464.2, 683.3]],
    yellow: [[[1350.8, 695.5], [1364, 693.5], [1354.5, 705], [1366.7, 702.5]], [[1399, 691.7], [1411.7, 690.3], [1401.7, 700.3], [1415, 699]]], round: [[1490, 739, 6.5, 5], [1451.7, 742, 6.5, 5]],
    two: [[1405.5, 715.6], [1412, 729.3], [1418, 743], [1389, 745.6]].map(([x, y]) => [[x, y], [x + 13.2, y], [x + 4, y + 8], [x + 17.4, y + 8]]) },
};
const CELL = i => 101 + 31 * i, RIGHT = i => 310 + 30.4 * i, FIG = { thick: 2.8, gap: 3 };
/* a figure in its cells; a point sits low behind the one before it */
function run(c, m, s, place, last) { const n = s.replace(/\./g, '').length; let i = last - n + 1; for (const ch of s) { if (ch === '.') { const x = place(i - 1) + (s.includes(' ') ? 26 : 14.8); put(c, m, x, 37, k => { k.fillStyle = GREEN; spot(k, x, 37, 2); }); } else { const x = place(i); if (ch !== ' ') put(c, m, x, 21.5, k => bars(k, ch, x, 21.5, 17.2, 31, { ...FIG, lean: .06 })); i++; } } }
const SIGN = { N: 1, S: 1, E: 1, W: 1, '+': 1 };
/* what the lower window says in small letters: how far along, and in which colors */
const CAPS = { PRET: [287, '#5cffe4', 'rgba(0,200,180,.8)'], ALN: [335, '#ffd23e', 'rgba(255,150,0,.8)'], MIP: [373, '#ffd23e', 'rgba(255,150,0,.8)'] };
export const pcn = g => { const s = PCNS[g.view], keys = [...s.yellow, ...s.two], edge = [...s.u, ...s.l, ...keys.flat(), ...s.round.flatMap(([x, y, a, b]) => [[x - a, y - b], [x + a, y + b]])], has = g.face && g.art && (g.art.sprites.prep || g.art.sprites.keysDark); return record(g, 'PCN', edge, {
  data: has ? own.pcnPicture : S => { const d = own.pcnPicture(S); return { ...d, keys: 1, unlit: d.keys ? 0 : 1 }; },
  draw(c, d, A) {
    if (g.face) A.face(g.face); else { pane(c, s.u, rgb(s.glass)); pane(c, s.l, rgb(s.glass)); }
    if (d.unlit) for (const by of [1.8, .9, .2]) {                               // the lamps in the keys are out. No picture shows them so: the photo's own, dulled, with a soft edge
      c.fillStyle = 'rgba(44,44,38,.42)';
      for (const q of keys) { path(c, four(grow(q, by))); c.fill(); } for (const [x, y, a, b] of s.round) { c.beginPath(); c.ellipse(x, y, a + by * .7, b + by * .7, 0, 0, 7); c.fill(); }
    }
    if (d.val) { const [a, b, e, f] = s.two[3], m = (p, r) => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], q = [m(a, b), b, m(e, f), f]; c.save(); glow(c, 'rgba(255,160,20,.95)', 12); c.fillStyle = '#ffb42a'; path(c, four(q)); c.fill(); c.restore(); lay(c, q, 24, 24, k => { k.strokeStyle = '#4a2600'; print(k, 'VAL', 12, 12, { w: 4.4, h: 8.4, thick: 1.3 }); }); }
    if (!d.on) return;
    const u = homography(s.u, 480, 42), l = homography(s.l, 480, 42), foot = s.foot || 0; c.save(); glow(c, GLOW, 5);
    const letter = (t, x) => { if (SIGN[t]) { const plus = t === '+', X = x + (plus ? 14 : 0), y = plus ? 15 : 12; put(c, u, X, y, k => words(k, t, X, y, { w: plus ? 12 : 10, h: plus ? 18 : 13.5, ink: GREEN, thick: 2.4 })); } };
    letter(d.l[0], CELL(0) - 39); letter(d.r[0], RIGHT(0) - 38); if (d.mid) { run(c, u, d.l[1], CELL, 1); run(c, u, d.mid, CELL, 4); } else run(c, u, d.l[1], CELL, 4);
    run(c, u, d.r[0] ? d.r[1] : d.r[1].replace(/^(\d{3}\.)(\d)$/, '$1 $2'), RIGHT, 5);      // a bearing has an empty place before its last figure, as in the photos
    const pair = (t, a, b) => [...t].forEach((ch, i) => { const x = (i ? b : a) + foot; put(c, l, x, 23, k => bars(k, ch, x, 23, 17.2, 31, { ...FIG, lean: .11 })); }); pair(d.prep, 35, 65); pair(d.dest, 174, 203);
    if (d.cap) { const [x, ink, by] = CAPS[d.cap]; glow(c, by, 5); put(c, l, x, 23, k => { k.strokeStyle = ink; print(k, d.cap, x, 23, { w: 6.2, h: 10.6, thick: 2.1, gap: 2.4 }); }); }
    c.restore();
  },
  read: own.pcnSays,
}); };

/* ============================================================
   THE WEAPON PANEL, PCA      pca({ id, view, name, deco, face, art })
   Two rows of five words, and under each a button with room for an S and a P, which go down with it. The windows are 475 by 39 on their sheet, as wide as in `main`;
   where a word begins was read off there. `u` and `l` are the two windows, `ub` and `lb` the middles of the buttons, `s` how big they are.
   ============================================================ */
const WU = [30.8, 123.3, 215.6, 308.6, 401.6], WL = [35.8, 128.3, 221.2, 0, 0], PITCH = 19;
export const PCAS = {
  main: { glass: [25, 24, 24], u: [[212.7, 460], [696.7, 468], [212.7, 499], [696.7, 507]], l: [[226, 570.8], [701, 579.5], [226, 608.5], [701, 619.2]], ub: [[266, 533.3], [363.3, 534], [457.3, 536], [555, 538.3], [648.3, 540]], lb: [[277.3, 638.3], [372.7, 640], [465.7, 642.7], [561.7, 644.3], [654, 646]], s: 1 },
  pit: { glass: [21, 21, 21], u: [[626, 411.5], [838, 408], [631, 430.5], [837, 428]], l: [[631, 460], [839, 457], [637, 475], [839, 473]], ub: [[648.7, 443.3], [691.7, 443], [733.3, 442.5], [776.7, 442], [815.8, 441.7]], lb: [[655.8, 488.3], [697.5, 488], [738.3, 487.5], [779, 486], [819, 485]], s: .44 },
  lfwd: { glass: [15, 15, 15], l: [[1400, -194], [2169.6, 171.9], [1387.6, -125.3], [2157.1, 240.9]], lb: [null, [1612, 42], [1762, 113], null, null], s: 1.72, turn: 24, clip: [[1706, 0], [1920, 0], [1920, 126], [1706, 23]] },
};
PCAS.fight = seen(SEAT.main, PCAS.main, { s: .525, lamp: .82 });      // the letters in the buttons bigger than life: they are what is looked for
export const pca = g => { const s = PCAS[g.view], B = [...(s.ub || []), ...s.lb].filter(Boolean).flatMap(([x, y]) => [[x - 26 * s.s, y - 15 * s.s], [x + 26 * s.s, y + 15 * s.s]]); return record(g, 'WEAPON PANEL', [...(s.u || []), ...(s.clip || s.l), ...B], {
  data: S => ({ ...own.pcaPicture(S), in: g.view === 'pit' ? '' : [...(s.ub || []), ...s.lb].map(p => p ? pushed([p]) : 0).join('') }),
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    const row = (q, w, start) => { c.save(); if (s.clip) { path(c, s.clip); c.clip(); }
      if (!g.face) lay(c, q, 475, 39, k => { k.fillStyle = rgb(s.glass); start.forEach((x, i) => { if (x) { k.save(); k.globalAlpha *= .5; k.fillRect(x - 20, 1.5, 84, 36); k.restore(); k.fillRect(x - 18.5, 3, 80, 33); } }); });
      lay(c, q, 475, 39, k => { glow(k, GLOW, 5); w.forEach((t, i) => [...t].forEach((ch, n) => bars(k, ch, (start[i] || 0) + n * PITCH, 20, 15, 23, { ink: '#1ce03a', thick: 2.8, gap: 2.3, table: SIXTEEN }))); }); c.restore(); };
    const lamps = (b, w, from) => b.forEach((p, i) => { const t = w[i]; if (!p || !t || !t.trim()) return; sunk(c, [p], +(d.in || '')[from + i], () => { c.save(); c.translate(...p); c.rotate((s.turn || 0) * RAD); c.scale(s.lamp || s.s, s.lamp || s.s); const o = { w: 6.6, h: 11.6, thick: 1.8 }, say = (ch, x) => { glow(c, 'rgba(255,130,0,.7)', 4); shine(c, ch, x, 0, o, '#ffc22a', '#c06a00'); }; if (t[0] !== ' ') say(t[0], t.length > 1 ? -9 : 0); if (t[1]) say(t[1], 10); c.restore(); }, 1); });
    if (s.u) { row(s.u, d.u, WU); lamps(s.ub, d.us, 0); } row(s.l, d.l, WL); lamps(s.lb, d.ls, s.ub ? 5 : 0);
  },
  read: own.pcaSays,
}); };

/* ============================================================
   THE MISSILE PANEL, PPA      ppa({ id, view, name, deco, face, art })
   Four small windows with orange words and one with four green figures. A word has its middle, `t` is the lean of the panel, `k` how big the letters are.
   ============================================================ */
export const PPAS = {
  main: { k: 1, t: 1, amber: '#ffc45a', dim: '#ff9c34', under: '#c86400', win: { mis: [[1413, 529], [1449, 530], [1411, 579], [1447, 580]], aut: [[1463, 531], [1499, 532], [1461, 580], [1497, 581]], mag: [[1519, 531], [1553, 532], [1517, 582], [1551, 584]], par: [[1571, 612], [1605, 613], [1568, 664], [1602, 665]] }, glass: [40, 52, 45], fig: [[1486, 599], [1551, 599], [1482, 690], [1547, 692]], figGlass: [38, 51, 43],
    p: [1431.7, 543], mis: [1430, 569.5], aut: [1481, 546], gp: [1538, 545.5], mag: [1534.5, 572.5], par: [1586, 651], tot: [1588, 626], f: [[1504.2, 622.5], [1528, 622.5], [1500, 662.5], [1524.2, 662.5]], fw: 14, fh: 26.6, thin: 1.5 },
  engine: { k: 1.12, t: -3, amber: '#f08048', dim: '#c87c50', under: '#7a3412', win: { mis: [[522, 816], [554, 815], [522, 876], [554, 875]], aut: [[577, 814], [609, 812], [577, 874], [608, 872]], mag: [[640, 811], [672, 809], [641, 871], [673, 869]], par: [[705, 900], [738, 898], [705, 961], [738, 959]] }, glass: [43, 65, 59], fig: [[606, 888], [679, 885], [606, 996], [679, 993]], figGlass: [46, 58, 57],
    p: [537.5, 833], mis: [538, 864], aut: [593, 832], gp: [657.5, 827.5], mag: [656.8, 859], par: [723, 943], tot: [723, 914], f: [[628.7, 918], [655, 917], [629, 963], [655, 962.5]], fw: 14.8, fh: 29 },
  caut: { k: 1.45, t: -11, amber: '#f4884c', dim: '#cf7e4a', under: '#7a3412', win: { mis: [[-8, 262], [41, 252], [4, 334], [51, 326]], aut: [[66, 246], [100, 240], [78, 326], [113, 318]], mag: [[136, 236], [174, 229], [150, 312], [188, 304]], par: [[232, 338], [272, 330], [243, 416], [281, 407]] }, glass: [41, 55, 47], fig: [[113, 342], [200, 326], [135, 482], [219, 466]], figGlass: [45, 62, 54],
    p: [21.3, 278.6], mis: [27.4, 319.6], aut: [88, 262], gp: [163.8, 254], mag: [167.6, 295], par: [259.8, 392.4], tot: [250, 353], f: [[145.6, 373.6], [176.6, 367.4], [153.6, 433.4], [184.4, 426.6]], fw: 17.6, fh: 37.4 },
  pit: { k: .52, t: 1, amber: '#d8762c', dim: '#b8692e', under: '#6a3410', win: { mis: [[1136, 422], [1150, 422], [1135, 445], [1149, 445]], aut: [[1157, 422], [1171, 422], [1156, 445], [1170, 445]], mag: [[1181, 422], [1194, 422], [1180, 444], [1193, 444]], par: [[1201, 457], [1215, 457], [1200, 477], [1214, 477]] }, glass: [36, 48, 44], clean: true, fig: [[1168, 453], [1192.5, 453], [1165.5, 488], [1190, 488]], figGlass: [38, 50, 46],
    p: [1143.5, 428], mis: [1142.5, 440], aut: [1164, 428], gp: [1188, 428], mag: [1187, 440], par: [1207.5, 472], tot: [1208, 462], f: [[1173.9, 461.3], [1183.2, 461], [1173.2, 477.5], [1182.2, 477.5]], fw: 6, fh: 11 },
};
PPAS.fight = seen(SEAT.main, PPAS.main, { k: .92, fw: 7.6, fh: 13.8, thin: 1.1 });
export const ppa = g => { const s = PPAS[g.view]; return record(g, 'MISSILE PANEL', [...Object.values(s.win).flat(), ...s.fig], {
  data: S => ({ ...own.ppaPicture(S), in: g.view === 'pit' ? '' : ['aut', 'par'].filter(k => pushed(s.win[k])).join() }),
  draw(c, d, A) {
    if (g.face) A.face(g.face); else { if (!s.clean) for (const [k, q] of Object.entries(s.win)) if (k !== 'aut') pane(c, q, rgb(s.glass), .3); pane(c, s.fig, rgb(s.figGlass), .3); }
    const say = (on, k, t, big) => { if (!on) return; const cap = k === 'tot' ? 'par' : k; sunk(c, s.win[cap] || [s[k]], (d.in || '').split(',').includes(cap), () => { c.save(); c.translate(...s[k]); c.rotate(s.t * RAD); c.scale(s.k, s.k); glow(c, 'rgba(255,90,0,.6)', 3); shine(c, t, 0, 0, big ? { w: 5, h: 9, thick: 1.7 } : { w: 4.3, h: 7.6, thick: s.thin || 1.1, gap: 1.6 }, big ? s.amber : s.dim, s.under); c.restore(); }, 1); };
    say(d.mis, 'mis', 'MIS'); say(d.mp, 'p', 'P', 1); say(d.aut, 'aut', 'AUT'); say(d.mag, 'mag', 'MAG'); say(d.gp, 'gp', 'P', 1); say(d.par, 'par', 'PAR'); say(d.tot, 'tot', 'TOT');
    if (d.nb) [...d.nb + d.dist].forEach((t, i) => { c.save(); c.translate(...s.f[i]); c.transform(1, Math.sin(s.t * RAD), -Math.sin(s.t * RAD), 1, 0, 0); glow(c, GLOW, s.fh * .18); bars(c, t, 0, 0, s.fw, s.fh, { thick: s.fh * .1, gap: s.fh * .115 }); c.restore(); });
  },
  read: own.ppaSays,
}); };

/* ============================================================
   THE RADAR WARNING SCOPE      rwr({ id, view, name, deco, face, art })
   A ring and a cross in a round teal glass, and five lamps under it. `dark` says that a photo has the lamps out.
   ============================================================ */
export const RWRS = {
  engine: { ink: 'rgb(46,152,160)', glass: [48, 63, 65], ring: [581.7, 185, 66.5, 66.5], x: [583.3, 184, 17, 3], lamps: [[478, 418], [511, 416.5], [544, 416], [578, 415.5], [612, 415]], r: 5.6, hole: [30, 32, 36] },
  ftop: { glass: [27, 54, 59], ring: [1435, 741, 47.3, 47.3], x: [1435, 739.3, 11, 2], lamps: [[1363.3, 909], [1386.3, 909], [1410.3, 908.7], [1434, 908.3], [1458.3, 907.3]], r: 4, hole: [40, 40, 42], clip: [[1404, 690], [1490, 690], [1490, 795], [1376, 795], [1376, 791], [1404, 791]] },
  hud: { glass: [13, 23, 25], ring: [1232.3, 824.5, 31.8, 31], x: [1232.3, 823.3, 7.7, 1.4], lamps: [[1180, 934.2], [1195.3, 934], [1211.3, 934], [1227.3, 933.8], [1243, 933.8]], r: 2.6, hole: [30, 32, 34], dark: true },
  pit: { glass: [43, 59, 60], ring: [1184.5, 180.8, 25.8, 27], x: [1184.3, 180.5, 6.3, 1.4], lamps: [[1137, 273.8], [1149.3, 273.8], [1161.5, 273.8], [1174, 273.5], [1187, 273.3]], r: 2, hole: [50, 54, 56], dark: true },
  main: { glass: [58, 90, 84], ring: [1520, -38.4, 61.4, 61.4], lamps: [[1413.3, 172], [1443.3, 172.5], [1473, 172.8], [1502.8, 173], [1533.3, 173]], r: 5.4, hole: [62, 66, 70] },
};
RWRS.fight = { ...seen(SEAT.hud, RWRS.hud), ink: 'rgb(72,186,184)', ring: [...SEAT.hud(RWRS.hud.ring), 29.3, 28.5], x: [...SEAT.hud(RWRS.hud.x), 7.4, 1.6], lamps: RWRS.main.lamps.map(SEAT.main), r: 3.2 };
/* Who is out there (page 299): a letter with a v under it, a ^ over it, a box round it. As high as life, a tenth of the glass, but half as
   high again in `fight`, where the drill reads it. In PCM the word stands where the cross was (303) */
function symbols(c, d, s, view) {
  const [x, y, a] = s.ring, R = a / .41, h = R * (view === 'fight' ? .15 : .1), w = d.who; c.save(); glow(c, GLOW, 3); c.strokeStyle = '#48f05c'; c.lineCap = 'round';
  if (w) {
    const u = x + Math.sin(w.a * RAD) * w.r * R, v = y - Math.cos(w.a * RAD) * w.r * R, k = h * .42; c.lineWidth = h * .13;
    const hat = way => line(c, [u - k, v + way * h * .86], [u, v + way * h * 1.14], [u + k, v + way * h * .86]);
    words(c, w.t, u, v, { w: h * .8, h, thick: h * .13 }); if (w.v) hat(1); if (w.up) hat(-1); if (w.box) { c.lineWidth = h * .09; c.strokeRect(u - h * .64, v - h * .72, h * 1.28, h * 1.44); }
  }
  if (d.pcm) words(c, 'PCM', s.x[0], s.x[1], { w: h * .74, h, p: h * .98 });
  c.restore();
}
export const rwr = g => { const s = RWRS[g.view], [x, y, a, b] = s.ring; return record(g, 'RADAR WARNING', [...(s.x ? [[x - a / .41, Math.max(0, y - b / .41)], [x + a / .41, y + b / .41]] : [[x - a - 4, Math.max(0, y - b - 4)], [x + a + 4, y + b + 4]]), ...s.lamps.flatMap(([u, v]) => [[u - 9, v - 9], [u + 9, v + 9]])], {
  data: own.rwrPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    c.save(); if (s.clip) { path(c, s.clip); c.clip(); }
    const oval = () => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.stroke(); }, cross = by => { const [u, v, l] = s.x; line(c, [u - l - by, v], [u + l + by, v]); line(c, [u, v - l - by], [u, v + l + by]); };
    if (!g.face && !d.on) { c.lineCap = 'butt'; c.strokeStyle = rgb(s.glass); c.lineWidth = Math.max(4, a * .1); oval(); if (s.x) { c.lineWidth = s.x[3] + 3; cross(1.5); } }
    if (d.on && g.face) { c.strokeStyle = s.ink || 'rgb(60,190,188)'; c.lineWidth = Math.max(1, a * .034); oval(); if (s.x) { glow(c, GLOW, 3); c.strokeStyle = '#38e44a'; c.lineWidth = s.x[3]; if (!d.pcm) cross(0); } }
    if (d.on && s.x) symbols(c, d, s, g.view);
    c.restore();
    s.lamps.forEach(([u, v], i) => {
      const lit = [d.v, d.br, d.da, d.d2m, d.ll][i];
      if (!g.face && !s.dark) { c.fillStyle = rgb(s.hole); spot(c, u, v, s.r); }
      if (!lit) return; const f = c.createRadialGradient(u, v, 0, u, v, s.r); f.addColorStop(0, '#fff2b0'); f.addColorStop(.45, '#ffb032'); f.addColorStop(1, 'rgba(190,80,0,.15)'); c.fillStyle = f; spot(c, u, v, s.r);
    });
  },
  read: own.rwrSays,
}); };

/* ============================================================
   LAMPS      engLts (PC and DEMAR), panneLts, gearLts, testLts({ id, view, name, deco, face, art })
   ============================================================ */
export const ENGS = {
  engine: { glass: [50, 64, 63], pc: [[811, 130], [868.5, 130], [811, 188], [868.5, 188]], de: [933.4, 175, 11.8] }, ftop: { glass: [38, 52, 52], pc: [[1602.5, 698], [1645, 698], [1602.5, 741], [1645, 741]], de: [1692, 727, 7.4] },
  hud: { glass: [25, 38, 37], clean: true, pc: [[1346, 802], [1374.5, 802], [1346, 829.5], [1374.5, 829.5]], de: [1401, 818.7, 5.2] }, pit: { glass: [47, 59, 61], clean: true, pc: [[1278, 157.5], [1300, 157.5], [1277, 180.5], [1299, 180.5]], de: [1322, 174.4, 5] },
};
ENGS.fight = { ...seen(SEAT.hud, ENGS.hud), de: [...SEAT.hud(ENGS.hud.de), 4.8] };
export const engLts = g => { const s = ENGS[g.view], [x, y, r] = s.de; return record(g, 'PC AND DEMAR', [...s.pc, [x - r * 2, y - r * 2], [x + r * 2, y + r * 2]], {
  data: S => ({ pc: S.caution.pc ? 1 : 0, de: S.caution.demar ? 1 : 0 }),
  draw(c, d, A) {
    if (g.face) A.face(g.face); else if (!s.clean && !d.pc) pane(c, s.pc, rgb(s.glass), 1.5);
    if (d.pc) lay(c, s.pc, 58, 58, k => { const f = k.createRadialGradient(29, 29, 3, 29, 29, 41); ['#5cf8dc', '#46ee94', '#1fa84e'].forEach((v, i) => f.addColorStop(i / 2, v)); k.fillStyle = f; glow(k, 'rgba(48,255,144,.7)', 10); k.fillRect(0, 0, 58, 58); glow(k); k.strokeStyle = '#0c4a34'; print(k, 'PC', 30, 28, { w: 7.8, h: 14.5, thick: 3 }); });
    if (d.de) {                                                              // the bulb glows, evenly, and its collar only catches a little of it (page 74)
      const h = c.createRadialGradient(x, y, r * .9, x, y, r * 1.9); h.addColorStop(0, 'rgba(255,40,24,.34)'); h.addColorStop(1, 'rgba(255,20,10,0)'); c.fillStyle = h; spot(c, x, y, r * 1.9);
      const f = c.createRadialGradient(x + r * .1, y + r * .05, 0, x, y, r); [[0, '#ff5a48'], [.5, '#fb2a20'], [.85, '#dc1812'], [1, 'rgba(150,10,8,.3)']].forEach(v => f.addColorStop(...v)); c.fillStyle = f; spot(c, x, y, r);
    }
  },
  read: own.engLtsSay,
}); };
export const PANNES = { ftop: [[600, 516.3], [643.7, 516], [600, 559.7], [643.7, 559.7]], hud: [[675.5, 680], [703.7, 680], [675.5, 704], [703.7, 704]], pit: [[720.3, 47], [744, 47], [721.5, 72], [746, 72]] };
PANNES.fight = PANNES.hud.map(SEAT.hud);
export const panneLts = g => { const q = PANNES[g.view]; return record(g, 'PANNE', q, {
  data: S => ({ y: S.caution.panneY ? 1 : 0, r: S.caution.panneR ? 1 : 0, in: g.view === 'ftop' ? pushed(q) : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (d.y || d.r) sunk(c, q, d.in, () => lay(c, q, 44, 44, k => [d.y && ['#fff2a0', '#ffd94a', '#c8860e', '#2c1c00'], d.r && ['#ff8468', '#f23a26', '#9c140c', '#300400']].forEach((p, i) => { if (!p) return; const y = i * 22.6 + .5, f = k.createRadialGradient(22, y + 10.5, 2, 22, y + 10.5, 25); [0, 1, 2].forEach(n => f.addColorStop(n / 2, p[n])); k.fillStyle = f; k.fillRect(1, y, 42, 20.6); k.strokeStyle = p[3]; print(k, 'PANNE', 22, y + 10.3, { w: 5.2, h: 10.4, thick: 1.5, gap: 1 }); }))); },
  read: own.panneSays,
}); };
/* the panel at the gear lever: a A, f F, d DIRAV, c CROSSE, w FREIN, k SPAD, l n r the three wheels, m the red one between them */
const GEARS = {
  lfwd: { a: [[1051.3, 100], [1085.8, 120.8], [1049, 121.7], [1085.3, 140.8]], f: [[1104, 128.3], [1140.8, 148.3], [1101.7, 149], [1138.3, 169]], d: [[1021.3, 119], [1055.8, 140], [1020, 137.5], [1054, 160]], c: [[1017.5, 154], [1053, 175], [1015.8, 171.7], [1051.7, 193.3]], w: [[1126.7, 175], [1164, 195.8], [1124.7, 195.8], [1161.7, 216.3]], k: [[1122.5, 210.8], [1160, 231.7], [1120, 230], [1157.5, 250]], l: [[1034, 205], [1055.8, 217.5], [1033, 243.3], [1052.5, 255.8]], n: [[1072.8, 244], [1094, 255.8], [1070, 275], [1091.7, 286.7]], r: [[1115, 248.3], [1137.5, 260], [1112, 286.7], [1134, 300]], m: [[1065.8, 215], [1105.8, 238.3], [1065, 225], [1104, 250]] },
  main: { a: [[43.6, 822.9], [70, 823], [45.7, 835.7], [72.9, 835.7]], f: [[83.3, 823.3], [110, 823.6], [85, 836.4], [112, 836.4]], d: [[26.4, 842.6], [53.6, 842.9], [28.6, 856.4], [55.7, 856.7]], c: [[30, 864.3], [57.9, 864.6], [32, 877.6], [60, 877.9]], w: [[105, 844.3], [132, 844.6], [107, 858], [134.3, 858.3]], k: [[108.3, 866], [135.7, 866.4], [110.3, 879.6], [138.3, 879.7]], l: [[50.7, 888.9], [66.4, 888.9], [54.3, 915], [70, 915]], n: [[82, 901], [97.9, 901], [85, 921.4], [100.7, 921.4]], r: [[110, 890], [127, 890.3], [113.6, 916.9], [130.7, 917]], m: [[72.9, 886], [101.4, 886.4], [74.3, 895], [102.9, 895.4]] },
};
{ const from = [GEARS.main.a[0], GEARS.main.f[1], GEARS.main.l[2], GEARS.main.r[3]], to = [[559.7, 570], [600.8, 570.3], [565, 607.5], [600.8, 610]], w = 66.4, h = 92;      // in `pit` it is a few pixels: the panel of `main`, laid into its corners
  const [x0, y0] = from[0], lean = (from[2][0] - x0) / h, m = homography(to, w, h); GEARS.pit = Object.fromEntries(Object.entries(GEARS.main).map(([k, q]) => [k, q.map(([x, y]) => m.at((x - x0 - lean * (y - y0)) * w / (from[1][0] - x0), y - y0))])); }
export { GEARS };
export const gearLts = g => { const s = GEARS[g.view], tiny = g.view === 'pit'; return record(g, 'GEAR LIGHTS', Object.values(s).flat(), {
  data: own.gearPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    const flat = (q, t, a, b, e, ink) => lay(c, q, 40, 21, k => { const f = k.createRadialGradient(20, 10.5, 1, 20, 10.5, 24); f.addColorStop(0, a); f.addColorStop(.55, b); f.addColorStop(1, e); k.fillStyle = f; glow(k, e, tiny ? 1 : 5); k.beginPath(); k.roundRect ? k.roundRect(1, 1, 38, 19, 4) : k.rect(1, 1, 38, 19); k.fill(); glow(k); if (!tiny) { k.strokeStyle = ink; print(k, t, 20, 10.5, { w: 5, h: 10.4, thick: 1.5, gap: 1.8, most: 33 }); } });
    const Y = ['#fff3a6', '#ffcf3e', '#ee8a10', '#3a2600'], R = ['#ffa08a', '#f23a26', '#b01208', '#3a0400'];
    if (d.a) flat(s.a, 'A', ...Y); if (d.f) flat(s.f, 'F', ...Y); if (d.dirav) flat(s.d, 'DIRAV', '#c2f2ff', '#4ab4f6', '#1a74c8', '#062a48'); if (d.cros) flat(s.c, 'CROSS', ...Y); if (d.frein) flat(s.w, 'FREIN', ...Y); if (d.spad) flat(s.k, 'SPAD', ...Y); if (d.mv) flat(s.m, '', ...R);
    /* a wheel that is down: two white-hot blobs, one over the other, that run together in their green shine */
    if (d.dn) for (const q of [s.l, s.n, s.r]) lay(c, q, 20, 38, k => {
      const blob = (y, a, b, ...stops) => { k.save(); k.translate(10, y); k.scale(a / b, 1); const f = k.createRadialGradient(0, 0, .5, 0, 0, b); stops.forEach(v => f.addColorStop(...v)); k.fillStyle = f; spot(k, 0, 0, b); k.restore(); };
      for (const y of [12, 26.5]) blob(y, 9, 11.5, [0, 'rgba(70,255,150,.95)'], [.5, 'rgba(34,226,116,.8)'], [1, 'rgba(0,170,80,0)']);
      for (const [y, a, b] of [[12, 5.8, 6.6], [26.5, 5.8, 6.6], [19.2, 4, 9]]) blob(y, a, b, [0, '#fbfffc'], [.5, 'rgba(225,255,236,.95)'], [1, 'rgba(110,255,176,0)']);
    });
  },
  read: own.gearSays,
}); };
/* the test panel far back on the left: red over green, and ELEC and HYD white while a test runs (page 83) */
const TEST = { red: [[510, 306], [558, 312.5], [479.5, 400], [523.7, 406]], green: [[463.7, 431], [510, 441], [427.5, 531], [468.7, 541]], elec: [[425, 212], [538, 232.5], [410.5, 245.5], [523.7, 269.5]], hyd: [[587.5, 246], [701, 268.7], [573, 281], [688.7, 306]] };
export const testLts = g => record(g, 'TEST LIGHTS', Object.values(TEST).flat(), {
  data: own.testPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    const glass = (q, a, b, e) => lay(c, q, 46, 96, k => { const f = k.createRadialGradient(23, 48, 2, 23, 48, 56); f.addColorStop(0, a); f.addColorStop(.5, b); f.addColorStop(1, e); k.fillStyle = f; glow(k, b, 16); k.fillRect(0, 0, 46, 96); glow(k); });
    if (d.r) glass(TEST.red, '#ffb45a', '#ff3a1c', '#b8100a'); if (d.g) glass(TEST.green, '#ffffff', '#c4ffdc', '#4ae69a');
    if (d.word) [['ELEC', TEST.elec], ['HYD', TEST.hyd]].forEach(([t, q]) => lay(c, q, 115, 35, k => { k.fillStyle = 'rgb(236,246,250)'; k.fillRect(1, 1, 113, 33); k.strokeStyle = '#1c2a30'; print(k, t, 57.5, 17.5, { w: 8.4, h: 15, thick: 1.9 }); }));
  },
  read: own.testSays,
});

/* ============================================================
   FIGURES      fuelFlow, fuelPanel, radio, aoaStrip({ id, view, name, deco, face, art })
   ============================================================ */
/* `ink` as bright as its photo has it, and how thick a bar is for its height: thin in the photos taken in the dark */
export const FLOWS = { engine: { glass: [35, 38, 37], q: [[1050, 352], [1118, 352], [1050, 389], [1118, 389]], f: [[1064.6, 369.7], [1086, 369.6], [1107.4, 369.5]], w: 11.8, h: 26, ink: '#2edc50', thick: .095 },
  ftop: { glass: [17, 28, 27], q: [[1773, 862], [1827, 862], [1773, 892], [1827, 892]], f: [[1783, 875.4], [1799.4, 875.4], [1815.8, 875.4]], w: 8.2, h: 19.2, ink: '#4a8a48', thick: .07 },
  hud: { glass: [9, 13, 11], q: [[1459.5, 907], [1494, 907], [1459.5, 926.5], [1494, 926.5]], f: [[1464.6, 916.7], [1475.5, 916.7], [1486, 916.7]], w: 5.8, h: 12, ink: '#357c3a', thick: .08 },
  pit: { glass: [18, 26, 22], q: [[1357.5, 248.5], [1390, 248.5], [1355, 265], [1387, 265]], f: [[1364.3, 256.4], [1372.8, 256.4], [1381.3, 256.4]], w: 5.6, h: 11.2, lean: .12, ink: '#54c468', thick: .13 } };
FLOWS.fight = seen(SEAT.hud, FLOWS.hud, { glass: [15, 20, 18], w: 5.8, h: 12, ink: '#46c85a', thick: .1 });
export const fuelFlow = g => { const s = FLOWS[g.view]; return record(g, 'FUEL FLOW', s.q, {
  data: S => ({ t: own.flowPicture(S) }),
  draw(c, d, A) { if (g.face) A.face(g.face); else pane(c, s.q, rgb(s.glass), .6); c.save(); glow(c, GLOW, s.h * .2); [...d.t].forEach((t, i) => { c.save(); c.translate(...s.f[i]); c.transform(1, 0, -(s.lean || 0), 1, 0, 0); bars(c, t, 0, 0, s.w, s.h, { ink: s.ink, thick: s.h * s.thick, gap: s.h * .1 }); c.restore(); }); c.restore(); },
  read: own.flowSays,
}); };
/* three wheels that turn, and the 0 behind them is painted on. `j` JAUG, `t` DETOT: the middles of the first and the third */
export const FUELS = { engine: { glass: [86, 88, 84], j: [[828.5, 635], [887, 631]], t: [[934, 631], [990, 627]], w: 7.6, h: 13.6, thick: 2.35, ink: '#e0e1dc' }, main: { glass: [70, 72, 69], j: [[1707.6, 382.6], [1763.3, 381.4]], t: [[1807.6, 384.2], [1861.4, 383.2]], w: 7.6, h: 12.3, thick: 1.9, ink: '#c9cdc8' },
  ftop: { glass: [55, 56, 58], j: [[1613.3, 1075.2], [1657.3, 1074.2]], t: [[1694, 1074.4], [1735.7, 1071]], w: 5.5, h: 10.9, thick: 1.95 }, hud: { glass: [36, 36, 35], j: [[1345, 1040.3], [1374.3, 1040.3]], t: [[1399.3, 1039.5], [1427.5, 1039.5]], w: 4.1, h: 6.9, thick: 1.3, ink: '#83837e' },
  pit: { glass: [52, 55, 54], j: [[1258, 358], [1279.3, 357]], t: [[1298.3, 356.8], [1319.8, 357]], w: 3.2, h: 5.7, thick: 1.25, ink: '#a3a8a5' } };
FUELS.fight = seen(SEAT.main, FUELS.main, { w: 4.4, h: 7.2, thick: 1.3 });
export const fuelPanel = g => { const s = FUELS[g.view]; return record(g, 'JAUG AND DETOT', [...s.j, ...s.t].flatMap(([x, y]) => [[x - s.w * 1.2, y - s.h], [x + s.w * 1.2, Math.min(H, y + s.h)]]), {
  data: S => { const { jaug, detot } = own.fuelPicture(S); return { j: jaug.slice(0, 3), t: detot.slice(0, 3) }; },
  draw(c, d, A) { if (g.face) A.face(g.face); const o = { ink: s.ink, glass: g.face ? undefined : rgb(s.glass), thick: s.thick }; counter(c, d.j, ...s.j, s.w, s.h, o); counter(c, d.t, ...s.t, s.w, s.h, o); },
  read: own.fuelSays,
}); };
/* The green box, V/UHF, with its eight letters; in `lfwd` its keys are lit too. And the repeater beside the angle of attack, two lines of eight */
export const RADIOS = { lfwd: { glass: [40, 57, 50], q: [[617.5, 524.5], [770.5, 625], [593, 545], [743.7, 650]] }, lcon: { ends: ['rgb(40,66,55)', 'rgb(19,27,22)', 'rgb(29,36,31)'], glass: [29, 37, 32], q: [[1462, 134.5], [1582.5, 266], [1434.5, 149.5], [1551, 282.5]] }, pit: { glass: [24, 26, 25], q: [[488.5, 722], [544.5, 723], [485.5, 735.5], [541.5, 736]], tiny: true },
  two: { ftop: { glass: [9, 9, 8], q: [[576, 615], [673, 615], [576, 676], [673, 676]], a: [581.4, 629], b: [582, 661], p: 12.2, w: 8.8, h: 13.2, ink: '#56a63c' }, hud: { glass: [6, 6, 7], q: [[658, 743], [726.5, 743], [658, 776], [726.5, 776]], a: [664.2, 747.8], b: [663.7, 768.8], p: 8.1, w: 5.8, h: 9, ink: '#3f7a34' }, pit: { glass: [25, 30, 29], q: [[711, 105], [768.5, 105], [712.5, 143], [769, 143]], a: [717, 113.5], b: [718, 134.5], p: 6.6, w: 4.6, h: 9.4, ink: '#46b054' } } };
const KEYS = [['MEM', 268, 200], ['1', 275, 402, 278, 447], ['2', 447, 528, 460, 570], ['3', 633, 655, 648, 700], ['4', 826, 792, 832, 830], ['6', 95, 565, 100, 605], ['7', 288, 687, 285, 730], ['8', 468, 820, 470, 860], ['9', 650, 942, 655, 990], ['0', 838, 1086, 845, 1125], ['20', 1078, 968, 1020, 960], ['XFR', 1165, 838, 1190, 800], ['CONF', 1098, 1265, 1070, 1280]].map(([t, x, y, X = 268, Y = 178]) => ({ t, x: 500 + x / 4, y: 460 + y / 4, X: 500 + X / 4, Y: 460 + Y / 4, wide: t === 'CONF' ? 1.24 : 1 })), DOTS = [[632.5, 605.6], [678.8, 638.1]];      // and a dot beside 2 and 3
export const radio = g => { const s = RADIOS[g.view], lit = g.view === 'lfwd', edge = lit ? [...s.q, ...KEYS.flatMap(k => [[Math.max(500, k.X - 37 * k.wide), k.Y - 28 * k.wide], [k.X + 37 * k.wide, k.Y + 30 * k.wide]])] : s.q; return record(g, 'V/UHF RADIO', edge, {
  data: S => ({ t: own.vuhf(S) }),
  draw(c, d, A) {
    if (g.face) A.face(g.face); else { pane(c, s.q, rgb(s.glass), .4); if (s.ends) lay(c, s.q, 183, 32, k => { const f = k.createLinearGradient(0, 0, 183, 0); [0, .16, .84, 1].forEach((v, i) => f.addColorStop(v, s.ends[[0, 1, 1, 2][i]])); k.fillStyle = f; k.fillRect(-2, -1, 187, 34); }); }
    /* the keys: their words are burned in, so with the box off each gets its dark glass back */
    if (lit && !g.face && !d.t) for (const k of KEYS) { c.save(); c.translate(k.X, k.Y); c.scale(k.wide, k.wide); path(c, [[-32, 3], [2, -22], [33, 0], [0, 25]]); const f = c.createLinearGradient(-20, -14, 20, 20); f.addColorStop(0, 'rgb(76,86,79)'); f.addColorStop(1, 'rgb(88,94,86)'); c.fillStyle = f; c.fill(); c.restore(); }
    if (d.t) lay(c, s.q, 183, 32, k => { glow(k, GLOW, 4); dotted(k, d.t, 41.6, 16.4, 16.2, 12, 19.6, s.tiny ? '#4c9a54' : '#46dc4e', 12.6); });
    if (d.t && lit && g.face) for (const k of KEYS) { c.save(); c.translate(k.x, k.y); c.transform(.8, .5, -.62, .6, 0, 0); c.strokeStyle = '#4ffff4'; print(c, k.t, 0, 0, { w: 7.4, h: 12.6, thick: 2, gap: 2.4 }); c.restore(); }
    if (d.t && lit && g.face) for (const [x, y] of DOTS) { c.fillStyle = '#48fff2'; c.beginPath(); c.ellipse(x, y, 7.4, 6, 0, 0, 7); c.fill(); }
  },
  read: own.radioSays,
}); };
RADIOS.two.fight = seen(SEAT.hud, RADIOS.two.hud, { glass: [16, 19, 18], p: 7.5, w: 5.4, h: 8.4, ink: '#4fae48' });
export const repeater = g => { const s = RADIOS.two[g.view]; return record(g, 'RADIO REPEATER', s.q, {
  data: own.repeater,
  draw(c, d, A) { if (g.face) A.face(g.face); else pane(c, s.q, rgb(s.glass), .8); c.save(); glow(c, GLOW, 3); dotted(c, d.a, ...s.a, s.p, s.w, s.h, s.ink); dotted(c, d.b, ...s.b, s.p, s.w, s.h, s.ink); c.restore(); },
  read: S => own.repeater(S).b || 'dark',
}); };
/* The strip of the angle of attack: a white bar that grows from the foot of its slot to the marks beside it. `m` are the heights of 0, 5, 10 to 30 */
export const STRIPS = { ftop: { glass: [12, 12, 12], x: [743, 756.6], foot: 653.8, top: 432, m: [633.7, 598.7, 561.7, 526.3, 498.3, 472, 445], lean: 0 }, pit: { glass: [30, 32, 36], x: [803.6, 810.8], foot: 130.6, top: 73, m: [119, 97.9, 75.6, 54, 36.3, 19, 2], lean: .06 } };
export const aoaStrip = g => { const s = STRIPS[g.view]; return record(g, 'ANGLE OF ATTACK', rect(s.x[0] - 4, s.top, s.x[1] + 4, s.foot), {
  data: S => ({ a: Math.round(own.aoa(S) * 10) / 10 }), smooth: { a: 5 },
  draw(c, d, A) {
    const v = Math.max(-2.5, Math.min(30, d.a)), i = Math.max(0, Math.min(5, Math.floor(v / 5))), y = s.m[i] + (s.m[i + 1] - s.m[i]) * (v / 5 - i), at = h => (h - s.foot) * s.lean;
    if (g.face) A.face(g.face); else { c.fillStyle = rgb(s.glass); path(c, [[s.x[0] + at(s.top), s.top], [s.x[1] + at(s.top), s.top], [s.x[1] + .5, s.foot + .6], [s.x[0] - .3, s.foot + .6]]); c.fill(); }
    const Y = Math.max(s.top, y); c.fillStyle = g.view === 'pit' ? '#dfe9f0' : '#f1f4ee'; path(c, [[s.x[0] + at(Y), Y], [s.x[1] + at(Y), Y], [s.x[1], s.foot], [s.x[0], s.foot]]); c.fill();
  },
  read: S => own.aoa(S).toFixed(0).replace('-0', '0') + '\u00b0',
}); };

/* ============================================================
   THE RADAR SCREEN, VTB      vtb({ id, view, name, deco, face, art })
   The page is 400 by 400, made ready out of sight and laid in as one smooth warp. Your jet is at 197, 334, and the arc 277 away is the end of the
   range. Where everything stands was read off the photo `main` and the pictures on pages 136, 164, 215 and 217.
   ============================================================ */
export const VTBS = {
  main: { glass: [16, 16, 17], ink: '#8dffa0', q: [[806, 293], [1236, 293], [803, 700.7], [1224, 705]], clip: [[807, 294], [1235, 294], [1224, 704], [804, 700]] },
  engine: { glass: [14, 14, 13], ink: '#74f07c', q: [[-202.6, 572.9], [334.6, 572.9], [-193.6, 1061], [343.6, 1061]], clip: [[0, 571], [296, 562], [311, 1058], [0, 1072]] },
  hud: { glass: [2, 3, 3], ink: '#5fd060', q: [[851, 992], [1084, 992], [853, 1236], [1082, 1236]], clip: [[852, 996.5], [1083, 996.5], [1082, 1080], [852, 1080]] },
  pit: { glass: [15, 15, 16], ink: '#a8f0a8', q: [[881, 328], [1058, 328], [881, 505], [1055, 502]], clip: [[882, 331], [1061, 330], [1058, 502], [882, 506]], tiny: true },
};
VTBS.fight = seen(SEAT.main, VTBS.main, { big: 1.42 });                      // its letters a good deal bigger than life, or a phone would not show them
const HOME = [197, 334], FAR = 277;
function page(c, d, big = 1) {
  const T = (s, x, y, o) => { const q = { w: 5.7, h: 9, p: 7.3, thick: 1.3, ...o }; for (const k of ['w', 'h', 'p', 'thick']) q[k] *= big; words(c, s, x, y, q); }, up = big > 1 ? 1 : 0, L = { align: 'left' }, away = (az, r) => [HOME[0] + Math.sin(az * RAD) * r, HOME[1] - Math.cos(az * RAD) * r];
  c.lineWidth = 1.35 * big;
  /* the end of the range, and the marks at 30 and 60 degrees. With a lock the arc goes, and the figure stands beside the line through him (pages 215 to 217) */
  const cut = 36; if (!d.lock) { c.beginPath(); c.arc(...HOME, FAR, (-90 - cut) * RAD, (-90 + cut) * RAD); c.stroke(); line(c, [197, 57], [197, 73]); } T(String(d.scale), d.lock ? 197 + d.cx * 4.4 + 19 : 201, 82);
  for (const [a, k] of [[30, 1], [30, .75], [30, .5], [30, .24], [60, .5], [60, .24]]) for (const s of [-a, a]) { const r = FAR * k; line(c, away(s, r - 9), away(s, r + (k === 1 ? 0 : 8))); }
  /* the little airplane, and the horizon that leans behind it */
  line(c, [173, 194], [221, 194]); line(c, [197, 194], [197, 183]); c.save(); c.beginPath(); c.rect(60, 100, 280, 190); c.clip(); c.translate(197, 194); c.rotate(-d.bank * RAD); const h = Math.max(-80, Math.min(80, d.pitch * 5)); line(c, [-80, h], [-24, h]); line(c, [24, h], [80, h]); c.restore();
  /* heading along the foot */
  c.save(); c.beginPath(); c.rect(52, 324, 300, 44); c.clip(); for (let a = Math.ceil((d.hdg - 46) / 10) * 10; a <= d.hdg + 46; a += 10) { const x = 197 + (a - d.hdg) * 3.45, big = a % 30 === 0; line(c, [x, 330], [x, big ? 346 : 338]); if (big && x > 96) T(String(((a + 360) % 360) / 10).padStart(2, '0'), x, 357); } c.restore();
  line(c, [197, 340], [191.5, 350], [202.5, 350], [197, 340]);
  T(String(d.ias), 66, 366 - 3 * up, L); T(d.mach, 66, 379, L); T(String(d.alt), 336, 371 + 6 * up);
  if (d.wp) { T('01', 97, 305 - 3 * up); T(d.wp, 97, 318); }
  if (d.p) T('P', 302, 71);
  T('6', 341, 79); T('7', 362, 79);
  if (d.ant) {
    for (let i = -5; i <= 5; i++) { const y = 193.5 + i * 27.6 * .99, big = i === 0 || i === -3 || i === 3; line(c, [27, y], [big ? 41 : 35, y]); if (big && i) T('3', 47, y); } T('4', 66, 193); line(c, [34, 185], [57, 185]);       // where the antenna looks, and its four bars
    line(c, [197, 340], [197, 292]); line(c, [194, 297], [197, 291], [200, 297]);
    if (!d.lock) T(d.pick, 340, 314);
    if (d.em && !d.lock) T('HFR', 300, 63, { w: 6.8, h: 10.4, p: 9.2 });
    if (d.sil) T('SIL', 197, 163, { w: 10, h: 14, p: 12.6, thick: 1.6 });
  }
  const R = r => Math.min(1.04, r / d.scale) * FAR;
  if (d.mr !== undefined) { const [x, y] = away(d.mx, R(d.mr)); line(c, [x - 15, y], [x - 5, y]); line(c, [x + 5, y], [x + 15, y]); line(c, [x, y - 15], [x, y - 5]); line(c, [x, y + 5], [x, y + 15]); T(String(Math.round(d.mr)), x - 34, y - 4, { w: 7.8, h: 12, p: 10, thick: 1.5 }); T(String(d.top), x + 25, y - 19); T(String(d.low), x + 25, y + 21); }
  if (d.cx !== undefined && !d.lock) { const [x, y] = away(d.cx, R(d.cr)); c.lineWidth = 1.7 * big; const v = d.cd ? -1 : 1; line(c, [x - 7, y - 11 * v], [x, y], [x + 7, y - 11 * v]); T(String(d.cm), x + 20, y - 2); }
  /* the way he flies, an arrow from between his bars, longer the faster he is, with the aspect at its tip; and over it all his Mach, his heading, how fast you close, his height */
  const flies = (x, y, h, m, asp) => { const a = (h - d.hdg) * RAD, u = x + Math.sin(a) * m * 47, v = y - Math.cos(a) * m * 47, wing = k => [u - Math.sin(a + k) * 6 * big, v + Math.cos(a + k) * 6 * big]; line(c, [x, y], [u, v]); line(c, wing(.5), [u, v], wing(-.5)); T(String(asp), u + 23, Math.max(42, v + 2)); };
  const top = (m, h, vr, alt) => { const small = { w: 4.4, h: 7, p: 5.8, thick: 1.15 }, n = String(vr); T(m, 80, 22); T('RB', 136, 22, small); T(h, 162, 22); T(n, 236 - (n.length - 3) * 3.65 * big, 22); T('VR', 262, 22, small); T(String(alt), 318, 22); };
  if (d.lock) {
    const [x, y] = away(d.cx, R(d.cr)); c.lineWidth = 1.5 * big; line(c, HOME, away(d.cx, Math.min(FAR * 1.13, 300 / Math.cos(d.cx * RAD)))); line(c, [x - 9, y - 12], [x - 9, y + 12]); line(c, [x + 9, y - 12], [x + 9, y + 12]); T(d.cr < 10 ? d.cr.toFixed(1) : String(Math.round(d.cr)), x - 29, y, { w: 7.8, h: 12, p: 10, thick: 1.5 }); flies(x, y, +d.th, +d.tm, d.asp);
    if (d.far) for (const [r, l] of [[d.far, 7], [d.sure, 13], [1.3, 7]]) { const [u, v] = away(d.cx, R(r)); line(c, [u, v], [u + l, v]); }      // how far the Super 530D reaches: at most, whatever he does, and at least
    top(d.tm, d.th, d.vr, d.ta); T(d.type, 304, 314, { w: 5, h: d.type[0] === '*' ? 9 : 12, p: 7.1 }); if (d.pick === 'PID') T(d.pick, 340, 298);
    { const [u, v] = away(15, FAR * .72); line(c, [u - 15, v], [u - 5, v]); line(c, [u + 5, v], [u + 15, v]); line(c, [u, v - 15], [u, v - 5]); line(c, [u, v + 5], [u, v + 15]); }      // the marker, left standing
    if (d.iff) { if (d.iff < 2) c.setLineDash([4, 4]); c.beginPath(); c.arc(...HOME, FAR * .97, (d.cx - 96) * RAD, (d.cx - 84) * RAD); c.stroke(); c.setLineDash([]); }      // the question: dashed until it is out, then whole (page 216)
  }
  /* the ghost, all in yellow: where he would be had he flown on, his bars broken, and RAZ at the lower left, which would wipe it out (pages 174 and 175) */
  if (d.gr !== undefined) {
    c.save(); c.strokeStyle = '#ffd83a'; top(d.gm, d.gh, d.gv, d.ga); T('RAZ', 37, 379);
    if (Math.abs(d.gx) < 70 && d.gr < d.scale) { const [x, y] = away(d.gx, R(d.gr)); c.lineWidth = 1.5 * big; for (const s of [-9, 9]) for (const q of [-12, -5, 2, 9]) line(c, [x + s, y + q], [x + s, y + q + 3.5]); flies(x, y, +d.gh, +d.gm, d.gasp); }
    c.restore();
  }
  if (d.sx !== undefined) { c.save(); c.strokeStyle = '#ffd83a'; const x = 197 + d.sx * 3.45, y = 193.5 - d.sy * 2.7; c.lineWidth *= 1.5; line(c, [x, 318], [x, 338]); line(c, [38, y], [56, y]); c.restore(); }      // where the Magic looks, in yellow (page 227)
}
let pad;
const r1 = v => Math.round(v * 10) / 10;
export const vtb = g => { const s = VTBS[g.view]; return record(g, 'RADAR SCREEN', s.clip, {
  data: S => { const d = own.vtbPicture(S), z = own.zone(S); return d.lock && own.rings(S) ? { ...d, far: r1(z.far), sure: r1(z.sure) } : d; }, smooth: { hdg: 8, pitch: 6, bank: 6, cx: 4, cr: 4, mx: 6, mr: 6, gx: 4, gr: 4 },
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    c.save(); path(c, s.clip); c.clip(); if (!g.face) { c.fillStyle = rgb(s.glass); c.fillRect(0, 0, W, H); }
    if (d.on) {
      const k = Math.max(1, Math.min(3, Math.hypot(s.q[1][0] - s.q[0][0], s.q[1][1] - s.q[0][1]) / 400 * (c.getTransform().a || 1) * 1.2)), size = Math.ceil(400 * k), ink = n => { n.strokeStyle = n.fillStyle = s.ink; glow(n, 'rgba(0,140,40,.9)', 2.4 * k); page(n, d, s.big); };
      pad ||= canvas(size, size);
      if (!pad) lay(c, s.q, 400, 400, ink);
      else { if (pad.width !== size) pad.width = pad.height = size; const n = pad.getContext('2d'); n.setTransform(1, 0, 0, 1, 0, 0); n.clearRect(0, 0, size, size); n.setTransform(k, 0, 0, k, 0, 0); ink(n); glow(n); spread(c, s.q, 400, 400, pad, 0, 5); }
    }
    c.restore();
  },
  read: own.vtbSays,
}, 0); };

/* ============================================================
   THE HEAD-UP DISPLAY, VTH      hud({ id, view, name, face, art })
   Drawn right on the photo, 22 pixels to a degree. The middle is the gun cross, `nose`. In the photo that stands 262 down; a pilot who lands
   or takes off sits higher, or what hangs 13 and 14 degrees under the nose would be behind the projector, so there it stands higher:
   noseAt(d), and what lies outside has to go along: the horizon is at noseAt(d) + pitch * HUD.deg.
   Read off the photo and the pictures on pages 39, 88, 90, 92, 217, 218, 227 and 374.
   ============================================================ */
export const HUD = { x: 957, deg: 22, glass: [[777, 135], [870, 98], [913, 94], [1024, 94], [1060, 100], [1158, 137], [1155, 170], [1138, 170], [1127, 277], [1120, 516], [1006, 516], [1006, 506], [931, 506], [931, 516], [812, 516], [805, 277], [794, 170], [779, 170]] };
export const noseAt = d => ({ sol: 190, app: 100 })[d.m] || 262;
/* What it shows with a weapon up. x to the right and y up in degrees of the gun cross, as measured on the pictures of pages 165 to 169, 215 to 218, 225 to 243 */
function weapons(c, d, { X, N, D, T, Rt, Lt }) {
  const P = (x, y) => [X + x * D, N - y * D], can = d.m === 'can', word = (s, x, y, o) => T(s, ...P(x, y), o);
  word(d.wpn, -5.76, -3.65); word(d.g + 'G', -5.36, -4.3);
  if (d.m !== '530') {                                                       // the way the Magic looks: up and down, or to both sides
    const [x, y] = P(-4.77, -3.48), flat = d.wpn === 'MAV'; c.save(); c.translate(x, y); if (flat) c.rotate(90 * RAD); line(c, [0, -6], [0, 6]); for (const s of [-1, 1]) line(c, [-2.6, s * 3.2], [0, s * 6.2], [2.6, s * 3.2]); c.restore();
  }
  if (!can) for (const [t, there, x] of [['G', d.g1, -2.8], ['D', d.d1, 2.83]]) if (there) { word(t, x, -8.84); if (d.ready) ring(c, ...P(x, -8.84), 9.2); }
  if (d.box4) for (const u of [-1, 1]) for (const v of [-1, 1]) line(c, P(u * 2.27, v * 3.02), P(u * 3.42, v * 3.02), P(u * 3.42, v * 1.87));
  /* where the radar looks close in: four arcs round the cross, a broken line down the middle, or a word */
  if (d.cc === 'bore') for (const q of [0, 90, 180, 270]) { c.beginPath(); c.arc(X, N, 1.72 * D, (q - 26) * RAD, (q + 26) * RAD); c.stroke(); }
  else if (d.cc === 'vert') { for (let y = 5.6; y > -7.6; y -= .5) line(c, P(0, y), P(0, y - .27)); line(c, P(-.47, -7.87), P(.47, -7.87)); }
  else if (d.cc) { word(d.cc.toUpperCase(), 5.5, -3.25); if (d.cc !== 'svi') { c.setLineDash([7, 5]); line(c, P(-7.2, -5.45), P(7.2, -5.45)); c.setLineDash([]); } }
  if (can) gunMarks(c, d, { P, D, word });
  const wedge = ([x, y], w, h, up) => { const [u, v] = P(x, y), foot = v + 1.45 * D / 3 - up * D; line(c, [u - w * D / 2, foot], [u, foot - h * D], [u + w * D / 2, foot], [u - w * D / 2, foot]); };
  if (d.lock) {
    if (d.box) { if (d.see) { wedge(d.box, 1.7, 1.45, 0); if (d.cue) wedge(d.box, 1.1, .91, .19); } else { const [u, v] = P(...d.box); for (const h of d.cue ? [.875, .6] : [.875]) c.strokeRect(u - h * D, v - h * D, 2 * h * D, 2 * h * D); } if (d.iff) line(c, P(d.box[0] - .87, d.box[1] - 1.15), P(d.box[0] + .87, d.box[1] - 1.15)); }
    word(String(d.asp), can ? .05 : 0, -7.25); c.strokeRect(...P(2.42, -3.2), 2.13 * D, .72 * D); word(String(d.vr), 4.42, -3.56, Rt);
    /* how far he is: miles, and closer than two of them hundreds of meters on a scale two miles long. With the gun it goes inside 1200 m */
    const y = v => -9.15 + 5.63 * Math.min(1, v / d.scale), far = !can || d.r0 >= 1200;
    if (far) { line(c, P(5.13, -3.52), P(4.83, -3.52), P(4.83, -9.15), P(5.13, -9.15)); const a = y(d.rng); line(c, P(5.25, a + .25), P(4.87, a), P(5.25, a - .25)); word(d.rs, 5.34, a, { ...Lt, w: 5, h: 7.4, p: 6.6 }); }
    if (!can) {
      ring(c, ...P(0, -5.38), 1.24 * D); if (d.ring === 2) ring(c, ...P(0, -5.38), 1.47 * D); if (d.dir) { const [u, v] = P(d.dir[0], -5.38 + d.dir[1]); c.strokeRect(u - 3.3, v - 3.3, 6.6, 6.6); } if (d.tir) word('TIR', 0, -7.95);
      if (far) for (const [v, l] of [[d.far, .28], [d.sure, .6], [d.near, .28]]) { const q = v > d.scale ? -3.05 : y(v); line(c, P(4.83 - l, q), P(4.83, q)); }
      /* seconds it would fly, over each one that still hangs there, and over the place of the one that left the seconds it has to go (page 218) */
      if (d.tof !== '') for (const [k, there, x] of [['g', d.g1, -2.8], ['d', d.d1, 2.83]]) { const v = d.shot ? d.side === k ? d.tof : there ? d.next : '' : there ? d.tof : ''; if (v !== '') word(String(v), x, -8.05); }
    }
  } else if (d.see) ring(c, ...P(...d.see), .86 * D);
}
/* the gun: the line of tracers with two dots running down it, his wingspan at 300 and 600 m, the rounds on their way, and with the radar on him the ring that is his range */
function gunMarks(c, d, { P, D, word }) {
  const L = d.tr.line; let i = L.findIndex(p => Math.hypot(...p) >= 1.15); if (i < 0) i = L.length - 1;
  const a = i ? L[i - 1] : [0, 0], b = L[i], la = Math.hypot(...a), k = (1.15 - la) / Math.max(.01, Math.hypot(...b) - la); line(c, P(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), ...L.slice(i).map(p => P(...p)));
  line(c, P(0, -.49), P(L[1][0] * .3, -.6));
  for (const p of d.tr.dots) if (Math.hypot(...p) > .6) spot(c, ...P(...p), .1 * D);
  for (const [x, y, half] of d.tr.bars || []) line(c, P(x - half, y), P(x + half, y));
  for (const [x, y] of d.tr.salvo || []) { const [u, v] = P(x, y); c.beginPath(); c.moveTo(u - 2.6, v - 2); c.lineTo(u + 2.6, v - 2); c.lineTo(u, v + 3); c.closePath(); c.fill(); }
  word(String(d.n), -1.5, -8.9); word(String(d.n), 1.52, -8.9);
  if (d.dom) word('DOM', .1, -8);
  if (!d.aim) return;
  const [x, y] = P(...d.aim), R = 1.14 * D, at = (deg, r) => [x + Math.sin(deg * RAD) * r, y - Math.cos(deg * RAD) * r], turn = m => Math.max(0, Math.min(1200, m)) * .3;
  for (const q of [0, 90, 180, 270]) line(c, at(q, R), at(q, R + .24 * D));
  c.beginPath(); c.arc(x, y, R, -90 * RAD, (turn(d.r0) - 90) * RAD); c.stroke();
  const q = turn(d.r5); line(c, at(q - 9, R + .36 * D), at(q, R + .02 * D), at(q + 9, R + .36 * D));      // where he will be in five seconds
}
export const hud = g => record(g, 'HUD', HUD.glass, {
  data: own.hudPicture, smooth: { hdg: 8, pitch: 7, bank: 7, vv: 6, chev: 4 },
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    if (!d.on) return;
    const { x: X, deg: D } = HUD, N = g.nose || noseAt(d), k = c, T = (s, x, y, o) => words(k, s, x, y, { w: 7, h: 11, p: 9, thick: 1.35, ...o }), big = { w: 9.4, h: 14.4, p: 12 }, Rt = { align: 'right' }, Lt = { align: 'left' };
    c.save(); path(c, HUD.glass); c.clip(); c.strokeStyle = c.fillStyle = HUDGREEN; glow(c, 'rgba(0,110,62,.75)', 2.6); c.lineWidth = 1.5; c.lineCap = 'round';      // a deeper green round every line: over cloud and sand it would be lost without
    /* horizon and ladder, about the nose */
    c.save(); c.translate(X, N); c.rotate(-d.bank * RAD); if (d.ins) {
      const Y = v => (d.pitch - v) * D; c.lineWidth = 1.7; line(c, [-230, Y(0)], [230, Y(0)]); c.lineWidth = 1.5;
      for (let v = -20; v <= 30; v += 5) { const y = Y(v); if (!v || Math.abs(y) > 420) continue; for (const s of [-1, 1]) { if (v > 0) line(c, [s * 27, y], [s * 80, y], [s * 80, y + 9]); else { line(c, [s * 80, y - 9], [s * 80, y], [s * 70, y]); line(c, [s * 60, y], [s * 49, y]); line(c, [s * 40, y], [s * 28, y]); } if (v % 10 === 0) T(String(Math.abs(v)), s * 91, y - (v > 0 ? -5 : 5), { w: 6, p: 8 }); } }
    } c.restore();
    /* speed, heading, height: they stand a little over the cross, and lower for the approach */
    const hy = d.m === 'app' ? N + 77 : N - 57, fight = d.m === 'mag' || d.m === '530' || d.m === 'can', ty = d.m === 'mag' || d.m === 'can' ? N + 40 : hy, cents = String(d.alt % 100).padStart(2, '0'), tops = String(Math.floor(d.alt / 100) || '');
    T(String(d.ias), X - 86, ty, { ...big, ...Rt }); if (d.mach && d.m !== 'app') T(d.mach, X - 84, ty + 17, Rt);
    T(tops, X + 116, ty, { ...big, ...Rt }); T(cents, X + 127, ty + 2, Lt); if (d.h) T(d.h + ' H', X + 144, ty + 17, { ...Rt, p: 8.4 });
    if (d.ins) { c.save(); c.beginPath(); c.rect(X - 56, hy - 14, 112, 34); c.clip(); for (let a = Math.ceil((d.hdg - 20) / 5) * 5; a <= d.hdg + 20; a += 5) { const x = X + (a - d.hdg) * 3.2; if (a % 10) spot(c, x, hy + 15, 1); else { line(c, [x, hy + 10], [x, hy + 16]); T(String(((a + 360) % 360) / 10).padStart(2, '0'), x, hy, { w: 7.4, p: 9.4 }); } } c.restore(); }
    line(c, [X, hy + 18], [X, hy + 28]); if (d.m !== 'sol') line(c, [X, hy + 18], [X - 4, hy + 28], [X + 4, hy + 28], [X, hy + 18]);      // where you point, and in the air the way you go round it (pages 88 and 215)
    if (d.m === 'mag' || d.m === 'can') { line(c, [X - 11, N], [X + 11, N]); line(c, [X, N - 11], [X, N + 11]); }
    /* where you go, and the two arrowheads: over it you speed up, under it you slow down */
    const m = N + (d.pitch - d.vv) * D, my = Math.max(112, Math.min(494, m)), ch = N + (d.pitch - d.chev) * D, wide = d.m === 'app' ? 64 : 69;
    if (d.ias > 30) { ring(c, X, my, 6.4); line(c, [X - 24, my], [X - 6.6, my]); line(c, [X + 6.6, my], [X + 24, my]); line(c, [X, my - 6.6], [X, my - 13]);
      if (d.m !== 'sol') for (const s of [-1, 1]) line(c, [X + s * (wide + 7), ch - 6.6], [X + s * (wide - 6.6), ch], [X + s * (wide + 7), ch + 6.6]); }
    if (d.m === 'nav' && d.ins) { const x = X + d.err * D * .8, y = my - 6; line(c, [x - 6, y + 8], [x - 6, y - 3], [x, y - 10], [x + 6, y - 3], [x + 6, y + 8]); T(d.wp + ' N 01', X + 117, hy + 196, { p: 8.6 }); }
    if (d.m === 'sol') {
      const w = [...d.jx].length * 8 + 8; T(d.jx, X, N + 52); c.strokeRect(X - w / 2, N + 43, w, 18);
      if (d.t) { const y = N + own.T_UNDER * D; line(c, [X - 32, y], [X + 32, y]); line(c, [X, y], [X, y - 14]); }
      if (d.warn) for (let i = -1.5; i < 2; i++) line(c, [X + i * 13 - 7, N + 250], [X + i * 13 + 7, N + 222]);      // four strokes across: a PANNE (page 92)
    }
    if (d.m === 'app') {
      const y = N + own.BRACKET * D; for (const s of [-1, 1]) line(c, [X + s * 51, y - 16], [X + s * 56, y - 16], [X + s * 56, y + 16], [X + s * 51, y + 16]);
      if (d.rw) { const [near, far, a, b, side] = d.rw, hz = N + d.pitch * D, x = X + side * D; line(c, [x - a * D, hz + near * D], [x - b * D, hz + far * D], [x + b * D, hz + far * D], [x + a * D, hz + near * D], [x - a * D, hz + near * D]); c.setLineDash([9, 7]); line(c, [x, hz + 4], [x, 510]); c.setLineDash([]); const q = hz + 3 * D; c.strokeRect(x - 9.5, q - 9.5, 19, 19); }
      if (d.low >= 0) { const q = N + (d.pitch + 3) * D, e = N + (d.pitch + (d.rw ? d.rw[0] : 99)) * D; let y = d.rw && Math.abs(q - my - 24) < 17 ? q + 18 : my + 24; if (Math.abs(e - y) < 10) y = e + 12; T(String(d.low), X, y); }      // clear of the square and of the near end
    }
    if (fight) weapons(c, d, { X, N, D, T, Rt, Lt });
    c.restore();
  },
  read: own.hudSays,
});
