/* ============================================================
   F-4E PHANTOM II · THE FIGHT
   The radar, the optical sight, the gun, the Sidewinders, the Sparrows and the dispensers, and who is out there. The sight, both scopes, the
   warning scope, the lamps and the window only read what is kept here, and all of them read the same man in S.fight.
   What each switch does is from Chuck's F-4E guide: the radar 295-355, the weapon panel 431-435, the gun 642-662, the Sidewinder
   664-680, the Sparrow 682-719, the dispensers 723-748. What the guide leaves open and is ours is marked (ours).

   S.r    the radar: cage (the CAGE button's mode: 5 miles, straight ahead), caa (the tall search by itself), who (the one it is
          locked on, -1 for nobody), scan (how long he has been in that search)
   S.w    the stores, in the order they go: the Sparrows by station, the Sidewinders by their HEAT light, counted from the left.
          `at` is the Sidewinder whose turn it is, `held`: its seeker is uncaged and follows him by itself
   S.cm   chaff and flares: what is left, `out` the chaff since the missile that is coming was fired, `by` who presses, you ('manual') or
          'jester', and `q` what a program has still to let go of, in seconds
   S.tac  how far the drill has got: which of them is flown is S.air.scene
   0/0 on the glass is the radar boresight line, where a caged sight stands. There is no pitch ladder in this jet.
   ============================================================ */
import { waitFor } from '../kit/systems.js';
import { fightTick, gunTick, launchAt, dodge, turnsWith, closes, closure, glass, putOn, bullet, timeTo, launch, azOf, elOf, aspect, off180 } from '../kit/fight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, FT = 6076.12;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 50) / 50;
export const GUN = 639;
/* The gun line. Guide page 648: level, behind him, the pipper for 1000 ft stands 1.1 degrees under the boresight line, and gravity
   is only a tenth of that. So the rounds start a degree below it. */
export const BORE = -1;
const SPARROWS = [4, 6, 3, 7];                                              // left forward, right forward, left rear, right rear
/* The four HEAT lights are station 2 left and right, station 8 left and right. They go left outboard, right outboard, left inboard, right inboard */
const NINES = [1, 4, 2, 3];
/* where each hangs: feet right, up and forward of the eye */
const RAIL = { 1: [-8.6, -6.2, -5], 2: [-5.4, -6.2, -5], 3: [5.4, -6.2, -5], 4: [8.6, -6.2, -5] };
const HUNG = { 4: [-3, -6.5, 4], 6: [3, -6.5, 4], 3: [-3, -6.5, -12], 7: [3, -6.5, -12] };

export const arms = () => ({
  r: { cage: false, caa: false, who: -1, scan: 0, t: 0, was: 'rkts' },
  w: { spar: [...SPARROWS], heat: [...NINES], at: 1, held: false },
  cm: { ch: 60, fl: 30, out: 0, by: 'manual', q: [], next: 0 },
  tac: { burst: 0, t: 0, on: false, mid: 0, read: 0, empty: 0, won: 0, turn: false, beep: '', at: -9 },
});

/* ---------------- the radar ---------------- */
export const radarOn = S => S.gen && ['stby', 'opr', 'emer'].includes(S.sw.wRdrPwr);
/* warm, and transmitting */
export const radarUp = S => radarOn(S) && S.tm.radar.ok && S.sw.wRdrPwr !== 'stby';
const alive = f => !!f && f.gone === null;
const flies = f => alive(f) && f.type !== 'sa2';                             // the launcher is on the ground, and nothing in this jet's radar or seekers looks for it
export const him = S => S.fight.foes[0] || null;
export const target = S => S.fight.foes[S.r.who] || null;
export const locked = S => alive(target(S));
export const isDown = S => { const f = him(S); return !!f && f.gone !== null; };
/* how far the scopes go: CAGE makes it five miles */
export const scopeRange = S => S.r.cage ? 5 : +S.sw.wRange;
/* he is a little above: the antenna has to be pointed at him, which JESTER does by himself */
export const contact = S => S.sw.wElev === 'up' && S.sw.wRdrMode !== 'tv' && S.sw.wGain !== 'low';
const half = S => ['bnar', 'ppinar'].includes(S.sw.wDisplay) ? 25 : 60;
/* in the ordinary search: is there anything of him on the scope? */
export const painted = S => { const f = him(S); return radarUp(S) && flies(f) && contact(S) && f.rng <= +S.sw.wRange && Math.abs(azOf(S, f)) <= half(S); };
/* The tall search of the auto acquisition button: 15 degrees wide, and the pinky switch moves it 15 to the side. It locks what is
   between 9 degrees under the horizon and 45 over it, inside five miles. Guide page 655. */
const SIDE = { gun: -15, heat: 0, radar: 15 };
export const scanAt = S => SIDE[S.sw.pinky];
const inScan = (S, f) => flies(f) && f.rng <= 5 && Math.abs(azOf(S, f) - scanAt(S)) < 7.5 && elOf(S, f) > -9 && elOf(S, f) < 45;
const ahead = (S, f) => { if (!flies(f) || f.rng > 5) return false; const g = glass(S, f); return Math.hypot(g.x, g.y) < 5; };
export const tuned = S => S.power && S.tm.tune.ok && S.sw.rdrMsl !== 'off';
/* a RDR light for each that hangs there and is tuned */
export const sparrow = (S, n) => tuned(S) && S.w.spar.includes(n);

/* ---------------- what the missiles can do ---------------- (ours: the guide has no figures. The strobes on its pages 676 and 710 stand about there)
   the furthest and the nearest shot, how far one goes that he cannot run away from, how many degrees off the boresight line the seeker feels him, and the seconds it takes */
const MSL = {
  radar: { max: 12.6, sure: 4, min: .6, tof: r => 1.2 + 1.35 * r },
  heat: { max: 2.6, sure: .05, min: .05, rim: 2.2, tof: r => 1.5 + 3.1 * r },
};
const msl = S => MSL[S.sw.pinky] || null;
/* TV and ARM give the trigger to the Mavericks and the Shrikes. CAGE takes it back: guide page 671 */
const elsewhere = S => !S.r.cage && ['tv', 'arm'].includes(S.sw.wpnSel);
/* IN RANGE and SHOOT stay dark for whatever the trigger would refuse */
export const inRange = S => { const f = target(S), q = msl(S); return S.power && !!q && alive(f) && f.rng <= q.max && f.rng > q.min && S.sw.masterArm === 'arm' && !elsewhere(S) && (S.sw.pinky === 'heat' ? heatUp(S) : S.w.spar.length > 0); };
/* The circle, in units of the scope's sheet: too far, or with the gun, it is as small as it gets. And the dot, in the same units off its middle: how far you still have to turn.
   A Sidewinder looks along the boresight line, so for that one it is off the nose, and the rim is where the seeker still feels him */
