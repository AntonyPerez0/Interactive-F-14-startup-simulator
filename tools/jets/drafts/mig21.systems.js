/* ============================================================
   MIG-21BIS · SYSTEMS
   What each switch does. The battery feeds a DC bus and two inverters make
   the AC the gyros want; an electric motor on the engine turns it, the stop
   lever and the throttle give it fuel, and the start runs by itself for about
   45 seconds. Brakes, the chute doors and the canopy seal live on a bottle of
   air that nothing in the jet refills. Figures are from Chuck's MiG-21bis
   guide, parts 4 to 10.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const E = S => S.eng.E, on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));
const pressed = f => (sim, to) => { if (to === 'in') f(sim, sim.S); };

/* ---------------- electrics ---------------- */
const dcGen = S => E(S).gen && on(S, 'dcGen');
const acGen = S => E(S).gen && on(S, 'acGen');
export const ac = S => acGen(S) || S.power && (on(S, 'inv1') || on(S, 'inv2'));
/* something on the main switch panel that has power and is switched on */
export const lit = (S, id) => S.power && on(S, id);
const load = S => ['gyro1', 'gyro2', 'conePwr', 'hydPump', 'trimPwr', 'arcPwr', 'radAlt', 'rsbnPwr', 'fdsPwr', 'apPwr', 'apPitch', 'irHeat', 'sightPwr', 'srzoPwr'].filter(id => on(S, id)).length + (S.sw.radarMode === 'off' ? 0 : 2);

/* ---------------- what the dials ask ---------------- */
/* the first compressor, needle 1: 35 % when the second is at 50, and level with it at full power */
export const n1 = S => E(S).n2 < 50 ? E(S).n2 * .7 : 35 + (E(S).n2 - 50) * 1.3;
export const height = S => Math.max(0, S.air.alt - S.air.ground) * .3048;
export const gyros = S => S.tm.gyro1.ok && S.tm.gyro2.ok && ac(S);
export const kpp = S => S.tm.gyro1.ok && ac(S) && S.sw.gyroSel === 'main';
export const npp = S => gyros(S) && on(S, 'fdsPwr') && S.fds;
/* out a little as soon as the wheels are up, further the faster it goes */
export const cone = S => lit(S, 'conePwr') && S.gear < .5 ? 12 + Math.max(0, S.air.mach - 1.2) * 100 : 0;
/* long arm to 450 km/h, short from 850 */
export const aru = S => S.air.ias * 1.852;
const legsDown = S => S.gear === 1, airborne = S => height(S) > 4;
const canopyShut = S => S.sw.canopy === 'closed' && S.sw.canopyLock === 'locked' && S.sw.canopySeal === 'sealed';

/* ---------------- radar, sight and missile ---------------- */
export const radar = S => S.power && ac(S) && S.sw.radarMode === 'on' && S.tm.radar.ok;
export const locked = S => S.lock && radar(S);
export const range = S => S.bogey ? S.bogey.rng : 0;
const armed = S => S.power && on(S, 'mslArm') && on(S, 'sightPwr') && S.sw.masterMode === 'air' && S.sw.mslType === 'ir' && /^ir/.test(S.sw.wpnSel) && on(S, 'pyl12');
/* the seeker of the R-60 finds a target by itself; the radar only shows the way */
export const seeker = S => armed(S) && on(S, 'irHeat') && !!S.bogey && S.bogey.rng <= 4 && !S.shots;

