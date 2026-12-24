/* ============================================================
   F-4E PHANTOM II · SYSTEMS
   What each switch does. There is no battery switch and no starter
   unit on board: a cart gives electricity, a hose gives air, and each
   J79 is lit by hand with a button that only sparks while it is held.
   Figures are from Chuck's F-4E guide, parts 3, 4 to 8 and 11, and so is
   which light is on when: its pictures show the panel at every step.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';

const other = k => k === 'L' ? 'R' : 'L';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const airOn = (S, k) => S.flow && S.hose === k;                             // the hose is on that starter, and blowing
const cart = S => S.ext && (S.sw.genL === 'external' || S.sw.genR === 'external');
const onWheels = S => S.air.ias < 60 && S.air.alt <= S.air.ground + 5;

/* ---------------- what has power ---------------- */
export const cni = S => S.gen;                                              // navigation and IFF do not run off the cart
export const lampTest = S => S.power && S.sw.warnTest === 'test';           // the pilot's lamps
export const wLampTest = S => S.rear && S.sw.wWarnTest === 'test';          // and the ones in the back
export const radarOn = S => S.gen && ['stby', 'opr', 'emer'].includes(S.sw.wRdrPwr);

/* ---------------- what the dials read ---------------- */
export const egt = (S, k) => S.power ? S.eng[k].egt : 0;                    // °C
export const flow = (S, k) => S.power ? Math.min(S.eng[k].ff, 11000) : 0;   // lb/h; what goes to the burner is not counted
/* % open. Shut without power, wide open at idle and with the engine still, a quarter at 85 %. */
export const nozzle = (S, k) => { const e = S.eng[k]; return !S.power ? 0 : !e.lit ? 100 : e.ab ? 80 : clamp(100 - (e.n2 - 68) * 4.7, 15, 100); };
export const oil = (S, k) => S.power ? S.eng[k].oil : 0;                    // psi
export const boost = (S, k) => S.power && S.sw['master' + k] === 'on' && S.sw['boost' + k] === 'norm' ? 30 : 0;     // psi
export const psi = (S, v) => S.power ? v : 0;                               // S.hyd.pc1, S.hyd.pc2, S.util, S.pneu
/* Angle of attack in units. On the ground with power the vane hangs at about ten, as in the guide's pictures. */
export const aoa = S => !S.power ? 0 : S.air.ias < 40 ? 10 : S.air.aoa;
export const radAlt = S => Math.min(5000, Math.max(0, S.air.alt - S.air.ground));
export const radAltOn = S => S.power && S.sw.radAlt === 'on';
/* the cabin is at outside height to 8000 ft and stays there to 23,000 */
export const cabinAlt = S => Math.min(S.air.alt, 8000) + Math.max(0, S.air.alt - 23000) * .45;
export const gndSpeed = S => S.rear && S.sw.navComp !== 'off' && S.sw.insPwr === 'nav' ? S.air.tas : 0;
/* the attitude ball: its own gyro at STBY, the INS at PRIM. False: its OFF flag shows */
export const adiOn = S => S.power && (S.sw.refSys === 'stby' || S.sw.insPwr === 'nav');
export const wAdiOn = S => S.rear;
export const saiOn = S => S.power && S.sw.saiCage === 'uncaged';
/* the three little windows for the wheels, and the ones for slats and flaps. '///' is the striped one: moving, or no power */
export const wheel = S => !S.power ? '///' : S.gear === 1 ? 'DOWN' : S.gear === 0 ? 'UP' : '///';
export const slatsWord = S => !S.power ? '///' : S.slats > .95 ? 'OUT' : S.slats < .05 ? 'IN' : '///';
export const flapsWord = S => !S.power ? '///' : S.flaps > .95 ? 'DN' : S.flaps < .05 ? 'UP' : '///';
/* the light on the HSI that says where its needle comes from */
export const hsiMode = S => !cni(S) ? '' : S.sw.navMode === 'navcomp' ? 'NAV' : S.sw.navMode === 'hdg' ? 'MAN' : S.sw.navMode === 'tac' ? 'TAC' : 'ILS';
/* the radar's monitor meter, with METER at VOLT: the 250 volts are there after half a minute */
export const monitor = S => !radarOn(S) ? 0 : S.sw.wMeter === 'volts' ? 250 * Math.min(1, S.tm.radar.t / 30) : S.tm.radar.ok ? 120 : 0;
/* the counters of the navigation computer: where the jet is parked, once it has been dialled in */
export const PLACE = { lat: 'NORTH 41 36', lon: '041 35 EAST', magVar: 'EAST 6.0' };
export const navWindow = (S, k) => S.sw[{ lat: 'ownLat', lon: 'ownLon', magVar: 'magVar' }[k]] === 'set' ? PLACE[k] : { lat: 'NORTH 00 00', lon: '000 00 EAST', magVar: 'EAST 0.0' }[k];

