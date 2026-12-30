/* ============================================================
   F-16C · INSTRUMENTS · LOOKING OUT
   What is outside, the head-up display and the helmet over it, and the front panel under them: both displays, the data
   entry display, the warning scope and what dials there are. Everything is drawn in pixels of the photo: the gun cross is at CAM,
   27.3 of them are a degree, and each mark is where Chuck's pictures have it (pages 531 to 568), measured from the gun cross.
   ============================================================ */
import { art } from './hud.art.js';
import { mfd, ded } from './glass.js';
import { drawSight, sightData, steerMark, tadpole } from './bombsight.js';
import { harm, maverick } from '../strike.js';
import { avionics, mode, aerial, computed, delivery, lasing, sight, fpm, diving, toDo, wentOff, harmReady, round, armed, left, quiet, locked, target, zone, countdowns, steering, seeker, marks, gunSight, helmet, listening, threats, batr, fromBull, steerpoint } from '../systems.js';
import { funnel, glass, aspect, closure, off180 } from '../../kit/fight.js';
import { outside } from '../../kit/outside.js';
import { spotter } from '../../kit/spotter.js';
import { heightOver, onGlass, range, under } from '../../kit/ground.js';
import { angleOf } from '../../kit/dials.js';
import { text, line, beam, ring } from '../../../core/glyphs.js';

const RAD = Math.PI / 180, FT = 6076.12, CAM = { x: 955.5, y: 134.5, deg: 27.3 }, MID = 302.5, GHOST = 1.35;      // MID: the height of the lines the speed and the altitude are read at
const E = S => S.eng.E, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const px = p => [CAM.x + p.x * CAM.deg, CAM.y - p.y * CAM.deg];
const poly = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- the glass of the HUD ---------------- */
const RIM = [[697, 118], [720, 110], [740, 102.5], [760, 96.5], [780, 91.8], [800, 87.4], [840, 80.4], [880, 76], [920, 74], [956, 73.6], [1000, 75.2], [1040, 78], [1060, 80.2], [1100, 86.6], [1140, 95], [1180, 107], [1200, 115], [1217, 122.5]];
const SILL = [[1150, 532], [1100, 520], [1050, 510], [880, 509], [850, 512], [800, 522], [758, 532]];
const SIDES = [[1198, 128], [1180, 250], [1163, 380], [1150, 478]], LEFT = [[760, 478], [757, 430], [748, 310], [735, 226], [721, 122]];
const PANE = [...RIM, ...SIDES, ...SILL, ...LEFT];
const strip = (P, w) => [...P.map(([x, y]) => [x, y - w / 2]), ...P.slice().reverse().map(([x, y]) => [x, y + w / 2])];
const out = outside({ id: 'hudOut', view: 'hud', cam: CAM, art, windows: 'win', sky: S => S.air.scene ? 'land' : S.air.alt > 6000 ? 'land' : 'low',
  glass: [{ poly: PANE, fill: 'rgba(30,58,52,.13)' }, { poly: [[757, 516.5], [1150, 517.5], [1150, 527], [757, 526]], fill: 'rgba(136,186,170,.4)' }, { poly: strip(RIM, 2.6), fill: 'rgba(66,84,78,.9)' }],
  gun: { from: [-3.5, -3], colour: [255, 206, 120] } });

