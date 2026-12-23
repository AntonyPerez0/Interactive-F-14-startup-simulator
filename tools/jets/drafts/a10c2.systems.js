/* ============================================================
   A-10C II WARTHOG · SYSTEMS
   What each switch does. The battery and the left fuel pumps start
   a small engine in the tail, the APU. Its generator gives AC power
   and its air turns the big engines, which then light by themselves
   when the throttle leaves OFF. Each thing that comes alive puts out
   its own caption. Figures are from Chuck's A-10C II guide, parts 3 to 6.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const on = (S, id) => S.sw[id] === 'on';
const toward = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));

/* ---------------- where the current comes from ----------------
   The battery feeds the captions, and with the inverter the gauges. Everything that
   thinks or draws needs AC, from an engine's generator or the APU's. */
export const ac = S => S.gen || S.sw.apuGen === 'pwr' && S.apu.rpm >= 95;
export const inst = S => S.power && (ac(S) || S.sw.inverter === 'stby');
export const lamps = S => S.power && S.sw.lampTest === 'in';
export const never = S => lamps(S);                        // lamps that nothing in this trainer sets off
/* Air to turn an engine with: the APU, or the other engine once it runs. */
export const air = S => S.apu.rpm >= 60 || S.eng.L.lit && S.eng.L.n2 > 50 || S.eng.R.lit && S.eng.R.n2 > 50;
const crank = (S, k) => ac(S) && air(S) && (S.sw['engOper' + k] === 'motor' || S.sw['throttle' + k] !== 'off') && S.eng[k].n2 < 54;
const pump = (S, tank) => ac(S) && on(S, 'boost' + tank);

/* ---------------- what the dials show ---------------- */
export const fan = e => e.n2 < 56 ? e.n2 / 56 * 25 : 25 + (e.n2 - 56) / 42 * 62;       // 25 % at idle, 87 at full power
const share = (S, sel) => ({ int: .5, main: .5 * 6950 / 11087, wing: .5 * 4137 / 11087 })[sel] || 0;
export const tank = (S, side) => S.sw.fuelTest === 'in' ? 3000 : S.fuel * share(S, S.sw.fuelSel);
export const fuelTotal = S => S.sw.fuelTest === 'in' ? 5900 : Math.round(S.fuel / 10) * 10;
export const cabin = S => S.sw.mainAir === 'supply' ? Math.min(S.air.alt, 10000) : S.air.alt;
export const clock = S => { const t = 36000 + Math.floor(S.t); return [t / 3600 | 0, (t / 60 | 0) % 60, t % 60].map(n => String(n).padStart(2, '0')).join(':'); };
export const cms = S => ac(S) && S.sw.cmspMode !== 'off';
export const cmspTop = S => ['mws', 'jmr', 'rwr', 'disp'].map(k => ({ off: 'OFF', on: 'RDY', menu: 'MENU' })[S.sw[k]]).join('   ');
export const mfcd = (S, knob) => ac(S) && S.sw[knob] !== 'off' && on(S, 'cicu');
/* The alignment: minutes gone by and the error that is left, "4.0 0.8" at the end */
export const alignT = S => { const k = S.tm.align.t / S.tm.align.need; return (k * 4).toFixed(1) + '  ' + (.8 + 9.1 * (1 - k) ** 1.6).toFixed(1); };

/* The HUD belongs to the IFFCC: its test menus at TEST, the flying picture at ON */
export const hudOn = S => ac(S) && S.sw.iffcc !== 'off';
const BIT = { off: 'READY', ask: 'ENGAGE PREFLIGHT BIT   > YES', run: 'PREFLIGHT BIT   TESTING', done: 'NO FAILURES FOUND   > EXIT', menu: 'GROUND BIT   > PREFLIGHT', exit: 'GROUND BIT   > EXIT', out: 'BIT ENDED' };
export const hudNote = S => S.sw.iffcc === 'test' ? BIT[S.bit]
  : [S.soi ? '*' : '', S.profile, S.tm.aa.ok ? 'AIR TO AIR' : '', S.wpn && S.tm.aa.ok ? S.shots ? 'AWAY' : S.tm.lock.ok && S.unc ? 'LOCK' : S.unc ? 'SEARCH' : 'CAGED' : '', S.sw.masterArm === 'arm' ? 'ARM' : ''].filter(Boolean).join('  ');

