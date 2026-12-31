/* ============================================================
   MIG-21BIS · THE GUNSIGHT AND WHAT STANDS ROUND IT
   The glass, its lamps and its two range scales, and the dials either side of it. The needles are those
   of the photo; every dial leans a little, so each printed mark was measured where the photo has it:
   angles clockwise from the top, about the needle's own pivot.
   ============================================================ */
import { needle } from '../../kit/needles.js';
import { spotter } from '../../kit/spotter.js';
import { LENS, aspWheels, lens, rwr, sight, sightWindows, upkPanel, view as out } from './glass.js';
import * as own from '../systems.js';
import { art } from './sight.art.js';

const view = 'sight', n0 = (v, dp = 0) => v.toFixed(dp).replace(/^-(0(\.0+)?)$/, '$1');

/* a handle worked in another picture: `face` is laid over it while it is not where the photo has it */
const elsewhere = (id, name, sw, away, face, [x, y, w, h]) => ({ id, view, kind: 'inst', deco: true, name, x, y, w, h, art,
  data: S => ({ away: S.sw[sw] === away ? 1 : 0 }), draw(c, d, A) { if (d.away) A.face(face); }, read: S => S.sw[sw] });

/* 1 to 9 km of the two grey scales; nothing locked, and it lies where the photo has it */
const REST = -24.7;

/* In a dive at the ground the glass, the needles and the two lamps beside them are read together: with one of these in its `look` the photo comes this near, and on a phone as near as they all fit */
const NEAR = px => S => S.strike ? px : 0;

/* the two lamps of an attack each for itself, with the word beside it: as one, they are as wide as the sight, and on a phone the page then lets them go. `sightLts` draws them */
const lampOf = (id, name, k, x, y, w, h) => ({ id, view, kind: 'inst', name, x, y, w, h, data: () => ({}), draw() {}, read: S => S.caution[k] ? 'red' : 'out' });

