/* ============================================================
   AV-8B · THE GLASS
   What is drawn with light, or counted on little wheels, and shows in more than one photo:
   the up-front control and its option windows, the pages of the two big displays, the ENGINE
   panel, the HUD, the lights beside the UFC and at the right knee, flaps, gear, fuel,
   hydraulics and the armament windows. A photo gives the corners of a thing; it is drawn on a
   flat sheet of its own and laid into them. What each shows comes from the systems file, as
   plain values.

   The photos were taken in the air, or in a lamp test, with a good deal alight. What is burned in
   is painted over in the color of its dark window, lit or not, so nothing shows through. Only the
   HUD has a landscape behind it and needs a clean cut-out, `face`, laid down first. Every function
   takes one.

   Corners are top left, top right, bottom left, bottom right, in photo pixels, read off each photo
   at two to four times its size; where a photo shows only a part of a thing they lie outside it.
   `clip` is the part that can be seen, where something stands in front.
   ============================================================ */
import * as own from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
const LIT = ['#eafff0', 'rgba(40,190,80,'], RED = ['#ff2a12', 'rgba(200,20,6,'], AMBER = ['#ffc21e', 'rgba(230,80,0,'];        // letters, and the glow round them
const DOT = '#5fe8a8', DOTGLOW = 'rgba(0,150,70,.8)', WHEEL = '#dcdbd3', HUDGREEN = '#56e87a';
/* the big displays are yellow-green in the shade and a deeper green in the sun */
const INK = { front: '#3fd43a', frontR: '#b9e86c', instr: '#cdf582', sill: '#9ed257', hud: '#a4f04a', lfwd: '#86e08a' };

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
function lay(c, q, w, h, paint, n = 1) {
  const m = homography(q, w, h);
  if (n === 1) { c.save(); c.transform(...m.lie(w / 2, h / 2)); paint(c); c.restore(); return; }
  const o = w / 300;                                                       // pieces overlap, or a seam shows
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = w / n * i, y = h / n * j, X = x + w / n, Y = y + h / n, piece = [[x - (i && o), y - (j && o)], [X + (i < n - 1 && o), y - (j && o)], [X + (i < n - 1 && o), Y + (j < n - 1 && o)], [x - (i && o), Y + (j < n - 1 && o)]].map(p => m.at(...p));
    const [l, t] = [0, 1].map(k => Math.min(...piece.map(p => p[k]))), [r, b] = [0, 1].map(k => Math.max(...piece.map(p => p[k])));
    if (r < 0 || b < 0 || l > W || t > H) continue;
    c.save(); path(c, piece); c.clip(); c.transform(...m.lie((x + X) / 2, (y + Y) / 2)); paint(c); c.restore();
  }
}
const four = q => [q[0], q[1], q[3], q[2]];                                 // round the edge
const frame = (pts, by = 2) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X) - by)), y = Math.max(0, Math.floor(Math.min(...Y) - by));
  return { x, y, w: Math.min(W, Math.ceil(Math.max(...X) + by)) - x, h: Math.min(H, Math.ceil(Math.max(...Y) + by)) - y }; };
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
const spot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const record = (g, name, edge, rest, by) => ({ id: g.id, view: g.view, kind: 'inst', name: g.name || name, deco: g.deco, art: g.art, ...frame(edge, by), ...rest });
const rect = (x, y, X, Y) => [[x, y], [X, y], [x, Y], [X, Y]];
/* a box round a middle, half as wide and high, `t` degrees clockwise */
const tilted = (x, y, a, b, t = 0) => { const p = Math.cos(t * RAD), s = Math.sin(t * RAD); return [[-a, -b], [a, -b], [-a, b], [a, b]].map(([u, v]) => [x + u * p - v * s, y + u * s + v * p]); };

/* ---------------- letters made of strokes ----------------
   on a grid 4 wide and 6 high, two figures to a point: the big displays, the HUD, the words of the lights */
const STROKES = {
  A: '0602204246 0444', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110', 1: '2026', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '36300444', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '-': '1333', '\u2013': '0343', '+': '0343 2125', '/': '0640', '.': '2526', ',': '2516', ':': '2122 2425', '\u00b0': '1020211110', '*': '2125 0244 0442', "'": '2021', '%': '0640 0010110100 3545463635', '\u03b1': '4125150402112145', '|': '2026', '(': '30212536', ')': '10212516', '=': '0242 0444',
};
/* x, y is the middle of the word, or of its first or last letter; w and h of a letter and p from one to the next. Wider than `most`, and it is squeezed */
function words(c, s, x, y, { w = 5.8, h = 10, p = w * 1.42, ink, align = 'center', thick = h * .13, box, most } = {}) {
  s = String(s);
  if (most && p * (s.length - 1) + w > most) { const k = most / (p * (s.length - 1) + w); w *= k; p *= k; }
  const x0 = align === 'left' ? x : align === 'right' ? x - p * (s.length - 1) : x - p * (s.length - 1) / 2;
  if (ink) c.strokeStyle = ink;
  c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  [...s].forEach((ch, i) => { const X = x0 + i * p - w / 2, Y = y - h / 2; for (const run of (STROKES[ch] || '').split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6); });
  c.stroke();
  if (box) c.strokeRect(x0 - p * .8, y - h * .85, p * (s.length + .6), h * 1.7);
}
const down = (c, s, x, y, o = {}) => { const l = [...s], st = o.step || 12; l.forEach((t, i) => words(c, t, x, y + (i - (l.length - 1) / 2) * st, o)); if (o.frame) c.strokeRect(x - 8, y - l.length * st / 2 - 3, 16, l.length * st + 6); };

/* ---------------- letters made of dots ----------------
   the UFC and the ODU: sixteen bars to a letter, each a row of green dots. a A top, b c right, d D bottom, e f left, g G middle,
   i l the post, h j k m the slanting ones. Its B is a post with a 3, its 6 has no roof (pages 84, 92 and 107) */
const BAR = { a: [0, 0, .5, 0], A: [.5, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, .5, 1], D: [.5, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, .5, .5], G: [.5, .5, 1, .5], h: [0, 0, .5, .5], i: [.5, 0, .5, .5], j: [1, 0, .5, .5], k: [0, 1, .5, .5], l: [.5, .5, .5, 1], m: [1, 1, .5, .5] };
const DOTS = { A: 'aAbcefgG', B: 'aAbcdDilG', C: 'aAdDef', D: 'aAbcdDil', E: 'aAdDefg', F: 'aAefg', G: 'aAcdDefG', H: 'bcefgG', I: 'aAdDil', K: 'efgjm', L: 'dDef', M: 'bcefhj', N: 'bcefhm', O: 'aAbcdDef', P: 'aAbefgG', Q: 'aAbcdDefm', R: 'aAbefgGm', S: 'aAcdDfgG', T: 'aAil', U: 'bcdDef', V: 'efkj', W: 'bcefkm', X: 'hjkm', Y: 'hjl', Z: 'aAjkdD',
  0: 'aAbcdDef', 1: 'bc', 2: 'aAbdDegG', 3: 'aAbcdDG', 4: 'bcfgG', 5: 'aAcdDfgG', 6: 'cdDefgG', 7: 'aAbc', 8: 'aAbcdDefgG', 9: 'aAbcfgG', '/': 'jk', '*': 'gGhijklm', '-': 'gG' };
