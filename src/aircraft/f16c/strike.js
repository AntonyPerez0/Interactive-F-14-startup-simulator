/* ============================================================
   F-16C VIPER · AT THE GROUND
   The A-G master mode: what hangs under the wings and how it is set, which page is on which display and what the buttons round it do,
   where the stick is, the laser, and what the weapon release button answers. The page of the pod, and what the stick does there, is in pod.js, and what is marked by eye, with the HUD or the helmet, in mark.js; the Maverick, its page and its eye are in mav.js; the page of the radar is in radar.js. From Chuck's F-16C guide, pages 221-275 and 324-435.
   The drills themselves, who is hit and when a bomb goes, are in runs.js. What stands on the ground and what falls on it is S.strike (kit/ground.js); a jet without it has no A-G here, and every control that
   is only for this is dead (`live` in the sheet), so the air drills are as they were.

   S.g    on           the A-G button has been pressed
          L, R         the two displays: { slots:[a, b, c], at, menu }: the pages over the buttons 14, 13 and 12, which of them is up, and whether its list is
          soi          what the stick works: 'hud', 'L' or 'R'
          prof, p      the profile that is up, and what each of the two holds: { mode, fuze, pair, gap, rp }
          gun, rng     the SMS page has the gun up instead of what hangs there, and its in-range cue, ft. pair: two rocket pods at a time
          pad          a figure is being typed: { on:'gap', title, unit, v, max }: into the profile, or into S.g if that has the name. modes: the list of delivery modes is up
          hold         weapon release is held for the computer: it lets go by itself, see pickle()
          post         a press in CCIP while the pipper was still waiting at the foot of the glass has marked that place, and the computer has the bomb now: { alt: the height you level off at, gone }
          wc           the CBU-105, which has a page of its own: { on, t: its power, and seconds since; mode: 'PRE' or 'VIS'; ba: the height it opens at; cntl: its control page is up }
          td, thumb, slide, hs, brief     the box on the HUD: see mark.js
          code         the laser code the pod shines
          pts          the steerpoints, { 1:[n, e], 2:[…] }, feet in the frame of S.strike. S.nav.no is the one selected
   S.stores            kit/sensors.js: stations and the kind that is chosen
   S.map               the ground map of the radar, the same: see radar.js

   A PAGE is an entry of PAGES: words(S, side) gives what stands beside the buttons by their number, keys(S, side) what they do. The buttons are numbered as in DCS: 1-5 along the top, 6-10 down
   the right, 11-15 along the foot from right to left, 16-20 up the left side. '*' before a word: bright. '|' between two: one below the other. Words, picture, the name of the button and what can be
   pressed all come from there, so they cannot disagree. What stands in the middle of a page is drawn in instruments/glass.js, MIDDLE. The foot, the list of pages and the frame are here already.
   ============================================================ */
import { FT, refuse } from '../kit/ground.js';
import { leftOf, mapState, nextStore, storesState } from '../kit/sensors.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export const ground = S => !!S.strike;
export const groundState = () => ({
  g: {
    on: false, soi: 'hud', L: { slots: ['fcr', 'flcs', 'test'], at: 0, menu: false }, R: { slots: ['sms', 'hsd', 'tgp'], at: 0, menu: false },
    prof: 1, p: { 1: { mode: 'CCIP', fuze: 'NOSE', pair: false, gap: 10, rp: 1 }, 2: { mode: 'CCRP', fuze: 'NOSE', pair: false, gap: 10, rp: 1 } },
    gun: false, rng: 12000, pair: false, pad: null, modes: false, hold: false, code: 1688, pts: {},
    post: null, wc: { on: false, t: 0, mode: 'PRE', ba: 1500, cntl: false }, td: null, thumb: false, slide: null, hs: false, brief: 0,
  },
  stores: storesState([], {}), map: mapState({ range: 20, side: 60, sweep: 3.2, gain: .55, grain: .5, tall: .98 }),
});

