/* F-14B · M61 gun, air to ground, with the TCS on the VDI: the guide's pages 371 to 373 and 308 to 309. */
import { groundSetup } from '../systems.js';
import { GROUP, steps as held, first, ARM, MODE, SWEEP, swung, aimedRun, HIT, SAFE } from './ag-common.js';

export const meta = {
  id: 'gun-ag',
  phase: 'combat',
  group: GROUP,
  crew: 'pilot',
  name: 'M61 gun · Air to ground',
  brief: 'A 20 to 30° dive with the gun, and the TCS picture on the VDI. The impact point is a diamond while you are too far, and a cross when you are near enough to fire.',
  view: 'hud',
  fight: 'ground',
  ending: { title: 'Good burst', sub: 'The trucks burn, and the switches are safe.' },
};

export const setup = sim => groundSetup(sim, 'gun-ag');

/* the headings of the others do not fit: here the wings come before the last switches (371) */
const under = (g, ...list) => list.map(st => ({ ...st, g }));
const [IDLE, BRAKE, ...RUN] = aimedRun('A short burst. The ROUNDS counter counts down in tens, and the figure under the G is its hundreds.', 'Trigger, <b>second stage</b>: a burst');

export const steps = held([
  ...under('1 · Arm', ARM, MODE('The HUD shows the height scale.'),
    SWEEP, swung('rate'),
    { t:'GUN RATE — <b>LOW</b>', note:'The guide recommends the low rate for targets on the ground.', tgt:'hudGunRate', view:'hud', look:['hudMain'], first:first('rate'), done:s=>s.sw.gunRate==='low' },
    { t:'Weapon selector — hold it in, cycle UP to <b>GUN</b>', note:'It is on the stick. The HUD shows G, and under it the hundreds of rounds.', tgt:'weaponSel', way:s=>s.sw.weaponSel==='off' ? 'UP' : 'DOWN', view:'hud', look:['hudMain'], first:first('gun'), done:s=>s.sw.weaponSel==='gun' },
    { t:'AIR SOURCE — <b>BOTH ENG</b>', note:'The gun works with bleed air from the engines.', tgt:'airSource', view:'consoles', first:first('air'), done:s=>s.sw.airSource==='both' },
    { t:'VDI MODE — <b>TV</b>', note:'The TCS picture comes up on the VDI. In the dive it looks where the rounds would go.', tgt:'vdiMode', view:'front', look:['scVdi'], first:first('vdi'), done:s=>s.sw.vdiMode==='tv' }),
  ...under('2 · Dive', IDLE, BRAKE),
  ...under('3 · Attack', ...RUN,
    HIT('A small picture from outside. A miss says how far, and you come round for another run.'),
    { t:'See the <b>rounds left</b>', note:'On the ROUNDS counter, right of the front panel.', view:'front', look:['dgRounds'], done:()=>false, ack:true, hold:6 }),
  ...under('4 · Safe', SAFE),
]);
