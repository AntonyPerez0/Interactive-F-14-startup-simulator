/* ============================================================
   F-16C VIPER · THE GROUND DRILLS
   What stands down there in each drill, how you are flown to it, what the HUD's bombing marks are, what goes at a press, and what the steps of the
   sheet ask. The cockpit side of it (master mode, pages, stick, laser) is in strike.js. From Chuck's F-16C guide, pages 324-435.

   The table of the drills, RUNS, is in plans.js.
   Who flies: run(). While a switch is wrong still, the country comes on slower and slower, and never as far as the roll-in: see pace().
   ============================================================ */
import { fightTick, LET_GO } from '../kit/fight.js';
import { again, column, drop, find, foesFrom, FT, glassOf, groundAt, groundTick, HARD, impact, KINDS, offFrom, onGlass, pathOf, placeOf, RAD, range, release as computer, fallTime, run, sinks, speedOf, strafe, strikeState, tell, thing, under, velocity } from '../kit/ground.js';
import { bombMarks, leftOf, refill, storesState, take } from '../kit/sensors.js';
import { POD, RUNS, STAYS, TURNS } from './plans.js';
import { armed, awake, computed, delivery, groundMode, GUN, harm, highDrag, gps, holding, jsow, kit, lasing, clock as toSteerpoint, marksByEye, maverick, pageOn, power, profile, smart, stickOn, STORES, waking } from './strike.js';
import { onTarget, podCold, podFrame, PODNEED, tmsWay } from './pod.js';
import { boxAt, markFrame, marked, marking, MARKNEED, markWay } from './mark.js';
import { chill, ENVELOPE, eyeWay, held as locked65, keyhole, mavFrame, MAVNEED, mavWaits, shootMav, stops } from './mav.js';
import { roved, radarFrame, RADARNEED, roverStops, roverWaits, roverWay } from './radar.js';
import { HARMNEED, harmFrame, harmPace, harmPlan, harmStops, harmWaits, shootHarm } from './harm.js';
import { JDAMNEED, letJdam, outOf, takeOne } from './jdam.js';
import { keyOf, letJsow } from './jsow.js';
import { before, chosen, htsFrame, HTSNEED, htsStops, htsWaits } from './hts.js';
export { onTarget } from './pod.js';
export { given, heard, heardOnScope, inMmz, lofted, onSite, pulling, ready as harmReady, scope, searches, upper, without } from './harm.js';
export { chosen, found, htsWaits, onLetters, quality } from './hts.js';
export { boxed, marked, marking, riding } from './mark.js';
export { toLine, wentOff, within } from './harm.js';
export { awake, waking } from './strike.js';
export { field, finest, onField, onRover, roved } from './radar.js';
export { chill, close, held as locked65, keyhole, lined as lined65, oper, overHim, overStp } from './mav.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* a steerpoint that nobody has filled lies off the coast of Africa: so far to the south and west that no page shows it */
const NOWHERE = [-2e6, -2e6];
const here = S => { const m = S.strike.me, p = S.g.pts[S.nav.no]; S.nav.me = [m.n / FT, m.e / FT]; if (p) S.nav.stp = p.map(v => v / FT); };
export function arrive(S) {
  const Q = RUNS[S.air.scene]; if (!Q) return;
  const { ripple, load, sel, g = {}, pts = {}, stpt = 1, strike, foes, plan, ded = 'cni', pod = {}, mav = {}, map = {}, hts = false, harmIs = {} } = structuredClone(Q);
  if (ripple) for (let i = 1; i <= 30; i++) pts[i] ??= NOWHERE.slice();
  S.stores = storesState(load, { sel }); Object.assign(S.pod, pod); Object.assign(S.mav, mav); Object.assign(S.map, map); S.hts.hung = hts; S.hts.seen = before(S); Object.assign(S.harm, harmIs); Object.assign(S.g, g, { pts }); S.strike = strikeState(strike); foesFrom(S, ...foes); S.nav.no = stpt; S.ded = ded; S.fight.trigger = plan.kind === 'm61' ? 'trigger' : 'weaponRelease'; if (plan.kind !== 'm61') S.fight.once = ['hydra', 'agm65', 'agm88'].includes(plan.kind) ? 'Fire' : 'Drop'; here(S);
}

/* ---------------- what is up ---------------- */
/* the kind that falls: with the fuze in the nose alone a high-drag bomb does not open its tail, and falls like any other */
export const weapon = S => S.g.gun ? 'm61' : maverick(S) ? 'agm65' : STORES[S.stores.sel]?.drag && !highDrag(S) ? 'mk82' : S.stores.sel;
/* how many go, how far apart, and two by two with PAIR: 30 ft between them */
export const string = S => { if (smart(S) || maverick(S) || harm(S)) return { n: 1, gap: 0 }; const P = profile(S), n = Math.min(leftOf(S), P.rp * (P.pair ? 2 : 1)); return { n, gap: n > (P.pair ? 2 : 1) ? P.gap : 0, ...(P.pair ? { pair: 30 } : {}) }; };
/* ---------------- several places, one after the other in one pass ---------------- `ripple` in RUNS: who lies on which steerpoint */
const ripple = S => RUNS[S.air.scene]?.ripple || null;
/* he burns, or what is on its way to him will do it */
export const sent = (S, id) => find(S, id).gone !== null || dealt(S, id) >= 1;
const unsent = S => Object.entries(ripple(S)).filter(([, id]) => !sent(S, id)).map(([n]) => +n);
/* something is still to go in this pass */
export const toDo = S => !!ripple(S) && unsent(S).length > 0;
/* the steerpoint that is asked for: the one that is up, if nothing has gone to it yet, or else the first of those */
const wanted = S => { const L = unsent(S); return L.includes(S.nav.no) ? S.nav.no : L[0] || S.nav.no; };
/* You fly to whoever lies on the steerpoint that is up, as long as something is still to go to him or on its way */
function bind(S) { const R = ripple(S), id = R[S.nav.no]; if (id && (!sent(S, id) || find(S, id).gone === null)) S.strike.at = id; else { const n = unsent(S)[0]; if (n) S.strike.at = R[n]; } }
/* what the computer aims at: what has been marked, or else the steerpoint; with DTOS and VIS nothing before the mark, but the pod looks where the box is */
export const goal = S => { if (S.strike.mark) return S.strike.mark; if (marksByEye(S)) return boxAt(S); const p = S.g.pts[S.nav.no]; return p ? { n: p[0], e: p[1], u: groundAt(S, ...p) } : null; };
const aimed = S => harm(S) ? S.harm.mode === 'POS' ? goal(S) : null : computed(S) && (S.strike.mark || !marksByEye(S)) ? goal(S) : null;
const zoneOf = S => smart(S) ? RUNS[S.air.scene].zone || { min: 3, max: 7.5, best: 6.6 } : maverick(S) ? ENVELOPE : harm(S) ? { min: 4, max: 90, best: 40 } : undefined;

