/* ============================================================
   JF-17 THUNDER · THE GLASS
   What is drawn with light and shows in more than one photo: the pages of the three displays, the four
   lines of the UFCP, the HUD, the warning panel, the status lights, MASTER WARNING, the lights of the gear
   panel, the dots of the AAP, OXY BLINK, the clock and the window of the V/UHF radio. A photo gives the
   corners of a thing; it is drawn on a flat sheet of its own and laid into them. What each shows comes from
   the systems file, as plain values.

   Most of the photos were taken with a good deal alight. What is burned in is painted over in the color its
   dark window has in that photo, lit or not, so nothing shows through. Every function also takes a `face`,
   the name of a clean cut-out in `art`: that is laid down first, nothing is painted over it, and only what
   is lit is added. In a `deco` it may reach as far as it likes, over the glow round a lamp for one: the instrument
   grows with it. `clean: true` says that the photo's own window is dark already.

   Corners are top left, top right, bottom left, bottom right, in photo pixels, read off each photo at three
   to ten times its size; where a photo shows only a part of a thing they lie outside it, and `clip` is the
   part that can be seen. The pages are on a sheet of 480 by 640, and where everything stands on it was read
   off the guide's own pictures (pages 88 to 102, 119, 149, 150, 365 to 372), laid flat.
   ============================================================ */
import * as own from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
let GREEN = '#28d04a';                                                      // of the display being drawn: the darker the photo, the deeper it is
const WHITE = '#d6d6e0', AMBER = '#e6dc2c', HOT = '#f08a2c', YOU = '#dcd41c';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rgb = a => `rgb(${a.join()})`;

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
/* one thing on a long sheet, with the lie of its own place */
const put = (c, m, x, y, paint) => { c.save(); c.transform(...m.lie(x, y)); paint(c); c.restore(); };
/* so few pieces that no corner of one lies more than a seventh of a pixel from where it belongs: most displays were photographed nearly square on */
const pieces = (m, w, h) => [1, 2, 3, 4, 6, 8].find(n => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = m.lie(w / n * (i + .5), h / n * (j + .5)); for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = w / n * (i + u), y = h / n * (j + v), [X, Y] = m.at(x, y); if (Math.hypot(a[0] * x + a[2] * y + a[4] - X, a[1] * x + a[3] * y + a[5] - Y) > .14) return false; } } return true; }) || 12;
/* a finished picture in n by n pieces. They overlap by a dot, and what lies over the edge of one is the same picture, so no seam shows */
function spread(c, q, w, h, img) {
  const m = homography(q, w, h), n = pieces(m, w, h), k = img.width / w, over = w / 560;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = Math.max(0, w / n * i - over), y = Math.max(0, h / n * j - over), X = Math.min(w, w / n * (i + 1) + over), Y = Math.min(h, h / n * (j + 1) + over), P = [[x, y], [X, y], [X, Y], [x, Y]].map(p => m.at(...p)), U = P.map(p => p[0]), V = P.map(p => p[1]);
    if (Math.max(...U) < 0 || Math.max(...V) < 0 || Math.min(...U) > W || Math.min(...V) > H) continue;
    c.save(); c.transform(...m.lie((x + X) / 2, (y + Y) / 2)); c.drawImage(img, x * k, y * k, (X - x) * k, (Y - y) * k, x, y, X - x, Y - y); c.restore();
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
const box = (x, y, w, h) => [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
const record = (g, name, edge, rest, by) => {
  const f = g.deco && g.face && g.art && g.art.faces && g.art.faces[g.face], all = frame(edge, by), reach = f ? frame([[all.x, all.y], [all.x + all.w, all.y + all.h], [f[4], f[5]], [f[4] + f[2], f[5] + f[3]]], 0) : all;
  return { id: g.id, view: g.view, kind: 'inst', name: g.name || name, deco: g.deco, art: g.art, ...reach, ...rest };
};
/* as wide on every screen: a canvas counts the blur in its own dots, however far it is drawn enlarged */
const glow = (k, on, by) => { const m = on && k.getTransform ? k.getTransform() : null; k.shadowColor = on || 'transparent'; k.shadowBlur = on ? by * (m ? Math.hypot(m.a, m.b) : 1) : 0; };
/* the color of a dark window, laid over what is burned in, its edge soft */
const grow = (q, by) => q.map(([u, v], i) => { const a = q[i ^ 1], b = q[i ^ 2], la = Math.hypot(u - a[0], v - a[1]), lb = Math.hypot(u - b[0], v - b[1]); return [u + (u - a[0]) / la * by + (u - b[0]) / lb * by, v + (v - a[1]) / la * by + (v - b[1]) / lb * by]; });
function pane(c, q, ink, soft = 1.2) { c.save(); c.fillStyle = ink; c.globalAlpha *= .4; path(c, four(grow(q, soft * 1.9))); c.fill(); c.globalAlpha /= .4; path(c, four(grow(q, soft * .8))); c.fill(); c.restore(); }

/* ---------------- letters made of strokes ----------------
   on a grid 4 wide and 6 high, two figures to a point: the displays and the HUD. A display strikes its zeros through ('0'), the HUD does not ('Q0') */
const STROKES = {
  A: '060110304146 0343', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600224046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006244640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110', 1: '112026 1636', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '300444 3236', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '-': '0343', '+': '0343 2125', '/': '0640', ',': '2516', '*': '2125 0244 0442', '\u03b1': '4125150402112145', a: '31110205162643 4146', '\u201a': '444526', '\u0394': '06204606', '>': '014305', '<': '410345', '[': '30101636', ']': '10303616', '#': '1016 3036 0242 0444', '=': '0242 0444',
};
const RINGS = { '.': [[2, 5.6]], '\u00b7': [[2, 4.9]], ':': [[2, 1.8], [2, 4.4]], '\u00b0': [[1.4, .9]] };
/* On a small screen the canvas is as big as the photo and shown at half that size, and lines as thin as these would fade: there they are drawn a little bolder */
let bold = 1;
const fit = (c, by) => { const m = c.getTransform ? c.getTransform() : null; bold = m && Math.hypot(m.a, m.b) < 1.5 ? by : 1; };
/* x, y is the middle of the word, or of its first or last letter; w and h of a letter and p from one to the next. With `stand` they stand one under the other, that far apart */
function words(c, s, x, y, { w, h, p, thick, align = 'center', slash = true, stand } = {}) {
  s = String(s);
  const back = p * (s.length - 1), x0 = align === 'left' ? x : align === 'right' ? x - back : x - back / 2;
  c.lineWidth = thick * bold; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  [...s].forEach((ch, i) => {
    const X = (stand ? x : x0 + i * p) - w / 2, Y = y + (stand ? i * stand : 0) - h / 2;
    for (const [u, v] of RINGS[ch] || []) { const r = ch === '\u00b0' ? w * .22 : thick * .32; c.moveTo(X + u * w / 4 + r, Y + v * h / 6); c.arc(X + u * w / 4, Y + v * h / 6, r, 0, 7); }
    for (const run of ((STROKES[ch] || '') + (ch === '0' && slash ? ' 1531' : '')).split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6);
  });
  c.stroke();
}
/* the letters printed on the lights, thin and round, on the same grid */
const PRINT = {
  A: 'M0,6L2,0L4,6M.8,4L3.2,4', B: 'M0,0L0,6L2.2,6C4.5,6 4.5,2.9 2.2,2.9L0,2.9M2.2,2.9C4.1,2.9 4.1,0 2.2,0L0,0', C: 'M4,1.2C3,-.6 0,-.5 0,3C0,6.5 3,6.6 4,4.8', D: 'M0,0L0,6L1.6,6C4.9,6 4.9,0 1.6,0L0,0', E: 'M3.6,0L0,0L0,6L3.6,6M0,2.9L3.2,2.9', F: 'M3.6,0L0,0L0,6M0,2.9L3.1,2.9',
  G: 'M4,1.2C3,-.6 0,-.5 0,3C0,6.6 3.2,6.7 4,4.8L4,3.3L2.3,3.3', H: 'M0,0L0,6M4,0L4,6M0,2.9L4,2.9', I: 'M2,0L2,6', J: 'M3.2,0L3.2,4.4C3.2,6.5 .2,6.5 .2,4.3', K: 'M0,0L0,6M3.8,0L0,3.7M1.3,2.5L4,6', L: 'M.2,0L.2,6L3.6,6', M: 'M0,6L0,0L2,4.4L4,0L4,6', N: 'M0,6L0,0L4,6L4,0', O: 'M2,0C-.7,0 -.7,6 2,6C4.7,6 4.7,0 2,0',
  P: 'M0,6L0,0L2.2,0C4.6,0 4.6,3.3 2.2,3.3L0,3.3', Q: 'M2,0C-.7,0 -.7,6 2,6C4.7,6 4.7,0 2,0M2.6,4.6L4.2,6.4', R: 'M0,6L0,0L2.2,0C4.6,0 4.6,3.3 2.2,3.3L0,3.3M2,3.3L4,6', S: 'M3.8,1.1C3,-.4 .2,-.4 .2,1.5C.2,3.3 4,2.7 4,4.5C4,6.5 .8,6.5 0,4.8', T: 'M0,0L4,0M2,0L2,6', U: 'M0,0L0,4C0,6.7 4,6.7 4,4L4,0', V: 'M0,0L2,6L4,0', W: 'M-.3,0L1,6L2,1.4L3,6L4.3,0', X: 'M0,0L4,6M4,0L0,6', Y: 'M0,0L2,3L4,0M2,3L2,6',
  1: 'M1.2,1L2.2,0L2.2,6', 2: 'M.2,1.7C.3,-.6 3.8,-.6 3.7,1.8C3.6,3 1.4,4.4 .1,6L3.8,6', 3: 'M.4,0L3.6,0L1.9,2.4C4.5,2.3 4.5,6 2,6C.9,6 .2,5.5 0,4.7', '/': 'M0,6L4,0', '-': 'M.6,3L3.4,3', '\u2014': 'M-1,3L5,3', '.': 'M.4,5.9L.6,6.1', o: 'M2,2.4C-.2,2.4 -.2,6 2,6C4.2,6 4.2,2.4 2,2.4',
};
for (const k in PRINT) PRINT[k] = PRINT[k].match(/[MLC][^MLC]*/g).map(t => [{ M: 'moveTo', L: 'lineTo', C: 'bezierCurveTo' }[t[0]], t.slice(1).match(/-?[\d.]+/g).map(Number)]);
const SLIM = { I: .3, 1: .5, '.': .24, L: .9, ' ': .55, M: 1.12, W: 1.2, '-': .7, '/': .7 };
/* x, y the middle of the word; the letters are as wide as they need, and squeezed into `most` */
function print(c, s, x, y, { w, h, gap = w * .36, thick = h * .13, most }) {
  const wide = ch => (SLIM[ch] || 1) * w, all = [...s].reduce((n, ch) => n + wide(ch) + gap, -gap), k = most && all > most ? most / all : 1;
  let at = x - all * k / 2; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  for (const ch of s) { const v = wide(ch), slim = ch === 'I' || ch === '1'; for (const [f, p] of PRINT[ch] || []) c[f](...p.map((u, i) => i % 2 ? y + (u - 3) * h / 6 : at + k * (slim ? v / 2 + (u - 2) * w / 4 : u * v / 4))); at += (v + gap) * k; }
  c.stroke();
}

/* ---------------- letters made of dots ---------------- five by seven, a row to two figures */
const GRID = {
  A: '0E1111111F1111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110E', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F', M: '111B1511111111', N: '11191513111111', O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D',
  R: '1E11111E141211', S: '0E11100E01110E', T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111', Y: '11110A04040404', Z: '1F01020408101F', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010E10101F', 3: '0E11010601110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C',
  '-': '0000001F000000', '+': '0004041F040400', '.': '000000000C0C00', ':': '000C0C000C0C00', '\u2588': '1F1F1F1F1F1F1F', m: '00001E15151515', '\u2191': '040E1504040404',
};
function dotted(k, s, x, y, p, w, h, fat = 13) {                              // x, y the middle of the first letter
  const r = h / fat;
  [...s].forEach((ch, i) => { const g = GRID[ch]; if (g) for (let v = 0; v < 7; v++) { const row = parseInt(g.slice(v * 2, v * 2 + 2), 16); for (let u = 0; u < 5; u++) if (row >> (4 - u) & 1) spot(k, x + i * p + (u / 4 - .5) * w, y + (v / 6 - .5) * h, r); } });
}
/* and figures made of seven bars, for the clock */
const BAR = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] }, SEVEN = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function bars(k, s, x, y, w, h, thick, lean) {
  k.lineWidth = thick; k.lineCap = 'round'; k.beginPath();
  for (const b of SEVEN[s] || '') { const [u, v, U, V] = BAR[b], e = .13, X = t => x + (t[0] - .5) * w - lean * (t[1] - .5) * h, Y = t => y + (t[1] - .5) * h, a = [u + (U - u) * e, v + (V - v) * e], z = [U - (U - u) * e, V - (V - v) * e]; k.moveTo(X(a), Y(a)); k.lineTo(X(z), Y(z)); }
  k.stroke();
}

