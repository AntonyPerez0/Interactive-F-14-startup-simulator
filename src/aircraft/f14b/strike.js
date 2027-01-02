/* ============================================================
   F-14B · AT THE GROUND
   The MK-82, Zuni, gun and TALD drills, on the world of kit/ground.js: who flies, what may leave the jet, the diamond of CMPTR TGT, what the HUD
   marks, and what the steps ask. The table of the drills is plans.js, and the decoy's way is decoy.js. From Chuck's F-14B guide, pages 357 to 373 and 395 to 399.
   S.strike and S.g are only there in these drills.

     S.g  run     the id in RUNS
          slew    degrees the designator diamond is below the velocity vector, on the bomb fall line (0: caged on it)
          goal    where TARGET DESIGNATE is sliding it to: degrees, or 'him' for as far as the target is; null when it rests
          onHim   it has got as far down as the target, and stays there until it is moved or designated
          held    STORE RELEASE is held, in CMPTR TGT or for a decoy, and nothing has gone yet; pressed: for how many seconds, for a decoy
          thumb   seconds that it is still in after the bombs have gone by themselves: in DCS the thumb is still on it
          left    the bombs of a run have gone
          burst   seconds of the gun that are left of a squeeze
          early   some of this burst was fired while the mark was a diamond
          pulled  S.t of the last time the trigger came in
          hits    where a rocket or a round would hit if it went now, { n, e, u, slant } or null: worked out once a frame, for it is a long sum
          calm    see decoy.js
          cleared the back seat has told the front seat that the weapons are set
   ============================================================ */
import { fightTick, fightState } from '../kit/fight.js';
import { roundsLeft } from './combat.js';
import { strikeState, thing, foesFrom, run, again, groundTick, release, strafe, drop, impact, solve, sinks, tell, refuse, find, offFrom, onGlass, glassOf, velocity, pathOf, speedOf, under, range, placeOf, heightOver, onAir, KINDS, FT } from '../kit/ground.js';
import { LOAD, STA, USED, DELIVERY, RUNS, THINGS, SAMS, WEAPONS, CLOSE, DRUM, PALE } from './plans.js';
import * as decoy from './decoy.js';

const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TARGET = 'truck', PAIR = 40;                    // feet between the two of a pair
export const CUE = 18, UPPER = 8;                     // seconds before the release at which the lower and the upper solution cue start down
const SLIDE = 3;                                      // degrees a second
const ON = 250;                                       // ft: this near him a designation will do
export const Q = S => S.g && RUNS[S.g.run];
const load_ = S => WEAPONS[Q(S).load];
const gun = S => Q(S).aimed === 'm61';
const rio = S => !!Q(S).rio;
const tald = S => !!Q(S).decoy;

/* ---------------- the start ---------------- */
export function begin(sim, key) {
  const S = sim.S;
  const R = RUNS[key], things = (R.decoy ? SAMS : THINGS).map(([id, type, n, e, o]) => thing(id, type, n, e, o));
  S.strike = strikeState({ land: R.decoy ? 'coast' : 'desert', scene: { look: { tint: PALE, ...R.fog && { fog: R.fog } } }, floor: R.floor, seed: 14, things, at: things[0].id });
  S.fight = fightState();
  foesFrom(S, ...(R.decoy ? things.map(o => o.id) : [TARGET]));
  Object.assign(S.fight, { trigger: R.rio ? null : 'storeRel', once: R.mode === 'tgt' || R.decoy ? 'Hold' : 'Release', chase: false });
  if (R.aimed) Object.assign(S.fight, { trigger: 'trigger', once: null });
  S.g = { run: key, slew: 0, goal: null, onHim: false, held: false, thumb: 0, left: false, burst: 0, early: false, empty: 0, pulled: -1, hits: null, cleared: false };
  if (R.decoy) decoy.begin(S);
}

/* ---------------- the switches ---------------- */
const selected = (S, n) => S.sw[STA[n][0]] === STA[n][1];
const chosen = S => ['1B', '3', '4', '5', '6', '8B'].filter(n => selected(S, n));
const armed = S => chosen(S).filter(n => load_(S).on[n]);
const fused = S => S.sw.mechFuze !== 'safe' && S.sw.elecFuze !== 'safe';
const live = S => S.power && S.sw.masterArm === 'on' && S.sw.masterMode === 'ag' && S.sw.weaponSel === 'off' && S.sw.wpnType === load_(S).wpn;
/* the windows on the armament panel: 0 empty, 1 loaded, 2 chequered */
export function flag(S, n) {
  if (!S.power) return 0;
  if (S.strike.decoy && S.strike.decoy.station === n) return 0;                                       // one decoy to a station, and it has gone
  /* what is not of this drill's weapon still hangs there: a Sidewinder, the Phoenix that go along with the rockets, the Snakeyes beside the decoys */
  if (!load_(S).on[n]) return 1;
  return live(S) && selected(S, n) ? 2 : 1;
}
export const hot = S => gun(S) ? S.power && S.sw.masterArm === 'on' && S.sw.weaponSel === 'gun' : Object.keys(load_(S).on).some(n => flag(S, n) === 2);
export const bombsPer = S => (S.sw.dlvySgl === 'prs' ? 2 : 1) * (S.sw.dlvyStp === 'rpl' ? +S.sw.dlvyQty : 1);

