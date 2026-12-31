/* ============================================================
   MIG-21BIS · AT THE GROUND
   No computer lets anything go in this jet, and nothing on its glass marks the target: every attack is a dive flown by hand, with the pipper on him. The fixed beam of the radar (LOCKED BEAM) looks along the lower small
   cross of the net, 1.5 degrees under the nose, and gives the range to the ground there. That one figure, slant(), moves the needles, pushes the pipper down, lights LNCH and EGRESS and draws the bar on the scope.
   From Chuck's MiG-21bis guide, pages 217 to 253 and 156 to 164. The table of the drills is in plans.js, what stands down there and what falls on it S.strike (kit/ground.js). Without S.strike nothing in here is asked.

   Rockets, gun and pods are held on him until they go. A bomb falls on him from one place only: he slides down the upright line of the net, the pipper climbs up to meet him, and that is the moment.
   The Grom rides on that beam: the lower small cross itself is held on the ship, from the shot until it hits. The pipper has no part in it, LNCH stays dark, and what happens to the beam on the way happens to the missile.

     S.tac   ready     seconds since the last switch was right
             steady    seconds he has been where he belongs on the glass in this dive; read: seconds of what there is to read before the shot, see READS
             pull      seconds of the pull-up since something has gone, with 3 g or more
             tries     dives that came to nothing: the next one goes slower where it counts
             aside     seconds he has been beside where he belongs; seen: seconds since a Grom has hit
             bare      seconds with nothing left to fire; dived: he has been in a dive already
             shots     rounds that have left the gun in the belly, and the two pods; dry: seconds since the last of them
             lost      why nothing can come of this dive any more, see spent(); spent: seconds of that; look: when it was looked at last
             clock     seconds, and said: the last refusal and when it was
   ============================================================ */
import { fightTick, LET_GO } from '../kit/fight.js';
import { again, drop, find, foesFrom, FT, groundTick, heightOver, impact, KINDS, onGlass, RAD, range, refuse, run, speedOf, sizeOf, strafe, strikeState, tell, under, velocity } from '../kit/ground.js';
import { ac, aspBase, beamOn, hang, hangs, has, on, onWheels, radarUp, upkReady } from './combat.js';
import { DOTS, RUNS } from './plans.js';

const KM = .0003048, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), deg = mil => mil / 1000 / RAD, mils = d => d * RAD * 1000;
const HAND = 5;                                                               // of a gap to him the hand of run() closes so much in a second
const LOW_CROSS = 1.36;                                                       // degrees under the middle: where the net on the glass has its lower small cross
export const drill = S => S.strike && RUNS[S.air.scene] || null;
export const ground = S => !!drill(S);
const him = S => find(S, S.strike.at), leg = S => S.strike.run ? S.strike.run.leg : 'start', by = S => drill(S).by;

export function arrive(S) {
  const Q = structuredClone(RUNS[S.air.scene]);
  hang(S, Q.load, Q.tank); S.strike = strikeState(Q.strike); foesFrom(S, ...Q.foes); S.tac = { ready: 0, steady: 0, read: 0, pull: 0, tries: 0, bare: 0, aside: 0, seen: 0, dry: 0, lost: '', spent: 0, look: null, clock: 0, said: null, shots: { belly: 0, pods: 0 } };
  if (Q.by === 'gun') S.fight.trigger = 'trigger'; else { S.fight.trigger = 'wpnRel'; S.fight.once = 'Hold'; S.fight.held = true; }
}

/* ---------------- the one range ---------------- */
/* km to the ground along the lower cross; null where it looks at the sky */
const slant = S => { const g = under(S, 0, -LOW_CROSS, 60 * FT); return g ? g.slant * KM : null; };
/* What the sight is told: nothing with SIGHT off, at AIR or without the fixed beam. Infinity: the beam is there, and finds no ground.
   With S / B at B it has a range without the beam: page 233 shows one, and nobody has switched the radar on. Where it comes from the guide does not say */
const bombing = S => S.sw.sightGun === 'lnc' && S.sw.sightShoot === 'b';
const told = S => has(S, 'sightPwr') && S.sw.masterMode === 'gnd' && (bombing(S) || beamOn(S) && radarUp(S)) ? slant(S) ?? Infinity : null;
/* what the needles stand at, 0.4 to 2.0 km: without a range at the right stop at GND, and at the left one at AIR */
export const needle = S => !has(S, 'sightPwr') || S.sw.masterMode !== 'gnd' ? .4 : clamp(told(S) ?? 2, .4, 2);
export const reads = S => { const r = told(S); return r !== null && r < 2; };
/* What there is to read before the shot, and the seconds it takes: the range on the needles; LNCH; LNCH and the pipper that has come up on to the glass */
const GLASS = 95;                                                             // thousandths under the middle: there it ends
const READS = { rocket: [reads, 5], gun: [groundLnch, 2], bomb: [S => groundLnch(S) && seenDot(S), 3], beam: [S => inRange(S), 0] };
const seenDot = S => -mils(dot(S).y) < GLASS;
export const near = S => !toFire(S) && S.tac.read > READS[by(S)][1];
export const needleSays = S => !has(S, 'sightPwr') ? 'dark' : reads(S) ? needle(S).toFixed(1) + ' km' : S.sw.masterMode === 'gnd' ? 'at 2.0, the right stop: nothing nearer' : 'at 0.4, the left stop: no range';
/* the top of the bar on the scope, on its printed scale: it is as long as the range and 2.7 km more, and its foot is always 6.9 under the 0 (measured on pages 162, 164 and 220) */
export const barTop = S => Math.min(25, (slant(S) ?? 99) - 4.2);
export const barSays = S => { const r = slant(S); return `fixed beam, one upright bar: ${r === null || r > 29 ? 'full length, nothing within 30 km' : r.toFixed(r < 10 ? 1 : 0) + ' km'}`; };

