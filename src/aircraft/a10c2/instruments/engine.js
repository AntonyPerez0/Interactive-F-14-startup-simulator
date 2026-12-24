/* ============================================================
   A-10C II · INSTRUMENTS · THE ENGINE GAUGES
   Twelve round dials in three rows, the two hydraulic gauges under the coaming and the
   fuel gauge. Left of them, behind the stick, the lower half of the ADI, the HSI and the
   altimeter; round the edges of the picture displays that glass.js draws.

   tools/photos/a10c2/engine-clean.jpg has every face with its needles lifted off. What they
   hid comes from pictures of the same panel with the needles elsewhere, laid over this one.
   A black lamp post stands in front of the upper right of each dial, and its shadow lies beside it:
   needles are drawn first, then the shadow on them, then the post is cut out of them,
   and only then the face goes in underneath. All angles are clockwise from the top of the
   picture and were measured on the printed marks.
   ============================================================ */
import { art } from './engine.art.js';
import { angleOf } from '../../kit/dials.js';
import { inst, ac, adiOn, itt, core, fan, flow, oil, hyd, apuRpm, apuEgt, fuelSide, fuelTotal, steer, navLit } from '../systems.js';
import { LAMP, mfcd, cmsp, uhfWindow } from './glass.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const path = (c, P, close) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P, 1); c.fill(); };
const line = (c, ink, w, ...P) => { c.strokeStyle = ink; c.lineWidth = w; path(c, P); c.stroke(); };
const put = (A, name, x, y, o) => { const s = art.sprites[name]; if (s) A.put(name, { ...o, dx: x - s[6], dy: y - s[7] }); };       // with its middle at x, y
const gauge = o => ({ view: 'engine', kind: 'inst', art, ...o });
const deco = o => gauge({ deco: true, ...o });

/* The dials are seen a little from above and from one side, so each is an ellipse: `lie` is how much narrower it is one way and
   how far that is turned. `flat` is an angle in the picture on the round dial itself: near enough the same, so it never jumps. */
const LEVEL = [0.91, 0], ASKEW = [0.87, -28];
const flat = (a, [k, t]) => { const b = (a - t) * RAD, f = Math.atan2(Math.sin(b), Math.cos(b) / k) / RAD + t; return a + ((f - a) % 360 + 540) % 360 - 180; };
const tip = (c, [k, t], turn) => { c.rotate(t * RAD); c.scale(1, k); c.rotate((turn - t) * RAD); };
/* a cut-out turned in the plane of the dial about x, y, from the angle it was photographed at to another */
function swing(c, A, name, [x, y], home, to, lie = LEVEL) {
  c.save(); c.translate(x, y); tip(c, lie, flat(to, lie) - flat(home, lie)); c.rotate(lie[1] * RAD); c.scale(1, 1 / lie[0]); c.rotate(-lie[1] * RAD); c.translate(-x, -y); A.put(name); c.restore();
}
/* needles, the shadow on them, whatever stands in front of them, and the face behind it all */
function behind(c, A, id, face, needles) {
  needles();
  c.globalCompositeOperation = 'source-atop'; A.put(id + 'H');
  c.globalCompositeOperation = 'destination-out'; A.put(id + 'P');
  c.globalCompositeOperation = 'destination-over'; A.face(face);
  c.globalCompositeOperation = 'source-over';
}

