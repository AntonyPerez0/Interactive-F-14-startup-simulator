/* ============================================================
   F/A-18C HORNET — aircraft module
   Single seat, so there is no RIO half to this one: every procedure is
   flown from the front and every view belongs to the pilot.

   The views are screenshots taken in DCS. controls.js holds where every
   switch is on them, and says how that was measured; the displays and dials
   are drawn live over them from instruments/.
   ============================================================ */

import { controls } from './controls.js';
import { gauges } from './gauges.js';
import * as systems from './systems.js';
import { marks, tone, warning } from './combat.js';
import { parts } from './parts.js';
import { grips } from './grips.js';
import { sound } from './sound.js';

import * as coldStart     from './procedures/cold-start.js';
import * as carrierLaunch from './procedures/carrier-launch.js';
import * as case1Landing  from './procedures/case1-landing.js';
import { gun, gunRadar }      from './procedures/air-gun.js';
import { aim9m, aim9mRadar }  from './procedures/air-aim9m.js';
import { aim9x }              from './procedures/air-aim9x.js';
import { aim7 }               from './procedures/air-aim7.js';
import { aim120, aim120tws }  from './procedures/air-aim120.js';
import { defend }             from './procedures/air-defend.js';
import * as combat        from './procedures/combat.js';
import { mk82Ccip, mk82Auto, mk20Ccip, rockets, gunStrafe } from './procedures/ground.js';
import { gbu38Load, gbu38Pp, gbu38Too, agm154Too, gbu12 } from './procedures/gps.js';
import { agm65fSeeker, agm65fPod, agm65fGmt, agm65e, agm65eJtac } from './procedures/maverick.js';
import * as shutdown      from './procedures/shutdown.js';

