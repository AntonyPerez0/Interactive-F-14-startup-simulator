/* ============================================================
   F/A-18C HORNET · THE PUSHBUTTONS ROUND THE DISPLAYS
   Twenty round each DDI and the AMPCD, numbered as in DCS: 1 to 5 up the
   left side, 6 to 10 along the top, 11 to 15 down the right and 16 to 20
   back along the bottom. What one does is whatever the page has written
   beside it; the pages themselves are drawn in instruments/ddi-pages.js.

   S.ddiPage = { l, r, m } is the page on the left DDI, the right DDI and the
   AMPCD. It stays as chosen until another is chosen, the display is switched
   off, or a master mode calls up its own, as in the jet.

   The DDIs are in two pictures, the front panel and the HUD view, and so are their
   buttons: pbL5 and hpbL5 press the same one. Neither holds anything by itself.
   ============================================================ */

import { ACTS as FIGHT, volts } from './combat.js';
import { STORES } from './sms.js';
import { gpsActs } from './gps.js';

/* ---------------- which button brings up which page ---------------- */
/* MENU is always the middle one at the bottom: TAC, and from TAC to SUPT. */
const MENU = 18;
const LEADS = {
  tac:   { 5: 'stores', 4: 'radar', 3: 'hud', 17: 'ew', [MENU]: 'supt' },
  supt:  { 8: 'bit', 2: 'hsi', 11: 'chklst', 15: 'fcs' },
  bit:   { 5: 'fcsmc' },
  fcsmc: { 8: 'bit' },
};
const leads = (page, n) => LEADS[page]?.[n] || (n === MENU ? 'tac' : null);
const SAYS = { tac: 'MENU', supt: 'MENU', stores: 'STORES', radar: 'RDR ATTK', hud: 'HUD', ew: 'EW', bit: 'BIT', hsi: 'HSI', chklst: 'CHKLST', fcs: 'FCS', fcsmc: 'FCS-MC' };

export const POWER_UP = { l: 'tac', r: 'bit', m: 'hsi' };
export const KNOB = { l: 'ddiLBright', r: 'ddiRBright', m: 'ampcdBright' };
const GLASS = { l: 'scDdiL', r: 'scDdiR', m: 'scAmpcd' };
/* and the same in the HUD view, which has no AMPCD */
const HUD = { l: { knob: 'hudNightL', glass: 'hudDdiL' }, r: { knob: 'hudNightR', glass: 'hudDdiR' } };

/* Offered until it would save no time, as in the jet. */
const canStore = S => (S.ins.mode === 'cv' || S.ins.mode === 'gnd') && !S.ins.complete && !S.ins.stored && ['cv', 'gnd'].includes(S.sw.insKnob);
/* Those that do something other than change the page. The ones of the fight are in combat.js. */
const ACTS = [
  { page: 'fcsmc', n: 5,  says: 'FCS, start the test', can: S => !S.fcsBit.run, act: startFcsBit },
  { page: 'fcsmc', n: 10, says: 'STOP', can: S => S.fcsBit.run, act: S => { S.fcsBit.run = false; } },
  { page: 'hsi',   n: 19, says: 'STD HDG', can: canStore,
    act(S, sim) { S.ins.stored = true; sim.emit('Stored heading taken: about ninety seconds instead of eight minutes.', 'good'); } },
  ...STORES,
  ...FIGHT,
];

/* The flight controls will not test themselves unless the switch on the right
   wall is held up as well, so that a stray press cannot do it in flight. */
function startFcsBit(S, sim) {
  const ok = S.sw.fcsBitSw === 'on' && S.hyd.a > 1500 && S.hyd.b > 1500;
  S.fcsBit = { run: ok, t: 0, go: S.fcsBit.go && !ok, restart: !ok };
  if (ok) sim.emit('FCS IN TEST: the control surfaces move by themselves.', 'info');
  else sim.emit(S.sw.fcsBitSw !== 'on' ? 'RESTRT: hold the FCS BIT switch up while you press FCS.'
                                       : 'RESTRT: the test needs hydraulic pressure from both engines.', 'warn');
}

/* The displays need a generator on the line: neither the battery nor the APU, which
   makes air and no electricity, will light one. */
export const onLine = S => S.eng.L.gen || S.eng.R.gen;

/* ---------------- pressing one ---------------- */
export const on = (S, d) => onLine(S) && S.sw[KNOB[d]] !== 'off';
const actOf = (S, d, n) => [...(S.gps ? gpsActs() : []), ...ACTS].find(a => a.page === S.ddiPage[d] && a.n === n && a.can(S));
/* what is written beside it, or nothing if it does nothing on this page */
const legend = (S, d, n) => {
  if (!on(S, d)) return '';
  const a = actOf(S, d, n), to = leads(S.ddiPage[d], n);
  return a ? typeof a.says === 'function' ? a.says(S) : a.says : to ? SAYS[to] : '';
};
export function pressButton(sim, d, n) {
  const S = sim.S;
  if (!on(S, d)) return;
  const a = actOf(S, d, n), to = leads(S.ddiPage[d], n);
  if (a) a.act(S, sim, d);
  else if (to) S.ddiPage[d] = to;
}

/* ---------------- for the checklists ---------------- */
export const pageUp = (S, d, page) => on(S, d) && S.ddiPage[d] === page;
const idOf = (d, n, view) => (view === 'hud' ? 'hpb' : 'pb') + d.toUpperCase() + n;

