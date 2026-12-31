/* ============================================================
   MIG-21BIS · THE FIGHT
   The radar, the gunsight, the missiles, the gun, the warning receiver and the dispensers, and who is out
   there. The glass, the scope, the lamps and the window only read what is kept here, and all of them read
   the same man in S.fight. What each switch does and what then shows is from Chuck's MiG-21bis guide: the radar
   149 to 174, the sight 178 to 194, the gun 190, the R-3S 196, the R-60 200, the R-3R 208, the dispensers and
   the warning receiver 259 to 271.

   Two things are not as in other jets. In a missile attack nothing on the glass follows him: the pipper hangs still, and
   the whole jet is pointed. And nothing tells of a launch: four lamps say from which quarter a radar looks, and no more.

   S.load   what hangs on pylons 1 to 4: { 1:['r60', 2], … }. 1 and 2 are the inner ones, left and right, 3 and 4 the outer ones. Nothing: ['', 0]. hang() puts it there
   S.tank   the tank under the belly. S.upk: the panel over the glass that comes with gun pods, { loaded }, or null: then its switches are not there either
   S.lock, S.cue, S.tdc, S.iff     the radar's lock, its two lines and where they are (km), and how long the question is still out
   S.aso    the dispensers: flares, chaff, and what went out since the last missile was launched at you
   S.strike a drill at the ground: strike.js. There him(S) is nobody, and the radar finds nobody
   S.play   how far the drill has got: which of them is flown is S.air.scene

   He is in nautical miles and feet, as in every jet; what the pilot reads is in km and m.
   ============================================================ */
import { RUNS } from './plans.js';
import { arrive, barSays, barTop, dot, ground, groundEgress, groundFrame, groundLnch, groundMarks, groundRelease, groundSays, groundSqueeze, needle, ring } from './strike.js';
import { fightTick, fightState, gunTick, turnsWith, closes, glass, putOn, offBy, launch, launchAt, dodge, aspect, azOf, bullet, timeTo, off180 } from '../kit/fight.js';

const RAD = Math.PI / 180, FT = 6076.12, KM = 1.852, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, to, by) => v + clamp(to - v, -by, by), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

/* ---------------- what this needs to know of the jet ---------------- */
export const E = S => S.eng.E, on = (S, id) => S.sw[id] === 'on';
export const acGen = S => E(S).lit && E(S).n2 >= 47 && on(S, 'acGen');
export const ac = S => S.power && (acGen(S) || on(S, 'inv1') || on(S, 'inv2'));                  // the gyros, the radio aids and the radar want this
export const has = (S, id) => S.power && on(S, id);                         // on the main panel, switched on, and there is current for it
export const height = S => Math.max(0, S.air.alt - S.air.ground) * .3048, metres = S => S.air.alt * .3048;
export const airborne = S => height(S) > 4, onWheels = S => height(S) < 1.5;

export const arms = () => ({
  fight: fightState(), load: { 1: ['r60', 2], 2: ['r60', 2], 3: ['r3r', 1], 4: ['r3r', 1] }, loaded: false,
  tank: true, upk: null, bare: 0, cool: 37 * 60, tdc: 3, cue: false, lock: false, iff: 0, smoke: 0,
  aso: { fl: 40, ch: 16, out: 0 }, play: { t: 0, on: false, burst: 0, beaten: false, past: false, at: false, beam: 0 },
});
const him = S => S.strike ? null : S.fight.foes[0], alive = f => !!f && f.gone === null;
const inFlight = S => S.fight.shots.find(s => !s.at_me && s.t < s.tof);
/* down, and long enough ago to have been looked at */
export const down = (S, secs = 0) => { const f = him(S); return !!f && f.gone !== null && f.gone > secs; };
export const range = S => him(S) ? him(S).rng * KM : 0;                    // km
/* where he is on the glass. Burning he sinks, as the window has it */
function at(S) {
  const f = him(S); if (!f) return { x: 0, y: 0 };
  const g = glass(S, f), t = f.gone || 0; g.y -= Math.atan2(11 * t * t / (1 + t * .09), f.rng * FT) / RAD;
  return g;
}

