/* ============================================================
   AV-8B N/A HARRIER II · THE GROUND DRILLS
   How you are flown to him, where the marks of the HUD are, what goes at a press, and what the steps of the sheet ask. The cockpit side of it (master mode, stores, armament panel, pages, stick) is in strike.js, the
   table of the drills in plans.js; the release by the computer is auto.js, the targeting pod pod.js, the TV in the nose dmt.js, the missile that flies at radars sidearm.js, the Mavericks mav.js and, for the laser, lmav.js, and the JDAM jdam.js; a drill in which nothing is let go has `cruise` and is cas.js. From Chuck's AV-8B guide, pages 236-295; the figures of the HUD are measured on its pictures.

   ALL PLACES ON THE GLASS ARE IN DEGREES OF THE NOSE, right and up, as everywhere in this jet: the gun cross is at 0, CROSS. The nose stands over the path by the angle of attack, so the pilot's marker hangs that far under it.

   Who flies: run() of kit/ground.js. While a switch is wrong still the country comes on slower and slower, and never as far as the roll-in: see pace().

   S.tac   what belongs to the run and not to the jet: went (a dive has been flown), steady (seconds of aiming), burst (s of firing left), dry (s since the drum is empty), let (S.strike.now when something last went), air (the engine gives the gun its air); on: seconds the marker has been on the line of the computer, laid: it has been there once, or you have had the stick
   ============================================================ */
import { fightTick } from '../kit/fight.js';
import { again, drop, fallTime, find, foesFrom, FT, glassOf, groundAt, groundTick, HARD, heightOver, impact, KINDS, offFrom, onGlass, pathOf, placeOf, RAD, range, refuse, run, strafe, strikeState, tell, under, velocity } from '../kit/ground.js';
import { bombMarks, leftOf, podLook, refill, storesState, take } from '../kit/sensors.js';
import { CROSS, DRUM, RUNS } from './plans.js';
import { autoMarks, AUTONEED, away, computed, frame as autoFrame, holds, marks, pace as autoPace, plan as autoPlan, waitsAuto } from './auto.js';
import { GOES, guides, letterL, podFrame, PODNEED, podOn, podStart, slewing, undesignates } from './pod.js';
import { awaits, DMTNEED, dmtStart, frame as dmtFrame, gives, pace as dmtPace, seized, tvOn } from './dmt.js';
import { cages, circle, fires, frame as saFrame, pace as saPace, plan as saPlan, SANEED, sidearmStart, waitsSa } from './sidearm.js';
import { jtacStart } from './radio.js';
import { behind, fires as shootMav, halts, looks, mavFrame, mavMarks, MAVNEED, mavReads, mavStart, pace as mavPace, plan as mavPlan, uncages, waitsMav } from './mav.js';
import { beyond, lets, lmavFrame, lmavMarks, LMAVNEED, lmavStart, pace as lmavPace, plan as lmavPlan, shoots, stays, waitsLmav } from './lmav.js';
import { casFrame, casStart, cruise, pointOf } from './cas.js';
import { barsRead, jdamFrame, jdamMarks, JDAMNEED, jdamReads, jdamStart, pace as jdamPace, plan as jdamPlan, presses, sentAll, termed, waitsJdam, waitsNext } from './jdam.js';
import { armed, flickTo, fresh, groundMode, kin, now, STICK, STORES, topOf } from './strike.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), comma = v => Math.round(v).toLocaleString('en-US');
export const drill = S => S.strike ? RUNS[S.air.scene] : null;
/* the kind this drill is about */
const mineOf = S => { const Q = drill(S); return Q.cruise ? '' : Q.mine || Q.plan.kind || (Q.post || Q.dmt).plan.kind; };
export const tactics = () => ({ went: false, laid: false, on: 0, steady: 0, burst: 0, dry: 0, let: null, air: true });

/* the four strokes on the HUD have been seen, or what flies off has come up over the nose and gone away: now for the picture from outside */
export const settledDown = S => S.tac.let === null || S.strike.now - S.tac.let > (['bomb', 'jdam'].includes(kin(S)) ? 2.5 : 4.5);
/* where the hit is seen from: feet away, and up */
export const seenFrom = S => drill(S)?.far || [900, 210];

/* ---------------- the beginning ---------------- */
export function arrive(S) {
  const Q = RUNS[S.air.scene]; if (!Q) return;
  const { load, sel, g = {}, strike, foes, plan = {}, pod, mode } = structuredClone(Q), gun = plan.kind === 'gau12';
  S.stores = storesState(load, { sel }); Object.assign(S.g, g); if (sel) S.g.set[sel] ??= fresh(sel); S.pod = pod ? podStart(pod) : null; if (pod?.sensor) S.g.sensor = pod.sensor; if (mode) S.mode = mode; S.tac = tactics(); S.dmt = Q.dmt ? dmtStart() : null; S.sa = Q.sidearm ? sidearmStart() : null; S.mav = Q.mav ? mavStart() : null; S.lmav = Q.lmav ? lmavStart() : null; S.jtac = Q.jtac ? jtacStart(Q.jtac) : null;
  S.jd = Q.jdam ? jdamStart() : null; S.cas = null; S.strike = strikeState(strike); foesFrom(S, ...foes); if (Q.cas) casStart(S, Q.cas); S.fight.trigger = gun ? 'trigger' : 'pickle'; if (Q.sidearm) S.fight.trigger = 'trigger'; if (Q.old) S.strike.mark = { ...Q.old }; if (!gun) S.fight.once = ['hydra', 'apkws', 'agm122'].includes(plan.kind) || Q.mav || Q.lmav ? 'Fire' : 'Drop'; if (Q.cruise) groundTick(S, 0);
}

/* ---------------- what is up, and where it would hit ----------------
   weapon(S): the kind that falls, or a kind made for it. A cluster opens so many seconds after it has left (page 259), and the engine knows a height: that of just then */
