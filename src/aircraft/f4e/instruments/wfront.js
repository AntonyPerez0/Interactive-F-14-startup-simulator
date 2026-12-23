/* ============================================================
   F-4E · INSTRUMENTS · THE BACK SEAT'S FRONT PANEL
   The flight instruments, the two engine speeds, the speed counters and the
   warning lights, and above them what the radio, the radar warning and the KY-28 show.

   The photo was taken at 1500 ft and 330 kt. Every scale was measured off its printed
   marks. A dial is not quite a circle in the picture, so each has a `flat`: where a step
   to the right and a step down on the dial go in the photo. Angles are what is seen,
   clockwise from the top of the picture. The sun falls across some dials: `sun` says how
   bright a white mark is at a place.
   ============================================================ */
import { art } from './wfront.art.js';
import { angleOf } from '../../kit/dials.js';
import { rwrScope } from './glass.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180, view = 'wfront';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgb = (v, a = 1) => `rgba(${v.join()},${a})`;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const inside = (c, f, g) => { c.save(); c.beginPath(); f(); c.clip(); g(); c.restore(); };
const inst = (id, name, x, y, w, h, rest) => ({ id, view, kind: 'inst', name, x, y, w, h, art, ...rest });
/* a printed line, with the soft edge it has in the photo */
function mark(c, x0, y0, x1, y1, w, ink) {
  c.strokeStyle = ink; c.lineCap = 'butt';
  for (const [k, a] of [[w + 1.1, .3], [w, .45], [Math.max(.5, w - .8), .75]]) { c.globalAlpha = a; c.lineWidth = k; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  c.globalAlpha = 1;
}
/* 0 in the shade to 1 in the sun, either side of the line from p to q: the sun is on its right as you go */
const shade = ([x0, y0], [x1, y1], soft) => { const l = Math.hypot(x1 - x0, y1 - y0); return (x, y) => 1 / (1 + Math.exp(-((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / l / soft)); };

/* ---------------- a dial that leans ---------------- */
const CIRCLE = [1, 0, 0, 1];
const face = (at, flat = CIRCLE) => {
  const [a, b, c, d] = flat, det = a * d - b * c, back = [d / det, -b / det, -c / det, a / det];
  const on = deg => { const x = Math.sin(deg * RAD), y = -Math.cos(deg * RAD); return Math.atan2(back[0] * x + back[2] * y, -(back[1] * x + back[3] * y)); };     // seen → on the dial
  return {
    /* a place on it: the angle that is seen, and how far out on a dial that were round */
    pt: (deg, r) => { const t = on(deg), x = Math.sin(t) * r, y = -Math.cos(t) * r; return [at[0] + a * x + c * y, at[1] + b * x + d * y]; },
    /* what was photographed at `home` drawn at `deg` */
    turn(k, home, deg, draw) { k.save(); k.translate(...at); k.transform(a, b, c, d, 0, 0); k.rotate(on(deg) - on(home)); k.transform(...back, 0, 0); k.translate(-at[0], -at[1]); draw(); k.restore(); },
  };
};

/* ---------------- figures ----------------
   g is 14 high, b 21; `ink` is how white, 0 to 1 */
const fig = (A, set, ch, x, y, h, ink, wide = 1, rot = 0) => { const k = h / (set === 'g' ? 14 : 21); A.put(set + (ch === '.' ? 'p' : ch), { dx: x - 100, dy: y - 100, sx: k * wide, sy: k, rot, alpha: ink }); };
/* the figures of a counter wheel about (x, y): v rolls, `lean` is how far x goes for one figure down */
function wheel(A, set, v, x, y, pitch, h, ink, wide, lean = 0) {
  const n = Math.floor(v), f = v - n;
  for (let k = -1; k <= 2; k++) fig(A, set, String(((n + k) % 10 + 10) % 10), x + (k - f) * lean, y + (k - f) * pitch, h, ink, wide);
}
/* a higher wheel goes round with the last step of the one below it: h counts in steps of `last` */
const carry = (v, p, last) => { const low = v % p; return Math.floor(v / p) + clamp((low - p + last) / last, 0, 1); };

/* ---------------- vertical velocity ---------------- */
const vvi = face([384, 945], [.907, .056, .056, 1.079]);
const aVvi = [[-6000, 91.2], [-5000, 114.3], [-4000, 129.4], [-3000, 148.5], [-2000, 167.8], [-1500, 185.8], [-1000, 202.8], [-900, 208], [-800, 212.9], [-700, 218.6], [-600, 224.7], [-500, 230.1], [-400, 237.4], [-300, 245.5], [-200, 253.8], [-100, 262.1], [0, 270.6],
  [100, 278.7], [200, 286.5], [300, 294.1], [400, 301.7], [500, 310.1], [600, 317.7], [700, 326], [800, 333.4], [900, 340.8], [1000, 347.9], [1500, 365.1], [2000, 382.2], [3000, 399.4], [4000, 415], [5000, 429.1], [6000, 451.2]];

/* ---------------- altimeter ---------------- */
const altDial = face([557, 916], [.918, .014, -.066, 1]);
const altSun = shade([590, 830], [548, 1000], 9);
const drum = (c, x, y, w, h, shades) => { const g = c.createLinearGradient(0, y, 0, y + h); shades.forEach((s, i) => g.addColorStop(i / (shades.length - 1), rgb(s))); c.fillStyle = g; c.fillRect(x, y, w, h); };
/* STBY in the window over the counters */
const LETTERS = { S: [[.55, .12, .3, 0, .06, .1, .06, .36, .52, .6, .52, .9, .28, 1, .02, .88]], T: [[0, 0, .6, 0], [.3, 0, .3, 1]], B: [[.05, 0, .05, 1, .4, 1, .55, .76, .4, .5, .05, .5], [.05, 0, .38, 0, .5, .24, .38, .5]], Y: [[0, 0, .3, .5, .6, 0], [.3, .5, .3, 1]],
  3: [[.04, 0, .56, 0, .28, .38, .54, .5, .58, .72, .46, .96, .24, 1, .02, .86]], 6: [[.44, 0, .08, .55, .04, .75, .16, .96, .38, 1, .56, .84, .56, .6, .4, .44, .2, .46, .08, .58]],
  O: [[.3, 0, .55, .18, .55, .82, .3, 1, .05, .82, .05, .18, .3, 0]], F: [[.08, 1, .08, 0, .56, 0], [.08, .46, .46, .46]], C: [[.56, .16, .3, 0, .05, .2, .05, .8, .3, 1, .56, .84]], L: [[.05, 0, .05, 1, .55, 1]], I: [[.3, 0, .3, 1]], M: [[0, 1, 0, 0, .32, .6, .64, 0, .64, 1]],
  P: [[.05, 1, .05, 0, .42, 0, .56, .26, .42, .52, .05, .52]], K: [[.05, 0, .05, 1], [.55, 0, .05, .6], [.24, .4, .58, 1]], H: [[.05, 0, .05, 1], [.55, 0, .55, 1], [.05, .48, .55, .48]],
  D: [[.05, 0, .05, 1, .35, 1, .55, .75, .55, .25, .35, 0, .05, 0]], V: [[0, 0, .3, 1, .6, 0]], W: [[0, 0, .15, 1, .32, .4, .49, 1, .64, 0]], E: [[.55, 0, .05, 0, .05, 1, .55, 1], [.05, .5, .45, .5]], A: [[0, 1, .3, 0, .6, 1], [.1, .68, .5, .68]], R: [[.05, 1, .05, 0, .4, 0, .55, .25, .4, .5, .05, .5], [.3, .5, .58, 1]], U: [[.05, 0, .05, .8, .3, 1, .55, .8, .55, 0]], N: [[.05, 1, .05, 0, .55, 1, .55, 0]] };
function letters(c, s, x, y, h, step, w, ink) {
  c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = 'round';
  [...s].forEach((ch, i) => { const x0 = x + (i - (s.length - 1) / 2) * step - .3 * h; for (const p of LETTERS[ch] || []) { c.beginPath(); for (let k = 0; k < p.length; k += 2) c[k ? 'lineTo' : 'moveTo'](x0 + p[k] * h, y + (p[k + 1] - .5) * h); c.stroke(); } });
}
const stbyFlag = S => !S.rear || S.wStbyAlt;
const altimeter = inst('wAlt', 'ALTIMETER, REAR', 462, 818, 186, 196, {
  data: S => ({ h: r1(S.air.alt / 100), f: stbyFlag(S) ? 1 : 0 }), smooth: { h: 6 },
  draw(c, d, A) {
    A.face('alt');
    if (d.f) {
      c.fillStyle = 'rgb(146,30,30)'; c.beginPath(); c.roundRect(510.4, 876.4, 27.2, 11.4, .6); c.fill();
      c.fillStyle = 'rgba(30,6,6,.45)'; c.fillRect(510.4, 876.4, 27.2, 1.4); c.fillRect(510.4, 876.4, 1.2, 11.4);
      letters(c, 'STBY', 524.4, 882.6, 6.4, 5.7, 1.25, 'rgb(212,176,166)');
    }
    /* ten thousands and thousands, then the tall wheel of the hundreds */
    const cell = [[24, 23, 20], [62, 59, 53], [56, 54, 48], [26, 25, 22]], h = Math.max(0, d.h);
    for (const [x, w, v] of [[495.4, 15.4, carry(h, 100, 1)], [513.6, 14.4, carry(h, 10, 1)]]) inside(c, () => c.rect(x, 902.4, w, 25), () => {
      drum(c, x, 902.4, w, 25, cell); wheel(A, 'g', v, x + (w === 15.4 ? 8.2 : 7.3), 914.2, 15.4, 12.6, .96, .84, -.5);
      c.fillStyle = 'rgba(10,9,8,.55)'; c.fillRect(x, 902.4, 1.6, 25);
    });
    inside(c, () => path(c, [[532.8, 892.8], [546.7, 892.8], [543.9, 936.6], [530.3, 936.6]]), () => {
      drum(c, 528, 892, 21, 46, [[5, 5, 5], [15, 15, 14], [13, 13, 12], [4, 4, 4]]); wheel(A, 'b', h, 538.7, 916, 22.4, 20.6, .93, .88, -1.4);
    });
    const a = d.h % 10 * 36, seen = altSeen(a), [tx, ty] = altDial.pt(seen, 60);
    altDial.turn(c, altSeen(179.2), seen, () => {
      c.lineCap = 'round'; for (const [w, y0, y1] of [[7, 912, 925], [4.4, 926, 933], [1.6, 934, 962]]) { c.strokeStyle = 'rgba(10,10,11,.6)'; c.lineWidth = w; c.beginPath(); c.moveTo(557.4 - (y0 - 912) * .055, y0); c.lineTo(557.4 - (y1 - 912) * .055, y1); c.stroke(); }
      A.put('altD'); c.globalAlpha = altSun(tx, ty); A.put('altL'); c.globalAlpha = 1;
    });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' + (stbyFlag(S) ? ', STBY flag' : ''),
});
/* the hundreds are printed even on the dial: this is where that is seen. 180 is where the five is */
const altSeen = a => { const x = Math.sin(a * RAD), y = -Math.cos(a * RAD), u = .918 * x - .066 * y, v = .014 * x + y; return Math.atan2(u, -v) / RAD; };

/* ---------------- airspeed and Mach ----------------
   To 200 kt the needle is read on the rim, beyond that on the small scale, of which a window that goes round
   with the needle shows a piece. The Mach ring turns with height. */
const asi = face([988.5, 922], [1, 0, 0, 1.03]);
const aIas = [[0, 2], [60, 11], [80, 23], [90, 30.2], [100, 38], [110, 45.5], [120, 53.3], [130, 61.9], [140, 70.6], [150, 79.2], [160, 87.8], [170, 96.4], [180, 104.7], [190, 113.2], [200, 121.9], [210, 129.9], [220, 137.5], [230, 144.6], [240, 151.3], [250, 157.7], [260, 163.9],
  [270, 169.9], [280, 175.9], [290, 182], [300, 189.2], [310, 195], [320, 199.8], [330, 204.5], [340, 209.3], [350, 215.1], [360, 219], [370, 223.3], [380, 227.4], [390, 231.5], [400, 235.7], [450, 250.5], [500, 267], [550, 281], [600, 293]];
const aMach = [[.3, 144], [.4, 175.6], [.5, 205.9], [.6, 231.1], [.7, 252.7], [.8, 271.6], [.9, 289.3], [1, 305.5], [1.1, 320.4], [1.2, 335.2], [1.3, 348], [1.4, 360.2], [1.6, 382], [1.8, 401], [2, 418]];
const machAt = h => 400 * (1 + h * 2e-5) / (661.5 * Math.sqrt(1 - 6.876e-6 * Math.min(h, 36089)));      // of 400 kt at that height, as core/flight.js has it
const ringTurn = h => angleOf(aMach, machAt(1500)) - angleOf(aMach, machAt(Math.max(0, h)));
/* the sun gets in at two small places on the left of it */
const spot = (x, y, X, Y, R) => Math.exp(-((x - X) ** 2 + (y - Y) ** 2) / R / R);
const asiInk = (x, y) => mix(mix([100, 110, 112], [172, 158, 128], clamp(1.2 * spot(x, y, 930, 988, 24), 0, 1)), [222, 205, 172], clamp(1.3 * spot(x, y, 958, 958, 23), 0, 1));
const HOOD = [[880, 818], [1090, 818], [1090, 1030], [1060, 1020.5], [1030, 1016.6], [1000, 1015], [960, 1013.6], [930, 1012], [905, 1009.4], [880, 1006]];
const speed = inst('wAsi', 'AIRSPEED AND MACH, REAR', 890, 822, 196, 198, {
  data: S => ({ a: r1(angleOf(aIas, S.air.ias)), m: r1(ringTurn(S.air.alt)) }), smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    c.save(); path(c, HOOD); c.clip();
    A.face('asi');
    const seen = a => a > 133 && a < 357.4, tick = (a, r0, r1, w) => { const p = asi.pt(a, r0), q = asi.pt(a, r1); mark(c, ...p, ...q, w, rgb(asiInk((p[0] + q[0]) / 2, (p[1] + q[1]) / 2))); };
    const say = (s, a, r) => { const [x, y] = asi.pt(a, r), t = a - 270, C = Math.cos(t * RAD), Q = Math.sin(t * RAD), i = asiInk(x, y)[1] / 226;
      for (const [ch, dx, dy] of s) fig(A, 'g', ch, x + C * dx - Q * dy, y + Q * dx + C * dy, 13.6, i, .92, t); };
    for (let k = 20; k <= 100; k++) { const m = k / 50, low = m < 1.001; if (!low && k % 5 && (k * 2) % 5) continue; const a = angleOf(aMach, m) + d.m; if (seen(a)) tick(a, k % 5 ? 84 : 79.5, 89.2, 2); }
    for (let m = 1.05; m < 2; m += .1) { const a = angleOf(aMach, m) + d.m; if (m > 1.1 && seen(a)) tick(a, 84, 89.2, 2); }
    for (const [m, t] of [[.4, '4'], [.5, '5'], [.6, '6'], [.7, '7'], [.8, '8'], [.9, '9']]) { const a = angleOf(aMach, m) + d.m; if (seen(a - 5) && seen(a + 5)) say([[t, 0, 0], ['.', -7, 0]], a, 71); }
    for (const [m, t] of [[1, '0'], [1.2, '2'], [1.4, '4'], [1.6, '6'], [1.8, '8']]) { const a = angleOf(aMach, m) + d.m - 1; if (seen(a - 7) && seen(a + 7)) say([['1', -6.4, 0], ['.', -1.6, 0], [t, 4.6, 0]], a, 68); }
    { const a = 313.7 + d.m; if (seen(a - 4) && seen(a + 4)) { c.fillStyle = 'rgb(124,134,134)'; path(c, [asi.pt(a - 2.9, 89.5), asi.pt(a + 3.1, 89.5), asi.pt(a + .2, 77)]); c.fill(); } }
    /* the piece of the small scale that shows */
    inside(c, () => { c.moveTo(...asi.pt(d.a - 28, 0)); for (let a = d.a - 28; a <= d.a + 35; a += 1) c.lineTo(...asi.pt(a, 58)); }, () => {
      for (let v = 210; v <= 550; v += v < 400 ? 10 : 50) tick(angleOf(aIas, v), v % 50 ? 47.6 : 45, 53.6, v % 50 ? 1.7 : 2.4);
      for (const v of [30, 40, 50]) { const [x, y] = asi.pt(angleOf(aIas, v * 10) + (v === 30 ? -1 : 1), v === 30 ? 38 : 39), i = asiInk(x, y)[1] / 232 * (v === 30 ? .92 : 1); fig(A, 'g', String(v / 10), x - 3.4, y, 9.4, i, .9); fig(A, 'g', '0', x + 3.6, y, 9.4, i, .9); }
    });
    asi.turn(c, 204.5, d.a, () => A.put('asiN'));
    c.restore();
  },
  read: S => S.air.ias.toFixed(0) + ' kt',
});

/* ---------------- attitude ----------------
   The ball is drawn: a sphere of 92 pixels behind an opening of 61 by 70. */
const wing = 'rgb(140,150,160)';
const ballSky = [[84, 98, 116], [86, 100, 119], [72, 86, 109], [60, 74, 98]];
const adiOut = [[718, 1000], [718, 840], [845, 840], [845, 958], [822, 969], [806, 979], [798, 992], [796, 1000]];
const adi = inst('wAdi', 'ATTITUDE INDICATOR, REAR', 684, 828, 170, 176, {
  data: S => own.wAdiOn(S) ? { p: r1(S.air.pitch), b: r1(S.air.bank), f: 0 } : { p: 14, b: 11, f: 1 }, smooth: { p: 5, b: 5, f: 6 },
  draw(c, d) {
    inside(c, () => path(c, adiOut), () => inside(c, () => c.ellipse(780, 919, 62.4, 71, 0, 0, 7), () => {
      const at = deg => Math.sin(clamp(deg, -90, 90) * RAD) * 92;
      c.fillStyle = 'rgb(17,23,36)'; c.fillRect(700, 840, 160, 160);
      c.save(); c.translate(780.6, 920); c.rotate(-d.b * RAD); c.translate(0, at(d.p));
      /* sky, brighter on the left where the window is: the light stays where it is while the ball turns */
      const T = Math.cos(d.b * RAD), U = -Math.sin(d.b * RAD), sky = c.createLinearGradient(-60 * T, -60 * U, 62 * T, 62 * U);
      ballSky.forEach((k, i) => sky.addColorStop(i / 3, rgb(k)));
      c.fillStyle = sky; c.fillRect(-130, -210, 260, 210.5);
      c.fillStyle = 'rgb(70,80,95)'; c.fillRect(-130, -2.2, 260, 1.1); c.fillStyle = 'rgb(92,100,112)'; c.fillRect(-130, -.9, 260, 2.2);
      const dark = 'rgba(38,48,68,.72)', pale = 'rgba(56,65,78,.62)';
      for (let p = 5; p <= 80; p += 5) for (const s of [1, -1]) {
        const y = at(d.p) - at(d.p + s * p), up = s > 0, ink = up ? dark : pale, long = p % 10 === 0, half = long ? 37 - (p / 10) ** 2 * .65 : 8;
        if (!long && p > 45) continue;
        if (p === 15 || p === 30 || p === 60) {
          if (p === 15) { letters(c, up ? 'CLI' : 'DI', -11, y, 4.7, 4.9, 1.05, ink); letters(c, up ? 'MB' : 'VE', 11.6, y, 4.7, 4.9, 1.05, ink); mark(c, -3.4, y, 6, y, .8, ink); continue; }
          if (p < 60) { mark(c, -half, y, -13, y, 1.1, ink); mark(c, 13, y, half, y, 1.1, ink); } mark(c, -3, y, 3, y, .9, ink); letters(c, p === 30 ? '3' : '6', -8, y, 5.8, 6, 1.15, ink); letters(c, 'O', 8, y, 5.8, 6, 1.15, ink); continue;
        }
        mark(c, -half, y, half, y, long ? 1.2 : .9, ink);
      }
      letters(c, 'O', 0, -4.6, 4.4, 5, 1, dark);
      c.restore();
      /* the ball falls away into its frame */
      c.save(); c.translate(780, 919); c.scale(62.4, 71); const edge = c.createRadialGradient(0, 0, .72, 0, 0, 1.01); edge.addColorStop(0, 'rgba(20,28,43,0)'); edge.addColorStop(.7, 'rgba(20,28,43,.16)'); edge.addColorStop(1, 'rgba(24,32,47,.8)'); c.fillStyle = edge; c.fillRect(-1.1, -1.1, 2.2, 2.2); c.restore();
      /* the tab on its upper edge, against the scale of bank */
      c.save(); c.translate(780.6, 920); c.rotate(-d.b * RAD); c.fillStyle = 'rgb(104,113,124)'; path(c, [[-4.6, -70.5], [4.2, -70.5], [5, -57], [-5, -57]]); c.fill(); c.fillStyle = 'rgba(180,188,196,.18)'; c.fillRect(-4.6, -70.5, 4, 13); c.restore();
      /* what the little wings are fixed to */
      c.fillStyle = 'rgba(17,23,36,.94)'; path(c, [[716, 934], [716, 927], [727.4, 926.4], [731.6, 919], [738, 919], [729.8, 932.6]]); c.fill();
    }));
    /* the little wings: they never move */
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    for (const [w, a] of [[2.9, .28], [1.7, .85]]) { c.strokeStyle = wing; c.lineWidth = w; c.globalAlpha = a; c.beginPath(); c.moveTo(728.4, 917.5); c.lineTo(758.6, 918.8); c.moveTo(751.4, 918.4); c.lineTo(760.6, 930.2); c.lineTo(774, 921.6); c.lineTo(787, 931.2); c.lineTo(799.2, 919.2); c.moveTo(790.8, 918.9); c.lineTo(823.6, 919.5); c.stroke(); }
    c.globalAlpha = 1;
    if (d.f > .02) {                                        // the flag swings in from the left
      c.save(); inside(c, () => c.ellipse(771, 921, 88, 92, 0, 0, 7), () => {
        c.translate(-34 * (1 - d.f), 0); c.translate(712.6, 943); c.rotate(-8 * RAD);
        c.fillStyle = 'rgba(4,6,10,.5)'; path(c, [[-18, -6.4], [22, -8], [15, 10], [-18, 10]]); c.fill();
        const g = c.createLinearGradient(-19, 0, 19, 0); g.addColorStop(0, 'rgb(122,130,138)'); g.addColorStop(1, 'rgb(142,150,158)'); c.fillStyle = g; path(c, [[-19, -7.6], [21, -9.4], [14, 8.2], [-19, 8.2]]); c.fill();
        letters(c, 'OFF', -2.6, -.2, 7.6, 7.2, 1.35, 'rgb(34,38,46)');
      }); c.restore();
    }
  },
  read: S => !own.wAdiOn(S) ? 'OFF flag' : Math.abs(S.air.pitch).toFixed(0) + '\u00b0 nose ' + (S.air.pitch < 0 ? 'down' : 'up') + ', ' + Math.abs(S.air.bank).toFixed(0) + '\u00b0 ' + (S.air.bank < 0 ? 'left' : 'right') + ' bank',
});

/* ---------------- bearing, distance, heading ----------------
   Needle 1 is the bearing of the waypoint, 2 the track. The waypoint is made up, but steady. */
const POINT = { brg: 197, nm: 12 };          // as in wky, whose photo has the 12 miles in it
const bd = face([1214.5, 928.5], [1, 0, 0, 1.01]);
const toPoint = S => S.rear && S.sw.wNavMode === 'navcomp' && S.sw.insPwr === 'nav';
const bdhi = inst('bdhi', 'BEARING DISTANCE HEADING INDICATOR (BDHI)', 1124, 838, 182, 182, {
  data: S => { const on = toPoint(S); return { h: r1(S.air.hdg), p: r1(on ? POINT.brg - S.air.hdg : 150.6), n: on ? POINT.nm : 1.7, f: on ? 0 : 1 }; }, smooth: { h: 6, p: 6 },
  draw(c, d, A) {
    A.face('bdhi');
    /* the sun reaches into the corner at the bottom right */
    const lit = (x, y) => clamp((94 - Math.hypot(x - 1285, y - 1010)) / 34, 0, 1);
    inside(c, () => c.ellipse(1214.5, 928.5, 85.8, 86.6, 0, 0, 7), () => {
      const g = c.createRadialGradient(1285, 1010, 0, 1285, 1010, 118);
      [[0, [96, 94, 88]], [.167, [94, 92, 86]], [.33, [80, 78, 73]], [.458, [64, 63, 59]], [.564, [47, 47, 46]], [.66, [33, 34, 35]], [.76, [22, 24, 27]], [.86, [15, 18, 23]]].forEach(([p, k]) => g.addColorStop(p, rgb(k))); g.addColorStop(1, 'rgba(15,18,23,0)');
      c.fillStyle = g; c.fillRect(1120, 838, 190, 182);
      c.strokeStyle = 'rgba(16,16,16,.22)'; c.lineWidth = 1.2; c.beginPath(); c.arc(1214.5, 928.5, 74 - 1.5, 38 * RAD, 82 * RAD); c.stroke();
    });
    for (let v = 0; v < 360; v += 5) {
      const a = v - d.h, big = v % 10 === 0, p = bd.pt(a, big ? 75 : 78.5), q = bd.pt(a, 84.6), k = lit((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      mark(c, ...p, ...q, big ? 1.6 : 1.2, rgb(mix(big ? [98, 104, 108] : [62, 66, 70], big ? [216, 214, 204] : [150, 147, 138], k)));
      if (v % 30) continue;
      const s = String(v / 10), [x, y] = bd.pt(a, 63), C = Math.cos(a * RAD), Q = Math.sin(a * RAD), i = .56 + .4 * lit(x, y);
      [...s].forEach((ch, j) => { const o = (j - (s.length - 1) / 2) * (s[0] === '1' ? 6 : 8.6); fig(A, 'g', ch, x + C * o, y + Q * o, 11.4, i, .94, a); });
    }
    /* miles: two figures and a unit, then tenths on a wheel that lies on its side */
    const n = d.n, tens = [Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, Math.floor(n) % 10];
    if (d.f) {
      const g = c.createLinearGradient(1235.8, 0, 1245.2, 0); g.addColorStop(0, 'rgb(92,98,101)'); g.addColorStop(.35, 'rgb(134,140,142)'); g.addColorStop(1, 'rgb(112,118,120)'); c.fillStyle = g; c.fillRect(1236, 900.4, 9, 41.2);
      c.fillStyle = 'rgba(20,24,28,.35)'; for (const y of [914, 928]) c.fillRect(1236, y, 9, 1);
    } else tens.forEach((v, i) => fig(A, 'g', String(v), 1240.4, 907.2 + i * 14.5, 12.2, .62, .84));
    inside(c, () => path(c, [[1226, 943.6], [1257, 943.6], [1252, 963], [1231, 963]]), () => { const t = n * 10 % 10, k = Math.round(t); for (const j of [-1, 0, 1]) fig(A, 'g', String((k + j + 10) % 10), 1242.2 + (k + j - t) * 10, 952.4 + Math.abs(j) * 1.6, 11, j ? .56 : .66, .86, -12 * j + 6); });
    fig(A, 'g', '.', 1247, 935.6, 11, .6);
    for (const [deg, H, T, home, tail] of [[d.p, 'b1H', 'b1T', 150.6, 330.2], [0, 'b2H', 'b2T', 0, 180]]) {
      const ink = (t, name) => { const [x, y] = bd.pt(t, 55); c.save(); A.put(name); const k = lit(x, y); if (k > .05) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * .26; A.put(name); } c.restore(); };
      bd.turn(c, home, deg, () => ink(deg, H)); bd.turn(c, tail, deg + 180, () => ink(deg + 180, T));
    }
  },
  read: S => !S.rear ? 'no power' : 'heading ' + String(Math.round((S.air.hdg % 360 + 360) % 360)).padStart(3, '0') + (S.sw.wNavMode === 'navcomp' ? ', NAV COMP' : ''),
});

/* ---------------- engine speed ----------------
   The long hand is per cent; the short one on the little dial counts the units. */
const aRpmL = [[0, 354], [10, 380.6], [20, 409], [30, 438.8], [40, 467.3], [50, 494.7], [60, 521.8], [70, 549.6], [80, 578.5], [90, 607], [100, 633.4], [110, 661]];
const aRpmR = [[0, 352.2], [10, 379.4], [20, 409.1], [30, 439.1], [40, 467.4], [50, 494.4], [60, 521.2], [70, 549.3], [80, 578.5], [90, 607.1], [100, 633.3], [110, 661]];
const rpm = (id, name, x, y, k, dx, dy, scale, sun) => inst(id, name, x, y, 140, 142, {
  data: S => ({ n: r1(clamp(S.eng[k].n2, 0, 109)) }), smooth: { n: 5 },
  draw(c, d, A) {
    A.face(k === 'L' ? 'rpmL' : 'rpmR');
    const a = angleOf(scale, d.n), at = [1434 + dx, 990 + dy];
    const mid = [at[0] + Math.sin(a * RAD) * 45, at[1] - Math.cos(a * RAD) * 45];
    const u = d.n % 10 * 36;
    A.put('rU', { dx: dx * .987, dy, rot: u });
    A.put('rD', { dx, dy, rot: a - 272.9 }); A.put('rN', { dx, dy, rot: a - 272.9, alpha: sun(...mid) });
  },
  read: S => S.eng[k].n2.toFixed(0) + ' %',
});

/* ---------------- the two speed counters ---------------- */
const counter = (id, name, x, y, f, X, Y, roll, value, tint) => inst(id, name, x, y, 142, 142, {
  data: S => ({ v: r1(value(S)) }), smooth: { v: 5 },
  draw(c, d, A) {
    A.face(f);
    X.forEach((x0, i) => { const p = 10 ** (3 - i), last = i === 3; inside(c, () => c.rect(x0 - 7, last ? Y - 14 : Y - 10.6, 14, last ? 28 : 21.4), () => wheel(A, 'g', last ? d.v % 10 : carry(d.v, p, 1), x0, Y + (last ? roll : 0), 15.4, 12.8, tint, .84)); });
  },
  read: S => value(S).toFixed(0) + ' kt',
});

/* ---------------- lamps ---------------- */
/* A cap with two lines of print. Lit, the words shine and the cap hardly does: it is laid down again without
   its dark words first. corners: top left, top right, bottom left; cap: its colour at the top and at the bottom. */
function lightUp(c, { at: [[x, y], [rx, ry], [bx, by]], cap, ink, lines, px, y: ys, step }) {
  c.save(); c.transform((rx - x) / 100, (ry - y) / 100, (bx - x) / 40, (by - y) / 40, x, y);
  const g = c.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, rgb(mix(cap[0], ink, .1), 0)); g.addColorStop(.16, rgb(mix(cap[0], ink, .12), .9)); g.addColorStop(.84, rgb(mix(cap[1], ink, .12), .9)); g.addColorStop(1, rgb(mix(cap[1], ink, .1), 0));
  c.fillStyle = g; c.fillRect(1, 0, 98, 40);
  const h = c.createRadialGradient(50, 20, 4, 50, 20, 52); h.addColorStop(0, rgb(ink, .2)); h.addColorStop(1, rgb(ink, 0)); c.fillStyle = h; c.fillRect(0, 0, 100, 40);
  lines.forEach((s, i) => { c.shadowColor = rgb(ink, .85); c.shadowBlur = 6; letters(c, s, 50, ys[i], px, step, 1.55, rgb(ink)); });
  c.restore();
}
const RED = [255, 92, 72], AMBER = [255, 196, 92];
const CAPS = [
  { id: 'wCanopy', says: 'CANOPY UNLOCKED', at: [[1737.4, 928], [1834.6, 929.6], [1740, 967.4]], cap: [[82, 60, 68], [112, 82, 92]], ink: RED, lines: ['CANOPY', 'UNLOCKED'], px: 9.4, y: [13.6, 27], step: 8.7 },
  { id: 'wInsOut', says: 'INERTIAL NAV SYS OUT', at: [[1740.4, 980], [1838, 983], [1743.8, 1019.4]], cap: [[98, 99, 88], [104, 103, 94]], ink: RED, lines: ['INERTIAL', 'NAV SYSOUT'], px: 9.2, y: [13.4, 25.8], step: 8.1 },
  { id: 'wCool', says: 'RADAR CNI COOL OFF', at: [[1744, 1033], [1843, 1036], [1745.8, 1072]], cap: [[84, 88, 94], [92, 94, 98]], ink: AMBER, lines: ['RADAR CNI', 'COOL OFF'], px: 9.4, y: [13.6, 27], step: 8.3 },
];
const MASTER = { at: [[1057, 284.6], [1166, 280], [1058, 330]], cap: [[62, 62, 64], [112, 111, 107]], ink: AMBER, lines: ['MASTER', 'CAUTION'], px: 10.2, y: [13.4, 27.4], step: 8.6 };
const back = f => S => !!(S.rear && f(S));
const lamp = (id, name, x, y, w, h, lit, draw) => inst(id, name, x, y, w, h, { deco: true, data: S => ({ on: lit(S) ? 1 : 0 }), draw: (c, d, A) => draw(c, d.on, A), read: S => lit(S) ? 'lit' : 'out' });

const g = face([1115, 710.7]);
export const gauges = [
  inst('wVvi', 'VERTICAL VELOCITY, REAR', 326, 884, 108, 126, { data: S => ({ a: r1(angleOf(aVvi, S.air.vs)) }), smooth: { a: 5 },
    draw(c, d, A) { A.face('vvi'); vvi.turn(c, 339.8, d.a, () => { A.put('vviT'); A.put('vviN'); }); }, read: S => S.air.vs.toFixed(0).replace(/^-0$/, '0') + ' ft/min' }),
  altimeter, adi, speed, bdhi,
  rpm('wRpmL', 'LEFT RPM, REAR', 1364, 918, 'L', 0, 0, aRpmL, shade([1365, 977], [1475, 1021], 5)),
  rpm('wRpmR', 'RIGHT RPM, REAR', 1518, 922, 'R', 157, 4, aRpmR, shade([1525, 1002], [1660, 1010], 7)),
  counter('gndSpd', 'GROUND SPEED', 1510, 774, 'gs', [1549.7, 1571.8, 1593.2, 1609.6], 846.6, -.6, S => own.gndSpeed(S), .54),
  counter('wTas', 'TRUE AIRSPEED, REAR', 1668, 776, 'tas', [1711.8, 1728.4, 1744.4, 1760.2], 847.6, -.2, S => S.air.tas, .56),
  inst('wCaps', 'REAR WARNING LIGHTS', 1730, 922, 118, 156, { data: S => ({ on: CAPS.map(k => S.caution[k.id] ? 1 : 0).join('') }),
    draw(c, d) { CAPS.forEach((k, i) => { if (d.on[i] === '1') lightUp(c, k); }); },
    read: S => CAPS.filter(k => S.caution[k.id]).map(k => k.says).join(', ') || 'all out' }),

  /* ---------------- only to look right ---------------- */
  rwrScope({ id: 'wRwr_wfront', view, name: 'RADAR WARNING SCOPE', deco: true, face: 'rwr', art }),
  /* the words that are lit in the photo are the ones that are lit with it on */
  inst('wKeys_wfront', 'RADAR WARNING BUTTONS', 824, 424, 272, 122, { deco: true, data: S => { const p = own.rwrPicture(S); return { on: p.on && !(p.test && p.blink) ? 1 : 0, s: p.search || p.test ? 1 : 0, t: p.test || 0 }; },
    draw(c, d, A) {
      if (!d.on) return A.face('keys');
      if (d.s) { A.put('bars', { dx: -52.6, dy: -25 }); c.save(); c.shadowColor = 'rgb(90,200,60)'; c.shadowBlur = 3; letters(c, 'S', 904.6, 438.4, 7, 7, 1.4, 'rgb(168,226,120)'); c.restore(); }
      if (d.t) { c.save(); c.shadowColor = 'rgb(200,40,30)'; c.shadowBlur = 3; letters(c, 'ACTIVITY', 1010.4, 506.4, 6.6, 5, 1.3, 'rgb(236,104,84)'); letters(c, 'POWER', 1010.8, 532.6, 6.6, 6.2, 1.3, 'rgb(236,104,84)'); c.restore(); }
    },
    read: S => { const p = own.rwrPicture(S); return !p.on ? 'dark' : p.test ? 'all flashing' : 'SYSTEM POWER' + (p.search ? ', SEARCH' : '') + ', OPEN'; } }),
  inst('kyLts_wfront', 'KY-28 LIGHTS', 1076, 96, 52, 134, { deco: true, data: S => ({ p: S.caution.kyPlain ? 1 : 0, k: S.caution.kyCipher ? 1 : 0 }),
    draw(c, d, A) { if (!d.p) A.face('ky'); if (d.k) A.put('kyG', { dx: -1.8, dy: 82.4 }); }, read: S => S.caution.kyPlain ? 'P' : S.caution.kyCipher ? 'C' : 'out' }),
  lamp('masterCau_wfront', 'MASTER CAUTION, REAR', 1052, 276, 120, 60, back(S => S.caution.masterCaution), (c, on) => { if (on) lightUp(c, MASTER); }),
  lamp('shoot_wfront', 'SHOOT LIGHT, REAR', 1236, 292, 96, 46, back(S => S.caution.shoot), (c, on) => {
    if (!on) return;
    c.save(); c.shadowColor = 'rgba(190,255,200,.8)'; c.shadowBlur = 9; const s = c.createLinearGradient(0, 303, 0, 325); s.addColorStop(0, 'rgb(196,240,200)'); s.addColorStop(.5, 'rgb(236,255,232)'); s.addColorStop(1, 'rgb(188,232,194)'); c.fillStyle = s; path(c, [[1248.4, 304], [1319, 303.2], [1319.6, 323], [1248.4, 324]]); c.fill(); c.restore();
  }),
  lamp('uhfCh_wfront', 'UHF CHANNEL', 358, 794, 64, 44, back(S => S.sw.wCommFunc !== 'off'), (c, on, A) => { if (!on) A.face('uhf'); }),
  inst('g_wfront', 'ACCELEROMETER', 1056, 652, 118, 118, { deco: true, data: S => ({ g: r1(clamp(S.air.g, -4, 10)) }), smooth: { g: 6 },
    draw(c, d, A) { A.face('g'); const at = v => 247.5 + 22.5 * v; g.turn(c, 79.4, at(Math.max(1, d.g)), () => A.put('gX')); g.turn(c, 172, at(Math.min(1, d.g)), () => A.put('gM')); g.turn(c, 270, at(d.g), () => A.put('gN')); }, read: S => S.air.g.toFixed(1) + ' g' }),
];
