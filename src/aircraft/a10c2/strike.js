/* ============================================================
   A-10C II WARTHOG · THE DRILLS AT THE GROUND
   Who stands down there, how you are flown to him, where the four gunsights have their marks and where the rounds go, and what the steps of the sheet ask
   and say. The table of the drills is RUNS in plans.js; those with bombs and rockets are flown by bombs.js, and only the needs and `burnt` in here are for them too; the buttons are in desk.js, the menus of the IFFCC in iffcc.js. S.strike is kit/ground.js.
   From Chuck's A-10C guide: the gun 274-287.

   TWO WAYS TO FLY. gunRun(), for a drill with `wheel`: you circle him with your right wing towards him, roll in, dive, pull off, and round again. And run() of kit/ground.js for one with `plan`.
   In both the nose is yours in the attack (S.fight.chase), and with your hands off the sight is brought on to him. The steps do not see which of the two it is: they read S.tac.leg.
     S.tac.leg   wheel: round him, or on the way there; in: rolling in; dive: the attack; up: pulling off
     S.tac.ready seconds since the last switch was right; spot: the place PAC holds the dots on; line: the heading of the last dive; told: S.fight.now of the last word about it
     S.tac.again the run was for nothing: null while rounds are still on their way and nobody knows; why: what ended it, and had: how many burned before it
     S.tac.high  seconds the nose has been far over him, in a drill of run(); runs: one run is behind you
   ============================================================ */
import { flyTick } from '../../core/flight.js';
import { LET_GO, off180 } from '../kit/fight.js';
import { again, eye, find, foesFrom, groundAt, groundTick, onGlass, placeOf, range, run, sizeOf, strafe, strikeState, tell, under } from '../kit/ground.js';
import { beams } from './apkws.js';
import { dropFlies, dropping, dropTick } from './bombs.js';
import { ccrpFlies, ccrpStart } from './ccrp.js';
import { asker, fly, need } from './combat.js';
import { storesStart } from './dsms.js';
import { menuWay } from './iffcc.js';
import { jtacStart, jtacTick } from './jtac.js';
import { current, pointsStart } from './points.js';
import { podFrame, podStart } from './pod.js';
import { alpha, dropAt, fallAt, lowerAt, RATE, ROUNDS, RUNS, TITLE, units } from './plans.js';
import { pac, radAlt } from './systems.js';

const RAD = Math.PI / 180, FT = 6076.12, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hypot = Math.hypot;
export const drill = S => S.strike && RUNS[S.air.scene] || null;

/* ---------------- the sights ----------------
   Where the rounds of the upper dot meet the ground, degrees of the gun cross, and how far that is, nm. They hang straight down from the nose, whatever the bank. 9.9 is as far as the figure goes. `none`: the line through the
   dots meets no ground, with the nose well up, or he stands higher than you. Then the HUD has no sight to draw, and says CCIP INVALID: page 277 */
