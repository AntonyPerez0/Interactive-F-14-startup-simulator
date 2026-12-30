/* ============================================================
   F-16C VIPER · THE MAVERICK
   Its power and its eye, the weapon page, WPN, what the stick does there, the handoff from the pod, the boresighting, and what lets one go. The picture itself, and how the eye turns and locks, is
   seekerState() of kit/sensors.js. From Chuck's F-16C guide, pages 310 and 394-427.

   S.mav  on, t     PWR on the stores page, and seconds of cooling since: about three minutes in DCS
          mode      'PRE' the eye looks where the pod or the steerpoint is, 'VIS' where the box on the HUD is, 'BORE' it goes with the nose, along the cross on the HUD
          sta, set  the station that is up; and of each whether it has been boresighted. One that has not looks a little beside what it is pointed at: ASKEW
          hoc       the polarity: hot on cold, or white on black. false: the other way round
          free      the cursor has taken the eye off what it was slaved to. hand: the thumb is on the cursor, and 'stp' or 'him' is where it brings the eye. One press is enough
          auto      the pod's page says AUTO, and not MAN: a POINT track hands the target over by itself. give: seconds since it began to; had: the pod had its track in the last frame already
          bright    BSGT has been pressed on this lock
          eye       the seeker: f 0 the wide field, 1 the narrow one; lock, id, at
   ============================================================ */
import { drop, find, FT, glassOf, onGlass, placeOf, range, refuse, under } from '../kit/ground.js';
import { podLook, seekerData, seekerLock, seekerState, seekerTick, seekerWords, slave, slewTo, unlock } from '../kit/sensors.js';
import { armed, groundMode, heatSeeker, maverick, pageOn, PAGES, readyShown, stickOn, STORE_PAGES, STORES, WORKS } from './strike.js';
import { RUNS } from './plans.js';
import { clockTo, fpm, goal } from './runs.js';
import { onTarget, podNeed } from './pod.js';
import { marked, MARKNEED } from './mark.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, hyp = Math.hypot, r3 = v => Math.round(v * 1000) / 1000;
const COOL = 12, MODES = ['PRE', 'VIS', 'BORE'];
/* degrees right and up. Pages 401 to 403: the circle right of the box and under it, for each of the two a little differently */
const ASKEW = { 3: [.5, -.5], 7: [.62, -.42] };
const CAGED = { az: 2.3, el: -8.5 };                                           // where the cross for BORE begins, page 418
/* The bracket, page 414, and from how far away it finds somebody: 7.5 miles */
export const ENVELOPE = { min: .9, max: 9.5 }, FINDS = 7.5;
export const mavStart = () => ({ mav: { on: false, t: 0, mode: 'PRE', sta: 3, set: { 3: true, 7: true }, hoc: true, free: false, hand: '', auto: false, give: 0, had: false, bright: false, eye: seekerState({ fovs: [4, 2], f: 0, zoom: 1, fov: 4, reach: FINDS, least: 0, rate: 1, hole: { az: 10, el: 15 } }) } });

/* ---------------- what is up ---------------- */
const all = S => S.stores.stations.filter(s => s.kind === S.stores.sel && s.left > 0).map(s => s.no);
const ready = S => S.power && maverick(S) && S.mav.on && S.mav.t >= COOL;
export const chill = S => maverick(S) && S.mav.on && S.mav.t < COOL ? `The seeker cools: ${Math.ceil(COOL - S.mav.t)} s. In DCS it takes about 3 minutes.` : '';
/* it holds the one that is meant */
export const held = S => S.mav.eye.lock && S.mav.eye.id === S.strike.at;
/* it looks along with the pod: boresighted, and nobody has moved it */
const slaved = S => S.mav.mode === 'PRE' && S.mav.set[S.mav.sta] && !S.mav.free && (RUNS[S.air.scene].radar ? ready(S) : S.pod.on && !!S.pod.track);      // with the radar the S is there from the start, page 429
/* the letter over the number of the station, on both pages: S slaved, 1 at work, T told to lock on, C complete */
const letter = (S, page) => !slaved(S) ? '' : S.mav.give ? S.mav.eye.lock ? 'C' : S.mav.give < 1.4 ? '1' : 'T' : page === 'tgp' && S.pod.track === 'point' ? 'T' : 'S';
export const stations = (S, page) => ({ at: S.mav.sta, all: all(S), is: page ? letter(S, page) : '' });
const look = S => podLook(S, S.mav.eye);
/* where on the glass the missile looks; `ring`: as the circle the HUD draws, which is not there while it only looks along with the pod. null: nothing to draw */
export const eyeAt = S => { const g = glassOf(S, look(S).dir); return g.z > .1 ? { x: g.x, y: g.y } : null; };
export const ring = S => ready(S) && S.mav.mode !== 'BORE' && (S.mav.eye.lock || !slaved(S)) ? eyeAt(S) : null;
const nm = S => range(S, S.strike.at).x / FT;
/* what the figure beside the caret is measured to: what is marked, or the steerpoint. In BORE that is not what the missile looks at */
export const measured = S => { const w = goal(S); return w && range(S, w).x / FT; };

