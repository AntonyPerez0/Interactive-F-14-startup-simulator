/* ============================================================
   F-15E STRIKE EAGLE · SYSTEMS
   What each switch does. There is no battery switch: a pulled handle spins
   up the jet fuel starter, a finger lift clutches one engine to it, and the
   throttle gives that engine fuel. The starter lets go at about 54 %, the
   generator comes on at 57 %, and after the second engine the starter stops.
   Figures are from Chuck's F-15E guide, parts 3 to 6 and 11.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const NAME = { R: 'Right', L: 'Left' };
const busy = S => S.crank !== null || S.settle > 0;                    // the starter has an engine on its back
export const ready = S => S.jfs === 2 && !busy(S);
export const ess = S => S.power || S.jfs === 2;                         // the starter's own generator feeds the vital things
const anyRpm = S => Math.max(S.eng.L.n2, S.eng.R.n2);
const lampTest = S => S.power && S.sw.ltTest === 'on';
const rearTest = S => S.power && S.sw.wLtTest === 'on';
const fire = S => ess(S) && S.sw.fireTest === 'test';
const casOff = S => ['casYaw', 'casRoll', 'casPitch'].some(k => S.sw[k] !== 'on');

/* ---------------- what is alive ---------------- */
export const emd = S => S.power || S.jfs === 2 && anyRpm(S) >= 15;      // the engine monitor wakes up at 15 %
export const two = (S, k, by = 1) => ['L', 'R'].map(e => String(Math.round(S.eng[e][k] / by) * by).padStart(4, '\u2007')).join('  ');
export const nozzle = S => ['L', 'R'].map(e => String(!S.eng[e].lit ? 0 : S.eng[e].ab ? 85 : Math.round(Math.max(8, 80 - (S.eng[e].n2 - 60) * 1.95))).padStart(4, '\u2007')).join('  ');
export const hudOn = S => S.power && S.sw.hudPwr !== 'off';
const PWR = { L: 'mpdLPwr', R: 'mpdRPwr', C: 'mpcdPwr', wA: 'wPwrA', wB: 'wPwrB', wC: 'wPwrC', wD: 'wPwrD' };
export const shown = (S, D) => S.power && S.sw[PWR[D]] === 'on';

/* ---------------- the displays ----------------
   Twenty keys round each: l1-l5 and r1-r5 from the top, t1-t5 and b1-b5 from the left.
   GO says which key leads where. The lowest key on the right always goes back one page. */
const GO = {
  menu: { l1: 'adi', l2: 'armt', l3: 'hsi', l5: 'tsd', r1: 'aardr', r3: 'tews', r4: 'tpod', t3: 'eng', t4: 'hud' },
  armt: { l2: 'aacmbt', b2: 'agload', b3: 'aaload', r5: 'menu' },
  aaload: { b3: 'agload', r5: 'armt' },
  agload: { b3: 'aaload', r5: 'armt' },
  aacmbt: { r5: 'armt' },
};
const goes = (D, page) => Object.entries(GO[page] || { r5: 'menu' }).filter(([, to]) => to !== 'agload' || D === 'L');
/* The next key to press on the way to a page. */
export function via(S, D, page) {
  const from = S.pg[D], seen = new Set([from]);
  let front = goes(D, from).map(([k, to]) => [k, to]);
  while (front.length) {
    const hit = front.find(([, to]) => to === page);
    if (hit) return `${D}_${hit[0]}`;
    front = front.filter(([, to]) => !seen.has(to) && seen.add(to)).flatMap(([k, to]) => goes(D, to).map(([, t]) => [k, t]));
  }
  return false;
}
/* Telling the jet about its bombs. The second page of types holds both that are wanted. */
const TYPES = 1, KEY = { mk82ar: 'L_r3', mk84: 'L_l3' }, STATION = { s2: 'L_t1', lc: 'L_t2', s5: 'L_t3', rc: 'L_t4', s8: 'L_t5' }, CARRIES = { s2: 'mk84', s5: 'mk84', s8: 'mk84', lc: 'mk82ar', rc: 'mk82ar' };
export const agPage = S => S.ag.page === TYPES ? 'ag' + Object.keys(STATION).map(k => +S.ag[k]).join('') + (S.ag.type || 'none') : 'agTypes' + S.ag.page;
export const picked = (S, type) => S.pg.L === 'agload' && S.ag.type === type;
export const loaded = (S, ...st) => st.every(k => S.ag[k]);
export function load(S, type, ...st) {
  if (S.pg.L !== 'agload') return via(S, 'L', 'agload');
  if (S.ag.page !== TYPES) return 'L_b5';
  if (S.ag.type !== type) return KEY[type];
  const next = st.find(k => !S.ag[k]);
  return next ? STATION[next] : false;
}
function key(sim, D, k) {
  const S = sim.S, page = S.pg[D];
  if (!shown(S, D)) return;
  const to = (GO[page] || { r5: 'menu' })[k];
  if (to === 'agload' && D !== 'L') { sim.emit('Bombs are entered on the pilot\u2019s left display in this trainer.', 'warn'); return; }
  if (to) { S.pg[D] = to; return; }
  if (page !== 'agload') { if (page === 'menu') sim.emit('That page is not drawn in this trainer.', 'warn'); return; }
  const id = `${D}_${k}`;
  if (k === 'b5') { S.ag.page = (S.ag.page + 1) % 3; return; }
  if (S.ag.page !== TYPES) return;
  const type = Object.keys(KEY).find(t => KEY[t] === id), st = Object.keys(STATION).find(s => STATION[s] === id);
  if (type) S.ag.type = type;
  if (st && S.ag.type) {
    if (CARRIES[st] === S.ag.type) S.ag[st] = true;
    else sim.emit('The worksheet has something else on that station.', 'warn');
  }
}
const keys = {};
for (const D of Object.keys(PWR)) for (const side of 'ltrb') for (let n = 1; n <= 5; n++)
  keys[`${D}_${side}${n}`] = (sim, to) => { if (to === 'in') key(sim, D, side + n); };

