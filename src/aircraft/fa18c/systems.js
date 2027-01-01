/* ============================================================
   F/A-18C HORNET · SYSTEMS
   Everything physical: battery and generators, the APU, the two F404s,
   hydraulics, the INS alignment and the bleed air the fire test steals.
   The core sim knows none of it — it calls initState / beforeChange /
   onChange / tick and reads whatever we leave on the state object.

   The numbers are DCS numbers, not NATOPS ones, because that is what the
   student is about to sit in front of: ground idle 65% N2, a light-off
   above 25%, EGT peaking around 600 °C on a healthy start, generators
   online near 55%. Where the guide gives a figure it wins.
   ============================================================ */

import { clamp, approach, runDown } from '../../core/sim.js';
import { parked } from '../../core/flight.js';
import { scale } from '../../core/glyphs.js';
import { pressButton, KNOB, POWER_UP, onLine, toAlign } from './pushbuttons.js';
import { ufc } from './ufc.js';
import { ufcPress } from './sms.js';
import { gpsType, gpsUndesignate } from './gps.js';
import { mavCage } from './mav.js';
import { TWINS } from './controls.js';
import * as combat from './combat.js';

/* ---------------- engine constants ---------------- */
const MOTOR_N2   = 25;    // what the ATS can motor to on APU air
const LIGHT_MIN  = 24;    // below this a throttle to IDLE is a hung start
const BLOW_OUT   = 10;    // cranking that clears the fuel of a hung start; NATOPS 13.1 takes three minutes over it
const IDLE_N2    = 65;    // ground idle, guide says 60-65
const HALF_N2    = 82;    // what holds 350 kt level, or 8.1 degrees round the pattern
const MIL_N2     = 98;
const FLIGHT_IDLE = 70;   // the idle stop sits higher with the weight off the wheels
const GEN_ONLINE = 55;    // generator picks up here, and its caution goes out
/* What the engine page of NATOPS allows, warm and at sea level: 420 to 900 lb an
   hour and 190 to 590 degrees at idle, 6,000 to 12,500 and 715 to 880 at MIL.
   Main engine flow only; the afterburner is not shown. */
const FLOW = scale([[0, 0], [20, 300], [60, 620], [65, 700], [80, 2300], [95, 5200], [98, 7000], [100, 7800]]);
const HEAT = scale([[60, 320], [65, 320], [80, 560], [95, 760], [98, 800], [100, 830]]);
const BURNER = 24000;     // what the afterburner drinks on top of that, at sea level
const EGT_LIMIT  = 750;   // guide: do not exceed until it stabilises

/* ---------------- APU ---------------- */
const APU_SPOOL = 12;     // seconds from switch ON to the green READY light
const APU_COOL  = 60;     // it shuts itself down this long after the second engine

/* ---------------- INS ----------------
   Guide: a normal alignment is about 8 minutes, a stored-heading one about 90
   seconds. CV is the carrier alignment and takes its position off the ship. */
const INS_TIME = { gnd: 480, cv: 480, stored: 90 };
const insNeeds = S => INS_TIME[S.ins.stored ? 'stored' : S.ins.mode];

/* ---------------- spring-loaded tests ---------------- */
const TAPE_REWIND = 10;   // seconds the fire test tape needs before channel B plays
const FIRE_HOLD   = 6;    // the FIRE TEST switch springs back to NORM after this: time to look at the lights
const LT_HOLD     = 9;    // and the LT TEST switch to OFF after this: time to look at both photos
const FCS_BIT     = 45;   // flight control test; NATOPS only says under two minutes
const BIT_HOLD    = 15;   // and how long the student's finger stays on its switch
/* The captions of the standby panel. What is wrong is kept in S.warn, which the
   DDI lists; S.caution is the lamps, and LT TEST lights those without anything
   being wrong. */
const CAPTIONS = ['ckSeat', 'apuAcc', 'battSw', 'fcsHot', 'genTie', 'fuelLo', 'fces', 'lGen', 'rGen'];
/* What turns MASTER CAUTION on. */
const MASTER_KEYS = ['lGen', 'rGen', 'fces', 'ckSeat', 'fuelLo', 'battSw'];

/* ---------------- things that take a moment to move ---------------- */
const GEAR_TIME = 4, HOOK_TIME = 2;

