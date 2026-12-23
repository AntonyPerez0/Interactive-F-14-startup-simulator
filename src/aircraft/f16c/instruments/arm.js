/* ============================================================
   F-16C · INSTRUMENTS · THE LEFT SIDE OF THE FRONT PANEL
   What else is in the photo of the master arm switch: the left display, the
   warning receiver's scope, and the edge of the flight instruments. None of them
   is asked for here, they are named on the photos that show them whole.

   This photo is taken from the side. The flight instruments are worked in the
   coordinates of the `instr` photo, which looks at them square on, and `at` lays
   a small piece of that onto this one; every figure below was measured there.
   ============================================================ */
import { angleOf } from '../../kit/dials.js';
import { mfd } from './glass.js';
import { art } from './arm.art.js';

const RAD = Math.PI / 180;
/* found by matching the two photos to each other */
const H = [.763783912, -.127693195, 964.972261, .0659772716, .968053505, 73.0903676, -.000127337465, .0000162092275];
/* the lie of this photo round a point of the square one */
function lie(x, y) {
  const w = H[6] * x + H[7] * y + 1, u = (H[0] * x + H[1] * y + H[2]) / w, v = (H[3] * x + H[4] * y + H[5]) / w;
  const a = (H[0] - u * H[6]) / w, b = (H[3] - v * H[6]) / w, c = (H[1] - u * H[7]) / w, d = (H[4] - v * H[7]) / w;
  return [a, b, c, d, u - a * x - c * y, v - b * x - d * y];
}
const at = (c, x, y) => c.transform(...lie(x, y));
function back(c, x, y) {
  const [a, b, p, d, e, f] = lie(x, y), k = a * d - b * p;
  c.transform(d / k, -b / k, -p / k, a / k, (p * f - d * e) / k, (b * e - a * f) / k);
}
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const stroke = (c, ...pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const r1 = v => Math.round(v * 10) / 10;

/* ---------------- the left display ----------------
   Its glass is a trapezium here, so the page is laid on in two halves that meet along
   a diagonal. The control panel and the coaming stand in front of its right side. */
const TL = [1155.7, 283.3], TR = [1469, 310], BL = [1124, 596.7], BR = [1436.7, 643];
const half = corners => mfd({ id: 'armMfdL', view: 'arm', name: 'LEFT MFD', side: 'l', deco: true, corners, round: 0 });
const upper = half([TL, TR, BL]), lower = half([[TR[0] + BL[0] - BR[0], TR[1] + BL[1] - BR[1]], TR, BL]);
function glass(c) {                          // what can be seen of it
  c.beginPath();
  c.moveTo(1173, 286.2); c.lineTo(1450, 310.5); c.lineTo(1452, 324); c.lineTo(1453, 337); c.lineTo(1448.4, 351); c.lineTo(1445, 368); c.lineTo(1443, 392);
  c.lineTo(1443.4, 440); c.lineTo(1443.6, 500); c.lineTo(1440, 560); c.lineTo(1437.6, 598); c.quadraticCurveTo(1434, 637, 1402, 636.6);
  c.lineTo(1147, 599.6); c.quadraticCurveTo(1123, 595, 1125.6, 574); c.lineTo(1153, 303); c.quadraticCurveTo(1155, 285, 1173, 286.2);
  c.closePath();
}
const left = { ...upper, x: 1120, y: 280, w: 340, h: 362,
  draw(c, d) {
    c.fillStyle = '#000'; c.fillRect(1100, 260, 380, 400);
    lower.draw(c, d);
    c.save(); path(c, [[TL[0] - 9, TL[1] - 9], [TR[0] + 9, TR[1] - 9], TR, BL, [BL[0] - 9, BL[1]]]); c.clip(); upper.draw(c, d); c.restore();
    /* in the shade, as here, the glass is black and not blue */
    if (d.on) { c.globalCompositeOperation = 'color-burn'; c.fillStyle = 'rgb(238,236,210)'; c.fillRect(1100, 260, 380, 400); }
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = '#000'; glass(c); c.fill();
  } };

/* ---------------- the threat warning scope ---------------- */
const scope = { id: 'armRwr', view: 'arm', kind: 'inst', deco: true, name: 'THREAT WARNING', x: 1225, y: 70, w: 240, h: 64, art,
  data: S => ({ on: S.power && S.sw.rwrPower === 'on' ? 1 : 0 }),
  draw(c, d, A) {
    if (d.on) return;                        // the photo has it running
    A.face('rwr'); A.face('open');
  } };

/* ---------------- airspeed ----------------
   The middle of the dial turns with the needle, and the Mach figures with it. A shadow
   lies across the glass: whatever passes under it goes dark. */
const KT = [[0, 0], [50, 3], [80, 16.2], [90, 27.1], [100, 36.5], [150, 88.9], [200, 136.8], [250, 165.7], [300, 190.6], [350, 212.7], [400, 230.3], [450, 247.6],
  [500, 262.4], [550, 276.6], [600, 291.1], [650, 303.1], [700, 315.8], [750, 326.1], [800, 336], [850, 346.2]];
const SUN = [[1490, 612], [1530, 613], [1587, 622], [1610, 631], [1635, 655], [1660, 675], [1680, 694], [1703, 709], [1722, 725], [1742, 742], [1765, 752], [1765, 830], [1490, 830]];
const airspeed = { id: 'armAsi', view: 'arm', kind: 'inst', deco: true, name: 'AIRSPEED', x: 1524, y: 552, w: 260, h: 242, art,
  data: S => ({ a: r1(angleOf(KT, S.air.ias)) }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face('asi');
    const turn = (d.a - 168) * RAD, X = 787, Y = 503.75;
    const lay = (name, r) => {               // each at its own distance out, or the slant would pull it off its circle
      const on = a => [X + Math.sin(a) * r, Y - Math.cos(a) * r];
      c.save();
      at(c, ...on(d.a * RAD)); c.translate(X, Y); c.rotate(turn); c.translate(-X, -Y); back(c, ...on(168 * RAD));
      A.put(name);
      c.restore();
    };
    const all = dim => { lay('mach' + dim, 55); lay('needle' + dim, 60); };
    c.save(); c.beginPath(); c.rect(1500, 540, 300, 270); SUN.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip('evenodd'); all('Dim'); c.restore();
    c.save(); path(c, SUN); c.clip(); all(''); c.restore();
  } };

/* ---------------- altimeter ---------------- only its left edge is in the photo */
const altimeter = { id: 'armAlt', view: 'arm', kind: 'inst', deco: true, name: 'ALTIMETER', x: 1836, y: 570, w: 84, h: 270, art,
  data: S => ({ alt: Math.round(S.air.alt / 5) * 5 }), smooth: { alt: 6 },
  draw(c, d, A) {
    const a = Math.max(0, d.alt), k = a / 1000, over = Math.max(0, k % 1 - .95) / .05;
    c.save(); at(c, 1021, 500);
    A.drum('thou', Math.floor(k) % 10 + over, [1012.4, 486.6, 20.4, 28.4]);
    if (a >= 10000) A.drum('thou', Math.floor(k / 10), [991.2, 486.6, 18, 28.4]);
    c.restore();
    const t = a % 1000 * .36 * RAD, X = 1064.7, Y = 500.7;
    c.save(); at(c, X + Math.sin(t) * 70, Y - Math.cos(t) * 70);
    A.put('alt', { rot: t / RAD - 203.2 });
    c.restore();
  } };

/* ---------------- angle of attack ---------------- a tape that runs behind a line */
const FONT = px => `500 ${px}px "Barlow Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif`;
const PER = 14.1, LINE = 779.7, L = 696.2, R = 745.4, T = 700.6, B = 861;
const aoa = { id: 'armAoa', view: 'arm', kind: 'inst', deco: true, name: 'AOA', x: 1490, y: 850, w: 90, h: 190, art,
  data: S => ({ on: S.gen ? 1 : 0, a: S.gen ? r1(Math.max(-5, Math.min(30, S.air.aoa))) : 0 }), smooth: { a: 4 },
  draw(c, d, A) {
    c.save(); at(c, 720, 780);
    c.beginPath(); c.rect(L, T, R - L, B - T); c.clip();
    const s = c.createLinearGradient(0, T, 0, B);
    [[0, '#2b2d31'], [.05, '#393a3e'], [.12, '#50545f'], [.25, '#515860'], [.7, '#545c65'], [.86, '#4a4f54'], [1, '#414549']].forEach(([p, q]) => s.addColorStop(p, q));
    c.fillStyle = s; c.fillRect(L, T, R - L, B - T);
    const y = v => LINE + (d.a - v) * PER;
    if (d.on) {
      const band = (lo, hi, colour) => { c.fillStyle = colour; c.fillRect(728, y(hi), 15.6, y(lo) - y(hi)); };
      band(8.45, 11.2, '#e2d94f'); band(11.2, 13.85, '#5fc875'); band(13.85, 16.4, '#df5463');
      c.strokeStyle = c.fillStyle = '#d3d7d8'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let v = Math.floor(d.a - 7); v <= d.a + 7; v++) {
        const Y = y(v), five = v % 5 === 0;
        c.lineWidth = v === 0 ? 2.8 : 1.35;
        if (five) {
          stroke(c, [697.4, Y], [712.2, Y]);
          c.save(); c.globalAlpha = v > 8 && v < 16.4 ? .75 : 1; stroke(c, [728, Y], [743.2, Y]); c.restore();
          const home = { 15: ['d15', 724.4, 720.5], 10: ['d10', 795, 720], 5: ['d5', 724.4, 723.2], 0: ['d0', 795, 721.9] }[Math.abs(v)];
          if (home) { c.save(); c.translate(720.3 - home[2], Y - home[1]); back(c, 720, 780); A.put(home[0]); c.restore(); }
          else { c.font = FONT(17.5); c.fillText(String(Math.abs(v)), 720.3, Y + 1); }
        } else if (v < 0) { stroke(c, [712.6, Y], [719, Y]); stroke(c, [722, Y], [728.4, Y]); }
        else stroke(c, [712.4, Y], [728, Y]);
      }
    } else {
      c.fillStyle = '#a92b38'; c.fillRect(L, LINE - 18, R - L, 44);
      c.fillStyle = '#3a1216'; c.font = `600 21px "Barlow Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate((L + R) / 2, LINE + 5.5); c.scale(.84, 1); c.fillText('OFF', 0, 0); c.restore();
    }
    /* the frame throws a little shadow on it */
    const e = c.createLinearGradient(L, 0, R, 0);
    e.addColorStop(0, 'rgba(16,20,28,.7)'); e.addColorStop(.045, 'rgba(16,20,28,0)'); e.addColorStop(.955, 'rgba(16,20,28,0)'); e.addColorStop(1, 'rgba(16,20,28,.75)');
    c.fillStyle = e; c.fillRect(L, T, R - L, B - T);
    c.strokeStyle = 'rgba(10,12,16,.45)'; c.lineWidth = 1; stroke(c, [L, LINE + 1.3], [R, LINE + 1.7]);
    c.strokeStyle = '#dfe1e0'; c.lineWidth = 1.5; stroke(c, [L, LINE - .1], [R, LINE + .3]);
    c.restore();
  } };

/* ---------------- attitude ----------------
   The ball, with the light it has in this photo, then the jet in front of it out of the
   photo. 5 degrees of pitch are 10.2 pixels. Without generator power OFF is out, and AUX
   stays until the inertial platform is aligned. */
const BX = 928, BY = 775.9, BR_ = 77.6, DEG = 2.05;
const SKY = '#a8c1cc', EARTH = '#86605a', PENCIL = '#2b3f4c', CHALK = '#d9cdc6';
const adi = { id: 'armAdi', view: 'arm', kind: 'inst', deco: true, name: 'ADI', x: 1654, y: 890, w: 206, h: 190, art,
  data: S => ({ bank: r1(S.air.bank), pitch: r1(S.air.pitch), off: S.gen ? 0 : 1, aux: S.gen && S.tm.align.ok ? 0 : 1 }), smooth: { bank: 6, pitch: 6 },
  draw(c, d, A) {
    c.save(); at(c, BX, BY); c.translate(BX, BY);
    c.save();
    c.beginPath(); c.arc(0, 0, BR_, 0, 7); c.clip();
    c.save(); c.rotate(-d.bank * RAD);
    const p = Math.max(-85, Math.min(85, d.pitch)), y0 = p * DEG, sag = Math.max(-1, Math.min(1, y0 / 77.6)) * 27;
    const bow = (y, x0, x1) => {               // a parallel of the ball: it bends away from the middle
      const f = x => y - (y / 77.6) * (x * x) / 300;
      c.beginPath(); c.moveTo(x0, f(x0)); c.quadraticCurveTo((x0 + x1) / 2, 2 * f((x0 + x1) / 2) - (f(x0) + f(x1)) / 2, x1, f(x1)); c.stroke();
    };
    c.fillStyle = SKY; c.fillRect(-90, -400, 180, 800);
    c.fillStyle = EARTH; c.beginPath(); c.moveTo(-90, y0 - sag); c.quadraticCurveTo(0, y0 + sag, 90, y0 - sag); c.lineTo(90, 400); c.lineTo(-90, 400); c.fill();
    c.textBaseline = 'middle'; c.lineCap = 'butt';
    for (const up of [1, -1]) {
      c.strokeStyle = c.fillStyle = up > 0 ? PENCIL : CHALK; c.lineWidth = 1.2;
      stroke(c, [0, y0], [0, y0 - up * 185]);
      for (let k = 1; k <= 17; k++) {
        const y = y0 - up * k * 5 * DEG;
        if (Math.abs(y) > 84) continue;
        const words = (l, r, px, gap) => { c.font = `600 ${px}px Arial,Helvetica,sans-serif`; c.textAlign = 'right'; c.fillText(l, -gap, y + .5); c.textAlign = 'left'; c.fillText(r, gap, y + .5); };
        if (k % 6 === 0) { stroke(c, [-8.5, y], [8.5, y]); words(String(k / 2)[0], String(k / 2).slice(1) || '0', 8.6, 11.3); bow(y, -50, -19); bow(y, 19, 50); }
        else if (k % 2 === 0) bow(y, -48, 48);
        else { stroke(c, [-8.5, y], [8.5, y]); if (k === 3) words(up > 0 ? 'CLI' : 'DI', up > 0 ? 'MB' : 'VE', 9.2, 9.6); }
      }
    }
    c.restore();
    /* light from the right, and the rim in its own shade */
    let g = c.createLinearGradient(-78, 14, 54, -14);
    [[0, .68], [.28, .4], [.55, .24], [.78, .06], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(20,50,75,${a})`));
    c.fillStyle = g; c.fillRect(-80, -80, 160, 160);
    g = c.createRadialGradient(-3, 2, 62, -3, 2, 82);
    g.addColorStop(0, 'rgba(12,30,52,0)'); g.addColorStop(.6, 'rgba(12,30,52,.22)'); g.addColorStop(1, 'rgba(12,30,52,.72)');
    c.fillStyle = g; c.fillRect(-80, -80, 160, 160);
    /* the bank pointers ride on the ball but do not tip with it */
    c.save(); c.rotate(-d.bank * RAD);
    c.fillStyle = '#c3d6db'; path(c, [[-20.6, -80], [-20.6, -74], [-8.7, -63.7], [8.7, -63.7], [20.6, -74], [20.6, -80]]); c.fill();
    c.fillStyle = '#e9ecec'; c.strokeStyle = 'rgba(70,80,88,.75)'; c.lineWidth = .8; path(c, [[-4.6, -64.4], [4.6, -64.4], [0, -75.2]]); c.fill(); c.stroke();
    c.fillStyle = '#98645a'; path(c, [[-20, 80], [-20, 75], [-8, 65.5], [8, 65.5], [20, 75], [20, 80]]); c.fill();
    c.fillStyle = '#e4e0dc'; path(c, [[-4.8, 66.7], [4.8, 66.7], [0, 78]]); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(62,74,88,.92)'; c.lineWidth = 2.6; c.lineJoin = 'round';
    stroke(c, [-54, 3], [-54, 13], [-94, 36]); stroke(c, [54.5, 3], [55.5, 12.5], [97, 36]);
    c.restore();
    const flag = (x, y, turn, colour, ink, word) => {
      c.save(); c.translate(x, y); c.rotate(turn * RAD);
      c.fillStyle = 'rgba(5,8,14,.5)'; c.fillRect(-16.4, -5.2, 34.5, 13);
      c.fillStyle = colour; c.fillRect(-17.3, -6.4, 34.6, 12.8);
      c.fillStyle = ink; c.font = '700 11.5px "Barlow Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, 0, .8);
      c.restore();
    };
    if (d.off) flag(-75, 42, -61, '#c03a45', '#4a1218', 'OFF');
    if (d.aux) flag(76, 42, 61, '#d5cd3e', '#3a3a12', 'AUX');
    c.restore();
    A.put('symbol');
  } };

export const gauges = [left, scope, airspeed, altimeter, aoa, adi];
