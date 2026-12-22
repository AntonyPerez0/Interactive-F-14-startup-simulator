/* F-14B · AIM-54 PHOENIX, six shooter — Chuck's guide Part 10 section 3.8.
   The RIO's version: TWS AUTO, no lock needed, up to six in the air at once.
   Around 50 nm on a multi-target shot against fighters. */
import { bvrSetup, nextOf, warming, warmText } from '../systems.js';

export const setup = sim => bvrSetup(sim);
export const meta = { id:'aa-phoenix-tws', crew:'rio', phase:'combat',
                      name:'AIM-54 Phoenix · six shooter', view:'rioL' , scramble:['mslOptions','capCategory'],
                      ending:{ title:'Fox Three', sub:'Multiple engaged from one picture.' } };

/* DO NOT ATTACK goes on the track that is hooked, so somebody other than the hostile
   has to be hooked before the button is any use. */
const otherHooked = s => !!s.bvr && s.bvr.contacts.some(c => c.id === s.bvr.hooked && c.iff !== 'hostile');

export const steps = [
{ g:'1 · Set Up', t:'Liquid Cooling — <b>AWG-9 / AIM-54</b> (forward)',
  note:'Forward covers the missiles as well as the radar. Wrong position will not stop anything working, it just makes an overheat casualty a matter of time.',
  tgt:'liquidCool', view:'rioL', done:s=>s.sw.liquidCool==='awg9aim54' },
{ g:'1 · Set Up', t:'Call the front seat — <b>Master Arm ON, MSL PREP ON, PH selected, NORM</b>',
  note:'All four are pilot switches. You can tell master arm went on from the back, because the radar symbology jumps to bright video. MSL PREP then takes about two minutes, which run while you set up the rest.',
  key:'C+1', tgt:'comms:pilot',
  done:s=>s.sw.masterArm==='on' && s.sw.weaponSel==='ph' && s.sw.modeStp==='norm' && s.sw.mslPrep==='on' },
{ g:'1 · Set Up', t:'Missile speed gate — <b>NOSE QTR</b>',
  tgt:'mslGate', view:'rioR', done:s=>s.sw.mslGate==='noseqtr' },
{ g:'1 · Set Up', t:'Missile options — <b>NORM</b>',
  note:'NORM launches semi-active and goes active near the target. PH ACT sends it active off the rail, which is a knife-fight setting — about 10 nm.',
  tgt:'mslOptions', view:'rioR', done:s=>s.sw.mslOptions==='norm' },
{ g:'1 · Set Up', t:'Target size — set the <b>pitbull range</b>',
  note:'SMALL goes active at 6 nm, NORM at 10, LARGE at 13. Pick it for what you are shooting at — bombers want LARGE.',
  tgt:'tgtSize', view:'rioR', done:s=>!!s.touched.tgtSize },

{ g:'2 · Build The Picture', t:'Start in <b>TWS MANUAL</b> and set the scan',
  note:'Manual first, so you pick up the tracks you meant to pick up rather than whatever the computer likes.',
  tgt:'rm_twsman', view:'rioL', done:s=>s.sw.radarMode==='twsman' },
{ g:'2 · Build The Picture', t:'Scan — a wider bar count holds a spread formation better',
  note:'Two bars over 40° will lose people. Four bars over 20° holds them. Targets at your own speed sit in the notch and never show — ask for more speed to open the closure.',
  tgt:s=>nextOf(s,[['elBars',v=>+v.sw.elBars>=4],['azScan',v=>+v.sw.azScan>=20]]), ctx:['azScan'],
  view:'rioL', done:s=>+s.sw.elBars>=4 && +s.sw.azScan>=20 },
{ g:'2 · Build The Picture', t:'Once the tracks are steady — <b>TWS AUTO</b>',
  note:'The WCS then keeps the radar where it needs to be to hold them.',
  tgt:'rm_twsauto', view:'rioL', done:s=>s.sw.radarMode==='twsauto' },
{ g:'2 · Build The Picture', t:'CAP category — <b>TGT DATA</b>',
  note:'That is the page you work the tracks from.',
  tgt:'capCategory', view:'rioL', done:s=>s.sw.capCategory==='tgtdata' },

{ g:'3 · Sort', t:'<b>Hook a track</b> on the TID — click the symbol',
  note:'The hooked track goes bright. The figure on its right is its launch priority, the one on its left its altitude to the nearest ten thousand feet: 3 means 25,000 to 35,000 ft. If the scope is empty, check the RANGE knob below it. On 100 all four fit; on 50 they are still off the top.',
  tgt:'scTid_rioC', ctx:['tidRange'], view:'rioC', done:s=>!!s.bvr && s.bvr.hooked!==null },
{ g:'3 · Sort', t:'Designate it <b>HOSTILE</b>',
  note:'The system prioritises hostile and unknown automatically, nearest first. The symbol changes with it: a flat-topped bracket over the dot is unknown, a caret is hostile, an arc is friendly.',
  tgt:'designate', done:s=>!!s.bvr && s.bvr.contacts.some(c=>c.iff==='hostile') },
{ g:'3 · Sort', t:'Hook another and set <b>DO NOT ATTACK</b>',
  note:'Tells the computer you know what it is but leave it alone. It drops out of the priority list, and the numbers behind it move up. Pick one that is not the hostile you have just designated.',
  tgt:s=>otherHooked(s)?'noAttack':'scTid_rioC', view:'rioC',
  done:s=>!!s.bvr && s.bvr.contacts.some(c=>c.noAttack&&c.iff!=='hostile') },
{ g:'3 · Sort', t:'Reorder with <b>NEXT LAUNCH</b> if you want a different one first',
  note:'Hook the one you want first. A track set to DO NOT ATTACK is out of the list, so it cannot be moved.',
  tgt:s=>s.bvr&&s.bvr.contacts.some(c=>c.id===s.bvr.hooked&&c.prio!=null)?'nextLaunch':'scTid_rioC',
  ctx:['nextLaunch'], view:'rioC', done:s=>!!s.bvr && (!!s.bvr.bump || s.bvr.fired>0) },

{ g:'4 · Shoot', t:'<b>A/A launch button</b> — press and hold three seconds',
  note:'No lock needed in TWS. Priority one gets the missile. The button lights when the shot is there: missiles ready, and priority one inside 50 nm.',
  wait:warmText,
  look:['scTid_rioC'], tgt:s=>warming(s)?'scTid_rioC':'launchBtn', view:'rioC', done:s=>!!s.bvr && s.bvr.fired>0 },
{ g:'4 · Shoot', t:'Press it again for the <b>next priority</b>',
  note:'Repeat and you have the six shooter — six targets engaged almost at once.',
  look:['scTid_rioC'], tgt:'launchBtn', view:'rioC', done:s=>!!s.bvr && s.bvr.fired>1 },
{ g:'4 · Shoot', t:'Watch the <b>TTI</b>. When it flashes, that missile has gone active',
  note:'The figure to the right of each target you have shot at is its missile\u2019s time to go, in seconds. Flashing is pitbull: from there it is on its own and you can think about the next one.',
  look:['scTid_rioC'], ack:true, hold:0, done:()=>false },
];
