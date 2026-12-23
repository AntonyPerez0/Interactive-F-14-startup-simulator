/* ============================================================
   F-16C · INSTRUMENTS · THE RIGHT OF THE FRONT PANEL
   Oil, nozzle, RPM and FTIT, the fuel dial behind the grab handle, and
   what else can be seen from there: the right display, the data entry
   display and the flight instruments.

   Every scale was measured off the printed marks, clockwise from the top
   of the picture. The sun falls across most of these dials, so a needle has
   a bright cut-out and a dark one: the dark one is laid down first and the
   bright one over it, as far as the sun reaches.
   ============================================================ */
import { art } from './engine.art.js';
import { angleOf } from '../../kit/dials.js';
import { mfd, ded } from './glass.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const to = (v, step) => Math.round(v / step) * step;
const r1 = v => Math.round(v * 10) / 10;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const stroke = (c, colour, w, ...P) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const fill = (c, colour, P) => { c.fillStyle = colour; path(c, P); c.fill(); };
const inside = (c, P, f) => { c.save(); path(c, P); c.clip(); f(); c.restore(); };
/* The edge of a shadow is soft: three steps, [dx, dy] apart. */
const sunlit = (c, P, [dx, dy], f) => [[1, .35], [0, .5], [-1, 1]].forEach(([k, a]) =>
  inside(c, P.map(([x, y]) => [x + dx * k, y + dy * k]), () => { c.globalAlpha = a; f(); }));

/* ---------------- engine ---------------- */
/* { hands:[lit, dark], home, scale, value, sun:[polygon the sun reaches, which way its edge lies] } */
const round = g => ({ id: g.id, view: 'engine', kind: 'inst', name: g.name, x: g.x, y: g.y, w: g.w, h: g.h, art,
  data: S => ({ a: r1(angleOf(g.scale, g.on(S) ? g.value(S) : g.scale[0][0])) }),
  smooth: { a: 5 },
  draw(c, d, A) {
    const rot = d.a - g.home;
    A.face(g.face);
    A.put(g.hands[g.sun ? 1 : 0], { rot });
    if (g.sun) sunlit(c, ...g.sun, () => A.put(g.hands[0], { rot }));
  },
  read: S => g.on(S) ? Math.round(g.value(S)) + ' ' + g.unit : 'no power' });

const nozzle = S => !S.eng.E.lit ? 0 : S.sw.engCont === 'sec' ? 4 : S.sw.throttle === 'idle' ? 96 : S.sw.throttle === 'ab' ? 90 : 18;
const engine = [
  round({ id: 'oilP', name: 'OIL PRESSURE', x: 1216, y: 318, w: 96, h: 98, face: 'oil', hands: ['oilN'], home: 288.7, unit: 'psi',
    scale: [[0, 108.8], [5, 125.5], [10, 142.2], [15, 158.7], [20, 175], [25, 191.4], [30, 207.5], [35, 223.8], [40, 239.1], [45, 254.3], [50, 268.1], [55, 283.4], [60, 297.6], [65, 312.3], [70, 327], [75, 343.3], [80, 358.4], [85, 374.9], [90, 391.4], [95, 407.7], [100, 426]],
    on: S => S.gen, value: S => S.eng.E.oil }),
  round({ id: 'nozzle', name: 'NOZZLE POSITION', x: 1227, y: 424, w: 134, h: 136, face: 'noz', hands: ['nozN', 'nozD'], home: 61, unit: '% open',
    scale: [[0, 62.4], [10, 86.4], [20, 109.4], [30, 132.3], [40, 154.5], [50, 176.5], [60, 198.6], [70, 220.9], [80, 243.5], [90, 266.4], [100, 288.8], [105, 296.5]],
    sun: [[[1228, 420], [1290, 420], [1301, 440], [1312, 454], [1323, 466], [1331, 474], [1337.5, 484], [1342, 495], [1346, 507], [1350, 520], [1362, 522], [1362, 562], [1226, 562]], [1.2, -.8]],
    on: S => S.gen, value: nozzle }),
  round({ id: 'rpm', name: 'RPM', x: 1234, y: 578, w: 168, h: 172, face: 'rpm', hands: ['rpmN'], home: 269.2, unit: '%',
    scale: [[0, -11.3], [5, -2.6], [10, 6.6], [15, 15.4], [20, 24.7], [25, 34], [30, 43], [35, 53.6], [40, 64.6], [45, 75], [50, 85.2], [55, 94.2], [60, 103.6], [65, 113.6], [70, 134], [75, 155], [80, 176.9], [85, 198.5], [90, 220.5], [95, 244.7], [100, 269.7], [105, 293.2], [110, 317.3]],
    on: S => S.power, value: S => S.eng.E.n2 }),
  round({ id: 'ftit', name: 'FTIT', x: 1278, y: 757, w: 172, h: 176, face: 'ftit', hands: ['ftN', 'ftD'], home: 313.6, unit: '\u00b0C',
    scale: [[200, 102.2], [250, 112.7], [300, 123.2], [350, 133.9], [400, 144.1], [450, 154.5], [500, 164.9], [550, 175.4], [600, 185.8], [650, 196.1], [700, 206.5], [750, 237.6], [800, 268.3], [850, 297.9], [900, 326.8], [950, 354], [1000, 382], [1050, 391.7], [1100, 401.1], [1150, 411], [1200, 420.8]],
    sun: [[[1336.5, 789.5], [1346, 791.5], [1360, 798], [1374, 806], [1400, 820], [1420, 831], [1436, 838.5], [1452, 838], [1452, 935], [1336, 935], [1334, 890], [1332.5, 860], [1330.8, 830], [1331.6, 814], [1333.6, 802]], [-1.2, -.6]],
    on: S => S.power, value: S => S.eng.E.egt }),
];

