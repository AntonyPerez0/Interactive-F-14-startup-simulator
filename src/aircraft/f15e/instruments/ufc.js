/* ============================================================
   F-15E · INSTRUMENTS · THE UPFRONT CONTROL AND THE LEFT DISPLAY
   The UFC, the left display, the fire lights and MASTER CAUTION. Round the edge, only to
   look right: the HUD's lower end, the other two front displays, the warning lights, the
   mode buttons, the HUD's knob and switch, airspeed, the standby horizon and altimeter.

   `ufc-clean` is this photo with everything burned in taken off: the pages, the letters,
   the HUD's symbols, the needles. `ufc-lit` has the lamps alight, out of a second picture
   of the same flight laid over this one, and the horizon's OFF flag. `marks` are the outer
   ends of the printed marks in photo pixels and `c` is where the needle turns.
   ============================================================ */
import { art } from './ufc.art.js';
import { UFC, fireLts, hud, masterCau, modeLts, mpd, ufc, warnLts } from './glass.js';
import * as own from '../systems.js';

const view = 'ufc', RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const path = (c, P, close = 1) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P); c.fill(); };
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });

/* ---------------- what is drawn with light ----------------
   glass.js writes with a pen that is a little broad for this photo. `fine` is the same canvas with every line k times
   as wide. With `bars` a letter falls apart into the bars it has on the real thing: an upright, a slanting or a middle
   one is two halves with the dark between them. Only lines are touched, what is cut out or filled stays as it is. */
function fine(c, k, bars) {
  let run = [], dots = [];
  const own = !bars ? {} : {
    beginPath() { run = []; dots = []; c.beginPath(); },
    rect(...r) { dots.push(r); c.rect(...r); },
    moveTo(x, y) { run.push([x, y]); c.moveTo(x, y); },
    lineTo(x, y) { run.push([x, y, 1]); c.lineTo(x, y); },
    stroke() {
      if (run.length) c.beginPath();
      for (const [x, y, w, h] of dots) c.rect(x - .4, y - .4, w + .8, h + .8);
      run.forEach(([X, Y, on], i) => {
        if (!on) return;
        const [x, y] = run[i - 1], l = Math.hypot(X - x, Y - y), u = (X - x) / l, v = (Y - y) / l, end = u && v ? 2 : .8;
        if (l < 5) { c.moveTo(x - 5, y + .5); c.lineTo(x - 5.4, y + 6.5); return; }                                       // the mark for feet stands close to its figure
        const halves = l > 15 || Math.abs((y + Y) / 2 - 15.5) < .5 && l > 9 ? [[end, l / 2 - 1.6], [l / 2 + 1.6, l - end]] : [[end, l - end]];
        for (const [a, b] of halves) { c.moveTo(x + u * a, y + v * a); c.lineTo(x + u * b, y + v * b); }
      });
      c.stroke();
    },
  };
  return new Proxy(c, {
    get(t, n) { if (n in own) return own[n]; const v = t[n]; return typeof v === 'function' ? v.bind(t) : v; },
    set(t, n, v) { t[n] = n === 'lineWidth' ? v * k : v; return true; },
  });
}
/* where the letters stood in the photo: a little higher in their windows than the middle */
const LETTERS = [[[1228, 201], [1707.8, 209.1], [1225.7, 229.2], [1703.6, 238]], [[1224.6, 264.5], [1695.2, 274.3], [1221.9, 291.1], [1691.5, 301.5]], [[1221.2, 325.5], [1682.4, 336.7], [1218.4, 352.1], [1678.7, 363.7]],
  [[1217.7, 387.1], [1670.8, 399.6], [1215, 411], [1667, 423.9]], [[1214, 444.3], [1659.2, 457.1], [1211.9, 468.6], [1656.1, 482]], [[1211, 499.1], [1648.3, 513], [1208.4, 522.7], [1644.5, 536.7]]];