const SECS = { 'OP \u2013': 4, 'PR \u2013': 1.2 };
export function weapon(S) {
  const k = S.stores.sel; if (!k) return S.g.gun ? 'gau12' : null; if (k !== 'mk20') return k;
  const s = SECS[now(S)?.fuz], down = -velocity(S)[2]; return s ? { ...KINDS.mk20, kind: 'mk20', open: Math.max(1, heightOver(S) - down * s - 16.1 * s * s), arm: s - .15 } : { ...KINDS.mk20, kind: 'mk20' };
}
const nameOfKind = K => typeof K === 'string' ? K : K ? K.kind : '';
/* how many a press lets go, and how far apart. MULT: from so many stations at once, one on each side; INTV: times ten feet */
export function string(S) {
  const P = now(S); if (!P) return { n: 1 }; if (kin(S) === 'rocket') return { n: Math.min(leftOf(S), P.qty * P.mult), every: P.mult > 1 ? .05 : .09 };
  const n = Math.min(leftOf(S), Math.max(P.qty, P.mult)), gap = n > P.mult ? P.intv * 10 : 0; return { n, ...(gap ? { gap } : { every: .06 }), ...(P.mult > 1 ? { pair: 14 } : {}) };
}
/* how many of a kind there have to be for the next press. Not by string(): that already makes do with what is left, and with none left would ask for none */
const asks = (S, k) => { const P = k === S.stores.sel && now(S), all = S.stores.stations.reduce((n, s) => n + (s.kind === k ? s.max : 0), 0); return Math.min(all, !P ? 1 : kin(S) === 'rocket' ? P.qty * P.mult : Math.max(1, P.qty, P.mult)); };
/* the glass ends 12.7 degrees under the gun cross: there the cross of a bomb waits, broken, until it is true */
export const FOOT = 12.7 - CROSS;
export const fpm = S => { const g = glassOf(S, velocity(S)); return { x: g.x, y: g.y }; };
/* { how: 'bomb' the line and the cross, 'ring' the round one with its dot, fpm, at: the cross or the dot, held: it only waits at the foot, under: how much lower the true one is, slant ft } as bombMarks() of kit/sensors.js has
   them; null when this is not A/G. Everybody asks for it, several times a frame: it is worked out once */
const LAST = new WeakMap();
export function sight(S) {
  if (!groundMode(S)) return null;
  const a = S.air, m = S.strike.me, P = now(S), T = S.strike.mark, key = [S.stores.sel, S.g.gun, P && P.mode, P && P.fuz, P && P.qty * 10 + P.mult, T && T.n, T && T.e, !!S.g.post, a.alt, a.tas, a.vs, a.hdg, a.pitch, a.bank, m.n, m.e, m.drift].join(), was = LAST.get(S);
  if (was && was.key === key) return was.is; const is = marksOf(S, P); LAST.set(S, { key, is }); return is;
}
/* where what leaves the tube points: along the gun cross */
const TUBE = { x: 0, y: CROSS };
const dotOf = (S, kind) => { const f = impact(S, kind, { bore: TUBE }); return f && f.on && f.slant < 6 * FT ? { at: { x: f.on.x, y: f.on.y }, slant: f.slant } : null; };
/* The rockets that follow the laser are let go far beyond where a plain one would land: there the ring hangs so far under the marker, whatever the range (both pictures of page 287) */
const LASERED = ['apkws'], HANGS = 2.05;
function marksOf(S, P) {
  const W = weapon(S), base = { how: '', fpm: fpm(S), at: null, held: false }; if (!W || ['missile', 'mav', 'jdam'].includes(kin(S))) return base;
  if (LASERED.includes(W)) { const o = S.strike.mark || placeOf(S, S.strike.at), r = range(S, o); return { ...base, how: 'ring', at: { x: base.fpm.x, y: base.fpm.y - HANGS }, slant: r.slant }; }
  if (kin(S) !== 'bomb') {                                                     // too far away it hangs at the foot of the glass too
    const q = dotOf(S, W); if (!q) return { ...base, how: 'ring', at: { x: 0, y: -FOOT + 1 }, held: true, slant: 9e4 };
    return { ...base, how: 'ring', ...q, at: { x: q.at.x, y: Math.max(q.at.y, -FOOT + 1) }, held: q.at.y < -FOOT + 1 };
  }
  if (P.mode === 'AUT' || S.g.post) { if (!S.strike.mark || !computed(S)) return base; const M = bombMarks(S, W, S.strike.mark, { floor: FOOT, high: 4.9, from: 4.1, ...string(S) }); return { ...base, t: M.t, steer: M.steer, slant: M.slant, how: 'auto' }; }
  if (P.mode !== 'CIP') return base;
  const M = bombMarks(S, W, null, { floor: FOOT }); return { ...M, how: 'bomb', at: M.shown };
}
/* where the ring's thick part ends, degrees clockwise from the top: a straight line through its two forks. The gun's is measured on pages 291 and 292, that of the rockets is the same rule with their own figures */
export const FORKS = { gun: [54, 226], rocket: [67, 247] };
export function ring(S) {
  const q = sight(S); if (!q || q.how !== 'ring') return null; const [a, b] = FORKS[kin(S) === 'rocket' ? 'rocket' : 'gun'], { max, min } = S.g, on = max > min && min > 0;
  return { ...q.at, slant: q.slant, end: on ? clamp(a + (q.slant - min) * (b - a) / (max - min), 0, 360) : 360, forks: on ? [a, b] : null };
}
/* The tray: it comes up from below, so that it is at the marker when you are at the height that was typed behind PUC. About 1.75 degrees for every second that is left (pages 237, 239) */
const falling = S => -S.air.vs / 60;
export const pullUp = S => { const down = falling(S), t = S.g.puc && down > 20 ? (heightOver(S) - S.g.puc) / down : 99; return t < 9 ? Math.max(0, t) * 1.75 : null; };
/* and the big arrow, from the ground proximity warning: so many seconds from the ground, whatever was typed */
export const arrow = S => S.gpws && falling(S) > 20 && heightOver(S) / falling(S) < 4.5;
/* the word that says who measures the height: the radar altimeter as long as it reaches down, else the GPS; with the TV in charge neither (247). In its place the number of Sidearms (294) */
export const word = S => { const P = now(S); return kin(S) === 'mav' ? '' : kin(S) === 'missile' ? leftOf(S) + ' SA' : S.g.sensor === 'tv' && P && P.mode === 'AUT' ? 'AUTO' : !P && !S.g.gun || S.g.post ? '' : (S.ra && heightOver(S) < 5000 ? 'R' : 'G') + (P && P.mode === 'AUT' ? 'AUT' : 'CIP'); };

