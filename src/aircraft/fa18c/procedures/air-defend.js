/* ============================================================
   F/A-18C HORNET · BEATING A RADAR MISSILE
   The warning receiver, the EW page, the dispenser, chaff and the beam

   Chuck's guide, PART 11 (pages 602-612). Why the beam works is from its radar part, pages 200 and 215.
   ============================================================ */
import { stamp, LIT, aloft, safe, patient } from './_common.js';
import { toPage, pageUp } from '../pushbuttons.js';
import { need, tested, manual, status, missileAt, abeam, settledDown, lockedFor } from '../combat.js';

const G1 = '1 · Warning and dispenser', G2 = '2 · Read it', G3 = '3 · Beat it', SEE = ['hudDdiL', 'hudSym', 'hudAlr67'];
const him = s => s.fight.foes[0].radar, done = s => s.tac.beaten;
/* the EW page is up and the dispenser on it: `v` for the picture the step is in */
const page = (s, v) => pageUp(s, 'l', 'ew') ? '' : toPage(s, 'l', 'ew', v), pb = (v, n) => (v ? 'hpbL' : 'pbL') + n;
const ready = (s, v) => need(s, 'rwr disp') || (need(s, 'arm') ? v ? 'hudArm' : 'masterArm' : '') || page(s, v);
const boxed = (s, v) => ready(s, v) || (s.cm.box || !tested(s) ? '' : pb(v, 8)), set = s => ready(s, 'hud') || (manual(s) ? '' : boxed(s, 'hud') || (tested(s) ? 'hpbL19' : ''));
const seesHim = s => need(s, 'rwr') || page(s, 'hud'), testing = s => tested(s) ? '' : `Testing itself: ${status(s)}.`;

