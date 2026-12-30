/* ============================================================
   F-16C VIPER · THE FIGHT
   The stores, the radar, the seekers and the dispensers, and who is out there. The HUD, the helmet, the two
   displays and the warning scope only read what is kept here, and all of them read the same man in S.fight.
   What each switch does and where the marks are is from Chuck's F-16C guide: the gun 528-537, the Sidewinders 538-552,
   the AMRAAM 553-570, the radar 172-212, the warning receiver and the dispensers 574-595.

   S.w    the stores: the master mode, what hangs where, the missile that is up and how its seeker is set
   S.r    the radar: its mode and scales, the cursor, what it has seen, who is bugged and whether it is a lock
   S.cm   chaff and flares
   S.nav  where you are and where steerpoint 1 is, nm north and east of the bullseye
   S.tac  how far the drill has got: which of them is flown is S.air.scene
   The A-G master mode is in strike.js and its drills in runs.js: mode() says 'ag' then, and the presses go there.
   ============================================================ */
import { fightTick, gunTick, turnsWith, closes, closure, glass, putOn, aim, launch, launchAt, dodge, offBeam, azOf, bullet, timeTo, off180 } from '../kit/fight.js';
import { groundMode, hand, pickle, step as nextDelivery } from './strike.js';
import { arrive, burst, frame, now, sight, scope } from './runs.js';
export const GUN = 510;                                                        // the air drills'; at the ground it is the drum of strike.js

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, FT = 6076.12;
export const TYPES = {
  C: { name: 'A120C', group: 'MRM', kind: 'aim120', tof: r => 1.6 * r + .8 },
  M: { name: 'A-9LM', group: 'SRM', kind: 'aim9m', tof: r => 1.5 + 3.1 * r },
  X: { name: 'A-9X', group: 'HOB-V', kind: 'aim9x', tof: r => 1.4 + 2.9 * r },
};
const ORDER = ['X', 'M', 'C'], STATIONS = [1, 2, 3, 7, 8, 9], SCALES = [10, 20, 40, 80, 160];
/* where each hangs: feet right, up and forward of the eye */
const HUNG = { 1: [-15.5, -2.5, -6], 2: [-13, -4.5, -5], 3: [-10, -4.5, -4], 7: [10, -4.5, -4], 8: [13, -4.5, -5], 9: [15.5, -2.5, -6] };

export const arms = () => ({
  w: { aa: false, load: { 1: 'X', 2: 'C', 3: 'C', 7: 'C', 8: 'C', 9: 'X' }, typ: { aam: 'C', dgft: 'X', msl: 'C' }, at: { C: 3, M: 3, X: 1 }, gun: false, spot: 'spot', los: 'slave', cool: false, cold: 0, free: false, wspan: 33, key: '', most: 1.2 },
  r: { mode: 'rws', sub: 'norad', rng: 40, az: 6, bar: 4, soi: 'hud', cur: { x: 0, r: 20 }, go: -1, p: {}, bug: -1, stt: false, hmcs: false, t: 0, was: 'nav' },
  cm: { ch: 60, fl: 60, left: 0, t: 0, p: null, out: 0 },
  nav: { me: [0, 0], stp: [0, 0] },
  tac: { burst: 0, t: 0, on: false, shot: -1, at: null, beaten: false }, look: null,
});

/* ---------------- what is up ---------------- */
export const mode = S => S.sw.dgft === 'dogfight' ? 'dgft' : S.sw.dgft === 'msl' ? 'msl' : S.w.aa ? 'aam' : groundMode(S) ? 'ag' : 'nav';
export const aerial = S => !['nav', 'ag'].includes(mode(S));
export const typeOf = S => aerial(S) ? S.w.typ[mode(S)] : null;
export const left = (S, k = typeOf(S)) => STATIONS.filter(n => S.w.load[n] === k);
export const station = S => { const k = typeOf(S), all = left(S, k); return all.includes(S.w.at[k]) ? S.w.at[k] : all[0] || 0; };
/* a missile is up: not while the gun has the A-A page to itself */
export const round = S => { const m = mode(S); return m === 'nav' || m === 'aam' && S.w.gun ? null : TYPES[typeOf(S)] || null; };
/* from one place to another: which way, and how far in nm */
const way = ([n, e], [N, E]) => ({ brg: Math.round((Math.atan2(E - e, N - n) / RAD + 360) % 360), nm: Math.hypot(N - n, E - e) });
export const fromBull = (S, az, rng) => { const [n, e] = S.nav.me, h = (S.air.hdg + (az || 0)) * RAD, r = rng || 0; return way([0, 0], [n + r * Math.cos(h), e + r * Math.sin(h)]); };      // you, or somebody az degrees off your nose at that range
export const steerpoint = S => way(S.nav.me, S.nav.stp);
export const armed = S => S.sw.masterArm === 'arm';
export const gunSight = S => mode(S) === 'dgft' || mode(S) === 'aam' && S.w.gun;
export const gunHot = S => gunSight(S) && armed(S) && S.fight.gun.fired < GUN;
const heat = S => { const q = round(S); return !!q && q.group !== 'MRM'; };