/* ---------------- fuel, the half of it that shows ----------------
   The AL hand is the aft and left tanks, FR the forward and right ones, in hundreds of
   pounds, for whatever FUEL QTY SEL is turned to; the counter is always the lot. */
const aFuel = [[0, 222], [500, 255.8], [1000, 286], [1500, 313.4], [2000, 340.1], [2500, 368], [3000, 396], [3500, 424], [4000, 452], [4200, 463]];
function fuel(S) {
  const body = Math.min(S.fuel, 6000), at = S.sw.fuelQty;
  if (at === 'test') return { al: 2000, fr: 2000, total: 6000 };
  const [al, fr] = { rsvr: [Math.min(480, body * .464), Math.min(480, body * .536)], int: Array(2).fill(clamp((S.fuel - 6000) / 2, 0, 550)), ext: [0, 0], ctr: [0, 0] }[at] || [body * .464, body * .536];
  return { al, fr, total: S.fuel };
}
/* where the grab handle starts */
const HANDLE = [[1566, 930], [1583, 955], [1600, 980.5], [1613, 1000], [1626.5, 1017], [1640, 1036], [1655, 1056], [1674, 1081]];
const fuelDial = { id: 'fuelQtyDial', view: 'engine', kind: 'inst', name: 'FUEL QUANTITY', x: 1500, y: 936, w: 174, h: 144, art,
  data(S) { const f = fuel(S); return { a: r1(angleOf(aFuel, S.power ? f.al : 0)), f: r1(angleOf(aFuel, S.power ? f.fr : 0)), n: to(f.total, 10) }; },
  smooth: { a: 3, f: 3, n: 4 },
  draw(c, d, A) {
    A.face('fuel');
    inside(c, [[1490, 930], ...HANDLE, [1490, 1081]], () => {
      /* hundreds turn; the last two are always noughts. Only their tops are in the picture. */
      const n = d.n / 100, turn = Math.floor(n) + clamp((n % 1 - .7) / .3, 0, 1);
      c.save(); c.translate(1598, 1078.5); c.rotate(-3.5 * RAD); c.beginPath(); c.rect(-30, -17, 62, 30); c.clip();
      const dig = (k, x, y) => A.put('s' + k, { dx: x - 100, dy: y - 100, sx: .92, sy: 1.42, alpha: .66 });
      [10000, 1000, 100].forEach((p, i) => {
        const v = turn * 100 / p, low = v % 1, r = p === 100 ? low : low > 1 - 100 / p ? (low - 1 + 100 / p) * p / 100 : 0;
        const digit = Math.floor(v) % 10, x = -24 + i * 12;
        if (r > .001) dig((digit + 1) % 10, x, 23 * (1 - r));
        dig(digit, x, -23 * r);
      });
      dig(0, 12, 0); dig(0, 24, 0);
      c.restore();
      for (const [a, k] of [[d.a, 'fuelAL'], [d.f, 'fuelFR']]) { A.put('fuelH', { rot: a }); A.put(k, { rot: a }); }
    });
  },
  read(S) { if (!S.power) return 'no power'; const f = fuel(S); return `AL ${to(f.al, 50)} \u00b7 FR ${to(f.fr, 50)} \u00b7 total ${to(f.total, 50)} lb`; } };

