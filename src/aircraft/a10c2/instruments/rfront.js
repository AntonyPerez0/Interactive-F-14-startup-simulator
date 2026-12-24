/* ============================================================
   A-10C II · INSTRUMENTS · RIGHT FRONT: ELECTRICAL AND COUNTERMEASURES
   The caution panel and the CMSP are worked from here. The dials beside them, the
   engine gauges, the fuel gauge and the oxygen pressure, are read in other pictures
   and only have to agree with those.

   Every dial leans a different way here. `E` is what makes a round one into the oval in
   the photo: a needle is turned on the round dial and seen through E, so it gets shorter
   and leans as the printed marks do. `p` is where it turns and `home` where it pointed
   in the photo. The scales are the marks themselves, one by one, as seen from p.
   ============================================================ */
import { art } from './rfront.art.js';
import { angleOf } from '../../kit/dials.js';
import { cautionPanel, cmsp } from './glass.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const DIAL = {
  ittR: { p: [155.5, 188.3], E: [0.83, -0.22, 0.26, 0.74], home: -54.9, scale: [[0, 97.0], [100, 124.5], [200, 151.9], [300, 179.3], [400, 204.9], [500, 230.4], [600, 255.6], [700, 280.4], [800, 305.8], [900, 330.8], [1000, 355.2], [1100, 390.1]] },
  ittL: { p: [-41.3, 247.6], E: [0.73, -0.21, 0.21, 0.66], scale: [[0, 98.0], [100, 124.2], [200, 150.2], [300, 176.7], [400, 202.2], [500, 228.4], [600, 254.4], [700, 279.8], [800, 305.2], [900, 330.2], [1000, 354.7], [1100, 390.5]] },
  fanR: { p: [521.5, 77.5], E: [0.73, -0.2, 0.2, 0.71], home: -143.9, scale: [[0, 44.8], [15, 71.5], [20, 78.8], [25, 86.5], [50, 127.9], [75, 170.6], [80, 209.4], [85, 245.9], [90, 283.6], [95, 324.2], [100, 364.1]] },
  fanL: { p: [345.5, 132.0], E: [0.77, -0.21, 0.22, 0.73], home: -140.6, scale: [[0, 42.7], [15, 69.9], [20, 77.3], [25, 85.2], [50, 127.0], [75, 170.0], [80, 209.8], [85, 247.2], [90, 284.7], [95, 323.5], [100, 361.9]] },
  coreR: { p: [212, 357], E: [0.8, -0.24, 0.24, 0.7], home: -107.9, scale: [[0, -0.3], [10, 25.5], [20, 51.0], [30, 76.2], [40, 102.4], [50, 130.9], [60, 160.9], [70, 190.6], [80, 219.0], [90, 246.0], [100, 271.9]] },
  coreN: { p: [212, 357], E: [0.8, -0.24, 0.24, 0.7], home: 160.5 },
  coreL: { p: [20.3, 418.5], E: [0.84, -0.25, 0.27, 0.72], scale: [[0, 0.0], [10, 26.5], [20, 52.5], [30, 77.7], [40, 103.2], [50, 130.3], [60, 158.9], [70, 188.1], [80, 216.8], [90, 244.7], [100, 271.2]] },
  ffR: { p: [557.5, 243.0], E: [0.71, -0.21, 0.19, 0.68], home: -35.0, scale: [[0, 150.0], [500, 183.4], [1000, 214.7], [1500, 243.5], [2000, 271.8], [2500, 301.5], [3000, 332.5], [3500, 362.5], [4000, 390.6], [4500, 417.8], [5000, 445.0]] },
  ffL: { p: [389.5, 299.0], E: [0.75, -0.23, 0.21, 0.69], home: -35.3, scale: [[0, 148.0], [500, 181.7], [1000, 214.0], [1500, 243.9], [2000, 272.7], [2500, 302.0], [3000, 332.2], [3500, 361.6], [4000, 389.6], [4500, 417.1], [5000, 444.2]] },
  oilR: { p: [268.3, 509.9], E: [0.8, -0.27, 0.23, 0.67], home: 22.9, scale: [[0, 132.7], [10, 165.0], [20, 196.3], [30, 224.5], [40, 250.5], [50, 275.7], [60, 300.5], [70, 325.0], [80, 349.5], [90, 373.8]] },
  oilL: { p: [84.5, 571.0], E: [0.85, -0.27, 0.26, 0.68], home: 24.5, scale: [[0, 133.5], [10, 161.3], [20, 189.4], [30, 216.8], [40, 244.1], [50, 270.5], [60, 297.3], [70, 323.9], [80, 350.8], [90, 377.6]] },
  apuR: { p: [438, 444], E: [0.74, -0.24, 0.2, 0.65], home: 90.2, scale: [[0, 86.8], [10, 109.3], [20, 132.7], [30, 156.1], [40, 177.9], [50, 198.6], [60, 217.3], [70, 235.1], [80, 252.6], [90, 269.7], [100, 287.2], [110, 305.6], [120, 325.1]] },
  apuE: { p: [590, 392], E: [0.71, -0.22, 0.18, 0.64], home: 87.4, scale: [[0, 84.2], [100, 108.9], [200, 137.5], [300, 166.1], [400, 194.1], [500, 219.3], [600, 243.8], [700, 267.9], [800, 292.5], [900, 318.5], [1000, 343.6]] },
  fuelR: { p: [815, 152], E: [91.67, -8.18, -8.18, 96.73], home: 78.0, scale: [[0, 158.2], [500, 144.7], [1000, 131.5], [1500, 116.9], [2000, 103.6], [2500, 89.7], [3000, 76.2], [3500, 61.7], [4000, 48.1], [4500, 35.1], [5000, 21.1], [5500, 8.3], [6000, -4.9]] },
  fuelL: { p: [815, 152], E: [91.67, -8.18, -8.18, 96.73], home: -99.2, scale: [[0, 179.1], [500, 192.5], [1000, 206.5], [1500, 219.2], [2000, 232.6], [2500, 245.1], [3000, 258.6], [3500, 271.7], [4000, 284.4], [4500, 297.1], [5000, 310.3], [5500, 322.6], [6000, 334.7]] },
  oxy: { p: [1729.6, 950.0], E: [50.89, 2.96, 2.96, 41.97], home: 32.2, scale: [[0, -129.9], [10, -120.7], [20, -111.5], [30, -102.5], [40, -93.2], [50, -83.8], [60, -74.2], [70, -65.3], [80, -55.8], [90, -47.0], [100, -37.6], [200, -15.8], [300, 5.1], [400, 26.4], [500, 46.9]] },
  ittRs: { p: [207.6, 170.0], E: [20.15, -0.26, -0.26, 18.35], home: -2.8, scale: [[0, -12.1], [1, 22.9], [2, 59.9], [3, 89.6], [4, 122.6], [5, 158.5], [6, 194.4], [7, 233.3], [8, 270.8], [9, 311.5], [10, 347.9]] },
  ittLs: { p: [11.6, 229.0], E: [20.15, -0.26, -0.26, 18.35], home: -5.4, scale: [[0, -13.5], [1, 21.5], [2, 59.3], [3, 89.6], [4, 123.4], [5, 159.8], [6, 195.8], [7, 234.3], [8, 270.8], [9, 310.6], [10, 346.5]] },
  coreRs: { p: [170.5, 337.0], E: [20.92, -0.47, -0.47, 18.64], home: 112.3, scale: [[0, -16.6], [1, 15.4], [2, 47.3], [3, 83.7], [4, 123.1], [5, 161.3], [6, 200.7], [7, 239.1], [8, 274.5], [9, 310.1], [10, 343.4]] },
};
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
/* The needle `name`, photographed on the dial `from`, on the dial `on` */
function hand(c, A, name, from, on, value, alpha = 1, long = 1) {
  const f = DIAL[from], g = DIAL[on];
  c.save();
  c.translate(...g.p); c.transform(...g.E, 0, 0); c.rotate((angleOf(g.scale, value) - f.home) * RAD); c.transform(...inv(f.E), 0, 0); c.scale(long, long); c.translate(-f.p[0], -f.p[1]);
  A.put(name, { alpha });
  c.restore();
}
const deco = (id, name, [x, y, w, h], data, draw, read, smooth = { v: 5 }) => ({ id: id + '_rfront', view: 'rfront', kind: 'inst', name, deco: true, art, x, y, w, h, data, smooth, draw, read });
/* The needle goes behind the setting knob in front of the glass, which is laid down again over it */
const dial = (id, name, box, value, unit, paint, cut = id) => deco(id, name, box, S => ({ v: r2(value(S)) }),
  (c, d, A) => { A.face(cut); paint(c, d.v, A); A.put(cut + 'K'); }, S => value(S).toFixed(0) + unit);