/* ---------------- the radar ---------------- */
export const radarOn = S => S.power && S.sw.fcrPwr === 'on' && S.sw.rfSw !== 'silent';
export const quiet = S => !radarOn(S) || mode(S) === 'dgft' && S.r.sub === 'norad' && S.r.bug < 0;       // NO RAD in the HUD
export const target = S => S.fight.foes[S.r.bug] || null;
const alive = f => !!f && f.gone === null;
export const locked = S => S.r.stt && alive(target(S));
/* where the helmet looks, or null while the head is straight ahead or the helmet is dark */
export const helmet = S => S.sw.hmcsInt !== 'off' && S.look ? S.look : null;
/* the launch zone, nm: how far it goes at all, how far if he turns and runs, how near is too near, and where an AMRAAM finds him by itself */
export function zone(S) {
  const q = round(S), f = target(S); if (!q || !alive(f)) return null;
  const at = clamp((closure(S, f) + 200) / 1300, 0, 1);                   // coming at you it reaches further
  if (q.group === 'MRM') return { aero: 13 + 10 * at, turn: 4 + 3.2 * at, pit: 8, min: .5, scale: f.rng > 20 ? 40 : 20 };
  return q.kind === 'aim9x' ? { aero: 5, turn: 4, min: .2, scale: 5 } : { aero: 4.8, turn: 1.6 + 1.4 * at, min: .25, scale: 5 };
}
/* seconds until an AMRAAM let go at this range finds him by itself, and what is left of that for one that is on its way */
const alone = r => Math.max(0, 1.9 * (r - 9.2));
export const countdowns = S => {
  const f = target(S), q = round(S), out = [];
  if (q && q.group === 'MRM' && alive(f) && f.rng < zone(S).aero) { const a = alone(f.rng); out.push(a > .5 ? 'A' + Math.ceil(a) : 'T' + Math.ceil(q.tof(f.rng))); }
  const s = S.fight.shots.filter(o => o.kind === 'aim120' && !o.at_me && !o.blind && o.t < o.tof && (S.r.bug < 0 || o.foe === S.r.bug)).at(-1);
  if (s) out.push(s.t < s.go ? 'A' + Math.ceil(s.go - s.t) : 'T' + Math.ceil(s.tof - s.t));
  return out;
};
export const inbound = (S, i) => S.fight.shots.find(o => !o.at_me && !o.blind && o.foe === i && o.t < o.tof);
/* the steering circle and the small one in it: how far off your nose has to come, as a part of the big one's radius */
export const steering = S => { const f = target(S), z = zone(S); if (!z) return null; const near = f.rng < z.aero; return { big: near ? 1 : .23, x: clamp(azOf(S, f) * .3, -4.5, 4.5) }; };
export const steered = S => { const s = steering(S); return !!s && Math.abs(s.x) < 3.4 * s.big; };

/* ---------------- a heat seeker ----------------
   Caged it looks 3 degrees under the gun cross, or where the radar or the helmet points it. Sat on somebody warm it growls. Uncaged then, it holds him. */
const CAGED = { x: 0, y: -3 };
export function seeker(S) {
  if (!heat(S)) return null;
  const w = S.w, f = w.free ? S.fight.foes[w.free - 1] : null, half = w.spot === 'spot' ? 1.87 : 2.87;
  if (alive(f)) return { ...glass(S, f), half, on: f, held: true };
  const h = helmet(S), at = w.los === 'slave' ? locked(S) ? glass(S, target(S)) : CAGED : h || CAGED;
  const reach = w.cool ? w.spot === 'spot' ? 6 : 4 : 1;
  const on = S.fight.foes.find(q => { if (!alive(q) || q.rng > reach) return false; const g = glass(S, q); return Math.hypot(g.x - at.x, g.y - at.y) < half; }) || null;
  return { ...at, half, on, held: false };
}
export const growls = S => { const k = seeker(S); return !!k && !!k.on; };
export const holds = S => { const k = seeker(S); return !!k && k.held; };
export const tone = S => holds(S) ? 'lock' : growls(S) ? 'growl' : null;

/* ---------------- where the HUD has its marks ---------------- */
const inHud = p => Math.abs(p.x) < 8.4 && p.y < 1.8 && p.y > -11.5;
export function marks(S) {
  const f = target(S), g = alive(f) ? glass(S, f) : null, k = seeker(S), M = { box: null, pipper: null, sees: null, locked: false, tracking: false };
  if (g && (inHud(g) || helmet(S))) M.box = g;
  if (k) { M.sees = { x: k.x, y: k.y }; M.locked = k.held; }
  if (gunSight(S) && locked(S) && f.rng * FT < 6000) { M.pipper = aim(S, f); M.tracking = true; }
  if (S.strike) { const q = sight(S); if (q && q.how === 'STRF' && q.at) M.dots = { ...q.at, far: q.slant / FT }; }
  return M;
}
export const funnelAt = (S, f) => { const a = aim(S, f), g = glass(S, f); return Math.hypot(a.x - g.x, a.y - g.y); };
/* he fills the funnel: on its middle line, and near enough for his wing tips to reach the sides */
export const framed = S => { const f = S.fight.foes[0]; return !!f && (f.gone !== null || f.rng * FT < 1900 && funnelAt(S, f) < .7); };

