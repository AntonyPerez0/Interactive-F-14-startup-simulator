/* ============================================================
   AV-8B N/A HARRIER II · SYSTEMS
   What each switch does. One small turbine, the GTS, either drives the APU generator or
   turns the engine, never both. The engine swings its own four nozzles: from 0 degrees, aft,
   to 82, the hover stop, and past that to the braking stop. What you type on the up-front
   control (UFC) goes to the window you picked on the option display (ODU). Figures, and which
   light is on when, are from Chuck's AV-8B guide, parts 3 to 7 and 10: its pictures on pages 75
   to 92, 95, 105 to 114, 138 to 144, 148, 149 and 390 show the cockpit at every stage.

   The kit's engine per cent is the compressor (50 at idle). The cockpit shows the fan, 28.5 at
   idle, as long as ENG RPM SEL is at LOW: fan(S).

   The core's flying knows no jet without flying speed: under 120 kt nothing climbs, and under
   60 the nose is level. A Harrier on its nozzles does both, so that is done here, in tick.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { bullet, closes, dodge, fightState, fightTick, glass, gunTick, launch, launchAt, timeTo, turnsWith } from '../kit/fight.js';
import { heightOver, pathOf } from '../kit/ground.js';
import { clamp } from '../../core/sim.js';
import * as strike from './strike.js';
import * as runs from './runs.js';
import * as auto from './auto.js';
import * as sidearm from './sidearm.js';
import * as radio from './radio.js';
import * as cas from './cas.js';
import { jdamOption, jdamWords } from './jdam.js';
import { told } from './lmav.js';
export { ground, groundMode, keyLive, keySays, flickTo, now } from './strike.js';
export { away, cueFalls, held, holds, level, marked, near, onLine, onLineNow, untilCue, waitsAuto, wrongPlace } from './auto.js';
export { onTarget, guides, offKey, slewing, widens } from './pod.js';
export { mapRight, nearHim, placed, pulling, seized, targeted } from './dmt.js';
export { broke, listens, loose, nearNow } from './sidearm.js';
export { chill, cooled, eyeMoves, handRead, inRng, locked, lockRead, looks, ready as rdyRead, rngRead, waitsMav } from './mav.js';
export { found, peekRead, peeks, podSeen, rngSeen, squareRead, talks, xRead } from './lmav.js';
export { handed } from './pod.js';
export { askFor, heard, jtacThere, jtacWants, menuPage, radioNeeds } from './radio.js';
export { casAt, casNext, casRead, casSet, casTyped, casUsed, casWay, PER } from './cas.js';
export { allChosen, barsRead, bothIn, chose, desgKey, dotIn, drove, fuzeSet, holding, listAt, listLeft, oduKey, podLoose, rngIn, sentAll, t0Read, waitsJdam } from './jdam.js';
export { after, burns, climbs, coming, crossWhole, diving, dotOn, good, has, inRange, keyed, keyFor, lined, offCross, opens, owes, picked, ring, settled, settledDown, shoot, sight, slant, seenFrom, stores, struck, taken, waits, wayOf } from './runs.js';

const E = S => S.eng.E, on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const pressed = f => (sim, to) => { if (to === 'in') f(sim, sim.S); };
const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
const r1 = v => Math.round(v * 10) / 10, two = n => String(Math.floor(n)).padStart(2, '0'), three = n => String(Math.round(n)).padStart(3, '0');
const on360 = v => ((v % 360) + 360) % 360;

/* ---------------- numbers that several pictures share ---------------- one place for each */
export const RUNWAY = 244, STAND = 154, BRC = 2;                             // Kobuleti 25, the taxiway to it, and the ship's course
export const QNH = '29.67', HOVER = 82, BRAKING = 98;                        // the guide never gives the angle of the braking stop: 98 is the real jet's
export const LIMIT = 20500;                                                  // lb: the most for going straight up or down
const FULL = 7760, TANK = 500, LAST = 90;                                    // lb of fuel, lb of water, and the seconds the water lasts: usual for this engine, not in the guide

/* what hangs under it, and what it weighs without fuel and water: the guide's own examples, pages 106 and 111, and lighter ones to land. `kb` is the page of the kneeboard that belongs to it */
const SCENE = {
  sto: { kb: 1, zfw: 20543, fuel: 7700, rpg: 'eng' }, vto: { kb: 3, zfw: 14503, fuel: 4100, rpg: 'eng' }, vl: { kb: 4, zfw: 15300, fuel: 2700, rpg: 'ew' },
  ship: { kb: 5, zfw: 15300, fuel: 2900, rpg: 'ew' }, aim9: { kb: 7, zfw: 15100, fuel: 5200, rpg: 'eng', lpg: 'strs' },
  gun: { kb: 6, zfw: 15100, fuel: 4600, rpg: 'eng', lpg: 'strs' }, defend: { kb: 8, zfw: 15100, fuel: 5600, rpg: 'eng' }, shut: { zfw: 15300, fuel: 2100, water: 260, rpg: 'eng' },
  mk82: { zfw: 18300, fuel: 5200, rpg: 'ew' }, mk20: { zfw: 18600, fuel: 5200, rpg: 'ew' }, rockets: { zfw: 16100, fuel: 4600, rpg: 'ew' }, agun: { zfw: 15100, fuel: 4600, rpg: 'ew' },
  pbd: { kb: 9, zfw: 18300, fuel: 5200, rpg: 'ew', lpg: 'strs' }, tpod: { kb: 10, zfw: 18300, fuel: 5200, rpg: 'ew', lpg: 'strs' }, gbu12: { kb: 11, zfw: 18300, fuel: 5200, rpg: 'tpod', lpg: 'strs' }, apkws: { kb: 12, zfw: 16600, fuel: 4600, rpg: 'tpod', lpg: 'strs' },
  dmt: { kb: 13, zfw: 18300, fuel: 5200, rpg: 'ehsd', lpg: 'strs' }, sidearm: { kb: 14, zfw: 17400, fuel: 4600, rpg: 'tpod', lpg: 'menu' },
  irmv: { kb: 15, zfw: 18300, fuel: 5200, rpg: 'ehsd', lpg: 'menu' }, irmvPod: { kb: 15, zfw: 18300, fuel: 5200, rpg: 'tpod', lpg: 'strs' },
  casF10: { kb: 17, zfw: 15300, fuel: 5200, rpg: 'ew', lpg: 'menu' }, casJtac: { kb: 17, zfw: 17500, fuel: 5200, rpg: 'ew', lpg: 'menu' }, gbu38pp: { kb: 18, zfw: 17500, fuel: 5200, rpg: 'ew', lpg: 'strs' }, gbu38term: { kb: 18, zfw: 17500, fuel: 5200, rpg: 'ew', lpg: 'strs' }, gbu38too: { kb: 19, zfw: 17500, fuel: 5200, rpg: 'menu', lpg: 'strs' }, gbu54: { kb: 19, zfw: 17500, fuel: 5200, rpg: 'tpod', lpg: 'strs' },
  lmav: { kb: 16, zfw: 18300, fuel: 5200, rpg: 'ehsd', lpg: 'menu' }, lmv2: { kb: 16, zfw: 18300, fuel: 5200, rpg: 'tpod', lpg: 'strs' },
};

/* ---------------- height, speed, attitude ---------------- */
export const height = S => Math.max(0, S.strike ? heightOver(S) : S.air.alt - S.air.ground);
const airborne = S => height(S) > 1, onWheels = S => !airborne(S);
const own0 = S => S.air.scene === 'ship' && S.air.ground > 0 ? WIND : 0;      // on the deck the wind she makes is still on the dial
const WIND = 20;                                                             // kt over her deck: she makes 15 of them
const standing = S => onWheels(S) && S.air.ias - own0(S) < 3;
/* On its wheels it sits 4.5 degrees nose up (page 62: the hat 3.5 below the horizon, and it hangs 8 under the nose) */
export const pitch = S => S.air.pitch + 4.5 * S.sit;
export const groundSpeed = S => S.air.scene === 'ship' ? Math.max(0, S.air.tas - 5) : S.air.tas;
export const adiSays = S => `${Math.abs(pitch(S)).toFixed(0)}\u00b0 nose ${pitch(S) < 0 ? 'down' : 'up'}, ` + (Math.abs(S.air.bank) < 1 ? 'wings level' : `${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank`);

/* ---------------- the engine, as its panel shows it ---------------- */
const IDLE = 50.2, K = 1.589;
export const fan = S => { const n = E(S).n2; return n <= IDLE ? n * 28.5 / IDLE : 28.5 + (n - IDLE) * K; };        // 8 for 14, 28.5 for 50: page 76
export const comp = S => E(S).n2;
const compFor = f => IDLE + (f - 28.5) / K, MIL = compFor(119);
/* What each place of the throttle asks of the fan. FULL is the lift rating: 111 dry, and water lets it turn 5.5 faster. Without its
   limiter it goes on until it is too hot. In the hover it works a little harder going up and a little less going down */
const FAN = { off: 0, idle: 28.5, taxi: 40.5, cruise: 89, hover: 101, full: 111 };
const unlimited = S => S.sw.jptl === 'off' || on(S, 'manFuel');
export const wet = S => S.sw.h2oSw !== 'off' && E(S).lit && fan(S) >= 104 && S.water > 0;
const fanWant = S => FAN[S.sw.throttle] + (S.sw.throttle === 'hover' && airborne(S) && S.noz > 40 ? clamp(S.air.vs / 150, -2, 1.5) : S.sw.throttle !== 'full' ? 0 : (wet(S) ? 5.5 : 0) + (unlimited(S) ? 4 : 0));
/* Celsius: 395 at idle, 418 at 40 % (page 108), 655 at 101 (139), 758 at 112 (149). In fast flight the air rams itself in and it runs cooler: 525 at 89 (44). Water takes off 20 */
const HEAT = [[28.5, 0], [45, 12], [60, 48], [80, 125], [90, 178], [101, 262], [109, 325], [112, 363], [115, 389], [120, 402]];
export const jpt = S => E(S).egt + (E(S).lit ? along(HEAT, fan(S)) - clamp((S.air.ias - 100) / 200, 0, 1) * clamp((fan(S) - 60) / 30, 0, 1.4) * 46 - 45 * S.spray : 0);
export const flow = S => E(S).ff / 60;                                       // lb a minute
/* pounds of air in the pipes that steer it in the hover: the valve opens as the nozzles go down */
export const duct = S => along([[0, 0], [28.5, 5], [45, 8], [101, 72], [112, 88], [120, 95]], fan(S)) * clamp((S.noz - 4) / 26, 0, 1);
export const rpmShown = S => S.sw.engRpm === 'hi' ? comp(S) : fan(S);

/* The hexagon round the R or the J: which of the two is nearer to its limit, and how many of its 8 stages are drawn (page 149).
   The wet limits hold until the last of the water is through, or it would close for a blink as the water stops */
export function margin(S) {
  const w = wet(S) || S.spray > .1, n = (v, first, by) => v < first ? 0 : Math.min(7, Math.floor((v - first) / by + 1e-6) + 1) + (v >= first + 6.5 * by ? 1 : 0);
  const r = n(fan(S), w ? 113.5 : 107, 1), j = n(jpt(S), w ? 735 : 715, 10);
  return { k: j > r ? 'J' : 'R', n: Math.max(r, j), w: wet(S) ? 1 : 0 };
}

/* ---------------- weight ---------------- */
export const gwt = S => Math.round(S.zfw + S.fuel + S.water);
export const fw = S => Math.round((S.fuel + S.water) / 5) * 5;
/* the most fuel and water it can lift straight up, with and without water in the engine: 5500 and 4315 for the jet of page 111 */
export const canCarry = S => ({ wet: Math.max(0, 20003 - S.zfw), dry: Math.max(0, 18818 - S.zfw) });
const lifts = S => S.sw.throttle === 'full' ? wet(S) ? gwt(S) <= 20003 : gwt(S) <= 18818 : S.sw.throttle === 'hover' && airborne(S);

/* ---------------- the nozzles ---------------- */
export const NOZ = { aft: 0, 10: 10, 25: 25, 45: 45, 60: 60, 82: HOVER, braking: BRAKING };
const LEVER = ['aft', '10', '25', '45', '60', '82', 'braking'];
const stopAt = S => S.sw.stoStop === 'clear' ? BRAKING : +S.sw.stoStop;
const motorAir = S => E(S).n2 > 40;                                           // engine air turns them
/* what holds it up: the jets that point down, and the wing once it moves. Under .85 it sinks */
const held = S => clamp(fan(S) / 98, 0, 1) ** 2 * 1.1 * Math.sin(Math.min(90, S.noz) * Math.PI / 180) + (S.air.ias / 115) ** 2;

