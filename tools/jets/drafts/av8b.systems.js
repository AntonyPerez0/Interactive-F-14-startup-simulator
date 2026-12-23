/* ============================================================
   AV-8B N/A HARRIER II · SYSTEMS
   What each switch does. A small turbine, the GTS, either runs the APU
   generator or turns the engine, never both. The nozzles need air from
   the engine to swing. What you type on the up-front control goes to the
   window you picked on the option display. Figures are from Chuck's
   AV-8B guide, parts 4 to 7. Engine % here is the compressor (50 at
   idle); the cockpit shows the fan (28.5) with ENG RPM SEL at LOW.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';

const E = S => S.eng.E;
/* fan speed for a compressor speed: 8 for 14, 28.5 for 50, 119 with everything open and water */
export const fan = S => E(S).n2 <= 50 ? E(S).n2 * .57 : 28.5 + (E(S).n2 - 50) * 1.606;
const comp = f => 50 + (f - 28.5) / 1.606, MIL = comp(119.5);
/* what each throttle position asks of the fan */
const FAN = { idle: 28.5, low: 60, mid: 88, hover: 106, full: 113 };
/* water cools the turbine, so the engine may turn faster: only at full throttle, while there is any */
export const wet = S => S.sw.h2oSw !== 'off' && S.sw.throttle === 'full' && E(S).lit && S.water > 0;

export const NOZ = { aft: 0, 10: 10, 25: 25, 45: 45, 60: 60, 82: 82, braking: 98 };
const stopAt = S => S.sw.stoStop === 'clear' ? 98 : +S.sw.stoStop;
export const flapDeg = S => Math.round(S.flaps * 62);
const flapWant = S => S.sw.flapMode === 'cruise' ? 5 : S.sw.flapMode === 'auto' ? (S.air.ias > 250 ? 5 : 25) : S.noz > 30 ? 62 : 25;
const onWheels = S => S.air.alt <= S.air.ground + 1;
const lampTest = S => S.power && S.sw.testSw === 'test';
export const crew = S => S.power && S.sw.ufcBrt === 'brt';               // the up-front control and its option windows

/* ---------------- the up-front control ----------------
   The examples the checklists type: position and variation, warning height, runway, wind, speeds. */
