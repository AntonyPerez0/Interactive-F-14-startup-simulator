/* ============================================================
   F/A-18C HORNET · AT THE GROUND
   The bombing drills of Chuck's guide, pages 373 to 389, and what rockets and the gun (shots.js, pages 390 to 393) share
   with them. The table is in plans.js, the STORES page and its UFC in sms.js, what stands down there and what falls on it in S.strike (kit/ground.js), the HUD's marks in
   instruments/bombsight.js.

   What is flown by GPS has all of it in gps.js, and only comes in by the doors here.

   CCIP: run() of kit/ground.js flies the dive, the nose is the student's, and the bombs go at the press when the
   cross is on him. AUTO: this file flies level. In a shallow dive the TDC marks the place, the computer counts down
   (REL) and lets go while the button is held.

     S.ag   ready   seconds since the last switch was right
            held    the release button is kept in (AUTO)
            slew    the diamond is on its way to the target
            fired   something has left on this pass; turned: and he has been turned away long enough
            lost    seconds the cross has been past him with nothing let go
   ============================================================ */
import { fightTick, LET_GO, off180 } from '../kit/fight.js';
import { again, drop, find, foesFrom, FT, groundTick, heightOver, impact, onGlass, pathOf, range, RAD, refuse, release, run, sinks, solve, speedOf, strikeState, tell, under, velocity } from '../kit/ground.js';
import { bombMarks } from '../kit/sensors.js';
import { figures } from '../../core/flight.js';
import { rounds, volts } from './combat.js';
import { DRUM, RUNS, WHY } from './plans.js';
import { MENUS, OPTIONS, PARENT, progOf, SETS, smsState } from './sms.js';
import { gpsArrive, gpsFrame, gpsMarks, gpsRelease, gpsSeen, gpsSense, gpsTdc } from './gps.js';
import { shoots, shotAwaits, shotFires, shotFlies, shotMarks, shotPace, shotRelease, shotStores } from './shots.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const drill = S => (S.strike && RUNS[S.air.scene]) || null;
const hang = l => Object.fromEntries(Object.entries(l).map(([n, q]) => [n, [...q, q[1]]]));

export function arrive(S) {
  const Q = structuredClone(RUNS[S.air.scene]); if (!Q) return;
  if (Q.by === 'gps') return gpsArrive(S, S.air.scene);
  S.w.load = hang(Q.load); S.w.sel = ''; S.strike = strikeState(Q.strike); foesFrom(S, ...Q.foes); S.sms = smsState();
  S.ag = { ready: 0, held: false, slew: false, fired: false, turned: 0, lost: 0, steady: 0, pull: 0, away: 0, dry: 0, burst: 0, x: 0 };
  if (Q.by === 'rkt') Object.assign(S.fight, { trigger: 'wpnRel', once: 'Fire' });
  else if (Q.by !== 'gun') Object.assign(S.fight, { trigger: 'wpnRel', once: 'Hold', held: true });
  if (shoots(S)) { S.sms.sta = Q.by === 'gun'; Object.assign(S.w, { round: 'm50', rate: 'lo' }); }
  if (Q.by === 'auto') begin(S);
}

/* ---------------- how it stands ---------------- */
export const leg = S => (drill(S).by === 'auto' ? S.ag.leg : S.strike.run ? S.strike.run.leg : 'start');
export const diving = S => drill(S).by !== 'auto' && ['aim', 'hold'].includes(leg(S));
export const busy = S => S.strike.queue.length > 0 || S.strike.falling.some(f => f.over === null) || S.fight.gun.on || S.strike.rounds.length > 0 || !!S.strike.salvo;
export const burnt = (S, secs = 0) => S.fight.foes.every(f => { const o = find(S, f.id); return o.gone !== null && o.gone >= secs; });
export const sent = S => busy(S) || burnt(S);
export const target = S => find(S, S.strike.at);
/* what the TDC marks in AUTO: the middle between the two of them */
const AIM = { n: 0, e: 0 };
/* feet the place it would hit lies beyond him (less than nought: short of him), and to the right of him */
export function off(S) {
  const o = target(S), p = impact(S, drill(S).kind), v = velocity(S), h = Math.atan2(v[1], v[0]);
  if (!p) return { long: -1e9, right: 0 };
  const n = p.n - o.n, e = p.e - o.e;
  return { long: n * Math.cos(h) + e * Math.sin(h), right: e * Math.cos(h) - n * Math.sin(h) };
}
const ON = { mk82: 70, mk20: 120 };
const WIDE = 70;
const near = S => { const a = off(S), on = ON[drill(S).kind]; return Math.abs(a.long) <= on && Math.abs(a.right) <= WIDE; };
const solved = S => solve(S, drill(S).kind, S.strike.mark, { n: 2, gap: 500 });
const miss = S => (S.strike.mark ? Math.hypot(S.strike.mark.n - AIM.n, S.strike.mark.e - AIM.e) : 1e9);
export const onAim = S => miss(S) < 30;
/* seconds until it goes by itself, while it still can */
export const toGo = S => { const q = onAim(S) && solved(S); return q && q.t !== null ? q.t : 1e9; };
const CUE = 10;

