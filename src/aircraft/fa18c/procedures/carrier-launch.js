/* ============================================================
   F/A-18C HORNET · CARRIER LAUNCH
   Deck handling to the cat shot

   Chuck's guide, PART 5 — CARRIER TAKEOFF

   GENERATED from the procedure tables. done(s) is evaluated every frame, so a
   step ticks itself off when the aircraft actually reaches that state rather
   than when you claim it has.
   ============================================================ */
import { stamp, LIT } from './_common.js';
import { nextOf, setRunning, catTrim, weight, height, atMax, onWheels } from '../systems.js';
import { toPage, pageUp } from '../pushbuttons.js';

export const meta = { id:'carrier-launch', crew:'pilot', phase:'takeoff', variant:'carrier',
                      name:'Carrier launch', view:'front', scramble:['flapSw', 'wingFold'], keep:LIT,
                      ending:{ title:'Off the Cat', sub:'Gear up, flaps auto, clear of the ship and climbing.' } };

/* Aligned and running, still chocked and in the cold-start configuration, with
   the canopy open so the ground crew can hear you. */
export const setup = sim => setRunning(sim, {
  flapSw:'auto', wingFold:'spreadlocked', altSw:'rdr', antiSkid:'on', launchBar:'extend', canopy:'open', radAltKnob:'80',
}, { alt:62, ground:62, rng:0, brg:250 });

/* what the catapult wants, and what holds her up off the end of it */
const ready = s => atMax(s)&&s.sw.flapSw==='half';
/* The weight is there to be read before the levers come out over it on a phone. */
const SEEN = 5;
const chklst = s => ['r','l','m'].find(d=>pageUp(s,d,'chklst'));
const reading = s => {
  const d = chklst(s);
  return d&&s.ddiSeen[d]<SEEN&&s.sw.stabTrim!==String(catTrim(s))
    ?`Read A/C WT: ${(Math.round(weight(s)/10)*10).toLocaleString('en-US')} lb, so ${catTrim(s)}°.`:'';
};