/* ---------------- letting go ---------------- */
export const busy = T => T.queue.length > 0 || T.falling.some(f => f.over === null) || T.rounds.length > 0;
const marksAt = (S, p) => { S.strike.mark = p && { n: p.n, e: p.e, u: groundAt(S, p.n, p.e) }; };
const ON_IT = 'One is on its way to him already.';
STICK.any.pickle = sim => {
  if (drill(sim.S).cruise) return no(sim, 'Nothing leaves: in this drill nothing is dropped.'); if (sim.S.jd) return presses(sim); if (sim.S.mav) return shootMav(sim); if (sim.S.lmav) return shoots(sim); const S = sim.S, W = now(S), Q = drill(S); if ((Q.auto || Q.post || Q.far_) && away(S)) return no(sim, struck(S) ? 'He burns already.' : ON_IT); const why = refuse(S, [
    [() => !drill(S).sidearm, 'Nothing leaves: this button is for bombs and rockets. The Sidearm goes with the trigger.'],
    [groundMode, 'Nothing leaves: this is not A/G. The A/G button first.'], [() => W || !S.g.gun, 'The gun is chosen, and it fires with the trigger. This button is for what hangs under the wings.'],
    [() => W, 'Nothing leaves: no store is chosen. Its word on the STRS page first.'], [() => drill(S).auto ? W.mode === 'AUT' : W.mode === 'CIP', drill(S).auto ? `Nothing leaves: MODE is at ${W && W.mode}, and there it goes by eye. For a release by the computer: AUT.` : `Nothing leaves: MODE is at ${W && W.mode}. This is a drop by eye: CIP.`],
    [armed, 'Nothing leaves: MASTER ARM is off.'], [s => leftOf(s) > 0, 'Nothing left of these.']]);
  if (why) return no(sim, why);
  if (drill(S).auto) return holds(sim);
  const T = S.strike, q = sight(S), rocket = kin(S) === 'rocket'; if (!q || !q.at) return no(sim, 'Nothing leaves: there is no ground under the cross.');
  if (good(S) && !struck(S)) return no(sim, ON_IT);
  if (drill(S).post && !diving(S)) return no(sim, `Not yet, nothing is marked. ${coming(S) || 'The nose has to be down first.'}`);      // level, the ground under the cross is miles behind him
  if (q.held && !rocket && drill(S).post) return marks(sim, q);
  if (drill(S).far_) { const r = range(S, T.at).nm; if (r > drill(S).far_ + .15) return no(sim, `Not yet: ${r.toFixed(1)} miles. From here they would fall short. Fire at ${drill(S).far_}.`); if (!guides(S)) return no(sim, 'Not yet: the laser is not on him, and they would fly like plain rockets and fall short. FIRE on the pod page first.'); }
  if (q.held && !rocket) { marksAt(S, under(S, q.at.x, q.at.y)); return no(sim, 'Nothing falls: the cross is broken, so he is too far away. A short press now only marks that place. Wait until the cross is whole.'); }
  const K = weapon(S), o = string(S); if (!LASERED.includes(S.stores.sel)) marksAt(S, under(S, q.at.x, q.at.y)); take(S, o.n);
  drop(S, { kind: nameOfKind(K), ...o, aim: T.at, ...(LASERED.includes(S.stores.sel) ? { aim: T.mark?.id || T.mark || T.at, code: drill(S).pod.laser, own: FLIES } : {}), ...(W.fuz === 'SAFE' ? { fuze: 'safe' } : {}), ...(typeof K === 'object' ? { own: { open: K.open, arm: K.arm } } : {}), ...(rocket && !LASERED.includes(S.stores.sel) ? { bore: TUBE } : {}) }); S.tac.let = T.now; return true;
};
/* With their fins they glide on to the laser after the motor is out: so many seconds a mile, and nm from the nearest to the farthest. The trainer's own figures; the engine's rockets are for near by */
const FLIES = { how: 'missile', tube: true, sec: 4, reach: [.5, 5.7], burn: 1.1 };
/* the trigger: a press is a burst, however short the click */
STICK.any.trigger = sim => {
  if (drill(sim.S).cruise || sim.S.jd) return no(sim, sim.S.jd ? 'Nothing leaves: the trigger is for the gun. The bombs go with the red button.' : 'Nothing leaves: in this drill nothing is fired.');
  if (drill(sim.S).sidearm) return fires(sim); if (sim.S.mav || sim.S.lmav) return no(sim, 'Nothing leaves: the trigger is for the gun, and this drill is about the Maverick. That goes with the red button.'); const S = sim.S, why = refuse(S, [[groundMode, 'The gun does not fire: this is not A/G. The A/G button first.'], [s => s.g.gun, 'The gun does not fire: GUN is not chosen on the STRS page. Bombs and rockets go with the red button.'],
    [armed, 'The gun does not fire: MASTER ARM is off.'], [s => s.tac.air, 'Too little air from the engine, so the gun does not turn. Throttle up.'], [s => s.fight.gun.fired < DRUM, 'The drum is empty. The trainer fills it again.']]);
  if (why) return no(sim, why); S.tac.burst = 1.5; return true;
};
STICK.any.cage = sim => sim.S.jd ? termed(sim) : sim.S.mav ? uncages(sim) : sim.S.lmav ? lets(sim) : cages(sim);
STICK.any.undes = sim => { const S = sim.S, did = gives(sim) ?? undesignates(sim); if (did !== null) { if (did) S.g.hold = false; return did; } if (!S.strike.mark) return no(sim, 'Nothing is designated, so there is nothing to take back.'); S.strike.mark = null; if (S.g.post) { S.g.post = null; S.g.hold = false; } return true; };
/* what runs out is there again */
function fill(sim, real) {
  const S = sim.S, F = S.fight.gun, k = S.stores.sel, mine = mineOf(S);
  if (F.fired >= DRUM - .5 && !F.on) { S.tac.dry += real; if (S.tac.dry > 2) { F.fired = 0; S.tac.dry = 0; sim.emit('The drum was empty: 300 rounds are five seconds. The trainer has filled it again. Short bursts.', 'warn'); } }
  for (const q of new Set([k, STORES[mine] ? mine : k])) if (q && !struck(S) && !busy(S.strike) && leftOf(S, q) < asks(S, q)) { refill(S, q); sim.emit(`Too few ${STORES[q].top[0]} were left. The trainer has hung up new ones.`, 'warn'); }
}

