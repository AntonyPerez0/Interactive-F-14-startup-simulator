/* ============================================================
   MIG-21BIS · INSTRUMENTS · THE FLIGHT PANEL
   Airspeed, altimeter, radar altimeter, the horizon KPP, the course dial NPP, the DA-200 with
   climb, turn and ball, Mach and true airspeed, the radar's screen and the lamps. Round the edge,
   only to look right: the clock, the engine's dials, the pressures, the fuel.

   Every scale was measured off the printed marks, in photo pixels. The dials are seen at an angle and
   are ellipses in the photo, so a needle is turned in the plane of its dial: `E` is what the round dial
   became in the photo, `p` where the needle is pinned, and the angles are those on the round dial.
   The needles are the photographed ones. The tape of the KPP and the card of the NPP, which show more than
   any photo does, are drawn on the shapes measured from it.
   ============================================================ */
import { art } from './main.art.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';
import { LENS, gearLts, leftLts, lens, radar } from './glass.js';

const view = 'main', RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const num = (v, dp = 0) => v.toFixed(dp).replace(/^-(0(\.0+)?)$/, '$1');
const inst = o => ({ view, kind: 'inst', art, ...o });
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const line = (c, P, w, ink) => { path(c, P); c.lineWidth = w; c.strokeStyle = ink; c.stroke(); };

/* ---------------- a needle, turned in the plane of its dial ---------------- */
const turned = (c, { p, E }, deg, fn) => {
  const [a, b, d, e] = E, k = a * e - b * d;
  c.save(); c.translate(...p); c.transform(a, b, d, e, 0, 0); c.rotate(deg * RAD); c.transform(e / k, -b / k, -d / k, a / k, 0, 0); c.translate(-p[0], -p[1]); fn(); c.restore();
};
/* `turn`: how much a whole turn is worth, for a needle that goes round more than once */
const angle = (h, v) => h.turn ? Math.floor(v / h.turn) * 360 + angleOf(h.scale, v - Math.floor(v / h.turn) * h.turn) : angleOf(h.scale, v);
const dial = g => inst({ id: g.id, name: g.name, deco: g.deco, x: g.x, y: g.y, w: g.w, h: g.h,
  data: S => ({ ...Object.fromEntries(g.hands.map((h, i) => ['a' + i, r1(angle(h, h.value(S)))])), ...(g.more && g.more(S)) }),
  smooth: Object.fromEntries(g.hands.map((h, i) => ['a' + i, h.quick || 5])),
  draw(c, d, A) {
    if (g.clip) { path(c, g.clip); c.closePath(); c.clip(); }
    if (g.face) A.face(g.face);
    if (g.under) g.under(c, d, A);
    g.hands.forEach((h, i) => turned(c, h.pin || g, d['a' + i] - h.home, () => { A.put(h.put); if (h.root) A.put(h.put, { dx: h.root[0], dy: h.root[1] }); }));
    (g.over || []).forEach(n => A.put(n));
  },
  read: g.read });

/* ---------------- airspeed ---------------- km/h, once round for 1000. A figure 1 comes up in the small window then */
const ASI = [[0, -2.6], [50, 15.2], [100, 33.4], [150, 50.6], [200, 68.2], [250, 86.8], [300, 105.2], [350, 122.8], [400, 140.9], [450, 158.7], [500, 176.1], [550, 194.4], [600, 212.4], [650, 229.5], [700, 247.9], [750, 265.6], [800, 283.8], [850, 302.2], [900, 321.3], [950, 340], [1000, 357.4]];
const asi = dial({ id: 'asi', name: 'AIRSPEED', x: 376, y: 330, w: 212, h: 202, p: [483, 431], E: [1.0412, 0.0741, 0.0741, 0.9657], face: 'asi',
  hands: [{ put: 'asiN', home: 223.4, scale: ASI, turn: 1000, value: own.kmhShown }],
  more: S => ({ k: own.kmh(S) >= 1000 ? 1 : 0 }), under(c, d) { if (d.k) line(c, [[480.5, 376], [481, 392]], 2.6, 'rgb(172,161,143)'); },
  read: S => num(own.kmh(S)) + ' km/h' });

