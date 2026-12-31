/* ============================================================
   A-10C II · THE GLASS
   What is drawn with light and shows in more than one photo: the pages of the two
   MFCDs, the CDU, the countermeasure displays, the radar warning scope, the
   caution panel, the radio windows and every other lamp with a word on it. A photo
   gives the corners of the thing (or the lie of it); it is drawn on a flat sheet of its
   own and laid into them. What each shows comes from the systems file, as plain values.
   The HUD has a file of its own, combiner.js.

   The photos were taken in the air with everything alight. Whatever is lit in one of
   them has to be taken off for a cold jet: `face` is a cut-out of the clean glass, laid
   down first. Without one a patch of the glass's own colour does it. That is right for
   the MFCDs, the CDU and the little windows, whose whole glass is painted here.
   ============================================================ */
import { podPicture } from '../../kit/sensors.js';
import { ARM, FREQ, GATE, HOME, LONG, MODE, PANEL, cduLines, cduSays, cmscWords, cmspLines, litCaptions, mfcdPicture, mfcdSays, navLit, panelSays, radio, rwrPicture, uhfFreq } from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
export const GREEN = '#1fcf6b', CDUGREEN = '#22d83a', LED = '#9ed83c', CAPTION = '#aef05c', LAMP = '#86dc3a', AMBER = '#f0b030', HUDGREEN = '#66f08c';

/* ---------------- laying a flat sheet into a photo ----------------
   `q` is where the corners of a sheet w by h are: top left, top right, bottom left and, if the thing is
   seen at a slant, bottom right. Then it is laid in pieces, each with the lie of its own middle. */
function homography([[x0, y0], [x1, y1], [x3, y3], [x2, y2] = [x1 + x3 - x0, y1 + y3 - y0]], w, h) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const at = (x, y) => { const u = x / w, v = y / h, z = g * u + k * v + 1; return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z]; };
  /* the lie of the sheet round a point of it, for canvas transform() */
  const lie = (x, y) => { const z = g * x / w + k * y / h + 1, [X, Y] = at(x, y);
    const m = [(a - X * g) / z / w, (d - Y * g) / z / w, (b - X * k) / z / h, (e - Y * k) / z / h]; return [...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y]; };
  return { at, lie, flat: Math.abs(g) + Math.abs(k) < 1e-6 };
}
export const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
function lay(c, q, w, h, paint, n = 4) {
  const m = homography(q, w, h);
  if (m.flat) { c.save(); c.transform(...m.lie(0, 0)); paint(c); c.restore(); return; }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = w / n * i, y = h / n * j, X = x + w / n, Y = y + h / n, o = w / 700, end = (v, last) => v + (last ? 0 : o);
    c.save(); path(c, [m.at(x - (i ? o : 0), y - (j ? o : 0)), m.at(end(X, i === n - 1), y - (j ? o : 0)), m.at(end(X, i === n - 1), end(Y, j === n - 1)), m.at(x - (i ? o : 0), end(Y, j === n - 1))]); c.clip();
    c.transform(...m.lie((x + X) / 2, (y + Y) / 2)); paint(c); c.restore();
  }
}
const four = q => q[3] ? [q[0], q[1], q[3], q[2]] : [q[0], q[1], [q[1][0] + q[2][0] - q[0][0], q[1][1] + q[2][1] - q[0][1]], q[2]];      // round the edge
export const frame = (pts, by = 0) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X) - by)), y = Math.max(0, Math.floor(Math.min(...Y) - by));
  return { x, y, w: Math.min(W, Math.ceil(Math.max(...X) + by)) - x, h: Math.min(H, Math.ceil(Math.max(...Y) + by)) - y }; };
export const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
export const ring = (c, x, y, r, a = 0, b = 360) => { c.beginPath(); c.arc(x, y, r, a * RAD, b * RAD); c.stroke(); };
/* a patch with soft edges: what is under it goes, and no edge of it shows. `ink` may be two colours, left and right */
function dab(c, x, y, w, h, ink, soft = 4) {
  if (Array.isArray(ink)) { const s = c.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, ink[0]); s.addColorStop(1, ink[1]); ink = s; }
  const was = c.globalAlpha;
  c.save(); c.fillStyle = ink; c.globalAlpha = was * .45;
  for (let i = 0; i <= soft; i++) { c.beginPath(); c.roundRect(x - soft + i, y - soft + i, w + 2 * (soft - i), h + 2 * (soft - i), soft + 2); c.fill(); }
  c.globalAlpha = was; c.beginPath(); c.roundRect(x, y, w, h, 2); c.fill(); c.restore();
}

/* ---------------- letters made of strokes ----------------
   as the MFCDs, the HUD and the captions write them: on a grid 4 wide and 6 high, two figures to a point */
const STROKES = {
  A: '0602204246 0444', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110 0541', 1: '012026 1636', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '36300444', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '-': '1333', '\u2014': '0343', '+': '0343 2125', '/': '0640', '.': '2526', ',': '2516', ':': '2122 2425', '\u00b0': '1020211110', '*': '2125 0244 0442', '=': '0242 0444', '?': '01103041422324 2526', '(': '30212536', ')': '10212516', '[': '30101636', ']': '10303616',
  '>': '014305', '\u2192': '0343 214325', '<': '0343 210325', '~': '2026 112031 152635', "'": '2021', '\u00b1': '0242 2024 0646', '#': '1030361610', '@': '1131351511 2324', '|': '', _: '0646',
};
/* A page on a screen that is small in its photo has its letters larger: by this much, while it is being painted. `wide` is room enough all the same */
let BIG = 1;
/* x, y is the middle of the first letter, or of the word, or of the last one; w and h of a letter and p from one to the next */
export function words(c, s, x, y, { w = 7, h = 12.6, p = w * 1.36, ink = GREEN, align = 'center', thick = h * .155, box, wide, plain, rim } = {}) {
  s = String(s); w *= BIG; h *= BIG; p *= BIG; thick *= BIG;
  if (wide && p * s.length > wide) { const k = wide / (p * s.length); w *= k; p *= k; }
  const x0 = align === 'left' ? x : align === 'right' ? x - p * (s.length - 1) : x - p * (s.length - 1) / 2;
  if (box) { c.fillStyle = box; c.fillRect(x0 - p * .62, y - h * .72, p * (s.length + .24), h * 1.44); }
  c.strokeStyle = c.fillStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  [...s].forEach((ch, i) => {
    const X = x0 + i * p - w / 2, Y = y - h / 2;
    if (ch === '|') { c.rect(X, Y, w, h); c.fillRect(X, Y, w, h); }
    for (const run of ((plain && ch === '0' ? STROKES.O : STROKES[ch]) || '').split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6);
  });
  if (rim) { c.strokeStyle = rim; c.lineWidth = thick * 2.6; c.stroke(); c.strokeStyle = ink; c.lineWidth = thick; }
  c.stroke();
}
/* ---------------- letters made of dots ---------------- as the CDU, the CMSP, the CMSC and the ARC-210 write them:
   five columns of seven, the top one the lowest bit. x, y is the top left of the first, one dot is one unit of the sheet */
const DOTS = {
  A: '7e1111117e', B: '7f49494936', C: '3e41414122', D: '7f4141413e', E: '7f49494941', F: '7f09090901', G: '3e4141513a', H: '7f0808087f', I: '00417f4100', J: '2040413f01', K: '7f08142241', L: '7f40404040', M: '7f020c027f', N: '7f0408107f',
  O: '3e4141413e', P: '7f09090906', Q: '3e4151215e', R: '7f09192946', S: '4649494931', T: '01017f0101', U: '3f4040403f', V: '1f2040201f', W: '3f4038403f', X: '6314081463', Y: '0304780403', Z: '6151494543',
  0: '3e5149453e', 1: '00427f4000', 2: '4261514946', 3: '2141454b31', 4: '1814127f10', 5: '2745454539', 6: '3c4a494930', 7: '0171090503', 8: '3649494936', 9: '064949291e',
  '.': '0060600000', ':': '0036360000', '-': '0808080808', '+': '08083e0808', '/': '2010080402', '*': '14083e0814', '=': '1414141414', '(': '001c224100', ')': '0041221c00', '[': '007f414100', ']': '0041417f00', '?': '0201510906', '\u00b0': '0006060000', '\u00b1': '44445f4444',
  '#': '7f4141417f', '@': '1c222a221c', '|': '7f7f7f7f7f', '~': '14367f3614', '<': '081c2a0808', '\u2192': '08082a1c08',
};
function dots(c, s, x, y, k = 1, kx = k) {
  [...String(s)].forEach((ch, i) => {
    const m = DOTS[ch]; if (!m) return;
    for (let a = 0; a < 5; a++) { const bits = parseInt(m.slice(a * 2, a * 2 + 2), 16);
      for (let b = 0; b < 7; b++) { let n = 0; while (b + n < 7 && bits >> b + n & 1) n++;           // a run of dots down a column in one go
        if (n) { c.fillRect(x + (i * 6 + a - .1) * kx, y + (b - .08) * k, kx * 1.2, (n + .16) * k); b += n; } } }
  });
}
/* ---------------- the windows of the UHF set ---------------- seven slanting bars to a figure */
const BARS = { 0: '0040460600 0640', 1: '224046', 2: '004043030646', 3: '00404606 0343', 4: '000343 4046', 5: '400003434606', 6: '400006464303', 7: '004046', 8: '0040460600 0343', 9: '430300404606' };

/* ============================================================
   THE MFCDS
   mfcd({ id, view, side:'L'|'R', name, corners, clip, glass, face, art })
   The sheet is 480 by 480 and reaches to where the picture ends, which may be under the frame.
   The words beside the buttons stand at COL along the top and the bottom and at ROW down the sides.
   `clip` is the outline of the glass that can be seen, in photo pixels, and `glass` its colour, from the
   top down as [part of the height, colour].
   ============================================================ */