export function initState(S, sw) {
  /* As DCS leaves a cold jet on the boat, from pictures of untouched cockpits in ED's
     guide and Chuck's: brake out, everything dark, canopy open, seat safe, and also flaps
     FULL, hook bypass at CARRIER, ATT at AUTO, strobes BRT and both MIDS volumes up. What a
     control declares an `init` for is already set by the core — this is only
     for the handful the checklist expects to find somewhere specific. */
  Object.assign(sw, {
    parkBrake: 'engaged', canopy: 'open', ejectSeat: 'safe', harness: 'unlocked',
    throttleL: 'off', throttleR: 'off', engCrank: 'off', fingerLifts: 'down',
  });

  Object.assign(S, {
    power: false,                 // battery bus alive
    apu: { on: false, t: 0, ready: false },
    eng: {
      L: { n2: 0, egt: 15, ff: 0, lit: false, gen: false, hung: false, blown: 0, cranking: false },
      R: { n2: 0, egt: 15, ff: 0, lit: false, gen: false, hung: false, blown: 0, cranking: false },
    },
    bothIdleT: 0,
    /* The fire and bleed air test closes both engine bleed air valves and
       leaves them closed. Re-opening them is a step everybody forgets, so the
       model has to actually punish forgetting it. */
    bleedClosed: false,
    ecs: false,
    hyd: { a: 0, b: 0 }, brakePsi: 3100,
    fuel: 10400,
    zfw: 32500,                   // everything but the fuel: the jet, its tanks and what it carries
    gear: 1, hook: 0,             // how far down each of them is
    onCat: false,                 // the shuttle holds the launch bar down, whatever its switch says
    bingo: 0,                     // set with the IFEI arrows, 1,000 lb a press
    /* Read by the instrument layer. On the ground they are static, which is
       the honest answer for a trainer that does not fly. Airspeed, height and
       the rest are in S.air (core/flight.js), which follows the checklist. */
    cabinAlt: 0,
    ins: { mode: null, t: 0, complete: false, aligned: false, stored: false },
    insLeft,
    fcsOk: false,                 // until then the flaps and ailerons are Xd out on the FCS page
    fcsBit: { run: false, t: 0, go: false, restart: false }, fcsHoldT: 0,
    ddiPage: { ...POWER_UP },     // what is on the displays: see pushbuttons.js
    ddiSeen: { l: 0, r: 0, m: 0 }, ddiWas: {},   // and for how many real seconds
    ufc: null,                    // see ufc.js
    fireTest: { held: 0, tapeT: 0, doneA: false, doneB: false },
    ltTestT: 0, ltTest: false,
    warn: {},
    cautionAck: {},               // captions MASTER CAUTION has been pressed for
    chocks: true, launchRequested: false, shot: null,
    caution: {
      apuAcc: false, ckSeat: false, battSw: false, fcsHot: false,
      genTie: false, fuelLo: false, fces: false, lGen: false, rGen: false,
      masterCaution: false,
      /* Lamps rather than cautions: the renderer lights any control of kind
         `lamp` from this map, so anything on the panel that glows lives here
         too — the green APU READY, the HOOK light, READY/DISCH, the FLAPS
         advisory and the warning lights either side of the UFC. */
      apuReady: false, hookMoving: false, ready: false, flapsOut: false, gearDown: false, gearMoving: false,
      alr67On: false, fireL: false, fireR: false, fireApu: false, bleedL: false, bleedR: false,
      launchBar: false, ecmStby: false, ecmXmit: false,
    },
    ...combat.arms(),
  });
}

/* ---------------- a switch that is in two pictures ----------------
   The one on the front photo is the switch; the one in the HUD view follows it, and
   a hand on that one moves the first. */
const follow = S => { for (const id in TWINS) if (S.sw[id] !== S.sw[TWINS[id]]) S.sw[id] = S.sw[TWINS[id]]; };

/* ---------------- a jet that is already running ---------------- */

/**
 * Both engines at idle, aligned, crew strapped in. Every procedure that does
 * not begin on a cold ramp starts from here; `sw` holds whatever is different
 * about that one.
 */
export function setRunning(sim, sw = {}, air = {}, more = {}) {
  const S = sim.S;
  Object.assign(S, more);                                  // fuel, zfw, bingo
  S.air = parked(air);
  Object.assign(S.sw, {
    battSw: 'on', throttleL: 'idle', throttleR: 'idle',
    ejectSeat: 'armed', harness: 'locked', canopy: 'closed',
    obogs: 'on', insKnob: 'ifa', ddiLBright: 'day', ddiRBright: 'day',
    ampcdBright: 'brt', hudBright: 'on', gearHandle: 'down', attSw: 'auto',
    stbyAdiCage: 'uncaged', radAltKnob: '200', stabTrim: '12',
    flapSw: 'auto', hookBypass: 'field', strobeLt: 'off',
    aoaIndexer: 'brt', hudDayNight: 'day',
  }, sw);
  for (const id in TWINS) if (id in sw) S.sw[TWINS[id]] = sw[id];     // set up by its name in either picture
  follow(S);
  S.power = true;
  for (const k of ['L', 'R']) {
    const n2 = setTo(S, S.sw['throttle' + k]);            // already at the power it is set to
    Object.assign(S.eng[k], { n2, egt: HEAT(n2), ff: flow(S, n2), lit: true, gen: true });
  }
  S.gear = S.sw.gearHandle === 'down' ? 1 : 0;
  S.hook = hookEnd(S);
  S.ecs = true;
  S.cabinAlt = cabinWants(S);
  S.ins = { mode: 'cv', t: INS_TIME.cv, complete: true, aligned: true, stored: false };
  S.fcsOk = true;
  S.fcsBit.go = true;
  S.ddiPage = { ...POWER_UP, l: 'hud', r: 'fcs' };         // how the guide has you taxi and fly
  combat.scene(sim);
}