/* ---------------- height ---------------- the long needle once round for 1000 m, the short one km */
const ALT = [[0, -.5], [500, 175.4], [550, 193], [600, 211.7], [650, 231], [700, 250.6], [750, 268.8], [800, 287.5], [850, 306.3], [900, 324.4], [950, 341.8], [1000, 359.5]];
const KM = [[0, -1.5], [5, 57], [10, 105.4], [15, 159.6], [20, 217.2], [25, 281.4], [30, 340.6]];
const alt0 = { p: [517, 671], E: [1.0642, 0.0603, 0.0603, 0.9431] };
const alt = dial({ id: 'alt', name: 'ALTIMETER', x: 420, y: 586, w: 196, h: 166, p: [517, 671], E: [1.0642, 0.0603, 0.0603, 0.9431], face: 'alt',
  hands: [{ put: 'altS', home: 63.1, scale: KM, value: S => own.metres(S) / 1000 }, { put: 'altL', home: 302.1, scale: ALT, turn: 1000, value: own.metres }], over: ['altKnob'],
  under(c, d) { turned(c, alt0, d.a1 - 302.1, () => { soft(c, .6); c.strokeStyle = c.fillStyle = 'rgba(9,7,5,.94)'; c.lineWidth = 5.4; c.beginPath(); c.moveTo(517, 671); c.lineTo(561, 698.6); c.stroke(); c.beginPath(); c.arc(562, 699.4, 4.4, 0, 7); c.arc(517, 671, 7.5, 0, 7); c.fill(); c.filter = 'none'; }); },      // its dark tail
  read: S => num(own.metres(S)) + ' m' });

/* the radio altimeter: over 600 m its needle hangs straight down, behind the lettering */
const RALT = [[0, -124.8], [10, -103.3], [20, -86.8], [30, -67.4], [40, -52.6], [50, -31.5], [60, -21.4], [70, -7.4], [80, -2.1], [90, 6.8], [100, 11.7], [200, 44.4], [300, 74.7], [400, 93.4], [600, 117.3], [640, 185.9]];
const ralt = dial({ id: 'ralt', name: 'RADAR ALTIMETER', x: 452, y: 808, w: 170, h: 134, p: [538.3, 875], E: [1.1301, 0.0714, 0.0714, 0.8894], face: 'ralt',
  hands: [{ put: 'raltN', home: 185.9, root: [.7, -8], scale: RALT, value: S => own.radAltOn(S) ? own.height(S) : 0 }], over: ['raltDisc', 'raltKnob'],
  read: S => !own.radAltOn(S) ? 'no power' : own.height(S) > 600 ? 'over 600 m' : num(own.height(S)) + ' m' });

/* ---------------- figures, one stroke thick, as on the tape and the card ---------------- one high, from the middle */
const FIG = {
  0: 'M0,-.5C.42,-.5 .42,.5 0,.5C-.42,.5 -.42,-.5 0,-.5Z', 1: 'M0,-.5L0,.5', 2: 'M-.29,-.24C-.29,-.6 .29,-.6 .29,-.23C.29,.02 -.1,.22 -.31,.5L.31,.5', 3: 'M-.26,-.4C-.1,-.58 .26,-.54 .26,-.26C.26,-.06 .06,-.03 -.06,-.03C.14,-.03 .32,.04 .32,.23C.32,.54 -.08,.58 -.31,.4',
  4: 'M.08,-.5L-.34,.22L.34,.22M.14,-.06L.14,.5', 5: 'M.27,-.5L-.19,-.5L-.23,-.06C0,-.2 .32,-.12 .32,.18C.32,.52 -.05,.58 -.3,.42', 6: 'M.18,-.5C-.12,-.28 -.31,-.06 -.31,.18C-.31,.6 .31,.6 .31,.18C.31,-.16 -.2,-.18 -.3,.1', 7: 'M-.31,-.5L.31,-.5L-.1,.5',
  8: 'M0,-.04C-.33,-.04 -.33,-.5 0,-.5C.33,-.5 .33,-.04 0,-.04C-.42,-.04 -.42,.5 0,.5C.42,.5 .42,-.04 0,-.04Z', 9: 'M-.18,.5C.12,.28 .31,.06 .31,-.18C.31,-.6 -.31,-.6 -.31,-.18C-.31,.16 .2,.18 .3,-.1' };
const STROKES = Object.fromEntries(Object.entries(FIG).map(([n, d]) => [n, d.match(/[MLCZ][^MLCZ]*/g).map(t => [t[0], (t.slice(1).match(/-?[\d.]+/g) || []).map(Number)])]));
function figures(c, s, x, y, w, h, gap, thick, ink) {                           // x, y the middle; w and h of one figure
  c.strokeStyle = ink; c.lineJoin = 'round'; c.lineWidth = thick;
  [...s].forEach((n, i) => {
    const X = x + (i - (s.length - 1) / 2) * gap;
    c.beginPath();
    for (const [k, v] of STROKES[n]) { const q = v.map((u, j) => j % 2 ? y + u * h : X + u * w);
      if (k === 'M') c.moveTo(...q); else if (k === 'C') c.bezierCurveTo(...q); else if (k === 'Z') c.closePath(); else for (let j = 0; j < q.length; j += 2) c.lineTo(q[j], q[j + 1]); }
    c.stroke();
  });
}
const soft = (c, px) => { const m = c.getTransform(); c.filter = `blur(${px * Math.hypot(m.a, m.b)}px)`; };        // the photo is not as sharp as a pen

