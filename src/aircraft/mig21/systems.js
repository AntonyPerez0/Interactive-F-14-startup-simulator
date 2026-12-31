/* ============================================================
   MIG-21BIS · SYSTEMS
   What each switch does. The battery feeds the lights, the radio and the starter; two
   inverters make alternating current from it for the gyros. An electric motor on the
   engine turns it, the start runs by itself for about 45 seconds, and only then may the
   gyros and radio aids be switched on. Wheel brakes, chute doors and canopy seal live on
   bottles of air that nothing in the jet fills up again. Figures, and which lamp is on when,
   are from Chuck's MiG-21bis guide, parts 3 to 10: its pictures on pages 95 to 105, 111, 122,
   153 to 174, 205 and 206 show the cockpit at every stage.

   Speeds and heights are in kt and ft on the state, as in every jet; the dials and the words
   are in km/h, m and m/s: kmh, height, sink.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';
import { E, on, ac, acGen, has, height, metres, airborne, onWheels, locked, radarUp } from './combat.js';
import * as fight from './combat.js';
import { groundEgress, groundLnch } from './strike.js';
export * from './strike.js';                 // the dives at the ground
export * from './combat.js';                 // the radar, the sight, the weapons, and who is out there

const toward = (v, to, by) => v + clamp(to - v, -by, by);
const pressed = f => (sim, to) => { if (to === 'in') f(sim, sim.S); };
const r1 = v => Math.round(v * 10) / 10;

/* ---------------- numbers that several pictures share ---------------- one place for each */
export const TOWER = '16', RUNWAY = 90, STAND = 60;                         // Senaki-Kolkhi: its channel, its runway, and the way the jet is parked
export const FULL = 3340, BELLY = 490;                                      // litres: 2850 inside and 490 under the belly, as in the guide's own start
export const PRESSURE = 760;                                                // mm of mercury, in the altimeter's window

/* ---------------- metric ---------------- */
export const kmh = S => S.air.ias * 1.852, sink = S => S.air.vs * .00508;
export const kmhShown = S => { const v = kmh(S); return v < 90 ? 0 : v < 110 ? (v - 90) * 5.5 : v; };             // the needle only leaves the 0 at a hundred
export const kt = km => km / 1.852, asKmh = v => Math.round(v * 1.852) + ' km/h';
export const asM = m => Math.round(m) + ' m';
const standing = S => onWheels(S) && S.air.ias < 3;

/* ---------------- where the current comes from ---------------- */
const HEAVY = ['gyro1', 'gyro2', 'conePwr', 'hydPump', 'trimPwr', 'arcPwr', 'radAlt', 'rsbnPwr', 'fdsPwr', 'apPwr', 'apPitch', 'irHeat', 'sightPwr', 'srzoPwr'];
const load = S => HEAVY.filter(id => on(S, id)).length + (S.sw.radarMode === 'off' ? 0 : 2);
const TOO_MUCH = 5;                                                         // of those while the starter turns, and the start breaks off

/* ---------------- what the dials read ---------------- */
/* needle 1, the first compressor: 35 % when needle 2 is at 50, and level with it at 100. The sound in the sheet turns it the same way */
export const n1 = S => { const n = E(S).n2; return n < 50 ? n * .7 : 35 + (n - 50) * 1.3 + (E(S).ab ? 1.8 : 0); }, n2 = S => E(S).n2;
const IDLE = 50.2, TOP = 101.2, AT = { taxi: 73.1, lnd: 84.6, final: 88.5, mil: 96.2, afb: TOP };            // needle 2 where the throttle puts it: needle 1 at 65, 80, 85, 95, 101.5
const gas = S => AT[S.sw.throttle] ? (AT[S.sw.throttle] - IDLE) / (TOP - IDLE) : 0;
export const egt = S => S.power ? E(S).egt : 0;                             // °C: the scale begins at 300, its needle rests on the dot under that
export const oil = S => !S.power ? 0 : E(S).n2 < 50 ? E(S).n2 / 50 * 2 : 2 + (E(S).n2 - 50) / 52 * 2;       // kg/cm2: 2 at idle, 3 to 4 in the air
export const boosterP = S => S.power ? Math.max(S.hyd.booster, S.aux) : 0, mainP = S => S.power ? S.hyd.main : 0;                 // kg/cm2
/* It cannot measure what is in the tanks. It counts down from what somebody has set with the knob */
export const fuelShown = S => clamp(S.fuel + (S.sw.fuelAdj === 'set' ? 0 : 900), 0, 6000);
export const flapDeg = S => Math.round(S.flaps * 45);
export const sps = S => S.sw.spsSw === 'auto' && S.flaps > .9 && E(S).n2 > 70;                  // air blown over the landing flaps
export const radAltOn = S => ac(S) && on(S, 'radAlt');                      // over 600 m the needle hides at the foot of the dial
export const aoaWarn = S => S.power && S.air.aoa >= 28;                      // the two red lamps beside the sight
export const breath = S => S.power ? Math.floor(S.t / 2.4) % 2 : 0;         // the two white lungs open and shut
export const clock = S => { const s = 9 * 3600 + 5 * 60 + Math.floor(S.t); return { h: s / 3600 % 12, m: s / 60 % 60, s: s % 60 }; };     // wound by hand: it runs in a dead jet too

