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

const on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const SIDES = ['L', 'R'];
const two = n => String(Math.floor(n)).padStart(2, '0');

/* ---------------- where the current comes from ----------------
   The battery lights the captions, and with the inverter the dials and the radios.
   Whatever thinks or draws wants AC, from an engine's generator or the APU's. */
export const ac = S => S.gen || S.sw.apuGen === 'pwr' && S.apu.rpm >= 95;
export const inst = S => S.power && (ac(S) || S.sw.inverter === 'stby');
export const lampTest = S => S.power && S.sw.lampTest === 'in';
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
export const FREQ = { arc: '133.000', uhf: '251.000', uhfCh: '01', fm: '30.000', ils: '108.95', tacan: '000X' };
export const CHAFF = 240, FLARES = 120, PROGRAM = 'A', ROUNDS = 1150;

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
export const steer = S => S.loaded && aligned(S) && S.sw.steerPt === 'fltplan' ? WP1 : { n: 0, name: 'INIT POSIT', ...HOME, el: 1868, brg: 0, nm: 0 };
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
  const w = steer(S);
  return [
    at([1, 'WAYPT'], [9, 'F1'], [14, String(w.n)], [19, quality(S)]), at([14, 'FROM:0']), at([0, '\u00b10'], [w.n ? 17 : 13, w.name + '#']), at([20, 'UNK']),
    at([0, '#EL:' + String(w.el).padStart(4)], [10, '********'], [19, 'DTOT#']), at([1, 'NO CR']), at([0, '#' + w.lat], [21, '?2@']), at([12, 'WND'], [16, '180/'], [20, '000']), at([0, '#' + w.lon], [20, 'L/L~']), at([0, '[|'], [15, ']'], [18, 'P1/2']),
  ];
}