/* ---------------- what is still wrong ---------------- in the order the steps put it right. A pilot asks Jester, the back seat does it by hand */
const byJester = (S, ok, id) => ok ? '' : rio(S) ? id : 'comms:jester';
const station = S => Object.keys(LOAD).find(n => selected(S, n) !== USED.includes(n));
const unpicked = S => load_(S).used.find(n => !selected(S, n));
const NEED = {
  wpn: S => byJester(S, S.sw.wpnType === load_(S).wpn && (rio(S) || !unpicked(S)), 'wpnType'),
  attk: S => byJester(S, S.sw.attkMode === Q(S).mode, 'attkMode'),
  stp: S => S.sw.dlvyStp === DELIVERY.dlvyStp ? '' : 'dlvyStp',
  pairs: S => byJester(S, S.sw.dlvySgl === 'prs', 'dlvySgl'),
  fuze: S => byJester(S, S.sw.mechFuze === 'nose', 'mechFuze'),
  elec: S => S.sw.elecFuze === 'inst' ? '' : 'elecFuze',
  int: S => S.sw.dlvyInt === '01' ? '' : 'dlvyInt',
  qty: S => S.sw.dlvyQty === '01' ? '' : 'dlvyQty',
  sta: S => { const n = station(S); return byJester(S, !n, n && STA[n][0]); },
  sta3: S => selected(S, '3') ? '' : 'sta3',
  sta6: S => { const n = station(S); return n ? STA[n][0] : ''; },
  tid: S => S.sw.irtvPower !== 'on' ? 'irtvPower' : S.sw.tidMode === 'tv' ? '' : 'tidMode',
  fov: S => S.sw.tcsFov === 'wide' ? '' : 'tcsFov',
  cleared: S => S.g.cleared ? '' : 'comms:pilot',
  power: S => S.power ? '' : S.sw.masterGenL !== 'norm' ? 'masterGenL' : 'masterGenR',
  arm: S => S.sw.masterArm === 'on' ? '' : 'hudArm',
  sel: S => S.sw.weaponSel === 'off' ? '' : 'weaponSel',
  mode: S => S.sw.hudPower !== 'on' ? 'hudPower' : S.sw.masterMode === 'ag' ? '' : 'masterMode',
  sweep: S => S.sw.wingSweep !== 'detent' ? 'wingSweep' : !S.cadcReset ? 'masterReset' : S.sw.sweepThumb === 'bomb' ? '' : 'sweepThumb',
  des: S => marked(S) ? '' : 'tgtDes',
  single: S => byJester(S, S.sw.dlvySgl === 'sgl', 'dlvySgl'),
  ripple: S => byJester(S, S.sw.dlvyQty === '04' && S.sw.dlvyStp === 'rpl', 'dlvyQty'),
  timer: S => byJester(S, S.sw.dlvyInt === '05', 'dlvyInt'),
  hsd: S => S.sw.hsdPower !== 'on' ? 'hsdPower' : S.sw.hsdMode === 'tid' ? '' : 'hsdMode',
  rate: S => S.sw.gunRate === 'low' ? '' : 'hudGunRate',
  gun: S => S.sw.weaponSel === 'gun' ? '' : 'weaponSel',
  air: S => S.sw.airSource === 'both' ? '' : 'airSource',
  vdi: S => S.sw.vdiPower !== 'on' ? 'vdiPower' : S.sw.vdiMode === 'tv' ? '' : 'vdiMode',      // IR/TV POWER is the back seat's, and on
};
/* The throttles and the speed brake are not in it: the run is flown the same without them, and they are only asked for by their own two steps */
const LISTS = {
  'mk82-ccip': 'power wpn attk pairs fuze sta arm sel mode sweep',
  'mk82-ccrp': 'power wpn attk pairs fuze sta arm sel mode sweep des',
  'mk82-rio': 'power wpn attk stp pairs fuze elec int qty sta3 sta6 tid fov cleared',
  zuni: 'power wpn attk single fuze ripple timer arm sel mode sweep',
  'gun-ag': 'power arm mode sweep rate gun air vdi',
  tald: 'power wpn single arm sel mode hsd',
};
/* The first switch that is wrong, as far as `upTo` of the drill's list; '' when none is */
export function owes(S, upTo) {
  if (!S.g) return '';
  for (const k of LISTS[S.g.run].split(' ')) { if (k === upTo) break; const id = NEED[k](S); if (id) return id; }
  return '';
}
/* ready to be flown in: everything but the designation, which is made on the way */
const ready = S => !owes(S, 'des') && (!rio(S) || S.g.cleared);

