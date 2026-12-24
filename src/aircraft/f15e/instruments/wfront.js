/* ============================================================
   F-15E · INSTRUMENTS · THE BACK SEAT'S DISPLAYS
   Four displays, the strip of warnings over them, and the small dials below. Round the edge,
   only to look right: the left half of the upfront control and the climb.

   `wfront-clean` is this photo with everything burned in taken off. The left two displays, and
   what lay under the needles, come out of a second picture of these panels, taken on the
   ground and laid over this one. `wfront-parts` holds what moves or lights, out of others: the
   needles, the horizon's OFF flag and the strip with every lamp on. The angles of the printed
   marks were measured round the middle of each dial, clockwise from the top; `k` is how high
   a dial is for its width, `c` where its needle turns.
   ============================================================ */
import { art } from './wfront.art.js';
import { UFC, fuelDrums, mpd, strip, ufc, wModeLts } from './glass.js';
import * as own from '../systems.js';

const view = 'wfront', RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const path = (c, P, close = 1) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P); c.fill(); };
const inst = o => ({ view, kind: 'inst', art, ...o });

/* ---------------- what is drawn with light ---------------- */
/* a little of the clean glass goes over a picture again: the map and the horizon are no brighter than in the photo */
const VEIL = { tsd: .24, adi: .16, tpod: .1 };
const displays = [['OL', 'OUTER LEFT MPCD'], ['IL', 'INNER LEFT MPD'], ['IR', 'INNER RIGHT MPD'], ['OR', 'OUTER RIGHT MPCD']].map(([D, name]) => {
  const g = mpd({ id: 'mpd' + D, view, name, D, art, face: 'mpd' + D });
  return { ...g, draw(c, d, A) { g.draw(c, d, A); if (VEIL[d.p]) { c.save(); c.globalAlpha = VEIL[d.p]; A.face('mpd' + D); c.restore(); } } };
});

/* the lamps are the real ones, alight. A red one throws a little of its light on the frame */
const LAMPS = [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'red' + i).concat('mc', Array.from({ length: 18 }, (_, i) => 'c' + i));
const base = strip({ id: 'wStrip', view, name: 'WARNING AND CAUTION STRIP' });
const wStrip = { ...base, art, x: 655, y: 316, w: 745, h: 66, draw(c, d, A) {
  for (let i = 0; i < 8; i++) if (d.on[i] === '1') {
    const x = 694 + (i % 4) * 48.6, y = i < 4 ? 339 : 358, g = c.createRadialGradient(x, y, 8, x, y, 36);
    g.addColorStop(0, 'rgba(255,20,10,.2)'); g.addColorStop(1, 'rgba(255,20,10,0)'); c.fillStyle = g; c.fillRect(x - 38, 316, 76, 66);
  }
  LAMPS.forEach((n, i) => { if (d.on[i] === '1') A.put(n); });
} };

/* A/A is the photo's own; the other three are written like it */
const modes = wModeLts({ id: 'wModeLts', view, name: 'MASTER MODE LIGHTS, REAR' });
const mode = { ...modes, art, draw(c, d, A) {
  A.face('modeAA');
  ['', 'A/G', 'NAV', 'INST'].forEach((w, i) => {
    if (d.on[i] !== '1') return; if (!i) return A.put('aa');
    const y = [920, 932.6, 944.8][i - 1], x = n => 654.2 + (n - (w.length - 1) / 2) * 4.9;
    soft(c, [639, y - 6, 30, 12], c => {
      const g = c.createRadialGradient(654.2, y, 1, 654.2, y, 10); g.addColorStop(0, 'rgba(120,52,14,.2)'); g.addColorStop(1, 'rgba(120,52,14,0)'); c.fillStyle = g; c.fillRect(642, y - 4, 24, 8);
      [...w].forEach((ch, n) => letter(c, ch, x(n), y, ch === '/' ? 2.6 : 3.3, 4.6, 'rgb(156,116,90)', .62));
    }, 1.6);
  });
} };