/* ---------------- the switches ----------------
   need(S, k): the id of what to press for k, or '' when it stands right. owes(S, before): the first of them, in the
   guide's order, that does not, up to `before`. Whatever was skipped or knocked out is found by that. */
const page = S => (S.sw.ddiLBright === 'off' ? 'hudNightL' : S.ddiPage.l === 'stores' ? '' : S.ddiPage.l === 'tac' ? 'hpbL5' : 'hpbL18');
/* out of a list of choices that is not wanted: the one that already holds, which changes nothing */
const close = S => { const m = S.sms.menu; return m ? 'hpbL' + MENUS[m](drill(S).bomb)[progOf(S)[m]] : ''; };
export function ok(S, k) {
  const m = S.sms, p = progOf(S), w = drill(S).want;
  if (k in SETS) return SETS[k].is(S) === w[k];
  if (k === 'arm') return S.sw.hudArm === 'arm';
  if (k === 'ag') return S.sw.masterModeAG === 'ag';
  if (k === 'sta') return m.sta;
  if (k === 'prog') return m.prog === drill(S).prog;
  if (k === 'mode' || k === 'mfuz') return p[k] === w[k];
  if (k === 'efuz') return w.efuz.includes(p.efuz);
  if (k === 'drag' || OPTIONS.includes(k)) return p[k] === w[k] && !!m.picked[k + m.prog];
  if (k === 'ht') return p.ht === w.ht;
  if (k === 'tdc') return m.tdc === 'hud';
  if (k === 'dsg') return !!S.strike.mark;
  return onAim(S);                                                          // slew
}
export function need(S, k) {
  if (k === 'view') return volts(S) || (S.sw.hudBright === 'on' ? '' : 'hudBrt');
  if (ok(S, k)) return '';
  if (k === 'arm') return 'hudArm';
  if (k === 'ag') return 'hudAG';
  if (k === 'tdc') return 'sensorSel';
  if (k === 'dsg') return 'tdcPress';
  if (k === 'slew') return S.ag.slew ? '' : 'tdc';
  const m = S.sms;
  if (OPTIONS.includes(k) && m.ufc) return m.opt !== k ? 'hudOpt' + (OPTIONS.indexOf(k) + 1) : m.typed !== String(drill(S).want[k]) ? 'hudKeypad' : 'hudEnt';
  if (page(S)) return page(S);
  if (k in SETS) return 'hpbL' + SETS[k].n;
  if (k in PARENT && m.sta) return m.menu === k ? 'hpbL' + MENUS[k](drill(S).bomb)[[].concat(drill(S).want[k])[0]] : close(S) || 'hpbL' + PARENT[k];
  return close(S) || (!m.sta ? 'hpbL6' : k === 'prog' ? 'hpbL20' : k === 'ht' ? 'hpbL1' : 'hpbL14');
}
export function owes(S, before) {
  if (!drill(S)) return '';
  for (const k of ['view', ...drill(S).order]) {
    if (k === before) break;
    if (k === 'dsg' && !onVv(S)) return '';                                  // nothing to press until the nose has got there
    const id = need(S, k); if (id) return id;
  }
  return '';
}
export const toFire = S => (sent(S) ? '' : owes(S));
/* the release button, once everything is set and it is the moment for it */
export const fires = S => {
  if (shoots(S)) return shotFires(S);
  if (sent(S)) return '';
  const id = owes(S); if (id) return id;
  if (drill(S).by === 'ccip') return diving(S) && near(S) ? 'wpnRel' : '';
  return !S.ag.held && toGo(S) <= CUE && toGo(S) > -1 ? 'wpnRel' : '';
};

