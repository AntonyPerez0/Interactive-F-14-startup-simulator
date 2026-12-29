/* ============================================================
   F-4E · INSTRUMENTS · THE FRONT PANEL
   Airspeed and Mach, the attitude ball, altimeter, angle of attack, HSI, climb, the standby
   ball and the radar altimeter, and the lights that say a missile is ready. Round the edge,
   only to look right: two windows of the gear, the boost pumps, true airspeed and the left
   engine's dials.

   Every scale was measured off the printed marks, in photo pixels, and angles are clockwise
   from the top of the picture. The needles are the photographed ones; the two balls and the
   cards that show more than the photo does are drawn on the shapes measured from it.

   The top of the panel is in shadow. Where a hand crosses the edge of it, it is painted in
   full light, the shadow is laid on it alone (source-atop), and only then does the dial go in
   behind (destination-over).
   ============================================================ */
import { art } from './front.art.js';
import { needle } from '../../kit/needles.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';
import { captions } from './glass.js';

const view = 'front', RAD = Math.PI / 180, WHITE = 'rgb(224,221,209)';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const at = ([x, y], deg, r) => [x + Math.sin(deg * RAD) * r, y - Math.cos(deg * RAD) * r];
const path = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const put = (A, name, x, y, o) => { const s = art.sprites[name]; if (s) A.put(name, { ...o, dx: x - s[6], dy: y - s[7] }); };
const behind = (c, fn) => { c.globalCompositeOperation = 'destination-over'; fn(); c.globalCompositeOperation = 'source-over'; };
const shade = (c, fn) => { c.globalCompositeOperation = 'source-atop'; fn(); c.globalCompositeOperation = 'source-over'; };
const inside = (c, P, fn) => { c.save(); path(c, ...P); c.closePath(); c.clip(); fn(); c.restore(); };
const wedge = (c, C, a0, a1, r0, r) => { c.beginPath(); c.arc(...C, r, (a0 - 90) * RAD, (a1 - 90) * RAD); c.arc(...C, r0, (a1 - 90) * RAD, (a0 - 90) * RAD, true); c.closePath(); };
const apart = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
const inst = o => ({ view, kind: 'inst', art, ...o });
const lean = (v, a, b) => `${Math.abs(v).toFixed(0)}\u00b0 ${v < 0 ? b : a}`;
const attitude = S => `${lean(S.air.pitch, 'nose up', 'nose down')}, ${lean(S.air.bank, 'right bank', 'left bank')}`;

/* ---------------- airspeed and Mach ----------------
   A logarithmic scale. The needle carries a disc with a window in it, through which the knots
   above 200 show; the Mach card lies under the outer edge and turns so that the needle stands at
   today's Mach number. It does not go below 0.4. */
const AS = [924.6, 290.5];
const KTS = [[0, 0], [80, 23.8], [90, 31.7], [100, 39.4], [110, 47], [120, 54], [130, 62.7], [140, 71.7], [150, 80], [160, 88.4], [170, 96.7], [180, 105], [190, 113.6], [200, 122], [250, 160], [300, 190.6], [350, 214.6],
  [400, 235.3], [450, 253.4], [500, 270], [550, 284.8], [600, 298.3], [650, 310.8], [700, 322.3], [750, 333], [800, 343], [850, 352.4]];
const CARD = [[.4, 169.7], [.42, 175.8], [.44, 181.8], [.46, 187.6], [.48, 193.4], [.5, 198.7], [.55, 211.6], [.6, 223], [.65, 233.4], [.7, 242.8], [.75, 254], [.8, 264.4], [.85, 274.6], [.9, 284], [.95, 293.3], [1, 302.3], [1.05, 310.4], [1.1, 317.6],
  [1.15, 325], [1.2, 332.6], [1.25, 339.8], [1.3, 346.2], [1.35, 352.2], [1.4, 357.6], [1.5, 367], [1.6, 375.6], [1.8, 391], [2, 406], [2.2, 422], [2.4, 441]];