/* ---------------- the horizon, KPP ----------------
   A drum with figures on it behind a window. `level` is where a mark lies that is `d` degrees over the nose: a drum 246 pixels
   thick, seen from a little above, fitted to two photos within a pixel. */
const level = d => 472.5 - 246.4 * (Math.sin((d * RAD) - .322) - Math.sin(-.322));
const midX = y => 806.3 + (y - 406) * .037;
const WINDOW = [[742.6, 395], [766, 381], [848, 381.4], [871, 396], [871.6, 447], [874.6, 541], [858, 553.6], [770, 553], [749, 541], [745, 447]];
const KPP = { p: [809.6, 473.6], E: [1.03, 0, 0, .971] };
const WHITE = 'rgb(206,194,177)', BIRD = 'rgb(192,182,165)', YELLOW = 'rgb(166,137,46)';
const WING = [[[709.5, 472.8], [737, 476.4], [757, 482], [776, 489], [788, 489], [800, 486], [805, 484.6]], [[814, 484.4], [832, 489.4], [844, 490], [851, 489], [880, 479.4], [911, 474.8]]];
const kpp = inst({ id: 'kpp', name: 'ATTITUDE (KPP)', x: 698, y: 372, w: 222, h: 212,
  data: S => { const k = own.kpp(S); return { pitch: r1(clamp(k.pitch, -85, 85)), bank: r1(k.bank) }; }, smooth: { pitch: 6, bank: 6 },
  draw(c, d, A) {
    A.face('kpp');
    c.save(); path(c, WINDOW); c.closePath(); c.clip();
    c.fillStyle = 'rgb(18,16,13)'; c.fillRect(738, 376, 142, 184);
    const y0 = level(.35 - d.pitch);
    if (y0 > 376) {
      let g = c.createLinearGradient(742, 0, 872, 0); [[0, '150,134,114'], [.3, '166,150,131'], [.72, '166,150,131'], [1, '156,140,120']].forEach(([p, k]) => g.addColorStop(p, `rgb(${k})`));
      c.fillStyle = g; path(c, [[738, 370], [880, 370], [880, y0 + .9], [738, y0 - .5]]); c.closePath(); c.fill();
      for (let i = 0; i < 520; i++) { const n = q => { const v = Math.sin(i * 127.1 + q) * 43758.5453; return v - Math.floor(v); }, y = y0 - n(3) * 190; if (y > 378) { c.fillStyle = i % 2 ? 'rgba(255,240,220,.05)' : 'rgba(60,40,24,.05)'; c.fillRect(740 + n(7) * 134, y, 1 + n(5) * 1.4, 1.2); } }      // the paint has a grain
      c.fillStyle = 'rgba(40,30,20,.5)'; c.fillRect(738, y0 - .3, 142, .9);
    }
    soft(c, .4);
    for (let i = -36; i <= 36; i++) {
      const e = i * 2.5, five = i % 2 === 0;
      if (!i || !five && Math.abs(i) > 1) continue;
      const y = level(e - d.pitch), v = e - d.pitch, ten = i % 4 === 0;
      if (v > 40 || v < -40 || y < 366 || y > 566) continue;
      const ink = e > 0 ? 'rgb(20,15,11)' : WHITE, k = Math.cos(v * RAD - .322), x = midX(y), t = 2.9 * k + .3, at = X => y + (X - x) * .024;       // the marks lie on the drum: flatter towards the edges
      const bar = (a, b, w = t) => line(c, [[x + a, at(x + a)], [x + b, at(x + b)]], w, ink);
      if (ten) { bar(-41.6, -23); bar(22.6, 40.8); c.save(); c.transform(1, .024, .037, 1, -.037 * y, -.024 * x); figures(c, String(Math.abs(e)), x + (Math.abs(e) < 20 ? -.6 : 0), y, 15.5, 17.4 * k + .6, 18.6, 2.2, ink); c.restore(); }
      else if (five) bar(-23.4, 23.8);
      else bar(-11.4, 11.6, t * .85);
    }
    c.filter = 'none';
    const s = c.createLinearGradient(0, 380, 0, 554); [[0, .16], [.05, 0], [.955, 0], [1, .5]].forEach(([p, a]) => s.addColorStop(p, `rgba(14,10,8,${a})`)); c.fillStyle = s; c.fillRect(738, 376, 142, 184);
    c.restore();
    /* the bird leans, its ring and the two bars stay */
    soft(c, .4); c.lineJoin = 'round';
    turned(c, KPP, d.bank, () => {
      for (const [w, ink] of [[4.2, 'rgba(12,9,7,.3)'], [2.7, BIRD]]) { WING.forEach(P => line(c, P, w, ink)); line(c, [[778, 490], [778.4, 501]], w + .3, ink); line(c, [[844, 491], [844.4, 502]], w + .3, ink); }
    });
    c.strokeStyle = 'rgba(12,9,7,.3)'; c.lineWidth = 3.8; c.beginPath(); c.arc(809.2, 472, 10.9, 0, 7); c.stroke(); c.strokeStyle = 'rgb(204,192,175)'; c.lineWidth = 2.3; c.beginPath(); c.arc(809.2, 472, 10.9, 0, 7); c.stroke();
    line(c, [[747, 473], [856, 474.2]], 3.4, YELLOW); line(c, [[807.2, 440.4], [811.8, 548]], 4, YELLOW); line(c, [[806.3, 441], [810.7, 548]], 1, 'rgba(196,168,60,.5)');
    c.filter = 'none';
  },
  read: S => { const k = own.kpp(S); return Math.abs(k.pitch).toFixed(0) + '\u00b0 nose ' + (k.pitch < 0 ? 'down' : 'up') + ', ' + Math.abs(k.bank).toFixed(0) + '\u00b0 ' + (k.bank < 0 ? 'left' : 'right') + ' bank' + (own.kppOk(S) ? '' : ', still toppled'); } });