export default {
  id: 'fa18c',
  name: 'F/A-18C Hornet',
  source: "Chuck's DCS F/A-18C guide, Parts 4-6 and 9-11",

  /* FOUR VIEWS, each one straight photograph — the forward panel, the way out over
      it through the HUD, and the two consoles, shot in DCS. Nothing is moved, rotated or rearranged to fill a
      frame — relative positions inside a view are the aeroplane's, because
      they are literally the same pixels in the same places.

      Each console is one map you can orient yourself on, plus zoom and a
      SHOW ME that flies to the control.

      The hotspots were re-measured against these photographs panel by panel;
      see the header of controls.js. */
  views: [
    { id:'front', crew:'pilot', label:'Front Panel',   src:'assets/fa18c/front.jpg' },
    { id:'hud',   crew:'pilot', label:'HUD',           src:'assets/fa18c/hud-1.jpg' },
    { id:'lcon',  crew:'pilot', label:'Left Console',  src:'assets/fa18c/lcon.jpg',
      altSrc:'assets/fa18c/lconAlt.jpg',
      altNote:'Throttle swung aft — the fire & bleed air test switch is clear.' },
    { id:'rcon',  crew:'pilot', label:'Right Console', src:'assets/fa18c/rcon.jpg' },
  ],
  /* Every switch of the HUD view is on the front photo too, in another place: it is a second
     control there, kept in step with the first (`twin`, controls.js and systems.js). The radar
     altimeter, HYD PRESS and the battery gauge show in two photos as well, and are drawn on both. */
  sharedViews: {},

  controls,
  grips,
  parts,
  gauges,
  sound,

  initState:    systems.initState,
  beforeChange: systems.beforeChange,
  onChange:     systems.onChange,
  tick:         systems.tick,
  hear:         systems.hear,
  /* where the HUD has its marks, and what the Sidewinder says, or else the warning receiver: combat.js */
  marks,
  seeker: S => S.fight.foes.length ? tone(S) || warning(S) : null,

  insPct: systems.insPct,
  radio:  systems.radio,

  procedures: [coldStart, carrierLaunch, case1Landing, gun, gunRadar, aim9m, aim9mRadar, aim9x, aim7, aim120, aim120tws, defend, combat, mk82Ccip, mk82Auto, mk20Ccip, rockets, gunStrafe, gbu38Load, gbu38Pp, gbu38Too, agm154Too, gbu12, agm65fSeeker, agm65fPod, agm65fGmt, agm65e, agm65eJtac, shutdown]
    .map(p => ({ ...p, steps: p.steps.map((s, i) => ({ n: i + 1, ...s })) })),

  menus: {
    ground: {
      title: 'Ground Crew  ( \\ )',
      root: [{ k:'F8', t:'Ground Crew', go:'gc' }],
      gc: [
        { k:'F4', t:'Wheel Chocks', go:'chocks' },
        { k:'F8', t:'Request Launch', act:'reqLaunch' },
        { k:'F12', t:'Back', go:'root', back:true },
      ],
      chocks: [
        { k:'F1', t:'Install Wheel Chocks', act:'chocksIn' },
        { k:'F2', t:'Remove Wheel Chocks', act:'chocksOut' },
        { k:'F12', t:'Back', go:'gc', back:true },
      ],
    },
    pilot: {
      title: 'Cockpit',
      root: [
        { k:'C+1', t:'MASTER ARM — ARM', act:'pArm' },
        { k:'C+2', t:'MASTER ARM — SAFE, safe the jet', act:'pSafe' },
        { k:'C+3', t:'Finger lifts UP — unlock the burners', act:'pLifts' },
      ],
    },
  },

  /* The figures the checklist will accept, so the card and the checker cannot
     drift apart. */
  kneeboard: {
    pages: [
      {
        id:'start', title:'START-UP NUMBERS',
        rows: [
          ['ENGINE CRANK',     'RIGHT FIRST — it drives the brakes'],
          ['THROTTLE TO IDLE', 'at 25% RPM'],
          ['EGT LIMIT',        '750 °C until it stabilises'],
          ['IDLE RPM',         '60–65%'],
          ['BINGO FUEL',       '8,000 LB (typical)'],
        ],
        foot: 'Right throttle is RSHIFT+HOME, left is RALT+HOME. Different '
            + 'modifiers, and getting them the wrong way round is the commonest '
            + 'start-up error there is.',
      },
      {
        id:'boat', title:'AT THE BOAT',
        table: {
          head: ['ITEM', 'ASHORE', 'CARRIER'],
          rows: [
            ['ANTI SKID',   'ON',   'OFF'],
            ['HOOK BYPASS', 'FIELD','CARRIER'],
            ['INS ALIGN',   'GND',  'CV'],
            ['RADAR ALT',   '200 FT','80 FT dep · 370 FT rec'],
          ],
        },
        rows: [
          ['LANDING CHECK', 'WHEELS · FLAPS · HOOK · ANTISKID · HARNESS · DISPENSER'],
          ['CAT TRIM',      '16° to 44k lb · 17° to 48k · 19° above'],
          ['MAX TRAP WT',   '33,000 LB'],
        ],
        foot: 'ANTI SKID is OFF at the boat, which is backwards from what you '
            + 'would guess: you want the wheels locked when the hook grabs, not '
            + 'modulated. The six landing items are printed by your right knee.',
      },
      {
        id:'fight', title:'AIR TO AIR',
        table: {
          head: ['WEAPON SELECT', 'WEAPON', 'KEY'],
          rows: [
            ['AFT',   'Gun, radar in GACQ', 'LSHIFT + X'],
            ['DOWN',  'Sidewinder',         'LSHIFT + S'],
            ['FWD',   'Sparrow',            'LSHIFT + W'],
            ['RIGHT', 'AMRAAM',             'LSHIFT + D'],
          ],
        },
        rows: [
          ['TRIGGER',       'SPACE, for the gun and every missile'],
          ['CAGE / UNCAGE', 'C, held'],
          ['UNDESIGNATE',   'S, lets go of a lock. In TWS it swaps L&S and DT2'],
          ['TDC PRESS',     'ENTER, locks him under the TDC'],
          ['DISPENSE',      'D, program 1. ARM, DISPENSER ON, ALE-47 in MAN 1'],
          ['BORESIGHT',     'HMD OFF, then Sensor Control FWD'],
          ['DIAMOND',       'hostile. A square is a friend'],
        ],
        foot: 'Any of the four brings up A/A by itself, with STORES on the left and RDR ATTK on the right. '
            + 'Nothing fires with MASTER ARM at SAFE.',
      },
      {
        id:'strike', title:'AIR TO GROUND',
        rows: [
          ['WEAPON RELEASE',  'RALT + SPACE, held'],
          ['TDC DEPRESS',     'ENTER, designates'],
          ['UNDESIGNATE',     'S. Twice: VVSLV. Twice again: snowplow'],
          ['CAGE / UNCAGE',   'C'],
          ['JDAM, JSOW',      'about 3 min to ALN QUAL 01 GOOD'],
          ['TARGETING POD',   'about 2 min to warm up, at STBY'],
          ['GBU-12 CODE',     '1688'],
          ['AGM-65F',         'about 3 min to cool, only in the air'],
          ['AGM-65F LOCK',    'from about 7.5 miles'],
          ['AGM-65E',         'self-test about 30 s'],
          ['AGM-65E CODE',    'the same as whoever lases'],
          ['GMTT',            'out to about 10 nm'],
        ],
        foot: 'The Sensor Control Switch towards a display gives that page the TDC: the diamond says which has it.',
      },
    ],
  },

  /* what a cockpit check should catch: the WRONG position of each. A procedure's
     meta.scramble says which of them it has a step for. */
  scramble: {
    parkBrake:'released', masterArm:'arm', antiSkid:'on',
    flapSw:'full', dispenser:'bypass', pitotHeat:'on',
    wingFold:'spread', selectJett:'stores',
    attSw:'stby', hookBypass:'field', strobeLt:'off',
  },

  strip: [
    { k:'RPM % L / R',  read: s => f2(s.eng.L.n2, s.eng.R.n2) },
    { k:'EGT °C L / R', read: s => f2(s.eng.L.egt, s.eng.R.egt) },
    { k:'FF pph L / R', read: s => f2(s.eng.L.ff, s.eng.R.ff) },
    { k:'HYD 1 / 2',    read: s => f2(s.hyd.a, s.hyd.b) },
    { k:'Brake psi',    read: s => s.brakePsi.toFixed(0) },
    { k:'APU',          read: s => s.apu.ready ? 'READY' : s.apu.on ? 'SPOOLING' : 'OFF' },
    { k:'INS align',    read: s => s.ins.complete ? 'ALIGNED'
                                 : (s.ins.mode ? Math.round(systems.insPct(s) * 100) + '%' : '—') },
    { k:'Bleed air',    read: s => s.bleedClosed ? 'CLOSED' : 'NORM' },
  ],

  cautions: [
    ['ckSeat','CK SEAT'], ['apuAcc','APU ACC'], ['battSw','BATT SW'],
    ['fcsHot','FCS HOT'], ['genTie','GEN TIE'], ['fuelLo','FUEL LO'],
    ['fces','FCES'], ['lGen','L GEN'], ['rGen','R GEN'],
  ],
};

const f2 = (a, b) => a.toFixed(0) + ' / ' + b.toFixed(0);
