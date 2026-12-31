/* ============================================================
   A-10C II WARTHOG · THE STORES PAGES
   What hangs there and with which settings it goes: the DSMS on the left MFCD with its page for one profile (PROFILE CONTROL), the settings behind that (PROFILE SETTINGS) and the list (PROFILES).
   From Chuck's A-10C guide, pages 239-242, 248-251, 267-270, 294-295 and 312-314. What each weapon has on its pages is WEAPONS in plans.js; the painters are STORES in instruments/glass.js.

   S.pro   null, or in a drill with `hung` in RUNS:
     sub     the page that is up: 'stat' the stations, 'prof', 'set' or 'list', and of the inventory 'inv' the stations, 'sel' INVENTORY SELECT, 'gbu' the page of a GBU-12 or GBU-54, 'rkt' that of the laser rockets and 'cbu' that of a CBU-105
     inv     { sta: the station that is up there, what: hangs on it, code: the laser code on its page, hof: the height of function; the bomb has them only after LOAD }
     hof     the height of function of each CBU-105, ft, by its station: page 312
     cur     what is chosen, null for WPNS OFF: { name, manual, sta: [stations], rel, qty, ft, mode, fuze, min, dirty }. manual: made by a press on a station, M/ before its name; else the active profile of the list
     list    the profiles as they are saved, by name, in the order of the list
     at      the line of the arrow on PROFILES, 0 is WPNS OFF
     mans    the manual ones as you left them, by name
   S.hung  the stations, with what is left on them: desk.js

   A value goes in by typing it on the UFC and then pressing the button beside it: page 127. A button for something the drill does not need is dead.
   path(S) is the next press on the way to the profile the drill wants (`want` in RUNS), and how far along that is; the steps of the sheet go by the names in STEP.
   ============================================================ */
import { need } from './combat.js';
import { takePad } from './desk.js';
import { FRESH, RELEASE, RUNS, WEAPONS } from './plans.js';
import { burnt } from './strike.js';
import { hudOn, hungUp, screen } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
const Q = S => S.strike && RUNS[S.air.scene] || {};
const names = S => ['WPNS OFF', ...Object.keys(S.pro.list)];
const ripples = P => P.rel.startsWith('RIP');
const has = (S, name) => hungUp(S).filter(h => h[1] === WEAPONS[name].store);
/* which of its stations are switched on: all with it on them for a saved profile, and for rockets always */
const stationsOf = (S, name, only) => !only && WEAPONS[name].gps ? nextOf(S, name) : has(S, name).map(h => h[0]).filter(n => !only || WEAPONS[name].all || n === only);
/* what flies to a place of its own goes one at a time, and the next one is on by itself */
const nextOf = (S, name) => { const l = has(S, name), h = l.find(q => q[3]) || l[0]; return h ? [h[0]] : []; };
export const leftOf = S => !S.pro || !S.pro.cur ? 0 : S.pro.cur.sta.reduce((n, k) => n + (hungUp(S).find(h => h[0] === k)?.[3] || 0), 0);
/* every one of that kind, for what may be typed */
const allOf = (S, name) => has(S, name).reduce((n, h) => n + h[3], 0);
/* so many fall: turn by turn from the stations that are on, the fullest first */
export function takes(S, n) { while (n-- > 0) { const l = hungUp(S).filter(h => S.pro.cur.sta.includes(h[0]) && h[3] > 0).sort((a, b) => b[3] - a[3])[0]; if (!l) return; l[3]--; } const P = S.pro.cur; if (P && !P.manual && WEAPONS[P.name].gps) P.sta = nextOf(S, P.name); }
export const rearm = S => { const was = S.hung; S.hung = structuredClone(Q(S).hung); { const P = S.pro.cur; if (P && !P.manual && WEAPONS[P.name].gps) P.sta = nextOf(S, P.name); } for (const h of S.hung) if (coded(h)) h[2] = was.find(o => o[0] === h[0])[2]; };      // new ones have the code the old ones had
/* the laser code of a bomb is the third word of its station */
const coded = h => Object.values(WEAPONS).some(w => w.code && w.store === h[1]);
/* the station the next one falls from, and its code */
const nextFrom = S => { const P = S.pro && S.pro.cur, l = P && hungUp(S).filter(h => P.sta.includes(h[0])).sort((a, b) => b[3] - a[3]); return l && (WEAPONS[P.name].all && Q(S).code && l.find(h => coded(h) && +h[2] !== Q(S).code) || l[0]); };      // rockets leave from both wings: then the one whose code is another than this drill wants
export const bombCode = S => { const h = nextFrom(S); return h && coded(h) ? +h[2] : 0; };
/* the words of the HUD: which profile, and from which stations, the higher one first */
export const nameOf = P => P.manual ? WEAPONS[P.name].man : P.name;
export const stationWords = S => { const on = S.pro.cur.sta.filter(k => hungUp(S).find(h => h[0] === k)?.[3]); return on.length ? WEAPONS[S.pro.cur.name].gps ? 'RDY' : on.slice().sort((a, b) => b - a).join('') : 'EMPTY'; };
/* how many leave with one press, and how. RIP PRS lets go the number that is set, in pairs: pages 240, 268 and 372 */
export const salvo = P => ({ SGL: { n: 1 }, PRS: { n: 2, pair: true }, 'RIP SGL': { n: P.qty }, 'RIP PRS': { n: 2 * Math.ceil(P.qty / 2), pair: true } })[P.rel];

