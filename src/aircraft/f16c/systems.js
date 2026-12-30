/* ============================================================
   F-16C VIPER · SYSTEMS
   What each switch does. The jet fuel starter turns the engine to
   about a quarter speed, the throttle gives it fuel, and the lights go
   out one after another as the generators come up. Figures are from
   Chuck's F-16C guide, parts 4 and 7. What is shot at, and with what, is in combat.js.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { fightState } from '../kit/fight.js';
import * as fight from './combat.js';
import * as strike from './strike.js';
export * from './combat.js';
import { diving, letGo, steers } from './runs.js';
import { podStart } from './pod.js';
import { mavStart } from './mav.js';
import { htsStart } from './hts.js';
import { harmStart } from './harm.js';
import { radarStart } from './radar.js';
export * from './runs.js';
export { ground, dedMoves, osbLive, osbSays, delivery, computed, holding, profile, stickOn, pageOn, lasing, awake, waking } from './strike.js';

const E = S => S.eng.E;
const engineAir = S => E(S).lit && S.sw.airSource === 'norm';         // what cools the avionics
export const avionics = (S, id) => S.power && S.sw[id] === 'on';
export const ded = S => avionics(S, 'ufcSw') && S.sw.mmcSw === 'on';
export const mfd = S => avionics(S, 'mfdSw');
const flcsTest = S => S.power && S.sw.flcsPwrTest === 'test';
const lampTest = S => S.power && S.sw.malIndTest === 'in';

/* a figure keyed in for the wingspan */
const type = (S, d) => { S.w.key = (S.w.key + d).slice(S.ded === 'lasr' ? -4 : -2); };
/* a key of the ICP: on some pages it is a figure, on the lists it opens what is written beside that figure */
const OPENS = { cni: { 4: 'stpt' }, list: { 5: 'man', 0: 'misc' }, misc: { 5: 'lasr', 0: 'harm' } };
function key(sim, d) { const S = sim.S; if (strike.dedDoes(sim, 'key', d)) return; if (S.ded === 'man' || S.ded === 'lasr') type(S, d); else if (OPENS[S.ded]?.[d] && (S.ded !== 'cni' || S.g.typed)) { S.ded = OPENS[S.ded][d]; S.w.key = ''; } }

/* the same key in the other photo, also when it is still in from the last press: 0 twice, quickly, is two */
const again = (sim, id) => { if (sim.S.sw[id] === 'in') sim.set(id, 'out'); sim.set(id, 'in'); };

/* INS status on the data entry display: 99 at the start, 10 when it is finished */
export const insStatus = S => S.tm.align.ok ? 10 : Math.max(20, Math.round((99 - 89 * S.tm.align.t / S.tm.align.need) / 10) * 10 || 20);

