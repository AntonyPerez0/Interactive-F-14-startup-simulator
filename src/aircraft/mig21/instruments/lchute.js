/* ============================================================
   MIG-21BIS · FLAPS AND CHUTE
   Only what the pictures beside this one work and this one shows too: the starter switch, the
   nozzle and cone switches, the stop lever, the lamps of the RSBN, and as much of the throttle as
   reaches into the picture. It was photographed at MIN; from the taxi onwards it is out of sight.
   ============================================================ */
import { art } from './lchute.art.js';
import { carry, lean, locked, others, rsbn } from './lcon.js';

const MARKS = [[-6.4, 1774.5, 442.1, 1788, 595.7, 1904.2, 658.5], [0, 1894.3, 388.1, 1865.1, 558.3, 1959.4, 635], [3.5, 1963.5, 360.6, 1909.8, 538.9, 1990.8, 623.2], [8, 2055.6, 327.8, 1969.4, 515.5, 2032.2, 609], [14, 2182.1, 289.4, 2051.8, 487.3, 2088.5, 592.4], [20, 2310.6, 258.1, 2136.3, 463.1, 2145.3, 578.6]];
const AT = { off: -6.4, min: 0, past: 3.5 };

export const gauges = [
  rsbn('lchute', art),
  others({ id: 'start_lchute', view: 'lchute', name: 'NORMAL / COLD START SWITCH', art, x: 832, y: 148, w: 104, h: 166, home: { startMode: 'normal' } }),
  others({ id: 'nozzle_lchute', view: 'lchute', name: 'E.NOZZLE AND CONE SWITCHES', art, x: 1058, y: 180, w: 226, h: 158, home: { surgeDoors: 'auto', coneCtl: 'auto' } }),
  { id: 'throttle_lchute', view: 'lchute', kind: 'inst', deco: true, name: 'THROTTLE AND STOP LEVER', art, x: 1590, y: 330, w: 330, h: 510,
    data: S => ({ at: Math.min(20, lean(S)), lock: S.sw.throttleLock === 'locked' ? 1 : 0 }), smooth: { at: 7 },
    draw(c, d, A) {
      const still = Math.abs(d.at) < .05;
      if (still && !d.lock) return;
      if (!still) A.face('bare');
      if (d.lock) locked(c, A, [1737, 694], [.931, .0824, -.251, 1.0519]);
      const near = d.at < -3.2 ? 'off' : d.at < 1.75 ? 'min' : 'past';
      if (d.at < 19) carry(c, A, 'th_' + near, MARKS, AT[near], d.at);
    },
    read: S => S.sw.throttle },
];