/* ---------------- where things are on the glass ---------------- degrees of the gun cross, x right and y up */
/* the way down to the ground on the glass, and to the right of it, with the jet leaning */
const axes = S => { const b = S.air.bank * RAD; return { down: [Math.sin(b), -Math.cos(b)], right: [Math.cos(b), Math.sin(b)] }; };
const along = (p, v, A) => (p.x - v.x) * A[0] + (p.y - v.y) * A[1];
const off = (v, A, k) => ({ x: v.x + A[0] * k, y: v.y + A[1] * k });
const vector = S => { const g = glassOf(S, velocity(S)); return { x: g.x, y: g.y }; };
const him = S => onGlass(S, placeOf(S, TARGET));
/* how far the target is under the velocity vector, and how far to the right of the line through it; null: behind you */
export function where(S) {
  const g = him(S); if (!g) return null; const v = vector(S), a = axes(S);
  return { down: along(g, v, a.down), right: along(g, v, a.right) };
}
export const lined = S => { const w = where(S); return !!w && Math.abs(w.right) < .7 && Math.abs(S.air.bank) < 20; };

/* the designation: how near him it is, ft */
export const markOff = S => S.strike.mark ? offFrom(find(S, TARGET), S.strike.mark.n, S.strike.mark.e) : Infinity;
export const marked = S => markOff(S) < ON;
const diamond = S => {
  if (S.strike.mark) return onGlass(S, S.strike.mark);
  return off(vector(S), axes(S).down, S.g.slew);
};

/* TARGET DESIGNATE: down and up move the diamond along the bomb fall line, forward leaves it on the ground (365) */
export function designate(sim, to) {
  const S = sim.S, G = S.g; if (!S.strike || to === 'centre') return;
  if (rio(S)) return;
  if (tald(S)) return sim.emit('There is no diamond to move for a decoy. It goes with STORE RELEASE.', 'warn');
  if (S.sw.masterMode !== 'ag') return sim.emit('TARGET DESIGNATE moves the diamond in A/G only. Press A/G on the displays panel.', 'warn');
  if (S.sw.attkMode !== 'tgt') return sim.emit('There is a diamond to move in CMPTR TGT only: ATTK MODE, in the back seat.', 'warn');
  const w = where(S);
  if (to === 'fwd') {
    const p = diamond(S), g = p && under(S, p.x, p.y);
    if (!g) return sim.emit('The diamond is on the sky. Move it down on to the ground first: TARGET DESIGNATE DOWN.', 'warn');
    S.strike.mark = { n: g.n, e: g.e, u: g.u }; G.goal = null; G.onHim = false;
    return sim.emit(marked(S) ? 'Designated: the diamond stays on that spot.' : `Designated, but ${Math.round(markOff(S) / 10) * 10} ft from the trucks. Move the diamond on to them and press FORWARD again.`, marked(S) ? 'good' : 'warn');
  }
  const was = G.onHim;
  if (S.strike.mark) { G.slew = below(S, S.strike.mark); S.strike.mark = null; }
  G.onHim = false;
  /* towards him it stops on him; from on him, or past him, it goes a degree further */
  const d = w ? w.down : 0, there = !was && Math.abs(d - G.slew) < .3;
  if (to === 'down') G.goal = there || d > G.slew + .15 ? 'him' : G.slew + 1;
  else G.goal = there || d > 0 && d < G.slew - .15 ? 'him' : Math.max(0, G.slew - 1);
}
/* degrees a place is under the velocity vector, down the line */
const below = (S, w) => { const p = onGlass(S, w); return p ? Math.max(0, along(p, vector(S), axes(S).down)) : 0; };
/* which way it has to go: for `way` of a step */
export const wayOf = S => {
  if (marked(S)) return ''; if (S.g.onHim && !S.strike.mark) return 'FORWARD';
  const w = where(S), now = S.strike.mark ? below(S, S.strike.mark) : S.g.slew;
  return w && w.down < now - .3 ? 'UP' : 'DOWN';
};

function slide(S, dt) {
  const G = S.g; if (S.strike.mark) { G.goal = null; return; }
  const w = where(S), d = w ? Math.max(0, w.down) : 0;
  if (G.onHim) { G.slew = d; return; }
  if (G.goal === null) return;
  const to = G.goal === 'him' ? d : G.goal, k = SLIDE * dt;
  G.slew += clamp(to - G.slew, -k, k);
  if (Math.abs(to - G.slew) < .02) { G.onHim = G.goal === 'him'; G.goal = null; }
}

/* ---------------- what the HUD marks ---------------- */
export const timeToGo = S => { if (!S.strike.mark) return null; const q = solve(S, 'mk82', S.strike.mark, { n: bombsPer(S), pair: PAIR }); return q ? q.t : null; };
export function sight(S) {
  if (!S.strike || S.sw.masterMode !== 'ag' || !S.power) return null;
  const v = vector(S), a = axes(S), M = { vv: v, bank: S.air.bank };
  if (tald(S)) return M;                                                                      // no fall line and no pipper on page 398
  const K = Q(S).aimed;
  if (K) {
    const q = S.g.hits, on = q && (gun(S) ? S.sw.weaponSel === 'gun' : S.sw.weaponSel === 'off' && S.sw.attkMode === 'plt') && onGlass(S, q);
    if (on) { M.point = on; M.close = q.slant < CLOSE[K]; }
    return M;
  }
  if (S.sw.weaponSel !== 'off') return M;
  const mode = S.sw.attkMode;
  if (mode === 'plt' || mode === 'tgt') M.line = { x: v.x, y: v.y };
  if (mode === 'plt') {
    const q = impact(S, 'mk82'); if (q && q.on) M.pipper = q.on;
    /* the pull-up cue climbs to the velocity vector as the height that is left runs out: 1,000 ft to a degree under it */
    const down = speedOf(S) * Math.sin(Math.max(0, -pathOf(S)) * RAD), need = 500 + sinks(4, speedOf(S), pathOf(S)) + 1.5 * down;
    if (pathOf(S) < -5) M.pull = off(v, a.down, clamp((heightOver(S) - need) / 1000, 0, 8));
  }
  if (mode === 'tgt') {
    const p = diamond(S);
    M.diamond = p;
    if (S.strike.mark && p) M.line = { x: p.x, y: p.y };
    const t = timeToGo(S);
    if (t !== null && t > -1) {
      if (t < CUE) M.lower = off(v, a.down, (CUE - t) * .75 - 6);
      if (t < UPPER) M.upper = off(v, a.down, -Math.max(0, t) * .75);
    }
  }
  return M;
}

