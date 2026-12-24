/* ============================================================
   F-15E · INSTRUMENTS · THE MAIN PANEL
   The right MPD and the MPCD, airspeed, the standby ball, altimeter, angle of attack,
   climb, the three hydraulic gauges, and the lights round them. To look right only: the left MPD,
   the upfront control, the engine monitor, fuel, cabin altitude and master arm, which
   are worked or read in other pictures.

   The faces behind the needles are real: two photos of the same panel on the ground, with the
   needles elsewhere, were laid over this one, and so was the glass of the displays. `marks` are
   the middles of the printed marks in photo pixels, measured one by one; a needle points from
   where it turns, `c`, at the mark.
   ============================================================ */
import { art } from './front.art.js';
import * as glass from './glass.js';
import { needle } from '../../kit/needles.js';
import * as own from '../systems.js';

const view = 'front', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P); c.fill(); };
/* the angle from the middle to each mark, running on past 360 */
const angle = ([x, y], [cx, cy]) => Math.atan2(x - cx, cy - y) / RAD;
const scaleOf = (c, marks) => { let last = null; return marks.map(([v, x, y]) => { let a = angle([x, y], c); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); };
const dial = (id, name, [x, y, w, h], c, marks, tip, value, more = {}) => needle({ id, view, name, x, y, w, h, art, face: id, hands: [{ put: id, home: angle(tip, c), scale: scaleOf(c, marks), value }], ...more });

/* ---------------- figures and letters as they are painted ---------------- on a grid 4 wide and 6 high; x, y is the middle */
const PEN = {
  0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); }, 1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(1.6, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); c.moveTo(2.7, 2.9); c.lineTo(2.7, 6); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(2.7, 0); c.lineTo(.6, 3); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); },
  7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); }, 8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.4, 3); c.lineTo(1.3, 6); },
  C: c => { c.moveTo(4.1, 1.1); c.bezierCurveTo(2.6, -1, 0, -.2, 0, 3); c.bezierCurveTo(0, 6.2, 2.6, 7, 4.1, 4.9); }, L: c => { c.moveTo(.4, 0); c.lineTo(.4, 6); c.lineTo(3.8, 6); }, I: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, M: c => { c.moveTo(-.4, 6); c.lineTo(-.2, 0); c.lineTo(2, 3.8); c.lineTo(4.2, 0); c.lineTo(4.4, 6); },
  B: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(2, 6); c.bezierCurveTo(4.6, 6, 4.6, 2.9, 2, 2.9); c.lineTo(.2, 2.9); c.moveTo(.2, 0); c.lineTo(1.8, 0); c.bezierCurveTo(4.2, 0, 4.2, 2.9, 1.8, 2.9); }, D: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(1.6, 6); c.bezierCurveTo(4.9, 6, 4.9, 0, 1.6, 0); c.closePath(); },
  V: c => { c.moveTo(0, 0); c.lineTo(2, 6); c.lineTo(4, 0); }, E: c => { c.moveTo(3.8, 0); c.lineTo(.3, 0); c.lineTo(.3, 6); c.lineTo(3.8, 6); c.moveTo(.3, 2.9); c.lineTo(3.4, 2.9); },
};
function print(c, s, x, y, h, w, ink, thick) {
  c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round';
  [...s].forEach((ch, i) => { c.save(); c.translate(x + (i - (s.length - 1) / 2) * w * 1.42 - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); PEN[ch](c); c.restore(); c.save(); c.globalAlpha *= .3; c.lineWidth = thick * 1.7; c.stroke(); c.restore(); c.lineWidth = thick; c.stroke(); });
}

/* ---------------- needles ---------------- */
const asi = dial('asi', 'STANDBY AIRSPEED', [282, 690, 98, 98], [333.2, 740.6],
  [[0, 330.2, 689.6], [60, 343.9, 692.7], [68, 355.9, 698], [76, 365.7, 705.1], [84, 373.9, 714.3], [92, 379.4, 725.1], [100, 382, 734.9], [110, 383.1, 744.4], [120, 381.6, 755.3], [130, 378.7, 763.9], [140, 372, 772.3], [150, 365.9, 778.9], [160, 357, 783.7], [170, 347.7, 785.6], [180, 337.6, 786.6], [190, 326.7, 785.6],
    [200, 317, 783.1], [250, 303.4, 775.6], [300, 293, 764.1], [350, 286.7, 752.6], [400, 284, 739.6], [450, 282.7, 732], [500, 284.4, 724.9], [550, 286, 718.1], [600, 289.1, 712.3], [650, 293.1, 706.3], [700, 298.1, 701], [750, 303.1, 696.3], [800, 311, 693.9]],
  [316.2, 785], S => S.air.ias, { unit: 'kt' });
