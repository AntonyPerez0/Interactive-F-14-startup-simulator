/* ============================================================
   F-14B TOMCAT · THE FIGHT
   What hangs where, the gun sight, the seekers, the AWG-9 and what it has seen, and who is out there. Where a man is, is kept
   once, in S.fight.foes (kit/fight.js): the HUD, the VDI, the TID and its repeat on the HSD, the DDD, the warning scope, the
   lamps, the trigger and the window all read him from there, through `picture`. Not one of them has a range of its own.
   From Chuck's F-14B guide: the gun 400-404, the Sidewinder 405-408, the Sparrow 409-412, the Phoenix 413-426, the pilot's own
   radar modes 296-298, track while scan 284-294, the warning receiver 430-432, chaff and flares 433-437.

   S.bvr  null outside a drill, or
     contacts   what the radar knows of each of S.fight.foes, in the same order: { id, name, iff, tracked, prio, noAttack }
     sttLock    the id of the one a single target track is on; hooked: the RIO's hook
     pal        { m:'pal' | 'hi' | 'lo', t, x, y }: the pilot's switch has the antenna, and x, y is where it looks, degrees on the glass
     manual     CAGE/SEAM has put the gun sight in manual
     seam       seconds since CAGE/SEAM was pressed with a Sidewinder up, or null; sees: the id of the one the seeker is on, held: for how long
     tuned      seconds that he is locked and the steering T is inside the circle; seen: that the HSD has shown the back seat's picture
     load       station: 'sw' | 'sp' | 'ph'
     shown      seconds that the TID has shown the back seat all of them, in TWS; bumped: since NEXT LAUNCH moved the order; flew: seconds that a missile of yours has been on its way
     cm         chaff and flares left, and how much chaff has gone out since he shot; D: how far he has got, when he is the one who shoots
     play       which of PLAY flies it, burst: what is left of one press of the trigger
     course     the heading it all began on, wide: how far to the side of that each of the six is, nm; auto: seconds of TWS AUTO with nobody at its knobs
   ============================================================ */
import { DRUM } from './plans.js';
import { flag as groundFlag, hot as groundHot, dots as groundDots, emitters } from './strike.js';
import { fightTick, gunTick, turnsWith, closes, closure, glass, putOn, aim, launch, launchAt, dodge, bullet, timeTo, azOf, elOf, off180 } from '../kit/fight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
export const FT = 6076.12, MIL = .0573;                                      // feet to a mile, and a mil in degrees
export { DRUM };
/* The gun points a little above the datum line. How far is between two pictures of the guide: its 53 mils for the fixed pipper (400), and
   where the computed marks stand in nearly straight flight (402) */
const BORE = 2.5;
const alive = f => !!f && f.gone === null;

/* ---------------- who is out there, and what the radar knows of him ---------------- */
export const man = (S, id) => S.fight.foes[id - 1] || null;
/* all of them that still fly, as the displays want them: nm, degrees off the nose, height in thousands of feet */
export const picture = S => !S.bvr ? [] : S.bvr.contacts.flatMap((c, i) => { const f = S.fight.foes[i]; return alive(f) ? [{ ...c, rng: f.rng, az: azOf(S, f), el: elOf(S, f), alt: f.alt / 1000, kt: closure(S, f), dir: f.hdg - S.air.hdg }] : []; });
export const target = S => { const f = S.bvr && S.bvr.sttLock ? man(S, S.bvr.sttLock) : null; return alive(f) ? f : null; };
export const inbound = (S, id) => S.fight.shots.find(o => !o.at_me && !o.blind && o.foe === id - 1 && o.t < o.tof) || null;
/* the AWG-9 is up and transmits: at STBY it is warm and sees nobody */
export const looks = S => S.rio.wcsUp && S.sw.wcsMode === 'xmt';
/* and when it does not, why, and what to do about it */
const DARK = 'there is no power. Set L MASTER GEN and R MASTER GEN to NORM.';
const radarOff = S => !S.power ? DARK : S.sw.wcsMode !== 'xmt' ? `WCS is at ${S.sw.wcsMode.toUpperCase()}. Set it to XMT, on the right console in the back seat.` : S.sw.airSource !== 'both' ? 'it has no air to cool it. Set AIR SOURCE to BOTH ENG.' : 'it is coming back up, and that takes half a minute.';
export const downed = S => S.fight.foes.filter(f => f.gone !== null).length;

/* ---------------- what hangs where ---------------- the order they go in: the first of each is the guide's (405, 409, 413), then the other side */
const GOES = { sw: ['1A', '8A'], sp: ['1B', '8B'], ph: ['4', '5', '3', '6', '1B', '8B'] };
const LOAD = { '1A': 'sw', '1B': 'sp', 3: 'ph', 4: 'ph', 5: 'ph', 6: 'ph', '8B': 'sp', '8A': 'sw' };
/* feet right, up and forward of the eye */
const HUNG = { '1A': [-15, -3, -8], '1B': [-12, -5, -6], 3: [-3, -8, 2], 4: [-3, -8, -12], 5: [3, -8, -12], 6: [3, -8, 2], '8B': [12, -5, -6], '8A': [15, -3, -8] };
export const left = (S, k = S.sw.weaponSel) => (GOES[k] || []).filter(n => S.bvr && S.bvr.load[n] === k);
/* the windows on the armament panel: 0 empty or not ready, 1 ready, 2 the one that goes next */
export function flag(S, n) {
  if (S.strike) return groundFlag(S, n);
  const B = S.bvr, k = B && B.load[n];
  if (!k || !S.power || !(k === 'sw' ? S.sw.swCool === 'on' : B.prepped)) return 0;        // a Sidewinder shows ready at once, cooled or not (405)
  return k === S.sw.weaponSel && left(S)[0] === n && B.armed ? 2 : 1;
}

/* Seconds the missiles still need, 0 when they are ready or nobody has asked for them, and the words a step gives while it waits. Both are the
   guide's: two minutes of MSL PREP, and sixty seconds until a seeker is at its best. The clock's 4x and 16x are for that. */
