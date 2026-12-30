/* ============================================================
   AV-8B · THE GLASS
   What is drawn with light, or counted on little wheels, and shows in more than one photo:
   the up-front control and its option windows, the pages of the two big displays, the ENGINE
   panel, the HUD, the lights beside the UFC and at the right knee, flaps, gear, fuel,
   hydraulics and the armament windows. A photo gives the corners of a thing; it is drawn on a
   flat sheet of its own and laid into them. What each shows comes from the systems file, as
   plain values.

   The photos were taken in the air, or in a lamp test, with a good deal alight. What is burned in
   is painted over in the color of its dark window, lit or not, so nothing shows through. Every function
   also takes a `face`, the name of a clean cut-out in `art`: then that is laid down first and nothing is
   painted over it, only what is lit is added; the figures of the ENGINE panel and of the displays alone are always on a dark of
   their own. The HUD, which has a landscape behind it, needs one. `clean` says the photo's own window is dark already.

   Corners are top left, top right, bottom left, bottom right, in photo pixels, read off each photo
   at two to four times its size; where a photo shows only a part of a thing they lie outside it.
   `clip` is the part that can be seen, where something stands in front.
   ============================================================ */
import { agHud } from './aghud.js';
import { chartOf, NM, SEA } from './charts.js';
import { podPicture } from '../../kit/sensors.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
/* letters, from the bulb behind their middle outwards, and the glow round them */
const LIT = [['#f4fff2', '#e2fbe2', '#aee6ba'], 'rgba(40,190,80,.8)'], RED = [['#ff2414', '#ee1810', '#981420'], 'rgba(170,12,6,.8)'], AMBER = [['#ffe822', '#ffae16', '#e8330e'], 'rgba(200,60,0,.8)'];
const DOT = '#52e2a0', DOTGLOW = 'rgba(0,160,76,.95)', WHEEL = '#dcdbd3', HUDGREEN = 'rgba(96,228,96,.95)';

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
   the one that has the middle of q going in? */
const pushed = q => { if (typeof document === 'undefined' || !document.querySelectorAll) return 0; const [x, y] = middle(q);
  for (const { style: b } of document.querySelectorAll('.part.button.in')) { const l = x - parseFloat(b.left), t = y - parseFloat(b.top); if (l > 0 && t > 0 && l < parseFloat(b.width) && t < parseFloat(b.height)) return 1; } return 0; };
function sunk(c, q, on, paint) {
  if (!on) return paint();
  const [x, y] = middle(q); c.save(); c.translate(x, y + .6); c.scale(.93, .93); c.translate(-x, -y); paint(); c.fillStyle = 'rgba(0,0,0,.28)'; path(c, four(q)); c.fill(); c.restore();
}
const record = (g, name, edge, rest, by) => ({ id: g.id, view: g.view, kind: 'inst', name: g.name || name, deco: g.deco, art: g.art, ...frame(edge, by), ...rest });
const rect = (x, y, X, Y) => [[x, y], [X, y], [x, Y], [X, Y]];
/* a box round a middle, half as wide and high, `t` degrees clockwise */
const tilted = (x, y, a, b, t = 0) => { const p = Math.cos(t * RAD), s = Math.sin(t * RAD); return [[-a, -b], [a, -b], [-a, b], [a, b]].map(([u, v]) => [x + u * p - v * s, y + u * s + v * p]); };

/* ---------------- letters made of strokes ----------------
   on a grid 4 wide and 6 high, two figures to a point: the big displays and the HUD. A has a round top there and 1 a foot;
   a point, a colon and a degree are little rings (pages 84, 113 and 390) */
const STROKES = {
  A: '060110304146 0343', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110', 1: '112026 1636', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '36300444', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '?': '01103041422325', '#': '1016 3036 0242 0444', _: '0646', '-': '1333', '\u2013': '0343', '+': '0343 2125', '/': '0640', ',': '2516', '*': '2125 0244 0442', "'": '2021', '%': '0640', '\u03b1': '4125150402112145', '|': '2026', '(': '30212536', ')': '10212516', '=': '0242 0444',
};
/* x, y is the middle of the word, or of its first or last letter; w and h of a letter and p from one to the next. Wider than `most`, and it is squeezed */
const RINGS = { '?': [[2, 5.8]], '.': [[2, 5.5]], ':': [[2, 1.6], [2, 4.4]], '\u00b0': [[2, 1]], '%': [[.8, 1], [3.2, 5]] };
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
const down = (c, s, x, y, o = {}) => { const l = [...s], st = o.step || 13.7; l.forEach((t, i) => words(c, t, x, y + (i - (l.length - 1) / 2) * st, o)); if (o.frame) c.strokeRect(x - o.frame, y - l.length * st / 2 - 7, o.frame * 2, l.length * st + 14); };
/* the letters printed on the lights, thinner and rounder */
const PRINT = {
  A: 'M0,6L2,0L4,6M.8,4L3.2,4', B: 'M0,0L0,6L2.2,6C4.5,6 4.5,2.9 2.2,2.9L0,2.9M2.2,2.9C4.1,2.9 4.1,0 2.2,0L0,0', C: 'M4,1.2C3,-.6 0,-.5 0,3C0,6.5 3,6.6 4,4.8', D: 'M0,0L0,6L1.6,6C4.9,6 4.9,0 1.6,0L0,0', E: 'M3.6,0L0,0L0,6L3.6,6M0,2.9L3.2,2.9', F: 'M3.6,0L0,0L0,6M0,2.9L3.1,2.9',
  G: 'M4,1.2C3,-.6 0,-.5 0,3C0,6.6 3.2,6.7 4,4.8L4,3.3L2.3,3.3', H: 'M0,0L0,6M4,0L4,6M0,2.9L4,2.9', I: 'M2,0L2,6', J: 'M3.2,0L3.2,4.4C3.2,6.5 .2,6.5 .2,4.3', K: 'M0,0L0,6M3.8,0L0,3.7M1.3,2.5L4,6', L: 'M.2,0L.2,6L3.6,6', M: 'M0,6L0,0L2,4.4L4,0L4,6', N: 'M0,6L0,0L4,6L4,0', O: 'M2,0C-.7,0 -.7,6 2,6C4.7,6 4.7,0 2,0',
  P: 'M0,6L0,0L2.2,0C4.6,0 4.6,3.3 2.2,3.3L0,3.3', R: 'M0,6L0,0L2.2,0C4.6,0 4.6,3.3 2.2,3.3L0,3.3M2,3.3L4,6', S: 'M3.8,1.1C3,-.4 .2,-.4 .2,1.5C.2,3.3 4,2.7 4,4.5C4,6.5 .8,6.5 0,4.8', T: 'M0,0L4,0M2,0L2,6', U: 'M0,0L0,4C0,6.7 4,6.7 4,4L4,0', V: 'M0,0L2,6L4,0', W: 'M-.3,0L1,6L2,1.4L3,6L4.3,0', X: 'M0,0L4,6M4,0L0,6', Y: 'M0,0L2,3L4,0M2,3L2,6', Z: 'M0,0L4,0L0,6L4,6',
  0: 'M2,0C-.7,0 -.7,6 2,6C4.7,6 4.7,0 2,0', 1: 'M1.2,1L2.2,0L2.2,6', 2: 'M.2,1.7C.3,-.6 3.8,-.6 3.7,1.8C3.6,3 1.4,4.4 .1,6L3.8,6', 5: 'M3.6,0L.7,0L.3,2.8C1.6,1.7 4,2.2 4,4C4,6.3 .8,6.7 0,4.9', '/': 'M0,6L4,0', '-': 'M.6,3L3.4,3', '\u00b0': 'M2,0C.8,0 .8,2 2,2C3.2,2 3.2,0 2,0',
};
for (const k in PRINT) PRINT[k] = PRINT[k].match(/[MLC][^MLC]*/g).map(t => [{ M: 'moveTo', L: 'lineTo', C: 'bezierCurveTo' }[t[0]], t.slice(1).match(/-?[\d.]+/g).map(Number)]);
const SLIM = { I: .3, 1: .5, L: .9, ' ': .7, M: 1.12, W: 1.2, '-': .8 };
/* x, y the middle of the word; the letters are as wide as they need */
function print(c, s, x, y, { w, h, gap = w * .42, thick = h * .13, most }) {
  const wide = ch => (SLIM[ch] || 1) * w; let all = [...s].reduce((n, ch) => n + wide(ch) + gap, -gap), k = most && all > most ? most / all : 1;
  let at = x - all * k / 2; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  for (const ch of s) { const v = wide(ch), slim = ch === 'I' || ch === '1'; for (const [f, p] of PRINT[ch] || []) c[f](...p.map((u, i) => i % 2 ? y + (u - 3) * h / 6 : at + k * (slim ? v / 2 + (u - 2) * w / 4 : u * v / 4))); at += (v + gap) * k; }
  c.stroke();
}

/* ---------------- letters made of dots ----------------
   the UFC and the ODU: sixteen bars to a letter, each a row of green dots. a A top, b c right, d D bottom, e f left, g G middle,
   i l the post, h j k m the slanting ones. Its B is a post with a 3, its 6 has no roof (pages 84, 92 and 107) */
const BAR = { a: [0, 0, .5, 0], A: [.5, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, .5, 1], D: [.5, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, .5, .5], G: [.5, .5, 1, .5], h: [0, 0, .5, .5], i: [.5, 0, .5, .5], j: [1, 0, .5, .5], k: [0, 1, .5, .5], l: [.5, .5, .5, 1], m: [1, 1, .5, .5] };
const DOTS = { A: 'aAbcefgG', B: 'aAbcdDilG', C: 'aAdDef', D: 'aAbcdDil', E: 'aAdDefg', F: 'aAefg', G: 'aAcdDefG', H: 'bcefgG', I: 'aAdDil', K: 'efgjm', L: 'dDef', M: 'bcefhj', N: 'bcefhm', O: 'aAbcdDef', P: 'aAbefgG', Q: 'aAbcdDefm', R: 'aAbefgGm', S: 'aAcdDfgG', T: 'aAil', U: 'bcdDef', V: 'efkj', W: 'bcefkm', X: 'hjkm', Y: 'hjl', Z: 'aAjkdD',
  0: 'aAbcdDef', 1: 'bc', 2: 'aAbdDegG', 3: 'aAbcdDG', 4: 'bcfgG', 5: 'aAcdDfgG', 6: 'cdDefgG', 7: 'aAbc', 8: 'aAbcdDefgG', 9: 'aAbcfgG', '/': 'jk', '*': 'gGhijklm', '-': 'gG' };
/* three dots to a bar, and none in the corners. A figure of the UFC has whole bars across, with three dots as well; a letter has two halves */
function dots(c, s, x, y, w, h, p, halves) {                                        // x, y the top left of the first letter, p from one to the next
  c.shadowColor = DOTGLOW; c.shadowBlur = h * .16; c.fillStyle = DOT;
  const r = Math.min(h * .043, 1.4), put = (X, Y) => spot(c, X, Y, r), low = [.09, .25, .41];
  let at = x;
  for (const ch of s) {
    if (ch === ':') { for (const v of [.1, .27, .73, .9]) put(at + w * .3, y + h * v); at += p * .62; continue; }
    if (ch === '.') { for (const v of [.36, .62]) put(at + w * v, y + h); at += p; continue; }
    if (ch === '\u00b0') { for (const u of [.25, .5, .75]) for (const v of [0, .5]) put(at + w * u, y + h * v); for (const v of low.slice(0, 2)) for (const u of [0, 1]) put(at + w * u, y + h * (v + .05)); at += p; continue; }
    if (ch === "'") { for (const v of low) put(at + w * .5, y + h * v); at += p * .7; continue; }
    const l = DOTS[ch] || '', digit = !halves && ch >= '0' && ch <= '9';
    for (const b of l) { const [u, v, U, V] = BAR[b], across = v === V; if (across && digit) { if (b !== 'A' && b !== 'D' && b !== 'G') for (const m of [.25, .5, .75]) put(at + w * m, y + h * v); continue; }
      for (const m of across ? [.14, .5, .86] : [.18, .5, .82]) put(at + w * (u + (U - u) * m), y + h * (v + (V - v) * m)); }
    at += p;
  }
  c.shadowBlur = 0;
}
const wide = (s, p, w) => [...s].reduce((n, ch) => n + (ch === ':' ? p * .62 : ch === "'" ? p * .7 : p), 0) - p + w;

/* ---------------- figures on little wheels ---------------- painted, white, thin and round, on a grid 4 wide and 6 high */
const FIGURE = {
  0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); }, 1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(2.9, 6); c.lineTo(2.9, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(3, 0); c.lineTo(.5, 3.2); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); },
  8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.5, 2.8); c.lineTo(1, 6); },
};
function figure(c, n, x, y, w, h, ink = WHEEL, thick = h * (h > 30 ? .08 : .1)) { if (!FIGURE[n]) return; c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); FIGURE[n](c); c.restore(); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
/* a row of wheels: the middles of the first and the last figure, how many, how high they are. Its window is painted dark, and the figures laid in */
function wheels(c, [a, b, n, h, o = {}], s, ink) {
  const dx = (b[0] - a[0]) / (n - 1), dy = (b[1] - a[1]) / (n - 1), p = Math.hypot(dx, dy);
  c.save(); c.transform(dx / p, dy / p, -dy / p + (o.lean || 0), dx / p, a[0], a[1]);
  if (!o.clean) { const l = -p * .5, r = p * (n + (o.more || 0)); c.fillStyle = o.glass || 'rgb(17,18,20)'; c.fillRect(l, -h * .66, r, h * 1.32);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(l, -h * .66, r, h * .16); for (let i = 1; i < n; i++) c.fillRect(p * (i - .5) - h * .02, -h * .66, h * .05, h * 1.32); }      // the lip over them, and the gaps between
  [...s].forEach((t, i) => figure(c, t, i * p, 0, Math.min(p * .62, h * .58), h, o.ink || ink));
  c.restore();
}
const rowEdge = ([a, b, n, h]) => { const p = Math.hypot(b[0] - a[0], b[1] - a[1]) / (n - 1); return [a, b].flatMap(([x, y]) => [[x - p, y - h], [x + p, y + h]]); };

/* ============================================================
   THE UP-FRONT CONTROL      ufc, channels, odu({ id, view, name, deco, face, art })
   ============================================================ */