/* ---------------- the press ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const onLine = S => S.eng.L.gen || S.eng.R.gen;
export const left = S => drill(S).drop.filter(n => S.w.load[n][1] > 0);
function wrong(S) {
  const Q = drill(S);
  const switches = refuse(S, [[onLine(S), 'No generator is on the line.'], [ok(S, 'arm'), 'MASTER ARM is at SAFE.'], [ok(S, 'ag'), 'Not in A/G: press the A/G master mode button.'],
    ...Q.order.filter(k => WHY[k]).map(k => [ok(S, k), WHY[k]]), [!busy(S), 'They are on their way already.'], [!burnt(S), 'It burns already.'], [left(S).length > 0, 'There are no bombs left. The trainer hangs new ones on.']]);
  if (switches) return switches;
  if (Q.by === 'auto') return !onAim(S) ? `The diamond is ${Math.round(miss(S) / 10) * 10} ft from the ${Q.who}: slew it on with the TDC first.` : leg(S) !== 'in' ? 'This pass is over: another one comes.' : '';
  if (!diving(S)) return 'Not yet: the dive has not begun.';
  const a = off(S), ft = v => Math.round(Math.abs(v) / 10) * 10, who = Q.who;
  if (Math.abs(a.right) > WIDE) return `The cross is ${ft(a.right)} ft to the ${a.right > 0 ? 'right' : 'left'} of the ${who}.`;
  return a.long < -ON[Q.kind] ? `Too early: the cross is still ${ft(a.long)} ft short of the ${who}.` : a.long > ON[Q.kind] ? `Too late: the cross is ${ft(a.long)} ft beyond the ${who}.` : '';
}
/* one from each of two stations */
function gone(S) { for (const n of left(S).slice(0, 2)) S.w.load[n][1]--; S.ag.fired = true; }
export function groundRelease(sim) {
  const S = sim.S, Q = drill(S); if (S.gps) return gpsRelease(sim); if (shoots(S)) return shotRelease(sim);
  const why = wrong(S); if (why) { sim.set('wpnRel', 'out'); return no(sim, why); }
  if (Q.by === 'auto') { S.ag.held = true; return true; }
  drop(S, { kind: Q.kind, n: 2, gap: 500, ...(Q.want.ht ? { own: { open: progOf(S).ht } } : {}) });
  gone(S); sim.emit('Bombs gone.', 'good'); return true;
}

/* ---------------- the sensor switch and the TDC (AUTO) ---------------- */
export function groundSense(sim, to) {
  const S = sim.S; if (S.gps) return gpsSense(sim, to);
  if (to !== 'fwd') return;
  if (drill(S).by !== 'auto') return no(sim, 'Nothing in this drill wants the TDC moved.');
  if (S.sw.masterModeAG !== 'ag') return no(sim, 'Not in A/G: press the A/G master mode button first.');
  S.sms.tdc = 'hud';
}
/* where you are going, on the glass */
const course = S => bombMarks(S, drill(S).kind, null).fpm;
export function groundTdc(sim, what) {
  const S = sim.S; if (S.gps) return gpsTdc(sim, what);
  if (drill(S).by !== 'auto') return no(sim, 'Nothing in this drill wants the TDC.');
  if (!ok(S, 'tdc')) return no(sim, WHY.tdc);
  if (what === 'slew') { if (!S.strike.mark) return no(sim, 'Nothing is designated yet: depress the TDC first.'); S.ag.slew = true; return; }
  const v = course(S), p = under(S, v.x, v.y);
  if (!p) return no(sim, 'The velocity vector is on the sky: there is no ground there to designate.');
  /* With the velocity vector on them the diamond comes to rest a little off: at a shallow angle a degree is a long way on the ground */
  const on = Math.hypot(p.n - AIM.n, p.e - AIM.e) < 1500, a = S.air.hdg * RAD;
  S.strike.mark = on ? { n: AIM.n - 600 * Math.cos(a) - 250 * Math.sin(a), e: AIM.e - 600 * Math.sin(a) + 250 * Math.cos(a) } : { n: p.n, e: p.e };
  S.ag.slew = false;
}