/* where the gun's mark is, and how far what is under it: for tests/fight.mjs */
export function dots(S) {
  const M = Q(S).aimed === 'm61' && sight(S);
  return M && M.point ? { ...M.point, far: S.g.hits.slant / FT } : null;
}

/* In the gun attack the TCS looks where the rounds would go (373: "slaved to radar impact point"): a place for instruments/tcs.js, or null where there is no such picture.
   Outside the dive there is no such point, and it is held on the trucks, which is the trainer's choice */
export function tcsAt(S) {
  if (!S.strike || !gun(S) || S.sw.masterMode !== 'ag') return null;
  const q = S.g.hits || placeOf(S, TARGET); return { n: q.n, e: q.e, u: q.u };
}

/* ---------------- STORE RELEASE ---------------- */
const why = S => {
  const t = find(S, TARGET);
  return refuse(S, [
    [S.power, 'Nothing leaves: there is no power. Set L MASTER GEN and R MASTER GEN to NORM.'],
    [S.sw.weaponSel === 'off', 'Nothing leaves: bombs go with the weapon selector at OFF. Hold it in and cycle it down.'],
    [S.sw.masterMode === 'ag', 'Nothing leaves: the HUD is not in A/G. Press A/G on the displays panel.'],
    [S.sw.masterArm === 'on', 'Nothing leaves: MASTER ARM is not at ON.'],
    [S.sw.wpnType === 'mk82l', 'Nothing leaves: WPN TYPE is not MK 82 L, which is what hangs on the jet. Ask Jester: SELECT ORDNANCE.'],
    [chosen(S).length > 0, 'Nothing leaves: no station with an MK-82 is selected.'],
    [S.sw.attkMode === Q(S).mode, `Nothing leaves: ATTK MODE is not at CMPTR ${Q(S).mode.toUpperCase()} for this drill. Ask Jester.`],
    [t.gone === null, 'The trucks burn already: nothing more has to go.'],
    [!S.strike.falling.some(f => f.over === null) && !S.strike.queue.length, 'Bombs are on their way to him already.'],
  ]);
};
const load = S => ({ kind: 'mk82', n: bombsPer(S), pair: S.sw.dlvySgl === 'prs' ? PAIR : undefined, gap: S.sw.dlvyStp === 'rpl' ? 60 : 0, fuze: fused(S) ? 'armed' : 'safe', at: TARGET });
const gone = S => { const L = S.strike.run && S.strike.run.leg; if (L === 'aim' || L === 'hold') S.g.left = true; };

