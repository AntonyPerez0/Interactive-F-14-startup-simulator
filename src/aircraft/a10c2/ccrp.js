/* ============================================================
   A-10C II WARTHOG · THE SPI, AND WHAT THE COMPUTER LETS GO
   The sensor point of interest and the two things in here that make it: the TDC, a small square on the HUD, and the targeting pod (pod.js). And CCRP: the way there, the marks of the HUD, the button that is held until the bombs have
   gone, and what the steps of the sheet ask. For the drills with `ccrp` in RUNS (plans.js). What flies to a place by itself is flown and let go here too, and what is different with it is asked of jdam.js: gps(S). From Chuck's A-10C guide, pages 164-166, 172, 224, 236, 257-266 and 321-330. S.strike is kit/ground.js.

   S.spi      whose it is, the word at the lower left of the HUD: STPT, TDC or TGP
   S.tdc      null: the square sits in the velocity vector. Else the place on the ground it holds on to, { n, e, u, id }
   S.tdcAt    while the thumb moves it: where on the glass it is, { x, y }; else null
   S.tac.turn seconds since all has been right, with nobody at the stick: after a while you are flown on to the line. steady: seconds on the line
   S.tac.let  as in bombs.js: S.strike.now at which they went. S.hold: the button is held: desk.js
   S.hat      a hat that has just been pushed, { id, t, was, says }: to get to its long push the page goes through the short one, in the same moment, and what that did is taken back: hat()

   ALL PLACES ON THE GLASS in degrees of the gun cross, x right and y up.
   ============================================================ */
import { LET_GO, off180 } from '../kit/fight.js';
import { again, fallFrom, fallTime, find, glassOf, groundTick, onGlass, pathOf, placeOf, RAD, range, refuse, release, run, speedOf, tell } from '../kit/ground.js';
import { beamFlies, beamGoes, beams, beamSays, fires } from './apkws.js';
import { gone, ring, sentOff, settled, turnOf } from './bombs.js';
import { asker, need } from './combat.js';
import { sensor, wakes } from './desk.js';
import { bombCode, leftOf, loaded, nameOf, rearm, salvo, takes } from './dsms.js';
import { bracket, drawsNear, gentle, gps, how, onWay, opens, past, reachWords, shut, toRange, toTarget } from './jdam.js';
import { mavHats } from './mav.js';
import { WEAPONS } from './plans.js';
import { crossOn, firing, podBlind, podFinds, podFrame, podHats, podHolds, podLocked, podLooks, podPlace, podWarming, podWay } from './pod.js';
import { goodMark, pointNeed, rightPoint } from './points.js';
import { burnt, drill, runAsks, runNeeds, wayPoint } from './strike.js';
import { armed, hudOn } from './systems.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const computed = S => { const Q = drill(S); return Q && Q.ccrp ? Q : null; };
export const him = S => find(S, S.strike.at), nameHim = S => him(S).name || him(S).type;
const legOf = S => S.strike.run ? S.strike.run.leg : 'start';
const falling = S => S.strike.falling.find(f => f.over === null) || null, busy = S => !!falling(S) || S.strike.queue.length > 0;
/* it follows the laser. The GBU-54 does that as well, and finds its place by itself until then: page 359 */
const laser = S => ['gbu12', 'gbu54', 'apkws'].includes(computed(S).drop.kind);

/* ---------------- a hat with a short and a long push ---------------- */
const keepsOf = S => structuredClone({ soi: S.soi, lPage: S.lPage, rPage: S.rPage, spi: S.spi, tdc: S.tdc, tdcAt: S.tdcAt, tgp: S.tgp, mav: S.mav, pts: S.pts });
export function hat(S, id) { if (S.hat && S.hat.id === id && S.hat.t === S.t) Object.assign(S, structuredClone(S.hat.was)); else S.hat = { id, t: S.t, was: keepsOf(S), says: '' }; S.hat.says = ''; return words => { S.hat.says = words; }; }
export function hatTick(sim) { const H = sim.S.hat; if (H && H.t !== sim.S.t && H.says) { const w = H.says; H.says = ''; no(sim, w); } }