/* the horizon, KPP: its gyro lies on its side until it has run up */
const kppGyro = S => S.sw.gyroSel === 'main' ? 1 : 2;
export const kppOk = S => S.lean[kppGyro(S)] === 0;
export const kpp = S => { const l = S.lean[kppGyro(S)]; return { pitch: S.air.pitch - 13 * l, bank: S.air.bank + 24 * l }; };
export const gyros = S => S.lean[1] === 0 && S.lean[2] === 0;
export const gyroWait = S => on(S, 'gyro1') && on(S, 'gyro2') && !gyros(S) ? `The gyros are running up: ${Math.ceil(Math.max(S.lean[1], S.lean[2]) * SPIN)} s to go.` : '';
export const gyroNeeds = S => !S.power ? 'battSw' : !ac(S) ? 'acGen' : !on(S, 'gyro1') ? 'gyro1' : !on(S, 'gyro2') ? 'gyro2' : '';
const SPIN = 30;
/* the course dial, NPP: its card stands wherever it stopped until the FDS button turns it on to the magnetic heading */
const nppLive = S => gyros(S) && ac(S) && on(S, 'fdsPwr');
export const nppHdg = S => (((nppLive(S) ? S.air.hdg + S.off : S.card) % 360) + 360) % 360;
export const nppOk = S => nppLive(S) && !S.slew && Math.abs(S.off) < .5;
export const nppNeeds = S => nppOk(S) || S.slew ? '' : gyroNeeds(S) || (!on(S, 'fdsPwr') ? 'fdsPwr' : gyros(S) ? 'fdsBtn' : '');
export const nppSays = S => String(Math.round(nppHdg(S)) % 360).padStart(3, '0') + '\u00b0' + (nppOk(S) ? '' : ', not aligned');
/* its two white flags: no localizer (K), no glide path (G). Nobody lands on instruments here, so both stay out */
export const flags = () => ({ k: 1, g: 1 });
export const arcBrg = S => ac(S) && on(S, 'arcPwr') ? 125 : null;             // where the thin needle points: a beacon to the south-east, or nowhere
export const turnNeedle = S => S.lean[2] === 0 ? S.air.bank : 0;

/* ---------------- what a step still needs ---------------- each gives the id of the switch to see to next, or nothing */
const PAST = S => S.sw.throttle !== 'off';
export function startNeeds(S) {
  const e = E(S);
  if (e.lit) return '';
  if (!S.power) return 'battSw';
  if (!on(S, 'apuSw')) return 'apuSw';
  if (!PAST(S)) return S.sw.throttleLock === 'locked' ? 'throttleLock' : 'throttle';
  if (!on(S, 'pumpDisp')) return 'pumpDisp';
  if (S.sw.startMode !== 'normal') return 'startMode';
  if (S.on.starter || e.started && !S.abort) return '';
  if (load(S) >= TOO_MUCH) return HEAVY.find(id => on(S, id)) || 'radarMode';
  return 'startBtn';
}
export const startWait = S => { const e = E(S); return !e.lit && !S.on.starter || e.n2 >= 49.4 ? '' : `Running up by itself: needle 2 at ${Math.round(e.n2)}\u00a0%.`; };
export const radioNeeds = S => !S.power ? 'battSw' : !on(S, 'radioPwr') ? 'radioPwr' : S.sw.radioVol === 'min' ? 'radioVol' : S.sw.radioCh !== TOWER ? 'radioCh' : '';
export const radioWait = S => on(S, 'radioPwr') && !S.tm.radio.ok ? 'The radio is warming up: 5 seconds.' : '';
export const canopySealed = S => S.canopy === 0 && S.sw.canopyLock === 'locked' && S.sw.canopySeal === 'sealed';
export const canopyNeeds = S => S.sw.canopy !== 'closed' ? 'canopy' : S.canopy > 0 ? '' : S.sw.canopyLock !== 'locked' ? 'canopyLock' : S.sw.canopySeal !== 'sealed' ? 'canopySeal' : '';

/* ---------------- the beacons on the way in ----------------
   The jet is over the outer one, 4 km out, at 300 m, and over the inner one, 1 km out, at 80 m. The lamp burns
   while it is there, and not on the way up after a takeoff. The tone is the usual one of Russian beacons, not a figure from the guide: long beeps, then short ones. */
export function marker(S) {
  const h = height(S);
  return S.gear !== 1 || S.flaps < .3 || S.air.ias < 100 || S.air.vs > 200 ? '' : h > 293 && h < 307 ? 'outer' : h > 74 && h < 86 ? 'inner' : '';
}
export const BEEP = { outer: { hz: 3000, on: .38, off: .12 }, inner: { hz: 3000, on: .09, off: .08 } };
export const markerTone = S => S.power && on(S, 'arcPwr') && BEEP[marker(S)] || null;