/* ---------------- the twelve engine dials ---------------- */
const TENTH = [[0, -2], [1, 38], [2, 72.5], [3, 106], [4, 139], [5, 178], [6, 216], [7, 251.5], [8, 285.5], [9, 320], [10, 358]];       // the little dials, once round for ten
const DIALS = {
  ittL: { name: 'LEFT ITT', at: [725.9, 368], home: 301.8, scale: [[0, 95.5], [100, 121], [200, 147], [300, 174.9], [400, 203.6], [500, 231.2], [600, 256.6], [700, 280.5], [800, 303.8], [900, 328.1], [1000, 353.2], [1100, 378.5]],
    value: S => itt(S, 'L'), unit: ' \u00b0C', small: { at: [780.6, 363.5], home: 7.8, of: 10 }, box: [636, 284, 184, 172] },
  ittR: { name: 'RIGHT ITT', at: [916.8, 363.6], home: 301.8, scale: [[0, 96], [100, 122.3], [200, 149.2], [300, 177.5], [400, 205.6], [500, 232], [600, 256.5], [700, 280.1], [800, 303.7], [900, 328.4], [1000, 353.9], [1100, 379]],
    value: S => itt(S, 'R'), unit: ' \u00b0C', small: { at: [970.4, 359.7], home: 7.8, of: 10 }, box: [828, 280, 184, 172] },
  fanL: { name: 'LEFT FAN SPEED', lie: [0.91, -10], at: [1106.6, 360], home: 218.9, scale: [[0, 48.5], [25, 84.9], [50, 124.1], [75, 167.6], [80, 210.5], [85, 248.6], [90, 284.6], [95, 322], [100, 361.5]],
    value: S => fan(S, 'L'), unit: ' %', box: [1017, 275, 184, 172] },
  fanR: { name: 'RIGHT FAN SPEED', lie: [0.91, -15], at: [1295.6, 356], home: 220.7, scale: [[0, 48.5], [25, 85], [50, 125.2], [75, 169.9], [80, 212.1], [85, 248.9], [90, 284.5], [95, 322.6], [100, 362.4]],
    value: S => fan(S, 'R'), unit: ' %', box: [1206, 271, 186, 174] },
  coreL: { name: 'LEFT CORE SPEED', at: [733.6, 541.8], home: 254.2, scale: [[0, -2.5], [10, 25.1], [20, 50.8], [30, 76.6], [40, 101.7], [50, 127.7], [60, 156.7], [70, 188.2], [80, 219.1], [90, 247], [100, 272.2], [110, 298]],
    value: S => core(S, 'L'), unit: ' %', small: { at: [701.6, 508.8], home: 126.2, of: 1 }, box: [646, 462, 180, 164] },
  coreR: { name: 'RIGHT CORE SPEED', at: [919.2, 537.2], home: 253.8, scale: [[0, -1.6], [10, 25.9], [20, 51.2], [30, 76.8], [40, 102.3], [50, 129.2], [60, 159], [70, 190.3], [80, 220.2], [90, 247.2], [100, 271.9], [110, 297.6]],
    value: S => core(S, 'R'), unit: ' %', small: { at: [887.8, 504.6], home: 126.2, of: 1 }, box: [832, 457, 180, 165] },
  ffL: { name: 'LEFT FUEL FLOW', lie: [0.91, -9], at: [1103.9, 533.2], home: 330.5, scale: [[0, 147], [500, 182], [1000, 215.4], [1500, 244.8], [2000, 272], [2500, 299.5], [3000, 328.8], [3500, 359.6], [4000, 389.6], [4500, 417.5], [5000, 445.3]],
    value: S => flow(S, 'L'), unit: ' lb/h', box: [1016, 452, 180, 164] },
  ffR: { name: 'RIGHT FUEL FLOW', lie: [0.91, -14], at: [1287.9, 529.4], home: 332.8, scale: [[0, 148.6], [500, 184.4], [1000, 217], [1500, 245.5], [2000, 272.3], [2500, 299.9], [3000, 329.7], [3500, 360.6], [4000, 390.1], [4500, 417.5], [5000, 444.9]],
    value: S => flow(S, 'R'), unit: ' lb/h', box: [1200, 448, 180, 164] },
  oilL: { name: 'LEFT OIL PRESSURE', at: [740.6, 704.3], home: 28.2, scale: [[0, 129.3], [10, 158], [20, 189.2], [30, 219.7], [40, 246.8], [50, 271.4], [60, 295.4], [70, 320.9], [80, 348.9], [90, 378.1], [100, 407.5]],
    value: S => oil(S, 'L'), unit: ' psi', box: [656, 630, 174, 152] },
  oilR: { name: 'RIGHT OIL PRESSURE', at: [919.7, 700.8], home: 31, scale: [[0, 128.8], [10, 158.2], [20, 189.9], [30, 220.3], [40, 247.4], [50, 272.1], [60, 296.9], [70, 323.4], [80, 351.7], [90, 380.1], [100, 408.5]],
    value: S => oil(S, 'R'), unit: ' psi', box: [836, 626, 178, 153] },
  apuRpm: { id: 'apuRpmG', name: 'APU SPEED', at: [1105.9, 696.6], home: 88.7, scale: [[0, 85.9], [10, 105.3], [20, 126.8], [30, 150.1], [40, 174.4], [50, 197.8], [60, 219.1], [70, 237.8], [80, 254.9], [90, 271.3], [100, 288], [110, 305.6], [120, 324.5]],
    value: apuRpm, unit: ' %', box: [1024, 622, 172, 152] },
  apuEgt: { id: 'apuEgtG', name: 'APU EXHAUST TEMPERATURE', at: [1281.3, 693.2], home: 89.9, scale: [[0, 84.8], [100, 108.8], [200, 136.2], [300, 166.5], [400, 196.5], [500, 223.1], [600, 246.3], [700, 267.9], [800, 290], [900, 313.7], [1000, 339.2]],
    value: apuEgt, unit: ' \u00b0C', box: [1198, 618, 172, 152] },
};
const says = (S, v, unit) => inst(S) ? v.toFixed(0) + unit : 'no power';
const engine = Object.entries(DIALS).map(([k, g]) => gauge({ id: g.id || k, name: g.name, x: g.box[0], y: g.box[1], w: g.box[2], h: g.box[3],
  data: S => ({ v: r1(g.value(S)) }), smooth: { v: 5 },
  draw(c, d, A) {
    behind(c, A, k, k, () => {
      if (g.small) swing(c, A, k + 'S', g.small.at, g.small.home, angleOf(TENTH, (d.v / g.small.of % 10 + 10) % 10), g.lie);
      const to = angleOf(g.scale, d.v);
      if (art.sprites[k + 'B']) swing(c, A, k + 'B', g.at, g.home, to, g.lie);                       // the dark arm and the hub, which hide the print under them
      if (art.sprites[k + 'E']) swing(c, A, k + 'E', g.at, g.home, to, g.lie);                       // a dark edge, where it lies over the small hand
      swing(c, A, k + 'N', g.at, g.home, to, g.lie);
    });
  },
  read: S => says(S, g.value(S), g.unit) }));