/* ---------------- the SPI ---------------- */
export const tdcPlace = S => S.tdc && (S.tdc.id && find(S, S.tdc.id) ? { ...placeOf(S, S.tdc.id), id: S.tdc.id } : S.tdc);
export const spiPlace = S => (S.spi === 'TGP' ? podPlace(S) : S.spi === 'TDC' ? tdcPlace(S) : null) || placeOf(S, wayPoint(S));
export function spiTo(S, who) { S.spi = who; }
const SEEN = 8.6, GRIPS = 13;                                                            // nm: further out the TDC finds no ground, page 164
const reach = S => { const g = onGlass(S, him(S)); return range(S, him(S)).nm > GRIPS - .5 ? 'far' : !g || Math.abs(g.x) > 7 || g.y < -14 || g.y > 3 ? 'off' : ''; };
/* the TMS and the slew control in these drills, and in the others there is nothing for them to do */
export function tmsGround(sim, to) {
  const S = sim.S; if (to === 'centre') return; const say = hat(S, 'tms'), on = sensor(S); if (!computed(S) && !S.mav) return say('Not needed in here.');
  if (to === 'aftLong') { S.spi = 'STPT'; return; }
  if (on === 'mav') return void (to === 'forward' ? mavHats.track(S, say) : to === 'fwdLong' ? mavHats.spi(S, say) : to === 'aft' ? mavHats.still(S, say) : say('Not needed in here.'));
  if (on === 'tgp') return void (to === 'forward' ? podHats.track(S, say) : to === 'fwdLong' ? podHats.spi(S, say) : to === 'right' && S.pts ? podHats.mark(S, say) : say(to === 'rightLong' && S.pts ? 'In the A-10C II that makes the last markpoint the SPI at once. In here you do it by hand: STEER PT to MARK, then DMS UP and TMS AFT, HELD.' : 'Not needed in here.'));
  if (!computed(S)) return say('No sensor of interest that could do anything with it: coolie hat to the side first, held.');
  if (computed(S).ccrp.by === 'TGP' && S.soi === 'hud') return say('The HUD is the sensor of interest, and the pod is to be: coolie hat RIGHT, held.');
  if (computed(S).ccrp.by === 'STPT' || computed(S).ccrp.by === 'MARK') return say(S.pts && to === 'right' ? 'That makes a markpoint where the pod looks, and the pod is not the sensor of interest: coolie hat RIGHT, held.' : 'The SPI is to be the steerpoint in this one: TMS AFT, held.');
  if (S.soi !== 'hud') return say('No sensor of interest that could make the SPI: coolie hat first.');
  if (to !== 'forward' && to !== 'fwdLong') return say('Not needed in here.');
  const why = S.tdcAt ? 'The square is still on its way. Wait until it stands.' : !S.tdc ? 'The TDC still sits in the velocity vector. Slew it on to the target first.' : ''; if (why) return say(why);
  if (to === 'forward') return say(S.spi === 'TDC' ? 'It holds on to the ground already.' : 'Short, it only holds on to the ground there. Hold it: that makes it the SPI.'); S.spi = 'TDC';
}
export function slewGround(sim) {
  const S = sim.S, say = w => no(sim, w), on = sensor(S); if (!computed(S) && !S.mav) return say('Nothing to slew in here.'); if (on === 'tgp') return podHats.slew(S, say); if (on === 'mav') return mavHats.slew(S, say);
  if (S.soi !== 'hud' || !computed(S) || computed(S).ccrp.by !== 'TDC') return say('It moves the sensor of interest, and that is not the right one: coolie hat first.');
  const r = reach(S); if (r) return say(r === 'far' ? `The ${nameHim(S)} is ${range(S, him(S)).nm.toFixed(0)} miles away. Further out than 13 the TDC finds no ground: an X comes over it.` : `The ${nameHim(S)} is not on the glass.`);
  if (S.tdcAt) return; S.tdcAt = tdcSpot(S) || { x: 0, y: pathOf(S) - S.air.pitch };
}
/* where on the glass it is, null while it is caged */
const tdcSpot = S => { if (S.tdcAt) return S.tdcAt; const g = S.tdc && onGlass(S, tdcPlace(S)); return g && { x: g.x, y: g.y }; };
function tdcFrame(S, real) {
  const at = S.tdcAt; if (!at) return; const g = onGlass(S, him(S)); if (!g || S.soi !== 'hud') { S.tdcAt = null; return; }
  const x = g.x - at.x, y = g.y - at.y, d = Math.hypot(x, y), k = Math.min(1, 3.6 * real / Math.max(1e-6, d)); if (d < .03) { S.tdc = { ...placeOf(S, him(S)), id: S.strike.at }; S.tdcAt = null; return; } S.tdcAt = { x: at.x + x * k, y: at.y + y * k };
}
/* with the steerpoint as the SPI it has to be the right one of them */
const byPoint = S => !!computed(S) && ['STPT', 'MARK'].includes(computed(S).ccrp.by);
export const spiRight = S => byPoint(S) ? S.spi === 'STPT' && rightPoint(S) && (computed(S).ccrp.by === 'STPT' || goodMark(S)) : computed(S).ccrp.by === 'TDC' ? S.spi === 'TDC' && !!S.tdc && S.tdc.id === S.strike.at && !S.tdcAt : S.spi === 'TGP' && podLocked(S);
/* He is where the pod cannot look, with the nose far down or a wing in the way, and it has lost him: no cross can be brought on to him then, whoever the SPI is. The stick stays with the student, and the world does not slow down */
export const unseen = S => !!computed(S) && computed(S).ccrp.by === 'TGP' && !podLocked(S) && podBlind(S);
/* he has gone by, or you are about to be put back to the start, where it has him again */
const goneBy = S => ['up', 'start'].includes(legOf(S));
export const unseenSays = S => goneBy(S) ? drill(S).says.again : 'He is out of sight of the pod: nose up, and wings level.';
/* that, or the run at one who drives is over: nothing is asked for before it can have him again */
const passes = S => unseen(S) || !!him(S).v && S.spi === 'TGP' && goneBy(S);
/* for the need list */
export function spiNeed(S) {
  if (!computed(S) || spiRight(S) || passes(S)) return ''; if (byPoint(S)) return pointNeed(S) || (S.spi !== 'STPT' ? 'tms' : ''); if (computed(S).ccrp.by === 'TGP') return !podLooks(S) || S.tgp.hand ? '' : podFinds(S) || 'tms';
  return S.soi !== 'hud' ? 'coolieHat' : S.tdcAt ? '' : S.tdc && S.tdc.id === S.strike.at ? 'tms' : reach(S) ? '' : 'slew';
}