/* ---------------- its power, its mode, its stations ---------------- */
const cage = S => { const W = S.mav, Q = W.eye; if (Q.lock) unlock(Q); W.free = W.bright = false; W.hand = ''; W.give = 0; Q.at = Q.id = null; Q.az = CAGED.az; Q.el = CAGED.el; };
const mode = S => { S.mav.mode = MODES[(MODES.indexOf(S.mav.mode) + 1) % 3]; cage(S); if (S.mav.mode === 'VIS') S.g.soi = 'hud'; };
const next = S => { const L = all(S); if (!L.length) return; S.mav.sta = L[(L.indexOf(S.mav.sta) + 1) % L.length]; cage(S); };
STORE_PAGES.mav = {
  words: S => ({ 5: 'CNTL', 7: S.mav.on ? 'PWR|ON' : 'PWR|OFF', 8: 'RP|1', ...(S.stores.stations.some(s => s.kind === S.stores.sel && s.max > 1) ? { 19: 'STEP' } : {}) }),
  keys: S => ({ 2: mode, 7: () => { S.mav.on = !S.mav.on; S.mav.t = 0; } }),
  data: S => ({ sta: stations(S) }), step: next,
};

/* ---------------- once a frame ---------------- */
export function mavFrame(sim, dt, real) {
  const S = sim.S, W = S.mav, Q = W.eye, w = real === 0 ? 0 : dt * Math.max(.4, S.strike.pace);      // the eye turns as fast as ever, also where the country nearly stands still
  if (real !== 0) W.t = W.on && S.power ? Math.min(COOL, W.t + dt) : 0;
  if (!maverick(S)) { if (Q.lock) cage(S); return; }
  const L = all(S); if (L.length && !L.includes(W.sta)) { W.sta = L[0]; cage(S); }
  Q.on = ready(S); Q.mode = heatSeeker(S) ? 'ir' : 'ccd'; Q.fov = Q.fovs[Q.f]; Q.hold = W.mode !== 'BORE';
  if (!Q.on) { if (Q.lock) cage(S); W.hand = ''; return; }
  if (Q.lock) W.hand = '';
  else if (!W.free && W.mode !== 'BORE') {                                      // it looks where the pod looks, or the box on the HUD, and one that has not been boresighted beside that
    const [x, y] = W.set[W.sta] ? [0, 0] : ASKEW[W.sta], g = goal(S), f = (g && onGlass(S, g)) || fpm(S), p = under(S, f.x + x, f.y + y);
    if (p) slave(S, Q, p); else { Q.at = null; Q.az = f.x + x; Q.el = f.y + y; }
  }
  /* The thumb on the cursor. In BORE the eye is not held on the ground, so there it stays on the cursor and follows him; else it is done when it is there */
  const to = W.hand && (W.hand === 'stp' ? goal(S) : S.strike.at), go = to ? slewTo(S, Q, to, { near: .006 }) : null; if (W.hand && !go && W.mode !== 'BORE') W.hand = '';
  if (S.sw.cursor === 'slew' && (W.hand === 'stp' ? stood(S) : !W.hand && W.free && !Q.lock)) sim.set('cursor', 'centre');      // it is there: the switch can be pushed again
  const was = Q.lock; seekerTick(S, Q, w, { x: go ? go.x : 0, y: go ? go.y : 0, real });
  if (was && !Q.lock) { if (Q.lost) no(sim, Q.lost); Q.lost = ''; cage(S); }
  handoff(sim, dt, real);
}
/* The pod gives him to the missile by itself: AUTO, page 412. The missile finds him, or it was too far */
function handoff(sim, dt, real) {
  const S = sim.S, W = S.mav, has = S.pod.track === 'point' && S.pod.on, on = W.auto && heatSeeker(S) && W.mode === 'PRE';
  if (has && !W.had && on && !W.eye.lock) W.give = .001; W.had = has; if (!has || !on) { W.give = 0; return; }
  if (!W.give || W.eye.lock || real === 0) return;
  W.free = false; W.give += dt; if (W.give < 2.4) return;
  const why = locks(sim.S); if (why) { W.give = 0; no(sim, nm(S) <= FINDS ? 'The handoff has failed. ' + why : 'The handoff has failed: too far away. TMS DOWN, wait until he is inside 7.5 miles, and TMS UP again. Or lock on by hand, on the weapon page.'); }
}