/* ============================================================
   THE DISPLAYS      mfcd({ id, view, side:'l' | 'c' | 'r', name, deco, face, art })
   ============================================================ */
const DX = [48, 143.5, 239, 335, 432], DY = [51.7, 128.7, 205.8, 282.5, 359.5, 445.5, 522, 599], SPLIT = 417.5;
export const DISPLAYS = {
  front: { l: { q: [[230.3, 234.3], [631, 234.3], [315, 703.3], [666.7, 701.7]], clip: [[230, 234], [621.5, 234], [636, 293], [667, 702], [315, 703.6]], glass: [[58, 64, 88], [66, 66, 102], [45, 46, 69]] },
    c: { q: [[755.7, 530.7], [1126.7, 532.7], [773.3, 963.3], [1113.3, 963.3]], glass: [[62, 64, 92], [53, 52, 84], [54, 54, 80]] },
    r: { q: [[1248, 234.3], [1644.3, 235], [1211.7, 701.7], [1565, 703]], clip: [[1263, 234], [1232.5, 412], [1211.7, 702], [1565, 703.3], [1644.6, 235]], glass: [[72, 77, 112], [64, 66, 102], [47, 48, 75]] } },
  pit: { l: { q: [[558, 487], [780.6, 487], [577, 766], [790, 766]], glass: [[42, 43, 53], [34, 34, 40], [32, 32, 35]], small: 1, green: '#1ec640' },
    c: { q: [[846.6, 658.6], [1062.4, 658.6], [849, 935], [1060, 935]], clip: [[846.6, 658.6], [1062.4, 658.6], [1060, 932], [1026, 932], [1024, 918], [1037, 913], [1038, 900], [1027, 899], [1026, 881], [980, 880], [948, 874.4], [904, 882.4], [887, 896], [874, 930], [849, 935]], glass: [[38, 40, 50], [31, 32, 35], [32, 32, 34]], small: 1, green: '#1ec640' },
    r: { q: [[1125.6, 487], [1348, 487], [1117, 767], [1329, 767]], glass: [[42, 43, 53], [34, 34, 41], [32, 32, 35]], small: 1, green: '#1ec640' } },
  hud: { l: { q: [[117.5, 990], [592, 992], [152, 1720], [620, 1725]], clip: [[118, 993], [553, 993], [557.5, 1012], [562, 1080], [122, 1080]], glass: [[18, 18, 21], [17, 17, 19], [17, 17, 19]], green: '#26c23c' },
    r: { q: [[1324, 990], [1811.5, 996], [1300, 1722], [1780, 1728]], clip: [[1381, 998], [1812, 999], [1808, 1080], [1371, 1080]], glass: [[20, 20, 24], [19, 19, 21], [19, 19, 21]], green: '#26c23c' } },
  fight: { l: { q: [[290.2, 573.8], [614.7, 570.4], [321.5, 976], [631.8, 969.9]] },
    c: { q: [[710.4, 814.8], [1019.2, 809.6], [716.5, 1215.8], [1021.8, 1207.7]], clip: [[710.4, 814.8], [1019.2, 809.6], [1021.4, 1080], [714.4, 1080]] },
    r: { q: [[1103.1, 564.9], [1415.4, 561.6], [1096.6, 961.1], [1393.7, 954.7]] } },
  gear: { l: { q: [[1547, -978.4], [2220.5, -799.9], [1259, -34.4], [1932.5, 144.2]], clip: [[1398, 0], [1920, 0], [1920, 138], [1605, 54.5]], glass: [[35, 34, 32], [35, 34, 32], [35, 34, 32]] } },
};
const F = { w: 6, h: 9.8, p: 8.7, thick: 1.85 }, SM = { w: 4.5, h: 6.8, p: 6.1, thick: 1.45 }, TINY = { w: 3.6, h: 5.4, p: 4.8, thick: 1.25 }, BIG = { w: 16.5, h: 25, p: 22, thick: 3.9 }, MIDDLING = { w: 11.5, h: 18.6, p: 16.6, thick: 2.9 };
const ink = (k, v) => { k.strokeStyle = k.fillStyle = v; };
const say = (k, s, x, y, o) => words(k, s, x, y, { ...F, ...o });
const upright = (k, s, x, y) => words(k, s, x, y, { ...F, align: 'left', stand: 14 });
const tri = (k, x, y, up) => { k.beginPath(); k.moveTo(x - 6, y + up * 4.5); k.lineTo(x + 6, y + up * 4.5); k.lineTo(x, y - up * 5.5); k.closePath(); k.stroke(); };
const arrow = (k, x, y, d) => { k.lineWidth = 1.3; for (let i = 0; i < 4; i++) line(k, [x + d * i * 9, y], [x + d * (i * 9 + 7), y]); line(k, [x + d * 36, y - 5], [x + d * 42, y], [x + d * 36, y + 5]); };
/* words at the edge: top row, left and right column from the top, bottom row. '' is none */
const top = (k, l) => l.forEach((s, i) => s && say(k, s, DX[i], 13));
const left = (k, l, from = 0) => l.forEach((s, i) => s && say(k, s, 11.5, DY[i + from], { align: 'left' }));
const right = (k, l, from = 0) => l.forEach((s, i) => s && say(k, s, 470, DY[i + from], { align: 'right' }));
const FOOT = { l: ['', 'CMBT', '', 'SMS', ''], c: ['', 'RDR', '', '', ''], r: ['', 'HSD', '', 'CLNK', ''] };
const table = (k, x, y, w, h, rows) => { k.lineWidth = 2; k.strokeRect(x, y, w, h * rows); line(k, [x + w / 2, y], [x + w / 2, y + h * rows]); for (let i = 1; i < rows; i++) line(k, [x, y + h * i], [x + w, y + h * i]); };
const cell = (k, x, y, a, b) => { say(k, a, x + 11.5, y + 26, { align: 'left' }); say(k, b, x + 11.5, y + 54, { align: 'left' }); };
const crossed = (k, x, y, w) => { k.lineWidth = 1.5; line(k, [x - w, y - 4], [x + w, y + 4]); line(k, [x - w, y], [x + w * .9, y + 5]); };