/* ---------------- flaps ---------------- */
export const flapDeg = S => Math.round(S.flaps * 62);
/* CRUISE 5. AUTO 25, and less the faster you fly. STOL goes with the nozzles: 25 with them aft, 62 with them down */
const flapWant = S => S.sw.flapMode === 'cruise' ? 5 : S.sw.flapMode === 'auto' ? along([[200, 25], [350, 8], [450, 5]], S.air.ias) : along([[25, 25], [50, 62]], S.noz);
export const droop = S => on(S, 'flapPwr') && S.sw.flapMode === 'stol' && S.air.ias < 165 && S.hyd.a > 1400;

/* ---------------- steering ---------------- page 96 */
export const steer = S => S.sw.nws === 'held' ? S.sw.antiSkid === 'nws' ? 45 : 14 : S.sw.antiSkid === 'nws' ? 14 : 0;      // degrees each way; 0 and the wheel only follows

/* ---------------- what has power ---------------- */
export const lit = (S, id) => S.power && S.sw[id] !== 'off';                  // a knob that is the switch as well
export const crewOn = S => S.power && S.sw.ufcBrt === 'brt';                  // the up-front control and its option windows
export const mpcdOn = (S, side) => S.power && S.sw[side === 'l' ? 'mpcdLBrt' : 'mpcdRBrt'] === 'brt';
export const hudOn = S => lit(S, 'hudSym');
export const volts = S => S.volts;
export const apuUp = S => S.tm.apu.ok && S.sw.apuGen === 'on';
export const starting = S => S.sw.engStart === 'start';

/* ---------------- what a step still needs ---------------- the id of the switch to see to next, or nothing */
export function startNeeds(S) {
  if (E(S).lit) return '';
  if (!S.power) return 'battSw';
  if (!on(S, 'decs')) return 'decs';
  if (S.sw.fuelShut !== 'down') return 'fuelShut';
  if (!starting(S)) return S.sw.throttle === 'off' ? 'engStart' : S.cut || S.sw.throttle !== 'idle' ? 'throttle' : 'cutoff';
  return S.sw.throttle === 'off' && fan(S) >= 4 ? 'throttle' : '';
}
export const startWait = S => E(S).lit ? E(S).n2 < 49.6 ? `Running up: ${fan(S).toFixed(0)}\u00a0%.` : '' : !starting(S) ? '' : fan(S) >= 4 ? '' : S.slow ? 'The APU slows down first: about 10 seconds. Then the engine turns.' : 'The starter lights: about 5 seconds.';
export const canopyNeeds = S => S.canopy > 0 ? S.sw.canopyLock === 'fwd' ? 'canopyLock' : S.sw.canopy === 'open' ? 'canopy' : '' : S.sw.canopyLock === 'fwd' ? '' : 'canopyLock';
export const insNeeds = S => S.tm.align.ok ? '' : !S.power ? 'battSw' : S.sw.parkBrake !== 'aft' ? 'parkBrake' : S.sw.insKnob !== 'gnd' ? 'insKnob' : '';
/* back to OFF, past the stop at IDLE */
export const offNeeds = S => S.sw.throttle === 'off' ? '' : S.cut || S.sw.throttle !== 'idle' ? 'throttle' : 'cutoff';
export const stopNeeds = (S, deg) => stopAt(S) < deg ? 'stoStop' : '';
export const flapNeeds = S => !on(S, 'flapPwr') ? 'flapPwr' : '';

/* ---------------- the up-front control ----------------
   What the checklists type, as the window shows it: a side, and the figure at the right. One press of the keys types all of it. */
const TYPED = { lat: ['N', '42\u00b010\'58'], lon: ['E', '042\u00b028\'41'], mvar: ['E', '6.2'], law: ['', '4900'], felv: ['', '59'], rdis: ['', '7870'], rhdg: ['', '244'], gwnd: ['', '160/009'], nras: ['', '106'], pc: ['', '14'], bqty: ['', '3'], bint: ['', '0.5'], sqty: ['', '3'], sint: ['', '5'] };
const EMPTY = { lat: ['*', '00\u00b000\'00'], lon: ['*', '000\u00b000\'00'], mvar: ['E', '0.0'], felv: ['', '64'], rdis: ['', '7500'], rhdg: ['', '135'], gwnd: ['', '155/005'], nras: ['', ''], pc: ['', '14'], bqty: ['', '1'], bint: ['', '0.1'], sqty: ['', '1'], sint: ['', '1'] };      // the last four as DCS has them: page 401
const FIELD = { ins: { 1: 'pos', 2: 'mvar' }, sto: { 3: 'felv' }, fdat: { 1: 'rdis', 2: 'rhdg', 3: 'gwnd' }, vstol: { 1: 'nras', 2: 'pc' }, cmc: { 1: 'bint', 2: 'sint', 4: 'bqty', 5: 'sqty' } };     // on which page of the ODU, behind which button
const CMC = ['bqty', 'bint', 'sqty', 'sint'], cmc = (S, f) => (S.entry[f] ? TYPED : EMPTY)[f][1];
const pick = (S, page, field = '') => { S.ufc = { page, field, pad: false }; };
const fieldNow = S => S.ufc.page === 'alt' ? S.ufc.field || 'law' : S.ufc.field;
/* in a drill at the ground: a height or a range, that is kept in S.g */
const figure = S => strike.ground(S) && S.ufc.field in strike.FIGURES ? S.ufc.field : '';
/* the way to the right figure: the page, the option, the keys, and '' when only ENT is left */
export function typeNeeds(S, f) {
  if (S.entry[f]) return '';
  if (!S.power) return 'battSw';
  if (S.sw.ufcBrt !== 'brt') return 'ufcBrt';
  const u = S.ufc;
  if (['lat', 'lon', 'mvar'].includes(f)) {
    if (leftNeeds(S)) return leftNeeds(S);
    if (['ew', 'prog', 'strs'].includes(S.lpg)) return 'lB3';
    if (S.lpg !== 'data' && S.lpg !== 'ac') return 'lL4';
    if (S.lpg !== 'ac' || u.page !== 'ins') return 'lB5';
    if (u.field !== f) return f === 'mvar' ? 'odu2' : 'odu1';
  } else if (CMC.includes(f)) { if (progNeeds(S, 'chf') || u.field !== f) return progNeeds(S, 'chf') || { bint: 'odu1', sint: 'odu2', bqty: 'odu4', sqty: 'odu5' }[f]; }
  else if (f === 'law') { if (u.page !== 'alt') return 'ufcAlt'; }
  else if (f === 'nras' || f === 'pc') {
    if (u.page !== 'vstol') return 'vstolBtn';
    if (u.field !== f) return f === 'pc' ? 'odu2' : 'odu1';
  } else {
    if (u.page !== 'sto' && u.page !== 'fdat') return vrestNeeds(S, 'sto') || 'rT3';
    if (f === 'felv' ? u.page === 'fdat' : u.page === 'sto') return 'odu4';
    if (u.field !== f) return { rdis: 'odu1', rhdg: 'odu2' }[f] || 'odu3';
  }
  return u.pad || f === 'pc' ? '' : 'ufcPad';                               // 14 is what it proposes by itself
}
export function ufcPicture(S) {
  if (!crewOn(S)) return { l: '', r: '' };
  const own = cas.typing(S); if (own) return own; const { page, pad } = S.ufc, f = fieldNow(S), g = figure(S), typed = strike.ground(S) && runs.drill(S).type || {};
  if (g) return { l: page === 'alt' ? S.ra ? 'ON' : 'OFF' : '', r: String(pad ? typed[g] ?? 0 : S.g[g]) };
  if (page === 'alt' && pad && typed.puc) return { l: S.ra ? 'ON' : 'OFF', r: String(typed.puc) };
  if (page === 'alt') return { l: S.ra ? 'ON' : 'OFF', r: pad || S.entry.law ? TYPED.law[1] : '500' };
  if (f) { const [l, r] = pad || S.entry[f] ? TYPED[f] : EMPTY[f]; return { l, r }; }
  return { l: '', r: S.sw.comm1Vol === 'up' ? S.sw.comm1Ch === 'm' && S.jtac?.freq || FREQ[S.sw.comm1Ch] : '' };
}
const FREQ = { m: '127.500', 1: '257.800', 2: '264.000', 3: '265.000' };
export const ufcSays = S => { const { l, r } = ufcPicture(S); return !crewOn(S) ? 'dark' : (l + ' ' + r).trim() || 'blank'; };
export const channel = (S, n) => !lit(S, 'comm' + n + 'Vol') || !crewOn(S) ? '' : S.sw['comm' + n + 'Ch'].toUpperCase();
export const channelsSay = S => crewOn(S) && (channel(S, 1) || channel(S, 2)) ? [1, 2].map(n => `COMM ${n}: ${{ M: 'manual', '': 'off' }[channel(S, n)] ?? channel(S, n)}`).join(', ') : 'dark';
/* the five option windows, 1 to 3 down the right column, 4 and 5 down the left. A colon in front is "selected" */
export function oduPicture(S) {
  if (!crewOn(S)) return ['', '', '', '', ''];
  const f = S.ufc.field, c = (...k) => k.includes(f) ? ':' : '';
  switch (S.ufc.page) {
    case 'ins': return [c('lat', 'lon') + 'POS', c('mvar') + 'MVAR', 'WIND', 'SHIP', 'THDG'];
    case 'alt': return [':BOMB', c('puc') + 'PUC', ':GPS', S.gpws ? ':GPWS' : 'GPWS', ''];
    case 'sto': return ['GWT', 'OATC', c('felv') + 'FELV', 'FDAT', 'ENG'];
    case 'fdat': return [c('rdis') + 'RDIS', c('rhdg') + 'RHDG', c('gwnd') + 'GWND', ':FDAT', S.dry ? ':RDRY' : 'RDRY'];
    case 'cmc': return [c('bint') + 'BINT', c('sint') + 'SINT', '', c('bqty') + 'BQTY', c('sqty') + 'SQTY'];      // page 402
    case 'vstol': return [c('nras') + 'NRAS', c('pc') + 'PC', '', '', ''];
    case 'wpn': return S.jd && strike.kin(S) === 'jdam' ? jdamWords(S) : strike.weaponWords(S);
    case 'tgt': return ['', '', '', '', '']; case 'qa': return ['WYPT', 'MKPT', c('tgpt') + 'TGPT', 'NSEQ', 'TOT'];      // page 338
    case 'code': return [c('code') + 'C', '', '', '', ''];                     // page 265
    default: return S.sw.comm1Vol === 'up' ? S.sw.comm1Ch === 'm' ? ['T/R', '', ':SQL', 'PLN', ''] : ['T/R', 'AM', ':SQL', 'PLN', 'CD 0'] : ['', '', '', '', ''];
  }
}
export const oduSays = S => oduPicture(S).filter(Boolean).map(w => w[0] === ':' ? w.slice(1) + ' selected' : w).join(', ') || (crewOn(S) ? 'blank' : 'dark');