/* ---------------- the stick on its page ---------------- */
/* degrees from the middle of its picture to him, or to a place */
const astray = (S, w = S.strike.at) => { const g = onGlass(S, placeOf(S, w)), e = eyeAt(S); return g && e ? hyp(g.x - e.x, g.y - e.y) : 99; };
const over = S => astray(S) < S.mav.eye.fov * .06;
const blind = S => !groundMode(S) || !maverick(S) ? 'No Maverick is up: the button beside the weapon, on the stores page.' : !S.mav.on ? 'The missile has no power: PWR, on the stores page.' : chill(S) ? 'The seeker is still cooling. Wait until NOT TIMED OUT has gone.' : '';
/* locks on, or says why not */
const locks = S => S.mav.eye.lock ? '' : !S.mav.hoc ? heatSeeker(S) ? 'It looks for something cold on hot ground, COH, and his engine is hot. The button beside COH puts that right.' : 'It looks for something dark on pale ground, BW, and he is paler than the ground. The button beside BW puts that right.' : nm(S) > FINDS ? `Too far away to lock on: ${nm(S).toFixed(1)} miles. It finds him from about 7.5.` : over(S) ? seekerLock(S, S.mav.eye) : 'He is not under the cross of the missile: bring it on to him with the cursor first.';
const field = S => { S.mav.eye.f = 1 - S.mav.eye.f; }, turn = S => { S.mav.hoc = !S.mav.hoc; };
Object.assign(WORKS.wpn, {
  tms(sim, to) {
    const S = sim.S, W = S.mav, why = blind(S); if (why) return no(sim, why);
    if (to === 'left') { turn(S); return; } if (to === 'right') return no(sim, 'TMS RIGHT does nothing on this page.');
    if (to === 'down') { if (!W.eye.lock && !W.free && !W.hand) return no(sim, 'Nothing is locked, and the missile looks where it is pointed already.'); cage(S); sim.set('cursor', 'centre'); return; }      // and the thumb goes from the cursor, or the next SLEW would find it pushed already
    if (W.eye.lock) return; const say = locks(S); if (say) return no(sim, say); W.hand = '';
  },
  slew(sim) {
    const S = sim.S, W = S.mav, why = blind(S); if (why) return no(sim, why); if (W.eye.lock) return no(sim, 'It is locked on. TMS DOWN lets go of him, and then the cursor moves it.');
    W.free = true; W.give = 0; W.hand = W.mode === 'BORE' && !stood(S) && !over(S) ? 'stp' : 'him';
  },
  press() {},                                                                   // in DCS it steps PRE, VIS, BORE; here it is the next place after SLEW, and somebody who presses twice would lose his mode
  fov(sim) { const why = blind(sim.S); if (why) return no(sim, why); field(sim.S); },
});