const COL = [95, 166, 237, 308, 379], ROW = [91, 162, 235, 306, 372], TABS = 459;
const NIGHT = 'rgba(4,10,6,.45)', BLACK = 'rgb(26,28,29)';
export const MFCD = {
  L: {
    front: { corners: [[-88.3, 501.1], [291.7, 506.1], [-33.3, 840.3], [324.7, 848.3]], clip: [[0, 501.7], [277, 505.5], [284, 511], [318.5, 848], [0, 841]], glass: [[0, 'rgb(28,29,31)'], [1, 'rgb(32,33,35)']] },
    hud: { corners: [[-171, 985], [270, 934], [-128, 1412], [313, 1361]], clip: [[0, 969.5], [256, 943], [260, 946], [274, 1080], [0, 1080]], glass: [[0, 'rgb(28,29,31)'], [1, 'rgb(32,33,35)']] },
    /* `full`: a page with a picture has words at the very edge, and there the sheet has to lie on the glass itself, which leans */
    desk: { full: [[327, 641], [583, 647], [340, 887], [590, 890]], corners: [[324.1, 637.9], [589.5, 638.1], [338.3, 890.9], [596.5, 890.7]], clip: [[326, 640], [582, 646], [585, 649], [591, 890], [340, 887]], glass: [[0, 'rgb(28,29,31)'], [1, 'rgb(32,33,35)']] },
    left: { corners: [[469, -173], [946.7, -175], [501.7, 306], [950.7, 303]], clip: [[484, 0], [942, 0], [944.4, 302], [508.5, 305], [501, 299]], glass: [[0, 'rgb(26,27,29)'], [1, 'rgb(30,31,33)']] },
  },
  R: {
    front: { corners: [[1367.3, 522.7], [1760.7, 526.7], [1341.7, 870.7], [1711, 879]], glass: [[0, 'rgb(13,13,13)'], [.352, 'rgb(13,13,13)'], [.38, 'rgb(31,31,32)'], [1, 'rgb(34,35,37)']] },
    hud: { corners: [[1284, 825], [1584, 793], [1300, 1139], [1589, 1110]], glass: [[0, 'rgb(17,17,17)'], [.05, 'rgb(17,17,17)'], [.09, 'rgb(28,28,29)'], [1, 'rgb(34,35,37)']] },
    desk: { corners: [[1325.1, 648.9], [1590.9, 649.1], [1316.1, 893.5], [1573.4, 893.3]], clip: [[1323, 648], [1587, 651], [1574, 900], [1312, 897]], glass: [[0, 'rgb(13,13,13)'], [.33, 'rgb(13,13,13)'], [.36, 'rgb(31,31,32)'], [1, 'rgb(34,35,37)']] },
    engine: { corners: [[1003, -326], [1484, -336], [1007, 183], [1478, 173]], glass: [[0, 'rgb(24,25,26)'], [1, 'rgb(21,22,24)']] },
  },
};
const tab = (c, list, sel, black) => list.forEach((s, i) => s && words(c, s, COL[i], TABS, s === sel ? { ink: '#0d3a20', box: GREEN } : { box: black }));
const TABWORDS = { L: ['TAD', 'DSMS', 'TGP', 'STAT', 'DCLT'], R: ['TGP', 'MAV', 'CDU', 'MSG', 'DCLT'] };
/* the little attitude picture in the lower left corner, with the height in hundreds of feet under it: 06 and a small 6 are 6,600 ft and more, page 290 */
function ars(c, d, black) {
  if (black) { c.fillStyle = black; c.fillRect(12, 400, 54, 48); }
  c.strokeStyle = GREEN; c.lineWidth = 2;
  line(c, [22, 423], [55, 423]); line(c, [38.5, 423], [38.5, 415]); ring(c, 38.5, 423, 3);
  c.save(); c.beginPath(); c.rect(12, 400, 54, 50); c.clip(); c.translate(38.5, 427 + Math.max(-20, Math.min(20, d.pitch * .8))); c.rotate(-d.bank * RAD);
  c.beginPath(); c.arc(0, 0, 19, 0, Math.PI); c.stroke(); line(c, [-25, 0], [-19, 0]); line(c, [19, 0], [25, 0]); c.restore();
  const h = String(d.fl).padStart(3, '0');
  if (black) { c.fillStyle = black; c.fillRect(18, 450, 40, 17); }
  const by = 9.5 * BIG; words(c, h.slice(0, 2), 25, 459, { align: 'left' }); words(c, h[2], 25 + 2 * by, 461, { w: 5, h: 8.6, align: 'left' });
}
const flag = (c, s, x, y) => { c.fillStyle = '#e4e6e8'; c.fillRect(x - 49, y - 14, 98, 28); words(c, s, x, y, { w: 8.5, h: 17, p: 12.4, ink: '#2a2c30', thick: 1.7 }); };

