/* ============================================================
   MIRAGE 2000C · SYSTEMS
   What each switch does. The battery wakes the caution panel, an electric pump (EP) gives a little
   hydraulic pressure before the engine can, and a small gas turbine turns the M53. From 10 % that takes
   its own fuel, at 60 % the alternators come on line and with them everything that has a picture: HUD
   (VTH), radar screen (VTB), weapon panels (PCA and PPA). The inertial unit (UNI) then wants to be told
   where it stands, on the keys of the PCN, and eight minutes of peace. Figures, and which light is on
   when, are from Chuck's Mirage 2000C guide, parts 3 to 9 and 13: its pictures on pages 28, 39, 40, 74
   to 92, 136, 164, 214 to 227 and 374 show the cockpit at every stage. Fuel is in kilograms.
   What is shot at, and with what, is in combat.js.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';
import { aspect, azOf, closure, glass } from '../kit/fight.js';
import * as fight from './combat.js';
import { bus, airborne, blink, mode, inAir, radarOn, emitting, contact, locked, man, alive, gone, range, left, scale, sees, rings, tir, zone, type, impact, flying, flight, tracer, marks, cue, dom, inDrum } from './combat.js';
export * from './combat.js';

const E = S => S.eng.E, on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const pressed = f => (sim, to) => { if (to === 'in') f(sim, sim.S); };
const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
const r1 = v => Math.round(v * 10) / 10 || 0, r2 = v => Math.round(v * 100) / 100 || 0, two = n => String(Math.floor(n)).padStart(2, '0'), three = n => String(Math.round(n)).padStart(3, '0');
export const on360 = v => ((v % 360) + 360) % 360;
const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
const WAY = 180 / Math.PI;

/* The same switch in two photos is one switch: its name on the main panel, and its name on the photo `fight`. Whichever is moved takes the other with it, and if the jet puts
   the one back, the other goes back too. A drill's set-up names the first; its steps name the one that is in their picture */
export const TWINS = { masterArm: 'fArm', pca530: 'f530', missileSel: 'fSel', s530Salvo: 'fPar', s530Fire: 'fAut' };
const twinned = on => { for (const [a, b] of Object.entries(TWINS)) { const was = on[a], same = sim => { sim.S.sw[b] = sim.S.sw[a]; }; on[a] = (sim, to) => { if (was) was(sim, to); same(sim); }; on[b] = (sim, to) => { sim.set(a, to); same(sim); }; } return on; };
const follow = S => { for (const a in TWINS) S.sw[TWINS[a]] = S.sw[a]; };

/* ---------------- numbers that several pictures share ---------------- one place for each */
export const RUNWAY = 250, STAND = 160;                                      // the runway, and the taxiway to it
export const INSIDE = 3165, OUTSIDE = 990;                                   // kg, from the sign-out sheet on page 87: its own tanks, and the one under the belly
export const IDLE = 50.4;                                                    // % N. The guide has no figure for it, only 45 as the lowest and the alternators at 60: a start runs up past 60 and settles back near 50
const LIGHT = 10, GEN = 60, OVER = 62.5, STARTER_OUT = 45;                                // %: fuel, alternators, and where the starter lets go
export const COARSE = 240, ALIGN = 480;                                      // seconds: the first half of the alignment, and all of it
const REACH = 5000;                                                          // ft: as high as the radar altimeter sees

/* where each checklist finds the jet: fuel, the page of the kneeboard, and how far the next point is */
const SCENE = { to: { kb: 2, fuel: 4010, wpd: 34, wpb: 262 }, lnd: { kb: 3, fuel: 1720, wpd: 3.4, wpb: 250 }, mag: { kb: 4, fuel: 2850, wpd: 41, wpb: 330 }, magr: { kb: 4, fuel: 2850, wpd: 41, wpb: 330 }, s530: { kb: 5, fuel: 3420, wpd: 58, wpb: 118 }, gun: { kb: 6, fuel: 2850, wpd: 41, wpb: 330 }, gunr: { kb: 6, fuel: 2850, wpd: 41, wpb: 330 }, def: { kb: 7, fuel: 2900, wpd: 52, wpb: 90 }, shut: { kb: 1, fuel: 1480, wpd: .3, wpb: 250 } };

/* ---------------- height, speed, attitude ---------------- */
export const height = S => Math.max(0, S.air.alt - S.air.ground);
const onWheels = S => !airborne(S), standing = S => onWheels(S) && S.air.ias < 3;
/* kt a second at most, on the wheels: at idle it only rolls to the runway */
const push = S => S.sw.toeBrakes === 'held' || S.sw.parkBrake === 'up' ? 0 : S.sw.throttle === 'ab' ? 99 : S.sw.throttle === 'mil' ? 6 : S.air.ias < 20 ? 2 : 0;
/* the wide wing holds the nose up long after the main wheels are down */
export const noseUp = S => onWheels(S) && S.air.ias >= 60 && S.air.pitch > 3;
export const adiSays = S => `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ` + (Math.abs(S.air.bank) < 1 ? 'wings level' : `${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank`);

/* ---------------- the engine, as its dials show it ---------------- */
export const n1 = S => E(S).n2;
export const tt7 = S => E(S).egt;                                            // Celsius
const thin = S => Math.exp(-S.air.alt / 22000);                              // 263 kg a minute with everything open on the runway (page 88), 107 at 19,600 ft (36)
export const flow = S => E(S).ff / 60 * thin(S);                             // kg a minute
export const jaug = S => Math.min(INSIDE, S.fuel);                           // the tank under the belly empties first
export const detot = S => S.detot;                                           // it only counts down from what you told it
const tens = v => String(Math.floor(v / 10 + 1e-6) * 10).padStart(4, '0');   // four little wheels, and the last is a painted 0
/* the two feeder tanks, the last to go down, as the bars show them: hundreds of kg */
export const bars = S => r1(Math.min(6, S.fuel / 2 / 100));
export const fuelPicture = S => ({ jaug: tens(jaug(S)), detot: tens(detot(S)), bar: bars(S), v: S.power && S.fuel < 1900 ? 1 : 0, av: S.power && S.fuel < 1300 ? 1 : 0, rl: S.power && S.fuel < INSIDE ? 1 : 0 });
export const fuelSays = S => `JAUG ${+tens(jaug(S))} kg, DETOT ${+tens(detot(S))} kg`;
export const flowPicture = S => S.power ? three(flow(S)) : '';
export const flowSays = S => S.power ? `${Math.round(flow(S))} kg/min` : 'dark';

/* ---------------- what has power ----------------
   The battery feeds the caution panel, the radios, the engine dials and the fuel flow. The rest waits for an alternator */
export const hudOn = S => bus(S) && S.sw.hudPower !== 'off';
export const vtbOn = S => bus(S) && on(S, 'vtbPower');

/* ---------------- hydraulics ---------------- bars */
const pressure = S => S.hyd.a >= 195 && S.hyd.b >= 195;
export const epRuns = S => on(S, 'epSw') && S.power && S.hyd.b < 195;        // it only works while the big pumps do not

/* ---------------- the inertial unit and its keypad ----------------
   What the sign-out sheet says, as the windows show it. One press of the keys types all of it. */