/* ---- upper halves ---- */
const UPPER = {
  menu(k) { top(k, ['RDR', 'INS', 'TACAN', 'APR', 'POD']); left(k, ['HSD', 'EFIS', 'CLNK', 'DATA']); right(k, ['SMS', 'CMBT', 'BIT', 'CHKLS', 'PFL']); words(k, 'MENU', 239.5, 85, BIG); },
  efis(k, d) { efis(k, d.efis); },
  dst(k, d) {
    top(k, ['DST', 'FP-A', '', 'CPY', 'CLR']); left(k, ['', 'STEP', 'BACK']); say(k, 'LAT', 178, 72); say(k, 'LONG', 263, 72); say(k, 'ALT', 352, 72);
    k.lineWidth = 1.8; k.strokeRect(65, 103, 338, 16); k.save(); k.globalAlpha *= .28; k.fillRect(65, 103, 338, 16); k.restore();
    path(k, [[67, 104.5], [86, 111], [67, 117.5]]); k.fill(); path(k, [[401, 104.5], [382, 111], [401, 117.5]]); k.fill();
    say(k, '00', 113, 111); say(k, d.dst[0], 178, 111); say(k, d.dst[1], 259, 111); say(k, d.dst[2], 344, 111);
    for (let i = 1; i < 10; i++) say(k, '0' + i, 114, 111 + 24 * i);
  },
  dtc(k, { dtc: d }) {
    say(k, 'DATA', DX[0], 13); say(k, 'ALL', DX[4], 13); say(k, 'ENT', 470, DY[4], { align: 'right' });
    [['NAV', 22, 0], ['SMS', 22, 1], ['CNI', 22, 2], ['APR', 22, 3], ['OAP', 22, 4], ['EWS', 459, 0]].forEach(([s, x, i]) => { const y = DY[i]; say(k, s, x, y); k.lineWidth = 2; if (d.box) k.strokeRect(x - 16.5, y - 9, 33, 18); if (d.left && !d.out) line(k, [x - 19, y + 13], [x + 19, y + 13]); });
    words(k, d.out ? 'NO DTC' : d.go ? 'DTC TRANS ...' : 'DTC LOCKED', 241, 86, MIDDLING); if (d.out) return;
    [['SN: C257BEC6', 133.5], ['JF-17-412', 175], ['[111]  P       #001', 189], ['RD93-1442431', 254], ['SIGNED BY: CHIEF', 302]].forEach(([s, y]) => say(k, s, 88, y, { align: 'left' }));
  },
  sms(k, { sms: d }) {
    const gun = d.gun, one = gun || d.wpn === 'PL5', X = { align: 'left' };       // the gun has the page of the PL-5, with its own word in it (page 376)
    if (!d.on) return words(k, 'SMS OFF', 238, 200, MIDDLING);
    top(k, [d.wpn ? one ? 'A/A1' : 'A/A2' : '', 'FEED', '', '', 'LOAD']); say(k, 'GUN', 12, DY[1], X); if (d.wpn && d.blink) say(k, d.wpn + ' ON', 470, DY[1], { align: 'right' });
    k.lineWidth = 2.4; if (gun) k.strokeRect(4.5, DY[1] - 9.5, 33, 19); if (d.feed) k.strokeRect(122, 3, 41, 18.5);
    wings(k, d, 62, true); say(k, one ? 'A/A PROG1' : 'A/A PROG2', 240, one ? 224 : 147.5);
    if (one) {
      k.lineWidth = 2; k.strokeRect(128, 243, 112, 77); k.strokeRect(240, 243, 112, 154); line(k, [240, 320], [352, 320]); cell(k, 128, 243, 'WPN', gun ? 'GUN' : 'PL5'); cell(k, 240, 243, 'LIMITER', d.limiter); cell(k, 240, 320, 'GUN SIGHT', d.sight);
      if (!d.menu) { arrow(k, 58, 282, -1); arrow(k, 422, 282, 1); arrow(k, 422, 359, 1); }
      else { k.lineWidth = 2; if (d.menu === 'lim') k.strokeRect(243.5, 247.5, 103, 68.5); else k.strokeRect(243.5, 324.5, 103, 68); (d.menu === 'lim' ? ['OFF', '0.2', '0.5'] : ['LCOS', 'SSLC', 'SS']).forEach((w, i) => say(k, w, 12, DY[2 + i], X)); }
    }
    else { table(k, 128, 166, 224, 77, 3); cell(k, 128, 166, 'PREP MODE', 'AUTO'); cell(k, 240, 166, 'TGT TYPE', 'SML'); cell(k, 128, 243, 'WPN', 'SD10'); cell(k, 240, 243, 'LIMITER', d.limiter); cell(k, 128, 320, 'MSL BIT', 'OFF'); cell(k, 240, 320, 'GUN SIGHT', d.sight); for (const y of [205, 282, 359]) { arrow(k, 58, y, -1); arrow(k, 422, y, 1); } }
    ready(k, d);
  },
  /* page 389. OFF, TYPE1 and FWD are there in the guide's picture; what they do it does not say */
  cmbt(k, { sms: d, oesp: o }) {
    top(k, ['CMBT', 'FEED', '', '', 'LOAD']); say(k, 'GUN', 12, DY[1], { align: 'left' }); wings(k, d, 62); if (!o.on) return;
    k.lineWidth = 2.4; line(k, [5, 165], [475, 165]); left(k, ['', '', o.mode, o.type, o.prog]); right(k, ['', '', 'OFF', 'TYPE1', 'FWD']);
    for (const [s, x, n, low] of [['FLARE', 162.5, o.fl, 8], ['CHAFF', 316.5, o.ch, 10]]) { say(k, s, x, 221); k.lineWidth = 2.2; k.strokeRect(x - 22.5, 239, 45, 99.5); line(k, [x - 22.5, 302], [x + 22.5, 302]); say(k, n, x, 269); say(k, low, x, 321); }
  },
  ins(k, { ins: d }) {
    say(k, 'INS', 31, 14); words(k, 'INS', 238, 52, MIDDLING); if (d.mode) say(k, d.mode, 238, 91);
    if (d.nav) { table(k, 126, 165, 224, 77, 3); cell(k, 126, 165, 'ALIGN', 'FAST'); cell(k, 238, 165, 'REMAIN', '00:00'); cell(k, 126, 242, 'N', d.lat); cell(k, 238, 242, 'E', d.lon); cell(k, 126, 319, 'ALT', d.alt); cell(k, 238, 319, 'THDG', d.hdg); return; }
    say(k, 'REMAIN TIME ' + d.rem, 238, 168); table(k, 124, 245, 228, 76.5, 2); cell(k, 124, 245, 'N', d.lat); cell(k, 238, 245, 'E', d.lon); cell(k, 124, 321.5, 'ALT', d.alt); cell(k, 238, 321.5, 'THDG', d.hdg);
    if (d.edit) { k.lineWidth = 2; k.strokeRect(242, 325.5, 106, 68.5); [1, 2, 3, 4, 5].forEach((n, i) => { say(k, n, 14, DY[i]); say(k, (n + 5) % 10, 464, DY[i]); }); } else if (d.mode !== 'STBY') arrow(k, 420, 359.5, 1);
  },
  rdr(k, d) { radar(k, d.rdr); if (!d.rdr.off && d.sms.on) ready(k, d.sms); },
  hsd(k, { hsd: d }) { hsd(k, d); },
  clnk(k, { clnk: d }) {
    say(k, 'CLINK', 12, 13, { align: 'left' }); table(k, 122, 86, 231, 77, 3); cell(k, 122, 86, 'ID', '02'); cell(k, 237.5, 86, 'MODE', d.mode); cell(k, 122, 163, 'NET', d.net); cell(k, 237.5, 163, 'CHNL ID', '10086'); say(k, 'GROUP', 249, 278, { align: 'left' });
    arrow(k, 50, 198, -1); for (const y of [126, 203, 280]) arrow(k, 424, y, 1);
  },
};
const ready = (k, d) => { ink(k, GREEN); say(k, d.word, 194, 406.5); if (d.not) { k.lineWidth = 1.5; line(k, [183, 400], [206, 413]); line(k, [183, 413], [206, 400]); } };
/* the jet from the front with what hangs under it; `whole` with the words, as on the page of its own */
function wings(k, d, y, whole) {
  k.lineWidth = 2; ring(k, 240, y, 21); say(k, d.rounds, 240, y - 2); line(k, [240, y - 38], [240, y - 21]); line(k, [198, y - 20.5], [282, y - 20.5]);
  line(k, [92, y], [219, y]); line(k, [92, y], [219, y + 6]); line(k, [261, y], [388, y]); line(k, [388, y], [261, y + 6]);
  [[1, 91, 6], [2, 125, 9], [3, 181, 14], [4, 240, 29], [5, 297, 14], [6, 354, 9], [7, 385, 6]].forEach(([n, x, v]) => words(k, n, x, y + v, TINY));
  if (!d.on) return;
  const missile = (x, v) => { spot(k, x, v, 4.6); k.lineWidth = 1.5; line(k, [x - 7.5, v - 7.5], [x + 7.5, v + 7.5]); line(k, [x - 7.5, v + 7.5], [x + 7.5, v - 7.5]); }, tag = (s, x, v) => words(k, s, x, v, SM), next = (x, v) => { k.lineWidth = 1.8; k.strokeRect(x - 10, v - 10, 20, 20); };
  const state = t => d.wpn === t || d.wpn && t === 'SD10' ? d.arm ? 'ARM' : 'ON' : 'OFF';
  if (d.load[1]) missile(75, y); if (d.load[7]) missile(405, y); tag('PL5', 75, y + 15.5); tag('PL5', 405, y + 15.5);
  if (d.load[2]) missile(117, y + 33); if (d.load[2] > 1) missile(133, y + 33); if (d.load[6]) missile(362, y + 33); if (d.load[6] > 1) missile(346, y + 33);      // the one with the square goes first, the inner one
  tag('SD10', 125, y + 56); tag('SD10', 354, y + 56);
  if (whole) { tag(state('PL5'), 75, y + 27); tag(state('PL5'), 405, y + 27); tag(state('SD10'), 125, y + 67.5); tag(state('SD10'), 354, y + 67.5); if (d.at) next({ 1: 75, 7: 405, 2: d.load[2] > 1 ? 133 : 117, 6: d.load[6] > 1 ? 346 : 362 }[d.at], y + ([1, 7].includes(d.at) ? 0 : 33)); }
}
/* the horizon: 3.9 pixels to a degree, a ball cut off at the sides (page 88) */
const PITCH = { ...F, w: 5.6, h: 8.6, p: 7.9, thick: 1.6 };
function efis(k, d) {
  const X = 213, Y = 201.5, edge = () => { k.beginPath(); k.arc(X, Y, 119.5, Math.PI + .546, -.546); k.lineTo(X + 102, Y + 58); k.arc(X, Y, 119.5, .546, Math.PI - .546); k.closePath(); };
  k.save(); edge(); k.clip(); k.translate(X, Y); k.rotate(-d.bank * RAD); const h = d.pitch * 3.9;
  k.fillStyle = '#69b0d8'; k.fillRect(-190, -420, 380, 420 + h); k.fillStyle = '#6a2733'; k.fillRect(-190, h, 380, 420); ink(k, '#e8e8ec'); k.lineWidth = 2; line(k, [-190, h], [190, h]);
  if (d.ok) for (let a = -90; a <= 90; a += 5) { const y = h - a * 3.9; if (!a || Math.abs(y) > 130) continue; const w = a % 10 ? 24 : 52; k.lineWidth = 2; line(k, [-w, y], [w, y]); if (!(a % 10)) { words(k, Math.abs(a), -72, y, PITCH); words(k, Math.abs(a), 72, y, PITCH); } }
  k.restore(); ink(k, GREEN); k.lineWidth = 2; edge(); k.stroke(); k.lineWidth = 2.3;
  for (const a of [0, 10, 20, 30, 45, 60]) for (const s of a ? [-1, 1] : [1]) { const n = a % 30 ? 8 : 14, t = (90 + s * a) * RAD; line(k, [X + Math.cos(t) * 119, Y + Math.sin(t) * 119], [X + Math.cos(t) * (119 + n), Y + Math.sin(t) * (119 + n)]); }
  k.fillStyle = WHITE; path(k, [[X - 8, Y + 118], [X + 8, Y + 118], [X, Y + 131]]); k.fill();
  if (d.ok) { k.save(); k.translate(X, Y); k.rotate(-d.bank * RAD); k.lineWidth = 2; path(k, [[-7.5, 143], [7.5, 143], [0, 131.5]]); k.stroke(); k.restore(); }
  ink(k, d.ok ? '#3fe0b4' : GREEN); k.lineWidth = 2; if (d.ok) { line(k, [X - 74, Y - .5], [X - 25, Y - .5]); line(k, [X + 25, Y - .5], [X + 74, Y - .5]); } line(k, [X - 25, Y], [X - 13, Y + 21], [X, Y], [X + 13, Y + 21], [X + 25, Y]);
  ink(k, GREEN);
  /* heading, 4.8 pixels to a degree. The marks are thick and short, and a figure too near the box is not there */
  k.save(); k.beginPath(); k.rect(108, 14, 210, 42); k.clip(); k.lineWidth = 2.6; k.lineCap = 'butt';
  for (let a = Math.ceil((d.hdg - 24) / 5) * 5; a <= d.hdg + 24; a += 5) { const x = X + (a - d.hdg) * 4.8, ten = !(a % 10); line(k, [x, ten ? 38 : 42.5], [x, 52]); if (ten && Math.abs(x - X) > 35) say(k, String(((a % 360) + 360) % 360 / 10).padStart(2, '0'), x, 27.5); k.lineWidth = 2.6; k.lineCap = 'butt'; }
  k.restore(); k.lineWidth = 2; k.strokeRect(X - 25, 15, 50, 20.5); say(k, String(Math.round(d.hdg) % 360).padStart(3, '0'), X, 25.5); k.lineCap = 'butt'; k.lineWidth = 2.6; line(k, [X, 54], [X, 67]); k.lineCap = 'round';
  k.lineWidth = 1.5; for (const x of [-48, -24, 0, 24, 48]) ring(k, X + x, 76, 1.6); for (const y of [-48, -24, 0, 24, 48]) ring(k, 98 + y * .02, Y + y, 1.6);
  /* speed and height go by behind their boxes */
  const tape = (v, step, big, per, from, to, label) => { k.save(); k.beginPath(); k.rect(24, 112, 400, 78.5); k.rect(24, 212.5, 400, 79.5); k.clip(); for (let a = Math.ceil((v - 88 / per) / step) * step; a <= v + 88 / per; a += step) { const y = Y + (v - a) * per, m = !(a % big); k.lineWidth = 2.5; k.lineCap = 'butt'; line(k, [from, y], [m ? to : from + (to - from) * .64, y]); if (m && Math.abs(y - Y) > 16) label(a, y); } k.restore(); };
  tape(d.ias, 5, 10, 3.83, 85.5, 71.5, (a, y) => a >= 0 && say(k, a / 10, 63.5, y, { align: 'right' })); k.lineWidth = 2; k.strokeRect(36.5, Y - 10, 49, 20); say(k, d.ias, 80, Y, { align: 'right' });
  tape(d.alt, 50, 100, .386, 344.5, 358.5, (a, y) => say(k, a ? (a / 1000).toFixed(1).replace('.', ',') : '0', a ? 367 : 375.7, y, { align: 'left' })); k.lineWidth = 2; k.strokeRect(344.5, Y - 10, 66, 20); say(k, Math.abs(d.alt) < 1000 ? d.alt : (d.alt / 1000).toFixed(3).replace('.', ','), 404, Y, { align: 'right' });
  for (const v of [-40, -30, -20, -10, 0, 10, 20, 30, 40]) { const y = Y - v * 1.2; k.lineCap = 'butt'; k.lineWidth = 2.5; line(k, [432.5, y], [v % 20 ? 439.5 : 442.5, y]); k.lineCap = 'round'; if (!(v % 20)) say(k, Math.abs(v), 450.5, y, { align: 'left' }); }
  const vy = Y - clamp(d.vs, -60, 60) * 1.2; k.lineWidth = 2; path(k, [[415.5, vy - 7.5], [415.5, vy + 7.5], [428.5, vy]]); k.stroke();
  say(k, 'a ' + d.aoa, 48, 97, { align: 'left' }); say(k, 'M ' + d.mach, 42, 301.5, { align: 'left' }); say(k, d.qnh + ' IN', 336, 302, { align: 'left' });
  say(k, d.src, 11.5, 356, { align: 'left' }); if (d.src === 'NORM') say(k, 'ILS', 470, 357, { align: 'right' }); if (d.align) say(k, 'SHARS ALIGN', 215, 377);
}
/* the radar page: left and right are degrees, up is miles */
const RX = a => 240 + a * 2.985, RY = (r, scale = 40) => 383 - r * 357 / scale;
function radar(k, d) {
  if (d.off) return words(k, 'RDR OFF', 238, 205, { w: 9.5, h: 14.5, p: 12, thick: 2.2 });
  ink(k, GREEN); say(k, d.mode, DX[0], 13); if (d.lock) say(k, 'STT', DX[1], 13); say(k, 'STBY', DX[2], 13); say(k, 'IFF', 287, 13); say(k, 'SIL', DX[3], 13);
  /* in standby STBY and SIL stand in boxes and IFF is struck out, on the air it is the other way round (pages 47 and 142) */
  if (d.bug) { k.lineWidth = 1.8; k.strokeRect(272, 3, 32, 19); } if (d.tx) { crossed(k, DX[2], 13, 17); crossed(k, DX[3], 13, 13); } else { crossed(k, 287, 13, 13); k.lineWidth = 1.8; k.strokeRect(DX[2] - 21, 4, 42, 18); k.strokeRect(DX[3] - 17, 4, 34, 18); } say(k, 'CNTL', DX[4], 13);
  k.lineWidth = 1.8; tri(k, 470, DY[0], 1); say(k, d.scale, 474, 90, { align: 'right' }); tri(k, 470, DY[1] - 1, -1); const bars = d.acm ? d.mode === 'VT' ? '3' : '4' : d.wide === 25 ? '3' : '2', prf = d.acm ? 'MED' : d.prf; say(k, d.acm ? 5 : d.wide, 9, 206, { align: 'left' }); upright(k, 'NOR', 13, 269.5); upright(k, bars + 'BR', 13, 346); say(k, prf, 473, 359, { align: 'right' });      // in ACM: pages 157 to 161
  say(k, String(d.ias).padStart(3, '0'), 66, 395, { align: 'left' }); say(k, String(d.hdg).padStart(3, '0') + '\u00b0', 240, 395); say(k, String(d.alt).padStart(5, '0'), 414, 395, { align: 'right' }); if (d.tx) say(k, `${d.bar} ${prf === 'AUTO' ? 'HI' : prf}`, 70, 374, { align: 'left' });      // the bar it is on just now
  ink(k, WHITE); k.lineWidth = 2.9; k.strokeRect(61, 26, 358, 357); k.lineWidth = 2.2;
  for (const a of [-40, -20, 0, 20, 40]) { line(k, [RX(a), 26], [RX(a), a ? 36 : 41]); line(k, [RX(a), 383], [RX(a), a ? 372 : 367]); }
  for (let i = 0; i < 7; i++) line(k, [61, 116 + i * 29.7], [i % 3 ? 71 : 77, 116 + i * 29.7]); for (const y of [116, 205, 294]) line(k, [403, y], [419, y]);
  k.save(); k.translate(240, 205 + clamp(d.pitch, -20, 20) * 4); k.rotate(-d.bank * RAD); line(k, [-88, 6], [-88, 0], [-14, 0]); line(k, [14, 0], [88, 0], [88, 6]); k.restore();
  const fy = 205 - clamp(d.path, -20, 20) * 4; ring(k, 240, fy, 5); line(k, [235, fy], [229, fy]); line(k, [245, fy], [251, fy]); line(k, [240, fy - 5], [240, fy - 11]);      // where you are going
  if (!d.tx) return;
  if (d.wide < 60 && !d.lock) { k.setLineDash([12, 3.5]); for (const a of [-d.wide, d.wide]) { const x = RX(clamp(a + (d.bug ? d.x : 0), -60, 60)); line(k, [x, 28], [x, 381]); } k.setLineDash([]); }      // round the bugged man (page 369)
  line(k, [RX(d.sweep) - 7, 372.5], [RX(d.sweep) + 7, 372.5]); line(k, [RX(d.sweep), 372.5], [RX(d.sweep), 383]);
  const cy = 205 - d.el * 2.97; k.fillRect(61, cy - 7, 7, 14); line(k, [68, cy], [76, cy]); line(k, [76, cy - 6], [76, cy + 6]); words(k, d.el, 84, cy, { ...SM, align: 'left' });
  const mx = RX(d.mx), my = RY(d.mr, d.scale); k.lineWidth = 1.7; line(k, [mx - 12, my - 13], [mx - 12, my + 13]); line(k, [mx + 12, my - 13], [mx + 12, my + 13]); words(k, d.hi, mx + 16, my - 15, { ...SM, align: 'left' }); words(k, d.lo, mx + 16, my + 16, { ...SM, align: 'left' });
  if (!d.seen) return;
  const x = RX(d.x), y = RY(d.rng, d.scale);
  if (d.bug) {
    ink(k, YOU); k.lineWidth = 2.2; line(k, [x, 26], [x, 383]); ink(k, WHITE); if (d.ring) { k.lineWidth = 2.2; ring(k, 240, 204.5, d.ring); spot(k, 240 + d.dotX * 3, 205, 3.6); }
    ink(k, GREEN); k.lineWidth = 1.8; const on = r => r < d.scale, Z = r => RY(r, d.scale), br = (r, s) => line(k, [x - 9, Z(r) + s * 4], [x - 9, Z(r)], [x + 9, Z(r)], [x + 9, Z(r) + s * 4]); if (d.far && on(d.far)) br(d.far, 1); if (d.sure) { if (on(d.sure)) { const v = Z(d.sure); line(k, [x - 9, v], [x + 9, v]); line(k, [x - 9, v - 3], [x - 9, v + 3]); line(k, [x + 9, v - 3], [x + 9, v + 3]); } br(d.near, -1); }
    ink(k, WHITE); [[d.rng.toFixed(1) + 'NM', 328], [d.tti, 342], [(d.vr < 0 ? '' : '+') + d.vr + ' KTS', 356], [d.asp, 370]].forEach(([s, v]) => say(k, s, 410, v, { align: 'right' })); if (d.off2) say(k, `${d.off2[0]} ${d.off2[1]}\u00b0`, 82, 341, { align: 'left' });
  }
  ink(k, YOU); k.lineWidth = 2.4;
  /* he points where he flies, and so does the square he is before anybody marks him (pages 149, 150 and 367) */
  k.save(); k.translate(x, y); k.rotate((d.way || 0) * RAD); if (d.bug) { ring(k, 0, 0, 9); path(k, [[-6, 4.5], [6, 4.5], [0, -6]]); k.stroke(); line(k, [0, -6], [0, -17]); } else k.fillRect(-4.5, -4.5, 9, 9); k.restore();
  words(k, d.ft, x + 11, y + 9, { ...SM, align: 'left' });
}
/* the horizontal situation: a compass round the jet */
function hsd(k, d) {
  const X = 240, Y = 282, at = (a, r) => [X + Math.sin(a * RAD) * r, Y - Math.cos(a * RAD) * r];
  k.save(); k.beginPath(); k.rect(0, 0, 480, SPLIT - 1); k.clip();              // a line to the next point ends where the page does
  say(k, 'TRU', DX[4], 11); k.lineWidth = 1.8; tri(k, 470, DY[0] - 2, 1); say(k, '30', 474, 91, { align: 'right' }); tri(k, 470, DY[1] - 2, -1); upright(k, 'MAP', 470, 267); if (d.tcn) upright(k, 'TCN', 470, 344); upright(k, d.rwr ? 'OPEN' : 'OFF', 11, 107);
  if (d.nav) { const n = { align: 'left' }; say(k, d.dist + ' NM', 47, 32.5, n); say(k, String(d.brg).padStart(3, '0') + '\u00b0', 47, 47, n); } else say(k, 'NM', 80, 33);
  k.lineWidth = 2; k.beginPath(); k.arc(X, Y, 232, (-90 - 55.5) * RAD, (-90 + 55.5) * RAD); k.stroke(); k.beginPath(); k.arc(X, Y, 153, 135.6 * RAD, 404.4 * RAD); k.stroke(); ring(k, X, Y, 76.5);
  for (let a = Math.ceil((d.hdg - 54) / 10) * 10; a <= d.hdg + 54; a += 10) { const b = a - d.hdg; line(k, at(b, 232), at(b, 241)); if (!(a % 30) && Math.abs(b) > 7) say(k, String(((a % 360) + 360) % 360), ...at(b, 255)); }
  k.strokeRect(X - 18.5, 13.5, 37, 22); say(k, String(Math.round(d.hdg) % 360).padStart(3, '0'), X, 24.5); line(k, [X, 50], [X, 69]);
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([s, a]) => { line(k, at(a - d.hdg, 69), at(a - d.hdg, 83)); say(k, s, ...at(a - d.hdg, 100)); });
  if (d.nav) { const b = d.brg - d.hdg, [x, y] = at(b, 76.5), r = b * RAD, t = (u, v) => [x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]; path(k, [t(-6, 0), t(6, 0), t(0, -9)]); k.stroke(); k.lineWidth = 1.2; line(k, [X, Y], at(b, 226)); k.lineWidth = 2; }
  line(k, [X, Y - 9], [X, Y + 9]); line(k, [X - 9, Y - 1], [X + 9, Y - 1]); line(k, [X - 5, Y + 6], [X + 5, Y + 6]);
  /* who looks at you (384, 385): yellow, far out and plain; red, inside the middle ring and with arms. It goes no lower than y 388, and no farther to the side than its neighbors on page 384 */
  for (const t of d.t) {
    if (t.dark) continue; let [x, y] = at(t.az, t.red ? 145 : 219); x = clamp(x, X - 188, X + 188); y = Math.min(y, 388); ink(k, t.red ? '#f03038' : '#f9f950'); k.lineWidth = 2;
    k.strokeRect(x - 17.5, y - 8.8, 35, 17.5); say(k, t.id, x, y); if (t.red) { line(k, [x - 17.5, y], [x - 27.5, y]); line(k, [x + 17.5, y], [x + 27.5, y]); line(k, [x, y - 8.8], [x, y - 18.5]); line(k, [x, y + 8.8], [x, y + 18.5]); }
  }
  /* and the missile (387): brackets, and a hat when it is above you, or one upside down under it */
  for (const m of d.m) {
    const [x, y] = at(m.az, 72); ink(k, '#f4343a'); k.lineWidth = 2;
    for (const s of [-1, 1]) line(k, [x + s * 8.5, y - 10.5], [x + s * 14, y - 10.5], [x + s * 18.5, y - 6], [x + s * 18.5, y + 6], [x + s * 14, y + 10.5], [x + s * 8.5, y + 10.5]);
    say(k, 'M', x, y); if (m.up) line(k, [x - 10.5, y - m.up * 14], [x, y - m.up * 25], [x + 10.5, y - m.up * 14]);
  }
  k.restore();
}
/* ---- lower halves ---- */
const left4 = v => v < 25 ? '#f0281e' : v < 50 ? AMBER : GREEN;                // a tank under half is yellow, under a quarter red (page 85)
const LOWER = {
  menu(k) { left(k, ['AFD', 'SMS'], 5); right(k, ['EPI1', 'EPI2'], 5); },
  epi1(k, { epi: e }) {
    say(k, 'NORM', 11.5, DY[5], { align: 'left' }); say(k, 'EPI1', 470, DY[5], { align: 'right' });
    const dial = (x, y, name, v, from, to, color, low, high) => {                // it goes round from the right, over the bottom, to the left
      say(k, name, x - 13, 455); k.lineWidth = 2; k.strokeRect(x + 1.5, 445, 55, 19.5); ink(k, color); say(k, v, x + 29, 455); const t = clamp((v - from) / (to - from), 0, 1) * Math.PI;
      ink(k, GREEN); k.lineWidth = 1.4; k.beginPath(); k.arc(x, y, 56.5, 0, Math.PI); k.stroke(); k.beginPath(); k.arc(x, y, 50, 0, Math.PI); k.stroke(); line(k, [x - 56.5, y], [x - 50, y]); line(k, [x + 50, y], [x + 56.5, y]);
      ink(k, color); if (t > .01) { k.lineWidth = 6.5; k.lineCap = 'butt'; k.beginPath(); k.arc(x, y, 53.2, 0, t); k.stroke(); k.lineCap = 'round'; }
      k.save(); k.translate(x, y); k.rotate(t); k.beginPath(); k.moveTo(50, 0); k.lineTo(34, -5); k.arc(33, 0, 5, -Math.PI / 2, Math.PI / 2, true); k.lineTo(50, 0); k.fill(); k.restore();
      ink(k, GREEN); words(k, high, x - 53, y - 5.5, { ...TINY, h: 5.8 }); words(k, low, x + 60.5, y + 1, { ...TINY, h: 5.8, align: 'left' });
    };
    dial(100, 470.5, 'N2', e.n2.toFixed(1), 0, 110, e.n2 >= 99 ? AMBER : GREEN, 0, 110); dial(242, 471.5, 'T4', e.t4, -60, 1000, e.t4 >= 760 ? HOT : e.t4 >= 650 ? AMBER : GREEN, -60, 1000);
    [[339.5, 'TOTAL', e.t, e.total], [402.3, 'FEED', e.f, e.feed]].forEach(([x, s, v, n]) => { say(k, s, x + 16.5, 458, { p: 8.2 }); ink(k, left4(v)); k.fillRect(x, 549.5 - 81 * v / 100, 34, 81 * v / 100); say(k, n, x + 15.5, 559.5); ink(k, GREEN); k.lineWidth = 2; k.strokeRect(x, 468.5, 34, 81); });
    [[65, 'TANK 1', e.t1], [207, 'TANK 3', e.t3]].forEach(([x, s, v]) => { say(k, s, x + 34.5, 557); ink(k, left4(v)); k.fillRect(x, 566, 69.5 * v / 100, 14.7); ink(k, GREEN); k.lineWidth = 2; k.strokeRect(x, 566, 69.5, 14.7); });
  },
  sms(k, { sms: d }) { if (d.on) wings(k, d, 479); else words(k, 'SMS OFF', 238, 508, MIDDLING); },
  afd(k) {
    [['NO.', 107, 'right'], ['DIS', 161, 'right'], ['BRG', 213, 'right'], ['ALT', 282, 'right'], ['ILS', 323], ['TCN', 374]].forEach(([s, x, align]) => say(k, s, align ? x - 3.6 : x, 463, { align }));
    own.AIRFIELDS.forEach(([a, b, c, e, f, g], i) => { const y = 483 + i * 16.7; say(k, a, 97, y, { align: 'right' }); say(k, b, 157.5, y, { align: 'right' }); say(k, c, 209.5, y, { align: 'right' }); say(k, e, 278.5, y, { align: 'right' }); say(k, f, 322, y); say(k, g, 374, y); });
    right(k, ['NEXT', 'BACK'], 5);
  },
};
function page(k, d, side, green = '#28d04a') {
  GREEN = green;
  ink(k, GREEN); (UPPER[d.up] || UPPER.menu)(k, d); ink(k, GREEN); (LOWER[d.low] || LOWER.menu)(k, d); ink(k, GREEN);
  if (d.low !== 'none') say(k, 'RTN', 470, DY[7], { align: 'right' }); FOOT[side].forEach((s, i) => s && say(k, s, DX[i], 628.5)); if (d.soi) say(k, '*', DX[2], 628);
  ink(k, '#b9b9c6'); k.lineWidth = 2.2; line(k, [1, SPLIT], [479, SPLIT]);
}
const PICTURE = { l: own.leftPicture, c: own.centerPicture, r: own.rightPicture }, SAYS = { l: own.leftSays, c: own.centerSays, r: own.rightSays };
const says = g => g.view === 'fight' && g.side === 'c' ? S => own.centerSays(S).replace(', asterisk', '') : SAYS[g.side];      // there its foot is under the edge of the photo
export const mfcd = g => { const s = DISPLAYS[g.view][g.side], K = s.small ? 1.6 : 2.4, round = s.clip || four(s.q); let sheet = null, flat = null; return record(g, { l: 'LEFT DISPLAY', c: 'CENTER DISPLAY', r: 'RIGHT DISPLAY' }[g.side], round.map(([x, y]) => [clamp(x, 0, W), clamp(y, 0, H)]), {
  data: PICTURE[g.side],
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    c.save(); path(c, round); c.clip();
    if (!g.face && !g.clean) { const [a, b] = [s.q[0][1], s.q[2][1]], f = c.createLinearGradient(0, a, 0, b); s.glass.forEach((v, i) => f.addColorStop([0, .55, 1][i], rgb(v))); c.fillStyle = f; path(c, round); c.fill(); }
    if (d.on) {
      fit(c, 1.2); sheet ||= canvas(480 * K, 640 * K); const k = sheet && sheet.getContext('2d');
      if (k) { k.setTransform(K, 0, 0, K, 0, 0); k.clearRect(0, 0, 480, 640); page(k, d, g.side, s.green); const o = c.canvas, m = c.getTransform(); flat ||= canvas(1, 1); if (flat.width !== o.width || flat.height !== o.height) { flat.width = o.width; flat.height = o.height; }
        const f = flat.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, o.width, o.height); f.setTransform(m); f.imageSmoothingQuality = 'high'; spread(f, s.q, 480, 640, sheet);
        c.save(); c.save(); c.globalAlpha *= bold > 1 ? 1 : s.small ? .8 : .45; glow(c, 'rgba(0,150,40,.6)', 1.5); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(flat, 0, 0); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(flat, 0, 0); c.restore(); }      // the first time, with its glow, makes the thin lines as full as they are in the photos; the second lies over the glow
      else lay(c, s.q, 480, 640, m => page(m, d, g.side, s.green));
    }
    c.restore();
  },
  read: says(g),
}, 0); };