export const sys = makeSystems({
  power: S => on(S, 'battSw') || S.gpu || dcGen(S),
  fuel: 2850,                                            // litres, clean
  engines: [{
    key: 'E',
    crank: S => S.on.starter,
    fuel: S => S.sw.throttle !== 'stop' && (on(S, 'pumpDisp') || E(S).lit),
    spark: S => S.sw.startMode === 'normal',
    lever: S => ({ past: .01, taxi: .46, lnd: .77, mil: .923, afb: 1 })[S.sw.throttle] || 0,
    burner: S => S.sw.throttle === 'afb' && on(S, 'afbSw'),
    motor: 22, lightMin: 12, spool: 16, idle: 50, mil: 100, toIdle: 34, genAt: 46,
    egt: [610, 420, 740, 800], ff: [700, 4300, 13500], oil: 3,          // litres an hour, kg/cm2
  }],
  latch: {
    /* the starter motor: it lets go by itself when the engine idles */
    starter: {
      on: S => S.power && S.sw.startBtn === 'in' && on(S, 'apuSw') && S.sw.throttle !== 'stop' && E(S).n2 < 45,
      off: S => !S.power || !on(S, 'apuSw') || S.sw.throttle === 'stop' || E(S).n2 >= 49.5,
    },
  },
  timers: {
    radio: { need: 5, run: S => lit(S, 'radioPwr'), clear: S => !lit(S, 'radioPwr') },
    gyro1: { need: 30, run: S => ac(S) && on(S, 'gyro1'), clear: S => !on(S, 'gyro1') },
    gyro2: { need: 30, run: S => ac(S) && on(S, 'gyro2'), clear: S => !on(S, 'gyro2') },
    /* three to five minutes at STANDBY; it stays warm for a moment when it is switched off */
    radar: { need: 180, run: S => ac(S) && S.sw.radarMode !== 'off', clear: S => S.radarCold > 45 },
  },
  hyd: { main: ['E', 210], booster: ['E', 200] },        // kg/cm2
  gear: S => S.legs === 1, gearTime: 6,
  /* the flaps need hydraulic pressure: without it they stay where they are */
  flaps: S => S.hyd.main > 60 ? S.flapSet / 45 : S.flaps,
  lamps: {
    engStart: S => S.power && (S.on.starter || S.smoke > 0),
    dispEmpty: S => S.power && (!on(S, 'pumpDisp') || S.fuel < 80),
    afb: S => S.power && E(S).ab,
    secondAfb: S => S.power && E(S).ab && on(S, 'secondAfb'),
    dcGen: S => S.power && !dcGen(S),
    acGen: S => S.power && !acGen(S),
    fire: S => false,
    nozzle: S => S.power && E(S).lit && (E(S).ab || E(S).n2 < 62),
    booster: S => S.power && Math.max(S.hyd.booster, S.aux) < 160,
    hydraulic: S => S.power && S.hyd.main < 165,
    oil: S => S.power && E(S).oil < 1,
    sorc: S => S.power && (!canopyShut(S) || S.hyd.main < 165 || S.fuel < 450),
    podsEmpty: S => S.power && S.fuel < 2851,            // there is no belly tank on this jet
    group1: S => S.power && S.fuel < 1500,
    fuel450: S => S.power && S.fuel < 450,
    group3: S => S.power && S.fuel < 2000,
    marker: S => S.power && !!S.marker,
    coneOut: S => cone(S) > 5,
    stabOn: S => S.power && S.air.ias * 1.852 <= 450,
    trim: S => lit(S, 'trimPwr') && S.sw.elevTrim === 'neutral',
    cage: S => S.power && (on(S, 'gyro1') || on(S, 'gyro2')) && !gyros(S),
    danger: S => S.power && ac(S) && on(S, 'radAlt') && S.sw.lowAlt !== 'off' && height(S) < +S.sw.lowAlt.slice(1) && airborne(S),
    legL: S => S.power && legsDown(S), legN: S => S.power && legsDown(S), legR: S => S.power && legsDown(S),
    upL: S => S.power && S.gear === 0, upN: S => S.power && S.gear === 0, upR: S => S.power && S.gear === 0,
    gearWarn: S => S.power && S.gear < 1 && S.flaps > .05,
    flapsOut: S => S.power && S.flaps > .05,
    airbrake: S => S.power && S.sw.airbrake === 'out',
    stab: S => S.power && S.sw.sauStab === 'on',
    gunReady: S => lit(S, 'gunPwr') && S.gun,
    lock: locked,
    lnch: seeker, r60: seeker,
    breakOff: S => lit(S, 'sightPwr') && locked(S) && range(S) < 1.4,
    atcResp: S => lit(S, 'atcPwr') && ac(S),
    srzo: S => lit(S, 'srzoPwr'),
    radarErr: S => S.power && S.sw.radarMode === 'on' && !S.tm.radar.ok,
    radarLow: S => S.power && S.sw.radarMode !== 'off' && S.sw.radarLow !== 'off',
    radarBeam: S => radar(S) && on(S, 'radarBeam'),
    /* a pylon that has power and something on it: two R-60 on each inner one here, tanks are not fitted */
    pyl1: S => lit(S, 'pyl12') && S.shots < 1, pyl2: S => lit(S, 'pyl12'), pyl3: S => lit(S, 'pyl34'), pyl4: S => lit(S, 'pyl34'),
    rwrFL: S => false, rwrRL: S => false, rwrRR: S => false,
    rwrFR: S => lit(S, 'rwrPwr') && !!S.bogey && !S.shots && Math.floor(S.t * 2) % 2 === 0,
  },
  warn: ['engStart', 'dcGen', 'acGen', 'booster', 'hydraulic', 'oil', 'sorc', 'nozzle', 'afb', 'gearWarn', 'dispEmpty'],
  state: () => ({
    volts: 0, charge: 9, gpu: false, air13: 13, aux: 0, brake: 0,
    legs: 1, flapSet: 0, fds: false, thr: 'stop', chute: 'in', marker: false, gun: false,
    bogey: null, lock: false, iff: '', shots: 0, smoke: 0, radarCold: 99,
  }),
  on: {
    /* the stop lever keeps the throttle from going to STOP, or from leaving it */
    throttle(sim, to) {
      const S = sim.S, over = (S.thr === 'stop') !== (to === 'stop');
      if (over && S.sw.throttleLock === 'locked') {
        sim.set('throttle', S.thr);
        sim.emit('The stop lever behind the throttle holds it. Unlock that first.', 'warn');
      } else S.thr = to;
    },
    startBtn: pressed((sim, S) => {
      const no = !S.power ? 'There is no power: battery first.' : S.sw.apuSw !== 'on' ? 'The starter is dead: ENG APU is off.' : S.sw.throttle === 'stop' ? 'The throttle is still at STOP.' : '';
      if (no) sim.emit(no, 'warn');
    }),
    gearLever(sim, to) {
      if (to !== 'up') return;
      const S = sim.S;
      if (S.sw.gearLock === 'locked') { sim.set('gearLever', 'neutral'); sim.emit('The lock bar is down over the gear lever.', 'warn'); }
      else if (!airborne(S)) sim.emit('Still on the wheels: the legs stay out.', 'warn');
    },
    flapUp: pressed((sim, S) => { S.flapSet = 0; }),
    flapTo: pressed((sim, S) => { S.flapSet = 25; }),
    flapLand: pressed((sim, S) => { S.flapSet = 45; }),
    fdsBtn: pressed((sim, S) => {
      if (gyros(S) && on(S, 'fdsPwr')) S.fds = true;
      else sim.emit('The course card does not move: the gyros are not up yet, or FDS is off.', 'warn');
    }),
    apPwr(sim, to) { if (to === 'on' && !gyros(sim.S)) sim.emit('Too early: the autopilot leans on gyros that are still swinging.', 'warn'); },
    apOff: pressed(sim => sim.set('sauStab', 'off')),
    ptt: pressed((sim, S) => {
      if (!lit(S, 'radioPwr') || !S.tm.radio.ok) sim.emit('Nothing in the headset yet.', 'warn');
      else if (S.sw.radioCh !== 'c16') sim.emit('Nobody answers on this channel.', 'warn');
      else sim.emit(E(S).lit ? 'Tower: cleared to taxi.' : 'Tower: cleared to start.', 'good');
    }),
    reload1: pressed((sim, S) => { if (lit(S, 'gunPwr')) S.gun = true; }),
    chuteOut: pressed((sim, S) => {
      if (airborne(S) || S.air.ias * 1.852 > 330) sim.emit('Too early: above 320 km/h the cable of the chute snaps.', 'warn');
      else if (S.chute === 'in') { S.chute = 'out'; sim.emit('The chute is out.', 'good'); }
    }),
    chuteDrop: pressed((sim, S) => {
      if (S.sw.chuteCover !== 'open') sim.emit('The cover is shut over the button.', 'warn');
      else { S.chute = 'gone'; sim.emit('The chute has gone.', 'good'); }
    }),
    radarMode(sim, to) { const S = sim.S; if (to === 'on' && airborne(S) && !S.bogey) S.bogey = { rng: 24, lock: false }; },
    radIff: pressed((sim, S) => { if (S.bogey && lit(S, 'srzoPwr')) S.iff = 'one'; }),
    radLock: pressed((sim, S) => {
      if (!radar(S) || !S.bogey) sim.emit('The radar has nothing to lock.', 'warn');
      else if (S.sw.twistGrip !== 'onTarget') sim.emit('The cue is not over the contact: use the twist grip.', 'warn');
      else S.lock = true;
    }),
    radReset: pressed((sim, S) => { S.lock = false; }),
    wpnRel: pressed((sim, S) => {
      if (S.sw.wpnSafety !== 'open') sim.emit('The red cover is over the button.', 'warn');
      else if (!armed(S)) sim.emit('Nothing leaves the rail: a weapon switch is not where it should be.', 'warn');
      else if (!S.shots && !seeker(S)) sim.emit('No growl, no launch light: the missile does not see him.', 'warn');
      else if (!S.shots) { S.shots = 1; S.smoke = 5; sim.emit('Missile away.', 'good'); }
    }),
  },
  tick(sim, dt, real) {
    const S = sim.S, L = S.sw;
    /* 28.5 V with a generator, and a battery that sags under the starter */
    const v = !S.power ? 0 : dcGen(S) ? 28.5 : S.gpu ? 28 : 25.6 - load(S) * .12 - (S.on.starter ? 3.5 + load(S) * .4 : 0);
    S.volts = toward(S.volts, v, 40 * dt);
    if (S.power && !dcGen(S) && !S.gpu) S.charge = Math.max(3, S.charge - dt * (S.on.starter ? .02 : .002));
    else if (dcGen(S)) S.charge = Math.min(10, S.charge + dt * .01);
    /* the electric pump holds the booster system up by itself */
    S.aux = toward(S.aux, lit(S, 'hydPump') ? 185 : 0, 60 * dt);
    /* Main air. The lever left at UP keeps the wheel brakes on. */
    const held = L.wheelBrake === 'held';
    S.air13 = Math.max(1, S.air13 - dt * ((L.gearLever === 'up' && on(S, 'gearBrake') ? .05 : 0) + (held ? .008 : 0)));
    S.brake = toward(S.brake, held || L.gearLever === 'up' && on(S, 'gearBrake') ? 10 : 0, 12 * dt);
    /* the lever moves the legs; in the middle they stay where they are */
    if (L.gearLever === 'down') S.legs = 1;
    else if (L.gearLever === 'up' && airborne(S)) S.legs = 0;
    S.radarCold = L.radarMode === 'off' ? S.radarCold + dt : 0;
    if (S.smoke > 0) S.smoke = Math.max(0, S.smoke - dt);
    /* the outer beacon, 4 km out at 300 m, and the inner one at 80 */
    const h = height(S), down = S.legs === 1 && S.air.vs < -300;
    S.marker = down && (h < 330 && h > 285 || h < 95 && h > 65);
    if (S.bogey) S.bogey.rng = S.shots ? S.bogey.rng : Math.max(1.8, S.bogey.rng - dt * (S.lock ? .42 : .03));
    if (S.bogey) S.bogey.lock = S.lock;
    void real;
  },
  radio: {
    gpuOn(sim) { sim.S.gpu = true; sim.emit('Ground power is on the jet.', 'good'); },
    gpuOff(sim) { sim.S.gpu = false; sim.emit('Ground power is off the jet.', 'good'); },
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Chocks are clear.', 'good'); },
  },
  ready(sim, kind) {
    const S = sim.S, L = S.sw, fly = kind === 'flight';
    /* taxiing in with the landing light still on, the flaps are still down as well */
    Object.assign(S, { thr: L.throttle, legs: fly ? 0 : 1, gear: fly ? 0 : 1, fds: true, volts: 28.5, aux: 185, radarCold: L.radarMode === 'off' ? 99 : 0,
      flapSet: !fly && L.lightSw === 'landing' ? 45 : 0, chute: 'in', fuel: fly ? 1900 : 2850, charge: 10 });
    S.flaps = S.flapSet / 45;
  },
  running: {
    inv1: 'on', inv2: 'on', battHeat: 'on', battSw: 'on', dcGen: 'on', acGen: 'on', pump1: 'on', pump3: 'on', pumpDisp: 'on',
    radioPwr: 'on', radioVol: 'mid', radioCh: 'c16', fireExt: 'on', apuSw: 'on', throttleLock: 'unlocked', throttle: 'past',
    gyro1: 'on', gyro2: 'on', conePwr: 'on', hydPump: 'on', trimPwr: 'on', arcPwr: 'on', radAlt: 'on', rsbnPwr: 'on', gyroSel: 'main', fdsPwr: 'on', apPwr: 'on', apPitch: 'on',
    irHeat: 'on', pyl12: 'on', pyl34: 'on', fltRec: 'on', gunPwr: 'on', sightPwr: 'on', camPwr: 'on', srzoPwr: 'on', atcPwr: 'on', typ81: 'on', rwrPwr: 'on', radarMode: 'stby',
    pipper: 'on', pipperBrt: 'mid', netSw: 'on', netBrt: 'mid', canopy: 'closed', canopyLock: 'locked', canopySeal: 'sealed', gearLock: 'unlocked', gearLever: 'neutral', pitotSel: 'main', pitotHeat: 'on', pitotHeatE: 'on',
  },
  flight: { throttle: 'mil', navLights: 'bright', noseBrake: 'off' },
});