/* What an engine that is running settles at, by where its throttle is. */
const setTo = (S, thr) => ({ half: HALF_N2, mil: MIL_N2, max: 100 }[thr] || (onWheels(S) ? IDLE_N2 : FLIGHT_IDLE));

/* Height above whatever is underneath: the sea, the deck or the field. */
export const height = S => Math.max(0, S.air.alt - S.air.ground);
export const onWheels = S => height(S) < 3;

/* The hook cannot get all the way down with a deck in the way. */
const hookEnd = S => (S.sw.hookLever !== 'down' ? 0 : onWheels(S) ? .8 : 1);

/* Thinner air, less fuel: about half at 22,000 feet. */
const flow = (S, n2) => FLOW(n2) * (n2 > IDLE_N2 + 5 ? Math.max(.25, 1 - S.air.alt * 2.2e-5) : 1);

/* The cabin is not pressurised below 8,000 ft, holds that up to 24,500 and then
   keeps 5 psi over the outside. With no air conditioning it climbs with the jet. */
function cabinWants(S) {
  const h = Math.max(0, S.air.alt);
  if (h <= 8000 || !S.ecs || S.sw.cabinPressSw !== 'norm') return h;
  return h <= 24500 ? 8000 : 8000 + (h - 24500) * .55;
}

/* Gross weight, and the nose-up trim the catapult wants for it. */
export const weight = S => S.zfw + Math.round(S.fuel);
export const catTrim = S => weight(S) <= 44000 ? 16 : weight(S) <= 48000 ? 17 : 19;

/* ---------------- vetoes and side effects on a click ---------------- */

/* past light-off, whatever its generator switch says */
const running = e => e.lit && e.n2 >= GEN_ONLINE;
/* where one click would take a switch */
const nextPos = (S, c, dir) => c.states[clamp(c.states.indexOf(S.sw[c.id]) + (dir > 0 ? 1 : -1), 0, c.states.length - 1)];

/* With weight on the wheels, afterburner is locked out while the hook or the
   launch bar is down, and on the catapult the shuttle keeps the bar down. */
const lockedOut = S => onWheels(S) && (S.sw.launchBar === 'extend' || S.sw.hookLever === 'down' || S.onCat);

export function beforeChange(sim, c, dir) {
  const S = sim.S;

  /* The finger lifts are what lets a throttle past its IDLE stop, and past MIL
     when the afterburner is locked out. */
  if ((c.id === 'throttleL' || c.id === 'throttleR') && S.sw.fingerLifts !== 'up') {
    const at = S.sw[c.id];
    if (at === 'idle' && dir < 0) {
      sim.emit('The throttle is against its IDLE stop. Raise the finger lifts to go to OFF.', 'warn');
      return false;
    }
    if (at === 'mil' && dir > 0 && lockedOut(S)) {
      sim.emit('Afterburner locked out: the launch bar or the hook is down. Raise the finger lifts.', 'warn');
      return false;
    }
  }
  /* and in DCS going past IDLE is a key of its own: a running engine is not shut down by
     one press too many, unless this is a shutdown */
  if ((c.id === 'throttleL' || c.id === 'throttleR') && !S.mayCut && dir < 0 && S.sw[c.id] === 'idle' && running(S.eng[c.id === 'throttleL' ? 'L' : 'R'])) {
    sim.emit('The throttle stays at IDLE. OFF would shut the engine down, and nothing here asks for that.', 'warn');
    return false;
  }
  /* nor is an alignment that is in use thrown away by one */
  if (c.id === 'insKnob' && !S.mayCut && S.ins.aligned && nextPos(S, c, dir) === 'off') {
    sim.emit('The knob stays out of OFF. That would throw the alignment away, and nothing here asks for it.', 'warn');
    return false;
  }
  if (c.id === 'gearHandle' && S.sw.gearHandle === 'down' && onWheels(S) && S.sw.downLockOride !== 'oride') {
    sim.emit('The gear handle is locked down while the wheels carry the jet.', 'warn');
    return false;
  }

  /* Rotating the bleed air knob re-opens the valves the fire test closed.
     This is in beforeChange rather than onChange because the knob ENDS where it
     started: the guide says to turn it a full circle from NORMAL back to
     NORMAL. There is no state change to hear, only a click, so listening for
     the change would mean the one step everybody forgets could never be
     completed. */
  if (c.id === 'bleedAir' && S.bleedClosed) {
    S.bleedClosed = false;
    sim.emit('Bleed air valves re-opened. The ECS comes up.', 'good');
    if (S.sw.bleedAir === 'norm') return false;     // the full turn, back where it began
  }

  /* what these do is on the display, not in the button */
  if (c.pb) { pressButton(sim, c.display, c.pb); return false; }
  /* the UFC also types for the STORES page, from either picture */
  if (/^ufc(Opt\d|Osb|Keypad|Ent)$/.test(c.twin || c.id)) { ufcPress(S, c.twin || c.id); gpsType(S, c.twin || c.id); }
  /* and Undesignate is pressed twice quickly: the second press counts while the button is still in */
  if (c.id === 'undesig' && S.gps) gpsUndesignate(sim);

  if (c.id === 'ifeiUp' || c.id === 'ifeiDown') S.bingoT = S.t;
  if (c.id === 'ifeiUp')   S.bingo = Math.min(20000, S.bingo + 1000);
  if (c.id === 'ifeiDown') S.bingo = Math.max(0, S.bingo - 1000);

  /* Cranking without the APU is the classic first mistake. It is allowed —
     the switch moves — but nothing happens and the fault says why. */
  if (c.id === 'engCrank' && !S.apu.ready && dir !== 0) {
    if (!S.apu.on) sim.emit('The engine crank switch does nothing until the APU is running.', 'warn');
    else sim.emit('The APU has not reached READY yet — wait for the green light.', 'warn');
  }
  return true;
}