const base = ufc({ id: 'ufcG', view, name: 'UPFRONT CONTROL (UFC)', art }), print = ufc({ view, art, face: 'ufcGlass', rows: LETTERS });
const ufcG = { ...base, draw(c, d, A) {
  print.draw(fine(c, .84, true), d, A);
  /* the letters are no brighter than in the photo: a little of the glass goes over them again */
  if (d.l) { c.globalAlpha = .38; A.face('ufcGlass'); c.globalAlpha = 1; }
  else for (const q of UFC.ufc) { path(c, [q[0], q[1], q[3], q[2]]); c.fillStyle = 'rgba(4,4,5,.34)'; c.fill(); }          // the red glass without its light
} };
/* the corners are where the photo's own page had its grid */
const page = mpd({ id: 'mpdL', view, name: 'LEFT MPD', D: 'L', art, face: 'mpdL', corners: [[617.6, 412.9], [1026.2, 425.4], [617.2, 818.4], [1015.9, 836.4]] });
const mpdL = { ...page, draw: (c, d, A) => page.draw(fine(c, .82), d, A) };
/* room is left for the right channel knob, also when it is pulled out */
const pageR = mpd({ id: 'mpdR_ufc', view, deco: true, D: 'R', art, face: 'mpdR', clip: [[1822, 450], [1795, 456], [1778, 466], [1770, 480], [1770, 490], [1779, 510], [1779, 584], [1774.5, 598], [1764, 608.5], [1752, 614], [1747, 618], [1700, 650], [1700, 900], [1920, 900], [1920, 440]] });
const mpdR = { ...pageR, draw: (c, d, A) => pageR.draw(fine(c, .82), d, A) };
const mpdC = mpd({ id: 'mpdC_ufc', view, deco: true, D: 'C' });
/* what is on the glass shows in front of the camera below it too */
const sym = hud({ id: 'hudG_ufc', view, deco: true, art, face: 'hud', edge: [[952, 0], [954, 12], [985, 42], [1100, 66], [1180, 104], [1680, 104], [1800, 64], [1862, 20], [1866, 0]] });
const hudG = { ...sym, draw(c, d, A) { sym.draw(fine(c, .5), d, A); if (d.on) { c.globalAlpha = .15; A.face('hud'); c.globalAlpha = 1; } } };
/* the lamps are the real ones, alight */
const lamps = (g, names) => ({ ...g, art, draw(c, d, A) { names.forEach((n, i) => { if (d.on[i] === '1') A.put(n, d.in && !i ? { sx: .955, sy: .955, dy: .5 } : {}); }); } });
const fire = lamps(fireLts({ id: 'fireLts', view, name: 'FIRE LIGHTS' }), ['fire0', 'fire1', 'fire2', 'fire3', 'fire4']);
const mc = masterCau({ id: 'masterCau', view, name: 'MASTER CAUTION LIGHT' });
const master = lamps({ ...mc, data: S => ({ ...mc.data(S), in: S.sw.masterCaution === 'in' ? 1 : 0 }) }, ['master', 'emis']);
const modes = modeLts({ id: 'modeLts_ufc', view, deco: true, art, face: 'modeAA' });
const warn = warnLts({ id: 'warnLts_ufc', view, deco: true });