/* ---------------- the lamps ---------------- words, colour and order as they are in the cockpit */
export const WARN = [['engStart', 'ENGINE|START', 'red'], ['dispTk', 'DISP TK|EMPTY', 'red'], ['afb', 'AFB'], ['afb2', 'SECOND|AFB'], ['dcGenLt', 'DC|GEN', 'red'], ['acGenLt', 'AC|GEN', 'red'], ['fire', 'FIRE', 'red'], ['nozzle', 'NOZZLE|OPEN'], ['boosterLt', 'BOOSTER|PRESSURE', 'yellow'], ['hydLt', 'HYDRAULIC|PRESSURE', 'yellow']];      // a row at a time
export const LEFT = [['marker', 'MARKER', 'red'], ['coneOut', 'INLET|CONE OUT'], ['stabOn', 'STABILIZER|ON'], ['trimLt', 'TRIM|NEUTRAL']];
export const FUEL = [['podsW', 'FUEL PODS|EMPTY W'], ['group1', 'FUEL TANK|N\u00b01 GR'], ['fuel450', 'FUEL|450L', 'red'], ['group3', 'FUEL TANK|N\u00b03 GR']];
export const STORES = [['ub3', 'UB POD|EMPTY 3'], ['ub1', 'UB POD|EMPTY 1'], ['ub2', 'UB POD 2|EMPTY'], ['ub4', 'UB POD 4|EMPTY'], ['podsA', 'FUEL PODS|EMPTY A'], ['pyl1', 'PYLON 1|INNER'], ['pyl3', 'PYLON 3|OUTER'], ['jatoR', 'JATO|RIGHT'], ['tank', 'CENTER|FUELTANK'], ['pyl2', 'PYLON 2|INNER'], ['pyl4', 'PYLON 4|OUTER'], ['jatoL', 'JATO|LEFT']];       // three columns of four
export const GEAR = [['gearWarn', 'GEAR|DOWN', 'red'], ['flapsOut', 'FLAPS|OUT'], ['airbrake', 'AIRBRAKE|OUT']];
export const says = (S, list, none = 'all dark') => list.filter(([k]) => S.caution[k]).map(([, w]) => w.replace('|', ' ')).join(', ') || none;
export const gearSays = S => (!S.power ? 'dark' : S.gear === 1 ? 'three green' : S.gear === 0 ? 'three red' : 'wheels moving, no light') + GEAR.filter(([k]) => S.caution[k]).map(([, w]) => ', ' + w.replace('|', ' ')).join('');
export const sightLampsSay = S => says(S, [['lnch', 'LNCH'], ['lockLt', 'LOCK'], ['egress', 'EGRESS']], 'all out');

const lamp = f => S => S.power && !!f(S), never = () => false;
const SORC = S => !canopySealed(S) || S.hyd.main < 160 || S.fuel < 450 || S.fp < 1;

