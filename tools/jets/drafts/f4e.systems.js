/* ============================================================
   F-4E PHANTOM II · SYSTEMS
   What each switch does. There is no battery switch and no starter
   unit on board: a cart gives electricity, a hose gives air, and each
   J79 is lit by hand with a button that only sparks while it is held.
   Figures are from Chuck's F-4E guide, parts 4 to 8 and 11.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';

const other = k => k === 'L' ? 'R' : 'L';
const airOn = (S, k) => S.flow && S.hose === k;                             // the hose is on that starter, and blowing
const cart = S => S.ext && (S.sw.genL === 'external' || S.sw.genR === 'external');
const lampTest = S => S.power && S.sw.warnTest === 'test';
const wLampTest = S => S.rear && S.sw.wWarnTest === 'test';
const toward = (v, to, by) => v + clamp(to - v, -by, by);
const onWheels = S => S.air.ias < 60 && S.air.alt <= S.air.ground + 5;
export const cni = S => S.gen;                                              // radios and navigation do not run off the cart
export const radarUp = S => S.gen && ['stby', 'opr', 'emer'].includes(S.sw.wRdrPwr);

/* The exhaust gauge: 320 at idle, 450 at 85 %, 640 at full dry power. */
const EGT = [[15, 15], [300, 320], [500, 450], [600, 640], [660, 665]];
export function egt(S, k) {
  const v = S.eng[k].egt;
  if (v <= EGT[0][0]) return v;
  for (let i = 1; i < EGT.length; i++) if (v <= EGT[i][0]) { const [a, x] = EGT[i - 1], [b, y] = EGT[i]; return x + (y - x) * (v - a) / (b - a); }
  return EGT[EGT.length - 1][1];
}
/* The flow gauge does not count what goes to the afterburner. */
export const flow = (S, k) => Math.min(S.eng[k].ff, 11500);
export const nozzle = (S, k) => { const e = S.eng[k]; return !e.lit ? 0 : e.ab ? 80 : e.n2 < 78 ? 88 : e.n2 < 90 ? 25 : 20; };
export const boost = (S, k) => S.power && S.sw['master' + k] === 'on' && S.sw['boost' + k] === 'norm' ? 30 : 0;
export const wheel = S => S.gear === 1 ? '(O)' : S.gear === 0 ? 'UP' : '///';
/* Latitude and longitude as the pilot of the rear seat dials them in. */
export const place = (S, id, zero, near, set) => S.sw[id] === 'set' ? set : S.sw[id] === 'near' ? near : zero;
export const inRange = S => S.power && !!S.bogey && S.bogey.lock && S.bogey.rng <= 12;
export const canShoot = S => inRange(S) && S.tm.gate.ok && S.tm.tune.ok && S.sw.masterArm === 'arm';
const alignFlash = S => S.tm.gyro.ok ? Math.floor(S.t * 3) % 2 === 0 : true;

