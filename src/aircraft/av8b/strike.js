/* ============================================================
   AV-8B N/A HARRIER II · AT THE GROUND, THE COCKPIT
   The A/G master mode, what hangs under the wings and how it is set, which page is on which display and what the buttons round it do, and where a press on the stick or the throttle
   goes. From Chuck's AV-8B guide, pages 165-172 and 230-245. What stands on the ground and what falls on it is S.strike (kit/ground.js); a jet without it has no A/G here, and every
   control that is only for this is asleep (`live` in the sheet), so the other checklists are as they were.

   THE BUTTONS ROUND A DISPLAY have the edge and the number for a name: T1 to T5 along the top and B1 to B5 along the foot from left to right, L1 to L5 and R1 to R5 down the sides. The same display is in
   several photos, and has its buttons in each: glT1 in `front` (its left one, for the stores), grT1 in `frontR` (its right one, large), flT1 and frT1 in `fight`, left and right. SEEN is what
   can be seen of them: in `fight` the lights hide R1 to R3 of the left one, and L1 to L4 of the right one, which are in `frontR`. Which photo it was makes no difference to what a press does.
   A button that does something else when it is held longer than 0.8 s has a second name for that, with an L: glR2L, grR2L, frR2L, the arrow up of the EHSD (338). A page that has 'R2L' in its keys() gives the button to it, and then the
   short press is asleep; what words() has for 'R2L' is what the hint says after "Press".
   Where the same place has a button for the checklists on the ground as well (lB3, rT1 …), only one of the two is ever awake.

   A PAGE is an entry of PAGES, by the name that S.lpg and S.rpg have for it: words(S, side) what stands beside the buttons, by their names, keys(S, side) what they do, data(S, side) what glass.js needs for the middle of it (GROUND there),
   read(S, side) the same in words. '=' before a word: in a box. '~': it is only said, and something else stands there. Words, picture, the name of the button and what can be pressed all come from there, so they cannot
   disagree. cas, rcall and data (the DATA page of the EHSD) are in cas.js.
   CAS on the menu wakes with S.cas, as TPOD does with S.pod. MENU, the middle button at the foot, is on all of them without being asked for. An entry without words() keeps the picture it has in the other checklists. `strs` is the one to look at.

   S.cas, S.jd         the records with their target points: cas.js; the options of a JDAM: jdam.js
   S.g    set          what is set on the armament panel for each kind that hangs there: { mode, fuz, qty, mult, intv }, the words and figures of its windows. now(S) is the one of the store that is chosen
          word         which of the words over the page has been pressed: a bomb with two tails has two
          gun          GUN is chosen, besides a store or alone
          max, min     the range of the ring on the HUD, ft, for rockets and the gun: typed on the UFC, 0 as long as nobody has. puc: the height the pull-up cue is for, the same
          sensor       what the stick works: a key of STICK, or 'lst'
          hold         the red button is held for the computer, which lets go by itself. post: a place marked with a press in CCIP, and from then on the computer has the bomb: auto.js
          thdg, tang   the heading and the angle for the way down of a JDAM: jdam.js
          code, t0, wp the laser's code, the target point T0 and the one that is selected, 'T0' or 'T2' …, '' for a waypoint: pod.js, cas.js
   S.stores            kit/sensors.js: the stations 1 to 7, and the kind that is chosen

   THE STICK AND THE THROTTLE. STICK says what a press does, by the sensor in charge and then for all of them: { any:{ pickle(sim) … }, tpod:{ undes(sim) … } }. The names: pickle, trigger, undes, wpInc, tdc, tdcSlew, cage,
   and of the sensor select switch sssAft, sssFwd, sssFwdL (held), sssLeft, sssRightL (held), sssDown2 (twice); and sendRec, the keys that send the markers of the F10 map (333). What no entry answers to says so.
   ============================================================ */
