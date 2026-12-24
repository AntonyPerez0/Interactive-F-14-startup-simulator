/* ============================================================
   F-15E STRIKE EAGLE · THE GLASS
   What is drawn with light and shows in more than one photo: the pages of the seven
   displays, the upfront control in front and behind, the HUD, the engine monitor, the
   caution panel, every lamp with a word on it, and the counters of the fuel gauge.
   A photo gives the corners of a thing; it is drawn on a flat sheet of its own and laid
   into them. What each shows comes from the systems file, as plain values.

   The photos were taken in the air with everything alight. `face` is a cut-out of the
   clean glass, laid down first. Without one the glass is painted in its own dark colour.
   That is right for everything here but the HUD, which has a landscape behind it.

   Corners are top left, top right, bottom left, bottom right, in photo pixels. They were
   fitted to the edges of the glass and to the words that were on it; where a photo shows
   only a part of a display they lie outside the picture.
   ============================================================ */
import { CHAFF, FIRE, FLARES, MODES, PANEL, RANGE, ROUNDS, STRIP, WARN, engPicture, engSays, fireSays, fuelPicture, fuelSays, hudPicture, hudSays, mpdPicture, mpdSays, panelSays, stripSays, ufcLines, ufcSays, warnSays } from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
export const GREEN = '#17e02c', PALE = '#dedcc2', HUDGREEN = '#5cf7a0', AMBER = '#ffe04a', CAPGREEN = '#2fe08c', ORANGE = '#ff8a1c', RED = '#ff1c08';

/* ---------------- laying a flat sheet into a photo ----------------
   in pieces, each with the lie of its own middle, because a canvas knows no perspective */
function homography([[x0, y0], [x1, y1], [x3, y3], [x2, y2] = [x1 + x3 - x0, y1 + y3 - y0]], w, h) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const at = (x, y) => { const u = x / w, v = y / h, z = g * u + k * v + 1; return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z]; };
  const lie = (x, y) => { const z = g * x / w + k * y / h + 1, [X, Y] = at(x, y);
    const m = [(a - X * g) / z / w, (d - Y * g) / z / w, (b - X * k) / z / h, (e - Y * k) / z / h]; return [...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y]; };
  return { at, lie, flat: Math.abs(g) + Math.abs(k) < 1e-6 };
}
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
function lay(c, q, w, h, paint, n = 4) {
  const m = homography(q, w, h);
  if (m.flat || n === 1) { c.save(); c.transform(...m.lie(w / 2, h / 2)); paint(c); c.restore(); return; }
  const o = w / 300;                                                       // pieces overlap, or a seam shows
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = w / n * i, y = h / n * j, X = x + w / n, Y = y + h / n, piece = [[x - (i && o), y - (j && o)], [X + (i < n - 1 && o), y - (j && o)], [X + (i < n - 1 && o), Y + (j < n - 1 && o)], [x - (i && o), Y + (j < n - 1 && o)]].map(p => m.at(...p));
    const [l, t] = [0, 1].map(k => Math.min(...piece.map(p => p[k]))), [r, b] = [0, 1].map(k => Math.max(...piece.map(p => p[k])));
    if (r < 0 || b < 0 || l > W || t > H) continue;                         // that part of the display is not in the picture
    c.save(); path(c, piece); c.clip(); c.transform(...m.lie((x + X) / 2, (y + Y) / 2)); paint(c); c.restore();
  }
}
/* A picture whose colours lie half transparent on one another is painted on a sheet of its own first. In pieces, each layer
   would be cut off softly at the edge of its piece, and the first of them show there as a seam. */
let pad;
const canvas = () => typeof document === 'undefined' ? null : document.createElement('canvas');
function layPicture(c, q, w, h, paint) {
  pad ||= canvas(); const p = pad?.getContext?.('2d'); if (!p) return lay(c, q, w, h, paint);
  const k = Math.max(1, Math.min(4, Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / w * c.getTransform().a));
  pad.width = Math.ceil(w * k); pad.height = Math.ceil(h * k); p.setTransform(k, 0, 0, k, 0, 0); p.imageSmoothingQuality = 'high'; paint(p);
  lay(c, q, w, h, n => n.drawImage(pad, 0, 0, w, h));
}
const four = q => [q[0], q[1], q[3] || [q[1][0] + q[2][0] - q[0][0], q[1][1] + q[2][1] - q[0][1]], q[2]];      // round the edge
const frame = (pts, by = 1) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X) - by)), y = Math.max(0, Math.floor(Math.min(...Y) - by));
  return { x, y, w: Math.min(W, Math.ceil(Math.max(...X) + by)) - x, h: Math.min(H, Math.ceil(Math.max(...Y) + by)) - y }; };
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const ring = (c, x, y, r, a = 0, b = 360) => { c.beginPath(); c.arc(x, y, r, a * RAD, b * RAD); c.stroke(); };
const solid = (c, ...p) => { path(c, p); c.fill(); };
const record = (g, name, edge, rest) => ({ id: g.id, view: g.view, kind: 'inst', name: g.name || name, deco: g.deco, art: g.art, ...frame(edge), ...rest });
const on360 = v => ((v % 360) + 360) % 360, near = v => on360(v + 180) - 180;

/* ---------------- letters made of strokes ----------------
   on a grid 4 wide and 6 high, two figures to a point */
const STROKES = {
  A: '0602204246 0444', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110 0541', 1: '012026 1636', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '36300444', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '-': '1333', '\u2014': '0343', '+': '0343 2125', '/': '0640', '.': '2526', ',': '2516', ':': '2122 2425', '\u00b0': '1020211110', '*': '2125 0244 0442', "'": '2021', '%': '0640 0010110100 3545463635', '\u03b1': '4125150402112145', '|': '2026', '(': '30212536', ')': '10212516',
};
/* the upfront control's letters: fourteen short bars with gaps between them, which is what gives DCS its 5 with a slanting
   foot and its B like a D. Traced from the photo `wufc`; B, 4, 9, H, J, K, Q and Y are on guide pages 449 and 798.
   a top, b c right, d bottom, e f left, g h middle, i l the post, j k m n the slanting ones. In units of the window, 440 by 31. */
const BAR = { a: [-4.5, 0, 4.5, 0], b: [6.2, 1.9, 6.2, 9.9], c: [6.2, 12, 6.2, 20], d: [-4.5, 21.9, 4.5, 21.9], e: [-6.2, 12, -6.2, 20], f: [-6.2, 1.9, -6.2, 9.9], g: [-4.3, 10.9, -1.5, 10.9], h: [1.5, 10.9, 4.3, 10.9],
  i: [0, 2, 0, 9.3], l: [0, 12.6, 0, 19.9], j: [-4.6, 2.4, -1.4, 8.9], k: [4.6, 2.4, 1.4, 8.9], m: [-1.4, 13, -4.6, 19.5], n: [1.4, 13, 4.6, 19.5] };
const LETTER = { A: 'abcefgh', B: 'abcdhil', C: 'adef', D: 'abcdil', E: 'adefgh', F: 'aefgh', G: 'acdefh', H: 'bcefgh', I: 'adil', J: 'bcd', K: 'efgkn', L: 'def', M: 'bcefjk', N: 'bcefjn', O: 'abcdef', P: 'abefgh', Q: 'abcdefn', R: 'abefghn', S: 'acdfgh', T: 'ail', U: 'bcdef', V: 'efkm', W: 'bcefmn', X: 'jkmn', Y: 'jkl', Z: 'adkm',
  0: 'abcdefkm', 1: 'bc', 2: 'abdegh', 3: 'abcdgh', 4: 'bcfgh', 5: 'adfgn', 6: 'acdefgh', 7: 'abc', 8: 'abcdefgh', 9: 'abcdfgh', '-': 'gh', '/': 'km', "'": 'f', '*': 'ghijklmn', '+': 'ghil' };
const MARKS = '.\u00b0', CELL = 21.7;                                              // the point, and the one for degrees, stand between two cells
const cells = s => [...s].filter(t => !MARKS.includes(t)).length;
/* `at` turns a place in the window into one in the photo: a bar is straight there too */
function type(c, at, s, x) {
  const bar = (a, b, u, v) => { c.moveTo(...at(a, b)); c.lineTo(...at(u, v)); };
  let i = 0;
  for (const t of s) {
    if (MARKS.includes(t)) { const X = x + (i - .5) * CELL, Y = t === '.' ? 24.6 : 5; bar(X, Y, X, Y + .3); continue; }
    for (const b of LETTER[t] || '') { const [p, q, u, v] = BAR[b], X = x + i * CELL; bar(X + p, q + 4.3, X + u, v + 4.3); }
    i++;
  }
}
/* x, y is the middle of the first letter, or of the word, or of the last one; w and h of a letter and p from one to the next.
   `box` draws a box round the word, `on` fills one behind it */
