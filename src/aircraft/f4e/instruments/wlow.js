/* ============================================================
   F-4E · INSTRUMENTS · THE BACK SEAT, LOWER LEFT
   The oxygen regulator, the little windows for wheels, slats and flaps, the two lights under
   the front panel, and at the top the lower halves of the flight instruments.

   Every scale was measured off the printed marks, clockwise from the top of the picture. The
   photo was taken in a climb with the wheels up and the slats out: in that state a window
   shows the bare photo, and in any other its word is wiped off and another put in.
   ============================================================ */
import { art } from './wlow.art.js';
import { angleOf } from '../../kit/dials.js';
import * as own from '../systems.js';

const view = 'wlow', RAD = Math.PI / 180, WHITE = 'rgb(184,189,182)';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const path = (c, P, close) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
const line = (c, ink, w, ...P) => { c.strokeStyle = ink; c.lineWidth = w; path(c, P); c.stroke(); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P, 1); c.fill(); };
const inside = (c, P, fn) => { c.save(); path(c, P, 1); c.clip(); fn(); c.restore(); };
/* a cut-out with its middle at x, y */
const put = (A, name, x, y, o) => { const s = art.sprites[name]; if (s) A.put(name, { ...o, dx: x - s[6], dy: y - s[7] }); };
const deco = o => ({ view, kind: 'inst', deco: true, art, ...o });

/* ---------------- oxygen ---------------- psi; the scale is crowded above a hundred */
const PSI = [[0, 275.4], [20, 290], [40, 309], [60, 327], [80, 346], [100, 365.3]];
const supply = S => S.sw.wOxySup === 'on';
const oxygen = { id: 'wOxy', view, kind: 'inst', name: 'OXYGEN FLOW AND PRESSURE', x: 578, y: 716, w: 256, h: 62, art,
  data: S => ({ a: r1(angleOf(PSI, supply(S) ? 80 : 0)), flow: supply(S) && Math.floor(S.t / 2) % 2 ? 1 : 0 }), smooth: { a: 5 },
  draw(c, d, A) { if (!d.flow) A.face('flow'); A.face('oxy'); A.put('oxyN', { rot: d.a - 350.7 }); },
  read: S => supply(S) ? '80 psi, flowing' : '0 psi' };

/* ---------------- wheels, slats and flaps ---------------- */
const WHEELS = [['gL', 0, 0], ['gN', 53.8, 6.8], ['gR', 109.4, 14.4]];        // and how far each is from the first
const seen = (S, word) => S.rear ? word(S) : '///';
const windows = deco({ id: 'wGear_wlow', name: 'GEAR, SLATS AND FLAPS', x: 916, y: 776, w: 278, h: 72,
  data: S => ({ w: seen(S, own.wheel), s: seen(S, own.slatsWord), f: seen(S, own.flapsWord) }),
  draw(c, d, A) {
    if (d.w !== 'UP') for (const [face, dx, dy] of WHEELS) { A.face(face); A.put(d.w === 'DOWN' ? 'wheel' : 'pole', { dx, dy }); }
    if (d.s !== 'OUT') { A.face('sl'); d.s === 'IN' ? A.put('in') : A.put('pole', { dx: 180.4, dy: 23 }); }
    if (d.f !== 'UP') { A.face('fl'); d.f === 'DN' ? A.put('dn') : A.put('pole', { dx: 239.4, dy: 30.4 }); }
  },
  read: S => `gear ${seen(S, own.wheel)}, slats ${seen(S, own.slatsWord)}, flaps ${seen(S, own.flapsWord)}`.replaceAll('///', 'striped') });

/* ---------------- what was alight in the photo ---------------- */
const lit = (id, name, face, x, y, w, h) => deco({ id, name, x, y, w, h, data: S => ({ on: S.rear ? 1 : 0 }), draw(c, d, A) { if (!d.on) A.face(face); }, read: S => S.rear ? 'lit' : 'dark' });