export function pipper(S) {
  const b = S.air.bank * RAD, h = radAlt(S), low = ft => fallAt(Math.min(ft, 22500)), up = ft => ft * Math.sin(Math.max(.02, (low(ft) - S.air.pitch) * RAD)); let a = 0, c = 9.9 * FT;
  if (up(c) >= h) for (let i = 0; i < 24; i++) { const m = (a + c) / 2; if (up(m) < h) a = m; else c = m; }
  const x = low(c) * Math.sin(b), y = -low(c) * Math.cos(b), g = S.strike ? under(S, x, y) : low(c) > S.air.pitch;
  return { x, y, far: S.strike && g ? Math.min(9.9, g.slant / FT) : c / FT, none: !g || higher(S) };
}
export const slant = S => { const p = pipper(S); return p.none ? Infinity : p.far; };
const higher = S => { const Q = drill(S); if (!Q || !Q.above) return false; const r = range(S, wayPoint(S)); return r.el > .3 && Math.abs(r.az) < 40; };
export const computes = S => S.reticle === 'ccip' || S.reticle === 'cross';
/* so many degrees under the gun cross, as the jet leans */
const hangs = (S, deg) => { const b = S.air.bank * RAD; return { x: deg * Math.sin(b), y: -deg * Math.cos(b) }; };
const down = (S, p, deg) => { const d = hangs(S, deg); return { ...p, x: p.x + d.x, y: p.y + d.y }; };
/* what is in the drum goes to its own dot: high explosive to the lower one */
const loaded = (S, p) => { const Q = drill(S); return Q && Q.load === 'HEI' ? down(S, p, lowerAt(p.far * FT)) : p; };
/* the mark that has to be on him: a dot of the computed sights, or, with the two that do not compute, the one for 4,000 ft */
export function dots(S) {
  if (computes(S)) return loaded(S, pipper(S));
  const p = hangs(S, dropAt(4000)), g = under(S, p.x, p.y); return { ...p, far: g ? Math.min(9.9, g.slant / FT) : 9.9, none: !g };
}
/* and where the rounds really go. On a slope that is not what the computer would say: how far they fall and how far it is have to fit each other */
function falls(S) {
  if (!drill(S)?.above) return loaded(S, pipper(S));
  const miss = r => { const p = hangs(S, dropAt(r)), g = under(S, p.x, p.y); return g ? g.slant - r : 1e6; }; let a = 500, b = null;
  for (let r = 1000; r < 16000; r += 500) if (miss(r) <= 0) { b = r; break; } else a = r;
  if (b === null) return hangs(S, dropAt(16000));
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (miss(m) > 0) a = m; else b = m; } return hangs(S, dropAt(b));
}
/* The small triangle at the right of the ring, for the least height of the 30 MM menu: 1 at the top, five seconds or more over it, 0 level with the middle of the ring, there, and -1 five seconds below: page 278. null: no height is set */
export const lowCue = S => { const min = S.iff.min; if (!min) return null; const h = radAlt(S) - min, v = -S.air.vs / 60; return clamp(v > 5 || h < 0 ? h / Math.max(5, v) / 5 : 1, -1, 1); };

/* ---------------- what has to be right ---------------- */
/* those that are meant and burn: a runway or an apron with a hole in it is none of them */
const gone = S => S.strike.things.filter(o => o.gone !== null && drill(S).foes.includes(o.id));
export const burnt = S => S.strike ? gone(S).length : 0;
/* for the target so-and-so: the switches of the drill, and then the gunsight that is meant for it */
const wants = (S, n) => { const Q = drill(S); return !Q ? 'hud' : Q.needs + (Q.sights ? ' r' + Q.sights[Math.min(n, Q.sights.length) - 1] : ''); };
const next = S => Math.min(burnt(S) + 1, drill(S)?.sights?.length || 1);
export const runAsks = S => asker(S, wants(S, next(S))), runNeeds = S => runAsks(S)[0];
const mark = (S, id = S.strike.at) => { const o = find(S, id); return o && [o.n, o.e, placeOf(S, o).u - 4]; };
/* how far the dots are from him, degrees of the glass */
const dotsOff = (S, id = S.strike.at) => { const m = mark(S, id), g = m && onGlass(S, m), p = dots(S); return g ? { x: g.x - p.x, y: g.y - p.y, d: hypot(g.x - p.x, g.y - p.y), r: g.r } : null; };
/* miles, as the student reads them: under the computed sight, or beside the steerpoint, for with the other two there is no figure at the sight */
const miles = S => computes(S) ? slant(S) : range(S, wayPoint(S)).nm;
/* n: which target the step is about. With the first still whole nothing of the second run counts */
const second = (S, n) => burnt(S) >= n - 1;
const diving = (S, n) => S.tac.leg === 'dive' && second(S, n) && !runNeeds(S);
export const onTarget = (S, n = 1) => { const o = diving(S, n) && dotsOff(S); return !!o && o.d < .4; };
/* PAC holds the dots, in the dive */
export const steady = (S, n = 1) => diving(S, n) && pac(S) > 0;
export const inRange = (S, n = 1) => diving(S, n) && miles(S) <= drill(S).fire - .05;
/* the sight says that it has nothing to compute: in the place where the name of the mode stands for the first seconds */
export const invalid = S => S.mode === 'guns' && S.t - S.modeAt >= TITLE && computes(S) && pipper(S).none;

