/* ============================================================
   F-14B · VDI
   The vertical display indicator: a television picture of the horizon.
   Lit sky, dark ground with patches of texture running under the nose,
   a black band between them, and the symbols over the top.

   Every size here was measured off the two cockpit photos, which were
   taken in A/A with the jet banked left and the nose a little down.
   The tube leans away from you, so what turns with the horizon is five
   per cent shorter than it is wide.
   ============================================================ */
import { line } from '../../../core/glyphs.js';
import { shotRange, picture, left, tee, circle } from '../systems.js';
import { steering, turn, wrap, parkedUp, RUNWAY } from './displays-nav.js';
import { tcsData, drawTcs } from './tcs.js';
import { tcsAt } from '../strike.js';

const CX = 962.9, CY = 452.3, SQUASH = .95, RAD = Math.PI / 180;
export const VDI = { x: 797, y: 289, w: 329, h: 324 };

const r1 = v => Math.round(v * 10) / 10 || 0;
const hold = (v, m) => Math.max(-m, Math.min(m, v));

/* ---------------- what it depends on ---------------- */

/* How far the ground has run underneath, in screen lengths. Kept per sim: a new
   run starts again from nothing. */
const flown = new WeakMap();
function run(S) {
  const was = flown.get(S) || { t: S.t || 0, at: 0 };
  const dt = hold((S.t || 0) - was.t, 1);
  was.at += Math.max(0, dt) * S.air.tas / 3000;
  was.t = S.t || 0;
  flown.set(S, was);
  return Math.round(was.at * 100) / 100 % 60;
}

/* Glideslope and localiser. They only make sense once you are pointing at the
   deck: before that both needles sit on their stops. */
function beams(S) {
  if (S.sw.masterMode !== 'ldg' || S.sw.vdiAwl !== 'ils' || S.sw.ara63 !== 'on' || parkedUp(S)) return null;
  const off = turn(S.air.hdg - (S.air.final ?? RUNWAY)), up = S.air.alt - S.air.ground;
  if (Math.abs(off) > 40 || S.air.hdg > -200) return [off > 0 ? -99 : 99, 0].map(Math.round);
  if (S.air.ias < 60) return [0, 0];
  /* nobody flies it dead centre, and it gets twitchier close in */
  const t = S.t || 0, near = 300 / Math.max(120, up);
  return [Math.round(hold(-off * 5 + Math.sin(t * .31) * 5 * near, 99)), Math.round(hold(Math.sin(t * .23 + 1) * 6 * near, 99))];
}

/* The attack picture, in A/A (guide 290, 408, 410, 414): a missile is selected, and the radar has one target locked or, in TWS AUTO with
   everything armed, a first one to steer to; that one has no circle. The guide shows no such page for the gun, so there is none.
   The scales are the ones its pictures have, and so is the size of the circle: about as much of its widest as he is of the longest shot away. */
function attack(S) {
  const B = S.bvr, w = S.sw.weaponSel;
  if (!B || S.sw.masterMode !== 'aa' || !['sw', 'sp', 'ph'].includes(w)) return null;
  const all = picture(S), c = B.sttLock ? all.find(k => k.id === B.sttLock) : S.sw.radarMode === 'twsauto' && w !== 'sw' && B.armed ? all.find(k => k.prio === 1) : null, zone = c && shotRange(B);
  if (!zone) return null;
  const [far, near] = zone, top = [5, 10, 50].find(v => v >= Math.max(far, c.rng)) || 50;
  return { az: r1(c.az), el: r1(c.el - S.air.pitch), top, rng: r1(c.rng), far, near, w: w.toUpperCase(), n: left(S).length, ase: B.sttLock ? Math.round(circle(c.rng, far)) : 0 };
}

