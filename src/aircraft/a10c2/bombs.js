/* ============================================================
   A-10C II WARTHOG · WHAT IS LET GO WITH THE RED BUTTON
   The drills with bombs and rockets in CCIP (those in CCRP are ccrp.js, and it takes from here what is alike): who flies you to him, what the HUD has to say about it, what a press on the weapon release button does, and what the steps of the sheet ask. The table of the drills is RUNS in
   plans.js (those with `drop`), the pages of the DSMS are dsms.js, the menu with CCIP CONSENT OPT is iffcc.js, the gun is strike.js. S.strike is kit/ground.js. From Chuck's A-10C guide, pages 236 and 239-273.

   CONSENT OFF, MAN REL on the HUD: what is chosen falls at the press, where the ring is. CONSENT 3/9: the press marks the ground under the dot of the dashed ring, and for as long as the button is held the computer has the bombs:
   they go by themselves when the small circle, the solution cue, comes down through the ring.

   S.tac.leg    as in strike.js: wheel on the way, in: nose down, dive: the nose is yours, up: pulling off
   S.tac.post   null, or the place that has been marked, { n, e, u }, for as long as the button is held
   S.tac.let    S.strike.now at which something went, null before
   S.tac.empty  seconds since the racks were empty
   S.hold       the button is held for the computer: desk.js

   ALL PLACES ON THE GLASS in degrees of the gun cross, x right and y up.
   ============================================================ */
import { again, drop, fallFrom, find, FT, glassOf, groundTick, impact, offFrom, pathOf, placeOf, RAD, range, refuse, release, run, sinks, solve, speedOf, tell, under } from '../kit/ground.js';
import { bombMarks } from '../kit/sensors.js';
import { ccrpTick, hold } from './ccrp.js';
import { asker, need } from './combat.js';
import { wakes } from './desk.js';
import { leftOf, loaded, nameOf, rearm, salvo, stationWords, storesAt, storesFirst as nextPress, storesTurn, takes } from './dsms.js';
import { menuNeed, menuWay } from './iffcc.js';
import { APKWS, WEAPONS } from './plans.js';
import { beams } from './apkws.js';
import { burnt, drill, runAsks, runNeeds } from './strike.js';
import { armed, hudOn, radAlt } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const dropping = S => { const Q = drill(S); return Q && Q.drop ? Q : null; };
/* how far under the gun cross the glass ends: there the ring is held as long as the true place is further down. Pages 253 and 254 */
export const FLOOR = 15.2, RING = 1.43;
const kind = S => dropping(S).drop.kind, rocket = S => ['hydra', 'apkws'].includes(kind(S));
/* for the sums of kit/ground.js */
const falls = S => kind(S) === 'apkws' ? APKWS : kind(S);
const held = S => S.iff.consent !== 'OFF';
const him = S => find(S, S.strike.at);
/* how they go: with the profile that is chosen, or one alone if there is none any more */
export const goes = S => { const P = S.pro.cur; if (!P) return { kind: kind(S), n: 1 }; const { n, pair } = salvo(P); return { kind: kind(S), n, ...(pair ? { pair: 16 } : {}), ...(rocket(S) || n < 3 && pair ? { every: .12 } : { gap: P.ft }) }; };
const legOf = S => S.strike.run ? S.strike.run.leg : 'start';
const falling = S => S.strike.falling.some(f => f.over === null) || S.strike.queue.length > 0;