/* ---------------- the upfront controls ---------------- */
const wide = (a, b) => a.padEnd(12, '\u2007') + b.padStart(12, '\u2007');
const clock = S => new Date((11 * 3600 + S.t) * 1000).toISOString().slice(11, 19);
const LINES = {
  menu: S => [wide('LAW 250\u2019', 'STR 1A'), wide('TCN OFF', 'A/P OFF'), wide(S.sw.iffMaster === 'norm' ? 'IFF 4B' : 'IFF ' + S.sw.iffMaster.toUpperCase(), 'AAI/EID'), wide('TF ' + S.sw.tfRdr.toUpperCase(), 'N-F ' + S.sw.navFlir.toUpperCase())],
  menu2: () => [wide('PP', 'TIME'), wide('PPKS', 'MAG VAR'), wide('LAW', 'LASER'), wide('BUTTER', 'COMM')],
  data: S => [wide('OFF/OFF', 'STR 1A'), wide('ETA OFF', 'R ' + (S.sw.rdrAlt === 'off' ? 'OFF' : Math.round(S.air.alt) + '\u2019') + (S.ralt ? '*' : '')), wide('T ' + Math.round(S.air.tas), clock(S)), wide('G ' + Math.round(S.air.tas), 'WIND 000/000')],
  pp: S => [wide('PP-INS', S.sw.ins === 'store' ? 'SH' : 'GC'), wide('N 37\u00b000.341', 'LAT'), wide('E 035\u00b026.383', 'LONG'), wide('MV E004.5', S.tm.align.ok ? 'OK' : '')],
};
export const ufc = (S, i) => i < 4 ? LINES[S.ufc](S)[i]
  : i === 4 ? wide((S.sw.radio1 === 'on' ? '*' : '\u2007') + 'U261.000', 'U133.000' + (S.sw.radio2 === 'on' ? '*' : '\u2007')) : wide('G', 'GV');
export const ufcOn = S => S.power && S.sw.ufcPwr !== 'min';
export const wUfcOn = S => S.power && S.sw.wUfcPwr !== 'min';
const ufcKey = (sim, k) => {
  const S = sim.S;
  if (k === 'data') S.ufc = 'data';
  else if (k === 'menu') S.ufc = S.ufc === 'menu' ? 'menu2' : 'menu';
  else if (k === 'l1' && S.ufc === 'menu2') S.ufc = 'pp';
  else if (k === 'r2' && S.ufc === 'data') S.ralt = true;
  else if (S.ufc === 'pp' && (k === 'l2' || k === 'l3')) sim.emit('It already agrees with the worksheet: nothing to enter.', 'good');
};
const ufcKeys = {};
for (const p of ['u', 'wu']) for (const k of ['data', 'menu', 'l1', 'l2', 'l3', 'r2'])
  ufcKeys[p + k[0].toUpperCase() + k.slice(1)] = (sim, to) => { if (to === 'in') ufcKey(sim, k); };

