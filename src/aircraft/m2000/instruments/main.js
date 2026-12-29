/* ============================================================
   MIRAGE 2000C · INSTRUMENTS · THE MAIN PANEL
   Airspeed with its Mach card, altimeter, vertical speed, the standby horizon and the HSI. The radar
   screen and the weapon panels are drawn by glass.js. Only to look right: the foot of the main
   horizon and of the radar warning scope, N and Tt7, the fuel, the lamps at the gear lever, the
   autopilot's lamp, and three switches that are worked in other pictures.

   The clean faces are real: every dial is in a dozen pictures of the guide with its hands somewhere
   else. They were laid over this photo, and what does not move is what most of them agree on; the
   HSI's card is the same thing done sixteen headings round (tools/photos/m2000/main-clean, -hands).

   Each dial leans a little with the camera. `lay` takes it into a flat round one, in photo pixels,
   its middle at 0, 0; angles there are clockwise from the top, measured on the printed marks.
   ============================================================ */
import { art } from './main.art.js';
import { counter, fuelPanel, gearLts, pca, ppa, rwr, vtb } from './glass.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';

const view = 'main', RAD = Math.PI / 180, WHITE = 'rgb(227,226,218)', sin = Math.sin, cos = Math.cos;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10 || 0, r2 = v => Math.round(v * 100) / 100 || 0;
const inst = o => ({ view, kind: 'inst', art, ...o });
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const fill = (c, P, ink) => { path(c, P); c.closePath(); if (ink) c.fillStyle = ink; c.fill(); };
const stroke = (c, P, w, ink) => { path(c, P); if (ink) c.strokeStyle = ink; c.lineWidth = w; c.stroke(); };
const lay = (c, [x, y, m], fn) => { c.save(); c.transform(...m, x, y); fn(); c.restore(); };
/* a hand, cut out twice life size and pointing up, turned about its pivot */
const hand = (A, name, rot) => { const s = art.sprites[name]; if (s) A.put(name, { rot, dx: -s[6], dy: -s[7], sx: .5, sy: .5 }); };
const at = (deg, r) => [sin(deg * RAD) * r, -cos(deg * RAD) * r];

/* ---------------- airspeed ----------------
   In knots. Behind the hand a card shows through, that turns so that the hand stands at today's Mach
   number; it begins at .5 and stops a little short of it. */
const AS = [182.13, 313.21, [1.0096, .0703, .0703, .9904]];
const KTS = [[0, 5.9], [50, 13.3], [60, 19], [70, 25.1], [80, 31.7], [90, 39.6], [100, 47], [110, 55], [120, 62.6], [130, 70.9], [140, 79], [150, 87.6], [160, 94.3], [170, 102.1], [180, 109.5], [190, 116.4], [200, 124], [210, 131.9], [220, 138.3],
  [230, 145.3], [240, 151], [250, 158.4], [260, 164.1], [270, 169.7], [280, 175.5], [290, 180.9], [300, 186.1], [310, 191.6], [320, 196.4], [330, 200.7], [340, 205.8], [350, 210.8], [360, 214.9], [370, 219.3], [380, 223.5], [390, 227.6], [400, 231.8],
  [410, 235.7], [420, 239.2], [430, 243.4], [440, 247.6], [450, 250.6], [500, 266.4], [550, 283.1], [600, 298.1], [650, 312.9], [700, 326.3], [750, 338.3], [800, 351.5]];
