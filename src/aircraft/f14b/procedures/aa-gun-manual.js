/* F-14B · M61 GUN, the sight in manual — Chuck's guide Part 10 section 3.1, pages 400 and 401. */
import { bvrSetup } from '../systems.js';
import { GUN, KEEP, guarded, wants } from './aa-common.js';

export const setup = sim => { Object.assign(bvrSetup(sim, 'gunm', 'gun').sw, { airSource:'off', gunLead:'025' }); };
export const meta = { id:'aa-gun-manual', crew:'pilot', phase:'combat',
                      name:'Gun · manual sight', view:'front', scramble:[], keep:KEEP.filter(id => id !== 'airSource'),
                      brief:'A cross that does not move, set by hand. No range, no lead.',
                      ending:{ title:'Guns, Guns, Guns', sub:'One fixed cross, and he was on it.' } };

const ALL = 'gens hud arm aa lead gun air manual';
export const steps = guarded([
GUN.arm, GUN.aa, GUN.rate,
{ g:'1 · Set Up', t:'Gunsight elevation lead — <b>053</b> mils',
  note:'The knob at the right edge, with its window over it. It sets how high the fixed cross stands: 53 mils is about 3° above the ADL, the small + on the HUD.',
  look:['dgElevLead'], tgt:'gunLead', view:'front', done:s=>s.sw.gunLead==='053' },
GUN.select('2 · The Sight', 'It is on the stick. G comes up on the HUD, with 6 under it: 600 rounds. The sight that comes with it is the computed one: a cross and a diamond that move.'),
{ g:'2 · The Sight', ...GUN.air, note:'The gun needs bleed air to work. Look for this before every fight.' },
{ g:'2 · The Sight', t:'CAGE/SEAM — <b>PRESS</b>',
  note:'It is on the throttle. The diamond goes, and the cross stands still 3° above the ADL. That is manual.',
  look:['hudMain'], view:'hud', ctx:['weaponSel'], first:wants('gens hud arm aa lead gun air'), tgt:'cageSeam', done:s=>!!s.bvr && s.bvr.manual },
GUN.aim('Fly the <b>cross on to him</b>, from close behind', 'It knows neither his range nor your turn. So it is a shot for somebody who flies straight and has not seen you.', ALL),
GUN.fire('All the way in. HOT TRIG on the panel says that the gun is ready. If you miss, put the cross back on him, then squeeze.', ALL),
GUN.burns, GUN.safe,
]);