/* ---------------- what hangs there ---------------- `page`: which stores page it has */
export const STORES = {
  mk82: { name: 'M82', page: 'bomb' }, mk82air: { name: 'B49', page: 'bomb', drag: true }, snakeye: { name: 'M82S', page: 'bomb', drag: true }, mk84: { name: 'M84', page: 'bomb' }, gbu12: { name: 'GB12', page: 'bomb' },
  cbu87: { name: 'CB87B', page: 'bomb', opens: 1500 }, cbu105: { name: 'CB105', page: 'wcmd' }, hydra: { name: 'M5', page: 'rocket' },
  agm65d: { name: 'AG65D', page: 'mav', heat: true }, agm65g: { name: 'AG65G', page: 'mav', heat: true }, agm65h: { name: 'AG65H', page: 'mav' }, agm65k: { name: 'AG65K', page: 'mav' },
};
export const GUN = 512;
const store = S => S.g.gun ? { name: 'GUN', page: 'gun' } : STORES[S.stores.sel] || { name: '', page: '' };
export const profile = S => S.g.p[S.g.prof];
/* the word on the HUD and the stores page */
export const delivery = S => ({ bomb: () => profile(S).mode, wcmd: () => S.g.wc.mode, mav: () => S.mav.mode, rocket: () => 'CCIP', gun: () => 'STRF' })[store(S).page]?.() || '';
/* the computer lets go, while the button is held */
export const computed = S => !!S.g.post || ['CCRP', 'DTOS', 'VIS', 'PRE', 'BORE'].includes(delivery(S));
/* a Maverick is up: it goes at the press, once it holds somebody */
export const maverick = S => store(S).page === 'mav';
export const heatSeeker = S => !!store(S).heat;
/* the HUD's own box says where, and nothing is computed before it has been marked */
export const marksByEye = S => groundMode(S) && ['DTOS', 'VIS'].includes(delivery(S));
/* a CBU-105 needs power, and then so many seconds: on the page it counts down from A10 */
const WAKES = 10;
export const smart = S => store(S).page === 'wcmd';
export const awake = S => !smart(S) || S.g.wc.on && S.g.wc.t >= WAKES;
export const waking = S => smart(S) && S.g.wc.on && S.g.wc.t < WAKES ? `The bomb starts up: A${Math.ceil(WAKES - S.g.wc.t)}.` : '';
export function power(S, dt) { const W = S.g.wc; W.t = W.on ? Math.min(WAKES, W.t + dt) : 0; }
/* its two ways of release; with VIS the HUD has the stick at once, page 373 */
const wcMode = (S, m) => { S.g.wc.mode = m; if (m === 'VIS') S.g.soi = 'hud'; };
/* the gun is counted in tens: the last figure is not shown, and 51 are 512 rounds */
export const loaded = S => (S.g.gun ? String(Math.floor((GUN - S.fight.gun.fired) / 10)).padStart(2, '0') : leftOf(S)) + store(S).name;
const any = S => S.g.gun ? S.fight.gun.fired < GUN : leftOf(S) > 0;
/* a high-drag bomb opens its tail with any fuze but the one in the nose alone */
export const highDrag = S => !!store(S).drag && profile(S).fuze !== 'NOSE';
/* one switch in two photos: both are asked, or after a Skip the page takes the other one for right and the hints go round in a circle */
export const armed = S => S.sw.masterArm === 'arm' && S.sw.hudArm === 'arm';
/* the pages say RDY in SIMULATE too, page 400: everything looks as if it were armed, and nothing leaves */
export const readyShown = S => S.sw.masterArm !== 'off';
export const laserReady = S => S.power && S.sw.laserArm === 'arm' && S.sw.hudLaser === 'arm' && S.sw.rightHdpt === 'on';
/* the first stop of the trigger, and the second is past it */
export const lasing = S => laserReady(S) && (S.sw.trigger1 === 'in' || S.sw.trigger === 'in');

