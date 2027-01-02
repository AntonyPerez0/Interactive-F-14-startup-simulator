/* F-14B · MK-82, Computer Pilot (CCIP): the guide's pages 357 to 361. */
import { groundSetup } from '../systems.js';
import { GROUP, steps as held, first, still, JESTER, ARM, SEL, MODE, FLAGS, SWEEP, SWEPT, HIT, SAFE, IDLE, BRAKE, MIL } from './ag-common.js';
import { owes, good, coming, shoot, after, climbs, aiming, pipperUp, onHim, untilOn } from '../strike.js';

export const meta = {
  id: 'mk82-ccip',
  phase: 'combat',
  group: GROUP,
  crew: 'pilot',
  name: 'MK-82 · CCIP, Computer Pilot',
  brief: 'A 40° dive. The computer shows on the HUD where a bomb would hit if it left now: let it run up to the trucks.',
  view: 'hud',
  fight: 'ground',
  ending: { title: 'Good hit', sub: 'A pair of MK-82 on the trucks, and the switches are safe.' },
};

export const setup = sim => groundSetup(sim, 'mk82-ccip');

const dive = (t, note, more) => ({ g:'4 · Attack', t, note, view:'hud', look:['hudMain'], first:s=>good(s) ? '' : owes(s), way:still, ...more });

export const steps = held([
  JESTER.ord(), JESTER.plt(), JESTER.pairs(), JESTER.fuze(), JESTER.sta(),
  ARM, SEL, MODE('The HUD shows the bomb fall line, ORD and the height scale.'), FLAGS,
  SWEEP, SWEPT,
  IDLE, BRAKE,
  dive('The nose goes down into a <b>40° dive</b>', 'The trainer rolls you in when the switches are right. In the dive the stick is yours, on the pad in the corner or the arrow keys; let go and you are flown on.',
    { done:s=>good(s) || aiming(s) && s.air.pitch < -34, wait:s=>good(s) ? '' : coming(s) }),
  dive('The <b>impact point</b> comes up from the foot of the HUD', 'Two short dashes on the bomb fall line, with a gap for the line between them. It shows when you are low enough.',
    { done:s=>good(s) || pipperUp(s), wait:s=>good(s) || pipperUp(s) ? '' : coming(s) || 'It is still under the glass.' }),
  dive('Lay the line over the trucks and let the <b>impact point run up to them</b>', 'They stand at the centre of the round field, small from up here. Do not push the nose to pull the point there: it climbs the line by itself as you come down.',
    { done:s=>good(s) || onHim(s), wait:s=>good(s) || onHim(s) ? '' : untilOn(s) }),
  { g:'4 · Attack', t:'STORE RELEASE — <b>PRESS</b>, once', note:'The red button on top of the stick, not the trigger. One bomb leaves station 3 and one station 6.', key:'RALT + SPACE', view:'hud', look:['hudMain'], tgt:'storeRel',
    first:s=>good(s) ? '' : owes(s), done:s=>good(s), wait:s=>good(s) ? '' : untilOn(s), way:still },
  MIL,
  { g:'4 · Attack', t:'<b>Pull up</b>, wings level', note:'The trainer pulls you out. Your own bombs are under you.', view:'hud', look:['hudMain'], first:s=>shoot(s), done:s=>climbs(s), wait:s=>climbs(s) ? '' : after(s), way:still },
  HIT('A small picture from outside: he is under you by now. A miss says how far, and you come round for another run.'),
  SAFE,
]);