/* ---------------- the radar ---------------- */
export const radarLit = S => ac(S) && S.sw.radarMode === 'on';
export const radarUp = S => radarLit(S) && S.tm.radar.ok;                   // three minutes at STANDBY at least, or there is no cue on the screen
export const locked = S => S.lock && radarUp(S);
const az = S => him(S) ? azOf(S, him(S)) : 0;                                // degrees off the nose, + to the right
const above = S => him(S) ? (him(S).alt - S.air.alt) * .3048 : 0;            // m
export const cued = S => S.cue && !!him(S) && radarUp(S) && Math.abs(S.tdc - range(S)) < 1;
export const centred = S => Math.abs(az(S)) < 3;
export const inCircle = S => { const p = at(S); return locked(S) && Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.2; };
export const lockNeeds = S => locked(S) || down(S) ? '' : S.sw.radarMode !== 'on' ? 'radarMode' : !S.tm.radar.ok ? '' : !cued(S) ? S.cue ? '' : 'twistGrip' : 'radLock';
/* how far a missile reaches at this range, km: the gap between the two long lines. It opens as he comes nearer (measured on pages 204 to 206, 214 and 215) */
const REACH = { r3r: [[2.5, 5.3], [4, 4.3], [10, 3.7], [15, 2.4]], r60: [[2, 8.7], [10, 5], [15, 4]] };
const between = (T, v) => { const i = clamp(T.findIndex(p => p[0] >= v), 1, T.length - 1), [a, b] = [T[i - 1], T[i]]; return clamp(v, T[0][0], T.at(-1)[0]) === v ? a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]) : v < T[0][0] ? T[0][1] : T.at(-1)[1]; };
export const reach = S => between(REACH[typeOf(S)] || REACH.r60, range(S));
export const inReach = S => locked(S) && range(S) <= reach(S);
/* LOCKED BEAM: the radar looks along the lower small cross of the net and nowhere else. Its lamp burns with the switch while the radar is on */
export const beamOn = S => radarLit(S) && on(S, 'lockBeam');
/* the scope's own numbers. `st`: off, stby, warm (ON too early: a picture without a cue), search, lock */
export function radarPicture(S) {
  const st = !ac(S) || S.sw.radarMode === 'off' ? 'off' : S.sw.radarMode === 'stby' ? 'stby' : !S.tm.radar.ok ? 'warm' : locked(S) ? 'lock' : 'search';
  const go = headReady(S) ? 1 : 0, d = { st, swoff: st !== 'off' && S.cool <= 0 ? 1 : 0, egress: 0, interf: 0, lnch: go, hr: go }, b = him(S);       // LNCH and HR on the screen are for missiles that need the radar
  if (st === 'off' || st === 'stby') return d;
  d.clutter = S.sw.radarLow === 'low' ? 0 : (S.sw.radarLow === 'comp' ? .4 : 1) * (metres(S) < 1500 ? 2 : 1);      // what comes back from the ground: over 1500 m only a strip at the foot
  d.sweep = Math.floor(S.t * 5) % 15;                                         // three seconds from side to side
  if (st === 'warm') return d;
  if (ground(S) && beamOn(S)) return Object.assign(d, { st: 'beam', clutter: 0, bar: r1(barTop(S)) });
  d.tdc = r1(S.tdc);
  if (st === 'search') return Object.assign(d, alive(b) && Math.abs(az(S)) <= 30 && range(S) <= 30 ? { seen: 1, az: r1(az(S)), rng: r1(range(S)), up: Math.sign(Math.round(above(S) / 300)), iff: S.iff > 0 ? 1 : 0 } : { seen: 0 });
  const p = at(S);
  return Object.assign(d, { az: r1(clamp(p.x, -20, 20)), el: r1(clamp(p.y, -13, 13)), rng: r1(range(S)), gap: r1(reach(S)), egress: alive(b) && range(S) < .8 ? 1 : 0 });
}
export function radarSays(S) {
  const d = radarPicture(S);
  if (d.st === 'beam') return barSays(S);
  return { off: 'dark', stby: 'standby, no picture', warm: 'a picture without a cue: not warm yet' }[d.st]
    || (d.st === 'lock' ? `locked at ${d.rng.toFixed(1)} km, mark ${inCircle(S) ? 'in the circle' : 'outside the circle'}, ticks ${inReach(S) ? 'inside' : 'outside'} the gap${d.lnch ? ', LNCH and HR lit' : ''}`
      : 'search' + (!d.seen ? ', nothing there' : d.iff ? `, one line at ${d.rng.toFixed(0)} km: not a friend` : `, contact at ${d.rng.toFixed(0)} km, ${Math.abs(d.az) < 3 ? 'on the centre line' : Math.abs(d.az).toFixed(0) + '\u00b0 ' + (d.az > 0 ? 'right' : 'left')}`) + (cued(S) ? ', cue on it' : '')) + (d.swoff ? ', SW OFF RADAR' : '');
}

/* ---------------- the gunsight ----------------
   The two wheels: how wide his wings are, m, and how far the gun shoots below the cross, degrees. The twist grip sets the distance, m: 400 at its stop;
   at AUT it reckons with 300, whatever the needle says, and lowers the pipper for the gun by itself (guide pages 191 to 193). */