/* ---------------- boresighting ---------------- the pod and the missile look at the same thing, and the jet is told so */
function boresight(S, sim) {
  const W = S.mav, w = goal(S); if (!W.eye.lock) return;
  if (!onTarget(S) || !w) return no(sim, 'The pod is not on this vehicle, and with it the two would be lined up wrong. Point track on him first, on the pod page.');
  W.set[W.sta] = W.bright = true;
}
Object.assign(PAGES.wpn, {
  words(S) {
    if (!maverick(S)) return {}; const W = S.mav;
    return { 1: ready(S) ? 'OPER' : 'STBY', 2: W.mode, 3: 'FOV', 6: all(S).reduce((n, s) => n + S.stores.stations.find(q => q.no === s).left, 0) + STORES[S.stores.sel].name, 7: heatSeeker(S) ? W.hoc ? 'HOC' : 'COH' : W.hoc ? 'WB' : 'BW', ...(W.eye.lock ? { 20: (W.bright ? '*' : '') + 'BSGT' } : {}) };
  },
  keys: S => !maverick(S) ? {} : { 2: mode, ...(ready(S) ? { 3: field, 7: turn } : {}), ...(S.mav.eye.lock ? { 20: boresight } : {}) },
  data(S) {
    if (!maverick(S)) return {}; const W = S.mav, Q = W.eye, L = look(S), on = ready(S), m = goal(S) && (S.strike.mark || W.mode !== 'VIS') ? measured(S) : null, wide = Math.abs(L.az) > 10 || Math.abs(L.el) > 15;
    return { sta: stations(S, 'wpn'), cools: chill(S) ? 1 : 0, scale: m === null ? null : Math.round(m * 50) / 50, time: on ? clockTo(S) : '', ...(on ? { film: seekerData(S, Q), tone: heatSeeker(S) ? 1 : 0, wide: Q.f ? 0 : 1, lock: Q.lock ? 1 : 0, shut: Q.lock ? Math.round(Q.gate * 50) / 50 : 1, eye: [r3(L.az), r3(L.el)], out: wide && Math.floor(S.t * 3) % 2 ? 1 : 0, rdy: readyShown(S) ? 1 : 0, give: W.give && !Q.lock ? W.sta : 0 } : {}) };
  },
  read: S => !maverick(S) ? 'nothing: no Maverick is up' : [STORES[S.stores.sel].name, 'station ' + S.mav.sta, S.mav.mode, !S.mav.on ? 'no power' : chill(S) ? 'NOT TIMED OUT' : seekerWords(S, S.mav.eye), ready(S) ? S.mav.eye.f ? 'narrow field' : 'wide field' : '', S.mav.eye.lock ? S.mav.bright ? 'BSGT bright' : 'BSGT' : ''].filter(Boolean).join(', '),
});

