/* ============================================================
   F/A-18C HORNET · THE FIGHT
   The stores, the radar and the seekers, and who is out there. The HUD, the STORES and the RDR ATTK page
   only read what is kept here, and all of them read the same man in S.fight.
   What each switch does and where the marks are is from Chuck's F/A-18C guide: master modes 176-177, the radar
   182-227, the helmet 338-345, the stores page 371, the gun 576-579, the Sidewinders 580-588, Sparrow and
   AMRAAM 589-598, the warning receiver 604-609, the dispenser 610-612.

   S.w    the stores: which weapon the Weapon Select Switch has up, what hangs where, what the gun is loaded with
   S.r    the radar: search mode and scales, the ACM sub-mode, the TDC, what it has seen, and who is
          the L&S (`ls`), the second one (`dt2`) and whether it is a lock (`stt`)
   S.cm   the ALE-47 dispenser: its status, its mode, what is left, and what it is throwing out now
   S.look where the head is turned, or null while you look through the HUD
   S.tac  how far the drill has got: which of them is flown is S.air.scene

   Places on the glass are degrees right and up of the WATERLINE, where the nose points: the cam of the
   HUD photo (instruments/hud.js). The gun points BORE above it.
   ============================================================ */
import { arrive, drill, groundFrame, groundRelease, groundSense, groundTdc } from './strike.js';
import { shoots, shotAt, shotSqueeze } from './shots.js';
import { DRUM } from './plans.js';
import { gpsTick } from './gps.js';
import { fightState, fightTick, gunTick, turnsWith, closes, closure, glass, putOn, aim, launch, launchAt, dodge, azOf, elOf, off180, aspect } from '../kit/fight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, FT = 6076.12;
export const BORE = 2.1;

/* ---------------- what hangs where ----------------
   `sel` is what the switch picks: G the gun, M and X both Sidewinders, S Sparrow, C AMRAAM. tof: seconds to a target r miles away. */
export const TYPES = {
  M: { name: '9M', group: 'heat', kind: 'aim9m', tof: r => 1.5 + 3.1 * r },
  X: { name: '9X', group: 'heat', kind: 'aim9x', tof: r => 1.4 + 2.9 * r },
  S: { name: '7M', group: 'radar', kind: 'aim7', tof: r => 1 + 2.25 * r },
  C: { name: 'AC', group: 'radar', kind: 'aim120', tof: r => 1.6 * r + .8 },
};
/* feet right, up and forward of the eye: wing tips 1 and 9, outer wing 2 and 8, inner wing 3 and 7, beside the engines 4 and 6 */
const HUNG = { 1: [-19, -3, -14], 2: [-15, -5, -12], 3: [-9.5, -5.5, -10], 4: [-4.5, -7, -14], 6: [4.5, -7, -14], 7: [9.5, -5.5, -10], 8: [15, -5, -12], 9: [19, -3, -14] };
/* The first Sidewinder is the one on station 2 (page 582), the first of the radar missiles on 8 (pages 589 and 596). The next one leaves from the other side. */
const ORDER = [8, 2, 7, 3, 9, 1, 6, 4], NINES_FIRST = [2, 8, 1, 9];
/* what, how many now, and how many it holds */
const hang = l => Object.fromEntries(Object.entries(l).map(([n, q]) => [n, q && [...q, q[1]]]));
const MIXED = { 1: ['M', 1], 2: ['C', 2], 3: ['82B', 2], 4: ['S', 1], 6: ['S', 1], 7: ['82B', 2], 8: ['C', 2], 9: ['M', 1] };
const SCALES = [5, 10, 20, 40, 80, 160], AZIMUTHS = [20, 40, 60, 80, 140], BARS = [1, 2, 4, 6];

export const arms = () => ({
  fight: { ...fightState(), trigger: 'trigger', bore: BORE },
  w: { sel: 'C', heat: 'M', load: hang(MIXED), at: 8, round: 'pgu', rate: 'lo', size: 'MED', mode: 'NORM', row: false, on: 0, dry: 0, peak: 1, hat: {} },
  r: { mode: 'rws', acm: '', stt: false, ls: -1, dt2: -1, rng: 40, az: 140, bar: 4, el: 0, tdc: { x: 0, r: 20 }, go: -1, mine: true, auto: 0, p: {}, t: 0, lockT: 0, was: '' },
  cm: { t: 0, box: false, mode: 'STBY', chaff: 60, flare: 30, out: 0, run: null, hud: false },
  tac: { burst: 0, on: false, set: false, t: 0, beaten: false }, look: null,
});

/* ---------------- what is up ---------------- */
export const inAA = S => S.sw.masterModeAA === 'aa';
export const armed = S => S.sw.masterArm === 'arm';
export const sel = S => inAA(S) ? S.w.sel : '';
export const gunUp = S => sel(S) === 'G';
export const gunHot = S => gunUp(S) && armed(S) && S.fight.gun.fired < DRUM;
/* the same, whatever is left in the drum: the trainer fills it again */
const gunSet = S => gunUp(S) && armed(S);
/* the missile that is up, or null */
export const round = S => TYPES[sel(S)] || null;
const stationsOf = (S, k) => (k === 'M' || k === 'X' ? NINES_FIRST : ORDER).filter(n => S.w.load[n] && S.w.load[n][0] === k && S.w.load[n][1] > 0);
export const left = (S, k = S.w.sel) => stationsOf(S, k).reduce((n, i) => n + S.w.load[i][1], 0);
export const station = S => { const all = stationsOf(S, S.w.sel); return all.includes(S.w.at) ? S.w.at : all[0] || 0; };
export const rounds = S => Math.max(0, DRUM - Math.floor(S.fight.gun.fired));

/* ---------------- the radar ---------------- */
const onLine = S => S.eng.L.gen || S.eng.R.gen;
/* No generator on the line in the air: no radar and no display. The throttle that is at OFF, then the generator's own switch, or '' */
export const volts = S => onLine(S) ? '' : [...(S.air.ias > 60 ? ['throttleR', 'throttleL'] : []), 'rGen', 'lGen'].find(id => S.sw[id] === 'off') || '';
export const spooling = S => S.air.ias > 60 && !onLine(S) && !volts(S) ? 'The engine is winding up. The generator comes on by itself.' : '';
export const radarOn = S => onLine(S) && ['opr', 'emerg'].includes(S.sw.radarKnob);
export const alive = f => !!f && f.gone === null;
export const target = S => S.fight.foes[S.r.ls] || null;
export const second = S => S.fight.foes[S.r.dt2] || null;
export const locked = S => S.r.stt && alive(target(S));
/* it follows somebody: a lock, or the L&S of track while scan */
export const tracks = S => alive(target(S)) && (S.r.stt || S.r.mode === 'tws');
/* the small volumes it looks through in ACM: on the glass, and to how many miles */
const VOLUME = {
  bst: [10, g => Math.hypot(g.x, g.y) < 1.7], gacq: [5, g => Math.hypot(g.x, g.y + 4) < 10],
  vacq: [5, g => Math.abs(g.x) < 2.8 && g.y > -13 && g.y < 46], wacq: [10, g => Math.abs(g.x) < 30 && Math.abs(g.y) < 7.5],
  hacq: [10, (g, h) => Math.hypot(g.x - h.x, g.y - h.y) < 1.7],
};
/* where the helmet looks, or null while it is off or the head is straight ahead */
export const helmet = S => S.sw.hmdKnob !== 'off' && S.look ? S.look : null;
/* the heights the beam covers at that range, ft */
export function covers(S, r) {
  const half = (1.3 * (S.r.bar - 1) + 3.3) / 2, at = e => S.air.alt + Math.tan(e * RAD) * r * FT;
  return [Math.max(0, at(S.r.el - half)), at(S.r.el + half)];
}
/* track while scan never looks at everything: page 209 */
const TWS_AZ = { 2: 80, 4: 40, 6: 20 };
function fits(S) { const R = S.r; if (R.mode !== 'tws') return; if (R.bar < 2) R.bar = 2; R.az = Math.min(R.az, TWS_AZ[R.bar]); }