/* A plain map of nowhere in particular, drawn here: sand, hills, a road, a town. It turns with the nose. */
const speck = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const blob = (c, x, y, r, n, seed) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i % n / n * 6.2832, q = r * (.72 + .5 * speck(seed + i % n)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); } };
function map(c, hdg) {
  c.fillStyle = '#cfd09b'; c.fillRect(0, 0, 480, 480);
  c.save(); c.translate(240, 238); c.rotate(-hdg * RAD); c.lineJoin = 'round';
  for (const [x, y, r, s] of [[150, -160, 95, 20], [-230, 90, 80, 60], [90, 220, 70, 90], [-120, -260, 70, 130]]) {       // hills, each with its contours
    c.fillStyle = 'rgba(196,172,92,.55)'; blob(c, x, y, r, 14, s); c.fill();
    c.strokeStyle = 'rgba(170,118,70,.7)'; c.lineWidth = 1; for (const k of [1.15, .85, .6, .35]) { blob(c, x, y, r * k, 14, s); c.stroke(); }
  }
  c.strokeStyle = 'rgba(80,128,142,.75)'; c.lineWidth = 1.4;                                                        // dry washes
  for (const y of [-190, -40, 130, 260]) line(c, [-340, y + 40], [-190, y - 6], [-60, y + 18], [70, y - 24], [200, y + 8], [340, y - 30]);
  c.strokeStyle = 'rgba(60,62,70,.5)'; c.lineWidth = 1; for (let i = -3; i < 4; i++) { line(c, [i * 118, -350], [i * 118, 350]); line(c, [-350, i * 118], [350, i * 118]); }
  c.fillStyle = '#7a4a42'; for (const [x, y, w, h] of [[-150, 18, 46, 30], [-104, 30, 28, 40], [-136, 50, 30, 22], [-176, 40, 22, 34]]) c.fillRect(x, y, w, h);      // a town
  c.strokeStyle = '#4b2c28'; c.lineWidth = 4; line(c, [-350, -30], [-170, 24], [-60, 66], [60, 60], [200, 120], [350, 150]);
  c.strokeStyle = '#33343a'; c.lineWidth = 1.6; line(c, [-120, 350], [-96, 60], [-40, -120], [30, -350]); line(c, [350, -80], [120, -40], [-40, -120], [-350, -150]);
  c.fillStyle = '#3a3c44'; c.save(); c.rotate(30 * RAD); c.fillRect(-4, -26, 5, 52); c.fillRect(5, -22, 4, 44); c.restore();                       // the field it stands on
  c.restore();
}
const PAGES = {
  dts(c, d, side) {
    words(c, 'DTS', 237, 137, { w: 13, h: 21, p: 18, thick: 2.8 }); words(c, 'UPLOAD', 237, 173, { w: 13, h: 21, p: 18, thick: 2.8 });
    c.strokeStyle = GREEN; c.lineWidth = 2; line(c, [210, 152], [264, 152]); line(c, [184, 189], [290, 189]);
    const done = d.load === 2, dot = (x, y) => { c.fillStyle = GREEN; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); };
    ['TAD', 'DSMS', 'TGP', 'PAGE'].forEach((s, i) => { const y = ROW[i + 1]; words(c, 'LOAD', 34, y - 9, { align: 'left' }); words(c, s, 34, y + 9, { align: 'left' }); if (done) dot(24, y + 8); });
    words(c, 'LOAD', 446, 355, { align: 'right' }); words(c, 'ALL', 446, 373, { align: 'right' });
    if (done) dot(458, 368); else words(c, '*', 458, 364);
    if (d.load === 1) words(c, 'LOADING', 237, 262, { w: 9, h: 15 });
    if (!done) { c.fillStyle = '#d9dcdd'; c.fillRect(421, 390, 42, 72); ['DSMS', 'INVT', '', 'CMBT'].forEach((s, i) => words(c, s, 442, 400 + i * 17.5, { ink: '#33363a' })); }
    tab(c, [...TABWORDS[side].slice(0, 4), done ? '' : 'ACK']);
  },
  cdu(c, d, side) {
    (d.lines || ['', '', '', '', '   CDU OFF']).forEach((s, i) => words(c, s, 35, 76 + i * 34.6, { w: 10.5 / BIG, h: 18 / BIG, p: 17 / BIG, align: 'left', thick: 2.5 / BIG }));
    tab(c, TABWORDS[side].slice(0, 4), 'CDU');
  },
  stat(c, d, side) {
    words(c, '\u2192NEXT', COL[0], 26); words(c, '~', 40, ROW[1]); words(c, 'ALL', 40, ROW[1] + 18);
    [['LRU', 160], ['STAT', 240], ['TEST', 322]].forEach(([s, x]) => words(c, s, x, 96));
    d.units.forEach(([n, ok], i) => { const y = 108 + i * 24; c.fillStyle = ok ? '#27b867' : '#dfe3e2'; c.fillRect(118, y, 246, 23); const ink = { ink: '#10261a', align: 'center' }; words(c, n, 160, y + 12, ink); words(c, ok ? 'VALID' : '-', 240, y + 12, ink); words(c, '-', 322, y + 12, ink); });
    c.strokeStyle = '#5f8a74'; c.lineWidth = 1; for (const x of [200, 282]) line(c, [x, 108], [x, 276]);
    words(c, 'MAINT FAULT LOG DISPLAY', 120, 376, { align: 'left' }); words(c, 'MFL EMPTY', 120, 396, { align: 'left' }); line(c, [116, 385], [312, 385]);
    tab(c, TABWORDS[side], 'STAT');
  },
  tad(c, d, side) {
    if (!d.pts) map(c, d.hdg);
    c.strokeStyle = GREEN; c.lineWidth = 3.4; ring(c, 240, 238, 104); ring(c, 240, 238, 208);
    c.lineWidth = 2.4;
    line(c, [240, 226], [240, 250]); line(c, [228, 236], [252, 236]); line(c, [234, 248], [246, 248]);              // yourself
    if (d.pts) points(c, d.pts); else if (d.wp) { const a = (d.brg - d.hdg) * RAD, x = 240 + Math.sin(a) * 330, y = 238 - Math.cos(a) * 330, t = [240 + Math.sin(a) * 104, 238 - Math.cos(a) * 104];
      line(c, [240, 238], [x, y]); c.save(); c.translate(...t); c.rotate(a); c.fillStyle = GREEN; path(c, [[0, -13], [-8, 3], [8, 3]]); c.fill(); c.restore(); }
    const k = { box: BLACK }, left = { ...k, align: 'left' }, right = { ...k, align: 'right' };
    words(c, 'BULL', 14, 25, left); words(c, '331\u00b0/006', 14, 43, left); ['\u2192CNTL', '', 'LOFF', 'ACT', 'NONE'].forEach((s, i) => s && words(c, s, COL[i], 25, k)); words(c, 'ALL', COL[1], 25, { box: GREEN, ink: '#0d3a20' });
    words(c, '5', 455, 32, { ...right, w: 11, h: 21, thick: 2.6 }); words(c, '1:250K', 462, 58, right); words(c, 'SPI', 455, ROW[0] - 5, right); words(c, 'OFF', 455, ROW[0] + 13, right);
    words(c, '~MAP', 16, ROW[0] - 5, left); words(c, 'AUTO', 24, ROW[0] + 13, left); words(c, '~HOOK', 16, ROW[2] - 10, left); words(c, 'OWN', 33, ROW[2] + 8, left); words(c, (d.pts ? d.pts.list.filter(p => p[0] > '0' && p[0] <= '9').length + 1 : 2) + '?', 24, ROW[3] - 8, left);
    words(c, 'LL~', 458, ROW[3] - 8, right); words(c, 'NET\u2192', 460, ROW[4] - 9, right);
    words(c, d.gs + 'G', 368, d.pts ? 398 : 418, k);
    if (!d.soi) flag(c, 'NOT SOI', 244, 401);
    words(c, d.pts ? d.pts.at : HOME.lat.replace('\u00b0', ' ') + ' ' + HOME.lon.replace('\u00b0', ' '), 240, 440, k);
    tab(c, TABWORDS[side], 'TAD', BLACK);
  },
  tgp: (c, d, side) => podPage(c, d, side),
  /* the Maverick: pages 331 to 333 and 347 to 355. What is on it is mavShows() of mav.js; so far there are the frame, or NOT SOI, and the tabs */
  mav(c, d, side) { if (d.soi) interest(c); else flag(c, 'NOT SOI', 240, 400); tab(c, TABWORDS[side], 'MAV'); },
  /* what the JTAC has sent: page 290 */
  msg(c, d, side) {
    words(c, 'NEW', COL[0], 26); words(c, 'RCVD', COL[1] + 4, 26, INKED); top(c, 2, 'DEL', '@');
    if (d.lines) { setting(c, 'L', ROW[1] - 40, 'MSG', '1/1'); setting(c, 'L', ROW[2] - 22, 'FRM', '99-99'); words(c, '\u2192', 100, 76, { w: 9, h: 13 }); d.lines.forEach((s, i) => words(c, s, 124, 76 + i * 27, { ...LEFT, w: 9 / BIG, h: 15.5 / BIG, p: 12.3 / BIG, thick: 2.2 / BIG })); }
    tab(c, TABWORDS[side].slice(0, 4), 'MSG');
  },
  dsms(c, d, side) {
    if (d.pro && d.pro.sub !== 'stat') { STORES[d.pro.sub](c, d.pro, d); if (d.pro.eo) electro(c); return tab(c, TABWORDS[side].slice(0, 4), 'DSMS'); }
    ['\u2192PROF', '\u2192MSL', '', '\u2192SJET', '\u2192INV'].forEach((s, i) => s && words(c, s, COL[i], 26));
    words(c, '6', 237, 34, { w: 10, h: 19, thick: 2.4 });
    c.strokeStyle = GREEN; c.lineWidth = 2; c.strokeRect(192, 53, 90, 46);
    const sure = { arm: ['#22c065', '#0d3a20'], safe: ['#e4e6e8', '#2a2c30'], train: ['#a9aef0', '#23255a'] }[d.arm];          // the chosen one is filled: green if armed, white if safe, blue in training
    const up = (BIG - 1) * 6;
    d.hung.forEach(([n, a, b, q]) => {
      const right = n > 6, i = right ? n - 7 : 5 - n, y = 68 + i * 66, x = right ? 334 : 44, sel = d.pro && d.pro.on.length ? d.pro.on.includes(n) : n === d.sta || n === 11 && d.wpn;
      if (sel) { c.fillStyle = sure[0]; c.fillRect(x, y, 88, 44); }
      c.strokeStyle = GREEN; c.lineWidth = 2; c.strokeRect(x, y, 88, 44);
      const left = n === 11 ? d.left : q, ink = sel ? sure[1] : GREEN;
      words(c, a, x + 7, y + 12 - up, { align: 'left', ink, wide: 80 }); words(c, n === 11 ? { aa: 'RDY', guns: 'OFF' }[d.mode] || (d.land ? 'OFF' : 'COOL') : b, n === 11 ? x + 80 : x + 7, y + 31 + up, { align: n === 11 ? 'right' : 'left', ink, wide: 80 });
      if (left) { const bx = right ? x - 18 : x + 88; if (sel) { c.fillStyle = sure[0]; c.fillRect(bx, y + 9, 18, 26); } c.strokeRect(bx, y + 9, 18, 26); words(c, left, bx + 9, y + 22, { ink, h: 15, wide: 19 }); }
      words(c, n, right ? 432 : 33, y + 22, { w: 9, h: 19, p: 13, align: right ? 'left' : 'right', thick: 2.4 });
    });
    const own = d.pro && d.pro.name && d.mode !== 'aa' ? d.pro : null;                                                  // a profile: its own mode, its name, and how it is let go
    words(c, d.mode === 'aa' ? 'AIR-TO-AIR' : own ? own.mode : MODE[d.mode], 237, 160);
    if (own) [own.rel, own.fuze].forEach((s, i) => s && words(c, s, 237, 217 + i * 17));
    const held = own ? own.name : d.sta && d.mode !== 'aa' ? 'M/' + d.hung.find(q => q[0] === d.sta)[1] : d.wpn;
    if (held || d.mode === 'aa') { words(c, d.mode === 'aa' ? 'AIR-AIR' : held, 237, 186, { w: 10, h: 17, thick: 2.2, wide: 112 }); c.strokeStyle = GREEN; line(c, [188, 200], [288, 200]); }
    else { c.fillStyle = sure[0]; c.fillRect(182, 173, 112, 27); words(c, 'WPNS OFF', 238, 187, { w: 9, h: 17, ink: sure[1], wide: 104 }); }
    const hot = d.gun !== 'safe' && d.arm === 'arm' && d.mode !== 'nav';                                                // and so is the gun
    if (d.pro && d.pro.eo) electro(c);
    const train = d.arm === 'train';
    if (!train) { c.fillStyle = hot ? sure[0] : '#e4e6e8'; c.fillRect(168, 348, 138, 38); }                                // in training it is bare letters
    words(c, d.rounds + ' ' + d.ammo, 237, 367, { w: 11, h: 21, p: 17, ink: train ? GREEN : hot ? sure[1] : '#2a2c30', thick: 2, wide: 130 });
    if (train) { c.fillStyle = sure[0]; c.fillRect(196, 112, 84, 20); words(c, 'TRAINING', 238, 122, { ink: sure[1], wide: 80 }); }
    tab(c, TABWORDS[side].slice(0, 4), 'DSMS');
  },
};
/* ---------------- the pages behind the stores page ---------------- PROFILE CONTROL, PROFILE SETTINGS and PROFILES, on the same sheet: pages 240 to 242 and 268 to 270. What they show is storesPicture() of dsms.js */
const LEFT = { align: 'left' }, RIGHT = { align: 'right' }, INKED = { ink: '#0d3a20', box: GREEN };
/* a word along the top: an arrow for what opens a page, a round mark for what does something now, filled if it has something to do */
const top = (c, i, s, mark, full) => { const l = [].concat(s), w = l[0].length * 9.5 * BIG / 2; words(c, l[0], COL[i] + 4, 26, full ? INKED : {}); if (l[1]) words(c, l[1], COL[i] + 4, 26 + 15 * BIG, {}); if (mark === '@') now(c, COL[i] - w - 5, 26); else words(c, mark, COL[i] - w - 6, 26); };
/* a setting beside its button: two lines, and the sign between them and the button, `[` `]` for one that takes what was typed */
const now = (c, x, y) => { c.strokeStyle = c.fillStyle = GREEN; c.lineWidth = 1.8; ring(c, x, y, 5); c.beginPath(); c.arc(x, y, 2.1, 0, 7); c.fill(); };
const pad = (c, x, y) => { c.strokeStyle = GREEN; c.lineWidth = 1.8; c.strokeRect(x - 3.5, y - 7, 7, 14); };
function setting(c, side, y, a, b, sign) {
  const r = side === 'R', x = r ? 452 : 30, o = r ? RIGHT : LEFT, up = 9 * Math.min(1.1, BIG); words(c, a, x, b ? y - up : y, o); if (b) words(c, b, x, y + up, o);
  const X = r ? 465 : 17; if (sign === '[]') pad(c, X, y); else if (sign === '@') now(c, X, y); else if (sign) words(c, sign, X, y);
}
const rowOf = k => k <= 10 ? ['R', ROW[k - 6]] : ['L', ROW[20 - k]];
function sheet(c, P, title) {
  c.strokeStyle = GREEN; c.lineWidth = 2.4; c.strokeRect(118, 74, 240, 336); line(c, [118, 124], [358, 124]);
  words(c, P.head, 238, 88); words(c, title, 238, 109);
  const gap = Math.min(25, 278 / P.rows.length);
  P.rows.forEach(([a, b, set], i) => { const y = 139 + i * gap; words(c, a, 127, y, { ...LEFT, wide: 148 }); words(c, b, 282, y, LEFT); if (set) { c.lineWidth = 1.6; line(c, [277, y + 10], [277 + b.length * 9.5 * BIG + 4, y + 10]); } });
  c.lineWidth = 2; for (let n = 1; n <= 11; n++) { const x = 72 + (n - 1) * 32, on = P.on.includes(n); if (on) { c.fillStyle = GREEN; c.fillRect(x, 416, 32, 24); } c.strokeStyle = GREEN; c.strokeRect(x, 416, 32, 24); words(c, n, x + 16, 428, { ...(on ? { ink: '#0d3a20' } : {}), h: 11, wide: 24 }); }
}
const big = (c, l, y) => l.forEach((s, i) => words(c, s, 238, y + i * 24, { w: 10, h: 17, p: 14 / BIG, thick: 2 }));
const HUNG = { 'GBU-12': '1 GBU-12D/B' }, LJDAM = 'GBU-54', RKTL = 'M-151L';
const hangsThere = (c, P) => { const few = [LJDAM, RKTL].includes(P.inv.what); ['STA ' + P.inv.sta, P.inv.what === RKTL ? '' : 'PYLON', P.inv.hof ? '1 CBU-105' : P.inv.what === RKTL ? '21 M-151L' : HUNG[P.inv.what] || '1 ' + P.inv.what].forEach((s, i) => { words(c, s, 238, 202 + i * 25, { w: 9, h: 16, thick: 2 }); if (i < (few ? 1 : 2)) { c.strokeStyle = GREEN; c.lineWidth = 1.6; line(c, [238 - s.length * 7.4, 214 + i * 25], [238 + s.length * 7.4, 214 + i * 25]); } }); };
/* with Mavericks on board, how long they have been warming up: pages 321 and 322. It stands still in here */
const electro = c => { c.strokeStyle = GREEN; c.lineWidth = 1.8; c.strokeRect(318, 422, 122, 19); words(c, 'EO 00:06:20', 379, 432, { wide: 114, h: 10.5 }); };
/* ---------------- the steerpoints on the map ---------------- squares with their number; the SPI is the white mark like a hat, and with every sensor on it the square is yellow and an arrow leads from there to you: pages 296 and 299. The inner ring is 5 miles */
const MILE = 104 / 5;
function points(c, P) {
  const at = ([x, y]) => [240 + x * MILE, 238 - y * MILE], [u, v] = at(P.spi), n = Math.hypot(u - 240, v - 238) || 1;
  for (const [name, x, y] of P.list) { const [X, Y] = at([x, y]); if (Math.hypot(X - 240, Y - 238) > 236) continue; const on = Math.hypot(X - u, Y - v) < 5; c.strokeStyle = on ? '#f0dc3c' : GREEN; c.lineWidth = 2.6; c.strokeRect(X - 13, Y - 13, 26, 26); c.fillStyle = GREEN; c.fillRect(X - 1.5, Y - 1.5, 3, 3); words(c, name, X + 22, Y, { h: 13, box: BLACK, ...(on ? { ink: '#f0dc3c' } : {}) }); }
  if (n > 236) return; if (P.line) { c.strokeStyle = c.fillStyle = '#f0dc3c'; c.lineWidth = 2; const a = (240 - u) / n, b = (238 - v) / n; c.setLineDash([9, 6]); if (n > 50) line(c, [u + a * 16, v + b * 16], [240 - a * 26, 238 - b * 26]); c.setLineDash([]); if (n > 50) { path(c, [[240 - a * 15, 238 - b * 15], [240 - a * 28 - b * 5, 238 - b * 28 + a * 5], [240 - a * 28 + b * 5, 238 - b * 28 - a * 5]]); c.fill(); } }
  c.strokeStyle = '#eef0f0'; c.lineWidth = 2.2; line(c, [u - 10, v + 8], [u - 10, v + 1], [u - 5, v + 1], [u - 5, v - 7], [u + 5, v - 7], [u + 5, v + 1], [u + 10, v + 1], [u + 10, v + 8], [u - 10, v + 8]);
}
/* ---------------- his message has come ---------------- NEW TASKING over whatever page is up, NEW MSG in the corner, and the last word along the bottom is ACK: page 290 */
function mail(c, m) {
  if (m.small) { c.fillStyle = '#e4e6e8'; c.fillRect(422, 388, 42, 66); ['NEW', 'MSG'].forEach((s, i) => words(c, s, 443, 410 + i * 20, { ink: '#2a2c30', wide: 38 })); c.fillStyle = BLACK; c.fillRect(COL[4] - 26, TABS - 10, 52, 20); words(c, 'ACK', COL[4], TABS); }
  if (m.box) { c.fillStyle = '#e4e6e8'; c.fillRect(100, 292, 276, 82); words(c, 'NEW TASKING', 238, 333, { w: 12, h: 21, p: 17.6 / BIG, ink: '#2a2c30', thick: 2 / BIG }); }
}
/* ---------------- the page of the targeting pod ---------------- pages 176, 177, 184, 262, 304 and 328. The picture itself is laid down before this, in mfcd(): green words on black slips over it, and the pod's own writing in white */
const SLIP = 'rgba(7,10,9,.93)', WHITE = '#e8eaec';
/* the sensor of interest has this frame through its words, on the pages of the pod and of the Maverick */
const interest = c => { c.strokeStyle = GREEN; c.lineWidth = 3; c.strokeRect(27, 27, 426, 428); };
function podPage(c, d, side) {
  const k = { box: SLIP }, s = d.state, live = s === 'ag', K = (w, x, y, o) => words(c, w, x, y, { ...k, ...o }), WL = { ink: WHITE, w: 9.5 / BIG, h: 15 / BIG, p: 13.4 / BIG, thick: 2.6 / BIG, rim: 'rgba(0,0,0,.62)' }, bar = s !== 'off' && s !== 'cold', up = 9 * BIG;
  if (live && d.soi) interest(c);
  if (live) {
    words(c, 'M4', 64, 80, WL); c.fillStyle = WHITE; c.fillRect(240 + d.looks[0] * 165 - 3, 242 - d.looks[1] * 165 - 3, 6, 6); arrow(c, 350, 82, d.north); words(c, '1', 58, 337, WL); if (d.yard) words(c, d.yard, 372, 229, WL);
    if (d.track) words(c, d.track, 204, 350, WL); const beam = { LSR: 'L', IR: 'P', BTH: 'B' }[d.beam]; if (d.armed) words(c, beam, 291, 350, WL); if (d.track && d.fires !== 2) words(c, d.fires ? beam : 'T', 340, 350, WL); if (d.nm) words(c, d.nm, 410, 350, WL);
  }
  if (!d.cntl || !live) K(d.z + 'Z', 25, 19); K(d.naro ? 'NARO' : 'WIDE', 12, 19 + 22, LEFT); K(d.cam, 468, 19, RIGHT); K(live || s === 'stby' ? d.alt : 0, 468, 41, RIGHT);
  if (bar) {
    K((d.cntl && live ? '\u2192RTN' : '\u2192CNTL'), COL[0] - 1, 19); K('A-G', COL[1] + 4, 19, live ? INKED : {}); K('STBY', COL[2] + 4, 19, s === 'stby' || s === 'last' ? INKED : {}); K('A-A', COL[3] + 6, 19);
  }
  if (live && !d.cntl) { if (d.cam !== 'CCD') { const x = COL[4] + (d.alt > 9999 ? 2 : 16); K('B-S', x, 19); K('-' + d.bore, x, 41); } K('LSS  ', 462, ROW[0] - 5, RIGHT); c.fillStyle = SLIP; c.fillRect(447, ROW[0] - 15, 18, 20); now(c, 456, ROW[0] - 5); K(d.beam + '~', 458, ROW[1] - 4, RIGHT); if (d.cam !== 'CCD') { const y = ROW[0]; c.fillStyle = GREEN; path(c, [[24, y - 22], [15, y - 10], [33, y - 10]]); c.fill(); path(c, [[24, y + 34], [15, y + 22], [33, y + 22]]); c.fill(); K('4G', 24, y + 6); K('~GAIN', 14, ROW[2] - 6, LEFT); } }
  if (live && d.cntl) {
    const set = (sd, y, a, b, sign) => { const r = sd === 'R', x = r ? 452 : 30, o = r ? RIGHT : LEFT; K(a, x, b ? y - up : y, o); if (b) K(b, x, y + up, o); const X = r ? 466 : 16; if (sign === '~') return words(c, sign, X, y, k); c.fillStyle = SLIP; c.fillRect(X - 9, y - 11, 18, 22); if (sign === '[]') pad(c, X, y); else now(c, X, y); };
    set('L', ROW[0], 'TAAF', '0', '[]'); set('L', ROW[1], 'FRND', 'ON', '~'); set('L', ROW[2], 'L', String(d.code), '[]'); set('L', ROW[3], 'LSS', '1688', '[]'); if (d.cam !== 'CCD') set('L', ROW[4], 'INT', 'COLD', '~');
    set('R', ROW[0], 'FOCUS', 'RESET', '@'); set('R', ROW[1], 'LL', '', '~'); set('R', ROW[2], 'LATCH', d.latch, '~'); set('R', ROW[3], 'METRIC', '', '~'); if (d.cam !== 'CCD') set('R', ROW[4], 'AGC', '', '~');
  }
  if (live) { K(d.time, 14, 388, LEFT); K(d.at, 246, 412); K('L' + d.code, 170, 433); K(d.el || '0', 300, 433); if (d.clock) K(d.clock, 464, 390, RIGHT); }
  else if (bar) { K('SVC', 30, ROW[2], LEFT); now(c, 17, ROW[2]); }
  if (s === 'off') words(c, 'TGP OFF', 238, 122, { w: 11, h: 19, p: 15.5, thick: 2.3 }); if (s === 'cold' || s === 'warm') words(c, 'NOT TIMED OUT', 238, 122, { w: 11, h: 19, p: 15.5 / BIG, thick: 2.3 });
  if (s === 'warm' || s === 'last') words(c, 'FLIR HOT', 238, 68, { ink: WHITE, box: SLIP });
  if (!d.soi) flag(c, 'NOT SOI', 240, live ? 383 : 393);
  const t = TABWORDS[side].slice(0, s === 'off' || s === 'cold' ? 4 : 5); t.forEach((w, i) => words(c, w, COL[i], TABS, w === 'TGP' ? INKED : k));
}
/* the N with its arrow: which way north lies in the picture */
function arrow(c, x, y, [u, v]) { const n = Math.hypot(u, v) || 1, a = u / n, b = -v / n, l = 27; c.strokeStyle = WHITE; c.lineWidth = 2.4; line(c, [x - a * l, y - b * l], [x + a * l, y + b * l]); line(c, [x + a * (l - 7) - b * 4, y + b * (l - 7) + a * 4], [x + a * l, y + b * l], [x + a * (l - 7) + b * 4, y + b * (l - 7) - a * 4]); words(c, 'N', x, y, { ink: WHITE, w: 12 / BIG, h: 18 / BIG, thick: 2.6 / BIG }); }
const STORES = {
  prof(c, P) {
    top(c, 0, 'STAT', '\u2192'); top(c, 1, ['PROF', 'MAIN'], '\u2192'); if (!P.gps || P.dirty) top(c, 2, 'SAVE', '@', P.dirty);
    words(c, P.name, 12, ROW[0] + 26, { ...LEFT, ...INKED, wide: 98 }); setting(c, 'L', ROW[2], 'NEW', '', '[]'); setting(c, 'L', ROW[4], 'CHG', 'SET', '\u2192');
    if (P.gps) { if (P.head === 'CBU-105') setting(c, 'R', ROW[0], P.rel, '', '~'); setting(c, 'R', ROW[1], P.fuze); setting(c, 'R', ROW[4], 'MODE', P.mode); return sheet(c, P, 'PROFILE CONTROL'); }
    setting(c, 'R', ROW[0], P.rel, '', '~'); if (P.fuze) setting(c, 'R', ROW[1], P.fuze, '', '~'); if (P.qty) setting(c, 'R', ROW[2], 'RIP QTY', String(P.qty), '[]'); if (P.ft) setting(c, 'R', ROW[3], 'FT', String(P.ft), '[]'); setting(c, 'R', ROW[4], 'MODE', P.mode, '~');
    sheet(c, P, 'PROFILE CONTROL');
  },
  set(c, P) {
    top(c, 0, 'STAT', '\u2192'); top(c, 1, 'RET', '\u2192'); if (!P.gps || P.dirty) top(c, 2, 'SAVE', '@', P.dirty); words(c, P.name, 124, 59, { ...LEFT, ...INKED });
    for (const [k, a, b, sign] of P.sets) setting(c, rowOf(k)[0], rowOf(k)[1], a, b, sign || '[]');
    sheet(c, P, 'PROFILE SETTINGS');
  },
  /* the inventory: the stations without their boxes, one of them, and the page of what hangs there: page 321 */
  inv(c, P, d) {
    top(c, 0, 'STAT', '\u2192'); words(c, '6', 237, 34, { w: 10, h: 19, thick: 2.4 }); words(c, 'INVENTORY', 238, 112, { w: 11, h: 19, p: 15 / BIG, thick: 2.2 });
    d.hung.forEach(([n, a, b, q]) => { const right = n > 6, y = 68 + (right ? n - 7 : 5 - n) * 66, x = right ? 341 : 51; words(c, a, x, y + 10, { ...LEFT, wide: 80 }); if (b || n === 11) words(c, n === 11 ? 'OFF' : b, n === 11 ? 412 : x, y + 31, { align: n === 11 ? 'right' : 'left', wide: 80 }); words(c, n, right ? 432 : 33, y + 22, { w: 9, h: 19, p: 13, align: right ? 'left' : 'right', thick: 2.4 });
      const left = n === 11 ? d.left : q; if (left) { const bx = right ? x - 25 : x + 81; c.strokeStyle = GREEN; c.lineWidth = 2; c.strokeRect(bx, y + 9, 18, 26); words(c, left, bx + 9, y + 22, { h: 15, wide: 19 }); } });
  },
  sel(c, P) {
    top(c, 0, 'STAT', '\u2192'); top(c, 1, 'RET', '\u2192'); top(c, 2, ['INV', 'STAT'], '@'); words(c, 'HOME', COL[3], 26); words(c, 'TER', COL[3], 26 + 15 * BIG); top(c, 4, ['CLR', 'STA'], '@');
    setting(c, 'L', ROW[0], 'RACK', '', '\u2192'); if (P.inv.what === 'GBU-12' || P.inv.what === RKTL) setting(c, 'L', ROW[4], 'ROCKET', '', '\u2192'); ['BOMB', 'CBU', 'GBU', 'MISC'].forEach((s, i) => setting(c, 'R', ROW[i], s, '', '<'));
    big(c, ['INVENTORY', 'SELECT'], 96); words(c, P.inv.what === RKTL ? 'TER+STORE DETECTED' : P.inv.hof || P.inv.what === LJDAM ? P.inv.what + ' DETECTED' : 'STORE DETECTED', 238, 374); hangsThere(c, P);
  },
  /* and page 360, with less on it */
  gbu(c, P) {
    const old = P.inv.what !== LJDAM; top(c, 0, 'STAT', '\u2192'); top(c, 1, 'RET', '\u2192'); if (old) { words(c, 'QTY', COL[4], 26); words(c, '1', COL[4], 26 + 15 * BIG); } big(c, [P.inv.what, 'INVENTORY'], 82); hangsThere(c, P);
    setting(c, 'L', ROW[0], 'NOSE FZ', 'NONE', '~'); setting(c, 'L', ROW[2], 'TAIL FZ', 'FMU139LD', '~'); setting(c, 'L', ROW[3], 'TAIL SET', '4.0', '~'); if (old) { setting(c, 'L', ROW[4], 'SERIES', 'D/B', '~'); setting(c, 'R', ROW[0], 'MNT', 'PYLON', '~'); }
    setting(c, 'R', ROW[1], 'LSR CODE', P.inv.code, '[]'); setting(c, 'R', ROW[3], 'LOAD', '', '@'); setting(c, 'R', ROW[4], 'LOAD', 'SYM', '@');
  },
  /* page 370 */
  rkt(c, P) {
    top(c, 0, 'STAT', '\u2192'); top(c, 1, 'RET', '\u2192'); top(c, 3, ['LAU', '3'], ''); pad(c, COL[3] - 26, 26); top(c, 4, ['QTY', '21'], ''); pad(c, COL[4] - 26, 26); big(c, ['ROCKET', 'INVENTORY'], 96); hangsThere(c, P);
    setting(c, 'L', ROW[0], 'M-151L', 'APKWS', '~'); setting(c, 'L', ROW[1], 'POD SET', 'SINGLE', '~'); setting(c, 'L', ROW[2], 'LSR CODE', P.inv.code, '[]');
    setting(c, 'R', ROW[0], 'MNT', 'TER', '~'); setting(c, 'R', ROW[1], 'MOTOR', 'MK66', '~'); setting(c, 'R', ROW[2], 'LAUNCHER', 'LAU131', '~'); setting(c, 'R', ROW[3], 'LOAD', '', '@'); setting(c, 'R', ROW[4], 'LOAD', 'SYM', '@');
  },
  /* page 312 */
  cbu(c, P) {
    top(c, 0, 'STAT', '\u2192'); top(c, 1, 'RET', '\u2192'); big(c, ['CBU-105', 'INVENTORY'], 82); hangsThere(c, P);
    setting(c, 'L', ROW[0], 'FZU39', 'YES', '~'); setting(c, 'L', ROW[1], 'FNC TIME', '2.23 - S', '~'); setting(c, 'L', ROW[2], 'HOF', P.inv.hof, '~'); setting(c, 'R', ROW[3], 'LOAD', '', '@'); setting(c, 'R', ROW[4], 'LOAD', 'SYM', '@');
  },
  list(c, P) {
    const x = [118, 238, 344, 398], y = i => 156 + i * 17.6, tri = (X, Y, k) => { c.fillStyle = GREEN; path(c, [[X, Y - 9 * k], [X - 13, Y + 8 * k], [X + 13, Y + 8 * k]]); c.fill(); };
    top(c, 0, 'STAT', '\u2192'); if (P.at) top(c, 2, ['VIEW', 'PRO'], '@');
    const name = P.names[P.at]; tri(52, ROW[0] - 10, 1); words(c, name, 52, ROW[0] + 24, { ...(name === P.act ? INKED : {}), wide: 84 }); tri(52, ROW[0] + 58, -1); setting(c, 'L', ROW[3], 'ACT', 'PRO', '@');
    if (P.at) { tri(436, ROW[0] - 10, 1); words(c, 'MOVE', 436, ROW[0] + 24); tri(436, ROW[0] + 58, -1); setting(c, 'R', ROW[3], 'PRO', 'ON', '~'); }
    c.strokeStyle = GREEN; c.lineWidth = 2.4; c.strokeRect(x[0], 74, 280, y(15) - 74); words(c, 'PROFILES', 258, 91); if (P.name && !P.act) words(c, P.name, 146, 128, { ...LEFT, ...INKED });
    P.names.forEach((n, i) => { const on = n === (P.act || 'WPNS OFF') && (P.act || !P.name), ink = on ? '#0d3a20' : GREEN; if (on) { c.fillStyle = GREEN; c.fillRect(x[0], y(i), 280, 17.6); }
      const o = { ...LEFT, ink, w: 6.2, h: 8.8, p: 8.6, thick: 1.5 }; words(c, n, x[0] + 9, y(i) + 9, { ...o, wide: 110 }); words(c, i ? n : '--------', x[1] + 9, y(i) + 9, { ...o, wide: 98 }); words(c, 'ON', x[2] + 15, y(i) + 9, o); });
    c.strokeStyle = GREEN; c.lineWidth = 1.8; for (let i = 0; i < 15; i++) line(c, [x[0], y(i)], [x[3], y(i)]); for (const X of [x[1], x[2]]) line(c, [X, y(0)], [X, y(15)]);
    words(c, '\u2192', x[0] - 13, y(P.at) + 9, { w: 9, h: 14, thick: 2.4 });
    c.strokeStyle = '#e4e6e8'; c.lineWidth = 2.6; c.strokeRect(405, y(0) + 12, 8, y(15) - y(0) - 24); path(c, [[409, y(0) - 4], [403, y(0) + 11], [415, y(0) + 11]]); c.stroke(); path(c, [[409, y(15) + 2], [403, y(15) - 11], [415, y(15) - 11]]); c.stroke();
  },
};
export function mfcd(g) {
  const s = { ...MFCD[g.side][g.view], ...g }, edge = s.clip || four(s.corners);
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...(g.near ? { near: g.near, ...(g.close ? { close: g.close } : {}) } : {}), ...frame(edge),
    data: S => mfcdPicture(S, g.side),
    draw(c, d, A) {
      c.save();
      BIG = g.big || 1;
      if (g.face) A.face(g.face);
      path(c, edge); if (!g.face) { c.strokeStyle = s.glass[1][1]; c.lineWidth = 3; c.stroke(); } c.clip();                    // a hair over the edge, where the old picture shines through
      const q4 = (d.p === 'tgp' || d.p === 'mav') && s.full || s.corners, m = homography(q4, 480, 480), f = c.createLinearGradient(0, m.at(240, 0)[1], 0, m.at(240, 480)[1]);
      for (const [v, ink] of s.glass) f.addColorStop(v, ink);
      if (!g.face || d.p !== 'dark') { c.fillStyle = f; c.fillRect(0, 0, W, H); }
      if (d.p === 'blue') { c.fillStyle = '#1c9eb8'; c.fillRect(0, 0, W, H); }
      if (d.p === 'tgp' && d.state !== 'off' && d.state !== 'cold') { c.fillStyle = d.state === 'warm' ? 'rgb(74,78,78)' : '#040505'; c.fillRect(0, 0, W, H); }
      /* one piece, not sixteen: a whole country is painted into it */
      if (d.video) { c.save(); c.transform(...m.lie(240, 240)); podPicture(c, [0, 0, 480, 480], d.video, { cross: [.05, d.track ? ARM : LONG], brackets: .29, line: 2.3, gate: GATE }); c.restore(); }
      if (d.p !== 'dark' && d.p !== 'blue') lay(c, q4, 480, 480, q => { PAGES[d.p](q, d, g.side); if (d.mail) mail(q, d.mail); ars(q, d, d.p === 'tad' ? BLACK : d.p === 'tgp' && SLIP); if (d.soi && d.p !== 'tgp' && d.p !== 'mav') { q.strokeStyle = GREEN; q.lineWidth = 3; q.strokeRect(9, 9, 462, 462); } });
      if (d.night && d.p !== 'dark') { c.fillStyle = NIGHT; c.fillRect(0, 0, W, H); }
      BIG = 1; c.restore();
    },
    read: S => mfcdSays(S, g.side),
  };
}

