/* ============================================================
   MIG-21BIS · INSTRUMENTS · ENGINE AND WARNINGS
   Rpm, jet pipe temperature, the two hydraulic pressures, the fuel gauge and three blocks of
   warning lights. To look right only: the radar's screen, climb and turn, Mach and true speed,
   volts, the clock, the gyro lamp, and what is worked in other pictures and stands here as well.

   The photo was taken in the air, in a lamp test. What is under a needle, and every dark window,
   comes from other pictures of the same panel laid over this one: engine-clean, engine-alt and
   engine-low in tools/photos/mig21, and the tube of the radar from engine-scope. So a word or a lamp that is lit is the photo itself, and one
   that is out is a cut-out. `marks` are the middles of the printed marks in photo pixels.

   The panel is seen at a slant: a needle turns on its own plane, `lie`, the matrix that makes a
   circle into what the dial's rim is here, measured from the marks.
   ============================================================ */
import { art } from './engine.art.js';
import { LENS, fuelLts, leftLts, lens, radar, warnLts } from './glass.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';

const view = 'engine', RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const back = ([a, b, d, e]) => { const k = a * e - b * d; return [e / k, -b / k, -d / k, a / k]; };       // a, b, d, e: across goes to a, b and down to d, e
/* the angle on the dial itself, clockwise from its top, of what the photo shows in this direction */
const flat = ([x, y], [cx, cy], lie) => { const [a, b, d, e] = back(lie), u = x - cx, v = y - cy; return Math.atan2(a * u + d * v, -(b * u + e * v)) / RAD; };
const scaleOf = (marks, c, lie) => { let last = null; return marks.map(([v, x, y]) => { let a = flat([x, y], c, lie); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); };
/* hands: { put, c: where it turns, tip: a point it goes through in its own picture, marks, value }, `reach` lets the needle
   grow and shrink until it ends at the marks, times this much; `clip` is what can be seen of it, `over` what lies on top */
function dial({ lie = [1, 0, 0, 1], hands, face, under, over, clip, ...g }) {
  const H = hands.map(h => { const far = ([, x, y]) => Math.hypot(x - h.c[0], y - h.c[1]), scale = h.scale || scaleOf(h.marks, h.c, lie), home = h.home ?? flat(h.tip, h.c, lie);
    return { ...h, scale, home, reach: h.reach && scale.map(([, a], i) => [a, far(h.marks[i]) * h.reach / far([0, ...h.tip])]) }; });
  return { view, kind: 'inst', art, ...g,
    data: S => Object.fromEntries(H.map((h, i) => ['a' + i, r1(angleOf(h.scale, h.value(S)))])),
    smooth: g.still ? undefined : Object.fromEntries(H.map((h, i) => ['a' + i, 5])),
    draw(c, d, A) {
      if (face) A.face(face);
      c.save(); if (clip) { path(c, clip); c.clip(); }
      if (under) under(c, H.map((h, i) => d['a' + i] - h.home));
      H.forEach((h, i) => {
        c.save(); c.translate(...h.c); c.transform(...lie, 0, 0); c.rotate((d['a' + i] - h.home) * RAD);
        if (h.reach) { const k = angleOf(h.reach, d['a' + i]); c.rotate(h.home * RAD); c.scale(1, k); c.rotate(-h.home * RAD); }
        c.transform(...back(lie), 0, 0); c.translate(-h.c[0], -h.c[1]);
        A.put(h.put); c.restore();
      });
      (over || []).forEach(k => A.put(k));
      c.restore();
    } };
}

/* ---------------- the dials ---------------- */
const whole = v => v.toFixed(0).replace(/^-0$/, '0');
const PANEL = [1, -.057, -.057, .892];                                      // how the lower dials lie: from the marks of the fuel gauge
const HUB = [1242.7, 199.3], RPM = [[0, 1324.5, 108.8], [10, 1352.9, 163.6], [20, 1347.4, 227.4], [30, 1309.5, 279.9], [40, 1253.8, 312.3], [50, 1193.6, 303.6], [60, 1146, 268], [70, 1124.4, 210.5], [80, 1138.4, 147.3], [90, 1182.6, 98], [100, 1243.6, 77.5], [110, 1304.3, 91.3]];
const rpm = dial({ id: 'rpm', name: 'R.P.M.', x: 1110, y: 60, w: 264, h: 272, face: 'rpm', lie: [1, -.037, -.037, 1.014],
  hands: [{ put: 'rpm2', c: HUB, tip: [1190.7, 315.3], marks: RPM, value: own.n2 }, { put: 'rpm1', c: HUB, tip: [1294.2, 306.3], marks: RPM, value: own.n1 }],
  read: S => whole(own.n1(S)) + ' / ' + whole(own.n2(S)) + ' %' });

/* under 300 it rests on the dot below the 3 */
const egt = dial({ id: 'egt', name: 'EGT', x: 1130, y: 396, w: 226, h: 230, face: 'egt', lie: [1, -.054, -.054, .99], over: ['egtHub'],
  hands: [{ put: 'egtN', c: [1242, 512.6], tip: [1334.8, 455], value: own.egt,
    marks: [[270, 1148.3, 563.6], [300, 1145.5, 553.3], [400, 1139.5, 516.8], [500, 1156.6, 466.4], [600, 1200.8, 426.5], [700, 1295, 423.7], [800, 1338.7, 494], [900, 1330.4, 545.1]] }],
  read: S => !S.power ? 'no power' : own.egt(S) < 300 ? 'under 300 \u00b0C' : whole(own.egt(S)) + ' \u00b0C' });

/* the booster's needle turns under the blue knob, so the knob is laid over it again */
const hyd = dial({ id: 'hyd', name: 'HYDRAULIC PRESSURE', x: 899, y: 754, w: 186, h: 168, face: 'hyd', lie: PANEL, over: ['hydKnob'],
  hands: [{ put: 'hydB', c: [931.9, 788.6], tip: [995.4, 803.4], value: S => own.boosterP(S) / 100,
    marks: [[0, 908.3, 848.3], [.2, 918.1, 849.5], [.4, 928.3, 848.6], [.6, 938.5, 847.6], [.8, 948.4, 845], [1, 957.4, 841.2], [1.2, 966.9, 836.3], [1.4, 975.2, 830.4], [1.6, 982.8, 823.8], [1.8, 989, 816], [2, 993.4, 808], [2.2, 997.5, 799.6], [2.4, 999.4, 789.6], [2.6, 1000.5, 780], [2.8, 999.6, 771], [3, 996.6, 763]] },
  { put: 'hydM', c: [1044.1, 878.7], tip: [1022.6, 821.9], value: S => own.mainP(S) / 100,
    marks: [[0, 979.6, 905.6], [.2, 979.5, 896], [.4, 979.4, 888], [.6, 979.3, 878.8], [.8, 981, 870], [1, 985, 861.5], [1.2, 989.9, 853.2], [1.4, 995.5, 845.4], [1.6, 1003, 839], [1.8, 1010.3, 832.1], [2, 1019, 826.4], [2.2, 1029, 823], [2.4, 1038.8, 821.2], [2.6, 1048.5, 820.8], [2.8, 1058.6, 820.8], [3, 1068.2, 820.8]] }],
  read: S => !S.power ? 'no power' : whole(own.boosterP(S)) + ' booster, ' + whole(own.mainP(S)) + ' main, kg/cm\u00b2' });

const fuelG = dial({ id: 'fuelG', name: 'FUEL QUANTITY', x: 1112, y: 677, w: 240, h: 216, face: 'fuel', lie: PANEL, over: ['fuelHub'],
  hands: [{ put: 'fuelN', c: [1230.5, 783], tip: [1267.6, 686.4], value: S => own.fuelShown(S) / 1000,
    marks: [[0, 1189.5, 862.4], [1, 1128.8, 811.8], [2, 1149.6, 730.4], [3, 1228.7, 690.2], [4, 1309, 718.4], [5, 1318.6, 798.2], [6, 1255.6, 861.4]] }],
  read: S => (Math.round(own.fuelShown(S) / 10) * 10).toFixed(0) + ' L' });

/* ---------------- windows and lamps ----------------
   Lit, the photo is right. Dark, a window from a picture where it is dark is laid over it, words faint in the glass and all */
const dark = (g, name) => ({ ...g, art, draw(c, d, A) { [...d.on].forEach((v, i) => { if (v !== '1') A.face(name(i)); }); } });
const warnL = dark(warnLts({ id: 'warnL', view, name: 'WARNING LIGHTS' }), i => 'w' + i);
const leftL = dark(leftLts({ id: 'leftL', view, name: 'LIGHTS LEFT OF THE EGT DIAL' }), i => 'l' + i);
const fuelL = dark(fuelLts({ id: 'fuelL', view, name: 'FUEL LIGHTS' }), i => 'f' + i);
const oilLt = dark(lens({ id: 'oilLt', view, name: 'OIL LAMP', items: LENS.oil_engine }), () => 'oil');

/* ---------------- to look right only ---------------- */
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });
const gyro = deco({ ...lens({ id: 'gyro_engine', view, name: 'GYRO LAMP', items: LENS.gyro_engine }), deco: true, art, draw(c, d, A) { if (d.on === '1') A.face('cage'); } });
const radLow = deco({ id: 'radLow_engine', name: 'LOW ALT LAMP', x: 1622, y: 786, w: 26, h: 35, data: S => ({ on: S.caution.radLow ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face('radLow'); } });

/* the red dots in the radar's buttons at the top edge: out until the radar is ON */
const dots = deco({ id: 'dots_engine', name: 'LIGHTS OF THE RADAR BUTTONS', x: 440, y: 0, w: 490, h: 36, data: S => ({ on: own.radarLit(S) ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.face('btns'); } });

/* the tube with a black glass, as with the sun behind you: tools/instruments/mig21/engine-scope.py. Under way glass.js draws the lit square, its printing and the picture */
const screen = radar({ id: 'radar_engine', view, name: 'RADAR SCREEN', art, face: 'tube' });

/* climb and turn. The yellow needle leans as many degrees of bank as the marks over it say: 15, 30 and 45 */
const VSI = [191, 273.3], TURN = [206.5, 381.5];
const radBeam = deco({ id: 'radBeam_engine', name: 'LOCKED BEAM LAMP', x: 1688, y: 832, w: 30, h: 38, data: S => ({ on: S.caution.radBeam ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face('beamLit'); } });
const da200 = dial({ id: 'da200_engine', name: 'CLIMB AND TURN', deco: true, x: 46, y: 136, w: 290, h: 270, face: 'da200', lie: [1, 0, 0, .97],
  /* the slot in the plate that the yellow needle carries along, black on black, round at its ends */
  under(c, [turn]) { const a = 39 * RAD, q = Math.PI / 2, r = 110.5, w = 9; c.save(); c.translate(...TURN); c.rotate((turn + 17.2) * RAD);
    c.beginPath(); c.arc(0, 0, r + w, -q - a, -q + a); c.arc(Math.sin(a) * r, -Math.cos(a) * r, w, a - q, a + q); c.arc(0, 0, r - w, -q + a, -q - a, true); c.arc(-Math.sin(a) * r, -Math.cos(a) * r, w, q - a, 3 * q - a); c.closePath();
    c.fillStyle = 'rgba(12,12,12,.5)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(); c.restore(); },
  hands: [{ put: 'turn', c: TURN, tip: [254, 228], value: own.turnNeedle, marks: [[-45, 121, 232.5], [-30, 137, 221], [-15, 160, 215], [0, 184.5, 216], [15, 209, 214.5], [30, 233.5, 218], [45, 255, 227.5]] },
    { put: 'vsi', c: VSI, tip: [80, 205.6], reach: 1.05, value: own.sink,
      marks: [[-200, 293, 331], [-150, 274, 358], [-100, 241, 372.5], [-50, 190, 376], [-40, 184, 378.5], [-30, 177, 378.5], [-20, 170, 374.5], [-15, 134, 364.5], [-10, 106, 340.5], [-5, 82, 311], [0, 73, 275], [5, 71, 239.5], [10, 86, 208], [15, 107, 180], [20, 141, 165], [30, 145.5, 161], [40, 152, 159], [50, 160, 161], [100, 212.5, 163], [150, 249, 175], [200, 277.5, 201]] }] });

/* Mach on the thick needle and true speed, in thousands of km/h, on the thin one, both on one scale that begins at 0.6. The stick stands in front */
const TAS = [[0, 226, 524], [.5, 226, 524], [.6, 249, 521], [.7, 276, 529], [.8, 300.5, 541], [.9, 321, 558], [1, 337, 578], [1.1, 346, 601], [1.2, 350, 625]];
const tasM = dial({ id: 'tasM_engine', name: 'MACH AND TRUE SPEED', deco: true, x: 206, y: 500, w: 160, h: 166, face: 'tas', lie: [1, 0, 0, .95],
  clip: [[206, 519], [212.5, 526.6], [226, 529.2], [236, 535.6], [244.4, 544.6], [249.4, 557.6], [253.4, 571.6], [262, 578.6], [272, 581.2], [290, 582.2], [306, 587.6], [320.4, 591.6], [330.4, 603.6], [338.4, 610.6], [343.4, 624.6], [349.4, 642.6], [353, 662], [366, 662], [366, 600], [340, 545], [290, 505], [206, 500]],
  hands: [{ put: 'tasT', c: [239.5, 623], tip: [317.6, 556.4], marks: TAS, value: S => S.air.tas * 1.852 / 1000 }, { put: 'tasM', c: [239.5, 623], tip: [294.8, 539.6], marks: TAS, value: S => S.air.mach }] });

const volt = dial({ id: 'volt_engine', name: 'VOLTS', deco: true, x: 432, y: 922, w: 102, h: 92, face: 'volt', lie: [1, 0, 0, .81],
  hands: [{ put: 'voltN', c: [482.5, 969.6], tip: [527, 955.4], value: S => S.volts, marks: [[0, 448.8, 992.6], [5, 438.3, 967.9], [10, 450.9, 945.7], [15, 477.9, 933.7], [20, 508, 942], [25, 523, 962], [30, 517.8, 987]] }] });

/* the clock: its hour hand is behind the stick all morning. The dial leans, so `lie` has the way to the 3 and the way to the 6 */
const TURNS = [[0, 0], [360, 360]], CLOCK = [1.115, -.08, .12, .935];
const clock = dial({ id: 'clock_engine', name: 'CLOCK', deco: true, still: true, x: 272, y: 806, w: 106, h: 206, face: 'clk', lie: CLOCK,
  clip: [[308, 816], [303.6, 822], [301.4, 834], [290, 845.6], [279.4, 858], [281.4, 868], [286.4, 885], [290.4, 905], [293.4, 925], [295.4, 935], [292.4, 945], [285.4, 950], [277.4, 960], [273.4, 968], [274.4, 985], [275.4, 1012], [330, 1012], [378, 950], [378, 880], [360, 836], [351, 822], [342, 826], [334, 827.4], [324, 825.6], [315, 820]],
  hands: [{ put: 'clkM', c: [260, 910], home: 0, scale: TURNS, value: S => own.clock(S).m * 6 }, { put: 'clkS', c: [260, 910.8], tip: [376, 913.4], scale: TURNS, value: S => own.clock(S).s * 6 }] });

/* switches that are worked in other pictures. The photo has the one that is not listed */
const sw = (id, x, y, w, h, faces) => deco({ id: id + '_engine', name: '', x, y, w, h, data: S => ({ f: faces[S.sw[id]] || '' }), draw(c, d, A) { if (d.f) A.face(d.f); } });
const others = [sw('radarMode', 1522, 810, 70, 94, { off: 'radOff', stby: 'stby' }), sw('radarLow', 1580, 854, 72, 94, { comp: 'comp', low: 'low' }), sw('lockBeam', 1648, 904, 72, 94, { on: 'beam' }),
  sw('jettInCover', 742, 880, 114, 194, { open: 'jettIn' }), sw('jettOutCover', 552, 892, 116, 188, { open: 'jettOut' }),
  sw('atcPwr', 1600, 286, 68, 132, { off: 'atc0' }), sw('typ81', 1752, 374, 80, 90, { off: 'typ0' }), sw('rwrPwr', 1804, 368, 92, 130, { on: 'rwr1' }),
  deco({ id: 'fdsBtn_engine', name: '', x: 44, y: 16, w: 44, h: 45, data: S => ({ on: S.sw.fdsBtn === 'in' ? 1 : 0 }),
    draw(c, d, A) {
      if (!d.on) return;
      c.fillStyle = 'rgb(7,7,8)'; c.beginPath(); c.ellipse(65.4, 38.2, 18, 19.2, 0, 0, 7); c.fill(); A.put('fds', { sx: .88, sy: .88, dy: -1 });
      c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(65.4, 37.2, 16, 17, 0, 0, 7); c.fill();
    } })];

export const gauges = [rpm, egt, hyd, fuelG, warnL, leftL, fuelL, oilLt, screen, dots, gyro, radLow, radBeam, da200, tasM, volt, clock, ...others];
