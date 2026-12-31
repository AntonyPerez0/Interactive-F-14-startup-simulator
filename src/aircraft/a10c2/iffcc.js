/* ============================================================
   A-10C II WARTHOG · THE MENUS OF THE IFFCC, IN THE AIR
   IFFCC at TEST puts MAIN MENU on the HUD, and nothing else is there. SEL on the UFC moves the arrow, DATA changes the value it stands at, ENT opens a line or takes it.
   Page 276 has the three pages of the gun, 252 the main menu, 278 the least height. On the ground, in the start-up, TEST is another thing: the tests of systems.js.

   S.menu    null, or { page: 'main', 'weapons' or 'mm30'; cur: the line of the arrow; ammo, min: what the 30 MM page has now, and what is lost if you leave it without STORE }
   S.iff     what has been taken: { consent: CCIP CONSENT OPT, ammo, min: ft }

   S.iff.goal is what has to be taken in this drill, { ammo, min } or { consent }, or null: menuNeed() is the next thing to press for it, and menuAt() says how far that has got.
   A line that nobody needs in here says so. What the guide leaves open: how far one press of DATA takes MIN ALT. In here it is STEP.
   ============================================================ */
import { noAc } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const iffStart = () => ({ consent: 'OFF', ammo: 'CM', min: 0, goal: null });
const STEP = 500, MOST = 9500;
const AMMO = () => ['CM', 'HEI', 'TP'], CONSENT = () => ['OFF', '3/9', '5 MIL'];
const turn = (list, v, by) => list[(list.indexOf(v) + by + list.length) % list.length];

/* the lines of a page: [words, value, what DATA does with it, what ENT does] */
const PAGES = {
  main: S => [['CCIP CONSENT OPT', S.iff.consent, by => { S.iff.consent = turn(CONSENT(), S.iff.consent, by); }], ['BIT'], ['AAS'], ['WEAPONS', '', null, () => open(S, 'weapons')], ['WPN REL DATA'], ['DISPLAY MODES'], ['MAINTENANCE'], ['DELTA CAL'], ['GCAS TRAINING', 'OFF']],
  weapons: S => [['30MM', S.iff.ammo, null, () => open(S, 'mm30')], ['OFFSET ADJUST'], ['VAR TGT ELEV', '0'], ['EXIT', '', null, () => open(S, 'main')]],
  mm30: S => { const M = S.menu; return [['AMMO TYPE', M.ammo, by => { M.ammo = turn(AMMO(), M.ammo, by); }], ['AMMO MFG', 'AVE'], ['PAC1 POS MODE', 'Y'], ['MIN ALT', String(M.min), by => { M.min = Math.max(0, Math.min(MOST, M.min + by * STEP)); }],
    ['RNDS', '1150'], ['RNDS RESET'], ['STORE', '', null, () => { S.iff.ammo = M.ammo; S.iff.min = M.min; open(S, 'weapons'); }]]; },
};
const TITLE = { main: 'MAIN MENU', weapons: 'WEAPONS', mm30: '30 MM' };
const LINE = { consent: 0, weapons: 3, ammo: 0, min: 3, store: 6, exit: 3 };
function open(S, page) { S.menu = { page, cur: 0, ammo: S.iff.ammo, min: S.iff.min }; }
export const openMenu = S => { open(S, 'main'); S.menu.cur = S.iff.goal?.consent === '3/9' ? 1 : 0; };                 // in one of the drills the arrow is a line further down than what is wanted
export const closeMenu = S => { S.menu = null; };

/* ---------------- the keys ---------------- */
export function menuSel(sim, to) { const M = sim.S.menu; if (M && to !== 'centre') M.cur = Math.max(0, Math.min(PAGES[M.page](sim.S).length - 1, M.cur + (to === 'down' ? 1 : -1))); }
export function menuData(sim, to) {
  const S = sim.S; if (!S.menu || to === 'centre') return; const l = PAGES[S.menu.page](S)[S.menu.cur];
  if (l[2]) l[2](to === 'up' ? 1 : -1); else no(sim, l[3] ? `Nothing changes: ${l[0]} is opened or taken with ENT.` : `${l[0]} is not needed in here.`);
}
export function menuEnter(sim) {
  const S = sim.S, l = PAGES[S.menu.page](S)[S.menu.cur];
  if (l[3]) l[3](); else no(sim, l[2] ? `Nothing opens: ${l[0]} is changed with DATA.` : `${l[0]} is not needed in here.`);
}