/* ---------------- the marks of the HUD ----------------
   In degrees of the gun cross. The guide's glass goes down to about 14 degrees under it and the pipper waits there; the one in our photo ends a little higher */
export const FOOT = 12.9;
/* { how, fpm, at the pipper, held, under, line, slant ft, … } as bombMarks() of kit/sensors.js has them; null outside A-G */
const LAST = new WeakMap();                                                    // the HUD, the pages, the steps and the clock all ask in one frame, and a bomb with brakes is a long sum: it is done once
export function sight(S) {
  if (!groundMode(S)) return null;
  const how = delivery(S), kind = weapon(S); if (!how) return { how, fpm: fpm(S) };
  const a = S.air, m = S.strike.me, w = aimed(S), key = [how, kind, a.alt, a.tas, a.vs, a.hdg, a.pitch, a.bank, m.n, m.e, m.drift, S.fight.bore, S.stores.sel, S.g.prof, ...Object.values(string(S)), w && w.n, w && w.e].join(), was = LAST.get(S);
  if (was && was.key === key) return was.is; const is = marksOf(S, how, kind); LAST.set(S, { key, is }); return is;
}
function marksOf(S, how, kind) {
  const M = bombMarks(S, kind, aimed(S), { floor: FOOT, high: 3, from: 10, zone: zoneOf(S), ...(S.g.gun || kind === 'hydra' ? {} : string(S)) });
  return { ...M, how, at: M.shown };
}
export const fpm = S => { const g = glassOf(S, velocity(S)); return { x: g.x, y: g.y }; };
/* The pull-up cue: how many degrees under the marker it stands. It is there when height enough is left to pull up, or for the fuze to arm, whichever takes more, and comes up as that is used up */
export function pullUp(S) {
  const K = KINDS[weapon(S)] || {}, v = speedOf(S), p = pathOf(S), down = -v * Math.sin(p * RAD); if (down < 40 || K.how === 'round' || K.how === 'rocket') return null;
  const arm = (K.arm || 0) + .3, need = Math.max(sinks(4, v, p) + 300, down * arm + 16.1 * arm * arm), left = S.air.alt - groundAt(S, S.strike.me.n, S.strike.me.e) - need;
  return left / down * 2.5;
}

/* Seconds until the bomb that is on its way hits, the last one of a string; null when none is. One that is steered: what is left of its fall */
export function toHit(S) {
  const all = S.strike.falling.filter(f => f.over === null), mine = ripple(S) ? all.filter(f => f.to === S.strike.at) : all, L = mine.length || toDo(S) ? mine : all; if (!L.length) return null;      // several places: he you fly to, and when there is nothing left to press, whoever else has one on its way
  return Math.max(...L.map(f => f.end ? f.end.t - f.t : f.T ? f.T - f.t : fallTime(Math.max(0, f.p[2] - (placeOf(S, S.strike.at) || { u: S.strike.floor }).u), f.v[2])));
}
/* seconds until you are over the place, whatever is on its way: the page of the radar */
export const toSpi = S => { const w = goal(S), r = w && range(S, w); return r && S.air.tas > 60 ? mmss(r.x / FT / S.air.tas * 3600) : ''; };
/* seconds until the computer lets it go, below nought when that is past; null if nothing let go on this path gets there */
export const toGo = S => { const q = computed(S) && sight(S); return q ? gps(S) && q.steer && Math.abs(q.steer.off) > 90 ? null : q.t : null; };      // behind you a JDAM has no release to count down to
/* seconds until you are over him, or until it hits: what DTOS, VIS and PRE show, pages 357 to 359 and 373 */
export const toHim = S => { const w = goal(S), r = w && range(S, w); return toHit(S) ?? (r && S.air.tas > 60 ? r.x / FT / S.air.tas * 3600 : null); };
/* the figure on the HUD and on the pod's page: to the release, then to the hit; to the steerpoint where nothing is computed */
const mmss = t => String(Math.floor(Math.max(0, t) / 60)).padStart(3, '0') + ':' + String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0');
/* with a JDAM: to the release, nought in the zone, and then to the hit; before it has been marked on the HUD, to the steerpoint. Pages 499 to 508 */
export const clockTo = S => { if (!groundMode(S) || !computed(S) || gps(S) && marksByEye(S) && !S.strike.mark) return toSteerpoint(S); const t = gps(S) ? toHit(S) ?? toGo(S) : S.g.post || delivery(S) === 'CCRP' ? toHit(S) ?? toGo(S) : toHim(S); return t === null ? '' : mmss(t); };

