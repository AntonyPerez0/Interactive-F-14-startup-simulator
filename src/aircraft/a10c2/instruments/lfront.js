/* ============================================================
   A-10C II · INSTRUMENTS · FUEL & SAS
   What the top of the left console picture shows of the panels in front of it: the flap
   gauge, the three gear lights, the green lamp of the video box and TAKE OFF TRIM.

   The gear lever, ANTI-SKID, CICU and JTRS are worked in the picture of the main panel, but they are
   here too, and it was taken in flight: lever up, switches on. The lever at DOWN, the
   lit gear lights, CICU and JTRS at OFF are from other pictures of the same panel,
   laid over this one.
   ============================================================ */
import { art } from './lfront.art.js';
import * as own from '../systems.js';
import { toTrim } from './glass.js';

const DEG = 180 / Math.PI;

/* The flap dial is seen at a slant: `C` is where the needle turns, `E` the place of the marks at 0 and at 30 from there.
   Between them they run round evenly on the dial itself: 28.7 degrees at 10, 57.8 at 20, 90 at 30. */
const C = [1623.7, 294], E = [53.8, 27.5, -18.7, 56], TURN = [[0, 0], [10, 28.7], [20, 57.8], [30, 90]];
const turn = v => { for (let i = 1; i < TURN.length; i++) { const [a, p] = TURN[i - 1], [b, q] = TURN[i]; if (v <= b) return p + (q - p) * (v - a) / (b - a); } return 90; };
const K = E[0] * E[3] - E[1] * E[2];
const flaps = { id: 'flapG_lfront', view: 'lfront', kind: 'inst', name: 'FLAPS position', deco: true, x: 1560, y: 230, w: 126, h: 134, art,
  data: S => ({ v: Math.round(own.flapDeg(S) * 10) / 10 }), smooth: { v: 6 },
  draw(c, d, A) {
    if (d.v < .2) return;                                                   // up: the photo itself
    A.face('flap');
    const a = turn(d.v) / DEG, s = Math.sin(a), o = Math.cos(a);
    c.save();
    c.translate(...C); c.transform(E[0], E[1], E[2], E[3], 0, 0);
    c.transform(o, s, -s, o, 0, 0);
    c.transform(E[3] / K, -E[1] / K, -E[2] / K, E[0] / K, 0, 0); c.translate(-C[0], -C[1]);
    A.put('needle', { dx: 6.2, dy: 3.2 }); A.put('needle');                 // its tip was in the shade of the rim: the same needle again, further out
    c.restore();
  },
  read: S => own.flapDeg(S).toFixed(0) + ' degrees' };

/* a piece of another photo of the same panel, there or not */
const piece = (id, name, box, on, read) => ({ id, view: 'lfront', kind: 'inst', name, deco: true, x: box[0], y: box[1], w: box[2], h: box[3], art,
  data: S => ({ on: on(S) ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face(id.replace('_lfront', '')); }, read });

/* ANTI-SKID at OFF: hanging down over the O of OFF, as the cold panel in the guide has it. The lever of the photo, turned about its boot and longer, since it no longer points at you */
const SKID = { at: [1701.5, 38.5], ball: [1682.2, 30.2], off: [1673.5, 64] };
const skid = { id: 'skidOff_lfront', view: 'lfront', kind: 'inst', name: 'ANTI-SKID switch', deco: true, x: 1656, y: 8, w: 66, h: 72, art,
  data: S => ({ on: S.sw.antiSkid === 'off' ? 1 : 0 }),
  draw(c, d, A) {
    if (!d.on) return;
    A.face('skid');
    const [x, y] = SKID.at, a = [SKID.ball[0] - x, SKID.ball[1] - y], b = [SKID.off[0] - x, SKID.off[1] - y], p = Math.atan2(a[1], a[0]), q = Math.atan2(b[1], b[0]);
    c.save(); c.translate(x, y); c.rotate(q); c.scale(2.6, 1); c.rotate(-p); c.translate(-x, -y); A.put('skShaft'); c.restore();
    A.put('skBall', { dx: b[0] - a[0], dy: b[1] - a[1] });
  },
  read: S => S.sw.antiSkid === 'off' ? 'OFF' : 'ANTI-SKID' };

const SAFE = [['lSafe', 'L-SAFE'], ['nSafe', 'N-SAFE'], ['rSafe', 'R-SAFE']];
const gearLts = { id: 'gearLts_lfront', view: 'lfront', kind: 'inst', name: 'GEAR lights', deco: true, x: 1596, y: 96, w: 120, h: 132, art,
  data: S => ({ on: SAFE.map(([k]) => S.caution[k] ? 1 : 0).join('') }),
  draw(c, d, A) { SAFE.forEach(([k], i) => { if (d.on[i] === '1') A.face(k); }); },
  read: S => SAFE.filter(([k]) => S.caution[k]).map(([, w]) => w).join(', ') || 'all dark, gear up or moving' };

export const gauges = [
  piece('gearDn_lfront', 'Landing gear lever', [1576, 286, 214, 336], S => S.sw.gearLever === 'down', S => S.sw.gearLever === 'down' ? 'DOWN' : 'UP'),
  flaps,
  gearLts,
  skid,
  piece('cicuOff_lfront', 'CICU switch', [1786, 486, 110, 120], S => S.sw.cicu === 'off', S => S.sw.cicu === 'off' ? 'OFF' : 'ON'),
  piece('jtrsOff_lfront', 'JTRS switch', [1860, 528, 60, 124], S => S.sw.jtrs === 'off', S => S.sw.jtrs === 'off' ? 'OFF' : 'ON'),
  piece('vidDark_lfront', 'video recorder light', [1400, 164, 30, 30], S => !S.power, S => S.power ? 'lit' : 'dark'),
  toTrim({ id: 'toTrim_lfront', view: 'lfront', name: 'TAKE OFF TRIM light', deco: true,
    items: [{ lamp: 'toTrimLt', words: 'TAKE OFF|TRIM', at: [712.5, 1013], w: 56, h: 25, turn: 49.6 }] }),        // where the words are cut into the lens
];