/* ---------------- the two MFCDs ---------------- */
export const mfcdLit = (S, side) => ac(S) && S.sw['mfcd' + side] !== 'off' && on(S, 'cicu');
/* which page: dark, blue while the CICU starts, then dts, stat, cdu, tad, dsms */
export const mfcdPage = (S, side) => !mfcdLit(S, side) ? 'dark' : !S.tm.cicu.ok ? 'blue' : side === 'L' ? S.lPage : S.rPage;
export const STATIONS = [[5, 'MK-82', 'TER', 3], [4, 'MK-82AIR', 'FIXED HI', 3], [3, 'M-151', 'PMI', 21], [2, '', '', 0], [1, 'ALQ131 D', '', 0], [7, 'MK-82', 'TER', 3], [8, 'MK-82AIR', 'FIXED HI', 3], [9, 'M-151', 'PMI', 21], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
/* what the pages show, plain values */
export function mfcdPicture(S, side) {
  const p = mfcdPage(S, side), d = { p, night: S.sw['mfcd' + side] === 'night' ? 1 : 0 };
  if (p === 'dark' || p === 'blue') return d;
  Object.assign(d, { pitch: Math.round(S.air.pitch), bank: Math.round(S.air.bank), fl: Math.max(0, Math.round(S.air.alt / 50) * 5) });
  if (p === 'dts') d.load = S.loaded ? 2 : S.loading ? 1 : 0;
  if (p === 'cdu') d.lines = cduLines(S);
  if (p === 'stat') d.units = [['CICU', 1], ['IFFCC', on(S, 'iffcc')], ['CDU', cduOn(S)], ['EGI', aligned(S)], ['JTRS', on(S, 'jtrs')], ['CMSP', cms(S)], ['HMCS', on(S, 'hmcs')]].map(([n, v]) => [n, v ? 1 : 0]);
  if (p === 'tad') { const w = steer(S); Object.assign(d, { hdg: Math.round(S.air.hdg), wp: w.n, brg: w.brg, soi: 0, gs: Math.round(S.air.tas / 2) * 2 }); }
  if (p === 'dsms') Object.assign(d, { arm: S.sw.masterArm, gun: S.sw.gunPac, rounds: roundsShown(S), wpn: S.wpn, left: 2 - S.shots, mode: S.mode, prof: S.prof, reticle: S.reticle });
  return d;
}
const PAGE = { dark: 'dark', blue: 'blue, starting up', dts: 'DTS UPLOAD page', stat: 'STAT page', cdu: 'CDU page', tad: 'TAD, the moving map', dsms: 'DSMS page' };
export function mfcdSays(S, side) {
  const p = mfcdPage(S, side);
  return PAGE[p] + (p === 'dts' ? S.loaded ? ', all loaded' : S.loading ? ', loading' : ', nothing loaded' : '') + (p === 'cdu' ? cduSays(S).replace(/^/, ', ').replace(/^, dark$/, ', nothing on it') : '')
    + (p === 'dsms' && S.wpn ? `, ${S.wpn} ${S.sw.masterArm === 'arm' ? 'RDY' : 'selected'}` : '');
}
export const cduSays = S => { const p = cduPage(S);
  return p === 'dark' ? 'dark' : p === 'bit' ? 'start-up test' : p === 'waypt' ? `WAYPT, ${steer(S).n} ${steer(S).name}` : on(S, 'egiPwr') ? `ALIGN, T= ${alignT(S).join(' ')}` + (aligned(S) ? ', NAV' : ', GROUND') : 'ALIGN, EGI off'; };

/* ---------------- countermeasures ---------------- */
export const cms = S => ac(S) && S.sw.cmspMode !== 'off';
/* the two lines of the CMSP, four fields each. Five seconds after DISP is on, RDY makes way for what is in the dispensers */
export function cmspLines(S) {
  if (!cms(S)) return null;
  if (on(S, 'disp') && S.tm.disp.ok) return [[String(CHAFF), String(FLARES), '000', PROGRAM], ['CHAF', 'FLAR', 'OTR1', 'PROG']];
  return [['mws', 'jmr', 'rwr', 'disp'].map(k => ({ off: 'OFF', on: 'RDY', menu: 'MENU' })[S.sw[k]]), ['MWS', 'JMR', 'RWR', 'DISP']];
}
/* the CMSC under the glareshield: jammer, missile warner, and program, chaff, mode, flares */
export const cmscWords = S => !cms(S) ? null : { jmr: S.sw.jmr === 'off' ? 'OFF' : 'SBY AIR', mws: S.sw.mws === 'off' ? 'OFF' : 'ACTIVE',
  disp: S.sw.disp === 'off' ? null : { prog: PROGRAM, chaff: String(CHAFF), mode: { stby: 'X', man: 'M', semi: 'S', auto: 'A' }[S.sw.cmspMode], flares: String(FLARES) } };
/* the radar warning scope: `list` of { sym, brg round from the nose, out 0 middle to 1 rim, lock } */
export function rwrPicture(S) {
  if (!cms(S) || S.sw.rwr === 'off') return { on: 0 };
  const b = S.bandit;
  return { on: 1, list: b && !S.tm.hit.ok ? [{ sym: '29', brg: Math.round(b.brg - S.air.hdg), out: .55, lock: 0 }] : [] };
}

/* ---------------- the HUD ---------------- it belongs to the IFFCC: test menus at TEST, the flying picture at ON */
export const hudOn = S => ac(S) && S.sw.iffcc !== 'off';
export const MENU = ['GCAS BIT', 'VMU BIT', 'PREFLIGHT BIT', 'MAINT BIT', 'MANUAL RADAR ALTIMETER SWITCH', 'BIT FAULT DISPLAY', 'EXIT'];
export const LAST = MENU.length - 1;
const RETICLES = ['ccip', 'cross', '4812', 'wind'], PROFILES = ['MIG-29', 'MAN-FXD', 'SU-25', 'AH-64'];
export const MODE = { nav: 'NAV', guns: 'GUNS', aa: 'AIR TO AIR' };
export const RETICLE = { ccip: 'CCIP reticle', cross: 'CCIP cross', 4812: '4/8/12 reticle', wind: '4000 ft cross' };
export const armed = S => S.sw.masterArm === 'arm', gunReady = S => ac(S) && armed(S) && S.sw.gunPac !== 'safe';
const roundsShown = S => Math.max(0, Math.round(S.rounds / 10) * 10);
/* how far the gun has to shoot, in miles, down a 15 degree dive */
export const slant = S => radAlt(S) / Math.sin(15 * Math.PI / 180) / 6076;
/* The Sidewinder's seeker: caged it looks straight ahead, uncaged it searches, and once it sees his heat it stays on him.
   x and y in degrees from the boresight. The tone in your headset goes with it. */
export const tone = S => S.mode !== 'aa' || !S.wpn ? '' : S.tm.lock.ok ? 'high' : S.unc ? 'growl' : '';
export const target = S => S.bandit && !S.tm.hit.ok ? { x: clamp(S.bandit.brg - S.air.hdg, -30, 30), y: .8 } : null;
export function seeker(S) {
  if (S.mode !== 'aa' || !S.wpn) return null;
  const t = target(S);
  if (S.tm.lock.ok && t) return { x: t.x, y: t.y, state: 'lock' };
  return S.unc ? { x: 2.2 * Math.sin(S.t * 1.7), y: .8 + 1.6 * Math.sin(S.t * 2.9), state: 'search' } : { x: 0, y: 0, state: 'caged' };
}
const hms = s => { s = Math.min(35999, Math.round(s)); return `:${two(s / 60)}:${two(s % 60)}`; };
const r1 = v => Math.round(v * 10) / 10;
/* `tot` is how late the jet will be. Nobody has set a time over the target, so it counts from 00:00:00, as in the guide's picture on page 50 */
export function hudPicture(S) {
  if (!hudOn(S)) return { on: 0 };
  if (S.sw.iffcc === 'test') return { on: 1, test: S.bit === 'off' ? 'ask' : S.bit, cur: S.cur, trim: S.bit === 'run' && S.tm.bit.t > 14 && S.tm.bit.t < 26 ? 1 : 0 };
  const a = S.air, w = steer(S), k = seeker(S), t = target(S), go = w.nm && a.tas > 60 ? w.nm / a.tas * 3600 : 0, gamma = a.ias < 60 ? 0 : Math.atan2(a.vs, a.ias * 101) * 180 / Math.PI;
  return { on: 1, test: '', mode: S.mode, title: S.t - S.modeAt < 8 ? 1 : 0, soi: S.soi ? 1 : 0,
    ias: Math.round(a.ias), alt: Math.max(0, Math.round(a.alt / 10) * 10), hdg: r1(((a.hdg % 360) + 360) % 360), pitch: r1(a.pitch), bank: Math.round(a.bank), fpa: r1(gamma), g: a.g.toFixed(1),
    tvv: aligned(S) ? 1 : 0, radAlt: radAltOn(S) ? String(Math.round(radAlt(S) / 10) * 10) : 'XXXX',
    wp: w.n + '/' + (w.n ? w.name : 'INIT POS'), nm: w.nm + 'M/DTS', brg: w.brg, ttg: go ? hms(go) : ':--:--', tot: '-' + daytime(28800 + S.t + go), time: time(S), q: quality(S),
    arm: { arm: 'ARM', safe: 'SAFE', train: 'TRAIN' }[S.sw.masterArm], rounds: roundsShown(S), reticle: S.reticle, slant: S.mode === 'guns' ? r1(Math.min(9.9, slant(S))) : 0, pac: pac(S) ? 1 : 0,
    prof: S.prof, wpn: S.wpn, left: 2 - S.shots, seek: S.mode === 'aa' && k ? { x: r1(k.x), y: r1(k.y), state: k.state } : null, tgt: t && S.mode === 'aa' ? { x: r1(t.x), y: t.y } : null };
}
const BIT = { ask: 'ENGAGE PREFLIGHT BIT, YES', run: 'PREFLIGHT BIT, TESTING', done: 'NO FAILURES FOUND, EXIT', out: 'test menu closed' };
export function hudSays(S) {
  const d = hudPicture(S);
  if (!d.on) return 'dark';
  if (d.test) return d.test === 'menu' ? 'GROUND BIT, ' + MENU[d.cur] : BIT[d.test];
  return [MODE[d.mode], d.soi ? 'the HUD is SOI' : '', d.mode === 'guns' ? `${RETICLE[d.reticle]}, ${d.slant.toFixed(1)} nm, ${d.rounds} rounds` : '',
    d.mode === 'aa' ? d.prof + (d.seek ? { caged: ', seeker caged', search: ', low growl', lock: ', high tone, locked' }[d.seek.state] : '') : d.wpn ? d.prof : '', d.arm, d.ias + ' kt', d.alt + ' ft'].filter(Boolean).join(', ');
}
/* The precision attitude correction holds the nose still: it wants all of these, and the first pull of the trigger */
export const pac = S => S.sw.gunPac === 'arm' && S.sw.eac === 'arm' && !C.pitchSas(S) && !C.yawSas(S) && S.mode === 'guns' && S.sw.trigger !== 'released';
/* the first thing to put right before the gun can be fired, or before the missile can: ids of switches, for `first` in the sheet */
export const gunNeeds = S => !armed(S) ? 'masterArm' : S.sw.gunPac !== 'arm' ? 'gunPac' : S.mode !== 'guns' ? 'masterMode' : '';
export const aimNeeds = S => !armed(S) ? 'masterArm' : S.wpn !== 'AIM-9' ? S.lPage !== 'dsms' ? 'osbDsms' : 'osbAim9' : S.mode !== 'aa' ? 'masterMode' : !S.unc ? 'tms' : !S.slewed ? 'slew' : '';

/* An MFCD has to have come up before a button on it does anything: the switch that is missing, or the screen itself to be looked at till then */
export const screen = (S, side) => !on(S, 'cicu') ? 'cicu' : S.sw['mfcd' + side] === 'off' ? 'mfcd' + side : S.tm.cicu.ok ? '' : `mfcd${side}G`;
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
    cicu: { need: 40, run: S => ac(S) && on(S, 'cicu'), clear: S => !on(S, 'cicu') || !ac(S) },
    load: { need: 15, run: S => S.loading && S.tm.cicu.ok, clear: S => !S.loading },
    bit: { need: 60, run: S => S.bit === 'run' && S.sw.iffcc === 'test' && ac(S), clear: S => S.bit === 'ask' },
    disp: { need: 5, run: S => cms(S) && on(S, 'disp'), clear: S => !cms(S) || !on(S, 'disp') },
    mmcb: { need: 3, run: S => S.sw.masterMode === 'held', clear: S => S.sw.masterMode !== 'held' },
    lock: { need: 5, run: S => S.unc && S.slewed && S.mode === 'aa' && !!target(S) && Math.abs(target(S).x) < 5, clear: S => !S.unc },
    hit: { need: 9, run: S => S.shots > 0 },
  },
  align: 'align',
  hyd: { l: ['L', 3050], r: ['R', 3100] },
  springs: {
    lampTest: { to: 'out', after: 4 }, oxyTest: { to: 'out', after: 4 }, fuelTest: { to: 'out', after: 4 }, toTrim: { to: 'out', after: 2 },      // held for you
    ufcSel: { to: 'centre', after: 1.6 }, coolieHat: { to: 'centre', after: 1.2 }, dms: { to: 'centre', after: 1.2 }, tms: { to: 'centre', after: 1.2 }, slew: { to: 'centre', after: 1.6 },
    masterMode: { to: 'released', after: .8, when: S => S.sw.masterMode === 'short' || S.mode === 'aa' },
    trigger: { to: 'released', after: 1, when: S => S.sw.trigger === 'second' },
    canopySw: { to: 'hold', after: .3, when: S => S.sw.canopySw === 'close' ? S.canopy <= 0 : S.canopy >= 1 },
    speedBrakeSw: { to: 'hold', after: .3, when: S => S.sw.speedBrakeSw === 'extend' && S.brk >= .4 },
  },
  gear: S => S.sw.gearLever === 'down' || S.air.ias < 60 && S.air.alt <= S.air.ground + 5,      // on its wheels the lever does not fold the legs
  gearTime: 7,
  /* worked by the hydraulics, and above 185 kt they come in whatever the lever says */
  flaps: S => S.hyd.l < 1000 && S.hyd.r < 1000 ? S.flaps : S.air.ias >= 185 ? 0 : ({ mvr: .35, dn: 1 })[S.sw.flapLever] || 0,
  lamps: {
    ...Object.fromEntries(Object.entries(CAPTIONS).map(([k, f]) => [k, lit(f)])),
    nSafe: lit(down), lSafe: lit(down), rSafe: lit(down),
    steerLt: lit(S => on(S, 'nws') && down(S)),
    gunReady: lit(gunReady),
    marker: lampTest,
    canopyUnl: lit(S => S.canopy > 0),
    toTrimLt: lit(S => ac(S) && S.trimmed && S.t - S.did.toTrim < 6),
    aoaSlow: indexer(v => v > 21), aoaOn: indexer(v => v > 18 && v < 22), aoaFast: indexer(v => v < 19),
    navHars: lit(S => navLit(S).includes('hars')), navEgi: lit(egi), navStr: lit(S => navLit(S).includes('strpt')),
    navTisl: lampTest, navAnchr: lampTest, navTcn: lampTest, navIls: lampTest,
  },
  warn: ['genL', 'genR', 'hydLoL', 'hydLoR', 'oilLoL', 'oilLoR', 'hotL', 'hotR', 'mainL', 'mainR', 'wingL', 'wingR', 'fpL', 'fpR', 'instInv', 'cicuC', 'gcas', 'laste', 'navC', 'pitchSas', 'yawSas', 'eacC', 'skid', 'seatNot', 'gunUnsafe', 'oxyLow'],
  master: { on: Object.keys(CAPTIONS).filter(k => k !== 'engStart'), reset: 'masterCaution' },

  state: () => ({
    apu: { rpm: 0, egt: 15 }, ladder: true, canopy: 1, brk: 0, lox: 4.8, trimmed: false,
    bit: 'off', cur: 0, sel: 0,                                             // the test menus on the HUD, and the line the cursor is on
    loading: false, loaded: false, navSel: false, cduPage: 'align', lPage: 'dts', rPage: 'dts',
    mode: 'nav', ground: 'nav', modeAt: -99, soi: false, reticle: 'wind', prof: PROFILES[0], wpn: '', unc: false, slewed: false, shots: 0, rounds: ROUNDS, bursts: 0, bandit: null, sang: '',
  }),

  on: {
    iffcc(sim, to) {
      const S = sim.S;
      if (to === 'test' && S.bit === 'off') S.bit = 'ask';
      if (to === 'on' && S.bit === 'out') S.bit = 'off';                    // the next time at TEST it asks again
    },
    /* ENT takes whatever the cursor stands at */
    ufcEnt(sim, to) {
      const S = sim.S;
      if (to !== 'in' || S.sw.iffcc !== 'test' || !hudOn(S)) return;
      if (S.bit === 'ask') S.bit = 'run';
      else if (S.bit === 'done') { S.bit = 'menu'; S.cur = 2; }
      else if (S.bit === 'menu' && S.cur === LAST) S.bit = 'out';
      else if (S.bit === 'menu') sim.emit(`That would open ${MENU[S.cur]}. The start-up wants EXIT.`, 'warn');
    },
    ufcSel(sim, to) { sim.S.sel = 0; if (to !== 'centre') cursor(sim.S, to); },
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
    osbTad: page('tad'), osbDsms: page('dsms'),
    osbAim9(sim, to) {
      const S = sim.S;
      if (to !== 'in' || !mfcdLit(S, 'L') || !S.tm.cicu.ok) return;
      if (S.lPage !== 'dsms') return sim.emit('That button belongs to station 11 only on the DSMS page.', 'warn');
      S.wpn = 'AIM-9';
    },
    cduPwr(sim, to) { if (to === 'off') sim.S.cduPage = 'align'; },
    toTrim(sim, to) { if (to === 'in') sim.S.trimmed = ac(sim.S); },
    coolieHat(sim, to) {
      const S = sim.S;
      if (to === 'up' && hudOn(S)) S.soi = true;
      if (to === 'left' && mfcdLit(S, 'L')) S.lPage = { tad: 'dsms', dsms: 'stat', stat: 'tad' }[S.lPage] || 'tad';       // one page on
    },
    masterMode(sim, to) { const S = sim.S; if (to === 'short' && hudOn(S)) mode(S, S.mode === 'aa' ? S.ground : S.mode === 'nav' ? 'guns' : 'nav'); },              // the two bombing modes are left out
    /* it works on the HUD only when the HUD is the sensor of interest */
    dms(sim, to) {
      const S = sim.S, by = to === 'right' ? 1 : -1;
      if (to === 'centre') return;
      if (!S.soi) return sim.emit('The HUD is not the sensor of interest: Coolie hat up first.', 'warn');
      if (S.mode === 'guns') S.reticle = RETICLES[(RETICLES.indexOf(S.reticle) + by + RETICLES.length) % RETICLES.length];
      else S.prof = PROFILES[(PROFILES.indexOf(S.prof) + by + PROFILES.length) % PROFILES.length];
    },
    tms(sim, to) {
      const S = sim.S;
      if (to === 'aft') { S.unc = S.slewed = false; return; }
      if (to !== 'forward') return;
      if (S.mode !== 'aa' || !S.wpn) return sim.emit('Nothing to uncage: the HUD has to be in AIR TO AIR with the missile selected.', 'warn');
      S.unc = true;
    },
    slew(sim, to) { if (to === 'slew' && sim.S.unc) sim.S.slewed = true; },
    trigger(sim, to) {
      const S = sim.S;
      if (to === 'first' && S.mode === 'guns' && gunReady(S) && !pac(S)) sim.emit('No attitude correction: it wants EAC at ARM and all four SAS switches engaged.', 'warn');
      if (to !== 'second') return;
      if (!gunReady(S)) return sim.emit('The gun stays silent: MASTER ARM and GUN PAC have to be at ARM.', 'warn');
      if (S.mode !== 'guns') return sim.emit('The HUD is not in GUNS.', 'warn');
      S.bursts++; sim.emit('Brrrt.', 'good');
    },
    weaponRelease(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (!armed(S)) return sim.emit('Nothing leaves the rail: MASTER ARM is not at ARM.', 'warn');
      if (S.mode !== 'aa' || S.wpn !== 'AIM-9') return sim.emit('No missile selected for the HUD.', 'warn');
      if (!S.tm.lock.ok) return sim.emit('The seeker does not have him: wait for the high tone.', 'warn');
      if (S.shots < 2) { S.shots++; sim.emit('Fox two.', 'good'); }
    },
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
    if (S.sw.ufcSel !== 'centre') for (S.sel += real; S.sel > .2; S.sel -= .2) cursor(S, S.sw.ufcSel);        // held, it runs on
    if (S.bit === 'run' && S.tm.bit.ok) S.bit = 'done';
    if (S.tm.load.ok) S.loaded = true;
    if (!S.tm.align.ok) S.navSel = false;
    if (S.tm.mmcb.ok && S.mode !== 'aa' && hudOn(S)) mode(S, 'aa');
    if (S.mode !== 'aa') S.unc = S.slewed = false;
    if (S.sw.trigger === 'second' && gunReady(S) && S.mode === 'guns') S.rounds = Math.max(0, S.rounds - 68 * real);
    /* somebody to shoot at, once the jet is up where he flies */
    if (!S.bandit && S.air.alt > 8000 && S.air.ias > 200) S.bandit = { brg: Math.round(S.air.hdg) + 20 };
    const sings = tone(S);
    if (sings !== S.sang) { S.sang = sings; if (sings === 'growl') sim.emit('Low growl: the seeker is looking.', 'good'); if (sings === 'high') sim.emit('High tone: it has him.', 'good'); }
  },

  radio: {
    ladderUp(sim) { sim.S.ladder = false; sim.emit('Ground crew: ladder stowed.', 'good'); },
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Ground crew: chocks removed.', 'good'); },
    chocksIn(sim) { sim.S.chocks = true; sim.emit('Ground crew: chocks in place.', 'good'); },
  },

  /* found on its wheels or in the air, with all the starting up behind it */
  ready(sim) {
    const S = sim.S;
    Object.assign(S, { ladder: false, canopy: 0, brk: S.sw.speedBrakeSw === 'retract' ? 0 : .4, navSel: true, loading: true, loaded: true, cduPage: 'waypt', lPage: 'tad', rPage: 'cdu' });
    S.apu.rpm = 0; S.apu.egt = 15;
    for (const k of ['mmcb', 'lock', 'hit', 'bit']) Object.assign(S.tm[k], { t: 0, ok: false });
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
function mode(S, to) { if (to !== 'aa') S.ground = to; S.mode = to; S.modeAt = S.t; }
function cursor(S, way) { if (S.bit === 'menu') S.cur = clamp(S.cur + (way === 'down' ? 1 : -1), 0, LAST); }