export const circle = S => { const f = target(S), q = msl(S); return !alive(f) ? 0 : !q || f.rng > q.max ? 20 : S.sw.pinky === 'heat' ? 48 : 92 * clamp(1.45 - f.rng / 22, .3, 1); };
export const aimDot = S => { const f = target(S); if (!alive(f)) return { x: 0, y: 0 }; const g = S.sw.pinky === 'radar' ? { x: azOf(S, f), y: elOf(S, f) } : glass(S, f), k = S.sw.pinky === 'heat' ? 48 / MSL.heat.rim : 15; return { x: clamp(g.x * k, -150, 150), y: clamp(g.y * k, -150, 150) }; };
export const dotIn = S => { const a = aimDot(S); return locked(S) && Math.hypot(a.x, a.y) < circle(S); };
export const canShoot = S => inRange(S) && dotIn(S) && (S.sw.pinky === 'heat' || S.tm.gate.ok && tuned(S) && S.sw.rdrMsl === 'cwon');
/* the one that is on its way to him */
const inbound = (S, kind) => S.fight.shots.find(o => o.kind === kind && !o.at_me && !o.blind && o.t < o.tof) || null;
export const flying = S => inbound(S, 'aim7');

/* ---------------- the Sidewinder's seeker ----------------
   It looks along the boresight line, where the reticle stands. Nobody there: a low growl. On his heat: a high tone. Uncaged on him it follows him by itself,
   and the tone shifts. The radar has no part in it. Nothing of it is on the glass or the scope. Guide pages 664-668 */
const LOOSE = 18;                                                           // (ours) how far off the line an uncaged one can follow him
export const heatUp = S => S.power && S.gear < 1 && S.sw.pinky === 'heat' && S.w.heat.length > 0;
export const hears = S => { const f = him(S); if (!heatUp(S) || !flies(f) || f.rng > MSL.heat.max) return false; const g = glass(S, f); return Math.hypot(g.x, g.y) < (S.w.held ? LOOSE : MSL.heat.rim); };
/* In the defence drill the headset has the warning receiver in it: what it said last, for as long as it takes to say */
export const tone = S => S.air.scene === 'defend' ? (S.tac.beep && listening(S) && S.fight.now - S.tac.at < 1.7 ? S.tac.beep : null) : !S.fight.foes.length || !heatUp(S) ? null : !hears(S) ? 'growl' : S.w.held ? 'held' : 'lock';
export const heatLt = (S, n) => S.power && S.gear < 1 && S.w.heat.length > 0 && S.w.at === n;
export const nine = S => inbound(S, 'aim9m');
/* it is on its way, or he is down */
export const loosed = S => !!nine(S) || isDown(S);

/* ---------------- the optical sight ---------------- */
export const sightOn = S => S.power && ['cage', 'ag', 'aa'].includes(S.sw.sightMode) && S.sw.sightShutter === 'open';
/* the CAGE button, held, stands it still on the boresight line */
export const stiff = S => S.sw.cageBtn === 'in';
export const leads = S => S.sw.sightMode === 'aa' && S.sw.pinky === 'gun' && !stiff(S);
/* With the gun it is where the rounds are: at 1000 ft without a lock, at his range with one, up to 4000. With a missile it stands still. */
export function reticle(S) {
  if (!leads(S)) return { x: 0, y: 0 };
  const f = target(S), ft = alive(f) ? clamp(f.rng * FT, 300, 4000) : 1000;
  return bullet(S, timeTo(ft));
}
/* The range bar: how far round, clockwise from the top, its edge has got. It starts at the bottom and climbs the right side: 1000 ft
   there and 1000 for every 30 degrees with the gun, 3000 with a missile. null without a lock */
export function rangeBar(S) {
  const f = target(S); if (!alive(f) || S.sw.sightMode !== 'aa') return null;
  const unit = S.sw.pinky === 'gun' ? 1000 : 3000;
  return clamp(180 - 30 * (f.rng * FT - unit) / unit, 14.5, 179.5);
}
export function marks(S) {
  const M = { box: null, pipper: null, sees: null, locked: false, tracking: false };
  if (sightOn(S)) M.pipper = reticle(S);
  M.tracking = !!M.pipper && leads(S) && locked(S) && target(S).rng * FT > 300 && target(S).rng * FT < 4000;
  return M;
}
/* the pipper is on him, and his wings fill the inner ring: a MiG-21 at 1000 ft */
const offPip = (S, f) => { const a = reticle(S), g = glass(S, f); return Math.hypot(a.x - g.x, a.y - g.y); };
export const framed = S => { const f = him(S); return !!f && (f.gone !== null || sightOn(S) && f.rng * FT < 1100 && offPip(S, f) < .7); };
/* "2300 ft": for a man with a radar on him, or his own eye */
export const feet = S => Math.round(him(S).rng * FT / 100) * 100 + ' ft';

/* ---------------- the gun ---------------- */
const gunSel = S => S.sw.gunSta === 'on' && S.sw.dlvry === 'off' && !elsewhere(S);
export const gunHot = S => S.power && S.sw.pinky === 'gun' && gunSel(S) && S.sw.masterArm === 'arm' && S.fight.gun.fired < GUN;

/* ---------------- what is still wrong ----------------
   The first switch that a step needs to be somewhere else, for `first` in the sheet; '' when nothing is. */
