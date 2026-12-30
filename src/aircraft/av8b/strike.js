/* ============================================================
   AV-8B N/A HARRIER II · AT THE GROUND, THE COCKPIT
   The A/G master mode, what hangs under the wings and how it is set, which page is on which display and what the buttons round it do, and where a press on the stick or the throttle
   goes. From Chuck's AV-8B guide, pages 165-172 and 230-245. What stands on the ground and what falls on it is S.strike (kit/ground.js); a jet without it has no A/G here, and every
   control that is only for this is asleep (`live` in the sheet), so the other checklists are as they were.

   THE BUTTONS ROUND A DISPLAY have the edge and the number for a name: T1 to T5 along the top and B1 to B5 along the foot from left to right, L1 to L5 and R1 to R5 down the sides. The same display is in
   several photos, and has its buttons in each: glT1 in `front` (its left one, for the stores), grT1 in `frontR` (its right one, large), flT1 and frT1 in `fight`, left and right. SEEN is what
   can be seen of them: in `fight` the lights hide R1 to R3 of the left one, and L1 to L4 of the right one, which are in `frontR`. Which photo it was makes no difference to what a press does.
   Where the same place has a button for the checklists on the ground as well (lB3, rT1 …), only one of the two is ever awake.

   A PAGE is an entry of PAGES, by the name that S.lpg and S.rpg have for it: words(S, side) what stands beside the buttons, by their names, keys(S, side) what they do, data(S, side) what glass.js needs for the middle of it (GROUND there),
   read(S, side) the same in words. '=' before a word: in a box. '~': it is only said, and something else stands there. Words, picture, the name of the button and what can be pressed all come from there, so they cannot
   disagree. MENU, the middle button at the foot, is on all of them without being asked for. An entry without words() keeps the picture it has in the other checklists. `strs` is the one to look at.

   S.g    set          what is set on the armament panel for each kind that hangs there: { mode, fuz, qty, mult, intv }, the words and figures of its windows. now(S) is the one of the store that is chosen
          word         which of the words over the page has been pressed: a bomb with two tails has two
          gun          GUN is chosen, besides a store or alone
          max, min     the range of the ring on the HUD, ft, for rockets and the gun: typed on the UFC, 0 as long as nobody has. puc: the height the pull-up cue is for, the same
          sensor       what the stick works: a key of STICK, or 'lst'
          hold         the red button is held for the computer, which lets go by itself. post: a place marked with a press in CCIP, and from then on the computer has the bomb: auto.js
          code, t0, wp the laser's code, the target point and whether it is selected: pod.js
   S.stores            kit/sensors.js: the stations 1 to 7, and the kind that is chosen

   THE STICK AND THE THROTTLE. STICK says what a press does, by the sensor in charge and then for all of them: { any:{ pickle(sim) … }, tpod:{ undes(sim) … } }. The names: pickle, trigger, undes, wpInc, tdc, tdcSlew, cage,
   and of the sensor select switch sssAft, sssLeft, sssRightL (held), sssDown2 (twice). What no entry answers to says so.
   ============================================================ */
import { leftOf, storesState, take } from '../kit/sensors.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const ground = S => !!S.strike;
export const groundMode = S => ground(S) && S.power && S.mode === 'ag';
export const groundState = () => ({ g: { set: {}, word: '', gun: false, max: 0, min: 0, puc: 0, sensor: 'any', hold: false, code: 1688, t0: null, wp: '', post: null }, stores: storesState([], {}) });

/* ---------------- what hangs there ----------------
   In the order they have over the page. top: the words there, sta: the word at its station, kin: what can be set for it; a missile has nothing to set, and its word stands at the right end of the row, where GUN is else (293). fuz: the words of the FUZ window */