/* ============================================================
   THE CDU     cdu({ id, view, name, corners, clip, glass, face, art })
   The sheet is ten lines of 24 letters of dots, 146 by 104: `corners` are those of the lettering. `edge` is the glass
   itself, and `shade` the part of it that lies in the dark in that photo.
   ============================================================ */
export const CDU = {
  cdu: { corners: [[526.7, 242.3], [810.9, 112.5], [608, 404.9], [908.1, 272]], edge: [[527, 233], [530, 226], [797, 104.6], [806, 105], [812, 110], [901, 272], [902, 281], [897, 286], [626, 411.5], [617, 412], [611, 407]], glass: ['rgb(57,63,67)', 'rgb(52,59,62)'] },
  oxy: { corners: [[205.4, 1015.5], [472, 765.9], [375.6, 1165.4], [656, 895.2]], edge: [[205, 1012], [203, 1004], [452, 762], [463, 757], [474, 760], [650, 896], [655, 908], [651, 918], [472, 1080], [270, 1080]], glass: ['rgb(58,66,66)', 'rgb(60,68,69)'],
    shade: [[190, 1080], [190, 990], [345, 855], [372, 890], [397, 930], [420, 975], [440, 1025], [455, 1080]], dark: 'rgb(14,18,26)' },
  raft: { corners: [[11.5, 85.8], [177.2, -76.8], [118.8, 174.2], [285.3, 15]], edge: [[10, 84], [11, 76], [48, 37], [90, 0], [272, 0], [283, 7], [288, 15], [284, 24], [121, 176], [113, 180], [105, 175]], glass: ['rgb(82,90,84)', 'rgb(90,97,91)'],
    shade: [[-20, 60], [42, 30], [60, 49], [80, 64], [97, 78], [114, 97], [131, 115], [148, 134], [170, 156], [170, 200], [0, 200]], dark: 'rgb(17,23,40)' },
};
export function cdu(g) {
  const s = { ...CDU[g.view], ...g };
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...(g.near ? { near: g.near } : {}), ...frame(s.edge),
    data: S => ({ s: cduLines(S)?.join('\n') ?? null }),
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face);
      path(c, s.edge); c.clip();
      if (!g.face) { const q = four(s.corners), f = c.createLinearGradient(...q[3], ...q[1]); f.addColorStop(0, s.glass[0]); f.addColorStop(1, s.glass[1]); c.fillStyle = f; c.fillRect(0, 0, W, H);
        if (s.shade) { path(c, s.shade); c.fillStyle = c.strokeStyle = s.dark; c.fill(); c.globalAlpha = .28; for (const w of [16, 10, 5]) { c.lineWidth = w; c.stroke(); } c.globalAlpha = 1; } }                    // the shadow that lies on it in this photo
      if (d.s !== null) lay(c, s.corners, 146, 104, q => { q.fillStyle = CDUGREEN; d.s.split('\n').forEach((l, i) => dots(q, l, 1, 2 + i * 10.3)); });
      c.restore();
    },
    read: cduSays,
  };
}