/* ---------------- letting go ---------------- */
/* why a weapon that has the wrong fuze does nothing: the engine only knows that it did nothing */
const FUZED = { NOSE: 'The fuze was at NOSE: they opened right after they had left, and the bomblets came down short of them and far apart. Set NSTL.', TAIL: 'The fuze was at TAIL: that leaves a cluster bomb shut, and it is a dud. Set NSTL.' };
/* opened so high up they lie so thin that they do nothing. The figures are the trainer's own */
const THIN = { open: 99999, wide: 1400, pow: .05 };
/* the button in CCIP */
export function now(sim) {
  if (maverick(sim.S)) return shootMav(sim); if (harm(sim.S)) return shootHarm(sim); const S = sim.S, q = sight(S), kind = weapon(S), T = S.strike, rocket = kind === 'hydra';
  if (!q || !q.at) return no(sim, 'Nothing leaves: there is no ground under the pipper.');
  if (q.held && RUNS[S.air.scene].post) { mark(sim, q); return true; }
  if (q.held) return no(sim, 'Nothing leaves: the pipper is only waiting at the foot of the glass, and the delay cue is on the line. A press now would mark that place and drop nothing. Wait until the cue has gone.');
  if (rocket) {                                                               // SGL empties one launcher, station 3 first, page 389; PAIR one on each side
    const one = !S.g.pair && S.stores.stations.find(s => s.kind === kind && s.left > 0), n = Math.min(one ? one.left : leftOf(S), POD * (S.g.pair ? 2 : 1)); if (one) one.left -= n; else take(S, n);
    drop(S, { kind, n, every: S.g.pair ? .04 : .08, aim: T.at, ...(one ? { side: one.side } : {}) }); return true;
  }
  const s = string(S), fuze = profile(S).fuze, bad = STORES[S.stores.sel].opens && FUZED[fuze]; take(S, s.n);
  const id = drop(S, { kind, ...s, aim: T.at, ...(bad ? fuze === 'TAIL' ? { fuze: 'safe' } : { own: THIN } : {}) }); if (bad && T.sticks[id]) T.sticks[id].but = bad;
  return true;
}
/* Pressed while it waits there, the button marks what the pipper is on, page 337, and the computer takes over: S.g.post. On him, if his middle is inside its ring */
const RINGED = .42;
function mark(sim, q) {
  const S = sim.S, o = find(S, S.strike.at), p = heldOff(S) < RINGED ? o : under(S, q.at.x, q.at.y); if (!p) return;
  S.strike.mark = { n: p.n, e: p.e, u: groundAt(S, p.n, p.e) }; S.tac.steady = 0; S.g.post = { alt: Math.max(4500, S.air.alt - S.strike.floor - RUNS[S.air.scene].post.down), gone: false }; S.g.hold = true;
  if (!near(S)) no(sim, `The pipper was not on him: you have marked the ground ${(Math.round(Math.hypot(p.n - o.n, p.e - o.e) / 100) * 100).toLocaleString('en-US')} ft away from him. Press again to let go of it, and put the pipper on him first.`);
}
/* let go before the bomb has gone, or another mode: the place is forgotten. The same when it has hit */
function forget(sim) {
  const S = sim.S, P = S.g.post; if (!P) return; const let_ = !P.gone && !S.g.hold;
  if (!let_ && delivery(S) === 'CCIP' && !(P.gone && !busy(S.strike))) return;
  const why = !groundMode(S) ? 'You have left A-G' : S.g.gun ? 'The gun is up now' : !armed(S) ? 'MASTER ARM is not at ARM any more' : delivery(S) !== 'CCIP' ? 'The mode is no longer CCIP' : 'You let go of the button';
  S.g.post = null; S.strike.mark = null; S.g.hold = false; if (!P.gone && !struck(S)) sim.emit(`${why}, and the computer has forgotten the place. ${why.startsWith('You let') ? 'Put' : 'Put that right, then put'} the pipper on him and press again.`, 'warn');
}
/* a CBU-105 or a JDAM is given its target while the button is held: whoever lets go then has a dead one on the station. Page 374 */
export function letGo(sim) {
  const S = sim.S, was = S.g.hold; S.g.hold = false; if (!was || !smart(S) || !groundMode(S) || !armed(S) || !aimed(S)) return;
  const n = gps(S) ? takeOne(S) : take(S, 1)[0]; if (n) sim.emit(`You let go before it had been given its target: a hung store. The one on station ${n.no} is lost${leftOf(S) ? ', and the next one is up.' : '.'}`, 'warn');
}
/* the trigger: a press is a burst of a second and a bit, however short the click */
export function burst(sim) {
  const S = sim.S;
  if (!S.g.gun) return no(sim, 'The gun is not up: the SMS page has bombs or rockets. The button over A-G brings up the GUN.');
  if (!armed(S)) return no(sim, 'The gun does not fire: MASTER ARM is not at ARM.');
  if (S.fight.gun.fired >= GUN) return no(sim, 'The drum is empty. The trainer fills it again.');
  S.tac.burst = 1.3; return true;
}
/* what runs out is there again */
function fill(sim, dt) {
  const S = sim.S, T = S.strike, F = S.fight.gun, mine = RUNS[S.air.scene].plan.kind, k = !leftOf(S) || !S.stores.stations.some(s => s.kind === mine) || leftOf(S, mine) ? S.stores.sel : mine;      // the drill's own, also while something else is up
  if (F.fired >= GUN - .5 && !F.on) { S.tac.dry = (S.tac.dry || 0) + dt; if (S.tac.dry > 2) { F.fired = 0; S.tac.dry = 0; sim.emit('The drum was empty: 512 rounds are five seconds. The trainer has filled it again. Short bursts.', 'warn'); } }
  if (k && !leftOf(S, k) && !struck(S) && (toDo(S) || !T.queue.length && !T.falling.some(f => f.over === null))) { refill(S, k); sim.emit(`The last ${STORES[k].name} is gone. The trainer has hung up new ones.`, 'warn'); }
}