export function vdiData(S) {
  const a = S.air, on = S.power && S.sw.vdiPower === 'on' ? 1 : 0;
  if (S.sw.vdiMode === 'tv') { const tv = S.sw.irtvPower === 'on' ? 1 : 0, at = on && tv && tcsAt(S); return { on, tv, ...(at ? { tcs: tcsData(S, at) } : null) }; }
  /* all of it even when it is off, because the picture takes a moment to die */
  return {
    on, wide: S.sw.masterMode === 'aa', pitch: r1(a.pitch), bank: r1(turn(a.bank)), hdg: r1(wrap(a.hdg)),
    cmd: r1(steering(S).cmd), run: run(S), ils: beams(S), aa: attack(S),
  };
}

export function vdiRead(S) {
  const d = vdiData(S);
  if (!d.on) return 'off';
  if (S.sw.vdiMode === 'tv') return d.tcs ? 'TCS picture' : d.tv ? 'TV, no picture' : 'TV, TCS off';
  const p = Math.round(d.pitch), b = Math.round(d.bank);
  let s = 'heading ' + String(Math.round(d.hdg) % 360).padStart(3, '0') +
    ', pitch ' + (p > 0 ? '+' : '') + p + '°, ' + (b ? 'bank ' + Math.abs(b) + '° ' + (b < 0 ? 'left' : 'right') : 'wings level');
  if (d.ils) s += ', ILS needles up';
  if (d.aa) s += `, target ${Math.abs(d.aa.az)}° ${d.aa.az < 0 ? 'left' : 'right'} at ${Math.round(d.aa.rng)} nm`;
  return s;
}

/* ---------------- the tube ---------------- */

/* the lit part: it bulges a little on every side */
function tube(c, m = 0) {
  const L = 803 + m, R = 1122 - m, T = 293.8 + m, B = 610 - m;
  c.beginPath();
  c.moveTo(L + 14, T + 4);
  c.quadraticCurveTo(CX, T - 1.5, R - 14, T + 4);
  c.quadraticCurveTo(R - 4, T + 5, R - 3.5, T + 16);
  c.quadraticCurveTo(R + 1.5, CY, R - 1, B - 22);
  c.quadraticCurveTo(R - 3, B - 1, R - 24, B);
  c.quadraticCurveTo(CX, B + 1, L + 22, B);
  c.quadraticCurveTo(L + 3, B - 1, L + 1, B - 22);
  c.quadraticCurveTo(L - 1.5, CY, L + 3.5, T + 16);
  c.quadraticCurveTo(L + 4, T + 5, L + 14, T + 4);
  c.closePath();
}

const round = (c, stops) => {
  const g = c.createRadialGradient(CX, CY, 0, CX, CY, 232);
  for (const [r, col] of stops) g.addColorStop(Math.min(1, r * 160 / 232), `rgb(${col})`);
  return g;
};
/* centre to corner, read off the photo in rings */
const SKY = [[0, '18,62,21'], [.3, '17,63,19'], [.55, '15,67,17'], [.68, '14,64,16'], [.78, '12.5,59,14'], [.88, '11,52,13'],
             [1, '8.5,41,10'], [1.1, '7,32,8'], [1.2, '6,25,6'], [1.35, '4,17,4'], [1.45, '3,12,3']];
const LAND = [[0, '9,22,11.5'], [.3, '8,21,10'], [.55, '6.4,20,7.6'], [.75, '4.5,17,6'], [.95, '4,13,5.2'], [1.1, '4,9.5,4.2'], [1.25, '4,7,4'], [1.45, '3,4,3']];
const BEAM = [[0, '28,134,30'], [.5, '28,131,31'], [.7, '26,123,29'], [.86, '24,104,28'], [.95, '23,92,27'], [1.05, '20,77,24'], [1.25, '14,54,16'], [1.45, '8,30,9']];

/* Bank marks at 10, 20, 30, 45 and 60 degrees, etched in the glass, so they are
   there whatever the tube is showing. */
const ETCHED = [[962.6, 579, 962.6, 610], [990, 594, 993, 610], [937, 594, 935, 610], [1018, 594, 1023, 610], [910, 594, 904.5, 610],
                [1045, 586, 1056, 609], [881, 586, 870, 609], [1096, 579, 1116, 598], [831, 579, 812, 598], [1095, 525, 1121, 539], [832, 525, 805, 539]];