/* ============================================================
   COUNTERMEASURES     cmsp({ id, view, name, corners, … })   cmsc({ id, view, name, windows, … })
   ============================================================ */
/* two lines of nineteen letters, on a sheet 117 by 25 dots */
export const CMSP = {
  rfront: { corners: [[678, 596.7], [901.2, 506.2], [707.5, 647.5], [931.2, 555]], glass: 'rgb(20,21,20)' },
  engine: { corners: [[1306, 940.7], [1589.3, 930.7], [1316, 1003.3], [1601.7, 995]], glass: 'rgb(17,18,18)' },
};
export function cmsp(g) {
  const s = { ...CMSP[g.view], ...g };
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(four(s.corners)),
    data: S => ({ l: cmspLines(S) }),
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face); else { path(c, four(s.corners)); c.fillStyle = s.glass; c.fill(); }
      if (d.l) lay(c, s.corners, 117, 25, q => { q.fillStyle = LED; q.shadowColor = LED; q.shadowBlur = 2; const [a, b] = d.l;
        a.forEach((t, i) => dots(q, t, 1.7 + (i * 5 + (t.length === 1 ? 2 : 0)) * 6, 5.2)); b.forEach((t, i) => dots(q, t, 1.7 + i * 30, 15)); }, 1);
      c.restore();
    },
    read: S => { const l = cmspLines(S); return !l ? 'dark' : l[1].map((k, i) => k + ' ' + l[0][i]).join(', '); },
  };
}
/* three windows of eight letters, 49 by 9 dots each: jammer, missile warner, dispenser */
export const CMSC = {
  front: { ml: [825.5, 547.5, 13, 0], windows: [[[680.5, 450.5], [818, 452.5], [682, 476.7], [818, 478.2]], [[683, 495.7], [818, 496.7], [683.7, 520], [818, 521.5]], [[840.5, 452], [977.5, 454.5], [840, 478.7], [977.5, 480.5]]], glass: 'rgb(17,17,17)' },
  hud: { ml: [841, 912.5, 13, -5], windows: [[[702, 836], [830.5, 823], [704.5, 862], [832.5, 847.5]], [[704, 878], [832, 864.6], [707, 904], [835, 890]], [[850.5, 818.5], [975, 805], [853, 844.5], [977.5, 830.5]]], glass: 'rgb(18,18,18)' },
};
/* ML, missile launch: a small square cap that glows red. [x, y, how wide, its lean] */
function launchLight(c, [x, y, w, turn]) {
  c.save(); c.translate(x, y); c.rotate(turn * RAD); c.shadowColor = 'rgba(255,40,40,.9)'; c.shadowBlur = 9;
  const f = c.createRadialGradient(0, 0, 0, 0, 0, w * .72); f.addColorStop(0, 'rgb(255,120,110)'); f.addColorStop(.35, 'rgb(226,48,48)'); f.addColorStop(1, 'rgb(128,16,18)');
  c.fillStyle = f; c.fillRect(-w / 2, -w / 2, w, w); c.restore();
}
export function cmsc(g) {
  const s = { ...CMSC[g.view], ...g };
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame([...s.windows.flatMap(four), [s.ml[0] - 16, s.ml[1] - 16], [s.ml[0] + 16, s.ml[1] + 16]]),
    data: S => { const w = cmscWords(S), ml = S.caution.mlLt ? 1 : 0; return !w ? { on: 0, ml } : { on: 1, ml, jmr: w.jmr, mws: w.mws, disp: w.disp ? w.disp.prog + w.disp.chaff + ' ' + w.disp.flares : 'OFF', mode: w.disp ? w.disp.mode : '' }; },
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      if (d.ml) launchLight(c, s.ml);
      s.windows.forEach((q, i) => {
        if (!g.face) { path(c, four(q)); c.fillStyle = s.glass; c.fill(); }
        if (d.on) lay(c, q, 49, 9, k => { k.fillStyle = LED; dots(k, [d.jmr, d.mws, d.disp][i], 1, 1);
          if (i === 2 && d.mode) { dots(k, d.mode, 25, 1, .68, 1); k.fillRect(25, 7, 5, 1); } }, 1);            // the mode is a small letter over a bar
      });
    },
    read: S => { const w = cmscWords(S); return !w ? 'dark' : (S.caution.mlLt ? 'ML lit red, ' : '') + `JMR ${w.jmr}, MWS ${w.mws}, ` + (w.disp ? `program ${w.disp.prog}, chaff ${w.disp.chaff}, flares ${w.disp.flares}, mode ${w.disp.mode}` : 'dispenser OFF'); },
  };
}

