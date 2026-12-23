/* ============================================================
   MIRAGE F1CE · SYSTEMS
   What each switch does. The battery runs an electric motor, the motor
   starts a small turbine and the turbine turns the engine; the pilot gives
   it fuel at 300 to 600 rpm. The warning panel then goes dark piece by
   piece: hydraulics, oil and alternators by themselves, the rest by hand.
   Figures are from Chuck's Mirage F1 guide, parts 4 to 7, 10 and 12.
   100 % is 8400 rpm.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const E = S => S.eng.E;
const turning = S => E(S).lit && E(S).n2 >= 32;                      // fast enough for the alternators
const altOn = (S, id) => turning(S) && S.sw[id] === 'on';
const pumpsOn = S => S.sw.lpPumpL === 'on' || S.sw.lpPumpR === 'on';
const airborne = S => S.air.alt - S.air.ground > 5;
const rwrTest = S => S.power && S.sw.rwrSw === 'on' && S.sw.rwrTest === 'test';
const slowGear = S => S.gear < 1 && airborne(S) && S.air.ias < 215 && E(S).rpm < 8100;
const flapGoal = S => S.sw.hyperMode === 'retracted' ? 0 : S.sw.hyperMode === 'off' || S.hyd.a < 100 ? S.flaps : { up: 0, half: .5, full: 1 }[S.sw.flapLever];

/* what the dials and displays ask for */
export const bar = v => Math.min(210, v);                            // the regulator holds it at 210 bar
export const hydLeft = S => bar(S.hyd.a) / 10;                       // circuit 1, or the services that hang on it
export const hydRight = S => (S.sw.hydSel === 'servos' ? bar(S.hyd.b) : S.hydS) / 10;
export const jpt = S => E(S).egt + (S.hot && E(S).lit ? 260 * Math.max(0, 1 - E(S).n2 / 34) : 0) - (S.sw.t4Reg === 'off' && E(S).n2 > 80 ? 40 : 0);
export const gyros = S => S.power && S.tm.gyro.ok && S.sw.hdgSel !== 'a';
export const stbyHorizon = S => S.power && S.sw.stbyHorizSw === 'on' && S.sw.stbyHorizCage === 'uncaged';
export const sight = S => S.gen && S.sw.sightSw !== 'off';
export const ready = S => S.magic && S.sw.missilePrep === 'on' && S.tm.cool.ok && S.sw.masterArm === 'on';
export const tone = S => ready(S) && !!S.bogey && S.bogey.rng <= 1.4;
export const sightNote = S => tone(S) ? 'O   TONE   O' : ready(S) ? 'MAGIC   ▲   ▲' : S.magic ? 'C+M' : S.sw.sightSw === 'app' ? 'APP' : '';
export const scope = S => S.gen && S.sw.radarMode !== 'off' && S.tm.radStby.ok;
export const emitting = S => scope(S) && S.sw.radarMode === 'em' && S.tm.radar.ok;

/* A checklist can want the sight, the seeker and the target all at once. This is what is missing. */
export const seeker = S => S.sw.missilePrep !== 'on' ? 'missilePrep' : S.sw.masterArm !== 'on' ? 'masterArm' : !S.magic ? 'magicSel' : false;

const inBand = (S, from, to) => S.power && S.air.ias > 60 && S.air.aoa >= from && S.air.aoa < to;
const stopped = S => S.power && !S.gen;
const servoLost = S => S.power && !S.on.servo;