function glass(c) {
  c.fillStyle = '#010101';
  c.beginPath(); c.roundRect ? c.roundRect(797.5, 290, 327.5, 322, 22) : c.rect(797.5, 290, 327.5, 322); c.fill();
  c.save();
  tube(c); c.clip();
  c.fillStyle = round(c, [[0, '10,12,12'], [.6, '8,10,10'], [1, '5,6,6'], [1.45, '2,2,2']]);
  c.fillRect(796, 286, 332, 332);
  /* the canopy, faint, down one side of it */
  const g = c.createLinearGradient(985, 0, 1075, 0);
  g.addColorStop(0, 'rgba(160,180,190,0)'); g.addColorStop(.35, 'rgba(160,180,190,.02)'); g.addColorStop(.7, 'rgba(160,180,190,.012)'); g.addColorStop(1, 'rgba(160,180,190,0)');
  c.fillStyle = g; c.fillRect(980, 286, 100, 332);
  c.restore();
}

/* ---------------- lettering ---------------- */

/* The character generator only had seven bars and a stroke or two: 4 wide, 6 high. */
const N = { 0: ['0040460600'], 1: ['2026'], 2: ['0040430306', '0646'], 3: ['00404606', '0343'], 4: ['000343', '4046'], 5: ['4000034346', '4606'],
            6: ['400006464303'], 7: ['004046'], 8: ['0040460600', '0343'], 9: ['4303004046'] };
function figures(c, str, x, y, h, w, gap) {
  x -= (str.length * (w + gap) - gap) / 2;
  c.beginPath();
  for (const ch of str) {
    for (const s of N[ch]) for (let i = 0; i < s.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x + s[i] * w / 4, y + s[i + 1] * h / 6);
    x += w + gap;
  }
  c.stroke();
}

/* ---------------- the picture ---------------- */

/* Patches of ground: how far across the track, how far along it, and a size. */
const PATCH = [[-1.9, 0, 1], [2.1, .55, .9], [-.6, 1.3, 1.25], [1.1, 2.1, 1.05], [-2.7, 2.6, 1], [.3, 3.3, .9], [2.8, 3.9, 1.15], [-1.3, 4.5, 1]];

function land(c, d, horizon) {
  for (const [side, along, size] of PATCH) {
    /* they come up from the horizon, grow, and go out under the nose */
    const far = 5.2 - ((along + d.run) % 5.2) + .34, y = 88 / far - 14;
    if (y < 0) continue;
    const half = (6.5 + .095 * y) * size, tall = (12 + .15 * y) * size, x = side * (30 + .35 * y), x1 = x * 1.03;
    c.fillStyle = `rgba(0,3,1,${Math.min(.42, y * .04)})`;
    c.beginPath();
    c.moveTo(x - half, horizon + y); c.lineTo(x + half, horizon + y);
    c.lineTo(x1 + half * 1.5, horizon + y + tall); c.lineTo(x1 - half * 1.5, horizon + y + tall);
    c.closePath(); c.fill();
  }
}

/* The ladder. In A/A the picture takes in twice as much, and only 30, 60 and 90
   are drawn; otherwise there is a short line every ten. Below the horizon they
   are broken. The figure is tens of degrees. */
function ladder(c, d, horizon) {
  const per = d.wide ? 2.475 : 4.95, big = d.wide ? 65 : 104;
  const inner = d.wide ? 18 : 33, dash = d.wide ? [21, 5] : [33, 3];
  for (let p = -90; p <= 90; p += d.wide ? 30 : 10) {
    const y = horizon - p * per;
    if (!p || Math.abs(y) > 250) continue;
    c.setLineDash([]);
    if (p % 30) {
      if (p > 0) line(c, -37, y, 37, y);
      else { line(c, -37, y, -15.5, y); line(c, -11, y, 10.5, y); line(c, 15.5, y, 36.5, y); }
      continue;
    }
    if (p > 0) { line(c, -big, y, -inner - 1, y); line(c, inner + 1, y, big + 1, y); line(c, -13, y, -5, y); line(c, -9, y - 4.5, -9, y + 4.5); }
    else {
      for (let x = big; x > inner + 4; x -= dash[0] + dash[1] + .5) {
        const e = Math.max(inner, x - dash[0]);
        line(c, x, y, e, y); line(c, -x, y, -e, y);
      }
      line(c, -13, y, -4.5, y);
    }
    figures(c, String(Math.abs(p) / 10), 7.8, y - 10.5, 21, 9.5, 0);
  }
}

