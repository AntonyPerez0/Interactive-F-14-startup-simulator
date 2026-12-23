/* ============================================================
   F-14B · INSTRUMENTS · ENGINE
   The pilot's front panel apart from the flight instruments and the
   tubes: engine tapes, nozzles, oil, hydraulics, fuel, the gear and
   surface position indicators, the ACM panel's station flags and turn
   needle, the counters and the radio repeaters.

   Needles, bars and flags are the photographed ones, moved. Every
   scale below was measured off the printed marks.
   ============================================================ */
import { scale } from '../../../core/glyphs.js';
import { art } from './engine.art.js';
import { hotTrigger, seamLock } from '../systems.js';
import { bar, counter, ghost, clamp, to } from './engine-bits.js';

const pair = (l, r, u = '') => Math.round(l) + ' / ' + Math.round(r) + u;
/* in the air, or at least off its wheels; the altimeter reads the field on the ground */
const flying = S => S.air.alt - S.air.ground > 5;

/* ---------------- the three tapes ---------------- */
const yRpm = scale([[0, 932.7], [60, 886.7], [110, 736.6]]);
const yTit = scale([[0, 930.7], [600, 903.2], [1400, 739.5]]);
const yFf  = scale([[0, 933.8], [5000, 812.6], [13000, 737.4]]);
const tape = (id, name, x, y, w, h, key, step, Y, draw, read) => ({
  id, view: 'front', kind: 'inst', x, y, w, h, name, art,
  data: S => ({ on: alive(S, key), l: to(S.eng.L[key], step), r: to(S.eng.R[key], step) }),
  draw: (c, d, A) => draw(c, A, d.on ? Y(d.l) : null, d.on ? Y(d.r) : null),
  read: S => alive(S, key) ? read(S.eng.L[key], S.eng.R[key]) : 'OFF · no power',
});
/* The tachometers make their own current, so the RPM can be watched running down
   after the generators have dropped off and everything else has its OFF flag out. */
const alive = (S, key) => S.power || (key === 'n2' && Math.max(S.eng.L.n2, S.eng.R.n2) > .5);

const tapes = [
  tape('tapeRpm', 'RPM', 480, 716, 58, 230, 'n2', .2, yRpm, (c, A, l, r) => {
    A.face('rpm');
    if (l === null) { A.face('offRpm'); return; }
    bar(c, A, 'rpmL', 486, l, 935.5, 91);
    bar(c, A, 'rpmR', 523, r, 936, 90.5);
  }, (l, r) => pair(l, r, ' %')),
  tape('tapeTit', 'TIT', 556, 716, 59, 231, 'egt', 2, yTit, (c, A, l, r) => {
    A.face('tit');
    if (l === null) { A.face('offTit'); return; }
    /* only an inch of these showed in the photo, so they borrow the long one next door */
    bar(c, A, 'ffR', 563, l, 935.5, 144.5, -112);
    bar(c, A, 'ffR', 600, r, 936.5, 144.5, -75);
  }, (l, r) => pair(l, r, ' °C')),
  tape('tapeFf', 'FUEL FLOW', 632, 716, 59, 233, 'ff', 20, yFf, (c, A, l, r) => {
    A.face('ff');
    if (l === null) { A.face('offFf'); return; }
    bar(c, A, 'ffR', 638, l, 939, 144.5, -37);
    bar(c, A, 'ffR', 675, r, 939.5, 144.5);
  }, (l, r) => pair(to(l, 10), to(r, 10), ' pph')),
];