const MSL_WARM = 120, SW_COOL = 60;
export const warming = S => S.bvr && S.sw.mslPrep === 'on' && !S.bvr.prepped ? MSL_WARM - S.bvr.prepT : 0;
export const cooling = S => S.bvr && S.sw.swCool === 'on' && !S.bvr.cooled ? SW_COOL - S.bvr.coolT : 0;
const toGo = s => { const n = Math.max(1, Math.ceil(s)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0') + ' to go'; };
export const warmText = S => warming(S) ? `Missiles warming: ${toGo(warming(S))}.` + (S.rate > 1 ? '' : ' Try 4× or 16×.') : '';
export const coolText = S => cooling(S) ? `Seekers cooling: ${toGo(cooling(S))}.` + (S.rate > 1 ? '' : ' Try 4×.') : '';

/* How near it is when a Phoenix goes active by itself, nm. The guide says only that it does, after a while (416): these are ours, and no step prints them */
const PITBULL = { small: 6, norm: 10, large: 13 };
/* seconds of flight for a range in nm. The Phoenix's is from the figures beside the targets in the guide's pictures (414, 418, 422) */
const TOF = { sw: r => 1.5 + 3 * r, sp: r => 2 + 2 * r, ph: r => Math.max(6, 2 * r) };
export const active = (S, o) => o.kind === 'aim54' && (!!o.now || o.rng0 * (o.tof - o.t) / o.tof <= PITBULL[S.sw.tgtSize]);

/* Longest and shortest shot in nm. The HUD, the VDI and the TID draw the launch zone from this, and the lights and the trigger go by it. */
const RANGE = { ph: [48, 1.5], sp: [23, .6], sw: [6, .2] };                   // read off the marks in the pictures of pages 407 to 414: they are no limits the guide states
/* In track while scan the shots in the picture of page 422 go out to 60 miles */
const SIXES = [60, 15];
export const shotRange = B => B.weapon === 'ph' && !B.sttLock ? SIXES : RANGE[B.weapon] || null;
/* as far as the pulse doppler modes see (276) */
export const SEES = 90;

/* ---------------- the gun ---------------- */
export const roundsLeft = S => Math.max(0, Math.ceil(DRUM - S.fight.gun.fired));
/* the counter works in tens, so a full drum of 676 shows as 680, and the HUD's figure is the hundreds of what the counter shows (372) */
export const counted = S => Math.ceil(roundsLeft(S) / 10) * 10;
/* everything it takes to fire: 400, steps 1, 2, 5 and 6 */
export const gunReady = S => !!S.bvr && S.power && S.sw.masterArm === 'on' && S.sw.masterMode === 'aa' && S.sw.weaponSel === 'gun' && S.sw.airSource === 'both';
export const gunHot = S => gunReady(S) && S.fight.gun.fired < DRUM;
export const mils = S => +S.sw.gunLead || 0;

/* ---------------- a Sidewinder's seeker ----------------
   Caged it looks along the datum line. SEAM lets it look round for 4.5 seconds; if it has found somebody by then it stays on him. */
const SEAM = 4.5, FOUND = 1.1;
const reach = (S, max, off) => picture(S).filter(c => c.rng <= max && Math.abs(c.az) <= off && !inbound(S, c.id)).sort((a, b) => a.rng - b.rng)[0] || null;
/* the nearest one in front of a weapon that is aimed with the nose: 20 degrees is what the guide has you line up to (406) */
export const ahead = S => !S.bvr ? null : S.bvr.weapon === 'sw' ? reach(S, RANGE.sw[0], S.sw.modeStp === 'norm' ? 20 : 1.5) : S.bvr.weapon === 'gun' ? reach(S, 1.5, 12) : null;
const seekerUp = S => !!S.bvr && S.power && S.bvr.weapon === 'sw' && S.bvr.cooled && left(S, 'sw').length > 0;
export const holds = S => seekerUp(S) && S.bvr.sees > 0;
/* SEAM LOCK: lit while the seeker is looking, and after that only if it has him. */
export const heldFor = (S, s) => holds(S) && S.bvr.held >= s;
export const seamLock = S => seekerUp(S) && (S.bvr.seam !== null && S.bvr.seam < SEAM || holds(S));
/* a growl while it looks about, a high tone when it is on somebody, and nothing once it is gone */
export const seekerTone = S => !seekerUp(S) || S.sw.masterArm !== 'on' || S.bvr.swFired ? null : holds(S) ? 'lock' : 'growl';

/* ---------------- where the HUD has its marks ----------------
   box: the diamond on the one the radar has locked. pipper: the big cross with a dot, for the gun; far: the diamond that is the 2000 ft
   mark, while there is no lock. sees: the big cross on the seeker. scan: the diamond that runs with the antenna while it looks for somebody. */
export function marks(S) {
  const M = { box: null, pipper: null, far: null, sees: null, scan: null, locked: false, tracking: false }, B = S.bvr, f = target(S), w = S.sw.weaponSel;
  if (S.strike) M.dots = groundDots(S);
  if (!B) return M;
  if (B.pal) M.scan = { x: B.pal.x, y: B.pal.y };
  if (w === 'gun' && B.manual) { M.pipper = { x: 0, y: mils(S) * MIL }; M.scan = null; return M; }          // no range and no lead, so nothing else either
  if (f) M.box = glass(S, f);
  if (w === 'gun') {
    if (f) { M.pipper = aim(S, f); M.tracking = true; }
    else { M.pipper = bullet(S, timeTo(1000)); if (!B.pal) M.far = bullet(S, timeTo(2000)); }
  } else if (w === 'sw') { const g = holds(S) ? glass(S, man(S, B.sees)) : { x: 0, y: 0 }, k = Math.min(1, B.held / .4); M.locked = holds(S) && k === 1; M.sees = { x: g.x * k, y: g.y * k }; }
  else if (f && (w === 'sp' || w === 'ph')) { M.sees = glass(S, f); M.locked = true; }
  return M;
}

/* ---------------- the steering T and the circle, on the VDI ----------------
   Both in the squares of 480 that the guide's pictures were measured on (408, 410, 414), from the middle. The T is where to fly, right and down;
   the circle is about as much of its widest as he is of the longest shot away. */
export const tee = (az, el) => ({ x: clamp(az * 14, -150, 150), y: -clamp(el * 14, -130, 130) });
export const circle = (rng, far) => Math.max(30, Math.min(200, 200 * rng / far));
export function steered(S) {
  const f = target(S), z = f && shotRange(S.bvr); if (!z) return false;
  const T = tee(azOf(S, f), elOf(S, f) - S.air.pitch); return Math.hypot(T.x, T.y) < circle(f.rng, z[0]) * .8;
}
/* degrees between the datum line and the one it is about: the locked one, or the first */
export const offNose = S => { const f = target(S) || S.fight.foes[0], g = glass(S, f); return Math.hypot(g.x, g.y); };
export const inRange = S => { const f = target(S), z = f && shotRange(S.bvr); return !!z && f.rng <= z[0] && f.rng >= z[1]; };

/* ---------------- the warning receiver ---------------- who can hurt you, and how far he has got: his radar is `search`, `track` or `launch` */
/* What the receiver says in the headset: the faster, the greater the danger (430). Beeps are for a drill in which somebody is after you */
export const warning = S => { if (!S.bvr || !S.bvr.D) return null; const T = threats(S); return T.some(t => t.launch) ? 'guides' : T.some(t => t.lock) ? 'tracks' : T.length && !S.bvr.D.beaten ? 'heard' : null; };
const SIGN = { mig29: '29', su27: '29', mig31: '31', mig21: '21', mig23: '23', f5: 'F5' };
/* `sam`: one on the ground */
export const threats = S => !S.power || S.sw.alr67Power !== 'on' ? [] : S.strike ? emitters(S) : S.fight.foes.filter(f => alive(f) && f.radar).map(f => ({ id: SIGN[f.type] || '29', az: azOf(S, f), rng: f.rng, lock: f.radar !== 'search', launch: f.radar === 'launch' }));

/* ---------------- who the trigger would send something at ---------------- */
const inTws = S => S.sw.radarMode === 'twsman' || S.sw.radarMode === 'twsauto';
/* Who the A/A LAUNCH button would shoot at this moment, or null. The button is lit while there is somebody: that is the jet's hot trigger. */
export function launchTarget(S) {
  const B = S.bvr;
  if (!B || !S.power || !looks(S) || !B.armed || !B.prepped || !left(S).length) return null;
  const all = picture(S), lock = all.find(c => c.id === B.sttLock) || null;
  if (B.weapon === 'sp') return lock && lock.rng <= RANGE.sp[0] && !inbound(S, lock.id) ? lock : null;
  if (B.weapon !== 'ph' || !lock && (B.lock || !inTws(S))) return null;
  const c = lock || all.find(k => k.prio === 1);
  return c && c.rng <= shotRange(B)[0] && !inbound(S, c.id) ? c : null;
}
/* The pilot's side of it, HOT TRIG. With the gun and with the Sidewinder it is lit in every picture, lock or not. His trigger wants the HUD in A/A, the
   button in the back seat does not */
export function hotTrigger(S) {
  if (S.strike) return groundHot(S);
  const B = S.bvr;
  if (!B || !S.power || !B.armed || !S.rioSeat && S.sw.masterMode !== 'aa') return false;
  return B.weapon === 'gun' ? gunHot(S) : B.weapon === 'sw' ? S.sw.swCool === 'on' && left(S, 'sw').length > 0 : !!launchTarget(S);
}

/* ---------------- what is still wrong ----------------
   The first switch that a step needs to be somewhere else, for `first`; '' when nothing is. HUD steps name the switches of that photo. */
const NEEDS = {
  gens: S => S.power ? '' : S.sw.masterGenL !== 'norm' ? 'masterGenL' : 'masterGenR',
  hud: S => S.sw.hudPower === 'on' ? '' : 'hudPower',
  arm: S => S.sw.masterArm === 'on' ? '' : 'hudArm', aa: S => S.sw.masterMode === 'aa' ? '' : 'masterMode',
  gun: S => S.sw.weaponSel === 'gun' ? '' : 'weaponSel', air: S => S.sw.airSource === 'both' ? '' : 'airSource', lead: S => S.sw.gunLead === '053' ? '' : 'gunLead',
  manual: S => S.bvr.manual ? '' : 'cageSeam',
  rtgs: S => S.bvr.manual ? 'weaponSel' : '',                                // choosing GUN afresh is what brings it back (402, step 5)
  cool: S => S.sw.swCool === 'on' ? '' : 'hudSwCool', tid: S => S.sw.hsdPower !== 'on' ? 'hsdPower' : S.sw.hsdMode === 'tid' ? '' : 'hsdMode', prep: S => S.sw.mslPrep === 'on' ? '' : 'hudMslPrep',
  sw: S => S.sw.weaponSel === 'sw' ? '' : 'weaponSel', sp: S => S.sw.weaponSel === 'sp' ? '' : 'weaponSel', ph: S => S.sw.weaponSel === 'ph' ? '' : 'weaponSel', norm: S => S.sw.modeStp === 'norm' ? '' : 'hudStp',
  vdi: S => S.sw.vdiPower !== 'on' ? 'vdiPower' : S.sw.vdiMode === 'norm' ? '' : 'vdiMode',
  /* for the defence: what it takes for the button on the stick to give chaff (436) */
  flaps: S => S.sw.flapsLever === 'up' ? '' : 'flapsLever', chaff: S => S.sw.flareMode !== 'pilot' ? '' : 'comms:jester',
  seam: S => holds(S) || seamLock(S) || cooling(S) ? '' : 'cageSeam',
  stt: S => target(S) || !S.rio.wcsUp || !S.fight.foes.some(alive) ? '' : 'comms:jester',
  lock: S => target(S) || !S.rio.wcsUp || S.bvr.pal && S.bvr.pal.m === 'pal' || !alive(S.fight.foes[0]) ? '' : 'tgtDes',
};
export function need(S, list) { if (!S.bvr) return ''; for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; } return ''; }
/* without its cooling the AWG-9 goes off, and it takes half a minute to come back */
export const radarText = S => S.rio.wcsUp || S.sw.airSource !== 'both' ? '' : `The radar is coming back up: ${Math.max(1, Math.ceil(30 - S.rio.wcsT))} s.`;
/* seconds that the sight has been up as the drill wants it, for the step that has it read */
export const readFor = (S, s) => S.bvr.calm >= s || S.bvr.on || downed(S) > 0;
/* the way for the weapon selector: out of manual means off GUN and back on it */
export const gunWay = S => S.sw.weaponSel === 'gun' ? 'OFF' : 'GUN';

/* what the gun steps ask: he is close, and the rounds would go through him. In manual that is the fixed cross on him */
const offCross = S => { const f = S.fight.foes[0], g = glass(S, f), p = S.bvr.manual ? marks(S).pipper : aim(S, f); return Math.hypot(g.x - p.x, g.y - p.y); };
const CLOSE = { gunm: 1100, gun: 1900, gunr: 1900 };
export const feet = S => Math.round(S.fight.foes[0].rng * FT / 100) * 100;
export const framed = S => { const f = S.fight.foes[0]; return !alive(f) || feet(S) <= CLOSE[S.bvr.play] && offCross(S) < .75; };
export const closing = S => framed(S) ? '' : S.bvr.play === 'gunr' && radarText(S) ? radarText(S) : alive(S.fight.foes[0]) && !S.bvr.on && gunReady(S) ? 'He turns gently. Stay behind him.' : feet(S) > CLOSE[S.bvr.play] ? `Closing: he is at ${feet(S).toLocaleString('en-US')} ft.` : 'Close enough. Now put him on the cross.';

/* ---------------- letting go ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
const NAME = { gun: 'the gun', sw: 'Sidewinder', sp: 'Sparrow', ph: 'Phoenix' }, big = s => s[0].toUpperCase() + s.slice(1);
const askFront = (S, them, you) => S.rioSeat ? them : you;

function squeeze(sim) {
  const S = sim.S, B = S.bvr;
  if (S.sw.masterMode !== 'aa') return no(sim, 'The gun does not fire: the HUD is not in A/A. Press A/A on the displays panel.');
  if (S.sw.airSource !== 'both') return no(sim, 'The gun does not fire: it needs bleed air. Set AIR SOURCE to BOTH ENG.');
  if (S.fight.gun.fired >= DRUM) return refill(sim);
  if (B.burst <= 0 && alive(S.fight.foes[0])) B.fired++;
  B.gunFired = true; B.burst = .9;                                           // a press is one burst, however short the click
  return true;
}
function refill(sim) { sim.S.fight.gun.fired = 0; return no(sim, 'The drum is empty: 676 rounds are under seven seconds. The trainer fills it again. Short bursts.'); }

function let_go(sim, k, c) {
  const S = sim.S, B = S.bvr, f = man(S, c.id), n = left(S, k)[0], belly = +n >= 3 && +n <= 6;
  const s = launch(S, { kind: { sw: 'aim9m', sp: 'aim7', ph: 'aim54' }[k], side: belly ? 0 : n[0] === '1' ? -1 : 1, off: HUNG[n], tof: TOF[k](f.rng), foe: f, ejected: k !== 'sw', loft: k === 'ph' && f.rng > 15 ? 6 : 0 });
  s.rng0 = f.rng; delete B.load[n]; B.fired++; B.sees = 0; B.held = 0; B.seam = null;
  return s;
}
const tooFar = (sim, c) => no(sim, `Out of range. ${c.name} is at ${Math.ceil(c.rng)} nm, and closing. Wait for ${sim.S.rioSeat ? 'the button to light' : 'HOT TRIG'}.`);

/* the trigger, or the RIO's launch button */
export function bvrLaunch(sim, by = 'trigger') {
  const S = sim.S, B = S.bvr, w = S.sw.weaponSel;
  if (!B) return;
  if (!S.power) return no(sim, 'Nothing happens: ' + DARK);
  if (S.sw.masterArm !== 'on') return no(sim, 'Nothing happens: MASTER ARM is not at ON.' + askFront(S, ' Ask the front seat for it.', ''));
  if (w === 'off') return no(sim, 'Nothing happens: no weapon is selected.' + askFront(S, ` Ask the front seat for ${NAME[B.drill]}.`, ` Cycle the weapon selector up to ${B.drill.toUpperCase()}.`));
  if (w !== B.drill) return no(sim, `${big(NAME[w])} is selected, and this drill is for ${NAME[B.drill]}. ` + askFront(S, 'Ask the front seat to select ', 'Turn the weapon selector to ') + B.drill.toUpperCase() + '.');
  if (w !== 'gun' && by === 'trigger' && S.sw.masterMode !== 'aa') return no(sim, 'Nothing leaves: the HUD is not in A/A. Press A/A on the displays panel.');
  if (w === 'gun') return by === 'button' ? no(sim, 'The gun fires with the pilot’s trigger, not with this button.') : squeeze(sim);
  if (w === 'sw') {
    if (!B.cooled) return no(sim, S.sw.swCool === 'on' ? 'The Sidewinder seeker is not cooled yet.' : 'SW COOL is off, so the seeker is not cooled.');
    const c = holds(S) ? picture(S).find(k => k.id === B.sees) : S.sw.modeStp === 'brsit' ? ahead(S) : null;
    if (!c) return no(sim, ahead(S) ? 'The seeker is still caged. Press CAGE/SEAM, and wait for the high tone.' : 'Nobody the seeker can reach: get him inside 20 degrees of the nose first.');
    let_go(sim, 'sw', c); B.swFired = true; sim.emit('Fox 2.', 'good'); return true;
  }
  if (!B.prepped) return no(sim, S.sw.mslPrep === 'on' ? 'The missiles are still in prep. Wait ' + askFront(S, 'until a figure stands after PH on the TID.', 'for their windows to go white.') : 'MSL PREP is off, so the missiles are cold.' + askFront(S, ' Ask the front seat for it.', ''));
  if (!looks(S)) return no(sim, 'Nothing leaves without the radar: ' + radarOff(S));
  const all = picture(S), lock = all.find(c => c.id === B.sttLock) || null;
  if (w === 'sp') {
    if (!lock) return no(sim, 'A Sparrow needs a single target track. Ask Jester to lock him up.');
    if (inbound(S, lock.id)) return no(sim, 'One is on its way to him already.');
    if (lock.rng > RANGE.sp[0]) return tooFar(sim, lock);
    let_go(sim, 'sp', lock); B.spFired = true; sim.emit('Fox 1.', 'good'); return true;
  }
  if (!lock && B.lock) return no(sim, 'No single target track. Ask Jester to lock him up first.');
  if (!lock && !inTws(S)) return no(sim, 'The radar is not in TWS, so there is nobody to send it to. Press TWS AUTO first.');
  const c = lock || all.find(k => k.prio === 1);
  if (!c) return no(sim, 'No target: nobody has priority one.');
  if (inbound(S, c.id)) return no(sim, 'Already a missile on that one.');
  if (c.rng > shotRange(B)[0]) return tooFar(sim, c);
  let_go(sim, 'ph', c).now = S.sw.mslOptions === 'phact'; if (S.sw.radarMode === 'twsman') sim.set('radarMode', 'twsauto');        // PH ACT: active at once (416). A shot in TWS MAN puts the radar in TWS AUTO (293)
  sim.emit(`Fox 3 on ${c.name} at ${c.rng.toFixed(0)} nm.`, 'good'); return true;
}

/* What Jester is asked for he only does if he can, or he says 'locked' and the lock is gone again */
export function canLock(sim) {
  const S = sim.S; if (!S.bvr) return true;
  return !looks(S) ? no(sim, 'Jester cannot do it, the radar is down: ' + radarOff(S)) : S.fight.foes.some(alive) || no(sim, 'Nobody is left out there for Jester to find.');
}

/* CAGE/SEAM on the throttle: the sight to manual with the gun up, the seeker let loose with a Sidewinder up */
export function cage(sim) {
  const S = sim.S, B = S.bvr; if (!B) return;
  if (S.sw.weaponSel === 'gun') { if (B.manual) no(sim, 'The gun sight is in manual already. For the computed sight take the weapon selector off GUN, and back to GUN.'); B.manual = true; return; }
  if (S.sw.weaponSel !== 'sw') return no(sim, 'This button is for the gun and the Sidewinder. Neither is selected.');
  if (!B.cooled) return no(sim, S.sw.swCool === 'on' ? 'The seeker is not cooled yet.' : 'The seeker is warm: SW COOL is off.');
  if (S.sw.modeStp !== 'norm') return no(sim, 'MODE/STP is at BRSIT, so the seeker stays on the datum line. Press it to NORM.');
  if (B.seam === null && !B.sees) B.seam = 0;                                // it is looking, or has him: nothing to start again
}
/* the Target Designate Switch, on the left wall by the throttles: up and down are the upright searches, forward is PAL (297, 298) */
export function designateSwitch(sim, to) {
  const S = sim.S, B = S.bvr; if (!B || to === 'centre') return;
  if (S.sw.masterMode === 'ag') return no(sim, 'In A/G this switch moves the ground designator. Press A/A on the displays panel.');
  if (!looks(S)) return no(sim, 'The radar is down, so there is nothing to point: ' + radarOff(S));
  if (target(S)) return;                                                     // it has him: nothing to look for
  B.pal = { m: { fwd: 'pal', up: 'hi', down: 'lo' }[to], t: 0, x: 0, y: 0 };
}
/* Where the antenna looks, on the glass, and how far it can lock somebody. PAL: eight bars, 20 degrees to each side, 15 miles.
   The upright ones: 5 degrees wide, 15 to 55 up, or 15 down to 25 up, 5 miles. */
const PALBAR = 1.2;                                                           // seconds to a bar
function look(p) {
  if (p.m === 'pal') { const n = Math.floor(p.t / PALBAR), k = p.t / PALBAR - n; return { x: (n % 2 ? -1 : 1) * (2 * k - 1) * 20, y: 5.6 - 1.6 * (n % 8), w: 3, h: 1, far: 15 }; }
  const a = p.t * 2.4; return { x: 2.5 * Math.cos(a), y: (p.m === 'hi' ? 35 : 5) - 20 * Math.sin(a), w: 2.6, h: 2.5, far: 5 };
}
function search(sim, r) {
  const S = sim.S, B = S.bvr, p = B.pal; if (!p) return;
  if (!looks(S) || S.sw.masterMode === 'ag') { B.pal = null; return; }
  p.t += r; const q = look(p); p.x = q.x; p.y = q.y;
  if (p.t < 1.4) return;                                                     // it is seen looking first
  const i = S.fight.foes.findIndex(f => { if (!alive(f) || f.rng > q.far) return false; const g = glass(S, f); return Math.abs(g.x - q.x) < q.w && Math.abs(g.y - q.y) < q.h; });
  if (i < 0) return;
  B.was = isStt(S) ? B.was : S.sw.radarMode; B.sttLock = i + 1; B.pal = null; sim.set('radarMode', 'pulsestt');
}

/* ---------------- the RIO's hands on a track ---------------- */
export function bvrHook(sim, id) {
  const B = sim.S.bvr, c = B && B.contacts.find(x => x.id === id);
  if (!c || !c.tracked) return;
  B.hooked = B.hooked === id ? null : id;
  // the lever reads the hooked track, so designating the next one is always a fresh move
  sim.S.sw.designate = B.hooked ? c.iff : 'unknown';
}
export function bvrDesignate(sim, iff) {
  const B = sim.S.bvr; if (!B) return;
  const c = B.contacts.find(x => x.id === B.hooked);
  if (!c) return no(sim, 'Hook a track first.');
  c.iff = iff; sim.emit(c.name + ' designated ' + iff + '.', 'radio');
}
export function bvrNoAttack(sim) {
  const B = sim.S.bvr; if (!B) return;
  const c = B.contacts.find(x => x.id === B.hooked);
  if (!c) return no(sim, 'Hook a track first.');
  c.noAttack = !c.noAttack;
  sim.emit(c.name + (c.noAttack ? ' set DO NOT ATTACK, out of the priority list.' : ' back in the priority list.'), 'radio');
}
export function nextLaunch(sim) {
  const B = sim.S.bvr, c = B && B.contacts.find(x => x.id === B.hooked);
  if (!c) return no(sim, 'Hook a track first.');
  if (c.prio == null) return sim.emit(c.name + ' is not in the priority list. Hook another track.', 'radio');
  B.bump = c.id; B.bumped = 0; sim.emit('Priority moved to the hooked track.', 'radio');
}

/* ---------------- who is out there ----------------
   `at` is range, degrees off the nose and height for the long shots, or x, y on the glass for the gun. `rate` is how fast the range really
   runs down, in knots: nose to nose the two of you eat sixteen miles a minute, which leaves no time to read a step, so the drill runs
   slower. What the displays show as closing rate is worked out from how fast he and you fly. They stop coming at `least`: nobody is ever
   too late to shoot. */
const him = (o = {}) => ({ type: 'mig29', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, radar: null, gone: null, ...o });
/* Six of them, where they are in the picture of page 421 once the two minutes of missile preparation are over; the fifth a degree further out, so that
   nobody's line goes through his seconds */
const SIX = [[61, -5, 12], [63, 8.6, 13], [70.5, -1.6, 11], [74.5, 5.3, 12], [75.5, -13.4, 4], [80, -5, 13]];
export const SCENES = {
  six: { play: 'six', rate: 420, least: 41, scale: '100', v: 460, sign: 'hostile', load: { '1B': 'ph', '8B': 'ph' }, at: SIX.map(a => [...a, 'mig21']) },
  /* one of them, at 39 miles when the missiles are ready, as on page 414. No nearer than this: he is a little lower than you, so the nearer he is the lower the
     T hangs, and the smaller is the circle that it has to be in */
  phoenix: { play: 'head', least: 24, scale: '100', v: 460, sign: 'hostile', at: [[50, 24, 27, 'mig29']] },
  /* he is the one who shoots */
  defend: { play: 'defend', scale: '50', v: 480, at: [[23, 5, 21, 'mig29']] },
  /* he comes slowly while the missiles warm */
  sparrow: { play: 'head', least: 8, scale: '50', v: 460, sign: 'hostile', at: [[23.5, -23, 29, 'mig29']] },
  /* from here on you are behind him */
  sidewinder: { play: 'tail', scale: '25', glass: [[-24, .8, 2.7]] }, nine: { play: 'tailr', scale: '25', glass: [[-10.6, -.6, 3.3]] },
  gunm: { play: 'gunm', scale: '25', glass: [[-3, 1.4, .95]] }, gun: { play: 'gun', scale: '25', glass: [[3, 1, .95]] }, gunr: { play: 'gunr', scale: '25', glass: [[6, 1.2, 1.35]] },
};
const HIGH = { ias: 320, alt: 28000, aoa: 8 }, FLIES = { six: HIGH, head: HIGH, defend: { ias: 370, alt: 20000, aoa: 6 } }, GUNS = { ias: 400, alt: 15000, aoa: 5.2 };
export const airOf = k => ({ hdg: 90, ...(FLIES[SCENES[k].play] || GUNS) });

const NAMES = [1, 2, 3, 4, 5, 6].map(n => 'Bandit ' + n);
/* `drill` is the weapon it is about, and `lock` is for one that is shot from a single target track only. */
export function begin(S, k, drill, lock) {
  const Q = SCENES[k], a = S.air;
  a.tas = a.ias * (1 + a.alt * 2e-5); a.pitch = a.aoa * .9 - 3;
  S.fight.foes = Q.at ? Q.at.map(([rng, az, alt, type]) => him({ type, rng, brg: a.hdg + az, alt: alt * 1000, v: Q.v, hdg: a.hdg + 180 + (Q.play === 'six' ? 0 : az), radar: Q.play === 'six' ? null : 'search' }))
    : Q.glass.map(([x, y, rng]) => { const f = him({ rng, hdg: a.hdg, alt: a.alt, v: a.tas - 60 }); putOn(S, f, x, y); return f; });
  Object.assign(S.fight, { trigger: 'trigger', bore: BORE, chase: false });
  S.bvr = {
    armed: false, prepT: 0, prepped: false, coolT: 0, cooled: false, weapon: 'off', load: { ...LOAD, ...(Q.load || {}) },
    contacts: S.fight.foes.map((f, i) => ({ id: i + 1, name: NAMES[i], iff: Q.sign || 'unknown', tracked: false, prio: null, noAttack: false })),
    hooked: null, fired: 0, sttLock: null, tidBlind: false, seam: null, sees: 0, held: 0, tuned: 0, seen: 0, shown: 0, bumped: 0, flew: 0, cm: { chaff: 40, flare: 60, out: 0 }, D: Q.play === 'defend' ? { t: 0, on: false, beaten: false, back: 0 } : null, first: S.fight.foes.map(f => f.rng), course: a.hdg, wide: S.fight.foes.map(f => f.rng * Math.sin((f.brg - a.hdg) * RAD)), auto: 0, turned: 0, pal: null, manual: false, burst: 0, empty: 0, on: false, calm: 0,
    play: Q.play, scene: k, rate: Q.rate || 60, least: Q.least || .15, flown: 0, steady: false, drill, lock, was: 'rws', home: { ias: a.ias, alt: a.alt, aoa: a.aoa },
  };
}

/* ---------------- how it is flown ---------------- `bank` is held, and with it the heading comes round at the rate it does; pulling takes angle of attack */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air, h = S.bvr.home, pull = 1 / Math.max(.3, Math.cos(a.bank * RAD)) - 1;
  a.to = { ias: h.ias, alt: h.alt, aoa: h.aoa + 2 * pull, ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas || a.ias) * r;
}
const DOG = {
  /* he does not know that you are there. The cross is fixed and gives no lead, so this is the shot it is good for */
  gunm: { hold: .15, wait: .8, set: S => S.bvr.manual && S.sw.gunLead === '053', bank: -6, at: [-3, 1.4], aim: S => marks(S).pipper },
  /* at first he only turns gently, `calm` seconds of it: the marks stand apart as on page 402, and there is time to read them. Then he breaks, and
     you follow him round */
  gun: { hold: .19, wait: .85, calm: 16, set: S => !S.bvr.manual, bank: -58, at: [-1.2, .4], aim: (S, f) => aim(S, f) },
  gunr: { hold: .19, wait: 1.1, calm: 16, set: S => !!target(S) && !S.bvr.manual, bank: -58, at: [6, 1.2], aim: (S, f) => aim(S, f) },
};
const SIDE = .5;                                                              // the sine of 30 degrees
const PLAY = {
  dog(S, f, r) {
    const B = S.bvr, D = DOG[B.play], up = alive(f) && gunReady(S) && D.set(S); if (up) B.calm += r; if (up && B.calm >= (D.calm || 0)) B.on = true;
    const near = B.on && alive(f) && gunReady(S), dog = near && Math.abs(D.bank) > 20; S.fight.chase = near;
    fly(S, r, near ? D.bank : up ? -45 : 0, dog ? { ias: 390 } : {});
    if (!alive(f)) { f.rng = Math.max(.12, f.rng - S.air.tas / 3600 * r * .2); return; }
    f.burner = dog;
    if (!near) { closes(S, f, r, { hold: D.wait, kt: 60 }); f.v = S.air.tas - (f.rng > D.wait ? 60 : 0); turnsWith(S, f, r, { x: D.at[0], y: D.at[1], rate: 1.1, wobble: .12 }); return; }
    const kt = Math.min(dog ? 230 : 160, Math.max(0, f.rng - D.hold) * 1500 + 5), a = D.aim(S, f);
    f.v = S.air.tas - kt; closes(S, f, r, { hold: D.hold, kt }); turnsWith(S, f, r, { x: a.x, y: a.y, rate: 2.2, wobble: .2 });
  },
  /* Six, for the back seat. The front seat holds the heading, turns to one that is locked, and comes back to the heading once nobody is: the others would be outside
     the scan. They come slowly and keep their formation, no nearer than in the guide's picture; with a missile on its way everybody closes as fast as the
     scopes say. Their courses are parallel, as on pages 421 and 422, so that they do not run into one knot. Only one that would get too far to the side turns in. */
  six(S, r) {
    const B = S.bvr, c = !B.steady && picture(S).find(k => k.id === B.sttLock), F = S.fight.foes, shot = F.some((f, n) => inbound(S, n + 1)), was = F[0].rng;
    const stay = isStt(S) || B.steady && picture(S).every(k => inbound(S, k.id) || Math.abs(k.az) < 38);
    fly(S, r, c ? clamp(c.az * 5, -45, 45) : stay ? 0 : clamp(off180(B.course - S.air.hdg) * 5, -45, 45));
    F.forEach((f, i) => { if (!alive(f)) return; const q = B.wide[i] / f.rng, far = Math.abs(q) > SIDE; if (!far) f.brg = B.course + Math.asin(q) / RAD; f.hdg += clamp(off180((far ? f.brg : B.course) + 180 - f.hdg), -8 * r, 8 * r); closes(S, f, r, { hold: Math.min(f.rng, inbound(S, i + 1) ? 1 : (shot ? 20 : B.least) + B.first[i] - B.first[0]), kt: shot ? closure(S, f) : B.rate }); });
    B.flown += Math.max(0, was - F[0].rng) * .55;
  },
  /* A Sparrow or one Phoenix, nose to nose. He is off to one side; once Jester has him the nose comes round to him, without a hurry, and that takes the T into the
     circle. With one on its way the two of you close as fast as the HUD says. */
  head(S, r) {
    const B = S.bvr, c = !B.steady && picture(S).find(k => k.id === B.sttLock), shot = S.fight.foes.some((f, n) => inbound(S, n + 1)), was = S.fight.foes[0].rng;
    fly(S, r, c ? clamp(c.az * 5, -30, 30) : 0);
    S.fight.foes.forEach(f => {
      if (!alive(f)) { f.rng = Math.max(2.2, f.rng - S.air.tas / 3600 * r); return; }
      f.hdg = f.brg + 180; closes(S, f, r, { hold: shot ? 1 : Math.min(f.rng, B.least), kt: shot ? closure(S, f) : c ? 360 : 320 });
    });
    B.flown += Math.max(0, was - S.fight.foes[0].rng) * .55;
  },
  /* He shoots first. His clock starts when the button on the stick is set for chaff. You are flown: when his missile is on its way, away from him
     until he is abeam, and back in when it is over. A hit is told, and he shoots again. */
  defend(S, r, sim) {
    const B = S.bvr, D = B.D, f = S.fight.foes[0], rel = azOf(S, f);
    if (!D.on && !need(S, 'gens flaps chaff')) D.on = true;
    if (D.on) D.t += r;
    if (D.on && !D.beaten && f.radar === 'search' && D.t > 12) f.radar = 'track';
    if (!D.beaten && f.radar === 'track' && D.t > 21) { f.radar = 'launch'; B.cm.out = 0; launchAt(S, f, { kind: 'aim120', tof: 38 }); }      // an R-77: the kit has no shape of its own for it
    const s = f.radar === 'launch' ? S.fight.shots.filter(o => o.at_me).at(-1) : null, says = s ? dodge(S, s, { decoys: B.cm.out, need: CHAFF, beam: 22 }) : null;
    if (says === 'beaten') { f.radar = 'search'; D.beaten = true; D.t = 0; sim.emit('It has lost you. The missile goes for the chaff and falls away behind.', 'good'); }
    if (says === 'hit') { sim.emit(offBeam(S) > 22 ? 'That one would have had you: he was never on your beam. He shoots again.' : 'That one would have had you: not enough chaff. He shoots again.', 'bad'); f.radar = 'track'; D.t = 16; }
    if (s && s.t > 3) D.turn = true;
    const back = D.beaten && D.t > 4, want = back ? 0 : D.turn ? 90 : null, miss = want === null ? 0 : off180(rel - want);
    fly(S, r, want === null ? 0 : clamp(miss * 4, -70, 70), want === null ? {} : { ias: 400 });
    if (D.beaten) D.back = Math.abs(rel) < 8 ? D.back + r : 0;
    f.hdg = f.brg + 180 + (D.beaten ? 40 : 0); closes(S, f, r, { hold: 11.5, kt: Math.abs(rel) > 60 ? 380 : 800 });
  },
  /* Behind him with a Sidewinder. `set` is when it is time to bring the nose round: without the radar as soon as the missile is up, with it once
     the seeker has him too. Until then he stays where he is on the glass. */
  tail(S, r) {
    const B = S.bvr, f = S.fight.foes[0], radar = B.play === 'tailr', on = inbound(S, 1);
    if (!alive(f)) { fly(S, r); f.rng = Math.max(.6, f.rng - S.air.tas / 3600 * r * .6); return; }
    if (S.sw.weaponSel === 'sw' && B.armed && S.sw.swCool === 'on' && S.sw.modeStp === 'norm' && (!radar || target(S) && heldFor(S, 1))) B.on = true;
    const turn = B.on && !on && (B.turned += r) < (radar ? 14 : 17), hold = on ? .8 : B.on ? radar ? 1.7 : 1.3 : radar ? 2.9 : 2.4, kt = on ? 110 : B.on ? 240 : 70;
    fly(S, r, turn ? -30 : 0);
    f.v = S.air.tas - (f.rng > hold ? kt : 0); closes(S, f, r, { hold, kt });
    turnsWith(S, f, r, { x: B.on ? .8 : radar ? -10.6 : -24, y: B.on ? -1 : -.6, rate: radar ? 1 : 1.7, wobble: .12 });
  },
};