/* what a step of the run has to wait for, in words, once every switch is right. n: which target it is about; close: it wants him within range */
export function comes(S, n, close) {
  const T = S.tac, Q = drill(S); if (burnt(S) >= n || runNeeds(S)) return '';
  if (T.leg === 'wheel') return burnt(S) ? Q.says.back : Q.says.wheel;
  if (T.leg === 'in') return Q.says.in;
  if (T.leg === 'up') return T.again ? Q.says.again : Q.says.up;
  const far = miles(S); return !(close || burnt(S) < n - 1) || far <= Q.fire ? '' : far < 99 ? `Still ${far.toFixed(1)} nm: let him come nearer.` : 'No ground under the sight: bring the nose down.';
}
/* for the steps after the shot: whoever skipped it is led back to it. From far out too, or the page takes it for something that comes by itself: comes() says when */
export const shoot = (S, n) => burnt(S) >= n ? '' : need(S, wants(S, n)) || 'trigger';
/* what may want more than one press, or not always the same one: which. `list`: the targets for which the step may ask for the trigger */
export function way(S, ...list) {
  if (list.some(n => shoot(S, n) === 'trigger')) return 'SECOND DETENT';
  const id = runNeeds(S), says = { dms: 'RIGHT', masterMode: 'SHORT PRESS', coolieHat: 'UP' }, menu = menuWay(S);
  return menu || id && (says[id] || says[S.mode === 'guns' ? 'dms' : 'masterMode']);                // the step may ask for the sight while something else is wrong as well
}
export const away = (S, n) => burnt(S) >= n && !['dive', 'up'].includes(S.tac.leg) && gone(S).filter(o => o.gone > 5).length >= n;
export const wayPoint = S => { const Q = drill(S); if (S.pts) return current(S).at; return Q.at || [Q.wheel.mid.n, Q.wheel.mid.e, S.strike.floor]; };

/* ---------------- how the nose goes ---------------- */
/* the nose, so many degrees of the glass to the right and up */
function nose(S, x, y) {
  const a = S.air, b = a.bank * RAD; a.hdg += (x * Math.cos(b) + y * Math.sin(b)) / Math.max(.4, Math.cos(a.pitch * RAD));
  a.pitch = clamp(a.pitch + y * Math.cos(b) - x * Math.sin(b), -45, 12);
}
/* the numbers of core/flight.js follow this nose and this bank; the way you go lies under the nose by the angle that goes with the speed */
function rides(S, bank, ias) {
  const a = S.air, g = 1 / Math.max(.3, Math.cos(a.bank * RAD)), deg = alpha(a.ias, g), path = a.pitch - deg / g, vs = a.tas * 101.27 * Math.sin(path * RAD);
  a.to = { ias, bank, pitch: a.pitch, aoa: units(deg), vs: Math.max(1, Math.abs(vs)), alt: a.alt + vs / 30 };
}
/* the nose up or down to a path, no faster than `most` degrees a second */
function climbs(S, path, dt, most = 6) { const a = S.air, c = Math.max(.3, Math.cos(a.bank * RAD)), d = path + alpha(a.ias, 1 / c) * c - a.pitch; a.pitch += clamp(d * Math.min(1, 1.6 * dt), -most * dt, most * dt); }
const bearing = (S, p) => Math.atan2(p.e - S.strike.me.e, p.n - S.strike.me.n) / RAD;
const roundTo = S => { const r = off180(bearing(S, find(S, S.strike.at) || drill(S).wheel.mid) - S.air.hdg); return r < -60 ? r + 360 : r; };      // degrees to turn, to the right if it is far
const HAND = 3.4;                                                           // degrees a second at full stick: a tank is a third of a degree long when you fire
const OFF = 58;                                                             // the bank he pulls off with

