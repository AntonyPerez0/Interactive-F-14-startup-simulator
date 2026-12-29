/* ============================================================
   MIRAGE 2000C · THE FIGHT
   Who is out there, what the radar and the Magic see of him, the gun, the missiles and the decoys. The HUD, the radar screen, the
   warning scope and the window only read what is kept here, and all of them read the same man, S.fight.foes[0] (kit/fight.js).
   What each switch does is from Chuck's Mirage 2000C guide: the close combat modes of the radar 166 to 170, the Super 530D 214 to 219,
   the Magic 220 to 233, the gun with radar 235 to 238 and without 240 to 243, the decoys 290 to 293. Where the marks stand was measured
   on its pictures, in degrees of the gun cross. The warning scope is from 295 to 300, the jammer from 301 to 303.

   S.r       the radar: lock (it follows him), marker (it stands on him), cc (the close combat mode: bore, vert, svi, bah, ba2, or ''),
             ghost (after a lock: where he would be if he had flown on as he was, pages 174 and 175; t its seconds)
   S.mg      the Magic's seeker: lock, narrow (it looks in the small square), slave (it looks where the radar looks)
   S.rails   the missiles that are left: g the left one, d the right one
   S.canRate how fast the gun fires, len or rap       S.decoys   chaff (em) and flares (ir), what is being let go, and how many since the drill last asked
   S.def     the drill where he shoots at you: t the seconds of what he does now, press since you let chaff go, side with him off your wing, beaten how many missiles
   S.tac     how far the drill has got (near: you have begun to close in; show: seconds the first stop of the trigger still shows). Which of them is flown is S.air.scene
   ============================================================ */
import { fightState, fightTick, turnsWith, closes, closure, glass, putOn, aim, aspect, offBy, launch, launchAt, dodge, bullet, timeTo, down, azOf, off180 } from '../kit/fight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, FT = 6076.12, M = 1852;
/* ft/s over your own speed. With this the line of tracers hangs as far down the glass as on pages 242 and 243: 300, 600 and 1000 m out, at 3 and 3.3 g */
export const VM = 2150;
export const ROUNDS = 250;                                                   // two guns, 125 each (page 203)

export const arms = () => ({
  fight: fightState(), r: { lock: false, marker: false, cc: '', t: 0, ghost: null }, mg: { lock: false, narrow: false, slave: false, t: 0 }, rails: { mag: 'gd', s530: 'gd' }, side: '', pull: 0, dip: 0,
  iff: { now: false, done: false, t: 0 }, canRate: 'rap', decoys: { em: 120, ir: 16, out: 0, let: 0, p: null, n: 0, t: 0 }, jam: false, def: { on: false, t: 0, press: 0, side: 0, beaten: 0, dry: 0, au: false }, tac: { on: false, t: 0, near: false, line: 0, gain: false, burst: 0, show: 0, dry: 0, air: [] },
});

/* ---------------- what is up ---------------- */
export const bus = S => S.power && S.eng.E.gen;
/* why nothing answers when there is no power, '' when there is */
export const dark = S => bus(S) ? '' : S.sw.alt1 !== 'on' && S.sw.alt2 !== 'on' ? 'No power: both alternators are off.' : 'No power: the alternators need the engine.';
export const airborne = S => S.air.alt - S.air.ground > 1;
export const blink = S => Math.floor(S.rt * 3) % 2 === 0;                    // by your clock, however fast the jet's runs
export const mode = S => !bus(S) ? '' : S.sw.cnm === 'mag' ? 'mag' : S.sw.cnm === 'can' ? 'can' : S.sw.pca530 === 'on' ? '530' : S.sw.pcaApp === 'on' ? 'app' : 'nav';
export const inAir = m => m === 'mag' || m === '530' || m === 'can';
export const man = S => S.fight.foes[0] || null;
export const alive = f => !!f && f.gone === null;
export const range = S => man(S) ? man(S).rng : 0;                           // nm
export const meters = S => range(S) * M;
export const gone = S => !!man(S) && !alive(man(S));
export const left = (S, k) => S.rails[k].length;
const shot = (S, kind) => S.fight.shots.filter(s => !s.at_me && s.hit && s.t < s.tof && (!kind || s.kind === kind)).at(-1) || null;
export const flying = S => !!shot(S);
export const impact = S => { const s = shot(S); return s ? Math.max(0, Math.ceil(s.tof - s.t)) : 0; };
/* where he is on the glass. Hit, he goes on for a while, slower and slower, and falls: as outside.js has it */
const seen = S => {
  const f = man(S), t = f.gone; if (!t) return glass(S, f);
  const on = 520 * (1 - Math.exp(-t / 2.6)) - 50 * t, b = f.brg * RAD, h = f.hdg * RAD, n = f.rng * FT * Math.cos(b) + on * Math.cos(h), e = f.rng * FT * Math.sin(b) + on * Math.sin(h);
  return glass(S, { brg: Math.atan2(e, n) / RAD, rng: Math.hypot(n, e) / FT, alt: f.alt - 11 * t * t / (1 + t * .09) });
};

/* ---------------- the radar ----------------
   At SIL it looks and does not send, but a close combat mode makes it send all the same (page 136) */