function words(c, s, x, y, { w = 5.8, h = 11, p = w * 1.41, ink = GREEN, align = 'center', thick = h * .14, box, on, wide, plain } = {}) {
  s = String(s);
  if (wide && p * s.length > wide) { const k = wide / (p * s.length); w *= k; p *= k; }
  const x0 = align === 'left' ? x : align === 'right' ? x - p * (s.length - 1) : x - p * (s.length - 1) / 2;
  if (on) { c.fillStyle = on; c.fillRect(x0 - p * .75, y - h * .8, p * (s.length + .5), h * 1.6); }
  c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  let i = 0;
  for (const ch of s) {
    const X = x0 + i++ * p - w / 2, Y = y - h / 2;
    for (const run of ((plain && ch === '0' ? STROKES.O : STROKES[ch]) || '').split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6);
  }
  c.stroke();
  if (box) c.strokeRect(x0 - p * .75, y - h * .8, p * (s.length + .5), h * 1.6);
}
/* words printed or lit in a plain sans, x and y their middle. `gap` is room between the letters */
const SANS = 'Arial, Helvetica, "Liberation Sans", sans-serif';
function print(c, s, x, y, px, ink, { bold = true, gap = 0 } = {}) {
  c.font = `${bold ? 'bold ' : ''}${px}px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = ink;
  const w = [...s].map(t => c.measureText(t).width + gap); let at = x - (w.reduce((a, b) => a + b, 0) - gap) / 2;
  if (!gap) c.fillText(s, at, y + px * .358); else [...s].forEach((t, i) => { c.fillText(t, at, y + px * .358); at += w[i]; });
}
/* the figures on the little wheels, as painted: on a grid 4 wide and 6 high */
const FIGURE = {
  0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); }, 1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(2.9, 6); c.lineTo(2.9, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(2.7, 0); c.lineTo(.6, 3); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); },
  8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.4, 3); c.lineTo(1.3, 6); },
};
function figure(c, n, x, y, w, h, ink, thick) { c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); FIGURE[n](c); c.restore(); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
/* several lines, one under the other */
const lines = (c, list, x, y, o = {}) => list.forEach((s, i) => words(c, s, x, y + i * (o.step || 13.5), o));
/* a word that runs down: beside a button, where there is no room for it to lie */
const down = (c, s, x, y, o = {}) => { const l = s.split('|'); l.forEach((t, i) => words(c, t, x, y + (i - (l.length - 1) / 2) * 13.2, o)); };

/* ============================================================
   THE SEVEN DISPLAYS     mpd({ id, view, name, D, corners, clip, glass, face, art })
   D is L, R or C in front, OL, IL, IR or OR behind. The sheet is 480 by 480, the whole glass
   with its corners filled in. The words stand at COL along the top and the bottom and at ROW
   down the sides, beside the buttons. `clip` is the part that can be seen, where something is
   in front of the glass. The big ones write in green; the small ones, C, OL and OR, have colour.
   ============================================================ */
const COL = [93, 167, 241, 316, 389], ROW = [88, 161, 235, 308, 382];
export const MPD = {
  L: { front: [[199, 178], [602, 178], [229, 576.5], [619.5, 576]], ufc: [[617, 416], [1026, 427], [613, 818], [1017, 833]], gear: [[1445.7, -711.1], [2050.7, -620.8], [1358.8, -16], [1930.7, 143.3]] },
  R: { front: [[1284, 179], [1685, 179], [1271, 574], [1655, 573.5]], ufc: [[1755.9, 449.6], [2211.4, 457.2], [1726, 871.4], [2171.5, 889.7]] },
  C: { front: [[784, 669.5], [1107, 669], [789, 967], [1101, 967]], ufc: [[1180.5, 945.5], [1541, 962], [1172.6, 1251.3], [1505, 1279.9]] },
  OL: { wfront: [[246, 489], [539, 487], [262, 775], [547, 773]] },
  IL: { wfront: [[633.5, 424], [979.5, 422], [643, 763], [984, 760]] },
  IR: { wfront: [[1080.5, 421], [1422.5, 417], [1082, 758], [1416, 751]], wufc: [[-386.1, -385.7], [292.3, -420.4], [-166.7, 266.5], [388, 160.3]] },
  OR: { wfront: [[1511, 476], [1791, 473], [1503, 757], [1781, 752]], wufc: [[448, -316], [846.5, -352], [514.1, 146.5], [875.2, 73.2]] },
};
/* the upfront control and its big knob stand in front of this one */
const SEEN = { R: { ufc: [[1822, 450], [1795, 456], [1778, 466], [1770, 480], [1770, 490], [1778, 510], [1776, 545], [1773, 558], [1773, 577], [1767, 590], [1756, 600], [1747, 604], [1700, 640], [1700, 900], [1920, 900], [1920, 440]] } };
const small = D => ['C', 'OL', 'OR'].includes(D);
/* the glass as it is with nothing on it, a little sky in the upper part */
const DARK = { front: ['rgb(15,18,20)', 'rgb(8,10,9)'], ufc: ['rgb(27,28,27)', 'rgb(11,13,11)'], gear: ['rgb(20,21,22)', 'rgb(18,19,20)'], wfront: ['rgb(16,17,18)', 'rgb(9,9,9)'], wufc: ['rgb(9,10,10)', 'rgb(7,8,8)'] };

/* what every page is written with: the ink of that display, and the words at its buttons */
function pen(c, D, ink) {
  ink ||= small(D) ? PALE : GREEN;
  c.strokeStyle = c.fillStyle = ink; c.lineWidth = 1.7; c.lineCap = c.lineJoin = 'round';
  const o = { ink };
  return { ink, o,
    w: (s, x, y, more) => { words(c, s, x, y, { ...o, ...more }); c.fillStyle = ink; c.lineWidth = 1.7; },
    top: (i, s, more) => lines(c, s.split('|'), COL[i - 1], 15, { ...o, ...more }),
    low: (i, s, more) => { const l = s.split('|'); lines(c, l, COL[i - 1], 463 - (l.length - 1) * 13.5, { ...o, ...more }); },
    left: (i, s, more) => { const l = s.split('|'); lines(c, l, 14, ROW[i - 1] - (l.length - 1) * 6.7, { ...o, align: 'left', ...more }); },
    right: (i, s, more) => { const l = s.split('|'); lines(c, l, 467, ROW[i - 1] - (l.length - 1) * 6.7, { ...o, align: 'right', ...more }); },
    ld: (i, s, more) => down(c, s, 14, ROW[i - 1], { ...o, ...more }), rd: (i, s, more) => down(c, s, 466, ROW[i - 1], { ...o, ...more }),
  };
}
const BIG = { w: 8, h: 15, p: 10.8 };
/* what hangs where, along the top of the armament pages */
const stores = (P, d) => d.on.forEach((s, i) => { if (s) P.w(s, COL[i], 14, { box: s === d.box || i === d.boxAt, wide: 66 }); P.w(d.n[i], COL[i], s ? 31 : 27); });
const STATIONS = d => d.gbu ? { on: ['FUEL', 'GBU12C', 'GBU12C', 'GBU12C', 'FUEL'], n: [1, 2, 1 - (d.gone || 0) || '-', 2, 1] } : { on: d.stores, n: [1, 6, 1, 6, 1] };

const speck = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const blob = (c, x, y, r, n, seed) => {                                        // a round shape with a wobbly edge
  const p = Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, q = r * (.72 + .46 * speck(seed + i)); return [x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q]; }), mid = (i, j) => [(p[i % n][0] + p[j % n][0]) / 2, (p[i % n][1] + p[j % n][1]) / 2];
  c.beginPath(); c.moveTo(...mid(n - 1, 0)); for (let i = 0; i < n; i++) c.quadraticCurveTo(...p[i], ...mid(i, i + 1)); c.closePath();
};
const curve = (c, ...p) => { c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); };

/* ---------------- the chart under the moving map ----------------
   A sheet of nowhere in particular, in the manner of an old paper chart: hills in grey and ochre with their dark side to
   the south-east, contour lines, a coast to the south, rivers, roads, towns with names that are nobody's. All of it is reckoned
   here once, from a few numbers, the first time a map is looked at, and turned with the nose from then on.
   900 by 900, the same units as the display's sheet, with the field the jet flies from in the middle. */
const CHART = 900, HALF = CHART / 2, mix = (a, b, t) => a + (b - a) * t;
function noise(cell, seed) {                                                    // smooth hills, `cell` across, 0 to 1. Each sheet of them lies another way round, or they would stand in rows
  const n = Math.ceil(CHART * 1.5 / cell) + 2, g = Float32Array.from({ length: n * n }, (_, i) => speck(seed + i)), a = .3 + speck(seed) * .9, p = Math.cos(a) / cell, q = Math.sin(a) / cell, off = CHART * q;
  return (X, Y) => { const x = X * p + Y * q, y = Y * p - X * q + off, i = x | 0, j = y | 0; let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const k = j * n + i; return mix(mix(g[k], g[k + 1], u), mix(g[k + n], g[k + n + 1], u), v); };
}
const TINT = [[0, 165, 177, 153], [.12, 170, 175, 153], [.22, 160, 154, 144], [.44, 153, 146, 137], [.56, 165, 152, 111], [.8, 171, 154, 93], [1.2, 184, 174, 135]];
function drawChart(cv) {
  const K = 1.6, E = 1.25, N = Math.round(CHART / E), c = cv.getContext('2d'); cv.width = cv.height = CHART * K;
  const wide = noise(210, 11), bays = noise(75, 900), folds = noise(62, 2100), spurs = noise(27, 3300), gullies = noise(12, 4700), grain = noise(5, 9100), spots = noise(40, 6000), ridge = v => 1 - Math.abs(2 * v - 1);
  /* the ground, 0 at the coast. Below nought is water */
  const h = new Float32Array(N * N);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i * E, y = j * E, u = x / HALF - 1, v = y / HALF - 1, inland = .45 - (v - u * .22 + (bays(x, y) - .5) * .34 + (gullies(x, y) - .5) * .04);
    if (inland < 0) { h[k] = -1; continue; }
    const e = Math.min(1, inland * 1.25), big = wide(x, y), r = ridge(folds(x, y));
    h[k] = e * (.1 + (.2 + .95 * big) * (.36 * r + .34 * ridge(spurs(x, y)) * (.4 + r) + .19 * ridge(gullies(x, y)) * (.3 + r) + .06 * grain(x, y)));
  }
  const at = (x, y) => { x = Math.max(0, Math.min(N - 1.01, x / E)); y = Math.max(0, Math.min(N - 1.01, y / E)); const i = x | 0, j = y | 0, k = j * N + i, u = x - i, v = y - j; return mix(mix(h[k], h[k + 1], u), mix(h[k + N], h[k + N + 1], u), v); };
  c.fillStyle = '#aca892'; c.fillRect(0, 0, cv.width, cv.height);
  if (typeof ImageData !== 'undefined') {
    const im = new ImageData(N, N), p = im.data;
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const v = h[k], o = k * 4; p[o + 3] = 255; const dye = v + (spots(i * E, j * E) - .5) * .3 * Math.min(1, v * 4);
      if (v < 0) { p[o] = 152; p[o + 1] = 177; p[o + 2] = 190; continue; }
      let n = 1; while (n < TINT.length - 1 && TINT[n][0] < dye) n++;
      const [a, b] = [TINT[n - 1], TINT[n]], t = Math.max(0, Math.min(1, (dye - a[0]) / (b[0] - a[0]))), l = i && h[k - 1] >= 0 ? h[k - 1] : v, m = j && h[k - N] >= 0 ? h[k - N] : v;
      const s = Math.max(-1, Math.min(1, (v - l + (v - m)) * 9)), f = s < 0 ? .95 + s * .5 : .95 + s * .17;                   // the light comes from the north-west
      for (let q = 0; q < 3; q++) p[o + q] = Math.min(255, mix(a[q + 1], b[q + 1], t) * f + (s < 0 ? -s * [7, 4, 9][q] : 0));
    }
    const small = canvas(); small.width = small.height = N; small.getContext('2d').putImageData(im, 0, 0);
    c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, cv.width, cv.height);
  }
  c.setTransform(K, 0, 0, K, 0, 0); c.lineCap = c.lineJoin = 'round';
  /* lines of one height: every third one heavier. Level nought is the shore */
  const G = 3.75, M = CHART / G + 1, grid = Float32Array.from({ length: M * M }, (_, i) => at(i % M * G, Math.floor(i / M) * G));
  for (let L = 0; L < 22; L++) {
    const z = L * .045; c.beginPath();
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) {
      const x = i * G, y = j * G, n = j * M + i, A = grid[n], B = grid[n + 1], C = grid[n + 1 + M], D = grid[n + M], up = (A >= z) + (B >= z) + (C >= z) + (D >= z); if (!up || up === 4) continue;
      const q = [A, B, C, D], cut = []; for (let s = 0; s < 4; s++) { const a = q[s], b = q[(s + 1) % 4]; if (a < z !== b < z) { const t = (z - a) / (b - a); cut.push([[x + t * G, y], [x + G, y + t * G], [x + G - t * G, y + G], [x, y + G - t * G]][s]); } }
      for (let s = 0; s + 1 < cut.length; s += 2) { c.moveTo(...cut[s]); c.lineTo(...cut[s + 1]); }
    }
    c.strokeStyle = !L ? 'rgba(74,112,150,.8)' : L % 3 ? 'rgba(112,86,64,.3)' : 'rgba(100,74,54,.5)'; c.lineWidth = L && L % 3 ? .55 : .85; c.stroke();
  }
  c.translate(HALF, HALF);
  /* rivers find their own way down, with a pull towards the sea */
  const river = 'rgba(84,134,172,.85)';
  for (let i = 0; i < 44; i++) {
    let x = speck(i * 7 + 1) * 860 - 430, y = speck(i * 7 + 2) * 620 - 440, a = 1.6; const run = [[x, y]];
    for (let n = 0, was = 9; n < 220 && at(x + HALF, y + HALF) >= 0 && Math.abs(x) < HALF && Math.abs(y) < HALF; n++) {
      let best = 9, to = a; for (let q = -5; q <= 5; q++) { const b = a + q * .22, H = at(x + Math.cos(b) * 9 + HALF, y + Math.sin(b) * 9 + HALF) - .035 * Math.sin(b); if (H + Math.abs(q) * .002 < best) { best = H + Math.abs(q) * .002; to = b; } }
      if (best > was + .03) break; was = Math.min(was, best + .02);                      // down in a hollow: a lake would be there
      a = to; x += Math.cos(a) * 4; y += Math.sin(a) * 4; run.push([x, y]);
    }
    if (run.length > 14) { c.strokeStyle = river; c.lineWidth = i % 4 ? .8 : 1.4; curve(c, ...run); c.stroke(); }
  }
  /* roads wind from town to town; one, dark red, runs along the hills right through */
  const TOWNS = [[-48, 62, 9, 'TARVEN'], [152, 92, 6, 'OSMER'], [-236, -46, 6, 'KELDRA'], [318, 128, 7, 'BRISNA'], [58, -196, 6, 'SUVAL'], [206, -128, 5, 'HADRE'], [-150, -238, 5, 'LOMETT'], [-330, 94, 6, 'ORVIK'], [-96, -368, 5, 'NIRE'], [176, -330, 6, 'VASTEL'], [352, -254, 5, 'COLM'], [-364, -268, 5, 'IDRU'], [96, 18, 3, 'PELL'], [262, 8, 4, 'ESKA'], [-128, 132, 4, 'MARO'], [-4, -84, 3, 'TESS'], [-190, 40, 3, 'DUNE'], [402, -60, 4, 'ARLO']];
  const winding = (a, b, seed, by) => { const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13)); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = i && i < n ? by : 0; return [mix(a[0], b[0], t) + (speck(seed + i * 2) - .5) * w, mix(a[1], b[1], t) + (speck(seed + i * 2 + 1) - .5) * w]; }); };
  const rail = (a, b, s, ink, wide, by = 15) => { c.strokeStyle = ink; c.lineWidth = wide; curve(c, ...winding(a, b, s, by)); c.stroke(); };
  for (const [a, b] of [[0, 1], [1, 3], [0, 2], [2, 6], [0, 4], [4, 5], [5, 9], [9, 10], [4, 8], [6, 11], [2, 7], [0, 14], [14, 7], [12, 13], [13, 17], [0, 15], [15, 4], [5, 13], [0, 16], [16, 2], [8, 6], [1, 12], [10, 17], [3, 17]]) rail(TOWNS[a], TOWNS[b], a * 40 + b * 11, 'rgba(58,54,60,.72)', (a + b) % 3 ? .8 : 1.3);
  for (const [ink, wide] of [['rgba(78,36,30,.85)', 3.4], ['#93493c', 1.9]]) for (const [a, b, s] of [[[-460, -150], [-190, -118], 700], [[-190, -118], [40, -146], 760], [[40, -146], [230, -58], 820], [[230, -58], [460, -110], 880]]) rail(a, b, s, ink, wide, 19);
  /* what is printed over it: the grid with its letters, how high one has to fly in each square, names, fields */
  const say = (s, x, y, h, ink, thick, w = h * .56, p = w * 1.42) => words(c, s, x, y, { h, w, p, ink, thick, plain: true }), CYAN = 'rgba(66,150,184,.85)', NAVY = 'rgba(50,58,122,.9)';
  c.strokeStyle = 'rgba(66,150,184,.42)'; c.lineWidth = .8; for (let i = -2; i < 3; i++) { line(c, [i * 172 + 40, -HALF], [i * 172 + 22, HALF]); line(c, [-HALF, i * 172 - 32], [HALF, i * 172 - 18]); }
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) { const x = i * 172 - 46, y = j * 172 + 54, n = (i + 2) * 5 + j + 2; say('KLMNP'[i + 2] + 'QRSTU'[j + 2], x + 68, y - 74, 9, CYAN, 1.1); if (at(x + HALF, y + HALF) >= 0) { const v = 4 + Math.round(speck(n + 31) * 9); say(v, x - 8, y, 17, NAVY, 2.5, 8.5); say(Math.floor(speck(n + 77) * 9) + 1, x + (v > 9 ? 12 : 5), y - 4, 9.5, NAVY, 1.6); } }
  for (const [x, y, r, s] of TOWNS) { c.fillStyle = '#dcc83a'; c.strokeStyle = 'rgba(96,78,24,.7)'; c.lineWidth = .6; blob(c, x, y, r, 9, Math.round(x + 500)); c.fill(); c.stroke(); say(s, x + 4, y + r + 6, r > 5 ? 6 : 4.8, 'rgba(38,34,36,.88)', r > 5 ? .8 : .65); }
  c.strokeStyle = NAVY; for (const [x, y, s] of [[-88, 96, 'TARVEN 1240'], [196, 70, 'OSMER WEST 410'], [330, 166, 'BRISNA 95'], [-276, -76, 'KELDRA 2310'], [98, -222, 'SUVAL 3120'], [240, -352, 'VASTEL 2875'], [-318, 122, 'ORVIK 330'], [-116, -262, 'LOMETT 3960']]) { c.lineWidth = 1.1; ring(c, x, y, 3.6); say(s, x + 5, y - 9, 4.4, NAVY, .7, 2.6); c.lineWidth = .6; line(c, [x - 16, y - 5.6], [x + 28, y - 5.6]); }
  c.strokeStyle = 'rgba(58,76,150,.66)'; c.lineWidth = 4.4; ring(c, -262, -176, 58); say('R 17', -262, -196, 7, NAVY, 1.1); c.lineWidth = 3; ring(c, 296, -196, 34); say('D 4', 296, -196, 6, NAVY, 1);
  for (const [x, y, s] of [[-170, 6, 'MF'], [120, -60, 'NC'], [300, 60, 'MK'], [20, -280, 'LV']]) { c.save(); c.translate(x, y); c.rotate(-.3); say(s, 0, 0, 9, 'rgba(146,62,48,.85)', 1.2); c.restore(); }
  c.fillStyle = '#3e424c'; c.translate(26, 14); c.rotate(-5 * RAD); c.fillRect(-1.6, -13, 3.2, 26); c.fillRect(-1, -4, 7, 1.4);                                    // the field it flies from
}
let chart;
function map(c, hdg, x, y) {
  if (!chart && (chart = canvas())) drawChart(chart);
  c.fillStyle = '#aca892'; c.fillRect(0, 0, 480, 480);
  if (!chart) return;
  c.save(); c.translate(x, y); c.rotate(-hdg * RAD); c.drawImage(chart, -HALF, -HALF, CHART, CHART); c.restore();
}
/* The pod's picture: sky, far hills, a field with a road, and somebody parked beside it. All of it made up here. */
function scene(c, d) {
  const near = d.on ? 1 + d.zoom * 1.1 : .8 + d.zoom * .9, sky = d.on ? -40 : (d.plow ? 58 : 96) - d.zoom * 60, ground = c.createLinearGradient(0, sky, 0, 480);
  c.fillStyle = '#0a3a0c'; c.fillRect(0, 0, 480, 480);
  c.fillStyle = 'rgba(20,150,30,.5)'; for (let i = 0; i < 6; i++) c.fillRect(speck(i) * 260 - 30, sky - 50 + i * 9, 220 + speck(i + 9) * 200, 3 + speck(i + 4) * 5);
  ground.addColorStop(0, '#0c8f16'); ground.addColorStop(.25, '#12b81c'); ground.addColorStop(1, '#0fa419');
  c.fillStyle = ground; c.beginPath(); c.moveTo(0, 480); for (let i = 0; i <= 24; i++) c.lineTo(i * 20, sky + 6 + 16 * speck(i * 2 + 5)); c.lineTo(480, 480); c.closePath(); c.fill();
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(6,92,14,.35)' : 'rgba(60,232,70,.22)'; blob(c, speck(i + 40) * 520 - 20, sky + 60 + i * 46 * near, 60 * near, 12, i * 13); c.fill(); }
  if (d.on) {
    const x = 240, y = 240, k = near;
    c.strokeStyle = 'rgba(8,104,18,.75)'; c.lineWidth = 26 * k; line(c, [-60, y + 118 * k], [180, y + 34 * k], [540, y - 60 * k]);                 // a road
    c.strokeStyle = 'rgba(70,238,80,.35)'; c.lineWidth = 2 * k; line(c, [-60, y + 104 * k], [180, y + 20 * k], [540, y - 74 * k]);
    c.save(); c.translate(x, y); c.rotate(-15 * RAD); c.scale(k, k);
    c.fillStyle = 'rgba(4,66,10,.7)'; c.fillRect(-17, 4, 40, 9); c.fillStyle = '#8dff8a'; c.fillRect(-18, -7, 25, 13); c.fillStyle = '#c4ffc0'; c.fillRect(8, -6, 9, 12); c.fillStyle = '#0b6e14'; c.fillRect(-13, 5, 6, 4); c.fillRect(7, 5, 6, 4);      // a lorry, warm bonnet
    c.restore();
  }
  if (d.hit) for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${i % 3 ? '120,255,120' : '6,70,14'},.34)`; blob(c, 240 + (speck(i) - .5) * 330, 236 + (speck(i + 60) - .55) * 260, 34 + speck(i + 7) * 46, 11, i * 7); c.fill(); }
  c.fillStyle = 'rgba(0,40,4,.16)'; for (let y = 0; y < 480; y += 5) c.fillRect(0, y, 480, 2);                                             // the lines of the picture tube
}