const VM = 2346, GUN_ANGLE = .68;                                            // GSh-23: 715 m/s, in ft/s
const BASE = { m7: 7, m8: 8.1, m10: 10, m11: 11.4, m40: 40 };                 // MiG-21, F-5, what stands on the ground, MiG-29, a ship: the end of the wheel
export const aspBase = S => BASE[S.sw.aspBase] || 7, aspAngle = S => S.sw.aspAngle === 'gun' ? GUN_ANGLE : 0;
/* the needle on the missiles' scale, 1 to 9 km, and the little dial left of the sight, which has 2 to 5. Without a lock both rest at the left */
export const aspKm = S => ground(S) ? 0 : has(S, 'sightPwr') && locked(S) ? clamp(range(S), 1, 9) : 0;
export const aspRange = S => ground(S) ? needle(S) * 1000 : aspKm(S) ? 400 + (aspKm(S) - 1) * 200 : clamp(S.aspRng || 400, 400, 2000);          // both needles turn together: 1 km below is 400 m above
/* the white needle on the scale of the missiles: at the ground it goes with the red one, along the lowest row, 0.4 to 2 km */
export const aspWhite = S => ground(S) ? needle(S) > .4 ? 1 + (needle(S) - .4) * 5 : 0 : aspKm(S);
const auto = S => S.sw.sightAuto === 'aut';
/* thousandths from the dot to the leaves of the ring. At AUT an F-5 fills it at 300 m; 15 it is then (page 193) */
export const aspRing = S => S.sw.sightMsl === 'gyro' && S.sw.sightGun === 'gn' ? clamp(auto(S) ? 1.87 * aspBase(S) : 680 * aspBase(S) / aspRange(S), 8, 60) : 10.2;
/* what is on its glass. 0 dark, 1 to 3 how bright; the pipper x to the right and y up of the cross, in degrees, and `ring` as above.
   At MSL it hangs still in the cross. At GYRO it is where the shells are at the distance that is set, so it trails behind the turn; past 7 degrees it can go no further */
const BRT = { min: 1, mid: 2, max: 3 };
export function sightPicture(S) {
  const live = has(S, 'sightPwr'), d = { net: live && on(S, 'netSw') ? BRT[S.sw.netBrt] : 0, pip: live && on(S, 'pipper') ? BRT[S.sw.pipperBrt] : 0, x: 0, y: 0, ring: r1(aspRing(S)) };
  if (ground(S)) { const p = dot(S); return Object.assign(d, { x: r2(p.x), y: r2(p.y), ring: r1(ring(S)) }); }
  if (S.sw.sightMsl !== 'gyro' || !airborne(S)) return d;
  const T = timeTo((auto(S) ? 300 : aspRange(S)) / .3048, VM), p = bullet(S, T, VM), drop = 16.1 * T / (VM * .85) / RAD, b = S.air.bank * RAD;
  if (!auto(S) && !aspAngle(S)) { p.x -= drop * Math.sin(b); p.y += drop * Math.cos(b); }                                      // nobody has told it that shells fall
  const far = Math.hypot(p.x, p.y), k = far > 7 ? 7 / far : 1;
  return Object.assign(d, { x: r2(p.x * k), y: r2(p.y * k) });
}
export const sightSays = S => { const d = sightPicture(S), how = n => ['', ', dim', '', ', bright'][n], f = him(S);
  return (!d.net && !d.pip ? 'dark' : [d.net ? 'net' + how(d.net) : '', d.pip ? 'pipper' + how(d.pip) + (S.sw.sightMsl === 'msl' ? ', fixed' : ', free') : ''].filter(Boolean).join(' and ')) + (ground(S) ? groundSays(S) : down(S) ? '; he burns' : f && S.air.scene !== 'defend' && f.rng < 3.5 ? `; he is ${Math.hypot(at(S).x, at(S).y) < 1.5 ? 'at the pipper' : 'off to the side'}` : ''); };
export const sightLit = S => has(S, 'sightPwr');                            // the red windows for BASE and ANGLE
/* The kit's marks. Nothing on this glass is a box or a seeker's circle; the pipper is reckoned for 300 m, and right when he is there */
export function marks(S) {
  if (ground(S)) return groundMarks(S, sightPicture(S).pip > 0);
  const f = him(S), d = sightPicture(S), gun = d.pip > 0 && S.sw.sightMsl === 'gyro' && S.sw.sightGun === 'gn' && alive(f);
  return { box: null, sees: null, locked: false, pipper: gun ? { x: d.x, y: d.y } : null, tracking: gun && auto(S) && Math.abs(range(S) - .3) < .06, vm: VM };
}

/* ---------------- the missiles ----------------
   The knob says where to begin, and the switch below it what to look for: at IR-SAR 1 and IR it takes the first heat seeker of 1, 2, 3, 4 (pages 197, 209).
   far: how far a heat seeker sees, km, and good: how far a missile kills. At IR-SAR 1-2 and 3-4 both pylons go on one press */