const FUZES = ['SAFE', 'N IN', 'T IN', 'NT IN'];
export const STORES = {
  mk82: { top: ['82'], sta: '82', kin: 'bomb', fuz: FUZES }, snakeye: { top: ['82L', '82H'], sta: '82HL', kin: 'bomb', fuz: FUZES }, gbu12: { top: ['12'], sta: '12', kin: 'bomb', fuz: FUZES },
  mk20: { top: ['20'], sta: '20', kin: 'bomb', fuz: ['SAFE', 'PR \u2013', 'OP \u2013'] },
  agm122: { top: ['SA'], sta: 'SA', kin: 'missile' },
  zuni: { top: ['10S'], sta: '10S', kin: 'rocket' }, hydra: { top: ['68S'], sta: '68S', kin: 'rocket' }, apkws: { top: ['20A'], sta: '20S', kin: 'rocket' },
};
/* as the panel has it for a store nobody has set yet: page 234 for a bomb, 275 for rockets, 293 for the Sidearm */
export const fresh = kind => STORES[kind].kin === 'missile' ? { mode: 'AGM', fuz: '\u2013\u2013', qty: 1, mult: 0, intv: 0 } : STORES[kind].kin === 'bomb' ? { mode: 'AUT', fuz: 'SAFE', qty: 1, mult: 1, intv: 0 } : { mode: 'CIP', fuz: '\u2013\u2013', qty: 1, mult: 1, intv: 0 };
export const now = S => S.g.set[S.stores.sel] || null;
export const kin = S => STORES[S.stores.sel]?.kin || '';
export const stations = (S, kind = S.stores.sel) => S.stores.stations.filter(s => s.kind === kind && s.left > 0).map(s => s.no);
/* the stations that all of QTY will come from, the first one first: they are boxed on the page (259) */
export const next = S => now(S) ? take({ stores: structuredClone(S.stores) }, Math.max(now(S).qty, now(S).mult)).map(o => o.no) : [];
export function choose(S, kind, word = STORES[kind].top[0]) { S.stores.sel = kind; S.g.word = word; S.g.set[kind] ??= fresh(kind); S.ufc = { page: 'wpn', field: '', pad: false }; }
/* one word for each, in the order of the pictures (242, 263, 275): that of STORES */
const hangs = (S, k) => S.stores.stations.some(s => s.kind === k), last = S => Object.keys(STORES).find(k => STORES[k].kin === 'missile' && hangs(S, k));
const tops = S => Object.keys(STORES).filter(k => STORES[k].kin !== 'missile' && hangs(S, k)).flatMap(kind => STORES[kind].top.map(word => ({ kind, word }))).slice(0, 4);

/* the row of them over the stores page and the EHSD, with the one that is chosen in its box, and what a press does */
export const storeWords = S => ({ ...Object.fromEntries(tops(S).map((o, i) => ['T' + (i + 1), (o.kind === S.stores.sel && o.word === S.g.word ? '=' : '') + o.word])), T5: last(S) ? (S.stores.sel === last(S) ? '=' : '') + STORES[last(S)].top[0] : (S.g.gun ? '=' : '') + 'GUN' });
export const storeKeys = S => ({ ...Object.fromEntries(tops(S).map((o, i) => ['T' + (i + 1), () => choose(S, o.kind, o.word)])), T5: () => { if (last(S)) return choose(S, last(S)); S.g.gun = !S.g.gun; if (S.g.gun) S.ufc = { page: 'wpn', field: '', pad: false }; } });
/* the name of the button over which its first word stands */
export const topOf = (S, kind) => kind === last(S) ? 'T5' : 'T' + (tops(S).findIndex(o => o.kind === kind) + 1);

/* ---------------- the armament panel ----------------
   A flick turns the wheel of a window by one, up to the next and down to the one before. The words go round, the figures stop at the least and the most there can be. The guide only says "set": which way is
   more, and the order of the words, are ours. The tens of QTY and the tens and hundreds of INTV are not worked here */
const WHEELS = {
  acpMode: { k: 'mode', of: S => kin(S) === 'bomb' ? ['AUT', 'CIP', 'DSL', 'DIR'] : [now(S).mode], stuck: 'This store has one mode only.' },
  acpFuz: { k: 'fuz', of: S => STORES[S.stores.sel].fuz || [now(S).fuz], stuck: 'These have no fuze that could be set from here.' },
  acpQty: { k: 'qty', of: S => kin(S) === 'missile' ? [1] : count(1, Math.min(9, leftOf(S))) },
  acpMult: { k: 'mult', of: S => kin(S) === 'missile' ? [0] : count(1, Math.min(9, stations(S).length)) },
  acpInt: { k: 'intv', of: S => kin(S) === 'bomb' && now(S).qty > now(S).mult ? count(0, 9) : [0], stuck: 'INTV stays 000: that needs more bombs in QTY than stations in MULT.' },
};
const count = (a, b) => Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => a + i);
export const ACP = Object.keys(WHEELS);
export function flick(sim, id, to) {
  const S = sim.S, W = WHEELS[id]; if (to === 'rest' || !ground(S) || !S.power) return;
  if (!now(S)) return no(sim, 'Nothing turns: no store is chosen yet. Its word on the STRS page first.');
  const P = now(S), L = W.of(S); if (L.length < 2) return no(sim, W.stuck || 'There is no more of it to choose from.');
  const i = L.indexOf(P[W.k]) + (to === 'up' ? 1 : -1);
  if (typeof L[0] === 'number' && !(i in L)) return no(sim, i < 0 ? `${L[0]} is the least.` : `${L[L.length - 1]} is the most here.`);
  P[W.k] = L[(i + L.length) % L.length];
  if (P.qty <= P.mult) P.intv = 0;
}
/* for a step's `way`: which way to flick until it is at `v` */
export const flickTo = (S, id, v) => { const L = now(S) ? WHEELS[id].of(S) : [], a = L.indexOf(v) - L.indexOf(now(S)?.[WHEELS[id].k]); return (typeof v === 'number' ? a > 0 : a && (a + L.length) % L.length <= L.length / 2) ? 'UP' : 'DOWN'; };
const two = n => String(n).padStart(2, '0');
export const armSet = S => { const P = now(S); return P && { mode: P.mode, fuz: P.fuz, qty: two(P.qty), mult: String(P.mult), intv: String(P.intv).padStart(3, '0'), sel: stations(S).join('') }; };
/* SEL under a station: the store that hangs there */
export function selButton(sim, n) { const S = sim.S, s = S.stores.stations.find(s => s.no === n); if (!s || !STORES[s.kind]) return no(sim, `Nothing to choose at station ${n}.`); choose(S, s.kind); }

