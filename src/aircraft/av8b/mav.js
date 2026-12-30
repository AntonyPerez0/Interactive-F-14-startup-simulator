/* ============================================================
   AV-8B N/A HARRIER II · THE MAVERICK
   The AGM-65F: how it cools, its page on the left display, what cage/uncage, sensor select FORWARD, undesignate and the TDC do with its eye, the place the pod hands over to it, the shot, and how you are flown up to him.
   From Chuck's AV-8B guide, pages 221-223 and 296-310. The picture, and how the eye turns and locks, is seekerState() of kit/sensors.js.

   S.mav  t        seconds of cooling. It begins when the missile is chosen (296), about three minutes in DCS. rdy: that is over, and RDY stands there
          cage     it is caged, and its page is not there. The button on the throttle lets it look: the left display changes to the page IRMV, for no other button leads there (221)
          free     the TDC has moved the eye off what it was tied to: the marker, or the place that is designated. hand: the thumb is on the TDC and brings the cross on to him
          had, rng seconds since it locked on, and since IN RNG has been there
          gave     seconds since the pod has handed over
          bore     undesignate has let go of him, and it looks along the marker again, whatever is designated (299)
          eye      the seeker: f 0 the wide field, 1 the narrow one; lock, id, at
   S.g.sensor      'irmv': the stick works the missile. IRMV stands on its page where INS was, and is in a box on the HUD
   S.pod.how       'ins': the place the pod had designated is remembered, and the pod is slaved to it (307): pod.js

   RUNS has for it, in plans.js, `mav`: { cold: with this one of `needs` the cockpit part ends and you are flown in; hold: [so near you get before the pod has handed over, and before the missile looks at him with the
   narrow field], nm; beside: ft you go by to the right of him; down: degrees your path points down }.
   FINDS is the guide's figure (298). How wide the two fields are, how long it cools here, from where IN RNG comes and how far beside the place it first looks are the trainer's own: the guide shows the narrow field to be two and a half times as large.
   ============================================================ */
import { drop, find, groundAt, onGlass, placeOf, RAD, range, refuse, speedOf } from '../kit/ground.js';
import { leftOf, seekerData, seekerLock, seekerState, seekerTick, seekerWords, slave, slewTo, take, unlock } from '../kit/sensors.js';
import { armed, groundMode, kin, now, PAGES, setPage, status, STICK, storeKeys, storeWords, STORES } from './strike.js';
import { away } from './auto.js';
import { circling, drill, fpm, leg, out, owes, struck } from './runs.js';
import { handed, PODNEED, slewing } from './pod.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000;
const COOL = 14, FINDS = 7.5, RNG = 7, NEAREST = 1;
const eyeStart = () => seekerState({ on: false, fovs: [3, 1.2], f: 0, zoom: 1, fov: 3, reach: FINDS, least: 0, rate: .7, limit: { off: 30, up: 30, down: 30 } });
export const mavStart = () => ({ t: 0, rdy: false, gave: 0, cage: true, free: false, hand: false, bore: false, had: 0, rng: 0, eye: eyeStart() });

/* ---------------- what is up ---------------- */
const up = S => !!S.mav && groundMode(S) && kin(S) === 'mav';
export const cooled = S => !!S.mav && S.mav.rdy;
export const chill = S => up(S) && !cooled(S) ? `It cools: ${Math.ceil(COOL - S.mav.t)} s. In DCS that takes 3 minutes.` : '';
const name = S => STORES[S.stores.sel]?.top[0] || '';
export const looks = S => up(S) && !S.mav.cage;
/* it has the one that is meant */
export const locked = S => looks(S) && S.mav.eye.lock && S.mav.eye.id === S.strike.at;
const nm = S => range(S, S.strike.at).nm;
export const close = S => locked(S) || nm(S) <= FINDS - .1;
export const inRng = S => locked(S) && nm(S) <= RNG;