/* ---------------- the words of the HUD ---------------- */
const GREEN = '#8affa9';
const word = (c, s, x, y, o = {}) => { s = String(s); const h = o.h || 11.4, w = h * .58, gap = h * .2, wide = s.length * (w + gap) - gap; return text(c, s, o.align === 'left' ? x : o.align === 'right' ? x - wide : x - wide / 2, y - h / 2, { h, w, gap, width: h > 9.5 ? 1.75 : 1.4 }); };
/* figures with a comma, which takes hardly any room */
function thousands(c, v, x, y, o = {}) {
  const s = String(Math.abs(v)), a = s.length > 3 ? s.slice(0, -3) : '', b = s.slice(-3), adv = 11.4 * .78;
  word(c, b, x, y, { ...o, align: 'right' }); if (!a) return; const X = x - b.length * adv + 1; word(c, a, X - 3, y, { ...o, align: 'right' }); line(c, X - .3, y + 5, X - 1.6, y + 8.4);
}
const comma = n => n >= 1000 ? Math.floor(n / 1000) + ',' + String(n % 1000).padStart(3, '0') : String(n);
const lit = S => S.power && S.sw.hudSym === 'on';
const clock = t => String(Math.floor(t / 60)).padStart(3, '0') + ':' + String(t % 60).padStart(2, '0');
const word3 = n => String(Math.round(n)).padStart(3, '0');
/* the range to him: miles, and hundreds of feet once he is inside one */
const slant = f => f.rng >= 1 ? 'F' + f.rng.toFixed(1).padStart(5, '0') : 'F ' + word3(f.rng * FT / 100);
const P2 = p => p && [r2(p.x), r2(p.y)];
/* the ring round a man the radar has in dogfight: how far on the clock his range is, and where his nose points */
const clocks = (S, f) => ({ clock: Math.min(1, f.rng * FT / 12000), side: Math.round(180 - Math.sign(off180(f.hdg - f.brg) || 1) * aspect(S, f)) });
function launchZone(S) {
  const z = zone(S), f = target(S); if (!z) return null;
  return { scale: z.scale, z: [z.aero, z.turn, z.pit || 0, z.min].map(r1), at: r2(f.rng), close: Math.round(closure(S, f) / 10) * 10, left: countdowns(S) };
}
function hudData(S) {
  if (!lit(S)) return { on: 0 };
  const a = S.air, m = mode(S), gun = gunSight(S), M = marks(S), f = target(S), k = seeker(S), q = round(S), stt = locked(S), G = f && f.gone === null ? glass(S, f) : null, inside = G && Math.abs(G.x) < 8.3 && G.y < 1.8 && G.y > -12;
  const d = { on: 1, m, gun: gun ? 1 : 0, v: Math.round(a.ias), alt: Math.round(a.alt / 10) * 10, hdg: r1(((a.hdg % 360) + 360) % 360), pitch: r2(a.pitch), bank: r1(a.bank), aoa: r2(a.aoa), g: r1(a.g), most: r1(Math.max(a.g, S.w.most)), mach: r2(a.mach),
    arm: S.sw.masterArm === 'arm' ? 'ARM' : S.sw.masterArm === 'sim' && m !== 'ag' ? 'SIM' : S.tm.align.t && !S.tm.align.ok ? 'ALIGN' : '', ra: S.sw.rdrAlt === 'on' ? Math.max(0, Math.round((S.strike ? heightOver(S) : a.alt - a.ground) / 10) * 10) : -1, bull: fromBull(S), stp: steerpoint(S), sub: m === 'dgft' && S.r.sub === '60' && !stt ? 1 : 0 };
  d.t = a.tas > 60 ? Math.min(59999, Math.round(d.stp.nm / a.tas * 3600)) : 0; d.to = r1(d.stp.nm); d.no = S.nav.no || 1; delete d.stp; d.bull = word3(d.bull.brg) + '  ' + word3(d.bull.nm);
  if (S.strike) d.fp = P2(fpm(S));                                           // over the ground, in a dive and with the wings down, the marker is where you really go
  if (m === 'nav' && S.strike) { const q = steerMark(S); if (q) d.mark = { stp: q, tad: tadpole(S) }; }
  if (m === 'ag') { d.bomb = sightData(S); d.rounds = delivery(S); d.soi = S.g.soi === 'hud' ? 1 : 0; d.las = S.sw.laserArm !== 'arm' ? 0 : lasing(S) && Math.floor(S.t * 3) % 2 ? 0 : 1; }
  if (aerial(S) && quiet(S)) d.dumb = 1;
  if (aerial(S)) d.rounds = q ? left(S).length + ' ' + q.group : '';
  if (gun) { d.funnel = funnel(S, S.w.wspan, 600, 3000, 10).map(p => [r2(p.x), r2(p.y), r2(p.half)]); d.lean = r1(-Math.sin(a.bank * RAD) * 26); }
  if (m === 'dgft' && S.r.sub === 'bore' && !S.r.hmcs && !stt) d.bore = 1;
  if (k) d.nine = { at: P2(M.sees), held: M.locked ? 1 : 0, half: k.half, x: q.kind === 'aim9x' ? 1 : 0 };
  if (q && q.group === 'MRM') { d.six = { at: inside ? P2(G) : [0, -6.15] }; const s = steering(S); if (s) d.ring = [s.big, r2(s.x)]; }
  if (G) {
    Object.assign(d, { range: slant(f), dlz: launchZone(S), ...clocks(S, f) });
    if (inside) d.him = P2(M.box || G); else { const l = Math.hypot(G.x, G.y); d.far = [r2(G.x / l), r2(G.y / l), Math.round(l)]; }
  }
  if (M.pipper) { d.pip = P2(M.pipper); const b = batr(S); if (b) d.batr = P2(b); }
  return d;
}
/* a caged seeker's little diamond, or the big one that holds him */
const diamond = (c, x, y, r) => line(c, x, y - r, x + r, y, x, y + r, x - r, y, x, y - r);
/* the launch zone: x is its line, `top` its scale and `foot` no range at all */
function drawZone(c, z, x, top, foot, say, h) {
  const y = r => foot - clamp(r / z.scale, 0, 1) * (foot - top), [aero, turn, pit, min] = z.z, v = y(z.at);
  say(z.scale, x + 5, top - 11);
  if (pit) line(c, x, y(aero), x, y(turn)); else { line(c, x, top, x, y(turn)); line(c, x, y(aero), x + 9, y(aero)); }
  c.strokeRect(x, y(turn), 9, Math.max(1, y(min) - y(turn) - 3)); line(c, x, y(min), x + 9, y(min));
  if (pit) { const a = y(aero); line(c, x + 2, a, x + 9, a - 4, x + 9, a + 4, x + 2, a); ring(c, x, y(pit), 3.6); }
  line(c, x - 8, v - 4.5, x - 1.5, v, x - 8, v + 4.5); say(z.close, x - 11, v, { align: 'right' });
  z.left.forEach((s, i) => say(s, x + 6, foot + 11 + i * h));
}
function drawHud(c, d) {
  const T = (s, x, y, o) => word(c, s, x, y, o), [bx, by] = [CAM.x, CAM.y], deg = CAM.deg;
  c.save(); poly(c, PANE); c.clip(); beam(c, GREEN, 1.75, 0); c.shadowColor = 'rgba(0,44,24,.5)'; c.shadowBlur = 2.5;
  /* the gun cross, always */
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, bx + x * 3.6, by + y * 3.6, bx + x * 12, by + y * 12);
  if (d.dumb) T('NO RAD', bx, by - 20);
  /* speed and height: boxes, and the tapes beside them unless the gun sight wants the room */
  line(c, 779, 291, 810, 291, 818.5, 299.5, 810, 308, 779, 308, 779, 291); T(d.v, 813.5, 299.7, { align: 'right' });
  line(c, 1138.5, 294, 1096, 294, 1087.5, 303, 1096, 312, 1138.5, 312, 1138.5, 294); thousands(c, d.alt, 1136, 303.2);
  T('C', d.gun ? 826 : 836, d.gun ? 300 : 291.5); T(d.g.toFixed(1), 844, 223.5);
  if (!d.gun) {
    line(c, 829, MID - 2.5, 844, MID - 2.5); line(c, 1066, MID, 1083, MID);
    for (let v = Math.ceil((d.v - 74) / 10) * 10; v <= d.v + 74; v += 10) { const y = MID - 2.5 + (d.v - v) * .79, main = v % 50 === 0; if (v < 0) continue; line(c, main ? 820 : 823, y, 829, y); if (main && Math.abs(y - MID) > 14) T(String(v / 10).padStart(2, '0'), 819, y, { align: 'right' }); }
    for (let v = Math.ceil((d.alt - 800) / 100) * 100; v <= d.alt + 800; v += 100) { const y = MID + (d.alt - v) * .078, main = v % 500 === 0; if (v < 0) continue; line(c, 1080, y, main ? 1088.5 : 1086, y); if (main && Math.abs(y - MID) > 14) { T(String(Math.floor(v / 1000)).padStart(2, '0'), 1108, y, { align: 'right' }); line(c, 1110.3, y + 4, 1109, y + 7.4); T(v % 1000 / 100, 1112, y, { align: 'left' }); } }
    /* heading */
    const up = d.bomb && !d.bomb.low ? -212 : 0;                             // with a bomb or rockets the scale stands right under the gun cross, out of the way of what falls
    const half = d.bomb ? 12 : 15; line(c, bx - 1, 357 + up, bx - 1, 371 + up);
    for (let k = Math.ceil((d.hdg - half) / 5) * 5; k <= d.hdg + half; k += 5) { const x = bx - 1 + (k - d.hdg) * 4.9, main = k % 10 === 0; line(c, x, 374 + up, x, (main ? 381 : 378.5) + up); if (main && Math.abs(x - bx) > 24) T(String(((k / 10) % 36 + 36) % 36).padStart(2, '0'), x, 390.5 + up); }
    c.strokeRect(bx - 15, 385.5 + up, 28, 16); T(word3(d.hdg % 360), bx - 1, 393.6 + up);
  }
  /* which way the glass is held: the ladder and the bank scale, or the arc of the gun sight */
  if (d.gun) {
    c.save(); c.translate(bx, 294); c.rotate(-d.bank * RAD); const h = clamp(90 - d.pitch, 12, 168) * RAD, x = 121 * Math.sin(h), y = 121 * Math.cos(h);
    c.beginPath(); c.arc(0, 0, 121, Math.PI / 2 - h, Math.PI / 2 + h); c.stroke(); line(c, x, y, x + 9, y); line(c, -x, y, -x - 9, y); c.restore();
    for (let i = -2; i <= 2; i++) { const x0 = bx + i * 39 + d.lean, y0 = 498, l = Math.hypot(x0 - bx, y0 - by); line(c, x0, y0, x0 - (x0 - bx) / l * 10, y0 - (y0 - by) / l * 10); }
  } else {
    c.save(); c.translate(bx, by); c.rotate(-d.bank * RAD); const x0 = d.fp ? d.fp[0] * deg * Math.cos(d.bank * RAD) + d.fp[1] * deg * Math.sin(d.bank * RAD) : d.aoa * deg * Math.sin(d.bank * RAD) * -1;
    for (let p = d.fp ? -70 : -30; p <= 30; p += 5) {
      const y = (d.pitch - p) * deg; if (Math.abs(y) > 620 && (p || !d.fp)) continue;
      if (!p && d.fp && y < -GHOST * deg) { c.setLineDash([26, 25]); c.lineDashOffset = 13; line(c, x0, -GHOST * deg, x0 - 215, -GHOST * deg); line(c, x0, -GHOST * deg, x0 + 215, -GHOST * deg); c.setLineDash([]); c.lineDashOffset = 0; continue; }
      if (!p) { line(c, x0 - 224, y, x0 - 25, y); line(c, x0 + 25, y, x0 + 224, y); continue; }
      const tip = p > 0 ? 7 : -7, dip = p >= 0 ? 0 : d.fp ? 40 * Math.tan(-p / 2 * RAD) : 4;               // in a dive the lines lean by half of it
      for (const s of [-1, 1]) { if (p < 0) c.setLineDash([8, 4.5]); line(c, x0 + s * 24, y, x0 + s * 64, y + dip); c.setLineDash([]); line(c, x0 + s * 24, y, x0 + s * 24, y + tip); T(Math.abs(p), x0 + s * 60, y + (p > 0 ? 9 : d.fp ? dip - 7 : -5)); }
    }
    c.restore();
    c.save(); c.translate(bx - 2, 385); for (const a of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) { const x = Math.sin(a * RAD), y = Math.cos(a * RAD), r = [10, 20].includes(Math.abs(a)) ? 71 : 68; line(c, x * r, y * r, x * 80, y * 80); }
    c.rotate(clamp(d.bank, -50, 50) * RAD); line(c, 0, 81, 4.6, 90, -4.6, 90, 0, 81); c.restore();
    /* the flight path marker */
    const [x, y] = d.fp ? px({ x: d.fp[0], y: d.fp[1] }) : [bx, by + d.aoa * deg]; ring(c, x, y, 7); line(c, x - 23, y, x - 7, y); line(c, x + 7, y, x + 23, y); line(c, x, y - 7, x, y - 15);
  }
  if (d.arm) T(d.arm, 843, 372.5); if (d.las) T('L', 875, 372.5);
  if (d.soi) for (const a of [0, 60, 120]) { const u = Math.cos(a * RAD) * 3.6, v = Math.sin(a * RAD) * 3.6; line(c, 826 - u, 209 - v, 826 + u, 209 + v); }      // the stick is on the HUD
  if (d.gun) { T(d.m === 'dgft' ? 'DGFT' : 'EEGS', 829, 414); T(d.bull, 829, 429.5); if (!d.range) { T('XXX', 1060, 417); T('000', 1086, 432); } else T(d.range, 1062, 414, { align: 'left' }); }
  else {
    T(d.mach.toFixed(2), 858, 388, { align: 'right' }); T(d.most.toFixed(1), 821, 403.5); T(d.m === 'nav' ? 'NAV' : d.rounds, 812, 418.5, { align: 'left' });
    if (d.ra >= 0) { T('R', 1048, 388, { align: 'left' }); c.strokeRect(1057, 380, 47, 16); thousands(c, d.ra, 1102, 388.2); } T('AL', 1048, 408.5, { align: 'left' }); T('500', 1106, 408.5, { align: 'right' });
    if (d.bomb) { const [a, b, e] = d.bomb.say || []; if (!d.bomb.clean) T(d.bull, 797, 433.5, { align: 'left' }); if (a) T(a, 1048, 423.5, { align: 'left' }); T(b ?? clock(d.t), 1047, 438.5, { align: 'left' }); T(e ?? word3(d.to) + '>' + word3(d.no), 1047, 453.5, { align: 'left' }); }
    else { T(d.range || (d.m === 'nav' ? 'B' + d.to.toFixed(1).padStart(5, '0') : 'XXX'), 1048, 423.5, { align: 'left' }); T(word3(d.t / 60).slice(-3) + ':' + String(d.t % 60).padStart(2, '0'), 1047, 438.5, { align: 'left' }); T(word3(d.to) + '>' + word3(d.no), 1047, 453.5, { align: 'left' }); }
  }
  if (d.bomb || d.mark) drawSight(c, d.bomb || d.mark, { px, deg, say: T });
  /* the funnel, half his wingspan to each side of where the rounds are */
  if (d.funnel) {
    /* square to the way it hangs; when it hardly hangs at all, level with the wings */
    const Q = d.funnel, a = Q[0], b = Q[Q.length - 1], u = b[0] - a[0], v = Math.min(-.9, b[1] - a[1]), l = Math.hypot(u, v), n = [-v / l, u / l];
    for (const s of [-1, 1]) line(c, ...Q.flatMap(([x, y, h]) => px({ x: x + n[0] * h * s, y: y + n[1] * h * s })));
  }
  if (d.sub) line(c, bx, by + 13, bx, 508);                                  // the upright search: a line down from the gun cross
  if (d.bore) { const [x, y] = [bx, by + 3 * deg]; for (const s of [-1, 1]) { line(c, x + s * 5, y, x + s * 31, y); line(c, x, y + s * 5, x, y + s * 43); } }
  const him = d.him && [CAM.x + d.him[0] * deg, CAM.y - d.him[1] * deg], caret = (x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a * RAD); line(c, 0, -r - 2, 4, -r - 9, -4, -r - 9, 0, -r - 2); c.restore(); };
  if (him && d.m === 'dgft') {
    const [x, y] = him, R = 31, a = d.clock * 360; ring(c, x, y, R, 0, Math.max(.1, a)); if (a < 359) { c.setLineDash([4.2, 3.6]); ring(c, x, y, R, a, 360); c.setLineDash([]); }
    const u = Math.sin(a * RAD), v = -Math.cos(a * RAD); line(c, x + u * R, y + v * R, x + u * (R - 9), y + v * (R - 9)); caret(x, y, R, d.side);
  } else if (him) c.strokeRect(him[0] - 20, him[1] - 20, 40, 40);
  if (d.far) { line(c, bx, by, bx + d.far[0] * 78, by - d.far[1] * 78); T(d.far[2], bx - 22, by); }
  if (d.pip) {
    const [x, y] = px({ x: d.pip[0], y: d.pip[1] }), l = Math.hypot(x - bx, y - by) || 1, u = (x - bx) / l, v = (y - by) / l, X = x - u * 10, Y = y - v * 10;
    ring(c, x, y, 3.8); c.beginPath(); c.arc(x, y, .9, 0, 7); c.fill();
    line(c, X - 4, Y, X + 4, Y); line(c, X, Y - 4, X, Y + 4); for (const s of [-1, 1]) line(c, X - v * s * 17, Y + u * s * 17, X - v * s * 34, Y + u * s * 34);
    const Z = [x + u * 50, y + v * 50]; line(c, Z[0] - v * 5, Z[1] + u * 5, Z[0] + v * 5, Z[1] - u * 5);
    if (d.batr) { const b = px({ x: d.batr[0], y: d.batr[1] }); ring(c, ...b, 7); }
  }
  if (d.nine) {
    const [x, y] = px({ x: d.nine.at[0], y: d.nine.at[1] }), hud = x > 700 && x < 1210;
    if (!d.gun) { const at = d.nine.held || d.him ? [bx, by + 3 * deg] : [x, y]; if (hud) { const R = d.nine.half * deg; ring(c, ...at, R); if (d.him) caret(...at, R, d.side); } }
    if (hud) { diamond(c, x, y, d.nine.held ? 14 : 7.5); if (d.nine.x && !d.nine.held) diamond(c, x, y, 4.6); }
  }
  if (d.six) {
    const [x, y] = px({ x: d.six.at[0], y: d.six.at[1] }); diamond(c, x, y, 5.5); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, x + u * 6, y + v * 6, x + u * 11, y + v * 11);
    if (d.ring) { const R = 94 * d.ring[0]; ring(c, bx, MID, R); ring(c, bx + d.ring[1] * deg, MID, 6.4); caret(bx, MID, R, d.side); }
  }
  if (d.dlz) drawZone(c, d.dlz, 1053, 231, 345, T, 15);
  c.restore();
}
/* the marks of A-G in words */
const bombs = S => { const q = sight(S); if (!q || !q.how) return ''; const far = q.slant ? q.slant >= FT ? (q.slant / FT).toFixed(1) + ' nm' : Math.round(q.slant / 100) * 100 + ' ft' : ''; return harm(S) ? S.harm.mode === 'POS' ? 'steering line, ' + (harmReady(S) ? 'the box flashes' : 'the box is steady') : harmReady(S) ? 'the box flashes' : 'the box is steady' : S.mav.eye.lock && maverick(S) ? 'the ring of the missile is on him' : maverick(S) ? q.how === 'BORE' ? 'the cross of the missile' : S.strike.mark ? 'the box on what is marked' : 'the box' : computed(S) ? q.steer ? 'steering line' : 'the box is not on a target yet' : !q.at ? 'no pipper' : q.held ? 'the delay cue is on the line' : 'the pipper is on the ground, ' + far; };
const hud = {
  id: 'hudMain', view: 'hud', kind: 'inst', name: 'HEAD-UP DISPLAY', x: 700, y: 72, w: 512, h: 462,
  data: hudData, draw: (c, d) => { if (d.on) drawHud(c, d); },
  read(S) {
    if (!lit(S)) return 'dark';
    const m = mode(S), f = target(S), a = S.air, k = seeker(S);
    return [`${Math.round(a.ias)} kt, ${comma(Math.round(a.alt / 10) * 10)} ft, heading ${word3(((a.hdg % 360) + 360) % 360)}`, armed(S) ? 'ARM' : '', m === 'nav' ? '' : m === 'ag' ? delivery(S) : m === 'aam' ? S.w.gun ? 'EEGS' : round(S).group : m.toUpperCase(), aerial(S) && quiet(S) ? 'NO RAD' : '', m === 'ag' ? bombs(S) : '',
      f && f.gone === null ? `${S.r.stt ? 'locked' : 'bugged'} at ${f.rng >= 1 ? f.rng.toFixed(1) + ' nm' : Math.round(f.rng * FT / 100) * 100 + ' ft'}` : '', k && k.held ? 'seeker on him' : ''].filter(Boolean).join(', ');
  },
};