export const radarOn = S => bus(S) && S.sw.radarPower !== 'off';
export const emitting = S => radarOn(S) && S.tm.radar.ok && (S.sw.radarPower === 'em' || S.sw.radarPower === 'sil' && !!S.r.cc);
export const contact = S => emitting(S) && alive(man(S)) && S.tm.sweep.ok && Math.abs(azOf(S, man(S))) < 58;
export const locked = S => S.r.lock && emitting(S) && !!man(S);
export const closing = S => man(S) ? closure(S, man(S)) : 0;
export const scale = S => { const r = range(S), L = S.r.lock; return !man(S) || !L && !S.r.cc && r <= 36 ? 40 : !L && S.r.cc ? 10 : r > 36 ? 80 : r > 17.5 ? 40 : r > 9 ? 20 : 10; };
/* what each close combat mode looks at, in degrees of the gun cross, and all of them no further than 10 nm */
const LOOKS = { bore: g => Math.hypot(g.x, g.y) < 1.5, vert: g => Math.abs(g.x) < 2.5 && g.y > -10 && g.y < 50, svi: g => Math.hypot(g.x, g.y) < 10, bah: g => Math.abs(g.x) < 15 && Math.abs(g.y) < 2.5, ba2: g => Math.abs(g.x) < 15 && Math.abs(g.y) < 2.5 };
const letGo = S => { const f = man(S); if (S.r.lock && f && radarOn(S)) S.r.ghost = { brg: f.brg, rng: f.rng, alt: f.alt, hdg: f.hdg, v: f.v, t: 0 }; S.r.lock = S.r.marker = false; S.r.cc = ''; S.r.t = 0; S.iff.now = false; };
const asleep = S => !radarOn(S) ? 'The radar is off: its knob, in the left console, is at A.' : S.sw.radarPower === 'pch' ? 'The radar only warms up at PCH. Its knob, in the left console, belongs at EM.' : !S.tm.radar.ok ? 'The radar is still warming up.' : '';
/* the CMD switch on the stick. To the front it goes from one close combat mode to the other, and to the back between the two that look sideways (pages 167 to 170). On the way
   home, with nobody there to look for, to the back gives the HUD back to navigation (page 90) */
export function cmd(sim, to) {
  const S = sim.S, m = mode(S), no = t => sim.emit(t, 'warn'), R = S.r;
  if (to === 'aft' && !man(S)) { if (S.sw.pca530 === 'on' && m !== 'mag' && m !== 'can') sim.set('pca530', 'off'); return; }
  if (dark(S)) return no(dark(S));
  if (to === 'in') {
    if (!R.lock) { if (R.cc) R.cc = ''; else no('Nothing is locked.'); return; }
    letGo(S); Object.assign(S.mg, { lock: false, slave: false, t: -1.5 });      // or the missile, still on him, would pull the radar back at once
    const s = shot(S, 's530d'); if (s) lost(sim, s, 'You let go of him: the missile has nothing left to follow. Lock him again for the other one.');
    return;
  }
  if (!inAir(m)) return no('No weapon is up, so the radar has no close combat mode. The weapon switch on the throttle comes first.');
  const why = asleep(S); if (why) return no(why);
  if (R.lock) return no('He is locked already. Push the CMD switch in to let go of him.');
  R.t = 0; R.cc = to === 'fwd' ? R.cc === 'bore' ? m === '530' ? 'svi' : 'vert' : 'bore' : R.cc === 'bah' ? 'ba2' : 'bah';
}
const SILENT = 'The radar sends nothing: its knob, in the left console, is at SIL and belongs at EM.';
export const mute = S => emitting(S) ? '' : asleep(S) || SILENT;             // why the radar shows nobody, '' if it looks
export function slew(sim) {
  const S = sim.S, no = t => sim.emit(t, 'warn');
  if (dark(S)) return no(dark(S));
  if (S.sw.vtbPower !== 'on') return no('The radar screen is dark: its own switch is off.');
  if (S.r.lock) return no('He is locked already.');
  if (mute(S)) return no(mute(S));
  if (alive(man(S))) S.r.marker = true; else no('Nobody there to put it on.');
}
export function press(sim) {
  const S = sim.S, no = t => sim.emit(t, 'warn');
  if (dark(S)) return no(dark(S));
  if (S.r.lock) return;
  if (mute(S)) return no(mute(S));
  if (!S.r.marker) return no('The marker is not on him. Move it there first.');
  if (!contact(S)) return no('Nobody there yet. Give the antenna a moment.');
  S.r.lock = true; S.r.cc = '';
}

/* ---------------- the Magic's seeker ----------------
   It cools for 34 s after the start. Then it looks for itself, with the gun too (page 241), and says nothing until it has somebody (page 230) */
const COOLS = 'The Magic is still cooling: its P blinks.';
const HEAT = 2.7;                                                            // nm: how far off it finds him here
export const looksOut = S => (mode(S) === 'mag' || mode(S) === 'can') && S.tm.mag.ok && left(S, 'mag') > 0 && airborne(S) && !shot(S, 'magic');
/* what it looks at: tall and narrow, wide and low, or the small square (pages 221 to 225) */
const patch = S => S.mg.narrow ? g => Math.abs(g.x) < 3.5 && Math.abs(g.y) < 3.5 : S.sw.fMag === 'mav' ? g => Math.abs(g.x) < (left(S, 'mag') > 1 ? 34 : 17.5) && g.y > 2 && g.y < 16 : g => Math.abs(g.x) < 9 && g.y > -6.5 && g.y < 30.5;
const atHim = S => S.mg.slave && S.r.lock || onCross(S) || patch(S)(glass(S, man(S)));
export const sees = S => S.mg.lock && looksOut(S) && alive(man(S));
export const onCross = S => { if (!man(S)) return false; const g = glass(S, man(S)); return Math.abs(g.x) < .9; };
export function search(sim) {
  const S = sim.S, m = S.mg; if (dark(S)) return sim.emit(dark(S), 'warn'); 
  if (!looksOut(S)) return sim.emit(mode(S) !== 'mag' && mode(S) !== 'can' ? 'No Magic is looking: the weapon switch on the throttle is not at MAGIC.' : !S.tm.mag.ok ? COOLS : shot(S, 'magic') ? 'One is on its way. The other looks again when it is there.' : 'No Magic is looking.', 'warn');
 
  if (m.lock) { m.lock = false; m.t = -1.5; } else m.narrow = !m.narrow;
}
export const slave = sim => { sim.S.mg.slave = !sim.S.mg.slave; };