const KINDS = { r60: { name: 'R-60M', head: 'ir', far: 4, good: 4, cone: 8, tof: 2 }, r3s: { name: 'R-3S', head: 'ir', far: 4.8, good: 3, cone: 5, tof: 2.2 }, r3r: { name: 'R-3R', head: 'sar', good: 3.4, cone: 2.2, tof: 2 } };
const FROM = { ir1: [1, 2, 3, 4], ir2: [2, 3, 4, 1], ir3: [3, 4, 1, 2], ir4: [4, 1, 2, 3], ir12: [1, 2], ir34: [3, 4] };
const HUNG = { 1: [-8, -5, -8], 2: [8, -5, -8], 3: [-11, -5, -10], 4: [11, -5, -10] };
const holds = (S, n, head) => S.load[n][1] > 0 && (KINDS[S.load[n][0]] || {}).head === head;      // a missile of that sort, and not a bomb or a pod
export const pylon = S => (FROM[S.sw.wpnSel] || []).find(n => holds(S, n, S.sw.mslType)) || 0;
export const typeOf = S => pylon(S) ? S.load[pylon(S)][0] : '';
const power = n => n === 0 ? '' : n < 3 ? 'pyl12' : 'pyl34';
/* the switch to see to next, or nothing. A drill wants one kind of missile */
const HEAD = { r3r: 'sar' };
export function shotNeeds(S) {
  const head = HEAD[S.air.scene] || 'ir', p = pylon(S);
  return !S.power ? 'battSw' : !on(S, 'irHeat') ? 'irHeat' : !on(S, 'mslArm') ? 'mslArm' : S.sw.mslType !== head ? 'mslType' : !p ? 'wpnSel' : !on(S, power(p)) ? power(p) : !on(S, 'sightPwr') ? 'sightPwr' : S.sw.masterMode !== 'air' ? 'masterMode' : '';
}
const set = S => S.power && !shotNeeds(S) && !onWheels(S);
/* what the missile sees: a heat seeker looks for itself, and the R-3S only sees a hot tail; an R-3R has to be shown him by the radar */
const headReady = S => set(S) && S.sw.mslType === 'sar' && alive(him(S)) && inReach(S) && Math.abs(at(S).x) < KINDS.r3r.cone && Math.abs(at(S).y) < KINDS.r3r.cone;
export function sees(S) {
  const f = him(S), q = KINDS[typeOf(S)];
  if (!q || !set(S) || !alive(f) || inFlight(S)) return false;
  if (q.head === 'sar') return headReady(S);
  const p = at(S);
  return range(S) <= q.far && Math.hypot(p.x, p.y) < q.cone && (typeOf(S) !== 'r3s' || Math.abs(aspect(S, f)) < 45);
}
export const tone = S => { const q = KINDS[typeOf(S)]; return !q || !set(S) || !alive(him(S)) || inFlight(S) ? null : sees(S) ? 'lock' : q.head === 'ir' ? 'growl' : null; };
export const underway = S => !!inFlight(S);
export const sent = S => S.fight.shots.some(s => !s.at_me);
/* why nothing leaves the rail */
const NOT = { battSw: 'There is no current: BATTERY and the generator are off.', irHeat: 'The missiles are cold: IR-SAR HEAT is off.', mslArm: 'MSL RKT LNCH is off: nothing leaves the rail.', pyl12: 'That missile hangs on pylon 1 or 2, and those have no power.', pyl34: 'That missile hangs on pylon 3 or 4, and those have no power.', sightPwr: 'SIGHT is off.', masterMode: 'The AIR / GND switch is at GND.' };
const CHASE = 150, HOLD = 1.5;                                                // kt you gain on him while it flies, and the km where you stop
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export function release(sim) {
  if (ground(sim.S)) return groundRelease(sim);
  const S = sim.S, f = him(S), need = shotNeeds(S);
  if (S.air.scene === 'jettison') return no(sim, 'Nothing is fired in this lesson: it is all thrown off, with the buttons under the covers on the pedestal.');
  if (S.sw.wpnSafety !== 'open') return no(sim, 'The red cover is down over the button.');
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (down(S)) return no(sim, 'He is down already.');
  if (inFlight(S)) return no(sim, 'One is on its way. Wait.');
  if (need === 'mslType') return no(sim, S.sw.mslType === 'neut' ? 'The missile switch is at NEUT: no missile is chosen.' : HEAD[S.air.scene] ? 'The missile switch is at IR: that is an R-60, and this lesson is the R-3R. SAR, down.' : 'The missile switch is at SAR: that looks for an R-3R, which needs a radar lock. IR, up.');
  if (need === 'wpnSel') return no(sim, 'The weapon knob is not at IR-SAR.');
  if (need) return no(sim, NOT[need]);
  const n = pylon(S), q = KINDS[S.load[n][0]], km = range(S);
  if (!f) return no(sim, 'There is nobody to shoot at.');
  if (!sees(S)) return no(sim, q.head === 'sar' ? !locked(S) ? 'No lock, so the R-3R has nobody to go to. Lock him with the radar first.' : !inReach(S) ? `No LNCH light: he is at ${km.toFixed(1)} km, and the ticks are still outside the gap.` : 'No LNCH light: put him in the circle first.'
    : `No tone and no LNCH light: the missile does not see him yet. ${km > q.far ? 'He is still too far off for it.' : 'Point the jet at him.'}`);
  f.v = S.air.tas - CHASE;
  const tof = km * q.tof, end = Math.max(Math.min(f.rng, HOLD / KM), f.rng - CHASE / 3600 * tof) * FT, all = S.sw.wpnSel === 'ir12' || S.sw.wpnSel === 'ir34' ? FROM[S.sw.wpnSel].filter(k => holds(S, k, q.head)) : [n];
  all.forEach((n, i) => {
    const kind = S.load[n][0], s = launch(S, { kind, side: n % 2 ? -1 : 1, off: HUNG[n], tof: tof + i * .4, foe: f, hit: km <= KINDS[kind].good });
    s.el = Math.asin(clamp(end * Math.sin((S.air.pitch + at(S).y) * RAD) / s.far, -1, 1)) / RAD;      // how high he is when it gets there, and not now
    if (i) s.mate = true;                                                   // the other one of a pair: what is said of one goes for both
    if (--S.load[n][1] === 0 && ![1, 2, 3, 4].some(k => S.load[k][0] === kind && S.load[k][1])) s.last = true;
  });
  S.smoke = 5;
  sim.emit(all.length > 1 ? 'Both away.' : 'Missile away.', 'good'); return true;
}