/* ---------------- the warning receiver ---------------- */
export const listening = S => S.power && S.sw.rwrPower === 'on';
export const threats = S => !listening(S) ? [] : S.strike ? scope(S) : S.fight.foes.filter(f => alive(f) && f.radar).map(f => ({ id: '29', az: azOf(S, f), rng: f.rng, lock: f.radar !== 'search', launch: f.radar === 'launch' }));

/* ---------------- what is still wrong ----------------
   The first switch that a step needs to be somewhere else, for `first` in the sheet; '' when nothing is. */
const NEEDS = {
  aam: S => mode(S) === 'aam' ? '' : S.sw.dgft !== 'centre' ? 'dgft' : 'hudAa',
  dgft: S => mode(S) === 'dgft' ? '' : 'dgft',
  arm: S => armed(S) ? '' : 'hudArm',
  fcr: S => S.sw.fcrPwr === 'on' ? '' : 'fcrPwr',
  norm: S => S.sw.rfSw === 'silent' ? 'rfSw' : '', silent: S => S.sw.rfSw === 'silent' ? '' : 'rfSw',
  gun: S => S.w.gun ? '' : 'osbAam', missile: S => S.w.gun && mode(S) === 'aam' ? 'osbAam' : '',
  M: S => typeOf(S) === 'M' ? '' : 'hudMsl', X: S => typeOf(S) === 'X' ? '' : 'hudMsl', C: S => typeOf(S) === 'C' ? '' : 'hudMsl',
  bore: S => S.w.los === 'bore' ? '' : 'hudSlave', slave: S => S.w.los === 'slave' ? '' : 'hudSlave', cool: S => S.w.cool ? '' : 'osbCool',
  spot: S => S.w.spot === 'spot' ? '' : 'osbSpot', soi: S => S.r.soi === 'fcr' ? '' : 'dms',
  rng: S => S.r.rng === 40 || S.r.bug >= 0 ? '' : S.r.rng > 40 ? 'osbRngDn' : 'osbRngUp',
  wide: S => S.r.stt ? 'tms' : '',                                         // locked on one it sees nobody else
  tws: S => S.r.mode === 'tws' ? '' : 'tmsRl', rws: S => S.r.mode === 'rws' ? '' : 'tmsRl',
  span: S => S.w.wspan === 36 ? '' : S.ded === 'man' ? { '': 'icp3', 3: 'hudTime', 36: 'hudEntr' }[S.w.key] || 'hudRcl' : S.ded === 'list' ? 'icp5' : 'hudList',
  hmcs: S => S.sw.hmcsInt === 'off' ? 'hmcsInt' : '', rwr: S => S.sw.rwrPower === 'on' ? '' : 'rwrPower',
  /* the radar is looking where a lock can come from; and the same with the helmet pointing it */
  lockable: S => S.r.stt || S.r.sub === 'bore' && !S.r.hmcs || !alive(S.fight.foes[0]) ? '' : 'tms', bored: S => S.r.stt || S.r.sub === 'bore' ? '' : 'tms', looked: S => S.r.stt || S.r.hmcs ? '' : 'tms',
  over: S => S.r.bug >= 0 || under(S) >= 0 ? '' : 'cursor', bugged: S => S.r.bug >= 0 || !S.fight.foes.some((f, i) => alive(f) && !inbound(S, i)) ? '' : under(S) >= 0 ? 'tms' : 'cursor',
  hold: S => holds(S) || !alive(S.fight.foes[0]) || inbound(S, 0) ? '' : !S.r.stt && (S.air.scene === 'm9x' ? !S.r.hmcs : S.air.scene === 'm9r' && S.r.sub !== 'bore') ? 'tms' : 'uncageBtn',
  dogs: S => S.sw.cmdsMode === 'man' ? S.sw.cmdsPrgm === '3' ? S.sw.cmdsChaff === 'on' ? '' : 'cmdsChaff' : 'cmdsPrgm' : 'cmdsMode',
};
/* what the steps ask */
export const inBox = S => { const f = target(S), z = zone(S); return !!z && f.rng <= z.turn && f.rng >= z.min; };
export const contacts = S => Object.keys(S.r.p).length;
export const tracks = S => S.r.mode === 'tws' ? Object.values(S.r.p).filter(p => p.n > 1).length : 0;
export const sorted = S => Object.values(S.r.p).filter(p => p.sys).length;
/* the bugged one has no missile on its way yet */
export const fresh = S => alive(target(S)) && !inbound(S, S.r.bug);
/* the last one out has its own radar on */
const last = S => S.fight.shots.filter(o => !o.at_me && !o.blind).at(-1);
export const active = S => { const s = last(S); return !!s && s.t >= s.go; };
export const toActive = S => { const s = last(S); return s ? Math.max(0, Math.ceil(s.go - s.t)) : 0; };
/* an AMRAAM that went blind is no use: somebody is still flying, and nothing is on its way to him. What it takes to shoot again, or '' */
export const again = (S, list) => S.fight.foes.some((f, i) => alive(f) && !inbound(S, i)) ? need(S, list) || (fresh(S) ? 'weaponRelease' : 'tmsR') : '';
export const live = S => S.fight.shots.filter(o => !o.at_me && !o.blind).length;
export function need(S, list) { for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; } return ''; }