export const UFC = { front: rect(1133, 209, 1413, 257), frontR: [[192, 141], [536, 137], [196, 203], [538, 200]], hud: rect(762, 778, 1010, 822), fight: rect(863, 579, 1061, 614) };
export const CHANS = { front: [[[1025, 477], [1106, 477.5], [1025, 526.5], [1105.5, 527]], [[1425, 480], [1505.5, 480.5], [1424.5, 530.5], [1504, 531]]], frontR: [[[86, 471], [183, 469], [90, 533], [187, 530]], [[577, 462], [674, 459], [579, 519], [677, 516]]], hud: [rect(668, 1016, 743, 1058), rect(1026.5, 1012, 1100.5, 1053)], fight: [rect(787, 770, 847, 806), rect(1075, 767.5, 1135, 803.5)], sill: [null, [[33, 320], [127, 300], [52, 392], [148, 366]]] };
const W4 = (x, y, w = 125, h = 28) => rect(x, y, x + w, y + h);
export const ODU = { front: [W4(736, 248.5), W4(735.5, 302.5), W4(736.5, 356.5), W4(570.5, 303.5, 121), W4(571, 356.5, 120)], hud: [null, W4(454.5, 766.5, 64, 25), W4(454.5, 815, 64, 25), W4(297.5, 766.5, 112, 25), W4(297.5, 815, 112, 25)], fight: [W4(622, 555, 48, 20), W4(622, 594, 48, 20), W4(622, 632.5, 48, 20), W4(502, 594, 90, 20), W4(502, 632.5, 90, 20)] };
const PANE = { front: 'rgb(16,17,17)', frontR: 'rgb(12,12,10)', hud: 'rgb(7,8,7)', fight: 'rgb(6,7,6)', sill: 'rgb(6,6,6)' };
const dim = (c, w, h, g, ink = PANE[g.view]) => { if (g.face || g.clean) return; c.fillStyle = ink; c.fillRect(0, 0, w, h); const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(.3, 'rgba(0,0,0,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); };
export const ufc = g => record(g, 'UP-FRONT CONTROL', UFC[g.view], {
  data: own.ufcPicture,
  draw(c, d, A) { if (g.face) A.face(g.face); lay(c, UFC[g.view], 344, 62, k => { dim(k, g.view === 'frontR' ? 349.5 : 344, 62, g); const P = 25.5; if (d.l) dots(k, d.l, 13, 16, 31, 31, 41); if (d.r) dots(k, d.r, 332 - wide(d.r, P, 18), 14, 18, 35, P); }); },
  read: own.ufcSays,
});
export const channels = g => { const q = CHANS[g.view]; return record(g, 'COMM CHANNELS', q.filter(Boolean).flat(), {
  data: S => ({ a: own.channel(S, 1), b: own.channel(S, 2) }),
  draw(c, d, A) { if (g.face) A.face(g.face); [d.a, d.b].forEach((t, i) => q[i] && lay(c, q[i], 97, 60, k => { dim(k, 97 + ({ frontR: 6, hud: 6.5 }[g.view] || 0), 60, g); if (t) dots(k, t, 56, 14, 36, 33, 40, 1); })); },
  read: own.channelsSay,
}); };
export const odu = g => { const q = ODU[g.view]; return record(g, 'OPTION DISPLAY', q.filter(Boolean).flat(), {
  data: S => ({ w: own.oduPicture(S) }),
  draw(c, d, A) { if (g.face) A.face(g.face); d.w.forEach((t, i) => q[i] && lay(c, q[i], q[i][1][0] - q[i][0][0] < 80 ? 64 / 112 * 125 : 125, 28, k => { dim(k, 125, 28, g, g.view === 'hud' ? 'rgb(13,13,11)' : undefined); if (!t) return; const on = t[0] === ':'; k.save(); k.beginPath(); k.rect(0, 0, 125, 28); k.clip(); if (on) dots(k, ':', 3, 4, 20, 20.5, 26); dots(k, on ? t.slice(1) : t, 21, 4, 19, 20.5, 26, 1); k.restore(); })); },
  read: own.oduSays,
}); };

/* ============================================================
   THE TWO BIG DISPLAYS      mpcd({ id, view, side:'l'|'r', name, deco, face, art })
   Pages are drawn 400 by 400. Where a word stands was read off the pages in the guide (84, 86, 106, 136 and 146) and in
   the photos, and is the same in all of them: the words of the buttons at COL along the top and the foot, at ROW down the sides.
   `q` was fitted to the rings, dots and words burned into each photo, within a pixel or so. The glass lies in front of the page, so it
   may end before a corner or after it: `clip` is its edge, a pixel or two past what was burned in. The front photo is of an
   older DCS, in which the rows stood closer together: `rows`, and the RWR rings were smaller: `rings`.
   ============================================================ */
export const MPCD = {
  l: { front: { q: [[538.2, 518.9], [882.1, 517.8], [553.5, 848.2], [886.8, 849.7]], clip: [[540, 524.6], [885.2, 526.4], [889, 849], [550.4, 845]], rows: .92 }, frontR: { q: [[-296.3, 567.4], [129.1, 550.6], [-273.6, 969.1], [159.8, 951.6]], clip: [[0, 688], [71, 687], [79, 768], [148, 769], [161, 946.5], [0, 954.5]] },
    instr: { q: [[14.3, -94.5], [503.1, -94.9], [88.7, 368.3], [539.8, 365.2]], clip: [[0, 0], [400, 0], [401, 66], [408, 69], [527, 69], [543, 363.5], [86, 363.5], [28, 0]] }, hud: { q: [[270.6, 957.3], [601.8, 957.3], [270.6, 1279.8], [601.8, 1279.8]], clip: [[266.8, 963], [549, 961.5], [550.4, 1080], [270.2, 1080]] },
    fight: { q: [[483, 758], [741, 757.5], [490.5, 1000], [745.5, 999]], clip: [[483.4, 758], [692.6, 758], [696, 891.5], [743.4, 891.5], [745.6, 996], [743, 999], [491, 1000]], rows: .92, rings: .93 },
    lfwd: { q: [[1896.5, -340.8], [2348.9, 2.4], [1641, 73.4], [2093.4, 416.7]], clip: [[1697, 0], [1920, 0], [1920, 293], [1639.5, 91.5]] } },
  r: { frontR: { q: [[863.3, 539], [1288.5, 527.1], [882, 941.3], [1275.1, 925.2]], clip: [[868.5, 543.5], [1282.5, 533.5], [1286, 925.5], [877.5, 934]] }, front: { q: [[1486.6, 541.7], [1840, 547.5], [1468.7, 875.6], [1809.8, 880.8]], clip: [[1596.5, 548], [1845, 550.5], [1819.5, 878], [1468.5, 875], [1473, 721], [1514, 721], [1514, 733], [1584.5, 733]], rows: .92, rings: .93 },
    instr: { q: [[1333.6, -75.5], [1836.6, -74], [1317.4, 385.5], [1758.7, 383.8]], clip: [[1391, 0], [1823, 0], [1791, 380], [1313, 377.5], [1325.5, 179], [1384.5, 178.5], [1385.5, 165], [1388, 78]] }, hud: { q: [[1172, 961], [1480, 960], [1174, 1231], [1478, 1230]], clip: [[1192, 965], [1475, 965], [1473, 1080], [1192, 1080]] },
    fight: { q: [[1187, 764], [1436.5, 763.5], [1181, 1001.5], [1429, 999.5]], clip: [[1210.8, 763.6], [1436.6, 763.6], [1429.6, 996], [1426, 999.5], [1181, 1002], [1180.4, 943.6], [1208.4, 943.6]], rows: .92, rings: .93 },
    sill: { q: [[93.3, 272.3], [581.1, 113.8], [257.3, 702.8], [673.5, 512]], clip: [[249, 226], [596, 122], [684, 513.5], [249, 686], [218.5, 606], [262, 594], [349, 562]] } },
};
const COL = [73.7, 136.7, 200.5, 264, 328], ROW = [67, 131.5, 197, 263, 329], MID = [204, 199];
const top = (c, l, y = 16) => l.forEach((s, i) => s && words(c, s.replace('=', ''), COL[i], y, { box: s[0] === '=' }));
const side = (c, x, l, d) => l.forEach((s, i) => s && down(c, s.replace('=', ''), x, 197 + (ROW[i] - 197) * (d.rows || 1), { frame: s[0] === '=' && (d.rows ? 8 : 10), step: s.length > 4 ? 12 : 13.7 * (d.rows || 1) }));
const foot = (c, l) => top(c, l, 385);
/* the sizes of letters: figures of a page, and those it shouts */
const BODY = { w: 5.9, h: 10.6, p: 7.9 }, LOUD = { w: 8.2, h: 15, p: 11.3, thick: 1.9 };
const arrow = (c, x, y, Y) => { line(c, [x, y], [x, Y]); const t = Math.sign(Y - y); c.beginPath(); c.moveTo(x - 4.2, Y - t * 3); c.quadraticCurveTo(x, Y + t * 8, x + 4.2, Y - t * 3); c.closePath(); c.fill(); };

/* ---------------- the moving map ----------------
   The real one is a paper chart that DCS carries, laid with your heading up. This is drawn like it and is nobody's country, though its
   valley, river and towns lie much as round Kutaisi on page 85: the heights are made up once, tinted by height, with contour lines and shade on the slopes
   away from the light, then streams, roads, railways, towns and names on top. Round the ship it is the sea, with a coast in the east (page 89).
   A sheet is 640 by 640 of the page's units, north up, the jet in the middle, and is made when a map is first shown. It does not scroll. */
const SHEET = 640, FINE = 1.8;
const TINT = [[0, 203, 203, 207], [76, 208, 203, 150], [152, 209, 196, 122], [305, 214, 182, 98], [610, 215, 154, 80], [1000, 206, 131, 68], [1500, 194, 112, 62]];      // from this height up, each with a line round it
const TOWN = [[65, -55, 13, 'KUTAISI'], [-39, 22, 9, 'Samtredia'], [-95, 10, 6, 'Abasha'], [-149, -12, 9, 'Senaki'], [-35, -64, 6, 'Tsulukidze'], [-141, 81, 6, "Lanch'khuti"], [-60, 95, 6, 'Chokhatauri'], [-215, -130, 7, 'ZUGDIDI'], [28, 48, 4, 'Vani'], [38, -80, 5, 'Tsqaltubo'], [167, -45, 4, 'Terzhola'], [160, -120, 6, 'Tqibuli'], [-187, 155, 8, "Ozurget'i"], [109, 32, 4, 'Baghdadi'], [-288, 12, 9, "P'OT'I"], [-125, -88, 4, 'Dzhikha'], [-120, -142, 4, "Ch'khorotsqu"], [215, 30, 5, 'Zestaponi'], [250, -60, 5, 'Sachkhere'], [-10, 215, 6, 'Akhaltsikhe'], [120, 170, 5, 'Abastumani'], [-240, 230, 7, "BAT'UMI"], [60, -230, 5, 'Mestia'], [-60, -190, 4, 'Khaishi']];
const ROUTE = [[[-288, 12], [-215, 2], [-149, -12], [-95, 10], [-39, 22], [0, 14], [65, -38], [110, -20], [167, -45], [250, -60]], [[-215, -130], [-180, -60], [-149, -12]], [[-215, -130], [-120, -142], [-60, -190]], [[-120, -142], [-125, -88], [-149, -12]], [[-39, 22], [-35, -64], [38, -80], [65, -55]], [[-95, 10], [-35, -64], [-120, -142]], [[-39, 22], [28, 48], [109, 32], [130, -10], [167, -45]], [[-39, 22], [-60, 95], [-187, 155], [-240, 230]], [[-141, 81], [-60, 95], [40, 120], [120, 170], [-10, 215]], [[-288, 12], [-141, 81], [-187, 155]], [[65, -55], [70, -140], [60, -230], [40, -300]], [[65, -55], [160, -120], [250, -60], [300, -40]], [[109, 32], [130, 100], [120, 170]], [[-240, 230], [-120, 250], [-10, 215], [60, 300]], [[215, 30], [260, 70], [300, 160]]];
const RAIL = [[[-300, 40], [-215, 18], [-149, -8], [-95, 14], [-39, 26], [60, -30], [100, -22], [215, 26], [300, 40]], [[-39, 26], [-90, 60], [-141, 78], [-187, 150], [-240, 236], [-250, 300]], [[65, -55], [110, -90], [160, -118]]];
const RIVER = [[5.4, [[-310, 36], [-250, 44], [-190, 38], [-150, 40], [-112, 50], [-84, 42], [-58, 34], [-30, 18], [2, 24], [32, 30], [58, 22], [82, 2], [92, -10], [70, -34], [58, -70], [62, -110], [54, -140], [72, -172], [66, -210], [90, -250], [80, -310]]], [3.4, [[92, -10], [140, -28], [190, -18], [240, 4], [310, 20]]], [3, [[-50, 32], [-46, -6], [-42, -58], [-26, -96], [2, -122], [18, -160], [6, -200], [30, -260], [10, -310]]], [2.4, [[-196, 38], [-178, -40], [-196, -110], [-170, -190], [-190, -310]]], [2, [[-84, 42], [-92, -20], [-76, -70]]], [2.2, [[82, 2], [108, 60], [150, 110], [160, 190], [130, 310]]], [2.2, [[-310, 130], [-230, 128], [-180, 170], [-120, 200], [-60, 300]]]];
const noise = seed => { const n = 64, g = new Float32Array(n * n); let r = seed; for (let i = 0; i < n * n; i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; g[i] = (r >> 8 & 0xffff) / 0xffff; }
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = (i & 63), q = (p + 1) & 63, k = (j & 63) * 64, l = ((j + 1) & 63) * 64; return (g[k + p] * (1 - a) + g[k + q] * a) * (1 - b) + (g[l + p] * (1 - a) + g[l + q] * a) * b; }; };
const wind = (c, P) => { c.beginPath(); c.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(...P[i], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); c.lineTo(...P[P.length - 1]); c.stroke(); };
const sheets = {};
function sheetOf(sea) {
  const key = sea ? 'sea' : 'land'; if (sheets[key] !== undefined) return sheets[key];
  const v = sheets[key] = canvas(SHEET * FINE, SHEET * FINE), c = v && v.getContext('2d'); if (!c) return null;
  const n = SHEET, a = noise(7), b = noise(91), t = noise(405), half = n / 2, H = new Float32Array((n + 1) * (n + 1)), smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  /* heights, in meters: a plain along the river, wider to the west, and folds that run down to it */
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = i - half, y = j - half, wx = x + 26 * (b(x / 70 + 9, y / 70) - .5), wy = y + 26 * (b(x / 70, y / 70 + 31) - .5), f = (a(wx / 62, wy / 62) + .5 * a(wx / 29 + 7, wy / 29) + .26 * a(wx / 13, wy / 13 + 5)) / 1.76, ridge = 1 - Math.abs(2 * a(wx / 44 + 20, wy / 80 + 3) - 1), fold = 1 - Math.abs(2 * b(wx / 17, wy / 34) - 1), small = t(x / 6, y / 6);
    if (sea) { const s = x - 196 - 60 * (a(y / 60, 3.3) - .5) - 22 * (b(y / 17, 8) - .5) + y * .16; H[j * (n + 1) + i] = s < 0 ? -1 : 100 + s * 5 * (.4 + f) + 420 * fold * smooth(s / 90) + 40 * small; continue; }
    const off = y - 6 - 16 * Math.sin(x / 95 + .7), room = (off < 0 ? 74 : 48) - x * .16 + 46 * (f - .5), u = Math.max(0, Math.abs(off) - room);
    H[j * (n + 1) + i] = 26 + 74 * f + smooth(u / 30) * 150 * (.4 + f) + smooth(u / 120) * (220 + 1500 * ridge * f + 700 * fold * (.35 + f) + 300 * (1 - Math.abs(2 * t(wx / 9, wy / 15) - 1)) * f) + (18 + 40 * smooth(u / 60)) * (small - .5) + 26 * (t(x / 14, y / 14) - .5);
  }
  const at = (x, y) => { const i = Math.min(n - 1, Math.floor(x)), j = Math.min(n - 1, Math.floor(y)), u = x - i, w = y - j, k = j * (n + 1) + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - w) + (H[k + n + 1] * (1 - u) + H[k + n + 2] * u) * w; };
  if ('createImageData' in c) {
    const R = v.width, img = c.createImageData(R, R), D = img.data, step = 76.2;
    for (let Y = 0, o = 0; Y < R; Y++) for (let X = 0; X < R; X++, o += 4) {
      const x = X / FINE, y = Y / FINE, h = at(x, y), dx = at(Math.min(n, x + 1), y) - h, dy = at(x, Math.min(n, y + 1)) - h, steep = Math.hypot(dx, dy) + .2; let i = 0; while (i < TINT.length - 1 && h > TINT[i + 1][0]) i++;
      const q = TINT[i], p = TINT[Math.max(0, i - 1)], k = i ? Math.min(1, (h - q[0]) / steep * FINE) : 1; let r = p[1] + (q[1] - p[1]) * k, g = p[2] + (q[2] - p[2]) * k, e = p[3] + (q[3] - p[3]) * k;
      if (h < 0) { r = 186; g = 196; e = 209; }
      else {
        const U = x - half, V = y - half, wood = h < 150 && (Math.hypot((U + 268) / 72, (V - 62) / 40) + .8 * (b(x / 16, y / 16) - .5) < 1 || Math.hypot((U - 108) / 34, (V - 14) / 11) + .8 * (b(x / 9, y / 9) - .5) < 1) ? 1 : h > 400 ? smooth((t(x / 34, y / 34 + 9) - .58) * 7) * .42 : 0; r += (124 - r) * wood; g += (146 - g) * wood; e += (70 - e) * wood;
        const slope = (-dx * .75 - dy * .66) / 26, dark = smooth(slope) * .74; r += (74 - r) * dark; g += (62 - g) * dark; e += (54 - e) * dark;      // lit from the north-west
        if (h > 60) { const z = h / step, near = Math.abs(z - Math.round(z)) * step / steep, l = Math.max(0, 1 - near * 1.7) * (steep > 2.4 ? .58 : .42); r += (126 - r) * l; g += (70 - g) * l; e += (40 - e) * l; }
      }
      const grain = 1 + ((X * 7919 + Y * 104729 ^ X * Y) % 13 - 6) * .0035; D[o] = r * grain; D[o + 1] = g * grain; D[o + 2] = e * grain; D[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  c.setTransform(FINE, 0, 0, FINE, half * FINE, half * FINE); c.lineCap = c.lineJoin = 'round';
  const say = (s, x, y, size, ink, turn = -11, o = '') => { c.save(); c.translate(x, y); c.rotate(turn * RAD); c.font = `${o} ${size}px Arial, Helvetica, sans-serif`; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); };
  /* lines of the grid, with a tick for every minute */
  const grid = (turn, gaps, ink, wide, tick) => { c.save(); c.rotate(turn * RAD); c.strokeStyle = ink; for (const [across, from, by] of gaps) for (let g = from; g < 460; g += by) { c.lineWidth = wide; const P = u => across ? [u, g] : [g, u]; line(c, P(-460), P(460)); if (tick) { c.beginPath(); for (let u = -460, i = 0; u < 460; u += tick, i++) { const l = i % 5 ? 1.4 : 2.8; c.moveTo(...(across ? [u, g - l] : [g - l, u])); c.lineTo(...(across ? [u, g + l] : [g + l, u])); } c.stroke(); } } c.restore(); };
  if (sea) {
    grid(-3, [[1, -330, 205], [0, -372, 236]], 'rgba(34,38,46,.9)', .8, 8.2); grid(1.5, [[1, -286, 142], [0, -300, 150]], 'rgba(92,150,196,.75)', .8, 0);
    say('XE  YE', -46, 158, 11, '#4b7fae', -3); say('XD  YD', -46, 176, 11, '#4b7fae', -3); say('62', 214, -96, 19, '#20242c', -3, 'bold'); say('24', 60, 130, 19, '#27325c', -3, 'bold'); say('36', -170, -60, 19, '#27325c', -3, 'bold');
    [[232, -40, 9, 'AL LADHIQIYAH'], [240, 70, 6, 'Jablah'], [228, 150, 7, 'BANIYAS'], [262, -150, 5, "Ra's al Basit"]].forEach(([x, y, r, s]) => { c.fillStyle = 'rgb(96,92,96)'; c.fillRect(x - r * .8, y - r * .5, r * 1.6, r); say(s, x + 8, y + r + 2, 6.4, '#24211f', -3); }); c.strokeStyle = 'rgba(92,60,50,.9)'; c.lineWidth = 1.3; wind(c, [[262, -200], [246, -110], [232, -40], [240, 70], [228, 150], [250, 260]]);
    c.strokeStyle = 'rgba(96,104,168,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(-250, 210, 120, -1.4, .5); c.stroke(); return v;
  }
  /* streams run down the slope from high places until the plain */
  c.strokeStyle = 'rgba(92,150,180,.85)'; c.lineWidth = .8;
  for (let i = 0; i < 230; i++) { let x = 12 + (i * 97.3) % 616, y = 12 + (i * 211.7) % 616, last = at(x, y); if (last < 280) continue; c.beginPath(); c.moveTo(x - half, y - half); for (let k = 0; k < 90; k++) { const gx = at(Math.min(n, x + 3), y) - at(Math.max(0, x - 3), y), gy = at(x, Math.min(n, y + 3)) - at(x, Math.max(0, y - 3)), l = Math.hypot(gx, gy) || 1; x -= gx / l * 1.6; y -= gy / l * 1.6; if (x < 4 || y < 4 || x > n - 4 || y > n - 4 || at(x, y) > last + 6) break; last = at(x, y); c.lineTo(x - half, y - half); if (last < 40) break; } c.stroke(); }
  const wavy = (P, by, s) => P.flatMap((p, i) => { const q = P[i + 1]; if (!q) return [p]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 9)), nx = (p[1] - q[1]) / L, ny = (q[0] - p[0]) / L; return Array.from({ length: m }, (_, k) => { const f = k / m, X = p[0] + (q[0] - p[0]) * f, Y = p[1] + (q[1] - p[1]) * f, e = k ? (b(X / 11 + s, Y / 11 + s) - .5) * by : 0; return [X + nx * e, Y + ny * e]; }); });
  for (const [w, P] of RIVER) { const Q = wavy(P, 15, 3); c.strokeStyle = '#5f93b4'; c.lineWidth = w + 1; wind(c, Q); c.strokeStyle = w > 3 ? '#8fb6cc' : '#7fabc6'; c.lineWidth = w; wind(c, Q); if (w > 2.9) { c.strokeStyle = '#5a90b4'; c.lineWidth = w * .4; wind(c, wavy(P, 17, 3.1)); c.lineWidth = .8; wind(c, wavy(P, 26, 9)); } }
  c.fillStyle = '#6a9fc2'; for (const [x, y, r] of [[150, -98, 8], [188, -168, 9], [-250, 60, 7]]) { c.beginPath(); c.ellipse(x, y, r, r * .5, -.5, 0, 7); c.fill(); }
  grid(-11, [[1, -230, 214], [0, -262, 228]], 'rgba(52,40,34,.8)', .7, 7.6); grid(-9.5, [[1, -290, 126], [0, -330, 148]], 'rgba(70,130,140,.45)', .7, 0);
  c.strokeStyle = 'rgba(112,88,76,.8)'; c.lineWidth = .7; TOWN.forEach(([x, y], i) => { for (let k = 0; k < 3; k++) { const u = i * 2.4 + k * 2.1, l = 26 + 15 * ((i * 7 + k * 5) % 4), P = [[x, y], [x + Math.cos(u) * l * .5, y + Math.sin(u) * l * .4], [x + Math.cos(u + .5) * l, y + Math.sin(u + .5) * l * .8]]; wind(c, wavy(P, 12, i + k)); } });      // lanes
  ROUTE.forEach((P, i) => { const Q = wavy(P, i ? 17 : 9, i * 5 + 2); c.strokeStyle = 'rgb(104,76,64)'; c.lineWidth = i < 5 ? 1.7 : 1.2; wind(c, Q); });
  for (const P of RAIL) { const Q = wavy(P, 5, 40); c.strokeStyle = 'rgb(54,46,48)'; c.lineWidth = 1.2; wind(c, Q); c.lineCap = 'butt'; c.lineWidth = 4; c.setLineDash([.8, 21]); wind(c, Q); c.setLineDash([]); c.lineCap = 'round'; }
  c.fillStyle = 'rgb(94,88,92)'; TOWN.forEach(([x, y, r, s], i) => { c.beginPath(); for (let k = 0; k < 11; k++) { const u = k / 11 * 6.283, l = r * (.62 + .5 * a(i * 3 + Math.cos(u) * 1.6 + 9, Math.sin(u) * 1.6 + 9)) * (k % 2 ? .85 : 1.1); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(u) * l * 1.15, y + Math.sin(u) * l * .75); } c.closePath(); c.fill(); });
  TOWN.forEach(([x, y, r, s]) => { const big = s === s.toUpperCase(); say(s, x + (big ? 2 : 6), y + r * .75 + 4.2, big ? 7 : 5.9, '#332c2a', -11, 'bold'); });
  for (const [x, y, s, turn] of [[-4, 6, "KOPITNARI/144", 70], [-160, 14, 'MIKHA-TSKHAKAYA', 20]]) { c.fillStyle = 'rgb(66,62,112)'; spot(c, x, y, 5.4); c.save(); c.translate(x, y); c.rotate(turn * RAD); c.fillStyle = '#d8d6de'; c.fillRect(-4.2, -.8, 8.4, 1.6); c.restore(); say(s, x + 4, y + 10, 5.2, '#38366e'); }
  c.fillStyle = 'rgba(40,34,34,.85)'; for (let i = 0; i < 240; i++) { const x = (i * 131.7) % 600 - 300, y = (i * 77.9) % 600 - 300; spot(c, x, y, i % 3 ? .55 : .9); if (i % 16 === 0) say(String(Math.round(at(x + half, y + half) * 3.28)), x + 7, y - 1, 4.6, '#3a2c26'); }
  [...'ZAKAVKAZ'].forEach((l, i) => say(l, 214 - i * 34, 78 + i * 13 + i * i * 1.6, 17, 'rgba(52,42,38,.78)', -14)); [...'BOL SHOY'].forEach((l, i) => l !== ' ' && say(l, 40 - i * 31, -262 + i * 9, 17, 'rgba(52,42,38,.7)', -14));
  say('4', -92, -20, 21, '#2c3260', -11, 'bold'); say('1', -80, -27, 14, '#2c3260', -11, 'bold'); say('6', 96, -76, 21, '#2c3260', -11, 'bold'); say('3', 108, -83, 14, '#2c3260', -11, 'bold'); say('KN  LN', -12, -134, 12, 'rgba(66,116,124,.9)', -11, 'bold'); say('KM  LM', -8, -117, 12, 'rgba(66,116,124,.9)', -11, 'bold');
  return v;
}
/* the chart as bright as that photo is, and the letters over it: their ink, that of the dots, and what is dark round them */
const OVER = { front: ['rgba(12,14,14,.13)', '#36b424', '#b2f440', 'rgba(8,50,10,.75)'], fight: ['rgba(8,14,18,.2)', '#54c42c', '#c0f450', 'rgba(14,50,10,.6)'], hud: ['rgba(8,16,24,.33)', '#a4e858', '#c8f866', 'rgba(20,60,10,.45)'], frontR: ['rgba(8,22,20,.2)', '#c6f046', '#d4fa50', 'rgba(50,80,10,.4)'], instr: ['rgba(8,22,20,.2)', '#c8f448', '#d4fa50', 'rgba(50,80,10,.4)'], lfwd: ['rgba(34,16,8,.28)', '#7fe45c', '#a4f07e', 'rgba(14,50,10,.6)'], sill: ['rgba(10,16,18,.5)', '#a4d84a', '#b4ea50', 'rgba(20,50,10,.5)'] };
/* the chart of a ground drill: where on it you are is d.at, and it is as large as the marks on the page: PER of cas.js */
function land(kind) { if (sheets[kind] === undefined) sheets[kind] = chartOf(kind, { home: kind === 'coast' ? sheetOf(0) : null, size: SHEET, fine: FINE, canvas, noise, line, wind }); return sheets[kind]; }
function chart(c, d, view) {
  const v = d.land ? land(d.land) : sheetOf(d.sea), turn = d.p === 'ehsd' ? d.hdg : 0, k = own.PER[d.scl || 25] / NM;
  c.fillStyle = d.sea ? 'rgb(186,196,209)' : d.land === 'gulf' ? 'rgb(170,180,192)' : 'rgb(204,190,130)'; c.fillRect(-20, -20, 480, 440);
  if (v) { c.save(); c.translate(...MID); c.rotate(-turn * RAD); if (d.at) { c.scale(k, k); c.translate(-clampOf(d.at[0], -300, 300), -clampOf(d.at[1], -300, 300)); if (d.land === 'coast') { c.fillStyle = 'rgb(204,146,92)'; c.fillRect(-900, SHEET / 2 - 2, 1800, 900); c.fillStyle = SEA; c.fillRect(-900, -900, 902 - SHEET / 2, 1800); } } c.drawImage(v, -SHEET / 2, -SHEET / 2, SHEET, SHEET); c.restore(); }
  if (d.scl || d.p === 'data' && d.w) { c.fillStyle = d.term ? 'rgba(222,220,212,.62)' : 'rgba(222,220,212,.3)'; c.fillRect(-20, -20, 480, 440); if (d.term) return; }      // for a weapon DCS lays a paler chart (338)
  if (OVER[view][0]) { c.fillStyle = OVER[view][0]; c.fillRect(-20, -20, 480, 440); }
}
const ROSE = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
function rose(c, hdg, ink, dot) {
  for (let a = 0; a < 360; a += 10) { const t = (a - hdg) * RAD, x = MID[0] + Math.sin(t) * 160, y = MID[1] - Math.cos(t) * 160; if (a % 30) { c.fillStyle = dot; spot(c, x, y, 2.6); } else words(c, ROSE[a / 30], x, y, a % 90 === 0 ? { w: 11, h: 17, thick: 1.8 } : { w: 6.8, h: 11, p: 8.8 }); }
  c.fillStyle = ink;
}
/* your own jet, from above */
const jet = (c, turn) => { c.save(); c.translate(...MID); c.rotate(turn * RAD); c.lineWidth = 1.8; line(c, [-9, -3], [9, -3]); line(c, [0, -12], [0, 13]); line(c, [-6.5, 13], [6.5, 13]); c.restore(); };
/* the middle of the EW page */
function scope(c, d) {
    words(c, 'EXP', 50, 37, { ...LOUD, p: 11 }); words(c, d.exp, 50, 55.4, { ...LOUD, p: 11 }); words(c, 'RWR', 358.3, 39, { ...LOUD, p: 11 });
    [['CHF', 55.2], [d.chf, 68.4], [d.how, 81.7], ['FLR', 118], [d.flr, 131], ['S', 144.2]].forEach(([s, y]) => words(c, s, 12.9, y)); if (d.ecm) { words(c, 'ASPJ', 14.6, 314.6); words(c, 'ALT', 14.6, 328.3); }
    if (!d.rwr) return words(c, 'OFF', 201, 200, LOUD);
    const r = d.rings || 1; c.lineWidth = 2; for (const R of [25.5, 71.5, 119, 170]) ring(c, 201, 200, R * r);
    for (let a = 0; a < 360; a += 30) { const s = Math.sin(a * RAD) * r, k = -Math.cos(a * RAD) * r; line(c, [201 + s * 170, 200 + k * 170], [201 + s * 146, 200 + k * 146]); }
    words(c, 'N', 191, 190.2, { ...LOUD, h: 13.4 });
    for (const t of d.seen || []) { const X = 201 + Math.sin(t.a * RAD) * t.r * r, Y = 200 - Math.cos(t.a * RAD) * t.r * r; words(c, t.code, X, Y, { ...LOUD, h: 14.6, w: 8, p: 10 }); c.lineWidth = 1.8; if (t.air) line(c, [X - 8, Y - 12.5], [X, Y - 18.5], [X + 8, Y - 12.5]); }      // the hat: it flies
}
const PAGES = {
  menu(c, d) { top(c, ['BIT', '', 'VREST', '', '']); side(c, 11, ['HUD', 'STRS', 'DMT', 'EHSD', 'FLIR'], d); side(c, 391, ['ENG', 'CONF', 'TPOD', 'IFF', 'EW'], d); foot(c, ['COMM', 'SDAT', 'EMER', 'CAS', 'CARD']); },
  eng(c, d) {
    const L = (s, x, y) => words(c, s, x + 3.1, y, { ...BODY, align: 'left' }), R = (s, x, y) => words(c, s, x - 3.1, y, { ...BODY, align: 'right' });
    top(c, ['', '', '', '', 'JPT']); side(c, 11, ['EMS', '', 'PMOV', '', ''], d); side(c, 391, ['', '', '', '', 'EW'], d); foot(c, ['FRZ', '', 'MENU', '', 'ACCEL']);
    words(c, 'ENG ID(3)-408', 200.5, 34.5, BODY); L('LIFE 17100', 42.4, 86.5); [['SORTIE JPT', d.sortie + '\u00b0C'], ['MAX JPT', '812\u00b0C'], ['OT TIME', '16 SEC']].forEach(([a, b], i) => { R(a, 317.6, 76.4 + i * 14); L(b, 338.4, 76.6 + i * 14); });
    L('STAB POS', 181.3, 132.6); const n = parseFloat(d.stab); R(Math.abs(n).toFixed(0) + '\u00b0', 317.6, 133.4); c.lineWidth = 2; if (n < 0) arrow(c, 326, 123, 143); else arrow(c, 326, 144, 126);
    L('HOV 1', 347.6, 162.4); [['IGV', d.igv, '\u00b0'], ['COMP RPM', d.comp, '%'], ['FAN RPM', d.fan, '%'], ['JPT', d.jpt, '\u00b0C'], ['COR COMP', d.comp, '%'], ['COR FAN', d.fan, '%'], ['FUEL WT', d.fuel, '']].forEach(([a, b, u], i) => { const y = 160 + i * 14.1; L(a, 181.2, y); R(b + u, u === '\u00b0C' ? 327.7 : u ? 317.8 : 313.4, y + 1); });
    R('0%', 383.8, 190.7); R('0\u00b0C', 389.7, 205.2); R('0', 377, 246); words(c, 'ACCELERATION', 200.5, 273.3, BODY); [['RPM', '35-60%', '60-105%'], ['TIME', '2.9SEC', '2.3SEC']].forEach((r, i) => { R(r[0], 92.2, 286 + i * 14.8); L(r[1], 138.7, 286.8 + i * 14.6); words(c, r[2], 239.7, 287.7 + i * 14.2, BODY); });
  },
  /* EW, the radar warning: circles, column of words and symbols off pages 396 to 398. Only a jet under way has a clock where the others have MENU */
  ew(c, d) {
    top(c, d.time ? ['', '', '', '', 'GUN'] : ['82L', '82H', 'LMAV', '', 'GUN']); foot(c, ['', '', d.time ? '' : 'MENU', '', '']); if (d.time) words(c, d.time, 200, 385); side(c, 391, ['OFST', 'PRI', 'LIM', 'BIT', ''], d); side(c, 10, ['', '', '', 'PROG', ''], d); scope(c, d);
  },
  /* PROG, the dispensers (page 402): what is in the three pairs of them, and what one press lets go */
  prog(c, d) {
    const P = { ...BODY, align: 'left' }, R = { ...BODY, align: 'right' }, put = (s, x, y) => words(c, s, x, y, P), num = (s, x, y) => words(c, s, x, y, R);
    top(c, ['=ALL', d.pick === 'chf' ? '=CHF' : 'CHF', 'FLR', '', '']); side(c, 11, ['', '', '', '=PROG', ''], d);
    [[100, 60], [260, 60], [180, 138]].forEach(([x, y], i) => { put('CHF', x, y); num(i < 2 ? d.chf[i] : 0, x + 49, y); put('FLR', x, y + 15.6); num(d.flr[i], x + 49, y + 15.6); });
    put('CHF', 104, 236); [['BQTY', 0, 115, 251], ['BINT', 1, 259, 251], ['SQTY', 2, 115, 266.6], ['SINT', 3, 259, 266.6]].forEach(([k, i, x, y]) => { put(k, x, y); num(d.p4[i], x + (x < 200 ? 73 : 85), y); });
    put('FLR', 104, 314); put('QTY', 115, 329.6); num(1, 188, 329.6); put('INT', 259, 329.6); num(1, 344, 329.6);
  },
  /* STRS, the stores (page 389): what hangs where, seen from behind, the rounds in the gun pod, and a little triangle beside the missile that goes next */
  strs(c, d) {
    top(c, ['', '', '', '', d.sel === 'gun' ? '=GUN' : 'GUN']); side(c, 11, ['', 'WRD', '', 'COOL', ''], d); side(c, 391, ['SITE', '', '', '', 'EW'], d); foot(c, ['TONE', '', d.time, '', 'POS/INS']);
    words(c, d.arm, 52.4, 62.5, { ...LOUD, p: 10.4 }); words(c, d.gun, 201, 93, { ...LOUD, w: 7.4, h: 11.4, p: 9 });
    c.lineWidth = 1.7; line(c, [150, 129.7], [174, 106.3], [173.3, 84.8], [228.9, 84.8], [229.1, 106.3], [252, 129.7]); for (const [x, y, X, Y] of [[128.7, 152.4, 107.2, 174.4], [86.1, 196.4, 63.4, 219.6]]) for (const f of [u => u, u => 402.4 - u]) line(c, [f(x), y], [f(X), Y]);
    for (const [n, x, y] of [['1', 57.3, 217.7], ['2', 102, 174.4], ['6', 300.4, 174.4], ['7', 345.4, 217.7]]) {
      if (!d.on.includes(n)) continue; words(c, '9M', x, y + 67.5, { ...BODY, w: 6.4 }); c.lineWidth = 1.6; line(c, [x - 6, y + 56.5], [x - 3.6, y + 50], [x - 3.7, y + 7], [x, y], [x + 3.7, y + 7], [x + 3.6, y + 50], [x + 6, y + 56.5]);
      if (n === d.next) line(c, [x - 17, y - 8], [x - 4, y - 8], [x - 10.5, y + 4], [x - 17, y - 8]);
    }
    words(c, 'GPS EHPE 21FT', 201.5, 241.8, { ...BODY, w: 6.4, h: 11, p: 8.8 }); words(c, 'GPS EVPE 21FT', 201.5, 257.6, { ...BODY, w: 6.4, h: 11, p: 8.8 });
  },
  ehsd(c, d, ink, dot) {
    side(c, 11, d.map ? ['TCN', 'AWLS', 'MAPM', 'DATA', 'DESG'] : ['TCN', 'AWLS', '', 'DATA', ''], d); side(c, 391, d.map ? ['=WYPT', '', '', 'WO/S', 'EW'] : ['=WYPT', '', '', '', 'EW'], d); top(c, ['', '', '', '', 'ROUTE']); foot(c, d.map ? ['SCL', 'MKO', '', '', d.gps ? 'POS/GPS' : 'POS/INS'] : ['SCL', 'MKO', 'MENU', '', 'DGD/']);
    if (!d.map) return;
    words(c, d.time, 200, 385); rose(c, d.hdg, ink, dot); jet(c, 0); c.lineWidth = 2; line(c, [MID[0], 188], [MID[0], 27]); line(c, [MID[0], 41], [MID[0] + 2.8, 47], [MID[0], 53], [MID[0] - 2.8, 47], [MID[0], 41]);
    c.lineWidth = 1.8; arrow(c, 391, 151, 137); words(c, '1', 388, 170.5, { w: 8, h: 14 }); arrow(c, 391, 191, 207);
    words(c, String(d.hdg).padStart(3, '0') + '\u00b0', 157, 201, LOUD); words(c, d.gs + 'KTS', 226, 201, { ...LOUD, align: 'left' }); words(c, 'SCL', 57.5, 317); words(c, '25', 57.5, 331); words(c, 'INS', 46, 71.5, { w: 7, h: 11.4, p: 8.2 });
  },
  data(c, d, ink, dot) {
    side(c, 11, ['DTX', 'OLX', d.map ? 'MAPM' : '', '=DATA', ''], d); side(c, 391, ['NSEQ', '', '', 'BULL', 'EW'], d); foot(c, d.p === 'ac' ? ['SCL', 'WYPT', d.map ? '' : 'MENU', 'TCN', '=A/C'] : ['SCL', '=WYPT', d.map ? '' : 'MENU', 'TCN', 'A/C']); if (d.map) words(c, d.time, 200, 385);
    rose(c, 0, ink, dot); jet(c, d.hdg); words(c, 'INS', 46, 71.5, { w: 7, h: 11.4, p: 8.2 }); words(c, 'SCL', 57.5, 317); words(c, '25', 57.5, 331);
  },
  ac(c, d, ink, dot) {
    const o = { w: 6, h: 9.4, p: 7.1, align: 'left' }; PAGES.data(c, d, ink, dot); words(c, d.lat, 35, 17.5, o); words(c, d.lon, 35, 32, o); words(c, 'WGS-84', 36, 47, o); words(c, `MAGVAR E ${d.mv}\u00b0 EST`, 265, 32, o);
    words(c, 'W DIR 180\u00b0', 47, 345, o); words(c, 'W SPD 0 KTS EST', 47, 358.5, o);
  },
  vrest(c, d) {
    const sto = d.p === 'sto', hov = d.p === 'vl' || d.p === 'vto', X = 390.5; top(c, [hov ? '=VL' : 'VL', hov ? '=VTO' : 'VTO', sto ? '=STO' : 'STO', '', '']); side(c, 11, ['', 'TEMC', '', '', ''], d); side(c, 391, ['CRUS', '', '', 'BNGO', ''], d); words(c, sto ? '1' : '0', 387, 164.5, { w: 8, h: 13.6 }); c.lineWidth = 1.8; arrow(c, X, 142.4, 126); arrow(c, X, 186.2, 204.5);
    foot(c, ['', '', 'MENU', '', sto ? d.abort ? '=ABRT' : 'ABRT' : '']);
    const L = { align: 'left' }, R = { align: 'right' }, put = (k, a, b, y, star) => { if (star) words(c, '*', 125.4, y); words(c, k, 137, y, L); if (a !== undefined) words(c, String(a), 217.6, y, R); if (b !== undefined) words(c, String(b), 278.2, y, R); };
    if (sto || hov) { words(c, 'WET', 201.3, 98.3); words(c, 'DRY', 260.7, 98.3); }
    if (hov) put('F+W', d.wet, d.dry, 118);
    if (sto) [['NRAS', 106, 116], ['NOZ', 60, 60], ['GROL', ...d.grol], ['DT50', ...d.dt50], ['ASPD', ...(d.abort ? [145, 145] : ['***', '***'])], ['SDST', ...(d.abort ? [5929, 5929] : ['***', '***'])]].forEach(([k, a, b], i) => put(k, a, b, 118.3 + i * 19.9));
    [['OATC', sto ? 25 : 19], ['ALTM', d.altm], ['FELV', d.felv, d.star], ['GWT', d.gwt]].forEach(([k, a, s], i) => put(k, a, undefined, 238 + i * 20.3, s));
    if (sto) { words(c, 'RUNW', 137, 319.5, L); words(c, d.runw, 182, 319.6, L); words(c, 'GWIND', 137, 339.9, L); words(c, d.wind, 184, 339.8, L); }
  },
};
PAGES.vl = PAGES.vto = PAGES.sto = PAGES.vrest;
/* ---------------- the pages of a drill at the ground ----------------
   Their words come from strike.js, `w` by the name of the button, and are written larger than in the jet: the page is read while you fly, on a phone too. What stands in the middle of each is an entry here. */
