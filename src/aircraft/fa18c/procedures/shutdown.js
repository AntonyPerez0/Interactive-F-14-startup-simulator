/* ============================================================
   F/A-18C HORNET · SHUTDOWN
   Securing the jet on deck

   Not in the guide — the start-up reversed, in the order the systems tolerate

   GENERATED from the procedure tables. done(s) is evaluated every frame, so a
   step ticks itself off when the aircraft actually reaches that state rather
   than when you claim it has.
   ============================================================ */
import { stamp } from './_common.js';
import { nextOf, setRunning } from '../systems.js';

export const meta = { id:'shutdown', crew:'pilot', phase:'shutdown', variant:'carrier',
                      name:'Shutdown', view:'front', scramble:['dispenser'],
                      ending:{ title:'Cold and Dark', sub:'Chocked, chained, battery off.' } };

/* Just clear of the wires, everything still on. */
export const setup = sim => setRunning(sim, {
  parkBrake:'released', masterArm:'arm', wingFold:'spreadlocked', hookLever:'down',
  launchBar:'extend', flapSw:'full', radAltKnob:'370', radarKnob:'opr', flirSw:'on', ltdr:'arm',
  alr67Power:'on', ecmKnob:'stby', dispenser:'on', strobeLt:'brt',
  ldgTaxiLight:'on', positionLt:'brt', formationLt:'brt',
}, { alt:62, ground:62 }, { chocks:false, mayCut:true });

export const steps = stamp([
  {g:'1 · Secure the jet', t:'Parking brake — ENGAGED',
   note:'First, and before anything is switched off. The brake accumulator is charged now and will not be in a minute.',
   tgt:'parkBrake', done:s=>s.sw.parkBrake==='engaged'},
  {g:'1 · Secure the jet', t:'Ejection seat lever — SAFE',
   note:'The first item of the post-flight check. From here on you are climbing about on top of it. The striped handle is with the levers under the photo.',
   tgt:'ejectSeat', done:s=>s.sw.ejectSeat==='safe'},
  {g:'1 · Secure the jet', t:'MASTER ARM — SAFE',
   tgt:'masterArm', done:s=>s.sw.masterArm==='safe'},
  {g:'1 · Secure the jet', t:'WING FOLD — FOLD',
   note:'Pull the lever out, then rotate to FOLD. Deck space is the scarcest thing on the ship.',
   tgt:'wingFold', done:s=>s.sw.wingFold==='fold'},
  {g:'1 · Secure the jet', t:'HOOK — UP',
   tgt:'hookLever', done:s=>s.sw.hookLever==='up'},
  {g:'1 · Secure the jet', t:'LAUNCH BAR — RETRACT',
   tgt:'launchBar', done:s=>s.sw.launchBar==='retract'},
  {g:'1 · Secure the jet', t:'FLAPS — AUTO',
   tgt:'flapSw', done:s=>s.sw.flapSw==='auto'},
  {g:'2 · Systems off', t:'RADAR — OFF',
   tgt:'radarKnob', done:s=>s.sw.radarKnob==='off'},
  {g:'2 · Systems off', t:'INS — OFF',
   tgt:'insKnob', done:s=>s.sw.insKnob==='off'},
  {g:'2 · Systems off', t:'FLIR — OFF',
   tgt:'flirSw', done:s=>s.sw.flirSw==='off'},
  {g:'2 · Systems off', t:'LTD/R — SAFE',
   tgt:'ltdr', done:s=>s.sw.ltdr==='safe'},
  {g:'2 · Systems off', t:'ALR-67 — OFF',
   tgt:'alr67Power', done:s=>s.sw.alr67Power==='off'},
  {g:'2 · Systems off', t:'ECM — OFF',
   tgt:'ecmKnob', done:s=>s.sw.ecmKnob==='off'},
  {g:'2 · Systems off', t:'DISPENSER — OFF',
   tgt:'dispenser', done:s=>s.sw.dispenser==='off'},
  {g:'3 · Lights and engines', t:'STROBE — OFF',
   tgt:'strobeLt', done:s=>s.sw.strobeLt==='off'},
  {g:'3 · Lights and engines', t:'LDG / TAXI light — OFF',
   tgt:'ldgTaxiLight', done:s=>s.sw.ldgTaxiLight==='off'},
  {g:'3 · Lights and engines', t:'POSITION lights — OFF',
   tgt:'positionLt', done:s=>s.sw.positionLt==='off'},
  {g:'3 · Lights and engines', t:'FORMATION lights — OFF',
   tgt:'formationLt', done:s=>s.sw.formationLt==='off'},
  {g:'3 · Lights and engines', t:'Canopy — OPEN',
   note:'Before the engines stop, and so the deck crew can hear you. The switch is with the levers under the photo.',
   key:'LCTRL + C',
   tgt:'canopy', done:s=>s.sw.canopy==='open'},
  {g:'3 · Lights and engines', t:'Ground crew — INSTALL WHEEL CHOCKS',
   note:'Chocked and chained before the brake is ever released, not after. A Hornet on a wet deck with no brake goes over the side.',
   key:'\\ → F8 → F4 → F1',
   first:s=>s.chocks||s.sw.canopy==='open'?false:'canopy',
   tgt:'comms:ground', done:s=>s.chocks},
  {g:'3 · Lights and engines', t:'Both throttles — OFF (below the IDLE detent)',
   note:'Let them run at idle a moment first if you have just come off a hot cycle. The IDLE stop holds the throttles until you raise the finger lifts. All three are among the levers under the photo.',
   tgt:s=>s.sw.throttleL==='off'&&s.sw.throttleR==='off'?'throttleR':nextOf(s,[['fingerLifts','up'],['throttleR','off'],['throttleL','off']]),
   how:s=>s.sw.fingerLifts!=='up'&&!(s.sw.throttleL==='off'&&s.sw.throttleR==='off')?'First the FINGER LIFTS: press UP.':'',
   done:s=>s.sw.throttleL==='off'&&s.sw.throttleR==='off'},
  {g:'4 · Dark', t:'OBOGS — OFF',
   tgt:'obogs', done:s=>s.sw.obogs==='off'},
  {g:'4 · Dark', t:'Left DDI — OFF',
   tgt:'ddiLBright', done:s=>s.sw.ddiLBright==='off'},
  {g:'4 · Dark', t:'Right DDI — OFF',
   tgt:'ddiRBright', done:s=>s.sw.ddiRBright==='off'},
  {g:'4 · Dark', t:'AMPCD — OFF',
   tgt:'ampcdBright', done:s=>s.sw.ampcdBright==='off'},
  {g:'4 · Dark', t:'HUD brightness — OFF',
   tgt:'hudBright', done:s=>s.sw.hudBright==='off'},
  {g:'4 · Dark', t:'BATT switch — OFF',
   note:'Last, exactly as it was first. The jet goes dark.',
   tgt:'battSw', done:s=>s.sw.battSw==='off'},
]);