/* ---------------- a moment of it ---------------- */
export const leg = S => S.strike.run ? S.strike.run.leg : 'level';
export const diving = S => leg(S) === 'aim' || leg(S) === 'hold';
/* miles to the roll-in */
export const out = S => { const Q = drill(S), R = S.strike.run, d = S.tac.went ? Q.again : Q.plan.dist; return !R || R.leg === 'start' ? d : Math.max(0, d - R.t * S.air.tas / 3600); };
/* How fast the country goes by, 1 as it is; never nought, or nothing would ever get anywhere again. Switches wrong: slower the nearer the roll-in is. All of them right: quicker, down to the last mile. In the dive as the
   table has it, and slower still for as long as this is the moment to let go */
const LEAST = .003;
const eases = (T, to, dt) => { T.pace = Math.abs(to - T.pace) < .002 ? to : T.pace + (to - T.pace) * Math.min(1, 5 * dt); };
function pace(S, Q, dt, ready) {
  if (Q.jdam) return eases(S.strike, jdamPace(S, ready), dt); if (Q.mav) return eases(S.strike, mavPace(S, ready), dt); if (Q.lmav) return eases(S.strike, lmavPace(S, ready), dt); if (Q.sidearm) return eases(S.strike, saPace(S, ready), dt); if (Q.dmt) return eases(S.strike, dmtPace(S, Q, ready), dt); if (Q.auto || Q.post) return eases(S.strike, autoPace(S, Q, ready), dt); if (Q.far_) return eases(S.strike, rocketPace(S, Q, ready), dt);
  const L = leg(S), T = S.strike, d = out(S); let to = 1;
  if (L === 'level' || L === 'start') to = !ready ? clamp(d / 2.5, LEAST, 1) : d > 1 ? 1.8 : 1;
  else if (L === 'wait') to = ready ? 3 : 1;
  else if (L === 'aim' && !T.run.fired) to = soon(S) ? Q.slow * .4 : Q.slow;
  else if (L === 'aim' || L === 'hold') to = S.g.gun && !now(S) ? Q.slow * .7 : Q.slow;
  eases(T, to, dt);
}
/* in the circle: quickly round, and as good as still while he is ahead and something is to be set up, for in a turn the pod does not find him */
export const circling = (S, ready) => ready || Math.abs(range(S, S.strike.at).az) > 15 ? 3 : .002;
/* the rockets that follow the laser: slowly from where they may go to where it is too near */
function rocketPace(S, Q, ready) {
  const L = leg(S), r = range(S, S.strike.at).nm; if (struck(S)) return 1; if (L === 'level' || L === 'start') return !ready ? clamp((out(S) - .05) / 2.5, 1e-6, 1) : out(S) > 1 ? 2 : 1;
  if (L === 'wait') return circling(S, ready); if (away(S)) return S.tac.let !== null && S.strike.now - S.tac.let > 4 ? 1.6 : 1; return L === 'aim' ? r > Q.far_ + .5 && S.tac.steady > 6 ? 1.6 : r > Q.far_ ? .8 : r > 3 ? .3 : .6 : 1.5;
}
/* the moment to let go is here, or nearly */
function soon(S) {
  const q = sight(S); if (!q || !q.at) return false; if (q.how === 'ring') return S.g.max > 0 && q.slant < S.g.max * 1.12;
  const m = !q.held && miss(S); return !!m && Math.abs(m.long) < 500;
}
/* straight on and level, with nobody to shoot at */
function cruises(sim, dt, real) { const S = sim.S; eases(S.strike, cruise(S), dt); groundTick(S, dt, real); casFrame(sim, dt, real); podFrame(S, dt, real); fightTick(S, dt, real); tell(sim); }
export function frame(sim, dt, real, air) {
  if (drill(sim.S).cruise) return cruises(sim, dt, real); const S = sim.S, Q = drill(S), T = S.strike, ready = !owes(S, Q.sidearm ? 'loose' : (Q.mav || Q.lmav)?.cold) && !slewing(S) && (!S.jd || barsRead(S)); S.tac.air = air;      // it is let loose on the way in, and nobody waits for that
  if (dt > 0 && real !== 0) pace(S, Q, dt, ready);
  const more = Q.jdam ? jdamPlan(S) : Q.mav ? mavPlan(S) : Q.lmav ? lmavPlan(S) : Q.sidearm ? saPlan(S) : autoPlan(S); if (struck(S)) delete more.at;      // he burns: it is him the run looks at now, and not a place, or it would begin again
  run(S, dt, { ...Q.plan, what: Q.what, ready, dist: S.tac.went ? Q.again : Q.plan.dist, ...more, ...(!Q.reach && sight(S)?.how === 'ring' && !sight(S).held ? { aim: s => sight(s)?.at || { x: 0, y: -4 } } : {}) }, real);
  groundTick(S, dt, real); podFrame(S, dt, real); dmtFrame(sim, dt, real); saFrame(S, dt, real); mavFrame(sim, dt, real); lmavFrame(sim, dt, real); casFrame(sim, dt, real); jdamFrame(sim, dt, real);
  const w = real === 0 ? 0 : dt * T.pace;
  if (w > 0) {
    const L = leg(S); if (L === 'aim') S.tac.went = true; S.tac.steady = diving(S) ? S.tac.steady + dt : 0; S.tac.burst = Math.max(0, S.tac.burst - w);
    const hot = S.tac.burst > 0 && S.g.gun && groundMode(S) && armed(S) && air, q = hot && dotOf(S, 'gau12');
    if (q && !S.fight.gun.on && !now(S)) { if (!S.g.post && ![S.pod, S.dmt].some(P => P && P.how === 'des')) marksAt(S, under(S, q.at.x, q.at.y)); S.tac.let = T.now; }      // with a bomb chosen as well the place stays the bomb's
    strafe(S, dt, hot, { kind: 'gau12', rate: 60, at: q ? q.at : null, rounds: DRUM });
    if (L === 'aim' && Q.reach && !T.run.fired) { const m = miss(S); if (m && m.long > 2500) again(S, `The cross has gone past the ${Q.what}. You start the run again.`); }
    autoFrame(sim, w);
    if (L === 'aim' && Q.far_ && !T.run.fired && range(S, T.at).nm < 1.6) again(S, `Too close to the ${Q.what} now, and nothing has gone. You start the run again.`);
    /* one of several still stands: he is next */
    const o = find(S, T.at); if (o && o.gone > 2 && !busy(T)) { const n = S.fight.foes.find(f => f.gone === null); if (n) { T.at = n.id; sim.emit('One is left: round again for him.', 'warn'); } }
    tell(sim); fill(sim, real);
  }
  fightTick(S, dt, real); tell(sim);
}