const screen = ufc({ id: 'wUfcG_wfront', view, deco: true, rear: true, art, face: 'ufcGlass' });
const wUfc = { ...screen, y: screen.y - 3, h: screen.h + 3, draw(c, d, A) {
  screen.draw(c, d, A);
  /* the letters are no brighter than in the photo: a little of the glass goes over them again */
  if (d.l) { c.globalAlpha = .4; A.face('ufcGlass'); c.globalAlpha = 1; }
  else for (const q of UFC.wfront) { path(c, [[q[0][0] - 1, q[0][1] - 1], [q[1][0], q[1][1] - 1], [q[3][0], q[3][1] + 1.6], [q[2][0] - 1, q[2][1] + 1.6]]); c.fillStyle = 'rgba(5,4,5,.42)'; c.fill(); }          // the red glass without its light
} };

/* what is drawn on a dial is drawn no finer than the photo round it, or it stands out as soon as one looks closely */
let pad;
function soft(c, [x, y, w, h], paint, k = 1.4) {
  if (typeof document === 'undefined') return paint(c);
  pad = pad || document.createElement('canvas');
  const p = pad.getContext && pad.getContext('2d'); if (!p) return paint(c);
  pad.width = Math.ceil(w * k); pad.height = Math.ceil(h * k); p.setTransform(k, 0, 0, k, -x * k, -y * k); paint(p);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(pad, x, y, pad.width / k, pad.height / k); c.restore();
}

/* ---------------- needles ---------------- */
const at = (s, v) => { if (v <= s[0][0]) return s[0][1]; for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return s[s.length - 1][1]; };
const scale = (from, step, ...a) => a.map((x, i) => [from + step * i, x]);
/* `tail` is the dull end of a needle on the other side of its middle */
function turned(c, [x, y], a, f, tail) {
  c.save(); c.translate(x, y); c.scale(1, .945); c.rotate(a * RAD); c.scale(1, 1 / .945);
  if (tail) { c.strokeStyle = 'rgba(44,43,45,.42)'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 3); c.lineTo(0, tail); c.stroke(); }
  c.restore();
  c.save(); c.translate(x, y); c.scale(1, .945); c.rotate((a - f.home) * RAD); c.scale(1, 1 / .945); c.translate(-x, -y); f.put(); c.restore();
}
const dial = (g, value, read) => inst({ ...g, x: Math.floor(g.c[0] - 42), y: Math.floor(g.c[1] - 41), w: 85, h: Math.min(82, 1080 - Math.floor(g.c[1] - 41)),
  data: S => ({ a: r1(at(g.scale, value(S))) }), smooth: { a: 5 },
  draw(c, d, A) { A.face(g.face); turned(c, g.c, d.a, { home: g.home, put: () => A.put(g.face + 'N') }, g.tail); }, read });

const cabin = dial({ id: 'wCabin', name: 'CABIN PRESSURE ALTITUDE, REAR', face: 'cabin', c: [753.3, 939.7], home: 227.5, tail: 22, scale: scale(0, 5000, 177.9, 208, 238.4, 269.2, 299.7, 329.6, 359, 388.5, 418.3, 448.2, 478.3) },
  S => own.cabinAlt(S), S => own.cabinAlt(S).toFixed(0).replace(/^-0$/, '0') + ' ft');

/* x100 kt. Parked it stands straight up, past the 8 and before the .6 */
const asi = dial({ id: 'wAsi', name: 'STANDBY AIRSPEED, REAR', face: 'asi', c: [886.3, 936.3], home: 224.4,
  scale: [[0, 0], [60, 15], [68, 29.5], [76, 43.4], [84, 57.2], [92, 72.2], ...scale(100, 10, 84.2, 96.2, 109.3, 120.8, 133.3, 144.8, 155.7, 166.6, 177.7, 190), ...scale(200, 50, 200.9, 217.9, 235.3, 250.9, 266.6, 275.9, 284.9, 293.5, 301.5, 310.1, 319, 327.7, 336.7)] },
  S => clamp(S.air.ias, 0, 800), S => S.air.ias.toFixed(0).replace(/^-0$/, '0') + ' kt');