/* ---------------- climb ---------------- thousands of feet a minute, nought at the left */
const VS = [[-6, 98.5], [-5, 110], [-4, 123.4], [-3, 140.5], [-2, 161], [-1.5, 180], [-1, 198.4], [-.5, 230], [0, 274.5], [.5, 313.3], [1, 347.2], [1.5, 363.6], [2, 381.7], [3, 399.2], [4, 414], [5, 427.2], [6, 438.2]];
const vvi = deco({ id: 'wVvi_wlow', name: 'VERTICAL VELOCITY', x: 738, y: 0, w: 166, h: 166,
  data: S => ({ v: r2(clamp(S.air.vs / 1000, -6, 6)) }), smooth: { v: 5 },
  draw(c, d, A) {
    A.face('vvi');
    c.save(); c.translate(826, 81); c.rotate(angleOf(VS, d.v) * RAD);
    area(c, 'rgba(27,29,31,.8)', [-1.6, 28], [-1.2, 0], [-2.6, -36], [2.6, -36], [1.2, 0], [1.6, 28]);
    c.fillStyle = 'rgb(23,25,27)'; c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.fill();
    /* a figure shows through the photographed one, so this one is drawn, on its measurements */
    c.shadowColor = 'rgba(178,183,177,.6)'; c.shadowBlur = 1;
    area(c, 'rgb(177,182,176)', [-3, -35.6], [-2.4, -56], [-.7, -65.5], [.7, -65.5], [2.4, -56], [3, -35.6]);
    c.restore();
  },
  read: S => S.air.vs.toFixed(0) + ' ft/min' });

/* ---------------- altimeter ---------------- once round in a thousand feet; 22,205 in the photo */
const HAND = [[0, 0], [200, 73.6], [250, 92], [300, 110.1], [400, 146], [500, 182.5], [600, 216.9], [700, 253], [750, 272], [1000, 360]];
const wheelAt = (A, set, v, x, y, w, h) => { for (const k of [-1, 0, 1]) A.drum(set, v + k, [x - w / 2, y - h / 2 + k * h, w, h]); };
/* the higher wheels go round while the one below them passes from 9 to 0 */
const carry = (v, unit, by) => Math.floor(v / unit) + clamp((v % unit - unit + by) / by, 0, 1);
const shade = (c, x, y, w, h, k) => { const g = c.createLinearGradient(0, y, 0, y + h); [[0, k], [.28, 0], [.72, 0], [1, k]].forEach(([p, a]) => g.addColorStop(p, `rgba(10,11,12,${a})`)); c.fillStyle = g; c.fillRect(x, y, w, h); };
const alt = deco({ id: 'wAlt_wlow', name: 'ALTIMETER', x: 942, y: 0, w: 266, h: 172,
  data: S => ({ alt: Math.round(Math.max(0, S.air.alt)) }), smooth: { alt: 6 },
  draw(c, d, A) {
    A.face('alt');
    const v = d.alt;
    inside(c, [[1041.4, 8], [1058.8, 8.4], [1057.2, 68.6], [1039.6, 68.2]], () => {
      c.transform(1, 0, -.035, 1, .035 * 38, 0);
      wheelAt(A, 'd100', v / 100, 1049.6, 38, 17.4, 28.4); shade(c, 1036, 8, 27, 60.6, .75);
    });
    inside(c, [[985.6, 20.4], [1032, 21.8], [1030.6, 54.4], [985, 53]], () => {
      c.fillStyle = 'rgb(20,22,23)'; c.fillRect(980, 18, 60, 40);
      wheelAt(A, 'd1000', carry(v, 10000, 100), 998.4, 36.6, 14, 19.4); wheelAt(A, 'd1000', carry(v, 1000, 100), 1023, 37.4, 14, 19.4);
      shade(c, 980, 20, 60, 35, .75);
    });
    const a = angleOf(HAND, v % 1000);
    c.save(); c.translate(1072.5, 39); c.rotate(a * RAD);
    area(c, 'rgba(29,31,32,.85)', [-2.6, 6], [-1.6, -66], [1.6, -66], [2.6, 6]); c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill();
    c.restore();
    A.put('altH', { rot: a - 73.6 });
  },
  read: S => Math.round(S.air.alt).toLocaleString('en-US') + ' ft' });

/* ---------------- airspeed ----------------
   Up to 200 knots the needle is read off the glass, above that off the Mach card behind it, and the disc in the
   middle goes round with the needle. The hood of the scope stands in front of the rest. */