/* ---------------- the inertial navigator ---------------- */
const aligned = S => S.rear && S.sw.insPwr === 'align' && S.tm.align.ok;
export const alignLight = S => aligned(S) && !(S.tm.gyro.ok && Math.floor(S.t * 3) % 2);        // steady, then flashing
export const heatLight = S => S.rear && S.sw.insPwr !== 'off' && !S.tm.heat.ok;

/* ---------------- the Sparrows ---------------- */
const tuned = S => S.power && S.tm.tune.ok && S.sw.rdrMsl !== 'off';
/* a RDR light for each: 4 and 3 on the left, 6 and 7 on the right. They leave left forward first, then right forward */
export const sparrow = (S, n) => tuned(S) && S.shots < ({ 4: 1, 6: 2 })[n] || tuned(S) && (n === 3 || n === 7);
const MAX = 12;                                                             // miles at which the missile gets there, in the trainer's kind of shot
/* where the aim dot is, in circles off the middle: 1 is on the rim */
export const aimDot = S => ({ x: clamp((S.bogey ? S.bogey.brg - S.air.hdg : 0) / 6, -2.4, 2.4), y: clamp(-S.air.vs / 6000 + .12, -1, 1) });
export const inRange = S => !!S.bogey && S.power && S.bogey.lock && S.bogey.rng <= MAX && S.sw.pinky === 'radar' && S.sw.masterArm === 'arm';
export const canShoot = S => inRange(S) && S.tm.gate.ok && tuned(S) && S.sw.rdrMsl === 'cwon' && Math.hypot(aimDot(S).x, aimDot(S).y) < 1;

/* ---------------- what is on the radar scopes ----------------
   One radar, two scopes: `seat` is 'front' or 'rear'. Nothing at all is { on: 0 }. */
export function radarPicture(S, seat) {
  const mine = seat === 'rear' ? S.sw.wDscg === 'rdr' : S.sw.dscgMode === 'radar' && S.sw.wDscg !== 'off';
  if (!mine || !radarOn(S) || S.tm.radar.t < 30) return { on: 0 };
  const b = S.bogey, range = +S.sw.wRange, up = S.tm.radar.ok && S.sw.wRdrPwr !== 'stby', seen = up && b && contact(S) && b.rng <= range;
  const az = b ? clamp((b.brg - S.air.hdg) / (S.sw.wDisplay === 'bnar' || S.sw.wDisplay === 'ppinar' ? 25 : 60), -1, 1) : 0;
  const d = { on: 1, range, bank: Math.round(S.air.bank), pitch: Math.round(S.air.pitch), elev: S.sw.wElev === 'up' ? 5 : 0, shape: S.sw.wDisplay.slice(0, 3) === 'ppi' ? 'ppi' : 'b',
    mode: !up ? 'standby' : b && b.lock ? 'lock' : 'search', noise: up ? { low: 0, mid: 1, high: 2 }[S.sw.wGain] : 0 };
  if (!up) return d;
  if (d.mode === 'search') Object.assign(d, { sweep: Math.floor(S.t * 8) % 40, rng: seen ? r1(b.rng) : 0, az: r2(az), cur: S.sw.wSlew === 'target' && seen ? [r2(az), r1(b.rng)] : [.12, r1(range * .5)] });
  else {
    const a = aimDot(S), msl = S.sw.pinky === 'radar' && tuned(S);
    Object.assign(d, { rng: r1(b.rng), az: r2(az), dot: [r2(a.x), r2(a.y)], circle: r2(clamp(1.45 - b.rng / 22, .3, 1)), number: aspect(S), marks: msl ? [MAX, S.shots ? r1(Math.min(b.rng, S.tm.hit.t / S.tm.hit.need * b.rng)) : 6] : null });
  }
  return d;
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 50) / 50;
/* what the ASPECT knob puts on the scope: closure in knots, his height, his heading */
const aspect = S => ({ wide: '0610', aft: '0610', nose: '0240', fwd: '0R15', tail: '0275' })[S.sw.wAspect];
/* he is a little above: the antenna has to be pointed at him, which JESTER does by himself */
const contact = S => S.sw.wElev === 'up' && S.sw.wRdrMode !== 'tv' && S.sw.wGain !== 'low';