/* ---------------- the hydraulic gauges ---------------- their tops are behind the coaming */
const PSI = [[0, 102.8], [500, 152.5], [1000, 202], [1500, 240], [2000, 275.8], [2500, 313], [3000, 350], [3500, 387], [4000, 423.2]];
const hydraulic = [['L', 'LEFT', [1553, 312.2], 21.5, [1510, 274, 86, 82]], ['R', 'RIGHT', [1664, 310.2], 21.7, [1622, 272, 86, 82]]].map(([k, side, at, home, [x, y, w, h]]) => gauge({ id: 'hyd' + k + 'G', name: side + ' HYDRAULIC PRESSURE', x, y, w, h,
  data: S => ({ v: Math.round(hyd(S, k)) }), smooth: { v: 5 },
  draw(c, d, A) { behind(c, A, 'hyd' + k, 'hyd' + k, () => { c.save(); c.translate(...at); c.scale(.94, .94); c.translate(-at[0], -at[1]); swing(c, A, 'hyd' + k + 'N', at, home, angleOf(PSI, d.v), ASKEW); c.restore(); }); },
  read: S => says(S, hyd(S, k), ' psi') }));

/* ---------------- counters ----------------
   a wheel of printed figures: `v` stands in the middle of x, y, and the next one comes up from below, h further on */
const clipped = (c, P, fn) => { c.save(); path(c, P, 1); c.clip(); fn(); c.restore(); };
const wheel = (A, set, v, x, y, h, lean = 0) => { const n = Math.round(v); for (let k = n - 2; k <= n + 2; k++) put(A, set + ((k % 10 + 10) % 10), x + (k - v) * lean, y + (k - v) * h); };
const carry = (v, unit, by) => Math.floor(v / unit) + clamp((v % unit - unit + by) / by, 0, 1);              // it goes round while the one to the right passes from 9 to 0
const curve = (c, x, y, w, h, k) => { const g = c.createLinearGradient(0, y, 0, y + h); [[0, k], [.28, 0], [.72, 0], [1, k]].forEach(([p, a]) => g.addColorStop(p, `rgba(10,10,10,${a})`)); c.fillStyle = g; c.fillRect(x, y, w, h); };

/* ---------------- fuel ----------------
   the tips are white and the rest of each hand is a faint grey glass: it goes over the print */