/* ---------------- letting one go ---------------- */
const inside = S => { const L = look(S); return Math.abs(L.az) <= 10 && Math.abs(L.el) <= 15; };
export function shootMav(sim) {
  const S = sim.S, W = S.mav, why = refuse(S, [
    [s => s.mav.on, 'Nothing leaves: the missile has no power. PWR, on the stores page.'], [s => !chill(s), 'Nothing leaves: the seeker is still cooling. Wait until NOT TIMED OUT has gone.'], [s => s.mav.eye.lock, 'Nothing leaves: the missile has not locked on to anybody. TMS UP, with the stick on the weapon page.'],
    [s => !RUNS[s.air.scene].friend, 'He is a friend, and MASTER ARM is at ARM. The trainer has held the missile back. SIMULATE, down.'],
    [s => nm(s) <= ENVELOPE.max, 'Too far away: the caret has to be inside the bracket.'], [s => nm(s) >= ENVELOPE.min, 'Too close: the caret has gone out of the bracket at the bottom.'], [inside, 'He is outside the keyhole: no more than 10 degrees to the side and 15 up or down. Turn towards him.']]);
  if (why) return no(sim, why);
  const s = S.stores.stations.find(q => q.no === W.sta); s.left--; drop(S, { kind: 'agm65', aim: W.eye.id, locked: true, side: s.side, zone: ENVELOPE });
  cage(S); if (!s.left) next(S); sim.emit('Missile away.', 'good'); return true;
}

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const guard = f => S => onTarget(S) || held(S) && !RUNS[S.air.scene].friend ? '' : f(S), stood = S => !!goal(S) && astray(S, goal(S)) < .3, moving = S => !!S.mav.hand && !(S.mav.hand === 'stp' ? stood(S) : over(S));
export const close = S => held(S) || nm(S) <= 7.4;
/* the two stations one after the other: this one, lock, BSGT, let go, the next one */
const turnOf = S => S.mav.set[3] ? 7 : 3;
function line(S) {
  const W = S.mav, Q = W.eye; if (W.set[3] && W.set[7] && !Q.lock || S.pod.cold > 0 || chill(S)) return '';
  if (Q.lock && W.sta === turnOf(S) && !W.set[W.sta]) return onTarget(S) ? 'osbL20' : ''; if (!Q.lock && W.sta !== turnOf(S)) return 'nwsBtn'; if (S.g.soi !== 'L') return 'dms'; if (Q.lock) return 'tms'; return MAVNEED.narrow(S) || MAVNEED.eyeOver(S) || (moving(S) ? '' : MAVNEED.lock(S));
}
export const MAVNEED = {
  podPage: guard(S => { const D = S.g.R; if (pageOn(S, 'R') === 'tgp') return ''; if (D.menu) return 'osbR19'; const i = D.slots.indexOf('tgp'); return 'osbR' + (i < 0 ? 12 : 14 - i); }), podSoi: guard(S => S.g.soi === 'R' ? '' : 'dms'),
  podArea: guard(S => podNeed('area', S)), podNaro: guard(S => podNeed('naro', S)), podZoom: guard(S => podNeed('zoom', S)), podOver: guard(S => podNeed('over', S)), podPoint: guard(S => podNeed('point', S)),
  mhud: S => marked(S) || held(S) ? '' : MARKNEED.hud(S), mmark: S => held(S) ? '' : MARKNEED.mark(S),
  cool: () => '', near: () => '', wsoi: S => held(S) || stickOn(S) === 'wpn' ? '' : 'dms', narrow: S => S.mav.eye.f || held(S) ? '' : 'expFov',
  eyeStp: S => held(S) || moving(S) || over(S) || stood(S) ? '' : 'cursor', eyeOver: S => held(S) || over(S) || moving(S) ? '' : 'cursor',
  lock: S => held(S) || moving(S) || chill(S) || !close(S) ? '' : !S.mav.hoc ? pageOn(S, 'R') === 'wpn' ? 'osbR7' : 'osbL7' : 'tms', line,
};
/* up to here nothing more can be pressed: it cools, he is too far away still, or the cross is on its way */
export const stops = (S, k) => k === 'cool' && !!chill(S) || k === 'near' && !close(S) || ['eyeStp', 'eyeOver', 'line'].includes(k) && !S.mav.eye.lock && moving(S);
export const eyeWay = S => S.mav.eye.lock && (!held(S) || S.mav.set[S.mav.sta] || S.mav.sta !== turnOf(S)) ? 'DOWN' : 'UP';
export const mavWaits = S => !maverick(S) || held(S) ? '' : moving(S) ? 'The cross is on its way.' : chill(S) || (RUNS[S.air.scene].needs.includes(' near ') && !close(S) ? `${nm(S).toFixed(1)} miles. Wait until it says 7.` : '');
/* boresighting, for one of the two: 1 the cross is on him, 2 locked, 3 done, 4 let go of */
export const lined = (S, n, k) => { const W = S.mav, mine = W.sta === n; return W.set[n] ? k < 4 || !(mine && W.eye.lock) : mine && (k === 1 && (over(S) || W.eye.lock) || k === 2 && W.eye.lock); };
export const overStp = S => held(S) || over(S) || stood(S), overHim = S => held(S) || over(S);
export const keyhole = S => inside(S) || !ready(S);
export const oper = ready;