/* ---------------- what the steps ask ---------------- */
/* the way to a page of the left display, and to a button on it */
const dark = S => S.sw.mpcdLBrt === 'brt' ? '' : 'mpcdLBrt';
const strs = S => dark(S) || (S.lpg === 'strs' ? '' : S.lpg === 'menu' ? 'glL2' : 'glB3');
/* one switch in two photos: both are asked, and the one that is nearer to where he looks is named first */
const twin = (a, b) => S => (diving(S) || S.tac.went ? [b, a] : [a, b]).find(k => S.sw[k] !== 'on') || '';
const panel = (k, id) => S => { const v = drill(S).set[k]; return !now(S) ? NEED.kind(S) : now(S)[k] === v ? '' : id; };
/* a figure on the UFC, from whatever stands there: the page, the option, the keys, ENT */
const ufc = S => S.sw.ufcBrt === 'brt' ? '' : 'ufcBrt';
const typed = (f, page, key, odu) => S => S.g[f] === drill(S).type[f] ? '' : ufc(S) || (S.ufc.page !== page ? key : S.ufc.field !== f ? odu : S.ufc.pad ? 'ufcEnt' : 'ufcPad');
const NEED = {
  hud: S => !S.power ? 'battSw' : S.sw.hudSym === 'brt' ? '' : 'hudSym', ag: S => !S.power ? 'battSw' : groundMode(S) ? '' : diving(S) ? 'fightAg' : 'agBtn', arm: twin('frontArm', 'masterArm'),
  kind: S => { const k = mineOf(S); return S.stores.sel === k ? '' : drill(S).sidearm ? 'sel1' : strs(S) || 'gl' + topOf(S, k); }, gun: S => S.g.gun ? '' : strs(S) || 'glT5',
  mode: panel('mode', 'acpMode'), fuz: panel('fuz', 'acpFuz'), qty: panel('qty', 'acpQty'), mult: panel('mult', 'acpMult'), intv: panel('intv', 'acpInt'),
  ra: S => S.ra ? '' : ufc(S) || (S.ufc.page === 'alt' ? 'ufcOnOff' : 'ufcAlt'), puc: typed('puc', 'alt', 'ufcAlt', 'odu2'), max: typed('max', 'wpn', 'ufcWpn', 'odu5'), min: typed('min', 'wpn', 'ufcWpn', 'odu3'),
  ...PODNEED, ...DMTNEED, ...SANEED, ...AUTONEED, ...MAVNEED, ...LMAVNEED, ...JDAMNEED,
  ralt: S => S.sw.altSel === 'rdr' ? '' : 'altSel', air: S => S.tac.air ? '' : 'throttle',
};
const FLICKS = { acpMode: 'mode', acpFuz: 'fuz', acpQty: 'qty', acpMult: 'mult', acpInt: 'intv' };
/* Once it has gone, only what steers it counts */
const STEERS = 'ag arm oper unmark sens free track laser lasr over point fire', wants = S => { const Q = drill(S); return away(S) && (Q.auto || Q.post || Q.far_ || Q.sidearm || Q.mav || Q.lmav || Q.jdam?.lase) ? Q.pod.laser ? Q.needs.includes(' big ') ? STEERS.replace(' over', ' big over') : STEERS : '' : Q.needs; };
/* The first switch that is still wrong for this drill, or as far as `upTo` of its list; '' when nothing is. Nothing is asked for any more once he burns, or what is on its way will do it */
export function owes(S, upTo) { if (good(S)) return ''; for (const k of wants(S).split(' ')) { if (k === upTo) return ''; const id = k && NEED[k](S); if (id) return id; if (['over', 'aover', 'jover'].includes(k) && slewing(S) || halts(S, k) || stays(S, k)) return ''; } return ''; }
/* the pod's cross is on its way to him: what comes after that is not asked for before it is there, and is not done either */
const later = (S, k) => slewing(S) && ['point', 't0', 'ehsd', 'fire', 'apoint', 'jpoint', 'jrange', 'jt0', 'jon'].includes(k) || behind(S, k) || beyond(S, k);
/* what comes next on the way to `k`, with everything before it. A step may name after it, in quotes, what of the stick can be asked for though no step has it: then the page has it among the levers */
export const keyFor = (S, k) => good(S) ? '' : owes(S, k) || (later(S, k) ? '' : NEED[k](S));
/* it is right, and so is everything before it */
export const has = (S, k) => good(S) || !later(S, k) && !halts(S, k) && !stays(S, k) && keyFor(S, k) === '';
/* which way the one goes that is named first: for `way` of a step */
export const wayOf = S => { const id = owes(S), k = FLICKS[id]; return k ? flickTo(S, id, drill(S).set[k]) : { expKnob: 'AUT', throttle: '90% \u00b7 CRUISE' }[id] || ''; };
/* STRS has been called up, or is not needed any more */
export const stores = S => S.lpg === 'strs' || !!S.mav && looks(S) || !!NEED.kind && S.stores.sel === mineOf(S) || S.g.gun;
/* the option is chosen on the ODU, the figure stands on the UFC, and it has been taken over */
export const picked = (S, f) => S.g[f] === drill(S).type[f] || S.ufc.field === f, keyed = (S, f) => S.g[f] === drill(S).type[f] || S.ufc.field === f && S.ufc.pad, taken = (S, f) => S.g[f] === drill(S).type[f];