/* ---------------- the two big displays ---------------- */
const dark = (S, k) => !S.power ? 'battSw' : S.sw[k] === 'off' ? k : '';
export const vrestNeeds = (S, page) => dark(S, 'mpcdRBrt') || (S.rpg === page ? '' : ['vrest', 'sto', 'vl', 'vto'].includes(S.rpg) ? { sto: 'rT3', vto: 'rT2', vl: 'rT1' }[page] : S.rpg === 'menu' ? page === 'eng' ? 'rR1' : 'rT3' : 'rB3');
export const leftNeeds = S => dark(S, 'mpcdLBrt'), rightNeeds = S => dark(S, 'mpcdRBrt');
/* the way to the EW page on the left display, and on to the dispenser programmes and that of the chaff */
export const progNeeds = (S, to) => leftNeeds(S) || (to === 'ew' ? S.lpg === 'ew' ? '' : S.lpg === 'prog' ? 'lB3' : 'lR5' : S.lpg !== 'prog' ? progNeeds(S, 'ew') || 'lL4' : to === 'chf' && S.ufc.page !== 'cmc' ? 'lT2' : '');
export const menuNeeds = S => rightNeeds(S) || (S.rpg === 'eng' || S.rpg === 'ew' ? 'rB3' : '');
const ALIGN = 172, ATT = 70;                                                 // seconds: page 85 has QUAL 0.7 OK at 2 min 52
export const qual = S => { const m = S.tm.align; return m.ok ? '0.7   OK' : m.t < ATT ? 'ATT NOT OK' : (92.6 - 91.8 * clamp((m.t - ATT) / (m.need - ATT), 0, 1)).toFixed(1) + '  HDG'; };
export const insSays = S => S.tm.align.ok ? 'QUAL 0.7 OK' : !S.tm.align.t ? 'not aligning' : 'QUAL ' + qual(S).replace(/\s+/g, ' ');
const mmss = t => two(t / 60) + ':' + two(t % 60);
export const zulu = S => { const t = 6 * 3600 + 53 + S.t; return [t / 3600 % 24, t / 60 % 60, t % 60].map(two); };
export function mpcdPicture(S, side) {
  if (!mpcdOn(S, side)) return { p: '' };
  const p = side === 'l' ? S.lpg : S.rpg, d = { p }, g = strike.pageData(S, side);
  if (g) return { ...g, ...(p === 'ew' ? ewPicture(S) : {}), time: mmssz(S), gun: String(roundsLeft(S)) };
  if (p === 'eng') return Object.assign(d, { sortie: Math.round(S.sortie), stab: S.stab ? S.stab.toFixed(1) : '0.0', comp: Math.round(comp(S)), fan: Math.round(fan(S)), jpt: Math.max(20, Math.round(jpt(S))), fuel: Math.round(S.fuel), igv: Math.round(39 - clamp(fan(S) - 28, 0, 90) * .4) });
  if (p === 'ew') return Object.assign(d, ewPicture(S), { time: fights(S) ? mmssz(S) : '' });
  if (p === 'prog') { const u = 120 - S.cm.flr; return Object.assign(d, { chf: [Math.ceil(S.cm.chf / 2), Math.floor(S.cm.chf / 2)], flr: [30 - Math.floor(u / 4), 30 - Math.floor((u + 2) / 4), 60 - Math.ceil(u / 2)], pick: S.ufc.page === 'cmc' ? 'chf' : '', p4: CMC.map(k => cmc(S, k)) }); }
  if (p === 'strs') return Object.assign(d, { arm: on(S, 'masterArm') ? 'ARM' : 'SAFE', gun: String(roundsLeft(S)), on: '1267'.slice(S.shots), next: '1267'[S.shots] && S.mode === 'aa' && S.wpn !== 'gun' ? '1267'[S.shots] : '', sel: S.mode === 'aa' && S.wpn === 'gun' ? 'gun' : '', time: mmssz(S) });
  if (['vrest', 'vl', 'vto', 'sto'].includes(p)) {
    const e = S.entry, c = canCarry(S);
    return Object.assign(d, { altm: S.sw.baroKnob === 'set' ? QNH : '29.92', felv: e.felv ? '59' : '64', star: e.felv ? 1 : 0, gwt: gwt(S), wet: c.wet, dry: c.dry,
      runw: (e.rdis ? '07870' : '07500') + '/' + (e.rhdg ? '244' : '135') + (S.dry ? 'DRY' : 'WET'), wind: e.gwnd ? '160/009' : '155/005', grol: e.gwnd ? [1130, 1396] : [1040, 1286], dt50: e.gwnd ? [2020, 2311] : [1908, 2199], abort: S.abort ? 1 : 0 });
  }
  if (['ehsd', 'data', 'ac'].includes(p)) {
    const t = S.tm.align, e = S.entry, known = t.ok || t.t >= ATT;                                             // it knows where it is, so there is a map
    Object.assign(d, { map: known ? 1 : 0, nav: t.ok ? 1 : 0, hdg: known ? Math.round(on360(S.air.hdg)) : 0, gs: Math.round(groundSpeed(S)), gps: S.sw.insKnob === 'ifa' ? 1 : 0, time: known ? mmssz(S) : '' });
    if (p === 'ac') Object.assign(d, { lat: e.lat ? 'N  42\u00b010.966' : 'N  00\u00b000.000', lon: e.lon ? 'E 042\u00b028.683' : 'E 000\u00b000.000', mv: e.mvar ? 6 : 0 });
    if (p !== 'ehsd' && (S.sw.insKnob === 'gnd' || S.sw.insKnob === 'sea' || t.ok && S.air.ias < 1) && t.t > 0) Object.assign(d, { qual: qual(S), qt: mmss(t.t) });
  }
  return d;
}
const mmssz = S => zulu(S).join(':');
/* the middle of the EW page: who looks at you, and what is in the dispensers. One who flies blinks when he has locked you (396); the SA-8 of page 294 is steady */
const ewPicture = S => ({ rwr: S.sw.rwrKnob === 'off' ? 0 : 1, exp: { off: 'OFF', aut: 'AUTO', up: 'UP', dwn: 'DOWN', rwr: 'RWR' }[S.sw.expKnob], ecm: S.sw.ecmKnob === 'off' ? 0 : 1, chf: S.cm.chf, flr: S.cm.flr, how: S.cm.how, seen: radars(S).filter(t => !t.lock || beat(S)).map(({ a, code, r, air }) => ({ a, code, r, air })) });
const PAGE = { menu: 'main menu', eng: 'engine page', ew: 'EW page', prog: 'PROG page', strs: 'stores page', vrest: 'VREST page', vl: 'VREST page, VL', vto: 'VREST page, VTO', sto: 'VREST page, STO', ehsd: 'EHSD', tpod: 'TPOD page', dmt: 'DMT page', cas: 'CAS page', rcall: 'RCALL page', irmv: 'IRMV page', lmav: 'LMAV page', data: 'EHSD, DATA', ac: 'EHSD, DATA, A/C' };
export function mpcdSays(S, side) {
  const d = mpcdPicture(S, side);
  if (!d.p) return 'dark';
  if (d.w && d.p !== 'ew') return PAGE[d.p] + (strike.pageSays(S, side) && ': ' + strike.pageSays(S, side));
  return PAGE[d.p] + ({ eng: `: fan ${d.fan} %, JPT ${d.jpt} \u00b0C`, ew: (d.rwr ? ', ' + threatSays(S) : ', receiver off') + `, CHF ${d.chf} ${d.how}, FLR ${d.flr} S`, prog: d.p4 ? `, BQTY ${d.p4[0]}, BINT ${d.p4[1]}, SQTY ${d.p4[2]}, SINT ${d.p4[3]}` + (d.pick ? ', CHF chosen' : '') : '', strs: `: ${d.arm}, ${d.gun} GUN, ${(d.on || '').length} 9M`, vl: `: GWT ${d.gwt}, F+W ${d.wet} wet, ${d.dry} dry`, vto: `: GWT ${d.gwt}, F+W ${d.wet} wet, ${d.dry} dry`, sto: `: NRAS 106 wet, NOZ 60${d.abort ? ', ASPD 145' : ''}` }[d.p] || '')
    + (d.map === undefined ? '' : (d.qual ? `, QUAL ${d.qual.replace(/\s+/g, ' ')}` : '') + (d.map ? `, map, heading ${three(d.hdg)}` : ', no map yet'));
}

/* ---------------- somebody to shoot at ----------------
   He is S.fight.foes[0] (kit/fight.js), and so is what you see through the glass. Everything on the HUD is in degrees of the nose, as glass() counts them. The gun, and the
   seeker at rest, look 2 degrees under it: pages 387 to 390 have the cross and the circle there, whatever the angle of attack. */
export const BORE = -2.06, RING = 2.06, SEEKER = .9, SWING = 1.23;            // degrees: the cross, the big circle of SEAM, the small one, and how far round it goes
export const VM = 3400;                                                      // ft/s: the 25 mm round
const REF = [2400, 1200];                                                    // ft: what the long and the short range pipper are made for (page 387)
export const foe = S => S.fight.foes.find(f => f.gone === null) || null;
const within = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
const seeker = S => { const t = S.t * 2.2; return S.wpn === 'seam' ? { x: -Math.sin(t) * SWING, y: BORE + Math.cos(t) * SWING } : { x: 0, y: BORE }; };      // where it looks as long as it sees nobody: round to the left (page 389)
export const looksOut = S => S.power && S.mode === 'aa' && S.wpn !== 'gun' && S.tm.cool.ok && S.shots < 4;      // it cools and wakes as you select it
export const sees = S => { const f = looksOut(S) && foe(S); return !!f && !f.ground && f.rng <= 1.9 && within(glass(S, f), 0, BORE, S.wpn === 'seam' ? RING + .3 : 1.2); };
export const inCircle = S => { const f = foe(S); return !!f && within(glass(S, f), 0, BORE, RING * .7); };
export const roundsLeft = S => Math.max(0, ROUNDS - Math.round(S.fight.gun.fired));
/* Radars that look at you: a foe with `radar: { code:'29', air:1, lock, shot }`. They are on the EW page, where one that has locked you comes inside and blinks (396), and on the HUD as
   lollipops, that flash once he has fired (397). a: degrees right of the nose, r: of the 170 that the outer circle of the page has */
export const radars = S => S.power && S.sw.rwrKnob !== 'off' ? S.fight.foes.filter(f => f.radar && f.gone === null).map(f => { const { code, air, lock, shot } = f.radar; return { a: Math.round(((f.brg - S.air.hdg) % 360 + 540) % 360 - 180), code, air, lock: lock ? 1 : 0, shot: shot ? 1 : 0, stem: lock ? 'lock' : 'short', r: lock ? 88 : 150 }; }) : [];
const beat = S => Math.floor(S.fight.now * 5) % 2 ? 0 : 1;                   // on and off, two and a half times a second
const clock = a => `${((Math.round(a / 30) + 11) % 12 + 12) % 12 + 1} o'clock`;
export const threatSays = S => radars(S).map(t => `${t.code} at ${clock(t.a)}, ${t.shot ? 'missile launched' : t.lock ? 'has locked you' : 'searching'}`).join(', ') || 'nobody looks at you';
/* the four lights at the right end of the glareshield. AI: a fighter has you, and flashes when he fires. CW: a radar on the ground has. The other two are not worked here */
const onGround = S => radars(S).some(t => !t.air && t.lock);
export const threatPicture = S => { const t = radars(S).filter(t => t.air && t.lock); return { ai: t.length && (!t.some(o => o.shot) || beat(S)) ? 1 : 0, ...(onGround(S) ? { cw: 1 } : {}) }; };
export const threatLtSays = S => { const t = radars(S).filter(t => t.air && t.lock); return !t.length ? onGround(S) ? 'CW' : 'all four dark' : t.some(o => o.shot) ? 'AI flashes' : 'AI'; };
export const range = S => foe(S) ? foe(S).rng : 0;                           // nm
export const feet = S => Math.round(range(S) * 60.76) * 100;
export const killed = S => S.fight.foes.some(f => f.gone !== null);
export const downFor = S => Math.max(0, ...S.fight.foes.map(f => f.gone ?? 0));      // seconds since he was hit

/* ---------- what a step of the drills still needs ---------- the id of the switch to see to next, or nothing */
export const hudNeeds = S => hudOn(S) ? '' : 'hudSym';                       // what is read on the glass wants the glass lit
const gunSet = (S, all = true) => S.mode !== 'aa' || S.wpn !== 'gun' ? 'aaSel' : all && S.sw.masterArm !== 'on' ? 'masterArm' : all && !gunAir(S) ? 'throttle' : '';
export const gunNeeds = (S, all = true) => killed(S) ? '' : hudNeeds(S) || gunSet(S, all);
export const seamNeeds = (S, arm) => killed(S) ? '' : hudNeeds(S) || (S.mode !== 'aa' || S.wpn === 'gun' ? 'aaSel' : arm && S.sw.masterArm !== 'on' ? 'masterArm' : '');
/* He is down, or the missile is away, before the steps that lead up to it are done: then they are over, one after the other, and nobody reads about a wreck. It blinks, because
   a step that is found right when it comes up stays for six seconds (core/checklist.js), and one that turns right goes at once */