const vvi = dial({ id: 'wVvi_wfront', deco: true, name: 'VERTICAL SPEED, REAR', face: 'vvi', c: [1003.6, 1046.6], home: 205.7, tail: 22,
  scale: [[-6000, 98.9], [-5500, 105.3], [-5000, 112], [-4500, 121.1], [-4000, 130.3], [-3500, 140.6], [-3000, 150.8], [-2500, 163.8], [-2000, 176.9], [-1500, 194.3], ...scale(-1000, 100, 210.2, 214.8, 219.6, 224.2, 229, 233.6, 240.6, 247.5, 254.3, 261.5, 268.2, 275.4, 282.4, 289.6, 296.8, 304.1, 308.9, 313.8, 318.9, 323.8, 328.5),
    [1500, 344.8], [2000, 362.7], [2500, 375.7], [3000, 388.5], [3500, 398.3], [4000, 408], [4500, 416.8], [5000, 425.7], [5500, 432.2], [6000, 438.6]] },
  S => clamp(S.air.vs, -6000, 6000), S => Math.round(S.air.vs) + ' ft/min');

/* pounds in the tanks inside, x1000, and the total on a counter */
const drums = fuelDrums({ id: 'wFuel', view });
const FUEL = { c: [1251.9, 928.7], home: 97.8, scale: scale(0, 1000, 236.1, 253.9, 270.9, 287.9, 304.3, 320.5, 335.8, 351.3, 366.5, 382.2, 397.7, 414.4, 431.1, 452.2, 477.3) };
const fuel = inst({ id: 'wFuel', name: 'FUEL QUANTITY, REAR', x: 1209, y: 888, w: 86, h: 82,
  data: S => { const d = own.fuelPicture(S); return { a: r1(at(FUEL.scale, clamp(d.int, 0, 14000))), total: d.total }; }, smooth: { a: 3, total: 3 },
  draw(c, d, A) {
    A.face('fuel');
    soft(c, [1236, 942, 32, 14], c => {
      drums.draw(c, { on: 1, total: d.total, left: 0, right: 0 }, A);
      /* the wheels are dark, and darker at the edges of their window */
      const g = c.createLinearGradient(0, 943.6, 0, 954.4); for (const [p, a] of [[0, .8], [.25, .3], [.5, .2], [.8, .3], [1, .75]]) g.addColorStop(p, `rgba(12,12,11,${a})`);
      c.fillStyle = g; c.fillRect(1238, 943.6, 28, 10.8);
    });
    turned(c, FUEL.c, d.a, { home: FUEL.home, put: () => A.put('fuelN') }, 20);
  },
  read: S => { const d = own.fuelPicture(S); return d.on ? d.int + ' lb internal, ' + d.total + ' lb in all' : 'OFF'; } });

/* ---------------- letters as the panel has them ---------------- on a grid 4 wide and 6 high */
const PEN = {
  1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(2.9, 6); c.lineTo(2.9, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(2.7, 0); c.lineTo(.6, 3); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); },
  8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.4, 3); c.lineTo(1.3, 6); }, 0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); },
  C: c => { c.moveTo(4, 1); c.bezierCurveTo(2.6, -1, 0, -.2, 0, 3); c.bezierCurveTo(0, 6.2, 2.6, 7, 4, 5); }, L: c => { c.moveTo(.4, 0); c.lineTo(.4, 6); c.lineTo(3.6, 6); }, I: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, M: c => { c.moveTo(0, 6); c.lineTo(0, 0); c.lineTo(2, 3.6); c.lineTo(4, 0); c.lineTo(4, 6); },
  B: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(2, 6); c.bezierCurveTo(4.6, 6, 4.6, 2.9, 2, 2.9); c.lineTo(.2, 2.9); c.moveTo(.2, 0); c.lineTo(1.8, 0); c.bezierCurveTo(4.2, 0, 4.2, 2.9, 1.8, 2.9); }, D: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(1.6, 6); c.bezierCurveTo(4.9, 6, 4.9, 0, 1.6, 0); c.closePath(); },
  A: c => { c.moveTo(0, 6); c.lineTo(2, 0); c.lineTo(4, 6); c.moveTo(.8, 4); c.lineTo(3.2, 4); }, G: c => { c.moveTo(4, 1); c.bezierCurveTo(2.6, -1, 0, -.2, 0, 3); c.bezierCurveTo(0, 6.4, 4, 7, 4, 3.4); c.lineTo(2.4, 3.4); }, N: c => { c.moveTo(0, 6); c.lineTo(0, 0); c.lineTo(4, 6); c.lineTo(4, 0); }, T: c => { c.moveTo(0, 0); c.lineTo(4, 0); c.moveTo(2, 0); c.lineTo(2, 6); },
  S: c => { c.moveTo(3.8, .9); c.bezierCurveTo(2.8, -.7, 0, -.3, .2, 1.6); c.bezierCurveTo(.4, 3.3, 4, 2.6, 4, 4.5); c.bezierCurveTo(4, 6.5, .8, 6.5, 0, 4.9); }, '/': c => { c.moveTo(0, 6); c.lineTo(4, 0); },
  V: c => { c.moveTo(0, 0); c.lineTo(2, 6); c.lineTo(4, 0); }, E: c => { c.moveTo(3.8, 0); c.lineTo(.3, 0); c.lineTo(.3, 6); c.lineTo(3.8, 6); c.moveTo(.3, 2.9); c.lineTo(3.4, 2.9); },
};
/* one letter, its middle at x, y */
function letter(c, ch, x, y, w, h, ink, thick) { c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); PEN[ch](c); c.restore(); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.stroke(); }

