/* ============================================================
   JF-17 THUNDER · SYSTEMS
   What each switch does. There is no APU and no ground cart: the battery wakes the warning panel, two
   mission computers (WMMC) give their pictures to three displays, the HUD and the up-front panel, and a
   little turbo starter turns the RD-93. At 10 % N2 the fuel comes in by itself, at 60 % the pump and both
   generators take over and the captions go out. Then the jet has to be told where it stands, key by key.
   Figures, and which light is on when, are from Chuck's JF-17 guide: its pictures on pages 21 to 28, 38 to
   44, 83 to 123, 141 to 150, 365 to 372 and 421 to 423 show the cockpit at every stage. Fuel is in pounds.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';
import { fightState } from '../kit/fight.js';
import * as fight from './combat.js';
import { E, IDLE, DRY, INSIDE, LETS_GO, LIGHT, LINE, WAY, acOn, airborne, aligned, alpha, attOk, baro, blink, dcOn, dead, ecsOn, feet, fuelPicture, heading, height, hudOn, insOn, leans, lineUp, n2, navOk, off180, on, on360, onWheels, picturesNeed, pump, QNH, r1, radarOn, smsOn, source, standing, t4, thin, three, toward, two, ufcpOn, wmmc } from './power.js';
export * from './power.js';
export * from './combat.js';

const pressed = f => (sim, to) => { if (to === 'in') f(sim, sim.S); };

/* ---------------- numbers that several pictures share ---------------- one place for each */
export const FIELD = 153, STAND = 229, RUNWAY = 254;                          // feet above the sea, true heading of the stand (page 89), and of runway 25 (113)
export const SPOT = { lat: '4210083', lon: '04228111', alt: '00153', hdg: '229', ch: '199' };      // the kneeboard on page 89: 42°10'08.3" N, 042°28'11.1" E

/* where each checklist finds the jet: fuel, the page of the kneeboard, how far the next point is, and what is selected */
const SCENE = { to: { kb: 2, fuel: 4980, wpd: 26, wpb: 262 }, lnd: { kb: 3, fuel: 2140, wpd: 1.2, wpb: 254 }, pl5: { kb: 4, fuel: 3620, wpd: 41, wpb: 20 }, sd10: { kb: 5, fuel: 4210, wpd: 58, wpb: 310 }, maddog: { kb: 5, fuel: 4310, wpd: 44, wpb: 350 }, defend: { kb: 7, fuel: 4050, wpd: 33, wpb: 338 }, lcos: { kb: 6, fuel: 3950, wpd: 37, wpb: 40 }, ss: { kb: 6, fuel: 3950, wpd: 37, wpb: 40 }, shut: { kb: 1, fuel: 1830, wpd: .2, wpb: 254 } };

/* kt a second at most, on the wheels: at idle it only rolls to the runway */
const push = S => S.sw.toeBrakes === 'held' || S.sw.parkBrake === 'park' ? 0 : S.sw.throttle === 'ab' ? 99 : S.sw.throttle === 'mil' ? 7 : S.sw.throttle === 'p90' ? 6 : S.sw.throttle === 'p80' ? 4 : S.air.ias < 20 ? 2 : 0;
export const noseUp = S => onWheels(S) && S.air.ias >= 60 && S.air.pitch > 3;

/* ============================================================
   THE UP-FRONT PANEL
   Four lines of eight letters. A line is opened with the arrow beside it, takes the figures, and is closed with the same arrow.
   ============================================================ */
const ARROW = { lat: 'ufcpL2', lon: 'ufcpL3', alt: 'ufcpR4', ch: 'ufcpR4' }, LINE_OF = { ufcpL2: 'lat', ufcpL3: 'lon', ufcpR4: 'alt' };
const SHOWN = { lat: ['000000 N', '421008 N'], lon: ['0000000E', '0422811E'], alt: ['+  00000', '+  00153'] };
const CURSOR = '\u2588';
/* an open line has a dash for every figure still to come. Position fills from the left, height and channel push in from the right (pages 89 and 90) */
const fromRight = (S, n) => ('-'.repeat(n) + S.typed + (S.typed.length < n ? CURSOR : '')).slice(-n);
const open = (S, f) => S.edit === f ? f === 'alt' ? '+  ' + fromRight(S, 5) : f === 'ch' ? '.    ' + fromRight(S, 3) : (S.typed + CURSOR).slice(0, 8).padEnd(8, '-') : SHOWN[f]?.[S.pos[f] ? 1 : 0] ?? '.    ' + S.ch;
export function lines(S) {
  if (!ufcpOn(S)) return ['', '', '', ''];
  if (!S.tm.ufBit.ok) return S.tm.ufBit.t < 1 ? ['', 'BIT:   9', '', ''] : ['DCSJF-17', 'BIT:   ' + clamp(Math.ceil(9 - S.tm.ufBit.t), 0, 9), 'BY  DEKA', 'IRONWORK'];
  const link = S.ch === '199';
  return { main: ['FP-A  ' + two(S.wp), 'CAS AUTO', '', '001  ' + S.ch], dst: ['DST   00', open(S, 'lat'), open(S, 'lon'), open(S, 'alt')], hns: ['HNS', S.hns ? 'INS+GPS' : 'INS', '', ''],
    com2: [link ? 'DATA' : 'PLN  EMG', link ? 'TDMA' : 'RT   SQ+', (S.net ? 'NES' : 'NE-') + (S.mast ? ' MAST' : ' SLAV'), open(S, 'ch')],
    int: ['INT    .', 'M1-  M2-', 'M3A- M6' + (S.iff.int ? '+' : '-'), '    CODE'], trs: ['.    TRS', 'M1-  M2-', 'M3A- M6' + (S.iff.trs ? '+' : '-'), 'MC- CODE'] }[S.uf];
}
export const ufcpPicture = S => ({ on: ufcpOn(S) ? 1 : 0, l: lines(S), hns: ufcpOn(S) && S.hns ? 1 : 0 });
export const ufcpSays = S => !ufcpOn(S) ? 'dark' : lines(S).filter(Boolean).map(t => t.replace(/ +/g, ' ').replace(CURSOR, '_')).join(' / ') + (S.hns ? ', HNS lit' : '');
const spelled = f => ({ lat: '42 10 08 3', lon: '042 28 11 1', alt: '00153', ch: '199' })[f];
const ELSE = { 1: 'PFL lists what is broken. Nothing is.', 2: 'VRC is for the video recorder. Not today.', 3: 'Nothing is asking for a figure now.', 5: 'TOT is the time over a target. Not today.', 6: 'TOD is the date and the time. Not today.', 7: 'FUL sets the bingo fuel. Not today.', 9: 'Nothing is asking for a figure now.', 0: 'Nothing is asking for a figure now.' };
/* a key of the panel */
function key(sim, id) {
  const S = sim.S, say = t => sim.emit(t, 'warn');
  if (!ufcpOn(S)) return say(!S.power ? 'No power.' : !wmmc(S) ? 'The panel is dark: it waits for WMMC1 and WMMC2.' : 'The panel is dark: UFCP BRT is all the way down.');
  if (!S.tm.ufBit.ok) return say('It is still testing itself.');
  const d = /^ufcp(\d)$/.exec(id)?.[1], f = S.edit;
  if (f && d !== undefined) {
    const goal = SPOT[f];
    if (S.typed === goal) return say('That is all of it. Now the arrow, and it is in.');
    if (goal[S.typed.length] !== d) return say(`Not that one. It goes ${spelled(f)}, and next is the ${goal[S.typed.length]}.`);
    S.typed += d; return;
  }
  if (f && id === ARROW[f]) {
    if (S.typed !== SPOT[f]) return say(S.typed ? `Not yet: there is more of it, ${spelled(f)}.` : 'The line is open. Type the figures first.');
    if (f === 'ch') S.ch = SPOT.ch; else S.pos[f] = true;
    S.edit = S.typed = ''; return;
  }
  S.edit = S.typed = '';                                                      // any other key lets go of the line
  if (id === 'ufcpRtn') S.uf = 'main';
  else if (id === 'ufcpHns') S.uf = 'hns';
  else if (d === '4') S.uf = 'dst';
  else if (d === '8') S.uf = 'int';
  else if (d !== undefined) say(ELSE[d]);
  else if (S.uf === 'main') { if (id === 'ufcpR4') S.uf = 'com2'; else say('That one is right as it is.'); }
  else if (S.uf === 'dst') { if (LINE_OF[id]) S.edit = LINE_OF[id]; else say(id === 'ufcpR3' ? 'That would make it west. E is right.' : 'Channel 00 is the right one.'); }
  else if (S.uf === 'hns') { if (id === 'ufcpL2') { if (S.hns) say('It says INS+GPS already.'); S.hns = true; } else say('Only the arrow left of INS does something here.'); }
  else if (S.uf === 'com2') { if (id === 'ufcpR4') S.edit = 'ch'; else if (id === 'ufcpR3') S.mast = true; else if (id === 'ufcpL3') S.net = true; else say('That one is right as it is.'); }
  else if (id === 'ufcpR1') S.uf = S.uf === 'int' ? 'trs' : 'int';
  else if (id === 'ufcpR3') S.iff[S.uf] = true;
  else say(id === 'ufcpR4' ? 'The code pages only matter when you meet another JF-17. Not today.' : 'Mode 6 is enough: the arrow at the right of M6.');
}

