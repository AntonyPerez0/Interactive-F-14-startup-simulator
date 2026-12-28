/* F-14B · AIM-7M SPARROW — Chuck's guide Part 10 section 3.6, pages 409 and 410; Jester's menu, pages 12 and 300.
   It goes where your radar says that he is, so the lock has to stay all the way to impact. */
import { bvrSetup } from '../systems.js';
import { BVR, KEEP, MSL, TRAY, guarded, wants } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'sparrow', 'sp').sw, { modeStp:'brsit', radarMode:'rws', elBars:'4' });
export const meta = { id:'aa-sparrow', crew:'pilot', phase:'combat',
                      name:'AIM-7M Sparrow', view:'front', scramble:[], keep:KEEP,
                      brief:'Jester locks him, you steer, and the lock stays until it hits.',
                      ending:{ title:'Fox One', sub:'You held the lock all the way in.' } };

const UP = 'gens hud arm aa prep sp norm', ALL = UP + ' air stt';
export const steps = guarded([
MSL.arm, MSL.aa,
{ ...BVR.prep, look:['flSta1B', 'flSta8B'], note:'The jet starts to prepare the Sparrows and the Phoenixes. That takes about 2 minutes, so it comes before everything else you do for the shot.' },
{ ...BVR.tid, note:'It puts the picture from Jester’s big display on yours, the one under the VDI. Something to look at while the missiles warm.' },
BVR.there('You are the small circle at the foot. He is the dot under the caret, off to the left and coming at you.'),
{ g:'1 · Set Up', t:'Weapon selector — hold it in, cycle UP to <b>SP</b>', note:'SP and PH are one position: press again there and you have the Phoenix. The HUD says SP, with 2 under it.',
  look:['hudMain'], view:'hud', ...TRAY, tgt:'weaponSel', first:wants('arm aa prep'), done:s=>s.sw.weaponSel==='sp' },
MSL.norm('NORM shoots at the one that the radar has locked. BRSIT goes for the strongest echo in front of you, whoever that is.', 'gens hud arm aa prep sp'),
BVR.white('White is ready. 1B is checkered, and goes first; 3 is a Phoenix. No need to sit it out: run the clock at 4× or 16×, and put it back to 1× after.', ['hudSta1B', 'hudSta3'], UP),
BVR.lock('BEYOND VISUAL RANGE, STT LOCK, ENEMY TARGET AHEAD. In the air a single A brings up a shorter menu, where STT LOCK is 2. Your own PAL would do as well, but he is more than its 20° off the nose.', UP + ' air'),
BVR.adl('The datum line, the ADL, is the small + on the HUD. He is off to the left, so turn left, until the diamond comes on to the glass.', ALL),
BVR.tee('The T, upside down, says where to fly. The circle is the ASE, how far off you may still shoot: the nearer he is, the smaller it gets.', ALL),
BVR.range('The upright bar on the VDI is range, 50 miles at the top. The mark on its left is he, the two on its right are your longest and your shortest shot. The red HOT TRIG says that it will go.', ALL),
MSL.fire('Fox one. It leaves from 1B, and 8B is next.', ALL),
MSL.hit('<b>Keep the lock</b> until it hits', 'The missile follows your radar. Keep him in front of you and leave the switches alone: if the lock goes, the missile is lost.', ALL),
MSL.safe,
]);
