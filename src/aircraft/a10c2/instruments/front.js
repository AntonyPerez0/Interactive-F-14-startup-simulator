/* ============================================================
   A-10C II · INSTRUMENTS · THE MAIN PANEL
   Airspeed, the attitude ball, altimeter, climb, the radar warning scope and the lights
   over it, the countermeasure display and the right MFCD. Round the edge of the picture,
   only to look right, what is worked in others: the left MFCD, the HUD, the top of the HSI,
   the standby ball, the UHF repeater, the upper engine dials, hydraulics and fuel.

   The panel is seen from above, so its round dials are ovals: `k` is how high one is for its
   width. A needle is turned on the round dial and seen through that. `marks` are the outer
   ends of the printed marks in photo pixels, measured one by one, and `c` is where the needle
   turns. The coaming throws a shadow over the top of the panel: a needle that turns into it
   goes dark, and one photographed in it is brighter elsewhere.
   ============================================================ */
import { art } from './front.art.js';
import { captions, cmsc, frontLts, mfcd, rwrScope, uhfWindow, AMBER } from './glass.js';
import { combiner, country } from './combiner.js';
import * as own from '../systems.js';

const view = 'front', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const path = (c, P, close = 1) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P); c.fill(); };
const inst = o => ({ view, kind: 'inst', art, ...o });
const deco = o => inst({ deco: true, ...o });
/* the face goes under what has been drawn already */
const under = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-over'; f(); c.restore(); };
/* the shadow, on what has been drawn so far: `stops` of [y, how dark] */
const shadow = (c, g, stops) => {
  c.save(); c.globalCompositeOperation = 'source-atop';
  const [y0] = stops[0], [y1] = stops[stops.length - 1], s = c.createLinearGradient(0, y0, 0, y1);
  for (const [y, a] of stops) s.addColorStop((y - y0) / (y1 - y0), `rgba(8,9,10,${a})`);
  c.fillStyle = s; c.fillRect(g.x, g.y, g.w, g.h); c.restore();
};

/* ---------------- letters as the panel has them ---------------- on a grid 4 wide and 6 high; x, y is the middle */
const PEN = {
  1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); },
  4: c => { c.moveTo(1.6, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); c.moveTo(2.7, 2.9); c.lineTo(2.7, 6); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); },
  6: c => { c.moveTo(2.7, 0); c.lineTo(.6, 3); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); },
  8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.4, 3); c.lineTo(1.3, 6); },
  0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); },
  C: c => { c.moveTo(4.1, 1.1); c.bezierCurveTo(2.6, -1, 0, -.2, 0, 3); c.bezierCurveTo(0, 6.2, 2.6, 7, 4.1, 4.9); }, L: c => { c.moveTo(.4, 0); c.lineTo(.4, 6); c.lineTo(3.8, 6); }, I: c => { c.moveTo(2, 0); c.lineTo(2, 6); },
  M: c => { c.moveTo(-.4, 6); c.lineTo(-.2, 0); c.lineTo(2, 3.8); c.lineTo(4.2, 0); c.lineTo(4.4, 6); }, B: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(2, 6); c.bezierCurveTo(4.6, 6, 4.6, 2.9, 2, 2.9); c.lineTo(.2, 2.9); c.moveTo(.2, 0); c.lineTo(1.8, 0); c.bezierCurveTo(4.2, 0, 4.2, 2.9, 1.8, 2.9); },
  D: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(1.6, 6); c.bezierCurveTo(4.9, 6, 4.9, 0, 1.6, 0); c.closePath(); }, V: c => { c.moveTo(0, 0); c.lineTo(2, 6); c.lineTo(4, 0); }, E: c => { c.moveTo(3.8, 0); c.lineTo(.3, 0); c.lineTo(.3, 6); c.lineTo(3.8, 6); c.moveTo(.3, 2.9); c.lineTo(3.4, 2.9); },
  N: c => { c.moveTo(0, 6); c.lineTo(0, 0); c.lineTo(4, 6); c.lineTo(4, 0); }, S: c => { c.moveTo(3.8, .9); c.bezierCurveTo(2.8, -.7, 0, -.3, .2, 1.6); c.bezierCurveTo(.4, 3.3, 4, 2.6, 4, 4.5); c.bezierCurveTo(4, 6.5, .8, 6.5, 0, 4.9); }, W: c => { c.moveTo(-.6, 0); c.lineTo(.8, 6); c.lineTo(2, .6); c.lineTo(3.2, 6); c.lineTo(4.6, 0); },
};
function print(c, s, x, y, h, { ink, thick = .13, wide = 1, gap = 1.42, soft = 0 } = {}) {
  const w = h * .62 * wide, n = s.length;
  c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round';
  [...s].forEach((ch, i) => { if (!PEN[ch]) return; c.save(); c.translate(x + (i - (n - 1) / 2) * w * gap - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); PEN[ch](c); c.restore(); if (soft) { c.save(); c.globalAlpha *= .22; c.lineWidth = h * thick * 1.5; c.stroke(); c.lineWidth = h * thick * 1.2; c.stroke(); c.restore(); c.lineWidth = h * thick * .84; } else c.lineWidth = h * thick; c.stroke(); });
}

