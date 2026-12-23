/* F-14B · SHORE LANDING (VFR) — Chuck's guide Part 6.
   Steps that are flown rather than switched carry ack:true: the jet flies them, and
   the step moves on once it is there. Heights on the altimeter include the field's
   own 197 ft; the radar altimeter reads the height above it, and that is the one the pattern
   is flown by. From the turn to the runway it is one long descent, so the steps carry
   through:true and nothing levels off in between. */

import { setAirborne, nextOf, FIELD } from '../systems.js';
import { slowing, STOWED, AFT, DLC, FIT, NO_CAUTIONS } from './landing-common.js';

/* This one starts in the air, not cold and dark: five miles out, lined up. */
export const setup = sim => setAirborne(sim, { landing:'shore', sw:{ antiSkid:'off', hookBypass:'carrier' }, air:{ alt:FIELD + 800, ground:FIELD, rng:5, brg:70, final:70 } });

export const meta = { id:'landing-shore', crew:'pilot', phase:'landing',
                      name:'Landing · shore VFR', view:'front' ,
                      scramble:['masterGenL','antiSkid','wingSweep'],
                      ending:{ title:'Down and Clear', sub:'Turn off at the taxiway.' } };

export const steps = [
/* ---------------- 1. before the break ---------------- */
{ g:'1 · Configure', ...NO_CAUTIONS },
{ g:'1 · Configure', t:'Landing lights — <b>ON</b>',
  tgt:'landingLights', view:'consoles', done:s=>s.sw.landingLights==='on' },
{ g:'1 · Configure', t:'ANTI-SKID / SPOILER BK — <b>BOTH</b> (up)',
  note:'BOTH is the takeoff and landing position. Off the boat you would leave it OFF.',
  tgt:'antiSkid', view:'front', done:s=>s.sw.antiSkid==='both' },
{ g:'1 · Configure', t:'HOOK BYPASS — <b>FIELD</b> (forward)',
  note:'In CARRIER the approach indexer flashes at you for as long as the hook is up. Ashore it stays up, so FIELD keeps the light steady.',
  tgt:'hookBypass', view:'consoles', done:s=>s.sw.hookBypass==='field' },
{ g:'1 · Configure', fly:{ ias:350, alt:FIELD + 800, rng:3 }, t:'Enter the initial at <b>300–350 kt</b>, <b>800 ft</b> above the field',
  note:'About 1,000 on the altimeter here, because the field is at 197 ft. The radar altimeter reads the 800.',
  look:['inAsi','inAlt','ndRadalt'], ack:true, done:()=>false },
{ g:'1 · Configure', t:'Wings back to <b>68°</b> on the <b>thumb switch</b>',
  note:'Sweeping is to shed lift, not to add drag — at 350 kt swept wings actually cut drag and help you accelerate. Less lift means your trim ends up much closer to the landing condition than entering the break wings forward. Once you are in the break let them come back out as you slow through the turn. The thumb switch is on the throttle, handle stowed and CADC working; the emergency handle is only for a failure.',
  ...AFT },
{ g:'1 · Configure', t:'Trim to compensate for the loss of lift',
  look:['inVsi','scVdi'], ack:true, done:()=>false },
{ g:'1 · Configure', t:'HUD master mode — <b>LDG</b>',
  tgt:'masterMode', view:'front', done:s=>s.sw.masterMode==='ldg' },

/* ---------------- 2. the break ---------------- */
{ g:'2 · The Break', fly:{ rng:0 }, t:'Overhead the field — <b>800 ft</b> on the radar altimeter, level',
  note:'The distance is top left on the HSD. At nought you are over the runway.',
  look:['scHsd','ndRadalt'], hold:1, ack:true, done:()=>false },
{ g:'2 · The Break', t:'At the break — <b>speed brake out</b>, throttles <b>IDLE</b>',
  tgt:s=>nextOf(s,[['speedBrake','out'],['throttleL','idle'],['throttleR','idle']]), done:s=>s.sw.speedBrake==='out'&&s.sw.throttleL==='idle'&&s.sw.throttleR==='idle' },
{ g:'2 · The Break', fly:{ ias:290, hdg:-110, turn:-60, aoa:12, accel:5, rng:1.6, brg:205 }, t:'Roll left to <b>45–60°</b> and pull — a <b>level</b> turn on to downwind',
  note:'Keep the VSI on nought. Runway heading is 070, so downwind is 250.',
  look:['scVdi','inVsi','inAsi'], hold:2, ack:true, done:()=>false },
{ g:'2 · The Break', fly:{ ias:275, aoa:9, accel:4 }, t:'At <b>280 kt</b> — wing sweep <b>AUTO</b>, confirm <b>20°</b>',
  note:'Thumb switch forward and the wings drive back to 20° on their own. The handle stays stowed — it was never out of the detent.',
  ...STOWED(280) },
{ g:'2 · The Break', fly:{ ias:245, accel:4 }, t:'At <b>250 kt</b> — landing gear <b>DOWN</b>',
  wait:slowing(250, 'Gear'), look:['inAsi'],
  tgt:'gearHandle', view:'front', done:s=>s.sw.gearHandle==='down' },
{ g:'2 · The Break', fly:{ ias:220, aoa:10, accel:4 }, t:'At <b>225 kt</b> — flaps <b>DOWN</b>',
  wait:slowing(225, 'Flaps'),
  tgt:'flapsLever', view:'consoles', done:s=>s.sw.flapsLever==='down' },
{ g:'2 · The Break', t:'Flaps down — engage <b>DLC</b>',
  note:'Direct Lift Control. It holds the inboard spoilers part way up: see them come up on the control surface indicator, bottom left of the front panel. It will not engage until the flaps are down.',
  look:['dgSurf'], ...DLC },
{ g:'2 · The Break', t:'Expect a nose-down pitch from each of those — <b>trim nose up</b>',
  note:'Speed brake mild, gear moderate, flaps moderate, DLC mild. All of it wants nose-up trim.',
  look:['inVsi','scVdi'], ack:true, done:()=>false },

/* ---------------- 3. the pattern ---------------- */
{ g:'3 · Pattern', fly:{ ias:165, accel:4, rng:1.3, brg:180 }, t:'Throttles <b>back up</b> from idle, to hold the speed',
  note:'Gear, flaps, DLC and speed brake are a lot of drag. From here on you carry power all the way to the runway, about 85 % RPM.',
  tgt:s=>nextOf(s,[['throttleL','half'],['throttleR','half']]), ctx:['throttleR'], view:'consoles',
  done:s=>s.sw.throttleL==='half'&&s.sw.throttleR==='half' },
{ g:'3 · Pattern', fly:{ ias:150, alt:FIELD + 600, vs:-600, aoa:13 }, t:'Downwind — <b>150 kt</b>, <b>600 ft</b> on the radar altimeter',
  look:['inAsi','ndRadalt','inVsi'], ...FIT, ack:true, done:()=>false },
{ g:'3 · Pattern', fly:{ ias:142, aoa:15 }, t:'Slow to <b>ON SPEED</b> AoA — about 140–150 kt, <b>15 units</b>',
  note:'Fly the indexer, not the airspeed: it is the box of three lights on the left of the windshield frame, and the amber ring alone is on speed. Red below it is fast, green above it is slow. Forget the E bracket on the HUD — it is not accurate in the Tomcat.',
  look:['inIndexer','inAoa','inAsi'], ...FIT, ack:true, done:()=>false },
{ g:'3 · Pattern', fly:{ rng:1.1, brg:160 }, t:'Abeam at <b>1 to 1.25 nm</b>, on speed',
  note:'Abeam is when the TACAN pointer on the HSD is straight out to the left.',
  look:['scHsd','inIndexer'], ...FIT, ack:true, done:()=>false },
{ g:'3 · Pattern', fly:{ alt:FIELD + 580, vs:-150, hdg:-152, turn:-25, through:true, brg:140 }, t:'Start the turn — <b>25°</b> of bank, about <b>150 ft/min</b> down',
  note:'Roll in on rudder and lateral stick only. No longitudinal stick in the turn.',
  look:['scVdi','inVsi','ndRadalt'], ...FIT, hold:4, ack:true, done:()=>false },
{ g:'3 · Pattern', fly:{ alt:FIELD + 480, vs:-500, hdg:-216, turn:-25, through:true, rng:1, brg:108 }, t:'At the <b>90</b> — <b>450–500 ft</b> on the radar altimeter',
  note:'Halfway round. Let the descent build to 400–500 ft/min.',
  look:['ndRadalt','inVsi','scVdi'], ...FIT, hold:4, ack:true, done:()=>false },
{ g:'3 · Pattern', fly:{ alt:FIELD + 388, vs:-500, hdg:-274, turn:-25, through:true, rng:.95, brg:84 }, t:'At the <b>45</b> — <b>350–400 ft</b> on the radar altimeter',
  look:['ndRadalt','inVsi','scVdi'], ...FIT, hold:4, ack:true, done:()=>false },

/* ---------------- 4. the groove ---------------- */
{ g:'4 · Groove', fly:{ alt:FIELD + 292, vs:-500, hdg:-290, turn:-25, rng:.8, brg:70 }, t:'Lined up — glide slope and AoA on the <b>throttles</b>',
  note:'That is flying the ball. Stick for line-up, throttle for everything else.',
  look:['inIndexer','inVsi','inAoa','scVdi'], ...FIT, hold:1.4, ack:true, done:()=>false },
{ g:'4 · Groove', fly:{ alt:FIELD, vs:-700, ias:138, rng:0 }, t:'<b>ON SPEED</b> — fly it onto the runway at about <b>700 ft/min</b>',
  note:'The amber ring all the way. No flare. If the AoA is good you are on speed.',
  look:['inIndexer','inVsi','ndRadalt','inAoa'], ...FIT, hold:1, ack:true, done:()=>false },
{ g:'4 · Groove', fly:{ ias:0, accel:9, aoa:0 }, t:'Down — throttles <b>IDLE</b>, and let the spoilers and brakes slow you',
  note:'With SPOILER BK armed all the spoilers stand up as soon as the wheels are down and the throttles are at idle.',
  wait:s=>s.air.ias>40 && s.sw.throttleL==='idle' && s.sw.throttleR==='idle' ? 'Rolling out: '+Math.round(s.air.ias)+' kt.' : '',
  tgt:s=>nextOf(s,[['throttleL','idle'],['throttleR','idle']]), ctx:['throttleR'], view:'consoles',
  done:s=>s.sw.throttleL==='idle'&&s.sw.throttleR==='idle' },
];
