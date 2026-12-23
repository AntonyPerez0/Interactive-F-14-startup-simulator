/* ============================================================
   F-4E · INSTRUMENTS · THE PEDESTAL
   Oil, hydraulic and pneumatic pressure and the accelerometer, and what the
   top of the picture shows of the main panel: the nozzle dials, the bottom of
   the temperature dials, and the lower edge of the HSI.

   The panel is seen from above and from the right, so its dials are ovals: `E` is
   what makes a round one, a unit across, into the one in the photo. A needle is
   turned on the round dial and seen through E, so it gets shorter and leans the way
   the printed marks do. `marks` are the outer ends of those marks, in photo pixels,
   measured one by one; `c` is where the needle turns.
   ============================================================ */
import { art } from './pedestal.art.js';
import * as own from '../systems.js';

const DEG = 180 / Math.PI;
const r1 = v => Math.round(v * 10) / 10;
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
/* a point of the photo on the round dial: [degrees clockwise from the top, how far out] */
const flat = (g, [x, y]) => {
  const [a, b, c, d] = g.Ei || (g.Ei = inv(g.E)), u = x - g.c[0], v = y - g.c[1], p = a * u + b * v, q = c * u + d * v;
  return [Math.atan2(p, -q) * DEG, Math.hypot(p, q)];
};
/* value → [angle, how far out the marks are there], from the marks */
const scaleOf = g => {
  let last = null;
  return g.marks.map(([v, x, y]) => {
    let [a, r] = flat(g, [x, y]);
    if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180;
    last = a;
    return [v, a, r];
  });
};
const between = (s, v, k) => {
  if (v <= s[0][0]) return s[0][k];
  for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][k] + (s[i][k] - s[i - 1][k]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
  return s[s.length - 1][k];
};