const EDGE_WORD = { w: 6.9, h: 11.8, p: 9 }, DOWN_WORD = { w: 6.8, h: 10 }, TEXT = { w: 7.4, h: 12.4, p: 9.8 };
function edges(c, d) {
  const row = (e, y) => COL.forEach((x, i) => { const s = d.w[e + (i + 1)]; if (!s || s[0] === '~') return; const t = s.replace('=', ''); words(c, t, x, y, EDGE_WORD); if (s[0] === '=') { const b = Math.max(46, t.length * EDGE_WORD.p + 10); c.lineWidth = 1.6; c.strokeRect(x - b / 2, y - 9.8, b, 19.6); } });
  row('T', 19); row('B', 384); if (d.time && (!d.w.B3 || d.w.B3[0] === '~')) words(c, d.time, COL[2], 384, EDGE_WORD);
  for (const [e, x] of [['L', 13], ['R', 389]]) ROW.forEach((y, i) => { const s = d.w[e + (i + 1)]; if (s && s[0] !== '~') { c.lineWidth = 1.6; down(c, s.replace('=', ''), x, 197 + (y - 197) * (d.rows || 1), { ...DOWN_WORD, step: s.replace('=', '').length > 4 ? 10.8 : 12, frame: s[0] === '=' && 10 }); } });
}
const WINGS = { 1: [57, 232], 2: [101, 186], 3: [142, 141], 5: [260, 141], 6: [301, 186], 7: [345, 232] };
const GROUND = {
  menu() {}, ew: scope,
  /* the TV in the nose (246 to 249): a long cross with the marker in its gap, and the horizon over it. Once a place is designated a small square is in the gap, and the horizon is gone */
  dmt(c, d) {
    words(c, d.sens, 50, 43, LOUD); if (!d.on) return; const X = 200, Y = 203, g = d.gate ? 9 : 27; c.lineWidth = 1.8;
    for (const f of [-1, 1]) { line(c, [X + f * g, Y], [X + f * 173, Y]); line(c, [X, Y + f * g], [X, Y + f * 170]); }
    if (d.gate) c.strokeRect(X - 8.8, Y - 8.8, 17.6, 17.6);
    else { c.lineWidth = 1.6; ring(c, X, Y, 4); line(c, [X - 15, Y], [X - 4, Y]); line(c, [X + 4, Y], [X + 15, Y]); line(c, [X, Y - 4], [X, Y - 11]); c.save(); c.translate(X, Y); c.rotate(-d.bank * RAD); const y = clampOf(d.path * 20, -147, 147); for (const f of [-1, 1]) line(c, [f * 62, y], [f * 21, y], [f * 21, y + 5]); c.restore(); }
    words(c, d.hdg, 68, 360, { ...LOUD, w: 7.6, h: 13.6, p: 10.4 }); words(c, d.alt, 344, 360, { ...LOUD, w: 7.6, h: 13.6, p: 10.4, align: 'right' });
  },
  strs(c, d) {
    words(c, d.arm, 56, 60, { ...LOUD, p: 11.6 }); words(c, d.gun, 201, 93, TEXT); if (d.pod) words(c, 'TPOD', 201, 111, EDGE_WORD);
    c.lineWidth = 1.7; line(c, [152, 126], [174, 104], [173.3, 82], [228.9, 82], [229.1, 104], [250, 126]); for (const [x, y, X, Y] of [[128, 156, 113, 171], [86, 201, 71, 216]]) for (const f of [u => u, u => 402.4 - u]) line(c, [f(x), y], [f(X), Y]);
    for (const [n, s, on] of d.sta) { const [x, y] = WINGS[n], b = Math.max(56, s.length * TEXT.p + 6); words(c, s, x, y, TEXT); c.lineWidth = 1.6; if (on) c.strokeRect(x - b / 2, y - 12, b, 24); if (n === d.go) line(c, [x - b / 2 - 1, y - 25], [x - b / 2 + 12, y - 25], [x - b / 2 + 5.5, y - 14], [x - b / 2 - 1, y - 25]); }
    words(c, 'GPS EHPE 21FT', 201.5, 243, EDGE_WORD); words(c, 'GPS EVPE 21FT', 201.5, 260, EDGE_WORD);
    const L = { ...EDGE_WORD, align: 'left' }, R = { ...EDGE_WORD, align: 'right' }, at = i => 288 + i * 17.5;
    if (d.foot) d.foot.forEach((s, i) => words(c, s, COL[0], 348 + i * 18, EDGE_WORD));
    d.left.forEach(([k, v], i) => { words(c, k, 57, at(i), L); words(c, v, 146, at(i), L); }); d.right.forEach(([k, v], i) => { words(c, k, 224, at(i), L); words(c, v, 318, at(i), R); });
  },
  /* the picture of the infrared Maverick (298, 308, 309), its marks white: the long cross, open until it has locked on, three rungs for 5, 10 and 15 degrees down, the little cross where it looks, off the nose, and the four corners
     of the wide field, that are what the narrow one shows */
  irmv(c, d, ink, dot) {
    if (!d.video) return; const X = 200, Y = 198, white = ink === dot ? ink : '#e4f2da', k = 5.7, gap = 3 + 14 * d.shut, up = 2.5 + 10.5 * d.shut;
    words(c, d.sens, 52, 48, { ...LOUD, p: 11.6 }); if (d.sta) d.sta.forEach((s, i) => words(c, s, COL[0], 348 + i * 18, EDGE_WORD));
    c.save(); c.strokeStyle = white; c.lineWidth = 1.9; line(c, [40, Y], [X - gap, Y]); line(c, [X + gap, Y], [360, Y]); line(c, [X, 36], [X, Y - up]); line(c, [X, Y + up], [X, 358]);
    for (const a of [5, 10, 15]) line(c, [X - 32, Y + a * k], [X + 32, Y + a * k]);
    { const x = X + clampOf(d.eye[0], -28, 28) * k, y = Y - clampOf(d.eye[1], -28, 28) * k; line(c, [x - 28, y], [x + 28, y]); line(c, [x, y - 28], [x, y + 28]); }
    if (d.wide) for (const a of [-1, 1]) for (const b of [-1, 1]) line(c, [X + a * 80, Y + b * 66], [X + a * 80, Y + b * 82], [X + a * 64, Y + b * 82]); c.restore();
  },
  /* the laser Maverick (311, 314, 324): it has no picture. The code in large figures, and while it is caged an X; after that a broken circle with a scale, where the X goes to and fro, and a filled square on the laser it has found */
  lmav(c, d) {
    const X = 200, Y = 198, R = 89; if (d.sta) d.sta.forEach((s, i) => words(c, s, COL[0], 348 + i * 18, EDGE_WORD));
    c.save(); c.strokeStyle = '#a5e03a'; c.lineWidth = 2.7; c.lineCap = 'round'; [...d.code].forEach((s, i) => { const x = 121 + i * 35.4, at = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] }; for (const k of SEVEN[s]) { const [a, b, u, v] = at[k]; line(c, [x + a * 26, 36 + b * 27], [x + u * 26, 36 + v * 27]); } }); c.restore();
    c.lineWidth = 1.7; if (d.cage) { line(c, [X - 9, Y - 9], [X + 9, Y + 9]); line(c, [X - 9, Y + 9], [X + 9, Y - 9]); return; }
    c.save(); c.setLineDash([7, 4.6]); ring(c, X, Y, R); line(c, [X - R, Y], [X + R, Y]); line(c, [X, Y - R], [X, Y + R]); for (const y of [-56, -28, 29, 58]) line(c, [X - 16, Y + y], [X + 16, Y + y]); c.restore(); line(c, [X - 6, Y + 118], [X + 6, Y + 118]);
    const x = X + d.eye[0] * R, y = Y - d.eye[1] * R; if (!d.lock) { line(c, [x - 9, y - 9], [x + 9, y + 9]); line(c, [x - 9, y + 9], [x + 9, y - 9]); return; }
    c.fillRect(x - 5, y - 5, 10, 10); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); c.restore();
  },
  tpod(c, d) {
    const L = { ...POD, align: 'left' }, R = { ...POD, align: 'right' }, C = 202, Y = 203;
    for (const [x, on] of [[13, 1], [389, d.ir]]) { if (!on) continue; const y = i => 197 + (ROW[i] - 197) * (d.rows || 1); arrow(c, x, y(1) + 9, y(1) - 12); arrow(c, x, y(2) - 9, y(2) + 12); down(c, x < 200 ? 'ZM' : 'GN', x, (y(1) + y(2)) / 2, DOWN_WORD); }
    words(c, d.z, 48, 176, POD); words(c, d.sens, 152, 49, POD);
    if (!d.video) return ['SW VER 0013', 'MARK VER 010', 'LSR VER 010', 'SW CHSUM OK', 'AC TYPE NA'].forEach((s, i) => words(c, s, 202, 152 + i * 20, POD));
    if (d.ir) words(c, '4', 366, 176, POD);
    d.at.forEach((s, i) => i ? words(c, s, 283, 49 + (i - 1) * 20, { ...L, p: 7.6, w: 6 }) : words(c, s, 196, 70, { ...POD, p: 7.6, w: 6 }));
    /* where it looks, from above: the middle of the page is straight down, its top edge the horizon ahead */
    { const [a, b] = d.looks, x = C + a * 158, y = Y + b * 158; c.fillRect(x - 4.5, y - 4.5, 9, 9); c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); c.restore(); }
    /* north, and the lie of the ground */
    { const [a, b] = d.north, X = 103, Q = 142, x = a * 32, y = b * 32, l = Math.hypot(x, y) || 1, u = [x / l, y / l], t = [X + x, Q + y]; c.lineWidth = 1.5; line(c, [X - x, Q - y], t); c.beginPath(); c.moveTo(t[0] + u[0] * 6, t[1] + u[1] * 6); c.lineTo(t[0] - u[1] * 4.5, t[1] + u[0] * 4.5); c.lineTo(t[0] + u[1] * 4.5, t[1] - u[0] * 4.5); c.closePath(); c.fill(); words(c, 'N', X, Q, { w: 13, h: 10, thick: 1.3 }); }
    c.lineWidth = 1.7; const g = d.gate ? 11 : 10; for (const [x, y] of [[1, 0], [-1, 0]]) line(c, [C + x * g, Y], [C + x * 73 * (d.long ? 1.55 : 1), Y]); for (const y of [1, -1]) line(c, [C, Y + y * g], [C, Y + y * 74 * (d.long ? 1.25 : 1)]);
    if (d.gate) c.strokeRect(C - 11, Y - 11, 22, 22); if (d.yard) words(c, d.yard, C + 54, 190, L);
    if (d.wide) for (const a of [-1, 1]) for (const b of [-1, 1]) line(c, [C + a * 53, Y + b * 43], [C + a * 53, Y + b * 60], [C + a * 34, Y + b * 60]);
    /* the little W of the nose, the marker and the horizon */
    c.lineWidth = 1.6; line(c, [C - 14, 293], [C - 7, 293], [C - 4, 303], [C, 295], [C + 4, 303], [C + 7, 293], [C + 14, 293]); { const y = 299 + clampOf(d.pitch - d.path, -6, 9) * 4.8; ring(c, C, y, 3.8); line(c, [C - 15, y], [C - 3.8, y]); line(c, [C + 3.8, y], [C + 15, y]); line(c, [C, y - 3.8], [C, y - 10]); }
    c.save(); c.translate(C, 299 + clampOf(d.pitch * 1.3, -10, 10)); c.rotate(-d.bank * RAD); for (const f of [-1, 1]) line(c, [f * 62, 3], [f * 21, 3], [f * 21, 8]); c.restore();
    if (d.track) words(c, d.track, C - 24, 288, R); if (d.L) words(c, 'L', C + 60, 288, POD); if (d.rng) words(c, 'IN RNG', 372, 140, R);
    words(c, d.how[0], 277, 288, L); words(c, d.how[1], 277, 307, L); words(c, 'T' + d.tas, 62, 326, L); words(c, d.alt, 372, 326, R); if (d.brg) { words(c, d.brg, 30, 346, L); words(c, '000 / 0.0', 372, 346, R); } words(c, '1', 15, 363, POD);
  },
  ehsd(c, d, ink, dot) {
    if (d.map) return points(c, d, ink, dot); words(c, d.arm, 58, 48, { ...LOUD, p: 11 }); words(c, d.sens, 58, 67, { ...LOUD, p: 11 }); words(c, d.brg + '\u00b0', 292, 36, LOUD); words(c, d.nm, 374, 36, { ...LOUD, align: 'right' }); words(c, d.eta, 374, 54, { ...LOUD, align: 'right' });
    rose(c, d.hdg, ink, dot); jet(c, 0); c.lineWidth = 2; line(c, [MID[0], 188], [MID[0], 34]); { const x = MID[0], y = MID[1] - 150; line(c, [x, y - 9], [x + 7.5, y + 7], [x - 7.5, y + 7], [x, y - 9]); ring(c, x, y + 2, 3.4); }
    const put = ([a, nm]) => { const r = Math.min(150, nm * 8.1); return [MID[0] + Math.sin(a * RAD) * r, MID[1] - Math.cos(a * RAD) * r]; }, [x, y] = put(d.spot), rhomb = ([x, y]) => line(c, [x, y - 9.5], [x + 9.5, y], [x, y + 9.5], [x - 9.5, y], [x, y - 9.5]);
    c.lineWidth = 1.8; if (d.spot[2]) rhomb([x, y]); else ring(c, x, y, 7.5); spot(c, x, y, 1.7); if (d.t0) { const [a, b] = put(d.t0); ring(c, a, b, 7.5); }
    words(c, String(Math.round(d.hdg) % 360).padStart(3, '0') + '\u00b0', MID[0] - 44, 201, LOUD); words(c, d.gs + 'KTS', MID[0] + 24, 201, { ...LOUD, align: 'left' });
    { const y = i => 197 + (ROW[i] - 197) * (d.rows || 1); arrow(c, 389, y(1) + 10, y(1) - 10); arrow(c, 389, y(2) - 10, y(2) + 10); words(c, d.wp, 384, (y(1) + y(2)) / 2, { w: 8.4, h: 14, p: 10.4 }); }
    if (d.desg) down(c, d.desg, 34, 197 + (ROW[4] - 197) * (d.rows || 1), { ...DOWN_WORD, step: 12 }); words(c, 'SCL', 66, 318, EDGE_WORD); words(c, '25', 66, 333, EDGE_WORD); words(c, 'H 0021', 72, 349, EDGE_WORD); words(c, 'V 0021', 72, 364, EDGE_WORD); words(c, 'CRS', 354, 300, EDGE_WORD); words(c, '355', 354, 316, EDGE_WORD); words(c, 'W 180\u00b0/0', 336, 358, EDGE_WORD);
  },
};
/* the EHSD with its map and the target points (335, 338 to 341) */
function points(c, d, ink, dot) {
  const [X, Y] = MID, per = own.PER[d.scl], put = ([a, nm]) => [X + Math.sin(a * RAD) * nm * per, Y - Math.cos(a * RAD) * nm * per], L = { ...EDGE_WORD, align: 'left' }, R = { ...EDGE_WORD, align: 'right' }, y = i => 197 + (ROW[i] - 197) * (d.rows || 1);
  rose(c, d.hdg, ink, dot); jet(c, 0); c.lineWidth = 2; line(c, [X, 188], [X, 22]); line(c, [X, 34], [X + 3, 41], [X, 48], [X - 3, 41], [X, 34]);
  if (d.arm) words(c, d.arm, 58, 48, { ...LOUD, p: 11 }); words(c, d.sens, 58, 67, { ...LOUD, p: 11 }); words(c, d.brg + '\u00b0', 288, 37, LOUD); words(c, d.nm, 368, 37, { ...LOUD, align: 'right' }); words(c, d.eta, 368, 55, { ...LOUD, align: 'right' });
  words(c, String(Math.round(d.hdg) % 360).padStart(3, '0') + '\u00b0', X - 44, 201, LOUD); words(c, d.gs + 'KTS', X + 24, 201, { ...LOUD, align: 'left' });
  arrow(c, 389, y(1) + 10, y(1) - 10); arrow(c, 389, y(2) - 10, y(2) + 10); words(c, d.wp, 384, (y(1) + y(2)) / 2, { w: 8.4, h: 14, p: 10.4 });
  words(c, 'SCL', 66, 318, EDGE_WORD); words(c, d.scl, 66, 333, EDGE_WORD); words(c, 'H 0006', 72, 349, EDGE_WORD); words(c, 'V 0009', 72, 364, EDGE_WORD); words(c, 'CRS', 356, 283, EDGE_WORD); words(c, '353', 356, 297, EDGE_WORD); if (d.desg) down(c, d.desg, 34, y(4), { ...DOWN_WORD, step: 12 });
  c.lineWidth = 1.8; const tri = (x, y, r) => line(c, [x, y - r * 1.15], [x + r, y + r * .7], [x - r, y + r * .7], [x, y - r * 1.15]);
  if (d.spot) { const [x, y] = put(d.spot); ring(c, x, y, 8); spot(c, x, y, 1.7); }
  /* from the point towards you, a stroke across at the least and at the most: red with N, green with T */
  for (const [a, nm, lo, hi] of d.bars || []) { const [x, y] = put([a, nm]), l = Math.hypot(X - x, Y - y) || 1, u = [(X - x) / l, (Y - y) / l], at = (m, s) => [x + u[0] * m * per - u[1] * s, y + u[1] * m * per + u[0] * s]; c.save(); if (d.term === 'N' && ink !== dot) c.strokeStyle = '#d8201a'; c.lineWidth = 1.7; for (const s of [-1.9, 1.9]) line(c, at(lo, s), at(hi, s)); for (const m of [lo, hi]) line(c, at(m, -6), at(m, 6)); c.restore(); }
  if (d.aim) { const [x, y] = put(d.aim); c.lineWidth = 1.8; line(c, [x, y - 13], [x + 13, y], [x, y + 13], [x - 13, y], [x, y - 13]); spot(c, x, y, 1.7); }
  for (const [a, nm, t] of d.pts) { const [x, y] = put([a, nm]); c.lineWidth = 1.8; tri(x, y, 7.6); spot(c, x, y, 1.7); words(c, t, x, y - 19, { w: 8, h: 12.6, thick: 1.8 }); }
  if (d.foot) { const [t, nm, over, s, z] = d.foot; words(c, t, 318, 331, L); words(c, nm, 376, 331, R); words(c, over, 306, 346, L); words(c, s, 376, 346, R); words(c, z, 376, 361, R); } else words(c, 'W 180\u00b0/0', 336, 358, EDGE_WORD);
}
/* the form of the CAS page and the list behind it (333, 334, 346 to 348): where its columns are, and the line from which each row is counted */
const FORM = { w: 6.2, h: 11.2, p: 8.1, thick: 1.6, align: 'left' }, COLS = [71, 111, 202, 256, 178, 217, 253, 290], LINE = i => 42 + i * 14.3 + (i > 16 ? -3 : 0);
Object.assign(GROUND, {
  cas(c, d) {
    for (const [a, i] of [[1, 1], [2, -1]]) { const y = 197 + (ROW[a] - 197) * (d.rows || 1); c.lineWidth = 1.6; arrow(c, 13, y + i * 11, y - i * 11); }
    const N = { ...FORM, align: 'right' }; words(c, 'REQ', 42, LINE(0), FORM); if (d.r) words(c, d.r, 76, LINE(0), FORM); if (d.on) words(c, 'ACTIVE', 156, LINE(0), FORM); for (const [n, i] of [[1, 1], [2, 2], [3, 4], [4, 6], [5, 7], [6, 9], [7, 11], [8, 12], [9, 13], [13, 17], [14, 20]]) words(c, n, 56, LINE(i), N);
    for (const [k, i, a, b] of d.form) { words(c, a, COLS[k], LINE(i), FORM); if (b !== undefined && b !== '') words(c, b, COLS[1], LINE(i), FORM); } words(c, 'EGRS', COLS[0], LINE(13), { ...FORM, thick: 2.1 }); words(c, 'RTIME', COLS[0] - 2, LINE(21), FORM); words(c, d.time, COLS[1] + 2, LINE(21), FORM);
  },
  rcall(c, d) {
    for (const [a, i] of [[1, 1], [2, -1]]) { const y = 197 + (ROW[a] - 197) * (d.rows || 1); c.lineWidth = 1.6; arrow(c, 13, y + i * 11, y - i * 11); }
    const T = { w: 5.4, h: 10.8, p: 7, thick: 1.5, align: 'left' }, y = i => 74 + i * 16.4; words(c, 'REQ#', 79, 58, T); words(c, 'UTM', 156, 58, T); words(c, 'TIME', 300, 58, T);
    for (let i = 0; i < 18; i++) { words(c, i + 1, 37, y(i), { ...T, align: 'right' }); words(c, 'CAS', 48, y(i), T); const r = d.list[i]; if (!r) continue; if (r.star) words(c, '*', 22, y(i), T); words(c, r.no, 76, y(i), T); words(c, r.at, 147, y(i), T); words(c, r.time, 275, y(i), T); if (r.t) words(c, 'T' + r.t, 349, y(i), { ...T, w: 6, thick: 1.8 }); }
  },
  /* north up, the point in the middle and you where you are */
  data(c, d, ink, dot) {
    const o = { w: 6.4, h: 11, p: 8, align: 'left' }, R = { ...o, align: 'right' }, [X, Y] = MID, y = i => 197 + (ROW[i] - 197) * (d.rows || 1); rose(c, 0, ink, dot); words(c, 'INS', 48, 72, { ...LOUD, p: 11 }); arrow(c, 389, y(1) + 10, y(1) - 10); arrow(c, 389, y(2) - 10, y(2) + 10); words(c, 'SCL', 66, 318, EDGE_WORD); words(c, '25', 66, 332, EDGE_WORD); if (d.none) return jet(c, d.hdg);
    words(c, 'T ' + d.t, 384, (y(1) + y(2)) / 2, { w: 8.4, h: 14, p: 10.4 }); ring(c, X, Y, 8.4); ring(c, X, Y, 5.6); spot(c, X, Y, 1.7);
    { const [a, nm] = d.me, r = Math.min(168, nm * own.PER[25]); c.save(); c.translate(Math.sin(a * RAD) * r, -Math.cos(a * RAD) * r); jet(c, d.hdg); c.restore(); }
    words(c, d.lat, 32, 19, o); words(c, d.lng, 32, 34, o); words(c, 'WGS-84', 32, 50, o); words(c, 'ELEV', 262, 19, o); words(c, d.elev + ' FT', 384, 19, R); words(c, d.grid, 384, 34, R); words(c, 'TGT ' + String(d.t).padStart(2, '0'), 312, 50, o); words(c, 'MVAR E 0.0\u00b0', 374, 65, R);
    words(c, 'BRG ' + d.brg + '\u00b0', 40, 348, o); words(c, 'RNG ' + d.rng, 40, 362, o); words(c, 'ELEV', 262, 348, o); words(c, d.elev + ' FT', 384, 348, R); words(c, d.grid, 384, 362, R);
  },
});
/* figures of seven strokes: a the top, then round to the right, g the middle. The six has no top there */
const SEVEN = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'fgcde', 7: 'abc', 8: 'abcdefg', 9: 'abcfg' };
const POD = { w: 6.8, h: 11.6, p: 8.9 }, clampOf = (v, a, b) => Math.max(a, Math.min(b, v));
/* what lies behind the letters of a page instead of the dark glass: the pod's video, as green as this display makes it. The camera is bright, the heat picture nearly black */
const filmed = (c, d) => { podPicture(c, [-16, -16, 432, 432], d.video, { cross: null, brackets: 0, gate: false, grain: d.ir ? .5 : .25 }); return d.video; };
/* the sky as bright as it is, and the ground darker */
const sky = (c, v) => { const y = 200 + Math.tan(Math.min(60, v.air.pitch) * RAD) * 216 / Math.tan(v.eye.fov / 2 * RAD), up = Math.max(0, Math.min(432, y + 16)); c.fillStyle = 'rgb(225,225,225)'; c.fillRect(-16, -16, 432, up); return up; };
const daylight = (c, v) => { const up = sky(c, v); c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(168,168,168)'; c.fillRect(-16, -16 + up, 432, 432 - up); c.restore(); };
const BACK = {
  /* the haze is taken out: twice as much between dark and light, and then the green of it. Fields stay under the brightest there is, so that a pale building stands out from them */
  dmt(c, d, sheet) {
    if (!d.video) return false; sky(c, filmed(c, d)); if (sheet) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(sheet, 0, 0); c.restore(); }
    c.save(); if (sheet) { c.globalCompositeOperation = 'color-dodge'; c.fillStyle = 'rgb(34,34,34)'; c.fillRect(-20, -20, 440, 440); } c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(6,122,6)'; c.fillRect(-20, -20, 440, 440); c.restore(); return true;
  },
  tpod(c, d, sheet) {
    if (!d.video) return false; const v = filmed(c, d);
    if (d.ir) { if (sheet) for (let i = 0; i < 2; i++) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(sheet, 0, 0); c.restore(); } }      // only what is warm stays light
    else daylight(c, v);
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = d.ir ? 'rgb(30,215,40)' : 'rgb(8,112,8)'; c.fillRect(-20, -20, 440, 440); if (d.ir) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgb(0,16,2)'; c.fillRect(-20, -20, 440, 440); } c.restore(); return true;
  },
};
/* the missile's: brighter than the pod's heat picture, and coarser (308) */
BACK.irmv = (c, d, sheet) => {
  if (!d.video) return false; podPicture(c, [-16, -16, 432, 432], d.video, { cross: null, brackets: 0, gate: false, grain: .45 }); if (sheet) for (let i = 0; i < 2; i++) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(sheet, 0, 0); c.restore(); }
  c.save(); if (sheet) { c.globalCompositeOperation = 'color-dodge'; c.fillStyle = 'rgb(85,85,85)'; c.fillRect(-20, -20, 440, 440); } c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(30,205,40)'; c.fillRect(-20, -20, 440, 440); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgb(0,18,4)'; c.fillRect(-20, -20, 440, 440); c.restore(); return true;
};
/* the letters of a dark page: yellow-green in the shade and a deeper green in the sun */
const INK = { front: '#4fd83a', frontR: '#b9e86c', instr: '#cdf582', sill: '#96c854', hud: '#a4f04a', fight: '#6cd83c', lfwd: '#86e08a' };
/* the dark glass: its middle, and the blue it has towards the sides */
const DARK = { front: ['rgb(4,5,6)', '9,10,24'], frontR: ['rgb(11,11,11)', '20,21,30'], instr: ['rgb(13,13,15)', '22,23,30'], sill: ['rgb(6,6,7)', '11,12,18'], hud: ['rgb(5,6,8)', '11,13,20'], fight: ['rgb(3,4,6)', '9,10,22'], lfwd: ['rgb(9,9,10)', '18,20,28'] };
function glassOf(c, view) {
  c.fillStyle = DARK[view][0]; c.fillRect(-20, -20, 480, 440);
  for (const [x, y, X, Y, a] of [[0, 0, 60, 0, .7], [400, 0, 330, 0, .8], [0, 0, 0, 46, .6]]) { const s = c.createLinearGradient(x, y, X, Y); s.addColorStop(0, `rgba(${DARK[view][1]},${a})`); s.addColorStop(1, `rgba(${DARK[view][1]},0)`); c.fillStyle = s; c.fillRect(-20, -20, 480, 440); }
}
function letters(c, d, ink, dot) {
  c.strokeStyle = c.fillStyle = ink; if (d.w) { edges(c, d); return GROUND[d.p]?.(c, d, ink, dot); } PAGES[d.p](c, d, ink, dot);
  if (d.qual) { const o = { w: 7, h: 10.8, p: 8.3, align: 'left' }; if (d.lat) { words(c, d.lat, 156, 129, o); words(c, d.lon, 156, 144.5, o); } words(c, 'QUAL:', 141, 251, o); words(c, d.qual, d.qual[0] === 'A' ? 206 : 218, 251, o); words(c, 'TIME:', 141, 269.5, o); words(c, d.qt, 212, 269.5, o); }
}
/* the page is made ready out of sight, glass and chart on one sheet, letters on another, so that what is dark round the letters lies under all of them */
let pads;
function layPage(c, s, d, view) {
  const map = d.map, [, ink, dot, round] = map && d.p === 'data' && d.w ? [0, '#a80f12', '#f0222a', 'rgba(255,240,225,.3)'] : map && d.term ? [0, '#0c7a1a', '#c4f83a', 'rgba(244,250,236,.6)'] : map ? OVER[view] : [0, INK[view], '#b6f832', 'rgba(60,130,20,.38)'], q = s.q, all = { ...d, rows: s.rows, rings: s.rings };
  const k = Math.max(1, Math.min(3, Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 400 * (c.getTransform().a || 1) * 1.15)), past = 16, full = 400 + 2 * past, size = Math.ceil(full * k);
  pads ||= [canvas(size, size), canvas(size, size)]; const [P, Q] = pads;
  if (!P || !Q) return lay(c, q, 400, 400, n => { if (!BACK[d.p]?.(n, d)) glassOf(n, view); letters(n, all, ink, dot); });
  for (const v of pads) if (v.width !== size) v.width = v.height = size;
  const n = P.getContext('2d'), l = Q.getContext('2d'); for (const x of [n, l]) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, size, size); x.setTransform(size / full, 0, 0, size / full, size / full * past, size / full * past); }
  if (!BACK[d.p]?.(n, d, P)) if (map) chart(n, d, view); else glassOf(n, view);
  letters(l, all, round, round); const by = map ? .95 : .8; for (const [x, y] of [[-by, 0], [by, 0], [0, -by], [0, by]]) n.drawImage(Q, x - past, y - past, full, full);
  l.clearRect(-past, -past, full, full); letters(l, all, ink, dot); n.drawImage(Q, -past, -past, full, full);
  spread(c, q, 400, 400, P, past);
}
/* `near`: in a drill at the ground the photo comes so near that the page is this many pixels high, or as wide as a phone lets it */
export const NEAR = S => S.strike ? 380 : 0, NEAR_ARM = S => S.strike ? 150 : 0, NEAR_HUD = S => S.strike ? 520 : 0;
export const mpcd = g => { const s = MPCD[g.side][g.view]; return record(g, g.side === 'l' ? 'LEFT MPCD' : 'RIGHT MPCD', s.clip, {
  ...(g.near ? { near: g.near } : {}),
  data: S => { const d = own.mpcdPicture(S, g.side); if (d.map && S.air.scene === 'ship') d.sea = 1; return d; },
  draw(c, d, A) { if (g.face) A.face(g.face); if (g.face && !d.p) return; c.save(); path(c, s.clip); c.clip(); c.fillStyle = DARK[g.view][0]; c.fillRect(0, 0, W, H); if (d.p) layPage(c, s, d, g.view); else lay(c, s.q, 400, 400, k => glassOf(k, g.view)); c.restore(); },
  read: S => own.mpcdSays(S, g.side),
}, 0); };
/* ============================================================
   THE ENGINE PANEL      engPanel({ id, view, name, deco, face, art })
   The sheet is the photo frontR itself, from 930, 180: figures and needle where they are there.
   ============================================================ */