/* ---------------- the marks ---------------- */
export const RING = 1.43;
const UNDER = 5.8, TOP = 1, LEFT = 3.3;                                       // the ring hangs so far under the velocity vector (page 329); the line stays on the glass, however far to the side he is (page 261)
/* how high the cue stands over the dot, by the seconds that are left: pages 264 and 329 */
const FALLS = [[0, 0], [2, 2], [3, 4.2], [5, 6.7], [6, 9]];
const high = t => { if (t <= 0) return t; for (let i = 1; i < FALLS.length; i++) { const [a, u] = FALLS[i - 1], [b, v] = FALLS[i]; if (t <= b) return u + (v - u) * (t - a) / (b - a); } return 9; };
const goes = S => { const P = S.pro.cur, k = computed(S).drop.kind; if (!P) return { kind: k, n: 1 }; const { n, pair } = salvo(P); return { kind: k, n, ...(pair ? { pair: 16 } : {}), ...(n > 1 ? { gap: P.ft } : {}), ...(laser(S) ? { code: bombCode(S) } : {}) }; };
/* How far it flies and how long it falls, from here on this path: a bomb that brakes is a long sum, and level it is the same from one moment to the next */
const FALLEN = new Map();
function falls(S, kind, u) {
  const h = Math.round((S.air.alt - u) / 10) * 10, v = Math.round(speedOf(S)), p = Math.round(pathOf(S) * 5) / 5, key = [kind, h, v, p].join(); let f = FALLEN.get(key);
  if (f === undefined) { if (FALLEN.size > 400) FALLEN.clear(); f = h > 0 ? fallFrom(kind, h, v, p) : null; FALLEN.set(key, f); } return f;
}
/* where a heading over the ground and an angle up or down stand on the glass, null behind you */
const spot = (S, hdg, el) => { const h = hdg * RAD, e = el * RAD, g = glassOf(S, [Math.cos(e) * Math.cos(h), Math.cos(e) * Math.sin(h), Math.sin(e)]); return g.z > .2 ? g : null; };
/* { ring, off: degrees from the ring to the line, right is more than nought; line(y), t: seconds until they go, below nought: too late, null: never on this path; fall s, slant ft, least ft } */
export function marks(S) {
  const w = spiPlace(S), o = goes(S), to = gps(S), f = to ? null : falls(S, o.kind, w.u), course = S.air.hdg + (S.strike.me.drift || 0), r = range(S, w), side = off180(r.brg - course), ahead = r.x * Math.cos(side * RAD);
  const b = S.air.bank * RAD, y0 = pathOf(S) - S.air.pitch, hangs = to ? 0 : UNDER, ring = { x: hangs * Math.sin(b), y: y0 / Math.max(.4, Math.cos(b)) - hangs * Math.cos(b) };                                 // without a ring it is the velocity vector that has to be on the line
  const P = Math.abs(side) < 50 && [spot(S, course + side, pathOf(S) + 4), spot(S, course + side, pathOf(S) - 12)], two = P && P[0] && P[1], slope = two ? (P[0].x - P[1].x) / (P[0].y - P[1].y) : -Math.tan(b), x = two ? P[1].x + (ring.y - P[1].y) * slope : side < 0 ? -99 : 99;
  /* The line of the ring lies across the horizon and leans with you (pages 264 and 329); that of what flies by itself stands upright on the glass, however you bank (298 and 368) */
  const lean = to ? 0 : slope, off = x - ring.x, at = clamp(off, -LEFT, LEFT), gap = o.gap ? o.gap * (Math.ceil(o.n / (o.pair ? 2 : 1)) - 1) / 2 : 0;
  /* The triangle, `minimum range` in the guide: in its pictures with this bomb it stands a little under the slant range at which they go, and with the laser-guided one at 12 o'clock. How the jet works it out it does not say */
  return { ring, off, line: y => ({ x: ring.x + at + (y - ring.y) * lean, y }), t: to ? toRange(S) : f ? (ahead - f.x - gap) / (speedOf(S) * Math.cos(pathOf(S) * RAD)) : null, fall: to ? toTarget(S) : f ? f.t : 0, slant: r.slant, least: f && o.kind !== 'gbu12' ? Math.hypot(S.air.alt - w.u, .8 * f.x) : 0 };
}
/* the line is near enough to the ring for what is chosen: 5 MIL over the dot, 3/9 through the ring. In here the first is a little wider */
const lined = (S, k = 1) => Math.abs(marks(S).off) < computed(S).ccrp.off * k;
const secs = S => marks(S).t;
/* By him, not by the place the SPI is at, as long as that is another one: or he who reads slowly is told that he is past somebody who is still ahead */
const shutNow = S => gps(S) && shut(S);
const passed = S => past(S, spiRight(S) ? undefined : placeOf(S, him(S)));
/* { ring, line, asl, cue, bar, tri, tof } for combiner.js, plain numbers */
const SHOWS = 20;
export function ccrpSight(S) {
  const Q = computed(S), P = S.pro && S.pro.cur; if (!Q || !P || S.mode !== 'ccrp' || WEAPONS[P.name].store !== Q.drop.store || gps(S)) return null;
  const m = marks(S), dot = p => ({ x: r2(p.x), y: r2(p.y) }), t = m.t, y = t === null ? 9 : high(t), top = Math.min(3, m.ring.y + Math.max(0, y) + 1.4);
  return { ring: dot(m.ring), asl: [dot(m.line(top)), dot(m.line(-15.4))], cue: t === null || t < -4 || t < 0 && S.tac.let === null ? null : { ...dot(m.line(m.ring.y + y)), s: t > SHOWS ? '' : String(Math.max(0, Math.round(t))), x_: t <= 6 && t > 0 && Math.abs(m.off) > Q.ccrp.off ? 1 : 0 }, bar: r2(Math.min(12000, m.slant)), tri: r2(Math.min(12000, m.least)), tof: Math.ceil(m.fall - .05), side: Math.abs(m.off) < Q.ccrp.off ? 0 : Math.sign(m.off) };
}
/* and for what finds its own way: the bracket of jdam.js, and the line through him, from over the gun cross down to the foot of the glass */
export const line = S => { const m = marks(S), o = computed(S).ccrp.off, dot = p => ({ x: r2(p.x), y: r2(p.y) }); return { asl: [dot(m.line(1.4)), dot(m.line(-15.4))], side: Math.abs(m.off) < o ? 0 : Math.sign(m.off) }; };
export const dlz = S => { const P = S.pro && S.pro.cur; return !gps(S) || !P || S.mode !== 'ccrp' || WEAPONS[P.name].store !== computed(S).drop.store || leftOf(S) < 1 ? null : bracket(S); };
/* the TDC once it has left the velocity vector, and the diamond of the pod */
export function sensorMarks(S) {
  if (!computed(S) && !S.mav) return {}; const d = {}, g = tdcSpot(S), p = podPlace(S), c = p && onGlass(S, p), inside = o => o && Math.abs(o.x) < 8.4 && o.y > -15.4 && o.y < 3.4;
  if (inside(g)) d.tdc = { x: r2(g.x), y: r2(g.y), spi: S.spi === 'TDC' ? 1 : 0 }; else if (S.tdc) d.tdc = { off: 1 };
  if (inside(c)) d.pod = { x: r2(c.x), y: r2(c.y), spi: S.spi === 'TGP' ? 1 : 0, box: S.tgp.slaved && S.spi === 'TGP' ? 1 : 0 }; return d;
}
/* seconds until it hits, null when nothing is on its way */
export const toHit = S => { const f = falling(S); return !f ? null : beams(S) ? Math.max(.5, S.tac.eta - f.t) : f.T ? Math.max(0, f.T - f.t) : f.end ? f.end.t - f.t : fallTime(Math.max(0, f.p[2] - placeOf(S, him(S)).u), f.v[2]); };
/* the clock of the pod's page: how long it would fall, and once it has gone, until it hits. Pages 262, 299 and 328. With the rockets it goes on saying how long the next ones would fly, pages 380 and 381, and until the HUD computes that there is none: 376 to 378. With the GBU-54 there is none before it has gone: 365 to 368 */
export const podClock = S => { const t = toHit(S); if (t === null && !burnt(S) && computed(S)?.drop.kind === 'gbu54') return { gone: false, fall: null, none: true }; if (beams(S)) { const f = S.mode === 'ccip' && ring(S)?.t || null; return { gone: false, fall: f, none: !f }; } return { gone: t !== null || burnt(S) > 0, fall: t ?? (burnt(S) ? 0 : computed(S) && S.pro && S.pro.cur && S.mode === 'ccrp' ? marks(S).fall : null) }; };

