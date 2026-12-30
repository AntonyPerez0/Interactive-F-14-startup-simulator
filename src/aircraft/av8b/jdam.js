/* ============================================================
   AV-8B N/A HARRIER II · THE JDAM
   The GBU-38, J82, and the GBU-54, J82L, that follows a laser as well: its options on the ODU behind WPN (the points it is for, its fuze), the circle on the HUD, from where to where it can go, and the red button that has to be held. From Chuck's AV-8B guide, pages 327-343 and 350-385.
   The points it flies to are the target points of cas.js. No computer lets it go: it goes because the button is held long enough while the point is in range (341).

   S.jd  sub     which of its options the ODU has: '' TGTS TERM FUZE, 'fuze', 'tgts1' to 'tgts3', 'term'
         sel     the target points that are chosen behind TGTS, in the order they were pressed
         term    'N' or 'T': cage/uncage, whether the heading and the angle behind TERM count (338)
         sent    the points a bomb is on its way to, or has hit
         held    seconds the button has been held since the last one went
         on      seconds the dot has been in the middle. inr: seconds the nearest has been in range, all: seconds all of them have been
         way     the heading at that moment: straight on until they have hit
         seen    seconds since DESG, for as long as nobody can have read the bars on the map: until then the run does not begin. Once is enough
         rest    the time over the block at the lower right of the EHSD, once the last one has gone
         ranged  the laser has measured how far it is: sensor select FORWARD with the pod in charge, or LTIP
         out     seconds since the pod was sent to T0 and he drove out of its cross
   S.g.thdg, S.g.tang   the heading and the angle typed behind TERM: they count with T (337, 351)

   TWO WAYS TO SAY WHERE. The target points of cas.js, chosen behind TGTS; or, with `too`, what the pod has designated, once that is T0: point 0 here (365). DESG says TGT as long as the pod has another place than T0, and that one goes
   first; TDC DOWN once more makes T0 of it. There DESG is on by itself, and after a bomb has gone the marks stay for the next one (368).
   The fuze is what stands in the window of the armament panel: now(S).fuz in strike.js.

   RUNS has for it, in plans.js, `jdam`: { off: so many degrees beside the nose the first of them lies when the run begins, to the left if more than nought; too: at what the pod has; term: heading and angle are typed, `thdg` and `tang` in `type`;
   lase: the bomb follows the laser of the pod, and has to have it until it hits; slaves: once T0 is made the pod is tied to that, and he drives out of it (380); keep: so many nm before the start of the run you get no farther before that is done }.
   HOW FAR: the EHSD of pages 338-368 shows how far it is to the point and how much of that is too much, so what it can reach at a speed is known at 6,000 ft (N) and at 10,000 ft (T). Between them, and for N higher up, it is worked out: the trainer's own.
   With T it is what fits the four pictures there are of that (339 to 354), and for the GBU-54 those of pages 380-384.
   ============================================================ */
import { LET_GO } from '../kit/fight.js';
import { drop, find, FT, RAD, range, refuse } from '../kit/ground.js';
import { leftOf, podLook, take } from '../kit/sensors.js';
import { armed, groundMode, kin, now } from './strike.js';
import { busy, circling, drill, leg, out, struck } from './runs.js';
import { pointOf as recordAt } from './cas.js';
import { guides, left, podNeeds, podOn, release as podLets, slewing } from './pod.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), two = n => String(Math.floor(n)).padStart(2, '0'), r2 = v => Math.round(v * 100) / 100;
const SIDE = 60, BARS = 4, GIVES = 1.5, NEXT = 1;                                                  // seconds of holding for the first one, and for each after that: page 341
export const jdamStart = o => ({ sub: '', sel: [], term: 'N', sent: [], held: 0, on: 0, inr: 0, all: 0, way: 0, seen: 0, rest: null, ...o });