/* ---------------- fuel flow ---------------- */
/* one wheel of a counter: figure `v` in a window about (x, y), rolling */
function wheel(A, set, v, x, y, pitch, look) {
  const n = Math.floor(v), f = v - n;
  for (let k = -1; k <= 2; k++) A.put(set + ((n + k) % 10 + 10) % 10, { dx: x - 100, dy: y - 100 + (k - f) * pitch, ...look });
}
/* the higher wheels go round while the hundreds pass from 9 to 0 */
const carry = (h, p) => { const v = h / p, low = h % p; return Math.floor(v) + Math.max(0, low - p + 1); };
const flow = { id: 'engFlow', view: 'engine', kind: 'inst', deco: true, name: 'FUEL FLOW', x: 1006, y: 200, w: 68, h: 56, art,
  data: S => ({ h: S.power ? Math.round(S.eng.E.ff / 10) / 10 : 0 }),
  smooth: { h: 4 },
  draw(c, d, A) {
    c.save(); c.translate(1055.5, 229); c.rotate(-1.6 * RAD);
    const look = { sx: .98, sy: .97, alpha: .96 };
    const cell = (x, w, y, h, shades) => { const g = c.createLinearGradient(0, y, 0, y + h); shades.forEach((s, i) => g.addColorStop(i / (shades.length - 1), s)); c.fillStyle = g; c.fillRect(x, y, w, h); };
    /* ten thousands, blank under 10,000, and thousands */
    c.save(); c.beginPath(); c.rect(-44.3, -11.6, 34.6, 24.2); c.clip();
    cell(-44.3, 17.8, -11.6, 24.2, ['#2c2c2e', '#48494b', '#28282a']); cell(-26.5, 17, -11.6, 24.2, ['#404244', '#454648', '#343537']);
    stroke(c, 'rgba(18,18,20,.8)', 1.2, [-26.6, -12], [-26.6, 13]);
    if (d.h >= 99) wheel(A, 'l', carry(d.h, 100), -35.3, .5, 26, look);
    wheel(A, 'l', carry(d.h, 10), -17.6, .5, 26, look);
    c.restore();
    /* hundreds, in the tall window */
    c.save(); c.beginPath(); c.rect(-9.3, -23.4, 21.3, 45.6); c.clip();
    cell(-9.3, 21.3, -23.4, 45.6, ['#222325', '#3f4142', '#424344', '#232426']);
    wheel(A, 'l', d.h, 1, 0, 24.5, look);
    fill(c, 'rgba(6,8,10,.72)', [[4, -24], [13, -24], [13, -13]]);
    c.restore();
    c.restore();
  } };

/* ---------------- airspeed ---------------- */
const aIas = [[0, -3], [80, 20], [100, 33.3], [150, 85.6], [200, 129.5], [300, 188.2], [400, 227.3], [500, 258], [600, 284.9], [700, 308.4], [800, 331.2]];
const aMach = [[.4, 203], [.5, 208], [1, 231]];          // where the Mach disc had them
const DIM = 'rgb(86,100,106)';
const speed = { id: 'engIas', view: 'engine', kind: 'inst', deco: true, name: 'AIRSPEED', x: 104, y: 662, w: 244, h: 230, art,
  data: S => ({ a: r1(angleOf(aIas, S.air.ias)), m: r1(angleOf(aMach, S.air.mach || 0)) }),
  smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    A.face('asi');
    path(c, [[104, 673], [180, 673], [181, 671.6], [221, 670.4], [350, 664], [350, 892], [104, 892]]); c.clip();       // the hood hangs over the top of it
    const disc = d.a - d.m;
    A.put('m5', { rot: disc }); A.put('m10', { rot: disc });
    c.save(); c.translate(225, 768); c.rotate(disc * RAD); c.translate(-225, -768);
    for (const p of [[[203, 828], [198, 841]], [[185, 826], [181, 832]], [[176, 812], [168, 821]], [[168, 810], [162, 814]], [[170, 801], [157, 808]], [[162, 798], [154, 801]]]) stroke(c, DIM, 1.9, ...p);
    c.restore();
    A.put('asiBar', { rot: d.a - 221 }); A.put('asiTip', { rot: d.a - 221 });
  } };

