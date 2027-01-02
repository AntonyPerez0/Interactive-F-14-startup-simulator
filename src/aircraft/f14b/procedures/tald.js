/* F-14B · TALD decoy: the guide's pages 395 to 399, with 430 for the warning receiver. */
import { groundSetup } from '../systems.js';
import { GROUP, steps as held, first, still, JESTER, ARM, selOff, MODE, flags, SAFE } from './ag-common.js';
import { owes, released, calm, nosed, untilNosed, untilGone, lets, opened, drawn } from '../strike.js';

export const meta = {
  id: 'tald',
  phase: 'combat',
  group: GROUP,
  crew: 'pilot',
  name: 'TALD decoy',
  brief: 'Two SA-6 sites ahead. You find them on the warning receiver, turn the nose at them, and let a decoy glide in for them to fire at.',
  view: 'hud',
  fight: 'decoy',
  ending: { title: 'They took it', sub: 'The sites fire at the decoy, and the switches are safe.' },
};

export const setup = sim => groundSetup(sim, 'tald');

const STA = ['3', '4', '5', '6'], FLAGS = flags(STA, '3, 4, 5 and 6', 'hsd');
const read = (g, t, note, look, more) => ({ g, t, note, view:'hud', look, first:s=>released(s) ? '' : owes(s), way:still, ...more });
/* after the button: one that was skipped is asked for again */
const see = (t, note, done) => read('4 · Decoy', t, note, ['hudTald'], { first:lets, done, wait:s=>done(s) ? '' : untilGone(s) || (s.strike.drawn === null ? 'It is on its way.' : 'They have fired.') });

export const steps = held([
  JESTER.tald(), JESTER.single('arm', ' Step and Single is one decoy for a press, and STP is set already.'),
  ARM, selOff('Decoys'), MODE('The HUD shows ORD and the height scale. For the decoy there is no bomb fall line and no impact point.'),
  { g:'2 · Arm', t:'HSD MODE — <b>TID</b>', note:'The TID picture of the back seat comes up on the HSD. With a datalink host, an AWACS, there may be more on it.', tgt:'hsdMode', view:'front', look:['scHsd'], first:first('hsd'), done:s=>s.sw.hsdMode==='tid' },
  { ...FLAGS, first:s=>released(s) ? '' : owes(s), done:s=>released(s) || FLAGS.done(s) },
  read('3 · Emitters', 'Cruise <b>high and fast</b>', 'More height and more speed give the decoy more range. The trainer holds both for you.', ['hudAlt', 'hudAsi'], { done:s=>calm(s, 'high') }),
  read('3 · Emitters', 'Warning receiver: two <b>6</b>', 'Each 6 is the radar of an SA-6 site, in the direction where it stands. Between the middle ring and the outer one they are tracking you.', ['hudRwr'], { done:s=>calm(s, 'receiver') }),
  read('3 · Emitters', 'Turn the <b>nose at the emitters</b>', 'Until the two 6 stand left and right of the top. Fly it with the pad in the corner or the arrow keys, or let go and you are turned on to them.', ['hudRwr'], { done:nosed, wait:s=>untilNosed(s, 2) }),
  { g:'4 · Decoy', t:'STORE RELEASE — <b>press and HOLD</b>', note:'The red button on top of the stick, not the trigger. Here it stays in after one press; in DCS your thumb stays on it until the decoy has gone.', key:'RALT + SPACE', view:'hud', look:['hudMain'], tgt:'storeRel',
    first:s=>released(s) ? '' : owes(s), done:released, wait:untilGone, way:still },
  { g:'4 · Decoy', t:'Let go of <b>STORE RELEASE</b>', note:'It has gone.', view:'hud', look:['hudMain'], tgt:'storeRel', done:s=>s.sw.storeRel==='out' },
  see('The decoy opens its <b>wings</b> and glides', 'A small picture from outside. It glides for as long as it can. The window of the station it left is black.', opened),
  see('The sites <b>launch at the decoy</b>', 'Once they detect it they should fire at it: that is what it is for. Its way there is shortened here.', drawn),
  SAFE,
]);