const LBS_L = [[0, 197.9], [500, 211.1], [1000, 223.5], [1500, 235.6], [2000, 247.5], [2500, 259.1], [3000, 270.8], [3500, 282.8], [4000, 296.1], [4500, 309.7], [5000, 324.1], [5500, 338.5], [6000, 352.8]];
const LBS_R = [[0, 174.3], [500, 158.8], [1000, 143], [1500, 127.9], [2000, 113], [2500, 99.3], [3000, 86.8], [3500, 74.8], [4000, 63.2], [4500, 51.3], [5000, 40.1], [5500, 27.4], [6000, 14.1]];
const HUB = [1590, 516.7];
const fuel = gauge({ id: 'fuelG', name: 'FUEL QUANTITY', x: 1464, y: 394, w: 252, h: 246,
  data: S => ({ v: Math.round(fuelSide(S) / 5) * 5, t: fuelTotal(S) }), smooth: { v: 3, t: 3 },
  draw(c, d, A) {
    A.face('fuel');
    const l = angleOf(LBS_L, d.v), r = angleOf(LBS_R, d.v);
    for (const a of [l, r]) {
      c.save(); c.translate(...HUB); tip(c, ASKEW, flat(a, ASKEW));
      area(c, 'rgba(150,160,158,.125)', [-26, -6], [-6.5, -90], [6.5, -90], [26, -6], [0, 0]); c.restore();
    }
    clipped(c, [[1547.4, 456.4], [1637, 455.6], [1635, 477], [1546.8, 477.8]], () => {
      const t = clamp(d.t, 0, 99999);
      [10000, 1000, 100].forEach((u, i) => wheel(A, 'f', u === 100 ? t / 100 : carry(t, u, 100), 1555.2 + i * 18.3, 467.2 - i * .15, 20));
      put(A, 'f0', 1610, 466.8); put(A, 'f0', 1627.6, 466.6);
      curve(c, 1540, 455.6, 100, 22.4, .55);
    });
    for (const x of [1563.4, 1581.7, 1600, 1618.2]) line(c, 'rgba(10,10,10,.8)', 1, [x + .3, 456.4], [x - .6, 477.4]);
    swing(c, A, 'fuelL', HUB, 338.9, l, ASKEW); swing(c, A, 'fuelR', HUB, 27.5, r, ASKEW);
    A.put('fuelHub');
  },
  read: S => !inst(S) ? 'no power' : Math.round(fuelSide(S) / 50) * 50 + ' lb a side, ' + fuelTotal(S) + ' lb in all' });

/* ---------------- altimeter ---------------- once round in a thousand feet, and a thin black tail behind the hand */
const FEET = [[0, -2.4], [100, 35], [200, 71.4], [300, 106.1], [400, 141.4], [500, 177.6], [600, 215.1], [700, 251.2], [800, 286.6], [900, 321.4], [1000, 357.6]];
const alt = deco({ id: 'alt_engine', name: 'ALTIMETER', x: 606, y: 0, w: 268, h: 246,
  data: S => ({ v: Math.round(Math.max(0, S.air.alt)) }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt');
    const v = d.v;
    clipped(c, [[646.4, 96.2], [668, 95.8], [669.2, 125], [647.6, 125.4]], () => {
      const n = carry(v, 10000, 100), up = (n % 1) * 30;
      if (n < 1) A.put('altHatch', { dy: -up });
      if (n > 0) wheel(A, 'a', n, 658, 110.6, 30);
      curve(c, 645, 95, 26, 31, .45);
    });
    clipped(c, [[672.4, 95.6], [693.4, 95.2], [694.8, 124.6], [673.6, 125]], () => { wheel(A, 'a', carry(v, 1000, 100), 683.8, 110, 30); curve(c, 670, 95, 26, 31, .45); });
    clipped(c, [[697.4, 77], [721.8, 76.6], [724.4, 142], [700, 142.6]], () => { wheel(A, 'a', v / 100, 710.9, 106, 27, .05); curve(c, 695, 76.6, 32, 66, .8); });
    const a = angleOf(FEET, v % 1000), t = (a + 180) * RAD, X = 739.4, Y = 110.6;
    line(c, 'rgba(30,36,39,.85)', 1.5, [X - Math.sin(t) * 31, Y + Math.cos(t) * 31], [X + Math.sin(t) * 118, Y - Math.cos(t) * 118]);
    A.put('altN', { rot: a - 254.8 });
  } });

/* ---------------- the attitude ball ----------------
   A globe behind a round window. The photo was taken from above it and a little to one side: EYE is by how much, in degrees,
   and BALL lays the globe as it is seen from there, with a radius of 1, into the picture. Both were fitted to the photo's own marks,
   ground and sky, which then all come out within half a degree of what is printed on them. RING does the same for the bank scale.
   Lines on the globe are lists of [heading, pitch], the mean of its left and right sides. */