const PAGES = {
  menu(c, d, D) {
    const P = pen(c, D);
    ['BIT', 'EVENT', 'ENG', 'HUD', 'VTRS'].forEach((s, i) => P.top(i + 1, s)); ['ADI', 'ARMT', 'HSI', 'TF', 'TSD'].forEach((s, i) => P.left(i + 1, s)); ['A/A RDR', 'A/G RDR', 'TEWS', 'TPOD', 'M2'].forEach((s, i) => P.right(i + 1, s));
    P.w('PROG', COL[0], 455, { box: d.boxed }); P.w('SIT', COL[2], 455); line(c, [COL[0] - 13, 440], [COL[0] - 13, 432], [138, 432]); P.w('M/M', 153, 432);
    if (d.boxed) d.prog.forEach((s, i) => { const row = ['A/A RDR', 'A/G RDR', 'TEWS', 'TPOD'].indexOf(s); if (row >= 0) P.w(i + 1, 384, ROW[row], { box: 1 }); });
    d.prog.forEach((s, i) => { const y = 198 + i * 28; P.w(s, 214, y, { align: 'right', w: 6.4, h: 12.5, p: 9 }); P.w(i + 1, 240, y, { w: 6.4, h: 12.5, p: 9, box: 1 }); });
  },
  armt(c, d, D) {
    const P = pen(c, D);
    P.top(5, 'RMNVR|11'); P.left(2, 'A/A'); P.left(3, 'A/G'); P.left(4, 'CBT|JETT'); P.right(1, 'A/G|TRNG'); P.right(2, 'A/A|TRNG'); P.right(5, 'M');
    P.low(2, 'A/G|LOAD'); P.low(3, 'A/A|LOAD'); P.low(4, 'NUC|LOAD');
  },
  aaload(c, d, D) {
    const P = pen(c, D);
    line(c, [0, ROW[0]], [40, ROW[0]], [40, 62]); line(c, [0, ROW[1]], [54, ROW[1]], [54, 62]); P.w(ROUNDS, 40, 50); P.w('PGU28', 106, 50); line(c, [98, 0], [104, 28]);
    line(c, [180, 0], [202, 62]); line(c, [304, 0], [280, 62]); line(c, [94, 480], [94, 446], [176, 312]); line(c, [388, 480], [388, 446], [306, 312]);
    lines(c, ['A/A COMBAT', 'WEAPON LOAD'], 240, 124, { ...P.o, ...BIG, step: 20 });
    for (const m of [1, -1]) { const x = v => 240 + m * v; line(c, [x(-240), ROW[2] - 6], [x(-92), ROW[2] - 6], [x(-92), 208]); line(c, [x(-240), ROW[3] - 8], [x(-134), ROW[3] - 8], [x(-38), 208]); lines(c, ['120V', 'T07R06'], x(-112), 180, { ...P.o, wide: 54 }); P.w('9M', x(-50), 180); }
    P.right(2, 'A/A|TRNG'); P.right(5, 'MENU'); P.low(3, 'A/G|LOAD'); P.low(4, 'NUC|LOAD');
  },
  agload(c, d, D) {
    const P = pen(c, D);
    stores(P, { ...d, box: d.sel }); lines(c, ['A/G COMBAT', 'WEAPON LOAD'], 240, 92, { ...P.o, ...BIG, step: 20 });
    for (const [k, s] of Object.entries(d.types)) P[k[0] === 'l' ? 'left' : 'right'](+k[1], s, { box: s === d.sel });
    P.right(1, 'A/G|TRNG'); P.right(5, 'MENU'); P.low(3, 'A/A|LOAD'); P.low(5, 'STEP');
  },
  aacmbt(c, d, D) {
    const P = pen(c, D);
    stores(P, STATIONS(d)); P.left(1, `HIGH|${ROUNDS}P`); P.left(2, 'SAUT|UNK'); P.left(3, 'RAUT|UNK'); P.left(4, '1/1'); P.left(5, d.rdy ? 'MODS' : 'SEL|BIT'); P.right(1, 'TM|PWR'); P.right(4, 'A/G'); P.right(5, 'MENU');
    P.w('A/G CMBT', 392, 108); P.w('A/A CMBT', 392, 128, { box: d.aa });
    for (const m of [1, -1]) { const x = v => 240 + m * v; line(c, [x(-44), 62], [x(-196), 226], [x(-180), 300], [x(-66), 294]); }                   // the jet, seen as a plan
    /* the first missile goes from the left. RDY is over the one that is next */
    [['120V', 122], ['9M', 178], ['9M', 296], ['120V', 352]].forEach(([s, x], i) => { const m = s === '120V', k = i ? 1 : 0, gone = m && d.left < 2 - k, next = m && d.sel && k === 2 - d.left; if (gone) return; const go = d.rdy && next; P.w(go ? 'RDY' : 'STBY', x, 184, { box: go }); P.w(s, x, 204, { box: next }); });
  },
  agcmbt(c, d, D) {
    const P = pen(c, D);
    stores(P, { ...STATIONS({ ...d, gone: d.left5 ? 0 : 1 }), boxAt: d.sta ? 2 : -1 }); P.left(1, `HIGH|${ROUNDS}P`); P.left(2, 'A/A'); P.left(5, 'PROG 1'); P.right(5, 'MENU'); P.low(5, 'A/G|DLVRY');
    P.w('A/G CMBT', 380, 126, { box: d.ag }); P.w('A/A CMBT', 380, 146); lines(c, ['LOFT 0', 'TARM 2.0SEC'], 62, 180, { ...P.o, align: 'left' }); lines(c, ["AT 0'", "CT 0'"], 392, 180, { ...P.o, align: 'right' }); lines(c, ['2 MRM', '2 SRM'], 240, 214, P.o);
    [d.mode, d.seq, d.fuze].forEach((s, i) => { if (i !== d.ask) P.w(s, COL[i], 418); }); P.w('OPTIONS', 240, 438, BIG);
    d.opts.forEach((s, i) => P.w(s, COL[i], 464));
  },
  /* the air-to-air radar: he is higher up the page the further off he is, and to the side on which he is */
  aardr(c, d, D) {
    const P = pen(c, D), X = v => 244 + v * 191, Y = v => 427 - v / d.range * 377, L = 52, T = 50, R = 435, B = 427;
    P.w(d.hdg, 44, 19); P.w('CHAN A1', 128, 16); P.w('E-1', COL[2], 20); P.w('E-2', COL[3], 20); P.w('E-3', COL[4], 20); P.w(d.range, 455, 35);
    P.ld(1, 'C|O|R'); lines(c, ['EL', '6'], 18, 162, P.o); lines(c, ['FS', '1'], 20, 234, P.o); lines(c, ['GM', 'ME', 'TD', 'R'], 20, 291, P.o); lines(c, ['S', 'L'], 17, 380, P.o); down(c, 'R|C|D', 469, 312, P.o); P.w('M', 469, 382);
    if (d.st !== 'on') down(c, [...{ stby: 'STBY', off: 'OFF' }[d.st]].join('|'), 451, 368, P.o);
    c.strokeRect(L, T, R - L, B - T);
    for (const i of [1, 2, 3]) { const x = L + (R - L) * i / 4, y = T + (B - T) * i / 4; if (i === 2) { line(c, [x, T], [x, 186]); line(c, [x, 292], [x, B]); line(c, [L - 6, y], [188, y]); line(c, [300, y], [R + 8, y]); } else { line(c, [x, T], [x, B]); line(c, [L - 6, y], [R + 8, y]); } }
    for (const i of [1, 2, 4, 5]) { line(c, [148 + 32 * i, B], [148 + 32 * i, B - 8]); line(c, [L, 144 + 32 * i], [L - 7, 144 + 32 * i]); }
    ring(c, L, 152, 5); ring(c, L, 252, 5); ring(c, L, B, 5); ring(c, R, B, 5); line(c, [L + 8, 232], [L, 238], [L + 8, 244]);
    const s = X((d.sweep < 12 ? d.sweep : 23 - d.sweep) / 11 * 1.8 - .9); line(c, [s - 5, B - 11], [s, B - 2], [s + 5, B - 11]);                 // where the antenna looks
    c.save(); c.translate(244, 238); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * 1.6); line(c, [-110, 9], [-110, 0], [-24, 0]); line(c, [24, 0], [110, 0], [110, 9]); c.restore();         // the horizon
    P.w(d.lock ? 'HI' : '3 HI', 66, 412, { align: 'left' }); P.w(`G ${String(d.tas).padStart(3)} ${d.bull}`, 65, 443, { align: 'left', wide: 130 }); P.w('T ' + String(d.tas).padStart(3), 416, 443, { align: 'right' });
    P.w('HI', 98, 460, { box: 1 }); P.w('RGH', 170, 460); P.w('VCTR', 243, 460); P.w('ENTER', 389, 460); if (d.cmd) for (const x of [134, 206, 280, 352]) line(c, [x, 453], [x, 467]);
    if (d.acq) { const [a, r] = d.acq, x = X(a), y = Y(r * d.range); line(c, [x - 6, y - 9], [x - 6, y + 9]); line(c, [x + 6, y - 9], [x + 6, y + 9]); P.w('16', x + 24, y - 7); P.w(d.acqAlt, x + 24, y + 7); }
    if (!d.seen) return;
    const x = X(d.az), y = Y(d.rng);
    if (!d.lock) { solid(c, [x - 5, y - 5], [x + 5, y - 5], [x, y + 5]); if (!d.acq) { line(c, [x - 9, y - 10], [x - 9, y + 10]); line(c, [x + 9, y - 10], [x + 9, y + 10]); P.w('24', x + 26, y - 5); } return; }
    P.w(Math.round(d.rng), 49, 35); P.w(`510 H ${d.brg}`, 74, 35, { align: 'left' });
    five(c, x, y, 9); line(c, [x, y + 5], [x + 3, y + 26]);                                                                                    // where he is and where he is going
    c.setLineDash([12, 8]); ring(c, 244, 238, 78); c.setLineDash([]); const [a, b] = d.dot; c.beginPath(); c.arc(244 + a * 78, 238 - b * 78, 3.4, 0, 7); c.fill(); line(c, [244 + a * 78 - 8, 238 - b * 78], [244 + a * 78 + 8, 238 - b * 78]); line(c, [244 + a * 78, 230 - b * 78], [244 + a * 78, 246 - b * 78]);
    zone(c, R - 7, Y, 1); P.w(d.vc + '>', R - 12, y, { align: 'right' }); P.w(d.alt, L + 26, 238); P.w(d.time.replace(' SEC', ''), 278, 443); if (d.shoot) star(c, 244, B + 1, 8);
  },
  tews(c, d, D) {
    const P = pen(c, D), cx = 238, cy = 239, dim = 'rgba(20,150,40,.9)';
    solid(c, [221, 12], [255, 12], [238, 30]); solid(c, [221, 466], [255, 466], [238, 448]); solid(c, [11, 222], [11, 256], [29, 239]); solid(c, [465, 222], [465, 256], [447, 239]);
    compass(c, cx, cy, 190, d.hdg, dim, 12, 10); c.strokeStyle = c.fillStyle = P.ink;
    for (let a = 0; a < 360; a += 30) { c.beginPath(); c.arc(cx + Math.sin(a * RAD) * 174, cy - Math.cos(a * RAD) * 174, 2.6, 0, 7); c.fill(); }
    for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) line(c, [cx + a * 8, cy + b * 8], [cx + a * 15, cy + b * 15]);
    if (d.brg >= 0) arrow(c, cx, cy, 206, d.brg - d.hdg);
    if (d.ics) { P.w('B3   ' + d.ics, 33, 46, { align: 'left' }); P.w('B1.5 ' + d.ics, 33, 61, { align: 'left' }); }
    if (d.cmd) { P.w('CHF ' + CHAFF, 451, 49, { align: 'right' }); P.w('FLR  ' + FLARES, 451, 63, { align: 'right' }); }
    P.ld(1, 'D|C|L'); P.right(1, 'CMD|PFM', { align: 'right' }); down(c, 'G|L|O|B|A|L', 466, 166, P.o); if (d.auto) P.ld(4, 'A|U|T|O'); P.rd(4, 'R|C|D'); P.right(5, 'M'); nav(P, d);
    for (const t of d.list) { const a = t.brg * RAD, x = cx + Math.sin(a) * 92, y = cy - Math.cos(a) * 92; P.w(t.sym, x, y, BIG); line(c, [x - 13, y - 11], [x, y - 19], [x + 13, y - 11]); }
  },
  hsi(c, d, D) {
    const P = pen(c, D), cx = 235, cy = 239;
    P.w('AUTO', 236, 17, { on: '' }); P.w('SEQ', 236, 31); c.strokeRect(210, 5, 52, 37); solid(c, [303, 10], [317, 10], [310, 24]); solid(c, [374, 24], [388, 24], [381, 10]); lines(c, ['RNG', '40'], 352, 17, P.o);
    compass(c, cx, cy, 178, d.hdg, 'rgba(20,150,40,.9)', 5, 9); c.strokeStyle = c.fillStyle = P.ink; c.lineWidth = 3; for (let a = 45; a < 360; a += 45) if (a !== 180) line(c, ...[184, 193].map(r => [cx + Math.sin(a * RAD) * r, cy - Math.cos(a * RAD) * r])); c.lineWidth = 1.7;
    line(c, [cx, 48], [cx, 74]); line(c, [cx - 10, cy], [cx + 10, cy]); line(c, [cx, cy - 10], [cx, cy + 11]); line(c, [cx - 4, cy + 8], [cx + 4, cy + 8]);
    if (d.nm) arrow(c, cx, cy, 187, d.brg - d.hdg);                                 // clear of the words at the bottom when it comes round there
    c.save(); c.translate(cx, cy); c.rotate((d.brg - d.hdg) * RAD); line(c, [0, d.nm ? -174 : -186], [0, -170]); path(c, [[0, -170], [-6, -161], [0, -152], [6, -161]]); c.stroke(); line(c, [0, -152], [0, -140]); c.restore();
    lines(c, ['CMD', 'HDG', String(d.brg).padStart(3, '0')], 28, 116, P.o); lines(c, ['CRS', '360'], 452, 124, P.o); P.ld(3, 'H|D|G'); P.ld(5, 'A|L|G'); P.rd(4, 'R|C|D'); P.right(5, 'M'); nav(P, d);
    ['TCN', 'ILST', 'GT', 'ILSN'].forEach((s, i) => P.low(i + 1, s)); P.w('NAV', 381, 462, { box: 1 });
  },
  adi(c, d, D) {
    const P = pen(c, D), col = small(D), cx = 225, cy = 239, R = 147, PX = 7.4;
    line(c, [81, 42], [369, 42]); c.save(); c.beginPath(); c.rect(81, 20, 288, 26); c.clip();
    if (d.att) for (let t = Math.floor(d.hdg / 5) * 5 - 20; t <= d.hdg + 25; t += 5) { const x = cx + (t - d.hdg) * 8.3; line(c, [x, 42], [x, 38]); if (!(t % 10)) P.w(String(on360(t) / 10).padStart(2, '0'), x, 30); }
    c.restore();
    c.strokeStyle = col ? '#3fd45a' : P.ink; line(c, [209, 64], [225, 47], [241, 64]);
    if (d.att && Math.abs(near(d.brg - d.hdg)) < 17) { const x = cx + near(d.brg - d.hdg) * 8.3; solid(c, [x - 4, 62], [x + 4, 62], [x, 46]); P.w(String(d.brg).padStart(3, '0'), x, 72); }
    P.w(d.ias, 80, 91, { align: 'right' }); c.strokeStyle = P.ink; c.strokeRect(28, 81, 56, 20); P.w('\u03b1 ' + d.aoa, 80, 113, { align: 'right' }); P.w(d.alt, 431, 91, { align: 'right' }); c.strokeRect(374, 80, 62, 21); P.w('VV ' + String(d.vv).padStart(5), 431, 113, { align: 'right' });
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    if (d.att) {
      c.translate(cx, cy); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * PX);
      c.lineWidth = 3.4; for (let i = -70; i < 70; i++) { const y = i * 6.6; c.strokeStyle = i < 0 ? col ? '#6a63d8' : 'rgba(20,170,40,.5)' : col ? '#c98a2c' : 'rgba(20,220,44,.95)'; line(c, [-260, y], [260, y]); }
      c.lineWidth = 2.4; c.strokeStyle = P.ink; line(c, [-260, 0], [260, 0]);
      for (let a = -80; a <= 80; a += 5) if (a) { const y = -a * PX; if (a % 10) { c.lineWidth = 3; line(c, [-5, y], [5, y]); } else { P.w(Math.abs(a) / 10, -11, y, { w: 7.4, h: 14 }); P.w('0', 11, y, { w: 7.4, h: 14 }); line(c, [-4, y], [4, y]); } }
    }
    c.restore();
    c.strokeStyle = P.ink; c.lineWidth = 2; ring(c, cx, cy, R); line(c, [58, cy], [78, cy]); line(c, [372, cy], [392, cy]);
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const r = a % 30 ? 12 : 20, s = Math.sin(a * RAD), k = Math.cos(a * RAD); line(c, [cx + s * R, cy + k * R], [cx + s * (R + r), cy + k * (R + r)]); }
    if (d.att) { c.save(); c.translate(cx, cy); c.rotate(-d.bank * RAD); solid(c, [0, R - 1], [-7, R - 13], [7, R - 13]); c.restore(); }
    c.lineWidth = 3; line(c, [142, 241], [175, 241], [197, 275], [224, 241], [251, 275], [276, 241], [309, 241]); c.lineWidth = 1.7;
    if (!d.att) { P.w('OFF', cx, 190, BIG); }
    P.w('INS', 14, 383, { align: 'left' }); P.rd(4, 'R|C|D'); P.right(5, 'M');
    line(c, [152, 433], [152, 424], [299, 424], [299, 433]); for (const x of [189, 225, 262]) line(c, [x, 424], [x, 430]); c.strokeRect(188, 446, 75, 14); line(c, [207, 446], [207, 460]); line(c, [244, 446], [244, 460]);
    c.fillStyle = c.strokeStyle = '#2ee04a'; path(c, [[225, 424], [217, 438], [233, 438]]); c.stroke(); c.beginPath(); c.arc(225, 453, 6, 0, 7); c.fill();
  },
  /* what is written on the moving map. The words at the buttons stand on little black plates */
  tsd(c, d) {
    const x = 240, y = 351, k = { on: '#0c0d0e', ink: '#e6e4d6' }, w = (s, X, Y, o) => words(c, s, X, Y, { ...k, ...o });
    c.shadowColor = 'rgba(20,24,20,.9)'; c.shadowBlur = 3;
    c.strokeStyle = '#f7f7f2'; c.lineWidth = 2.6;
    if (d.wp >= 0) { const a = (d.wp - d.hdg) * RAD, X = x + Math.sin(a) * 250, Y = y - Math.cos(a) * 250; line(c, [x, y], [X, Y]); ring(c, X, Y, 14); words(c, '1A', X + 26, Y - 14, { ink: '#f7f7f2' }); }
    else { path(c, [[x + 8, y + 20], [x + 30, y + 20], [x + 30, y + 32], [x + 19, y + 42], [x + 8, y + 32]]); c.stroke(); words(c, 'B', x + 42, y + 20, { ink: '#f7f7f2' }); }
    c.strokeStyle = '#f7f7f2'; c.lineWidth = 2.6; line(c, [x, y - 12], [x, y + 12]); line(c, [x - 10, y - 2], [x + 10, y - 2]);
    words(c, String(on360(d.hdg)).padStart(3, '0'), x, y + 58, { ink: '#f7f7f2' }); words(c, d.bull, 412, 430, { ink: '#f7f7f2' });
    c.shadowBlur = 0; [['DCL', COL[2]], ['PP', COL[3]], ['T-UP', COL[4]]].forEach(([s, X]) => w(s, X, 14)); [['BOT', COL[0]], ['FLR', COL[1]], ['A', COL[3]]].forEach(([s, X]) => w(s, X, 460));
    const pd = (s, X, Y, o) => { const l = [...s]; c.fillStyle = k.on; c.fillRect(X - 6.5, Y - l.length * 7, 13, l.length * 14); l.forEach((t, i) => words(c, t, X, Y + (i - (l.length - 1) / 2) * 13.6, { ink: k.ink })); };
    pd('R0', 15, ROW[0]); pd('MASK', 15, ROW[1]); pd('BAND', 15, ROW[2]); pd('GS', 15, ROW[4]); pd('ZM', 465, ROW[0]); pd('40', 465, 198); pd('RCD', 466, ROW[3]); pd('M', 466, ROW[4]);
    c.fillStyle = '#f7f7f2'; solid(c, [459, 172], [471, 172], [465, 160]); solid(c, [459, 224], [471, 224], [465, 236]);
  },
  /* the targeting pod: words on dark glass while it is stowed, and then its picture */
  tpod(c, d, D) {
    const live = d.st === 'oper' || d.st === 'unstow', P = pen(c, D, live ? '#c9ffbe' : small(D) ? PALE : GREEN);
    if (!live) {
      const on = d.st !== 'off';
      P.top(2, on ? `${d.arm}|${d.code}` : d.arm, { step: 20 }); P.left(1, 'YAW|0.0'); P.left(2, 'PITCH|0.0'); P.left(3, 'ROLL|0.0'); if (on) { P.ld(4, 'A|L|G'); P.ld(5, 'W|H|T'); P.low(1, 'A/G'); } P.low(5, d.kind); P.top(4, 'SP'); P.top(5, 'GRY'); solid(c, [460, 90], [474, 90], [467, 76]); solid(c, [460, 152], [474, 152], [467, 166]); P.right(3, 'T2'); P.rd(4, 'R|C|D'); P.right(5, 'M');
      P.w({ off: 'TPOD OFF - STOWED', nrdy: 'TPOD NRDY - STOWED', stby: 'TPOD STBY - STOWED' }[d.st], 240, 339); return;
    }
    P.o.thick = 1.7;
    const put = (s, x, y, o) => { P.w(s, x, y, { thick: 1.7, ...o }); };
    const side = d.az ? d.az < 0 ? 'L' : 'R' : ' ';
    put(`AZ ${String(Math.abs(d.az)).padStart(3, '0')}${side}`, 48, 15, { align: 'left' }); put(`EL ${String(Math.abs(d.el)).padStart(3, '0')}D`, 48, 29, { align: 'left' }); put(d.las ? 'LAS ' + d.las : 'SLR ' + d.slr, 48, 43, { align: 'left' });
    if (!d.las || d.blink) put(d.las ? 'LASE' : d.arm, COL[1], 15); put(d.code, COL[1], 36); put('ALAS', COL[2], 15); put('DCL', 400, 15); lines(c, ['ALAS', 'CONT'], COL[1], 84, P.o);
    if (d.des) put('POD', 320, 36, BIG); else if (d.plow && !d.track) put('STAB', 320, 36, BIG);
    if (d.on) lines(c, ['N 37:11.374', 'E 35:58.402', 'ELV    1255'], 366, 36, { ...P.o, align: 'left' });
    if (d.trel) lines(c, ['TREL', d.trel], 319, 84, P.o); if (d.timpct) lines(c, ['TIMPCT', d.timpct], 319, 84, P.o);
    for (const a of [-1, 1]) for (const b of [-1, 1]) line(c, [COL[2] + a * 7, 44 + b * 10], [COL[2] + a * 13, 44 + b * 10], [COL[2] + a * 13, 44 + b * 5]);
    put('N', 80, 306); c.save(); c.translate(80, 336); c.rotate(d.north * RAD); line(c, [0, 17], [0, -17]); line(c, [-4, -9], [0, -17], [4, -9]); c.restore();
    P.left(1, 'CDES', { box: d.cdes, align: 'left' }); down(c, 'E|X|P', 466, ROW[1], P.o); if (d.exp) c.strokeRect(458, ROW[1] - 21, 16, 42); P.right(3, 'T1'); P.ld(4, 'A|L|G'); P.ld(5, 'W|H|T'); P.rd(4, 'R|C|D'); P.right(5, 'M');
    P.low(1, 'A/G'); P.low(2, 'TGT'); P.low(3, 'WPT'); P.low(5, d.kind, { box: d.track }); if (d.cmd) for (const x of [130, 204, 278, 352]) line(c, [x, 455], [x, 471]);
    put(d.bull, 420, 430); if (d.says) put(d.says, 240, 346); if (d.st === 'unstow') put('TPOD ON - UNSTOWING', 240, 382); else if (d.opened) put('TPOD OPER - UNSTOWED', 240, 382);
    c.strokeStyle = c.fillStyle = '#052406'; c.lineWidth = 2.2;                                                                                       // the cross and the corners of the next closer field of view are dark
    line(c, [198, 241], [231, 241]); line(c, [249, 241], [282, 241]); line(c, [240, 198], [240, 231]); line(c, [240, 249], [240, 282]);
    if (d.zoom < 1 + d.exp) for (const a of [-1, 1]) for (const b of [-1, 1]) line(c, [240 + a * 46, 240 + b * 68], [240 + a * 67, 240 + b * 68], [240 + a * 67, 240 + b * 46]);
    if (!d.las || d.blink) line(c, [337, 370], [337, 380], [343, 380]);                                                                                 // L, for the laser
  },
};
const star = (c, x, y, r) => { for (const a of [0, 60]) { c.save(); c.translate(x, y); c.rotate(a * RAD); path(c, [[0, -r], [r * .87, r / 2], [-r * .87, r / 2]]); c.stroke(); c.restore(); } };
/* a locked target: five points. The one with six says shoot */
const five = (c, x, y, r) => { path(c, Array.from({ length: 10 }, (_, i) => { const a = i * 36 * RAD, q = i % 2 ? r * .42 : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; })); c.stroke(); };
/* how far the missile goes, on a range scale: the furthest a triangle, the best a ring, and the bracket down to the nearest */
function zone(c, x, Y, m) { const r = RANGE; if (Y(r.aero) > 40) { path(c, [[x, Y(r.aero) - 7], [x - 6, Y(r.aero) + 4], [x + 6, Y(r.aero) + 4]]); c.stroke(); } ring(c, x, Y(r.opt), 5); line(c, [x - 6 * m, Y(r.turn)], [x + 5 * m, Y(r.turn)], [x + 5 * m, Y(r.min)], [x - 6 * m, Y(r.min)]); }
function compass(c, x, y, r, hdg, ink, long, high) {
  for (let a = 0; a < 360; a += 6) {
    const t = (a - hdg) * RAD, s = Math.sin(t), k = -Math.cos(t);
    c.strokeStyle = ink; c.lineWidth = 1.4;
    if (a % 30) line(c, [x + s * (r - (a % 12 ? 0 : 4)), y + k * (r - (a % 12 ? 0 : 4))], [x + s * (r + long), y + k * (r + long)]);
    else words(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a / 10, x + s * (r + 2), y + k * (r + 2), { ink, w: high * .6, h: high * 1.2 });
  }
}
const arrow = (c, x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a * RAD); path(c, [[0, -r - 9], [-8, -r + 1], [-4, -r + 1], [-4, -r + 13], [4, -r + 13], [4, -r + 1], [8, -r + 1]]); c.stroke(); c.restore(); };
const nav = (P, d) => { ['TCN  OFF', 'OFF/OFF', '  OFF'].forEach((s, i) => P.w(s, 53, 408 + i * 16, { align: 'left' })); P.w('STR', 361, 408, { align: 'left' }); P.w(d.str, 431, 408, { align: 'right' }); P.w(`${String(d.brg).padStart(3, '0')} /${d.nm.toFixed(1)}`, 361, 425, { align: 'left' }); P.w(d.ttg + (d.ttg === 'OFF' ? ' E' : 'E'), 361, 441, { align: 'left', wide: 76 }); };