/* ---------------- the launch zone ----------------
   nm: too near, no escape, as far as it goes if he flies on, and as far as it goes at all. More of it the faster you close. */
export function zone(S, f = target(S)) {
  const q = round(S); if (!q || !alive(f)) return null;
  const a = clamp((closure(S, f) + 200) / 1300, 0, 1);
  return { M: { min: .1, ne: 1.6 + 1.2 * a, max: 2.6 + 1.6 * a, aero: 3.8 + 2 * a }, X: { min: .1, ne: 2.4 + 1.4 * a, max: 5 + 2 * a, aero: 7.5 },
    S: { min: .4, ne: 1.6 + 3.4 * a, max: 4 + 8.4 * a, aero: 4.6 + 9.2 * a }, C: { min: .4, ne: 3 + 6.6 * a, max: 8 + 16.9 * a, aero: 9.4 + 18 * a } }[S.w.sel];
}
/* the range as an angle round the circle: RMIN stands at 75 degrees and RMAX at 180, whatever they are (pages 584, 592 and 597) */
export const clockOf = (z, r) => r < z.min ? 75 * r / z.min : 75 + 105 * (r - z.min) / (z.max - z.min);
export const CIRCLE = 2.85;
/* The steering dot: on him if he flies straight, ahead of him if he crosses. It stops a circle and a half out. */
export function steering(S) {
  if (!round(S) || !tracks(S)) return null;
  const f = target(S), g = glass(S, f), x = g.x + Math.sin(off180(f.hdg - f.brg) * RAD) * 1.4, d = Math.hypot(x, g.y), k = Math.min(1, CIRCLE * 1.5 / Math.max(.01, d));
  return { x: x * k, y: g.y * k, in: d < CIRCLE };
}
/* the word on the HUD, over the box or over the gun reticle */
export function shoot(S) {
  const f = target(S); if (!alive(f) || !armed(S)) return false;
  if (gunUp(S)) return locked(S) && rounds(S) > 0 && f.rng * FT < 3000 && offAim(S, f) < .9;
  const z = zone(S), s = steering(S); if (!z || !s || !left(S)) return false;
  return s.in && f.rng <= z.max && f.rng >= z.min && (S.r.stt || S.w.sel === 'C');
}
export const offAim = (S, f) => { const a = aim(S, f), g = glass(S, f); return Math.hypot(a.x - g.x, a.y - g.y); };

/* ---------------- a heat seeker ----------------
   Caged it looks along the nose, or where the helmet points a 9X. Let loose it goes to the nearest heat it can see, or to whom the radar has. */
export const SEEKER = { M: { caged: .77, held: .77, sees: 1.1, far: 5, turns: 27 }, X: { caged: 2.04, held: .8, sees: 2.04, far: 8, turns: 80 } };
/* how far it sees, nm: next to nothing while it is warm */
const sight = S => S.sw.irCool === 'off' ? .4 : SEEKER[S.w.sel].far;
export const heat = S => { const q = round(S); return !!q && q.group === 'heat' && left(S) > 0; };
export const caged = S => S.sw.uncage !== 'held';
export function seeker(S) {
  if (!heat(S)) return null;
  const k = SEEKER[S.w.sel], f = S.fight.foes[S.w.on - 1];
  if (!caged(S) && alive(f)) return { ...glass(S, f), r: k.held, on: f, held: true };
  const at = S.w.sel === 'X' && helmet(S) || { x: 0, y: 0 };
  return { x: at.x, y: at.y, r: k.caged, on: null, held: false };
}
const nearest = (S, l) => l.sort((a, b) => a.rng - b.rng)[0];
function hunts(S) {
  const w = S.w, k = heat(S) && SEEKER[w.sel]; if (!k || caged(S)) { w.on = 0; return; }
  const f = S.fight.foes[w.on - 1], off = q => { const g = glass(S, q); return Math.hypot(g.x, g.y); };
  if (alive(f) && off(f) < k.turns && f.rng < sight(S)) return;
  w.on = 0;
  const at = w.sel === 'X' && helmet(S) || { x: 0, y: 0 };
  const him = locked(S) && target(S).rng < sight(S) && off(target(S)) < k.turns ? target(S)
    : nearest(S, S.fight.foes.filter(q => { const g = glass(S, q); return alive(q) && q.rng < sight(S) && Math.hypot(g.x - at.x, g.y - at.y) < k.sees; }));
  if (him) w.on = S.fight.foes.indexOf(him) + 1;
}
export const holds = S => { const k = seeker(S); return !!k && k.held; };
/* Low growl while it looks, high tone when it has him. With a radar lock the high tone is there before it is uncaged (page 583). */
export const tone = S => !heat(S) ? null : holds(S) || locked(S) && target(S).rng < sight(S) ? 'lock' : 'growl';

/* ---------------- where the HUD has its marks ---------------- */
export const onGlass = g => Math.abs(g.x) < 7.6 && g.y < 3.9 && g.y > -11.5;
export function marks(S) {
  const f = target(S), g = tracks(S) ? glass(S, f) : null, k = seeker(S), M = { box: null, pipper: null, sees: null, locked: false, tracking: false };
  if (g && onGlass(g)) M.box = g;
  if (k) { M.sees = { x: k.x, y: k.y }; M.locked = k.held; }
  if (gunUp(S) && locked(S) && f.rng * FT < 12000) { M.pipper = aim(S, f); M.tracking = true; }
  if (S.strike && drill(S).by === 'gun') { const d = shotAt(S); if (d) M.dots = d; }
  return M;
}

