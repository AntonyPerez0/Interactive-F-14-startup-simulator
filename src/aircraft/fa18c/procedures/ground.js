/* ============================================================
   F/A-18C HORNET · BOMBS: MK-82 CCIP, MK-82 AUTO, MK-20 ROCKEYE CCIP · AND ROCKETS AND THE GUN

   Chuck's guide, PART 10, 1.5 (page 372), 2.1.1 (373-377), 2.1.2 (378-383) 2.2 (384-389), 2.3 (390-391) and 2.4 (392-393), and page 366.
   The words say only what those pages print; the rest is the trainer's own and is said as that.
   What each step needs first is own.owes(), in the guide's order (strike.js, plans.js).
   ============================================================ */
import { stamp, patient } from './_common.js';
import { setRunning } from '../systems.js';
import * as own from '../strike.js';
import * as shot from '../shots.js';
import { RUNS } from '../plans.js';
import { MENUS, PARENT } from '../sms.js';

/* In the air with everything running, master arm and A/G off */
export const ready = (scene, ias, alt, hdg) => sim => setRunning(sim, {
  gearHandle:'up', wingFold:'spreadlocked', parkBrake:'released', throttleL:'mil', throttleR:'mil', selectJett:'safe', antiSkid:'on', masterArm:'safe',
}, { ias, alt, hdg, scene });
const HUD = ['hudSym'], LEFT = ['hudDdiL'];
const held = s => s.sw.wpnRel === 'in';
const still = function(s) { return this.wait(s) ? ' ' : ''; };

/* ---------------- setting up ---------------- */
const sw = (g, k, id, t, note, done, more) => ({ g, t, note, ctx: [id], tgt: s => own.need(s, k) || id, done, first: s => own.owes(s, k), ...more });
const ok = k => s => own.ok(s, k);
const arm = g => sw(g, 'arm', 'hudArm', 'MASTER ARM — <b>ARM</b>', 'Up, left of the left display.', ok('arm'));
const ag = g => sw(g, 'ag', 'hudAG', 'A/G master mode — <b>PRESS</b>', 'Air to ground. Here STORES comes up on the left display by itself.', ok('ag'), { look: LEFT });
const station = (g, bomb, what) => sw(g, 'sta', 'hpbL6', `STORES: <b>${bomb}</b> — PB 6`, `The button over the name of the ${what}. A box goes round it. The weapon programme is picked with the button beside PROG.`, ok('sta'), { look: LEFT });
/* a choice off a list: one press opens it, one takes it */
const opens = (g, k, t, note) => sw(g, k, 'hpbL' + PARENT[k], t, note, s => s.sms.menu === k || own.ok(s, k), { look: LEFT });
const takes = (g, bomb, k, v, t, note) => sw(g, k, 'hpbL' + MENUS[k](bomb)[v], t, note, ok(k), { look: LEFT });
const pair = (g, bomb, k, v, name, about, note) => [
  opens(g, k, `${name} — PB ${PARENT[k]}`, about),
  takes(g, bomb, k, v, `<b>${v}</b> — PB ${MENUS[k](bomb)[v]}`, note),
];
/* the UFC: the option, the figure, ENT */
const number = (g, k, i, figure, name, note) => [
  sw(g, k, 'hudOpt' + i, `UFC option button beside <b>${name}</b>`, `A colon in front of ${name} means that it is chosen.`, s => s.sms.ufc && s.sms.opt === k || own.ok(s, k), { look: ['hudUfcOpt' + i] }),
  sw(g, k, 'hudKeypad', `UFC keypad — <b>${figure}</b>`, 'Here one press types the whole figure.', s => s.sms.typed === String(figure) || own.ok(s, k), { look: ['hudUfcPad'] }),
  sw(g, k, 'hudEnt', 'UFC — <b>ENT</b>', note, ok(k), { look: LEFT }),
];
const ufc = g => [
  sw(g, 'qty', 'hpbL14', 'STORES: <b>UFC</b> — PB 14', 'The up front controller now takes the figures for the STORES page: QTY, MULT and INT show in its windows.', s => s.sms.ufc || own.ok(s, 'qty'), { look: ['hudUfcOpt1'] }),
  ...number(g, 'qty', 1, 2, 'QTY', 'Two bombs for each release. It goes from 1 to 30.'),
  ...number(g, 'mult', 2, 1, 'MULT', 'One bomb leaves at a time from the stations. It was 1 already: the guide enters it all the same.'),
  ...number(g, 'int', 3, 500, 'INT', 'The two come down 500 ft apart on the ground: in AUTO and CCIP, INT is in feet.'),
];
const reads = (g, words, k, note = 'Read the programme at the foot of the STORES page before you go in.') => ({ g, t: words, note, tgt: 'hudDdiL', look: LEFT, ack: true, done: s => own.owes(s, k) === '', first: s => own.owes(s, k) });