/* ---------------- chaff and flares ----------------
   With the flaps up the DLC Engage button on the stick lets them go: flares at PILOT, chaff at NORM or MULT (436). How many a press gives the guide does
   not say: here it is one, and CHAFF of them, with him abeam, are enough. */
const CHAFF = 3;
export function decoy(sim) {
  const S = sim.S, B = S.bvr;
  if (S.sw.flapsLever !== 'up') return sim.set('dlc', S.sw.dlc === 'on' ? 'off' : 'on');                 // flaps down, and it is the DLC's
  if (!S.power) return no(sim, 'Nothing comes out: there is no power.');
  if (S.sw.ale39Mode === 'off') return no(sim, 'Nothing comes out: the ALE-39 in the back seat is OFF.');
  if (!B) return;
  const c = B.cm, k = S.sw.flareMode === 'pilot' ? 'flare' : 'chaff';
  if (!c[k]) { c[k] = k === 'chaff' ? 40 : 60; no(sim, `No ${k} left. The trainer loads new ones.`); }
  c[k]--; if (k === 'chaff') return void (c.out++);
  no(sim, 'That was a flare: FLARE MODE is at PILOT. Against a radar missile you want chaff. Ask Jester for FLARE MODE NORM.');
}
/* how far he is from exactly abeam, degrees */
const offBeam = S => Math.abs(90 - Math.abs(azOf(S, S.fight.foes[0])));
export const abeam = S => offBeam(S) < 14;
export const missileAt = S => S.fight.shots.some(s => s.at_me && !s.beat && !s.there);