/* ============================================================
   THE RADAR WARNING SCOPE     rwrScope({ id, view, name, at:[x, y], r, … })
   Its rings and lines are printed. The set itself draws four little marks round the middle, and what it hears.
   `at` is the middle in the photo, `rx`, `ry` the rim, `turn` its lean.
   ============================================================ */
export const RWR = {
  front: { at: [479, 589.8], rx: 109, ry: 105, turn: 1, glass: 'rgb(38,44,48)' },
  hud: { at: [494.6, 1001], rx: 113, ry: 108, turn: -4, glass: 'rgb(38,44,48)' },
};
export function rwrScope(g) {
  const s = { ...RWR[g.view], ...g }, [x, y] = s.at;
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame([[x - s.rx, y - s.ry], [x + s.rx, y + s.ry]], 2),
    data: rwrPicture,
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face);
      c.translate(x, y); c.rotate(s.turn * RAD); c.scale(s.rx / 100, s.ry / 100);
      if (!g.face) for (const [a, b] of [[0, -10], [0, 10], [-10, 0], [10, 0]]) dab(c, a - 4.5, b - 4.5, 9, 9, s.glass, 1);
      if (d.on) {
        c.strokeStyle = c.fillStyle = '#22d32e'; c.lineWidth = 3; c.lineCap = 'butt';
        for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * 90 * RAD); line(c, [0, -14], [0, -7]); line(c, [-4, -8], [4, -8]); c.restore(); }
        /* a roof: he flies. A circle: he tracks you, and it blinks while his missile is on its way. A diamond: of all of them the most dangerous. A half circle: the newest */
        const at = t => [Math.sin(t.brg * RAD) * t.out * 100, -Math.cos(t.brg * RAD) * t.out * 100], sign = { w: 7, h: 11, p: 10, ink: '#22d32e', thick: 2 };
        c.lineWidth = 2;
        for (const t of d.list) {
          const [X, Y] = at(t); words(c, t.sym, X, Y, sign); c.strokeStyle = '#22d32e'; c.lineWidth = 2; line(c, [X - 8, Y - 7.5], [X, Y - 12], [X + 8, Y - 7.5]);
          line(c, [X, Y - 18.5], [X + 18.5, Y], [X, Y + 18.5], [X - 18.5, Y], [X, Y - 18.5]);
          if (!t.lock) { c.beginPath(); c.arc(X, Y, 19, Math.PI, 0); c.stroke(); } else if (!t.off) ring(c, X, Y, 19);
        }
        if (d.m) { const [X, Y] = at(d.m); ring(c, X, Y, 19); words(c, 'M', X, Y, sign); }
      }
      c.restore();
    },
    read(S) { const d = rwrPicture(S); return !d.on ? 'dark' : d.list.length ? d.list.map(t => `${t.sym} at ${String((t.brg % 360 + 360) % 360).padStart(3, '0')}\u00b0, ${['searching', 'locked on you', 'missile launched'][t.lock]}`).join(', ') : 'on, nothing about'; },
  };
}

