/* ============================================================
   A-10C II WARTHOG · ROCKETS THAT FOLLOW THE LASER
   The M-151L, APKWS: fired like the others in CCIP, with the ring on him, but from five miles and more, and then the laser of the pod has to stay on him until they are there. So the drill has both: the pod, the SPI, the needs and the words of
   ccrp.js (`ccrp` in RUNS), and the ring of bombs.js; ccrp.js hands the way there, the press and the words of the attack to this file when beams(S). From Chuck's A-10C guide, pages 370 to 381.

   THE WAY THERE. Level at 12,000 ft over him, slower the nearer he is as long as something is missing, and from the switch that was missing last CALM seconds more. Then down, first at a place far beyond him (`beyond` in RUNS), for the ring hangs
   well under the nose, and from the moment the nose is the student's with the ring on him.
   How far they fly is APKWS in plans.js, by the figures under RKT in the guide's five pictures. NEAR and FAR are the trainer's own: the guide says around 5.5 to 5.0, and nothing of what comes of it from elsewhere.

   S.tac.on      seconds the dot has been on him; steady: seconds it has been as near as it has to be for the button, ON
   S.tac.eta     seconds the rockets take, as the HUD had it when they left
   ============================================================ */
import { again, drop, FT, impact, onGlass, RAD, range, refuse, run, tell } from '../kit/ground.js';
import { goes, settled } from './bombs.js';
import { asks, calmOf, him, lased, nameHim, ready, sure, toHit, unseen, unseenSays } from './ccrp.js';
import { need } from './combat.js';
import { bombCode, leftOf, loaded, nameOf, rearm, takes } from './dsms.js';
import { APKWS, LONGER, WEAPONS } from './plans.js';
import { podWarming } from './pod.js';
import { burnt, drill, runNeeds } from './strike.js';
import { armed, hudOn } from './systems.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const beams = S => !!drill(S)?.ccrp && drill(S).drop.kind === 'apkws';
const legOf = S => S.strike.run ? S.strike.run.leg : 'start', busy = S => S.strike.queue.length > 0 || S.strike.falling.some(f => f.over === null);
const FIRE = 5.5, LAST = 4.8, FAR = 6, NEAR = 3.2, CALM = 6, ON = 1;                 // nm: from here, slowly down to there, no press from further out, and nothing more from nearer; seconds; degrees from the dot to him, what they can steer out from every one of those miles
const miles = S => range(S, him(S)).nm;

/* Where they would come down: a long sum, asked for several times in one frame, and the same for as long as you are in the same place */
let was = '', down = null;
function hits(S) { const a = S.air, m = S.strike.me, k = [a.alt, a.ias, a.pitch, a.bank, a.hdg, m.n, m.e, S.strike.floor].join(); if (k !== was) { was = k; down = impact(S, APKWS); } return down; }
/* from the dot to him, degrees of the glass; null: no ground under it */
export function dotOff(S) { const p = hits(S)?.on, g = onGlass(S, him(S)); return p && g ? { x: g.x - p.x, y: g.y - p.y, d: Math.hypot(g.x - p.x, g.y - p.y) } : null; }
/* the miles under RKT, as the student reads them */
const shown = S => { const f = hits(S); return f ? Math.round(f.slant / FT * 10) / 10 : 99; };
const near = (S, deg) => { const q = dotOff(S); return !!q && q.d < deg; };

/* ---------------- the red button ---------------- */
export function fires(sim) {
  const S = sim.S, Q = drill(S), P = S.pro.cur, q = dotOff(S), nm = shown(S);
  const why = refuse(S, [[hudOn(S) && S.sw.iffcc === 'on', 'Nothing goes: IFFCC is not at ON, and nobody works out where they would hit.'], [armed(S), 'Nothing goes: MASTER ARM is not at ARM.'], [S.mode !== 'nav', 'Nothing goes: in NAV the weapons are off.'],
    [S.mode === 'ccip', `Nothing goes: the HUD is in ${S.mode.toUpperCase()}. This one is flown in CCIP.`], [P, 'Nothing goes: WPNS OFF. No profile is chosen.'], [P && WEAPONS[P.name].store === Q.drop.store, `Not with ${P ? nameOf(P) : ''}: this one is for the ${Q.drop.store}.`],
    [!busy(S), 'They are on their way to him already.'], [him(S).gone === null, 'He burns already.'], [leftOf(S) > 0, 'Nothing is left on those stations.'], [!['hold', 'up', 'away'].includes(legOf(S)), 'Not now: you are pulling up. You come round again.'], [legOf(S) === 'aim', 'Not yet: he is still too far away. Wait until the nose is down.'],
    [q, 'There is no ground under the ring.'], [nm <= FAR, `Not yet: still ${nm.toFixed(1)} nm. Wait for 5.5.`], [q && q.d < ON, 'Not yet: the dot is not on him. Bring it on to the diamond first.']]);
  if (why) return no(sim, why);
  const o = goes(S); S.tac.eta = hits(S).t; drop(S, { ...o, code: bombCode(S), own: LONGER, aim: S.strike.at }); takes(S, o.n); S.tac.let = S.strike.now; return true;
}

