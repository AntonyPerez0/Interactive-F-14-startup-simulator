/* ============================================================
   A-10C II · INSTRUMENTS · THE HUD AND WHAT STANDS ROUND IT
   The glass, the angle of attack indexer and the accelerometer at the left bow, the
   compass at the right one, and the tops of the dials and screens under the glareshield.

   The photo was taken in the air during a lamp test. tools/photos/a10c2/hud-clean.jpg is the same view
   with everything that lights or turns taken off it. What is outside is painted, and turns with the jet. The unlit MASTER CAUTION, and the
   letters a needle was hiding on the climb dial, are from other pictures as well.
   Lamps are the photo's own words, laid back when they are lit. Angles are clockwise from the top of the picture.
   ============================================================ */
import { art } from './hud.art.js';
import { needle } from '../../kit/needles.js';
import { angleOf } from '../../kit/dials.js';
import { VM, adiOn, lampTest } from '../systems.js';
import { indexer, frontLts, captions, rwrScope, cmsc, mfcd, CMSC } from './glass.js';
import { camOf, combiner, windows } from './combiner.js';

const VIEW = 'hud', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };

/* ---------------- lamps ----------------
   the record from glass.js, but the words are cut out of the photo: `names` in the order of its items */
const cutouts = (g, face, names) => ({ ...g, art, draw(c, d, A) { A.face(face); names.forEach((n, i) => { if (d.on[i] === '1') A.put(n); }); } });

/* ---------------- the accelerometer ----------------
   Three hands on one post. The long one is now; the other two stay at the most and the least there has been, and
   start at 1. Nothing in the state remembers that, so it is remembered here, for as long as it is the same flight. */
const G = [[-5, 131.5], [-4, 152], [-3, 174.5], [-2, 198], [-1, 222.5], [0, 247], [1, 270], [2, 291], [3, 312], [4, 333], [5, 355.5], [6, 379], [7, 403.5], [8, 427.5], [9, 450], [10, 471]];
const most = new WeakMap();
export const limits = S => {
  let m = most.get(S);
  if (!m || S.t < m.t) most.set(S, m = { hi: 1, lo: 1 });
  m.t = S.t; m.hi = Math.max(m.hi, S.air.g); m.lo = Math.min(m.lo, S.air.g);
  return m;
};
const accel = needle({
  id: 'accel', view: VIEW, name: 'ACCELEROMETER', art, x: 224, y: 60, w: 162, h: 158, face: 'accel',
  hands: [
    { put: 'gL', home: 303.3, scale: G, value: S => limits(S).lo },
    { put: 'gL', home: 303.3, scale: G, value: S => limits(S).hi },
    { put: 'gN', home: 254.4, scale: G, value: S => S.air.g },
  ],
  read: S => S.air.g.toFixed(1) + ' g',
});

/* ---------------- the standby compass ----------------
   A drum behind the line, seen from its left. X is where a heading `a` degrees round from the line stands:
   fitted to sixteen ticks of the photo, which was taken at 281, to seven tenths of a pixel. */