/* ---------------- what is up, and how far it goes ---------------- */
const up = S => !!S.jd && groundMode(S) && kin(S) === 'jdam';
const Q = S => drill(S)?.jdam || {}, too = S => !!Q(S).too, atT0 = S => S.g.wp === 'T0' && !!S.g.t0;
/* a point by its number. 0 is what the pod has, as long as T0 is selected; on him, near enough, it is him */
const NEAR = 60, gap = (a, b) => Math.hypot(a.n - b.n, a.e - b.e), onHim = S => { const m = S.strike.mark, o = find(S, S.strike.at); return !!m && !!o && gap(m, o) < NEAR; };
export const pointOf = (S, t) => t !== 0 ? recordAt(S, t) : atT0(S) && S.strike.mark ? { n: S.strike.mark.n, e: S.strike.mark.e, u: S.strike.mark.u, ...(onHim(S) ? { id: S.strike.at } : {}) } : null;
const idAt = (S, t) => t === 0 ? S.strike.at : pointOf(S, t)?.id;
const nm = (S, t) => range(S, pointOf(S, t)).nm;
/* the points that are chosen and there, the nearest first */
export const chosen = S => S.jd && too(S) ? pointOf(S, 0) ? [0] : [] : S.jd ? S.jd.sel.filter(t => pointOf(S, t)).sort((a, b) => nm(S, a) - nm(S, b)) : [];
export const toGo = S => chosen(S).filter(t => !S.jd.sent.includes(t));
/* those with a mark on HUD and map: the pod's stays, for the next bomb */
export const shown = S => too(S) ? chosen(S) : toGo(S);
/* nm: the most, the least and the best. Faster is farther: 3.8 at 351 kt, 4.4 at 417 and 5.9 at 467 (365 to 368) */
export function reach(S) {
  const k = S.air.tas, high = S.air.alt - S.strike.floor; if (Q(S).term) { const max = Math.max(3, 5.7 + .0284 * (k - 495) + 1.84e-4 * (Math.min(high, 13200) - 9850)) * (S.jd.term === 'T' ? 1 : 1.08); return { max, min: max * .29, best: max * .76 }; }
  const P = too(S) && S.stores.sel === 'gbu54' ? [[351, 3.9], [450, 5.3], [485, 6.3], [491, 6.6], [497, 6.8], [505, 6.9]] : [[351, 3.8], [417, 4.4], [433, 4.8], [467, 5.9], [500, 6.4]]; let max = P[0][1]; for (let i = 1; i < P.length; i++) if (k > P[i - 1][0]) max = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * Math.min(1, (k - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
  max -= clamp(high - 5000, 0, 5000) * 7e-5; return { max, min: max * (too(S) ? .21 : .26), best: max * .76 };      // from high up, at 10,000 ft and 495 kt: 5.7 to 6.1
}
const inside = (S, t) => { const R = reach(S), d = nm(S, t); return d <= R.max && d >= R.min && Math.abs(range(S, pointOf(S, t)).az) < SIDE; };
/* flown straight on along `way`, as while the button is held, it comes into range, or is there */
const comes = (S, t) => { const R = reach(S), p = pointOf(S, t), m = S.strike.me, w = S.jd.way * RAD, a = ((p.n - m.n) * Math.cos(w) + (p.e - m.e) * Math.sin(w)) / FT, c = Math.abs((p.e - m.e) * Math.cos(w) - (p.n - m.n) * Math.sin(w)) / FT, d = nm(S, t); return a > 0 && (d > R.max ? c < R.max * .85 : d > R.min && c < a * 1.74); };
/* nearer than this nobody is brought who only waits: from high up a bomb does not get down to him any more, though the HUD still says IN RNG */
const nearest = (S, R) => Math.max(R.min + .6, Math.hypot((S.air.alt - S.strike.floor) / FT, R.min * .6 + .3) * 1.06 + .15);
const nowIn = S => up(S) && !!S.strike.mark && toGo(S).filter(t => inside(S, t));
/* 100 at the best place, 0 at the edges: it falls again when you wait too long */
const cent = (S, t) => { const R = reach(S); return clamp(Math.round(100 - 100 * Math.abs(nm(S, t) - R.best) / (R.max - R.best)), 0, 100); };

/* ---------------- its options ---------------- pages 336 and 337 */
const FUZE = { SAFE: 'SAFE', '\u2013 IN': 'INST', '\u2013 D1': 'D1' }, LIST = { tgts1: [1, 2, 3, 4], tgts2: [5, 6, 7, 8], tgts3: [9, 'X'] };
export function jdamWords(S) {
  const J = S.jd, f = FUZE[now(S)?.fuz], c = (on, w) => (on ? ':' : '') + w; if (!J || !now(S)) return ['', '', '', '', ''];
  if (J.sub === 'fuze') return [':FUZE', c(f === 'SAFE', 'SAFE'), c(f === 'INST', 'INST'), c(f === 'D1', 'D1'), '']; if (J.sub === 'term') { const h = S.ufc.field === 'thdg', a = S.ufc.field === 'tang'; return [':TERM', c(h, 'HDG'), c(a, 'ANG'), '', a ? 'INV' : '']; }
  if (J.sub === 'tgts3') return [':TGTS', '9', 'X', '', 'EXIT']; return LIST[J.sub] ? [':TGTS', ...LIST[J.sub].map(n => c(J.sel.includes(n), String(n)))] : ['TGTS', 'TERM', 'FUZE', '', ''];
}
export function jdamOption(sim, n) {
  const S = sim.S, J = S.jd, w = jdamWords(S)[n - 1]?.replace(':', ''); if (!w) return no(sim, 'Nothing stands in that window.');
  if (!J.sub) { J.sub = { TGTS: 'tgts1', TERM: 'term', FUZE: 'fuze' }[w]; return true; } if (n === 1) { J.sub = { tgts1: 'tgts2', tgts2: 'tgts3', tgts3: 'tgts1' }[J.sub] || ''; S.ufc.field = ''; S.ufc.pad = false; return true; } if (w === 'EXIT') { J.sub = ''; return true; }
  if (J.sub === 'fuze') { now(S).fuz = Object.keys(FUZE).find(k => FUZE[k] === w); return true; } if (J.sub === 'term' && w === 'INV') return no(sim, 'INV is not used in this drill.'); if (J.sub === 'term' && Q(S).term) { S.ufc.field = w === 'HDG' ? 'thdg' : 'tang'; S.ufc.pad = false; return true; }
  if (J.sub === 'term') return no(sim, 'A heading and an angle for the way down can be typed here. In this drill the bomb comes as it likes.');
  const t = +w; if (!t || !pointOf(S, t)) return no(sim, `There is nothing in T${w}.`); J.sel = J.sel.includes(t) ? J.sel.filter(q => q !== t) : [...J.sel, t]; return true;
}
/* cage/uncage */
export function termed(sim) { const S = sim.S; if (!up(S)) return no(sim, 'There is nothing to uncage now.'); S.jd.term = S.jd.term === 'N' ? 'T' : 'N'; return true; }
/* DESG beside the map: the selected target point is designated, and once more: nothing is */
export function designate(sim) {
  const S = sim.S, P = S.pod; if (S.strike.mark) { if (Q(S).lase && P.how === 'des') P.loose = true; else podLets(S); S.strike.mark = null; return true; }
  if (too(S)) {                                                                 // on again: what the pod still has, or T0, and then the pod is tied to that
    if (P.loose) { P.loose = false; const q = P.at; if (q) S.strike.mark = { n: q.n, e: q.e, u: q.u }; return true; } if (!atT0(S)) return no(sim, 'Nothing to designate yet: the pod does that. TDC DOWN on him first.'); ties(S); return true;
  }
  const p = pointOf(S, +S.g.wp.slice(1));
  if (!p) return no(sim, 'A waypoint is selected, and no target point. Hold the arrow up, then TGPT and its number.'); S.strike.mark = { n: p.n, e: p.e, u: p.u }; return true;
}

/* the pod looks at T0, and at nothing else: MAP DES, SLV DES (380) */
function ties(S) { const { n, e, u } = S.g.t0, P = S.pod; S.strike.mark = { n, e, u }; S.jd.out = 0; if (podOn(S)) Object.assign(P, { how: 'map', track: '', id: null, at: { n, e, u }, hand: false, slid: false, ride: null, loose: false }); }
/* T0 is made of what is designated: with WP increment, held, and with TDC DOWN once more while DESG says TGT (365) */
export function makesT0(S) { const m = S.strike.mark; S.g.t0 = { n: m.n, e: m.e, u: m.u }; S.g.wp = 'T0'; if (Q(S).slaves) ties(S); }
export const other = S => atT0(S) && !!S.strike.mark && (gap(S.g.t0, S.strike.mark) > 30 || S.pod?.how === 'des' && (S.pod.slid || S.pod.hand));
/* sensor select FORWARD with the pod in charge, and LTIP on its page */
export function ranges(sim) {
  const S = sim.S, P = S.pod; if (!S.strike.mark || !['des', 'map'].includes(P.how)) return no(sim, 'It measures how far it is to what is designated, and nothing is.'); if (!P.arm || !armed(S) || !groundMode(S)) return no(sim, !P.arm ? 'The laser is SAFE, so it measures nothing. ARMED first.' : 'The laser does not fire: A/G and MASTER ARM first.');
  if (!S.jd.ranged) sim.emit('The laser has measured how far it is.', 'good'); S.jd.ranged = true; return true;
}

/* ---------------- the red button ---------------- */
const DARK = 'Nothing leaves: T0 is not made yet. The WP increment button on the stick, held.';
/* why one of them cannot go to its point just now, '' when it can: for the card and for a press alike. Beside you and too near, waiting does not help */
const amiss = (S, t) => { const d = nm(S, t), R = reach(S), a = range(S, pointOf(S, t)).az; return Math.abs(a) >= SIDE ? `T${t} is too far to the side. Turn ${a < 0 ? 'left' : 'right'}, back towards it, first.` : d < R.min ? `Too close to T${t} now. You fly on past it, and the run begins again.` : ''; };
const waiting = S => { const t = toGo(S)[0]; return t === undefined ? '' : amiss(S, t) || `Not yet: T${t} is not in range. Wait until its number is large on the HUD.`; };
export function presses(sim) {
  const S = sim.S, L = toGo(S), why = refuse(S, [[groundMode, 'Nothing leaves: this is not A/G. The A/G button first.'], [s => kin(s) === 'jdam', 'Nothing leaves: no bomb is chosen. J82 on the STRS page first.'], [s => !too(s) || !!s.strike.mark || s.jd.sent.length, 'Nothing leaves: nothing is designated. TDC DOWN with the pod on him first.'], [s => chosen(s).length > 0 || s.jd.sent.length, too(S) ? DARK : 'Nothing leaves: the bombs have no point to go to. WPN on the UFC, then TGTS.'], [() => L.length > 0, too(S) || want(S).length < 2 ? struck(S) ? 'He burns already.' : 'One is on its way to him already.' : struck(S) ? 'Both burn already.' : 'There is one on its way to each of them already.'],
    [s => leftOf(s) > 0, 'Nothing left of these.'], [s => !!s.strike.mark, 'Nothing leaves: nothing is designated. DESG on the EHSD first.'], [s => now(s).fuz !== 'SAFE', 'Nothing leaves: the fuze is at SAFE. WPN on the UFC, FUZE, INST.'], [armed, 'Nothing leaves: MASTER ARM is off.'], [s => nowIn(s).length > 0, waiting(S)]]);
  if (why) return no(sim, why); S.g.hold = true; if (S.jd.sent.length) S.jd.way = S.air.hdg + (S.strike.me.drift || 0); S.jd.held = S.jd.sent.length ? GIVES - NEXT : 0; return true;
}
/* let go of, by hand */
export function lifts(sim) { const S = sim.S; if (!S.g.hold) return; S.g.hold = false; if (toGo(S).length) no(sim, S.jd.sent.length ? 'You let go before the second one had left. Press it again.' : 'Too short: it has to be held for about a second and a half. Press once, and it stays in.'); }
function lets(sim) {
  const S = sim.S, t = nowIn(S)[0], p = pointOf(S, t), R = reach(S), [q] = take(S, 1); drop(S, { kind: S.stores.sel, aim: p.id || p, ...(Q(S).lase ? { code: drill(S).pod.laser } : {}), ...(Q(S).term && S.jd.term === 'T' && S.g.thdg && S.g.tang ? { own: { into: { way: S.g.thdg, down: S.g.tang } } } : {}), side: q ? q.side : -1, zone: { min: R.min * .6, max: R.max * 1.15, best: R.best } });
  if (!S.jd.sent.length) S.jd.way = S.air.hdg + (S.strike.me.drift || 0); S.jd.sent.push(t); S.jd.held = GIVES - NEXT; S.tac.let = S.strike.now; if (!toGo(S).length) { S.g.hold = false; S.jd.rest = S.t + 10 * nm(S, t); }
}

/* ---------------- a moment of it ---------------- */
const READ = 6;
/* the nose is on them: the first that still has to get one is less than two degrees to the side */
export const dotOff = S => { const t = toGo(S)[0] ?? chosen(S)[0]; return t !== undefined ? range(S, pointOf(S, t)).az : 0; };
export function jdamFrame(sim, dt, real) {
  const S = sim.S, J = S.jd; if (!J) return; const s = real === 0 ? 0 : Math.max(0, real ?? dt), T = S.strike, L = leg(S), aims = L === 'aim' || L === 'hold';
  if (S.ufc.page !== 'wpn') J.sub = ''; if (!T.mark && !J.sent.length) J.ranged = false; J.out = S.pod?.how === 'map' ? J.out + s : 0;
  for (const t of J.sent) { const o = find(S, idAt(S, t)); if (o && o.gone === null && !busy(T)) { J.sent = J.sent.filter(q => q !== t); J.rest = null; } }      // it came to nothing: there is another one for him
  const next = toGo(S)[0]; if (too(S)) void 0; else if (next) T.at = pointOf(S, next).id || T.at; else if (J.sent.length) { const id = J.sent.map(t => pointOf(S, t)?.id), up_ = id.find(i => (find(S, i)?.gone ?? -1) < 4); T.at = up_ || T.at; }
  if (aims && S.fight.stick.idle < LET_GO || J.on > .5) S.tac.laid = true;
  J.on = aims && Math.abs(dotOff(S)) < 2 ? J.on + s : 0; const IN = nowIn(S) || []; J.inr = aims && IN.length ? J.inr + s : 0; J.all = aims && IN.length && IN.length === toGo(S).length && (cent(S, IN[0]) >= 80 || nm(S, IN[0]) < reach(S).best) ? J.all + s : 0;
  J.seen = T.mark && (!too(S) || atT0(S)) || J.seen > BARS ? J.seen + s : 0; if (!S.g.hold) { J.held = 0; return; }
  const why = !groundMode(S) ? 'You have left A/G' : !armed(S) ? 'MASTER ARM is off' : kin(S) !== 'jdam' ? 'No bomb is chosen any more' : !T.mark ? 'Nothing is designated any more' : !toGo(S).length ? 'No point is chosen any more' : now(S).fuz === 'SAFE' ? 'The fuze is at SAFE' : ''; if (why) { S.g.hold = false; no(sim, `${why}, so nothing will go. Put that right, and press the red button again.`); return; }
  if (J.sent.length && !toGo(S).some(t => comes(S, t))) { S.g.hold = false; no(sim, `T${toGo(S)[0]} does not come into range on this heading, so that bomb stays. You are turned on to it: press the red button again there.`); return; }
  J.held += s; if (J.held >= GIVES && IN.length && leftOf(S)) lets(sim);
}
/* The first time he comes in beside them, as on page 338, and is not turned on to them before that has been read; then straight at the first of them */
export function plan(S) {
  const D = drill(S), to = toGo(S)[0], p = to !== undefined && pointOf(S, to), T = S.strike, at = p || find(S, T.at), h = D.plan.hdg * RAD, d = D.plan.from * FT * Math.tan(D.jdam.off * RAD);
  if (!S.tac.laid && !struck(S) && (leg(S) !== 'aim' || S.tac.steady < READ)) return { at: { n: at.n - d * Math.sin(h), e: at.e + d * Math.cos(h), u: T.floor } };
  if (S.jd.sent.length && !struck(S) && (to === undefined || S.g.hold)) { const w = S.jd.way * RAD; return { hand: 0, at: { n: S.strike.me.n + 2e5 * Math.cos(w), e: S.strike.me.e + 2e5 * Math.sin(w), u: T.floor } }; }      // straight on
  return { ...(S.tac.went ? { hdg: D.plan.hdg - D.jdam.off, from: D.again, dist: 1 } : {}), ...(leg(S) === 'hold' ? { hand: 0 } : {}) };
}
const DRIVES = 5, SEES = 165;
/* Never past the place from where they still go. Slowly where the figure is near 100, so that there is time to press */
export function pace(S, ready) {
  const L = leg(S), T = S.strike, R = reach(S), t = toGo(S)[0]; if (struck(S)) return Q(S).lase && find(S, T.at)?.gone > 9 && !podLoose(S) ? clamp((SEES - podLook(S, S.pod).off) / 14, .02, 1) : 1; if (S.g.hold) return 1;      // the wreck stays in the pod while you put the switches safe
  if (Q(S).lase && S.jd.sent.length && !guides(S)) return .5;
  if (Q(S).slaves && S.pod?.how === 'map' && L !== 'wait') return S.jd.out < DRIVES && nm(S, 0) > R.max + 1 ? 1 : .02;      // he drives out of the cross, and stays in the picture
  if (L === 'level' || L === 'start') return !ready ? clamp((out(S) - (Q(S).keep && !S.g.t0 ? Q(S).keep : .05)) / 2.5, 1e-6, 1) : out(S) > .8 ? 2 : 1; if (L === 'wait') return too(S) ? circling(S, ready) : ready ? 3 : .002;
  if (t === undefined) return S.jd.sent.length ? S.tac.let !== null && T.now - S.tac.let > 5 ? 2.2 : 1 : too(S) && (L === 'aim' || L === 'hold') ? clamp((range(S, T.at).nm - R.min - .6) / 2, .02, .5) : 1; if (L !== 'aim' && L !== 'hold') return 1.5;
  if (nm(S, t) < R.min) return 2; if (S.jd.sent.length && busy(T)) return Math.abs(dotOff(S)) > 4 ? 1 : .5;      // the first is on its way, and the button came out: it has to get there, too
  if (Math.abs(dotOff(S)) > 1.8) return nm(S, t) > R.max + 1 ? 1 : .6; const d = nm(S, t), low = clamp((d - nearest(S, R)) / 2, .02, 1); if (!ready) return Math.min(.5, low);
  return d > R.max + .5 ? S.jd.on > 4 ? 2.2 : 1 : d > R.max ? 1 : S.jd.inr < 4 ? .35 : cent(S, t) < 88 && d > R.best ? .7 : .12 * low;
}

/* ---------------- on the HUD ---------------- pages 338 to 341: the places in degrees of the gun cross, by the names in instruments/aghud.js */
export function jdamMarks(S) {
  if (!up(S)) return null; const J = S.jd, m = S.strike.mark, L = chosen(S), W = shown(S), R = reach(S), t = W[0], one = t ?? L[0], az = one !== undefined && pointOf(S, one) && m ? range(S, pointOf(S, one)).az : 0;
  const d = { dot: r2(clamp(az * .1, -2.38, 2.38)), n: J.term }; if (!m || too(S) && !L.length) return d; d.on = 1; if (t === undefined) return d;
  const far = nm(S, t); d.min = Math.round(180 * R.min / R.max); if (far < 2 * R.max) d.end = Math.round(180 * far / R.max); d.list = W.map(q => [q, inside(S, q) ? 1 : 0]); if (inside(S, t)) { d.rng = 1; d.cent = cent(S, t); }
  const side = range(S, m).az; if (Math.abs(side) > 15) d.turn = Math.round(clamp(side, -90, 90)); return d;
}
export const jdamReads = d => [d.on ? 'the circle' : '', d.dot < -.2 ? 'its dot left of the middle' : d.dot > .2 ? 'its dot right of the middle' : 'its dot in the middle', d.n + (d.list || []).map(q => q[0] + (q[1] ? ' large' : ' small')).join(', '), d.rng ? 'IN RNG' : '', d.cent !== undefined ? `${d.cent} per cent` : '', d.turn ? 'an arrow through the marker' : ''].filter(Boolean).join(', ');

/* ---------------- on the map ---------------- a bar for every point that is chosen, from the least to the most it can be away: [place, nm, nm] */
export const bars = S => { const R = reach(S); return !up(S) || !S.strike.mark ? [] : shown(S).map(t => [pointOf(S, t), r2(R.min), r2(R.max)]); };
/* the point, how far; how much of that is too much; the seconds until it is there, and the time it will be then */
export function block(S) {
  const J = S.jd, L = chosen(S), t = shown(S)[0] ?? J.sent.at(-1); if (!up(S) || !S.strike.mark || t === undefined || !L.length) return null; const d = nm(S, t), R = reach(S), s = J.rest !== null && !too(S) ? Math.max(0, J.rest - S.t) : 10 * Math.min(d, R.max) + Math.max(0, d - R.max) / S.air.tas * 3600;
  const Z = 6 * 3600 + 53 + S.t + s; return ['T' + t, d.toFixed(1), (d - R.max).toFixed(1), `${two(s / 60)}:${two(s % 60)}`, [Z / 3600 % 24, Z / 60 % 60, Z % 60].map(two).join(':')];
}

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const lit = S => S.sw.ufcBrt === 'brt' ? '' : 'ufcBrt', want = S => drill(S).type?.tgts || [];
const wrong = S => [...want(S).filter(t => !S.jd.sel.includes(t)), ...S.jd.sel.filter(t => !want(S).includes(t))];
export const JDAMNEED = {
  jfuze: S => now(S)?.fuz === '\u2013 IN' ? '' : lit(S) || (S.ufc.page !== 'wpn' || S.jd.sub.startsWith('tgts') ? 'ufcWpn' : !S.jd.sub || S.jd.sub === 'fuze' ? 'odu3' : 'odu1'),
  jtgts(S) { const L = wrong(S), J = S.jd; return !L.length ? '' : lit(S) || (S.ufc.page !== 'wpn' ? 'ufcWpn' : J.sub !== 'tgts1' ? 'odu1' : 'odu' + (L[0] + 1)); },
  jsel: S => S.g.wp === 'T' + drill(S).type.tgpt ? '' : left(S, 'ehsd', 'L4') || (S.ufc.page !== 'qa' ? 'glR2L' : lit(S) || (S.ufc.field !== 'tgpt' ? 'odu3' : S.ufc.pad ? 'ufcEnt' : 'ufcPad')),
  /* TERM behind WPN: the option, the keys, ENT; and T instead of N (337, 351) */
  jhdg: S => term(S, 'thdg', 'odu2'), jang: S => term(S, 'tang', 'odu3'), jterm: S => S.jd.term === 'T' ? '' : 'cageBtn',
  /* the pod on what stands still: AR, and once the place is his nothing more */
  atrack: S => onHim(S) || S.pod.trk === 'AR' ? '' : hat(S, 'sssAft'), aover: S => onHim(S) ? '' : podNeeds(S, 'over'), apoint: S => onHim(S) || S.pod.hand ? '' : 'tdc', jrange: S => S.jd.ranged ? '' : hat(S, 'sssFwd'),
  /* and on one who drives: he is designated twice, before T0 is made and after */
  jbig: S => made(S) ? '' : podNeeds(S, 'big'), jover: S => made(S) ? '' : podNeeds(S, 'over'), jpoint: S => made(S) ? '' : podNeeds(S, 'point'), jt0: S => made(S) ? '' : S.strike.mark ? 'wpInc' : desgKey(S), jon: S => S.strike.mark || S.jd.sent.length ? '' : desgKey(S),
  jdesg(S) { const m = S.strike.mark, p = pointOf(S, drill(S).type.tgpt), k = S.tac.went ? 'flL5' : 'glL5'; return m && p && Math.hypot(m.n - p.n, m.e - p.e) < 5 ? '' : left(S, 'ehsd', 'L4') || k; },
};
const made = S => atT0(S) && (!!S.strike.mark || S.jd.sent.length > 0);      // T0 is there, and designated
const hat = (S, id) => S.g.sensor === 'tpod' ? id : 'sssDown2';
const term = (S, f, id) => S.g[f] === drill(S).type[f] ? '' : lit(S) || (S.ufc.page !== 'wpn' || S.jd.sub && S.jd.sub !== 'term' ? 'ufcWpn' : !S.jd.sub ? 'odu2' : S.ufc.field !== f ? id : S.ufc.pad ? 'ufcEnt' : 'ufcPad');
/* DESG once more, to take it off */
export const desgKey = S => left(S, 'ehsd', 'L4') || (S.tac.went ? 'flL5' : 'glL5');
/* out of a list of the ODU again */
export const listLeft = S => !S.jd.sub.startsWith('tgts') || S.ufc.page !== 'wpn';
export const listAt = (S, n) => listLeft(S) && !wrong(S).length || S.jd.sub >= 'tgts' + n && S.jd.sub.startsWith('tgts');
export const fuzeSet = S => now(S)?.fuz === '\u2013 IN';
export const chose = (S, t) => S.jd.sel.includes(t);
export const allChosen = S => !wrong(S).length;
export const sentAll = S => struck(S) || !toGo(S).length && S.jd.sent.length > 0;
export const barsRead = S => S.jd.seen > BARS;
/* a button of the option display, or the knob that lights it */
export const oduKey = (S, id) => lit(S) || id;
export const dotIn = S => sentAll(S) || S.jd.on > 1.5;
export const rngIn = S => sentAll(S) || S.jd.inr > 3;
export const bothIn = S => sentAll(S) || S.jd.all > 2;
/* he has been designated and T0 made of it, long enough for the bar on the map to be seen; and he has driven out of the cross */
export const t0Read = S => sentAll(S) || atT0(S) && barsRead(S);
export const drove = S => S.jd.out > DRIVES - .5;
/* the pod has let go of him as well */
export const podLoose = S => !['des', 'map'].includes(S.pod.how);
/* one has gone and the button came out: the other one can be let go as soon as its point is in range, whatever the first is doing */
export const waitsNext = S => (nowIn(S) || []).length ? '' : leg(S) === 'aim' || leg(S) === 'hold' ? waitsJdam(S, 'rng') : '';
/* why there is nothing to press */
export function waitsJdam(S, how) {
  const t = toGo(S)[0]; if (t === undefined) return ''; const d = nm(S, t), R = reach(S); if (how === 'dot') return Math.abs(dotOff(S)) < 2 ? 'There it is.' : `Turn ${dotOff(S) < 0 ? 'left' : 'right'}, towards the dot.`;
  return amiss(S, t) || (d > R.max ? `${d.toFixed(1)} TGT. It comes into range at about ${R.max.toFixed(1)}.` : how === 'all' ? `${cent(S, t)}: wait for about 100.` : '');
}
export const holding = S => S.g.hold ? S.jd.sent.length ? 'Keep holding: the second one.' : 'Keep holding.' : '';