const engine = k => ({
  key: k,
  crank: S => airOn(S, k),
  fuel: S => S.sw['throttle' + k] !== 'off' && S.sw['master' + k] === 'on' && S.sw['boost' + k] === 'norm',
  /* the plugs spark only while the button is held; one that has run lights again by itself */
  spark: S => S.power && S.sw['ign' + k] === 'in' || S.ran[k],
  lever: S => ({ half: .5, mil: .75, ab: 1 })[S.sw['throttle' + k]] || 0,
  burner: S => S.sw['throttle' + k] === 'ab',
  motor: 25, lightMin: 10, spool: 22, idle: 65, mil: 105, toIdle: 34, genAt: 55,
  egt: [560, 300, 700, 660], ff: [1000, 10500, 32000], oil: 30,
});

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
    heat: { need: 360, run: S => S.rear && S.sw.insPwr !== 'off', clear: S => S.sw.insPwr === 'off' && !S.tm.heat.ok },
    /* the steady light: 75 seconds when it was warm, 2 minutes 15 when it was not (BATH) */
    align: { need: S => S.bath ? 135 : 75, run: S => S.rear && S.sw.insPwr === 'align' && !S.nogo, clear: S => S.sw.insPwr === 'off' || S.nogo },
    /* and the flashing one */
    gyro: { need: 300, run: S => S.rear && S.sw.insPwr === 'align' && S.tm.align.ok && S.tm.heat.ok, clear: S => !S.tm.align.ok },
    rwr: { need: 9, run: S => S.power && S.sw.rwrPwr === 'on', clear: S => S.sw.rwrPwr === 'off' },
    radar: { need: 180, run: radarUp, clear: S => !radarUp(S) },
    tune: { need: 60, run: S => S.power && S.sw.rdrMsl === 'cwon', clear: S => S.sw.rdrMsl === 'off' },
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
  flaps: S => S.power && S.sw.flapLever === 'outdown' && S.air.ias < 230 ? 1 : 0,
  lamps: {
    lhGen: S => lampTest(S) || S.power && !S.eng.L.gen,
    rhGen: S => lampTest(S) || S.power && !S.eng.R.gen,
    busTie: S => lampTest(S) || S.gen && !S.tied,
    canopyUnl: S => lampTest(S) || S.power && S.sw.canopy !== 'closed',
    hookDown: S => lampTest(S) || S.power && S.sw.hook === 'down',
    altEnc: S => lampTest(S) || S.power && S.stbyAlt,
    iffLt: S => lampTest(S) || S.power && S.sw.iffCode === 'zero',
    dcBus: lampTest,
    fuelLow: S => lampTest(S) || S.power && S.fuel < 1650,
    coolOff: lampTest, fireSys: lampTest, ductHot: lampTest, wshldHot: lampTest, turbOver: lampTest, filters: lampTest, apTrim: lampTest, apDis: lampTest, extL: lampTest, extC: lampTest, extR: lampTest, tank7: lampTest, oxyLow: lampTest,
    antiIceL: S => lampTest(S) || S.power && S.sw.antiIce === 'deice',
    antiIceR: S => lampTest(S) || S.power && S.sw.antiIce === 'deice',
    staticCorr: S => lampTest(S) || S.power && (!S.spc || S.sw.cadc === 'corroff'),
    /* the doors are held by utility pressure */
    auxL: S => lampTest(S) || S.power && S.util < 1000,
    auxR: S => lampTest(S) || S.power && S.util < 1000,
    spdBrk: S => lampTest(S) || S.power && S.sb > .02,
    checkHyd: S => lampTest(S) || S.power && Math.min(S.hyd.pc1, S.hyd.pc2, S.util) < 1500,
    slatsIn: S => lampTest(S) || S.power && S.sw.slatsOvr === 'in',
    pitchAug: S => lampTest(S) || S.power && S.sw.saPitch === 'off',
    insOut: S => lampTest(S) || S.power && S.sw.insPwr !== 'nav',
    skidInop: S => lampTest(S) || S.power && (S.sw.antiSkid === 'off' || S.sw.ariCb === 'out'),
    fireL: lampTest, fireR: lampTest,
    gearWarn: S => lampTest(S) || S.power && (S.gear !== 1 && S.gear !== 0),
    wheels: S => lampTest(S) || S.power && S.gear < 1 && S.air.ias < 230,
    selGun: S => lampTest(S) || S.power && S.sw.pinky === 'gun',
    selHeat: S => lampTest(S) || S.power && S.sw.pinky === 'heat',
    selRadar: S => lampTest(S) || S.power && S.sw.pinky === 'radar',
    armLt: S => lampTest(S) || S.power && S.sw.masterArm === 'arm',
    rdr1: S => lampTest(S) || S.power && S.tm.tune.ok && S.sw.rdrMsl !== 'off' && S.shots < 1,
    rdr2: S => lampTest(S) || S.power && S.tm.tune.ok && S.sw.rdrMsl !== 'off',
    rdr3: S => lampTest(S) || S.power && S.tm.tune.ok && S.sw.rdrMsl !== 'off' && S.shots < 2,
    rdr4: S => lampTest(S) || S.power && S.tm.tune.ok && S.sw.rdrMsl !== 'off',
    heat1: S => lampTest(S) || S.power && S.sw.gear === 'up',
    heat2: lampTest, heat3: lampTest, heat4: lampTest,
    clTk: lampTest,
    inRange: S => lampTest(S) || inRange(S),
    shoot: S => lampTest(S) || canShoot(S),
    aleOn: S => S.power && S.sw.wChaff !== 'off',
    steps: S => S.power && !S.ladder,
    /* the rear cockpit */
    wCanopy: S => wLampTest(S) || S.rear && S.sw.canopy !== 'closed',
    wInsOut: S => wLampTest(S) || S.rear && S.sw.insPwr !== 'nav',
    wCool: wLampTest,
    wEject: wLampTest,
    heatLt: S => wLampTest(S) || S.rear && S.sw.insPwr !== 'off' && !S.tm.heat.ok,
    alignLt: S => wLampTest(S) || S.rear && S.sw.insPwr === 'align' && S.tm.align.ok && alignFlash(S),
    nogoLt: S => S.rear && S.nogo,
    chaffLt: S => S.rear && S.sw.wChaff !== 'off',
    flareLt: S => S.rear && S.sw.wFlare !== 'off',
  },
  warn: ['lhGen', 'rhGen', 'busTie', 'canopyUnl', 'hookDown', 'staticCorr', 'auxL', 'auxR', 'checkHyd', 'pitchAug', 'spdBrk', 'fuelLow', 'insOut', 'skidInop'],
  master: { on: ['lhGen', 'rhGen', 'busTie', 'canopyUnl', 'hookDown', 'staticCorr', 'auxL', 'auxR', 'checkHyd', 'pitchAug', 'spdBrk', 'fuelLow', 'antiIceL', 'antiIceR', 'slatsIn'], reset: 'mcReset' },

  state: () => ({
    ext: false, hose: null, flow: false, ladder: true,                      // what the crew chief has done
    ran: { L: false, R: false }, cycled: false, tied: false, rear: false, blink: 0,
    util: 0, pneu: 1900, sb: 0, slats: 0, trim: 0, chute: false, spc: false, stbyAlt: true,
    bath: false, nogo: false, jester: '', auto: '',
    bogey: null, shots: 0,
  }),

  on: {
    genL: (sim, to) => generator(sim, 'L', to),
    genR: (sim, to) => generator(sim, 'R', to),
    /* straight to ALIGN with the heaters still working is the quick BATH alignment */
    insPwr(sim, to) { if (to === 'off') sim.S.nogo = false; if (to === 'align') sim.S.bath = !sim.S.tm.heat.ok; },
    cadc(sim, to) { if (to === 'reset' && sim.S.power) sim.S.spc = true; },
    altMode(sim, to) { if (to === 'reset' && sim.S.power) sim.S.stbyAlt = false; if (to === 'stby') sim.S.stbyAlt = true; },
    rwrPwr(sim, to) { if (to === 'off') sim.set('rwrSearch', 'off'); },
    dragChute(sim, to) {
      const S = sim.S;
      if (to === 'up' && S.air.ias > 200) sim.emit('Too fast for the drag chute: 200 kt at most.', 'warn');
      if (to === 'down' && S.chute) sim.emit('The drag chute has gone.', 'good');
      S.chute = to === 'up';
    },
    trigger(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'arm') return sim.emit('Nothing leaves the jet: MASTER ARM is at SAFE.', 'warn');
      if (S.sw.pinky !== 'radar') return sim.emit('The pinky switch is not at RADAR.', 'warn');
      if (!S.tm.tune.ok || S.sw.rdrMsl !== 'cwon') return sim.emit('The Sparrows are not tuned: RDR MSL to CW ON, and wait for the RDR lights.', 'warn');
      if (!S.bogey || !S.bogey.lock) return sim.emit('No radar lock, so no Sparrow.', 'warn');
      if (S.sw.intlk === 'in' && !canShoot(S)) return sim.emit('The interlocks hold it back: wait for SHOOT.', 'warn');
      if (S.shots < 2) { S.shots++; sim.emit('Fox one.', 'good'); }
    },
  },

  tick(sim, dt) {
    const S = sim.S;
    for (const k of ['L', 'R']) if (S.eng[k].lit) S.ran[k] = true;
    /* the two generators share the load only after one of them has been taken off and put back */
    S.tied = S.eng.L.gen && S.eng.R.gen && S.cycled;
    S.rear = S.gen || S.power && S.sw.instGnd === 'test';
    if (S.blink > 0) S.blink -= dt;
    if (S.sw.insPwr === 'align' && !S.tm.align.ok && (!S.rear || S.blink > 0)) S.nogo = true;
    const pump = 2755 * clamp(Math.max(S.eng.L.n2, S.eng.R.n2) / 45, 0, 1);
    S.util = toward(S.util, pump, 1400 * dt);
    S.pneu = toward(S.pneu, S.util > 1500 ? 3000 : S.pneu, 45 * dt);        // a compressor on the utility system fills the bottles
    const out = S.sw.speedBrake === 'out' && S.util > 800 ? 1 : S.sw.speedBrake === 'in' && S.util > 800 ? 0 : S.sb;
    S.sb = toward(S.sb, out, dt / 2.5);
    const slat = S.sw.slatsOvr === 'in' || !S.power ? 0 : S.sw.flapLever !== 'norm' || S.air.aoa > 11 && S.air.ias > 60 ? 1 : 0;
    S.slats = toward(S.slats, slat, dt / 3);
    if (S.power && S.sw.pitchTrim !== 'centre') S.trim = clamp(S.trim + (S.sw.pitchTrim === 'nosedown' ? 1.7 : -1.7) * dt, 0, 3);
    if (S.jester) jester(sim);
    if (S.auto) pilotStarts(sim);
    /* somebody to shoot at, once the sight says that is what we are up to */
    if (!S.bogey && S.air.alt > 8000 && S.air.ias > 200 && S.power && S.sw.sightMode === 'aa') S.bogey = { rng: 21, lock: false };
    if (S.bogey) S.bogey.rng = Math.max(4, S.bogey.rng - dt * (S.bogey.lock ? .3 : .04));
  },

  radio: {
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
    airOff(sim) {
      if (holding(sim)) return;
      Object.assign(sim.S, { hose: null, flow: false }); sim.emit('Air is disconnected.', 'good');
    },
    airStart(sim) {
      if (!sim.S.hose) return sim.emit('Crew chief: the hose is not on an engine yet.', 'warn');
      sim.S.flow = true; sim.emit('Air is flowing.', 'good');
    },
    airStop(sim) { if (!holding(sim)) { sim.S.flow = false; sim.emit('Air is off.', 'good'); } },
    bath(sim) { sim.S.jester = 'bath'; sim.emit('JESTER: BATH alignment, two minutes and a bit.', 'good'); },
    lock(sim) {
      const b = sim.S.bogey;
      if (!b) return sim.emit('JESTER: nothing on the scope yet.', 'warn');
      if (!b.lock) { b.lock = true; sim.emit('JESTER: locked. Give the missile its two seconds.', 'good'); }
    },
    wsoOff(sim) {
      for (const [id, v] of [['tgpStow', 'on'], ['tgpPwr', 'off'], ['wChaff', 'off'], ['wFlare', 'off'], ['wRdrPwr', 'off'], ['wDscg', 'off'], ['kyPwr', 'off'], ['navComp', 'off'], ['insPwr', 'off']]) sim.set(id, v);
      sim.S.jester = ''; sim.emit('Back seat: INS and radar are off. Clear to cut the engines.', 'good');
    },
    pPower(sim) { sim.S.ext = true; if (!sim.S.gen) { sim.set('genL', 'external'); sim.set('genR', 'external'); } sim.emit('Pilot: ground power is on.', 'good'); },
    pStart(sim) { if (!sim.S.tied) { sim.S.ext = true; sim.S.auto = 'R'; sim.emit('Pilot: starting the right one first.', 'good'); } },
    pReady(sim) { sim.emit('Pilot: ready to taxi.', 'good'); },
  },

  ready(sim, kind) {
    const S = sim.S;
    Object.assign(S, { ran: { L: true, R: true }, cycled: true, spc: true, stbyAlt: false, ladder: false, util: 2755, pneu: 3000, sb: S.sw.speedBrake === 'out' ? 1 : 0, chute: S.sw.dragChute === 'up', trim: 0 });
  },
  running: {
    genL: 'on', genR: 'on', masterL: 'on', masterR: 'on', throttleL: 'idle', throttleR: 'idle', commFunc: 'tr', squelch: 'on', icsMode: 'hot', compass: 'slaved', navMode: 'navcomp', navInput: 'navcomp',
    antiSkid: 'on', antSel: 'upr', oxySup: 'on', tempMode: 'auto', iffMaster: 'stby', iffCode: 'a', iffM3: 'on', saYaw: 'on', saRoll: 'on', saPitch: 'on', refSys: 'prim', saiCage: 'uncaged', radAlt: 'on',
    sightMode: 'stby', rwrPwr: 'on', rwrSearch: 'on', dscgMode: 'radar', canopy: 'closed', tacan: 'tr', navVol: 'on', fmtLt: 'on',
    wOxySup: 'on', wIcsMode: 'hot', wCommFunc: 'tr', wSquelch: 'on', wNavMode: 'navcomp', kyPwr: 'on', wDscg: 'rdr', wRdrPwr: 'stby', wChaff: 'sgl', wFlare: 'sgl', insPwr: 'nav', navComp: 'stby', posUpd: 'norm',
    ownLat: 'set', ownLon: 'set', magVar: 'set', wMeter: 'volts', wVc: '2700',
  },
  flight: { gear: 'up', throttleL: 'half', throttleR: 'half', pitotHeat: 'on', iffMaster: 'norm', wRdrPwr: 'opr' },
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

