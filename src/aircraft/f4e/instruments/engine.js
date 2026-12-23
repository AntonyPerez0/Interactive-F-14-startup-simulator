/* ============================================================
   F-4E · INSTRUMENTS · THE ENGINE GAUGES
   Two columns of four: fuel flow, RPM, exhaust temperature and nozzles, with the
   fuel gauge and the red and amber lights above them. Left of them the flight
   instruments, right of them the generator lights and the warning light panel.

   Every scale was measured off the printed marks, clockwise from the top of the
   picture. A needle is white only at its outer end; the rest of it is black, cannot be
   seen, and hides the lettering it lies over, so it is laid down as well.
   ============================================================ */
import { art } from './engine.art.js';
import { angleOf } from '../../kit/dials.js';
import { flow, egt, nozzle, aoa, cni, adiOn, saiOn, hsiMode } from '../systems.js';
import { captions, telelights, rwrKeys, AMBER } from './glass.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const path = (c, P, close) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const line = (c, ink, w, ...P) => { c.strokeStyle = ink; c.lineWidth = w; path(c, P); c.stroke(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P, 1); c.fill(); };
/* a flag: its edge is a little soft, as everything in the photo is */
const soft = (c, ink, ...P) => { area(c, ink, ...P); c.save(); c.shadowBlur = 0; c.globalAlpha = .45; c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = 1.5; path(c, P, 1); c.stroke(); c.restore(); };
/* a cut-out with its middle at x, y */
const put = (A, name, x, y, o) => { const s = art.sprites[name]; if (s) A.put(name, { ...o, dx: x - s[6], dy: y - s[7] }); };
const inst = o => ({ view: 'engine', kind: 'inst', art, ...o });
const deco = o => inst({ deco: true, ...o });

/* ---------------- the eight engine dials ----------------
   `put` is the needle cut out of the right hand dial, `from` where its middle was there and `home` how
   it stood; `at` is the middle of this dial. The arm goes from the hub to where the white begins. */
const NEEDLE = { ff: { put: 'ffN', home: 306.8, arm: 25, half: [4.6, 3.4] }, rpm: { put: 'rpN', home: 263, arm: 24.6, half: [4.8, 4.4] },
  egt: { put: 'egN', home: 252.3, arm: 25, half: [4.8, 3.9] }, noz: { put: 'nzN', home: 359.3, arm: 26, half: [5, 3.9] } };
function hand(c, A, n, [x, y], angle, ink, size) {
  const { put: name, home, arm, half: [a, b] } = NEEDLE[n], s = art.sprites[name];
  c.save(); c.translate(x, y); c.rotate(angle * RAD); c.scale(size, size);
  c.fillStyle = ink; c.shadowColor = ink; c.shadowBlur = 1;
  path(c, [[-a, 0], [-b, -arm - .6], [b, -arm - .6], [a, 0]], 1); c.fill();
  c.restore();
  A.put(name, { rot: angle - home, dx: x - s[6], dy: y - s[7], sx: size, sy: size });
}
/* the red mark is on the glass, over the needle. The face of both dials of a pair is one cut-out: each lays down its own half */
const half = (c, g, fn) => { c.save(); c.beginPath(); c.rect(g.x, g.y, g.w, g.h); c.clip(); fn(); c.restore(); };
const round = g => inst({ id: g.id, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h,
  data: S => ({ v: r1(g.value(S)) }), smooth: { v: 5 },
  draw(c, d, A) {
    half(c, g, () => A.face(g.face));
    if (g.under) g.under(c, d, A);
    hand(c, A, g.needle, g.at, angleOf(g.scale, d.v), g.ink, g.size);
    if (g.red) A.put(g.red);
  },
  read: S => g.value(S).toFixed(0) + g.unit });

const FF = { L: [[0, -1.2], [1000, 78.5], [2000, 159.6], [3000, 237], [4000, 247.2], [5000, 257.7], [6000, 267.8], [7000, 278], [8000, 288.8], [9000, 299], [10000, 309], [11000, 319.2], [12000, 329.4]],
  R: [[0, -.6], [1000, 78], [2000, 160], [3000, 237], [4000, 247.6], [5000, 258], [6000, 268.5], [7000, 279], [8000, 289.5], [9000, 300], [10000, 310.2], [11000, 320.4], [12000, 330.2]] };
const RPM = { L: [[0, -2.8], [10, 22.5], [20, 49], [30, 76.5], [40, 105.3], [50, 134], [60, 162], [70, 188.8], [80, 215], [90, 240], [100, 264.8], [108, 285]],
  R: [[0, -3], [10, 22], [20, 47.8], [30, 76], [40, 106.2], [50, 135.5], [60, 163.3], [70, 189.5], [80, 215], [90, 240], [100, 264.6], [108, 285]] };