export const gauges = [
  out({ view, art }),
  { ...sight({ id: 'asp', view, name: 'SIGHT GLASS', art }), near: S => S.air.scene === 'kh66' ? 480 : NEAR(420)(S), close: S => S.air.scene === 'kh66' },          // a ship three miles off is a line: with the stick open too the glass stays near
  lens({ id: 'sightLts', view, name: 'SIGHT LAMPS', items: LENS.sight_sight, says: own.sightLampsSay, face: { egress: 'egress' }, art }),
  lens({ id: 'readyLt', view, name: 'READY LAMP', items: LENS.ready_sight }), rwr({ id: 'rwr', view }),
  lampOf('lnchLt', 'LNCH LAMP', 'lnch', 624, 452, 100, 84), lampOf('egressLt', 'EGRESS LAMP', 'egress', 1146, 440, 102, 118),
  /* dark in the photo; lit, it is the one of guide page 198 */
  { id: 'lt62', view, kind: 'inst', name: 'R-60 LAMP (62)', x: 1346, y: 1024, w: 56, h: 56, art, data: S => ({ on: S.caution.r60 ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face('lit62'); }, read: S => S.caution.r60 ? '62 lit' : 'out' },

  /* the same needles in a dive at the ground: both scales in one frame, and the lowest row to be read. It lies under the other, whose words are for missiles */
  { id: 'gndRng', view, kind: 'inst', name: 'RANGE TO THE GROUND', x: 896, y: 456, w: 224, h: 132, near: NEAR(132), data: () => ({}), draw() {}, read: S => S.strike ? own.needleSays(S) : 'only at the ground' },
  { ...needle({ id: 'aspRng', view, name: 'MISSILE RANGE', x: 922, y: 516, w: 194, h: 72, art, face: 'rng',
    hands: [{ put: 'rngN', home: REST, scale: [[0, REST], [1, -24], [3, -11.9], [5, .2], [7, 12], [9, 24.4]], value: own.aspWhite }],
    read: S => own.aspKm(S) ? n0(own.aspKm(S), 1) + ' km' : 'no range' }), near: NEAR(80) },
  /* the red one above it goes with it: 400 m at its stop, and 200 more for every kilometre */
  needle({ id: 'aspRed_sight', view, deco: true, name: 'GUN RANGE', x: 896, y: 456, w: 224, h: 70, art, face: 'red',
    hands: [{ put: 'redN', home: -22.9, scale: [[400, -22.9], [800, -11.2], [1200, .4], [1600, 12.4], [2000, 24.2]], value: own.aspRange }] }),
  needle({ id: 'mslKm_sight', view, deco: true, name: 'RANGE, SMALL DIAL', x: 738, y: 492, w: 78, h: 38, art, face: 'km',
    hands: [{ put: 'kmN', home: -37.9, scale: [[1.9, -37.9], [2, -33.3], [2.5, -12.7], [3, 2.1], [3.5, 14], [4, 21], [4.5, 28.4], [5, 36.9]], value: S => own.aspKm(S) ? Math.min(5, Math.max(2, own.aspKm(S))) : 0 }] }),

  needle({ id: 'aoaG', view, name: 'ANGLE OF ATTACK', x: 1668, y: 818, w: 180, h: 178, art, face: 'aoa',
    hands: [{ put: 'aoaN', home: 223.8, scale: [[-10, 158.2], [-5, 186], [0, 213], [5, 237.9], [10, 262.4], [15, 287.7], [20, 313.4], [25, 340.1], [30, 366.9], [33, 382]], value: S => S.air.aoa }],
    read: S => n0(S.air.aoa) + '\u00b0' }),
  needle({ id: 'gG', view, name: 'ACCELERATION', x: 1447, y: 814, w: 180, h: 178, art, face: 'g',
    hands: [{ put: 'gN', home: 13.9, scale: [[-5, -105], [-4, -85.4], [-3, -65.6], [-2, -45], [-1, -21.8], [0, -1.3], [1, 20.1], [2, 40.8], [3, 64.6], [4, 86.5], [5, 110.1], [6, 136.3], [7, 156.8], [8, 182.6], [9, 204.7], [10, 227.3]], value: S => S.air.g }],
    read: S => n0(S.air.g, 1) + ' g' }),
  needle({ id: 'aru', view, name: 'STABILIZER ARM (ARU)', x: 444, y: 850, w: 126, h: 140, art, face: 'aru',
    hands: [{ put: 'aruN', home: -73.8, scale: [[450, -112.6], [500, -93.2], [550, -67.2], [600, -47.4], [650, -22], [700, 2.3], [750, 37.1], [800, 64.4], [850, 87.9]], value: S => S.aru }],
    read: S => n0(S.aru) + ' km/h' }),
  needle({ id: 'coneG', view, name: 'INLET CONE', x: 420, y: 628, w: 160, h: 158, art, face: 'cone',
    hands: [{ put: 'coneN', home: 197, scale: [[0, 177.8], [5, 192.3], [10, 208.2], [15, 223.8], [20, 239], [25, 254.8], [30, 270], [35, 285.3], [40, 301.6], [45, 315], [50, 329.9], [55, 343.9], [60, 358.2], [65, 373], [70, 388.2], [75, 403.1], [80, 419.3], [90, 450], [100, 479.7]], value: S => S.cone }],
    read: S => n0(S.cone) + ' %' }),

  sightWindows({ id: 'windows_sight', view, face: 'windows', art }), aspWheels({ id: 'wheels_sight', view, art }), upkPanel({ id: 'upk_sight', view }),
  lens({ id: 'sua_sight', view, name: 'ANGLE OF ATTACK LAMPS', deco: true, items: LENS.sua_sight }),
  lens({ id: 'atc_sight', view, name: 'ATC RESP', deco: true, items: LENS.atc_sight }),
  /* the hit, seen from outside: over the right-hand window, once the nose is coming up */
  spotter({ id: 'hit_sight', view, box: [1290, 94, 600, 353], guns: true, when: own.offHim }),
  elsewhere('noseBrake_sight', 'NOSEGEAR BRK', 'noseBrake', 'off', 'nose', [510, 984, 170, 96]),
  elsewhere('pitotSel_sight', 'PITOT', 'pitotSel', 'stby', 'pitot', [1890, 1026, 30, 54]),
];