/* ---------------- the run ---------------- */
const run = (g, t, note, what, done, more) => ({ g, t, note, tgt: 'hudSym', look: HUD, done, wait: s => own.awaits(s, what), first: own.toFire, way: still, ...more });
const press = (g, t, note, what) => run(g, t, note, what, s => own.sent(s), { key: 'RALT + SPACE', tgt: s => own.fires(s) === 'wpnRel' || held(s) ? 'wpnRel' : 'hudSym' });
export const safe = g => ({ g, t: 'MASTER ARM — <b>SAFE</b>', note: 'This step is our own: the guide ends with the attack.', tgt: 'hudArm', done: s => s.sw.hudArm === 'safe' });
const ccip = (bomb, last) => [
  run('3 · Attack', 'Roll in: a <b>30° to 45°</b> dive on the target', 'Here you are flown into it, and then the stick is yours. Let go of it, and it is flown for you.', 'dive', s => own.diving(s) || own.sent(s)),
  run('3 · Attack', `The ${bomb} under the <b>bomb fall line</b>, wings level`, 'The Displayed Impact Line, DIL, runs down from the velocity vector. Line the target up on it, up and down.', 'line', s => own.lineUp(s) || own.sent(s)),
  run('3 · Attack', 'The <b>CCIP cross</b> comes up on the line', 'It comes once a bombing solution is computed: where the bombs would hit if they left now.', 'cross', s => own.crossUp(s) || own.sent(s)),
  press('3 · Attack', `Cross on the ${bomb}: Weapon Release — <b>HOLD</b>`, 'The red button on the stick. Keep the line vertical and the cross on the target, and hold until all programmed bombs are gone. Here hold it for a second.', 'shot'),
  run('3 · Attack', 'Pull up before the velocity vector reaches the <b>PULL UP cue</b>', 'Here it is pulled for you.', 'pull', s => own.pulled(s) || own.burnt(s, 1), { first: own.fires }),
  ...last,
];
const hit = (g, t, note) => run(g, t, note, 'hit', s => own.burnt(s, 3), { tgt: 'hudHit', look: ['hudHit'], first: own.fires });

const drill = (id, name, brief, title, sub, steps) => {
  const q = RUNS[id], s = q.start, p = q.plan;
  return {
    meta: { id, crew:'pilot', phase:'combat', name, brief, view:'hud', fight:'ground', group:'Air to ground', ending: { title, sub } },
    setup: s ? ready(id, s.ias, q.strike.floor + s.up, s.hdg) : ready(id, p.ias, q.strike.floor + p.alt, p.hdg),
    steps: stamp(steps.map(x => ({ view: 'hud', ...x }))).map(patient),
  };
};

const SET = '2 · Programme';
const fuses = bomb => [
  ...pair('1 · Stores', bomb, 'mode', 'CCIP', 'MODE', 'The delivery mode: AUTO, FD, CCIP or MAN.', 'You dive on the target and the cross shows where the bomb will hit.'),
  ...pair(SET, bomb, 'mfuz', 'NOSE', 'MFUZ', 'The mechanical fuze: OFF, NOSE, TAIL or N/T, nose and tail.', 'Nose fuze only.'),
  ...pair(SET, bomb, 'efuz', 'DLY1', 'EFUZ', 'The electronic fuze: OFF, VT, INST, DLY1 or DLY2.', 'A delay, as in the guide’s pictures. The guide says: otherwise INST.'),
  ...pair(SET, bomb, 'drag', 'FF', 'DRAG', 'FF, free fall, or RET, retarded: by the bomb you carry.', 'The Mk-82 is the low-drag bomb.'),
];

export const mk82Ccip = drill('mk82-ccip', 'Mk-82 · CCIP dive',
  'Two low-drag bombs, out of a dive on a truck. In CCIP you dive on the target and the reticle tells where the bomb will hit. The lower you go, the more exposed you are.',
  'Truck Destroyed', 'The cross was on him when they left.', [
    arm('1 · Stores'), ag('1 · Stores'), station('1 · Stores', '82B', 'Mk-82'), ...fuses('82B'), ...ufc(SET),
    reads(SET, 'Read: CCIP · NOSE · DLY1 · FF · QTY 2 · MULT 1 · INT 500 FT'),
    ...ccip('truck', [hit('3 · Attack', 'Two bombs: the <b>truck burns</b>', 'A picture from outside, here in the trainer.'), safe('4 · Safe')]),
  ]);

