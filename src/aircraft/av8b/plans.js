/* ============================================================
   AV-8B N/A HARRIER II · THE GROUND DRILLS, THE TABLE
   What each one begins with and how it is flown. Only data, and it imports nothing of the jet: runs.js reads it, and whatever comes to stand beside that. From Chuck's AV-8B guide, pages 236-295.

   RUNS, by S.air.scene:
     load, sel     the stations and what hangs there, and the kind that is chosen when it begins (null: none); g: what of S.g is other than in groundState()
     strike, foes  for strikeState() of kit/ground.js; and the ids of those that have to burn. What is hit first stands last in the list: a runway under him must not take the hit
     plan          for run(): `nose` is the angle of attack, for everything on this HUD is counted from the nose; the gun cross is 2.06 under it. slow: how fast the world goes by while he aims; again: how far out, nm, the second and later runs begin
     set           what the armament panel has to be at: { mode, fuz, qty, mult, intv }, only what the drill asks for
     type          the figures that are typed on the UFC: puc, max, min, ft
     needs         every switch that has to be right before you are rolled in, in the order it is asked for: the words are those of NEED in runs.js
     reach         how near, ft, the cross has to be for the step to say: now
     far           where the hit is seen from: feet away and up
     wp, bull      the waypoint that is selected, { no, at:[brg, nm] }, and the target's bearing and distance from the bullseye. Both as the guide's pictures have them, seen from the target
     what          the word for whoever is meant, in what the page says
     auto          the computer lets the bomb go (auto.js): you are flown level, and MODE has to be at AUT. again: how far out, nm, the later runs begin their aiming
     post          the same after a press in CCIP on a place that is still out of reach (pages 240 to 244): far, how many feet beyond him the dive points, so that the broken cross walks up to him; down, how much height the pull-out may take
     far_          nm: laser rockets go from here on, and not from as near as the plain ones
     mode          the master mode it begins in, if not NAV
     dmt           the TV in the nose finds him (dmt.js): plan above is the shallow dive in which he is marked, and the one in here what is flown from then on, level. beside: how many feet beyond him and to the right of him the marker is flown to
     old           a place that is designated still from before, n and e from the target
     sidearm       a missile that flies at radars (sidearm.js). left: so many feet to the left of him you go by
     pod           the targeting pod hangs there: true, or what of podStart() in pod.js is other. hat: what the stick can do on its page is asked of the stick, not of the buttons. laser: what is let go follows the pod's laser, and has this code

   NOT USED YET: mk82, mk20, rockets and agun. No checklist of tools/jets/av8b.json begins in one of them, so what stands there has never been flown on the page. The same goes for what only they need: `reach` and the plain
   ring in runs.js, and PUC, MAX and MIN on the UFC.
   ============================================================ */
import { column, RAD, thing } from '../kit/ground.js';

/* degrees from the nose to the gun cross; rounds in the drum */
export const CROSS = -2.06, DRUM = 300;
/* two and two on the wings: how many hang on each */
const four = (kind, n = 2) => [2, 3, 5, 6].map(no => ({ no, kind, left: n })), two = (a, b, kind, n) => [{ no: a, kind, left: n }, { no: b, kind, left: n }];
/* the runway he stands on: `back` feet of it on the near side of him, along `hdg`. Nothing can burn that */
const strip = (hdg, back, size = [8000, 150, 0]) => thing('rwy', 'runway', (size[0] / 2 - back) * Math.cos(hdg * RAD), (size[0] / 2 - back) * Math.sin(hdg * RAD), { hdg, size, hard: 1e9 });
const FIELDS = [[2900, 700], [-2900, -500], [500, 3100], [-600, -3200], [3500, 3700], [-2500, 2700], [2400, -2900], [5700, 1500], [900, 6000]];

/* rows of long sheds, as on page 244, three groups of them side by side, and he in the middle of the middle one. Nothing stands before him: the cross comes to him first */
const SHEDS = [[-80, -14], [80, 14], [370, 65], [450, 79], [530, 93], [70, -410], [-10, -424], [-90, -438], [130, 420], [50, 406], [-30, 392]];
/* the tank by itself on the runway of pages 254 to 273, his side to you */
const PARKED = hard => ({ floor: 984, land: 'desert', seed: 7, things: [strip(262, 1500), thing('t', 'tank', 0, 0, { hdg: 218, hard })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [{ n: -6000, e: 9000, r: 2600 }] } });

