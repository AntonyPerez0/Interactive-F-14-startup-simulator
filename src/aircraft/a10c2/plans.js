/* ============================================================
   A-10C II WARTHOG · THE TABLES OF THE GUN AND OF THE GROUND DRILLS
   Only data, and it imports nothing of the jet: strike.js, iffcc.js and combat.js, which import each other, all read it.

   RUNS, by S.air.scene:
     strike    for strikeState(): the land and what stands on it. foes: the ids of those that have to burn
     wheel     flown by gunRun() of strike.js: round them, in, down and up again. { mid: the middle of them, far: how far out the circle is, top: where a dive begins again, near: too close, ft; line: the first heading }
     plan      or flown by run() of kit/ground.js; dist: that of the plan, nm, the first time and after that: the first time there is a long way, for the switches. high: feet over the sea on the way there, for one who stands higher
     sights    the gunsight for the first target, for the second, …: what the DMS has to be at then
     needs     every switch that has to be right before you are flown in, in the order they are asked for: NEEDS of combat.js
     fire      nm: from here on he can be shot at; and one more hit is not asked for from further out
     at        the steerpoint, feet; left out: the middle of the wheel. above: he stands higher than you fly, and no computed sight can have him
     goal      what has to be taken in the 30 MM menu: iffcc.js
     load      what the drum holds; sight: S.reticle at the start
     says      what a step says while you are on the way: { wheel, again, in, up }
     tot       seconds from the start to the time over the target on the HUD; left out with `pts`: there is none

   and for what is let go with the weapon release button, flown by bombs.js, without `sights`, `fire` and `load`:
     drop      { kind: that of kit/ground.js, store: what has to hang there, consent: what CCIP CONSENT OPT has to be at }
     seat      'up': he sits so high that the ring is seen over the camera: instruments/desk.js
     hung      what hangs there, [[station, name, line under it, how many], …]
     list      the profiles in the list, as it stands: names of WEAPONS. rel: { name: what of that profile is other than in FRESH }
     cur       the profile that is active at the start; left out: WPNS OFF
     want      what the profile has to have: { mode, rel, fuze, qty, ft, min }, set on the pages of the DSMS; left out: it is there already, and only has to be chosen, with the DMS
     byHand    the profile that a press on the station makes will do: it need not be saved. mans: { name: what of it is other than in FRESH }
     iff       what of S.iff is other than in iffStart()
     beyond    ft behind him that the dive points at, so that the dashed ring walks up to him; hold: the plan from the press on

   and with `ccrp`: the computer lets go, on the way to the SPI, and ccrp.js flies:
     ccrp      { by: 'TDC' or 'TGP', what the SPI is made with; beside: ft that he stands to the right of the way there (below nought: left); near: nm, no nearer than that before all is right; start: [nm, the first time and after that];
                 turn: seconds, once all is right, before you are flown on to the line; off: degrees that line and ring may be apart as the cue comes down; away: degrees you turn once they have gone, below nought: left. Where the hit is looked at on the page of the pod it may never have him behind the tail: tests/fight.mjs;
                 by 'STPT': the steerpoint is the SPI, and `point` has to be the one that is chosen; 'MARK': the same with a markpoint, made with the pod and its laser }
                 With a `drop` that follows the laser from CCIP, the rockets of apkws.js, only `by`, `beside`, `near` and `start` of it, and `beyond`: they are flown and fired in that file
     sets      those of `needs` that come before the target is looked for: until then the way there is long
     pod       what of S.tgp is other than in podFresh() of pod.js (z, beam, mode, code, latch); left out: this drill has no pod. warm: it runs already, stby: with its head still in; soi, page: who is the sensor of interest at the start, and the page of the right MFCD
     side      'L': the page of the pod belongs on the left MFCD in this one, because the right one is for the Maverick: podSide() in pod.js
     code      the laser code this drill is about: for the bomb, on the inventory page, and for the pod
     codes     only the codes are put in, and nothing is let go: the weapon that gets its code, on both of its stations, with LOAD SYM. You circle meanwhile, from `start`, [n, e]: circles() in strike.js
     hof       the height of function of the CBU-105 at the start, ft, by the station; high: what it has to be: dsms.js

   and for those with more than one steerpoint: points.js. In `needs` the point comes before the profile: both are chosen with the DMS, and the hint would take the wrong push for a way out
     pts       the waypoints; place: what the middle of the world is on the map, [minutes north, minutes east]; point: the number of the one that is meant
     tdc       a place on the ground, feet, on which the TDC holds at the start, as the SPI
     jtac      a talk with the JTAC and his message: jtac.js flies it, round and round from `start`, [n, e], and nothing is let go
   ============================================================ */