/* ---------------- the course dial, NPP ----------------
   `on` puts a place on the round card, degrees and radius, into the photo; the long marks end at 1. The shadow of the
   rim lies on the card's edge above and to the right: outside `LIT` the marks are grey. */
const CARD = [87.77057, 19.130003, 821.999874, -1.3613152, 90.8808943, 766.987133, -.00247465, .01953970];
const on = (deg, r) => { const u = r * Math.sin(deg * RAD), v = -r * Math.cos(deg * RAD), [a, b, x, d, e, y, g, h] = CARD, z = g * u + h * v + 1; return [(a * u + b * v + x) / z, (d * u + e * v + y) / z]; };
const LIT = [818, 771, 101, 79.5];
const PAPER = 'rgb(190,181,167)', PALE = 'rgb(92,86,76)', FINE = 'rgb(146,140,129)';
const npp = inst({ id: 'npp', name: 'COURSE (NPP)', x: 714, y: 674, w: 214, h: 182,
  data: S => { const h = own.nppHdg(S), b = own.arcBrg(S); return { s: r1(Math.sin(h * RAD) * 100), c: r1(Math.cos(h * RAD) * 100), arc: b ?? 999 }; }, smooth: { s: 5, c: 5 },
  draw(c, d, A) {
    const hdg = Math.atan2(d.s, d.c) / RAD;
    A.face('npp');
    const card = (tick, fine, ink) => {
      soft(c, .35);
      for (let v = 0; v < 360; v += 2) v % 10 ? line(c, [on(v - hdg, 1.045), on(v - hdg, 1.108)], .85, fine) : line(c, [on(v - hdg, 1), on(v - hdg, 1.108)], 2.1, tick);
      for (let n = 0; n < 36; n += 3) {
        const t = n * 10 - hdg - .7, o = on(t, .845), a = on(t + 1, .845), b = on(t, .845 + .01745), k = 57.3 / .845;           // how the card lies just there
        c.save(); c.transform((a[0] - o[0]) * k / 100, (a[1] - o[1]) * k / 100, (o[0] - b[0]) * .573, (o[1] - b[1]) * .573, ...o);
        figures(c, String(n), 0, 0, 13.5, 13.4, n === 12 || n === 15 || n === 18 ? 9.2 : 11.6, 1.7, ink); c.restore();
      }
      c.filter = 'none';
    };
    const lit = () => { c.beginPath(); c.ellipse(LIT[0], LIT[1], LIT[2], LIT[3], 0, 0, 7); };
    c.save(); c.beginPath(); c.rect(714, 674, 214, 182); c.ellipse(LIT[0], LIT[1], LIT[2], LIT[3], 0, 0, 7); c.clip('evenodd'); card(PALE, 'rgb(74,69,61)', PALE); c.restore();
    c.save(); lit(); c.clip(); card(PAPER, FINE, 'rgb(142,135,122)'); c.restore();
    /* the course needle stands where it was set, on 95: it goes round with the card, and so do the small marks inside it, each figure on a black plate */
    const N = 'rgb(200,189,172)', E = 'rgba(8,6,5,.55)', crs = 94.4 - hdg, arc = d.arc === 999 ? 45.3 : d.arc - hdg;
    soft(c, .4);
    for (const [t, n, far, near] of [[-35.8, 3, .566, .453], [-15.4, 4, .566, .45], [15.4, 4, .566, .45], [35.8, 3, .566, .453], [146.4, 2, .615, .488], [-146.4, 2, .615, .488]]) {
      const a = crs + t, q = 3.2, o = on(a, near), k = 1 / near * 57.3, u = on(a + 1, near), v = on(a, near + .01745);
      c.fillStyle = N; path(c, [[far - .033, -q], [far + .033, -q], [far + .033, q], [far - .033, q]].map(([r, w]) => on(a + w, r))); c.closePath(); c.fill();
      c.save(); c.transform((u[0] - o[0]) * k / 100, (u[1] - o[1]) * k / 100, (o[0] - v[0]) * .573, (o[1] - v[1]) * .573, ...o); c.fillStyle = 'rgb(9,7,6)'; c.fillRect(-6.4, -8, 12.8, 14); figures(c, String(n), 0, 0, 7, 9.2, 0, 1.3, N); c.restore();
    }
    c.lineJoin = 'miter'; c.lineCap = 'butt'; soft(c, .35);
    const at = (deg, r, w) => { const a = Math.atan2(w, r) / RAD; return on(deg + a, Math.hypot(r, w)); };                           // w to the side of the line
    for (const [more, ink] of [[1.6, E], [0, N]]) {
      line(c, [at(crs, 1.108, 0), at(crs, .7, 0)], 2.6 + more, ink);
      line(c, [at(crs, .7, 0), at(crs, .622, .062), at(crs, .5, .062), at(crs, .5, -.062), at(crs, .622, -.062), at(crs, .7, 0), at(crs, .622, .062)], 2.4 + more, ink); line(c, [at(crs, .507, .06), at(crs, .507, -.06)], 3.4 + more, ink);
      const b = crs + 180; line(c, [at(b, 1.09, 0), at(b, .98, 0)], 2.6 + more, ink);
      line(c, [at(b, .97, 0), at(b, .915, .058), at(b, .556, .064), at(b, .556, -.064), at(b, .915, -.058), at(b, .97, 0), at(b, .915, .058)], 2.3 + more, ink);
      line(c, [at(arc, 1.125, 0), at(arc, .74, 0)], 2.9 + more, ink);
      c.fillStyle = ink; const m = more / 170; path(c, [at(arc, .765 + m, 0), at(arc, .735, .062 + m), at(arc, .648 - m, .036 + m), at(arc, .648 - m, -.036 - m), at(arc, .735, -.062 - m)]); c.closePath(); c.fill();
      const t = arc + 180; line(c, [at(t, 1.08, 0), at(t, .97, 0)], 2.6 + more, ink); line(c, [at(t, .8, 0), at(t, .725, 0)], 3 + more, ink);
      line(c, Array.from({ length: 25 }, (_, i) => at(t, .888 + .078 * Math.cos(i * 15 * RAD), .078 * Math.sin(i * 15 * RAD))), 2.6 + more, ink);
    }
    c.filter = 'none';
  },
  read: own.nppSays });

