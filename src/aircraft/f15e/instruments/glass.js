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
import { CHAFF, FIRE, FLARES, LAW, MODES, PANEL, RANGE, ROUNDS, STRIP, WARN, engPicture, engSays, fireSays, fuelPicture, fuelSays, hudPicture, hudSays, mpdPicture, mpdSays, panelSays, stripSays, ufcLines, ufcSays, warnSays } from '../systems.js';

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
  '-': '1333', '\u2014': '0343', '+': '0343 2125', '/': '0640', '.': '2526', ',': '2516', ':': '2122 2425', '\u00b0': '1020211110', '*': '2125 0244 0442', "'": '2021', '%': '0640 0010110100 3545463635', '\u03b1': '42342515040312223445', '|': '2026', '(': '30212536', ')': '10212516',
};
/* the upfront control's letters: bars, all as wide as their cell and all with corners */
const BARS = {
  A: '06004046 0343', B: '0040460600 0343', C: '40000646', D: '00404606 2026', E: '40000646 0323', F: '400006 0323', G: '400006464323', H: '0006 4046 0343', I: '0040 2026 0646', J: '40460604', K: '0006 0340 0346', L: '000646', M: '0600234046', N: '06004640', O: '0040460600',
  P: '0600404303', Q: '0040460600 2346', R: '0600404303 2346', S: '400003434606', T: '0040 2026', U: '00064640', V: '000640', W: '0006234640', X: '0046 4006', Y: '0023 4023 2326', Z: '00400646',
  0: '0040460600 4006', 1: '4046', 2: '004043030646', 3: '00404606 1343', 4: '000343 4046', 5: '400003434606', 6: '4000064643 0343', 7: '004046', 8: '0040460600 0343', 9: '4303004046 4606',
  '-': '0343', '/': '4006', "'": '2021', '*': '2026 0343 0145 4105', '+': '2125 0343',
};
const MARKS = '.\u00b0';                                                          // the point, and the one for degrees, stand between two cells
/* x, y is the middle of the first letter, or of the word, or of the last one; w and h of a letter and p from one to the next.
   `box` draws a box round the word, `on` fills one behind it */
function words(c, s, x, y, { w = 5.8, h = 11, p = w * 1.41, ink = GREEN, align = 'center', thick = h * .14, box, on, wide, plain, set = STROKES } = {}) {
  s = String(s);
  if (wide && p * s.length > wide) { const k = wide / (p * s.length); w *= k; p *= k; }
  const x0 = align === 'left' ? x : align === 'right' ? x - p * (s.length - 1) : x - p * (s.length - 1) / 2;
  if (on) { c.fillStyle = on; c.fillRect(x0 - p * .75, y - h * .8, p * (s.length + .5), h * 1.6); }
  c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  let i = 0;
  for (const ch of s) {
    if (set === BARS && MARKS.includes(ch)) { const X = x0 + (i - .5) * p; c.rect(X - w * .03, y + h * (ch === '.' ? .42 : -.44), w * .06, h * .06); continue; }                      // they have no cell of their own
    const X = x0 + i++ * p - w / 2, Y = y - h / 2;
    for (const run of ((plain && ch === '0' ? set.O : set[ch]) || '').split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6);
  }
  c.stroke();
  if (box) c.strokeRect(x0 - p * .75, y - h * .8, p * (s.length + .5), h * 1.6);
}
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