/* ---------------- the pages ---------------- */
const LIST = { L2: 'strs', L3: 'dmt', L4: 'ehsd', R1: 'eng', R3: 'tpod', R5: 'ew' };
const pageOn = (S, side) => side === 'l' ? S.lpg : S.rpg;
export const setPage = (S, side, p) => { S[side === 'l' ? 'lpg' : 'rpg'] = p; };
export const PAGES = {
  menu: {
    words: () => ({ T1: 'BIT', T3: 'VREST', L1: 'HUD', L2: 'STRS', L3: 'DMT', L4: 'EHSD', L5: 'FLIR', R1: 'ENG', R2: 'CONF', R3: 'TPOD', R4: 'IFF', R5: 'EW', B1: 'COMM', B2: 'SDAT', B3: 'EMER', B4: 'CAS', B5: 'CARD' }),
    keys: (S, side) => Object.fromEntries(Object.entries(LIST).filter(([, p]) => PAGES[p] && (p !== 'tpod' || S.pod) && (p !== 'dmt' || S.dmt)).map(([b, p]) => [b, () => setPage(S, side, p)])),
  },
  /* pages 236 to 242: what hangs where, seen from behind, what is chosen, and how it is set */
  strs: {
    words: S => ({ ...storeWords(S), L2: 'WRD', R1: 'SITE', ...(kin(S) === 'missile' ? { L4: 'COOL' } : kin(S) === 'rocket' ? { R4: 'STEP' } : now(S)?.mode === 'AUT' ? { R2: 'LOFT' } : {}), R5: 'EW', B1: 'TONE', B5: 'POS/INS' }),
    keys: (S, side) => ({ ...storeKeys(S), R5: () => setPage(S, side, 'ew') }),
    data(S) {
      const P = now(S), go = next(S), gun = S.g.gun && !P, sa = kin(S) === 'missile';      // the little triangle is only there with more than one to go (236, 245)
      return { arm: armed(S) ? 'ARM' : 'SAFE', pod: S.pod ? 1 : 0, go: P && P.qty > 1 && go[0] || 0, sta: S.stores.stations.filter(s => STORES[s.kind] && s.left > 0).map(s => [s.no, (STORES[s.kind].kin === 'missile' ? '' : s.left + ' ') + STORES[s.kind].sta, go.includes(s.no) ? 1 : 0]),
        left: sa ? [['MODE', 'AGM']] : P || gun ? [['MODE', { AUT: 'AUTO', CIP: 'CCIP' }[P?.mode || 'CIP'] || P.mode], kin(S) === 'bomb' ? ['FUZE', P.fuz.replace(/[ \u2013]/g, '')] : ['', ''], ['TGT ELEV', Math.round(S.strike.floor)], ...(kin(S) === 'bomb' ? [] : [['MAX', S.g.max], ['MIN', S.g.min]])] : [],
        right: P && !sa ? [['QTY', P.qty], ['MULT', P.mult], ['INT', P.intv]] : [] };
    },
    read: S => [armed(S) ? 'ARM' : 'SAFE', S.g.gun ? 'GUN chosen' : '', kin(S) === 'missile' ? `SA chosen, ${leftOf(S)} left, MODE AGM` : now(S) ? `${S.g.word} chosen, ${leftOf(S)} left, MODE ${now(S).mode}, FUZE ${now(S).fuz}, QTY ${now(S).qty}, MULT ${now(S).mult}, INT ${now(S).intv}` : 'no store chosen'].filter(Boolean).join(', '),
  },
  ehsd: {}, ew: {}, eng: {},                                                  // ehsd and tpod: pod.js, dmt: dmt.js, ew: sidearm.js
};
const words = (S, side) => { const p = pageOn(S, side), w = PAGES[p]?.words?.(S, side) || {}; return p === 'menu' ? w : { B3: '~MENU', ...w }; };
const keys = (S, side) => { const p = pageOn(S, side); return { ...(p === 'menu' ? {} : { B3: () => setPage(S, side, 'menu') }), ...(PAGES[p]?.keys?.(S, side) || {}) }; };
const lit = (S, side) => S.power && S.sw[side === 'l' ? 'mpcdLBrt' : 'mpcdRBrt'] === 'brt';
/* for the sheet: is there something to press this one for, what stands beside it, and the press */
export const keyLive = (S, side, b) => ground(S) && lit(S, side) && b in keys(S, side);
export const keySays = (S, side, b) => ground(S) && lit(S, side) ? String(words(S, side)[b] ?? '').replace(/^[=~]/, '') : '';
export const key = (sim, side, b) => { if (keyLive(sim.S, side, b)) keys(sim.S, side)[b](sim.S, sim); };
/* null: it has the picture of the other checklists */
export const pageData = (S, side) => { const p = pageOn(S, side); return ground(S) && PAGES[p]?.words ? { p, w: words(S, side), ...(PAGES[p].data?.(S, side) || {}) } : null; };
export const pageSays = (S, side) => PAGES[pageOn(S, side)]?.read?.(S, side) || '';