/* ---------------- a moment of it ---------------- */
/* NAV MODE at GND ALIGN or CVA has the alignment page on the TID, and not the tactical one; off or at CAT it is on its way there */
export const onPage = S => ['ins', 'ahrs', 'imu'].includes(S.sw.navMode);
export const isStt = S => S.sw.radarMode === 'pdstt' || S.sw.radarMode === 'pulsestt';
function stores(sim, dt, r) {
  const S = sim.S, B = S.bvr;
  B.armed = S.sw.masterArm === 'on';
  if (B.weapon !== S.sw.weaponSel) { B.weapon = S.sw.weaponSel; B.seam = null; B.sees = 0; B.manual = false; }        // the computed sight comes up with the gun, by itself
  /* MSL PREP warms the radar missiles, two minutes of it; their windows go white when it is done */
  if (S.sw.mslPrep !== 'on') { B.prepT = 0; B.prepped = false; }
  else if (!B.prepped && (B.prepT += dt) >= MSL_WARM) { B.prepped = true; sim.emit('Missile prep complete: ' + askFront(S, 'a figure stands after PH on the TID.', 'their windows are white.'), 'good'); }
  if (S.sw.swCool !== 'on') { B.coolT = 0; B.cooled = false; B.seam = null; B.sees = 0; }
  else if (!B.cooled && (B.coolT += dt) >= SW_COOL) { B.cooled = true; sim.emit('Sidewinder seekers cooled.', 'good'); }
  if (B.seam !== null) { B.seam += r; if (!B.sees && B.seam > FOUND && B.seam < SEAM) { const c = ahead(S); if (c) B.sees = c.id; } if (B.seam >= SEAM) B.seam = null; }
  if (S.sw.modeStp !== 'norm') { B.seam = null; B.sees = 0; }                // BRSIT holds it on the datum line
  if (B.sees) { const f = man(S, B.sees), g = alive(f) && glass(S, f); if (!g || Math.hypot(g.x, g.y) > 40) B.sees = 0; }                   // it follows him to 40 degrees (405)
  B.held = holds(S) ? B.held + r : 0;
  B.tuned = steered(S) && !need(S, 'gens aa vdi') ? B.tuned + r : 0;       // the T is read off the VDI
  B.seen = S.sw.hsdMode === 'tid' && !need(S, 'gens tid') ? B.seen + r : 0;
  if (B.play === 'tailr' && target(S)) B.calm += r;
  B.shown = inTws(S) && looks(S) && onPage(S) && S.sw.tidRange === '100' && picture(S).some(c => c.tracked) ? B.shown + r : B.shown;
  if (B.bump) B.bumped += r;
  B.flew = S.fight.foes.some((f, i) => inbound(S, i + 1)) ? B.flew + r : 0;
}
/* TWS knows two patterns, 20 degrees with 4 bars and 40 with 2: any other is changed to one of them (285). And as long as a Phoenix is in the air
   there is no TWS MAN (293). In TWS AUTO the knobs are yours for 8 seconds and then the computer takes the pattern that sees more of them (293). It asks
   only when somebody is outside the narrow one: the pictures of pages 421 and 422 have the wide one with all six well inside. */