const aoaG = { ...dial('aoa', 'ANGLE OF ATTACK', [293, 832, 97, 92], [342.4, 876.8], [[0, 294.7, 884.9], [10, 341.6, 922], [20, 390.4, 893.9], [30, 374, 841], [40, 315.1, 833.7]], [304.6, 902], own.aoa, { unit: 'units', dp: 1 }), id: 'aoaG' };
const vvi = dial('vvi', 'VERTICAL SPEED', [439, 827, 100, 98], [489.4, 875.4],
  [[-6000, 537, 882.3], [-5500, 539.1, 888], [-5000, 534.6, 891.7], [-4500, 533.9, 899.4], [-4000, 527.3, 903.3], [-3500, 523.9, 911], [-3000, 515.3, 913.3], [-2500, 506.6, 919.7], [-2000, 495.3, 919], [-1500, 480.3, 920], [-1000, 468.7, 912.6], [-900, 463.7, 912.4], [-800, 460.6, 909.7], [-700, 457.4, 907.1], [-600, 454.3, 904.7], [-500, 453.7, 900], [-400, 447.7, 896.6], [-300, 445.1, 891.4], [-200, 443.4, 885.9], [-100, 441.7, 880.4],
    [0, 441.3, 874.7], [100, 441.4, 869], [200, 442, 863.9], [300, 443.1, 858.1], [400, 445.9, 852.9], [500, 450.9, 849.3], [600, 450.7, 844.7], [700, 453.1, 841.7], [800, 456.3, 839], [900, 459.4, 836.7], [1000, 464.4, 836.4], [1500, 475.3, 828.9], [2000, 490.6, 830], [2500, 501.9, 829.6], [3000, 511.3, 836.1], [3500, 519.7, 838], [4000, 523.9, 845.7], [4500, 531.6, 849.7], [5000, 532.9, 857.4], [5500, 537.7, 861.4], [6000, 537, 866.9]],
  [463.8, 907.2], S => clamp(S.air.vs, -6000, 6000), { unit: 'ft/min', read: S => S.air.vs.toFixed(0).replace(/^-0$/, '0') + ' ft/min' });
const cabin = dial('cabin', 'CABIN PRESSURE ALTITUDE', [1204, 845, 100, 94], [1253.8, 895.2], [[0, 1252.4, 938.7], [5, 1228, 934.1], [10, 1211.7, 915.9], [15, 1203.9, 893.3], [20, 1212.9, 870.6], [25, 1230.3, 852.7], [30, 1255.3, 849], [35, 1280.3, 852.6], [40, 1297, 870.1], [45, 1304.1, 893.3], [50, 1294.9, 915.9]], [1220.2, 921], S => own.cabinAlt(S) / 1000, { deco: true, unit: 'thousand ft', dp: 1 });
const press = (id, name, [x, y], marks, value) => dial(id, name, [x - 29, y - 31, 58, 60], [x, y], marks, [x - 2.4, y - 31], value, { unit: 'psi' });
const hyd = [
  { ...press('util', 'UTIL HYDRAULIC PRESSURE', [1795.7, 454], [[0, 1817.5, 461.5], [.5, 1805, 475], [1, 1787.5, 476], [1.5, 1774, 469], [2, 1772, 453.5], [2.5, 1778, 437], [3, 1793.4, 423], [3.5, 1808.5, 431.5], [4, 1821, 445.5]], S => own.psi(S, S.util) / 1000), id: 'hydUtil' },
  { ...press('pc1', 'PC1 HYDRAULIC PRESSURE', [1742, 558.8], [[0, 1763, 565.5], [.5, 1751.5, 578.5], [1, 1734.5, 580], [1.5, 1721, 573.5], [2, 1718, 557.5], [2.5, 1725, 541.8], [3, 1739.6, 528], [3.5, 1754.5, 536], [4, 1767.5, 550.5]], S => own.psi(S, S.hyd.pc1) / 1000), id: 'hydPc1' },
  { ...press('pc2', 'PC2 HYDRAULIC PRESSURE', [1828.8, 558.8], [[0, 1849.5, 565.5], [.5, 1838.5, 578.5], [1, 1821, 580], [1.5, 1807.5, 573.5], [2, 1804.5, 557.5], [2.5, 1812, 541.8], [3, 1826.4, 528], [3.5, 1841.5, 536], [4, 1854, 550.5]], S => own.psi(S, S.hyd.pc2) / 1000), id: 'hydPc2' },
].map((g, i) => ({ ...g, read: S => own.psi(S, [S.util, S.hyd.pc1, S.hyd.pc2][i]).toFixed(0) + ' psi' }));