/* ---------------- the pages ---------------- */
const RING = ['CCRP', 'CCIP', 'DTOS'], LIST = ['CCIP', 'CCRP', 'DTOS', 'LADD', 'MAN'], FUZES = ['NOSE', 'TAIL', 'NSTL'];
const after = (L, v) => L[(L.indexOf(v) + 1) % L.length];
const DIGITS = { 20: 1, 19: 2, 18: 3, 17: 4, 16: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 0 };
const type = (on, title, max, unit = '') => S => { S.g.pad = { on, title, unit, v: '', max }; };
const holds = (S, on) => on in S.g ? S.g : on in S.g.wc ? S.g.wc : profile(S);
const enter = S => { const P = S.g.pad, v = +P.v; if (P.v && v > 0) holds(S, P.on)[P.on] = v; S.g.pad = null; };
export const STORE_PAGES = {
  bomb: {
    words: S => { const P = profile(S); return { 7: 'PROF' + S.g.prof, 8: `${P.rp}  ${P.pair ? 'PAIR' : 'SGL'}`, 9: P.gap + 'FT', 10: 'RP|' + P.rp, 18: (highDrag(S) ? 'HI DRAG|' : '') + P.fuze }; },
    keys: S => { const P = profile(S); return {
      7: () => { S.g.prof = 3 - S.g.prof; }, 8: () => { P.pair = !P.pair; }, 9: type('gap', 'IMPACT SPACING', 3, 'FT'), 10: type('rp', 'RELEASE PULSES', 2), 18: () => { P.fuze = after(FUZES, P.fuze); }, 2: () => { S.g.modes = true; } }; },
  },
  /* single shots or a whole pod for a press is set in the mission, not here */
  rocket: { words: S => ({ 8: S.g.pair ? 'PAIR' : 'SGL' }), keys: S => ({ 8: () => { S.g.pair = !S.g.pair; } }) },
  /* pages 370 to 372. What says nothing to DCS yet, the azimuth, the delay and the wind, is written there and no more; and one at a time: the triangle at the left */
  wcmd: {
    words: S => S.g.wc.cntl ? { 2: '', 5: '*CNTL', 6: 'TGT WD|0   0KTS', 7: 'WD SOURCE|MP', 17: 'SPIN|500RPM', 18: `BA ${S.g.wc.ba}FT`, 19: 'AD 2.87SEC', 20: 'ATK AZ|0\u00b0' } : { 5: 'CNTL', 7: S.g.wc.on ? 'PWR|ON' : 'PWR|OFF', 8: awake(S) ? '' : 'BIT' },
    keys: S => { const W = S.g.wc, turn = () => { W.cntl = !W.cntl; }; return W.cntl ? { 5: turn, 18: type('ba', 'BURST ALTITUDE', 4) } : { 2: () => wcMode(S, W.mode === 'VIS' ? 'PRE' : 'VIS'), 5: turn, 7: () => { W.on = !W.on; W.t = 0; } }; },
  },
  gun: { words: S => ({ 9: S.g.rng + 'FT|RNG' }), keys: () => ({ 9: type('rng', 'BULLET IN-RANGE', 5, 'FT'), 2: (S, sim) => no(sim, 'STRF is what you want here: strafe.') }) },
};
export const PAGES = {
  sms: {
    words(S) {
      const G = S.g; if (G.pad) return { 2: 'ENTR', 3: 'RTN', 4: 'RCL', ...DIGITS };
      const top = { 1: G.gun ? 'GUN' : 'A-G', 2: delivery(S), 4: 'INV', 6: loaded(S) };
      return G.modes ? { ...top, ...Object.fromEntries(LIST.map((m, i) => [20 - i, (m === delivery(S) ? '*' : '') + m])) } : { ...top, ...(STORE_PAGES[store(S).page]?.words(S) || {}) };
    },
    keys(S) {
      const G = S.g; if (G.pad) return { 2: enter, 3: () => { G.pad = null; }, 4: () => { G.pad.v = G.pad.v.slice(0, -1); }, ...Object.fromEntries(Object.entries(DIGITS).map(([n, d]) => [n, () => { if (G.pad.v.length < G.pad.max) G.pad.v += d; }])) };
      if (G.modes) return { 2: () => { G.modes = false; }, ...Object.fromEntries(LIST.slice(0, 3).map((m, i) => [20 - i, () => { profile(S).mode = m; G.modes = false; }])) };      // LADD and MAN are written there and do nothing in DCS
      if (smart(S) && G.wc.cntl) return STORE_PAGES.wcmd.keys(S);
      return { 1: () => { G.gun = !G.gun; G.hold = false; }, ...(G.gun ? {} : { 6: () => { nextStore(S); } }), ...(STORE_PAGES[store(S).page]?.keys(S) || {}) };
    },
    data: S => { const P = S.g.pad; return P ? { pad: [P.title, (P.v || holds(S, P.on)[P.on]) + P.unit] } : { rdy: readyShown(S) && any(S) && awake(S) ? 1 : 0, ...(smart(S) ? { wc: wcmdPage(S) } : {}), ...(STORE_PAGES[store(S).page]?.data?.(S) || {}), note: !S.g.modes && store(S).opens ? `BA ${store(S).opens}FT` : '' }; },
    read: S => S.g.pad ? `${S.g.pad.title}: ${S.g.pad.v || 'nothing yet'}` : [loaded(S), delivery(S), maverick(S) ? (S.mav.on ? 'PWR ON' : 'PWR OFF') + `, station ${S.mav.sta}` : '', smart(S) ? S.g.wc.cntl ? 'CNTL' : S.g.wc.on ? 'PWR ON' : 'PWR OFF' : '', smart(S) ? `BA ${S.g.wc.ba}FT` : '', readyShown(S) && awake(S) ? 'RDY' : waking(S)].filter(Boolean).join(', '),
  },
  fcr: {}, tgp: {}, wpn: {}, flcs: {}, test: {},
  /* page 340: the route, with the steerpoint that is up filled, from straight above and the way you go at the top. route: miles ahead and to the right; the outer ring is 30 miles */
  hsd: {
    words: () => ({ 1: 'DEP', 2: 'DCPL', 3: 'NORM', 4: 'MSG', 5: 'CNTL', 6: 'XMT|OFF', 9: 'FR|ON' }),
    data(S) { const h = S.air.hdg * Math.PI / 180, m = S.strike.me; return { hdg: Math.round(S.air.hdg), at: S.nav.no, route: Object.entries(S.g.pts).map(([no, [n, e]]) => { const a = (n - m.n) / FT, b = (e - m.e) / FT; return [+no, Math.round((a * Math.cos(h) + b * Math.sin(h)) * 10) / 10, Math.round((b * Math.cos(h) - a * Math.sin(h)) * 10) / 10]; }) }; },
    read: S => 'the route, steerpoint ' + S.nav.no,
  },
};
/* station: the one that goes next has its number in a box */
function wcmdPage(S) {
  const W = S.g.wc, L = S.stores.stations.filter(s => s.kind === S.stores.sel && s.left > 0).map(s => s.no); return { cntl: W.cntl ? 1 : 0, sta: L[0] || 0, all: L, wakes: W.on && !awake(S) ? 'A' + Math.ceil(WAKES - W.t) : '', says: ['TGT WD 0/0MP', 'SPIN 500RPM', 'AD 2.87SEC', `BA ${W.ba}FT`, 'ATK AZ 0\u00b0'] };
}
const NAMES = { fcr: 'FCR', tgp: 'TGP', wpn: 'WPN', sms: 'SMS', hsd: 'HSD', flcs: 'FLCS', test: 'TEST' }, MENU = { 20: 'fcr', 19: 'tgp', 18: 'wpn', 6: 'sms', 7: 'hsd', 9: 'test', 10: 'flcs' }, SLOT = { 14: 0, 13: 1, 12: 2 };
/* minutes and seconds to the steerpoint, as the HUD has it */
export const clock = S => { const t = S.air.tas > 60 ? Math.min(59999, Math.round(Math.hypot(S.nav.stp[0] - S.nav.me[0], S.nav.stp[1] - S.nav.me[1]) / S.air.tas * 3600)) : 0; return String(Math.floor(t / 60)).padStart(3, '0') + ':' + String(t % 60).padStart(2, '0'); };
/* pages the stick can work, the likeliest first */
const HANDS = ['tgp', 'fcr', 'wpn'];

