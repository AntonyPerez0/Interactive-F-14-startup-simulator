/* ============================================================
   F-15E · INSTRUMENTS · ENGINE MONITOR AND CAUTIONS
   The engine monitor, the fuel gauge, the caution panel and the cabin pressure altimeter.
   At the lower edge, only to look right: the oxygen pressure and the FLOW window, and two
   switches that are worked in other pictures and were on in the air: the oxygen supply and
   the pitot heat.

   The panel is seen from above and the left, so its dials are ovals: `E` makes a round one,
   a unit across, into the one in the photo, and `c` is its middle. A needle is turned on the
   round dial and seen through E. `marks` are the outer ends of the printed marks in photo
   pixels, measured one by one. A needle stands clear of its dial, so its own middle, `at`, lies
   a little lower in the photo than that of the marks; `tip` is where it pointed.
   ============================================================ */
import { art } from './monitor.art.js';
import { cautionPanel, engMon, fuelDrums } from './glass.js';
import * as own from '../systems.js';

const view = 'monitor', RAD = Math.PI / 180;
const r1 = v => Math.round(v * 10) / 10;
const inst = o => ({ view, kind: 'inst', art, ...o });
const deco = o => inst({ deco: true, ...o });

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
  if (v <= s[0][0]) return s[0][1];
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

/* ---------------- fuel ---------------- the counters and the OFF flag are glass.js's, on windows wiped here */
const FUEL = dial({ c: [954.6, 273], E: [71.65, -4.22, -4.22, 72.27], at: [954.7, 278.5], tip: [1003.4, 266],
  marks: [[0, 899.2, 325.2], [1, 887.9, 306.9], [2, 883, 286.8], [3, 883.4, 266], [4, 890, 245.1], [5, 904.1, 227.9], [6, 919.8, 215.1], [7, 937, 206], [8, 956.4, 202], [9, 977.4, 201.4],
    [10, 996.8, 208.9], [11, 1011.5, 222.5], [12, 1022.2, 243.5], [13, 1026.1, 268.9], [14, 1019.1, 297.7]] });
const fuelG = inst({ id: 'fuelG', name: 'FUEL QUANTITY', x: 872, y: 194, w: 176, h: 150,
  data: S => { const d = own.fuelPicture(S); return { int: r1(d.int / 1000), bug: S.sw.bingo === 'set' ? 3 : 0 }; }, smooth: { int: 3 },
  draw(c, d, A) {
    A.face('fuel');
    A.put(d.bug ? 'bug3' : 'bug0');                                          // at 3 the edge of the window cuts it, so there are two
    turn(c, A, FUEL, d.int, 'ptr');
  },
  read: own.fuelSays });

/* ---------------- cabin pressure altitude ---------------- thousands of feet, with a weight behind the needle */
const CABIN = dial({ c: [287.1, 531.4], E: [91.2, -1.59, -1.59, 83.72], at: [284.5, 534.8], tip: [236.2, 589.8],
  marks: [[0, 298.7, 615.1], [5, 250.4, 608.4], [10, 216, 585], [15, 195.4, 549.5], [20, 198.9, 506.2], [25, 227.2, 471.8], [30, 268.4, 449.9], [35, 316.3, 451.7], [40, 356.7, 474.6], [45, 376.9, 514.5], [50, 371.1, 558.8]] });
const cabinG = inst({ id: 'cabinG', name: 'CABIN PRESSURE ALTITUDE', x: 188, y: 442, w: 196, h: 180,
  data: S => ({ alt: r1(own.cabinAlt(S) / 1000) }), smooth: { alt: 3 },
  draw(c, d, A) { A.face('cabin'); turn(c, A, CABIN, d.alt, 'weight', 'alt'); },
  read: S => own.cabinAlt(S).toFixed(0).replace(/^-0$/, '0') + ' ft' });

/* ---------------- at the lower edge ---------------- */
const PSI = dial({ c: [1269.7, 953], E: [50.8, .18, .18, 32.55], at: [1270, 957.8], tip: [1241, 927.6],
  marks: [[0, 1219, 949.5], [25, 1232, 931.3], [50, 1257.5, 921], [75, 1286.5, 922.5], [100, 1310, 933.5]] });
const oxyPsi = deco({ id: 'oxyPsi_monitor', name: 'OXYGEN PRESSURE', x: 1212, y: 912, w: 114, h: 76,
  data: S => ({ psi: own.oxyPsi(S) }), smooth: { psi: 4 },
  draw(c, d, A) { A.face('psi'); turn(c, A, PSI, d.psi, 'psiN'); },
  read: S => own.oxyPsi(S) + ' psi' });
const oxyFlow = deco({ id: 'oxyFlow_monitor', name: 'OXYGEN FLOW', x: 1060, y: 1010, w: 68, h: 34,
  data: S => ({ white: own.breath(S) }), draw(c, d, A) { if (!d.white) A.face('flowBlack'); },
  read: S => own.breath(S) ? 'white' : 'black' });
const lever = (id, name, face, box, off) => deco({ id, name, ...box, data: S => ({ off: off(S) ? 1 : 0 }), draw(c, d, A) { if (d.off) A.face(face); }, read: S => off(S) ? 'OFF' : 'ON' });

export const gauges = [
  engMon({ id: 'engMon', view, name: 'ENGINE MONITOR' }), fuelG, fuelDrums({ id: 'fuelDrums_monitor', view, deco: true, face: 'drums', art }), cautionPanel({ id: 'cautionP', view, name: 'CAUTION PANEL', face: 'caution', art }), cabinG,
  oxyPsi, oxyFlow,
  lever('oxySupply_monitor', 'OXYGEN SUPPLY LEVER', 'supplyOff', { x: 1356, y: 930, w: 104, h: 138 }, S => S.sw.oxySupply === 'off'),
  lever('pitotHeat_monitor', 'PITOT HEAT SWITCH', 'pitotOff', { x: 1788, y: 1008, w: 102, h: 72 }, S => S.sw.pitotHeat === 'off'),
];