/* ---------------- the pipper ----------------
   Down by the range, and up again the nearer you come. With GYRO it wanders a little to the sides. With MSL a rocket gets no help from it: it sits in the middle; the gun's still goes down with the range */
const sway = S => { const t = S.strike.now; return 2.2 * Math.sin(t * .55) + .8 * Math.sin(t * 1.3 + 1); };
const guns = S => S.sw.sightGun !== 'lnc', podsOn = S => !!S.upk && has(S, 'upkPwr') && S.sw.upkSel === 'upk';
function hung(S, r) {
  const free = S.sw.sightMsl === 'gyro', x = free ? deg(sway(S)) : 0, y = mil => ({ x, y: -deg(mil) });
  if (guns(S)) return y(DOTS.gn(r) + (podsOn(S) ? DOTS.pods : 0));
  if (!free || by(S) === 'beam' && !bombing(S)) return { x: 0, y: 0 };
  if (!bombing(S)) return y(DOTS.lnc(r));
  const p = r !== null && r < 2 && impact(S, by(S) === 'bomb' ? drill(S).kind : 'fab250'); return p && p.on ? { x: p.on.x + x, y: p.on.y } : y(DOTS.bomb);
}
export const dot = S => hung(S, told(S));
export const ring = S => Math.max(10.5, aspBase(S) / (2 * needle(S)) + 2);
/* Where what this drill lets go comes down, whatever the sight shows just now: where the pipper hangs with everything set. The nose is flown by that when nobody has the stick */
const lies = (S, r) => by(S) === 'beam' ? mils(LOW_CROSS) : by(S) === 'gun' ? DOTS.gn(r) + (drill(S).pods ? DOTS.pods : 0) : DOTS.lnc(r);
const law = S => {
  if (by(S) === 'bomb') { const p = impact(S, drill(S).kind); return p && p.on || { x: 0, y: -deg(DOTS.bomb) }; }
  return { x: by(S) === 'rocket' ? deg(sway(S)) : 0, y: -deg(lies(S, slant(S) ?? 2)) };
};
/* The same for whoever flies when nobody has the stick: the pipper hangs so far under the nose that it swings aside with every lean, and one who chases it there rocks for ever. So it is brought to where it hangs with the wings level.
   And a little ahead of itself: he sinks on the glass as he comes nearer, the pipper climbs, and the hand that closes the gap would always be a little late. `hang` in RUNS: where he waits for a pipper that is still too low */
const steady = S => {
  const d = law(S), b = S.air.bank * RAD, r = slant(S) ?? 9, fast = speedOf(S) * KM, top = deg(drill(S).hang ?? 999), waits = -d.y > top; if (waits) d.y = -top;
  d.y += ((r < 2 && !waits ? deg(lies(S, r) - lies(S, r - .01)) / .01 : 0) - d.y / r) * fast / HAND; return { x: d.x * Math.cos(b) - d.y * Math.sin(b), y: d.y * Math.cos(b) + d.x * Math.sin(b) };
};
/* Which way the tubes have to look for the kit's rocket to come down there. It leaves with the speed of the jet, so a degree of the tube is only part of one on the ground: `part` is measured */
function bore(S, kind) {
  const to = law(S), b = { x: to.x, y: to.y }, at = b => impact(S, kind, { bore: b })?.on, a = at(b), c = at({ x: b.x, y: b.y - 1 }); if (!a || !c) return b;
  const part = Math.max(.05, a.y - c.y); b.x += (to.x - a.x) / part; b.y += (to.y - a.y) / part;
  const d = at(b); if (d) { b.x += (to.x - d.x) / part; b.y += (to.y - d.y) / part; } return b;
}
/* thousandths he is to the right of the pipper, or of the small cross, and over it. A ship is long: the nearest place on her side counts, a little inside her ends.
   And how much of that will do: a bomb takes more, for its blast is wide */
const apart = S => { const o = him(S), g = onGlass(S, o), d = law(S); if (!g) return { x: 999, y: 999 }; const x = mils(g.x - d.x), half = by(S) === 'beam' ? .35 * sizeOf(o)[0] / g.r * 1000 : 0; return { x: Math.sign(x) * Math.max(0, Math.abs(x) - half), y: mils(g.y - d.y) }; };
const ON = { rocket: 5, gun: 4, bomb: 9, beam: 5 };
const off = S => { const a = apart(S); return Math.hypot(a.x, a.y); };
/* beside where he belongs on the glass: under the pipper, over it as long as that is still on its way up to him, or, with a bomb, on the upright line. Hands off, and he is brought back there */
const waiting = S => { const q = drill(S).hang; return !!q && lies(S, slant(S) ?? 2) > q; };
function beside(S) {
  if (by(S) === 'bomb') return Math.abs(apart(S).x) >= ON.bomb;
  if (!waiting(S)) return off(S) >= ON[by(S)];
  const g = onGlass(S, him(S)); return !g || Math.hypot(mils(g.x), mils(g.y) + drill(S).hang) >= 12;
}
const over = S => diving(S) && off(S) < ON[by(S)];
/* for the steps: none of them is done as long as a switch is wrong */
export const onHim = S => over(S) && !toFire(S);
export const dotUp = S => diving(S) && seenDot(S) && !toFire(S);
export const lined = S => diving(S) && !beside(S) && S.tac.steady > 3 && !owes(S);
export function groundMarks(S, shown) { const d = dot(S), r = told(S); return { box: null, sees: null, locked: false, pipper: shown ? d : null, tracking: false, dots: { ...d, far: Number.isFinite(r) && r !== null ? r / 1.852 : 9.9 } }; }

