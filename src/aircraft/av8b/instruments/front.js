/* ============================================================
   AV-8B · INSTRUMENTS · THE FRONT PANEL
   The up-front control, the option and channel windows, the left display, the mode buttons and the
   two columns of lights are drawn by glass.js. To look right only: the right display, the ENGINE,
   FUEL and armament panels, the foot of the HUD over the glareshield, airspeed, the standby ball,
   the top of the altimeter, and three switches that are worked in other pictures.

   The clean pieces are real: the sea without its green words is this photo's own, NAV out and VSTOL
   lit, the altimeter's hand and the paddle of the water switch come from other pictures of the same
   panels, laid over this one. Angles are clockwise from the top, measured on the printed marks.
   ============================================================ */
import { art } from './front.art.js';
import { armPanel, cautLts, channels, engPanel, fuelPanel, hudStrip, modeLts, mpcd, odu, ufc, warnLts } from './glass.js';
import { fightSky } from './hud.js';
import * as own from '../systems.js';

const view = 'front', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const inst = o => ({ view, kind: 'inst', art, deco: true, ...o });
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- figures and letters as they are painted ---------------- on a grid 4 wide and 6 high; x, y is the middle */
const PEN = {
  0: c => { c.moveTo(3.9, 3); c.ellipse(2, 3, 1.9, 3, 0, 0, 7); }, 1: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, 2: c => { c.moveTo(.2, 1.7); c.bezierCurveTo(.3, -.6, 3.8, -.6, 3.7, 1.8); c.bezierCurveTo(3.6, 3, 1.4, 4.4, .1, 6); c.lineTo(3.8, 6); },
  3: c => { c.moveTo(.4, 0); c.lineTo(3.6, 0); c.lineTo(1.9, 2.4); c.bezierCurveTo(4.5, 2.3, 4.5, 6, 2, 6); c.bezierCurveTo(.9, 6, .2, 5.5, 0, 4.7); }, 4: c => { c.moveTo(2, 0); c.lineTo(0, 4.6); c.lineTo(4, 4.6); c.moveTo(2.8, 2.8); c.lineTo(2.8, 6); },
  5: c => { c.moveTo(3.6, 0); c.lineTo(.7, 0); c.lineTo(.3, 2.8); c.bezierCurveTo(1.6, 1.7, 4, 2.2, 4, 4); c.bezierCurveTo(4, 6.3, .8, 6.7, 0, 4.9); }, 6: c => { c.moveTo(3, 0); c.lineTo(.5, 3.2); c.moveTo(4, 4.1); c.ellipse(2, 4.1, 2, 1.9, 0, 0, 7); },
  7: c => { c.moveTo(0, 0); c.lineTo(3.9, 0); c.lineTo(1.3, 6); }, 8: c => { c.moveTo(3.6, 1.35); c.ellipse(2, 1.35, 1.6, 1.35, 0, 0, 7); c.moveTo(4, 4.35); c.ellipse(2, 4.35, 2, 1.65, 0, 0, 7); }, 9: c => { c.moveTo(4, 1.9); c.ellipse(2, 1.9, 2, 1.9, 0, 0, 7); c.moveTo(3.5, 2.8); c.lineTo(1, 6); },
  C: c => { c.moveTo(4.1, 1.1); c.bezierCurveTo(2.6, -1, 0, -.2, 0, 3); c.bezierCurveTo(0, 6.2, 2.6, 7, 4.1, 4.9); }, L: c => { c.moveTo(.4, 0); c.lineTo(.4, 6); c.lineTo(3.8, 6); }, I: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, M: c => { c.moveTo(-.4, 6); c.lineTo(-.2, 0); c.lineTo(2, 3.8); c.lineTo(4.2, 0); c.lineTo(4.4, 6); },
  B: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(2, 6); c.bezierCurveTo(4.6, 6, 4.6, 2.9, 2, 2.9); c.lineTo(.2, 2.9); c.moveTo(.2, 0); c.lineTo(1.8, 0); c.bezierCurveTo(4.2, 0, 4.2, 2.9, 1.8, 2.9); }, D: c => { c.moveTo(.2, 0); c.lineTo(.2, 6); c.lineTo(1.6, 6); c.bezierCurveTo(4.9, 6, 4.9, 0, 1.6, 0); c.closePath(); },
  V: c => { c.moveTo(0, 0); c.lineTo(2, 6); c.lineTo(4, 0); }, E: c => { c.moveTo(3.8, 0); c.lineTo(.3, 0); c.lineTo(.3, 6); c.lineTo(3.8, 6); c.moveTo(.3, 2.9); c.lineTo(3.4, 2.9); },
};
/* p from one letter to the next; a soft edge, as the photo has */
function print(c, s, x, y, h, w, ink, thick, p = w * 1.42) {
  c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round';
  [...s].forEach((ch, i) => { c.save(); c.translate(x + (i - (s.length - 1) / 2) * p - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); PEN[ch](c); c.restore(); c.save(); c.globalAlpha *= .3; c.lineWidth = thick * 1.7; c.stroke(); c.restore(); c.lineWidth = thick; c.stroke(); });
}