/* ---------------- what is on the radar warning scope ---------------- the same in both seats
   `is`: 'fighter' or 'search'; `brg` round from the nose; `out` 0 middle, 1 rim. */
export function rwrPicture(S) {
  if (!S.power || S.sw.rwrPwr !== 'on') return { on: 0 };
  if (!S.tm.rwr.ok) return { on: 1, test: 1, blink: Math.floor(S.t * 5) % 2 };
  const list = [];
  if (S.bogey) list.push({ is: 'fighter', brg: Math.round(S.bogey.brg - S.air.hdg), out: r1(clamp(S.bogey.rng / 32, .35, .8)) });
  if (S.sw.rwrSearch === 'on') list.push({ is: 'search', brg: Math.round(((215 - S.air.hdg) % 360 + 360) % 360), out: .7 });
  return { on: 1, test: 0, search: S.sw.rwrSearch === 'on' ? 1 : 0, list };
}

const engine = k => ({
  key: k,
  crank: S => airOn(S, k),
  fuel: S => S.sw['throttle' + k] !== 'off' && S.sw['master' + k] === 'on' && S.sw['boost' + k] === 'norm',
  /* the plugs spark only while the button is held; one that has run lights again by itself */
  spark: S => S.power && S.sw['ign' + k] === 'in' || S.ran[k],
  lever: S => ({ half: .5, mil: .75, ab: 1 })[S.sw['throttle' + k]] || 0,
  burner: S => S.sw['throttle' + k] === 'ab',
  motor: 25, lightMin: 10, spool: 22, idle: 65, mil: 105, toIdle: 34, genAt: 55,
  egt: [560, 320, 640, 640], ff: [1000, 10500, 32000], oil: 30,
});

const lit = (f, test = lampTest) => S => test(S) || S.power && !!f(S);
const back = f => S => wLampTest(S) || S.rear && !!f(S);