const MACHS = ['.4', '.5', '.6', '.7', '.8', '.9', '1.0', '1.2', '1.4', '1.6', '1.8', '2.0', '2.2', '2.4'];
const asi = inst({ id: 'asi', name: 'AIRSPEED AND MACH', x: 818, y: 176, w: 200, h: 224,
  data(S) { const a = angleOf(KTS, S.air.ias); return { a: r1(a), m: r1(a - angleOf(CARD, clamp(S.air.mach || 0, .4, 2.4))) }; }, smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    c.strokeStyle = c.fillStyle = WHITE; c.lineCap = 'butt';
    const tick = (deg, r0, r, w) => { c.lineWidth = w; path(c, at(AS, deg, r0), at(AS, deg, r)); c.stroke(); };
    c.save(); c.translate(0, AS[1]); c.scale(1, 1.05); c.translate(0, -AS[1]);       // the dial is a little taller than wide
    wedge(c, AS, 127, 353.6, 58, 97); c.clip();
    for (let m = 40; m <= 240; m += m < 100 ? 2 : 5) {
      const t = angleOf(CARD, m / 100) + d.m;
      if (t % 360 < 120 && t < 480) continue;
      m % 10 ? tick(t, m < 100 ? 83 : 81, 93, 2.2) : tick(t, 78, 93.6, 2.5);
    }
    { const t = 312 + d.m, [x, y] = at(AS, t, 0); c.save(); c.translate(x, y); c.rotate(t * RAD); path(c, [-6.4, -95.5], [6.4, -95.5], [1.2, -77], [-1.2, -77]); c.closePath(); c.fill(); c.restore(); }
    for (const m of MACHS) {
      const t = angleOf(CARD, +m) + d.m;
      if (t % 360 < 115 && t < 475) continue;
      c.save(); c.translate(...at(AS, t - 2, m < 1.3 ? 71 : 68)); c.rotate((t + 90) * RAD); put(A, 'm' + m.replace('.', ''), 0, 0); c.restore();
    }
    c.restore();
    /* the window in the disc */
    c.save(); wedge(c, AS, d.a - 31, d.a + 33, 27, 57.4); c.clip();
    for (let v = 200; v <= 850; v += v < 400 ? 10 : 50) { const t = angleOf(KTS, v); if (Math.abs(apart(t, d.a)) < 45) tick(t, v % 50 ? 48 : 46.6, 56.6, 2.4); }
    for (const v of [30, 40, 50, 60, 70, 80]) { const t = angleOf(KTS, v * 10) - 6; if (Math.abs(apart(t, d.a)) < 60) put(A, 'k' + v, ...at(AS, t, 36.4)); }
    c.restore();
    A.put('asiT', { rot: d.a - 220.4 });
    c.save(); c.translate(...AS); c.rotate(d.a * RAD);
    path(c, [0, -91], [2.6, -82], [3.2, -76.4], [6.6, -72.4], [3.2, -72.6], [3.4, -62], [0, -55], [-3.4, -62], [-3.2, -72.6], [-6.6, -72.4], [-3.2, -76.4], [-2.6, -82]); c.closePath(); c.fill(); c.restore();
    shade(c, () => A.put('asiShade'));
    behind(c, () => A.face('asi'));
  },
  read: S => S.air.ias.toFixed(0) + ' kt' + (S.air.mach > .5 ? `, Mach ${S.air.mach.toFixed(2)}` : '') });

/* ---------------- the attitude ball ----------------
   A ball 334 pixels across behind a round window, with the headings round it. The aeroplane, the
   arms of the bars and the bank marks are fixed. Without power its two flags drop in, and OFF. */