export const orDown = (S, now) => killed(S) ? !!beat(S) : !!now;
export const orAway = (S, now) => S.shots > 0 ? !!beat(S) : !!now;
/* bleed air turns the gun: over 70 % low down, over 90 high up (page 387) */
export const gunAir = S => fan(S) > (S.air.alt > 20000 ? 90 : 70);
export const inGlass = S => { const f = foe(S); if (!f) return false; const g = glass(S, f); return Math.abs(g.x) < 7 && g.y > -11 && g.y < 3; };
/* the pipper on him, near enough to shoot */
export const onHim = S => { const f = foe(S), p = marks(S).pipper; return !!f && !!p && within(glass(S, f), p.x, p.y, .8); };
/* the one that hunts you: 0 not yet, 1 he searches, 2 has locked you, 3 has fired, 4 it went for the chaff. After a hit he locks and fires again */
export const PHASE = { '': 0, search: 1, lock: 2, again: 2, shot: 3, free: 4 };
export const phase = S => S.def.fired && S.def.ph === 'again' ? 3 : PHASE[S.def.ph];
export const abeam = S => { const f = S.fight.foes[0]; return !!f && Math.abs(90 - Math.abs(((f.brg - S.air.hdg) % 360 + 540) % 360 - 180)) <= 14; };
/* he does not come before you are ready for him */
export const guardNeeds = S => S.sw.rwrKnob === 'off' ? 'rwrKnob' : ['off', 'rwr'].includes(S.sw.expKnob) ? 'expKnob' : S.cm.how !== 'P' ? progNeeds(S, 'ew') || 'lL1' : !S.entry.bqty ? typeNeeds(S, 'bqty') || 'ufcEnt' : '';
/* he has come this far, and has been there for so many seconds: long enough to read about it while it is to be seen */
export const been = (S, p, t) => phase(S) > p || phase(S) === p && S.def.t > t;
export const ewNeeds = S => guardNeeds(S) || progNeeds(S, 'ew');
/* what the HUD has its marks on, and tests/fight.mjs looks at. The pipper stands where the rounds are at 2400 or 1200 ft: it does not know how far away he is */
export function marks(S) {
  if (hudOn(S) && S.strike) return runs.dots(S);
  if (!hudOn(S) || S.mode !== 'aa') return {};
  if (S.wpn === 'gun') { const r = REF[S.pip === 'short' ? 1 : 0], f = foe(S); return { pipper: bullet(S, timeTo(r, VM), VM), tail: bullet(S, 2, VM), vm: VM, tracking: !!f && Math.abs(f.rng * 6076 - r) < 100 }; }
  if (!looksOut(S)) return {};
  return sees(S) ? { sees: glass(S, foe(S)), locked: true } : { sees: seeker(S), locked: false };
}

/* ---------------- the HUD ----------------
   Everything the glass needs, as plain values. `hat` is the depressed attitude symbol, 8 degrees under the nose. */
export const HAT = 8, CARETS = 14;
export const ROUNDS = 300;
const HILLS = 1390;                                                          // ft: the ground under the fight, page 390 has 5290 over the sea and 3900 over the ground
/* a scene in the air that the page paints with its own sky (kit/outside.js): anything but the ones that belong to a runway or the ship */
export const fights = S => !!S.air.scene && !['sto', 'vto', 'vl', 'ship', 'shut'].includes(S.air.scene);
export const skyIn = S => (SCENE[S.air.scene] || {}).sky || 'land';
/* where the waypoint and the bullseye are, by how far you have flown since. Both begin as in the guide: 25.7 to the waypoint (page 396), and 092/47.8 from the bullseye */
const spotAt = (brg, nm) => [Math.cos(brg / WAY) * nm, Math.sin(brg / WAY) * nm];
function far(S) {
  if (S.strike) { const W = runs.places(S); return { wpt: W.nm.toFixed(1), wno: W.no, bull: W.bull }; }
  const [n, e] = S.flown || [0, 0], to = spotAt(340, 25.7), me = spotAt(92, 47.8), b = [me[0] + n, me[1] + e];
  return { wpt: Math.hypot(to[0] - n, to[1] - e).toFixed(1), bull: three(on360(Math.atan2(b[1], b[0]) * WAY)) + '/' + Math.hypot(...b).toFixed(1) };
}
export function hudPicture(S) {
  if (!hudOn(S)) return { on: 0 };
  const a = S.air, m = margin(S), ra = S.ra && S.sw.altSel === 'rdr' && height(S) < 5000, p = r1(pitch(S)), path = S.strike ? pathOf(S) : a.ias < 30 ? 0 : Math.atan2(a.vs, a.ias * 101) * 180 / Math.PI;
  const d = { on: 1, up: airborne(S) ? 1 : 0, mode: S.mode, ias: Math.round(a.ias), hdg: r1(on360(a.hdg)), alt: Math.round((ra ? height(S) : Math.max(0, a.alt)) / 10) * 10, turn: Math.abs(a.bank) > 10 ? 1 : 0, ra: ra ? 1 : 0, fpm: Math.round(a.vs / 50) * 50 || 0, aoa: r1(airborne(S) || a.ias > 60 ? a.aoa : 0).toFixed(1), gs: Math.round(groundSpeed(S)),
    pitch: p, bank: r1(a.bank), vv: r1(airborne(S) ? a.ias < 30 ? clamp(a.vs / 60, -8, 6) : path : 0), clock: zulu(S).join('.'), ins: S.tm.align.ok ? 1 : 0, wp: S.tm.align.ok ? 1 : 0, dim: 0 };
  if (ra && height(S) < 100) d.alt = Math.round(height(S));
  if (S.mode === 'vstol') Object.assign(d, { box: S.entry.nras && a.ias >= 106 ? 1 : 0, r: Math.round(fan(S)), j: Math.round(jpt(S) / 10) * 10, n: Math.round(S.noz), f: flapDeg(S), lim: m.n ? m.k : '', legs: m.n, w: m.w, nws: onWheels(S) && steer(S) ? steer(S) > 14 ? 'NWS HI' : 'NWS' : 'CAST', th: Math.round(on360(a.hdg + 6)) });
  else Object.assign(d, { mach: a.mach.toFixed(2), g: a.g.toFixed(1), th: Math.round(on360(a.hdg + 6)) });
  const p1 = v => Math.round(v * 100) / 100, spot = p => p && { x: p1(p.x), y: p1(p.y) };
  /* for the picture as it is in flight: both heights, the g, and where the bullseye lies */
  Object.assign(d, { air: fights(S) ? 1 : 0, baro: Math.round(Math.max(0, a.alt) / 10) * 10, low: Math.round(Math.max(0, height(S) - (fights(S) && !S.strike ? HILLS : 0)) / 10) * 10, maxG: Math.max(S.maxG || 1, a.g).toFixed(1), ...far(S) });
  const R = radars(S).filter(t => !t.shot || beat(S)).map(({ a, code, stem }) => ({ a, code, stem })); if (R.length) d.radars = R;
  if (strike.groundMode(S)) d.ag = runs.hudMarks(S); if (S.cas?.msg || told(S)) d.msg = 1;
  if (S.mode === 'aa' && !S.strike) {
    const m = marks(S);
    Object.assign(d, { wpn: S.wpn, left: S.wpn === 'gun' ? roundsLeft(S) : 4 - S.shots, lock: m.locked ? 1 : 0, short: S.pip === 'short' ? 1 : 0, sees: spot(m.sees), pipper: spot(m.pipper), tail: spot(m.tail) });
    for (const k of ['sees', 'pipper', 'tail']) if (!d[k]) delete d[k];
  }
  return d;
}
export function hudSays(S) {
  const d = hudPicture(S);
  if (!d.on) return 'dark';
  const all = `${d.ias} kt${d.box ? ' in its box' : ''}, ${d.ra ? 'R ' : ''}${d.alt} ft, heading ${three(Math.round(d.hdg) % 360)}` + (d.mode === 'aa' ? '' : `, ${d.fpm} ft/min`);
  if (d.mode === 'vstol') return `VSTOL: ${all}, ` + (d.lim ? `${d.lim} hexagon ${Math.min(6, Math.max(0, d.legs - 1))} of 6${d.w ? ', W' : ''}` : `R ${d.r}, J ${d.j}`) + `, ${d.n} N, ${d.f} F, ${d.nws}`;
  if (d.ag) return `A/G: heading ${three(Math.round(d.hdg) % 360)}, ` + runs.hudReads(S, d.ag);
  if (d.mode === 'aa' && !d.wpn) return `A/A: ${all}`;
  if (d.mode === 'aa') return `A/A: ${all}, ` + (d.wpn === 'gun' ? `${d.left} GUN, ${d.short ? 'short' : 'long'} range pipper` : `${d.left} 9M, ` + (!d.sees ? 'the seeker wakes' : d.lock ? 'solid circle, it sees him' : 'broken circle, looking'));
  return `${d.mode === 'ag' ? 'A/G' : 'NAV'}: ${all}` + (d.msg ? ', MSG' : '') + (d.radars ? ', ' + threatSays(S) : '');
}

/* ---------------- the lights ---------------- words and order as they are in the cockpit */
export const WARN = [['fire', 'FIRE'], ['law', 'LAW'], ['flapsLt', 'FLAPS'], ['lTank', 'L TANK'], ['rTank', 'R TANK'], ['hydLt', 'HYD'], ['gearLt', 'GEAR'], ['ot', 'OT'], ['jptlLt', 'JPTL'], ['efcRed', 'EFC'], ['genLt', 'GEN']];
export const CAUT = [['lFuel', 'L FUEL'], ['rFuel', 'R FUEL'], ['sec15', '15 SEC'], ['mfs', 'MFS'], ['bingo', 'BINGO'], ['h2oLow', 'H2O'], ['', ''], ['', '']];
/* the caution and advisory panel, a column at a time from the left, `row` counted from the top; '' is a blank window */
export const PANEL = [
  [['oxyLt', 'OXY'], ['hyd1', 'HYD 1'], ['lPumpLt', 'L PUMP'], ['lTrans', 'L TRANS'], ['flaps1', 'FLAPS 1'], ['prop', 'PROP'], ['apuGenLt', 'APU GEN'], ['depRes', 'DEP RES'], ['csCool', 'CS COOL'], ['insLt', 'INS'], ['afc', 'AFC'], ['pitchLt', 'PITCH'], ['rollLt', 'ROLL'], ['yawLt', 'YAW'], ['engExc', 'ENG EXC']],
  [['wshld', 'WSHLD'], ['hyd2', 'HYD 2'], ['rPumpLt', 'R PUMP'], ['rTrans', 'R TRANS'], ['flaps2', 'FLAPS 2'], ['lidsLt', 'LIDS'], ['', ''], ['dc', 'DC'], ['load', 'LOAD'], ['skid', 'SKID'], ['cAut', 'C\u00b0AUT'], ['iff', 'IFF'], ['aftBay', 'AFT BAY'], ['cwNogo', 'CW NOGO'], ['pNogo', 'P NOGO']],
  [['autFlp', 'AUT FLP'], ['oil', 'OIL'], ['gps', 'GPS'], ['stbyTr', 'STBY TR'], ['canopyLt', 'CANOPY'], ['efcLt', 'EFC'], ['h2oSel', 'H2O SEL'], ['spdBrk', 'SPD BRK'], ['', ''], ['pJam', 'P JAM'], ['cwJam', 'CW JAM']],
  [['nwsLt', 'NWS'], ['apuLt', 'APU'], ['droopLt', 'DROOP'], ['', ''], ['jmrHot', 'JMR HOT'], ['reply', 'REPLY']],
];
const NEVER = ['fire', 'lTank', 'rTank', 'gearLt', 'lTrans', 'rTrans', 'flaps1', 'flaps2', 'depRes', 'csCool', 'afc', 'wshld', 'dc', 'load', 'cAut', 'iff', 'aftBay', 'cwNogo', 'pNogo', 'autFlp', 'gps', 'stbyTr', 'spdBrk', 'cwJam', 'nwsLt', 'jmrHot', 'reply', 'cmbt'];      // nothing breaks here
const ADVICE = ['apuLt', 'droopLt', 'pJam'];                                  // these only tell you: no MASTER CAUTION
export const says = (S, list, none = 'all dark') => list.flat().length && list.filter(([k]) => k && S.caution[k]).map(([, w]) => w).join(', ') || none;
export const warnSays = S => (S.caution.masterWarning ? 'MASTER WARNING, ' : '') + says(S, WARN);
export const cautSays = S => (S.caution.masterCaution ? 'MASTER CAUTION, ' : '') + says(S, CAUT);
export const panelSays = S => says(S, PANEL.flat());
export const modeSays = S => !S.power ? 'dark' : { nav: 'NAV', vstol: 'VSTOL', ag: 'A/G' }[S.mode] || 'all three out';
export const gearSays = S => !S.power ? 'dark' : S.gear === 1 ? 'four green' : S.gear === 0 ? 'all out, wheels up' : 'four amber, moving';