/* How fast the world goes: slower while he aims, but never so slow that it hangs; faster on the long ways, where there is nothing to do; and at its own pace while the gun fires. ready: every switch is right */
function pace(S, Q, leg, ready) {
  const K = S.strike, T = S.tac, r = range(S, wayPoint(S)).nm, left = burnt(S) < Q.sights.length;
  if (S.fight.gun.on || T.burst > 0 || K.rounds.length) return 1;
  const aims = leg === 'dive' || leg === 'aim' || leg === 'hold', o = aims && dotsOff(S);
  if (aims) return !o || o.d > 4 ? 1 : !ready ? .5 : r < Q.fire + .25 ? .4 : Q.wheel || pac(S) ? 1 : .6;      // with the nose far off him, or already held by PAC, there is nothing that wants time
  if (Q.wheel) return ready && left && burnt(S) && leg !== 'up' ? 2.2 : 1;
  if (leg === 'back') return 4;
  if (leg === 'wait') return ready ? 3 : 1;
  if (leg === 'level') return ready || !Q.above ? 1.5 : clamp((r - Q.plan.from) / 1.2, .25, 1);
  return leg === 'away' && left ? 2 : 1;
}

/* ---------------- round, in, down, up ----------------
   You circle them at 5,000 ft with your right wing towards them for as long as the switches take; then in, down on to the first with the ring, up and away, round, and down on to the second with the cross.
   Hands off, and the dots are brought on to him. A run that comes to nothing begins again at the top of the dive. */