export function mpd(g) {
  const q = g.corners || MPD[g.D][g.view], m = homography(q, 480, 480), r = small(g.D) ? 82 : 56, seen = g.clip || SEEN[g.D]?.[g.view], glass = g.glass || DARK[g.view];
  /* round the glass, corner by corner */
  const edge = [[r, r, 180], [480 - r, r, 270], [480 - r, 480 - r, 0], [r, 480 - r, 90]].flatMap(([x, y, a]) => [0, 15, 30, 45, 60, 75, 90].map(b => m.at(x + Math.cos((a + b) * RAD) * r, y + Math.sin((a + b) * RAD) * r)));
  return record(g, 'DISPLAY', edge, {
    data: S => mpdPicture(S, g.D),
    draw(c, d, A) {
      c.save();
      if (seen) { path(c, seen); c.clip(); }
      if (g.face) A.face(g.face);
      path(c, edge);
      if (!g.face) { const f = c.createLinearGradient(...m.at(240, 0), ...m.at(200, 480)); f.addColorStop(0, glass[0]); f.addColorStop(.5, glass[1]); f.addColorStop(1, glass[1]); c.fillStyle = c.strokeStyle = f; c.lineWidth = 3; c.stroke(); c.fill(); }       // a hair over the edge, where the old picture shines through
      c.clip();
      const picture = d.p === 'tsd' ? k => map(k, d.hdg, 240, 351) : d.p === 'tpod' && (d.st === 'oper' || d.st === 'unstow') ? k => scene(k, d) : null;
      if (picture) layPicture(c, q, 480, 480, picture);
      if (d.p !== 'dark') lay(c, q, 480, 480, k => PAGES[d.p](k, d, g.D));
      c.restore();
    },
    read: S => mpdSays(S, g.D),
  });
}