/* ---------------- the little windows ---------------- strings, '' in the dark. At FLOW there is a white W on a disc with the water switched on (pages 101 and 112), and a green one while it flows (149) */
export const engPicture = S => !S.power ? { on: 0, noz: Math.round(S.noz) } : { on: 1, duct: three(duct(S)), rpm: String(Math.round(rpmShown(S) * 10)).padStart(4, '0'), ff: three(flow(S)), jpt: three(Math.max(18, jpt(S))), stab: two(Math.abs(Math.round(S.stab))), dn: S.stab < 0 ? 1 : 0, h2o: three(Math.floor(S.water / 10) * 10), flow: wet(S) ? 2 : S.sw.h2oSw !== 'off' ? 1 : 0, noz: Math.round(S.noz) };
export const engSays = S => { const d = engPicture(S); return !d.on ? 'no power' : `RPM ${rpmShown(S).toFixed(1)} %, JPT ${+d.jpt} \u00b0C, FF ${+d.ff}, DUCT ${+d.duct}, STAB ${+d.stab}\u00b0${+d.stab ? d.dn ? ' down' : ' up' : ''}, H2O ${+d.h2o} lb${d.flow === 2 ? ', flowing' : d.flow ? ', ready' : ''}, NOZ ${d.noz}\u00b0`; };
export const flapPicture = S => S.power && on(S, 'flapPwr') ? two(flapDeg(S)) : '';
export const flapSays = S => flapPicture(S) ? flapPicture(S) + '\u00b0' : 'dark';
export const fuelShown = S => Math.floor(S.fuel / 100) * 100;                // 7759 lb are 07700, and 3850 each side (pages 70 and 75)
/* Little wheels, and they stay as they are without power: page 70 has 3850, BRAKE 286 and HYD 000 000 in a jet with not a light on */
export const fuelPicture = S => ({ tot: String(fuelShown(S)).padStart(5, '0'), l: String(fuelShown(S) / 2).padStart(4, '0'), r: String(fuelShown(S) / 2).padStart(4, '0'), bingo: '0000' });
export const fuelSaysAll = S => { const d = fuelPicture(S); return `${+d.tot} lb, ${+d.l} left, ${+d.r} right`; };
/* the armament panel: nothing is programmed but in the drills at the ground, and there only once a store is chosen (strike.js). In air-to-air it picks the Sidewinders itself: SEL over 1, 2, 6 and 7 (page 389) */
export const armPicture = S => S.power && S.mode !== 'aa' && strike.armSet(S) || (S.power ? { mode: '\u2013', fuz: S.mode === 'aa' ? '\u2013\u2013' : 'SAFE', qty: '00', mult: '0', intv: '000', sel: S.mode === 'aa' && S.wpn !== 'gun' ? '1267'.slice(S.shots) : '' } : { mode: '', fuz: '', qty: '', mult: '', intv: '', sel: '' });
export const armSays = S => { const d = armPicture(S); return !d.mode ? 'dark' : d.mode.length > 1 ? `MODE ${d.mode}, FUZ ${d.fuz}, QTY ${d.qty}, MULT ${d.mult}, INTV ${d.intv}, stations ${[...d.sel].join(', ') || 'none'}` : d.sel ? `stations ${[...d.sel].join(', ')} selected` : 'SAFE, nothing selected'; };
/* tens of psi: BRAKE, HYD 1, HYD 2 */
export const hydPicture = S => ({ brake: three(brakePsi(S) / 10), a: three(S.hyd.a / 10), b: three(S.hyd.b / 10) });
export const brakePsi = S => S.sw.toeBrakes === 'held' || S.sw.parkBrake === 'aft' ? Math.min(2950, S.acc) : 0;
export const hydSays = S => `BRAKE ${brakePsi(S).toFixed(0)}, HYD 1 ${S.hyd.a.toFixed(0)}, HYD 2 ${S.hyd.b.toFixed(0)} psi`;
export const radioPicture = S => S.power && S.sw.comm2Vol === 'up' ? { ch: '04', f: '256.000' } : { ch: '', f: '' };

const lawAt = S => S.entry.law ? 4900 : 500;                                 // it warns on the way down, with the wheels up
const lamp = f => S => S.power && !!f(S), never = () => false;

