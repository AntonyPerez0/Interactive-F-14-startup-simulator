/* F-14B · what the air to ground drills share. Which switch comes first is one list to a drill, in strike.js. */
import { wingsText } from '../systems.js';
import { owes, shoot, after, burns, swept, wayOf, flag, good, coming, climbs, aiming, pointUp, onMark, crossed, untilCross, untilShot } from '../strike.js';
import { guarded } from './aa-common.js';

export const GROUP = 'Air to ground';
/* every step of these is held by what has to come first, see guarded() */
export const steps = list => guarded(list);
export const first = upTo => s => owes(s, upTo);
/* a step that is only waited for or read: the page points at nothing while it waits. Where what has to come first is the diamond, the way for that */
export const still = s => owes(s) === 'tgtDes' ? wayOf(s) : ' ';

const A = 'A, LCTRL+4';
const jester = (g, t, note, upTo, done, key) => ({ g, t, note, view:'hud', look:['hudMain'], tgt:'comms:jester', first:first(upTo), done, key });
const ASK = 'The armament panel is in the back seat, so you ask for it. A opens his menu, once or twice depending on what it shows first.';
const ord = (row, sets, next = 'attk', item = 1) => jester('1 · Set up with Jester', `Jester: AIR TO GROUND, SELECT ORDNANCE, <b>${row}</b>`, `${ASK} ${sets}`, 'wpn', s => !owes(s, next), `${A}, LCTRL+1, LCTRL+${item}`);
export const JESTER = {
  ord: () => ord('MK-82 X18', 'He sets WPN TYPE to MK 82 L and selects the stations that carry the bomb.'),
  zuni: () => ord('ZUNI-127 X28', 'He sets WPN TYPE to LAU10 and selects the stations that carry the rockets: 1B, 3, 6 and 8B.'),
  tald: () => ord('TALD X4', 'The TALD is item 2: item 1 is the Snakeyes. He sets WPN TYPE to TALD and selects the stations that carry the decoys: 3, 4, 5 and 6.', 'single', 2),
  plt: (next = 'pairs') => jester('1 · Set up with Jester', 'Jester: AIR TO GROUND, <b>SET COMPUTER PILOT</b>', 'Item 2 offers the mode that is not set. Computer Pilot is CCIP: you aim with the impact point on the HUD.',
    'attk', s => !owes(s, next), `${A}, LCTRL+2`),
  single: (next = 'fuze', more = '') => jester('1 · Set up with Jester', 'Jester: AIR TO GROUND, <b>SET SINGLE</b>', 'SGL, not PRS. Item 3 offers the one that is not set.' + more, 'single', s => !owes(s, next), `${A}, LCTRL+3`),
  ripple: () => jester('1 · Set up with Jester', 'Jester: RIPPLE SETTINGS, SET RIPPLE QUANTITY, <b>4</b>', 'RPL, Ripple: one pull of the trigger fires four rockets. What Jester shows behind this item is not in the guide: the rows are the trainer\'s own.', 'ripple', s => !owes(s, 'timer'), `${A}, LCTRL+5, LCTRL+1`),
  timer: () => jester('1 · Set up with Jester', 'Jester: RIPPLE SETTINGS, SET RIPPLE TIMER, <b>050 msec</b>', 'The interval from one rocket to the next. The rows behind this item are the trainer\'s own.', 'timer', s => !owes(s, 'arm'), `${A}, LCTRL+5, LCTRL+2`),
  tgt: () => jester('1 · Set up with Jester', 'Jester: AIR TO GROUND, <b>SET COMPUTER TARGET</b>', 'Item 2 offers the mode that is not set. Computer Target is CCRP: you designate a spot, and the jet works out when to let go.',
    'attk', s => !owes(s, 'pairs'), `${A}, LCTRL+2`),
  pairs: () => jester('1 · Set up with Jester', 'Jester: AIR TO GROUND, <b>SET PAIRS</b>', 'Two bombs for a press. Step, one pair for each press, is set already.', 'pairs', s => !owes(s, 'fuze'), `${A}, LCTRL+3`),
  fuze: (next = 'sta', what = 'bombs') => jester('1 · Set up with Jester', 'Jester: SET MECHANICAL FUZE, <b>NOSE</b>', `With the fuze at SAFE the ${what} hit and do not go off.`, 'fuze', s => !owes(s, next), `${A}, LCTRL+4, LCTRL+2`),
  sta: () => jester('1 · Set up with Jester', 'Jester: SELECT STATIONS, <b>3 and 6</b> only', 'The guide uses stations 3 and 6, with four bombs each. What Jester shows on this page is not in the guide: the two rows here are the trainer\'s own.',
    'sta', s => !owes(s, 'arm'), `${A}, LCTRL+7`),
};
export const ARM = { g:'2 · Arm', t:'MASTER ARM — <b>ON</b> (up)', note:'Under its striped guard, which goes up with it.', tgt:'hudArm', view:'hud', look:['hudMain'], first:first('arm'), done:s=>s.sw.hudArm==='on' };
export const selOff = what => ({ ...SEL, note:`It is on the stick. ${what} go with the selector at OFF, and the HUD then says ORD.` });
export const SEL = { g:'2 · Arm', t:'Weapon selector — hold it in, cycle DOWN to <b>OFF</b>', note:'It is on the stick. Bombs go with the selector at OFF, and the HUD then says ORD.', tgt:'weaponSel', view:'hud', look:['hudMain'], first:first('sel'), done:s=>s.sw.weaponSel==='off' };
export const MODE = shows => ({ g:'2 · Arm', t:'HUD display mode — <b>A/G</b>', note:'The fourth button of the column on the displays panel. ' + shows, tgt:'masterMode', view:'front', first:first('mode'), done:s=>s.sw.masterMode==='ag' });
/* the stations, by name and in words; upTo: what comes after them on the list */
export const flags = (sta, words, upTo = 'sweep') => ({ g:'2 · Arm', t:`Stations <b>${words}</b> are checkered`, note:'On the armament panel. Checkered is selected and armed, white is loaded only. HOT TRIG is lit above them.', view:'hud', look:[...sta.map(n => 'hudSta' + n), 'hudAcm'], first:first(upTo), done:s=>sta.every(n => flag(s, n) === 2) });
export const FLAGS = flags(['3', '6'], '3 and 6');
export const SWEEP = { g:'3 · Wings', t:'Wing sweep thumb switch — <b>BOMB</b> (down)', note:'It is on the throttles.', tgt:'sweepThumb', view:'hud', look:['hudSweep_d'], first:first('sweep'), done:s=>s.sw.sweepThumb==='bomb' };
export const swung = upTo => ({ g:'3 · Wings', t:'The wings go to <b>55°</b>', note:'On the wing sweep indicator, left of the glass. Its flag reads MAN.', view:'hud', look:['hudSweep_d'], first:first(upTo), done:s=>swept(s), wait:s=>swept(s) ? '' : wingsText(s, 55), way:still });
export const SWEPT = swung('des');
export const IDLE = { g:'3 · Wings', t:'Throttles — <b>IDLE</b>', note:'The guide has IDLE and the speed brake for better control in the dive.', view:'consoles', look:['throttleL', 'throttleR'], first:first(), tgt:s=>s.sw.throttleL!=='idle' ? 'throttleL' : 'throttleR', done:s=>s.sw.throttleL==='idle' && s.sw.throttleR==='idle' };
export const BRAKE = { g:'3 · Wings', t:'Speed brake — <b>OUT</b>', note:'On the throttles.', view:'hud', look:['hudGear_d'], first:first(), tgt:'speedBrake', done:s=>s.sw.speedBrake==='out' };
export const MIL = { g:'4 · Attack', t:'Throttles — <b>MIL</b>', note:'The speed brake goes in by itself at MIL.', view:'consoles', look:['throttleL', 'throttleR'], tgt:s=>s.sw.throttleL!=='mil' ? 'throttleL' : 'throttleR', done:s=>s.sw.throttleL==='mil' && s.sw.throttleR==='mil' };
export const SAFE = { g:'5 · Safe', t:'MASTER ARM — <b>OFF</b>', note:'The middle.', tgt:'hudArm', view:'hud', look:['hudMain'], done:s=>s.sw.hudArm==='off' };
export const HIT = (note, t = '<b>See the hit</b>') => ({ g:'4 · Attack', t, note, view:'hud', look:['hudHit'], first:s=>shoot(s), done:s=>burns(s), wait:s=>burns(s) ? '' : after(s), way:still });