export const sys = makeSystems({
  power: S => on(S, 'battSw') || E(S).gen,
  fuel: FULL,
  air: { units: false, metric: true, taxi: true, hdg: STAND },
  engines: [{
    key: 'E',
    crank: S => S.on.starter,
    fuel: S => PAST(S) && S.fp > 0 && !S.abort,
    spark: S => S.sw.startMode === 'normal' || E(S).lit,
    lever: S => S.gas,
    burner: S => S.sw.throttle === 'afb' && on(S, 'afbSw') && E(S).n2 > 95,
    motor: 22, lightMin: 12, spool: 15, idle: IDLE, mil: TOP, toIdle: 35, genAt: 46,
    egt: [670, 390, 700, 760], ff: [650, 4700, 19000],                        // °C, litres an hour
  }],
  genOn: S => on(S, 'dcGen'),
  latch: {
    /* the motor on the engine. It lets go by itself when the engine idles, or after a minute and more of nothing */
    starter: {
      on: S => S.sw.startBtn === 'in' && S.power && on(S, 'apuSw') && PAST(S) && E(S).n2 < 45 && !S.abort && load(S) < TOO_MUCH,
      off: S => !S.power || !on(S, 'apuSw') || !PAST(S) || E(S).n2 >= 49.4 || S.abort || S.tm.crank.ok,
    },
  },
  timers: {
    radio: { need: 5, run: S => has(S, 'radioPwr'), clear: S => !has(S, 'radioPwr') },
    crank: { need: 75, run: S => S.on.starter, clear: S => !S.on.starter },
    radar: { need: 180, run: S => ac(S) && S.sw.radarMode !== 'off', clear: S => S.radarOff > 60 },      // and it stays warm for a minute
  },
  hyd: { main: ['E', 210], booster: ['E', 200] },
  gear: S => S.legs > .5, gearTime: 7,
  /* without pressure, or with no button down, they stay where they are */
  flaps: S => S.hyd.main < 60 ? S.flaps : S.sw.flapLand === 'in' ? 1 : S.sw.flapTo === 'in' ? 25 / 45 : S.sw.flapUp === 'in' ? 0 : S.flaps,
  springs: { elevTrim: { to: 'centre', after: 1.2 } },
  lamps: {
    engStart: lamp(S => S.on.starter || S.smoke > 0),
    dispTk: lamp(S => S.fp < 1 || S.disp < 80),
    afb: lamp(S => E(S).ab),
    afb2: lamp(S => E(S).ab && on(S, 'secondAfb') && metres(S) < 4000),
    dcGenLt: lamp(S => !E(S).gen), acGenLt: lamp(S => !acGen(S)),
    fire: never,
    nozzle: lamp(S => E(S).ab || E(S).n2 < 72),                             // wide open at idle, and in burner
    boosterLt: lamp(S => boosterP(S) < 165), hydLt: lamp(S => mainP(S) < 165),
    oilLt: lamp(S => oil(S) < 1),
    sorc: lamp(SORC),
    marker: lamp(S => on(S, 'arcPwr') && marker(S)),
    coneOut: lamp(S => S.cone > 3),
    stabOn: lamp(S => S.aru <= 450),
    trimLt: lamp(S => S.trim === 0),
    podsW: lamp(S => S.fuel < FULL - BELLY),
    /* the tanks are emptied by air from the engine: until that is there group 1 says it gives nothing, as in the guide's picture of a start */
    group1: lamp(S => S.fuel < 900 || !on(S, 'pump1') || E(S).n2 < 45), fuel450: lamp(S => S.fuel < 450), group3: lamp(S => S.fuel < 300 || !on(S, 'pump3')),
    cage: lamp(S => (on(S, 'gyro1') || on(S, 'gyro2')) && !gyros(S)),
    arrest: lamp(S => ac(S) && on(S, 'gyro' + kppGyro(S)) && !kppOk(S)),
    sealLt: lamp(S => !canopySealed(S)),                                    // the small red glass under the cap on the canopy rail
    danger: never,                                                          // its height is set on the pedestal, at OFF here
    green: lamp(S => S.gear === 1), red: lamp(S => S.gear === 0),
    gearWarn: lamp(S => S.gear === 0 && S.flaps > 0), flapsOut: lamp(S => S.flaps > 0), airbrake: never,
    stab: lamp(S => S.stab),
    lnch: S => S.strike ? groundLnch(S) : fight.sees(S), r60: S => fight.sees(S) && fight.typeOf(S) === 'r60', lockLt: S => has(S, 'sightPwr') && locked(S),
    /* not only for a collision: in DCS it burns for as long as the sight has neither a range nor a missile that sees (17 pictures, pages 162 to 267) */
    egress: S => S.strike ? groundEgress(S) : has(S, 'sightPwr') && !fight.sees(S) && (!locked(S) || fight.range(S) < .8),
    alk1: never, alk2: never,                                               // 55-1 and 55-2, for a missile we do not carry
    sua: aoaWarn,
    ub1: lamp(S => fight.spent(S, 1)), ub2: lamp(S => fight.spent(S, 2)), ub3: lamp(S => fight.spent(S, 3)), ub4: lamp(S => fight.spent(S, 4)),
    podsA: lamp(() => true), jatoL: never, jatoR: never,                     // no fuel pods under the wings, and the lamp burns: so it does in every picture of the guide
    tank: lamp(S => S.tank), pyl1: S => has(S, 'pyl12') && fight.hangs(S, 1), pyl2: S => has(S, 'pyl12') && fight.hangs(S, 2), pyl3: S => has(S, 'pyl34') && fight.hangs(S, 3), pyl4: S => has(S, 'pyl34') && fight.hangs(S, 4),
    armed: lamp(S => on(S, 'bombArm')), upkSt: S => fight.upkReady(S),
    radErr: never, radLow: lamp(S => S.sw.radarMode !== 'off' && S.sw.radarLow !== 'off'), radBeam: fight.beamOn,
    iffTr: S => has(S, 'srzoPwr'), iffCod: never, iffDec: S => has(S, 'srzoPwr') && S.iff > 0,
    atcResp: S => ac(S) && on(S, 'atcPwr'), rsbnLt: S => ac(S) && on(S, 'rsbnPwr') && height(S) > 200,        // a signal, once it is up in the air
    gunReady: fight.gunReady,
  },
  warn: ['engStart', 'dispTk', 'dcGenLt', 'acGenLt', 'boosterLt', 'hydLt', 'oilLt', 'sorc', 'cage', 'gearWarn', 'marker', 'fuel450'],

  state: () => ({
    gas: 0, volts: 0, charge: 4.4, gpu: false, abort: false, fp: 0, disp: 200, aux: 0,
    thr: 'off', lev: 'neutral', legs: 1, trim: 0, push: 0, cone: 0, aru: 450,
    lean: { 1: 1, 2: 1 }, card: 190, off: 130, slew: false, stab: false,
    air13: 13, aux13: 13, brake: 0, canopy: 1, chute: 'in', cleared: '', beacon: '',
    radarOff: 99, ...fight.arms(),
  }),

  on: {
    /* the stop lever: locked, the throttle neither leaves STOP nor gets back there */
    throttle(sim, to) {
      const S = sim.S, over = (S.thr === 'off') !== (to === 'off');
      if (over && S.sw.throttleLock === 'locked') { sim.set('throttle', S.thr); return sim.emit('The stop lever behind the throttle is LOCKED: unlock it first.', 'warn'); }
      S.thr = to;
      if (over && to === 'off' && airborne(S)) sim.emit('That shuts the engine off, and you are flying. Bring it back to where it was.', 'warn');
      if (S.chocks && ['taxi', 'lnd', 'final', 'mil', 'afb'].includes(to)) sim.emit('The chocks hold the wheels. Have them taken away first.', 'warn');
    },
    startBtn: pressed((sim, S) => {
      const no = !S.power ? 'There is no power: the battery first.' : E(S).lit && E(S).n2 > 45 ? 'The engine is running already.' : !on(S, 'apuSw') ? 'The starter is dead: ENG APU is off.' : !PAST(S) ? 'The throttle is still at STOP. It belongs at MIN.' : load(S) >= TOO_MUCH ? 'Too much is switched on for a start: the battery cannot carry it.' : '';
      if (no) return sim.emit(no, 'warn');
      S.abort = false;
    }),
    pumpDisp(sim, to) { if (to === 'off' && E(sim.S).lit) sim.emit('That pump feeds the engine: without it the engine goes out in a few seconds.', 'warn'); },
    apPwr(sim, to) { if (to === 'on' && !gyros(sim.S)) sim.emit('Early: the autopilot leans on gyros that still lie on their sides. Wait for the red lamp to go out.', 'warn'); },
    fdsBtn: pressed((sim, S) => {
      if (nppLive(S)) S.slew = true;
      else sim.emit(!on(S, 'fdsPwr') ? 'The card does not move: FDS is off.' : 'The card does not move: the gyros are not up yet.', 'warn');
    }),
    sauStab: pressed((sim, S) => {
      if (!has(S, 'apPwr')) sim.emit('The autopilot has no power: AP is off.', 'warn');
      else if (!airborne(S)) sim.emit('Not on the ground: STAB is for flying.', 'warn');
      else S.stab = true;
    }),
    apOff: pressed((sim, S) => { S.stab = false; }),
    /* the bar across the lever's slot */
    gearLock(sim, to) { const S = sim.S; if (to === 'locked' && S.lev !== 'neutral') { sim.set('gearLock', 'unlocked'); sim.emit('The bar only drops with the gear lever at NEUTRAL.', 'warn'); } },
    gearLever(sim, to) {
      const S = sim.S;
      if (to === S.lev) return;
      const no = S.sw.gearLock === 'locked' ? 'The lock bar lies across the gear lever: swing it up first.' : to === 'up' && !airborne(S) ? 'You are on the wheels: the lever stays off RETRACT until you fly.' : '';
      if (no) { sim.set('gearLever', S.lev); return sim.emit(no, 'warn'); }
      S.lev = to;
      if (to === 'down' && kmh(S) > 610) sim.emit('Too fast for the gear: 600 km/h at most.', 'warn');
    },
    flapUp: flap('flapUp'), flapTo: flap('flapTo'), flapLand: flap('flapLand'),
    /* a push takes it a little to one side. On the way back it stops in the middle: `push` is where it was then */
    elevTrim(sim, to) { if (to !== 'centre') sim.S.push = sim.S.trim; },
    canopy(sim, to) {
      const S = sim.S;
      if (to !== 'open') return;
      if (!standing(S)) { sim.set('canopy', 'closed'); return sim.emit('Not while the jet moves: the canopy stays shut.', 'warn'); }
      if (S.sw.canopySeal === 'sealed' || S.sw.canopyLock === 'locked') sim.emit('It does not move: the seal and the lock still hold the canopy.', 'warn');
    },
    canopyLock(sim, to) { if (to === 'locked' && sim.S.canopy > 0) sim.emit('The hooks catch nothing: the canopy is not shut yet.', 'warn'); },
    canopySeal(sim, to) { if (to === 'sealed' && (sim.S.canopy > 0 || sim.S.sw.canopyLock !== 'locked')) sim.emit('The hose has nothing to press against: shut and lock the canopy first.', 'warn'); },
    wheelBrake(sim, to) {
      if (to === 'held') sim.S.air13 = Math.max(0, sim.S.air13 - .12);          // every push costs a little
      if (to === 'held' && sim.S.air13 < 1) sim.emit('No air left, so no brakes. The EMER BRAKE lever would give you half.', 'warn');
      else if (to === 'held' && onWheels(sim.S) && kmh(sim.S) > 305) sim.emit('Too fast for the brakes: above 300 km/h the tyres burst.', 'warn');
    },
    chuteOut: pressed((sim, S) => {
      if (S.chute !== 'in') return sim.emit(S.chute === 'out' ? 'The chute is out already.' : 'The chute has gone.', 'warn');
      if (!onWheels(S)) return sim.emit('Not in the air: both main wheels on the ground first.', 'warn');
      if (kmh(S) > 325) return sim.emit('Too fast: above 320 km/h its cable snaps.', 'warn');
      if (S.air.ias < 30) return sim.emit('You are too slow for it to open.', 'warn');
      if (S.air13 < 1) return sim.emit('The doors of its box stay shut: no air left.', 'warn');
      S.chute = 'out'; S.air13 = Math.max(0, S.air13 - .4); sim.emit('The chute is out.', 'good');
    }),
    chuteDrop: pressed((sim, S) => {
      if (S.sw.chuteCover !== 'open') return sim.emit('The cover is shut over the button.', 'warn');
      if (S.chute === 'in') return sim.emit('Nothing to drop: the chute is still packed.', 'warn');
      if (kmh(S) > 60) return sim.emit('Not yet: it still brakes you. Down to walking pace first.', 'warn');
      if (S.chute === 'out') { S.chute = 'gone'; sim.emit('The mirror shows it lying behind you.', 'good'); }
    }),
    /* radar and missile */
    radarMode(sim, to) { const S = sim.S; if (to === 'on' && ac(S) && !S.tm.radar.ok && !S.strike) sim.emit('The radar is not warm: 3 minutes at STANDBY at least, or there is no cue on the screen.', 'warn'); },
    radIff: pressed((sim, S) => {
      if (!radarUp(S)) return sim.emit('Nothing to ask: the radar is not searching.', 'warn');
      if (locked(S)) return sim.emit('It only asks before the lock.', 'warn');
      if (!has(S, 'srzoPwr') || !has(S, 'typ81')) return sim.emit(`No question goes out: ${has(S, 'srzoPwr') ? 'TYP.81' : 'SRZO'} is off.`, 'warn');
      S.iff = 4 * (S.rate || 1);                                              // the answer is there while the button is held, and here a moment longer
    }),
    twistGrip: pressed((sim, S) => {
      if (!radarUp(S)) return sim.emit('There is no cue to move: the radar is not searching.', 'warn');
      if (!S.fight.foes.length || fight.down(S)) return sim.emit('Nothing there to put it over.', 'warn');
      S.cue = true;
    }),
    radLock: pressed((sim, S) => {
      if (locked(S)) return;
      if (!radarUp(S) || !S.fight.foes.length || fight.down(S)) return sim.emit('The radar has nothing to lock.', 'warn');
      if (!fight.cued(S)) return sim.emit('The cue is not over him: turn the twist grip first.', 'warn');
      if (!fight.centred(S)) return sim.emit('He is outside the narrow rectangle: turn the jet towards him first.', 'warn');
      S.lock = true;
    }),
    /* the red bar and the switch under it: nobody gets at the switch with the bar shut, and the bar shuts on a switch that is down */
    bombCover(sim, to) { if (to === 'closed') sim.set('bombArm', 'off'); },
    bombArm(sim, to) { if (to === 'on' && sim.S.sw.bombCover !== 'open') sim.set('bombCover', 'open'); },
    jettIn: pressed(sim => fight.jettison(sim, [1, 2], 'jettInCover')), jettOut: pressed(sim => fight.jettison(sim, [3, 4], 'jettOutCover')), tankDrop: pressed(fight.dropTank),
    upkLoad: pressed(fight.upkReload),
    radReset: pressed((sim, S) => { S.lock = S.cue = false; }),
    wpnRel: pressed(fight.release), gunLoad: pressed(fight.reload), trigger: pressed(fight.squeeze), asoBtn: pressed(fight.dispense),
  },

  tick(sim, dt, real) {
    const S = sim.S, L = S.sw, e = E(S), p = S.power, hyd = S.hyd.main > 60;
    /* On a speeded-up clock what is carried along runs out as it does at 1x: reading and clicking take as long as ever */
    const used = real > 0 ? Math.min(dt, real) : dt;
    S.fuel += e.ff / 3600 * (dt - used);
    S.gas = toward(S.gas, gas(S), dt / (gas(S) > S.gas ? 11 : 6));              // it takes its time: a dozen seconds from idle to full
    /* electricity */
    if (S.on.starter && load(S) >= TOO_MUCH) { S.abort = true; sim.emit('Too much switched on: the voltage drops and the start breaks off. Switch the extras off and start again.', 'warn'); }
    const v = !p ? 0 : e.gen ? 28.5 : S.gpu ? 28 : S.on.starter ? 21.5 - load(S) * .4 : Math.max(24.6, 25.6 - load(S) * .06 - (on(S, 'battHeat') ? 0 : .5));
    S.volts = toward(S.volts, v, 30 * dt);
    S.charge = clamp(S.charge + (e.gen || p && S.gpu ? .01 : p ? S.on.starter ? -.02 : -.0004 : 0) * dt, 2, 4.4);
    /* the fuel pressure at the engine, and the tank it comes from, which the two groups fill */
    const feeds = p && on(S, 'pumpDisp') && S.disp > 0 && S.fuel > 0;
    S.fp = toward(S.fp, feeds ? 1 : 0, dt / (feeds ? 1 : 8));
    S.disp = clamp(S.disp + (p ? (on(S, 'pump1') ? 4 : 0) + (on(S, 'pump3') ? 4 : 0) : 0) * dt - e.ff / 3600 * dt, 0, 200);
    /* the electric pump keeps up the pressure for the controls by itself */
    S.aux = toward(S.aux, has(S, 'hydPump') ? 185 : 0, 60 * dt);
    /* gyros: they stand up in half a minute, and lie down slowly when the current is gone */
    for (const k of [1, 2]) S.lean[k] = toward(S.lean[k], ac(S) && on(S, 'gyro' + k) ? 0 : 1, dt / (ac(S) && on(S, 'gyro' + k) ? SPIN : 45));
    if (!nppLive(S)) { S.slew = false; if (Math.abs(S.card - S.air.hdg - S.off) > .5) S.off = S.card - S.air.hdg; }
    else { if (S.slew) { S.off = toward(S.off, 0, 32 * dt); if (S.off === 0) S.slew = false; } S.card = S.air.hdg + S.off; }
    if (!has(S, 'apPwr')) S.stab = false;
    /* Trim: it runs while the switch is held, and stops in the middle on its way back */
    if (has(S, 'trimPwr') && L.elevTrim !== 'centre') { const way = L.elevTrim === 'noseup' ? 1 : -1; S.trim = S.push * way < 0 ? toward(S.trim, 0, .3 * dt) : clamp(S.trim + .3 * dt * way, -1, 1); }
    /* nose cone and tail. The cone comes out with the wheels up; the tail has its long arm up to 450 km/h and its short one from 850 */
    if (has(S, 'conePwr') && hyd) S.cone = toward(S.cone, L.coneCtl === 'auto' && S.gear < .5 ? 6 + Math.max(0, S.air.mach - 1.4) * 60 : 0, 4 * dt);
    if (p && L.aruMode === 'auto') S.aru = toward(S.aru, clamp(kmh(S) - Math.max(0, metres(S) - 3000) * .03, 450, 850), 120 * dt);
    /* the wheels. In the middle the lever holds them where they are. Left at UP it keeps the brakes on, and that costs air */
    if (hyd && L.gearLever === 'down') S.legs = toward(S.legs, 1, dt / 7);
    if (hyd && L.gearLever === 'up' && airborne(S)) S.legs = toward(S.legs, 0, dt / 7);
    S.gear = S.legs;
    const held = L.wheelBrake === 'held', auto = L.gearLever === 'up' && on(S, 'gearBrake');
    S.air13 = Math.max(0, S.air13 - used * (auto ? .05 : 0));
    S.brake = toward(S.brake, S.air13 < 1 ? 0 : held ? 10 : auto ? 8 : 0, 14 * dt);
    /* No nosewheel steering: the lever on the stick brakes, and the pedal decides which wheel. Round to the runway, or back */
    if (held && S.air13 >= 1 && L.pedals !== 'centre' && onWheels(S) && S.air.ias > 2 && S.air.ias < 40 && L.noseBrake === 'off') S.air.hdg = toward(S.air.hdg, L.pedals === 'right' ? RUNWAY : STAND, (Math.abs(S.air.hdg - (L.pedals === 'right' ? RUNWAY : STAND)) <= 40 ? 5 : 0) * dt);
    /* canopy */
    if (L.canopy === 'closed') S.canopy = toward(S.canopy, 0, dt / 3);
    else if (L.canopyLock !== 'locked' && L.canopySeal !== 'sealed') S.canopy = toward(S.canopy, 1, dt / 3);
    /* the beacons under the way in */
    const m = marker(S);
    if (m && m !== S.beacon && S.caution.marker) sim.emit(m === 'outer' ? 'Long beeps in the headset: the outer marker, 4 km to go.' : 'Quick beeps in the headset: the inner marker, 1 km to go.', 'good');
    if (S.caution.marker || !m) S.beacon = m;
    /* radar: alcohol cools it, and boils away for as long as it is warm */
    S.radarOff = L.radarMode === 'off' || !ac(S) ? Math.min(99, S.radarOff + dt) : 0;
    if (ac(S) && L.radarMode !== 'off') S.cool = Math.max(0, S.cool - used * (L.radarMode === 'on' ? 1.65 : 1));
    fight.fight(sim, dt, real);
  },

  radio: {
    /* the tower, on its channel */
    towerStart: tower((S, sim) => {
      if (E(S).lit) return sim.emit('Your engine is running already.', 'warn');
      S.cleared = 'start'; sim.emit('Ground: Tower. Cleared to start.', 'good');
    }),
    towerTaxi: tower((S, sim) => {
      if (!E(S).lit) return sim.emit('Start the engine first.', 'warn');
      if (S.gpu) return sim.emit('The power cable is still on the jet. Have it taken off first.', 'warn');
      S.cleared = 'taxi'; sim.emit('Ground: Tower. Cleared to taxi, runway zero nine.', 'good');
    }),
    /* the men on the stand */
    gpuOn: crew((S, sim) => { S.gpu = true; sim.emit('Ground: power is on the jet.', 'good'); }),
    gpuOff: crew((S, sim) => { S.gpu = false; sim.emit('Ground: power is off the jet.', 'good'); }),
    chocksOut: crew((S, sim) => { S.chocks = false; sim.emit('Ground: chocks are out.', 'good'); }),
    chocksIn: crew((S, sim) => { S.chocks = true; sim.emit('Ground: chocks are in.', 'good'); }),
    refill: crew((S, sim) => { S.air13 = S.aux13 = 13; S.cool = 37 * 60; sim.emit('Ground: air and radar coolant are full.', 'good'); }),
  },

  /* found on its wheels or in the air, with all the starting up behind it */
  ready(sim, kind) {
    const S = sim.S, L = S.sw, up = kind === 'flight', back = !up && L.gearLever === 'down', none = { t: 0, ok: false };
    Object.assign(S, { thr: L.throttle, lev: L.gearLever, legs: up ? 0 : 1, gear: up ? 0 : 1, volts: 28.5, aux: 185, fp: 1, abort: false, lean: { 1: 0, 2: 0 }, card: S.air.hdg, off: 0, slew: false,
      canopy: 0, cone: up ? 6 : 0, aru: up ? 600 : 450, trim: up || back ? 0 : -.3, chocks: !up && !back, stab: false, cleared: 'taxi', radarOff: L.radarMode === 'off' ? 99 : 0,
      fuel: up ? metres(S) > 3500 ? 2400 : 1500 : back ? 1250 : FULL - 60, air13: up ? 12.4 : back ? 11.2 : 12.8, cool: up ? 25 * 60 : back ? 12 * 60 : 33 * 60, chute: back ? 'gone' : 'in' });
    S.on.starter = false;
    S.gas = gas(S); E(S).n2 = IDLE + (TOP - IDLE) * S.gas; E(S).egt = 390 + 310 * S.gas;
    Object.assign(S.tm.crank, none);
    if (L.radarMode === 'off') Object.assign(S.tm.radar, none);
    fight.scene(sim);
  },
  /* What there is to hear. A jack without pressure stays put and makes no noise */
  hear: S => ({
    avionics: S.power ? .12 + load(S) * .045 : 0, air: S.power && E(S).n2 > 45 && S.canopy === 0 ? 1 : 0, cart: S.gpu ? 1 : 0, canopy: S.canopy,
    flaps: S.hyd.main > 60 ? S.flaps : null, gear: S.hyd.main > 60 ? S.gear : null, brake: null,
  }),
  /* a heat seeker in the headset: a rough growl while it looks, a clean tone when it sees something hot. An R-3R says nothing until its head is ready */
  seeker: S => airborne(S) ? fight.tone(S) : null,
  marks: fight.marks,

  running: {
    inv1: 'on', inv2: 'on', battHeat: 'on', battSw: 'on', dcGen: 'on', acGen: 'on', pump1: 'on', pump3: 'on', pumpDisp: 'on', radioPwr: 'on', radioVol: 'mid', radioCh: TOWER, fireExt: 'on', apuSw: 'on', throttleLock: 'unlocked', throttle: 'past',
    gyro1: 'on', gyro2: 'on', conePwr: 'on', hydPump: 'on', trimPwr: 'on', arcPwr: 'on', radAlt: 'on', rsbnPwr: 'on', gyroSel: 'main', fdsPwr: 'on', apPwr: 'on', apPitch: 'on',
    irHeat: 'on', pyl12: 'on', pyl34: 'on', fltRec: 'on', gunPwr: 'on', sightPwr: 'on', camPwr: 'on', srzoPwr: 'on', atcPwr: 'on', typ81: 'on', rwrPwr: 'on', radarMode: 'stby', pipper: 'on', pipperBrt: 'mid', netSw: 'on', netBrt: 'mid',
    canopy: 'closed', canopyLock: 'locked', canopySeal: 'sealed', gearLock: 'unlocked', pitotHeat: 'on', pitotHeatE: 'on',
  },
  flight: { throttle: 'mil', navLights: 'normal' },
});

