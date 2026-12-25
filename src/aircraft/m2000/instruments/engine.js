/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · ENGINE AND FUEL
   The right side of the main panel: N and Tt7, the fuel flow, JAUG and DETOT, the radar warning
   scope, PC and DEMAR. To look right only: the two bars of the feeder tanks with their window, the
   HSI, the missile panel, the right half of the radar screen and three switches worked elsewhere.

   The faces behind the needles are real: the guide has the same dials on pages 74 and 110 with the
   needles elsewhere, and the HSI on pages 38, 82, 317, 358, 359 and 361 with another heading. They were laid
   over this photo, so nothing is painted but the clean glass. Marks are the middles of the
   printed ones in photo pixels; a needle points from where it turns at the mark.
   ============================================================ */
import { art } from './engine.art.js';
import { counter, engLts, fuelFlow, fuelPanel, ppa, rwr, vtb } from './glass.js';
import { needle } from '../../kit/needles.js';
import * as own from '../systems.js';

const view = 'engine', RAD = Math.PI / 180, INK = 'rgb(236,235,229)';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const area = (c, ink, P) => { c.fillStyle = ink; path(c, P); c.closePath(); c.fill(); };
/* the angle from the middle to each mark, running on past 360 */
const angle = ([x, y], [cx, cy]) => Math.atan2(x - cx, cy - y) / RAD;
const scaleOf = (c, marks) => { let last = null; return marks.map(([v, x, y]) => { let a = angle([x, y], c); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); };

/* ---------------- N ---------------- a needle, and under it two wheels that say the same: tens and ones, the larger ones above */
const NC = [888.7, 300.3], NS = scaleOf(NC, [[0, 836.5, 351], [5, 831, 336.5], [10, 820.5, 326], [15, 822.5, 310.5], [20, 817.5, 297.3], [25, 825, 283.5], [30, 826, 268.8], [35, 838, 258.5], [40, 844.8, 246], [45, 860.3, 242], [50, 873, 235.5], [55, 887.2, 235], [60, 900, 235.5], [65, 914, 240.8],
  [70, 927.5, 243.5], [75, 935.5, 257], [80, 947.3, 265], [85, 949, 280.8], [90, 955.5, 293], [95, 951, 308.1], [100, 952, 322.4], [105, 942, 334], [110, 937, 347.5]]);
const dialN = needle({ id: 'n1', view, name: 'N', x: 810, y: 230, w: 158, h: 160, art, face: 'n1', hands: [{ put: 'n1', home: angle([838.6, 264.2], NC), scale: NS, value: own.n1 }] });
/* one wheel: `at` is what stands in the middle. It is round, so what goes over the edge gets flat */
function wheel(c, at, x, y, say, [X, Y, w, h], dash) {
  c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
  for (let k = Math.floor(at) - 1; k <= Math.floor(at) + 2; k++) {
    const a = (k - at) * 30.5 * RAD; if (Math.abs(a) > 1.35) continue;
    c.save(); c.translate(x, y - Math.sin(a) * 32.4); c.scale(1, Math.cos(a)); c.globalAlpha = .55 + .45 * Math.cos(a);
    const s = say(k); if (s.length > 1) counter(c, s[0], [-11, 0], [-11, 0], 10, 14.4, { ink: INK, thick: 2.5 });
    if (s) counter(c, s[s.length - 1], [0, 0], [0, 0], 9.4, 13.6, { ink: INK, thick: 2.3 });
    if (dash) { c.fillStyle = INK; c.fillRect(6.4, -.8, 8.8, 1.6); c.globalAlpha *= .5; c.fillRect(12, -9.6, 3, 1.6); }
    c.restore();
  }
  c.restore();
}
const n1 = { ...dialN, data: S => ({ ...dialN.data(S), n: r1(clamp(own.n1(S), 0, 110)) }), smooth: { a0: 5, n: 5 },
  draw(c, d, A) {
    A.face('n1');
    const one = d.n % 10, ten = Math.floor(d.n / 10) + clamp(one - 9, 0, 1);
    wheel(c, ten, 877.7, 358.8, k => String((k + 11) % 11), [860.5, 341.6, 26.4, 36.2]); wheel(c, one, 898.2, 358.6, k => String((k + 10) % 10), [888.6, 338.4, 26, 41.6], true);
    /* its tail, as black as the dial, with a small ring at the end */
    c.save(); c.translate(...NC); c.rotate((d.a0 + 180) * RAD); c.lineCap = 'round'; c.strokeStyle = 'rgba(30,30,29,.6)'; c.lineWidth = 2.8; path(c, [[0, -6], [0, -21]]); c.stroke(); c.strokeStyle = 'rgba(120,119,114,.5)'; c.lineWidth = .8; path(c, [[1.2, -6], [1.5, -20]]); c.stroke();
    c.beginPath(); c.arc(0, -25, 3.6, 0, 7); c.fillStyle = 'rgba(32,32,31,.7)'; c.fill(); c.strokeStyle = 'rgba(104,103,99,.55)'; c.stroke(); c.restore();
    A.put('n1', { rot: d.a0 - angle([838.6, 264.2], NC) });
  },
  read: S => own.n1(S).toFixed(0) + ' %' };

/* ---------------- Tt7 ---------------- */
const TC = [884.3, 490], tt7 = needle({ id: 'tt7', view, name: 'Tt7', x: 810, y: 398, w: 158, h: 122, art, face: 'tt7',
  hands: [{ put: 'tt7', home: angle([927.4, 451.2], TC), value: S => own.tt7(S) / 100, scale: scaleOf(TC, [[0, 818.5, 509.8], [.5, 817.5, 498.5], [1, 815, 486.3], [1.5, 821, 474.3], [2, 822, 461.8], [2.5, 831.3, 452.8], [3, 837.8, 441.5], [3.5, 850, 436], [4, 859.5, 427.8], [4.5, 872.4, 427.5], [5, 884.5, 422.5],
    [5.5, 896, 427], [6, 908.5, 426.8], [6.5, 918, 435.5], [7, 929.8, 439.5], [7.5, 935.5, 450.8], [8, 944.8, 458.8], [8.5, 945.5, 471], [9, 951, 482.7], [9.5, 947.5, 494.3], [10, 946.5, 506.5]]) }],
  read: S => own.tt7(S).toFixed(0) + ' \u00b0C' });

/* ---------------- the feeder tanks ---------------- two white bars from 0 up, and the window that says which tanks are empty: lit cut out of page 119 */
const LEFT = { x: [836.2, 843.2, 838.6, 845.6], y: [927, 895, 866, 837.4, 809, 779, 749.3, 718.7] }, RIGHT = { x: [1007.6, 1014, 1012, 1018.6], y: [917, 885, 856.6, 828.2, 799.8, 770, 741, 710.8] };
const bar = (c, s, v) => {
  if (v < .02) return; const i = Math.min(6, Math.floor(v)), y = s.y[i] + (s.y[i + 1] - s.y[i]) * (v - i), f = (s.y[0] - y) / (s.y[0] - s.y[6]), l = s.x[0] + (s.x[2] - s.x[0]) * f, r = s.x[1] + (s.x[3] - s.x[1]) * f, P = [[s.x[0], s.y[0] + .2], [l, y], [r, y - .4], [s.x[1], s.y[0] - .2]];
  c.save(); c.globalAlpha = .4; area(c, 'rgb(226,226,221)', P.map(([X, Y], n) => [X + (n < 2 ? -.5 : .5), Y + (n % 3 ? -.5 : .5)])); c.restore(); area(c, 'rgb(222,222,217)', P);
};
const bars = { id: 'bars_engine', view, kind: 'inst', deco: true, name: 'FEEDER TANKS', x: 828, y: 706, w: 200, h: 228, art,
  data: S => { const { bar: b, v, av, rl } = own.fuelPicture(S); return { b, v, av, rl }; }, smooth: { b: 3 },
  draw(c, d, A) { A.face('bars'); bar(c, LEFT, d.b); bar(c, RIGHT, d.b); if (d.rl) A.put('rl'); if (d.av) A.put('av'); if (d.v) A.put('v'); },
  read: () => '' };

/* ---------------- the HSI ----------------
   The card is flat and a little askew in this photo: DIAL lays a circle of radius 1 into it, and the needles and the cup of the mode knob are measured on page 33 in that circle. The thin needle keeps to north on the card in
   every picture of the guide, and lies across while the INS has nothing to say (as in `main`); the wide one shows the way to the next point. The top of the dial lies in shadow, and that is laid on last */
const DIAL = [134.31, -1.73, -1.73, 128.75, 575.12, 617.14], NORTH = 5, turn = v => ({ x: r3(Math.cos(v * RAD)), y: r3(Math.sin(v * RAD)) }), back = (x, y) => Math.atan2(y, x) / RAD;
const MODES = { cvnav: 230.7, nav: 209.4, tac: 189.2, vad: 167.6, rho: 149.4, theta: 127.4, tel: 106.8 };                                   // from the top, to the marks
const hsi = { id: 'hsi_engine', view, kind: 'inst', deco: true, name: 'HSI', x: 434, y: 480, w: 312, h: 306, art,
  data: S => { const { card, brg, dist, flag } = own.hsiPicture(S), a = turn(card), b = turn(brg - card), t = turn(own.navOk(S) ? -card : 90); return { cx: a.x, cy: a.y, bx: b.x, by: b.y, tx: t.x, ty: t.y, dist, flag, m: MODES[S.sw.hsiMode] ?? MODES.nav }; }, smooth: { cx: 6, cy: 6, bx: 5, by: 5, tx: 6, ty: 6, m: 12 },
  draw(c, d, A) {
    A.face('hsi');
    if (d.flag) for (const P of [[[601.6, 614.4], [630.2, 613.4], [630.4, 629.2], [601.8, 630.2]], [[559.4, 641.4], [591.2, 640.4], [591.2, 656.2], [559.4, 657.2]]]) { area(c, 'rgb(206,72,42)', P); area(c, 'rgba(70,14,6,.5)', [P[0], P[1], [P[1][0], P[1][1] + 1.1], [P[0][0], P[0][1] + 1.1]]); }
    const lie = f => { c.save(); c.translate(DIAL[4], DIAL[5]); c.transform(DIAL[0], DIAL[1], DIAL[2], DIAL[3], 0, 0); f(); c.restore(); }, hdg = back(d.cx, d.cy);
    lie(() => { c.scale(1 / 268, 1 / 268); A.put('card', { rot: -hdg - NORTH, dx: -300, dy: -300 }); });
    /* which source is chosen: a cup round its name, open to the middle, and a stroke from it to the mark */
    lie(() => { c.rotate(d.m * RAD); c.strokeStyle = INK; c.lineCap = 'butt'; c.lineWidth = .021; c.beginPath(); c.arc(0, -.499, .081, Math.PI, Math.PI * 2); c.stroke(); c.lineWidth = .031; path(c, [[0, -.575], [0, -.682]]); c.stroke(); });
    [...d.dist].forEach((t, i) => counter(c, t, [522.4 + i * 34.1, 566 - i * 1], [522.4 + i * 34.1, 566 - i * 1], 13.4, 24.6, { ink: INK, thick: 3.4 }));
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.strokeStyle = c.fillStyle = INK;
    lie(() => { c.rotate(back(d.tx, d.ty) * RAD); c.lineWidth = .024; path(c, [[0, .89], [0, -.72]]); c.stroke(); area(c, INK, [[-.038, -.712], [.038, -.712], [0, -.866]]); });
    lie(() => { c.rotate(back(d.bx, d.by) * RAD); c.lineWidth = .0155; c.beginPath(); c.moveTo(-.077, .682); c.lineTo(-.077, -.68); c.quadraticCurveTo(-.07, -.727, -.03, -.727); c.lineTo(.03, -.727); c.quadraticCurveTo(.07, -.727, .077, -.68); c.lineTo(.077, .682); c.stroke(); path(c, [[-.12, -.727], [.12, -.727], [0, -.871]]); c.closePath(); c.stroke(); c.lineWidth = .0165; path(c, [[0, .691], [0, .884]]); c.stroke(); });
    A.put('hub'); A.put('shade'); A.put('lubber');
    if (Math.abs(d.m - MODES.nav) > .2) A.put('modeK', { rot: MODES.nav - d.m });          // the knob itself, photographed at NAV
  },
  read: () => '' };

/* ---------------- switches that are worked in other pictures ---------------- the photo has RAD ALT at A, the missile switch at AUTO and nothing of ZB / H / SELH, whose lever only shows at SELH */
const switches = { id: 'sw_engine', view, kind: 'inst', deco: true, name: 'SWITCHES', x: 14, y: 0, w: 122, h: 222, art,
  data: ({ sw }) => ({ ra: sw.radAltPower, h: sw.hudAlt }),
  draw(c, d, A) { if (d.ra !== 'off') A.face(d.ra === 'on' ? 'radOn' : 'radTest'); if (d.h === 'selh') A.put('selh', { dx: -5, dy: -172 }); },
  read: () => '' };
const missile = { id: 'missileSel_engine', view, kind: 'inst', deco: true, name: 'MISSILE SWITCH', x: 438, y: 818, w: 54, h: 54, art,
  data: ({ sw }) => ({ m: sw.missileSel }), draw(c, d, A) { if (d.m !== 'auto') A.face(d.m === 'g' ? 'misG' : 'misD'); }, read: () => '' };

/* ---------------- what is outside ---------------- the photo is over fields and a lake. On its wheels the jet stands on concrete: that of page 73, laid out flat and seen from here */
const apron = { id: 'apron_engine', view, kind: 'inst', deco: true, name: 'OUTSIDE', x: 964, y: 0, w: 956, h: 930, art,
  data: S => ({ on: own.airborne(S) ? 0 : 1 }), draw(c, d, A) { if (d.on) A.face('apron'); }, read: S => own.airborne(S) ? 'fields and a lake' : 'concrete' };

export const gauges = [
  apron,
  rwr({ id: 'rwr', view, name: 'RADAR WARNING', art, face: 'rwr' }),
  engLts({ id: 'engLts', view, name: 'PC AND DEMAR', art, face: 'pc' }),
  n1, tt7,
  fuelFlow({ id: 'ff', view, name: 'FUEL FLOW', art, face: 'ff' }),
  fuelPanel({ id: 'fuelQ', view, name: 'JAUG AND DETOT', art, face: 'fuel' }),
  bars, hsi, switches, missile,
  ppa({ id: 'ppa_engine', view, deco: true, art, face: 'ppa' }),
  vtb({ id: 'vtb_engine', view, deco: true }),
];