const HOME = { lat: ['N', '42.52.1'], lon: ['E', '041.07.4'], ft: ['+', '00049'], alt: ['+', '00015'] };
export const uniOn = S => S.power && S.sw.insMode !== 'ar';
const aligned = S => S.tm.align.ok, aligning = S => uniOn(S) && S.sw.insMode === 'aln';
/* it knows up from down, and north, once the rough half is behind it */
export const navOk = S => bus(S) && uniOn(S) && (aligned(S) || S.tm.align.t >= COARSE);
/* the four parts of the second half, and the class each works towards: 4 is rough, 1 as good as it gets */
const PHASE = [[COARSE, ''], [320, '4'], [380, '3'], [430, '2'], [ALIGN, '1']];
export const insClass = S => aligned(S) ? '1' : S.tm.align.t ? PHASE.find(([t]) => S.tm.align.t < t)[1] : '';
const phaseLeft = S => aligned(S) || !S.val ? '' : String(Math.ceil(PHASE.find(([t]) => S.tm.align.t < t)[0] - S.tm.align.t));
export const insLeft = S => aligned(S) ? 0 : Math.ceil(100 - 100 * S.tm.align.t / S.tm.align.need);
const dash = { lat: ['', '00.00.0'], lon: ['', '000.00.0'], ft: ['+', '00000'], alt: ['+', '00000'] };
/* the upper line has a left and a right window, each a sign and a figure; the lower one the number after PREP and the one after DEST, and the captions */
export function pcnPicture(S) {
  const d = { keys: S.power ? 1 : 0, on: 0, l: ['', ''], r: ['', ''], mid: '', prep: '', dest: '', cap: '', val: S.power && aligning(S) && !S.val && !aligned(S) ? 1 : 0 };
  if (!uniOn(S)) return d;
  const p = S.pcn, e = S.entry, w = S.sw.pcnParam, show = k => p.pad === k || e[k] ? HOME[k] : dash[k];
  Object.assign(d, { on: 1, prep: p.prep ? '--' : p.wp, dest: '01', cap: S.sw.insMode === 'vei' ? 'MIP' : S.sw.insMode !== 'aln' ? '' : aligned(S) ? 'PRET' : S.tm.align.t >= COARSE ? blink(S) ? 'PRET' : '' : !S.val || blink(S) ? 'ALN' : '' });
  const nav = navOk(S) && ['nav', 'sec'].includes(S.sw.insMode);
  if (S.sw.insOp === 'sts') return Object.assign(d, { l: ['', insClass(S)], mid: phaseLeft(S), r: ['', String(insLeft(S))] });
  if (S.sw.insOp !== 'n') return d;
  if (w === 'lg') return Object.assign(d, { l: show('lat'), r: show('lon') });
  if (w === 'alt') return Object.assign(d, { l: p.pad === 'alt' || e.alt ? HOME.ft : dash.ft, r: show('alt') });
  if (w === 'drlt') return Object.assign(d, nav ? { l: ['', S.wpd.toFixed(1)], r: ['', three(Math.round(on360(S.wpb)) % 360) + '.0'] } : { r: ['', '000.0'] });
  if (w === 'trvs') return Object.assign(d, nav ? { l: ['', S.air.tas > 30 ? two(S.wpd / S.air.tas * 60) + '.' + two(S.wpd / S.air.tas * 3600 % 60) : ''], r: ['', three(S.air.tas)] } : { r: ['', '000'] });
  if (w === 'cppd') return Object.assign(d, { l: ['', RUNWAY + '.0'], r: ['', '3.0'] });
  if (w === 'rdtd') return Object.assign(d, { l: ['', '000.0'] });
  if (w === 'dec') return Object.assign(d, { l: ['+', '6.0'] });
  if (w === 'dvfv') return Object.assign(d, { l: ['', '000'], r: ['', '00'] });
  return Object.assign(d, { l: ['+', '00.0'], r: ['+', '000.0'] });
}
const said = ([s, t]) => (s + ' ' + t).trim();
export function pcnSays(S) {
  const d = pcnPicture(S);
  if (!d.on) return 'dark';
  const cap = S.sw.insMode === 'aln' && !aligned(S) ? S.tm.align.t >= COARSE ? 'PRET blinks' : S.val ? 'ALN blinks' : 'ALN and VAL lit' : d.cap;
  if (S.sw.insOp === 'sts') return S.tm.align.t || aligned(S) ? `${insClass(S) ? 'class ' + insClass(S) + ', ' : ''}${phaseLeft(S) ? phaseLeft(S) + ' s, ' : ''}${insLeft(S)} % left` + (cap ? ', ' + cap : '') : '100 % left' + (cap ? ', ' + cap : '');
  return [said(d.l), said(d.r)].filter(Boolean).join('   ') + `, PREP ${d.prep}, DEST ${d.dest}` + (cap ? ', ' + cap : '');
}
/* the way to the right figure: the next thing to press, and '' when only INS is left */
export function typeNeeds(S, f) {
  if (f === 'wp' ? S.pcn.wp === '20' && !S.pcn.prep : S.entry[f]) return '';
  if (!S.power) return 'battSw';
  if (S.sw.insMode === 'ar') return 'insMode';
  if (S.sw.insOp !== 'n') return 'insOp';
  if (S.pcn.prep) return 'pcnKeypad';
  if (S.pcn.wp !== '20') return 'pcnPrep';
  if (f === 'wp') return '';
  if (S.sw.pcnParam !== (f === 'alt' ? 'alt' : 'lg')) return 'pcnParam';
  if (f === 'lon' && !S.entry.lat) return S.pcn.pad === 'lat' ? 'pcnInsert' : 'pcnKeypad';
  return S.pcn.pad === f ? '' : 'pcnKeypad';
}
const placed = S => S.entry.lat && S.entry.lon && S.entry.alt;
export const insNeeds = S => aligned(S) ? '' : !bus(S) ? startNeeds(S) || (on(S, 'alt1') || on(S, 'alt2') ? '' : 'alt1') : S.sw.insMode !== 'aln' ? 'insMode' : !S.val ? 'pcnVal' : S.sw.parkBrake !== 'up' && S.air.ias > 0 ? 'parkBrake' : '';

/* ---------------- what a step still needs ---------------- the switch to see to next, or nothing */
export const stopNeeds = S => S.sw.throttle === 'off' ? '' : S.sw.throttle === 'idle' && !S.cut && !S.loose ? 'cutoffBtn' : 'throttle';
export const turning = S => S.on.start;
/* to get the engine going, and to keep it going */
export function startNeeds(S) {
  if (E(S).lit) return '';
  if (S.sw.battSw !== 'on') return 'battSw';
  if (S.sw.coupeFeu !== 'open') return 'coupeFeu';
  if (S.sw.pumpL === 'off' && S.sw.pumpR === 'off') return 'pumpL';
  if (S.sw.ignSel === 'vent') return 'ignSel';
  if (turning(S)) return S.sw.throttle === 'off' && n1(S) >= LIGHT ? 'throttle' : '';
  if (S.sw.throttle !== 'off') return stopNeeds(S);
  if (S.sw.starterCover !== 'open') return 'starterCover';
  if (S.sw.starterPump === 'off') return 'starterPump';
  return 'starterBtn';
}
export const startWait = (S, to) => n1(S) < to && (turning(S) || E(S).lit) ? `N ${n1(S).toFixed(0)}\u00a0%.` : '';
export const canopyNeeds = S => S.canopy > 0 ? S.sw.canopyLock === 'forward' ? 'canopyLock' : S.sw.canopy === 'open' ? 'canopy' : '' : '';
export const testNeeds = S => S.wiped ? pressure(S) ? '' : startNeeds(S) : 'wipe';
/* off and staying off: past the stop at IDLE */
export const offNeeds = S => S.sw.throttle === 'off' ? '' : stopNeeds(S);
export const jx = S => r2(S.jx).toFixed(2);

/* What a fight needs, the switch to see to next, or '' : power and the HUD first, then what is in the list (combat.js) */
export const live = S => bus(S) ? S.sw.hudPower === 'off' ? 'hudPower' : '' : startNeeds(S) || (on(S, 'alt1') || on(S, 'alt2') ? '' : 'alt1');
/* and while there is nothing to press: the engine is on its way back. For a drill with the radar: or that is */
export const pause = S => !bus(S) && !live(S) ? 'The engine picks up again.' : '';
export const warms = S => pause(S) || fight.warming(S);
export const need = (S, list) => live(S) || fight.lacks(S, list);

/* ---------------- the lights ---------------- words and order as they are in the cockpit
   The caution panel, a column at a time from the left, counted from the top; 1 is red, 0 yellow, '' a blank window */
