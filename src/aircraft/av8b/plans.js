/* ============================================================
   AV-8B N/A HARRIER II · THE GROUND DRILLS, THE TABLE
   What each one begins with and how it is flown. Only data, and it imports nothing of the jet: runs.js reads it, and whatever comes to stand beside that. From Chuck's AV-8B guide, pages 236-385.

   No drill uses irmv, irmvPod, casJtac and gbu54: their drills have moments a student cannot get out of, and are left out of tools/jets/av8b.json until that is put right.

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
     mav           a Maverick (mav.js): { cold, hold, beside, down }, see there
     lmav          a laser Maverick (lmav.js): { cold, hold, beyond }, see there. mine: the kind that hangs there, if the engine has another name for how it flies
     jtac          a JTAC on COMM 1: { freq, says }, see radio.js
     cas           records for the CAS page (cas.js): from: 'f10' the markers of the map, 'jtac' what he sends; have: they are in the target points already
     map           the chart under the EHSD: which sheet, and where on it n 0, e 0 is, in units of instruments/charts.js
     cruise        nothing is let go: straight on and level. nose: the angle of attack; stop, over: slower and slower over so many miles, down to so near
     jdam          a bomb that flies to target points (jdam.js); type: { tgts: the points it is for, tgpt: the one that is selected, thdg, tang: heading and angle of its way down }; or to what the pod has: { off, too, term, lase, slaves, keep }, see there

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

/* and the airfield round it for the missile's own eye, that sees nothing but what is warmer than the ground: sheds and hangars beyond the runway and before it, as on pages 297 and 298. Nothing near him, or it would lock on to that */
const AIRFIELD = (() => {
  const P = PARKED(3), h = 323 * RAD, put = (a, b, i, size) => thing('h' + i, 'building', Math.round(a * Math.cos(h) - b * Math.sin(h)), Math.round(a * Math.sin(h) + b * Math.cos(h)), { hdg: 262 + (i % 3) * 6, size, hard: 1e9 });
  const at = [[2300, -1500], [2450, -1050], [2350, 700], [2500, 1250], [2700, 2100], [4300, -2900], [4400, -2300], [4200, -900], [4500, -300], [4350, 1500], [4600, 2500], [7800, -3300], [8200, -2100], [7900, -800], [8300, 500], [8000, 1700], [8400, 3100], [-2600, -900], [-2500, 400], [-2700, 1300], [-4300, -1500], [-4200, 900]];
  return { ...P, things: [...at.map(([a, b], i) => put(a, b, i, [150 + (i * 67) % 160, 60 + (i * 23) % 40, 22 + (i * 11) % 22])), ...P.things] };
})();

/* the port of page 316, seen from the sea: he stands in the open between roads and sheds, the town behind him and to the left. The shed nearest to him is 420 ft away */
const PORT = (() => {
  const h = 285 * RAD, put = (a, b, i) => thing('h' + i, 'building', Math.round(a * Math.cos(h) - b * Math.sin(h)), Math.round(a * Math.sin(h) + b * Math.cos(h)), { hdg: 285 + (i % 4 ? 0 : 90), size: [130 + (i * 53) % 150, 60 + (i * 23) % 40, 20 + (i * 7) % 14], hard: 1e9 });
  const at = [[120, 420], [330, 520], [560, 380], [760, 560], [240, -540], [520, -470], [820, -380], [1150, 240], [1300, -180], [1500, 520], [-380, 640], [-620, 420], [-520, -620]];
  return { floor: 24, land: 'coast', seed: 9, things: [...at.map(([a, b], i) => put(a, b, i)), thing('t', 'truck', 0, 0, { hdg: 20, hard: 1 })], at: 't', scene: { mid: { n: 0, e: 0 }, coast: { n: -1550, e: 5800, hdg: 105 }, towns: [{ n: -700, e: -3600, r: 2300 }, { n: -5200, e: 900, r: 2300 }, { n: 5600, e: -9500, r: 3000 }] } };
})();

/* the four ammunition depots of page 342, each by itself in the fields, on the four markers of page 332; the second is the middle of it all */
const DEPOTS = { floor: 20, land: 'field', seed: 14, things: [['t1', -9243, -5109, 60], ['t4', 17735, 14776, 200], ['t3', 8416, 6995, 20], ['t2', 0, 0, 150]].map(([id, n, e, hdg]) => thing(id, 'bunker', n, e, { hdg, hard: .4, name: 'ammunition depot' })), at: 't2', scene: { mid: { n: 0, e: 0 }, towns: [{ n: 9000, e: 21000, r: 2600 }, { n: -21000, e: 9000, r: 2300 }] } };

