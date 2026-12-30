/* ============================================================
   AV-8B N/A HARRIER II · THE COMPUTER LETS GO
   AUTO, and what a held press in CCIP turns into: a place is designated, you fly level along the bomb fall line with the red button held, and when the bar has come down to the marker the bomb goes by itself. From Chuck's
   AV-8B guide, pages 240-244, 257 and 271.

   The place is S.strike.mark: from the pod (pod.js) or the TV (dmt.js), or from the cross (S.g.post: { alt: how high over him you level off, gone }), and then it is forgotten when the button is let go.
   The button: S.g.hold. One press and it stays in, until the bomb has gone or it is pressed again (`stays` in systems.js): a mouse, a finger and a key can all do that. In DCS the thumb stays there.
   runs.js hands over to this file for a drill that has `auto` or `post` in RUNS, and for the rockets that follow the laser. What is other in the one with the TV is in dmt.js.
   ============================================================ */
import { LET_GO } from '../kit/fight.js';
import { again, find, FT, groundAt, onGlass, pathOf, placeOf, RAD, range, release, under } from '../kit/ground.js';
import { take } from '../kit/sensors.js';
import { armed, groundMode, now } from './strike.js';
import { busy, circling, coming, down, drill, leg, out, owes, sight, string, struck, diving } from './runs.js';
import { GOES, slewing } from './pod.js';
import { plan as dmtPlan } from './dmt.js';
import { CROSS } from './plans.js';
import { lifts } from './jdam.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* this drill is flown level to a release by the computer, now */
export const computed = S => !!drill(S) && (!!drill(S).auto || !!S.g.post);
/* seconds until it has to go, below nought when that is past; null when nothing let go on this path gets there */
export const toGo = S => { const q = sight(S); return q && q.how === 'auto' ? q.t : null; };
/* one is on its way, or he burns */
export const away = S => struck(S) || !!(S.strike.run && S.strike.run.fired && busy(S.strike));
export const held = S => S.g.hold && !astrayMark(S) || away(S);

/* ---------------- the button ---------------- */
/* pressed in AUT: whatever the switches are, the reason first */
export function holds(sim) {
  const S = sim.S; if (!S.strike.mark) return no(sim, 'Nothing leaves: nothing is designated, so the computer has nowhere to aim.');
  S.g.hold = true; return true;
}
/* pressed in CCIP while the cross only waits at the foot of the glass: the place under it is marked, on him if he is close enough under it. The computer takes over for as long as the button is held */
export const NEARLY = .25;
export function marks(sim, q) {
  const S = sim.S, on = heldOff(S) < NEARLY, p = on ? placeOf(S, S.strike.at) : under(S, q.at.x, q.at.y); if (!p) return false;
  S.strike.mark = { n: p.n, e: p.e, u: groundAt(S, p.n, p.e), ...(on ? { id: S.strike.at } : {}) }; S.g.post = { alt: Math.max(3500, S.air.alt - S.strike.floor - drill(S).post.down), gone: false, line: 0, t: 0 }; S.g.hold = true; S.tac.steady = 0;
  if (!on) no(sim, `The cross was not on him: you have marked the ground ${wide(S, 100)} ft from him. Press again to let go of it, and lay the cross on him first.`);
  return true;
}
/* feet from him to the place that is marked, in round figures */
const gap = S => { const o = find(S, S.strike.at), m = S.strike.mark; return m ? Math.hypot(m.n - o.n, m.e - o.e) : 1e9; }, wide = (S, by) => (Math.round(gap(S) / by) * by).toLocaleString('en-US');
/* the button comes out: by itself when the bomb has gone, or because it was pressed again */
export function letGo(sim) {
  const S = sim.S; if (S.jd) return lifts(sim); if (!S.g.hold || !S.strike) return; S.g.hold = false; if (astrayMark(S)) { drops(S); sim.emit('You have let go of it, and that place is forgotten. Lay the cross on him, then press and hold again.'); }
  else if (S.g.post && !S.g.post.gone) { drops(S); no(sim, 'You let go of the button before they had gone, and the computer has forgotten the place. The cross on him, and press and hold again.'); }
  else if (!away(S)) no(sim, 'You let go of the button, so nothing will go. Press it again, and it stays in.');
}

/* the place, and the button that is held for it, are given up */
function drops(S) { S.g.post = null; S.strike.mark = null; S.g.hold = false; }
/* it is held for a place where he is not: nothing good comes of that, so the button is asked for once more */
const astrayMark = S => !!S.g.post && !S.g.post.gone && !marked(S);
/* and why, for the card */
export const wrongPlace = S => astrayMark(S) ? 'The wrong place is marked. Press the red button once more to let go of it.' : '';
export const AUTONEED = { place: S => astrayMark(S) ? 'pickle' : '' };