export const ENG = {
  frontR: { q: rect(930, 180, 1275, 385), glass: 'rgb(16,18,20)' },
  front: { q: [[1574.7, 248.7], [1881, 243.3], [1564.9, 412.5], [1864.5, 435]], clip: [[1609, 200], [1890, 200], [1890, 440], [1601, 440]], glass: 'rgb(24,32,70)', dial: 'rgb(33,51,87)', hub: 'rgb(24,36,66)',
    /* the sun fills this panel with blue; without power it is as gray as in the other photos, and has to be printed again */
    dead: [[1681, 245], [1715, 244.4], [1748, 246.6], [1776, 253.8], [1799, 265], [1817, 277.6], [1833.4, 291], [1849.4, 307], [1863, 324], [1867, 337], [1862.4, 350], [1847.4, 381], [1830, 411.4], [1824, 417.4], [1815, 420], [1605.4, 420], [1607, 380], [1609.4, 330], [1611.6, 273], [1681, 272.6]] },
  hud: { q: [[1219.7, 706.2], [1474.6, 706.6], [1210.9, 852], [1484.1, 860.9]], glass: 'rgb(13,13,15)', dial: 'rgb(12,13,15)', hub: 'rgb(8,8,9)', ink: '#a9a9a4', was: 11, clip: [[1246, 768], [1345, 757], [1500, 757], [1500, 860], [1246, 860]] },
  fight: { q: [[1232.0, 550.1], [1442.4, 552.2], [1226.5, 672.3], [1440.4, 676.2]], glass: 'rgb(9,9,10)', dial: 'rgb(20,21,30)', hub: 'rgb(15,16,27)', ink: '#c2c2bc', clip: [[1254, 557], [1440, 557], [1440, 672], [1213, 672], [1213, 624], [1254, 622]] },
};
/* its printing, for where it has to be done again: a word, its middle, how high, and the dimmer ones */
const LEGEND = [['DUCT', 972.5, 201.7, 11.4], ['PSI', 1008, 202.2, 8, 1], ['RPM', 1081, 198.7, 11.4], ['%', 1109.5, 199.5, 8, 1], ['FF', 970.4, 261.6, 11.4], ['PPM', 1001.4, 262.4, 8, 1], ['JPT', 1088.7, 258.3, 11.4], ['C', 1117, 259, 8, 1], ['STAB', 986.6, 326, 11.4], ['FLOW', 1043.4, 328, 8.6], ['LB', 1113.4, 323.8, 8, 1], ['NOZ', 1160, 262.6, 11.4], ['DEG', 1214, 253, 11.4],
  ['0', 1255.8, 271, 9.6], ['20', 1250, 290.6, 9.6], ['40', 1239.6, 307, 9.6], ['60', 1222.5, 320.8, 9.6], ['80', 1201.7, 324.2, 9.6], ['100', 1183, 323.4, 9.6], ['120', 1163, 316.6, 9.6]];