/* ---------------- the red button ---------------- */
/* what is still missing, by the need that asks for it, for a press that nothing else has an answer to */
const lacks = S => ({
  lz: 'Not yet: LASER ARM is not at ARM.', beam: `Not yet: the pod fires with code ${S.tgp?.code}, and the bomb looks for ${bombCode(S)}.`, bomb: `Not yet: the bomb looks for laser code ${bombCode(S)}, and it is to be ${computed(S).code}.`, latch: 'Not yet: LATCH is OFF on the control page of the pod.', main: 'Not yet: the control page of the pod is still up. RTN brings back the picture.',
  slave: 'Not yet: the sensors are not slaved to the SPI. China hat FORWARD, HELD.', pod: 'Not yet: the pod is not the sensor of interest, or does not look.', hof: 'Not yet: the height of function is not 2,200 ft on both.',
}[runAsks(S)[1]] || 'Not yet: not everything is ready.');
export function hold(sim) {
  if (beams(sim.S)) return fires(sim); const S = sim.S, Q = computed(S), P = S.pro.cur, who = nameHim(S), plain = !laser(S);
  const why = refuse(S, [[hudOn(S) && S.sw.iffcc === 'on', 'Nothing goes: IFFCC is not at ON, and nobody works out when to let go.'], [armed(S), 'Nothing goes: MASTER ARM is not at ARM.'], [S.mode !== 'nav', 'Nothing goes: in NAV the weapons are off.'],
    [S.mode === 'ccrp', `Nothing goes: the HUD is in ${S.mode.toUpperCase()}. This one is flown in CCRP.`], [P, 'Nothing goes: WPNS OFF. Nothing is chosen.'], [P && WEAPONS[P.name].store === Q.drop.store, `Not with ${P ? nameOf(P) : ''}: this one is for the ${Q.drop.store}.`],
    [!P || !plain || P.fuze !== 'N', 'Not with the fuze at N: the ballutes would stay shut, and they would fall like plain bombs. In here it has to be N/T.'], [loaded(S), 'Not yet: the profile is not as this one wants it. Look at the stores page.'], [!busy(S), 'It is on its way to him already.'], [him(S).gone === null, 'He burns already.'], [leftOf(S) > 0, 'Nothing is left on that station.'],
    [byPoint(S) || S.spi !== 'STPT', `The SPI is still the steerpoint: ${plain && !gps(S) ? 'they' : 'it'} would go there, and not at the ${who}.`], [!byPoint(S) || S.spi === 'STPT', 'The SPI is not the steerpoint: TMS AFT, held.'], [spiRight(S), byPoint(S) ? 'The steerpoint is another one: its number stands at the right of the HUD.' : `The SPI is not on the ${who}.`], [!runNeeds(S), lacks(S)], [['aim', 'hold'].includes(legOf(S)), 'Not yet: you are not on the way in to him.'], [gps(S) ? !past(S) : secs(S) === null || secs(S) > -.5, gps(S) ? 'Too close now: the caret is at the foot of the bracket.' : 'Too late: the cue has gone through the ring.']]);
  if (why) return no(sim, why); S.hold = true; S.strike.given = 0; return true;
}
function forget(S, words) { S.hold = false; if (words) again(S, words); }