import { KINDS, thing } from '../kit/ground.js';

/* seconds the name of the master mode stands on the HUD */
export const TITLE = 8;
/* 1,150 rounds, 65 of them a second, 3,324 ft/s: the arcs of the HUD on pages 382 to 387 fit that speed to one part in a hundred */
export const ROUNDS = 1150, RATE = 65, VM = 3324;
/* How far a round has fallen under the gun cross, degrees, at a range in ft: from the dots of the 4/8/12 reticle on page 277 */
const DROP = [[0, 0], [4000, .27], [5470, .47], [8000, .81], [12000, 1.83], [22500, 7.2]];
/* and as the rounds of kit/fight.js fly it, near, and as on pages 279 and 449, far out: where the CCIP pipper is */
const FALL = [[0, 0], [2000, .22], [4250, .55], [5470, .81], [8000, 1.3], [13400, 2.1], [22500, 7.2]];
/* how far the lower dot, where the high explosive goes, stands under the upper one: pages 275 (0.9 nm), 278 (1.4) and 279 (3.7) */
const LOWER = [[0, .04], [5470, .13], [8500, .39], [22500, .4]];
const along = (P, x) => { for (let i = 1; i < P.length; i++) { const [a, u] = P[i - 1], [b, v] = P[i]; if (x <= b || i === P.length - 1) return u + (v - u) * (x - a) / (b - a); } };
export const dropAt = ft => along(DROP, ft), fallAt = ft => along(FALL, ft), lowerAt = ft => along(LOWER, Math.min(ft, 22500));

/* the angle between the gun cross and where the jet goes, degrees: five of the guide's HUD pictures, from 228 to 330 kt and 1 to 2.2 g, fit this line. And as the dial has it */
export const alpha = (ias, g) => 2.235e5 * g / ias ** 2 - 1.52, units = deg => (Math.max(0, deg) + 3) / .9;

const TANKS = { n: -10500, e: 18187 }, HILL = { n: 0, e: 0, r: 9000, h: 1800, u: 290 };
const tank = (id, k) => thing(id, 'tank', TANKS.n + k * 140, TANKS.e + k * 105, { hdg: 120, hard: .6 });
/* on the slope towards you, about as high up as the hill is wide there */
const onHill = (id, n, e) => thing(id, 'apc', n, e, { hdg: 10, hard: .08 });
/* The laser rocket. As kit/ground.js has it, it falls short of the guide: with these figures the miles under RKT and the seconds beside L come out as on its five pictures (pages 371 to 380), to three tenths of a mile and about a second */
export const LONGER = { burn: 1.8, k: 5e-5 }, APKWS = { ...KINDS.apkws, kind: 'apkws', ...LONGER };
/* ---------------- what can be let go ---------------- by the name of its profile. pages 239-242, 258, 267-270
   store: the word on the station; man: the profile that a press on the station makes; fuze: null for what has none; all: a station and its twin on the other wing go on together
   gps: it flies to a place of its own, knows only CCRP, and goes one at a time; `man` and `sets` left out: its station and its settings are dead in here; code: a laser code is the third word of its station;
   `rows` left out: it is only a line in the list, and has no pages in here
   rows: the lines of PROFILE CONTROL and PROFILE SETTINGS, [words, value, 1 for one that can be changed]; '$min' is its MIN ALT. sets: the words beside the buttons of PROFILE SETTINGS, by the button */