/* ---------------- how far they reach ---------------- nm: if he flies straight on, whatever he does, and too near.
   The Super 530D gets 10 nm at sea level and 23 at 40,000 ft (page 203), and about three quarters of that whatever he does (217) */
export const reach = S => 10 + 13 * clamp(S.air.alt / 40000, 0, 1);
export const sure = S => reach(S) * .75;
export const zone = S => mode(S) === '530' ? { far: reach(S), sure: sure(S), near: .3 } : { far: 2.3, sure: 2.2, near: .27 };
const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
export const flight = r => along([[4, 7], [12, 19], [16, 28], [25, 45]], r);  // seconds, from the pictures on pages 215 to 218
const CIRCLE = 5.4;                                                          // degrees: the ring hangs that far under the cross
export const inRing = S => { if (!locked(S)) return false; const g = glass(S, man(S)); return Math.abs(g.x) < 1.6 && Math.abs(g.y + CIRCLE) < 3; };
/* both rings, and TIR, stay on a man who burns until the lock is let go (page 234, lower right) */
export const rings = S => { const m = mode(S); return m !== '530' && m !== 'mag' || !locked(S) ? 0 : range(S) <= zone(S).far ? 2 : 1; };
export const tir = S => rings(S) === 2 && range(S) <= zone(S).sure && S.sw.masterArm === 'arme' && (gone(S) || flying(S) || (mode(S) === 'mag' ? sees(S) : S.tm.s530.ok && inRing(S)));
const NAMES = { mig21: 'MIG-21', mig29: 'MIG-29', mig23: 'MIG-23', su27: 'SU-27', h6: 'H-6' };
export const type = S => S.iff.done && man(S) && range(S) < 35 ? NAMES[man(S).type] : '********';

/* ---------------- the gun ---------------- */
export const armed = S => S.sw.masterArm === 'arme' && S.sw.gunArm === 'up';
export const gunHot = S => mode(S) === 'can' && armed(S) && S.fight.gun.fired < ROUNDS;
export const inDrum = S => Math.max(0, Math.ceil((ROUNDS - S.fight.gun.fired) / 2));
const outTo = m => timeTo(m * 3.2808, VM);                                    // seconds to so many metres
/* how far he is from where the line of tracers has him, degrees; and whether he is on it, wherever that is along the line */
export const offLine = S => { const f = man(S); if (!alive(f)) return 99; const a = aim(S, f, VM), g = glass(S, f); return Math.hypot(a.x - g.x, a.y - g.y); };
export const onLine = S => gone(S) || S.tac.on && offLine(S) < .9;
/* his wings are as wide as the bar for 600 m, or wider */
export const wide = S => gone(S) || S.tac.on && meters(S) <= 600;
/* the jet says shoot: only with the radar on him, the sight at PRED, and nothing that keeps the gun quiet */
export const cue = S => mode(S) === 'can' && locked(S) && alive(man(S)) && S.sw.fSight === 'pred' && gunHot(S) && meters(S) <= 610 && offLine(S) < .75;
export const dom = S => mode(S) === 'can' && locked(S) && alive(man(S)) && left(S, 'mag') > 0 && range(S) < zone(S).far && meters(S) > 1200;
/* the first stop: the arrowheads run down the line, and nothing is fired (pages 61, 238 and 242) */
export function halfway(sim) {
  const S = sim.S; if (dark(S)) return sim.emit(dark(S), 'warn');
  if (mode(S) !== 'can') return sim.emit('The first stop shows how the rounds would go, and only with the gun up.', 'warn');
  S.tac.show = 1.1;
}
export function squeeze(sim) {
  const S = sim.S, no = t => sim.emit(t, 'warn');
  if (S.sw.masterArm !== 'arme') return no('The gun does not fire: the master arm switch is down.');
  if (S.sw.gunArm !== 'up') return no('The gun does not fire: it has an arming switch of its own, the orange one beside the gear lights, and that is down.');
  if (S.fight.gun.fired >= ROUNDS) return;                                    // they are being filled: tick() says so
  S.tac.burst = S.sw.s530Salvo === 'par' ? .5 : 1.5;                          // PAR: half a second a squeeze. TOT: for as long as it is held, and a click is a second and a half, so that rounds are seen to hit him
}
/* Rounds need their time to get there, and a short burst is over before the first of them does. So each frame's rounds are kept until they are as far out as he is */
function gun(sim, r) {
  const S = sim.S, G = S.fight.gun, T = S.tac, f = man(S), rate = S.canRate === 'rap' ? 60 : 40;
  const on = gunHot(S) && (T.burst > 0 || S.sw.trigger === 'in' && S.sw.s530Salvo === 'tot' && T.held); T.burst = Math.max(0, T.burst - r); T.held = on;
  G.rate = rate; G.on = on;
  if (on) { const n = Math.min(ROUNDS - G.fired, rate * r); G.fired += n; T.air.push([0, n]); } else if (T.show > 0 && mode(S) === 'can') T.air.push([0, 0]);
  T.show = Math.max(0, T.show - r);
  for (const a of T.air) a[0] += r;
  if (alive(f)) {
    const there = timeTo(f.rng * FT, VM), span = f.type === 'h6' ? 70 : 36;
    while (T.air.length && T.air[0][0] >= there) { const [, n] = T.air.shift(); if (f.rng * FT < 5000) G.hits += n * .42 * Math.exp(-((offBy(S, f, VM) / (span * .42 + f.rng * FT * .004)) ** 2)); }
    const need = f.type === 'h6' ? 14 : 8; if (G.hits > need / 3) f.smoke = true; if (G.hits >= need) down(f);
  }
  while (T.air.length && T.air[0][0] > 3) T.air.shift();
  if (G.fired >= ROUNDS) { T.dry += r; if (T.dry > 2) { G.fired = 0; T.dry = 0; sim.emit('Both drums are empty. The trainer has filled them again: 125 rounds each. Short squeezes.', 'warn'); } } else T.dry = 0;
}
/* the line of tracers as the HUD has it: where rounds are after 0 to 1000 m, had they been fired all along. And on it two dots that run down it, his
   wingspan at 300 and at 600 m, and the rounds that really are on their way */