/* The battery, or any generator that is turning and switched to the line. With
   neither, everything forgets where it was, and the fire test tape rewinds. */
function bus(S) {
  const was = S.power;
  S.power = S.sw.battSw !== 'off' || onLine(S);
  if (was && !S.power) { S.fireTest.tapeT = 0; S.ddiPage = { ...POWER_UP }; }
}

/* Said when the left engine starts to turn before the right: as the switch is put
   there, or as the APU comes up with the switch there already. */
function leftFirst(sim) {
  const S = sim.S;
  if (S.sw.engCrank === 'l' && S.apu.ready && !S.eng.L.lit && !S.eng.R.lit)
    sim.emit('That is the left engine. Right first: it drives most of the brake pressure. ENG CRANK to R.', 'warn');
}

export function onChange(sim, id, to) {
  if (TWINS[id]) return sim.set(TWINS[id], to);
  changed(sim, id, to);
  follow(sim.S);
}
function changed(sim, id, to) {
  const S = sim.S;

  if (id === 'battSw') {
    bus(S);
    if (to === 'off' && S.power) sim.emit('The generators are carrying the jet. BATT SW is lit because the battery is off.', 'info');
  }

  if (id === 'apuSw' && to === 'on' && !S.power) {
    sim.emit('No electrical power — the battery has to be on first.', 'warn');
  }
  /* Note what is NOT here: nothing latches whether the APU is running. See the
     APU block in tick(). */

  if (to === 'off') for (const d in KNOB) if (KNOB[d] === id) S.ddiPage[d] = POWER_UP[d];

  /* The fire and bleed air test is spring-loaded, and closing both bleed air
     valves is its real consequence. */
  if (id === 'fireTest') {
    if (to === 'testa' || to === 'testb') {
      S.bleedClosed = true;
      if (to === 'testa') { S.fireTest.doneA = true; S.fireTest.tapeT = TAPE_REWIND; }
      else S.fireTest.doneB = true;
      sim.emit('Fire and bleed air test running — both bleed air valves are now closed.', 'info');
    }
  }
  if (id === 'bleedAir') S.bleedClosed = false;

  /* INS: selecting an alignment mode starts the clock; NAV/IFA only mean
     anything once it has finished. A finished alignment survives the trip
     through GND on the way from CV to NAV or IFA; only OFF throws it away. */
  if (id === 'insKnob') {
    if (to === 'gnd' || to === 'cv') {
      if (S.ins.mode !== to && !S.ins.complete) { S.ins.mode = to; S.ins.t = 0; S.ins.complete = false; S.ins.stored = false; }
    } else if (to === 'nav' || to === 'ifa') {
      S.ins.aligned = S.ins.complete;
      if (!S.ins.complete) sim.emit('The INS has not finished aligning, and it stops counting here. Back to CV or GND until it says OK.', 'warn');
    } else if (to === 'off') {
      S.ins.mode = null; S.ins.t = 0; S.ins.complete = false; S.ins.aligned = false; S.ins.stored = false;
    }
  }

  if (id === 'fcsReset') S.fcsOk = true;
  if (id === 'toTrim' && to === 'in') sim.set('stabTrim', '12');

  /* A press puts the light out until something NEW lights up. */
  if (id === 'masterCaution') {
    for (const k of MASTER_KEYS) S.cautionAck[k] = S.warn[k];
    S.caution.masterCaution = false;
  }

  /* The two weapon master modes are alternatives. */
  if (id === 'masterModeAA' && to === 'aa') S.sw.masterModeAG = 'off';
  if (id === 'masterModeAG' && to === 'ag') S.sw.masterModeAA = 'off';
  /* and either one calls up the stores on the left and the radar on the right */
  if (to === 'aa' || to === 'ag') Object.assign(S.ddiPage, { l: 'stores', r: 'radar' });

  /* One ON/OFF button serves every UFC system, so choosing another one asks
     for it again. */
  if (id === 'ufcDL') S.sw.ufcOnOff = 'out';

  /* the bar down and the wings locked, whichever comes last: into the shuttle */
  if ((id === 'launchBar' || id === 'wingFold') && S.sw.launchBar === 'extend') S.onCat = S.air.ground > 0 && onWheels(S) && S.sw.wingFold === 'spreadlocked';

  if (id === 'engCrank') leftFirst(sim);

  if (id === 'trigger' && to === 'in') combat.squeeze(sim);
  if (id === 'wpnRel' && to === 'in') S.strike ? combat.groundRelease(sim) : sim.emit('There is nothing here for the release button to let go.', 'warn');
  /* the UFC on STORES lets go of it when another function is asked for */
  if (S.sms && /^ufc(AP|IFF|TCN|ILS|DL|BCN)$/.test(id)) S.sms.ufc = false;
  if (S.gps && /^ufc(AP|IFF|TCN|ILS|DL|BCN)$/.test(id)) S.gps.u.box = false;
  if (id === 'undesig' && to === 'in') combat.undesignate(sim);
  if (id === 'tdc' && to === 'in') combat.tdc(sim, 'slew');
  if (id === 'tdcPress' && to === 'in') combat.tdc(sim, 'press');
  /* for a Maverick Cage/Uncage is a press: the next one cages it again */
  if (id === 'uncage' && to === 'held' && S.gps?.mav) mavCage(sim);

  /* A throttle out of the OFF detent is the fuel valve opening. Whether that
     lights the engine depends on how fast it is already turning. */
  if (id === 'throttleL' || id === 'throttleR') {
    const side = id === 'throttleL' ? 'L' : 'R';
    const e = S.eng[side];
    if (to !== 'off' && !e.lit) {
      if ((e.n2 >= LIGHT_MIN || S.air.ias > 200) && !e.hung) e.lit = true;      // in the air the wind turns it
      else if (e.hung) sim.emit('It is still full of fuel from the last try and will not light. Throttle OFF, crank it out, then IDLE.', 'warn');
      else {
        e.hung = true; sim.fault('hung start — throttle to IDLE below 25% N2');
        sim.emit('Too early: below 25% RPM it will not light. Raise the finger lifts, throttle back to OFF, keep cranking, then IDLE again.', 'warn');
      }
    }
    if (to === 'off') { e.lit = false; e.blown = 0; }
  }
}