const MACH = [[.4, -27], [.45, -13.4], [.5, 0], [.55, 13], [.6, 25.4], [.65, 36.6], [.7, 47], [.75, 56.4], [.8, 65.3], [.85, 74], [.9, 83], [.95, 91.1], [1, 98.6], [1.05, 105.8], [1.1, 112.8], [1.2, 126], [1.3, 138], [1.4, 149], [1.5, 159], [1.6, 168.4], [1.8, 185.6], [2, 201]];
const STOP = -11, SEEN = 27.5;
const asi = inst({ id: 'asi', name: 'AIRSPEED', x: 92, y: 224, w: 180, h: 180,
  data(S) { const a = angleOf(KTS, clamp(S.air.ias, 0, 800)); return { a: r1(a), m: r1(a - Math.max(STOP, angleOf(MACH, clamp(S.air.mach || 0, .4, 2)))) }; }, smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    A.face('asi');
    lay(c, AS, () => {
      c.save(); c.beginPath(); c.arc(0, 0, 53.5, (d.a - SEEN - 90) * RAD, (d.a + SEEN - 90) * RAD); c.arc(0, 0, 34, (d.a + SEEN - 90) * RAD, (d.a - SEEN - 90) * RAD, true); c.closePath(); c.clip();
      c.lineCap = 'butt'; c.strokeStyle = WHITE;
      for (let n = 10; n <= 40; n++) {
        const m = n / 20, t = d.m + angleOf(MACH, m), big = n % 2 === 0; if (Math.abs(t - d.a) > SEEN + 9) continue;
        stroke(c, [at(t, big ? 45.4 : 46.8), at(t, 52.6)], big ? 1.5 : 1.35, WHITE);
        if (!big || m > 1.05 && n % 4) continue;                            // over 1 only the even tenths have a figure
        /* the figure reads from the rim inward */
        c.save(); c.rotate((t + 90) * RAD); const o = { ink: WHITE, thick: 1.3 }, k = String(n / 2);
        c.fillStyle = WHITE; if (m < 1) { counter(c, k, [-41.4, 0], [-41.4, 0], 4.3, 6.6, o); c.beginPath(); c.arc(-45.6, 2.9, .75, 0, 7); c.fill(); } else { counter(c, k[0], [-44, 0], [-44, 0], 4.3, 6.6, o); counter(c, k[1], [-37.6, 0], [-37.6, 0], 4.3, 6.6, o); c.beginPath(); c.arc(-41.7, 2.9, .75, 0, 7); c.fill(); }
        c.restore();
      }
      c.restore();
      hand(A, 'asiN', d.a);
    });
  },
  read: S => S.air.ias.toFixed(0) + ' kt' + (S.air.mach > .5 ? `, Mach ${S.air.mach.toFixed(2)}` : '') });

/* ---------------- altimeter ----------------
   Once round for a thousand feet. The wheels: a striped flag or the ten thousands, the thousands, and
   the hundreds, of which only the even ones are written; 00 is painted on. */
const AL = [398.49, 317.7, [1.0129, .0595, .0595, .9871]], FEET = [[0, -.5], [100, 34.6], [200, 69.5], [300, 104.9], [400, 141.5], [500, 177], [600, 212], [700, 248.5], [800, 285.6], [900, 322.9], [1000, 359.5]];
const wheel = (c, P, x, y, v, n, step, o) => {                               // v on a wheel of n figures, `step` pixels apart; the higher ones come from above
  c.save(); path(c, P); c.closePath(); c.clip();
  for (let i = Math.floor(v) - 1; i <= Math.floor(v) + 2; i++) { const dy = (v - i) * step; if (Math.abs(dy) < step * 1.4) counter(c, String(o.say(((i % n) + n) % n)), [x - dy * (o.lean || 0), y + dy], [x - dy * (o.lean || 0), y + dy], o.w, o.h, { ink: WHITE, thick: o.thick }); }
  c.restore(); };
