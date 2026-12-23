/* ============================================================
   F/A-18C · IFEI, UFC, ALR-67 AND THE STANDBY CAUTIONS
   The integrated fuel/engine indicator is one liquid crystal behind two
   windows. The faces are the photo with its symbols wiped off the glass, and
   the symbols are drawn back on, so with no power it is only glass.

   What each line shows, its limits and its steps are from NATOPS 2.1.1.7.5
   and 2.12.8 and the DCS guide's IFEI page.
   ============================================================ */
import { art } from './ifei.art.js';
import { text, scale } from '../../../core/glyphs.js';
import { soft, mains, memory, bars } from './ifei-lcd.js';
import { gauges as ufc } from './ifei-ufc.js';
import { gauges as warn } from './ifei-warn.js';

const INK = '#dbd1d2';
const p2 = v => String(v).padStart(2, '0');

/* ---------------- the numbers ---------------- */
/* Percent open against N2: about 80 at ground idle, all but shut at MIL, open
   again in burner. An engine that is not lit has its nozzle closed here. */
const nozzleAt = scale([[0, 0], [20, 0], [50, 72], [60, 80], [68, 80], [75, 55], [90, 14], [98, 8]]);
export const nozzle = (e, throttle) => throttle === 'max' && e.lit && e.n2 > 96 ? 74 : e.lit ? nozzleAt(e.n2) : 0;
/* psi, in fives. Warm oil: 45 to 110 at idle, 95 to 180 at MIL. */
const oilAt = scale([[0, 0], [8, 5], [25, 25], [65, 60], [98, 125], [102, 130]]);
export const oil = e => Math.round(oilAt(e.n2) / 5) * 5;
/* in hundreds of pounds an hour; anything under 320 reads nought */
const flow = e => e.ff < 320 ? 0 : Math.round(e.ff / 100);
const ten = v => Math.round(v / 10) * 10;

/* ZONE swaps local for zulu; ET starts, freezes and lets go of the stopwatch,
   which runs on underneath while it is frozen. */
const watch = memory(() => ({ was: null, from: null, held: null }));
function elapsed(S) {
  const m = watch(S), sw = S.sw.ifeiET;
  if (m.was !== null && sw !== m.was) {
    if (m.from === null) m.from = S.t;
    else m.held = m.held === null ? Math.floor(S.t - m.from) : null;
  } else if (m.was === null && sw === 'in') m.from = S.t;
  m.was = sw;
  return m.from === null ? null : m.held ?? Math.floor(S.t - m.from);
}
const hms = t => { t = Math.floor(t); return `${Math.floor(t / 3600) % 24}:${p2(Math.floor(t / 60) % 60)}:${p2(t % 60)}`; };

/* ---------------- the lettering ---------------- */
/* A number by the outside edge of its last digit and the top of the digits. */
const num = (c, s, right, top, { w = 6.8, h = 8.95, pitch = 7.9, t = 1.5 } = {}) => {
  s = String(s); c.fillStyle = INK;
  [...s].forEach((k, i) => bars(c, k, right - w - (s.length - 1 - i) * pitch, top, w, h, t));
};
const label = (c, s, x, y, h = 3.7, o = {}) =>
  text(c, s, x, y - h / 2, { h, w: h * .56, gap: h * .27, width: h * .24, align: 'center', color: INK, ...o });
const dot = (c, x, y, r = .7) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

/* A time: the colons sit in a narrower gap than a digit would. `cells` are the
   outside right edges of the six digits. */
const CLOCK = [734.8, 741.9, 750.2, 756.7, 765.1, 772], COLON = [743.3, 758.1];
function time(c, s, top) {
  const d = s.replace(/:/g, '').padStart(6, ' ');
  [...d].forEach((k, i) => { if (k !== ' ') num(c, k, CLOCK[i], top, { w: 5.6, h: 8.4, t: 1.35 }); });
  c.fillStyle = INK;
}
const colons = (c, y, a = 1) => { c.fillStyle = INK; c.globalAlpha = a; for (const x of COLON) { dot(c, x, y - 1.65); dot(c, x, y + 1.65); } c.globalAlpha = 1; };

/* the T and I beside the fuel: broken in the middle, as the segments are */
function legend(c, ch, x, y) {
  c.fillStyle = INK;
  const wedge = (a, b) => { c.beginPath(); c.moveTo(x - 2.05, a); c.lineTo(x + 2.05, a); c.lineTo(x + .62, b); c.lineTo(x + .62, (a + b * 3) / 4);
    c.lineTo(x + .62, y + (b > a ? 3.7 : 4.1)); c.lineTo(x - .62, y + (b > a ? 3.7 : 4.1)); c.lineTo(x - .62, b); c.closePath(); c.fill(); };
  wedge(y, y + 1.7);
  if (ch === 'I') wedge(y + 7.8, y + 6.1); else c.fillRect(x - .62, y + 4.2, 1.24, 3.5);
}

/* The nozzle quadrants, one for each engine and mirrored: nought is level,
   100 straight down, and the pointers hang in the glass inside the scale. */
