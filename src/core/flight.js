/* ============================================================
   CORE · FLIGHT
   What the flight instruments read. The trainer has no flight model:
   a step says what you should be flying (`fly:{ ias:150, alt:600 }`)
   and the numbers settle there at a believable rate, so the dials
   agree with the checklist while you work the switches.

   S.air = { ias kt, alt ft, hdg deg (runs on past 360), pitch deg, bank deg,
             aoa deg, or units if `units` (the Tomcat's gauge), vs ft/min, g, mach, tas,
             ground ft under the wheels, rng nm and brg deg to the ship or field (null until
             a step gives them) }
   Always in knots and feet in here. With `metric` the line of figures under the picture
   gives km/h, metres and m/s, for a jet whose dials do; with `taxi` it gives the speed
   below 30 kt too, for one that shows it.

   fly takes ias, alt, hdg, bank, pitch, aoa, ground, rng, brg, and three that shape
   how it gets there and hold for that step only:
     vs     ft/min to climb or descend at
     turn   bank to turn with, instead of 45
     accel  kt a second at most, instead of 25: a catapult, or the wire
     through  the next step carries straight on: this one is there a few seconds early,
              so nothing levels off or rolls out in between
   Everything else carries on into the steps after it.
   A drill at the ground that run() of kit/ground.js flies has no `fly`: it writes S.air itself and says so with `flown`.
   ============================================================ */

export const parked = (over = {}) => ({
  ias: 0, alt: 0, hdg: 70, pitch: 0, bank: 0, aoa: 0, vs: 0, g: 1, mach: 0, tas: 0, ground: 0,
  rng: null, brg: null,
  units: false,   to: null, step: -1, rush: false, ...over,
});

/* The last thing a step at or before this one asked for. */
export function flyTo(S, steps, i) {
  if (!S.air) return;
  if (S.air.step !== i) { S.air.step = i; S.air.rush = false; }   // hurrying is for the step you hurried
  let want = null;
  for (let k = 0; k <= i; k++) if (steps[k] && steps[k].fly)
    want = { ...want, vs: undefined, turn: undefined, accel: undefined, through: undefined, ...steps[k].fly };
  S.air.to = want;
}

/* Is the jet where the step wants it, near enough for the dials to say so? */
export function arrived(S) {
  const a = S.air, t = a && a.to;
  if (!t) return true;
  const by = t.through ? 5 : 0;                      // seconds early, what the countdown takes
  const near = (k, off) => t[k] === undefined || Math.abs(a[k] - t[k]) <= off;
  const landing = t.alt !== undefined && t.alt <= (t.ground ?? a.ground) + 5;
  const round = t.brg === undefined || a.brg === null || Math.abs(turnTo(a.brg, t.brg)) <= 8;
  return near('ias', 5) && near('aoa', .6) && near('rng', .1) && round &&
    near('alt', landing ? 2 : Math.max(20, Math.abs(a.vs) / 60 * by)) &&
    (a.ias < 100 || (near('hdg', Math.max(3, turnRate(a, t) * by)) && (t.through || Math.abs(a.bank - (t.bank || 0)) < 5)));
}

/* the short way round from one bearing to another */
const turnTo = (from, to) => ((to - from) % 360 + 540) % 360 - 180;

/* Degrees a second at this bank and speed, and half as much again: a pattern
   flown at its true pace is a long time to look at one dial. */
const turnRate = (a, t) => Math.min(12, 1.5 * 1091 * Math.tan(Math.abs(t.turn || 45) * Math.PI / 180) / Math.max(120, a.tas));

const toward = (v, to, step) => v + Math.max(-step, Math.min(step, to - v));

/* `rush` is you saying "done" before the jet has got there: it hurries the rest. */
export function flyTick(S, dt) {
  if (!S.air) return;
  if (S.air.flown) { S.air.flown = false; figures(S.air); return; }    // run() of kit/ground.js has flown it this time, to the foot
  if (S.air.rush && arrived(S)) S.air.rush = false;
  for (let i = S.air.rush ? 8 : 1; i > 0; i--) step(S, dt);
}

function step(S, dt) {
  const a = S.air;
  const t = a.to || {}, by = a.lean || { hdg: 0, pitch: 0 };       // what a hand on the stick adds: kit/fight.js
  const was = a.alt;
  if (t.ias !== undefined)
    a.ias = toward(a.ias, t.ias, Math.max(2, Math.min(t.accel ?? 25, Math.abs(t.ias - a.ias) * (t.accel ? 2 : .5))) * dt);
  /* A rate that was asked for is held all the way; otherwise it eases in at the
     end. Nothing climbs before it has flying speed. */
  if (t.alt !== undefined && (t.alt < a.alt || a.ias > 120)) {
    const most = Math.abs(t.vs ?? (a.alt < 2500 && a.ias < 260 ? 1000 : 6000)) / 60;
    a.alt = toward(a.alt, t.alt, (t.vs ? most : Math.min(most, Math.max(2, Math.abs(t.alt - a.alt) * .5))) * dt);
  }
  /* a deck is under you as you cross the ramp, and until you have left it */
  if (t.ground !== undefined && (t.ground > a.ground || a.alt > a.ground + 10)) a.ground = t.ground;
  if (t.rng !== undefined) a.rng = a.rng === null ? t.rng : toward(a.rng, t.rng, .5 * dt);
  if (t.brg !== undefined) {
    const off = a.brg === null ? 0 : turnTo(a.brg, t.brg);
    a.brg = a.brg === null ? t.brg : a.brg + Math.max(-45 * dt, Math.min(45 * dt, off));
  }
  const vs = dt > 0 ? (a.alt - was) / dt * 60 : 0;
  a.vs += (vs - a.vs) * Math.min(1, 2 * dt);
  if (!vs && Math.abs(a.vs) < 1) a.vs = 0;

  /* a turn rolls in, holds its bank and rolls out on the heading */
  let bank = t.bank || 0;
  if (a.ias < 100) bank = 0;                         // on its wheels
  else if (t.hdg !== undefined) {
    const to = t.hdg + by.hdg, left = to - a.hdg;
    if (Math.abs(left) > .05) {
      const rate = Math.min(turnRate(a, t), t.through ? 12 : Math.abs(left) * .6 + .2);
      a.hdg = toward(a.hdg, to, rate * dt);
      bank = Math.sign(left) * Math.min(Math.abs(t.turn || 45), t.through ? 90 : Math.abs(left) * 2.5);
    } else a.hdg = to;
  }
  a.bank += (bank - a.bank) * Math.min(1, 1.6 * dt);
  a.g += (1 / Math.max(.25, Math.cos(a.bank * Math.PI / 180)) - a.g) * Math.min(1, 2 * dt);
  if (a.ias < 30) a.g = 1;
  a.aoa += ((t.aoa ?? a.aoa) - a.aoa) * Math.min(1, 1.2 * dt);
  /* the nose sits above the flight path by the angle of attack */
  const deg = a.units ? Math.max(0, a.aoa * .9 - 3) : a.aoa;
  const nose = a.ias < 60 ? 0 : t.pitch ?? Math.atan2(a.vs, a.ias * 101) * 180 / Math.PI + deg;
  a.pitch += (nose + by.pitch - a.pitch) * Math.min(1, 1.5 * dt);

  figures(a);
}

/* good enough for a needle: standard day, speed of sound falling with height */
export function figures(a) {
  const h = Math.max(0, a.alt), sound = 661.5 * Math.sqrt(1 - 6.876e-6 * Math.min(h, 36089));
  a.tas = a.ias * (1 + h * 2e-5);
  a.mach = a.tas / sound;
}
