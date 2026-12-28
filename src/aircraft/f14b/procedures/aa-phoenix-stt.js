/* F-14B · AIM-54 PHOENIX, one target — Chuck's guide Part 10 section 3.7, pages 413 to 419 (the flashing TTI is in the table on 419); Jester's menu, pages 12 and 300.
   From the front seat, with a single target track. Your radar guides it until it is active: then it finds its own way. */
import { active, bvrSetup, downed } from '../systems.js';
import { BVR, KEEP, MSL, TRAY, guarded, wants } from './aa-common.js';

/* the back seat has looked after its switches: cooling for the missiles is on (step 3 of the guide) */
export const setup = sim => Object.assign(bvrSetup(sim, 'phoenix', 'ph', true).sw, { modeStp:'brsit', radarMode:'rws', elBars:'4', azScan:'40', liquidCool:'awg9aim54', mslGate:'noseqtr' });
export const meta = { id:'aa-phoenix-stt', crew:'pilot', phase:'combat',
                      name:'AIM-54 Phoenix · single target', view:'front', scramble:[], keep:KEEP,
                      brief:'One locked target, the steering T, a held trigger, and the seconds to impact.',
                      ending:{ title:'Fox Three', sub:'Out of sight, and down.' } };

const UP = 'gens hud arm aa prep ph norm', ALL = UP + ' air stt';
const out = s => s.fight.shots.find(k => !k.at_me && !k.blind && k.t < k.tof);
export const steps = guarded([
MSL.arm, MSL.aa,
{ ...BVR.tid, note:'It repeats the big display of the back seat on the one under your VDI. That is where you see how long your missile still has to go.' },
{ ...BVR.prep, look:['flSta3', 'flSta4', 'flSta5', 'flSta6'], note:'About 2 minutes, for the Phoenixes and the Sparrows. A Phoenix also wants Liquid Cooling, forward. That switch is in the back seat, and Jester has it on.' },
BVR.there('You are the small circle at the foot, he is the dot under the caret, off to the right. The figure on his left is his height in tens of thousands of feet: 3 is 25,000 to 34,999.'),
{ g:'1 · Set Up', t:'Weapon selector — hold it in, cycle UP to SP/PH, then <b>press again for PH</b>', note:'Sparrow and Phoenix are one position, and a press goes from one to the other. The HUD says PH, with 4 under it.',
  look:['hudMain'], view:'hud', ...TRAY, tgt:'weaponSel', first:wants('arm aa prep'), done:s=>s.sw.weaponSel==='ph' },
MSL.norm('NORM shoots at the one that the radar has locked. BRSIT goes for the strongest echo in front of you, whoever that is.', 'gens hud arm aa prep ph'),
BVR.white('White is ready. 4 is checkered: that one goes first. Run the clock at 4× or 16×, and put it back to 1× after.', ['hudSta3', 'hudSta4', 'hudSta5'], UP),
BVR.lock('BEYOND VISUAL RANGE, STT LOCK, ENEMY TARGET AHEAD. In the air a single A brings up a shorter menu, where STT LOCK is 2. He is too far away for your own PAL.', UP + ' air'),
BVR.adl('The datum line, the ADL, is the small + on the HUD. He is off to the right, so turn right, until the diamond comes on to the glass.', ALL),
BVR.tee('The T, upside down, says where to fly. The circle is the ASE, how far off you may still shoot. It is big now, because he is far away.', ALL),
BVR.range('On the upright bar the mark on the left is he. He has to be under your longest shot, the upper mark on the right, and over the shortest. The red HOT TRIG says that it will go.', ALL),
MSL.leave(MSL.fire('A Phoenix wants a long pull, or it stays where it is. It drops from under the body, and then the motor lights.', ALL, '<b>Trigger, second stage</b> — hold it 3 to 4 seconds'), ALL, 'There it goes.'),
BVR.tti('On the HSD: the <b>TTI</b>, to the right of him', 'Time to impact, in seconds. He is bright now, and PH 3 says how many you have left.', ALL, s=>s.bvr.flew > 12 && s.sw.hsdMode==='tid' || downed(s)>0),
BVR.tti('<b>Keep the lock</b> until the TTI flashes', 'Until then your radar guides the missile. When the figure flashes it has gone active: it looks for him by itself, and you may turn away. That is what pitbull means.', ALL,
  s=>{ const o = out(s); return !!o && s.sw.hsdMode==='tid' && active(s, o) && o.tof - o.t < o.tof * 10 / o.rng0 - 4 || downed(s)>0; }),
BVR.tti('Watch it in', 'He goes off the HSD when it gets there.', ALL, s=>s.fight.foes[0].gone > 2.5),
{ ...MSL.safe, tgt:'masterArm', view:'front' },
]);