/* under the nose already, and the TDC not on him: from here it cannot be brought there any more */
const lost = S => computed(S).ccrp.by === 'TDC' && !S.tdc && !S.tdcAt && reach(S) === 'off';

/* ---------------- how fast the world goes ---------------- never so slow that it hangs: with the nose off the line it is always fast enough to get back on it */
const LASE = 8.4;
export const calmOf = S => 1 / (1 + S.tac.tries * .8);
function pace(S, Q, leg, ready) {
  const T = S.tac, C = Q.ccrp, t = toHit(S), calm = 1 / (1 + T.tries * .8);
  if (t !== null) { if (S.strike.now - T.let < 4) return 1; if (laser(S) && gps(S)) return !lased(S) ? t > 2 ? .5 : 1 : t > 4 ? 1.4 : 1; if (!laser(S)) return opens(S) ? .8 : t > 3 ? clamp(t / 3, 2, 6) : 1; return !firing(S) ? t > LASE + 2 ? 1.6 : t > LASE ? 1 : t > 6.2 ? .1 * calm : 1 : t > 4 ? 1.4 : 1; }
  /* Not everything is right yet: slower the nearer he is, and he stays far enough out for all that is still to do. But if he is under the nose already, and has to be found with the TDC, it goes on: round again */
  /* one who drives is neither chased with the cross nor put under POINT while the world is in a hurry */
  if (['level', 'aim', 'hold'].includes(leg) && unseen(S)) return 1;
  if (['level', 'aim', 'hold'].includes(leg) && !ready) return lost(S) ? 3 : clamp((range(S, him(S)).nm - C.near + .4) / 2, .01, !him(S).v || podLocked(S) ? 1 : S.tgp.hand ? .3 : crossOn(S) ? .5 : 1) * (!need(S, Q.sets) && !podWarming(S) && range(S, him(S)).nm > C.near + 1.6 && !(him(S).v && podLooks(S) && !podLocked(S) && (S.tgp.hand || crossOn(S))) ? 8 : 1);
  if (leg === 'aim' || leg === 'hold') {
    if (gps(S)) return drawsNear(S, marks(S).off, T.steady);
    const g = secs(S); if (ready && Math.abs(marks(S).off) > .6) return g !== null && g < 12 ? .6 : 1; if (g === null) return 1;
    if (S.hold) return g > 8 ? 2.2 : g > .3 ? .8 : 1;
    return T.steady > 4 && g > 18 ? clamp(g / 5, 3, 9) : g > 9 ? 1.7 : g > 6.5 ? 1.1 : g > 3 ? .5 : g > .9 ? .16 * calm : g > -.1 ? .06 * calm : 1;
  }
  if (leg === 'back') return 4; return leg === 'away' && !burnt(S) ? 2 : 1;
}