/* ---------------- what is still in the way ---------------- the switch to see to next, or nothing */
export const ufcpNeeds = S => picturesNeed(S) || (S.sw.ufcpBrt === 'min' ? 'ufcpBrt' : '');
const inIt = (S, f) => f === 'ch' ? S.ch === SPOT.ch : S.pos[f];
/* the next key on the way to a figure: the page, its arrow, the figures, the arrow again */
export function typeNeeds(S, f) {
  if (inIt(S, f)) return '';
  const dark = ufcpNeeds(S), page = f === 'ch' ? 'com2' : 'dst';
  if (dark) return dark;
  if (S.uf !== page) return page === 'dst' ? S.edit ? 'ufcpRtn' : 'ufcp4' : S.uf === 'main' ? 'ufcpR4' : 'ufcpRtn';
  if (S.edit !== f || S.typed === SPOT[f]) return ARROW[f];
  return 'ufcp' + SPOT[f][S.typed.length];
}
/* and to a page: the key that opens it */
export function pageNeeds(S, page) {
  if (S.uf === page) return ufcpNeeds(S);
  const dark = ufcpNeeds(S);
  if (dark) return dark;
  if (page === 'main') return 'ufcpRtn';
  if (page === 'hns') return 'ufcpHns';
  if (page === 'com2') return S.uf === 'main' ? 'ufcpR4' : 'ufcpRtn';
  if (S.edit) return 'ufcpRtn';
  return page === 'dst' ? 'ufcp4' : page === 'trs' && S.uf === 'int' ? 'ufcpR1' : 'ufcp8';
}
export const iffNeeds = (S, page) => S.iff[page] ? '' : pageNeeds(S, page) || 'ufcpR3';
export const linkNeeds = S => S.net && S.mast ? '' : pageNeeds(S, 'com2') || (!S.mast ? 'ufcpR3' : 'ufcpL3');
/* the true heading, on the center display: its button, then the figures beside the screen */
const DIGIT = { osbCenL2: '2', osbCenR4: '9', osbCenR5: '0' }, BESIDE = { 2: 'osbCenL2', 9: 'osbCenR4' };
export const thdgNeeds = S => S.thdg ? '' : picturesNeed(S) || (!on(S, 'aapIns') ? 'aapIns' : !S.tm.insBit.ok ? '' : !S.thEdit ? 'osbCenR5' : BESIDE[SPOT.hdg[S.thTyped.length]]);
export const insNeeds = S => aligned(S) ? '' : dead(S) ? 'battSw' : !on(S, 'aapIns') ? 'aapIns' : !S.tm.insBit.ok ? '' : typeNeeds(S, 'lat') || typeNeeds(S, 'lon') || typeNeeds(S, 'alt') || (!['fast', 'nav'].includes(S.sw.insKnob) ? 'insKnob' : thdgNeeds(S));
/* to get the engine going, and to keep it going */
export function startNeeds(S) {
  if (E(S).lit) return '';
  if (S.sw.battSw !== 'on') return 'battSw';
  if (!on(S, 'engCtrl')) return 'engCtrl';
  if (!on(S, 'startPump')) return 'startPump';
  if (S.sw.startMode !== 'start') return 'startMode';
  if (S.sw.caging !== 'released') return 'caging';
  if (S.sw.throttle !== 'idle') return 'throttle';
  return S.on.start || E(S).started ? '' : 'gndStart';
}
export const startWait = (S, to) => n2(S) >= to || !(S.on.start || E(S).lit) ? '' : n2(S) < 1 ? 'The turbo starter spins up first.' : `N2 ${n2(S).toFixed(0)}\u00a0%.`;
/* for a caption that waits for the engine and its generators */
export const lineNeeds = S => startNeeds(S) || (!on(S, 'acGenSw') ? 'acGenSw' : !on(S, 'dcGenSw') ? 'dcGenSw' : '');
/* what keeps a caption of the warning panel lit before a takeoff */
export const darkNeeds = S => { const L = S.sw; return L.parkBrake === 'park' ? 'parkBrake' : L.toeBrakes !== 'held' ? 'toeBrakes' : L.engCtrl !== 'on' ? 'engCtrl' : L.caging !== 'released' ? 'caging' : L.canopyHandle !== 'lock' ? 'canopyHandle' : L.canopySeal !== 'seal' ? 'canopySeal' : L.seatArm !== 'armed' ? 'seatArm' : L.efcs !== 'auto' ? 'efcs' : L.aaAg !== 'aa' ? 'aaAg' : L.ecsKnob !== 'norm' ? 'ecsKnob' : ['battSw', 'acGenSw', 'dcGenSw', 'startPump'].find(k => L[k] !== 'on') || ''; };
export const canopyNeeds = S => dead(S) ? 'battSw' : '';
export const dtcNeeds = S => S.dtcDone ? '' : picturesNeed(S) || (S.sw.dtc !== 'in' ? 'dtc' : !S.dtcAll ? 'osbLeftU5' : S.copy ? '' : 'osbLeftR5');
export const leftNeeds = S => S.pg.l === 'efis' ? picturesNeed(S) : picturesNeed(S) || (upperLeft(S) === 'menu' ? 'osbLeftL2' : 'osbLeftD3');

/* ============================================================
   THE THREE DISPLAYS
   Each has an upper and a lower page. Two jump by themselves: the left one to DATA - DTC with a cartridge in, and, when the INS
   has tested itself on the ground, left to DST and center to INS, which stays until the INS knows its way (pages 88 and 96).
   ============================================================ */
