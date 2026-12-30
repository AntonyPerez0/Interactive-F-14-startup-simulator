/* ============================================================
   AV-8B N/A HARRIER II · THE LASER MAVERICK
   The AGM-65E, LMAV, and the AGM-65E2 or L, LMV2: how its gyros spin up, its page, caged and uncaged, how it looks for the laser and finds it, the shot, and how you are flown. From Chuck's AV-8B guide, pages 227 and 311-326.
   It has no picture: it sees a laser with its code, and nothing else. What shines is S.strike.laser: the JTAC's as soon as he has said LASING (radio.js), or that of the pod (pod.js). The LMAV follows only that of somebody
   else, the LMV2 your own as well (227).

   S.lmav  t, rdy     seconds since it was chosen; RDY stands there: 30 s in DCS for the LMAV, 90 s for the LMV2
           cage       it is caged: only a small X in the middle of its page
           open       seconds since it was uncaged
           x, y       where it looks, degrees from the nose: the X on the HUD and on the page. It goes to and fro at the height of the gun cross, until it finds the spot
           lock       it has found it, and stays on it: a square instead of the X. had, rng: seconds of that, and of IN RNG
           shown      seconds its page still stands on the right display after sensor select FORWARD, held: 14 (324). back: what was there before. peek: how long it has been read there
   S.g.code           one figure for both: what the missile looks for and what the pod shines with (312, 318)

   RUNS has for it, in plans.js, `lmav`: { cold: with this one of `needs` the cockpit part ends and you are flown in; hold: so near you get before all that comes before `spot` is done, nm; beyond: feet behind him the path points }.
   How far and how fast the X goes, from where it finds the spot, and from where IN RNG comes are the trainer's own; so is how long the gyros take here.
   ============================================================ */
import { clear, drop, eye, find, laserSpot, onGlass, RAD, range, refuse } from '../kit/ground.js';
import { leftOf, take } from '../kit/sensors.js';
import { armed, groundMode, kin, now, PAGES, setPage, status, STICK, storeKeys, storeWords, topOf } from './strike.js';
import { away } from './auto.js';
import { circling, diving, drill, leg, out, owes, struck } from './runs.js';
import { onTarget, podPage, slewing } from './pod.js';
import { CROSS } from './plans.js';
import { heard, radioNeeds } from './radio.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;
const SPIN = 14, REACH = 9.3, RNG = 7.95, NEAREST = 1, SHOWN = 14;
const SWEEP = { side: 6, every: 6, rate: 14, off: 25 };                        // degrees to each side, seconds for once to and fro, degrees a second, and how far off the nose it still sees the spot
export const lmavStart = () => ({ t: 0, rdy: false, cage: true, open: 0, x: 0, y: CROSS, scan: 0, lock: false, had: 0, rng: 0, shown: 0, back: '', peek: 0 });

/* ---------------- what is up ---------------- */
const up = S => !!S.lmav && groundMode(S) && kin(S) === 'mav', open = S => up(S) && !S.lmav.cage;
/* only the older one, for which somebody else has to shine */
const older = S => S.stores.sel === 'agm65l';
const nm = S => range(S, S.strike.at).nm;
export const found = S => open(S) && S.lmav.lock;
const near = S => found(S) && !older(S) && nm(S) <= RNG;
const spin = S => up(S) && !S.lmav.rdy ? `STBY: its gyros spin up, ${Math.ceil(SPIN - S.lmav.t)} s. In DCS that takes ${older(S) ? 30 : 90} seconds.` : '';
/* the spot on the glass, if there is one it can see: the right code, near enough, ahead, nothing in the way */
function spot(S) {
  const L = S.strike.laser, p = laserSpot(S); if (!p || L.code !== S.g.code || older(S) && L.by !== 'man') return null;
  const g = onGlass(S, p), r = range(S, p); return g && Math.abs(r.az) < SWEEP.off && r.nm < REACH && clear(S, eye(S), [p.n, p.e, p.u + 5]) ? g : null;
}