const HUB = [1711, 58];
const KTS = [[0, 0], [80, 26], [100, 40], [120, 56.5], [130, 65], [150, 81.2], [170, 97.8], [190, 115], [200, 123.5], [265, 168], [330, 199], [397, 231], [463, 251.4], [529, 268.9], [595, 286], [661, 302.5], [800, 332]];
const CARD = [[0, 165], [.22, 158], [.3, 150], [.4, 170], [.5, 200], [.6, 231], [.7, 251.4], [.8, 268.9], [.9, 286], [1, 302.5], [1.2, 330], [1.4, 350], [1.6, 366], [1.8, 379], [2, 390], [2.2, 400], [2.4, 409]];
const MARKS = Array.from({ length: 31 }, (_, i) => r2(.4 + i * .02)).concat(Array.from({ length: 28 }, (_, i) => r2(1.05 + i * .05)));
const GLASS = [[1591, 0], [1581.6, 22], [1574.2, 46], [1572.6, 64], [1574.4, 86], [1578.6, 104], [1585, 122], [1602, 123.4], [1620, 125.6], [1640, 128.8], [1660, 132.6], [1680, 137.2], [1700, 140.2], [1740, 143.6], [1790, 145.4], [1818, 144.6], [1836, 118], [1849, 88], [1854, 58], [1852, 30], [1845, 0]];
const asi = deco({ id: 'wAsi_wlow', name: 'AIRSPEED AND MACH', x: 1570, y: 0, w: 290, h: 148,
  data: S => { const a = angleOf(KTS, S.air.ias); return { a: r1(a), m: r1(a - angleOf(CARD, S.air.mach)) }; }, smooth: { a: 5, m: 5 },
  draw(c, d, A) {
    A.face('tip');
    inside(c, GLASS, () => {
      A.face('asi');
      c.save(); c.shadowColor = 'rgba(180,184,179,.7)'; c.shadowBlur = 1.4;
      for (const m of MARKS) {
        const a = angleOf(CARD, m) + d.m, at = ((a % 360) + 360) % 360; if (at < 146 || at > 356) continue;
        const long = Math.abs(m * 10 - Math.round(m * 10)) < .01, s = Math.sin(a * RAD), k = -Math.cos(a * RAD), r = long ? 122.6 : 127.6;
        line(c, 'rgb(180,184,179)', 2.8, [HUB[0] + s * (r + .4), HUB[1] + k * (r + .4)], [HUB[0] + s * 135.6, HUB[1] + k * 135.6]);
      }
      c.restore();
      for (const n of [4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24]) {
        const a = angleOf(CARD, n / 10) + d.m, at = ((a % 360) + 360) % 360; if (at < 205 || at > 350) continue;
        put(A, 'm' + n, HUB[0] + Math.sin(a * RAD) * 106, HUB[1] - Math.cos(a * RAD) * 106, { rot: a - 270 });
      }
      c.save(); c.translate(...HUB); c.rotate(d.a * RAD); area(c, 'rgba(38,38,33,.8)', [-2.2, -39], [-1.5, -80], [1.5, -80], [2.2, -39]); c.restore();
      A.put('slot', { rot: d.a - 198.9 });
      A.put('bar', { rot: d.a - 198.9 });
      c.save(); c.translate(...HUB); c.rotate(d.a * RAD);
      c.shadowColor = 'rgba(184,189,182,.6)'; c.shadowBlur = 1; area(c, WHITE, [-1.2, -80], [-4, -104], [-.8, -128], [.8, -128], [4, -104], [1.2, -80]); c.restore();
    });
  },
  read: S => S.air.ias.toFixed(0) + ' kt' });

/* ---------------- the attitude ball ----------------
   A globe of 134 seen through a window of 97. The glass throws the sky back: that light stays
   where it is on the picture, whatever the ball does. In the photo it is 27 up and 22 left wing down. */
