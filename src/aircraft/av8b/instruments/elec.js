/* ============================================================
   AV-8B · INSTRUMENTS · RIGHT CONSOLE
   The battery voltmeter. Only to look right: the accumulator, the cabin altimeter, the foot of
   the caution panel and the pale windows of the radio and the KY-58.

   The dials are seen at a slant, so they are ovals: `E` makes a round one, a unit across, into
   the one in the photo, and `c` is its middle. `marks` are the outer ends of the printed marks
   in photo pixels, measured one by one, `at` is what the needle turns about and `tip` where it
   pointed.
   The lit words of the caution panel are those of the lamp test in caut, laid into this
   photo; the blank radio is that of page 73.
   ============================================================ */
import { art } from './elec.art.js';
import { cautPanel, radioWin } from './glass.js';
import * as own from '../systems.js';

const view = 'elec', RAD = Math.PI / 180;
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
const VOLT = dial({ c: [659.4, 567.4], E: [48.19, -1.02, -1.02, 36.15], at: [661, 566.5], tip: [680.5, 539], marks: [[15, 620.5, 590], [20, 622, 555.5], [24, 645, 533], [25, 655.5, 531.5], [26, 666, 531.5], [27, 675.5, 533], [28, 684.5, 536], [29, 692.5, 540], [30, 699.5, 545]] });
VOLT.under = 14;
const volt = { name: 'BATTERY', data: S => ({ v: r1(S.volts) }), smooth: { v: 4 }, draw(c, d, A) { A.face('volt'); turn(c, A, VOLT, d.v, 'voltN'); }, read: S => S.volts < 1 ? '0 V' : S.volts.toFixed(1) + ' V' };

/* ---------------- accumulator ---------------- thousands of psi. The lower edge of its window hides the root of the needle */
const ACCU = dial({ c: [256.2, 101.0], E: [80.97, 0.66, 0.66, 75.99], at: [256.2, 101.0], tip: [285.7, 47.7], marks: [[1, 206.1, 52.9], [2, 244.9, 35.5], [3, 286.1, 42.1]] }), LID = [[172, 0], [318, 0], [318, 87.6], [284, 85.6], [262, 86.2], [232, 89.5], [172, 108]];
const accu = { name: 'ACCUMULATOR', data: S => ({ p: r2(S.acc / 1000) }), smooth: { p: 4 }, draw(c, d, A) { A.face('accu'); c.save(); inside(c, LID); turn(c, A, ACCU, d.p, 'accuN'); c.restore(); }, read: S => S.acc.toFixed(0) + ' psi' };

/* ---------------- cabin pressure altitude ---------------- thousands of feet, with a dark weight behind the needle */
const CABIN = dial({ c: [969.4, 238.3], E: [119.98, -6.01, -6.01, 109.96], at: [969.4, 236.8], tip: [905.5, 302.5], marks: [[0, 978, 347], [5, 915, 341], [10, 867, 306], [15, 850, 251], [20, 864, 195], [25, 906, 151], [30, 963, 130], [35, 1021, 135], [40, 1071, 168.5], [45, 1089, 224], [50, 1074, 282]] });
const alt = S => Math.max(0, Math.min(8000, S.air.alt));
const cabin = { name: 'CABIN PRESSURE ALTITUDE', data: S => ({ a: r1(alt(S) / 1000) }), smooth: { a: 3 }, draw(c, d, A) { A.face('cabin'); turn(c, A, CABIN, d.a, 'cabT', 'cabN'); }, read: S => alt(S).toFixed(0) + ' ft' };

/* ---------------- the caution panel, and the radio ---------------- as glass.js knows them, in the photo's own light */
const panel = cautPanel({ id: 'cautP_elec', view, deco: true, art });
const lit = own.PANEL.flat().map(([, w], i) => w && art.sprites['l' + i] ? i : -1).filter(i => i >= 0);
const radio = radioWin({ id: 'radio_elec', view, deco: true, art });

export const gauges = [
  inst({ id: 'volt', x: 600, y: 516, w: 118, h: 98, ...volt }),
  deco({ id: 'accu_elec', x: 172, y: 0, w: 146, h: 132, ...accu }),
  deco({ id: 'cabin_elec', x: 840, y: 118, w: 256, h: 240, ...cabin }),
  { ...panel, draw(c, d, A) { for (const i of lit) if (d.on[i] === '1') A.put('l' + i); } },
  { ...radio, draw(c, d, A) { if (!d.f) A.face('radio'); } },                 // on, it says what it says in the photo: 04 256.000
];