/* ============================================================
   THE FOUR LINES OF THE UFCP      ufcp({ id, view, name, deco, face, art })      and the dots of its keys, ufcpDots
   A line is a sheet of 170 by 28, eight letters 20.4 apart; `y` and `h` say where the seven rows of dots lie on it, which depends on how
   far down one looks into the window. Unlit, faint green bars show in every place.
   ============================================================ */
export const UFCPS = {
  front: { ink: '#cbe632', y: 12.7, h: 17.4, glass: [24, 62, 30], bar: 'rgba(58,118,62,.55)', l: [[[883.5, 172.5], [1053.5, 172.5], [885.5, 201.5], [1052.5, 201.5]], [[885, 226.7], [1051.3, 226.7], [887.5, 254.6], [1050.5, 254.6]], [[887.7, 278], [1048.7, 278], [890, 305.3], [1046.7, 305.3]], [[889.7, 327.3], [1045.7, 327.3], [891.7, 351.7], [1044, 351.7]]],
    dots: [[1153, 186.7, 0], [1208, 186.7, 0], [1147, 240, 0], [1201.3, 240, 1], [1142, 291, 0], [1194.5, 291, 0], [1136.7, 340, 0], [1187.5, 340, 0]], r: 5, burnt: [3] },
  pit: { ink: '#cde045', y: 12.3, h: 14.4, glass: [40, 44, 27], bar: 'rgba(64,84,40,.4)', small: 1, l: [[[928, 437.5], [1015.5, 437.5], [928, 455], [1015.5, 455]], [[928, 465], [1015, 465], [928, 483], [1015, 483]], [[928, 494], [1015, 494], [928, 510.5], [1015, 510.5]], [[928.5, 520.5], [1014, 520.5], [929, 537], [1013.5, 537]]], dots: [[1092.3, 472.7, 1]], r: 2.4, burnt: [] },
  fight: { ink: '#d2e640', y: 14, h: 15.8, l: [[[820.3, 501], [945.3, 501], [820.8, 526], [945.3, 526]], [[821.5, 541.3], [946, 541.3], [821.8, 566.3], [946, 566.3]], [[822.5, 582.3], [945.6, 582.3], [823, 606], [945.5, 606]], [[824, 620], [945.3, 620], [824.4, 643.5], [945, 643.5]]], dots: [[1060.3, 552.3, 1]], r: 4, burnt: [] },
  hud: { ink: '#c8e02e', y: 10.4, h: 14.8, glass: [29, 30, 27], bar: 'rgba(44,47,41,.6)', l: [[[895, 990], [1107, 990], [896, 1029], [1105.5, 1029]], [[896.5, 1055], [1105, 1055], [898, 1093], [1103.5, 1093]]], dots: [[1231.2, 1007.7, 0], [1293.6, 1072, 1]], r: 6.2, burnt: [0, 1], dead: ['#58585a', '#454547', '#2c2c2d'], key: '#0d0d0c', clip: [[894, 988], [1108, 988], [1106, 1080], [894, 1080]] },
};
const NARROW = 20.4, FIRST = 14.5;
function windowGlass(c, q, s) {
  pane(c, q, rgb(s.glass), .8);
  lay(c, q, 170, 28, k => { k.fillStyle = s.bar; for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) k.fillRect(FIRST + i * NARROW - 7.5, s.y + (j / 6 - .5) * s.h - .8, 15, 1.6); });
}
export const ufcp = g => { const s = UFCPS[g.view], edge = s.clip || s.l.flat(); return record(g, 'UFCP', edge, {
  data: own.ufcpPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); c.save(); if (s.clip) { path(c, s.clip); c.clip(); }
    s.l.forEach((q, i) => {
      if (!g.face && !g.clean) windowGlass(c, q, s);
      const t = d.on ? d.l[i] : ''; if (!t) return; const m = homography(q, 170, 28);
      c.save(); c.fillStyle = s.ink; if (!s.small) glow(c, 'rgba(150,200,0,.45)', 3);
      [...t].forEach((ch, n) => ch !== ' ' && put(c, m, FIRST + n * NARROW, s.y, k => dotted(k, ch, FIRST + n * NARROW, s.y, 0, 13, s.h, s.small ? 9 : 11))); c.restore();
    });
    c.restore();
  },
  read: own.ufcpSays,
}, 3); };
export const ufcpDots = g => { const s = UFCPS[g.view]; return record(g, 'UFCP KEY LIGHTS', s.dots.flatMap(([x, y]) => [[x - 9, y - 9], [x + 9, y + 9]]), {
  data: S => ({ hns: own.ufcpPicture(S).hns }),
  draw(c, d, A) { if (g.face) A.face(g.face); s.dots.forEach(([x, y, hns], i) => { const mine = !g.face && s.burnt.includes(i), lit = hns && d.hns; if (mine && !lit) bead(c, x, y, s.r, 0, s.dead, s.key); if (lit && !mine) bead(c, x, y, s.r, 1); }); },
  read: S => own.ufcpPicture(S).hns ? 'HNS lit' : 'dark',
}); };
/* a little round light: a gray bead on a `key`, wiping the glow of the one that was photographed, or a green one, hot in the middle */
function bead(c, x, y, r, on, dead = ['#d6d4cc', '#bcb9b0', '#8e8b84'], key = '#2c2c29') {
  c.save(); c.translate(x, y); c.scale(1, .86);
  if (on) { glow(c, 'rgba(60,220,40,.75)', r * .8); c.fillStyle = '#2fc226'; spot(c, 0, 0, r * 1.04); glow(c); }
  else { const w = c.createRadialGradient(0, 0, r * .9, 0, 0, r * 2); w.addColorStop(0, key); w.addColorStop(.45, key); w.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = w; spot(c, 0, 0, r * 2); }
  const f = on ? c.createRadialGradient(0, -r * .08, 0, 0, 0, r) : c.createRadialGradient(-r * .2, -r * .2, r * .1, 0, 0, r); (on ? ['#e2ff8a', '#a4f73c', '#66ef3a', '#2fc226'] : dead).forEach((v, i) => f.addColorStop(on ? [0, .42, .78, 1][i] : [0, .6, 1][i], v));
  c.fillStyle = f; spot(c, 0, 0, r); c.restore();
}