function dots(c, s, x, y, w, h, p) {                                        // x, y the top left of the first letter, p from one to the next
  c.shadowColor = DOTGLOW; c.shadowBlur = h * .14; c.fillStyle = DOT;
  const n = 4, r = h * .046, seen = new Set(), put = (X, Y) => { const k = Math.round(X * 4) + ',' + Math.round(Y * 4); if (!seen.has(k)) { seen.add(k); spot(c, X, Y, r); } };
  let at = x;
  for (const ch of s) {
    if (ch === ':') { for (const v of [0, .14, .28, .6, .74, .88]) put(at + w * .3, y + h * (v + .06)); at += p * .62; continue; }
    if (ch === '.') { for (const v of [0, .18, .36]) put(at + w * (.32 + v), y + h); at += p; continue; }
    if (ch === '\u00b0') { for (const [u, v] of [[0, 0], [.22, 0], [.44, 0], [0, .16], [.44, .16], [0, .32], [.22, .32], [.44, .32]]) put(at + w * u, y + h * v * .9); at += p * .72; continue; }
    if (ch === "'") { for (const v of [0, .13, .26]) put(at + w * .3, y + h * v); at += p * .6; continue; }
    for (const b of DOTS[ch] || '') { const [u, v, U, V] = BAR[b], m = u === U ? n : 2; for (let i = 0; i <= m; i++) put(at + w * (u + (U - u) * i / m), y + h * (v + (V - v) * i / m)); }
    at += p;
  }
  c.shadowBlur = 0;
}
const wide = (s, p, w) => [...s].reduce((n, ch) => n + (ch === ':' ? p * .62 : ch === '\u00b0' ? p * .72 : ch === "'" ? p * .6 : p), 0) - p + w;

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
  c.fillStyle = o.glass || 'rgb(19,20,24)'; c.fillRect(-p * .5, -h * .66, p * (n + (o.more || 0)), h * 1.32);
  [...s].forEach((t, i) => figure(c, t, i * p, 0, Math.min(p * .62, h * .58), h, o.ink || ink));
  c.restore();
}
const rowEdge = ([a, b, n, h]) => { const p = Math.hypot(b[0] - a[0], b[1] - a[1]) / (n - 1); return [a, b].flatMap(([x, y]) => [[x - p, y - h], [x + p, y + h]]); };

/* ============================================================
   THE UP-FRONT CONTROL      ufc, channels, odu({ id, view, name, deco, face, art })
   ============================================================ */