/* ---------------- the switches ---------------- each gives the id of the switch to see to, or nothing */
const NEED = {
  /* what is there as long as it has been done once, and what lies under a cover */
  gunLoad: S => S.loaded ? '' : 'gunLoad', upkLoad: S => S.upk && S.upk.loaded ? '' : 'upkLoad', bombArm: S => S.sw.bombCover !== 'open' ? 'bombCover' : on(S, 'bombArm') ? '' : 'bombArm',
  throttle: S => S.sw.throttle === drill(S).needs.throttle ? '' : stopped(S) || 'throttle',
};
/* the lever at STOP, and locked there: it does not move before the stop lever behind it is up */
export const stopped = S => S.sw.throttle === 'off' && S.sw.throttleLock === 'locked' ? 'throttleLock' : '';
/* the same, and TACT DROP down with its bar shut: nobody gets at that switch, though it is the one to put back */
export const barred = S => stopped(S) || (S.sw.bombArm !== 'on' && S.sw.bombCover !== 'open' ? 'bombCover' : '');
const need = (S, id) => NEED[id] ? NEED[id](S) : S.sw[id] === drill(S).needs[id] ? '' : id;
const current = S => !S.power ? 'battSw' : !ac(S) ? !on(S, 'inv1') ? 'inv1' : 'acGen' : '';
export const owes = S => { if (!drill(S)) return ''; const c = current(S); if (c) return c; for (const k in drill(S).needs) { const id = need(S, k); if (id) return id; } return ''; };

/* A radar that was off for a minute is cold, and there is no beam until it is warm again. HASTE: how many times faster than on the clock that goes in here */
const HASTE = 18, warms = S => ac(S) && S.sw.radarMode === 'on' && !S.tm.radar.ok, cold = S => drill(S).needs.radarMode === 'on' && warms(S);
export const warming = S => !drill(S) || !cold(S) || owes(S) ? '' : `The radar is warming up: ${Math.max(1, Math.ceil((S.tm.radar.need - S.tm.radar.t) / HASTE))}\u00a0s to go. In DCS it takes 3 to 5 minutes.`;
/* why there is no beam, the deepest cause first; '' if there is one */
const noBeam = S => !ac(S) ? 'the radar has no AC (the inverters and AC GEN are off)' : S.sw.radarMode !== 'on' ? 'RADAR is not ON' : warms(S) ? 'the radar is not warm yet' : !beamOn(S) ? 'LOCKED BEAM is not ON' : '';

/* what the gun of this drill needs before its lamp is green: current, the first one or two switches of its list, and the button that loads it */
export const unloaded = S => { const c = current(S); if (c) return c; for (const k in drill(S).needs) { const id = need(S, k); if (id && /^(gun|upk)/.test(id)) return id; } return ''; };

/* ---------------- how it stands ---------------- */
const diving = S => ['aim', 'hold'].includes(leg(S));
const firing = S => S.fight.gun.on || S.strike.rounds.length > 0 || !!S.strike.salvo;
const busy = S => S.strike.queue.length > 0 || S.strike.falling.some(f => f.over === null) || by(S) === 'gun' && firing(S);
/* there is room for the picture from outside: the nose is on nobody any more */
export const offHim = S => ground(S) && !diving(S);
export const burnt = (S, secs = 0) => { const o = him(S); return !!o && o.gone !== null && o.gone >= secs; };
export const sentOff = S => burnt(S) || busy(S);
export const inDive = S => diving(S) && !owes(S) || sentOff(S);
/* A Grom gets there from 10 km, and the button lets it go from there on. But the ship is a speck then: the steps wait until 4.5, where there is something to hold the cross on */
const km = S => range(S, him(S)).slant * KM, FAR = 10, GOOD = 4.5;
const closeIn = S => diving(S) && km(S) < GOOD + .2;
export const inRange = S => diving(S) && km(S) < FAR;
/* and whether one of them still has the beam: with that gone there is nothing to hold on to, only its fall to wait for */
const guided = S => S.strike.falling.some(f => f.over === null && !f.dumb);
export const riding = S => S.strike.falling.some(f => f.guide === 'beam' && f.over === null);
export const pulled = S => S.tac.pull > 1.5 && !toFire(S);
/* and with a Grom: she has been seen burning over the nose, and that turns away */
export const turned = S => burnt(S, 1) && !diving(S);
/* what the button would let go, or the trigger: near enough, and everything is set. The lamp goes by the same */
const powered = (S, n) => on(S, n < 3 ? 'pyl12' : 'pyl34');
const loaded = S => [1, 2, 3, 4].filter(n => S.load[n][0] === drill(S).kind && S.load[n][1] > 0);
const chosen = S => { const Q = drill(S), k = S.sw.wpnSel; return Q.drops ? loaded(S).filter(n => (Q.drops[k] || []).includes(n)) : Q.salvo && Q.salvo[k] ? loaded(S) : []; };
const pods = S => chosen(S).filter(n => powered(S, n));
/* which gun the trigger means */
const POWER = { belly: { rounds: 250, rate: 62.5 }, pods: { rounds: 500, rate: 125 } };
export const barrel = S => S.upk && S.sw.upkSel === 'upk' ? hangs(S, 1) && hangs(S, 2) && upkReady(S) ? 'pods' : '' : has(S, 'gunPwr') && S.loaded ? 'belly' : '';
const armed = S => S.power && (by(S) === 'gun' ? !!barrel(S) : by(S) === 'bomb' ? pods(S).length > 0 : on(S, 'irHeat') && on(S, 'mslArm') && pods(S).length > 0);
export function groundLnch(S) { return has(S, 'sightPwr') && armed(S) && reads(S) && told(S) < drill(S).reach; }
export const groundEgress = S => has(S, 'sightPwr') && (S.sw.masterMode !== 'gnd' || reads(S) && told(S) < drill(S).off);

