/* ============================================================
   F-14B TOMCAT — aircraft module
   Everything the core needs to run this jet. To add another
   aircraft, copy this shape into src/aircraft/<id>/ and register
   it in src/aircraft/registry.js.
   ============================================================ */

import { controls } from './controls.js';
import { gauges } from './gauges.js';
import * as systems from './systems.js';
import { parts } from './parts.js';
import { grips } from './grips.js';
import { sound } from './sound.js';

import * as pilotStart  from './procedures/pilot-start.js';
import * as pilotStartCv from './procedures/pilot-start-carrier.js';
import * as rioShore    from './procedures/rio-align-shore.js';
import * as rioCarrier  from './procedures/rio-align-carrier.js';
import * as landShore   from './procedures/landing-shore.js';
import * as landCarrier from './procedures/landing-carrier.js';
import * as aaGunManual  from './procedures/aa-gun-manual.js';
import * as aaGun        from './procedures/aa-gun.js';
import * as aaGunRadar   from './procedures/aa-gun-radar.js';
import * as aaSidewinder from './procedures/aa-sidewinder.js';
import * as aaSidewinderRadar from './procedures/aa-sidewinder-radar.js';
import * as aaSparrow    from './procedures/aa-sparrow.js';
import * as aaPhoenixStt from './procedures/aa-phoenix-stt.js';
import * as aaPhoenixTws from './procedures/aa-phoenix-tws.js';
import * as aaDefend     from './procedures/aa-defend.js';
import * as shutPilot    from './procedures/shutdown-pilot.js';
import * as shutRio      from './procedures/shutdown-rio.js';

