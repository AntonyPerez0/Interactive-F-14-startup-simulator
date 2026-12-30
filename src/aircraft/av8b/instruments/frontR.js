/* ============================================================
   AV-8B · INSTRUMENTS · ENGINE PANEL AND RIGHT MPCD
   The ENGINE panel and the right display are glass.js, laid on this photo. The rest is only to
   look right: the up-front control, its channels, the foot of the HUD, the edge of the left
   display, the warning lights, the top of FUEL, the clock, the tops of airspeed and the standby
   ball, and the switches of the view `front` that can be seen here.

   Airspeed: the needle of the photo instr-1, laid into this one, on marks measured here.
   The ball: the level one of instr-1 laid over this photo gave its lines: 2.07 px a degree up
   from the horizon, which stands on the wings at 0. The pale strip along the top, with the bank
   pointer, turns with it but does not go up and down.
   ============================================================ */
import { art } from './frontR.art.js';
import { NEAR, channels, engPanel, fuelPanel, hudStrip, mpcd, threatLts, ufc, warnLts } from './glass.js';
import { fightSky } from './hud.js';
import { needle } from '../../kit/needles.js';
import * as own from '../systems.js';

const view = 'frontR', RAD = Math.PI / 180;
const r1 = v => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const area = (c, ink, ...P) => { c.fillStyle = ink; path(c, P); c.closePath(); c.fill(); };
const line = (c, ...P) => { path(c, P); c.stroke(); };

/* ---------------- the switches of `front` ---------------- they are photographed in one position; here is the other */
const other = (id, state, [x, y, w, h]) => ({ id: id + '_frontR', view, kind: 'inst', name: id, deco: true, art, x, y, w, h,
  data: S => ({ on: S.sw[id] === state ? 1 : 0 }), draw(c, d, A) { if (d.on) A.face(id); }, read: S => S.sw[id] });

/* ---------------- the clock ---------------- Zulu, as on the displays. The panel's edge stands in front of its left side */
const CLOCK = [1607.3, 816.6];
const clock = { id: 'clock_frontR', view, kind: 'inst', name: 'CLOCK', deco: true, art, x: 1552, y: 760, w: 112, h: 114,
  data: S => { const [h, m, s] = own.zulu(S).map(Number); return { h, m, s }; },
  draw(c, d, A) {
    A.face('clock');
    c.save(); path(c, [[1565.5, 755], [1670, 755], [1670, 880], [1557.5, 880]]); c.closePath(); c.clip();
    const m = d.m + d.s / 60;
    A.put('hourH', { rot: (d.h % 12 + m / 60) * 30 - 209 }); A.put('minH', { rot: m * 6 - 7.6 }); A.put('secH', { rot: d.s * 6 - 97.6 });
    c.fillStyle = 'rgb(17,18,19)'; c.beginPath(); c.arc(...CLOCK, 6.4, 0, 7); c.fill();
    c.restore();
  },
  read: S => own.zulu(S).join(':') };