/* ---------------- the press ---------------- */
/* Whoever keeps the trigger in squeezes again as often as it springs out: the same words are said once for that */
const AGAIN = 2.5;
const no = (sim, why) => { const T = sim.S.tac, q = T.said, same = q && q.why === why && T.clock - q.at < AGAIN; T.said = { why, at: T.clock }; if (!same) sim.emit(why, 'warn'); return false; };
/* A bomb needs time for its fuse, and EGRESS says the same: under that height nothing is asked for, and nothing goes */
const tooLow = S => by(S) === 'bomb' && diving(S) && ((impact(S, drill(S).kind)?.t ?? 99) < KINDS[drill(S).kind].arm + .2 || (slant(S) ?? 9) < drill(S).off), LOW = 'Too low now: up and round again.';
/* Straight on from here: is the pipper on the glass, and are the bombs high enough for their fuse, when it meets the depot? That is known long before they do. On the glass: 3 thousandths inside its edge, for the way there is never quite straight */
const later = (S, t) => { const v = velocity(S), m = S.strike.me; return { ...S, air: { ...S.air, alt: S.air.alt + v[2] * t }, strike: { ...S.strike, me: { ...m, n: m.n + v[0] * t, e: m.e + v[1] * t } } }; };
const LOST = 'Too low now.', UNSEEN = 'Too shallow: the pipper stays under the glass.';
function shallow(S) {
  const v = velocity(S)[2]; if (v > -50) return ''; let a = 0, b = heightOver(S) / -v;
  for (let i = 0; i < 9; i++) { const t = (a + b) / 2; if (apart(later(S, t)).y > ON.bomb) a = t; else b = t; } const q = later(S, b);
  return tooLow(later(S, b + .2)) ? 'Too shallow: you are too low before they meet.' : -mils(law(q).y) >= GLASS - 3 ? UNSEEN : '';
}
/* Nothing can come of this dive any more, and why; '' as long as something can. The hand on the stick may still save one that is too shallow or too late, but not the height. Kept in S.tac.lost, looked at four times a second */
function spent(S, was) {
  if (by(S) !== 'bomb' || leg(S) !== 'aim' || busy(S)) return ''; if (tooLow(S)) return LOST; if (S.fight.stick.idle < LET_GO) return ''; if (S.tac.spent > .3 && S.tac.lost !== LOST) return S.tac.lost;
  if (apart(S).y < -ON.bomb) return (slant(S) ?? 9) >= drill(S).reach ? '' : seenDot(S) ? 'Too late: the pipper has gone past it.' : UNSEEN;
  return was && Math.abs(S.air.pitch - was.pitch) < 1.5 * (S.strike.now - was.now) ? shallow(S) : '';            // not while the nose is still on its way back to where it belongs
}
const UNSET = { pipper: 'the pipper is off', sightGun: { lnc: 'GN / LNC is at GN', gn: 'GN / LNC is at LNC' }, sightShoot: { s: 'S / B is at B', b: 'S / B is at S' }, sightAuto: 'AUT / MAN is at MAN', sightMsl: { gyro: 'the pipper is fixed, at MSL', msl: 'the pipper swings, at GYRO' } };
const blind = S => { if (by(S) === 'beam') return need(S, 'netSw') ? 'the fixed net is off, and the small x with it' : ''; const Q = drill(S), k = Object.keys(UNSET).find(k => need(S, k)); return k ? UNSET[k][Q.needs[k]] || UNSET[k] : ''; };
/* the dive has not begun, or is over: said for the button and for the trigger */
const early = S => leg(S) === 'up' ? 'Too late for this dive: the nose is coming up.' : 'Not yet: the dive has not begun, and he is not in front of you.';
const OWN = {
  rocket: S => [[on(S, 'irHeat'), 'IR-SAR HEAT is off: rockets want it too.'], [on(S, 'mslArm'), 'MSL RKT LNCH is off: nothing leaves the pods.'], [drill(S).salvo[S.sw.wpnSel] > 0, 'The weapon knob is not at RKT.'],
    [loaded(S).length > 0, 'The pods are empty.'], [pods(S).length > 0, 'The pylons have no power: PYLON 1-2 PWR and PYLON 3-4 PWR are off.']],
  beam: S => [[on(S, 'irHeat'), 'IR-SAR HEAT is off: the Grom wants it too.'], [on(S, 'mslArm'), 'MSL RKT LNCH is off: nothing leaves the rail.'], [!!drill(S).drops[S.sw.wpnSel], 'The weapon knob is not at S-24 RKT: that is the place for the Grom too.'],
    [S.sw.wpnSel === 's24a', 'S-24 RKT 3-4 is for the outer pylons. The Grom hang on the inner ones: 1-2.'], [loaded(S).length > 0, 'Both Grom are gone.'], [pods(S).length > 0, 'The inner pylons have no power: PYLON 1-2 PWR is off.'], [!noBeam(S), `There is no beam for it to ride on: ${noBeam(S)}.`]],
  bomb: S => [[!!drill(S).drops[S.sw.wpnSel], 'The weapon knob is not at B.'], [chosen(S).length > 0, 'Nothing hangs any more where the knob points.'], [pods(S).length > 0, `Those pylons have no power: ${chosen(S)[0] < 3 ? 'PYLON 1-2 PWR' : 'PYLON 3-4 PWR'} is off.`],
    [on(S, 'bombArm'), 'TACT DROP is not ARMED: they would come down as duds.']],
};
export function groundRelease(sim) {
  const S = sim.S, Q = drill(S);
  if (Q.by === 'gun') return no(sim, 'That button is for what hangs under the wings. The gun has a trigger, at the front of the stick.');
  const b = blind(S), a = apart(S), why = refuse(S, [[S.sw.wpnSafety === 'open', 'The red cover is down over the button.'], [Q.by === 'beam' || !busy(S), `They are on their way to ${Q.by === 'bomb' ? 'it' : 'him'} already.`], [!burnt(S), { bomb: 'It burns already.', beam: 'The ship burns already.' }[Q.by] || 'He burns already.'], [S.power, 'There is no current: BATTERY and the generator are off.'],
    ...OWN[Q.by](S), [on(S, 'sightPwr'), 'SIGHT is off.'], [S.sw.masterMode === 'gnd', 'The AIR / GND switch is at AIR.'],
    [diving(S), early(S)], [!b, `That would be guesswork: ${b}. Set the sight first.`],
    ...(Q.by === 'beam' ? [[onGlass(S, him(S)) && off(S) < WIDE, 'The small cross is nowhere near the ship, and it flies where that points. Bring it on to the ship first.'], [inRange(S), `Still ${km(S).toFixed(1)} km: it reaches ${FAR}. Wait a little.`]] : []),
    [!tooLow(S), `${LOW} They would come down as duds.`], [Q.by === 'beam' || told(S) !== null, `LNCH is dark: the sight has no range, for ${noBeam(S)}.`], [Q.by === 'beam' || groundLnch(S), `LNCH is dark: ${Q.by === 'bomb' ? 'it is still too far away' : 'he is still more than 2 km away'}. Wait for the needle.`],
    [Q.by !== 'bomb' || a.y < ON.bomb, 'Too early: the pipper is still under the depot, and that is where they would fall.']]);
  if (why) return no(sim, why);
  if (Q.by === 'beam') return grom(sim);
  const from = pods(S).map(n => [n, Q.by === 'bomb' ? 1 : Math.min(Q.salvo[S.sw.wpnSel], S.load[n][1])]), n = from.reduce((a, [, k]) => a + k, 0);
  nearestToDot(S);
  drop(S, { kind: Q.kind, n, pair: Q.pair, ...(Q.by === 'bomb' ? {} : { every: Q.every, bore: bore(S, Q.kind) }), ...(Q.own ? { own: Q.own } : {}) }); for (const [k, m] of from) S.load[k] = Q.by === 'bomb' ? ['', 0] : [Q.kind, S.load[k][1] - m];
  if (Q.by !== 'bomb') S.smoke = 5;                                           // smoke in the intake: the starter runs along
  S.tac.pull = 0; sim.emit(Q.by === 'bomb' ? 'Bombs gone.' : 'Rockets away.', 'good'); return true;
}
/* One at a press, the left one first (page 253). It goes where the cross points, now and until it is there */
const WIDE = 40;
function grom(sim) {
  const S = sim.S, Q = drill(S), n = pods(S)[0];
  drop(S, { kind: Q.kind, side: n === 1 ? -1 : 1, at: helped(S), zone: Q.zone }); S.load[n] = ['', 0]; S.smoke = 5;
  S.tac.pull = 0; sim.emit('Missile away.', 'good'); return true;
}
/* It rides where the cross is. Without a beam there is nothing to ride on, and after a second of that it flies on as it was, and falls: `dumb` */
function ride(S, real) {
  const live = beamOn(S) && radarUp(S);
  for (const f of S.strike.falling) if (f.guide === 'beam' && f.over === null) {
    if (!live && !f.dumb && (f.lost = (f.lost || 0) + real) > 1) { f.dumb = true; const q = S.strike.sticks[f.stick]; if (q) q.cause = `The beam went off, and the missile had nothing to ride on. ${!ac(S) ? 'The radar needs its AC' : S.sw.radarMode === 'on' ? 'LOCKED BEAM has to stay ON' : 'RADAR has to stay ON'} until it hits.`; }
    f.at = live && !f.dumb ? helped(S) : { x: 0, y: 90 };
  }
}
/* Any of the row will do. The one the pipper is on is the one that is meant */
function nearestToDot(S) {
  const d = law(S), far = o => { const g = onGlass(S, o); return g ? Math.hypot(g.x - d.x, g.y - d.y) : 999; }, o = S.strike.things.filter(q => q.type === him(S).type && q.gone === null).sort((a, b) => far(a) - far(b))[0];
  if (o && o.id !== S.strike.at) { S.strike.at = o.id; foesFrom(S, o.id); }
}
/* The trigger. It is not asked how far he is: too far, and they scatter. What is wrong with the sight is said, and they go all the same */
export function groundSqueeze(sim) {
  const S = sim.S, Q = drill(S), pod = S.upk && S.sw.upkSel === 'upk';
  const why = refuse(S, [[S.power, 'There is no current: BATTERY and the generator are off.'],
    ...(pod ? [[hangs(S, 1) && hangs(S, 2), 'The gun pods are gone.'], [has(S, 'upkPwr'), 'The pods do not fire: POWER on their panel is off.'], [S.upk.loaded, 'The pods are not loaded: STATUS is dark. Hold RELOADING 1 on their panel.']]
      : [[has(S, 'gunPwr'), S.upk ? 'UPK / GSH23 is at GSH23: so the trigger means the gun in the belly, and that has no power.' : 'The gun does not fire: GUN on the right wall is off.'], [S.loaded, 'The gun is not loaded: READY is dark. Hold the first RELOADING button.']]),
    [!onWheels(S), 'Not on the ground.'], [!burnt(S), 'He burns already.'], [diving(S), early(S)], [S.tac.shots[pod ? 'pods' : 'belly'] < POWER[pod ? 'pods' : 'belly'].rounds, 'Empty. The trainer fills it in a moment.']]);
  if (why) return no(sim, why);
  const b = Q.by === 'gun' && (!on(S, 'sightPwr') ? 'SIGHT is off' : S.sw.masterMode !== 'gnd' ? 'AIR / GND is at AIR' : blind(S) || (told(S) === null ? `the sight has no range, for ${noBeam(S)}` : '')); if (b) no(sim, `Guesswork: ${b}, and the dot is no help. Set the sight first.`);
  if (!S.strike.salvo) nearestToDot(S);
  S.tac.pull = 0; S.play.burst = by(S) === 'gun' ? BURST : 1.4;                // one squeeze is a burst, however short the click
}