/* ---------------- a moment of it ---------------- */
export const leg = S => S.strike.run ? S.strike.run.leg : 'level';
/* miles to the roll-in */
const out = S => { const Q = RUNS[S.air.scene], R = S.strike.run, far = S.tac.went && Q.again || (!S.tac.went && Q.wide || Q.plan).dist; return !R || R.leg === 'start' ? far : Math.max(0, far - R.t * S.air.tas / 3600); };
/* How fast the country goes by. Switches wrong: slower the nearer the roll-in is, so that nobody is there before he is ready. All of them right: quicker, down to the last mile */
const CREEP = .001;                                                            // it never stands quite still, or nothing on the ground and nothing in the air would ever get anywhere again
function pace(S, Q, dt, ready) {
  if (Q.harm) { S.strike.pace = Math.max(CREEP, S.strike.pace + (harmPace(S, Q, Q.wide ? ready : !owes(S), struck(S)) - S.strike.pace) * Math.min(1, 4 * dt)); return; }
  if (Q.least) {                                                               // a Maverick: slower the nearer he is, first to where it may lock on, and when all is set, on to where it still can be shot
    const t = toHit(S), r = range(S, S.strike.at).x / FT, set_ = !Q.wait || !owes(S, 'near') && !chill(S) && !needsPod(S) && !marking(S), to = t !== null ? t > 8 ? 2.5 : 1 : struck(S) || !['level', 'aim'].includes(leg(S)) ? 1 : clamp((r - (set_ ? Q.least : Q.wait)) / 1.5, 0, 1) * (set_ && r < 7.6 ? Q.slow : 1);
    S.strike.pace = Math.max(CREEP, S.strike.pace + (to - S.strike.pace) * Math.min(1, 4 * dt)); return;
  }
  /* Something left to set up on the pod, the radar or the HAD, and not on the way in yet: whatever has been let go too early, the country waits. In the circle too, as soon as he is ahead again: in a turn neither the antenna nor the cursor finds him */
  const sets = !ready && (toPlace(S) || Q.hts) && ['level', 'start', 'wait'].includes(leg(S)) && !struck(S) && !good(S);
  if (flat(S) && !sets && (diving(S) || toHit(S) !== null)) {                                            // level, and the computer lets go: quick as long as there is nothing to do
    const t = toDo(S) && sent(S, S.strike.at) ? null : toHit(S), g = toGo(S), near = toPlace(S) && !(gps(S) && S.g.hold) ? clamp((range(S, S.strike.at).x / FT - (Q.near || Q.zone.min + .7)) / 1.5, astray(S) ? TURNS : 0, 1) * Q.slow : 1;
    if (t === null && near < 1 && (g === null ? !gps(S) || !marksByEye(S) || !!S.strike.mark : g < 3) && diving(S)) { S.strike.pace = Math.max(CREEP, S.strike.pace + (near - S.strike.pace) * Math.min(1, 4 * dt)); return; }                                  // in the zone of a JDAM he can wait: slower the nearer he comes to where it ends
    const to = t !== null ? t > (Q.laser ? 15 : 8) && !(gps(S) && !ripple(S) && good(S) && !seenOff(S)) ? Q.fall || 2.5 : 1 : ready && g !== null && g > (Q.calm ? 5 : 13) && S.tac.steady > 6 ? Q.calm || 1.8 : g !== null && g < 8 && g > -2 ? Q.zone && !S.g.hold && !gps(S) ? .3 : 1 : Q.slow;
    S.strike.pace += (to - S.strike.pace) * Math.min(1, 4 * dt); return;
  }
  const L = leg(S), far = out(S), T = S.strike, m = L === 'aim' && Q.reach && miss(S), to = m && Math.abs(m.long) < 600 ? Q.slow * .6 : L === 'aim' || L === 'hold' && !S.g.gun ? Q.slow : L === 'wait' && sets ? Math.abs(range(S, S.strike.at).az) < 15 ? .002 : 3 : L === 'wait' && ready ? 3 : L !== 'level' ? 1 : ready && Q.wide && !S.tac.went ? .3 * clamp(far / 2, .05, 1) : ready ? far > 1 ? 1.8 : 1 : Q.plan.dive ? clamp(far / 2.5, .003, 1) : clamp((far - .05) / 2.5, 1e-6, 1);                     // level he never gets there at all: a circle would turn the pod and the box away from him
  T.pace = Math.abs(to - T.pace) < .002 ? to : T.pace + (to - T.pace) * Math.min(1, 4 * dt);
}
/* One who stands to the side: as long as a switch is wrong you go past him. When all are right there are some seconds to find him at the edge of the glass, and then you turn */
const LOOK = 20;
/* you go level, and the computer lets go: from the start, or since the press that marked the place */
/* the drill's own weapon finds its way by itself, whatever is up at the moment */
const toPlace = S => ['gbu38', 'agm154'].includes(RUNS[S.air.scene].plan.kind);
/* past the near edge of its zone, or past him: from here none gets down to him any more */
const passed = S => { const r = range(S, S.strike.at); return r.x / FT < RUNS[S.air.scene].zone.min || r.along < 0; };
/* the nose is beside him, and nobody has the stick: you are being flown back on to the line, and that takes time in which the country goes by */
export const astray = S => leg(S) === 'aim' && S.fight.stick.idle >= LET_GO && Math.abs(range(S, S.strike.at).az) > .4;
const flat = S => !RUNS[S.air.scene].plan.dive || !!S.g.post;
/* The pipper that waits, kept on him, for run(): until it can be, the dive stays as shallow as it is planned */
function waitsOn(S) {
  const q = sight(S), at = q && q.at || { x: 0, y: -FOOT }, g = him(S), o = onGlass(S, beyond(S)); if (!g || !o) return at;
  return { x: o.x - g.x + at.x, y: o.y - (g.y <= at.y ? g.y - at.y : clamp(-RUNS[S.air.scene].plan.dive - pathOf(S), -3, 3)) };
}
/* where such a dive meets the ground: far behind him */
const beyond = S => { const { plan, post } = RUNS[S.air.scene], o = find(S, S.strike.at), h = plan.hdg * RAD; return { n: o.n + post.far * Math.cos(h), e: o.e + post.far * Math.sin(h), u: S.strike.floor }; };
/* degrees from him to the pipper, also while it only waits */
export function heldOff(S) { const q = sight(S), g = him(S); return q && q.at && g ? Math.hypot(g.x - q.at.x, g.y - q.at.y) : 99; }
function sideways(S, Q, dt, ready, real) {
  const T = S.tac, W = Q.wide; T.steady = diving(S) ? (T.steady || 0) + dt : 0; if (!W || T.went) return {};
  if (ready) T.calm = (T.calm || 0) + real; else T.calm = 0; if (T.calm > (Q.look || LOOK)) { T.went = true; return { from: W.then ?? 40 }; }
  const o = find(S, S.strike.at), way = r => [r * Math.cos(W.hdg * RAD), r * Math.sin(W.hdg * RAD)], b = (W.hdg + W.off) * RAD, d = W.from * FT, on = way(30 * FT);
  return { at: { n: o.n - d * Math.cos(b) + on[0], e: o.e - d * Math.sin(b) + on[1] }, hdg: W.hdg, from: 30 - W.dist, dist: W.dist };
}
/* down in the dive it comes from the one to the other, by the height; and back with the pull-out */
function noseUp(S, Q, dt) {
  const [a, b] = Q.nose, P = Q.plan, T = S.tac, k = clamp((S.air.alt - S.strike.floor - P.release - 500) / (P.alt - P.release) / .6, 0, 1), to = diving(S) ? b + (a - b) * k : a;
  return T.nose = T.nose === undefined ? a : T.nose + clamp(to - T.nose, -.8 * dt, .8 * dt);
}
export function frame(sim, dt, real) {
  const S = sim.S; forget(sim); if (real !== 0) power(S, dt); if (ripple(S)) bind(S);
  const Q = RUNS[S.air.scene], T = S.strike, ready = !!Q.least || !!Q.harm && !Q.wide || !owes(S) && !needsPod(S) && !waking(S) && !marking(S) && !roverWaits(S) && !(Q.hts && htsWaits(S)), w = real === 0 ? 0 : dt * T.pace;
  if (dt > 0 && real !== 0) pace(S, Q, dt, ready);
  run(S, dt, { ...Q.plan, ...(Q.post ? S.g.post ? { kind: 'mk82air', dive: 0, alt: S.g.post.alt, from: 40, low: 500, g: 3 } : { aim: waitsOn, at: beyond(S) } : {}), ...(Q.nose ? { nose: noseUp(S, Q, real === 0 ? 0 : dt) } : {}), ready, dist: S.tac.went && Q.again || Q.plan.dist, ...sideways(S, Q, w, ready, real), ...(Q.harm ? harmPlan(S, Q, Q.wide ? ready : !owes(S)) : {}), ...(flat(S) && leg(S) === 'hold' ? { hand: 0 } : {}) }, real);          // level, once it has gone, there is nothing left to aim: the stick goes from the picture, and the page under it can be read
  groundTick(S, dt, real); here(S); markFrame(sim, dt, real); htsFrame(S, dt, real); podFrame(S, dt, real); mavFrame(sim, dt, real); harmFrame(sim, dt, real); radarFrame(sim, real === 0 ? 0 : dt, w, real);
  if (w > 0) {
    const L = leg(S); if (L === 'aim') S.tac.went = true;
    if (L === 'aim' && gps(S) && marksByEye(S) && !S.strike.mark && range(S, T.at).along < ((Q.near || Q.zone.min) - .1) * FT) again(S, `The ${name(S)} is going under the nose, and nothing is marked. You start the run again.`);
    if (L === 'aim' && gps(S) && toHit(S) !== null) T.run.fired = true;                                                   // it may have gone before the aiming began: he was in the zone already
    if (L === 'aim' && Q.plan.kind !== 'm61' && !computed(S) && !leftOf(S) && busy(T)) T.run.fired = true;                 // everything went before the dive had begun: nobody dives on with nothing
    /* past the near edge with nothing on its way, held or not and whatever is up: round again, or he would wait there for ever */
    if (L === 'aim' && toPlace(S) && !busy(T) && !T.run.fired && T.run.leg === 'aim' && passed(S)) { S.g.hold = false; again(S, `Too close to the ${name(S)} now, and nothing has gone. You start the run again.`); }
    /* so far past the point where it had to go that nobody waits for what is left of this run: `late` */
    if (L === 'aim' && Q.late && !busy(T) && !T.run.fired && T.run.leg === 'aim' && range(S, T.at).x < Q.late * FT) again(S, 'Too late for this run: the bar has gone past the marker, and nothing has gone. You start the run again.');
    if (S.g.hold && gps(S) && good(S) && !toDo(S)) { S.g.hold = false; no(sim, struck(S) ? 'He burns already: nothing more has to go.' : 'One is on its way to him already.'); }
    if (gps(S)) { const why = S.g.hold && outOf(S, aimed(S), zoneOf(S)); if (why) { S.g.hold = false; no(sim, why); } if ((jsow(S) ? letJsow : letJdam)(S, dt, S.g.hold && holding(S), aimed(S), zoneOf(S))) S.g.hold = false; }
    else if (S.g.hold) { const q = computer(S, dt, holding(S), { kind: weapon(S), ...string(S), aim: aimed(S), ...(Q.code ? { code: Q.code } : {}), ...(smart(S) ? { zone: zoneOf(S), own: { open: S.g.wc.ba } } : {}) }); if (q && q.went) { take(S, string(S).n); S.g.hold = false; if (S.g.post) S.g.post.gone = true; } }
    if (toDo(S)) T.run.fired = false;                          // there is more to go in this pass: straight on
    S.tac.burst = Math.max(0, S.tac.burst - w);
    const g = S.g.gun && sight(S), hot = S.g.gun && groundMode(S) && armed(S) && (S.tac.burst > 0 || S.sw.trigger === 'in');
    strafe(S, dt, hot, { kind: 'm61', rate: 100, at: g ? g.at : null, rounds: GUN });
    /* the pipper has long gone over him and nothing has left: nobody dives on for that */
    if (L === 'aim' && Q.reach && !T.run.fired && !computed(S)) { const m = miss(S); if (m && m.long > 2500) again(S, `The pipper has gone past the ${name(S)}. You start the run again.`); }
    if (L === 'aim' && Q.post && !S.g.post && !T.run.fired && range(S, T.at).along < 1.3 * FT) again(S, `You are nearly over the ${name(S)}, and nothing has been marked. You start the run again.`);
    /* one of several still stands: he is next */
    const o = find(S, T.at); if (o && o.gone > 2 && !busy(T) && !ripple(S)) { const n = S.fight.foes.find(f => f.gone === null); if (n) { T.at = n.id; sim.emit(`One is left: round again for the ${name(S)}.`, 'warn'); } }
    tell(sim); fill(sim, dt);
    if (S.air.g > S.w.most) S.w.most = S.air.g;
  }
  fightTick(S, dt, real); tell(sim);
}
const busy = T => T.queue.length > 0 || T.falling.some(f => f.over === null) || T.rounds.length > 0;

