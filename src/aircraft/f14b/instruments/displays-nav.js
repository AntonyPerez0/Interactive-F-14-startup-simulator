/* ============================================================
   F-14B · WHERE THE JET IS GOING
   The steering the VDI, the HSD and the RIO's repeat of it share: the
   point he has selected, the TACAN station and the wind. Nothing in the
   trainer has a position, so it is read off the drill: parked, on the
   way to a fight, or round the pattern, where the heading says how far
   round you are.
   ============================================================ */
import { scale } from '../../../core/glyphs.js';

const RAD = Math.PI / 180;
export const wrap = v => ((v % 360) + 360) % 360;
/* the short way round, -180 to 180 */
export const turn = v => wrap(v + 180) - 180;

const WIND = { from: 73, kt: 12 };
export const RUNWAY = 70;                 // the initial is flown down it, and so is BRC

/* A left hand pattern, by degrees turned since the initial: which way the field
   lies, and how far off it is. */
const FIELD_BRG = scale([[0, 70], [15, 70], [90, 185], [180, 160], [225, 125], [270, 96], [330, 74], [368, 66]]);
const FIELD_RNG = scale([[0, 3], [15, 1], [90, .7], [180, 1.3], [270, 1.2], [368, .8]]);

export const parkedUp = S => !S.bvr && S.air.ias < 40;

export function steering(S) {
  const a = S.air, flying = !parkedUp(S);
  let dest, rng, tac, tacRng;
  if (!flying) { dest = 114; rng = 27; tac = 236; tacRng = 1; }
  else if (S.bvr) {
    /* the fight closes at its own rate, and the station falls behind with it */
    const run = (58 - S.bvr.contacts[0].rng) * .55;
    dest = 114; rng = Math.max(1, 46 - run); tac = 262; tacRng = 62 + run;
  } else {
    const round = Math.max(0, RUNWAY - a.hdg);
    dest = tac = FIELD_BRG(round);
    rng = tacRng = FIELD_RNG(round);
  }
  const wind = flying ? WIND : { from: 0, kt: 0 }, tas = flying ? a.tas : 0;
  /* laid off for the wind, which is why the command heading is not the course */
  const crab = tas > 60 ? Math.asin(wind.kt * Math.sin((wind.from - dest) * RAD) / tas) / RAD : 0;
  return {
    dest: wrap(dest), rng, cmd: wrap(dest + crab), wind, tas,
    gs: Math.max(0, tas - wind.kt * Math.cos((wind.from - a.hdg) * RAD)),
    tacan: ['rec', 'tr', 'bcn'].includes(S.sw.tacanFunc) ? wrap(tac) : null, tacRng,
  };
}