/* The needles, as photographed: whose dial they were on, and where they pointed there. */
const D = {
  g: { c: [692.6, 448.2], E: [63.67, 12.2, .64, 71.6], marks: [
    [-5, 739.1, 505], [-4.5, 730.8, 513.3], [-4, 719.4, 520], [-3.5, 705.6, 522.2], [-3, 691.3, 521.7], [-2, 663.8, 509.4], [-1.5, 652.7, 499.4],
    [-1, 641.9, 487.2], [-.5, 633.8, 475], [0, 628.6, 460.9], [.5, 625.2, 445], [1, 624.7, 430], [1.5, 627.8, 415.8], [2, 631.9, 401.7],
    [2.5, 641.3, 392.2], [3, 652.2, 384.4], [4, 676.9, 379.4], [6, 721.5, 391], [8, 751, 426.5], [10, 753.5, 476]] },
  oL: { c: [927.2, 422.6], E: [34.65, .21, 3.42, 35.2], marks: [
    [0, 956.5, 444.8], [5, 951.4, 450.3], [15, 933.5, 459.5], [20, 923.8, 458], [25, 915, 455.7], [30, 906.5, 449.5], [40, 896, 437], [50, 893, 417.5], [60, 897.5, 398.5],
    [65, 906.5, 392.2], [70, 916, 388.4], [75, 926.3, 388.4], [80, 935.5, 390.7], [85, 943.5, 395.3], [90, 950.9, 402.2], [95, 956.5, 410.2], [100, 959.8, 419.5]] },
  oR: { c: [1050.4, 447.4], E: [35, -.29, 2.94, 35.47], marks: [
    [0, 1079.7, 469.3], [5, 1074.3, 474.9], [15, 1056.4, 484.2], [20, 1046.5, 483.2], [25, 1037.4, 481.2], [30, 1029, 474.8], [40, 1019, 462], [50, 1016.5, 442.6], [60, 1020, 422.5],
    [70, 1039.3, 413.2], [75, 1048.8, 412.8], [80, 1058.9, 415.1], [85, 1067.2, 419.7], [90, 1074.3, 426.2], [95, 1079.7, 433.7], [100, 1083.9, 443.9]] },
  pc: { c: [929.6, 571.6], E: [48.41, 4.59, 1.61, 49.38], marks: [
    [0, 977.1, 575.8], [.2, 976.2, 584.7], [.4, 973.9, 595.2], [.6, 968.7, 604.9], [.8, 961.2, 613.1], [1, 953.3, 617.6], [1.2, 943, 621.5], [1.4, 932.1, 622.2],
    [1.6, 921.6, 621.1], [1.8, 911.5, 617], [2, 902.1, 611.5], [3, 879.5, 560.4], [3.6, 893.5, 533.4], [3.8, 903, 527.6], [4, 913, 524.3], [4.2, 922.3, 523.8],
    [4.4, 933.3, 525.2], [4.6, 943.9, 529.1], [4.8, 953.9, 535.8], [5, 962.7, 543.1]] },
  ut: { c: [1086.7, 606], E: [51.02, 3.08, 2.4, 50.3], marks: [
    [0, 1136.7, 610.9], [.2, 1136.1, 620.9], [.4, 1133.1, 631.4], [.6, 1127, 640.5], [.8, 1118.4, 648.2], [1, 1109.9, 654.1], [1.2, 1099.5, 657.3], [1.4, 1087.6, 657.9],
    [1.6, 1076.7, 655.9], [1.8, 1066.4, 652.7], [2, 1057, 647], [3, 1034.5, 595.4], [3.6, 1049.7, 566.8], [3.8, 1059.5, 561.4], [4, 1071.1, 558.5], [4.2, 1080.6, 557.3],
    [4.4, 1091.8, 559], [4.6, 1102.9, 563.2], [4.8, 1113.4, 570.6], [5, 1122.2, 577.3]] },
  pn: { c: [1009.5, 839.2], E: [61.51, -.52, 10.74, 55.63], marks: [
    [0, 977.2, 885.8], [1, 970, 880], [2, 965, 874.5], [3, 960.5, 870], [4, 957, 863.5], [5, 953.3, 858.5], [6, 950.5, 851.8], [7, 948.5, 845.5], [8, 947.5, 839.5],
    [10, 946.5, 827], [15, 957, 800.8], [20, 984.8, 785.5], [30, 1051.5, 805.5], [35, 1068.5, 839], [40, 1067, 867], [45, 1049.5, 888.2], [47, 1039, 894], [48, 1033.5, 895.5],
    [49, 1026.5, 897.5], [50, 1019.5, 898.5]] },
  nL: { round: 1, c: [1580, 192], E: [70, 0, 0, 70], marks: [[0, 1652, 147.5], [25, 1621.5, 122.5], [50, 1594, 116.5], [75, 1566, 116], [100, 1527.3, 130.3]] },
  nR: { round: 1, c: [1831, 227.8], E: [71, 0, 0, 71], marks: [[0, 1909, 183], [25, 1877, 157.5], [50, 1848.5, 150.5], [75, 1818.6, 150.3], [100, 1775.8, 164.7]] },
  /* centre and size of these from the marks that are in the picture; the rest of them carry on at the same pace */
  tL: { round: 1, c: [1627, -66], E: [92, 0, 0, 92], scale: [[0, 115.2, 1], [700, 286.7, 1]] },
  tR: { round: 1, c: [1888.3, -33.1], E: [92.3, 0, 0, 92.3], scale: [[0, 114.9, 1], [700, 286.3, 1]] },
};
for (const k in D) if (!D[k].scale) D[k].scale = scaleOf(D[k]);

/* cut-out: the dial it comes from, a point on its middle line, and that dial's marks there */
const HAND = {
  hand: { of: D.g, at: [707.2, 502.2] }, pcN: { of: D.pc, at: [884.5, 551.7] }, pnN: { of: D.pn, at: [1041.5, 811.6] },
  noz: { of: D.nL, at: [1557.6, 126] }, nozW: { of: D.nL, at: [1557.6, 126] },
};
/* Put the cut-out `name` on the dial g at a value. `size`, `reach` and `out`: how wide and
   how long against what it was there, and moved that much further out, in parts of the dial. The far side of a dial
   seen at a slant is smaller: `long` is how much, by where the marks are. */
