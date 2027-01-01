/* ============================================================
   F/A-18C HORNET · THE STORES PAGE IN A/G, AND ITS UFC
   The bomb that is chosen, the five weapon programmes, and what is typed for QTY, MULT and INT: pages 373 to 375
   and 385 of Chuck's guide. In the drills with rockets and the gun it has those instead: pages 390 and 392. Only the drills at the ground have it (S.sms, strike.js).

   S.sms   sta      the bomb is chosen (boxed)
           prog     the programme that is up; progs: what each of the five holds
           menu     '', or 'mode', 'mfuz', 'efuz', 'drag': its choices stand beside the buttons
           ufc      UFC is boxed; opt: 'qty', 'mult' or 'int'; typed: what is in the scratchpad
           picked   what has been chosen or entered by hand, for those that already stand right
           gun      GUN is boxed, and then no rockets are; cannon: its mode. Its rounds and its rate are S.w.round and S.w.rate
           rkt, fire, mtr   of the rockets: CCIP or MAN, SGL or SAL, and the motor
   ============================================================ */
import { RUNS } from './plans.js';

/* which choice stands beside which button */
export const MENUS = {
  mode: () => ({ AUTO: 5, FD: 4, CCIP: 3, MAN: 2 }),
  mfuz: bomb => (bomb === 'RE' ? { OFF: 5, PRI: 4, VT: 3 } : { OFF: 5, NOSE: 4, TAIL: 3, 'N/T': 2 }),
  efuz: () => ({ OFF: 5, VT: 4, INST: 3, DLY1: 2, DLY2: 1 }),
  drag: () => ({ FF: 5, RET: 4 }),
};
export const PARENT = { mode: 5, mfuz: 4, efuz: 3, drag: 2 };
const HEIGHTS = [300, 1500];
export const OPTIONS = ['qty', 'mult', 'int'];

const programme = mode => ({ mode, mfuz: 'OFF', efuz: 'OFF', drag: 'FF', ht: 300, qty: 1, mult: 1, int: 100 });
export const smsState = () => ({ sta: false, prog: 1, progs: Object.fromEntries([1, 2, 3, 4, 5].map(n => [n, programme(n === 1 ? 'AUTO' : 'CCIP')])), menu: '', ufc: false, opt: '', typed: '', picked: {}, gun: false, cannon: 'MAN', rkt: 'MAN', fire: 'SAL', mtr: 'M4' });
export const progOf = S => S.sms.progs[S.sms.prog];

/* what the drills with rockets and the gun set on the page: the button, and how it stands */
export const SETS = {
  pod: { n: 6, is: S => S.sms.sta }, fire: { n: 3, is: S => S.sms.fire }, mtr: { n: 20, is: S => S.sms.mtr }, rkt: { n: 5, is: S => S.sms.rkt },
  gun: { n: 11, is: S => S.sms.gun }, round: { n: 1, is: S => S.w.round }, rate: { n: 20, is: S => S.w.rate }, cannon: { n: 5, is: S => S.sms.cannon },
};

const drill = S => RUNS[S.air.scene];
const up = (S, bomb) => !!S.sms && S.sw.masterModeAG === 'ag' && (!bomb || drill(S).bomb === bomb);
const open = (S, bomb) => up(S, bomb) && drill(S).bomb !== '68R' && S.sms.sta && !S.sms.menu;
const act = (n, says, can, f) => ({ page: 'stores', n, says, can, act: f });
const parent = (name, bomb) => act(PARENT[name], name.toUpperCase(), S => open(S, bomb), S => { S.sms.menu = name; });
const choices = (name, bomb) => Object.entries(MENUS[name](bomb)).map(([v, n]) => act(n, v, S => up(S, bomb) && S.sms.menu === name, S => {
  progOf(S)[name] = v; S.sms.picked[name + S.sms.prog] = true; S.sms.menu = '';
}));

/* one weapon at a time: choosing the one lets go of the other, and pressed again it is let go of too */
const take = (S, k, other) => { S.sms[k] = !S.sms[k]; S.sms[other] = false; };
const pods = S => up(S, '68R') && S.sms.sta, cannon = S => up(S, '68R') && S.sms.gun;
const SHOTS = [
  act(6, '68R', S => up(S, '68R'), S => take(S, 'sta', 'gun')), act(11, 'GUN', S => up(S, '68R'), S => take(S, 'gun', 'sta')),
  ...[['rkt', 'CCIP', 5], ['rkt', 'MAN', 4], ['fire', 'SGL', 3], ['fire', 'SAL', 2]].map(([k, v, n]) => act(n, v, pods, S => { S.sms[k] = v; })),
  act(20, 'MTR, M4 / M66', pods, S => { S.sms.mtr = S.sms.mtr === 'M4' ? 'M66' : 'M4'; }),
  ...[['CCIP', 5], ['MAN', 4]].map(([v, n]) => act(n, v, cannon, S => { S.sms.cannon = v; })),
  ...[['M50', 2], ['PGU', 1]].map(([v, n]) => act(n, v, cannon, S => { S.w.round = v.toLowerCase(); })),
  act(20, 'HI / LO', cannon, S => { S.w.rate = S.w.rate === 'hi' ? 'lo' : 'hi'; }),
];

/* what is written beside a button on the STORES page in A/G, and what it does: pushbuttons.js */
export const STORES = [
  ...SHOTS,
  ...['82B', 'RE'].map(b => act(6, b, S => up(S, b) && !S.sms.menu, S => { S.sms.sta = !S.sms.sta; if (!S.sms.sta) S.sms.ufc = false; })),
  ...['mode', 'mfuz'].map(n => parent(n)), parent('efuz', '82B'), parent('drag', '82B'),
  ...choices('mode'), ...choices('mfuz', '82B'), ...choices('mfuz', 'RE'), ...choices('efuz'), ...choices('drag'),
  act(1, 'HT', S => open(S, 'RE') && progOf(S).mfuz === 'VT', S => { const p = progOf(S); p.ht = HEIGHTS[(HEIGHTS.indexOf(p.ht) + 1) % HEIGHTS.length]; }),
  act(20, 'PROG', S => open(S), S => { S.sms.prog = S.sms.prog % 5 + 1; }),
  act(14, 'UFC', S => open(S), S => { Object.assign(S.sms, { ufc: !S.sms.ufc, opt: '', typed: '' }); }),
];

/* the option buttons and keys of the UFC, while it is boxed. The keypad types what this drill wants: one key stands for all of them */
export function ufcPress(S, id) {
  const m = S.sms; if (!m || !m.ufc) return;
  const o = { ufcOpt1: 'qty', ufcOpt2: 'mult', ufcOpt3: 'int' }[id];
  if (o) { m.opt = o; m.typed = ''; }
  else if (id === 'ufcKeypad' && m.opt) m.typed = String(drill(S).want[m.opt]);
  else if (id === 'ufcEnt' && m.typed) { progOf(S)[m.opt] = +m.typed; m.picked[m.opt + m.prog] = true; m.typed = ''; }
}