export const defend = {
  meta: { id:'defend', crew:'pilot', phase:'combat', fight:'defend', name:'Defend · beat a radar missile', brief:'The EW page, the beam, chaff, and back into the fight.', view:'front', keep:LIT,
          ending:{ title:'Missile Defeated', sub:'He shot first, and it did him no good.' } },
  setup: aloft('defend', { alr67Power:'off', dispenser:'off' }, { ias:400, alt:20000 }),
  steps: stamp([
    { g:G1, t:'ALR-67 POWER — <b>ON</b>', note:'Under the AMPCD. It is the warning receiver. Without it nothing tells you that somebody has locked you.', tgt:'alr67Power', done:s=>s.sw.alr67Power==='on' },
    { g:G1, t:'MASTER ARM — <b>ARM</b>', note:'The dispenser gives nothing without it.', tgt:'masterArm', done:s=>s.sw.masterArm==='arm' },
    { g:G1, t:'Left display: MENU, then <b>EW</b>', note:'EW is at the foot of the TAC menu, right of MENU. The page is you seen from above, with your nose up.',
      tgt:'pbL17', look:['scDdiL'], done:s=>pageUp(s,'l','ew'), first:s=>page(s)==='pbL17' ? '' : page(s) },
    { g:G1, t:'DISPENSER switch — <b>ON</b>', note:'The middle position, down by your knees. BYPASS throws out one at a time, without a program.', tgt:'dispenser', done:s=>s.sw.dispenser==='on' },
    { g:G1, t:'Under ALE-47: <b>STBY</b>', note:'ALE-47 is the dispenser. It tests itself first: SF TEST, then PBIT GO, then STBY.', tgt:'hudDdiL', look:['hudDdiL'], done:s=>tested(s) && !ready(s,'hud'), wait:testing, first:s=>ready(s,'hud') },
    { g:G1, t:'Button over ALE-47 — <b>PRESS</b>', note:'A box comes round it, and at the top left what you have: C 60 is chaff, F 30 is flares. Chaff is for missiles that ride on radar, flares are for those that see heat.',
      tgt:'hpbL8', look:['hudDdiL'], done:s=>s.cm.box || manual(s), wait:testing, first:s=>ready(s,'hud') },
    { g:G1, t:'Button under MODE — press until <b>MAN 1</b>', note:'Manual, with program 1: it does what you tell it, when you tell it. Program 1 as the jet has it is 3 chaff and 2 flares, ten times, half a second apart.',
      tgt:'hpbL19', look:['hudDdiL'], done:s=>manual(s), wait:testing, first:s=>boxed(s,'hud') },
    { g:G1, t:'Button beside HUD — <b>PRESS</b>', note:'On the right of the page. What the receiver hears is now on the HUD too, as short lines round a clock.',
      tgt:'hpbL14', look:['hudDdiL','hudSym'], done:s=>s.cm.hud, first:s=>need(s,'rwr') || page(s,'hud') },
    { g:G2, t:'<b>29</b> at 12 o\'clock, near the <b>outer circle</b>: he is searching', note:'29 is a MiG-29, a Su-27 or a Su-33. The hat means an aircraft. How near the middle he stands is how dangerous he is, and not how far: out there he only looks for you. Two beeps said that he is new.',
      view:'hud', tgt:'hudDdiL', look:SEE, done:s=>him(s)==='search' || done(s), wait:s=>him(s)==='search' || done(s) ? '' : 'He is past that already. After this missile he searches again.', first:seesHim },
    { g:G2, t:'29 close to the <b>middle circle</b>, with an <b>arc under it</b>: he has locked you', note:'He has moved in, and tracks you. The line on the HUD is long and dashed now, it beeps on and on, and on the front panel the light AI comes on. Get ready to turn.',
      view:'hud', tgt:'hudDdiL', look:SEE, done:s=>him(s)==='launch' || lockedFor(s, 4) || done(s), wait:s=>him(s)==='launch' || lockedFor(s, 4) || done(s) ? '' : him(s)==='track' ? 'He has you locked.' : 'He is searching.', first:s=>done(s) ? '' : set(s) || seesHim(s) },
    { g:G2, t:'29 <b>inside the middle circle</b>, fast beeps: a missile', note:'It is on its way to you, and he guides it with his radar. A heat seeker gives no such warning: that one you have to see.',
      view:'hud', tgt:'hudDdiL', look:SEE, done:s=>missileAt(s) || done(s), wait:s=>missileAt(s) || done(s) ? '' : him(s)==='search' ? 'He is searching.' : 'He has you locked.', first:s=>done(s) ? '' : set(s) || seesHim(s) },
    { g:G3, t:'Turn hard left, until <b>29 is at 3 o\'clock</b>', note:'That is the beam: you fly across him, and to his radar you are no faster than the ground behind you. That is where it loses you. Stop there, do not turn past it. Here the jet turns by itself.',
      view:'hud', tgt:'hudDdiL', look:SEE, done:s=>missileAt(s) && abeam(s) || done(s), wait:s=>missileAt(s) && abeam(s) || done(s) ? '' : missileAt(s) ? 'Turning.' : 'He shoots again.', first:s=>done(s) ? '' : seesHim(s) },
    { g:G3, t:'Dispense Switch — <b>AFT</b>', key:'D', note:'On the throttle: program 1. C on the EW page counts down. Chaff is a cloud of foil, and on the beam his radar would rather look at that.',
      view:'hud', tgt:'dispenseSw', look:SEE, done:s=>s.cm.out>=6 || done(s), first:s=>done(s) ? '' : set(s) },
    { g:G3, t:'29 is back near the <b>outer circle</b>', note:'The arc and the beeps are gone: he has lost you. If they stay, hold the beam and push the switch again.',
      view:'hud', tgt:'hudDdiL', look:SEE, done:settledDown, wait:s=>settledDown(s) ? '' : done(s) ? 'He has lost you.' : 'Hold him at 3 o\'clock.', first:s=>done(s) ? '' : set(s) || (s.cm.out>=6 || s.cm.run?.p==='aft' ? '' : 'dispenseSw') },
    { g:G3, t:'Turn back in: <b>29 at 12 o\'clock</b>', note:'He has shot and missed, and now he has to worry. Short of fuel or missiles? Then go on turning and leave.',
      view:'hud', tgt:'hudDdiL', look:SEE, done:s=>done(s) && nose(s), wait:s=>nose(s) ? '' : 'Turning.', first:seesHim },
    safe('4 · Safe'),
  ].map(patient)),
};
function nose(s) { return Math.abs(((s.fight.foes[0].brg - s.air.hdg) % 360 + 540) % 360 - 180) < 8; }
