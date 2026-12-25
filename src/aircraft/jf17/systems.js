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

const E = S => S.eng.E, on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const pressed = f => (sim, to) => { if (to === 'in') f(sim, sim.S); };
const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
const r1 = v => Math.round(v * 10) / 10 || 0, two = n => String(Math.max(0, Math.floor(n))).padStart(2, '0'), three = n => String(Math.round(n)).padStart(3, '0');
export const on360 = v => ((v % 360) + 360) % 360;
const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
const WAY = 180 / Math.PI;

/* ---------------- numbers that several pictures share ---------------- one place for each */
export const FIELD = 153, STAND = 229, RUNWAY = 254;                          // feet above the sea, true heading of the stand (page 89), and of runway 25 (113)
export const SPOT = { lat: '4210083', lon: '04228111', alt: '00153', hdg: '229', ch: '199' };      // the kneeboard on page 89: 42°10'08.3" N, 042°28'11.1" E
export const IDLE = 70.5, DRY = 99.2;                                         // % N2 (pages 88 and 120)
const LIGHT = 10, LINE = 60, LETS_GO = 50;                                    // %: fuel and sparks, pump and generators, and where the starter leaves (that one from papers on the RD-33)
export const TANKS = { t1: 1091, t2: 1896, t3: 1069, wings: 1070 };           // lb (page 125)
const INSIDE = 5126;
const SCALE = 40, AZIMUTH = 25;                                               // nm and degrees on the radar page (367)
const REACH = 28, SURE = 19;                                                  // nm: the SD-10 as far as it goes, and as far as he cannot get away from it. The guide's picture shoots at 18.9
const HEAT = 3;                                                               // nm: from there the PL-5E II sees him. Ours

/* where each checklist finds the jet: fuel, the page of the kneeboard, how far the next point is, and what is selected */
const SCENE = { to: { kb: 2, fuel: 4980, wpd: 26, wpb: 262 }, lnd: { kb: 3, fuel: 2140, wpd: 1.2, wpb: 254 }, pl5: { kb: 4, fuel: 3620, wpd: 41, wpb: 20, wpn: 'sd10' }, sd10: { kb: 5, fuel: 4210, wpd: 58, wpb: 310, wpn: 'pl5' }, shut: { kb: 1, fuel: 1830, wpd: .2, wpb: 254 } };

/* ---------------- height, speed, attitude ---------------- */
export const height = S => Math.max(0, S.air.alt - S.air.ground);
export const airborne = S => height(S) > 1;
const onWheels = S => !airborne(S), standing = S => onWheels(S) && S.air.ias < 3;
/* kt a second at most, on the wheels: at idle it only rolls to the runway */
const push = S => S.sw.toeBrakes === 'held' || S.sw.parkBrake === 'park' ? 0 : S.sw.throttle === 'ab' ? 99 : S.sw.throttle === 'mil' ? 7 : S.sw.throttle === 'p90' ? 6 : S.sw.throttle === 'p80' ? 4 : S.air.ias < 20 ? 2 : 0;
export const noseUp = S => onWheels(S) && S.air.ias >= 60 && S.air.pitch > 3;
const leans = S => `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ` + (Math.abs(S.air.bank) < 1 ? 'wings level' : `${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank`);
export const alpha = S => S.air.ias > 40 ? S.air.aoa : .9;                    // the vane hangs a little open while there is no wind
/* the BARO knob: what it is set to, and the height that makes of it. 29.92 is right today */
export const QNH = { low: '29.82', set: '29.92', high: '30.02' };
export const baro = S => S.air.alt + { low: -100, set: 0, high: 100 }[S.sw.baroKnob];
export const feet = n => Math.round(n).toLocaleString('en-US');

/* ---------------- the engine ---------------- */
export const n2 = S => E(S).n2, t4 = S => E(S).egt;                           // %, and Celsius
export const lineUp = S => E(S).lit && n2(S) >= LINE;                          // the pump turns, and so do the generators
export const acOn = S => lineUp(S) && on(S, 'acGenSw'), dcOn = S => lineUp(S) && on(S, 'dcGenSw');
export const ecsOn = S => n2(S) >= LINE && E(S).lit && S.sw.ecsKnob === 'norm';
/* tank 1, the wings and tank 3 empty first, the feed tank stays full to the last */
export const fuelPicture = S => { const rest = Math.max(0, S.fuel - TANKS.t2), full = INSIDE - TANKS.t2; return { total: Math.round(S.fuel), feed: Math.round(Math.min(S.fuel, TANKS.t2)), t: r1(clamp(S.fuel / INSIDE, 0, 1) * 100), f: r1(clamp(S.fuel / TANKS.t2, 0, 1) * 100), t1: r1(clamp(rest / full * 1.15, 0, 1) * 100), t3: r1(clamp(rest / full * 1.6, 0, 1) * 100) }; };
const thin = S => Math.exp(-S.air.alt / 26000);

/* ---------------- what has power ----------------
   The two mission computers feed the displays, the HUD and the keypad, from the battery as well. The radar waits for the generator */