/* ---------------- a moment of it ---------------- */
const LEGS = { start: 'wheel', level: 'wheel', wait: 'wheel', roll: 'in', aim: 'dive', hold: 'dive', up: 'up', back: 'wheel', away: 'wheel' }, MERGE = 5;
export function ccrpStart(S) { Object.assign(S.tac, { turn: 0, steady: 0 }); Object.assign(S, { tdc: null, tdcAt: null, hat: null }); const at = computed(S).tdc; if (at) { S.tdc = { n: at[0], e: at[1], u: at[2] }; S.spi = 'TDC'; } }
export const ready = S => !runNeeds(S) && spiRight(S) && !podWarming(S);
export function ccrpFlies(sim, dt, real) {
  if (beams(sim.S)) return beamFlies(sim, dt, real);
  const S = sim.S, Q = computed(S), C = Q.ccrp, K = S.strike, T = S.tac, F = S.fight, R0 = legOf(S), ok = ready(S), o = him(S), h = Q.plan.hdg * RAD;
  /* a new run finds one who drives where he set off, or he would be off his road some day. And if the pod has lost him as he went by behind you, it has him again */
  if (R0 === 'start' && o.home && o.gone === null) { [o.n, o.e] = o.home; if (S.spi === 'TGP') podHolds(S); }
  if (dt > 0) K.pace = pace(S, Q, R0, ok);
  const aims = R0 === 'aim', hands = F.stick.idle < LET_GO; if (R0 === 'start' && T.runs) { T.turn = C.turn; T.steady = 0; T.tries = Math.min(4, T.tries + 1); }                    // whoever has let a run go by gets longer for the last moment of the next
  if (aims && ok) { if (hands) T.turn = 99; else T.turn += real; T.steady = lined(S, .6) ? T.steady + real : 0; }
  const s = clamp((T.turn - C.turn) / MERGE, 0, 1), left = C.beside * (1 - s * s * (3 - 2 * s)), at = left && o.gone === null ? { at: { n: o.n + left * Math.sin(h), e: o.e - left * Math.cos(h) }, what: nameHim(S) } : {}, over = o.gone === null && !busy(S);
  const R = run(S, dt, { ...Q.plan, ...at, ...(aims ? gentle(S, Q.plan.alt) : {}), from: R0 === 'level' && ok ? 99 : C.near, dist: C.start[T.runs ? 1 : 0] - C.near, hand: (ok || unseen(S)) && over && aims ? 3.4 : 0, side: 60, ...(C.away ? { veer: C.away, climb: 3, g: 1.8, hold: 3.5 } : {}) }, real);
  T.leg = LEGS[R.leg] || 'wheel'; if (R.leg === 'aim') T.runs = true; if (S.hold && !['aim', 'hold'].includes(R.leg)) S.hold = false;
}
/* whose the SPI is only holds as long as that one has a place */
function spiKept(S) { if (S.spi === 'TDC' && !S.tdc || S.spi === 'TGP' && !podPlace(S)) S.spi = 'STPT'; if (S.tgp && S.spi !== 'TGP' && !(S.pts && S.spi === 'STPT')) S.tgp.slaved = false; }
export function ccrpGoes(sim, dt, real) {
  const S = sim.S, K = S.strike, T = S.tac, leg = legOf(S), over = him(S).gone === null;
  if (S.hold && S.sw.weaponRelease !== 'in') { S.hold = false; if (!busy(S) && over) no(sim, 'You let go of the button before they had gone. Press it again and hold it.'); }
  if (S.hold) {
    const why = !armed(S) ? 'MASTER ARM is not at ARM any more' : S.mode !== 'ccrp' ? 'the HUD is not in CCRP any more' : !hudOn(S) || S.sw.iffcc !== 'on' ? 'IFFCC is not at ON any more' : !loaded(S) ? 'the profile is another one now' : !spiRight(S) ? `the SPI is not on the ${nameHim(S)} any more` : '';
    if (why) { S.hold = false; no(sim, `Nothing falls: ${why}.`); }
    else { const o = { ...goes(S), ...(gps(S) ? how(S) : {}) }, q = secs(S) < 3 && release(S, dt, lined(S) && !shutNow(S), { ...o, aim: S.strike.at }); if (q && q.went) { takes(S, o.n); T.let = K.now; S.hold = false; } }
  }
  /* it has gone by, and nothing has left */
  if (leg === 'aim' && over && !busy(S) && !K.run.fired) { const t = secs(S); if (gps(S)) { if (passed(S)) forget(S, `${!ready(S) ? `You are past the ${nameHim(S)}, and not everything was ready` : `Too close: the caret has gone through the foot of the bracket, and ${!lined(S) ? 'the line was not on the velocity vector' : shutNow(S) ? 'in a dive nothing goes' : 'the button was not held'}`}. You start the run again.`); } else if (t !== null && t < -1.2) { const off = !lined(S); forget(S, `${!ready(S) ? `You are past the ${nameHim(S)}, and not everything was ready` : off ? 'Nothing fell: the line was beside the ring as the cue came down' : S.hold ? 'Nothing fell' : 'The cue has gone through the ring, and the button was not held'}. You start the run again.`); } }
  T.empty = !busy(S) && loaded(S) && leftOf(S) < goes(S).n && over ? (T.empty || 0) + real : 0; if (T.empty > 3) { T.empty = 0; rearm(S); sim.emit('Not enough of them are left. In here you get new ones.', 'warn'); }
  tell(sim);
}
export function ccrpTick(sim, dt, real) { ccrpFlies(sim, dt, real); groundTick(sim.S, dt, real); podFrame(sim.S, dt, real); tdcFrame(sim.S, real); spiKept(sim.S); if (beams(sim.S)) beamGoes(sim, real); else ccrpGoes(sim, dt, real); }