export const struck = S => S.fight.foes.every(f => { const o = find(S, f.id); return o && o.gone !== null; });
const burning = S => Math.max(0, ...S.fight.foes.map(f => find(S, f.id).gone ?? 0));
/* how hard what is on its way will hit him, by the sums the engine does when it gets there: 1, and he burns */
function dealt(S, id) {
  const o = find(S, id); if (!o || o.gone !== null) return 1; let sum = o.hurt;
  for (const s of S.strike.falling) {
    const K = { ...KINDS[s.kind], ...(s.own || {}) }, e = s.end; if (s.over !== null || !e || s.fuze === 'safe' || e.t < s.arm || K.open && e.open === null) continue;
    const kill = K.open ? K.wide * 1.25 : K.kill, d = offFrom(o, e.p[0], e.p[1], e.v); if (d < kill) sum += K.pow / (o.hard ?? HARD[o.type] ?? 1) * (d <= 0 ? 2.5 : 1 - d / kill);
  }
  return sum;
}
/* it has left, and it will do */
export const good = S => drill(S).sidearm || drill(S).mav || drill(S).lmav && !drill(S).pod.laser ? away(S) : drill(S).jdam ? drill(S).jdam.lase ? struck(S) : sentAll(S) : S.fight.foes.every(f => dealt(S, f.id) >= 1);
/* feet from him to where the cross is, along your way and to the right */
export function miss(S) {
  const W = weapon(S), p = W && impact(S, W, KINDS[nameOfKind(W)].how === 'rocket' ? { bore: TUBE } : {}), o = find(S, S.strike.at); if (!p || !o) return null;
  const h = Math.atan2(velocity(S)[1], velocity(S)[0]), a = p.n - o.n, b = p.e - o.e; return { long: a * Math.cos(h) + b * Math.sin(h), right: b * Math.cos(h) - a * Math.sin(h) };
}
/* where the ground he stands on is on the glass; degrees from the fall line to him, and from the cross or the dot to him */
const him = S => { const p = placeOf(S, S.strike.at); return onGlass(S, [p.n, p.e, groundAt(S, p.n, p.e)]); };
export function offLine(S) { const q = sight(S), g = him(S); if (!q || !q.line || !g) return 99; const [a, b] = q.line, u = b.x - a.x, v = b.y - a.y, l = Math.hypot(u, v) || 1; return Math.abs((g.x - a.x) * v - (g.y - a.y) * u) / l; }
export function offCross(S) { const q = sight(S), g = him(S); return q && q.at && !q.held && g ? Math.hypot(g.x - q.at.x, g.y - q.at.y) : 99; }
/* it only counts once the roll-in is over and there has been time to read what is asked */
const steady = (S, s) => diving(S) && S.tac.steady > s;
export const lined = S => steady(S, 2.5) && Math.abs(S.air.bank) < 15 && offLine(S) < .5;
export const dotOn = S => steady(S, 2.5) && offCross(S) < .35;
export const crossWhole = S => { const q = sight(S); return diving(S) && !!q && q.how === 'bomb' && !!q.at && !q.held; };
/* long enough for the broken cross to be seen before the step that waits for the whole one */
export const settled = (S, s = 4) => steady(S, s);
export const slant = S => { const q = sight(S); return q && q.slant || 99999; };
/* the ring has begun to open; and its end is at the fork of the greatest range */
export const opens = S => { const q = ring(S); return diving(S) && !!q && !!q.forks && q.end < 359; };
export const inRange = S => diving(S) && S.g.max > 0 && slant(S) <= S.g.max;