/* ---------------- a moment of it ---------------- */
/* where it looks when nobody has moved it: at the place that is designated, not quite on it, or along the marker. null: along the marker */
const BESIDE = [70, 110];
const tied = S => { const m = !S.mav.bore && S.strike.mark; return m ? { n: m.n + BESIDE[0], e: m.e + BESIDE[1], u: groundAt(S, m.n, m.e) } : null; };
/* it is caged: the page goes, and the eye forgets */
function cages(S) {
  const W = S.mav; Object.assign(W, { cage: true, free: false, hand: false, bore: false, had: 0, rng: 0, eye: eyeStart() }); if (S.lpg === 'irmv') S.lpg = 'strs'; if (S.g.sensor === 'irmv') S.g.sensor = 'any';
}
export function mavFrame(sim, dt, real) {
  const S = sim.S, W = S.mav; if (!W) return; const Q = W.eye, w = real === 0 ? 0 : dt * Math.max(.5, S.strike.pace);      // the eye turns as fast as ever, also where the country nearly stands still
  if (!S.power) W.t = 0; else if (kin(S) === 'mav' && real !== 0) W.t = Math.min(COOL + 2, W.t + dt); W.rdy = W.t >= COOL;
  W.gave = handed(S) ? W.gave + Math.max(0, real ?? dt) : 0;
  if (!looks(S) || !leftOf(S)) { if (!W.cage) cages(S); return; }
  Q.on = true; Q.fov = Q.fovs[Q.f];
  if (Q.lock) W.hand = false;
  else if (!W.free) { const p = tied(S); if (p) slave(S, Q, p); else { const f = fpm(S); Q.at = Q.id = null; Q.az = f.x; Q.el = f.y; } }
  const go = W.hand ? slewTo(S, Q, S.strike.at, { near: .008 }) : null; if (W.hand && !go) W.hand = false;
  seekerTick(S, Q, w, { x: go ? go.x : 0, y: go ? go.y : 0, real });
  const r = Math.max(0, real ?? dt); W.had = locked(S) ? W.had + r : 0; W.rng = inRng(S) ? W.rng + r : 0;
  if (Q.lost) { cages(S); no(sim, 'GIMBAL LIMITS: he went out of its view, and the missile has caged itself. Cage/uncage again.'); }
}
/* the thumb is still on its way with the cross */
export const eyeMoves = S => looks(S) && S.mav.hand && !struck(S);

/* ---------------- the stick and the throttle ---------------- */
export function uncages(sim) {
  const S = sim.S, W = S.mav, why = refuse(S, [[groundMode, 'There is nothing to uncage: this is not A/G. The A/G button first.'], [s => kin(s) === 'mav', 'There is nothing to uncage: no Maverick is chosen. IRMV on the STRS page first.'], [cooled, 'Not yet: STBY. The missile is still cooling. Wait for RDY.']]);
  if (why) return no(sim, why);
  if (W.cage) { W.cage = false; W.eye = eyeStart(); W.eye.on = true; setPage(S, 'l', 'irmv'); return true; }
  if (S.lpg !== 'irmv') { setPage(S, 'l', 'irmv'); return true; }              // its page had been left, and comes back
  cages(S); return no(sim, 'That has caged it again, and its page is gone. Press once more.');
}
/* he is under the cross */
const astray = S => { const g = onGlass(S, placeOf(S, S.strike.at)), e = eyeAt(S); return g && e ? Math.hypot(g.x - e.x, g.y - e.y) : 99; };
export const eyeAt = S => { const Q = S.mav.eye, p = Q.id || Q.at; return p ? onGlass(S, placeOf(S, p)) : { x: Q.az, y: Q.el }; };
const over = S => looks(S) && !S.mav.hand && astray(S) < S.mav.eye.fov * .03;
STICK.any.sssFwd = sim => {
  const S = sim.S; if (!S.mav) return no(sim, 'No sensor answers to that side of the switch now.'); if (!looks(S)) return no(sim, 'The missile is caged, and there is no picture of it yet. Cage/uncage first.');
  S.g.sensor = 'irmv'; return true;
};
STICK.irmv = {
  sssFwd: () => true,
  undes(sim) { const W = sim.S.mav; if (W.eye.lock) { unlock(W.eye); W.eye.at = null; W.free = W.hand = false; W.bore = true; } else W.eye.f = 1 - W.eye.f; return true; },
  tdcSlew(sim) { const W = sim.S.mav; if (W.eye.lock) return no(sim, 'It has locked on, and does not move. Undesignate lets go of him.'); W.free = W.hand = true; return true; },
  tdc(sim) {
    const S = sim.S, W = S.mav; if (W.eye.lock) return true; if (W.hand) return no(sim, 'The cross is still moving. Let it stop first.');
    if (!over(S)) return no(sim, 'It does not lock on: he is not under the cross. SLEW on to him first.'); if (!close(S)) return no(sim, `It does not lock on: he is too far away still, ${nm(S).toFixed(1)} miles. It takes about ${FINDS}.`);
    const why = seekerLock(S, W.eye); if (why) return no(sim, why); W.free = true; return true;
  },
};
/* the red button: one press, and it goes */
export function fires(sim) {
  const S = sim.S, W = S.mav, why = refuse(S, [[groundMode, 'Nothing leaves: this is not A/G. The A/G button first.'], [s => !away(s), struck(S) ? 'He burns already.' : 'One is on its way to him already.'], [s => kin(s) === 'mav', 'Nothing leaves: no Maverick is chosen. Its word on the STRS page first.'],
    [s => leftOf(s) > 0, 'Nothing left of these.'], [cooled, 'Nothing leaves: STBY. The missile is still cooling.'], [() => !W.cage, 'Nothing leaves: the missile is caged and sees nobody. Cage/uncage on the throttle first.'], [locked, 'Nothing leaves: the missile has not locked on to anybody. TDC DOWN with the cross on him.'],
    [s => now(s).fuz !== 'SAFE', 'Nothing leaves: FUZ is at SAFE. IN, D1 or D2.'], [armed, 'Nothing leaves: MASTER ARM is off.'], [inRng, 'Not yet: IN RNG does not stand on the HUD.'], [s => nm(s) > NEAREST, 'Too close now.']]);
  if (why) return no(sim, why);
  const kind = S.stores.sel, aim = W.eye.id, [q] = take(S, 1); drop(S, { kind, aim, locked: true, side: q ? q.side : -1 }); S.tac.let = S.strike.now; cages(S); sim.emit('Missile away.', 'good'); return true;
}