export function storesStart(S) {
  const q = Q(S); if (!q.hung) return; S.hung = structuredClone(q.hung);
  S.pro = { sub: 'stat', cur: null, at: 0, inv: { sta: 0, what: '', code: '', hof: 0 }, hof: structuredClone(q.hof || {}), mans: structuredClone(q.mans || {}), list: Object.fromEntries(q.list.map(n => [n, { ...fresh(n), ...(q.rel?.[n] || {}) }])) };
  if (q.cur) choose(S, q.cur);
}
/* what knows only CCRP: pages 294 and 313 */
const fresh = name => ({ ...FRESH, ...(WEAPONS[name].gps ? { mode: 'CCRP' } : {}) });
function choose(S, name) { S.pro.cur = name === 'WPNS OFF' ? null : { name, manual: false, dirty: false, ...S.pro.list[name], sta: stationsOf(S, name) }; }
/* the DMS, with the HUD as the sensor of interest: the next profile of the list. The other master modes than GUNS */
export function nextProfile(S, by) { const l = names(S), i = S.pro.cur ? l.indexOf(S.pro.cur.name) : 0; choose(S, l[(i + by + l.length) % l.length]); }
function station(S, no_) {
  const name = Object.keys(WEAPONS).find(n => WEAPONS[n].store === hungUp(S).find(h => h[0] === no_)[1] && WEAPONS[n].man); if (!name) return;
  const mine = S.pro.mans[name], P = S.pro.cur = { name, manual: true, dirty: false, ...fresh(name), ...(mine || {}), sta: stationsOf(S, name, no_) }, saved = S.pro.list[name];
  P.dirty = !!mine && (!saved || Object.keys(mine).some(k => mine[k] !== saved[k]));      // changed before, and never saved: SAVE is still to be pressed
}