/* ---------------- a moment of it ---------------- */
function cages(S) { Object.assign(S.lmav, { cage: true, open: 0, scan: 0, x: 0, y: CROSS, lock: false, had: 0, rng: 0 }); }
/* its page on the right display has been there long enough, or has to go */
function hides(S) { const W = S.lmav; if (S.rpg === 'lmav') S.rpg = W.back || 'tpod'; W.shown = 0; }
export function lmavFrame(sim, dt, real) {
  const S = sim.S, W = S.lmav; if (!W) return; const s = Math.max(0, real ?? dt), w = real === 0 ? 0 : dt * Math.max(.5, S.strike.pace);
  if (S.jtac && heard(S, 'jtacLaser')) Object.assign(S.strike.laser, { on: true, code: drill(S).type.code, at: S.strike.at, by: 'man' });
  if (!S.power) W.t = 0; else if (kin(S) === 'mav' && real !== 0) W.t = Math.min(SPIN + 2, W.t + dt); W.rdy = W.t >= SPIN;
  if (W.shown) { if (S.rpg !== 'lmav') W.shown = 0; else { W.shown = Math.max(0, W.shown - s); if (W.lock) W.peek += s; if (!W.shown) hides(S); } }
  if (!open(S) || !leftOf(S)) { if (!W.cage) cages(S); return; }
  W.open += s; W.scan += w;
  const a = W.scan / SWEEP.every * 2 * Math.PI, g = W.open > 3.5 && spot(S), to = g || { x: -SWEEP.side * Math.sin(a), y: CROSS + .3 * Math.sin(a * 2) }, d = Math.hypot(to.x - W.x, to.y - W.y), k = d > 1e-6 ? Math.min(1, SWEEP.rate * w / d) : 1;
  if (W.lock && g) { W.x = g.x; W.y = g.y; } else { W.x += (to.x - W.x) * k; W.y += (to.y - W.y) * k; W.lock = !!g && d < .3; }
  W.had = W.lock ? W.had + s : 0; W.rng = near(S) ? W.rng + s : 0;
}

/* ---------------- the stick and the throttle ---------------- */
export function lets(sim) {
  const S = sim.S, W = S.lmav, why = refuse(S, [[groundMode, 'There is nothing to uncage: this is not A/G. The A/G button first.'], [s => kin(s) === 'mav', 'There is nothing to uncage: no Maverick is chosen. Its word on the STRS page first.'], [() => W.rdy, 'Not yet: STBY. Its gyros are still spinning up. Wait for RDY.']]);
  if (why) return no(sim, why);
  if (W.cage) { cages(S); W.cage = false; setPage(S, 'l', 'lmav'); return true; }
  if (S.lpg !== 'lmav') { setPage(S, 'l', 'lmav'); return true; }               // its page had been left, and comes back
  cages(S); return no(sim, 'That has caged it again, and it looks for nothing. Press once more.');
}
STICK.any.sssFwdL = sim => {
  const S = sim.S, W = S.lmav; if (!W) return no(sim, 'No sensor answers to that side of the switch now.'); if (!open(S)) return no(sim, 'The missile is caged, and there is nothing to be seen on its page. Cage/uncage first.');
  if (S.rpg !== 'lmav') W.back = S.rpg; S.rpg = 'lmav'; W.shown = SHOWN; return true;
};
/* the red button: one press, and it goes */
export function shoots(sim) {
  const S = sim.S, W = S.lmav, why = refuse(S, [[groundMode, 'Nothing leaves: this is not A/G. The A/G button first.'], [s => !away(s), struck(S) ? 'He burns already.' : 'One is on its way to him already.'], [s => kin(s) === 'mav', 'Nothing leaves: no Maverick is chosen. Its word on the STRS page first.'],
    [s => leftOf(s) > 0, 'Nothing left of these.'], [() => W.rdy, 'Nothing leaves: STBY. Its gyros are still spinning up.'], [() => !W.cage, 'Nothing leaves: the missile is caged. Cage/uncage on the throttle first.'], [() => W.lock, blind(S)],
    [s => now(s).fuz !== 'SAFE', 'Nothing leaves: FUZ is at SAFE. IN, D1 or D2.'], [armed, 'Nothing leaves: MASTER ARM is off.'], [s => older(s) || near(s), 'Not yet: IN RNG does not stand on the HUD.'], [s => nm(s) > NEAREST, 'Too close now.']]);
  if (why) return no(sim, why);
  const [q] = take(S, 1), at = S.strike.laser.at; drop(S, { kind: 'agm65l', aim: at || S.strike.at, code: S.g.code, side: q ? q.side : -1 }); S.tac.let = S.strike.now; hides(S); cages(S); sim.emit('Missile away.', 'good'); return true;
}
/* why it has nothing: the deepest reason first */
function blind(S) {
  const L = S.strike.laser, x = 'Nothing leaves: the missile sees no laser. '; if (!L.on) return x + (S.jtac ? 'Nobody shines yet: ask the JTAC for it.' : !S.strike.mark ? 'The pod has nobody. TDC DOWN on him first.' : !S.pod.arm ? 'It is SAFE: ARMED on the pod page first.' : S.pod.las !== 'LASR' ? 'TRNL is only for training: LASR on the pod page.' : 'FIRE on the pod page first.');
  if (L.code !== S.g.code) return x + `It looks for ${S.g.code}, and the laser has ${L.code}.`; if (older(S) && L.by !== 'man') return x + 'The LMAV does not follow your own pod.'; return x + 'Wait until the X has turned into a square.';
}