/* ============================================================
   THE CAUTION PANEL     cautionPanel({ id, view, name, cells, hidden, face, art })
   Four across and twelve down. `cells` gives the middle of four of them as [column, row, x, y], well apart; the others
   follow in perspective. A caption fills no more than its own cell, so lit letters lie over the printed ones.
   `hidden` lists the lamps something stands in front of; what leaves the picture is left out by itself.
   ============================================================ */
export const CAUTION = {
  rfront: { cells: [[0, 0, 881, 829.3], [3, 0, 1085, 735.7], [3, 11, 1279.7, 1044.7], [0, 3, 931.3, 913.3]], hidden: ['yawSas', 'gcas', 'laste', 'mode4', 'eacC', 'stall', 'apuGenC', 'convL', 'genL'] },
  oxy: { cells: [[3, 4, 123.8, 451.9], [3, 11, 350.6, 661], [1, 11, 186.3, 805], [1, 8, 92.5, 719.4]] },
  cdu: { cells: [[0, 9, 449, 42], [0, 11, 487, 114], [2, 11, 661, 41], [2, 10, 637, 5]] },
};
export function cautionPanel(g) {
  const s = { ...CAUTION[g.view], ...g }, m = through(s.cells), hidden = s.hidden || [];
  const items = PANEL.map(([k, w], i) => ({ k, w, u: i % 4, v: Math.floor(i / 4) })).filter(i => !hidden.includes(i.k) && inside(m.at(i.u, i.v), -14));                  // a cell that is half out of the picture still lights
  const edge = items.flatMap(({ u, v }) => [m.at(u - .5, v - .5), m.at(u + .5, v - .5), m.at(u + .5, v + .5), m.at(u - .5, v + .5)]);
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(edge),
    data: S => ({ on: litCaptions(S).map(([k]) => k).filter(k => items.some(i => i.k === k)).join() }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      const on = new Set(d.on.split(','));
      for (const { k, w, u, v } of items) {
        if (!on.has(k)) continue;
        c.save(); c.transform(...m.lie(u, v)); c.translate(u, v); c.scale(1 / 118, 1 / 48);                      // a cell with its share of the frame is 118 by 48
        c.fillStyle = 'rgba(24,34,18,.8)'; c.beginPath(); c.roundRect(-47, -17, 94, 34, 3); c.fill();             // the printed words go under the lit ones
        const l = w.split('|');
        c.shadowColor = CAPTION; c.shadowBlur = 4;
        if (w === '\u2014') { c.strokeStyle = CAPTION; c.lineWidth = 2.4; line(c, [-36, 0], [36, 0]); }
        else l.forEach((t, i) => words(c, t, 0, (i - (l.length - 1) / 2) * 15.5, { w: 6.6, h: 12, p: 8.7, ink: CAPTION, thick: 1.7, wide: 90 }));
        c.restore();
      }
    },
    read: panelSays,
  };
}
const inside = ([x, y], by) => x > by && y > by && x < W - by && y < H - by;
/* four points on a flat sheet and where they are in the photo: where is any other, and how does it lie there? */
function through(cells) {
  const M = [], v = [];
  for (const [u, t, x, y] of cells) { M.push([u, t, 1, 0, 0, 0, -u * x, -t * x]); v.push(x); M.push([0, 0, 0, u, t, 1, -u * y, -t * y]); v.push(y); }
  for (let i = 0; i < 8; i++) {
    let p = i; for (let r = i; r < 8; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]]; [v[i], v[p]] = [v[p], v[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k < 8; k++) M[r][k] -= f * M[i][k]; v[r] -= f * v[i]; }
  }
  const [a, b, e, d, f, h, g, k] = v.map((q, i) => q / M[i][i]);
  const at = (u, t) => { const z = g * u + k * t + 1; return [(a * u + b * t + e) / z, (d * u + f * t + h) / z]; };
  return { at, lie(u, t) { const z = g * u + k * t + 1, [X, Y] = at(u, t), n = [(a - X * g) / z, (d - Y * g) / z, (b - X * k) / z, (f - Y * k) / z]; return [...n, X - n[0] * u - n[2] * t, Y - n[1] * u - n[3] * t]; } };
}

/* ============================================================
   WORDS THAT LIGHT UP
   captions({ id, view, name, items:[{ lamp, words:'GUN|READY', at:[x, y], w, h, turn, ink, wipe, down }], none, face, art })
   `lamp` is a name in S.caution or a function of S. `at` is the middle of the cap in the photo and w, h its size: the
   words never get wider than that. `turn` is how far it leans, in degrees. `wipe` is the colour of the dark cap where the
   photo has it lit. `down` writes the letters one under the other.
   ============================================================ */
