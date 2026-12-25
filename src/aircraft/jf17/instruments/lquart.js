/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · BRAKES & ENGINE
   Nothing here has a needle. Four things have to go along with the jet all the same: the lights of
   the gear panel, the gear handle, which was UP when the photo was taken, the switch of the flight
   controls in the corner, which is worked on the left console, and the throttle.

   What lies under the grip, and the grip in afterburner, come from page 53 of the guide, taken from
   the same seat with the head turned a little: laid over this photo each plane of it fits to a pixel.
   The handle at DN is from page 86. Both are kept in tools/photos/jf17.
   ============================================================ */
import { art } from './lquart.art.js';
import { gearLights } from './glass.js';

const view = 'lquart', deco = true;
const frame = (x, y, X, Y) => ({ x, y, w: X - x, h: Y - y });

const gearKnob = { id: 'gearKnob_lquart', view, kind: 'inst', name: 'GEAR LEVER', deco, art, ...frame(1255, 25, 1455, 295),
  data: S => ({ up: S.sw.gearLever === 'up' ? 1 : 0 }),
  draw(c, d, A) { if (d.up) return; A.face('slot'); A.put('knobDn'); } };

/* EFCS off: the orange lever over to the left, as the red one of DIR LNK next to it stands on page 53 */
const efcs = { id: 'efcs_lquart', view, kind: 'inst', name: 'EFCS', deco, art, ...frame(170, 930, 262, 1020),
  data: S => ({ off: S.sw.efcs === 'off' ? 1 : 0 }),
  draw(c, d, A) { if (!d.off) return; A.face('efcs'); A.put('efcs', { rot: -86, sy: .92 }); } };

/* ---------------- the throttle ----------------
   0 is where it stood in this photo, a bit forward of IDLE, and 1 is afterburner, page 53. Where each
   point of the grip is in the two gives the way it goes; in between it is that way in part, a little
   higher in the middle, because the arm turns about something far below. Up to the middle it is the grip
   of this photo, from there on the other. The near rail stands in front of the arm and behind the grip. */
const PLACE = { off: -.12, idle: -.05, p80: .3, p90: .62, mil: .87, ab: 1 };
const GRIP = [1.125, .0874, .0077, .8175, 338.34, -172.94], ARM = [.632, .0161, -.767, 1.56, 874.69, -543.04], RISE = -12;
const ONE = [1, 0, 0, 1, 0, 0];
const at = (M, u, rise) => M.map((v, i) => ONE[i] + u * (v - ONE[i]) + (i === 5 ? rise * 4 * u * (1 - u) : 0));
const back = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
const with_ = (c, M, u, rise, ab, then) => { c.save(); c.transform(...at(M, u, rise)); if (ab) c.transform(...back(M)); then(); c.restore(); };
const throttle = { id: 'thr_lquart', view, kind: 'inst', name: 'THROTTLE', deco, art, ...frame(110, 20, 1230, 780),
  data: S => ({ u: PLACE[S.sw.throttle] ?? PLACE.idle }), smooth: { u: 5 },
  draw(c, d, A) {
    const ab = d.u > .5, n = ab ? 'Ab' : '';
    A.face('open');
    with_(c, ARM, d.u, 0, ab, () => A.put('arm' + n));
    A.put('rail');
    with_(c, GRIP, d.u, RISE, ab, () => A.put('grip' + n));
  } };

export const gauges = [
  gearLights({ id: 'gearLts_lquart', view, deco }),
  gearKnob,
  efcs,
  throttle,
];