export const PANEL = [
  [['batt', 'BATT', 0], ['huile', 'HUILE', 1], ['bp', 'B.P', 1], ['hyd1', 'HYD.1', 0], ['pcab', 'P.CAB', 1], ['anemo', 'ANEMO', 0], ['pa', 'PA', 1], ['alpha', '\u221d', 0]],
  [['tr', 'TR', 0], ['t7', 'T7', 1], ['bpG', 'BP.G', 0], ['hyd2', 'HYD.2', 0], ['temp', 'TEMP', 0], ['cc', 'CC', 0], ['man', 'MAN', 0], ['gain', 'GAIN', 1], ['', '', 0]],
  [['alt1c', 'ALT.1', 0], ['calc', 'CALC', 0], ['bpD', 'BP.D', 0], ['hydS', 'HYD.S', 1], ['regO2', 'REG.O2', 1], ['dsv', 'DSV', 1], ['dom', 'DOM', 1], ['rpm', 'RPM', 1], ['', '', 0]],
  [['alt2c', 'ALT.2', 0], ['sourisc', 'SOURIS', 0], ['transf', 'TRANSF', 0], ['ep', 'EP', 0], ['mnO2', '5mn.O2', 0], ['condit', 'CONDIT', 1], ['becsc', 'BECS', 0], ['decol', 'DECOL', 1], ['', '', 0]],
  [['pelle', 'PELLE', 0], ['niveau', 'NIVEAU', 0], ['bingo', 'BINGO', 0], ['o2ha', 'O2HA', 0], ['conf', 'CONF', 0], ['usel', 'U.S.EL', 1], ['park', 'PARK.', 0]],
];
const ALL = PANEL.flat().filter(([k]) => k), QUIET = ['ep', 'park', 'pa'];   // these only tell you that something is on: no PANNE
const RED = ALL.filter(([k, , r]) => r && !QUIET.includes(k)).map(([k]) => k), YELLOW = ALL.filter(([k, , r]) => !r && !QUIET.includes(k)).map(([k]) => k);
const NEVER = ['alpha', 'temp', 'man', 'calc', 'regO2', 'dsv', 'dom', 'transf', 'mnO2', 'condit', 'o2ha', 'usel'];      // nothing breaks here
export const panelSays = S => !S.power ? 'dark' : ALL.filter(([k]) => S.caution[k]).map(([, w]) => w === '\u221d' ? 'ALPHA' : w).join(', ') || 'all dark';
export const panneSays = S => [S.caution.panneY && 'yellow', S.caution.panneR && 'red'].filter(Boolean).join(' and ') || 'dark';
/* the small panel at the gear lever: A and F the airbrakes, DIRAV the nosewheel, FREIN the wheel brakes */
export const gearPicture = S => { const C = S.caution; return { a: C.brakeA ? 1 : 0, f: C.brakeA ? 1 : 0, dirav: C.diravLt ? 1 : 0, cros: 0, frein: C.frein ? 1 : 0, spad: 0, dn: C.gearDn ? 1 : 0, mv: C.gearMv ? 1 : 0 }; };
export const gearSays = S => { const d = gearPicture(S); return !S.power ? 'dark' : [d.dn ? 'three green' : d.mv ? 'red, wheels on their way' : 'wheels up', d.dirav && 'DIRAV', d.a && 'A and F', d.frein && 'FREIN'].filter(Boolean).join(', '); };
export const testPicture = S => ({ r: S.caution.testRed ? 1 : 0, g: S.caution.testGreen ? 1 : 0, word: S.caution.testRed || S.caution.testGreen ? 1 : 0 });
export const testSays = S => { const d = testPicture(S); return d.r && d.g ? 'red and green' : d.r ? 'red' : d.g ? 'green' : 'dark'; };
export const engLtsSay = S => [S.caution.pc && 'PC green', S.caution.demar && 'DEMAR red'].filter(Boolean).join(', ') || 'dark';

/* ---------------- the little windows ---------------- strings, '' in the dark */
/* the weapon panel, PCA: two rows of five words, and a button with room for an S and a P under each. The words change with what you are doing */
export function pcaPicture(S) {
  const m = mode(S), none = ['', '', '', '', ''];
  if (!m) return { u: none, l: none, us: none, ls: none };
  const us = [...none], ls = [...none], air = inAir(m);
  if (air) us[0] = 'S'; else if (m === 'app') us[2] = 'S';
  if (m === 'mag' && S.tm.mag.ok && left(S, 'mag')) ls[0] = ' P';
  if (m === '530') ls[1] = 'S' + (S.tm.s530.ok && left(S, 's530') ? 'P' : '');
  if (m === 'can') us[S.canRate === 'len' ? 3 : 4] = 'S';                     // the gun (pages 235 and 240): how fast it fires
  return { u: m === 'can' ? ['RDO', '', 'TAF', 'LEN', 'RAP'] : m === 'mag' ? ['RDO', 'POL', 'TAF', '', ''] : air ? ['RDO', 'POL', 'TAF', 'ARR', ''] : ['TOP', 'POL', 'APP', 'RD', 'OBL'], l: [S.sw.fMag === 'mav' ? 'MAV' : 'MAG', '530', 'RP', '', ''], us, ls };
}
export const pcaSays = S => { const d = pcaPicture(S), lit = [...d.u.map((w, i) => d.us[i].trim() && `${d.us[i].trim()} under ${w}`), ...d.l.map((w, i) => d.ls[i].trim() && `${[...d.ls[i].trim()].join(' and ')} under ${w}`)].filter(Boolean); return !d.u[0] ? 'dark' : lit.join(', ') || d.u.filter(Boolean).join(' ') + ', nothing selected'; };
/* and the one beside the HSI, PPA: P blinks while a missile warms up */
export const ppaPicture = S => !bus(S) ? { mis: 0, mp: 0, aut: 0, mag: 0, gp: 0, tot: 0, par: 0, nb: '', dist: '' } : { mis: 1, mp: S.tm.s530.ok || blink(S) ? 1 : 0, aut: S.sw.s530Fire === 'aut' ? 1 : 0, mag: 1, gp: S.tm.mag.ok || blink(S) ? 1 : 0, tot: S.sw.s530Salvo === 'tot' ? 1 : 0, par: S.sw.s530Salvo === 'par' ? 1 : 0, nb: '00', dist: '00' };
export const ppaSays = S => !bus(S) ? 'dark' : `MIS ${S.tm.s530.ok ? 'P' : 'P blinks'}, MAG ${S.tm.mag.ok ? 'P' : 'P blinks'}, ${S.sw.s530Fire === 'aut' ? 'AUT, ' : ''}${S.sw.s530Salvo.toUpperCase()}`;
/* the two radios: the green box in the left console, and both once more beside the angle of attack */
export const vuhf = S => S.power && S.sw.vuhfMode !== 'o' ? S.sw.vuhfMode.toUpperCase().padEnd(2) + ' P 001' : '';
export const repeater = S => ({ a: S.power && S.sw.uhfMode !== 'ar' ? '********' : '', b: vuhf(S) });
export const radioSays = S => vuhf(S).replace(/ +/g, ' ') || 'dark';
/* the radar warning scope, and the row of lamps under it */
/* `who`: a, where he is, degrees from your nose, and r, how dangerous: 0 the middle, 1 the edge of the glass, the printed ring at .41 (page 296). The v under him says that he has you
   locked, the ^ over him a missile, and then both blink (299). A box: he is being jammed (303) */
const DANGER = { search: .8, track: .3, guide: .28 };
function rwrWho(S) { const w = fight.hears(S); if (!w) return null; const f = man(S), on = blink(S) ? 1 : 0, shot = w === 'guide'; return { t: { mig29: 'M' }[f.type] || 'U', a: Math.round(azOf(S, f)), r: DANGER[w], v: w === 'track' || shot && on ? 1 : 0, up: shot && on ? 1 : 0, box: fight.jamming(S) ? 1 : 0 }; }
export const rwrPicture = S => ({ on: bus(S) && S.sw.rwrSw !== 'off' ? 1 : 0, pcm: bus(S) && S.sw.ewMode === 'pcm' && S.sw.jammerSw !== 'off' ? 1 : 0, who: rwrWho(S), v: S.caution.ewV ? 1 : 0, br: S.caution.ewBr ? 1 : 0, da: S.caution.ewDa ? 1 : 0, d2m: S.caution.ewD2m ? 1 : 0, ll: S.caution.ewLl ? 1 : 0 });
export const rwrSays = S => { const d = rwrPicture(S), w = [d.v && 'V', d.br && 'BR', d.da && 'DA', bus(S) && S.sw.mlwsSw !== 'off' && (S.tm.d2m.ok ? 'D2M' : 'D2M blinks'), d.ll && 'LL'].filter(Boolean); return (!d.on ? 'dark' : !d.who ? 'nobody looks at you' : `${d.who.t} at ${(Math.round(on360(d.who.a) / 30) + 11) % 12 + 1} o'clock` + ({ track: ', inside the ring, a v under it: locked', guide: ', a v and a ^ blink: a missile' }[fight.hears(S)] || ', outside the ring: looking') + (d.who.box ? ', boxed: jammed' : '')) + (d.pcm ? ', PCM' : '') + (w.length ? ', ' + w.join(', ') : ''); };

/* The lamps at the right of the glass: LL blinks while a decoy goes out, EM (chaff) and IR (flares) blink when 12 or 6 are left and stay lit when there are none (page 290).
   S.decoys: how many of each there are, 120 and 16 (page 291), and for how many more seconds the dispenser is at work */