/* ---------------- needles on ovals ---------------- */
const flat = (g, [x, y]) => Math.atan2(x - g.c[0], -(y - g.c[1]) / g.k) / RAD;
const scaleOf = g => { let last = null; return g.marks.map(([v, x, y]) => { let a = flat(g, [x, y]); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); };
const at = (s, v) => {
  if (v <= s[0][0]) return s[0][1];
  for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
  return s[s.length - 1][1];
};
/* the cut-out turned to `a`, degrees on the round dial, from where its tip was in the photo */
function turn(c, A, name, g, a, tip, long = 1) {
  const [x, y] = g.c;
  c.save(); c.translate(x, y); c.scale(1, g.k); c.rotate((a - flat(g, tip)) * RAD); c.scale(long, long / g.k); c.translate(-x, -y); A.put(name); c.restore();
}

const ASI = { c: [514.5, 806.2], k: .9, marks: [[0, 508.5, 717], [50, 534.6, 722], [100, 581, 749], [110, 588.4, 756], [120, 594.4, 764.4], [130, 599.4, 773.6], [140, 603.6, 783], [150, 607.6, 792.8], [160, 610, 802.6], [170, 611.6, 812.8], [180, 611.6, 822.8], [190, 610.4, 832.8],
  [200, 608.2, 842.8], [210, 604, 851.8], [220, 598.4, 860.4], [230, 591, 867.8], [240, 583.2, 874.4], [250, 574.2, 880.8], [260, 564.8, 885.6], [270, 554.6, 889.2], [280, 544.4, 892], [290, 533.4, 893.6], [300, 521.8, 894.4], [310, 510.6, 893.4], [320, 499.6, 891], [330, 488.4, 887.8],
  [340, 477.8, 884], [350, 467.6, 878.6], [360, 458.4, 872], [370, 449.6, 864.6], [380, 441.4, 857], [390, 434, 848.6], [400, 427.4, 839.4], [410, 422.8, 829.6], [420, 419.4, 819.4], [430, 416.8, 809.2], [440, 415.6, 799], [450, 415.6, 788.4], [460, 417.4, 777.8], [470, 420, 768], [480, 423.6, 759], [490, 428.6, 749.6], [500, 434.6, 741], [550, 483, 718]] };
const ALT = { c: [1137.9, 817], k: .865, marks: [[0, 1142.5, 730], [100, 1199, 744], [200, 1239, 788], [300, 1235, 845], [400, 1196, 891], [500, 1135, 907], [600, 1076, 888.4], [700, 1041, 841.4], [800, 1046.4, 785], [900, 1085.6, 743], [1000, 1142.5, 730]] };
const VVI = { c: [1152, 588], k: .93, marks: [[-6000, 1259, 609], [-5500, 1253, 627], [-5000, 1244.6, 643.4], [-4500, 1232.4, 658], [-4000, 1218.6, 670], [-3500, 1202.4, 680], [-3000, 1184.6, 687.6], [-2500, 1161, 692], [-2000, 1137.8, 691.8], [-1500, 1104.6, 684.6], [-1000, 1077.4, 667.4], [-900, 1071, 661], [-800, 1064.6, 654], [-700, 1059, 646.6], [-600, 1054.4, 639], [-500, 1050, 631.4], [-400, 1047, 622.8], [-300, 1044, 614], [-200, 1042.4, 605], [-100, 1041.4, 596.2],
  [0, 1041, 587], [100, 1042.6, 578.2], [200, 1044.4, 569.2], [300, 1047.6, 560.6], [400, 1051.4, 552.4], [500, 1055.8, 544], [600, 1060.8, 536.6], [700, 1066, 529.4], [800, 1072.4, 522.6], [900, 1079, 516.4], [1000, 1086, 510.4], [1500, 1114.2, 495.4], [2000, 1145.6, 488], [2500, 1169.4, 488], [3000, 1192, 493.6], [3500, 1208.6, 500.6], [4000, 1224.4, 510.2], [4500, 1239, 522.6], [5000, 1249.4, 537.2], [5500, 1257.4, 554], [6000, 1261, 572]] };
const FAN = [[0, 1449, 983], [25, 1466.4, 1004], [30, 1466.8, 1011.6], [35, 1465.6, 1019], [40, 1462.4, 1025.6], [45, 1458, 1032.4], [50, 1452.6, 1038], [55, 1446.6, 1043.2], [60, 1440, 1047.6], [65, 1433, 1051], [70, 1425, 1054.2], [75, 1417, 1056.2], [76, 1408.4, 1057.2], [77, 1400, 1056.6], [78, 1391.8, 1055.6], [79, 1384, 1053.8], [80, 1376.2, 1050.6], [81, 1369.4, 1047.2], [82, 1363, 1042.8],
  [83, 1358, 1037.8], [84, 1353.8, 1032], [85, 1350.6, 1025], [86, 1349.2, 1018], [87, 1348.8, 1010.8], [88, 1350, 1004], [89, 1352, 997.4], [90, 1355, 991], [95, 1375, 969], [100, 1411.6, 957]];
const ITT = [[0, 1158.8, 1027], [100, 1158.8, 1030.4], [150, 1149, 1039], [200, 1137.4, 1045.4], [250, 1125, 1049.4], [300, 1111.4, 1051], [350, 1098.4, 1049.8], [400, 1085, 1046.4], [450, 1074, 1040.6], [500, 1064, 1032], [550, 1056.6, 1022.6], [600, 1051.6, 1011.2], [650, 1050, 1000.2], [700, 1052.6, 988], [750, 1057.4, 978.4], [800, 1065, 968.2], [900, 1085.8, 956.6], [1000, 1108.6, 951.4], [1100, 1141, 957.6]];
const move = (L, dx, dy) => L.map(([v, x, y]) => [v, x + dx, y + dy]);
const FL = { c: [1409.5, 1007], k: .85, marks: FAN }, FR = { c: [1558.3, 1010.3], k: .85, marks: move(FAN, 148.8, 3.3) };
const IL = { c: [1110, 1001], k: .84, marks: ITT }, IR = { c: [1259.6, 1005], k: .84, marks: move(ITT, 149.2, 3.6) };
const HYD = [[0, 1791, 991], [500, 1776.4, 1005], [1000, 1754.4, 1007.6], [1500, 1739, 996.6], [2000, 1742, 982], [2500, 1752, 971.6], [3000, 1765, 966], [3500, 1780, 966.6], [4000, 1794.6, 971.6]];
const HL = { c: [1768, 985], k: .82, marks: HYD }, HR = { c: [1856.8, 987], k: .82, marks: move(HYD, 88.9, 2) };
for (const g of [ASI, ALT, VVI, FL, FR, IL, IR, HL, HR]) g.scale = scaleOf(g);
const TIP = { asi: [604, 840.6], alt: al(), vvi: [1217.4, 514.6], fanL: [1364, 1042], fanR: [1512.8, 1045.3], ittL: [1064.8, 967.8], ittR: [1214.4, 972], hydL: [1776.2, 967.8], hydR: [1865.4, 970.6] };
function al() { return [1137.9 + .6257 * 88, 817 + .78 * 88]; }

/* ---------------- airspeed ---------------- the drum under the triangle turns with the tens */
const asi = inst({ id: 'asi', name: 'AIRSPEED', x: 406, y: 714, w: 210, h: 192,
  data: S => ({ v: r1(clamp(S.air.ias, 0, 550)) }), smooth: { v: 6 },
  draw(c, d, A) {
    c.save(); turn(c, A, 'asiN', ASI, at(ASI.scale, d.v), TIP.asi, .97); c.restore();
    shadow(c, asi, [[714, .62], [724, .58], [736, 0]]);
    under(c, () => { A.face('asi'); });
    c.save(); c.globalCompositeOperation = 'destination-over';
    /* what is behind the needle is laid down from front to back: frame of the window, its light, its figures, its ground */
    const box = [[477, 746.4], [546.8, 746.8], [547.6, 770.4], [479.4, 770]];
    path(c, box); c.clip();
    let s = c.createLinearGradient(477, 0, 548, 0); for (const [p, a] of [[0, .96], [.08, .9], [.17, .3], [.27, 0], [.8, 0], [.9, .3], [.97, .85], [1, .95]]) s.addColorStop(p, `rgba(4,5,6,${a})`);
    c.fillStyle = s; c.fillRect(476, 745, 73, 27);
    s = c.createLinearGradient(0, 746, 0, 772); for (const [p, a] of [[0, .75], [.12, .25], [.24, 0], [.88, 0], [1, .55]]) s.addColorStop(p, `rgba(6,8,9,${a})`);
    c.fillStyle = s; c.fillRect(476, 745, 73, 27);
    const X = u => 510.6 + 35 * Math.sin(u * 2.7 / 35), low = x => 1.6 * (1 - ((x - 512) / 35) ** 2);
    for (let t = Math.floor(d.v / 2) * 2 - 20; t <= d.v + 20; t += 2) {
      const u = t - d.v; if (Math.abs(u) > 18.6) continue;
      const x = X(u), big = t % 10 === 0, squeeze = Math.cos(u * 2.7 / 35), y = 747.6 + low(x);
      c.fillStyle = 'rgb(208,210,204)'; c.fillRect(x - (big ? 1.3 : .9) * squeeze, y, (big ? 2.6 : 1.8) * squeeze, big ? 8 : 5.6);
      if (big) { const n = String(((t % 100) + 100) % 100); c.save(); c.translate(x, y + 14.6); c.scale(squeeze, 1); print(c, n, 0, 0, 7.9, { ink: 'rgb(208,210,204)', thick: .19, gap: 1.42, soft: 1 }); c.restore(); }
    }
    c.fillStyle = 'rgb(58,62,63)'; c.fillRect(476, 745, 73, 27);
    c.restore();
  },
  read: S => S.air.ias.toFixed(0) + ' kt' });

/* ---------------- altimeter ---------------- needle once round for a thousand feet; two drums that click over, and one for the hundreds that rolls */
const alt = inst({ id: 'alt', name: 'ALTIMETER', x: 1032, y: 724, w: 216, h: 190,
  data: S => ({ v: Math.round(clamp(S.air.alt, 0, 99999)), pneu: own.ac(S) ? 0 : 1 }), smooth: { v: 6 },
  draw(c, d, A) {
    const INK = 'rgb(214,216,212)', v = d.v, step = u => { const q = v / u; return Math.floor(q) + clamp((q % 1 - 1) * u / 100 + 1, 0, 1); };       // carried over in the last hundred feet
    A.face('alt');
    if (d.pneu) {                                                            // no air data computer: the yellow flag comes out
      c.save(); path(c, [[1089.4, 764.6], [1123, 765.2], [1122.6, 777], [1088.6, 776.6]]); c.clip();
      area(c, 'rgb(178,150,42)', [1090.4, 769.2], [1093, 765.8], [1122, 766.2], [1121.4, 776.6], [1092.6, 776.2]); print(c, 'PNEU', 1107, 771.2, 6.4, { ink: 'rgb(40,36,20)', thick: .16, wide: .95 }); c.restore();
    }
    const cell = (x, y, w, h, n, p, size, gap) => {
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = 'rgb(29,31,34)'; c.fillRect(x, y, w, h);
      const i = Math.floor(p), f = p - i, mid = y + h / 2;
      for (const j of [-1, 0, 1, 2]) {
        const q = ((i + j) % 10 + 10) % 10, Y = mid + (j - f) * gap; if (Math.abs(Y - mid) > h) continue;
        if (n === 'stripe' && q === 0) { c.save(); c.beginPath(); c.rect(x + .8, Y - size / 2 - .4, w - 1.6, size + .8); c.clip(); c.strokeStyle = INK; c.lineWidth = 2.5; for (let s = -4; s < 5; s++) { c.beginPath(); c.moveTo(x - 4, Y + s * 5.4 + 7); c.lineTo(x + w + 4, Y + s * 5.4 - 7); c.stroke(); } c.restore(); }
        else print(c, String(q), x + w / 2, Y, size, { ink: INK, thick: .185, wide: .94, soft: 1 });
      }
      c.restore();
    };
    cell(1066.6, 802.4, 17.6, 21.4, 'stripe', step(10000), 17.4, 22);
    cell(1086.4, 802.6, 17.2, 21.4, '', step(1000), 17.4, 22);
    /* the hundreds: a drum seen through a taller window, the next figure above and the last below */
    c.save(); path(c, [[1107.6, 790.4], [1126.8, 790.8], [1125.6, 836.6], [1106.4, 836.2]]); c.clip();
    c.fillStyle = 'rgb(50,53,55)'; c.fillRect(1104, 788, 26, 52);
    const p = v / 100 % 10, i = Math.floor(p), f = p - i;
    for (const j of [-2, -1, 0, 1, 2]) {
      const a = (j - f) * 36, Y = 813.4 + 32 * Math.sin(a * RAD), k = Math.cos(a * RAD); if (k < .1) continue;
      c.save(); c.translate(1116.4 - (Y - 813) * .02, Y); c.scale(1, k); print(c, String(((i + j) % 10 + 10) % 10), 0, 0, 17.4, { ink: INK, thick: .185, wide: 1, soft: 1 }); c.restore();
    }
    let s = c.createLinearGradient(0, 790, 0, 837); for (const [q, a] of [[0, .82], [.1, .45], [.24, .06], [.4, 0], [.62, .08], [.78, .42], [.9, .86], [1, .97]]) s.addColorStop(q, `rgba(4,5,5,${a})`);
    c.fillStyle = s; c.fillRect(1104, 788, 26, 52);
    s = c.createLinearGradient(1106, 0, 1127, 0); for (const [q, a] of [[0, .9], [.12, .1], [.8, .05], [.92, .8], [1, .95]]) s.addColorStop(q, `rgba(4,5,5,${a})`); c.fillStyle = s; c.fillRect(1104, 788, 26, 52);
    c.restore();
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 2; c.shadowOffsetX = 1; c.shadowOffsetY = 1; turn(c, A, 'altN', ALT, at(ALT.scale, v % 1000), TIP.alt); c.restore();
    c.save(); c.translate(...ALT.c); c.scale(1, ALT.k); c.rotate(at(ALT.scale, v % 1000) * RAD); c.fillStyle = 'rgb(76,82,84)'; c.fillRect(-.9, -26, 1.8, 100); c.fillStyle = 'rgba(20,22,24,.5)'; c.fillRect(.9, -26, .8, 100); c.restore();           // its thin black rod and tail
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' });

/* ---------------- climb ---------------- */
const vvi = inst({ id: 'vvi', name: 'VERTICAL VELOCITY', x: 1034, y: 482, w: 234, h: 216,
  data: S => ({ a: r1(at(VVI.scale, S.air.vs)) }), smooth: { a: 5 },
  draw(c, d, A) {
    turn(c, A, 'vviT', VVI, d.a, TIP.vvi); turn(c, A, 'vviN', VVI, d.a, TIP.vvi);
    shadow(c, vvi, [[560, .67], [572, .62], [592, .06], [600, 0]]);
    under(c, () => A.face('vvi'));
  },
  read: S => S.air.vs.toFixed(0) + ' ft/min' });

/* ============================================================
   THE ATTITUDE BALL
   A ball 164 pixels in radius behind an oval window, seen from 22 degrees above and a little
   from the right: `at3` was fitted to nineteen printed marks of the photo (within a pixel or
   so), where the jet was 12.8 degrees nose up and 4.2 left wing down. What is printed below the
   horizon was measured in the picture of guide page 40, where the ball stands level.
   ============================================================ */
const BALL = { x: 829.9, y: 709.5, r: 164.1, from: 22.1, side: -3.94, lean: .4, far: 10, wasBank: -4.2 };
const rot = (a, b, t) => { const s = Math.sin(t * RAD), k = Math.cos(t * RAD); return [a * k - b * s, a * s + b * k]; };
function sphere(B, pitch, bank) {
  return (lat, lon) => {
    const f = lat * RAD, l = lon * RAD; let x = Math.cos(f) * Math.sin(l), y = Math.sin(f), z = Math.cos(f) * Math.cos(l);
    [y, z] = rot(y, z, pitch); [x, y] = rot(x, y, bank);                       // the ball itself
    [z, x] = rot(z, x, B.side); [y, z] = rot(y, z, B.from); [x, y] = rot(x, y, -B.lean);      // and where it is seen from
    const k = B.r * (1 - 1 / B.far) / (1 - z / B.far);
    return [B.x + x * k, B.y - y * k, z];
  };
}
const GROUND = [
  [[-1, 18.8], [-6, 25.1], [-10.6, 32.6], [-15.1, 42.6]], [[-15.1, 42.6], [-17.4, 33.8], [-19.1, 24.3], [-19.7, 12.6]],
  [[-.4, 12.2], [-9.4, 18.7], [-17, 26.3], [-24.2, 35.8], [-28.8, 46], [-30.6, 54]], [[-30.6, 54], [-33.2, 42.6], [-35.8, 32], [-38, 23], [-39.3, 15]],
];
const eye = (c, P, back, w, ink) => { c.strokeStyle = ink; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); let up = 1; for (const p of P) { if (p[2] < back) { up = 1; continue; } c[up ? 'moveTo' : 'lineTo'](p[0], p[1]); up = 0; } c.stroke(); };
const SKY = 'rgb(221,225,222)', SOIL = 'rgb(61,61,57)', DARK = 'rgb(66,70,68)', PALE = 'rgb(206,207,200)';
/* sky and ground. `soil` is the outline of the ground: the line between them, with its teeth, and round behind */
function soil(c, P, edge, far) {
  const seen = edge.filter(p => p[2] > .12); if (seen.length < 2) return false;
  const a = seen[0], b = seen[seen.length - 1], s = P(-90, 0), m = P(90, 0), n = Math.hypot(s[0] - m[0], s[1] - m[1]) || 1, u = (s[0] - m[0]) / n * far, v = (s[1] - m[1]) / n * far;
  path(c, [...seen.map(p => [p[0], p[1]]), [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]]); return true;
}
function halves(c, P, edge, far) {
  c.fillStyle = SKY; c.fillRect(BOX[0], BOX[1], BOX[2], BOX[3]);
  if (soil(c, P, edge, far)) { c.fillStyle = SOIL; c.fill(); }
}
const BOX = [690, 620, 270, 250];
const teeth = (P, up, first, wide) => { const E = []; for (let l = -90; l < 90; l += 1) { const h = Math.floor((l - first) / wide) % 2 === 0 ? up : -up, prev = Math.floor((l - 1 - first) / wide) % 2 === 0 ? up : -up; if (h !== prev) E.push(P(prev, l)); E.push(P(h, l)); } return E; };
/* What stands on the ball near its middle line is printed flat, not along the meridians: `lay` is
   the sheet that touches the ball at `lat`, in degrees, x to the right and y down. */
function lay(c, P, lat, f) {
  const k = 1 / Math.cos(lat * RAD), o = P(lat, 0), a = P(lat, -.5 * k), b = P(lat, .5 * k), p = P(lat - .5, 0), q = P(lat + .5, 0);
  if (o[2] < .16) return;
  c.save(); c.transform(b[0] - a[0], b[1] - a[1], p[0] - q[0], p[1] - q[1], o[0], o[1]); f(o[2]); c.restore();
}
/* the oval of the window */
const WIN = { x: 822.4, y: 747.2, rx: 122.6, ry: 111.2, turn: .5 };
/* The pointers and the lubber lines are on a flat ring, in front: its middle and how high it is for its width */
const RING = { c: [821, 753.5], k: .89 };
const adi = inst({ id: 'adi', name: 'ATTITUDE DIRECTOR INDICATOR (ADI)', x: 674, y: 616, w: 296, h: 334,
  data: S => own.adiOn(S) ? { on: 1, pitch: r1(clamp(S.air.pitch, -80, 80)), bank: r1(S.air.bank), rate: r1(S.air.ias < 40 ? 0 : clamp(1091 * Math.tan(clamp(S.air.bank, -75, 75) * RAD) / Math.max(80, S.air.tas || S.air.ias), -4, 4)) } : { on: 0, pitch: 0, bank: 0, rate: 0 },
  smooth: { pitch: 6, bank: 6, rate: 4 },
  draw(c, d, A) {
    const P = sphere(BALL, d.pitch, d.bank);
    A.face('adi');
    c.strokeStyle = 'rgb(34,37,40)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(WIN.x, WIN.y, WIN.rx, WIN.ry, WIN.turn * RAD, 0, 7); c.stroke();           // so that nothing of the old ball shines through its edge
    c.save();
    c.beginPath(); c.ellipse(WIN.x, WIN.y, WIN.rx, WIN.ry, WIN.turn * RAD, 0, 7); c.clip();
    const E = teeth(P, .75, -4, 8);
    halves(c, P, E, 420);
    /* the lines on the ground run away to nothing where the ball turns from you */
    c.strokeStyle = PALE; c.lineCap = 'round';
    for (const L of GROUND) for (const s of [1, -1]) {
      const F = L.map(([a, b]) => P(a, s * b)), Q = i => F[Math.max(0, Math.min(F.length - 1, i))];
      let was = null;
      for (let i = 0; i < F.length - 1; i++) for (let t = 0; t <= 1; t += .125) {              // through every point, bending evenly
        const [p, q, u, v] = [Q(i - 1), Q(i), Q(i + 1), Q(i + 2)], m = n => .5 * (2 * q[n] + (u[n] - p[n]) * t + (2 * p[n] - 5 * q[n] + 4 * u[n] - v[n]) * t * t + (3 * q[n] - p[n] - 3 * u[n] + v[n]) * t * t * t), now = [m(0), m(1), m(2)];
        if (was && now[2] > .12 && was[2] > .12) { c.lineWidth = clamp(2.1 * now[2], .7, 1.7); c.beginPath(); c.moveTo(was[0], was[1]); c.lineTo(now[0], now[1]); c.stroke(); }
        was = now;
      }
    }
    for (let lat = -85; lat <= 85; lat += 5) {
      if (!lat) continue;
      const ink = lat > 0 ? DARK : PALE, o = { ink, thick: .125, wide: .96, soft: 1 };
      lay(c, P, lat, () => {
        c.fillStyle = ink;
        if (lat % 10) { c.beginPath(); c.arc(0, 0, .58, 0, 7); c.fill(); }
        else { c.globalAlpha = .4; c.fillRect(-4.55, -.62, 9.1, 1.24); c.globalAlpha = 1; c.fillRect(-4.4, -.46, 8.8, .92); if (lat % 30 === 0) { print(c, String(Math.abs(lat) / 10), -8.25, 0, 6, o); print(c, '0', 8.15, 0, 6, o); } }
        if (lat === 45) { print(c, 'CLI', -8.5, 0, 4.7, { ...o, thick: .135, gap: 1.2 }); print(c, 'MB', 8.45, 0, 4.7, { ...o, thick: .135, gap: 1.3 }); }
        if (lat === -45) { print(c, 'DI', -7.4, 0, 4.7, { ...o, thick: .135, gap: 1.1 }); print(c, 'VE', 8.1, 0, 4.7, { ...o, thick: .135, gap: 1.3 }); }
      });
    }
    /* The light, measured on the photo along the rim. It stays while the ball turns: the ground goes dark sooner than
       the sky, both fade in the last few pixels, and the case throws its shadow on the top, more to the right */
    const fade = (x, y, r, ink, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [p, a] of stops) g.addColorStop(p, `rgba(${ink},${a})`); c.fillStyle = g; c.fillRect(-1.1, -1.1, 2.2, 2.2); };
    const lit = f => { c.save(); c.translate(WIN.x, WIN.y); c.rotate(WIN.turn * RAD); c.scale(WIN.rx, WIN.ry); f(); c.restore(); };
    c.save(); if (soil(c, P, E, 420)) { c.clip(); lit(() => fade(0, 0, 1, '6,6,7', [[0, 0], [.55, 0], [.72, .06], [.8, .1], [.85, .17], [.9, .3], [.94, .4], [1, .5]])); } c.restore();
    lit(() => {
      fade(0, 0, 1, '18,24,26', [[0, 0], [.6, .01], [.8, .035], [.85, .06], [.9, .11], [.94, .19], [.96, .27], [.98, .4], [1, .62]]);
      fade(-.038, .092, 1.12, '26,33,39', [[0, 0], [.857, 0], [.89, .05], [.908, .14], [.917, .3], [.926, .5], [.94, .62], [.953, .74], [.97, .86], [1, .96]]);
    });
    c.restore();
    /* the bank pointers, up and down on a ring that turns with the ball */
    const ride = f => { c.save(); c.translate(...RING.c); c.scale(1, RING.k); c.rotate((BALL.wasBank - d.bank) * RAD); c.scale(1, 1 / RING.k); c.translate(-RING.c[0], -RING.c[1]); f(); c.restore(); };
    ride(() => { A.put('bankT'); A.put('bankB'); });
    /* the wings that hold the little aeroplane, and the aeroplane */
    c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 2; A.put('wingL'); A.put('wingR'); c.restore();
    c.lineCap = c.lineJoin = 'round';
    for (const [ink, m] of [['rgb(64,67,66)', 1.5], ['rgb(231,233,229)', 0]]) {
      c.strokeStyle = ink;
      c.lineWidth = 3.2 + m; c.beginPath(); for (const x of [0, 42.7]) { c.moveTo(777.4 + x, 770.4); c.lineTo(791.4 + x, 784); c.quadraticCurveTo(796.8 + x, 789, 802.2 + x, 783.8); c.lineTo(815 + x, 770.8); } c.stroke();
      c.lineWidth = 5 + m; path(c, [[744, 761], [785.4, 767.6]], 0); c.stroke(); path(c, [[850.4, 768.4], [893.8, 762.6]], 0); c.stroke();
      c.fillStyle = ink; c.beginPath(); c.arc(816.9, 768, 2.4 + m, 0, 7); c.fill();
    }
    /* turn and slip */
    A.put('slip', { dx: 31.2, dy: .6 }); 
    c.save(); path(c, [[809.6, 895], [815.8, 895], [813.6, 920], [809.6, 920]]); c.clip(); A.face('adi'); c.restore();
    A.put('turn', { dx: 6.8 + 9 * d.rate });
    if (!d.on) {
      const F = [[708.4, 822.6], [717.4, 818.6], [727.6, 829], [737.4, 839.6], [744.6, 849.4], [745.4, 855.4], [736.4, 860], [729.8, 855.6], [718, 843.4], [709.4, 831]];
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 4; c.shadowOffsetX = 1; c.shadowOffsetY = 1.5; area(c, 'rgb(196,62,60)', ...F); c.restore();
      c.save(); c.translate(727, 839.4); c.rotate(48 * RAD); word(c, 'OFF', 0, .2, 11.5); c.restore();
    }
  },
  read: S => !own.adiOn(S) ? 'OFF flag' : Math.abs(S.air.pitch).toFixed(0) + '\u00b0 nose ' + (S.air.pitch < 0 ? 'down' : 'up') + ', ' + Math.abs(S.air.bank).toFixed(0) + '\u00b0 ' + (S.air.bank < 0 ? 'left' : 'right') + ' bank' });
PEN.O = PEN[0]; PEN.F = c => { c.moveTo(.4, 6); c.lineTo(.4, 0); c.lineTo(3.8, 0); c.moveTo(.4, 2.9); c.lineTo(3.2, 2.9); };
PEN.P = c => { c.moveTo(.2, 6); c.lineTo(.2, 0); c.lineTo(2, 0); c.bezierCurveTo(4.6, 0, 4.6, 3.4, 2, 3.4); c.lineTo(.2, 3.4); }; PEN.U = c => { c.moveTo(0, 0); c.lineTo(0, 3.8); c.bezierCurveTo(0, 6.7, 4, 6.7, 4, 3.8); c.lineTo(4, 0); };
function word(c, s, x, y, h) { print(c, s, x, y, h, { ink: 'rgb(34,14,14)', thick: .15, wide: .95, gap: 1.5 }); }

/* ============================================================
   ONLY TO LOOK RIGHT
   ============================================================ */
/* the standby ball: a drum for pitch, that leans with the bank. Its glass is an odd shape, cut off by the case at the right */
const SAI = { x: 388.6, y: 997.5, r: 95, from: 18.4, at: [388, 1028] };
const GLASS = [[347.4, 1008], [350.4, 999], [357, 992.6], [366, 989.4], [378, 989.4], [392, 992.6], [404, 998], [415, 1006], [425, 1016], [431.6, 1024.6], [433, 1030], [432.6, 1043], [430.4, 1050], [422.6, 1057.4], [410, 1063], [395, 1065.4], [381, 1064], [367, 1059.4], [356.4, 1052.6], [349.6, 1044], [346.6, 1032], [346.4, 1018]];
const round = c => { c.beginPath(); GLASS.forEach(([x, y], i) => { const [u, v] = GLASS[(i + 1) % GLASS.length], m = [(x + u) / 2, (y + v) / 2]; if (!i) { const [p, q] = GLASS[GLASS.length - 1]; c.moveTo((p + x) / 2, (q + y) / 2); } c.quadraticCurveTo(x, y, ...m); }); c.closePath(); };
const sai = deco({ id: 'sai_front', name: 'STANDBY ATTITUDE INDICATOR', x: 300, y: 984, w: 140, h: 94,
  data: S => own.saiOn(S) ? { on: 1, pitch: r1(clamp(S.air.pitch, -60, 60)), bank: r1(S.air.bank) } : { on: 0, pitch: 0, bank: 0 }, smooth: { pitch: 6, bank: 6 },
  draw(c, d) {
    const E = c.createLinearGradient(346, 0, 368, 0); E.addColorStop(0, 'rgb(18,20,18)'); E.addColorStop(1, 'rgb(57,56,53)'); c.strokeStyle = E; c.lineWidth = 2.6; round(c); c.stroke();           // a hair over the edge, where the old picture shines through
    c.save(); round(c); c.clip();
    c.fillStyle = 'rgb(12,13,13)'; c.fillRect(300, 980, 140, 96);
    c.translate(...SAI.at); c.scale(1, .93); c.rotate((2.4 - d.bank) * RAD);
    const Y = e => -(SAI.r * Math.sin((e - d.pitch - SAI.from) * RAD) + SAI.r * Math.sin(SAI.from * RAD)) , LL = -43.4, WW = 87;
    c.save(); c.beginPath(); c.rect(LL, -70, WW, 140); c.clip();
    c.fillStyle = 'rgb(214,219,216)'; c.fillRect(LL, -90, WW, 200);
    c.fillStyle = 'rgb(42,43,41)'; c.beginPath(); c.moveTo(LL - 2, 150); const up = Y(.75), dn = Y(-.75); c.lineTo(LL - 2, dn);
    for (let i = 0; i < 6; i++) { const x = -35.4 + i * 14.2; c.lineTo(x, dn); c.lineTo(x, up); c.lineTo(x + 7, up); c.lineTo(x + 7, dn); } c.lineTo(60, dn); c.lineTo(60, 150); c.fill();
    const line = (e, a, b, w = 1.1) => { c.strokeStyle = e > 0 ? 'rgb(112,117,116)' : 'rgb(168,169,164)'; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(a, Y(e)); c.lineTo(b, Y(e)); c.stroke(); };
    for (let e = -75; e <= 75; e += 5) {
      const n = Math.abs(e); if (!e || Math.abs(e - d.pitch) > 52) continue;
      const ink = e > 0 ? 'rgb(112,117,116)' : 'rgb(168,169,164)', o = { ink, thick: .13, wide: .9 };
      if (n % 30 === 0) { line(e, -26, -14); line(e, -5, 9); line(e, 20, 32); print(c, String(n / 10), -10, Y(e), 8.4, o); print(c, '0', 14.6, Y(e), 8.4, o); }
      else if (n === 15 || n === 45) { line(e, -4.4, 5); print(c, e > 0 ? 'CLI' : 'DI', -11, Y(e), 5.4, o); print(c, e > 0 ? 'MB' : 'VE', 12, Y(e), 5.4, o); }
      else if (n % 10 === 0) line(e, -28, 29); else line(e, -5, 4.6);
    }
    c.restore();
    /* its pointer */
    area(c, 'rgb(200,202,196)', [-3.8, 28.4], [4, 28.4], [.3, 38.6]);
    c.restore();
    /* light and shadow stay where they are */
    c.save(); round(c); c.clip();
    let g = c.createLinearGradient(372, 986, 366, 1008); for (const [p, a] of [[0, .85], [.3, .6], [.62, .24], [1, 0]]) g.addColorStop(p, `rgba(38,50,58,${a})`); c.fillStyle = g; c.fillRect(340, 984, 100, 40);
    g = c.createLinearGradient(0, 1044, 0, 1066); g.addColorStop(0, 'rgba(8,8,8,0)'); g.addColorStop(.5, 'rgba(8,8,8,.12)'); g.addColorStop(1, 'rgba(8,8,8,.6)'); c.fillStyle = g; c.fillRect(340, 1040, 100, 30);
    c.strokeStyle = 'rgba(14,16,16,.14)'; for (const w of [3.6, 2]) { c.lineWidth = w; round(c); c.stroke(); }
    /* the little aeroplane, and the wire that holds it */
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgb(40,46,46)'; c.lineWidth = 1.9; path(c, [[370, 1031], [376.6, 1035.4], [380.4, 1035.4], [386.8, 1031]], 0); c.stroke(); path(c, [[391, 1031], [396, 1035.4], [400, 1035.4], [405.4, 1031.4]], 0); c.stroke(); c.beginPath(); c.moveTo(417.2, 1031.4); c.quadraticCurveTo(418, 1038.8, 424, 1039); c.lineTo(433, 1039); c.stroke();
    for (const [ink, m] of [['rgb(96,102,100)', 1], ['rgb(228,232,228)', 0]]) { c.strokeStyle = ink; c.lineWidth = 3 + m; path(c, [[356.4, 1027.8], [371.4, 1028.2]], 0); c.stroke(); path(c, [[403.4, 1028.6], [418.4, 1028.8]], 0); c.stroke(); c.fillStyle = ink; c.beginPath(); c.arc(387.8, 1028.4, 2.1 + m / 2, 0, 7); c.fill(); }
    c.restore();
    if (!d.on) { c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 3; c.fillStyle = 'rgb(196,62,60)'; c.beginPath(); c.moveTo(347, 996); c.lineTo(362, 997.4); c.lineTo(352, 1004); c.quadraticCurveTo(340.6, 1016, 336.4, 1034); c.lineTo(331.6, 1032); c.quadraticCurveTo(333, 1012, 347, 996); c.fill(); c.restore(); }
  } });

/* the top of the HSI. `T` lays a round card into the photo: middle, half width, height for its width, measured on thirteen of its marks */
const HSI = { c: [823.55, 1103.4], r: 104.7, k: .868 };
const LETTER = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
const hsi = deco({ id: 'hsi_front', name: 'HORIZONTAL SITUATION INDICATOR (HSI)', x: 656, y: 1006, w: 336, h: 74,
  data: S => { const w = own.steer(S), on = own.ac(S); return { on: on ? 1 : 0, hdg: on ? r1(S.air.hdg) : 30, brg: on ? w.brg : 0, nm: Math.round(w.nm), }; }, smooth: { hdg: 6 },
  draw(c, d, A) {
    A.face('hsi');
    const INK = 'rgb(206,208,203)';
    c.save(); c.beginPath(); c.rect(700, 1006, 240, 74); c.clip();
    c.transform(1, .0106, .0121 * HSI.k, HSI.k, ...HSI.c);
    c.save(); c.rotate(-d.hdg * RAD);
    c.lineCap = 'butt';
    for (let a = 0; a < 360; a += 2) { const big = a % 10 === 0; c.save(); c.rotate(a * RAD); c.strokeStyle = big ? INK : 'rgba(190,192,187,.8)'; c.lineWidth = big ? 2 : 1.15; c.beginPath(); c.moveTo(0, -HSI.r); c.lineTo(0, -HSI.r + (big ? 8.6 : 6.6)); c.stroke(); if (a % 30 === 0) print(c, LETTER[a] || String(a / 10), 0, -82.6, 12.4, { ink: INK, thick: .17, wide: a % 90 ? .95 : 1.1, gap: 1.4, soft: 1 }); c.restore(); }
    c.save(); c.rotate(31 * RAD);                                              // the course: arrow, bar and tail, and the slot in its lower half
    c.strokeStyle = 'rgba(30,31,31,.85)'; c.lineCap = 'round'; c.lineWidth = 6; c.beginPath(); c.moveTo(-34, 52); c.lineTo(34, 52); c.stroke();
    c.strokeStyle = 'rgb(222,224,219)'; c.lineCap = 'butt'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -58); c.lineTo(0, 58); c.moveTo(0, 60); c.lineTo(0, 84); c.stroke();
    area(c, 'rgb(222,224,219)', [-1.6, -61], [-5.6, -72], [-2.4, -96], [0, -101], [2.4, -96], [5.6, -72], [1.6, -61]);
    c.restore();
    c.save(); c.rotate(30 * RAD); area(c, 'rgb(226,227,222)', [-7, -115.6], [7, -115.6], [7, -106.4], [-7, -106.4]); c.fillStyle = 'rgba(120,96,92,.55)'; c.fillRect(-.7, -115.6, 1.4, 9.2); c.restore();         // the heading that is set
    c.save(); c.rotate(d.brg * RAD);                                           // the way to the steerpoint: head and tail outside the card
    area(c, 'rgb(222,224,219)', [-5, -106.6], [-5.4, -112], [-2.6, -117], [-.8, -127], [.8, -127], [2.6, -117], [5.4, -112], [5, -106.6]);
    area(c, 'rgb(222,224,219)', [-6.4, 107], [-6.4, 117], [-4, 117], [-4, 126], [4, 126], [4, 117], [6.4, 117], [6.4, 107]);
    c.restore();
    c.restore(); c.restore();
    /* the figures */
    const fig = (s, x, y, ink) => print(c, s, x, y, 11.6, { ink, thick: .18, soft: 1 });
    if (d.on) { const n = String(clamp(d.nm, 0, 999)).padStart(3, '0'); fig(n[0], 670.8, 1025.2, INK); fig(n[1], 684.8, 1025.4, INK); fig(n[2], 700, 1026.8, INK); }
    else {
      c.save(); path(c, [[662.6, 1017.6], [706.4, 1017.2], [706.4, 1033.6], [662.6, 1034]]); c.clip(); c.fillStyle = 'rgb(206,204,198)'; c.fillRect(660, 1014, 50, 24); c.strokeStyle = 'rgb(190,58,56)'; c.lineWidth = 4.6; for (let x = 640; x < 730; x += 10.4) { c.beginPath(); c.moveTo(x, 1036); c.lineTo(x + 18, 1014); c.stroke(); } c.restore();
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 2; area(c, 'rgb(188,58,56)', [974.6, 1062.6], [992.6, 1063], [992, 1080], [973.6, 1080]); c.restore(); c.save(); c.translate(983, 1078); c.rotate(-86 * RAD); word(c, 'OFF', -2, 0, 7); c.restore();
    }
    fig('0', 944, 1031, 'rgb(128,129,126)'); fig('3', 956.6, 1031.4, 'rgb(136,137,134)'); fig('1', 975.4, 1032.6, 'rgb(176,177,172)');
  } });

/* The black knobs between the engine dials are in front of them. What is behind one is not seen */
const COVER = [[1137, 976], [1158, 967.4], [1166, 960], [1176, 957], [1188, 958], [1196, 966], [1200, 986], [1194, 1000], [1184, 1006], [1174, 1004], [1160, 992], [1141, 980]];
const FCOVER = [[1449.6, 981.6], [1450.4, 971.6], [1453, 969], [1462, 964.6], [1470, 950], [1500, 950], [1508, 980], [1500, 996], [1484, 1008.6], [1475.6, 1010.4], [1464, 999]];
const behind = (c, g, P, dx, dy) => { c.beginPath(); c.rect(g.x, g.y, g.w, g.h); P.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); c.closePath(); c.clip('evenodd'); };
const ittD = (k, D, dx, dy) => { const g = deco({ id: 'itt' + k + '_front', name: 'ITT', x: Math.round(1044 + dx), y: Math.round(944 + dy), w: 136, h: 116,
  data: S => { const v = own.itt(S, k); return { v: Math.round(v), }; }, smooth: { v: 5 },
  draw(c, d, A) {
    A.face('itt' + k); c.save(); behind(c, g, COVER, dx, dy);
    c.save(); c.translate(dx, dy); turn(c, A, 'ittS', { c: [1152.6, 997], k: .84 }, d.v % 100 * 3.6, [1150, 1008.4]); c.restore();
    turn(c, A, `itt${k}N`, D, at(D.scale, d.v), TIP['itt' + k]); c.restore();
  } }); return g; };
