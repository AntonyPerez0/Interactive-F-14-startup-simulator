/* F-14B · AIM-9M SIDEWINDER, without the radar — Chuck's guide Part 10 section 3.4, pages 405 and 406. */
import { bvrSetup, cooling, coolText, seamLock, holds, heldFor, offNose } from '../systems.js';
import { KEEP, MSL, TRAY, guarded, left, wants } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'sidewinder', 'sw').sw, { modeStp:'brsit' });
export const meta = { id:'aa-sidewinder', crew:'pilot', phase:'combat',
                      name:'AIM-9M Sidewinder · without radar', view:'front', scramble:[], keep:KEEP,
                      brief:'Cool it, point the nose, press SEAM, wait for the high tone.',
                      ending:{ title:'Fox Two', sub:'On tone alone. He never heard a radar.' } };

const UP = 'gens hud arm aa cool sw norm', ALL = UP + ' seam';
const close = s => s.fight.foes[0].rng < 1.7;
export const steps = guarded([
MSL.arm, MSL.aa, MSL.cool, MSL.sw,
MSL.norm('NORM gives you SEAM: the seeker may leave the datum line and follow him, up to 40° off it. At BRSIT it only looks straight ahead.', 'gens hud arm aa cool sw'),
{ g:'2 · Get the Tone', t:'Bring the <b>small +</b> on the HUD on to him',
  note:'The small + is the datum line, the ADL. You point the missile with the nose, and within 20° will do. A low growl means that the seeker is searching. To hear it, sound has to be on: key M.',
  look:['hudMain'], view:'hud', ...TRAY, first:wants(UP), wait:s=>left(s) ? '' : offNose(s) > 5 ? 'Bringing the nose round to him.' : coolText(s), done:s=>offNose(s) <= 5 && !cooling(s) || left(s) },
{ g:'2 · Get the Tone', t:'CAGE/SEAM — <b>press</b>',
  note:'It is on the throttle. SEAM LOCK lights, and for 4.5 seconds the seeker is free to look for something hot. If it finds nobody the light goes out: press again.',
  look:['hudAcm', 'hudMain'], view:'hud', ...TRAY, first:wants(UP), wait:s=>left(s) ? '' : coolText(s) || (seamLock(s) && !holds(s) ? 'The seeker is looking.' : ''),
  tgt:s=>cooling(s) || seamLock(s) ? null : 'cageSeam', done:s=>holds(s) || left(s) },
{ g:'2 · Get the Tone', t:'<b>High tone</b>, and SEAM LOCK stays lit',
  note:'The growl has turned into a loud, high screech: the seeker is on him, and the big cross follows him. Without the radar the HUD gives no range, so judge it by his size.',
  look:['hudMain', 'hudAcm'], view:'hud', ...TRAY, first:s=>left(s) ? '' : wants(ALL)(s), wait:s=>left(s) || !holds(s) ? '' : close(s) ? '' : 'Closing in behind him.', done:s=>heldFor(s, 7) && close(s) || left(s) },
MSL.fire('Fox two. It leaves from 1A. The 2 on the HUD turns into a 1, and window 8A is checkered: the other wing is next.', ALL),
MSL.hit('Watch it in', 'It looks after itself. You are free to turn away.', ALL),
MSL.safe,
]);