/* ---------------- missiles on their way ---------------- */
export const inbound = (S, i) => S.fight.shots.find(o => !o.at_me && !o.blind && o.foe === i && o.t < o.tof);
const last = S => S.fight.shots.filter(o => !o.at_me && !o.blind).at(-1);
/* seconds until an AMRAAM let go at this range finds him by itself, and what the HUD counts */
const alone = r => Math.max(0, 1.6 * (r - 9));
export function countdown(S) {
  const f = target(S), k = S.w.sel, s = S.fight.shots.filter(o => TYPES[k] && o.kind === TYPES[k].kind && !o.at_me && !o.blind && o.t < o.tof && o.foe === S.r.ls).at(-1);
  if (!['S', 'C'].includes(k) || !tracks(S)) return '';
  if (s) return s.go && s.t < s.go ? Math.ceil(s.go - s.t) + 'ACT' : Math.ceil(s.tof - s.t) + 'TTG';
  if (f.rng > zone(S).max) return '';
  return k === 'S' ? '' + Math.round(TYPES.S.tof(f.rng)) : alone(f.rng) > .5 ? Math.ceil(alone(f.rng)) + 'ACT' : Math.ceil(TYPES.C.tof(f.rng)) + 'TTG';
}
/* what the steps ask */
export const active = S => { const s = last(S); return !!s && s.t >= (s.go || 0); };
export const gone = (S, i = 0) => S.fight.foes[i].gone !== null;
/* he is down, or it is on its way: nothing is left to do before that */
export const over = (S, i = 0) => gone(S, i) || !!inbound(S, i);
/* he fills the funnel at the 1000 ft dot */
export const framed = S => { const f = S.fight.foes[0]; return gone(S) || f.rng * FT < 1250 && offAim(S, f) < .7; };
/* and before that he has slipped out of it, and was steered back */
export const steered = S => over(S) || S.tac.set && inside(S);
export const inside = S => { const z = zone(S), s = steering(S); return over(S) || !!z && !!s && s.in && target(S).rng <= z.ne && shoot(S); };

/* ---------------- what is still wrong ----------------
   The first switch that a step needs somewhere else, for its `first`; '' when nothing is. */
const NEEDS = {
  aa: S => inAA(S) ? '' : 'hudAA', arm: S => armed(S) ? '' : 'hudArm',
  opr: S => volts(S) || (['opr', 'emerg'].includes(S.sw.radarKnob) ? '' : 'radarKnob'), off: S => S.sw.radarKnob === 'off' ? '' : 'radarKnob', cool: S => S.sw.irCool === 'off' ? 'hudIr' : '',
  ...Object.fromEntries(['G', 'M', 'X', 'S', 'C'].map(k => [k, S => sel(S) === k ? '' : 'weaponSel'])),
  gacq: S => S.r.stt || S.r.acm === 'gacq' ? '' : 'undesig',
  hmd: S => S.sw.hmdKnob === 'off' ? '' : 'hudHmd', bst: S => S.r.stt || S.r.acm === 'bst' ? '' : 'sensorSel',
  hold: S => holds(S) ? '' : 'uncage', loose: S => caged(S) ? 'uncage' : '', helm: S => S.sw.hmdKnob === 'off' ? 'hudHmd' : '',
  rwr: S => volts(S) || (S.sw.alr67Power === 'on' ? '' : 'alr67Power'), disp: S => volts(S) || (S.sw.dispenser === 'on' ? '' : 'dispenser'),
};
export function need(S, list) { for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; } return ''; }

/* ---------------- the stick and the throttle ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
/* a drill carries what it is about, and not everything there is */
const carried = (S, k) => { const Q = SCENES[S.air.scene]; return !Q || k === 'G' || Object.values(Q.load).some(l => l && l[0] === k); };
const missing = (S, k) => carried(S, k) ? '' : `There is no ${{ M: 'AIM-9M', X: 'AIM-9X', S: 'Sparrow', C: 'AMRAAM' }[k]} on the rails in this drill. Pick another weapon.`;
export { groundRelease };
export function release(sim) {
  const S = sim.S, k = S.w.sel, q = round(S);
  if (!armed(S)) return no(sim, 'Nothing leaves the rail: MASTER ARM is at SAFE.');
  if (!left(S)) return no(sim, missing(S, k) || `No ${q.name} left.`);
  let f = target(S);
  if (q.group === 'heat') {
    const c = seeker(S);
    if (!c.held) return no(sim, S.sw.irCool === 'off' ? 'The seeker is warm and sees next to nothing. IR COOL to NORM first.' : caged(S) ? 'The seeker is still caged. Hold CAGE/UNCAGE until it is on him, then shoot.' : 'The seeker has nobody: it growls, but there is no high tone. Get him inside the circle first.');
    f = c.on;
    const far = k === 'X' ? 4 : 2.2;
    if (f.rng > far) return no(sim, 'Too far for it. Let him come closer.');
  } else {
    if (!tracks(S)) return no(sim, k === 'S' ? 'Do not waste it: a Sparrow follows your radar, and the radar has nobody. Lock him first.' : 'Do not waste it: with no track it takes the first thing it finds, friends too. Give the radar a target first.');
    if (k === 'S') S.r.stt = true;                                       // the radar goes to a lock by itself for it (page 213)
    if (inbound(S, S.r.ls)) return no(sim, S.r.mode === 'tws' && !S.r.stt ? 'One is on its way to him already. Undesignate makes the other one the L&S.' : 'One is on its way to him already.');
    const z = zone(S);
    if (f.rng > z.max) return no(sim, `Too far: he is at ${f.rng.toFixed(0)} miles. Wait for SHOOT.`);
    if (f.rng < z.min) return no(sim, 'Too close for it. Take the gun or a Sidewinder.');
    if (!steering(S).in) return no(sim, 'Steer first: the dot has to be inside the circle.');
  }
  const n = station(S), rng = f.rng, s = launch(S, { kind: q.kind, side: n < 5 ? -1 : 1, off: HUNG[n], tof: q.tof(rng), foe: f, ejected: n === 4 || n === 6, loft: k === 'C' ? 3 : k === 'S' && S.w.mode === 'LOFT' ? 4 : 0 });
  s.go = k === 'C' ? alone(rng) : 0;
  S.w.load[n][1]--;
  S.w.at = stationsOf(S, k).find(v => v < 5 !== n < 5) || station(S);
  sim.emit({ heat: 'Fox two.', S: 'Fox one.', C: 'Fox three.' }[q.group === 'heat' ? 'heat' : k], 'good');
  return true;
}
/* The trigger fires whatever the Weapon Select Switch has up. */
export function squeeze(sim) {
  const S = sim.S;
  if (drill(S) && shoots(S)) return shotSqueeze(sim);
  if (drill(S)) return no(sim, 'The trigger drops no bombs: they leave with the weapon release button on the stick.');
  if (S.air.ias < 100) return no(sim, 'Nothing fires on the ground.');
  if (!inAA(S)) return no(sim, 'The trigger does nothing here: no air-to-air weapon is up. Pick one with the Weapon Select Switch.');
  if (!gunUp(S)) return release(sim);
  if (gunHot(S)) { S.tac.burst = 1.1; return true; }                       // a press is one burst, however short the click
  if (!armed(S)) return no(sim, 'The gun does not fire: MASTER ARM is at SAFE.');
  S.fight.gun.fired = 0; return no(sim, 'The drum is empty. The trainer fills it again: 578 rounds. Short bursts.');
}
export function pick(sim, to) {
  const S = sim.S, w = S.w, k = { aft: 'G', down: w.heat, fwd: 'S', right: 'C' }[to]; if (!k) return;
  const again = sel(S) === k;
  w.sel = k;
  if (again && k === 'C') { const all = stationsOf(S, k); w.at = all[(all.indexOf(station(S)) + 1) % all.length]; }
  else w.at = stationsOf(S, k)[0] || 0;
  if (!inAA(S)) sim.set('masterModeAA', 'aa');
  if (missing(S, k)) no(sim, missing(S, k));
}
const drop = S => { S.r.stt = false; S.r.ls = S.r.dt2 = -1; S.r.lockT = 0; };
export function sense(sim, to) {
  const S = sim.S, R = S.r;
  if (drill(S)) return groundSense(sim, to);
  if (!inAA(S)) return no(sim, 'It is an air-to-air switch, and this is not A/A. Pick a weapon first.');
  if (!radarOn(S)) return no(sim, 'The radar is off. Its knob is on the right console.');
  if (to === 'right') {
    if (R.acm) return no(sim, 'The radar is in ACM. Undesignate takes it back to search.');
    if (!R.mine) { R.mine = true; return; }
    const i = under(S) >= 0 ? under(S) : seen(S)[0]; if (i === undefined) return no(sim, 'AACQ: nobody there to lock yet.');
    drop(S); R.ls = i; R.stt = true; R.auto = 2; return;
  }
  drop(S);                                                                 // going to ACM lets go of a lock
  R.acm = to === 'fwd' ? S.sw.hmdKnob === 'off' ? 'bst' : 'hacq' : to === 'aft' ? 'vacq' : 'wacq'; R.mine = true;
}
/* the antenna, a degree at a time */
export function antenna(sim, to) {
  const S = sim.S; if (!inAA(S) || !radarOn(S)) return no(sim, inAA(S) ? 'The radar is off. Its knob is on the right console.' : 'This is not A/A. Pick a weapon first.');
  if (!S.r.stt && !S.r.acm) S.r.el = clamp(S.r.el + (to === 'up' ? 1 : -1), -20, 20);
}
/* back to searching: the button on the stick, or RTS on the page */
export function undesignate(sim) {
  const S = sim.S, R = S.r; if (!inAA(S) || drill(S)) return;
  if (!R.stt && !R.acm && R.mode === 'tws') { if (alive(second(S))) [R.ls, R.dt2] = [R.dt2, R.ls]; else { const l = seen(S); if (l.length) R.ls = l[(l.indexOf(R.ls) + 1) % l.length]; } return; }
  drop(S); R.acm = gunUp(S) ? 'gacq' : '';
}
/* what is on the page now, nearest first */
export const seen = S => Object.keys(S.r.p).map(Number).filter(i => alive(S.fight.foes[i])).sort((a, b) => S.r.p[a].r - S.r.p[b].r);
export const under = S => { const c = S.r.tdc; return S.fight.foes.findIndex((f, i) => S.r.p[i] && alive(f) && Math.abs(S.r.p[i].az - c.x) < 4 && Math.abs(S.r.p[i].r - c.r) < S.r.rng * .05); };
export function tdc(sim, to) {
  const S = sim.S, R = S.r;
  if (drill(S)) return groundTdc(sim, to);
  if (!inAA(S) || !radarOn(S)) return no(sim, inAA(S) ? 'The radar is off. Its knob is on the right console.' : 'This is not A/A. Pick a weapon first.');
  if (R.stt || R.acm) return;
  if (!R.mine) return no(sim, 'The TDC is not on the radar page yet: Sensor Control Switch RIGHT first.');
  if (to === 'slew') { const l = seen(S); if (!l.length) return no(sim, 'There is nobody to put it on yet.'); const i = R.mode === 'tws' ? l.find(i => i !== R.ls && i !== R.dt2) ?? l.find(i => i !== R.ls) : l[0];
    if (i === undefined) return no(sim, 'Only the L&S is on the page yet. Give the radar two sweeps.'); R.go = i; return; }
  const i = under(S); if (i < 0) return no(sim, seen(S).length ? 'The TDC is not on him yet. Slew it over the contact first.' : 'The radar has no contact yet.');
  R.go = -1;
  if (R.mode !== 'tws') { R.ls = i; R.stt = true; } else if (R.ls < 0) R.ls = i; else if (i !== R.ls) R.dt2 = i; else { R.stt = true; R.dt2 = -1; }
}