/* ---------------- how fast the world goes ---------------- whatever is wrong, never so slow that it hangs: with the nose off him it is always fast enough to get back */
function pace(S, Q, leg, ok) {
  const T = S.tac, nm = miles(S), t = toHit(S);
  if (t !== null) return S.strike.now - T.let < 4 ? 1 : !lased(S) ? .5 : t > 4 ? 1.5 : 1;
  if (unseen(S) && leg !== 'back') return 1;
  if (leg === 'aim' || leg === 'hold') { const off = !near(S, 1); return off ? .6 : !ok ? clamp((nm - LAST + .2) / 2, .03, .6) : nm > FIRE + .07 ? S.tac.on > 3 ? 1.2 : .6 : nm > LAST ? .18 * calmOf(S) : .5; }
  if (leg === 'level') return ok && T.ready > CALM ? 2 : clamp((range(S, him(S)).x / FT - Q.ccrp.near) / 2, .01, 1) * (!need(S, Q.sets) && !podWarming(S) && range(S, him(S)).x / FT > Q.ccrp.near + 2 ? 8 : 1);
  return leg === 'back' ? 4 : leg === 'away' && !burnt(S) ? 2 : 1;
}

/* ---------------- a moment of it ---------------- */
const LEGS = { start: 'wheel', level: 'wheel', wait: 'wheel', roll: 'in', aim: 'dive', hold: 'dive', up: 'up', back: 'wheel', away: 'wheel' }, ONHIM = ['aim', 'hold', 'up', 'away'];
const sight = S => { const p = hits(S)?.on; return p ? { x: p.x, y: p.y } : { x: 0, y: -7 }; };
export function beamFlies(sim, dt, real) {
  const S = sim.S, Q = drill(S), C = Q.ccrp, K = S.strike, T = S.tac, R0 = legOf(S), ok = ready(S), o = him(S), h = Q.plan.hdg * RAD;
  if (R0 === 'start' && T.runs) T.tries = Math.min(4, T.tries + 1);
  T.ready = ok ? T.ready + real : 0; if (dt > 0) K.pace = pace(S, Q, R0, ok);
  const R = run(S, dt, { ...Q.plan, ...(ONHIM.includes(R0) ? { aim: sight } : { at: { n: o.n + Q.beyond * Math.cos(h) + C.beside * Math.sin(h), e: o.e + Q.beyond * Math.sin(h) - C.beside * Math.cos(h) }, what: nameHim(S) }), dist: C.start[T.runs ? 1 : 0] - C.near, ready: T.ready > CALM, hand: (ok || unseen(S)) && o.gone === null && !busy(S) ? 3.4 : 0 }, real);
  T.leg = LEGS[R.leg] || 'wheel'; if (R.leg === 'aim') T.runs = true;
  T.on = R.leg === 'aim' && near(S, .5) ? T.on + real : 0; T.steady = R.leg === 'aim' && near(S, ON) ? T.steady + real : 0;
}
export function beamGoes(sim, real) {
  const S = sim.S, T = S.tac, over = him(S).gone === null;
  /* he is too near now, and nothing has left */
  if (legOf(S) === 'aim' && over && !busy(S) && !S.strike.run.fired && miles(S) < NEAR) again(S, `Too close now, and nothing has gone: ${!ready(S) ? 'not everything was ready' : near(S, ON) ? 'weapon release was not pressed with the dot on him' : 'the dot was not on him'}. You start the run again.`);
  T.empty = !busy(S) && loaded(S) && leftOf(S) < goes(S).n && over ? (T.empty || 0) + real : 0; if (T.empty > 3) { T.empty = 0; rearm(S); sim.emit('Not enough of them are left. In here you get new ones.', 'warn'); }
  tell(sim);
}

/* ---------------- what the steps ask and say ---------------- */
/* the dot has come to rest there: with the nose just pulled round it is still catching up */
const rested = S => near(S, ON) && S.tac.steady > .6;
export const ringOn = S => sure(S) || S.tac.leg === 'dive' && ready(S) && S.tac.on > .8;
export const inShot = S => sure(S) || S.tac.leg === 'dive' && ready(S) && rested(S) && shown(S) <= FIRE;
/* k: 'line' the ring on him, 'range' near enough, 'hold' and 'fire' the button, 'hit' */
export function beamSays(S, k) {
  const T = S.tac, says = drill(S).says;
  if (sure(S)) { const t = toHit(S); if (asks(S, k) || k === 'line' || k === 'range') return ''; if (k === 'fire') return settled(S) ? '' : 'There they go.'; return k === 'hold' ? '' : t === null ? 'There they go.' : `On their way: ${Math.ceil(t)} s.`; }
  if (runNeeds(S)) return ''; if (!ready(S)) return unseen(S) ? unseenSays(S) : ''; if (T.leg !== 'dive' || ['hold', 'start'].includes(legOf(S))) return T.leg === 'up' || T.leg === 'dive' ? says.again : T.leg === 'in' ? 'Nose down.' : T.runs ? says.back : 'On the way to him. In a moment you go down.';
  const q = dotOff(S), nm = shown(S); if (!q) return 'No ground under the ring: nose down.';
  if (q.d > (k === 'line' ? .5 : ON)) { const side = Math.abs(q.x) > Math.abs(q.y); return `The ${nameHim(S)} is ${side ? `to the ${q.x > 0 ? 'right' : 'left'} of` : q.y > 0 ? 'above' : 'below'} the dot: ${side ? `turn ${q.x > 0 ? 'right' : 'left'}` : q.y > 0 ? 'nose up a little' : 'nose down a little'}.`; }
  return k === 'line' ? ringOn(S) ? '' : 'Keep it there.' : nm > FIRE ? `Still ${nm.toFixed(1)} nm: let him come nearer.` : rested(S) ? '' : 'Keep it there.';
}