export const decoyPicture = S => { const d = S.decoys, on = bus(S) && S.sw.decoyMode !== 'off', low = (n, few) => on && (n <= 0 || n <= few && blink(S)) ? 1 : 0; return { ll: on && d.out > 0 && blink(S) ? 1 : 0, em: low(d.em, 12), ir: low(d.ir, 6) }; };
export const decoySays = S => { const d = S.decoys, w = [d.out > 0 && 'LL blinks', d.em <= 12 && (d.em <= 0 ? 'EM, no chaff left' : 'EM blinks, little chaff left'), d.ir <= 6 && (d.ir <= 0 ? 'IR, no flares left' : 'IR blinks, few flares left')].filter(Boolean); return bus(S) && S.sw.decoyMode !== 'off' && w.length ? w.join(', ') : 'dark'; };
/* ---------------- dials ---------------- */
export const hdgShown = S => navOk(S) ? r1(on360(S.air.hdg)) : 0;
/* heading card, the bearing and the distance to the next point, and a red flag where there is nothing to show */
export const hsiPicture = S => { const ok = navOk(S), nav = ok && ['cvnav', 'nav'].includes(S.sw.hsiMode); return { card: hdgShown(S), brg: nav ? Math.round(on360(S.wpb)) : 0, dist: nav ? String(Math.min(9999, Math.round(S.wpd * 10))).padStart(4, '0') : '0000', flag: nav ? 0 : 1 }; };
export const hsiSays = S => navOk(S) ? `heading ${three(hdgShown(S) % 360)}\u00b0` + (hsiPicture(S).flag ? '' : `, ${S.wpd.toFixed(1)} nm to point 01`) : bus(S) ? 'red flags, the INS is not ready' : 'no power';
/* the main horizon hangs on the inertial unit, the small one on a gyro of its own */
export const adiOn = navOk;
export const sadiOn = S => S.power && on(S, 'capSec') && S.sw.sbyAdiKnob === 'uncaged';
export const sadiFlag = S => S.power && on(S, 'capSec') ? 0 : 1;             // the orange flag goes with the switch, not with the knob
export const sadiSays = S => sadiFlag(S) ? 'orange flag, no power' : sadiOn(S) ? adiSays(S) : 'caged';
/* the strip beside the HUD: nothing to measure while the air stands still */
export const aoa = S => S.power && S.air.ias > 45 ? S.air.aoa : 0;
export const oxygen = S => S.power ? S.lox : 0;                              // liters

/* ---------------- the head-up display (VTH) ----------------
   Everything the glass needs, as plain values, in degrees from the nose. `m` is what it is used for. */
export const T_UNDER = 13.4;                                                 // the inverted T hangs that far under the nose: on the horizon the nose is up 13
export const BRACKET = 14;                                                   // and the approach brackets that far
export const hudMode = S => { const m = mode(S); return onWheels(S) && !noseUp(S) || onWheels(S) && m !== 'app' ? 'sol' : m; };
export function hudPicture(S) {
  if (!hudOn(S)) return { on: 0 };
  const a = S.air, m = hudMode(S), path = a.ias < 30 ? 0 : Math.atan2(a.vs, a.ias * 101) * WAY, up = airborne(S), h = height(S), hs = S.sw.hudAlt === 'h', ra = S.sw.radAltPower !== 'off' && h < REACH;
  const d = { on: 1, m, ias: Math.round(a.ias), mach: up && a.mach >= .3 ? a.mach.toFixed(2) : '', alt: Math.round(Math.max(0, a.alt) / 10) * 10, h: !hs ? '' : ra ? String(Math.round(h / 10) * 10) : '*****', hdg: r1(on360(a.hdg)), pitch: r1(a.pitch), bank: r1(a.bank),
    vv: r1(path), chev: r1(path + clamp(S.jx * WAY, -5, 5)), ins: navOk(S) ? 1 : 0, warn: S.caution.panneR ? 1 : 0, g: r1(a.g).toFixed(1) };
  if (m === 'sol') Object.assign(d, { jx: r2(S.jx).toFixed(2), t: S.jx > -.03 ? 1 : 0 });
  else if (m === 'nav') Object.assign(d, { wp: Math.round(S.wpd), err: r1(clamp(off180(S.wpb - a.hdg), -8, 8)) });
  else if (m === 'app') Object.assign(d, { low: up && ra && h < 300 ? Math.round(h / 10) * 10 : -1, rw: runway(S) });
  else {
    const who = m === 'mag' ? 'mag' : 's530', r = S.rails[who], K = marks(S), f = man(S), nm = range(S), at = p => [r2(p.x), r2(p.y)], L = locked(S);
    Object.assign(d, { wpn: { mag: S.sw.fMag === 'mav' ? 'MAV' : 'MAG', 530: '530', can: 'CAN' }[m], g1: m !== 'can' && r.includes('g') && (S.tm[who].ok || blink(S)) ? 1 : 0, d1: m !== 'can' && r.includes('d') && (S.tm[who].ok || blink(S)) ? 1 : 0, ready: S.sw.masterArm === 'arme' && S.tm[who].ok ? 1 : 0, shot: flying(S) ? 1 : 0, hit: gone(S) ? 1 : 0 });
    if (K.sees) d.see = at(K.sees);
    if (m === 'mag' && !d.see && S.mg.narrow) d.box4 = 1;
    if (S.r.cc && !L) d.cc = S.r.cc;
    if (L) {
      const short = nm < 2;
      Object.assign(d, { lock: 1, vr: fight.closing(S), rng: r2(nm), rs: short ? String(Math.round(nm * 18.52)) : nm < 10 ? nm.toFixed(1) : String(Math.round(nm)), scale: short ? 2 : scale(S), asp: fight.facing(S), iff: S.iff.now ? 1 : 0 });
      if (K.box) d.box = at(K.box);
    }
    if (m === 'can') {
      Object.assign(d, { can: 1, n: inDrum(S), tr: tracer(S) });
      if (K.pipper) d.aim = at(K.pipper);
      if (L && alive(f)) Object.assign(d, { r0: Math.round(fight.meters(S)), r5: Math.round(fight.meters(S) - fight.closing(S) * 1852 / 3600 * 5), cue: cue(S) ? 1 : 0, dom: dom(S) ? 1 : 0 });
    /* `dir`, the small square in the ring: in the middle with the cross on him for the Magic (page 232), with the ring on him for the 530 (217) */
    } else if (L) { const z = zone(S), s = flying(S); Object.assign(d, { ring: rings(S), tir: tir(S) ? 1 : 0, far: r1(z.far), sure: r1(z.sure), near: z.near, tof: m !== '530' ? '' : s ? impact(S) : Math.round(flight(nm)), side: s ? S.side : '', next: m === '530' && s && alive(f) ? Math.round(flight(nm)) : '' }); if (alive(f)) { const g = glass(S, f); d.dir = m === 'mag' ? [r2(clamp(g.x * .65, -5, 5)), r2(clamp(g.y * .1, -5, 5))] : [r2(clamp(g.x * .3, -5, 5)), r2(clamp((g.y + 5.38) * .1 - .3, -5, 5))]; } }
  }
  return d;
}
/* The runway as the ILS computes it: 2400 m long, 60 wide, its middle line on your flight path. Degrees: down to the near and the far end, half its width there, and how far to the side */
function runway(S) {
  const h = height(S) * .3048, side = off180(RUNWAY - S.air.hdg);
  if (!airborne(S) || S.gear < 1 || Math.abs(side) > 7 || !navOk(S) || h < 3) return 0;
  const D = h / Math.tan(3 / WAY), near = Math.max(h * 2, D - 300), far = near + 2400;
  return [r1(Math.atan(h / near) * WAY), r1(Math.atan(h / far) * WAY), r1(Math.min(9, Math.atan(30 / near) * WAY)), r1(Math.atan(30 / far) * WAY), r1(side)];
}
export function hudSays(S) {
  const d = hudPicture(S);
  if (!d.on) return 'dark';
  const all = `${d.ias} kt, ${d.alt} ft, heading ${three(Math.round(d.hdg) % 360)}\u00b0`;
  if (d.m === 'sol') return `${all}, ${d.jx} g in the box` + (d.t ? `, the T ${Math.abs(T_UNDER - S.air.pitch) < 1.2 ? 'on the horizon' : S.air.pitch > T_UNDER ? 'over it' : 'under it'}` : '');
  if (d.m === 'app') return `approach: ${all}, marker and chevrons ${Math.abs(S.air.aoa - BRACKET) < 1.3 ? 'in the brackets' : 'outside the brackets'}` + (d.rw ? ', runway drawn' : '');
  const who = d.lock ? `, ${d.see ? 'triangle' : 'square'} on him${d.cue ? ', doubled: shoot' : ''}, closing ${d.vr} kt, ${d.rng < 2 ? d.rs + '00 m' : d.rs + ' nm'}` : d.see ? ', a circle on him' : '', cc = { bore: ', four arcs round the cross', vert: ', a dashed line down the middle', svi: ', SVI', bah: ', BAH', ba2: ', BA2' }[d.cc] || '';
  if (d.can) return `CAN: ${all}, ${d.n} and ${d.n} rounds, line of tracers${d.tr.bars ? ', wingspan bars' : ''}${cc}${who}${d.dom ? ', DOM' : ''}${d.tr.salvo ? ', firing' : ''}` + (d.hit ? ', hit' : '');
  if (d.m === 'mag') return `${d.wpn}: ${all}, ` + (d.hit ? 'hit' : d.shot ? 'fired' : d.lock || d.see ? (who + cc).slice(2) : S.tm.mag.ok ? 'looking' + cc : 'cooling') + (d.ready && !d.shot ? ', G and D ready' : '');
  if (d.m === '530') return `530: ${all}` + (d.hit ? ', hit' : d.lock ? `, box, ${d.rng.toFixed(0)} nm, ${d.ring === 2 ? 'two rings' : 'one ring'}${d.tir ? ', TIR' : ''}${d.shot ? `, impact in ${d.tof} s` : ''}` : ', no lock' + cc);
  return `navigation: ${all}`;
}