const BALL = [223.5, -4.2, 22.5, 205.9, 314, -9.8], EYE = [14.8, -4.7], RING = [175.5, -3, 18.5, 161, 315.5, 33];
const WHITE = 'rgb(214,217,212)', DARK = 'rgb(50,52,52)', SKY = 'rgb(207,215,211)', LAND = ['rgb(58,59,58)', 'rgb(40,40,40)'];
const ROADS = [[[18, -1.4], [24.3, -6.6], [31, -11], [36, -13.6], [39, -14.9]], [[39, -14.9], [30, -17.1], [21, -18.8], [11.5, -19.8]], [[11.8, -1.4], [14.6, -6], [18.2, -10.8], [21.5, -14.8], [25.2, -18.2], [31.5, -23.2], [39, -27], [46, -29]], [[36.5, -30.4], [32, -33.4], [27.7, -35.5], [21, -37.6], [13.8, -38.6]]];
const adi = deco({ id: 'adi_engine', name: 'ATTITUDE', x: 158, y: 0, w: 328, h: 292,
  data: S => { const on = adiOn(S); return { on: +on, bank: on ? r1(S.air.bank) : 0, pitch: on ? r1(clamp(S.air.pitch, -70, 70)) : 0 }; }, smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    A.face('adi');
    const [sp, cp, sb, cb, se, ce, sl, cl] = [d.pitch, d.bank, ...EYE].flatMap(a => [Math.sin(a * RAD), Math.cos(a * RAD)]);
    /* a point of the globe on the sheet, y down, and how squarely it faces you: pitch, roll, then where you look from */
    const see = (X, Y, Z) => { const y1 = Y * cp - Z * sp, z1 = Y * sp + Z * cp, x2 = X * cb - y1 * sb, y2 = X * sb + y1 * cb, x3 = x2 * cl + z1 * sl, z3 = z1 * cl - x2 * sl; return [x3, -(y2 * ce - z3 * se), y2 * se + z3 * ce]; };
    const at = (h, p) => { const u = h * RAD, q = p * RAD; return see(Math.cos(q) * Math.sin(u), Math.sin(q), Math.cos(q) * Math.cos(u)); };
    const run = (P, ink, w) => { const Q = P.map(([h, p]) => at(h, p)).filter(q => q[2] > .05), n = Q.length - 1; if (n < 1) return; const half = i => [(Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2];
      c.strokeStyle = ink; c.lineWidth = w / 212; c.beginPath(); c.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < n; i++) c.quadraticCurveTo(Q[i][0], Q[i][1], ...half(i)); c.lineTo(Q[n][0], Q[n][1]); c.stroke(); };
    c.save();
    c.beginPath(); c.ellipse(321.5, 29.2, 150.8, 162.5, 121.17 * RAD, 0, 7); c.clip();
    c.save(); c.transform(...BALL);
    c.fillStyle = SKY; c.fillRect(-1.6, -1.6, 3.2, 3.2);
    /* the land: from its edge, which goes in little steps, and on out of the window */
    const [dx, dy] = see(0, -1, 0), long = Math.hypot(dx, dy) || 1, mid = at(0, 0), soil = c.createLinearGradient(mid[0], mid[1], mid[0] + dx / long * .85, mid[1] + dy / long * .85);
    soil.addColorStop(0, LAND[0]); soil.addColorStop(1, LAND[1]); c.fillStyle = soil; c.beginPath();
    const edge = []; for (let i = -9; i < 9; i++) for (const g of [0, 4, 8]) { const p = at(i * 8 + g + 4, i % 2 ? -1.5 : -.1); if (p[2] > .02) edge.push(p); }
    const [a, z] = [edge[0], edge[edge.length - 1]], out = 3 / long, wide = [(z[0] - a[0]) * 1.5, (z[1] - a[1]) * 1.5];
    [[a[0] - wide[0] + dx * out, a[1] - wide[1] + dy * out], [a[0] - wide[0], a[1] - wide[1]], ...edge, [z[0] + wide[0], z[1] + wide[1]], [z[0] + wide[0] + dx * out, z[1] + wide[1] + dy * out]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath(); c.fill();
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    ROADS.forEach((P, i) => [1, -1].forEach(s => run(P.map(([h, p]) => [h * s, p]), WHITE, i === 3 ? 1.1 : 1.7)));
    /* what is printed along the middle leans with the ball: `on` is a sheet that lies on the globe there, a degree to a unit */
    const on = (h, p, fn) => { const [x, y, z] = at(h, p); if (z < .12) return; const e = at(h + .5, p), w = at(h - .5, p), u = at(h, p + .5), v = at(h, p - .5), k = 1 / Math.cos(p * RAD); c.save(); c.transform((e[0] - w[0]) * k, (e[1] - w[1]) * k, v[0] - u[0], v[1] - u[1], x, y); fn(); c.restore(); };
    const dot = (p, ink) => on(0, p, () => { c.fillStyle = ink; c.beginPath(); c.arc(0, 0, .62, 0, 7); c.fill(); });
    const bar = (p, ink) => on(0, p, () => { c.fillStyle = ink; c.fillRect(-4.3, -.58, 8.6, 1.16); });
    const word = (name, h, p, size) => on(h / Math.cos(p * RAD), p, () => { c.scale(size / 50, size / 50); put(A, name, 0, 0); });
    for (let p = 5; p < 86; p += 5) { p % 10 ? (dot(-p, WHITE), dot(p, DARK)) : (bar(-p, WHITE), bar(p, DARK)); }
    for (const [p, set, n, by] of [[-30, 'b', 3, 7.2], [30, 'B', 3, 7.2], [-60, 'b', 6, 7.2], [60, 'B', 6, 7.2]]) { word(set + n, -by, p, 8.8); word(set + 0, by, p, 8.8); }
    word('bDI', -6.6, -45, 6.3); word('bVE', 6.6, -45, 6.3); word('BCLI', -7.6, 45, 6.3); word('BMB', 7.4, 45, 6.3);
    c.restore();
    /* the window has depth */
    c.save(); c.translate(321.5, 29.2); c.rotate(121.17 * RAD); c.scale(150.8, 162.5);
    const g = c.createRadialGradient(0, 0, .76, 0, 0, 1); g.addColorStop(0, 'rgba(20,24,26,0)'); g.addColorStop(.55, 'rgba(20,24,26,.14)'); g.addColorStop(.86, 'rgba(18,22,24,.5)'); g.addColorStop(1, 'rgba(16,19,21,.86)'); c.fillStyle = g; c.fillRect(-1.1, -1.1, 2.2, 2.2); c.restore();
    if (!d.on) {
      const P = [[184, 100], [216, 87], [232, 116], [203, 135], [191, 118]], f = c.createLinearGradient(190, 122, 226, 96);
      f.addColorStop(0, 'rgb(104,32,24)'); f.addColorStop(1, 'rgb(158,46,33)');
      c.save(); c.shadowColor = 'rgba(6,6,6,.8)'; c.shadowBlur = 5; area(c, f, ...P); c.shadowBlur = 0; c.globalAlpha = .4; c.lineJoin = 'round'; line(c, f, 1.6, ...P, P[0]); c.globalAlpha = 1;
      c.translate(209.6, 109.6); c.rotate(-25 * RAD); put(A, 'off', 0, 0); c.restore();
    }
    /* on the glass: a grey wedge from either side and the little jet */
    area(c, 'rgb(58,63,65)', [150, 45], [164.8, 41.9], [175.9, 40.8], [229.6, 48.9], [201.9, 56.4], [166, 66.6], [150, 70]); area(c, 'rgb(58,63,65)', [492, 41], [481.5, 38.9], [459.2, 35.9], [389, 46.4], [444.4, 56.3], [481.5, 61], [492, 62]);
    c.lineCap = c.lineJoin = 'round';
    const jet = (ink, w, bars) => { line(c, ink, w * bars, [214.9, 41], [268, 44.8]); line(c, ink, w * bars, [351.4, 43.4], [410.3, 38.4]); line(c, ink, w, [261.6, 51.4], [283.3, 70.2], [308.5, 46], [338.9, 69.3], [359.6, 50.4]); };
    c.save(); jet('rgb(38,41,41)', 6.1, 1.29); jet('rgb(222,226,221)', 3.9, 1.46);
    c.beginPath(); c.arc(308.5, 45.8, 4.2, 0, 7); c.fillStyle = 'rgb(222,226,221)'; c.fill(); c.strokeStyle = 'rgb(38,41,41)'; c.lineWidth = 1.2; c.stroke(); c.restore();
    c.restore();
    /* the pointer for the bank, which stands a hair over the edge of the window */
    c.save(); c.transform(...RING); c.rotate((1.7 - d.bank) * RAD); area(c, WHITE, [-.0445, .79], [.0445, .79], [0, .95]); c.restore();
    /* turn and slip: the ball rests in the middle, the pointer goes with the turn */
    put(A, 'slip', 331, 240);
    c.strokeStyle = 'rgb(229,232,227)'; c.lineWidth = 4.4; for (const x of [320.4, 342.7]) { c.beginPath(); c.moveTo(x, 227); c.quadraticCurveTo(x - 2.3, 238, x, 252); c.stroke(); }
    if (d.on) A.put('turn', { dx: clamp(d.bank, -30, 30) * .9 }); else A.put('turn');
  } });