/* ---------------- letting go ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export function release(sim) {
  const S = sim.S, m = mode(S), k = typeOf(S), q = TYPES[k], f0 = target(S);
  if (S.air.ias < 100) return no(sim, 'Nothing leaves the rail on the ground.');
  if (m === 'ag') return pickle(sim, now);
  if (m === 'nav' && S.strike) return no(sim, 'Nothing leaves: this is NAV, and no weapon is up. Press A-G.');
  if (m === 'nav') return no(sim, 'Nothing leaves the rail: this is NAV, and no weapon is up. Press A-A, or slide the dogfight switch.');
  if (!armed(S)) return no(sim, 'Nothing leaves the rail: MASTER ARM is not at ARM.');
  if (m === 'aam' && S.w.gun) return no(sim, 'The gun is up, and it fires with the trigger. This button is for missiles.');
  if (!left(S).length) return no(sim, `No ${q.name} left.`);
  let f;
  if (q.group === 'MRM') {
    if (!alive(f0)) return no(sim, 'Do not waste it: the radar has nobody for it to go to. Cursor on him, TMS UP.');
    const z = zone(S);
    if (inbound(S, S.r.bug)) return no(sim, 'One is on its way to him already.');
    if (f0.rng > z.aero) return no(sim, `Too far: he is at ${f0.rng.toFixed(0)} nm and the caret is over the top of the launch zone. It would fall short.`);
    if (f0.rng > 14) return no(sim, `It would only just get there. Wait for 13 nm: the A number under the launch zone has to come down.`);
    if (!steered(S)) return no(sim, 'Steer first: the small circle has to be inside the big one.');
    f = f0;
  } else {
    const c = seeker(S);
    if (!c.on) return no(sim, 'No tone, so the missile sees nobody. It would go straight on.');
    if (!c.held) return no(sim, 'It growls, but the seeker is still caged. UNCAGE first, and wait for the high tone.');
    f = c.on;
    const far = q.kind === 'aim9x' ? 4 : 2.2;
    if (f.rng > far) return no(sim, `Too far for it: ${f.rng.toFixed(1)} nm. Get inside ${far} nm.`);
  }
  const n = station(S), rng = f.rng;
  const s = launch(S, { kind: q.kind, side: n < 5 ? -1 : 1, off: HUNG[n], tof: q.tof(rng), foe: f, ejected: k === 'C' && n > 1 && n < 9, loft: k === 'C' ? 3 : 0 });
  s.go = alone(rng); delete S.w.load[n]; S.w.free = false;
  const other = left(S, k).find(v => (v < 5) !== (n < 5)); if (other) S.w.at[k] = other;
  S.tac.shot = S.fight.foes.indexOf(f);
  sim.emit(k === 'C' ? 'Fox three.' : 'Fox two.', 'good');
  return true;
}
export function squeeze(sim) {
  const S = sim.S;
  if (mode(S) === 'ag') return burst(sim);
  if (gunHot(S)) { S.tac.burst = 1.1; return; }                            // a press is one burst, however short the click
  if (mode(S) === 'nav' && S.strike) no(sim, 'The gun is not up: this is NAV. Press A-G.');
  else if (!gunSight(S)) no(sim, mode(S) === 'nav' ? 'The gun is not up: this is NAV. Press A-A, or slide the dogfight switch to DOGFIGHT.' : 'The gun is not up. Press the button over AAM until it reads GUN, or go to DOGFIGHT.');
  else if (!armed(S)) no(sim, 'The gun does not fire: MASTER ARM is not at ARM.');
  else { S.fight.gun.fired = 0; no(sim, 'The drum is empty: 510 rounds are five seconds. The trainer fills it again. Short bursts.'); }
}
export function uncage(sim) {
  const S = sim.S, c = seeker(S);
  if (!c) return no(sim, 'No Sidewinder is up, so there is nothing to uncage.');
  if (c.held) { S.w.free = false; return; }                                // the same button cages it again
  if (!c.on) return no(sim, S.w.cool ? 'It has nothing to hold on to yet. Get him inside the circle and wait for the growl, then uncage.' : 'The seeker is WARM and sees next to nothing. Cool it first.');
  S.w.free = S.fight.foes.indexOf(c.on) + 1;
}

/* ---------------- the hats ---------------- */
const drop = S => { S.r.bug = -1; S.r.stt = false; S.w.free = false; };
const ready = (S, i) => S.r.p[i] && alive(S.fight.foes[i]);
/* who the cursor is on */
export const under = S => { const c = S.r.cur; return S.fight.foes.findIndex((f, i) => ready(S, i) && Math.abs(S.r.p[i].az - c.x) < 3 && Math.abs(S.r.p[i].r - c.r) < 2.5); };
export function tms(sim, to) {
  const S = sim.S, R = S.r, m = mode(S);
  if (to === 'centre') return;
  if (m === 'ag') return hand(sim, 'tms', to);
  if (to === 'left') return;
  if (!radarOn(S)) return no(sim, S.sw.fcrPwr === 'on' ? 'The radar is silent: the RF switch is at SILENT.' : 'The radar is off: the FCR switch is on the right console.');
  if (m === 'dgft') {
    if (to === 'up') { if (!R.stt) { R.sub = 'bore'; R.hmcs = false; } }
    else if (to === 'upl') { if (S.sw.hmcsInt === 'off') { no(sim, 'The helmet is dark, so the radar cannot follow it. Turn up HMCS SYMBOLOGY INT.'); return; } if (!R.stt) { R.sub = 'bore'; R.hmcs = true; } }
    else if (to === 'down') { R.sub = R.stt ? 'norad' : '60'; R.hmcs = false; drop(S); }
    else { R.sub = '20'; R.hmcs = false; }
    return;
  }
  if (R.soi !== 'fcr') return no(sim, 'The stick is not on the radar page. DMS DOWN first: a frame goes round the page.');
  const seen = S.fight.foes.map((f, i) => i).filter(i => ready(S, i));
  if (to === 'rightl') { R.mode = R.mode === 'rws' ? 'tws' : 'rws'; R.p = {}; drop(S); return; }
  if (to === 'right') {
    if (R.mode !== 'tws') return;                                          // it sorts tracks, and RWS has none
    const loose = seen.filter(i => R.p[i].n > 1 && !R.p[i].sys);
    if (loose.length) { loose.forEach(i => { R.p[i].sys = true; }); return; }
    const sys = seen.filter(i => R.p[i].sys).sort((a, b) => R.p[a].r - R.p[b].r); if (!sys.length) return no(sim, 'No tracks yet. Give the radar two sweeps.');
    const next = Array.from(sys, (_, k) => sys[(sys.indexOf(R.bug) + 1 + k) % sys.length]); R.bug = next.find(i => !inbound(S, i)) ?? next[0]; R.go = R.bug; return;      // first whoever has no missile on its way yet
  }
  if (to === 'down') { if (R.stt) R.stt = false; else drop(S); return; }
  if (R.bug >= 0 && alive(target(S))) { if (R.mode === 'tws' && under(S) >= 0 && under(S) !== R.bug) { R.bug = under(S); return; } R.stt = true; return; }
  const i = under(S);
  if (i < 0) return no(sim, seen.length ? 'The cursor is not on him yet: slew it over the contact first.' : 'The radar has no contact yet.');
  if (R.mode === 'tws' && !R.p[i].sys) { R.p[i].sys = true; return; }
  R.bug = i; R.go = i;
}
export function slew(sim, to) {
  const S = sim.S, R = S.r;
  if (mode(S) === 'ag') { if (to !== 'centre') hand(sim, to); return; }
  if (to !== 'slew') return;
  if (mode(S) === 'dgft') return;
  if (R.soi !== 'fcr') return no(sim, 'The cursor does not move: the stick is not on the radar page. DMS DOWN first.');
  const seen = S.fight.foes.map((f, i) => i).filter(i => ready(S, i)).sort((a, b) => R.p[a].r - R.p[b].r);
  if (!seen.length) return no(sim, 'There is no contact to put it on yet.');
  R.go = seen[0];
}
export const step = S => { if (mode(S) === 'ag') { nextDelivery(S); return; } const k = typeOf(S), all = left(S, k); if (k && all.length > 1) { S.w.at[k] = all[(all.indexOf(station(S)) + 1) % all.length]; S.w.free = false; } };
export const nextType = S => { const m = mode(S), had = ORDER.filter(k => left(S, k).length); if (m !== 'nav' && had.length) { S.w.typ[m] = had[(had.indexOf(S.w.typ[m]) + 1) % had.length]; S.w.free = false; } };
export const scale = (S, d) => { S.r.rng = SCALES[clamp(SCALES.indexOf(S.r.rng) + d, 0, SCALES.length - 1)]; S.r.p = {}; };

