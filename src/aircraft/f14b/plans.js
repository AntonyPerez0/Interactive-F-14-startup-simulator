/* ============================================================
   F-14B · THE GROUND DRILLS, THE TABLE
   What each one begins with and how it is flown. Only data, and it imports nothing of the jet: strike.js, combat.js and the procedures read it.

   The load is the one of the guide's INITIAL LOADOUT page (358): MK-82 on 1B, 3, 4, 5, 6 and 8B. The heights, speeds and distances are the trainer's own:
   the guide gives none of them, and no step prints them.
   ============================================================ */

/* station: how many MK-82 hang there */
export const LOAD = { '1B': 2, 3: 4, 4: 3, 5: 3, 6: 4, '8B': 2 };
/* station: the switch on the armament panel that selects it, and the position that does. 1 and 8 have a B rack and a Sidewinder on one switch */
export const STA = { '1B': ['sta1', 'b'], 3: ['sta3', 'sel'], 4: ['sta4', 'sel'], 5: ['sta5', 'sel'], 6: ['sta6', 'sel'], '8B': ['sta8', 'b'] };
export const USED = ['3', '6'];                        // the guide's two (358)

/* The ground there, ft. The guide's pictures are over ground at 5,627 ft with 12,000 on the HUD (365): from that height its diamond is on the glass at ten miles.
   A 40 degree dive wants more room than that, so the dives are over ground at 197 ft */
export const FLOOR = 197, HIGH = 5627;
export const ALT = 12000;

/* the delivery as the guide has it (358, 362): the switch, where it goes */
export const DELIVERY = { dlvyStp: 'stp', dlvySgl: 'prs', mechFuze: 'nose', elecFuze: 'inst', dlvyInt: '01', dlvyQty: '01' };

const level = { kind: 'mk82', at: 'truck', hdg: 290, alt: ALT - HIGH, ias: 450, dist: 1.5 };
const dive = { ...level, alt: ALT - FLOOR, dive: 40, turn: 0, release: 4500, low: 1500 };

export const DRUM = 676;                              // rounds of the gun

/* What a drill is armed with. wpn: what WPN TYPE has to say; kind: what kit/ground.js lets fall; on: the stations that hang full and are used, with how many;
   used: those the drill selects; name: Jester's row (page 368 for the Zuni, 397 for the TALD). The Zuni load is the one of page 367 */
export const WEAPONS = {
  mk82: { wpn: 'mk82l', kind: 'mk82', on: LOAD, used: USED, name: 'MK-82' },
  zuni: { wpn: 'lau10', kind: 'zuni', on: { '1B': 8, 3: 8, 6: 4, '8B': 8 }, used: ['1B', '3', '6', '8B'], name: 'ZUNI' },
  tald: { wpn: 'tald', on: { 3: 1, 4: 1, 5: 1, 6: 1 }, used: ['3', '4', '5', '6'], name: 'TALD' },                       // page 396, with Snakeyes on 1B and 8B
};

/* from how near, ft in a straight line, the diamond is a cross. The guide gives no figure, and no step prints one: these are the trainer's own */
export const CLOSE = { zuni: 16000, m61: 7000 };

/* the rockets have a ripple of their own: SGL, quantity and interval (367) */
const rockets = { ...dive, kind: 'zuni', dive: 25, low: 1500 };
const strafing = { ...dive, kind: 'm61', dive: 25, alt: 8000 - FLOOR, ias: 420, low: 500 };

/* the guide's sand is pale and its round fields are dark on it, or they are not to be found at ten miles (365) */
export const PALE = [1.62, 1.72, 1.72];

/* The decoy drill (395 to 399): the two SA-6 sites stand left and right of 0, 0, on the far side of the water, and `way` is the bearing to there from where it begins, `dist` miles off.
   coast: where the sea begins, and which way it is. On the HUD of page 398 the nose is at 330 */
const WAY = 330, ASIDE = 6 * 6076, ACROSS = (WAY + 90) * Math.PI / 180;
export const TALD = { way: WAY, dist: 25, air: { ias: 300, alt: 30000, hdg: WAY - 32, aoa: 7 }, coast: { n: -Math.cos(WAY * Math.PI / 180) * 30000, e: -Math.sin(WAY * Math.PI / 180) * 30000, hdg: WAY - 180 } };
export const SITES = ['sam1', 'sam2'];
export const SAMS = SITES.map((id, i) => [id, 'sam', Math.cos(ACROSS) * ASIDE * (i ? 1 : -1), Math.sin(ACROSS) * ASIDE * (i ? 1 : -1), { hdg: 150, radiates: true, name: 'SA-6' }]);

/* mode: what ATTK MODE has to say. seat: who releases: the student, or the simulated pilot in front of him. aimed: 'zuni' or 'm61', what goes with the trigger
   and is aimed with the diamond and the cross. decoy: nothing is hit, and decoy.js flies it. start: what is other than in the bomb drills when it begins, and air */
export const RUNS = {
  'mk82-ccip': { mode: 'plt', load: 'mk82', floor: FLOOR, plan: dive },
  'mk82-ccrp': { mode: 'tgt', load: 'mk82', floor: HIGH, fog: 210000, plan: { ...level, dive: 0, from: 12, veer: 60 } },
  'mk82-rio': { mode: 'plt', load: 'mk82', floor: FLOOR, plan: { ...dive, hand: 0 }, rio: true },
  zuni: { mode: 'plt', load: 'zuni', floor: FLOOR, plan: rockets, aimed: 'zuni', start: { wpnType: 'mk82l', dlvySgl: 'prs' } },
  'gun-ag': { mode: 'plt', load: 'zuni', floor: FLOOR, plan: strafing, aimed: 'm61', start: { weaponSel: 'off', attkMode: 'plt', wpnType: 'lau10', gunRate: 'high', airSource: 'off', vdiMode: 'norm' } },
  tald: { mode: 'plt', load: 'tald', floor: 0, decoy: true, start: { wpnType: 'mk82h', dlvySgl: 'prs', attkMode: 'plt', mechFuze: 'nose', hsdMode: 'nav' }, air: TALD.air },
};

/* drawn half as large again as a truck, or from the height of these runs there is nothing to aim at */
const BIG = [40, 14, 14], ROUND = [4200, 4200, 0];
/* what stands out there: [id, type, north, east, options]. The trucks stand on the hub of a round field */
export const THINGS = [
  ['truck', 'truck', 0, 0, { hdg: 20, hard: .4, size: BIG }], ['truck2', 'truck', 70, -45, { hdg: 25, size: BIG }], ['truck3', 'truck', -60, 55, { hdg: 15, size: BIG }],
  ['field', 'field', 0, 0, { cut: 200, size: ROUND }], ['field2', 'field', 5600, -3000, { size: ROUND }], ['field3', 'field', -2500, 6400, { cut: 40, size: ROUND }], ['field4', 'field', -7200, -3800, { size: ROUND }],
  ['field5', 'field', 2100, 4300, { size: ROUND }], ['field6', 'field', -4600, 1500, { size: ROUND }],
];