/* seconds one that falls has left: one that is steered, by what is left of its height */
const left_ = (S, f) => f.end ? f.end.t - f.t : f.T ? f.T - f.t : fallTime(Math.max(0, f.p[2] - S.strike.floor), f.v[2]);
export const down = S => { const L = S.strike.falling.filter(f => f.over === null), t = L.length ? Math.max(...L.map(f => left_(S, f))) : 0; return t > .5 ? `On its way: ${Math.ceil(t)} s.` : L.length || !S.strike.rounds.length ? 'It is there.' : 'The rounds are on their way.'; };
/* where he is with the run, while that is not yours to change; '' in the dive */
export function coming(S) {
  if (struck(S) || owes(S)) return ''; if (slewing(S)) return GOES; const L = leg(S), T = S.strike, into = drill(S).plan.dive && S.dmt?.how !== 'des' ? 'roll-in' : 'start of the run';
  if (L === 'level' || L === 'start') return `You are flown in: ${out(S).toFixed(1)} nm to the ${into}.`; if (L === 'wait') return `You circle in front of the ${into}.`; if (L === 'roll') return 'Rolling in.';
  if (awaits(S)) return awaits(S); if (L === 'hold' && T.run.fired && busy(T)) return down(S); if (L === 'up' || L === 'away' || L === 'back') return busy(T) ? down(S) : 'Pulled up. You come round for another run.'; return '';
}
/* the release: what is still to come before the button, or nothing */
export function waits(S) {
  if (drill(S).sidearm) return away(S) ? down(S) : owes(S) ? '' : coming(S) || waitsSa(S);
  if (S.jd) return sentAll(S) ? down(S) : owes(S) ? '' : S.jd.sent.length && diving(S) ? waitsNext(S) : coming(S) || waitsJdam(S);
  if (S.mav) return away(S) ? down(S) : owes(S) ? '' : waitsMav(S) || coming(S);
  if (S.lmav) return away(S) ? down(S) : owes(S) ? '' : coming(S) || waitsLmav(S);
  if (drill(S).auto || drill(S).post) return waitsAuto(S); if (good(S) || owes(S)) return ''; const c = coming(S), Q = drill(S), T = S.strike; if (c) return c; if (T.run.fired && busy(T)) return down(S);
  if (Q.far_) { const r = range(S, T.at).nm; return offCross(S) > .6 ? 'Bring the dot on to him first.' : r > Q.far_ ? `Wait: ${r.toFixed(1)} TGT. Fire from ${Q.far_}.` : ''; }
  if (!Q.reach) { const r = slant(S); return offCross(S) > .45 ? 'Bring the dot on to him first.' : r > S.g.max ? `Wait: ${comma(Math.round(r / 100) * 100)} ft. Fire from ${comma(S.g.max)}.` : ''; }
  if (!crossWhole(S)) return 'Wait: the cross is still broken.'; const m = miss(S); if (!m) return '';
  return Math.abs(m.right) > 250 ? 'Bring the line on to him first.' : m.long < -Q.reach ? 'Wait: the cross comes up to him by itself.' : m.long > Q.reach ? 'Too late for this run: the cross has gone past him.' : '';
}
/* the button that lets it go, for a step after the release that finds nothing on its way: skipped, or missed */
export const shoot = S => good(S) ? '' : owes(S) || (waits(S) || S.g.hold ? '' : S.fight.trigger);
export const climbs = S => leg(S) === 'up' ? S.air.pitch > 12 || S.air.pitch > 4 && S.strike.run.t > 4 : struck(S) && !diving(S) || ['away', 'back'].includes(leg(S)) && S.air.pitch > 12;
/* he burns, and the last of what was let go is down too: only then does the page say what came of it */
export const burns = (S, s = 3) => struck(S) && burning(S) > s && !busy(S.strike);
export const after = S => good(S) ? struck(S) ? '' : down(S) : waits(S);