const NOZ = { L: [604.9, 1], R: [674.2, -1], y: 607.4 };
const polar = ([cx, s], pct, r) => { const a = pct * .9 * Math.PI / 180; return [cx + s * r * Math.cos(a), NOZ.y + r * Math.sin(a)]; };
const stroke = (c, a, b, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
function quadrant(c, q, at) {
  c.strokeStyle = INK; c.lineCap = 'butt';
  for (let i = 0; i <= 10; i++) stroke(c, polar(q, i * 10, 24.6), polar(q, i * 10, i % 5 ? 27.9 : 29.9), 1.35);
  c.lineCap = 'round';
  stroke(c, polar(q, at, 10.6), polar(q, at, 21.6), 1.25);
}

/* No power, no crystals: the same glass, colder and darker. */
function unlit(c, x, y, w, h) {
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(17,18,19,.5)'; c.fillRect(x, y, w, h);
  c.globalCompositeOperation = 'source-over';
}

const ENG = [596, 553, 87, 113], FUEL = [722, 554, 61, 111];
const box = ([x, y, w, h]) => ({ x, y, w, h });

/* LT TEST runs every number up to a leading 1 and noughts: NATOPS 2.6.2.11 */
const TEST = { rpmL: 100, rpmR: 100, egtL: 1000, egtR: 1000, ffL: 100, ffR: 100, nozL: 0, nozR: 0, oilL: 100, oilR: 100 };

const engine = {
  id:'dgIfeiEng', view:'front', kind:'inst', ...box(ENG), name:'IFEI engine', art,
  data: S => {
    const { L, R } = S.eng, n = Math.round;
    return !S.power ? { on: false } : S.ltTest ? { on: true, all: true, ...TEST } : {
      /* until the APU or a generator is on the line only RPM and TEMP are alive */
      on: true, all: mains(S),
      rpmL: n(L.n2), rpmR: n(R.n2), egtL: n(L.egt), egtR: n(R.egt), ffL: flow(L), ffR: flow(R),
      nozL: nozzle(L, S.sw.throttleL), nozR: nozzle(R, S.sw.throttleR), oilL: oil(L), oilR: oil(R),
    };
  },
  smooth: { nozL: 1.6, nozR: 1.6 },
  draw(c, d, A) {
    A.face('eng');
    if (!d.on) return unlit(c, ...ENG);
    soft(c, ENG, c => {
      label(c, 'RPM', 637.2, 564.7, 3.9); label(c, 'TEMP', 638, 579.3, 3.9);
      num(c, d.rpmL, 625.2, 560); num(c, d.rpmR, 666.2, 560);
      num(c, d.egtL, 625.8, 575, { pitch: 8.15 }); num(c, d.egtR, 675, 575);
      if (!d.all) return;
      label(c, 'FF', 637.9, 592.3, 3.6); label(c, 'X100', 638.8, 597.4, 2.9);
      num(c, d.ffL, 626.1, 589.1); num(c, d.ffR, 675.2, 589.1);
      quadrant(c, NOZ.L, d.nozL); quadrant(c, NOZ.R, d.nozR);
      label(c, '0', 636.5, 607.4, 3); label(c, '0', 641.5, 607.4, 3);
      label(c, '50', 628.6, 630.6, 2.9); label(c, '50', 651.4, 630.6, 2.9);
      label(c, '100', 607.8, 639.8, 2.9); label(c, '100', 672, 639.8, 2.9);
      label(c, 'NOZ', 639.6, 625, 3.1);
      label(c, 'OIL', 640.8, 653.8, 3.9);
      num(c, d.oilL, 628.4, 649.1); num(c, d.oilR, 669.4, 649.1);
    });
  },
  read: S => {
    if (!S.power) return 'dark, no power';
    if (S.ltTest) return 'lights test, every segment lit';
    const { L, R } = S.eng, n = Math.round, t = `RPM ${n(L.n2)} / ${n(R.n2)} %, EGT ${n(L.egt)} / ${n(R.egt)} \u00b0C`;
    return !mains(S) ? t : `${t}, FF ${flow(L) * 100} / ${flow(R) * 100} lb/h, nozzles ${n(nozzle(L, S.sw.throttleL))} / ` +
      `${n(nozzle(R, S.sw.throttleR))} %, oil ${oil(L)} / ${oil(R)} psi`;
  },
};

const fuel = {
  id:'dgIfeiFuel', view:'front', kind:'inst', ...box(FUEL), name:'IFEI fuel and time', art,
  data: S => !S.power ? { on: false } : S.ltTest ? { on: true, fuel: '00000', bingo: '00000', clock: '00:00:00', zulu: true, et: 0 } : {
    on: true, fuel: ten(S.fuel), bingo: Math.round(S.bingo / 100) * 100,
    clock: hms(8 * 3600 + S.t), zulu: S.sw.ifeiZone === 'in', et: elapsed(S),
  },
  draw(c, d, A) {
    A.face('fuel');
    if (!d.on) return unlit(c, ...FUEL);
    soft(c, FUEL, c => {
      num(c, d.fuel, 763.1, 562.1); legend(c, 'T', 767.9, 562);
      num(c, d.fuel, 763.5, 579.1); legend(c, 'I', 768, 579.1);
      label(c, 'BINGO', 752.5, 599.4, 3.8);
      num(c, d.bingo, 771.3, 605.2);
      time(c, d.clock, 634); colons(c, 638.2);
      if (d.zulu) text(c, 'Z', 774.2, 636.6, { h: 4.6, w: 2.6, width: .9, color: INK });
      if (d.et !== null) time(c, hms(d.et), 648.9);
      colons(c, 653, d.et === null ? .72 : 1);
    });
  },
  read: S => {
    if (!S.power) return 'dark, no power';
    if (S.ltTest) return 'lights test, every segment lit';
    const t = elapsed(S);
    return `${ten(S.fuel)} lb total, ${ten(S.fuel)} internal, bingo ${S.bingo}, ${hms(8 * 3600 + S.t)}` + (t === null ? '' : `, elapsed ${hms(t)}`);
  },
};

export const gauges = [engine, fuel, ...ufc, ...warn];