const engines = S => { for (const k of ['L', 'R']) for (const id of ['master', 'boost', 'throttle']) if (['off', 'check'].includes(S.sw[id + k])) return id + k; return S.sw.genL !== 'on' ? 'genL' : S.sw.genR !== 'on' ? 'genR' : ''; };
/* Every switch is right and there is still no generator: the engines take half a minute to wind up again. Nothing that needs current may be asked for until then */
const waking = S => !S.gen && !engines(S);
/* The trainer turns on to him only once the search has been in the middle. It has not, and there has been no lock either: those steps were skipped */
export const never = S => !S.tac.mid && !locked(S) && !isDown(S);
/* The warning receiver's power button is in two photos. Each is named for itself, or after a Skip the one would be put back to where the other must not be */
const listener = w => w.fRwrPwr !== 'on' ? 'fRwrPwr' : w.rwrPwr !== 'on' ? 'rwrPwr' : '';
const NEEDS = {
  pow: S => S.gen ? '' : engines(S),
  gun: S => S.sw.pinky === 'gun' ? '' : 'pinky', heat: S => S.sw.pinky !== 'heat' ? 'pinky' : S.sw.gear === 'down' ? 'gear' : '',      // no HEAT light with the wheels down
  rdr: S => S.sw.pinky === 'radar' ? '' : 'pinky',
  sta: S => S.sw.gunSta === 'on' ? '' : 'gunSta', wpn: S => elsewhere(S) ? 'wpnSel' : '', dlv: S => S.sw.dlvry === 'off' ? '' : 'dlvry',
  arm: S => S.sw.fArm === 'arm' ? '' : 'fArm',
  cw: S => S.sw.fRdrMsl === 'cwon' ? '' : 'fRdrMsl', inl: S => S.sw.fIntlk === 'in' ? '' : 'fIntlk',
  aa: S => S.sw.fSight === 'aa' ? '' : 'fSight', open: S => S.sw.fShutter === 'open' ? '' : 'fShutter',
  scope: S => S.sw.dscgMode === 'radar' ? '' : 'dscgMode',
  cage: S => S.r.cage || isDown(S) ? '' : 'cageBtn',
  caa: S => S.r.caa || locked(S) || isDown(S) ? '' : !S.r.cage ? 'cageBtn' : S.gen ? 'nwsBtn' : '',
  rwr: S => listener(S.sw),
  mid: S => locked(S) || isDown(S) || S.sw.pinky === 'heat' ? '' : 'pinky',
  once: S => !never(S) || S.sw.pinky === 'heat' ? '' : 'pinky',
};
/* ---------------- a missile at you ---------------- */
export const listening = S => S.power && S.sw.rwrPwr === 'on' && S.tm.rwr.ok;
/* What it takes for chaff to come out, from either seat, and for the scope to show why: the first thing that is wrong, or ''. `by`: who presses */
function guard(S, by) {
  const w = S.sw;
  if (!S.gen) return engines(S);
  if (listener(w)) return listener(w);
  if (w.flareSel === 'flares') return 'flareSel';
  if (w.wChaff === 'off' || by && S.cm.by !== by) return 'comms:pilot';
  if (w.flapLever === 'outdown') return 'flapLever';
  return S.sb > .02 && w.speedBrake !== 'in' ? 'speedBrake' : '';
}
export const chaffAt = S => S.sw.wChaff, flareAt = S => S.sw.wFlare;
export const incoming = S => S.fight.shots.find(o => o.at_me && !o.beat && !o.there) || null;
/* he is on the scope, and has been long enough to be seen */
export const sees2 = S => !!him(S).radar && listening(S) && S.tac.t > 4;
/* how far round the scope the 2 has gone: at your side */
export const aside = S => Math.abs(azOf(S, him(S))) > 72;
export const beaten = (S, n = 1) => S.tac.won >= n;
/* `by` has the button, `n` of them are to be beaten. With one on its way and JESTER dispensing it is left to him: he beats it, and that counts */
const hisOwn = S => !!incoming(S) && S.cm.by === 'jester' && !guard(S);
/* and with enough out for this one it is as good as beaten, whoever pressed */
const enough = S => !!incoming(S) && S.cm.out >= LOAD;
const care = (S, by, n = 1) => beaten(S, n) || enough(S) || by === 'manual' && hisOwn(S) ? '' : guard(S, by);
/* the switch is right and they are still on their way in: nothing comes out yet */
const folding = S => S.sb > .02 && S.sw.speedBrake === 'in' ? 'The speed brakes are coming in.' : S.flaps > .05 && S.sw.flapLever !== 'outdown' ? 'The flaps are coming up.' : '';
/* the button, as long as it is wanted */
const press = S => care(S, 'manual') || (incoming(S) && !beaten(S) && !hisOwn(S) && S.gen && !folding(S) ? 'dispBtn' : '');
export const quiet = S => beaten(S) ? '' : hisOwn(S) ? 'JESTER has the button and is dispensing. Leave this one to him.' : incoming(S) ? folding(S) : him(S).radar ? S.fight.shots.some(o => o.at_me) ? 'Nothing on its way now. It will shoot again.' : 'So far it only looks.' : 'The scope is still quiet.';
export const appears = S => sees2(S) || beaten(S) ? '' : him(S).radar ? 'There: the green 2 in the diamond.' : 'Nothing yet.';
export const turning = S => aside(S) || beaten(S) ? '' : quiet(S) || (S.cm.out ? 'Turning.' : '');
export const helped = S => beaten(S, 2) ? '' : !incoming(S) ? 'JESTER has the button now. The next one is coming.' : S.cm.by !== 'jester' ? 'Enough chaff is out for this one.' : folding(S) || (S.cm.out ? `JESTER is on the button: ${S.cm.out} chaff so far.` : 'It is on its way to you.');
function need(S, list) { for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; } return ''; }
/* why there is no lock yet, for a step that waits for one */
export const looking = S => locked(S) || isDown(S) ? '' : S.r.scan > 0 ? 'He is in the search. The lock comes by itself.' : S.sw.pinky === 'heat' ? 'The radar sweeps up and down in front of you. Turning on to him.'
  : `The radar looks 15° to the ${S.sw.pinky === 'gun' ? 'left' : 'right'} now. Turning until he is there.`;
export const chasing = S => framed(S) ? '' : him(S).rng * FT < 1100 ? 'Nearly. Bring the pipper on to him.' : locked(S) ? `Closing: ${feet(S)}. You want 1000.` : 'Closing. His wings have to reach both sides of the inner ring.';
/* the trigger is asked for once he is near, also when he has got away in the meantime */
export const reach = S => isDown(S) || him(S).rng * FT < 2000 ? '' : chasing(S);
export const hunting = S => loosed(S) || hears(S) ? '' : him(S).rng > MSL.heat.max ? `Low growl: he is too far to feel. Closing.` : 'Low growl: it feels nothing yet. Turning the reticle on to him.';
export const lining = S => loosed(S) || canShoot(S) ? '' : !locked(S) ? looking(S) : !dotIn(S) ? 'The dot is outside the circle: turning on to him.' : `Closing: ${feet(S)}. His mark has to sink under the upper bar.`;
export const nineIn = S => { const s = nine(S); return s ? 'On its way.' : ''; };
/* for the Sparrow, and the back seat */
export const closing = S => fired(S) || !locked(S) || canShoot(S) ? '' : !inRange(S) ? `Closing: ${him(S).rng.toFixed(1)} nm.` : !S.tm.gate.ok ? 'Counting.' : dotIn(S) ? '' : 'The dot is outside the circle: turning on to it.';
export const steering = S => fired(S) || !locked(S) || dotIn(S) ? '' : 'Turning towards the dot. It comes to the middle as he comes to your nose.';
export const toHit = S => { const s = flying(S); return s ? `Sparrow on its way: ${Math.max(1, Math.ceil(s.tof - s.t))} s to go.` : ''; };
export const fired = S => !!flying(S) || isDown(S);
const needLock = S => locked(S) || isDown(S) || !S.gen ? '' : S.r.cage && him(S).rng > 5 ? 'wpnSel' : 'comms:pilot';
/* The trigger is asked for inside ten miles, as the guide advises. Whoever shoots before that, with SHOOT lit, has shot all the same */
export const near = S => fired(S) || canShoot(S) && him(S).rng <= 10;
export const nearing = S => closing(S) || (near(S) ? '' : `In range. Closing to 10: ${him(S).rng.toFixed(1)} nm.`);
/* the pilot's Sparrow: his own switches, then JESTER's lock. Nothing once one is on its way */
const PILOT = 'pow scope wpn rdr cw inl arm aa open';
const spar = (S, list = PILOT) => fired(S) ? '' : need(S, list) || needLock(S);
/* the cursor stands on him, or there is more than that */
export const focused = S => S.sw.wSlew === 'target' && painted(S) || locked(S) || isDown(S);
/* in the back seat: everything a lock takes, and the lock */
function needBack(S) {
  const w = S.sw; if (isDown(S)) return '';
  /* also with a lock: without power it is gone in a moment, and a Skip would have the knob put back to where it was left */
  if (!['opr', 'emer'].includes(w.wRdrPwr)) return 'wRdrPwr';
  if (locked(S)) return '';
  if (w.wDscg !== 'rdr') return 'wDscg'; if (w.wRdrMode === 'tv') return 'wRdrMode'; if (!['bwide', 'bnar'].includes(w.wDisplay)) return 'wDisplay';
  if (+w.wRange > 50 || him(S).rng > +w.wRange) return 'wRange'; if (w.wGain === 'low') return 'wGain'; if (w.wElev !== 'up') return 'wElev';
  return w.wSlew !== 'target' ? 'wSlew' : 'wTrig';
}
/* A Sparrow is wanted: he is still flying and none is on its way. What it takes to shoot, or '' */
const again = S => spar(S) || (!fired(S) && canShoot(S) ? 'trigger' : '');
/* with one on its way the lock has to stay, so a lost one is wanted back at once */
const keep = S => isDown(S) ? '' : flying(S) ? need(S, 'scope') || needLock(S) : again(S);