/* ---------------- needles ---------------- */
const flat = (g, [x, y]) => Math.atan2(x - g.c[0], -(y - g.c[1]) / g.k) / RAD;
const scaleOf = g => { let last = null; return g.marks.map(([v, x, y]) => { let a = flat(g, [x, y]); if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); };
const at = (s, v) => { if (v <= s[0][0]) return s[0][1]; for (let i = 1; i < s.length; i++) if (v <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (v - s[i - 1][0]) / (s[i][0] - s[i - 1][0]); return s[s.length - 1][1]; };
function turned(c, [x, y], k, a, f) { c.save(); c.translate(x, y); c.scale(1, k); c.rotate(a * RAD); c.scale(1, 1 / k); c.translate(-x, -y); f(); c.restore(); }

/* x100 kt. Parked it stands straight up, past the 8 and before the .6 */
const ASI = { c: [687, 982.3], k: .985, marks: [[0, 687, 927], [60, 702.5, 930.5], [68, 715, 937], [76, 725.5, 945], [84, 734, 956], [92, 739.5, 969], [100, 743, 980], [110, 741.5, 991], [120, 740, 1003.5], [130, 735, 1013.5], [140, 727.5, 1022.5], [150, 719, 1030], [160, 709.5, 1033.5], [170, 698, 1037], [180, 687, 1039], [190, 674.5, 1035.5], [200, 664, 1031],
  [250, 649.5, 1021.5], [300, 638, 1008.5], [350, 631.5, 994], [400, 630, 979], [450, 632, 970.5], [500, 631.5, 962], [550, 634.5, 954], [600, 639, 949], [650, 645, 942], [700, 650.5, 936.5], [750, 658, 932], [800, 666, 929]] };
ASI.scale = scaleOf(ASI);
const asi = deco({ id: 'asi_ufc', name: 'STANDBY AIRSPEED', x: 624, y: 920, w: 126, h: 126,
  data: S => ({ a: r1(at(ASI.scale, clamp(S.air.ias, 0, 800))) }), smooth: { a: 5 },
  draw(c, d, A) { A.face('asi'); turned(c, ASI.c, ASI.k, d.a - flat(ASI, [639, 973.8]), () => A.put('asiN')); },
  read: S => S.air.ias.toFixed(0) + ' kt' });

const PEN = {
  1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(2.9, 6); c.lineTo(2.9, 0); c.lineTo(0, 4.4); c.lineTo(4, 4.4); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(2.7, 0); c.lineTo(.6, 3); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); }, 7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); },
  8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.4, 3); c.lineTo(1.3, 6); }, 0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); },
  C: c => { c.moveTo(4, 1); c.bezierCurveTo(2.6, -1, 0, -.2, 0, 3); c.bezierCurveTo(0, 6.2, 2.6, 7, 4, 5); }, L: c => { c.moveTo(.4, 0); c.lineTo(.4, 6); c.lineTo(3.6, 6); }, I: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, M: c => { c.moveTo(0, 6); c.lineTo(0, 0); c.lineTo(2, 3.6); c.lineTo(4, 0); c.lineTo(4, 6); },
  B: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(2, 6); c.bezierCurveTo(4.6, 6, 4.6, 2.9, 2, 2.9); c.lineTo(.2, 2.9); c.moveTo(.2, 0); c.lineTo(1.8, 0); c.bezierCurveTo(4.2, 0, 4.2, 2.9, 1.8, 2.9); }, D: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(1.6, 6); c.bezierCurveTo(4.9, 6, 4.9, 0, 1.6, 0); c.closePath(); },
  V: c => { c.moveTo(0, 0); c.lineTo(2, 6); c.lineTo(4, 0); }, E: c => { c.moveTo(3.8, 0); c.lineTo(.3, 0); c.lineTo(.3, 6); c.lineTo(3.8, 6); c.moveTo(.3, 2.9); c.lineTo(3.4, 2.9); },
};
/* one letter, its middle at x, y */
function letter(c, ch, x, y, w, h, ink, thick) { c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); PEN[ch](c); c.restore(); c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round'; c.stroke(); }