/* ---------------- altimeter ---------------- */
const aAlt = [[0, -1.3], [100, 33.8], [200, 69], [300, 103], [400, 138.5], [500, 174.4], [600, 211.9], [700, 247], [800, 284.6], [900, 321.9], [1000, 358.7]];
const ALTSUN = [[448, 657], [470, 660], [610, 674], [640, 760], [648, 800], [612, 840], [540, 811], [490, 791], [474, 785], [465, 772], [456, 740]];
const alt = { id: 'engAlt', view: 'engine', kind: 'inst', deco: true, name: 'ALTIMETER', x: 414, y: 626, w: 180, h: 238, art,
  data: S => ({ n: to(Math.max(0, S.air.alt), 2) }),
  smooth: { n: 6 },
  draw(c, d, A) {
    A.face('alt');
    const h = d.n / 100;
    c.save(); c.translate(509, 745); c.rotate(-3.6 * RAD);
    const cell = (x, w, y, t, shades) => { const g = c.createLinearGradient(0, y, 0, y + t); shades.forEach((s, i) => g.addColorStop(i / (shades.length - 1), s)); c.fillStyle = g; c.fillRect(x, y, w, t); };
    if (h >= 99) {                                       // the barber's pole gives way to a figure
      c.save(); c.beginPath(); c.rect(-55.5, -13.6, 21.5, 29.5); c.clip();
      cell(-55.5, 21.5, -13.6, 29.5, ['#1c1c1e', '#3a3b3e', '#1a1a1c']);
      wheel(A, 'l', carry(h, 100), -45, 1.6, 34, { sx: 1.02, sy: 1.12, alpha: .8 });
      c.restore();
    }
    c.save(); c.beginPath(); c.rect(-32.5, -14.2, 22, 30); c.clip();
    cell(-32.5, 22, -14.2, 30, ['#29292c', '#4a4b4f', '#1b1b1d']);
    stroke(c, '#0d0d0f', 3, [-32.3, -15], [-32.3, 17]);
    wheel(A, 'l', carry(h, 10), -21.4, 1.2, 34, { sx: 1.05, sy: 1.14, alpha: .92 });
    c.restore();
    c.save(); c.beginPath(); c.rect(-10.6, -27.4, 21.8, 57); c.clip();
    cell(-10.6, 21.8, -27.4, 57, ['#19191b', '#424447', '#48494c', '#1f1f22']);
    wheel(A, 'l', h, .6, 1, 28, { sx: 1.1, sy: 1.12, alpha: .95 });
    c.restore();
    c.restore();
    /* a thin black tail, a thin white shank and the arrow */
    const a = angleOf(aAlt, d.n % 1000), rot = a - 231.2;
    c.save(); c.translate(530.5, 745.7); c.rotate(a * RAD);
    stroke(c, 'rgba(22,22,24,.9)', 1.7, [0, -21], [0, 57]); stroke(c, 'rgb(186,188,186)', 2.1, [0, -20], [0, -42]);
    c.restore();
    A.put('altD', { rot });
    sunlit(c, ALTSUN, [-.8, .8], () => A.put('altN', { rot }));
  } };