export const UFC = { front: rect(1133, 209, 1413, 257), frontR: [[192, 141], [536, 137], [196, 203], [538, 200]], hud: rect(762, 778, 1010, 822) };
export const CHANS = { front: [[[1025, 477], [1106, 477.5], [1025, 526.5], [1105.5, 527]], [[1425, 480], [1505.5, 480.5], [1424.5, 530.5], [1504, 531]]], frontR: [[[86, 471], [183, 469], [90, 533], [187, 530]], [[577, 462], [674, 459], [579, 519], [677, 516]]], hud: [rect(668, 1016, 743, 1058), rect(1026.5, 1012, 1100.5, 1053)], sill: [null, [[33, 320], [127, 300], [52, 392], [148, 366]]] };
const W4 = (x, y, w = 125, h = 28) => rect(x, y, x + w, y + h);
export const ODU = { front: [W4(736, 248.5), W4(735.5, 302.5), W4(736.5, 356.5), W4(570.5, 303.5, 121), W4(571, 356.5, 120)], hud: [null, W4(454.5, 766.5, 64, 25), W4(454.5, 815, 64, 25), W4(297.5, 766.5, 112, 25), W4(297.5, 815, 112, 25)] };
const dim = (c, w, h) => { c.fillStyle = 'rgb(16,17,17)'; c.fillRect(0, 0, w, h); const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(.3, 'rgba(0,0,0,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); };
export const ufc = g => record(g, 'UP-FRONT CONTROL', UFC[g.view], {
  data: own.ufcPicture,
  draw(c, d, A) { if (g.face) A.face(g.face); lay(c, UFC[g.view], 344, 62, k => { dim(k, 344, 62); const P = 25.5; if (d.l) dots(k, d.l, 16, 14, 18, 35, P); if (d.r) dots(k, d.r, 332 - wide(d.r, P, 18), 14, 18, 35, P); }); },
  read: own.ufcSays,
});
export const channels = g => { const q = CHANS[g.view]; return record(g, 'COMM CHANNELS', q.filter(Boolean).flat(), {
  data: S => ({ a: own.channel(S, 1), b: own.channel(S, 2) }),
  draw(c, d, A) { if (g.face) A.face(g.face); [d.a, d.b].forEach((t, i) => q[i] && lay(c, q[i], 97, 60, k => { if (g.view === 'sill') { k.fillStyle = 'rgb(6,6,6)'; k.fillRect(0, 0, 97, 60); } else dim(k, 97, 60); if (t) dots(k, t, 56, 14, 36, 33, 40); })); },
  read: own.channelsSay,
}); };
export const odu = g => { const q = ODU[g.view]; return record(g, 'OPTION DISPLAY', q.filter(Boolean).flat(), {
  data: S => ({ w: own.oduPicture(S) }),
  draw(c, d, A) { if (g.face) A.face(g.face); d.w.forEach((t, i) => q[i] && lay(c, q[i], q[i][1][0] - q[i][0][0] < 80 ? 64 / 112 * 125 : 125, 28, k => { dim(k, 125, 28); if (!t) return; const on = t[0] === ':'; k.save(); k.beginPath(); k.rect(0, 0, 125, 28); k.clip(); if (on) dots(k, ':', 3, 4, 20, 20.5, 26); dots(k, on ? t.slice(1) : t, 21, 4, 19, 20.5, 26); k.restore(); })); },
  read: own.oduSays,
}); };

/* ============================================================
   THE TWO BIG DISPLAYS      mpcd({ id, view, side:'l'|'r', name, deco, face, art })
   Pages are drawn 400 by 400. The words of the buttons stand at COL along the top and the foot, at ROW down the sides.
   ============================================================ */
export const MPCD = {
  l: { front: { q: [[541.5, 526], [882.5, 528], [552, 842], [886.5, 847]] }, frontR: { q: [[-274, 570], [134, 562], [-248, 957], [160, 948]], clip: [[0, 688], [78, 690], [82, 768], [147, 771], [160, 948], [0, 953]] },
    instr: { q: [[17.4, -85], [508.3, -85], [87, 362], [540, 359]], clip: [[0, 0], [398, 0], [398, 69], [519, 70], [540, 359], [87, 362], [31, 0]] }, hud: { q: [[268.5, 965], [546, 963], [272, 1227], [550, 1226]] }, lfwd: { q: [[1878, -373], [2308, -79], [1642.7, 89.5], [2121, 416]] } },
  r: { frontR: { q: [[870.5, 546], [1280.5, 536], [877, 931], [1284, 923]] }, front: { q: [[1478, 548], [1843, 552.5], [1471, 873], [1815, 876]], clip: [[1599, 545], [1845, 551], [1817, 878], [1469, 875], [1476, 722], [1517, 722], [1517, 734], [1582, 734]] },
    instr: { q: [[1336, -60], [1824.6, -60], [1315.6, 376], [1789, 378]], clip: [[1389, 0], [1822, 0], [1789, 378], [1315, 376], [1325, 179], [1389, 178]] }, hud: { q: [[1170, 968], [1458, 967], [1172, 1238], [1455, 1237]], clip: [[1192, 966], [1475, 966], [1473, 1080], [1192, 1080]] },
    sill: { q: [[85, 277], [596, 124], [251, 681], [681, 509]], clip: [[251, 225], [596, 123], [683, 513], [251, 685], [221, 607], [268, 600], [351, 566]] } },
};
const COL = [74, 138, 204, 270, 337], ROW = [82, 142, 204, 262, 322];
const top = (c, l, y = 13) => l.forEach((s, i) => s && words(c, s.replace('=', ''), COL[i], y, { box: s[0] === '=' }));
const side = (c, x, l) => l.forEach((s, i) => s && down(c, s.replace('=', ''), x, ROW[i], { frame: s[0] === '=', step: s.length > 4 ? 10.5 : 12, h: 8.6, w: 5.4 }));
const foot = (c, l) => top(c, l, 385);
/* A map that is nobody's: a coast, hills and a river, drawn round the jet with its heading up. The real one is a chart, and in DCS it scrolls */
const HILLS = [[-190, -150, 90, 60, 20], [-120, -190, 70, 42, -30], [-230, 40, 80, 50, 60], [170, 190, 95, 48, 25], [240, 90, 60, 80, 10], [60, 230, 90, 40, -15], [-60, 250, 60, 44, 40], [-250, -60, 50, 36, 0], [-60, -120, 40, 22, 35], [150, -60, 44, 24, -40], [90, 150, 36, 20, 10], [-200, 130, 46, 26, -20]];
const LAND = [[-60, 90, 90, 36, -.3, 'rgba(238,234,214,.7)'], [90, 30, 70, 30, .2, 'rgba(238,234,214,.7)'], [-150, -40, 60, 30, .6, 'rgba(166,178,108,.45)'], [60, -120, 80, 34, -.4, 'rgba(166,178,108,.45)'], [160, 130, 60, 44, .9, 'rgba(166,178,108,.4)'], [-120, 180, 66, 30, .1, 'rgba(166,178,108,.4)'], [10, 170, 50, 26, -.7, 'rgba(238,234,214,.6)']];
const ROADS = [[[-300, 60], [-150, 30], [-40, 40], [70, 5], [200, -40], [300, -30]], [[-60, 300], [-30, 150], [-40, 40], [-20, -60], [40, -170], [30, -300]], [[70, 5], [120, 110], [190, 180], [300, 230]], [[-150, 30], [-180, 150], [-280, 260]], [[-20, -60], [-130, -90], [-300, -80]]];
const TOWNS = [[-40, 40, 9], [70, 5, 13], [-150, 30, 7], [120, 110, 6], [-20, -60, 7], [40, -170, 8]];
function chart(c, hdg) {
  c.save(); c.translate(200, 204); c.rotate(-hdg * RAD);
  c.fillStyle = '#d9cf8e'; c.fillRect(-300, -300, 600, 600);
  for (const [x, y, a, b, t, ink] of LAND) { c.fillStyle = ink; c.beginPath(); c.ellipse(x, y, a, b, t, 0, 7); c.fill(); }
  c.fillStyle = '#bccad3'; c.beginPath(); c.moveTo(-300, -300); c.lineTo(300, -300); c.lineTo(300, -205); c.bezierCurveTo(190, -190, 160, -240, 90, -228); c.bezierCurveTo(10, -214, -40, -262, -130, -250); c.bezierCurveTo(-200, -240, -230, -200, -300, -215); c.closePath(); c.fill();
  for (const [x, y, a, b, t] of HILLS) for (const [k, ink] of [[1, 'rgba(203,160,92,.55)'], [.72, 'rgba(186,120,58,.5)'], [.42, 'rgba(150,86,42,.5)']]) { c.fillStyle = ink; c.beginPath(); c.ellipse(x, y, a * k, b * k, t * RAD, 0, 7); c.fill(); }
  c.strokeStyle = '#7fa9c9'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-300, 130); c.bezierCurveTo(-180, 90, -120, 100, -40, 66); c.bezierCurveTo(40, 30, 80, 60, 130, -20); c.bezierCurveTo(170, -90, 120, -150, 110, -232); c.stroke();
  c.strokeStyle = 'rgba(90,80,70,.8)'; c.lineWidth = 1.1; ROADS.forEach(r => line(c, ...r));
  c.strokeStyle = 'rgba(60,60,60,.35)'; c.lineWidth = .8; for (const v of [-200, 0, 200]) { line(c, [v, -300], [v, 300]); line(c, [-300, v], [300, v]); }
  c.fillStyle = 'rgba(96,92,88,.85)'; TOWNS.forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, r, r * .7, .4, 0, 7); c.fill(); });
  c.restore();
}
const ROSE = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
function rose(c, hdg, ink) {
  c.fillStyle = ink;
  for (let a = 0; a < 360; a += 10) { const t = (a - hdg) * RAD, x = 200 + Math.sin(t) * 142, y = 204 - Math.cos(t) * 142; if (a % 30) spot(c, x, y, 2.2); else { const s = ROSE[a / 30], big = a % 90 === 0; words(c, s, x, y, big ? { w: 11, h: 17, thick: 1.6 } : { w: 6.5, h: 11 }); } }
}
const PAGES = {
  menu(c) { top(c, ['BIT', '', 'VREST', '', '']); side(c, 12, ['HUD', 'STRS', 'DMT', 'EHSD', 'FLIR']); side(c, 388, ['ENG', 'CONF', 'TPOD', 'IFF', 'EW']); foot(c, ['COMM', 'SDAT', 'EMER', 'CAS', 'CARD']); },
  eng(c, d) {
    top(c, ['', '', '', '', 'JPT']); words(c, 'ENG ID(3)-408', 204, 33); side(c, 12, ['EMS', '', 'PMOV', '', '']); side(c, 388, ['', '', '', '', 'EW']); foot(c, ['FRZ', '', 'MENU', '', 'ACCEL']);
    words(c, 'LIFE 17100', 72, 78); [['SORTIE JPT', d.sortie + '\u00b0C'], ['MAX JPT', '812\u00b0C'], ['OT TIME', '16 SEC']].forEach(([a, b], i) => { words(c, a, 300, 66 + i * 14, { align: 'right' }); words(c, b, 324, 66 + i * 14, { align: 'left' }); });
    words(c, 'STAB POS', 176, 120, { align: 'left' }); words(c, d.stab, 300, 120, { align: 'right' }); words(c, 'HOV 1', 336, 148);
    [['IGV', d.igv, ''], ['COMP RPM', d.comp, '%'], ['FAN  RPM', d.fan, '%'], ['JPT', d.jpt, '\u00b0C'], ['COR COMP', d.comp, '%'], ['COR FAN', d.fan, '%'], ['FUEL WT', d.fuel, '']].forEach(([a, b, u], i) => { const y = 148 + i * 13.6; words(c, a, 176, y, { align: 'left' }); words(c, String(b), 292, y, { align: 'right' }); if (u) words(c, u, 300, y, { align: 'left' }); });
    words(c, 'ACCELERATION', 196, 262); [['RPM', '35-60%', '60-105%'], ['TIME', '2.9SEC', '2.3SEC']].forEach((r, i) => r.forEach((s, k) => words(c, s, [90, 160, 232][k], 276 + i * 13)));
  },
  ew(c, d, ink) {
    top(c, ['82L', '82H', 'LMAV', '', 'GUN']); foot(c, ['', '', 'MENU', '', '']); side(c, 388, ['OFST', 'PRI', 'LIM', 'BIT', '=ECM']);
    words(c, 'EXP', 42, 44, { w: 9.5, h: 15 }); words(c, d.exp, 42, 64, { w: 9.5, h: 15 }); words(c, 'RWR', 360, 35, { w: 9.5, h: 15 });
    [['CHF', 62], ['60', 76], ['S', 90], ['FLR', 128], ['120', 142], ['S', 156]].forEach(([s, y]) => words(c, s, 14, y)); down(c, 'PROG', 14, 272); if (d.ecm) { words(c, 'ASPJ', 22, 322); words(c, 'ALT', 24, 336); }
    if (!d.rwr) return words(c, 'OFF', 204, 204, { w: 9.5, h: 15 });
    c.strokeStyle = ink; c.lineWidth = 2.1; for (const r of [30, 102, 134, 171]) ring(c, 206, 204, r);
    for (let a = 0; a < 360; a += 30) { const s = Math.sin(a * RAD), k = -Math.cos(a * RAD); line(c, [206 + s * 171, 204 + k * 171], [206 + s * 150, 204 + k * 150]); }
    words(c, 'N', 196, 196, { w: 8, h: 14 });
  },
  ehsd(c, d, ink) {
    side(c, 12, d.map ? ['TCN', 'AWLS', 'MAPM', 'DATA', 'DESG'] : ['TCN', 'AWLS', '', 'DATA', '']); side(c, 388, d.map ? ['=WYPT', 'WO/S', '', '', 'EW'] : ['=WYPT', '', '', '', 'EW']); top(c, ['', '', '', '', 'ROUTE']); foot(c, d.map ? ['SCL', 'MKO', '', '', d.gps ? 'POS/GPS' : 'POS/INS'] : ['SCL', 'MKO', 'MENU', '', 'DGD/']);
    if (!d.map) return;
    words(c, d.time, 204, 385); rose(c, d.hdg, ink); c.lineWidth = 1.8; c.strokeStyle = ink; line(c, [200, 204], [200, 66]); line(c, [188, 204], [212, 204]); line(c, [194, 216], [206, 216]); line(c, [200, 204], [200, 216]);
    words(c, String(d.hdg).padStart(3, '0') + '\u00b0', 150, 200, { w: 9, h: 14.5 }); words(c, d.gs + 'KTS', 256, 200, { w: 9, h: 14.5 }); words(c, 'SCL', 52, 318); words(c, '25', 52, 332); words(c, 'INS', 44, 72, { w: 8, h: 12 });
  },
  data(c, d, ink) {
    side(c, 12, ['DTX', 'OLX', d.map ? 'MAPM' : '', '=DATA', '']); side(c, 388, ['NSEQ', '', 'BULL', '', 'EW']); foot(c, d.p === 'ac' ? ['SCL', 'WYPT', d.map ? '' : 'MENU', 'TCN', '=A/C'] : ['SCL', '=WYPT', d.map ? '' : 'MENU', 'TCN', 'A/C']); if (d.map) words(c, d.time, 204, 385);
    rose(c, d.hdg, ink); words(c, 'INS', 44, 72, { w: 8, h: 12 }); words(c, 'SCL', 46, 306); words(c, '25', 46, 319); c.strokeStyle = ink; c.lineWidth = 1.6; line(c, [190, 204], [210, 204]); line(c, [200, 194], [200, 214]);
  },
  ac(c, d, ink) {
    PAGES.data(c, d, ink); words(c, d.lat, 30, 18, { align: 'left', w: 6.4 }); words(c, d.lon, 30, 32, { align: 'left', w: 6.4 }); words(c, 'WGS-84', 30, 46, { align: 'left', w: 6.4 }); words(c, `MAGVAR E ${d.mv}\u00b0 EST`, 304, 32, { w: 6.4 });
    words(c, 'W DIR 180\u00b0', 30, 334, { align: 'left' }); words(c, 'W SPD 0 KTS EST', 30, 347, { align: 'left' });
  },
  vrest(c, d, ink) {
    const sto = d.p === 'sto', hov = d.p === 'vl' || d.p === 'vto'; top(c, [hov ? '=VL' : 'VL', hov ? '=VTO' : 'VTO', sto ? '=STO' : 'STO', '', '']); side(c, 12, ['', 'TEMC', '', '', '']); side(c, 388, ['CRUS', '', '', 'BNGO', '']); words(c, sto ? '1' : '0', 388, 162, { w: 8, h: 14 }); c.strokeStyle = ink; c.lineWidth = 1.5; line(c, [388, 146], [388, 126]); line(c, [385, 131], [388, 125], [391, 131]); line(c, [388, 178], [388, 198]); line(c, [385, 193], [388, 199], [391, 193]);
    foot(c, ['', '', 'MENU', '', sto ? d.abort ? '=ABRT' : 'ABRT' : '']);
    const o = { w: 6.4, h: 11 }, put = (k, a, b, y, star) => { if (star) words(c, '*', 132, y, o); words(c, k, 144, y, { ...o, align: 'left' }); if (a !== undefined) words(c, String(a), 236, y, { ...o, align: 'right' }); if (b !== undefined) words(c, String(b), 300, y, { ...o, align: 'right' }); };
    if (sto || hov) { words(c, 'WET', 224, 92, o); words(c, 'DRY', 290, 92, o); }
    if (hov) put('F+W', d.wet, d.dry, 110);
    if (sto) [['NRAS', 106, 116], ['NOZ', 60, 60], ['GROL', ...d.grol], ['DT50', ...d.dt50], ['ASPD', ...(d.abort ? [145, 145] : ['***', '***'])], ['SDST', ...(d.abort ? [5929, 5929] : ['***', '***'])]].forEach(([k, a, b], i) => put(k, a, b, 110 + i * 19));
    [['OATC', sto ? 25 : 19], ['ALTM', d.altm], ['FELV', d.felv, d.star], ['GWT', d.gwt]].forEach(([k, a, s], i) => put(k, a, undefined, 224 + i * 19, s));
    if (sto) { words(c, 'RUNW', 144, 300, { ...o, align: 'left' }); words(c, d.runw, 190, 300, { ...o, align: 'left' }); words(c, 'GWIND', 144, 319, { ...o, align: 'left' }); words(c, d.wind, 196, 319, { ...o, align: 'left' }); }
  },
};
PAGES.vl = PAGES.vto = PAGES.sto = PAGES.vrest;
function page(c, d, ink) {
  const dark = !d.p; c.fillStyle = dark ? 'rgb(12,13,14)' : 'rgb(5,8,14)'; c.fillRect(-20, -20, 480, 440);
  if (!dark && !d.map) { const s = c.createLinearGradient(0, 0, 400, 0); s.addColorStop(0, 'rgba(24,30,78,.5)'); s.addColorStop(.18, 'rgba(10,14,40,0)'); s.addColorStop(.82, 'rgba(10,14,40,0)'); s.addColorStop(1, 'rgba(24,30,78,.5)'); c.fillStyle = s; c.fillRect(0, 0, 400, 400); }
  if (dark) return;
  c.save(); c.beginPath(); c.rect(0, 0, 400, 400); c.clip();
  if (d.map) chart(c, d.hdg);
  const pen = d.map ? '#1d8a1c' : ink;                                      // over the chart the green is a darker one (page 92)
  c.strokeStyle = c.fillStyle = pen; PAGES[d.p](c, d, pen);
  if (d.qual) { c.strokeStyle = pen; if (d.lat) { words(c, d.lat, 150, 150, { align: 'left', w: 7.4, h: 12 }); words(c, d.lon, 150, 164, { align: 'left', w: 7.4, h: 12 }); } words(c, 'QUAL:  ' + d.qual, 138, 248, { align: 'left', w: 7.4, h: 12.5 }); words(c, 'TIME:  ' + d.qt, 138, 264, { align: 'left', w: 7.4, h: 12.5 }); }
  c.restore();
}
/* colors that lie half transparent on one another are painted on a sheet of their own first, or the pieces show seams */
let pad;
function layPage(c, q, d, ink) {
  if (d.map) { pad ||= typeof document === 'undefined' ? null : document.createElement('canvas'); const p = pad?.getContext?.('2d');
    if (p) { const k = Math.max(1, Math.min(4, Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 400 * c.getTransform().a)); pad.width = pad.height = Math.ceil(400 * k); p.setTransform(k, 0, 0, k, 0, 0); page(p, d, ink); return lay(c, q, 400, 400, n => n.drawImage(pad, 0, 0, 400, 400), 4); } }
  lay(c, q, 400, 400, k => page(k, d, ink), 4);
}
const grow = (q, by = 1.6) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y], i) => [q[i][0] + x * by, q[i][1] + y * by]);
export const mpcd = g => { const s = MPCD[g.side][g.view]; return record(g, g.side === 'l' ? 'LEFT MPCD' : 'RIGHT MPCD', s.clip || s.q, {
  data: S => own.mpcdPicture(S, g.side),
  draw(c, d, A) { if (g.face) A.face(g.face); c.save(); path(c, s.clip || four(grow(s.q))); c.clip(); c.fillStyle = d.p ? 'rgb(5,8,14)' : 'rgb(12,13,14)'; c.fillRect(0, 0, W, H); layPage(c, s.q, d, INK[g.view]); c.restore(); },
  read: S => own.mpcdSays(S, g.side),
}, 0); };