/* ---------------- its page ---------------- pages 311, 314, 317 and 324: no picture, a code and a circle. CODE is in its box as long as it is caged */
const RIM = [20, 10.5];                                                       // the degrees at the edge of the circle, sideways and down: measured
PAGES.lmav = {
  words: S => ({ ...storeWords(S), L1: (open(S) ? '' : '=') + 'CODE', L2: 'WIDE', R4: 'STEP', R5: 'EW', B1: 'TONE' }),
  keys: (S, side) => ({ ...storeKeys(S), L1: S => { S.ufc = { page: 'code', field: '', pad: false }; }, R5: () => setPage(S, side, 'ew') }),
  data(S) { const W = S.lmav, on = open(S); return { code: String(S.g.code), sta: status(S), cage: on ? 0 : 1, ...(on ? { eye: [clamp(W.x / RIM[0], -1.1, 1.1), clamp((W.y - CROSS) / RIM[1], -1.1, 1.1)].map(r2), lock: W.lock ? 1 : 0 } : {}) }; },
  read: S => [`code ${S.g.code}`, status(S)?.join(' '), !open(S) ? 'caged, an X in the middle' : S.lmav.lock ? 'a filled square in the circle: it has the laser' : 'an X wanders in the circle: it looks for the laser'].filter(Boolean).join(', '),
};

/* ---------------- on the HUD ---------------- LMAV stands there for both of them (322). Caged, the X is there too as soon as it is RDY (314), and does not move */
export function lmavMarks(S) {
  if (kin(S) !== 'mav' || !S.lmav) return null; const W = S.lmav, on = open(S), at = { x: r2(W.x), y: r2(W.y) };
  return { n: leftOf(S), name: 'LMAV', ...(on ? { u: 1, ...(W.lock ? { spot: at, nm: nm(S).toFixed(1) } : { eye: at }) } : up(S) && W.rdy ? { eye: at } : {}), ...(near(S) ? { rng: 1 } : {}) };
}
/* the JTAC has sent his 9-line to the jet as well: MSG, until the missile is let look (314) */
export const told = S => !!S.lmav && !!S.jtac && heard(S, 'jtacRead') && S.lmav.cage && !away(S);
export const inReach = near;
/* from then on you look at the HUD, and the buttons that are asked for are those beside it */
export const uncaged = S => !!S.lmav && !S.lmav.cage;

