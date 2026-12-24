/* ============================================================
   AV-8B · INSTRUMENTS · CAUTION LIGHTS
   The caution and advisory panel, the hydraulic pressures and the accumulator. Only to look
   right: the cabin altimeter, the top of the voltmeter and, at the lower edge, the BATT and GEN
   switches, which are worked in elec.

   The dials are seen at a slant, so they are ovals: `E` makes a round one, a unit across, into
   the one in the photo, and `c` is its middle. `marks` are the outer ends of the printed marks
   in photo pixels, measured one by one, `at` is what the needle turns about and `tip` where it
   pointed.
   The photo is a lamp test: `panel` is the panel with the words put out, and each word is cut
   out by itself and laid back when its light is on.
   ============================================================ */
import { art } from './caut.art.js';
import { cautPanel, hydPanel } from './glass.js';
import * as own from '../systems.js';

const view = 'caut', RAD = Math.PI / 180;
const inst = o => ({ view, kind: 'inst', art, ...o }), deco = o => inst({ deco: true, ...o });
const inv = ([a, b, c, d]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k]; };
/* the way from one point of the photo to another, on the round dial: degrees clockwise from the top */
const way = (g, [x0, y0], [x, y]) => { const [a, b, c, d] = g.Ei, u = x - x0, v = y - y0; return Math.atan2(a * u + b * v, -(c * u + d * v)) / RAD; };
function dial(g) {
  g.Ei = inv(g.E); let last = null;
  g.scale = g.marks.map(([v, x, y]) => { let a = way(g, g.c, [x, y]); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; });
  g.home = way(g, g.at, g.tip);
  return g;
}
const angle = (g, v) => {
  const s = g.scale;
  if (v <= s[0][0]) return s[0][1] - Math.min(s[0][0] - v, 1) * (g.under || 0);           // under the first mark it has a little way to go to its stop
  for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
  return s[s.length - 1][1];
};
/* cut-outs of the needle of g, turned to a value */
function turn(c, A, g, v, ...names) {
  const [x, y] = g.at, [a, b, d, e] = g.E, [p, q, r, s] = g.Ei;
  c.save(); c.translate(x, y); c.transform(a, d, b, e, 0, 0); c.rotate((angle(g, v) - g.home) * RAD); c.transform(p, r, q, s, 0, 0); c.translate(-x, -y);
  for (const n of names) A.put(n);
  c.restore();
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const inside = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip(); };

/* ---------------- battery voltmeter ---------------- volts. 15 is the first mark; dead, it lies just under it */
const VOLT = dial({ c: [631.9, 1083.6], E: [51.94, -1.39, -1.39, 39.42], at: [633.6, 1082.7], tip: [655.5, 1052.8], marks: [[15, 589.3, 1108.0], [20, 592.0, 1070.4], [24, 617.5, 1046.0], [25, 628.8, 1044.5], [26, 640.1, 1044.6], [27, 650.3, 1046.3], [28, 659.9, 1049.6], [29, 668.3, 1054.0], [30, 675.7, 1059.5]] });
VOLT.under = 14;
const volt = { name: 'BATTERY', data: S => ({ v: r1(S.volts) }), smooth: { v: 4 }, draw(c, d, A) { A.face('volt'); turn(c, A, VOLT, d.v, 'voltN'); }, read: S => S.volts < 1 ? '0 V' : S.volts.toFixed(1) + ' V' };

/* ---------------- accumulator ---------------- thousands of psi. The lower edge of its window hides the root of the needle */
const ACCU = dial({ c: [214.4, 580.2], E: [86.21, 0.0, 0.0, 80.17], at: [214.4, 580.2], tip: [247, 524.3], marks: [[1, 162.5, 529.5], [2, 204, 511.5], [3, 247.5, 518.5]] }), LID = [[120, 440], [300, 440], [300, 575], [270, 568], [238, 564.6], [216, 565.2], [190, 570], [120, 600]];
const accu = { name: 'ACCUMULATOR', data: S => ({ p: r2(S.acc / 1000) }), smooth: { p: 4 }, draw(c, d, A) { A.face('accu'); c.save(); inside(c, LID); turn(c, A, ACCU, d.p, 'accuN'); c.restore(); }, read: S => S.acc.toFixed(0) + ' psi' };

/* ---------------- cabin pressure altitude ---------------- thousands of feet, with a dark weight behind the needle */
const CABIN = dial({ c: [969.0, 732.1], E: [128.45, -5.94, -5.94, 116.54], at: [969.0, 732.1], tip: [912.5, 808.5], marks: [[0, 978, 848], [5, 911, 840], [10, 860, 803], [15, 840, 744], [20, 857, 684], [25, 903, 639], [30, 963, 616.5], [35, 1026, 623], [40, 1077, 658.5], [45, 1097, 717.5], [50, 1081.5, 778]] });
const alt = S => Math.max(0, Math.min(8000, S.air.alt));
const cabin = { name: 'CABIN PRESSURE ALTITUDE', data: S => ({ a: r1(alt(S) / 1000) }), smooth: { a: 3 }, draw(c, d, A) { A.face('cabin'); turn(c, A, CABIN, d.a, 'cabT', 'cabN'); }, read: S => alt(S).toFixed(0) + ' ft' };

/* ---------------- the caution panel ---------------- */
const panel = cautPanel({ id: 'cautP', view, name: 'CAUTION PANEL', art });
const lit = own.PANEL.flat().map(([, w], i) => w && art.sprites['l' + i] ? i : -1).filter(i => i >= 0);

/* ---------------- BRAKE, HYD 1 and HYD 2 ---------------- where each figure stands. 2, 5 and 9 are those of page 77, 6 is its 9 on its head; 1, 4, 7 and 8 are drawn like them */
const hyd = hydPanel({ id: 'hyd', view, name: 'HYDRAULIC PRESSURE', art });
const WHEELS = { brake: [[148, 182], [181, 177], [214.5, 172]], a: [[61, 315], [93.5, 309], [126, 303]], b: [[174, 299], [207.5, 293], [241, 287.3]] };

/* ---------------- BATT and GEN at the lower edge ---------------- forward in the photo */
const lever = (sw, name, box, faces) => deco({ id: sw + '_caut', name, ...box, data: S => ({ at: S.sw[sw] }), draw(c, d, A) { if (faces[d.at]) A.face(faces[d.at]); }, read: S => S.sw[sw].toUpperCase() });

export const gauges = [
  { ...panel, draw(c, d, A) { A.face('panel'); for (const i of lit) if (d.on[i] === '1') A.put('l' + i); } },
  { ...hyd, draw(c, d, A) { A.face('hyd'); for (const k in WHEELS) [...d[k]].forEach((n, i) => { const [x, y] = WHEELS[k][i], [, , , , , , px, py] = art.sprites['n' + n]; A.put('n' + n, { dx: x - px, dy: y - py }); }); } },
  inst({ id: 'accu', x: 112, y: 432, w: 188, h: 186, ...accu }),
  deco({ id: 'cabin_caut', x: 824, y: 604, w: 284, h: 256, ...cabin }),
  deco({ id: 'volt_caut', x: 566, y: 1022, w: 140, h: 58, ...volt }),
  lever('battSw', 'BATT SWITCH', { x: 1096, y: 922, w: 140, h: 156 }, { off: 'battOff', alert: 'battAlert' }),
  lever('genSw', 'GEN SWITCH', { x: 992, y: 1022, w: 106, h: 58 }, { off: 'genOff', test: 'genTest' }),
];