export const RUNS = {
  mk82: {
    load: four('mk82'), sel: null, set: { mode: 'CIP', fuz: 'N IN', qty: 2, mult: 2 }, type: { puc: 4000 }, what: 'truck',
    strike: { floor: 4700, land: 'plain', seed: 5, things: [...FIELDS.map(([n, e], i) => thing('f' + i, 'field', n, e)), thing('f', 'field', 0, 0, { cut: 300 }), thing('t', 'truck', 0, 0, { hdg: 40, hard: .2 })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [] } }, foes: ['t'],
    plan: { kind: 'mk82', dive: 30, turn: -30, hdg: 80, alt: 14500, ias: 385, fast: 410, release: 5000, low: 1500, nose: 2.8, hold: 1.2, climb: 20, dist: 4 }, slow: .6, again: 1.5, reach: 125, far: [900, 260],
    needs: 'hud ag kind mode fuz qty mult arm ra puc ralt', wp: { no: 1, at: [102, 14] }, bull: [154, 99.3],
  },
  mk20: {
    load: four('mk20'), sel: null, set: { mode: 'CIP', fuz: 'OP \u2013', qty: 8, mult: 1, intv: 4 }, type: { puc: 2000 }, what: 'trucks',
    strike: { floor: 327, land: 'field', seed: 12, things: [strip(250, 3600), ...column('t', 'truck', 60 * Math.cos(250 * RAD), 60 * Math.sin(250 * RAD), 250, 3, 60)], at: 't2', scene: { mid: { n: 0, e: 0 }, towns: [{ n: 9000, e: -1500, r: 2600 }] } }, foes: ['t2', 't', 't3'],
    plan: { kind: 'mk20', dive: 30, turn: -30, hdg: 335, alt: 9500, ias: 380, fast: 390, release: 3200, low: 900, nose: 3.2, hold: 2.2, climb: 20, dist: 4 }, slow: .6, again: 1.5, reach: 200, far: [1700, 560],
    needs: 'hud ag kind mode fuz qty mult intv arm ra puc ralt', wp: { no: 1, at: [343, 5.3] }, bull: [68, 16.2], pod: true,
  },
  rockets: {
    load: [...two(2, 6, 'zuni', 4), ...two(3, 5, 'hydra', 7)], sel: 'zuni', set: { qty: 4, mult: 2 }, type: { max: 7500, min: 3500 }, what: 'tank',
    strike: { floor: 984, land: 'desert', seed: 7, things: [strip(262, 1500), thing('t', 'tank', 0, 0, { hdg: 352, hard: 1.2 })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [{ n: -6000, e: 9000, r: 2600 }] } }, foes: ['t'],
    plan: { kind: 'hydra', dive: 20, turn: -30, hdg: 303, alt: 6000, ias: 412, fast: 440, low: 600, nose: 2.9, hold: 1.6, climb: 20, dist: 4 }, slow: .5, again: 1.5, far: [900, 210],
    needs: 'hud ag kind qty mult gun arm max min', wp: { no: 2, at: [313, 10.4] }, bull: [79, 41.2], pod: true,
  },
  agun: {
    load: [], sel: null, type: { max: 3600, min: 2000 }, what: 'tank',
    strike: { floor: 984, land: 'desert', seed: 7, things: [strip(262, 1500), thing('t', 'tank', 0, 0, { hdg: 352, hard: .5 })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [{ n: -6000, e: 9000, r: 2600 }] } }, foes: ['t'],
    plan: { kind: 'gau12', dive: 22, turn: -30, hdg: 302, alt: 5340, ias: 455, fast: 480, low: 400, nose: 2.8, hold: 1.6, climb: 20, dist: 4 }, slow: .5, again: 1.5,
    needs: 'hud ag gun arm max min air', wp: { no: 2, at: [313, 10.4] }, bull: [79, 41.2], pod: true,
  },
  pbd: {
    load: [...two(3, 5, 'mk82', 2), ...two(2, 6, 'snakeye', 2)], sel: 'mk82', g: { word: '82', set: { mk82: { mode: 'AUT', fuz: 'N IN', qty: 2, mult: 1, intv: 0 } } }, set: { mode: 'CIP', fuz: 'N IN', qty: 2, mult: 2 }, what: 'shed',
    strike: { floor: 1210, land: 'field', seed: 21, things: [...SHEDS.map(([n, e], i) => thing('s' + i, 'building', n, e, { hdg: 100, size: [300, 46, 16], hard: 3 })), thing('t', 'building', 0, 0, { hdg: 100, size: [300, 46, 16], hard: 1, name: 'shed' })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [{ n: 9000, e: 5200, r: 2600 }] } }, foes: ['t'],
    plan: { dive: 15, hdg: 20, alt: 14000, ias: 420, dist: 4, nose: 3.4, low: 3000 }, post: { far: 18900, down: 700, plan: { kind: 'mk82', dive: 0, ias: 420, hdg: 20, g: 3, dist: 0, from: 9, low: 500, hold: 'hit' } }, slow: .5, again: 1.5, far: [1100, 420],
    needs: 'hud ag kind mode fuz qty mult arm place', wp: { no: 2, at: [313, 13] }, bull: [83, 42], pod: true,
  },
  tpod: {
    load: [...two(3, 5, 'mk82', 2), ...two(2, 6, 'snakeye', 2)], sel: 'mk82', g: { word: '82', set: { mk82: { mode: 'CIP', fuz: 'NT IN', qty: 1, mult: 1, intv: 0 } } }, set: { mode: 'AUT', fuz: 'NT IN', qty: 1, mult: 1 }, what: 'tank',
    strike: PARKED(3), foes: ['t'],
    plan: { kind: 'mk82', alt: 8400, ias: 400, hdg: 306, dist: 1.8, from: 10.6, nose: 3.7, hold: 'hit' }, auto: true, slow: 1, again: 7, far: [430, 130],
    needs: 'hud ag kind mode fuz qty mult arm tpage oper unmark sens free ir track narrow zoom laser lasr over point t0 ehsd', wp: { no: 1, at: [200, .1] }, bull: [79, 41.2], pod: { oper: false, zoom: 5.4 },
  },
  gbu12: {
    load: [...two(3, 5, 'gbu12', 2), ...two(2, 6, 'mk82', 2)], sel: 'mk82', g: { word: '82', code: 1511, set: { mk82: { mode: 'CIP', fuz: 'N IN', qty: 1, mult: 1, intv: 0 }, gbu12: { mode: 'CIP', fuz: 'SAFE', qty: 1, mult: 1, intv: 0 } } }, set: { mode: 'AUT', fuz: 'T IN', qty: 1, mult: 1 }, type: { code: 1688 }, what: 'tank',
    strike: PARKED(3), foes: ['t'], mode: 'ag',
    plan: { kind: 'gbu12', alt: 7500, ias: 414, hdg: 307, dist: 1.8, from: 10, nose: 3.7, hold: 'hit' }, auto: true, slow: 1, again: 7, far: [430, 130],
    needs: 'hud ag kind mode fuz qty mult arm code tpage oper unmark sens free ir track narrow laser lasr over point t0', wp: { no: 1, at: [200, .1] }, bull: [79, 41.2], pod: { oper: true, how: 'vv', zoom: 3, hat: true, laser: 1688 },
  },
  apkws: {
    load: [...two(3, 5, 'apkws', 7), ...two(2, 6, 'zuni', 4)], sel: 'zuni', g: { word: '10S', code: 1511, max: 7500, min: 3500 }, set: { qty: 4, mult: 2 }, type: { code: 1688 }, what: 'tank',
    strike: PARKED(3), foes: ['t'], mode: 'ag',
    plan: { kind: 'apkws', dive: 12, alt: 11000, ias: 270, hdg: 310, dist: 3, nose: 4.86, hold: 'hit' }, far_: 5.5, slow: .8, again: 1.5, far: [430, 130],
    needs: 'hud ag kind qty mult arm code oper unmark sens free ir track narrow laser lasr over point fire', wp: { no: 2, at: [313, 12.6] }, bull: [79, 41.2], pod: { oper: true, sensor: 'tpod', how: 'snow', ir: true, trk: 'PT', f: 1, zoom: 3.4, laser: 1688 },
  },
  dmt: {
    load: [...two(3, 5, 'mk82', 2), ...two(2, 6, 'snakeye', 2)], sel: 'mk82', g: { word: '82', set: { mk82: { mode: 'CIP', fuz: 'NT IN', qty: 1, mult: 1, intv: 0 } } }, set: { mode: 'AUT', fuz: 'NT IN', qty: 1, mult: 1 }, what: 'building',
    strike: { floor: 1080, land: 'field', seed: 31, things: [thing('t', 'building', 0, 0, { hdg: 20, size: [400, 90, 45], hard: 3, name: 'building', pale: 2.4 }), thing('b', 'building', -110, -300, { hdg: 20, size: [90, 60, 20], hard: 1e9, pale: 2.4 })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [{ n: -5000, e: 11000, r: 2600 }] } }, foes: ['t'],
    plan: { dive: 7, hdg: 306, alt: 8700, ias: 440, dist: 2.5, nose: 3.4, low: 3000 }, dmt: { beside: [-300, 330], plan: { kind: 'mk82', dive: 0, ias: 440, hdg: 306, g: 3, from: 9, low: 500, nose: 3.4, hold: 'hit' } }, auto: true, slow: 1, again: 1, far: [900, 300], old: { n: 26000, e: 21000, u: 1080 },
    needs: 'hud ag kind mode fuz qty mult arm dpow dpage clean tv take dt0 put', wp: { no: 2, at: [0, .02] }, bull: [86, 47], pod: { oper: false },
  },
  sidearm: {
    load: [...two(1, 7, 'agm122', 1), ...two(2, 6, 'agm122', 1), ...two(3, 5, 'snakeye', 2)], sel: 'snakeye', g: { word: '82L' }, what: 'SA-8',
    strike: { floor: 1020, land: 'desert', seed: 7, things: [strip(262, 1500), thing('t', 'sam', 0, 0, { hdg: 250, radiates: true, sign: '8', name: 'SA-8' })], at: 't', scene: { mid: { n: 0, e: 0 }, towns: [{ n: -6000, e: 9000, r: 2600 }] } }, foes: ['t'],
    plan: { kind: 'agm122', alt: 3640, ias: 465, hdg: 299, dist: 3, from: 9, nose: 2.86, veer: -90, hold: 4.6, climb: 4 }, sidearm: { left: 3000 }, slow: 1, again: 1, far: [430, 130],
    needs: 'hud ag spage ewpage rwr exp kind arm loose', wp: { no: 2, at: [310, 14] }, bull: [86, 47.7], pod: true,
  },
};