export const wmmc = S => S.power && on(S, 'aapWmmc1') && on(S, 'aapWmmc2');
export const hudOn = S => wmmc(S) && S.sw.hudBrt !== 'off';
export const ufcpOn = S => wmmc(S) && S.sw.ufcpBrt !== 'min';
export const radarOn = S => wmmc(S) && on(S, 'aapCmbt') && acOn(S);
export const smsOn = S => wmmc(S) && on(S, 'aapCmbt');                        // the weapon interface, SAIU, comes with CMBT
export const insOn = S => S.power && on(S, 'aapIns');
export const pump = S => S.power && on(S, 'emgHyd') && n2(S) < LINE;           // the emergency pump runs by itself when the engine does not
export const blink = S => Math.floor(S.rt * 3) % 2 === 0;                     // by your clock, however fast the jet's runs

/* ---------------- attitude ---------------- SHARS is the spare, the INS the real one */
const aligned = S => S.tm.align.ok;
export const navOk = S => insOn(S) && aligned(S) && S.sw.insKnob === 'nav' && on(S, 'aapNav');
export const attOk = S => navOk(S) || S.power && on(S, 'shars') && S.tm.shars.ok;
export const source = S => navOk(S) ? 'NORM' : 'BACKUP';
export const heading = S => attOk(S) ? r1(on360(S.air.hdg)) : 0;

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
const dead = S => !on(S, 'battSw') && !S.gen;                                 // asks the switch, not the wire: it is right the moment it is up again
export const picturesNeed = S => dead(S) ? 'battSw' : !on(S, 'aapWmmc1') ? 'aapWmmc1' : !on(S, 'aapWmmc2') ? 'aapWmmc2' : '';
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
   has tested itself, left to DST and center to INS, which stays until the INS knows its way (pages 88 and 96).
   ============================================================ */