const near = (s, a) => s.reduce((m, q) => Math.abs(((q[1] - a) % 360 + 540) % 360 - 180) < Math.abs(((m[1] - a) % 360 + 540) % 360 - 180) ? q : m)[2];
function point(c, A, name, g, v, size = 1, out = 0, reach = size) {
  const h = HAND[name], from = h.of, [home] = flat(from, h.at), [a, b, e, d] = g.E, [p, q, r, s] = from.Ei || inv(from.E);
  const long = g.round ? 1 : between(g.scale, v, 2) / near(from.scale, home);
  c.save();
  c.translate(...g.c);
  c.transform(a, e, b, d, 0, 0);
  c.rotate(between(g.scale, v, 1) / DEG);
  c.translate(0, -out);
  c.scale(size, reach * long);
  c.rotate(-home / DEG);
  c.transform(p, r, q, s, 0, 0);
  c.translate(-from.c[0], -from.c[1]);
  A.put(name);
  c.restore();
}

/* { hands:[{ put, value, size, reach, out }], face, over } */
const dial = g => ({ id: g.id, view: 'pedestal', kind: 'inst', name: g.name, deco: g.deco, x: g.x, y: g.y, w: g.w, h: g.h, art,
  data: S => Object.fromEntries(g.hands.map((h, i) => ['v' + i, Math.round(h.value(S) * 1000) / 1000])),
  smooth: Object.fromEntries(g.hands.map((h, i) => ['v' + i, 6])),
  draw(c, d, A) {
    if (g.face) A.face(g.face);
    g.hands.forEach((h, i) => point(c, A, h.put, g.on, d['v' + i], h.size, h.out, h.reach));
    if (g.over) A.put(g.over);
  },
  ...(g.read ? { read: g.read } : {}) });

const psi = (S, v) => own.psi(S, v);
const oil = (k, on, x, y) => dial({ id: 'oil' + k, name: (k === 'L' ? 'LEFT' : 'RIGHT') + ' OIL PRESSURE', face: 'o' + k, over: 'o' + k + 'M', on, x, y, w: 80, h: 84,
  hands: [{ put: 'pcN', value: S => own.oil(S, k), size: 1, reach: .85, out: .22 }], read: S => own.oil(S, k).toFixed(0) + ' psi' });

/* ---------------- the lower edge of the HSI ----------------
   The marks go round under the wire, which is on the glass. `s` is how many degrees a mark is
   past the wire: where its outer end is, and which way it stands, from the ten marks in the photo. */
const edge = s => [902.07 - 2.18 * s + .0031 * s * s + .000136 * s ** 3, 22.23 - .344 * s - .0212 * s * s - .0000308 * s ** 3];
const lean = s => 3.8 + .926 * s;                                          // clockwise from upright
const LONG = -3, SHORT = -8;                                               // where the two cut-outs were
const WORDS = { 0: ['nN', 307.9], 30: ['n3', 342.5], 60: ['n6', 17.7], 90: ['nE', 46.5], 120: ['n12', 75.7], 150: ['n15', 105], 180: ['nS', 130.4], 210: ['n21', 160],
  240: ['n24', 193], 270: ['nW', 222.8], 300: ['n30', 252.8], 330: ['n33', 283.3] };