/* ---------------- the round gauges ---------------- */
/* nozzle: 0 to 5 on the dial is closed to fully open */
const aNozL = scale([[0, -89.2], [20, -27.4], [40, 32.4], [60, 92.3], [80, 152.1], [100, 211]]);
const aNozR = scale([[0, -90.1], [20, -28.8], [40, 32.4], [60, 93.2], [80, 153.2], [100, 211.4]]);
const aOilL = scale([[0, 154.2], [10, 182.1], [20, 211.2], [30, 238], [40, 262.2], [50, 284.2], [60, 306.4], [70, 328.4], [80, 355], [100, 405.6]]);
const aOilR = scale([[0, 155.7], [10, 182.8], [20, 210.9], [30, 236.8], [40, 260.6], [50, 282.6], [60, 304.9], [70, 326.9], [80, 354.1], [100, 406.5]]);

const small = [
  { id: 'dgNoz', view: 'front', kind: 'inst', x: 347, y: 752, w: 118, h: 57, name: 'NOZZLE POSITION', art,
    data: S => ({ l: S.power ? to(S.eng.L.noz, .3) : 0, r: S.power ? to(S.eng.R.noz, .3) : 0 }),
    smooth: { l: 4, r: 4 },
    draw(c, d, A) {
      A.face('nozL'); A.put('nozNL', { rot: aNozL(d.l) - 38 });
      A.face('nozR'); A.put('nozNR', { rot: aNozR(d.r) - 37.5 });
    },
    read: S => S.power ? pair(S.eng.L.noz, S.eng.R.noz, ' % open') : 'no power' },
  { id: 'dgOil', view: 'front', kind: 'inst', x: 347, y: 811, w: 119, h: 56, name: 'OIL PRESSURE', art,
    data: S => ({ l: S.power ? to(S.eng.L.oil, .2) : 0, r: S.power ? to(S.eng.R.oil, .2) : 0 }),
    smooth: { l: 4, r: 4 },
    draw(c, d, A) {
      A.face('oilL'); A.put('oilNL', { rot: aOilL(d.l) - 247.9 });
      A.face('oilR'); A.put('oilNR', { rot: aOilR(d.r) - 246.8 });
    },
    read: S => S.power ? pair(S.eng.L.oil, S.eng.R.oil, ' psi') : 'no power' },
];

/* The emergency flight pump runs in the mode it is switched to. Left in AUTO it only
   cuts in, in LOW, when both main systems fail in the air. */
function emergency(S) {
  if (!S.power) return null;
  const sw = S.sw.emergFltHyd;
  if (sw === 'high') return 'hi';
  if (sw === 'low' || (flying(S) && S.hydComb < 2100 && S.hydFlt < 2100)) return 'low';
  return 'off';
}
/* the outboard spoilers have a pump of their own; past 62 degrees of sweep they are out of use */
const spoilPump = S => S.power && S.sweep < 62;

const hyd = { id: 'dgHyd', view: 'front', kind: 'inst', x: 348, y: 880, w: 112, h: 98, name: 'HYD PRESS', art,
  data: S => ({ c: to(S.hydComb, 10), f: to(S.hydFlt, 10), on: S.power, sp: spoilPump(S), em: emergency(S) }),
  smooth: { c: 5, f: 5 },
  draw(c, d, A) {
    A.face('hyd');
    /* 30 degrees to the thousand, 3,000 lying level; nought hangs straight down */
    A.put('hydL', { rot: .03 * (3000 - clamp(d.c, 0, 4000)) });
    A.put('hydR', { rot: -.03 * (3000 - clamp(d.f, 0, 4000)) });
    if (!d.on) return;                     // dead windows are blank
    A.put(d.sp ? 'flagOn' : 'flagOff', { dx: d.sp ? 0 : -33 });
    A.put(d.em === 'hi' ? 'flagOn' : 'flagOff', { dx: d.em === 'hi' ? 33 : 0 });
    A.put(d.em === 'low' ? 'flagOn' : 'flagOff', { dx: d.em === 'low' ? 64.6 : 32 });
  },
  read: S => 'COMB ' + Math.round(S.hydComb) + ' · FLT ' + Math.round(S.hydFlt) + ' psi' + (S.power ?
    ' · SPOIL ' + (spoilPump(S) ? 'ON' : 'OFF') + ' · EMER FLT ' + ({ hi: 'HI ON', low: 'LOW ON' }[emergency(S)] || 'OFF') : '') };