/* ---------------- the standby ball ----------------
   A ball 45.6 pixels in radius that turns 2.1 degrees for each one of pitch, seen from 15 above: fitted to the lines in this photo
   and in one on the ground. `up` is how far a line stands above where the horizon is in level flight */
const BALL = { x: 473.6, y: 742.3, r: 45.6, from: 15, gear: 2.1 };
const WINDOW = [[432.6, 742], [432.6, 728], [435.9, 718.6], [441, 711.8], [447.7, 706.9], [456.8, 703.6], [466, 702.4], [476, 702.3], [486.2, 703.9], [496.4, 707.8], [504.5, 713.6], [510.5, 721.2], [514, 730], [515.1, 742], [514.6, 752.8], [511.4, 762.6], [508.4, 768.2], [503, 769], [477, 770.2], [452, 770.9], [447, 770.6], [441.2, 764.6], [435.2, 754.2]];
const round = (c, P) => { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = P.length; c.beginPath(); c.moveTo(...m(P[n - 1], P[0])); P.forEach((p, i) => c.quadraticCurveTo(...p, ...m(p, P[(i + 1) % n]))); c.closePath(); };
const SKY = 'rgb(140,147,154)', LINE = ['rgb(118,124,126)', 'rgb(72,78,83)'];
const sai = { id: 'sai', view, kind: 'inst', name: 'STANDBY ATTITUDE INDICATOR', x: 414, y: 700, w: 104, h: 84, art,
  data: S => own.saiOn(S) ? { on: 1, pitch: r1(clamp(S.air.pitch, -85, 85)), bank: r1(S.air.bank) } : { on: 0, pitch: 0, bank: 0 }, smooth: { pitch: 5, bank: 5 },
  draw(c, d, A) {
    A.face('sai');
    const at = lat => { const a = BALL.from - (lat - d.pitch) * BALL.gear; return { y: BALL.y + BALL.r * (Math.sin(a * RAD) - Math.sin(BALL.from * RAD)), k: Math.cos(a * RAD), a }; };
    const h = at(0), edge = h.a <= -88 ? -99 : h.a >= 88 ? 99 : h.y - BALL.y;
    c.save(); round(c, WINDOW); c.clip();
    c.save(); c.translate(BALL.x, BALL.y); c.rotate(-d.bank * RAD);
    c.fillStyle = SKY; c.fillRect(-99, -120, 198, 121 + edge);                  // only down to the horizon: under the dark half it would shine through along the rim
    let g = c.createLinearGradient(0, edge, 0, edge + 44); g.addColorStop(0, 'rgb(25,29,33)'); g.addColorStop(.6, 'rgb(17,21,24)'); g.addColorStop(1, 'rgb(13,17,20)');
    c.fillStyle = g; c.fillRect(-99, edge, 198, 220);
    if (Math.abs(edge) < 60) { c.fillStyle = 'rgb(221,225,228)'; for (let i = -4; i < 5; i++) c.fillRect(i * 15.65 + 3.4, edge - .1, 9.1, 3 * Math.max(.3, h.k)); }
    for (let lat = -80; lat <= 80; lat += 5) {
      if (!lat) continue; const p = at(lat), Y = p.y - BALL.y; if (p.k < .22 || Math.abs(p.a) > 90) continue;
      const ink = LINE[lat > 0 ? 1 : 0], n = Math.abs(lat), wide = n % 10 === 5 || n === 30 || n === 60 ? 5.6 : 31, t = Math.max(.5, 1.1 * p.k);
      c.globalAlpha = Math.min(1, p.k * 1.5); c.fillStyle = ink; c.fillRect(-wide, Y - t / 2, wide * 2, t);
      if (n === 15) { c.save(); c.translate(0, Y); c.scale(1, p.k); print(c, lat > 0 ? 'CLI' : 'DI', lat > 0 ? -12.8 : -11.2, 0, 7.2, 3.4, ink, .72); print(c, lat > 0 ? 'MB' : 'VE', 13, 0, 7.2, 3.6, ink, .72); c.restore(); }
      if (n === 30 || n === 60) { c.save(); c.translate(0, Y); c.scale(1, p.k); print(c, String(n / 10), -10, 0, 11, 6.2, ink, .9); print(c, '0', 10.4, 0, 11, 6, ink, .9); c.restore(); c.fillRect(-31, Y - t / 2, 10, t); c.fillRect(21, Y - t / 2, 9.4, t); }
    }
    c.restore();
    /* the little aeroplane's dark parts, and the shadow at the edge of the window */
    c.strokeStyle = 'rgb(29,33,35)'; c.lineWidth = 2.6; c.lineCap = 'butt'; c.beginPath(); c.moveTo(460, 742.9); c.lineTo(470.6, 742.6); c.moveTo(476.6, 742.6); c.lineTo(486.4, 742.9); c.stroke();
    c.lineWidth = 1.4; c.beginPath(); c.moveTo(460.4, 744.4); c.bezierCurveTo(463, 755.4, 484.4, 755.4, 486.6, 744.4); c.moveTo(504.4, 744.4); c.bezierCurveTo(506, 749.6, 510, 750.6, 516, 750.9); c.stroke();
    g = c.createLinearGradient(0, 757, 0, 771); g.addColorStop(0, 'rgba(10,13,15,0)'); g.addColorStop(1, 'rgba(10,13,15,.6)'); c.fillStyle = g; c.fillRect(430, 755, 90, 20);
    round(c, WINDOW); c.strokeStyle = 'rgba(12,14,16,.22)'; c.lineWidth = 1.5; c.stroke();
    c.restore();
    c.fillStyle = 'rgb(219,223,224)'; c.fillRect(440.6, 741.2, 19.4, 3.3); c.fillRect(486.2, 741.1, 18.8, 3.2);
    c.beginPath(); c.arc(473.5, 742.9, 2.1, 0, 7); c.fill();
    /* the pointer on the ring goes round with the ball */
    c.save(); c.translate(BALL.x, BALL.y); c.rotate(-d.bank * RAD); c.translate(-BALL.x, -BALL.y); area(c, 'rgb(205,207,206)', [472.6, 773.4], [480, 773.4], [477, 781], [475.8, 781]); c.restore();
    if (!d.on) A.put('flag');
  },
  read: S => !own.saiOn(S) ? 'OFF flag' : Math.abs(S.air.pitch).toFixed(0) + '\u00b0 nose ' + (S.air.pitch < 0 ? 'down' : 'up') + ', ' + Math.abs(S.air.bank).toFixed(0) + '\u00b0 ' + (S.air.bank < 0 ? 'left' : 'right') + ' bank' };