const ADJ = [['ADJ RT:', '0', 1], ['ADJ UP:', '0', 1]];
export const WEAPONS = {
  'MK-82': { store: 'MK-82', man: 'M/MK-82', fuze: 'N/T', ft: true, rows: [['ESC MNVR:', 'CLM', 1], ['BMB MNT:', 'TER'], ['DES TOF:', '0.0', 1], ['N-NONE', '---'], ['T-FMU139LD', '4.0'], ['MIN ALT:', '$min', 1], ...ADJ, ['EJECT VEL:', '0', 1], ['RACK DEL:', '0.00', 1]],
    sets: { 20: ['SEM', 'CLM', '~'], 19: ['DES TOF', '0.0'], 18: ['MIN ALT', '$min'], 7: ['RT', '0'], 8: ['UP', '0'], 9: ['EJECT', '0'], 10: ['RACK', '0.00'] } },
  MK82APO: { store: 'MK-82AIR', man: 'M/MK-82A', fuze: 'N/T', ft: true, fuzes: ['N', 'T', 'N/T'], rows: [['ESC MNVR:', 'TRN', 1], ['CONFIG:', 'FIXED HI'], ['BMB MNT:', 'TER'], ['N-NONE', '---'], ['T-FMU139HD', '2.0'], ['DES HD TOF:', '30.0', 1], ['DES LD TOF:', '0.0', 1], ['MIN ALT:', '$min', 1], ...ADJ, ['EJECT VEL:', '0', 1], ['RACK DEL:', '0.00', 1]],
    sets: { 20: ['SEM', 'TRN', '~'], 18: ['MIN ALT', '$min'], 17: ['HD TOF', '30.0'], 16: ['LD TOF', '0.0'], 7: ['RT', '0'], 8: ['UP', '0'], 9: ['EJECT', '0'], 10: ['RACK', '0.00'] } },
  'GBU-12': { store: 'GBU-12', man: 'M/GBU-12', fuze: 'N/T', ft: true, code: true, rows: [['ESC MNVR:', 'CLM', 1], ['BMB MNT:', 'PYLON'], ['DES TOF:', '0.0', 1], ['N-NONE', '---'], ['T-FMU139LD', '4.0'], ['AUTO LASE:', 'OFF', 1], ['LASE TIME:', '0 SEC', 1], ['LASER CODE:', '$code'], ['SOLUTION:', 'ORP', 1], ['MIN ALT:', '$min', 1], ...ADJ, ['EJECT VEL:', '0', 1], ['RACK DEL:', '0.00', 1]],
    sets: { 20: ['SEM', 'CLM', '~'], 19: ['DES TOF', '0.0'], 18: ['MIN ALT', '$min'], 17: ['LS TIME', '0'], 16: ['SOLN', 'ORP', '~'], 6: ['AUTO LS', 'OFF', '~'], 7: ['RT', '0'], 8: ['UP', '0'], 9: ['EJECT', '0'], 10: ['RACK', '0.00'] } },
  'M-151': { store: 'M-151', man: 'M/M-151', fuze: null, ft: false, all: true, rows: [['POD SET:', 'SINGLE'], ['LAUNCHER:', 'PYLON'], ['MIN ALT:', '$min', 1], ...ADJ], sets: { 18: ['MIN ALT', '$min'], 7: ['RT', '0'], 8: ['UP', '0'] } },
  'GBU-38': { store: 'GBU-38', man: 'M/GBU-38', fuze: 'N/T', gps: true, rows: [['BMB MNT:', 'PYLON'], ['N-NONE', '---'], ['T-FMU139LD', '4.0'], ['MIN ALT:', '$min', 1]], sets: { 18: ['MIN ALT', '$min'] } },
  'GBU-31': { store: 'GBU-31', fuze: 'N/T', gps: true, rows: [['MIN ALT:', '$min', 1]] },
  /* pages 361 and 362. TARGET and SPI WYPT ID the guide does not explain either */
  'GBU-54': { store: 'GBU-54', man: 'M/GBU-54', fuze: 'N/T', gps: true, code: true, rows: [['BMB MNT:', 'PYLON'], ['N-NONE', '---'], ['T-FMU139LD', '4.0'], ['MIN ALT:', '$min', 1], ['TARGET:', '9999', 1], ['IMP ANG:', '0', 1], ['IMP AZ:', '0', 1], ['AUTO LASE:', 'OFF', 1], ['LASE TIME:', '0 SEC', 1], ['LASER CODE:', '$code']],
    sets: { 20: ['TARGET', '\u00b19999', ' '], 19: ['SPI', 'WYPT ID'], 18: ['MIN ALT', '$min'], 17: ['LS TIME', '0'], 6: ['AUTO LS', 'OFF', '~'], 7: ['IMP AZ', '0'], 8: ['IMP ANG', '0'] } },
  'CBU-87': { store: 'CBU-87', fuze: null }, MAVERICK: { store: 'AGM-65L', fuze: null }, 
  /* pages 371 to 373 */
  M151L: { store: 'M-151L', man: 'M/M151L', fuze: null, ft: false, all: true, code: true, rows: [['POD SET:', 'SINGLE'], ['LAUNCHER:', 'TER'], ['MIN ALT:', '$min', 1], ...ADJ, ['LASER CODE:', '$code']], sets: { 18: ['MIN ALT', '$min'], 7: ['RT', '0'], 8: ['UP', '0'] } },
  'CBU-105': { store: 'CBU-105', man: 'M/CBU-105', fuze: 'N/T', gps: true, rows: [['BMB MNT:', 'PYLON'], ['FZU39:', 'YES'], ['FUNC TIME:', '2.23 - S'], ['HOF:', '$hof'], ['MIN ALT:', '$min', 1]], sets: { 18: ['MIN ALT', '$min'] } },
};
/* a profile nobody has touched */
export const FRESH = { rel: 'SGL', qty: 1, ft: 10, mode: 'CCIP', fuze: 'N/T', min: 0 };
/* the order in which its button goes through them, as the guide lists them on page 240 */
export const RELEASE = ['SGL', 'PRS', 'RIP SGL', 'RIP PRS'];
const HANGS = [[5, 'MK-82', 'TER', 3], [4, 'MK-82AIR', 'FIXED HI', 3], [3, 'M-151', 'PMI', 21], [2, '', '', 0], [1, 'ALQ131 D', '', 0], [7, 'MK-82', 'TER', 3], [8, 'MK-82AIR', 'FIXED HI', 3], [9, 'M-151', 'PMI', 21], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
const ROCKETS = [[5, 'MK-82AIR', 'FIXED HI', 1], [4, 'MK-82', '', 1], [3, 'M-151', 'PMI', 7], [2, '', '', 0], [1, 'ALQ131 D', '', 0], [7, 'MK-82AIR', 'FIXED HI', 1], [8, 'MK-82', '', 1], [9, 'M-151', 'PMI', 7], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
/* page 321. The third word of a GBU-12 is its laser code */
const PAVEWAY = [[5, 'MK-82', '', 1], [4, 'GBU-12', '1688', 1], [3, 'AGM-65D', '88   STBY', 2], [2, '', '', 0], [1, 'ALQ184 S', '', 0], [7, 'GBU-38', 'RDY', 1], [8, 'GBU-12', '1688', 1], [9, 'AGM-65D', '88   STBY', 2], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
/* pages 294 and 312 */
const JDAMS = [[5, 'GBU-31', 'RDY', 1], [4, 'GBU-38', 'RDY', 1], [3, 'GBU-38', 'RDY', 1], [2, '', '', 0], [1, 'ALQ184 S', '', 0], [7, 'GBU-31', 'RDY', 1], [8, 'GBU-38', 'RDY', 1], [9, 'GBU-38', 'RDY', 1], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
const CLUSTERS = [[5, 'CBU-105', 'RDY', 1], [4, 'MK-82', '', 1], [3, 'MK-82', '', 1], [2, 'M-156', 'WP', 7], [1, 'ALQ131 D', '', 0], [7, 'CBU-105', 'RDY', 1], [8, 'MK-82', '', 1], [9, 'MK-82', '', 1], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
/* What hangs there with the Mavericks. The one that sees heat, page 332: 88 is the launcher, and behind it stands OFF, STBY or RDY. And the one that sees a laser, with the other two that follow one, page 348: behind the launcher, 117, or alone, stands the laser code. The right wing first: that is the one the guide goes to */
export const INFRARED = [[5, '', '', 0], [4, '', '', 0], [3, 'AGM-65D', '88   STBY', 2], [2, '', '', 0], [1, 'ALQ184 S', '', 0], [7, '', '', 0], [8, '', '', 0], [9, 'AGM-65H', '88   STBY', 2], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
export const LASERS = [[7, 'GBU-54', '1688', 1], [8, 'M-151L', '1688', 21], [9, 'AGM-65L', '117  1688', 1], [5, 'GBU-54', '1688', 1], [4, 'M-151L', '1688', 21], [3, 'AGM-65L', '117  1688', 1], [2, 'CBU-87', '', 1], [1, 'ALQ131 D', '', 0], [10, 'LITENING', '', 0], [11, 'AIM-9', '', 2]];
/* the target of pages 289 to 310, N27 07.058 E056 04.495, 24 ft up, and the three waypoints on the way to it from the sea: they stand as they do on the maps of pages 292 and 299 */
const GULF = { place: [27 * 60 + 7.058, 56 * 60 + 4.495], floor: 24 }, ROUTE = [[1, 'MSN001', -16600, 37800], [2, 'MSN002', -11500, 14200], [3, 'MSN003', 4400, -21500]].map(([n, name, a, b]) => ({ n, name, at: [a, b, 6000], plan: 1 }));
const PORT = { coast: { n: -4300, e: 4300, hdg: 135 }, roads: [{ to: [[-2600, 9000], [-70, 60], [1500, -16000]], w: 40 }, { to: [[-9000, -3600], [-90, 40], [12000, 3800]], w: 34 }] };
const APO = { mode: 'CCRP', rel: 'RIP SGL', fuze: 'N/T', qty: 6, ft: 75, min: 1500 };
/* what the guide has put the code of one of them at already: pages 361 and 371 */
const coded = name => LASERS.map(h => h[1] === name ? [h[0], h[1], '1687', h[3]] : h);
/* the profiles as they stand in the list on page 363, and the field of pages 361 to 381, N34 34.144 E036 34.349, 1,729 ft up, with the one waypoint of the flight plan far off to the side */
const TANKKILLER = ['CBU-87', 'MAVERICK', 'M151L', 'GBU-54'], SYRIA = { place: [34 * 60 + 34.144, 36 * 60 + 34.349], floor: 1729 }, MSN = [{ n: 1, name: 'MSN000', at: [-16000, 62000, 6000], plan: 1 }];
const SAYS = { wheel: 'Circling. In a moment you roll in.', back: 'Coming round again.', in: 'Rolling in.', up: 'Pulling off.', again: 'Pulling up. Once more from the top.' };

export const RUNS = {
  strike: {
    strike: { land: 'desert', seed: 8, things: [tank('tank1', 1), tank('tank2', -1)], scene: { mid: { ...TANKS }, towns: [{ n: TANKS.n - 3500, e: TANKS.e + 1500, r: 2200 }, { n: TANKS.n + 900, e: TANKS.e + 4000, r: 2200 }, { n: TANKS.n + 9000, e: TANKS.e - 12000, r: 3800 }] } },
    foes: ['tank1', 'tank2'], wheel: { mid: TANKS, far: 21000, top: 15000, near: 2100, line: 120 },
    sights: ['ccip', 'cross'], needs: 'hud arm gun pac guns', fire: .8, load: 'CM', sight: 'wind', tot: 90,
    says: { wheel: 'Circling. In a moment you roll in.', back: 'Coming round again. He is still burning out there.', in: 'Rolling in.', up: 'Pulling off.', again: 'Pulling up. Once more from the top.' },
  },
  mm30: {
    strike: { land: 'desert', seed: 21, things: [thing('truck1', 'truck', 0, 0, { hdg: 75, hard: .12 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 5200, e: 3800, r: 2600 }] } },
    foes: ['truck1'], plan: { kind: 'gau8', dive: 15, turn: 30, hdg: 60, alt: 5000, ias: 290, fast: 320, low: 350, nose: .7, hold: 1.2 }, dist: [2, 1], goal: { ammo: 'HEI', min: 1500 },
    sights: ['ccip'], needs: 'mm hud arm gun pac guns', fire: 1.4, at: [0, 0, 0], load: 'HEI', sight: 'wind', tot: 180,
    says: { wheel: 'Circling. In a moment you roll in.', back: 'Coming round again.', in: 'Rolling in.', up: 'Pulling off.', again: 'Pulling up. Once more from the top.' },
  },
  uphill: {
    strike: { land: 'desert', seed: 5, floor: HILL.u, hills: [{ n: HILL.n, e: HILL.e, r: HILL.r, h: HILL.h }, { n: 9500, e: -9000, r: 8000, h: 1300 }, { n: -10500, e: -7000, r: 9000, h: 1500 }], things: [onHill('apc1', 130, 4500), onHill('apc2', -130, 4420)], scene: { mid: { n: 0, e: 12000 }, towns: [] } },
    foes: ['apc1', 'apc2'], plan: { kind: 'gau8', dive: 0, ias: 315, hdg: 270, from: 2.3, low: 100, nose: .7, climb: 20, hold: .6 }, high: 620, dist: [3.7, .4],
    sights: ['4812', 'wind'], needs: 'hud arm gun pac guns', fire: .75, at: [0, 4460, HILL.u + 1015], above: true, load: 'CM', sight: 'ccip', tot: 120,
    says: { wheel: 'On the way to the hill.', back: 'Coming round again, low, from the same side.', in: 'Turning in.', up: 'Up and over the ridge.', again: 'Over the ridge. Once more from the start.' },
  },
  ccip: {
    strike: { land: 'desert', seed: 12, things: [thing('house', 'building', 0, 0, { hdg: 130, hard: 1.5 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: -1400, e: -900, r: 3400 }, { n: 7000, e: 4200, r: 1800 }] } },
    foes: ['house'], plan: { kind: 'mk82', dive: 30, turn: 30, hdg: 220, alt: 10000, ias: 270, fast: 330, release: 4500, nose: .6, hold: 2.5 }, dist: [1.6, 1],
    needs: 'mm hud arm pro ccip soi', at: [0, 0, 0], tot: 240, seat: 'up', drop: { kind: 'mk82', store: 'MK-82', consent: 'OFF' }, goal: { consent: 'OFF' }, iff: { consent: '3/9' },
    hung: HANGS, list: ['M-151', 'MK82APO', 'MK-82'], want: { rel: 'RIP SGL', qty: 2, ft: 75, min: 1500 }, says: SAYS,
  },
  consent: {
    strike: { land: 'desert', seed: 31, things: [thing('house', 'building', 0, 0, { hdg: 40, hard: 1.5 }), thing('field', 'runway', 0, 900, { hdg: 40 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 9000, e: -6000, r: 2600 }] } },
    foes: ['house'], plan: { dive: 7, hdg: 220, alt: 7000, ias: 270, nose: 1.4, low: 1500 }, dist: [1.4, .5], beyond: 32600, hold: { kind: 'mk82', dive: 0, ias: 270, hdg: 220, g: 2, from: 9, nose: 1.4, low: 1500, hold: 2.5 },
    needs: 'mm hud arm pro ccip soi', at: [0, 0, 0], tot: 200, seat: 'up', drop: { kind: 'mk82', store: 'MK-82', consent: '3/9' }, goal: { consent: '3/9' },
    hung: HANGS, list: ['M-151', 'MK82APO', 'MK-82'], rel: { 'MK-82': { rel: 'RIP SGL', qty: 2, ft: 75, min: 1500 } }, cur: 'M-151', says: { ...SAYS, in: 'Nose down.', wheel: 'Circling. In a moment you go down at him.' },
  },
  rockets: {
    strike: { land: 'desert', seed: 44, things: [thing('column', 'group', 0, 0, { hdg: 220, hard: .9, name: 'column of trucks' })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: -5200, e: -3600, r: 3000 }], roads: [{ to: [[14000, 11749], [0, 0], [-14000, -11749]], w: 44 }] } },
    foes: ['column'], plan: { kind: 'hydra', dive: 20, turn: -30, hdg: 220, alt: 7000, ias: 270, fast: 390, low: 700, nose: .3, hold: 2.5 }, dist: [1.6, 1],
    needs: 'mm hud arm pro ccip soi', at: [0, 0, 0], tot: 200, drop: { kind: 'hydra', store: 'M-151', consent: 'OFF' }, goal: { consent: 'OFF' }, fire: 1.05,
    hung: ROCKETS, list: ['M-151', 'MK-82', 'MK82APO'], want: { rel: 'RIP PRS', qty: 2, min: 1500 }, says: SAYS,
  },
  tdc: {
    strike: { land: 'desert', seed: 17, things: [thing('store', 'hangar', 0, 0, { hdg: 40, hard: 3, name: 'warehouse' }), thing('apron', 'runway', 0, 0, { hdg: 40, size: [2600, 1500, 0] }), thing('strip', 'runway', -1500, 1900, { hdg: 40 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: -5200, e: -9000, r: 4200 }] } },
    foes: ['store'], plan: { kind: 'mk82air', alt: 7000, ias: 285, hdg: 220, nose: 1.2 }, ccrp: { by: 'TDC', beside: 2300, near: 6.8, start: [16, 9], turn: 3, off: .5, away: -100 },
    sets: 'hud arm pro ccrp soi', needs: 'hud arm pro ccrp soi spi', at: [9000, 21000, 0], tot: 260, drop: { kind: 'mk82air', store: 'MK-82AIR' },
    hung: HANGS, list: ['M-151', 'MK82APO', 'MK-82'], want: APO, mans: { MK82APO: { fuze: 'N' } }, says: SAYS,
  },
  tgp: {
    strike: { land: 'desert', seed: 52, things: [thing('truck1', 'truck', 0, 0, { hdg: 130 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 6500, e: -5200, r: 2600 }], roads: [{ to: [[16000, -9000], [140, -60], [-15000, 8200]], w: 40 }] } },
    foes: ['truck1'], plan: { kind: 'mk82air', alt: 7000, ias: 285, hdg: 220, nose: 1.2 }, ccrp: { by: 'TGP', beside: 2000, near: 6, start: [14, 9.5], turn: 9, off: .5, away: -145 },
    sets: 'hud arm ccrp pro pod', needs: 'hud arm ccrp pro pod spi', at: [9000, 21000, 0], tot: 260, drop: { kind: 'mk82air', store: 'MK-82AIR' }, pod: {}, page: 'cdu',
    hung: HANGS, list: ['M-151', 'MK82APO', 'MK-82'], rel: { MK82APO: APO }, cur: 'MK82APO', says: SAYS,
  },
  laser: {
    strike: { land: 'desert', seed: 63, floor: 7, things: [thing('truck1', 'truck', 0, 0, { hdg: 70 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 9000, e: 8000, r: 2600 }] } },
    foes: ['truck1'], plan: { kind: 'gbu12', alt: 6500, ias: 250, hdg: 125, nose: 2.1, hold: 'hit' }, ccrp: { by: 'TGP', beside: -2300, near: 5.5, start: [11.5, 8.5], turn: 3, off: 1.43 },
    sets: 'hud arm lz pro bomb pod', needs: 'hud arm lz pro bomb pod spi ccrp beam latch main', at: [-9000, 24000, 7], tot: 260, drop: { kind: 'gbu12', store: 'GBU-12' }, code: 1687, pod: { warm: true, z: 8 }, soi: 'R', page: 'tgp',
    hung: PAVEWAY, list: ['GBU-12', 'MK-82'], want: { mode: 'CCRP' }, byHand: true, says: SAYS,
  },
  nineline: {
    strike: { land: 'coast', seed: 71, floor: GULF.floor, things: [thing('truck1', 'truck', 0, 0, { hdg: 60 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 5200, e: 6400, r: 3000 }], ...PORT } },
    foes: ['truck1'], jtac: true, start: [-13200, 28250], needs: 'hud', place: GULF.place, pts: ROUTE, pod: { warm: true, stby: true }, page: 'tgp', says: SAYS,
  },
  jdam: {
    strike: { land: 'coast', seed: 71, floor: GULF.floor, things: [thing('truck1', 'truck', 0, 0, { hdg: 60 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 5200, e: 6400, r: 3000 }], ...PORT } },
    foes: ['truck1'], plan: { kind: 'gbu38', alt: 7000, ias: 280, hdg: 280, nose: 1.3 }, ccrp: { by: 'STPT', beside: -2600, near: 5.6, start: [14, 9], turn: 3, off: 2, away: -70 },
    sets: 'hud arm pt spi pro', needs: 'hud arm pt spi pro ccrp', drop: { kind: 'gbu38', store: 'GBU-38' }, place: GULF.place, pts: [...ROUTE, { n: 4, name: 'JTAC1', at: [0, 0, GULF.floor], cr: true }], point: 4, tdc: [-9000, 14000, GULF.floor],
    pod: { warm: true, z: 6 }, page: 'tgp', hung: JDAMS, list: ['GBU-38', 'GBU-31'], want: { mode: 'CCRP', min: 1500 }, says: SAYS,
  },
  mark: {
    strike: { land: 'coast', seed: 77, floor: GULF.floor, things: [thing('apc1', 'apc', 0, 0, { hdg: 105, name: 'armoured car' })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 6200, e: -3400, r: 3000 }], ...PORT } },
    foes: ['apc1'], plan: { kind: 'gbu38', alt: 7000, ias: 280, hdg: 280, nose: 1.3 }, ccrp: { by: 'MARK', beside: 2600, near: 5.6, start: [14, 9], turn: 3, off: 2, away: 70 },
    sets: 'hud arm lz pod', needs: 'hud arm lz mark quiet pt spi pro ccrp', drop: { kind: 'gbu38', store: 'GBU-38' }, place: GULF.place, pts: ROUTE, tdc: [-9000, 14000, GULF.floor],
    pod: { warm: true, stby: true, beam: 'IR', z: 6 }, page: 'tgp', hung: JDAMS, list: ['GBU-38', 'GBU-31'], rel: { 'GBU-38': { min: 1500 } }, cur: 'GBU-38', says: SAYS,
  },
  cluster: {
    strike: { land: 'coast', seed: 88, floor: 50, things: [thing('truck1', 'truck', 0, 0, { hdg: 340 }), thing('truck2', 'truck', 42, -16, { hdg: 338 }), thing('truck3', 'truck', -42, 16, { hdg: 343 }), thing('strip', 'runway', 0, 0, { hdg: 70, hard: 1e9 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 7600, e: -4200, r: 3400 }], coast: { n: 5200, e: 9000, hdg: 60 } } },
    foes: ['truck1', 'truck2', 'truck3'], plan: { kind: 'cbu105', alt: 5000, ias: 300, hdg: 70, nose: 1 }, ccrp: { by: 'TGP', beside: 2300, near: 5, start: [13, 8], turn: 3, off: 2, away: -70 },
    sets: 'hud arm hof pro pod', needs: 'hud arm hof pro pod spi ccrp', tot: 300, drop: { kind: 'cbu105', store: 'CBU-105' }, place: [27 * 60 + 9.413, 56 * 60 + 9.855], pts: [{ n: 1, name: 'MSN000', at: [-9000, -26000, 4800], plan: 1 }],
    pod: { warm: true, z: 8 }, page: 'tgp', hung: CLUSTERS, hof: { 5: 1800, 7: 1800 }, high: 2200, list: ['MK-82'], want: { mode: 'CCRP' }, byHand: true, says: SAYS,
  },
  codes: {
    strike: { land: 'desert', seed: 95, floor: SYRIA.floor, things: [thing('truck1', 'truck', 0, 0, { hdg: 60 }), thing('strip', 'runway', 0, 0, { hdg: 60 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 8200, e: -5200, r: 3000 }] } },
    foes: ['truck1'], codes: 'GBU-54', code: 1687, start: [-24000, -14000], needs: 'hud', place: SYRIA.place, pts: MSN, pod: {}, page: 'cdu', hung: LASERS, list: TANKKILLER, says: SAYS,
  },
  /* No drill uses it: the last fixes to the one for the GBU-54 were not looked over, and before them a student could be left with nothing to press. Its checklist is not in tools/jets/a10c2.json.
     He drives: that is what the laser is for, page 359 */
  ljdam: {
    strike: { land: 'desert', seed: 95, floor: SYRIA.floor, things: [thing('truck1', 'truck', -1250, -2165, { hdg: 60, v: 10 }), thing('strip', 'runway', 0, 0, { hdg: 60, hard: 1e9 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 8200, e: -5200, r: 3000 }] } },
    foes: ['truck1'], plan: { kind: 'gbu54', alt: 5270, ias: 280, hdg: 105, nose: 1.3, hold: 'hit' }, ccrp: { by: 'TGP', beside: 2300, near: 5, start: [13, 8.5], turn: 14, off: 2 },
    sets: 'hud arm lz pro bomb ccrp pod', needs: 'hud arm lz pro bomb ccrp pod spi slave beam latch main', tot: 300, drop: { kind: 'gbu54', store: 'GBU-54' }, code: 1687, place: SYRIA.place, pts: MSN,
    pod: { warm: true, stby: true, z: 5, mode: 'whot', code: 1687, latch: true }, page: 'tgp', hung: coded('GBU-54'), list: TANKKILLER, want: { mode: 'CCRP', min: 1500 }, says: SAYS,
  },
  /* the same place. Level the ring hangs too far under the nose: so you go down at a place 36,000 ft beyond him, and he comes up into it */
  apkws: {
    strike: { land: 'desert', seed: 95, floor: SYRIA.floor, things: [thing('truck1', 'truck', 0, 0, { hdg: 60 }), thing('strip', 'runway', 0, 0, { hdg: 60, hard: 1e9 })], scene: { mid: { n: 0, e: 0 }, towns: [{ n: 8200, e: -5200, r: 3000 }] } },
    foes: ['truck1'], plan: { dive: 8.5, alt: 12000, ias: 290, fast: 300, hdg: 80, nose: .96, low: 2500, hold: 'hit' }, beyond: 36000, ccrp: { by: 'TGP', beside: -4500, near: 7.8, start: [17, 11] },
    sets: 'hud arm lz pro bomb pod', needs: 'hud arm lz pro bomb pod spi beam latch main lase ccip', tot: 300, drop: { kind: 'apkws', store: 'M-151L', consent: 'OFF' }, code: 1687, place: SYRIA.place, pts: MSN,
    pod: { warm: true, stby: true, z: 7, mode: 'whot', code: 1687, latch: true }, page: 'tgp', hung: coded('M-151L'), list: TANKKILLER, want: { mode: 'CCIP', rel: 'RIP PRS', qty: 2 }, says: SAYS,
  },
};