export const mk20Ccip = drill('mk20-ccip', 'Mk-20 Rockeye · CCIP',
  'Cluster bombs on a row of parked vehicles, in the dive of the Mk-82 CCIP drill. Two things differ: the fuze is VT, which brings the height of burst, HT, and there is no EFUZ or DRAG to set.',
  'Vehicles Destroyed', 'They opened over them.', [
    arm('1 · Stores'), ag('1 · Stores'), station('1 · Stores', 'RE', 'Mk-20 Rockeye'),
    ...pair('1 · Stores', 'RE', 'mode', 'CCIP', 'MODE', 'The delivery mode.', 'You dive on the target and the cross shows where the bomb will hit.'),
    ...pair(SET, 'RE', 'mfuz', 'VT', 'MFUZ', 'The mechanical fuze.', 'Variable time, or proximity. With it HT comes up.'),
    sw(SET, 'ht', 'hpbL1', '<b>HT</b> — PB 1, until it reads 1500', 'Height of burst. Each press goes to the next setting. The guide recommends 1500 ft.', ok('ht'), { look: LEFT }),
    ...ufc(SET),
    reads(SET, 'Read: CCIP · VT · HT 1500 · QTY 2 · MULT 1 · INT 500 FT'),
    ...ccip('vehicles', [hit('3 · Attack', 'They open, and the <b>vehicles burn</b>', 'A picture from outside, here in the trainer.'), safe('4 · Safe')]),
  ]);

const TDC = '3 · Designate', REL = '4 · Release';
export const mk82Auto = drill('mk82-auto', 'Mk-82 · AUTO (CCRP)',
  'CCRP, also called AUTO: you fly straight and level, and the HUD tells when to let go at the target you have designated. Much safer than the dive, and less precise.',
  'Trucks Destroyed', 'Level all the way to the release.', [
    arm('1 · Stores'), ag('1 · Stores'), station('1 · Stores', '82B', 'Mk-82'),
    sw('1 · Stores', 'prog', 'hpbL20', 'PROG — PB 20, to <b>PROG 2</b>', 'The button at the foot of the display, beside PROG. The guide keeps this attack in programme 2.', ok('prog'), { look: LEFT }),
    ...pair('1 · Stores', '82B', 'mode', 'AUTO', 'MODE', 'The delivery mode: AUTO, FD, CCIP or MAN.', 'The computer lets the bombs go. The HUD says AUTO.'),
    ...fuses('82B').slice(2), ...ufc(SET),
    reads(SET, 'Read: AUTO · NOSE · DLY1 · FF · QTY 2 · MULT 1 · INT 500 FT', 'tdc'),
    sw(TDC, 'tdc', 'sensorSel', 'Sensor Control Switch — <b>FWD</b>', 'It gives the TDC to the HUD: the “ball and chain” comes up, a ring of short strokes.', ok('tdc'), { look: HUD }),
    run(TDC, 'A shallow dive: the <b>velocity vector on the trucks</b>', 'In the guide’s text, 25°. Here you are flown.', 'vv', s => own.vvOn(s) || own.sent(s), { first: s => own.sent(s) ? '' : own.owes(s, 'dsg') }),
    run(TDC, 'TDC — <b>DEPRESS</b>', 'It designates the reference point for the release: a diamond on the ground, the steering line, the time and the distance.', 'dsg', s => own.ok(s, 'dsg') || own.sent(s), { key: 'ENTER', tgt: s => own.owes(s, 'slew') || 'tdcPress', first: s => own.sent(s) ? '' : own.owes(s, 'dsg') }),
    run(TDC, '<b>Slew</b> the diamond on to the trucks with the TDC', 'It has come to rest a little off them. Here one press takes it there.', 'slew', s => own.onAim(s) || own.sent(s), { tgt: 'tdc', first: s => own.sent(s) ? '' : own.owes(s, 'slew') }),
    run(REL, 'Level: the velocity vector on the <b>steering line</b>', 'The ASL, Azimuth Steering Line. Keep the velocity vector on it and above the PULL UP cue. Here you are flown.', 'level', s => own.lined(s) || own.sent(s)),
    run(REL, 'The <b>release cue</b> comes down the line', 'REL counts the seconds to the release, TGT the miles to the target.', 'cue', s => own.cued(s) || own.sent(s)),
    press(REL, 'Weapon Release — <b>HOLD</b> until the bombs are gone', 'Hold it when the release cue appears: the computer lets them go. In DCS your thumb stays on the button until all bombs of the pass are released. Here hold it for a second, and it stays in.', 'shot'),
    run(REL, 'The bombs fall: <b>TTI</b> counts', 'Time To Impact, in seconds. Here you are turned away.', 'away', s => own.turned(s) && (own.busy(s) || own.burnt(s)), { first: own.fires }),
    hit(REL, '<b>Both trucks burn</b>', 'A picture from outside, here in the trainer.'),
    safe('5 · Safe'),
  ]);