export const pageOn = (S, side) => S.g[side].menu ? 'menu' : S.g[side].slots[S.g[side].at];
export function words(S, side) {
  const D = S.g[side], foot = { 15: 'SWAP', 11: side === 'R' && pageOn(S, side) === 'sms' ? 'S-J' : 'DCLT', ...Object.fromEntries(Object.entries(SLOT).map(([n, i]) => [n, D.slots[i] ? (i === D.at ? '*' : '') + NAMES[D.slots[i]] : ''])) };
  return D.menu ? { 1: 'BLANK', 2: 'HAD', 4: 'RCCE', 5: 'RESET|MENU', 17: 'TFR', 16: 'FLIR', 8: 'DTE', ...Object.fromEntries(Object.entries(MENU).map(([n, p]) => [n, (p === D.slots[D.at] ? '*' : '') + NAMES[p]])), ...foot } : { ...(PAGES[pageOn(S, side)]?.words?.(S, side) || {}), ...foot };
}
/* a page is only in one place: picked here, it goes from wherever else it was */
function pick(S, side, page) {
  const D = S.g[side], O = S.g[side === 'L' ? 'R' : 'L'];
  for (const q of [D, O]) q.slots = q.slots.map(p => p === page ? '' : p);
  D.slots[D.at] = page; D.menu = false;
  if (!O.slots[O.at]) O.at = Math.max(0, O.slots.findIndex(Boolean));
  if (S.g.soi !== 'hud' && !HANDS.includes(pageOn(S, S.g.soi))) S.g.soi = 'hud';
}
/* what the buttons do. A bright word at the foot pressed again, or an empty place there, opens the list of pages */
function keys(S, side) {
  const D = S.g[side], out = D.menu ? Object.fromEntries(Object.entries(MENU).map(([n, p]) => [n, () => pick(S, side, p)])) : { ...(PAGES[pageOn(S, side)]?.keys?.(S, side) || {}) };
  for (const [n, i] of Object.entries(SLOT)) out[n] = () => { if (D.menu && i === D.at && D.slots[i]) D.menu = false; else { D.menu = i === D.at || !D.slots[i]; D.at = i; } S.g.pad = null; S.g.modes = false; if (S.g.soi === side && !HANDS.includes(pageOn(S, side))) S.g.soi = 'hud'; };
  return out;
}
const lit = S => S.power && S.sw.mfdSw === 'on';
/* for the sheet: is there something to press this one for, what stands beside it, and the press */
export const osbLive = (S, side, n) => groundMode(S) && lit(S) && n in keys(S, side);
export const osbSays = (S, side, n) => groundMode(S) && lit(S) ? String(words(S, side)[n] ?? '').replace(/^\*/, '').replace(/\|/g, ' ').replace(/ +/g, ' ') : '';
export const osb = (sim, side, n) => { if (osbLive(sim.S, side, n)) keys(sim.S, side)[n](sim.S, sim); };
export const pageData = (S, side) => { const p = pageOn(S, side); return { page: p, w: words(S, side), soi: S.g.soi === side ? 1 : 0, hand: HANDS.includes(p) ? 1 : 0, ...(PAGES[p]?.data?.(S, side) || {}) }; };
export const pageRead = (S, side) => { const p = pageOn(S, side); return (p === 'menu' ? 'List of pages' : NAMES[p] + ' page') + (S.g.soi === side ? ', the stick is on it' : '') + (PAGES[p]?.read ? ', ' + PAGES[p].read(S, side) : ''); };