/* ---------------- how fast the world goes ----------------
   Never nought. While a switch is wrong it crawls, a little short of the roll-in, and so it does a little short of 2 km for whoever has the red cover shut still, and is slowest from where it counts: in DCS less than two seconds are left there.
   What takes time in the world itself, the way back on to him, rockets on their way, goes at half speed or more */
const CREEP = .0015, SHORT = .25;                                             // and so many miles before the roll-in he hardly moves any more
const goes = S => S.tac.ready > (S.tac.dived ? .5 : drill(S).look || LOOK);
/* in the dive, by what is let go. r: km to the ground ahead, calm: less than 1 after dives that came to nothing */
const DIVE = {
  rocket(S, r, calm) {
    if (r > 2.7 && (S.tac.tries || S.sw.wpnSafety === 'open' && S.tac.steady > 4)) return 2;
    return r < 2.06 ? .17 * calm : S.tac.tries && S.sw.wpnSafety === 'open' ? .7 : S.sw.wpnSafety !== 'open' ? clamp((r - 2.1) / 1.2, .04, .8) : clamp((r - 1.9) / 1.2, .45, .8);
  },
  /* Slow only where the two meet, on the glass and high enough: until then there is nothing to press, and once he has gone over the pipper there is nothing more to wait for. In between so slowly that LNCH and the pipper are read, once */
  bomb(S, r, calm) {
    const over = apart(S).y, again = S.tac.tries && S.sw.wpnSafety === 'open'; if (S.tac.lost) return 1.5; if (over > 60 && r < 2.06) return 1;
    if (r < 2.06) return over < -ON.bomb - 1 ? 1 : over < ON.bomb + 1.5 ? seenDot(S) ? .05 * calm : 1 : again ? .8 : S.tac.read > READS.bomb[1] ? .4 : seenDot(S) ? .17 : .5;
    if (S.sw.wpnSafety !== 'open') return clamp((r - 2.1) / 1.6, .04, .8);
    return again ? r > 3 ? 5 : 2.6 : r > 2.7 && !beside(S) ? 1.8 : 1.1;
  },
  /* quickly in to where the ship can be seen, then slower and slower: there is time until 2.6 km. Not for whoever holds the nose somewhere else: another dive is better for him */
  beam(S, r, calm) { const d = km(S); if (S.tac.aside > 6) return .7; const again = S.tac.tries; return d > GOOD + (again ? .3 : .6) ? S.tac.steady > (again ? 1 : 3) ? again && d > GOOD + 2 ? 5 : 3.4 : 1 : clamp((d - 2.6) / 6, .03, .6) * calm; },
  gun(S, r, calm) { const near = drill(S).reach; return r < near + .02 ? .06 * calm : S.tac.tries && r > near + .5 ? 1.2 : clamp((r - near) / 1.1, .5, .95); },
};
function pace(S) {
  const L = leg(S), calm = 1 / (1 + S.tac.tries * .5), r = slant(S) ?? 9;
  if (busy(S)) return by(S) === 'beam' ? guided(S) ? .7 : 2 : .5;
  if (L === 'aim') return owes(S) || cold(S) ? .5 : S.fight.stick.idle >= LET_GO && beside(S) && (by(S) !== 'rocket' || off(S) > 2 * ON.rocket) ? .6 : DIVE[by(S)](S, r, calm);
  if (L === 'level') { const left = (S.tac.tries ? .5 : drill(S).plan.dist) - S.strike.run.t * S.air.tas / 3600; return goes(S) ? S.tac.tries ? 4 : 2.5 : clamp((left - SHORT) / 1.25, CREEP, 1); }
  if (L === 'wait') return goes(S) ? 3 : 1;
  return burnt(S) ? him(S).gone < 2 ? .5 : 1 : S.tac.tries || S.strike.run.why ? 2.5 : 1;                       // round again: nobody has anything to do before the next dive
}