/* ---------------- what a step asks for first ----------------
   By name, for the sheet. A step has three uses for its list: `ask` is its `first`, `set` is in its `when`, so that it does not tick with a switch wrong, and
   `says` is its `wait`, which keeps quiet while a switch is asked for, or the card would say "wait" and hide what there is to do. */
const upTo = (over, list, more) => S => over(S) ? '' : need(S, list) || (more ? more(S) : '');
const BARS = 'pow scope wpn heat arm open aa caa', EAR = 'pow wpn heat arm open aa', LEAD = 'pow sta dlv wpn arm open aa caa once', SIGHT = 'pow gun sta wpn dlv arm aa open';
const loose = S => hears(S) ? 'trigger' : '', gunBack = S => locked(S) ? need(S, 'gun') : '';
/* He is to burn, and the step with the trigger was skipped: it is still the trigger, once he is near enough */
const burst = S => reach(S) ? '' : 'trigger';
const ASK = {
  pow: S => need(S, 'pow'), rwr: S => need(S, 'pow rwr'), open: S => need(S, 'open'), scope: S => need(S, 'scope'),
  gun: upTo(isDown, SIGHT), gunShot: upTo(isDown, SIGHT, burst),
  cage: upTo(isDown, 'pow scope cage'), caa: upTo(isDown, 'pow scope caa'), mid: upTo(isDown, 'pow scope caa mid'), bar: upTo(isDown, LEAD), lead: upTo(isDown, LEAD, gunBack), leadShot: upTo(isDown, LEAD, S => gunBack(S) || (locked(S) ? burst(S) : '')),
  light: upTo(loosed, 'pow wpn heat arm'), ear: upTo(loosed, EAR), earShot: upTo(loosed, EAR, loose),
  cage9: upTo(loosed, 'pow scope cage'), caa9: upTo(loosed, 'pow scope heat caa'), bars: upTo(loosed, BARS), barsShot: upTo(loosed, BARS, loose),
  tune: upTo(S => S.tm.tune.ok, 'pow cw'), focus: upTo(fired, 'pow scope', S => S.r.cage ? 'wpnSel' : ''), cursor: upTo(fired, 'pow scope', S => focused(S) || !S.gen ? '' : S.r.cage ? 'wpnSel' : 'comms:pilot'),
  lock: S => spar(S, 'pow scope'), spar: S => spar(S), keep,
  back: needBack, tell: S => needBack(S) || (!fired(S) && canShoot(S) ? 'comms:pilot' : ''),
  hand: S => care(S, 'manual'), button: S => care(S, 'manual'), jester: S => care(S, 'jester', 2), press, turn: S => S.cm.out ? care(S, 'manual') : press(S),
};
export const ask = (S, name) => ASK[name](S), set = (S, name) => !ask(S, name);
/* The warning receiver tests itself for nine seconds each time it gets its power back, and shows nothing until then. Only the button is not kept waiting, with one on its way */
const HEARD = ['hand', 'button', 'turn', 'press', 'jester'];
const deaf = (S, name) => HEARD.includes(name) && S.power && S.sw.rwrPwr === 'on' && !(name === 'button' && incoming(S)) ? waitFor(S, 'rwr', 'Testing') : '';
export const says = (S, name, words = '') => ask(S, name) ? '' : waking(S) ? 'The engines are winding up. The generators come back by themselves.' : deaf(S, name) || words;

/* ---------------- letting go ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
/* the radar has no current: said before anything about its own switches */
const dead = sim => !sim.S.gen && !no(sim, 'The radar is dead: no generator is on line.' + (engines(sim.S) ? '' : ' The engines are still winding up.'));
export function squeeze(sim) {
  const S = sim.S, p = S.sw.pinky;
  if (S.air.ias < 100) return no(sim, 'Nothing leaves the jet on the ground.');
  if (!S.power) return no(sim, 'No electricity, so the trigger does nothing.');
  if (p === 'heat') return nineAway(sim);
  if (p === 'radar') return sparrowAway(sim, false);
  if (S.sw.gunSta !== 'on') return no(sim, 'The gun is not selected: press the GUN station button on the left of the panel.');
  if (S.sw.dlvry !== 'off') return no(sim, 'The gun does not fire: the delivery mode knob has to be at OFF for anything air-to-air.');
  if (!gunSel(S)) return no(sim, `The gun does not fire: WPN SEL is at ${S.sw.wpnSel.toUpperCase()}. Any other place will do.`);
  if (S.sw.masterArm !== 'arm') return no(sim, 'The gun does not fire: MASTER ARM is at SAFE.');
  if (S.fight.gun.fired < GUN) S.tac.burst = 1.1;                          // a press is one burst, however short the click. An empty drum fills again by itself
}
function nineAway(sim) {
  const S = sim.S, f = him(S);
  if (S.sw.masterArm !== 'arm') return no(sim, 'Nothing leaves the jet: MASTER ARM is at SAFE.');
  if (elsewhere(S)) return no(sim, `Nothing leaves the jet: WPN SEL is at ${S.sw.wpnSel.toUpperCase()}. Any other place will do.`);
  if (S.gear === 1) return no(sim, 'No Sidewinder is ready: with the wheels down no HEAT light comes on. Gear lever to UP.');
  if (!S.w.heat.length) return no(sim, 'No Sidewinder is ready: no HEAT light is on.');
  if (!hears(S)) return no(sim, !flies(f) && !isDown(S) ? 'Only the low growl, so there is nobody for it to follow.' : isDown(S) ? 'He is down already.' : f.rng > MSL.heat.max ? 'Only the low growl: he is too far away. Wait for the high tone.' : 'Only the low growl, so it would follow nothing. Bring the reticle on to him and wait for the high tone.');
  const n = S.w.at;
  launch(S, { kind: 'aim9m', side: n < 3 ? -1 : 1, off: RAIL[n], tof: MSL.heat.tof(f.rng), foe: f });
  S.w.at = after(S, n); S.w.heat = S.w.heat.filter(k => k !== n); S.w.held = false; sim.emit('Fox two.', 'good');
}
/* whose turn it is after that one */
const after = (S, n) => { const L = NINES.filter(k => S.w.heat.includes(k) || k === n); return L[(L.indexOf(n) + 1) % L.length]; };
/* `other`: it is the pilot in front who shoots, for somebody in the back seat */
export function sparrowAway(sim, other) {
  const S = sim.S, f = target(S), who = other ? 'The pilot cannot shoot. ' : '';
  if (S.sw.masterArm !== 'arm') return no(sim, who + 'Nothing leaves the jet: MASTER ARM is at SAFE.');
  if (S.sw.pinky !== 'radar') return no(sim, who + 'The pinky switch is not at RADAR.');
  if (elsewhere(S)) return no(sim, who + `WPN SEL is at ${S.sw.wpnSel.toUpperCase()}. Any other place will do.`);
  if (!tuned(S) || S.sw.rdrMsl !== 'cwon') return no(sim, who + 'The Sparrows are not tuned. RDR MSL to CW ON, and wait for the RDR lights.');
  if (!alive(f)) return no(sim, who + 'No radar lock, so nothing for a Sparrow to follow.');
  if (!S.w.spar.length) return no(sim, who + 'All four Sparrows are on their way. Hold the lock.');
  const good = canShoot(S);
  if (!good && S.sw.intlk === 'in') return no(sim, who + (!S.tm.gate.ok ? 'Too soon after the lock: give the missile its two seconds.' : !inRange(S) ? `Too far, he is at ${f.rng.toFixed(0)} nm. Wait for IN RANGE.` : 'The dot is outside the circle. Turn towards it first.'));
  const n = S.w.spar.shift(), left = n === 4 || n === 3;
  launch(S, { kind: 'aim7', side: left ? -1 : 1, off: HUNG[n], ejected: true, tof: MSL.radar.tof(Math.min(MSL.radar.max, f.rng)), foe: f, hit: good }).blind = !good;
  if (good) sim.emit('Fox one.', 'good'); else sim.emit('Wasted. With INTLK at OUT it goes whatever the conditions, and there was no SHOOT light.', 'bad');
}