/* ---------------- HSI ----------------
   The card lies flat in its cut-out, HERE lays it into the picture. North stood at 80.4 degrees in the photo, and the lubber
   line is at -2.7. The course is set to 031 and the bug to 030. The stick stands in front of its left edge. */
const HERE = [132.265 / 160, 3.504 / 160, 5.004 / 160, 120.201 / 160, 360.31, 504.84], TILT = [132.265, 3.504, 5.004, 120.201], DET = TILT[0] * TILT[3] - TILT[1] * TILT[2], BACK = [TILT[3] / DET, -TILT[1] / DET, -TILT[2] / DET, TILT[0] / DET];
const TOP = -2.7, CLEAR = [[120, 340], [620, 340], [620, 680], [222.5, 680], [221.6, 523], [240.6, 521], [243.6, 505], [242, 488], [237, 480.4], [217, 480.4], [208.4, 471.6], [188, 457.4], [160, 449.6], [132, 449.6], [100, 459], [100, 340]];
const hsi = deco({ id: 'hsi_engine', name: 'HSI', x: 126, y: 356, w: 452, h: 308,
  data: S => { const on = ac(S), w = steer(S); return { on: +on, hdg: on ? r1((S.air.hdg % 360 + 360) % 360) : 30, brg: on ? w.brg : 0, nm: on ? w.nm : 0 }; },
  draw(c, d, A) {
    c.save(); path(c, CLEAR, 1); c.clip();
    const north = TOP - d.hdg, turned = (deg, fn) => { c.save(); c.transform(...HERE); c.rotate(deg * RAD); fn(); c.restore(); };
    const cut = (name, home, to) => { c.save(); c.translate(HERE[4], HERE[5]); c.transform(...TILT, 0, 0); c.rotate((to - home) * RAD); c.transform(...BACK, 0, 0); c.translate(-HERE[4], -HERE[5]); A.put(name); c.restore(); };
    /* what lies outside the card, the shadow of the stick on it, and the face underneath */
    cut('hsiBug', 80.6, north + 30); cut('hsiBrg', 55.9, north + d.brg);
    c.globalCompositeOperation = 'source-atop'; A.put('hsiShade'); c.globalCompositeOperation = 'destination-over'; A.face('hsi'); c.globalCompositeOperation = 'source-over';
    /* the disc with the course on it */
    turned(north + 31, () => {
      c.fillStyle = 'rgba(16,17,18,.86)'; c.beginPath(); c.roundRect(-75, 70.4, 150, 11.4, 5.7); c.fill(); c.globalAlpha = .55; c.fillRect(-36, -29.6, 68, 1.2); c.globalAlpha = 1;
      c.fillStyle = 'rgb(205,208,202)'; for (const x of [-72, -36, 36, 72]) { c.beginPath(); c.arc(x, 0, 3, 0, 7); c.fill(); }
      c.fillRect(-2.9, 97, 5.8, 34);
    });
    turned(north - 80.4 , () => put(A, 'hsiCard', 0, 0));
    turned(0, () => line(c, 'rgba(18,19,20,.38)', 1.2, [-7.4, -157], [7.4, 157]));
    cut('hsiCrs', 56.3, north + 31);
    turned(north + 31, () => { c.fillStyle = 'rgb(212,214,206)'; c.fillRect(-2.8, -95, 5.6, 186); });
    /* the little jet on the glass */
    line(c, 'rgb(208,211,204)', 2.6, [327, 508.8], [393, 507.4]); line(c, 'rgb(208,211,204)', 4.6, [358.4, 496.6], [362, 527.4]); line(c, 'rgb(208,211,204)', 2.4, [348, 523.8], [375, 523]);
    /* the counters */
    const n = String(Math.round(d.nm)).padStart(3, '0');
    clipped(c, [[147, 392], [180.8, 391.6], [180.8, 421], [147, 421.4]], () => { put(A, 'h' + n[0], 154.2, 409.8); put(A, 'h' + n[1], 172, 409.2); });
    clipped(c, [[183, 391.6], [201, 391.6], [201.2, 431], [183.4, 430.8]], () => { wheel(A, 'h', +n[2], 191.6, 410.2, 20.6); curve(c, 182, 391.4, 20, 39.6, .6); });
    line(c, 'rgba(12,12,12,.8)', 1, [163.2, 392], [163.4, 421]);
    put(A, 'h0', 509.4, 402.4); put(A, 'h3', 526.2, 402.2);
    clipped(c, [[541.4, 390.4], [552.4, 393.4], [565.4, 408], [565.8, 417.4], [541.2, 417.4]], () => { wheel(A, 'h', 1, 550, 404.6, 20.6); });
    if (!d.on) {
      const g = c.createLinearGradient(548, 0, 572, 0); g.addColorStop(0, 'rgb(126,34,27)'); g.addColorStop(1, 'rgb(156,42,32)');
      area(c, g, [547.8, 440.8], [571.4, 440.6], [571.8, 483.4], [549.6, 483.6]); area(c, 'rgba(10,8,8,.4)', [547.8, 440.8], [571.4, 440.6], [571.4, 443], [550.2, 443.2], [551.6, 483.6], [549.6, 483.6]);
      [...'OFF'].forEach((t, i) => put(A, 'off' + t, 560.2 + i * .3, 449.6 + i * 12.6));
    }
    c.restore();
  } });