import { leftOf, storesState, take } from '../kit/sensors.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const ground = S => !!S.strike;
export const groundMode = S => ground(S) && S.power && S.mode === 'ag';
export const groundState = () => ({ g: { set: {}, word: '', gun: false, max: 0, min: 0, puc: 0, sensor: 'any', hold: false, code: 1688, t0: null, wp: '', post: null }, stores: storesState([], {}) });

/* ---------------- what hangs there ----------------
   In the order they have over the page. top: the words there, sta: the word at its station, kin: what can be set for it; a missile has nothing to set, and its word stands at the right end of the row, where GUN is else (293). fuz: the words of the FUZ window.
   mav is a Maverick; the two that follow a laser are one kind for the engine and differ in their word, and have a page of their own, `page`, which comes up when they are chosen (311). jdam: its fuze is set on the ODU and only shown in the window */
const FUZES = ['SAFE', 'N IN', 'T IN', 'NT IN'], ONE = ['SAFE', '\u2013 IN', '\u2013 D1', '\u2013 D2'];      // a missile and a JDAM have one fuze, and a dash before it (296, 311, 336)
export const STORES = {
  mk82: { top: ['82'], sta: '82', kin: 'bomb', fuz: FUZES }, snakeye: { top: ['82L', '82H'], sta: '82HL', kin: 'bomb', fuz: FUZES }, gbu12: { top: ['12'], sta: '12', kin: 'bomb', fuz: FUZES },
  agm65: { top: ['IRMV'], sta: 'IRMV', kin: 'mav', fuz: ONE }, agm65l: { top: ['LMAV'], sta: 'LMAV', kin: 'mav', fuz: ONE, page: 'lmav' }, lmv2: { top: ['LMV2'], sta: 'LMV2', kin: 'mav', fuz: ONE, page: 'lmav' },
  gbu38: { top: ['J82'], sta: 'J82', kin: 'jdam', fuz: ONE }, gbu54: { top: ['J82L'], sta: 'J82L', kin: 'jdam', fuz: ONE },
  mk20: { top: ['20'], sta: '20', kin: 'bomb', fuz: ['SAFE', 'PR \u2013', 'OP \u2013'] },
  agm122: { top: ['SA'], sta: 'SA', kin: 'missile' },
  zuni: { top: ['10S'], sta: '10S', kin: 'rocket' }, hydra: { top: ['68S'], sta: '68S', kin: 'rocket' }, apkws: { top: ['20A'], sta: '20S', kin: 'rocket' },
};
/* as the panel has it for a store nobody has set yet: page 234 for a bomb, 296 for a Maverick, 336 for a JDAM, 275 for rockets, 293 for the Sidearm */
export const fresh = kind => STORES[kind].kin === 'missile' ? { mode: 'AGM', fuz: '\u2013\u2013', qty: 1, mult: 0, intv: 0 } : STORES[kind].kin === 'mav' ? { mode: 'AGM', fuz: 'SAFE', qty: 1, mult: 1, intv: 0 } : ['bomb', 'jdam'].includes(STORES[kind].kin) ? { mode: 'AUT', fuz: 'SAFE', qty: 1, mult: 1, intv: 0 } : { mode: 'CIP', fuz: '\u2013\u2013', qty: 1, mult: 1, intv: 0 };
export const now = S => S.g.set[S.stores.sel] || null;
export const kin = S => STORES[S.stores.sel]?.kin || '';
export const stations = (S, kind = S.stores.sel) => S.stores.stations.filter(s => s.kind === kind && s.left > 0).map(s => s.no);
/* the stations that all of QTY will come from, the first one first: they are boxed on the page (259) */
export const next = S => now(S) ? take({ stores: structuredClone(S.stores) }, Math.max(now(S).qty, now(S).mult)).map(o => o.no) : [];
export function choose(S, kind, word = STORES[kind].top[0]) { S.stores.sel = kind; S.g.word = word; S.g.set[kind] ??= fresh(kind); S.ufc = { page: STORES[kind].kin === 'jdam' ? 'comm' : 'wpn', field: '', pad: false }; if (S.lmav) { const p = STORES[kind].page; if (p) S.lpg = p; else if (S.lpg === 'lmav') S.lpg = 'strs'; } }
/* one word for each, in the order of the pictures (242, 263, 275): that of STORES */
const hangs = (S, k) => S.stores.stations.some(s => s.kind === k), last = S => Object.keys(STORES).find(k => STORES[k].kin === 'missile' && hangs(S, k));
const tops = S => Object.keys(STORES).filter(k => STORES[k].kin !== 'missile' && hangs(S, k)).flatMap(kind => STORES[kind].top.map(word => ({ kind, word }))).slice(0, 4);