const noseDown = S => S.power && S.gear === 1 && S.air.ias > 50;
const CAPTIONS = {
  engStart: S => ['L', 'R'].some(k => S.sw['throttle' + k] !== 'off' && crank(S, k)),
  hydLoL: S => S.hyd.l < 1000, hydLoR: S => S.hyd.r < 1000,
  gunUnsafe: S => S.sw.masterArm === 'arm' && S.sw.gunPac !== 'safe',
  skid: S => S.gear === 1 && S.sw.antiSkid === 'off',
  oxyLow: S => S.lox <= .5,
  elevDis: S => S.sw.elevDisSw !== 'norm', ailDisC: S => S.sw.ailDis !== 'norm',
  seatNot: S => S.sw.seatArm === 'locked',
  pitchSas: S => S.sw.pitchSasL === 'off' || S.sw.pitchSasR === 'off', yawSas: S => S.sw.yawSasL === 'off' || S.sw.yawSasR === 'off',
  hotL: S => S.eng.L.egt > 880, hotR: S => S.eng.R.egt > 880,
  oilLoL: S => S.eng.L.oil < 27.5, oilLoR: S => S.eng.R.oil < 27.5,
  cicuC: S => !on(S, 'cicu') || !ac(S), gcas: S => !on(S, 'iffcc') || !ac(S), laste: S => !on(S, 'iffcc') || !ac(S),
  mainL: S => !pump(S, 'MainL'), mainR: S => !pump(S, 'MainR'), wingL: S => !pump(S, 'WingL'), wingR: S => !pump(S, 'WingR'),
  hars: S => !ac(S), stall: S => !ac(S), convL: S => !ac(S), convR: S => !ac(S), cadc: S => !ac(S),
  lowL: S => S.fuel < 1000, lowR: S => S.fuel < 1000,
  eacC: S => S.sw.eac === 'off',
  fpL: S => !(S.eng.L.lit || S.apu.rpm > 50 || pump(S, 'MainL') || pump(S, 'WingL')), fpR: S => !(S.eng.R.lit || pump(S, 'MainR') || pump(S, 'WingR')),
  navC: S => !(S.navSel && S.tm.align.ok),
  genL: S => !S.eng.L.gen, genR: S => !S.eng.R.gen,
  instInv: S => !inst(S),
  bleedLk: S => S.sw.fireTest === 'in',
  ...Object.fromEntries(['resL', 'resR', 'tabL', 'tabR', 'svcAir', 'wsHot', 'mode4', 'uneq'].map(k => [k, () => false])),
};
const captions = Object.fromEntries(Object.entries(CAPTIONS).map(([k, f]) => [k, S => lamps(S) || S.power && f(S)]));

const engine = k => ({
  key: k,
  crank: S => crank(S, k),
  /* MOTOR only turns the engine over; it does not put out one that is running */
  fuel: S => S.sw['throttle' + k] !== 'off' && (S.sw['engOper' + k] !== 'motor' || S.eng[k].lit),
  lever: S => ({ mid: .6, max: 1 })[S.sw['throttle' + k]] || 0,
  motor: 25, lightMin: 15, spool: 14, idle: 56, mil: 98, toIdle: 32, genAt: 53,
  egt: [860, 500, 820], ff: [500, 3400], oil: 62,
});