const card = { id: 'hsi_pedestal', view: 'pedestal', kind: 'inst', name: 'HSI', deco: true, x: 800, y: 0, w: 190, h: 92, art,
  data: S => ({ hdg: S.power ? Math.round(((S.air.hdg % 360) + 360) % 360 * 4) / 4 : 0, far: own.hsiMode(S) === 'NAV' ? 1 : 0 }),
  draw(c, d, A) {
    A.face('card');
    const low = d.hdg + 180;
    c.save();
    c.beginPath(); c.rect(840, 0, 150, 27); c.clip();
    c.globalCompositeOperation = 'lighten';
    for (let v = Math.ceil((low - 32) / 5) * 5; v <= low + 27; v += 5) {
      const s = v - low, [x, y] = edge(s), a = lean(s), n = ((v % 360) + 360) % 360, long = n % 10 === 0;
      const [x0, y0] = edge(long ? LONG : SHORT);
      A.put(long ? 'long' : 'short', { dx: x - x0, dy: y - y0, rot: a - lean(long ? LONG : SHORT) });
      if (!WORDS[n]) continue;
      const [w, was] = WORDS[n], t = art.sprites[w];
      if (t) A.put(w, { dx: x + Math.sin(a / DEG) * 18.5 - t[6], dy: y - Math.cos(a / DEG) * 18.5 - t[7], rot: a + 180 - was, sx: .95, sy: .95 });
    }
    c.restore();
    A.put('wire');
    if (!d.far) A.face('miles0');
  } };

export const gauges = [
  oil('L', D.oL, 887, 381), oil('R', D.oR, 1010, 405),
  dial({ id: 'hydPc', name: 'PC-1 AND PC-2 HYDRAULIC PRESSURE', face: 'pc', over: 'pcM', on: D.pc, x: 872, y: 516, w: 112, h: 112,
    hands: [{ put: 'pcN', value: S => psi(S, S.hyd.pc2) / 1000 }, { put: 'pcN', value: S => psi(S, S.hyd.pc1) / 1000 }],
    read: S => psi(S, S.hyd.pc1).toFixed(0) + ' / ' + psi(S, S.hyd.pc2).toFixed(0) + ' psi' }),
  dial({ id: 'hydUtil', name: 'UTILITY HYDRAULIC PRESSURE', face: 'ut', over: 'utM', on: D.ut, x: 1027, y: 549, w: 116, h: 114,
    hands: [{ put: 'pcN', value: S => psi(S, S.util) / 1000 }], read: S => psi(S, S.util).toFixed(0) + ' psi' }),
  dial({ id: 'pneu', name: 'PNEUMATIC PRESSURE', face: 'pn', over: 'pnM', on: D.pn, x: 940, y: 778, w: 136, h: 126,
    hands: [{ put: 'pnN', value: S => psi(S, S.pneu) / 100 }], read: S => psi(S, S.pneu).toFixed(0) + ' psi' }),
  /* Three needles: this one, and two that it pushes ahead of it, for the most and the least. Whichever way it
     goes one of them is under it, and the other is still at 1. */
  dial({ id: 'gMeter', name: 'ACCELEROMETER', face: 'g', over: 'gM', on: D.g, x: 612, y: 374, w: 144, h: 152,
    hands: [{ put: 'hand', value: () => 1 }, { put: 'hand', value: S => S.air.g }], read: S => S.air.g.toFixed(1) + ' g' }),
  ...['L', 'R'].flatMap(k => [
    dial({ id: 'noz' + k + '_pedestal', name: 'NOZZLE', deco: true, face: 'nz' + k, on: D['n' + k], x: k === 'L' ? 1494 : 1744, y: k === 'L' ? 62 : 96, w: k === 'L' ? 190 : 172, h: 182,
      hands: [{ put: 'noz', value: S => own.nozzle(S, k) }] }),
    dial({ id: 'egt' + k + '_pedestal', name: 'EXHAUST TEMPERATURE', deco: true, on: D['t' + k], x: k === 'L' ? 1540 : 1800, y: 0, w: k === 'L' ? 170 : 120, h: k === 'L' ? 28 : 62,
      hands: [{ put: 'nozW', value: S => own.egt(S, k), size: .885 }] }),
  ]),
  card,
];