/* ---------------- where they would come down ---------------- */
/* the ring: { x, y, clamped, far ft }, and the ground under its dot. The dashed one is held where the glass ends */
export function ring(S) {
  const m = bombMarks(S, falls(S), him(S) && placeOf(S, him(S)), { floor: FLOOR }), p = m.shown; if (!p) return null;
  const f = impact(S, falls(S)); return { x: p.x, y: p.y, clamped: m.held, far: f ? f.slant : 9e9, t: f ? f.t : 0, ground: under(S, p.x, p.y) };
}
/* how that place lies to him: { d: feet from his edge, long: beyond him, right }. With the dashed ring it is the ground under its dot */
function lies(S, o = him(S)) {
  const g = held(S) ? (ring(S) || {}).ground : impact(S, kind(S)); if (!g || !o) return null;
  const h = (S.air.hdg + (S.strike.me.drift || 0)) * RAD, a = g.n - o.n, b = g.e - o.e; return { d: offFrom(o, g.n, g.e), long: a * Math.cos(h) + b * Math.sin(h), right: b * Math.cos(h) - a * Math.sin(h) };
}
const NEAR = 260, EASY = { mk82: 45, hydra: 40 };                                          // ft from him at which it is time
/* the dot is on him */
export const dotOn = S => { const q = lies(S); return !!q && q.d < (held(S) ? NEAR : EASY[kind(S)]) && legOf(S) === 'aim'; };

/* ---------------- the red button ---------------- */
export function pickle(sim) {
  if (dropping(sim.S).ccrp) return hold(sim); const S = sim.S, Q = dropping(S), P = S.pro.cur, leg = legOf(S), want = Q.drop.consent;
  const why = refuse(S, [[hudOn(S) && S.sw.iffcc === 'on', 'Nothing goes: IFFCC is not at ON, and nobody works out where they would fall.'], [armed(S), 'Nothing goes: MASTER ARM is not at ARM.'],
    [S.mode !== 'nav', 'Nothing goes: in NAV the weapons are off.'], [S.mode === 'ccip', `Nothing goes: the HUD is in ${S.mode === 'guns' ? 'GUNS' : 'CCRP'}. This one is flown in CCIP.`],
    [P, 'Nothing goes: WPNS OFF. No profile is chosen.'], [P && WEAPONS[P.name].store === Q.drop.store, `Not with ${P ? nameOf(P) : ''}: this one is for the ${Q.drop.store}.`],
    [S.iff.consent === want, want === 'OFF' ? `Nothing goes at once: the HUD says ${S.iff.consent}, and not MAN REL. CCIP CONSENT OPT has to be at OFF.` : `The HUD says ${S.iff.consent === 'OFF' ? 'MAN REL: they would go at once, and fall short' : S.iff.consent}. CCIP CONSENT OPT has to be at 3/9.`],
    [!falling(S), 'They are on their way to him already.'], [him(S).gone === null, 'He burns already.'], [leftOf(S) > 0, 'Nothing is left on that station.'],
    [leg === 'aim' || leg === 'hold', 'Not yet: he is not under you. Wait until the nose is down.']]);
  if (why) return no(sim, why);
  if (want === 'OFF') { const o = goes(S); drop(S, o); takes(S, o.n); S.tac.let = S.strike.now; return true; }
  const g = ring(S)?.ground; if (!g) return no(sim, 'There is no ground under the ring.');
  /* near enough, and it is him who is meant. Anywhere else the computer would take that ground, and a whole run would be for nothing: in here it is wiped at once */
  const q = lies(S); if (q.d >= NEAR) return no(sim, `You have marked the ground ${words(q)} the ${nameHim(S)}. In here that is wiped: press when the dot is on him.`);
  S.tac.post = placeOf(S, him(S)); S.tac.flat = Math.max(2500, S.air.alt - S.tac.post.u - 200); S.hold = true; return true;
}
/* let go of the button: the place is forgotten */
function forget(S, words) { S.tac.post = null; S.hold = false; if (words) again(S, words); }