export const upperLeft = S => S.sw.dtc === 'in' && S.dtcNew && !S.dtcDone && dcOn(S) ? 'dtc' : S.pg.l;
export const upperCenter = S => insOn(S) && S.tm.insBit.ok && !aligned(S) && !airborne(S) ? 'ins' : S.pg.c;      // in the air it cannot align any more, and would hold the page for good
const NORMAL = { nav: { l: 'efis', c: 'rdr', r: 'hsd' }, aa: { l: 'sms', c: 'rdr', r: 'hsd' }, ag: { l: 'sms', c: 'rdr', r: 'hsd' } };
const pagesFor = (S, m) => { Object.assign(S.pg, NORMAL[m], { ll: 'epi1', cl: 'sms', rl: 'afd' }); };
export const epi = S => ({ n2: r1(n2(S)), t4: Math.round(t4(S)), ...fuelPicture(S) });
export function leftPicture(S) {
  if (!wmmc(S)) return { on: 0 };
  const up = upperLeft(S), a = S.air, d = { on: 1, up, low: S.pg.ll };
  if (d.low === 'epi1') d.epi = epi(S);
  if (up === 'efis') d.efis = efis(S);
  if (up === 'dst') d.dst = ['lat', 'lon', 'alt'].map(k => SHOWN[k][S.pos[k] ? 1 : 0].replace(/ /g, ''));
  if (up === 'dtc') d.dtc = { box: S.dtcAll ? 1 : 0, go: S.copy ? 1 : 0, left: S.dtcDone ? 0 : 1, out: S.sw.dtc === 'in' ? 0 : 1 };
  if (up === 'sms' || up === 'cmbt') d.sms = fight.stores(S);
  if (up === 'cmbt') d.oesp = fight.oesp(S);
  return d;
}
const efis = S => { const a = S.air, ok = attOk(S); return { ok: ok ? 1 : 0, src: source(S), align: S.power && on(S, 'shars') && !S.tm.shars.ok && !navOk(S) && blink(S) ? 1 : 0, hdg: heading(S), pitch: ok ? r1(a.pitch) : 0, bank: ok ? r1(a.bank) : 0, aoa: alpha(S).toFixed(1), ias: Math.round(a.ias), mach: a.mach.toFixed(2), alt: Math.round(baro(S)), vs: r1(a.vs / 100), qnh: QNH[S.sw.baroKnob] }; };
export const insMode = S => S.sw.insKnob === 'stby' ? 'STBY' : S.sw.insKnob === 'gc' ? 'GC' : aligned(S) ? S.sw.insKnob === 'nav' ? 'NAV' : blink(S) ? 'FAST' : '' : 'FAST';
export const remain = S => { const t = aligned(S) || !['fast', 'nav'].includes(S.sw.insKnob) ? 0 : S.thdg ? Math.ceil(S.tm.align.need - S.tm.align.t) : Math.ceil(S.early); return `00:${two(t / 60)}:${two(t % 60)}`; };
export function centerPicture(S) {
  if (!wmmc(S)) return { on: 0 };
  const up = upperCenter(S), d = { on: 1, up, low: S.pg.cl, sms: fight.stores(S), soi: S.r.soi === 'c' ? 1 : 0 };
  if (up === 'ins') d.ins = { mode: insMode(S), nav: aligned(S) && S.sw.insKnob === 'nav' ? 1 : 0, rem: remain(S), lat: SHOWN.lat[S.pos.lat ? 1 : 0].slice(0, 6), lon: SHOWN.lon[S.pos.lon ? 1 : 0].slice(0, 7), alt: SHOWN.alt[S.pos.alt ? 1 : 0].replace(/ /g, ''), hdg: S.thEdit ? S.thTyped.padEnd(3, '-') : S.thdg ? SPOT.hdg : '000', edit: S.thEdit ? 1 : 0 };
  if (up === 'rdr') d.rdr = fight.radar(S);
  return d;
}
/* the airfields around, as the guide's pictures list them: number, miles, bearing, height, ILS and TACAN */
export const AIRFIELDS = [['00', 0, 131, 153, '', ''], ['50', 18, 48, 43, 'Y', 'Y'], ['51', 1, 187, 148, 'Y', 'Y'], ['52', 30, 7, 59, '', ''], ['53', 72, 70, 44, '', ''], ['54', 51, 354, 33, 'Y', 'Y']];
export function rightPicture(S) {
  if (!wmmc(S)) return { on: 0 };
  const d = { on: 1, up: S.pg.r, low: S.pg.rl };
  if (d.up === 'hsd') d.hsd = { hdg: heading(S), nav: navOk(S) ? 1 : 0, dist: S.wpd.toFixed(1), brg: Math.round(on360(S.wpb)) % 360, tcn: on(S, 'aapNav') ? 1 : 0, rwr: fight.warned(S) ? 1 : 0,
    t: fight.threats(S).map(t => ({ id: t.id, az: t.az, red: t.lock ? 1 : 0, dark: t.launch && !blink(S) ? 1 : 0 })), m: fight.comes(S) };
  if (d.up === 'clnk') d.clnk = { mode: S.mast ? 'MAST' : 'SLAV', net: S.net ? 'ON' : 'OFF' };
  return d;
}
const engineSays = S => `N2 ${n2(S).toFixed(1)} %, T4 ${t4(S).toFixed(0)} \u00b0C, fuel ${feet(S.fuel)} lb`;
export function leftSays(S) {
  if (!wmmc(S)) return 'dark';
  const up = upperLeft(S), low = S.pg.ll === 'epi1' ? ', ' + engineSays(S) : '';
  if (up === 'efis') return (attOk(S) ? `EFIS ${source(S)}: ${leans(S)}, heading ${three(Math.round(heading(S)) % 360)}\u00b0, ${S.air.ias.toFixed(0)} kt, ${feet(baro(S))} ft` : S.power && on(S, 'shars') ? 'EFIS: SHARS ALIGN blinks' : 'EFIS: no pitch lines') + low;
  if (up === 'dtc') return (S.copy ? 'DTC TRANS' : S.sw.dtc === 'in' ? 'DTC LOCKED' : 'NO DTC') + (S.dtcAll ? ', all boxed' : S.dtcDone ? ', nothing left to load' : '') + low;
  if (up === 'dst') return 'DST' + low;
  if (up === 'sms') return fight.storesSay(S) + low;
  if (up === 'cmbt') return fight.oespSays(S) + low;
  return 'MENU' + low;
}
export function centerSays(S) {
  if (!wmmc(S)) return 'dark';
  const up = upperCenter(S);
  if (up === 'ins') return `INS ${S.sw.insKnob === 'fast' && aligned(S) ? 'FAST blinks' : insMode(S)}, ` + (aligned(S) && S.sw.insKnob === 'nav' ? 'aligned' : `REMAIN ${remain(S)}`) + (S.thEdit ? `, THDG ${S.thTyped.padEnd(3, '-')}` : S.thdg ? ', THDG 229' : ', THDG 000') + (S.pg.cl === 'sms' && smsOn(S) ? `. ${S.w.load[1] + S.w.load[7]} PL-5E II, ${S.w.load[2] + S.w.load[6]} SD-10` : '');
  if (up !== 'rdr') return 'MENU';
  const d = fight.radar(S);
  if (d.off) return 'RDR OFF';
  if (!d.tx) return `${d.mode}, STBY, ${fight.storesSay(S)}`;
  return `${d.mode}, ${d.scale} nm, ` + (d.acm || S.sw.mms !== 'aa' ? '' : `${d.wide}\u00b0, ${d.prf}, `) + (d.lock ? `STT, ${d.rng.toFixed(1)} nm, closing ${d.vr} kt` : d.bug ? `a circle on him, ${d.rng.toFixed(1)} nm` : d.seen ? 'a contact' : 'nobody') + (S.r.soi === 'c' ? ', asterisk' : '');
}
const clockOf = az => `${Math.round(on360(az) / 30) % 12 || 12} o'clock`;
const rwrSays = S => fight.threats(S).map(t => `, ${t.id} ${t.lock ? 'red' : 'yellow'}${t.launch ? ' and flashing' : ''} at ${clockOf(t.az)}`).join('') + fight.comes(S).map(m => `, M in red brackets at ${clockOf(m.az)}${m.up > 0 ? ', from above' : m.up < 0 ? ', from below' : ''}`).join('');
export const rightSays = S => !wmmc(S) ? 'dark' : S.pg.r === 'hsd' ? `HSD, heading ${three(Math.round(heading(S)) % 360)}\u00b0` + (navOk(S) ? `, ${S.wpd.toFixed(1)} nm to the next point` : '') + rwrSays(S) : S.pg.r === 'clnk' ? `CLINK: NET ${S.net ? 'ON' : 'OFF'}, MODE ${S.mast ? 'MAST' : 'SLAV'}` : 'MENU';

/* ============================================================
   THE LIGHTS       words and order as they are in the cockpit
   The warning panel, a column at a time from the left: four of them, eleven high. The upper five rows are warnings, red with dark
   letters; the rest are cautions, yellow letters on black (pages 22 and 23). '' a blank window
   ============================================================ */