export const VAL = { lat: '2421058', lon: '60422841', mvar: '66.2', law: '4900', felv: '59', rdis: '7870', rhdg: '244', gwnd: '160009', nras: '106', pc: '14' };
const KEYS = { '.': 'keyDot', '-': 'keyDash' };
for (let i = 0; i < 10; i++) KEYS[i] = 'key' + i;
const FIELD = {                                                          // on which page of the option windows, and behind which button
  ins: { odu1: 'pos', odu2: 'mvar' }, sto: { odu3: 'felv' }, fdat: { odu1: 'rdis', odu2: 'rhdg', odu3: 'gwnd' }, vstol: { odu1: 'nras', odu2: 'pc' },
};
export const has = (S, f) => S.entry[f] === VAL[f];
/* the button for the next thing to do, until the right figure is in: the page, the window, each key in turn, ENT */
export function next(S, f) {
  if (has(S, f)) return '';
  const u = S.ufc;
  if (['lat', 'lon', 'mvar'].includes(f)) {
    if (S.lpg === 'menu' || S.lpg === 'ehsd') return 'lL4';
    if (S.lpg !== 'ac' || u.page !== 'ins') return 'lB5';
    if (u.field !== f) return f === 'mvar' ? 'odu2' : 'odu1';
  } else if (f === 'law') {
    if (u.page !== 'alt') return 'ufcAlt';
  } else if (f === 'nras' || f === 'pc') {
    if (u.page !== 'vstol') return 'vstolBtn';
    if (u.field !== f) return f === 'pc' ? 'odu2' : 'odu1';
  } else {
    if (f === 'felv' ? u.page !== 'sto' : !['sto', 'fdat'].includes(u.page)) return S.rpg === 'eng' ? 'rB3' : 'rT3';
    if (f !== 'felv' && u.page === 'sto') return 'odu4';
    if (u.field !== f) return { rdis: 'odu1', rhdg: 'odu2' }[f] || 'odu3';
  }
  if (f === 'pc' && !u.pad) return 'ufcEnt';                            // it proposes 14 by itself
  if (!VAL[f].startsWith(u.pad)) return 'ufcClr';
  return u.pad.length < VAL[f].length ? KEYS[VAL[f][u.pad.length]] : 'ufcEnt';
}
const SIDE = { 2: 'N', 4: 'W', 6: 'E', 8: 'S' };
export function ufcText(S) {
  const { page, field, pad } = S.ufc, v = pad || S.entry[field] || '';
  if (['lat', 'lon', 'mvar'].includes(field)) return v ? (SIDE[v[0]] || v[0]) + ' ' + v.slice(1) : '';
  if (page === 'alt') return (S.ra ? 'ON' : 'OFF') + '   ' + (pad || S.entry.law || '500');
  if (field === 'pc') return pad || '14';
  if (field) return field === 'gwnd' && v.length > 3 ? v.slice(0, 3) + '/' + v.slice(3) : v;
  if (pad) return pad;
  return S.sw.comm1Vol === 'set' ? { m: '127.500', 1: '257.800', 2: '264.000', 3: '305.000' }[S.sw.comm1Ch] : '';
}
/* the five option windows: 1 to 3 down the right column, 4 and 5 down the left. A colon is "selected". */
export function odu(S, i) {
  if (!crew(S)) return '';
  const u = S.ufc, on = f => (u.field === f ? ':' : '');
  switch (u.page) {
    case 'ins': return ['', (u.field === 'lat' || u.field === 'lon' ? ':' : '') + 'POS', on('mvar') + 'MVAR', 'WIND', 'SHIP', 'THDG'][i];
    case 'alt': return ['', ':BOMB', 'PUC', ':GPS', S.gpws ? ':GPWS' : 'GPWS', ''][i];
    case 'sto': return ['', 'GWT', 'OATC', on('felv') + 'FELV', 'FDAT', 'ENG'][i];
    case 'fdat': return ['', on('rdis') + 'RDIS', on('rhdg') + 'RHDG', on('gwnd') + 'GWND', ':FDAT', S.dry ? ':RDRY' : 'RDRY'][i];
    case 'vstol': return ['', on('nras') + 'NRAS', on('pc') + 'PC', '', '', ''][i];
    default: return S.sw.comm1Vol === 'set' ? ['', 'T/R', 'AM', ':SQL', 'PLN', 'CD 0'][i] : '';
  }
}
const pick = (S, page, field = null) => { S.ufc = { page, field, pad: '' }; };
const key = ch => (sim, to) => { const u = sim.S.ufc; if (to === 'in' && crew(sim.S) && u.pad.length < 8) u.pad += ch; };
const option = n => (sim, to) => {
  const S = sim.S, u = S.ufc;
  if (to !== 'in' || !crew(S)) return;
  if (u.page === 'sto' && n === 4) return pick(S, 'fdat');
  if (u.page === 'fdat' && n === 5) { S.dry = true; return; }
  if (u.page === 'alt' && n === 4) { S.gpws = !S.gpws; return; }
  const f = (FIELD[u.page] || {})['odu' + n];
  if (f === 'pos') pick(S, 'ins', u.field === 'lat' ? 'lon' : 'lat');
  else if (f) pick(S, u.page, f);
};

/* ---------------- displays ---------------- */
export const mpcdL = S => S.power && S.sw.mpcdLBrt === 'brt';
export const mpcdR = S => S.power && S.sw.mpcdRBrt === 'brt';
export const qual = S => S.tm.align.ok ? '0.7  OK' : !S.tm.align.t ? '---' : S.tm.align.t < 75 ? 'ATT NOT OK' : (Math.max(.8, 92 - 92 * (S.tm.align.t - 75) / (S.tm.align.need - 75))).toFixed(1) + '  HDG';
export const clock = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export const position = S => has(S, 'lat') || S.gpu || S.tm.align.ok ? (has(S, 'lon') || S.gpu || S.tm.align.ok ? 'N 42 10.966   E 042 28.683' : 'N 42 10.966   E 000 00.000') : 'N 00 00.000   E 000 00.000';
export const gwt = S => Math.round(14003 + S.stores + S.fuel);
export const jpt = S => Math.round(E(S).egt);
export const hudNote = S => S.mode === 'aa' ? ['SW SEAM', 'SW SEAM  LOW TONE', 'SW SEAM  HIGH TONE', 'SHOOT'][S.sw.masterArm === 'on' ? S.tone : 0]
  : S.mode === 'vstol' ? `R ${fan(S).toFixed(0)}  J ${jpt(S)}  ${Math.round(S.noz)} N  ${flapDeg(S)} F${S.nwsOn ? '  NWS' : ''}` : S.power && S.sw.insKnob !== 'off' && !S.tm.align.ok ? 'INS ALIGN' : S.sw.altSel === 'rdr' && S.ra ? 'R' : '';

