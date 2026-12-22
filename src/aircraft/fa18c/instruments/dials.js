/* ============================================================
   F/A-18C · THE ROUND DIALS
   Standby attitude, airspeed, altitude and climb, the magnetic compass,
   radar altimeter, hydraulics, brake pressure, battery volts and cabin
   altitude, with their copies in the right console photo.

   Faces and needles are cut from the photos (tools/instruments/fa18c/
   dials.json). What is here is where each one points. All the angles were
   measured off the printed marks.
   ============================================================ */
import { scale } from '../../../core/glyphs.js';
import { art } from './dials.art.js';

const RAD = Math.PI / 180;
const tenth = v => Math.round(v * 10) / 10;
const n0 = (v, to = 1) => (Math.round(v / to) * to || 0).toLocaleString('en-US');

/* ---------------- a dial seen at an angle ---------------- */

/* The ellipse a round face makes in the photo: centre, radii, tilt. Angles on
   a dial are angles on its own face, clockwise from the top of the screen. */
const DIAL = {
  asi:  [1131.2, 679.6, 30.6, 29.2, 147.3],
  alt:  [1220.5, 679.3, 28.6, 27.7, 150.1],
  vsi:  [1310.8, 679.7, 30.6, 28.6, 136.3],
  brake:[320.6, 1041, 1, 1, 0],
  hydF: [1424.2, 984.4, 32.4, 28.0, -137.2],
  hydR: [410.4, 460.5, 44.0, 37.9, 170.8],
  radF: [1421.8, 878.3, 44.0, 39.0, -143.2],
  radR: [293.4, 349.9, 73.4, 61.9, -168.5],
  volt: [536.5, 519.4, 34.0, 29.2, 151.8],
  cab:  [126.2, 982.9, 67.2, 39.4, 145.4],
};

/* Draw with everything turned by `d` degrees in the plane of that dial. */
function turned(c, name, d, paint) {
  const [x, y, rx, ry, tilt] = DIAL[name], a = tilt * RAD, k = ry / rx;
  c.save();
  c.translate(x, y);
  c.rotate(a); c.scale(1, k); c.rotate(-a);
  c.rotate(d * RAD);
  c.rotate(a); c.scale(1, 1 / k); c.rotate(-a);
  c.translate(-x, -y);
  paint();
  c.restore();
}

const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- what the jet is doing ---------------- */

/* The radar altimeter and the generators' side of the volts need a generator
   on the line; the battery alone does not run them. */
const generating = S => !!S.power && ((S.eng.L.gen && S.sw.lGen !== 'off') || (S.eng.R.gen && S.sw.rGen !== 'off'));

/* Low altitude index, feet. No control on this photo turns it, so it stands
   where the checklist has just asked for it unless the state says otherwise. */
const radIndex = S => S.radAlt?.idx ?? (S.sw.altSw === 'rdr' ? 370 : 200);
const radOn = S => generating(S) && S.radAlt?.on !== false;
const height = S => Math.max(0, S.air.alt - S.air.ground);

/* Nothing on the bus with the battery switch off. The batteries sag slowly
   until a generator is charging them. */
function volts(S) {
  if (!S.power) return { e: 0, u: 0 };
  if (generating(S)) return { e: 28, u: 27.6 };
  const sag = Math.min(5, S.t / 420);
  return { e: tenth(24.6 - sag), u: tenth(25 - sag * .8) };
}

/* The cabin is not pressurised below 8,000 ft, holds that up to 24,500 and then
   keeps 5 psi over the outside. With no air conditioning it climbs with the jet. */
function cabin(S) {
  const h = Math.max(0, S.air.alt);
  if (h <= 8000 || !S.ecs) return h;
  return h <= 24500 ? 8000 : 8000 + (h - 24500) * .55;
}

/* ---------------- standby attitude indicator ---------------- */

const ADI = [1160.9, 578.2], BALL = 26.2;

function attitude(S) {
  const caged = S.sw.stbyAdiCage === 'caged', a = S.air;
  /* run down it lies where it stopped; caged it is held near level, nose a little up */
  const at = !S.power ? { pitch: -9, bank: 13 } : caged ? { pitch: 4, bank: 0 } : a;
  /* one needle's width is a degree and a half a second of turn */
  const rate = S.power && a.tas > 40 ? 1091 * Math.tan(a.bank * RAD) / a.tas : 0;
  return {
    pitch: tenth(Math.max(-75, Math.min(75, at.pitch))), bank: tenth(at.bank),
    flag: !S.power || caged, turn: tenth(Math.max(-13, Math.min(13, rate / 1.5 * 5.4))),
  };
}