/* ============================================================
   THE WARNING PANEL      warnings({ id, view, name, deco, face, art })
   Four columns of eleven windows, 90 by 28 with 7 and 6 between them. The red ones shine all over with dark letters, the
   yellow ones have only their letters lit (page 22). Unlit they are the photo's own in all of them but `pit`.
   ============================================================ */
const CW = 90, CH = 28, GX = 7, GY = 6, PW = 4 * CW + 3 * GX, PH = 11 * CH + 10 * GY;
export const WARNS = {
  warn: { q: [[556.7, 311], [897.3, 146.7], [729.3, 704], [1047.7, 518.3]] },
  rcon: { q: [[698.7, -216], [1031, -346], [820, 147.5], [1151, 1.2]], clip: [[730, 0], [1155, 0], [1155, 4], [820, 160], [780, 60]] },
  front: { q: [[1628.6, 1000.4], [1851, 1000.4], [1632, 1226.8], [1860, 1226.8]] },
  pit: { q: [[1379.3, 956.6], [1516.7, 956], [1397.2, 1103], [1531.2, 1103]], glass: [38, 28, 29], small: 1, burnt: [14, 22, 23, 24, 25, 26, 27, 18, 33] },
};
export const warnings = g => { const s = WARNS[g.view], m = homography(s.q, PW, PH), flat = own.PANEL.flat(), place = i => [Math.floor(i / 11) * (CW + GX), i % 11 * (CH + GY)], quad = i => { const [x, y] = place(i); return box(x, y, CW, CH).map(p => m.at(...p)); };
  const seen = flat.map(([, w], i) => i).filter(i => flat[i][1] && Math.min(...quad(i).map(p => p[1])) < H - 4 && Math.max(...quad(i).map(p => p[1])) > 4);
  return record(g, 'WARNING PANEL', seen.flatMap(quad).map(([x, y]) => [clamp(x, 0, W), clamp(y, 0, H)]), {
    data: own.warnPicture,
    draw(c, d, A) {
      if (g.face) A.face(g.face); else if (s.burnt) { pane(c, [m.at(94, -4), m.at(PW + 6, -4), m.at(94, PH), m.at(PW + 6, PH)], rgb(s.glass), 3); c.save(); c.strokeStyle = 'rgba(12,8,9,.75)'; c.lineWidth = .8; for (let i = 11; i < 44; i++) { path(c, four(quad(i))); c.stroke(); } c.restore(); }
      c.save(); if (d.dim) c.globalAlpha *= .45;
      for (const i of seen) { if (d.on[i] !== '1') continue; const w = flat[i][1], red = i % 11 < own.REDS; lay(c, quad(i), CW, CH, k => caption(k, w, red, s.small)); }
      c.restore();
    },
    read: own.warnSays,
  }, 8); };
