/* ============================================================
   CORE · FLIGHT
   What the flight instruments read. The trainer has no flight model:
   a step says what you should be flying (`fly:{ ias:150, alt:600 }`)
   and the numbers settle there at a believable rate, so the dials
   agree with the checklist while you work the switches.

   S.air = { ias kt, alt ft, hdg deg (runs on past 360), pitch deg, bank deg,
             aoa deg, or units if `units` (the Tomcat's gauge), vs ft/min, g, mach, tas, ground ft }
   ============================================================ */

export const parked = (over = {}) => ({
  ias: 0, alt: 0, hdg: 70, pitch: 0, bank: 0, aoa: 0, vs: 0, g: 1, mach: 0, tas: 0, ground: 0,
  units: false,   to: null, ...over,
});

/* The last thing a step at or before this one asked for. */
export function flyTo(S, steps, i) {
  if (!S.air) return;
  let want = null;
  for (let k = 0; k <= i; k++) if (steps[k] && steps[k].fly) want = { ...want, ...steps[k].fly };
  S.air.to = want;
}

const toward = (v, to, step) => v + Math.max(-step, Math.min(step, to - v));

export function flyTick(S, dt) {
  const a = S.air;
  if (!a) return;
  const t = a.to || {};
  const was = a.alt;
  if (t.ias !== undefined) a.ias = toward(a.ias, t.ias, Math.max(2, Math.min(25, Math.abs(t.ias - a.ias) * .5)) * dt);
  if (t.alt !== undefined) a.alt = toward(a.alt, t.alt, Math.max(4, Math.min(100, Math.abs(t.alt - a.alt) * .4)) * dt);
  const vs = dt > 0 ? (a.alt - was) / dt * 60 : 0;
  a.vs += (vs - a.vs) * Math.min(1, 2 * dt);
  if (Math.abs(a.vs) < 1) a.vs = 0;

  /* a turn rolls in, holds its bank and rolls out on the heading */
  let bank = t.bank || 0;
  if (t.hdg !== undefined) {
    const left = t.hdg - a.hdg;
    if (Math.abs(left) > .05) {
      const rate = Math.min(12, Math.abs(left) * .6 + .2);
      a.hdg = toward(a.hdg, t.hdg, rate * dt);
      bank = Math.sign(left) * Math.min(Math.abs(t.turn || 45), Math.abs(left) * 2.5);
    } else a.hdg = t.hdg;
  }
  a.bank += (bank - a.bank) * Math.min(1, 1.6 * dt);
  a.g += (1 / Math.max(.25, Math.cos(a.bank * Math.PI / 180)) - a.g) * Math.min(1, 2 * dt);
  if (a.ias < 30) a.g = 1;
  a.aoa += ((t.aoa ?? a.aoa) - a.aoa) * Math.min(1, 1.2 * dt);
  /* the nose sits above the flight path by the angle of attack */
  const deg = a.units ? Math.max(0, a.aoa * .9 - 3) : a.aoa;
  const nose = a.ias < 60 ? 0 : t.pitch ?? Math.atan2(a.vs, a.ias * 101) * 180 / Math.PI + deg;
  a.pitch += (nose - a.pitch) * Math.min(1, 1.5 * dt);

  /* good enough for a needle: standard day, speed of sound falling with height */
  const h = Math.max(0, a.alt), sound = 661.5 * Math.sqrt(1 - 6.876e-6 * Math.min(h, 36089));
  a.tas = a.ias * (1 + h * 2e-5);
  a.mach = a.tas / sound;
}