function reprint(c, s) {
  c.save(); path(c, s.dead); c.clip(); const f = c.createLinearGradient(0, 245, 0, 418); f.addColorStop(0, 'rgb(33,34,35)'); f.addColorStop(1, 'rgb(40,41,41)'); c.fillStyle = f; c.fillRect(1600, 240, 280, 190);
  lay(c, s.q, 345, 205, k => {
    k.translate(-930, -180); const pale = 'rgb(196,195,187)', blue = 'rgb(62,68,92)';
    for (const [t, x, y, h, dim] of LEGEND) { k.strokeStyle = dim ? blue : pale; if (t === '%') { words(k, t, x, y, { w: 6, h, thick: 1 }); continue; } if (/^\d/.test(t)) [...t].forEach((n, i) => figure(k, n, x + (i - (t.length - 1) / 2) * 6.4, y, 4.8, h, pale, 1.1)); else print(k, t, x, y, { w: h * .52, h, gap: h * .27, thick: h * .15 }); }
    k.strokeStyle = pale; print(k, 'H', 1072.6, 323, { w: 6, h: 11.4, thick: 1.5 }); print(k, '2', 1082.2, 325.6, { w: 5, h: 7.6, thick: 1.2 }); print(k, 'O', 1092.4, 323, { w: 6.4, h: 11.4, thick: 1.5 }); figure(k, '0', 1121, 344.6, 9, 18.4, pale, 2.8); k.fillStyle = pale; spot(k, 1110, 239, 1.7);
    k.strokeStyle = 'rgb(84,92,116)'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(1191, 262.5); k.lineTo(1234, 262.5); k.lineTo(1235, 271); k.arc(1199, 270, 36.5, 0, 2.5); k.closePath(); k.stroke(); for (const [, a] of NOZSCALE) line(k, [1199 + 36 * Math.cos(a * RAD), 270 + 36 * Math.sin(a * RAD)], [1199 + 47 * Math.cos(a * RAD), 270 + 47 * Math.sin(a * RAD)]);
  });
  c.restore();
}
const NOZSCALE = [[0, 0], [20, 23], [40, 45], [60, 65], [80, 87], [100, 108], [120, 129]];
const nozAngle = v => { for (let i = 1; i < NOZSCALE.length; i++) { const [a, x] = NOZSCALE[i - 1], [b, y] = NOZSCALE[i]; if (v <= b) return x + (y - x) * (v - a) / (b - a); } return 129; };
export const engPanel = g => { const s = ENG[g.view], edge = [[950, 200], [1240, 200], [950, 366], [1240, 366]].map(([x, y]) => homography(s.q, 345, 205).at(x - 930, y - 180)); return record(g, 'ENGINE PANEL', s.dead || edge, {
  data: own.engPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    const dead = s.dead && !d.on; if (dead) reprint(c, s);
    c.save(); if (s.clip) { path(c, dead ? s.dead : s.clip); c.clip(); }
    lay(c, s.q, 345, 205, k => {
      k.translate(-930, -180); const ink = s.ink || WHEEL, row = (a, b, n, h, t) => wheels(k, [a, b, n, h, { glass: dead ? 'rgb(16,18,20)' : s.glass, ink, clean: g.face && !dead }], d.on ? t : '');
      row([966.5, 223], [1005.5, 223], 3, 20, d.duct); row([1060.5, 221.5], [1118, 221], 4, 20, d.rpm); row([966.5, 285], [1006, 284], 3, 20, d.ff); row([1081, 282.5], [1119, 282], 3, 20, d.jpt); row([968, 348], [1007, 347.5], 3, 19, ' ' + d.stab); row([1081.5, 346], [1101, 345.5], 2, 20, (d.h2o || '').slice(0, 2));
      if (d.on) { k.fillStyle = ink; const y = 348, v = d.dn ? 1 : -1; k.beginPath(); k.moveTo(968, y + 9 * v); k.lineTo(964, y + 2 * v); k.lineTo(966.5, y + 2 * v); k.lineTo(966.5, y - 8 * v); k.lineTo(969.5, y - 8 * v); k.lineTo(969.5, y + 2 * v); k.lineTo(972, y + 2 * v); k.closePath(); k.fill(); }
      if (d.flow === 1) { k.fillStyle = s.ink || '#dedcd2'; spot(k, 1046, 347.5, 8.6); k.strokeStyle = 'rgb(24,25,28)'; print(k, 'W', 1046, 347.6, { w: 8.4, h: 8.6, thick: 1.7 }); }
      if (d.flow === 2) { k.shadowColor = 'rgba(30,220,60,.9)'; k.shadowBlur = 6; k.strokeStyle = '#6bff7a'; print(k, 'W', 1046, 347, { w: 11, h: 13, thick: 2.4 }); k.shadowBlur = 0; }
      k.save(); k.translate(1199, 270);
      if (!g.face && !dead) { k.save(); k.rotate((s.was || 0) * RAD); k.fillStyle = s.dial || 'rgb(27,28,30)'; k.beginPath(); k.roundRect(5, -5.6, 31, 11.2, 2); k.fill(); k.restore(); }      // the old needle goes
      k.rotate(nozAngle(d.noz) * RAD); k.fillStyle = s.ink ? '#b4b4ae' : '#e6e5db'; k.beginPath(); k.moveTo(8, -3); k.lineTo(29, -3.2); k.lineTo(35, 0); k.lineTo(29, 3.2); k.lineTo(8, 3); k.closePath(); k.fill(); k.fillStyle = 'rgba(0,0,0,.25)'; k.fillRect(8, 1.4, 21, 1.7); k.fillStyle = dead ? 'rgb(17,18,20)' : s.hub || 'rgb(15,15,19)'; spot(k, 0, 0, 7.6); k.restore();
    });
    c.restore();
  },
  read: own.engSays,
}); };