const EGT = { L: [[0, 101.5], [100, 127.2], [200, 153.2], [300, 178.5], [400, 202.3], [500, 225.5], [600, 249], [700, 273], [800, 300.2], [900, 326.5], [1000, 351.5], [1100, 375.5], [1200, 398.2]],
  R: [[0, 105.5], [100, 131.8], [200, 158.2], [300, 182.5], [400, 205.2], [500, 227.5], [600, 250], [700, 273], [800, 299], [900, 324.3], [1000, 349], [1100, 371.8], [1200, 394.5]] };
const NOZ = { L: [[0, 40.5], [25, 16.2], [50, -1.7], [75, -20.2], [100, -49.5]], R: [[0, 35.5], [25, 11], [50, -5.7], [75, -23.2], [100, -50.2]] };
/* the little dials: once round for ten. What a round takes is the same as on the big one, so it never jumps back */
const UNITS = [[0, -3], [1, 33], [2, 68.5], [3, 106], [4, 143], [5, 180], [6, 214], [7, 247.5], [8, 289], [9, 320], [10, 357]];
const TENS = [[0, 0], [1, 34.5], [2, 71], [3, 102], [4, 142], [5, 180], [6, 215], [7, 247], [8, 283], [9, 324], [10, 360]];
const turn = (scale, v) => angleOf(scale, (v % 10 + 10) % 10);

const engine = [['L', 'LEFT'], ['R', 'RIGHT']].flatMap(([k, side]) => {
  const L = k === 'L', pick = (a, b) => L ? a : b;
  return [
    round({ id: 'ff' + k, name: side + ' FUEL FLOW', size: pick(1.04, 1), ...pick({ x: 936, y: 374, w: 146, h: 148 }, { x: 1112, y: 370, w: 140, h: 146 }), face: 'ff', needle: 'ff', at: pick([1007, 447], [1178.5, 442.5]), ink: pick('rgb(21,22,24)', 'rgb(18,19,21)'),
      scale: FF[k], value: S => flow(S, k), unit: ' lb/h' }),
    round({ id: 'rpm' + k, name: side + ' RPM', size: pick(1.06, 1), ...pick({ x: 938, y: 532, w: 148, h: 148 }, { x: 1114, y: 524, w: 140, h: 144 }), face: 'rpm', needle: 'rpm', at: pick([1012.5, 604.5], [1183, 594.5]), ink: pick('rgb(23,24,25)', 'rgb(19,20,22)'),
      scale: RPM[k], value: S => S.eng[k].n2, unit: ' %', red: pick('redL', 'redR'),
      under: (c, d, A) => put(A, 'rpS', ...pick([983, 584.3], [1154.7, 575]), { rot: turn(UNITS, d.v) - 304.5 }) }),
    round({ id: 'egt' + k, name: side + ' EGT', size: pick(1.04, 1), ...pick({ x: 943, y: 706, w: 146, h: 148 }, { x: 1116, y: 692, w: 140, h: 145 }), face: 'egt', needle: 'egt', at: pick([1014.5, 779.5], [1187, 764]), ink: pick('rgb(20,21,23)', 'rgb(19,20,22)'),
      scale: EGT[k], value: S => egt(S, k), unit: ' \u00b0C', red: pick('red7L', 'red7R'),
      under: (c, d, A) => put(A, 'egS', ...pick([1050, 774.3], [1215.5, 759.3]), { rot: turn(TENS, d.v / 10) - 34.5 }) }),
    round({ id: 'noz' + k, name: side + ' NOZZLE POSITION', size: pick(1.03, 1), ...pick({ x: 948, y: 860, w: 146, h: 150 }, { x: 1120, y: 842, w: 138, h: 146 }), face: 'noz', needle: 'noz', at: pick([1021, 968], [1192.5, 948]), ink: 'rgb(19,20,22)',
      scale: NOZ[k], value: S => nozzle(S, k), unit: ' % open' }),
  ];
});

/* ---------------- fuel quantity ----------------
   The tape goes round for what is in the fuselage: it stands at 7400 lb in the photo, with 12,100 in all.
   The counter is the whole of it in tens. */