/* ---------------- a moment of it ---------------- */
const FRESH = 4, LOOK = 3, OVER = 1, BURST = .55, SHOT = .45;                                                    // seconds: with nothing left to fire, after the last switch before the first dive, and in a dive nothing can come of; how long one squeeze fires, and what EGRESS leaves of it, in the world's own time
export function groundFrame(sim, clock, real) {
  const dt = real > 0 ? Math.min(clock, real) : clock;                          // a speeded-up clock hurries nothing here: in a dive nobody could keep up with it
  const S = sim.S, Q = drill(S), K = S.strike, T = S.tac, was = leg(S), plan = { ...Q.plan }; if (Q.by === 'beam') { T.seen = burnt(S) && diving(S) ? T.seen + real : 0; if (burnt(S) && T.seen > 2.5) plan.hold = 0; else if (burnt(S)) plan.hold = 99; }
  if (Q.by === 'gun') { const r = slant(S) ?? 9, g = K.salvo; plan.hold = r < Q.off && g && K.now - g.t0 > SHOT ? -1 : r < Q.reach + .05 ? 0 : plan.hold; }      // the pull begins with the end of the burst, and in the middle of it when EGRESS lights. From further off he may squeeze again      // the hit is looked at over the nose, and then he turns away
  if (dt > 0 && real !== 0) { T.ready = owes(S) || cold(S) ? 0 : T.ready + real; T.clock += real; if (cold(S)) S.tm.radar.t += (HASTE - 1) * real; const to = pace(S); K.pace += (to - K.pace) * Math.min(1, 6 * real); }
  if (leg(S) === 'wait' && goes(S)) again(S, '');                               // everything is right now: nobody has to wait for the rest of the circle
  if (leg(S) !== 'aim' || busy(S)) { T.lost = ''; T.look = null; } else if (real > 0 && (!T.look || T.clock - T.look.at > .25)) { T.lost = spent(S, T.look); T.look = { at: T.clock, now: K.now, pitch: S.air.pitch }; }
  T.spent = T.lost ? T.spent + Math.max(0, real) : 0; if (T.spent > OVER) plan.quit = T.lost;
  run(S, dt, { ...plan, ready: goes(S), dist: T.tries ? .5 : Q.plan.dist, kind: Q.kind, ...(Q.by === 'bomb' ? {} : { aim: steady }) }, real);
  if (was !== 'up' && leg(S) === 'up') S.play.burst = 0;
  if (was !== 'start' && leg(S) === 'start' && !burnt(S)) T.tries = Math.min(4, T.tries + 1);
  for (const q of K.queue) if (Q.by === 'rocket') q.o.bore = bore(S, q.o.kind);        // the pipper goes on climbing while they leave, pair after pair
  if (Q.by === 'beam') ride(S, real > 0 ? real : 0);
  groundTick(S, dt, real);
  S.play.burst = Math.max(0, S.play.burst - dt * K.pace);
  rounds(sim, dt, real);
  if (real > 0) {
    if (diving(S)) T.dived = true;
    T.steady = leg(S) === 'aim' && !beside(S) ? T.steady + real : 0; T.aside = leg(S) === 'aim' && beside(S) ? T.aside + real : 0; T.read = diving(S) && READS[Q.by][0](S) ? T.read + real : 0;
    T.pull = leg(S) === 'up' && K.run.fired && S.air.g > 3 ? T.pull + real : leg(S) === 'aim' ? 0 : T.pull;
    /* thrown off, or all of them fired */
    const lost = Q.by !== 'beam' && [1, 2, 3, 4].some(n => Q.load[n][1] && !hangs(S, n)), none = ['rocket', 'beam'].includes(Q.by) && !loaded(S).length; T.bare = !busy(S) && !burnt(S) && (lost || none) ? T.bare + real : 0;
    if (T.bare > FRESH) { T.bare = 0; hang(S, Q.load, S.tank); sim.emit(lost ? 'This lesson needs them. The trainer hangs new ones on.' : Q.by === 'beam' ? 'Both Grom are gone. The trainer hangs new ones on.' : 'The pods are empty. The trainer fills them again.', 'warn'); }
  }
  fightTick(S, dt, real); tell(sim);
}
/* In a burst the pipper climbs away over him, and in the slowed world nobody has a hand for that: up to so many thousandths beside him the rounds go to him all the same */
const HELP = 3;                                                               // the same for the cross that a Grom follows: a deck is thinner than a hand can hold
const helped = S => { const d = law(S), a = apart(S), k = Math.min(1, HELP / Math.max(.01, Math.hypot(a.x, a.y))); return { x: d.x + deg(a.x * k), y: d.y + deg(a.y * k) }; };
/* The gun in the belly, or the two pods. They land where the pipper hangs with everything set, the further off the wider: over 600 m or so hardly one of them hits. With the nose coming up it is silent */
function rounds(sim, dt, real) {
  const S = sim.S, T = S.tac, F = S.fight.gun, k = barrel(S) || 'belly', P = POWER[k], r = slant(S) ?? 9, at = by(S) === 'gun' ? helped(S) : undefined; F.fired = T.shots[k];
  if (by(S) === 'gun') S.fight.bore = law(S).y + deg(4.6);                         // the stream on the glass bends down on to the pipper by itself
  strafe(S, dt, (S.sw.trigger === 'in' || S.play.burst > 0) && !!barrel(S) && !onWheels(S) && diving(S), { kind: 'gsh23', rate: P.rate, rounds: P.rounds, at, spread: Math.min(60, 2 * Math.max(1, (r / .66) ** 6)), but: r > .8 ? { words: 'You fired from too far: they scatter.', near: off(S) < 2 * ON.gun ? 200 : 60 } : '' });
  T.shots[k] = F.fired; if (k === 'pods') for (const n of [1, 2]) S.load[n][1] = Math.max(0, Math.round(250 - F.fired / 2));
  if (real > 0) T.dry = F.fired >= P.rounds ? T.dry + real : 0;
  if (T.dry > 2 && !firing(S)) { T.dry = T.shots[k] = F.fired = 0; if (k === 'pods') for (const n of [1, 2]) S.load[n][1] = 250; if (!burnt(S)) sim.emit(`Empty: 250 rounds ${k === 'pods' ? 'a pod are' : 'are'} four seconds. The trainer fills ${k === 'pods' ? 'them' : 'it'} again. Short bursts.`, 'warn'); }
}