/* ---------------- alignment, as the HUD tells it ---------------- */
const hushed = S => S.tm.align.need / 4;                               // NO TAXI for a minute out of four
export const counting = S => S.tm.align.t >= hushed(S);
export const insWords = S => {
  if (S.sw.ins === 'off') return '';
  if (S.sw.ins === 'nav') return S.tm.align.ok ? 'NAV' : 'NAV NOT ALIGNED';
  const m = S.tm.align, tag = S.sw.ins === 'store' ? 'SH' : 'GC';
  return tag + ' ' + (m.ok ? 'OK' : m.t < hushed(S) ? 'NO TAXI' : (15.9 * (m.need - m.t) / (m.need - hushed(S))).toFixed(1));
};

/* ---------------- the missile ---------------- */
const armed = S => S.sw.masterArm === 'arm';
const locked = S => !!(S.bogey && S.bogey.lock);
export const mrm = S => (S.mm === 'aa' && armed(S) && S.sw.wpnSel === 'mrm' ? 'RDY' : 'STBY') + ' 120V';
export const shoot = S => S.mm === 'aa' && armed(S) && S.sw.wpnSel === 'mrm' && locked(S) && S.bogey.rng <= 18;
export const hudWords = S => {
  if (S.mm === 'aa') return `A${4 - S.shots}V` + (locked(S) ? `  R ${S.bogey.rng.toFixed(1)}  H` : '') + (shoot(S) ? '  \u2736' : '') + (armed(S) ? '' : '  SAFE');
  return [{ ag: 'A/G', inst: 'INST' }[S.mm], insWords(S), S.ralt && S.sw.rdrAlt !== 'off' ? 'R ' + Math.round(S.air.alt - S.air.ground) : ''].filter(Boolean).join('  ');
};
export const radar = S => S.sw.radarPwr === 'on' ? S.bogey ? locked(S) ? 'H 578  ' + S.bogey.rng.toFixed(0) + ' NM' : 'RWS  ' + S.bogey.rng.toFixed(0) + ' NM' : 'RWS' : S.sw.radarPwr === 'stby' ? 'STBY' : 'OFF';

/* ---------------- fuel ---------------- */
const CFT = 9800;                                                      // in the two conformal tanks together
export const internal = S => S.sw.fuelSel === 'bit' ? 6000 : S.fuel - S.cft;
export const total = S => S.sw.fuelSel === 'bit' ? 6000 : Math.round(S.fuel / 100) * 100;
export const counter = (S, side) => {
  const i = S.fuel - S.cft, v = { bit: 600, feed: Math.min(1500, i / 2), intlwng: i * .21, tank1: side ? 0 : i * .26, extwng: 0, extctr: 0, conf: S.cft / 2 }[S.sw.fuelSel];
  return String(Math.round(v / 100) * 100).padStart(4, '0');
};

/* ---------------- the start ----------------
   What has to be put right before this engine can turn, if anything. */