/* The ball is the photo's own, wrapped round a sphere: every half pixel of the
   picture is taken from the latitude that has come round to it. Each strip
   overlaps the last, so no seam shows when it is rolled. */
function ball(c, A, pitch) {
  const [cx, cy] = ADI, step = .5, top = 78 * RAD;
  const came = y => BALL * Math.sin(Math.max(-top, Math.min(top, Math.asin(Math.max(-1, Math.min(1, y / BALL))) - pitch * RAD)));
  const half = y => Math.sqrt(Math.max(4, BALL * BALL - y * y));
  for (let y = -BALL - 1; y < BALL + 1; y += step) {
    const mid = y + step / 2, m = came(mid);
    const tall = step / Math.max(.05, came(y + step) - came(y));
    c.save();
    c.beginPath(); c.rect(cx - BALL - 1, cy + y, 2 * BALL + 2, step * 3); c.clip();
    c.translate(cx, cy + mid);
    c.scale(half(mid) / half(m), Math.min(8, tall));
    c.translate(-cx, -cy - m);
    A.face('ball');
    c.restore();
  }
}

const adi = {
  id: 'dgStbyAdi', view: 'front', kind: 'inst', x: 1113, y: 535, w: 100, h: 98, name: 'STANDBY ATTITUDE', art,
  smooth: { pitch: 4, bank: 4, turn: 3 },
  data: attitude,
  draw(c, d, A) {
    A.face('adi');
    c.save();
    c.beginPath(); c.rect(1113, 535, 100, 71); c.clip();       // the plate across the bottom hides the rest
    c.translate(...ADI); c.rotate(-d.bank * RAD); c.translate(-ADI[0], -ADI[1]);
    c.save();
    c.beginPath(); c.arc(ADI[0], ADI[1], BALL, 0, 7); c.clip();
    ball(c, A, d.pitch);
    c.restore();
    c.beginPath(); c.arc(ADI[0], ADI[1], 32.2, 0, 7); c.closePath(); c.arc(ADI[0], ADI[1], 25.4, 0, 7); c.clip('evenodd');
    A.face('ring');
    c.restore();
    A.put('index');
    A.put('ils');
    A.put('wing');
    A.put('turn', { dx: d.turn, dy: -Math.abs(d.turn) * .06 });
    if (d.flag) { A.put('flag'); A.put('flagText'); }
  },
  read(S) {
    if (!S.power) return 'OFF';
    if (S.sw.stbyAdiCage === 'caged') return 'OFF flag, caged';
    const p = Math.round(S.air.pitch), b = Math.round(S.air.bank);
    return (p ? `${Math.abs(p)}\u00b0 nose ${p > 0 ? 'up' : 'down'}` : 'level') + (b ? `, ${Math.abs(b)}\u00b0 ${b > 0 ? 'right' : 'left'} bank` : '');
  },
};

/* ---------------- the three beside it ---------------- */

const asiAngle = scale([[0, 0], [60, 15], [70, 23.7], [80, 32.8], [90, 42.7], [100, 53.1], [110, 64.4], [120, 77.4],
  [130, 92.1], [140, 106.5], [150, 121.6], [160, 135.4], [170, 151.4], [180, 166.9], [190, 183], [200, 201.4], [250, 219.2],
  [300, 232.3], [350, 246.3], [400, 258.6], [450, 270.2], [500, 282.9], [550, 292.1], [600, 300.1], [650, 309.8], [700, 318.2],
  [750, 326.9], [800, 336.2], [850, 344.9]]);

const altAngle = scale([[0, 1], [1, 38.6], [2, 74.4], [3, 110.1], [4, 144], [5, 180.3], [6, 216.2], [7, 250.9], [8, 287.2],
  [9, 323.7], [10, 361]]);
const ALT_HOME = 19.5;

/* a counter wheel stands still until the one below it is about to come round */
const roll = (v, last) => { const f = v - Math.floor(v); return Math.floor(v) + Math.max(0, (f - (1 - last)) / last); };
function wheel(c, A, x, at) {
  c.save();
  c.beginPath(); c.rect(x - 2.7, 669.6, 5.4, 6); c.clip();
  A.put('digits', { dx: x - 1212, dy: (5 - at % 10) * 10 });
  c.restore();
}

const vsiUp = [[0, -87.4], [.5, -52.8], [1, -22.9], [1.5, -6.1], [2, 11.6], [2.5, 22.4], [3, 32.7], [3.5, 41.3], [4, 50.6],
  [4.5, 59.2], [5, 66.1], [5.5, 73.7], [6, 79]];
