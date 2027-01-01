/* ============================================================
   F/A-18C HORNET · THE GROUND DRILLS, THE TABLE
   Only data: strike.js, shots.js, sms.js and combat.js read it. From Chuck's F/A-18C guide, pages 366 and 372 to 393.
   The speeds, heights, ground and targets are the trainer's own: none of them is a rule of DCS.

     'gps' with laser: a laser-guided bomb. The pod finds him, the computer lets go while the button is held, the pod's laser fires late in the fall (gps.js)
     by      'ccip': he dives and lets go when the cross is on him; 'auto': level, the computer lets go;
             'rkt', 'gun': he dives and holds the pipper on him (shots.js)
             'gps': level, and it finds its own way to a place (gps.js). 'load' is the same on the ramp, with nothing to let go
     bomb    its name on the STORES page; kind: of kit/ground.js
     order   what has to be set, in the guide's order: need() of strike.js
     want    what each of them has to be. prog: which of the five programmes
     load    what hangs where; drop: the stations that let go, one from each of the first two that have any
   ============================================================ */
import { thing } from '../kit/ground.js';

/* rounds in the gun */
export const DRUM = 578;
/* what is said for each of them while it does not stand right */
export const WHY = { sta: 'No bomb is chosen: the button beside its name on STORES.', pod: 'The rockets are not chosen: 68R on STORES.', gun: 'The gun is not chosen: GUN on STORES.', fire: 'The firing mode is not SGL.', mtr: 'The rocket motor, MTR, is not at M66.', rkt: 'The rockets are not in CCIP.',
  round: 'The rounds are not set to PGU.', rate: 'The firing rate is not HI.', cannon: 'The gun is not in CCIP.', prog: 'The wrong programme is up: PROG.', mode: 'MODE is not the one of this drill.', mfuz: 'MFUZ is not set.', efuz: 'EFUZ is not set.',
  drag: 'DRAG is not set.', ht: 'HT, the height of burst, is not set.', qty: 'QTY is not entered.', mult: 'MULT is not entered.', int: 'INT is not entered.', tdc: 'The TDC is not on the HUD: Sensor Control Switch FWD.',
  dsg: 'Nothing is designated: put the velocity vector on the trucks and depress the TDC.' };

const ahead = (hdg, ft) => [Math.cos(hdg * Math.PI / 180) * ft, Math.sin(hdg * Math.PI / 180) * ft];
const MK82 = { 1: ['M', 1], 2: ['82B', 2], 3: ['82B', 2], 4: ['FLIR', 1], 6: ['S', 1], 7: ['82B', 2], 8: ['82B', 2], 9: ['M', 1] };
const SWITCHES = ['arm', 'ag', 'sta', 'prog', 'mode', 'mfuz'];
const UFC = ['qty', 'mult', 'int'];
const PODS = { 1: ['M', 1], 2: ['68R', 14], 3: ['68R', 7], 7: ['68R', 7], 8: ['68R', 14], 9: ['M', 1] };
/* a truck in a round field, between sheds to find it by */
const yard = hard => ({ land: 'field', seed: 9, floor: 500, at: 'truck', things: [thing('field', 'field', 0, 0, { size: [900, 900, 0] }), thing('truck', 'truck', 0, 0, { hdg: 100, hard }), ...[[260, -250], [330, 30], [240, 290], [-130, 360]].map(([n, e], i) => thing('shed' + (i || ''), 'building', n, e, { hdg: 100 }))] });