/* ---------------- its page ---------------- pages 222, 297, 298, 308 and 309 */
PAGES.irmv = {
  words: S => ({ ...storeWords(S), L1: 'FOV', L5: 'SHIP', R4: 'STEP', R5: 'EW', B1: 'PLTY', B4: 'TBST', B5: 'POS/ING' }),
  keys: (S, side) => ({ ...storeKeys(S), ...(looks(S) && !S.mav.eye.lock ? { L1: () => { S.mav.eye.f = 1 - S.mav.eye.f; } } : {}), R5: () => setPage(S, side, 'ew') }),
  data(S) {
    if (!looks(S)) return { video: null }; const Q = S.mav.eye;
    return { video: seekerData(S, Q), sens: { irmv: 'IRMV', tpod: 'TPOD' }[S.g.sensor] || 'INS', sta: status(S), wide: Q.f ? 0 : 1, shut: Q.lock ? Math.round(Q.gate * 25) / 25 : 1, eye: [r3(Q.az), r3(Q.el)] };
  },
  read(S) {
    if (!looks(S)) return 'no picture'; const Q = S.mav.eye;
    return [S.g.sensor === 'irmv' ? 'IRMV' : S.g.sensor === 'tpod' ? 'TPOD' : 'INS', status(S)?.join(' '), Q.f ? 'narrow field' : 'wide field, four corners', seekerWords(S, Q), Q.lock ? 'the cross has closed' : 'the cross is open'].filter(Boolean).join(', ');
  },
};

/* ---------------- on the HUD ---------------- */
/* the count, its name, and whether that is in a box; U: uncaged. ring: a second one round the marker, as long as it looks along that. lock: the square on him */
export function mavMarks(S) {
  if (kin(S) !== 'mav' || !S.mav) return null; const Q = S.mav.eye, on = looks(S), g = locked(S) && onGlass(S, S.strike.at);
  return { n: leftOf(S), name: name(S), ...(S.g.sensor === 'irmv' ? { box: 1 } : {}), ...(on ? { u: 1 } : {}), ...(on && !Q.lock && !S.mav.free && !tied(S) ? { ring: 1 } : {}), ...(g ? { lock: { x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100 }, nm: nm(S).toFixed(1) } : {}), ...(inRng(S) ? { rng: 1 } : {}) };
}
export const mavReads = M => [`${M.n} ${M.name}${M.box ? ' in a box' : ''}${M.u ? ' U' : ''}`, M.ring ? 'a second ring round the marker' : '', M.lock ? 'a square with four ticks on him' : '', M.eye ? M.u ? 'an X that wanders' : 'an X that stands still' : '', M.spot ? 'a square on the laser' : '', M.rng ? 'IN RNG' : ''].filter(Boolean).join(', ');