const page = (side, by) => (sim, to) => {
  if (to !== 'in' || !(side === 'l' ? mpcdL : mpcdR)(sim.S)) return;
  const go = by[sim.S[side + 'pg']] || by.any;
  if (go) sim.S[side + 'pg'] = go;
  if (go === 'ac') pick(sim.S, 'ins');
  if (go === 'sto') pick(sim.S, 'sto');
};
const mode = m => (sim, to) => {
  if (to !== 'in' || !sim.S.power) return;
  sim.S.mode = m;
  if (m === 'vstol') pick(sim.S, 'vstol');
};
const back = (sim, id, to, why) => { sim.set(id, to); sim.emit(why, 'warn'); };
const step = (k, top) => (sim, to) => { if (to !== 'ctr') sim.S.arm[k] = (sim.S.arm[k] + (to === 'up' ? 1 : top)) % (top + 1); };

const CAUTIONS = ['hyd1', 'hyd2', 'lPumpLt', 'rPumpLt', 'prop', 'lidsLt', 'oil', 'apuGenLt', 'canopyLt', 'insLt', 'h2oSel', 'spdBrk', 'pitchLt', 'rollLt', 'yawLt', 'lFuel', 'rFuel', 'mfs', 'h2oLow'];

export const sys = makeSystems({
  power: S => S.sw.battSw === 'batt' || S.gen || S.gpu,
  fuel: 7500,
  engines: [{
    key: 'E',
    crank: S => S.on.gts,
    fuel: S => S.sw.throttle !== 'off' && S.sw.fuelShut === 'down',
    lever: S => (comp((FAN[S.sw.throttle] || 28.5) + (wet(S) ? 6.5 : 0)) - 50) / (MIL - 50),
    motor: 19, lightMin: 11, spool: 14, idle: 50, mil: MIL, toIdle: 24, genAt: 42,
    egt: [520, 395, 800], ff: [1260, 13800], oil: 40,
  }],
  genOn: S => S.sw.genSw === 'gen',
  latch: {
    /* the starter: on while ENG ST is forward and it is up to speed */
    gts: { on: S => S.power && S.sw.engStart === 'start' && S.tm.gts.ok, off: S => S.sw.engStart === 'off' },
  },
  timers: {
    apu: { need: 8, run: S => S.sw.battSw === 'batt' && S.sw.apuGen === 'on', clear: S => S.sw.apuGen !== 'on' || S.sw.battSw !== 'batt' },
    gts: { need: S => S.slow ? 10 : 5, run: S => S.power && S.sw.engStart === 'start', clear: S => S.sw.engStart === 'off' },
    align: {
      need: S => S.sw.insKnob === 'sea' ? 185 : 172,
      run: S => S.power && (S.sw.insKnob === 'gnd' && ['lat', 'lon', 'mvar'].every(f => has(S, f)) || S.sw.insKnob === 'sea' && S.gpu),
      clear: S => ['off', 'test'].includes(S.sw.insKnob) || !S.tm.align.ok && S.sw.parkBrake === 'fwd',     // the jet may have moved
    },
  },
  align: 'align',
  hyd: { a: ['E', 3000], b: ['E', 3020] },
  springs: {
    engStart: { to: 'off', after: .1, when: S => E(S).lit && fan(S) >= 13.5 },
    aaSel: { to: 'rest', after: 1 },
    qty1: { to: 'ctr', after: .4 }, mult: { to: 'ctr', after: .4 }, intv: { to: 'ctr', after: .4 },
  },
  gear: S => S.sw.gear === 'down',
  flaps: S => S.sw.flapPwr === 'on' && S.hyd.a > 1400 ? flapWant(S) / 62 : S.flaps,
  lamps: {
    fire: lampTest, lTank: lampTest, rTank: lampTest, efcLt: lampTest,
    law: S => lampTest(S) || S.power && S.ra && !onWheels(S) && S.air.alt - S.air.ground < +(S.entry.law || 500),
    flapsLt: S => lampTest(S) || S.power && (S.sw.flapPwr !== 'on' || S.hyd.a < 1400),
    hydLt: S => lampTest(S) || S.gen && S.hyd.a < 1400 && S.hyd.b < 1400,
    gearLt: S => lampTest(S) || S.power && S.gear !== 0 && S.gear !== 1,
    ot: S => lampTest(S) || E(S).egt > 820,
    jptlLt: S => lampTest(S) || S.power && S.sw.jptl === 'off',
    genLt: S => lampTest(S) || S.power && !S.gen,
    lFuel: S => lampTest(S) || S.power && S.fuel < 1500, rFuel: S => lampTest(S) || S.power && S.fuel < 1500,
    sec15: S => lampTest(S) || S.power && E(S).egt > 765,
    mfs: S => lampTest(S) || S.power && S.sw.manFuel === 'on',
    bingo: S => lampTest(S) || S.power && S.fuel < 2000,
    h2oLow: S => lampTest(S) || S.power && wet(S) && S.water < 85,
    hyd1: S => lampTest(S) || S.power && S.hyd.a < 1400, hyd2: S => lampTest(S) || S.power && S.hyd.b < 1400,
    lPumpLt: S => lampTest(S) || S.power && S.sw.lPump === 'off', rPumpLt: S => lampTest(S) || S.power && S.sw.rPump === 'off',
    prop: S => lampTest(S) || S.power && (S.sw.fuelProp !== 'on' || !E(S).lit),
    lidsLt: S => lampTest(S) || S.power && S.sw.lids !== 'norm',
    oil: S => lampTest(S) || S.power && E(S).oil < 15,
    apuGenLt: S => lampTest(S) || S.power && S.sw.apuGen !== 'off' && !S.tm.apu.ok,
    apuLt: S => lampTest(S) || S.power && S.tm.apu.ok,
    canopyLt: S => lampTest(S) || S.power && (S.sw.canopy !== 'closed' || S.sw.canopyLock !== 'fwd'),
    insLt: S => lampTest(S) || S.power && S.sw.insKnob !== 'off' && !S.tm.align.ok,
    h2oSel: S => lampTest(S) || S.power && S.air.ias > 250 && S.sw.h2oSw !== 'off',
    spdBrk: S => lampTest(S) || S.power && S.sw.speedBrake === 'out' && S.sw.gear === 'up',
    droop: S => lampTest(S) || S.power && S.sw.flapMode === 'stol' && S.flaps > .6,
    pitchLt: S => lampTest(S) || S.power && S.sw.sasPitch !== 'on', rollLt: S => lampTest(S) || S.power && S.sw.sasRoll !== 'on', yawLt: S => lampTest(S) || S.power && S.sw.sasYaw !== 'on',
    test: lampTest,
    cmbt: lampTest,
    flow: S => S.power && wet(S),
    gearDn: S => S.power && S.gear === 1, gearMv: S => S.power && S.gear !== 1 && S.gear !== 0,
    navLt: S => S.power && S.mode === 'nav', agLt: S => S.power && S.mode === 'ag', vstolLt: S => S.power && S.mode === 'vstol',
  },
  warn: ['genLt', 'flapsLt', 'hyd1', 'hyd2', 'oil', 'prop', 'canopyLt', 'insLt', 'law'],
  master: { on: ['fire', 'law', 'flapsLt', 'hydLt', 'ot', 'jptlLt', 'genLt'], reset: 'masterWarn' },
  state: () => ({
    noz: 0, water: 500, acc: 1600, slow: false, cranked: 0, gpu: false, ra: false, gpws: true, dry: false, nwsOn: false, stores: 7240, seen: {},
    lpg: 'menu', rpg: 'menu', abort: false, mode: 'nav', ufc: { page: 'comm', field: null, pad: '' }, entry: {},
    arm: { qty: 2, mult: 1, intv: 3 }, bogey: null, tone: 0, growl: 0, shots: 0, cautionLt: false,
  }),
  on: {
    ...Object.fromEntries([...'0123456789.-'].map(ch => [KEYS[ch], key(ch)])),
    odu1: option(1), odu2: option(2), odu3: option(3), odu4: option(4), odu5: option(5),
    ufcClr(sim, to) { if (to === 'in') sim.S.ufc.pad = ''; },
    ufcEnt(sim, to) {
      const S = sim.S, u = S.ufc, f = u.field || (u.page === 'alt' ? 'law' : '');
      if (to !== 'in' || !crew(S)) return;
      if (u.pad && f) S.entry[f] = u.pad; else if (f === 'pc') S.entry.pc = '14';
      u.pad = '';
    },
    ufcAlt(sim, to) { if (to === 'in' && crew(sim.S)) pick(sim.S, 'alt'); },
    ufcOnOff(sim, to) { if (to === 'in' && crew(sim.S) && sim.S.ufc.page === 'alt') sim.S.ra = !sim.S.ra; },
    ufcTcn(sim, to) { if (to === 'in') pick(sim.S, 'comm'); },
    masterCau(sim, to) { if (to === 'in') sim.S.seen = Object.fromEntries(CAUTIONS.filter(k => sim.S.caution[k]).map(k => [k, 1])); },
    navBtn: mode('nav'), agBtn: mode('ag'), vstolBtn: mode('vstol'),
    lL4: page('l', { menu: 'ehsd', ehsd: 'data', data: 'ehsd', ac: 'ehsd' }),
    lB5: page('l', { data: 'ac', ac: 'ac' }), lB3: page('l', { any: 'menu' }),
    rR1: page('r', { menu: 'eng' }), rB3: page('r', { any: 'menu' }),
    rT3: page('r', { menu: 'vrest', vrest: 'sto', sto: 'sto', vto: 'sto', vl: 'sto' }),
    rT1: page('r', { vrest: 'vl', sto: 'vl', vto: 'vl', vl: 'vl' }), rT2: page('r', { vrest: 'vto', sto: 'vto', vto: 'vto', vl: 'vto' }),
    rB5(sim, to) { if (to === 'in' && sim.S.rpg === 'sto') sim.S.abort = true; },
    qty1: step('qty', 9), mult: step('mult', 9), intv: step('intv', 9),

    canopy(sim, to) { if (sim.S.sw.canopyLock === 'fwd') back(sim, 'canopy', to === 'open' ? 'closed' : 'open', 'The canopy does not move: its locking lever is forward.'); },
    engStart(sim, to) {
      const S = sim.S, why = S.sw.throttle !== 'off' ? 'The engine computer refuses: the throttle is not at OFF.' : !S.power || S.sw.battSw !== 'batt' ? 'Nothing happens: BATT is not on.'
        : S.sw.decs !== 'on' ? 'Nothing happens: DECS is off.' : '';
      if (to === 'off') { S.slow = false; return; }
      if (E(S).lit) return back(sim, 'engStart', 'off', 'The engine is running: ENG ST stays at OFF.');
      if (why) return back(sim, 'engStart', 'off', why);
      S.slow = S.tm.apu.ok; S.cranked = 0;
      if (S.sw.apuGen !== 'off') sim.set('apuGen', 'off');                  // one turbine: it turns the engine now, not the generator
    },
    throttle(sim, to) {
      const S = sim.S;
      if (to === 'off') {
        if (E(S).lit && S.sw.cutoff !== 'lifted') back(sim, 'throttle', 'idle', 'A stop holds the throttle at IDLE. Lift the cutoff lever first.');
        else if (S.sw.cutoff === 'lifted') sim.set('cutoff', 'rest');
      } else if (to !== 'idle' && S.sw.parkBrake === 'aft') back(sim, 'throttle', 'idle', 'The parking brake lever stops the throttle at ground idle.');
    },
    cutoff(sim, to) { if (to === 'lifted' && sim.S.sw.throttle !== 'idle') back(sim, 'cutoff', 'rest', 'The cutoff lever only moves with the throttle at IDLE.'); },
    nozzle(sim, to) {
      const S = sim.S, stop = stopAt(S);
      if (NOZ[to] > stop) back(sim, 'nozzle', Object.keys(NOZ).filter(k => NOZ[k] <= stop).sort((a, b) => NOZ[b] - NOZ[a])[0], 'The STO stop holds the nozzle lever there.');
    },
    gear(sim, to) { if (to === 'up' && onWheels(sim.S)) back(sim, 'gear', 'down', 'The lever is locked down while there is weight on the wheels.'); },
    nws(sim, to) { if (to === 'in') sim.S.nwsOn = true; },
    aaSel(sim, to) { if (to === 'rest') return; sim.S.mode = 'aa'; sim.S.wpn = to; sim.S.tone = 0; sim.S.growl = 0; },
    trigger(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'on') sim.emit('Nothing happens: MASTER ARM is off.', 'warn');
      else if (S.mode === 'aa' && S.tone === 2) { S.shots++; S.tone = 3; sim.emit('Fox two.', 'good'); }
      else sim.emit('No high tone: the missile does not see him yet.', 'warn');
    },
  },
  tick(sim, dt) {
    const S = sim.S, a = S.air, C = S.caution;
    /* nozzles: engine air drives them, 60 degrees a second */
    if (E(S).n2 > 40) { const by = 60 * dt, to = NOZ[S.sw.nozzle]; S.noz += Math.max(-by, Math.min(by, to - S.noz)); }
    if (wet(S)) S.water = Math.max(0, S.water - 500 / 90 * dt);
    S.acc = S.hyd.a > S.acc ? Math.min(3000, S.acc + 400 * dt, S.hyd.a) : Math.max(0, S.acc - .5 * dt);
    if (!S.power) S.nwsOn = false;
    /* the starter gives up after 40 seconds without a fire */
    if (S.on.gts && !E(S).lit) { S.cranked += dt; if (S.cranked > 40) back(sim, 'engStart', 'off', 'No light-off in 40 seconds: the starter shuts itself down.'); }
    /* On its nozzles the jet climbs with no flying speed at all, which the shared flight
       numbers do not allow for: under 120 kt it is done here, gently. */
    const to = a.to && a.to.alt;
    if (to > a.alt && a.ias <= 120 && ['hover', 'full'].includes(S.sw.throttle) && (S.noz > 40 || a.ias > 60)) {
      a.alt = Math.min(to, a.alt + 190 / 60 * dt);
      if (a.alt < to) a.vs = 190 / Math.max(.5, 1 - 2 * dt);
    }
    if (a.ias > 40 && a.alt > a.ground + 5) S.nwsOn = false;
    /* somebody to shoot at, once you are in air-to-air */
    if (S.mode === 'aa' && !onWheels(S)) {
      S.bogey ??= { rng: 3.2 };
      S.bogey.rng = Math.max(1.4, S.bogey.rng - .06 * dt);
      if (S.tone < 3) { S.growl += dt; S.tone = S.growl > 9 ? 2 : S.growl > 3 ? 1 : 0; }
    }
    for (const k in S.seen) if (!C[k]) delete S.seen[k];
    S.cautionLt = S.power && (lampTest(S) || CAUTIONS.some(k => C[k] && !S.seen[k]));
  },
  ready(sim, kind) {
    const S = sim.S;
    if (S.air.light) { S.stores = 0; S.fuel = 5100; }
    Object.assign(S, { lpg: 'ehsd', rpg: 'eng', ra: true, acc: 3000, noz: NOZ[S.sw.nozzle] });
    S.entry = { lat: VAL.lat, lon: VAL.lon, mvar: VAL.mvar };
    S.seen = Object.fromEntries(CAUTIONS.map(k => [k, 1]));
  },
  radio: {
    chocksOut(sim) { sim.S.chocks = false; sim.emit('Chocks are clear.', 'good'); },
    chocksIn(sim) { sim.S.chocks = true; sim.emit('Chocks are in place.', 'good'); },
    powerOn(sim) { sim.S.gpu = true; sim.emit('Ground power is on. SINS data cable is connected.', 'good'); },
    powerOff(sim) { sim.S.gpu = false; sim.emit('Ground power is off and the cable is out.', 'good'); },
  },
  running: {
    canopyLock: 'fwd', canopy: 'closed', lids: 'norm', oxySw: 'on', sasPitch: 'on', sasRoll: 'on', sasYaw: 'on', qFeel: 'on', rpsYaw: 'on', antiSkid: 'on', parkBrake: 'aft',
    battSw: 'batt', genSw: 'gen', engRpm: 'low', efc: 'pos2', lPump: 'norm', rPump: 'norm', fuelProp: 'on', jptl: 'on', manFuel: 'off', throttle: 'idle', cutoff: 'rest', nozzle: '10', stoStop: 'clear',
    fuelShut: 'down', decs: 'on', apuGen: 'off', engStart: 'off', mpcdLBrt: 'brt', mpcdRBrt: 'brt', seatSafe: 'down', flapPwr: 'on', flapMode: 'cruise', rwrKnob: 'on', expKnob: 'aut', ecmKnob: 'stby',
    ufcBrt: 'brt', insKnob: 'ifa', comm1Vol: 'set', comm2Vol: 'set', comm1Ch: '1', comm2Ch: '2', hudSym: 'set', hudVidBrt: 'set', hudVidCont: 'set', altSel: 'rdr', flirSw: 'on', dmtSw: 'on', prbHeat: 'auto',
    stabTrim: '0', h2oSw: 'off', gear: 'down', speedBrake: 'in', masterArm: 'off',
  },
  flight: { gear: 'up', throttle: 'mid', parkBrake: 'fwd', nozzle: 'aft' },
});