/* back at the top of the dive, on the line he came in on. With a switch wrong there is no hurry: back to the circle */
function top(S) {
  const T = S.tac, a = S.air, K = S.strike, W = drill(S).wheel, dive = !runNeeds(S), o = dive && find(S, K.at) || W.mid, r = dive ? W.top : W.far, h = T.line * RAD;
  K.me.n = o.n - r * Math.cos(h); K.me.e = o.e - r * Math.sin(h);
  Object.assign(a, { ias: a.home.ias, g: 1, hdg: (T.line - (dive ? 14 : 90) + 360) % 360 }, dive ? { alt: 4500, bank: 20, pitch: -6, vs: -3600 } : { alt: a.home.alt, bank: 22, pitch: 1, vs: 0 });
  Object.assign(T, { leg: dive ? 'in' : 'wheel', ready: 0, spot: null, out: false });
}
/* r: the hand on the stick is no faster when the clock is */
function dives(sim, dt, r) {
  const S = sim.S, a = S.air, T = S.tac, F = S.fight, stick = F.stick, o = dotsOff(S), held = pac(S) > 0;
  if (stick.idle < LET_GO) {
    S.strike.at = nearest(S);
    if (stick.x || stick.y) { const k = HAND * (held ? .5 : 1) * r; nose(S, stick.x * Math.abs(stick.x) * k, stick.y * Math.abs(stick.y) * k); T.spot = null; }
    else if (held) {                                                          // PAC: the dots stay on the place they are on
      T.spot = T.spot || spotOf(S); const g = T.spot && onGlass(S, [T.spot.n, T.spot.e, T.spot.u]), p = dots(S);
      if (g) nose(S, g.x - p.x, g.y - p.y);
    }
  } else if (o) {
    /* flown for you: without PAC the nose is never quite still, though it settles as he grows */
    T.spot = null; const w = held ? 0 : clamp((o.r / FT - .5) * .12, .02, .2), x = o.x + w * Math.sin(S.t * 1.1), y = o.y + w * Math.sin(S.t * .73 + 1), d = hypot(x, y), k = Math.min(d * Math.min(1, (held ? 12 : 6) * dt), (held ? 1.6 : 3) * dt) / Math.max(1e-6, d);
    nose(S, x * k, y * k);
  }
  rides(S, clamp(stick.idle < LET_GO ? stick.x * 24 : o ? o.x * 9 : 0, -24, 24), 320);
}
/* by hand: the one you are nearer to is the one you mean */
const nearest = S => S.strike.things.filter(o => o.gone === null).map(o => [(dotsOff(S, o.id) || { d: 999 }).d, o.id]).sort((a, b) => a[0] - b[0]).map(q => q[1])[0] || S.strike.at;
const spotOf = S => { const p = dots(S); return under(S, p.x, p.y); };
/* where he stands is one thing; from the circle nobody can see which way he looks: with his back to you, as the card on page 280 wants it */
function turnsHisBack(S) { for (const o of S.strike.things) if (o.gone === null && Math.abs(off180(bearing(S, o) - S.air.hdg)) > 50) o.hdg = S.air.hdg + roundTo(S) * .8; }
/* what ends a run that has come to nothing, as it is */
const ENDS = { low: 'Too low: pull up.', near: 'Too close now: pull up.', past: 'You have flown past them.' };
const turns = (S, dt) => { const a = S.air; a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(180, a.tas) * dt; };
const bearingDown = S => { const m = mark(S), e = eye(S); return m ? Math.atan2(m[2] - e[2], hypot(m[0] - e[0], m[1] - e[1])) / RAD + 2.5 : 0; };
function gunRun(sim, dt, r) {
  const S = sim.S, T = S.tac, a = S.air, K = S.strike, W = drill(S).wheel, left = K.things.find(o => o.gone === null) || null, ready = !runNeeds(S), rel = roundTo(S), h = a.alt - K.floor;
  if (T.leg !== 'up' && T.leg !== 'dive' && left) K.at = left.id;
  T.ready = ready ? T.ready + dt : 0;
  if (T.leg === 'wheel') {
    const far = hypot(W.mid.n - K.me.n, W.mid.e - K.me.e), want = 90 + clamp((1 - far / W.far) * 160, -60, 90), me = ((bearing(S, W.mid) - a.hdg) % 360 + 360) % 360;
    const base = Math.atan((a.tas * 1.688) ** 2 / (32.2 * W.far)) / RAD * clamp(far / W.far * 2 - 1, 0, 1), up = clamp((a.home.alt - a.alt) * 5, -6000, 7500);
    climbs(S, Math.asin(clamp(up / 101.27 / a.tas, -.9, .9)) / RAD, dt); rides(S, clamp(base + off180(me - want) * 2, -58, 58), a.home.ias); turns(S, dt);
    /* from the circle, or on the way out from the last pass, as soon as there is room for another dive */
    if (left && ready && T.ready > 6 && (T.out ? far > 13500 : far > W.far * .85 && Math.abs(off180(me - want)) < 25)) { T.leg = 'in'; T.out = false; turnsHisBack(S); }
  } else if (T.leg === 'in') {
    const p = bearingDown(S);
    climbs(S, Math.abs(rel) > 60 ? 0 : p * (1 - Math.abs(rel) / 60), dt, 7); rides(S, clamp(rel * 3, -60, 60), 310); turns(S, dt * 1.5);      // half as fast again, as core/flight.js turns
    if (Math.abs(rel) < 7) { T.leg = 'dive'; T.had = burnt(S); T.line = (bearing(S, find(S, K.at)) + 360) % 360; }
  } else if (T.leg === 'dive') {
    dives(sim, dt, r);
    const o = dotsOff(S), hit = burnt(S) > T.had, why = hit ? '' : h < 520 || a.alt + a.vs / 60 * 3.2 < 200 ? 'low' : !o ? 'past' : o.r < W.near ? 'near' : '';
    T.t = 0;
    if (hit || why) {
      T.leg = 'up'; T.again = hit ? false : null; T.why = why; T.said = K.last ? K.last.n : 0;
      /* A burst the pull-off cuts short: only what was fired before it says where he aimed. If that lay near him and there was just no time left for more of it, he fired too late */
      if (K.salvo && !hit) { K.salvo.shut = true; if (S.fight.gun.on && K.now - K.salvo.t0 < 1.1) K.salvo.but = { words: 'You fired too late: the nose had to come up in the middle of it.', near: 60 }; }
      if (S.sw.trigger === 'first') sim.set('trigger', 'out');               // in the dive it stays half way after a burst, so that the next squeeze fires again: systems.js
    }
  } else {
    T.t += dt; climbs(S, 16, dt, 10); a.g += (4 - a.g) * Math.min(1, 6 * dt) * (a.pitch < 8 ? 1 : 0);
    rides(S, OFF, 300); turns(S, dt * 1.8);
    /* with rounds on their way nobody knows yet: he may burn after all. When the gun has said itself why it was nothing, that will do */
    if (T.again === null && (!K.salvo && !K.rounds.length || T.t > 6)) {
      T.again = burnt(S) <= T.had;
      if (T.again && (K.last ? K.last.n : 0) === T.said && S.fight.now - T.told > 15) { T.told = S.fight.now; sim.emit(ENDS[T.why] + ' You start again from the top of the dive.', 'warn'); }
    }
    if (T.again ? T.t > 4 && !K.rounds.length || T.t > 8 : T.again === false && T.t > 7) { if (T.again) top(S); else { T.leg = 'wheel'; T.out = true; T.ready = Math.min(T.ready, 1); } }
  }
  S.fight.chase = T.leg === 'dive' && !!left;
}

