/* ============================================================
   F/A-18C HORNET · CASE I RECOVERY
   Configuring for the break and the ball

   Chuck's guide, PART 6 — CARRIER LANDING, CASE I RECOVERY

   GENERATED from the procedure tables. done(s) is evaluated every frame, so a
   step ticks itself off when the aircraft actually reaches that state rather
   than when you claim it has.
   ============================================================ */
import { stamp, slowTo, LIT } from './_common.js';
import { nextOf, setRunning, height } from '../systems.js';
import { toPage, pageUp } from '../pushbuttons.js';
import { ufcNow } from '../ufc.js';

export const meta = { id:'case1-landing', crew:'pilot', phase:'landing', variant:'carrier',
                      name:'CASE I recovery', view:'front', scramble:['masterArm', 'dispenser'], keep:LIT,
                      ending:{ title:'In the Wires', sub:'Hook up, wings folded, clear of the landing area.' } };

/* Three miles astern of the ship on her heading: clean, wings locked, and light enough
   to trap. The stores are gone and so is most of the fuel. */
export const setup = sim => setRunning(sim, {
  gearHandle:'up', wingFold:'spreadlocked', antiSkid:'on', parkBrake:'released',
  throttleL:'half', throttleR:'half', harness:'unlocked', masterArm:'safe',
}, { ias:350, alt:800, aoa:3, rng:3, brg:70 }, { zfw:28200, fuel:4500, bingo:4000 });

/* The ship steams 070 and her angled deck points 061. You go round to the left, so the
   headings run down past nought: -110 is 250 on the compass, -299 is 061. The rates down the
   approach are what 28 degrees of bank needs to come round in the same time, and each step
   there hands over a moment early, so that nothing levels off on the way to the deck. */