/* ---------------- what hangs under the jet ----------------
   A pod stays on its pylon when it is empty; a missile, a bomb or a rocket of its own does not. The lamps on the pedestal say so (guide pages 48, 231, 258):
   PYLON for one with something on it and power, UB POD EMPTY for one with nothing on it, or an empty pod */
const PODS = ['s5', 'upk'];
export const hangs = (S, n) => S.load[n][1] > 0 || PODS.includes(S.load[n][0]);
export const spent = (S, n) => !(S.load[n][1] > 0);
export function hang(S, load, tank = true) { S.load = structuredClone(load); S.tank = tank; S.upk = Object.values(load).some(l => l[0] === 'upk') ? { loaded: false } : null; }
/* The two buttons under the red covers throw off whatever is on a pair of pylons, and the one on the stick the tank */
export function jettison(sim, pair, cover) {
  const S = sim.S;
  if (S.sw[cover] !== 'open') return no(sim, 'The red cover is shut over the button.');
  if (!S.power) return no(sim, NOT.battSw);
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (!pair.some(n => hangs(S, n))) return no(sim, `Nothing hangs on pylons ${pair.join(' and ')} any more.`);
  for (const n of pair) S.load[n] = ['', 0];
  sim.emit(`A thump: pylons ${pair.join(' and ')} are empty.`, 'good');
}
/* What a step of that still needs: the id of the switch, or nothing. n: the pylon it is about, or 'tank' */
const goneBy = (S, n) => n === 'tank' ? !S.tank : !hangs(S, n);
export const jettNeeds = (S, n) => { const [cover, button] = n === 'tank' ? ['', 'tankDrop'] : n < 3 ? ['jettInCover', 'jettIn'] : ['jettOutCover', 'jettOut']; return goneBy(S, n) ? '' : !S.power ? 'battSw' : cover && S.sw[cover] !== 'open' ? cover : button; };
/* the lamps that tell of it burn only with power for the pylons */
export const lampNeeds = S => !S.power ? 'battSw' : ['pyl12', 'pyl34'].find(id => !on(S, id)) || '';
export function dropTank(sim) {
  const S = sim.S;
  if (!S.power) return no(sim, NOT.battSw);
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (!S.tank) return no(sim, 'The tank has gone already.');
  S.tank = false; sim.emit('The tank drops off.', 'good');
}

/* ---------------- the gun pods ---------------- a panel of their own: power, which gun the trigger means, and the charge that loads them */
export const upkReady = S => !!S.upk && has(S, 'upkPwr') && S.upk.loaded;
export function upkReload(sim) {
  const S = sim.S;
  if (!S.upk) return;
  if (!S.power) return no(sim, NOT.battSw);
  if (!has(S, 'upkPwr')) return no(sim, 'Nothing moves: POWER on this panel is off.');
  S.upk.loaded = true;
}