/* ---------------- what the steps ask ---------------- */
const name = S => { const o = find(S, S.strike.at); return o ? o.name || o.type : 'target'; };
const smsR = S => { const D = S.g.R, i = D.slots.indexOf('sms'); return i < 0 ? D.menu ? 'osbR6' : 'osbR' + (14 - D.at) : 'osbR' + (14 - i); };
const DIGIT = [10, 20, 19, 18, 17, 16, 6, 7, 8, 9], OPEN = { gap: 9, rp: 10, rng: 9, ba: 18, ang: 6 };
/* the next key for a figure on the SMS page */
function keyed(S, on, figure) {
  const P = S.g.pad, is = on === 'rng' ? S.g.rng : on === 'ba' ? S.g.wc.ba : on === 'ang' ? S.g.jd.ang : on === 'gap' && jsow(S) ? S.g.js.gap : profile(S)[on], v = String(figure);
  if (is === figure) return P && P.on === on ? 'osbR3' : ''; if (!P) return page(S, 'osbR' + (on === 'gap' && jsow(S) ? 18 : OPEN[on]));
  if (P.on !== on) return 'osbR3'; if (P.v === v) return 'osbR2'; return 'osbR' + (v.startsWith(P.v) ? DIGIT[+v[P.v.length]] : 4);
}
/* a button of the page itself: a figure that is being typed, or the list of modes, is in the way */
const page = (S, id) => S.g.pad ? 'osbR3' : S.g.modes ? 'osbR2' : id;
const kind = k => S => S.g.gun ? page(S, 'osbR1') : S.stores.sel === k ? '' : page(S, kit(S)?.cntl ? 'osbR5' : 'osbR6');
/* the page of a CBU-105 or a JDAM has its control page behind it: from there back first */
const front = (S, id) => page(S, kit(S)?.cntl ? 'osbR5' : id);
/* the JSOW: one, or a pair one behind the other */
const rip = n => S => S.g.js.rip === n ? '' : page(S, 'osbR19');
/* steerpoint n: with the rocker from close by, else typed */
const dial = (S, n) => S.nav.no === n ? '' : unlit(S) || (S.ded === 'stpt' ? keyOf(S, n) : S.ded !== 'cni' ? 'hudDcs' : Math.abs(S.nav.no - n) < 5 ? 'stptSw' : 'icp4');
/* The first of these that is wrong, with the stores page up; when all are right another page may be there */
const set = (...L) => S => { for (const k of L) { const id = NEED[k](S); if (id) return NEED.sms(S) || id; } return ''; };
/* another page on a display: the button of an empty place opens the list, and there it stands */
const turnTo = (side, name, n, slot = 12) => S => { const D = S.g[side]; if (S.sw.mfdSw !== 'on') return 'mfdSw'; if (pageOn(S, side) === name) return ''; if (D.menu) return 'osb' + side + n; const i = D.slots.indexOf(name); return 'osb' + side + (i < 0 ? slot : 14 - i); };
/* one switch in two photos: whichever of the two is wrong is named by its own id, or after a Skip the page would put the other one back for ever */
const twin = (a, b) => S => S.sw[a] !== 'arm' ? a : S.sw[b] !== 'arm' ? b : '';
/* the data entry display is dark: nobody types into that */
const unlit = S => S.sw.ufcSw !== 'on' ? 'ufcSw' : S.sw.mmcSw !== 'on' ? 'mmcSw' : '';
const NEED = {
  fcr: S => S.sw.fcrPwr === 'on' ? '' : 'fcrPwr', laser: S => S.sw.rightHdpt !== 'on' ? 'rightHdpt' : twin('hudLaser', 'laserArm')(S), arm: twin('hudArm', 'masterArm'),
  ag: S => S.sw.mainPwr === 'off' ? 'mainPwr' : S.sw.hudSym !== 'on' ? 'hudSym' : S.sw.dgft !== 'centre' ? 'dgft' : groundMode(S) ? '' : 'hudAg',
  sms: S => S.sw.mfdSw !== 'on' ? 'mfdSw' : pageOn(S, 'R') === 'sms' ? '' : smsR(S),
  mk82: kind('mk82'), hydra: kind('hydra'), cbu87: kind('cbu87'), snakeye: kind('snakeye'), mk84: kind('mk84'), gbu12: kind('gbu12'), gun: S => S.g.gun ? '' : page(S, 'osbR1'),
  prof1: S => S.g.prof === 1 ? '' : page(S, 'osbR7'), ccip: S => profile(S).mode === 'CCIP' ? '' : S.g.pad ? 'osbR3' : S.g.modes ? 'osbR20' : 'osbR2', nstl: S => profile(S).fuze === 'NSTL' ? '' : page(S, 'osbR18'),
  sgl: S => profile(S).pair ? page(S, 'osbR8') : '', single: S => S.g.pair ? page(S, 'osbR8') : '', rp1: S => keyed(S, 'rp', 1), rp8: S => keyed(S, 'rp', 8), gap200: S => keyed(S, 'gap', 200), rng6000: S => keyed(S, 'rng', 6000),
  prof2: S => S.g.prof === 2 ? '' : page(S, 'osbR7'), ccrp: S => profile(S).mode === 'CCRP' ? '' : S.g.pad ? 'osbR3' : S.g.modes ? 'osbR19' : 'osbR2', pair: S => profile(S).pair ? '' : page(S, 'osbR8'), gap100: S => keyed(S, 'gap', 100), rp3: S => keyed(S, 'rp', 3),
  mk82air: kind('mk82air'), cbu105: kind('cbu105'), gap25: S => keyed(S, 'gap', 25), rp2: S => keyed(S, 'rp', 2),
  dtos: S => profile(S).mode === 'DTOS' ? '' : S.g.pad ? 'osbR3' : S.g.modes ? 'osbR18' : 'osbR2',
  pwr: S => kit(S)?.on ? '' : front(S, 'osbR7'), vis: S => kit(S)?.mode === 'VIS' ? '' : front(S, 'osbR2'), pre: S => kit(S)?.mode === 'PRE' ? '' : front(S, 'osbR2'),
  ba2000: S => S.g.wc.ba === 2000 && !S.g.pad ? '' : S.g.pad || S.g.wc.cntl ? keyed(S, 'ba', 2000) : 'osbR5', back: S => kit(S)?.cntl ? page(S, 'osbR5') : '',
  gbu38: kind('gbu38'), gnd: S => JDAMNEED.gnd(S, id => page(S, id)), ang45: S => S.g.jd.ang === 45 && !S.g.pad ? '' : S.g.pad || S.g.jd.cntl ? keyed(S, 'ang', 45) : 'osbR5',
  agm154: kind('agm154'), behind: rip(1), single_: rip(0), place: S => dial(S, wanted(S)),
  tgpR: turnTo('R', 'tgp', 19), whot: S => S.pod.mode === 'whot' ? '' : 'tmsL', spot: S => S.g.post && !S.g.post.gone && !near(S) ? 'weaponRelease' : '',
  clear: S => page(S, ''),
  cni: S => S.ded === 'cni' ? '' : unlit(S) || 'hudDcs', stpt2: S => S.nav.no === 2 ? '' : unlit(S) || (S.ded === 'cni' ? 'stptSw' : 'hudDcs'), ralt: S => S.sw.rdrAlt === 'on' ? '' : 'rdrAlt',
  /* the pod's code, key by key, from whatever page is up */
  code: S => S.g.code === 1655 ? '' : unlit(S) ? unlit(S) : S.ded === 'lasr' ? { '': 'icp1', 1: 'hudTime', 16: 'icp5', 165: 'icp5', 1655: 'hudEntr' }[S.w.key] || 'hudRcl' : S.ded === 'misc' ? 'icp5' : S.ded === 'list' ? 'hudMsel' : 'hudList',
  /* the Maverick */
  sim: S => S.sw.hudArm !== 'sim' ? 'hudArm' : S.sw.masterArm !== 'sim' ? 'masterArm' : '', agm65g: kind('agm65g'), agm65d: kind('agm65d'), agm65h: kind('agm65h'), agm65k: kind('agm65k'), pwr65: S => S.mav.on ? '' : page(S, 'osbR7'),
  PRE: S => S.mav.mode === 'PRE' ? '' : page(S, 'osbR2'), VIS: S => S.mav.mode === 'VIS' ? '' : page(S, 'osbR2'), BORE: S => S.mav.mode === 'BORE' ? '' : page(S, 'osbR2'), wpn: turnTo('L', 'wpn', 18), wpnR: turnTo('R', 'wpn', 18, 13), fcrPage: S => locked65(S) || S.gm.mine && (RUNS[S.air.scene].radar !== 'gm' || roved(S)) ? '' : turnTo('L', 'fcr', 20)(S),
  podStp: S => onTarget(S) || locked65(S) ? '' : NEED.stpt2(S), eyeStpt: S => locked65(S) ? '' : NEED.stpt2(S),
  agm88: kind('agm88'), hPwr: S => S.harm.on ? '' : page(S, 'osbR7'), stpt4: S => S.nav.no === 4 ? '' : unlit(S) || (S.ded === 'cni' ? 'stptSw' : 'hudDcs'), hsdR: turnTo('R', 'hsd', 7, 13), rwr: S => S.sw.rwrPower === 'on' ? '' : 'rwrPower',
  ...PODNEED, ...MARKNEED, ...MAVNEED, ...HARMNEED, ...HTSNEED, ...RADARNEED,
};
NEED.bset = set('agm65g', 'PRE', 'pwr65', 'clear'); NEED.gset = NEED.bset; NEED.dset65 = set('agm65d', 'BORE', 'pwr65', 'clear'); NEED.kset = set('agm65k', 'PRE', 'pwr65', 'clear'); NEED.hset = set('agm65h', 'VIS', 'pwr65', 'clear');
NEED.harmset = set('agm88', 'hPwr', 'clear'); NEED.cset = set('cbu105', 'pwr', 'pre', 'clear');
NEED.jspwr = set('agm154', 'pwr'); NEED.jsset = set('agm154', 'pwr', 'behind', 'gap200', 'pre', 'clear'); NEED.jsone = set('agm154', 'pwr', 'single_', 'pre', 'clear');
NEED.jpwr = set('gbu38', 'pwr'); NEED.jset = set('gbu38', 'pwr', 'gnd', 'ang45', 'back', 'pre', 'clear'); NEED.jvis = set('gbu38', 'pwr', 'gnd', 'back', 'vis', 'clear');
/* its page is only asked for while something on it is wrong: later the display may have another */
NEED.heom = S => { const H = S.harm; return H.mode === 'POS' && H.sub === RUNS[S.air.scene].sub && !H.page ? '' : NEED.wpn(S) || NEED.hPos(S) || NEED.hSub(S); };
NEED.podR = S => S.g.soi === 'R' ? '' : 'dms';
NEED.dset = set('mk82', 'prof2', 'dtos', 'nstl', 'sgl', 'rp1', 'clear');
/* the place that has been marked with the press is where he stands */
const near = S => { const o = find(S, S.strike.at), m = S.strike.mark; return !!m && Math.hypot(m.n - o.n, m.e - o.e) < 300; };
/* Once the bomb has gone only what steers it counts: nothing at all, or the pod, its code and its track. One that was let go too early and comes down somewhere else counts for nothing: the list goes on */
const STEERS = 'code pod laser ag tgp soi area naro zoom over point';
const wants = S => { const Q = RUNS[S.air.scene]; if (Q.ripple) return good(S) ? '' : Q.needs; return computed(S) && flat(S) && toHit(S) !== null ? Q.laser ? STEERS : (toPlace(S) || Q.hts) && !good(S) ? Q.needs : '' : Q.needs; };
const needsPod = S => RUNS[S.air.scene].needs.includes(' pod ') ? podCold(S) : '';
/* The first switch that is still wrong for this drill, or as far as `upTo` of its list; '' when nothing is */
export function owes(S, upTo) { for (const k of wants(S).split(' ')) { if (!k || k === upTo) return ''; const id = NEED[k](S); if (id) return id; if (k === 'pod' && podCold(S) || ['mark', 'mmark'].includes(k) && marking(S) || stops(S, k) || harmStops(S, k) || htsStops(S, k) || ['rover', 'cross', 'cross2'].includes(k) && roverStops(S, k)) return ''; } return ''; }
/* which way the one goes that is named first: for `way` of a step */
export const wayOf = S => { const id = owes(S); return id === 'tms' ? stickOn(S) === 'wpn' ? harm(S) ? 'UP' : eyeWay(S) : stickOn(S) === 'fcr' ? roverWay(S) : marksByEye(S) && S.g.soi === 'hud' ? markWay(S) : tmsWay(S) : id === 'dms' && (RUNS[S.air.scene].needs.includes(' hud ') || RUNS[S.air.scene].needs.includes(' mhud ') && !marked(S)) ? 'UP' : { dms: 'DOWN', cursor: 'SLEW', manRng: 'CW, in', stptSw: ripple(S) && wanted(S) < S.nav.no ? 'DOWN' : 'UP', hudDcs: 'RTN', throttle: 'MIL' }[id] || ''; };
export const typed = (S, on, v) => !!S.g.pad && S.g.pad.on === on && S.g.pad.v === String(v);
/* before a figure: the list up to it, and then the keys of the figure itself. `v`: what this step is there to have typed */
export const keyFor = (S, upTo) => owes(S, upTo) || (LATER.includes(upTo) && roverWaits(S) || POINTS.includes(upTo) && podHears(S) ? '' : NEED[upTo](S));
/* the page of the HTS pod on its display, for a step that only reads it */
export const hadUp = S => NEED.ag(S) || NEED.hts(S) || NEED.hadUp(S);
/* what comes after the crosshair has to wait for it */
const LATER = ['exp', 'rmark', 'gmark', 'wsoi', 'narrow', 'lock'];
/* and the pod has nothing to do while the cursor is still on its way to him on the HAD */
const POINTS = ['area', 'over', 'zoom', 'point'];