export function tracer(S) {
  const at = t => { const b = bullet(S, t, VM); return [Math.round(b.x * 100) / 100, Math.round(b.y * 100) / 100]; }, end = outTo(1000);
  const T = { line: [100, 200, 300, 450, 600, 800, 1000].map(m => at(outTo(m))), dots: [0, .5].map(k => at((S.rt / end + k) % 1 * end)) };
  if (S.sw.fSight === 'cclt' && !locked(S)) T.bars = [300, 600].map(m => [...at(outTo(m)), Math.round(+S.sw.fEnv / m / RAD * 50) / 100]);      // and half as wide
  const A = S.tac.air.filter(a => a[0] < end); if (A.length) { T.salvo = []; for (let t = A.at(-1)[0]; t <= A[0][0] + .001; t += .045) T.salvo.push(at(t)); }
  return T;
}

/* ---------------- where the HUD has its marks ---------------- */
const onGlass = g => Math.abs(g.x) < 8.4 && g.y < 6 && g.y > -11;
export function marks(S) {
  const m = mode(S), f = man(S), K = { box: null, pipper: null, sees: null, locked: false, tracking: false, vm: VM };
  if (!f || !inAir(m) || S.sw.hudPower === 'off') return K;
  const g = seen(S);
  if (locked(S) && onGlass(g)) K.box = g;
  if (sees(S) || m === 'mag' && (shot(S, 'magic') || f.gone !== null && f.gone < 9)) { K.sees = g; K.locked = true; }      // the circle or the triangle stays on him after the shot (pages 228 and 234)
  if (m === 'can' && locked(S) && alive(f) && meters(S) <= 1250) {                  // the ring comes up at about 1200 m (page 237, where it is whole with 12 on the scale)
    const near = meters(S) < 1000; K.pipper = near ? aim(S, f, VM) : bullet(S, outTo(1000), VM); K.tracking = near; }
  return K;
}
export const facing = S => Math.round(aspect(S, man(S)) / 5) * 5;             // 0 behind him, 180 nose to nose

/* ---------------- letting a missile go ---------------- */
export function trigger(sim) {
  const S = sim.S, m = mode(S), f = man(S), no = t => sim.emit(t, 'warn');
  if (!airborne(S)) return no('Not on the ground.');
  if (dark(S)) return no(dark(S));
  if (!inAir(m)) return no('No weapon is selected.');
  if (m === 'can') return squeeze(sim);
  if (S.sw.masterArm !== 'arme') return no('Nothing leaves the rail: the master arm switch is down.');
  if (!f) return no('Nobody there to shoot at.');
  if (gone(S)) return no('He is down already.');
  if (S.pull > 0) return;
  if (flying(S)) return no('One is on its way. Wait.');
  if (m === 'mag' && !sees(S)) return no(!S.tm.mag.ok ? COOLS : !atHim(S) ? 'The missile does not see him yet. Bring him under the cross.' : range(S) > HEAT ? 'The missile does not see him yet: he is still too far away.' : 'The missile looks at him, but has no tone yet. A moment more.');
  if (m === '530') {
    if (!S.tm.s530.ok) return no('The Super 530D is still warming up: its P blinks.');
    if (mute(S)) return no(mute(S));
    if (!locked(S)) return no('No lock: this missile follows your radar.');
    if (range(S) > reach(S)) return no(S.sw.s530Fire === 'aut' ? 'He is out of reach, so the jet holds it back. Wait for the second ring.' : 'With AUT dark it would go now, and fall short. We keep it for you: wait for the second ring.');
    if (S.sw.s530Fire === 'aut' && !tir(S)) return no(inRing(S) ? 'With AUT lit the jet waits for TIR. So do you.' : 'The jet waits: bring the box into the ring.');
    if (S.sw.sttTws !== 'pic') S.sw.sttTws = 'pic';                           // pulling the trigger makes a firm lock of a loose one (page 218)
  }
  S.pull = m === 'mag' ? .7 : 2;
}
/* feet right, up and forward of the eye: the Magic under the wing's outer part, the Super 530D nearer the body */
const HUNG = { mag: [13, -4, -8], s530: [8, -6, -4] };
function off(sim) {
  const S = sim.S, m = mode(S), k = m === 'mag' ? 'mag' : 's530', f = man(S);
  if (m !== 'mag' && m !== '530' || !alive(f) || !left(S, k)) return;
  if (S.sw.masterArm !== 'arme') return sim.emit('Nothing leaves the rail: the master arm switch went down.', 'warn');
  if (!(k === 'mag' ? sees(S) : locked(S))) return sim.emit(k === 'mag' ? 'Nothing leaves the rail: it has lost him.' : 'Nothing leaves the rail: the lock is gone.', 'warn');
  const want = S.sw.missileSel === 'g' ? 'g' : S.sw.missileSel === 'd' ? 'd' : k === 'mag' ? 'g' : 'd';      // AUTO: the left Magic is first (the HUD on pages 228 and 234), and the right Super 530D (218)
  S.side = S.rails[k].includes(want) ? want : S.rails[k][0]; S.rails[k] = S.rails[k].replace(S.side, '');
  const s = S.side === 'g' ? -1 : 1, [x, y, z] = HUNG[k];
  launch(S, { kind: k === 'mag' ? 'magic' : 's530d', side: s, off: [s * x, y, z], tof: k === 'mag' ? 1.5 + 2.6 * f.rng : flight(f.rng), foe: f });
  S.mg.lock = false; S.mg.t = 0; S.dip = 3; sim.emit('Missile away.', 'good');
}
function lost(sim, s, why) { s.hit = false; sim.emit(why, 'warn'); }
/* ---------------- chaff and flares ----------------
   The programs of page 292: chaff, flares, seconds from one to the next, how often, and the seconds between two rounds of it */
