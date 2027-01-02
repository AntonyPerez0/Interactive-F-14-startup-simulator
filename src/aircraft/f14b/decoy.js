/* ============================================================
   F-14B · THE TALD
   The decoy drill: how you are flown, the two SA-6 sites, and the decoy from the moment it has left. From Chuck's F-14B guide, pages 395 to 399.
   The switches, and what may leave the jet, are in strike.js. Nothing is hit here: the lesson is over when the sites fire at the decoy.

     S.g.calm          seconds in which every switch was right: the steps that are only read go by it, and then the trainer turns you on to the emitters
     S.strike.decoy    the one that has left: { t seconds ago, station it left, from: [n, e, u], way: degrees, far: ft it glides }, or null
     S.strike.drawn    seconds since a site first fired at one, or null

   Heights, speeds, distances and times are the trainer's own: the guide gives none for this, and no step prints one. The sites fire again and again, so that
   nobody comes too late to see it.
   ============================================================ */
import { LET_GO, NOSE, fightTick } from '../kit/fight.js';
import { FT, RAD, find, groundTick, placeOf, range } from '../kit/ground.js';
import { SITES, TALD } from './plans.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* degrees from the nose to the middle between the two sites, to the right more than nought; and the nose is on them */
export const offNose = S => range(S, { n: 0, e: 0 }).az;
export const onNose = (S, within = 6) => Math.abs(offNose(S)) < within;
export const gliding = S => !!S.strike.decoy;

/* when the steps that are read are over, and when the nose starts to come round if nobody flies it */
export const READ = { high: 11, receiver: 18 }, TURNS = 19;

export function begin(S) {
  const T = S.strike, h = TALD.way * RAD;
  Object.assign(T, { decoy: null, drawn: null, scene: { mid: { n: 0, e: 0 }, coast: TALD.coast, bare: true } });
  T.me.n = -Math.cos(h) * TALD.dist * FT; T.me.e = -Math.sin(h) * TALD.dist * FT;
  S.g.calm = 0;
}

/* free: every switch is right. The height and the speed are held for you, the heading is yours */
export function fly(S, dt, real, free) {
  const T = S.strike, a = S.air, F = S.fight, st = F.stick, az = offNose(S); let turn = 0;
  if (free) S.g.calm += real;
  F.chase = S.g.calm > READ.high && !gliding(S);
  const hand = F.chase && st.idle < LET_GO;
  if (hand) turn = st.x * NOSE;
  else if (S.g.calm > TURNS) { const most = clamp(Math.abs(az) / 6, 4, 12); turn = clamp(az, -most, most); }
  a.hdg += turn * real;
  a.lean = { hdg: 0, pitch: hand ? st.y * 4 : 0 };
  a.to = { ias: TALD.air.ias, alt: TALD.air.alt, aoa: TALD.air.aoa, bank: clamp(turn * 6, -40, 40) };
  /* the country comes on slowly, and slower the nearer it is, but it never stands: nobody is flown past them */
  T.pace = clamp((range(S, { n: 0, e: 0 }).x / FT - 17) * .02, .02, .15);
  if (T.decoy) { T.decoy.t += real; if (T.decoy.t > FIRES[0]) T.drawn = T.decoy.t - FIRES[0]; }
  groundTick(S, dt, real); fightTick(S, dt, real);
}

/* one leaves, from that station */
export function leave(S, station) {
  const T = S.strike;
  T.decoy = { t: 0, station, from: [T.me.n, T.me.e, S.air.alt], way: S.air.hdg + offNose(S), far: Math.max(2, range(S, { n: 0, e: 0 }).x / FT - 19) * FT };
}
/* Where it is after t seconds: it drops clear, opens its wings, and glides ahead of you. Its way there is shortened */
export const OPENS = 1.2;
export function glides({ t, from, way, far }) {
  const k = 1 - Math.exp(-Math.max(0, t - OPENS) / 16), x = far * k, h = way * RAD;
  return [from[0] + Math.cos(h) * x, from[1] + Math.sin(h) * x, from[2] - 70 * (1 - Math.exp(-t)) - 5000 * k];
}
export const wings = d => clamp((d.t - OPENS) / .8, 0, 1);

/* The missiles that are up: each site fires so many seconds after the decoy has left, and again every AGAIN. `age`: the seconds since one left */
const FIRES = [8, 10.5], AGAIN = 16;
export const FLIES = 11;
export const missiles = S => gliding(S) ? SITES.flatMap((id, i) => {
  const age = S.strike.decoy.t - FIRES[i]; return age < 0 ? [] : [{ id, age: age % AGAIN }];
}) : [];
/* its place, `age` seconds after it left: up first, and then over to the decoy, a little behind it */
export function climbs(S, id, age) {
  const d = S.strike.decoy, a = placeOf(S, find(S, id)), b = glides(d), u = clamp(age / FLIES, 0, 1), k = u ** 1.6, h = d.way * RAD;
  return [a.n + (b[0] - 260 * Math.cos(h) - a.n) * k, a.e + (b[1] - 260 * Math.sin(h) - a.e) * k, a.u + (b[2] - 40 - a.u) * (1 - (1 - u) ** 1.5)];
}