const FUSELAGE = .61;
const around = (deg, r) => [1194.6 + 53.2 * r * Math.sin(deg * RAD), 270.4 - 58.4 * r * Math.cos(deg * RAD)];
/* a wheel of a counter: figure `v` in the middle of x, y, cells w by h apart */
const wheel = (A, set, v, x, y, w, h) => { for (const k of [-1, 0, 1]) A.drum(set, v + k, [x - w / 2, y - h / 2 + k * h, w, h]); };
/* the higher wheels go round while the one below them passes from 9 to 0 */
const carry = (v, unit, by) => Math.floor(v / unit) + clamp((v % unit - unit + by) / by, 0, 1);
const boxed = (c, x, y, w, h, fn) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); };
const drumShade = (c, x, y, w, h, k) => { const g = c.createLinearGradient(0, y, 0, y + h); [[0, k], [.3, 0], [.7, 0], [1, k]].forEach(([p, a]) => g.addColorStop(p, `rgba(14,15,17,${a})`)); c.fillStyle = g; c.fillRect(x, y, w, h); };
const fuel = inst({ id: 'fuel', name: 'FUEL QUANTITY', x: 1130, y: 196, w: 138, h: 146,
  data: S => ({ v: S.power ? Math.round(S.fuel / 2) * 2 : 0 }), smooth: { v: 3 },
  draw(c, d, A) {
    A.face('fuel');
    const to = -90 + Math.min(d.v * FUSELAGE / 1000, 10) * 18;
    if (d.v > 20) {
      c.save();
      const P = [[1194.6, 270.4]]; for (let a = -100; a < to; a += 4) P.push(around(a, 1.2)); P.push(around(to, 1.2));
      path(c, P, 1); c.clip(); A.put('tape'); c.restore();
    }
    const v = d.v / 10;
    boxed(c, 1161, 274.4, 68, 20.4, () => {
      [[1168, 1000], [1185.4, 100], [1203.4, 10], [1221, 1]].forEach(([x, unit]) => wheel(A, 'dF', unit === 1 ? v : carry(v, unit, 1), x, 284.6, 10, 14.6));
      drumShade(c, 1161, 274.4, 68, 20.4, .8);
    });
  },
  read: S => S.power ? Math.round(S.fuel / 10) * 10 + ' lb' : 'no power' });

/* ---------------- the lights above the dials ---------------- */
function fireCap(c, x, y, arrow) {
  c.save(); c.translate(x, y); c.transform(1, -.01, 0, 1, 0, 0);
  c.shadowColor = 'rgba(255,60,50,.55)'; c.shadowBlur = 5;
  const g = c.createLinearGradient(-35, 0, 35, 0), hot = 'rgb(255,214,176)', red = 'rgb(226,58,56)';
  [[0, red], [.24, hot], [.5, red], [.76, hot], [1, red]].forEach(([p, k]) => g.addColorStop(p, k));
  c.fillStyle = g; c.fillRect(-35, -27, 70, 23);
  c.shadowBlur = 3; c.shadowColor = red;
  c.strokeStyle = 'rgb(206,46,58)'; c.lineWidth = 1.3; c.strokeRect(-34, 7, 68, 19.6);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgb(236,84,92)';
  c.font = '700 14px Arial,Helvetica,sans-serif'; c.save(); c.scale(.86, 1); c.fillText('OVERHT', 0, 17.4); c.restore();
  c.shadowBlur = 0; c.fillStyle = 'rgb(20,12,12)';
  c.save(); c.translate(arrow * -13, -15); c.scale(.86, 1); c.fillText('FIRE', 0, 0); c.restore();
  c.translate(arrow * 17, -15.6); c.scale(arrow, 1);
  path(c, [[-10, -2.3], [2, -2.3], [2, -5], [10, 0], [2, 5], [2, 2.3], [-10, 2.3]], 1); c.fill();
  c.restore();
}
const lights = [
  inst({ id: 'fireLts', name: 'FIRE LIGHTS', x: 918, y: 268, w: 217, h: 80,
    data: S => ({ l: +!!S.caution.fireL, r: +!!S.caution.fireR }),
    draw(c, d) { if (d.l) fireCap(c, 979, 307, -1); if (d.r) fireCap(c, 1089.5, 307, 1); },
    read: S => S.caution.fireL && S.caution.fireR ? 'both lit' : S.caution.fireL ? 'left lit' : S.caution.fireR ? 'right lit' : 'out' }),
  { ...captions({ id: 'masterCau', view: 'engine', name: 'MASTER CAUTION LIGHT', none: 'out', items: [{ lamp: 'masterCaution', words: 'MASTER|CAUTION', at: [1027, 231.5], w: 88, h: 38, px: 16, ink: AMBER }] }), read: S => S.caution.masterCaution ? 'lit' : 'out' },
  captions({ id: 'genLts_engine', view: 'engine', name: 'GENERATOR LIGHTS', deco: true, items: [
    { lamp: 'lhGen', words: 'LH GEN OUT', at: [1662, 469], w: 84, h: 34, turn: -3, px: 13.5, ink: '#d8463f' }, { lamp: 'rhGen', words: 'RH GEN OUT', at: [1662, 516], w: 84, h: 34, turn: -3, px: 13.5, ink: '#d8463f' },
    { lamp: 'busTie', words: 'BUS TIE|OPEN', at: [1661, 561], w: 84, h: 34, turn: -3, px: 13, ink: '#d8463f' }] }),
];

