/* ============================================================
   MIG-21BIS · LEFT WALL AND THROTTLE
   Nothing here can be pointed at: it keeps the photo in step with the jet. The throttle stands
   where the tray's lever is, over a quadrant that is bare behind it; the switches worked in the
   pictures beside this one show where they are; the two lamps of the RSBN go out.

   The grip was photographed at MIN. For every other place it has a cut-out of its own, from the
   guide picture that shows it from nearly the same side, turned about the quadrant's own axis
   into this one (tools/photos/mig21/lcon-throttle-*). MARKS says where three points of the lever
   are in the picture at each angle: on its way from one place to the next the nearest cut-out is
   carried along by them.
   ============================================================ */
import { art } from './lcon.art.js';
import { LENS, lens } from './glass.js';
import * as own from '../systems.js';

/* degrees forward of MIN */
export const LEAN = { off: -6.4, min: 0, past: 3.5, taxi: 20, lnd: 32.4, final: 38.4, mil: 45, afb: 56.4 };
export const lean = S => LEAN[S.sw.throttle] ?? 0;

const between = (marks, at) => {
  let i = 1;
  while (i < marks.length - 1 && marks[i][0] < at) i++;
  const [a, ...p] = marks[i - 1], [b, ...q] = marks[i], k = (at - a) / (b - a);
  return p.map((v, j) => v + (q[j] - v) * k);
};
/* the cut-out taken at `from`, carried to `to` by its three points */
export function carry(c, A, put, marks, from, to) {
  if (Math.abs(from - to) < .05) return A.put(put);
  const [x0, y0, x1, y1, x2, y2] = between(marks, from), [u0, v0, u1, v1, u2, v2] = between(marks, to);
  const d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  const along = (p0, p1, p2) => { const m = ((p1 - p0) * (y2 - y0) - (p2 - p0) * (y1 - y0)) / d, n = ((p2 - p0) * (x1 - x0) - (p1 - p0) * (x2 - x0)) / d; return [m, n, p0 - m * x0 - n * y0]; };
  const [a, e, tx] = along(u0, u1, u2), [b, f, ty] = along(v0, v1, v2);
  c.save(); c.transform(a, b, e, f, tx, ty); A.put(put); c.restore();
}
/* the stop lever behind the throttle, turned about its bolt to LOCKED */
export function locked(c, A, [x, y], [a, b, e, f]) {
  A.face('nolever');
  c.save(); c.translate(x, y); c.transform(a, b, e, f, 0, 0); c.translate(-x, -y); A.put('lever'); c.restore();
}
/* switches of other pictures: each `home` is what the photo has, and everything else its cut-out */
export const others = g => {
  const names = Object.keys(g.home);
  return { id: g.id, view: g.view, kind: 'inst', deco: true, name: g.name, x: g.x, y: g.y, w: g.w, h: g.h, art: g.art,
    data: S => ({ off: names.filter(k => S.sw[k] !== g.home[k]).join() }),
    draw(c, d, A) { if (d.off) d.off.split(',').forEach(k => A.face(k)); },
    read: S => names.map(k => S.sw[k]).join(', ') };
};
/* the two green lamps are lit in the photo: when they are out, the glass as it is without light */
export const rsbn = (view, art) => ({ ...lens({ id: 'rsbn_' + view, view, name: 'RSBN LAMPS', items: LENS['rsbn_' + view], deco: true }), art, draw(c, d, A) { if (d.on[0] !== '1') A.face('rsbn'); } });

const MARKS = [[-6.4, 1145.5, 871.4, 1090.3, 691.5, 1231.6, 792.7], [0, 1205.7, 835.6, 1138.7, 660.9, 1257.5, 779.3], [3.5, 1240.4, 817.8, 1166.7, 645.8, 1272.2, 772.8], [8, 1286.6, 797.1, 1204.1, 628.2, 1291.6, 765.5],
  [14, 1350.4, 773.5, 1255.7, 608.4, 1317.9, 757.6], [20, 1415.5, 755, 1308.6, 592.9, 1344.6, 751.9], [26, 1480.8, 741.9, 1362, 582, 1371.1, 748.3], [32.4, 1549.5, 734, 1418.4, 575.7, 1398.9, 747.1],
  [38.4, 1611.9, 732.4, 1470.1, 574.7, 1424.2, 748.2], [45, 1677, 737.1, 1524.5, 579.2, 1450.7, 752.1], [51, 1732.1, 747, 1571, 588.2, 1473.2, 757.9], [56.4, 1777.5, 760.2, 1609.9, 600, 1492, 764.8]];