/* ---------------- the radar screen (VTB) ---------------- */
/* where the marker stands: on its own, or on him */
const markerAt = S => S.r.marker && contact(S) ? [azOf(S, man(S)), range(S)] : [12, scale(S) * .75];
const machOf = f => (f.v / 661.5 / Math.sqrt(1 - 6.876e-6 * f.alt)).toFixed(1);
export function vtbPicture(S) {
  if (!vtbOn(S)) return { on: 0 };
  const a = S.air, w = S.sw.radarPower === 'sil' && emitting(S) ? 'em' : S.sw.radarPower, f = man(S), warm = S.tm.radar.ok, ant = radarOn(S) && warm && (w === 'sil' || w === 'em'), c = contact(S), L = locked(S), d = { on: 1, hdg: Math.round(hdgShown(S)), ias: Math.round(a.ias), mach: a.mach.toFixed(1), alt: Math.round(a.alt / 100), pitch: r1(navOk(S) ? a.pitch : 0), bank: r1(navOk(S) ? a.bank : 0), scale: scale(S),
    p: radarOn(S) && (w === 'pch' || !warm) && (warm || blink(S)) ? 1 : 0, sil: ant && w === 'sil' ? 1 : 0, em: ant && w === 'em' ? 1 : 0, ant: ant ? 1 : 0, wp: navOk(S) ? `${Math.round(S.wpd)}/${three(Math.round(on360(S.wpb)) % 360)}` : '', pick: S.sw.sttTws.toUpperCase() };
  if (ant && !L) { const [x, r] = markerAt(S); Object.assign(d, { mx: r1(x), mr: r1(r), top: Math.round(a.alt / 1000 + r * .53), low: Math.round(a.alt / 1000 - r * .43), sweep: Math.floor(S.rt * .8) % 2 }); }
  if (c) Object.assign(d, { cx: r1(azOf(S, f)), cr: r1(f.rng), cm: Math.abs(Math.round(fight.closing(S) / 61)), cd: aspect(S, f) < 90 ? 1 : 0 });
  if (L) Object.assign(d, { lock: 1, cx: r1(azOf(S, f)), cr: r1(f.rng), vr: fight.closing(S), tm: machOf(f), th: three(on360(Math.round(f.hdg))), ta: Math.round(f.alt / 100), type: type(S), asp: 180 - fight.facing(S), iff: S.iff.now ? S.iff.t > 1 ? 2 : 1 : 0 });
  if (sees(S)) { const g = glass(S, f); Object.assign(d, { sx: r1(g.x), sy: r1(g.y) }); }
  /* and after a lock, in yellow, where he would be now (pages 174 and 175) */
  if (S.r.ghost && !L && ant) { const g = S.r.ghost; Object.assign(d, { gx: r1(azOf(S, g)), gr: r2(g.rng), gv: closure(S, g), gm: machOf(g), gh: three(on360(Math.round(g.hdg))), ga: Math.round(g.alt / 100), gasp: 180 - Math.round(aspect(S, g) / 5) * 5 }); }
  return d;
}
export function vtbSays(S) {
  const d = vtbPicture(S);
  if (!d.on) return 'dark';
  const w = !radarOn(S) ? 'radar off' : !S.tm.radar.ok ? 'P blinks, the radar warms up' : S.sw.radarPower === 'pch' ? 'P, the radar is warm' : d.sil ? 'SIL, ready and silent' : '', heat = (d.sx === undefined ? '' : ', two yellow marks: the Magic has him') + (d.gr === undefined ? '' : ', a yellow ghost where he would be now');
  if (w) return w + heat;
  if (d.lock) return `locked: two bars at ${d.cr < 10 ? d.cr.toFixed(1) : d.cr.toFixed(0)} nm, closing ${d.vr} kt, ${d.ta}00 ft, ${d.type === '********' ? 'type unknown' : d.type}` + (d.pick === 'PID' ? ', PID' : '') + heat;
  return `searching${S.r.cc ? ', close combat' : ''}, ${d.cr ? `a V at ${d.cr.toFixed(0)} nm` : 'nobody'}, ${d.pick}` + heat;
}

const lamp = f => S => S.power && !!f(S), never = () => false;
const paRuns = S => S.power && on(S, 'paTest'), cdveRuns = S => S.power && S.sw.cdveTest !== 'off';
const LEVER = { off: 0, idle: 0, app: .6, cruise: .81, mil: 1, ab: 1 };