/* ============================================================
   LIGHTS WITH WORDS      warnLts, cautLts, cautPanel, modeLts, smallLt({ id, view, name, deco, face, art })
   Black windows in a row. Lit, the letters shine, brightest before the bulb, and there is a little green about them; the masters are
   red, and yellow in the middle and red at the sides (page 39).
   ============================================================ */
function lamp(c, q, w, h, text, on, { ink = LIT, glass = 'rgb(9,9,9)', most = w * .74, size = h * .38, two, stack, clean } = {}) {
  lay(c, q, w, h, k => {
    if (!clean) { k.fillStyle = glass; k.fillRect(0, 0, w, h); }
    if (!on || !text) return;
    const f = k.createRadialGradient(w * .46, h * .54, 0, w * .46, h * .54, w * .5); ink[0].forEach((v, i) => f.addColorStop(i / 2, v)); k.strokeStyle = f; k.shadowColor = ink[1]; k.shadowBlur = size * .45;
    const o = { w: size * .56, h: size, thick: size * .135, most };
    if (stack) { print(k, stack[0], w * .24, h * .5, o); [...stack[1]].forEach((t, i) => print(k, t, w * .66, h * (.2 + i * .2), o)); }
    else if (two) { print(k, two[0], w / 2, h * .33, o); print(k, two[1], w / 2, h * .68, o); }
    else if (text.startsWith('H2O')) { const rest = text.slice(3).trim(), x = w / 2 - (rest ? size * 1.6 : 0); print(k, 'H', x - size * .74, h / 2, o); print(k, '2', x, h * .5 + size * .24, { ...o, w: o.w * .8, h: size * .62 }); print(k, 'O', x + size * .74, h / 2, o); if (rest) print(k, rest, x + size * 2.5, h / 2, { ...o, most: w * .36 }); }
    else print(k, text, w / 2, h / 2, o);
  });
}
const rowsOf = (n, a, b) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return a.map((p, k) => [p[0] + (b[k][0] - p[0]) * t, p[1] + (b[k][1] - p[1]) * t]); });      // n windows between the first and the last
export const WARNS = {
  front: { master: [[1576, 183], [1681, 188], [1570, 264], [1672, 267]], rows: rowsOf(11, [[1553, 285], [1604, 286], [1552, 314], [1602, 315]], [[1525, 702], [1583, 703], [1523, 729], [1582, 730]]) },
  frontR: { master: [[722, 103], [841, 101], [726, 200], [845, 198]], rows: rowsOf(11, [[726, 220], [789, 219], [727, 256], [790, 255]], [[741, 721], [800, 720], [742, 754], [801, 752]]) },
  hud: { master: rect(1144.5, 757, 1242, 827), rows: rowsOf(11, rect(1136, 836, 1186, 857), rect(1137, 1093, 1188, 1113)).slice(0, 10) },
  fight: { master: rect(1175.5, 562, 1245, 617), rows: rowsOf(11, [[1166, 626], [1207, 625], [1166, 647], [1207, 646.5]], [[1161.5, 922.5], [1204, 921.5], [1159.5, 943], [1203, 942]]) },
  instr: { rows: [null, null, null, null, null, null, null, null, [[1303, 14], [1381, 13], [1302, 51], [1380, 50]], [[1302, 77], [1381, 76], [1301, 111], [1380, 110]], [[1300, 133], [1380, 132], [1299, 170], [1380, 169]]] },
  sill: { rows: rowsOf(11, tilted(141, 77, 40, 17, -14), tilted(304, 571, 38, 16, -15)) },
};
export const CAUTS = {
  front: { master: rect(873, 197, 974, 263), fuel: [rect(902, 324, 933.5, 392), rect(946.5, 324, 978, 392)], rows: rowsOf(6, rect(901.5, 406.5, 957.5, 434), rect(901.5, 614, 957.5, 641)) },
  hud: { master: rect(523, 772, 623, 829), fuel: [rect(556, 876, 587, 933), rect(599.5, 876, 631, 933)], rows: rowsOf(4, rect(557, 949, 613, 973), rect(557, 1058, 613, 1082)) },
  fight: { master: rect(674, 567, 747, 617), fuel: [rect(701, 662, 723, 707), rect(735, 661.5, 758, 707)], rows: rowsOf(6, rect(702, 717.5, 741, 738), rect(704, 866.5, 745, 887)) },
  instr: { rows: [null, null, null, null, null, [[406, 14], [493, 14], [408, 55], [493, 55]]] },
};
const bits = (S, l) => l.map(([k]) => k && S.caution[k] ? 1 : 0).join('');
export const warnLts = g => { const s = WARNS[g.view]; return record(g, 'WARNING LIGHTS', [...(s.master || []), ...s.rows.filter(Boolean).flat()], {
  data: S => ({ on: bits(S, own.WARN), m: S.caution.masterWarning ? 1 : 0, in: s.master ? pushed(s.master) : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (s.master && d.m) sunk(c, s.master, d.in, () => lamp(c, s.master, 100, 80, 'M', d.m, { ink: RED, two: ['MASTER', 'WARNING'], size: 20.5, most: 78, glass: 'rgb(16,12,12)' })); s.rows.forEach((q, i) => q && d.on[i] === '1' && lamp(c, q, 60, 32, own.WARN[i][1], 1)); },
  read: own.warnSays,
}); };
export const cautLts = g => { const s = CAUTS[g.view]; return record(g, 'CAUTION LIGHTS', [...(s.master || []), ...(s.fuel || []).flat(), ...s.rows.filter(Boolean).flat()], {
  data: S => ({ on: bits(S, own.CAUT), m: S.caution.masterCaution ? 1 : 0, in: s.master ? pushed(s.master) : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (s.master && d.m) sunk(c, s.master, d.in, () => lamp(c, s.master, 100, 66, 'M', d.m, { ink: AMBER, two: ['MASTER', 'CAUTION'], size: 17.6, most: 78, glass: 'rgb(16,12,12)' })); (s.fuel || []).forEach((q, i) => d.on[i] === '1' && lamp(c, q, 32, 68, 'F', 1, { stack: ['LR'[i], 'FUEL'], size: 10.4 })); s.rows.forEach((q, i) => q && d.on[i + 2] === '1' && lamp(c, q, 60, 30, own.CAUT[i + 2][1], 1)); },
  read: own.cautSays,
}); };
/* With words cut out of a lamp test, `l` and the number of the light in `art`, it lays those over the face. Without, it draws them.
   Four columns of fifteen, a cell 100 by 44, the third column beginning at the fifth row and the fourth at the tenth */
export const PANELS = { caut: { q: [[271.7, 217.8], [727.2, 171.2], [346.5, 887], [771.9, 836]] }, elec: { q: [[313.1, -232.6], [747.6, -300.4], [395.6, 388.4], [788.4, 336]] }, sill: { q: [[971.9, 862.3], [1215.6, 791.8], [1002, 1246.2], [1292.3, 1229.4]] } };
const FROM = [0, 0, 4, 9];
export const cautPanel = g => { const s = PANELS[g.view], m = homography(s.q, 400, 660), cell = (u, v) => [[u * 100 + 10, v * 44 + 7], [u * 100 + 90, v * 44 + 7], [u * 100 + 10, v * 44 + 37], [u * 100 + 90, v * 44 + 37]].map(p => m.at(...p));
  const cells = own.PANEL.flatMap((col, u) => col.map(([k, w], i) => ({ k, w, q: cell(u, FROM[u] + i) }))).map((x, i) => ({ ...x, i })).filter(x => x.q[2][1] > 0 && x.q[0][1] < H && x.q[0][0] < W);
  return record(g, 'CAUTION PANEL', cells.flatMap(x => x.q), {
    data: S => ({ on: bits(S, own.PANEL.flat()) }),
    draw(c, d, A) { if (g.face) A.face(g.face); cells.forEach(x => { const on = d.on[x.i] === '1', cut = x.w && g.art && g.art.sprites && g.art.sprites['l' + x.i]; if (cut) return on && A.put('l' + x.i); if (on || g.view === 'caut' && x.w && !g.face) lamp(c, x.q, 80, 30, x.w, on, { size: 11.5, glass: 'rgb(13,14,13)', most: 66, clean: g.face }); }); },      // elsewhere they are dark in the photo already
    read: own.panelSays,
  }); };
export const MODES = { front: [rect(420.5, 528, 461, 551), rect(377, 630.5, 419, 653.5), rect(427, 630.5, 473.5, 653.5)], hud: [rect(151, 973, 191, 997), null, null], fight: [rect(388, 766.5, 420, 782), rect(357, 843.5, 387, 859), rect(395, 843.5, 426, 859)] };
export const modeLts = g => { const q = MODES[g.view]; return record(g, 'MASTER MODE LIGHTS', q.filter(Boolean).flat(), {
  data: S => ({ m: S.power ? { nav: 1, vstol: 2, ag: 3 }[S.mode] || 0 : 0, in: g.view === 'hud' ? 0 : pushed(q[1]) ? 1 : pushed(q[2]) ? 2 : pushed(q[0]) ? 3 : 0 }),
  draw(c, d, A) {
    if (g.face) A.face(g.face); if (g.view === 'hud') return;
    /* with the two in `art`: the photo has NAV lit and VSTOL out, so NAV out and VSTOL lit are what is laid over it */
    if (g.art && g.art.faces && g.art.faces.navOff && g.art.faces.vstolOn) { if (d.m !== 1) sunk(c, q[1], d.in === 1, () => A.face('navOff')); if (d.m === 2) sunk(c, q[2], d.in === 2, () => A.face('vstolOn')); if (d.m === 3) sunk(c, q[0], d.in === 3, () => lamp(c, q[0], 44, 23, 'A/G', 1, { size: 8.6, most: 32, clean: true })); return; }
    q.forEach((b, i) => b && sunk(c, b, d.in === (i || 3), () => lamp(c, b, 44, 23, ['A/G', 'NAV', 'VSTOL'][i], d.m === (i || 3), { size: 8.6, most: 32, glass: 'rgb(104,78,44)', clean: g.face })));
  },
  read: own.modeSays,
}); };
/* STO, under CMBT: the flaps are at STOL */
export const smallLt = g => { const q = [[1165.5, 374], [1184.5, 377.5], [1161.7, 396.3], [1179.3, 401]]; return record(g, 'STO LIGHT', q, {
  data: S => ({ on: S.caution.stoLt ? 1 : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (d.on) lay(c, q, 20, 25, k => { k.shadowColor = LIT[1]; k.shadowBlur = 3; k.strokeStyle = '#9dffb0'; ['S', 'T', 'O'].forEach((t, i) => print(k, t, 10, 5 + i * 7.5, { w: 4, h: 5.6, thick: 1 })); }); },
  read: S => S.caution.stoLt ? 'STO' : 'dark',
}); };

/* The four threat lights at the right end of the glareshield (44 and 396): letters one under the other along the slope, and the glass stays black */
const THREAT = {
  frontR: [[[1295.2, 250.9], [1315, 241.4], [1310.9, 278.1], [1331.8, 266.6]], [[1314, 285.5], [1333.9, 273.9], [1332.9, 311.7], [1351.8, 300.1]], [[1333.9, 319], [1354.9, 307.5], [1353.9, 347.3], [1371.7, 336.8]], [[1356, 354.7], [1374.8, 343.1], [1374.8, 383], [1395.8, 371.4]]],
  fight: [[[1471.4, 610.7], [1483.6, 604.3], [1482.1, 628.6], [1494.3, 621.4]], [[1485.7, 632.1], [1497.1, 625.7], [1497.1, 651.4], [1508.6, 645]], [[1500, 655], [1511.4, 648.6], [1512.1, 674.3], [1522.9, 669.3]], [[1515, 678.6], [1526.4, 672.1], [1526.4, 701.4], [1541.4, 693.6]]],
};
const light = (c, q, word) => lay(c, q, 20, 30, k => { k.fillStyle = 'rgba(40,90,50,.22)'; k.fillRect(1, 1, 18, 28); k.shadowColor = 'rgba(60,230,110,.95)'; k.shadowBlur = 5; k.strokeStyle = '#d2ffdc'; [...word].forEach((t, i) => print(k, t, 10, 9 + i * 12, { w: 8.4, h: 9.6, thick: 1.9 })); });
export const threatLts = g => { const s = THREAT[g.view]; return record(g, 'THREAT LIGHTS', s.flat(), {
  data: own.threatPicture,
  draw(c, d) { if (d.ai) light(c, s[2], 'AI'); if (d.cw) light(c, s[1], 'CW'); },
  read: own.threatLtSays,
}); };

/* ============================================================
   GEAR AND FLAPS      gearLts, flapWin
   Each wheel has two glasses, the upper green and the lower amber. x, y the middles, then half their size and their lean.
   ============================================================ */
export const LEGS = { lfwd: { size: [23, 9, 21], n: [[1242, 534, 1229, 566], [1175.5, 589.5, 1166, 618], [1241, 620.5, 1227.5, 650.5], [1170.5, 672.5, 1158, 703.5]], glass: 'rgb(28,25,18)' }, instr: { size: [25, 11, -14], n: [[57, 846, 63, 878], [39.5, 921, 44, 953], [104.5, 910, 111, 936], [85.5, 981, 90, 1011]], glass: 'rgb(26,25,22)' } };
export const gearLts = g => { const s = LEGS[g.view], [a, b, t] = s.size; return record(g, 'LANDING GEAR LIGHTS', s.n.flatMap(([x, y, X, Y]) => [...tilted(x, y, a + 3, b + 3, t), ...tilted(X, Y, a, b, t)]), {
  data: S => ({ g: S.caution.gearDn ? 1 : 0, a: S.caution.gearMv ? 1 : 0 }),
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    const glow = (x, y, mid, rim, word, i) => { c.save(); c.translate(x, y); c.rotate(t * RAD); for (const u of [-.46, .46]) { const f = c.createRadialGradient(u * a, 0, 0, u * a, 0, a * .62); f.addColorStop(0, mid); f.addColorStop(.45, rim); f.addColorStop(1, 'rgba(0,60,20,0)'); c.fillStyle = f; c.save(); c.scale(1, .62); c.beginPath(); c.arc(u * a, 0, a * .62, 0, 7); c.fill(); c.restore(); } if (word) words(c, 'NLRM'[i], 0, 0, { w: 5, h: 8, ink: '#0b3a24', thick: 1.5 }); c.restore(); };
    s.n.forEach(([x, y, X, Y], i) => {
      if (!d.g && !g.face) { c.fillStyle = s.glass; path(c, four(tilted(x, y, a + 2.5, b + 3, t))); c.fill(); }
      if (d.g && (g.view !== 'lfwd' || g.face)) glow(x, y, '#d8fff0', 'rgba(20,220,140,.9)', true, i);
      if (d.a) glow(X, Y, '#ffe9a0', 'rgba(255,150,20,.9)');
    });
  },
  read: own.gearSays,
}); };
export const FLAPS = { lfwd: [[1002, 473.4], [1041, 489.6], [991.6, 498.4], [1030.2, 514.8]] };
/* the whole window, with the figures where and as big as the 25 of the photo stands. Without a face a little smaller */
export const flapWin = g => { const q = FLAPS[g.view], n = g.face ? 1.1 : 1; return record(g, 'FLAPS WINDOW', q, {
  data: S => ({ t: own.flapPicture(S) }),
  draw(c, d, A) { if (g.face) A.face(g.face); lay(c, q, 41.4, 26.6, k => { if (!g.face) { k.fillStyle = 'rgb(24,24,16)'; k.fillRect(0, 0, 41.4, 26.6); } [...d.t].forEach((t, i) => figure(k, t, 19.8 + (i - .5) * 18.4 * n, 14, 10.8 * n, 19.2 * n, '#f2f1ea', 2.4 * n)); }); },
  read: own.flapSays,
}); };

/* ============================================================
   COUNTERS      fuelPanel, hydPanel, armPanel, radioWin
   Rows of figures: the middle of the first and of the last, how many, how high.
   ============================================================ */
export const FUEL = { instr: { tot: [[1542, 538.3], [1630, 538.3], 5, 20], l: [[1443.7, 579.3], [1509.7, 579.3], 4, 19.5], r: [[1620.3, 578], [1686.7, 578], 4, 19.5], bingo: [[1531, 616.3], [1581, 616], 4, 14.5] }, front: { tot: [[1643.8, 1002.5], [1712, 1002.5], 5, 14.5], l: [[1568.8, 1034], [1620, 1034], 4, 15], r: [[1707.3, 1035.5], [1759.2, 1035.5], 4, 15], bingo: [[1636.2, 1065.5], [1676.5, 1065.5], 4, 12], glass: 'rgb(16,15,14)' },
  frontR: { tot: [[1105.5, 1070.5], [1185, 1070.5], 5, 18] }, sill: { tot: [[532, 729], [613, 688], 5, 18], l: [[455.5, 813], [517, 779], 4, 18], r: [[619, 727], [675.5, 697], 4, 18], bingo: [[549.5, 801.5], [600.5, 777], 4, 15], ink: '#a7a69f' } };
const counters = (table, name, pic, say) => g => { const s = table[g.view], keys = Object.keys(s).filter(k => Array.isArray(s[k])); return record(g, name, keys.flatMap(k => rowEdge(s[k])), {
  data: pic,
  draw(c, d, A) {
    if (g.face) A.face(g.face); const cut = g.art && g.art.sprites && g.art.sprites.n0 && g.art.sprites;
    keys.forEach(k => { const [a, b, n] = s[k]; if (!cut || ![...d[k]].every(t => cut['n' + t])) return wheels(c, [...s[k].slice(0, 4), { glass: s.glass, ...s[k][4], clean: g.face }], d[k], s.ink || WHEEL); [...d[k]].forEach((t, i) => { const f = i / (n - 1), [, , , , , , x, y] = cut['n' + t]; A.put('n' + t, { dx: a[0] + (b[0] - a[0]) * f - x, dy: a[1] + (b[1] - a[1]) * f - y }); }); });      // the figures of the photo itself, `n0` to `n9`, if there are any
  }, read: say,
}); };
export const fuelPanel = counters(FUEL, 'FUEL QUANTITY', own.fuelPicture, own.fuelSaysAll);
export const HYD = { caut: { brake: [[148, 182], [214.5, 172], 3, 33, { lean: .1, more: .2 }], a: [[61, 315], [126, 303], 3, 33, { lean: .1 }], b: [[174, 299], [241, 287.3], 3, 33, { lean: .1 }], ink: '#c4c4be' }, instr: { brake: [[1828, 822.3], [1869.7, 833], 3, 20], a: [[1748.7, 869], [1787.7, 880], 3, 20], b: [[1815.3, 889], [1856.3, 900.7], 3, 20] }, sill: { brake: [[883.5, 837], [920, 827], 3, 16], a: [[836, 910.8], [870.8, 901], 3, 16], b: [[898, 895.4], [933.5, 885.8], 3, 16], ink: '#8f8e89' } };
export const hydPanel = counters(HYD, 'HYDRAULIC PRESSURE', own.hydPicture, own.hydSays);
/* the armament windows: a box each, with the places of its figures as parts of its width; and the seven little windows over the stations */
export const ARMS = {
  instr: { box: [rect(39.5, 495, 72.8, 524), rect(112.8, 494, 168, 524), rect(211.7, 495, 270, 524), rect(325.6, 496, 346, 522), rect(400, 495, 496, 524)], sel: [230, 285.4, 340.2, 393, 446.5, 501.3, 555.5].map(x => tilted(x, 637, 13, 12.8)), on: ['rgb(206,58,22)', '#1c0c08'] },
  front: { box: [rect(488, 950, 516.5, 971.5), rect(544, 950, 589.5, 973), rect(618, 951.5, 665.5, 973), rect(705.5, 952.5, 724, 973), rect(762, 952.5, 838, 975.5)], sel: [624.3, 667.7, 708.5, 749.7, 791.2, 833, 875.5].map((x, i) => tilted(x, 1064.9 + i * .55, 11.3, 10.7)), on: ['rgb(226,152,78)', '#b4461c'] },
  lfwd: { box: [[[1482, 187], [1519, 210], [1466, 218], [1500.6, 237]], [[1553.8, 229], [1610, 271], [1533.8, 265], [1591, 305.6]], [[1644.4, 302.5], [1705.6, 343], [1630, 338], [1686.9, 377.5]], [[1760, 385], [1785, 401], [1740, 418], [1765, 433.8]], [[1835, 441], [1945, 516], [1816, 474], [1925, 552]]], sel: [[1553, 438, 1575.5, 457, 1535.5, 461.5, 1560, 483.5], [1604.5, 480, 1630, 499, 1588, 504.5, 1615, 526], [1656, 519.5, 1681.5, 540, 1638.5, 543.5, 1665, 566.5], [1707.5, 561, 1735, 582, 1690, 586, 1717.5, 608], [1763, 602.5, 1789.5, 625, 1744, 630, 1772.5, 651.5], [1818, 647, 1846.5, 668, 1799, 673, 1829, 695], [1874, 691, 1903.5, 713.5, 1856, 717, 1886, 738]].map(p => [0, 2, 4, 6].map(i => [p[i], p[i + 1]])), on: ['rgb(240,130,24)', '#b8460c'] },
};
const PLACES = { 2: [[.18, .77]], 3: [[.5]], 4: [[.11, .5, .86]] };
export const armPanel = g => { const s = ARMS[g.view]; return record(g, 'ARMAMENT PANEL', [...s.box.flat(), ...s.sel.flat()], {
  ...(g.near ? { near: g.near } : {}),
  data: own.armPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); const G = 'rgb(20,20,20)', wh = q => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1]) * 28;
    s.box.forEach((q, i) => { const w = wh(q), t = [d.mode, d.fuz, d.qty, d.mult, d.intv][i]; lay(c, q, w, 28, k => { if (!g.face) { k.fillStyle = G; k.fillRect(0, 0, w, 28); } if (!t) return; if (i < 2 && !['\u2013', '\u2013\u2013', 'SAFE'].includes(t)) { k.strokeStyle = '#ecebe4'; const o = { w: 6.6, h: 16.5, thick: 2, gap: 2.4 }, [a, b] = i ? t.split(' ') : [t]; if (!b) return print(k, a, w / 2, 14, { ...o, w: 7 }); k.fillStyle = '#ecebe4'; if (a === '\u2013') k.fillRect(w * .16, 12.6, w * .22, 2.6); else print(k, a, w * .27, 14, o); if (b === '\u2013') { k.fillRect(w * .62, 12.6, w * .22, 2.6); } else print(k, b, w * .72, 14, o); } else if (i === 0) { k.fillStyle = '#ecebe4'; k.fillRect(w * .3, 11, w * .4, 2.6); } else if (i === 1 && t !== 'SAFE') { k.fillStyle = '#ecebe4'; for (const x of [.2, .58]) k.fillRect(w * x, 11, w * .22, 2.6); } else if (i === 1) { const o = { w: 6.6, h: 16.5, thick: 2, gap: 2.6 }; k.strokeStyle = '#ecebe4'; print(k, 'SA', w * .27, 14, o); print(k, 'FE', w * .74, 14, o); } else [...t].forEach((n, m) => figure(k, n, w * PLACES[i][0][m], 14, 10, 18, '#ecebe4', 2)); }); });
    s.sel.forEach((q, i) => lay(c, q, 25, 23, k => { const on = d.sel.includes(i + 1); if (!g.face) { k.fillStyle = 'rgb(13,13,13)'; k.fillRect(0, 0, 25, 23); } if (on) { k.fillStyle = s.on[0]; k.fillRect(.4, .4, 24.2, 19.6); k.strokeStyle = s.on[1]; print(k, 'SEL', 12.5, 10.4, { w: 4.4, h: 8.6, thick: 1.4 }); } else if (d.mode) { k.fillStyle = '#d2d0c6'; k.fillRect(6, 8.2, 13, 1.7); } }));
  },
  read: own.armSays,
}); };
/* the pale window of the V/UHF set, and the one of the KY-58 under it. Without power there is nothing on them. The photo shows
   04 256.000, which is all it ever says here: with a face, the blank windows, that is laid over it when it is off */