/* ---------------- fuel ----------------
   One number in the simulation, shared out the way the jet carries it: outside
   tanks and wings go first, then the fuselage, and the two feed tanks last. A full
   fuselage is what the photo's tapes show, 5,750 aft and left, 6,350 forward and right. */
export function tanks(S) {
  const total = Math.max(0, S.fuel);
  const feed = Math.min(total, 3600) / 2;
  const fus = Math.min(total - 2 * feed, 8500), wing = Math.min(total - 2 * feed - fus, 4000);
  const ext = total - 2 * feed - fus - wing;
  return { total, feed, wing: wing / 2, ext: ext / 2,
           aft: feed + fus * 3950 / 8500, fwd: feed + fus * 4550 / 8500 };
}
const yFuel = v => 939.4 - v / 1000 * 16.47;
/* QTY SEL is sprung to FEED; WING and EXT are held */
const qtySel = S => ({ wing: 'wing', ext: 'ext' })[S.sw.qtySel] || 'feed';

const fuel = { id: 'dgFuel', view: 'front', kind: 'inst', x: 1264, y: 756, w: 162, h: 190, name: 'FUEL QTY', art,
  data(S) {
    const t = tanks(S), on = S.power ? 1 : 0, side = t[qtySel(S)];
    return { t: on * to(t.total, 5), s: on * to(side, 5), a: on * to(t.aft, 5), f: on * to(t.fwd, 5) };
  },
  smooth: { t: 2.2, s: 2.2, a: 2.2, f: 2.2 },
  draw(c, d, A) {
    A.face('fuel'); A.face('fuelCtr');
    bar(c, A, 'fuelL', 1323, yFuel(d.a), 939.5, 94);
    bar(c, A, 'fuelR', 1360, yFuel(d.f), 939.5, 103);
    counter(c, [1311.6, 760.2, 65.6, 21.4], [1319, 1331.9, 1345, 1358, 1370.4], 771, d.t, { still: 2 });
    counter(c, [1265.6, 834.4, 50, 19], [1270, 1283, 1295.9, 1308], 843.8, d.s, { still: 2 });
    counter(c, [1373, 836.4, 51, 18.6], [1380, 1393, 1405.8, 1418], 845.8, d.s, { still: 2 });
  },
  read(S) {
    if (!S.power) return 'no power';
    const t = tanks(S), k = qtySel(S), n = v => String(to(v, 50));
    return n(t.total) + ' lb · ' + k.toUpperCase() + ' ' + n(t[k]) + ' / ' + n(t[k]) +
      ' · AFT & L ' + n(t.aft) + ' · FWD & R ' + n(t.fwd) + ' · BINGO 4000';
  } };

/* ---------------- counters ---------------- */
/* The rounds counter works in tens, so a full drum of 676 shows as 680. A pull of
   the trigger is a second of fire at the high rate. */
const bursts = B => !B || !B.gunFired ? 0 :
  Math.max(1, B.fired - (B.spent || []).length - (B.swFired ? 1 : 0) - (B.spFired ? 1 : 0));
const rounds = S => Math.max(0, 680 - 100 * bursts(S.bvr));

const counters = [
  { id: 'dgRounds', view: 'front', kind: 'inst', x: 1726, y: 677, w: 43, h: 23, name: 'GUN ROUNDS', art,
    data: S => ({ n: rounds(S) }), smooth: { n: 3 },
    draw(c, d, A) {
      A.face('rounds');
      counter(c, [1727.6, 678.4, 40.6, 19.8], [1735.2, 1748, 1761], 688.7, d.n, { still: 1, h: 10.2, pitch: 14.6 });
    },
    read: S => rounds(S) + ' left' },
  { id: 'dgElevLead', view: 'front', kind: 'inst', x: 1831, y: 942, w: 59, h: 24, name: 'ELEV LEAD', art,
    data: S => ({ n: +S.sw.gunLead || 0 }), smooth: { n: 5 },
    draw(c, d, A) {
      A.face('elev');
      counter(c, [1832.6, 943.2, 46.4, 20.4], [1839.4, 1854.6, 1870.6], 954.1, d.n, { h: 11.2, pitch: 15.6 });
    },
    read: S => +S.sw.gunLead + ' mils' },
];