/* ============================================================
   THE ENGINE PANEL      engPanel({ id, view, name, deco, face, art })
   The sheet is the photo frontR itself, from 930, 180: figures and needle where they are there.
   ============================================================ */
export const ENG = { frontR: { q: rect(930, 180, 1275, 385) }, front: { q: [[1574.7, 248.7], [1881, 243.3], [1564.9, 412.5], [1864.5, 435]], clip: [[1609, 200], [1890, 200], [1890, 440], [1601, 440]], glass: 'rgb(24,32,70)', dial: 'rgb(33,51,87)' }, hud: { q: [[1219.7, 706.2], [1474.6, 706.6], [1210.9, 852], [1484.1, 860.9]], dial: 'rgb(12,13,15)', clip: [[1246, 768], [1345, 757], [1500, 757], [1500, 860], [1246, 860]] } };
const NOZSCALE = [[0, 0], [20, 23], [40, 45], [60, 65], [80, 87], [100, 108], [120, 129]];
const nozAngle = v => { for (let i = 1; i < NOZSCALE.length; i++) { const [a, x] = NOZSCALE[i - 1], [b, y] = NOZSCALE[i]; if (v <= b) return x + (y - x) * (v - a) / (b - a); } return 129; };
export const engPanel = g => { const s = ENG[g.view], edge = [[950, 200], [1240, 200], [950, 366], [1240, 366]].map(([x, y]) => homography(s.q, 345, 205).at(x - 930, y - 180)); return record(g, 'ENGINE PANEL', edge, {
  data: own.engPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    c.save(); if (s.clip) { path(c, s.clip); c.clip(); }
    lay(c, s.q, 345, 205, k => {
      k.translate(-930, -180); const glass = s.glass || 'rgb(19,20,27)', row = (a, b, n, h, t) => wheels(k, [a, b, n, h, { glass }], d.on ? t : '');
      row([966.5, 223], [1005.5, 223], 3, 20, d.duct); row([1060.5, 221.5], [1118, 221], 4, 20, d.rpm); row([966.5, 285], [1006, 284], 3, 20, d.ff); row([1081, 282.5], [1119, 282], 3, 20, d.jpt); row([968, 348], [1007, 347.5], 3, 19, ' ' + d.stab); row([1081.5, 346], [1101, 345.5], 2, 20, (d.h2o || '').slice(0, 2));
      if (d.on) { k.fillStyle = WHEEL; const y = 348, v = d.dn ? 1 : -1; k.beginPath(); k.moveTo(968, y + 9 * v); k.lineTo(964, y + 2 * v); k.lineTo(966.5, y + 2 * v); k.lineTo(966.5, y - 8 * v); k.lineTo(969.5, y - 8 * v); k.lineTo(969.5, y + 2 * v); k.lineTo(972, y + 2 * v); k.closePath(); k.fill(); }
      if (d.flow) { k.shadowColor = 'rgba(30,220,60,.9)'; k.shadowBlur = 6; words(k, 'W', 1046, 347, { w: 12, h: 13, ink: '#6bff7a', thick: 2.4 }); k.shadowBlur = 0; }
      k.fillStyle = s.dial || 'rgb(26,27,30)'; k.beginPath(); k.roundRect(1204, 264.6, 30.6, 10.4, 2); k.fill();                  // the old needle goes
      k.save(); k.translate(1199, 270); k.rotate(nozAngle(d.noz) * RAD); k.fillStyle = '#efeee4'; k.beginPath(); k.moveTo(8, -3.4); k.lineTo(29, -3.4); k.lineTo(35, 0); k.lineTo(29, 3.4); k.lineTo(8, 3.4); k.closePath(); k.fill(); k.fillStyle = 'rgb(20,21,28)'; spot(k, 0, 0, 8); k.restore();
    });
    c.restore();
  },
  read: own.engSays,
}); };