const X = a => { const t = (20.83 - a) * RAD; return 1125.06 + 68.24 * Math.sin(t) / (1 - .0532 * Math.cos(t)); };
const NAMES = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'], CELLS = '0123456789NESW';
const along = (P, x) => { for (let i = 1; i < P.length; i++) if (x < P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * clamp((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1); return 0; };
const dim = x => along([[1170, 1], [1181, .84], [1187, .4], [1193, 0]], x), dimTick = x => along([[1172, 1], [1187, .75], [1191, .25], [1195, 0]], x);           // it goes into the dark at the right
const SOFT = [[-.42, -.3], [.42, -.3], [-.42, .3], [.42, .3]];                  // four thin copies: as soft as the photo
const compass = {
  id: 'stbyCompass', view: VIEW, kind: 'inst', name: 'STANDBY COMPASS', x: 1105, y: 98, w: 98, h: 73, art,
  data: S => ({ h: r1(S.air.hdg) }), smooth: { h: 3 },
  draw(c, d, A) {
    A.face('card');
    c.save();
    c.beginPath(); c.roundRect(1108.4, 101, 91, 66, 8); c.clip();
    c.globalCompositeOperation = 'lighter';
    const from = Math.ceil((d.h - 66) / 5) * 5;
    for (let q = from; q < d.h + 37; q += 5) {
      const a = q - d.h, n = ((q % 360) + 360) % 360, big = n % 30 === 0, mid = n % 10 === 0, half = big ? 1.7 : mid ? 1.05 : .8;
      const l = X(a + half), r = X(a - half), top = big ? 143.6 : mid ? 145.4 : 147.8, foot = 152.4 + .5 * Math.cos((a - 5) * 2 * RAD);
      c.globalAlpha = dimTick((l + r) / 2) / 4; c.fillStyle = 'rgb(150,154,153)';
      for (const [i, j] of SOFT) c.fillRect(l + i, top + j, r - l, foot - top);
      if (!big) continue;
      const s = NAMES[n / 30];
      [...s].forEach((ch, k) => {
        const m = a - (k - (s.length - 1) / 2) * 8.1, x0 = X(m + 6), x1 = X(m - 6);
        if (x1 < 1106 || x1 - x0 < 1) return;
        c.globalAlpha = dim((x0 + x1) / 2) / 4;
        for (const [i, j] of SOFT) A.drum('digits', CELLS.indexOf(ch), [x0 + i, 122.9 + j, x1 - x0, 20], CELLS.length);
      });
    }
    c.restore();
    A.put('lubber');
  },
  read: S => String(Math.round((S.air.hdg % 360 + 360) % 360)).padStart(3, '0'),
};

/* ---------------- refuelling lights, under the compass ---------------- only the lamp test ever lights them */
const refuel = cutouts(captions({
  id: 'refuelLts', view: VIEW, name: 'REFUELING LIGHTS', deco: true,
  items: [['READY', 1115.5, 249.5], ['LATCHED', 1115.5, 277], ['DISCONNECT', 1115.5, 303.5]].map(([words, x, y]) => ({ lamp: lampTest, words, at: [x, y], w: 48, h: 22 })),
}), 'refuel', ['lReady', 'lLatched', 'lDisconnect']);

/* ---------------- climb ---------------- thousands of feet a minute; the scale is crowded at 6 and open at 0 */
const VS = [[-6, 93.2], [-5, 115], [-4.5, 126], [-4, 137.3], [-3.5, 148], [-3, 158.7], [-2.5, 171.2], [-2, 183.3], [-1.5, 200], [-1, 216], [-.9, 220.5], [-.8, 225], [-.7, 229.7], [-.6, 234.2], [-.5, 239.2], [-.4, 244],
  [-.3, 248.7], [-.2, 253.4], [-.1, 258.3], [0, 263.4], [.5, 289.3], [1, 316], [1.5, 334.3], [2, 352], [2.5, 364], [3, 376], [3.5, 385.3], [4, 394.3], [4.5, 403.4], [5, 413], [5.5, 422.6], [6, 432.4]];
const vvi = needle({
  id: 'vvi_hud', view: VIEW, name: 'VERTICAL VELOCITY', deco: true, art, x: 1022, y: 814, w: 206, h: 212, face: 'vvi',
  hands: [{ put: 'vviN', home: 302.5, scale: VS, value: S => S.air.vs / 1000 }],
  read: S => S.air.vs.toFixed(0) + ' ft/min',
});

/* ---------------- the altimeter ----------------
   Only its top is in the picture: the tip of the needle comes by from 850 to 200. In the photo it is below the
   edge, so it is drawn, with the shape and the place it has in another picture of the panel laid over this one. */
const ALT = [[0, -2.4], [100, 28.7], [250, 88], [500, 177], [750, 268], [900, 322], [1000, 357.6]], POST = [1119.5, 1136.5];
const alt = {
  id: 'alt_hud', view: VIEW, kind: 'inst', deco: true, name: 'ALTIMETER', x: 1020, y: 1042, w: 200, h: 38, art,
  data: S => ({ a: Math.round(S.air.alt) }), smooth: { a: 6 },
  draw(c, d) {
    c.beginPath(); c.arc(POST[0] + 1, POST[1] + 1.5, 91, 0, 7); c.clip();
    c.translate(...POST); c.rotate(angleOf(ALT, ((d.a % 1000) + 1000) % 1000) * RAD);
    c.fillStyle = c.strokeStyle = '#dcdcd4'; c.lineJoin = 'round';
    path(c, [[0, -80], [-2.6, -72], [-3.5, -62], [-2.6, -52], [-1, -44], [-1, -18], [1, -18], [1, -44], [2.6, -52], [3.5, -62], [2.6, -72]]); c.closePath(); c.fill();
    c.globalAlpha = .4; c.lineWidth = .9; c.stroke();
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft',
};

/* ---------------- the attitude director indicator ----------------
   Its top third. The ball rolls and pitches, the pointer over CLIMB rolls with it, and the mark on the case stays.
   The yellow bar of the photo is out of sight: nothing drives it. FLAT is how a flat drawing of the ball lies
   in this photo, ten degrees of pitch to TEN units, with the horizon at its middle. */
const MID = [833, 1135], FLAT = [.985, -.172, .115, .993], TEN = 27.2, INK = '#2f3735';
const RIM = [[719.5, 1082], [724.4, 1071], [728.2, 1064], [732.4, 1057.4], [736.8, 1050.9], [741.2, 1044.8], [746.9, 1039.3], [752.4, 1034], [758.3, 1029.1], [764, 1024.3], [770.9, 1020], [783, 1012.5], [796, 1006.8], [808, 1003.2], [819.6, 1000.9], [831, 999.6],
  [843, 999.8], [856, 1001.6], [872.8, 1006.4], [880.3, 1008.6], [887.3, 1012.3], [894, 1016.5], [901, 1020.4], [907, 1025.5], [912.7, 1031], [918, 1036.9], [922.9, 1043.2], [927, 1050], [930.5, 1057], [933.5, 1064.3], [936.4, 1071.6], [939.6, 1082]];
/* the letters of the ball, strokes of an even width: around 0, 0, and 19 high */
const LETTER = {
  C: c => { c.beginPath(); c.ellipse(0, 0, 5.4, 7.2, 0, 50 * RAD, 310 * RAD); c.stroke(); },
  L: c => { path(c, [[-3.6, -7.2], [-3.6, 7.2], [4.2, 7.2]]); c.stroke(); },
  I: c => { path(c, [[0, -7.2], [0, 7.2]]); c.stroke(); },
  M: c => { path(c, [[-5, 7], [-5, -7], [0, 3], [5, -7], [5, 7]]); c.stroke(); },
  B: c => { path(c, [[-4, 7], [-4, -7], [.6, -7]]); c.arc(.6, -3.6, 3.4, -90 * RAD, 90 * RAD); c.lineTo(-4, -.2); c.moveTo(.6, -.2); c.arc(1, 3.4, 3.6, -90 * RAD, 90 * RAD); c.lineTo(-4, 7); c.stroke(); },
  3: c => { path(c, [[-5, -8.8], [4.6, -8.8], [-.6, -2.4]]); c.arc(-.4, 3.2, 5.6, -80 * RAD, 145 * RAD); c.stroke(); },
  6: c => { path(c, [[2.6, -9], [-3.8, .6]]); c.stroke(); c.beginPath(); c.arc(0, 3.6, 5.2, 0, 7); c.stroke(); },
  0: c => { c.beginPath(); c.ellipse(0, 0, 4.9, 9, 0, 0, 7); c.stroke(); },
};
const letter = (c, ch, x, y) => { c.save(); c.translate(x, y); LETTER[ch](c); c.restore(); };
const adi = {
  id: 'adi_hud', view: VIEW, kind: 'inst', deco: true, name: 'ATTITUDE DIRECTOR INDICATOR (ADI)', x: 712, y: 980, w: 236, h: 100, art,
  data: S => adiOn(S) ? { p: r1(S.air.pitch), b: r1(S.air.bank) } : { p: 0, b: 0 }, smooth: { p: 5, b: 5 },
  draw(c, d, A) {
    A.face('ball');
    c.save();
    path(c, RIM); c.closePath(); c.clip();
    c.save();
    c.translate(...MID); c.transform(...FLAT, 0, 0); c.rotate(-d.b * RAD); c.translate(0, d.p / 10 * TEN);
    c.fillStyle = '#30302e'; c.fillRect(-300, 0, 600, 400);                      // the ground
    c.strokeStyle = c.fillStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = .93;
    for (let i = 1; i <= 7; i++) {
      const y = -i * TEN;
      c.lineWidth = 2.5; c.lineCap = 'butt'; path(c, [[-11.6, y], [11.6, y]]); c.stroke(); c.lineCap = 'round';
      if (i !== 5) { c.beginPath(); c.arc(0, y + TEN / 2, 1.5, 0, 7); c.fill(); }
      c.lineWidth = 2.15;
      if (i === 3 || i === 6) { letter(c, i, -21.8, y); letter(c, 0, 21.8, y); }
      if (i === 4) [['C', -34], ['L', -23], ['I', -13.6], ['M', 15.4], ['B', 29.2]].forEach(([ch, x]) => letter(c, ch, x, y - 13.6));
    }
    c.restore();
    c.restore();
    A.put('tri', { rot: -d.b });
  },
  read: S => adiOn(S) ? `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank` : 'OFF flag',
};

/* ---------------- countermeasures ----------------
   In this light its letters are duller than where the others were measured, so what is lit is taken down
   a little, inside the glass only: on nothing at all a multiplied colour would show as itself. They are a little lower than the window lets them be, too: each window squeezed to .9 of its
   height and down a pixel, and the last one leans a little less at its right end */
const lower = ([a, b, l, r], i) => { const by = i === 2 ? 1.5 : 1, end = i === 2 ? 1.8 : 0, q = (p, o, k, more) => [p[0] + (o[0] - p[0]) * k - end * (more ? 1 : 0), p[1] + (o[1] - p[1]) * k + by + (more ? end : 0)]; return [q(a, l, .05), q(b, r, .05, 1), q(l, a, .05), q(r, b, .05, 1)]; };
const WINDOWS = CMSC.hud.windows.map(lower);
const letters = cmsc({ id: 'cmsc_hud', view: VIEW, deco: true, art, glass: 'rgba(0,0,0,0)', windows: WINDOWS });
const words = { ...letters, draw(c, d, A) {
  A.face('cmsc');
  if (!d.on) return;
  c.save(); c.shadowColor = 'rgba(120,190,40,.55)'; c.shadowBlur = 2; letters.draw(c, d, A); c.restore();
  c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(172,212,178)';
  WINDOWS.forEach(([a, b, l, q], i) => { path(c, [[a[0] + 1.4, a[1] + 1.2], [b[0] - 1.4, b[1] + 1.2], [q[0] - 1.4, q[1] - (i === 2 ? 2.1 : 1.2)], [l[0] + 1.4, l[1] - 1.2]]); c.closePath(); c.fill(); });
} };

/* ---------------- the radar warning scope ---------------- its four marks are the photo's own; what it hears is drawn */
const ears = rwrScope({ id: 'rwr_hud', view: VIEW, deco: true, face: 'rwr', art });
const scope = { ...ears, draw(c, d, A) { ears.draw(c, d, A); if (d.on) A.put('marks'); } };

/* ---------------- the two screens ---------------- their real glass, shadow and all, shows behind whatever is on them */
const CLEAR = [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']];
const screen = (side, face) => mfcd({ id: `mfcd${side}_hud`, view: VIEW, side, deco: true, face, art, glass: CLEAR });

/* ---------------- the HUD, and what is behind it ----------------
   The eye of this photo is far to the right of the glass, and the left half of the HUD is off it in there. So it stands nearer the
   middle here, and as much smaller as it takes to get both columns on, and what is outside goes with it: the ladder still lies on
   the horizon. The photo leans three degrees. For the fight there is the view from close by, sight.js. */
const EYE = { x: 680, y: 192, k: .82, lean: -3 };
const GLASS = [[484, 110], [921, 109], [900, 260], [866, 480], [848, 543], [796, 545], [793, 512], [783, 498], [766, 491], [738, 490], [716, 497], [705, 512], [703, 551], [518, 563], [500, 330]];

export const gauges = [
  windows({ id: 'outside', view: VIEW, art, cam: camOf(EYE), gun: { from: [0, -6], vm: VM, cloud: [9.6, 21] }, glass: [{ poly: [[476, 102], [930, 102], [900, 280], [862, 470], [838, 560], [510, 575], [494, 330]], fill: (c, d) => d.land ? 'rgba(20,20,20,.08)' : 'rgba(38,46,86,.10)' }] }),
  combiner({ id: 'hudG', view: VIEW, name: 'HEAD-UP DISPLAY (HUD)', eye: EYE, edge: GLASS }),
  cutouts(indexer({ id: 'indexer', view: VIEW, name: 'ANGLE OF ATTACK INDEXER' }), 'index', ['aoaSlow', 'aoaOn', 'aoaFast']),
  cutouts(frontLts({ id: 'frontLts', view: VIEW, name: 'LIGHTS UNDER THE FIRE HANDLES' }), 'lts', ['gunReady', 'steerLt', 'marker', 'canopyUnl']),
  accel, compass, refuel,
  scope,
  words, vvi, alt, adi, screen('L', 'mfcdL'), screen('R', 'mfcdR'),
];