/* 10 degrees to 29.6 pixels, and as much of it as will fit */
function compass(c, d) {
  const px = 2.96, first = Math.ceil((d.hdg - 34) / 5) * 5;
  c.lineWidth = 1.8;
  for (let h = first; h <= d.hdg + 34; h += 5) {
    const x = CX + (h - d.hdg) * px;
    line(c, x, 308.5, x, h % 10 ? 315.5 : 322.5);
  }
  for (let h = Math.ceil((d.hdg - 33) / 10) * 10; h <= d.hdg + 33; h += 10)
    figures(c, String(wrap(h) / 10), CX + (h - d.hdg) * px + .4, 329.9, 12.8, 8.4, 3.6);
  c.beginPath(); c.moveTo(CX - 6, 308.5); c.lineTo(CX + 6, 308.5); c.lineTo(CX, 318); c.closePath(); c.stroke();
  /* command heading, on its stop when it is off the end */
  const x = CX + hold(turn(d.cmd - d.hdg), 32.2) * px;
  c.beginPath(); c.moveTo(x, 345.3); c.lineTo(x + 8.6, 356); c.lineTo(x - 8.6, 356); c.closePath(); c.fill();
}

function reticle(c) {
  const y = CY + .3;
  c.lineWidth = 4.5;
  line(c, 899.5, y, 936.7, y, 936.7, y + 7.5);
  line(c, 1027.3, y, 989.2, y, 989.2, y + 7.5);
  line(c, 796, y, 839.5, y); line(c, 1088, y, 1130, y);
  c.beginPath(); c.arc(CX + .2, y - .3, 3.5, 0, 7); c.fill();
}

/* Measured on the guide's pictures straightened on to a square of 480 whose middle is 239, 240. */
const SQ = .685, U = u => CX + (u - 239) * SQ, V = v => CY + (v - 240) * SQ * .985;
/* the circle is a hole in the picture: dark, without a line round it, and the sky, the ground and the ladder are behind it */
function hole(c, a) { if (!a.ase) return; c.fillStyle = 'rgb(17,24,17)'; c.beginPath(); c.ellipse(CX, CY, a.ase * SQ, a.ase * SQ * .985, 0, 0, 7); c.fill(); }
const LETTER = { S: ['0040', '000343', '4346', '4606'], W: ['0006234640'], P: ['0600404303'], H: ['0006', '4046', '0343'] };
function shoot(c, a, bank) {
  c.lineWidth = 8 * SQ; c.lineCap = 'butt';
  /* the steering T: fly towards it. It leans with the horizon */
  const { x: tx, y: ty } = tee(a.az, a.el);
  const X = U(239 + tx), Y = V(240 + ty), q = 34 * SQ, k = Math.cos(bank * RAD) * q, n = Math.sin(bank * RAD) * q;       // by hand: the ink is shaded from the middle of the tube
  line(c, X - k, Y + n, X + k, Y - n); line(c, X, Y, X - n, Y - k);
  /* the range bar goes with it to the side: he is the mark on its left, the longest and the shortest shot are the ones on its right */
  const x = 239 + hold(tx * .5, 130), y = r => 385 - 290 * Math.min(1, r / a.top);
  line(c, U(x), V(95), U(x), V(385));
  line(c, U(x - 34), V(y(a.rng)), U(x), V(y(a.rng)));
  line(c, U(x), V(y(a.far)), U(x + 21), V(y(a.far))); line(c, U(x), V(Math.min(381, y(a.near))), U(x + 21), V(Math.min(381, y(a.near))));
  c.lineWidth = 2; c.lineCap = 'round';
  figures(c, String(a.top), U(52), V(396), 18 * SQ, 12 * SQ, 4);
  c.beginPath(); [...a.w].forEach((ch, i) => { const X = U(381 + i * 21), Y = V(392), w = 14 * SQ, h = 19 * SQ; for (const s of LETTER[ch]) for (let k = 0; k < s.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + s[k] * w / 4, Y + s[k + 1] * h / 6); }); c.stroke();
  figures(c, String(a.n), U(434), V(392), 19 * SQ, 12 * SQ, 0);
}