/* ---------------- the clock ---------------- */
export const atMax = S => S.sw.throttleL === 'max' && S.sw.throttleR === 'max';

export function tick(sim, dt, real) {
  const S = sim.S, sw = S.sw;
  follow(S);
  ufc(S);
  for (const d in S.ddiPage) {
    S.ddiSeen[d] = S.ddiWas[d] === S.ddiPage[d] ? S.ddiSeen[d] + real : 0;
    S.ddiWas[d] = S.ddiPage[d];
  }
  /* The catapult fires at full power and not before. */
  const to = S.air.to;
  if (S.onCat && to && to.accel && S.air.ias < 5 && !atMax(S)) { S.shot = to; S.air.to = null; }
  else if (S.shot && atMax(S)) { S.air.to = to || S.shot; S.shot = null; }

  /* APU.
     DERIVED FROM BOTH SWITCHES, EVERY FRAME — never latched.

     The first version set `apu.on` in onChange when the APU switch moved, and
     cleared it in onChange when the battery went off. That produced a state
     the cockpit could not explain: battery ON, APU switch ON, APU dead, no
     caution, no way back short of restarting the procedure. All it took was
     cycling the battery — which the checklist explicitly asks you to do, two
     steps earlier, to rewind the fire test tape.

     Anything that depends on two switches has to be computed from both of them
     on every frame. A latch is only ever correct until the other input moves. */
  const apuPowered = sw.apuSw === 'on' && S.power;
  if (!apuPowered) {
    if (S.apu.on && !S.power) sim.emit('APU stopped — it lost the bus.', 'warn');
    S.apu.on = false; S.apu.t = 0; S.apu.ready = false;
  } else {
    S.apu.on = true;
    S.apu.t += dt;
    if (!S.apu.ready && S.apu.t >= APU_SPOOL) {
      S.apu.ready = true;
      sim.emit('APU READY — green light on the left console.', 'good');
      leftFirst(sim);
    }
  }

  /* And say so, once, rather than leaving somebody watching a light that is
     never going to come on. */
  if (sw.apuSw === 'on' && !S.power) {
    S.apuNoPowerT = (S.apuNoPowerT ?? 0) + real;
    if (S.apuNoPowerT > 3 && !S.apuNoPowerWarned) {
      S.apuNoPowerWarned = true;
      sim.emit('The APU switch is ON but the battery is OFF — it cannot spool.', 'warn');
    }
  } else { S.apuNoPowerT = 0; S.apuNoPowerWarned = false; }

  /* Both of these are held, not set: let go and they spring back. In real
     seconds, because it is the student's finger that is on them. */
  if (S.fireTest.tapeT > 0 && sw.fireTest === 'norm') S.fireTest.tapeT = Math.max(0, S.fireTest.tapeT - real);   // it rewinds once let go
  if (sw.fireTest !== 'norm') {
    if ((S.fireTest.held += real) >= FIRE_HOLD) { S.fireTest.held = 0; sim.set('fireTest', 'norm'); }
  } else S.fireTest.held = 0;
  if (sw.ltTest === 'test') {
    if (!S.ltTestT && !onLine(S)) sim.emit('The lights test needs a generator on the line.', 'warn');
    if ((S.ltTestT += real) >= LT_HOLD) { S.ltTestT = 0; sim.set('ltTest', 'off'); }
  } else S.ltTestT = 0;
  S.ltTest = sw.ltTest === 'test' && onLine(S);

  /* The flight control test. Its switch is let go once the test is running. */
  const B = S.fcsBit;
  if (sw.fcsBitSw === 'on') {
    if (B.run || (S.fcsHoldT += real) >= BIT_HOLD) { S.fcsHoldT = 0; sim.set('fcsBitSw', 'off'); }
  } else S.fcsHoldT = 0;
  if (B.run) {
    B.t += dt;
    if (!S.power || S.hyd.a < 1500 || S.hyd.b < 1500) { B.run = false; B.restart = true; }
    else if (B.t >= FCS_BIT) {
      B.run = false; B.go = true;
      sim.emit('FCSA and FCSB read GO: the flight controls have passed.', 'good');
    }
  }

  /* Engines */
  for (const side of ['L', 'R']) {
    const e = S.eng[side];
    const crankingThis = sw.engCrank === side.toLowerCase() && S.apu.ready;
    e.cranking = crankingThis;
    const thr = sw[side === 'L' ? 'throttleL' : 'throttleR'];

    let target;
    if (e.lit) target = setTo(S, thr);
    else if (crankingThis) target = MOTOR_N2;
    else target = 0;

    e.n2 = !target ? runDown(e.n2, dt) : approach(e.n2, target, !e.lit ? 0.42 : e.n2 < IDLE_N2 - 1 ? 0.28 : 0.6, dt);   // quicker once it is running
    if (!e.lit && !crankingThis && e.n2 < 0.4) e.n2 = 0;     // it stops; it must not be stopped from starting

    /* EGT overshoots on light-off and settles back — that hump is the thing a
       pilot is watching for, so it is modelled rather than faded in. */
    const peak = e.lit ? (e.n2 < IDLE_N2 - 5 ? 560 + (IDLE_N2 - e.n2) * 6 : HEAT(e.n2)) : 15;
    e.egt = approach(e.egt, peak, e.lit ? 0.5 : 0.25, dt);
    if (e.egt > EGT_LIMIT && e.lit && e.n2 < IDLE_N2) sim.fault('hot start — EGT above 750 °C');

    e.ff = e.lit ? flow(S, e.n2) : 0;
    e.gen = e.n2 >= GEN_ONLINE && sw[side === 'L' ? 'lGen' : 'rGen'] !== 'off';

    /* The crank switch is held on magnetically, and lets go once the generator
       comes online. */
    if (e.lit && e.gen && sw.engCrank === side.toLowerCase()) sim.set('engCrank', 'off');

    /* A crank with the throttle at OFF just motors, which blows out the fuel a
       hung start has left behind. */
    if (blowing(S, side) && (e.blown += dt) >= BLOW_OUT) {
      e.hung = false; e.blown = 0;
      sim.emit('Blown clear. Throttle to IDLE.', 'good');
    }
  }

  bus(S);

  /* Both engines settled, so the APU steps aside — the pilot never does this. */
  const bothIdle = S.eng.L.n2 >= IDLE_N2 - 3 && S.eng.R.n2 >= IDLE_N2 - 3;
  if (bothIdle) {
    S.bothIdleT += dt;
    if (S.bothIdleT >= APU_COOL && S.apu.on) {
      sim.set('apuSw', 'off');
      sim.emit('APU shutting down on its own, as it does about a minute after the second engine.', 'info');
    }
  } else S.bothIdleT = 0;

  /* Hydraulics follow the engines; the brake accumulator does not. */
  S.hyd.a = clamp(S.eng.L.n2 / IDLE_N2, 0, 1) * 3000;
  S.hyd.b = clamp(S.eng.R.n2 / IDLE_N2, 0, 1) * 3000;
  S.brakePsi = Math.max(S.hyd.b, 3000);

  /* ECS, once the valves are open and there is air to move. */
  S.ecs = !S.bleedClosed && sw.bleedAir === 'norm' && (S.eng.L.lit || S.eng.R.lit || S.apu.ready);

  /* INS alignment: it only counts with the knob at the position it aligns in */
  if (S.ins.mode && S.power && sw.insKnob === S.ins.mode) {
    S.ins.t += dt;
    if (!S.ins.complete && S.ins.t >= insNeeds(S)) {
      S.ins.complete = true;
      sim.emit('INS alignment complete — OK next to GRND QUAL.', 'good');
    }
  }

  /* Fuel burns at the rate the IFEI shows, and the afterburner on top. */
  for (const [e, thr] of [[S.eng.L, sw.throttleL], [S.eng.R, sw.throttleR]]) {
    const ab = e.lit && thr === 'max' && e.n2 > 96 ? BURNER * flow(S, e.n2) / FLOW(100) : 0;
    S.fuel = Math.max(0, S.fuel - (e.ff + ab) * dt / 3600);
  }

  S.cabinAlt = approach(S.cabinAlt, cabinWants(S), 0.15, dt);

  /* Wheels and hook take their time, and a light says so until they are there. */
  const down = sw.gearHandle === 'down' ? 1 : 0, hook = hookEnd(S);
  S.gear = ease(S.gear, down, dt / GEAR_TIME);
  S.hook = ease(S.hook, hook, dt / HOOK_TIME);
  if (!onWheels(S)) S.onCat = false;

  /* Cautions. On battery alone the standby panel is all you have, which is
     exactly why the checklist reads it before the APU goes on. */
  const W = S.warn, C = S.caution, P = S.power, test = S.ltTest;
  W.apuAcc = P && S.apu.on && !S.apu.ready;
  W.ckSeat = P && sw.ejectSeat !== 'armed';
  /* off or overridden with the generators on, or running the batteries down without them */
  W.battSw = P && (sw.battSw !== 'on' || !onLine(S));
  W.lGen = P && !S.eng.L.gen;
  W.rGen = P && !S.eng.R.gen;
  W.fuelLo = P && S.fuel < 1500;
  W.genTie = P && sw.genTie === 'reset';
  W.fces = P && !S.fcsOk && (S.eng.L.lit || S.eng.R.lit);
  W.fcsHot = false;
  for (const k of CAPTIONS) C[k] = W[k] || test;
  for (const k of MASTER_KEYS) if (!W[k]) S.cautionAck[k] = false;
  C.masterCaution = test || MASTER_KEYS.some(k => W[k] && !S.cautionAck[k]);

  /* Lamps. */
  const fire = P && sw.fireTest !== 'norm';                 // either loop lights all five
  C.apuReady = test || S.apu.ready;
  /* lit until the hook is where its handle says, so on the deck a lowered hook keeps it lit */
  C.hookMoving = test || (P && S.hook !== (sw.hookLever === 'down' ? 1 : 0));
  /* the extinguisher bottle is armed, which is not the same as engines ready */
  C.ready = test || (P && (sw.fireExtgh === 'in' || sw.fireExtghR === 'in'));
  C.flapsOut = test || (P && sw.flapSw !== 'auto');
  C.gearDown = test || (P && S.gear === 1);
  C.gearMoving = test || (P && S.gear !== down);
  C.alr67On = sw.alr67Power === 'on' && P && (S.apu.ready || onLine(S));
  C.fireL = C.fireR = C.fireApu = C.bleedL = C.bleedR = test || fire;
  C.launchBar = test || (P && sw.launchBar === 'extend' && onWheels(S));
  C.ecmStby = test || (P && sw.ecmKnob === 'stby');
  C.ecmXmit = test || (P && sw.ecmKnob === 'xmit');

  combat.fight(sim, dt, real);
}
const ease = (v, to, by) => v + clamp(to - v, -by, by);