export const upperLeft = S => S.sw.dtc === 'in' && S.dtcNew && !S.dtcDone && dcOn(S) ? 'dtc' : S.pg.l;
export const upperCenter = S => insOn(S) && S.tm.insBit.ok && !aligned(S) ? 'ins' : S.pg.c;
const NORMAL = { nav: { l: 'efis', c: 'rdr', r: 'hsd' }, aa: { l: 'sms', c: 'rdr', r: 'hsd' }, ag: { l: 'sms', c: 'rdr', r: 'hsd' } };
const pagesFor = (S, m) => { Object.assign(S.pg, NORMAL[m], { ll: 'epi1', cl: 'sms', rl: 'afd' }); };
export const epi = S => ({ n2: r1(n2(S)), t4: Math.round(t4(S)), ...fuelPicture(S) });
/* stations 1 to 7: a PL-5E II at each wingtip, two SD-10 under each wing */
const kindOf = S => S.wpn === 'pl5' ? 'PL5' : 'SD10';
export const stores = S => ({ on: smsOn(S) ? 1 : 0, pl5: 2 - S.used.pl5, sd10: 4 - S.used.sd10, wpn: S.sw.mms === 'nav' ? '' : kindOf(S), ok: S.tm.warm.ok ? 1 : 0, blink: S.tm.warm.ok || blink(S) ? 1 : 0, arm: S.sw.masterArm === 'arm' ? 1 : 0, word: { off: 'SAFE', sim: 'SIM', arm: 'RDY' }[S.sw.masterArm], not: S.sw.masterArm === 'arm' && S.sw.mms === 'nav' ? 1 : 0 });          // SAFE as long as MASTER ARM is off (page 108); RDY crossed out while no weapon is chosen (136)
export function leftPicture(S) {
  if (!wmmc(S)) return { on: 0 };
  const up = upperLeft(S), a = S.air, d = { on: 1, up, low: S.pg.ll };
  if (d.low === 'epi1') d.epi = epi(S);
  if (up === 'efis') d.efis = efis(S);
  if (up === 'dst') d.dst = ['lat', 'lon', 'alt'].map(k => SHOWN[k][S.pos[k] ? 1 : 0].replace(/ /g, ''));
  if (up === 'dtc') d.dtc = { box: S.dtcAll ? 1 : 0, go: S.copy ? 1 : 0, left: S.dtcDone ? 0 : 1, out: S.sw.dtc === 'in' ? 0 : 1 };
  if (up === 'sms') d.sms = stores(S);
  return d;
}
const efis = S => { const a = S.air, ok = attOk(S); return { ok: ok ? 1 : 0, src: source(S), align: S.power && on(S, 'shars') && !S.tm.shars.ok && !navOk(S) && blink(S) ? 1 : 0, hdg: heading(S), pitch: ok ? r1(a.pitch) : 0, bank: ok ? r1(a.bank) : 0, aoa: alpha(S).toFixed(1), ias: Math.round(a.ias), mach: a.mach.toFixed(2), alt: Math.round(baro(S)), vs: r1(a.vs / 100), qnh: QNH[S.sw.baroKnob] }; };
export const insMode = S => S.sw.insKnob === 'stby' ? 'STBY' : S.sw.insKnob === 'gc' ? 'GC' : aligned(S) ? S.sw.insKnob === 'nav' ? 'NAV' : blink(S) ? 'FAST' : '' : 'FAST';
export const remain = S => { const t = aligned(S) || !['fast', 'nav'].includes(S.sw.insKnob) ? 0 : S.thdg ? Math.ceil(S.tm.align.need - S.tm.align.t) : Math.ceil(S.early); return `00:${two(t / 60)}:${two(t % 60)}`; };
export function centerPicture(S) {
  if (!wmmc(S)) return { on: 0 };
  const up = upperCenter(S), d = { on: 1, up, low: S.pg.cl, sms: stores(S), soi: S.soi === 'c' ? 1 : 0 };
  if (up === 'ins') d.ins = { mode: insMode(S), nav: aligned(S) && S.sw.insKnob === 'nav' ? 1 : 0, rem: remain(S), lat: SHOWN.lat[S.pos.lat ? 1 : 0].slice(0, 6), lon: SHOWN.lon[S.pos.lon ? 1 : 0].slice(0, 7), alt: SHOWN.alt[S.pos.alt ? 1 : 0].replace(/ /g, ''), hdg: S.thEdit ? S.thTyped.padEnd(3, '-') : S.thdg ? SPOT.hdg : '000', edit: S.thEdit ? 1 : 0 };
  if (up === 'rdr') d.rdr = radar(S);
  return d;
}
/* the airfields around, as the guide's pictures list them: number, miles, bearing, height, ILS and TACAN */
export const AIRFIELDS = [['00', 0, 131, 153, '', ''], ['50', 18, 48, 43, 'Y', 'Y'], ['51', 1, 187, 148, 'Y', 'Y'], ['52', 30, 7, 59, '', ''], ['53', 72, 70, 44, '', ''], ['54', 51, 354, 33, 'Y', 'Y']];
export function rightPicture(S) {
  if (!wmmc(S)) return { on: 0 };
  const d = { on: 1, up: S.pg.r, low: S.pg.rl };
  if (d.up === 'hsd') d.hsd = { hdg: heading(S), nav: navOk(S) ? 1 : 0, dist: S.wpd.toFixed(1), brg: Math.round(on360(S.wpb)) % 360, tcn: on(S, 'aapNav') ? 1 : 0 };
  if (d.up === 'clnk') d.clnk = { mode: S.mast ? 'MAST' : 'SLAV', net: S.net ? 'ON' : 'OFF' };
  return d;
}
const engineSays = S => `N2 ${n2(S).toFixed(1)} %, T4 ${t4(S).toFixed(0)} \u00b0C, fuel ${feet(S.fuel)} lb`;
const storesSay = S => !smsOn(S) ? 'SMS OFF' : S.sw.mms === 'nav' ? `SMS, ${stores(S).word}${stores(S).not ? ' crossed out' : ''}` : `${kindOf(S)} ON${S.tm.warm.ok ? '' : ' blinks'}, ${stores(S).word}`;
export function leftSays(S) {
  if (!wmmc(S)) return 'dark';
  const up = upperLeft(S), low = S.pg.ll === 'epi1' ? ', ' + engineSays(S) : '';
  if (up === 'efis') return (attOk(S) ? `EFIS ${source(S)}: ${leans(S)}, heading ${three(Math.round(heading(S)) % 360)}\u00b0, ${S.air.ias.toFixed(0)} kt, ${feet(baro(S))} ft` : S.power && on(S, 'shars') ? 'EFIS: SHARS ALIGN blinks' : 'EFIS: no pitch lines') + low;
  if (up === 'dtc') return (S.copy ? 'DTC TRANS' : S.sw.dtc === 'in' ? 'DTC LOCKED' : 'NO DTC') + (S.dtcAll ? ', all boxed' : S.dtcDone ? ', nothing left to load' : '') + low;
  if (up === 'dst') return 'DST' + low;
  if (up === 'sms') return storesSay(S) + low;
  return 'MENU' + low;
}
export function centerSays(S) {
  if (!wmmc(S)) return 'dark';
  const up = upperCenter(S);
  if (up === 'ins') return `INS ${S.sw.insKnob === 'fast' && aligned(S) ? 'FAST blinks' : insMode(S)}, ` + (aligned(S) && S.sw.insKnob === 'nav' ? 'aligned' : `REMAIN ${remain(S)}`) + (S.thEdit ? `, THDG ${S.thTyped.padEnd(3, '-')}` : S.thdg ? ', THDG 229' : ', THDG 000') + (S.pg.cl === 'sms' && smsOn(S) ? `. ${stores(S).pl5} PL-5E II, ${stores(S).sd10} SD-10` : '');
  if (up !== 'rdr') return 'MENU';
  const d = radar(S);
  if (d.off) return 'RDR OFF';
  if (!d.tx) return `${d.mode}, STBY, ${storesSay(S)}`;
  return `${d.mode}, 40 nm, ` + (d.lock ? `STT, ${d.rng.toFixed(1)} nm, closing ${S.closing} kt` : d.bug ? `a circle on him, ${d.rng.toFixed(1)} nm` : d.seen ? 'a contact' : 'nobody') + (S.soi === 'c' ? ', asterisk' : '');
}
export const rightSays = S => !wmmc(S) ? 'dark' : S.pg.r === 'hsd' ? `HSD, heading ${three(Math.round(heading(S)) % 360)}\u00b0` + (navOk(S) ? `, ${S.wpd.toFixed(1)} nm to the next point` : '') : S.pg.r === 'clnk' ? `CLINK: NET ${S.net ? 'ON' : 'OFF'}, MODE ${S.mast ? 'MAST' : 'SLAV'}` : 'MENU';

/* ============================================================
   RADAR AND MISSILES
   ============================================================ */