/* ---------------- lights that were on when the photo was taken ----------------
   Lit, it is the photo that shows; otherwise a dark cap goes over it. */
const burnt = (id, name, caps) => {
  const F = caps.map(([, f]) => art.faces[f]).filter(Boolean);
  const x = Math.max(0, Math.min(...F.map(f => f[4]))), y = Math.max(0, Math.min(...F.map(f => f[5])));
  return deco({ id, name, x, y, w: Math.min(1920, Math.max(...F.map(f => f[4] + f[2]))) - x, h: Math.min(1080, Math.max(...F.map(f => f[5] + f[3]))) - y,
    data: S => ({ on: caps.map(([lamp]) => S.caution[lamp] ? 1 : 0).join('') }),
    draw(c, d, A) { caps.forEach(([, f], i) => {
      if (d.on[i] !== '0') return;
      if (!x) { c.save(); c.translate(-1, 0); A.face(f); c.restore(); }          // or a hair of light is left along the edge of the picture
      A.face(f);
    }); } });
};
const keys = rwrKeys({ id: 'rwrKeys_engine', view: 'engine', name: 'RWR BUTTONS', deco: true, art, face: 'rwrOff' });
const burning = [
  burnt('mslLts_engine', 'MISSILE LIGHTS', [['rdr6', 'rdr6Off'], ['rdr7', 'rdr7Off'], ['clTk', 'clOff']]),
  burnt('kyLts_engine', 'KY-28 LIGHT', [['kyPlain', 'kyOff']]),
  { ...keys, draw(c, d, A) { if (!d.on || d.test) keys.draw(c, d, A); } },
  telelights({ id: 'telelight_engine', view: 'engine', name: 'WARNING LIGHTS', deco: true, art, face: 'ctrOff' }),
];

/* ---------------- altimeter ---------------- once round in a thousand feet; 615 in the photo */
const alt = deco({ id: 'alt_engine', name: 'ALTIMETER', x: 652, y: 222, w: 236, h: 236,
  data: S => ({ alt: Math.round(Math.max(0, S.air.alt)), stby: +!!S.stbyAlt }), smooth: { alt: 6 },
  draw(c, d, A) {
    A.face('alt');
    const v = d.alt, ink = 'rgb(33,30,25)';
    c.save(); path(c, [[736.3, 318.8], [751.8, 318.6], [753.8, 371], [738.2, 371.4]], 1); c.clip();
    c.transform(1, 0, .036, 1, -.036 * 345, 0);
    wheel(A, 'd100', v / 100, 745, 345.7, 18, 24.6); drumShade(c, 730, 318, 30, 54, .28); c.restore();
    boxed(c, 688, 329.6, 42.6, 28.8, () => {
      c.fillStyle = ink; c.fillRect(680, 320, 60, 50);
      wheel(A, 'd1000', carry(v, 10000, 100), 699, 346, 13, 16.4); wheel(A, 'd1000', carry(v, 1000, 100), 723, 346, 13, 16.4);
      drumShade(c, 688, 329.6, 42.6, 28.8, .5);
    });
    if (d.stby) {
      c.save(); c.translate(719.2, 305); c.fillStyle = 'rgb(92,24,27)'; c.fillRect(-19, -8.2, 38, 16.4);
      c.fillStyle = 'rgba(12,8,8,.35)'; c.fillRect(-19, -8.2, 38, 1.6); c.fillRect(-19, -8.2, 1.4, 16.4); c.restore();
      put(A, 'stby', 719.4, 305.4);
    }
    const turn = v / 1000 * 360 - 2.2, home = 219.3;
    c.save(); c.translate(769.5, 341.5); c.rotate(turn * RAD);
    c.fillStyle = 'rgb(27,27,25)'; path(c, [[-2.4, 0], [-1.4, -20], [1.4, -20], [2.4, 0]], 1); c.fill(); c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fill();
    c.fillStyle = 'rgb(128,134,132)'; path(c, [[-.7, -17], [-1.3, -58], [1.3, -58], [.7, -17]], 1); c.fill(); c.restore();
    A.put('altH', { rot: turn - home });
  } });

