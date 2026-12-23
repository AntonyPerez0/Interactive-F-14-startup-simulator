/* ============================================================
   F-14B · WHERE THE JET IS GOING
   The steering the VDI, the HSD and the RIO's repeat of it share: the
   point he has selected, the TACAN station and the wind. A landing
   carries the range and bearing of the ship or the field from step to
   step; parked, or on the way to a fight, they are made up.
   ============================================================ */
const RAD = Math.PI / 180;
export const wrap = v => ((v % 360) + 360) % 360;
/* the short way round, -180 to 180 */
export const turn = v => wrap(v + 180) - 180;

const WIND = { from: 73, kt: 12 };
export const RUNWAY = 70;                 // the initial is flown down it, and so is BRC

/* A landing ends standing still too, but on the thing it was steering to. */
export const landing = S => !S.bvr && S.air.rng !== null;
export const parkedUp = S => !S.bvr && !landing(S) && S.air.ias < 40;

export function steering(S) {
  const a = S.air, flying = !parkedUp(S);
  let dest, rng, tac, tacRng;
  if (!flying) { dest = 114; rng = 27; tac = 236; tacRng = 1; }
  else if (S.bvr) {
    /* the fight closes at its own rate, and the station falls behind with it */
    const run = (S.bvr.from - S.bvr.contacts[0].rng) * .55;
    dest = 114; rng = Math.max(1, 46 - run); tac = 262; tacRng = 62 + run;
  } else {
    dest = tac = a.brg ?? RUNWAY;
    rng = tacRng = a.rng ?? 3;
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