/* ---------------- the helmet ----------------
   Its marks hang where he looks. Pages 549 to 552. */
const LEAF = '#58ee72';
/* in DTOS, pages 355 to 357: the box, on the cross while it rides there and then where it was put, and how far that is */
function byEye(S) {
  const h = helmet(S), m = S.strike.mark, p = m || S.g.hs && under(S, h.x, h.y), r = p && range(S, p), at = m ? onGlass(S, m) : S.g.hs ? h : null, nm = r && r.x / FT;
  return { say: r ? word3((r.brg + 360) % 360) + (nm < 9.95 ? ' ' + nm.toFixed(1) : '  ' + Math.round(nm)) : '00 0.0', box: at ? P2(at) : null };
}
const helmetIn = ({ id, box: [x, y, w, h], when }) => ({
  id, view: 'hud', kind: 'inst', name: 'HELMET DISPLAY', x, y, w, h,
  data(S) {
    const h = S.power && when(S) && helmet(S); if (!h) return { on: 0 };
    const a = S.air, m = mode(S), f = target(S), M = marks(S), k = seeker(S), stt = locked(S);
    const d = { on: 1, at: P2(h), v: Math.round(a.ias), alt: Math.round(a.alt / 10) * 10, g: r1(a.g), hdg: Math.round((((a.hdg + h.x) % 360) + 360) % 360), arm: armed(S) ? 'ARM' : '', m: { dgft: 'DGFT', msl: 'MSL', aam: 'AAM', nav: 'NAV', ag: delivery(S) }[m], bull: word3(fromBull(S).brg) + '  ' + word3(fromBull(S).nm), to: word3(steerpoint(S).nm) + '>' + word3(S.nav.no || 1), dumb: aerial(S) && quiet(S) ? 1 : 0, oval: m === 'dgft' && S.r.hmcs ? 1 : 0 };
    if (m === 'ag') d.eyes = byEye(S);
    if (k) d.nine = [...P2(M.sees), M.locked ? 1 : 0];
    if (stt) Object.assign(d, { box: P2(M.box), high: Math.round(f.alt / 1000), dlz: launchZone(S), range: f.rng >= 1 ? 'F' + f.rng.toFixed(1).padStart(5, '0') : 'F' + word3(f.rng * FT / 100) + '.0' });
    return d;
  },
  smooth: {},
  draw(c, d) {
    if (!d.on) return;
    const [x, y] = px({ x: d.at[0], y: d.at[1] }), T = (s, u, v, o) => word(c, s, x + u, y + v, { h: 13.5, ...o }); beam(c, LEAF, 1.75, 0); c.shadowColor = 'rgba(0,36,12,.75)'; c.shadowBlur = 3;
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, x + u * 3, y + v * 3, x + u * 10, y + v * 10);
    if (d.oval) { c.beginPath(); c.ellipse(x, y, 42, 58, 0, 0, 7); c.stroke(); }
    c.strokeRect(x - 198, y - 9.5, 54, 19); T(d.v, -147, 0, { align: 'right' }); c.strokeRect(x + 143, y - 9.5, 66, 19); T(d.alt, 206, 0, { align: 'right' });
    T(d.g.toFixed(1), -114, -25, { align: 'right' }); T(d.arm, -114, 50, { align: 'right' }); T(d.m, -114, 88, { align: 'right' });
    if (d.eyes) { T(d.eyes.say, 114, 132, { align: 'left' }); if (d.eyes.box) { const [u, v] = px({ x: d.eyes.box[0], y: d.eyes.box[1] }); c.strokeRect(u - 8.2, v - 8.2, 16.4, 16.4); c.fillStyle = LEAF; c.fillRect(u - 1, v - 1, 2, 2); } }
    else { T(d.bull, -114, 108, { align: 'right' });
    T(d.range || 'XXX', 114, 93, { align: 'left' }); T(d.to, 114, 132, { align: 'left' }); } if (d.dumb) T('NO RAD', 0, -98);
    for (let k = Math.ceil((d.hdg - 14) / 5) * 5; k <= d.hdg + 14; k += 5) { const u = (k - d.hdg) * 8; line(c, x + u, y + 176, x + u, y + (k % 10 ? 180 : 183)); if (k % 10 === 0 && Math.abs(u) > 42) T(word3(((k % 360) + 360) % 360), u, 193); }
    line(c, x, y + 168, x, y + 176); c.strokeRect(x - 24, y + 184, 48, 24); T(word3(d.hdg), 0, 196, { h: 15 });
    if (d.box) { const [u, v] = px({ x: d.box[0], y: d.box[1] }); c.strokeRect(u - 18, v - 18, 36, 36); word(c, d.high, u, v + 29, { h: 13.5 }); }
    if (d.nine) { const [u, v] = px({ x: d.nine[0], y: d.nine[1] }); diamond(c, u, v, 13); }
    if (d.dlz) drawZone(c, d.dlz, x + 151, y - 158, y - 50, (s, u, v, o) => word(c, s, u, v, { h: 13.5, ...o }), 16);
  },
  read: S => !(S.power && when(S) && helmet(S)) ? 'dark' : mode(S) === 'ag' ? ['DTOS', S.g.hs ? 'the box rides on the cross' : S.strike.mark ? 'the box lies where it was put, ' + byEye(S).say : 'only the cross, nothing is marked'].join(', ') : [mode(S).toUpperCase(), locked(S) ? `locked at ${target(S).rng.toFixed(1)} nm` : S.r.hmcs ? 'the radar looks where you look' : 'looking'].join(', '),
});
const hmd = helmetIn({ id: 'hmd', box: [0, 0, 684, 536], when: S => !S.strike }), hmdR = helmetIn({ id: 'hmdR', box: [1236, 150, 684, 530], when: S => !!S.strike });