/* ---------------- how fast the world goes ---------------- never so slow that it hangs: whatever is wrong, the dive goes on, and so does the turn back */
function pace(S, Q, leg, ready) {
  const calm = 1 / (1 + S.tac.tries * .8);                                    // whoever has let a run go by gets longer for the last moment of the next
  if (leg === 'aim') {
    if (S.tac.post) { const t = left(S); return t !== null && t < 3 ? .6 : .85; }
    const q = lies(S); if (!q) return 1; if (!ready) return .5;
    if (rocket(S)) { const r = range(S, him(S)).nm; return Math.abs(q.right) > 700 ? 1 : r < Q.fire && r > .7 ? .13 * calm : r < Q.fire + .25 && r > .7 ? .5 : 1; }
    /* seconds until the dot is on him */
    const t = -q.long / (held(S) ? 450 : 420); return Math.abs(q.right) > 700 || t < (held(S) ? -.6 : -.32) ? 1 : t < .2 ? (held(S) ? .08 : .055) * calm : t < 1.6 ? .3 : t < 5 ? 1 : 1.6;
  }
  if (leg === 'back') return 4; if (leg === 'wait') return ready ? 3 : 1; if (leg === 'level') return ready ? 2.2 : 1;
  if (falling(S) && S.strike.now - S.tac.let > 4) { const f = S.strike.falling.find(q => q.over === null); return f && f.end && f.end.t - f.t < 2 ? 1 : 1.8; }
  return leg === 'away' && !burnt(S) ? 2 : 1;
}
/* seconds until the computer lets go, null: never on this way */
const left = S => { const q = solve(S, kind(S), S.tac.post, goes(S)); return q ? q.t : null; };
/* the line of the computer is too far beside the ring: the cue would not come through it */
function beside(S) { const c = cue(S), p = ring(S); return !c || !p || Math.abs(c.x - p.x) > RING; }

/* ---------------- a moment of it ---------------- */
const LEGS = { start: 'wheel', level: 'wheel', wait: 'wheel', roll: 'in', aim: 'dive', hold: 'dive', up: 'up', back: 'wheel', away: 'wheel' };
const HAND = 3.4;
export function dropFlies(sim, dt, real) {
  const S = sim.S, Q = dropping(S), K = S.strike, T = S.tac, R0 = legOf(S), ready = !runNeeds(S), o = him(S);
  T.ready = ready ? T.ready + dt : 0; K.pace = pace(S, Q, R0, T.ready > 1.5);
  const over = o.gone === null, h = Q.plan.hdg * RAD, far = Q.beyond, plan = Q.hold && (T.post || T.flat !== null && (R0 === 'aim' || R0 === 'hold')) ? { ...Q.hold, alt: T.flat ?? 0, what: nameHim(S) } : { ...Q.plan, ...(far && over ? { at: { n: o.n + far * Math.cos(h), e: o.e + far * Math.sin(h) }, what: nameHim(S) } : {}) };
  const R = run(S, dt, { ...plan, dist: Q.dist[T.runs ? 1 : 0], ready: T.ready > 1.5, hand: HAND }, real);
  if (R0 !== 'start' && legOf(S) === 'start' && over) T.tries = Math.min(4, T.tries + 1);
  T.leg = LEGS[R.leg] || 'wheel'; if (R.leg === 'up') T.runs = true;
  /* with the nose down at a place beyond him nobody waits until you are over that one */
  if (far && R.leg === 'aim' && !T.post && over && !falling(S)) { const q = lies(S); if (q && q.long > 1600 || range(S, o).along < 6000) again(S, 'The ring has gone over him, and nothing was marked. You start the run again.'); }
  if (S.hold && R.leg !== 'aim' && R.leg !== 'hold') forget(S);
}
const nameHim = S => him(S).name || him(S).type;
export function dropGoes(sim, dt, real) {
  const S = sim.S, K = S.strike, T = S.tac;
  if (!T.post && !['aim', 'hold'].includes(legOf(S))) T.flat = null;
  if (S.hold && S.sw.weaponRelease !== 'in') forget(S, 'You let go of the button: the computer forgets him, and nothing falls. You start the run again.');
  else if (S.hold && T.post) {
    const why = !armed(S) ? 'MASTER ARM is not at ARM any more' : S.mode !== 'ccip' ? 'the HUD is not in CCIP any more' : !hudOn(S) || S.sw.iffcc !== 'on' ? 'IFFCC is not at ON any more' : !loaded(S) ? 'the profile is another one now' : !held(S) ? 'CCIP CONSENT OPT is at OFF now' : '';
    if (why) forget(S, `Nothing falls: ${why}. You start the run again.`);
    else {
      const o = { ...goes(S), aim: T.post }, off = beside(S), q = release(S, dt, !off, o);
      if (q && q.went) { takes(S, o.n); T.let = K.now; T.post = null; S.hold = false; }
      else if (q && q.t !== null && q.t < -1.2) forget(S, `Nothing fell: ${off ? 'the line was beside the ring as the cue came down' : 'you are past the point'}. You start the run again.`);
    }
  }
  /* nobody runs out */
  T.empty = !falling(S) && S.pro.cur && WEAPONS[S.pro.cur.name].store === dropping(S).drop.store && leftOf(S) < goes(S).n && !burnt(S) ? (T.empty || 0) + real : 0;
  if (T.empty > 3) { T.empty = 0; rearm(S); sim.emit('Not enough of them are left. In here you get new ones.', 'warn'); }
  tell(sim);
}
const words = q => { const l = Math.abs(q.long), r = Math.abs(q.right), f = v => Math.round(v / 10) * 10 + ' ft'; return l >= r ? `${f(l)} ${q.long < 0 ? 'short of' : 'beyond'}` : `${f(r)} to the ${q.right < 0 ? 'left' : 'right'} of`; };
export const dropTick = (sim, dt, real) => { if (dropping(sim.S).ccrp) return ccrpTick(sim, dt, real); dropFlies(sim, dt, real); groundTick(sim.S, dt, real); dropGoes(sim, dt, real); };

