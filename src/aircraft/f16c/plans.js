/* ============================================================
   F-16C VIPER · THE GROUND DRILLS, THE TABLE
   What each one begins with and how it is flown. Only data, and it imports nothing of the jet: runs.js, pod.js, mark.js, mav.js and radar.js, which import each other, all read it.

   RUNS, by S.air.scene:
     load, sel     stations and the kind that is up when it begins; g: what of S.g is other than in groundState(); pts, stpt: the steerpoints, feet, and the one that is selected
     strike, foes  for strikeState(); and the ids of those that have to burn, the one the run is flown at first
     plan          for run() of kit/ground.js; again: how far out, nm, the second and later runs begin; slow: how fast the world goes while he aims
     nose          degrees the nose stands over your path: [on the way there, at the release]. In the guide's pictures the marker is 2 to 3 degrees under the gun cross to begin with, and close by it when the bomb goes
     needs         every switch that has to be right before you are flown in, in the order they are asked for: the words are those of NEED
     wide          for one who stands off to the side: { hdg, from, dist } the way there, past him. When all switches are right and the student has had time to see him at the edge of the glass, you are turned towards him
     ded, code, laser   the page of the DED at the start; the code the bomb was given on the ground; it has to be lased until it hits
     post          the bomb is marked with a press in CCIP while the pipper still waits at the foot of the glass (S.g.post), and then you level off, `down` ft under where you pressed. The dive itself meets the ground `far` ft behind him
     helmet, look  he can be marked with the helmet; and seconds to see where he is before you are turned towards him
     pod           what of S.pod is other than when it has just been switched on
     zone          of a CBU-105: from how many miles to how many it gets there, as the bracket on the HUD has it, and where the computer lets it go
     mav           what of S.mav is other than in mavStart(). wait, least: with a Maverick you never get nearer than so many miles before everything is set, and before it has gone; friend: nothing is shot at him
     radar, map    he is designated with the ground radar: radar.js; and what of S.map is other than in groundState()
     beside        feet north and east of him: there the cursor lays the box in VIS
     reach         how near, ft, the pipper has to be for the step to say: now. The last moment before that goes slower still
   ============================================================ */
import { column, RAD, thing } from '../kit/ground.js';

export const POD = 19;                                                               // rockets in one launcher
const row = (n, kind) => [3, 7, 4, 6].map((no, i) => ({ no, kind, left: Math.floor(n / 4) + (i < n % 4 ? 1 : 0) }));
const other = (n, kind) => [{ no: 5, kind, left: n }];
/* the vehicle of pages 351, 352 and 386: tracks and a small turret with a short gun */
const CARRIER = { name: 'armoured carrier' };
/* a winding track, given in feet along the way of the run and to the right of it */
const winds = (hdg, ...L) => L.map(([a, b]) => { const c = Math.cos(hdg * RAD), s = Math.sin(hdg * RAD); return [a * c - b * s, a * s + b * c]; });
/* a dry river bed does not go straight: pieces of some 200 ft, winding from the one side of the line to the other */
const bends = (...L) => L.flatMap(([a, b], i) => { if (!i) return [[a, b]]; const [c, d] = L[i - 1], l = Math.hypot(a - c, b - d), n = Math.max(1, Math.round(l / 200)); return Array.from({ length: n }, (_, j) => { const k = (j + 1) / n, w = Math.min(1, 4 * k * (1 - k)) * (105 * Math.sin(i * 2 + j * .55) + 45 * Math.sin(i + j * 1.35)); return [c + (a - c) * k - (b - d) / l * w, d + (b - d) * k + (a - c) / l * w]; }); });
const ROVER = [-19931, -22928];
/* along the way of the run from him, to the right of it, how wide, how high, how long and how much askew */
const RIDGES = [[30000, -42000, 22000, 2300, 60000, 6], [-60000, -47000, 24000, 2600, 50000, -8], [100000, -30000, 21000, 1900, 30000, 14], [15000, 44000, 24000, 2500, 70000, -5], [-70000, 40000, 20000, 1700, 40000, 9], [105000, 52000, 26000, 2700, 40000, -12], [150000, 6000, 30000, 1500, 20000, 90],
  [-34000, -25000, 7000, 900, 3000, 20], [-14000, -21000, 6500, 800, 0, 0], [9000, -26000, 8000, 1100, 5000, -15], [-46000, 21000, 6500, 700, 2000, 8], [-20000, 24000, 7500, 1000, 4000, -25], [28000, 21000, 7000, 800, 0, 0], [52000, 27000, 8000, 900, 6000, 12]];