export const sys = makeSystems({
  power: S => cart(S) || S.gen,
  fuel: 12000,
  air: { units: true },
  engines: [engine('L'), engine('R')],
  genOn: (S, k) => S.sw['gen' + k] === 'on',
  timers: {
    lamps: { need: .6, run: lampTest, clear: S => !lampTest(S) },
    wLamps: { need: .6, run: wLampTest, clear: S => !wLampTest(S) },
    /* the heaters: about six minutes, and warm for the rest of the day after that */
    heat: { need: 350, run: S => S.rear && S.sw.insPwr !== 'off', clear: S => S.sw.insPwr === 'off' && !S.tm.heat.ok },
    /* the steady light: 75 seconds when it was warm, 2 minutes 15 when it was not (BATH), or with the stored heading */
    align: { need: S => S.bath || S.sw.insMode === 'hdgmem' ? 135 : 75, run: S => S.rear && S.sw.insPwr === 'align' && !S.nogo, clear: S => S.sw.insPwr === 'off' || S.nogo },
    /* and the flashing one */
    gyro: { need: S => S.sw.insMode === 'hdgmem' ? 1 : 300, run: S => aligned(S) && (S.tm.heat.ok || S.sw.insMode === 'hdgmem'), clear: S => !S.tm.align.ok },
    rwr: { need: 9, run: S => S.power && S.sw.rwrPwr === 'on', clear: S => S.sw.rwrPwr === 'off' || !S.power },
    radar: { need: 180, run: radarOn, clear: S => !radarOn(S) && !S.tm.radar.ok },          // and warm for the day, too
    tune: { need: 60, run: S => S.power && S.sw.rdrMsl === 'cwon', clear: S => S.sw.rdrMsl === 'off' && !S.tm.tune.ok },        // the F model: four minutes for the E
    gate: { need: 2, run: S => !!S.bogey && S.bogey.lock, clear: S => !S.bogey || !S.bogey.lock },
    hit: { need: 16, run: S => S.shots > 0, clear: S => !S.shots },
  },
  align: 'align',
  hyd: { pc1: ['L', 3000], pc2: ['R', 3000] },
  springs: {
    warnTest: { to: 'off', after: 4, when: S => S.sw.warnTest === 'test' },
    wWarnTest: { to: 'norm', after: 4 },
    compass: { to: 'slaved', after: 1.6, when: S => S.sw.compass === 'sync' },
    cadc: { to: 'norm', after: 1.6, when: S => S.sw.cadc === 'reset' },
    altMode: { to: 'norm', after: 2, when: S => S.sw.altMode === 'reset' },
    wAltMode: { to: 'norm', after: 2, when: S => S.sw.wAltMode === 'reset' },
    speedBrake: { to: 'stop', after: 1.5, when: S => S.sw.speedBrake === 'out' },
    pitchTrim: { to: 'centre', after: 2.4 },
  },
  /* on its wheels the lever does not fold the legs */
  gear: S => S.sw.gear === 'down' || onWheels(S),
  gearTime: 6,
  /* the air blows them back up above about 230 knots */
  flaps: S => S.power && S.util > 800 && S.sw.flapLever === 'outdown' && S.air.ias < 230 ? 1 : 0,
  lamps: {
    /* the box above the warning lights */
    lhGen: lit(S => !S.eng.L.gen),
    rhGen: lit(S => !S.eng.R.gen),
    busTie: lit(S => S.eng.L.gen && S.eng.R.gen && !S.tied),
    /* the warning lights, as they stand in the panel */
    canopyUnl: lit(S => S.sw.canopy !== 'closed'),
    hookDown: lit(S => S.sw.hook === 'down'),
    altEnc: lampTest, dcBus: lampTest, apTrim: lampTest, apDis: lampTest, extL: lampTest, extC: lampTest, extR: lampTest, filters: lampTest, coolOff: lampTest, fireSys: lampTest,
    wshldHot: lampTest, ductHot: lampTest, turbOver: lampTest, tank7: lampTest, oxyLow: lampTest, fireL: lampTest, fireR: lampTest,
    iffLt: lit(S => S.sw.iffCode === 'zero'),
    fuelLow: lit(S => S.fuel < 1650),
    antiIceL: lit(S => S.sw.antiIce === 'deice'),
    antiIceR: lit(S => S.sw.antiIce === 'deice'),
    staticCorr: lit(S => !S.spc || S.sw.cadc === 'corroff'),
    auxL: lit(S => S.util < 1000),                                          // utility pressure holds these doors
    auxR: lit(S => S.util < 1000),
    spdBrk: lit(S => S.sb > .02),
    checkHyd: lit(S => Math.min(S.hyd.pc1, S.hyd.pc2, S.util) < 1500),
    slatsIn: lit(S => S.sw.slatsOvr === 'in'),
    pitchAug: lit(S => S.sw.saPitch === 'off'),
    insOut: lit(S => S.nogo),
    /* elsewhere in the front */
    skidInop: lit(S => S.sw.antiSkid === 'off' || S.sw.ariCb === 'pulled'),
    gearWarn: lit(S => S.gear !== 1 && S.gear !== 0),
    wheels: lit(S => S.gear < 1 && S.air.ias < 230),
    selRadar: lit(S => S.sw.pinky === 'radar'),
    selHeat: lit(S => S.sw.pinky === 'heat'),
    selGun: lit(S => S.sw.pinky === 'gun'),
    armLt: lit(S => S.sw.masterArm === 'arm'),
    rdr3: lit(S => sparrow(S, 3)), rdr4: lit(S => sparrow(S, 4)), rdr6: lit(S => sparrow(S, 6)), rdr7: lit(S => sparrow(S, 7)),
    heat1: lit(S => S.gear < 1),                                            // the Sidewinder whose turn it is, from gear up on
    clTk: lampTest,                                                         // no tank on the centreline
    inRange: lit(inRange), shoot: lit(canShoot),
    lowAlt: lit(S => radAltOn(S) && radAlt(S) < 100),
    commCmd: lit(S => S.cmd === 'front'),
    aleOn: lit(S => S.gen && S.sw.wChaff !== 'off'),
    flaresLt: lit(S => S.sw.flareSel === 'flares'),
    stepsUp: S => !S.ladder,                                                // a pin that stands out, no lamp
    /* the back seat */
    wCanopy: back(S => S.sw.canopy !== 'closed'),
    wInsOut: back(S => S.nogo),
    wCool: wLampTest,
    heatLt: back(heatLight),
    alignLt: back(alignLight),
    skinTrk: back(S => S.bogey && S.bogey.lock && radarOn(S)),
    chaffLt: back(S => S.sw.wChaff !== 'off'),
    flareLt: back(S => S.sw.wFlare !== 'off'),
    podOn: back(S => S.sw.tgpPwr === 'on'),
    podStow: back(S => S.sw.tgpPwr === 'on' && S.sw.tgpStow === 'on'),
    kyPlain: back(S => S.sw.kyPwr !== 'off' && S.sw.kyMode === 'plain'),    // these two are in both cockpits
    kyCipher: back(S => S.sw.kyPwr !== 'off' && S.sw.kyMode === 'cipher'),
  },
  warn: ['lhGen', 'rhGen', 'busTie', 'canopyUnl', 'hookDown', 'staticCorr', 'auxL', 'auxR', 'checkHyd', 'pitchAug', 'spdBrk', 'fuelLow', 'insOut', 'skidInop'],
  master: { on: ['lhGen', 'rhGen', 'busTie', 'canopyUnl', 'hookDown', 'staticCorr', 'auxL', 'auxR', 'checkHyd', 'pitchAug', 'spdBrk', 'fuelLow', 'antiIceL', 'antiIceR', 'slatsIn', 'insOut', 'iffLt'], reset: 'mcReset' },

  state: () => ({
    ext: false, hose: null, flow: false, ladder: true,                      // what the crew chief has done
    ran: { L: false, R: false }, cycled: false, tied: false, rear: false, blink: 0,
    util: 0, pneu: 2300, sb: 0, slats: 0, trim: 0, chute: false, spc: false, stbyAlt: true, wStbyAlt: true,
    bath: false, nogo: false, cmd: 'front', jester: '', auto: '',
    bogey: null, shots: 0,
  }),

  on: {
    genL: (sim, to) => generator(sim, 'L', to),
    genR: (sim, to) => generator(sim, 'R', to),
    /* straight to ALIGN with the heaters still working is the quick BATH alignment */
    insPwr(sim, to) { if (to === 'off') sim.S.nogo = false; if (to === 'align' && !sim.S.tm.align.t) sim.S.bath = !sim.S.tm.heat.ok; },
    /* closed, the guard holds the switch under it at GYRO COMP */
    insGuard(sim, to) { if (to === 'down') sim.set('insMode', 'gyro'); },
    insMode(sim, to) { if (to === 'hdgmem' && sim.S.sw.insGuard === 'down') sim.set('insMode', 'gyro'); },
    cadc(sim, to) { if (to === 'reset' && sim.S.power) sim.S.spc = true; },
    altMode(sim, to) { if (to === 'reset' && sim.S.power) sim.S.stbyAlt = false; if (to === 'stby') sim.S.stbyAlt = true; },
    wAltMode(sim, to) { if (to === 'reset' && sim.S.rear) sim.S.wStbyAlt = false; if (to === 'stby') sim.S.wStbyAlt = true; },
    commCmd(sim, to) { if (to === 'in') sim.S.cmd = 'front'; },
    rwrPwr(sim, to) { if (to === 'off') sim.set('rwrSearch', 'off'); },     // SEARCH is off after every power-up
    dragChute(sim, to) {
      const S = sim.S;
      if (to === 'up' && S.air.ias > 200) sim.emit('Too fast for the drag chute: 200 kt at most.', 'warn');
      if (to === 'down' && S.chute) sim.emit('The drag chute has gone.', 'good');
      S.chute = to === 'up';
    },
    wTrig(sim, to) {
      const S = sim.S, b = S.bogey;
      if (to !== 'in' || b && b.lock) return;
      if (S.sw.wRdrPwr !== 'opr' || !S.tm.radar.ok) return sim.emit('The radar is not at work: POWER to OPR, once it is warm.', 'warn');
      if (+S.sw.wRange > 50) return sim.emit('No automatic lock beyond the 50 mile setting.', 'warn');
      if (!b || !contact(S) || S.sw.wSlew !== 'target' || b.rng > +S.sw.wRange) return sim.emit('Nothing there to lock: put the cursor on the return first.', 'warn');
      b.lock = true; sim.emit('Locked.', 'good');
    },
    trigger(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'arm') return sim.emit('Nothing leaves the jet: MASTER ARM is at SAFE.', 'warn');
      if (S.sw.pinky !== 'radar') return sim.emit('The pinky switch is not at RADAR.', 'warn');
      if (!tuned(S) || S.sw.rdrMsl !== 'cwon') return sim.emit('The Sparrows are not tuned: RDR MSL to CW ON, and wait for the RDR lights.', 'warn');
      if (!S.bogey || !S.bogey.lock) return sim.emit('No radar lock, so nothing for a Sparrow to follow.', 'warn');
      if (S.sw.intlk === 'in' && !canShoot(S)) return sim.emit('The interlocks hold it back: wait for SHOOT.', 'warn');
      if (S.shots < 2) { S.shots++; sim.emit('Fox one.', 'good'); }
    },
  },

  tick(sim, dt) {
    const S = sim.S;
    for (const k of ['L', 'R']) if (S.eng[k].lit) S.ran[k] = true;
    /* the two sides join up only after one generator has been taken off and put back */
    S.tied = S.eng.L.gen && S.eng.R.gen && S.cycled;
    S.rear = S.gen || S.power && S.sw.instGnd === 'test';
    if (S.blink > 0) S.blink -= dt;
    if (S.sw.insPwr === 'align' && !S.tm.gyro.ok && (!S.rear || S.blink > 0)) S.nogo = true;
    /* the left engine's utility pump gives a little more than the right one's */
    const pump = Math.max(3000 * clamp(S.eng.L.n2 / 45, 0, 1), 2775 * clamp(S.eng.R.n2 / 45, 0, 1));
    S.util = toward(S.util, pump, 1400 * dt);
    S.pneu = toward(S.pneu, S.util > 1500 ? 3000 : S.pneu, 25 * dt);        // a compressor on the utility system fills the bottles
    const out = S.util < 800 ? S.sb : S.sw.speedBrake === 'out' ? 1 : S.sw.speedBrake === 'in' ? 0 : S.sb;
    S.sb = toward(S.sb, out, dt / 2.5);
    const slat = S.sw.slatsOvr === 'in' || S.util < 800 ? 0 : S.sw.flapLever !== 'norm' || S.air.aoa > 11 && S.air.ias > 60 ? 1 : 0;
    S.slats = toward(S.slats, slat, dt / 3);
    if (S.power && S.sw.pitchTrim !== 'centre') S.trim = clamp(S.trim + (S.sw.pitchTrim === 'nosedown' ? 1.7 : -1.7) * dt, 0, 3);
    if (S.jester) jester(sim);
    if (S.auto) pilotStarts(sim);
    /* somebody to shoot at, once there is a radar to find him with */
    if (!S.bogey && S.air.alt > 8000 && S.air.ias > 200 && S.tm.radar.ok) S.bogey = { rng: 30, brg: Math.round(S.air.hdg) + 10, lock: false };
    if (S.bogey) { S.bogey.rng = Math.max(4, S.bogey.rng - dt * (S.bogey.lock ? .3 : .03)); if (!radarOn(S)) S.bogey.lock = false; }
  },

  radio: {
    /* the crew chief */
    chocksIn(sim) { sim.S.chocks = true; sim.emit('Chocks are in.', 'good'); },
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Chocks are out.', 'good'); },
    ladder(sim) { sim.S.ladder = false; sim.emit('Ladder gone, steps up.', 'good'); },
    extOn(sim) { sim.S.ext = true; sim.emit('External power is connected.', 'good'); },
    extOff(sim) {
      if (cart(sim.S) && !sim.S.gen) return sim.emit('Crew chief: the cart is all that feeds you. Get a generator on first.', 'warn');
      sim.S.ext = false; sim.emit('External power is off.', 'good');
    },
    airR: sim => hose(sim, 'R'),
    airL: sim => hose(sim, 'L'),
    airStart(sim) {
      if (!sim.S.hose) return sim.emit('Crew chief: the hose is not on an engine yet.', 'warn');
      sim.S.flow = true; sim.emit('Air is flowing.', 'good');
    },
    airStop(sim) { if (!holding(sim)) { sim.S.flow = false; sim.emit('Air is off.', 'good'); } },
    airOff(sim) {
      if (holding(sim)) return;
      Object.assign(sim.S, { hose: null, flow: false }); sim.emit('Air is disconnected.', 'good');
    },
    /* JESTER, for a pilot with nobody behind him */
    bath(sim) { sim.S.jester = 'bath'; sim.emit('JESTER: BATH alignment, two minutes and a bit.', 'good'); },
    fullAlign(sim) { sim.S.jester = 'full'; sim.emit('JESTER: full alignment. That is twelve minutes, so get comfortable.', 'good'); },
    lock(sim) {
      const b = sim.S.bogey;
      if (!b || !radarOn(sim.S)) return sim.emit('JESTER: nothing on the scope yet.', 'warn');
      if (!b.lock) { sim.set('wSlew', 'target'); b.lock = true; sim.emit('JESTER: locked. Give the missile its two seconds.', 'good'); }
    },
    wsoOff(sim) {
      for (const [id, v] of [['tgpStow', 'on'], ['tgpPwr', 'off'], ['wChaff', 'off'], ['wFlare', 'off'], ['wRdrPwr', 'off'], ['wDscg', 'off'], ['kyPwr', 'off'], ['navComp', 'off'], ['insPwr', 'off']]) sim.set(id, v);
      sim.S.jester = ''; sim.emit('Back seat: INS and radar are off. Clear to cut the engines.', 'good');
    },
    /* the pilot, for whoever is in the back */
    pPower(sim) { sim.S.ext = true; if (!sim.S.gen) { sim.set('genL', 'external'); sim.set('genR', 'external'); } sim.emit('Pilot: ground power is on.', 'good'); },
    pStart(sim) { if (!sim.S.tied) { sim.S.ext = true; sim.S.auto = 'R'; sim.emit('Pilot: starting the right one first.', 'good'); } },
    pReady(sim) { sim.emit('Pilot: ready to taxi.', 'good'); },
  },

  ready(sim, kind) {
    const S = sim.S, cold = { t: 0, ok: false };
    Object.assign(S, { ran: { L: true, R: true }, cycled: true, rear: true, spc: true, stbyAlt: false, wStbyAlt: false, ladder: false, util: 3000, pneu: 3000,
      sb: S.sw.speedBrake === 'out' ? 1 : 0, chute: S.sw.dragChute === 'up', trim: 3 });
    S.slats = S.flaps = S.sw.flapLever === 'outdown' ? 1 : 0;
    if (S.sw.insPwr === 'off') for (const k of ['heat', 'align', 'gyro']) Object.assign(S.tm[k], cold);
    if (S.sw.rdrMsl === 'off') Object.assign(S.tm.tune, cold);
    for (const k of ['gate', 'hit']) Object.assign(S.tm[k], cold);
  },
  /* On the ground the air conditioner gives next to nothing in this one, so there is only the cart outside, on its hose */
  hear: S => ({
    avionics: S.power ? (S.rear ? .4 : .2) + (radarOn(S) ? .4 : 0) + (S.sw.dscgMode !== 'off' ? .2 : 0) : 0,
    air: S.power && S.sw.canopy === 'closed' ? clamp((S.air.ias - 60) / 120, 0, 1) : 0,
    cart: S.flow ? 1 : S.ext || S.hose ? .7 : 0,
    canopy: S.sw.canopy === 'open', flaps: (S.flaps + S.slats) / 2, brake: S.sb,
  }),
  running: {
    genL: 'on', genR: 'on', masterL: 'on', masterR: 'on', throttleL: 'idle', throttleR: 'idle', commFunc: 'tr', squelch: 'on', icsMode: 'hot', compass: 'slaved', navMode: 'navcomp', navInput: 'navcomp',
    antiSkid: 'on', antSel: 'upr', oxySup: 'on', tempMode: 'auto', iffMaster: 'stby', iffCode: 'a', iffM3: 'on', saYaw: 'on', saRoll: 'on', saPitch: 'on', refSys: 'prim', saiCage: 'uncaged', radAlt: 'on',
    sightMode: 'stby', sightShutter: 'open', rwrPwr: 'on', rwrSearch: 'on', dscgMode: 'radar', canopy: 'closed', tacan: 'tr', navVol: 'on', fmtLt: 'on', intlk: 'in',
    wOxySup: 'on', wIcsMode: 'hot', wCommFunc: 'tr', wSquelch: 'on', wNavMode: 'navcomp', kyPwr: 'on', wDscg: 'rdr', wRdrPwr: 'stby', wChaff: 'sgl', wFlare: 'sgl', insPwr: 'nav', navComp: 'tgt2', posUpd: 'norm',
    ownLat: 'set', ownLon: 'set', magVar: 'set', wMeter: 'volts', wVc: '2700',
  },
  flight: { gear: 'up', throttleL: 'half', throttleR: 'half', pitotHeat: 'on', iffMaster: 'norm', wRdrPwr: 'opr', wElev: 'up', wAspect: 'aft' },
});