/* ---------------- the glass on the panel ---------------- */
const DARK = '#040507';
/* In a drill at the ground a page is read closer than a radar page in the air: the photo comes so near that it is this many pixels high, on a phone as wide as the screen lets it */
const NEAR = S => S.strike ? 380 : 0;
const pages = [
  mfd({ id: 'hudMfdL', view: 'hud', name: 'LEFT MFD', side: 'l', corners: [[501, 779], [710, 779], [501, 988.5]], round: 34, big: 1.3, ground: DARK, near: NEAR }),
  mfd({ id: 'hudMfdR', view: 'hud', name: 'RIGHT MFD', side: 'r', corners: [[1197, 786], [1409, 786], [1197, 994.5]], round: 34, big: 1.3, ground: DARK, near: NEAR }),
  ded({ id: 'hudDed', view: 'hud', name: 'DATA ENTRY DISPLAY', corners: [[1208, 561], [1409, 561], [1206, 634]], bare: true, near: S => S.g.typed ? 110 : 0 }),
];

/* ---------------- the warning scope ----------------
   You are in the middle and what is ahead is up. A hat is an aircraft, the diamond the worst of them; a square is a lock, and a circle
   that blinks is a missile he is guiding. Page 578. */
const SCOPE = [672.5, 649.5], LIME = '#3bf05a';
const rwr = { id: 'hudRwr', view: 'hud', kind: 'inst', name: 'THREAT WARNING', x: 498, y: 590, w: 228, h: 126, near: S => S.strike ? 220 : 0,
  data: S => ({ on: listening(S) ? 1 : 0, them: threats(S).map(t => ({ id: t.id, az: Math.round(t.az), r: Math.round((t.ground ? .45 + Math.min(60, t.rng) / 250 : clamp(.42 + t.rng / 55, .5, .95)) * 41), ...(t.ground ? { ground: 1 } : {}), lock: t.lock ? 1 : 0, launch: t.launch ? 1 + Math.floor(S.t * 4) % 2 : 0 })) }),
  draw(c, d) {
    if (!d.on) return;
    const [x, y] = SCOPE; beam(c, LIME, 1.5, 0); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, x + u * 7, y + v * 7, x + u * 13, y + v * 13);
    text(c, 'OPEN', 540.5, 670.5, { h: 7, w: 4, gap: 1.4, width: 1.2 });
    d.them.forEach((t, i) => {
      const u = x + Math.sin(t.az * RAD) * t.r, v = y - Math.cos(t.az * RAD) * t.r, k = d.them.length > 1 ? .8 : 1; c.save(); c.translate(u, v); c.scale(k, k); beam(c, LIME, 1.4, 0);
      text(c, t.id, -5.6, -3.4, { h: 8, w: 4.6, gap: 1.8, width: 1.35 }); if (!t.ground) line(c, -5.5, -5.4, 0, -8.6, 5.5, -5.4); if (!i) diamond(c, 0, 0, 15.5); if (t.lock) c.strokeRect(-9, -9.6, 18, 18); if (t.launch === 2) ring(c, 0, 0, 12.6); c.restore();
    });
    if (d.them.some(t => t.launch)) { c.save(); c.fillStyle = 'rgba(255,50,30,.16)'; c.fillRect(501, 652, 32, 27); beam(c, '#ff5a40', 1.15, 0); for (const [s, h] of [['MISSILE', 657], ['LAUNCH', 671]]) text(c, s, 517, h, { h: 6, w: 2.9, gap: 1.15, width: 1.05, align: 'center' }); c.restore(); }
  },
  read: S => !listening(S) ? 'off' : threats(S).map(t => `${t.id} at ${(Math.round(t.az / 30) + 11 + 12) % 12 + 1} o'clock${t.launch ? ', MISSILE LAUNCH' : t.lock ? ', locked on you' : ', searching'}`).join(', ') || 'nobody',
};