export const steps = stamp([
  {g:'1 · Off the chocks', t:'INS knob — confirm IFA (or NAV) after the CV alignment',
   note:'Left in CV, the platform keeps taking its position from a ship you are about to leave.',
   tgt:'insKnob', done:s=>s.sw.insKnob==='ifa'||s.sw.insKnob==='nav'},
  {g:'1 · Off the chocks', t:'Ground crew — REMOVE WHEEL CHOCKS',
   note:'Canopy has to be open for them to hear you.',
   key:'\\ → F8 → F4 → F2',
   first:s=>!s.chocks?false:s.sw.canopy!=='open'?'canopy':s.sw.parkBrake!=='engaged'?'parkBrake':false,
   tgt:'comms:ground', done:s=>!s.chocks},
  {g:'1 · Off the chocks', t:'ANTI SKID — OFF',
   tgt:'antiSkid', done:s=>s.sw.antiSkid==='off'},
  {g:'1 · Off the chocks', t:'LAUNCH BAR — RETRACT',
   note:'Extended, it disconnects nosewheel steering, and you cannot taxi a Hornet without nosewheel steering.',
   tgt:'launchBar', done:s=>s.sw.launchBar==='retract'},
  {g:'1 · Off the chocks', t:'HOOK BYPASS — CARRIER',
   tgt:'hookBypass', done:s=>s.sw.hookBypass==='carrier'},
  {g:'1 · Off the chocks', t:'Wings — FOLDED for taxi',
   tgt:'wingFold', done:s=>s.sw.wingFold==='fold'},
  {g:'1 · Off the chocks', t:'Canopy — CLOSE',
   note:'The chocks are away and you are done shouting to the ground crew. It is fully open or fully closed for taxi, never half way, and it has to be down before the catapult: the CANOPY caution on the left DDI goes out when it locks. The switch is with the levers under the photo.',
   key:'LCTRL + C',
   tgt:'canopy', done:s=>s.sw.canopy==='closed'},
  {g:'1 · Off the chocks', t:'Parking brake — RELEASED, taxi',
   tgt:'parkBrake', done:s=>s.sw.parkBrake==='released'},
  {g:'2 · Onto the catapult', t:'Nosewheel steering — HIGH GAIN for the deck',
   note:'Hold the undesignate/NWS button. Low gain gives ±16°, high gain ±75°, and the deck is tight.',
   key:'S', look:['scDdiL'], ack:true},
  {g:'2 · Onto the catapult', t:'On the cat, on the director’s signal — WING FOLD to SPREAD',
   note:'SPREAD first. Wait for them to come all the way out, then push the lever in to lock. WING UNLK on the HUD repeater until you do.',
   tgt:'wingFold', done:s=>s.sw.wingFold==='spread'},
  {g:'2 · Onto the catapult', t:'WING FOLD handle — PUSH IN to lock',
   note:'Spread is not locked. The caution stays up until the actuators are pinned.',
   tgt:'wingFold', done:s=>s.sw.wingFold==='spreadlocked'},
  {g:'2 · Onto the catapult', t:'FLAP switch — HALF',
   note:'The HALF light by the gear lights. FULL is for landing and AUTO is for flying.',
   tgt:'flapSw', ctx:['flapsAdvisory'], done:s=>s.sw.flapSw==='half'},
  {g:'2 · Onto the catapult', t:'LAUNCH BAR — EXTEND',
   note:'On the director’s signal. Nosewheel steering drops out the moment it goes down, which is why this is late. The green L BAR light left of the UFC comes on.',
   tgt:'launchBar', done:s=>s.sw.launchBar==='extend'},
  {g:'2 · Onto the catapult', t:'Throttle up to ride into the shuttle; holdback engages, then IDLE',
   note:'Significant power may be needed. Without Supercarrier, U hooks you up.',
   key:'U', look:['dgIfeiEng'], ack:true},
  {g:'2 · Onto the catapult', t:'LAUNCH BAR — RETRACT to seat it in the shuttle',
   note:'Counter-intuitive but correct: hydraulic pressure pulls the bar up against the shuttle, which holds it mechanically.',
   tgt:'launchBar', done:s=>s.sw.launchBar==='retract'},
  {g:'3 · Ready for launch', t:'Trim — SET by weight (16° / 17° / 19° nose up)',
   note:'T/O TRIM alone gives about 12°, which is not enough off a catapult: 16° up to 44,000 lb, 17° to 48,000, 19° above. Bring up CHKLST on the right DDI (MENU until SUPT, then the top button on the right): it shows A/C WT, and STAB POS as you trim. The trim switch is on the stick, so it is with the levers under the photo.',
   tgt:s=>chklst(s)||s.sw.stabTrim===String(catTrim(s))?'stabTrim':toPage(s,'r','chklst'),
   look:['scDdiR'], wait:reading, done:s=>s.sw.stabTrim===String(catTrim(s))},
  {g:'3 · Ready for launch', t:'Right DDI — back to the FCS page (MENU until SUPT, then FCS)',
   note:'It shows where every control surface is, so it is what you watch in the next step.',
   tgt:s=>toPage(s,'r','fcs'), ctx:['scDdiR'], done:s=>pageUp(s,'r','fcs')},
  {g:'3 · Ready for launch', t:'Speed brake — IN. Control wipeout — stick and rudder to all four stops.',
   note:'There is no stick here. In the jet, watch every surface follow it on the FCS page.', look:['scDdiR','scDdiL'], ack:true},
  {g:'3 · Ready for launch', t:'MASTER ARM — as briefed',
   note:'Armed on the cat only if the mission calls for it. Deck crew are standing inside the weapons envelope.',
   tgt:'masterArm', done:s=>s.sw.masterArm==='arm'},
  {g:'3 · Ready for launch', t:'Finger lifts — UP, throttle to MAX',
   note:'On the deck with the hook or launch bar down there is an afterburner lockout. Raise the finger lifts or the throttles stop at MIL.',
   key:'0 and 9',
   tgt:s=>nextOf(s,[['fingerLifts','up'],['throttleL','max'],['throttleR','max']]),
   done:s=>s.sw.fingerLifts==='up'&&s.sw.throttleL==='max'&&s.sw.throttleR==='max'},
  {g:'3 · Ready for launch', t:'SALUTE the shooter',
   key:'LCTRL + LSHIFT + S', look:['dgIfeiEng'], ack:true},
  {g:'4 · Airborne', fly:{ ias:185, alt:500, vs:1500, accel:65, aoa:8, ground:0, rng:.3 }, t:'Positive rate — GEAR UP before 240 kt',
   note:'About 150 kt in two seconds, and only then does she climb. Look for the height going up on the HUD before you touch the handle. The handle lights up until the wheels are in.',
   look:['scDdiL'],
   // no catapult without the throttles at MAX, and no climb without them and the flaps
   wait:s=>!ready(s)||s.air.ias>120&&height(s)>60&&s.air.vs>300||height(s)>150?'':'Off the end: wait until she climbs.',
   key:'G',
   first:s=>!ready(s)&&nextOf(s,[...onWheels(s)&&!atMax(s)?[['fingerLifts','up']]:[],['throttleL','max'],['throttleR','max'],['flapSw','half']]),
   tgt:'gearHandle', done:s=>s.sw.gearHandle==='up'&&s.sw.throttleL==='max'&&s.sw.throttleR==='max'&&s.sw.flapSw==='half'},
  {g:'4 · Airborne', fly:{ ias:240, vs:1500, aoa:5, rng:.8 }, t:'FLAPS — AUTO',
   note:'Not before 200 kt: half flap is part of what holds you up.',
   wait:s=>s.air.ias<200?`Let her accelerate: ${Math.round(s.air.ias)} kt.`:'',
   look:['scDdiL'],
   key:'F',
   tgt:'flapSw', done:s=>s.sw.flapSw==='auto'},
  {g:'4 · Airborne', fly:{ ias:270, hdg:50, turn:-30, vs:1500, aoa:4, rng:1.4 }, t:'Clearing turn — 20° to the left, and level off at 500 ft',
   note:'Left off a bow catapult, to be clear of the next jet and of the ship ahead of you. Off a waist catapult it goes the other way.',
   look:['scDdiL','dgCompass'], ack:true},
  {g:'4 · Airborne', fly:{ ias:300, hdg:70, turn:30, vs:1500, aoa:3, rng:2.5 }, t:'Turn back to the ship’s heading — throttles out of burner, to HALF',
   note:'Enough to hold 300 kt level. In MAX she goes through it, and burns about eight times the fuel.',
   look:['scDdiL','dgIfeiEng'],
   tgt:s=>nextOf(s,[['throttleL','half'],['throttleR','half']]),
   done:s=>s.sw.throttleL==='half'&&s.sw.throttleR==='half'},
  {g:'4 · Airborne', fly:{ turn:30, rng:7 }, t:'Hold 500 ft and 300 kt on the ship’s heading, out to 7 nm',
   note:'070 here, parallel to the ship. Nobody climbs under the recovery pattern. The miles behind you are on the HSI, top right on the AMPCD.',
   look:['scAmpcd','scDdiL'], ack:true},
  {g:'4 · Airborne', fly:{ ias:300, alt:3500, vs:4000, aoa:3, rng:12 }, t:'Past 7 nm — throttles to MIL, and climb',
   look:['scDdiL','dgIfeiEng'],
   tgt:s=>nextOf(s,[['throttleL','mil'],['throttleR','mil']]),
   done:s=>s.sw.throttleL==='mil'&&s.sw.throttleR==='mil'},
  {g:'4 · Airborne', t:'ALT switch — BARO passing 3,000 ft',
   look:['scDdiL'],
   wait:s=>s.air.alt<3000?`Climbing: ${Math.round(s.air.alt/10)*10} ft. Wait for 3,000.`:'',
   tgt:'altSw', done:s=>s.sw.altSw==='baro'},
]);