/* ---------------- chaff and flares ---------------- the programs as the jet has them: of each, how often and how far apart */
export const PROGRAMS = { 1: { of: 1, n: 10, gap: 1 }, 2: { of: 1, n: 10, gap: .5 }, 3: { of: 2, n: 5, gap: 1 }, 4: { of: 2, n: 10, gap: .5 }, bit: { of: 0, n: 0, gap: 1 } };
export function dispense(sim, to) {
  const S = sim.S, at = S.sw.cmdsMode; if (to === 'centre') return;
  if (at === 'off' || at === 'stby') return no(sim, `Nothing comes out: the CMDS MODE knob is at ${at === 'off' ? 'OFF' : 'STBY'}.`);
  if (to === 'aft' && at === 'man') return no(sim, 'AFT is the consent for SEMI and AUTO. In MAN push the switch FWD.');
  if (S.sw.cmdsChaff === 'off' && S.sw.cmdsFlare === 'off') return no(sim, 'Nothing comes out: CH and FL are both off.');
  const p = at === 'byp' ? { of: 1, n: 1, gap: 1 } : PROGRAMS[S.sw.cmdsPrgm];
  S.cm.p = p; S.cm.left = p.n; S.cm.t = 0;
}

/* ---------------- who is out there ----------------
   x, y degrees off the nose, or for a long shot az and el; and what is put wrong for the drill, which `setup.sw` cannot reach */