/* ---------------- pictures only: the dials ---------------- */
const deco = g => ({ view: 'hud', kind: 'inst', deco: true, ...g });
const hand = (c, [x, y], deg, r0, r, w, colour) => { c.save(); c.translate(x, y); c.rotate(deg * RAD); c.fillStyle = 'rgba(0,0,0,.35)'; poly(c, [[-w, -r0 + 1.5], [-w * .5, -r + 2], [w * .5 + 1.6, -r + 2], [w + 1.6, -r0 + 1.5]]); c.fill(); c.fillStyle = colour; poly(c, [[-w, -r0], [-w, -r * .8], [0, -r], [w, -r * .8], [w, -r0]]); c.fill(); c.restore(); };
const GREY = '#a9b0ab', DULL = '#7f8b98';
const KT = [[0, 2], [80, 16], [90, 27], [100, 35], [150, 90], [200, 137], [300, 191], [400, 231], [500, 262], [600, 290], [700, 314.6], [800, 336]];
const asi = deco({ id: 'hudAsi', x: 778, y: 924, w: 156, h: 156, data: S => ({ a: r1(angleOf(KT, S.air.ias)), m: r2(S.air.mach) }), smooth: { a: 5 },
  draw(c, d) { hand(c, [856, 1003], d.a, 14, 62, 2.7, GREY); hand(c, [856, 1003], d.a + 180, 0, 13, 2.7, GREY); beam(c, '#7d8582', 1, 0); if (d.m > .3) word(c, d.m.toFixed(1), 856 + Math.sin(d.a * RAD) * -26, 1003 + Math.cos(d.a * RAD) * 26, { h: 9 }); } });