/* ---------------- the master mode ---------------- the dogfight switch overrides it */
export const groundMode = S => ground(S) && S.g.on && !S.w.aa && S.sw.dgft === 'centre';
export function agButton(S) { S.g.on = !groundMode(S); S.w.aa = false; S.g.pad = null; S.g.modes = false; S.g.hold = false; }

/* ---------------- the stick ----------------
   DMS up gives it to the HUD, down to a display, and down again to the other one if that has a page for it. WORKS says what the hats and buttons do there:
   { tgp:{ tms(sim, way), slew(sim), fov(sim), zoom(sim, by) }, … }, way: 'up' 'upl' 'down' 'left' 'right' */
export const WORKS = { hud: {}, tgp: {}, fcr: {}, wpn: {} };
export const stickOn = S => S.g.soi === 'hud' ? 'hud' : pageOn(S, S.g.soi);
export function dms(sim, to) {
  const S = sim.S; if (to === 'up') { S.g.soi = 'hud'; return; } if (to !== 'down') return;
  const can = ['L', 'R'].filter(q => HANDS.includes(pageOn(S, q))).sort((a, b) => HANDS.indexOf(pageOn(S, a)) - HANDS.indexOf(pageOn(S, b)));
  if (!can.length) return no(sim, 'Neither display has a page the stick can work: FCR, TGP or WPN.');
  S.g.soi = can.find(q => q !== S.g.soi) || S.g.soi;
}
const ON = { hud: 'the HUD', tgp: 'the pod page', fcr: 'the radar page', wpn: 'the weapon page' };
export function hand(sim, what, to) { const k = stickOn(sim.S), f = WORKS[k]?.[what]; if (f) f(sim, to); else no(sim, `Nothing happens: the stick is on ${ON[k] || 'nothing'}. DMS DOWN gives it to a display, DMS UP to the HUD.`); }
/* the grey button: with bombs up it goes round the delivery modes, with Mavericks it takes the next station */
export function step(S) { if (store(S).page === 'bomb') profile(S).mode = after(RING, profile(S).mode); else if (smart(S)) wcMode(S, S.g.wc.mode === 'VIS' ? 'PRE' : 'VIS'); else STORE_PAGES[store(S).page]?.step?.(S); }