/* ---------------- wheels, flaps, slats, speed brake ---------------- */
const down = (S, id) => S.sw[id] === 'down' ? 1 : 0;
const position = { id: 'dgGear', view: 'front', kind: 'inst', x: 163, y: 645, w: 137, h: 92, name: 'WHEELS / FLAPS', art,
  data: S => ({ on: S.power, g: down(S, 'gearHandle'), f: down(S, 'flapsLever'), b: S.sw.speedBrake === 'out' ? 1 : 0 }),
  /* they take a few seconds to travel */
  smooth: { g: .75, f: .55, b: 1.4 },
  draw(c, d, A) {
    A.face('gear');
    A.put('flap', { rot: 84 * d.f });
    /* the wing's own shape is the retracted slat; run out, it stands ahead of the wing */
    if (!d.on || (d.f > .06 && d.f < .7)) A.face('bpS');
    else if (d.f >= .7) A.face('slatOut');
    /* the nose wheel leads and the mains follow, left first */
    for (const [k, a, b] of [['N', .1, .86], ['L', .06, .93], ['R', .03, .95]]) {
      if (d.on && d.g < a) A.put('up' + k);
      else if (d.on && d.g > b) A.face('dn' + k);
      else A.face('bp' + k);
    }
    if (!d.on) A.face('bpB');
    else if (d.b < .04) A.put('spdIn');
    else A.face(d.b > .95 ? 'spdOut' : 'spdDots');
  },
  read: S => !S.power ? 'no power' : 'WHEELS ' + (down(S, 'gearHandle') ? 'DOWN' : 'UP') +
    ' · FLAPS ' + (down(S, 'flapsLever') ? 'DOWN' : 'UP') + ' · SLATS ' + (down(S, 'flapsLever') ? 'OUT' : 'IN') +
    ' · SPD BRK ' + (S.sw.speedBrake === 'out' ? 'OUT' : 'IN') };

/* ---------------- spoilers, rudders, tail ---------------- */
/* On the wheels with the spoiler brake armed and both throttles at idle, all the
   spoilers stand up. DLC holds the inboard pair half up. Swept past 62 there are none. */
function surfaces(S) {
  const live = S.power && Math.max(S.hydComb, S.hydFlt) > 1500, wings = S.sweep < 62;
  const idle = S.sw.throttleL === 'idle' && S.sw.throttleR === 'idle' && S.eng.L.lit && S.eng.R.lit;
  const brake = live && wings && !flying(S) && S.sw.antiSkid !== 'off' && idle;
  const dlc = live && wings && !!S.dlcActive;
  return { out: brake, in: brake || dlc,
    tail: !live ? 0 : (flying(S) ? 4 + (S.air.aoa - 8) * .35 : 3) - (dlc ? 2 : 0),
    rud: live && flying(S) ? clamp(S.air.bank * .08, -8, 8) : 0 };
}
const aTail = scale([[-10, 116.7], [0, 96.8], [10, 76.4], [20, 54.9]]);
const surface = { id: 'dgSurf', view: 'front', kind: 'inst', x: 41, y: 971, w: 119, h: 92, name: 'CONTROL SURFACES', art,
  data(S) { const s = surfaces(S); return { o: s.out, i: s.in, t: to(s.tail, .2), r: to(s.rud, .2) }; },
  smooth: { t: 3, r: 3 },
  draw(c, d, A) {
    A.face('stab'); A.put('stabN', { rot: aTail(d.t) - 88.4 });
    A.face('rud');
    /* left and right rudder, one behind the other; the pointer swings the way the surface does */
    A.put('rudN', { rot: -d.r * 1.8 });
    [d.o, d.i, d.i, d.o].forEach((up, i) => { if (up) A.face('up' + i); });
  },
  read(S) {
    const s = surfaces(S);
    return 'SPOILERS ' + (s.out ? 'UP' : s.in ? 'INBOARD UP' : 'DN') + ' · TAIL ' + Math.round(s.tail) + '° · RUDDER ' + Math.round(Math.abs(s.rud)) + '°';
  } };