const alt = deco({ id: 'hudAlt', x: 966, y: 926, w: 156, h: 154, data: S => ({ h: Math.round(Math.max(0, S.air.alt) / 10) * 10 }), smooth: { h: 5 },
  draw(c, d) { beam(c, GREY, 1.7, 0); const D = (v, x) => word(c, v, x, 1005.6, { h: 13 }); if (d.h >= 1e4) D(Math.floor(d.h / 1e4), 1000); D(Math.floor(d.h / 1e3) % 10, 1013); const n = d.h / 100 % 10, k = n % 1; c.save(); c.beginPath(); c.rect(1020, 985, 14, 42); c.clip(); for (let i = -2; i <= 2; i++) word(c, (Math.floor(n) + i + 10) % 10, 1027.4, 1005.6 - (i - k) * 16, { h: 13 }); c.restore(); word(c, '00', 1052, 1005.6, { h: 13 }); hand(c, [1044, 1003], d.h % 1000 * .36, 4, 66, 2.6, DULL); } });
const flow = deco({ id: 'hudFf', x: 1346, y: 688, w: 64, h: 34, data: S => ({ f: S.gen ? Math.round(E(S).ff / 100) : 0 }), draw(c, d) { beam(c, '#8c9296', 1.6, 0); const s = String(d.f * 100).padStart(5, '0'); word(c, d.f ? s.replace(/^0/, ' ') : '00000', 1378, 705.6, { h: 13 }); } });
const sai = deco({ id: 'hudSai', x: 1218, y: 655, w: 70, h: 52, data: S => S.sw.saiCage === 'caged' || !S.power ? { b: 0, p: 0, off: 1 } : { b: r1(S.air.bank), p: r1(clamp(S.air.pitch, -28, 28)), off: 0 }, smooth: { b: 6, p: 6 },
  draw(c, d) {
    c.save(); c.beginPath(); c.roundRect(1221, 657, 64, 47, 5); c.clip(); c.translate(1253, 681); c.rotate(-d.b * RAD); const y = d.p * 1.05;
    c.fillStyle = '#45606f'; c.fillRect(-60, y - 90, 120, 90); c.fillStyle = '#17181a'; c.fillRect(-60, y, 120, 90); c.strokeStyle = 'rgba(200,210,214,.75)'; c.lineWidth = 1; line(c, -50, y, 50, y); c.strokeStyle = 'rgba(20,30,36,.6)'; line(c, -14, y - 11, 14, y - 11); c.strokeStyle = 'rgba(180,184,186,.4)'; line(c, -18, y + 11, 18, y + 11); c.restore();
    const s = c.createLinearGradient(0, 657, 0, 704); s.addColorStop(0, 'rgba(8,10,12,.55)'); s.addColorStop(.35, 'rgba(8,10,12,0)'); s.addColorStop(.7, 'rgba(8,10,12,0)'); s.addColorStop(1, 'rgba(8,10,12,.6)'); c.fillStyle = s; c.fillRect(1221, 657, 64, 47);
    c.strokeStyle = '#b9bfbd'; c.lineWidth = 1.4; line(c, 1240, 681, 1247, 681, 1250, 684, 1253, 681, 1256, 684, 1259, 681, 1266, 681); if (d.off) { c.fillStyle = '#b8452f'; c.fillRect(1268, 662, 14, 9); }
  } });