/* ---------------- the horizons ---------------- */
/* one ball: rolled by the bank, then moved by the pitch */
function ball(c, x, y, bank, clip, f) { c.save(); clip(); c.clip(); c.translate(x, y); c.rotate(-bank * RAD); f(); c.restore(); }
const adi = { id: 'engAdi', view: 'engine', kind: 'inst', deco: true, name: 'ADI', x: 312, y: 966, w: 176, h: 114, art,
  data: S => ({ b: r1(S.air.bank), p: r1(clamp(S.air.pitch, -45, 45)) }),
  smooth: { b: 6, p: 6 },
  draw(c, d, A) {
    ball(c, 398.5, 1055, d.b, () => { c.beginPath(); c.ellipse(398.5, 1053, 81.5, 82.5, 0, 0, 7); }, () => {
      c.rotate(-2 * RAD);                                   // the panel itself leans
      const k = 2.2, y0 = d.p * k;
      let g = c.createLinearGradient(0, y0 - 90, 0, y0); g.addColorStop(0, '#2c4468'); g.addColorStop(1, '#253a56');
      c.fillStyle = g; c.fillRect(-130, y0 - 330, 260, 330);
      g = c.createLinearGradient(0, y0, 0, y0 + 60); g.addColorStop(0, '#1b1c25'); g.addColorStop(1, '#231c22');
      c.fillStyle = g; c.fillRect(-130, y0, 260, 330);
      const SKY = 'rgba(16,22,36,.9)', LAND = 'rgba(104,106,124,.8)';
      stroke(c, SKY, 1.5, [0, y0], [0, y0 - 90 * k]); stroke(c, LAND, 1.4, [0, y0], [0, y0 + 90 * k]);
      for (let v = 5; v <= 60; v += 5) for (const s of [-1, 1]) {
        const y = y0 + s * v * k, w = v === 30 ? 0 : v % 10 ? 9 : 55, ink = s < 0 ? SKY : LAND;
        if (w) stroke(c, ink, 1.5, [-w, y], [w, y]);
        else { stroke(c, ink, 1.5, [-55, y], [-22, y]); stroke(c, ink, 1.5, [22, y], [55, y]); stroke(c, ink, 1.5, [-9, y], [9, y]); if (s < 0) { A.put('a3', { dx: -398.5 - 15, dy: -1056.5 + y }); A.put('a0', { dx: -398.5 + 15, dy: -1056.5 + y }); } }
      }
      A.put('aCli', { dx: -398.5 - 19, dy: -1056.5 + y0 - 15 * k }); A.put('aMb', { dx: -398.5 + 19, dy: -1056.5 + y0 - 15 * k });
      /* the sky pointer goes round with the bank only */
      fill(c, 'rgba(72,100,136,.55)', [[-26, -84], [26, -84], [14, -67], [-14, -67]]);
      fill(c, 'rgb(84,108,132)', [[0, -80], [6, -68], [-6, -68]]); stroke(c, 'rgba(14,18,30,.9)', 1.3, [0, -80], [6, -68], [-6, -68], [0, -80]);
    });
    /* round at the edge */
    const g = c.createRadialGradient(398.5, 1053, 58, 398.5, 1053, 83); g.addColorStop(0, 'rgba(14,18,28,0)'); g.addColorStop(1, 'rgba(14,18,28,.55)');
    c.fillStyle = g; c.beginPath(); c.ellipse(398.5, 1053, 81.5, 82.5, 0, 0, 7); c.fill();
    A.put('adiSym');
  } };

/* the standby one: a drum with ends, in a round window; its flag comes out with no power, or caged */
const sai = { id: 'engSai', view: 'engine', kind: 'inst', deco: true, name: 'STANDBY HORIZON', x: 778, y: 134, w: 134, h: 128, art,
  data(S) { const off = !S.power || S.sw.saiCage === 'caged'; return { b: off ? 0 : r1(S.air.bank), p: off ? 0 : r1(clamp(S.air.pitch, -30, 30)), off: off ? 1 : 0 }; },
  smooth: { b: 5, p: 5 },
  draw(c, d, A) {
    ball(c, 852, 198, d.b, () => { c.beginPath(); c.arc(852, 197.6, 60.6, 0, 7); }, () => {
      let g = c.createLinearGradient(0, -61, 0, 61); g.addColorStop(0, '#6f716c'); g.addColorStop(1, '#5d5d5b');
      c.fillStyle = g; c.fillRect(-90, -90, 180, 180);
      c.rotate(-3 * RAD);
      c.beginPath(); c.rect(-50.5, -44.6, 101, 88); c.clip();
      const k = 2.05, y0 = d.p * k;
      g = c.createLinearGradient(0, -45, 0, 0); g.addColorStop(0, '#74868f'); g.addColorStop(1, '#86999f');
      c.fillStyle = g; c.fillRect(-60, y0 - 200, 120, 200);
      g = c.createLinearGradient(0, y0, 0, y0 + 46); g.addColorStop(0, '#5a5d60'); g.addColorStop(1, '#2d2e31');
      c.fillStyle = g; c.fillRect(-60, y0, 120, 200);
      for (let x = -58; x < 60; x += 17.2) { c.fillStyle = 'rgb(178,186,184)'; c.fillRect(x, y0 - 1.9, 8.6, 2.6); }
      const SKY = 'rgba(62,76,86,.85)', LAND = 'rgba(150,154,154,.85)';
      for (let v = 5; v <= 45; v += 5) for (const s of [-1, 1]) {
        const y = y0 + s * v * k, ink = s < 0 ? SKY : LAND;
        if (v % 20 === 15) { stroke(c, ink, 1.5, [-7, y], [7, y]); const [a, b] = s < 0 ? ['cli', 'mb'] : ['di', 've']; A.put(a, { dx: -852 - 18, dy: -198 + y }); A.put(b, { dx: -852 + 18, dy: -198 + y }); }
        else if (v % 10) stroke(c, ink, 1.4, [-7, y], [7, y]); else stroke(c, ink, 1.6, [-38, y], [38, y]);
      }
      stroke(c, 'rgba(24,26,28,.9)', 1.6, [-60, -44.4], [60, -44.4]);
    });
    A.put('saiSym');
    if (d.off) {
      c.save(); c.beginPath(); c.arc(852, 197.6, 66, 0, 7); c.clip();
      const g = c.createLinearGradient(790, 150, 830, 230); g.addColorStop(0, '#a33232'); g.addColorStop(1, '#6d1c1e');
      fill(c, g, [[807, 151], [830, 149], [811, 176], [800, 205], [795, 232], [788, 224], [792, 196], [798, 172]]);
      c.restore();
      A.put('saiOff', { dx: 816 - 852, dy: 156 - 198, rot: -4, sx: .9, sy: .8, alpha: .8 });
    }
  } };