export const RUNS = {
  casF10: {
    load: [], sel: null, strike: { ...DEPOTS, me: { n: -109770, e: 53405 } }, foes: ['t2'], what: 'ammunition depot', cas: { from: 'f10' }, cruise: { nose: 3.2, stop: 11, over: 7 }, needs: '', map: { sheet: 'coast', at: [-241, 27] }, wp: { no: 1, at: [82.2, 2.8] }, bull: [51.4, 10.2],
  },
  casJtac: {
    load: four('gbu38', 1), sel: null, strike: { ...PORT, me: { n: -16500, e: 68000 } }, foes: ['t'], what: 'truck', cas: { from: 'jtac' }, cruise: { nose: 3.2, stop: 9.3, over: 1.6 }, needs: '', map: { sheet: 'gulf', at: [0, 0] }, wp: { no: 1, at: [132.6, 2.8] }, bull: [349.7, 57.1],
    jtac: { freq: '245.000', says: {
      jtacIn: ['You: Axeman 1-1, this is Enfield 1-1, 1 x AV-8B N/A, DQ2894 at 16000. I have: GBU-38. Play time is 0 + 15. Available for tasking. What do you have for us?', 'Axeman 1-1: Enfield 1-1, this is Axeman 1-1, type 3 in effect. Advise when ready for 9-line.'],
      jtacNine: ['Axeman 1-1: Line is as follows. 1, 2, 3 N/A. 4, elevation: 23 feet MSL. 5, target: truck. 6, coordinates: DQ083998. 7: no mark, 0. 8, friendlies: southeast 800. 9: egress west.', 'Axeman 1-1: Advise when ready for remarks and further talk-on.'],
      jtacRemarks: ['You: Ready to copy remarks.', 'Axeman 1-1: Use GBU-38.'], jtacRead: ['You: 23, DQ083998.', 'Axeman 1-1: Readback correct.', 'Axeman 1-1: Enfield 1-1, CLEARED TO ENGAGE.'] } },
  },
  gbu38pp: {
    load: four('gbu38', 1), sel: null, type: { tgts: [2, 3], tgpt: 2 }, what: 'ammunition depot', strike: DEPOTS, foes: ['t2', 't3'], cas: { from: 'f10', have: true },
    plan: { kind: 'gbu38', alt: 10200, ias: 411, hdg: 344, dist: 1.8, from: 9.6, nose: 3.4, hold: 'hit' }, jdam: { off: 20 }, slow: 1, again: 8, far: [700, 230],
    needs: 'hud arm ag kind jfuze jtgts jsel jdesg', map: { sheet: 'coast', at: [-241, 27] }, wp: { no: 1, at: [330, 9] }, bull: [51.4, 10.2], pod: true,
  },
  gbu38term: {
    load: four('gbu38', 1), sel: 'gbu38', g: { word: 'J82', thdg: '', tang: '', set: { gbu38: { mode: 'AUT', fuz: '\u2013 IN', qty: 1, mult: 1, intv: 0 } } }, type: { tgts: [1], tgpt: 1, thdg: 270, tang: 45 }, what: 'truck', strike: PORT, foes: ['t'], cas: { from: 'jtac', have: true },
    plan: { kind: 'gbu38', alt: 13200, ias: 421, hdg: 274, dist: 1.8, from: 10.2, nose: 3.5, hold: 'hit' }, jdam: { off: -10, term: true }, slow: 1, again: 9, far: [700, 230],
    needs: 'hud arm ag kind jfuze jtgts jhdg jang jsel jdesg jterm', map: { sheet: 'gulf', at: [0, 0] }, wp: { no: 1, at: [132.6, 2.8] }, bull: [349.7, 57.1], pod: true,
  },
  gbu38too: {
    load: four('gbu38', 1), sel: null, what: 'bunker', strike: { ...PARKED(3), floor: 979, things: [strip(262, 1500), thing('t', 'bunker', -282, -36, { hdg: 262, hard: 2, name: 'bunker' })] }, foes: ['t'],
    plan: { kind: 'gbu38', alt: 4830, ias: 422, hdg: 303, dist: 2.4, from: 9.7, nose: 3.4, hold: 'hit' }, jdam: { off: -8, too: true }, slow: 1, again: 8, far: [700, 230],
    needs: 'hud arm ag kind jfuze tpage oper unmark sens free ir atrack narrow zoom laser lasr aover apoint jrange ehsd jt0', map: { sheet: 'hama', at: [0, 0] }, wp: { no: 2, at: [313, 10.4] }, bull: [79, 41.2], pod: { oper: false, hat: true, zoom: 5.5, z: 1, to: 1 },
  },
  gbu54: {
    load: four('gbu54', 1), sel: null, g: { code: 1511, set: { gbu54: { mode: 'AUT', fuz: '\u2013 IN', qty: 1, mult: 1, intv: 0 } } }, type: { code: 1688 }, what: 'BTR', strike: { ...PARKED(3), things: [strip(262, 1500), thing('t', 'apc', 620, -3058, { hdg: 283, v: 11, name: 'BTR' })] }, foes: ['t'],
    plan: { kind: 'gbu54', alt: 4710, ias: 450, hdg: 308, dist: 2.7, from: 8.5, nose: 3.2, hold: 'hit' }, jdam: { off: -12, too: true, lase: true, slaves: true, keep: 1.2 }, slow: 1, again: 8, far: [430, 130],
    needs: 'hud arm ag kind jfuze code oper unmark sens free track laser lasr jbig jover jpoint ehsd jt0 big over point jon fire', map: { sheet: 'hama', at: [0, 0] }, wp: { no: 2, at: [311, 13] }, bull: [77.7, 40.3], pod: { oper: true, how: 'vv', ir: true, f: 1, zoom: 4.7, hat: true, laser: 1688, limit: { off: 168, up: 25, down: 180 } },
  },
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
  irmv: {
    load: [...two(3, 5, 'gbu12', 2), ...two(2, 6, 'agm65', 1)], sel: null, set: { mode: 'AGM', fuz: '\u2013 IN', qty: 1, mult: 1 }, what: 'tank',
    strike: AIRFIELD, foes: ['t'],
    plan: { kind: 'agm65', alt: 3450, ias: 412, hdg: 323, dist: .6, from: 10, nose: 3.8, hand: 0, hold: 'hit' }, mav: { cold: 'cool', hold: [0, 7.9], beside: 900, down: 2.4 }, slow: 1, again: .6, far: [430, 130],
    needs: 'hud ag kind mfuz arm cool uncage eyes thin eyeOver near lock', wp: { no: 2, at: [313, 10.4] }, bull: [79, 41.2], pod: { oper: false },
  },
  irmvPod: {
    load: [...two(3, 5, 'gbu12', 2), ...two(2, 6, 'agm65', 1)], sel: null, set: { mode: 'AGM', fuz: '\u2013 IN', qty: 1, mult: 1 }, what: 'tank',
    strike: AIRFIELD, foes: ['t'],
    plan: { kind: 'agm65', alt: 4850, ias: 426, hdg: 323, dist: .6, from: 13, nose: 3.7, hand: 0, hold: 'hit' }, mav: { cold: 'mpage', hold: [10.6, 7.9], beside: 700, down: 2.4 }, slow: 1, again: .6, far: [430, 130],
    needs: 'hud ag kind mfuz arm mpage moper msens mfree mtrack mbig mover mpoint hand cool uncage eyes thin near eyeOver lock', wp: { no: 2, at: [313, 10.4] }, bull: [79, 41.2], pod: { oper: true, how: 'vv', ir: true, f: 1, zoom: 3.2, hat: true },
  },
  lmav: {
    load: [...two(3, 5, 'gbu12', 1), ...two(2, 6, 'agm65l', 1)], sel: null, g: { code: 1111 }, set: { mode: 'AGM', fuz: '\u2013 IN', qty: 1, mult: 1 }, type: { code: 1688 }, what: 'truck',
    strike: PORT, foes: ['t'],
    plan: { kind: 'agm65l', dive: 11, alt: 16000, ias: 394, fast: 450, hdg: 285, dist: 3, nose: 3.4, hand: 0, hold: 'hit' }, lmav: { cold: 'spin', hold: 9.9, beyond: 5000 }, slow: 1, again: 1, far: [430, 150],
    needs: 'hud ag kind mfuz arm mcode jin jnine jread jlase spin luncage spot', wp: { no: 1, at: [132, 3] }, bull: [178, 47], pod: { oper: false },
    jtac: { freq: '245.000', says: {
      jtacIn: ['You: Axeman 1-1, this is Enfield 1-1, 1 x AV-8B N/A, DQ3094 at 16000. Armed with: AGM-65E, GBU-12. Play time is 0 + 15. Available for tasking. What do you have for us?', 'Axeman 1-1: Enfield 1-1, this is Axeman 1-1, type 2 in effect. Advise when ready for 9-line.'],
      jtacNine: ['Axeman 1-1: Line is as follows. 1, 2, 3 N/A. 4, elevation: 23 feet MSL. 5, target: truck. 6, coordinates: DQ083998. 7: marked by laser, 1688. 8, friendlies: southeast 210 meters, troops in contact. 9: egress west.'],
      jtacRead: ['You: 23, DQ083998.', 'Axeman 1-1: Readback correct.'], jtacLaser: ['Axeman 1-1: LASING.'] } },
  },
  lmv2: {
    load: [...two(3, 5, 'gbu12', 1), ...two(2, 6, 'lmv2', 1)], sel: null, mine: 'lmv2', g: { code: 1111 }, set: { mode: 'AGM', fuz: '\u2013 IN', qty: 1, mult: 1 }, type: { code: 1688 }, what: 'tank',
    strike: PARKED(3), foes: ['t'],
    plan: { kind: 'agm65l', alt: 3630, ias: 422, hdg: 322, dist: 3.5, from: 9, nose: 3.1, hand: 0, hold: 'hit' }, lmav: { cold: 'spin', hold: 8.15, beyond: 0 }, slow: 1, again: 1, far: [430, 130],
    needs: 'hud ag kind mfuz arm mcode tpage oper unmark sens free track laser lasr big over point spin luncage fire spot', wp: { no: 2, at: [313, 10.4] }, bull: [79, 41.2], pod: { oper: true, how: 'vv', ir: true, f: 1, zoom: 7.9, hat: true, laser: 1688 },
  },
};