export const sys = makeSystems({
  power: S => S.sw.battSw === 'on' || S.gen,
  fuel: 4240,                                                        // litres, tanks inside only
  engines: [{
    key: 'E', full: 8400,
    crank: S => S.on.start,
    fuel: S => S.sw.throttle !== 'cutoff' && S.sw.fuelCock === 'open' && (E(S).lit || pumpsOn(S)),
    spark: S => S.sw.igniter !== 'vent' || E(S).lit || airborne(S),
    lever: S => (({ low: .64, mid: .8, mil: 1, ab: 1 })[S.sw.throttle] || 0) * (S.dip > 0 ? .82 : 1),
    burner: S => S.sw.throttle === 'ab' && S.sw.abCock === 'open' && S.tm.fon.ok && S.dip <= 0,
    motor: 24, lightMin: 14.3, spool: 20, idle: 34.5, mil: 100, toIdle: 10, genAt: 32,
    egt: [640, 400, 745, 750], ff: [520, 6000, 17500], oil: 32,      // litres an hour
  }],
  genOn: S => S.sw.alt1 === 'on' || S.sw.alt2 === 'on',
  latch: {
    /* The button only sets the sequence off. It ends by itself when the engine runs alone, or after 40 seconds of turning for nothing. */
    start: {
      on: S => S.sw.startBtn === 'in' && S.power && S.sw.startCover === 'open' && S.tm.bp.ok && !E(S).lit,
      off: S => !S.power || S.tm.crank.ok || E(S).lit && E(S).n2 >= 30,
    },
    sec: { on: S => S.gen && S.sw.inverter === 'reset', off: S => !S.gen || S.sw.inverter === 'inverter' },
    servo: { on: S => S.gen && S.sw.servoReset === 'in' && S.hyd.a > 140, off: S => !S.gen || S.hyd.a < 100 },
  },
  timers: {
    bp: { need: 1.5, run: S => S.power && S.sw.starterPump === 'on', clear: S => !S.power || S.sw.starterPump !== 'on' },
    crank: { need: 40, run: S => S.on.start, clear: S => !S.on.start },
    gyro: { need: 90, run: S => S.power && S.sw.hdgSel !== 'a', clear: S => !S.power || S.sw.hdgSel === 'a' },
    radStby: { need: 35, run: S => S.gen && S.sw.radarMode !== 'off', clear: S => S.sw.radarMode === 'off' },
    radar: { need: 180, run: S => S.gen && S.sw.radarMode !== 'off', clear: S => S.sw.radarMode === 'off' },
    cool: { need: 20, run: S => S.power && S.sw.missilePrep === 'on', clear: S => S.sw.missilePrep !== 'on' },
    inj: { need: 3, run: S => S.sw.throttle === 'ab' && E(S).rpm > 8100 && S.sw.abCock === 'open', clear: S => S.sw.throttle !== 'ab' || !E(S).lit || S.sw.abCock !== 'open' },
    fon: { need: 6, run: S => S.sw.throttle === 'ab' && E(S).rpm > 8100 && S.sw.abCock === 'open', clear: S => S.sw.throttle !== 'ab' || !E(S).lit || S.sw.abCock !== 'open' },
    elPump: { need: 8, run: S => S.power && S.sw.elPump === 'on' && S.hyd.a < 140, clear: S => !S.power || S.sw.elPump !== 'on' || S.hyd.a >= 140 },
    bay: { need: 900, run: S => S.gen && S.sw.airValve !== 'on', clear: S => !S.gen || S.sw.airValve === 'on' },
  },
  align: 'gyro',
  /* The kit reaches full pressure at 45 %; this engine idles at 34.5 and has all of it there. */
  hyd: { a: ['E', 276], b: ['E', 276] },
  springs: {
    inverter: { to: 'auto', after: 1, when: S => S.sw.inverter === 'reset' },
    rwrTest: { to: 'off', after: 2.5 },
    magicDesel: { to: 'up', after: 1 },
    rudderTrim: { to: 'neutral', after: .6 },
    /* the nosewheel leaves the ground and the button pops out */
    nwsHi: { to: 'out', after: .1, when: airborne },
  },
  gear: S => S.sw.gearLever === 'down',
  gearTime: 7,
  flaps: flapGoal,
  lamps: {
    /* the warning panel, row by row */
    batt: S => S.power && S.sw.battSw === 'off', alt1: S => S.power && !altOn(S, 'alt1'), alt2: S => S.power && !altOn(S, 'alt2'), tr1: stopped, sec: S => S.power && !S.on.sec,
    bp: S => S.power && !S.tm.bp.ok && !(S.gen && pumpsOn(S)), bpg: S => S.power && !(S.gen && S.sw.lpPumpL === 'on'), bpd: S => S.power && !(S.gen && S.sw.lpPumpR === 'on'), tr2: stopped, niv: S => S.power && S.fuel < 500,
    huile: S => S.power && E(S).oil < 11, ep: S => S.tm.elPump.ok, hydS: S => S.power && S.hydS < 115, hydr1: S => S.power && S.hyd.a < 150, hydr2: S => S.power && S.hyd.b < 150,
    tEq: S => S.tm.bay.ok, pCab: S => S.power && !(S.sw.canopy === 'closed' && S.sw.canopyLock === 'locked'),
    cap: S => S.power && !gyros(S), anemo: S => S.power && S.sw.pitotHeat !== 'on', cAero: stopped,
    lacet: servoLost, tang: servoLost, roul: servoLost, emp: servoLost, dir: servoLost,
    hyper: S => S.gen && S.sw.hyperMode === 'off', modul: stopped, vanD: S => S.power && E(S).n2 < 30,
    /* the front panel */
    vCbt: S => S.power && S.cbt && (S.sw.flapLever === 'up' || Math.floor(S.t * 3) % 2 === 0),
    train: S => S.power && slowGear(S) && Math.floor(S.t * 3) % 2 === 0,
    dirig: S => S.power && S.sw.nwsSw === 'off', af: S => S.power && S.sw.airbrake !== 'in',
    lim: S => S.power && S.gear > 0 && S.air.ias > 240,
    apOff: S => S.gen && S.on.servo,
    slat: S => S.power && S.flaps > .05, flap: S => S.power && S.flaps > .05, hlMove: S => S.power && Math.abs(S.flaps - flapGoal(S)) > .01,
    frein: S => S.power && (S.sw.parkBrake === 'out' || S.sw.wheelBrakes === 'held'),
    gearL: S => S.power && S.gear === 1, gearN: S => S.power && S.gear === 1, gearR: S => S.power && S.gear === 1, gearMove: S => S.power && S.gear > 0 && S.gear < 1,
    inj: S => S.power && S.tm.inj.ok && !S.tm.fon.ok, fon: S => S.power && E(S).ab,
    cm: S => S.power && S.magic,
    /* the incidence tape: one lit block that climbs */
    i20: S => inBand(S, 19, 40), i18: S => inBand(S, 17, 19), i16: S => inBand(S, 15.5, 17), i14: S => inBand(S, 12.5, 15.5), i12: S => inBand(S, 11, 12.5), i10: S => inBand(S, 9.5, 11), i8: S => inBand(S, 7.5, 9.5), i6: S => inBand(S, 6, 7.5),
    /* the radar warning receiver and the radar */
    rwPulse: () => false, rwTws: () => false, rwCw: rwrTest, rwAv: rwrTest, rwD: rwrTest,
    oxyN: S => S.power && S.sw.oxyMode === 'n', oxyBlink: S => S.power && S.sw.oxyMode !== '100' && Math.floor(S.t / 2) % 2 === 0,
    rad60: scope, radHa: scope, radEmi: S => scope(S) && !emitting(S),
    /* the tank lights: they come on as each tank runs dry. No drop tanks are carried, so theirs are lit */
    tExt: S => S.power, t1: S => S.power && S.fuel < 3860, t2: S => S.power && S.fuel < 3275, t3: S => S.power && S.fuel < 2211, t4: S => S.power && S.fuel < 1121, t5: S => S.power && S.fuel < 20,
  },
  warn: ['alt1', 'alt2', 'sec', 'bp', 'huile', 'hydr1', 'hydr2', 'hydS', 'ep', 'pCab', 'cap', 'anemo', 'lacet', 'lim', 'train', 'tEq'],
  master: {
    on: ['batt', 'alt1', 'alt2', 'tr1', 'sec', 'bp', 'bpg', 'bpd', 'tr2', 'niv', 'huile', 'ep', 'hydS', 'hydr1', 'hydr2', 'tEq', 'pCab', 'cap', 'anemo', 'cAero', 'lacet', 'tang', 'roul', 'emp', 'dir', 'hyper', 'modul', 'vanD'],
    reset: 'panne',
  },
  state: () => ({ hydS: 0, cbt: true, hot: false, dip: 0, magic: false, bogey: null, shots: 0, chaff: 0, flare: 0, side: '', chute: false }),
  on: {
    throttle(sim, to) {
      const S = sim.S, x = E(S);
      if (to === 'cutoff') S.hot = false;
      if (to !== 'idle' || x.lit || !S.on.start) return;
      if (x.rpm < 290) { S.hot = true; sim.emit('Too early: fuel collects in the engine and it will light hot. Wait for 300 RPM next time.', 'warn'); }
      else if (x.rpm > 700) sim.emit('A little late: 300 to 600 RPM is the time for it.', 'warn');
    },
    startBtn(sim, to) {
      const S = sim.S;
      if (to !== 'in' || E(S).lit) return;
      if (S.sw.startCover !== 'open') sim.emit('The red cover is still over the button.', 'warn');
      else if (!S.tm.bp.ok) sim.emit('No fuel pressure at the starter: look at the starter pump.', 'warn');
    },
    combatFlapOff(sim, to) { if (to === 'in') sim.S.cbt = false; },
    chaffReset(sim, to) { if (to === 'in') sim.S.chaff = 30; },
    flareReset(sim, to) { if (to === 'in') sim.S.flare = 14; },
    extG(sim, to) { if (to === 'in') sim.S.side = 'g'; },
    extD(sim, to) { if (to === 'in') sim.S.side = 'd'; },
    /* the catch holds the gear lever, and so does the weight on the wheels */
    gearLever(sim, to) {
      const S = sim.S;
      if (S.sw.gearSafety === 'off' && (to === 'down' || airborne(S))) return;
      S.sw.gearLever = to === 'up' ? 'down' : 'up';
      sim.emit(S.sw.gearSafety === 'on' ? 'The gear lever is locked: its safety lever is on.' : 'The gear lever stays down while the wheels carry the jet.', 'warn');
    },
    chuteLever(sim, to) {
      const S = sim.S;
      if (to === 'release') { if (S.chute) sim.emit('The brake chute is gone.', 'good'); S.chute = false; return; }
      if (S.air.ias > 210) sim.emit('Too fast for the brake chute: 210 kt at most.', 'warn');
      else if (S.air.ias > 20) { S.chute = true; sim.emit('Brake chute out.', 'good'); }
    },
    magicSel(sim, to) {
      if (to !== 'in') return;
      sim.S.magic = true;
      if (!sim.S.bogey) sim.S.bogey = { rng: 3.2, lock: false };
    },
    magicDesel(sim, to) { if (to === 'down') { sim.S.magic = false; sim.S.side = ''; } },
    missileFire(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'on') sim.emit('Nothing leaves the rail: the armament master switch is not on.', 'warn');
      else if (S.sw.trigger !== 'unfolded') sim.emit('Nothing leaves the rail: the gun trigger is still folded.', 'warn');
      else if (!tone(S)) sim.emit('No tone, no shot.', 'warn');
      else {
        S.shots++;
        if (S.sw.dipper === 'on') S.dip = 3;
        sim.emit('Fox two.', 'good');
      }
    },
  },
  tick(sim, dt) {
    const S = sim.S, up = S.hyd.a > 140 || S.power && S.sw.elPump === 'on';
    S.hydS = Math.max(0, Math.min(210, S.hydS + (up ? 40 : -2) * dt));
    if (S.dip > 0) S.dip = Math.max(0, S.dip - dt);
    if (S.hot && E(S).n2 > 34) S.hot = false;
    if (S.power) S.chocks = false;                                   // the ground crew sees to it
    if (S.bogey && S.magic) { S.bogey.rng = Math.max(1.1, S.bogey.rng - dt * .06); S.bogey.lock = tone(S); }
  },
  radio: {
    load(sim) { sim.S.fuel = Math.max(sim.S.fuel, 4240); sim.emit('Fuel and weapons are loaded.', 'good'); },
  },
  ready(sim) {
    Object.assign(sim.S, { hydS: 210, cbt: false, chaff: 30, flare: 14, chocks: false });
    Object.assign(sim.S.on, { sec: true, servo: true, start: false });
  },
  running: {
    parkBrake: 'out', battSw: 'on', alt1: 'on', alt2: 'on', inverter: 'auto', hornSw: 'on', oxyMode: 'n', t4Reg: 'auto', abCock: 'open', sealLever: 'inflated', canopy: 'closed', canopyLock: 'locked',
    fuelCock: 'open', lpPumpL: 'on', lpPumpR: 'on', igniter: 'left', starterPump: 'on', startCover: 'closed', throttle: 'idle',
    vuhfMode: 'pal', vuhfPower: '5w', vuhfSil: 'on', vuhfSel: 'p', uhfMode: 'm', uhfPower: '5w', uhfSil: 'on',
    hydSel: 'sdes', flapLever: 'full', hyperMode: 'normal', stbyHorizSw: 'on', hdgSel: 'gm', secCompass: 'on', stbyHorizCage: 'uncaged', idnMode: 'te', elPump: 'on', pitotHeat: 'on', rwrSw: 'on',
    sightSw: 'on', radarMode: 'veille', dipper: 'on', airValve: 'on', cabinTemp: 'auto', equipTemp: 'auto', arthur: 'auto', stickUncouple: 'off', spad: 'on', sourisBtn: 'in', nwsSw: 'on', nwsHi: 'in',
    cmProgram: 'sgl', cmType: 'both', mainBaro: 'set', stbyBaro: 'set', iffMaster: 'sby', chuteLever: 'release', navLt: 'bright', formLt: 'blink', landingLt: 'roul', seatPin: 'removed',
    gearLever: 'down', gearSafety: 'on', airbrake: 'in', salvo: 'cpc', missilePrep: 'off', masterArm: 'off', trigger: 'folded',
  },
  flight: { parkBrake: 'in', gearSafety: 'off', gearLever: 'up', flapLever: 'up', nwsHi: 'out', landingLt: 'off', throttle: 'mil', radarMode: 'em', iffMaster: 'n' },
});