const him = (o = {}) => ({ type: 'mig29', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, radar: null, gone: null, ...o });
const NINES = { 1: 'M', 2: 'C', 3: 'M', 7: 'M', 8: 'C', 9: 'M' }, TENS = { 1: 'X', 2: 'C', 3: 'C', 7: 'C', 8: 'C', 9: 'X' }, SLAMMERS = { 1: 'C', 2: 'C', 3: 'X', 7: 'X', 8: 'C', 9: 'C' };
const SCENES = {
  gun: { foes: [him({ rng: .95 })], at: [[2.5, .8]] },
  gunr: { w: { los: 'bore' }, foes: [him({ rng: .95 })], at: [[4, .5]] },
  m9: { load: NINES, w: { typ: { aam: 'C', dgft: 'C', msl: 'C' } }, foes: [him({ rng: 1.55, burner: true, v: 430 })], at: [[5, 1]] },
  m9r: { load: NINES, w: { typ: { aam: 'C', dgft: 'M', msl: 'C' } }, foes: [him({ rng: 1.7, burner: true, v: 430 })], at: [[5, 1]] },
  m9x: { load: TENS, w: { typ: { aam: 'C', dgft: 'X', msl: 'C' } }, foes: [him({ rng: 1.3, burner: true })], at: [[-21, -1.5]] },
  fox3: { load: SLAMMERS, w: { typ: { aam: 'X', dgft: 'X', msl: 'C' }, los: 'bore' }, r: { mode: 'tws', rng: 80 }, foes: [him({ rng: 30, alt: 21000, v: 480, radar: 'search' })], at: [[8]] },
  tws: { load: SLAMMERS, w: { typ: { aam: 'X', dgft: 'X', msl: 'C' }, los: 'bore' }, r: { mode: 'rws', rng: 40, az: 3 }, foes: [him({ rng: 27.5, alt: 21000, v: 480, radar: 'search' }), him({ rng: 30, alt: 20000, v: 480, radar: 'search' })], at: [[4], [-5]] },
  defend: { foes: [him({ rng: 24, alt: 21000, v: 480 })], at: [[3]] },
};
export function scene(sim) {
  const S = sim.S, Q = SCENES[S.air.scene], h = S.air.hdg * RAD, far = Q ? 30 : 14, me = [15 * Math.cos(189 * RAD), 15 * Math.sin(189 * RAD)];
  S.nav = { me, stp: [me[0] + far * Math.cos(h), me[1] + far * Math.sin(h)] }; if (!Q) { arrive(S); return; }
  if (Q.load) S.w.load = { ...Q.load };
  Object.assign(S.w, structuredClone(Q.w || {})); Object.assign(S.r, structuredClone(Q.r || {}));
  S.w.at = { C: S.w.load[1] === 'C' ? 1 : 2, M: S.air.scene === 'm9' ? 1 : 3, X: S.w.load[1] === 'X' ? 1 : 3 };
  S.air.aoa = 2.4; S.air.pitch = 2.4;
  S.fight.foes = structuredClone(Q.foes); S.fight.trigger = 'trigger';
  Q.at.forEach(([x, y], i) => { const f = S.fight.foes[i]; f.alt = y === undefined ? f.alt : S.air.alt; if (y !== undefined) putOn(S, f, x, y); else { f.brg = S.air.hdg + x; f.hdg = f.brg + 180; } if (y !== undefined) f.hdg = S.air.hdg; });
}

/* ---------------- a moment of it ---------------- */
function radar(S, r) {
  const R = S.r, m = mode(S), F = S.fight;
  R.t += r;
  if (m !== R.was) { if (m === 'dgft' || m === 'msl') S.w.cool = true; if (m === 'dgft') { R.sub = 'norad'; R.hmcs = false; } if (m === 'dgft' || R.was === 'dgft' || m === 'nav') { drop(S); R.p = {}; } if (m !== 'dgft') S.w.free = false; R.was = m; }
  if (!radarOn(S)) { if (R.bug >= 0) drop(S); R.p = {}; R.go = -1; return; }
  if (R.bug >= 0 && !alive(target(S))) { drop(S); R.go = -1; }
  if (m === 'dgft') {
    if (R.stt || R.sub === 'norad') { R.lockT = 0; return; }
    const c = R.sub !== 'bore' ? { x: 0, y: R.sub === '60' ? 23 : -4 } : R.hmcs ? helmet(S) : CAGED, [w, h, far] = R.sub === '20' ? [15, 10, 10] : R.sub === '60' ? [5, 30, 10] : R.hmcs ? [1.6, 2.2, 10] : [1.7, 2.2, 20];
    const i = c ? F.foes.findIndex(f => { if (!alive(f) || f.rng > far) return false; const g = glass(S, f); return Math.abs(g.x - c.x) < w && Math.abs(g.y - c.y) < h; }) : -1;
    R.lockT = i < 0 ? 0 : (R.lockT || 0) + r;
    if (R.lockT > .9) { R.bug = i; R.stt = true; }
    return;
  }
  /* searching: each of them is painted as the beam comes by, and stays where it was until the next time */
  if (m === 'nav' && !F.foes.length) return;
  F.foes.forEach((f, i) => {
    const p = R.p[i], az = azOf(S, f);
    if (!alive(f) || Math.abs(az) > (i === R.bug ? 60 : R.az * 10) || f.rng > R.rng || R.stt && i !== R.bug) { if (!alive(f) || R.stt || p && R.t - p.t > 6) delete R.p[i]; return; }
    if (!p || R.t - p.t > (i === R.bug ? .1 : 2.6)) R.p[i] = { ...(p || {}), az, r: f.rng, alt: f.alt, t: R.t, n: (p ? p.n : 0) + 1, sys: p ? p.sys : false };
  });
  if (R.bug >= 0) { const at = target(S).rng, k = SCALES.indexOf(R.rng); if (at < R.rng * .45 && k > 0) R.rng = SCALES[k - 1]; }
  if (R.go >= 0 && R.p[R.go]) { const p = R.p[R.go], c = R.cur, k = Math.min(1, r * 4); c.x += (p.az - c.x) * k; c.r += (p.r - c.r) * k; }
}