const engine = [['L', 'LEFT'], ['R', 'RIGHT']].flatMap(([k, side]) => {
  const L = k === 'L', pick = (a, b) => L ? a : b;
  return [
    dial('itt' + k, side + ' ITT', pick([0, 160, 56, 160], [66, 100, 182, 178]), S => own.itt(S, k), ' \u00b0C', (c, v, A) => {
      hand(c, A, pick('ittLS', 'ittS'), pick('ittLs', 'ittRs'), pick('ittLs', 'ittRs'), v % 100 / 10);
      hand(c, A, 'ittN', 'ittR', 'itt' + k, v);
    }),
    dial('fan' + k, side + ' FAN SPEED', pick([256, 44, 184, 178], [438, 0, 178, 164]), S => own.fan(S, k), ' %', (c, v, A) => hand(c, A, 'fanN', 'fanR', 'fan' + k, v)),
    dial('core' + k, side + ' CORE SPEED', pick([0, 330, 124, 178], [122, 272, 182, 176]), S => own.core(S, k), ' %', (c, v, A) => {
      if (!L) hand(c, A, 'coreS', 'coreRs', 'coreRs', v % 10);                                                    // the left one is out of the picture
      /* the needle is dark in the shade at the upper left, where it was photographed, and light everywhere else */
      const off = Math.abs(angleOf(DIAL['core' + k].scale, v) - 262), lit = Math.max(0, Math.min(1, (off - 22) / 30));
      hand(c, A, 'coreD', 'coreR', 'core' + k, v); if (lit) hand(c, A, 'coreN', 'coreN', 'core' + k, v, lit);
    }),
    dial('ff' + k, side + ' FUEL FLOW', pick([302, 212, 178, 172], [476, 160, 172, 166]), S => own.flow(S, k), ' lb/h', (c, v, A) => hand(c, A, 'ffN', 'ffL', 'ff' + k, v)),
    dial('oil' + k, side + ' OIL PRESSURE', pick([0, 484, 182, 166], [180, 430, 174, 160]), S => own.oil(S, k), ' psi', (c, v, A) => hand(c, A, pick('oilN', 'oilRN'), 'oil' + k, 'oil' + k, v)),
  ];
});
const apu = [
  dial('apuRpm', 'APU SPEED', [354, 372, 164, 156], own.apuRpm, ' %', (c, v, A) => hand(c, A, 'apuN', 'apuR', 'apuR', v), 'apuR'),
  dial('apuEgt', 'APU EXHAUST TEMPERATURE', [518, 318, 158, 152], own.apuEgt, ' \u00b0C', (c, v, A) => hand(c, A, 'egtN', 'apuE', 'apuE', v), 'apuE'),
];

