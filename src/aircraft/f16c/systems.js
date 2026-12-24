/* ============================================================
   F-16C VIPER · SYSTEMS
   What each switch does. The jet fuel starter turns the engine to
   about a quarter speed, the throttle gives it fuel, and the lights go
   out one after another as the generators come up. Figures are from
   Chuck's F-16C guide, parts 4 and 7.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const E = S => S.eng.E;
const engineAir = S => E(S).lit && S.sw.airSource === 'norm';         // what cools the avionics
export const avionics = (S, id) => S.power && S.sw[id] === 'on';
export const ded = S => avionics(S, 'ufcSw') && S.sw.mmcSw === 'on';
export const mfd = S => avionics(S, 'mfdSw');
const flcsTest = S => S.power && S.sw.flcsPwrTest === 'test';
const lampTest = S => S.power && S.sw.malIndTest === 'in';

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
    dms: { to: 'centre', after: 1.2 }, tms: { to: 'centre', after: 1.2 }, dcs: { to: 'centre', after: 1.2 }, cursor: { to: 'centre', after: 2 },
    /* above 85 % the parking brake lets go by itself */
    parkBrake: { to: 'antiskid', after: .1, when: S => S.sw.parkBrake === 'park' && E(S).n2 > 85.5 },
  },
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
  state: () => ({ nws: false, ded: 'cni', bogey: null, shots: 0, wpn: 'A120B', boresight: false, tndl: false, gpsTime: false, load: false }),
  on: {
    nwsBtn(sim, to) { if (to === 'in') sim.S.nws = sim.S.air.ias < 45; },
    insKnob(sim, to) { if (to !== 'off') sim.S.ded = 'ins'; },
    dcs(sim, to) { if (to === 'rtn') sim.S.ded = 'cni'; },
    icpTime(sim, to) { if (to !== 'in') return; if (sim.S.ded === 'dlnk') sim.S.gpsTime = true; else sim.S.ded = 'time'; },
    icpList(sim, to) { if (to === 'in') sim.S.ded = 'list'; },
    icpEntr(sim, to) { if (to === 'in' && sim.S.ded === 'list') sim.S.ded = 'dlnk'; },
    icpIff(sim, to) { if (to === 'in') sim.S.ded = 'iff'; },
    osbXmt(sim, to) { if (to === 'in') sim.S.tndl = true; },
    osbLoad(sim, to) { if (to === 'in') sim.S.load = true; },
    osbMsl(sim, to) { if (to === 'in') sim.S.wpn = 'A120C'; },
    icpAa(sim, to) { if (to === 'in' && !sim.S.bogey) sim.S.bogey = { rng: 34, lock: false }; },
    tms(sim, to) { if (to === 'up' && sim.S.bogey) { sim.S.bogey.lock = true; sim.S.bogey.n = (sim.S.bogey.n || 0) + 1; } },
    weaponRelease(sim, to) {
      if (to !== 'in') return;
      if (sim.S.sw.masterArm !== 'arm') { sim.emit('Nothing leaves the rail: MASTER ARM is not at ARM.', 'warn'); return; }
      if (sim.S.bogey && sim.S.bogey.lock) { sim.S.shots++; sim.emit('Fox three.', 'good'); }
    },
  },
  tick(sim, dt) {
    const b = sim.S.bogey;
    if (b) b.rng = Math.max(6, b.rng - dt * (b.lock ? .28 : .05));
  },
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
    insKnob: 'nav', midsLvt: 'on', iffMaster: 'norm', saiCage: 'uncaged', storesConfig: 'cat1', oxySupply: 'on', oxyDiluter: 'norm', rwrPower: 'on', cmdsRwr: 'on', cmdsJmr: 'on', cmdsChaff: 'on', cmdsFlare: 'on', cmdsMode: 'semi', cmdsPrgm: '1', hmcsInt: 'inc',
    gearHandle: 'down', masterLt: 'norm', antiColl: 'on', posLt: 'steady', wingTailLt: 'brt',
  },
  flight: { gearHandle: 'up', throttle: 'mid', parkBrake: 'antiskid', probeHeat: 'on', rdrAlt: 'on' },
});