/* ---------------- the buttons ---------------- */
const drop = S => { S.r.who = -1; S.r.scan = 0; };
const inFront = sim => sim.S.air.scene === 'wso' && !no(sim, 'That button is the pilot\'s. Yours are on the antenna hand control.');
/* the pilot in front keeps his own switch where he needs it */
export function pinky(sim, to) { if (to !== 'radar' && inFront(sim)) sim.set('pinky', 'radar'); }
/* CAGE, on the throttle: the radar looks straight ahead to five miles, and the sight goes to A/A. Guide pages 653 and 654 */
export function cage(sim, to) {
  const S = sim.S; if (to !== 'in' || S.air.ias < 100 || inFront(sim)) return;
  if (locked(S) && S.sw.pinky !== 'gun') { drop(S); S.r.caa = false; sim.emit('CAGE breaks the lock with the pinky switch at HEAT or RADAR. At GUN it stays.', S.r.cage ? 'warn' : 'good'); }      // the first press is what the checklist wants
  S.r.cage = true; sim.set('sightMode', 'aa');
}
/* The button on the stick's foot. In cage mode it starts the search that locks by itself, and lets go of a man it has */
export function acquire(sim, to) {
  const S = sim.S; if (to !== 'in' || S.air.ias < 100 || inFront(sim)) return;            // on the ground it steers the nose wheel
  if (dead(sim)) return;
  if (!radarUp(S)) return no(sim, 'The radar is not at work. That is POWER to OPR, in the back seat.');
  if (!S.r.cage) return no(sim, 'It only searches by itself in cage mode: press CAGE on the throttle first.');
  drop(S); S.r.caa = true;
}
/* pinky UP: the next Sidewinder, and its HEAT light */
export function reject(sim, to) { const w = sim.S.w; if (to !== 'in' || !w.heat.length) return; w.at = after(sim.S, w.at); w.held = false; }
/* The air refueling release button lets the seeker off the boresight line. In DCS for as long as it is held down; here one press holds it until
   the missile has gone or he is lost, since nobody can hold two buttons down with one mouse */
export function uncage(sim, to) {
  const S = sim.S; if (to !== 'in' || S.air.ias < 100 || S.w.held) return;
  if (!S.power) return no(sim, 'No electricity, so there is no seeker to uncage.');
  if (S.gear === 1) return no(sim, 'This button uncages a Sidewinder, and with the wheels down none is ready. Gear lever to UP.');
  if (S.sw.pinky !== 'heat') return no(sim, 'This button uncages a Sidewinder, and the pinky switch is not at HEAT.');
  if (!S.w.heat.length) return no(sim, 'All four Sidewinders are on their way. There is none left to uncage.');
  if (!hears(S)) return no(sim, 'It feels nothing it could follow: that is the low growl. Bring the reticle on to him first.');
  S.w.held = true; sim.emit('The tone shifts: the seeker follows him by itself.', 'good');
}
/* cage mode is left with WPN SEL, into B or out of it. A lock stays */
export function selector(sim, to) { const R = sim.S.r; if (to === 'b' || R.was === 'b') R.cage = R.caa = false; R.was = to; }
/* JESTER keeps the radar set for the search, whatever has been done to it. False if it is not warm */
function searches(sim) {
  const S = sim.S, f = him(S);
  for (const [id, v] of [['wRdrPwr', 'opr'], ['wDscg', 'rdr'], ['wRdrMode', 'rdr'], ['wDisplay', S.sw.wDisplay === 'bnar' ? 'bnar' : 'bwide'], ['wGain', S.sw.wGain === 'low' ? 'mid' : S.sw.wGain], ['wElev', 'up'], ['wRange', alive(f) && f.rng < 25 ? '25' : '50']]) if (S.sw[id] !== v) sim.set(id, v);
  return radarUp(S);
}
/* with a student in the back seat there is no JESTER */
const mine = sim => sim.S.air.scene === 'wso' && !no(sim, 'You sit in the back now, so the radar is yours and not JESTER\'s.');
export const active = sim => { if (mine(sim)) return; sim.emit(searches(sim) ? 'JESTER has the radar at work.' : 'The radar is still warming up.', 'good'); };
/* the wheel's FOCUS TARGET: his cursor on the man, and no lock. */
export function focus(sim) {
  const S = sim.S, f = him(S);
  if (mine(sim) || dead(sim)) return;
  if (S.r.cage) return no(sim, 'JESTER can only pick somebody in the ordinary search. In cage mode he locks whoever is in front.');
  if (!searches(sim) || !painted(S)) return no(sim, 'JESTER has nobody on the scope to look at yet.');
  if (locked(S)) return no(sim, 'JESTER has him locked already.');
  sim.set('wSlew', 'target'); sim.emit(`JESTER has the cursor on him: ${where(S, f)}.`, 'good');
}
/* as the wheel has it: "1° R, 22 NM" */
const where = (S, f) => { const a = Math.round(azOf(S, f)); return `${Math.abs(a)}° ${a < 0 ? 'L' : 'R'}, ${Math.round(f.rng)} NM`; };
/* JESTER: in cage mode the nearest within five degrees of straight ahead, otherwise the one he watches. What he says is in systems.js,
   where tools/build-voices.py finds it. Gives back 'none' if there is nobody, 'locked', or nothing if it is said here */
export function jesterLock(sim) {
  const S = sim.S, f = him(S);
  if (locked(S) || mine(sim) || dead(sim)) return '';
  if (!searches(sim)) return 'none';
  if (S.r.cage && !ahead(S, f)) return no(sim, 'JESTER finds nobody within five degrees of the nose. Put him in the middle first.');
  if (!S.r.cage && !painted(S)) return 'none';
  sim.set('wSlew', 'target'); S.r.who = 0;
  if (S.sw.pinky === 'radar') return 'locked';
  sim.emit('JESTER has locked him.', 'good'); return '';
}
/* the back seat's action switch, second stop */
export function action(sim, to) {
  const S = sim.S;
  if (to !== 'in' || locked(S) || dead(sim)) return;
  if (isDown(S)) return no(sim, 'He is down already.');
  if (!radarUp(S)) return no(sim, 'The radar is not at work: POWER to OPR, once it is warm.');
  if (scopeRange(S) > 50) return no(sim, 'No automatic lock beyond the 50 mile setting.');
  if (S.sw.wDisplay.startsWith('ppi')) return no(sim, 'No automatic lock on a PPI display: DISPLAY to B.');
  if (!him(S)) return no(sim, 'There is nobody out there to lock.');
  if (!S.r.cage && !painted(S)) return no(sim, 'There is no return on the scope to lock. ' + (S.sw.wRdrMode === 'tv' ? 'MODE is at TV: put it to RDR.' : him(S).rng > +S.sw.wRange ? `RANGE shows only ${S.sw.wRange} miles, and he is further away.` : S.sw.wGain === 'low' ? 'The receiver gain is at LOW: turn it halfway up.' : S.sw.wElev !== 'up' ? 'The antenna looks level, and he is higher: elevation 5° up.' : 'He is outside the sweep: DISPLAY to B WIDE.'));
  if (S.r.cage ? !ahead(S, him(S)) : S.sw.wSlew !== 'target') return no(sim, 'Nothing there to lock: put the cursor on the return first.');
  S.r.who = 0; sim.emit('Locked.', 'good');
}
/* Chaff and flares. Guide page 724: nothing comes out with flaps or speed brakes out; at FLARES the switch gives one flare a press and no chaff.
   The knobs in the back say how many: SGL one, MULT a burst, PROG the lot, as the programmer is set on guide page 730. Seconds after the press */