/* The two needles reach from the hub to the rim and pass under the counter. Its last two figures never move */
const fuel = deco('fuel', 'FUEL QUANTITY', [700, 32, 228, 242], S => ({ v: r1(own.fuelSide(S)), t: r1(own.fuelTotal(S)) }), (c, d, A) => {
  A.face('fuel'); A.face('fuelFan');
  for (const n of ['armL', 'armR', 'fuelL', 'fuelR']) { const on = 'fuel' + n.at(-1); hand(c, A, n, on, on, d.v, 1, on === 'fuelR' ? 1.08 : 1); }           // the right one reaches as far as in this photo
  A.put('hub');
  c.save(); c.transform(14.75 / 14.5, -4.6 / 14.5, 2.9 / 19, 18.3 / 19, 766.7, 110);
  c.fillStyle = 'rgb(21,22,22)'; c.fillRect(0, -.8, 72.5, 20.4);
  const h = d.t / 100, roll = (at, under) => { const n = Math.floor(at / 10), u = under - 9; return n + Math.max(0, u); };
  const k = roll(h, h % 10), tk = roll(k, k % 10);
  [tk, k, h, 0, 0].forEach((at, i) => A.drum('digits', at, [i * 14.5, 0, 14.5, 19]));
  c.fillStyle = 'rgba(8,9,9,.75)'; for (let i = 1; i < 5; i++) c.fillRect(i * 14.5 - .6, -.8, 1.2, 20.4);
  c.restore();
}, S => Math.round(own.fuelSide(S) / 50) * 50 + ' lb a side, ' + own.fuelTotal(S) + ' lb in all', { v: 5, t: 5 });