/* ---------------- a moment of it ---------------- */
/* where such a shallow dive would meet the ground: far beyond him */
const beyond = S => { const { plan, post } = drill(S), o = find(S, S.strike.at), h = plan.hdg * RAD; return { n: o.n + post.far * Math.cos(h), e: o.e + post.far * Math.sin(h), u: S.strike.floor }; };
/* The first time you do not come out on the line but so many degrees beside it, and are not flown on to it before there has been time to read that and to do it yourself */
const BESIDE = 2, READ = 4.5, lays = S => !S.tac.laid && !struck(S) && (leg(S) !== 'aim' || S.tac.steady < READ);
const aside = S => { const { plan } = drill(S), o = find(S, S.strike.at), h = plan.hdg * RAD, d = plan.from * FT * Math.tan(BESIDE * RAD); return { n: o.n - d * Math.sin(h), e: o.e + d * Math.cos(h), u: S.strike.floor }; };
/* what is other than in the table's plan just now */
export function plan(S) {
  const Q = drill(S), L = leg(S); if (Q.dmt) return dmtPlan(S); if (Q.post) return S.g.post ? { ...Q.post.plan, turn: 0, alt: S.g.post.alt, ...(L === 'hold' ? { hand: 0 } : {}) } : { at: beyond(S) };
  return Q.auto ? { ...(lays(S) ? { at: aside(S) } : {}), ...(S.tac.went ? { from: Q.again, dist: 1 } : {}), ...(L === 'hold' ? { hand: 0 } : {}) } : {};
}
const astray = S => leg(S) === 'aim' && S.fight.stick.idle >= LET_GO && !!sight(S)?.steer && Math.abs(sight(S).steer.off) > .5;
/* How fast the country goes by. While something is still to be set up you never get to where the run begins; then on quickly, slowly round the moment to press, and quickly through the fall */
export function pace(S, Q, ready) {
  const L = leg(S), t = toGo(S), T = S.strike; if (struck(S)) return 1;
  if (away(S)) { const F = T.falling.filter(f => f.over === null), left = F.length ? Math.max(...F.map(f => f.end ? f.end.t - f.t : f.T ? f.T - f.t : 99)) : 0; return Q.pod?.laser && !(S.pod.fire && S.pod.las === 'LASR') ? .5 : left > 9 && T.now - S.tac.let > 4 ? 2 : 1; }
  if (L === 'level' || L === 'start') return !ready ? Q.post ? clamp(out(S) / 2.5, .003, 1) : clamp((out(S) - .05) / 2.5, 1e-6, 1) : out(S) > .8 ? 2 : 1;
  if (L === 'wait') return Q.post ? ready ? 3 : 1 : circling(S, ready); if (L !== 'aim') return 1.5;
  if (S.g.post) return .32;
  if (Q.post) { const o = heldOff(S), y = heldBy(S), x = Math.sqrt(Math.max(0, o * o - y * y)); return Math.abs(S.fight.stick.idle) < LET_GO && o > 1.2 ? .5 : y > -NEARLY && y < 4 ? clamp(.015 + (y - ON_HIM) * .45, Math.max(.015, Math.min(.5, x * .25)), 1) : 1; }      // to where it lies on him, and there it stays for the better part of a minute
  if (astray(S) || !ready) return .6; if (t === null) return 1; if (S.g.hold) return 1;
  return t > 12 ? S.tac.steady > 5 ? 3 : 1 : t > 6.5 ? 1 : t > -.8 ? .35 : 1;
}
/* with him so many degrees to the side it is that, and not that you are past him */
const ASIDE = 12;
/* One that is steered goes a moment early: with the laser on it glides on to him, and without it falls short */
const early = S => { const m = S.strike.mark, h = S.air.hdg * RAD; return { n: m.n - 260 * Math.cos(h), e: m.e - 260 * Math.sin(h), u: m.u }; };
export function frame(sim, w) {
  const S = sim.S, Q = drill(S), T = S.strike, P = now(S); if (!Q.auto && !Q.post) return;
  if (S.g.post && !S.g.post.gone && leg(S) !== 'aim') drops(S);      // that run is over, and no bomb has gone (a burst of the gun ends it too): the next one begins without the place
  if (S.g.post) { S.g.post.t += w / T.pace; S.g.post.line = onIt(S) && level(S) ? S.g.post.line + w / T.pace : 0; }
  S.tac.on = onIt(S) ? S.tac.on + w / T.pace : 0; if (leg(S) === 'aim' && S.fight.stick.idle < LET_GO || S.tac.on > ON) S.tac.laid = true;
  if (S.g.hold) {                                                             // held on into the next run it goes there, and not while you are put back to the start
    const why = !groundMode(S) ? 'You have left A/G' : !armed(S) ? 'MASTER ARM is off' : !T.mark ? 'Nothing is designated any more' : !P ? 'No store is chosen any more' : Q.auto && P.mode !== 'AUT' ? 'MODE is no longer at AUT' : Q.post && P.mode !== 'CIP' ? 'MODE is no longer at CIP' : '';
    if (why) { S.g.hold = false; if (S.g.post && !S.g.post.gone) drops(S); no(sim, `${why}, so nothing will go. Put that right, and press the red button again.`); }
    else {
      const o = string(S), guided = !!Q.pod.laser, r = release(S, w / T.pace, diving(S), { kind: S.stores.sel, ...o, aim: guided ? early(S) : T.mark.id || T.mark, ...(P.fuz === 'SAFE' ? { fuze: 'safe' } : {}), ...(Q.pod.laser ? { code: Q.pod.laser } : {}) });
      if (r && r.went) { take(S, o.n); S.tac.let = T.now; S.g.hold = false; if (S.g.post) { if (!marked(S) && T.sticks[r.went]) T.sticks[r.went].but = `It went where you marked it: ${wide(S, 10)} ft from the ${Q.what}.`; S.g.post.gone = true; S.g.t0 = { ...T.mark }; } }
    }
  }
  if (S.g.post && S.g.post.gone && !busy(T)) { if (!struck(S)) { S.g.post = null; T.mark = null; } }
  if (leg(S) !== 'aim' || T.run.fired) return; const t = toGo(S), aside = Math.abs(range(S, T.at).az) > ASIDE && `You have turned away from the ${Q.what}, and nothing has gone. You start the run again.`;
  if (computed(S) && !S.g.post && t !== null && t < -1.2 || S.g.post && t !== null && t < -1.2) { S.g.hold = false; if (S.g.post) drops(S); again(S, aside || 'Too late for this run: the bar has gone past the marker, and nothing has gone. You start the run again.'); return; }
  if (Q.post && !S.g.post && heldBy(S) < -1.6) again(S, aside || `The cross has gone past the ${Q.what}, and nothing is marked. You start the run again.`);
}