/* ---------------- climb ---------------- */
const VS = [[-6, 95.2], [-5, 106.4], [-4, 119.3], [-3, 138], [-2, 159], [-1.5, 179.2], [-1, 198.4], [-.5, 228.6], [0, 268.4], [.5, 303.5], [1, 340], [1.5, 359.2], [2, 378.2], [3, 396.5], [4, 411], [5, 425.7], [6, 435]];
const vvi = deco({ id: 'vvi_engine', name: 'VERTICAL VELOCITY', x: 716, y: 516, w: 160, h: 158,
  data: S => ({ v: r2(clamp(S.air.vs / 1000, -6, 6)) }), smooth: { v: 5 },
  draw(c, d, A) {
    A.face('vvi');
    const a = angleOf(VS, d.v);
    c.save(); c.translate(795, 595); c.rotate(a * RAD); c.fillStyle = 'rgb(23,24,26)'; c.fillRect(-3.6, -28, 7.2, 32);
    /* the photographed one has a figure showing through it, so this one is drawn, on its measurements */
    const g = c.createLinearGradient(-3.6, 0, 3.6, 0); g.addColorStop(0, 'rgb(112,122,120)'); g.addColorStop(.35, 'rgb(126,136,134)'); g.addColorStop(1, 'rgb(118,128,126)');
    c.shadowColor = 'rgba(120,130,128,.6)'; c.shadowBlur = 1.2; area(c, g, [-3.3, -27.4], [-3.3, -56], [-1.4, -62], [1.4, -62], [3.3, -56], [3.3, -27.4]); c.restore();
  } });

/* ---------------- angle of attack ---------------- its OFF flag is a plain orange one */
const UNITS_AOA = [[0, 273.5], [7, 208], [8, 198], [9, 187.8], [10, 177], [11, 166.8], [12, 157], [15, 129], [20, 88.6], [25, 47], [30, -2.3]];
const aoaG = deco({ id: 'aoaG_engine', name: 'ANGLE OF ATTACK', x: 0, y: 514, w: 132, h: 176,
  data: S => ({ v: r1(clamp(aoa(S), 0, 30)), off: S.power ? 0 : 1 }), smooth: { v: 5 },
  draw(c, d, A) {
    A.face('aoa');
    if (d.off) { area(c, 'rgb(90,38,23)', [83.4, 577.4], [94.6, 576.4], [99, 606.6], [88.6, 607.6]); area(c, 'rgba(14,10,8,.4)', [83.4, 577.4], [94.6, 576.4], [95, 579], [84, 580]); }
    A.put('aoaN', { rot: angleOf(UNITS_AOA, d.v) - 166.8 });
  } });

/* ---------------- airspeed ---------------- only its right edge is in the picture: the needle comes through it from 80 to 250 knots */
const KTS = [[0, 0], [80, 24], [100, 41], [120, 58], [150, 79.5], [200, 113], [300, 180], [365, 222], [600, 300], [850, 350]];
const asi = deco({ id: 'asi_engine', name: 'AIRSPEED', x: 0, y: 226, w: 104, h: 240,
  data: S => ({ a: r1(angleOf(KTS, S.air.ias)) }), smooth: { a: 5 },
  draw(c, d) {
    c.save(); path(c, [[0, 226], [14, 229], [40, 243], [63, 261], [65, 300], [70, 374], [100, 379], [96, 400], [78, 424], [42, 450], [0, 466]], 1); c.clip();
    c.translate(-49.5, 346.4); c.scale(1.55, 1.22); c.rotate(d.a * RAD);
    area(c, 'rgb(22,23,25)', [-2.2, 0], [-1.6, -62], [1.6, -62], [2.2, 0]);
    area(c, 'rgb(126,129,127)', [-.9, -60], [-3.4, -71], [-3.6, -79], [0, -91], [3.6, -79], [3.4, -71], [.9, -60]);
    c.restore();
  } });

/* ---------------- the attitude ball ----------------
   A globe of 178 seen through a window of 126: meridians every thirty degrees, headings along the horizon.
   In the photo it is about 16 degrees right wing down and 12 up. */