/* once round for a thousand feet. The hundreds roll with it, the drums before them click over; below ten thousand the first is striped */
const ALT = { c: [1121.6, 931.8], home: 237.9, scale: scale(0, 100, -.3, 35.1, 71, 107.5, 144.3, 180.3, 215.3, 250.6, 287, 323.8, 359.7) };
const INK = 'rgb(196,197,193)', step = (v, u) => { const q = v / u; return Math.floor(q) + clamp((q % 1 - 1) * u / 100 + 1, 0, 1); };
const alt = inst({ id: 'wAlt', name: 'STANDBY ALTIMETER, REAR', x: 1079, y: 890, w: 86, h: 82,
  data: S => ({ v: Math.round(clamp(S.air.alt, 0, 99999)) }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt');
    soft(c, [1093, 912, 46, 16], c => { c.save(); path(c, [[1095, 915], [1137, 914.4], [1137.2, 924.8], [1095.2, 925.4]]); c.clip();
    [[1101.7, step(d.v, 10000), 1], [1108.9, step(d.v, 1000)], [1116.7, d.v / 100], [1124.9, 0], [1132.4, 0]].forEach(([x, p, stripe]) => {
      const mid = 920.2 - (x - 1116) * .012, i = Math.floor(p), f = p - i;
      for (const j of [-1, 0, 1]) {
        const n = ((i + j) % 10 + 10) % 10, y = mid + (j - f) * 10.4; if (Math.abs(y - mid) > 10.4) continue;
        if (stripe && !n) { c.save(); c.beginPath(); c.rect(x - 3, y - 4.4, 6, 8.8); c.clip(); c.strokeStyle = INK; c.lineWidth = 1.6; for (let s = -3; s < 4; s++) { c.beginPath(); c.moveTo(x - 4, y + s * 3.7 - 3.4); c.lineTo(x + 4, y + s * 3.7 + 3.4); c.stroke(); } c.restore(); }
        else letter(c, n, x, y, 4.4, 6.8, INK, 1.05);
      }
    });
    c.restore(); });
    turned(c, ALT.c, at(ALT.scale, d.v % 1000), { home: ALT.home, put: () => A.put('altN') });
  },
  read: S => S.air.alt.toFixed(0).replace(/^-0$/, '0') + ' ft' });

/* the standby horizon: a drum, seen through a round window whose sides are cut off. All of it leans with the
   bank. Caged, its little aeroplane stands higher: the same knob sets it */