const AD = [1267.5, 369.5], BALL = 166.8, SKY = 'rgb(218,215,208)', SOIL = 'rgb(88,84,76)', INK = 'rgb(38,37,35)', PALE = 'rgb(176,172,160)';
const adi = inst({ id: 'adi', name: 'ATTITUDE DIRECTOR INDICATOR (ADI)', x: 1124, y: 236, w: 290, h: 322,
  data: S => own.adiOn(S) ? { off: 0, bank: r1(S.air.bank), pitch: r1(clamp(S.air.pitch, -80, 80)), hdg: r1(S.air.hdg), turn: S.air.ias > 60 ? r1(clamp(S.air.bank * .75, -17, 17)) : 0 } : { off: 1, bank: 0, pitch: 0, hdg: 0, turn: 0 },
  smooth: { bank: 6, pitch: 6, turn: 6 },
  draw(c, d, A) {
    A.face('adi');
    c.save();
    c.beginPath(); c.ellipse(...AD, 113.4, 114.4, 0, 0, 7); c.clip();
    c.save(); c.translate(...AD); c.rotate((1.3 - d.bank) * RAD);
    const sp = Math.sin(d.pitch * RAD), cp = Math.cos(d.pitch * RAD);
    /* a place on the ball: degrees right of the nose, and up */
    const on = (h, e) => { h *= RAD; e *= RAD; const k = Math.cos(e) * Math.cos(h); return [BALL * Math.cos(e) * Math.sin(h), -BALL * (Math.sin(e) * cp - k * sp), Math.sin(e) * sp + k * cp]; };
    const go = (P, w, ink) => { c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); let up = true; for (const [h, e] of P) { const [x, y, z] = on(h, e); if (z < .05) { up = true; continue; } up ? c.moveTo(x, y) : c.lineTo(x, y); up = false; } c.stroke(); };
    const round = (h0, h1, e, w, ink) => go(Array.from({ length: Math.max(2, Math.ceil(Math.abs(h1 - h0) / 6) + 1) }, (_, i, l) => [h0 + (h1 - h0) * i / Math.max(1, Math.ceil(Math.abs(h1 - h0) / 6)), e]), w, ink);
    const print = (name, h, e, k = 1) => { const [x, y, z] = on(h, e); if (z < .25) return; const a = on(h + 1, e), b = on(h, e + 1), s = BALL * RAD; c.save(); c.transform((a[0] - x) / s / Math.cos(e * RAD) * k, (a[1] - y) / s / Math.cos(e * RAD) * k, (x - b[0]) / s * k, (y - b[1]) / s * k, x, y); put(A, name, 0, 0); c.restore(); };
    const edge = e => { const P = []; for (let h = -90; h <= 90; h += 6) { const [x, y] = on(h, e); P.push([x, y]); } return P; };
    const over = (e, ink) => { const P = edge(e); c.fillStyle = ink; path(c, [-200, P[0][1]], ...P, [200, P[P.length - 1][1]], [200, -260 - Math.abs(P[0][1])], [-200, -260 - Math.abs(P[0][1])]); c.closePath(); c.fill(); };
    c.fillStyle = SOIL; c.fillRect(-130, -130, 260, 260);
    over(-.7, 'rgb(228,225,216)');
    const near = Math.round(d.hdg / 10) * 10;
    for (let h = near - 90; h <= near + 90; h += 10) if (((h % 20) + 20) % 20 === 0) { c.fillStyle = 'rgb(222,219,210)'; const P = [[h, 0], [h + 10, 0], [h + 10, -2.1], [h, -2.1]].map(([x, e]) => on(x - d.hdg, e)); if (P.every(p => p[2] > .1)) { path(c, ...P); c.closePath(); c.fill(); } }
    over(1.1, SKY);
    round(-88, 88, 1.35, 2.2, INK);
    for (let h = near - 80; h <= near + 80; h += 5) {
      const x = h - d.hdg, ten = h % 10 === 0;
      go([[x, 1.6], [x, ten ? 3.8 : 2.7]], 1.4, 'rgb(90,88,84)');
      const n = ((h / 10 % 36) + 36) % 36;
      if (ten && h % 30) print('s' + n, x, 5.7);
    }
    for (let i = 0; i < 12; i++) {
      const x = ((i * 30 - d.hdg + 540) % 360 + 360) % 360 - 180;
      if (Math.abs(x) > 80) continue;
      const line = (a, b, ink) => go(Array.from({ length: 9 }, (_, k) => [x, a + (b - a) * k / 8]), ink === INK ? 1.7 : 1.9, ink);
      line(13.6, 40, INK); line(50, 80, INK);
      for (const e of [20, 40, 50, 70]) round(x - 1.9 / Math.cos(e * RAD), x + 1.9 / Math.cos(e * RAD), e, 1.9, INK);
      for (const e of [30, 60]) round(x - 4.7 / Math.cos(e * RAD), x + 4.7 / Math.cos(e * RAD), e, 2.2, INK);
      const wide = i % 3 && i !== 1 && i !== 2 ? 1 : 0;
      for (const s of [-1, 1]) round(x + s * (4.4 + wide), x + s * (6.8 + wide), 9.8, 1.5, INK);
      print('h' + i, x, 9); print('h' + i, x, 45);
      if (i % 3) { line(-4.6, -40, PALE); round(x - 1.5, x + 1.5, -10, 1.8, PALE); }
      else { line(-15, -40, PALE); for (const s of [-1, 1]) round(x + s * 5, x + s * 8.8, -11, 2.2, PALE); print('g' + i, x, -11); }
      line(-50, -80, PALE); if (!(i % 3)) print('g' + i, x, -45);
      for (const e of [-20, -40, -50]) round(x - 1.9 / Math.cos(e * RAD), x + 1.9 / Math.cos(e * RAD), e, 1.9, PALE);
      for (const e of [-30, -60]) round(x - 4.7 / Math.cos(e * RAD), x + 4.7 / Math.cos(e * RAD), e, 2.2, PALE);
    }
    c.restore();
    /* the arms and the little aeroplane */
    c.lineJoin = c.lineCap = 'round';
    for (const P of [[[1150, 383], [1198.6, 379.6], [1202.4, 374.4]], [[1330.8, 377], [1334.6, 381.6], [1388, 388.2]]]) { path(c, ...P); c.strokeStyle = 'rgba(62,59,53,.5)'; c.lineWidth = 5.4; c.stroke(); c.strokeStyle = 'rgb(86,83,75)'; c.lineWidth = 3; c.stroke(); }
    const plane = () => { path(c, [1200.6, 371.8], [1247.6, 372.8]); c.stroke(); path(c, [1290.6, 374], [1334, 375.2]); c.stroke(); };
    const w = () => { path(c, [1238, 373], [1247.6, 383.4], [1251.6, 384.4], [1255.4, 382.6], [1266.4, 371.6], [1278, 383.6], [1281.8, 385.4], [1285.8, 383.8], [1296, 374]); c.stroke(); };
    c.strokeStyle = 'rgba(84,80,70,.3)'; c.lineWidth = 5.2; plane(); c.lineWidth = 4; w();
    c.strokeStyle = 'rgb(236,232,221)'; c.lineWidth = 2.2; w(); c.lineWidth = 3.1; plane();
    c.lineCap = 'butt';
    /* light: the shadow of the coaming over the top, and the rim */
    let g = c.createLinearGradient(0, 254, 0, 316);
    [[0, .74], [.2, .69], [.42, .64], [.5, .55], [.6, .32], [.7, .13], [.82, .05], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(24,33,42,${a})`)); c.fillStyle = g; c.fillRect(1150, 250, 236, 70);
    g = c.createRadialGradient(1273, 369, 62, 1267.5, 369.5, 115);
    [[0, 0], [.42, .04], [.68, .16], [.85, .36], [1, .66]].forEach(([p, a]) => g.addColorStop(p, `rgba(26,27,28,${a})`)); c.fillStyle = g; c.fillRect(1150, 250, 236, 240);
    c.restore();
    c.strokeStyle = 'rgba(24,24,22,.8)'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(...AD, 113.2, 114.2, 0, 0, 7); c.stroke();
    A.put('rollB', { rot: -d.bank - 19.8 }); A.put('rollT', { rot: -d.bank - 21.4 });
    /* turn and slip */
    put(A, 'slip', 1260.2, 525.6); put(A, 'slipL', 1251.2, 525); put(A, 'slipL', 1269.6, 525.4);
    put(A, 'turn', 1261 + d.turn, 545.6 - Math.abs(d.turn) * .02);
    if (!d.off) return;
    const flag = (ink, ...P) => { c.fillStyle = ink; path(c, ...P); c.closePath(); c.fill(); };
    const [x, y] = AD, arc = (a0, a1, r0, r) => [...Array(7)].map((_, i) => at(AD, a0 + (a1 - a0) * i / 6, r)).concat([...Array(7)].map((_, i) => at(AD, a1 + (a0 - a1) * i / 6, r0)));
    c.save(); c.filter = `blur(${.7 * c.getTransform().a}px)`;
    flag('rgb(192,54,56)', ...arc(231, 258, 115.5, 133));                                  // OFF, at the lower left
    flag('rgb(188,50,54)', [x - 144, y - 30], [x - 134, y - 33], [x - 121, y - 31], [x - 117, y - 20], [x - 120, y - 9], [x - 131, y - 6], [x - 142, y - 8]);
    flag('rgb(98,28,34)', ...arc(-13, 9, 116, 129));
    c.restore();
    c.save(); c.translate(...at(AD, 244.5, 124.4)); c.rotate(64.5 * RAD); put(A, 'fOff', 0, 0); c.restore();
  },
  read: S => own.adiOn(S) ? attitude(S) : 'OFF flag' });

/* ---------------- altimeter ----------------
   The hand goes round once in a thousand feet; the drums give the ten thousands, thousands and hundreds. */
const FEET = [[0, 2.6], [50, 21.2], [100, 39.4], [150, 56.8], [200, 73.5], [250, 90.5], [300, 108.3], [350, 126.3], [400, 145.4], [450, 164.6], [500, 184], [550, 202.4], [600, 219.4], [650, 236.4], [700, 253.3], [750, 269.8], [800, 286.7], [850, 305], [900, 323.7], [950, 343.4], [1000, 362.6]];
const carry = (v, unit) => Math.floor(v / unit) + clamp((v % unit - unit + 100) / 100, 0, 1);         // a drum turns over while the one after it goes from nine to nought
const alt = inst({ id: 'alt', name: 'ALTIMETER', x: 1512, y: 172, w: 252, h: 252,
  data: S => ({ alt: Math.round(Math.max(0, S.air.alt)), off: !S.power || S.stbyAlt ? 1 : 0 }), smooth: { alt: 6 },
  draw(c, d, A) {
    const v = d.alt;
    A.face('alt');
    const roll = (box, dark, fn) => inside(c, box, () => { fn(); const [[, y0], , [, y1]] = box, g = c.createLinearGradient(0, y0, 0, y1); [[0, .62 * dark], [.16, .2 * dark], [.4, 0], [.7, 0], [.88, .16 * dark], [1, .42 * dark]].forEach(([p, a]) => g.addColorStop(p, `rgba(16,16,13,${a})`)); c.fillStyle = g; c.fillRect(1540, y0, 90, y1 - y0); });
    const drum = (x, at, w = 15.6) => { for (const k of [-1, 0, 1]) A.drum('d1000', at + k, [x, 291.6 + k * 20.5, w, 20.5]); };
    roll([[1549.6, 287.4], [1569.4, 287.4], [1568.6, 315.6], [1548.6, 315.6]], 1, () => { c.fillStyle = 'rgb(52,50,46)'; c.fillRect(1546, 284, 30, 34); drum(1551, carry(v, 10000)); });
    roll([[1573.4, 287.4], [1593.4, 287.4], [1592.4, 315.6], [1572.4, 315.6]], 1, () => { c.fillStyle = 'rgb(52,50,46)'; c.fillRect(1570, 284, 26, 34); drum(1575.4, carry(v, 1000)); });
    roll([[1600, 273.8], [1616.6, 274], [1613.8, 327.6], [1597, 327.4]], .55, () => { for (const k of [-1, 0, 1]) A.drum('d100', v / 100 + k, [1597, 288.4 + k * 27.4, 20, 27.4]); });
    if (d.off) {
      c.fillStyle = 'rgb(158,46,48)'; c.fillRect(1567, 253, 38.4, 14.6);
      put(A, 'stby', 1586.4, 260.6);
      const g = c.createLinearGradient(0, 252, 0, 268); [[0, .55], [.25, .08], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(20,8,8,${a})`)); c.fillStyle = g; c.fillRect(1566.4, 252, 39.6, 16);
    }
    A.put('altN', { rot: angleOf(FEET, v % 1000) - 79.4 });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' + (!S.power || S.stbyAlt ? ', STBY flag' : '') });