/* ---------------- who has his radar on you ----------------
   What the ALR-67 hears, for its own display, the EW page and the HUD. Never how far: the ring says how dangerous (page 604).
   He is searching, or he tracks you, and with his missile in the air he is in the inner one. The combat systems checklist has nobody
   flying about, and gets a few from the ground. */
export const listening = S => S.power && (S.apu.ready || onLine(S)) && S.sw.alr67Power === 'on';
const RINGS = { search: 'non-lethal', track: 'lethal', launch: 'critical' };
const GROUND = [
  { s: '29', at: 55, radar: 'search', air: true, is: 'MiG-29' }, { s: '11', at: 118, radar: 'track', air: false, is: 'SA-11' },
  { s: 'SD', at: 131, radar: 'search', air: false, is: 'SA-11 search radar' }, { s: 'S', at: 322, radar: 'search', air: false, is: 'search radar' },
];
export function threats(S) {
  if (!listening(S)) return [];
  const all = S.air.scene ? S.fight.foes.filter(f => alive(f) && f.radar).map(f => ({ s: '29', at: f.brg, radar: f.radar, air: true, is: 'MiG-29' })) : S.air.alt > 10000 ? GROUND : [];
  return all.map(e => ({ ...e, rel: (Math.round(e.at - S.air.hdg) % 360 + 360) % 360, ring: RINGS[e.radar], lock: e.radar !== 'search' }));
}
/* and in the headset: two beeps for somebody new in the air, one after another once he tracks you, faster with a missile coming (page 606) */
export const warning = S => { const l = S.air.scene ? threats(S).map(e => e.radar) : []; return l.includes('launch') ? 'guides' : l.includes('track') ? 'tracks' : l.length ? 'heard' : null; };

/* ---------------- the ALE-47 ----------------
   Program 1 is on the Dispense Switch AFT and program 5 on FWD: chaff and flares, how often, and how many seconds between (page 612). */