/* ---------------- the two tapes ---------------- */
const small = (A, s, x, y, k = 1) => { for (const ch of s) { A.put(ch === '.' ? 'sDot' : 's' + ch, { dx: x - 100, dy: y - 100 + (ch === '.' ? 6.2 * k : 0), sx: k, sy: k }); x += (ch === '.' ? 6.4 : ch === '1' ? 7.2 : 9.6) * k; } };
const TICK = 'rgba(100,112,122,.85)';
const aoa = { id: 'engAoa', view: 'engine', kind: 'inst', deco: true, name: 'AOA', x: 136, y: 990, w: 70, h: 90, art,
  data: S => ({ v: to(clamp(S.power ? S.air.aoa : 0, -5, 30), .05) }), smooth: { v: 4 },
  draw(c, d, A) {
    inside(c, [[139, 996], [156, 994.5], [205, 992], [206, 1066], [195, 1081], [139, 1081]], () => {
      const g = c.createLinearGradient(0, 990, 0, 1080); g.addColorStop(0, '#11151e'); g.addColorStop(1, '#141c28');
      c.fillStyle = g; c.fillRect(136, 988, 58, 94);
      const Y = v => 1086 - (v - d.v) * 15.7;             // the pointers are just under the picture
      for (const [a, b, ink] of [[8.5, 11, '#5e6b34'], [11, 14, '#2b6643'], [14, 32, '#6e2a30']]) fill(c, ink, [[174.5, Y(b) - .3], [191, Y(b) - 1.3], [192, Y(a) - 1.3], [175, Y(a) + 1]]);
      for (let v = Math.floor(d.v) - 1; v <= d.v + 7; v++) {
        const y = Y(v);
        if (v % 5) stroke(c, TICK, 1.8, [156, y + 1], [174, y - .8]);
        else { stroke(c, TICK, 2, [138, y + 2], [156, y + .6]); stroke(c, TICK, 2, [174, y - .4], [192, y - 1.8]); const s = String(Math.abs(v)); small(A, s, s.length > 1 ? 161 : 165, y + .4, .98); }
      }
    });
  } };