/* ---------------- angle of attack ---------------- in units; round the wrong way */
const AO = [[0, 271.2], [1, 262.6], [2, 253.6], [3, 244.4], [4, 235.1], [5, 226.3], [6, 217.7], [7, 208.8], [8, 200.6], [9, 191.7], [10, 183], [11, 174.2], [12, 165.4], [13, 157], [14, 148.3], [15, 140.3], [16, 131], [17, 122.7], [18, 113.6], [19, 104],
  [20, 94.7], [21, 86.4], [22, 77.4], [23, 67.3], [24, 57.7], [25, 49.2], [26, 39.2], [27, 30.2], [28, 20.9], [29, 11.8], [30, 1.9]];
const aoa = inst({ id: 'aoaG', name: 'ANGLE OF ATTACK', x: 884, y: 428, w: 158, h: 158,
  data: S => ({ a: r1(angleOf(AO, own.aoa(S))), off: S.power ? 0 : 1 }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face('aoa');
    if (d.off) inside(c, [[996.4, 488], [1005.6, 488], [1006.6, 513], [998.4, 513.6]], () => {
      c.fillStyle = 'rgb(186,52,44)'; c.fillRect(994, 486, 15, 30);
      const g = c.createLinearGradient(995, 0, 1007, 0); g.addColorStop(0, 'rgba(20,8,8,.6)'); g.addColorStop(.3, 'rgba(20,8,8,.05)'); g.addColorStop(1, 'rgba(20,8,8,.2)'); c.fillStyle = g; c.fillRect(994, 486, 15, 30);
      const v = c.createLinearGradient(0, 487, 0, 493); v.addColorStop(0, 'rgba(20,8,8,.6)'); v.addColorStop(1, 'rgba(20,8,8,0)'); c.fillStyle = v; c.fillRect(994, 486, 15, 8);
    });
    A.put('aoaN', { rot: d.a - 202.4 });
  },
  read: S => !S.power ? 'no power, OFF flag' : own.aoa(S).toFixed(1) + ' units' });