/* ============================================================
   THE UPFRONT CONTROL     ufc({ id, view, name, rear, rows, face, art })
   Six windows of twenty letters. In front the first and the last two have black glass and the three between
   are red; behind they are all red. `rows` gives the corners of each window, null for one that is not in the picture.
   ============================================================ */
export const UFC = {
  ufc: [[[1228, 200.5], [1711, 210], [1226, 235.5], [1704.5, 243]], [[1225, 265.5], [1698.5, 276], [1222, 298], [1692, 308]], [[1221.5, 327], [1685.5, 339], [1220, 358.5], [1679.5, 369]], [[1218.5, 388], [1673, 400], [1216, 415.5], [1668, 428]], [[1215, 445.5], [1661.5, 456.5], [1213, 472], [1655.5, 484]], [[1211.5, 500], [1650.5, 514], [1210, 525.5], [1645.5, 540]]],
  front: [null, [[719, -19], [1157, -19], [720, 12.5], [1156, 12.5]], [[720.5, 45], [1155, 45], [722, 74.5], [1153, 74.5]], [[726, 106], [1151.5, 106], [728, 135], [1150, 134.5]], [[730, 165], [1147.5, 165], [733, 192], [1145, 192]], [[734, 221.5], [1144, 221], [737, 248.5], [1143, 248]]],
  wufc: [[[776.5, 267.5], [1128, 241.5], [779, 293], [1130, 266]], [[780, 321], [1132, 295], [781.5, 349], [1134, 321.5]], [[784, 374], [1136, 347], [786, 403], [1138.5, 373]], [[787, 427.5], [1139, 400], [791, 456], [1143, 425]], [[791.5, 482], [1144, 451], [794, 506], [1146, 477]], [[796, 534], [1148, 504], [799, 560], [1150, 530]]],
  wfront: [[[1678, 872.5], [1978, 914], [1676.5, 889], [1976, 931]], [[1675.5, 910], [1975, 953.5], [1674, 927], [1973, 972]], [[1673, 948.5], [1972, 995], [1671.5, 966], [1970, 1013]], [[1670, 987.5], [1969, 1037], [1668.5, 1006], [1967, 1056]], [[1668, 1027.5], [1966, 1077], [1666, 1045], [1964, 1096]], [[1665, 1069], [1963, 1119], [1663.5, 1087], [1961, 1137]]],
};
/* Where the letters stood in the photo, for each window its corners top left, top right and bottom left: a little higher than its middle.
   In `front` they follow from the windows; of `wfront` the photo shows only two thirds, so there the right hand end is reckoned from the letters. */
const TYPED = {
  ufc: [[[1228, 201], [1707.8, 209.1], [1225.7, 229.2]], [[1224.6, 264.5], [1695.2, 274.3], [1221.9, 291.1]], [[1221.2, 325.5], [1682.4, 336.7], [1218.4, 352.1]], [[1217.7, 387.1], [1670.8, 399.6], [1215, 411]], [[1214, 444.3], [1659.2, 457.1], [1211.9, 468.6]], [[1211, 499.1], [1648.3, 513], [1208.4, 522.7]]],
  front: UFC.front.map(q => q && [q[0], q[1], [q[2][0], q[0][1] + (q[2][1] - q[0][1]) * .945]]),
  wufc: [[[773.1, 269.1], [1129, 241.3], [775, 293.3]], [[777.7, 322.4], [1133.4, 293.7], [779.9, 346.4]], [[782.9, 375.2], [1137.7, 345.9], [785.1, 399.6]], [[787.7, 430.2], [1141.7, 400.1], [789.8, 454]], [[792.2, 483.6], [1146, 452.1], [794.2, 507.8]], [[796.2, 536.6], [1149.8, 504], [798.5, 560.5]]],
  wfront: UFC.wfront.map(([a, b, l]) => [[a[0] - .9, a[1] - 1.1], [b[0] + 5.6, b[1]], [l[0] - .9, l[1] - 1.9]]),
};
/* the glass, and the letters as bright as each photo has them, or a little brighter */
const SHEET = ['7,8,8', '19,10,8', '19,10,8', '27,6,5', '6,7,7', '6,7,7'];                       // in front. Those behind have a cut-out of their glass
const TYPE = {
  ufc: ['136,138,139', '142,82,72', '144,82,72', '152,74,68', '136,138,139', '136,138,139'], front: ['122,123,125', '124,77,71', '126,79,73', '138,72,68', '122,123,125', '122,123,125'],
  wufc: ['133,118,120', '124,77,74', '124,79,75', '129,70,70', '127,117,119', '124,113,115'], wfront: ['140,121,123', '140,85,76', '140,85,77', '146,78,73', '138,121,122', '134,119,120'],
};
export function ufc(g) {
  const rows = g.rows || UFC[g.view], typed = g.typed || TYPED[g.view], inks = TYPE[g.view];
  return record(g, 'UPFRONT CONTROL', rows.filter(Boolean).flatMap(four), {
    data: S => ({ l: ufcLines(S, g.rear), dim: S.sw[g.rear ? 'wUfcPwr' : 'ufcPwr'] === 'mid' ? 1 : 0 }),
    draw(c, d, A) {
      /* the red glass is red without its light too (guide page 160): only the letters go */
      if (g.face) A.face(g.face); else rows.forEach((q, i) => { if (q) { path(c, four(q)); c.fillStyle = c.strokeStyle = `rgb(${SHEET[i]})`; c.lineWidth = 1.4; c.fill(); c.stroke(); } });
      if (!d.l) return;
      c.save(); c.lineCap = 'round'; c.globalAlpha = d.dim ? .55 : 1;
      typed.forEach((q, i) => {
        if (!q || !rows[i]) return;
        const [a, b, mid] = d.l[i], { at } = homography(q, 440, 31), k = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 440;
        c.beginPath(); type(c, at, a, 13.5); type(c, at, b, 13.5 + (20 - cells(b)) * CELL); if (mid) type(c, at, mid, 13.5 + Math.floor((20 - cells(mid)) / 2 + .5) * CELL);
        c.strokeStyle = `rgba(${inks[i]},.34)`; c.lineWidth = 3.9 * k; c.stroke();                                            // the glow
        c.strokeStyle = `rgb(${inks[i]})`; c.lineWidth = 2.25 * k; c.stroke();
      });
      c.restore();
    },
    read: S => ufcSays(S, g.rear),
  });
}