/* ---------------- airspeed ----------------
   Once round for a thousand knots, 36 degrees a hundred, nothing under 100 but the way there. The dial is a little wider than high
   here. The needle stands above it, so it turns about a place 1.7 lower than the middle of the marks, and the scale is seen from there */
const ASC = [1062.9, 981], FLAT = .93;
const ASMARK = v => { const a = v * .36 * RAD; return [1062.82 + 40.54 * Math.sin(a) + .41 * Math.cos(a), 979.28 + .47 * Math.sin(a) - 37.7 * Math.cos(a)]; };
const seen = ([x, y]) => (Math.atan2(x - ASC[0], (ASC[1] - y) / FLAT) / RAD + 360) % 360;
const kts = v => { const a = seen(ASMARK(clamp(v, 0, 990))); return v < 100 && a > 300 ? a - 360 : a; };
const asi = inst({ id: 'asi_front', name: 'STANDBY AIRSPEED', x: 1020, y: 938, w: 88, h: 84, data: S => ({ a: r1(kts(S.air.ias)) }), smooth: { a: 5 },
  draw(c, d, A) { A.face('asi'); c.save(); c.translate(...ASC); c.scale(1, FLAT); c.rotate((d.a - 117.7) * RAD); c.scale(1, 1 / FLAT); c.translate(-ASC[0], -ASC[1]); A.put('asiN'); c.restore(); },
  read: S => S.air.ias.toFixed(0) + ' kt' });

/* ---------------- the standby ball ----------------
   A ball 50.4 pixels in radius that turns 2.1 degrees for each one of pitch, seen from 18 above: fitted to its eight lines in
   the photo, which stand within a pixel of it at 3 degrees nose up. The whole instrument leans 1.5 degrees with the camera */