const CHAFF = { off: [], sgl: [0], mult: [0, .3], prog: [0, .3, 3.3, 3.6] }, FLARE = { off: [], sgl: [0], prog: [0, 3] };
export function dispense(sim, to) {
  const S = sim.S, c = S.cm; if (to !== 'in') return;
  if (!S.power) return no(sim, 'No electricity, so nothing comes out.');
  if (S.sb > .02) return no(sim, 'Nothing comes out with the speed brakes out. Bring them in first.');
  if (S.flaps > .05 || S.sw.flapLever === 'outdown') return no(sim, 'Nothing comes out with the flaps down. Slats / flaps lever to NORM first.');
  const only = S.sw.flareSel === 'flares', ch = only ? [] : CHAFF[S.sw.wChaff], fl = only ? [0] : FLARE[S.sw.wFlare];
  if (!ch.length && !fl.length) return no(sim, 'Nothing comes out: the CHAFF and FLARE knobs in the back seat are both at OFF. JESTER sets them.');
  c.q = [...c.q, ...ch.map(t => ['ch', t]), ...fl.map(t => ['fl', t])].slice(-24);
}
function dispensers(sim, r) {
  const S = sim.S, c = S.cm; if (!c.q.length) return;
  for (const p of c.q) { if (p[1] <= 0 && c[p[0]] > 0) { c[p[0]]--; if (p[0] === 'ch') c.out++; } p[1] -= r; }
  c.q = c.q.filter(p => p[1] > -r);
  if (!c.ch || !c.fl) { sim.emit(`That was the last ${c.ch ? 'flare' : 'chaff'}. The trainer loads 60 chaff and 30 flares again.`, 'warn'); c.ch = 60; c.fl = 30; }
}
/* the wheel's SYSTEMS and CREW CONTRACT pages. Guide pages 746 to 748 */
const knob = (id, to, word) => sim => { if (mine(sim)) return; sim.set(id, to); sim.emit(`JESTER sets ${id === 'wChaff' ? 'CHAFF' : 'FLARE'} to ${word}.`, 'good'); };
const share = (by, says) => sim => { if (mine(sim)) return; sim.S.cm.by = by; sim.emit(says, 'good'); };
export const orders = {
  chaffOff: knob('wChaff', 'off', 'OFF'), chaffSgl: knob('wChaff', 'sgl', 'SGL'), chaffMult: knob('wChaff', 'mult', 'MULT'), chaffProg: knob('wChaff', 'prog', 'PROG'),
  flareOff: knob('wFlare', 'off', 'OFF'), flareSgl: knob('wFlare', 'sgl', 'SGL'), flareProg: knob('wFlare', 'prog', 'PROG'),
  cmCount(sim) { if (!mine(sim)) sim.emit(`JESTER counts ${sim.S.cm.ch} chaff and ${sim.S.cm.fl} flares.`, 'good'); },
  cmManual: share('manual', 'The dispense button is yours alone now.'),
  cmJester: share('jester', 'JESTER presses the button by himself from now on. Yours still works.'),
};

/* ---------------- what is on the radar scopes ----------------
   One radar, two scopes: `seat` is 'front' or 'rear'. Nothing at all is { on: 0 }. Angles in degrees, ranges in miles. */
const four = v => (v < 0 ? '-' : '0') + String(Math.min(999, Math.abs(Math.round(v)))).padStart(3, '0'), speed = v => v > 999 ? String(Math.round(v)) : four(v);
const wrap = v => ((Math.round(v) % 360) + 360) % 360;
/* what the ASPECT knob puts on the scope: closure in knots, his height in hundreds of feet, the angle he is seen at, his heading */
const number = (S, f) => ({ wide: speed(Math.round(closure(S, f) / 10) * 10), aft: speed(Math.round(closure(S, f) / 10) * 10), nose: four(f.alt / 100), fwd: four(180 - aspect(S, f)), tail: four(wrap(f.hdg)) })[S.sw.wAspect];
export function radarPicture(S, seat) {
  const mine = seat === 'rear' ? S.sw.wDscg === 'rdr' : S.sw.dscgMode === 'radar' && S.sw.wDscg !== 'off';
  if (!mine || !radarOn(S) || S.tm.radar.t < 30) return { on: 0 };
  const R = S.r, f = target(S), up = radarUp(S), range = scopeRange(S), lock = up && alive(f);
  const d = { on: 1, range, bank: Math.round(S.air.bank), pitch: Math.round(S.air.pitch), level: R.cage || S.sw.wStab === 'stabout' ? 0 : 1, elev: S.sw.wElev === 'up' ? 5 : 0, shape: !R.cage && S.sw.wDisplay.startsWith('ppi') ? 'ppi' : 'b',
    mode: !up ? 'standby' : lock ? 'lock' : R.caa ? 'caa' : R.cage ? 'cage' : 'search', noise: up && !R.cage ? { low: 0, mid: 1, high: 2 }[S.sw.wGain] : 0 };
  if (!up) return d;
  const q = him(S);
  if (d.mode === 'search') { const seen = painted(S), az = seen ? r1(azOf(S, q)) : 0; Object.assign(d, { half: half(S), sweep: Math.floor(S.t * 8) % 40, rng: seen ? r1(q.rng) : 0, az, cur: S.sw.wSlew === 'target' && seen ? [az, r1(q.rng)] : [6, r1(range * .5)] }); }
  else if (d.mode === 'cage') { const seen = ahead(S, q); d.elev = 0; Object.assign(d, { rng: seen ? r2(q.rng) : 0, az: 0, cur: [0, 2.9] }); }
  else if (d.mode === 'caa') { const n = Math.floor(R.t * 2.5) % 3, u = R.t * .6 % 2; Object.assign(d, { bar: scanAt(S) + (n - 1) * 5, elev: Math.round(-21 + 78 * (u < 1 ? u : 2 - u)) }); }
  else {
    const a = aimDot(S), s = flying(S), q = msl(S), marks = !q || S.sw.pinky === 'radar' && !tuned(S) ? null : s && S.sw.pinky === 'radar' ? [q.max, r2(clamp(s.t / s.tof, 0, 1) * f.rng)] : [q.max, q.sure];
    Object.assign(d, { elev: Math.round(elOf(S, f) - S.air.pitch), rng: r2(f.rng), az: r1(azOf(S, f)), dot: [Math.round(a.x), Math.round(a.y)], circle: Math.round(circle(S)), number: number(S, f), marks: marks && marks.filter(nm => nm <= range) });
  }
  return d;
}