export function drawVdi(c, d) {
  glass(c);
  c.save();
  tube(c); c.clip();
  if (d.on > .01 && (d.tv !== 0)) {
    c.save();
    c.globalAlpha = Math.min(1, d.on);
    c.fillStyle = round(c, d.tv ? SKY : LAND); c.fillRect(796, 286, 332, 332);
    if (!d.tv) scene(c, d);
    if (d.tcs) drawTcs(c, d.tcs, [CX, CY, VDI.w - 8, VDI.h - 8], 22);
    c.restore();
  }
  /* over the tube, so over everything on it */
  c.strokeStyle = d.on > .3 ? 'rgba(6,3,3,.9)' : 'rgba(1,1,1,.9)';
  c.lineWidth = 3.4; c.lineCap = 'butt';
  for (const e of ETCHED) line(c, ...e);
  c.restore();
  /* the picture goes soft at the rim */
  c.strokeStyle = 'rgba(0,0,0,.34)';
  for (const w of [1.6, 3.4, 5.6]) { c.lineWidth = w; tube(c); c.stroke(); }
}

function scene(c, d) {
  const per = d.wide ? 2.475 : 4.95, horizon = d.pitch * per;
  const turned = () => { c.translate(CX, CY); c.scale(1, SQUASH); c.rotate(-d.bank * RAD); };
  /* sky: the shape turns, the shading does not, because that belongs to the tube */
  c.save(); turned(); c.beginPath(); c.rect(-400, horizon - 900, 800, 900 - 3.4); c.restore();
  c.fillStyle = round(c, SKY); c.fill();
  c.save();
  turned();
  c.beginPath(); c.rect(-400, horizon, 800, 900); c.clip();
  land(c, d, horizon);
  c.restore();
  c.save(); turned(); c.fillStyle = 'rgba(1,3,2,.94)'; c.fillRect(-400, horizon - 3.4, 800, 7.2); c.restore();

  /* a beam has a soft edge */
  c.lineJoin = c.lineCap = 'round';
  c.shadowColor = 'rgba(28,120,30,.55)'; c.shadowBlur = 1.1 * c.getTransform().a;
  c.save();
  turned();
  c.strokeStyle = c.fillStyle = beam0(c);
  c.lineWidth = 2.4;
  ladder(c, d, horizon);
  /* the bank pointer always hangs straight down */
  c.fillRect(-3.8, d.wide ? 140 : 121, 7.6, 120);
  c.restore();

  if (d.aa) hole(c, d.aa);
  c.strokeStyle = c.fillStyle = round(c, BEAM);
  compass(c, d);
  if (d.ils) {
    c.lineWidth = 5.4; c.lineCap = 'butt';
    const x = CX + d.ils[0], y = CY + d.ils[1];
    line(c, x, CY - 99, x, CY + 99); line(c, CX - 98, y, CX + 98, y);
    c.lineCap = 'round';
  }
  reticle(c);
  if (d.aa) shoot(c, d.aa, d.bank);
}
/* the same fall-off, for what is drawn about the middle */
function beam0(c) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 232);
  for (const [r, col] of BEAM) g.addColorStop(r * 160 / 232, `rgb(${col})`);
  return g;
}