/* A plain map of nowhere in particular, drawn here: hills, a river to the sea, roads, towns. It turns with the nose. */
const speck = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const blob = (c, x, y, r, n, seed) => {                                        // a round shape with a wobbly edge
  const p = Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, q = r * (.72 + .46 * speck(seed + i)); return [x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q]; }), mid = (i, j) => [(p[i % n][0] + p[j % n][0]) / 2, (p[i % n][1] + p[j % n][1]) / 2];
  c.beginPath(); c.moveTo(...mid(n - 1, 0)); for (let i = 0; i < n; i++) c.quadraticCurveTo(...p[i], ...mid(i, i + 1)); c.closePath();
};
const HILLS = [[-190, -210, 130, 20], [160, -270, 150, 60], [330, -40, 110, 90], [-330, 40, 100, 130], [30, -450, 120, 170], [-440, -260, 120, 210], [420, -330, 110, 250], [-60, -300, 80, 280], [250, -180, 70, 300], [-150, -90, 60, 320]];
const curve = (c, ...p) => { c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); };
function map(c, hdg, x, y) {
  c.fillStyle = '#d6dac3'; c.fillRect(0, 0, 480, 480);
  c.save(); c.translate(x, y); c.rotate(-hdg * RAD); c.lineJoin = 'round';
  c.fillStyle = '#c3d3a4'; for (const [a, b, r, s] of [[-30, 170, 90, 400], [230, 190, 70, 420], [-260, 180, 80, 440], [90, -60, 60, 460]]) { blob(c, a, b, r, 13, s); c.fill(); }                 // fields
  c.fillStyle = '#a9c6d8'; curve(c, [-620, 330], [-300, 250], [-120, 312], [60, 262], [230, 338], [620, 300]); c.lineTo(620, 700); c.lineTo(-620, 700); c.closePath(); c.fill(); c.strokeStyle = '#7a9db4'; c.lineWidth = 1.4; c.stroke();            // the sea, to the south
  for (const [a, b, r, s] of HILLS) for (const [k, ink] of [[1.2, 'rgba(204,194,140,.5)'], [.85, 'rgba(192,168,108,.5)'], [.5, 'rgba(164,132,88,.5)']]) { c.fillStyle = ink; blob(c, a, b, r * k, 14, s); c.fill(); c.strokeStyle = 'rgba(120,96,64,.35)'; c.lineWidth = .8; c.stroke(); }
  for (const [a, b, r, s] of HILLS) for (let i = 0; i < 9; i++) {                                                               // ridges, with their dark side to the south-east
    const t = speck(s + i * 3) * 6.2832, u = r * (.2 + .5 * speck(s + i)), X = a + Math.cos(t) * u * 1.3, Y = b + Math.sin(t) * u, l = r * (.25 + .3 * speck(s + i + 40)), e = 2.2 + speck(s + i + 50);
    c.strokeStyle = 'rgba(70,58,44,.28)'; c.lineWidth = r * .07; curve(c, [X + 3, Y + 3], [X + Math.cos(e) * l * .5 + 6, Y + Math.sin(e) * l * .5], [X + Math.cos(e) * l + 3, Y + Math.sin(e) * l + 3]); c.stroke();
    c.strokeStyle = 'rgba(250,244,220,.35)'; c.lineWidth = r * .04; curve(c, [X, Y], [X + Math.cos(e) * l * .5 + 3, Y + Math.sin(e) * l * .5 - 3], [X + Math.cos(e) * l, Y + Math.sin(e) * l]); c.stroke();
  }
  c.strokeStyle = 'rgba(74,128,170,.85)'; c.lineWidth = 2.2; curve(c, [-40, -520], [-90, -380], [-4, -230], [-76, -110], [-14, 20], [-70, 150], [-60, 286]); c.stroke(); curve(c, [330, -240], [200, -130], [240, -20], [130, 90], [190, 200], [170, 312]); c.stroke();
  c.strokeStyle = 'rgba(70,74,84,.4)'; c.lineWidth = 1; for (let i = -4; i < 5; i++) { line(c, [i * 130, -640], [i * 130, 640]); line(c, [-640, i * 130], [640, i * 130]); }
  c.strokeStyle = '#8c4a3a'; c.lineWidth = 3; curve(c, [-640, 150], [-260, 96], [-40, 60], [150, 82], [330, 60], [640, 20]); c.stroke();
  c.strokeStyle = '#6b5a4c'; c.lineWidth = 1.6; curve(c, [30, -640], [96, -350], [30, -180], [70, -70], [20, 40], [60, 270]); c.stroke(); curve(c, [-640, -90], [-250, -40], [-90, 30], [150, 100], [380, 190], [640, 210]); c.stroke();
  c.fillStyle = '#e4cf3c'; c.strokeStyle = 'rgba(110,90,20,.6)'; c.lineWidth = .8; for (const [a, b, r] of [[-48, 62, 20], [150, 84, 13], [-262, -46, 12], [380, 188, 15], [58, -226, 11]]) { blob(c, a, b, r, 9, a + 300); c.fill(); c.stroke(); }          // towns
  c.fillStyle = '#4a4e5a'; c.save(); c.translate(26, 14); c.rotate(-5 * RAD); c.fillRect(-3, -20, 5, 40); c.restore();                           // the field it flies from
  c.restore();
}
/* The pod's picture: sky, far hills, a field with a road, and somebody parked beside it. All of it made up here. */
function scene(c, d) {
  const near = d.on ? 1 + d.zoom * 1.1 : .8 + d.zoom * .3, sky = d.on ? -40 : d.plow ? 58 : 96, ground = c.createLinearGradient(0, sky, 0, 480);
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
    if (d.nm) arrow(c, cx, cy, 200, d.brg - d.hdg);
    c.save(); c.translate(cx, cy); c.rotate((d.brg - d.hdg) * RAD); line(c, [0, -186], [0, -170]); path(c, [[0, -170], [-6, -161], [0, -152], [6, -161]]); c.stroke(); line(c, [0, -152], [0, -140]); c.restore();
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
  /* the moving map. Its words stand on little black plates */
  tsd(c, d) {
    const x = 240, y = 351, k = { on: '#0c0d0e', ink: '#e6e4d6' }, w = (s, X, Y, o) => words(c, s, X, Y, { ...k, ...o });
    map(c, d.hdg, x, y); c.shadowColor = 'rgba(20,24,20,.9)'; c.shadowBlur = 3;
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
    scene(c, d); P.o.thick = 1.7;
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
const SHEET = { front: ['7,8,8', '27,14,11', '28,13,12', '50,8,8', '7,8,8', '7,8,8'], rear: ['32,14,15', '40,16,13', '36,14,12', '45,11,9', '18,9,8', '14,8,7'] };
const TYPE = { front: ['#c9ced2', '#cf7564', '#d17a68', '#e2776c', '#c9ced2', '#c9ced2'], rear: ['#dcc6c4', '#e08f80', '#e2917f', '#ec8a7c', '#dcc8c4', '#dcc8c4'] };
export function ufc(g) {
  const rows = g.rows || UFC[g.view], k = g.rear ? 'rear' : 'front';
  return record(g, 'UPFRONT CONTROL', rows.filter(Boolean).flatMap(four), {
    data: S => ({ l: ufcLines(S, g.rear), dim: S.sw[g.rear ? 'wUfcPwr' : 'ufcPwr'] === 'mid' ? 1 : 0 }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      rows.forEach((q, i) => {
        if (!q) return;
        const back = SHEET[k][i].split(',').map(v => Math.round(v * (d.l ? 1 : .72)));                                       // the red glass is red in the dark too, only darker
        if (!g.face) { path(c, four(q)); c.fillStyle = c.strokeStyle = `rgb(${back})`; c.lineWidth = 1.4; c.fill(); c.stroke(); }
        if (!d.l) return;
        const [a, b, mid] = d.l[i], o = { w: 13, h: 21, p: 21.7, ink: TYPE[k][i], thick: 2.5, set: BARS }, cells = s => [...s].filter(t => !MARKS.includes(t)).length;
        c.save(); c.globalAlpha = d.dim ? .55 : 1; c.shadowColor = o.ink; c.shadowBlur = 2;
        lay(c, q, 440, 31, n => { words(n, a, 13.8, 15.5, { ...o, align: 'left' }); words(n, b, 426.2 - (cells(b) - 1) * o.p, 15.5, { ...o, align: 'left' }); if (mid) words(n, mid, 13.8 + Math.floor((20 - cells(mid)) / 2 + .5) * o.p, 15.5, { ...o, align: 'left' }); }, 3);
        c.restore();
      });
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
const T = { w: 6.2, h: 11, p: 8.8, ink: HUDGREEN, thick: 1.5 }, FAT = { ...T, w: 7.6, h: 14.5, p: 10.6 };
function symbols(c, d) {
  /* with the wheels down the boxes and the words stand lower, and the climb is added under the height */
  const PX = 21.5, NX = 895, NY = 414, LOW = d.gear ? 64 : 0, r = { ...T, align: 'right' }, l = { ...T, align: 'left' }, w = (s, x, y, o = T) => words(c, s, x, y, o);
  c.strokeStyle = c.fillStyle = HUDGREEN; c.lineWidth = 1.4; c.lineCap = c.lineJoin = 'round';
  /* the ladder, about where the nose points. It leans with the horizon, and what is under it has broken bars */
  if (d.att) {
    c.save(); c.beginPath(); c.rect(780, 270, 232, 480); c.clip(); c.translate(NX, NY); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * PX);
    for (let a = -30; a <= 45; a += 5) {
      const y = -a * PX; if (Math.abs(y + d.pitch * PX + 100) > 520) continue;
      if (!a) { line(c, [-112, y + 5], [-112, y], [-18, y]); line(c, [18, y], [112, y], [112, y + 5]); continue; }
      const s = Math.abs(a), up = a > 0 ? 7 : -7;
      c.setLineDash(a < 0 ? [4, 4] : []); line(c, [-46, y], [-18, y + (a > 0 ? 5 : 0)]); line(c, [18, y + (a > 0 ? 5 : 0)], [46, y]); c.setLineDash([]); line(c, [-46, y], [-46, y + up]); line(c, [46, y], [46, y + up]); w(s, -60, y); w(s, 60, y); c.lineWidth = 1.4;
    }
    c.restore();
    /* the heading, in tens */
    line(c, [799, 346], [990, 346]); line(c, [890, 357], [895, 350], [900, 357]);
    c.save(); c.beginPath(); c.rect(796, 322, 198, 26); c.clip();
    for (let t = Math.floor(d.hdg / 2) * 2 - 20; t <= d.hdg + 20; t += 2) { const x = NX + (t - d.hdg) * 5.4; line(c, [x, 346], [x, 343]); if (!(t % 10)) w(String(on360(t) / 10).padStart(2, '0'), x, 334); }
    c.restore();
    const e = near(d.brg - d.hdg); if (Math.abs(e) < 18) { const x = NX + e * 5.4; line(c, [x, 347], [x, 355]); line(c, [x - 2, 355], [x + 2, 355]); w(String(d.brg).padStart(3, '0'), x, 366); }
    /* where the jet goes, not where it points */
    const fy = d.air ? Math.max(300, Math.min(735, NY + (d.pitch - d.fpa) * PX)) : NY - 19; { ring(c, NX, fy, 5.5); line(c, [NX - 19, fy], [NX - 5.5, fy]); line(c, [NX + 5.5, fy], [NX + 19, fy]); line(c, [NX, fy - 5.5], [NX, fy - 12]); }
  } else { w('OFF', NX, 334); line(c, [799, 346], [990, 346]); line(c, [890, 357], [895, 350], [900, 357]); }
  line(c, [883, 411], [887, 411], [891, 417], [895, 411], [899, 417], [903, 411], [907, 411]);                                                                 // the nose
  c.save(); c.translate(0, LOW);
  c.strokeRect(721, 400, 55, 23); w(d.ias, 767, 411.5, { ...FAT, align: 'right' }); w('\u03b1', 718, 432, { ...T, w: 10 }); w(d.aoa, 772, 432, r);
  const th = Math.floor(d.alt / 1000), rest = d.alt % 1000; c.strokeRect(1018, 398.5, 56, 23); w(th ? String(rest).padStart(3, '0') : rest, 1068, 411, { ...r, w: 6.4, h: 12 }); if (th) w(th, 1036, 410.5, { ...FAT, align: 'right', p: 9.6, w: 7 });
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
  if (d.mode === 'aa' && d.rng === undefined && d.arm && d.mrm && d.msl && d.att) { c.setLineDash([26, 16]); ring(c, NX, 420, 205); c.setLineDash([]); }                               // no lock: what the missile itself would see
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
      if (d.on) { path(c, s.edge); c.clip(); c.globalAlpha = d.dim ? .55 : 1; c.shadowColor = 'rgba(40,240,130,.6)'; c.shadowBlur = 2;
        if (s.corners) lay(c, s.corners, W, H, k => symbols(k, d)); else symbols(c, d); }
      c.restore();
    },
    read: hudSays,
  });
}

/* ============================================================
   THE ENGINE MONITOR     engMon({ id, view, name, corners, face, art })
   The sheet is 320 by 260 with its corners cut off. On the starter's power there is only RPM and TEMP.
   ============================================================ */
export const ENGMON = {
  monitor: [[437, 308.5], [749.5, 256], [478, 568], [777, 512]], front: [[1370, 780], [1556, 780], [1362, 936], [1548, 937]], engpanel: [[71.8, -154.4], [475.1, -278.5], [142.7, 178.9], [499.9, 60.8]],
};
const SEG = { a: [0, 0, 13, 0], b: [13, 1, 13, 12.2], c: [13, 13.8, 13, 25], d: [0, 26, 13, 26], e: [0, 13.8, 0, 25], f: [0, 1, 0, 12.2], g: [1.4, 13, 11.6, 13] };
const ON = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'fabc', 8: 'abcdefg', 9: 'abcdfg' };
function digits(c, n, right, y) {                                         // `right` is the middle of the last figure
  c.lineWidth = 3.2; c.lineCap = 'butt'; c.beginPath();
  [...String(n)].reverse().forEach((ch, i) => { const x = right - i * 22.6 - 6.5; for (const s of ON[ch] || '') { const [a, b, e, f] = SEG[s]; c.moveTo(x + a, y - 13 + b); c.lineTo(x + e, y - 13 + f); } });
  c.stroke();
}
export function engMon(g) {
  const q = g.corners || ENGMON[g.view], m = homography(q, 320, 260), edge = [[33, 0], [289, 0], [320, 28], [320, 232], [289, 260], [34, 260], [0, 233], [0, 30]].map(p => m.at(...p));
  return record(g, 'ENGINE MONITOR', edge, {
    data: engPicture,
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face); else { path(c, edge); c.fillStyle = 'rgb(3,3,3)'; c.fill(); }
      if (d.on) lay(c, q, 320, 260, k => {
        const ink = '#e9ebe8', w = (s, x, y, h = 9) => words(k, s, x, y, { w: h * .64, h, p: h * .86, ink, thick: h * .17, plain: true });
        k.strokeStyle = k.fillStyle = ink;
        w('L', 73, 9); w('R', 235, 9); w('ENGINE', 155, 10, 10); w('RPM %', 155, 39, 10); w('TEMP \u00b0C', 155, 68, 10);
        if (d.on > 1) { w('FF', 155, 97, 10); w('PPH', 155, 109, 10); w('NOZ', 155, 144); w('POS', 155, 155); w('%', 155, 166); w('OIL PSI', 155, 225, 10); }
        for (const [s, x] of [['L', 0], ['R', 166]]) {
          k.strokeStyle = ink; digits(k, d['rpm' + s], 89 + x, 32); digits(k, d['temp' + s], x ? 277 : 88, 68);
          if (d.on < 2) continue;
          digits(k, d['ff' + s], x ? 301 : 113, 103); digits(k, d['oil' + s], 89 + x, 226);
          const cx = 31 + x, cy = 124, at = (v, r) => { const a = (4 + v * .85) * RAD; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
          k.lineWidth = 1.8; for (let v = 0; v <= 100; v += 10) line(k, at(v, 72), at(v, v % 50 ? 78 : 81));
          w(0, 114 + x, 132, 8); w(50, 97 + x, 186, 8); w(100, 35 + x, 208, 8);
          k.lineCap = 'round'; k.lineWidth = 2.6; line(k, at(d['noz' + s], 20), at(d['noz' + s], 70));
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
const modes = (g, name, wipe, ink, glass) => caps({ name, none: 'dark', ...g, items: MODES.map(([k, w], i) => ({ k, w, q: (g.quads || MODELTS[g.view])[i], ink, glass, wipe: !i && wipe })) });
export const modeLts = g => modes(g, 'MASTER MODE LIGHTS', true, '#fff3dc', g.view === 'ufc' ? 'rgb(41,38,34)' : 'rgb(26,27,28)');
export const wModeLts = g => modes(g, 'MASTER MODE LIGHTS, REAR', true, '#ff9a2a', 'rgb(10,10,10)');
/* the three FAIL lights beside the rear jammer switches */
export const FAILLTS = { wright: [[[1278.5, 745], [1316, 761], [1253, 812.5], [1289, 827]], [[1313, 658], [1351, 672], [1287, 720], [1324, 735]], [[1346, 575], [1383, 588], [1322, 633], [1358, 649]]].map(([a, b, e, f]) => [e, a, f, b]),
  woxy: [[[988, 981], [1070, 960], [1001, 1017], [1082, 998]], [[1096, 951], [1177, 930], [1108, 988], [1189, 966]], [[1201, 918], [1279, 899], [1215, 955], [1293, 934]]] };
export const failLts = g => caps({ name: 'FAIL LIGHTS', none: 'all dark', ...g, items: (g.quads || FAILLTS[g.view]).map((q, i) => ({ k: 'wFail', w: 'FAIL', says: ['ICS', 'RWR', 'EWWS'][i] + ' FAIL', q, ink: AMBER })) });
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

/* ---------------- a round lens ----------------  lens({ id, view, name, items:LENS.… })  at: its middle, half width, half height, lean */
export const LENS = {
  ready_engpanel: [{ k: 'jfsReadyLt', w: 'READY', at: [1352, 855.5, 24, 19, 12] }], ready_right: [{ k: 'jfsReadyLt', w: 'READY', at: [806.5, 809, 17.5, 14.5, 10] }], trim_fuel: [{ k: 'toTrimLt', w: 'T/O TRIM', at: [1006, 803, 20.5, 18, 0] }],
};
export function lens(g) {
  return record(g, 'LIGHT', g.items.flatMap(({ at: [x, y, a, b] }) => [[x - a - 12, y - b - 12], [x + a + 12, y + b + 12]]), {
    data: S => ({ on: g.items.map(i => S.caution[i.k] ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      g.items.forEach(({ at: [x, y, a, b, turn] }, i) => {
        if (d.on[i] !== '1') return;
        c.save(); c.translate(x, y); c.rotate(turn * RAD); c.scale(a, b);
        const glow = c.createRadialGradient(0, 0, .7, 0, 0, 1.45); glow.addColorStop(0, 'rgba(40,255,120,.5)'); glow.addColorStop(1, 'rgba(40,255,120,0)'); c.fillStyle = glow; c.beginPath(); c.arc(0, 0, 1.45, 0, 7); c.fill();
        const f = c.createRadialGradient(-.1, .1, .05, 0, 0, 1); f.addColorStop(0, '#d6ffd8'); f.addColorStop(.5, '#4dff7c'); f.addColorStop(1, '#12b848'); c.fillStyle = f; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
      });
    },
    read: S => g.items.filter(i => S.caution[i.k]).map(i => i.w + ' lit').join(', ') || 'dark',
  });
}

/* ============================================================
   THE COUNTERS OF THE FUEL GAUGE     fuelDrums({ id, view, name, windows, flag, face, art })
   White figures on little wheels. Without power they stand at nought and a red OFF flag comes down beside TOTAL LBS.
   ============================================================ */
export const FUEL = {
  monitor: { total: [[923, 341], [995, 329], [926.5, 366], [998.5, 353.5]], left: [[883.5, 414], [932, 405], [887, 435.5], [935, 426]], right: [[996.5, 394], [1045, 385], [1000, 415.5], [1048.5, 406]], flag: [[877, 345], [895, 342], [883, 386], [901, 382]] },
  front: { total: [[1651, 848], [1699, 848], [1651, 864.5], [1699, 864.5]], left: [[1619.5, 889], [1652, 889], [1619.5, 904], [1652, 904]], right: [[1692, 888.5], [1724.5, 888.5], [1692, 903.5], [1724.5, 903.5]], flag: box(1624, 848, 1635, 872) },
  right: { total: [[112.5, 203], [168, 169.5], [120.5, 222.5], [176, 188.5]], left: [[98, 284], [131, 262.5], [104, 300.5], [138, 280]], right: [[180.5, 229.5], [214, 208.5], [187, 247.5], [221.5, 226]] },
  wfront: { total: box(1238.5, 944, 1265.5, 954) }, wufc: { total: [[178.5, 526.5], [219, 517.5], [183, 541.5], [222.5, 532.5]] },
};
export function fuelDrums(g) {
  const s = { ...FUEL[g.view], ...g }, list = [['total', 5], ['left', 4], ['right', 4]].filter(([k]) => s[k]);
  return record(g, 'FUEL COUNTERS', [...list.flatMap(([k]) => four(s[k])), ...(s.flag ? four(s.flag) : [])], {
    data: S => { const d = fuelPicture(S); return { on: d.on, total: d.total, left: d.left, right: d.right }; },
    smooth: { total: 3, left: 3, right: 3 },
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      for (const [k, n] of list) {
        path(c, four(s[k])); c.save(); c.clip(); c.fillStyle = 'rgb(24,27,28)'; c.fillRect(0, 0, W, H);
        /* hundreds roll; the last two wheels always show noughts */
        lay(c, s[k], n * 14, 24, q => { for (let i = 0; i < n; i++) { const p = n - 1 - i, x = i * 14 + 7;
          q.fillStyle = i % 2 ? 'rgba(120,140,144,.16)' : 'rgba(120,140,144,.08)'; q.fillRect(i * 14, 0, 14, 24);
          const v = p < 2 ? 0 : p === 2 ? d[k] / 100 % 10 : Math.floor(d[k] / 10 ** p + 1e-6) % 10;
          if (p > 2 && k === 'total' && p === 4 && d.total < 10000) { q.fillStyle = '#e8ebea'; for (const y of [2, 10, 18]) solid(q, [x - 5, y], [x + 5, y + 3], [x + 5, y + 6], [x - 5, y + 3]); continue; }           // a striped cell below ten thousand
          for (const o of [-1, 0, 1]) { const f = Math.floor(v) + o; words(q, (f + 10) % 10, x, 12 + (v - f) * 25, { w: 7.4, h: 16.5, ink: '#eceeed', thick: 2.3, plain: true }); } } }, 1);
        c.restore();
      }
      if (s.flag && !d.on) lay(c, s.flag, 20, 44, q => { q.fillStyle = '#c3230f'; q.fillRect(0, 0, 20, 44); ['O', 'F', 'F'].forEach((t, i) => words(q, t, 10, 8 + i * 14, { w: 7, h: 10.5, ink: '#f4e9e4', thick: 1.8, plain: true })); }, 1);
    },
    read: fuelSays,
  });
}