/* With nobody in the back seat JESTER does all of it. His BATH alignment goes straight to
   ALIGN and takes the steady light; if the power blinks he starts it over. */
function jester(sim) {
  const S = sim.S;
  if (!S.gen || S.jester !== 'bath') return;
  if (S.nogo) { sim.emit('JESTER: the INS dropped out. Starting it over.', 'warn'); sim.set('insPwr', 'off'); return; }
  for (const [id, v] of [['instGnd', 'norm'], ['navComp', 'stby'], ['ownLat', 'set'], ['ownLon', 'set'], ['magVar', 'set'], ['wRdrPwr', 'stby'], ['wDscg', 'rdr'], ['wChaff', 'sgl'], ['wFlare', 'sgl'], ['wNavMode', 'navcomp']]) sim.set(id, v);
  if (S.sw.insPwr === 'off' || S.sw.insPwr === 'stby') sim.set('insPwr', 'align');
  else if (S.tm.align.ok) { sim.set('insPwr', 'nav'); S.jester = 'done'; sim.emit('JESTER: alignment is done, ready to taxi.', 'good'); }
}
/* And with somebody in the back seat, the pilot starts his own engines: the same way as in his checklist. */
function pilotStarts(sim) {
  const S = sim.S, k = S.auto, e = S.eng[k];
  if (e.gen) {
    if (k === 'R') { S.auto = 'L'; return; }
    Object.assign(S, { auto: '', cycled: true, hose: null, flow: false, ext: false });
    sim.emit('Pilot: both engines running, both generators on.', 'good');
    return;
  }
  sim.set('master' + k, 'on'); S.hose = k;
  S.flow = e.n2 < 45;
  sim.set('ign' + k, e.n2 >= 10 && !e.lit ? 'in' : 'out');
  sim.set('throttle' + k, e.n2 >= 10 ? 'idle' : 'off');
  if (e.n2 >= 63) sim.set('gen' + k, 'on');
}