export const sys = makeSystems({
  power: S => S.sw.mainPwr !== 'off' || S.gen,
  fuel: 7100,
  engines: [{
    key: 'E',
    crank: S => S.on.jfs,
    fuel: S => S.sw.throttle !== 'off',
    lever: S => ({ mid: .62, mil: 1, ab: 1 })[S.sw.throttle] || 0,
    burner: S => S.sw.throttle === 'ab',
    motor: 25, lightMin: 20, spool: 16, idle: 70, mil: 98, toIdle: 26, genAt: 60,
    egt: [690, 480, 920, 960], ff: [1000, 9200, 42000], oil: 30,
  }],
  genOn: S => S.sw.mainPwr === 'main',
  latch: {
    /* the starter lets go by itself at 55 % */
    jfs: { on: S => S.power && S.sw.jfsSw !== 'off' && S.tm.jfs.ok, off: S => S.sw.jfsSw === 'off' || E(S).n2 >= 55 },
  },
  timers: {
    jfs: { need: 9, run: S => S.power && S.sw.jfsSw !== 'off', clear: S => S.sw.jfsSw === 'off' },
    mainGen: { need: 7, run: S => S.gen, clear: S => !S.gen },
    align: { need: S => S.sw.insKnob === 'stor' ? 90 : 480, run: S => S.gen && ded(S) && ['norm', 'stor'].includes(S.sw.insKnob), clear: S => S.sw.insKnob === 'off' },
    gps: { need: 60, run: S => avionics(S, 'gpsSw'), clear: S => S.sw.gpsSw === 'off' },
    sync: { need: 12, run: S => S.sw.midsLvt === 'on' && S.tm.gps.ok && S.tm.align.ok, clear: S => S.sw.midsLvt !== 'on' },
    flcs: { need: 3, run: flcsTest, clear: S => !flcsTest(S) },
    bit: { need: 20, run: S => S.gen && S.sw.flcsBit === 'bit' },
    lamps: { need: .6, run: lampTest, clear: S => !lampTest(S) },
  },
  align: 'align',
  hyd: { a: ['E', 3050], b: ['E', 3000] },
  springs: {
    flcsPwrTest: { to: 'norm', after: 7 },
    jfsSw: { to: 'off', after: .1, when: S => E(S).n2 >= 55 },
    flcsBit: { to: 'off', after: .1, when: S => S.tm.bit.ok },
    dms: { to: 'centre', after: 1.2 }, tms: { to: 'centre', after: 1.2 }, dcs: { to: 'centre', after: 1.2 }, cms: { to: 'centre', after: 1.2 }, cursor: { to: 'centre', after: 2 },
    stptSw: { to: 'centre', after: .6 }, hudDcs: { to: 'centre', after: 1.2 }, hudDcsV: { to: 'centre', after: .35 }, manRng: { to: 'centre', after: .6 },
    trigger1: { to: 'out', after: .3, when: S => !!S.strike && !diving(S) && !steers(S) },      // stays in while he aims, and the finger comes off it with the pull-out; while it steers a bomb nobody but you lets go of it
    trigger: { to: 'out', after: .5 },                                       // a press is a burst of a second: combat.js
    /* above 85 % the parking brake lets go by itself */
    parkBrake: { to: 'antiskid', after: .1, when: S => S.sw.parkBrake === 'park' && E(S).n2 > 85.5 },
  },
  stays: { weaponRelease: strike.holding },                                 // the computer lets the bomb go, and until then the thumb stays on it
  quick: (S, id) => strike.ground(S) && /^(osb|icp|hud|expFov|tms|nwsBtn)/.test(id),      // the keypads, and the buttons that go round the weapons, the fuzes and the pages
  gear: S => S.sw.gearHandle === 'down',
  lamps: {
    flcsRly: S => lampTest(S) || S.power && !S.gen && !S.on.jfs && !flcsTest(S),
    toFlcs: S => lampTest(S) || flcsTest(S) || S.on.jfs && E(S).n2 < 55,
    flcsPmg: S => lampTest(S) || flcsTest(S),
    flcsPwr: S => lampTest(S) || flcsTest(S),
    mainGen: S => S.power && !S.tm.mainGen.ok,
    stbyGen: S => S.power && !S.gen,
    epuGen: lampTest, epuRun: lampTest,
    jfsRun: S => lampTest(S) || S.on.jfs,
    bitRun: S => lampTest(S) || S.gen && S.sw.flcsBit === 'bit' && !S.tm.bit.ok,
    engFire: S => lampTest(S) || S.power && S.sw.fireTest === 'in',
    engine: S => lampTest(S) || S.power && E(S).n2 < 60,
    hydOil: S => lampTest(S) || S.power && (E(S).oil < 15 || S.hyd.a < 1000),
    flcs: lampTest,
    canopyLt: S => lampTest(S) || S.power && S.sw.canopySw !== 'down',
    nws: S => S.power && !!S.nws,
    elecSys: S => lampTest(S) || S.power && !S.tm.mainGen.ok,
    sec: S => lampTest(S) || S.power && (E(S).n2 < 20 || S.sw.engCont === 'sec'),
    probeCau: S => lampTest(S) || S.power && S.sw.probeHeat === 'test' && Math.floor(S.t * 4) % 2 === 0,
    overheat: S => lampTest(S) || S.power && S.sw.fireTest === 'in',
    equipHot: S => lampTest(S) || S.power && !engineAir(S) && (S.sw.mmcSw === 'on' || S.sw.fcrPwr === 'on'),
    fuelLow: S => lampTest(S) || S.power && (S.sw.fuelQty === 'test' || S.fuel < 900),
    seatNot: S => lampTest(S) || S.power && S.sw.ejectLever === 'safe',
    antiSkid: S => lampTest(S) || S.power && S.sw.parkBrake === 'off',
    gearDown: S => S.power && S.gear === 1,
    gearMove: S => S.power && (S.gear !== 1 && S.gear !== 0),
  },
  warn: ['mainGen', 'stbyGen', 'engine', 'hydOil', 'elecSys', 'sec', 'canopyLt', 'equipHot', 'seatNot', 'fuelLow'],
  master: { on: ['elecSys', 'sec', 'equipHot', 'fuelLow'], reset: 'masterCaution' },
  state: () => ({ nws: false, ded: 'cni', tndl: false, gpsTime: false, load: false, fight: fightState(), ...fight.arms(), ...strike.groundState(), ...podStart(), ...mavStart(), ...harmStart(), ...radarStart(), ...htsStart() }),
  on: {
    nwsBtn(sim, to) { if (to !== 'in') return; if (sim.S.air.ias < 45) sim.S.nws = true; else { sim.S.nws = false; fight.step(sim.S); } },
    insKnob(sim, to) { if (to !== 'off') sim.S.ded = 'ins'; },
    dcs(sim, to) { if (to === 'rtn') sim.S.ded = 'cni'; },
    icpTime(sim, to) { if (to !== 'in' || strike.dedDoes(sim, 'key', '6')) return; if (sim.S.ded === 'dlnk') sim.S.gpsTime = true; else if (['man', 'lasr'].includes(sim.S.ded)) type(sim.S, '6'); else sim.S.ded = 'time'; },
    icpList(sim, to) { if (to === 'in') sim.S.ded = 'list'; },
    icpEntr(sim, to) { const S = sim.S; if (to !== 'in' || strike.dedDoes(sim, 'entr')) return; if (S.ded === 'list') S.ded = 'dlnk'; else if (S.ded === 'man' && S.w.key) { S.w.wspan = +S.w.key; S.w.key = ''; } else if (S.ded === 'lasr' && S.w.key) { if (/^1\d{3}$/.test(S.w.key)) S.g.code = +S.w.key; else sim.emit('That is no laser code. Four figures, and the first is always 1.', 'warn'); S.w.key = ''; } },
    ...Object.fromEntries([1, 2, 3, 4, 5, 7, 8, 9].map(d => ['icp' + d, (sim, to) => { if (to === 'in') key(sim, String(d)); }])),
    icpMsel(sim, to) { if (to === 'in' && strike.ground(sim.S)) key(sim, '0'); }, hudMsel(sim, to) { if (to === 'in') again(sim, 'icpMsel'); },
    icpRcl(sim, to) { if (to === 'in') sim.S.w.key = ''; },
    icpIff(sim, to) { if (to === 'in') sim.S.ded = 'iff'; },
    osbXmt(sim, to) { if (to === 'in') sim.S.tndl = true; },
    osbLoad(sim, to) { if (to === 'in') sim.S.load = true; },
    /* the same switch in two photos is one switch */
    masterArm(sim, to) { sim.set('hudArm', to); }, hudArm(sim, to) { sim.set('masterArm', to); },
    laserArm(sim, to) { sim.set('hudLaser', to); }, hudLaser(sim, to) { sim.set('laserArm', to); },
    icpAa(sim, to) { if (to === 'in') sim.set('hudAa', 'in'); }, icpAg(sim, to) { if (to === 'in' && strike.ground(sim.S)) sim.set('hudAg', 'in'); },
    hudAg(sim, to) { if (to === 'in') strike.agButton(sim.S); }, hudDcs(sim, to) { if (to !== 'centre') sim.set('dcs', to); }, hudDcsV(sim, to) { if (to !== 'centre') strike.dedDoes(sim, 'dcs', to); }, stptSw: strike.stpt,
    ...Object.fromEntries(['L', 'R'].flatMap(q => Array.from({ length: 20 }, (_, i) => [`osb${q}${i + 1}`, (sim, to) => { if (to === 'in') strike.osb(sim, q, i + 1); }]))),
    ...Object.fromEntries(['List', 'Time', 'Entr', 'Rcl'].map(k => ['hud' + k, (sim, to) => { if (to === 'in') again(sim, 'icp' + k); }])),
    osbMsl(sim, to) { if (to === 'in') sim.set('hudMsl', 'in'); }, osbSlave(sim, to) { if (to === 'in') sim.set('hudSlave', 'in'); },
    hudAa(sim, to) { if (to === 'in') sim.S.w.aa = !sim.S.w.aa; },
    osbAam(sim, to) { if (to === 'in' && fight.mode(sim.S) === 'aam') sim.S.w.gun = !sim.S.w.gun; },
    hudMsl(sim, to) { if (to === 'in' && fight.round(sim.S)) fight.nextType(sim.S); },
    hudSlave(sim, to) { const w = sim.S.w; if (to === 'in' && fight.round(sim.S)) { w.los = w.los === 'slave' ? 'bore' : 'slave'; w.free = false; } },
    osbSpot(sim, to) { const w = sim.S.w; if (to === 'in' && fight.seeker(sim.S)) w.spot = w.spot === 'spot' ? 'scan' : 'spot'; },
    osbCool(sim, to) { const w = sim.S.w; if (to === 'in' && fight.seeker(sim.S)) w.cool = !w.cool; },
    osbRngDn(sim, to) { if (to === 'in') fight.scale(sim.S, -1); }, osbRngUp(sim, to) { if (to === 'in') fight.scale(sim.S, 1); },
    osbAz(sim, to) { if (to === 'in') sim.S.r.az = { 6: 3, 3: 1, 1: 6 }[sim.S.r.az]; },
    dms(sim, to) { if (fight.mode(sim.S) === 'ag') { strike.dms(sim, to); return; } if (to === 'down') sim.S.r.soi = 'fcr'; if (to === 'up') sim.S.r.soi = 'hud'; },
    tms: fight.tms, tmsR(sim, to) { if (to === 'in') fight.tms(sim, 'right'); }, tmsRl(sim, to) { if (to === 'in') fight.tms(sim, 'rightl'); }, tmsL(sim, to) { if (to === 'in') fight.tms(sim, 'left'); },
    expFov(sim, to) { if (to === 'in') strike.hand(sim, 'fov'); }, manRng(sim, to) { if (to !== 'centre') strike.hand(sim, 'zoom', to === 'cw' ? 1 : -1); }, trigger1: strike.laser,
    cursor: fight.slew, cms: fight.dispense,
    uncageBtn(sim, to) { if (to === 'in') fight.uncage(sim); },
    trigger(sim, to) { if (to === 'in') fight.squeeze(sim); },
    weaponRelease(sim, to) { if (to === 'in') fight.release(sim); else letGo(sim); },
  },
  tick: fight.fight,
  seeker: S => S.fight.foes.length ? fight.tone(S) : null,
  marks: fight.marks,
  ready(sim) { sim.S.sw.hudLaser = sim.S.sw.laserArm = [sim.S.sw.laserArm, sim.S.sw.hudLaser].includes('arm') ? 'arm' : 'off'; sim.S.sw.hudArm = sim.S.sw.masterArm = sim.S.sw.masterArm !== 'off' ? sim.S.sw.masterArm : sim.S.sw.hudArm; fight.scene(sim); },
  radio: {
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Chocks are clear.', 'good'); },
    helmet(sim) { sim.S.hmcs = true; sim.emit('Helmet sight fitted.', 'good'); },
  },
  hear: S => ({
    avionics: S.power ? .1 + ['mmcSw', 'mfdSw', 'ufcSw', 'gpsSw', 'fcrPwr', 'stStaSw'].filter(k => S.sw[k] === 'on').length * .15 : 0,
    air: S.power && E(S).n2 > 50 && ['norm', 'ram'].includes(S.sw.airSource) ? 1 : 0,
    starter: S.on.jfs ? 1 : S.sw.jfsSw !== 'off' ? S.tm.jfs.t / S.tm.jfs.need : 0,
    canopy: { down: 0, up: 1 }[S.sw.canopySw], brake: S.hyd.a > 500 ? S.sw.speedBrake === 'open' : null, gear: S.hyd.b > 500 ? S.gear : null,        // without pressure they stay put
  }),
  running: {
    ejectLever: 'armed', mainPwr: 'main', jfsSw: 'off', throttle: 'idle', engFeed: 'norm', airSource: 'norm', canopySw: 'down', parkBrake: 'park',
    mmcSw: 'on', stStaSw: 'on', mfdSw: 'on', ufcSw: 'on', gpsSw: 'on', rightHdpt: 'on', fcrPwr: 'on', rdrAlt: 'stby', comm1Vol: 'on', comm2Vol: 'on', uhfFunc: 'both', hudSym: 'on', cni: 'ufc',
    insKnob: 'nav', rfSw: 'norm', midsLvt: 'on', iffMaster: 'norm', saiCage: 'uncaged', storesConfig: 'cat1', oxySupply: 'on', oxyDiluter: 'norm', rwrPower: 'on', cmdsRwr: 'on', cmdsJmr: 'on', cmdsChaff: 'on', cmdsFlare: 'on', cmdsMode: 'semi', cmdsPrgm: '1', hmcsInt: 'inc',
    gearHandle: 'down', masterLt: 'norm', antiColl: 'on', posLt: 'steady', wingTailLt: 'brt',
  },
  flight: { gearHandle: 'up', throttle: 'mid', parkBrake: 'antiskid', probeHeat: 'on', rdrAlt: 'on' },
});