/* the Maverick that goes next, and whether it has cooled: mav.js and lmav.js */
export const status = S => (S.mav || S.lmav) && kin(S) === 'mav' && next(S).length ? ['STA ' + next(S)[0], (S.mav || S.lmav).rdy ? 'RDY' : 'STBY'] : null;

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
  acpFuz: { k: 'fuz', of: S => kin(S) !== 'jdam' && STORES[S.stores.sel].fuz || [now(S).fuz], stuck: S => kin(S) === 'jdam' ? 'Here the fuze of a JDAM is set on the option display: WPN on the UFC, then FUZE.' : 'These have no fuze that could be set from here.' },
  acpQty: { k: 'qty', of: S => ['missile', 'mav', 'jdam'].includes(kin(S)) ? [now(S).qty] : count(1, Math.min(9, leftOf(S))) },
  acpMult: { k: 'mult', of: S => ['missile', 'mav', 'jdam'].includes(kin(S)) ? [now(S).mult] : count(1, Math.min(9, stations(S).length)) },
  acpInt: { k: 'intv', of: S => kin(S) === 'bomb' && now(S).qty > now(S).mult ? count(0, 9) : [0], stuck: 'INTV stays 000: that needs more bombs in QTY than stations in MULT.' },
};
const count = (a, b) => Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => a + i);
export const ACP = Object.keys(WHEELS);
export function flick(sim, id, to) {
  const S = sim.S, W = WHEELS[id]; if (to === 'rest' || !ground(S) || !S.power) return;
  if (!now(S)) return no(sim, 'Nothing turns: no store is chosen yet. Its word on the STRS page first.');
  const P = now(S), L = W.of(S); if (L.length < 2) return no(sim, (typeof W.stuck === 'function' ? W.stuck(S) : W.stuck) || 'There is no more of it to choose from.');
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
const LIST = { L2: 'strs', L3: 'dmt', L4: 'ehsd', R1: 'eng', R3: 'tpod', R5: 'ew', B4: 'cas' };
const pageOn = (S, side) => side === 'l' ? S.lpg : S.rpg;
export const setPage = (S, side, p) => { S[side === 'l' ? 'lpg' : 'rpg'] = p; };
/* the row of the stores over it, and the way to the EW page */
function missilePage() { return { words: S => ({ ...storeWords(S), R5: 'EW' }), keys: (S, side) => ({ ...storeKeys(S), R5: () => setPage(S, side, 'ew') }) }; }
export const PAGES = {
  menu: {
    words: () => ({ T1: 'BIT', T3: 'VREST', L1: 'HUD', L2: 'STRS', L3: 'DMT', L4: 'EHSD', L5: 'FLIR', R1: 'ENG', R2: 'CONF', R3: 'TPOD', R4: 'IFF', R5: 'EW', B1: 'COMM', B2: 'SDAT', B3: 'EMER', B4: 'CAS', B5: 'CARD' }),
    keys: (S, side) => Object.fromEntries(Object.entries(LIST).filter(([, p]) => PAGES[p] && (p !== 'tpod' || S.pod) && (p !== 'dmt' || S.dmt) && (p !== 'cas' || S.cas)).map(([b, p]) => [b, (_, sim) => { setPage(S, side, p === 'ehsd' && S.cas?.fresh ? 'data' : p); if (p === 'tpod' && S.mav && S.stores.sel === 'agm65') { S.stores.sel = null; sim.emit('The TPOD page has taken the Maverick away again: choose IRMV once more on the STRS page.', 'warn'); } }])),      // 310
  },
  /* pages 236 to 242: what hangs where, seen from behind, what is chosen, and how it is set */
  strs: {
    words: S => ({ ...storeWords(S), L2: 'WRD', R1: 'SITE', ...(kin(S) === 'missile' ? { L4: 'COOL' } : ['rocket', 'mav'].includes(kin(S)) ? { R4: 'STEP' } : now(S)?.mode === 'AUT' ? { R2: 'LOFT' } : {}), R5: 'EW', B1: 'TONE', ...(kin(S) === 'mav' && !S.lmav ? { B4: 'ABST' } : {}), B5: S.lmav && (!now(S) || kin(S) === 'mav') ? 'TRNG' : kin(S) === 'mav' ? 'POS/GPS' : 'POS/INS' }),
    keys: (S, side) => ({ ...storeKeys(S), R5: () => setPage(S, side, 'ew') }),
    data(S) {
      const P = now(S), go = next(S), gun = S.g.gun && !P, sa = kin(S) === 'missile';      // the little triangle is only there with more than one to go (236, 245)
      return { arm: armed(S) ? 'ARM' : 'SAFE', pod: S.pod ? 1 : 0, go: P && P.qty > 1 && go[0] || 0, sta: S.stores.stations.filter(s => STORES[s.kind] && s.left > 0).map(s => [s.no, (STORES[s.kind].kin === 'missile' || s.left === 1 && (S.mav || S.lmav || ['mav', 'jdam'].includes(STORES[s.kind].kin)) ? '' : s.left + ' ') + STORES[s.kind].sta, go.includes(s.no) ? 1 : 0]),
        ...(status(S) ? { foot: status(S) } : {}),
        left: kin(S) === 'mav' ? [['MODE', 'AGM'], ['FUZE', P.fuz.replace(/[ \u2013]/g, '')]] : sa ? [['MODE', 'AGM']] : P || gun ? [['MODE', { AUT: 'AUTO', CIP: 'CCIP' }[P?.mode || 'CIP'] || P.mode], ['bomb', 'jdam'].includes(kin(S)) ? ['FUZE', P.fuz.replace(/[ \u2013]/g, '')] : ['', ''], ['TGT ELEV', Math.round(S.strike.floor)], ...(['bomb', 'jdam'].includes(kin(S)) ? [] : [['MAX', S.g.max], ['MIN', S.g.min]])] : S.lmav ? [['MODE', '----']] : [],
        right: P && !sa ? [['QTY', P.qty], ['MULT', P.mult], ...(kin(S) === 'mav' ? [] : [['INT', P.intv]])] : [] };
    },
    read: S => [armed(S) ? 'ARM' : 'SAFE', S.g.gun ? 'GUN chosen' : '', kin(S) === 'missile' ? `SA chosen, ${leftOf(S)} left, MODE AGM` : now(S) ? `${S.g.word} chosen, ${leftOf(S)} left, MODE ${now(S).mode}, FUZE ${now(S).fuz}, QTY ${now(S).qty}, MULT ${now(S).mult}, INT ${now(S).intv}` : 'no store chosen', status(S)?.join(' ')].filter(Boolean).join(', '),
  },
  irmv: missilePage(),
  ehsd: {}, ew: {}, eng: {},                                                  // ehsd and tpod: pod.js, dmt: dmt.js, ew: sidearm.js, irmv: mav.js, lmav: lmav.js; cas, rcall and data: cas.js
};
const words = (S, side) => { const p = pageOn(S, side), w = PAGES[p]?.words?.(S, side) || {}; return p === 'menu' ? w : { B3: '~MENU', ...w }; };
const keys = (S, side) => { const p = pageOn(S, side); return { ...(p === 'menu' ? {} : { B3: () => setPage(S, side, 'menu') }), ...(PAGES[p]?.keys?.(S, side) || {}) }; };
const lit = (S, side) => S.power && S.sw[side === 'l' ? 'mpcdLBrt' : 'mpcdRBrt'] === 'brt';
/* for the sheet: is there something to press this one for, what stands beside it, and the press */
export const keyLive = (S, side, b) => { if (!ground(S) || !lit(S, side)) return false; const k = keys(S, side); return b in k && !(b + 'L' in k); };
export const keySays = (S, side, b) => ground(S) && lit(S, side) ? String(words(S, side)[b] ?? '').replace(/^[=~]/, '') : '';
export const key = (sim, side, b) => { if (keyLive(sim.S, side, b)) keys(sim.S, side)[b](sim.S, sim); };
/* null: it has the picture of the other checklists */
export const pageData = (S, side) => { const p = pageOn(S, side); return ground(S) && PAGES[p]?.words ? { p, w: words(S, side), ...(PAGES[p].data?.(S, side) || {}) } : null; };
export const pageSays = (S, side) => PAGES[pageOn(S, side)]?.read?.(S, side) || '';

const run = (e, n = 5, from = 1) => Array.from({ length: n }, (_, i) => e + (from + i));
export const SEEN = { gl: ['l', [...run('T'), ...run('L'), ...run('R', 4, 2), 'R2L', ...run('B')]], gr: ['r', [...run('T'), ...run('L'), ...run('R'), 'R2L', ...run('B')]], fl: ['l', [...run('T'), ...run('L'), 'R4', 'R5', ...run('B')]], fr: ['r', [...run('T'), 'L5', ...run('R'), 'R2L', ...run('B')]] };

/* the options that UFC WPN brings to the ODU, pages 230, 276 and 290 */
export const weaponWords = S => (({ bomb: ['QTY', 'MULT', 'INTV', '', 'FUZE'], rocket: ['QTY', 'MULT', 'MIN', '', 'MAX'] })[kin(S)] || (S.g.gun ? ['', '', 'MIN', '', 'MAX'] : ['', '', '', '', ''])).map(w => (w && w.toLowerCase() === S.ufc.field ? ':' : '') + w);
/* what is typed there: the page of the ODU and the window, the figure as it stands, and what ENT does with it. The figures are those of the drill, plans.js */
export const FIGURES = { puc: 'alt', max: 'wpn', min: 'wpn', code: 'code', thdg: 'wpn', tang: 'wpn' };
export const optionOf = (S, page, n) => ({ alt: { 2: 'puc' }, wpn: { 3: 'min', 5: 'max' }, code: { 1: 'code' } })[page]?.[n] || '';

/* ---------------- the master mode and MASTER ARM ----------------
   One switch in two photos: both are asked, or after a Skip the page takes the other one for right and the hints go round in a circle */
export const armed = S => S.sw.masterArm === 'on' && S.sw.frontArm === 'on';
export function agButton(S) { if (!ground(S) || !S.power) return; S.mode = 'ag'; if (S.ufc.page === 'vstol') S.ufc = { page: 'comm', field: '', pad: false }; }

/* ---------------- the stick and the throttle ---------------- */
export const STICK = { any: {} };
const ASLEEP = {
  pickle: 'Nothing leaves: there is nothing to drop now.', trigger: 'Nothing leaves: neither the gun nor a missile is chosen.', undes: 'Nothing is designated, so there is nothing to take back.', wpInc: 'There is no target point yet.',
  tdc: 'The TDC has nothing to work: no sensor is in charge.', tdcSlew: 'The TDC has nothing to move: no sensor is in charge.', cage: 'There is nothing to uncage now.', sendRec: 'Nothing is sent: there are no markers on the F10 map here.',
};
export function thumb(sim, what) { const S = sim.S, f = ground(S) && (STICK[S.g.sensor]?.[what] || STICK.any[what]); return f ? f(sim) : no(sim, ASLEEP[what] || 'No sensor answers to that side of the switch now.'); }