export const PROGRAMS = { 1: [6, 0, .5, 1, 0], 2: [6, 0, .5, 2, 2], 3: [6, 0, .5, 3, 2], 4: [0, 2, .5, 1, 0], 5: [1, 1, .5, 1, 0], 6: [12, 0, .75, 1, 0], 7: [20, 0, .25, 1, 0], 8: [0, 6, .25, 1, 0], 9: [20, 6, .25, 1, 0], 10: [0, 32, .05, 1, 0], panic: [6, 3, .5, 1, 0] };
export function dispense(sim, panic) {
  const S = sim.S, D = S.decoys;
  if (dark(S)) return sim.emit(dark(S), 'warn');
  if (S.sw.decoyMode === 'off') return sim.emit('Nothing comes out: the LL switch, on the right console, is at A.', 'warn');
  const p = panic ? 'panic' : S.sw.decoyProg === 'a' ? '1' : S.sw.decoyProg, [em, ir] = PROGRAMS[p];
  if ((em ? D.em : 0) + (ir ? D.ir : 0) <= 0) return sim.emit(em && ir ? 'The dispensers are empty.' : em ? 'No chaff left.' : 'No flares left.', 'warn');
  if (missileAt(S) && !em) sim.emit('Only flares come out, and a missile that follows his radar does not care about flares. Another program.', 'warn');
  D.p = p; D.n = 0; D.t = 0; D.out = 0;
}
function decoys(S, r) {
  const D = S.decoys; if (!D.p) return;
  const [em, ir, gap, times, rest] = PROGRAMS[D.p], one = Math.max(em, ir); D.t -= r;
  while (D.p && D.t <= 0) { const i = D.n % one; if (i < em && D.em > 0) { D.em--; D.let++; } if (i < ir && D.ir > 0) D.ir--; D.n++; if (D.n >= one * times) D.p = null; else D.t += D.n % one ? gap : gap + rest; }
  D.out = D.p ? 1 : .6;
}

/* ---------------- somebody who shoots at you ----------------
   His radar looks for you, then locks you, then guides a missile: foe.radar is 'search', 'track' or 'guide'. The warning scope, its tones and the jammer read that */