export const RADIO = [[[957.7, 763], [1189, 620.8], [1022, 826.5], [1252, 680.4]], [[1138, 1025], [1244, 956.5], [1204, 1093], [1310, 1025]]];
export const radioWin = g => record(g, 'V/UHF', RADIO.flat(), {
  data: own.radioPicture,
  draw(c, d, A) {
    if (g.face) { if (!d.f) A.face(g.face); return; }
    const pale = (k, w, h) => { const f = k.createLinearGradient(0, 0, w, h); f.addColorStop(0, 'rgb(142,150,168)'); f.addColorStop(1, 'rgb(172,178,190)'); k.fillStyle = f; k.fillRect(0, 0, w, h); }, ink = 'rgb(32,34,38)';
    lay(c, RADIO[0], 270, 90, k => { pale(k, 270, 90); if (d.f) { words(k, d.ch, 26, 30, { w: 15, h: 34, p: 27, thick: 3, ink, align: 'left' }); words(k, d.f, 90, 30, { w: 15, h: 34, p: 25, thick: 3, ink, align: 'left' }); } });
    lay(c, RADIO[1], 126, 94, k => { pale(k, 126, 94); if (d.f) ['MODE MODE', 'PLN   CY', 'CODE CODE', ' 00   03'].forEach((s, i) => words(k, s, 14, 14 + i * 18, { w: 7, h: 12, p: 11.5, thick: 1.3, ink, align: 'left' })); });
  },
  read: S => own.radioPicture(S).f || 'blank',
});

/* ============================================================
   THE HUD      hud, hudStrip({ id, view, name, deco, face, art })
   In the photo from the runway 32 pixels are a degree, and the horizon of the picture is the one in the glass: `nose` is where the nose of
   the jet points. The eye is higher there than a pilot's, so speed, heading and height would stand above the glass: they are drawn just
   under its edge. In the air hud.js draws what is outside, with its horizon where this one is.
   ============================================================ */
