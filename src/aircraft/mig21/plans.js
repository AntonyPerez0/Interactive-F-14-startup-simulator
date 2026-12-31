/* ============================================================
   MIG-21BIS · THE GROUND DRILLS, THE TABLE
   Only data, and it imports nothing of the jet: combat.js and strike.js, which import each other, both read it.

   RUNS, by S.air.scene:
     by           'rocket', 'bomb', 'gun' or 'beam': how it is aimed and let go, strike.js
     load, tank   what hangs under the jet, as hang() of combat.js wants it
     kind         what is let go, a kind of kit/ground.js
     knob         the place of the weapon knob for it. The gun and its pods ask for none
     salvo        rockets: { place of the knob: how many leave each pod or pylon at one press }
     drops        bombs and missiles: { place of the knob: the pylons it means }
     zone         a missile: nm, how near and how far it goes
     pair, every  feet between left and right, and seconds between one pair and the next
     own          what of that kind is other here than in KINDS: 32 of them make one round heap of dust, some 80 m across (page 222)
     strike       for strikeState(): the land and what stands on it. foes: whoever has to burn
                  What lies flat comes first in the list, or rounds that land on him count for the concrete under him
     who          the words for them, after "beside", "under", "on"
     plan         for run() of kit/ground.js. `nose: 0` in all: then the ground runs under the net as in the guide's pictures
     hang         thousandths: as long as the pipper hangs lower than that, whoever flies keeps him here on the glass, and it climbs up to him. Else he would be under the edge of it
     reach, off   km: from here on LNCH burns and the button works; and nearer than this EGRESS burns
     look         seconds between the last switch and the first dive, if there is something to look at first: the bar on the scope
     needs        every switch that has to be right before you are flown into the dive, and where, in the order they are asked for: need() of strike.js

   DOTS: how far the pipper hangs under the middle of the net at GND, thousandths, by the slant range in km that the sight has; it reckons with 2 km at most. Measured on the guide's pictures:
     lnc   LNC with S, the S-5: 27 at 1.6 km (page 221), and in the middle without a range (219)
     gn    GN, the gun: 11 at 0.57 km and 88 without a range (239, 238)
     pods  so much lower with the trigger on the gun pods: 27 at 0.47 km, and under the glass without a range (245, 244)
     A Grom hangs there: in the middle, whatever the range (249, 251). It is not computed
     bomb  LNC with B, without a range: under the glass (231, 233). With one it is where the bomb would come down: 85 at 1.68 km (233)
   ============================================================ */
import { column, thing } from '../kit/ground.js';

const M = 1 / .3048, KMH = 1 / 1.852;                                         // the guide has metres and km/h, the kit feet and knots
export const DOTS = { lnc: r => r === null ? 0 : 17 * Math.min(2, r), gn: r => 4.3 + 20.7 * Math.min(2, r ?? 2) ** 2, pods: 18, bomb: 129 };

/* the gun and the pods are flown the same way, and their sight is set the same. The guide gives no speed and no angle for them: so slow that 4 G from 500 m off still leave 100 m under the jet */
const LOW = { alt: 1000 * M, ias: 620 * KMH, dive: 20, dist: 1.5, low: 150, nose: 0, aoa: 1.5, g: 4, hold: .5, hand: 2.5 };
const GUNSIGHT = { sightPwr: 'on', masterMode: 'gnd', radarMode: 'on', lockBeam: 'on', pipper: 'on', netSw: 'on', sightGun: 'gn', sightShoot: 's', sightAuto: 'aut', sightMsl: 'msl', aspBase: 'm10' };