export const struck = S => S.fight.foes.every(f => find(S, f.id).gone !== null);
/* seconds since he went up; with several places in one pass, since the last of them did */
const burning = S => Math[ripple(S) ? 'min' : 'max'](...S.fight.foes.map(f => find(S, f.id).gone ?? 0));
/* how hard what is on its way will hit him: by the sums the engine does when it gets there. 1 and he burns */
function dealt(S, id) {
  const o = find(S, id); if (o.gone !== null) return 1; let sum = o.hurt;
  for (const s of S.strike.falling) {
    const K = KINDS[s.kind], e = s.end;
    if (s.T && s.over === null && s.fuze === 'safe') continue;
    if (s.T && s.over === null) { const p = s.aim && placeOf(S, s.aim), d = p && !s.reach ? offFrom(o, p.n, p.e) : 9e9; if (d < 300) sum += 1; continue; }      // it steers itself to the place it was given, and lies wide enough there
    if (s.over !== null || !e || s.fuze === 'safe' || e.t < s.arm || K.open && e.open === null) continue;
    const kill = K.open ? K.wide * 1.25 : K.kill, d = offFrom(o, e.p[0], e.p[1], e.v); if (d < kill) sum += K.pow / (o.hard ?? HARD[o.type] ?? 1) * (d <= 0 ? 2.5 : 1 - d / kill);
  }
  return sum;
}
/* it has left, and it will do */
export const good = S => struck(S) || (ripple(S) ? !unsent(S).length : dealt(S, S.strike.at) >= 1);
/* feet from him to where the pipper is, along your way and to the right; null while it only waits */
export function miss(S) {
  const p = impact(S, weapon(S)), o = find(S, S.strike.at); if (!p || !o) return null;
  const h = Math.atan2(velocity(S)[1], velocity(S)[0]), a = p.n - o.n, b = p.e - o.e; return { long: a * Math.cos(h) + b * Math.sin(h), right: b * Math.cos(h) - a * Math.sin(h) };
}
export const diving = S => leg(S) === 'aim' || leg(S) === 'hold';
/* where the ground he stands on is on the glass */
const him = S => { const p = placeOf(S, S.strike.at); return onGlass(S, [p.n, p.e, groundAt(S, p.n, p.e)]); };
/* degrees from the fall line to him, and from the pipper to him */
export function offLine(S) { const q = sight(S), g = him(S); if (!q || !q.line || !g) return 99; const [a, b] = q.line, u = b.x - a.x, v = b.y - a.y, l = Math.hypot(u, v) || 1; return Math.abs((g.x - a.x) * v - (g.y - a.y) * u) / l; }
export function offPipper(S) { const q = sight(S), g = him(S); return q && q.at && !q.held && g ? Math.hypot(g.x - q.at.x, g.y - q.at.y) : 99; }
/* it only counts once the roll-in is over and there has been time to read what is asked */
const steady = (S, s) => diving(S) && S.strike.run.t > s;
export const lined = S => steady(S, 2.5) && Math.abs(S.air.bank) < 15 && offLine(S) < .5;
export const onHim = S => steady(S, 2.5) && offPipper(S) < .3;
export const cueGone = S => { const q = sight(S); return diving(S) && !!q && !!q.at && !q.held; };
export const slant = S => { const q = sight(S); return q && q.slant || 99999; };
/* where he is with the run, while that is not yours to change; '' in the dive */
export function coming(S) {
  if (struck(S) || owes(S)) return ''; const L = leg(S), T = S.strike, cold = needsPod(S) || waking(S) || marking(S) || roverWaits(S) || podHears(S) || mavWaits(S), dive = !flat(S); if (cold) return cold;
  if (L === 'level' || L === 'start') return dive ? `You are flown in: ${out(S).toFixed(1)} nm to the roll-in.` : 'You are flown in.'; if (L === 'wait') return dive ? 'You circle in front of the roll-in.' : 'You circle in front of him.'; if (L === 'roll') return 'Rolling in.'; if (L === 'hold' && dive && T.run.fired && busy(T)) return falling(S);
  if (L === 'up' || L === 'away' || L === 'back') return busy(T) ? falling(S) : dive ? 'Pulled up. You come round for another run.' : 'You come round for another run.'; return '';
}
const podHears = S => RUNS[S.air.scene].hts ? htsWaits(S) : '';
const falling = S => { const q = toHit(S), t = q || 0; return t > .5 ? `On its way: ${Math.ceil(t)} s.` : q !== null || !S.strike.rounds.length ? 'It is there.' : 'The rounds are on their way.'; };
/* the release: what is still to come before the button, or nothing. first: the switch that is wrong, if one is */
export function waits(S) {
  if (good(S) || owes(S)) return ''; if (harm(S)) return harmWaits(S); const c = coming(S), Q = RUNS[S.air.scene]; if (c) return c;
  if (Q.post && !S.g.post) return heldOff(S) < RINGED ? '' : 'Bring the pipper on to him first.';
  if (flat(S)) {
    if (Q.least) return toHit(S) !== null ? falling(S) : keyhole(S) ? '' : 'He is outside the keyhole.';
    const h = toHit(S), t = toGo(S); if (h !== null) return Q.laser && lasing(S) ? falling(S) : Q.laser && h > LASE ? `${Math.ceil(h)} s to the hit. Lase from ${LASE}.` : Q.laser ? '' : falling(S);
    if (S.strike.run.fired) return smart(S) && busy(S.strike) ? 'It goes.' : 'You come round for another run.';
    if (gps(S) && t !== null && t < .5) return passed(S) ? 'Too close now. You come round for another run.' : outOf(S, aimed(S), zoneOf(S)) ? 'What is designated lies behind you.' : holding(S) ? `Held. The ${jsow(S) ? 'weapon' : 'bomb'} is being given its target.` : '';
    if (t !== null && t < -.5) return 'Too late for this run: the bar has gone past the marker.'; if (holding(S)) return t === null ? 'Held.' : `Held. It lets go by itself: ${Math.max(0, Math.ceil(t))} s.`;
    return t === null || t > CUE ? `Wait${t === null ? '' : `: ${Math.ceil(t)} s to the release`}. The bar has to start down first.` : '';
  }
  if (S.strike.run.fired && busy(S.strike) || !Q.plan.kind?.startsWith('m61') && !leftOf(S)) return busy(S.strike) ? falling(S) : 'The trainer hangs up new ones.';
  if (Q.plan.kind === 'm61' || Q.plan.kind === 'hydra') { const far = Q.plan.kind === 'm61' ? S.g.rng : 8000; return offPipper(S) > .45 ? 'Bring the pipper on to him first.' : slant(S) > far ? `Wait: ${Math.round(slant(S) / 100) * 100} ft. ${Q.plan.kind === 'm61' ? 'The range bar has to reach the mark' : 'The bar over the pipper comes'} at ${far.toLocaleString('en-US')}.` : ''; }
  if (!cueGone(S)) return 'Wait: the delay cue is still on the line.'; const m = miss(S); if (!m) return '';
  return Math.abs(m.right) > 250 ? 'Bring the fall line on to him first.' : m.long < -Q.reach ? 'Wait: the pipper comes up to him by itself.' : m.long > Q.reach ? 'Too late for this run: the pipper has gone past him.' : '';
}
/* the button that lets it go, for a step after the release that finds nothing on its way: skipped, or missed */
const TRIGGER = S => RUNS[S.air.scene].plan.kind === 'm61' ? 'trigger' : RUNS[S.air.scene].laser && toHit(S) !== null ? 'trigger1' : 'weaponRelease';
export const shoot = S => good(S) ? '' : owes(S) || (waits(S) ? '' : TRIGGER(S));
export const climbs = S => leg(S) === 'up' ? S.air.pitch > 18 || S.air.pitch > 4 && S.strike.run.t > 4 : struck(S) && !diving(S) || ['away', 'back'].includes(leg(S)) && S.air.pitch > 18;
/* he burns, and the last of what was let go is down too: only then does the page say what came of it */
export const burns = (S, s = 2) => struck(S) && burning(S) > s && !busy(S.strike);
export const after = S => good(S) ? struck(S) ? '' : falling(S) : waits(S);