/* ---------------- what there is to hear ---------------- see core/sound-state.js */
export function hear(S) {
  const on = ['ddiLBright', 'ddiRBright', 'ampcdBright', 'hudBright'].filter(k => S.sw[k] !== 'off').length / 4;
  const jack = v => S.hyd.a > 500 || S.hyd.b > 500 ? v : null;                             // a lever moves nothing without pressure
  return {
    avionics: !S.power ? 0 : onLine(S) ? .4 + .6 * on : .15,                               // on the battery next to nothing runs
    air: !S.ecs || !S.power ? 0 : S.eng.L.n2 > 50 || S.eng.R.n2 > 50 ? 1 : .5,             // the APU's air is less
    apu: S.apu.on ? Math.min(1, S.apu.t / APU_SPOOL) : 0,
    cranking: { L: S.eng.L.cranking && S.eng.L.n2 < 55, R: S.eng.R.cranking && S.eng.R.n2 < 55 },
    burning: { L: S.eng.L.lit && S.sw.throttleL === 'max', R: S.eng.R.lit && S.sw.throttleR === 'max' },
    canopy: S.sw.canopy === 'open', gear: jack(S.gear), flaps: jack({ half: .6, full: 1 }[S.sw.flapSw] || 0),
  };
}

/* ---------------- the comms menus ---------------- */