export function press(sim) {
  const S = sim.S; if (!S.strike || rio(S)) return;
  if (tald(S)) { const no = whyDecoy(S); if (no) return sim.emit(no, 'warn'); S.g.held = true; S.g.pressed = 0; return; }
  if (Q(S).aimed) return sim.emit(`STORE RELEASE ${gun(S) ? 'fires no gun' : 'fires no rockets'}. ${gun(S) ? 'The gun goes' : 'Rockets go'} with the trigger, second stage.`, 'warn');
  const no = why(S); if (no) return sim.emit(no, 'warn');
  if (Q(S).mode === 'tgt') {
    if (!S.strike.mark) return sim.emit('Nothing is designated yet: TARGET DESIGNATE DOWN until the diamond is on the trucks, then FORWARD.', 'warn');
    S.g.held = true; return;
  }
  drop(S, { ...load(S), aim: TARGET }); gone(S);
}
export function letGo(sim) {
  const S = sim.S; if (!S.strike) return;
  if (S.g.held) sim.emit(`You let go before the ${tald(S) ? 'decoy' : 'bombs'} went: nothing has left. Press STORE RELEASE again, and keep it held.`, 'warn');
  S.g.held = false; S.g.thumb = 0;
}
/* the button is still in: held, or the thumb still on it after the drop */
export const stays = S => !!S.strike && (S.g.held || S.g.thumb > 0);
export function trigger(sim) {
  const S = sim.S, G = S.g; if (!S.strike) return;
  if (tald(S)) return sim.emit('The trigger lets no decoy go. Decoys go with STORE RELEASE, the red button on top of the stick.', 'warn');
  if (!Q(S).aimed) return sim.emit('The trigger drops no bomb. Bombs go with STORE RELEASE, the red button on top of the stick.', 'warn');
  /* a trigger that is kept down comes in again every frame: only the first of them is answered */
  const kept = S.t - G.pulled < .3; G.pulled = S.t;
  const no = (gun(S) ? whyGun(S) : whyRockets(S)) || (diving(S) ? '' : 'Not yet: you are not in the dive. The trainer rolls you in.'); if (no) return kept ? undefined : sim.emit(no, 'warn');
  const M = sight(S), far = !!M && !!M.point && !M.close;
  if (gun(S)) {
    if (!(G.burst > 0)) G.early = false;
    G.burst = BURST; return;
  }
  if (far) sim.emit('Too far: the impact point is still a diamond.', 'warn');
  /* fired at the diamond they fall short: the tubes are a little low */
  drop(S, { kind: 'zuni', n: (S.sw.dlvyStp === 'rpl' ? +S.sw.dlvyQty : 1) * (S.sw.dlvySgl === 'prs' ? 2 : 1), every: S.sw.dlvyInt === '05' ? .05 : .01, fuze: fused(S) ? 'armed' : 'safe', at: TARGET, own: { spread: 1 }, ...(far ? { bore: { x: 0, y: -SHORT } } : null) });
}
const BURST = 1, SHORT = 1;                          // seconds of the gun for one squeeze, and the degrees by which a shot at the diamond goes low
const whyGun = S => refuse(S, [
  [S.power, 'Nothing fires: there is no power. Set L MASTER GEN and R MASTER GEN to NORM.'],
  [S.sw.weaponSel === 'gun', 'Nothing fires: the weapon selector is not at GUN. Hold it in and cycle it up.'],
  [S.sw.masterMode === 'ag', 'Nothing fires: the HUD is not in A/G. Press A/G on the displays panel.'],
  [S.sw.masterArm === 'on', 'Nothing fires: MASTER ARM is not at ON.'],
  [S.sw.airSource === 'both', 'Nothing fires: the gun has no bleed air. Set AIR SOURCE to BOTH ENG.'],
  [roundsLeft(S) > 0, 'Nothing fires: the drum is empty. The trainer fills it.'],
]);
const whyRockets = S => refuse(S, [
  [S.power, 'Nothing leaves: there is no power. Set L MASTER GEN and R MASTER GEN to NORM.'],
  [S.sw.weaponSel !== 'gun', 'No rockets with the selector at GUN: the trigger is the gun\'s then. Hold it in and cycle it down to OFF.'],
  [S.sw.weaponSel === 'off', 'Nothing leaves: rockets go with the weapon selector at OFF. Hold it in and cycle it down.'],
  [S.sw.masterMode === 'ag', 'Nothing leaves: the HUD is not in A/G. Press A/G on the displays panel.'],
  [S.sw.masterArm === 'on', 'Nothing leaves: MASTER ARM is not at ON.'],
  [S.sw.wpnType === 'lau10', 'Nothing leaves: WPN TYPE is not LAU10, which is what hangs on the jet. Ask Jester: SELECT ORDNANCE.'],
  [armed(S).length > 0, 'Nothing leaves: no station with rockets is selected.'],
  [S.sw.attkMode === 'plt', 'Nothing leaves: ATTK MODE is not at CMPTR PLT for this drill. Ask Jester.'],
  [find(S, TARGET).gone === null, 'The trucks burn already: nothing more has to go.'],
  [!S.strike.falling.some(f => f.over === null) && !S.strike.queue.length, 'Rockets are on their way to him already.'],
]);

/* the emitters stand that way, and so many degrees off the nose */
const aside = S => { const a = decoy.offNose(S); return `${Math.round(Math.abs(a))}° to the ${a > 0 ? 'right' : 'left'}`; };
const whyDecoy = S => refuse(S, [
  [S.power, 'Nothing leaves: there is no power. Set L MASTER GEN and R MASTER GEN to NORM.'],
  [S.sw.weaponSel === 'off', 'Nothing leaves: decoys go with the weapon selector at OFF. Hold it in and cycle it down.'],
  [S.sw.masterMode === 'ag', 'Nothing leaves: the HUD is not in A/G. Press A/G on the displays panel.'],
  [S.sw.masterArm === 'on', 'Nothing leaves: MASTER ARM is not at ON.'],
  [S.sw.wpnType === 'tald', 'Nothing leaves: WPN TYPE is not TALD. Ask Jester: SELECT ORDNANCE, and then item 2.'],
  [!decoy.gliding(S), 'A decoy is on its way to them already.'],
  [armed(S).length > 0, 'Nothing leaves: no station with a decoy is selected.'],
  [S.sw.dlvySgl === 'sgl', 'The trainer holds it: with PRS two would go at once, and this drill is for one. Ask Jester: SET SINGLE.'],
]) || (decoy.onNose(S) ? '' : `The trainer holds it: the emitters are ${aside(S)}. Bring the nose on to them first.`);

