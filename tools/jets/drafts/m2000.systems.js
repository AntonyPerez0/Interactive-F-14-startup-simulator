/* ============================================================
   MIRAGE 2000C · SYSTEMS
   What each switch does. The battery wakes the caution panel, an
   electric pump gives hydraulics before the engine can, and the M53 is
   turned by a small starter that burns the jet's own fuel. From 10 % it
   takes fuel itself, at 60 % the alternators come on line, and the inertial
   unit needs eight minutes after that. Figures are from Chuck's Mirage
   2000C guide, parts 3 to 9. Speeds are kt, heights ft, fuel kg.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const INSIDE = 3165, LOAD = 4155;                     // kg: the jet's own tanks, and with the tanks under the wings
const E = S => S.eng.E;
const blink = (S, hz = 1.5) => Math.floor(S.t * hz * 2) % 2 === 0;
const onGround = S => S.air.alt - S.air.ground < 3;
const running = S => E(S).lit && E(S).n2 >= 60;
const aligning = S => S.sw.insMode === 'aln' || S.sw.insMode === 'alcm';
const quick = S => S.sw.insMode === 'alcm';
const COARSE = 240;                                   // s: class 4, half of a full alignment

/* ---------------- the inertial unit and its keypad ---------------- */
/* the platform holds a heading and a horizon once the rough part is behind it */
export const platform = S => S.power && S.sw.insMode !== 'ar' && (S.tm.align.ok || S.tm.align.t >= COARSE);
export const insClass = S => { const a = S.tm.align; return a.ok ? 1 : quick(S) || a.t < COARSE ? 4 : a.t < 320 ? 3 : a.t < 400 ? 2 : 1; };
const left = S => { const a = S.tm.align; return a.ok ? 0 : Math.ceil(a.need - a.t); };
export const insLeft = S => S.tm.align.ok ? 0 : Math.ceil(100 - 100 * S.tm.align.t / S.tm.align.need);
const phaseLeft = S => { const a = S.tm.align; return a.ok ? 0 : quick(S) ? left(S) : Math.ceil([240, 320, 400, 480].find(t => a.t < t) - a.t); };

const HOME = { lat: 'N 42.52.1', lon: 'E 041.07.4', ft: '+00049', m: '+00015' };
const typed = (S, whole) => whole.slice(0, Math.max(1, Math.min(whole.length, Math.floor((S.t - S.pcn.since) * 6) + 1)));
export function pcnLeft(S) {
  const p = S.pcn, w = S.sw.pcnParam;
  if (S.sw.insOp === 'sts') return S.sw.insMode === 'ar' ? '' : S.tm.align.t || S.tm.align.ok ? `${insClass(S)}   ${phaseLeft(S)}` : '4   --';
  if (w === 'lg') return p.field === 'lat' ? p.sign ? typed(S, HOME.lat) : 'N/S ?' : p.lat || p.wp === '00' ? HOME.lat : '--.--.-';
  if (w === 'alt') return p.alt || p.wp === '00' ? HOME.ft : '------';
  return '-----';
}
export function pcnRight(S) {
  const p = S.pcn, w = S.sw.pcnParam;
  if (S.sw.insOp === 'sts') return S.sw.insMode === 'ar' ? '' : `${insLeft(S)}`;
  if (w === 'lg') return p.field === 'lon' ? p.sign ? typed(S, HOME.lon) : 'E/W ?' : p.lon || p.wp === '00' ? HOME.lon : '---.--.-';
  if (w === 'alt') return p.field === 'alt' ? p.sign ? typed(S, HOME.m) : '+/- ?' : p.alt || p.wp === '00' ? HOME.m : '------';
  return '-----';
}
export const pcnPrep = S => S.pcn.prep ? (S.pcn.wp + '--').slice(0, 2) : S.pcn.wp || '01';

/* One key of the PCN. After PREP the figures are a waypoint number. Otherwise 1 or 3 opens the left
   or the right window, and the next key is the sign: 2 north, 8 south, 6 east, 4 west, 3 plus. */