const PROGRAMS = { aft: [3, 2, 10, .5], fwd: [1, 1, 2, 1] }, MODES = ['STBY', 'MAN 1', 'S/A', 'AUTO'], TESTS = [3, 6];
export const status = S => { const c = S.cm; return !onLine(S) || S.sw.dispenser === 'off' ? 'OFF' : c.t < TESTS[0] ? 'SF TEST' : c.t < TESTS[1] ? 'PBIT GO' : c.mode; };
export const tested = S => !/OFF|TEST|PBIT/.test(status(S));
export const manual = S => tested(S) && S.cm.mode === 'MAN 1';
const start = (S, to) => { S.cm.run = { p: to, left: PROGRAMS[to][2], t: 0 }; };
export function dispense(sim, to) {
  const S = sim.S, c = S.cm;
  if (S.sw.dispenser === 'off') return no(sim, 'Nothing comes out: the DISPENSER switch is at OFF.');
  if (S.sw.dispenser === 'bypass') return no(sim, 'BYPASS runs no programs. Put the DISPENSER switch at ON, the middle.');
  if (!armed(S)) return no(sim, 'Nothing comes out: MASTER ARM is at SAFE.');
  if (!tested(S)) return no(sim, 'The dispenser is still testing itself. Wait for STBY under ALE-47.');
  if (c.mode === 'STBY') return no(sim, 'Nothing comes out: ALE-47 is in STBY. On the EW page, MODE takes it to MAN 1.');
  if (c.run) return;
  if (c.chaff < 1) { c.chaff = 60; c.flare = 30; sim.emit('The dispenser was empty. The trainer fills it again: 60 chaff, 30 flares.', 'info'); }
  start(S, to);
}
function dispenser(sim, r) {
  const S = sim.S, c = S.cm;
  if (status(S) === 'OFF') { Object.assign(c, { t: 0, box: false, mode: 'STBY', run: null }); return; }
  if (S.air.ias > 60) c.t += r;                                            // it tests itself once in the air (page 610)
  if (c.mode === 'AUTO' && !c.run && c.chaff > 0 && armed(S) && tested(S) && warning(S) === 'guides') start(S, 'aft');
  if (!c.run) return;
  const [chaff, flares, , gap] = PROGRAMS[c.run.p];
  if ((c.run.t -= r) > 0) return;
  c.out += Math.min(c.chaff, chaff); c.chaff = Math.max(0, c.chaff - chaff); c.flare = Math.max(0, c.flare - flares);
  c.run.t = gap; if (!--c.run.left || !c.chaff) c.run = null;
}
export function ewPage(S) {
  const on = listening(S), ecm = S.sw.ecmKnob, c = S.cm;
  return { ecm: ecm === 'xmit' ? 'XMIT' : ecm.toUpperCase(), rwr: on ? 1 : 0, ale: status(S), box: c.box ? 1 : 0, chaff: c.chaff, flare: c.flare, hudOn: c.hud ? 1 : 0, heard: threats(S).map(e => [e.s, e.rel, e.ring, e.air ? 1 : 0, e.lock ? 1 : 0]) };
}

/* ---------------- the pushbuttons of the three pages ----------------
   What stands beside each, and what it does: read by pushbuttons.js. */
const both = (l, n, d) => l[clamp(l.indexOf(n) + d, 0, l.length - 1)], turn = (l, n) => l[(l.indexOf(n) + 1) % l.length];
const rowUp = S => sel(S) === 'S' && S.w.row;
const searching = S => inAA(S) && radarOn(S) && !S.r.stt && !S.r.acm;
export const ACTS = [
  { page: 'stores', n: 2, says: 'M50', can: gunUp, act: S => { S.w.round = 'm50'; } },
  { page: 'stores', n: 1, says: 'PGU', can: gunUp, act: S => { S.w.round = 'pgu'; } },
  { page: 'stores', n: 20, says: 'HI / LO', can: gunUp, act: S => { S.w.rate = S.w.rate === 'hi' ? 'lo' : 'hi'; } },       // one button, and the box says which
  { page: 'stores', n: 6, says: 'SIZE', can: S => !!round(S) && round(S).group === 'radar' && !rowUp(S), act: S => { S.w.size = turn(['SML', 'MED', 'LRG'], S.w.size); } },
  /* MODE puts the three there are over the same buttons, and one of them is then chosen (page 589) */
  ...['LOFT', 'NORM', 'HELO'].map((m, i) => ({ page: 'stores', n: 6 + i, says: m, can: rowUp, act: S => { S.w.mode = m; S.w.row = false; } })),
  { page: 'stores', n: 7, says: 'MODE', can: S => sel(S) === 'S', act: S => { S.w.row = true; } },
  { page: 'radar', n: 5, says: 'RTS', can: S => inAA(S) && radarOn(S) && (S.r.stt || !!S.r.acm), act: (S, sim) => undesignate(sim) },
  { page: 'radar', n: 5, says: 'RWS or TWS', can: searching, act: S => { S.r.mode = S.r.mode === 'rws' ? 'tws' : 'rws'; drop(S); fits(S); } },
  { page: 'radar', n: 10, says: 'TWS', can: S => inAA(S) && locked(S), act: S => { S.r.stt = false; S.r.acm = ''; S.r.mode = 'tws'; fits(S); } },
  { page: 'radar', n: 6, says: 'bars', can: searching, act: S => { S.r.bar = turn(S.r.mode === 'tws' ? BARS.slice(1) : BARS, S.r.bar); fits(S); } },
  { page: 'radar', n: 19, says: 'azimuth', can: searching, act: S => { S.r.az = turn(S.r.mode === 'tws' ? AZIMUTHS.filter(a => a <= TWS_AZ[S.r.bar]) : AZIMUTHS, S.r.az); } },
  { page: 'radar', n: 11, says: 'range up', can: searching, act: S => { S.r.rng = both(SCALES, S.r.rng, 1); } },
  { page: 'radar', n: 12, says: 'range down', can: searching, act: S => { S.r.rng = both(SCALES, S.r.rng, -1); } },
  { page: 'ew', n: 8, says: 'ALE-47', can: S => status(S) !== 'OFF', act: S => { S.cm.box = !S.cm.box; } },
  { page: 'ew', n: 19, says: 'MODE', can: S => S.cm.box && tested(S), act: S => { S.cm.mode = turn(MODES, S.cm.mode); S.cm.run = null; } },
  { page: 'ew', n: 14, says: 'HUD', can: () => true, act: S => { S.cm.hud = !S.cm.hud; } },
];

/* ---------------- who is out there ----------------
   x, y degrees off the nose, or for a long shot degrees off and his height; and what is not as it should be for the drill. */
const him = (o = {}) => ({ type: 'mig29', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, gone: null, ...o });
const NINES = { 1: ['M', 1], 2: ['M', 2], 3: null, 4: ['S', 1], 6: ['S', 1], 7: null, 8: ['M', 2], 9: ['M', 1] };
const TENS = { ...NINES, 1: ['X', 1], 2: ['X', 2], 8: ['X', 2], 9: ['X', 1] }, SLAMMERS = { 1: ['M', 1], 2: ['C', 2], 3: ['C', 2], 4: ['S', 1], 6: ['S', 1], 7: ['C', 2], 8: ['C', 2], 9: ['M', 1] };
const SCENES = {
  gun: { sel: 'G', load: NINES, foes: [him({ rng: .95 })], at: [[2.5, .8]] },
  gunr: { sel: 'G', load: NINES, w: { round: 'm50', rate: 'hi' }, foes: [him({ rng: 1.05 })], at: [[13.5, 1.5]] },
  m9: { sel: 'M', load: NINES, foes: [him({ rng: 1.5, burner: true, v: 430 })], at: [[5, 1.6]] },
  m9r: { sel: 'M', load: NINES, foes: [him({ rng: 1.7, burner: true, v: 430 })], at: [[5.5, 1.4]] },
  m9x: { sel: 'X', load: TENS, w: { heat: 'X' }, foes: [him({ rng: 1.3, burner: true })], at: [[-21, -5]] },
  /* the antenna still looks low, and he is high: it has to be raised */
  fox1: { sel: 'S', load: SLAMMERS, w: { mode: 'LOFT' }, r: { rng: 80, az: 80, el: -3, mine: false }, foes: [him({ rng: 24, alt: 26000, v: 480, radar: 'search' })], at: [[8]] },
  fox3: { load: SLAMMERS, r: { rng: 80, mine: false }, foes: [him({ rng: 27, alt: 21000, v: 480, radar: 'search' })], at: [[8]] },
  /* so far apart that the page can be read: what stands beside the one ends before the other begins */
  tws: { load: SLAMMERS, r: { rng: 40, az: 80, bar: 2, mine: false }, foes: [him({ rng: 27, alt: 21000, v: 480, radar: 'search' }), him({ rng: 29.5, alt: 20000, v: 480, radar: 'search' })], at: [[12], [-12]] },
  defend: { load: SLAMMERS, foes: [him({ rng: 22, alt: 21000, v: 480, radar: 'search' })], at: [[4]] },
};
export function scene(sim) {
  const S = sim.S, Q = SCENES[S.air.scene]; if (!Q) return arrive(S);
  S.w.load = hang(Q.load); S.w.sel = Q.sel || 'C'; S.w.at = stationsOf(S, S.w.sel)[0] || 0; Object.assign(S.w, structuredClone(Q.w || {})); Object.assign(S.r, structuredClone(Q.r || {}));
  S.air.aoa = 2.4; S.air.pitch = 2.4;
  S.fight.foes = structuredClone(Q.foes);
  Q.at.forEach(([x, y], i) => { const f = S.fight.foes[i]; if (y !== undefined) { f.alt = S.air.alt; putOn(S, f, x, y); f.hdg = S.air.hdg; } else { f.brg = S.air.hdg + x; f.hdg = f.brg + 180; } });
}

