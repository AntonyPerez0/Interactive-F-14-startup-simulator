/* ============================================================
   A-10C II WARTHOG · SYSTEMS
   What each switch does. The battery and the left fuel pumps start a small
   engine in the tail, the APU. Its generator gives AC power and its air turns
   the big engines, which light by themselves once a throttle leaves OFF.
   Whatever comes alive puts out its own caption. Figures, and which caption
   goes out when, are from Chuck's A-10C guide, parts 3 to 6 and 10 to 12:
   its pictures on pages 108, 113 and 115 show the panel at every stage.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';
import { onGlass, range } from '../kit/ground.js';
import { ARC, amilOf, arms, combat, flashes, funnelOf, hands, launchSeen, marks, mlLit, roundsShown, scene, seeker, tone } from './combat.js';
import { closeMenu, menuData, menuEnter, menuPicture, menuSays, menuSel, openMenu } from './iffcc.js';
import { computes, lowCue, pipper, wayPoint } from './strike.js';
import { TITLE } from './plans.js';
import { leftWords, sight } from './bombs.js';
import { ccrpSight, dlz, podClock, sensorMarks, spiPlace } from './ccrp.js';
import { bracketSays } from './jdam.js';
import { calls, freqOf, msgLines, msgMarks, msgSays, waypointLines, waypointSays } from './jtac.js';
import { current, mapPoints, steerTo } from './points.js';
import { mavReads, mavShows } from './mav.js';
import { podShows, podReads } from './pod.js';
import { storesPicture, storesSays } from './dsms.js';
import { atDesk, deskHands, deskState, deskTick, ground, here, inStep, jtacOn, laserReady } from './desk.js';
export { atDesk, cduLive, dataLive, ground, jtacOn, laserReady, osbLive, osbSays, steerLive, takePad, typing } from './desk.js';
export { abeam, closeTo, due, dueWait, dueWay, framed, heard, need, noseOn, ringed, rwrPicture, seeker, sent, skyFor } from './combat.js';
export { menuAt, menuFirst, menuTurn } from './iffcc.js';
export { VM, dropAt, lowerAt } from './plans.js';
export { awaits, dotOn, dropping, dropWay, gone, hitSeen, leftJet, levelled, lined, loaded, marked, pull, ringSeen, sentOff, settled, storesAt, storesFirst, storesWay, under2 } from './bombs.js';
export { asks, asksWay, listWay, sure, dropped, found, heldNow, holds, lased, onLine, podOn, rests } from './ccrp.js';
export { ARM, GATE, LONG, cntlAt, cntlFirst, podLocked, podNeed, podSide, podWarming } from './pod.js';
export { codeAt, codeFirst, codesFirst, codesUp, hofAt, hofFirst, profileFirst, profileUp } from './dsms.js';
export { inReach } from './jdam.js';
export { inShot, ringOn } from './apkws.js';
export { cduAt, cduFirst, cduWait, cduWay, heard as told, mapFirst, menuPage, msgAt, msgFirst, msgUp, talkFirst, talkWay, wants as jtacWants } from './jtac.js';
export { goodMark, rightPoint } from './points.js';
export { podLooks as podLooking, ranges } from './pod.js';
export { away, burnt, comes, inRange, invalid, onTarget, runNeeds, shoot, slant, steady, way } from './strike.js';

const on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const SIDES = ['L', 'R'];
const two = n => String(Math.floor(n)).padStart(2, '0');

/* ---------------- where the current comes from ----------------
   The battery lights the captions, and with the inverter the dials and the radios.
   Whatever thinks or draws wants AC, from an engine's generator or the APU's. */
export const ac = S => S.gen || S.sw.apuGen === 'pwr' && S.apu.rpm >= 95;
/* In a drill in the air: the switch that is missing when there is no AC at all. '' with AC, and while an engine is only on its way up again */
export const noAc = S => !S.air.scene || ac(S) ? '' : ['throttleL', 'throttleR'].find(k => S.sw[k] === 'off') || ['acGenL', 'acGenR'].find(k => S.sw[k] !== 'pwr') || '';
export const inst = S => S.power && (ac(S) || S.sw.inverter === 'stby');
export const lampTest = S => S.power && S.sw.lampTest === 'in';
/* the frequency of the UHF set, by its knobs. Only the second and the third from the left turn in here */
export const uhfFreq = S => freqOf(S) || `2${S.sw.uhf10}${S.sw.uhf1}.000`;
export const radio = (S, id) => inst(S) && S.sw[id] !== 'off';              // arc210, uhfFunc, fmMode
/* Air to turn an engine with: from the APU, or from the other engine once it runs. */
export const air = S => S.apu.rpm >= 60 || SIDES.some(k => S.eng[k].lit && S.eng[k].n2 > 50);
/* the starter: the throttle asks for it, or ENG OPER at MOTOR does, and it lets go near idle */
export const cranking = (S, k) => ac(S) && air(S) && (S.sw['engOper' + k] === 'motor' || S.sw['throttle' + k] !== 'off') && S.eng[k].n2 < 54;
const pump = (S, tank) => ac(S) && on(S, 'boost' + tank);

/* ---------------- numbers that several pictures share ----------------
   one place for each, so that no two of them can disagree */
export const HOME = { lat: 'N36\u00b013.650', lon: 'W115\u00b002.049' };    // where the jet is parked
export const WP1 = { n: 1, name: 'MSN001', lat: 'N36\u00b037.780', lon: 'W114\u00b034.050', el: 3120, brg: 31, nm: 33 };
export const firstPoint = () => WP1;                                         // for files that this one imports: they may only have functions of it
export const FREQ = { arc: '133.000', uhfCh: '01', fm: '30.000', ils: '108.95', tacan: '000X' };