/* Moving a generator switch makes the power blink. That is enough to throw the INS out of an alignment. */
function generator(sim, k, to) {
  const S = sim.S;
  if (to === 'off' && S.eng.L.gen && S.eng.R.gen) S.cycled = true;
  if (S.eng[k].n2 >= 55 || S.eng[other(k)].gen) S.blink = .4;
}
function holding(sim) {
  const S = sim.S, e = S.hose && S.eng[S.hose];
  if (S.flow && e && e.n2 < 45) { sim.emit('Crew chief: not yet. The engine cannot carry itself below 45 %.', 'warn'); return true; }
  return false;
}
function hose(sim, k) {
  if (sim.S.hose === k || holding(sim)) return;
  Object.assign(sim.S, { hose: k, flow: false }); sim.emit(`Connected to the ${k === 'R' ? 'right' : 'left'}.`, 'good');
}

/* With nobody in the back seat JESTER does all of it. BATH goes straight to ALIGN and takes the
   steady light, the full one waits for the heaters and for the flashing. If the power blinks he starts over. */
function jester(sim) {
  const S = sim.S, full = S.jester === 'full';
  if (!S.gen || S.jester !== 'bath' && !full) return;
  if (S.nogo) { sim.emit('JESTER: the INS dropped out. Starting it over.', 'warn'); sim.set('insPwr', 'off'); return; }
  for (const [id, v] of [['instGnd', 'norm'], ['navComp', S.tm.align.ok ? 'tgt2' : 'stby'], ['ownLat', 'set'], ['ownLon', 'set'], ['magVar', 'set'], ['wRdrPwr', 'stby'], ['wMeter', 'volts'], ['wVc', '2700'], ['wDscg', 'rdr'], ['wChaff', 'sgl'], ['wFlare', 'sgl'], ['wNavMode', 'navcomp']]) sim.set(id, v);
  if (S.sw.insPwr === 'off') sim.set('insPwr', 'stby');
  else if (S.sw.insPwr === 'stby') { if (!full || S.tm.heat.ok) sim.set('insPwr', 'align'); }
  else if (S.sw.insPwr === 'nav' || (full ? S.tm.gyro.ok : S.tm.align.ok)) { sim.set('insPwr', 'nav'); S.jester = 'done'; sim.emit('JESTER: alignment is done, ready to taxi.', 'good'); }
}
/* And with somebody in the back seat, the pilot starts his own engines, the way his checklist has it. */
function pilotStarts(sim) {
  const S = sim.S, k = S.auto, e = S.eng[k];
  if (e.gen) {
    sim.set('ign' + k, 'out');
    if (k === 'R') { S.auto = 'L'; return; }
    Object.assign(S, { auto: '', cycled: true, hose: null, flow: false, ext: false });
    sim.emit('Pilot: both engines running, both generators on.', 'good');
    return;
  }
  if (S.sw.genL !== 'on' && S.sw.genR !== 'on') { sim.set('genL', 'external'); sim.set('genR', 'external'); }
  sim.set('master' + k, 'on'); S.hose = k;
  S.flow = e.n2 < 45;
  sim.set('ign' + k, e.n2 >= 10 && !e.lit ? 'in' : 'out');
  sim.set('throttle' + k, e.n2 >= 10 ? 'idle' : 'off');
  if (e.n2 >= 63) sim.set('gen' + k, 'on');
}