export const sys = makeSystems({
  power: S => S.sw.battSw === 'batt' || E(S).gen || S.gpu,
  fuel: FULL,
  air: { hdg: 353, taxi: true },
  engines: [{
    key: 'E',
    crank: S => S.on.gts,
    fuel: S => S.sw.throttle !== 'off' && S.sw.fuelShut === 'down' && on(S, 'decs') && (S.hot || S.on.gts),
    lever: S => (compFor(Math.max(28.5, fanWant(S))) - IDLE) / (MIL - IDLE),
    motor: 22, lightMin: 12, spool: 9, idle: IDLE, mil: MIL, toIdle: 26, genAt: 44,
    egt: [488, 395, 395], ff: [1260, 21000], oil: 40,
  }],
  genOn: S => S.sw.genSw === 'gen',
  latch: { gts: { on: S => S.power && starting(S) && S.tm.gts.ok, off: S => !S.power || !starting(S) } },      // the starter, clutched to the engine
  timers: {
    apu: { need: 8, run: S => S.power && S.sw.apuGen === 'on' && !starting(S), clear: S => S.sw.apuGen === 'off' || !S.power },
    gts: { need: S => S.slow ? 10 : 5, run: S => S.power && starting(S), clear: S => !starting(S) || !S.power },
    crank: { need: S => 40 * Math.max(1, S.rate || 1), run: starting, clear: S => !starting(S) },             // your 40 seconds, however fast the clock runs
    align: { need: ALIGN, run: S => S.power && S.sw.insKnob === 'gnd' && S.sw.parkBrake === 'aft' && S.entry.lat && S.entry.lon && S.entry.mvar && S.air.ias < 1, clear: S => !S.power || ['off', 'test', 'gb'].includes(S.sw.insKnob) || !S.tm.align.ok && S.sw.parkBrake !== 'aft' },
    cool: { need: 2, run: S => S.mode === 'aa' && S.wpn !== 'gun', clear: S => S.mode !== 'aa' || !S.power },
  },
  align: 'align',
  hyd: { a: ['E', 3000], b: ['E', 3000] },
  springs: { engStart: { to: 'off', after: .1, when: S => E(S).lit && fan(S) >= 13.5 }, aaSel: { to: 'rest', after: 1.2 }, ecmDisp: { to: 'rest', after: 1 }, commSw: { to: 'rest', after: 1 }, ...Object.fromEntries(strike.ACP.map(id => [id, { to: 'rest', after: .2 }])) },
  stays: { pickle: S => S.g.hold },                                           // the computer lets the bomb go, and until then the thumb stays on it
  quick: (S, id) => strike.ground(S) && (/^(g|f)[lr][TLRB]\d|^odu|^ufc/.test(id) || id === 'sssAft' && !!S.jd),      // the buttons round the displays and the keys: twice, quickly, is two
  gear: S => S.sw.gear === 'down', gearTime: 6,
  flaps: S => S.power && on(S, 'flapPwr') && S.hyd.a > 1400 ? flapWant(S) / 62 : S.flaps,
  lamps: {
    ...Object.fromEntries(NEVER.map(k => [k, never])),
    /* the red ones, right of the UFC */
    law: lamp(S => S.ra && S.high && S.gear < 1 && height(S) < lawAt(S)),
    flapsLt: lamp(S => !on(S, 'flapPwr') || S.hyd.a < 1400), hydLt: lamp(S => S.gen && S.hyd.a < 1400 && S.hyd.b < 1400),
    ot: lamp(S => jpt(S) > (wet(S) ? 800 : 780)), jptlLt: lamp(S => S.sw.jptl === 'off'), efcRed: lamp(S => !on(S, 'decs')), genLt: lamp(S => !E(S).gen),
    /* and the others, left of it */
    lFuel: lamp(S => S.fuel < 1500), rFuel: lamp(S => S.fuel < 1500), sec15: lamp(S => jpt(S) > (wet(S) ? 780 : 765)), mfs: lamp(S => on(S, 'manFuel')), bingo: never, h2oLow: lamp(S => S.sw.h2oSw !== 'off' && S.water < TANK * 15 / LAST),
    /* the panel at the right knee */
    oxyLt: lamp(S => !on(S, 'oxySw')), hyd1: lamp(S => S.hyd.a < 1400), hyd2: lamp(S => S.hyd.b < 1400), lPumpLt: lamp(S => S.sw.lPump === 'off'), rPumpLt: lamp(S => S.sw.rPump === 'off'),
    prop: lamp(S => !on(S, 'fuelProp') || E(S).n2 < 45), lidsLt: lamp(S => S.sw.lids !== 'norm' && S.gear > 0), oil: lamp(S => E(S).oil < 15), efcLt: lamp(S => !on(S, 'decs')),
    apuGenLt: lamp(S => S.sw.apuGen !== 'off' && !apuUp(S)), apuLt: lamp(apuUp), canopyLt: lamp(S => S.canopy > 0 || S.sw.canopyLock !== 'fwd'),
    insLt: lamp(S => !['off', 'test'].includes(S.sw.insKnob) && !S.tm.align.ok), skid: lamp(S => S.sw.antiSkid === 'test'), h2oSel: lamp(S => S.air.ias > 250 && S.sw.h2oSw !== 'off'),
    pitchLt: lamp(S => !on(S, 'sasPitch')), rollLt: lamp(S => !on(S, 'sasRoll')), yawLt: lamp(S => !on(S, 'sasYaw')), engExc: lamp(S => S.exceeded), droopLt: lamp(droop),
    pJam: lamp(S => S.sw.ecmKnob === 'rpt'),
    navLt: lamp(S => S.mode === 'nav'), agLt: lamp(S => S.mode === 'ag'), vstolLt: lamp(S => S.mode === 'vstol'), flowLt: lamp(wet), stoLt: lamp(S => S.sw.flapMode === 'stol' && on(S, 'flapPwr')),      // lit with STOL flaps and the stop at CLEAR (pages 112, 138, 142), dark with AUTO and the stop at 60 (108)
    gearDn: lamp(S => S.gear === 1), gearMv: lamp(S => S.gear > 0 && S.gear < 1),
  },
  warn: ['genLt', 'flapsLt', 'hyd1', 'hyd2', 'oil', 'prop', 'canopyLt', 'insLt', 'apuLt', 'efcRed', 'law', 'ot', 'h2oLow'],
  master: { on: [...PANEL.flat(), ...CAUT].map(([k]) => k).filter(k => k && !ADVICE.includes(k)), reset: 'masterCau' },
  state: () => ({
    noz: 0, water: TANK, acc: 2860, stab: 0, volts: 0, gts: 0, slow: false, hot: false, cut: false, gpu: false, canopy: 1, zfw: 20543, exceeded: false, sortie: 20,
    ra: false, gpws: true, dry: false, abort: false, mode: 'nav', wpn: 'seam', lpg: 'menu', rpg: 'menu', ufc: { page: 'comm', field: '', pad: false }, entry: {}, seen: {}, spray: 0, knob: 0,
    flaps: 5 / 62, thr: 'off', high: false, nose: 0, sit: 1, lift: 0, sag: null, heavy: false, shots: 0, pip: 'long', maxG: 1, burst: 0, roll: 0, cm: { chf: 60, flr: 120, how: 'S', run: [] }, def: { ph: '', t: 0, ch: 0, fired: 0 }, from: null, fight: { ...fightState(), bore: BORE }, ...strike.groundState(), tac: runs.tactics(), comm: 0, menuUp: 0,      // comm: the radio whose menu is up, see radio.js
  }),

  on: {
    /* ---------- throttle, nozzles and the stops ---------- */
    throttle(sim, to) {
      const S = sim.S, was = S.thr, back = (v, why) => { S.sw.throttle = v; sim.emit(why, 'warn'); };
      if (to === 'off' && was !== 'off') {
        if (airborne(S)) return back(was, 'Not in the air: that would shut the engine off.');
        if (!S.cut && S.touched.throttle) { S.thr = 'idle'; return back('idle', 'A stop holds the throttle at IDLE. The cutoff lever beside it lets it go to OFF.'); }
        S.cut = false;                                                          // the stop is there for a hand
      }
      if (['taxi', 'cruise', 'hover', 'full'].includes(to)) {
        if (S.sw.parkBrake === 'aft') { S.thr = 'idle'; return back('idle', 'The parking brake lever stops the throttle at idle. Move that forward first.'); }
        if (S.chocks) { S.thr = 'idle'; return back('idle', 'The chocks hold the wheels. Have them taken away first.'); }
        S.cut = false;
      }
      if (to === 'idle' && was === 'off' && !S.hot && fan(S) < 3) sim.emit('Too early: the engine does not turn yet, and it will not start with the throttle here.', 'warn');
      S.thr = to;
      if (to === 'idle' && height(S) > 4 && (S.air.ias < 130 || S.noz > 40)) sim.emit('That takes the lift away, and you are flying. Bring it back up.', 'warn');
    },
    cutoff: pressed((sim, S) => { if (S.sw.throttle === 'idle') S.cut = true; else if (S.sw.throttle !== 'off') sim.emit('The cutoff lever only moves with the throttle at IDLE.', 'warn'); }),
    parkBrake(sim, to) {
      const S = sim.S;
      if (to === 'aft' && !['off', 'idle'].includes(S.sw.throttle)) { S.sw.parkBrake = 'fwd'; return sim.emit('It does not go past the throttle: that belongs at IDLE first.', 'warn'); }
      if (to === 'aft' && airborne(S)) sim.emit('Not in the air: you would land on locked wheels.', 'warn');
      if (to === 'fwd' && S.tm.align.t > 0 && !S.tm.align.ok) sim.emit('The jet may move now, so the alignment begins again.', 'warn');
    },
    nozzle(sim, to) {
      const S = sim.S, deg = NOZ[to], stop = stopAt(S);
      if (deg > stop) { S.sw.nozzle = LEVER.filter(k => NOZ[k] <= stop).pop(); return sim.emit(`The STO stop at ${stop}\u00b0 holds the lever there.`, 'warn'); }
      if (!motorAir(S)) { if (deg === 25) sim.emit('Read the plate beside the lever: no engine air, so nothing turns the nozzles.', 'warn'); }
      else if (airborne(S) && S.air.ias > 250 && deg >= 45) sim.emit('That brakes hard: nozzles down at this speed are for making him overshoot.', 'warn');
    },
    stoStop(sim, to) {
      const S = sim.S;
      if (to !== 'clear' && NOZ[S.sw.nozzle] > +to) { S.sw.stoStop = [75, 70, 65, 60, 55, 50, 45, 40, 35].map(String).filter(k => +k >= NOZ[S.sw.nozzle]).pop() || 'clear'; sim.emit('It does not go past the nozzle lever: that has to come forward first.', 'warn'); }
    },
    flapMode(sim, to) { if (to === 'stol' && sim.S.air.ias > 300) sim.emit('Too fast for STOL flaps: 300 kt at most.', 'warn'); else if (!on(sim.S, 'flapPwr') && sim.S.power) sim.emit('The flaps have no power: their other switch belongs at ON.', 'warn'); },
    gear(sim, to) {
      const S = sim.S;
      if (to === 'up' && !airborne(S)) { S.sw.gear = 'down'; return sim.emit('The lever is locked down while you stand on the wheels.', 'warn'); }
      if (to === 'down' && S.air.ias > 255) sim.emit('Too fast for the wheels: 250 kt at most.', 'warn');
    },
    toeBrakes(sim, to) { if (to === 'held' && onWheels(sim.S) && sim.S.air.ias > 120) sim.emit('These brakes are small: they are made for landing slowly.', 'warn'); },

    /* ---------- starting ---------- */
    engStart(sim, to) {
      const S = sim.S;
      if (to === 'off') {
        /* once the engine is lit it goes back by itself, and a hand that hurries it would leave the engine without its starter */
        if (E(S).lit && S.on.gts && fan(S) < 13.4 && !S.tm.crank.ok) { S.sw.engStart = 'start'; return sim.emit('Leave it for now: it goes back by itself before 15\u00a0% RPM.', 'warn'); }
        S.slow = false; return;
      }
      const no = E(S).lit ? 'The engine is running already.' : S.sw.battSw !== 'batt' ? 'Nothing happens: BATT is not on.' : S.sw.throttle !== 'off' ? 'The engine computer refuses: the throttle is not at OFF.' : !on(S, 'decs') ? 'Nothing happens: DECS is off, so the engine computer is asleep.' : '';
      if (no) { S.sw.engStart = 'off'; return sim.emit(no, 'warn'); }
      S.slow = S.gts > .5;                                                    // it drops the generator and slows down before it takes the engine
      if (S.sw.apuGen !== 'off') sim.set('apuGen', 'off');
    },
    apuGen(sim, to) { if (to === 'on' && (starting(sim.S) || sim.S.sw.battSw !== 'batt')) sim.emit(starting(sim.S) ? 'The small turbine is turning the engine now: it cannot do both.' : 'Nothing happens: BATT is not on.', 'warn'); },
    genSw(sim, to) { if (to === 'off' && E(sim.S).gen) sim.emit('That was your only generator. The battery is not made for flying home.', 'warn'); },
    fuelShut(sim, to) { if (to === 'up' && E(sim.S).lit) sim.emit('That shuts the engine off. Down again, and it lights by itself.', 'warn'); },
    decs(sim, to) { if (to === 'off' && E(sim.S).lit) sim.emit('Without its computer the engine goes out. ON again, and it lights by itself.', 'warn'); },
    jptl(sim, to) { if (to === 'off' && E(sim.S).lit) sim.emit('Now nothing keeps the engine from getting too hot.', 'warn'); },

    /* ---------- canopy ---------- */
    canopy(sim, to) {
      const S = sim.S;
      if (to === 'open' && !standing(S)) { S.sw.canopy = 'closed'; return sim.emit('Not while the jet moves: the canopy stays shut.', 'warn'); }
      if (S.sw.canopyLock === 'fwd') sim.emit('The canopy does not move: its locking lever is forward.', 'warn');
    },
    canopyLock(sim, to) { const S = sim.S; if (to === 'fwd' && S.canopy > 0) { S.sw.canopyLock = 'aft'; sim.emit('It does not go forward: the canopy is not down yet.', 'warn'); } },

    /* ---------- lights and modes ---------- */
    masterWarn: pressed((sim, S) => { S.seen = Object.fromEntries(WARN.filter(([k]) => S.caution[k]).map(([k]) => [k, 1])); }),
    vstolBtn: pressed((sim, S) => { if (S.power) { S.mode = 'vstol'; pick(S, 'vstol'); } }),
    navBtn: pressed(toNav), fightNav: pressed(toNav),
    agBtn: pressed((sim, S) => strike.agButton(S)), fightAg: pressed((sim, S) => strike.agButton(S)),
    masterArm(sim, to) { sim.set('frontArm', to); }, frontArm(sim, to) { sim.set('masterArm', to); },      // one switch, in two photos
    aaSel(sim, to) {
      const S = sim.S; if (to === 'rest' || !S.power) return;
      if (onWheels(S)) sim.emit('Air-to-air on the ground: the missiles only see the heat of the ramp.', 'warn');
      S.wpn = { aft: 'seam', fwd: 'bore', down: 'gun' }[to]; S.mode = 'aa';
    },
    /* on the throttle: the other pipper. It needs the gun */
    cageBtn: pressed((sim, S) => { if (strike.ground(S)) return strike.thumb(sim, 'cage'); if (S.mode !== 'aa' || S.wpn !== 'gun') return sim.emit('It changes the pipper of the gun, and the gun is not chosen: the air-to-air switch DOWN first.', 'warn'); S.pip = S.pip === 'short' ? 'long' : 'short'; }),
    ecmDisp(sim, to) {
      const S = sim.S, C = S.cm; if (to === 'rest') return;
      const say = t => sim.emit(t, 'warn');
      if (onWheels(S)) return say('Not on the ground: they burn, and people stand behind you.');
      if (!S.power || ['off', 'rwr'].includes(S.sw.expKnob)) return say(S.sw.expKnob === 'rwr' ? 'Nothing falls: that place of the EXP knob does nothing. AUT.' : 'Nothing falls: the EXP knob is OFF.');
      if (to !== 'fwd') {
        if (!C.chf) { C.chf = 60; return say('No chaff left. For once you get another 60.'); }
        /* S lets one go, P the programme: BQTY of them, BINT apart, SQTY times over, SINT between */
        const [n, gap, times, rest] = CMC.map(k => +cmc(S, k)); C.run = C.how === 'S' ? [0] : Array.from({ length: n * times }, (_, i) => Math.floor(i / n) * (rest + (n - 1) * gap) + i % n * gap);
      }
      if (to !== 'aft') { if (C.flr) C.flr--; else { C.flr = 120; return say('No flares left. For once you get another 120.'); } }
      if (to === 'fwd' && S.def.ph === 'shot') say('Those are flares. He steers by radar: chaff, AFT.');
    },

    /* ---------- displays ---------- */
    ...Object.fromEntries(Object.entries(strike.SEEN).flatMap(([photo, [side, places]]) => places.map(b => [photo + b, pressed(sim => strike.key(sim, side, b))]))),
    lL4: button('l', (S, sim) => { if (S.lpg === 'ew') { S.lpg = 'prog'; return; } if (S.lpg === 'prog' || S.lpg === 'strs') return sim.emit(S.lpg === 'prog' ? 'You are on the PROG page. MENU, the middle button at the foot, leads out of it.' : 'COOL does nothing here: the missiles cool by themselves.', 'warn'); S.lpg = { menu: 'ehsd', ehsd: 'data', data: 'ehsd', ac: 'ehsd' }[S.lpg]; if (S.lpg === 'ehsd' && S.ufc.page === 'ins') pick(S, 'comm'); }),
    lR5: button('l', (S, sim) => { if (S.lpg === 'prog') return sim.emit('EW does not stand on this page: MENU first.', 'warn'); S.lpg = 'ew'; if (S.ufc.page === 'ins') pick(S, 'comm'); }),
    lB3: button('l', S => { S.lpg = 'menu'; if (['ins', 'cmc'].includes(S.ufc.page)) pick(S, 'comm'); }),
    lL1: button('l', (S, sim) => { if (S.lpg !== 'ew') return sim.emit('CHF stands beside that button on the EW page.', 'warn'); S.cm.how = S.cm.how === 'S' ? 'P' : 'S'; }),
    lT2: button('l', (S, sim) => { if (S.lpg !== 'prog') return sim.emit('CHF stands over that button on the PROG page.', 'warn'); if (S.ufc.page !== 'cmc') pick(S, 'cmc'); }),
    lB5: button('l', (S, sim) => { if (S.lpg === 'data' || S.lpg === 'ac') { S.lpg = 'ac'; if (S.ufc.page !== 'ins') pick(S, 'ins'); } else sim.emit('No word beside that button on this page.', 'warn'); }),
    rR1: button('r', (S, sim) => { if (S.rpg === 'menu') S.rpg = 'eng'; else if (S.rpg !== 'eng') sim.emit('ENG stands on the main menu: MENU first.', 'warn'); }),
    rB3: button('r', S => { S.rpg = 'menu'; if (['sto', 'fdat'].includes(S.ufc.page)) pick(S, S.mode === 'vstol' ? 'vstol' : 'comm'); }),
    rT3: button('r', (S, sim) => { if (S.rpg === 'menu') S.rpg = 'vrest'; else if (['vrest', 'vl', 'vto', 'sto'].includes(S.rpg)) { S.rpg = 'sto'; if (!['sto', 'fdat'].includes(S.ufc.page)) pick(S, 'sto'); } else sim.emit('VREST stands on the main menu: MENU first.', 'warn'); }),
    rT2: button('r', vrest('vto')), rT1: button('r', vrest('vl')),
    rB5: button('r', (S, sim) => { if (S.rpg === 'sto') S.abort = true; else sim.emit('ABRT is only there on the STO page.', 'warn'); }),

    /* ---------- up-front control ---------- */
    ...Object.fromEntries([1, 2, 3, 4, 5].map(n => ['odu' + n, pressed((sim, S) => option(sim, S, n))])),
    ufcPad: pressed((sim, S) => {
      if (!crewOn(S)) return sim.emit('The up-front control is dark: its BRT knob first.', 'warn');
      if (!fieldNow(S) || strike.ground(S) && figure(S) && !runs.drill(S).type?.[figure(S)]) return sim.emit('Nothing to type into yet: pick an option on the ODU first.', 'warn');
      S.ufc.pad = true;
    }),
    ufcEnt: pressed((sim, S) => {
      const f = fieldNow(S);
      if (!crewOn(S) || !f || cas.enters(sim)) return;
      const g = figure(S); if (g) { if (!S.ufc.pad) return sim.emit('Nothing typed yet, so there is nothing to enter.', 'warn'); S.g[g] = runs.drill(S).type?.[g] ?? S.g[g]; S.ufc.pad = false; return; }
      if (strike.ground(S) && S.ufc.page === 'alt') { S.ufc.pad = false; return sim.emit('Not taken: PUC has no colon before it, so this would go to the low altitude warning. PUC on the ODU first, then type it again.', 'warn'); }
      if (!S.ufc.pad && !S.entry[f] && f !== 'pc') return sim.emit('Nothing typed yet, so there is nothing to enter.', 'warn');
      if (S.ufc.pad || f === 'pc') S.entry[f] = true;
      S.ufc.pad = false;
    }),
    ufcAlt: pressed((sim, S) => { if (crewOn(S)) pick(S, 'alt'); }),
    ufcWpn: pressed((sim, S) => { if (crewOn(S)) { pick(S, 'wpn'); if (S.jd) S.jd.sub = ''; } }),
    ufcOnOff: pressed((sim, S) => { if (!crewOn(S)) return; if (S.ufc.page !== 'alt') return sim.emit('ON/OFF works on what the UFC shows. ALT first, for the radar altimeter.', 'warn'); S.ra = !S.ra; }),
    insKnob(sim) { sim.S.knob = 1.5; },                                       // you pass SEA on the way to GND: it only speaks where the knob stays

    /* ---------- the armament panel, and what only the drills at the ground have on the stick and the throttle ---------- */
    ...Object.fromEntries(strike.ACP.map(id => [id, (sim, to) => strike.flick(sim, id, to)])),
    ...Object.fromEntries([1, 2, 3, 5, 6, 7].map(n => ['sel' + n, pressed(sim => strike.selButton(sim, n))])),
    pickle(sim, to) { if (to === 'in') strike.thumb(sim, 'pickle'); else auto.letGo(sim); },
    ...Object.fromEntries(['undes', 'wpInc', 'tdc', 'tdcSlew', 'sssAft', 'sssFwd', 'sssFwdL', 'sssLeft', 'sssRightL', 'sssDown2', 'sendRec'].map(id => [id, pressed(sim => strike.thumb(sim, id))])),

    commSw(sim, to) { if (to !== 'rest') radio.comms(sim, to === 'fwd' ? 1 : 2); },

    /* ---------- the gun, and the Sidewinder ---------- */
    trigger: pressed((sim, S) => {
      if (strike.ground(S)) return strike.thumb(sim, 'trigger');
      const say = t => sim.emit(t, 'warn');
      if (onWheels(S)) return say('Not on the ground.');
      if (S.mode !== 'aa') return say('Nothing is selected to shoot with: the air-to-air switch on the stick first.');
      if (S.sw.masterArm !== 'on') return say(S.wpn === 'gun' ? 'MASTER ARM is down: the gun does not turn.' : 'MASTER ARM is down: nothing leaves the rail.');
      if (S.wpn === 'gun') {
        if (!gunAir(S)) return say('Too little air from the engine, so the gun does not turn. Throttle up.');
        if (!roundsLeft(S)) { S.fight.gun.fired = S.fight.gun.hits = 0; return say('Empty. For once you get another 300 rounds.'); }
        S.burst = 1.6;                                                       // as long as the button stays in
        if (S.air.scene !== 'gun') say('That is the gun, and nobody is near enough for it.' + (S.air.scene === 'aim9' ? ' The Sidewinder is AFT on the air-to-air switch.' : ''));
        return;
      }
      const f = foe(S), no = !f ? 'He is down already.' : S.shots > 3 ? 'All four are gone.' : S.fight.shots.some(m => m.t < Math.min(2, m.tof)) ? 'One has just left. Look where it goes.' : !sees(S) ? 'The growl is still low: the missile does not see him. Fly him into the circle.' : '';
      if (no) return say(no);
      S.shots++; launch(S, { kind: 'aim9m', side: S.shots < 3 ? -1 : 1, tof: Math.max(3, f.rng * 5 - .5), foe: f, at: { pitch: S.air.pitch - S.air.aoa * .85 } }); sim.emit('Missile away.', 'good');          // its fins turn it into the wind
    }),
  },

  tick(sim, dt, real) {
    const S = sim.S, L = S.sw, e = E(S), a = S.air, C = S.caution, t = a.to || {};
    /* On a speeded-up clock what is carried along runs out as it does at 1x: reading and clicking take as long as ever */
    const used = real > 0 ? Math.min(dt, real) : dt;
    S.fuel += e.ff / 3600 * (dt - used);
    if (airborne(S)) S.fuel = Math.max(600, S.fuel);                          // read as long as you like: nobody falls out of the sky for it
    /* ---------- electricity and the small turbine ---------- */
    S.volts = toward(S.volts, !S.power ? 0 : e.gen || S.gpu ? 28 : apuUp(S) ? 27 : S.on.gts ? 22.5 : 24.8, 30 * dt);
    const go = starting(S) ? S.slow && !S.tm.gts.ok ? .25 : 1 : S.power && L.apuGen === 'on' ? .655 : 0;      // 55,000 turns a minute as APU, 77,000 as starter
    S.gts = toward(S.gts, go, dt / (go > S.gts ? 7 : 9));
    if (L.apuGen === 'on' && a.ias > 325) { sim.set('apuGen', 'off'); sim.emit('Above 325 kt the APU shuts itself off.', 'warn'); }
    if (e.lit) S.hot = true;
    if (S.tm.crank.ok && starting(S)) { sim.set('engStart', 'off'); sim.emit(L.throttle === 'off' ? 'Forty seconds without fuel: the starter shuts itself off. Once more, and the throttle to IDLE as soon as RPM rises.' : 'The engine has not caught in 40 seconds, so the starter shuts itself off. Throttle back to OFF, and once more.', 'warn'); }
    S.sortie = Math.max(S.sortie, jpt(S));
    if (C.ot) S.exceeded = true;
    S.high = airborne(S) && (S.high || height(S) > lawAt(S) + 50);
    /* ---------- what the engine and its oil drive ---------- */
    if (motorAir(S)) S.noz = toward(S.noz, NOZ[L.nozzle], 45 * dt);
    S.spray = toward(S.spray, wet(S) ? 1 : 0, dt / 1.5);
    if (wet(S)) S.water = Math.max(0, S.water - TANK / LAST * used);
    S.acc = S.hyd.a > S.acc ? toward(S.acc, Math.min(3000, S.hyd.a), 500 * dt) : S.acc;                       // it keeps its pressure when the engine stops
    if (S.power) S.stab = toward(S.stab, -{ 0: 0, 2: 2, 4: 4 }[L.stabTrim], .8 * dt);
    if (L.canopyLock === 'aft') S.canopy = toward(S.canopy, L.canopy === 'closed' ? 0 : 1, dt / 4);

    if (S.knob > 0 && (S.knob -= real) <= 0 && S.power && !S.tm.align.ok) {
      const k = L.insKnob, known = S.entry.lat && S.entry.lon && S.entry.mvar;
      const say = k === 'sea' ? 'SEA wants the ship and her cable. Ashore it is GND.' : k === 'gnd' && !known ? 'It does not begin: the INS does not know where it stands. Position and MVAR first.' : ['nav', 'ifa', 'gyro'].includes(k) ? 'Too early: not aligned yet. Back to GND, and it goes on where it was.' : '';
      if (say) sim.emit(say, 'warn');
    }

    /* ---------- on the wheels ---------- the rudder pedals turn the nosewheel while the button is held */
    if (onWheels(S) && steer(S) && L.pedals !== 'centre' && a.ias > 2 && a.ias < 40) {
      const to = L.pedals === 'right' ? RUNWAY : STAND;
      if (Math.abs(a.hdg - to) <= 95) a.hdg = toward(a.hdg, to, 7 * dt);
    }
    S.sit = toward(S.sit, onWheels(S) ? 1 : 0, dt / 1.5);
    /* ---------- on the nozzles ---------- */
    const by = Math.min(1, 2 * dt), up = airborne(S);
    if (up && a.ias <= 118 && held(S) < .85) {
      if (S.sag === null) { S.sag = Math.max(a.ground + Math.min(10, height(S)), a.alt - 40); sim.emit(L.throttle === 'idle' || L.throttle === 'taxi' || L.throttle === 'off' ? 'You sink: there is no thrust to stand on. Throttle up again.' : 'You sink: too slow for the wing, and the nozzles do not hold you. Nozzles down again.', 'warn'); }
      S.lift = toward(S.lift, a.alt > S.sag ? -400 : 0, 600 * dt);
      a.alt = Math.max(S.sag, a.alt + S.lift / 60 * dt);
    } else {
      S.sag = null;
      const can = t.alt > a.alt && a.ias <= 120 && S.noz >= 20 && (up ? held(S) >= .85 : S.noz > 70 ? lifts(S) && fan(S) > 104 : held(S) >= .85);
      if (!up && t.alt > a.alt && S.noz > 70 && L.throttle === 'full' && fan(S) > 110 && !lifts(S) && !S.heavy) { S.heavy = true; sim.emit('Too heavy to lift off like this: H2O at TO gives you the rest.', 'warn'); }
      if (up) S.heavy = false;
      S.lift = toward(S.lift, can ? Math.min(Math.abs(t.vs ?? 190), a.ias < 100 ? 190 : 1000) : 0, 500 * dt);
      if (can) a.alt = Math.min(t.alt, a.alt + S.lift / 60 * dt);
    }
    if (S.lift && (a.ias <= 120 || S.sag !== null)) a.vs = S.lift / (1 - by);       // the core takes its share back in a moment
    /* slower than 60 kt the core puts the nose level: hold it where the step has it */
    if (airborne(S) && a.ias < 60 && t.pitch !== undefined && t.pitch !== null) { S.nose += (t.pitch - S.nose) * Math.min(1, 1.2 * dt); a.pitch = S.nose / (1 - Math.min(1, 1.5 * dt)); }
    else S.nose = a.pitch;

    if (S.strike) { runs.frame(sim, dt, real, gunAir(S)); chaff(S, real); } else if (fights(S)) battle(sim, dt, real);
    if (up) S.maxG = Math.max(S.maxG, a.g);

    for (const k in S.seen) if (!C[k]) delete S.seen[k];
    C.masterWarning = S.power && WARN.some(([k]) => C[k] && !S.seen[k]);
  },

  radio: {
    ...radio.CALLS,
    chocksOut: crew((S, sim) => { S.chocks = false; sim.emit('Ground: chocks are out.', 'good'); }),
    chocksIn: crew((S, sim) => { S.chocks = true; sim.emit('Ground: chocks are in.', 'good'); }),
    gpuOn: crew((S, sim) => { S.gpu = true; sim.emit('Ground: power is on the jet.', 'good'); }),
    gpuOff: crew((S, sim) => { S.gpu = false; sim.emit('Ground: power is off the jet.', 'good'); }),
  },

  /* found on its wheels or in the air, with all the starting up behind it */
  ready(sim, kind) {
    const S = sim.S, L = S.sw; L.frontArm = L.masterArm = [L.masterArm, L.frontArm].includes('on') ? 'on' : 'off';
    const up = kind === 'flight', w = SCENE[S.air.scene] || SCENE.sto, none = { t: 0, ok: false };
    Object.assign(S, { zfw: w.zfw, fuel: w.fuel, water: w.water ?? TANK, rpg: w.rpg, lpg: w.lpg || 'ehsd', noz: NOZ[L.nozzle], thr: L.throttle, hot: true, acc: 3000, volts: 28, gts: 0, canopy: 0, stab: -{ 0: 0, 2: 2, 4: 4 }[L.stabTrim], sit: up ? 0 : 1, nose: S.air.pitch,
      ra: true, chocks: false, kb: { open: false, page: w.kb || 0 }, entry: { lat: true, lon: true, mvar: true }, flaps: flapWant(S) / 62, gear: up && L.gear === 'up' ? 0 : 1, sortie: 610 });
    E(S).n2 = compFor(Math.max(28.5, fanWant(S)));
    for (const k of ['apu', 'gts', 'crank', 'cool']) Object.assign(S.tm[k], none);
    const m = MEN[S.air.scene];
    S.flown = m ? [0, 0] : null;                                                // how far since then, nm north and east
    if (m) S.fight.foes = [{ type: m.type, rng: m.rng, brg: S.air.hdg + m.az, alt: S.air.alt, hdg: S.air.hdg, bank: 0, pitch: 0, v: m.v, burner: false, gone: null }];
    if (S.air.scene === 'gun') { S.roll = S.air.bank = TURN; S.nose = S.air.pitch = S.air.aoa * Math.cos(TURN / WAY); S.air.g = 1 / Math.cos(TURN / WAY); S.fight.foes[0].on = { x: m.x, y: m.y }; turnsWith(S, S.fight.foes[0], 0, m); }
    S.on.gts = false; runs.arrive(S);
    S.seen = Object.fromEntries(WARN.map(([k]) => [k, 1]));
  },

  /* What there is to hear. Without hydraulic pressure nothing moves and nothing makes a noise */
  hear: S => ({
    avionics: S.power ? .3 + (mpcdOn(S, 'l') ? .2 : 0) + (mpcdOn(S, 'r') ? .2 : 0) + (hudOn(S) ? .15 : 0) + (on(S, 'dmtSw') ? .15 : 0) : 0, air: S.power && comp(S) > 45 && S.canopy === 0 ? 1 : 0,
    starter: S.gts, burning: { E: S.noz > 45 && fan(S) > 70 }, cart: S.gpu ? 1 : 0, canopy: S.canopy, flaps: S.hyd.a > 1400 && S.power ? S.flaps : null, gear: S.hyd.a > 1400 ? S.gear : null, brake: null,
  }),
  /* the Sidewinder in the headset: a low growl while it looks, a high one when it sees him. The Sidearm does the same */
  marks,
  seeker: S => S.sa ? sidearm.tone(S) : !looksOut(S) || onWheels(S) ? null : sees(S) ? 'lock' : 'growl',

  running: {
    canopyLock: 'fwd', canopy: 'closed', lids: 'norm', oxySw: 'on', sasPitch: 'on', sasRoll: 'on', sasYaw: 'on', qFeel: 'on', rpsYaw: 'on', antiSkid: 'on', parkBrake: 'aft',
    battSw: 'batt', genSw: 'gen', engRpm: 'low', efc: 'pos2', lPump: 'norm', rPump: 'norm', fuelProp: 'on', jptl: 'on', manFuel: 'off', throttle: 'idle', nozzle: '10', stoStop: 'clear', fuelShut: 'down', decs: 'on',
    mpcdLBrt: 'brt', mpcdRBrt: 'brt', seatSafe: 'down', flapPwr: 'on', flapMode: 'cruise', rwrKnob: 'on', expKnob: 'aut', ecmKnob: 'stby', ufcBrt: 'brt', insKnob: 'ifa', comm1Vol: 'up', comm2Vol: 'up', comm1Ch: '1', comm2Ch: '2',
    hudSym: 'brt', hudVidBrt: 'set', hudVidCont: 'set', altSel: 'rdr', flirSw: 'on', dmtSw: 'on', prbHeat: 'auto', baroKnob: 'set', h2oSw: 'off', gear: 'down', masterArm: 'off', stabTrim: '0',
  },
  flight: { gear: 'up', throttle: 'cruise', parkBrake: 'fwd', nozzle: 'aft', flapMode: 'auto' },
});