function caption(k, w, red, small) {
  if (red) {
    const f = k.createRadialGradient(CW / 2, CH / 2, 3, CW / 2, CH / 2, CW * .54); ['#ffbe3c', '#ff7a24', '#ee1c0c'].forEach((v, i) => f.addColorStop(i / 2, v));          // yellow hot in the middle, red at the ends (page 83)
    k.save(); glow(k, small ? 'rgba(255,30,12,.75)' : 'rgba(255,40,16,.9)', small ? 24 : 21); k.fillStyle = f; k.fillRect(1.5, 1.5, CW - 3, CH - 3); k.restore(); k.strokeStyle = small ? '#48100a' : '#2a0503'; print(k, w, CW / 2, CH / 2, { w: 8.2, h: small ? 14 : 15.5, thick: 2.3, most: 76 }); return;
  }
  k.save(); if (!small) { k.fillStyle = '#17150f'; k.fillRect(2, 2, CW - 4, CH - 4); } glow(k, 'rgba(255,170,0,.85)', small ? 5 : 9); k.strokeStyle = small ? '#ffe24a' : '#ffd21f'; print(k, w, CW / 2, CH / 2, { w: 8.6, h: 15.5, thick: small ? 2.6 : 2.2, most: 78 }); k.restore();
}

/* ============================================================
   THE STATUS LIGHTS      status({ id, view, name, deco, face, art })      green words, rows of three, four, five and six
   `o` is the middle of the first, `c` the step to the right and `r` the one down, `k` how big. The words lie over faint printed ones
   ============================================================ */
export const STATS = {
  front: { o: [1325.6, 68.4], c: [52.9, .1], r: [-2.2, 27.4], k: 1, dark: [21, 21, 21], burnt: [0, 1, 2, 3] },
  pit: { o: [1165.7, 399], c: [28.4, 0], r: [-.8, 14.4], k: .55, dark: [22, 20, 23], burnt: [0, 1, 2, 3], small: 1 },
  fight: { o: [1157, 441.3], c: [39.6, 0], r: [0, 20.3], k: .75, dark: [31, 32, 34], burnt: [] },
  hud: { o: [1407.5, 808.7], c: [60.4, .1], r: [.2, 31], k: 1.12, dark: [18, 20, 19], ghost: 'rgba(74,82,76,.17)', burnt: [0, 3, 13], first: [[1383, 801], [1399, 801], [1413, 813], [1416, 820], [1383, 820]] },
};
export const status = g => { const s = STATS[g.view], P = own.STATUS.flatMap((row, v) => row.map(([k, w], u) => ({ k, w, x: s.o[0] + s.c[0] * u + s.r[0] * v, y: s.o[1] + s.c[1] * u + s.r[1] * v, row: v }))).filter((p, i) => !(g.view === 'hud' && (i === 1 || i === 2))), all = own.STATUS.flat(), at = P.map(p => all.findIndex(([, w]) => w === p.w));
  return record(g, 'STATUS LIGHTS', P.flatMap(p => [[p.x - 24 * s.k, p.y - 12 * s.k], [p.x + 24 * s.k, p.y + 12 * s.k]]), {
    data: own.statPicture,
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      P.forEach((p, i) => {
        const n = at[i], lit = d.on[n] === '1', burnt = s.burnt.includes(n); if (g.face ? !lit : lit === burnt) return;                      // what is lit in the photo as well is best left as it is
        c.save(); if (n === 0 && s.first) { path(c, s.first); c.clip(); } c.translate(p.x, p.y); c.scale(s.k, s.k); c.transform(1, 0, -.06, 1, 0, 0);
        if (!g.face) { c.fillStyle = rgb(s.dark); c.save(); c.globalAlpha *= .5; c.fillRect(-23.5, -10.5, 47, 21); c.restore(); c.fillRect(-21.5, -8.8, 43, 17.6); if (!lit && s.ghost) { c.strokeStyle = s.ghost; print(c, p.w, 0, 0, { w: 3.65, h: 9.4, thick: 1.4, gap: .95, most: 40 }); } }
        if (lit) { glow(c, 'rgba(20,220,20,.8)', s.small ? 2.6 : 3.6); c.strokeStyle = '#46f036'; print(c, p.w, 0, 0, { w: 3.65, h: s.small ? 9.8 : 9.4, thick: s.small ? 1.6 : 1.4, gap: .95, most: 40 }); }
        c.restore();
      });
    },
    read: own.statSays,
  }); };

/* ============================================================
   MASTER WARNING      master({ id, view, name, deco, face, art })      a square button of 44 by 44
   ============================================================ */
export const MASTERS = {
  front: { q: [[512.8, 77.5], [553, 77.5], [515.3, 122.5], [558.6, 122.5]] },
  pit: { q: [[720, 403], [743.2, 402.6], [721, 426.3], [744.2, 426.3]], glass: [40, 38, 40], around: [[704, 392], [764, 392], [704, 434], [764, 434]], back: [34, 33, 34], small: 1 },
  fight: { q: [[525.5, 449.5], [563, 449.5], [526.5, 484.3], [563.4, 484.3]] },
  hud: { q: [[468.3, 807.5], [522.5, 807.5], [470, 865.8], [525, 865.8]], clip: [[469, 838.5], [497, 840.5], [505, 823], [523, 812], [526.5, 868], [469, 868]] },
};
export const master = g => { const s = MASTERS[g.view]; return record(g, 'MASTER WARNING', s.around || s.clip || s.q, {
  data: own.masterPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); else if (s.around) { pane(c, s.around, rgb(s.back), 2); pane(c, s.q, rgb(s.glass), .6); }
    if (!d.on) return; c.save(); if (s.clip) { path(c, s.clip); c.clip(); }
    lay(c, s.q, 44, 44, k => { const f = k.createRadialGradient(22, 22, 3, 22, 22, 30); ['#fff8c0', '#ffae5c', '#f03414'].forEach((v, i) => f.addColorStop(i / 2, v)); k.save(); glow(k, 'rgba(255,40,10,.85)', s.small ? 24 : 13); k.fillStyle = f; k.fillRect(1, 1, 42, 42); k.restore(); k.strokeStyle = '#5c1606'; print(k, 'MASTER', 22, 13.5, { w: 5, h: 10.4, thick: 1.5, gap: 1.2, most: 33 }); print(k, 'WARNING', 22, 30.5, { w: 5, h: 10.4, thick: 1.5, gap: 1, most: 35 }); });
    c.restore();
  },
  read: S => S.caution.masterCaution ? 'lit' : 'dark',
}, 9); };

/* ============================================================
   THE GEAR PANEL      gearLights({ id, view, name, deco, face, art })
   Three capsules, each from one end to the other and how thick, three words in buttons, with the lean of the panel, and `way`, the
   oval at the nose of the little jet: wheels on their way. The guide names it but never shows it lit: red is what such a light has elsewhere
   ============================================================ */
export const GEARS = {
  gear: { way: [831, 371, 863, 384.5, 9.6], caps: [[831.6, 426.4, 817, 465.6, 11.2], [782, 453, 768, 494, 11], [852.4, 480, 837.4, 522, 11.2]], words: [['S/B', 703.2, 336.6, 21, 26, 14.5], ['D/CH', 683.4, 394, 23, 36, 15], ['TEF', 665.4, 450.4, 19, 30, 15]], dead: ['#7c848c', '#59616a'], rim: '#1c1e20', dark: [31, 33, 31], burnt: true, at: { x: 640, y: 312 } },
  pit: { way: [448.5, 937.2, 461, 937.2, 4.2], caps: [[452.8, 955.5, 449.7, 969.2, 4.6], [436.3, 971.3, 433.8, 985.8, 4.7], [466.7, 971.3, 463.7, 985.8, 4.7]], words: [['S/B', 396.5, 938.5, 3, 11, 6], ['D/CH', 395.5, 961.5, 3, 16, 6], ['TEF', 394, 984, 3, 12, 6]], wash: [450, 966, 64, 'rgba(6,130,54,.42)'], lit: ['#86ffd6', '#4cf8ae', '#22ee88', 'rgba(10,210,80,.9)'], dead: ['#6a7074', '#484e52'], rim: '', dark: [18, 22, 20], burnt: true, small: 1 },
  lquart: { way: [1307, -2.3, 1326, 8.4, 9.6], caps: [[1296, 38, 1284.5, 60.5, 10.5], [1257, 51.5, 1246.5, 75.5, 10.3], [1306, 82, 1293.5, 106.5, 10.3]], words: [['TEF', 1172, 33, 29, 27, 14]], burnt: false },
};
function capsule(c, [x, y, X, Y, r], fill, rim) { c.lineCap = 'round'; if (rim) { c.strokeStyle = rim; c.lineWidth = 2 * r + 3; line(c, [x, y], [X, Y]); } c.strokeStyle = fill; c.lineWidth = 2 * r; line(c, [x, y], [X, Y]); }
/* alight: hot in the middle, along it and across it */
function lamp(c, [x, y, X, Y, r], [core, mid, edge, halo]) {
  const long = Math.hypot(X - x, Y - y) / 2; c.save(); glow(c, halo, r * 1.1); capsule(c, [x, y, X, Y, r], edge); glow(c);
  c.translate((x + X) / 2, (y + Y) / 2); c.rotate(Math.atan2(Y - y, X - x)); c.beginPath(); c.arc(-long, 0, r, Math.PI / 2, -Math.PI / 2); c.arc(long, 0, r, -Math.PI / 2, Math.PI / 2); c.closePath(); c.clip();
  c.scale((long + r) / r, 1); const f = c.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, core); f.addColorStop(.42, mid); f.addColorStop(.95, edge); c.fillStyle = f; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
}
export const gearLights = g => { const s = GEARS[g.view], edge = [...[...s.caps, ...s.way ? [s.way] : []].flatMap(([x, y, X, Y, r]) => [[Math.min(x, X) - r - 6, Math.min(y, Y) - r - 6], [Math.max(x, X) + r + 6, Math.max(y, Y) + r + 6]]), ...s.words.flatMap(([, x, y, , w, h]) => [[x - w * .7, y - w * .5 - 2], [x + w * .7, y + w * .5 + 2]])]; return record(g, 'GEAR PANEL LIGHTS', edge, {
  data: own.gearPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    else if (s.burnt) {
      s.caps.forEach(p => { const [x, y, X, Y, r] = p, f = c.createLinearGradient(x - r, y, x + r, Y); c.save(); s.dead.forEach((v, i) => f.addColorStop(i, v)); capsule(c, p, f, s.rim); c.restore(); });
      if (!s.small) s.words.forEach(([, x, y, a, w, h]) => { c.save(); c.translate(x, y); c.rotate(a * RAD); c.fillStyle = rgb(s.dark); c.globalAlpha *= .45; c.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); c.globalAlpha /= .45; c.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4); c.restore(); });
    }
    if (d.way && s.way) lamp(c, s.way, ['#ffa05e', '#fb6a3a', '#ee2c1a', 'rgba(255,40,20,.8)']);
    if (d.dn && s.wash) { const [x, y, r, v] = s.wash, f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, v); f.addColorStop(1, v.replace(/[^,]+\)$/, '0)')); c.fillStyle = f; spot(c, x, y, r); }      // what they throw on the panel
    if (d.dn) s.caps.forEach(p => lamp(c, p, s.lit || ['#a8ff1e', '#7cfe22', '#1cf42c', 'rgba(30,255,60,.7)']));
    s.words.forEach(([w, x, y, a, wide, h]) => { const lit = { 'S/B': d.sb, 'D/CH': d.dch, TEF: d.tef }[w]; if (!lit) return; const red = w === 'D/CH'; c.save(); c.translate(x, y); c.rotate(a * RAD); glow(c, red ? 'rgba(255,40,20,.8)' : 'rgba(30,230,30,.8)', s.small ? 1.5 : 5); c.strokeStyle = red ? '#f0523e' : '#56ee40'; print(c, w, 0, 0, { w: h * .47, h, thick: h * .135, most: wide }); c.restore(); });
  },
  read: own.gearSays,
}, 4); };