export const missileAt = S => S.fight.shots.some(s => s.at_me && !s.beat && !s.there);
export const hunted = S => { const f = man(S); return alive(f) && f.radar || ''; };
export const hears = S => bus(S) && S.sw.rwrSw !== 'off' ? hunted(S) : '';
/* the jammer works on whoever has you locked, with its knob at the square or at PCM (page 302); the button on the throttle makes it send all round */
export const jamming = S => bus(S) && S.sw.jammerSw !== 'off' && (S.jam || S.sw.ewMode !== 'vei' && ['track', 'guide'].includes(hunted(S)));
/* once for somebody new, once when he locks you, again and again while he guides a missile (page 300) */
export const warning = S => { const w = hears(S), n = S.def.beaten; return w === 'guide' ? 'vcmShot' : w === 'track' ? 'vcmLock' : w && !n ? 'vcmNew' : null; };
const offWing = S => Math.abs(90 - Math.abs(azOf(S, man(S))));
export const abeam = S => offWing(S) < 14;
export const noseOn = S => Math.abs(azOf(S, man(S))) < 8;
/* chaff enough for the missile that is on its way, or still coming out */
export const chaffOut = S => S.decoys.let >= CHAFF || !!S.decoys.p && PROGRAMS[S.decoys.p][0] > 0;
const CHAFF = 6;                                                             // as many as the shortest program for radar missiles has, and PANIC
function shootsAtYou(sim, S, f, r) {
  const T = S.def, set = !lacks(S, 'da br mod ll prog') && bus(S), D = S.decoys;
  if (!alive(f)) { fly(S, r); if (f.gone > 5) { scene(sim); T.t = 0; S.fight.shots = S.fight.shots.filter(s => s.at_me); S.fight.gun.hits = 0;     // what hit the first one is not for him
      sim.emit('Another one comes. This drill is about his missiles, not yours.', 'warn'); } return; }
  if (set) T.on = true;
  if (!T.on) { fly(S, r); f.rng = Math.max(18, f.rng); return; }
  const inAir = missileAt(S), s = S.fight.shots.filter(o => o.at_me).at(-1), next = (radar, t = 0) => { f.radar = radar; T.t = t; };
  if (set || inAir) T.t += r;                                                 // he waits for you, but his missile does not
  if (!f.radar && T.t > .5) next('search');
  else if (f.radar === 'search' && T.t > (T.beaten ? 5 : 22) && T.beaten < 2 && noseOn(S)) next('track');
  else if (f.radar === 'track' && T.t > (T.beaten ? 5 : 8) && noseOn(S)) { next('guide'); T.press = T.side = D.let = 0; T.au = false; launchAt(S, f, { kind: 'r27', tof: 42 }); }
  if (f.radar === 'guide' && inAir) {
    if (S.sw.decoyMode === 'au' && !D.p && !D.let && !T.au) { T.au = true; dispense(sim, false); }      // AU lets go by itself, once for a missile
    if (chaffOut(S)) T.press += r;
    T.side = offWing(S) < 25 ? T.side + r : 0;
    const says = dodge(S, s, { decoys: T.side > 4 ? D.let : 0, need: CHAFF, beam: 40 });
    if (says === 'beaten') { next('search'); T.beaten++; sim.emit('It has lost you, and goes for the chaff.', 'good'); }
    if (says === 'hit') { next('track', -4); sim.emit(D.let >= CHAFF ? 'That one would have had you: the chaff came too late for the turn. He tries again.' : `That one would have had you: there was ${D.let ? 'too little' : 'no'} chaff. He tries again.`, 'bad'); }
  }
  /* You are flown: away from him until he is off your right wing, 3 s after you let go of the chaff, so that there is time to see the lamp. And back when it is over */
  const turn = f.radar === 'guide' && T.press > 3, to = turn ? 90 : f.radar === 'search' && T.beaten && T.t < 3.5 || T.beaten > 1 ? null : 0;
  fly(S, r, to === null ? 0 : clamp(off180(f.brg - S.air.hdg - to) * 4, -74, 74), turn ? { ias: 420 } : {});
  f.hdg = f.brg + 180; closes(S, f, r, { hold: f.radar === 'guide' ? 11 : 13, kt: turn ? 380 : 800 });
}

/* one switch in two pictures (TWINS in systems.js): the checklist tries out what it would be like with only the one it knows of put back, so both are asked */
const armedAt = S => S.sw.masterArm === 'arme' && S.sw.fArm === 'arme', has530 = S => S.sw.pca530 === 'on' && S.sw.f530 === 'on';
/* ---------------- what is still wrong ----------------
   The first switch that a step needs to be somewhere else, '' when nothing is. `need` in systems.js asks for power first */
const LACKS = {
  can: S => S.sw.cnm === 'can' ? '' : 'cnm', arm: S => armedAt(S) ? '' : 'fArm', gun: S => S.sw.gunArm === 'up' ? '' : 'gunArm',
  cclt: S => S.sw.fSight === 'cclt' ? '' : 'fSight', pred: S => S.sw.fSight === 'pred' ? '' : 'fSight', em: S => S.sw.radarPower === 'em' ? '' : 'radarPower',
  da: S => S.sw.rwrSw === 'on' ? '' : 'rwrSw', br: S => S.sw.jammerSw === 'on' ? '' : 'jammerSw', mod: S => S.sw.ewMode === 'normal' ? '' : 'ewMode',
  ll: S => S.sw.decoyMode === 'sa' ? '' : 'decoyMode', prog: S => S.sw.decoyProg === '3' ? '' : 'decoyProg',
  cc: S => S.r.lock || S.r.cc || gone(S) || !S.tm.radar.ok || !bus(S) ? '' : 'cmdFwd',
  mag: S => S.sw.cnm !== 'mag' ? 'cnm' : S.sw.fMag === 'mav' && !sees(S) ? 'fMag' : '',      // as MAV it would look over the cross, to both sides
  sl: S => S.mg.slave || sees(S) ? '' : 'magSlave',
  neu: S => S.sw.cnm === 'neutral' ? '' : 'cnm', s530: S => has530(S) ? '' : 'f530', vtb: S => S.sw.vtbPower === 'on' ? '' : 'vtbPower', sect: S => S.sw.iffPower === 'off' ? 'iffPower' : '',
  mk: S => S.r.marker || S.r.lock || !contact(S) ? '' : 'tdcSlew', lk: S => S.r.lock || !contact(S) ? '' : S.r.marker ? 'tdc' : 'tdcSlew',
};
export function lacks(S, list) { for (const k of list.split(' ')) { const id = LACKS[k](S); if (id) return id; } return ''; }
/* What the gun waits for, by what is really missing. `Closing` only while the range does go down: PLAY.gun keeps him off until there was time to read, and without radar until you have been on the line for a while */
export function nearing(S) {
  const T = S.tac, m = meters(S), radar = S.air.scene === 'gunr', closes = `Closing: ${Math.round(m / 10) * 10} m.`;
  if (S.fight.gun.fired >= ROUNDS) return 'The drums are empty: they are being filled.';
  if (T.gain && m > 610) return closes;
  if (radar && !T.near) return 'He keeps his distance.';
  if (T.on && offLine(S) >= (radar ? .75 : .9)) return S.fight.stick.idle < 2.5 ? 'Bring him onto the line.' : 'Turning in behind him.';      // 2.5 s without a hand on the stick, and the trainer flies (kit/fight.js)
  return T.gain ? closes : !radar && T.line < 7 ? 'On the line. Keep him there.' : 'He keeps his distance.';
}
/* seconds until the radar is warm, in words, after somebody has had it off */
export const warming = S => radarOn(S) && !S.tm.radar.ok ? `The radar warms up again: ${Math.ceil(S.tm.radar.need - S.tm.radar.t)} s to go.` : '';