const BALL = 178, SKY = 'rgb(35,39,44)', LAND = 'rgb(100,96,84)', BAND = 'rgb(108,111,112)';
const say = (v, a, b) => Math.abs(v) < .5 ? '' : `${Math.round(Math.abs(v))}\u00b0 ${v > 0 ? a : b}`;
const adi = deco({ id: 'adi_engine', name: 'ATTITUDE', x: 236, y: 266, w: 330, h: 354,
  data: S => { const on = adiOn(S); return { on: +on, bank: on ? r1(S.air.bank) : 0, pitch: on ? r1(clamp(S.air.pitch, -80, 80)) : 0, hdg: r1(((S.air.hdg % 360) + 360) % 360), turn: S.power ? r1(clamp(S.air.bank, -25, 25)) : 0 }; },
  smooth: { bank: 6, pitch: 6, turn: 4 },
  draw(c, d, A) {
    A.face('adi');
    const st = Math.sin(d.pitch * RAD), ct = Math.cos(d.pitch * RAD);
    const at = (h, p) => { const u = (h - d.hdg) * RAD, q = p * RAD, x = Math.cos(q) * Math.sin(u), y = Math.sin(q), z = Math.cos(q) * Math.cos(u); return [BALL * x, -BALL * (y * ct - z * st), y * st + z * ct]; };
    const run = (P, ink, w) => { c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); let pen = 0; for (const [x, y, z] of P) { if (z < .1) { pen = 0; continue; } pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = 1; } c.stroke(); };
    const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
    c.save();
    c.beginPath(); c.ellipse(409.6, 426.6, 126.6, 119.6, 0, 0, 7); c.clip();
    c.save();
    c.translate(409.4, 428); c.transform(1, -.017, .035, .97, 0, 0); c.rotate(-d.bank * RAD);
    let g = c.createLinearGradient(0, -130, 0, 130); g.addColorStop(0, 'rgb(75,83,95)'); g.addColorStop(.5, 'rgb(84,89,95)'); g.addColorStop(1, 'rgb(86,87,86)');
    c.fillStyle = g; c.fillRect(-190, -190, 380, 380);
    const rim = span(-88, 88, 44, u => at(d.hdg + u, 0)), low = [[190, 300], [-190, 300]];
    g = c.createLinearGradient(0, -40, 0, 130); g.addColorStop(0, 'rgb(34,33,28)'); g.addColorStop(1, 'rgb(20,20,19)');
    area(c, g, ...rim, ...low);
    c.lineCap = 'butt';
    /* the white band under the horizon, thicker for every other ten degrees */
    const h0 = Math.floor((d.hdg - 60) / 10) * 10;
    for (let h = h0; h < h0 + 130; h += 10) {
      const deep = ((h / 10) % 2 + 2) % 2 ? 1.5 : 2.7;
      area(c, BAND, ...span(h, h + 10.2, 4, u => at(u, 0)), ...span(h + 10.2, h, 4, u => at(u, -deep)));
      run([at(h, 0), at(h, 2.4)], SKY, 1.3); run([at(h + 5, 0), at(h + 5, 1.2)], SKY, 1);
      const n = ((h % 360) + 360) % 360 / 10, [x, y, z] = at(h, 5.4);
      if (n % 3 && z > .4) put(A, 't' + n, x, y);
    }
    run(rim, 'rgb(24,26,28)', 2);
    for (let h = Math.floor((d.hdg - 75) / 30) * 30; h <= d.hdg + 75; h += 30) {
      const n = ((h % 360) + 360) % 360 / 30, wide = String(['N', 3, 6, 'E', 12, 15, 'S', 21, 24, 'W', 30, 33][n]).length > 1 ? 18 : 13;
      const tick = (p, r, ink, w) => { const [x, y, z] = at(h, p); if (z > .15) line(c, ink, w, [x - r, y], [x + r, y]); };
      for (const [a, b] of [[14.5, 41], [51.5, 86]]) run(span(a, b, 14, p => at(h, p)), SKY, 2.1);
      for (const [p, r] of [[20, 5.5], [30, 14], [40.5, 5.5], [52, 5.5], [60, 14], [70, 5]]) tick(p, r, SKY, 1.9);
      run(span(-16, -86, 20, p => at(h, p)), LAND, 1.7);
      for (const [p, r] of [[-22, 4.5], [-32, 10], [-42, 4.5], [-52, 10]]) tick(p, r, LAND, 1.5);
      const mark = (set, p, dash, ink) => { const [x, y, z] = at(h, p); if (z < .35) return; put(A, set + n, x, y); if (dash) { line(c, ink, 1.8, [x - wide - 5.5, y], [x - wide + 1, y]); line(c, ink, 1.8, [x + wide - 1, y], [x + wide + 5.5, y]); } };
      mark('k', 9.4, 1, SKY); mark('k', 46.3); mark('l', -11.4, 1, LAND);
    }
    c.restore();
    /* the window has depth: darker round its edge, most of all at the top */
    g = c.createRadialGradient(409.6, 433, 98, 409.6, 428, 127); g.addColorStop(0, 'rgba(20,20,20,0)'); g.addColorStop(.72, 'rgba(20,20,19,.16)'); g.addColorStop(.93, 'rgba(20,20,18,.55)'); g.addColorStop(1, 'rgba(22,21,18,.95)');
    c.fillStyle = g; c.fillRect(280, 300, 260, 256);
    /* on the glass: two bars that are parked out of the way, and the little jet */
    c.lineJoin = 'round'; c.lineCap = 'round';
    line(c, 'rgba(38,33,25,.92)', 3.6, [282, 442.6], [328, 438.4], [333, 436.4], [334.4, 431.4]); line(c, 'rgba(30,30,28,.92)', 3.4, [535, 435.6], [500, 436.8], [481, 435.2], [477, 429]);
    const jet = (ink, w) => { line(c, ink, w, [328, 429.8], [380, 429]); line(c, ink, w, [428, 428], [480, 426.8]); c.strokeStyle = ink; c.lineWidth = w * .86; c.beginPath(); c.moveTo(371, 430); c.bezierCurveTo(380, 438, 383, 442.4, 388, 442.4); c.bezierCurveTo(394, 442, 399, 428.6, 404.6, 428.4); c.bezierCurveTo(410, 428.6, 415, 441.6, 421.6, 441.6); c.bezierCurveTo(427, 441.4, 431, 435, 438, 428.4); c.stroke(); };
    c.save(); c.translate(.6, 1.2); jet('rgba(14,14,14,.45)', 3.4); c.restore(); jet('rgb(124,125,121)', 2.6);
    c.restore();
    /* two pointers for the bank, outside the window */
    const rot = 17 - d.bank * 1.06;
    c.save(); c.translate(409.4, 428); c.scale(1, .965); c.rotate(rot * RAD); c.scale(1, 1 / .965); c.translate(-409.4, -428); A.put('adiT'); A.put('adiB'); c.restore();
    A.put('turn', { dx: -13.6 + d.turn * .75 });
    if (!d.on) {
      const red = 'rgb(100,27,31)', dark = 'rgba(16,10,10,.4)';
      c.save(); c.translate(409.6, 428);
      const flag = (P, a, b) => { c.shadowColor = 'rgba(8,8,8,.7)'; c.shadowBlur = 3; soft(c, red, ...P); c.shadowBlur = 0; const s = c.createLinearGradient(...a, ...b); s.addColorStop(0, 'rgba(16,10,10,0)'); s.addColorStop(1, dark); c.fillStyle = s; path(c, P, 1); c.fill(); };
      flag([[-37, -147], [-12, -152], [12, -148], [19, -139], [17, -127], [-4, -126], [-21, -131]], [0, -128], [-6, -152]);
      flag([[-163, -27], [-152, -34], [-139, -26], [-135, -10], [-137, 3], [-147, 8], [-160, 4], [-165, -10]], [-138, 0], [-164, -20]);
      const arc = (r, a, b) => span(a, b, 8, q => [Math.sin(q * RAD) * r, -Math.cos(q * RAD) * r * .965]);
      flag([...arc(152, 257, 231), ...arc(131, 231, 257)], [-110, 40], [-150, 70]);
      c.translate(Math.sin(244 * RAD) * 141.5, -Math.cos(244 * RAD) * 141.5 * .965); c.rotate(64 * RAD); put(A, 'fOff', 0, .4);
      c.restore();
    }
  } });