export const RUNS = {
  mk82: {
    load: [...other(2, 'gbu12'), ...row(10, 'mk82')], sel: 'gbu12', g: { prof: 2 }, pts: { 1: [4000, -42000] },
    strike: { floor: 4770, land: 'plain', seed: 5, things: [thing('t', 'truck', 0, 0, { hdg: 40, hard: .4 }), thing('f', 'field', 0, 0, { cut: 77 })], at: 't' }, foes: ['t'],
    plan: { kind: 'mk82', dive: 30, turn: -41, hdg: 257, alt: 15400, ias: 397, fast: 457, release: 8350, g: 5, climb: 30, dist: 4 }, nose: [3.4, .6], again: 1.5, slow: .4, reach: 115,
    needs: 'fcr laser ag arm sms mk82 prof1 ccip nstl sgl rp1 clear',
  },
  strafe: {
    load: row(6, 'mk82'), sel: 'mk82', pts: { 1: [60000, -9000] },
    strike: { floor: 3380, land: 'desert', seed: 11, at: 't', things: [thing('t', 'truck', 0, 0, { hdg: 340, hard: .2 }), thing('a', 'truck', 230, -150, { hdg: 60 }), thing('b', 'car', 90, 260, { hdg: 20 }), thing('c', 'apc', 420, 90, { hdg: 300 }), thing('d', 'truck', -170, -210, { hdg: 100 })] }, foes: ['t'],
    plan: { kind: 'm61', dive: 16, turn: 30, hdg: 354, alt: 4000, ias: 450, low: 300, hold: 2, climb: 20, dist: 4 }, again: 1.5, slow: .6,
    needs: 'fcr laser ag arm sms gun rng6000 clear',
  },
  /* the ballutes stop them short: from here the pipper never gets off the foot of the glass on to him. The men who made the guide's picture had round fields there, and so has he */
  mk82air: {
    load: [...other(2, 'mk82'), ...row(6, 'mk82air')], sel: 'mk82', g: { prof: 2 }, pts: { 1: [21000, -62000] },
    strike: { floor: 5160, land: 'plain', seed: 17, things: [thing('t', 'truck', 0, 0, { hdg: 285 }), thing('b', 'truck', -80, 30, { hdg: 290 }), thing('c', 'apc', 80, -40, { hdg: 280 }), thing('f', 'field', 0, 0, { cut: 200 })], at: 't' }, foes: ['t'],
    plan: { dive: 11, hdg: 285, alt: 10100, ias: 504, low: 3000, hold: 3, climb: 20, dist: 3, nose: 1.8 }, again: 1.5, slow: .5, post: { down: 700, far: 20700 },
    needs: 'fcr ag arm sms mk82air prof1 ccip nstl pair gap25 rp2 clear spot',
  },
  /* a tanker under the coast, off to the right where only the helmet sees him */
  dtos: {
    load: row(4, 'mk82'), sel: 'mk82', g: { prof: 2, soi: 'L', p: { 1: { mode: 'CCIP', fuze: 'NSTL', pair: false, gap: 10, rp: 1 }, 2: { mode: 'CCIP', fuze: 'NSTL', pair: false, gap: 10, rp: 1 } } }, pts: { 1: [14000, -38000] },
    strike: { floor: 0, land: 'coast', seed: 6, scene: { coast: { n: 6200, e: -4300, hdg: 145 }, towns: [] }, things: [thing('t', 'tanker', 0, 0, { hdg: 98, hard: 5 })], at: 't',
      hills: [{ n: 17500, e: -7000, r: 8000, h: 1700 }, { n: 11500, e: -17500, r: 9000, h: 1500, long: 9000, hdg: 50 }] }, foes: ['t'],
    plan: { kind: 'mk82', alt: 6800, ias: 490, from: 7, dist: 1, hold: 3, nose: 2.2 }, wide: { hdg: 294, off: 20, from: 10, dist: 2.5 }, slow: .6, helmet: true, look: 6, pod: { mode: 'whot', f: 1 },
    needs: 'ralt ag arm dset hmcs hud mark tgpR mid',
  },
  wcmdVis: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'cbu105', left: 1 }, { no: 7, kind: 'cbu105', left: 1 }], sel: 'mk82', pts: { 1: [36000, 9000] },
    strike: { floor: 510, land: 'field', seed: 12, scene: { towns: [{ n: 2700, e: -4700, r: 2200 }] }, things: [thing('t', 'apc', 0, 0, { hdg: 40, name: 'armoured carrier' }), thing('t2', 'apc', -95, -80, { hdg: 40, name: 'armoured carrier' })], at: 't' }, foes: ['t', 't2'],
    plan: { kind: 'cbu105', alt: 4740, ias: 630, hdg: 300, from: 10.5, dist: 3, hold: 4, nose: 2 }, slow: .8, zone: { min: 3, max: 7.5, best: 6.6 },
    needs: 'fcr ag arm sms cbu105 pwr vis ba2000 back clear hud mark',
  },
  wcmdPre: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'cbu105', left: 1 }, { no: 7, kind: 'cbu105', left: 1 }], sel: 'cbu105', pts: { 1: [52, -38] },
    g: { on: true, wc: { on: true, t: 99, mode: 'VIS', ba: 2000, cntl: false }, L: { slots: ['fcr', 'flcs', 'tgp'], at: 2, menu: false }, R: { slots: ['sms', 'hsd', ''], at: 0, menu: false } },
    strike: { floor: 560, land: 'field', seed: 4, scene: { towns: [{ n: 3300, e: -2600, r: 2300 }] }, things: [thing('t', 'apc', 0, 0, { hdg: 70, name: 'armoured carrier' }), thing('t2', 'apc', -40, -110, { hdg: 70, name: 'armoured carrier' })], at: 't' }, foes: ['t', 't2'],
    plan: { kind: 'cbu105', alt: 5580, ias: 612, hdg: 301, from: 10.5, dist: 3, hold: 4, nose: 2 }, slow: .8, zone: { min: 3, max: 7.5, best: 6.6 },
    needs: 'ag arm sms cbu105 pwr pre ba2000 back clear pod tgp soi area whot naro zoom over point',
  },
  rockets: {
    load: [...other(4, 'mk82'), { no: 3, kind: 'hydra', left: 38 }, { no: 7, kind: 'hydra', left: 38 }], sel: 'mk82', g: { pair: true }, pts: { 1: [16000, -60000] },
    strike: { floor: 4860, land: 'plain', seed: 9, things: [thing('t', 'truck', 0, 0, { hdg: 10 }), thing('f', 'field', 0, 0, { cut: 60 })], at: 't' }, foes: ['t'],
    plan: { kind: 'hydra', dive: 22, turn: -30, hdg: 281, alt: 6500, ias: 480, low: 1200, hold: 1.8, climb: 25, dist: 4 }, again: 1.5, slow: .5,
    needs: 'fcr laser ag arm sms hydra single clear',
  },
  /* the road lies a little askew to the way you come, as on page 366, so that the trucks are not hidden by the fall line */
  cbu87: {
    load: [...other(4, 'mk82'), ...row(8, 'cbu87')], sel: 'mk82', g: { prof: 2, p: { 1: { mode: 'CCIP', fuze: 'NOSE', pair: true, gap: 100, rp: 1 }, 2: { mode: 'CCRP', fuze: 'NOSE', pair: false, gap: 10, rp: 1 } } }, pts: { 1: [14000, -9000] },
    strike: { floor: 5150, land: 'desert', seed: 3, scene: { towns: [], roads: [{ w: 34, to: [[-20000, 21400], [-9000, 9700], [0, 0], [360 * Math.cos(313 * RAD), 360 * Math.sin(313 * RAD)], [10000, -10600], [24000, -26500]] }] }, things: column('t', 'truck', 4 * 90 * Math.cos(313 * RAD), 4 * 90 * Math.sin(313 * RAD), 313, 5, 90, { size: [33, 12, 12], dark: .55 }), at: 't5' }, foes: ['t5', 't4', 't3', 't2', 't'],
    plan: { kind: 'cbu87', dive: 30, turn: -30, hdg: 321, alt: 12300, ias: 386, fast: 435, release: 3890, hold: 3.2, g: 5, climb: 30, dist: 4 }, nose: [3.4, .6], again: 1.5, slow: .4, reach: 260,
    needs: 'fcr ag arm sms cbu87 prof1 ccip nstl sgl gap200 rp8 clear',
  },
  /* the target stands on steerpoint 2, 8 to 12 degrees to the right of where you go: past the edge of the glass */
  snakeye: {
    load: [...other(2, 'mk82'), ...row(12, 'snakeye')], sel: 'mk82', ded: 'list', g: { p: { 1: { mode: 'CCIP', fuze: 'NOSE', pair: false, gap: 10, rp: 1 }, 2: { mode: 'CCRP', fuze: 'NOSE', pair: false, gap: 100, rp: 3 } } }, pts: { 1: [-9000, 52000], 2: [0, 0] },
    strike: { floor: 5020, land: 'desert', seed: 14, things: [thing('t', 'truck', 0, 0, { hdg: 60 })], at: 't' }, foes: ['t'],
    plan: { kind: 'snakeye', alt: 6460, ias: 520, from: 8, dist: 1.5, hold: 3, nose: 2.5 }, wide: { hdg: 278, off: 8.5, from: 12, dist: 4 }, slow: .7,
    needs: 'cni stpt2 fcr ag arm sms snakeye prof2 ccrp nstl pair gap100 rp3 clear',
  },
  /* he stands a few steps beside steerpoint 2, so that the pod has something to be moved for */
  mk84: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'mk84', left: 1 }, { no: 7, kind: 'mk84', left: 1 }], sel: 'mk82', pts: { 1: [30000, 40000], 2: [-42, 24] },
    strike: { floor: 4844, land: 'plain', seed: 8, things: [thing('t', 'ifv', 0, 0, { hdg: 250, ...CARRIER }), thing('f', 'field', 300, -200, { cut: 40 })], at: 't' }, foes: ['t'],
    plan: { kind: 'mk84', alt: 9000, ias: 404, hdg: 300, from: 9, dist: 4, hold: 'hit', nose: 2.6 }, slow: .8,
    needs: 'ralt pod fcr laser ag arm sms mk84 prof2 ccrp nstl sgl rp1 clear tgp stpt2 soi area naro zoom over point',
  },
  /* Mavericks: level, straight at him, and the nearer the slower, so there is time for every switch. A friend to line the missiles up on, with the pod on him */
  bsgt: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'agm65g', left: 1 }, { no: 7, kind: 'agm65g', left: 1 }], sel: 'mk82', pts: { 1: [-60, 70] }, mav: { on: true, t: 99, set: { 3: false, 7: false } }, pod: { mode: 'whot', f: 0, z: 9, to: 9 }, friend: true, least: 5,
    strike: { floor: 1850, land: 'desert', seed: 23, scene: { bare: true }, things: [thing('t', 'apc', 0, 0, { hdg: 60, name: 'friendly vehicle' })], at: 't' }, foes: ['t'],
    plan: { alt: 5670, ias: 518, hdg: 210, from: 7.35, dist: .1, hand: 0, nose: 1.9 }, slow: .5,
    needs: 'ag pod sim bset wpn podPage podSoi podArea podZoom podOver podPoint line',
  },
  mavG: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'agm65g', left: 1 }, { no: 7, kind: 'agm65g', left: 1 }], sel: 'mk82', stpt: 2, pts: { 1: [30000, 40000], 2: [70, -60] }, mav: { mode: 'VIS' }, pod: { mode: 'whot' }, wait: 7.9, least: 4.8,
    strike: { floor: 2012, land: 'desert', seed: 27, scene: { bare: true }, things: [thing('t', 'apc', 0, 0, { hdg: 300, name: 'armoured carrier' })], at: 't' }, foes: ['t'],
    plan: { kind: 'agm65', alt: 5160, ias: 536, hdg: 209, from: 11.9, dist: .1, hold: 'hit', hand: 0, nose: 1.9 }, slow: .5,
    needs: 'fcr ag pod laser arm gset wpn podStp podPage podSoi podArea podNaro podZoom podOver near podPoint cool wsoi narrow lock',
  },
  /* he stands close by steerpoint 2 */
  mavD: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'agm65d', left: 2 }, { no: 7, kind: 'agm65d', left: 2 }], sel: 'mk82', stpt: 2, pts: { 1: [30000, 40000], 2: [150, 330] }, mav: { mode: 'VIS' }, wait: 7.9, least: 4,
    strike: { floor: 2010, land: 'desert', seed: 31, scene: { bare: true }, things: [thing('t', 'apc', 0, 0, { hdg: 120, name: 'armoured carrier' })], at: 't' }, foes: ['t'],
    plan: { kind: 'agm65', alt: 3820, ias: 520, hdg: 211, from: 11.9, dist: .1, hold: 'hit', hand: 0, nose: 1.6 }, slow: .4,
    needs: 'ag arm dset65 wpn cool wsoi narrow near eyeStpt eyeStp eyeOver lock',
  },
  mavH: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'agm65h', left: 1 }, { no: 7, kind: 'agm65h', left: 1 }], sel: 'mk82', pts: { 1: [40000, 30000] }, mav: { mode: 'BORE' }, wait: 7.9, least: 4.8, beside: [190, 160],
    strike: { floor: 4050, land: 'desert', seed: 35, scene: { towns: [], roads: [{ w: 230, bed: true, to: winds(324, ...bends([-4200, -16000], [-2700, -9000], [-1900, -5200], [-1350, -2600], [-700, -1000], [-330, -60], [-820, 1300], [-1500, 3800], [-2500, 8000], [-3000, 15000])) }, { w: 170, bed: true, to: winds(324, ...bends([-330, -60], [-1500, 420], [-3400, 460], [-6500, 1300], [-10500, 1500], [-16000, 3600])) }] }, things: [thing('t', 'apc', 0, 0, { hdg: 30, name: 'armoured carrier' })], at: 't' }, foes: ['t'],
    plan: { kind: 'agm65', alt: 5460, ias: 415, hdg: 324, from: 10.4, dist: .1, hold: 'hit', hand: 0, nose: 2 }, slow: .5,
    needs: 'ag arm hset wpn cool mhud mmark near wsoi narrow eyeOver lock',
  },
  /* tanks on the move along a runway beyond a village, in a broad valley between two ridges, 229 degrees and 5 miles from the bullseye as on page 430; the steerpoint is a few miles past them */
  mavK: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'agm65k', left: 1 }, { no: 7, kind: 'agm65k', left: 1 }], sel: 'agm65k', stpt: 2, pts: { 1: [30000, 40000], 2: [-42500, -31000] }, mav: { on: true, t: 99 }, wait: 7.9, least: 4.8, radar: true, map: { range: 40 }, g: { on: true },
    strike: { floor: 3130, land: 'field', seed: 41, scene: { towns: [{ n: ROVER[0] + 3900, e: ROVER[1] + 900, r: 1900 }, { n: ROVER[0] + 21000, e: ROVER[1] - 9000, r: 2600 }] }, hills: RIDGES.map(([a, b, r, h, long, turn]) => { const [[n, e]] = winds(214, [a, b]); return { n: ROVER[0] + n, e: ROVER[1] + e, r, h, long, hdg: 214 + turn }; }), at: 't',
      things: [...column('t', 'tank', ...ROVER, 245, 4, 180, { v: 10, name: 'armoured vehicle' }), thing('rw', 'runway', ROVER[0] + 2500 * Math.cos(245 * RAD), ROVER[1] + 2500 * Math.sin(245 * RAD), { hdg: 245 })] }, foes: ['t'],
    plan: { kind: 'agm65', alt: 2990, ias: 545, hdg: 214, from: 17.5, dist: .1, hold: 'hit', hand: 0, nose: 2.2 }, slow: .5,
    needs: 'fcr ag arm kset wpnR fcrPage gmt rsoi rover exp rmark cool wsoi narrow near eyeOver lock',
  },
  gbu12: {
    load: [...other(2, 'mk82'), { no: 3, kind: 'gbu12', left: 2 }, { no: 7, kind: 'gbu12', left: 2 }], sel: 'gbu12', stpt: 2, pts: { 1: [30000, 40000], 2: [36, 30] }, code: 1655, laser: true,
    g: { on: true, L: { slots: ['fcr', 'flcs', 'tgp'], at: 2, menu: false }, R: { slots: ['sms', 'hsd', ''], at: 0, menu: false }, p: { 1: { mode: 'CCIP', fuze: 'NSTL', pair: false, gap: 10, rp: 1 }, 2: { mode: 'CCRP', fuze: 'NSTL', pair: false, gap: 10, rp: 1 } } },
    strike: { floor: 4844, land: 'plain', seed: 21, things: [thing('t', 'ifv', 0, 0, { hdg: 20, ...CARRIER }), thing('f', 'field', -250, 150, { cut: 200 })], at: 't' }, foes: ['t'],
    plan: { kind: 'gbu12', alt: 9500, ias: 423, hdg: 303, from: 9, dist: 4, hold: 'hit', nose: 2.6 }, slow: .8,
    needs: 'code ralt pod fcr laser ag arm sms gbu12 prof2 ccrp nstl sgl rp1 clear tgp stpt2 soi area naro zoom over point',
  },
};