const run = (e, n = 5, from = 1) => Array.from({ length: n }, (_, i) => e + (from + i));
export const SEEN = { gl: ['l', [...run('T'), ...run('L'), ...run('R', 4, 2), ...run('B')]], gr: ['r', [...run('T'), ...run('L'), ...run('R'), ...run('B')]], fl: ['l', [...run('T'), ...run('L'), 'R4', 'R5', ...run('B')]], fr: ['r', [...run('T'), 'L5', ...run('R'), ...run('B')]] };

/* the options that UFC WPN brings to the ODU, pages 230, 276 and 290 */
export const weaponWords = S => (({ bomb: ['QTY', 'MULT', 'INTV', '', 'FUZE'], rocket: ['QTY', 'MULT', 'MIN', '', 'MAX'] })[kin(S)] || (S.g.gun ? ['', '', 'MIN', '', 'MAX'] : ['', '', '', '', ''])).map(w => (w && w.toLowerCase() === S.ufc.field ? ':' : '') + w);
/* what is typed there: the page of the ODU and the window, the figure as it stands, and what ENT does with it. The figures are those of the drill, plans.js */
export const FIGURES = { puc: 'alt', max: 'wpn', min: 'wpn', code: 'code' };
export const optionOf = (S, page, n) => ({ alt: { 2: 'puc' }, wpn: { 3: 'min', 5: 'max' }, code: { 1: 'code' } })[page]?.[n] || '';

/* ---------------- the master mode and MASTER ARM ----------------
   One switch in two photos: both are asked, or after a Skip the page takes the other one for right and the hints go round in a circle */
export const armed = S => S.sw.masterArm === 'on' && S.sw.frontArm === 'on';
export function agButton(S) { if (!ground(S) || !S.power) return; S.mode = 'ag'; if (S.ufc.page === 'vstol') S.ufc = { page: 'comm', field: '', pad: false }; }

/* ---------------- the stick and the throttle ---------------- */
export const STICK = { any: {} };
const ASLEEP = {
  pickle: 'Nothing leaves: there is nothing to drop now.', trigger: 'Nothing leaves: neither the gun nor a missile is chosen.', undes: 'Nothing is designated, so there is nothing to take back.', wpInc: 'There is no target point yet.',
  tdc: 'The TDC has nothing to work: no sensor is in charge.', tdcSlew: 'The TDC has nothing to move: no sensor is in charge.', cage: 'There is nothing to uncage now.',
};
export function thumb(sim, what) { const S = sim.S, f = ground(S) && (STICK[S.g.sensor]?.[what] || STICK.any[what]); return f ? f(sim) : no(sim, ASLEEP[what] || 'No sensor answers to that side of the switch now.'); }