/* ---------------- the standby horizon ---------------- a drum that rolls, 17.5 pixels to ten degrees */
const TEN = 17.5;
const sai = deco({ id: 'sai_engine', name: 'STANDBY ATTITUDE', x: 722, y: 744, w: 146, h: 126,
  data: S => { const on = saiOn(S); return { on: +on, bank: on ? r1(S.air.bank) : 0, pitch: on ? r1(clamp(S.air.pitch, -60, 60)) : 0 }; }, smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    c.save();
    c.beginPath(); c.ellipse(803.6, 807, 57, 55.4, -.08, 0, 7); c.clip();
    c.fillStyle = 'rgb(18,18,19)'; c.fillRect(740, 740, 130, 130);
    c.translate(803.4, 807); c.transform(1, -.085, .03, 1, 0, 0);
    c.save(); c.rotate(-d.bank * RAD);
    const y0 = d.pitch / 10 * TEN;
    c.save(); c.beginPath(); c.rect(-47, -80, 94, 160); c.clip();
    let g = c.createLinearGradient(-47, -40, 47, 40); g.addColorStop(0, 'rgb(82,92,104)'); g.addColorStop(.5, 'rgb(100,109,118)'); g.addColorStop(1, 'rgb(98,102,103)');
    c.fillStyle = g; c.fillRect(-50, -90, 100, 180);
    g = c.createLinearGradient(0, y0, 0, y0 + 60); g.addColorStop(0, 'rgb(33,27,15)'); g.addColorStop(.4, 'rgb(22,18,12)'); g.addColorStop(1, 'rgb(14,13,12)');
    c.fillStyle = g; c.fillRect(-50, y0, 100, 260);
    line(c, 'rgba(84,58,30,.7)', 1.2, [-47, y0], [47, y0]);
    const DARK = 'rgb(38,44,52)', PALE = 'rgb(102,90,72)';
    for (let t = -7; t <= 7; t++) {
      if (!t) continue;
      const y = y0 - t * TEN, up = t > 0, ink = up ? DARK : PALE;
      if (Math.abs(y) > 66) continue;
      if (t % 3 === 0) { line(c, ink, 1.5, [-46, y], [-21, y]); line(c, ink, 1.5, [21, y], [46, y]); line(c, ink, 1.4, [-7, y], [7, y]); put(A, (up ? 's' : 'g') + Math.abs(t), -13.5, y); put(A, (up ? 's' : 'g') + 0, 13.5, y); }
      else line(c, ink, 1.6, [-42, y], [42, y]);
    }
    line(c, DARK, 1.5, [0, y0 - 1], [0, y0 - 130]); line(c, PALE, 1.4, [0, y0 + 1], [0, y0 + 130]);
    for (let t = 1; t < 14; t += 2) for (const s of [1, -1]) line(c, s > 0 ? DARK : PALE, 1.4, [-5, y0 - s * t * TEN / 2], [5, y0 - s * t * TEN / 2]);
    put(A, 'sCLI', -17, y0 - 1.5 * TEN); put(A, 'sMB', 16, y0 - 1.5 * TEN); put(A, 'gDI', -14, y0 + 1.5 * TEN); put(A, 'gVE', 15, y0 + 1.5 * TEN);
    c.restore();
    c.restore();
    /* the little jet, on the glass */
    c.lineCap = 'round'; line(c, 'rgba(24,27,32,.9)', 1.8, [-22, 1.6], [-17, 7.6], [-8, 10.4], [3, 10.4], [12, 6.6], [18, .6]);
    c.fillStyle = 'rgba(16,18,20,.35)'; c.fillRect(-43, -1.4, 24, 6); c.fillRect(16, -1.4, 24, 6);
    c.fillStyle = 'rgb(122,127,129)'; c.fillRect(-43, -2.6, 24, 5); c.fillRect(16, -2.6, 24, 5); c.beginPath(); c.arc(0, -.4, 2.8, 0, 7); c.fill();
    c.restore();
    c.save(); c.beginPath(); c.ellipse(803.6, 807, 57.6, 56, -.08, 0, 7); c.clip();
    g = c.createRadialGradient(803.6, 810, 40, 803.6, 807, 58); g.addColorStop(0, 'rgba(16,17,18,0)'); g.addColorStop(.6, 'rgba(16,17,18,.2)'); g.addColorStop(.9, 'rgba(18,18,19,.7)'); g.addColorStop(1, 'rgba(22,22,23,1)');
    c.fillStyle = g; c.fillRect(740, 744, 130, 126); c.restore();
    if (!d.on) {
      c.save(); c.translate(803.5, 809); c.shadowColor = 'rgba(8,8,8,.7)'; c.shadowBlur = 2.5;
      const f = c.createLinearGradient(-70, 20, -40, -28); f.addColorStop(0, 'rgb(70,20,24)'); f.addColorStop(1, 'rgb(106,30,33)');
      soft(c, f, [-38, -30], [-57, -28], [-65, -12], [-70, 6], [-73, 27], [-68.4, 27.4], [-63, 9], [-55, -8], [-39, -22]);
      c.restore();
    }
  } });