/* ---------------- level, and the computer lets go (AUTO) ---------------- */
function begin(S) {
  const Q = RUNS[S.air.scene], s = Q.start, a = S.air, h = s.hdg * RAD;
  S.strike.me = { n: -Math.cos(h) * s.nm * FT, e: -Math.sin(h) * s.nm * FT };
  Object.assign(a, { alt: S.strike.floor + s.up, ias: s.ias, hdg: s.hdg, pitch: 2, bank: 0, vs: 0, g: 1 });
  figures(a); S.strike.mark = null; S.strike.run = null;
  Object.assign(S.ag, { leg: 'in', held: false, slew: false, fired: false, turned: 0, away: 0 });
}
const restart = (S, why) => { if (why) S.strike.says.push([why + ' You start the run again.', 'warn']); begin(S); S.fight.stick.idle = LET_GO; };
function fly(S, dt, real) {
  const a = S.air, T = S.ag, K = S.strike, w = dt * K.pace, h = Math.max(w, real * .5), st = S.fight.stick, held = st.idle < LET_GO;
  const r = range(S, K.mark || AIM), path = pathOf(S);
  S.fight.chase = T.leg === 'in' && !sent(S);
  let turn = 0, to = 0;
  if (T.leg === 'in') {
    turn = held && S.fight.chase ? st.x * 5 * h : clamp(off180(r.brg - a.hdg), -5 * h, 5 * h);
    to = held && S.fight.chase ? Math.max(st.y * 10, heightOver(S) < 3000 ? 5 : -30) : ok(S, 'tdc') && !K.mark ? r.el : 0;
  } else if (!K.queue.length) { T.away += w; turn = clamp(off180(RUNS[S.air.scene].start.hdg + 60 - a.hdg), -6 * h, 6 * h); }
  a.hdg += turn;
  const p = path + clamp(to - path, -3 * h, 3 * h);
  a.pitch = p + 2; a.bank = clamp(turn / Math.max(h, 1e-3) * 7, -45, 45); a.vs = speedOf(S) * Math.sin(p * RAD) * 60;
  a.aoa = 2; figures(a); a.flown = true;
  if (T.slew && K.mark) {
    const n = AIM.n - K.mark.n, e = AIM.e - K.mark.e, d = Math.hypot(n, e), go = Math.min(d, Math.max(600, d * 1.5) * real);
    if (d < 1) T.slew = false; else { K.mark.n += n / d * go; K.mark.e += e / d * go; }
  }
}
/* the world never stops: it slows while something is still to be pressed, and hurries while there is only the way to go */
function pace(S) {
  if (shoots(S)) return shotPace(S);
  const Q = drill(S), T = S.ag, calm = clamp(T.ready / 2, 0, 1);
  if (Q.by === 'auto') {
    if (busy(S)) return T.leg === 'away' ? 2.5 : 1.5;
    if (T.leg !== 'in' || burnt(S)) return 1;
    if (owes(S) || !onAim(S) && !T.slew) return clamp((range(S, AIM).x / FT - 9) / 6, .02, 1);
    const t = toGo(S);
    if (T.slew) return .3;
    return T.held ? t > 15 ? 5 : t > 3 ? 2.5 : 1 : t > 25 ? 6 : t > 12 ? 4 : t > 8 ? 2 : t > 4 ? .5 : .03;
  }
  const L = leg(S);
  if (busy(S)) return .6;
  if (L !== 'aim') return L === 'level' && owes(S) ? .5 : L === 'wait' ? 3 : L === 'level' && calm < 1 ? 1 : 1.5;
  if (burnt(S)) return 1;
  if (owes(S)) return .3;
  const a = off(S), on = ON[Q.kind];
  if (a.long > on) return 1;
  if (a.long >= -on) return Math.abs(a.right) <= WIDE ? .008 : S.fight.stick.idle >= LET_GO ? .3 : .05;
  /* where it would hit creeps on to him slowly in a dive: by the seconds of the world until it is there */
  const rate = (off(later(S, .2)).long - a.long) / .2;
  return clamp((-a.long - on) / Math.max(20, rate) / 4, .25, 3);
}
/* as it is so many seconds on, straight ahead */
function later(S, t) { const v = velocity(S), m = S.strike.me; return { ...S, air: { ...S.air, alt: S.air.alt + v[2] * t }, strike: { ...S.strike, me: { ...m, n: m.n + v[0] * t, e: m.e + v[1] * t } } }; }
const LATE = 'Too late: the cross has gone past it.';
export function groundFrame(sim, clock, real) {
  if (sim.S.gps) return gpsFrame(sim, clock, real);
  const dt = real > 0 ? Math.min(clock, real) : clock, S = sim.S, Q = drill(S), K = S.strike, T = S.ag;      // a speeded-up clock hurries nothing here
  if (real > 0) { T.ready = owes(S) ? 0 : T.ready + real; K.pace += (pace(S) - K.pace) * Math.min(1, 8 * real); }
  if (Q.by === 'auto') {
    if (dt > 0 && real > 0) {
      fly(S, dt, real);
      if (T.held && S.sw.wpnRel === 'in' && T.leg === 'in' && !wrong(S)) {
        const q = release(S, dt, true, { kind: Q.kind, n: 2, gap: 500 });
        if (q && q.went) { gone(S); T.held = false; sim.set('wpnRel', 'out'); sim.emit('Bombs gone.', 'good'); T.leg = 'away'; }
      }
      if (S.sw.wpnRel !== 'in') T.held = false;
    }
    const was = S.air.alt;
    groundTick(S, dt, real);
    if (dt > 0 && real > 0) S.air.alt = was + S.air.vs / 60 * dt * K.pace;
    if (real > 0) {
      T.turned = T.leg === 'away' && T.away > 5 ? 1 : 0;
      const q = T.leg === 'in' && onAim(S) && !sent(S) ? solved(S) : null;
      if (q && q.t !== null && q.t < -2) restart(S, 'Too late for this pass: they were not let go.');
      else if (T.leg === 'in' && !sent(S) && range(S, AIM).along < 2 * FT) restart(S, 'You are past them.');
      else if (T.leg === 'in' && !sent(S) && S.fight.stick.idle >= LET_GO && Math.abs(range(S, AIM).az) > 45) restart(S, 'You have turned away from them.');      // the way back would be a long one
      else if (T.leg === 'away' && !busy(S) && !burnt(S)) restart(S, 'Something still stands.');
    }
  } else if (shoots(S)) shotFlies(sim, dt, real);
  else {
    if (real > 0) {
      const L = leg(S), a = L === 'aim' && !sent(S) ? off(S) : null;
      T.lost = a && a.long > ON[Q.kind] && S.fight.stick.idle >= LET_GO ? T.lost + real : 0;
      if (L === 'wait' && T.ready > 1.5) again(S, '');
    }
    run(S, dt, { ...Q.plan, kind: Q.kind, ready: T.ready > 1.5, quit: T.lost > 1.5 ? LATE : '' }, real);
    groundTick(S, dt, real);
    if (real > 0) {
      const L = leg(S);
      T.steady = L === 'aim' && Math.abs(off(S).right) < 120 ? T.steady + real : 0;
      if (L === 'start' || L === 'level') { if (!sent(S)) T.fired = false; T.pull = 0; }
      T.pull = L === 'up' && T.fired ? T.pull + real : T.pull;
    }
  }
  /* nobody runs out */
  const gun = Q.by === 'gun', none = gun ? !rounds(S) : !left(S).length;
  if (real > 0) { T.dry = none && !busy(S) && !burnt(S) ? T.dry + real : 0; if (T.dry > 2) { T.dry = 0; if (gun) S.fight.gun.fired = 0; else S.w.load = hang(Q.load); sim.emit(gun ? `The drum is empty. The trainer fills it again: ${DRUM} rounds.` : 'Those were the last. The trainer hangs new ones on.', 'info'); } }
  fightTick(S, dt, real); tell(sim);
}