/* ---------------- what the dials read ---------------- */
export const dial = (S, v) => inst(S) ? v : 0;                              // any electric one: 0 without power
export const itt = (S, k) => dial(S, S.eng[k].egt);                         // °C
export const core = (S, k) => dial(S, S.eng[k].n2);                         // %
export const fanOf = e => e.n2 < 56 ? e.n2 / 56 * 25 : 25 + (e.n2 - 56) / 42 * 59;     // 25 % at idle, 84 at full power
export const fan = (S, k) => dial(S, fanOf(S.eng[k]));
export const flow = (S, k) => dial(S, S.eng[k].ff);                         // lb/h
export const oil = (S, k) => dial(S, S.eng[k].oil);                         // psi
export const hyd = (S, k) => dial(S, S.hyd[k.toLowerCase()]);               // psi
export const apuRpm = S => dial(S, S.apu.rpm), apuEgt = S => dial(S, S.apu.egt);
/* the fuel gauge with its knob at INT: each needle is half of what is on board. The test drives it to 3 and 5,900 */
const fuelTest = S => inst(S) && S.sw.fuelTest === 'in';
export const fuelSide = S => fuelTest(S) ? 3000 : dial(S, S.fuel / 2);
export const fuelTotal = S => fuelTest(S) ? 5900 : dial(S, Math.round(S.fuel / 50) * 50);
export const flapDeg = S => dial(S, S.flaps * 20);
export const aoa = S => !inst(S) ? 0 : S.air.ias < 40 ? 0 : S.air.aoa;      // units
export const lox = S => dial(S, S.lox);                                     // litres
export const oxyPsi = S => on(S, 'oxySupply') ? 400 : 0;                    // worked by the oxygen itself
export const breath = S => on(S, 'oxySupply') ? Math.floor(S.t / 2.5) % 2 : 0;       // the FLOW blinker: 1 white, 0 black
/* the cabin follows the outside air to 10,000 ft and stays there */
export const cabinAlt = S => Math.min(Math.max(0, S.air.alt), 10000);
export const adiOn = S => ac(S);                                            // or its OFF flag shows
export const saiOn = S => S.sw.saiCage === 'uncaged' && inst(S);
const hour = t => ({ h: two(t / 3600 % 24), m: two(t / 60 % 60), s: two(t % 60) });
export const clock = S => hour(28800 + Math.floor(S.t));
const daytime = t => { const c = hour(Math.floor(t)); return `${c.h}:${c.m}:${c.s}`; };
const time = S => daytime(28800 + S.t);
export const radAlt = S => Math.max(0, S.air.alt - S.air.ground);
const radAltOn = S => ac(S) && S.sw.rdrAltm === 'norm' && radAlt(S) <= 5000;

/* ---------------- finding the way ---------------- */
export const aligned = S => S.navSel && S.tm.align.ok && on(S, 'egiPwr');   // aligned, and taken
export const egi = S => ac(S) && aligned(S) && on(S, 'nmspEgi');            // and chosen on the nav mode panel
/* the buttons of the nav mode panel that are lit: HARS steps in by itself when EGI is not there */
export const navLit = S => !ac(S) ? [] : [egi(S) ? 'egi' : 'hars', 'strpt'];
/* The route is there once the cartridge is loaded, the alignment taken and the knob at FLT PLAN. Before that it is where you stand. */
export const steer = S => S.pts && S.loaded && aligned(S) ? steerTo(S) : S.loaded && aligned(S) && S.sw.steerPt === 'fltplan' ? S.strike ? { ...WP1, el: Math.round(wayPoint(S)[2]), ...near(S) } : WP1 : { n: 0, name: 'INIT POSIT', ...HOME, el: 1868, brg: 0, nm: 0 };
/* in a drill at the ground the steerpoint is down there, with those you are after */
const near = S => { const r = range(S, wayPoint(S)); return { brg: Math.round(r.brg) || 360, nm: Math.round(r.nm * 10) / 10 }; };
/* The alignment: minutes gone by and the error that is left, "4.0 0.8" when it is finished */
export const alignT = S => { const t = 4 * S.tm.align.t / S.tm.align.need; return [t.toFixed(1), (.8 + (4 - t) * 2.46).toFixed(1)]; };

/* ---------------- the CDU ---------------- ten lines of 24. The right MFCD repeats the same ones.
   '@' is a round key mark, '#' a square one, '|' the cursor block, '~' an up-and-down arrow, '<' an arrow to the left */
export const cduOn = S => ac(S) && on(S, 'cduPwr');
export const cduPage = S => !cduOn(S) ? 'dark' : !S.tm.cdu.ok ? 'bit' : S.cduPage;
export const quality = S => { const t = 4 * S.tm.align.t / S.tm.align.need; return aligned(S) ? 'D5/B1' : S.tm.align.ok ? '**/B1' : t < 2 ? '**/N*' : '**/G1'; };
const at = (...p) => p.reduce((s, [col, w]) => s.padEnd(col).slice(0, col) + w, '').padEnd(24).slice(0, 24);
export function cduLines(S) {
  const p = cduPage(S);
  if (p === 'dark') return null;
  if (p === 'bit') return [at([1, 'CDU']), '', at([1, 'STARTUP BIT TEST']), '', at([1, 'IN PROGRESS']), '', '', '', '', at([3, '[|'], [19, ']'])];
  if (p === 'align') {
    const [t, err] = alignT(S), going = on(S, 'egiPwr'), nav = aligned(S), key = going && !S.tm.align.ok ? '#' : ' ';
    return [
      at([1, 'ALIGN'], [13, '0'], [19, going ? quality(S) : '**/**']),
      at([1, !going ? 'EGI NOT READY' : nav ? '' : 'INS NAV RDY']),
      at([1, 'POS SOURCE'], [16, going && !nav ? '*GROUND@' : ' GROUND@']),
      at([1, 'AUTO(DTC)']),
      at([0, '~L/L'], [18, 'INFLT@']),
      at([1, 'INIT POSIT:']),
      at([0, key + HOME.lat], [19, nav ? '*NAV@' : ' NAV@']),
      at([3, 'T='], [8, t], [12, going ? err : '***']),
      at([0, key + HOME.lon], [20, 'INS<']),
      at([3, '[|'], [19, ']']),
    ];
  }
  if (S.jtac && S.jtac.page !== 'steer') return waypointLines(S);
  const w = steer(S);
  return [
    at([1, 'WAYPT'], [9, S.pts && S.sw.steerPt !== 'fltplan' ? '' : 'F1'], [14, String(w.n)], [19, quality(S)]), at([14, 'FROM:0']), at([0, '\u00b10'], [w.n ? 23 - w.name.length : 13, w.name + '#']), at([20, 'UNK']),
    at([0, '#EL:' + String(w.el).padStart(4)], [10, '********'], [19, 'DTOT#']), at([1, 'NO CR']), at([0, '#' + w.lat], [21, `?${S.pts ? S.pts.list.length + 1 : 2}@`]), at([12, 'WND'], [16, '180/'], [20, '000']), at([0, '#' + w.lon], [20, 'L/L~']), at([0, '[' + S.cduPad + '|'], [15, ']'], [18, 'P1/2']),
  ];
}