/* ============================================================
   THE HUD     hud({ id, view, name, corners, edge, face, art })
   Drawn in the pixels of the photo `hud`: 21.5 to a degree, the nose at 895, 414. `corners` lays the whole of that
   picture, 1920 by 1080, into another photo.
   ============================================================ */
export const HUD = {
  hud: { edge: [[330, 256], [645, 170], [1145, 172], [1436, 256], [1370, 582], [1348, 584], [1331, 738], [1150, 838], [1112, 830], [1040, 800], [940, 758], [905, 752], [862, 757], [760, 790], [655, 846], [620, 838], [470, 760], [432, 584], [404, 582]] },
  /* only what is low on the glass comes into this one, from the speed of sound to the bullseye */
  ufc: { corners: [[-362.9, -883.1], [2868.5, -883.1], [-362.9, 934.5], [2868.5, 934.5]], edge: [[952, 0], [954, 12], [985, 42], [1100, 66], [1330, 100], [1340, 72], [1375, 58], [1412, 72], [1422, 100], [1680, 104], [1800, 64], [1862, 20], [1866, 0]] },
};
function symbols(c, d, thick) {
  const T = { w: 6.4, h: 11, p: 8.8, ink: HUDGREEN, thick }, FAT = { ...T, w: 11, h: 17.5, p: 13, thick: thick * .95 };
  /* with the wheels down the boxes and the words stand lower, and the climb is added under the height */
  const PX = 21.5, NX = 895, NY = 414, LOW = d.gear ? 64 : 0, r = { ...T, align: 'right' }, l = { ...T, align: 'left' }, w = (s, x, y, o = T) => words(c, s, x, y, o);
  c.strokeStyle = c.fillStyle = HUDGREEN; c.lineWidth = 1.4; c.lineCap = c.lineJoin = 'round';
  /* the ladder, about where the nose points. It leans with the horizon, and what is under it has broken bars */
  if (d.att) {
    c.save(); c.beginPath(); c.rect(780, 270, 232, 480); c.clip(); c.translate(NX, NY); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * PX);
    for (let a = -30; a <= 45; a += 5) {
      const y = -a * PX; const q = NY + (y + d.pitch * PX) * Math.cos(d.bank * RAD); if (q < 278 || q > 742) continue;
      if (!a) { line(c, [-87, y + 5], [-87, y], [-9, y]); line(c, [9, y], [87, y], [87, y + 5]); continue; }
      const s = Math.abs(a), up = a > 0 ? 7 : -7;
      c.setLineDash(a < 0 ? [4, 4] : []); line(c, [-48, y], [-10, y + (a > 0 ? 4 : 0)]); line(c, [10, y + (a > 0 ? 4 : 0)], [48, y]); c.setLineDash([]); line(c, [-48, y], [-48, y + up]); line(c, [48, y], [48, y + up]); if (q < 318 || q > 356) { w(s, -54, y, r); w(s, 54, y, l); c.lineWidth = 1.4; }                 // no figure over the heading scale
    }
    c.restore();
    /* the heading, in tens */
    line(c, [799, 346], [990, 346]); line(c, [890, 357], [895, 350], [900, 357]);
    c.save(); c.beginPath(); c.rect(796, 322, 198, 26); c.clip();
    for (let t = Math.floor(d.hdg / 2) * 2 - 20; t <= d.hdg + 20; t += 2) { const x = NX + (t - d.hdg) * 5.4; line(c, [x, 346], [x, 343]); if (!(t % 10) && Math.abs(x - 895) < 88) w(String(on360(t) / 10).padStart(2, '0'), x, 334); }
    c.restore();
    const e = near(d.brg - d.hdg); if (Math.abs(e) < 18) { const x = NX + e * 5.4; line(c, [x, 347], [x, 355]); line(c, [x - 2, 355], [x + 2, 355]); w(String(d.brg).padStart(3, '0'), x, 366); }
    /* where the jet goes, not where it points */
    const fy = d.air ? Math.max(300, Math.min(735, NY + (d.pitch - d.fpa) * PX)) : NY - 19; { ring(c, NX, fy, 4); line(c, [NX - 9, fy], [NX - 4, fy]); line(c, [NX + 4, fy], [NX + 9, fy]); line(c, [NX, fy - 4], [NX, fy - 7]); }
  } else { w('OFF', NX, 334); line(c, [799, 346], [990, 346]); line(c, [890, 357], [895, 350], [900, 357]); }
  line(c, [883, 411], [887, 411], [891, 417], [895, 411], [899, 417], [903, 411], [907, 411]);                                                                 // the nose
  c.save(); c.translate(0, LOW);
  c.strokeRect(721, 400, 55, 23); w(d.ias, 767, 411.5, { ...FAT, align: 'right' }); w('\u03b1', 718, 432, { ...T, w: 19, h: 17 }); w(d.aoa, 772, 432, r);
  const th = Math.floor(d.alt / 1000), rest = d.alt % 1000; c.strokeRect(1018, 398.5, 56, 23); w(th ? String(rest).padStart(3, '0') : rest, 1068, 411, { ...r, w: 6.4, h: 12 }); if (th) w(th, 1040, 410.5, { ...FAT, align: 'right', p: 13, w: 10 });
  if (d.gear) { w('VV', 1027, 432, l); w(d.vv, 1088, 432, r); }
  c.restore();
  if (d.ra !== undefined) {                                                                                                     // the radar altimeter, in hundreds of feet: a scale that is wide at the bottom, and a bar beside it
    const Y = v => v > 10 ? 384 - (v - 10) * 3 : v > 5 ? 413 - (v - 5) * 5.8 : 560 - v * 29.4;
    for (const v of [15, 10, 5]) { line(c, [1096, Y(v)], [1106, Y(v)]); w(v, 1088, Y(v), r); } for (const v of [12.5, 7.5, 4, 3, 2, 1, 0]) line(c, [1100, Y(v)], [1106, Y(v)]);
    if (d.ra >= 10) { c.lineWidth = 2.6; line(c, [1108, Y(0)], [1108, Y(Math.min(15, d.ra / 100))]); c.lineWidth = 1.4; }
  }
  c.save(); c.translate(0, LOW);
  /* left: what is armed, the speed of sound, g */
  if (d.mode === 'aa') w(d.mrm && !d.msl ? 'MRM 0' : (d.mrm ? `A${d.msl}V` : 'S2M') + ' MS', 770, 543, r);
  if (d.air) { w(d.mach, 770, 559, r); w(d.g + ' 9.0G', 770, 574, r); }
  /* right: where to */
  const block = d.mode === 'aa' && d.rng !== undefined ? [d.up + '   H', 'R ' + d.rng.toFixed(1), d.time] : d.trel || d.timpct ? ['TGT', 'G ' + d.rng.toFixed(1), d.trel ? d.trel + ' TREL' : d.timpct + ' TIMPCT', 'AUTO SYSG'] : [d.ins ? d.ins.replace(' ', '  ') : d.air ? 'NAV   ' + d.str : '', `N  ${d.nm.toFixed(1)}`, d.air ? d.ttg + ' E' : ''];
  block.forEach((s, i) => w(s, 1016, 543 + i * 15, l)); w(d.bull, 1016, 615, l);
  c.restore();
  if (d.mode !== 'aa') {                                                                                                      // the bank scale
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const s = Math.sin(a * RAD), k = Math.cos(a * RAD), n = a % 30 ? 8 : 13; line(c, [893 + s * 108, 497 + k * 108], [893 + s * (108 + n), 497 + k * (108 + n)]); }
    if (d.att) { c.save(); c.translate(893, 497); c.rotate(-d.bank * RAD); path(c, [[0, 105], [-6, 91], [6, 91]]); c.stroke(); c.restore(); }
  }
  if (d.mode === 'ag') { ring(c, NX, 508, 30); for (let a = 0; a < 360; a += 30) line(c, ...[30, a % 90 ? 34 : 37].map(q => [NX + Math.sin(a * RAD) * q, 508 - Math.cos(a * RAD) * q])); c.fillRect(NX - 1.5, 506.5, 3, 3);
    if (d.asl !== undefined) { const x = NX + Math.max(-7, Math.min(7, near(d.asl))) * PX; line(c, [x, 300], [x, 700]); path(c, [[x, 672], [x - 7, 681], [x, 690], [x + 7, 681]]); c.stroke(); if (d.cue !== null) { c.lineWidth = 2.4; line(c, [x - 13, 508 - d.cue * PX], [x + 13, 508 - d.cue * PX]); c.lineWidth = 1.4; } } }
  if (d.mode === 'aa' && d.rng === undefined && d.arm && d.mrm && d.msl && d.att) for (let a = 1; a < 360; a += 22.5) ring(c, NX, 412, 129, a, a + 10);                              // no lock: what the missile itself would see, six degrees round the nose (guide page 742)
  if (d.mode === 'aa' && d.rng !== undefined) {
    const Q = 104, x = NX + Math.max(-8, Math.min(8, near(d.tgt[0]))) * PX, y = NY + 60, big = v => 640 - v / d.scale * 250;
    c.strokeRect(x - 15, y - 15, 30, 30); if (d.shoot) star(c, x, y + 28, 8);
    c.setLineDash([22, 12]); ring(c, NX, 480, Q); c.setLineDash([]); c.beginPath(); c.arc(NX + d.dot[0] * Q, 480 - d.dot[1] * Q, 3, 0, 7); c.fill(); line(c, [NX, 480 + Q], [NX, 480 + Q + 15]);                              // the line outside the circle: he comes towards you
    line(c, [998, big(0)], [998, big(d.scale)]); w(d.scale, 998, big(d.scale) - 11); w(d.scale / 2, 1008, big(d.scale / 2) - 1, { ...l }); for (const v of [.25, .5, .75, 1]) line(c, [993, big(d.scale * v)], [1003, big(d.scale * v)]);
    if (d.rng <= d.scale) { line(c, [988, big(d.rng) - 5], [996, big(d.rng)], [988, big(d.rng) + 5]); w(d.vc, 982, big(d.rng), r); } c.lineWidth = 1.4; if (d.scale < 80) zone(c, 998, v => v > d.scale ? -99 : big(v), -1);
  }
}
export function hud(g) {
  const s = { ...HUD[g.view], ...g };
  return record(g, 'HUD', s.edge, {
    data: hudPicture,
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face);
      if (d.on) { path(c, s.edge); c.clip(); const z = c.getTransform().a;
        /* a faint dark edge, and seen small a little more weight. DCS has neither, but there one sits closer to it, and the clouds move */
        c.globalAlpha = d.dim ? .55 : 1; c.shadowColor = z < 1.5 ? 'rgba(4,34,28,.95)' : 'rgba(4,38,30,.65)'; c.shadowBlur = z < 1.5 ? 3 : 2.2 * z;
        if (s.corners) lay(c, s.corners, W, H, k => symbols(k, d, 1.6)); else symbols(c, d, z < 1.5 ? 1.95 : 1.6); }
      c.restore();
    },
    read: hudSays,
  });
}

/* ============================================================
   THE ENGINE MONITOR     engMon({ id, view, name, corners, face, art })
   The sheet is 320 by 260 with its corners cut off. On the starter's power there is only RPM and TEMP. Where everything
   stands was read off the photo `monitor`, laid flat; in `front` it stands a little further left and higher. The view
   `engpanel`, which shows only the lower end, has the photo's own scales and draws figures and pointers like these.
   ============================================================ */