/* ============================================================
   THE DOTS OF THE AAP      aapDots({ id, view, name, deco, face, art })      a bead on every button; the buttons themselves stay where they are
   ============================================================ */
const from = (x, y, k, l) => Object.fromEntries(Object.entries(l).map(([n, [u, v]]) => [n, [x + u / k, y + v / k]]));
export const AAPS = {
  rcon: { r: 5.4, at: from(1080, 300, 3, { acmi: [101, 461], cmbt: [947, 164], spj: [408, 494], cldp: [610, 391], irst: [809, 291], train: [1173, 443], hmd: [202, 598], slnk: [512, 632], oesp: [715, 527], rwr: [916, 425], rdr: [306, 737], com2: [619, 772], nav: [823, 665], iff: [1024, 560], com1: [412, 880], wmmc2: [933, 806], saiu: [1135, 699], ins: [519, 1025], wmmc1: [727, 915] }) },
  warn: { r: 6, at: from(1080, 800, 3, { acmi: [99, 512], spj: [441, 497], cldp: [632, 363], irst: [818, 232], cmbt: [930, 86], train: [1243, 329], hmd: [244, 635], slnk: [590, 621], oesp: [781, 483], rwr: [966, 349], rdr: [391, 763], com2: [741, 749], nav: [933, 606], iff: [1121, 470], wmmc2: [1090, 735], saiu: [1277, 594] }) },
  rwall: { r: 4, at: from(180, 960, 3, { cmbt: [502, 210], train: [768, 205], irst: [490, 327], rwr: [621, 327], iff: [752, 328], saiu: [883, 329] }) },
};
export const aapDots = g => { const s = AAPS[g.view], list = Object.entries(s.at); return record(g, 'AAP LIGHTS', list.flatMap(([, [x, y]]) => [[x - 12, y - 12], [x + 12, y + 12]]), {
  data: own.aapPicture,
  draw(c, d, A) { if (g.face) A.face(g.face); for (const [k, [x, y]] of list) if (d[k]) bead(c, x, y, s.r, 1); else if (!g.face && !['acmi', 'spj', 'cldp', 'irst', 'train'].includes(k)) bead(c, x, y, s.r, 0); },
  read: own.aapSays,
}); };

/* ============================================================
   OXY BLINK      oxyBlink({ id, view, name, deco, face, art })
   ============================================================ */
export const OXYS = {
  warn: { q: [[1114.5, 281], [1156, 257.5], [1129, 332], [1172, 310]], glass: [38, 40, 38] },
  rwall: { q: [[-17.9, 825.6], [-1.1, 800.6], [.4, 859.1], [17.2, 834.1]], glass: [16, 24, 17], wipe: [[-4, 803], [12, 812], [22, 820.5], [21, 838], [13, 852], [-4, 865]] },
};
export const oxyBlink = g => { const s = OXYS[g.view]; return record(g, 'OXY BLINK', (s.wipe || s.q).map(([x, y]) => [Math.max(0, x), y]), {
  data: own.oxyPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); else if (s.wipe) { c.save(); c.fillStyle = c.strokeStyle = rgb(s.glass); c.lineJoin = 'round'; for (const by of [6, 3.5, 1.5]) { c.save(); c.globalAlpha *= .35; c.lineWidth = by; path(c, s.wipe); c.stroke(); c.restore(); } path(c, s.wipe); c.fill(); c.restore(); } else pane(c, s.q, rgb(s.glass), 2.5);
    if (d.on) lay(c, s.q, 50, 52, k => { if (d.dim) k.globalAlpha *= .45; glow(k, 'rgba(30,220,30,.85)', 8); k.strokeStyle = '#5cf640'; print(k, 'OXY', 23, 15, { w: 8, h: 16, thick: 2.3, gap: 2.4 }); print(k, 'BLINK', 26, 38, { w: 8, h: 15.5, thick: 2.3, gap: 2.2, most: 44 }); });
  },
  read: own.oxySays,
}, 5); };

/* ============================================================
   THE CLOCK      clock({ id, view, name, deco, face, art })      two green lines: local time, and UTC
   ============================================================ */
export const CLOCKS = {
  front: { glass: [44, 58, 42], l: [{ q: [[1652.5, 706.2], [1729, 706.2], [1652, 723.2], [1727, 723.2]], x: [1658.3, 1668.6, 1676.8, 1684.2, 1694.6, 1702.2, 1709.3, 1720.4], y: 715 }, { q: [[1647.2, 739.8], [1722.3, 739.8], [1646.5, 756.4], [1720, 756.4]], x: [1652.2, 1663, 1670.6, 1676.8, 1687, 1694.8, 1702.2, 1713.5], y: 748 }], w: 7.4, h: 12.2, thick: 1.6 },
  fight: { clean: true, l: [{ q: [[1467, 955], [1531, 955], [1467, 971], [1531, 971]], x: [1472.4, 1481.4, 1487.6, 1493.6, 1504, 1508.6, 1515, 1523.6], y: 962.6 }, { q: [[1465, 984.5], [1529, 984.5], [1465, 1000], [1529, 1000]], x: [1470.4, 1478.8, 1485.2, 1491.6, 1502, 1506.2, 1512.4, 1521.4], y: 992 }], w: 6.2, h: 10.6, thick: 1.5 },
  pit: { clean: true, glass: [40, 41, 33], l: [{ q: [[1379.5, 767.5], [1423, 767.5], [1379.5, 777.5], [1423, 777.5]], x: [1383, 1388.7, 1393, 1397.3, 1403, 1407.3, 1411.6, 1417.3], y: 772.4 }, { q: [[1377, 788.5], [1421, 788.5], [1377, 798], [1421, 798]], x: [1380.6, 1386.3, 1390.6, 1395, 1400.6, 1405, 1409.2, 1415], y: 793.2 }], w: 4, h: 7, thick: 1 },
};
export const clock = g => { const s = CLOCKS[g.view]; return record(g, 'CLOCK', s.l.flatMap(l => l.q), {
  data: own.clockPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); else if (!g.clean && !s.clean) for (const l of s.l) pane(c, l.q, rgb(s.glass), .4);
    if (!d.on) return; c.save(); c.strokeStyle = c.fillStyle = '#5fe87a'; glow(c, 'rgba(10,170,40,.9)', s.w * .55);
    s.l.forEach((l, i) => [...(i ? d.b : d.a)].forEach((ch, n) => { if (ch === ':') { spot(c, l.x[n] + .4, l.y - s.h * .22, s.thick * .55); spot(c, l.x[n] - .4, l.y + s.h * .22, s.thick * .55); } else bars(c, ch, l.x[n], l.y, s.w, s.h, s.thick, .14); })); c.restore();
  },
  read: own.clockSays,
}, 1); };

/* ============================================================
   THE WINDOW OF THE V/UHF RADIO      radio({ id, view, name, deco, face, art })      a sheet of 130 by 79, turned half round
   ============================================================ */
export const RADIOS = { lcon: { q: [[590.7, 538.6], [680, 632.9], [525, 582], [609.3, 685]], glass: [15, 16, 11] } };
export const radio = g => { const s = RADIOS[g.view]; return record(g, 'V/UHF WINDOW', s.q, {
  data: own.radioPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); else pane(c, s.q, rgb(s.glass), .2);
    if (!d.on) return; const m = homography(s.q, 130, 79);
    c.save(); c.fillStyle = '#d2e43a'; glow(c, 'rgba(170,200,0,.5)', 2.5); [...d.a].forEach((ch, i) => put(c, m, 14 + i * 15.7, 22.5, k => dotted(k, ch, 14 + i * 15.7, 22.5, 0, 9.5, 16.4, 12))); [...d.b].forEach((ch, i) => put(c, m, 30 + i * 15.7, 54, k => dotted(k, ch, 30 + i * 15.7, 54, 0, 9.5, 16.4, 12)));
    c.fillStyle = '#ee2a22'; glow(c, 'rgba(255,30,20,.7)', 4); path(c, [[531, 589], [536.5, 586.5], [543, 595.5], [538.5, 599]]); c.fill(); c.fillStyle = '#e2de12'; glow(c, 'rgba(220,210,0,.5)', 3); path(c, [[584, 648], [589, 644.5], [597.3, 652.5], [592.3, 656.5]]); c.fill(); c.restore();
  },
  read: own.radioSays,
}); };

/* ============================================================
   THE HEAD-UP DISPLAY      hud({ id, view, name, deco, face, art }), speedTape and altTape
   Drawn where it stands in the photo `hud`; the other one is the same, smaller, round the same cross. The cross is where the nose points,
   and `HUD.deg` pixels are a degree. noseAt(view) gives the cross to whoever paints what is outside: the horizon lies at
   y = cross + pitch * deg, turned by the bank round the marker. Speed and height are instruments of their own, so a step can point at them.
   In `fight` the posts of the glass stand closer together than the words at its sides do. In DCS they hide the ends of them there (page 233); here `tuck` brings
   the words in, so many pixels of `hud` to the right, and `up`, so that they can be read. What hangs in the air, the lines, boxes and circles, stays where it is.
   It is light on the glass and not paint: it turns what is behind it green and leaves its blue, so the words are teal before the sky, green over
   grass and pure green over the dark frame (pages 101, 113 and 370). The page lays it on that way; INK is what it looks like by itself.
   ============================================================ */
export const HUD = { x: 981, y: 322, deg: 29.2 };
export const HUDS = {
  hud: { at: [981, 322], k: [1, 1], thick: 1.85, clip: [[700, 100], [773, 69], [1166, 69], [1262, 105], [1244, 330], [1236, 600], [1226, 706], [728, 706], [712, 600], [697, 330]] },
  fight: { at: [872.3, 149.5], k: [.877, .877], thick: 2.05, tuck: { l: 34, r: -72, up: 13, fuel: -10, alt: -27 }, clip: [[657, 0], [665, 40], [674, 96], [677, 160], [680, 215], [684, 270], [691, 297], [688, 325], [691, 345], [692, 372], [1037, 372], [1040, 345], [1041, 300], [1044, 260], [1047, 190], [1048, 96], [1054, 40], [1059, 0]] },
  pit: { at: [959.5, 180], k: [.65, .69], thick: 2.35, clip: [[812, 30], [1106, 30], [1101, 95], [1105, 200], [1105, 226], [1087, 262], [1078, 343], [840, 343], [831, 262], [816, 226], [818, 95]] },
};
export const noseAt = view => { const s = HUDS[view]; return { x: s.at[0], y: s.at[1], degX: HUD.deg * s.k[0], degY: HUD.deg * s.k[1] }; };
const TUCK = { l: 0, r: 0, up: 0, fuel: 0, alt: 0 };
const INK = 'rgb(112,230,130)', T = { w: 8.2, h: 11, p: 11.7, slash: false };
const HUDDED = { '.': '\u00b7', ',': '\u201a' };                              // its points sit higher, its commas hang at the next figure
const lights = c => { const s = c.canvas && c.canvas.style; if (s && s.mixBlendMode !== 'hard-light') s.mixBlendMode = 'hard-light'; };
const onGlass = (c, s, paint) => { lights(c); fit(c, 1.3); c.save(); path(c, s.clip); c.clip(); c.translate(...s.at); c.scale(...s.k); c.translate(-HUD.x, -HUD.y); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = bold > 1 ? 'rgb(118,248,146)' : INK; c.lineWidth = s.thick * bold; glow(c, 'rgba(78,112,92,.55)', 3); paint(c, (t, x, y, o) => { const w = c.lineWidth; words(c, String(t).replace(/[.,]/g, v => HUDDED[v]), x, y, { ...T, thick: s.thick, align: 'left', ...o }); c.lineWidth = w; }); c.restore(); };
/* ---- the gun, pages 375 to 379: SS is the line down the glass, bent in a turn, with a bar across it at his range; LCOS a ring with twelve marks round the pipper, an arc that says
   how far he is, 400 ft a mark, and a triangle that says how fast you close, 200 kt a mark; SSLC is both */