function key(sim, k) {
  const S = sim.S, p = S.pcn, w = S.sw.pcnParam;
  if (!S.power) return;
  if (p.prep) { p.wp += k; if (p.wp.length > 1) p.prep = false; return; }
  if (w === 'lg') {
    if (k === '1' || k === '3') { p.field = k === '1' ? 'lat' : 'lon'; p.sign = false; }
    else if (p.field === 'lat' && (k === '2' || k === '8') || p.field === 'lon' && (k === '6' || k === '4')) { p.sign = true; p.since = S.t; }
  } else if (w === 'alt') {
    if (p.field !== 'alt') { if (k === '1' || k === '3') { p.field = 'alt'; p.sign = false; } }
    else if (k === '3' || k === '1') { p.sign = true; p.since = S.t; }
  }
}
const digits = Object.fromEntries('0123456789'.split('').map(k => ['k' + k, (sim, to) => { if (to === 'in') key(sim, k); }]));

/* ---------------- radar and the missile ---------------- */
export const radarOn = S => S.power && S.sw.radarPower !== 'off';
export const emitting = S => radarOn(S) && S.sw.radarPower === 'em' && S.tm.radar.ok;
export const radarWord = S => !radarOn(S) ? 'A' : !S.tm.radar.ok ? blink(S) ? 'P' : ' ' : S.sw.radarPower === 'pch' ? 'P' : S.sw.radarPower === 'sil' ? 'SIL' : 'EM';
export const vtbPage = S => S.bogey ? S.bogey.lock ? 'lock' : 'search' : emitting(S) ? 'search' : 'nav';
const armed530 = S => S.sw.masterArm === 'arme' && S.sw.pca530 === 'on' && S.sw.cnm === 'neutral';
/* the rings and TIR in the sight. A Super 530D reaches about 10 nm down low and 23 up high */
export const reach = S => 10 + 13 * Math.min(1, S.air.alt / 40000);
export const cue = S => { const b = S.bogey; return !b || !b.lock || !armed530(S) ? '' : S.impact !== null ? 'T ' + Math.ceil(S.impact) : b.rng <= reach(S) * .7 ? 'TIR' : b.rng <= reach(S) ? 'O O' : 'O'; };
export const hudWord = S => S.shots && S.hit ? 'HIT' : cue(S) || (S.sw.masterArm === 'arme' && S.sw.pca530 === 'on' ? '530' : S.sw.pcaApp === 'on' ? 'APP' :
  S.sw.hudAlt === 'h' && S.sw.radAltPower === 'on' && S.air.alt < 5000 ? 'H ' + Math.round((S.air.alt - S.air.ground) / 10) * 10 : '');

/* ---------------- fuel ---------------- */
export const inside = S => Math.min(INSIDE, S.fuel);  // the tanks under the wings empty first

const paTest = S => S.power && S.sw.paTest === 'on', cdve = S => S.power && S.sw.cdveTest !== 'off';
const pressure = S => S.hyd.one > 195 && S.hyd.two > 195;
const lampTest = S => S.power && S.sw.lampTest === 'in';
const LAMPS = {
  batt: S => S.sw.battSw === 'off',
  tr: S => !(S.gen && S.sw.trSw === 'on'),
  alt1: S => !(running(S) && S.sw.alt1 === 'on'),
  alt2: S => !(running(S) && S.sw.alt2 === 'on'),
  huile: S => E(S).oil < 15,
  t7: S => E(S).egt > 950,
  calc: () => false,
  souris: S => S.sw.souris !== 'auto',
  pelle: S => S.sw.pelles !== 'auto',
  bp: S => S.sw.pumpL === 'off' && S.sw.pumpR === 'off',
  bpG: S => S.sw.pumpL === 'off',
  bpD: S => S.sw.pumpR === 'off',
  transf: () => false,
  niveau: S => S.fuel < 500,
  hyd1: S => S.hyd.one < 195,
  hyd2: S => S.hyd.two < 195,
  hydS: S => S.reserve < 140,
  ep: S => S.sw.epSw === 'on',
  bingo: S => S.fuel < +S.sw.bingoSel,
  pcab: S => S.sw.canopy !== 'closed' || S.sw.canopyLock !== 'locked',
  temp: () => false, regO2: () => false, o2: () => false, o2ha: () => false,
  anemo: S => S.sw.pitotHeat === 'off',
  cc: S => running(S) && S.sw.trSw === 'off',
  dsv: () => false, condit: () => false,
  conf: S => S.sw.gLimiter !== 'aa',
  pa: paTest,
  man: () => false, dom: () => false,
  becs: S => S.sw.becs !== 'auto',
  usel: () => false, alpha: () => false,
  gain: S => S.sw.fbwGain === 'gain',
  rpm: S => E(S).lit && E(S).n2 > 105,
  decol: S => onGround(S) && (S.trim || S.hyd.one < 195),
  park: S => S.sw.parkBrake === 'up',
};
/* what brings the PANNE light on with it: not the ones that only say a thing is switched on */
const TROUBLE = Object.keys(LAMPS).filter(k => !['ep', 'park', 'pa'].includes(k));