/* and what else there is only time for, in words: the antenna has not come round to him yet; the missile is not cold or not warm yet; the trigger is held and it has not left */
export const looking = S => gone(S) || S.r.lock || contact(S) ? '' : warming(S) || 'One sweep of the antenna.';
export const prepares = (S, k) => S.tm[k].ok || !bus(S) ? '' : `The P blinks: ${Math.ceil(S.tm[k].need - S.tm[k].t)} s to go.`;
export const pulled = S => S.pull > 0 ? 'Hold it.' : '';

/* ---------------- who is out there ---------------- x, y: where he is seen, degrees of the gun cross */
const him = (o = {}) => ({ type: 'mig29', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, gone: null, ...o });
const SCENES = {
  gun: { foe: { type: 'h6', rng: .95, v: 380 }, at: [5.5, 1.5] },
  gunr: { foe: { rng: .95 }, at: [4.6, 1.6] },
  mag: { foe: { type: 'mig21', rng: 3.5, v: 420 }, brg: 12.3, up: 340 },
  magr: { foe: { type: 'mig23', rng: 5, v: 420 }, at: [6, 1] },
  def: { foe: { rng: 26, v: 480 }, brg: 3, up: 0, hdg: 270 },
  s530: { foe: { type: 'mig21', rng: 46, v: 585 }, brg: -6, alt: 23600, hdg: 291 },
};
export function scene(sim) {
  const S = sim.S, Q = SCENES[S.air.scene]; if (!Q) return;
  const f = him(Q.foe); S.air.home = { ias: S.air.ias, alt: S.air.alt };
  if (Q.at) { S.air.aoa = S.air.pitch = 2.4; f.alt = S.air.alt; putOn(S, f, ...Q.at); f.hdg = S.air.hdg; S.canRate = 'len'; }
  else { f.brg = S.air.hdg + Q.brg; f.alt = Q.alt || S.air.alt + Q.up; f.hdg = Q.hdg ?? f.brg; }
  S.fight.foes = [f]; S.fight.trigger = 'trigger';
}

