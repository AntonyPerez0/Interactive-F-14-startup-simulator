/* F-14B · M61 GUN, the computed sight with a radar lock by PAL — Chuck's guide Part 10 section 3.3, pages 403 and 404, and PAL, page 298. */
import { bvrSetup, target, downed, radarText, readFor } from '../systems.js';
import { GUN, KEEP, guarded, sel, wants } from './aa-common.js';

export const setup = sim => { Object.assign(bvrSetup(sim, 'gunr', 'gun').sw, { radarMode:'rws' }); };
export const meta = { id:'aa-gun-radar', crew:'pilot', phase:'combat',
                      name:'Gun · with radar lock', view:'front', scramble:[], keep:KEEP,
                      brief:'One switch forward, the radar locks him, the cross goes on the diamond.',
                      ending:{ title:'Guns, Guns, Guns', sub:'One switch, one lock, one burst.' } };

const UP = 'gens hud arm aa gun air rtgs', ALL = UP + ' lock';
export const steps = guarded([
GUN.arm, GUN.aa, GUN.rate,
GUN.select('2 · Lock Him', 'It is on the stick. G comes up on the HUD, with 6 under it: 600 rounds. The cross and the diamond are for 1,000 and 2,000 ft until you have a lock.'),
{ g:'2 · Lock Him', ...GUN.air, t:'Air source — check <b>BOTH ENG</b>', note:'It is where it should be. The gun needs bleed air to work, and the radar needs it for cooling.', tgt:undefined, look:['airSource'],
  first:wants('air') },
{ g:'2 · Lock Him', t:'Target Designate Switch — <b>FORWARD</b>',
  note:'By the throttles, on the left wall. Forward is PAL: the radar looks 20° to each side of the nose and locks the first one it finds within 15 miles.',
  look:['hudMain'], view:'hud', ...sel, first:wants(UP), tgt:s=>s.rio.wcsUp ? 'tgtDes' : null, wait:radarText, done:s=>!!target(s) || !!s.bvr.pal && s.bvr.pal.m==='pal' || downed(s)>0 },
{ g:'2 · Lock Him', t:'Wait until the <b>diamond sits on him</b>',
  note:'It runs with the antenna while that looks for him. On him it stops, and two scales come up.',
  look:['hudMain'], view:'hud', ...sel, first:wants(ALL), wait:s=>target(s) || downed(s) ? '' : radarText(s) || 'The radar is looking for him.', done:s=>!!target(s) && readFor(s, 2) || downed(s)>0 },
{ g:'2 · Lock Him', t:'Read them: <b>closing</b> on the left, <b>range</b> on the right',
  note:'Left is in hundreds of knots: 0, and 10 at the top. Right is in miles, and the figure at its top says how many: 5, or 1 when he is near. The marks > and < are his.',
  look:['hudMain'], view:'hud', ...sel, first:wants(ALL), wait:radarText, done:s=>(!!target(s) || downed(s)>0) && readFor(s, 12) },
GUN.aim('Pull until the <b>cross is on the diamond</b>', 'With his range from the radar the cross is where the bullets go. The diamond is on him.', ALL),
GUN.fire('All the way in, while the cross sits on the diamond and not while it swings through it. HOT TRIG says that the gun is ready.', ALL),
GUN.burns, GUN.safe,
]);