/* ---------------- rockets and gun: the dive, the diamond and the cross, the trigger ---------------- pages 370 and 372 */
const dive = (t, note, more) => ({ g:'4 · Attack', t, note, view:'hud', look:['hudMain'], first:s=>good(s) ? '' : owes(s), way:still, ...more });
export const aimedRun = (what, trigger) => [
  IDLE, BRAKE,
  dive('The nose goes down into a <b>20 to 30° dive</b>', 'The trainer rolls you in when the switches are right. In the dive the stick is yours, on the pad in the corner or the arrow keys; let go and you are flown on.',
    { done:s=>good(s) || aiming(s) && s.air.pitch < -18, wait:s=>good(s) ? '' : coming(s) }),
  dive('The impact point is a <b>diamond</b>: you are too far', 'A diamond with a dot in it. Do not fire yet.',
    { done:s=>good(s) || pointUp(s), wait:s=>good(s) || pointUp(s) ? '' : coming(s) || 'It is still under the glass.' }),
  dive('Put the <b>impact point on the trucks</b>', 'They stand at the centre of the round field, small from up here. Fly it there with the stick, or keep your hands off and the trainer does.',
    { done:s=>good(s) || onMark(s), wait:s=>good(s) || onMark(s) ? '' : coming(s) || 'Bring the impact point on to the trucks.' }),
  dive('The diamond turns into a <b>cross</b>: close enough', 'The sides of the diamond go; the dot and the arms stay.',
    { done:s=>good(s) || crossed(s), wait:s=>good(s) ? '' : untilCross(s) }),
  dive(trigger, what, { key:'SPACE', tgt:'trigger', done:s=>good(s), wait:s=>untilShot(s) }),
  MIL,
  { g:'4 · Attack', t:'<b>Pull up</b>, wings level', note:'The trainer pulls you out.', view:'hud', look:['hudMain'], first:s=>shoot(s), done:s=>climbs(s), wait:s=>climbs(s) ? '' : after(s), way:still },
];