/* ---------------- what the steps ask ---------------- */
/* on its way. What nobody steers has to come down near enough as well */
export const sure = S => burnt(S) > 0 || !!computed(S) && (laser(S) || gps(S) ? busy(S) : sentOff(S));
const guided = S => need(S, 'lz pod spi beam latch') || (!firing(S) && !podWarming(S) && !S.tgp.hand && !unseen(S) && (gps(S) || beams(S) || toHit(S) < LASE) ? 'laser' : '');
/* the pod has the laser on him, while the bomb is falling */
export const lased = S => burnt(S) > 0 || !!falling(S) && firing(S) && S.strike.laser.on && podLocked(S);
/* for the steps, `first`. k: 'line' and 'hold' only the switches; 'cue' whoever has skipped the button is led back to it; 'lase' and 'hit' the same, and to the laser */
export function asks(S, k) {
  if (burnt(S)) return ''; if (sure(S)) return laser(S) && (k === 'lase' || k === 'hit') ? guided(S) : ''; if (busy(S)) return '';
  return runNeeds(S) || (k === 'line' || k === 'hold' || k === 'range' || S.hold || holds(S, 'hold') ? '' : 'weaponRelease');
}
/* he is still being found with the pod, for the markpoint */
const podding = S => computed(S).ccrp.by === 'MARK' && !goodMark(S);
/* the word on that switch */
export const asksWay = (S, k = '') => (sure(S) ? wordFor(S, asks(S, k), '') : wordFor(S, ...runAsks(S))) || 'PICKLE';
/* the same for a step with a list of its own needs, and `word` for its own switch */
export const listWay = (S, list, word = '') => wordFor(S, ...asker(S, list)) || word;
/* id: the switch; by: the need that asks for it, for the coolie hat goes UP for the stores page and RIGHT for the pod */
function wordFor(S, id, by) {
  if (!id) return ''; const w = turnOf(S, id, by); if (w) return w; if (by === 'slave') return 'FORWARD, HELD'; if (id === 'steerPt') return byPoint(S) && computed(S).ccrp.by === 'MARK' ? 'MARK' : 'MISSION'; if (id === 'tms' && byPoint(S)) return !podding(S) ? 'AFT, HELD' : podLocked(S) ? 'RIGHT' : 'FORWARD'; if (id === 'tms') return podLooks(S) && podFinds(S) === 'tms' ? 'FORWARD' : 'FORWARD, HELD'; if (byPoint(S) && id === 'coolieHat') return podding(S) ? 'RIGHT, HELD' : 'UP'; if (S.pts && id === 'dms' && S.soi === 'hud' && pointNeed(S) === 'dms') return 'UP'; const own = { chinaHat: 'FORWARD', laser: S.pts && goodMark(S) ? 'LASER OFF' : 'LASER ON', slew: 'SLEW', tgpPwr: 'ON' }[id]; if (own) return own;
  return id === 'coolieHat' && S.tgp ? podWay(S) : id === 'dms' ? 'UP' : '';
}
/* he can be found now: near enough for the TDC, and the switches before that are right */
export const found = S => spiRight(S) || !!S.tdc && !S.tdcAt && S.tdc.id === S.strike.at;
export const podOn = S => podLooks(S) && crossOn(S);
export const onLine = S => sure(S) || S.hold || S.tac.leg === 'dive' && ready(S) && lined(S, .6) && S.tac.steady > .6;
export const heldNow = S => S.hold || sure(S);
export const dropped = S => burnt(S) > 0 || sure(S) && settled(S);
/* the words while there is nothing to press. k: 'far' for the TDC, 'warm', 'slew' it is moving, 'line', 'hold', 'cue', 'lase', 'hit' */
export function holds(S, k) {
  const T = S.tac, Q = drill(S), says = Q.says, dark = burnt(S) || ['warm', 'slew'].includes(k) ? '' : wakes(S, k === 'far' ? need(S, Q.sets) : asks(S, k)); if (dark) return dark; if (burnt(S)) return k === 'hit' && !gone(S) ? `The ${nameHim(S)} burns.` : '';
  if (k === 'warm') return podWarming(S) ? `Warming up: ${Math.ceil(S.tgp.cold)} s. In DCS it takes 2 minutes.` : '';
  if (k === 'slew') return S.tdcAt ? 'The square goes to him.' : S.tgp && S.tgp.hand ? 'The cross goes to him.' : '';
  if (k === 'far') { if (S.tdcAt) return 'The square goes to him.'; if (found(S) || need(S, Q.sets)) return ''; const r = reach(S); const nm = range(S, him(S)).nm; return r === 'far' || nm > SEEN ? `Still ${nm.toFixed(0)} miles, and too small to see. The TDC finds ground from 13.` : r ? 'He is under the nose already. You start the run again in a moment.' : ''; }
  if (sure(S) && laser(S) && (k === 'lase' || k === 'hit') && !asks(S, k) && (S.tgp.hand || podWarming(S) || unseen(S))) return unseen(S) ? 'He is out of sight of the pod.' : holds(S, S.tgp.hand ? 'slew' : 'warm');
  if (beams(S) && !(podWarming(S) || S.tgp.hand)) return beamSays(S, k); if (sure(S)) { const t = toHit(S); if (asks(S, k)) return ''; if (k === 'line' || k === 'hold' || k === 'range') return ''; if (k === 'cue') return settled(S) ? '' : laser(S) || gps(S) ? 'There it goes.' : 'There they go.'; if (k === 'lase') return lased(S) || t === null ? '' : `On its way: ${Math.ceil(t)} s.${gps(S) ? '' : ' The laser goes on at 8.'}`; return t === null && busy(S) ? 'There it goes.' : gps(S) ? onWay(S) : t === null ? 'It has come down.' : `On ${laser(S) ? 'its' : 'their'} way: ${Math.ceil(t)} s.`; }
  /* with some of them still on the racks nobody knows yet where they come down */
  if (busy(S)) return S.strike.queue.length ? 'There they go.' : 'They fall, but not on him.'; if (runNeeds(S)) return ''; if (podWarming(S)) return holds(S, 'warm'); if (S.tdcAt || S.tgp && S.tgp.hand) return holds(S, 'slew');
  if (!ready(S)) return passes(S) ? unseenSays(S) : reach(S) && Q.ccrp.by === 'TDC' ? holds(S, 'far') : ''; if (T.leg !== 'dive') return T.leg === 'up' ? says.again : T.runs ? says.back : 'On the way to him.'; if (legOf(S) === 'start') return says.back;
  if (gps(S)) { const w = reachWords(S, k, marks(S).off); return w || (k === 'line' && !onLine(S) ? 'Keep it there.' : ''); }
  const m = marks(S), side = m.off > 0 ? 'right' : 'left'; if (Math.abs(m.off) > Q.ccrp.off * (k === 'line' ? .6 : 1)) return `The line is to the ${side} of the ring: turn ${side}.`; if (k === 'line') return onLine(S) ? '' : 'Keep it there.'; if (m.t === null) return 'Fly level.';
  if (S.hold) return k === 'hold' ? '' : `Keep holding: ${Math.max(0, Math.round(m.t))} s.`; return m.t > 6.8 ? `The cue is still at the top: ${Math.round(m.t)} s.` : '';
}
/* The same for the steps in between, where `id` is what the step's own `first` names: nothing is asked for while a screen starts up, and with k 'pod' while the cross of the pod or the square of the TDC is on its way, or the pod warms up, or cannot see him; 'eyes' only while it warms up */
export const rests = (S, id, k = '') => id ? wakes(S, id) : k.includes('eyes') && !sure(S) && holds(S, 'warm') || (k.includes('pod') && !goodMark(S) ? holds(S, 'warm') || holds(S, 'slew') || (podBlind(S) && !podLocked(S) ? unseenSays(S) : '') : '');