export const PANEL = [
  [['blank0', '-----'], ['airData', 'AIR DATA'], ['config', 'CONFIG'], ['dl', 'DL'], ['fcs3', 'FCS 3'], ['fcs2', 'FCS 2'], ['fcs1', 'FCS 1'], ['rollCas', 'ROLL CAS'], ['yawCas', 'YAW CAS'], ['autopilot', 'AUTOPILOT'], ['efcsC', 'EFCS']],
  [['oxyLow', 'OXY LOW'], ['lowFuel', 'LOW FUEL'], ['fuelPump', 'FUEL PUMP'], ['startPumpC', 'START PUMP'], ['brakeC', 'BRAKE'], ['antiSkid', 'ANTI-SKID'], ['nwsC', 'NWS'], ['ecs', 'ECS'], ['equipHot', 'EQUIP HOT'], ['pitotHeat', 'PITOT HEAT'], ['seat', 'SEAT']],
  [['canopyC', 'CANOPY'], ['cabPress', 'CABIN PRESS'], ['acSys', 'AC SYS'], ['dcGen', 'DC GEN'], ['batt', 'BATT'], ['tru', 'TRU'], ['staticInv', 'STATIC INV'], ['emmc', 'EMMC'], ['lwc', 'LWC'], ['avions', 'AVIONS'], ['', '']],
  [['hydLow', 'HYD LOW'], ['reduceRpm', 'REDUCE RPM'], ['oil', 'OIL'], ['starter', 'STARTER'], ['engTemp', 'ENG TEMP'], ['antiSurge', 'ANTI-SURGE'], ['antiIcing', 'ANTI-ICING'], ['sec', 'SEC'], ['edu', 'EDU'], ['deec', 'DEEC'], ['', '']],
];
export const REDS = 5;
const RED = PANEL.flatMap(c => c.slice(0, REDS)).map(([k]) => k), YELLOW = PANEL.flatMap(c => c.slice(REDS)).map(([k]) => k).filter(Boolean);
const ALL = PANEL.flat().filter(([k]) => k), LIVE = ['config', 'lowFuel', 'startPumpC', 'canopyC', 'cabPress', 'acSys', 'dcGen', 'batt', 'hydLow', 'oil', 'tru', 'ecs', 'equipHot', 'seat', 'efcsC', 'reduceRpm'];
/* one figure for each window, down the first column, then the next. CONFIG blinks. `dim`: the knob beside it is all the way down */
export const warnPicture = S => ({ on: PANEL.flat().map(([k]) => k && S.caution[k] && (k !== 'config' || blink(S)) ? 1 : 0).join(''), dim: S.sw.warnBrt === 'min' ? 1 : 0 });
export const warnSays = S => !S.power ? 'dark' : ALL.filter(([k]) => S.caution[k]).map(([k, w]) => k === 'config' ? 'CONFIG blinks' : w).join(', ') || 'all dark';
/* the status lights over the right display, green: rows of three, four, five and six, as they lie there (page 27) */
export const STATUS = [[['pitchTrim', 'PITCH TRIM'], ['rollTrim', 'ROLL TRIM'], ['yawTrimLt', 'YAW TRIM']], [['aaLt', 'A/A'], ['ag1Lt', 'A/G1'], ['ag2Lt', 'A/G2'], ['efcsLt', 'EFCS']], [['tank3', 'No.3 TANK'], ['tank1', 'No.1 TANK'], ['wingDt', 'WING D/T'], ['ctrDt', 'CTR D/T'], ['', '\u2014']], [['startLt', 'START'], ['abLt', 'AB'], ['combatLt', 'COMBAT'], ['emgHydLt', 'EMG HYD'], ['nwsLt', 'NWS'], ['advisory', 'ADVISORY']]];
export const statPicture = S => ({ on: STATUS.flat().map(([k]) => k && S.caution[k] ? 1 : 0).join('') });
export const statSays = S => STATUS.flat().filter(([k]) => k && S.caution[k]).map(([, w]) => w).join(', ') || 'dark';
export const masterPicture = S => ({ on: S.caution.masterCaution ? 1 : 0 });
/* the gear panel */
export const gearPicture = S => { const C = S.caution; return { sb: C.sbLt ? 1 : 0, dch: C.dchLt ? 1 : 0, tef: C.tefLt ? 1 : 0, dn: C.gearDn ? 1 : 0, way: C.gearWay ? 1 : 0 }; };
export const gearSays = S => { const d = gearPicture(S); return !S.power ? 'dark' : [d.dn ? 'three green' : d.way ? 'the light at the nose, wheels on their way' : 'wheels up', d.sb && 'S/B', d.dch && 'D/CH', d.tef && 'TEF'].filter(Boolean).join(', '); };
/* the green dots on the buttons of the AAP. CMBT wakes seven of them */
export const DOTS = ['acmi', 'spj', 'cldp', 'irst', 'hmd', 'slnk', 'oesp', 'rwr', 'rdr', 'com2', 'nav', 'iff', 'com1', 'wmmc1', 'wmmc2', 'saiu', 'ins', 'cmbt', 'train'];
export const aapPicture = S => { const c = S.power && on(S, 'aapCmbt') ? 1 : 0, b = id => S.power && on(S, id) ? 1 : 0; return { acmi: 0, spj: 0, cldp: 0, irst: 0, hmd: c, slnk: c, oesp: c, rwr: c, rdr: c, com2: b('aapCom2'), nav: b('aapNav'), iff: c, com1: b('aapCom1'), wmmc1: b('aapWmmc1'), wmmc2: b('aapWmmc2'), saiu: c, ins: b('aapIns'), cmbt: c, train: 0 }; };
export const aapSays = S => { const d = aapPicture(S); return DOTS.filter(k => d[k]).map(k => k.toUpperCase()).join(', ') || 'dark'; };
/* OXY BLINK winks with every breath you take from the mask */
export const breathes = S => S.power && S.sw.oxyValve === 'open' && on(S, 'oxyTube');
export const oxyPicture = S => ({ on: breathes(S) && S.rt % 3.2 < 1.7 ? 1 : 0, dim: S.sw.oxyBrt === 'min' ? 1 : 0 });
export const oxySays = S => breathes(S) ? 'winks as you breathe' : 'dark';
/* the radio in the left console, and the clock: local time over UTC */
export const radioOn = S => S.power && !['off', 'zro'].includes(S.sw.commMode);
export const radioPicture = S => ({ on: radioOn(S) ? 1 : 0, a: radioOn(S) ? 'P001' : '', b: radioOn(S) ? '\u2191Am' : '' });
export const radioSays = S => radioOn(S) ? 'P001, AM' : 'dark';
const hms = t => `${two(t / 3600 % 24)}:${two(t / 60 % 60)}:${two(t % 60)}`;
export const local = S => hms(8 * 3600 + S.t);
export const clockPicture = S => ({ on: S.power && on(S, 'clockSw') ? 1 : 0, a: S.power && on(S, 'clockSw') ? local(S) : '', b: S.power && on(S, 'clockSw') ? hms(5 * 3600 + S.t) : '' });
export const clockSays = S => clockPicture(S).on ? local(S) : 'dark';
export const oxyPsi = S => 21 - S.breath;                                     // hundreds of psi in the bottle

/* ============================================================
   THE HEAD-UP DISPLAY       plain values, in degrees from the cross, which is where the nose points
   ============================================================ */
export const BRACKET = 10;                                                    // degrees of angle of attack in the middle of the E
export function hudPicture(S) {
  if (!hudOn(S)) return { on: 0 };
  const a = S.air, ok = attOk(S), m = S.sw.mms, hunts = m === 'aa', gun = fight.gunUp(S), path = a.ias < 30 ? 0 : Math.atan2(a.vs, a.ias * 101) * WAY;
  const d = { on: 1, dim: S.sw.hudCont === 'min' ? 1 : 0, mode: { nav: 'NAV', aa: S.r.acm ? 'DGFT' : 'INTC', ag: 'A/G' }[m], sub: !hunts ? '' : S.r.lock ? 'STT' : S.r.acm ? S.r.acm.toUpperCase() : 'TWS', arm: { off: 'SAFE', arm: gun ? 'GUN RDY' : 'WPN RDY', sim: 'SIM' }[S.sw.masterArm], mach: a.mach.toFixed(2), g: r1(a.g).toFixed(1), gm: r1(S.gm).toFixed(1), aoa: Math.round(alpha(S)),
    fuel: Math.round(S.fuel), ok: ok ? 1 : 0, hdg: heading(S), pitch: ok ? r1(a.pitch) : 0, bank: ok ? r1(a.bank) : 0, path: r1(ok ? path - a.pitch : 0), warn: S.caution.masterCaution ? 1 : 0, time: local(S), wp: two(S.wp), wpd: navOk(S) ? S.wpd.toFixed(1) : '0.0' };
  if (a.ias < 30) d.path = 0;
  if (!hunts || !S.r.lock && !S.r.bug) d.dt = navOk(S) && a.tas > 60 ? `+${two(Math.min(99, S.wpd / a.tas * 60))}:${two(S.wpd / a.tas * 3600 % 60)}` : '--:--';
  if (S.gear === 1 && !hunts) d.e = r1(clamp((BRACKET - alpha(S)) * .35, -3, 3));                  // the marker sits in the E at 10 degrees: over it he is fast, under it slow
  if (navOk(S) && !hunts && airborne(S)) d.wx = r1(clamp(off180(S.wpb - a.hdg), -7, 7));
  if (fight.fired(S)) d.lch = 1;
  if (S.r.soi === 'h') d.soi = 1;                                               // the asterisk, when S1 has put it here
  if (hunts) fight.hudMarks(S, d);                                             // the radar and the seekers do not ask the INS
  return d;
}
export const speedPicture = S => ({ on: hudOn(S) ? 1 : 0, ias: r1(S.air.ias) });
export const altPicture = S => { const h = height(S); return { on: hudOn(S) ? 1 : 0, alt: Math.round(baro(S)), ra: hudOn(S) && h < 15000 ? String(Math.round(h)) : '', vs: Math.round(S.air.vs / 100) || 0 }; };
export const speedSays = S => hudOn(S) ? `${S.air.ias.toFixed(0)} kt` : 'dark';
export const altSays = S => hudOn(S) ? `${feet(baro(S))} ft` + (altPicture(S).ra ? `, RA ${altPicture(S).ra} ft` : '') : 'dark';
export function hudSays(S) {
  const d = hudPicture(S);
  if (!d.on) return 'dark';
  const all = `${d.mode}${d.sub ? ' ' + d.sub : ''}: ` + (d.ok ? `${leans(S)}, heading ${three(Math.round(d.hdg) % 360)}\u00b0` : 'no pitch lines') + `, \u03b1 ${d.aoa}, ${d.arm}` + (d.lch ? ', MSL LCH' : '');
  if (fight.downed(S)) return all + ', a hit';
  if (fight.inFlight(S)) return all + (d.word === 'TOA' ? `, TOA ${fight.toa(S)} s` : `, ${Math.ceil(fight.tof(S))} s to the hit`);
  if (d.gun && d.gun.px !== undefined) return all + `, ${d.gun.sight}: ` + (fight.onHim(S) ? 'he is on it' : 'he is beside it') + `, ${d.rng} nm` + (d.gun.arc !== undefined ? d.gun.arc < 360 ? ', the arc runs back' : ', the arc is full' : '');
  if (d.eye) return all + (d.eye === 2 ? ', the small circle is on him' : fight.inEye(S) ? ', he is in the small circle' : ', the small circle waits');
  if (d.td) return all + `, box ${d.away !== null ? 'at the edge' : d.ring && Math.hypot(d.tx, d.ty - fight.RING) < d.ring ? 'in the circle' : d.ring ? 'beside the circle' : 'on him'}, ${d.rng} nm` + (d.shoot ? ', SHOOT' : '');
  return all + (d.e !== undefined && airborne(S) ? `, marker ${Math.abs(d.e) < .5 ? 'inside the E' : d.e > 0 ? 'over the E' : 'under the E'}` : '') + (d.warn ? ', WARN' : '');
}