const SAI = { c: [1003.8, 938.5], R: 74, lean: -.8 };
const sai = inst({ id: 'wSai', name: 'STANDBY ATTITUDE INDICATOR, REAR', x: 956, y: 900, w: 92, h: 78,
  data: S => own.wSaiOn(S) ? { on: 1, up: 0, pitch: r1(clamp(S.air.pitch, -40, 40)), bank: r1(S.air.bank) } : { on: 0, up: S.sw.wStbyAdi === 'caged' ? 6.4 : 0, pitch: 0, bank: 0 }, smooth: { pitch: 6, bank: 6, up: 9 },
  draw(c, d, A) {
    const [X, Y0] = SAI.c, SKY = 'rgb(38,45,51)', SEA = 'rgb(84,87,88)', LOW = 'rgb(74,77,78)', GREY = 'rgb(128,136,140)', Y = e => { const y = -SAI.R * Math.sin(clamp(e - d.pitch, -80, 80) * RAD); return y > 0 ? y - y * y * .0075 : y; };
    A.face('sai');
    soft(c, [966, 902, 76, 76], c => {
    c.save();
    /* the round part, less where the bank marks are printed */
    c.beginPath(); c.arc(X, Y0 + .4, 33.6, 150 * RAD, 390 * RAD); c.arc(X, Y0 + .4, 29.6, 30 * RAD, 150 * RAD); c.closePath(); c.clip();
    c.translate(X, Y0); c.rotate(-d.bank * RAD);
    c.save(); c.beginPath(); c.arc(0, .5, 32.5, 0, 7); c.clip(); c.beginPath(); c.rect(-32, -40, 64, 80); c.clip();
    c.rotate(SAI.lean * RAD);
    c.fillStyle = GREY; c.fillRect(-45, Y(90) - 5, 90, Y(0) - Y(90) + 5);
    c.fillStyle = 'rgb(20,21,21)'; c.fillRect(-45, Y(0), 90, 90);
    c.fillStyle = 'rgb(202,206,208)'; for (const x of [-32, -20.8, -8.8, 3.2, 15, 26.6]) c.fillRect(x, Y(0) - .7, x === -32 ? 5.2 : 6.8, 2.6);
    for (let e = -60; e <= 60; e += 5) {
      const y = Y(e), n = Math.abs(e); if (!e || e === 5 || Math.abs(e - d.pitch) > 34 || y > 22.6) continue;
      const ink = c.strokeStyle = e > 0 ? SKY : n % 10 ? LOW : SEA; c.lineCap = 'butt'; c.lineWidth = 1;
      const bar = (a, b) => { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); };
      if (n % 10 === 0) {
        if (n === 20) c.globalAlpha = .8; bar(-24, 24); c.globalAlpha = 1;
        if (n % 30 === 0) { c.fillStyle = e > 0 ? GREY : 'rgb(20,21,21)'; c.fillRect(-5.4, y - 3.2, 10.8, 6.4); letter(c, n / 10, -2, y, 2.6, 4.4, ink, .7); letter(c, 0, 2.1, y, 2.6, 4.4, ink, .7); }
      } else if (n % 30 === 15) { bar(-4.4, 4.6); [...(e > 0 ? 'CLI' : 'DI')].reverse().forEach((t, i) => letter(c, t, -7.6 - i * 3.2, y, 2.5, 4.8, ink, .7)); [...(e > 0 ? 'MB' : 'VE')].forEach((t, i) => letter(c, t, 8.6 + i * 3.8, y, 2.7, 4.8, ink, .75)); }
      else if (e > 0) { c.globalAlpha = .4; c.lineWidth = .7; c.setLineDash([3, 2]); bar(-24, 24); c.setLineDash([]); c.globalAlpha = 1; } else bar(-3.6, 5);
    }
    c.restore();
    area(c, 'rgb(212,213,212)', [-3.2, 22.9], [3.2, 22.9], [0, 30.4]);                     // what shows the bank
    c.restore();
    /* the little aeroplane stays level */
    c.save(); c.translate(0, -d.up);
    c.strokeStyle = 'rgb(22,25,28)'; c.lineWidth = .95; c.lineCap = 'round'; c.beginPath(); c.arc(1004, 938.2, 10.6, 14 * RAD, 166 * RAD); c.stroke();
    area(c, 'rgb(22,25,28)', [995, 938.2], [1002, 937.8], [1002, 939.6], [995, 939.5]); area(c, 'rgb(22,25,28)', [1006, 937.8], [1014, 938.4], [1014, 939.6], [1006, 939.6]);
    area(c, 'rgb(210,213,214)', [979.2, 937.9], [994.4, 937.8], [994.4, 940.6], [979.2, 940.6]); area(c, 'rgb(210,213,214)', [1014.2, 937.6], [1028.8, 937.6], [1028.8, 940.3], [1014.2, 940.4]);
    c.fillStyle = 'rgb(240,242,241)'; c.beginPath(); c.arc(1004.2, 938.6, 1.5, 0, 7); c.fill();
    c.restore();
    });
    if (!d.on) A.put('flag');
  },
  read: S => !own.wSaiOn(S) ? 'OFF flag' : `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank` });

export const gauges = [...displays, wStrip, mode, asi, sai, alt, cabin, fuel, wUfc, vvi];