/* ---------------- rockets and the gun ---------------- */
const DIVE = '3 · Attack', OPTS = '2 · Options', BOXES = 'Each of them has a box round it on the STORES page, and RDY stands beside the weapon.';
const set = (g, k, n, t, note) => sw(g, k, 'hpbL' + n, t, note, ok(k), { look: LEFT });
const pass = fire => [
  run(DIVE, '<b>Dive</b> at the target', 'Here you are flown into it, and then the stick is yours. Let go of it, and it is flown for you.', 'dive', s => own.diving(s) || own.sent(s)),
  run(DIVE, 'The <b>pipper</b> on the truck', 'The pipper is the dot in the centre of the reticle. The truck stands in the round field, between the sheds.', 'dot', s => shot.pipperOn(s) || own.sent(s)),
  run(DIVE, 'Wait for <b>IN RNG</b>', 'The In Range cue appears over the reticle. Keep the pipper on the truck meanwhile.', 'rng', s => shot.inRng(s) || own.sent(s)),
  fire,
  run(DIVE, '<b>Breakaway X</b>: break off the attack', 'Once the big X appears, wave off from the target. Here it is flown for you.', 'x', s => shot.broken(s) || own.burnt(s, 20), { first: own.fires }),
  run(DIVE, 'The <b>truck burns</b>', 'A picture from outside, here in the trainer. If you miss, you are flown round for another dive.', 'hit', shot.seenBurn, { tgt: 'hudHit', look: ['hudHit'], first: own.fires }),
  safe('4 · Safe'),
];
export const rockets = drill('rockets-ccip', 'Rockets · CCIP',
  'Rockets from LAU-68 pods, one at a time, at a truck. The reticle shows where they go: hold its pipper on the truck, wait for IN RNG, and break off at the X.',
  'Truck Destroyed', 'In range, and the pipper was on it.', [
    arm('1 · Stores'), ag('1 · Stores'),
    set('1 · Stores', 'pod', 6, 'STORES: <b>68R</b> — PB 6', '68R stands for the LAU-68 rocket launcher pod. A box round it: it is selected.'),
    set(OPTS, 'fire', 3, '<b>SGL</b> — PB 3', 'The firing mode: SGL for single, SAL for salvo.'),
    set(OPTS, 'mtr', 20, 'MTR — PB 20, to <b>M66</b>', 'The rocket motor type, M4 or M66. The box shows which one is set.'),
    set(OPTS, 'rkt', 5, '<b>CCIP</b> — PB 5', 'The rocket mode. On the HUD the reticle comes up, with CCIP, RKT and the rockets remaining.'),
    reads(OPTS, 'Read: 68R · CCIP · SGL · M66', undefined, BOXES),
    ...pass(press(DIVE, 'Weapon Release — <b>PRESS</b>', 'The red button on the stick. SGL: one rocket for one press here. Press again if it misses.', 'shot')),
  ]);
export const gunStrafe = drill('gun-strafe', 'Gun · strafe',
  'The M61A2 gun against a truck on the ground. In A/G it is chosen on the STORES page. The attack is the one with rockets, but the gun has the trigger.',
  'Truck Destroyed', 'In range, and the pipper was on it.', [
    arm('1 · Stores'), ag('1 · Stores'),
    set('1 · Stores', 'gun', 11, 'STORES: <b>GUN</b> — PB 11', 'The top button on the right side. A box round GUN: it is selected, and 68R no longer is.'),
    set(OPTS, 'round', 1, 'Rounds: <b>PGU</b> — PB 1', 'M50 or PGU-28 rounds: M50 is the button above.'),
    set(OPTS, 'rate', 20, 'Firing rate — PB 20, to <b>HI</b>', 'HI is 6000 rounds a minute, LO is 4000.'),
    set(OPTS, 'cannon', 5, '<b>CCIP</b> — PB 5', 'The gun mode. On the HUD the reticle comes up, with CCIP, GUN and the rounds remaining.'),
    reads(OPTS, 'Read: GUN · CCIP · PGU · HI', undefined, BOXES),
    ...pass(run(DIVE, 'Trigger — <b>SQUEEZE</b>', 'On the front of the stick. Here one squeeze is a short burst.', 'shot', s => own.sent(s), { key: 'SPACE', tgt: 'trigger' })),
  ]);