/* ---------------- ACM panel, in both of the pilot's photos ----------------
   White is loaded and ready, black is not, and the chequered one is the weapon the
   trigger will send. Sidewinders on the outer rails want SW COOL; the six radar
   missiles, fuselage and inner glove, want MSL PREP. */
const SHOT = { sw: ['1A', '8A'], radar: ['3', '6', '4', '5', '1B', '8B'] };
function flags(S) {
  const out = {}, B = S.bvr;
  if (!B || !S.power) return out;
  const gone = { sw: B.swFired ? Math.max(1, B.fired - (B.spent || []).length - (B.spFired ? 1 : 0) - (B.gunFired ? 1 : 0)) : 0,
                 radar: (B.spent || []).length + (B.spFired ? 1 : 0) };
  for (const [kind, ready, sel] of [['sw', B.cooled, S.sw.weaponSel === 'sw'],
                                    ['radar', B.prepped, S.sw.weaponSel === 'sp' || S.sw.weaponSel === 'ph']])
    SHOT[kind].forEach((n, i) => {
      if (!ready || i < gone[kind]) return;
      out[n] = sel && i === gone[kind] && S.sw.masterArm !== 'off' ? 2 : 1;
    });
  return out;
}
/* station, its window, the face that empties it, and which photographed flag to put there */
const STATIONS = [
  ['1A', 689, 195, 'w1', 'fl1A', 0, 0], ['1B', 739, 195, 'w2', 'fl1B', 0, 0],
  ['3', 786, 195, null, 'fl1B', 48, 0], ['4', 836, 195, null, 'fl1B', 97.6, 0],
  ['5', 1053, 193, null, 'fl8B', -96.6, 1], ['6', 1100, 193, null, 'fl8B', -48.6, .4],
  ['8B', 1150, 193, 'w8', 'fl8B', 0, 0], ['8A', 1200, 193, 'w9', 'fl8A', 0, 0]];
const station = view => ([n, x, y, face, flag, dx, dy]) => ({
  id: 'flSta' + n + (view === 'front' ? '' : 'C'), view, kind: 'inst', x, y, w: 32, h: 23, name: 'STATION ' + n, art,
  data: S => ({ f: flags(S)[n] || 0 }),
  draw(c, d, A) {
    if (face) A.face(face);
    if (d.f === 2) A.face('ck' + n); else if (d.f) A.put(flag, { dx, dy });
  },
  read: S => ['not ready', 'ready', 'selected, ready to fire'][flags(S)[n] || 0],
});

/* The three lights beside MASTER CAUTION. SEAM LOCK is the Sidewinder looking, and
   stays on when it has him. HOT TRIG means a pull of the trigger sends something.
   COLLISION wants collision steering, which nothing in the trainer selects. */
const acm = view => ({ id: 'dgAcm' + (view === 'front' ? '' : 'C'), view, kind: 'inst', x: 774, y: 81, w: 74, h: 79, name: 'ACM PANEL LIGHTS', art,
  data: S => ({ s: seamLock(S), h: hotTrigger(S) }),
  draw(c, d, A) {
    if (view === 'consoles') A.face('acmOff');              // photographed with all three on
    if (d.s) A.put('seamLock');
    if (d.h) A.put('hotTrig');
  },
  read: S => [seamLock(S) && 'SEAM LOCK', hotTrigger(S) && 'HOT TRIG'].filter(Boolean).join(' and ') || 'out' });