export const ENGMON = { monitor: [[437, 308.5], [749.5, 256], [478, 568], [777, 512]], front: [[1370, 780], [1556, 780], [1362, 936], [1548, 937]] };
/* figures, words, and by how much the writing is off */
const ENGINK = { monitor: ['rgb(219,220,218)', 'rgb(202,203,200)', 0, 0], front: ['rgb(148,152,150)', 'rgb(116,121,119)', -2.2, -.9] };
const SEG = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };
const ON = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'fabc', 'abcdefg', 'abcdfg'];
function digits(c, n, right, y) {                                         // `right` is the middle of the last bar on the right
  c.lineWidth = 3.3; c.lineCap = 'butt'; c.beginPath();
  [...String(n)].reverse().forEach((ch, i) => { for (const s of ON[ch] || '') { const [a, b, e, f] = SEG[s], X = right - 14.4 - i * 22.9, Y = y - 12.1, gx = a === e ? 0 : .7, gy = b === f ? 0 : .8;       // a hair of dark between the bars
    c.moveTo(X + a * 14.4 + gx, Y + b * 12.1 + gy); c.lineTo(X + e * 14.4 - gx, Y + f * 12.1 - gy); } });
  c.stroke();
}
export function engMon(g) {
  const q = g.corners || ENGMON[g.view], m = homography(q, 320, 260), edge = [[33, 0], [289, 0], [320, 28], [320, 232], [289, 260], [34, 260], [0, 233], [0, 30]].map(p => m.at(...p)), [ink, dull, dx, dy] = ENGINK[g.view];
  return record(g, 'ENGINE MONITOR', edge, {
    data: engPicture,
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face); else { path(c, edge); c.fillStyle = 'rgb(3,3,3)'; c.fill(); }
      if (d.on) lay(c, q, 320, 260, k => {
        const w = (s, x, y, px = 12) => print(k, s, x, y, px, dull);
        k.translate(dx, dy);
        w('L', 73.4, 9.4); w('R', 235.4, 8.8); w('ENGINE', 153.4, 9); w('RPM %', 154.5, 38.4); w('TEMP \u00b0C', 154.3, 67.5);
        if (d.on > 1) { w('FF', 154.5, 96.6); w('PPH', 154.5, 106.9); w('NOZ', 154.7, 145.2); w('POS', 154.6, 155.7); w('%', 154.7, 166); w('OIL PSI', 154.3, 223.6); }
        for (const [s, x, y] of [['L', 0, 0], ['R', 165.3, -1.2]]) {
          k.strokeStyle = ink; digits(k, d['rpm' + s], 97.4 + x, 32); digits(k, d['temp' + s], x ? 285.6 : 97.4, 66.9);
          if (d.on < 2) continue;
          digits(k, d['ff' + s], x ? 308.8 : 120.1, 101.9); digits(k, d['oil' + s], 97.2 + x, 225.7);
          const cx = 35.1 + x, cy = 127.5 + y, at = (v, r, o = 0) => { const a = (2 + v * .89) * RAD; return [cx + Math.cos(a) * r - Math.sin(a) * o, cy + Math.sin(a) * r + Math.cos(a) * o]; }, n = d['noz' + s];
          k.strokeStyle = dull; k.lineCap = 'butt'; k.lineWidth = 2; for (let v = 0; v <= 100; v += 10) line(k, at(v, 67), at(v, v === 50 ? 77 : 74.3));
          w('0', 114.7 + x, 131.4 + y, 8.8); w('50', 97 + x, 185.3 + y, 8.8); w('100', 35.2 + x, 207.6 + y, 8.8);
          k.fillStyle = ink; solid(k, at(n, 17, -.5), at(n, 58, -1.4), at(n, 63, -1.3), at(n, 65, -.4), at(n, 65, .4), at(n, 63, 1.3), at(n, 58, 1.4), at(n, 17, .5));
        }
      }, 3);
      c.restore();
    },
    read: engSays,
  });
}

/* ============================================================
   LAMPS WITH WORDS     caps({ id, view, name, items:[{ k, w, q, kind, ink, at }], none, says, face, art })
   `k` is a lamp in S.caution and q the corners of its cap. kind `word`: the letters light, on black glass. `red`: the
   whole cap lights and the letters stay dark. `fire`: the same, behind a frame of four panes. The letters never get wider
   than the cap, and the cap is painted under them, so nothing that is printed there shows through. `wipe` paints the dark cap too,
   where the photo has it lit.
   ============================================================ */
const box = (x, y, X, Y) => [[x, y], [X, y], [x, Y], [X, Y]];
export function caps(g) {
  const items = g.items;
  return record(g, 'LIGHTS', items.flatMap(i => four(i.q)), {
    data: S => ({ on: items.map(i => S.caution[i.k] && (!i.when || i.when(S)) ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      items.forEach((it, i) => {
        const on = d.on[i] === '1', q = it.q, wide = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), high = Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1]), sh = 100, sw = sh * wide / high;
        if (!on && (!it.wipe || g.face)) return;
        const ink = it.ink || AMBER, l = it.w.split('|');
        lay(c, q, sw, sh, k => {
          const paint = () => {
            if (it.kind === 'red' || it.kind === 'fire') { const f = k.createRadialGradient(sw / 2, 50, 4, sw / 2, 50, Math.max(sw, sh) * .62); f.addColorStop(0, '#ff5a12'); f.addColorStop(.55, RED); f.addColorStop(1, '#d80c04'); k.fillStyle = f; }
            else k.fillStyle = it.glass || 'rgb(6,7,7)';
            k.fillRect(0, 0, sw, sh);
          };
          k.save();
          if (it.kind === 'fire') { k.beginPath(); for (const x of [0, sw * .53]) for (const y of [0, sh * .53]) k.rect(x, y, sw * .47, sh * .47); k.clip(); }
          paint();
          if (on) {
            const h = Math.min(sh / l.length * .6, 42), dark = it.kind === 'red' || it.kind === 'fire';
            if (!dark) { k.shadowColor = ink; k.shadowBlur = 3; }
            l.forEach((t, n) => words(k, t, sw / 2, (n + .5) * sh / l.length + (l.length > 1 ? (n ? -1 : 1) * sh * .03 : 0), { w: h * .58, h, p: h * .82, ink: dark ? '#2a0502' : ink, thick: h * .13, wide: sw * .88 }));
          }
          k.restore();
        }, 1);
      });
    },
    read: g.says || (S => items.filter(i => S.caution[i.k]).map(i => i.says || i.w.replace('|', ' ')).join(', ') || g.none || 'all dark'),
  });
}
/* a sheet of `cols` by `rows` equal cells, `w` by `h` with a gap between: the corners of each */
const grid = (q, cols, rows, w, h, gx, gy) => { const m = homography(q, cols * (w + gx) - gx, rows * (h + gy) - gy); return (u, v) => { const x = u * (w + gx), y = v * (h + gy); return box(x, y, x + w, y + h).map(p => m.at(...p)); }; };
const COLOURS = { green: CAPGREEN, orange: ORANGE };

/* the pilot's caution panel, two across and ten down */
export const CAUTION = { monitor: [[1259, 404.5], [1424, 400.5], [1262, 681.5], [1421, 678.5]], right: [[402, 164], [535.5, 116.5], [453, 404], [576, 356.5]], engpanel: [[1066.2, -141.2], [1265.2, -162], [1067.2, 203.5], [1253, 181.2]] };
export const cautionPanel = g => { const at = grid(g.corners || CAUTION[g.view], 2, 10, 76, 21.5, 14, 7.2);
  return caps({ name: 'CAUTION PANEL', says: panelSays, ...g, items: PANEL.map(([k, w, ink]) => ({ k, w, ink: COLOURS[ink] })).map((i, n) => ({ ...i, q: at(n % 2, Math.floor(n / 2)) })).filter(i => i.q[2][1] > 4) }); };       // what is above the picture is left out

/* the warning lights at the upper right, and the pair under them */
const RED5 = { front: [[1275, 52, 1314, 73], [1275, 76, 1314, 97], [1326, 52, 1368, 98], [1376, 52, 1418, 98], [1428, 52, 1469, 98], [1478, 52, 1518, 98]].map(b => box(...b)),
  hud: [null, null, [[1301, 1041.5], [1337, 1041.5], [1294, 1092], [1339, 1090]], [[1344, 1041], [1387, 1040], [1346, 1089], [1391, 1088]], [[1396, 1039], [1439, 1038.5], [1398, 1088], [1442, 1087]], [[1446, 1038], [1488.5, 1037], [1448, 1087], [1492, 1086]]],
  ufc: [null, null, box(1804, 318, 1847, 363), box(1860, 319, 1904, 364), null, null] };
const PAIR = { front: [box(1746, 349, 1784, 388), box(1791, 348, 1829, 388)] };
export const warnLts = g => { const q = g.quads || RED5[g.view], pair = g.pair || PAIR[g.view] || [];
  return caps({ name: 'WARNING LIGHTS', says: warnSays, ...g, items: [...WARN.map(([k, w], i) => ({ k, w, kind: 'red', q: q[i] })), { k: 'laserArmed', w: 'LASER|ARMED', ink: '#ff5a1e', q: pair[0] }, { k: 'apLt', w: 'A/P', ink: CAPGREEN, q: pair[1] }].filter(i => i.q) }); };
/* the fire lights by the test switch: gearbox, the two engines, and the skin round the burners */
export const FIRELTS = {
  front: [[[44, 436], [95, 436], [47, 480], [97, 480]], [[7, 519], [56, 519], [12, 562], [60, 562]], [[93, 519], [142, 519], [97, 562], [145, 562]], [[23, 581], [76, 581], [25, 602.5], [77, 602.5]], [[106, 581], [159, 581], [106, 602.5], [160, 602.5]]],
  ufc: [[[446, 669], [495, 671], [447, 713], [496, 715]], [[403, 750], [451, 752], [404, 794], [451, 796]], [[489, 753], [532, 756], [490, 797], [532, 799]], [[407, 811], [459, 814], [406, 835], [459, 838]], [[489, 815], [542, 818], [488, 839], [541, 841]]],
};
export const fireLts = g => caps({ name: 'FIRE LIGHTS', says: fireSays, ...g, items: FIRE.map(([k], i) => ({ k, w: i < 3 ? 'FIRE|PUSH' : 'LR'[i - 3] + '|BURN THRU', kind: i < 3 ? 'fire' : 'red', q: (g.quads || FIRELTS[g.view])[i] })) });
/* MASTER CAUTION and EMIS LMT, upper left */
export const MASTER = { front: [[[510, 54], [569, 54], [512, 99], [569, 97.5]], [[399, 55], [457, 54.5], [400, 81], [459, 80.5]]], ufc: [[[935, 299], [999, 301], [936, 344], [998, 346]], [[824, 292], [883, 292.5], [824, 321], [882, 323]]], hud: [[[435, 1064.5], [499, 1062.5], [433, 1110], [498, 1108]], [[318, 1062.5], [379, 1060.5], [317, 1091], [378, 1089]]] };
export const masterCau = g => { const q = g.quads || MASTER[g.view]; return caps({ name: 'MASTER CAUTION LIGHT', none: 'dark', ...g, items: [{ k: 'masterCaution', w: 'MASTER|CAUTION', q: q[0], ink: '#ffbc2a' }, { k: 'emisLmt', w: 'EMIS LMT', q: q[1], ink: '#ffbc2a' }] }); };
/* the four master mode buttons under the HUD's controls, and the box in the back that repeats them */
export const MODELTS = { front: [box(826, 584, 864, 600), box(896, 584, 933, 600), box(962, 584, 998, 600), box(1028, 584, 1065, 600)], ufc: [[[1252, 864], [1289, 865.5], [1250, 881], [1287, 883]], [[1326, 868], [1363, 870], [1323, 886], [1362, 888]], [[1398, 871], [1434, 873], [1396, 889], [1433, 891]], [[1471, 875], [1507, 877], [1467, 893], [1505, 895]]], wfront: [box(640, 903.5, 667, 911.5), box(641, 916, 667, 923.5), box(641, 928.5, 667, 936), box(641.5, 941, 667, 948.5)] };
/* What is lit on them is small, warm, and a plain sans: letters so high, so far apart, so bright, and how far under the middle of the cap. A/A was
   lit in every photo. `face` is a cut-out of its dark cap, or in `front` the cap itself is one, that sinks: tools/parts/f15e/front.json */
const MODEWORD = { front: [9, .9, 'rgb(255,238,206)', 'rgba(255,170,80,.55)', .6, 2.2], ufc: [9.4, .7, 'rgb(255,243,222)', 'rgba(255,190,110,.5)', 2.4, 2.4], wfront: [6.4, .75, 'rgb(168,126,98)', 'rgba(150,70,24,.55)', .2, .5] };
const modes = (g, name) => { const q = g.quads || MODELTS[g.view], [px, gap, ink, glow, dx, dy] = MODEWORD[g.view], base = caps({ name, none: 'dark', ...g, items: MODES.map(([k, w], i) => ({ k, w, q: q[i] })) });
  return { ...base, draw(c, d, A) {
    if (g.face) A.face(g.face);
    MODES.forEach(([, w], i) => { if (d.on[i] !== '1') return; const [a, b, e] = q[i], [X, Y] = [0, 1].map(n => (b[n] + e[n]) / 2);
      c.save(); c.translate(X + dx, Y + dy); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); c.shadowColor = glow; c.shadowBlur = 2 * c.getTransform().a; print(c, w, 0, 0, px, ink, { gap, bold: g.view !== 'wfront' }); c.restore(); });
  } }; };
export const modeLts = g => modes(g, 'MASTER MODE LIGHTS');
export const wModeLts = g => modes(g, 'MASTER MODE LIGHTS, REAR');
/* the three FAIL lights beside the rear jammer switches */
export const FAILLTS = { wright: [[[1278.5, 745], [1316, 761], [1253, 812.5], [1289, 827]], [[1313, 658], [1351, 672], [1287, 720], [1324, 735]], [[1346, 575], [1383, 588], [1322, 633], [1358, 649]]].map(([a, b, e, f]) => [e, a, f, b]),
  woxy: [[[988, 981], [1070, 960], [1001, 1017], [1082, 998]], [[1096, 951], [1177, 930], [1108, 988], [1189, 966]], [[1201, 918], [1279, 899], [1215, 955], [1293, 934]]] };