const BALL = { x: 1250.6, y: 947.5, r: 50.4, from: 18.15, gear: 2.1, lean: 1.5 };
const WINDOW = [[1205.2, 953], [1204.8, 941], [1206.6, 932.4], [1211, 924.4], [1217, 917.2], [1226, 911.2], [1238, 907], [1251, 905.8], [1264.6, 906.6], [1277, 910.8], [1286, 917.4], [1292.2, 925], [1295.8, 933.6], [1296.4, 946], [1295.6, 957.4], [1290.6, 966.4], [1284.4, 975], [1275.4, 982], [1264, 986.8], [1251, 988.8], [1238, 987.6], [1226, 983.4], [1215.8, 976], [1208.8, 966]];
const round = (c, P) => { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = P.length; c.beginPath(); c.moveTo(...m(P[n - 1], P[0])); P.forEach((p, i) => c.quadraticCurveTo(...p, ...m(p, P[(i + 1) % n]))); c.closePath(); };
const SKY = 'rgb(212,214,218)', UP = 'rgb(66,66,66)', DOWN = 'rgb(168,166,158)', WHITE = 'rgb(238,239,242)';
const adi = inst({ id: 'adi_front', name: 'STANDBY ATTITUDE INDICATOR', x: 1202, y: 902, w: 96, h: 90,
  data: S => ({ p: r1(clamp(own.pitch(S), -80, 80)), b: r1(S.air.bank) }), smooth: { p: 5, b: 5 },
  draw(c, d) {
    const at = lat => { const a = BALL.from - (lat - d.p) * BALL.gear; return { y: BALL.r * (Math.sin(a * RAD) - Math.sin(BALL.from * RAD)), k: Math.cos(a * RAD), a }; };
    const h = at(0), edge = h.a <= -88 ? -99 : h.a >= 88 ? 99 : h.y, bar = (x, y, w, t, ink) => { c.fillStyle = ink; c.fillRect(x - w, y - t / 2, w * 2, t); };
    c.save(); round(c, WINDOW); c.clip();
    c.save(); c.translate(BALL.x, BALL.y); c.rotate((BALL.lean - d.b) * RAD);
    c.fillStyle = SKY; c.fillRect(-99, -120, 198, 121 + edge); c.fillStyle = 'rgb(27,28,22)'; c.fillRect(-99, edge, 198, 220);
    if (Math.abs(edge) < 60) { let g = c.createLinearGradient(0, edge - 8, 0, edge); g.addColorStop(0, 'rgba(240,241,243,0)'); g.addColorStop(1, 'rgba(240,241,243,.9)'); c.fillStyle = g; c.fillRect(-99, edge - 8, 198, 8); }
    for (let lat = -80; lat <= 80; lat += 5) {
      if (!lat || lat === 25) continue; const p = at(lat), n = Math.abs(lat), ink = lat > 0 ? UP : DOWN; if (p.k < .22 || Math.abs(p.a) > 90) continue;
      const t = Math.max(.7, 1.5 * p.k); c.globalAlpha = Math.min(1, p.k * 1.5);
      bar(0, p.y, n % 10 === 5 || n === 30 || n === 60 ? 6.1 : 33.6, t, ink);
      const word = n === 15 ? lat > 0 ? ['CLI', 'MB'] : ['DI', 'VE'] : n === 30 || n === 60 ? [String(n / 10), '0'] : null;
      if (word) { c.save(); c.translate(0, p.y); c.scale(1, p.k); const f = n === 15 ? [8.2, 3.5, ink, .95] : [12, 6.4, ink, 1.1]; print(c, word[0], n === 15 ? lat > 0 ? -14.4 : -15 : -11, 0, ...f); print(c, word[1], n === 15 ? 14.4 : 11.4, 0, ...f); c.restore(); if (n > 15) { bar(-27, p.y, 6, t, ink); bar(27, p.y, 6, t, ink); } }
      c.globalAlpha = 1;
    }
    /* the pointer at the top goes round with it */
    path(c, [[0, -41.6], [4.2, -32], [-4.2, -32]]); c.fillStyle = WHITE; c.fill(); c.strokeStyle = 'rgba(30,30,30,.85)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-4.6, -31.8); c.lineTo(-.2, -42); c.stroke();
    c.restore();
    /* the little aeroplane: bars and dot white, what joins them black */
    c.save(); c.translate(1250.6, 947.4); c.rotate(BALL.lean * RAD);
    c.lineCap = 'butt'; c.strokeStyle = 'rgb(34,34,33)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-14.6, .6); c.lineTo(-3.4, .5); c.moveTo(3.4, .5); c.lineTo(14.6, .6); c.stroke();
    c.lineWidth = 1.7; c.beginPath(); c.moveTo(-15.6, 2.4); c.bezierCurveTo(-12, 15, 12, 15, 15.4, 2.4); c.moveTo(33, 2.6); c.bezierCurveTo(34.4, 6.8, 38, 9.4, 46, 9.8); c.stroke();
    c.fillStyle = 'rgba(60,60,58,.35)'; c.fillRect(-32.6, 1.4, 17.4, 1.4); c.fillRect(15, 1.4, 17.4, 1.4);
    c.fillStyle = WHITE; c.fillRect(-33, -1.8, 18, 3.4); c.fillRect(14.8, -1.8, 18, 3.4); c.beginPath(); c.arc(0, .2, 2.3, 0, 7); c.fill();
    c.restore();
    /* shadow under the top edge and all round */
    let g = c.createLinearGradient(0, 905, 0, 920); g.addColorStop(0, 'rgba(60,60,62,.55)'); g.addColorStop(.5, 'rgba(90,90,92,.2)'); g.addColorStop(1, 'rgba(90,90,92,0)'); c.fillStyle = g; c.fillRect(1202, 902, 96, 20);
    g = c.createLinearGradient(0, 968, 0, 989); g.addColorStop(0, 'rgba(12,12,11,0)'); g.addColorStop(1, 'rgba(12,12,11,.45)'); c.fillStyle = g; c.fillRect(1202, 966, 96, 24);
    round(c, WINDOW); c.strokeStyle = 'rgba(24,25,24,.45)'; c.lineWidth = 1.4; c.stroke();
    c.restore();
  },
  read: own.adiSays });