const OIL = [[0, 110.9], [20, 171.5], [40, 241.6], [60, 301.3], [80, 362.3], [100, 428.8]], NOZ = [[0, 63], [60, 201.8], [80, 248.6], [100, 291]], RPM = [[0, -10], [20, 26], [40, 66], [60, 109], [70, 135], [80, 180], [90, 223], [100, 276.5], [110, 320]];
const nozzle = S => { const n = E(S).n2; return !S.gen ? 0 : E(S).ab ? 65 : n < 70 ? 85 : n < 92 ? 85 - (n - 70) * 3.5 : 8; };
const engine = deco({ id: 'hudEng', x: 1478, y: 766, w: 124, h: 292, data: S => ({ o: r1(angleOf(OIL, S.power ? E(S).oil : 0)), n: r1(angleOf(NOZ, nozzle(S))), r: r1(angleOf(RPM, E(S).n2)) }), smooth: { o: 4, n: 3, r: 5 },
  draw(c, d) { hand(c, [1509, 797], d.o, 7, 23, 1.8, GREY); hand(c, [1528, 885], d.n, 6, 33, 2, GREY); hand(c, [1545, 995], d.r, 9, 43, 2.7, GREY); } });
const aoa = deco({ id: 'hudAoa', x: 632, y: 432, w: 36, h: 86, data: S => { const a = S.air.aoa, on = S.gen && S.gear > .5; return { slow: on && a > 13.5 ? 1 : 0, good: on && a > 10.4 && a < 14.6 ? 1 : 0, fast: on && a < 11.6 ? 1 : 0 }; },
  draw(c, d) { c.lineCap = 'round'; for (const [w, g, a, r] of [[5.5, 'rgba(120,255,170,.25)', 'rgba(255,176,60,.25)', 'rgba(255,80,50,.25)'], [2.4, '#a8ffcb', '#ffc766', '#ff8a6a']]) { c.lineWidth = w; if (d.slow) { c.strokeStyle = r; line(c, 643, 442, 647, 458); line(c, 655, 442, 651, 458); } if (d.good) { c.strokeStyle = g; ring(c, 649, 474, 7); } if (d.fast) { c.strokeStyle = a; line(c, 642, 508, 646.5, 493); line(c, 656, 508, 651.5, 493); } } } });

/* where a bomb comes down, for as long as there is something to see: over the canopy on the left */
const FAR = S => ({ cbu87: [2300, 800], cbu105: [1300, 430], gbu38: [1250, 380], agm154: [1000, 330] })[S.stores.sel] || (S.strike.land === 'coast' ? [1700, 420] : [900, 210]);      // a carpet, two vehicles, a ship, one truck
/* a HARM is seen leaving over the nose first, and only then from outside */
const leaving = S => S.strike.falling.some(f => f.kind === 'agm88' && f.over === null) && !wentOff(S);
const hit = spotter({ id: 'hudHit', view: 'hud', box: [24, 40, 640, 372], when: S => (!diving(S) || computed(S)) && !toDo(S) && !leaving(S), far: S => FAR(S)[0], up: S => FAR(S)[1] });

export const gauges = [out, hud, hmd, hmdR, hit, ...pages, rwr, asi, alt, flow, sai, engine, aoa];