export const sys = makeSystems({
  power: S => S.sw.battSw === 'pwr' || ac(S),
  fuel: 11087,
  engines: [engine('L'), engine('R')],
  genOn: (S, k) => S.sw['acGen' + k] === 'pwr',
  timers: {
    align: { need: 240, run: S => ac(S) && on(S, 'cduPwr') && on(S, 'egiPwr'), clear: S => !on(S, 'egiPwr') },
    cicu: { need: 5, run: S => ac(S) && on(S, 'cicu'), clear: S => !on(S, 'cicu') },
    bit: { need: 60, run: S => S.bit === 'run' && S.sw.iffcc === 'test' && ac(S), clear: S => S.bit === 'ask' },
    load: { need: 15, run: S => S.loading && S.tm.cicu.ok },
    aa: { need: 3, run: S => S.sw.masterMode === 'held', starts: true },
    lock: { need: 7, run: S => S.unc && S.tm.aa.ok, clear: S => !S.unc },
  },
  align: 'align',
  hyd: { l: ['L', 3100], r: ['R', 3100] },
  springs: {
    lampTest: { to: 'out', after: 4 }, oxyTest: { to: 'out', after: 4 }, fuelTest: { to: 'out', after: 4 },
    ufcSel: { to: 'centre', after: 1.2 }, ufcData: { to: 'centre', after: 1.2 }, aapSteer: { to: 'centre', after: 1.2 }, seatHt: { to: 'hold', after: 2 },
    coolieHat: { to: 'centre', after: 1.2 }, dms: { to: 'centre', after: 1.2 }, tms: { to: 'centre', after: 1.2 }, slew: { to: 'centre', after: 2 },
    masterMode: { to: 'released', after: 1, when: S => S.tm.aa.ok },
    canopySw: { to: 'hold', after: .3, when: S => S.sw.canopySw === 'close' ? S.canopy <= 0 : S.canopy >= 1 },
    speedBrakeSw: { to: 'hold', after: .3, when: S => S.sw.speedBrakeSw === 'extend' && S.brk >= .4 },
  },
  gear: S => S.sw.gearLever === 'down', gearTime: 7,
  /* Moved by the hydraulics, and above 185 kt they come in whatever the lever says */
  flaps: S => S.hyd.l < 1000 && S.hyd.r < 1000 ? S.flaps : S.air.ias >= 185 ? 0 : ({ mvr: .35, dn: 1 })[S.sw.flapLever] || 0,
  air: { units: true },
  lamps: {
    ...captions,
    nSafe: S => lamps(S) || S.power && S.gear === 1, lSafe: S => lamps(S) || S.power && S.gear === 1, rSafe: S => lamps(S) || S.power && S.gear === 1,
    steerLt: S => lamps(S) || S.power && S.sw.nws === 'on' && S.gear === 1,
    gunReady: S => lamps(S) || ac(S) && S.sw.masterArm === 'arm' && S.sw.gunPac !== 'safe',
    canopyUnl: S => lamps(S) || S.power && S.canopy > 0,
    toTrimLt: S => lamps(S) || ac(S) && S.did.toTrim !== undefined && S.t - S.did.toTrim < 6,
    /* the indexer: slow, on speed and fast, and two at once in between */
    aoaSlow: S => lamps(S) || noseDown(S) && S.air.aoa > 20.8, aoaOn: S => lamps(S) || noseDown(S) && S.air.aoa > 18 && S.air.aoa < 21.6, aoaFast: S => lamps(S) || noseDown(S) && S.air.aoa < 19,
  },
  warn: ['genL', 'genR', 'hydLoL', 'hydLoR', 'oilLoL', 'oilLoR', 'seatNot', 'skid', 'navC', 'eacC'],
  master: { on: Object.keys(CAPTIONS).filter(k => k !== 'engStart'), reset: 'masterCaution' },
  state: () => ({ apu: { rpm: 0, egt: 15 }, canopy: 1, brk: 0, lox: 4.8, bit: 'off', loading: false, navSel: false, lPage: 'dts', rPage: 'dts', soi: false, profile: '', wpn: '', unc: false, shots: 0 }),
  on: {
    iffcc(sim, to) {
      const S = sim.S;
      if (to === 'test' && S.bit === 'off') S.bit = 'ask';
      if (to === 'on' && S.bit === 'out') S.bit = 'off';
    },
    /* ENT takes whatever the cursor stands at */
    ufcEnt(sim, to) {
      const S = sim.S;
      if (to !== 'in' || S.sw.iffcc !== 'test' || !hudOn(S)) return;
      S.bit = { ask: 'run', done: 'menu', exit: 'out' }[S.bit] || S.bit;
    },
    ufcSel(sim, to) { const S = sim.S; if (S.bit === 'menu' && to === 'down') S.bit = 'exit'; if (S.bit === 'exit' && to === 'up') S.bit = 'menu'; },
    osbLoadAll(sim, to) { if (to === 'in' && mfcd(sim.S, 'mfcdR') && sim.S.tm.cicu.ok) sim.S.loading = true; },
    osbCdu(sim, to) { if (to === 'in' && mfcd(sim.S, 'mfcdR')) sim.S.rPage = 'cdu'; },
    osbNav(sim, to) {
      if (to !== 'in' || !mfcd(sim.S, 'mfcdR')) return;
      if (sim.S.tm.align.ok) sim.S.navSel = true; else sim.emit('Not aligned yet: wait for T= 4.0 0.8.', 'warn');
    },
    osbTad(sim, to) { if (to === 'in' && mfcd(sim.S, 'mfcdL')) sim.S.lPage = 'tad'; },
    osbDsms(sim, to) { if (to === 'in' && mfcd(sim.S, 'mfcdL')) sim.S.lPage = 'dsms'; },
    osbStat(sim, to) { if (to === 'in' && mfcd(sim.S, 'mfcdL')) sim.S.lPage = 'stat'; },
    osbAim9(sim, to) { if (to === 'in' && mfcd(sim.S, 'mfcdL')) { sim.S.lPage = 'dsms'; sim.S.wpn = 'AIM-9'; } },
    coolieHat(sim, to) { if (to === 'up') sim.S.soi = true; },
    dms(sim, to) { if (to !== 'centre') sim.S.profile = to === 'right' ? 'MAN-FXD' : 'MIG-29'; },
    tms(sim, to) {
      const S = sim.S;
      if (to !== 'forward') return;
      if (!S.tm.aa.ok) { sim.emit('The HUD is not in air-to-air: hold the master mode button first.', 'warn'); return; }
      if (!S.unc) sim.emit('Low growl: the seeker is looking.', 'good');
      S.unc = true;
    },
    ladderBtn(sim, to) { if (to === 'in') sim.emit('That button lets the ladder down. The ground crew puts it away.', 'warn'); },
    weaponRelease(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'arm') { sim.emit('Nothing leaves the rail: MASTER ARM is not at ARM.', 'warn'); return; }
      if (S.wpn && S.unc && S.tm.lock.ok) { S.shots = Math.min(2, S.shots + 1); sim.emit('Fox two.', 'good'); }
    },
  },
  tick(sim, dt) {
    const S = sim.S, A = S.apu;
    /* The APU: the battery starts it, the left tanks feed it */
    const run = S.power && S.sw.apuSw === 'start' && (on(S, 'boostMainL') || on(S, 'boostWingL'));
    A.rpm = toward(A.rpm, run ? 100 : 0, (run ? 4.5 : 7) * dt);
    A.egt += ((run ? A.rpm < 90 ? 620 : 400 : 15 + A.rpm * 1.5) - A.egt) * Math.min(1, .25 * dt);
    if (run && A.rpm > 90 && ['L', 'R'].some(k => crank(S, k))) A.egt = toward(A.egt, 690, 60 * dt);
    /* The canopy and the speed brakes run for as long as their switch is held */
    if (S.power) S.canopy = toward(S.canopy, S.sw.canopySw === 'close' ? 0 : S.sw.canopySw === 'open' ? 1 : S.canopy, dt / 6);
    if (S.hyd.l > 1000 || S.hyd.r > 1000) S.brk = toward(S.brk, S.sw.speedBrakeSw === 'extend' ? 1 : S.sw.speedBrakeSw === 'retract' ? 0 : S.brk, .2 * dt);
    S.lox = toward(S.lox, S.sw.oxyTest === 'in' && inst(S) ? .2 : 4.8, 2.6 * dt);
    if (S.bit === 'run' && S.tm.bit.ok) S.bit = 'done';
    if (S.tm.lock.ok && !S.locked) sim.emit('High tone: he is locked.', 'good');
    S.locked = S.tm.lock.ok;
  },
  radio: {
    ladderUp(sim) { sim.emit('Ground crew: ladder is stowed.', 'good'); },
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Ground crew: chocks removed.', 'good'); },
    chocksIn(sim) { sim.S.chocks = true; sim.emit('Ground crew: chocks in place.', 'good'); },
  },
  /* found on its wheels or in the air, past all the starting up */
  ready(sim) {
    const S = sim.S;
    Object.assign(S, { canopy: 0, brk: S.sw.speedBrakeSw === 'retract' ? 0 : .4, navSel: true, loading: true, lPage: 'tad', rPage: 'cdu' });
    for (const k of ['aa', 'lock']) Object.assign(S.tm[k], { t: 0, ok: false });
  },
  running: {
    battSw: 'pwr', inverter: 'stby', acGenL: 'pwr', acGenR: 'pwr', oxySupply: 'on', fmMode: 'tr', uhfFunc: 'main', arc210: 'tr',
    boostWingL: 'on', boostWingR: 'on', boostMainL: 'on', boostMainR: 'on', throttleL: 'idle', throttleR: 'idle',
    pitotHeat: 'on', cduPwr: 'on', egiPwr: 'on', saiCage: 'uncaged', mfcdL: 'day', mfcdR: 'day', cicu: 'on', jtrs: 'on', iffcc: 'on',
    yawSasL: 'engage', yawSasR: 'engage', pitchSasL: 'engage', pitchSasR: 'engage', steerPt: 'fltplan', cmspMode: 'man', mws: 'on', jmr: 'on', rwr: 'on', disp: 'on',
    nws: 'on', antiSkid: 'on', nmspEgi: 'on', eac: 'arm', rdrAltm: 'norm', seatArm: 'armed', hmcs: 'on',
  },
  flight: { gearLever: 'up', throttleL: 'mid', throttleR: 'mid', nws: 'off', speedBrakeSw: 'retract', cmspMode: 'semi' },
});
