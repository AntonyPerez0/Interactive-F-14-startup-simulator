/* ============================================================
   F-4E · INSTRUMENTS · THE WSO'S LEFT CONSOLE
   The radar's monitor meter and the SKIN TRK light, and to look right:
   liquid oxygen, cabin altitude and the two lamps of the chaff panel,
   which were lit when the photo was taken.

   These dials are seen from high on one side. A needle turns in the plane of
   its dial: `sin` and `cos` are what a step to the right and a step up of the
   dial's own radius make in the picture, fitted to the printed marks, and all
   angles are the dial's, clockwise from its own top.
   ============================================================ */
import { art } from './wlcon.art.js';
import * as own from '../systems.js';

const RAD = Math.PI / 180, VIEW = 'wlcon';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const line = (c, colour, w, ...P) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };

/* f() with the dial at P turned by `deg` in its own plane */
function turned(c, { P: [x, y], sin: [a, b], cos: [e, f] }, deg, draw) {
  const s = Math.sin(deg * RAD), k = Math.cos(deg * RAD), D = a * f - b * e;
  /* columns of A·R: where the dial's own right and down go */
  const p = [a * k - e * s, b * k - f * s], q = [-a * s - e * k, -b * s - f * k];
  c.save();
  c.transform((p[0] * -f - q[0] * b) / -D, (p[1] * -f - q[1] * b) / -D, (p[0] * e + q[0] * a) / -D, (p[1] * e + q[1] * a) / -D, 0, 0);
  draw();
  c.restore();
}
const spin = (c, dial, deg, draw) => {
  const [x, y] = dial.P;
  c.save(); c.translate(x, y);
  turned(c, dial, deg, () => { c.translate(-x, -y); draw(); });
  c.restore();
};

/* ---------------- the radar's monitor meter ----------------
   0 to 3 in fifteen steps over a quarter of a turn. 250 volts is a hair short of the 1. */
const MON = { P: [1644.1, 142.2], sin: [43.9, 5.3], cos: [-.1, -27.2] }, MONHOME = 48.2;
const monitor = { id: 'wMonitor', view: VIEW, kind: 'inst', name: 'RADAR MONITOR METER', x: 1600, y: 88, w: 126, h: 84, art,
  data: S => ({ a: r1(clamp(own.monitor(S), 0, 800) * .11) }), smooth: { a: 4 },
  draw(c, d, A) { A.face('monitor'); spin(c, MON, d.a - MONHOME, () => A.put('monN')); },
  read: S => own.monitor(S).toFixed(0) + ' volts' };

/* ---------------- SKIN TRK ---------------- */
const blob = (c, x, y, rx, ry, rot, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
const skin = { id: 'skinTrk', view: VIEW, kind: 'inst', name: 'SKIN TRK LIGHT', x: 1006, y: 440, w: 60, h: 50,
  data: S => ({ on: S.caution.skinTrk ? 1 : 0 }),
  draw(c, d) {
    if (!d.on) return;                                   // dark, as photographed
    let g = c.createRadialGradient(1036, 464, 14, 1036, 464, 28);
    g.addColorStop(0, 'rgba(120,220,40,.30)'); g.addColorStop(1, 'rgba(120,220,40,0)');
    blob(c, 1036, 464, 28, 24, 0, g);
    c.save(); c.filter = 'blur(.7px)';
    /* a dome with four pips to turn it by */
    for (const [x, y, r] of [[1038.6, 448.6, 3], [1017.6, 459, 2.6], [1053.4, 462, 2.6]]) blob(c, x, y, r, r * .9, 0, 'rgb(132,204,54)');
    g = c.createRadialGradient(1034, 459.5, 1, 1035.5, 463, 21);
    g.addColorStop(0, 'rgb(214,242,150)'); g.addColorStop(.2, 'rgb(174,232,90)'); g.addColorStop(.6, 'rgb(142,217,56)'); g.addColorStop(.84, 'rgb(122,196,50)'); g.addColorStop(1, 'rgb(70,122,44)');
    blob(c, 1035.6, 463.4, 19.6, 16.6, -.06, g);
    for (const [x, y, r] of [[1038.4, 450.4, 2.6], [1020, 459.6, 2.4], [1051.2, 462.6, 2.4]]) blob(c, x, y, r, r, 0, 'rgba(160,226,80,.55)');
    blob(c, 1032, 474.6, 2.8, 2.4, 0, 'rgba(96,158,46,.55)');
    c.restore();
  },
  read: S => S.caution.skinTrk ? 'lit' : 'dark' };

/* ---------------- the chaff and flare lamps ---------------- */
const lamps = { id: 'wAle_wlcon', view: VIEW, kind: 'inst', deco: true, name: 'CHAFF AND FLARE LIGHTS', x: 784, y: 202, w: 80, h: 104, art,
  data: S => ({ c: S.caution.chaffLt ? 1 : 0, f: S.caution.flareLt ? 1 : 0 }),
  draw(c, d, A) { if (!d.c) A.face('chaffOff'); if (!d.f) A.face('flareOff'); } };

/* ---------------- liquid oxygen, litres ---------------- */
const LOX = { P: [534.07, 391.93], sin: [-28.35, -29.89], cos: [-47.29, 31.89] };
const lox = { id: 'lox_wlcon', view: VIEW, kind: 'inst', deco: true, name: 'LIQUID OXYGEN', x: 476, y: 346, w: 122, h: 94, art,
  data: S => ({ a: S.rear ? 9 * 19.25 : 0 }), smooth: { a: 3 },
  draw(c, d, A) {
    A.face('lox');
    spin(c, LOX, d.a - 10.08 * 19.25, () => { line(c, 'rgba(26,28,34,.9)', 5, [540, 389.2], [561, 379.8]); A.put('loxN'); });
  } };

/* ---------------- cabin altitude, thousands of feet ---------------- */
const CAB = { P: [709.68, 358.78], sin: [-51.65, 33.8], cos: [34.78, 34.51] };
const cabin = { id: 'cabin_wlcon', view: VIEW, kind: 'inst', deco: true, name: 'CABIN PRESSURE ALTITUDE', x: 644, y: 304, w: 128, h: 98, art,
  data: S => ({ a: r1(clamp(own.cabinAlt(S) / 1000, 0, 50) * 6.2) }), smooth: { a: 3 },
  draw(c, d, A) {
    A.face('cabin');
    c.save(); c.beginPath(); c.ellipse(708, 349.5, 65, 50.5, -.1, 0, 7); c.clip();
    spin(c, CAB, d.a - 4.3 * 6.2, () => { line(c, 'rgb(31,34,42)', 6.6, [710, 361], [714.4, 380]); A.put('cabN'); });
    c.restore();
  } };

export const gauges = [monitor, skin, lamps, lox, cabin];