const vvi = { id: 'engVvi', view: 'engine', kind: 'inst', deco: true, name: 'VVI', x: 595, y: 950, w: 60, h: 130, art,
  /* down is on top when it goes down: the tape runs up with the climb */
  data: S => ({ v: to(clamp(S.power ? -S.air.vs / 1000 : 0, -6, 6), .01) }), smooth: { v: 4 },
  draw(c, d, A) {
    inside(c, [[597, 956], [648, 953], [656, 1081], [603, 1081]], () => {
      const g = c.createLinearGradient(0, 950, 0, 1080); g.addColorStop(0, '#0f1823'); g.addColorStop(1, '#161b26');
      c.fillStyle = g; c.fillRect(594, 950, 62, 132);
      /* everything on the tape leans a little to the right on its way down */
      const Y = v => 1042 + (v - d.v) * 76.6, X = y => (y - 1018) * .064;
      const s = c.createLinearGradient(0, 955, 0, 1080); s.addColorStop(0, '#273850'); s.addColorStop(.5, '#2e4164'); s.addColorStop(1, '#2f4c68');
      fill(c, s, [[636.4, 950], [644.4, 950], [652.4, 1082], [644.4, 1082]]);
      for (let t = Math.ceil((d.v - 1.3) * 10); t <= (d.v + .6) * 10; t++) {
        const y = Y(t / 10), x = X(y), big = t % 5 === 0;
        stroke(c, big ? 'rgba(98,112,124,.95)' : 'rgba(88,100,112,.8)', big ? 3.2 : 1.6, [600.5 + x, y + .8], [(big ? 616.5 : 611) + x, y - .4]);
        if (big) { const n = Math.abs(t / 10); small(A, n ? n.toFixed(1).replace(/^0/, '') : '0', 622 + x, y - 1.6, 1); }
        if (Math.abs(t % 10) === 5 || big) stroke(c, 'rgba(10,18,30,.8)', 2, [639 + x, y - 21.6], [650 + x, y - 22.8]);
      }
    });
  } };

/* ---------------- the glass ---------------- */
/* The page is light, so it is added to the photographed glass, which keeps what is reflected
   in it. It is painted on a sheet of its own first, and the black it comes on taken away. */
const PAGE = [[769.4, 376.3], [1112, 356], [786.3, 699.7]], GLASS = [[767, 370], [1110, 352], [783, 707]];
const page = mfd({ id: 'engMfdR', view: 'engine', side: 'r', name: 'RIGHT MFD', deco: true, corners: PAGE, round: 0 });
const lay = (c, [[x, y], [rx, ry], [bx, by]]) => c.transform((rx - x) / 480, (ry - y) / 480, (bx - x) / 480, (by - y) / 480, x, y);
const pane = c => { c.save(); lay(c, GLASS); c.beginPath(); c.roundRect(0, 0, 480, 480, 44); c.restore(); };
let leaf = null;
const right = { ...page, art, x: 766, y: 350, w: 358, h: 360,
  draw(c, d, A) {
    A.face('mfd');
    if (!d.on) {
      c.save(); c.globalCompositeOperation = 'multiply'; pane(c); c.fillStyle = '#6f7278'; c.fill(); c.restore();
      return;
    }
    const z = Math.max(1, c.getTransform().a), W = Math.round(358 * z), H = Math.round(360 * z);
    leaf = leaf || document.createElement('canvas');
    leaf.width = W; leaf.height = H;
    const o = leaf.getContext('2d');
    o.setTransform(z, 0, 0, z, -766 * z, -350 * z);
    page.draw(o, d);
    o.globalCompositeOperation = 'difference';
    o.save(); lay(o, PAGE);
    const g = o.createLinearGradient(0, 0, 480, 480); g.addColorStop(0, '#121633'); g.addColorStop(1, '#070918');
    o.fillStyle = g; o.fillRect(0, 0, 480, 480); o.restore();
    c.save(); pane(c); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .85; c.drawImage(leaf, 766, 350, 358, 360); c.restore();
  } };
/* The data entry display has the sky in it, and is cut off by the top of the picture:
   its glass is the photographed one, with the letters taken off. */
const lines = ded({ id: 'engDed', view: 'engine', name: 'DATA ENTRY DISPLAY', deco: true, corners: [[687, -30], [1057, -40.6], [694.6, 100]] });
const entry = { ...lines, art, x: 686, y: 0, w: 366, h: 104,
  draw(c, d, A) {
    A.face('ded');
    if (d.s === null) return;
    c.save(); c.transform(370 / 500, -10.6 / 500, 7.6 / 170, 130 / 170, 687, -30);
    c.font = '700 31px "DejaVu Sans Mono","Roboto Mono",Menlo,Consolas,monospace'; c.textBaseline = 'middle'; c.fillStyle = '#b4e61e';
    d.s.split('\n').forEach((s, i) => [...s].forEach((ch, k) => ch !== ' ' && c.fillText(ch, 8 + k * 19.6, 20 + i * 33)));
    c.restore();
  } };

export const gauges = [...engine, fuelDial, right, entry, flow, speed, alt, adi, sai, aoa, vvi];