/* ---------------- a moment of it ---------------- */
function radar(S, r) {
  const R = S.r, F = S.fight, up = sel(S);
  R.t += r; R.auto = Math.max(0, R.auto - r);
  if (up !== R.was) {                                                      // the gun brings its own mode with it and takes it away again
    if (!up) { drop(S); R.acm = ''; } else if (up !== 'G' && R.acm === 'gacq') R.acm = '';
    R.was = up; S.w.row = false;
  }
  if (!radarOn(S) || !up) { drop(S); R.p = {}; R.go = -1; R.acm = ''; return; }
  if (up === 'G' && !R.stt && !R.acm) R.acm = 'gacq';
  if (R.dt2 >= 0 && !alive(second(S))) R.dt2 = -1;
  if (R.ls >= 0 && !alive(target(S))) { const next = R.stt ? -1 : R.dt2; drop(S); R.ls = next; }
  if (R.stt) { const f = target(S); if (Math.abs(azOf(S, f)) > 70) { drop(S); return; } R.p = { [R.ls]: { az: azOf(S, f), r: f.rng, alt: f.alt, t: R.t, n: 9 } }; follow(R, f.rng); return; }
  if (R.acm) {
    R.p = {}; const [far, sees] = VOLUME[R.acm], h = helmet(S) || { x: 0, y: 0 };
    const f = nearest(S, F.foes.filter(q => alive(q) && q.rng < far && sees(glass(S, q), h)));
    R.lockT = f ? R.lockT + r : 0; R.rng = far;
    if (R.lockT > .7) { R.ls = F.foes.indexOf(f); R.stt = true; }
    return;
  }
  /* searching: each of them is painted as the beam comes by, and stays where it was until the next time */
  F.foes.forEach((f, i) => {
    const p = R.p[i], az = azOf(S, f), [lo, hi] = covers(S, f.rng);
    if (!alive(f)) { delete R.p[i]; return; }
    if (Math.abs(az) > (i === R.ls ? 70 : R.az / 2) || f.rng > R.rng || i !== R.ls && (f.alt < lo || f.alt > hi)) { if (p && R.t - p.t > 6) delete R.p[i]; return; }
    if (!p || R.t - p.t > 2.3) R.p[i] = { az, r: f.rng, alt: f.alt, t: R.t, n: (p ? p.n : 0) + 1 };
  });
  if (R.mode === 'tws' && R.ls < 0) { const l = seen(S).filter(i => R.p[i].n > 1); if (l.length) R.ls = l[0]; }      // there always is one (page 208)
  if (R.go >= 0 && R.p[R.go]) { const p = R.p[R.go], c = R.tdc, k = Math.min(1, r * 4); c.x += (p.az - c.x) * k; c.r += (p.r - c.r) * k; } else R.go = -1;      // and stays on him, as a hand on it would
}
/* a lock keeps him on the page */
const follow = (R, at) => { if (at > R.rng) R.rng = SCALES.find(s => s > at) || 160; else if (at < R.rng * .42 && R.rng > 5) R.rng = both(SCALES, R.rng, -1); };

/* A Sparrow goes where your radar lights him up, all the way. An AMRAAM only until its own radar is on. No radar on him for two seconds, and it is lost. */
function guide(sim, r) {
  const S = sim.S, R = S.r;
  for (const s of S.fight.shots) {
    const fox1 = s.kind === 'aim7'; if (!fox1 && s.kind !== 'aim120' || s.at_me || s.blind || s.t >= (fox1 ? s.tof : s.go) || !alive(S.fight.foes[s.foe])) continue;
    s.dark = R.stt && R.ls === s.foe || !fox1 && !R.stt && R.mode === 'tws' && R.p[s.foe] ? 0 : (s.dark || 0) + r;
    if (s.dark > 2) { s.blind = true; s.hit = false; sim.emit(fox1 ? 'The lock went before it got there, and a Sparrow has nothing else to go by. It misses. Lock him and shoot again.' : 'Your radar let go of him before the missile was active. It flies on blind and misses. Get him back and shoot again.', 'bad'); }
  }
}
function weapons(sim, r) {
  const S = sim.S, w = S.w, T = S.tac, F = S.fight;
  hunts(S);
  if (S.air.g > w.peak) w.peak = S.air.g;
  const fires = (S.sw.trigger === 'in' || T.burst > 0) && gunHot(S); T.burst = Math.max(0, T.burst - r);
  gunTick(S, F.foes.find(alive), r, fires, { rounds: DRUM, need: 18, rate: w.rate === 'hi' ? 100 : 67 });
  guide(sim, r);
  /* nobody runs out of missiles with somebody still flying */
  const Q = SCENES[S.air.scene];
  if (Q && gunUp(S) && !rounds(S) && F.foes.some(alive)) { if ((w.dry += r) > 1) { F.gun.fired = w.dry = 0; sim.emit('The drum is empty, and he still flies. The trainer fills it again: 578 rounds. Short bursts.', 'info'); } } else w.dry = 0;
  if (Q && round(S) && !left(S) && carried(S, w.sel) && F.foes.some((f, i) => alive(f) && !inbound(S, i))) { w.load = hang(Q.load); sim.emit('That was the last one, and he still flies. The trainer hangs new ones on the rails.', 'info'); }
}

/* You are flown: `bank` is held, and with it the heading comes round at the rate it does. The nose is held up a little more the steeper it is. */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air; a.to = { ias: a.home.ias, alt: a.home.alt, aoa: 2.4 + 1.8 * (1 / Math.max(.3, Math.cos(a.bank * RAD)) - 1), ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
}
const drift = (S, f, r, x, y, rate = 1.1) => turnsWith(S, f, r, { x, y, rate, wobble: .12 });
/* once he is burning you carry on past where it was */
const past = (S, f, r, near) => { f.rng = Math.max(near, f.rng - S.air.tas / 3600 * r); };