/* Until it has found him by itself an AMRAAM goes where your radar says he is. No radar on him for two seconds, and it is lost. */
function guide(sim, r) {
  const S = sim.S, R = S.r;
  for (const s of S.fight.shots) {
    if (s.kind !== 'aim120' || s.at_me || s.blind || s.t >= s.go || !alive(S.fight.foes[s.foe])) continue;
    s.dark = R.bug === s.foe || R.mode === 'tws' && R.p[s.foe] && R.p[s.foe].n > 1 ? 0 : (s.dark || 0) + r;
    if (s.dark > 2) { s.blind = true; s.hit = false; sim.emit('Your radar let go of him before the missile was active. It flies on blind and misses. Bug him and shoot again.', 'bad'); }
  }
}
function weapons(sim, r) {
  const S = sim.S, w = S.w;
  w.cold = w.cool ? Math.min(9, w.cold + r) : 0;
  if (w.free && !alive(S.fight.foes[w.free - 1])) w.free = false;
  if (w.free) { const g = glass(S, S.fight.foes[w.free - 1]); if (Math.hypot(g.x, g.y) > (typeOf(S) === 'X' ? 80 : 27)) w.free = false; }
  if (S.air.g > w.most) w.most = S.air.g;
  const T0 = S.tac, fires = (S.sw.trigger === 'in' || T0.burst > 0) && gunHot(S); T0.burst = Math.max(0, T0.burst - r);
  gunTick(S, S.fight.foes.find(alive), r, fires, { rounds: GUN, need: 18 });
  guide(sim, r);
  const c = S.cm;
  if (c.left > 0) { c.t -= r; if (c.t <= 0) { c.t += c.p.gap; c.left--; if (S.sw.cmdsChaff === 'on' && c.ch > 0) { c.ch = Math.max(0, c.ch - c.p.of); c.out += c.p.of; } if (S.sw.cmdsFlare === 'on') c.fl = Math.max(0, c.fl - c.p.of); } }
}

/* You are flown: `bank` is held, and with it the heading comes round at the rate it does. */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air; a.to = { ias: a.home.ias, alt: a.home.alt, aoa: 2.4 + 1.8 * (1 / Math.max(.3, Math.cos(a.bank * RAD)) - 1), ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
}
const drift = (S, f, r, x, y, rate = 1.1) => turnsWith(S, f, r, { x, y, rate, wobble: .12 });
/* once he is burning you carry on past where it was */
const past = (S, f, r, near) => { f.rng = Math.max(near, f.rng - S.air.tas / 3600 * r); };