/* ---------------- and where the computer lets go ----------------
   The solution cue starts down so many seconds before; and so long before the hit the laser comes on: 12 to 8 s, page 384 */
const CUE = 10, LASE = 12;
export const cueFalls = S => { const t = toGo(S); return diving(S) && t !== null && t < CUE - .3; };
/* it has gone, and it can still do: one the laser steers does as long as somebody steers it */
export const away = S => struck(S) || (RUNS[S.air.scene].laser ? toHit(S) !== null : good(S));
/* and it has been on its way long enough to be seen leaving, with the time to the hit beside it */
export const seenOff = S => struck(S) || good(S) && S.strike.falling.filter(q => q.over === null).every(q => q.t > STAYS);
export const held = S => holding(S) || away(S);
/* you are on the way to him now, and no longer past him */
export const turned = S => diving(S) || away(S);
/* he is on the glass: the box round him is whole */
export const inGlass = p => Math.abs(p.x) < 7.6 && p.y < 1.8 && p.y > -13.2;
export const whole = S => { const w = goal(S), g = diving(S) && w && onGlass(S, w); return !!g && inGlass(g) && Math.abs(g.x) < 5; };
/* the marker on the steering line */
export const onLine = S => { const q = sight(S); return (diving(S) || leg(S) === 'loft') && !!q && !!q.steer && Math.abs(q.steer.off) < .6; };
export const steers = S => RUNS[S.air.scene]?.laser && computed(S);
export const lase = S => struck(S) || toHit(S) !== null && lasing(S);
export const twelve = S => struck(S) || toHit(S) !== null && (toHit(S) <= LASE || lasing(S));
export const cold = S => needsPod(S) || podHears(S);
/* the pod or the eye of the missile is not ready yet, and would refuse what the step asks for */
export const asleep = S => needsPod(S) || chill(S);
export const untilCue = S => { const t = toGo(S); return t === null ? 'Wait.' : `${Math.max(0, Math.ceil(t))} s to the release. It starts down at ${CUE}.`; };
/* the laser, once the bomb is on its way: first whatever keeps it from him */
export const keeps = S => toHit(S) === null ? shoot(S) : owes(S);
/* level again after the press that marked him, with the marker on the line */
export const levelled = S => !!S.g.post && S.air.vs > -5000 && onLine(S);
/* the CBU-105 gets there from here */
export const inBracket = S => { const q = smart(S) && sight(S); return !!q && diving(S) && q.max !== null && q.x / FT <= q.max && q.x / FT >= q.min; };
/* and for some seconds, so that the step can be read */
export const settled = S => S.tac.steady > 6;
