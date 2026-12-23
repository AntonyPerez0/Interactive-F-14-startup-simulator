/* ============================================================
   JF-17 THUNDER · SYSTEMS
   What each switch does. There is no APU: the battery wakes the jet,
   a small turbo starter turns the engine, the fuel comes in by itself at
   10 % and the captions go out one after another as the engine passes
   60 %. Figures are from Chuck's JF-17 guide, parts 5 to 8.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const E = S => S.eng.E;
const on = (S, ...ids) => ids.every(id => S.sw[id] === 'on');
const wheels = S => S.air.alt <= S.air.ground + 5;                    // weight on them
const blink = S => Math.floor(S.t * 2) % 2 === 0;
const pad = (v, n) => String(Math.max(0, Math.round(v))).padStart(n, '0');

/* ---------------- what has power ----------------
   The two mission computers feed the displays, the HUD and the keypad. */
export const wmmc = S => S.power && on(S, 'aapWmmc1', 'aapWmmc2');
export const mfcd = (S, knob) => wmmc(S) && S.sw[knob] === 'on';
export const hudOn = S => wmmc(S) && S.sw.hudBrt !== 'off' && S.sw.hudCont !== 'min';
export const ufcp = S => wmmc(S) && S.sw.ufcpBrt !== 'min';
export const radarOn = S => S.power && on(S, 'aapRdr');
const test = S => S.power && S.sw.warnTest === 'in';

/* ---------------- where it is parked: the guide's example spot ---------------- */
export const SPOT = { lat: '4210083', lon: '04228111', alt: '00153', hdg: '229' };
const FIELD = { ufcpL2: 'lat', ufcpL3: 'lon', ufcpR4: 'alt' }, ARROW = { lat: 'ufcpL2', lon: 'ufcpL3', alt: 'ufcpR4', ch: 'ufcpR4' };

/* The next key to press to get `field` in: the page, its arrow, the figures, the arrow again.
   A wrong figure is entered as it is and the arrow opens the line for another go. */
export function typing(S, field) {
  const goal = field === 'ch' ? '199' : SPOT[field], page = field === 'ch' ? 'com2' : 'dst';
  if (S.ufcp !== page) return page === 'dst' ? 'ufcp4' : S.ufcp === 'main' ? 'ufcpR4' : 'ufcpRtn';
  if (S.edit !== field || !goal.startsWith(S.typed) || S.typed === goal) return ARROW[field];
  return 'ufcp' + goal[S.typed.length];
}
/* and on the center display, whose side buttons are the figures 1 to 5 and 6 to 0 */
const OSB = Object.fromEntries([1, 2, 3, 4, 5].flatMap(n => [[n, 'osbCL' + n], [(n + 5) % 10, 'osbCR' + n]]));
export const heading = S => S.pgC !== 'ins' ? S.pgC === 'menu' ? 'osbCU2' : 'osbCD3' : !S.thdgEdit ? 'osbCR5' : OSB[SPOT.hdg[SPOT.hdg.startsWith(S.thdg) ? S.thdg.length : 0]];

const press = (S, id) => {                                            // a key of the up-front panel
  if (!ufcp(S)) return;
  const n = /^ufcp(\d)$/.exec(id)?.[1];
  if (S.edit) {
    if (n !== undefined) { if (S.typed.length < 8) S.typed += n; return; }
    if (id === ARROW[S.edit]) {
      if (S.edit === 'ch') { if (S.typed) S.com2 = pad(+S.typed % 1000, 3); } else if (S.typed) S.pos[S.edit] = S.typed;
      S.edit = ''; S.typed = ''; return;
    }
    S.edit = ''; S.typed = '';                                        // any other key lets go of the line
  }
  if (id === 'ufcpRtn') S.ufcp = 'main';
  else if (id === 'ufcpHns') S.ufcp = 'hns';
  else if (n === '4') S.ufcp = 'dst';
  else if (n === '8') S.ufcp = 'int';
  else if (S.ufcp === 'main' && id === 'ufcpR4') S.ufcp = 'com2';
  else if (S.ufcp === 'dst' && FIELD[id]) S.edit = FIELD[id];
  else if (S.ufcp === 'hns' && id === 'ufcpL2') S.hns = true;
  else if (S.ufcp === 'com2') {
    if (id === 'ufcpR4') S.edit = 'ch';
    if (id === 'ufcpR3') S.mast = true;
    if (id === 'ufcpL3') S.net = true;
  } else if (S.ufcp === 'int' || S.ufcp === 'trs') {
    if (id === 'ufcpR1') S.ufcp = S.ufcp === 'int' ? 'trs' : 'int';
    if (id === 'ufcpR3') S.iff[S.ufcp] = true;
  }
};