/**
 * Everything the ground crew and cockpit menus can do.
 *
 * The core calls this with the `act` string from whichever menu item was
 * picked; it is the aircraft's only chance to react to a radio call, so an
 * unrecognised one is worth saying out loud rather than swallowing.
 */
export function radio(sim, act) {
  const S = sim.S;
  switch (act) {
    case 'chocksIn':
      if (S.sw.canopy !== 'open') { sim.emit('They cannot hear you with the canopy shut.', 'warn'); break; }
      S.chocks = true;  sim.emit('Chocks in.', 'info'); break;
    case 'chocksOut':
      if (S.sw.canopy !== 'open') { sim.emit('They cannot hear you with the canopy shut.', 'warn'); break; }
      if (S.sw.parkBrake !== 'engaged') { sim.emit('Set the parking brake before they pull the chocks.', 'warn'); break; }
      S.chocks = false; sim.emit('Chocks and chains away.', 'good'); break;
    case 'reqLaunch':  S.launchRequested = true; sim.emit('Launch requested — the director will wave you on.', 'info'); break;
    case 'pArm':       sim.set('masterArm', 'arm');  break;
    case 'pSafe':      sim.set('masterArm', 'safe'); break;
    case 'pLifts':     sim.set('fingerLifts', 'up'); break;
    default: sim.emit('Nothing on this aeroplane answers to "' + act + '".', 'warn');
  }
}