/* ---------------- the marks of the HUD ---------------- plain numbers for combiner.js */
const r2 = v => Math.round(v * 100) / 100, dotOf = p => ({ x: r2(p.x), y: r2(p.y) });
/* The solution cue stands so many degrees over the dot, and comes down through it as the seconds run out: measured on pages 254 and 255 */
const FALLS = 1.25, TOP = 1;
function cue(S) {
  const T = S.tac, p = ring(S), t = left(S), m = bombMarks(S, kind(S), T.post, { floor: FLOOR }); if (!p || !m.steer || !m.steer.top || !m.steer.foot) return null;
  const { top, foot } = m.steer, y = Math.min(TOP, p.y + FALLS * (t ?? 99)), k = (y - foot.y) / (top.y - foot.y); return { x: foot.x + (top.x - foot.x) * k, y, t, foot, top };
}
/* The least height the profile allows, over the ground: MIN ALT, and what the pull-out takes from there. How the jet reckons it the guide does not say */
function lowest(S) { const P = S.pro.cur; return P.min ? P.min + sinks(4, speedOf(S), Math.min(0, pathOf(S))) : 0; }
export function sight(S) {
  const Q = dropping(S), P = S.pro && S.pro.cur; if (!Q || Q.ccrp && !beams(S) || !P || S.mode !== 'ccip' || WEAPONS[P.name].store !== Q.drop.store) return null;
  const R = rocket(S), p = ring(S), path = pathOf(S), T = S.tac, open = held(S) && !R, d = { rkt: R ? 1 : 0, ring: null, dash: 0, line: null, asl: null, cue: null, bar: null, miles: null, left: '', staple: null, tri: null, low: 0, tof: null };
  /* With the laser rockets the cross of the gun would stand on the miles under RKT just as they are to be read. The guide has it there with the gun armed, and shows no picture with it safe: so while GUN PAC is at SAFE it stays away */
  if (beams(S) && S.sw.gunPac === 'safe') d.bare = 1;
  if (!p) return d; d.tof = open ? T.post ? null : p.clamped ? 0 : Math.ceil(p.t) : Math.ceil(p.t - .05);
  const b = S.air.bank * RAD, up = q => dotOf({ x: p.x - q * Math.sin(b), y: p.y + q * Math.cos(b) }), solid = open ? !!T.post || !p.clamped : !p.clamped;
  const steep = path < -3 || !!T.post; d.dash = solid ? 0 : 1;
  if (solid || open) d.ring = dotOf(p);
  if (R) { if (p.clamped) { d.ring = dotOf(p); d.dash = 0; } } else if (steep) d.line = [up(RING + .3), up(3.4 - p.y)];
  if (solid || R) d.bar = r2(Math.min(12000, p.far)); if (R && p.far > 2 * FT) d.miles = r2(p.far / FT);
  if (open && !T.post && p.clamped && p.ground && steep) { const q = solve(S, kind(S), p.ground, goes(S)); if (q && q.t !== null && q.t > 0) d.left = String(Math.round(q.t)); }
  if (T.post) { const c = cue(S); if (c) { d.asl = [dotOf(at(c, c.y + 1.4)), dotOf(at(c, p.y - RING - .6))]; d.cue = { ...dotOf(c), s: c.t === null ? '' : String(Math.max(0, Math.round(c.t))), x_: Math.abs(c.x - p.x) > RING ? 1 : 0 }; } }
  const h = lowest(S);
  if (h && solid && !R) {
    const f = fallFrom(kind(S), h, speedOf(S), path); if (f) { d.tri = r2(Math.min(12000, f.slant)); const w = glassOf(S, dirDown(S, f.el)); if (w.z > .05 && !T.post) d.staple = up(Math.max(-2, w.y - p.y)); }
    d.low = radAlt(S) < h ? 1 : 0;
  }
  return d;
}
const at = (c, y) => { const k = (y - c.foot.y) / (c.top.y - c.foot.y); return { x: c.foot.x + (c.top.x - c.foot.x) * k, y }; };
/* a direction so many degrees under the horizon, straight ahead over the ground */
const dirDown = (S, el) => { const h = (S.air.hdg + (S.strike.me.drift || 0)) * RAD, e = el * RAD; return [Math.cos(e) * Math.cos(h), Math.cos(e) * Math.sin(h), Math.sin(e)]; };
/* the lines at the left: how it is let go, the profile and its stations */
export function leftWords(S) {
  const P = S.pro.cur, bombs = S.mode === 'ccip' || S.mode === 'ccrp';
  return { rel: !P || !bombs || !WEAPONS[P.name].rows ? '' : S.mode === 'ccrp' ? WEAPONS[P.name].gps ? '' : WEAPONS[P.name].code ? '3/9' : '5 MIL' : held(S) ? S.iff.consent : 'MAN REL', name: P ? nameOf(P) : 'WPNS OFF', sta: P ? stationWords(S) : '' };
}