/* ============================================================
   LIGHTS WITH WORDS      warnLts, cautLts, cautPanel, modeLts, smallLt({ id, view, name, deco, face, art })
   Black windows in a row. Lit, the letters shine and there is a little green about them; the masters are red, and red over amber.
   ============================================================ */
function lamp(c, q, w, h, text, on, { ink = LIT, glass = 'rgb(9,9,9)', most = w * .8, size = h * .44, two, stack } = {}) {
  lay(c, q, w, h, k => {
    k.fillStyle = glass; k.fillRect(0, 0, w, h);
    if (!on || !text) return;
    k.shadowColor = ink[1] + '1)'; k.shadowBlur = size * .5; k.strokeStyle = ink[0];
    const o = { w: size * .62, h: size, thick: size * (two ? .13 : .19), most };
    if (stack) { words(k, stack[0], w * .22, h * .5, o); [...stack[1]].forEach((t, i) => words(k, t, w * .66, h * (.2 + i * .2), o)); }
    else if (two) { words(k, two[0], w / 2, h * .3, { ...o, ink: ink[0] }); words(k, two[1], w / 2, h * .7, { ...o, ink: (two[2] || ink)[0] }); }
    else if (text === 'H2O' || text.startsWith('H2O ')) { const rest = text.slice(3).trim(), x = w / 2 - (rest ? size * 1.75 : 0); words(k, 'H', x - size * .8, h / 2, o); words(k, '2', x, h * .68, { ...o, w: o.w * .8, h: size * .62 }); words(k, 'O', x + size * .8, h / 2, o); if (rest) words(k, rest, x + size * 2.75, h / 2, { ...o, most: w * .36 }); }
    else words(k, text, w / 2, h / 2, o);
  });
}
const rowsOf = (n, a, b) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return a.map((p, k) => [p[0] + (b[k][0] - p[0]) * t, p[1] + (b[k][1] - p[1]) * t]); });      // n windows between the first and the last
export const WARNS = {
  front: { master: [[1576, 183], [1681, 188], [1570, 264], [1672, 267]], rows: rowsOf(11, [[1553, 285], [1604, 286], [1552, 314], [1602, 315]], [[1525, 702], [1583, 703], [1523, 729], [1582, 730]]) },
  frontR: { master: [[722, 103], [841, 101], [726, 200], [845, 198]], rows: rowsOf(11, [[726, 220], [789, 219], [727, 256], [790, 255]], [[741, 721], [800, 720], [742, 754], [801, 752]]) },
  hud: { master: rect(1144.5, 757, 1242, 827), rows: rowsOf(11, rect(1136, 836, 1186, 857), rect(1137, 1093, 1188, 1113)).slice(0, 10) },
  instr: { rows: [null, null, null, null, null, null, null, null, [[1303, 14], [1381, 13], [1302, 51], [1380, 50]], [[1302, 77], [1381, 76], [1301, 111], [1380, 110]], [[1300, 133], [1380, 132], [1299, 170], [1380, 169]]] },
  sill: { rows: rowsOf(11, tilted(141, 77, 40, 17, -14), tilted(304, 571, 38, 16, -15)) },
};
export const CAUTS = {
  front: { master: rect(873, 197, 974, 263), fuel: [rect(902, 324, 933.5, 392), rect(946.5, 324, 978, 392)], rows: rowsOf(6, rect(901.5, 406.5, 957.5, 434), rect(901.5, 614, 957.5, 641)) },
  hud: { master: rect(523, 772, 623, 829), fuel: [rect(556, 876, 587, 933), rect(599.5, 876, 631, 933)], rows: rowsOf(4, rect(557, 949, 613, 973), rect(557, 1058, 613, 1082)) },
  instr: { rows: [null, null, null, null, null, [[406, 14], [493, 14], [408, 55], [493, 55]]] },
};
const bits = (S, l) => l.map(([k]) => k && S.caution[k] ? 1 : 0).join('');
export const warnLts = g => { const s = WARNS[g.view]; return record(g, 'WARNING LIGHTS', [...(s.master || []), ...s.rows.filter(Boolean).flat()], {
  data: S => ({ on: bits(S, own.WARN), m: S.caution.masterWarning ? 1 : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (s.master && d.m) lamp(c, s.master, 100, 80, 'M', d.m, { ink: RED, two: ['MASTER', 'WARNING'], size: 24, most: 80, glass: 'rgb(24,20,19)' }); s.rows.forEach((q, i) => q && d.on[i] === '1' && lamp(c, q, 60, 32, own.WARN[i][1], 1, { size: 13 })); },
  read: own.warnSays,
}); };
export const cautLts = g => { const s = CAUTS[g.view]; return record(g, 'CAUTION LIGHTS', [...(s.master || []), ...(s.fuel || []).flat(), ...s.rows.filter(Boolean).flat()], {
  data: S => ({ on: bits(S, own.CAUT), m: S.caution.masterCaution ? 1 : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (s.master && d.m) lamp(c, s.master, 100, 66, 'M', d.m, { ink: ['#ff5a14', AMBER[1]], two: ['MASTER', 'CAUTION', AMBER], size: 20, most: 80, glass: 'rgb(24,20,19)' }); (s.fuel || []).forEach((q, i) => d.on[i] === '1' && lamp(c, q, 32, 68, 'F', 1, { stack: ['LR'[i], 'FUEL'], size: 12 })); s.rows.forEach((q, i) => q && d.on[i + 2] === '1' && lamp(c, q, 60, 30, own.CAUT[i + 2][1], 1, { size: 13 })); },
  read: own.cautSays,
}); };
/* four columns of fifteen, a cell 100 by 44, the third column beginning at the fifth row and the fourth at the tenth */
export const PANELS = { caut: { q: [[271.7, 217.8], [727.2, 171.2], [346.5, 887], [771.9, 836]] }, elec: { q: [[313.1, -232.6], [747.6, -300.4], [395.6, 388.4], [788.4, 336]] }, sill: { q: [[971.9, 862.3], [1215.6, 791.8], [1002, 1246.2], [1292.3, 1229.4]] } };
const FROM = [0, 0, 4, 9];
export const cautPanel = g => { const s = PANELS[g.view], m = homography(s.q, 400, 660), cell = (u, v) => [[u * 100 + 10, v * 44 + 7], [u * 100 + 90, v * 44 + 7], [u * 100 + 10, v * 44 + 37], [u * 100 + 90, v * 44 + 37]].map(p => m.at(...p));
  const cells = own.PANEL.flatMap((col, u) => col.map(([k, w], i) => ({ k, w, q: cell(u, FROM[u] + i) }))).map((x, i) => ({ ...x, i })).filter(x => x.q[2][1] > 0 && x.q[0][1] < H && x.q[0][0] < W);
  return record(g, 'CAUTION PANEL', cells.flatMap(x => x.q), {
    data: S => ({ on: bits(S, own.PANEL.flat()) }),
    draw(c, d, A) { if (g.face) A.face(g.face); cells.forEach(x => { const on = d.on[x.i] === '1'; if (on || g.view === 'caut' && x.w && !g.face) lamp(c, x.q, 80, 30, x.w, on, { size: 13.5, glass: 'rgb(13,14,13)', most: 70 }); }); },      // elsewhere they are dark in the photo already
    read: own.panelSays,
  }); };
export const MODES = { front: [rect(420.5, 528, 461, 551), rect(377, 630.5, 419, 653.5), rect(427, 630.5, 473.5, 653.5)], hud: [rect(151, 973, 191, 997), null, null] };
export const modeLts = g => { const q = MODES[g.view]; return record(g, 'MASTER MODE LIGHTS', q.filter(Boolean).flat(), {
  data: S => ({ m: S.power ? { nav: 1, vstol: 2 }[S.mode] || 0 : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (g.view === 'hud') return; q.forEach((b, i) => b && lamp(c, b, 44, 23, ['A/G', 'NAV', 'VSTOL'][i], i && d.m === i, { size: 9, most: 32, glass: 'rgb(104,78,44)' })); },
  read: own.modeSays,
}); };
/* STO, under CMBT: the flaps are at STOL */
export const smallLt = g => { const q = [[1165.5, 374], [1184.5, 377.5], [1161.7, 396.3], [1179.3, 401]]; return record(g, 'STO LIGHT', q, {
  data: S => ({ on: S.caution.stoLt ? 1 : 0 }),
  draw(c, d, A) { if (g.face) A.face(g.face); if (d.on) lay(c, q, 20, 25, k => { k.shadowColor = LIT[1] + '1)'; k.shadowBlur = 3; k.strokeStyle = '#9dffb0'; ['S', 'T', 'O'].forEach((t, i) => words(k, t, 10, 5 + i * 7.5, { w: 4.6, h: 5.6, thick: 1 })); }); },
  read: S => S.caution.stoLt ? 'STO' : 'dark',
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
export const FLAPS = { lfwd: [[1000, 473], [1038, 488], [992.5, 497], [1031.5, 510]] };
export const flapWin = g => { const q = FLAPS[g.view]; return record(g, 'FLAPS WINDOW', q, {
  data: S => ({ t: own.flapPicture(S) }),
  draw(c, d, A) { if (g.face) A.face(g.face); lay(c, q, 41, 24, k => { k.fillStyle = 'rgb(24,24,16)'; k.fillRect(0, 0, 41, 24); [...d.t].forEach((t, i) => figure(k, t, 11 + i * 18.5, 12, 11, 18.5, '#f2f1ea')); }); },
  read: own.flapSays,
}); };

/* ============================================================
   COUNTERS      fuelPanel, hydPanel, armPanel, radioWin
   Rows of figures: the middle of the first and of the last, how many, how high.
   ============================================================ */
export const FUEL = { instr: { tot: [[1542, 538.3], [1630, 538.3], 5, 20], l: [[1443.7, 579.3], [1509.7, 579.3], 4, 19.5], r: [[1620.3, 578], [1686.7, 578], 4, 19.5], bingo: [[1531, 616.3], [1581, 616], 4, 14.5] }, front: { tot: [[1643.8, 1002.5], [1712, 1002.5], 5, 14.5], l: [[1568.8, 1034], [1620, 1034], 4, 15], r: [[1707.3, 1035.5], [1759.2, 1035.5], 4, 15], bingo: [[1636.2, 1065.5], [1676.5, 1065.5], 4, 12] },
  frontR: { tot: [[1105.5, 1070.5], [1185, 1070.5], 5, 18] }, sill: { tot: [[532, 729], [613, 688], 5, 18], l: [[455.5, 813], [517, 779], 4, 18], r: [[619, 727], [675.5, 697], 4, 18], bingo: [[549.5, 801.5], [600.5, 777], 4, 15], ink: '#a7a69f' } };
const counters = (table, name, pic, say) => g => { const s = table[g.view], keys = Object.keys(s).filter(k => Array.isArray(s[k])); return record(g, name, keys.flatMap(k => rowEdge(s[k])), {
  data: pic, draw(c, d, A) { if (g.face) A.face(g.face); keys.forEach(k => wheels(c, s[k], d[k], s.ink || WHEEL)); }, read: say,
}); };
export const fuelPanel = counters(FUEL, 'FUEL QUANTITY', own.fuelPicture, own.fuelSaysAll);
export const HYD = { caut: { brake: [[148, 182], [214, 172], 3, 33, { lean: .1, more: .2 }], a: [[60.8, 314], [126, 303], 3, 33, { lean: .1 }], b: [[174, 299], [240.8, 287.5], 3, 33, { lean: .1 }], ink: '#c4c4be' }, instr: { brake: [[1828, 822.3], [1869.7, 833], 3, 20], a: [[1748.7, 869], [1787.7, 880], 3, 20], b: [[1815.3, 889], [1856.3, 900.7], 3, 20] }, sill: { brake: [[883.5, 837], [920, 827], 3, 16], a: [[836, 910.8], [870.8, 901], 3, 16], b: [[898, 895.4], [933.5, 885.8], 3, 16], ink: '#8f8e89' } };
export const hydPanel = counters(HYD, 'HYDRAULIC PRESSURE', own.hydPicture, own.hydSays);
/* the armament windows: a box each, with the places of its figures as parts of its width; and the seven little windows over the stations */
export const ARMS = {
  instr: { box: [rect(39.5, 495, 72.8, 524), rect(112.8, 494, 168, 524), rect(211.7, 495, 270, 524), rect(325.6, 496, 346, 522), rect(400, 495, 496, 524)], sel: [230.6, 286.7, 341.7, 393.9, 448.9, 501.7, 555.6].map(x => tilted(x, 637, 12.5, 11.5)) },
  front: { box: [rect(488, 950, 516.5, 971.5), rect(544, 950, 589.5, 973), rect(618, 951.5, 665.5, 973), rect(705.5, 952.5, 724, 973), rect(762, 952.5, 838, 975.5)], sel: [624, 668, 709, 749.5, 791, 833.5, 875.5].map(x => tilted(x, 1065, 11, 9.5)) },
  lfwd: { box: [[[1482, 187], [1519, 210], [1466, 218], [1500.6, 237]], [[1553.8, 229], [1610, 271], [1533.8, 265], [1591, 305.6]], [[1644.4, 302.5], [1705.6, 343], [1630, 338], [1686.9, 377.5]], [[1760, 385], [1785, 401], [1740, 418], [1765, 433.8]], [[1835, 441], [1945, 516], [1816, 474], [1925, 552]]], sel: [[1557, 457.5], [1611, 499], [1665, 541], [1713, 582.5], [1768, 624.4], [1823.8, 670], [1880.6, 713.8]].map(([x, y]) => tilted(x, y, 15.5, 14, 35)) },
};
const PLACES = { 2: [[.18, .77]], 3: [[.5]], 4: [[.11, .5, .86]] };
export const armPanel = g => { const s = ARMS[g.view]; return record(g, 'ARMAMENT PANEL', [...s.box.flat(), ...s.sel.flat()].filter(([x]) => x < W), {
  data: own.armPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); const G = 'rgb(20,20,20)', wh = q => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1]) * 28;
    s.box.forEach((q, i) => { const w = wh(q), t = [d.mode, d.fuz, d.qty, d.mult, d.intv][i]; lay(c, q, w, 28, k => { k.fillStyle = G; k.fillRect(0, 0, w, 28); if (!t) return; if (i === 0) { k.fillStyle = '#ecebe4'; k.fillRect(w * .3, 11, w * .4, 2.6); } else if (i === 1 && t !== 'SAFE') { k.fillStyle = '#ecebe4'; for (const x of [.2, .58]) k.fillRect(w * x, 11, w * .22, 2.6); } else if (i === 1) { const o = { w: 6.4, h: 16, thick: 2, p: 9.4, ink: '#ecebe4' }; words(k, 'SA', w * .27, 14, o); words(k, 'FE', w * .75, 14, o); } else [...t].forEach((n, m) => figure(k, n, w * PLACES[i][0][m], 14, 10, 18, '#ecebe4', 2)); }); });
    s.sel.forEach((q, i) => lay(c, q, 25, 23, k => { k.fillStyle = G; k.fillRect(-3, -3, 31, 29); if (d.sel.includes(i + 1)) { k.fillStyle = 'rgb(214,92,34)'; k.fillRect(0, 0, 25, 23); words(k, 'SEL', 12.5, 11.5, { w: 4.6, h: 9.5, thick: 1.3, ink: '#ffe0c4' }); } else if (d.mode) { k.fillStyle = '#d8d7d0'; k.fillRect(6, 9, 13, 2); } }));
  },
  read: own.armSays,
}); };
/* the pale window of the V/UHF set, and the one of the KY-58 under it. Without power there is nothing on them */
export const RADIO = [[[957.7, 763], [1189, 620.8], [1022, 826.5], [1252, 680.4]], [[1138, 1025], [1244, 956.5], [1204, 1093], [1310, 1025]]];
export const radioWin = g => record(g, 'V/UHF', RADIO.flat(), {
  data: own.radioPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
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
   under its edge. In the air nothing in the photo lines up any more, and for the missile everything hangs 70 pixels lower.
   ============================================================ */
export const HUD = { x: 877, nose: 41, deg: 32, top: 146, glass: [[738, 86], [1033, 86], [1204, 236], [1138, 636], [638, 636], [562, 236]] };
function symbols(c, d) {
  const { x, deg, top: T } = HUD, nose = HUD.nose + (d.mode === 'vstol' ? 0 : 60), lie = e => nose + (d.pitch - e) * deg, big = { w: 11, h: 17, thick: 2 }, N = (s, X, Y, o = {}) => words(c, s, X, Y, { ...big, ...o }), R = { align: 'right' }, L = { align: 'left' };
  /* speed, heading, height */
  N(d.ias, 738, T, { ...R, w: 12.5, h: 20 }); if (d.box) c.strokeRect(690, T - 14, 62, 28);
  const hi = Math.floor(d.alt / 1000); if (hi && d.alt >= 1000) { N(hi, 1040, T, { ...R, w: 13, h: 21 }); N(String(Math.round(d.alt % 1000)).padStart(3, '0'), 1058, T + 3, { ...L, w: 9.5, h: 14.5 }); } else N(d.alt, 1086, T, { ...R, w: 12.5, h: 20 });
  if (d.ra) N('R', 1010, T);
  if (d.mode === 'aa') N(String(Math.round(d.hdg) % 360).padStart(3, '0'), x, T - 20, { w: 12, h: 19 });
  else {
  c.save(); c.beginPath(); c.rect(774, T - 30, 206, 50); c.clip();
  for (let h = Math.floor((d.hdg - 25) / 5) * 5; h <= d.hdg + 25; h += 5) { const X = x + (h - d.hdg) * 5, ten = h % 10 === 0; line(c, [X, T - 6], [X, T + (ten ? 7 : 1)]); if (ten) N(String((Math.round(h / 10) + 36) % 36).padStart(2, '0'), X, T - 18, { w: 9, h: 14 }); }
  c.restore(); line(c, [x - 6, T + 20], [x, T + 12], [x + 6, T + 20]);
  }
  /* horizon, ladder and where you are going */
  c.save(); c.translate(x, lie(0)); c.rotate(-d.bank * RAD); c.translate(-x, -lie(0));
  for (let e = -20; e <= 30; e += 5) {
    const y = lie(e), t = e > 0 ? 7 : e < 0 ? -7 : 8; if (y < T + 24 || y > 640) continue;
    c.setLineDash(e < 0 ? [7, 6] : []); line(c, [x - 90, y], [x - 38, y]); line(c, [x + 38, y], [x + 90, y]); c.setLineDash([]);
    if (e) { line(c, [x - 92, y], [x - 92, y + t]); line(c, [x + 92, y], [x + 92, y + t]); N(Math.abs(e), x - 106, y + 4, { w: 8, h: 13 }); N(Math.abs(e), x + 106, y + 4, { w: 8, h: 13 }); } else { line(c, [x - 118, y], [x - 90, y]); line(c, [x + 90, y], [x + 118, y]); line(c, [x - 38, y], [x - 38, y + 9]); line(c, [x + 38, y], [x + 38, y + 9]); }
  }
  c.restore();
  const vy = Math.max(T + 26, Math.min(618, lie(d.vv))); ring(c, x, vy, 7); line(c, [x - 26, vy], [x - 7, vy]); line(c, [x + 7, vy], [x + 26, vy]); if (d.mode !== 'vstol') line(c, [x, vy - 7], [x, vy - 17]);
  /* the block at the left, and the one at the right */
  const row = (k, v, y, X = 655) => { if (k === '\u03b1') { c.beginPath(); c.moveTo(X + 11, y - 6); c.bezierCurveTo(X + 4, y + 2, X - 12, y + 12, X - 12, y); c.bezierCurveTo(X - 12, y - 12, X + 4, y - 2, X + 11, y + 6); c.lineTo(X + 4, y + 6); c.stroke(); } else N(k, X, y); N(v, 727, y, R); };
  row('\u03b1', d.aoa, 244);
  if (d.mode !== 'aa') { N(d.fpm + ' FPM', 1112, 190, R); if (d.wp) N('0.0 WYPT 1', 1134, 218, R); N(d.clock, 1136, 274, R); }      // for the missile they go (page 390)
  if (d.mode === 'vstol') {
    row('S', d.gs, 271);
    if (d.lim) {
      N(d.lim, 744, 314); const P = [[0, -21], [18, -10.5], [18, 10.5], [0, 21], [-18, 10.5], [-18, -10.5]].map(([a, b]) => [744 + a, 314 + b]);
      if (d.legs === 1) spot(c, 744, 293, 2.6); for (let i = 1; i < Math.min(7, d.legs); i++) line(c, P[i - 1], P[i % 6]); if (d.legs === 7 || d.legs === 8) line(c, P[5], P[0]); if (d.legs === 8) line(c, P[0], [744 + 14, 293 - 8]);
      if (d.w) N('W', 780, 316);
    } else { N('R', 729, 299); N(d.r, 780, 299, R); N('J', 729, 327); N(d.j, 780, 327, R); }
    N(d.n, 992, 300, R); ring(c, 1002, 293, 1.6); N('N', 1016, 300); N(d.f, 992, 328, R); N('F', 1016, 328);
    N('T' + String(d.th).padStart(3, '0'), 1068, 383); N(d.nws, 993, 410);
    /* the ball between its posts, the scales for alpha and climb, the hat and the carets */
    ring(c, x, 410, 10); line(c, [x, 396], [x, 424]); line(c, [x - 34, 396], [x - 34, 424]); line(c, [x + 34, 396], [x + 34, 424]);
    for (const y of [152, 221, 256, 290]) { spot(c, 762, y, 1.8); spot(c, 1005, y, 1.8); } spot(c, 751, 187, 1.8); spot(c, 762, 187, 1.8); spot(c, 1005, 187, 1.8);
    const ay = Math.max(T + 26, Math.min(292, 256 - 6.9 * d.aoa)), cy = Math.max(T + 26, Math.min(256, 188 - d.fpm * .045)); c.lineWidth = 2; line(c, [784, ay - 7], [770, ay], [784, ay + 7]); if (Math.abs(ay - 256) > 4) line(c, [770, ay], [770, 256]); line(c, [984, cy - 7], [998, cy], [984, cy + 7]); if (Math.abs(cy - 188) > 4) line(c, [998, cy], [998, 188]);
    const hy = nose + own.HAT * deg; line(c, [x - 26, hy], [x - 8, hy], [x, hy - 22], [x + 8, hy], [x + 26, hy]);
    const py = lie(own.CARETS - own.HAT); if (py > T + 24) { line(c, [x - 52, py - 8], [x - 38, py], [x - 52, py + 8]); line(c, [x + 52, py - 8], [x + 38, py], [x + 52, py + 8]); }
    return;
  }
  row('M', d.mach, 271); row('G', d.g, 298); if (d.mode === 'nav') row('S', d.gs, 325); N(d.mode === 'aa' ? String(Math.round(d.hdg) % 360).padStart(3, '0') : String(d.th).padStart(3, '0') + 'T', 1068, 383);
  if (d.mode !== 'aa') return;
  N(d.left + ' 9M U', 1080, 330); if (d.shot) return;
  const cx = x, sy = nose + 3 * deg + 20, dash = on => c.setLineDash(on ? [11, 8] : []);
  c.lineWidth = 2.2; if (d.wpn === 'seam' && !d.lock) { dash(1); ring(c, cx, sy, 2.2 * deg); }
  if (d.cool) { dash(!d.lock); ring(c, cx + d.sx * deg, sy - d.sy * deg, d.lock ? 27 : 26); } dash(0);
}
export const hud = g => record(g, 'HUD', HUD.glass, {
  data: own.hudPicture, smooth: { pitch: 6, bank: 6, vv: 5, hdg: 8 },
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    if (!d.on) return;
    c.save(); path(c, HUD.glass); c.clip();
    if (d.bx !== undefined) { const X = HUD.x + d.bx * HUD.deg, Y = HUD.nose + 60 + 3 * HUD.deg + 20 - (d.by + 3) * HUD.deg; c.fillStyle = 'rgba(28,34,40,.85)'; c.beginPath(); c.ellipse(X, Y, d.big * 2.2, d.big * .55, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(X, Y - d.big * .4, d.big * .5, d.big * .9, 0, 0, 7); c.fill(); }       // him, as a speck in the sky
    c.strokeStyle = c.fillStyle = HUDGREEN; c.lineWidth = 2; c.shadowColor = 'rgba(0,34,12,.75)'; c.shadowBlur = 3;            // or the trees behind it swallow the figures
    symbols(c, d); c.restore();
  },
  read: own.hudSays,
}, 0);
/* what can be seen of it over the glareshield in the two photos of the panel: a line or two at the foot of the glass */
export const STRIP = { front: { clip: [[950, 96], [1330, 96], [1330, 147], [950, 147]], rows: d => d.mode === 'aa' ? [] : [[d.fpm + ' FPM', 1225, 116], [d.wp ? '0.0 WYPT 1' : '', 1292, 141]] }, frontR: { clip: [[440, 0], [770, 0], [770, 57], [440, 60]], rows: d => d.mode === 'vstol' ? [['S', 497, 26, 1], [String(d.gs), 612, 26]] : [['M', 497, 26, 1], [d.mach, 612, 26], ['G', 497, 56, 1], [d.g, 612, 56]] } };
export const hudStrip = g => { const s = STRIP[g.view]; return record(g, 'HUD', s.clip, {
  data: S => { const d = own.hudPicture(S); return d.on ? { t: s.rows(d) } : { t: [] }; },
  draw(c, d, A) { if (g.face) A.face(g.face); c.save(); path(c, s.clip); c.clip(); c.shadowColor = 'rgba(40,220,130,.6)'; c.shadowBlur = 3; d.t.forEach(([t, x, y, left]) => t && words(c, t, x, y, { w: 11, h: 19, thick: 2, ink: '#5be8a4', align: left ? 'center' : 'right' })); c.restore(); },
  read: own.hudSays,
}, 0); };
