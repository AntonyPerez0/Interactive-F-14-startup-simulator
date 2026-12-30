/* ============================================================
   AV-8B N/A HARRIER II · THE SIDEARM
   The AGM-122, that flies at a radar: its circle on the HUD, caged and not, its tone, the shot, and the page EW in A/G. From Chuck's AV-8B guide, pages 293-295 and 396-398.

   S.sa   cage     it looks straight ahead. The button on the throttle lets it look for itself, and then it hears more
          t        seconds it has been let loose
          lock     it has heard him: the high tone, and the circle is on him
          k        0 to 1: how far the circle has got on its way over to him
          held     seconds it has been on him
   Whom the warning receiver hears is a thing with `radiates` and `sign`, the word it has for him: kept in S.fight.foes as `radar`, where the page, the HUD and the lights look. From SEES miles in his radar has locked you.
   At what range the missile hears a radar, and how far to the side, the guide does not say: HEARS and WIDE are the trainer's own.
   ============================================================ */
import { again, drop, find, FT, onAir, onGlass, pathOf, RAD, range, refuse } from '../kit/ground.js';
import { LET_GO } from '../kit/fight.js';
import { leftOf, take } from '../kit/sensors.js';
import { armed, groundMode, kin, PAGES, storeKeys, storeWords } from './strike.js';
import { busy, circling, drill, leg, out, struck } from './runs.js';
import { CROSS } from './plans.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sidearmStart = () => ({ cage: true, t: 0, lock: false, k: 0, held: 0 });
const HEARS = 7, WIDE = 12, LOW = 15, SEES = 7.6, REST = { x: 0, y: CROSS - 2.3 }, PASSED = 2.6;
/* it is chosen, and it is awake */
const up = S => !!S.sa && groundMode(S) && kin(S) === 'missile' && leftOf(S) > 0;
const gone = S => struck(S) || busy(S.strike);
/* he has to be before it, up and down as well as to the side: with the nose held up he is far under it */
const below = (S, o) => { const g = onGlass(S, o.id); return !g || g.y < -LOW; };
const heard = S => onAir(S).find(q => q.nm < HEARS && Math.abs(q.az) < WIDE && !below(S, q.o)) || null;
/* you fly level, and he is under the nose all the same: too near */
const under_ = S => below(S, find(S, S.strike.at)) && Math.abs(pathOf(S)) < 2;

export function frame(S, dt, real) {
  const A = S.sa; if (!A) return;
  for (const f of S.fight.foes) { const o = find(S, f.id); f.radar = o && o.radiates && o.gone === null ? { code: o.sign, air: 0, lock: range(S, o).nm < SEES ? 1 : 0, shot: 0 } : undefined; }
  if (!up(S)) { Object.assign(A, sidearmStart()); return; }
  /* You are flown past him, not at him: from here on he only slides further to the side */
  const r = range(S, S.strike.at); if (leg(S) === 'aim' && !S.strike.run.fired && !struck(S) && r.nm < PASSED && Math.abs(r.az) > WIDE && S.fight.stick.idle >= LET_GO) again(S, `The ${drill(S).what} is too far off to the side now, and nothing has gone. You start the run again.`);
  else if (leg(S) === 'aim' && !S.strike.run.fired && !struck(S) && r.nm < 4 && under_(S) && S.fight.stick.idle >= LET_GO) again(S, `The ${drill(S).what} is too far under your nose now, and nothing has gone. You start the run again.`);
  A.t = A.cage ? 0 : A.t + Math.max(0, real); A.lock = !A.cage && A.t > 1.5 && !!heard(S); A.k = clamp(A.k + (A.lock ? 1 : -1) * 3 * Math.max(0, real), 0, 1); A.held = A.k === 1 ? A.held + Math.max(0, real) : 0;
}
/* the circle: in the middle, and over on him once it has heard him */
export function circle(S) {
  if (!up(S)) return null; const A = S.sa, q = heard(S), g = q && onGlass(S, q.o.id), k = A.lock && g ? A.k : 0;
  return { x: g ? REST.x + (g.x - REST.x) * k : REST.x, y: g ? REST.y + (clamp(g.y, -13.4, 1) - REST.y) * k : REST.y, dash: A.cage ? 1 : 0, lock: A.lock ? 1 : 0 };
}
export const tone = S => !up(S) ? null : S.sa.lock ? 'lock' : 'growl';