/* the GPS drills: bombs on their own on stations 2, 3, 7 and 8, and an apron with vehicles at 5,745 ft, the height of page 396 */
const JDAMS = { 1: ['M', 1], 2: ['J-82', 1], 3: ['J-82', 1], 4: ['C', 1], 6: ['C', 1], 7: ['J-82', 1], 8: ['J-82', 1], 9: ['M', 1] };
/* the Maverick drills: one on each of these stations, and the pod on the left cheek. Station 7 goes first with the AGM-65F (page 447), 8 with the AGM-65E (page 460) */
const MAVFS = { 1: ['M', 1], 3: ['MAVF', 1], 4: ['FLIR', 1], 6: ['S', 1], 7: ['MAVF', 1], 9: ['M', 1] };
const MAVS = { 1: ['M', 1], 2: ['MAV', 1], 3: ['MAV', 1], 4: ['FLIR', 1], 6: ['S', 1], 7: ['MAV', 1], 8: ['MAV', 1], 9: ['M', 1] };
const POD = ['flir', 'pod', 'own', 'vv', 'snow'];
const MAV = { by: 'gps', who: 'truck', wps: ['truck'], scale: 20, want: {}, steps: [7, 3], begin: { mode: 'TOO' }, foes: ['truck'], fast: 4 };
/* an airfield by the sea: a vehicle on the apron, sheds beside it */
const apron = (hdg, floor) => ({ land: 'field', seed: 21, floor, at: 'truck', things: [thing('apron', 'runway', 0, 0, { hdg, size: [1400, 1000, 0], hard: 1e9 }), thing('truck', 'truck', 0, 0, { hdg: hdg + 90 }), ...[[420, -380], [-460, 300]].map(([n, e], i) => thing('shed' + (i || ''), 'hangar', n, e, { hdg }))] });
/* a tank that drives, 11 kt on 022 as on page 450, and two more that move, far enough from him for three bricks */
const moving = { land: 'desert', seed: 31, floor: 500, at: 'truck', things: [thing('truck', 'tank', 0, 0, { hdg: 22, v: 11, name: 'tank' }), thing('left', 'truck', 14000, 9000, { hdg: 200, v: 14 }), thing('right', 'truck', -15000, -4000, { hdg: 40, v: 14 })] };
const bmp = () => field([['truck', -11, -24, 'apc', { name: 'BMP' }]], 'truck', 307);
const SET = { sel: true, efuz: 'INST', rel: 'MAN', aligned: true };
const field = (l, at, hdg) => ({ land: 'desert', seed: 24, floor: 5745, at, things: [thing('apron', 'runway', 200, -200, { hdg, size: [1700, 1300, 0], hard: 1e9 }), ...l.map(([id, n, e, type = 'truck', o]) => thing(id, type, n, e, { hdg: hdg + 90, ...o }))] });
/* the four targets of page 396, as they are typed: station, latitude, longitude, feet */
export const POINTS = { 2: ['N301715', '33', 'E565749', '29'], 3: ['N301715', '83', 'E565745', '54'], 8: ['N301718', '49', 'E565747', '61'], 7: ['N301718', '71', 'E565743', '93'] };
export const ELEV = '5745';