/* what the HUD writes: plain values */
export const menuPicture = S => ({ title: TITLE[S.menu.page], cur: S.menu.cur, wide: S.menu.page === 'main' ? 17 : 16, lines: PAGES[S.menu.page](S).map(l => [l[0], l[1] || '']) });
export const menuSays = S => { const l = PAGES[S.menu.page](S)[S.menu.cur]; return `${TITLE[S.menu.page]}, arrow at ${l[0]}${l[1] ? ' ' + l[1] : ''}`; };

/* ---------------- the way there ---------------- */
/* by the switch, not only by what is up: the checklist asks what would be if it stood elsewhere */
const menu = S => S.sw.iffcc === 'test' ? S.menu : null;
export const stored = S => { const G = S.iff.goal; return !G || Object.keys(G).every(k => S.iff[k] === G[k]); };
/* [control, which way]: the next press on the way to what has to be taken, and with `out` back out of the menu again. null: nothing more */
function path(S, out) {
  const M = menu(S), G = S.iff.goal, to = (line, then) => M.cur === line ? then : ['deskSel', M.cur < line ? 'DOWN' : 'UP'], ent = ['deskEnt', ''];
  if (!G) return null;
  if (stored(S)) return !out || !M || M.page === 'main' ? null : M.page === 'weapons' ? to(LINE.exit, ent) : M.ammo === G.ammo && M.min === G.min ? to(LINE.store, ent) : fill();
  if (!M) return ['iffcc', 'TEST'];
  if (G.consent) return M.page === 'main' ? to(LINE.consent, ['ufcData', (CONSENT().indexOf(G.consent) - CONSENT().indexOf(S.iff.consent) + 3) % 3 === 1 ? 'UP' : 'DOWN']) : M.page === 'weapons' ? to(LINE.exit, ent) : to(LINE.store, ent);      // CCIP CONSENT OPT stands on the main menu, and DATA is enough
  return M.page === 'main' ? to(LINE.weapons, ent) : M.page === 'weapons' ? to(0, ent) : fill();
  function fill() { return M.ammo !== G.ammo ? to(LINE.ammo, ['ufcData', 'UP']) : M.min !== G.min ? to(LINE.min, ['ufcData', M.min < G.min ? 'UP' : 'DOWN']) : to(LINE.store, ent); }
}
/* for the need list: the drill cannot go on before it has been taken. Without power the menu is dark, and no key does anything */
export const menuNeed = S => (path(S) || [''])[0];
export const menuWay = S => noAc(S) ? '' : (path(S) || ['', ''])[1];
/* for the steps in the menu, by name: is it that far, or further? */
const FAR = { test: M => !!M, option: M => M.page === 'main' && M.cur === LINE.consent, line: M => M.page !== 'main' || M.cur === LINE.weapons, weapons: M => M.page !== 'main', gun: M => M.page === 'mm30', type: (M, G) => M.page === 'mm30' && M.ammo === G.ammo, height: (M, G) => M.page === 'mm30' && M.ammo === G.ammo && (M.cur === LINE.min || M.min === G.min),
  feet: (M, G) => M.page === 'mm30' && M.ammo === G.ammo && M.min === G.min, store: (M, G) => FAR.feet(M, G) && M.cur === LINE.store };
const OUT = { taken: () => true, exit: M => !M || M.page === 'main' || M.page === 'weapons' && M.cur === LINE.exit, main: M => !M || M.page === 'main' };
export const menuAt = (S, k) => k in OUT ? stored(S) && OUT[k](menu(S)) : stored(S) || !!menu(S) && FAR[k](menu(S), S.iff.goal);
export const menuFirst = (S, k) => menuAt(S, k) ? '' : noAc(S) || (path(S, k in OUT) || [''])[0];
export const menuTurn = (S, k) => menuAt(S, k) || noAc(S) ? '' : (path(S, k in OUT) || ['', ''])[1];