export const sys = makeSystems({
  power: S => on(S, 'battSw') || E(S).gen,
  fuel: INSIDE + OUTSIDE,
  air: { hdg: STAND, taxi: true, fuel: 'kg' },
  engines: [{
    key: 'E',
    crank: S => S.on.start,
    fuel: S => S.sw.throttle !== 'off' && S.sw.coupeFeu === 'open' && (on(S, 'pumpL') || on(S, 'pumpR')),
    spark: S => S.sw.ignSel !== 'vent',
    lever: S => Math.max(LEVER[S.sw.throttle] * (S.dip > 0 ? .85 : 1), S.over * (OVER - IDLE) / (100 - IDLE)),      // it eases off by itself in the smoke of a missile, and overshoots as it starts
    burner: S => S.sw.throttle === 'ab' && E(S).n2 > 97,
    motor: 24, lightMin: LIGHT, spool: 14, idle: IDLE, mil: 100, toIdle: 27, genAt: STARTER_OUT,
    egt: [640, 430, 810, 850], ff: [660, 5900, 15780], oil: 40,
  }],
  genOn: S => S.up && (on(S, 'alt1') || on(S, 'alt2')),                      // they take over at 60 and stay on for as long as it runs
  latch: {
    /* the little turbine lets go by itself once the engine runs on its own */
    start: { on: S => S.go && S.power, off: S => !S.power || S.sw.starterPump === 'off' || n1(S) >= STARTER_OUT || S.tm.crank.ok },
  },
  timers: {
    crank: { need: S => 60 * Math.max(1, S.rate || 1), run: S => S.on.start, clear: S => !S.on.start && !S.tm.crank.ok },
    align: { need: ALIGN, run: S => bus(S) && aligning(S) && S.val && S.air.ias < 1, clear: S => !uniOn(S) || !S.tm.align.ok && S.air.ias >= 1 },
    radar: { need: 180, run: radarOn, clear: S => S.cooled > 25 || !S.power },                 // switched off for a moment it stays warm
    sweep: { need: 2.5, run: emitting, clear: S => !emitting(S) },
    d2m: { need: 45, run: S => bus(S) && on(S, 'mlwsSw'), clear: S => S.sw.mlwsSw === 'off' || !S.power },
    s530: { need: 30, run: bus, clear: S => !bus(S) }, mag: { need: 34, run: bus, clear: S => !bus(S) },
    pa: { need: 12, run: S => paRuns(S) && S.wiped && pressure(S), clear: S => S.sw.paTest === 'off' },
    cdve: { need: S => S.sw.cdveTest === 'long' ? 40 : 14, run: S => cdveRuns(S) && S.wiped && pressure(S), clear: S => S.sw.cdveTest === 'off' },
    cold: { need: 16, run: S => (paRuns(S) || cdveRuns(S)) && !(S.wiped && pressure(S)), clear: S => !(paRuns(S) || cdveRuns(S)) },
  },
  align: 'align',
  hyd: { a: ['E', 280], b: ['E', 280] },
  springs: { affDetot: { to: 'rest', after: .8, when: S => S.sw.affDetot !== 'plus' || !S.power || detotDone(S) }, wipe: { to: 'rest', after: 3 } },
  gear: S => S.sw.gearLever === 'down' || onWheels(S), gearTime: 6,
  lamps: {
    ...Object.fromEntries(NEVER.map(k => [k, never])),
    batt: lamp(S => !on(S, 'battSw')), huile: lamp(S => E(S).oil < 15), bp: lamp(S => !on(S, 'pumpL') && !on(S, 'pumpR')), hyd1: lamp(S => S.hyd.a < 195), hyd2: lamp(S => S.hyd.b < 195),
    pcab: lamp(S => S.canopy > 0 || S.sw.canopyLock !== 'forward'), anemo: lamp(S => !on(S, 'pitotHeat')), pa: lamp(S => on(S, 'paTest') && !S.tm.pa.ok),
    tr: lamp(S => !(E(S).gen && on(S, 'trSw'))), t7: lamp(S => tt7(S) > 950), bpG: lamp(S => !on(S, 'pumpL')), bpD: lamp(S => !on(S, 'pumpR')), cc: lamp(S => S.up && !(E(S).gen && on(S, 'trSw'))), gain: lamp(S => S.sw.fbwGain === 'gain'),
    alt1c: lamp(S => !(S.up && on(S, 'alt1'))), alt2c: lamp(S => !(S.up && on(S, 'alt2'))), hydS: lamp(S => S.reserve < 140 || !on(S, 'epSw')), rpm: lamp(S => n1(S) > 105),
    sourisc: lamp(S => S.sw.souris !== 'auto'), pelle: lamp(S => S.sw.pelles !== 'auto'), becsc: lamp(S => S.sw.becs !== 'auto'), ep: lamp(epRuns),
    decol: lamp(S => onWheels(S) && !noseUp(S) && (S.trim > 0 || !pressure(S) || S.sw.spinSw === 'vrille')), niveau: lamp(S => S.fuel < 500), bingo: lamp(S => S.fuel < +S.sw.bingoSel * 100), conf: lamp(S => S.sw.gLimiter !== 'aa'), park: lamp(S => S.sw.parkBrake === 'up'),
    /* engine, gear and the test panel */
    demar: lamp(S => S.on.start), pc: lamp(S => E(S).ab),
    diravLt: lamp(S => on(S, 'dirav') && onWheels(S) && S.hyd.b > 100), brakeA: lamp(S => S.ab > .05), frein: lamp(S => S.sw.toeBrakes === 'held' && S.gear === 1 && S.hyd.a > 100), gearDn: lamp(S => S.gear === 1), gearMv: lamp(S => S.gear > 0 && S.gear < 1),
    testRed: lamp(S => paRuns(S) && !S.tm.pa.ok || cdveRuns(S) && !S.tm.cdve.ok), testGreen: lamp(S => paRuns(S) && (S.tm.pa.ok || S.tm.pa.t > 0) || cdveRuns(S) && S.tm.cdve.ok),
    /* under the radar warning scope */
    ewV: S => bus(S) && S.sw.jammerSw !== 'off', ewBr: S => bus(S) && S.sw.jammerSw !== 'off' && S.sw.ewMode === 'pcm' || fight.jamming(S), ewDa: S => bus(S) && S.sw.rwrSw !== 'off', ewD2m: S => bus(S) && S.sw.mlwsSw !== 'off' && (S.tm.d2m.ok || blink(S)), ewLl: S => bus(S) && S.sw.decoyMode !== 'off',
  },
  warn: [...RED, ...YELLOW, 'ep', 'park'],
  master: { on: [...RED, ...YELLOW], reset: 'panne' },
  state: () => ({
    rt: 0, go: false, gts: 0, reserve: 0, cut: false, loose: false, up: false, over: 0, thr: 'idle', canopy: 1, ab: 0, trim: 0, wiped: false, detot: INSIDE, lox: 5, jx: 0, v0: 0, chute: 'in', knob: 0, cooled: 99,
    pcn: { wp: '00', prep: false, pad: '' }, entry: {}, val: false, wpd: 12, wpb: 82,
    away: false, cleared: '', ...fight.arms(),
  }),

  on: twinned({
    /* ---------- throttle ---------- */
    throttle(sim, to) {
      const S = sim.S, was = S.thr, back = (v, why) => { S.sw.throttle = v; S.thr = v; sim.emit(why, 'warn'); };
      if (to === 'off' && was !== 'off') {
        if (airborne(S)) return back('idle', 'Not in the air: that would shut the engine off.');
        if (!S.cut && !S.loose && S.touched.throttle) return back('idle', 'A stop holds it at IDLE. The orange button beside the slot lets it drop to STOP.');
        S.cut = false; S.loose = true;                                        // and out of the way it stays, until the engine runs again
      } else if (to !== 'idle' && to !== 'off' && S.chocks) return back('idle', 'The chocks hold the wheels. Have them taken away first.');
      if (to === 'idle' && was === 'off' && n1(S) < LIGHT && !E(S).started) sim.emit(S.on.start ? 'A little early: the fuel belongs in at 10\u00a0%.' : 'Too early: the engine does not turn yet, and the starter wants the throttle at STOP.', 'warn');
      if (to === 'idle' && airborne(S) && S.gear === 1 && S.air.alt - S.air.ground > 120) sim.emit('Not yet: a slow delta wing without power falls out of the sky.', 'warn');
      if (to !== 'idle') S.cut = false;
      S.thr = to;
    },
    cutoffBtn: pressed((sim, S) => { if (airborne(S)) sim.emit('Not in the air: that is how you shut the engine off.', 'warn'); else if (S.sw.throttle === 'idle') S.cut = true; else if (S.sw.throttle !== 'off') sim.emit('The button only works with the throttle at IDLE.', 'warn'); }),
    airbrake(sim, to) { if (to === 'out' && sim.S.power && sim.S.hyd.a < 100) sim.emit('The airbrakes do not move: no hydraulic pressure.', 'warn'); },
    cnm(sim, to) { const S = sim.S; if (to === 'mag' && onWheels(S)) sim.emit('On the ground a Magic only sees the heat of the ramp.', 'warn'); },
    /* ---------- starting ---------- */
    starterCover(sim, to) { if (to === 'open') sim.set('starterPump', 'on'); },              // open, it lies across the pump switch and holds it on
    starterPump(sim, to) { const S = sim.S; if (to === 'off' && S.sw.starterCover === 'open') { S.sw.starterPump = 'on'; sim.emit('The open cover lies over this switch and holds it on. Shut the cover first.', 'warn'); } },
    starterBtn: pressed((sim, S) => {
      const no = E(S).lit ? 'The engine is running already.' : S.on.start ? 'It is turning already.' : !S.power ? 'Nothing happens: BATT is at A.' : S.sw.starterCover !== 'open' ? 'The cover is shut.' : S.sw.starterPump === 'off' ? 'Nothing happens: the starter has no fuel. Its pump is off.' : S.sw.throttle !== 'off' ? 'Nothing happens: the throttle is not at STOP.' : '';
      if (no) return sim.emit(no, 'warn');
      if (S.sw.coupeFeu !== 'open') sim.emit('It turns, but no fuel will come: COUPE FEU is shut.', 'warn'); else if (S.sw.ignSel === 'vent') sim.emit('It turns, but VENT never lights: that only blows air through.', 'warn');
      S.go = true; S.tm.crank.ok = false; S.tm.crank.t = 0;
    }),
    coupeFeu(sim, to) { if (to === 'closed' && E(sim.S).lit) sim.emit('That shuts the fuel off, and the engine goes out. Open again, and it lights by itself.', 'warn'); },
    battSw(sim, to) { if (to === 'off' && E(sim.S).gen) sim.emit('The alternators carry on alone. BATT lights up.', 'warn'); },
    /* ---------- canopy ---------- */
    canopy(sim, to) {
      const S = sim.S;
      if (to === 'open' && !standing(S)) { S.sw.canopy = 'closed'; return sim.emit('Not while the jet moves: the canopy stays shut.', 'warn'); }
      if (S.sw.canopyLock === 'forward') sim.emit('The canopy does not move: its lock lever is forward.', 'warn');
    },
    canopyLock(sim, to) { const S = sim.S; if (to === 'forward' && S.canopy > 0) { S.sw.canopyLock = 'aft'; sim.emit('It does not go forward: the canopy is not down yet.', 'warn'); } else if (to === 'aft' && !standing(S)) { S.sw.canopyLock = 'forward'; sim.emit('Not while the jet moves.', 'warn'); } },
    /* ---------- wheels, brakes, chute ---------- */
    gearLever(sim, to) {
      const S = sim.S;
      if (to === 'up' && onWheels(S)) { S.sw.gearLever = 'down'; return sim.emit('Not while you stand on the wheels.', 'warn'); }
      if (to === 'down' && S.air.ias > 235) sim.emit('Too fast for the wheels: 230 kt at most.', 'warn');
    },
    dirav(sim, to) { const S = sim.S; if (to !== 'on') return; if (airborne(S)) sim.emit('In the air this button asks friend or foe.', 'warn'); else if (S.air.ias > 45) sim.emit('Too fast for the nosewheel: below 40 kt.', 'warn'); },
    toeBrakes(sim, to) { if (to === 'held' && onWheels(sim.S) && sim.S.air.ias > 104) sim.emit('Too fast: up here they only get hot. Below 100 kt.', 'warn'); },
    parkBrake(sim, to) { const S = sim.S; if (to === 'up' && (airborne(S) || S.air.ias > 30)) sim.emit('Not now: the wheels would lock.', 'warn'); if (to === 'down' && S.tm.align.t > 0 && !S.tm.align.ok) sim.emit('Do not roll yet: the INS is still aligning, and it would begin again.', 'warn'); },
    chuteLever(sim, to) {
      const S = sim.S;
      if (to === 'aft') { if (S.chute === 'gone') return sim.emit('The container is empty.', 'warn'); S.chute = airborne(S) ? 'gone' : 'out'; sim.emit(airborne(S) ? 'In the air it is torn off. Now you have none.' : S.air.ias > 40 ? 'The chute is out.' : 'The chute drops out behind the jet.', airborne(S) || S.air.ias <= 40 ? 'warn' : 'good'); }
      else if (S.chute === 'out') { S.chute = 'gone'; sim.emit('The chute is off.', 'good'); }
    },
    apDisc: pressed((sim, S) => {
      if (!S.trim) return sim.emit('The trim is at zero already.', 'warn');
      if (airborne(S)) return sim.emit('Not yet: the trim holds your 14\u00b0 for you.', 'warn');
      S.trim = noseUp(S) ? 1 : 0; sim.emit(S.trim ? 'A tone: the trim goes back, and the nose comes down.' : 'A tone: the trim is at zero.', 'good');
    }),
    wipe(sim, to) { const S = sim.S; if (to !== 'round') return; if (!pressure(S)) sim.emit('Nothing moves: the engine has to drive the pumps first.', 'warn'); else if (airborne(S)) sim.emit('Not in the air.', 'warn'); else S.wiped = true; },
    paTest(sim, to) { if (to === 'on' && airborne(sim.S)) { sim.S.sw.paTest = 'off'; sim.emit('Only on the ground.', 'warn'); } },
    cdveTest(sim, to) { if (to !== 'off' && airborne(sim.S)) { sim.S.sw.cdveTest = 'off'; sim.emit('Never in the air: this takes the flight controls away from you.', 'warn'); } },
    fbwGain(sim, to) { if (to === 'gain' && airborne(sim.S)) sim.emit('GAIN CDVE is the emergency law. Back to NORM.', 'warn'); },
    /* ---------- fuel ---------- */
    affDetot(sim, to) { const S = sim.S; if (to === 'plus' && detotDone(S)) sim.emit('DETOT has its figure already.', 'warn'); },
    /* ---------- PCN ---------- */
    insMode(sim) { sim.S.knob = 1.5; },                                       // you pass others on the way round: it only speaks where the knob stays
    pcnPrep: pressed((sim, S) => { if (!uniOn(S)) return sim.emit(S.power ? 'The windows are dark: the INS knob is at AR.' : 'No power.', 'warn'); Object.assign(S.pcn, { prep: true, pad: '' }); }),
    pcnKeypad: pressed((sim, S) => {
      const p = S.pcn, w = S.sw.pcnParam, say = t => sim.emit(t, 'warn');
      if (!uniOn(S)) return say(S.power ? 'The windows are dark: the INS knob is at AR.' : 'No power.');
      if (p.prep) { p.wp = '20'; p.prep = false; return; }
      if (S.sw.insOp !== 'n') return say('The small INS knob is not at N: nothing can be typed.');
      if (p.wp === '00') return say('00 is where the jet believes it stands, and that cannot be changed. PREP first, then 20.');
      if (w !== 'lg' && w !== 'alt') return say('The knob under the windows decides what you type: L/G or ALT.');
      const f = w === 'alt' ? 'alt' : S.entry.lat ? 'lon' : 'lat';
      if (S.entry[f]) return say('That is in already.');
      p.pad = f;
    }),
    pcnInsert: pressed((sim, S) => { const p = S.pcn; if (!uniOn(S)) return; if (!p.pad) return sim.emit('Nothing typed yet, so there is nothing to insert.', 'warn'); S.entry[p.pad] = true; p.pad = ''; }),
    pcnVal: pressed((sim, S) => {
      if (!uniOn(S) || S.val) return;
      if (!aligning(S)) return sim.emit('VAL is dark: nothing to accept. It lights with the INS knob at ALN.', 'warn');
      if (!placed(S)) return sim.emit('Nothing to accept yet: the INS does not know where it stands. Position and height first.', 'warn');
      S.val = true;
    }),
    /* ---------- weapon panels and the stick ---------- */
    pcaApp(sim, to) { const S = sim.S; if (to === 'on' && inAir(mode(S))) { S.sw.pcaApp = 'off'; sim.emit(`The word over it is TAF now. ${S.sw.cnm === 'neutral' ? 'Press 530 once more' : 'The weapon switch on the throttle to NEUTRAL'} first, and it says APP.`, 'warn'); } else if (to === 'on' && !bus(S)) { S.sw.pcaApp = 'off'; sim.emit('The panel is dark.', 'warn'); } },
    pca530(sim, to) { const S = sim.S; if (to !== 'on') return; if (S.sw.cnm !== 'neutral') sim.emit('This button only counts with the switch on the throttle at NEUTRAL.', 'warn'); S.sw.pcaApp = 'off'; },
    masterArm(sim, to) { if (to === 'arme' && onWheels(sim.S)) sim.emit('Not on the ground.', 'warn'); },
    cmdFwd: pressed(sim => fight.cmd(sim, 'fwd')), cmdAft: pressed(sim => fight.cmd(sim, 'aft')), cmdIn: pressed(sim => fight.cmd(sim, 'in')),
    tdcSlew: pressed(fight.slew), tdc: pressed(fight.press), magSearch: pressed(fight.search), magSlave: pressed(fight.slave),
    decoyRel: pressed(sim => fight.dispense(sim, false)), panicBtn: pressed(sim => fight.dispense(sim, true)),
    jammerBtn: pressed((sim, S) => { if (!bus(S) || S.sw.jammerSw === 'off') return sim.emit('The jammer is off: the BR switch, on the right console, is at A.', 'warn'); S.jam = !S.jam; }),
    gunArm(sim, to) { if (to === 'up' && onWheels(sim.S)) sim.emit('Not on the ground.', 'warn'); },
    sttTws(sim, to) { if (to === 'pid' && sim.S.r.lock) sim.emit('PID is the looser lock. It cannot guide a Super 530D: back to PIC, or the trigger does it for you.', 'warn'); },
    iffBtn: pressed((sim, S) => {
      if (onWheels(S)) return sim.emit('On the ground this button steers the nosewheel.', 'warn');
      if (fight.dark(S)) return sim.emit(fight.dark(S), 'warn');
      if (S.sw.iffPower === 'off') return sim.emit('The interrogator is off: its knob is behind the PCN.', 'warn');
      if (fight.mute(S)) return sim.emit(fight.mute(S), 'warn');
      if (!contact(S)) return sim.emit('Nobody on the radar to ask.', 'warn');
      if (S.iff.now) return;
      Object.assign(S.iff, { now: true, t: 0 });
    }),
    trigger1: pressed(fight.halfway), trigger: pressed(fight.trigger),
    /* the gun, on the weapon panel of the photo `fight`: with it selected the fourth and the fifth button choose how fast it fires (page 235). MAG turns to MAV and back by itself: S.sw.fMag */
    fLen: pressed((sim, S) => { if (mode(S) === 'can') S.canRate = 'len'; else sim.emit(bus(S) ? 'LEN is only there while the gun is selected.' : 'The panel is dark.', 'warn'); }),
    fRap: pressed((sim, S) => { if (mode(S) === 'can') S.canRate = 'rap'; else sim.emit(bus(S) ? 'RAP is only there while the gun is selected.' : 'The panel is dark.', 'warn'); }),
  }),

  tick(sim, dt, real) {
    const S = sim.S, L = S.sw, e = E(S), a = S.air, C = S.caution;
    follow(S);
    S.rt += real;
    /* The kit burns what the engine takes at sea level; higher up it is less. And on a fast clock the tanks run down as at 1x: reading takes as long as ever */
    const used = real > 0 ? Math.min(dt, real) : dt, burnt = e.ff / 3600 * thin(S) * used;
    S.fuel += e.ff / 3600 * dt - burnt; S.detot = Math.max(0, S.detot - burnt);
    if (airborne(S)) S.fuel = Math.max(700, S.fuel);
    if (S.power) S.lox = Math.max(1, S.lox - used / 7200);
    /* ---------- starting ---------- */
    S.go = false;
    S.up = e.lit && (n1(S) >= GEN || S.up && n1(S) > STARTER_OUT); S.over = !e.lit ? 0 : !S.up ? 1 : Math.max(0, S.over - dt / 9);
    S.gts = toward(S.gts, S.on.start ? 1 : 0, dt / (S.on.start ? 3 : 5));
    if (S.on.start && e.lit) S.loose = false;
    if (S.tm.crank.ok && !S.on.start) { S.tm.crank.ok = false; S.tm.crank.t = 0; sim.emit('A minute without a light: the starter lets go. See what is missing, and press again.', 'warn'); }
    S.cooled = radarOn(S) ? 0 : Math.min(99, S.cooled + dt);
    S.reserve = toward(S.reserve, Math.max(epRuns(S) ? 210 : 0, S.hyd.b), 90 * dt);
    if (L.canopyLock === 'aft') S.canopy = toward(S.canopy, L.canopy === 'closed' ? 0 : 1, dt / 4);
    S.ab = S.hyd.a > 100 ? toward(S.ab, L.airbrake === 'out' ? 1 : 0, dt / 4) : S.ab;
    if (L.affDetot !== 'rest' && S.power) S.detot = clamp(S.detot + (L.affDetot === 'plus' ? 1 : -1) * 260 * real, 0, L.affDetot === 'plus' ? Math.max(S.detot, sheet(S)) : 9990);
    if (S.tm.cold.ok && !S.told) { S.told = true; sim.emit(pressure(S) ? 'The red light stays: the oil is still cold. Take the stick all the way round first.' : 'The red light stays: there is no hydraulic pressure.', 'warn'); }
    if (!S.tm.cold.t) S.told = false;
    /* ---------- inertial unit ---------- */
    if (!uniOn(S)) { S.val = false; S.pcn.prep = false; S.pcn.pad = ''; }
    if (S.knob > 0 && (S.knob -= real) <= 0 && S.power && !aligned(S)) {
      const k = L.insMode, say = k === 'nav' || k === 'sec' ? 'Too early: it is not aligned. Back to ALN, and it goes on where it was.' : k === 'alcm' ? 'The sign-out sheet says FULL ALIGNMENT: there is no stored heading today. ALN.' : k === 'aln' && !bus(S) ? 'The battery alone is not enough: this waits for the engine.' : '';
      if (say) sim.emit(say, 'warn');
    }
    /* ---------- flying ---------- */
    if (onWheels(S) && a.ias > S.v0) a.ias = Math.min(a.ias, S.v0 + push(S) * dt);                    // it does not run away from its brakes, nor from a throttle pulled back
    if (dt > 0) { S.jx += ((a.ias - S.v0) / dt / 19.3 - S.jx) * Math.min(1, 2.5 * dt); S.v0 = a.ias; if (Math.abs(S.jx) < .004) S.jx = 0; }
    if (airborne(S) && S.gear === 1 && a.aoa > 11) S.trim = 2;                // you trimmed it to 14 degrees
    if (airborne(S) && S.gear < 1) S.trim = 0;
    if (onWheels(S) && on(S, 'dirav') && L.pedals !== 'centre' && a.ias > 2 && a.ias < 40) { const to = L.pedals === 'right' ? RUNWAY : STAND; if (Math.abs(a.hdg - to) <= 95) a.hdg = toward(a.hdg, to, 7 * dt); }
    /* the next point: on the way home it is the field, somewhere else it lies ahead */
    const land = a.scene === 'lnd', out = Math.abs(off180(a.hdg - RUNWAY)) > 90, near = !land ? 3 : onWheels(S) ? .1 : out ? 2.4 : S.away ? Math.max(.2, a.alt / 318) : .2;
    if (land && out) S.away = true;
    if (navOk(S) && a.ias > 30) { S.wpd = toward(S.wpd, near, a.tas / 3600 * dt); if (land) S.wpb = a.hdg + toward(off180(S.wpb - a.hdg), out ? -90 : 0, 14 * dt); }
    fight.tick(sim, dt, real);

    C.panneR = S.power && RED.some(k => C[k] && !S.ack[k]); C.panneY = S.power && YELLOW.some(k => C[k] && !S.ack[k]);
  },

  radio: {
    /* the men beside the jet: they only hear you with the canopy up */
    chocksOut: crew((S, sim) => { S.chocks = false; sim.emit('Ground: chocks are out.', 'good'); }),
    chocksIn: crew((S, sim) => { S.chocks = true; sim.emit('Ground: chocks are in.', 'good'); }),
    /* the tower */
    towerTaxi: tower((S, sim) => {
      if (airborne(S)) return sim.emit('That is for a jet on the ground.', 'warn');
      if (!E(S).lit) return sim.emit('Start the engine first.', 'warn');
      if (S.air.ias >= 3) return sim.emit('You are rolling already.', 'warn');
      S.cleared = 'taxi'; sim.emit('Ground: Tower. Taxi to runway two five.', 'good');
    }),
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
    const S = sim.S, L = S.sw, up = kind === 'flight', w = SCENE[S.air.scene] || SCENE.to, none = { t: 0, ok: false };
    Object.assign(S, { fuel: w.fuel, detot: w.fuel, wpd: w.wpd, wpb: w.wpb, kb: { open: false, page: w.kb }, thr: L.throttle, canopy: 0, ab: L.airbrake === 'out' ? 1 : 0, reserve: 280, up: true, over: 0, wiped: true, cooled: 0, chocks: false, val: true, entry: { lat: true, lon: true, alt: true }, pcn: { wp: '20', prep: false, pad: '' },
      gear: up && L.gearLever === 'up' ? 0 : 1, v0: S.air.ias, lox: 4.6, cleared: S.air.scene === 'shut' ? 'land' : '' });
    E(S).n2 = IDLE + (100 - IDLE) * LEVER[L.throttle]; E(S).gen = true;
    for (const k of ['crank', 'sweep', 'pa', 'cdve', 'cold']) Object.assign(S.tm[k], none);
    S.on.start = false; follow(S); fight.scene(sim);
  },

  /* What there is to hear. Without hydraulic pressure nothing moves and nothing makes a noise */
  hear: S => ({
    avionics: S.power ? .2 + (hudOn(S) ? .2 : 0) + (vtbOn(S) ? .25 : 0) + (radarOn(S) ? .2 : 0) + (uniOn(S) ? .15 : 0) : 0, air: bus(S) && S.canopy === 0 ? 1 : 0,
    starter: S.gts, canopy: S.canopy, flaps: null, gear: S.hyd.a > 100 ? S.gear : null, brake: S.hyd.a > 100 ? S.ab : null,
  }),
  /* the Magic in the headset: nothing while it looks, a tone when it has somebody (page 230). And the warning scope */
  seeker: S => mode(S) === 'mag' && sees(S) && !(S.pull > 0) ? 'lock' : fight.warning(S),
  marks,

  running: {
    fbwGain: 'norm', gLimiter: 'aa', spinSw: 'norm', pelles: 'auto', souris: 'auto', becs: 'auto', vuhfMode: 'ff', uhfMode: 'm', chuteLever: 'forward', parkBrake: 'up', bingoSel: '12', canopy: 'closed', canopyLock: 'forward',
    battSw: 'on', trSw: 'on', alt1: 'on', alt2: 'on', avSon: 'on', epSw: 'on', ignSel: 'g', coupeFeu: 'open', pumpL: 'on', pumpR: 'on', starterPump: 'on', starterCover: 'open', throttle: 'idle',
    insMode: 'nav', insOp: 'n', pcnParam: 'drlt', hudPower: 'on', vtbPower: 'on', radarPower: 'sil', radAltPower: 'on', hudAlt: 'h', hsiMode: 'nav', ewMode: 'vei', jammerSw: 'on', rwrSw: 'on', mlwsSw: 'on', decoyMode: 'sa', decoyProg: '1',
    pitotHeat: 'on', capSec: 'on', sbyAdiKnob: 'uncaged', iffPower: 'sect', jvnSw: 'n', missileSel: 'auto', s530Salvo: 'par', s530Fire: 'aut', gunArm: 'down', fSel: 'auto', fPar: 'par', fAut: 'aut', cnm: 'neutral', dirav: 'off', airbrake: 'in', toeBrakes: 'released', pedals: 'centre',
  },
  flight: { gearLever: 'up', throttle: 'cruise', parkBrake: 'down' },
});

/* DETOT belongs at the total on the sign-out sheet. What has burned since counts, if you set it once already */
const sheet = S => S.air.scene ? S.fuel : INSIDE + OUTSIDE;
export const detotDone = S => S.detot >= sheet(S) - 1;
export const detotSet = S => S.detot >= sheet(S) - 15;
function crew(f) { return sim => { const S = sim.S; if (!onWheels(S)) sim.emit('Nobody answers: they are on the ground, and you are not.', 'warn'); else if (!standing(S)) sim.emit('Not while the jet rolls. Stop first.', 'warn'); else if (S.canopy < 1) sim.emit('They do not hear you: the canopy has to be open.', 'warn'); else f(S, sim); }; }
function tower(f) { return sim => { const S = sim.S; if (!S.power || S.sw.vuhfMode === 'o' && S.sw.uhfMode === 'ar') sim.emit('Nothing in the headset: both radios are off.', 'warn'); else f(S, sim); }; }