/* ---------------- what is on the radar warning scope ---------------- the same in both seats
   `is`: 'fighter' (a MiG-21), 'sa2' or 'search'; `brg` round from the nose; `out` 0 middle, 1 rim; `guides`: it has a missile on its way, which puts a circle round it and
   lights MISSILE LAUNCH and ACTIVITY POWER. The guide has those two for missiles from the ground only: pages 735 and 739. The first of the list has the diamond.
   The middle ring, how far it can shoot, is .56 out; for the SA-2 that is 18 miles here (ours), so that it stands clear of the ring when it shoots and its circle can be seen */
export function rwrPicture(S) {
  if (!S.power || S.sw.rwrPwr !== 'on') return { on: 0 };
  if (!S.tm.rwr.ok) return { on: 1, test: 1, blink: Math.floor(S.t * 5) % 2 };
  const list = S.fight.foes.filter(f => alive(f) && f.radar).map(f => f.type === 'sa2' ? { is: 'sa2', brg: Math.round(azOf(S, f)), out: r2(clamp(.56 * (f.rng / 18) ** 2, .33, .8)), guides: f.radar === 'launch' ? 1 : 0 } : { is: 'fighter', brg: Math.round(azOf(S, f)), out: r1(clamp(f.rng / 32, .35, .8)), guides: 0 });
  if (S.sw.rwrSearch === 'on') list.push({ is: 'search', brg: wrap(215 - S.air.hdg), out: .7 });
  return { on: 1, test: 0, search: S.sw.rwrSearch === 'on' ? 1 : 0, launch: list.some(t => t.guides) ? 1 : 0, list };
}

/* ---------------- who is out there ----------------
   at: degrees right and up of the boresight line, or for a long shot only to the side. All of them are MiG-21s, as in the guide */
const mig = (o = {}) => ({ type: 'mig21', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, radar: null, gone: null, ...o });
const SCENES = {
  gun: { foe: mig({ rng: .95 }), at: [3, 1] },
  gunr: { foe: mig({ rng: .95 }), at: [9.5, 1] },
  m9: { foe: mig({ rng: 1.65 }), at: [6.5, 2] },
  m9r: { foe: mig({ rng: 3.4 }), at: [9.5, 1] },
  aim7: { foe: mig({ rng: 30, alt: 19600, v: 620, radar: 'search' }), at: [10] },
  wso: { foe: mig({ rng: 30, alt: 21000, v: 620, radar: 'search' }), at: [10] },
  defend: { foe: mig({ type: 'sa2', rng: 17, alt: 300, v: 0 }), at: [-2.5] },
};
export function scene(sim) {
  const S = sim.S, Q = SCENES[S.air.scene]; if (!Q) return;
  Object.assign(S.r, { was: S.sw.wpnSel });
  S.air.aoa = 6; S.air.pitch = 0; S.fight.bore = BORE; S.fight.trigger = 'trigger';
  const f = structuredClone(Q.foe), [x, y] = Q.at; S.fight.foes = [f]; if (S.air.scene === 'defend') S.cm.by = 'jester';
  if (y === undefined) { f.brg = S.air.hdg + x; f.hdg = f.brg + 180; } else { f.alt = S.air.alt; putOn(S, f, x, y); f.hdg = S.air.hdg; }
}

/* ---------------- a moment of it ---------------- */
function radar(S, r) {
  const R = S.r; R.t += r;
  if (R.who >= 0 && (!locked(S) || !radarUp(S) || Math.abs(azOf(S, target(S))) > 60)) drop(S);
  if (!radarUp(S)) { R.scan = 0; return; }
  if (!R.caa || R.who >= 0) return;
  R.scan = inScan(S, him(S)) ? R.scan + r : 0;
  if (R.scan > 2.5) { R.who = 0; R.scan = 0; }                             // (ours) how long it takes
}
/* A Sparrow goes where your radar says he is: no lock for two seconds, and it is lost (ours: the two seconds) */
function guide(sim, r) {
  const S = sim.S, s = flying(S), all = S.fight.shots.filter(o => o.kind === 'aim7' && !o.blind && o.t < o.tof);
  if (s) { s.dark = locked(S) ? 0 : (s.dark || 0) + r; if (s.dark > 2) { for (const o of all) { o.blind = true; o.hit = false; } sim.emit('The lock is gone and the Sparrow with it. Lock him again, and shoot again.', 'bad'); } }
  const w = S.w; if (w.held && !hears(S)) { w.held = false; if (alive(him(S)) && heatUp(S)) sim.emit('The seeker has lost him: back to the low growl. Reticle on to him, and uncage again.', 'warn'); }
  if (!w.heat.length && !nine(S) && alive(him(S))) { w.heat = [...NINES]; w.at = 1; sim.emit('All four Sidewinders are gone. The trainer hangs four new ones.', 'warn'); }
  if (!s && !S.w.spar.length && alive(him(S))) { S.w.spar = [...SPARROWS]; sim.emit('All four Sparrows are gone. The trainer hangs four new ones.', 'warn'); }
}
function guns(sim, r) {
  const S = sim.S, T = S.tac, G = S.fight.gun, fires = (S.sw.trigger === 'in' || T.burst > 0) && gunHot(S);
  T.burst = Math.max(0, T.burst - r);
  gunTick(S, S.fight.foes.find(alive), r, fires, { rate: 100, rounds: GUN, need: 18, span: 24 });      // 6000 a minute
  if (G.fired < GUN) { T.empty = 0; return; }
  T.empty += r; if (T.empty > 2) { G.fired = 0; T.empty = 0; sim.emit('The drum is empty: 639 rounds are six seconds. The trainer fills it again. Short bursts.', 'warn'); }
}

/* You are flown: `bank` is held, and with it the heading comes round at the rate it does. In level flight at this speed the boresight line lies along the
   path: the line on the scope then stands in the middle, and the reticle under the horizon, as on guide pages 668, 679, 693 and 712 */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air, pull = 1 / Math.max(.4, Math.cos(a.bank * RAD)) - 1; a.to = { ias: a.home.ias, alt: a.home.alt, aoa: 6 + 3 * pull, pitch: 2.7 * pull, ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
}
const drift = (S, f, r, x, y, rate = 1.6) => turnsWith(S, f, r, { x, y, rate, wobble: .12 });
/* once he is burning you carry on past where it was */
const past = (S, f, r, near) => { f.rng = Math.max(near, f.rng - S.air.tas / 3600 * r); };