/* ---------------- helpers the procedures and the UI use ---------------- */

/** Seconds left on the alignment, for the chip over the AMPCD. */
export function insLeft(S) {
  if (!S.ins.mode || S.ins.complete) return 0;
  return Math.max(0, insNeeds(S) - S.ins.t);
}

/* Where to go to have the jet on a finished alignment, and what there is to wait for on
   the way. OFF starts it all again, and at NAV or IFA it stops counting. */
export const toAligned = S => S.ins.complete ? 'insKnob' : toAlign(S);
export const aligning = S => S.ins.complete || !S.ins.stored || S.sw.insKnob !== S.ins.mode ? ''
  : `Aligning: ${Math.ceil(insLeft(S))} s to go. Wait for OK on the AMPCD.`;

/** Alignment progress, 0..1. */
export function insPct(S) {
  if (!S.ins.mode) return 0;
  return clamp(S.ins.t / insNeeds(S), 0, 1);
}

/** True once the jet is genuinely ready to taxi. */
export function readyToTaxi(S) {
  return S.eng.L.lit && S.eng.R.lit && S.eng.L.gen && S.eng.R.gen
      && S.ins.complete && S.sw.parkBrake === 'released';
}

/**
 * The first of these pairs that is not yet set.
 *
 * A step that asks for two or three switches at once should point at whichever
 * one you still have to move, not always at the first — otherwise the highlight
 * sits on a switch that is already correct and the student hunts for the fault.
 */
/* Where to go to get an engine lit: back to OFF if the throttle came up too early,
   then the crank until it is turning fast enough and is clear of fuel, then the throttle. */
export function toLight(S, side) {
  const thr = 'throttle' + side, e = S.eng[side];
  if (!e.lit && S.sw[thr] !== 'off') return nextOf(S, [['fingerLifts', 'up'], [thr, 'off']]);
  if (!e.lit && (S.sw.engCrank !== side.toLowerCase() || e.n2 < LIGHT_MIN)) return toCrank(S);
  return !e.lit && e.hung ? 'dgIfeiEng' : thr;
}
/* A hung start being cranked out, and how to say so. */
const blowing = (S, side) => S.eng[side].hung && S.sw['throttle' + side] === 'off' && S.eng[side].cranking && S.eng[side].n2 >= LIGHT_MIN;
export const blowOut = (S, side) => blowing(S, side) ? `Cranking the fuel out: ${Math.ceil(BLOW_OUT - S.eng[side].blown)} s. Leave the throttle at OFF.` : '';
/* The crank only bites with the APU up, whatever else is running. */
export const toCrank = S => S.apu.ready ? 'engCrank' : toApu(S);
export const toApu = S => !S.power ? 'battSw' : !S.apu.on ? 'apuSw' : 'apuReady';
/* For what needs an engine that is running: the way back if it has been shut down,
   or false while it runs. */
export const toRelight = (S, side) => !S.eng[side].lit && toLight(S, side);
/* A running engine that is not at IDLE, or false. */
export const offIdle = S => ['L', 'R'].filter(k => S.eng[k].lit && S.sw['throttle' + k] !== 'idle').map(k => 'throttle' + k)[0] || false;
/* and for what needs a generator, as the displays and the lights test do */
export const toPower = S => !onLine(S) && (toRelight(S, 'R') || (S.sw.rGen === 'off' && 'rGen'));

export function nextOf(S, pairs) {
  for (const [id, want] of pairs) if (S.sw[id] !== want) return id;
  return pairs[pairs.length - 1][0];
}