/* The three flap buttons: one stays down until the next is pushed, or until it is pushed again */
function flap(id) {
  return (sim, to) => {
    if (to !== 'in') return;
    for (const k of ['flapUp', 'flapTo', 'flapLand']) if (k !== id) sim.set(k, 'out');
    if (id !== 'flapUp' && kmh(sim.S) > 520) sim.emit('Too fast for the flaps: below 500 km/h first.', 'warn');
  };
}
function crew(f) { return sim => { if (!onWheels(sim.S)) sim.emit('Nobody answers: they are on the ground, and you are not.', 'warn'); else if (!standing(sim.S)) sim.emit('Not while the jet rolls. Stop first.', 'warn'); else f(sim.S, sim); }; }
function tower(f) {
  return sim => {
    const S = sim.S;
    if (!has(S, 'radioPwr')) sim.emit('Nothing in the headset: the radio has no power.', 'warn');
    else if (!S.tm.radio.ok) sim.emit('The radio is still warming up.', 'warn');
    else if (S.sw.radioCh !== TOWER) sim.emit('Nobody answers on this channel. Senaki is on 16.', 'warn');
    else if (!onWheels(S)) sim.emit('That is for a jet on the ground.', 'warn');
    else if (!standing(S)) sim.emit('You are rolling already.', 'warn');
    else f(S, sim);
  };
}