/* ---------------- the throttle and the trigger ---------------- */
export function cages(sim) {
  const S = sim.S; if (!S.sa) return no(sim, 'There is nothing to uncage now.'); if (!groundMode(S)) return no(sim, 'There is nothing to uncage: this is not A/G.'); if (kin(S) !== 'missile') return no(sim, 'There is nothing to uncage: the Sidearm is not chosen. A SEL button under one of its stations first.');
  S.sa.cage = !S.sa.cage; S.sa.t = 0; return true;
}
/* seconds it flies on ahead before it turns to him: so it is seen to come from the wing it hung under */
const AHEAD = 2;
export function fires(sim) {
  const S = sim.S, why = refuse(S, [[groundMode, 'Nothing leaves: this is not A/G. The A/G button first.'], [s => kin(s) === 'missile', 'Nothing leaves: the Sidearm is not chosen. A SEL button under one of its stations first.'], [armed, 'Nothing leaves: MASTER ARM is off.'],
    [s => !gone(s), struck(S) ? 'He burns already.' : 'One is on its way to him already.'], [s => leftOf(s) > 0, 'Nothing left of these.'], [s => !s.sa.cage, 'Nothing leaves: it is caged, and hears nobody. Cage/uncage first, and then the high tone.'],
    [s => s.sa.lock, 'Not yet: the low growl means that it is still looking. Wait for the high tone.']]);
  if (why) return no(sim, why); const [q] = take(S, 1); drop(S, { kind: 'agm122', aim: S.strike.at, side: q ? q.side : -1, own: { straight: AHEAD } }); S.tac.let = S.strike.now; Object.assign(S.sa, sidearmStart()); sim.emit('Sidearm away.', 'good'); return true;
}

/* ---------------- how you are flown ---------------- */
/* past him on his left: he has to be off to the side, or nobody would see the circle go over to him */
export const plan = S => { const Q = drill(S), o = find(S, S.strike.at), h = Q.plan.hdg * RAD; return { at: { n: o.n + Q.sidearm.left * Math.sin(h), e: o.e - Q.sidearm.left * Math.cos(h), u: S.strike.floor }, ...(leg(S) === 'hold' ? { hand: 0 } : {}) }; };
export function pace(S, ready) {
  const L = leg(S), r = range(S, S.strike.at), side = Math.abs(r.az) > 18; if (struck(S)) return 1; if (gone(S)) return S.cm.chf === 60 && S.strike.now - S.tac.let > 3 ? .6 : 1;      // time for the chaff before it is over
  if (L === 'level' || L === 'start') return !ready ? clamp((out(S) - .05) / 2.5, 1e-6, 1) : 1; if (L === 'wait') return circling(S, ready); if (L !== 'aim') return 1.5;
  if (side || !ready || !S.sa.lock && !S.sa.cage && (Math.abs(r.az) > WIDE || below(S, find(S, S.strike.at)))) return .6; return S.sa.lock ? clamp((r.nm - 2.9) / 5, .04, .6) : S.sa.cage ? clamp((r.nm - 5.4) / 2.5, .02, 1) : r.nm > HEARS ? 1.4 : clamp((r.nm - 2.9) / 4, .04, 1);
}

/* ---------------- the page of the warning receiver ---------------- the middle of it is that of the other checklists: ewPicture() in systems.js */
Object.assign(PAGES.ew, { words: S => ({ ...storeWords(S), L4: 'PROG', R1: 'OFST', R2: 'PRI', R3: 'LIM', R4: 'BIT' }), keys: S => storeKeys(S) });

/* ---------------- what the steps ask ---------------- */
const late = S => S.tac.went || leg(S) === 'aim';
export const SANEED = {
  spage: S => kin(S) === 'missile' ? '' : S.sw.mpcdLBrt !== 'brt' ? 'mpcdLBrt' : S.lpg === 'strs' ? '' : S.lpg === 'menu' ? 'glL2' : 'glB3',
  ewpage: S => S.sw.mpcdRBrt !== 'brt' ? 'mpcdRBrt' : S.rpg === 'ew' ? '' : (late(S) ? 'fr' : 'gr') + (S.rpg === 'menu' ? 'R5' : 'B3'),
  rwr: S => S.sw.rwrKnob === 'off' ? 'rwrKnob' : '', exp: S => ['off', 'rwr'].includes(S.sw.expKnob) ? 'expKnob' : '', loose: S => S.sa.cage && !gone(S) ? 'cageBtn' : '',
};
export const listens = S => !!S.sa && (gone(S) || S.sa.lock && S.sa.held > 3);
export const loose = S => !!S.sa && (gone(S) || !S.sa.cage);
/* you have turned away from him, far enough to see it */
export const broke = S => struck(S) || leg(S) === 'up' && (S.strike.run.veered || 0) > 25;
export const nearNow = S => range(S, S.strike.at).nm < SEES;
export function waitsSa(S) {
  if (S.sa.lock) return ''; const r = range(S, S.strike.at); return Math.abs(r.az) > WIDE ? 'He is too far off to the side. Turn towards the 8.' : below(S, find(S, S.strike.at)) ? 'He is too far under your nose. Let it come down.' : r.x / FT > HEARS ? 'It is still looking: he is too far away.' : 'It is listening.';
}