/* ---------------- what the HUD has to draw ---------------- see instruments/aghud.js */
const r2 = v => Math.round(v * 100) / 100, spot = p => ({ x: r2(p.x), y: r2(p.y) });
const FALLEN = 3;                                                            // seconds the four strokes stay: the guide does not say
const three = v => String(Math.round((v % 360 + 360) % 360) % 360).padStart(3, '0');
/* the waypoint and the bullseye, from where you are now */
export function places(S) {
  const Q = drill(S), m = S.strike.me, at = ([b, nm], back) => ({ n: Math.cos((b + back) * RAD) * nm * FT, e: Math.sin((b + back) * RAD) * nm * FT }), tp = S.cas && S.g.wp && pointOf(S, +S.g.wp.slice(1)), t0 = S.g.wp === 'T0', w = t0 && S.g.t0 ? S.g.t0 : tp || at(Q.wp.at, 0), o = at(Q.bull, 180), n = m.n - o.n, e = m.e - o.e;
  return { wp: w, no: Q.wp.no, name: t0 ? 'T 0' : tp ? 'T ' + S.g.wp.slice(1) : 'W ' + Q.wp.no, nmTo: p => range(S, p).nm, nm: range(S, w).nm, bull: three(Math.atan2(e, n) / RAD) + '/' + (Math.hypot(n, e) / FT).toFixed(1) };
}
export function hudMarks(S) {
  const a = S.air, q = sight(S), W = places(S), T = S.strike, h = heightOver(S), rdr = S.sw.altSel === 'rdr', low = Math.round(Math.max(0, h) / 10) * 10, P = now(S), d = {
    pitch: r2(a.pitch), bank: r2(a.bank), vv: r2(pathOf(S)), tas: Math.round(a.tas), fpm: spot(q.fpm), word: word(S), h: rdr ? 0 : Math.round(a.alt / 10) * 10, low: S.ra || !rdr ? low : null, by: S.ra && h < 5000 ? 'R' : 'D', bull: W.bull };
  if (rdr && low === null) d.h = Math.round(a.alt / 10) * 10;
  d.left = kin(S) === 'jdam' ? `${leftOf(S)} ${STORES[S.stores.sel].top[0]}` : kin(S) === 'rocket' ? leftOf(S) + ' RKT' : S.g.gun && !P ? Math.max(0, DRUM - Math.round(S.fight.gun.fired)) + ' GUN' : '';
  const fired = T.run && T.run.fired;                                          // once it has gone the line and the cross go too, and come back with the next run (237, 260)
  if (q.how === 'bomb' && q.at && !fired) { d.cross = { ...spot(q.at), dash: q.held ? 1 : 0 }; if (q.held && q.under < 60) { const k = clamp(q.under / Math.max(.1, q.fpm.y - q.at.y), 0, 1); d.bar = spot({ x: q.at.x + (q.fpm.x - q.at.x) * k, y: q.at.y + (q.fpm.y - q.at.y) * k }); } }
  const R = ring(S); if (R) d.ring = { ...spot(R), end: Math.round(R.end), forks: R.forks }; if (S.g.gun && P) d.plus = 1;
  if (q.how === 'auto' && !fired) { const A = autoMarks(S, q); if (A.line) d.line = A.line.map(spot); if (A.bar) d.cue = spot(A.bar); if (A.sec !== undefined) d.sec = A.sec; }
  if (podOn(S) && (S.g.sensor === 'tpod' && ['snow', 'des', 'map'].includes(S.pod.how) || S.pod.how === 'ins')) { const p = podLook(S, S.pod).to, g = p && onGlass(S, p); if (g && Math.abs(g.x) < 8 && g.y < 3) d.pod = spot(g); }
  if (letterL(S)) d.L = 1; { const c = circle(S); if (c) d.sa = { ...spot(c), dash: c.dash, lock: c.lock }; }
  if (S.tac.let !== null && (kin(S) === 'bomb' || S.jd && sentAll(S)) && T.now - S.tac.let < FALLEN) d.fell = 1;
  const t = pullUp(S); if (t !== null) d.tray = r2(t); if (arrow(S)) d.arrow = 1;
  if (T.mark) { const g = onGlass(S, T.mark), out_ = g && (Math.abs(g.x) > 7.4 || g.y < -14.8 || g.y > 2.6) ? 1 : 0; if (g && !(out_ && (fired || d.pod))) d.t0 = { ...spot(g), out: out_ }; if (out_ && fired) delete d.pod; d.tgt = range(S, T.mark).nm.toFixed(1) + ' TGT'; }
  else { d.tgt = `${W.nm.toFixed(1)} WYPT ${W.name}`; const g = onGlass(S, W.wp); if (g && Math.abs(g.x) < 9) d.wp = spot(g); }
  /* the TV: a dot in the marker as long as it looks there, and an oblong on what it has designated. The diamond is not there with it, but the circle of the waypoint, or of T0, is (247, 248) */
  if (S.dmt && tvOn(S) && !T.mark) d.tv = { ...d.fpm, dot: 1 }; if (seized(S)) { const g = onGlass(S, T.mark), w = onGlass(S, W.wp); delete d.t0; if (g && !fired) d.tv = { ...spot(g), big: S.dmt.hand ? 1 : 0 }; if (w && Math.abs(w.x) < 7.6 && w.y < 3 && w.y > -14.5 && !fired) d.wp = spot(w); }
  /* the Maverick: its own range once it has locked on, and the circle of the waypoint stays beside it (298, 308) */
  const M = mavMarks(S) || lmavMarks(S); if (M) { d.mav = M; if (M.nm) d.tgt = M.nm + ' TGT'; const g = onGlass(S, W.wp); if (g && Math.abs(g.x) < 9) d.wp = spot(g); }
  const J = jdamMarks(S); if (J) { d.jd = J; if (J.rng) d.jd.rng = 1; if (T.mark && sentAll(S) && S.cas) d.tgt = `${range(S, T.mark).nm.toFixed(1)} WYPT ${W.name}`; if (!S.cas && T.mark && S.g.wp === 'T0') { const g = onGlass(S, W.wp); if (g && Math.abs(g.x) < 7.6 && g.y > -14.5) d.wp = spot(g); } if (S.cas && d.t0) { if (d.t0.out || sentAll(S)) delete d.t0; else d.t0.out = 1; } }
  const b = range(S, M ? W.wp : T.mark || W.wp).az;      // with a Maverick the stroke stays on the waypoint that is selected, whatever the pod or the missile has (307, 323)
  d.tick = { x: r2(clamp(b * .2, -3, 3)), ...(Math.abs(b) > 14 ? { s: three(a.hdg + b) } : {}) };
  return d;
}
export function hudReads(S, d) {
  return [d.jd ? jdamReads(d.jd) : '', d.mav ? mavReads(d.mav) : d.word || (S.g.post ? 'the computer has the bombs' : 'nothing chosen'), d.left, `${d.tas} kt true`, d.h ? `${d.h} ft` : '', d.low !== null ? `${d.by} ${d.low} ft over the ground` : '', d.cross ? d.cross.dash ? 'broken cross, thick bar over it' : 'whole cross' : '',
    d.ring ? d.ring.forks ? d.ring.end > 359 ? 'the ring is full' : d.ring.end > d.ring.forks[1] ? 'the ring runs back' : d.ring.end > d.ring.forks[0] ? 'the ring ends between its forks' : 'the ring ends past its near fork' : 'a full ring, no range set' : '', d.fell ? 'four strokes: they have gone' : '', d.tgt, d.line ? 'one whole line through him' : '', d.cue ? 'the bar is on it' : '', d.sec !== undefined ? `${d.sec} SEC` : '', d.pod ? 'eight-sided ring where the pod looks' : '', d.L ? 'L' : '', d.tv ? d.tv.dot ? 'a dot in the marker: the TV looks there' : d.tv.big ? 'a large oblong where the TV is being moved' : 'an oblong on the place the TV has' : '', d.sa ? d.sa.dash ? 'broken circle, caged' : d.sa.lock ? 'whole circle, on him' : 'whole circle, looking' : '', d.arrow ? 'big arrow: pull up' : ''].filter(Boolean).join(', ');
}
/* for tests/fight.mjs: the dot the gun fires at */
export function dots(S) { const q = groundMode(S) && S.g.gun && !now(S) ? sight(S) : null; return q && q.at && !q.held ? { dots: { ...q.at, far: q.slant / FT } } : {}; }