const BALL = 134, MID = [1387, 53];
const tones = (c, S) => { const g = c.createLinearGradient(0, -53, 0, 97); S.forEach(([y, ink]) => g.addColorStop((y + 53) / 150, `rgb(${ink})`)); return g; };
const adi = deco({ id: 'wAdi_wlow', name: 'ATTITUDE', x: 1250, y: 0, w: 242, h: 154,
  data: S => { const on = own.wAdiOn(S); return { on: +on, bank: on ? r1(S.air.bank) : 10, pitch: on ? r1(clamp(S.air.pitch, -80, 80)) : 18 }; },
  smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    const st = Math.sin(d.pitch * RAD), ct = Math.cos(d.pitch * RAD);
    const at = (u, p) => { const q = p * RAD, x = Math.cos(q) * Math.sin(u * RAD), y = Math.sin(q), z = Math.cos(q) * Math.cos(u * RAD); return [BALL * x, -BALL * (y * ct - z * st), y * st + z * ct]; };
    const arc = (a, b, p) => Array.from({ length: 13 }, (_, i) => at(a + (b - a) * i / 12, p));
    const run = (P, ink, w) => { if (P.every(q => q[2] > .15)) line(c, ink, w, ...P); };
    c.save();
    c.beginPath(); c.ellipse(...MID, 97.4, 96.4, 0, 0, 7); c.clip();
    c.save(); c.translate(...MID);
    c.fillStyle = tones(c, [[-53, '140,157,174'], [5, '154,168,182'], [40, '177,184,190'], [68, '186,188,191'], [97, '186,187,189']]); c.fillRect(-100, -100, 200, 200);
    /* the ground is painted in the light of the glass and cut out along the horizon */
    c.save(); c.beginPath(); c.rect(-100, -100, 200, 200); c.clip();
    c.rotate(-d.bank * RAD);
    path(c, [...arc(-89, 89, 0), [200, 320], [-200, 320]], 1);
    c.rotate(d.bank * RAD); c.clip();
    c.fillStyle = tones(c, [[-53, '78,90,104'], [5, '96,104,115'], [40, '116,121,130'], [97, '124,127,133']]); c.fillRect(-100, -100, 200, 200);
    c.restore();
    c.rotate(-d.bank * RAD);
    run(arc(-60, 60, 1.5), 'rgba(192,195,199,.9)', 5);
    run(arc(-60, 60, 3), 'rgba(112,120,130,.8)', 1.2);
    const word = (s, u, p, ink, px) => { const [x, y, z] = at(u, p); if (z < .3) return; c.save(); c.translate(x, y); c.scale(.92, 1); c.font = `600 ${px}px Arial,Helvetica,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(s, 0, 0); c.restore(); };
    for (const up of [1, -1]) {
      const ink = up > 0 ? 'rgba(62,74,92,.72)' : 'rgba(160,165,172,.62)';
      for (const p of [10, 20, 40, 50, 60, 70]) run(arc(-23, 23, p * up), ink, 1.8);
      for (const p of [5, 25, 35, 45]) run(arc(-6, 6, p * up), ink, 1.4);
      run(arc(-2.2, 2.6, 15 * up), ink, 1.4); word(up > 0 ? 'CLI' : 'DI', -6, 15 * up, ink, 9); word(up > 0 ? 'MB' : 'VE', 6.6, 15 * up, ink, 9);
      run(arc(-22, -7, 30 * up), ink, 1.6); run(arc(7, 22, 30 * up), ink, 1.6); word('3', -4, 30 * up, ink, 12.5); word('0', 4, 30 * up, ink, 12.5); run(arc(-1.4, 1.4, 30 * up), ink, 1.4);
    }
    c.restore();
    const g = c.createRadialGradient(1424, 108, 6, 1420, 96, 84); g.addColorStop(0, 'rgba(255,253,248,.2)'); g.addColorStop(1, 'rgba(255,253,248,0)'); c.fillStyle = g; c.fillRect(1280, 0, 210, 154);
    /* the rim of the opening casts a little shade */
    c.strokeStyle = 'rgba(80,94,114,.16)'; c.lineWidth = 5; c.beginPath(); c.ellipse(...MID, 98, 97, 0, 0, 7); c.stroke();
    c.restore();
    A.put('sym');
    if (!d.on) {                                           // the flag comes in from the left
      const F = [[1256.4, 81.4], [1306.4, 75], [1301.6, 99.4], [1261.4, 104.6]];
      c.save(); c.shadowColor = 'rgba(40,50,64,.6)'; c.shadowBlur = 4; c.shadowOffsetY = 1.5; area(c, 'rgb(184,189,194)', ...F); c.restore();
      c.save(); c.translate(1281, 90); c.rotate(-7.2 * RAD); c.scale(.84, 1); c.font = '700 15px Arial,Helvetica,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgb(58,62,68)'; c.fillText('OFF', 0, .5); c.restore();
    }
  },
  read: S => own.wAdiOn(S) ? `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank` : 'OFF flag' });

export const gauges = [
  oxygen, windows,
  lit('weapon_wlow', 'WEAPON LIGHT', 'weapon', 858, 338, 56, 34),
  lit('avtr_wlow', 'RECORDER MINUTES', 'avtr', 1074, 356, 66, 36),
  vvi, alt, asi, adi,
];