const beyond = S => picture(S).filter(c => !inbound(S, c.id) && Math.abs(c.az) > +S.sw.azScan);
/* somebody still to be shot at is outside the scan, and nobody inside it */
export const unseen = S => !!S.bvr && beyond(S).length > 0 && !S.bvr.contacts.some(c => c.prio);
function scan(sim, r) {
  const S = sim.S, B = S.bvr, w = S.sw, was = B.scan || [w.azScan, w.elBars];
  if (inTws(S) && !(w.azScan === '20' && w.elBars === '4') && !(w.azScan === '40' && w.elBars === '2')) {
    const wide = w.elBars !== was[1] ? +w.elBars < 4 : +w.azScan >= 40;
    sim.set('azScan', wide ? '40' : '20'); sim.set('elBars', wide ? '2' : '4');
  }
  B.auto = w.radarMode === 'twsauto' && looks(S) && w.azScan === was[0] && w.elBars === was[1] ? B.auto + r : 0;
  if (B.auto > 8 && w.azScan === '20' && beyond(S).length) { sim.set('azScan', '40'); sim.set('elBars', '2'); sim.emit('TWS AUTO takes the wide scan, 40° and 2 bars: somebody was outside the narrow one.', 'radio'); }
  B.scan = [w.azScan, w.elBars];
  if (w.radarMode === 'twsman' && S.fight.shots.some(s => s.kind === 'aim54' && !s.at_me && !s.blind && s.t < s.tof)) { sim.set('radarMode', 'twsauto'); no(sim, 'No TWS MAN while a Phoenix is in the air: the radar stays in TWS AUTO.'); }
}
/* What the radar has. A track that nothing holds drops. */
function radar(sim, r) {
  const S = sim.S, B = S.bvr;
  search(sim, r); scan(sim, r);
  const mode = S.sw.radarMode, az = +S.sw.azScan, all = picture(S);
  /* PD and pulse search put their returns on the DDD, in the back seat: tracks exist, the TID simply will not draw them */
  B.tidBlind = mode === 'pdsrch' || mode === 'pulsesrch';
  if (!isStt(S)) {
    if (B.sttLock) { if (target(S)) sim.emit(S.rioSeat ? 'Single target track dropped.' : 'The lock is gone. ' + (B.drill === 'gun' || B.drill === 'sw' ? 'Target Designate Switch FORWARD finds him again.' : 'Ask Jester to lock him up again.'), 'warn'); B.sttLock = null; }
    /* a narrow, shallow scan will not hold a spread formation */
    const wide = az >= 20 || +S.sw.elBars >= 4 || mode === 'twsauto';
    B.contacts.forEach(c => { const p = all.find(k => k.id === c.id); c.tracked = !!p && looks(S) && (wide && p.rng < SEES && Math.abs(p.az) <= az || inTws(S) && !!inbound(S, c.id)); });      // TWS carries on one that a missile is on its way to (293)
  } else if (!looks(S)) {
    if (target(S) || !B.sttLock) sim.emit((B.sttLock ? 'The lock is gone, and the radar with it: ' : 'No lock, the radar is down: ') + radarOff(S), 'warn');
    B.sttLock = null; sim.set('radarMode', B.was || 'rws'); return radar(sim, 0);
  } else {
    /* a single target track holds one and drops the rest of the picture: whoever is hooked, or the nearest */
    if (B.sttLock && !target(S)) { B.sttLock = null; sim.set('radarMode', B.was || 'rws'); return radar(sim, 0); }                  // he is down
    if (!B.sttLock) {
      const pick = all.find(c => c.id === B.hooked) || all.filter(c => c.rng < SEES).sort((a, b) => a.rng - b.rng)[0];
      if (pick) { B.sttLock = pick.id; B.steady = false; B.pal = null; sim.emit('Single target track on ' + pick.name + '.', 'radio'); }
    }
    B.contacts.forEach(c => { c.tracked = c.id === B.sttLock; });
  }
  if (!isStt(S)) B.was = S.sw.radarMode;
  if (B.hooked && !B.contacts[B.hooked - 1].tracked) B.hooked = null;
  /* who is shot at first: hostile or unknown, nearest first, and nobody who has a missile on him or is not to be attacked. So pressing
     launch again goes on to the next, which is what makes the six shooter work */
  const free = B.contacts.filter(c => c.tracked && !c.noAttack && c.iff !== 'friendly' && !inbound(S, c.id)).sort((a, b) => man(S, a.id).rng - man(S, b.id).rng);
  const h = free.find(c => c.id === B.bump), list = h && free.length > 1 ? [h, ...free.filter(c => c !== h)] : free;
  B.contacts.forEach(c => { c.prio = null; }); list.forEach((c, i) => { c.prio = i + 1; });
}
/* A Sparrow goes where your radar says he is, all the way, and so does a Phoenix until it is active: from a single target track, or from TWS, which
   carries a track on for two minutes unseen (293). Without either it is lost. */