const lamp = f => S => S.power && !!f(S), never = () => false;
const LEVER = { off: 0, idle: 0, p80: (80 - IDLE) / (DRY - IDLE), p90: (90 - IDLE) / (DRY - IDLE), mil: 1, ab: 1 };
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Rtn', 'Hns', 'L2', 'L3', 'R1', 'R3', 'R4'].map(k => 'ufcp' + k), QUICK = [...KEYS, 'osbCenL2', 'osbCenR4', 'osbCenR5', 'tdc', 'mslType'];
/* A key that is wanted twice running has to answer twice: it lets go quickly, and a second press while it is still in counts as well */
const quick = f => (sim, to) => { if (to === 'in' || !sim.S.letGo) f(sim, sim.S); };
/* the button beside a word on a display; dark ones have no word */
const trims = (k, plus, minus) => (sim, to) => {                             // S.trim is how far it is off, and which way: pushed the other way it comes back to neutral
  const S = sim.S; if (to === 'centre') return;
  if (!S.trim[k]) return sim.emit('It is at neutral already.', 'warn');
  if (to === (S.trim[k] > 0 ? plus : minus)) S.trim[k] = 0; else sim.emit(`The other way: ${S.trim[k] > 0 ? plus : minus}.`, 'warn');
};
const osb = f => (sim, S) => wmmc(S) ? f(sim, S) : sim.emit('The display is dark: it waits for WMMC1 and WMMC2.', 'warn');

/* The displays are in two pictures, `front` and `fight`, and each picture has buttons of its own: o, the display L C R, the side U D L R, and which one, from the left or
   from the top. A button lets go again, so there is no state to keep in step: the same button in both does the same thing, and it is written once */
const linkPage = pressed(osb((sim, S) => { S.pg.r = 'clnk'; })), blank = pressed(osb(sim => sim.emit('That one is right as it is.', 'warn')));
const standby = pressed(osb((sim, S) => {
  if (upperCenter(S) !== 'rdr' || !radarOn(S)) return sim.emit(upperCenter(S) === 'rdr' ? 'The radar has no power.' : 'STBY is on the radar page. It is not up.', 'warn');
  if (onWheels(S) && !S.r.tx) return sim.emit('Not on the ground: people walk past that nose.', 'warn');
  fight.silence(sim);
}));

