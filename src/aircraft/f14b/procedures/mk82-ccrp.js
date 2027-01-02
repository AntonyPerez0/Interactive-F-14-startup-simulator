/* F-14B · MK-82, Computer Target (CCRP): the guide's pages 357 and 362 to 366. */
import { groundSetup } from '../systems.js';
import { GROUP, steps as held, still, JESTER, ARM, SEL, MODE, FLAGS, SWEEP, SWEPT, HIT, SAFE } from './ag-common.js';
import { owes, good, coming, shoot, marked, lined, aiming, lowerCue, timeToGo, wayOf } from '../strike.js';

export const meta = {
  id: 'mk82-ccrp',
  phase: 'combat',
  group: GROUP,
  crew: 'pilot',
  name: 'MK-82 · CCRP, Computer Target',
  brief: 'Level. You designate the spot with a diamond on the HUD, hold STORE RELEASE, and the computer lets the bombs go.',
  view: 'hud',
  fight: 'ground',
  ending: { title: 'Good hit', sub: 'The computer let go at the right moment, and the switches are safe.' },
};

export const setup = sim => groundSetup(sim, 'mk82-ccrp');

const hud = (t, note, more) => ({ g:'4 · Attack', t, note, view:'hud', look:['hudMain'], ...more });
const read = (t, note, more) => hud(t, note, { first:s=>good(s) ? '' : owes(s), way:still, ...more });
const des = (t, note, done, upTo) => hud(t, note, { tgt:'tgtDes', first:s=>good(s) ? '' : owes(s, upTo), done, way:wayOf, wait:s=>good(s) || done(s) ? '' : coming(s) || (s.g.goal !== null && !s.strike.mark ? 'The diamond is on its way down the line.' : '') });
const held_ = s => s.g.held || good(s);
const cue = s => coming(s) || (timeToGo(s) === null ? '' : `Wait: ${Math.max(0, Math.ceil(timeToGo(s)))} s to the release.`);

export const steps = held([
  JESTER.ord(), JESTER.tgt(), JESTER.pairs(), JESTER.fuze(), JESTER.sta(),
  ARM, SEL, MODE('A diamond sits on the velocity vector, with the bomb fall line through it.'), FLAGS,
  SWEEP, SWEPT,
  read('Turn until the <b>bomb fall line</b> runs through the trucks', 'Fly it with the pad in the corner or the arrow keys, or let go and you are turned on to them. The trucks are dead ahead at the centre of a round field, small this far out.',
    { first:s=>good(s) ? '' : owes(s, 'des'), done:s=>good(s) || marked(s) || aiming(s) && lined(s), wait:s=>good(s) || marked(s) || aiming(s) && lined(s) ? '' : coming(s) || 'Bring the line on to the trucks.' }),
  des('TARGET DESIGNATE — <b>DOWN</b> (VSL LO)', 'On the left wall above the throttles. The diamond slides down the line until it is on the trucks; UP (VSL HI) brings it back. Here one press moves it there.',
    s => good(s) || marked(s) || s.g.onHim, 'des'),
  des('TARGET DESIGNATE — <b>FORWARD</b> (PAL): designate', 'The diamond then stays on that spot of the ground, and the bombs go there.', s => good(s) || marked(s), 'des'),
  read('Fly level, <b>velocity vector on the bomb fall line</b>', 'The line now goes through what you designated.',
    { done:s=>good(s) || aiming(s) && lined(s), wait:s=>good(s) || aiming(s) && lined(s) ? '' : coming(s) || 'Bring the velocity vector on to the line.' }),
  read('The <b>lower solution cue</b> comes down the line', 'A short dash, from the top of the line. It says: get ready.',
    { done:s=>held_(s) || lowerCue(s), wait:s=>held_(s) || lowerCue(s) ? '' : cue(s) }),
  hud('STORE RELEASE — <b>press and HOLD</b>', 'The red button on top of the stick. Here it stays in after one press; in DCS your thumb stays on it until the bombs have gone. A short press drops nothing.',
    { key:'RALT + SPACE', tgt:'storeRel', first:s=>good(s) ? '' : owes(s), done:s=>held_(s), wait:s=>held_(s) || lowerCue(s) ? '' : cue(s), way:still }),
  hud('The <b>upper solution cue</b> meets the velocity vector: the bombs go', 'Keep holding, and keep level. The computer lets go by itself.',
    { first:s=>s.g.held ? '' : shoot(s), done:s=>good(s), wait:s=>good(s) ? '' : s.g.held ? `Held. It lets go by itself: ${Math.max(0, Math.ceil(timeToGo(s) ?? 0))} s.` : cue(s), way:still }),
  hud('Let go of <b>STORE RELEASE</b>', 'They are away.', { tgt:'storeRel', done:s=>s.sw.storeRel==='out' }),
  HIT('The trainer turns you off. The trucks are behind and under you, so the picture is from outside.', 'Turn off, and <b>see the impact</b>'),
  SAFE,
]);