const roll = (v, from) => { const f = v % 1; return Math.floor(v) + (f < from ? 0 : (f - from) / (1 - from)); };      // a wheel that waits, and goes on with the last bit of the one before it
const alt = inst({ id: 'alt', name: 'ALTIMETER', x: 304, y: 230, w: 184, h: 176,
  data: S => ({ h: Math.round(S.air.alt) }), smooth: { h: 5 },
  draw(c, d, A) {
    A.face('alt');
    const h = Math.max(0, d.h), tens = Math.floor(h / 10000);
    if (tens < 1) A.put('stripes'); else wheel(c, [[350, 284.5], [372, 284.5], [372, 309.5], [351, 309.5]], 359.4, 296, tens, 10, 26, { say: i => i, w: 7.4, h: 19.6, thick: 2.2 });
    wheel(c, [[374, 284.8], [391.4, 285], [391.4, 317], [374.6, 317]], 383.4, 299.6, roll(h / 1000 % 10, .9), 10, 26, { say: i => i, w: 11.4, h: 19.2, thick: 2.6 });
    wheel(c, [[407.2, 285], [420.4, 285], [420.4, 309.6], [420, 317.6], [407.4, 317.6]], 414, 299, h % 1000 / 200, 5, 26, { say: i => i * 2, w: 9.4, h: 18.2, thick: 2.5 });
    lay(c, AL, () => { const t = angleOf(FEET, h % 1000); c.lineCap = 'round'; stroke(c, [at(t, 9), at(t, 42)], 1, 'rgba(104,103,99,.55)'); hand(A, 'altN', t); });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' });

/* ---------------- vertical speed ----------------
   The hand is painted on a disc, and so are the words: they go round with it */
const VS = [343.62, 131.08, [1.0045, .0506, .0506, .9955]];
const CLIMB = [[-6, -258.4], [-5, -250.2], [-4, -232.6], [-3, -207.7], [-2, -183.8], [-1.5, -166.6], [-1, -143.9], [-.5, -123.3], [0, -93.1], [.5, -61.7], [1, -39.9], [1.5, -16.8], [2, .9], [3, 25.1], [4, 49.2], [5, 66.7], [6, 75.3]];
const vsi = inst({ id: 'vsi', name: 'VERTICAL SPEED', x: 302, y: 90, w: 84, h: 82, data: S => ({ a: r1(angleOf(CLIMB, clamp(S.air.vs / 1000, -6, 6))) }), smooth: { a: 4 },
  draw(c, d, A) { A.face('vsi'); lay(c, VS, () => hand(A, 'vsiN', d.a)); },
  read: S => (Math.round(S.air.vs / 50) * 50 || 0).toLocaleString('en-US') + ' ft/min' });

/* ---------------- the standby horizon ----------------
   A drum in a square window, in a round body that rolls. Up and down it goes 2 pixels to a degree; the
   light on it stays where it is. The little airplane is on the glass. */
const SA = [615.9, 322.3], UP = 2.09, DOWN = 1.75;
const sadi = inst({ id: 'sadi', name: 'STANDBY HORIZON', x: 520, y: 244, w: 172, h: 154,
  data: S => { const on = own.sadiOn(S); return { p: on ? r1(clamp(S.air.pitch, -60, 60)) : 0, b: on ? r1(S.air.bank) : 0, f: own.sadiFlag(S) }; }, smooth: { p: 5, b: 5 },
  draw(c, d, A) {
    c.fillStyle = 'rgb(44,43,40)'; c.beginPath(); c.ellipse(615.3, 320.4, 74.8, 73.2, 0, Math.PI, 0); c.fill();      // the rim, over the edge of the sky in the photo
    c.save(); c.beginPath(); c.ellipse(615.3, 320.4, 73.6, 72, 0, Math.PI, 0); c.ellipse(616.4, 320.4, 70.6, 70.4, 0, 0, Math.PI); c.closePath(); c.clip();
    c.fillStyle = 'rgb(55,54,52)'; c.fillRect(540, 240, 152, 156);
    c.translate(...SA); c.rotate(-d.b * RAD); c.transform(1, .011, .028, 1, 0, 0);      // it leans with the camera: across .6 degrees, down 1.6
    const T = -49.2, B = 44, L = -52.2, R = 58;                                 // the window
    { const g = c.createLinearGradient(0, -74, 0, T); g.addColorStop(0, 'rgb(108,123,132)'); g.addColorStop(1, 'rgb(112,127,138)'); c.fillStyle = g; c.fillRect(-90, -90, 180, 90 + T); }
    c.fillStyle = 'rgb(56,55,53)'; c.fillRect(-90, T + .2, 90 + L, 160); c.fillRect(R, T + .2, 60, 160);
    c.save(); c.beginPath(); c.rect(L, T, R - L, B - T); c.clip();
    const y = lat => (d.p - Math.max(0, lat)) * UP - Math.min(0, lat) * DOWN, hz = y(0);
    { const g = c.createLinearGradient(0, T, 0, B); [[0, '127,142,152'], [.08, '137,152,162'], [.19, '125,141,153'], [.33, '114,131,145'], [.55, '107,121,133'], [1, '96,108,118']].forEach(([k, v]) => g.addColorStop(k, `rgb(${v})`)); c.fillStyle = g; c.fillRect(L, T, R - L, B - T); }
    c.fillStyle = 'rgb(51,50,48)'; c.fillRect(L, hz, R - L, 200);
    c.lineCap = 'butt';
    for (let k = -8; k <= 8; k++) {
      const Y = y(k * 10); if (!k || Y < T - 9 || Y > B + 9) continue;
      const X = k > 0 ? [[-54, -34.6, -43.8], [-17.6, -5.4, -11.8], [9.6, 21.8, 15.6], [39.4, 56, 47.2]] : [[-51.6, -33.2], [-15.6, -3], [11.4, 23.6], [40.4, 57.2]], ink = k > 0 ? 'rgb(222,226,226)' : 'rgb(208,206,198)';
      for (const [a, b, m] of X) { stroke(c, [[a, Y], [b, Y]], k > 0 ? 1.5 : 1.25, ink); if (k > 0) stroke(c, [[m, Y - 4.6], [m, Y + 4.8]], 1.4, ink); }
      counter(c, String(Math.abs(k)), [k > 0 ? -25.6 : -23.6, Y + (k > 0 ? .4 : .2)], [0, 0], 5.8, k > 0 ? 10.6 : 9.6, { ink, thick: 1.95 });
    }
    c.fillStyle = 'rgb(231,230,224)'; c.fillRect(L, hz - 1.7, R - L, 3.6); for (const x of [-24, 32.6]) { c.beginPath(); c.arc(x, hz + 1.7, 3, 0, Math.PI); c.fill(); }
    c.restore();
    /* its edge, and the hand under it that shows the bank on the fixed marks */
    stroke(c, [[L, T], [R, T], [R, B], [L, B], [L, T]], .8, 'rgba(20,24,28,.75)'); stroke(c, [[L, B + .6], [R, B + .6]], 1.2, 'rgba(24,23,22,.7)');
    c.transform(1, 0, .03, 1, 0, 0); c.fillStyle = 'rgb(66,65,62)'; c.fillRect(-1, 40, 2.2, 8); fill(c, [[-1.7, 49.4], [1.5, 49.4], [1.4, 67.2], [-1.5, 67.2]], 'rgb(226,224,215)');
    c.restore();
    /* the little airplane */
    c.lineCap = 'round'; c.strokeStyle = 'rgba(38,47,56,.92)'; c.lineWidth = .95; path(c, [[601, 322.2], [631.6, 322.8]]); c.stroke();
    c.beginPath(); c.moveTo(600.2, 325.4); c.bezierCurveTo(604, 342, 628.4, 342.4, 632.4, 326); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.moveTo(653.8, 325.8); c.bezierCurveTo(656.4, 332.2, 662, 335.4, 672, 335.6); c.stroke();
    fill(c, [[575.6, 318.9], [601.7, 319.3], [601.9, 324.4], [575.8, 324]], 'rgb(233,231,225)'); fill(c, [[630.6, 319.8], [656.8, 320.2], [656.9, 325.3], [630.8, 324.8]]); c.beginPath(); c.arc(615.9, 322.2, 3.4, 0, 7); c.fill();
    if (d.f) { A.face('rim'); A.put('flag'); }
  },
  read: own.sadiSays });

/* ---------------- HSI ----------------
   The card was photographed at 320. Over it the index, the wheels, the little pointer of the mode knob, the wide
   needle and the thin one, which in every picture of the guide lies along the card's north, and across when the INS has nothing to say.
   The red trapezoid at the left always shows; two more red flags fill their windows when there is no picture. */
const HS = [1479.86, 353.36, [1.0578, .0233, -.0912, 1.0126]], MODES = { cvnav: -127.9, nav: -148.4, tac: -168.3, vad: -190.4, rho: -209.7, theta: -230.1, tel: -250.6 };
const turned = v => ((v + 540) % 360 + 360) % 360 - 180;
const hsi = inst({ id: 'hsi', name: 'HSI', x: 1350, y: 228, w: 260, h: 250,
  data(S) { const p = own.hsiPicture(S), ok = own.navOk(S), turn = Math.round(S.air.hdg / 360) * 360; return { card: ok ? r1(S.air.hdg) : turn, w: r1(turned(p.brg - p.card)), t: ok ? 0 : 90, dist: p.dist, flag: p.flag, m: MODES[S.sw.hsiMode] ?? MODES.nav }; }, smooth: { card: 7, w: 5, m: 12 },
  draw(c, d, A) {
    A.face('hsi');
    lay(c, HS, () => {
      if (d.flag) for (const [x, y, w, h] of [[20.2, -1, 25, 11], [-14.4, 22, 26, 12.4]]) { c.fillStyle = 'rgb(218,80,48)'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(70,14,6,.55)'; c.fillRect(x, y, w, 1); c.fillStyle = 'rgba(255,190,160,.18)'; c.fillRect(x, y + h - 1.2, w, 1.2); }
      hand(A, 'card', 320 - d.card);
      counter(c, d.dist, [-45.5, -45.1], [40.4, -45.1], 10, 21, { ink: WHITE, thick: 2.9 }); stroke(c, [[-62.7, -22.7], [21.4, -24.1]], 1.7, WHITE);      // the line under them lay in the shade in the pictures the face is made of
      hand(A, 'mode', d.m);
    });
    A.put('index');
    lay(c, HS, () => { hand(A, 'wide', d.w); hand(A, 'thin', d.t || -d.card); });
  },
  read: own.hsiSays });

/* ---------------- the foot of the main horizon ----------------
   A ball 132 pixels in radius behind a round window, fitted to its nine circles and twenty marks: they lie within
   half a pixel. A degree on it is .905 of one. Without the INS it rests level, north ahead. */
const BALL = { x: 588.85, y: 44.67, r: 132.33, deep: .0669, yaw: -.17519, pit: .1565, rol: -.01224, k: .90543, lean: .03346, off: -.847 };
const HOLE = [567.3, 57.4, 97.3, 106.4, 122.6 * RAD], NOSE = [564.9, 66.4];
/* (the view `fight` shows the ball whole: so it is painted higher up than this photo reaches) */
const adi = inst({ id: 'adi_main', name: 'MAIN HORIZON', deco: true, x: 440, y: 0, w: 236, h: 160,
  data: S => { const on = own.adiOn(S); return { p: on ? r1(clamp(S.air.pitch, -50, 50)) : 0, b: on ? r1(S.air.bank) : 0, h: on ? r1(S.air.hdg) : Math.round(S.air.hdg / 360) * 360 }; }, smooth: { p: 6, b: 6, h: 7 },
  draw(c, d) {
    const X = (a, [u, v, w]) => [u, cos(a) * v - sin(a) * w, sin(a) * v + cos(a) * w], Y = (a, [u, v, w]) => [cos(a) * u + sin(a) * w, v, cos(a) * w - sin(a) * u], Z = (a, [u, v, w]) => [cos(a) * u - sin(a) * v, sin(a) * u + cos(a) * v, w];
    /* a place on the ball: heading and height. The third is how much it faces us */
    const on = (h, l) => { h = (h - d.h - BALL.off) * RAD; l *= BALL.k * RAD; const w = Z(BALL.rol, Y(BALL.yaw, X(BALL.pit, Z(d.b * RAD, X(d.p * BALL.k * RAD, [cos(l) * sin(h), sin(l), cos(l) * cos(h)]))))), k = BALL.r / (1 - w[2] * BALL.deep), y = -w[1] * k; return [BALL.x + w[0] * k + y * BALL.lean, BALL.y + y, w[2]]; };
    const run = (P, w, ink) => { c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); let up = 1; for (const [x, y, z] of P) { if (z < .06) { up = 1; continue; } up ? c.moveTo(x, y) : c.lineTo(x, y); up = 0; } c.stroke(); };
    c.save(); c.beginPath(); c.ellipse(...HOLE, 0, 7); c.clip(); c.lineCap = 'butt';
    { const g = c.createRadialGradient(563, 26, 2, 563, 26, 120); [[0, '196,204,205'], [.13, '172,186,193'], [.34, '142,159,172'], [.7, '116,136,154'], [1, '92,108,122']].forEach(([k, v]) => g.addColorStop(k, `rgb(${v})`)); c.fillStyle = g; c.fillRect(440, -60, 260, 230); }
    /* the ground, from the horizon down, whichever way down is */
    const hz = []; for (let a = -90; a <= 90; a += 3) { const p = on(d.h + a, 0); if (p[2] > 0) hz.push(p); }
    const down = [sin(d.b * RAD) * -1, cos(d.b * RAD)], far = ([x, y], s) => [x + down[0] * 320 + down[1] * s * 160, y + down[1] * 320 - down[0] * s * 160];
    if (hz.length > 4) { const a = hz[0], b = hz[hz.length - 1], side = (p, s) => [p[0] + down[1] * s * 160, p[1] - down[0] * s * 160]; fill(c, [side(a, -1), ...hz, side(b, 1), far(b, 1), far(a, -1)], 'rgb(57,56,53)'); }
    const sky = 'rgb(226,228,224)', soil = 'rgb(214,212,203)', near = Math.round(d.h / 10) * 10;
    for (let l = -80; l <= 80; l += 10) { if (!l) continue; const P = []; for (let a = -87; a <= 87; a += 3) P.push(on(d.h + a, l)); run(P, 1.25, l > 0 ? sky : soil); }
    for (let h = near - 85; h <= near + 85; h += 5) {
      const ten = h % 10 === 0; run([on(h, 1.4), on(h, ten ? 7.4 : 5.2)], 1.7, sky); run([on(h, -1.6), on(h, ten ? -7.9 : -5.2)], 1.8, soil); if (!ten) continue;
      const word = h % 30 === 0, n = ((h / 10 % 36) + 36) % 36;
      for (let b = 1; b < 8; b++) for (const s of [1, -1]) { const ink = s > 0 ? sky : soil;
        if (!word || b % 3 !== 1) { run(s > 0 ? [on(h, b * 10 + 2.3), on(h, b * 10 + 8.6)] : [on(h, -b * 10 - 2.3), on(h, -b * 10 - 7.9)], 1.7, ink); continue; }
        const l = s * (b * 10 + 5), o = on(h, l); if (o[2] < .2) continue; const e = on(h + 1, l), u = on(h, l + 1), q = cos(l * BALL.k * RAD); c.save(); c.transform((e[0] - o[0]) / q, (e[1] - o[1]) / q, o[0] - u[0], o[1] - u[1], o[0], o[1]);
        if (n % 9) counter(c, String(n), n > 9 ? [-2.4, 0] : [0, 0], [2.4, 0], 3, 5.6, { ink, thick: 1.1 });
        else { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = 1.1; const P = { 0: [[-1.6, 2.8], [-1.6, -2.8], [1.6, 2.8], [1.6, -2.8]], 9: [[1.4, -2.8], [-1.4, -2.8], [-1.4, 2.8], [1.4, 2.8]], 18: [[1.5, -2], [.6, -2.8], [-.8, -2.7], [-1.5, -1.6], [-.8, -.4], [.8, .3], [1.5, 1.4], [.8, 2.6], [-.7, 2.8], [-1.6, 2]], 27: [[-2.2, -2.8], [-1.1, 2.8], [0, -1.6], [1.1, 2.8], [2.2, -2.8]] }[n]; path(c, P); if (n === 9) { c.moveTo(-1.4, -.1); c.lineTo(1, -.1); } c.stroke(); }
        c.restore(); }
    }
    run(hz, 5.5, 'rgb(231,229,221)');
    /* the shade the rim throws on it, and the hand for the bank, which rolls with the ball */
    { const g = c.createRadialGradient(570, 58, 78, 567, 62, 106); g.addColorStop(0, 'rgba(14,15,17,0)'); g.addColorStop(1, 'rgba(14,15,17,.2)'); c.fillStyle = g; c.fillRect(440, -60, 260, 230); }
    c.save(); c.translate(...NOSE); c.rotate(-d.b * RAD); fill(c, [[-5.3, 65.6], [10.9, 65.9], [4.4, 85.6], [4.2, 90], [2.8, 90], [2.6, 85.6]], 'rgb(228,227,220)'); c.restore();
    c.restore();
    /* on the glass: the wire that carries it, two bars, a dot and the post over it */
    c.lineCap = c.lineJoin = 'round'; stroke(c, [[511.6, 68.6], [512, 73.4], [508, 75.6], [490, 78.6], [466, 80.6]], 1.4, 'rgba(24,24,25,.9)'); stroke(c, [[541.8, 70], [542.6, 76.6], [545, 78.2], [585, 78.8], [588, 77.4], [588.7, 70.8]], 1.4); stroke(c, [[565, 70], [565.1, 78.2]], 1.3);
    c.lineCap = 'butt'; stroke(c, [[564.6, -60], [564.5, 62]], 3.4, 'rgb(229,224,215)'); stroke(c, [[566.7, -60], [566.5, 62]], .9, 'rgba(120,88,72,.75)');
    fill(c, [[508, 61.4], [543.4, 62.6], [543.4, 69.2], [508.2, 67.4]], 'rgb(226,222,213)'); fill(c, [[586, 62.3], [626.3, 62.2], [626.3, 68.4], [586, 69.4]]); c.beginPath(); c.arc(564.4, 66.4, 3.2, 0, 7); c.fill();
  },
  read: own.adiSays });

/* ---------------- N and Tt7 ---------------- */
const N_ = [1798, 74.4, [1.03, .008, -.115, .97]], TT = [1773.3, 252.2, [1.03, .008, -.115, .97]];
const RPM = [[0, 224.2], [10, 248.1], [20, 273], [30, 298.3], [40, 322.8], [50, 346.1], [60, 369.5], [70, 393.7], [80, 419], [90, 445.4], [100, 471], [110, 496.6]], HOT = [[0, 254], [1, 275.4], [2, 296.7], [3, 318.3], [4, 339.6], [5, 359.8], [6, 380.6], [7, 402], [8, 423.1], [9, 445.3], [10, 467.3]];
const n1 = inst({ id: 'n1_main', name: 'N', deco: true, x: 1720, y: 4, w: 148, h: 152, data: S => ({ n: r1(clamp(own.n1(S), 0, 110)) }), smooth: { n: 5 },
  draw(c, d, A) {
    A.face('n1');
    const o = { say: i => i, w: 7.6, h: 11.6, thick: 1.9, lean: .13 }, tens = roll(d.n / 10, .9), T = [[1764, 112.2], [1791.6, 112.2], [1789.4, 147.6], [1760.6, 147.6]];      // the wheel of the tens has 0 to 10 on it
    wheel(c, T, 1780.5, 130.2, tens, 11, 16.8, { ...o, say: i => i % 10 }); wheel(c, T, 1770.8, 130.2, tens, 11, 16.8, { ...o, say: i => i === 10 ? 1 : ' ' });
    const U = [[1792.6, 110.4], [1819.4, 110.6], [1815.6, 151], [1788.8, 150.4]], u = roll(d.n % 10, .5); wheel(c, U, 1799.6, 130.4, u, 10, 16.4, o);
    c.save(); path(c, U); c.closePath(); c.clip(); c.lineCap = 'butt'; for (let i = -2; i <= 2; i++) { const y = 130.4 + (u % 1 + i) * 16.4, x = 1810.4 - (y - 130.4) * .13; stroke(c, [[x - 3.6, y], [x + 4, y + .2]], 1.1, WHITE); } c.restore();
    lay(c, N_, () => { const t = angleOf(RPM, d.n); c.lineCap = 'round'; stroke(c, [at(t + 180, 5), at(t + 180, 18.6)], 2.4, 'rgba(38,38,36,.6)'); stroke(c, [at(t + 183, 5), at(t + 184, 18)], .7, 'rgba(128,127,121,.55)'); c.beginPath(); c.arc(...at(t + 180, 21.8), 3.2, 0, 7); c.fillStyle = 'rgba(40,40,38,.7)'; c.fill(); c.strokeStyle = 'rgba(112,111,106,.6)'; c.lineWidth = .7; c.stroke(); hand(A, 'n1N', t); });
  },
  read: S => own.n1(S).toFixed(0) + ' %' });
const tt7 = inst({ id: 'tt7_main', name: 'Tt7', deco: true, x: 1710, y: 186, w: 132, h: 84, data: S => ({ t: r2(clamp(own.tt7(S) / 100, 0, 10)) }), smooth: { t: 5 },
  draw(c, d, A) { A.face('tt7'); lay(c, TT, () => hand(A, 'tt7N', angleOf(HOT, d.t))); }, read: S => own.tt7(S).toFixed(0) + '\u00b0' });

/* ---------------- the white bars in the tanks ---------------- 0 to 6 hundred kilograms, both alike. Between them the window that says which tanks are empty, lit on page 119 */
const bars = inst({ id: 'bars_main', name: 'TANKS', deco: true, x: 1684, y: 480, w: 198, h: 174, data: S => { const { bar: b, v, av, rl } = own.fuelPicture(S); return { b, v, av, rl }; },
  draw(c, d, A) { A.face('bars'); c.save(); c.beginPath(); for (const [x, foot, top] of [[1680, 644, 487.4], [1840, 647.4, 490]]) { const y = foot - (foot - top) * d.b / 6; c.rect(x, y - .8, 45, foot - y + 4); } c.clip(); A.put('bars'); c.restore(); if (d.rl) A.put('rl'); if (d.av) A.put('av'); if (d.v) A.put('v'); }, read: S => own.fuelPicture(S).bar + ' x 100 kg' });

/* ---------------- the autopilot's lamp, and what is worked in other pictures ---------------- */
const pa = inst({ id: 'pa_main', name: 'AUTOPILOT', deco: true, x: 60, y: 0, w: 140, h: 74, data: () => ({}), draw(c, d, A) { A.face('pa'); }, read: () => 'dark' });
const gLim = inst({ id: 'gLimiter_main', name: 'G LIMITER', deco: true, x: 48, y: 928, w: 98, h: 84, data: S => ({ on: S.sw.gLimiter === 'aa' ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face('aa'); }, read: S => S.sw.gLimiter === 'aa' ? 'A/A' : 'CHARGES' });
const hudSw = inst({ id: 'hudPower_main', name: 'VTH', deco: true, x: 858, y: 8, w: 38, h: 72, data: S => ({ k: { off: 1.14, on: 1, test: .72 }[S.sw.hudPower] || 1 }), smooth: { k: 14 },
  draw(c, d, A) { if (Math.abs(d.k - 1) < .005) return; if (d.k < 1) A.face('hudLow'); A.put('hudL', { sy: d.k, sx: d.k > 1 ? .98 : 1.02 }); }, read: S => S.sw.hudPower });
/* the photo cuts this one off at its tip, so down it is drawn: a dark stem that leans to us, and its round end with a white dot */
const spin = inst({ id: 'spinSw_main', name: 'NORM / VRILLE', deco: true, x: 286, y: 0, w: 50, h: 40, data: S => ({ k: S.sw.spinSw === 'norm' ? 0 : 1 }), smooth: { k: 14 },
  draw(c, d, A) {
    if (d.k < .02) return; A.face('spin');
    const x = 301, y = 2 + 24.6 * d.k, a = Math.atan2(y - 13, x - 319), n = [-sin(a), cos(a)], g = c.createLinearGradient(x - n[0] * 7, y - n[1] * 7, x + n[0] * 7, y + n[1] * 7);
    g.addColorStop(0, 'rgb(38,39,36)'); g.addColorStop(.7, 'rgb(74,75,70)'); g.addColorStop(1, 'rgb(98,99,92)');
    c.fillStyle = 'rgba(12,12,10,.3)'; c.beginPath(); c.ellipse(x + 5, y + 5, 9, 6, a, 0, 7); c.fill();
    fill(c, [[319 - n[0] * 4, 13 - n[1] * 4], [x - n[0] * 6.4, y - n[1] * 6.4], [x + n[0] * 6.4, y + n[1] * 6.4], [319 + n[0] * 4, 13 + n[1] * 4]], g); c.beginPath(); c.arc(319, 13, 4, 0, 7); c.fill();
    c.fillStyle = 'rgb(99,100,93)'; c.beginPath(); c.arc(x, y, 6.4, 0, 7); c.fill(); c.fillStyle = 'rgb(226,226,217)'; c.beginPath(); c.arc(x - .3, y, 2.7, 0, 7); c.fill();
  }, read: S => S.sw.spinSw.toUpperCase() });

export const gauges = [asi, alt, vsi, sadi, hsi,
  vtb({ id: 'vtb', view, name: 'RADAR SCREEN', art, face: 'vtb' }), pca({ id: 'pca', view, name: 'WEAPON PANEL', art, face: 'pca' }), ppa({ id: 'ppa', view, name: 'MISSILE PANEL', art, face: 'ppa' }),
  adi, n1, tt7, bars, pa, gLim, hudSw, spin,
  gearLts({ id: 'gearLts_main', view, deco: true }), rwr({ id: 'rwr_main', view, deco: true, art, face: 'rwr' }), fuelPanel({ id: 'fuelQ_main', view, deco: true, art, face: 'fuel' })];