/* ---------------- flown by run() ---------------- */
const LEGS = { start: 'wheel', level: 'wheel', wait: 'wheel', roll: 'in', aim: 'dive', hold: 'dive', up: 'up', back: 'wheel', away: 'wheel' };
/* the mark the nose is flown by. run() holds it half way up him, and it is that much behind a dot that climbs as he comes nearer: so it gets the dot as it will be in a fifth of a second, and his foot */
function aims(S) {
  const p = dots(S), r = p.far * FT, f = ft => fallAt(ft) + (drill(S).load === 'HEI' ? lowerAt(ft) : 0), o = find(S, S.strike.at);
  return down(S, p, (computes(S) ? f(Math.max(500, r - .2 * S.air.tas * 1.688)) - f(r) : 0) - sizeOf(o)[2] / 2 / range(S, o).slant / RAD);
}
function flown(sim, dt, real) {
  const S = sim.S, Q = drill(S), K = S.strike, T = S.tac, F = S.fight, R0 = K.run ? K.run.leg : 'start', ready = !runNeeds(S), left = K.things.filter(o => o.gone === null);
  T.ready = ready ? T.ready + dt : 0;
  /* by hand the one you are nearer to is the one you mean. And the next one only once you are away from the first */
  if (R0 === 'aim' && F.stick.idle < LET_GO && left.length) K.at = nearest(S);
  if (['away', 'start', 'level', 'wait'].includes(R0) && left.length && find(S, K.at).gone !== null) K.at = left[0].id;
  K.pace = pace(S, Q, R0, T.ready > 1.5);
  const o = placeOf(S, K.at), R = run(S, dt, { ...Q.plan, ...(Q.high ? { alt: Q.high - o.u } : {}), dist: Q.dist[T.runs ? 1 : 0], ready: T.ready > 1.5, hand: HAND * (pac(S) ? .5 : 1), aim: aims }, real);
  T.leg = LEGS[R.leg] || 'wheel'; S.air.ground = groundAt(S, K.me.n, K.me.e);
  if (R0 === 'level' && R.leg !== 'level' || R.leg === 'start') T.had = burnt(S);
  if (R.leg === 'up') T.runs = true;                                        // there and back again it is shorter than the first time
  T.again = burnt(S) <= T.had;
  /* the nose held far over him: nobody waits until he is past him */
  T.high = R.leg === 'aim' && onGlass(S, [o.n, o.e, o.u]) && dotsOff(S).y < -9 ? T.high + dt : 0;
  if (T.high > 3) { T.high = 0; again(S, 'You fly over him with the nose up like that. You start the run again.'); }
  if (R.leg === 'up' && S.sw.trigger === 'first') sim.set('trigger', 'out');
}