/* ---------------- the standby ball ---------------- */
const BALL = [598.8, 1038.6], DEG = 2.07, INK = 'rgb(24,31,43)', PALE = 'rgb(181,176,168)';
const GLASS = [[543.7, 1022], [545.8, 1010], [551, 1004.6], [560.3, 997.6], [567.4, 993.4], [577.4, 989.6], [588.9, 987.4], [600.3, 986.8], [611.7, 987.8], [623.1, 991.2], [633.1, 996.4], [643.1, 1003.8], [650.3, 1011], [654.3, 1019.3], [656, 1030], [655.6, 1046.4], [652.4, 1059], [647, 1067.4], [639.6, 1074], [631, 1080], [622, 1086], [574, 1086], [563, 1080], [557, 1074], [552.4, 1067.4], [548, 1059.6], [544.6, 1048], [543.2, 1036]];
const LETTERS = { C: c => { c.moveTo(4, 1.2); c.bezierCurveTo(3.2, -.6, 0, -.6, 0, 3); c.bezierCurveTo(0, 6.6, 3.2, 6.6, 4, 4.8); }, L: c => { c.moveTo(0, 0); c.lineTo(0, 6); c.lineTo(3.6, 6); }, I: c => { c.moveTo(2, 0); c.lineTo(2, 6); }, M: c => { c.moveTo(0, 6); c.lineTo(0, 0); c.lineTo(2, 4); c.lineTo(4, 0); c.lineTo(4, 6); },
  B: c => { c.moveTo(0, 0); c.lineTo(0, 6); c.lineTo(2.2, 6); c.bezierCurveTo(4.6, 6, 4.6, 2.9, 2.2, 2.9); c.lineTo(0, 2.9); c.moveTo(2.2, 2.9); c.bezierCurveTo(4.2, 2.9, 4.2, 0, 2.2, 0); c.lineTo(0, 0); }, D: c => { c.moveTo(0, 0); c.lineTo(0, 6); c.lineTo(1.6, 6); c.bezierCurveTo(4.8, 6, 4.8, 0, 1.6, 0); c.closePath(); }, V: c => { c.moveTo(0, 0); c.lineTo(2, 6); c.lineTo(4, 0); }, E: c => { c.moveTo(3.6, 0); c.lineTo(0, 0); c.lineTo(0, 6); c.lineTo(3.6, 6); c.moveTo(0, 3); c.lineTo(3, 3); },
  0: c => { c.ellipse(2, 3, 2, 3, 0, 0, 7); }, 3: c => { c.moveTo(.3, 0); c.lineTo(3.7, 0); c.lineTo(1.8, 2.3); c.bezierCurveTo(4.6, 2.2, 4.6, 6, 1.9, 6); c.bezierCurveTo(.9, 6, .3, 5.6, 0, 4.8); } };
const letter = (c, ch, x, y, w, h) => { c.save(); c.translate(x - w / 2, y - h / 2); c.scale(w / 4, h / 6); c.beginPath(); LETTERS[ch](c); c.restore(); c.stroke(); };
const adi = { id: 'adi_frontR', view, kind: 'inst', name: 'STANDBY ATTITUDE', deco: true, x: 541, y: 984, w: 118, h: 96,
  data: S => ({ p: r1(own.pitch(S)), b: r1(S.air.bank) }), smooth: { p: 6, b: 6 },
  draw(c, d) {
    const y = e => (clamp(d.p, -40, 40) - e) * DEG;
    c.save(); path(c, GLASS); c.closePath(); c.clip(); c.translate(...BALL); c.lineCap = 'butt';
    c.save(); c.rotate(-d.b * RAD);
    const sky = c.createLinearGradient(-60, -45, 60, 35); sky.addColorStop(0, 'rgb(106,112,119)'); sky.addColorStop(.45, 'rgb(106,111,115)'); sky.addColorStop(1, 'rgb(98,101,99)');
    c.fillStyle = sky; c.fillRect(-90, -90, 180, 180);
    c.fillStyle = 'rgb(17,18,20)'; c.fillRect(-90, y(0), 180, 200); c.fillStyle = PALE; c.fillRect(-90, y(0) - 3, 180, 3);
    for (let e = -40; e <= 40; e += 5) {
      const v = y(e), a = Math.abs(e); if (!e || v < -70 || v > 60) continue;
      c.strokeStyle = e > 0 ? INK : 'rgb(98,100,101)'; c.lineWidth = e > 0 ? 2 : 1.3;
      if (a % 20 === 10 && a !== 30 || a === 20) line(c, [-42, v], [42, v]); else line(c, [-8, v], [8, v]);
      if (a === 15) { c.lineWidth = e > 0 ? 1.5 : 1.1; [...e > 0 ? 'CLI' : 'DI'].forEach((t, i, l) => letter(c, t, -11 - (l.length - 1 - i) * 4.9 - (l.length - 1 - i > 1 ? 1 : 0), v + .6, 3.2, 8.6)); [...e > 0 ? 'MB' : 'VE'].forEach((t, i) => letter(c, t, 15 + i * 6.8, v + .6, i ? 4 : 4.8, 8.6)); }
      if (a === 30) { line(c, [-41, v], [-27, v]); line(c, [27, v], [41, v]); if (e > 0) { letter(c, 3, -14.2, v, 8.2, 15); letter(c, 0, 14, v, 7.6, 15); } }
    }
    /* the strip along the top, and the pointer on it */
    const top = c.createLinearGradient(0, -52, 0, -38.4); top.addColorStop(0, 'rgb(58,63,69)'); top.addColorStop(.35, 'rgb(98,108,117)'); top.addColorStop(1, 'rgb(114,124,130)');
    c.fillStyle = top; c.fillRect(-60, -70, 120, 31.6);
    area(c, 'rgb(26,30,36)', [-.4, -51.6], [6.4, -38], [-6.4, -38]); area(c, 'rgb(196,192,183)', [-.4, -48.4], [4.2, -39], [-4.6, -39]);
    c.restore();
    /* the little aeroplane: it stays */
    c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-17.6, 2.6); c.bezierCurveTo(-13, 17.6, 12, 18.2, 17, 2); c.stroke();
    c.beginPath(); c.moveTo(41, 1.4); c.bezierCurveTo(44, 7, 47, 9.2, 58, 8.8); c.stroke();
    c.lineWidth = 2.8; line(c, [-17.6, 1.2], [-3, .9]); line(c, [3, .8], [17, .4]); c.lineWidth = 1.6; line(c, [16.6, 1.8], [42, .8]);
    area(c, 'rgb(192,187,177)', [-43, -.2], [-17.4, -.8], [-17.4, 2.2], [-43, 3]); area(c, 'rgb(192,187,177)', [16.6, -2], [42.2, -3], [42.4, 0], [16.6, 1.1]);
    c.fillStyle = 'rgb(192,187,177)'; c.fillRect(-2.6, -2, 5, 4.6);
    c.restore();
    c.strokeStyle = 'rgba(12,14,17,.5)'; c.lineWidth = 1.6; path(c, GLASS); c.closePath(); c.stroke();
  },
  read: own.adiSays };