const PLAY = {
  gun(S, f, r) {
    const T = S.tac, lead = S.air.scene === 'gunr', T0 = gunHot(S) && S.sw.sightMode === 'aa' && S.sw.sightShutter === 'open' && (!lead || locked(S));
    /* With a lock he flies straight for a while first: the range bar has to be read, and in a hard turn the ring's foot is under the glass */
    if (T0 && lead && !T.on && alive(f)) T.read += r;
    if (T0 && (!lead || T.read > 11)) T.on = true;
    const near = T.on && alive(f) && T0; S.fight.chase = near;
    fly(S, r, near ? -48 : 0, near ? { ias: 390 } : {});
    if (!alive(f)) { past(S, f, r, .4); return; }
    f.burner = near;
    if (near) { const kt = Math.min(200, Math.max(0, f.rng - .165) * 1500 + 5); f.v = S.air.tas - kt; closes(S, f, r, { hold: .165, kt }); const a = reticle(S); turnsWith(S, f, r, { x: a.x, y: a.y, rate: 2.2, wobble: .17 }); return; }
    f.v = S.air.tas - (T.read ? 110 : 10); closes(S, f, r, T.read ? { hold: .55, kt: 110 } : { hold: .9, kt: 60 });
    /* The trainer turns until he is where the radar looks. The first time only once the pinky switch is in the middle, and not at once: that has to be read */
    if (lead && locked(S)) T.mid = 9;                                       // once there has been a lock, by whatever way, there is nothing more to hold back
    else if (S.r.caa && (T.mid || S.sw.pinky === 'heat')) T.mid += r;
    drift(S, f, r, !lead ? 3 : locked(S) || T.mid > 3 && !S.r.caa ? 1 : T.mid > 3 ? scanAt(S) + .5 : 9.5, T.read ? -.7 : 1, T.mid > 3 ? 2.4 : 1.6);
  },
  /* behind him with a Sidewinder. `m9r`: with the radar on him, and further out */
  nine(S, f, r) {
    const T = S.tac, lead = S.air.scene === 'm9r', set = heatUp(S) && S.sw.masterArm === 'arm' && S.sw.sightMode === 'aa' && S.sw.sightShutter === 'open', kt = v => { f.v = S.air.tas - v; return v; };
    fly(S, r, lead ? 0 : -8);
    if (!alive(f)) return past(S, f, r, .4);
    if (nine(S)) { closes(S, f, r, { hold: .6, kt: kt(150) }); drift(S, f, r, 0, 0, 1); return; }
    if (S.r.caa) T.mid += r;
    if (set && (!lead || locked(S))) T.read += r;
    /* Nothing is there already when a step comes up that waits for it: he is off the reticle, and with a lock out of reach, until that has been read */
    const on = T.read > (lead ? 11 : 3);
    closes(S, f, r, on ? { hold: 1, kt: kt(lead ? 300 : 110) } : { hold: lead ? 3.3 : 1.6, kt: kt(lead ? 60 : 20) });
    if (on) return drift(S, f, r, 0, -.2, 1.2);
    if (!lead) return drift(S, f, r, 6.5, 2);
    if (locked(S)) return drift(S, f, r, 3.6, -2.6, 1.6);
    drift(S, f, r, T.mid > 4 ? scanAt(S) + .5 : 9.5, 1, T.mid > 4 ? 2.4 : 1.6);
  },
  /* nose to nose, from far out: he comes no nearer than 22 miles until there is a lock on him */
  long(S, f, r) {
    const T = S.tac; if (locked(S)) T.on = true; if (T.on) T.read += r;
    /* the pilot in front turns at once; as the pilot you are flown there once the dot has been read */
    fly(S, r, alive(f) && T.on && (S.air.scene === 'wso' || T.read > 14) ? clamp(azOf(S, f) * 9, -30, 30) : 0);
    if (!alive(f)) return past(S, f, r, 2.2);
    /* In the back seat he stays outside the upper bar until ASPECT is at AFT, or the mark would have sunk under it unseen. Two minutes at the most */
    if (S.air.scene !== 'wso' || T.on && S.sw.wAspect === 'aft' || T.read > 120) T.mid = 9;
    f.hdg = f.brg + 180; closes(S, f, r, { hold: flying(S) ? .8 : !T.on ? 22 : T.mid ? 6 : 13.5 });
  },
};
/* An SA-2 on the ground, a little left of the nose, so that its missile is seen low in the glass as it comes up, and it shoots twice: once you press the button, once JESTER does. You are flown: in towards it, and hard round until it is at
   your side once chaff is out. The guide says to break and to use chaff; how far round, how much of it and all the seconds are ours. */
const LOAD = 4;
function defend(sim, S, f, r) {
  const T = S.tac, m = incoming(S), v = S.air.tas / 3600 * r, h = S.air.hdg * RAD, b = f.brg * RAD, n = f.rng * Math.cos(b) - (T.on ? v * Math.cos(h) : 0), e = f.rng * Math.sin(b) - (T.on ? v * Math.sin(h) : 0);
  f.rng = clamp(Math.hypot(n, e), 8, 17); f.brg = Math.atan2(e, n) / RAD;    // it stays where it is; and you never get so near or so far that nothing more could come of it
  const says = (kind) => { T.beep = kind; T.at = S.fight.now; };
  /* The first missile is for your own hand. JESTER gets it only from the step on that gives him the button (`jester` in the sheet): then the ones with your own were skipped */
  const his = S.air.step + 1 >= S.air.jester;
  if (!T.on && listening(S) && !guard(S, his ? '' : 'manual')) T.on = true;
  if (T.on) T.t += r;
  if (f.radar && !m && !listening(S)) T.t = Math.min(T.t, 6);               // nothing is shot at a man whose scope shows nothing yet, and then he gets the time to read it
  if (T.on && !f.radar && T.t > 3 && listening(S)) { f.radar = 'search'; T.t = 0; says('three'); }
  const az = azOf(S, f), due = !listening(S) ? false : T.won === 0 ? T.t > 17 && (S.cm.by === 'manual' || his) : T.won === 1 && S.cm.by === 'jester' && T.t > 7;
  if (f.radar === 'search' && due && Math.abs(az) < 10) { f.radar = 'launch'; T.t = 0; T.turn = false; S.cm.out = 0; S.cm.next = 3; launchAt(S, f, { kind: 's75', tof: 34 }).burn = 26; says('seven'); }
  if (m) {
    if (S.cm.by === 'jester' && (S.cm.next -= r) < 0) { S.cm.next = 1.6; if (S.gen && !guard(S) && !folding(S)) dispense(sim, 'in'); }
    if (S.cm.out && T.t > 5) T.turn = true;
    const end = dodge(S, m, { decoys: Math.abs(az) > 72 ? S.cm.out : 0, need: LOAD });
    if (end) { f.radar = 'search'; T.t = 0; }
    if (end === 'beaten') { T.won++; sim.emit('It goes for the chaff and misses you.', 'good'); }
    if (end === 'hit') { T.turn = false; if (!T.won) T.t = 9; sim.emit(`That one would have had you: ${S.cm.out ? 'not enough chaff' : 'no chaff came out'}. It will shoot again.`, 'bad'); }
  }
  /* round to the right and away from it; and between two of them slowly back in */
  const want = T.turn && m || T.won > 1 ? -92 : m || T.t < 2.5 && T.won ? null : -2.5, miss = want === null ? 0 : off180(az - want);
  fly(S, r, want === null ? 0 : clamp(miss * 4, T.turn && m ? -72 : -58, T.turn && m ? 72 : 58));
}
export function fight(sim, dt, real) {
  const S = sim.S, k = S.air.scene, r = real;
  if (r <= 0) return;
  if (k) S.fuel = Math.max(S.fuel, 4000);                                  // a drill left standing does not run dry: with no fuel nothing could bring the engines back
  if (k) S.air.home = S.air.home || { ias: S.air.ias, alt: S.air.alt };
  if (k === 'defend') defend(sim, S, him(S), r); else if (k) PLAY[{ gun: 'gun', gunr: 'gun', m9: 'nine', m9r: 'nine' }[k] || 'long'](S, him(S), r);
  radar(S, r); guns(sim, r); dispensers(sim, r); if (k) guide(sim, r);
  fightTick(S, dt, r);
}