/* ---------------- where it begins, and a moment of it ---------------- */
export function strikeScene(S) {
  const Q = RUNS[S.air.scene]; if (!Q) return false;
  S.strike = strikeState(structuredClone(Q.strike)); S.strike.at = Q.foes[0]; foesFrom(S, ...Q.foes); S.desk = true; S.reticle = Q.sight || S.reticle; Object.assign(S.iff, Q.iff || {}); S.iff.goal = Q.goal || null; S.air.ground = Q.strike.floor || 0;
  Object.assign(S.tac, { leg: 'wheel', ready: 0, spot: null, line: Q.wheel ? Q.wheel.line : 0, again: false, why: '', said: 0, tot: Q.tot ? S.t + Q.tot : 0, out: false, had: 0, told: -99, high: 0, runs: false, post: null, flat: null, let: null, empty: 0, tries: 0, on: 0, eta: 0 });
  pointsStart(S); if (Q.jtac) { jtacStart(S); return true; }
  storesStart(S); if (Q.codes) { [S.strike.me.n, S.strike.me.e] = Q.start; foesFrom(S, ...Q.foes); podStart(S); return true; }
  if (Q.drop) { S.fight.trigger = 'weaponRelease'; S.fight.once = Q.ccrp && !beams(S) || Q.hold ? 'Hold' : 'Release'; if (Q.ccrp) { ccrpStart(S); podStart(S); ccrpFlies({ S, set() {}, emit() {} }, 0, 0); return true; } dropFlies({ S, set() {}, emit() {} }, 0, 0); return true; }
  if (Q.plan) flown({ S, set() {}, emit() {} }, 0, 0);
  return true;
}
/* nothing is let go in this one: round and round, for as long as the figures take */
export const circling = S => !!drill(S)?.codes;
function circles(S, dt, r) { fly(S, dt, -25); groundTick(S, dt, r); podFrame(S, dt, r); }
/* hot: the gun fires. First everything moves, then the nose is put on him, then the rounds go: the other way round they would land a frame's flight beyond him */
export function strikeTick(sim, dt, r, hot) {
  const S = sim.S, Q = drill(S), was = S.fight.gun.on; if (r <= 0) return; if (S.jtac) return void jtacTick(sim, dt, r); if (circling(S)) return void circles(S, dt, r); if (dropping(S)) return void dropTick(sim, dt, r);
  if (Q.plan) { flown(sim, dt, r); groundTick(S, dt, r); } else { S.strike.pace = pace(S, Q, S.tac.leg, !runNeeds(S)); groundTick(S, dt, r); gunRun(sim, dt * S.strike.pace, r); }
  strafe(S, dt, hot, { kind: Q.load === 'HEI' ? 'gau8hei' : 'gau8', rate: RATE, at: hot || S.strike.salvo ? falls(S) : null, rounds: ROUNDS, any: true, but: S.tac.leg === 'up' ? 'You fired with the nose already coming up.' : '' });
  if (S.fight.gun.on && !was && S.iff.min && radAlt(S) < S.iff.min) sim.emit(`You fire below ${S.iff.min.toLocaleString('en-US')} ft: the small triangle is past 3 o\u2019clock.`, 'warn');
  /* core/flight.js knows no pace: it flies the slowed or hurried frame here, and has nothing left to do afterwards */
  if (Q.wheel) { flyTick(S, dt * S.strike.pace); S.air.flown = true; }
  tell(sim);
}