/* ---------------- what the steps say ---------------- */
/* what has to be put right first, on the way down too: the red cover is only asked for in the dive, and not for the gun */
/* with a Grom on its way: what it rides on */
const beamNeeds = S => riding(S) ? current(S) || need(S, 'radarMode') || need(S, 'lockBeam') : '';
export const toFire = S => burnt(S) || busy(S) ? burnt(S) ? '' : beamNeeds(S) : owes(S) || (by(S) !== 'gun' && S.sw.wpnSafety !== 'open' ? 'wpnSafety' : '');
const mayGo = S => by(S) === 'beam' ? closeIn(S) : groundLnch(S);
export const fires = S => toFire(S) || (!sentOff(S) && diving(S) && !(by(S) === 'beam' && leg(S) === 'hold') && mayGo(S) && over(S) && !cold(S) && !tooLow(S) && !S.tac.lost ? S.fight.trigger : '');
/* Why there is nothing to press just now. `what`: how far the step is: 'dive' before the red cover, 'up' before the pipper is on the glass, 'line' with a bomb on the upright line, 'dot' on him, 'near', 'shot', 'hit' */
const SAY = {
  rocket: { gone: 'They are on their way.', beside: 'The pipper is beside them: bring it back. Hands off, and the trainer does.' },
  gun: { gone: 'They are on their way.', beside: 'He is beside the pipper: bring him back. Hands off, and the trainer does.' },
  beam: { gone: 'It rides on the beam: hold the small x on the ship.', beside: 'The small x is beside the ship: bring it back. Hands off, and the trainer does.' },
  bomb: { gone: 'They are falling.', beside: 'It is beside the upright line: bring it back. Hands off, and the trainer does.' },
};
const COVERED = ['dive', 'line'];
export function awaits(S, what) {
  const Q = drill(S), W = SAY[Q.by];
  if (burnt(S) || (COVERED.includes(what) ? owes(S) : toFire(S))) return '';
  if (busy(S)) return what !== 'hit' ? '' : Q.by === 'beam' && !guided(S) ? 'It has nothing to ride on any more. Another dive comes.' : W.gone;
  if (cold(S)) return warming(S);
  if (!diving(S)) return leg(S) === 'up' ? 'Up and round again: another dive comes.' : leg(S) === 'roll' ? 'The nose goes down.' : leg(S) === 'wait' ? 'Round again to the start: then the dive begins.' : 'Level still: the dive begins in a moment.';
  if (what === 'dive') return '';
  if (Q.by === 'beam' && !loaded(S).length) return 'Both are gone. The trainer hangs new ones on in a moment.';
  if (Q.by !== 'gun' && !(Q.by === 'bomb' ? chosen(S) : loaded(S)).length) return Q.by === 'bomb' ? 'They are gone. The trainer hangs new ones on in a moment.' : 'The pods are empty. The trainer fills them in a moment.';
  if (S.tac.dry > 0) return 'Empty. The trainer fills it in a moment.';
  if (S.tac.lost) return `${S.tac.lost} Up and round again.`;
  if (beside(S)) return W.beside;
  if (Q.by === 'beam') return closeIn(S) || !['near', 'hit'].includes(what) ? '' : what === 'hit' ? `Going in again: ${km(S).toFixed(1)}\u00a0km. From ${GOOD}\u00a0km on you let the next one go.` : `Going in: ${km(S).toFixed(1)}\u00a0km. ${km(S) < FAR ? 'It would reach already; from' : 'From'} ${GOOD}\u00a0km the ship is easier to hold.`;
  const far = `Going down: ${(slant(S) ?? 0).toFixed(1)}\u00a0km still.`;
  if (Q.by === 'rocket') return what === 'dot' || reads(S) ? '' : far;
  if (what === 'up') return seenDot(S) ? '' : far;
  if (Q.by === 'gun') return what === 'dot' ? waiting(S) ? 'The pipper is still under him: as you come nearer it climbs up to him.' : '' : groundLnch(S) ? '' : far;
  if (what === 'line') return ''; const a = apart(S).y;
  if (what === 'near') return groundLnch(S) ? seenDot(S) || a < -ON.bomb ? '' : 'LNCH is red. The dot of the pipper is still under the edge of the glass: wait for it.' : far;
  return a < -ON.bomb ? 'Too late: the pipper has gone past it. Up and round again.' : a >= ON.bomb || !groundLnch(S) ? 'Not yet: the pipper climbs, the depot sinks. Wait until they meet.' : '';
}
export const groundSays = S => !diving(S) || burnt(S) ? '' : by(S) === 'beam' ? `; the lower small x is ${off(S) < ON.beam ? 'on' : 'beside'} the ship` : `; the dot is ${off(S) < ON[by(S)] ? 'on' : by(S) === 'bomb' && apart(S).y > 0 && Math.abs(apart(S).x) < ON.bomb ? seenDot(S) ? 'under' : 'not on the glass yet, under' : waiting(S) ? 'under' : 'beside'} ${drill(S).who}`;
