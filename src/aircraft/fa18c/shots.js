/* ============================================================
   F/A-18C HORNET · AT THE GROUND: ROCKETS AND THE GUN
   Pages 390 to 393 of Chuck's guide. run() of kit/ground.js flies the dive and the nose is the student's. The pipper is where a
   rocket, or the rounds, would come down if they left now; round it stands a ring that unwinds with the range. IN RNG comes up
   over it, and then the Breakaway X: the run is over. A rocket leaves at each press, the gun fires as long as a burst lasts.
   The switches, the steps and everything else the bombs have too is strike.js.

     S.ag   burst  seconds of the burst that are left, in the time of the world
            x      seconds the Breakaway X has been up in this dive; dived: there has been a dive already
   The ranges in REACH are fitted to the rings on those pages. They are the trainer's own, and no step prints them.
   ============================================================ */
import { LET_GO } from '../kit/fight.js';
import { again, drop, FT, groundTick, impact, onGlass, refuse, run, sizeOf, strafe } from '../kit/ground.js';
import { bombMarks } from '../kit/sensors.js';
import { rounds } from './combat.js';
import { DRUM, WHY } from './plans.js';
import { burnt, busy, diving, drill, left, leg, ok, onLine, owes, pullCue, sent, target } from './strike.js';

export const shoots = S => ['rkt', 'gun'].includes(drill(S).by);
const gun = S => drill(S).by === 'gun';
/* feet in a straight line: where IN RNG comes up, and where the X does */
const REACH = { rkt: [10750, 5500], gun: [6300, 5300] }, BURST = .7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;

/* ---------------- the sight ---------------- */
/* Asked for many times in a frame, and a long sum: once for each place the jet is in. With the nose up at the sky there is none */
let last = { key: '', p: null };
function sight(S) {
  const a = S.air, m = S.strike.me, kind = drill(S).kind, key = [kind, m.n, m.e, m.drift, a.alt, a.hdg, a.pitch, a.bank, a.vs, a.tas].join();
  if (key !== last.key) last = { key, p: a.pitch > 5 ? null : impact(S, kind) };
  return last.p;
}
export const shotAt = S => { const p = sight(S); return p && p.on ? { x: p.on.x, y: p.on.y, far: p.slant / FT } : null; };
const slant = S => { const p = sight(S); return p ? p.slant : 1e9; };
const inReach = S => slant(S) < REACH[drill(S).by][0];
const tooNear = S => slant(S) < REACH[drill(S).by][1];
/* degrees on the glass from the pipper to him */
function beside(S) {
  const o = target(S), p = shotAt(S), g = onGlass(S, [o.n, o.e, S.strike.floor + sizeOf(o)[2] / 2]);
  return p && g ? Math.hypot(g.x - p.x, g.y - p.y) : 99;
}
const ON = .2;
export const pipperOn = S => diving(S) && beside(S) < ON;
export const inRng = S => diving(S) && inReach(S);
export const broken = S => S.ag.pull > 1;
/* he has been looked at for some seconds after the jet has come up, however early he was hit */
export const seenBurn = S => burnt(S, 3) && S.ag.pull > 4;