const vsiDown = [[-6, -257.2], [-5.5, -251.3], [-5, -243.8], [-4.5, -237.2], [-4, -229.8], [-3.5, -221.5], [-3, -212.9],
  [-2.5, -202.4], [-2, -191.2], [-1.5, -173.7], [-1, -155], [-.5, -123.9]];
const vsiAngle = scale([...vsiDown, ...vsiUp]);

const pitotStatic = [
  { id: 'dgStbyAsi', view: 'front', kind: 'inst', x: 1099, y: 648, w: 64, h: 64, name: 'STANDBY AIRSPEED', art,
    data: S => ({ a: tenth(asiAngle(S.air.ias)) }), smooth: { a: 8 },
    draw(c, d, A) { A.face('asi'); turned(c, 'asi', d.a, () => { A.put('asiTail'); A.put('asi'); }); },
    read: S => `${n0(S.air.ias)} kt` },

  { id: 'dgStbyAlt', view: 'front', kind: 'inst', x: 1190, y: 649, w: 61, h: 62, name: 'STANDBY ALTIMETER', art,
    data: S => ({ ft: Math.round(Math.max(0, S.air.alt)) }), smooth: { ft: 10 },
    draw(c, d, A) {
      A.face('alt');
      const k = d.ft / 1000;
      if (k < 9.98) A.put('hatch'); else wheel(c, A, 1204.6, roll(k / 10, .002));
      wheel(c, A, 1212, roll(k, .02));
      wheel(c, A, 1217.4, roll(k * 10, .2));
      turned(c, 'alt', altAngle(k * 10 % 10) - ALT_HOME, () => A.put('alt'));
    },
    read: S => `${n0(S.air.alt)} ft, 29.92 in` },

  { id: 'dgStbyVvi', view: 'front', kind: 'inst', x: 1279, y: 648, w: 64, h: 64, name: 'VERTICAL VELOCITY', art,
    data: S => ({ a: tenth(vsiAngle(S.air.vs / 1000)) }), smooth: { a: 4 },
    draw(c, d, A) {
      A.face('vsi');
      turned(c, 'vsi', d.a + 87.4, () => A.put('vsi', { sx: 1.83 }));   // cut from the clean end, clear of the 0
    },
    read(S) {
      const v = Math.round(S.air.vs / 50) * 50;
      return v ? `${n0(Math.abs(v))} ft/min ${v > 0 ? 'up' : 'down'}` : '0 ft/min';
    } },
];

/* ---------------- magnetic compass ---------------- */

/* A drum card seen from its left: the bearing under the line sits 33 degrees
   round to the right of the middle, and the far edge is 57 beyond that. */
const CARD = { x: 1582.6, r: 45.2, line: 33.3 };

const compass = {
  id: 'dgCompass', view: 'front', kind: 'inst', x: 1572, y: 329, w: 62, h: 50, name: 'MAGNETIC COMPASS', art,
  data: S => ({ hdg: tenth(((S.air.hdg % 360) + 360) % 360) }),
  draw(c, d, A) {
    A.face('compass');
    c.save();
    c.beginPath(); c.rect(1575, 340, 54, 30); c.clip();
    for (let b = 0; b < 360; b += 5) {
      const a = CARD.line + ((d.hdg - b + 540) % 360) - 180;
      if (a < -40 || a > 88) continue;
      const x = CARD.x + CARD.r * Math.sin(a * RAD), sx = .14 + .86 * Math.cos(a * RAD);
      const alpha = Math.min(1, .35 + sx);
      const mark = b % 30 ? b % 10 ? ['t5', 1597.1, 18.3] : ['t10', 1601, 23.3] : ['t30', 1593.2, 13.3];
      A.put(mark[0], { dx: x - mark[1], sx: sx / Math.cos(mark[2] * RAD), alpha });
      if (b % 30 === 0) A.put('c' + b / 30, { dx: x - 1593, sx: sx / .98, alpha });
    }
    c.restore();
    A.put('lubber');
  },
  read: S => `${String(Math.round(((S.air.hdg % 360) + 360) % 360) || 360).padStart(3, '0')}\u00b0`,
};

/* ---------------- radar altimeter ---------------- */

/* hundreds of feet to degrees, in each photo; with nothing to show the pointer
   parks between the 50 and the 0 */