/* and to a page of the left display, by its menu */
export const toPage = (S, page) => S.pgL === page ? '' : S.pgL === 'menu' ? page === 'efis' ? 'osbLL2' : 'osbLL4' : 'osbLD3';
export const cartridge = S => toPage(S, 'dtc') || (S.dtcAt === 'all' ? 'osbLR5' : 'osbLU5');

/* ---------------- the four lines of the up-front panel ---------------- */
const typed = (S, field, width, rest) => S.edit === field ? S.typed.padEnd(width, '-') : rest;
export function line(S, n) {
  if (!S.tm.ufcpBit.ok) return n === 2 ? 'BIT:   ' + Math.max(0, Math.ceil(9 - S.tm.ufcpBit.t * 1.5)) : '';
  const p = S.pos, dms = (v, w) => v.slice(0, w);
  return ({
    main: ['FP-A   01', S.sw.mms === 'aa' ? 'CAS  INTC' : 'CAS  AUTO', '', `${S.com1}   ${S.com2}`],
    dst: ['DST    00', typed(S, 'lat', 7, dms(p.lat, 6) + ' N'), typed(S, 'lon', 8, dms(p.lon, 7) + ' E'), '+  ' + typed(S, 'alt', 5, p.alt)],
    hns: ['HNS', S.hns ? 'INS+GPS' : 'INS', '', ''],
    com2: [S.com2 === '199' ? 'DATA' : 'PLN   EMG', S.com2 === '199' ? 'TDMA' : 'RT    SQ+', `${S.net ? 'NES' : 'NE-'}  ${S.mast ? 'MAST' : 'SLAV'}`, '.    ' + typed(S, 'ch', 3, S.com2)],
    int: ['INT     .', 'M1-   M2-', `M3A-  M6${S.iff.int ? '+' : '-'}`, 'CODE'],
    trs: ['.     TRS', 'M1-   M2-', `M3A-  M6${S.iff.trs ? '+' : '-'}`, 'MC-  CODE'],
  })[S.ufcp][n - 1];
}

/* ---------------- the displays ---------------- */
export const attitude = S => S.tm.shars.ok || S.tm.align.ok;
export const source = S => S.tm.align.ok && S.sw.insKnob === 'nav' && on(S, 'aapNav') ? 'NORM' : 'BACKUP';
export const lean = S => {
  const say = (v, a, b) => Math.abs(v) < .5 ? '' : `${Math.round(Math.abs(v))}\u00b0 ${v > 0 ? a : b}`;
  return [say(S.air.bank, 'right bank', 'left bank'), say(S.air.pitch, 'nose up', 'nose down')].filter(Boolean).join('  ') || 'level';
};
export const baro = S => pad(S.air.alt + { low: -130, set: 0, high: 130 }[S.sw.baroKnob], 1);
export const radarAlt = S => pad(S.air.alt - S.air.ground, 1);
export const leftPage = S => S.pgL === 'efis' && !attitude(S) ? 'blank' : S.pgL;
export const centerPage = S => S.pgC === 'ins' ? S.thdgEdit ? 'edit' : 'ins' : S.pgC !== 'rdr' ? S.pgC : !radarOn(S) ? 'off' : S.sw.mms !== 'aa' ? 'rdr' : S.rdrOn ? 'tws' : 'stby';
export const insMode = S => !S.tm.insBit.ok ? 'BIT' : ({ stby: 'STBY', fast: S.tm.align.ok && !blink(S) ? '' : 'FAST', nav: S.tm.align.ok ? 'NAV' : 'FAST', gc: 'GC' })[S.sw.insKnob];
export const remain = S => '00:00:' + pad(Math.min(59, Math.ceil(S.tm.align.ok ? 0 : S.tm.align.need - S.tm.align.t)), 2);
export const weapon = S => S.wpn === 'SD10' ? S.tm.warm.ok ? 'SD10 ON' : blink(S) ? 'SD10 ON' : '' : 'PL5';
export const clock = (S, zone = 0) => new Date(S.t * 1000 + (8 + zone) * 36e5).toISOString().slice(11, 19);
export const dtcWords = S => ({ '': 'NO DTC', in: 'DTC LOCKED', all: 'DTC LOCKED', trans: 'DTC TRANS', done: 'DTC LOCKED' })[S.dtcAt];
export const shoot = S => !!(S.bogey && S.bogey.lock && S.bogey.rng <= 15);
export const cue = S => S.sw.mms !== 'aa' ? S.sw.mms.toUpperCase() : S.toa !== null ? 'TOA ' + Math.ceil(S.toa) : shoot(S) ? 'SHOOT' : S.bogey && S.bogey.lock ? 'STT' : 'INTC';