/* ---------------- climb and turn, DA-200 ----------------
   m/s, up over the top. The yellow blade hangs from a pin at the foot of the dial and leans with the turn: 30 degrees of bank is the last mark */
const CLIMB = [[-200, 128.6], [-150, 146.5], [-100, 165.7], [-50, 191.3], [-40, 194.2], [-30, 197.9], [-20, 202], [-15, 219.7], [-10, 238], [-5, 255.1], [0, 273.1], [5, 291.1], [10, 308.9], [15, 326.1], [20, 343.5], [30, 346.8], [40, 350], [50, 353.1], [100, 378.2], [150, 395.6], [200, 413.3]];
const DA = { p: [1119.8, 496], E: [1.0444, -0.0193, -0.0193, 0.9578] }, GOLD = 'rgb(186,146,22)', GOLD2 = 'rgb(156,120,26)';
/* what the blade shows through: a long round-ended slot in a black plate that leans with it, black on black */
const slot = (c, r, w, deg, line) => { const a = deg * RAD, q = Math.PI / 2, end = s => [Math.sin(a) * r * s, -Math.cos(a) * r];
  c.beginPath(); c.arc(0, 0, r + w, -q - a, -q + a); c.arc(...end(1), w, a - q, a + q); c.arc(0, 0, r - w, -q + a, -q - a, true); c.arc(...end(-1), w, q - a, 3 * q - a); c.closePath();
  c.fillStyle = 'rgba(9,8,7,.45)'; c.fill(); c.lineWidth = line; c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke(); };