/* ---------------- what the steps say ----------------
   Why there is nothing to press just now; '' while there is, or while a switch is wrong: then that is the hint */
export function awaits(S, what) {
  if (shoots(S)) return shotAwaits(S, what);
  const Q = drill(S);
  if (burnt(S)) return '';
  if (busy(S)) return what === 'hit' || what === 'away' ? 'They are falling.' : '';
  if (owes(S, what === 'vv' ? 'dsg' : undefined)) return '';
  if (Q.by === 'auto') {
    if (S.ag.slew) return what === 'vv' ? '' : 'The diamond is going to them.';
    if (!onVv(S)) return 'The nose goes down to them.';
    if (what === 'vv' || what === 'dsg' || what === 'slew') return '';
    const t = toGo(S), secs = Math.ceil(t);
    if (what === 'level') return lined(S) ? '' : 'Levelling off, on to the line.';
    if (what === 'cue') return t <= CUE ? '' : `${secs} s to release.`;
    if (S.ag.held) return 'Held: they go at 0 REL. In DCS your thumb stays on the button.';
    return t > CUE ? `${secs} s to release: wait for the cue.` : '';
  }
  const L = leg(S);
  if (!diving(S)) return L === 'up' ? 'Up and round again: another dive comes.' : L === 'roll' ? 'The nose goes down.' : L === 'wait' ? 'Round to the start again: then the dive begins.' : 'Level still: the dive begins in a moment.';
  if (what === 'dive') return '';
  if (what === 'line') return Math.abs(off(S).right) < 120 ? '' : `The fall line is beside the ${Q.who}. Hands off, and the trainer brings it back.`;
  const p = bombMarks(S, Q.kind, null, { floor: FLOOR });
  if (what === 'cross') return p.shown && !p.held ? '' : 'Going down: the cross is not on the glass yet.';
  if (what === 'pull' && S.ag.fired) return 'The nose comes up.';
  const a = off(S);
  if (near(S)) return '';
  return Math.abs(a.right) > WIDE ? `The cross is beside the ${Q.who}. Hands off, and the trainer brings it over.` : a.long < 0 ? `Not yet: the cross is ${Math.round(-a.long / 10) * 10} ft short of the ${Q.who}.` : 'Too late: it has gone past. Up and round again.';
}
const onVv = S => !!S.strike.mark || Math.abs(pathOf(S) - range(S, AIM).el) < .5;
export const vvOn = S => ok(S, 'tdc') && onVv(S);
export const lined = S => Math.abs(pathOf(S)) < 1 && onAim(S) && Math.abs(range(S, AIM).az) < 3;
export const lineUp = S => diving(S) && S.ag.steady > 1.5;
export const crossUp = S => { if (!diving(S)) return false; const p = bombMarks(S, drill(S).kind, null, { floor: FLOOR }); return !!p.shown && !p.held; };
export const cued = S => toGo(S) <= CUE;
export const pulled = S => S.ag.pull > 1;
export const turned = S => !!S.ag.turned;
/* room for the picture from outside: the bombs are gone and the nose is off him */
export const offHim = S => S.gps ? gpsSeen(S) : !!drill(S) && S.ag.fired && !(diving(S) && !sent(S));