/* The next thing to press to bring a page up on a display, from whatever is on
   it now; the display itself once it is there. `view` 'hud' for a step in that picture. */
export function toPage(S, d, page, view) {
  const glass = view === 'hud' ? HUD[d].glass : GLASS[d];
  if (S.sw[KNOB[d]] === 'off') return view === 'hud' ? HUD[d].knob : KNOB[d];
  if (!onLine(S)) return volts(S) || glass;
  const seen = new Set([S.ddiPage[d]]);
  let edge = [[S.ddiPage[d], null]];
  while (edge.length) {
    const next = [];
    for (const [p, first] of edge) {
      if (p === page) return first ? idOf(d, first, view) : glass;
      for (const n of USED) {
        const to = leads(p, n);
        if (to && !seen.has(to)) { seen.add(to); next.push([to, first || n]); }
      }
    }
    edge = next;
  }
  return glass;
}
/* To watch an alignment: the knob if it has been moved off CV or GND, the HSI page,
   and STD HDG on it while there is still time to be saved. */
export function toAlign(S) {
  if (!S.ins.complete && !['cv', 'gnd'].includes(S.sw.insKnob)) return 'insKnob';
  const at = toPage(S, 'm', 'hsi');
  return at === GLASS.m && on(S, 'm') && canStore(S) ? 'pbM19' : at;
}
/* and to run the flight control test from there */
export function toFcsBit(S) {
  const at = toPage(S, 'r', 'fcsmc');
  return at !== 'scDdiR' || S.fcsBit.run || S.fcsBit.go ? at : S.sw.fcsBitSw === 'on' ? 'pbR5' : 'fcsBitSw';
}

/* ---------------- the controls ---------------- */
/* Only the ones that do something on some page; the rest stay in the photo. */
const USED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, MENU, 19, 20];
/* where they are: along the top, along the bottom, down the left and down the right */
const PLACE = {
  l: { name: 'Left DDI', top: [[557, 591.5, 625.5, 661, 696.8], 217.6], foot: [[555.5, 590.2, 624.2, 660.2, 696.2], 471.8],
       left: [497, [274.6, 311, 347.8, 384.6, 421.4]], right: [754.6, [274.6, 311, 347.8, 384.6, 421.4]] },
  r: { name: 'Right DDI', top: [[1186.2, 1220.6, 1254.4, 1289.2, 1324.4], 217.8], foot: [[1187.5, 1222.2, 1256.2, 1291.2, 1327], 470.6],
       left: [1129, [274.5, 311, 347.5, 384.2, 420.6]], right: [1382.8, [274.5, 311, 347.5, 384.2, 420.6]] },
  m: { name: 'AMPCD', top: [[875.5, 908.8, 942.2, 975.8, 1009.4], 570.3], foot: [[875.5, 909, 942.5, 976.2, 1010.2], 820],
       left: [815.6, [630.4, 663.8, 697.6, 731.7, 765.4]], right: [1069, [629.6, 663, 697, 730.6, 764.6]] },
};
/* in the HUD view, where the panel leans a little: every one of them, 1 to 20 */
const PLACE_HUD = {
  l: [[281, 973.7], [279.6, 922], [278.3, 870], [277, 819], [275.9, 767], [358.3, 685.5], [408, 685], [457.2, 685], [507.6, 684.5], [558.9, 684],
      [642.3, 764], [643, 815.5], [643.6, 866.5], [644.2, 917], [645, 968], [564.4, 1037.8], [513.6, 1037.8], [464.4, 1039.3], [415.4, 1040], [366.5, 1040.7]],
  r: [[1162.8, 960], [1163.3, 910], [1163.7, 860], [1163.8, 809.5], [1163.7, 758.8], [1245, 678.5], [1292, 678.2], [1339.3, 677.8], [1387, 677.4], [1436, 677],
      [1513.4, 755], [1513, 805], [1512.2, 854.5], [1511.5, 904.5], [1511, 954.5], [1431.4, 1021.4], [1382.4, 1022.8], [1335.4, 1023.5], [1289, 1024.5], [1242, 1025.5]],
};
function spot(d, n, view) {
  if (view === 'hud') return PLACE_HUD[d][n - 1];
  const p = PLACE[d];
  return n <= 5 ? [p.left[0], p.left[1][5 - n]] : n <= 10 ? [p.top[0][n - 6], p.top[1]]
    : n <= 15 ? [p.right[0], p.right[1][n - 11]] : [p.foot[0][20 - n], p.foot[1]];
}
const button = view => d => USED.map(n => {
  const [x, y] = spot(d, n, view), BOX = view === 'hud' ? 30 : 24;
  return {
    id: idOf(d, n, view), view, kind: 'push', x: Math.round(x - BOX / 2), y: Math.round(y - BOX / 2), w: BOX, h: BOX,
    name: `${PLACE[d].name} pushbutton ${n}`, states: ['out', 'in'], lab: { out: '\u2014', in: 'PRESSED' }, init: 'out',
    display: d, pb: n,
    live: S => !!legend(S, d, n),                    // whether there is anything to press it for
    says: S => legend(S, d, n) || 'nothing on this page',
  };
});
export const pushbuttons = [...Object.keys(PLACE).flatMap(button('front')), ...Object.keys(PLACE_HUD).flatMap(button('hud'))];