/* ---------------- the buttons ---------------- by their numbers, as KEYS and WORDS of desk.js have them */
const STATION = { 20: 5, 19: 4, 18: 3, 17: 2, 16: 1, 6: 7, 7: 8, 8: 9, 9: 10, 10: 11 };
const page = (S, sub) => { S.pro.sub = sub; };
const change = (S, o) => { const P = S.pro.cur; Object.assign(P, o, { dirty: true }); if (P.manual) { const { rel, qty, ft, mode, fuze, min } = P; S.pro.mans[P.name] = { rel, qty, ft, mode, fuze, min }; } };
/* what is in the brackets on the HUD goes into the value */
function takesIn(sim, key, words, least, most, why) {
  const S = sim.S; if (!S.pad) return no(sim, `Nothing goes in: type the figure on the UFC first, then press the button beside ${words}.`);
  const v = +takePad(S); if (v < least || v > most) return no(sim, v > most && why || `${v} does not go in. ${words} takes ${least} to ${most}.`); change(S, { [key]: v });
}
const save = S => { const { name, rel, qty, ft, mode, fuze, min } = S.pro.cur; S.pro.list[name] = { rel, qty, ft, mode, fuze, min }; S.pro.cur.dirty = false; S.pro.at = 0; page(S, 'list'); };
/* the next one of a list */
const turn = (list, v) => list[(list.indexOf(v) + 1) % list.length];
const MODES = ['CCIP', 'CCRP'];
/* the height of function, with its letter: the two of page 312. What else there is behind that button the guide does not show */
const HOF = { 1800: 'G', 2200: 'H' }, hofWords = v => `${v} - ${HOF[v]}`, cluster = h => h[1] === 'CBU-105';
function loadsHof(sim, twin) {
  const S = sim.S, I = S.pro.inv, to = [I.sta, ...(twin ? [12 - I.sta] : [])]; for (const n of to) S.pro.hof[n] = I.hof;
  sim.emit(`Loaded: the CBU-105 on station ${to.join(' and ')} opens at ${I.hof} ft.`, 'good');
}
/* LOAD gives what is on the page to the bomb, LOAD SYM to the one under the other wing too */
function loads(sim, twin) {
  const S = sim.S, I = S.pro.inv, to = hungUp(S).filter(h => coded(h) && (h[0] === I.sta || twin && h[0] === 12 - I.sta)); for (const h of to) h[2] = I.code;
  sim.emit(`Loaded: the ${I.what} on station ${to.map(h => h[0]).sort().join(' and ')} looks for laser code ${I.code}.`, 'good');
}
const PAGES = {
  stat: S => ({ 1: () => { S.pro.at = 0; page(S, S.pro.cur && WEAPONS[S.pro.cur.name].rows ? 'prof' : 'list'); }, ...(Q(S).code || Q(S).hof ? { 5: () => page(S, 'inv') } : {}),
    ...Object.fromEntries(Object.entries(STATION).filter(([, n]) => { const h = hungUp(S).find(q => q[0] === n); return h && h[3] && Object.values(WEAPONS).some(w => w.store === h[1] && w.man); }).map(([k, n]) => [k, () => station(S, n)])) }),
  prof: (S, P = S.pro.cur, W = WEAPONS[P.name]) => ({ 1: () => page(S, 'stat'), 2: () => { S.pro.at = 0; page(S, 'list'); }, ...(W.gps && !P.dirty ? {} : { 3: () => save(S) }), ...(W.sets ? { 16: () => page(S, 'set') } : {}), ...(W.gps ? {} : {
    6: () => change(S, { rel: turn(RELEASE, P.rel) }), ...(Q(S).ccrp ? { 10: () => change(S, { mode: turn(MODES, P.mode) }) } : {}), ...(W.fuzes ? { 7: () => change(S, { fuze: turn(W.fuzes, P.fuze) }) } : {}),
    ...(ripples(P) ? { 8: (s, sim) => takesIn(sim, 'qty', 'RIP QTY', 1, allOf(S, P.name), `There are only ${allOf(S, P.name)} of them. Type another figure.`) } : {}), ...(ripples(P) && W.ft ? { 9: (s, sim) => takesIn(sim, 'ft', 'FT', 10, 990) } : {}) }) }),
  set: (S, P = S.pro.cur) => ({ 1: () => page(S, 'stat'), 2: () => page(S, 'prof'), ...(WEAPONS[P.name].gps && !P.dirty ? {} : { 3: () => save(S) }), 18: (s, sim) => takesIn(sim, 'min', 'MIN ALT', 0, 20000) }),
  list: S => ({ 1: () => page(S, 'stat'), 20: () => { S.pro.at = Math.max(0, S.pro.at - 1); }, 19: () => { S.pro.at = Math.min(names(S).length - 1, S.pro.at + 1); }, 17: () => choose(S, names(S)[S.pro.at]) }),
  inv: S => ({ 1: () => page(S, 'stat'), 14: () => page(S, 'stat'), ...Object.fromEntries(Object.entries(STATION).filter(([, n]) => hungUp(S).some(h => h[0] === n && h[3] && (coded(h) || cluster(h) && Q(S).hof))).map(([k, n]) => [k, () => { S.pro.inv = { sta: n, what: hungUp(S).find(h => h[0] === n)[1], code: hungUp(S).find(h => h[0] === n)[2], hof: S.pro.hof[n] || 0 }; page(S, 'sel'); }])) }),
  sel: S => ({ 1: () => page(S, 'stat'), 14: () => page(S, 'stat'), 2: () => page(S, 'inv'), 3: () => page(S, S.pro.inv.hof ? 'cbu' : S.pro.inv.what === 'M-151L' ? 'rkt' : 'gbu') }),
  cbu: S => ({ 1: () => page(S, 'stat'), 14: () => page(S, 'stat'), 2: () => page(S, 'sel'), 18: () => { S.pro.inv.hof = turn(Object.keys(HOF).map(Number), S.pro.inv.hof); }, 9: (s, sim) => loadsHof(sim), 10: (s, sim) => loadsHof(sim, true) }),
  gbu: S => bombPage(S, 7), rkt: S => bombPage(S, 18),
};
/* `at`: the button beside LSR CODE */
function bombPage(S, at) {
  return { 1: () => page(S, 'stat'), 14: () => page(S, 'stat'), 2: () => page(S, 'sel'), 9: (s, sim) => loads(sim), 10: (s, sim) => loads(sim, true),
    [at]: (s, sim) => { if (S.pad.length !== 4) return no(sim, S.pad ? `${S.pad} does not go in. A laser code has four figures.` : 'Nothing goes in: type the code on the UFC first, then press the button beside LSR CODE.'); S.pro.inv.code = takePad(S); } };
}
const SAYS = {
  stat: () => ({ 1: 'PROF', 5: 'INV', ...Object.fromEntries(Object.entries(STATION).map(([k, n]) => [k, 'station ' + n])) }),
  prof: (S, P = S.pro.cur) => WEAPONS[P.name].gps ? { 1: 'STAT', 2: 'PROF MAIN', 3: P.dirty ? 'SAVE' : '', 6: P.name === 'CBU-105' ? P.rel : '', 7: P.fuze, 10: 'MODE ' + P.mode, 16: 'CHG SET', 18: 'NEW' } : ({ 1: 'STAT', 2: 'PROF MAIN', 3: 'SAVE', 6: P.rel, 7: WEAPONS[P.name].fuze ? P.fuze : '', 8: 'RIP QTY', 9: 'FT', 10: 'MODE ' + P.mode, 16: 'CHG SET', 18: 'NEW' }),
  set: (S, P = S.pro.cur) => ({ 1: 'STAT', 2: 'RET', 3: 'SAVE', ...Object.fromEntries(Object.entries(WEAPONS[P.name].sets).map(([k, w]) => [k, w[0]])) }),
  list: () => ({ 1: 'STAT', 2: 'VIEW PRO', 20: 'arrow up', 19: 'arrow down', 17: 'ACT PRO', 6: 'MOVE', 7: 'MOVE', 9: 'PRO ON' }),
  inv: () => ({ 1: 'STAT', ...Object.fromEntries(Object.entries(STATION).map(([k, n]) => [k, 'station ' + n])) }),
  sel: S => ({ 1: 'STAT', 2: 'RET', 3: 'INV STAT', 4: 'HOME TER', 5: 'CLR STA', 6: 'BOMB', 7: 'CBU', 8: 'GBU', 9: 'MISC', 20: 'RACK', ...(['GBU-12', 'M-151L'].includes(S.pro.inv.what) ? { 16: 'ROCKET' } : {}) }),
  cbu: () => ({ 1: 'STAT', 2: 'RET', 9: 'LOAD', 10: 'LOAD SYM', 20: 'FZU39', 19: 'FNC TIME', 18: 'HOF' }),
  rkt: () => ({ 1: 'STAT', 2: 'RET', 4: 'LAU', 5: 'QTY', 6: 'MNT TER', 7: 'MOTOR', 8: 'LAUNCHER', 9: 'LOAD', 10: 'LOAD SYM', 20: 'M-151L APKWS', 19: 'POD SET', 18: 'LSR CODE' }),
  gbu: S => ({ 1: 'STAT', 2: 'RET', 7: 'LSR CODE', 9: 'LOAD', 10: 'LOAD SYM', 20: 'NOSE FZ', 18: 'TAIL FZ', 17: 'TAIL SET', ...(S.pro.inv.what === 'GBU-12' ? { 6: 'MNT PYLON', 16: 'SERIES' } : {}) }),
};
/* The DMS changes the profile whichever page is up: with nothing chosen any more there is none to show, and one whose settings are dead in here shows its PROFILE CONTROL, or without one the stations */
const INV = ['inv', 'sel', 'gbu', 'rkt', 'cbu'], sub = S => { const P = S.pro.cur, at = S.pro.sub; return ['list', ...INV].includes(at) ? at : !P || !WEAPONS[P.name].rows ? 'stat' : at === 'set' && !WEAPONS[P.name].sets ? 'prof' : at; };
export const storesKeys = S => PAGES[sub(S)](S);
export const storesWords = S => SAYS[sub(S)](S);

