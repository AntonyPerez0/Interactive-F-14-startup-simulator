/* F-14B · AIM-54 PHOENIX, single target — Chuck's guide Part 10 section 3.7.
   The pilot's version: one target, held in STT, longest range of any shot the
   Tomcat has. Roughly 60 nm against a fighter, further against something big
   and slow flying towards you. */
import { bvrSetup, wrongOne, warming, warmText } from '../systems.js';
import { KEEP, LOCKED, locked, shot, trigger } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'far', 'ph', true).sw, { modeStp:'brsit' });
export const meta = { id:'aa-phoenix-stt', crew:'pilot', phase:'combat',
                      name:'AIM-54 Phoenix · single target', view:'front' , scramble:[], keep:KEEP,
                      ending:{ title:'Fox Three Away', sub:'Single target, longest shot you have.' } };

export const steps = [
{ g:'1 · Set Up', t:'Master Arm — <b>ON</b> (up)',
  tgt:'masterArm', view:'consoles', done:s=>s.sw.masterArm==='on' },
{ g:'1 · Set Up', t:'HUD mode — <b>A/A</b>, HSD mode — <b>TID</b>',
  note:'The TID repeat lets you see what the back seat is looking at.',
  tgt:s=>s.sw.masterMode!=='aa' ? 'masterMode' : 'hsdMode', ctx:['hsdMode'],
  view:'front', done:s=>s.sw.masterMode==='aa'&&s.sw.hsdMode==='tid' },
{ g:'1 · Set Up', t:'Ask the back seat for <b>Liquid Cooling ON</b>',
  note:'A → Radar and weapons → LIQUID COOLING. Forward is AWG-9/AIM-54, which is what you want with Phoenix aboard. It will run without it — it will just cook something eventually.',
  key:'C+2 → C+4', tgt:'comms:jester', done:s=>s.sw.liquidCool==='awg9aim54' },
{ g:'1 · Set Up', t:'MSL PREP — <b>ON</b>, and wait for the missiles',
  note:'About two minutes. The station windows on this panel turn white when they are ready.',
  wait:warmText, look:['flSta3','flSta4'],
  tgt:s=>warming(s) ? null : 'mslPrep', view:'consoles', done:s=>!!s.bvr && s.bvr.prepped },
{ g:'1 · Set Up', t:'Weapon selector — cycle to <b>SP/PH</b>, then again for <b>PH</b>',
  note:'Sparrow and Phoenix share the position; the second press toggles between them.',
  tgt:'weaponSel', done:s=>s.sw.weaponSel==='ph' },
{ g:'1 · Set Up', t:'Missile mode — <b>NORM</b>',
  tgt:'modeStp', view:'consoles', done:s=>s.sw.modeStp==='norm' },
{ g:'2 · Employ', t:'Ask Jester for <b>TWS AUTO</b>, or RWS',
  note:'GO TWS AUTO is C+2 on the second menu, and BACK TO SEARCH, which is RWS, is C+3. Either will do. The radar comes up in PD Search, and PD and pulse search draw on the DDD in the back seat only — nothing reaches the TID. From up front you need RWS or TWS before there is a picture to work with. That is also why Jester will not offer you PD Search.',
  key:'C+2 → C+2', tgt:'comms:jester', done:s=>['rws','twsman','twsauto'].includes(s.sw.radarMode) },
{ g:'2 · Employ', t:'<b>Hook your target</b> on the HSD — click the symbol',
  note:'The HSD is repeating the TID, so you can work the picture from up front. Whatever is hooked is what the lock will grab.',
  tgt:'scHsd', view:'front', done:s=>!!s.bvr && s.bvr.hooked!==null },
{ g:'2 · Employ', t:'Ask Jester to <b>lock him up</b>',
  note:'A → Radar and weapons → LOCK HIM UP. STT drops the rest of the picture and holds this one. It is also the loudest thing you can do to a radar warning receiver.',
  key:'C+2 → C+1', tgt:'comms:jester', done:s=>s.sw.radarMode==='pdstt'||s.sw.radarMode==='pulsestt' },
{ g:'2 · Employ', t:'Line the target up with the <b>ADL</b>, within 20°',
  note:'The trainer flies this turn for you once he is locked. Watch the VDI: the diamond and the steering T walk to the middle as the nose comes round.',
  look:['scVdi'], ...LOCKED, ack:true, done:()=>false },
{ g:'2 · Employ', t:'Fly the <b>steering T</b> into the ASE circle',
  note:'And his caret, on the scale down the right, below the top launch mark. In single target track that is 60 nm.',
  look:['scVdi'], ...LOCKED, ack:true, done:()=>false },
{ g:'2 · Employ', t:'<b>Trigger, second stage</b> — hold it 3 to 4 seconds',
  note:'The Phoenix wants a deliberate press, not a stab. HOT TRIG is lit when the shot is there.',
  look:['scVdi','dgAcm'], ctx:['weaponSel','masterArm','mslPrep'],
  ...shot(s=>wrongOne(s,[['weaponSel','ph'],['masterArm','on'],['mslPrep','on']]) || !locked(s) && 'comms:jester'),
  tgt:trigger, done:s=>!!s.bvr && s.bvr.fired>0 },
{ g:'2 · Employ', t:'Watch the <b>TTI</b> count down, and hold the track',
  note:'In STT the missile is fed updates the whole way, which is why this is the longest shot you have. The seconds are to the right of his symbol on the HSD.',
  look:['scHsd'], ...LOCKED, ack:true, done:()=>false },
];