const fanD = (k, D, dx, dy, kx = dx, ky = dy) => { const g = deco({ id: 'fan' + k + '_front', name: 'FAN SPEED', x: Math.round(1344 + dx), y: Math.round(952 + dy), w: 132, h: 110,
  data: S => ({ v: r1(own.fan(S, k)) }), smooth: { v: 5 },
  draw(c, d, A) { A.face('fan' + k); c.save(); behind(c, g, FCOVER, kx, ky); turn(c, A, `fan${k}N`, D, at(D.scale, d.v), TIP['fan' + k]); c.restore();
    /* the knob throws its shadow on the dial round the 0 */
    if (d.v < 40) { c.save(); c.globalCompositeOperation = 'source-atop'; const s = c.createRadialGradient(1462 + dx, 986 + dy, 14, 1462 + dx, 986 + dy, 36); s.addColorStop(0, 'rgba(14,14,14,.62)'); s.addColorStop(.6, 'rgba(14,14,14,.4)'); s.addColorStop(1, 'rgba(14,14,14,0)'); path(c, [[1410 + dx, 1000 + dy], [1452 + dx, 962 + dy], [1470 + dx, 975 + dy], [1462 + dx, 1004 + dy], [1412 + dx, 1012 + dy]]); c.clip(); c.fillStyle = s; c.globalAlpha = (40 - d.v) / 40; if (d.v < 25) c.fillRect(g.x, g.y, g.w, g.h); c.restore(); } } }); return g; };