const oxygen = [
  deco('oxyPress', 'OXYGEN PRESSURE', [1672, 890, 116, 106], S => ({ v: own.oxyPsi(S) }), (c, d, A) => { A.face('oxy'); hand(c, A, 'oxyN', 'oxy', 'oxy', d.v); }, S => own.oxyPsi(S) + ' psi'),
  deco('flow', 'OXYGEN FLOW BLINKER', [1542, 1028, 62, 52], S => ({ v: own.breath(S) }), (c, d, A) => { if (d.v) A.put('white'); }, S => own.breath(S) ? 'white' : 'black', undefined),
];

/* Two switches that are worked in other pictures and must not contradict them here: the green
   SUPPLY lever, and the knob of the right MFCD, photographed at DAY */
const others = [
  deco('supply', 'OXYGEN SUPPLY LEVER', [1792, 924, 98, 102], S => ({ v: S.sw.oxySupply === 'off' ? 0 : 1 }), (c, d, A) => { if (!d.v) A.put('supply'); }, S => S.sw.oxySupply, undefined),
  deco('mfcdK', 'RIGHT MFCD KNOB', [212, 22, 58, 62], S => ({ v: { off: 74, night: 37 }[S.sw.mfcdR] || 0 }), (c, d, A) => { if (d.v) { A.face('mfcdK'); A.put('stripe', { rot: d.v }); } }, S => S.sw.mfcdR, undefined),
];
/* The caution panel runs on behind the ejection handle. What can be seen of a caption beside it is lit, the rest is not */
const HANDLE = [[874, 900], [889.7, 912], [901.8, 927.5], [916.8, 947], [931.8, 968], [946.8, 991], [961.8, 1016], [976.8, 1040], [990.8, 1063], [1002, 1080]];
const lamps = cautionPanel({ id: 'cautions', view: 'rfront', name: 'CAUTION PANEL', hidden: [] });
const cautions = { ...lamps, draw(c, d, A) {
  c.beginPath(); [...HANDLE, [1920, 1080], [1920, 600], [780, 600], [780, 897]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  c.save(); c.clip(); lamps.draw(c, d, A); c.restore();
} };

/* The CMSP, from glass.js. In this photo the figures of the upper line are wider and taller than the words under them, so
   each is moved to where it stands there. WORDS: the top of a line, how high its dots are and how wide, and where each of
   the four begins, all in dots of the sheet of 117 by 25 that glass.js writes on: `was` is where it writes the line itself. */
const WORDS = [{ was: 5.2, top: 5.25, high: 1.12, wide: 1.24, at: [2.15, 32.6, 63.4, 93.4] }, { was: 15, top: 15.7, high: .93, wide: 1.04, at: [2, 31.9, 60.9, 89.9] }];
const SHEET = [223.4 / 117, -91.5 / 117, 29.6 / 25, 49.8 / 25, 678, 596.7];
const ink = cmsp({ id: 'cmspG', view: 'rfront', name: 'CMSP DISPLAY', glass: 'rgba(0,0,0,0)' });
const display = { ...ink, art, draw(c, d, A) {
  A.face('cmsp');
  if (d.l) WORDS.forEach((W, row) => W.at.forEach((at, i) => {
    const s = d.l[row][i]; if (!s) return;
    const wide = s.length > 3 && !row ? 1.08 : W.wide, was = 1.7 + i * 30, one = { l: d.l.map((t, k) => t.map((v, n) => k === row && n === i ? v : '')) };
    /* a faint one on either side first: the edges of these letters are soft */
    for (const [by, alpha] of [[-.2, .3], [.2, .3], [0, .95]]) {
      c.save(); c.transform(...SHEET); c.globalAlpha = alpha; c.translate(at + by - (s.length === 1 && !row ? 7.6 : 0), W.top + by / 2); c.scale(wide, W.high); c.translate(-was, -W.was); c.transform(...inv(SHEET), 0, 0); c.translate(-SHEET[4], -SHEET[5]);
      ink.draw(c, one, A); c.restore();
    }
  }));
} };

export const gauges = [
  ...engine, ...apu, fuel, ...oxygen, ...others,
  cautions,
  display,
];