export function spin(S) { return S.jfs ? false : S.sw.jfsSw !== 'on' ? 'jfsSw' : 'jfsHandle'; }
export function crankFix(S, k) {
  if (S.eng[k].lit || S.crank === k) return false;
  return S.sw['engMaster' + k] !== 'on' ? 'engMaster' + k : spin(S) || 'lift' + k;
}
function lift(sim, k) {
  const S = sim.S;
  if (S.eng[k].lit) return;
  if (S.sw['engMaster' + k] !== 'on') sim.emit(NAME[k] + ' engine master switch is OFF: the clutch stays open.', 'warn');
  else if (!S.jfs) sim.emit('Nothing turns: the jet fuel starter is not running.', 'warn');
  else if (S.crank && S.crank !== k && S.eng[S.crank].lit) sim.emit('The starter is still busy with the other engine.', 'warn');
  else S.crank = k;
}
/* The other seat's half of the work, when you ask for it over the intercom. */
const PILOT = { mic: 'on', rollRatio: 'auto', rampL: 'auto', rampR: 'auto', casYaw: 'on', casRoll: 'on', casPitch: 'on', airCond: 'auto', airSource: 'both', oxySupply: 'on', genL: 'on', genR: 'on', engCtlL: 'on', engCtlR: 'on', engMasterL: 'on', engMasterR: 'on', jfsSw: 'on' };
function pilotStarts(sim) {
  const S = sim.S;
  for (const [id, v] of Object.entries(PILOT)) if (S.sw[id] !== v) sim.set(id, v);
  if (!S.jfs && !(S.eng.R.lit && S.eng.L.lit)) S.jfs = 1;
  for (const k of ['R', 'L']) {
    if (S.eng[k].gen) continue;
    if (ready(S) && !S.eng[k].lit) S.crank = k;
    if (S.eng[k].n2 >= 25.5 && S.sw['throttle' + k] === 'off') sim.set('throttle' + k, 'idle');
    return;
  }
  S.pilot = false; sim.set('canopy', 'locked');
  sim.emit('Pilot: both engines running, generators on.', 'good');
}
const heard = (sim, id, f) => { if (sim.S.sw[id] === 'off') sim.emit('No answer: the intercom MIC switch is OFF.', 'warn'); else f(sim.S); };

const engine = k => ({
  key: k,
  crank: S => S.crank === k && S.jfs === 2,
  fuel: S => S.sw['throttle' + k] !== 'off' && S.sw['engMaster' + k] === 'on',
  lever: S => ({ mid: .42, mil: 1, max: 1 })[S.sw['throttle' + k]] || 0,
  burner: S => S.sw['throttle' + k] === 'max' && S.sw['engCtl' + k] === 'on',
  motor: 26, lightMin: 20, spool: 13, idle: 72, mil: 97, toIdle: 27, genAt: 57,
  egt: [700, 480, 960, 1000], ff: [1800, 11000, 50000], oil: 30,
});