/* ---------------- what the page shows ---------------- plain values */
const filled = (v, P, S) => v === '$min' ? String(P.min) : v === '$code' ? String(bombCode(S)) : v === '$hof' ? hofWords(S.pro.hof[P.sta[0]]) : v;
export function storesPicture(S) {
  const P = S.pro.cur, W = P && WEAPONS[P.name], at = sub(S), d = { sub: at, name: P ? nameOf(P) : '', on: P ? P.sta : [], rel: P ? P.rel : '', fuze: W && W.fuze ? P.fuze : '', mode: P ? P.mode : '', act: P && !P.manual ? P.name : '' };
  if (W && W.gps) d.gps = 1;
  if (at === 'prof' || at === 'set') Object.assign(d, { head: P.name, dirty: P.dirty ? 1 : 0, rows: W.rows.map(r => [r[0], filled(r[1], P, S), r[2] ? 1 : 0]) });
  if (at === 'prof' && ripples(P)) Object.assign(d, { qty: P.qty, ft: W.ft ? P.ft : null });
  if (at === 'set') d.sets = Object.entries(W.sets).map(([k, w]) => [+k, w[0], filled(w[1], P, S), w[2] || '']);
  if (at === 'list') Object.assign(d, { at: S.pro.at, names: names(S) });
  if (['sel', 'gbu', 'rkt', 'cbu'].includes(at)) d.inv = { sta: S.pro.inv.sta, what: S.pro.inv.what, code: S.pro.inv.code, hof: S.pro.inv.hof ? hofWords(S.pro.inv.hof) : '' }; if (Q(S).code && (at === 'stat' || at === 'inv')) d.eo = 1;                          // only on the two pages with the stations: pages 321 and 322
  return d;
}
export function storesSays(S) {
  const P = S.pro.cur, at = sub(S), what = !P ? 'WPNS OFF' : `${nameOf(P)}, ${P.rel}` + (ripples(P) ? `, quantity ${P.qty}` + (WEAPONS[P.name].ft ? `, ${P.ft} ft` : '') : '') + (P.min ? `, MIN ALT ${P.min}` : '') + (P.mode !== 'CCIP' ? ', ' + P.mode : '') + (WEAPONS[P.name].fuzes ? ', fuze ' + P.fuze : '') + (WEAPONS[P.name].code ? `, code ${bombCode(S)}` : '');
  if (INV.includes(at)) return { inv: 'INVENTORY', sel: `INVENTORY SELECT, station ${S.pro.inv.sta}`, gbu: `${S.pro.inv.what} INVENTORY, laser code ${S.pro.inv.code}`, rkt: `ROCKET INVENTORY, laser code ${S.pro.inv.code}`, cbu: `CBU-105 INVENTORY, HOF ${S.pro.inv.hof}` }[at];
  return { stat: '', prof: 'PROFILE CONTROL, ', set: 'PROFILE SETTINGS, ', list: `PROFILES, arrow at ${names(S)[S.pro.at]}, active: ` }[at] + what + (P && at !== 'list' ? ', station ' + P.sta.join(' and ') : '');
}