/* once round for a thousand feet. The hundreds roll with it, the drums before them click over; below ten thousand the first is striped */
const ALT = { c: [999.9, 1000], k: 1, marks: [[0, 1001, 944], [100, 1035.5, 956.5], [200, 1056.5, 985.5], [300, 1055, 1021], [400, 1032.5, 1048], [500, 998, 1056], [600, 964.5, 1043], [700, 944, 1014.5], [800, 944.5, 979.5], [900, 967, 952], [1000, 1001, 944]] };
ALT.scale = scaleOf(ALT);
const INK = 'rgb(208,209,206)', step = (v, u) => { const q = v / u; return Math.floor(q) + clamp((q % 1 - 1) * u / 100 + 1, 0, 1); };
const alt = deco({ id: 'alt_ufc', name: 'STANDBY ALTIMETER', x: 936, y: 940, w: 126, h: 122,
  data: S => ({ v: Math.round(clamp(S.air.alt, 0, 99999)), set: own.baro(S) }), smooth: { v: 6 },
  draw(c, d, A) {
    A.face('alt'); if (d.set === '2992') A.face('baro92');
    c.save(); path(c, [[962.6, 974.4], [1021.8, 977.9], [1021.1, 992], [961.6, 988.8]]); c.clip();
    [[972.6, step(d.v, 10000), 1], [982.6, step(d.v, 1000)], [992.7, d.v / 100], [1003.6, 0], [1014.2, 0]].forEach(([x, p, stripe]) => {
      const mid = 981.5 + (x - 961) * .058, i = Math.floor(p), f = p - i;
      c.save(); c.translate(x, mid); c.transform(1, .058, 0, 1, 0, 0);
      if (stripe || p) { c.fillStyle = 'rgba(120,130,150,.09)'; c.fillRect(-4.9, -9, 9.8, 18); }
      for (const j of [-1, 0, 1]) {
        const n = ((i + j) % 10 + 10) % 10, y = (j - f) * 12.4; if (Math.abs(y) > 13) continue;
        if (stripe && !n) { c.save(); c.beginPath(); c.rect(-4.2, y - 6, 8.4, 12); c.clip(); c.strokeStyle = INK; c.lineWidth = 2; for (let s = -3; s < 4; s++) { c.beginPath(); c.moveTo(-6, y + s * 5 - 4.6); c.lineTo(6, y + s * 5 + 4.6); c.stroke(); } c.restore(); }
        else letter(c, n, 0, y, 6, 9.2, INK, 1.35);
      }
      c.restore();
    });
    c.restore();
    turned(c, ALT.c, 1, at(ALT.scale, d.v % 1000) - flat(ALT, [1016.4, 955]), () => { c.strokeStyle = 'rgb(214,215,212)'; c.lineWidth = 1.9; c.lineCap = 'butt'; path(c, [[1002.2, 993.6], [1007, 980]], 0); c.stroke(); A.put('altN'); });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft, set ' + own.baro(S).replace(/^(..)/, '$1.') });

/* the standby horizon: a drum, seen through a round window whose sides are cut off. All of it leans with the bank */
const SAI = { c: [836.8, 998.2], R: 100, lean: 3.2 };
const sai = deco({ id: 'sai_ufc', name: 'STANDBY ATTITUDE INDICATOR', x: 774, y: 946, w: 118, h: 106,
  data: S => own.saiOn(S) ? { on: 1, pitch: r1(clamp(S.air.pitch, -40, 40)), bank: r1(S.air.bank) } : { on: 0, pitch: 0, bank: 0 }, smooth: { pitch: 6, bank: 6 },
  draw(c, d, A) {
    const [X, Y0] = SAI.c, SKY = 'rgb(66,74,78)', LOW = 'rgb(128,134,136)', Y = e => { const y = -SAI.R * Math.sin(clamp(e - d.pitch, -80, 80) * RAD); return y > 0 ? y * (1 - .0045 * y) : y; };          // seen from above: the lower half is shorter
    A.face('sai');
    c.save();
    /* the round part, less where the bank marks are printed */
    c.beginPath(); c.arc(837.2, 999.4, 46, 172 * RAD, 368 * RAD); c.arc(837.2, 999.4, 41.6, 18 * RAD, 45 * RAD); c.arc(837.2, 999.4, 38.4, 45 * RAD, 135 * RAD); c.arc(837.2, 999.4, 41.6, 135 * RAD, 162 * RAD); c.closePath(); c.clip();
    c.translate(X, Y0); c.rotate(-d.bank * RAD);
    c.save(); c.beginPath(); c.rect(-43, -60, 86, 120); c.clip(); c.beginPath(); c.arc(.4, 1.2, 45.6, 0, 7); c.clip();
    c.rotate(SAI.lean * RAD);
    /* light from above: it lies on the glass and does not turn */
    const g = c.createLinearGradient(...[[0, -44], [0, 2]].flatMap(([x, y]) => { const a = (d.bank - SAI.lean) * RAD; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }));
    g.addColorStop(0, 'rgb(222,224,221)'); g.addColorStop(.45, 'rgb(196,201,201)'); g.addColorStop(1, 'rgb(152,162,166)');
    c.fillStyle = g; c.fillRect(-60, Y(90) - 5, 120, Y(0) - Y(90) + 5);
    c.fillStyle = 'rgb(13,15,17)'; c.fillRect(-60, Y(0), 120, 120);
    c.fillStyle = 'rgb(224,227,226)'; for (const x of [-43, -28.4, -12.4, 4, 20, 35.6]) c.fillRect(x, Y(0) - .3, x === -43 ? 6.4 : 8, 4);
    for (let e = -60; e <= 60; e += 5) {
      const y = Y(e), n = Math.abs(e); if (!e || Math.abs(e - d.pitch) > 34) continue;
      if (e < d.pitch) c.globalAlpha = clamp((29 - y) / 6, 0, 1);                                                        // the rim shades its lower end
      c.strokeStyle = e > 0 ? SKY : LOW; c.lineWidth = 1.2; c.lineCap = 'butt';
      const bar = (a, b) => { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); };
      if (n % 10 === 0) { c.lineWidth = n === 20 ? .8 : 1.3; bar(-32, 32); }
      else if (n % 30 === 15) { bar(-2.4, 10); [...(e > 0 ? 'CLI' : 'DI')].reverse().forEach((t, i) => letter(c, t, -7.4 - i * 4.6, y, 3.5, 6, e > 0 ? SKY : LOW, .85)); [...(e > 0 ? 'MB' : 'VE')].forEach((t, i) => letter(c, t, 15 + i * 4.8, y, 3.5, 6, e > 0 ? SKY : LOW, .85)); }
      else { bar(-3, 8.6); if (n === 25) { letter(c, 3, -7.4, y, 3.5, 6, c.strokeStyle, .85); letter(c, 0, 15, y, 3.5, 6, c.strokeStyle, .85); } }
      c.globalAlpha = 1;
    }
    c.restore();
    area(c, 'rgb(222,223,221)', [-5.2, 30.6], [2.2, 30.6], [-1.2, 39.7]);                       // what shows the bank
    c.restore();
    /* the little aeroplane stays level */
    area(c, 'rgb(15,17,19)', [823, 995.2], [833, 994.6], [833, 997.2], [823, 996.8]); area(c, 'rgb(15,17,19)', [837, 994.8], [847, 996.6], [847, 998.2], [837, 997.4]);
    area(c, 'rgb(228,230,228)', [802.8, 992.8], [821.8, 993.9], [821.6, 997.6], [802.6, 996.4]); area(c, 'rgb(228,230,228)', [848.2, 995.6], [867.6, 996.7], [867.4, 1000.4], [848, 999.3]);
    c.fillStyle = 'rgb(236,238,236)'; c.beginPath(); c.arc(835, 996, 1.9, 0, 7); c.fill();
    A.put('saiL'); A.put('saiR');                                                         // two marks for the bank, on the glass in front
    if (!d.on) A.put('flag');
  },
  read: S => !own.saiOn(S) ? 'OFF flag' : `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank` });

/* ---------------- the HUD's knob and its switch, worked in front ----------------
   the photo has the knob at BRT and the switch at NIGHT */
const KNOB = { c: [1172.5, 820], k: .758, home: 75.5, back: [-1, -21.5], at: { off: 205, mid: 360 } };
const onFace = a => Math.atan2(Math.sin(a * RAD), Math.cos(a * RAD) / KNOB.k) / RAD;
const hudKeys = deco({ id: 'hudKeys_ufc', name: 'HUD CONTROLS', x: 1148, y: 780, w: 256, h: 76,
  data: S => ({ k: S.sw.hudPwr, m: S.sw.hudMode }),
  draw(c, d, A) {
    if (KNOB.at[d.k]) {
      A.face('hudKnob');
      if (d.k === 'mid') for (const [w, ink] of [[17, 'rgb(22,19,16)'], [9, "rgb(226,220,213)"]]) {                    // the white line runs on along the side
        const P = [-1, -.5, 0, .5, 1].map(t => [KNOB.c[0] + 18.6 * Math.sin(w * t * RAD), KNOB.c[1] - 14 * Math.cos(w * t * RAD)]);
        area(c, ink, ...P, ...P.map(([x, y]) => [x + KNOB.back[0], y + KNOB.back[1]]).reverse());
      }
      turned(c, KNOB.c, KNOB.k, onFace(KNOB.at[d.k]) - onFace(KNOB.home), () => A.put('hudFace'));
    }
    if (d.m === 'day') A.face('hudDay');
    if (d.m === 'auto') { A.face('hudAuto'); A.put('hudLever', { sy: .62 }); }
  } });

export const gauges = [hudG, ufcG, mpdL, fire, master, mpdR, mpdC, modes, warn, asi, sai, alt, hudKeys];