/* ---------------- what the steps ask ---------------- */
const him = S => { const p = placeOf(S, S.strike.at); return onGlass(S, [p.n, p.e, groundAt(S, p.n, p.e)]); };
/* degrees from him to the cross, also while it only waits; and how far he is over it still */
export function heldOff(S) { const q = sight(S), g = him(S); return q && q.at && g ? Math.hypot(g.x - q.at.x, g.y - q.at.y) : 99; }
const heldBy = S => { const q = sight(S), g = him(S); return q && q.at && g ? g.y - q.at.y : 99; };
/* the broken cross is on him; the place that is marked is where he stands */
const ON_HIM = .05;
export const near = S => diving(S) && heldOff(S) < ON_HIM;
const takes = S => diving(S) && heldOff(S) < NEARLY * .96;
export const marked = S => gap(S) < 60;
/* the marker stands on the line; and has for long enough to be seen. After a press in CCIP that only counts from when you are level */
const LEVEL = -10.5, onIt = S => { const q = sight(S); return leg(S) === 'aim' && !!q && q.how === 'auto' && !!q.steer && Math.abs(q.steer.off) < .5; };
const ON = 1.5;
export const onLine = S => S.g.post ? S.g.post.line > 3 : S.tac.on > ON;
export const onLineNow = S => onIt(S);
export const level = S => away(S) || !!S.g.post && S.g.post.t > 3.5 && pathOf(S) > LEVEL;
/* the bar is on the glass: that is when SEC has come down to 5 */
export const cueFalls = S => { const t = toGo(S); return t !== null && t < 6; };
export const untilCue = S => { const t = toGo(S); return t === null ? 'Fly along the line.' : t < 6 ? '' : `${Math.floor(t)} s to the release. The bar comes at 5.`; };
/* what there is still to come before the button, or nothing */
export function waitsAuto(S) {
  if (owes(S)) return ''; if (away(S)) return slewing(S) ? GOES : down(S); const c = coming(S), Q = drill(S); if (c) return c;
  if (Q.post && !S.g.post) return takes(S) ? '' : heldBy(S) < 0 ? 'The cross has gone past him.' : 'Wait: the cross comes up to him by itself.';
  if (S.g.hold) { const t = toGo(S); return t === null ? '' : `Keep it held: ${Math.max(0, t).toFixed(1)} s.`; }
  return untilCue(S);
}
/* the line through the target from the top of the glass to its foot, and the bar on it: 4.9 degrees over the marker, and in the last four seconds 1.2 a second down to it. Measured on pages 243, 257 and 271 */
export function autoMarks(S, q) {
  const s = q.steer; if (!s || !s.mid || !s.foot) return {}; const x = s.foot.x - s.mid.x, y = s.foot.y - s.mid.y, l = Math.hypot(x, y) || 1, u = [x / l, y / l], at = d => ({ x: s.mid.x + u[0] * d, y: s.mid.y + u[1] * d }), up = Math.min(-.2, u[1]);
  return { line: [at((4.5 + CROSS - s.mid.y) / up), at((-15 - s.mid.y) / up)], ...(q.t !== null && q.t < 6 && q.t > -1.5 ? { bar: at(-clamp(1.2 * q.t, -1.5, 4.9)) } : {}), ...(q.t !== null && q.t > -1 ? { sec: Math.max(0, Math.floor(q.t)) } : {}) };
}