/* ---------------- the altimeter ---------------- once round for a thousand feet. The tens and ones are painted, the other three are wheels */
const ALTC = [632.6, 740], ALTS = scaleOf(ALTC, [[0, 631.3, 689.9], [100, 661.6, 700.1], [200, 680.9, 724.1], [300, 681.9, 754.1], [400, 664, 778.4], [500, 635, 787.6], [600, 605.1, 778.4], [700, 585.9, 754.4], [800, 585.1, 724.4], [900, 601.6, 699.4], [1000, 631.3, 689.9]]);
const along = (s, v) => { const i = Math.min(s.length - 2, Math.floor(v / 100)); return s[i][1] + (s[i + 1][1] - s[i][1]) * (v / 100 - i); };
const alt = { id: 'alt', view, kind: 'inst', name: 'STANDBY ALTIMETER', x: 584, y: 692, w: 100, h: 94, art,
  data: S => ({ v: Math.round(clamp(S.air.alt, 0, 99999)), set: own.baro(S) }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt'); if (d.set === '2985') A.put('baro');
    const INK = 'rgb(188,191,191)', step = u => { const q = d.v / u; return Math.floor(q) + clamp((q % 1 - 1) * u / 25 + 1, 0, 1); };       // carried over in the last few feet
    for (const [x, w, u, y, h, back] of [[599.2, 12, 10000, 724.1, 9.6, 'rgb(17,18,20)'], [611.2, 9.8, 1000, 724.6, 9.6, 'rgb(20,23,26)'], [621, 10.6, 100, 723.6, 10.2, 'rgb(23,27,31)']]) {
      const p = step(u), i = Math.floor(p), f = p - i;
      c.save(); c.beginPath(); c.rect(x, 717.6, w, 12.4); c.clip(); c.fillStyle = back; c.fillRect(x, 717, w, 14);
      for (const j of [-1, 0, 1]) {
        const q = ((i + j) % 10 + 10) % 10, Y = y + (j - f) * 13.4, X = x + w / 2 + (u > 9999 ? 1 : 0);
        if (u > 9999 && !q) { c.save(); c.beginPath(); c.rect(x + 2, Y - 5.4, w - 3, 10.8); c.clip(); c.strokeStyle = INK; c.lineWidth = 1.9; c.beginPath(); for (let s = -12; s < 16; s += 4.6) { c.moveTo(x + s, Y - 6); c.lineTo(x + s + 8, Y + 6); } c.stroke(); c.restore(); } else print(c, String(q), X, Y, h, h * .56, INK, 1.25);
      }
      c.restore();
    }
    A.put('alt', { rot: along(ALTS, d.v % 1000) - angle([679.6, 729.2], ALTC) });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft, set ' + own.baro(S).replace(/^(..)/, '$1.') };

/* ---------------- fuel: the pointer, and the white bug set with the BINGO knob ---------------- */
const FUELC = [1679.3, 813.4], FUELS = scaleOf(FUELC, [[0, 1644.1, 833.3], [1, 1637.4, 823.1], [2, 1637.4, 811.4], [3, 1638.4, 799.7], [4, 1645.3, 789.1], [5, 1653.7, 779.3], [6, 1664.3, 774.6], [7, 1674.9, 769.6], [8, 1687.4, 769.6], [9, 1699.6, 771], [10, 1709.4, 779.1], [11, 1717.7, 787.4], [12, 1721, 800.9], [13, 1722.7, 815.4], [14, 1714.4, 830.9]]);
const fuelAt = v => { const i = clamp(Math.floor(v), 0, 13); return FUELS[i][1] + (FUELS[i + 1][1] - FUELS[i][1]) * (clamp(v, 0, 14) - i); };
const fuel = { id: 'fuelN_front', view, kind: 'inst', deco: true, name: 'FUEL QUANTITY', x: 1628, y: 768, w: 160, h: 80, art,
  data: S => ({ v: r1(own.fuelPicture(S).int / 1000), bug: S.sw.bingo === 'set' ? own.BINGO / 1000 : 0 }), smooth: { v: 3, bug: 4 },
  draw(c, d, A) {
    A.face('fuel'); A.put('bug', { rot: fuelAt(d.bug) - fuelAt(0) }); A.put('fuel', { rot: fuelAt(d.v) - angle([1712.4, 808.2], FUELC) });
    if (d.bug) A.put('bingo', { rot: d.bug * 34 });
  },
  read: S => own.fuelPicture(S).int + ' lb internal' };

/* ---------------- master arm ---------------- photographed at SAFE; up, it points almost at you */
const arm = { id: 'masterArm_front', view, kind: 'inst', deco: true, name: 'MASTER ARM', x: 164, y: 844, w: 68, h: 68, art,
  data: S => ({ up: S.sw.masterArm === 'arm' ? 1 : 0 }),
  draw(c, d, A) {
    if (!d.up) return;
    A.face('arm');
    c.save(); c.translate(206, 859.6); c.rotate(200 * RAD); c.scale(.56, .94); c.rotate(-118 * RAD); c.translate(-202.4, -861.6); A.put('lever'); c.restore();
  },
  read: S => S.sw.masterArm === 'arm' ? 'ARM' : 'SAFE' };

/* ---------------- the fuel selector ---------------- photographed at TANK 1. The other positions are the same knob from the
   picture `monitor`, laid into this one by the lettering round it and brought to its light: tools/photos/f15e/front-knob.jpg */
const sel = { id: 'fuelSel_front', view, kind: 'inst', deco: true, name: 'FUEL QUANTITY SELECTOR', x: 1640, y: 914, w: 90, h: 80, art,
  data: S => ({ to: S.sw.fuelSel }),
  draw(c, d, A) {
    if (d.to === 'tank1') return;
    A.face('sel');
    c.save(); c.filter = 'blur(2px)'; c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(1675.6, 951.6, 24, 23.4, 0, 0, 7); c.fill(); c.restore();
    A.put('sel_' + d.to);
  },
  read: S => S.sw.fuelSel };

/* a lit word is painted as the A/A lit in this photo: small, warm, a little below the middle of its cap */
const modes = glass.caps({ art, view, id: 'modeLts', name: 'MASTER MODE LIGHTS', none: 'dark', items: own.MODES.map(([k, w], i) => ({ k, w, q: glass.MODELTS.front[i] })) });
const modeWords = { ...modes, draw(c, d) {
  c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = 'bold 9px Arial, Helvetica, "Liberation Sans", sans-serif'; c.fillStyle = 'rgb(255,238,206)'; c.shadowColor = 'rgba(255,170,80,.55)'; c.shadowBlur = 2;
  own.MODES.forEach(([, w], i) => { if (d.on[i] !== '1') return; const q = glass.MODELTS.front[i], x = (q[0][0] + q[1][0]) / 2 + .6, wide = [...w].map(t => c.measureText(t).width + .9); let at = -(wide.reduce((a, b) => a + b, 0) - .9) / 2; c.save(); c.translate(x, 597.4); [...w].forEach((t, j) => { c.fillText(t, at, 0); at += wide[j]; }); c.restore(); });
  c.restore();
} };
const lit = { art, view };
/* these displays are dimmer in this photo than in the ones they are worked in: a thin veil over the glass brings them to it */
const veil = (g, windows, ink) => ({ ...g, draw(c, d, A) { g.draw(c, d, A); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = ink(d); for (const [a, b, l, r] of windows) { path(c, [a, b, r, l]); c.fill(); } c.restore(); } });
const ufcFront = glass.ufc({ ...lit, id: 'ufcG_front', deco: true });
const engFront = glass.engMon({ ...lit, id: 'engMon_front', deco: true });
const F = glass.FUEL.front;
export const gauges = [
  glass.mpd({ ...lit, id: 'mpdR', name: 'RIGHT MPD', D: 'R', face: 'mpdR' }),
  glass.mpd({ ...lit, id: 'mpdC', name: 'MPCD', D: 'C', face: 'mpdC' }),
  asi, sai, alt, aoaG, vvi, ...hyd,
  glass.warnLts({ ...lit, id: 'warnLts', name: 'WARNING LIGHTS' }),
  modeWords,                                   // the caps themselves are cut-outs that sink: tools/parts/f15e/front.json has A/A dark
  glass.mpd({ ...lit, id: 'mpdL_front', deco: true, D: 'L', face: 'mpdL' }),
  veil({ ...ufcFront, draw: (c, d, A) => ufcFront.draw(c, { ...d, dim: 1 }, A) }, glass.UFC.front.filter(Boolean), d => !d.l ? 'rgba(0,0,0,0)' : d.dim ? 'rgba(9,7,7,.5)' : 'rgba(9,7,7,.24)'),
  glass.fireLts({ ...lit, id: 'fireLts_front', deco: true }),
  glass.masterCau({ ...lit, id: 'masterCau_front', deco: true }),
  glass.gearLts({ ...lit, id: 'gearLts_front', deco: true }),
  veil(engFront, [glass.ENGMON.front], () => 'rgba(3,4,4,.34)'),
  { ...cabin, id: 'cabin_front' }, fuel, veil(glass.fuelDrums({ ...lit, id: 'fuelG_front', deco: true }), [F.total, F.left, F.right], () => 'rgba(12,14,15,.3)'), arm, sel,
];