/* ---------------- the altimeter ---------------- its top. Once round for a thousand feet; three wheels, and two painted noughts */
const ALTC = [1446.4, 1090.8];
const ALTMARK = [[0, 1447.8, 1033.8], [50, 1466, 1040], [100, 1483, 1046.7], [150, 1493.8, 1060], [200, 1504.7, 1074.3], [300, 1502, 1109.7], [500, 1443, 1146], [700, 1387.5, 1107], [800, 1388.3, 1072.3], [850, 1400.8, 1058.8], [900, 1412, 1044.7], [950, 1430.5, 1039.2], [1000, 1447.8, 1033.8]];
const ALTS = (() => { let last = null; return ALTMARK.map(([v, x, y]) => { let a = Math.atan2(x - ALTC[0], ALTC[1] - y) / RAD; if (last !== null) a = last + ((a - last) % 360 + 540) % 360 - 180; last = a; return [v, a]; }); })();
const hand = v => { v = ((v % 1000) + 1000) % 1000; let i = 1; while (v > ALTS[i][0]) i++; const [a, x] = ALTS[i - 1], [b, y] = ALTS[i]; return x + (y - x) * (v - a) / (b - a); };
const alt = inst({ id: 'alt_front', name: 'STANDBY ALTIMETER', x: 1386, y: 1030, w: 124, h: 50, data: S => ({ v: Math.round(clamp(S.air.alt, 0, 99999)) }), smooth: { v: 6 },
  draw(c, d, A) {
    const step = u => { const q = d.v / u; return Math.floor(q) + clamp((q % 1 - 1) * u / 25 + 1, 0, 1); };                  // a wheel turns over in the last few feet
    c.save(); c.beginPath(); c.rect(1407.4, 1066.4, 35.4, 13.6); c.clip(); c.fillStyle = 'rgb(19,20,21)'; c.fillRect(1407, 1066, 36, 14);
    for (const [x, u] of [[1415.6, 10000], [1426.4, 1000], [1438, 100]]) {
      const p = step(u), i = Math.floor(p), f = p - i;
      for (const j of [0, 1]) { const n = ((i + j) % 10 + 10) % 10, y = 1072.8 + (j - f) * -14; if (Math.abs(y - 1072.8) > 13.6) continue;
        if (u === 10000 && !n) A.put('hatch', { dx: x - 1416.1, dy: y - 1073.2 }); else print(c, String(n), x, y, 9.4, 5.8, 'rgb(196,196,194)', 1.05); }
    }
    c.restore(); A.put('altN', { rot: hand(d.v) });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' });

/* ---------------- the armament panel ---------------- its windows are the photo's own with the figures taken out, and SEL is the lit one of station 2 in the photo, laid over the others */
const SEL = [, [624, -1], [668, 0], [709, 0], [749.5, 1], [791, 1], [833.4, .5], [875.6, 2.5]];
const arm0 = armPanel({ id: 'arm', view, name: 'ARMAMENT PANEL', face: 'arm', art }), arm = { ...arm0, draw(c, d, A) { arm0.draw(c, { ...d, sel: '' }, A); for (const n of d.sel) A.put('sel', { dx: SEL[n][0] - 668, dy: SEL[n][1] }); } };

/* ---------------- switches of other pictures ---------------- the water switch stands at OFF in the photo, the knob near BRT */
const h2o = inst({ id: 'h2oSw_front', name: 'H2O SWITCH', x: 326, y: 984, w: 98, h: 96, data: S => ({ p: S.sw.h2oSw }), draw(c, d, A) { if (d.p === 'to') A.face('h2oTo'); if (d.p === 'ldg') A.face('h2oLdg'); }, read: S => S.sw.h2oSw });
const arming = inst({ id: 'masterArm_front', name: 'MASTER ARM', x: 412, y: 824, w: 54, h: 68, data: S => ({ p: S.sw.masterArm }), draw(c, d, A) { if (d.p !== 'on') A.face('armOff'); }, read: S => S.sw.masterArm });
const brtR = inst({ id: 'brtR_front', name: 'RIGHT MPCD BRIGHTNESS', x: 1676, y: 470, w: 42, h: 46, data: S => ({ a: S.sw.mpcdRBrt === 'off' ? -267 : 0 }), smooth: { a: 9 }, draw(c, d, A) { if (d.a > -.5) return; A.face('brtR'); A.put('knobR', { rot: d.a }); }, read: S => S.sw.mpcdRBrt });

/* ---------------- what is outside, in a fight ---------------- the same sky and ground as in the HUD. The photo looks down at the panel, so straight ahead is over its upper edge:
   where the HUD's own lines, which can be read over the glareshield, say it is. The pane before the little camera is a shade lighter, with a darker rim */
const PANE = [[[[952, 95], [1052, 95], [1061, 104], [952, 104]], 'rgba(24,42,62,.42)'], [[[952, 104], [1061, 104], [1060, 147], [952, 147]], 'rgba(170,200,220,.14)']];
const outside = fightSky({ id: 'sky_front', view, art, cam: { x: 1038, y: -173, deg: 35 }, glass: PANE.map(([poly, fill]) => ({ poly, fill })), edges() {} });

export const gauges = [
  outside,
  ufc({ id: 'ufc', view, name: 'UP-FRONT CONTROL', face: 'ufc', art }), odu({ id: 'odu', view, name: 'OPTION DISPLAY', face: 'odu', art }), channels({ id: 'chans', view, name: 'COMM CHANNELS', face: 'chans', art }),
  mpcd({ id: 'mpcdL', view, side: 'l', name: 'LEFT MPCD' }), modeLts({ id: 'modeLts', view, name: 'MASTER MODE LIGHTS', art }), warnLts({ id: 'warnR', view, name: 'WARNING LIGHTS' }), cautLts({ id: 'cautL', view, name: 'CAUTION LIGHTS' }),
  mpcd({ id: 'mpcdR_front', view, side: 'r', name: 'RIGHT MPCD', deco: true }), engPanel({ id: 'engP_front', view, name: 'ENGINE PANEL', deco: true, face: 'eng', art }), fuelPanel({ id: 'fuelQ_front', view, deco: true }), arm, hudStrip({ id: 'hud_front', view, deco: true, face: 'hud', art }),
  asi, adi, alt, h2o, brtR, arming,
];