function sight(k, g, P, D, thick) {
  const seg = (...p) => line(k, ...p.map(q => P(...q)));
  k.save(); k.lineWidth = Math.max(thick, .09 * D);
  if (g.line && g.line.length > 1) { const [x, y] = g.line[0]; seg([x - .34, y - .45], [x - .2, y - .08], [x - .06, y + .05], ...g.line); }
  if (g.px === undefined) return k.restore();
  const { px, py } = g, at = (a, r) => { const t = a * RAD; return [px + Math.sin(t) * r, py + Math.cos(t) * r]; };
  if (g.sight === 'LCOS') seg([0, 0], [px * .965, py + .15]);
  if (g.sight !== 'LCOS') seg([px - .68, py], [px + .68, py]);
  if (g.arc === undefined) return k.restore();
  k.lineWidth = thick; ring(k, ...P(px, py), .155 * D); k.lineWidth = Math.max(thick, .07 * D);
  for (let a = 0; a < 360; a += 30) seg(at(a, .84), at(a, a % 90 ? 1.19 : 1.29));
  if (g.arc > 0) { k.save(); k.lineCap = 'butt'; k.lineWidth = .14 * D; k.beginPath(); k.arc(...P(px, py), .87 * D, -Math.PI / 2, (g.arc - 90) * RAD); k.stroke(); k.restore(); }
  const [tx, ty] = at(g.tri, 1), t = g.tri * RAD, q = (u, v) => [tx + u * Math.cos(t) + v * Math.sin(t), ty - u * Math.sin(t) + v * Math.cos(t)]; k.lineWidth = thick * .9; path(k, [P(...q(0, -.1)), P(...q(-.19, .24)), P(...q(.19, .24))]); k.stroke(); k.restore();
}
export const hud = g => { const s = HUDS[g.view]; return record(g, 'HUD', s.clip, {
  data: own.hudPicture,
  draw(c, d, A) {
    if (g.face) A.face(g.face); if (!d.on) return;
    c.save(); if (d.dim) c.globalAlpha *= .5;
    onGlass(c, s, (k, t) => {
      const X = HUD.x, Y = HUD.y, D = HUD.deg, U = s.tuck || TUCK, T0 = t, L = (v, x, y, o) => T0(v, x + U.l, y - U.up, o), R = (v, x, y, o) => T0(v, x + U.r, y - U.up, o);
      line(k, [X - 8, Y], [X + 8, Y]); line(k, [X, Y - 8], [X, Y + 8]);
      /* heading, 5.85 pixels to a degree. In ACM, DGFT, it goes, and so do the lines for up and down (pages 157 to 161, 375 to 379) */
      if (!d.dgft) { k.save(); k.beginPath(); k.rect(X - 98, 208, 76, 60); k.rect(X + 22, 208, 76, 60); k.rect(X - 22, 238, 44, 30); k.clip();      // the box hides what goes by behind it
      for (let a = Math.ceil((d.hdg - 17) / 5) * 5; a <= d.hdg + 17; a += 5) { const x = X + (a - d.hdg) * 5.85, ten = !(a % 10); line(k, [x, ten ? 239.5 : 241.5], [x, ten ? 248 : 247]); if (ten) t(String(((a % 360) + 360) % 360 / 10).padStart(2, '0'), x, 227, { align: 'center' }); }
      k.restore(); k.strokeRect(X - 21, 215, 42, 22); t(String(Math.round(d.hdg) % 360).padStart(3, '0'), X, 226, { align: 'center' }); line(k, [X, 249], [X, 264]); }
      /* the lines for up and down. Those under the horizon are broken, and all point to it */
      if (d.ok && !d.dgft) {
        k.save(); k.translate(X, Y + d.path * -D); k.rotate(-d.bank * RAD); k.translate(-X, -(Y + d.path * -D));
        for (let a = Math.ceil((d.pitch - 14) / 5) * 5; a <= d.pitch + 9; a += 5) {
          const y = Y + (d.pitch - a) * D, up = Math.sign(a); if (y > 700 || y < 74) continue;
          if (!a) { line(k, [X - 156, y], [X - 28, y]); line(k, [X + 23, y], [X + 148, y]); continue; }
          if (a < 0) k.setLineDash([6.5, 4.5]); line(k, [X - 28, y], [X - 63, y]); const cut = U.r && y > 478 && y < 600; line(k, [X + 28, y], [X + (cut ? 43 : 63), y]); k.setLineDash([]); line(k, [X - 63, y], [X - 63, y + up * 7]); if (!cut) line(k, [X + 63, y], [X + 63, y + up * 7]); t(Math.abs(a), X - 71, y + up * 5, { align: 'right' }); if (!cut) t(Math.abs(a), X + 71, y + up * 5);      // where the words are drawn in to it, they would lie on one another
        }
        k.restore();
        /* where you are going */
        const my = Y - d.path * D; ring(k, X - 2, my, 9); line(k, [X - 11, my], [X - 24, my]); line(k, [X + 7, my], [X + 20, my]); line(k, [X - 2, my - 9], [X - 2, my - 21]);
        if (d.e !== undefined) { const ey = my + d.e * D, ex = X - 45; line(k, [ex + 9, ey - 24], [ex, ey - 24], [ex, ey + 24], [ex + 9, ey + 24]); line(k, [ex, ey], [ex + 6, ey]); }
        if (d.wx !== undefined) { const wx = X + d.wx * D * .55; k.strokeRect(wx - 9, Y + d.pitch * D * .5 + 10, 18, 18); }
        /* bank, not while he hunts (pages 366 to 372). The little triangle stands still, the foot under it goes round */
        if (d.mode === 'NAV') {
          for (const a of [0, 10, 20, 30, 45, 60]) for (const e of a ? [-1, 1] : [1]) { const r = (90 + e * a) * RAD, n = a % 30 ? 6 : 11; line(k, [X + Math.cos(r) * 115, 462.5 + Math.sin(r) * 115], [X + Math.cos(r) * (115 - n), 462.5 + Math.sin(r) * (115 - n)]); }
          path(k, [[X - 4.3, 584], [X + 4.3, 584], [X, 577]]); k.stroke();
          k.save(); k.translate(X, 462.5); k.rotate(clamp(d.bank, -62, 62) * RAD * -1); path(k, [[-4.3, 121.5], [4.3, 121.5], [8.6, 128.5], [-8.6, 128.5]]); k.stroke(); k.restore();
        }
      }
      t('\u03b1', 783, 241); t(d.aoa, 843, 241, { align: 'right' }); t('G', 783, 257); t(d.g, 843, 257, { align: 'right' }); t('+' + d.fuel, 1119 + U.fuel, 257);
      L('M ' + d.mach, 753, 487); L(d.arm, d.arm === 'SAFE' ? 790 : 775, 502); L(d.mode, 753, 518); if (d.sub) L(d.sub, 823, 518); L('GM ' + d.gm, 754, 565); if (d.soi) L('*', 789, 541);
      if (d.td) { R(`RNG ${d.rng} NM`, 1116, 503); R(`${d.vr} KTS`, 1116, 518); R(d.asp, 1116, 533); if (d.word) R(`${d.word} 00:${String(d.sec).padStart(2, '0')}`, 1116, 550); R(`A${d.wp} ${d.wpd}`, 1116, 566); R(d.time, 1116, 581); } else { const y = d.mode === 'NAV' ? 0 : 14; if (d.dt) R('\u0394T ' + d.dt, 1116, 534 + y); R(`A${d.wp} ${d.wpd}`, 1116, 550 + y); R(d.time, 1116, 565 + y); }
      if (d.lch) words(k, 'MSL LCH', X, 455, { w: 12.5, h: 20, p: 16.7, thick: s.thick * 1.25 }); else if (d.warn) words(k, 'WARN', X, 452, { w: 12, h: 19, p: 16, thick: s.thick * 1.25 }); if (d.shoot && !d.lch) words(k, 'SHOOT', X, 455, { w: 12.5, h: 20, p: 17, thick: s.thick * 1.25 });
      const P = (x, y) => [X + x * D, Y - y * D];
      if (d.ring) { ring(k, ...P(0, d.ry), d.ring * D); spot(k, ...P(d.dx, d.dy), 3.4); }
      if (d.td) {
        const [x, y] = P(d.tx, d.ty), r = 14, e = 5; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(k, [x + u * r, y + v * (r - e)], [x + u * r, y + v * r], [x + u * (r - e), y + v * r]); if (!d.gunned) words(k, d.sec, x, y, { w: 7, h: 11.5, p: 9, thick: s.thick * .9, slash: false });
        if (d.away !== null) { const a = -d.away * RAD, q = u => [x + Math.cos(a) * u, y + Math.sin(a) * u], tip = Math.min(3.7, (6.6 - Math.abs(d.tx)) / Math.max(.05, Math.abs(Math.cos(a)))) * D, [hx, hy] = q(tip), e = v => [hx - Math.cos(a + v) * 15, hy - Math.sin(a + v) * 15]; line(k, [x, y], [hx, hy]); line(k, e(.6), [hx, hy], e(-.6)); }
        if (d.in === 1) line(k, [x - r - 9.5, y - 4], [x - r - 5, y], [x - r - 9.5, y + 4]); if (d.in === 2) line(k, [x - 4, y + r + 9.5], [x, y + r + 5], [x + 4, y + r + 9.5]); if (d.in === 3) line(k, [x - 4, y - r - 7], [x, y - r - 2.5], [x + 4, y - r - 7]); if (d.in === 4) line(k, [x + r + 9.5, y - 4], [x + r + 5, y], [x + r + 9.5, y + 4]);
      }
      if (d.eye) ring(k, ...P(d.ex, d.ey), 11.4);
      if (d.acm === 'vt') { k.setLineDash([6, 6]); for (const e of [-1, 1]) line(k, P(e * 5.16, 4.2), P(e * 4.94, -12.8)); k.setLineDash([]); }
      if (d.acm === 'bs') ring(k, ...P(0, 1.53), 1.94 * D);
      if (d.gun) sight(k, d.gun, P, D, s.thick * bold);
    });
    c.restore();
  },
  read: own.hudSays,
}, 0); };
const tapeRecord = (g, name, pts, data, read, paint) => { const s = HUDS[g.view], to = ([x, y]) => [s.at[0] + (x - HUD.x) * s.k[0], s.at[1] + (y - HUD.y) * s.k[1]]; return record(g, name, pts.map(to), { data, read, draw(c, d) { if (d.on) onGlass(c, s, (k, t) => paint(k, t, d, s.tuck || TUCK)); } }, 0); };
export const speedTape = g => tapeRecord(g, 'HUD, AIRSPEED', [[755, 292], [836, 446]], own.speedPicture, own.speedSays, (k, t, d) => {
  k.save(); k.beginPath(); k.rect(755, 297, 64, 60); k.rect(755, 381, 64, 63); k.clip();
  for (let a = Math.ceil((d.ias - 15.5) / 2) * 2; a <= d.ias + 14.5; a += 2) { const y = 369 + (d.ias - a) * 5, ten = !(a % 10); line(k, [815, y], [ten ? 804 : 808, y]); if (ten) t(a / 10, 797, y, { align: 'right' }); }
  k.restore(); k.strokeRect(764, 358, 52, 22); t(Math.round(d.ias), 807, 369, { align: 'right' }); t('C', 824, 364, { w: 7, h: 11.5 });
});
export const altTape = g => tapeRecord(g, 'HUD, ALTITUDE', [[1082 + ((HUDS[g.view].tuck || TUCK).r || 0), 292], [1212, 502]], own.altPicture, own.altSays, (k, t, d, U) => {
  k.save(); k.translate(U.alt, 0); k.save(); k.beginPath(); k.rect(1124, 297, 90, 60); k.rect(1124, 381, 90, 63); k.clip();
  for (let a = Math.ceil((d.alt - 152) / 20) * 20; a <= d.alt + 142; a += 20) { const y = 369 + (d.alt - a) * .51, m = !(a % 100); line(k, [1127, y], [m ? 1137 : 1133, y]); if (m) t(a ? (a / 1000).toFixed(1).replace('.', ',') : '0', 1145, y); }
  k.restore(); k.strokeRect(1126, 358, 79, 22); t(Math.abs(d.alt) < 1000 ? d.alt : own.feet(d.alt), 1197, 369, { align: 'right' }); t((d.vs < 0 ? '' : '+') + d.vs, 1117, 317, { align: 'right' }); k.restore();
  if (d.ra) { t('RA', 1116 + U.r, 487 - U.up); t(d.ra, 1200 + U.r, 487 - U.up, { align: 'right' }); }
});