/* The letters are printed on the dark caps, and the lamp lights those: a plain narrow sans, half as wide as the cap. So they are drawn where
   the photos have them, on a cap of 600 by 333. */
const FAIL = [[[222, 95], [160, 95], [160, 230]], [[160, 156], [214, 156]], [[261, 240], [308, 95], [353, 240]], [[280, 188], [336, 188]], [[376, 95], [376, 230]], [[411, 95], [411, 230], [478, 230]]];
export function failLts(g) {
  const quads = g.quads || FAILLTS[g.view], letters = c => { c.beginPath(); FAIL.forEach(l => l.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y))); };
  return { ...caps({ name: 'FAIL LIGHTS', none: 'all dark', ...g, items: quads.map((q, i) => ({ k: 'wFail', w: 'FAIL', says: ['ICS', 'RWR', 'EWWS'][i] + ' FAIL', q })) }),
    draw(c, d) { quads.forEach((q, i) => {
      if (d.on[i] !== '1') return;
      c.save(); path(c, four(q)); c.fillStyle = 'rgb(6,7,7)'; c.fill(); c.clip(); c.transform(...homography(q, 600, 333).lie(300, 166));
      c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 3; letters(c);
      c.strokeStyle = 'rgba(255,200,30,.05)'; for (const w of [70, 54, 40, 30]) { c.lineWidth = w; c.stroke(); }                         // the glow round them
      c.beginPath(); c.rect(0, 84, 600, 152); c.clip();                                                                              // the feet of the A are cut level
      letters(c); c.strokeStyle = AMBER; c.lineWidth = 17; c.stroke(); c.restore();
    }); } };
}
/* the strip over the back seat's displays: eight red, MASTER CAUTION, and eighteen more */
export const REARSTRIP = { wfront: { red: [[668.5, 331.5], [862.5, 330], [670, 367], [862.5, 366.5]], master: [[890, 336], [916, 336], [890.5, 359.5], [915.5, 359]], rest: [[945.5, 330], [1384, 327.5], [946, 365], [1384, 361.5]] } };
export const strip = g => { const s = { ...REARSTRIP[g.view], ...g }, a = grid(s.red, 4, 2, 43.5, 15.5, 6.5, 4), b = grid(s.rest, 9, 2, 42.7, 14.8, 6.9, 5);
  return caps({ name: 'WARNING AND CAUTION STRIP', says: stripSays, ...g, items: [...STRIP.red.map(([k, w], i) => ({ k, w, kind: 'red', q: a(i % 4, i >> 2) })), { k: 'wMasterC', w: 'MASTER|CAUTION', q: s.master, ink: ORANGE }, ...STRIP.rest.map(([k, w, ink], i) => ({ k, w, ink: COLOURS[ink], q: b(i % 9, Math.floor(i / 9)) }))] }); };

/* ---------------- gear and flaps ----------------
   three green words and FLAP, amber above while they move and green below once they are down. The handle glows while the gear is not
   where it is: `handle` gives the middle of the knob and its half width and height, with the handle down and up */
export const GEARLTS = {
  gear: { quads: [[[1228, 609], [1267, 631], [1226, 635], [1265, 656]], [[1201, 634], [1240, 653], [1199, 656], [1238, 674]], [[1252, 658], [1292, 676], [1250, 680], [1291, 698]]], flap: [[[1027, 577], [1097, 594], [1025, 609], [1095, 625]], [[1025, 616], [1095, 632], [1022, 647], [1092, 663]]], handle: { down: [1140, 830, 68, 73], up: [1168, 738, 66, 70] }, wipe: true },
  front: { quads: [box(141, 1010, 178, 1025), box(122, 1032, 159, 1047), box(167, 1032, 205, 1047)], wipe: true },
  fuel: { quads: [[[1400, 285], [1431, 311], [1398, 300], [1427, 327]], [[1374, 302], [1404, 329], [1371, 317], [1401, 345]], [[1415, 333], [1445, 361], [1411, 349], [1441, 377]]], flap: [[[1229, 195], [1287, 221], [1224, 222], [1282, 248]], [[1223, 229], [1281, 255], [1218, 254], [1275, 281]]], handle: { down: [1297, 446, 68, 74], up: [1326, 349, 68, 74] } },
};
export function gearLts(g) {
  const s = { ...GEARLTS[g.view], ...g }, words3 = ['NOSE', 'LEFT', 'RIGHT'], lampOf = ['gearN', 'gearL', 'gearR'], green = '#1fe04a';
  const items = [...s.quads.map((q, i) => ({ k: lampOf[i], w: words3[i], q, ink: green, wipe: s.wipe, when: i === 1 && g.view === 'fuel' ? S => S.sw.gearHandle === 'down' : null })),                     // up, the handle stands in front of LEFT in that photo
    ...(s.flap ? [{ k: 'flapMove', w: 'FLAP', q: s.flap[0], ink: '#ffc928', says: 'FLAP amber' }, { k: 'flapDown', w: 'FLAP', q: s.flap[1], ink: green, wipe: s.wipe, says: 'FLAP green' }] : [])].filter(i => i.q);
  const base = caps({ ...g, items }), h = s.handle && Object.values(s.handle).flatMap(([x, y, a, b]) => [[x - a, y - b], [x + a, y + b]]);
  return record(g, 'GEAR AND FLAP LIGHTS', [...items.flatMap(i => four(i.q)), ...(h || [])], {
    data: S => ({ ...base.data(S), at: s.handle && S.caution.gearRed ? S.sw.gearHandle : '' }),
    draw(c, d, A) {
      base.draw(c, d, A);
      if (!d.at) return;
      const [x, y, a, b] = s.handle[d.at];
      c.save(); c.translate(x, y); c.rotate(18 * RAD); c.scale(a, b); const f = c.createRadialGradient(-.1, 0, .05, 0, 0, 1); f.addColorStop(0, 'rgba(255,60,50,.82)'); f.addColorStop(.6, 'rgba(255,16,16,.72)'); f.addColorStop(.88, 'rgba(240,8,8,.5)'); f.addColorStop(1, 'rgba(230,10,10,0)');
      c.fillStyle = f; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    },
    read: S => [['gearN', 'NOSE'], ['gearL', 'LEFT'], ['gearR', 'RIGHT'], ['flapMove', 'FLAP amber'], ['flapDown', 'FLAP green'], ['gearRed', 'red light in the handle']].filter(([k]) => S.caution[k]).map(([, w]) => w).join(', ') || 'all dark',
  });
}

/* ---------------- a round lens ----------------  lens({ id, view, name, items:LENS.… })  at: the middle of the glass, half its width and height, lean.
   Lit, the glass goes green in its steel ring and the photo's shine comes through (guide page 183) */
export const LENS = {
  ready_engpanel: [{ k: 'jfsReadyLt', w: 'READY', at: [1352, 855.5, 24, 19, 12] }], ready_right: [{ k: 'jfsReadyLt', w: 'READY', at: [807, 809.4, 13.4, 11, 10] }], trim_fuel: [{ k: 'toTrimLt', w: 'T/O TRIM', at: [1006.2, 804.6, 15.6, 14, 0] }],
};
export function lens(g) {
  return record(g, 'LIGHT', g.items.flatMap(({ at: [x, y, a, b] }) => [[x - a * 1.7, y - b * 1.7], [x + a * 1.7, y + b * 1.7]]), {
    data: S => ({ on: g.items.map(i => S.caution[i.k] ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      g.items.forEach(({ at: [x, y, a, b, turn] }, i) => {
        if (d.on[i] !== '1') return;
        c.save(); c.translate(x, y); c.rotate(turn * RAD); c.scale(a, b);
        const round = (r, stops, u = 0, v = 0) => { const f = c.createRadialGradient(u, v, 0, 0, 0, r); stops.forEach(([at, ink]) => f.addColorStop(at, ink)); c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
        round(1.67, [[.5, 'rgba(40,230,140,.34)'], [.8, 'rgba(40,230,140,.14)'], [1, 'rgba(40,230,140,0)']]);
        round(1, [[0, 'rgba(206,255,232,.94)'], [.22, 'rgba(110,244,178,.9)'], [.55, 'rgba(42,208,130,.86)'], [.9, 'rgba(20,150,92,.86)'], [1, 'rgba(18,120,76,0)']], -.22, -.26);
        c.restore();
      });
    },
    read: S => g.items.filter(i => S.caution[i.k]).map(i => i.w + ' lit').join(', ') || 'dark',
  });
}

/* ============================================================
   THE COUNTERS OF THE FUEL GAUGE     fuelDrums({ id, view, name, windows, flag, face, art })
   White figures on little wheels. Without power they stand at nought and a red OFF flag comes down beside TOTAL LBS.
   `back` is the colour of the wheels, `ink` of the figures, `red` of the flag.
   ============================================================ */
export const FUEL = {
  monitor: { back: [40, 47, 49], ink: 'rgb(228,231,228)', total: [[922.8, 342], [996.6, 329.2], [924.4, 366], [998.2, 353.8]], left: [[883.2, 414.6], [933.3, 406.6], [884.8, 437.6], [935, 429.8]], right: [[996.3, 393.8], [1045.4, 386], [997.6, 416.4], [1047.2, 408.4]], flag: [[877, 345], [895, 342], [883, 386], [901, 382]] },
  front: { red: 'rgb(158,31,17)', back: [15, 17, 19], ink: 'rgb(158,162,160)', total: [[1651, 848], [1699, 848], [1651, 864.5], [1699, 864.5]], left: [[1619.5, 889], [1652, 889], [1619.5, 904], [1652, 904]], right: [[1692, 888.5], [1724.5, 888.5], [1692, 903.5], [1724.5, 903.5]], flag: box(1624, 848, 1635, 872) },
  right: { back: [22, 28, 31], ink: 'rgb(208,212,212)', total: [[111.6, 201.6], [170.4, 168.6], [119.4, 222], [178, 189.4]], left: [[98, 284], [134, 261], [104, 302], [141, 279.5]], right: [[181, 229.3], [218.5, 207.3], [187.5, 248.3], [224.8, 227]], flag: [[83, 219.5], [93.5, 213.2], [94.5, 251], [105, 244.7]] },          // the flag hangs over the L of LEFT, as on page 177
  wfront: { back: [12, 12, 12], ink: 'rgb(150,151,149)', total: box(1238.5, 944, 1265.5, 954) }, wufc: { back: [11, 12, 13], ink: 'rgb(160,163,162)', total: [[178.5, 526.5], [219, 517.5], [183, 541.5], [222.5, 532.5]] },
};
export function fuelDrums(g) {
  const s = { ...FUEL[g.view], ...g }, list = [['total', 5], ['left', 4], ['right', 4]].filter(([k]) => s[k]);
  return record(g, 'FUEL COUNTERS', [...list.flatMap(([k]) => four(s[k])), ...(s.flag ? four(s.flag) : [])], {
    data: S => { const d = fuelPicture(S); return { on: d.on, total: d.total, left: d.left, right: d.right }; },
    smooth: { total: 3, left: 3, right: 3 },
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      for (const [k, n] of list) {
        const v = d[k], shade = (by, a = 1) => `rgba(${s.back.map(q => Math.round(q * by))},${a})`;
        c.save(); path(c, four(s[k])); c.clip(); c.fillStyle = shade(1); c.fillRect(0, 0, W, H);
        /* The hundreds roll, and what stands before them is carried over with their nine: a thousand turns with the last hundred, ten thousand with that. The last two wheels always show noughts */
        lay(c, s[k], n * 14, 24, q => { for (let i = 0; i < n; i++) { const p = n - 1 - i, x = i * 14 + 7, unit = 10 ** p, turn = v / unit, at = p < 2 ? 0 : p === 2 ? turn : Math.floor(turn + 1e-6) + Math.max(0, 1 - (1 - turn % 1) * unit / 100) * (turn % 1 < 1 - 1e-6 ? 1 : 0);
          q.fillStyle = shade(i % 2 ? 1.3 : 1.12); q.fillRect(i * 14, 0, 14, 24);
          for (const o of [-1, 0, 1, 2]) { const f = Math.floor(at) + o, y = 12 + (at - f) * 21, N = (f % 10 + 10) % 10; if (y < -11 || y > 35) continue;
            if (p === 4 && !N) { q.fillStyle = s.ink; for (const e of [-7, 0, 7]) solid(q, [x - 5, y + e - 5], [x + 5, y + e + 1], [x + 5, y + e + 4.6], [x - 5, y + e - 1.4]); }                        // a striped cell below ten thousand
            else figure(q, N, x, y, 8.4, 16.6, s.ink, 2.15); } }
          const g = q.createLinearGradient(0, 0, 0, 24); for (const [e, a] of [[0, .55], [.2, 0], [.8, 0], [1, .55]]) g.addColorStop(e, shade(.4, a)); q.fillStyle = g; q.fillRect(0, 0, n * 14, 24); }, 1);                    // round: darker where they turn away
        c.restore();
      }
      if (s.flag && !d.on) lay(c, s.flag, 20, 44, q => { q.fillStyle = s.red || '#c3230f'; q.fillRect(0, 0, 20, 44); ['O', 'F', 'F'].forEach((t, i) => words(q, t, 10, 8 + i * 14, { w: 7, h: 10.5, ink: '#f4e9e4', thick: 1.8, plain: true })); }, 1);
    },
    read: fuelSays,
  });
}
