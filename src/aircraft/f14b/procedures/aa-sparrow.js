/* F-14B · AIM-7M SPARROW — Chuck's guide Part 10 section 3.6.
   Semi-active, so the radar has to hold the lock all the way to impact. */
import { bvrSetup, wrongOne, warming, warmText } from '../systems.js';
import { KEEP, LOCKED, locked, shot, trigger } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'sparrow', 'sp').sw, { modeStp:'brsit' });
export const meta = { id:'aa-sparrow', crew:'pilot', phase:'combat',
                      name:'AIM-7M Sparrow', view:'front' , scramble:[], keep:KEEP,
                      ending:{ title:'Fox One Away', sub:'Hold the lock all the way in.' } };

export const steps = [
{ g:'1 · Set Up', t:'Master Arm — <b>ON</b> (up)',
  tgt:'masterArm', view:'consoles', done:s=>s.sw.masterArm==='on' },
{ g:'1 · Set Up', t:'HUD display mode — <b>A/A</b>',
  tgt:'masterMode', view:'front', done:s=>s.sw.masterMode==='aa' },
{ g:'1 · Set Up', t:'MSL PREP — <b>ON</b>, and wait for the missiles',
  note:'The WCS spins the missiles up. Around two minutes; the station windows on this panel turn white when they are ready.',
  wait:warmText, look:['flSta3','flSta4'],
  tgt:s=>warming(s) ? null : 'mslPrep', view:'consoles', done:s=>!!s.bvr && s.bvr.prepped },
{ g:'1 · Set Up', t:'Weapon selector — hold it in and cycle to <b>SP</b>',
  note:'SP and PH share a position — press the selector again to toggle between Sparrow and Phoenix.',
  tgt:'weaponSel', done:s=>s.sw.weaponSel==='sp' },
{ g:'1 · Set Up', t:'Missile mode — <b>NORM</b>',
  tgt:'modeStp', view:'consoles', done:s=>s.sw.modeStp==='norm' },
{ g:'2 · Employ', t:'Ask Jester for <b>TWS AUTO</b>, or RWS',
  note:'GO TWS AUTO is C+2 on the second menu, and BACK TO SEARCH, which is RWS, is C+3. Either will do. The radar comes up in PD Search, and PD and pulse search draw on the DDD in the back seat only — nothing reaches the TID. From up front you need RWS or TWS before there is a picture to work with. That is also why Jester will not offer you PD Search.',
  key:'C+2 → C+2', tgt:'comms:jester', done:s=>['rws','twsman','twsauto'].includes(s.sw.radarMode) },
{ g:'2 · Employ', t:'HSD mode — <b>TID</b>, to repeat the back-seat picture',
  note:'That is how you see the tracks from up front.',
  tgt:'hsdMode', view:'front', done:s=>s.sw.hsdMode==='tid' },
{ g:'2 · Employ', t:'<b>Hook the target</b> on the HSD — click the symbol',
  tgt:'scHsd', view:'front', done:s=>!!s.bvr && s.bvr.hooked!==null },
{ g:'2 · Employ', t:'Ask Jester to <b>lock him up</b>',
  note:'A → Radar and weapons → LOCK HIM UP. The Sparrow is semi-active: no lock, no guidance.',
  key:'C+2 → C+1', tgt:'comms:jester', done:s=>s.sw.radarMode==='pdstt'||s.sw.radarMode==='pulsestt' },
{ g:'2 · Employ', t:'Line the target up with the <b>ADL</b>, within 20°',
  note:'The trainer flies this turn for you once he is locked. Watch the VDI: the diamond and the steering T walk to the middle as the nose comes round.',
  look:['scVdi'], ...LOCKED, ack:true, done:()=>false },
{ g:'2 · Employ', t:'Fly the <b>steering T</b> into the middle of the ASE circle',
  note:'That is the allowable steering error. Inside it he is within the missile\u2019s steering limits. Whether it can reach him is the scale down the right: his caret has to be between the two launch marks.',
  look:['scVdi'], ...LOCKED, ack:true, done:()=>false },
{ g:'2 · Employ', t:'<b>Trigger, second stage</b> — Fox 1',
  note:'When his caret is between the launch marks and HOT TRIG is lit. A Sparrow is good from about 25 nm nose to nose, and better the closer he is.',
  look:['scVdi','dgAcm'], ctx:['weaponSel','masterArm','mslPrep'],
  ...shot(s=>wrongOne(s,[['weaponSel','sp'],['masterArm','on'],['mslPrep','on']]) || !locked(s) && 'comms:jester'),
  tgt:trigger, done:s=>!!s.bvr && s.bvr.spFired },
{ g:'2 · Employ', t:'<b>Hold the lock</b> all the way to impact',
  note:'Break the lock and the missile goes stupid. This is the price of semi-active.',
  look:['scHsd','scVdi'], ...LOCKED, ack:true, done:()=>false },
];