/* ---------------- what the steps ask ---------------- */
export const storesFirst = (S, k) => { const id = nextPress(S, k); return id === 'hud' ? need(S, 'hud') : id; };
export { loaded, storesAt };
export const storesWay = (S, k) => { const id = storesFirst(S, k); return id ? storesTurn(S, k) || { iffcc: 'ON' }[id] || '' : ''; };
export const profileNeed = S => storesFirst(S);
export const profileWay = S => storesWay(S);
/* it is on its way, and it will do: the sum is known when it leaves */
export const sentOff = S => burnt(S) > 0 || S.strike.falling.some(f => f.over === null && f.end && offFrom(him(S), f.end.p[0], f.end.p[1], f.end.v) < (rocket(S) ? 20 : 110));
/* they have been seen to leave, and the nose is on its way up: now for the picture from outside */
export const settled = S => S.tac.let !== null && S.strike.now - S.tac.let > (rocket(S) ? 2 : 3);
/* With those that follow the laser to him the page of the pod has shown the hit: once the laser is off the picture from outside goes, for the photo moves to the switches, and on a phone half of it would be cut off */
export const hitSeen = S => ['gbu54', 'apkws'].includes(kind(S)) && S.sw.laser !== 'on' && S.strike.things.some(o => o.gone > 3 && dropping(S).foes.includes(o.id));
/* for the step with the press: on its way, and seen to leave */
export const leftJet = S => burnt(S) > 0 || sentOff(S) && settled(S);
export const marked = S => !!S.tac.post || sentOff(S);
const inDive = S => S.tac.leg === 'dive' && !runNeeds(S);
export const lined = S => { const q = inDive(S) && lies(S); return !!q && Math.abs(q.right) < 300; };
export const ringSeen = S => { const p = inDive(S) && ring(S); return !!p && !p.clamped && p.y > -14.4; };
export const under2 = S => inDive(S) && range(S, him(S)).nm < 1.9;
export const levelled = S => sentOff(S) || !!S.tac.post && pathOf(S) > -2.5 && !runNeeds(S);
/* the words while there is nothing to press. k: 'dive' he is still on the way, 'ring' is not up yet, 'dot' and 'fire' it is not on him yet, or too far, 'level', 'cue' while he holds, 'hit' they fall */
export function awaits(S, k) {
  const T = S.tac, Q = dropping(S), says = Q.says, sure = sentOff(S), them = rocket(S) ? 'the rockets are on their way' : 'both bombs are falling'; if (burnt(S)) return ''; if (!sure && runNeeds(S)) return wakes(S, runNeeds(S));
  if (sure && (k === 'dive' || k === 'ring' || k === 'level')) return '';
  if (sure && k !== 'hit') return settled(S) ? '' : `There they go: ${them}.`;
  if (falling(S) && T.let !== null) { const f = S.strike.falling.find(q => q.over === null); return f && f.end ? `On their way: ${Math.max(0, Math.ceil(f.end.t - f.t))} s.` : 'On their way.'; }
  if (T.leg === 'wheel') return T.runs ? says.back : says.wheel; if (T.leg === 'in') return says.in; if (T.leg === 'up') return says.again;
  if (k === 'dive') return ''; const q = lies(S); if (!q) return 'No ground under the ring: nose down.';
  if (T.post) { const t = left(S); return k === 'level' ? levelled(S) ? '' : 'Keep holding while the nose comes up.' : k !== 'cue' && k !== 'hit' ? '' : t === null ? 'Keep holding.' : `Keep holding: ${Math.max(0, Math.round(t))} s.`; }
  if (k === 'ring') { const p = ring(S); return rocket(S) || !p || !p.clamped ? '' : 'The ring is still below the glass.'; }
  if (dotOn(S) && (!rocket(S) || range(S, him(S)).nm < Q.fire)) return '';
  if (Math.abs(q.right) > (held(S) ? 260 : 95)) return `${rocket(S) ? 'The ring' : 'The line'} is beside him: bring it to the ${q.right > 0 ? 'left' : 'right'}.`;
  if (rocket(S)) return range(S, him(S)).nm > Q.fire ? `Still ${range(S, him(S)).nm.toFixed(1)} nm: let him come nearer.` : q.long > 0 ? 'The dot is beyond them.' : 'The dot is short of them.';
  return q.long < 0 ? 'Not yet: the dot is still short of him.' : 'The dot has gone over him.';
}
/* for the steps from the shot on: whoever skipped it is led back to it, as soon as the dot is on him. While the button is held the switches still count, or the page would ask for MASTER ARM back to where it was before the skip */
export const pull = S => sentOff(S) ? '' : runNeeds(S) || (S.hold || awaits(S, 'fire') ? '' : 'weaponRelease');
/* The word on a switch, by the need that asks for it (asker() in combat.js): the menu of the IFFCC and the stores page know which way, and the master mode button and the HUD's own hat always go the same */
const MODES = ['aa', 'guns', 'ccip', 'ccrp'];
export const turnOf = (S, id, by) => by === 'mm' && menuNeed(S) === id ? menuWay(S) : by === 'pro' ? storesWay(S) : by === 'soi' ? 'UP' : MODES.includes(by) ? 'SHORT PRESS' : id === 'iffcc' ? 'ON' : '';
/* for a step with a list of its own needs, and `word` for its own switch; else for all that the run wants */
export const dropWay = (S, list, word = 'PICKLE') => { const [id, by] = list ? asker(S, list) : runAsks(S); return id ? turnOf(S, id, by) : word; };
export const gone = S => burnt(S) > 0 && S.strike.things.some(o => o.gone > 3 && dropping(S).foes.includes(o.id));