/* ---------------- the HUD's marks, and what the STORES page shows ---------------- */
const FLOOR = 11;
/* the pull-up cue creeps up to the velocity vector `v` as the ground comes near what a pull-out needs */
export const pullCue = (S, v) => Math.round((v.y - clamp((heightOver(S) - sinks(4, speedOf(S), pathOf(S)) - 1000) / 1500, 0, 3.1)) * 100) / 100;
export function hudMarks(S) {
  if (S.gps) return gpsMarks(S);
  const Q = drill(S), m = S.sms;
  if (!Q || S.sw.masterModeAG !== 'ag') return null;
  if (shoots(S)) return shotMarks(S);
  const mode = m.sta ? progOf(S).mode : '', mark = S.strike.mark, B = bombMarks(S, Q.kind, mark, { floor: FLOOR, n: 2, gap: 500, from: CUE }), r = v => Math.round(v * 100) / 100, P = p => p && [r(p.x), r(p.y)], v = B.fpm;
  const d = { mode, fpm: P(v) };
  if (m.tdc === 'hud' && !mark) d.ball = P(v);
  if (!mode) return d;
  if (mode === 'CCIP' && B.shown) { d.line = P(B.shown); if (B.held) d.bar = r(Math.max(-FLOOR, v.y - clamp(6.5 - B.under * .3, 1, 6.5))); else d.cross = P(B.shown); }
  if (S.strike.things.length) d.pull = pullCue(S, v);
  if (mark) {
    const g = onGlass(S, mark), held = !g || Math.abs(g.x) > 7.5 || g.y < -FLOOR || g.y > 3.5;
    d.td = g ? [r(clamp(g.x, -7.5, 7.5)), r(clamp(g.y, -FLOOR, 3.5))] : [0, -FLOOR]; d.tdOff = held ? 1 : 0;
    d.tgt = (range(S, mark).x / FT).toFixed(1);
    if (mode === 'AUTO' && B.steer && B.steer.top && B.steer.foot) {
      d.asl = [P(B.steer.top), P(B.steer.foot)];
      if (B.t !== null && !S.ag.fired) { d.rel = Math.min(99, Math.max(0, Math.ceil(B.t))); if (B.t <= CUE) d.cue = [r(B.steer.mid.x), r(v.y + B.cue * 9)]; }
    }
  }
  const f = S.strike.falling.find(q => q.over === null && q.end);
  if (f) d.tti = Math.max(0, Math.ceil(f.end.t - f.t));
  return d;
}
export const smsData = S => (S.sms && S.sw.masterModeAG === 'ag' ? shoots(S) ? shotStores(S) : { sta: S.sms.sta ? 1 : 0, bomb: drill(S).bomb, menu: S.sms.menu, prog: S.sms.prog, ufc: S.sms.ufc ? 1 : 0, ...progOf(S) } : null);