/* ---------------- HSI ----------------
   The card is the photographed one, taken at 264, turned under the fixed line, and so are the course
   needle and the bearing marks: the waypoint is always where it was. */
const HS = [1252, 769];
/* the course needle: in the photo it runs into the fixed line, so it is drawn, on its own outline */
const needleOf = c => { c.fillStyle = 'rgb(227,224,213)'; path(c, [1263.6, 688.2], [1267.8, 696.8], [1264.6, 701.4], [1258.4, 736], [1253, 771], [1246.8, 810], [1240.8, 843.4], [1238, 843], [1242, 809], [1247.6, 770], [1253.8, 735], [1261, 700.8], [1259.4, 695.6]); c.closePath(); c.fill(); };
const hsi = inst({ id: 'hsi', name: 'HORIZONTAL SITUATION INDICATOR (HSI)', x: 1088, y: 622, w: 336, h: 312,
  data: S => ({ hdg: S.power ? r1(S.air.hdg) : 0, mode: S.power ? own.hsiMode(S) : '' }), smooth: { hdg: 6 },
  draw(c, d, A) {
    A.face('hsi');
    const turned = fn => { c.save(); c.translate(...HS); c.scale(1, .976); c.rotate((264 - d.hdg) * RAD); c.scale(1, 1 / .976); c.translate(-HS[0], -HS[1]); fn(); c.restore(); };
    turned(() => { c.save(); c.beginPath(); c.ellipse(...HS, 113.4, 110.6, 0, 0, 7); c.moveTo(HS[0] + 84.8, HS[1]); c.ellipse(...HS, 84.8, 82.8, 0, 0, 7); c.clip('evenodd'); A.face('hsiRing'); c.restore(); A.put('hsiBar'); A.put('hsiCrs'); needleOf(c); A.put('hsiBrg'); A.put('hsiBug'); });
    const fixed = (w, ink, ...P) => { path(c, ...P); c.lineWidth = w; c.strokeStyle = ink; c.stroke(); };
    fixed(3.7, 'rgb(227,224,213)', [1230.6, 769.2], [1269.4, 772.6]); fixed(3.7, 'rgb(227,224,213)', [1241.6, 786], [1256.6, 787.8]);
    fixed(3.4, 'rgba(50,48,42,.35)', [1256.9, 629.4], [1244.7, 905.6]); fixed(2.4, 'rgb(212,209,197)', [1256.4, 629], [1244.2, 905.6]);
    if (d.mode !== 'NAV') { A.face('navDim'); A.face('miles0'); }
    const lit = { NAV: 'hsi_nav', MAN: 'hsi_man', TAC: 'hsi_tac', ILS: 'hsi_ils' }[d.mode];
    if (lit) { A.put(lit); c.globalCompositeOperation = 'screen'; c.filter = 'blur(2px)'; A.put(lit, { alpha: .45 }); c.filter = 'none'; c.globalCompositeOperation = 'source-over'; }
  },
  read: S => !S.power ? 'no power' : 'heading ' + String(Math.round((S.air.hdg % 360 + 360) % 360)).padStart(3, '0') + (own.hsiMode(S) ? ', ' + own.hsiMode(S) : '') });

/* ---------------- climb ---------------- */
const VS = [[-6000, 100.8], [-5500, 106.9], [-5000, 111.1], [-4500, 118.7], [-4000, 125.9], [-3500, 134.4], [-3000, 143.1], [-2500, 155.7], [-2000, 166.8], [-1500, 188.5], [-1000, 209], [-900, 214.5], [-800, 220.3], [-700, 226.6], [-600, 232.2], [-500, 237.7],
  [-400, 245], [-300, 252.6], [-200, 259.3], [-100, 266.5], [0, 273], [100, 279.8], [200, 286.2], [300, 292.6], [400, 298.7], [500, 305], [600, 312.3], [700, 319.3], [800, 327.2], [900, 334], [1000, 341.6], [1500, 361.6], [2000, 382.6], [2500, 392.3],
  [3000, 401.9], [3500, 410], [4000, 415.7], [4500, 424], [5000, 431.3], [5500, 436], [6000, 440.8]];
const vvi = needle({ id: 'vvi', view, name: 'VERTICAL VELOCITY', x: 1560, y: 478, w: 172, h: 168, art, face: 'vvi',
  hands: [{ put: 'vviN', home: 81, scale: VS, value: S => S.air.vs }], read: S => S.air.vs.toFixed(0) + ' ft/min' });