/* ---------------- the gun ---------------- 250 rounds, four seconds of them. The first charge of RELOADING loads it */
const GUN = { rounds: 250, rate: 62.5, vm: VM, need: 10, span: 27 };
export const gunReady = S => has(S, 'gunPwr') && S.loaded && S.fight.gun.fired < GUN.rounds;
export function reload(sim) {
  const S = sim.S;
  if (!S.power) return no(sim, NOT.battSw);
  if (!has(S, 'gunPwr')) return no(sim, 'Nothing moves: GUN on the right wall is off.');
  S.loaded = true;
}
export function squeeze(sim) {
  if (ground(sim.S)) return groundSqueeze(sim);
  const S = sim.S, G = S.fight.gun;
  if (!S.power) return no(sim, NOT.battSw);
  if (!has(S, 'gunPwr')) return no(sim, 'The gun does not fire: GUN on the right wall is off.');
  if (!S.loaded) return no(sim, 'The gun is not loaded: READY is dark. Hold the first RELOADING button.');
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (G.fired >= GUN.rounds) { G.fired = 0; return no(sim, 'Empty: 250 rounds are four seconds. The trainer fills it again. Short bursts.'); }
  if (blind(S)) no(sim, `Guesswork: ${UNSET[gunNeeds(S)]}, and the dot is no help. Set the sight first.`);
  S.play.burst = 1.4;                                                       // one squeeze is a burst, however short the click
}
/* everything on the sight that a gun attack needs, in the order of the checklist */
export const gunNeeds = S => !S.power ? 'battSw' : !on(S, 'gunPwr') ? 'gunPwr' : !S.loaded ? 'gunLoad' : !on(S, 'sightPwr') ? 'sightPwr' : !on(S, 'pipper') ? 'pipper' : S.sw.sightGun !== 'gn' ? 'sightGun' : !auto(S) ? 'sightAuto' : S.sw.sightMsl !== 'gyro' ? 'sightMsl' : S.sw.aspBase !== 'm8' ? 'aspBase' : '';
/* a sight that does not show where the shells go. How wide he is only changes the ring */
const UNSET = { sightPwr: 'SIGHT is off', pipper: 'the pipper is off', sightGun: 'GN / LNC is at LNC', sightAuto: 'AUT / MAN is at MAN', sightMsl: 'the pipper is fixed, at MSL' };
const blind = S => !!UNSET[gunNeeds(S)];
/* ft that the burst would go past him now */
export const onDot = S => { const f = him(S); return down(S) || !!f && offBy(S, f, VM) < 7; };

/* ---------------- the warning receiver ----------------
   Four lamps, one for each quarter: front left, front right, rear left, rear right. Nothing says who, how far, or that a missile is coming.
   It is blind above and below: more than 45 degrees out of the plane of your wings (page 270). 0 dark, 1 blinking, 2 steady */
export function warned(S) {
  const f = him(S); if (!has(S, 'rwrPwr') || !alive(f) || !f.radar) return { lamp: -1, how: 0 };
  const a = az(S), off = Math.abs(Math.asin(clamp(Math.sin(S.air.bank * RAD) * Math.sin(a * RAD), -1, 1))) / RAD;
  return off > 45 ? { lamp: -1, how: 0 } : { lamp: (Math.abs(a) > 90 ? 2 : 0) + (a > 0 ? 1 : 0), how: f.radar === 'search' ? 1 : 2 };
}
const QUARTER = ['front left', 'front right', 'rear left', 'rear right'];
export const rwrLit = S => { const w = warned(S); return w.how === 2 || w.how === 1 && S.t % 1 < .45 ? w.lamp : -1; };
export const rwrSays = S => { const w = warned(S); return !has(S, 'rwrPwr') ? 'off' : w.how ? `${QUARTER[w.lamp]}, ${w.how === 2 ? 'steady: a lock' : 'blinking: somebody searches'}` : 'no lamp lit'; };

/* ---------------- flares and chaff ---------------- one of each a press */
export function dispense(sim) {
  const S = sim.S, A = S.aso;
  if (S.sw.asoCover !== 'open') return no(sim, 'Nothing comes out: the red cover is shut over the button.');
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (!A.ch) { A.ch = 16; A.fl = 40; return no(sim, 'Empty: 16 chaff are soon gone. The trainer fills it again.'); }
  A.ch--; A.fl--; A.out++;
}
export const missileAt = S => S.fight.shots.some(s => s.at_me && !s.beat && !s.there);
/* and long enough to have been seen */
export const smoke = S => S.fight.shots.some(s => s.at_me && !s.there && s.t > 3.5);
const beamOff = S => him(S) ? Math.abs(90 - Math.abs(az(S))) : 0;