/* ---------------- Jester, and the front seat ---------------- */
const MODE = { tgt: 'CMP/TGT', ip: 'CMP/IP', plt: 'CMP/PLT', man: 'MAN', dl: 'D/L' }, FUZE = { nose: 'NOSE', ntail: 'NOSE TAIL', safe: 'SAFE' };
const select = (sim, list) => Object.entries(STA).forEach(([n, [id, v]]) => sim.set(id, list.includes(n) ? v : 'safe'));
const ASKED = {
  jOrd: sim => { sim.set('wpnType', load_(sim.S).wpn); select(sim, Object.keys(load_(sim.S).on)); },
  jSnake: sim => { sim.set('wpnType', 'mk82h'); select(sim, ['1B', '8B']); },                          // item 1 of page 397, above the TALD
  jQty1: sim => { sim.set('dlvyQty', '01'); sim.set('dlvyStp', 'stp'); }, jQty4: sim => { sim.set('dlvyQty', '04'); sim.set('dlvyStp', 'rpl'); },
  jInt10: sim => sim.set('dlvyInt', '01'), jInt50: sim => sim.set('dlvyInt', '05'),
  jTgt: sim => sim.set('attkMode', 'tgt'), jPlt: sim => sim.set('attkMode', 'plt'),
  jPairs: sim => sim.set('dlvySgl', 'prs'), jSingle: sim => sim.set('dlvySgl', 'sgl'),
  jNose: sim => sim.set('mechFuze', 'nose'), jTail: sim => sim.set('mechFuze', 'ntail'), jSafe: sim => sim.set('mechFuze', 'safe'),
  jSta36: sim => select(sim, USED), jStaAll: sim => select(sim, Object.keys(LOAD)),
};
const ROWS = {
  zuni: { wpn: 'SELECT ORDNANCE, ZUNI-127 X28', attk: 'SET COMPUTER PILOT', single: 'SET SINGLE', fuze: 'SET MECHANICAL FUZE, NOSE', ripple: 'RIPPLE SETTINGS, QUANTITY 4', timer: 'RIPPLE SETTINGS, TIMER 050' },
  tald: { wpn: 'SELECT ORDNANCE, TALD X4', single: 'SET SINGLE' },
};
export function jester(sim, act) {
  const S = sim.S; if (!S.strike || !ASKED[act]) return false;
  ASKED[act](sim);
  sim.emit(`Jester: ${MODE[S.sw.attkMode]}, ${S.sw.dlvySgl === 'prs' ? 'PAIR' : 'SINGLE'}, ${FUZE[S.sw.mechFuze]}, ${S.sw.wpnType === load_(S).wpn ? load_(S).name : tald(S) ? 'MK-82 SNAKEEYE' : 'another weapon'}, ${chosen(S).length ? 'stations ' + chosen(S).join(' ') : 'no station'}.`, 'radio');
  /* a step of these drills names one item only: after a wrong one, this says what else there is to ask for */
  const R = ROWS[S.g.run], k = R && LISTS[S.g.run].split(' ').find(k => R[k] && NEED[k](S));
  if (k) sim.emit(`Still to ask him: ${R[k]}.`, 'radio');
  return true;
}
/* the back seat says that the weapons are set, and the simulated pilot does the rest */
export function cleared(sim) {
  const S = sim.S; if (!S.strike || !rio(S)) return;
  if (owes(S, 'cleared')) return sim.emit('Pilot: something is not set yet. Check the armament panel, and tell me again.', 'radio');
  S.g.cleared = true;
  sim.emit('Pilot: arming, A/G, wings to bomb. Rolling in.', 'radio');
}
/* what his hands do, once and again if the run has to be flown again */
function frontSeat(sim) {
  const S = sim.S, burning = find(S, TARGET).gone !== null, L = S.strike.run && S.strike.run.leg;
  const set = !S.g.cleared ? null : burning ? { throttleL: 'mil', throttleR: 'mil', masterArm: 'off' }
    : { masterArm: 'on', weaponSel: 'off', masterMode: 'ag', sweepThumb: 'bomb', speedBrake: 'out', throttleL: S.g.left ? 'mil' : 'idle', throttleR: S.g.left ? 'mil' : 'idle' };
  if (set) Object.entries(set).forEach(([k, v]) => sim.set(k, v));
  if (L === 'aim' && S.g.cleared && !S.g.left && !owes(S)) {
    const m = miss(S);
    if (m && m.long >= 0 && !why(S)) { drop(S, { ...load(S), aim: TARGET }); S.g.left = true; sim.emit('Pilot: bombs away.', 'radio'); }
  }
}
/* feet from him to where a bomb would hit if it left now, along your way and to the right */
export function miss(S) {
  const p = impact(S, 'mk82'), o = find(S, TARGET); if (!p) return null;
  const h = Math.atan2(velocity(S)[1], velocity(S)[0]), a = p.n - o.n, b = p.e - o.e;
  return { long: a * Math.cos(h) + b * Math.sin(h), right: b * Math.cos(h) - a * Math.sin(h) };
}