const az = S => S.bogey ? off180(S.bogey.brg - S.air.hdg) : 0, el = S => S.bogey ? Math.atan2(S.bogey.alt - S.air.alt, S.bogey.rng * 6076) * WAY : 0;
export const range = S => S.bogey ? S.bogey.rng : 0;
export const fights = S => wmmc(S) && S.sw.mms === 'aa';
const transmits = S => radarOn(S) && S.tx, contact = S => transmits(S) && !!S.bogey && !S.gone && S.bogey.rng < SCALE && Math.abs(az(S)) < 50;
export const seen = S => contact(S) && S.tm.sweep.ok;
const flight = r => along([[4, 9], [9, 20], [12.3, 28], [19, 29], [28, 42]], r);           // seconds in the air (pages 369 and 370)
export const tof = S => S.fly ? Math.max(0, S.tof * (1 - S.tm.hit.t / S.tm.hit.need)) : S.bogey ? flight(S.bogey.rng) : 0;
/* the seconds until it hits are yours, however fast the jet's clock runs. And a hit is worth looking at */
export const down = S => S.gone && S.rt - S.goneAt > 3;
export const onWay = S => S.fly ? `On its way: ${Math.max(1, Math.ceil(tof(S)))} s to go.` : S.gone && !down(S) ? 'A hit.' : '';
export const toa = S => S.fly && !S.tm.act.ok ? Math.max(0, Math.ceil(S.toa * (1 - S.tm.act.t / S.tm.act.need))) : 0;
/* the circle hangs under the cross. It is small while he is far away, and opens wide once he cannot get out of the way any more */
const RING = -1.65;
export const sure = S => S.bogey && S.bogey.rng <= SURE;
const NARROW = 1.3, OPEN = 6.3;                                               // both, and how far under, are measured on pages 369 and 370
const wide = S => S.bogey && S.lock && sure(S) ? OPEN : NARROW;
export const inRing = S => S.lock && !!S.bogey && Math.hypot(az(S), el(S) - S.air.pitch - RING) < NARROW - .1;
export const inReach = S => !!S.bogey && S.bogey.rng <= REACH;
export const shoot = S => S.lock && sure(S) && Math.hypot(az(S), el(S) - S.air.pitch - RING) < wide(S) && S.sw.masterArm === 'arm' && S.wpn === 'sd10' && S.tm.warm.ok && !S.fly && !S.gone;
function radar(S) {
  const b = S.bogey, d = { off: radarOn(S) ? 0 : 1, mode: S.sw.mms === 'aa' ? 'TWS' : 'RWS', tx: S.tx ? 1 : 0, ias: Math.round(S.air.ias), hdg: Math.round(heading(S)) % 360, alt: Math.round(baro(S)), pitch: attOk(S) ? r1(S.air.pitch) : 0, bank: attOk(S) ? r1(S.air.bank) : 0, path: S.air.ias < 30 ? 0 : r1(Math.atan2(S.air.vs, S.air.ias * 101) * WAY - (attOk(S) ? S.air.pitch : 0)), wide: S.sw.mms === 'aa' ? AZIMUTH : 60 };
  if (d.off || !d.tx) return d;
  d.sweep = r1(((S.rt * 24) % 100 < 50 ? (S.rt * 24) % 50 : 50 - (S.rt * 24) % 50) - 25);
  d.mx = 9; d.mr = 26;                                                        // where the marker waits
  if (!seen(S)) return d;
  Object.assign(d, { seen: 1, x: r1(az(S)), rng: r1(b.rng), ft: Math.round(b.alt / 1000), vr: S.closing, tti: `0:${two(flight(b.rng))}`, asp: S.gone ? '' : '18R' });
  if (S.marker || S.bug || S.lock) { d.mx = d.x; d.mr = d.rng; }
  if (S.bug || S.lock) Object.assign(d, { bug: 1, dotX: r1(clamp(az(S) * 1.4, -20, 20)), far: REACH, sure: SURE, near: 2 });
  if (S.lock) d.lock = 1;
  return d;
}
/* ---- the PL-5E II looks as soon as it is selected and warm. T2 lets its eye go, and then it holds on to what it finds */
export const looks = S => fights(S) && smsOn(S) && S.wpn === 'pl5' && S.tm.warm.ok && airborne(S) && !S.fly && !S.gone && S.used.pl5 < 2;
const EYE = -4;                                                               // degrees under the cross, clear of the flight path marker (page 366 has it a little under that one)
export const inEye = S => looks(S) && !!S.bogey && Math.hypot(az(S), el(S) - S.air.pitch - EYE) < 1.5;
export const has = S => looks(S) && S.free && !!S.bogey && S.bogey.rng <= HEAT + .8 && (S.held5 || inEye(S)) && Math.abs(az(S)) < 12;
/* why S3 does nothing, or '' : the switch that stands in the way comes first */
export function shotNeeds(S, k) {
  if (S.fly || S.gone) return '';
  const dark = picturesNeed(S);
  if (dark) return dark;
  if (S.sw.masterArm !== 'arm') return 'masterArm';
  if (S.sw.mms !== 'aa') return 'mms';
  if (S.wpn !== k) return 'mslType';
  return k === 'pl5' ? '' : lockNeeds(S);
}
export const eyeNeeds = S => S.fly || S.gone ? '' : shotNeeds(S, 'pl5') || (S.free ? '' : 'cage');
export const lockNeeds = S => S.lock || S.fly || S.gone ? '' : S.sw.mms !== 'aa' ? 'mms' : !on(S, 'aapCmbt') ? 'aapCmbt' : S.pg.c !== 'rdr' ? 'osbCenD2' : !S.tx ? 'osbCenU3' : S.soi !== 'c' ? 'ssSw' : S.marker || S.bug ? 'tdc' : 'tdcSlew';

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
  const a = S.air, ok = attOk(S), h = height(S), m = S.sw.mms, hunts = m === 'aa', path = a.ias < 30 ? 0 : Math.atan2(a.vs, a.ias * 101) * WAY;
  const d = { on: 1, dim: S.sw.hudCont === 'min' ? 1 : 0, mode: { nav: 'NAV', aa: 'INTC', ag: 'A/G' }[m], sub: !hunts ? '' : S.lock ? 'STT' : 'TWS', arm: { off: 'SAFE', arm: 'WPN RDY', sim: 'SIM' }[S.sw.masterArm], mach: a.mach.toFixed(2), g: r1(a.g).toFixed(1), gm: r1(S.gm).toFixed(1), aoa: Math.round(alpha(S)),
    fuel: Math.round(S.fuel), ok: ok ? 1 : 0, hdg: heading(S), pitch: ok ? r1(a.pitch) : 0, bank: ok ? r1(a.bank) : 0, path: r1(ok ? path - a.pitch : 0), warn: S.caution.masterCaution ? 1 : 0, time: local(S), wp: two(S.wp), wpd: navOk(S) ? S.wpd.toFixed(1) : '0.0' };
  if (a.ias < 30) d.path = 0;
  if (!hunts || !S.lock && !S.bug) d.dt = navOk(S) && a.tas > 60 ? `+${two(Math.min(99, S.wpd / a.tas * 60))}:${two(S.wpd / a.tas * 3600 % 60)}` : '--:--';
  if (S.gear === 1 && !hunts) d.e = r1(clamp((BRACKET - alpha(S)) * .35, -3, 3));                  // the marker sits in the E at 10 degrees: over it he is fast, under it slow
  if (navOk(S) && !hunts && airborne(S)) d.wx = r1(clamp(off180(S.wpb - a.hdg), -7, 7));
  if (S.soi === 'h') d.soi = 1;                                               // the asterisk, when S1 has put it here
  const b = S.bogey;
  if (b && !S.gone && hunts && ok) {
    const x = az(S), y = el(S) - a.pitch;
    if (Math.abs(x) < 8.5 && Math.abs(y) < 9) Object.assign(d, { bx: r1(x), by: r1(y), big: r1(clamp(4 / b.rng, .2, 4)) });       // the jet itself, a speck
    if (S.lock || S.bug && seen(S)) {
      const s = Math.max(Math.abs(x) / 8, Math.abs(y) / 8.5, 1);
      Object.assign(d, { td: 1, tx: r1(x / s), ty: r1(y / s), away: s > 1 ? 1 : 0, sec: Math.round(S.fly ? toa(S) : flight(b.rng)), rng: b.rng.toFixed(1), vr: S.closing, asp: '18R', word: S.fly ? 'TOA' : 'TOF', in: S.lock && !S.fly ? sure(S) ? 2 : inReach(S) ? 1 : 0 : 0 });
      if (S.wpn === 'sd10') { const w = wide(S), e = Math.max(1, Math.hypot(x, y - RING) / 3.6); Object.assign(d, { ring: S.fly ? OPEN : w, ry: RING, dx: r1(x / e), dy: r1(RING + (y - RING) * .6 / e), shoot: shoot(S) ? 1 : 0 }); }
    }
  }
  if (S.fly && S.wpn === 'sd10' && !d.td) d.word = '';
  if (looks(S) || S.fly && S.wpn === 'pl5') Object.assign(d, S.fly ? {} : has(S) && b ? { eye: 2, ex: r1(az(S)), ey: r1(el(S) - a.pitch) } : { eye: 1, ex: 0, ey: EYE });
  if (S.fly) d.shot = r1(S.tm.hit.t / S.tm.hit.need * 100);
  if (S.gone) d.hit = 1;
  return d;
}
export const speedPicture = S => ({ on: hudOn(S) ? 1 : 0, ias: r1(S.air.ias) });
export const altPicture = S => { const h = height(S); return { on: hudOn(S) ? 1 : 0, alt: Math.round(baro(S)), ra: hudOn(S) && h < 15000 ? String(Math.round(h)) : '', vs: Math.round(S.air.vs / 100) || 0 }; };
export const speedSays = S => hudOn(S) ? `${S.air.ias.toFixed(0)} kt` : 'dark';
export const altSays = S => hudOn(S) ? `${feet(baro(S))} ft` + (altPicture(S).ra ? `, RA ${altPicture(S).ra} ft` : '') : 'dark';
export function hudSays(S) {
  const d = hudPicture(S);
  if (!d.on) return 'dark';
  const all = `${d.mode}${d.sub ? ' ' + d.sub : ''}: ` + (d.ok ? `${leans(S)}, heading ${three(Math.round(d.hdg) % 360)}\u00b0` : 'no pitch lines') + `, \u03b1 ${d.aoa}, ${d.arm}`;
  if (d.hit) return all + ', a hit';
  if (S.fly) return all + (S.wpn === 'sd10' && S.lock ? `, TOA ${toa(S)} s` : `, ${Math.ceil(tof(S))} s to the hit`);
  if (d.eye) return all + (d.eye === 2 ? ', the small circle is on him' : inEye(S) ? ', he is in the small circle' : ', the small circle waits');
  if (d.td) return all + `, box ${d.away ? 'at the edge' : Math.hypot(d.tx, d.ty - RING) < d.ring ? 'in the circle' : 'beside the circle'}, ${d.rng} nm` + (d.shoot ? ', SHOOT' : '');
  return all + (d.e !== undefined && airborne(S) ? `, marker ${Math.abs(d.e) < .5 ? 'inside the E' : d.e > 0 ? 'over the E' : 'under the E'}` : '') + (d.warn ? ', WARN' : '');
}

