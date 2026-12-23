/* ============================================================
   F-16C · THE CAUTION PANEL AND THE HYDRAULIC GAUGES
   The photo was taken with every caption lit. The face is the panel with
   its lamps out; a lamp that is on is its own tile of the photo laid back over it.
   ============================================================ */
import { art } from './caution.art.js';
import { angleOf } from '../../kit/dials.js';

const VIEW = 'caution', RAD = Math.PI / 180;

/* ---------------- the captions ---------------- */
/* Four across and eight down: the cut-out, what is on the glass, and the lamp in S.caution that
   lights it. Those without one only come on with the MAL & IND LTS button. */
const TILES = [
  ['flcsFault', 'FLCS FAULT', 'flcsFault'], ['engineFault', 'ENGINE FAULT'], ['avionicsFault', 'AVIONICS FAULT'], ['seatNot', 'SEAT NOT ARMED', 'seatNot'],
  ['elecSys', 'ELEC SYS', 'elecSys'], ['sec', 'SEC', 'sec'], ['equipHot', 'EQUIP HOT', 'equipHot'], ['nwsFail', 'NWS FAIL'],
  ['probeHeat', 'PROBE HEAT', 'probeCau'], ['fuelOil', 'FUEL/OIL HOT'], ['radarAlt', 'RADAR ALT'], ['antiSkid', 'ANTI SKID', 'antiSkid'],
  ['cadc', 'CADC'], ['inletIcing', 'INLET ICING'], ['iff', 'IFF'], ['hook', 'HOOK'],
  ['storesConfig', 'STORES CONFIG'], ['overheat', 'OVERHEAT', 'overheat'], ['nuclear', 'NUCLEAR'], ['obogs', 'OBOGS'],
  ['atf', 'ATF NOT ENGAGED'], ['eec', 'EEC'], ['bar1'], ['cabinPress', 'CABIN PRESS'],
  ['fwdFuel', 'FWD FUEL LOW', 'fuelLow'], ['buc', 'BUC'], ['bar2'], ['bar3'],
  ['aftFuel', 'AFT FUEL LOW', 'fuelLow'], ['bar4'], ['bar5'], ['bar6'],
];
const GHOST = .022;                        // how much of a caption shows with its lamp out
const testing = S => !!S.power && S.sw.malIndTest === 'in';
const lit = S => testing(S) ? TILES : TILES.filter(t => t[2] && S.power && S.caution[t[2]]);

const cautions = {
  id: 'cautions', view: VIEW, kind: 'inst', name: 'CAUTION PANEL', x: 228, y: 340, w: 676, h: 564, art,
  data: S => ({ on: testing(S) ? 'all' : lit(S).map(t => t[0]).join() }),
  draw(c, d, A) {
    if (d.on === 'all') return;           // that is the photo
    const on = d.on ? d.on.split(',') : [];
    A.face('panel');
    for (const [key] of TILES) if (!on.includes(key)) A.put(key, { alpha: GHOST });
    for (const key of on) A.put(key);
  },
  read: S => testing(S) ? 'every light on (test)' : lit(S).map(t => t[1]).join(', ') || 'all out',
};

/* ---------------- hydraulic pressure ---------------- */
/* The dials are seen from a little to one side, `k` times as tall as they are wide, and the needle
   turns in that plane. The angles are those of the printed marks, laid flat. The hub stands up over
   the root of the needle, so it goes on last. */
const HOME = -6.4;
const hyd = ({ id, letter, name, x, y, pivot: [px, py], k, scale, value, clip }) => ({
  id, view: VIEW, kind: 'inst', name, x, y, w: 150, h: 156, art,
  data: S => ({ a: Math.round(angleOf(scale, S.power ? value(S) : 0) * 10) / 10 }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face(id);
    c.save();
    if (clip) { c.beginPath(); clip.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.clip(); }
    c.translate(px, py); c.scale(1, k); c.rotate((d.a - HOME) * RAD); c.scale(1, 1 / k); c.translate(-px, -py);
    A.put('stem' + letter); A.put('needle' + letter);
    c.restore();
    A.put('hub' + letter);
  },
  read: S => S.power ? (Math.round(value(S) / 50) * 50).toLocaleString('en-US') + ' psi' : 'no power',
});

export const gauges = [
  cautions,
  hyd({ id: 'hydA', letter: 'A', name: 'HYD PRESS A', x: 968, y: 166, pivot: [1040.3, 244.8], k: 1.073, value: S => S.hyd.a,
    scale: [[0, 111.8], [500, 151.6], [1000, 191.3], [1500, 231.2], [2000, 270.3], [2500, 309.2], [3000, 348.5], [3500, 389.9], [4000, 431.3]] }),
  hyd({ id: 'hydB', letter: 'B', name: 'HYD PRESS B', x: 1099, y: 318, pivot: [1171.3, 396.8], k: 1.078, value: S => S.hyd.b,
    scale: [[0, 111.1], [500, 151.7], [1000, 191.2], [1500, 231.4], [2000, 269.9], [2500, 308.7], [3000, 348], [3500, 388.9], [4000, 430]],
    clip: [[1090, 300], [1260, 300], [1260, 462], [1180, 458.5], [1090, 460.5]] }),   // the top of the stick is in front of it
];