/* ---------------- a moment of it ---------------- */
const falling = S => S.strike.falling.some(f => f.over === null) || S.strike.queue.length > 0 || S.strike.rounds.length > 0 || !!S.strike.salvo;
/* the pipper is just about on him: then it hardly moves on, so that there is time to press */
const onTheWay = S => { const m = miss(S); return !!m && m.long > -350 && m.long < 100 && Math.abs(m.right) < 300; };
/* the world goes slower while there is something to do, and slowest while a switch is wrong; it never stops */
function slow(S) {
  if (falling(S)) return 1;
  if (Q(S).aimed) {
    const M = sight(S), leg = S.strike.run && S.strike.run.leg;
    if (owes(S)) return leg === 'aim' || leg === 'hold' ? .25 : .6;
    return onMark(S) && M.close ? .1 : M && M.point && !M.close ? 1 : .55;
  }
  if (rio(S)) return owes(S) ? .25 : .6;
  if (Q(S).mode === 'plt') { const m = miss(S); return owes(S) ? .25 : onTheWay(S) ? .06 : diving(S) && m && m.long < -2000 ? 1 : .55; }
  if (S.g.held) return 1;
  if (owes(S)) return range(S, TARGET).x < 7 * FT ? .35 : .6;
  const t = timeToGo(S); return t !== null && t < CUE + 3 ? .5 : 1.3;
}
export function frame(sim, dt, real) {
  const S = sim.S, G = S.g, T = S.strike;
  if (tald(S)) return decoyFrame(sim, dt, real);
  if (rio(S)) frontSeat(sim);
  const was = T.run && T.run.leg, ok = ready(S);
  /* circling for a switch that is right now: nobody waits for the way round, you are at the start of the run again */
  if (was === 'wait' && ok) again(S, '');
  const d = falling(S) ? dt * 1.5 : dt;                        // a long fall is shortened
  run(S, d, { ...Q(S).plan, ready: ok, slow: slow(S) }, real);
  groundTick(S, d, real);
  if (Q(S).aimed) look(S);
  const L = T.run.leg;
  if (L === 'level' && was !== 'level') { G.left = false; G.held = false; G.thumb = 0; G.burst = 0; }
  if (Q(S).aimed === 'm61') shooting(sim, dt, real);
  if (dt > 0) slide(S, dt * T.pace);
  if (G.held) {
    const no = why(S) || (!T.mark ? 'Nothing is designated any more.' : '');
    const q = !no && release(S, dt, true, { ...load(S), aim: T.mark });
    if (no) { G.held = false; sim.emit(no, 'warn'); sim.set('storeRel', 'out'); }
    else if (q && q.went) { G.held = false; G.thumb = 30; G.left = true; sim.emit('The bombs have gone. Let go of STORE RELEASE.', 'good'); }
    else if (q && q.t !== null && q.t < -1) { G.held = false; sim.set('storeRel', 'out'); again(S, 'Too late for this run: the release point is behind you. You start the run again.'); }
  }
  if (G.thumb > 0) G.thumb = Math.max(0, G.thumb - real);
  tell(sim);
  fightTick(S, dt, real);
}

/* The decoy: the button has to stay in for a moment, and then one leaves. The sites fire at it by themselves */
const HOLDS = .8;
function decoyFrame(sim, dt, real) {
  const S = sim.S, G = S.g, was = S.strike.drawn;
  decoy.fly(S, dt, real, !owes(S));
  if (was === null && S.strike.drawn !== null) sim.emit('The sites are firing at the decoy.', 'good');
  if (G.held) {
    const no = whyDecoy(S); G.pressed += real;
    if (no) { G.held = false; sim.emit(no, 'warn'); sim.set('storeRel', 'out'); }
    else if (G.pressed >= HOLDS) { G.held = false; G.thumb = 30; decoy.leave(S, armed(S)[0]); sim.emit('The decoy has gone. Let go of STORE RELEASE.', 'good'); }
  }
  if (G.thumb > 0) G.thumb = Math.max(0, G.thumb - real);
}

/* where the weapon of an aimed drill would hit, in the dive: flying level it is miles under the glass, and a very long sum */
const look = S => { const q = S.sw.masterMode === 'ag' && diving(S) ? impact(S, Q(S).aimed) : null; S.g.hits = q && { n: q.n, e: q.e, u: q.u, slant: q.slant }; };
/* the gun: a squeeze is a burst, and an empty drum is filled again */
function shooting(sim, dt, real) {
  const S = sim.S, G = S.g, T = S.strike, F = S.fight.gun;
  const on = G.burst > 0 && !whyGun(S) && diving(S), M = on && sight(S);
  G.burst = Math.max(0, G.burst - dt * T.pace);
  /* fired at the diamond they fall short */
  const far = !!M && !!M.point && !M.close, at = far ? { x: M.point.x, y: M.point.y - SHORT } : null; if (far) G.early = true;
  strafe(S, dt, on, { kind: 'm61', rate: S.sw.gunRate === 'high' ? 100 : 67, rounds: DRUM, at, but: G.early ? { words: 'You fired from too far: the impact point was still a diamond.', near: 1e9 } : '' });
  if (F.fired >= DRUM && (G.empty += real) > 1.5) { G.empty = 0; F.fired = 0; sim.emit('The drum is empty. The trainer fills it again.', 'warn'); }
}