const lamp = f => S => S.power && !!f(S), never = () => false;
const LEVER = { off: 0, idle: 0, p80: (80 - IDLE) / (DRY - IDLE), p90: (90 - IDLE) / (DRY - IDLE), mil: 1, ab: 1 };
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Rtn', 'Hns', 'L2', 'L3', 'R1', 'R3', 'R4'].map(k => 'ufcp' + k), QUICK = [...KEYS, 'osbCenL2', 'osbCenR4', 'osbCenR5'];
/* A key that is wanted twice running has to answer twice: it lets go quickly, and a second press while it is still in counts as well */
const quick = f => (sim, to) => { if (to === 'in' || !sim.S.letGo) f(sim, sim.S); };
/* the button beside a word on a display; dark ones have no word */
const osb = f => (sim, S) => wmmc(S) ? f(sim, S) : sim.emit('The display is dark: it waits for WMMC1 and WMMC2.', 'warn');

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
    warm: { need: 6, run: S => fights(S) && smsOn(S) && !!S.wpn, clear: S => S.fresh || !smsOn(S) },
    sweep: { need: 2, run: contact, clear: S => !contact(S) },
    act: { need: S => (S.toa || 8) * Math.max(1, S.rate || 1), run: S => S.fly && S.wpn === 'sd10', clear: S => !S.fly && !S.gone },       // your seconds, however fast the clock runs
    hit: { need: S => (S.tof || 8) * Math.max(1, S.rate || 1), run: S => S.fly, clear: S => !S.fly && !S.gone },
  },
  align: 'align',
  hyd: { a: ['E', 3000], b: ['E', 3000] },
  springs: { yawTrim: { to: 'mid', after: 1.2 } },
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
    wpn: 'pl5', fresh: false, tx: false, soi: 'c', marker: false, bug: false, lock: false, free: false, held5: false, used: { pl5: 0, sd10: 0 }, bogey: null, closing: 0, fly: false, tof: 0, toa: 0, gone: false, goneAt: 0, cleared: '', turned: false, knob: 0, away: 99,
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
      if (airborne(S)) return sim.emit(S.sw.mms === 'aa' ? 'It steps to the next missile of the same kind. They are all alike today.' : 'In the air this button steps from missile to missile.', 'warn');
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
    trimPitch: pressed((sim, S) => { if (!S.trim.p) sim.emit('It is at neutral already.', 'warn'); S.trim.p = 0; }),
    trimRoll: pressed((sim, S) => { if (!S.trim.r) sim.emit('It is at neutral already.', 'warn'); S.trim.r = 0; }),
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
    osbCenU3: pressed(osb((sim, S) => {
      if (upperCenter(S) !== 'rdr' || !radarOn(S)) return sim.emit(upperCenter(S) === 'rdr' ? 'The radar has no power.' : 'STBY is on the radar page. It is not up.', 'warn');
      if (onWheels(S) && !S.tx) return sim.emit('Not on the ground: people walk past that nose.', 'warn');
      S.tx = !S.tx; S.marker = S.bug = false; if (S.lock) { S.lock = false; lost(sim); }
    })),
    osbRightD4: pressed(osb((sim, S) => { S.pg.r = 'clnk'; })),
    /* ---------- INS ---------- */
    insKnob(sim) { sim.S.knob = 1.2; },                                       // you pass others on the way round: it only speaks where the knob stays
    /* CMBT wakes everything there is for a fight, also what should have been on long ago (page 20) */
    aapCmbt(sim, to) {
      if (to !== 'on') return;
      for (const k of ['aapCom1', 'aapCom2', 'aapWmmc1', 'aapWmmc2', 'aapIns', 'aapNav']) sim.set(k, 'on');
      if (sim.S.power && !E(sim.S).lit) sim.emit('Without cooling air from the engine these get hot.', 'warn');
    },
    /* ---------- throttle and stick, in the fight ---------- */
    mms(sim, to) { const S = sim.S; pagesFor(S, to); S.soi = 'c'; S.fresh = true; if (to !== 'aa') { S.free = S.held5 = S.marker = S.bug = false; if (S.lock) { S.lock = false; lost(sim); } } },
    masterArm(sim, to) { if (to === 'arm' && onWheels(sim.S)) sim.emit('Not on the ground.', 'warn'); },
    mslType: pressed((sim, S) => { if (S.sw.mms !== 'aa') return sim.emit('It only chooses in the AA master mode: T1 up.', 'warn'); if (S.fly) return sim.emit('One is on its way. Wait.', 'warn'); S.wpn = S.wpn === 'pl5' ? 'sd10' : 'pl5'; S.fresh = true; S.free = S.held5 = false; }),
    ssSw: pressed((sim, S) => {                                                 // aft: in AA always the center display, else HUD and center display in turn (page 137)
      if (S.sw.mms === 'aa' && S.soi === 'c') sim.emit('The asterisk is on the center display already.', 'warn');
      S.soi = S.sw.mms === 'aa' || S.soi === 'h' ? 'c' : 'h';
    }),
    tdcSlew: pressed((sim, S) => { const no = S.lock ? 'He is locked already.' : !transmits(S) ? 'Nothing to put it on: the radar is in standby.' : S.soi !== 'c' ? 'It moves nothing: the asterisk is not on the center display. S1 AFT.' : !seen(S) ? 'Nobody there yet. Give the antenna a moment.' : ''; if (no) return sim.emit(no, 'warn'); S.marker = true; }),
    tdc: pressed((sim, S) => {
      const say = t => sim.emit(t, 'warn');
      if (S.lock) return say('He is locked already.');
      if (!transmits(S)) return say('Nothing to bug: the radar is in standby.');
      if (S.soi !== 'c') return say('The asterisk is not on the center display. S1 AFT.');
      if (!S.marker) return say('The marker is not on him. Move it there first.');
      if (!seen(S)) return say('Nobody there yet. Give the antenna a moment.');
      if (S.bug) S.lock = true; else S.bug = true;
    }),
    cage: pressed((sim, S) => { if (!looks(S)) return sim.emit(S.wpn === 'pl5' ? 'The missile is not awake yet.' : 'That is for the PL-5E II. It is not selected.', 'warn'); if (S.free) return sim.emit('Its eye is free already.', 'warn'); S.free = true; }),
    scSw: pressed((sim, S) => { if (!S.lock) return S.fly || S.gone ? null : sim.emit('Nothing is locked.', 'warn'); S.lock = S.bug = S.marker = false; lost(sim); }),
    wpnRel: pressed((sim, S) => {
      const say = t => sim.emit(t, 'warn');
      if (onWheels(S)) return say('Not on the ground.');
      if (S.sw.masterArm !== 'arm') return say('Nothing leaves the rail: MASTER ARM is not at ARM.');
      if (S.sw.mms !== 'aa') return say('No missile is selected: T1 up, for AA.');
      if (S.gone) return say('He is down already.');
      if (S.fly) return say('One is on its way. Wait.');
      if (!S.tm.warm.ok) return say('The missile is still warming up.');
      if (S.wpn === 'pl5') { if (!S.free) return say('Its eye is still caged: T2 first.'); if (!has(S)) return say('It does not see him yet. Bring him into the small circle.'); launch(S, 7); return sim.emit('Missile away.', 'good'); }
      if (!S.lock) return say('Without a lock it would fly off like a mad dog and take the first jet it meets. Lock him.');
      if (!inReach(S)) return say('He is out of reach. Wait for SHOOT.');
      if (!shoot(S)) return say(sure(S) ? 'The box is outside the circle.' : 'He could still turn away from it. Wait for SHOOT.');
      launch(S, Math.round(flight(S.bogey.rng))); sim.emit('Missile away.', 'good');
    }),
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
    if (S.tm.insBit.ok && !S.tested) { S.tested = true; if (!aligned(S)) { S.pg.l = 'dst'; S.pg.ll = 'epi1'; S.pg.c = 'ins'; S.pg.cl = 'sms'; } }
    S.away = insOn(S) ? 0 : Math.min(99, S.away + dt);                        // switched off for a moment, its gyros keep turning
    if (S.away > 15) { S.tested = false; S.thEdit = false; S.thTyped = ''; }
    S.early = insOn(S) && S.tm.insBit.ok && ['fast', 'nav'].includes(L.insKnob) ? Math.max(31, S.early - used) : 40;                 // without the heading it starts again once that is in
    if (S.knob > 0 && (S.knob -= real) <= 0 && insOn(S) && !aligned(S)) {
      const k = L.insKnob, say = k === 'gc' ? 'GC takes far longer. FAST is enough when you know your heading.' : k !== 'fast' && k !== 'nav' ? '' : !S.tm.insBit.ok ? 'It is still testing itself.' : !(S.pos.lat && S.pos.lon && S.pos.alt) ? 'It does not know where it stands yet. Position and height come first.' : '';
      if (say) sim.emit(say, 'warn');
    }
    if (S.tm.dtc.ok && S.copy) { S.copy = S.dtcAll = false; S.dtcDone = true; S.pg.l = 'dtc'; }
    S.fresh = false;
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
    /* ---------- somebody to shoot at ---------- */
    if (!S.bogey && airborne(S)) S.bogey = a.scene === 'pl5' ? { rng: 4.6, brg: a.hdg + 14, alt: a.alt - 250, hdg: a.hdg + 14 } : a.scene === 'sd10' ? { rng: 38.5, brg: a.hdg + 13, alt: a.alt + 3000, hdg: a.hdg + 193 } : null;
    const b = S.bogey;
    if (b) {
      /* no nearer than this until you are ready for him: reading takes as long as it takes */
      const far = a.scene === 'pl5' ? S.fly ? 1.4 : inEye(S) ? 2.2 : 3.6 : S.fly ? 5 : !S.lock ? 32 : inRing(S) ? 12 : 29, v = a.scene === 'pl5' ? .05 : .3, pace = S.fly || S.gone ? real || dt : dt;           // the shot goes by your clock, and so does he
      if (!S.gone) b.rng = Math.max(Math.min(b.rng, far), b.rng - v * clamp((b.rng - far) / 1.5, 0, 1) * pace);
      S.closing = a.scene === 'pl5' ? 120 : 1080;
      if (S.gone) b.alt = Math.max(0, b.alt - 180 * pace);
    }
    if (S.lock && !transmits(S)) { S.lock = S.bug = S.marker = false; lost(sim); }
    S.held5 = has(S);
    if (S.tm.hit.ok && S.fly) { S.fly = false; S.gone = true; S.goneAt = S.rt; S.lock = S.bug = S.marker = false; sim.emit('Hit. He goes down burning.', 'good'); }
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
      uf: 'main', ch: '199', pos: { lat: true, lon: true, alt: true }, hns: true, mast: true, net: true, iff: { int: true, trs: true }, thdg: true, tested: true, dtcNew: true, dtcDone: true, trim: sc === 'to' ? { p: 1, r: 1, y: -1 } : { p: 0, r: 0, y: 0 }, wpn: w.wpn || 'pl5' });
    pagesFor(S, L.mms);
    E(S).n2 = IDLE + (DRY - IDLE) * LEVER[L.throttle]; E(S).gen = true;
    for (const k of ['turbo', 'crank', 'sweep', 'dtc', 'warm', 'act', 'hit']) Object.assign(S.tm[k], none);
    S.on.start = false;
  },

  /* What there is to hear. Without hydraulic pressure nothing moves and nothing makes a noise */
  hear: S => ({
    avionics: S.power ? .15 + (wmmc(S) ? .4 : 0) + (on(S, 'aapCmbt') ? .3 : 0) + (insOn(S) ? .15 : 0) : 0, air: ecsOn(S) ? 1 : 0,
    starter: S.on.start ? 1 : 0, canopy: S.canopy, flaps: S.hyd.a > 1000 ? S.flaps : null, gear: S.hyd.a > 1000 ? S.gear : null, brake: S.hyd.a > 1000 ? S.sb : null,
  }),
  /* the PL-5E II in the headset: a growl while it looks, a high tone when it has him */
  seeker: S => !looks(S) ? null : has(S) ? 'lock' : 'growl',

  running: {
    battSw: 'on', acGenSw: 'on', dcGenSw: 'on', aapCom1: 'on', aapCom2: 'on', aapWmmc1: 'on', aapWmmc2: 'on', aapIns: 'on', aapNav: 'on', aapCmbt: 'on', insKnob: 'nav', intercom: 'on', volCom1: 'mid', volCom2: 'mid', volTcn: 'mid', volMsl: 'mid', warnBrt: 'brt', oxyBrt: 'brt',
    hudCont: 'max', hudBrt: 'max', ufcpBrt: 'max', baroKnob: 'set', clockSw: 'on', commMode: 'tr', commVol: 'mid', startPump: 'on', engCtrl: 'on', startMode: 'start', caging: 'released', throttle: 'idle', abSw: 'on', ecsKnob: 'norm', airTemp: '20',
    shars: 'on', emgHyd: 'on', efcs: 'auto', aaAg: 'aa', ag12: 'ag1', oxyValve: 'open', oxyTube: 'on', gSuit: 'on', seatArm: 'armed', seatPin: 'removed', dtc: 'in', canopyHandle: 'lock', canopySeal: 'seal', masterArm: 'off', mms: 'nav', parkBrake: 'park', gearLever: 'dn', tefSw: 'up', lightSw: 'off', dragChute: 'mid', speedBrake: 'in', toeBrakes: 'released', pedals: 'centre',
    formLt: 'off', antiCol: 'off', antiColCode: 'off', posMode: 'steady', posBrt: 'off', extMaster: 'off',
  },
  flight: { gearLever: 'up', throttle: 'p90', parkBrake: 'norm', extMaster: 'norm', posBrt: 'brt', antiCol: 'anticol', antiColCode: '1', formLt: 'brt' },
});