/* as much of the dial as its cover plate leaves to be seen */
const HWIN = [[1741, 983], [1747, 979.6], [1757, 973.4], [1764, 969], [1772, 966.4], [1783, 966.4], [1793, 969.4], [1802, 975.6], [1806, 984], [1803, 996], [1794, 1007], [1780, 1014], [1762, 1014], [1747, 1007], [1740, 996]];
const hydD = (k, D, dx, dy) => deco({ id: 'hyd' + k + 'G_front', name: 'HYDRAULIC PRESSURE', x: Math.round(1736 + dx), y: Math.round(962 + dy), w: 74, h: 56,
  data: S => ({ v: Math.round(own.hyd(S, k) / 10) * 10 }), smooth: { v: 5 },
  draw(c, d, A) { A.face('hyd' + k); c.save(); path(c, HWIN.map(([x, y]) => [x + dx, y + dy])); c.clip(); turn(c, A, `hyd${k}N`, D, at(D.scale, d.v), TIP['hyd' + k]); c.restore(); } });
/* the top of the fuel gauge: its needles stand at the bottom without power, and pass through here above 5,000 lb a side */
const FUEL = [1796, 1139];
const fuel = deco({ id: 'fuel_front', name: 'FUEL', x: 1735, y: 1052, w: 122, h: 28,
  data: S => ({ v: Math.round(own.fuelSide(S) / 10) * 10 }), smooth: { v: 5 },
  draw(c, d, A) { A.face('fuel'); if (d.v < 4600) return; const by = (5500 - d.v) / 1000 * 24;
    for (const [n, s] of [['fuelLN', -1], ['fuelRN', 1]]) { c.save(); c.translate(...FUEL); c.scale(1, .87); c.rotate(s * by * RAD); c.scale(1, 1 / .87); c.translate(-FUEL[0], -FUEL[1]); A.put(n); c.restore(); } } });