/* The turn needle moves its own width for a turn of 360 degrees in four minutes. */
const turnRate = S => !S.power || S.air.tas < 60 ? 0 : 1091 * Math.tan(clamp(S.air.bank, -80, 80) * Math.PI / 180) / S.air.tas;
const turnSlip = view => ({ id: 'dgTurn' + (view === 'front' ? '' : 'C'), view, kind: 'inst', x: 920, y: 167, w: 82, h: 53, name: 'TURN AND SLIP', art,
  data: S => ({ r: to(turnRate(S), .02) }), smooth: { r: 4 },
  draw(c, d, A) {
    A.face('ts');
    A.put('ball');
    A.put('turn', { dx: 10.2 + clamp(d.r / 1.5 * 11.65, -33, 33) });
  },
  read(S) { const r = turnRate(S); return Math.abs(r) < .1 ? 'level' : Math.abs(r).toFixed(1) + '°/s ' + (r > 0 ? 'right' : 'left'); } });

/* ---------------- radios ----------------
   The sim has no tuning, so each set stays on the frequency in its photo; the second
   one is on what the back seat's set shows. */
export const UHF1 = '243.000', VUHF2 = '124.000';
export const uhfOn = S => S.power && S.sw.uhfFunc !== 'off';
/* The back seater's set. With nobody sitting there, Jester has it on once he is up. */
export const vuhfOn = S => S.power && (S.sw.vuhfFunc !== 'off' || (!S.rioSeat && (S.jester.commCheckDone || S.ins.complete)));
const RED = { w: 11.6, h: 18, pitch: 19.55, t: 2.1, color: 'rgba(150,60,60,.07)' };
const radios = [
  { id: 'scUhfA', view: 'front', kind: 'inst', x: 1449, y: 270, w: 126, h: 31, name: 'UHF 1', art,
    data: S => ({ on: uhfOn(S) }),
    /* lit, it is just as it was photographed */
    draw(c, d, A) { if (!d.on) { A.face('uhf'); ghost(c, 1454.8, 276, RED); } },
    read: S => uhfOn(S) ? UHF1 : 'off' },
  { id: 'scVuhf', view: 'front', kind: 'inst', x: 1449, y: 352, w: 126, h: 31, name: 'V/UHF 2', art,
    data: S => ({ on: vuhfOn(S) }),
    draw(c, d, A) {
      A.face('vhf'); ghost(c, 1454.8, 360, RED);
      if (!d.on) return;
      /* 124.000 in the numerals of the set above: that one reads 243.000 */
      A.put('led1', { dx: -78.2 }); A.put('led2', { dx: 19.6, dy: 84.6 }); A.put('led4', { dx: 19.6, dy: 84.6 });
      for (const k of [-1, 0, 1]) A.put('led0', { dx: k * 19.6, dy: 84.6 });
      A.put('ledDot', { dy: 84.6 });
    },
    read: S => vuhfOn(S) ? VUHF2 : 'off' },
  { id: 'scUhfB', view: 'consoles', kind: 'inst', x: 451, y: 484, w: 134, h: 34, name: 'UHF 1', art,
    data: S => ({ on: uhfOn(S) }),
    draw(c, d, A) { if (!d.on) { A.face('uhfC'); ghost(c, 457, 493.6, { ...RED, w: 13, h: 17.6, pitch: 21.6, color: 'rgba(150,70,80,.09)' }); } },
    read: S => uhfOn(S) ? UHF1 : 'off' },
];

export const gauges = [
  ...tapes, ...small, hyd, fuel, ...counters, position, surface,
  ...STATIONS.map(station('front')), turnSlip('front'), acm('front'),
  ...STATIONS.slice(1).map(station('consoles')), turnSlip('consoles'), acm('consoles'),       // the canopy handle hides 1A there
  ...radios,
];