/* ---------------- HSI ----------------
   The card, its bug and the course arrow turn together under a line on the glass. The ring lies at a slant:
   L takes a flat circle onto it. It was photographed on 42 degrees. */
const HX = 428.54, HY = 856.59, L = [127.91, -23.19, 19.39, 117.63], DET = L[0] * L[3] - L[1] * L[2], BACK = [L[3] / DET, -L[1] / DET, -L[2] / DET, L[0] / DET];
const MODE = { TAC: 'hTAC', MAN: 'hMAN', ILS: 'hILS' };
const hsi = deco({ id: 'hsi_engine', name: 'HSI', x: 236, y: 700, w: 372, h: 364,
  data: S => ({ hdg: r1(((S.air.hdg % 360) + 360) % 360), mode: hsiMode(S), miles: cni(S) && S.sw.navComp !== 'off' ? 1 : 0 }),
  draw(c, d, A) {
    A.face('hsi');
    c.save(); c.translate(HX, HY); c.transform(...L, 0, 0); c.rotate((42 - d.hdg) * RAD); c.transform(...BACK, 0, 0); c.translate(-HX, -HY); A.face('hsiCard'); c.restore();
    A.put('hsiMid'); A.put('hsiLine');
    if (d.mode !== 'NAV') { A.face('navOff'); if (MODE[d.mode]) A.put(MODE[d.mode]); }
    if (!d.miles) A.face('miles');
  } });

export const gauges = [...engine, fuel, ...lights, ...burning, alt, vvi, aoaG, asi, adi, sai, hsi];