/* the afterburner, and the most the engine gives in each of its modes: 100, 99.2, 98.6 and 97 % */
const most = S => S.sw.sec === 'on' ? 97 : { cmbt: 100, ct: 99.2, trg: 98.6 }[S.sw.engMode];
const fuelOn = S => S.sw.throttle !== 'stop' && on(S, 'engCtrl') && (on(S, 'startPump') || E(S).lit) && (S.sw.startMode === 'start' || E(S).lit);
const starting = S => S.on.start && S.tm.turbo.ok;
const combat = ['aapHmd', 'aapRdr', 'aapSlnk', 'aapOesp', 'aapRwr', 'aapNav', 'aapSaiu'], both = ['aapCom1', 'aapCom2', 'aapIff', 'aapIns', 'aapWmmc1', 'aapWmmc2'];

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Rtn', 'Hns', 'L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3', 'R4'].map(k => 'ufcp' + k);
/* A key that is wanted twice running has to answer twice: it lets go quickly, and a second
   press while it is still in counts as well. */
const quick = [...keys, ...Object.values(OSB)];
const key = act => (sim, to) => { if (to === 'in' || !sim.S.letGo) act(sim.S, sim); };

export const sys = makeSystems({
  power: S => on(S, 'battSw') || S.gen,
  fuel: 5126,                                                          // all five inside tanks, none under the wings
  air: { alt: 153, ground: 153, hdg: 229 },
  engines: [{
    key: 'E',
    crank: starting,
    fuel: fuelOn,
    lever: S => ({ mid: 10, high: 20, mil: most(S) - 70, ab: most(S) - 70 })[S.sw.throttle] / 30 || 0,
    burner: S => S.sw.throttle === 'ab' && on(S, 'abSw') && S.sw.sec !== 'on',
    motor: 18, lightMin: 10, spool: 14, idle: 70.5, mil: 100, toIdle: 30, genAt: 60,
    egt: [470, 380, 780, 800], ff: [1300, 8600, 37000], oil: 40,
  }],
  genOn: S => on(S, 'acGenSw') || on(S, 'dcGenSw'),
  latch: {
    /* Four seconds on the button and it runs by itself, until the engine carries on alone.
       Past IDLE the throttle stops it. */
    start: { on: S => S.sw.gndStart === 'in' && S.power && !E(S).lit && E(S).n2 < 50 && on(S, 'engCtrl', 'startPump') && S.sw.startMode === 'start' && S.sw.throttle === 'idle',
      off: S => E(S).n2 >= 55 || !S.power || !on(S, 'engCtrl') || S.sw.startMode !== 'start' || S.sw.throttle !== 'idle' },
  },
  timers: {
    turbo: { need: 5, run: S => S.on.start, clear: S => !S.on.start && !E(S).lit },
    ufcpBit: { need: 6, run: ufcp, clear: S => !wmmc(S) },
    shars: { need: 60, run: S => S.power && on(S, 'shars'), clear: S => !S.power || !on(S, 'shars') },
    insBit: { need: 30, run: S => S.power && on(S, 'aapIns'), clear: S => !S.power || !on(S, 'aapIns') },
    align: { need: S => S.sw.insKnob === 'gc' ? 240 : 38, run: S => S.tm.insBit.ok && S.sw.insKnob !== 'stby' && S.thdg === SPOT.hdg && !S.thdgEdit,
      clear: S => S.sw.insKnob === 'stby' || !S.tm.insBit.ok || S.thdg !== SPOT.hdg },
    hot: { need: 300, run: S => wmmc(S) && !cooled(S), clear: S => !wmmc(S) || cooled(S) },
    dtc: { need: 8, run: S => S.dtcAt === 'trans', clear: S => S.dtcAt !== 'trans' && S.dtcAt !== 'done' },
    warm: { need: 6, run: S => S.wpn === 'SD10' && on(S, 'aapSaiu'), clear: S => S.wpn !== 'SD10' },
  },
  align: 'align',
  hyd: { a: ['E', 2984], b: ['E', 2984] },
  springs: {
    tdc: { to: 'centre', after: 1.2 }, ssSw: { to: 'centre', after: 1.2 },
  },
  gear: S => S.sw.gearLever === 'dn' || wheels(S) && S.air.ias < 100,
  flaps: S => S.sw.tefSw === 'down' ? 1 : 0,
  lamps: {
    /* the warning panel: red above, amber below */
    canopyW: S => test(S) || S.power && !(S.sw.canopyHandle === 'lock' && S.canopy === 0 && S.sw.canopySeal === 'seal'),
    hydLow: S => test(S) || S.power && E(S).n2 < 60 && !emergency(S),
    cabPress: S => test(S) || S.power && !cooled(S),
    acSys: S => test(S) || S.power && !(E(S).lit && E(S).n2 >= 60 && on(S, 'acGenSw')),
    dcGen: S => test(S) || S.power && !(E(S).lit && E(S).n2 >= 60 && on(S, 'dcGenSw')),
    battW: S => test(S) || S.power && !S.gen,
    startPumpW: S => test(S) || S.power && !on(S, 'startPump') && !E(S).lit,
    config: S => test(S) || S.power && S.sw.aaAg !== 'aa' && blink(S),    // missiles and no tanks: only A/A matches
    lowFuel: S => test(S) || S.power && S.fuel < 900,
    tru: S => test(S) || S.power && !S.gen,
    ecsW: S => test(S) || S.power && !cooled(S),
    equipHot: S => test(S) || S.power && S.tm.hot.ok,
    seatW: S => test(S) || S.power && S.sw.seatArm === 'safe',
    fcsOff: S => test(S) || S.power && on(S, 'dirLnk'),
    secW: S => test(S) || S.power && on(S, 'sec'),
    oxyLow: test, airData: test, reduceRpm: test, fuelPump: test, oil: test, starter: test, fcs3: test, brake: test, engTemp: test, spare: test,
    fcs2: test, fcs1: test, rollCas: test, yawCas: test, autopilot: test, efcsW: test, antiSkid: test, nwsW: test, pitotHeat: test, staticInv: test, emmc: test, lwc: test, avions: test, antiSurge: test, antiIcing: test, edu: test, deec: test,
    fire: test, fcsFail: test,
    /* the green status lights above the right display */
    pitchTrim: S => S.power && S.sw.trimHat === 'neutral', rollTrim: S => S.power && S.sw.trimHat === 'neutral', yawTrimLt: S => S.power && S.sw.yawTrim === 'mid',
    stAA: S => S.power && S.sw.aaAg === 'aa', stAG1: S => S.power && S.sw.aaAg === 'ag' && S.sw.ag12 === 'ag1', stAG2: S => S.power && S.sw.aaAg === 'ag' && S.sw.ag12 === 'ag2',
    stStart: S => S.power && S.on.start, stAb: S => S.power && E(S).ab, stCombat: S => S.power && on(S, 'aapCmbt'), stEmgHyd: S => S.power && emergency(S), stNws: S => S.power && !!S.nws,
    stEfcs: () => false, stTank3: S => S.power && S.fuel < 3000, stTank1: S => S.power && S.fuel < 4000, stWing: () => false, stCtr: () => false, stSpare: () => false, stAdvisory: () => false,
    /* the gear panel */
    gearDown: S => S.power && S.gear === 1, gearMove: S => S.power && S.gear !== 1 && S.gear !== 0,
    lampSb: S => S.power && S.sw.speedBrake === 'out', lampDch: S => S.power && S.sw.dragChute === 'deploy', lampTef: S => S.power && S.flaps > .02,
    oxyBlink: S => S.power && S.sw.oxyValve === 'open' && S.sw.oxyTube === 'connected' && Math.floor(S.t / 1.5) % 2 === 0,
    hns: S => ufcp(S) && !!S.hns,
  },
  warn: ['canopyW', 'hydLow', 'cabPress', 'acSys', 'dcGen', 'battW', 'startPumpW', 'config', 'lowFuel', 'tru', 'ecsW', 'equipHot', 'seatW'],
  master: { on: ['canopyW', 'hydLow', 'cabPress', 'acSys', 'dcGen', 'battW', 'startPumpW', 'config', 'lowFuel'], reset: 'masterWarn' },
  state: () => ({
    pgL: 'menu', pgC: 'menu', pgR: 'menu', ufcp: 'main', edit: '', typed: '', letGo: false,
    pos: { lat: '4507460', lon: '03415560', alt: '00000' }, thdg: '', thdgEdit: false,
    com1: '001', com2: '001', mast: false, net: false, hns: false, iff: { int: false, trs: false },
    dtcAt: '', dtcNew: false, canopy: 1, oxygen: 2100, pneu: 2900,
    nws: false, rdrOn: false, soi: 'L', wpn: 'PL5', stn: 2, bogey: null, shots: 0, toa: null,
  }),
  on: {
    ...Object.fromEntries(keys.map(k => [k, key(S => press(S, k))])),
    ...Object.fromEntries(Object.entries(OSB).map(([n, id]) => [id, key(S => {
      if (S.pgC !== 'ins' || !S.tm.insBit.ok) return;
      if (S.thdgEdit) {
        if (!SPOT.hdg.startsWith(S.thdg)) S.thdg = '';                 // not that: from the first figure again
        S.thdg = (S.thdg + n).slice(0, 3);
        if (S.thdg.length === 3 && S.thdg === SPOT.hdg) S.thdgEdit = false;
      } else if (id === 'osbCR5') { S.thdgEdit = true; S.thdg = ''; S.tm.align.t = 0; S.tm.align.ok = false; }
    })])),
    osbCU3(sim, to) { if (to === 'in' && radarOn(sim.S)) sim.S.rdrOn = true; },
    /* the bottom middle button brings up a display's menu, and the menu says what is beside each button */
    osbLD3(sim, to) { if (to === 'in') sim.S.pgL = 'menu'; }, osbCD3(sim, to) { if (to === 'in') sim.S.pgC = 'menu'; },
    osbLL2(sim, to) { if (to === 'in' && sim.S.pgL === 'menu') sim.S.pgL = 'efis'; },
    osbLL4(sim, to) { if (to === 'in' && sim.S.pgL === 'menu') sim.S.pgL = 'dtc'; },
    osbCU1(sim, to) { if (to === 'in' && sim.S.pgC === 'menu') sim.S.pgC = 'rdr'; },
    osbCU2(sim, to) { if (to === 'in' && sim.S.pgC === 'menu') sim.S.pgC = 'ins'; },
    osbLU5(sim, to) { if (to === 'in' && sim.S.pgL === 'dtc' && sim.S.dtcAt === 'in') sim.S.dtcAt = 'all'; },
    osbLR5(sim, to) {
      const S = sim.S;
      if (to !== 'in' || S.pgL !== 'dtc') return;
      if (S.dtcAt === 'all') S.dtcAt = 'trans'; else if (S.dtcAt === 'in') sim.emit('Nothing is selected yet. ALL first.', 'warn');
    },
    osbRD4(sim, to) { if (to === 'in') sim.S.pgR = 'clnk'; },
    osbRD2(sim, to) { if (to === 'in') sim.S.pgR = 'hsd'; },
    /* a master mode brings its own three pages, but the INS keeps its own until it is aligned */
    mms(sim) { const S = sim.S; Object.assign(S, { pgL: 'efis', pgC: S.tm.insBit.ok && !S.tm.align.ok ? 'ins' : 'rdr', pgR: 'hsd', soi: 'L' }); },
    aapCmbt(sim, to) { if (to === 'on') for (const id of [...both, ...combat]) sim.set(id, 'on'); },
    aapTrain(sim, to) { if (to === 'on') for (const id of ['aapAcmi', ...both]) sim.set(id, 'on'); },
    aapOff(sim, to) { if (to === 'in') for (const id of ['aapAcmi', 'aapSpj', 'aapCldp', 'aapIrst', 'aapCmbt', 'aapTrain', ...both, ...combat]) sim.set(id, 'off'); },
    /* The caging lever holds the throttle at STOP, and drops it there from IDLE. */
    caging(sim, to) {
      const at = sim.S.sw.throttle;
      if (to === 'released' && at === 'stop') sim.set('throttle', 'idle');
      if (to === 'caged' && at === 'idle') sim.set('throttle', 'stop');
    },
    throttle(sim, to) {
      const S = sim.S;
      if (to !== 'stop' && S.sw.caging === 'caged' && !E(S).lit) { sim.set('throttle', 'stop'); sim.emit('The caging lever holds the throttle at STOP.', 'warn'); }
      else if (to !== 'stop' && to !== 'idle' && S.on.start) sim.emit('Past IDLE the start stops. Back to IDLE, and press GND START again.', 'warn');
      else if (to === 'ab' && !on(S, 'abSw')) sim.emit('No afterburner: the A/B switch is OFF.', 'warn');
    },
    gndStart(sim, to) {
      const S = sim.S;
      if (to !== 'in' || E(S).lit) return;
      const no = !S.power ? 'no electrical power' : !on(S, 'startPump') ? 'START PUMP is OFF' : !on(S, 'engCtrl') ? 'ENG CTRL is OFF' : S.sw.startMode !== 'start' ? 'the start mode selector is not at START' : S.sw.throttle !== 'idle' ? 'the throttle is not at IDLE' : '';
      if (no) sim.emit('No start: ' + no + '.', 'warn');
    },
    gearLever(sim, to) { if (sim.S.air.ias > 300) sim.emit('Too fast for the gear: 300 kt at most, or it jams.', 'warn'); else if (to === 'up' && wheels(sim.S)) sim.emit('There is weight on the wheels: they stay down.', 'warn'); },
    nwsBtn(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (wheels(S)) S.nws = !S.nws; else if (S.sw.mms === 'aa') S.stn = S.stn === 2 ? 6 : 2;
    },
    mslType(sim, to) { if (to === 'in' && sim.S.sw.mms === 'aa') sim.S.wpn = 'SD10'; },
    ssSw(sim, to) { if (to === 'aft') sim.S.soi = 'C'; if (to === 'fwd') sim.S.soi = 'HUD'; },
    tdc(sim, to) {
      const S = sim.S, b = S.bogey;
      if (to !== 'press' || !b || !S.rdrOn || S.sw.mms !== 'aa') return;
      if (b.bug) b.lock = true; else b.bug = true;
    },
    scSw(sim, to) { if (to === 'in' && sim.S.bogey) sim.S.bogey.lock = false; },
    wpnRel(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'arm') { sim.emit('Nothing leaves the rail: MASTER ARM is not at ARM.', 'warn'); return; }
      if (S.wpn !== 'SD10' || !S.tm.warm.ok) { sim.emit('No SD-10 is ready.', 'warn'); return; }
      if (!shoot(S)) { sim.emit('Not yet: no SHOOT on the HUD.', 'warn'); return; }
      S.shots++; S.toa = 14; S.stn = S.stn === 2 ? 6 : 2; sim.emit('Fox three.', 'good');
    },
    dtc(sim, to) {
      const S = sim.S;
      if (to === 'in') { if (S.dtcAt === '') S.dtcAt = 'in'; S.pgL = 'dtc'; } else if (S.dtcAt !== 'done') S.dtcAt = '';
    },
  },
  tick(sim, dt, real) {
    const S = sim.S, b = S.bogey;
    for (const id of quick) if (S.sw[id] === 'in' && S.held[id] > .35) { S.letGo = true; sim.set(id, 'out'); S.letGo = false; }
    /* when its self test is over the INS puts its two pages up */
    if (S.tm.insBit.ok && !S.insSaid) { S.insSaid = true; if (S.pgL === 'efis' || S.pgL === 'menu') S.pgL = 'dst'; S.pgC = 'ins'; }
    if (!S.tm.insBit.ok) S.insSaid = false;
    if (S.dtcAt === 'trans' && S.tm.dtc.ok) S.dtcAt = 'done';
    const shut = S.sw.canopyHandle === 'close' || S.sw.canopyHandle === 'lock', was = S.canopy;
    if (S.sw.canopyHandle !== 'hold') S.canopy = Math.max(0, Math.min(1, S.canopy + (shut ? -1 : 1) * dt / 7));
    S.pneu = Math.max(2200, S.pneu - Math.abs(S.canopy - was) * 180);
    if (S.sw.oxyValve === 'open' && S.sw.oxyTube === 'connected') S.oxygen = Math.max(300, S.oxygen - dt * .08);
    if (S.nws && !wheels(S)) S.nws = false;
    if (S.sw.mms === 'aa' && S.rdrOn && !b) S.bogey = { rng: 31, bug: false, lock: false };
    if (b) b.rng = Math.max(7, b.rng - dt * (b.lock ? .45 : .06));
    if (S.toa > 0) S.toa = Math.max(0, S.toa - dt);
  },
  radio: {
    rearm(sim) { sim.emit('Two PL-5 and four SD-10, no tanks.', 'good'); },
    covers(sim) { sim.S.oxygen = 2100; sim.emit('Covers and ladder are off, chute and oxygen refilled.', 'good'); },
    insData(sim) { Object.assign(sim.S.pos, { lat: SPOT.lat, lon: SPOT.lon, alt: SPOT.alt }); sim.S.edit = sim.S.typed = ''; sim.emit('INS position and height are in. The true heading is yours to type.', 'good'); },
    dtcData(sim) { sim.S.dtcNew = true; sim.emit('DTC data update completed.', 'good'); },
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Chocks are clear.', 'good'); },
    chocksIn(sim) { sim.S.chocks = true; sim.emit('Chocks are in.', 'good'); },
  },
  ready(sim, kind) {
    const S = sim.S;
    Object.assign(S, { pgL: 'efis', pgC: 'rdr', pgR: 'hsd', pos: { lat: SPOT.lat, lon: SPOT.lon, alt: SPOT.alt }, thdg: SPOT.hdg, insSaid: true, hns: true, com2: '199', mast: true, net: true, iff: { int: true, trs: true }, dtcAt: 'done', canopy: 0, pneu: 2700, oxygen: 1950 });
    if (kind === 'flight') S.chocks = false;
  },
  running: {
    battSw: 'on', acGenSw: 'on', dcGenSw: 'on', intercom: 'on', volCom1: 'mid', volCom2: 'mid', volTcn: 'mid', volMsl: 'mid', warnBrt: 'brt', oxyBrt: 'brt',
    ...Object.fromEntries([...both, ...combat, 'aapCmbt'].map(id => [id, 'on'])), insKnob: 'nav', ecsKnob: 'norm', airTemp: '20',
    hudCont: 'max', hudBrt: 'max', ufcpBrt: 'max', mms: 'nav', commMode: 'tr', commVol: 'mid', startPump: 'on', engCtrl: 'on', caging: 'released', throttle: 'idle', shars: 'on', emgHyd: 'on',
    oxyTube: 'connected', gSuit: 'connected', oxyValve: 'open', seatArm: 'armed', seatPin: 'removed', canopyHandle: 'lock', canopySeal: 'seal', dtc: 'in', clockSw: 'on', baroKnob: 'set',
    formLt: 'brt', antiCol: 'anticol', posMode: 'steady', posBrt: 'brt', extMaster: 'norm', parkBrake: 'park',
  },
  flight: { gearLever: 'up', throttle: 'mil', parkBrake: 'norm' },
});

/* what cools the avionics: air bled from the engine */
function cooled(S) { return E(S).lit && E(S).n2 > 40 && S.sw.ecsKnob === 'norm' || S.sw.ecsKnob === 'ram' && S.air.ias > 150; }
/* armed, it starts by itself when the engine runs down */
function emergency(S) { return on(S, 'emgHyd') && E(S).n2 < 50; }