export const sys = makeSystems({
  power: S => on(S, 'battSw') || S.gen,
  fuel: INSIDE,
  air: { hdg: STAND, alt: FIELD, ground: FIELD, taxi: true },
  engines: [{
    key: 'E',
    crank: S => S.on.start && S.tm.turbo.ok,
    fuel: S => S.sw.throttle !== 'off' && on(S, 'engCtrl') && (on(S, 'startPump') || E(S).lit && n2(S) >= LINE - 1),
    lever: S => LEVER[S.sw.throttle],
    burner: S => S.sw.throttle === 'ab' && on(S, 'abSw') && E(S).n2 > 97,
    motor: 20, lightMin: LIGHT, spool: 14, idle: IDLE, mil: DRY, toIdle: 30, genAt: LINE,
    egt: [470, 380, 779, 790], ff: [1250, 8600, 38000], oil: 40,
  }],
  genOn: S => on(S, 'acGenSw') || on(S, 'dcGenSw'),
  latch: {
    /* four seconds on the button and it goes on by itself, until the engine runs alone */
    start: { on: S => S.go && S.power, off: S => !S.power || n2(S) >= LETS_GO || S.tm.crank.ok || !on(S, 'engCtrl') || S.sw.startMode !== 'start' || !['idle'].includes(S.sw.throttle) },
  },
  timers: {
    turbo: { need: 8, run: S => S.on.start, clear: S => !S.on.start },
    crank: { need: S => 60 * Math.max(1, S.rate || 1), run: S => S.on.start && !E(S).lit, clear: S => !S.on.start && !S.tm.crank.ok },
    ufBit: { need: 9, run: ufcpOn, clear: S => !ufcpOn(S) && !S.tm.ufBit.ok },
    shars: { need: 60, run: S => S.power && on(S, 'shars'), clear: S => !S.power || !on(S, 'shars') },
    insBit: { need: 30, run: insOn, clear: S => S.away > 15 },
    align: { need: 40, run: S => insOn(S) && S.tm.insBit.ok && ['fast', 'nav'].includes(S.sw.insKnob) && S.pos.lat && S.pos.lon && S.pos.alt && S.thdg && S.air.ias < 1, clear: S => S.away > 15 || !S.tm.align.ok && S.air.ias >= 1 },
    dtc: { need: 8, run: S => S.copy && upperLeft(S) === 'dtc' && wmmc(S), clear: S => !S.copy },
    warm: { need: 6, run: S => fight.fights(S) && smsOn(S), clear: S => S.w.fresh || !smsOn(S) },
    sweep: { need: 2, run: fight.contact, clear: S => !fight.contact(S) },
  },
  align: 'align',
  hyd: { a: ['E', 3000], b: ['E', 3000] },
  springs: { yawTrim: { to: 'mid', after: 1.2 }, ...Object.fromEntries(['ssSw', 'scHat', 'cms', 'trimPitch', 'trimRoll'].map(k => [k, { to: 'centre', after: 1.2 }])), trigger: { to: 'out', after: .5 } },      // a press of the trigger is a burst: combat.js
  gear: S => S.sw.gearLever === 'dn' || onWheels(S), gearTime: 6,
  flaps: S => S.hyd.a > 1000 ? S.sw.tefSw === 'down' ? 1 : 0 : S.flaps,
  lamps: {
    ...Object.fromEntries(ALL.map(([k]) => [k, never])),
    canopyC: lamp(S => S.canopy > 0 || S.sw.canopyHandle !== 'lock' || S.sw.canopySeal !== 'seal'), hydLow: lamp(S => !lineUp(S)), cabPress: lamp(S => !ecsOn(S)), acSys: lamp(S => !acOn(S)), dcGen: lamp(S => !dcOn(S)), batt: lamp(S => !dcOn(S) || !on(S, 'battSw')), startPumpC: lamp(S => !on(S, 'startPump')),
    tru: lamp(S => !acOn(S)), ecs: lamp(S => !ecsOn(S)), seat: lamp(S => S.sw.seatArm !== 'armed'), config: lamp(S => smsOn(S) && S.sw.aaAg !== 'aa'), equipHot: lamp(S => S.hot >= 300), lowFuel: lamp(S => S.fuel < 900), efcsC: lamp(S => S.sw.efcs !== 'auto'), reduceRpm: lamp(S => n2(S) > 100.5),
    /* the status lights */
    pitchTrim: lamp(S => !S.trim.p), rollTrim: lamp(S => !S.trim.r), yawTrimLt: lamp(S => !S.trim.y), aaLt: lamp(S => S.sw.aaAg === 'aa'), ag1Lt: lamp(S => S.sw.aaAg === 'ag' && S.sw.ag12 === 'ag1'), ag2Lt: lamp(S => S.sw.aaAg === 'ag' && S.sw.ag12 === 'ag2'), efcsLt: never,
    tank3: lamp(S => fuelPicture(S).t3 <= 0), tank1: lamp(S => fuelPicture(S).t1 <= 0), wingDt: never, ctrDt: never, startLt: lamp(S => S.on.start), abLt: lamp(S => E(S).ab), combatLt: never, emgHydLt: lamp(pump), nwsLt: lamp(S => S.nws && onWheels(S) && lineUp(S)), advisory: never,
    /* the gear panel */
    sbLt: lamp(S => S.sb > .05), dchLt: lamp(S => S.chute === 'out'), tefLt: lamp(S => S.flaps > .95), gearDn: lamp(S => S.gear === 1), gearWay: lamp(S => S.gear > 0 && S.gear < 1),       // the oval at the nose of the little jet, "in transition" (page 49)
  },
  warn: LIVE,
  master: { on: RED, reset: 'masterWarn' },
  state: () => ({
    rt: 0, go: false, letGo: false, thr: 'off', canopy: 1, sb: 0, chute: 'in', nws: false, hot: 0, v0: 0, d0: 0, p0: 0, a0: 0, dr: 0, gm: 1, breath: 0,
    pg: { l: 'menu', c: 'menu', r: 'menu', ll: 'menu', cl: 'menu', rl: 'menu' }, uf: 'main', edit: '', typed: '', ch: '001', pos: { lat: false, lon: false, alt: false }, hns: false, mast: false, net: false, iff: { int: false, trs: false },
    thEdit: false, thTyped: '', thdg: false, early: 40, tested: false, dtcNew: false, dtcAll: false, copy: false, dtcDone: false, trim: { p: 0, r: 0, y: 0 }, wp: 0, wpd: 26, wpb: 262,
    fight: fightState(), ...fight.arms(), cleared: '', turned: false, knob: 0, away: 99,
  }),

  on: {
    /* ---------- throttle ---------- */
    throttle(sim, to) {
      const S = sim.S, was = S.thr, back = (v, why) => { S.sw.throttle = v; S.thr = v; sim.emit(why, 'warn'); };
      if (S.sw.caging === 'caged' && to !== 'off') return back('off', 'The caging lever at the back of the quadrant holds it at STOP. Release that one, and it goes to IDLE by itself.');
      if (to === 'off' && was !== 'off' && S.touched.throttle) return back('idle', airborne(S) ? 'Not in the air: that would shut the engine off.' : 'A stop holds it at IDLE. The caging lever at the back of the quadrant takes it to STOP.');
      if (!['off', 'idle'].includes(to) && S.chocks) return back('idle', E(S).lit ? 'The chocks hold the wheels. Have them taken away first.' : 'Leave it at IDLE: any further, and the engine will not start.');
      if (to === 'ab' && !on(S, 'abSw')) sim.emit('No afterburner: the A/B switch is OFF.', 'warn');
      if (to === 'idle' && airborne(S) && height(S) > 60 && S.gear === 1) sim.emit('Not yet: with the wheels out and no power it falls short of the runway.', 'warn');
      S.thr = to;
    },
    caging(sim, to) {
      const S = sim.S;
      if (to === 'released') { if (S.sw.throttle === 'off') S.sw.throttle = S.thr = 'idle'; return; }
      if (airborne(S)) { S.sw.caging = 'released'; return sim.emit('Not in the air: that would shut the engine off.', 'warn'); }
      if (S.sw.throttle !== 'idle') { S.sw.caging = 'released'; return sim.emit('The throttle has to be at IDLE first.', 'warn'); }
      if (E(S).lit && (S.air.scene !== 'shut' || on(S, 'emgHyd') || S.flaps > 0)) sim.emit('The throttle drops to STOP, and the engine goes out.', 'warn');
      S.sw.throttle = S.thr = 'off';
    },
    speedBrake(sim, to) { if (to === 'out' && sim.S.power && sim.S.hyd.a < 1000) sim.emit('The speed brakes do not move: no hydraulic pressure.', 'warn'); },
    /* ---------- starting ---------- */
    gndStart: pressed((sim, S) => {
      const no = E(S).lit ? 'The engine is running already.' : S.on.start ? 'It is turning already.' : !S.power ? 'Nothing happens: BATT is OFF.' : !on(S, 'engCtrl') ? 'Nothing happens: ENG CTRL is OFF.' : !on(S, 'startPump') ? 'It would turn without fuel: START PUMP is OFF.' : S.sw.startMode !== 'start' ? 'With that selector it only turns, dry. START is the middle.' : S.sw.throttle === 'off' ? 'The throttle is still caged at STOP.' : S.sw.throttle !== 'idle' ? 'The throttle is past IDLE: like that it will not start.' : '';
      if (no) return sim.emit(no, 'warn');
      S.go = true; S.tm.crank.ok = false; S.tm.crank.t = 0; E(S).started = false;
    }),
    engCtrl(sim, to) { if (to === 'off' && E(sim.S).lit) sim.emit('That shuts the engine off. ON again, and it lights by itself.', 'warn'); },
    battSw(sim, to) { if (to === 'off' && sim.S.gen) sim.emit('The generators carry on alone. BATT lights up.', 'warn'); },
    ecsKnob(sim, to) { if (to === 'norm' && sim.S.power && !lineUp(sim.S)) sim.emit('No air yet: it comes from the engine.', 'warn'); },
    emgHyd(sim, to) { if (to === 'on' && sim.S.power && n2(sim.S) < LINE) sim.emit('Without an engine the pump runs right away, and empties the battery.', 'warn'); },
    /* ---------- canopy ---------- */
    canopyHandle(sim, to) {
      const S = sim.S;
      if (to === 'lock') { if (S.canopy > 0) sim.emit('It is still coming down. It locks when it gets there.', 'warn'); return; }
      if (!standing(S)) { S.sw.canopyHandle = 'lock'; return sim.emit('Not while the jet moves: the canopy stays locked.', 'warn'); }
      if (S.sw.canopySeal === 'seal' && S.canopy === 0) { S.sw.canopyHandle = 'lock'; return sim.emit('The seal holds it. Its small handle goes to SEAL OFF first.', 'warn'); }
      if (!S.power) sim.emit('The canopy does not move without power.', 'warn');
    },
    canopySeal(sim, to) {
      const S = sim.S;
      if (to === 'seal' && (S.canopy > 0 || S.sw.canopyHandle !== 'lock')) { S.sw.canopySeal = 'off'; sim.emit('There is nothing to seal yet: canopy handle to LOCK first.', 'warn'); }
      else if (to === 'off' && !standing(S)) { S.sw.canopySeal = 'seal'; sim.emit('Not while the jet moves.', 'warn'); }
    },
    seatArm(sim, to) { if (to === 'safe' && airborne(sim.S)) sim.emit('Not in the air: now the seat would not take you out.', 'warn'); },
    seatPin(sim, to) { if (to === 'in' && airborne(sim.S)) sim.emit('Not in the air: now the seat would not take you out.', 'warn'); },
    /* ---------- wheels, brakes, flaps, chute ---------- */
    gearLever(sim, to) {
      const S = sim.S;
      if (to === 'up' && onWheels(S)) { S.sw.gearLever = 'dn'; return sim.emit('Not while you stand on the wheels.', 'warn'); }
      if (to === 'dn' && S.air.ias > 302) { S.sw.gearLever = 'up'; sim.emit('Too fast for the wheels: over 300 kt they jam half way.', 'warn'); }
    },
    tefSw(sim, to) { const S = sim.S; if (to === 'down' && S.air.ias > 302) { S.sw.tefSw = 'up'; sim.emit('Too fast for the flaps: 300 kt at most.', 'warn'); } },
    nwsBtn: pressed((sim, S) => {
      if (airborne(S)) return S.sw.mms !== 'aa' ? sim.emit('In the air this button steps from missile to missile, in the AA master mode.', 'warn') : fight.step(S) ? undefined : sim.emit('It is the last one of its kind.', 'warn');
      if (!S.nws && S.air.ias > 45) return sim.emit('Too fast for the nosewheel.', 'warn');
      if (!S.nws && !lineUp(S)) return sim.emit('Nothing happens: no hydraulic pressure.', 'warn');
      S.nws = !S.nws;
    }),
    toeBrakes(sim, to) { if (to === 'held' && onWheels(sim.S) && sim.S.air.ias > 148) sim.emit('Too fast: up here they only get hot. Below 145 kt.', 'warn'); },
    parkBrake(sim, to) { const S = sim.S; if (to === 'park' && (airborne(S) || S.air.ias > 30)) sim.emit('Not now: the wheels would lock.', 'warn'); if (to === 'norm' && S.tm.align.t > 0 && !aligned(S)) sim.emit('Do not roll yet: the INS is still aligning.', 'warn'); },
    dragChute(sim, to) {
      const S = sim.S;
      if (to === 'deploy') {
        if (S.chute === 'out') return;
        if (airborne(S)) { S.chute = 'gone'; return sim.emit('In the air it is torn off. Now you have none.', 'warn'); }
        const again = S.chute === 'gone'; S.chute = 'out';
        sim.emit(again ? 'It was gone. For once you get another one.' : S.air.ias > 40 ? 'The chute is out.' : 'The chute drops out behind the jet.', again || S.air.ias <= 40 ? 'warn' : 'good');
      } else if (to === 'jett' && S.chute === 'out') { S.chute = 'gone'; sim.emit('The chute is off.', S.air.ias > 25 ? 'warn' : 'good'); }
    },
    trimPitch: trims('p', 'up', 'down'), trimRoll: trims('r', 'left', 'right'),
    yawTrim(sim, to) { const S = sim.S; if (to !== 'mid' && !S.trim.y) sim.emit('It is at neutral already.', 'warn'); else if (to === 'left' && S.trim.y < 0) sim.emit('The other way: it is off to the left.', 'warn'); },
    /* ---------- the cartridge ---------- */
    dtc(sim, to) {
      const S = sim.S;
      if (to === 'in' && !S.dtcNew && !S.dtcDone) sim.emit('That one is still empty. Take it out, and have the ground crew write to it.', 'warn');
      if (to !== 'in') S.dtcAll = S.copy = false;
    },
    osbLeftU5: pressed(osb((sim, S) => { if (upperLeft(S) !== 'dtc') return sim.emit('ALL is on the page of the cartridge. It is not up.', 'warn'); if (S.dtcDone) return sim.emit('It is all in the jet already.', 'warn'); S.dtcAll = true; })),
    osbLeftR5: pressed(osb((sim, S) => { if (upperLeft(S) !== 'dtc') return sim.emit('ENT is on the page of the cartridge. It is not up.', 'warn'); if (S.dtcDone) return sim.emit('It is all in the jet already.', 'warn'); if (!S.dtcAll) return sim.emit('Nothing is boxed yet: ALL first.', 'warn'); S.copy = true; })),
    osbLeftD3: pressed(osb((sim, S) => { if (upperLeft(S) === 'dtc' && !S.dtcDone) return sim.emit('Finish with the cartridge first.', 'warn'); S.pg.l = 'menu'; })),
    osbLeftL2: pressed(osb((sim, S) => { if (upperLeft(S) !== 'menu') return sim.emit('EFIS is a word of the menu, and the menu is not up.', 'warn'); S.pg.l = 'efis'; S.pg.ll = 'epi1'; })),
    /* ---------- center and right display ---------- */
    osbCenR5: quick(osb((sim, S) => { if (upperCenter(S) !== 'ins') return sim.emit('Nothing is beside this button now.', 'warn'); if (S.thEdit) return digit(sim, 'osbCenR5'); if (aligned(S)) return sim.emit('The INS is aligned. Leave it alone.', 'warn'); S.thEdit = true; S.thTyped = ''; S.thdg = false; S.tm.align.t = 0; S.early = 40; })),
    osbCenL2: quick(osb((sim, S) => { if (S.thEdit) digit(sim, 'osbCenL2'); else sim.emit('Nothing is beside this button now.', 'warn'); })),
    osbCenR4: quick(osb((sim, S) => { if (S.thEdit) digit(sim, 'osbCenR4'); else sim.emit('Nothing is beside this button now.', 'warn'); })),
    osbCenD2: pressed(osb((sim, S) => { if (upperCenter(S) === 'ins' && !aligned(S)) return sim.emit('The INS still needs this page.', 'warn'); S.pg.c = 'rdr'; S.pg.cl = 'sms'; })),
    osbCenU3: standby, oCU3: standby,
    osbRightD4: linkPage, oRD4: linkPage,
    oRD2: pressed(osb((sim, S) => { S.pg.r = 'hsd'; })),
    oLD4: pressed(osb((sim, S) => { if (upperLeft(S) === 'dtc' && !S.dtcDone) return sim.emit('Finish with the cartridge first.', 'warn'); S.pg.l = 'sms'; })),
    oLD2: pressed(osb((sim, S) => { if (upperLeft(S) === 'dtc' && !S.dtcDone) return sim.emit('Finish with the cartridge first.', 'warn'); S.pg.l = 'cmbt'; })), oCU1: blank,
    ...Object.fromEntries(Object.entries({ ...fight.BUTTONS, ...fight.AROUND }).map(([k, f]) => [k, pressed(osb(f))])),
    /* ---------- INS ---------- */
    insKnob(sim) { sim.S.knob = 1.2; },                                       // you pass others on the way round: it only speaks where the knob stays
    /* CMBT wakes everything there is for a fight, also what should have been on long ago (page 20) */
    aapCmbt(sim, to) {
      if (to !== 'on') return;
      for (const k of ['aapCom1', 'aapCom2', 'aapWmmc1', 'aapWmmc2', 'aapIns', 'aapNav']) sim.set(k, 'on');
      if (sim.S.power && !E(sim.S).lit) sim.emit('Without cooling air from the engine these get hot.', 'warn');
    },
    /* ---------- throttle and stick, in the fight ---------- */
    mms(sim, to) { pagesFor(sim.S, to); fight.mode(sim, to); },
    mmsUp: pressed((sim, S) => { if (S.sw.mms !== 'aa') return sim.set('mms', 'aa'); fight.intercept(sim); }),
    masterArm(sim, to) { if (to === 'arm' && onWheels(sim.S)) sim.emit('Not on the ground.', 'warn'); },
    mslType: quick(fight.nextType), ssSw: fight.sensor, scHat: fight.control, scSw: pressed(fight.unlock), tdcSlew: pressed(fight.slew), tdc: quick(fight.enter), cage: pressed(fight.uncage), wpnRel: pressed(fight.release), trigger: pressed(fight.squeeze),
    cms: fight.dispense,
    ...Object.fromEntries(KEYS.map(k => [k, quick(sim => key(sim, k))])),
  },

  tick(sim, dt, real) {
    const S = sim.S, L = S.sw, e = E(S), a = S.air;
    S.rt += real;
    /* The kit burns what the engine takes at sea level; higher up it is less. And on a fast clock the tanks run down as at 1x: reading takes as long as ever */
    const used = real > 0 ? Math.min(dt, real) : dt;
    S.fuel += e.ff / 3600 * (dt - thin(S) * used);
    if (airborne(S)) S.fuel = Math.max(1200, S.fuel);
    if (breathes(S)) S.breath = Math.min(6, S.breath + used / 1800);
    for (const id of QUICK) if (L[id] === 'in' && S.held[id] > .3) { S.letGo = true; S.held[id] = 0; sim.set(id, 'out'); S.letGo = false; }
    /* ---------- starting ---------- */
    S.go = false;
    if (S.tm.crank.ok && !S.on.start) { S.tm.crank.ok = false; S.tm.crank.t = 0; sim.emit('A minute without a light: the starter lets go. See what is missing, and press again.', 'warn'); }
    if (S.power) { const to = ['open', 'close', 'lock'].includes(L.canopyHandle) ? L.canopyHandle === 'open' ? 1 : 0 : S.canopy; S.canopy = toward(S.canopy, to, dt / 5); }
    S.sb = S.hyd.a > 1000 ? toward(S.sb, L.speedBrake === 'out' ? 1 : 0, dt / 3) : S.sb;
    /* what makes pictures makes heat, and the air that cools it comes from the engine */
    const was = S.hot; S.hot = ecsOn(S) || !wmmc(S) ? Math.max(0, S.hot - 4 * used) : e.lit ? S.hot + used : S.hot;
    if (was < 300 && S.hot >= 300) sim.emit('EQUIP HOT: the displays cook. ECS to NORM.', 'warn');
    /* ---------- INS and cartridge ---------- */
    if (S.tm.insBit.ok && !S.tested) { S.tested = true; if (!aligned(S) && !airborne(S)) { S.pg.l = 'dst'; S.pg.ll = 'epi1'; S.pg.c = 'ins'; S.pg.cl = 'sms'; } }
    S.away = insOn(S) ? 0 : Math.min(99, S.away + dt);                        // switched off for a moment, its gyros keep turning
    if (S.away > 15) { S.tested = false; S.thEdit = false; S.thTyped = ''; }
    S.early = insOn(S) && S.tm.insBit.ok && ['fast', 'nav'].includes(L.insKnob) ? Math.max(31, S.early - used) : 40;                 // without the heading it starts again once that is in
    if (S.knob > 0 && (S.knob -= real) <= 0 && insOn(S) && !aligned(S)) {
      const k = L.insKnob, say = k === 'gc' ? 'GC takes far longer. FAST is enough when you know your heading.' : k !== 'fast' && k !== 'nav' ? '' : !S.tm.insBit.ok ? 'It is still testing itself.' : !(S.pos.lat && S.pos.lon && S.pos.alt) ? 'It does not know where it stands yet. Position and height come first.' : '';
      if (say) sim.emit(say, 'warn');
    }
    if (S.tm.dtc.ok && S.copy) { S.copy = S.dtcAll = false; S.dtcDone = true; S.pg.l = 'dtc'; }
    if (L.yawTrim === 'right' && S.trim.y < 0) S.trim.y = Math.min(0, S.trim.y + real * 1.2);
    /* ---------- flying ---------- */
    /* It does not run away from its brakes, nor from a throttle pulled back. What it gained, it gained in the time of the frame before: `d0`. Taxiing goes by your clock,
       `dr`, however fast the jet's runs: you want to see where you roll */
    if (onWheels(S) && a.ias > S.v0) a.ias = Math.min(a.ias, S.v0 + push(S) * (L.throttle === 'idle' && a.ias < 20 ? S.dr : S.d0));
    /* the nose comes up, and down again, no faster than you would let it */
    for (const [k, was] of [['pitch', 'p0'], ['aoa', 'a0']]) { if (onWheels(S)) a[k] = toward(S[was], a[k], 4 * S.d0); S[was] = a[k]; }
    S.v0 = a.ias; S.d0 = dt; S.dr = real || dt; S.gm = Math.max(S.gm, a.g);
    if (airborne(S)) S.nws = false;
    if (onWheels(S) && L.pedals !== 'centre' && a.ias > 2 && a.ias < 45) { const to = L.pedals === 'right' ? RUNWAY : STAND; if (Math.abs(a.hdg - to) <= 95) a.hdg = toward(a.hdg, to, (S.nws ? 7 : .6) * (real || dt)); }                         // without the nosewheel only the brakes pull it round
    const land = a.scene === 'lnd', out = Math.abs(off180(a.hdg - RUNWAY)) > 90, near = !land ? 3 : onWheels(S) ? .1 : out ? 2.2 : S.turned ? Math.max(.2, height(S) / 318) : .2;
    if (land && out) S.turned = true;
    if (navOk(S) && a.ias > 30) { S.wpd = toward(S.wpd, near, a.tas / 3600 * dt); if (land) S.wpb = a.hdg + toward(off180(S.wpb - a.hdg), out ? -90 : 0, 14 * dt); }
    fight.fight(sim, dt, real);
  },

  radio: {
    /* the men beside the jet */
    chocksOut: crew((S, sim) => { S.chocks = false; sim.emit('Ground: chocks are out.', 'good'); }),
    chocksIn: crew((S, sim) => { if (S.sw.throttle !== 'idle' && S.sw.throttle !== 'off') return sim.emit('Throttle to IDLE first.', 'warn'); S.chocks = true; sim.emit('Ground: chocks are in.', 'good'); }),
    updateDtc: crew((S, sim) => {
      if (S.canopy < 1) return sim.emit('They cannot reach it: the canopy has to be open.', 'warn');
      if (S.sw.dtc !== 'out') return sim.emit('The cartridge has to be out of its slot first.', 'warn');
      if (!dcOn(S)) return sim.emit('Not yet: this needs the engine and the DC generator.', 'warn');
      S.dtcNew = true; sim.emit('Ground: your cartridge is up to date.', 'good');
    }),
    /* the tower */
    towerGo: tower((S, sim) => {
      if (airborne(S)) return sim.emit('You are flying already.', 'warn');
      if (Math.abs(off180(S.air.hdg - RUNWAY)) > 10 || S.air.ias >= 3) return sim.emit('Line up and stop first.', 'warn');
      S.cleared = 'go'; sim.emit('Ground: Tower. Runway two five, cleared for takeoff.', 'good');
    }),
    towerLand: tower((S, sim) => {
      if (onWheels(S)) return sim.emit('You are down already.', 'warn');
      if (S.air.scene !== 'lnd') return sim.emit('Nobody answers: the field is too far away.', 'warn');
      S.cleared = 'land'; sim.emit('Ground: Tower. Runway two five, cleared to land.', 'good');
    }),
  },

  /* found on its wheels or in the air, with all the starting up behind it */
  ready(sim, kind) {
    const S = sim.S, L = S.sw, up = kind === 'flight', sc = S.air.scene, w = SCENE[sc] || SCENE.to, none = { t: 0, ok: false };
    Object.assign(S, { fuel: w.fuel, wpd: w.wpd, wpb: w.wpb, wp: 1, away: 0, kb: { open: false, page: w.kb }, thr: L.throttle, canopy: 0, sb: L.speedBrake === 'out' ? 1 : 0, flaps: L.tefSw === 'down' ? 1 : 0, gear: up && L.gearLever === 'up' ? 0 : 1, chocks: sc === 'to', v0: S.air.ias, hot: 0, breath: sc === 'to' ? .1 : 2, cleared: sc === 'shut' ? 'land' : '',
      uf: 'main', ch: '199', pos: { lat: true, lon: true, alt: true }, hns: true, mast: true, net: true, iff: { int: true, trs: true }, thdg: true, tested: true, dtcNew: true, dtcDone: true, trim: sc === 'to' ? { p: 1, r: 1, y: -1 } : { p: 0, r: 0, y: 0 } });
    pagesFor(S, L.mms);
    E(S).n2 = IDLE + (DRY - IDLE) * LEVER[L.throttle]; E(S).gen = true;
    for (const k of ['turbo', 'crank', 'sweep', 'dtc', 'warm']) Object.assign(S.tm[k], none);
    S.on.start = false;
    fight.scene(S);
  },

  /* What there is to hear. Without hydraulic pressure nothing moves and nothing makes a noise */
  hear: S => ({
    avionics: S.power ? .15 + (wmmc(S) ? .4 : 0) + (on(S, 'aapCmbt') ? .3 : 0) + (insOn(S) ? .15 : 0) : 0, air: ecsOn(S) ? 1 : 0,
    starter: S.on.start ? 1 : 0, canopy: S.canopy, flaps: S.hyd.a > 1000 ? S.flaps : null, gear: S.hyd.a > 1000 ? S.gear : null, brake: S.hyd.a > 1000 ? S.sb : null,
  }),
  seeker: fight.tone,
  marks: fight.marks,

  running: {
    battSw: 'on', acGenSw: 'on', dcGenSw: 'on', aapCom1: 'on', aapCom2: 'on', aapWmmc1: 'on', aapWmmc2: 'on', aapIns: 'on', aapNav: 'on', aapCmbt: 'on', insKnob: 'nav', intercom: 'on', volCom1: 'mid', volCom2: 'mid', volTcn: 'mid', volMsl: 'mid', warnBrt: 'brt', oxyBrt: 'brt',
    hudCont: 'max', hudBrt: 'max', ufcpBrt: 'max', baroKnob: 'set', clockSw: 'on', commMode: 'tr', commVol: 'mid', startPump: 'on', engCtrl: 'on', startMode: 'start', caging: 'released', throttle: 'idle', abSw: 'on', ecsKnob: 'norm', airTemp: '20',
    shars: 'on', emgHyd: 'on', efcs: 'auto', aaAg: 'aa', ag12: 'ag1', oxyValve: 'open', oxyTube: 'on', gSuit: 'on', seatArm: 'armed', seatPin: 'removed', dtc: 'in', canopyHandle: 'lock', canopySeal: 'seal', masterArm: 'off', mms: 'nav', parkBrake: 'park', gearLever: 'dn', tefSw: 'up', lightSw: 'off', dragChute: 'mid', speedBrake: 'in', toeBrakes: 'released', pedals: 'centre',
    formLt: 'off', antiCol: 'off', antiColCode: 'off', posMode: 'steady', posBrt: 'off', extMaster: 'off',
  },
  flight: { gearLever: 'up', throttle: 'p90', parkBrake: 'norm', extMaster: 'norm', posBrt: 'brt', antiCol: 'anticol', antiColCode: '1', formLt: 'brt' },
});

function digit(sim, id) {
  const S = sim.S, d = DIGIT[id], next = SPOT.hdg[S.thTyped.length];
  if (d !== next) return sim.emit(`Not that one: the heading is 2 2 9, and next is the ${next}.`, 'warn');
  S.thTyped += d;
  if (S.thTyped === SPOT.hdg) { S.thEdit = false; S.thTyped = ''; S.thdg = true; S.tm.align.t = 0; }
}
function crew(f) { return sim => { const S = sim.S; if (!onWheels(S)) sim.emit('Nobody answers: they are on the ground, and you are not.', 'warn'); else if (!standing(S)) sim.emit('Not while the jet rolls. Stop first.', 'warn'); else f(S, sim); }; }
function tower(f) { return sim => { const S = sim.S; if (!S.power || !on(S, 'aapCom1') && !on(S, 'aapCom2')) sim.emit('Nothing in the headset: both radios are off.', 'warn'); else f(S, sim); }; }