/* seconds he searches before he locks you, and that the page stays as it is once he has lost you */
const SEARCHES = 12.5, READ = 5;
export const lockedFor = (S, t) => S.fight.foes[0].radar === 'track' && S.tac.t > SEARCHES + t;
export const settledDown = S => S.tac.beaten && S.tac.t > READ;

const PLAY = {
  /* He breaks once the gun is set up: HI chosen, or a lock. With the radar he stays outside its circle for a moment first: the displays want to be read. */
  gun(S, f, r) {
    const T = S.tac, lone = S.air.scene === 'gun'; if (lone ? S.w.rate === 'hi' : locked(S)) T.set = true; if (alive(f) && gunSet(S) && T.set) T.on = true;
    const fight = T.on && alive(f) && gunSet(S); S.fight.chase = fight;
    fly(S, r, fight ? -58 : 0, fight ? { ias: 390 } : {});
    if (!alive(f)) return;
    f.burner = fight;
    if (fight) { const near = .165, kt = Math.min(230, Math.max(0, f.rng - near) * 1500 + 5); f.v = S.air.tas - kt; closes(S, f, r, { hold: near, kt }); const a = aim(S, f); turnsWith(S, f, r, { x: a.x, y: a.y, rate: 2.2, wobble: .2 }); }
    else { closes(S, f, r, { hold: .9, kt: 60 }); f.v = S.air.tas - 60; T.t = !lone && S.r.acm === 'gacq' ? T.t + r : 0; const g = T.t > 7.5; drift(S, f, r, lone ? 1.4 : g ? 3 : 13.5, lone ? -.6 : g ? -1.5 : 1.5, g ? 2.2 : 1.1); }
  },
  /* behind him with a Sidewinder: his heat for the seeker, or the radar first */
  nine(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, .45); return; }
    if (inbound(S, 0)) { fly(S, r); closes(S, f, r, { hold: .4, kt: 70 }); f.bank = 0; return; }
    const lone = S.air.scene === 'm9', on = holds(S), R = S.r, sees = heat(S) && !caged(S);
    fly(S, r, -5); f.v = S.air.tas - (f.rng > 1.26 ? 90 : 10); closes(S, f, r, { hold: 1.25, kt: 90 });
    /* locked, he drifts out until the seeker has him: the dot is to be steered in */
    const T = S.tac, g = glass(S, f); T.set = R.stt && (T.set || Math.hypot(g.x, g.y) > 4.4); T.t = T.set && on ? T.t + r : 0; const steer = T.t > 2.5;
    const [x, y] = lone ? on ? [1.7, .7] : sees ? [.1, 0] : [4.6, 1.6] : R.stt ? steer ? [1.1, .5] : [4.6, 1.9] : R.acm === 'bst' ? [.1, 0] : [5, 1.4];
    drift(S, f, r, x, y, R.acm === 'bst' && !R.stt || steer ? 1 : R.stt ? 2 : 1.4);          // slowly into the dashed circle: it is to be seen
  },
  /* he is well off to the left: this one is shot with the head turned */
  wide(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, .5); return; }
    fly(S, r);
    if (inbound(S, 0)) closes(S, f, r, { hold: .5, kt: 40 });
    else { closes(S, f, r, { hold: 1.1, kt: 30 }); drift(S, f, r, -21, -5); f.hdg = S.air.hdg + 24; f.bank = 38; }
  },
  /* nose to nose, from far out */
  long(S, f, r) {
    const F = S.fight, b = target(S), shot = F.shots.some(o => !o.at_me), near = S.air.scene === 'fox1' ? 8 : 13;
    F.foes.forEach((q, i) => { if (!alive(q)) { past(S, q, r, 2.2); return; } q.hdg = q.brg + 180; closes(S, q, r, { hold: inbound(S, i) ? 1 : (S.r.ls >= 0 || shot ? near : 19) + i * 1.2 });
      if (S.r.ls === i) q.alt = Math.max(Math.min(q.alt, S.air.alt + 1000), q.alt - 110 * r); });      // he comes down to you
    const az = alive(b) ? azOf(S, b) : 0; fly(S, r, clamp(az * 9, -38, 38) * (Math.abs(az) > .15 ? 1 : 0));
  },
  /* he shoots first, once you can see it and do something about it */
  defend(S, f, r, sim) {
    const T = S.tac, C = S.cm, off = off180(f.brg - S.air.hdg);
    /* not before everything is set, and then with time to read each of the rings he goes through */
    if (listening(S) && armed(S) && manual(S) && C.hud) T.on = true;
    if (T.on) T.t += r;
    if (T.on && !T.beaten && f.radar === 'search' && T.t > SEARCHES) { f.radar = 'track'; T.t = SEARCHES; }
    if (!T.beaten && f.radar === 'track' && T.t > SEARCHES + 8) { f.radar = 'launch'; C.out = 0; launchAt(S, f, { kind: 'r27', tof: 32 }); }
    const s = f.radar === 'launch' ? S.fight.shots.filter(o => o.at_me).at(-1) : null, says = s ? dodge(S, s, { decoys: C.out, need: 6, beam: 22 }) : null;
    if (says === 'beaten') { f.radar = 'search'; T.beaten = true; T.t = 0; sim.emit('It has lost you. The missile goes for the chaff and drops behind you.', 'good'); }
    if (says === 'hit') { sim.emit(beamOff(S) > 22 ? 'That one would have had you: it was never on your beam. He shoots again.' : 'That one would have had you: not enough chaff. He shoots again.', 'bad'); f.radar = 'search'; T.t = SEARCHES - 6; }
    /* away from him until he is abeam, and back in when it is over */
    const turning = !!s && f.radar === 'launch' && s.t > 2.5, back = T.beaten && T.t > READ, miss = off180(off - (turning ? 90 : 0));
    fly(S, r, turning || back ? clamp(miss * 4, -74, 74) : 0, turning || back ? { ias: 430 } : {});
    f.hdg = f.brg + 180 + (T.beaten ? 40 : 0); closes(S, f, r, { hold: 12.5, kt: Math.abs(off) > 60 ? 380 : 820 });
  },
};
const WHO = { gun: 'gun', gunr: 'gun', m9: 'nine', m9r: 'nine', m9x: 'wide', fox1: 'long', fox3: 'long', tws: 'long', defend: 'defend' };
const beamOff = S => Math.abs(90 - Math.abs(off180(S.fight.foes[0].brg - S.air.hdg)));
export const abeam = S => beamOff(S) < 12;
export const missileAt = S => S.fight.shots.some(s => s.at_me && !s.beat && !s.there);

/* Your head: with the helmet lit and a 9X up it turns to him, and back when he is down. */
function head(S, r) {
  const f = S.fight.foes[0];
  if (S.air.scene !== 'm9x' || S.sw.hmdKnob === 'off' || sel(S) !== 'X' || !alive(f) && f.gone > 3) { S.look = null; return; }
  if (!alive(f)) return;
  if (!S.look) S.tac.t = 0;
  S.tac.t += r;
  const g = glass(S, f), to = { x: g.x + .3, y: g.y - .6 }, h = S.look || (S.look = { x: -11, y: -4.4 });
  if (S.tac.t < 3) return;                                                 // what is in the picture first
  const d = Math.hypot(to.x - h.x, to.y - h.y), k = d > 7 * r ? 7 * r / d : 1; h.x += (to.x - h.x) * k; h.y += (to.y - h.y) * k;
}
export const looked = S => { const h = helmet(S); if (!h) return false; const g = glass(S, S.fight.foes[0]); return Math.hypot(g.x - h.x, g.y - h.y) < 1.2; };