function launch(S, t) { S.used[S.wpn]++; S.fly = true; S.tof = t; S.toa = Math.max(6, Math.round(t * .45)); for (const k of ['act', 'hit']) { S.tm[k].t = 0; S.tm[k].ok = false; } }
/* let go of him while the missile still needs your radar, and it flies past */
function lost(sim) {
  const S = sim.S; if (!S.fly || S.wpn !== 'sd10' || S.tm.act.ok) return;
  S.fly = false; if (S.used.sd10 >= 4) S.used.sd10 = 0;
  sim.emit('Too early: the missile still followed your radar, and now it is lost. Lock him again for the next one.', 'warn');
}
function digit(sim, id) {
  const S = sim.S, d = DIGIT[id], next = SPOT.hdg[S.thTyped.length];
  if (d !== next) return sim.emit(`Not that one: the heading is 2 2 9, and next is the ${next}.`, 'warn');
  S.thTyped += d;
  if (S.thTyped === SPOT.hdg) { S.thEdit = false; S.thTyped = ''; S.thdg = true; S.tm.align.t = 0; }
}
function crew(f) { return sim => { const S = sim.S; if (!onWheels(S)) sim.emit('Nobody answers: they are on the ground, and you are not.', 'warn'); else if (!standing(S)) sim.emit('Not while the jet rolls. Stop first.', 'warn'); else f(S, sim); }; }
function tower(f) { return sim => { const S = sim.S; if (!S.power || !on(S, 'aapCom1') && !on(S, 'aapCom2')) sim.emit('Nothing in the headset: both radios are off.', 'warn'); else f(S, sim); }; }