const RADAR = {
  F: { lamp: [1403.8, 877.3], rest: -28, bug: 176.2, glow: [[6, 69], [8, 52], [10, 34], [12, 24], [15, 15], [19, 8], [23, 5], [29, 2], [32, 0]],
    a: scale([[0, -7.9], [1, 34.6], [2, 78.9], [3, 120.8], [4, 160.2], [5, 176.2], [6, 189.9], [7, 205.8], [8, 221.3], [9, 236.7], [10, 253],
      [15, 261], [20, 267.9], [25, 274.8], [30, 282.4], [35, 289.5], [40, 296.3], [45, 303.7], [50, 311.5]]) },
  R: { lamp: [275.2, 368.3], rest: -71, bug: 133, glow: [[8, 116], [10, 96], [12, 76], [15, 51], [19, 32], [23, 20], [27, 12], [31, 8], [35, 4], [42, 1], [46, 0]],
    a: scale([[0, -50.4], [1, -6.5], [2, 37.1], [3, 78.2], [4, 116.3], [5, 131.5], [6, 145.1], [7, 160.1], [8, 175.3], [9, 190.4], [10, 206.3],
      [15, 213.5], [20, 221.4], [25, 229.1], [30, 236.5], [35, 245.1], [40, 252.7], [45, 260.2], [50, 267.5]]) },
};

function radar(k, box) {
  const R = RADAR[k], dial = 'rad' + k;
  return {
    id: 'dgRadAlt' + (k === 'F' ? '' : '_rcon'), view: k === 'F' ? 'front' : 'rcon', kind: 'inst', ...box, name: 'RADAR ALTIMETER', art,
    smooth: { a: 5 },
    data(S) {
      const on = radOn(S), h = height(S), idx = radIndex(S);
      return { a: tenth(on && h <= 5000 ? R.a(h / 100) : R.rest), idx: tenth(R.a(idx / 100)), on, low: on && h < idx };
    },
    draw(c, d, A) {
      A.face(dial);
      if (!d.on) { A.put('flag' + k); A.put('flagText' + k); }
      turned(c, dial, d.idx - R.bug, () => A.put('bug' + k));
      turned(c, dial, d.a - R.a(0), () => { A.put('radShaft' + k); A.put(dial); });
      if (d.low) {
        /* the lamp colours the glass round it, in red alone */
        const [x, y] = R.lamp, last = R.glow[R.glow.length - 1][0];
        const g = c.createRadialGradient(x, y, 0, x, y, last);
        g.addColorStop(0, `rgba(255,0,0,${R.glow[0][1] / 255})`);
        for (const [r, e] of R.glow) g.addColorStop(r / last, `rgba(255,0,0,${e / 255})`);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = g;
        c.beginPath(); c.arc(x, y, last, 0, 7); c.fill();
        c.restore();
        A.put('lamp' + k);
      }
    },
    read(S) {
      if (!radOn(S)) return 'OFF flag';
      const h = height(S), idx = radIndex(S);
      return (h > 5000 ? 'above 5,000 ft' : `${n0(h, 5)} ft`) + `, index ${idx} ft` + (h < idx ? ', LOW light on' : '');
    },
  };
}

/* ---------------- hydraulic pressure ---------------- */

/* thousands of psi, evenly printed: 0 at the right, 5 further round */
const HYD = {
  F: { zero: 73.9, per: 63.2, home: 263.5, shaft: [[1406.6, 982.6], [1416.4, 983], [1416.4, 987.8], [1407.8, 988.4]], dark: 'rgb(29,31,34)' },
  R: { zero: 28.8, per: 62.2, home: 215.2, shaft: [[393.4, 475.7], [402.4, 467.4], [408.6, 473.2], [400.4, 481]], dark: 'rgb(34,39,44)' },
};

function hydraulic(k, box) {
  const H = HYD[k], dial = 'hyd' + k, a = psi => tenth(H.zero + H.per * Math.max(0, Math.min(5.1, psi / 1000)));
  return {
    id: 'dgHydPress' + (k === 'F' ? '' : '_rcon'), view: k === 'F' ? 'front' : 'rcon', kind: 'inst', ...box, name: 'HYD PRESS', art,
    data: S => ({ a: a(S.hyd.a), b: a(S.hyd.b) }), smooth: { a: 6, b: 6 },
    draw(c, d, A) {
      A.face(dial);
      /* each pointer is a white head on a black arm that carries its number; 2 is in front */
      for (const [n, at] of [[1, d.a], [2, d.b]]) turned(c, dial, at - H.home, () => {
        poly(c, H.shaft); c.fillStyle = H.dark; c.fill();
        A.put(dial); A.put(dial + n);
      });
    },
    read: S => `1: ${n0(S.hyd.a, 50)}, 2: ${n0(S.hyd.b, 50)} psi`,
  };
}