function guide(sim, r) {
  const S = sim.S, lost = [];
  for (const s of S.fight.shots) {
    const ph = s.kind === 'aim54';
    if (s.kind !== 'aim7' && !ph || s.at_me || s.blind || s.t >= s.tof || !alive(S.fight.foes[s.foe]) || active(S, s)) continue;
    s.dark = S.bvr.sttLock === s.foe + 1 || ph && inTws(S) && looks(S) ? 0 : (s.dark || 0) + r;
    if (s.dark > (ph ? 4 : 1.5)) { s.blind = true; s.hit = false; lost.push(s); }
  }
  if (!lost.length) return;
  const n = lost.length, ph = lost[0].kind === 'aim54', back = S.rioSeat ? 'TWS AUTO again, and shoot again.' : 'Lock him again and shoot again.';
  sim.emit(n > 1 ? `Your radar let go of them before the missiles were active, so ${n} of them fly on blind and miss. ${back}`
    : (ph ? 'Your radar let go of him before the missile was active' : 'The lock went before the missile got there') + ', so it flies on blind and misses. ' + back, 'bad');
}
/* out of them, and somebody still flies with nothing on its way to him: the trainer hangs new ones on */
function rearm(sim) {
  const S = sim.S, B = S.bvr, k = B.drill;
  if (!GOES[k] || left(S, k).length || S.fight.shots.some(o => !o.at_me && !o.blind && o.t < o.tof) || !S.fight.foes.some(alive)) return;
  const L = { ...LOAD, ...(SCENES[B.scene].load || {}) }; for (const n of GOES[k]) if (L[n] === k) B.load[n] = k;
  no(sim, `No ${NAME[k]} left. The trainer gives you new ones.`);
}
export function bvrTick(sim, dt, real) {
  const S = sim.S, B = S.bvr; if (!B) return;
  const dog = !!DOG[B.play], r = dog || B.D ? real : dt, f = S.fight.foes[0];        // the clock's 4x and 16x are for the long way in, not for a gunfight
  if (!(r > 0)) return;
  stores(sim, dt, real);
  if (dog) PLAY.dog(S, f, r); else (/^tail/.test(B.play) ? PLAY.tail : PLAY[B.play])(S, r, sim);
  radar(sim, r);
  const fires = B.burst > 0 && gunHot(S); B.burst = Math.max(0, B.burst - r);
  gunTick(S, S.fight.foes.find(alive), r, fires, { rate: S.sw.gunRate === 'high' ? 100 : 67, rounds: DRUM, need: 18 });
  if (B.drill === 'gun' && S.fight.gun.fired >= DRUM && alive(f) && (B.empty += r) > 1.5) { B.empty = 0; refill(sim); }
  guide(sim, r); rearm(sim); fightTick(S, dt, r);
}