const da200 = inst({ id: 'da200', name: 'CLIMB AND TURN (DA-200)', x: 1020, y: 405, w: 196, h: 178,
  data: S => ({ v: r1(angleOf(CLIMB, own.sink(S))), t: r1(clamp(own.turnNeedle(S), -32, 32)) }), smooth: { v: 5, t: 5 },
  draw(c, d, A) {
    A.face('da');
    c.save(); c.translate(1113, 577); c.rotate((3.2 + d.t * .843) * RAD); soft(c, .35); c.lineJoin = 'miter';
    slot(c, 81.5, 6.4, 36, 1.3);
    c.fillStyle = 'rgba(15,12,9,.8)'; path(c, [[-6, -11], [6, -11], [4.8, -64], [11.6, -75], [-11.6, -75], [-4.8, -64]]); c.closePath(); c.fill(); path(c, [[-4.4, -88], [4.4, -88], [4.2, -113], [-4.2, -113]]); c.closePath(); c.fill();
    line(c, [[-6, -12.8], [6, -12.8]], 2.8, GOLD2);
    line(c, [[-5.2, -13], [-3.8, -66]], 1.5, GOLD2); line(c, [[5.2, -13], [3.8, -66]], 1.5, GOLD2); line(c, [[0, -13], [0, -70]], 2, GOLD2);
    c.fillStyle = GOLD; path(c, [[-4.8, -62], [-5.6, -67], [-11.4, -71.6], [-11.4, -75], [-1.6, -75], [-1.6, -69.6], [-3, -62]]); c.closePath(); c.fill(); path(c, [[4.8, -62], [5.6, -67], [11.4, -71.6], [11.4, -75], [1.6, -75], [1.6, -69.6], [3, -62]]); c.closePath(); c.fill();
    line(c, [[-11.4, -87], [-3.4, -87], [-3.4, -119]], 1.4, GOLD2); line(c, [[11.4, -87], [3.4, -87], [3.4, -112]], 1.4, GOLD2); line(c, [[0, -87], [0, -121]], 2.8, GOLD);
    c.restore();
    turned(c, DA, d.v - 197.2, () => A.put('daN'));
  },
  read: S => { const v = own.sink(S), t = own.turnNeedle(S); return (v > .5 ? '+' : '') + num(v) + ' m/s, ' + (Math.abs(t) < 3 ? 'no turn' : t < 0 ? 'turning left' : 'turning right'); } });

/* ---------------- Mach, and true airspeed in thousands of km/h ---------------- two needles on one scale, both at .6 for less */
const TAS = [[.6, 12.5], [.7, 25.3], [.8, 39.7], [.9, 54], [1, 67.2], [1.1, 81], [1.2, 95.2], [1.3, 109.6], [1.4, 123.9], [1.5, 139.7], [1.6, 153.9], [1.7, 168.5], [1.8, 183.1], [1.9, 197.2], [2, 211.1], [2.1, 225], [2.2, 239.4], [2.3, 253.6], [2.4, 267.3], [2.5, 281.7], [2.6, 295.6], [2.7, 308.9], [2.8, 322.6], [2.9, 336.4], [3, 350]];
const tasM = dial({ id: 'tasM', name: 'MACH AND TRUE AIRSPEED', x: 1014, y: 666, w: 172, h: 146, p: [1099.5, 741.5], E: [1.0867, -0.0133, -0.0133, 0.9204], face: 'tas',
  hands: [{ put: 'tasN', home: 45, scale: TAS, value: S => S.air.tas * 1.852 / 1000 }, { put: 'machN', home: 32.2, scale: TAS, value: S => S.air.mach }],
  read: S => num(S.air.mach, 2) + ' M, ' + num(S.air.tas * 1.852) + ' km/h' });