/* ---------------- the way there ---------------- */
/* the steps in the order the guide has them */
const STEP = { page: 0, station: 1, prof: 2, mode: 3, rel: 4, fuze: 5, qtyPad: 6, qty: 7, ftPad: 8, ft: 9, set: 10, minPad: 11, min: 12, save: 13, arrow: 14, act: 15 };
/* what it has to have: `want`, or in a drill that only chooses it, what it had at the start. Somebody may have changed it on its pages, and even saved that */
const wanted = S => { const q = Q(S); return q.want || q.rel?.[mine(S)] || null; };
const fits = (S, P) => { const W = wanted(S) || {}; return !!P && Object.keys(W).every(k => P[k] === W[k]); };
/* the profile that belongs to this drill is the active one, with all that it has to have */
export const loaded = S => { const q = Q(S), P = S.pro && S.pro.cur; return !!P && (q.byHand || !P.manual) && WEAPONS[P.name].store === q.drop.store && fits(S, P); };
const mine = S => Object.keys(WEAPONS).find(n => WEAPONS[n].store === Q(S).drop.store);
/* the figures of `v`, one after the other, and then the button beside the value */
function types(S, v, id, n) {
  const w = String(v); if (S.pad === w) return [id, '', n + 1]; if (!hudOn(S) || S.sw.iffcc !== 'on') return ['', '', n, 1];
  return [w.startsWith(S.pad) ? 'ufc' + w[S.pad.length] : 'ufcClr', '', n];
}
/* [control, which way, how far, 1 if it wants the HUD first]: the next press. null: nothing more */
function path(S) {
  const q = Q(S), T = S.pro, name = mine(S), W = !T || q.want || fits(S, T.list[name]) ? q.want : wanted(S); if (!T || loaded(S)) return null;
  /* with the DMS, away from it and back again if it has been changed and not saved. In GUNS that steps through the gunsights, and in AIR TO AIR through the wingspans */
  if (!W) return S.soi !== 'hud' ? ['coolieHat', 'UP', 0, hudOn(S) && S.sw.iffcc === 'on' ? 0 : 1] : !hudOn(S) || S.sw.iffcc !== 'on' ? ['', '', 0, 1] : S.mode === 'guns' || S.mode === 'aa' ? ['masterMode', 'SHORT PRESS', 0] : ['dms', S.pro.cur && names(S).indexOf(T.cur.name) > names(S).indexOf(name) ? 'LEFT' : 'RIGHT', 0];
  const dark = screen(S, 'L'); if (dark) return [dark, '', 0]; if (S.lPage !== 'dsms') return ['lOsb14', '', 0];
  const at = sub(S), P = T.cur;
  if (INV.includes(at)) return ['lOsb14', '', STEP.page];
  if (fits(S, T.list[name])) {                                                 // it is saved: into the list, the arrow to its line, and take it
    if (at !== 'list') return [at === 'stat' ? 'lOsb1' : 'lOsb2', '', STEP.save]; const line = names(S).indexOf(name);
    return T.at !== line ? [T.at < line ? 'lOsb19' : 'lOsb20', '', STEP.arrow] : ['lOsb17', '', STEP.act];
  }
  if (at === 'list') return ['lOsb1', '', STEP.station];
  if (!P || P.name !== name) return at === 'stat' ? ['lOsb' + Object.keys(STATION).find(k => STATION[k] === has(S, name)[0][0]), '', STEP.station] : ['lOsb1', '', STEP.station];
  if (at === 'stat') return ['lOsb1', '', STEP.prof];
  const bare = W.mode && P.mode !== W.mode ? 'mode' : W.rel && P.rel !== W.rel ? 'rel' : W.fuze && P.fuze !== W.fuze ? 'fuze' : !W.rel ? '' : P.qty !== W.qty ? 'qty' : W.ft && P.ft !== W.ft ? 'ft' : '';
  const low = W.min !== undefined && P.min !== W.min; if (at === 'set') return low && !bare ? types(S, W.min, 'lOsb18', STEP.minPad) : bare ? ['lOsb2', '', STEP[bare]] : ['lOsb3', '', STEP.save];
  if (bare === 'mode') return ['lOsb10', '', STEP.mode]; if (bare === 'fuze') return ['lOsb7', '', STEP.fuze]; if (bare === 'rel') return ['lOsb6', '', STEP.rel]; if (bare === 'qty') return types(S, W.qty, 'lOsb8', STEP.qtyPad); if (bare === 'ft') return types(S, W.ft, 'lOsb9', STEP.ftPad);
  return low ? ['lOsb16', '', STEP.set] : ['lOsb3', '', STEP.save];
}
/* For the steps, by name: is it that far, or further? What has to be pressed for it, and the word on a switch that goes more than one way */
export const storesAt = (S, k) => { const p = path(S); return !p || p[2] > STEP[k]; };
export const storesFirst = (S, k) => { const p = path(S); return !p || k && p[2] > STEP[k] ? '' : p[3] ? 'hud' : p[0]; };
export const storesTurn = (S, k) => { const p = path(S); return !p || k && p[2] > STEP[k] || p[3] ? '' : p[1]; };

