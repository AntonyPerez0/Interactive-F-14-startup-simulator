/* F-14B · AIM-9M SIDEWINDER, with a radar lock by PAL — Chuck's guide Part 10 section 3.5, pages 407 and 408, and PAL, page 298. */
import { bvrSetup, target, downed, cooling, coolText, seamLock, holds, radarText, readFor, inRange } from '../systems.js';
import { KEEP, MSL, TRAY, guarded, left, wants } from './aa-common.js';

export const setup = sim => Object.assign(bvrSetup(sim, 'nine', 'sw').sw, { modeStp:'brsit', radarMode:'rws' });
export const meta = { id:'aa-sidewinder-radar', crew:'pilot', phase:'combat',
                      name:'AIM-9M Sidewinder · with radar lock', view:'front', scramble:[], keep:KEEP,
                      brief:'PAL locks him, SEAM gives the tone, the T goes into the circle.',
                      ending:{ title:'Fox Two', sub:'The radar gave the range, the tone gave the shot.' } };

const UP = 'gens hud arm aa cool sw norm air', RAD = UP + ' lock', ALL = RAD + ' seam', tray = { ctx: [...TRAY.ctx, 'tgtDes'] };
const has = s => !!target(s) || downed(s) > 0, once = list => s => left(s) ? '' : wants(list)(s);
export const steps = guarded([
MSL.arm, MSL.aa, MSL.cool, MSL.sw,
MSL.norm('NORM gives you SEAM: the seeker may leave the datum line and follow him, up to 40° off it.', 'gens hud arm aa cool sw'),
{ g:'2 · Lock Him', t:'Target Designate Switch — <b>FORWARD</b>',
  note:'By the throttles, on the left wall. Forward is PAL: the radar looks 20° to each side of the nose and locks the first one it finds within 15 miles.',
  look:['hudMain'], view:'hud', ...tray, first:wants(UP), tgt:s=>s.rio.wcsUp ? 'tgtDes' : null, wait:radarText, done:s=>has(s) || !!s.bvr.pal && s.bvr.pal.m==='pal' },
{ g:'2 · Lock Him', t:'<b>Diamond on him</b>: read closing rate and range',
  note:'The diamond runs with the antenna and stops on him. The scale on the left is how fast you close, in hundreds of knots. The one on the right is range in miles, 5 at the top. The marks < and > are his.',
  look:['hudMain'], view:'hud', ...tray, first:once(RAD), wait:s=>has(s) ? '' : radarText(s) || 'The radar is looking for him.', done:s=>has(s) && readFor(s, 9) || left(s) },
{ g:'2 · Lock Him', t:'CAGE/SEAM — <b>press</b>',
  note:'It is on the throttle. SEAM LOCK lights and stays lit, the growl turns into a high screech, and the big cross goes on to the diamond: radar and seeker have the same man.',
  look:['hudAcm', 'hudMain'], view:'hud', ...tray, first:once(RAD), wait:s=>left(s) ? '' : coolText(s) || radarText(s) || (seamLock(s) && !holds(s) ? 'The seeker is looking.' : ''),
  tgt:s=>cooling(s) || seamLock(s) || radarText(s) ? null : 'cageSeam', done:s=>s.bvr.held > 1 || left(s) },
{ g:'3 · Shoot', t:'On the VDI: steer the <b>T into the dark circle</b>',
  note:'The T, upside down, says where to fly: it is to the left, so turn left. The circle is the ASE, how far off you may still shoot. It gets smaller as you close.',
  look:['hudVdi'], view:'hud', ...tray, first:once(ALL + ' vdi'), wait:s=>left(s) || s.bvr.tuned ? '' : radarText(s) || 'Turning towards him.', done:s=>s.bvr.tuned > 1 || left(s) },
{ g:'3 · Shoot', t:'Range bar: his mark <b>between the two</b>',
  note:'The upright bar on the VDI is range, 0 at the foot. The mark on its left is he. The two on its right are your longest and your shortest shot.',
  look:['hudVdi'], view:'hud', ...tray, first:once(ALL + ' vdi'), wait:s=>left(s) ? '' : radarText(s) || (inRange(s) ? '' : 'Closing.'), done:s=>inRange(s) && s.bvr.tuned > 9 || left(s) },
MSL.fire('Fox two, on the high tone. It leaves from 1A, and 8A is next.', ALL),
MSL.hit('Watch it in', 'It does not need the radar any more. The diamond shows where to look.', ALL),
MSL.safe,
]);