/* ---------------- who is out there ----------------
   km and degrees off the nose, and for the two with the radar where the climb to his height begins and ends.
   In a missile attack he ends up just beside the dot, right and a little up, as on pages 198 and 206: behind it nobody would see him */
const BESIDE = .3, ABOVE = .2;
const HEAT = { 1: ['r60', 2], 2: ['r60', 2], 3: ['r3r', 1], 4: ['r3r', 1] };
const SCENES = {
  gun: { km: 1.2, x: 4, y: 1.4 },
  r3s: { km: 6.2, x: 17 + BESIDE, y: 0, load: { 1: ['r3s', 1], 2: ['r3s', 1], 3: ['r3r', 1], 4: ['r3r', 1] } },
  r60: { km: 14, x: 12 + BESIDE, y: 2.2, load: HEAT, from: 14764, to: 16404 },
  r3r: { km: 13, x: -10 + BESIDE, y: -1.5, load: HEAT, from: 16404, to: 15420 },
  defend: { type: 'mig29', km: 28, x: 20, y: -2.4, nose: true },
};
const AOA = 2.4;
const atGround = S => !!RUNS[S.air.scene];
/* nobody to shoot at: four rocket pods and the belly tank, to be thrown off (guide page 258) */
const LOAD = { 1: ['s5', 32], 2: ['s5', 32], 3: ['s5', 16], 4: ['s5', 16] };
export function scene(sim) {
  if (atGround(sim.S)) return arrive(sim.S);
  if (sim.S.air.scene === 'jettison') return hang(sim.S, LOAD);
  const S = sim.S, Q = SCENES[S.air.scene]; if (!Q) return;
  if (Q.load) hang(S, Q.load);
  Object.assign(S.air, { aoa: AOA, pitch: AOA, home: { ias: S.air.ias, alt: S.air.alt } });
  const f = { type: Q.type || 'f5', brg: 0, rng: Q.km / KM, alt: S.air.alt, hdg: 0, bank: 0, pitch: 0, v: 380, burner: false, radar: null, gone: null };
  putOn(S, f, Q.x, Q.y); f.hdg = Q.nose ? f.brg + 180 : f.brg;
  S.fight.foes = [f]; S.fight.trigger = 'trigger';
}
/* at this height over the pipper, whatever the nose does. His bearing stays what it is */
const level = (S, f, y) => { f.alt = S.air.alt + Math.tan((S.air.pitch + y) * RAD) * f.rng * FT; };
const past = (S, f, r) => { f.rng = Math.max(Math.min(f.rng, .35), f.rng - S.air.tas / 3600 * r); };
const nears = (S, f, r, km, kt) => { f.v = S.air.tas - kt; closes(S, f, r, { hold: km / KM, kt }); };