export const sys = makeSystems({
  power: S => S.sw.battSw === 'on' || S.gen,
  fuel: LOAD,
  engines: [{
    key: 'E',
    crank: S => S.on.start,
    fuel: S => S.sw.throttle !== 'stop' && S.sw.coupeFeu === 'open' && (S.sw.pumpL === 'on' || S.sw.pumpR === 'on'),
    spark: S => S.sw.ignSel !== 'vent',
    lever: S => ({ mid: .55, mil: 1, ab: 1 })[S.sw.throttle] || 0,
    burner: S => S.sw.throttle === 'ab',
    motor: 24, lightMin: 10, spool: 16, idle: 66, mil: 100, toIdle: 30, genAt: 60,
    egt: [610, 430, 870, 900], ff: [600, 5800, 20000], oil: 40,
  }],
  genOn: S => S.sw.alt1 === 'on' || S.sw.alt2 === 'on',
  latch: {
    /* what the starter needs. It lets go by itself once the engine runs on its own */
    start: { on: S => S.sw.starterBtn === 'in' && S.power && !E(S).lit && S.sw.starterPump === 'on' && S.sw.starterCover === 'open' && S.sw.throttle === 'stop',
      off: S => !S.power || S.sw.starterPump === 'off' || E(S).n2 >= 45 },
  },
  timers: {
    align: { need: S => S.sw.insMode === 'alcm' ? 90 : 480, run: S => S.gen && aligning(S) && S.pcn.val, clear: S => S.sw.insMode === 'ar' },
    radar: { need: 180, run: S => S.gen && radarOn(S), clear: S => S.sw.radarPower === 'off' },
    d2m: { need: 45, run: S => S.power && S.sw.mlwsSw === 'on', clear: S => S.sw.mlwsSw !== 'on' },
    s530: { need: 30, run: S => S.gen },
    /* cold fluid fails the tests: the stick has to have been stirred */
    pa: { need: 12, run: S => paTest(S) && S.wiped && pressure(S), clear: S => S.sw.paTest === 'off' },
    cdve: { need: S => S.sw.cdveTest === 'long' ? 40 : 14, run: S => cdve(S) && S.wiped && pressure(S), clear: S => S.sw.cdveTest === 'off' },
  },
  align: 'align',
  hyd: { one: ['E', 280], two: ['E', 280] },
  springs: {
    affDetot: { to: 'centre', after: .7, when: S => !S.power || S.sw.affDetot !== 'plus' || S.detot >= S.fuel - 1 },
    cmdSwitch: { to: 'centre', after: 1.2 }, stickMove: { to: 'centre', after: 2.5 }, seatAdj: { to: 'centre', after: 1.2 },
  },
  gear: S => S.sw.gearLever === 'down' || onGround(S),
  gearTime: 6,
  lamps: {
    ...Object.fromEntries(Object.entries(LAMPS).map(([k, f]) => [k, S => S.power && (lampTest(S) || !!f(S))])),
    demar: S => S.power && (lampTest(S) || S.on.start),
    pc: S => S.power && (lampTest(S) || E(S).ab),
    fire: lampTest, firePc: lampTest,
    dirav: S => S.power && (lampTest(S) || S.sw.dirav === 'on' && onGround(S)),
    brakeA: S => S.power && (lampTest(S) || S.sw.airbrake === 'out'), brakeF: S => S.power && (lampTest(S) || S.sw.airbrake === 'out'),
    frein: S => S.power && (lampTest(S) || S.sw.wheelBrakes === 'held' && S.gear === 1),
    spad: S => S.power && (lampTest(S) || S.sw.antiSkid === 'off'), crosse: lampTest,
    gearDown: S => S.power && (lampTest(S) || S.gear === 1), gearMove: S => S.power && (lampTest(S) || S.gear !== 1 && S.gear !== 0),
    /* the inertial unit's own two captions */
    aln: S => S.power && !S.tm.align.ok && (quick(S) ? S.pcn.val || blink(S) : S.sw.insMode === 'aln' && S.pcn.val && S.tm.align.t < COARSE && blink(S)),
    pret: S => S.power && S.sw.insMode !== 'ar' && aligning(S) && (S.tm.align.ok ? !quick(S) || blink(S) : S.sw.insMode === 'aln' && S.tm.align.t >= COARSE && blink(S)),
    val: S => S.power && aligning(S) && !S.pcn.val,
    /* the test panel far back on the left */
    testRed: S => lampTest(S) || paTest(S) && !S.tm.pa.ok || cdve(S) && !S.tm.cdve.ok,
    testGreen: S => lampTest(S) || paTest(S) && (S.tm.pa.ok || S.tm.pa.t > 0) || cdve(S) && S.tm.cdve.ok,
    /* under the warning receiver */
    ewV: S => S.power && S.sw.ewMode === 'vei', ewBr: S => S.power && S.sw.jammerSw !== 'off', ewDa: S => S.power && S.sw.rwrSw !== 'off',
    ewD2m: S => S.power && S.sw.mlwsSw !== 'off' && (S.tm.d2m.ok || blink(S)), ewLl: S => S.power && S.sw.decoyMode !== 'off',
    ready530: S => S.power && S.gen && (S.tm.s530.ok || blink(S)),
  },
  warn: TROUBLE,
  master: { on: TROUBLE, reset: 'panne' },
  state: () => ({
    reserve: 0, detot: INSIDE, trim: 0, noseUp: false, wiped: false,
    pcn: { prep: false, wp: '', field: '', sign: false, since: 0, lat: false, lon: false, alt: false, val: false },
    bogey: null, iff: false, shots: 0, impact: null, hit: false,
  }),
  on: {
    ...digits,
    battSw(sim, to) { if (to === 'on' && sim.S.sw.avSon === 'on') sim.emit('A warning tone starts.', 'warn'); },
    avSon(sim, to) { if (to === 'on' && sim.S.caution.masterCaution) sim.emit('The warning tone starts. PANNE stops it.', 'warn'); },
    /* the button beside the slot lets the throttle drop behind idle */
    cutoffBtn(sim, to) { if (to === 'in') sim.set('throttle', 'stop'); },
    /* the open cover lies across the starter pump switch and holds it on */
    starterCover(sim, to) { if (to === 'open') sim.set('starterPump', 'on'); },
    starterBtn(sim, to) {
      const S = sim.S;
      if (to !== 'in' || E(S).lit || S.on.start) return;
      const no = !S.power ? 'BATT is off' : S.sw.starterCover !== 'open' ? 'its cover is shut' : S.sw.starterPump === 'off' ? 'the starter pump is off' : S.sw.throttle !== 'stop' ? 'the throttle is not at STOP' : '';
      if (no) sim.emit('The starter does not turn: ' + no + '.', 'warn');
    },
    stickMove(sim, to) { if (to !== 'centre' && pressure(sim.S)) sim.S.wiped = true; },
    pcnPrepBtn(sim, to) { if (to === 'in') Object.assign(sim.S.pcn, { prep: true, wp: '', field: '', sign: false }); },
    pcnEff(sim, to) { if (to === 'in') Object.assign(sim.S.pcn, { prep: false, field: '', sign: false }); },
    pcnIns(sim, to) {
      const p = sim.S.pcn;
      if (to !== 'in' || !p.field || !p.sign) return;
      p[p.field] = true; p.field = ''; p.sign = false;
    },
    pcnVal(sim, to) {
      const S = sim.S, p = S.pcn;
      if (to !== 'in' || !aligning(S)) return;
      if (!quick(S) && !(p.lat && p.lon && p.alt)) sim.emit('Part of the position was never typed in: the old one is used.', 'warn');
      p.val = true;
    },
    apDisc(sim, to) { if (to === 'in') { sim.S.trim = 0; } },
    chuteLever(sim, to) { if (to === 'aft') sim.emit(sim.S.air.ias > 40 ? 'The drag chute is out.' : 'The drag chute drops out behind the jet.', 'warn'); },
    tdc(sim, to) { const b = sim.S.bogey; if (to === 'in' && b && emitting(sim.S)) b.lock = true; },
    cmdSwitch(sim, to) {
      const S = sim.S;
      if (to !== 'pressed' || !S.bogey || !S.bogey.lock) return;
      S.bogey.lock = false;
      if (S.impact !== null) { S.impact = null; sim.emit('You let go of him: the missile has nothing left to follow.', 'warn'); }
    },
    iffButton(sim, to) { if (to === 'in' && sim.S.sw.iffPower !== 'off' && sim.S.bogey) sim.S.iff = true; },
    trigger(sim, to) {
      const S = sim.S, c = cue(S);
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'arme') return sim.emit('Nothing leaves the rail: MASTER ARM is down.', 'warn');
      if (!armed530(S)) return sim.emit('530 is not selected.', 'warn');
      if (c !== 'TIR') return sim.emit(c ? 'The jet waits: he is not close enough yet.' : 'There is no locked target.', 'warn');
      S.shots++; S.impact = Math.max(8, S.bogey.rng * 1.6); sim.emit('Super 530D away.', 'good');
    },
  },
  tick(sim, dt) {
    const S = sim.S, a = S.air, b = S.bogey;
    const to = S.power && S.sw.epSw === 'on' ? 280 : 0;
    S.reserve += Math.max(-60 * dt, Math.min(110 * dt, to - S.reserve));
    S.detot = Math.max(0, S.detot - E(S).ff / 3600 * dt);
    if (S.power && S.sw.affDetot === 'plus') S.detot = Math.min(Math.max(S.detot, S.fuel), S.detot + 380 * dt);
    if (S.power && S.sw.affDetot === 'minus') S.detot = Math.max(0, S.detot - 380 * dt);
    if (S.sw.insMode === 'ar') S.pcn.val = false;
    /* the nose comes down after a landing with the approach trim still in */
    const up = a.pitch > 5;
    if (S.noseUp && a.pitch < 2 && onGround(S) && S.sw.gearLever === 'down') { S.trim = 1; S.noseUp = false; }
    else if (up) S.noseUp = true;
    if (!onGround(S) && a.alt - a.ground > 60) S.trim = 0;
    if (!b && emitting(S) && a.alt > 8000 && !S.hit) S.bogey = { rng: 34, lock: false };
    if (b) b.rng = Math.max(4, b.rng - dt * (b.lock ? .24 : .04));
    if (S.impact !== null && (S.impact -= dt) <= 0) { S.impact = null; S.hit = true; S.bogey = null; sim.emit('Hit.', 'good'); }
  },
  ready(sim, kind) {
    const S = sim.S;
    S.detot = S.fuel; S.reserve = 280; S.wiped = true; S.trim = 0;
    Object.assign(S.pcn, { wp: '20', lat: true, lon: true, alt: true, val: true });
  },
  radio: {
    chocksOut(sim) {
      const S = sim.S;
      if (S.sw.canopy === 'closed') { sim.emit('He cannot hear you through a closed canopy.', 'warn'); return; }
      S.chocks = false; sim.emit('Chocks are clear.', 'good');
    },
  },
  running: {
    fbwGain: 'norm', gLimiter: 'aa', spinSw: 'norm', pelles: 'auto', souris: 'auto', becs: 'auto', vuhfMode: 'ff', uhfMode: 'm', chuteLever: 'forward',
    throttle: 'idle', parkBrake: 'down', bingoSel: '1200', canopy: 'closed', canopyLock: 'locked', canopyRest: 'folded',
    battSw: 'on', trSw: 'on', alt1: 'on', alt2: 'on', avSon: 'on', epSw: 'on', ignSel: 'g', coupeFeu: 'open', pumpL: 'on', pumpR: 'on', starterPump: 'on', starterCover: 'open',
    insMode: 'nav', insOp: 'n', pcnParam: 'alt', hudPower: 'on', vtbPower: 'on', radarPower: 'sil', radAltPower: 'on', hudAlt: 'h', hsiMode: 'nav',
    ewMode: 'vei', jammerSw: 'on', rwrSw: 'on', mlwsSw: 'on', decoyMode: 'sa', decoyProg: 'p1', paTest: 'off', cdveTest: 'off',
    pitotHeat: 'on', capSec: 'on', sbyAdiKnob: 'uncaged', iffPower: 'sect', dirav: 'off', jvnSw: 'n', gearLever: 'down',
  },
  flight: { gearLever: 'up', throttle: 'mid' },
});