/* ---------------- the standby ball ---------------- a drum for pitch, that leans with the bank */
const SA = [1626, 781], DRUM = 105;
const sai = inst({ id: 'sai', name: 'STANDBY ATTITUDE INDICATOR', x: 1524, y: 700, w: 194, h: 166,
  data: S => own.saiOn(S) ? { off: 0, bank: r1(S.air.bank), pitch: r1(clamp(S.air.pitch, -60, 60)) } : { off: 1, bank: 0, pitch: 0 }, smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    c.save();
    c.beginPath(); c.ellipse(...SA, 65, 58.4, .06, 0, 7); c.clip();
    c.fillStyle = 'rgb(27,25,22)'; c.fillRect(1550, 710, 150, 140);
    c.save(); c.translate(...SA); c.rotate((3.2 - d.bank) * RAD);
    c.save(); c.beginPath(); c.rect(-52.5, -80, 105, 160); c.clip();
    const Y = e => -DRUM * Math.sin((e - d.pitch) * RAD), y0 = Y(0);
    let g = c.createLinearGradient(0, y0 - 40, 0, y0); g.addColorStop(0, 'rgb(223,220,214)'); g.addColorStop(.7, 'rgb(226,221,212)'); g.addColorStop(1, 'rgb(232,221,204)');
    c.fillStyle = g; c.fillRect(-54, -90, 108, 180);
    g = c.createLinearGradient(0, y0, 0, y0 + 60); g.addColorStop(0, 'rgb(84,75,65)'); g.addColorStop(1, 'rgb(52,46,40)'); c.fillStyle = g; c.fillRect(-54, y0, 108, 190);
    const bar = (e, a, b, w, ink) => { c.fillStyle = ink; c.fillRect(a, Y(e) - w / 2, b - a, w); };
    const S1 = 'rgb(108,105,97)', G1 = 'rgb(214,200,166)';
    for (let e = -90; e <= 90; e += 5) {
      if (!e || Math.abs(e - d.pitch) > 48) continue;
      const up = e > 0, ink = up ? S1 : G1, k = up ? 'u' : 'd', a = Math.abs(e);
      if (a % 30 === 0) { bar(e, -46, -19, 1.4, ink); bar(e, 19, 46, 1.4, ink); bar(e, -5, 5, 1.4, ink); put(A, 'a' + k + a / 30 * 3, -12.4, Y(e)); put(A, 'a' + k + '0', 12.4, Y(e)); }
      else if (a % 10 === 0) bar(e, -48, 48, up ? 1.4 : 2, ink);
      else { bar(e, -4.6, 4.6, up ? 1.4 : 1.8, ink); if (a === 15) { put(A, up ? 'aCLI' : 'aDI', up ? -19.6 : -16, Y(e)); put(A, up ? 'aMB' : 'aVE', up ? 17.6 : 17, Y(e)); } }
    }
    c.fillStyle = S1; c.fillRect(-.7, -90, 1.4, 90 + y0 - 4); c.fillStyle = G1; c.fillRect(-1.1, y0 + 4, 2.2, 90);
    c.restore();
    g = c.createLinearGradient(0, -58, 0, 58); [[0, .62], [.14, .3], [.28, .04], [.72, 0], [.88, .3], [1, .6]].forEach(([p, a]) => g.addColorStop(p, `rgba(20,18,16,${a})`)); c.fillStyle = g; c.fillRect(-53, -60, 106, 120);
    c.restore();
    /* the wings and the dot */
    c.save(); c.translate(1626.4, 778.6); c.rotate(3.2 * RAD);
    for (const [ink, m] of [['rgba(60,54,44,.3)', .8], ['rgb(236,233,223)', 0]]) {
      c.fillStyle = ink;
      c.fillRect(-46 - m, -2.4 - m, 27.4 + 2 * m, 4.8 + 2 * m); c.fillRect(20 - m, -2.4 - m, 27 + 2 * m, 4.8 + 2 * m); c.beginPath(); c.arc(0, 0, 4.7 + m, 0, 7); c.fill(); }
    c.restore();
    g = c.createRadialGradient(...SA, 48, ...SA, 66); g.addColorStop(0, 'rgba(18,16,14,0)'); g.addColorStop(.7, 'rgba(18,16,14,.16)'); g.addColorStop(1, 'rgba(18,16,14,.6)'); c.fillStyle = g; c.fillRect(1550, 710, 150, 140);
    c.restore();
    if (!d.off) return;
    c.save(); c.shadowColor = 'rgba(12,10,8,.55)'; c.shadowBlur = 3; c.shadowOffsetX = 1; c.shadowOffsetY = 1.5; c.filter = `blur(${.5 * c.getTransform().a}px)`;
    const red = c.createLinearGradient(1580, 754, 1550, 820); red.addColorStop(0, 'rgb(203,72,66)'); red.addColorStop(1, 'rgb(172,48,48)'); c.fillStyle = red; c.beginPath(); c.moveTo(1563, 754.6); c.lineTo(1584, 755.4); c.quadraticCurveTo(1563, 772, 1556.4, 799); c.lineTo(1552.6, 820); c.lineTo(1547.6, 819.4); c.quadraticCurveTo(1550, 782, 1563, 754.6); c.fill();
    c.restore();
  },
  read: S => own.saiOn(S) ? attitude(S) : 'caged' });

/* ---------------- radar altimeter ---------------- off, and above 5000 ft, the needle is behind the mask at the top */
const RA = [691.5, 303];
const RAD_FT = [[0, 1], [10, 10], [20, 18.6], [30, 25.7], [40, 33.4], [50, 41.2], [60, 47.9], [70, 55], [80, 62], [90, 68.4], [100, 73.8], [110, 81], [120, 87], [130, 91], [140, 96.4], [150, 101.6], [160, 106.4], [170, 110.6], [180, 115.6], [190, 119.6], [200, 123.8], [250, 140],
  [300, 151], [350, 163.4], [400, 173], [450, 181], [500, 188.4], [600, 200.6], [700, 210.4], [800, 218], [900, 224.8], [1000, 231.6], [1100, 238.6], [1200, 244.4], [1300, 249], [1400, 253], [1500, 255.8], [1600, 258.8], [1700, 261.4], [1800, 264], [1900, 266.4], [2000, 268.8],
  [2500, 285.4], [3000, 299.6], [3500, 310.6], [4000, 317.8], [5000, 326.6]];