export const RUNS = {
  'mk82-ccip': {
    by: 'ccip', bomb: '82B', kind: 'mk82', prog: 1, order: [...SWITCHES, 'efuz', 'drag', ...UFC],
    want: { mode: 'CCIP', mfuz: 'NOSE', efuz: ['DLY1', 'INST'], drag: 'FF', qty: 2, mult: 1, int: 500 },
    load: MK82, drop: [3, 7, 2, 8], who: 'truck',
    strike: { land: 'desert', seed: 18, floor: 5000, at: 'truck', things: [thing('field', 'field', 0, 0), thing('truck', 'truck', 0, 0, { hdg: 100, hard: .5 }), thing('truck2', 'truck', ...ahead(190, 500), { hdg: 100, hard: .5 })] },
    foes: ['truck'],
    plan: { alt: 11000, ias: 380, fast: 480, hdg: 190, dive: 30, dist: 1.2, release: 5650, low: 1500, nose: 2, g: 4, hold: 1.2, hand: 5 },
  },
  'mk82-auto': {
    by: 'auto', bomb: '82B', kind: 'mk82', prog: 2, order: [...SWITCHES, 'efuz', 'drag', ...UFC, 'tdc', 'dsg', 'slew'],
    want: { mode: 'AUTO', mfuz: 'NOSE', efuz: ['DLY1', 'INST'], drag: 'FF', qty: 2, mult: 1, int: 500 },
    load: MK82, drop: [3, 7, 2, 8], who: 'trucks',
    strike: { land: 'desert', seed: 18, floor: 5000, at: 'truck', things: [thing('field', 'field', 0, 0), thing('truck', 'truck', ...ahead(190, -250), { hdg: 100, hard: .5 }), thing('truck2', 'truck', ...ahead(190, 250), { hdg: 100, hard: .5 })] },
    foes: ['truck', 'truck2'],
    start: { nm: 22, hdg: 190, up: 13200, ias: 450 },
  },
  'mk20-ccip': {
    by: 'ccip', bomb: 'RE', kind: 'mk20', prog: 1, order: [...SWITCHES, 'ht', ...UFC],
    want: { mode: 'CCIP', mfuz: 'VT', ht: 1500, qty: 2, mult: 1, int: 500 },
    load: { 1: ['M', 1], 2: ['C', 2], 3: ['RE', 2], 4: ['FLIR', 1], 6: ['S', 1], 7: ['RE', 2], 8: ['C', 2], 9: ['M', 1] }, drop: [3, 7], who: 'vehicles',
    strike: { land: 'field', seed: 21, floor: 40, at: 'truck', things: [thing('apron', 'runway', ...ahead(175, 150), { hdg: 175, size: [900, 220, 0], hard: 1e9 }), ...[0, 110, 220].map((d, i) => thing('truck' + (i || ''), 'truck', ...ahead(175, d), { hdg: 85, hard: .6 }))] },
    foes: ['truck'],
    plan: { alt: 6000, ias: 320, fast: 490, hdg: 175, dive: 30, dist: 1.2, release: 2600, low: 700, nose: 2, g: 4, hold: 1.2, hand: 5 },
  },
  'rockets-ccip': {
    by: 'rkt', bomb: '68R', kind: 'hydra', order: ['arm', 'ag', 'pod', 'fire', 'mtr', 'rkt'], want: { pod: true, fire: 'SGL', mtr: 'M66', rkt: 'CCIP' },
    load: PODS, drop: [2, 8, 3, 7], who: 'truck', strike: yard(.35), foes: ['truck'],
    plan: { alt: 4500, ias: 480, fast: 520, hdg: 10, dive: 15, dist: 1.2, low: 300, nose: 1.3, g: 4, hand: 5 },
  },
  'gun-strafe': {
    by: 'gun', bomb: '68R', kind: 'm61', order: ['arm', 'ag', 'gun', 'round', 'rate', 'cannon'], want: { gun: true, round: 'pgu', rate: 'hi', cannon: 'CCIP' },
    load: PODS, drop: [2, 8, 3, 7], who: 'truck', strike: yard(.12), foes: ['truck'],
    plan: { alt: 5000, ias: 480, fast: 510, hdg: 10, dive: 20, dist: 1.2, low: 200, nose: 1.3, g: 5, hand: 5 },
  },
  'gbu38-load': {
    by: 'load', bomb: 'J-82', kind: 'gbu38', order: ['view', 'nav', 'sel', 'mode', 'efuz', 'rel', 'qty', 'pp', 'sta', 'elev', 'lat', 'lon'], want: { mode: 'PP', qty: [2, 3, 7, 8] },
    load: JDAMS, steps: [2, 3, 8, 7], begin: { mode: 'PP' },
  },
  'gbu38-pp': {
    by: 'gps', bomb: 'J-82', kind: 'gbu38', order: ['view', 'arm', 'ag', 'sel', 'mode', 'efuz', 'rel', 'qty', 'pp', 'hsi', 'disp'], want: { mode: 'PP', qty: [2, 3, 7, 8] },
    load: JDAMS, steps: [2, 3, 8, 7], begin: { ...SET, mode: 'PP', qty: [2, 3, 7, 8] }, who: 'trucks', reach: [3.3, 10.5, 12], scale: 20, fast: 7,
    aims: { 2: 'truck', 3: 'truck2', 8: 'truck3', 7: 'truck4' },
    strike: field([['truck', 0, 0], ['truck2', 51, -328], ['truck3', 320, -147], ['truck4', 342, -469]], 'truck3', 307), foes: ['truck', 'truck2', 'truck3', 'truck4'],
    start: { nm: 21.8, hdg: 307, up: 19150, ias: 365, aside: -10 }, seen: [1700, 1750],
  },
  'gbu38-too': {
    by: 'gps', bomb: 'J-82', kind: 'gbu38', order: ['view', 'nav', 'sel', 'mode', 'efuz', 'rel', 'qty', 'pp', 'ag', 'flir', 'pod', 'own', 'vv', 'snow', 'slew', 'nar', 'zoom', 'track', 'dsg', 'arm', 'disp'], want: { mode: 'TOO', qty: [2], zoom: 8 },
    load: JDAMS, steps: [2, 3, 8, 7], begin: { ...SET, efuz: 'OFF', sel: false, mode: 'PP', qty: [2], pod: true }, who: 'truck', reach: [3, 9, 10.2], scale: 20, fast: 7,
    aims: { 2: 'truck' }, strike: field([['truck', -11, -24]], 'truck', 307), foes: ['truck'],
    start: { nm: 17, hdg: 307, up: 16655, ias: 336, aside: -8 }, seen: [700, 240],
  },
  'agm65f-seeker': {
    ...MAV, mav: 'seeker', bomb: 'MAVF', kind: 'agm65', order: ['view', 'ag', 'sel', 'mpage', 'cool', 'arm', 'mown', 'unc', 'lock'], load: MAVFS, reach: [1.2, 7.5, 7.5],
    strike: apron(250, 40), start: { nm: 10, hdg: 250, up: 4620, ias: 420, aside: -8 }, seen: [500, 200],
  },
  'agm65f-pod': {
    ...MAV, mav: 'pod', bomb: 'MAVF', kind: 'agm65', order: ['view', 'ag', 'pod', 'flir', 'own', 'vv', 'snow', 'nar', 'slew', 'dsg', 'sel', 'mpage', 'cool', 'arm', 'mown', 'unc'], load: MAVFS, reach: [1.2, 7.5, 7.5],
    begin: { mode: 'TOO', pod: true }, strike: apron(207, 39), start: { nm: 9, hdg: 207, up: 6420, ias: 320, aside: -8 }, seen: [500, 200],
  },
  'agm65f-gmt': {
    ...MAV, mav: 'gmt', who: 'tank', bomb: 'MAVF', kind: 'agm65', order: ['view', 'radar', 'ag', 'sel', 'mpage', 'cool', 'arm', 'gmt', 'rown', 'bars', 'trk', 'mown', 'unc'], load: MAVFS, reach: [1.2, 7.5, 7.5],
    strike: moving, start: { nm: 10.5, hdg: 50, up: 8540, ias: 420, aside: -8 }, seen: [500, 220],
  },
  agm65e: {
    ...MAV, mav: 'laser', who: 'BMP', bomb: 'MAV', kind: 'agm65l', order: ['view', 'ag', 'arm', 'sel', 'mpage', 'cool', 'inst', 'codes', ...POD, 'ltdr', 'slew', 'nar', 'track', 'dsg', 'ltdc', 'mown', 'unc'], load: MAVS, steps: [8, 2, 7, 3], reach: [1.5, 9.8, 9.8],
    begin: { mode: 'TOO', pod: true }, strike: bmp(), start: { nm: 14, hdg: 307, up: 16260, ias: 366, aside: -8 }, seen: [700, 240],
  },
  'agm65e-jtac': {
    ...MAV, mav: 'jtac', who: 'BMP', bomb: 'MAV', kind: 'agm65l', order: ['view', 'ag', 'arm', 'sel', 'mpage', 'cool', 'inst', 'codes', 'mown', 'unc'], load: MAVS, steps: [8, 2, 7, 3], reach: [1.5, 9.8, 9.8],
    strike: { ...bmp(), laser: { on: true, code: 1456, t: 0, by: 'man', at: 'truck' } }, start: { nm: 13, hdg: 307, up: 13360, ias: 420, aside: -8 }, seen: [700, 240],
  },
  gbu12: {
    by: 'gps', laser: true, bomb: '82LG', kind: 'gbu12', order: ['view', 'arm', 'ag', 'sel', 'mode', 'efuz', 'flir', 'pod', 'own', 'vv', 'snow', 'ltdr', 'slew', 'nar', 'zoom', 'track', 'dsg', 'ltdc', 'code'], want: { mode: 'AUTO', qty: [2, 3, 7, 8], track: 'point', zoom: 9, code: '1688' },
    load: { 1: ['M', 1], 2: ['82LG', 1], 3: ['82LG', 1], 4: ['C', 1], 6: ['C', 1], 7: ['82LG', 1], 8: ['82LG', 1], 9: ['M', 1] }, steps: [2, 8, 3, 7], begin: { mode: 'CCIP', qty: [2, 3, 7, 8], aligned: true, pod: true }, who: 'BMP', reach: [3, 0, 5.5], scale: 20,
    wps: ['truck'], strike: field([['truck', -11, -24, 'apc', { name: 'BMP' }]], 'truck', 307), foes: ['truck'],
    start: { nm: 14, hdg: 307, up: 14755, ias: 420, aside: -8 }, seen: [700, 240],
  },
  'agm154-too': {
    by: 'gps', bomb: 'JSA', kind: 'agm154', order: ['view', 'ag', 'sel', 'mode', 'efuz', 'rel', 'qty', 'pp', 'ht', 'disp', 'arm', 'hsi', 'wp', 'dsg'], want: { mode: 'TOO', qty: [8], ht: 100 },
    load: { 1: ['M', 1], 2: ['JSA', 2], 3: ['JSC', 2], 4: ['C', 1], 6: ['C', 1], 7: ['JSC', 2], 8: ['JSA', 2], 9: ['M', 1] }, steps: [8, 2], begin: { ...SET, efuz: 'OFF', sel: false, mode: 'PP', qty: [8] }, who: 'vehicles', reach: [3.7, 18.5, 18.5], scale: 40, fast: 10,
    wps: ['truck', 'truckB'],
    strike: field([['truck', 0, 0], ['truck2', 60, 70], ['truck3', -60, 80], ['truckB', 570, -210], ['truckB2', 630, -140], ['truckB3', 510, -130]], 'truck', 340), foes: ['truck', 'truckB'],
    start: { nm: 27, hdg: 340, up: 17555, ias: 362, aside: 9 }, seen: [1150, 420],
  },
};