/* The hats and the trigger go back by themselves. A hat does what it does where it is left, not on the way there. */
const HATS = { weaponSel: pick, sensorSel: sense, antElev: antenna, dispenseSw: dispense };
function hats(sim, r) {
  const S = sim.S, H = S.w.hat;
  for (const id in HATS) {
    const at = S.sw[id], h = H[id] || (H[id] = { at: 'centre', t: 0 });
    if (at !== h.at) { h.at = at; h.t = 0; if (at !== 'centre') HATS[id](sim, at); } else if (at !== 'centre' && (h.t += r) > .5) { h.at = 'centre'; sim.set(id, 'centre'); }
  }
  /* the release button comes out by itself too, but not while the computer has it held */
  for (const [id, after] of [['trigger', .5], ['undesig', .5], ['tdc', .5], ['tdcPress', .5], ['wpnRel', .5], ...(S.gps?.mav ? [['uncage', .5]] : [])]) {
    if (id === 'tdcPress' && S.gps?.mav?.held) continue;
    if (id === 'wpnRel' && (S.ag?.held || S.gps?.held)) continue; if (S.sw[id] !== (id === 'uncage' ? 'held' : 'in')) { H[id] = 0; continue; } H[id] = (H[id] || 0) + r; if (H[id] > after) sim.set(id, 'out'); }
  /* and the cage button once the missile is off the rail */
  if (S.sw.uncage === 'held' && S.fight.shots.some(o => !o.at_me && /^aim9/.test(o.kind) && o.t > .8 && o.t < 1.6)) sim.set('uncage', 'out');
}

export function fight(sim, dt, real) {
  const S = sim.S, k = S.air.scene, r = real;
  hats(sim, r);
  if (S.gps && !S.strike) gpsTick(S, r);                                    // on the ramp there is nothing else of it
  if (drill(S)) { groundFrame(sim, dt, r); dispenser(sim, r); return; }
  if (r > 0 && k) {
    S.air.home = S.air.home || { ias: S.air.ias, alt: S.air.alt };
    PLAY[WHO[k]](S, S.fight.foes[0], r, sim); head(S, r);
  } else { S.fight.chase = false; S.look = null; }
  dispenser(sim, r); radar(S, r); weapons(sim, r);
  if (r > 0) fightTick(S, dt, r);
}

/* ---------------- what the two pages read ---------------- */
export function storesPage(S) {
  const w = S.w, k = sel(S), z = k && zone(S), f = target(S), a = S.air, g = v => Math.round(v * 10) / 10, tens = v => Math.round(v / 10) * 10 || 0;
  return { sel: k, load: Object.fromEntries(Object.entries(w.load).filter(([, l]) => l && l[1] > 0).map(([n, [t, c, h]]) => [n, [TYPES[t] ? TYPES[t].name : t, c, h]])), at: k && k !== 'G' ? station(S) : 0,
    rounds: rounds(S) || 'XXX', shot: w.round, rate: w.rate, size: w.size, mode: w.mode, row: rowUp(S) ? 1 : 0,
    lock: z && round(S).group === 'radar' && tracks(S) ? { rng: Math.round(f.rng * 1852 / 10) * 10, vc: closure(S, f), max: g(z.max), ne: g(z.ne), min: z.min, aspect: Math.round(aspect(S, f)), v: (f.v / 600).toFixed(1), diff: tens(f.alt - a.alt), alt: tens(f.alt),
      tas: Math.round(a.tas), climb: Math.round(Math.atan2(a.vs, Math.max(a.tas, 60) * 101.3) / RAD) || 0, roll: Math.round(a.bank) || 0, ...(k === 'S' ? { tof: Math.round(TYPES.S.tof(f.rng)) } : {}) } : null };
}
export const weaponWords = S => { const k = sel(S), n = String(left(S)); return !k ? '' : k === 'G' ? 'GUN' : TYPES[k].name + (n.length > 1 ? '' : ' ') + n; };
export function radarPage(S) {
  const R = S.r, f = target(S), a = S.air, on = radarOn(S), aa = inAA(S), trk = on && aa && tracks(S), z = trk && round(S) ? zone(S) : null, st = trk && steering(S), up = (v, n = 1) => Math.round(v * n) / n || 0;
  const d = { mode: R.mode.toUpperCase(), acm: aa && R.acm && !R.stt ? R.acm : '', stt: aa && R.stt ? 1 : 0, scale: R.rng, bars: R.bar, az: R.az, own: aa && R.mine ? 1 : 0, wpn: aa ? weaponWords(S) : '', el: trk && R.stt ? up(elOf(S, f), 5) : R.el,
    hits: [], track: [], shoot: trk && shoot(S) ? 1 : 0, word: R.auto > 0 ? 'AACQ' : '' };
  if (!on || !aa) return d;
  Object.entries(R.p).forEach(([i, p]) => {
    const q = S.fight.foes[i]; i = +i; if (!q) return;
    const it = { x: up(p.az, 5), r: up(p.r, 50) };
    if (R.stt || R.mode === 'tws' && p.n > 1) d.track.push({ ...it, ls: i === R.ls ? 1 : 0, dt2: i === R.dt2 ? 1 : 0, rank: seen(S).indexOf(i) + 1, crs: Math.round(off180(q.hdg - a.hdg) / 5) * 5, mach: (q.v / 600).toFixed(1), alt: (q.alt / 1000).toFixed(1) });
    else d.hits.push({ ...it, old: Math.min(3, Math.floor((R.t - p.t) / .8)) });
  });
  if (!R.stt && !R.acm) { const at = Math.min(R.tdc.r, R.rng), [lo, hi] = covers(S, at); d.tdc = { x: up(R.tdc.x, 5), r: up(at, 20), lo: Math.round(lo / 1000), hi: Math.round(hi / 1000) }; }
  if (trk) Object.assign(d, { at: { r: up(f.rng, 50), x: up(azOf(S, f), 5) }, vc: Math.round(closure(S, f) / 10) * 10, crs: Math.round((f.hdg % 360 + 360) % 360), diff: ((f.alt - a.alt) / 1000).toFixed(1) });
  if (st) d.dot = [up(st.x / CIRCLE, 100), up(st.y / CIRCLE, 100)];
  const limits = q => [q.max, q.ne, q.min].map(v => up(v, 10));
  if (z) d.zone = limits(z);
  const b = z && !R.stt && second(S); if (alive(b)) d.zone2 = [up(azOf(S, b), 5), ...limits(zone(S, b))];      // both of them have one (page 207)
  const s = trk && inbound(S, R.ls); if (s) d.fly = up(f.rng * s.t / s.tof, 20);
  if (trk && sel(S) === 'C' && z && f.rng < z.max) d.foot = [Math.max(1, Math.round(18 * clamp((z.max - f.rng) / (z.max - z.ne), 0, 1))), Math.round(alone(f.rng))];
  return d;
}