/* ---------------- the press and the trigger ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
function unset(S) {
  return refuse(S, [[onLine(S), 'No generator is on the line.'], [ok(S, 'arm'), 'MASTER ARM is at SAFE.'], [ok(S, 'ag'), 'Not in A/G: press the A/G master mode button.'], ...drill(S).order.filter(k => WHY[k]).map(k => [ok(S, k), WHY[k]])]);
}
const wrong = S => unset(S) || refuse(S, [[!burnt(S), 'It burns already.'],
  gun(S) ? [rounds(S) > 0, 'The drum is empty. The trainer fills it again.'] : [left(S).length > 0, 'The pods are empty. The trainer fills them again.'],
  [diving(S), leg(S) === 'up' ? 'This run is over: the nose is coming up.' : 'Not yet: the dive has not begun.'], [gun(S) || inReach(S), 'Not yet: wait for IN RNG over the reticle.']]);
export function shotRelease(sim) {
  const S = sim.S; if (gun(S)) return no(sim, 'That button is for what hangs under the wings. The gun has its trigger, on the front of the stick.');
  const why = wrong(S); if (why) return no(sim, why);
  const n = left(S)[0]; S.w.load[n][1]--; S.ag.fired = true;
  drop(S, { kind: drill(S).kind, side: n < 5 ? -1 : 1, own: { spread: .8, kill: 40 } });
  sim.emit('Rocket away.', 'good'); return true;
}
export function shotSqueeze(sim) {
  const S = sim.S; if (!gun(S)) return no(sim, 'The trigger is for the gun. Rockets leave with the weapon release button on the stick.');
  const why = wrong(S); if (why) return no(sim, why);
  S.ag.burst = BURST; S.ag.fired = true; return true;                       // a squeeze is one burst, however short the click
}

/* ---------------- a moment of it ---------------- */
export function shotPace(S) {
  const L = leg(S);
  if (busy(S)) return gun(S) && !S.fight.gun.on && S.ag.burst <= 0 ? 1.2 : .6;
  if (!diving(S)) return L === 'level' && owes(S) ? .5 : L === 'wait' || S.ag.dived && !burnt(S) ? 3 : L === 'level' && S.ag.ready < 2 ? 1 : 1.5;      // nobody has anything to do on the way round to another dive
  if (burnt(S)) return 1;
  if (owes(S)) return .3;
  const r = slant(S), [far, near] = REACH[drill(S).by], aside = beside(S);
  if (r < near) return 1.5;
  if (aside >= ON) return S.fight.stick.idle >= LET_GO ? clamp(aside / 2, .5, 2.5) : clamp(aside / 4, .1, 1);                // the way back on to him takes time of the world
  return r > far ? clamp((r - far) / 2500, .25, 2) : gun(S) ? .03 : .1;
}
export function shotFlies(sim, dt, real) {
  const S = sim.S, Q = drill(S), K = S.strike, T = S.ag;
  if (real > 0) {
    T.x = diving(S) && tooNear(S) ? T.x + real : 0; T.dived ||= diving(S);
    if (leg(S) === 'wait' && T.ready > 1.5) again(S, '');
  }
  /* something has gone: on until the X has been seen, or until nobody who turns so far away, or has hit long ago, gets to see one */
  const over = (T.x > 1.5 || beside(S) > 12 || burnt(S, 8)) && !S.fight.gun.on && T.burst <= 0;
  run(S, dt, { ...Q.plan, kind: Q.kind, ready: T.ready > 1.5, aim: s => shotAt(s) || { x: 0, y: -1 }, hold: over ? 0 : 99 }, real);
  groundTick(S, dt, real);
  if (gun(S)) {
    if (!diving(S)) T.burst = 0;
    strafe(S, dt, diving(S) && !burnt(S) && (S.sw.trigger === 'in' || T.burst > 0) && !unset(S), { kind: Q.kind, rate: 100, rounds: DRUM });
    T.burst = Math.max(0, T.burst - dt * K.pace);
  }
  if (real > 0) {
    const L = leg(S);
    if ((L === 'start' || L === 'level') && !sent(S)) { T.fired = false; T.pull = 0; }
    if (T.fired && ['up', 'away'].includes(L)) T.pull += real;
  }
}

/* ---------------- what the steps ask ---------------- */
export const shotFires = S => sent(S) ? '' : owes(S) || (pipperOn(S) && inReach(S) && !tooNear(S) ? S.fight.trigger : '');
export function shotAwaits(S, what) {
  if (burnt(S)) return what === 'x' && !broken(S) ? diving(S) ? 'It is hit. Going in until the X comes up.' : 'The nose comes up.' : '';
  if (busy(S)) return ['hit', 'x'].includes(what) ? gun(S) ? 'The rounds are on their way.' : 'The rocket is on its way.' : '';
  if (owes(S)) return '';
  const L = leg(S), who = drill(S).who;
  if (!diving(S)) return L === 'up' ? 'Up and round again: another dive comes.' : L === 'roll' ? 'The nose goes down.' : L === 'wait' ? 'Round to the start again: then the dive begins.' : 'Level still: the dive begins in a moment.';
  if (what === 'dive') return '';
  if (tooNear(S)) return 'The Breakaway X is up: this run is over. Up and round again.';
  if (beside(S) >= ON) return `The pipper is beside the ${who}. Hands off, and the trainer brings it on.`;
  return what === 'dot' || inReach(S) ? '' : 'Going in: wait for IN RNG.';
}

/* ---------------- the HUD's marks, and the STORES page ---------------- */
export function shotMarks(S) {
  const m = S.sms, v = bombMarks(S, 'mk82', null).fpm, d = { mode: '', fpm: [r2(v.x), r2(v.y)] };
  if (!m.sta && !m.gun) return d;
  d.mode = m.sta ? m.rkt : m.cannon;
  d.left = m.sta ? 'RKT ' + String(left(S).reduce((n, i) => n + S.w.load[i][1], 0)).padStart(3) : 'GUN ' + (rounds(S) || 'XXX');
  d.pull = pullCue(S, v);
  const own = m.sta === !gun(S), p = own && d.mode === 'CCIP' ? sight(S) : null;      // the other weapon is not worked out in this drill
  if (p && p.on) Object.assign(d, { ring: [r2(p.on.x), r2(p.on.y)], arc: Math.round(Math.min(12, p.slant / 1000) * 20) / 20, top: REACH[drill(S).by][0] / 1000, rng: inReach(S) ? 1 : 0, x: tooNear(S) ? 1 : 0 });
  return d;
}
export const shotStores = S => { const { sta, gun: g, rkt, fire, mtr, cannon } = S.sms; return { shots: 1, sta: sta ? 1 : 0, gun: g ? 1 : 0, rkt, fire, mtr, cannon, shot: S.w.round, rate: S.w.rate, at: sta ? left(S)[0] || 0 : 0 }; };