/* ---------------- how you are flown ---------------- down on to him, or level. The path of a dive points behind him, so that he lies a little under the marker, as on page 314 */
export function plan(S) { const Q = drill(S), b = Q.lmav.beyond, o = find(S, S.strike.at), h = Q.plan.hdg * RAD; return b ? { at: { n: o.n + b * Math.cos(h), e: o.e + b * Math.sin(h), u: S.strike.floor } } : {}; }
/* all that comes before the laser is found is done */
const list = S => drill(S).needs.split(' '), set = S => !owes(S, 'spot') && !beyond(S, 'spot');
/* towards the place that belongs to what is still to be done slower and slower, and never past it; and once it has found the laser, time to look */
export function pace(S, ready) {
  const L = leg(S), Q = drill(S).lmav, r = nm(S); if (struck(S)) return 1; if (away(S)) return S.tac.let !== null && S.strike.now - S.tac.let > 4.5 ? 1.7 : 1;
  if (L === 'level' || L === 'start') return !ready ? clamp((out(S) - .05) / 2.5, 1e-6, 1) : out(S) > .4 ? 2.5 : 1; if (L === 'wait') return circling(S, ready); if (L !== 'aim') return 1.5;
  if (!S.lmav.lock) return !set(S) ? clamp((r - Q.hold) / 1.5, .002, 1) : r > REACH + .4 ? 2 : clamp((r - 4) / 3, .05, 1);
  return clamp((r - 4) / 3.4, .02, 1);
}

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const lit = S => S.sw.mpcdLBrt === 'brt' ? '' : 'mpcdLBrt', key = (S, b) => (diving(S) || S.tac.went || uncaged(S) ? 'fl' : 'gl') + b;
const page = S => lit(S) || (S.lpg === 'lmav' ? '' : S.lpg === 'strs' ? key(S, topOf(S, S.stores.sel)) : key(S, S.lpg === 'menu' ? 'L2' : 'B3'));
const call = act => S => away(S) || heard(S, act) ? '' : radioNeeds(S, act) || 'comms:ground';
export const LMAVNEED = {
  mcode: S => { const u = S.ufc; return away(S) || S.g.code === drill(S).type.code ? '' : u.page !== 'code' ? page(S) || key(S, 'L1') : S.sw.ufcBrt !== 'brt' ? 'ufcBrt' : u.field !== 'code' ? 'odu1' : u.pad ? 'ufcEnt' : 'ufcPad'; },
  jin: call('jtacIn'), jnine: call('jtacNine'), jread: call('jtacRead'), jlase: call('jtacLaser'),
  spin: () => '', luncage: S => away(S) || found(S) && S.lpg === 'lmav' ? '' : lit(S) || (S.lmav.cage || S.lpg !== 'lmav' ? 'cageBtn' : ''), spot: () => '',
};
/* for the steps of the talk: what is in the way of this call, or one that comes before it and has not been made */
export const talks = (S, act) => owes(S, 'jin') || Object.entries({ jin: 'jtacIn', jnine: 'jtacNine', jread: 'jtacRead', jlase: 'jtacLaser' }).filter(([, a], i, L) => i < L.findIndex(q => q[1] === act)).map(([k]) => LMAVNEED[k](S)).find(Boolean) || radioNeeds(S, act);
/* up to here nothing more can be pressed */
export const stays = (S, k) => !!S.lmav && !away(S) && (k === 'spin' ? !S.lmav.rdy : k === 'spot' ? !S.lmav.lock : k === 'over' ? slewing(S) && !onTarget(S) : false);
export const beyond = (S, k) => { if (!S.lmav) return false; const L = list(S), i = L.indexOf(k); return i > 0 && L.slice(0, i).some(j => stays(S, j)); };
export function waitsLmav(S) {
  for (const k of list(S)) if (stays(S, k)) return k === 'spin' ? spin(S) : k === 'over' ? 'The cross goes to him.' : `It looks for the laser. ${nm(S).toFixed(1)} miles to him.`;
  return !older(S) && !near(S) ? 'It has the laser. Wait for IN RNG.' : '';
}
/* the X, the square, IN RNG and its page on the right have been there long enough to be read */
export const xRead = S => away(S) || (found(S) || open(S) && S.lmav.open > 3) && !owes(S, 'fire');
export const squareRead = S => away(S) || found(S) && S.lmav.had > 3 && !owes(S);
export const rngSeen = S => away(S) || near(S) && S.lmav.rng > 2.5 && !owes(S);
export const peekRead = S => away(S) || S.lmav.peek > 4 && !owes(S);
export const peeks = S => S.lmav.shown > 0 || peekRead(S) ? '' : 'sssFwdL';
/* the way back to the pod's page, once the missile's has gone by itself */
export const podSeen = S => struck(S) || S.lmav.shown > 0 ? '' : podPage(S);