export const RUNS = {
  /* pages 217 to 222: S-32 pods inside, S-16 outside, armoured vehicles on open ground in front of a road and a village. From 3.5 km they are specks, so they stand on a pale strip that shows from there, and so far apart that the ring of the pipper has room between two of them */
  s5: {
    by: 'rocket', load: { 1: ['s5', 32], 2: ['s5', 32], 3: ['s5', 16], 4: ['s5', 16] }, tank: false, who: 'them',
    kind: 's5', knob: 'rkt8', salvo: { rkt4: 4, rkt8: 8, rkt16: 16 }, pair: 20, every: .05, own: { spread: 7 },
    strike: { land: 'desert', seed: 7, metric: true, things: [thing('strip', 'runway', -345, 0, { size: [980, 230, 0], hard: 1e9 }), ...column('apc', 'apc', 0, 0, 0, 4, 230, { hard: .6 })], at: 'apc2', scene: { towns: [{ n: -200, e: 2300, r: 1450 }], roads: [{ to: [[-24000, 1500], [-3000, 520], [3000, 560], [24000, 1300]], w: 40 }] } }, foes: ['apc2'],
    plan: { alt: 3000 * M, ias: 750 * KMH, hdg: 90, dive: 35, dist: 1.5, low: 300, nose: 0, aoa: 1.5, g: 4, hold: 1.2, hand: 2.5 },
    reach: 2, off: 1, look: 9,
    needs: { irHeat: 'on', mslArm: 'on', pyl12: 'on', pyl34: 'on', sightPwr: 'on', masterMode: 'gnd', wpnSel: 'rkt8', pipper: 'on', netSw: 'on', sightGun: 'lnc', sightShoot: 's', sightAuto: 'aut', sightMsl: 'gyro', aspBase: 'm10', radarMode: 'on', lockBeam: 'on' },
  },
  /* pages 229 to 234: a bomb on each pylon, and a small green plot where two roads cross. The guide switches neither RADAR nor LOCKED BEAM on, and yet the sight has a range */
  fab250: {
    by: 'bomb', load: { 1: ['fab250', 1], 2: ['fab250', 1], 3: ['fab250', 1], 4: ['fab250', 1] }, tank: false, who: 'the depot',
    kind: 'fab250', knob: 'rkt16', drops: { rkt16: [1, 2], rkt8: [3, 4], rkt4: [1, 2, 3, 4] }, pair: 18,
    strike: { land: 'desert', seed: 12, metric: true, things: [thing('plot', 'field', 0, 0, { size: [300, 300, 0] }), thing('depot', 'tanks', 0, 0, { hdg: 20, name: 'fuel depot', hard: 6 })], at: 'depot',
      scene: { towns: [{ n: 5200, e: 4300, r: 1700 }], roads: [{ to: [[-24000, -9500], [-3000, -1050], [170, 150], [4200, 1700], [24000, 9500]], w: 44 }, { to: [[4200, -24000], [900, -5200], [170, 150], [-500, 5200], [-3000, 24000]], w: 40 }] } }, foes: ['depot'],
    plan: { alt: 4500 * M, ias: 650 * KMH, fast: 780 * KMH, hdg: 0, dive: 40, dist: 1.5, release: 950 * M, low: 300, nose: 0, aoa: 1.5, g: 4, hold: 1.2, hand: 2.5 },
    reach: 1.9, off: 1,
    needs: { pyl12: 'on', sightPwr: 'on', masterMode: 'gnd', wpnSel: 'rkt16', pipper: 'on', netSw: 'on', sightGun: 'lnc', sightShoot: 'b', sightAuto: 'aut', sightMsl: 'gyro', aspBase: 'm10', bombArm: 'on', throttle: 'min' },
  },
  /* pages 235 to 240: clean wings, and one vehicle on the apron of a dry airfield, with two hangars beside it */
  'gun-ag': {
    by: 'gun', load: { 1: ['', 0], 2: ['', 0], 3: ['', 0], 4: ['', 0] }, tank: false, who: 'the truck', kind: 'gsh23',
    strike: { land: 'desert', seed: 21, metric: true, things: [thing('apron', 'runway', 60, 40, { hdg: 150, size: [820, 330, 0] }), thing('hangar', 'hangar', 330, 330, { hdg: 60 }), thing('hangar2', 'hangar', -120, 560, { hdg: 60 }), thing('runway', 'runway', 2600, -300, { hdg: 60 }), thing('truck', 'truck', 0, 0, { hdg: 60, hard: .2 })], at: 'truck',
      scene: { mid: { n: 0, e: 0 }, towns: [], roads: [{ to: [[-9000, -2600], [-1500, -420], [900, -330], [2500, -700]], w: 60 }, { to: [[330, 200], [520, 900], [200, 2600], [-3000, 9000]], w: 50 }] } }, foes: ['truck'],
    plan: { ...LOW, hdg: 0 }, hang: 45, reach: .6, off: .45,
    needs: { gunPwr: 'on', sightPwr: 'on', masterMode: 'gnd', gunLoad: 'in', ...GUNSIGHT },
  },
  /* pages 241 to 246: the pods inside, R-60 outside, and five vehicles in a row on the concrete of a green airfield, one behind the other as you come in */
  upk23: {
    by: 'gun', load: { 1: ['upk', 250], 2: ['upk', 250], 3: ['r60', 1], 4: ['r60', 1] }, tank: false, who: 'the first car', kind: 'gsh23', pods: true,
    strike: { land: 'field', seed: 5, metric: true, things: [thing('apron', 'runway', 180, 40, { hdg: 160, size: [900, 260, 0] }), thing('taxi', 'runway', -330, 0, { hdg: 80, size: [2900, 80, 0] }), thing('runway', 'runway', 3400, -900, { hdg: 80 }), ...column('car', 'car', 0, 0, 180, 5, 34, { hard: .2 }).map(o => ({ ...o, hdg: 90 }))], at: 'car',
      scene: { mid: { n: 0, e: 0 }, towns: [], roads: [{ to: [[-20000, 5200], [-2000, 3300], [6000, 2900], [24000, 1000]], w: 30 }] } }, foes: ['car'],
    plan: { ...LOW, hdg: 0 }, hang: 60, reach: .6, off: .45,
    needs: { upkPwr: 'on', upkSel: 'upk', upkLoad: 'in', ...GUNSIGHT },
  },
  /* pages 247 to 253 and 164: a Grom on each inner pylon, R-3S outside, and a grey warship seen from the side, off a dry coast with a town on it. The sun stands behind you, or she would be a black line on dark water */
  kh66: {
    by: 'beam', load: { 1: ['kh66', 1], 2: ['kh66', 1], 3: ['r3s', 1], 4: ['r3s', 1] }, tank: false, who: 'the ship', kind: 'kh66', knob: 's24a', drops: { s24a: [1, 2], s24b: [3, 4] }, zone: { min: 1, max: 5.4 },
    strike: { land: 'coast', seed: 9, metric: true, things: [thing('ship', 'warship', 0, 0, { hdg: 226, v: 8, hard: 14 })], at: 'ship',
      scene: { mid: { n: 0, e: 0 }, coast: { n: -6100, e: 7280, hdg: 302 }, towns: [{ n: -5700, e: 12200, r: 2300 }], roads: [{ to: [[9700, 25800], [-4050, 12900], [-12400, 8500], [-26700, -5500]], w: 40 }] } }, foes: ['ship'],
    plan: { alt: 3000 * M, ias: 800 * KMH, hdg: 130, dive: 15, dist: 1.5, low: 300, nose: 0, aoa: 1.5, g: 4, hold: 'hit', hand: 2.5, veer: 60 },
    reach: 0, off: 1, look: 9,
    needs: { irHeat: 'on', mslArm: 'on', pyl12: 'on', sightPwr: 'on', masterMode: 'gnd', wpnSel: 's24a', netSw: 'on', sightGun: 'lnc', sightMsl: 'gyro', radarMode: 'on', lockBeam: 'on' },
  },
};