/* ---------------- only to look right ---------------- */
const HOURS = [[0, 2.3], [1, 29.4], [2, 58.9], [3, 89.4], [4, 121.5], [5, 151.9], [6, 182], [7, 212.7], [8, 243], [9, 274.4], [10, 304.7], [11, 333.7], [12, 362.3]];
const clock = dial({ id: 'clock_main', name: 'CLOCK', deco: true, x: 990, y: 862, w: 180, h: 142, p: [1079.2, 937.5], E: [1.1509, -0.0187, -0.0187, 0.8692], face: 'clock',
  clip: [[1010, 862], [1170, 862], [1170, 1004], [1046, 1004], [1036, 975], [1026, 946], [1016, 927], [1003, 918], [990, 918], [990, 890]],          // the stick stands in front of the rest
  hands: [{ put: 'clkH', home: 182, scale: HOURS, turn: 12, value: S => own.clock(S).h }, { put: 'clkM', home: 2.4, scale: HOURS, turn: 12, value: S => own.clock(S).m / 5 }, { put: 'clkS', home: 60.9, scale: HOURS, turn: 12, quick: 9, value: S => own.clock(S).s / 5 }] });
const RPM = [[0, 50.9], [10, 85.2], [20, 117.5], [30, 150.5], [40, 182.9], [50, 215.7], [60, 246.8], [70, 276.8], [80, 306], [90, 334.1], [100, 364.5], [110, 397.2]];
const RP = { p: [1935.8, 477.2], E: [1.0678, -0.1513, -0.1513, 0.9579] };
const rpm = inst({ id: 'rpm_main', name: 'ENGINE RPM', deco: true, x: 1822, y: 380, w: 98, h: 200, data: S => ({ a: r1(angleOf(RPM, own.n1(S))), b: r1(angleOf(RPM, own.n2(S))) }), smooth: { a: 5, b: 5 },
  draw(c, d, A) { turned(c, RP, d.b - 225.4, () => A.put('n2N', { dx: 300 })); turned(c, RP, d.a - 175.6, () => A.put('n1N', { dx: 300 })); } });
const egt = dial({ id: 'egt_main', name: 'TURBINE TEMPERATURE', deco: true, x: 1778, y: 612, w: 142, h: 160, p: [1872.5, 709], E: [1.1132, -0.1303, -0.1303, 0.9136], face: 'egt',
  hands: [{ put: 'egtN', home: -88.5, root: [9, -.6], scale: [[0, -108.9], [300, -102.8], [400, -80.7], [500, -50.5], [600, -13], [700, 32.1], [800, 91.8], [900, 125.2]], value: own.egt }], over: ['egtDisc', 'egtKnob'] });
const fuel = dial({ id: 'fuel_main', name: 'FUEL', deco: true, x: 1716, y: 822, w: 186, h: 146, p: [1810.8, 903.5], E: [1.1667, -0.1453, -0.1453, 0.8752], face: 'fuel',
  hands: [{ put: 'fuelN', home: 20.9, root: [-3, 5], scale: [[0, -145.6], [1, -91.1], [2, -43.6], [3, 1.1], [4, 52.9], [5, 114.3], [6, 172]], value: S => own.fuelShown(S) / 1000 }], over: ['fuelHub', 'fuelKnob'] });
const hyd = dial({ id: 'hyd_main', name: 'HYDRAULIC PRESSURES', deco: true, x: 1546, y: 868, w: 144, h: 114, face: 'hyd',
  hands: [{ put: 'hydU', pin: { p: [1574.8, 886.7], E: [1.1718, -.087, -.087, .8598] }, home: 117.5, scale: [[0, 197.9], [100, 161.3], [200, 122.5], [300, 86.6]], value: own.boosterP },
    { put: 'hydL', pin: { p: [1650.4, 960.8], E: [1.1334, -.124, -.124, .8959] }, home: -14.1, scale: [[0, -95.8], [100, -57.4], [200, -11], [300, 22.6]], value: own.mainP }], over: ['hydKnob'] });

/* the dial of the stabiliser drive: cut off by the edge of the photo, so its needle is only seen while it rests at the foot of the scale */
const aru = dial({ id: 'aru_main', name: 'STABILIZER DRIVE', deco: true, x: 640, y: 0, w: 120, h: 60, p: [718, 8], E: [1, 0, 0, 1],
  hands: [{ put: 'aruN', home: -121, scale: [[450, -121], [500, -94], [550, -68], [600, -46], [700, 2], [850, 88]], value: S => S.aru }] });

/* ---------------- switches worked in another picture ----------------
   Each is the photo itself until the switch is moved, and then a piece of another photo, taken from nearly the same place.
   The two canopy levers were only photographed together: they go back when the lock is opened. */