const PLAY = {
  /* he turns gently, and you with him once the sight is set */
  gun(S, f, r) {
    const T = S.play, a = S.air; if (!gunNeeds(S)) T.on = true;
    const go = T.on && alive(f); S.fight.chase = go;
    const bank = go ? -32 : 0; a.to = { ias: a.home.ias, alt: a.home.alt, aoa: AOA + (go ? .5 : 0), bank }; a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
    if (!alive(f)) { past(S, f, r); return; }
    const p = !go ? { x: 4, y: 1.4 } : blind(S) ? { x: 2.6, y: 1.2 } : sightPicture(S);      // the pilot flies the dot on to him, and the dot is right at 300 m only. Without a sight that is set he has nothing to fly by
    nears(S, f, r, go ? .3 : 1.2, go ? clamp((range(S) - .3) * 380, 6, 200) : 0);
    turnsWith(S, f, r, { x: p.x, y: p.y, rate: 1.8, wobble: .12 });
  },
  /* behind him, and the speck on the pipper */
  r3s(S, f, r) {
    if (!alive(f)) { past(S, f, r); return; }
    const near = S.sw.sightMsl === 'msl' && centred(S);
    nears(S, f, r, inFlight(S) ? HOLD : near ? 1.9 : 5.4, inFlight(S) ? CHASE : near ? 210 : 60); level(S, f, ABOVE);
  },
  /* the radar first */
  long(S, f, r) {
    const Q = SCENES[S.air.scene], T = S.play;
    if (!alive(f)) { past(S, f, r); return; }
    if (locked(S)) T.on = true;
    nears(S, f, r, inFlight(S) ? HOLD : T.on ? 2.4 : radarUp(S) ? 11 : Q.km, inFlight(S) ? CHASE : T.on ? 390 : 60);
    level(S, f, Q.y * clamp((Q.to - S.air.alt) / (Q.to - Q.from), 0, 1) + ABOVE);
  },
  /* He shoots first. The missile and his radar are two things: it takes the beam and chaff to beat the missile, and the lamp only tells of the radar,
     which may lose you on the beam whatever the missile does */
  defend(S, f, r, sim) {
    const T = S.play, up = has(S, 'rwrPwr');
    if (up && !f.radar) f.radar = 'search';
    if (up && S.sw.asoCover === 'open') T.on = true;
    if (T.on) T.t += r;
    if (T.on && f.radar === 'search' && T.t > 9 && !T.beaten && !T.at) { f.radar = 'track'; T.t = 9; }
    if (f.radar === 'track' && T.t > 16 && !T.beaten && !T.at) { T.at = true; T.beam = 0; S.aso.out = 0; T.from = launchAt(S, f, { kind: 'r27', tof: Math.max(18, 2.8 * f.rng) }).from.slice(); }
    const s = T.at ? S.fight.shots.filter(o => o.at_me).at(-1) : null;
    if (s && !s.beat) s.from = T.from.map((v, i) => v + s.me[i]);              // he is kept on one bearing, and so what comes from him has to be
    if (s && f.radar === 'track' && beamOff(S) < 14 && (T.beam += r) > 6) f.radar = 'search';
    const says = s ? dodge(S, s, { decoys: S.aso.out, need: 3, beam: 25 }) : null;
    if (says === 'beaten') { T.beaten = true; sim.emit('It goes for the chaff.', 'good'); }
    if (says === 'hit') { sim.emit(beamOff(S) > 25 ? 'That one would have had you: he was never on your wing. He shoots again.' : 'That one would have had you: not enough chaff. He shoots again.', 'bad'); T.at = false; f.radar = 'track'; T.t = 12; }
    if (T.beaten && !T.past && s && s.t > Math.min(s.tof, s.beat.t + 5)) { T.past = true; f.radar = 'search'; sim.emit('It went past behind you.', 'good'); }
    f.hdg = f.brg + 180 + (T.beaten ? 35 : 0); closes(S, f, r, { hold: (T.on ? 14 : 26) / KM, kt: beamOff(S) < 40 ? 420 : 700 });
  },
};
/* just behind your right wing, and the lamp says so; and back in front */
export const onWing = S => warned(S).lamp === 3 && beamOff(S) < 14;
export const noseOn = S => Math.abs(az(S)) < 23;

/* ---------------- a moment of it ---------------- */
function missiles(sim, r) {
  const S = sim.S, F = S.fight, f = him(S);
  S.smoke = Math.max(0, S.smoke - r);
  for (const s of F.shots) {
    if (s.at_me || s.told) continue;
    /* the R-3R rides on your radar all the way. Lose him and it flies straight on */
    const say = (what, how) => s.mate || sim.emit(what, how);
    if (s.kind === 'r3r' && s.hit && s.t < s.tof && !locked(S)) { s.hit = false; s.dumb = true; say('The lock is gone, and the R-3R with it: it flies straight on.', 'bad'); }
    if (s.t < s.tof) continue;
    s.told = true;
    if (s.hit) say('Hit. He goes down burning.', 'good');
    else if (!s.dumb) say(`Too far: it ran out of speed on the way. Get in to ${s.kind === 'r3s' ? 2 : 3} km.`, 'bad');
    if (s.last && alive(f)) { for (const n of [1, 2, 3, 4]) if (S.load[n][0] === s.kind) S.load[n][1] = 1; sim.emit('That was the last one. The trainer hangs new ones on.', 'warn'); }
  }
  S.play.burst = Math.max(0, S.play.burst - r);
  gunTick(S, alive(f) ? f : null, r, (S.sw.trigger === 'in' || S.play.burst > 0) && gunReady(S) && !onWheels(S), GUN);
}
export function fight(sim, dt, real) {
  const S = sim.S, f = him(S), k = S.air.scene, r = real;
  if (f && S.lock && !centred(S) && Math.abs(az(S)) > 28) { S.lock = S.cue = false; sim.emit('He has left the picture, and the lock is gone.', 'warn'); }
  if (!radarUp(S)) S.lock = S.cue = false;
  S.iff = Math.max(0, S.iff - dt);
  if (ground(S)) { S.smoke = Math.max(0, S.smoke - r); groundFrame(sim, dt, r); return; }
  /* thrown off in the middle of a lesson that shoots them */
  const Q = SCENES[k];
  S.bare = Q && Q.load && [1, 2, 3, 4].some(n => !S.load[n][0]) ? S.bare + r : 0;
  if (S.bare > 4) { hang(S, Q.load, S.tank); S.bare = 0; sim.emit('This lesson needs them. The trainer hangs new ones on.', 'warn'); }
  if (r > 0 && f) { (PLAY[k] || PLAY.long)(S, f, r, sim); missiles(sim, r); fightTick(S, dt, r); }
  S.tdc = toward(S.tdc, S.cue && alive(f) ? range(S) : 3, 6 * dt);
}
