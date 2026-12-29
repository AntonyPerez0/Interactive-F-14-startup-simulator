/* ============================================================
   A-10C II · INSTRUMENTS · THE HUD FROM CLOSE BY
   For the fight. The picture is from page 252 of the guide, where the eye is behind the middle of the glass, so that all of the HUD shows:
   tools/instruments/a10c2/sight-photo.py says what was taken off it. Its gun cross stood at 965, 253, and the bars of its ladder, five
   degrees apart, 190 pixels from one to the next.
   What is outside is painted, and turns with the jet. The accelerometer and the compass are the ones of hud.js, seen from nearer.
   ============================================================ */
import { art } from './sight.art.js';
import { needle } from '../../kit/needles.js';
import { VM } from '../systems.js';
import { AMBER, captions, indexer } from './glass.js';
import { camOf, combiner, windows } from './combiner.js';
import { limits } from './hud.js';

const VIEW = 'sight', RAD = Math.PI / 180;
const EYE = { x: 965.1, y: 252.8, k: 1.2766 };
/* the glass, with the camera that stands before it */
const GLASS = [[595, 116], [1327, 116], [1206, 902], [1003, 903], [1003, 896], [1018, 880], [1021, 806], [1017, 778], [1005, 755], [988, 742], [965, 737], [941, 741], [921, 756], [911, 782], [908, 806], [910, 880], [926, 896], [926, 904], [726, 904]];

/* ---------------- the accelerometer ---------------- the scale of hud.js, laid over this dial by its figures */
const G = [[-5, 133.4], [-4, 153.7], [-3, 175.2], [-2, 197.4], [-1, 221.1], [0, 245.9], [1, 270], [2, 292.2], [3, 313.9], [4, 334.7], [5, 356.2], [6, 378.4], [7, 402.1], [8, 426.4], [9, 450], [10, 472.2]];
const accel = needle({
  id: 'accel_sight', view: VIEW, name: 'ACCELEROMETER', deco: true, art, x: 84, y: 8, w: 236, h: 252,
  hands: [
    { put: 'gL', home: 246.6, scale: G, value: S => limits(S).lo },
    { put: 'gL', home: 246.6, scale: G, value: S => limits(S).hi },
    { put: 'gN', home: 260, scale: G, value: S => S.air.g },
  ],
  read: S => S.air.g.toFixed(1) + ' g',
});

/* ---------------- the standby compass ----------------
   A drum behind the line. X is where a heading `a` degrees round from the line stands: fitted to fourteen ticks of the picture,
   which was taken at 213, to two pixels. The figures are as tall as they are there, and as wide as the drum lets them be. */
const X = a => { const t = (26.18 - a) * RAD; return 1638 + 150.6 * Math.sin(t) / (1 + .0633 * Math.cos(t)); };
const NAMES = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'], CELLS = '0123456789NESW';
const compass = {
  id: 'stbyCompass_sight', view: VIEW, kind: 'inst', deco: true, name: 'STANDBY COMPASS', x: 1608, y: 64, w: 194, h: 142, art,
  data: S => ({ h: Math.round(S.air.hdg * 10) / 10 }), smooth: { h: 3 },
  draw(c, d, A) {
    A.face('card');
    c.save(); c.beginPath(); [[1617, 103], [1779, 103], [1789, 165], [1615, 165]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.clip();
    c.fillStyle = 'rgb(148,152,152)';
    for (let q = Math.ceil((d.h - 60) / 5) * 5; q < d.h + 42; q += 5) {
      const a = q - d.h, n = ((q % 360) + 360) % 360, big = n % 30 === 0, mid = n % 10 === 0, half = big ? 1.35 : mid ? .8 : .7, l = X(a + half), r = X(a - half);
      c.globalAlpha = .82 + .18 * Math.min(1, (l - 1617) / 90); c.fillRect(l, big ? 143.5 : mid ? 147 : 152, Math.max(1, r - l), 160 - (big ? 143.5 : mid ? 147 : 152));
      if (!big) continue;
      const s = NAMES[n / 30]; c.globalCompositeOperation = 'lighter';
      [...s].forEach((ch, k) => { const m = a - (k - (s.length - 1) / 2) * 7.6, u = X(m + 5.6), v = X(m - 5.6); if (v - u > 1) A.drum('digits', CELLS.indexOf(ch), [u, 109, v - u, 32], CELLS.length); });
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
    A.put('lubber');
  },
  read: S => String(Math.round((S.air.hdg % 360 + 360) % 360)).padStart(3, '0'),
};

export const gauges = [
  windows({ id: 'outsideS', view: VIEW, art, cam: camOf(EYE), gun: { from: [0, -6], vm: VM, cloud: [9.6, 21] },
    glass: [{ poly: [[588, 108], [1334, 108], [1208, 912], [722, 912]], fill: (c, d) => d.land ? 'rgba(20,20,20,.1)' : 'rgba(30,40,74,.24)' }] }),       // over the ground the glass is only a little darker, and has no colour: page 280. The smoke of the gun: page 449
  combiner({ id: 'hudS', view: VIEW, name: 'HEAD-UP DISPLAY (HUD)', eye: EYE, edge: GLASS }),
  indexer({ id: 'indexer_sight', view: VIEW, name: 'ANGLE OF ATTACK INDEXER', deco: true }),
  accel,
  compass,
  captions({ id: 'master_sight', view: VIEW, name: 'MASTER CAUTION', deco: true, items: [{ lamp: 'masterCaution', words: 'MASTER|CAUTION', at: [1138, 958], w: 138, h: 62, ink: AMBER }] }),
];