/* ---------------- the displays round the edge ---------------- */
/* The nav mode panel: the word of a mode that is on turns green and gets a triangle. The stick stands in front of HARS. */
const roof = (c, x, y) => { c.save(); c.translate(x, y); c.rotate(-RAD); c.lineJoin = 'miter'; c.lineWidth = 2; path(c, [[-1, -8], [-16.4, 7.4], [16.4, 7.4]], 1); c.stroke(); c.lineWidth = 1.5; path(c, [[-.6, -2.4], [-7, 3.8], [7, 3.8]], 1); c.stroke(); c.restore(); };
const LAMPS = { hars: ['HARS', 'nHarsOn', 235.8, 751], egi: ['EGI', 'nEgiOn', 399.4, 747.3, 'nEgi'], strpt: ['STR PT', 'nStrOn', 271.4, 822.6, 'nStr'] };
const nmsp = deco({ id: 'nmsp_engine', x: 220, y: 710, w: 206, h: 130,
  data: S => ({ on: navLit(S).join(' ') }),
  draw(c, d, A) {
    A.face('nmsp');
    clipped(c, [[225.5, 700], [430, 700], [430, 845], [254.5, 845], [250.6, 820], [246.4, 800], [240.6, 768], [234.4, 740], [228.6, 716]], () => {
      const lit = d.on.split(' ');
      if (lit.includes('hars')) { c.fillStyle = 'rgb(8,9,10)'; c.fillRect(224, 721.6, 27, 16); }
      c.strokeStyle = LAMP;
      for (const [k, [, on, x, y, off]] of Object.entries(LAMPS)) { if (lit.includes(k)) { A.put(on); roof(c, x, y); } else if (off) A.put(off); }
    });
  },
  read: S => navLit(S).map(k => LAMPS[k][0]).join(', ') || 'all dark' });