/* ---------------- who is out there, and how he flies ----------------
   gun: a MiG-21 in a turn, and you in it behind him. He waits outside the glass until the gun is chosen and has air; then he comes to the pipper, at the range it is made for.
   aim9: goes the way you do, slower, tail to you. defend: a MiG-29 ahead to the left, too far to be seen (page 397) */
const MEN = { gun: { type: 'mig21', rng: .8, az: 0, v: 440, x: 11, y: 2.4 }, aim9: { type: 'mig23', rng: 2.6, az: 14.4, v: 360 }, defend: { type: 'mig29', rng: 18, az: -45, v: 480 } };
const TURN = 60, WAY = 180 / Math.PI;                                        // degrees of bank: 2 g, as on page 387
function battle(sim, dt, real) {
  const S = sim.S, F = S.fight, a = S.air, f = foe(S), was = killed(S), at = a.scene;
  if (S.flown) { const h = a.hdg / WAY, d = a.tas / 3600 * dt; S.flown[0] += d * Math.cos(h); S.flown[1] += d * Math.sin(h); }
  if (at === 'gun') {
    /* a turn without an end, by your clock. The nose is over the path by the angle of attack, and over the horizon by less than that */
    const ready = !!f && !gunSet(S, false) && gunAir(S), hold = f && ready ? REF[S.pip === 'short' ? 1 : 0] / 6076 : .8;
    S.roll += ((f ? TURN : 0) - S.roll) * Math.min(1, .9 * real); a.bank = S.roll; a.hdg += 1091 * Math.tan(a.bank / WAY) / Math.max(200, a.tas) * real;
    const nose = a.aoa * Math.cos(a.bank / WAY); a.pitch = S.nose = S.nose + (nose + (a.lean?.pitch || 0) - S.nose) * Math.min(1, 1.5 * real);
    a.to = { ...a.to, bank: a.bank, pitch: a.pitch - (a.lean?.pitch || 0) };      // so that core/flight.js leaves it at that
    if (f) {
      closes(S, f, real, { hold, kt: Math.min(260, Math.max(25, (f.rng - hold) * 1500)) });
      if (F.gun.on && f.on) f.on.x += .9 * real;                              // the pod hangs left of the middle, and pushes
      const p = bullet(S, timeTo(REF[S.pip === 'short' ? 1 : 0], VM), VM);
      turnsWith(S, f, real, ready ? { x: p.x, y: p.y, rate: 3.2, wobble: .16 } : { ...MEN.gun, rate: 3.2 }); S.nose = a.pitch;
    }
    F.trigger = 'trigger'; F.chase = ready;
  } else a.pitch = S.nose = Math.atan2(a.vs, a.ias * 101) * WAY + a.aoa * Math.cos(a.bank / WAY);
  if (at === 'aim9' && f) {
    /* he waits for you to get him into the circle; then you close in, down to a mile */
    closes(S, f, dt, { hold: S.shots ? .9 : inCircle(S) ? 1 : 2.3, kt: S.shots ? 60 : f.rng > 2.3 ? 90 : Math.min(230, Math.max(30, (f.rng - .95) * 700)) });
    f.brg += Math.cos(F.now * .37) * .12 * real; f.alt = a.alt + Math.tan((2.55 + Math.sin(F.now * .29) * .25) / WAY) * f.rng * 6076; f.hdg = 336 + Math.sin(F.now * .37) * 6; f.bank = Math.cos(F.now * .37) * 9;
  }
  fightTick(S, dt, real);
  S.burst = f ? Math.max(0, S.burst - real) : 0;
  gunTick(S, f, real, S.burst > 0 && !gunSet(S), { rate: RATE, vm: VM, need: 13, span: 23, rounds: ROUNDS });
  if (!was && killed(S)) { sim.emit(at === 'gun' ? 'Hits. He burns and goes down.' : 'Hit. He goes down burning.', 'good'); F.chase = false; }
  chaff(S, real);
  if (at === 'defend') hunted(sim, real);
}
/* chaff falls as the programme says */
function chaff(S, real) {
  const C = S.cm; if (C.run.length) { C.run = C.run.map(t => t - real); while (C.run.length && C.run[0] <= 0) { C.run.shift(); if (C.chf) { C.chf--; S.def.ch++; } } }
}
const RATE = 60;                                                             // rounds a second
/* He waits until the receiver and the dispensers are ready, looks at you, locks you, fires; and if it finds you, he fires again */
function hunted(sim, real) {
  const S = sim.S, D = S.def, f = S.fight.foes[0], to = p => { D.ph = p; D.t = 0; }; D.t += real;
  f.hdg = f.brg + 180;
  closes(S, f, real, { hold: { '': 18, search: 13, lock: 10.5 }[D.ph] ?? 8, kt: D.ph === 'free' ? 0 : D.ph === 'search' || D.ph === 'lock' ? 1900 : 500 });
  if (!D.ph && !ewNeeds(S) && D.t > 1) to('search');
  else if (D.ph === 'search' && D.t > 11) to('lock');
  else if (D.ph === 'lock' && D.t > 13 || D.ph === 'again' && D.t > 8) { to('shot'); D.ch = 0; D.fired++; launchAt(S, f, { kind: 'r27', tof: 24 }); }
  else if (D.ph === 'shot') {
    /* it takes the chaff or you in its last seconds. Until it has gone by he still has you, and so have his lights */
    const m = S.fight.shots.findLast(o => o.at_me), says = m.t > m.tof - 2.5 ? dodge(S, m, { decoys: D.ch, need: 3, beam: 20 }) : null;
    if (m.beat && m.t > m.tof + .5) { to('free'); sim.emit('It went for the chaff and passed behind you. And on the beam he has lost you.', 'good'); }
    if (says === 'hit') { to('again'); sim.emit('It hit you: ' + (!D.ch ? 'no chaff was out' : D.ch < 3 ? `only ${D.ch === 1 ? 'one bundle was' : 'two bundles were'} out. Let a whole programme go` : 'he was not at 9 o\'clock, and chaff alone is not enough') + '. This is a trainer, so he fires again.', 'warn'); }
  }
  f.radar = D.ph ? { code: '29', air: 1, lock: ['lock', 'shot', 'again'].includes(D.ph) ? 1 : 0, shot: D.ph === 'shot' ? 1 : 0 } : undefined;
}