const radAlt = inst({ id: 'radAltG', name: 'RADAR ALTIMETER', x: 596, y: 206, w: 182, h: 200,
  data: S => { const on = own.radAltOn(S); return { a: on && S.air.alt - S.air.ground < 5000 ? r1(angleOf(RAD_FT, own.radAlt(S))) : on ? 356.4 : -3.6, on: on ? 1 : 0, bug: on ? 73.8 : 1, low: S.caution.lowAlt ? 1 : 0 }; }, smooth: { a: 5, bug: 5 },
  draw(c, d, A) {
    A.put('raBug', { rot: d.bug - 1 }); 
    A.put('raN', { rot: d.a + 3.6 });
    /* both were photographed in the shadow at the top: the sun is on them lower down */
    c.globalCompositeOperation = 'source-atop';
    let g = c.createLinearGradient(690, 262, 696, 292); g.addColorStop(0, 'rgba(232,229,218,0)'); g.addColorStop(1, 'rgba(232,229,218,.86)'); c.fillStyle = g; c.fillRect(596, 206, 182, 200);
    c.globalCompositeOperation = 'source-over';
    behind(c, () => { if (d.on) A.face('raOn'); A.face('ra'); });
    if (d.low) { g = c.createRadialGradient(749, 382, 1, 749, 384, 17); g.addColorStop(0, 'rgba(255,214,196,.95)'); g.addColorStop(.3, 'rgba(255,70,48,.9)'); g.addColorStop(.62, 'rgba(236,36,26,.5)'); g.addColorStop(1, 'rgba(220,30,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(749, 384, 17, 0, 7); c.fill(); }
  },
  read: S => !own.radAltOn(S) ? 'OFF flag' : Math.round(own.radAlt(S)) + ' ft' + (S.caution.lowAlt ? ', LOW ALT light' : '') });

/* ---------------- a missile is ready ---------------- */
const LIT = '#86d3ee';
const words = [{ lamp: 'heat1', words: 'H|E|A|T', at: [816.6, 652], w: 13, h: 46, turn: 2, px: 12.4 }, { lamp: 'heat2', words: 'H|E|A|T', at: [842, 653.4], w: 13, h: 46, turn: 2, px: 12.4 },
  { lamp: 'heat3', words: 'H|E|A|T', at: [1006, 660.4], w: 13, h: 46, turn: 3, px: 12.4 }, { lamp: 'heat4', words: 'H|E|A|T', at: [1031, 661.6], w: 13, h: 46, turn: 3, px: 12.4 },
  { lamp: 'rdr4', words: 'RDR', at: [890.8, 643.6], w: 44, h: 20, turn: 3, px: 13 }, { lamp: 'rdr3', words: 'RDR', at: [890.6, 668.4], w: 44, h: 20, turn: 3, px: 13 },
  { lamp: 'rdr6', words: 'RDR', at: [952.8, 646.4], w: 44, h: 20, turn: 3, px: 13 }, { lamp: 'rdr7', words: 'RDR', at: [952.8, 671.6], w: 44, h: 20, turn: 3, px: 13 },
  { lamp: 'clTk', words: 'CL||TK', at: [915, 762], w: 34, h: 50, turn: 2, px: 14 }].map(i => ({ ink: LIT, ...i }));
const lights = captions({ id: 'mslLts', view, name: 'MISSILE STATUS LIGHTS', art, items: words, none: 'all dark' });
const msl = { ...lights, x: 804, y: 618, w: 240, h: 176, draw(c, d, A) { A.face('msl'); A.face('cltk'); lights.draw(c, d, A); },
  read: S => ['heat1', 'heat2', 'rdr4', 'rdr3', 'rdr6', 'rdr7', 'heat3', 'heat4', 'clTk'].filter(k => S.caution[k]).map(k => k === 'clTk' ? 'CL TK' : k.startsWith('heat') ? 'HEAT ' + k[4] : 'RDR').join(', ') || 'all dark' };

/* ============================================================
   ONLY TO LOOK RIGHT
   ============================================================ */
/* The gear handle hangs in front of the sub-panel when it is down, and an instrument lies over the
   switches: what the red wheel covers is left out. This is its outline there. */
const KNOB = [[143, 453.6], [160, 455.6], [187, 464], [217, 474], [233, 481], [248, 492], [259.6, 509], [264.6, 530], [264.6, 553], [260, 580], [252, 606], [238, 630], [220, 653], [200, 672], [182, 682], [163, 686], [147, 683.4], [127, 676], [83, 663.6], [62, 653], [47, 633], [39, 610], [37, 587], [40, 563], [47, 537], [60, 507], [80, 482.6], [103, 466], [123, 456.6]].map(([x, y]) => [x + 24, y + 224]);
const besideKnob = (c, down) => { if (!down) return; c.beginPath(); c.rect(0, 0, 400, 1080); KNOB.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip('evenodd'); };
const down = S => S.sw.gear === 'down' ? 1 : 0;

const gearWord = inst({ id: 'gearInd_front', name: 'LANDING GEAR WINDOWS', x: 12, y: 718, w: 130, h: 58, deco: true,
  data: S => ({ w: own.wheel(S), k: down(S) }),
  draw(c, d, A) {
    if (d.w === 'UP') return;
    c.save(); besideKnob(c, d.k);
    for (const [face, x, y] of [['gN', 41, 746], ['gR', 113, 745]]) {
      A.face(face);
      c.save(); c.translate(x, y);
      if (d.w === 'DOWN') { c.fillStyle = 'rgba(86,86,84,.9)'; for (const P of [[[-6, -12.4], [-4.4, -10], [-1.5, -8.8], [-1.7, 4.6], [-3.2, 4.6], [-6.6, -4.7]], [[.3, -9.4], [4.3, -8.8], [2.6, 6.6], [-1.4, 6]], [[5.6, -7.4], [10.8, -7.5], [10, -4], [6.2, 6.2], [3.8, 6]]]) { path(c, ...P); c.closePath(); c.fill(); } }
      else { c.beginPath(); c.arc(0, 0, 21.6, 0, 7); c.clip(); c.rotate(-48 * RAD); c.fillStyle = 'rgba(88,88,86,.9)'; for (let i = -3; i <= 3; i++) c.fillRect(-26, i * 8.4 - 2, 52, 4); }
      c.restore();
    }
    c.restore();
  } });

const PSI = [[0, 76.3], [10, 135.8], [20, 202.5], [30, 271], [40, 338.6], [50, 400]];
const pump = (id, k, x, name) => inst({ id, name, x: Math.max(0, x - 58), y: 862, w: Math.min(116, x + 58), h: 118, deco: true,
  data: S => ({ a: r1(angleOf(PSI, own.boost(S, k))), k: down(S) }), smooth: { a: 5 },
  draw(c, d, A) { c.save(); besideKnob(c, d.k); A.face(k === 'R' ? 'boR' : 'boL'); A.put('boN', { rot: d.a - 274.2, dx: x - 163.5 }); c.restore(); } });

const tas = inst({ id: 'tas_front', name: 'TRUE AIRSPEED', x: 500, y: 118, w: 68, h: 42, deco: true,
  data: S => ({ v: S.power ? Math.round(S.air.tas || 0) : 0 }), smooth: { v: 5 },
  draw(c, d, A) {
    const roll = n => { const u = 10 ** n, v = d.v / u; return n ? Math.floor(v) + clamp((v % 1 - 1) * u + 1, 0, 1) : v; };
    A.face('tas');
    [512, 526.4, 541, 555.6].forEach((x, i) => A.drum('tasD', roll(3 - i), [x - 5.8, 131.4, 11.6, 15]));
  } });

const edge = (id, name, box, face, put, home, scale, value) => ({ ...needle({ id, view, name, ...box, art, face, hands: [{ put, home, scale, value }] }), deco: true });
const L = S => S.eng.L;
const dials = [
  edge('ffL_front', 'LEFT FUEL FLOW', { x: 1814, y: 338, w: 106, h: 168 }, 'ff', 'ffN', 313.6, [[0, 5], [1000, 86], [2000, 163], [2300, 188.4], [2500, 205.8], [2800, 230.6], [3000, 245.6], [4000, 254], [5000, 263.3], [6000, 272], [7000, 281], [8000, 290.4], [9000, 300.6], [10000, 310.9], [11000, 321], [12000, 332.3]], S => own.flow(S, 'L')),
  edge('egtL_front', 'LEFT EXHAUST TEMPERATURE', { x: 1789, y: 712, w: 131, h: 164 }, 'egt', 'egtN', 278, [[0, 116], [100, 143.9], [200, 159.4], [300, 188.7], [400, 217.2], [500, 240.4], [600, 263.7], [700, 284], [800, 305.5], [900, 326.5], [1000, 351.5], [1100, 377.9], [1200, 402]], S => own.egt(S, 'L')),
  edge('nozL_front', 'LEFT NOZZLE POSITION', { x: 1780, y: 884, w: 140, h: 162 }, 'noz', 'nozN', 329.4, [[0, 412.3], [25, 382.6], [50, 362.6], [75, 342.6], [100, 315.6]], S => own.nozzle(S, 'L')),
];
const RPM = [[0, 5.3], [10, 29], [20, 55.4], [30, 81], [40, 107], [50, 134], [60, 162.4], [70, 193], [80, 220], [90, 247.6], [100, 271.4], [110, 295]];
const rpm = inst({ id: 'rpmL_front', name: 'LEFT RPM', x: 1801, y: 512, w: 119, h: 170, deco: true,
  data: S => ({ n: r2(L(S).n2) }), smooth: { n: 5 },
  draw(c, d, A) { A.face('rpm'); A.put('rpmS', { rot: d.n % 10 * 36 }); put(A, 'ffN', 1889, 596.6, { rot: angleOf(RPM, d.n) - 313.6 }); } });

/* the GUN station button is worked on the photo called fight; here it is only seen to be lit, and ARM under it */
const gunSta = inst({ id: 'gunSta_front', name: 'GUN STATION LIGHT', x: 566, y: 442, w: 64, h: 60, deco: true, data: S => { const on = S.power && S.sw.gunSta === 'on'; return { on: on ? 1 : 0, arm: on && S.sw.masterArm === 'arm' ? 1 : 0 }; },
  draw(c, d) {
    if (!d.on) return;
    c.save(); c.shadowColor = 'rgba(130,240,140,.8)'; c.shadowBlur = 6; c.fillStyle = 'rgba(150,240,150,.72)'; path(c, [573, 448.6], [619.6, 449.6], [619.4, 474.4], [572.4, 473.4]); c.closePath(); c.fill(); c.shadowBlur = 0;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 18px Arial,Helvetica,sans-serif'; c.fillStyle = 'rgb(20,34,22)'; c.fillText('GUN', 595.6, 462.2);
    if (d.arm) { c.fillStyle = c.shadowColor = '#e8b04c'; c.shadowBlur = 4; c.fillText('ARM', 595.6, 486.4); }
    c.restore();
  } });

export const gauges = [asi, adi, alt, aoa, hsi, vvi, sai, radAlt, msl, gunSta, gearWord, pump('boostGR_front', 'R', 163.5, 'RIGHT BOOST PUMP PRESSURE'), pump('boostGL_front', 'L', 11.5, 'LEFT BOOST PUMP PRESSURE'), tas, ...dials, rpm];