const master = captions({ id: 'master_front', view, name: 'MASTER CAUTION', deco: true, items: [{ lamp: 'masterCaution', words: 'MASTER|CAUTION', at: [902, 177], w: 84, h: 40, turn: 1, ink: AMBER }] });

/* The shared displays, in the colours this photo has them: the HUD bluer against the sky, the countermeasure
   letters a little darker under the coaming. `ink` goes over what lights up and leaves the face alone. */
const toned = (g, ink) => ({ ...g, draw(c, d, A) {
  if (!d.on) { g.draw(c, d, A); return; }
  let face = null; g.draw(c, d, { ...A, face: n => { face = n; } });
  c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = ink; c.fillRect(g.x, g.y, g.w, g.h); c.restore();
  if (face) under(c, () => A.face(face));
} });

export const gauges = [
  country({ id: 'outside_front', view, art, cam: { x: 893, y: 153, deg: 32, lean: 1 }, glass: [{ poly: [[694, -4], [1088, -4], [1077, 148], [725, 146]], fill: 'rgba(38,46,86,.10)' }] }),
  asi, adi, alt, vvi,
  rwrScope({ id: 'rwrG', view, name: 'RADAR WARNING SCOPE (RWR)', art, face: 'rwr' }),
  toned(cmsc({ id: 'cmscG', view, name: 'CMSC DISPLAY' }), 'rgba(24,40,24,.17)'),
  mfcd({ id: 'mfcdRG', view, name: 'RIGHT MFCD', side: 'R' }),
  mfcd({ id: 'mfcdL_front', view, side: 'L', deco: true }),
  toned(combiner({ id: 'hudG_front', view, deco: true, art, eye: { x: 893, y: -211, k: .88 }, edge: [[697, 0], [1088, 0], [1080, 147], [899, 146], [898, 125], [889, 108], [872, 99], [845, 98], [826, 101], [811, 109], [809, 146], [724, 143]] }), 'rgba(67,182,255,.38)'),
  frontLts({ id: 'frontLts_front', view, deco: true, art, face: 'gun' }), master,
  uhfWindow({ id: 'uhfRpt_front', view, deco: true, ink: 'rgb(208,211,208)' }),
  sai, hsi, ittD('L', IL, 0, 0), ittD('R', IR, 149.4, 4), fanD('L', FL, 0, 0), fanD('R', FR, 148.8, 3.3, 155.4, 3.8), hydD('L', HL, 0, 0), hydD('R', HR, 88.9, 2), fuel,
];