function toNav(sim, S) { if (S.power) { S.mode = 'nav'; if (S.ufc.page === 'vstol') pick(S, 'comm'); } }
/* a button beside a display: dead while that is dark */
function button(side, f) { return pressed((sim, S) => mpcdOn(S, side) ? f(S, sim) : sim.emit('The display is dark: its knob first.', 'warn')); }
function vrest(page) { return (S, sim) => { if (['vrest', 'vl', 'vto', 'sto'].includes(S.rpg)) { S.rpg = page; if (['sto', 'fdat'].includes(S.ufc.page)) pick(S, S.mode === 'vstol' ? 'vstol' : 'comm'); } else sim.emit('That is on the VREST page: MENU, then VREST.', 'warn'); }; }
function option(sim, S, n) {
  if (!crewOn(S)) return sim.emit('The option display is dark: the BRT knob of the UFC first.', 'warn');
  const { page, field } = S.ufc; if (page === 'wpn' && S.jd && strike.kin(S) === 'jdam') return jdamOption(sim, n);
  if (page === 'qa') return n === 3 ? pick(S, 'qa', 'tgpt') : sim.emit('This takes you elsewhere. For a target point: TGPT.', 'warn');
  if (page === 'sto' && n === 4) return pick(S, 'fdat');
  if (page === 'fdat' && n === 4) return pick(S, 'sto');
  if (page === 'fdat' && n === 5) { S.dry = !S.dry; return; }
  if (page === 'alt' && n === 4) { S.gpws = !S.gpws; if (!S.gpws) sim.emit('GPWS is off. It comes back by itself after 20 minutes.', 'warn'); return; }
  const g = strike.ground(S) && strike.optionOf(S, page, n); if (g && oduPicture(S)[n - 1]) return pick(S, page, g);
  const f = (FIELD[page] || {})[n];
  if (strike.ground(S) && page === 'wpn' && oduPicture(S)[n - 1]) return sim.emit('In this drill that is set with the switches of the armament panel.', 'warn');
  if (!f) return oduPicture(S)[n - 1] ? undefined : sim.emit('Nothing stands in that window.', 'warn');
  pick(S, page, f === 'pos' ? field === 'lat' ? 'lon' : 'lat' : f);
}
function crew(f) { return sim => { if (!onWheels(sim.S)) sim.emit('Nobody answers: they are on the ground, and you are not.', 'warn'); else if (!standing(sim.S)) sim.emit('Not while the jet rolls. Stop first.', 'warn'); else f(sim.S, sim); }; }