/* ---------------- how you are flown ---------------- */
/* past him on his right, a little down all the time, as on the guide's HUDs; level once it has gone */
export function plan(S) {
  const Q = drill(S), { beside, down } = Q.mav, o = find(S, S.strike.at), h = Q.plan.hdg * RAD, L = leg(S), high = S.air.alt - S.strike.floor, sink = away(S) && !(S.tac.let !== null && S.strike.now - S.tac.let < 5) ? 0 : down;      // levelled off at once, the jet would climb away over the missile, and nobody would see it leave
 
  return { at: { n: o.n - beside * Math.sin(h), e: o.e + beside * Math.cos(h), u: S.strike.floor }, ...(S.strike.run && L !== 'start' && ['level', 'aim', 'hold'].includes(L) ? { alt: Math.max(1500, high - 4 * speedOf(S) * RAD * sink) } : {}) };
}
/* all that has to be done before he is near enough is done */
const set = S => { const L = MAVLIST(S).split(' '); return cooled(S) && !eyeMoves(S) && !L.slice(0, L.indexOf('near')).some(k => MAVNEED[k]?.(S)); };
const MAVLIST = S => drill(S).needs;
/* Towards the place that belongs to what is still to be set slower and slower, and never past it. When all is set quickly on to where it locks, and there is time again */
export function pace(S, ready) {
  const L = leg(S), Q = drill(S).mav, r = nm(S); if (struck(S)) return 1; if (away(S)) return S.tac.let !== null && S.strike.now - S.tac.let > 4.5 ? 1.7 : 1;
  if (L === 'level' || L === 'start') return !ready ? clamp((out(S) - .05) / 2.5, 1e-6, 1) : 1; if (L === 'wait') return circling(S, ready); if (L !== 'aim') return 1.5;
  const to = S.pod?.oper && !handed(S) && !locked(S) && Q.hold[0] ? Q.hold[0] : set(S) || locked(S) ? 0 : Q.hold[1];
  if (to) return clamp((r - to) / 1.5, .002, 1); return r > FINDS + .3 ? 2.5 : locked(S) ? r > RNG ? 1 : clamp((r - 3) / 4, .02, 1) : r > FINDS - .15 ? 1 : clamp((r - 4) / 6, .02, 1);
}

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const lit = S => S.sw.mpcdLBrt === 'brt' ? '' : 'mpcdLBrt', done = S => handed(S) || locked(S), guard = f => S => done(S) ? '' : f(S);
export const MAVNEED = {
  mfuz: S => !now(S) ? 'glT2' : now(S).fuz === 'SAFE' ? 'acpFuz' : '', cool: () => '', near: () => '',
  mpage: guard(S => PODNEED.tpage(S)), moper: guard(S => PODNEED.oper(S)), msens: guard(S => PODNEED.sens(S)), mfree: guard(S => PODNEED.free(S)), mtrack: guard(S => PODNEED.track(S)), mbig: guard(S => PODNEED.big(S)), mover: guard(S => PODNEED.over(S)), mpoint: guard(S => PODNEED.point(S)), hand: S => done(S) ? '' : 'sssDown2',
  uncage: S => locked(S) && S.lpg === 'irmv' ? '' : looks(S) && S.lpg === 'irmv' ? lit(S) : lit(S) || 'cageBtn', eyes: S => S.g.sensor === 'irmv' || locked(S) ? '' : S.g.sensor === 'tpod' ? 'sssDown2' : 'sssFwd', thin: S => S.mav.eye.f || locked(S) ? '' : 'undes',
  eyeOver: S => locked(S) || over(S) || S.mav.hand ? '' : 'tdcSlew', lock: S => locked(S) ? '' : S.mav.hand || !close(S) ? '' : 'tdc',
};
/* up to here nothing more can be pressed: it cools, he is too far away still, or a cross is on its way */
export const halts = (S, k) => !!S.mav && (k === 'cool' ? !cooled(S) : k === 'near' ? !close(S) : k === 'mover' ? slewing(S) && !done(S) : k === 'eyeOver' ? eyeMoves(S) && !locked(S) : false);
/* and what comes behind that in the list is neither asked for nor done */
export const behind = (S, k) => { if (!S.mav) return false; const L = MAVLIST(S).split(' '), i = L.indexOf(k); return i > 0 && L.slice(0, i).some(j => halts(S, j)); };
/* why there is nothing to press, in the order of the list */
export function waitsMav(S) {
  for (const k of MAVLIST(S).split(' ')) if (halts(S, k)) return k === 'cool' ? chill(S) : k === 'near' ? `${nm(S).toFixed(1)} miles to him. It locks on from about ${FINDS}.` : 'The cross goes to him.';
  return locked(S) && !inRng(S) ? 'Locked. Wait for IN RNG.' : '';
}
/* and so have the cross that closes, and IN RNG */
export const lockRead = S => away(S) || locked(S) && S.mav.had > 1.5;
export const rngRead = S => away(S) || inRng(S) && S.mav.rng > 2.5 && !owes(S);
/* and what the pod's page says once it is slaved */
export const handRead = S => away(S) || locked(S) || handed(S) && S.mav.gave > 3;
/* RDY has stood there long enough to be read */
export const ready = S => away(S) || cooled(S) && S.mav.t >= COOL + 1.5;