/* ---------------- what the steps ask ---------------- */
export const struck = S => find(S, TARGET).gone !== null;
/* it has left, and it will do */
export const good = S => struck(S) || S.strike.falling.some(f => f.over === null && f.end && f.fuze !== 'safe' && f.end.t >= f.arm && offFrom(find(S, TARGET), f.end.p[0], f.end.p[1], f.end.v) < KINDS[load_(S).kind].kill / 2);
export const diving = S => !!S.strike.run && (S.strike.run.leg === 'aim' || S.strike.run.leg === 'hold');
/* the pipper has run up to him */
export const onHim = S => { const m = aiming(S) && miss(S); return !!m && m.long > -90 && m.long < 120 && Math.abs(m.right) < 90; };
/* nothing to press yet: what the pipper does by itself */
export const untilOn = S => { const c = coming(S); if (c || good(S) || onHim(S)) return c; const m = miss(S); return !m ? '' : Math.abs(m.right) >= 90 ? 'Bring the bomb fall line on to the trucks.' : m.long <= -90 ? 'Wait: the impact point runs up to the trucks by itself.' : 'The impact point has gone past the trucks. Pull up: you come round again.'; };
export const aiming = S => diving(S) && S.strike.run.t > 2.5;
export const pipperUp = S => { const M = sight(S); return diving(S) && !!M && !!M.pipper && M.pipper.y > -10; };
export const lowerCue = S => { const t = timeToGo(S); return diving(S) && t !== null && t < CUE - .5; };
export const swept = S => S.sweep >= 54;
/* the rocket or gun mark is on him: by so much of the glass */
export function onMark(S) {
  if (!Q(S).aimed || !diving(S)) return false;
  const M = sight(S), g = him(S);
  return !!M && !!M.point && !!g && Math.hypot(M.point.x - g.x, M.point.y - g.y) < .15;
}
export const pointUp = S => { const M = diving(S) && sight(S); return !!M && !!M.point && M.point.y > -12; };
export const crossed = S => { const M = diving(S) && aiming(S) && sight(S); return !!M && !!M.point && M.close; };
/* the trigger is the next thing to press */
export const shootNow = S => crossed(S) && onMark(S);
/* what there is to wait for before it, '' when there is nothing */
export const untilCross = S => coming(S) || (crossed(S) ? '' : 'Wait: still a diamond, you are too far.');
export const untilShot = S => good(S) ? '' : coming(S) || (!crossed(S) ? 'Wait for the cross: still too far.' : onMark(S) ? '' : 'Bring the impact point on to the trucks.');
export const climbs = S => !!S.strike.run && (S.strike.run.leg === 'up' && S.air.pitch > 5 || ['away', 'back'].includes(S.strike.run.leg) || struck(S) && !diving(S));
/* where he is with the run, while that is not yours to change; '' while he aims */
export function coming(S) {
  if (struck(S) || owes(S, 'des')) return '';
  const T = S.strike, L = T.run && T.run.leg;
  if (falling(S)) return gun(S) ? 'The rounds are on their way.' : Q(S).aimed ? 'The rockets are on their way.' : 'The bombs are falling.';
  if (L === 'roll') return 'Rolling in.';
  if (L === 'up' || L === 'away' || L === 'back') return 'Pulled up. You come round for another run.';
  return L === 'aim' || L === 'hold' ? '' : 'You are flown in.';
}
/* the button that lets it go, for a step after the release that finds nothing that will do on its way: skipped, or missed */
export const shoot = S => good(S) ? '' : owes(S) || (coming(S) || (Q(S).aimed ? !shootNow(S) : Q(S).mode === 'tgt' ? !lowerCue(S) || S.g.held : !onHim(S)) ? '' : Q(S).aimed ? 'trigger' : 'storeRel');
export const after = S => Q(S).aimed ? struck(S) ? '' : untilShot(S) || (good(S) ? 'The rockets are on their way.' : '') : good(S) ? struck(S) ? '' : 'The bombs are falling.' : S.g.held ? 'Held. It lets go by itself.' : Q(S).mode === 'tgt' ? coming(S) || (lowerCue(S) ? '' : 'Wait for the lower solution cue.') : untilOn(S);
export const burns = S => { const o = find(S, TARGET); return o.gone !== null && o.gone > 2 && !falling(S); };

/* ---------------- what the steps of the decoy ask ---------------- */
/* the radars that the warning receiver hears: both are tracking you (398) */
export const emitters = S => tald(S) ? onAir(S).map(({ o, az, nm }) => ({ id: '6', az, rng: nm, lock: true, launch: false, sam: true })) : [];
export const released = S => decoy.gliding(S);
/* so many seconds of everything being right, or it has gone already */
export const calm = (S, k) => released(S) || S.g.calm > decoy.READ[k];
/* turned on to them, nearer than the trainer holds a decoy back at */
export const nosed = S => released(S) || decoy.onNose(S, 2);
export const untilNosed = (S, within) => released(S) || decoy.onNose(S, within) ? '' : `The emitters are ${aside(S)}.`;
/* the button, for a step after it that finds no decoy: skipped, or let go too early */
export const lets = S => released(S) ? '' : owes(S) || (untilNosed(S) || S.g.held ? '' : 'storeRel');
export const untilGone = S => released(S) ? '' : untilNosed(S) || (S.g.held ? 'Held. It goes by itself.' : '');
export const opened = S => released(S) && S.strike.decoy.t > 5;
export const drawn = S => S.strike.drawn !== null && S.strike.drawn > 5;
