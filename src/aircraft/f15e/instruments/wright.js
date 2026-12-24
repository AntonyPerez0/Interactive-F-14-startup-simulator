/* ============================================================
   F-15E · INSTRUMENTS · THE WSO'S RIGHT CONSOLE
   Read here: the three FAIL lights. To look right only: the FLOW window and the pressure
   of the oxygen, whose supply lever stands in another picture, and the BRT knob of the
   upfront control at the upper left.

   The console was measured from the white rings round its switches, which are all alike.
   `E` is one step across the lettering and one up it, as they lie at the dial: a needle is
   turned on the flat dial and seen through E. The scale is the printed marks, one by one,
   from there. The top of the hand controller stands in front of the marks above 75.
   ============================================================ */
import { art } from './wright.art.js';
import { angleOf } from '../../kit/dials.js';
import { failLts, FAILLTS, AMBER } from './glass.js';
import * as own from '../systems.js';

const view = 'wright', RAD = Math.PI / 180;
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* the same without corners: each point only pulls the line its way */
const round = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % P.length], m = [(x + u) / 2, (y + v) / 2]; if (!i) { const l = P[P.length - 1]; c.moveTo((l[0] + x) / 2, (l[1] + y) / 2); } c.quadraticCurveTo(x, y, ...m); }); c.closePath(); };

/* ---------------- oxygen pressure ---------------- */
const PSI = { p: [612.7, 389.7], E: [12.27, -19.79, 24.15, 10.29], home: -56.3,
  scale: [[0, -56.3], [15, -39.3], [20, -33.6], [25, -27.2], [30, -20.2], [35, -13.6], [40, -6.9], [45, -.3], [50, 6.4], [55, 12.9], [60, 19.3], [65, 25.3], [70, 31.6], [75, 38]] };
const GRIP = [[555, 335], [590, 335], [592, 352], [597, 361], [601, 369], [607, 377], [614, 385], [624, 391], [624, 415], [555, 415]];      // left of the hand controller
const oxyPsi = deco({ id: 'wOxyPsi_wright', name: 'OXYGEN PRESSURE, REAR', x: 560, y: 346, w: 62, h: 70,
  data: S => ({ v: own.oxyPsi(S, 1) }), smooth: { v: 4 },
  draw(c, d, A) {
    if (d.v < .05) return;             // that is the photo
    const { p, E, home, scale } = PSI;
    A.face('psi');
    c.save(); path(c, GRIP); c.clip();
    c.translate(...p); c.transform(...E, 0, 0); c.rotate((angleOf(scale, d.v) - home) * RAD); c.transform(...inv(E), 0, 0); c.translate(-p[0], -p[1]);
    A.put('psiN');
    c.restore();
  },
  read: S => own.oxyPsi(S, 1) + ' psi' });

/* ---------------- the blinker ----------------  a white plate that rolls up behind the slot, shaded by its upper edge */
const SLOT = [[533.2, 544.6], [539.5, 533.5], [545, 522.6], [550, 516.4], [558.3, 513], [567.2, 513.2], [573.4, 516.4], [576.6, 523.3], [572.5, 531.7], [566.7, 543.3], [560, 551.2], [553.3, 553.4], [545, 552.2], [537.5, 548.6]];
const oxyFlow = deco({ id: 'wOxyFlow_wright', name: 'OXYGEN FLOW, REAR', x: 530, y: 508, w: 50, h: 50,
  data: S => ({ v: own.breath(S, 1) }), smooth: { v: 14 },
  draw(c, d) {
    if (d.v < .02) return;
    c.save(); round(c, SLOT); c.clip();
    const g = c.createLinearGradient(546, 517, 564, 545);
    g.addColorStop(0, 'rgb(74,74,76)'); g.addColorStop(.22, 'rgb(138,138,135)'); g.addColorStop(.6, 'rgb(176,174,168)'); g.addColorStop(1, 'rgb(182,180,173)');
    c.globalAlpha = d.v; c.fillStyle = g; c.translate(4 * (1 - d.v), 9 * (1 - d.v)); c.fillRect(526, 504, 58, 56);
    c.restore();
  },
  read: S => own.breath(S, 1) ? 'white' : 'black' });

/* ---------------- the BRT knob ----------------  photographed at BRT. It turns as far as the one in the picture it is worked in */
const TURN = { min: 47, mid: -156.5, brt: 0 };
const ufcPwr = deco({ id: 'wUfcPwr_wright', name: 'UFC BRIGHTNESS KNOB, REAR', x: 163, y: 252, w: 50, h: 51,
  data: S => ({ a: TURN[S.sw.wUfcPwr] ?? 0 }), smooth: { a: 10 },
  draw(c, d, A) { if (Math.abs(d.a) > .2) A.put('brt', { rot: d.a }); },
  read: S => S.sw.wUfcPwr });

/* ---------------- the FAIL lights ----------------
   The letters are printed on the dark caps, and the lamp lights those: a plain narrow sans, two thirds of the
   cap's width. So they are drawn where the photo has them, on a cap of 600 by 333. */
const FAIL = [[[222, 95], [160, 95], [160, 230]], [[160, 156], [214, 156]], [[261, 240], [308, 95], [353, 240]], [[280, 188], [336, 188]], [[376, 95], [376, 230]], [[411, 95], [411, 230], [478, 230]]];
const letters = c => { c.beginPath(); FAIL.forEach(l => l.forEach(([x, y], n) => n ? c.lineTo(x, y) : c.moveTo(x, y))); };
const failLt = failLts({ id: 'wFailLts', view, name: 'ICS, RWR AND EWWS FAIL LIGHTS' });
failLt.draw = (c, d) => FAILLTS.wright.forEach(([a, b, e, f], i) => {
  if (d.on[i] !== '1') return;
  c.save();
  path(c, [a, b, f, e]); c.fillStyle = 'rgb(6,7,7)'; c.fill(); c.clip();
  c.transform((b[0] - a[0]) / 600, (b[1] - a[1]) / 600, (e[0] - a[0]) / 333, (e[1] - a[1]) / 333, ...a);
  c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 3;
  letters(c);
  c.strokeStyle = 'rgba(255,200,30,.05)'; for (const w of [70, 54, 40, 30]) { c.lineWidth = w; c.stroke(); }         // the glow round them
  c.beginPath(); c.rect(0, 84, 600, 152); c.clip();                // the feet of the A are cut level
  letters(c); c.strokeStyle = AMBER; c.lineWidth = 17; c.stroke();
  c.restore();
});

export const gauges = [
  failLt,
  oxyPsi, oxyFlow, ufcPwr,
];