const CAUTIONS = ['lGen', 'rGen', 'engineC', 'hyd', 'fltContr', 'dspFlow', 'oxygen', 'fuelLow'];
export const sys = makeSystems({
  power: S => S.gen || S.gpu && S.sw.extPwr === 'norm',
  fuel: 22900,
  air: { units: true },
  engines: [engine('L'), engine('R')],
  genOn: (S, k) => S.sw['gen' + k] === 'on',
  timers: {
    align: { need: S => S.sw.ins === 'store' ? 40 : 240, run: S => S.power && ['gc', 'store'].includes(S.sw.ins), clear: S => S.sw.ins === 'off' },
    fire: { need: 2, run: fire, clear: S => !fire(S) },
    lamps: { need: 1, run: lampTest, clear: S => !lampTest(S) },
    wLamps: { need: 1, run: rearTest, clear: S => !rearTest(S) },
    active: { need: 14, run: S => S.shots > 0, clear: S => !S.shots },
  },
  align: 'align',
  hyd: { pc1: ['L', 3000], pc2: ['R', 3000] },
  springs: {
    jfsHandle: { to: 'in', after: 1.4 }, fireTest: { to: 'off', after: 5 }, ltTest: { to: 'off', after: 4 }, wLtTest: { to: 'off', after: 4 },
    casYaw: { to: 'on', after: .8, when: S => S.sw.casYaw === 'reset' }, casRoll: { to: 'on', after: .8, when: S => S.sw.casRoll === 'reset' }, casPitch: { to: 'on', after: .8, when: S => S.sw.casPitch === 'reset' },
    extPwr: { to: 'norm', after: .8, when: S => S.sw.extPwr === 'reset' },
    castle: { to: 'centre', after: 1.6 }, tdc: { to: 'centre', after: 2 }, autoAcq: { to: 'centre', after: 1.2 }, pitchTrim: { to: 'centre', after: 1.2 },
  },
  gear: S => S.sw.gearHandle === 'down',
  flaps: S => S.sw.flaps === 'down' ? 1 : 0,
  lamps: {
    fireAmad: S => lampTest(S) || fire(S),
    fireL: S => lampTest(S) || fire(S) && (S.power || anyRpm(S) > 5), fireR: S => lampTest(S) || fire(S) && (S.power || anyRpm(S) > 5),
    burnL: S => lampTest(S) || fire(S) && S.power, burnR: S => lampTest(S) || fire(S) && S.power,
    masterCaution: S => S.power && (S.mc || S.sw.ltTest === 'on' || S.sw.wLtTest === 'on'),
    emisLmt: lampTest, aiSam: lampTest, lowAlt: lampTest, tfFail: lampTest, laserArmed: S => lampTest(S) || S.power && S.sw.wLaser === 'arm', apOn: lampTest,
    canUnlkd: S => lampTest(S) || rearTest(S) || S.power && !(S.canopy === 0 && S.sw.canopy === 'locked'),
    shootLt: S => lampTest(S) || S.power && shoot(S),
    jfsReady: ready,
    toTrimLt: S => lampTest(S) || S.power && S.trim,
    gearN: S => S.power && (S.gear === 1 || S.sw.ltTest === 'on'), gearL: S => S.power && (S.gear === 1 || S.sw.ltTest === 'on'), gearR: S => S.power && (S.gear === 1 || S.sw.ltTest === 'on'),
    gearWarn: S => lampTest(S) || S.power && S.gear !== (S.sw.gearHandle === 'down' ? 1 : 0),
    flapMove: S => lampTest(S) || S.power && S.flaps > 0 && S.flaps < 1, flapDown: S => lampTest(S) || S.power && S.flaps === 1,
    lGen: S => lampTest(S) || S.power && !S.eng.L.gen, rGen: S => lampTest(S) || S.power && !S.eng.R.gen,
    engineC: S => lampTest(S) || S.power && (S.sw.engCtlL === 'off' || S.sw.engCtlR === 'off'),
    hyd: S => lampTest(S) || S.power && Math.min(S.hyd.pc1, S.hyd.pc2, S.util) < 1500,
    fltContr: S => lampTest(S) || S.power && casOff(S),
    dspFlow: S => lampTest(S) || S.power && (S.sw.airCond === 'off' || S.sw.airSource === 'off'),
    oxygen: S => lampTest(S) || S.power && S.sw.oxySupply === 'off',
    fuelLow: S => lampTest(S) || S.power && S.fuel < 1600,
    program: S => lampTest(S) || S.power && S.sw.wCmdMode === 'semi',
    minimum: lampTest, chaff: lampTest, flare: lampTest, emerBst: lampTest, bstMal: lampTest, nuclear: lampTest, avBit: lampTest, spare: lampTest,
    wMaster: S => rearTest(S) || S.power && armed(S),
    oxyBit: lampTest, iffReplyLt: lampTest,
    mAa: S => S.power && S.mm === 'aa', mAg: S => S.power && S.mm === 'ag', mNav: S => S.power && S.mm === 'nav', mInst: S => S.power && S.mm === 'inst',
  },
  warn: [...CAUTIONS, 'canUnlkd'],
  state: () => ({ jfs: 0, spoolT: 0, settle: 0, crank: null, gpu: false, util: 0, canopy: 1, mc: false, had: {}, trim: false, ralt: false, mm: 'nav', cft: CFT, pilot: false,
    pg: { L: 'menu', R: 'menu', C: 'menu', wA: 'menu', wB: 'menu', wC: 'menu', wD: 'menu' }, ag: { page: 0, type: null, s2: false, lc: false, s5: false, rc: false, s8: false },
    ufc: 'menu', bogey: null, acq: false, shots: 0 }),
  on: {
    ...keys, ...ufcKeys,
    jfsHandle(sim, to) {
      const S = sim.S;
      if (to !== 'pulled' || S.jfs) return;
      if (S.sw.jfsSw !== 'on') sim.emit('Nothing happens: the JFS switch on the ENGINE panel is OFF.', 'warn');
      else { S.jfs = 1; S.spoolT = 0; }
    },
    liftL(sim, to) { if (to === 'in') lift(sim, 'L'); }, liftR(sim, to) { if (to === 'in') lift(sim, 'R'); },
    fireTest(sim, to) { if (to === 'test' && ess(sim.S)) sim.emit(sim.S.power ? 'Voice warning: AMAD fire, engine fire left and right, burn through left and right.' : anyRpm(sim.S) > 5 ? 'Voice warning: AMAD fire, engine fire left, engine fire right.' : 'Voice warning: AMAD fire.', 'warn'); },
    masterCaution(sim, to) { if (to === 'in') sim.S.mc = false; }, wMasterCaution(sim, to) { if (to === 'in') sim.S.mc = false; },
    ins(sim, to) { if (to === 'gc' || to === 'store') sim.S.ufc = 'pp'; else if (to === 'nav' && sim.S.ufc === 'pp') sim.S.ufc = 'menu'; },
    toTrim(sim, to) { if (to === 'in' && sim.S.power) { sim.S.trim = true; sim.emit('Voice warning: yaw rate, yaw rate.', 'warn'); } },
    pitchTrim(sim, to) { if (to !== 'centre' && sim.S.air.ias > 60) sim.S.trim = false; },
    modeAa(sim, to) { if (to === 'in') { sim.S.mm = 'aa'; sim.S.bogey ||= { rng: 34, lock: false }; } }, modeAg(sim, to) { if (to === 'in') sim.S.mm = 'ag'; },
    modeNav(sim, to) { if (to === 'in') sim.S.mm = 'nav'; }, modeInst(sim, to) { if (to === 'in') sim.S.mm = 'inst'; },
    tdc(sim, to) {
      const S = sim.S;
      if (to === 'slew') S.acq = true;
      if (to === 'press' && S.acq && S.bogey && S.sw.radarPwr === 'on') { S.bogey.lock = true; sim.emit('Locked.', 'good'); }
    },
    autoAcq(sim, to) { if (to === 'press' && sim.S.bogey) sim.S.bogey.lock = false; },
    pickle(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (!armed(S)) sim.emit('Nothing leaves the jet: master arm is SAFE.', 'warn');
      else if (shoot(S) && S.shots < 4) { S.shots++; sim.emit('Fox three.', 'good'); }
      else sim.emit('No SHOOT light, no shot.', 'warn');
    },
  },
  tick(sim, dt, real) {
    const S = sim.S;
    /* the starter: 8 seconds to run up, then an engine at a time */
    if (S.jfs && S.sw.jfsSw !== 'on') { S.jfs = 0; S.crank = null; S.settle = 0; }
    if (S.jfs === 1) { S.spoolT += dt; if (S.spoolT >= 8) S.jfs = 2; } else S.spoolT = 0;
    if (S.crank && (S.eng[S.crank].n2 >= 54 || S.sw['engMaster' + S.crank] !== 'on' && !S.eng[S.crank].lit)) { S.settle = S.eng[S.crank].lit ? 3 : 0; S.crank = null; }
    if (S.settle > 0) { S.settle = Math.max(0, S.settle - dt); if (!S.settle && S.eng.L.lit && S.eng.R.lit) S.jfs = 0; }
    if (S.pilot) pilotStarts(sim);
    /* one pump on each engine for the utility system; the left one is set higher */
    const util = Math.max(S.eng.L.n2 > 40 ? 3000 : S.eng.L.n2 * 20, S.eng.R.n2 > 40 ? 2775 : S.eng.R.n2 * 20);
    S.util += Math.max(-1400 * dt, Math.min(1400 * dt, util - S.util));
    /* the canopy follows its handle, unless that is at HOLD */
    if (S.sw.canopy !== 'hold') S.canopy = S.sw.canopy === 'up' ? Math.min(1, S.canopy + dt / 8) : Math.max(0, S.canopy - dt / 8);
    /* fuel comes out of the conformal tanks first, unless they are told to stop */
    if (S.sw.confTank !== 'stoptrans') S.cft = Math.min(S.cft, Math.max(0, S.fuel - (22900 - CFT)));
    S.cft = Math.min(S.cft, S.fuel);
    /* a new caution lights the master caution, and it stays until somebody presses it */
    for (const id of CAUTIONS) { const on = S.caution[id] && S.sw.ltTest !== 'on'; if (on && !S.had[id] && real > 0) S.mc = true; S.had[id] = on; }
    if (S.bogey) S.bogey.rng = Math.max(6, S.bogey.rng - dt * (S.bogey.lock ? .3 : .04));
  },
  radio: {
    chocksOut(sim) { heard(sim, 'mic', S => { S.chocks = false; sim.emit('Ground crew: chocks removed.', 'good'); }); },
    chocksIn(sim) { heard(sim, 'mic', S => { S.chocks = true; sim.emit('Ground crew: chocks in place.', 'good'); }); },
    gpuOn(sim) { heard(sim, 'mic', S => { S.gpu = true; sim.emit('Ground crew: ground power connected. Set the external power switch to NORM.', 'good'); }); },
    gpuOff(sim) { heard(sim, 'mic', S => { S.gpu = false; sim.emit('Ground crew: ground power disconnected.', 'good'); }); },
    refill(sim) { heard(sim, 'mic', () => sim.emit('Ground crew: both starter bottles are full.', 'good')); },
    pilotStart(sim) { heard(sim, 'wMic', S => { if (S.eng.L.gen && S.eng.R.gen) sim.emit('Pilot: both engines are running.', 'good'); else if (!S.pilot) { S.pilot = true; sim.emit('Pilot: starting the right engine first.', 'good'); } }); },
    rearOff(sim) { heard(sim, 'mic', S => {
      for (const [id, v] of Object.entries({ wTgtFlir: 'off', wLaser: 'safe', wIcs: 'off', wRwr: 'off', wEwws: 'off', wCmdMode: 'off', wPwrA: 'off', wPwrB: 'off', wPwrC: 'off', wPwrD: 'off', wUfcPwr: 'min', wStbyAdi: 'caged', wSeatArm: 'safe' })) if (S.sw[id] !== v) sim.set(id, v);
      sim.emit('WSO: pod, jammer, warning receiver and dispenser are off. Seat is safe.', 'good');
    }); },
  },
  ready(sim, kind) {
    const S = sim.S;
    Object.assign(S, { util: 3000, canopy: 0, trim: false });
    Object.assign(S.pg, kind === 'flight' ? { C: 'tsd' } : { L: 'aardr', R: 'tews', C: 'tsd' }, { wA: 'tsd', wB: 'tpod', wC: 'hsi', wD: 'adi' });
    for (const k of Object.keys(STATION)) S.ag[k] = true;
    if (kind === 'flight') { S.mm = 'ag'; S.fuel = S.air.alt < 5000 ? 4800 : 16500; }
  },
  running: {
    seatArm: 'armed', wSeatArm: 'armed', mic: 'on', wMic: 'on', throttleL: 'idle', throttleR: 'idle', rollRatio: 'auto', rampL: 'auto', rampR: 'auto', casYaw: 'on', casRoll: 'on', casPitch: 'on', antiSkid: 'norm', confTank: 'norm',
    airCond: 'auto', airSource: 'both', oxySupply: 'on', oxyDilute: 'norm', genL: 'on', genR: 'on', engCtlL: 'on', engCtlR: 'on', engMasterL: 'on', engMasterR: 'on', jfsSw: 'on', canopy: 'locked',
    mpdLPwr: 'on', mpdRPwr: 'on', mpcdPwr: 'on', hudPwr: 'brt', hudMode: 'auto', ufcPwr: 'brt', radio1: 'on', radio2: 'on', vol1: 'up', vol2: 'up', antiCol: 'on', posLt: 'p3', formLt: 'p3', tailFlood: 'brt',
    tfRdr: 'stby', navFlir: 'stby', rdrAlt: 'on', radarPwr: 'stby', ins: 'nav', jtids: 'norm', iffMaster: 'norm', iffAnt: 'both', iffReply: 'audio', stbyAdi: 'uncaged', fuelSel: 'conf', bingo: 'b3000', gearHandle: 'down',
    wOxySupply: 'on', wOxyDilute: 'norm', wPwrA: 'on', wPwrB: 'on', wPwrC: 'on', wPwrD: 'on', wUfcPwr: 'brt', wTgtFlir: 'stby', wRwrIcs: 'combat', wIcsMode: 'auto', wIcs: 'on', wRwr: 'on', wEwws: 'on', wCmdSel: 'both', wCmdMode: 'stby', wStbyAdi: 'uncaged', wCmdValve: 'aft',
  },
  flight: { gearHandle: 'up', throttleL: 'mid', throttleR: 'mid', radarPwr: 'on', pitotHeat: 'on', wCmdMode: 'semi', confTank: 'norm' },
});