const moved = (id, box, show) => inst({ id, name: 'SWITCH', deco: true, x: box[0], y: box[1], w: box[2], h: box[3], data: S => ({ f: show(S.sw) }), draw(c, d, A) { if (d.f) A.face(d.f); } });
const switches = [
  moved('canopy_main', [0, 488, 352, 324], w => w.canopyLock === 'unlocked' ? 'canAft' : ''),
  moved('gear_main', [226, 600, 226, 268], w => ({ down: 'gDown', up: 'gUp' })[w.gearLever] || (w.gearLock === 'unlocked' ? 'gFree' : '')),
  moved('light_main', [144, 752, 88, 110], w => ({ taxi: 'lTaxi', landing: 'lLand' })[w.lightSw] || ''),
  moved('master_main', [188, 0, 70, 136], w => w.masterMode === 'gnd' ? 'mGnd' : ''),
  moved('net_main', [1356, 78, 80, 48], w => w.netSw === 'off' ? 'nOff' : ''),
  moved('msl_main', [288, 0, 60, 136], w => ({ sar: 'tSar', neut: 'tNeut' })[w.mslType] || ''),
];
/* SORC alight, and the wheels' red lights, are the photographed ones. The green lights are where another photo has them */
const sorcLamp = lens({ id: 'sorcLt', view, name: 'SORC (MASTER CAUTION)', items: LENS.sorc_main, art });
const sorc = { ...sorcLamp, x: 876, y: 200, w: 82, h: 88, draw(c, d, A) { if (d.on === '1') A.face('sorcOn'); } };
const legs = gearLts({ id: 'gearLts_main', view, deco: true, art, face: 'gearL',
  win: [[[169.5, 911], [227, 883], [174, 935.5], [230, 904.5]], [[335, 825], [380, 802], [338, 845.5], [382, 823]], [[341.5, 857.5], [385.5, 835.5], [344, 879.5], [387.5, 855]]] });
const wheels = { ...legs, draw(c, d, A) { if (d.legs !== 'red') legs.draw(c, d, A); } };

/* the screen while there is a picture: the photo's own glow, its printing and yellow bars taken out, because glass.js draws them */
const SCREEN = { id: 'radar', view, name: 'RADAR SCREEN', art, n: 1 };        // in one piece: seams show in the clutter
const shut = radar({ ...SCREEN, face: 'scope' }), open = radar({ ...SCREEN, face: 'scopeOn', on: ['rgba(0,0,0,0)', 'rgba(0,0,0,0)'] });
const screen = { ...shut, draw(c, d, A) { (d.st === 'off' || d.st === 'stby' ? shut : open).draw(c, d, A); } };
/* four red dots in each of the radar's eight buttons. The photo has them lit: they are out until the radar is ON */
const dots = inst({ id: 'dots_main', name: 'LIGHTS OF THE RADAR BUTTONS', deco: true, x: 1366, y: 230, w: 412, h: 122, data: S => ({ on: own.radarLit(S) ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.face('btns'); } });
/* the white lungs of the oxygen dial are open in the photo: outlines while they are shut, as in the other pictures */
const LUNG = [[[12.6, 924], [23, 916.4], [28.4, 914.6], [31.6, 917], [39, 936], [38.4, 940.6], [32, 946.6], [27, 946], [23, 942]], [[39.8, 906], [47, 899.8], [54, 899.4], [58.4, 903], [58.6, 911], [57, 930.6], [52, 935.6], [46.4, 935.4], [43, 931], [41, 919]]];
const lungs = inst({ id: 'lungs_main', name: 'OXYGEN FLOW', deco: true, x: 4, y: 892, w: 64, h: 62, data: S => ({ open: own.breath(S) }),
  draw(c, d) { if (d.open) return; c.fillStyle = 'rgb(17,12,10)'; c.strokeStyle = 'rgb(172,160,146)'; c.lineWidth = 1.5; c.lineJoin = 'round'; LUNG.forEach(P => { path(c, P); c.closePath(); c.save(); c.lineWidth = 3.4; c.strokeStyle = c.fillStyle; c.stroke(); c.restore(); c.fill(); c.stroke(); }); },
  read: S => own.breath(S) ? 'open' : 'shut' });

export const gauges = [asi, alt, ralt, kpp, npp, da200, tasM,
  screen, sorc, lens({ id: 'gyroLt', view, name: 'GYRO LAMP', items: LENS.gyro_main }),
  clock, rpm, egt, fuel, hyd, aru, wheels, ...switches, dots, lungs,
  leftLts({ id: 'left_main', view, deco: true, art, face: 'left' }), lens({ id: 'arrest_main', view, deco: true, items: LENS.arrest_main }), lens({ id: 'oil_main', view, deco: true, items: LENS.oil_main }), lens({ id: 'seal_main', view, deco: true, items: LENS.seal_main }), lens({ id: 'r60_main', view, deco: true, items: LENS.r60_main }),
  lens({ id: 'stab_main', view, deco: true, items: LENS.stab_main }),
];