/* ---------------- windows of the photo itself ----------------
   The figures, the dots and the needle are taken out of them, so glass.js need not paint a flat dark first. Its white is a little lighter than the figures on this panel in the shade */
const deco = true;
const shaded = (g, by, ...faces) => ({ ...g, draw(c, d, A) { g.draw(c, d, { ...A, face() {} }); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(0,0,0,${by})`; c.fillRect(g.x, g.y, g.w, g.h); c.globalCompositeOperation = 'destination-over'; faces.forEach(f => A.face(f)); c.restore(); } });
const engP = shaded(engPanel({ id: 'engP', view, name: 'ENGINE PANEL', face: 'eng', art }), .14, 'eng');
/* in a fight, the sky and the ground of the HUD. Straight ahead is over the upper edge, as in the view `front` */
const outside = fightSky({ id: 'sky_frontR', view, art, cam: { x: 749, y: -336, deg: 44 }, glass: [{ poly: [[136, 10], [240, 10], [240, 24], [136, 24]], fill: 'rgba(40,58,84,.5)' }], edges() {} });
export const gauges = [
  outside, engP,
  mpcd({ id: 'mpcdR', view, side: 'r', name: 'RIGHT MPCD', near: NEAR }),
  mpcd({ id: 'mpcdL_frontR', view, side: 'l', name: 'LEFT MPCD', deco }),
  ufc({ id: 'ufc_frontR', view, deco, face: 'ufc', art }), channels({ id: 'chans_frontR', view, deco, face: 'chans', art }), warnLts({ id: 'warnR_frontR', view, deco }), threatLts({ id: 'threat_frontR', view, deco }),
  hudStrip({ id: 'hud_frontR', view, deco, face: 'hud', art }), fuelPanel({ id: 'fuelQ_frontR', view, name: 'FUEL QUANTITY', deco }),
  needle({ id: 'asi_frontR', view, name: 'AIRSPEED', deco, art, x: 316, y: 1024, w: 124, h: 56, hands: [{ put: 'asi', home: -1, scale: [[0, -1], [100, 32.5], [200, 68], [800, 288.5], [900, 324.5]], value: S => S.air.ias }], unit: 'kt' }),
  adi, clock,
  other('ufcBrt', 'off', [562, 142, 72, 69]), other('comm1Vol', 'off', [98, 358, 86, 70]), other('comm2Vol', 'off', [572, 346, 74, 73]),
  other('hudSym', 'off', [311, 819, 60, 60]), other('hudVidBrt', 'set', [489, 812, 55, 63]), other('hudVidCont', 'set', [580, 810, 54, 61]), other('altSel', 'rdr', [654, 805, 54, 64]),
];