/* ---------------- the laser code of the bomb ---------------- INV, the station, INV STAT, the figure, LSR CODE, LOAD: page 321. The same three functions for its steps. With `codes` in RUNS both wings have to get it: LOAD SYM, page 360 */
const CODE = { page: 0, inv: 1, station: 2, stat: 3, pad: 4, code: 5, load: 6 };
function codePath(S) {
  const q = Q(S), goal = String(q.code), T = S.pro, him = hungUp(S).filter(h => coded(h) && h[1] === (q.codes || q.drop.store)); if (!him.some(h => h[3])) return null;
  const P = T.cur, mine = q.codes ? him.find(h => h[2] !== goal) || him[0] : P && WEAPONS[P.name].code ? nextFrom(S) : him[0]; if (mine[2] === goal || !mine[3] || burnt(S)) return null;      // on its way, or there already
  const dark = screen(S, 'L'); if (dark) return [dark, '', 0]; if (S.lPage !== 'dsms') return ['lOsb14', '', 0]; const at = sub(S);
  if (!INV.includes(at)) return at === 'stat' ? ['lOsb5', '', CODE.inv] : ['lOsb1', '', CODE.page]; if (at === 'inv') return ['lOsb' + Object.keys(STATION).find(k => STATION[k] === mine[0]), '', CODE.station];
  if (q.codes ? T.inv.what !== q.codes : T.inv.sta !== mine[0]) return ['lOsb2', '', CODE.inv]; if (at === 'sel') return ['lOsb3', '', CODE.stat]; if (T.inv.code === goal) return [q.codes ? 'lOsb10' : 'lOsb9', '', CODE.load];
  return types(S, goal, at === 'rkt' ? 'lOsb18' : 'lOsb7', CODE.pad);
}
export const codeAt = (S, k) => { const p = codePath(S); return !p || p[2] > CODE[k]; };
/* typing wants the HUD, or nobody sees what is typed */
export const codeFirst = (S, k) => { const p = codePath(S); return !p || k && p[2] > CODE[k] ? '' : p[3] ? need(S, 'hud') : p[0]; };
/* and to read it there: the page with the stations, with the new code on them */
export const codesUp = S => !codePath(S) && !codesFirst(S);
export const codesFirst = S => codeFirst(S) || screen(S, 'L') || (S.lPage !== 'dsms' ? 'lOsb14' : sub(S) === 'stat' ? '' : 'lOsb1');
/* ---------------- the height of function ---------------- the same way with a CBU-105: page 312. `hof` in RUNS is what the bombs have at the start, `high` what they are to have; done when both have it: LOAD SYM */
const HIGH = { page: 0, inv: 1, station: 2, stat: 3, hof: 4, load: 5 };
function hofPath(S) {
  const q = Q(S), T = S.pro; if (!T || !q.high || Object.values(T.hof).every(v => v === q.high)) return null;
  const dark = screen(S, 'L'); if (dark) return [dark, 0]; if (S.lPage !== 'dsms') return ['lOsb14', 0]; const at = sub(S), sta = +Object.keys(T.hof).find(k => T.hof[k] !== q.high), first = +Object.keys(T.hof)[0];
  if (!INV.includes(at)) return at === 'stat' ? ['lOsb5', HIGH.inv] : ['lOsb1', HIGH.page]; if (at === 'inv') return ['lOsb' + Object.keys(STATION).find(k => STATION[k] === (hungUp(S).find(h => h[0] === first)[3] ? first : sta)), HIGH.station];
  if (!T.inv.hof) return ['lOsb2', HIGH.inv]; if (at === 'sel') return ['lOsb3', HIGH.stat]; return T.inv.hof === q.high ? ['lOsb10', HIGH.load] : ['lOsb18', HIGH.hof];
}
export const hofAt = (S, k) => { const p = hofPath(S); return !p || p[1] > HIGH[k]; };
export const hofFirst = (S, k) => { const p = hofPath(S); return !p || k && p[1] > HIGH[k] ? '' : p[0]; };
/* PROFILE CONTROL of the one that is chosen, only to be read */
export const profileUp = S => !!S.pro && !!S.pro.cur && loaded(S) && !screen(S, 'L') && S.lPage === 'dsms' && sub(S) === 'prof';
export const profileFirst = S => { if (profileUp(S)) return ''; const id = storesFirst(S); if (id || !S.pro) return id; return screen(S, 'L') || (S.lPage !== 'dsms' ? 'lOsb14' : sub(S) === 'set' ? 'lOsb2' : sub(S) === 'stat' ? 'lOsb1' : INV.includes(sub(S)) ? 'lOsb14' : 'lOsb1'); };
export { types };