export default {
  id: 'f14b',
  name: 'F-14B Tomcat',
  source: "Chuck's DCS F-14B guide, Part 4",

  /* photos, in tab order. 'crew' drives which seat the tab belongs to. */
  views: [
    { id:'front',    crew:'pilot', label:'Front Panel',   src:'assets/f14b/pilot-front.jpg' },
    { id:'hud',      crew:'pilot', label:'HUD',           src:'assets/f14b/hud-1.jpg' },
    { id:'consoles', crew:'pilot', label:'Consoles',      src:'assets/f14b/pilot-consoles-seat.jpg', whole:true },
    { id:'rioL',     crew:'rio',   label:'Left Console',  src:'assets/f14b/rio-left.jpg' },
    { id:'rioC',     crew:'rio',   label:'Centre',        src:'assets/f14b/rio-centre.jpg' },
    { id:'rioR',     crew:'rio',   label:'Right Console', src:'assets/f14b/rio-right.jpg' },
  ],
  /* a control on one of these pseudo-views is in all of the photos listed */
  sharedViews: { rioAll: ['rioL', 'rioC', 'rioR'],
    rioArm: ['rioC', 'rioR'] },     // the armament panel shows in both, and in the centre the TID is beside it

  controls,
  grips,
  parts,
  gauges,
  sound,

  /* systems hooks used by core/sim.js */
  initState:    systems.initState,
  beforeChange: systems.beforeChange,
  onChange:  systems.onChange,
  tick:      systems.tick,
  hear:      systems.hear,
  seeker:    S => systems.seekerTone(S) || systems.warning(S),
  marks:     systems.marks,             // where the HUD has its box, its pipper and its seeker: tests/fight.mjs

  /* aircraft-specific extras the UI can call */
  radio:     systems.radio,
  hook:      systems.bvrHook,
  insPct:    systems.insPct,
  insCaret:  systems.insCaret,
  insWeaponsReady: systems.insWeaponsReady,
  autopilot: systems.AUTOPILOT,

  /* numbered here so no procedure file can forget, and an explicit n still wins */
  procedures: [pilotStart, pilotStartCv, rioShore, rioCarrier, landShore, landCarrier,
               aaGunManual, aaGun, aaGunRadar, aaSidewinder, aaSidewinderRadar, aaSparrow, aaPhoenixStt, aaPhoenixTws, aaDefend,
               shutPilot, shutRio]
    .map(p => ({ ...p, steps: p.steps.map((s, i) => ({ n: i + 1, ...s })) })),

  /* ground crew and Jester menus */
  menus: {
    ground: {
      title: 'Ground Crew  ( \\ )',
      root: [{ k:'F8', t:'Ground Crew', go:'gc' }],
      gc: [
        { k:'F2', t:'Ground Electric Power', go:'gpu' },
        { k:'F5', t:'Ground Air Supply', go:'air' },
        { k:'F12', t:'Back', go:'root', back:true },
      ],
      gpu: [
        { k:'F1', t:'ON', act:'gpuOn' },
        { k:'F2', t:'OFF', act:'gpuOff' },
        { k:'F12', t:'Back', go:'gc', back:true },
      ],
      air: [
        { k:'F1', t:'Connect air supply unit', act:'airOn' },
        { k:'F2', t:'Disconnect air supply unit', act:'airOff' },
        { k:'F12', t:'Back', go:'gc', back:true },
      ],
    },
    pilot: {
      title: 'Front Seat',
      root: [
        { k:'C+1', t:'SET UP FOR PHOENIX — arm, prep, PH, NORM', act:'pPhoenix' },
        { k:'C+2', t:'MASTER ARM — ON', act:'pArm' },
        { k:'C+3', t:'MASTER ARM — OFF, safe the jet', act:'pSafe' },
        { k:'C+4', t:'HOLD THIS HEADING and speed', act:'pSteady' },
      ],
    },
    jester: {
      title: 'Jester — RIO  ( A )',
      root: [
        { k:'C+2', t:'BEYOND VISUAL RANGE…', go:'radar' },
        { k:'C+3', t:'STARTUP — run the RIO checklist', act:'jStartup' },
        { k:'C+4', t:'LOUD AND CLEAR — comm check reply', act:'jLoud' },
        { k:'C+5', t:'INS alignment…', go:'ins' },
        { k:'C+6', t:'CMS & RWR…', go:'cms' },
        { k:'C+7', t:'DATA LINK RADIO…', go:'dl' },
      ],
      ins: [
        { k:'C+4', t:'INS GO NOW', act:'insNow' },
        { k:'C+5', t:'INS GO COARSE', act:'insCoarse' },
        { k:'C+6', t:'INS GO MIN WPN LAUNCH', act:'insMin' },
        { k:'C+7', t:'INS GO FINE  (8 min, most precise)', act:'insFine' },
        { k:'C+12', t:'Back', go:'root', back:true },
      ],
      /* BEYOND VISUAL RANGE as it is in DCS, the words and the numbers (page 12, and 300 for the two under it), with only the rows that a drill
         has a use for. */
      radar: [
        { k:'C+1', t:'STT LOCK…', go:'stt' },
        { k:'C+5', t:'RADAR MODE…', go:'mode' },
        { k:'C+12', t:'Back', go:'root', back:true },
      ],
      /* page 437. What comes up under FLARE MODE is not in a picture: the words are those on the switch */
      cms: [
        { k:'C+2', t:'FLARE MODE…', go:'flare' },
        { k:'C+12', t:'Back', go:'root', back:true },
      ],
      flare: [
        { k:'C+1', t:'NORM', act:'jFlareNorm' },
        { k:'C+2', t:'PILOT', act:'jFlarePilot' },
        { k:'C+12', t:'Back', go:'cms', back:true },
      ],
      stt: [
        { k:'C+2', t:'ENEMY TARGET AHEAD', act:'jLock' },
        { k:'C+12', t:'Back', go:'radar', back:true },
      ],
      mode: [
        { k:'C+2', t:'TRACK WHILE SCAN', act:'jTws' },
        { k:'C+3', t:'RANGE WHILE SEARCH', act:'jRws' },
        { k:'C+12', t:'Back', go:'radar', back:true },
      ],
      dl: [
        { k:'C+1', t:'SET MODE → Tactical Datalink System', act:'dlMode' },
        { k:'C+2', t:'SET HOST → CVN-74 Stennis', act:'dlHost' },
        { k:'C+12', t:'Back', go:'root', back:true },
      ],
    },
  },

  /* The pilot's kneeboard. These are the figures the CAP will accept, so the
     page and the checker cannot drift apart. */
  kneeboard: {
    pages: [
      {
        id:'ground', title:'GROUND SETTINGS',
        rows: [
          ['LATITUDE',           "25\u00b001'4  NORTH"],
          ['LONGITUDE',          "55\u00b022'6  EAST"],
          ['ELEVATION',          '197 FT'],
          ['MAGNETIC VARIATION', '+1.7\u00b0'],
        ],
        foot: 'Degrees, minutes and TENTHS of a minute — not seconds. '
            + "So 25\u00b001'4 is keyed as 2 5 0 1 4.",
      },
      {
        id:'datalink', title:'TACTICAL DATALINK SYSTEMS',
        table: {
          head: ['HOST', 'FREQ MHz', 'WHEELS'],
          rows: [
            ['CVN-74  J. C. STENNIS', '320.90', '20.9'],
            ['E-2C  AWACS',           '309.20', '09.2'],
            ['E-2C  AWACS  (alt)',    '318.40', '18.4'],
            ['FIGHTER LINK  4C',      '324.00', '24.0'],
          ],
        },
        rows: [
          ['MODE',    'TAC'],
          ['REPLY',   'NORM'],
          ['ADDRESS', '01 lead \u00b7 02 wing \u00b7 03 elem \u00b7 04 elem wing'],
        ],
        foot: 'The leading 3 is preset — dial the last three digits only. '
            + 'POWER ON is Link 4A, the AWACS and carrier link, up to 8 tracks. '
            + 'POWER AUX is Link 4C, F-14 to F-14 only, 4 tracks plus your wingmen. '
            + 'REPLY in CANC sends nothing back. Every jet in the flight needs its own ADDRESS. '
            + 'Use CAINS/WAYPT on the mode switch for a carrier alignment, TAC otherwise.',
      },
      {
        id:'gun', title:'GUN, AIR TO AIR',
        rows: [
          ['COMPUTED SIGHT', 'COMES WITH THE GUN'],
          ['CROSS / DIAMOND', '1000 FT / 2000 FT'],
          ['WITH A LOCK',    'CROSS ON THE DIAMOND'],
          ['MANUAL SIGHT',   'CAGE/SEAM, 53 MILS'],
          ['PAL',            '\u00b120\u00b0, 15 NM'],
          ['VSL HI / LO',    '5 NM'],
          ['ROUNDS',         '676'],
        ],
        foot: 'The gun needs AIR SOURCE at BOTH ENG. Target Designate Switch: forward is PAL, up VSL HI, down VSL LO. '
            + 'The manual cross gives no range and no lead.',
      },
      {
        id:'missiles', title:'SIDEWINDER, SPARROW',
        rows: [
          ['SW COOL',        '60 S BEFORE THE SHOT'],
          ['CAGE/SEAM',      'LOOKS FOR 4.5 S'],
          ['LOW GROWL',      'SEARCHING'],
          ['HIGH TONE',      'ON HIM: SHOOT'],
          ['MSL PREP',       'ABOUT 2 MIN'],
          ['SPARROW',        'STT LOCK TO IMPACT'],
          ['STEERING T',     'INTO THE ASE CIRCLE'],
        ],
        foot: 'MODE/STP at NORM for both, and him within 20\u00b0 of the datum line. Windows: white is ready, checkered goes next. '
            + 'The T, the circle and the range bar are on the VDI.',
      },
      {
        id:'phoenix', title:'PHOENIX, DEFENCE',
        rows: [
          ['LIQUID COOLING', 'FORWARD, BACK SEAT'],
          ['MSL PREP',       'ABOUT 2 MIN'],
          ['TRIGGER, LAUNCH', 'HOLD 3 TO 4 S'],
          ['ONE TARGET',     'STT, OR TWS'],
          ['SEVERAL',        'TWS AUTO, NO LOCK'],
          ['TTI',            'SECONDS. FLASHES: ACTIVE'],
          ['FLARE MODE NORM', 'DLC BUTTON: CHAFF'],
          ['FLARE MODE PILOT', 'DLC BUTTON: FLARES'],
        ],
        foot: 'Back seat: MSL SPD GATE at NOSE QTR, MSL OPTIONS at NORM, or PH ACT to be active at once. TWS scans 20\u00b0 with 4 bars or 40\u00b0 with 2. '
            + 'The DLC Engage button is for chaff and flares only with the flaps up.',
      },
    ],
  },

  /* what "Start again with switches left wrong" picks from: positions a cockpit
     check should catch. Each procedure says which of them matter to it, in its
     meta, and has a step that puts every one of those right. */
  scramble: {
    parkBrake:'off', wingSweep:'fwd', airSource:'both', wingExtTrans:'off',
    swCool:'on', mslPrep:'on', emergFltHyd:'high', hydTransfer:'shutoff', masterGenL:'off',
    modeStp:'brsit', masterArm:'on', antiSkid:'spoiler', speedBrake:'out', hookHandle:'down',
    mslOptions:'phact', capCategory:'dl', flareMode:'mult',
  },

  /* bottom status strip */
  strip: [
    { k:'RPM % L / R',  read: s => f2(s.eng.L.n2, s.eng.R.n2) },
    { k:'TIT °C L / R', read: s => f2(s.eng.L.egt, s.eng.R.egt) },
    { k:'FF pph L / R', read: s => f2(s.eng.L.ff, s.eng.R.ff) },
    { k:'Oil psi L / R',read: s => f2(s.eng.L.oil, s.eng.R.oil) },
    { k:'Nozzle % L/R', read: s => f2(s.eng.L.noz, s.eng.R.noz) },
    { k:'Hyd CMB / FLT',read: s => f2(s.hydComb, s.hydFlt) },   // combined left, flight right
    { k:'Sweep',        read: s => s.sweep.toFixed(0) + '°' },
    { k:'INS align',    read: s => s.ins.complete ? 'ALIGNED'
                                 : (s.ins.mode ? Math.round(systems.insPct(s) * 100) + '%' : '—') },
  ],

  cautions: [
    ['startValve','START VALVE'], ['lGen','L GEN'], ['rGen','R GEN'],
    ['oilPress','OIL PRESS'], ['hydPress','HYD PRESS'], ['canopy','CANOPY'],
    ['navComp','NAV COMP'], ['awg9Cond','AWG-9 COND'],
  ],
};

const f2 = (a, b) => a.toFixed(0) + ' / ' + b.toFixed(0);