export const steps = stamp([
  {g:'1 · Inbound', fly:{ ias:350, alt:800, aoa:3 }, t:'COMM 1 knob — PULL to select COMM 1, scroll to M (manual)',
   note:'Pull the knob to put COMM 1 on the UFC; the M position lets you type a frequency rather than pick a preset.',
   tgt:'comm1Vol', done:s=>s.sw.comm1Vol==='up'},
  {g:'1 · Inbound', t:'UFC — CLR, type 127500, ENT (carrier on 127.5 FM)',
   note:'Select FM with the option button first, the fourth one down — ":FM" appears when it takes. Then check in, and the deck lights come on.',
   // whatever has been typed so far, on to 127.5 entered
   tgt:s=>{
     const u = ufcNow(s);
     if (u.page!=='comm1') return 'comm1Vol';
     return s.sw.ufcOsb!=='in'?'ufcOsb':u.typed===null?'ufcClr':u.typed===''?'ufcKeypad':'ufcEnt';
   },
   how:s=>ufcNow(s).page!=='comm1'&&s.sw.comm1Vol==='up'?'The UFC is showing something else. Click COMM 1 to DOWN, then back to UP.':'',
   ctx:['dgUfcPad'],
   done:s=>s.sw.ufcOsb==='in'&&ufcNow(s).value.comm1==='127500'},
  {g:'1 · Inbound', t:'ECM selector — STBY',
   tgt:'ecmKnob', done:s=>s.sw.ecmKnob==='stby'},
  {g:'1 · Inbound', t:'MASTER ARM — SAFE',
   tgt:'masterArm', done:s=>s.sw.masterArm==='safe'},
  {g:'1 · Inbound', t:'Right DDI — select the CHKLST page (MENU until SUPT, then CHKLST)',
   note:'CHKLST is the top button on the right. The page has the weight of the jet on it.',
   tgt:s=>toPage(s,'r','chklst'), ctx:['scDdiR'], done:s=>pageUp(s,'r','chklst')},
  {g:'1 · Inbound', t:'Weight — CHECK 33,000 lb or less',
   note:'The most a Hornet may weigh in the wires. Read A/C WT. Over it, you dump fuel before you come down.',
   first:s=>!pageUp(s,'r','chklst')&&toPage(s,'r','chklst'),
   wait:s=>pageUp(s,'r','chklst')?'':'The page has gone. Bring CHKLST back up on the right DDI.',
   tgt:'scDdiR', look:['scDdiR'], ack:true},
  {g:'2 · The landing checklist', t:'ANTI SKID — OFF',
   note:'Fourth of the six on the LANDING placard by your right knee. At the boat, off.',
   tgt:'antiSkid', done:s=>s.sw.antiSkid==='off'},
  {g:'2 · The landing checklist', t:'HOOK — DOWN',
   note:'The red HOOK light is on while the hook travels and goes out when it is down. If it stays on in the air, the hook is not where the handle says.',
   tgt:'hookLever', ctx:['hookLight'], done:s=>s.sw.hookLever==='down'},
  {g:'2 · The landing checklist', t:'HOOK BYPASS — CARRIER',
   tgt:'hookBypass', done:s=>s.sw.hookBypass==='carrier'},
  {g:'2 · The landing checklist', t:'LANDING / TAXI lights — ON',
   note:'On a Hornet the landing light position is also the LSO’s cue that you are dirty and configured.',
   tgt:'ldgTaxiLight', done:s=>s.sw.ldgTaxiLight==='on'},
  {g:'2 · The landing checklist', t:'ALT switch — RDR',
   tgt:'altSw', done:s=>s.sw.altSw==='rdr'},
  {g:'2 · The landing checklist', t:'Radar altimeter index — SET 370 ft',
   note:'370 reminds you to call the ball. Some set 320 instead, the altitude you should be at three-quarters of a mile out. Pick one and be consistent. The knob is on the lower corner of the gauge.',
   tgt:'radAltKnob', ctx:['dgRadAlt'], done:s=>s.sw.radAltKnob==='370'},
  {g:'2 · The landing checklist', t:'Harness — LOCKED',
   note:'Fifth on the placard. It is the lever by your left hip, so it is with the levers under the photo.',
   tgt:'harness', done:s=>s.sw.harness==='locked'},
  {g:'2 · The landing checklist', t:'DISPENSER — ON',
   note:'Sixth item on the placard, and the one everybody forgets.',
   tgt:'dispenser', done:s=>s.sw.dispenser==='on'},
  {g:'3 · The break', fly:{ rng:.6, brg:250 }, t:'Up the ship’s right side and past the bow — 350 kt, 800 ft, wings level',
   look:['scDdiL','scAmpcd'], ack:true},
  {g:'3 · The break', fly:{ ias:245, hdg:-110, turn:-73, aoa:7, rng:1.2, brg:160 }, t:'Break left — both throttles to IDLE as you roll',
   note:'Pull G equal to 1% of airspeed: 3.5 G at 350 kt, about 70° of bank. Done properly it puts the downwind 1.2 nm abeam, which is where it needs to be.',
   look:['scDdiL'],
   tgt:s=>nextOf(s,[['throttleL','idle'],['throttleR','idle']]),
   done:s=>s.sw.throttleL==='idle'&&s.sw.throttleR==='idle'},
  {g:'3 · The break', fly:{ turn:-73 }, t:'Hold the turn round to the downwind, 250, slowing below 250 kt',
   look:['scDdiL','dgCompass'], ack:true},
  {g:'4 · Downwind', fly:{ ias:220, alt:600, vs:1000, aoa:6 }, t:'Below 250 kt — GEAR DOWN, and descend to 600 ft',
   key:'G', wait:slowTo(250), look:['scDdiL'],
   note:'The handle lights up until all three wheels are down, then you have three greens.',
   tgt:'gearHandle', ctx:['gearLights'], done:s=>s.sw.gearHandle==='down'},
  {g:'4 · Downwind', fly:{ ias:170, aoa:7 }, t:'FLAPS — FULL',
   key:'F', wait:slowTo(250), look:['scDdiL'],
   tgt:'flapSw', ctx:['flapsAdvisory'], done:s=>s.sw.flapSw==='full'},
  {g:'4 · Downwind', fly:{ ias:145, aoa:8.1 }, t:'Both throttles — back UP to HALF as the speed comes to 150 kt',
   note:'Gear and full flaps are a lot of drag. At IDLE she keeps slowing and sinks out of 600 ft, so catch the speed with power.',
   wait:slowTo(155), look:['scDdiL','dgIfeiEng'],
   tgt:s=>nextOf(s,[['throttleL','half'],['throttleR','half']]),
   done:s=>s.sw.throttleL==='half'&&s.sw.throttleR==='half'},
  {g:'4 · Downwind', t:'Trim to on-speed AoA 8.1° — velocity vector centred in the E bracket',
   note:'About 140–150 kt at 600 ft. The HUD is repeated on the left DDI: the bracket is the E left of the velocity vector. Trim it properly on the downwind or you will fight the flight control system all the way to the ramp.',
   look:['scDdiL'], ack:true},
  {g:'5 · The approach', fly:{ alt:480, hdg:-209, turn:-28, vs:430, through:true, rng:1.1, brg:101 }, hold:4.7, t:'Wing on the rounddown — start the approach turn',
   note:'27–30° of bank, holding on-speed and coming down gently, to pass about 480 ft at the 90, a quarter of the way round from final. The turn is where the pass is won.',
   look:['scDdiL'], ack:true},
  {g:'5 · The approach', fly:{ alt:370, hdg:-299, turn:-28, vs:430, through:true, rng:.9, brg:61 }, t:'From the 90 — keep turning, 370 ft as you roll out behind the ship',
   note:'Final is 061: the landing deck is angled 9° left of the way the ship is going.',
   look:['scDdiL','dgCompass'], ack:true},
  {g:'5 · The approach', fly:{ alt:320, vs:600, through:true, rng:.75 }, hold:4, t:'Wings level, 3/4 mile — call the ball: side number, type, BALL, fuel state',
   look:['scDdiL','dgIfeiFuel'], ack:true},
  {g:'5 · The approach', fly:{ alt:130, vs:700, through:true, rng:.2 }, hold:4.5, t:'Fly the ball — meatball, line-up, angle of attack',
   note:'About 700 ft/min down the whole way, on-speed, in small corrections. Never look at the deck.',
   look:['scDdiL'], ack:true},
  {g:'6 · In the wires', fly:{ alt:62, ground:62, vs:700, rng:0 }, t:'At touchdown — both throttles to MIL',
   note:'Every time, whether you think you have a wire or not. If the hook misses you are flying again before the end of the angle.',
   // hook and flaps are asked for here, so that neither can be put away on the approach
   wait:s=>height(s)>3&&s.sw.hookLever==='down'&&s.sw.flapSw==='full'?'Not down yet: hold what you have until the wheels hit.':'', look:['scDdiL','dgIfeiEng'],
   tgt:s=>nextOf(s,[['hookLever','down'],['flapSw','full'],['throttleL','mil'],['throttleR','mil']]),
   done:s=>s.sw.hookLever==='down'&&s.sw.flapSw==='full'&&s.sw.throttleL==='mil'&&s.sw.throttleR==='mil'},
  {g:'6 · In the wires', fly:{ ias:0, accel:60, aoa:0 }, t:'Stopped by the wire — both throttles to IDLE',
   wait:s=>s.air.ias>3&&s.sw.hookLever==='down'?`Still moving: ${Math.round(s.air.ias)} kt.`:'', look:['scDdiL'],
   tgt:s=>nextOf(s,[...s.air.ias>3?[['hookLever','down']]:[],['throttleL','idle'],['throttleR','idle']]),
   done:s=>s.sw.throttleL==='idle'&&s.sw.throttleR==='idle'},
  {g:'6 · In the wires', t:'HOOK — UP, clear of the wire',
   tgt:'hookLever', ctx:['hookLight'], done:s=>s.sw.hookLever==='up'},
  {g:'6 · In the wires', t:'FLAPS — AUTO',
   tgt:'flapSw', done:s=>s.sw.flapSw==='auto'},
  {g:'6 · In the wires', t:'WING FOLD — FOLD, and taxi out of the landing area',
   note:'Pull the lever out, then rotate to FOLD. The next jet is under a minute behind you.',
   tgt:'wingFold', done:s=>s.sw.wingFold==='fold'},
]);