/* The CMSP, from glass.js, but in this photo each word is a little wider and stands a little elsewhere than its even columns say.
   WORDS: a corner, the width and the height of a word there, and the same in the photo. */
const cmspIn = glass => cmsp({ id: 'cmsp_engine', view: 'engine', deco: true, glass });
const pane = cmspIn('rgb(17,18,18)'), ink = cmspIn('rgba(0,0,0,0)');
const WORDS = [[953, 19, 954, 20.8, [1309.5, 42, 1314.6, 51.7], [1384.7, 39.5, 1390.8, 48.8], [1455.2, 42, 1461.1, 51.5], [1557.2, 13, 1552.3, 15.3]],
  [978, 19.2, 980, 18.6, [1313.9, 56.2, 1318, 59.5], [1386.6, 56.8, 1388.3, 59.5], [1459.6, 54.3, 1458.5, 57.3], [1532.4, 56.7, 1528.5, 59.8]]];
const SLANT = [1, -.0353, .16, 1], BACKED = [1, .0353, -.16, 1].map(v => v / 1.00565);
const cmspHere = { ...pane, draw(c, d, A) {
  pane.draw(c, { l: null }, A);
  if (d.l) WORDS.forEach(([y, h, Y, H, ...at], row) => at.forEach(([x, w, X, W], i) => {
    if (!d.l[row][i]) return;
    c.save(); c.translate(X, Y - (X - 1306) * .0353); c.transform(...SLANT, 0, 0); c.scale(W / w, H / h); c.transform(...BACKED, 0, 0); c.translate(-x, (x - 1306) * .0353 - y);
    ink.draw(c, { l: d.l.map((t, k) => t.map((s, n) => k === row && n === i ? s : '')) }, A); c.restore();
  }));
} };

const glass = [
  nmsp, mfcd({ id: 'mfcdR_engine', view: 'engine', side: 'R', deco: true }), cmspHere,
  uhfWindow({ id: 'uhfRpt_engine', view: 'engine', deco: true, corners: [[-55, 424], [61.4, 421.3], [-51, 453], [65.6, 452.4]], set: [9.6, 15.8, 66] }),
];

export const gauges = [...engine, ...hydraulic, fuel, alt, adi, hsi, ...glass];