export const HUD = { x: 877, nose: 41, deg: 32, top: 146, glass: [[738, 86], [1033, 86], [1204, 236], [1138, 636], [638, 636], [562, 236]] };
/* where the nose is in the glass, and with it the horizon: 60 lower in the air, but for VSTOL, or it would be over the edge at a small pitch */
export const noseAt = d => HUD.nose + (d.mode === 'vstol' || !d.up ? 0 : 60);
function symbols(c, d) {
  const { x, deg, top: T } = HUD, nose = d.nose ?? noseAt(d), lie = e => nose + (d.pitch - e) * deg, big = { w: 10.4, h: 16.4, p: 13.2, thick: 1.8 }, N = (s, X, Y, o = {}) => words(c, s, X, Y, { ...big, ...o }), R = { align: 'right' }, L = { align: 'left' };
  /* speed, heading, height */
  N(d.ias, 738, T, { ...R, w: 12, h: 20, p: 15.6 }); if (d.box) c.strokeRect(692, T - 14, 60, 28);
  const hi = Math.floor(d.alt / 1000); if (hi && d.alt >= 1000) { N(hi, 1040, T, { ...R, w: 13, h: 21, p: 16.5 }); N(String(Math.round(d.alt % 1000)).padStart(3, '0'), 1055, T + 2.6, { ...L, w: 9.4, h: 15, p: 11.6 }); } else N(d.alt, 1086, T, { ...R, w: 12, h: 20, p: 15.6 });
  if (d.ra) N('R', 1010, T);
  if (d.mode === 'aa') N(String(Math.round(d.hdg) % 360).padStart(3, '0'), x, T - 20, { w: 12.4, h: 20.5, p: 15.8 });
  else {
  c.save(); c.beginPath(); c.rect(774, T - 30, 206, 50); c.clip();
  for (let h = Math.floor((d.hdg - 25) / 5) * 5; h <= d.hdg + 25; h += 5) { const X = x + (h - d.hdg) * 5, ten = h % 10 === 0; line(c, [X, T - 6], [X, T + (ten ? 7 : 1)]); if (ten) N(String((Math.round(h / 10) + 36) % 36).padStart(2, '0'), X, T - 18, { w: 9.4, h: 14.6, p: 11.8 }); }
  c.restore(); line(c, [x - 6, T + 20], [x, T + 12], [x + 6, T + 20]);
  }
  /* horizon, ladder and where you are going */
  c.save(); c.translate(x, lie(0)); c.rotate(-d.bank * RAD); c.translate(-x, -lie(0));
  for (let e = -20; e <= 30; e += 5) {
    const y = lie(e), up = e > 0; if (y < T + 24 || y > 640) continue;
    if (!e) { c.lineWidth = 2.6; line(c, [x - 118, y], [x - 38, y], [x - 38, y + 10]); line(c, [x + 118, y], [x + 38, y], [x + 38, y + 10]); c.lineWidth = 1.8; continue; }
    /* a rung slopes, more the further from the horizon, and turns its outer ends to it: solid above, in four dashes under it (pages 113 and 139) */
    const out = y - e * .62, t = up ? 12 : -12, n = Math.abs(e), l = { w: 8.4, h: 13.6, p: 11 }, off = n > 9 ? 15.4 : 9.6;
    if (!up) c.setLineDash([9, 5.6]); line(c, [x - 90, out], [x - 38, y]); line(c, [x + 90, out], [x + 38, y]); c.setLineDash([]);
    line(c, [x - 90, out], [x - 90, out + t]); line(c, [x + 90, out], [x + 90, out + t]); N(n, x - 90 - off, out + (up ? 7.4 : -6.4), l); N(n, x + 90 + off, out + (up ? 7.4 : -6.4), l);
  }
  c.restore();
  const vy = Math.max(T + 26, Math.min(618, lie(d.vv))); ring(c, x, vy, 7); line(c, [x - 26, vy], [x - 7, vy]); line(c, [x + 7, vy], [x + 26, vy]); if (d.mode !== 'vstol') line(c, [x, vy - 7], [x, vy - 17]);
  /* the block at the left, and the one at the right */
  const row = (k, v, y, X = 655) => { c.lineWidth = 1.8; if (k === '\u03b1') { c.beginPath(); c.moveTo(X + 11, y - 6); c.bezierCurveTo(X + 4, y + 2, X - 12, y + 12, X - 12, y); c.bezierCurveTo(X - 12, y - 12, X + 4, y - 2, X + 11, y + 6); c.lineTo(X + 4, y + 6); c.stroke(); } else N(k, X, y); N(v, 727, y, R); };
  row('\u03b1', d.aoa, 244);
  if (d.mode !== 'aa') { N(d.fpm, 1072, 190, R); N('FPM', 1121, 190, R); if (d.wp) { N('0.0', 1054, 218, { ...R, p: 13.8 }); N('WYPT', 1105, 218, { ...R, p: 11.7 }); N('1', 1133, 218); } N(d.clock, 1136, 274, { ...R, p: 12.9 }); }      // for the missile they go (page 390)
  if (d.mode === 'vstol') {
    row('S', d.gs, 271);
    if (d.lim) {
      N(d.lim, 744, 314); const P = [[0, -21], [18, -10.5], [18, 10.5], [0, 21], [-18, 10.5], [-18, -10.5]].map(([a, b]) => [744 + a, 314 + b]);
      if (d.legs === 1) spot(c, 744, 293, 2.6); for (let i = 1; i < Math.min(7, d.legs); i++) line(c, P[i - 1], P[i % 6]); if (d.legs === 7 || d.legs === 8) line(c, P[5], P[0]); if (d.legs === 8) line(c, P[0], [744 + 14, 293 - 8]);
      if (d.w) N('W', 780, 316);
    } else { N('R', 729, 299); N(d.r, 780, 299, R); N('J', 729, 327); N(d.j, 780, 327, R); }
    N(d.n, 992, 300, R); ring(c, 1004, 292.5, 1.6); N('N', 1016, 300); N(d.f, 992, 328, R); N('F', 1016, 328);
    N('T' + String(d.th).padStart(3, '0'), 1068, 383); N(d.nws, 993, 410);
    /* the ball between its posts, the scales for alpha and climb, the hat and the carets */
    ring(c, x, 410, 10); line(c, [x, 396], [x, 424]); line(c, [x - 34, 396], [x - 34, 424]); line(c, [x + 34, 396], [x + 34, 424]);
    for (const y of [152, 221, 256, 290]) { spot(c, 762, y, 2.2); spot(c, 1005, y, 2.2); } spot(c, 751, 187, 2.2); spot(c, 762, 187, 2.2); spot(c, 1005, 187, 2.2);
    const ay = Math.max(T + 26, Math.min(292, 256 - 6.9 * d.aoa)), cy = Math.max(T + 26, Math.min(256, 188 - d.fpm * .045)); c.lineWidth = 2; line(c, [784, ay - 7], [770, ay], [784, ay + 7]); if (Math.abs(ay - 256) > 4) { c.lineWidth = 3; line(c, [770, ay], [770, 256]); c.lineWidth = 2; } line(c, [984, cy - 7], [998, cy], [984, cy + 7]); if (Math.abs(cy - 188) > 4) { c.lineWidth = 3; line(c, [998, cy], [998, 188]); c.lineWidth = 2; }
    const hy = nose + own.HAT * deg; line(c, [x - 25, hy], [x - 4.6, hy], [x, hy - 22], [x + 4.6, hy], [x + 25, hy]);
    const py = lie(own.CARETS - own.HAT); if (py > T + 24) { line(c, [x - 52, py - 8], [x - 38, py], [x - 52, py + 8]); line(c, [x + 52, py - 8], [x + 38, py], [x + 52, py + 8]); }
    return;
  }
  row('M', d.mach, 271); row('G', d.g, 298); if (d.mode === 'nav') row('S', d.gs, 325); N(String(d.th).padStart(3, '0') + 'T', 1068, 383);
}
/* ---------------- the HUD as a pilot has it in flight ----------------
   Everything at its place and in its size, read off the photo of the view `fight` (page 167) and pages 166, 387 to 390 and 397, in the pixels of that photo: 26 are a degree. It is drawn
   about where the nose of the jet points, and what is out there is painted about the same pixel (`cam` of outside.js), so a mark on him is on him. In the picture `hud` it is the same, larger. */
export const FLY = { x: 961, y: 104, deg: 26 };
export const CAM = { fight: FLY, hud: { x: HUD.x, y: 190, deg: HUD.deg } };
const EDGE = { fight: [[734.5, 109], [846, 27], [1071.5, 27], [1184, 109], [1181, 134], [1162, 180], [1148, 400], [1141, 490.5], [779, 490.5], [768, 340], [764, 240], [739, 134]], hud: [[569, 228], [746, 115], [1023, 117.5], [1197, 232], [1190, 300], [1124, 350], [1110, 624], [660, 624], [641, 350], [572, 300]] };
const SMALL = { w: 8.2, h: 11.5, p: 10.2, thick: 1.35 }, TALL = { w: 9.8, h: 15.6, p: 11.8, thick: 1.4 };
const at = p => [FLY.x + p.x * FLY.deg, FLY.y - p.y * FLY.deg];
/* a circle of twelve dashes, `on` degrees each, with a gap at the top */
const dashed = (c, x, y, r, on = 20, n = 12) => { for (let i = 0; i < n; i++) { const m = (i + .5) * 360 / n - 90; c.beginPath(); c.arc(x, y, r, (m - on / 2) * RAD, (m + on / 2) * RAD); c.stroke(); } };
/* The marks for shooting: plain functions of where, in degrees of the nose, right and up.
     seekerMark(c, { x, y, lock })            where the head of the Sidewinder looks: broken, and whole when it sees something (390)
     seamRing(c)                              the circle it goes round in, SEAM only
     gunCross(c), pipperMark(c, { x, y, short, tail })    `tail` is where rounds of two seconds ago are: the thin line down from the pipper (387)
     lollipop(c, { a, code, stem })           a radar on the glass, `a` degrees right of the nose, seen from above. stem: 'short', 'long', 'lock' with an arrow; dashed for 'lethal' (397) */
export const seamRing = c => { c.lineWidth = 1.45; dashed(c, ...at({ x: 0, y: own.BORE }), own.RING * FLY.deg); };
export const seekerMark = (c, { x, y, lock }) => { const [X, Y] = at({ x, y }), r = own.SEEKER * FLY.deg; c.lineWidth = 1.45; if (lock) ring(c, X, Y, r); else dashed(c, X, Y, r, 21); };
export const gunCross = c => { const [X, Y] = at({ x: 0, y: own.BORE }); c.lineWidth = 1.4; line(c, [X - 19, Y], [X + 19, Y]); line(c, [X, Y - 19.3], [X, Y + 19.3]); };
export function pipperMark(c, { x, y, short, tail }) {
  const [X, Y] = at({ x, y }), r = short ? 16.8 : 9.2; c.lineWidth = 1.4; if (short) ring(c, X, Y, r); else dashed(c, X, Y, r, 32, 8);
  line(c, [X - r - 14, Y], [X - r, Y]); line(c, [X + r, Y], [X + r + 14, Y]); spot(c, X, Y, 1.1); if (tail) { c.lineWidth = 1.1; line(c, [X, Y], at(tail)); }
}
export function lollipop(c, { a, code, stem = 'short' }) {
  const s = Math.sin(a * RAD), k = -Math.cos(a * RAD), P = r => [FLY.x + s * r, FLY.y + 190 + k * r], end = stem === 'short' ? 144 : 90; words(c, code, ...P(182), { ...SMALL, p: 9.2 }); c.lineWidth = 1.3; ring(c, ...P(182), 13.6);
  if (stem === 'lethal') c.setLineDash([7, 5]); line(c, P(168), P(end)); c.setLineDash([]); if (stem === 'lock') { const [X, Y] = P(end), t = Math.atan2(-k, -s); for (const q of [-.6, .6]) line(c, [X, Y], [X + 15 * Math.cos(t + q), Y + 15 * Math.sin(t + q)]); }
}
const small = c => (s, X, Y, o = {}) => words(c, s, X, Y, { ...SMALL, ...o });
/* where you are going, the ladder that turns about it at the height `way` of the photo, and the block at the left: the same in every mode */
const marker = (c, x, Y) => { ring(c, x, Y, 5.3); line(c, [x - 21.5, Y], [x - 5.3, Y]); line(c, [x + 5.3, Y], [x + 21.5, Y]); line(c, [x, Y - 5.3], [x, Y - 16.5]); };
function ladder(c, d, way) {
  const { x, deg } = FLY, N = small(c);
  c.save(); c.beginPath(); c.rect(700, 44, 520, 452); c.clip(); c.translate(x, way); c.rotate(-d.bank * RAD); c.translate(0, d.vv * deg);
  for (let e = Math.ceil((d.pitch - 22) / 5) * 5; e <= d.pitch + 12; e += 5) {
    const Y = -e * deg, n = Math.abs(e), up = e > 0, t = up ? 11 : -10, out = Y - (up ? 1 : -1) * n * .36; if (n > 90) continue; c.lineWidth = e ? 1.35 : 1.6;
    if (!e) { for (const f of [-1, 1]) line(c, [f * 79, 0], [f * 25, 0], [f * 25, 6.6]); continue; }
    for (const f of [-1, 1]) { if (up) line(c, [f * 25, Y], [f * 62, out]); else for (let i = 0; i < 4; i++) line(c, [f * (25 + i * 9.6), Y + (out - Y) * i * .26], [f * (31.5 + i * 9.6), Y + (out - Y) * (i * .26 + .17)]); line(c, [f * 62, out], [f * 62, out + t]); N(n, f * (n > 9 ? 73.5 : 69), out + t * .56, { w: 6.6, h: 10, p: 8.4 }); }
  }
  c.restore();
}
function block(c, d) {
  const N = small(c), R = { align: 'right' }, aa = d.mode === 'aa';
  c.lineWidth = 1.4; c.beginPath(); c.moveTo(841, 293.4); c.bezierCurveTo(834, 299, 820.5, 309, 820.5, 298.6); c.bezierCurveTo(820.5, 288, 834, 298, 841, 303.6); c.stroke();
  N(d.aoa, 876.8, 298.6, R); N('M', 829.3, 317.6); N(d.mach, 877, 317.6, R); N('G', 829.6, 336.4); N(d.g, 877.2, 336.4, R); if (!aa) { N('S', 829.6, 355.6); N(d.gs, 877.4, 355.6, R); }
  N(d.bull, 881, 374.4, R); N('MAX G', 790.6, 411.8, { align: 'left', p: 10.4 }); N(d.maxG, 877, 411.8, R);
}
function flying(c, d) {
  if (d.ag) return agHud(c, d, { B: (s, X, Y, o = {}) => words(c, s, X, Y, { ...TALL, ...o }), N: small(c), line, ring, ladder, marker, block });
  const { x, y, deg } = FLY, R = { align: 'right' }, N = (s, X, Y, o = {}) => words(c, s, X, Y, { ...SMALL, ...o }), B = (s, X, Y, o = {}) => words(c, s, X, Y, { ...TALL, ...o }), aa = d.mode === 'aa';
  /* heading: the figure alone for the weapons, a tape on the way. Then speed, and both heights */
  const three = String(Math.round(d.hdg) % 360).padStart(3, '0');
  if (aa) B(three, x, 66);
  else {
    c.lineWidth = 1.35;
    for (let h = Math.ceil((d.hdg - 12.4) / 5) * 5; h <= d.hdg + 12.4; h += 5) { const X = x + (h - d.hdg) * 6.4, ten = h % 10 === 0; line(c, [X, ten ? 67.5 : 70], [X, ten ? 80 : 76.5]); if (ten) N(String((Math.round(h / 10) + 36) % 36).padStart(2, '0'), X, 59); }
    line(c, [x - 6, 92.5], [x, 81.5], [x + 6, 92.5]);
  }
  if (d.msg) N('MSG', 844, 279.5); B(d.ias, 876.4, 114, R); const k = Math.floor(d.baro / 1000), big = { w: 10.6, h: 15.8, p: 12.6 }; if (k) { B(k, 1060.5, 114, { ...big, ...R }); words(c, String(d.baro % 1000).padStart(3, '0'), 1087.2, 114, { ...SMALL, w: 6.5, p: 8, ...R }); } else B(d.baro, 1086, 114, R);
  N(d.low < 5000 ? 'R' : 'D', d.low < 10000 ? 1037 : 1031, 133.7); N(d.low, 1087, 133.7, R);
  /* where you are going: under the nose, as you sit, and on the line of the horizon when you fly level, however you bank. The ladder turns about it: rungs that slope to the horizon, whole above it and broken under it */
  const way = y + (d.pitch - d.vv) / Math.max(.3, Math.cos(d.bank * RAD)) * deg;
  ladder(c, d, way);
  const Y = Math.max(50, Math.min(478, way)); c.lineWidth = 1.5; if (d.turn) line(c, [x + 4, Y - 7], [x + 4, Y - 16.5]); marker(c, x, Y);
  /* the block at the left, and what stands at the right */
  block(c, d); N(three, 1072.6, 430);
  if (!aa) { N(d.fpm + ' FPM', 1118, 317.6, R); N(d.wpt + ' WYPT W ' + (d.wno || 1), 1149.5, 336.4, { ...R, p: 9.3 }); N(d.clock, 1131.6, 374.4, R); return; }
  if (d.wpn === 'gun') { N(d.left + ' GUN', 1119, 298.6, R); gunCross(c); if (d.pipper) pipperMark(c, { ...d.pipper, short: d.short, tail: d.tail }); return; }
  N(d.left + ' 9M U', 1119.6, 298.6, R); if (d.sees && !d.lock && d.wpn === 'seam') seamRing(c); if (d.sees) seekerMark(c, { ...d.sees, lock: d.lock });
}
const GLOW = 'rgba(82,240,140,.86)', BRIGHT = 'rgba(120,255,168,.98)';      // over fields and sand it has to be turned up
function onGlass(c, d, view) {
  const g = CAM[view], k = g.deg / FLY.deg;
  c.save(); path(c, EDGE[view]); c.clip(); c.translate(g.x, g.y); c.scale(k, k); c.translate(-FLY.x, -FLY.y); c.strokeStyle = c.fillStyle = d.ag ? BRIGHT : GLOW; c.shadowColor = d.ag ? 'rgba(0,26,14,.9)' : 'rgba(0,40,26,.4)'; c.shadowBlur = d.ag ? 3.2 : 1.6; flying(c, d); (d.radars || []).forEach(r => lollipop(c, r)); c.restore();
}
export const hud = g => record(g, 'HUD', g.view === 'fight' ? EDGE.fight : HUD.glass, {
  near: g.view === 'fight' ? NEAR_HUD : 0,
  data: own.hudPicture, smooth: { pitch: 6, bank: 6, vv: 5, hdg: 8 },
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    if (!d.on) return;
    const over = g.view === 'fight';
    if (d.mode !== 'vstol' && (over || d.air)) return onGlass(c, d, g.view);
    c.save(); path(c, over ? EDGE.fight : HUD.glass); c.clip(); if (over) { const k = FLY.deg / HUD.deg; c.translate(FLY.x, FLY.y); c.scale(k, k); c.translate(-HUD.x, -HUD.nose); } else if (d.air) d = { ...d, nose: CAM.hud.y };
    c.strokeStyle = c.fillStyle = HUDGREEN; c.lineWidth = 1.8; c.shadowColor = 'rgba(0,34,12,.6)'; c.shadowBlur = 3;            // or the trees behind it swallow the figures
    symbols(c, d); c.restore();
  },
  read: own.hudSays,
}, 0);
/* what can be seen of it over the glareshield in the two photos of the panel: a line or two at the foot of the glass */
export const STRIP = {
  front: { ink: 'rgba(112,232,186,.88)', o: { w: 10.6, h: 16.2, thick: 1.6 }, clip: [[950, 96], [1330, 96], [1330, 147], [950, 147]], rows: d => d.mode === 'aa' ? [] : d.ag ? [[d.ag.tgt.split(' ')[0], 1178, 141.6, 14], [d.ag.tgt.split(' ').slice(1).join(' '), 1290, 141.6, 14]] : [[d.fpm + '', 1166, 115.6, 13.2], ['FPM', 1219, 115.6, 14.2], ...(d.air ? [[d.wpt, 1178, 141.6, 14], ['WYPT', 1244, 141.6, 14.2], ['W', 1267.5, 141.6, 14], ['1', 1290, 141.6, 13]] : d.wp ? [['0.0', 1170, 141.6, 14], ['WYPT', 1235.5, 141.6, 14.2], ['1', 1260, 141.6, 13]] : [])] },
  frontR: { ink: 'rgba(90,206,160,.86)', o: { w: 14.6, h: 21.6, thick: 2.1 }, clip: [[440, 0], [770, 0], [770, 53.6], [600, 55.4], [440, 56]], rows: d => d.mode === 'vstol' ? [['S', 498.5, 25, 17], [String(d.gs), 606.5, 25, 16.8]] : [['M', 498.5, 25, 17], [d.mach, 606.5, 25, 16.8], ['G', 499, 61, 17], [d.g, 606.5, 61, 16.8]] },
};
export const hudStrip = g => { const s = STRIP[g.view]; return record(g, 'HUD', s.clip, {
  data: S => { const d = own.hudPicture(S); return { t: d.on ? s.rows(d) : [], away: own.fights(S) ? 1 : 0 }; },
  draw(c, d, A) { if (g.face && !d.away) A.face(g.face); c.save(); path(c, s.clip); c.clip(); c.shadowColor = 'rgba(20,150,90,.7)'; c.shadowBlur = 2.4; d.t.forEach(([t, x, y, p]) => words(c, t, x, y, { ...s.o, p, ink: s.ink, align: 'right' })); c.restore(); },
  read: own.hudSays,
}, 0); };
