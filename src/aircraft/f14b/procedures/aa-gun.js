/* F-14B · M61 GUN, the computed sight without a radar lock — Chuck's guide Part 10 section 3.2, page 402. */
import { bvrSetup, readFor } from '../systems.js';
import { GUN, KEEP, guarded, sel, wants } from './aa-common.js';

export const setup = sim => { Object.assign(bvrSetup(sim, 'gun', 'gun').sw, { airSource:'off' }); };
export const meta = { id:'aa-gun', crew:'pilot', phase:'combat',
                      name:'Gun · computed sight', view:'front', scramble:[], keep:KEEP.filter(id => id !== 'airSource'),
                      brief:'No radar: the cross leads for 1,000 ft, the diamond for 2,000.',
                      ending:{ title:'Guns, Guns, Guns', sub:'He is down, and the gun is safe.' } };

const ALL = 'gens hud arm aa gun air rtgs';
export const steps = guarded([
GUN.arm, GUN.aa, GUN.rate,
GUN.select('2 · The Sight', 'It is on the stick. G comes up on the HUD, with 6 under it: 600 rounds. The computed sight, RTGS, comes with the gun by itself.'),
{ g:'2 · The Sight', ...GUN.air, note:'The gun needs bleed air to work. Look for this before every fight.' },
{ g:'2 · The Sight', t:'Read the two marks: <b>cross 1,000 ft</b>, <b>diamond 2,000 ft</b>',
  note:'Each is where your rounds are at that range, and both move as you turn. The small + is only the gun datum line, the ADL. There is no lock, so nothing on the HUD tells you how far he is.',
  look:['hudMain','hudAcm'], view:'hud', ...sel, first:wants(ALL), done:s=>readFor(s, 12) },
GUN.aim('Pull until he is <b>between the cross and the diamond</b>', 'He breaks, you follow. As far off as 2,000 ft he belongs on the diamond, at 1,000 ft on the cross. Judge the range by his size.', ALL),
GUN.fire('All the way in. Close in, put the cross on him. HOT TRIG on the panel says that the gun is ready. If you miss, line him up again, then squeeze.', ALL),
GUN.burns, GUN.safe,
]);