const PLAY = {
  gun(S, f, r) {
    const T = S.tac; if (alive(f) && gunHot(S) && (S.air.scene === 'gun' ? S.w.wspan === 36 : locked(S))) T.on = true;
    const fight = T.on && alive(f) && gunHot(S); S.fight.chase = fight;
    fly(S, r, fight ? -58 : 0, fight ? { ias: 390 } : {});
    if (!alive(f)) return;
    f.burner = fight;
    if (fight) { const kt = Math.min(230, Math.max(0, f.rng - .19) * 1500 + 5); f.v = S.air.tas - kt; closes(S, f, r, { hold: .19, kt }); const a = aim(S, f); turnsWith(S, f, r, { x: a.x, y: a.y, rate: 2.2, wobble: .2 }); }
    else { closes(S, f, r, { hold: .9, kt: 60 }); const bore = mode(S) === 'dgft' && S.r.sub === 'bore'; drift(S, f, r, bore ? 0 : S.air.scene === 'gun' ? 1.2 : 4, bore ? -2.8 : S.air.scene === 'gun' ? -.4 : .5); }
  },
  /* behind him with a Sidewinder */
  nine(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, .45); return; }
    if (inbound(S, 0)) { fly(S, r); closes(S, f, r, { hold: .4, kt: 70 }); f.bank = 0; return; }
    const up = heat(S) && S.w.cool, R = S.r, bore = S.air.scene === 'm9' ? up && S.w.los === 'bore' : mode(S) === 'dgft' && (R.sub === 'bore' || R.stt);
    fly(S, r, -14); f.v = S.air.tas - (f.rng > 1.26 ? 90 : 10); closes(S, f, r, { hold: 1.25, kt: 90 });
    drift(S, f, r, bore ? .3 : 5, bore ? -2.7 : 1, 1.4);
  },
  /* he is well off to the left: this one is shot with the head turned */
  wide(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, .5); return; }
    fly(S, r);
    if (inbound(S, 0)) closes(S, f, r, { hold: .5, kt: 40 });
    else { closes(S, f, r, { hold: 1.1, kt: 30 }); drift(S, f, r, -21, -1.8); f.hdg = S.air.hdg + 24; f.bank = 38; }
  },
  /* nose to nose, from far out */
  long(S, f, r) {
    const F = S.fight, b = target(S), shot = F.shots.some(o => !o.at_me);
    F.foes.forEach((q, i) => { if (!alive(q)) { past(S, q, r, 2.2); return; } q.hdg = q.brg + 180; closes(S, q, r, { hold: inbound(S, i) ? 1 : (S.r.bug >= 0 || shot ? 10.4 : 21) + i * 1.2 }); });
    const az = alive(b) ? azOf(S, b) : 0; fly(S, r, clamp(az * 9, -38, 38) * (Math.abs(az) > .15 ? 1 : 0));
  },
  /* he shoots first */
  defend(sim, S, f, r) {
    const T = S.tac, set = listening(S) && S.sw.cmdsMode === 'man' && S.sw.cmdsPrgm === '3' && S.sw.cmdsChaff === 'on', beam = Math.abs(off180(f.brg - S.air.hdg));
    if (listening(S) && !f.radar) f.radar = 'search';
    if (set) T.on = true;
    if (T.on) T.t += r;
    if (T.on && f.radar === 'search' && T.t > 9 && !T.beaten) { f.radar = 'track'; T.t = 9; }
    if (f.radar === 'track' && T.t > 15 && !T.beaten) { f.radar = 'launch'; T.at = S.fight.shots.length; S.cm.out = 0; launchAt(S, f, { kind: 'r27', tof: 32 }); }
    const s = T.at !== null ? S.fight.shots.filter(o => o.at_me).at(-1) : null, says = f.radar === 'launch' && s ? dodge(S, s, { decoys: S.cm.out, need: 6, beam: 22 }) : null;
    if (says === 'beaten') { f.radar = 'search'; T.beaten = true; T.t = 0; sim.emit('It has lost you. The missile goes for the chaff and falls away behind.', 'good'); }
    if (says === 'hit') { sim.emit(beamOff(S, f) > 22 ? 'That one would have had you: it was never on your beam. He shoots again.' : 'That one would have had you: not enough chaff. He shoots again.', 'bad'); f.radar = 'track'; T.t = 11; T.at = null; }
    /* the turn: away from him until he is abeam, and back in when it is over */
    const turning = f.radar === 'launch' && s && s.t > 2.2, back = T.beaten && T.t > 3, rel = off180(f.brg - S.air.hdg), want = turning ? 90 : back ? 0 : null, miss = want === null ? 0 : off180(rel - want);
    fly(S, r, want === null ? 0 : clamp(miss * 4, -74, 74), turning || back ? { ias: 430 } : {});
    f.hdg = f.brg + 180 + (T.beaten ? 40 : 0); closes(S, f, r, { hold: 12.5, kt: beam > 60 ? 380 : 820 });
  },
};
const beamOff = (S, f) => Math.abs(90 - Math.abs(off180(f.brg - S.air.hdg)));
export const abeam = S => beamOff(S, S.fight.foes[0]) < 14;
export const noseOn = S => Math.abs(azOf(S, S.fight.foes[0])) < 8;
export const missileAt = S => S.fight.shots.some(s => s.at_me && !s.beat && !s.there);

function head(S, r) {
  const f = S.fight.foes[0];
  if (S.sw.hmcsInt === 'off' || S.air.scene !== 'm9x' || !f || !alive(f) && f.gone > 3) { S.look = null; return; }
  if (!alive(f)) return;
  const g = glass(S, f), to = S.r.hmcs || S.r.stt ? { x: g.x + .35, y: g.y - .7 } : { x: g.x + 5.5, y: g.y - 2.5 };
  if (!S.look) S.look = { x: -11, y: -4 };
  const d = Math.hypot(to.x - S.look.x, to.y - S.look.y), k = d > 9 * r ? 9 * r / d : 1; S.look.x += (to.x - S.look.x) * k; S.look.y += (to.y - S.look.y) * k;
}

export function fight(sim, dt, real) {
  const S = sim.S, k = S.air.scene, f = S.fight.foes[0], r = real;
  if (S.strike) { frame(sim, dt, real); return; }
  if (S.air.ias > 60) { const d = S.air.tas / 3600 * r, h = S.air.hdg * RAD; S.nav.me = [S.nav.me[0] + d * Math.cos(h), S.nav.me[1] + d * Math.sin(h)]; }
  if (!k) { S.fight.chase = false; if (gunSight(S)) weapons(sim, r); radar(S, r); return; }
  if (r > 0) {
    S.air.home = S.air.home || { ias: S.air.ias, alt: S.air.alt };
    if (k === 'gun' || k === 'gunr') PLAY.gun(S, f, r); else if (k === 'm9' || k === 'm9r') PLAY.nine(S, f, r); else if (k === 'm9x') PLAY.wide(S, f, r); else if (k === 'defend') PLAY.defend(sim, S, f, r); else PLAY.long(S, f, r);
    head(S, r); radar(S, r); weapons(sim, r); fightTick(S, dt, r);
  }
}
/* rounds are passing him: the ring that shows where */
export const batr = S => { const G = S.fight.gun, f = target(S); return G.on && alive(f) && G.t > timeTo(f.rng * FT) ? bullet(S, timeTo(f.rng * FT)) : null; };