/* ---------------- the two MFCDs ---------------- */
export const mfcdLit = (S, side) => ac(S) && S.sw['mfcd' + side] !== 'off' && on(S, 'cicu');
/* which page: dark, blue while the CICU starts, then dts, stat, cdu, tad, dsms */
export const mfcdPage = (S, side) => !mfcdLit(S, side) ? 'dark' : !S.tm.cicu.ok ? 'blue' : side === 'L' ? S.lPage : S.rPage;
export const STATIONS = [[5, 'MK-82', 'TER', 3], [4, 'MK-82AIR', 'FIXED HI', 3], [3, 'M-151', 'PMI', 21], [2, '', '', 0], [1, 'ALQ131 D', '', 0], [7, 'MK-82', 'TER', 3], [8, 'MK-82AIR', 'FIXED HI', 3], [9, 'M-151', 'PMI', 21], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
/* what hangs there in this drill */
export const hungUp = S => S.hung || STATIONS;
/* what the pages show, plain values */
export function mfcdPicture(S, side) {
  const p = mfcdPage(S, side), d = { p, night: S.sw['mfcd' + side] === 'night' ? 1 : 0 };
  if (p === 'dark' || p === 'blue') return d;
  if (S.soi === side) d.soi = 1;
  Object.assign(d, { pitch: Math.round(S.air.pitch), bank: Math.round(S.air.bank), fl: Math.max(0, Math.floor(S.air.alt / 100)) });
  if (p === 'dts') d.load = S.loaded ? 2 : S.loading ? 1 : 0;
  if (p === 'cdu') d.lines = cduLines(S);
  if (p === 'stat') d.units = [['CICU', 1], ['IFFCC', on(S, 'iffcc')], ['CDU', cduOn(S)], ['EGI', aligned(S)], ['JTRS', on(S, 'jtrs')], ['CMSP', cms(S)], ['HMCS', on(S, 'hmcs')]].map(([n, v]) => [n, v ? 1 : 0]);
  if (p === 'tad') { const w = steer(S); Object.assign(d, { hdg: Math.round(S.air.hdg), wp: w.n, brg: w.brg, gs: Math.round(S.air.tas / 2) * 2, ...(S.pts ? { pts: mapPoints(S, spiPlace(S)) } : {}) }); }
  if (side === 'R' && S.jtac) Object.assign(d, { mail: msgMarks(S) }, p === 'msg' ? { lines: msgLines(S) } : {});
  if (p === 'tgp') Object.assign(d, podShows(S, { ...podClock(S), time: time(S) }));
  if (p === 'mav') Object.assign(d, mavShows(S));
  if (p === 'dsms') Object.assign(d, { arm: S.sw.masterArm, gun: S.sw.gunPac, rounds: roundsShown(S), ammo: S.iff.ammo, wpn: S.wpn, left: S.nines, mode: S.mode, prof: S.prof, reticle: S.reticle, sta: S.sta, hung: hungUp(S), pro: S.pro && storesPicture(S), ...(ground(S) ? { land: 1 } : {}) });
  return d;
}
const PAGE = { dark: 'dark', blue: 'blue, starting up', dts: 'DTS UPLOAD page', stat: 'STAT page', cdu: 'CDU page', tad: 'TAD, the moving map', dsms: 'DSMS page', tgp: 'TGP page', mav: 'MAV page', msg: 'MSG page' };
export function mfcdSays(S, side) {
  const p = mfcdPage(S, side);
  return PAGE[p] + (p === 'dts' ? S.loaded ? ', all loaded' : S.loading ? ', loading' : ', nothing loaded' : '') + (p === 'cdu' ? cduSays(S).replace(/^/, ', ').replace(/^, dark$/, ', nothing on it') : '')
    + (S.soi === side ? ', sensor of interest' : '') + (p === 'dsms' && S.sta ? `, station ${S.sta} selected` : '')
    + (p === 'msg' ? ', ' + msgSays(S) : side === 'R' && S.jtac && msgMarks(S).box ? ', NEW TASKING' : '')
    + (p === 'tgp' ? ', ' + podReads(S) : '') + (p === 'mav' && mavReads(S) ? ', ' + mavReads(S) : '') + (p === 'dsms' && S.pro ? ', ' + storesSays(S) : '')
    + (p === 'dsms' && S.wpn ? `, ${S.wpn} ${S.sw.masterArm === 'arm' ? 'RDY' : 'selected'}` : '');
}
export const cduSays = S => { const p = cduPage(S);
  return p === 'dark' ? 'dark' : p === 'bit' ? 'start-up test' : p === 'waypt' ? S.jtac && S.jtac.page !== 'steer' ? waypointSays(S) : `WAYPT, ${steer(S).n} ${steer(S).name}` : on(S, 'egiPwr') ? `ALIGN, T= ${alignT(S).join(' ')}` + (aligned(S) ? ', NAV' : ', GROUND') : 'ALIGN, EGI off'; };

/* ---------------- countermeasures ---------------- */
export const cms = S => ac(S) && S.sw.cmspMode !== 'off';
/* what is in the dispensers. The figure that is going down flashes */
const count = (S, k) => flashes(S) ? '   ' : String(S.cm[k]).padStart(3, '0');
/* the two lines of the CMSP, four fields each. Five seconds after DISP is on, RDY makes way for what is in the dispensers */
export function cmspLines(S) {
  if (!cms(S)) return null;
  if (on(S, 'disp') && S.tm.disp.ok) return [[count(S, 'ch'), count(S, 'fl'), '000', S.cm.prog], ['CHAF', 'FLAR', 'OTR1', 'PROG']];
  return [['mws', 'jmr', 'rwr', 'disp'].map(k => ({ off: 'OFF', on: 'RDY', menu: 'MENU' })[S.sw[k]]), ['MWS', 'JMR', 'RWR', 'DISP']];
}
/* the CMSC under the glareshield: jammer, missile warner, and program, chaff, mode, flares */
export const cmscWords = S => !cms(S) ? null : { jmr: S.sw.jmr === 'off' ? 'OFF' : S.cm.jam ? 'OPR AIR' : 'SBY AIR', mws: S.sw.mws === 'off' ? 'OFF' : launchSeen(S) ? 'LAUNCH' : 'ACTIVE',
  disp: S.sw.disp === 'off' ? null : { prog: S.cm.prog, chaff: count(S, 'ch'), mode: { stby: 'X', man: 'M', semi: 'S', auto: 'A' }[S.sw.cmspMode], flares: count(S, 'fl') } };
/* ---------------- the HUD ---------------- it belongs to the IFFCC: test menus at TEST, the flying picture at ON */
export const hudOn = S => ac(S) && S.sw.iffcc !== 'off';
export const MENU = ['GCAS BIT', 'VMU BIT', 'PREFLIGHT BIT', 'MAINT BIT', 'MANUAL RADAR ALTIMETER SWITCH', 'BIT FAULT DISPLAY', 'EXIT'];
export const LAST = MENU.length - 1;
export const MODE = { nav: 'NAV', guns: 'GUNS', ccip: 'CCIP', ccrp: 'CCRP', aa: 'AIR TO AIR' };
export const RETICLE = { ccip: 'CCIP reticle', cross: 'CCIP cross', 4812: '4/8/12 reticle', wind: '4000 ft cross' };
export const armed = S => S.sw.masterArm === 'arm', gunReady = S => ac(S) && armed(S) && S.sw.gunPac !== 'safe';
/* minutes only if there are any: ":07" on page 282, ":01:07" on 295 */
const hms = s => { s = Math.min(35999, Math.round(s)); return s < 60 ? ':' + two(s) : `:${two(s / 60)}:${two(s % 60)}`; };
const late = s => (s < 0 ? '+' : '-') + hms(Math.abs(s));
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100, r2n = v => v === null ? null : r2(v);
/* `tot` is how late the jet will be. Nobody has set a time over the target, so it counts from 00:00:00, as in the guide's picture on page 50. In the gun run there is one, or the figure would be longer than the glass is wide */
export function hudPicture(S) {
  if (!hudOn(S)) return { on: 0 };
  if (S.menu) return { on: 1, test: 'iffcc', cur: S.menu.cur, menu: menuPicture(S), trim: 0 };
  if (S.sw.iffcc === 'test') return { on: 1, test: S.bit === 'off' ? 'ask' : S.bit, cur: S.cur, trim: S.bit === 'run' && S.tm.bit.t > 14 && S.tm.bit.t < 26 ? 1 : 0 };
  const a = S.air, w = steer(S), k = seeker(S), reach = S.pro ? dlz(S) : null, go = w.nm && a.tas > 60 ? w.nm / a.tas * 3600 : 0, gamma = S.tac.path ?? (a.ias < 60 ? 0 : Math.atan2(a.vs, a.tas * 101.27) * 180 / Math.PI), p = S.mode === 'guns' || S.pro && S.mode === 'ccip' ? pipper(S) : null, L = S.pro ? leftWords(S) : null, none = p && p.none && S.mode === 'guns' && computes(S);
  return { on: 1, test: '', mode: S.mode, title: S.t - S.modeAt < TITLE ? 1 : 0, soi: S.soi === 'hud' ? 1 : 0, pad: S.pad ? `[${S.pad}_]` : '', spi: S.spi, las: !ground(S) ? 1 : !laserReady(S) ? 0 : S.fires && S.t % .5 > .25 ? 0 : 1, beam: !S.tgp || S.tgp.beam === 'LSR' ? 'L' : { IR: 'P', BTH: 'B' }[S.tgp.beam],
    ias: Math.round(a.ias), alt: Math.max(0, Math.round(a.alt / 10) * 10), hdg: r1(((a.hdg % 360) + 360) % 360), bank: r1(a.bank), fpa: r2(gamma), tvy: r2((gamma - a.pitch) / Math.max(.4, Math.cos(a.bank * Math.PI / 180))), g: a.g.toFixed(1),
    tvv: aligned(S) ? 1 : 0, radAlt: radAltOn(S) ? String(Math.round(radAlt(S) / 10) * 10) : 'XXXX',
    wp: w.n + '/' + (w.n ? w.name : 'INIT POS'), nm: S.strike ? w.nm.toFixed(1) : w.nm, brg: w.brg, ttg: go ? hms(go) : ':--:--', tot: S.tac.tot ? late(S.t + go - S.tac.tot) : S.pts ? '' : '-' + daytime(28800 + S.t + go), time: time(S), q: quality(S),
    arm: { arm: 'ARM', safe: 'SAFE', train: 'TRAIN' }[S.sw.masterArm], rounds: roundsShown(S), ammo: S.iff.ammo, land: ground(S) ? 1 : 0, reticle: S.reticle, slant: p && !none ? r1(p.far) : 0, pac: pac(S),
    prof: S.prof, wpn: S.wpn, left: S.nines, pip: p && !none ? { x: r2(p.x), y: r2(p.y), far: r2(p.far) } : null, none: none ? 1 : 0, low: p && !none && S.reticle === 'ccip' ? r2n(lowCue(S)) : null,
    bomb: S.pro ? sight(S) : null, rels: S.pro ? ccrpSight(S) : null, dlz: reach, ...(S.strike ? sensorMarks(S) : {}), rel: reach ? reach.in ? 'MAN REL' : '' : L ? L.rel : '', pro: L ? L.name : '', sta: L ? L.sta : '',
    spot: S.strike && w.n ? spotOf(S) : null,
    seek: k && { x: r2(k.x), y: r2(k.y), state: k.state, wide: k.wide }, amil: amilOf(S), funnel: funnelOf(S), arc: S.mode === 'aa' ? ARC[S.prof] || null : null };
}
const spotOf = S => { const g = onGlass(S, wayPoint(S)); return g && { x: r2(g.x), y: r2(g.y) }; };
const BIT = { ask: 'ENGAGE PREFLIGHT BIT, YES', run: 'PREFLIGHT BIT, TESTING', done: 'NO FAILURES FOUND, EXIT', out: 'test menu closed' };
export function hudSays(S) {
  const d = hudPicture(S);
  if (!d.on) return 'dark';
  if (S.menu) return menuSays(S);
  if (d.test) return d.test === 'menu' ? 'GROUND BIT, ' + MENU[d.cur] : BIT[d.test];
  return [MODE[d.mode], d.soi ? 'the HUD is SOI' : '', S.pad ? 'typed ' + S.pad : '', S.pro && d.mode !== 'guns' ? [d.rel, d.pro, d.sta && 'station ' + d.sta, d.bomb && bombSays(d.bomb), d.rels && relSays(d.rels), d.dlz && bracketSays(d.dlz)].filter(Boolean).join(', ') : '', d.mode === 'guns' ? `${d.none ? 'CCIP INVALID' : `${RETICLE[d.reticle]}, ${d.slant.toFixed(1)} nm`}, ${d.rounds} rounds${d.pac ? ', PAC-' + d.pac : ''}` : '',
    d.mode === 'aa' ? `${d.prof}, ${d.rounds} rounds` + (d.seek ? { caged: ', seeker caged', search: ', low growl', lock: ', high tone, locked' }[d.seek.state] + (S.nine.hot ? ', high tone' : '') : '') : '', S.strike && S.pro ? 'the SPI is ' + d.spi : '', S.pts ? 'steerpoint ' + d.wp : '', d.tdc && !d.tdc.off ? 'the TDC is on the ground' : '', d.arm, d.ias + ' kt', d.alt + ' ft'].filter(Boolean).join(', ');
}
const relSays = m => `ring${m.side ? `, the line is to the ${m.side > 0 ? 'right' : 'left'} of it` : ' on the line'}${m.cue ? `, solution cue ${m.cue.s ? m.cue.s + ' s' : 'at the top'}` : ''}, time of fall ${m.tof} s`;
const bombSays = b => b.rkt && b.ring && b.ring.y < -15 ? 'the ring hangs under the glass' : !b.ring ? b.line ? 'dashed line, the ring is below the glass' : 'the ring is below the glass' : (b.dash ? 'dashed ring' : 'ring') + (b.low ? ' with an X' : '') + (b.miles ? `, ${b.miles.toFixed(1)} nm` : '') + (b.left ? `, ${b.left} s` : '') + (b.cue ? `, solution cue ${b.cue.s} s` : '') + (b.tof !== null ? `, time of fall ${b.tof} s` : '');
/* The precision attitude correction holds the nose still: it wants all of these, and the trigger. 1 at the first detent, 2 while it fires */
export const pac = S => S.sw.gunPac !== 'arm' || S.sw.eac !== 'arm' || C.pitchSas(S) || C.yawSas(S) || S.mode !== 'guns' || !ac(S) ? 0 : S.sw.trigger === 'second' || S.tac.burst > 0 ? 2 : S.sw.trigger === 'first' ? 1 : 0;

/* An MFCD has to have come up before a button on it does anything: the switch that is missing, power first, or the screen itself to be looked at till then, in the photo the drill is worked from */
export const screen = (S, side) => noAc(S) || (!on(S, 'cicu') ? 'cicu' : S.sw['mfcd' + side] === 'off' ? 'mfcd' + side : S.tm.cicu.ok ? '' : here(S, `mfcd${side}G`));
export const navNeeds = S => !on(S, 'cduPwr') ? 'cduPwr' : !on(S, 'egiPwr') ? 'egiPwr' : !S.tm.align.ok ? 'mfcdRG' : S.rPage !== 'cdu' ? 'osbCdu' : '';

/* ---------------- the caution panel ----------------
   as it stands, a row at a time: the lamp, its words, and when it is lit (never, but for the lamp test, without) */
const down = S => S.gear === 1;
const C = {
  engStart: S => SIDES.some(k => S.sw['throttle' + k] !== 'off' && cranking(S, k)),
  hydLoL: S => S.hyd.l < 1000, hydLoR: S => S.hyd.r < 1000,
  gunUnsafe: gunReady,
  skid: S => S.gear > 0 && S.sw.antiSkid === 'off',
  oxyLow: S => inst(S) && S.lox <= .5,
  seatNot: S => S.sw.seatArm === 'locked',
  pitchSas: S => S.sw.pitchSasL === 'off' || S.sw.pitchSasR === 'off', yawSas: S => S.sw.yawSasL === 'off' || S.sw.yawSasR === 'off',
  hotL: S => S.eng.L.egt > 880, hotR: S => S.eng.R.egt > 880,
  oilLoL: S => S.eng.L.oil < 27.5, oilLoR: S => S.eng.R.oil < 27.5,
  cicuC: S => !on(S, 'cicu') || !ac(S),
  gcas: S => !on(S, 'iffcc') || S.sw.rdrAltm !== 'norm' || !ac(S), laste: S => !on(S, 'iffcc') || !ac(S),
  mainL: S => !pump(S, 'MainL'), mainR: S => !pump(S, 'MainR'), wingL: S => !pump(S, 'WingL'), wingR: S => !pump(S, 'WingR'),
  hars: S => !ac(S), stall: S => !ac(S), convL: S => !ac(S), convR: S => !ac(S), cadc: S => !ac(S),
  lowL: S => S.fuel < 1000, lowR: S => S.fuel < 1000,
  eacC: S => S.sw.eac === 'off',
  fpL: S => !(S.eng.L.lit || S.apu.rpm > 50 || pump(S, 'MainL') || pump(S, 'WingL')), fpR: S => !(S.eng.R.lit || pump(S, 'MainR') || pump(S, 'WingR')),
  navC: S => !aligned(S) || !cduOn(S),
  genL: S => !S.eng.L.gen, genR: S => !S.eng.R.gen,
  instInv: S => !inst(S),
};
export const PANEL = [
  ['engStart', 'ENG START|CYCLE'], ['hydLoL', 'L-HYD|PRESS'], ['hydLoR', 'R-HYD|PRESS'], ['gunUnsafe', 'GUN|UNSAFE'],
  ['skid', 'ANTI-|SKID'], ['resL', 'L-HYD|RES'], ['resR', 'R-HYD|RES'], ['oxyLow', 'OXY|LOW'],
  ['elevDis', 'ELEV|DISENG'], ['spare1', '\u2014'], ['seatNot', 'SEAT NOT|ARMED'], ['bleedLk', 'BLEED AIR|LEAK'],
  ['ailDis', 'AIL|DISENG'], ['tabL', 'L-AIL|TAB'], ['tabR', 'R-AIL|TAB'], ['svcAir', 'SERVICE AIR|HOT'],
  ['pitchSas', 'PITCH|SAS'], ['hotL', 'L-ENG|HOT'], ['hotR', 'R-ENG|HOT'], ['wsHot', 'WINDSHIELD|HOT'],
  ['yawSas', 'YAW|SAS'], ['oilLoL', 'L-ENG|OIL PRESS'], ['oilLoR', 'R-ENG|OIL PRESS'], ['cicuC', 'CICU'],
  ['gcas', 'GCAS'], ['mainL', 'L-MAIN|PUMP'], ['mainR', 'R-MAIN|PUMP'], ['spare2', '\u2014'],
  ['laste', 'LASTE'], ['wingL', 'L-WING|PUMP'], ['wingR', 'R-WING|PUMP'], ['hars', 'HARS'],
  ['mode4', 'IFF|MODE-4'], ['lowL', 'L-MAIN|FUEL LOW'], ['lowR', 'R-MAIN|FUEL LOW'], ['uneq', 'L-R TKS|UNEQUAL'],
  ['eacC', 'EAC'], ['fpL', 'L-FUEL|PRESS'], ['fpR', 'R-FUEL|PRESS'], ['navC', 'NAV'],
  ['stall', 'STALL|SYS'], ['convL', 'L-CONV'], ['convR', 'R-CONV'], ['cadc', 'CADC'],
  ['apuGenC', 'APU|GEN'], ['genL', 'L-GEN'], ['genR', 'R-GEN'], ['instInv', 'INST|INV'],
];
const never = () => false, CAPTIONS = Object.fromEntries(PANEL.map(([k]) => [k, C[k] || never]));
export const litCaptions = S => PANEL.filter(([k]) => S.caution[k]);
/* the panel in words, for its label */
export const panelSays = S => { const l = litCaptions(S); return !l.length ? 'all dark' : l.length === PANEL.length ? 'every caption lit (test)' : l.map(([, w]) => w.replace(/-\|/, '-').replace(/\|/, ' ')).join(', '); };
/* The last check of the start wants it dark. Which switch would put out what is lit? */
const CURE = { seatNot: ['seatArm'], skid: ['antiSkid'], eacC: ['eac'], gcas: ['iffcc', 'rdrAltm'], laste: ['iffcc'], cicuC: ['cicu'] };
const RIGHT = { seatArm: 'armed', antiSkid: 'on', eac: 'arm', iffcc: 'on', rdrAltm: 'norm', cicu: 'on' };
export const cure = S => {
  for (const [k, ids] of Object.entries(CURE)) if (S.caution[k]) { const id = ids.find(i => S.sw[i] !== RIGHT[i]); if (id) return id; }
  return S.caution.navC && S.tm.align.ok && !S.navSel ? S.rPage === 'cdu' ? 'osbNav' : 'osbCdu' : '';
};

const engine = k => ({
  key: k,
  crank: S => cranking(S, k),
  /* MOTOR only blows the engine through. It does not put out one that runs */
  fuel: S => S.sw['throttle' + k] !== 'off' && (S.sw['engOper' + k] !== 'motor' || S.eng[k].lit),
  lever: S => ({ mid: .6, max: 1 })[S.sw['throttle' + k]] || 0,
  motor: 25, lightMin: 15, spool: 13, idle: 56, mil: 98, toIdle: 32, genAt: 53,
  egt: [930, 500, 820], ff: [500, 3400], oil: 62,
});
const lit = f => S => lampTest(S) || S.power && !!f(S);
/* the indexer works only with the nose gear down. The circle is on speed, about 20 units */
const indexer = f => lit(S => down(S) && S.air.ias > 50 && f(S.air.aoa));

export const sys = makeSystems({
  power: S => S.sw.battSw === 'pwr' || ac(S),
  fuel: 10800,
  air: { units: true, hdg: 30 },
  engines: [engine('L'), engine('R')],
  genOn: (S, k) => S.sw['acGen' + k] === 'pwr',
  timers: {
    align: { need: 240, run: S => cduOn(S) && on(S, 'egiPwr'), clear: S => !on(S, 'egiPwr') },
    cdu: { need: 6, run: cduOn, clear: S => !cduOn(S) },
    cicu: { need: S => ground(S) ? 8 : 40, run: S => ac(S) && on(S, 'cicu'), clear: S => !on(S, 'cicu') || !ac(S) },
    load: { need: 15, run: S => S.loading && S.tm.cicu.ok, clear: S => !S.loading },
    bit: { need: 60, run: S => S.bit === 'run' && S.sw.iffcc === 'test' && ac(S), clear: S => S.bit === 'ask' },
    disp: { need: 5, run: S => cms(S) && on(S, 'disp'), clear: S => !cms(S) || !on(S, 'disp') },
    mmcb: { need: 3, run: S => S.sw.masterMode === 'held', clear: S => S.sw.masterMode !== 'held' },
    cmsLong: { need: 1, run: S => S.sw.cmsPress === 'held', clear: S => S.sw.cmsPress !== 'held' },
  },
  align: 'align',
  hyd: { l: ['L', 3050], r: ['R', 3100] },
  springs: {
    lampTest: { to: 'out', after: 4 }, oxyTest: { to: 'out', after: 4 }, fuelTest: { to: 'out', after: 4 }, toTrim: { to: 'out', after: 2 },      // held for you
    ufcSel: { to: 'centre', after: 1.6 }, deskSel: { to: 'centre', after: .35 }, ufcData: { to: 'centre', after: .35 }, ufcSteer: { to: 'centre', after: 1.2 }, coolieHat: { to: 'centre', after: 1.2 }, dms: { to: 'centre', after: .5 }, tms: { to: 'centre', after: 1.2 }, chinaHat: { to: 'centre', after: 1.2 }, micSw: { to: 'centre', after: 1.2 }, slew: { to: 'centre', after: 1.6 },
    masterMode: { to: 'released', after: .8, when: S => S.sw.masterMode === 'short' || S.mode === 'aa' || !hudOn(S) },
    cmsHat: { to: 'centre', after: .8 }, cmsPress: { to: 'released', after: .6, when: S => S.sw.cmsPress === 'short' || S.cm.held },
    trigger: { to: S => S.strike && S.tac.leg === 'dive' && pac(S) ? 'first' : 'out', after: 1, when: S => S.sw.trigger === 'second' },
    laser: { to: 'off', after: 1.2, when: S => !!S.tgp && !S.tgp.latch },
    canopySw: { to: 'hold', after: .3, when: S => S.sw.canopySw === 'close' ? S.canopy <= 0 : S.canopy >= 1 },
    speedBrakeSw: { to: 'hold', after: .3, when: S => S.sw.speedBrakeSw === 'extend' && S.brk >= .4 },
  },
  stays: { weaponRelease: S => S.hold },
  /* one press quickly after another counts twice: keypads, and the buttons of the screens that step through values */
  quick: (S, id) => /^([lr]Osb|ufc[0-9C]|cdu[0-9A-DJQTW]|lsk)/.test(id),
  gear: S => S.sw.gearLever === 'down' || S.air.ias < 60 && S.air.alt <= S.air.ground + 5,      // on its wheels the lever does not fold the legs
  gearTime: 7,
  /* worked by the hydraulics, and above 185 kt they come in whatever the lever says */
  flaps: S => S.hyd.l < 1000 && S.hyd.r < 1000 ? S.flaps : S.air.ias >= 185 ? 0 : ({ mvr: .35, dn: 1 })[S.sw.flapLever] || 0,
  lamps: {
    ...Object.fromEntries(Object.entries(CAPTIONS).map(([k, f]) => [k, lit(f)])),
    nSafe: lit(down), lSafe: lit(down), rSafe: lit(down),
    steerLt: lit(S => on(S, 'nws') && down(S)),
    gunReady: lit(gunReady), mlLt: mlLit,
    marker: lampTest,
    canopyUnl: lit(S => S.canopy > 0),
    toTrimLt: lit(S => ac(S) && S.trimmed && S.t - S.did.toTrim < 6),
    aoaSlow: indexer(v => v > 21), aoaOn: indexer(v => v > 18 && v < 22), aoaFast: indexer(v => v < 19),
    navHars: lit(S => navLit(S).includes('hars')), navEgi: lit(egi), navStr: lit(S => navLit(S).includes('strpt')),
    navTisl: lampTest, navAnchr: lampTest, navTcn: lampTest, navIls: lampTest,
  },
  warn: ['genL', 'genR', 'hydLoL', 'hydLoR', 'oilLoL', 'oilLoR', 'hotL', 'hotR', 'mainL', 'mainR', 'wingL', 'wingR', 'fpL', 'fpR', 'instInv', 'cicuC', 'gcas', 'laste', 'navC', 'pitchSas', 'yawSas', 'eacC', 'skid', 'seatNot', 'gunUnsafe', 'oxyLow'],
  /* GUN UNSAFE only says that the gun can fire. In the guide's pictures with the gun armed, the one of this Main Panel among them, MASTER CAUTION is dark */
  master: { on: Object.keys(CAPTIONS).filter(k => k !== 'engStart' && k !== 'gunUnsafe'), reset: 'masterCaution' },

  state: () => ({
    apu: { rpm: 0, egt: 15 }, ladder: true, canopy: 1, brk: 0, lox: 4.8, trimmed: false,
    bit: 'off', cur: 0, sel: 0,                                             // the test menus on the HUD, and the line the cursor is on
    loading: false, loaded: false, navSel: false, cduPage: 'align', lPage: 'dts', rPage: 'dts',
    ...arms(), ...deskState(),
  }),

  on: {
    iffcc(sim, to) {
      const S = sim.S;
      if (ground(S)) { if (to !== 'test') return closeMenu(S); openMenu(S); if (S.pro) mode(S, 'guns'); return; }      // in the air it is another menu, and it puts the HUD back to GUNS: page 236
      if (to === 'test' && S.bit === 'off') S.bit = 'ask';
      if (to === 'on' && S.bit === 'out') S.bit = 'off';                    // the next time at TEST it asks again
    },
    ufcEnt: enter,
    ufcSel: sel,
    osbLoadAll(sim, to) { if (to === 'in' && mfcdPage(sim.S, 'R') === 'dts') sim.S.loading = true; },
    osbCdu(sim, to) {
      const S = sim.S;
      if (to !== 'in' || !['dts', 'cdu'].includes(mfcdPage(S, 'R'))) return;
      if (!S.loading) return sim.emit('Load the cartridge first, with LOAD ALL: it is on the page you are looking at.', 'warn');
      S.rPage = 'cdu';
    },
    osbNav(sim, to) {
      const S = sim.S;
      if (to !== 'in' || mfcdPage(S, 'R') !== 'cdu' || cduPage(S) !== 'align') return;
      if (S.tm.align.ok) S.navSel = true; else sim.emit('Not aligned yet: wait for T= 4.0 0.8.', 'warn');
    },
    ...deskHands({ ufcEnt: enter, ufcSel: sel, data: menuData, coolieLeft(sim) { const S = sim.S; if (mfcdLit(S, 'L')) S.lPage = { tad: 'dsms', dsms: 'stat', stat: 'tad' }[S.lPage] || 'tad'; } }),      // one page on
    osbTad: page('tad'), osbDsms: page('dsms'),
    osbAim9(sim, to) {
      const S = sim.S;
      if (to !== 'in' || !mfcdLit(S, 'L') || !S.tm.cicu.ok) return;
      if (S.lPage !== 'dsms') return sim.emit('That button belongs to station 11 only on the DSMS page.', 'warn');
      S.wpn = 'AIM-9';
    },
    cduPwr(sim, to) { if (to === 'off') sim.S.cduPage = 'align'; },
    toTrim(sim, to) { if (to === 'in') sim.S.trimmed = ac(sim.S); },
    masterMode(sim, to) { const S = sim.S; if (to === 'short' && hudOn(S)) mode(S, S.mode === 'aa' ? S.ground : ROUND(S)[(ROUND(S).indexOf(S.mode) + 1) % ROUND(S).length]); },
    ...hands,
  },

  tick(sim, dt, real) {
    const S = sim.S, A = S.apu;
    /* the hydraulic pumps take hold only as an engine nears idle: L-HYD PRESS and R-HYD PRESS go out just before L-GEN and R-GEN */
    for (const k of SIDES) S.hyd[k.toLowerCase()] = Math.min(S.hyd[k.toLowerCase()], 3100 * clamp((S.eng[k].n2 - 36) / 18, 0, 1));
    /* The APU: the battery starts it, the left tanks feed it. It works harder with an engine to turn */
    const run = S.power && S.sw.apuSw === 'start' && (on(S, 'boostMainL') || on(S, 'boostWingL'));
    A.rpm = toward(A.rpm, run ? 100 : 0, (run ? 4.5 : 7) * dt);
    const hot = !run ? 15 + A.rpm * 1.5 : A.rpm < 90 ? 640 : SIDES.some(k => cranking(S, k)) ? 690 : 400;
    A.egt += (hot - A.egt) * Math.min(1, .25 * dt);
    /* the canopy and the speed brakes run for as long as their switch is held */
    if (S.power) S.canopy = toward(S.canopy, S.sw.canopySw === 'close' ? 0 : S.sw.canopySw === 'open' ? 1 : S.canopy, dt / 6);
    if (S.hyd.l > 1000 || S.hyd.r > 1000) S.brk = toward(S.brk, S.sw.speedBrakeSw === 'extend' ? Math.max(.401, S.brk) : S.sw.speedBrakeSw === 'retract' ? 0 : S.brk, .2 * dt);      // the switch lets go at 40 %, also when the clock runs fast
    S.lox = toward(S.lox, S.sw.oxyTest === 'in' && inst(S) ? .2 : 4.8, 2.6 * dt);
    const by = S.sw.ufcSel; if (by !== 'centre' && !S.menu) for (S.sel += real; S.sel > .2; S.sel -= .2) cursor(S, by);        // held, it runs on
    if (S.bit === 'run' && S.tm.bit.ok) S.bit = 'done';
    if (S.tm.load.ok) S.loaded = true;
    if (!S.tm.align.ok) S.navSel = false;
    if (S.tm.mmcb.ok && S.mode !== 'aa' && hudOn(S)) mode(S, 'aa');
    deskTick(sim); combat(sim, dt, real);
  },
  seeker: S => ({ growl: 'growl', high: 'lock' })[tone(S)] || null,
  marks,

  radio: {
    ...calls(),
    ladderUp(sim) { sim.S.ladder = false; sim.emit('Ground crew: ladder stowed.', 'good'); },
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Ground crew: chocks removed.', 'good'); },
    chocksIn(sim) { sim.S.chocks = true; sim.emit('Ground crew: chocks in place.', 'good'); },
  },

  /* found on its wheels or in the air, with all the starting up behind it */
  ready(sim) {
    const S = sim.S;
    Object.assign(S, { ladder: false, canopy: 0, brk: S.sw.speedBrakeSw === 'retract' ? 0 : .4, navSel: true, loading: true, loaded: true, cduPage: 'waypt', lPage: 'tad', rPage: 'cdu' });
    S.apu.rpm = 0; S.apu.egt = 15;
    for (const k of ['mmcb', 'cmsLong', 'bit']) Object.assign(S.tm[k], { t: 0, ok: false });
    scene(S); inStep(S);
  },
  hear: S => ({
    avionics: S.power ? ac(S) ? .4 + ['cicu', 'cduPwr', 'iffcc'].filter(k => S.sw[k] !== 'off').length * .2 : .1 : 0,
    air: !ac(S) ? 0 : S.eng.L.n2 > 50 || S.eng.R.n2 > 50 ? 1 : .5,
    apu: S.apu.rpm / 100, canopy: S.canopy, brake: S.brk / .4,
  }),
  running: {
    battSw: 'pwr', inverter: 'stby', acGenL: 'pwr', acGenR: 'pwr', oxySupply: 'on', fmMode: 'tr', uhfFunc: 'main', arc210: 'tr',
    boostWingL: 'on', boostWingR: 'on', boostMainL: 'on', boostMainR: 'on', throttleL: 'idle', throttleR: 'idle',
    pitotHeat: 'on', cduPwr: 'on', egiPwr: 'on', saiCage: 'uncaged', mfcdL: 'day', mfcdR: 'day', cicu: 'on', jtrs: 'on', iffcc: 'on',
    yawSasL: 'engage', yawSasR: 'engage', pitchSasL: 'engage', pitchSasR: 'engage', steerPt: 'fltplan', cmspMode: 'man', mws: 'on', jmr: 'on', rwr: 'on', disp: 'on',
    nws: 'on', antiSkid: 'on', nmspEgi: 'on', eac: 'arm', rdrAltm: 'norm', seatArm: 'armed', hmcs: 'on',
  },
  flight: { gearLever: 'up', throttleL: 'mid', throttleR: 'mid', nws: 'off', speedBrakeSw: 'retract', cmspMode: 'semi' },
});

function page(name) { return (sim, to) => { const S = sim.S; if (to === 'in' && mfcdLit(S, 'L') && S.tm.cicu.ok) S.lPage = name; }; }
/* the order of the master modes, page 231. In the air there is nothing to bomb, and the two for that are left out */
function ROUND(S) { return ground(S) ? ['nav', 'guns', 'ccip', 'ccrp'] : ['nav', 'guns']; }
function mode(S, to) { if (to !== 'aa') S.ground = to; else if (S.nines) S.wpn = 'AIM-9'; S.mode = to; S.modeAt = S.t; }
function cursor(S, way) { if (S.bit === 'menu') S.cur = clamp(S.cur + (way === 'down' ? 1 : -1), 0, LAST); }
/* ENT takes whatever the cursor stands at */
function enter(sim, to) {
  const S = sim.S;
  if (to !== 'in' || S.sw.iffcc !== 'test' || !hudOn(S)) return;
  if (S.menu) return void menuEnter(sim);
  if (S.bit === 'ask') S.bit = 'run';
  else if (S.bit === 'done') { S.bit = 'menu'; S.cur = 2; }
  else if (S.bit === 'menu' && S.cur === LAST) S.bit = 'out';
  else if (S.bit === 'menu') sim.emit(`That would open ${MENU[S.cur]}. The start-up wants EXIT.`, 'warn');
}
function sel(sim, to) { if (sim.S.menu) return void (hudOn(sim.S) && menuSel(sim, to)); sim.S.sel = 0; if (to !== 'centre') cursor(sim.S, to); }