/* the two white lungs of the oxygen dial: outlines while they are shut */
const LUNGS = [[[1718.5, 514], [1728, 511.5], [1741, 514.5], [1740, 527], [1738, 541], [1732, 548], [1725.5, 546.5], [1721, 539]], [[1758, 517.5], [1770, 520], [1774.5, 528], [1769, 538], [1761, 550], [1752, 554], [1744, 551.5], [1743, 545], [1749, 528]]];

export const gauges = [
  rsbn('lcon', art),
  others({ id: 'engine_lcon', view: 'lcon', name: 'GEAR BRAKE, AFB, APU AND FIRE SWITCHES', art, x: 1386, y: 416, w: 192, h: 276, home: { gearBrake: 'on', afbSw: 'on', apuSw: 'on', fireExt: 'on' } }),
  others({ id: 'booster_lcon', view: 'lcon', name: 'AILERON BOOSTER AND SECOND AFB SWITCHES', art, x: 1664, y: 858, w: 190, h: 190, home: { secondAfb: 'off', ailBoost: 'on' } }),
  others({ id: 'flaps_lcon', view: 'lcon', name: 'FLAP BUTTONS', art, x: 740, y: 886, w: 276, h: 92, home: { flapLand: 'out', flapTo: 'out', flapUp: 'out' } }),
  others({ id: 'chute_lcon', view: 'lcon', name: 'DROP CHUTE COVER', art, x: 552, y: 962, w: 136, h: 118, home: { chuteCover: 'closed' } }),
  { id: 'lungs_lcon', view: 'lcon', kind: 'inst', deco: true, name: 'OXYGEN FLOW', x: 1712, y: 506, w: 68, h: 54,
    data: S => ({ open: own.breath(S) }),
    draw(c, d) {
      if (!d.open) return;
      c.fillStyle = 'rgb(201,206,208)';
      LUNGS.forEach(p => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); });
    },
    read: S => own.breath(S) ? 'open' : 'shut' },
  /* the lower dial: at 0 in a dead jet, at 4 with current, as in the picture beside this one */
  { id: 'oxygen_lcon', view: 'lcon', kind: 'inst', deco: true, name: 'OXYGEN', art, x: 1560, y: 715, w: 100, h: 125, data: S => ({ on: S.power ? 1 : 0 }),
    draw(c, d, A) { if (d.on) A.face('oxy4'); else A.put('oxy0', { dy: 300 }); }, read: S => S.power ? '4' : '0' },
  /* the red cover of the chaff and flare button, worked in the picture beside this one: tools/instruments/mig21/lcon-cover.py */
  { id: 'cover_lcon', view: 'lcon', kind: 'inst', deco: true, name: 'CHAFF AND FLARE COVER', art, x: 1512, y: 794, w: 190, h: 134,
    data: S => ({ up: S.sw.asoCover === 'open' ? 1 : 0 }), draw(c, d, A) { if (d.up) A.face('cover'); }, read: S => S.sw.asoCover },
  { id: 'throttle_lcon', view: 'lcon', kind: 'inst', deco: true, name: 'THROTTLE', art, x: 980, y: 455, w: 920, h: 485,
    data: S => ({ at: lean(S), lock: S.sw.throttleLock === 'locked' ? 1 : 0 }), smooth: { at: 7 },
    draw(c, d, A) {
      const still = Math.abs(d.at) < .05;                                        // at MIN the photo has it right
      if (still && !d.lock) return;
      if (!still) A.face('bare');
      if (d.lock) locked(c, A, [1087, 857], [.9698, .1029, -.1701, 1.0131]);
      const near = Object.keys(LEAN).reduce((a, b) => Math.abs(LEAN[b] - d.at) < Math.abs(LEAN[a] - d.at) ? b : a);
      carry(c, A, 'th_' + near, MARKS, LEAN[near], d.at);
    },
    read: S => S.sw.throttle },
];