/* ---------------- brake pressure ---------------- */

const brakeAngle = scale([[0, -24.4], [2, -.9], [3, 20], [4, 37.5]]);

const brake = {
  id: 'dgBrake', view: 'front', kind: 'inst', x: 294, y: 999, w: 60, h: 34, name: 'BRAKE PRESSURE', art,
  data: S => ({ a: tenth(brakeAngle(S.brakePsi / 1000)) }), smooth: { a: 4 },
  draw(c, d, A) {
    A.face('brake');
    c.save();
    poly(c, [[294, 999], [354, 999], [354, 1033], [346, 1038], [337, 1031.8], [329, 1028.9], [321, 1028.6], [311, 1029.8], [303, 1032.4], [294, 1037]]);
    c.clip();                                                   // it comes out from under the cover plate
    turned(c, 'brake', d.a - 22.3, () => A.put('brake'));
    c.restore();
  },
  read: S => `${n0(S.brakePsi, 50)} psi`,
};

/* ---------------- battery volts ---------------- */

const eAngle = scale([[0, 93], [14.8, 93], [16, 83.1], [17, 76.1], [18, 67.7], [19, 59.2], [20, 48.3], [22, 36.3], [23, 28], [24, 20.3],
  [25, 10.6], [26, 4.5], [27, -2.3], [28, -11.1], [29, -19.3], [30, -27]]);
const uAngle = scale([[0, 143], [14.8, 143], [16, 152.5], [17, 161.5], [18, 169.8], [19, 177.3], [20, 188.5], [22, 202.2], [23, 210.2], [24, 216.8],
  [25, 226], [26, 234.3], [27, 240.3], [28, 248.9], [29, 257.8], [30, 265.1]]);
const battery = S => { const v = volts(S); return { e: tenth(eAngle(v.e)), u: tenth(uAngle(v.u)) }; };
const batteryWords = S => { const v = volts(S); return S.power ? `E ${v.e.toFixed(1)}, U ${v.u.toFixed(1)} V` : '0 V'; };

const volt = {
  id: 'dgBattVolt', view: 'rcon', kind: 'inst', x: 499, y: 484, w: 74, h: 69, name: 'BATTERY VOLTS', art,
  data: battery, smooth: { e: 4, u: 4 },
  draw(c, d, A) {
    A.face('volt');
    turned(c, 'volt', d.e + 2.3, () => A.put('voltE'));
    turned(c, 'volt', d.u - 240.3, () => A.put('voltU'));
  },
  read: batteryWords,
};
/* the front photo shows a corner of the same gauge past the seat handle */
const voltCorner = {
  id: 'dgBattVolt_front', view: 'front', kind: 'inst', x: 1466, y: 1058, w: 27, h: 22, name: 'BATTERY VOLTS', art,
  data: S => ({ e: battery(S).e }), smooth: { e: 4 },
  draw(c, d, A) {
    A.face('voltF');
    c.save();
    poly(c, [[1467, 1058], [1493, 1058], [1493, 1080], [1484, 1080], [1476.5, 1072], [1467, 1064.8]]);
    c.clip();
    A.put('voltF', { rot: d.e + 2.3 });
    c.restore();
  },
  read: batteryWords,
};

/* ---------------- cabin altitude ---------------- */

const cabAngle = scale([[0, 114.8], [5, 149.7], [10, 183.2], [15, 215.2], [20, 244.6], [25, 275.3], [40, 365.2], [45, 392.2], [50, 419.1]]);

const cabinAlt = {
  id: 'dgCabinAlt', view: 'rcon', kind: 'inst', x: 66, y: 929, w: 117, h: 107, name: 'CABIN PRESSURE ALTITUDE', art,
  data: S => ({ a: tenth(cabAngle(cabin(S) / 1000)) }), smooth: { a: 2 },
  draw(c, d, A) {
    A.face('cab');
    turned(c, 'cab', d.a - 114.8, () => { A.put('cabTail'); A.put('cab'); });
  },
  read: S => `${n0(cabin(S), 100)} ft`,
};

export const gauges = [
  adi, ...pitotStatic, compass,
  radar('F', { x: 1377, y: 835, w: 89, h: 86 }), radar('R', { x: 218, y: 285, w: 152, h: 131 }),
  hydraulic('F', { x: 1391, y: 952, w: 65, h: 66 }), hydraulic('R', { x: 364, y: 420, w: 93, h: 82 }),
  brake, volt, voltCorner, cabinAlt,
];