const isLit = (i, S) => typeof i.lamp === 'function' ? !!i.lamp(S) : !!S.caution[i.lamp];
export function captions(g) {
  const pts = g.items.flatMap(({ at: [x, y], w, h }) => { const r = Math.hypot(w, h) / 2 + 6; return [[x - r, y - r], [x + r, y + r]]; });
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(pts),
    data: S => ({ on: g.items.map(i => isLit(i, S) ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      g.items.forEach((it, i) => {
        const on = d.on[i] === '1', ink = it.ink || LAMP;
        if (!on && (!it.wipe || g.face)) return;
        c.save(); c.translate(...it.at); c.rotate((it.turn || 0) * RAD);
        if (it.wipe && !g.face) dab(c, -it.w / 2 + 3, -it.h / 2 + 3 - (it.reach || 0) * .7, it.w - 6, it.h - 6 + (it.reach || 0) * .7, it.wipe, 3);
        if (!on && it.dark) it.dark(c);
        if (on) {
          c.shadowColor = ink; c.shadowBlur = 4;
          if (it.mark) it.mark(c, ink);
          else if (it.down) { const l = [...it.words], p = it.h / l.length, k = Math.min(p * .72, it.w * 1.1); l.forEach((t, n) => words(c, t, 0, (n - (l.length - 1) / 2) * p, { w: k * .62, h: k, ink, thick: k * .15 })); }
          else { const l = String(it.words).split('|'), px = Math.min(it.h / l.length * .74, it.h * .42); l.forEach((t, n) => words(c, t, 0, (n - (l.length - 1) / 2) * it.h / l.length, { w: px * .56, h: px, p: px * .76, ink, thick: px * .13, wide: it.w * .94 })); }
        }
        c.restore();
      });
    },
    read: S => g.items.filter(i => isLit(i, S)).map(i => i.says || String(i.words).replace(/\|/g, ' ')).join(', ') || g.none || 'all dark',
  };
}
/* measured in the photos they are in; a view may say otherwise */
export const FRONT_LTS = {
  hud: [['gunReady', 'GUN|READY', 440.6, 842.8, -5, 'rgb(17,17,16)'], ['steerLt', 'STEERING|ENGAGED', 527.2, 834.4, -5, 'rgb(17,17,16)'], ['marker', 'MARKER|BEACON', 1078.9, 778.9, -5, 'rgb(14,14,14)'], ['canopyUnl', 'CANOPY|UNLOCKED', 1152.2, 771.7, -5, 'rgb(14,14,14)']],
  front: [['gunReady', 'GUN|READY', 435.5, 427.5, 1, 'rgb(16,16,15)'], ['steerLt', 'STEERING|ENGAGED', 521, 428.7, 1], ['marker', 'MARKER|BEACON', 1116, 436, 1], ['canopyUnl', 'CANOPY|UNLOCKED', 1206, 437.5, 1]],
};
export const frontLts = g => captions({ none: 'all dark', ...g, items: g.items || FRONT_LTS[g.view].map(([lamp, w, x, y, turn, wipe]) => ({ lamp, words: w, at: [x, y], w: 52, h: 27, turn, wipe })) });
export const GEAR_LTS = {                                   // L, N and R, a letter under a letter
  left: [['lSafe', 'L-SAFE', 291, 604, 12, 66, -3], ['nSafe', 'N-SAFE', 323, 584, 14, 72, -3], ['rSafe', 'R-SAFE', 365, 606, 14, 72, -3]],
  lfront: [['lSafe', 'L-SAFE', 1622, 151, 13, 66, 14], ['nSafe', 'N-SAFE', 1658, 142, 14, 76, 14], ['rSafe', 'R-SAFE', 1689, 182, 14, 74, 14]],
};
export const gearLts = g => captions({ none: 'all dark, gear up or moving', ...g, items: g.items || GEAR_LTS[g.view].map(([lamp, w, x, y, wide, high, turn]) => ({ lamp, words: w, at: [x, y], w: wide, h: high, turn, down: 1 })) });
export const TRIM_LT = { throttle: { at: [474, 654], w: 104, h: 44, turn: 14 }, lfront: { at: [713, 1003], w: 74, h: 46, turn: 36 } };
export const toTrim = g => captions({ none: 'dark', ...g, items: g.items || [{ lamp: 'toTrimLt', words: 'TAKE OFF|TRIM', ...TRIM_LT[g.view] }] });

/* ---------------- the angle of attack indexer ----------------
   slow, on speed, fast: strokes as they are in the photo, on dark glass */
export const INDEXER = {
  sight: { aoaSlow: { lines: [[284, 348, 293, 374], [312, 348, 303, 374]], cap: [276, 342, 44, 38] }, aoaOn: { ring: [297, 404, 14.5], cap: [276, 385, 44, 38] }, aoaFast: { lines: [[292.5, 434, 283.5, 460], [302, 434, 311, 460]], cap: [276, 428, 44, 38] }, thick: 6 },
  hud: { aoaSlow: { lines: [[320, 257, 327.3, 274], [340.6, 257, 336.6, 274]], cap: [314, 251, 34, 29] }, aoaOn: { ring: [334.4, 295.6, 9.2], cap: [320, 282, 30, 28] }, aoaFast: { lines: [[331.8, 319, 327.8, 335], [340.8, 319, 348.6, 335]], cap: [323, 314, 31, 26] },
  glass: { aoaSlow: 'rgb(15,15,14)', aoaOn: 'rgb(15,15,14)', aoaFast: ['rgb(38,37,34)', 'rgb(19,19,17)'] } } };
const INDEX = [['aoaSlow', 'V: slow'], ['aoaOn', 'circle: on speed'], ['aoaFast', 'roof: fast']];
export function indexer(g) {
  const s = INDEXER[g.view];
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(INDEX.flatMap(([k]) => { const [x, y, w, h] = s[k].cap; return [[x, y], [x + w, y + h]]; }), 6),
    data: S => ({ on: INDEX.map(([k]) => S.caution[k] ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      INDEX.forEach(([k], i) => {
        const it = s[k];
        if (!g.face && s.glass) dab(c, ...it.cap, s.glass[k], 2);
        if (d.on[i] !== '1') return;
        c.save(); c.strokeStyle = '#9fe03c'; c.lineWidth = s.thick || 4.2; c.lineCap = 'butt'; c.shadowColor = '#7ccf30'; c.shadowBlur = 5;
        if (it.ring) { const [x, y, r] = it.ring; ring(c, x, y, r, 196, 346); ring(c, x, y, r, 14, 166); } else it.lines.forEach(([x, y, X, Y]) => line(c, [x, y], [X, Y]));
        c.restore();
      });
    },
    read: S => INDEX.filter(([k]) => S.caution[k]).map(([, w]) => w).join(' and ') || 'dark',
  };
}

/* ---------------- the nav mode panel ----------------
   The words are printed. A mode that is on has a green triangle under it, and its word turns green: the two that are lit
   in the photo get a clean cap, and their word back in white. `at` is the middle of the triangle. */
const tri = (c, ink) => { c.strokeStyle = ink; c.lineJoin = 'miter'; c.lineWidth = 2; path(c, [[0, -8], [-16, 7.4], [16, 7.4]]); c.stroke(); c.lineWidth = 1.5; path(c, [[0, -2.4], [-7, 3.8], [7, 3.8]]); c.stroke(); };
export const NAV = {
  left: { hars: [1415.5, 830.5], egi: [1567.2, 829.6], tisl: [1630, 829], strpt: [1434.6, 900], anchr: [1498.4, 899.5], tcn: [1561.5, 899], ils: [1625, 898], turn: -1, wipe: { egi: 'rgb(48,49,48)', strpt: 'rgb(48,49,47)' } },
  engine: { hars: [237, 750], egi: [399, 747], tisl: [466, 746], strpt: [270, 822.5], anchr: [336, 822], tcn: [403, 821], ils: [470, 820], turn: -1, wipe: { egi: 'rgb(13,14,14)', strpt: 'rgb(24,24,22)' } },
};
const NAVLAMPS = [['hars', 'navHars', 'HARS'], ['egi', 'navEgi', 'EGI'], ['tisl', 'navTisl', 'TISL'], ['strpt', 'navStr', 'STR PT'], ['anchr', 'navAnchr', 'ANCHR'], ['tcn', 'navTcn', 'TCN'], ['ils', 'navIls', 'ILS']];
export function navPanel(g) {
  const s = { ...NAV[g.view], ...g };
  return captions({ none: 'all dark', ...g, items: NAVLAMPS.map(([k, lamp, says]) => ({ lamp, says, words: '', at: s[k], w: 46, h: 26, turn: s.turn, wipe: s.wipe[k], reach: 25,
    mark(c, ink) { tri(c, ink); if (s.wipe[k]) words(c, says, 2, -19, { w: 6, h: 11, p: 8, ink, thick: 1.8 }); },
    dark(c) { if (s.wipe[k]) words(c, says, 2, -19, { w: 6, h: 11, p: 8, ink: '#c3c6c2', thick: 1.8 }); } })) });
}

/* ============================================================
   THE RADIOS
   ============================================================ */
/* the ARC-210's screen, 121 by 73 dots */
export const ARC = { radio: { corners: [[795.8, 355.3], [1007, 467.8], [712.5, 473.3], [941, 594]], glass: ['rgb(43,42,54)', 'rgb(38,38,50)'] } };
export function arc210(g) {
  const s = { ...ARC[g.view], ...g };
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(four(s.corners)),
    data: S => ({ on: radio(S, 'arc210') ? 1 : 0, guard: S.sw.arc210 === 'trg' ? 1 : 0, m: S.sw.arc210 }),
    draw(c, d, A) {
      c.save();
      const q = four(s.corners);
      if (g.face) A.face(g.face); else { const f = c.createLinearGradient(...q[0], ...q[2]); f.addColorStop(0, s.glass[0]); f.addColorStop(1, s.glass[1]); path(c, q); c.fillStyle = f; c.fill(); }
      if (d.on) lay(c, s.corners, 121, 73, k => { k.fillStyle = '#a9f2c6'; k.shadowColor = '#6fe0a0'; k.shadowBlur = 3;
        dots(k, 'PREV ---.---', 5.4, 5); dots(k, 'RT1', 96, 5.5); dots(k, 'KY-58 VOICE', 5.4, 30.5); dots(k, 'PT', 5.4, 42); if (d.guard) dots(k, 'G', 23, 42); if (d.m === 'adf') dots(k, 'ADF', 23, 42); dots(k, 'AM', 77.5, 41.5); words(k, FREQ.arc.replace(/0/g, 'O'), 38.5, 60.7, { w: 8, h: 13.4, p: 11.9, align: 'left', ink: '#a9f2c6', thick: 2.5 }); });
      c.restore();
    },
    read: S => radio(S, 'arc210') ? FREQ.arc + ' AM' + (S.sw.arc210 === 'trg' ? ', guard as well' : '') : 'dark',
  };
}
/* A window of slanting white figures. `corners` are those of the window; `set` the middle of the first figure, the step to the next
   and their height, all in parts of a hundred of the window's width (the height of its own height) */
function figures(g, s, text, on) {
  const [a, b, d] = s.corners, tall = 100 * Math.hypot(d[0] - a[0], d[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]), [from, step, part] = s.set, high = tall * part / 100;
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(four(s.corners)),
    data: S => ({ on: on(S) ? 1 : 0, text: text(S) }),
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face); else { path(c, four(s.corners)); c.fillStyle = s.glass; c.fill(); }
      if (d.on) lay(c, s.corners, 100, tall, k => {
        k.strokeStyle = k.fillStyle = s.ink || '#eef2f4'; k.lineWidth = high * .14; k.lineCap = k.lineJoin = 'round';
        let x = from; const w = high * .46, top = (tall - high) / 2;
        for (const ch of d.text) {
          if (ch === '.') { k.beginPath(); k.arc(x - step / 2, top + high, high * .09, 0, 7); k.fill(); continue; }
          k.beginPath();
          for (const run of BARS[ch].split(' ')) for (let p = 0; p < run.length; p += 2) k[p ? 'lineTo' : 'moveTo'](x + (run[p] / 4 - .5) * w + (3 - run[p + 1]) * high * .012, top + run[p + 1] / 6 * high);
          k.stroke(); x += step;
        } }, 1);
      c.restore();
    },
    read: S => on(S) ? text(S) : 'dark',
  };
}
export const UHF = {
  fm: { corners: [[508, 85], [789, 86], [508, 145], [789, 146]], glass: 'rgb(24,26,48)', set: [10.6, 15.8, 58] },
  radio: { corners: [[547, 810], [681, 880], [532, 838], [667, 909]], glass: 'rgb(24,26,48)', set: [10.6, 15.8, 62] },
  left: { corners: [[1167, 515.5], [1286, 514.5], [1167, 545.5], [1286, 545]], glass: 'rgb(32,31,28)', set: [10.4, 15.4, 64], ink: '#d9ddd6' },
  front: { corners: [[503, 1021.5], [600, 1023.5], [504.5, 1045], [601.5, 1047.5]], glass: 'rgb(22,21,19)', set: [11, 15.4, 64], ink: '#d9ddd6' },
  engine: { corners: [[-52, 424], [64, 421.5], [-52, 453], [64, 452]], glass: 'rgb(22,21,19)', set: [10.4, 15.4, 64], ink: '#d9ddd6' },
};
export const UHFCH = { radio: { corners: [[716, 792], [754, 811], [705.5, 813], [743.5, 832.5]], glass: 'rgb(20,18,20)', set: [32, 38, 62] } };
const uhfOn = S => radio(S, 'uhfFunc');
export const uhfWindow = g => figures(g, { ...UHF[g.view], ...g }, uhfFreq, uhfOn);
export const uhfChannel = g => figures(g, { ...UHFCH[g.view], ...g }, () => FREQ.uhfCh, uhfOn);
