/* F-14B · Zuni rockets: the guide's pages 367 to 370. */
import { groundSetup } from '../systems.js';
import { GROUP, steps as held, JESTER, ARM, selOff, MODE, flags, SWEEP, swung, aimedRun, HIT, SAFE } from './ag-common.js';

export const meta = {
  id: 'zuni',
  phase: 'combat',
  group: GROUP,
  crew: 'pilot',
  name: 'Zuni rockets · CCIP',
  brief: 'A 20 to 30° dive. The impact point is a diamond while you are too far, and a cross when you are near enough to fire.',
  view: 'hud',
  fight: 'ground',
  ending: { title: 'Good hit', sub: 'The rockets were on the trucks, and the switches are safe.' },
};

export const setup = sim => groundSetup(sim, 'zuni');

export const steps = held([
  JESTER.zuni(), JESTER.plt('single'), JESTER.single(), JESTER.fuze('ripple', 'rockets'), JESTER.ripple(), JESTER.timer(),
  ARM, selOff('Rockets'), MODE('The HUD shows ORD and the height scale.'),
  flags(['1B', '3', '6', '8B'], '1B, 3, 6 and 8B'),
  SWEEP, swung('des'),
  ...aimedRun('Four rockets leave, one after the other. Rockets go with the trigger, not with STORE RELEASE.', 'Trigger, <b>second stage</b>'),
  HIT('A small picture from outside. A miss says how far, and you come round for another run.'),
  SAFE,
]);