/* ---------------- a moment of it ---------------- */
function radar(S, r) {
  const R = S.r, f = man(S), m = mode(S);
  if (R.cc && (asleep(S) || !inAir(m) || R.cc === (m === '530' ? 'vert' : 'svi'))) R.cc = '';
  if ((R.lock || R.marker) && (!emitting(S) || !f || Math.abs(azOf(S, f)) > 60)) letGo(S);
  const here = !R.lock && R.cc && emitting(S) && alive(f) && f.rng < 10 && LOOKS[R.cc](glass(S, f));
  R.t = here ? R.t + r : 0;
  if (R.t > .9) { R.lock = R.marker = true; R.t = 0; }
  /* the ghost flies on, and goes with a new lock or with the radar */
  if (R.ghost && (R.lock || !radarOn(S))) R.ghost = null;
  if (R.ghost) { R.ghost.t += r; const g = R.ghost, a = S.air, by = h => [Math.cos(h * RAD), Math.sin(h * RAD)], b = by(g.brg), v = by(g.hdg), me = by(a.hdg), [n, e] = [0, 1].map(i => g.rng * b[i] + (g.v * v[i] - a.tas * me[i]) / 3600 * r); g.rng = Math.hypot(n, e); g.brg = Math.atan2(e, n) / RAD; }
}
function seeker(S, r) {
  const m = S.mg, f = man(S), R = S.r;
  if (!looksOut(S) || !alive(f) || f.rng > HEAT) { m.lock = false; m.t = 0; return; }
  const g = glass(S, f);
  if (m.lock) { if (Math.hypot(g.x, g.y) > 45) m.lock = false; else if (m.slave && !R.lock && emitting(S)) R.lock = R.marker = true; return; }
  m.t = m.t < 0 || m.slave && R.lock || patch(S)(g) ? m.t + r : 0;
  if (m.t > 1) { m.lock = true; m.t = 0; }
}
/* You are flown: `bank` is held, and with it the heading comes round at the rate it does */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air; a.to = { ias: a.home.ias, alt: a.home.alt, aoa: 2.4 + 1.8 * (1 / Math.max(.3, Math.cos(a.bank * RAD)) - 1), ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
}
/* You climb while the Super 530D is on its way, and so does he: he keeps his place in the ring (page 218) */
function stays(S, f, r) { const off = glass(S, f).y + CIRCLE; if (Math.abs(off) > .5) f.alt -= Math.sign(off) * Math.min(90 * r, (Math.abs(off) - .5) * RAD * f.rng * FT); }
const PLAY = {
  /* Behind him with the gun. Until all is set he flies away on a straight line, off to the side; then he turns, and you with him. First he stays where the rounds
     would need too long, on the line: there is time to look at it. Then you close in */
  gun(S, f, r) {
    const T = S.tac, radar = S.air.scene === 'gunr', hot = gunHot(S) || mode(S) === 'can' && armed(S), set = hot && (radar ? locked(S) : S.sw.fSight === 'cclt');
    if (!alive(f)) { S.fight.chase = false; fly(S, r); f.rng = Math.max(.12, f.rng - S.air.tas / 3600 * r * .35); return; }
    const on = T.on = set; S.fight.chase = on; T.t = on ? T.t + r : 0; if (T.t > 17) T.near = true; T.line = on && offLine(S) < .9 ? T.line + r : on ? T.line : 0;
    fly(S, r, on ? radar ? -58 : -44 : 0, on ? { ias: radar ? 390 : 360 } : {}); f.burner = on && radar;
    if (on) {
      const hold = radar ? T.near ? .2 : .72 : T.line < 7 ? .46 : .26, kt = clamp((f.rng - hold) * 1500, 0, radar ? 230 : 180) + 4;      // nm: 0.72 is 1330 m, .46 850 m, .26 480 m, .2 370 m
      T.gain = f.rng > hold + .003; f.v = S.air.tas - kt; closes(S, f, r, { hold, kt }); const a = bullet(S, outTo(Math.min(meters(S), radar ? 650 : 900)), VM); turnsWith(S, f, r, { x: a.x, y: a.y, rate: radar ? 2.2 : 1.6, wobble: radar ? .2 : .12 });
    } else {
      T.gain = false; f.v = S.air.tas - 20; closes(S, f, r, { hold: .9, kt: 60 }); const c = radar && S.r.cc && emitting(S); turnsWith(S, f, r, { x: c ? 0 : SCENES[S.air.scene].at[0], y: c ? .1 : SCENES[S.air.scene].at[1], rate: 1.3, wobble: .12 });
    }
  },
  /* no nearer than this until you are ready for him. The steps of the drill turn the jet */
  mag(S, f, r, dt) { if (alive(f)) { const far = sees(S) || flying(S) ? 1.6 : onCross(S) ? 2.4 : 3.1; closes(S, f, dt, { hold: Math.min(f.rng, far), kt: 200 * clamp((f.rng - far) / .5, 0, 1) }); } else f.rng = Math.max(1.1, f.rng - .05 * r); },
  /* The same with the radar on him. He stays off to the side until it looks along the cross, too far for the missile until its seeker is told to look where the radar looks */
  magr(S, f, r) {
    if (!alive(f)) { fly(S, r); f.rng = Math.max(1.1, f.rng - .05 * r); return; }
    const hold = sees(S) || flying(S) ? 1.6 : S.r.lock ? S.mg.slave ? 2.3 : 3 : 4.4, kt = 190 * clamp((f.rng - hold) / .3, 0, 1), on = S.r.lock || sees(S) || S.r.cc && emitting(S), [x, y] = on ? [0, .1] : SCENES.magr.at;
    fly(S, r); f.v = S.air.tas - kt; closes(S, f, r, { hold: Math.min(f.rng, hold), kt }); turnsWith(S, f, r, { x, y, rate: 1.3, wobble: .12 });
  },
  s530(S, f, r, dt) { if (alive(f)) { const far = flying(S) ? 5 : !S.r.lock ? 41 : S.sw.iffPower === 'off' && !S.iff.done && !inRing(S) ? 36 : inRing(S) ? 9.5 : S.iff.done ? 18 : 25; if (flying(S)) stays(S, f, r); closes(S, f, dt, { hold: Math.min(f.rng, far), kt: 1145 * clamp((f.rng - far) / 1.5, 0, 1) }); } else f.rng = Math.max(3.5, f.rng - .1 * r); },
};
PLAY.gunr = PLAY.gun;
PLAY.def = (S, f, r, dt, sim) => shootsAtYou(sim, S, f, r);

export function tick(sim, dt, real) {
  const S = sim.S, f = man(S), was = alive(f);
  S.dip = Math.max(0, S.dip - dt);
  if (!(real > 0)) return;
  if (S.iff.now) { S.iff.t += real; if (!contact(S)) S.iff.now = false; else if (S.iff.t > 2 && f.rng < 35) { S.iff.now = false; S.iff.done = true; } }      // it asks until it knows
  if (f && PLAY[S.air.scene]) PLAY[S.air.scene](S, f, real, dt, sim);
  radar(S, real); seeker(S, real); gun(sim, real); decoys(S, real);
  if (S.decoys.out && !S.decoys.p) S.decoys.out = Math.max(0, S.decoys.out - real);
  S.def.dry = airborne(S) && !S.decoys.p && (S.decoys.em < CHAFF || S.decoys.ir <= 0) ? S.def.dry + real : 0;
  if (S.def.dry > 5) { S.def.dry = 0; Object.assign(S.decoys, { em: 120, ir: 16 }); sim.emit('A dispenser has run out. The trainer has filled both again.', 'warn'); }
  if (S.pull > 0 && (S.pull -= real) <= 0) { S.pull = 0; off(sim); }
  const s = shot(S, 's530d'); if (s && !locked(S)) lost(sim, s, 'Your radar no longer has him, and the missile has nothing left to follow.');
  fightTick(S, dt, real);
  if (was && !alive(f)) sim.emit('Hit. He goes down burning.', 'good');
  for (const k of ['mag', 's530']) if (alive(f) && !left(S, k) && !flying(S) && mode(S) === (k === 'mag' ? 'mag' : '530')) { S.rails[k] = 'gd'; sim.emit(`Both ${k === 'mag' ? 'Magics' : 'Super 530D'} are gone, and he is still flying. The trainer hangs two new ones under the wings.`, 'warn'); }
}
export { azOf, off180, glass };