/* ---------------- steerpoints and the laser code ---------------- */
export function stpt(sim, to) {
  const S = sim.S, L = Object.keys(S.g.pts).map(Number); if (to === 'centre') return;
  if (S.ded !== 'cni') return no(sim, 'The arrows change what the DED shows, and that is another page. DCS switch to RTN first.');
  if (L.length) S.nav.no = L[(L.indexOf(S.nav.no || 1) + (to === 'up' ? 1 : L.length - 1)) % L.length];
}

/* ---------------- the trigger and the release button ---------------- */
export function laser(sim, to) {
  const S = sim.S; if (to !== 'in') return;
  const why = refuse(S, [[groundMode, 'The laser does not fire: this is not A-G.'], [s => s.sw.rightHdpt === 'on', 'The laser does not fire: the pod has no power. RIGHT HDPT, on the right console.'], [s => s.sw.laserArm === 'arm' && s.sw.hudLaser === 'arm', 'The laser does not fire: LASER ARM is off.']]);
  if (why) { no(sim, why); sim.set('trigger1', 'out'); }
}
/* the button is held, and nothing has happened to it since */
export const holding = S => S.g.hold && groundMode(S) && armed(S) && computed(S) && awake(S) && (!marksByEye(S) || !!S.strike.mark);
/* A press. In CCIP the weapon goes at once: `now` does that, from runs.js, by way of release() in combat.js. Where the computer lets go, S.g.hold is set, and the button stays in without a finger on it until the bomb is gone
   (`stays` in systems.js) or it is pressed again: a mouse, a finger and a key can all do that. In DCS the thumb stays on it. Whoever lets the bomb go sets `hold` to false. */
export function pickle(sim, now) {
  const S = sim.S, why = refuse(S, [[s => !s.g.gun, 'The gun is up, and it fires with the trigger. This button is for what hangs under the wings.'], [armed, 'Nothing leaves: MASTER ARM is not at ARM.'], [s => s.stores.sel, 'Nothing leaves: no weapon is up on the SMS page.'], [s => leftOf(s) > 0, `No ${store(S).name} left.`], [s => !s.g.pad && !s.g.modes, 'Nothing leaves: the SMS page is still asking you something. Finish that first.']]);
  if (why) return no(sim, why);
  if (maverick(S)) return now ? now(sim) : false;
  const yet = refuse(S, [[s => !smart(s) || s.g.wc.on, 'Nothing leaves: the bomb has no power. PWR, beside it on the SMS page.'], [awake, 'Nothing leaves: the bomb is still starting up. Wait for RDY.'], [s => !marksByEye(s) || s.strike.mark, 'Nothing leaves: nothing is marked yet. Lay the box on him, then TMS UP.']]);
  if (yet) return no(sim, yet);
  if (computed(S)) S.g.hold = true; else if (now) now(sim);
  return true;
}
