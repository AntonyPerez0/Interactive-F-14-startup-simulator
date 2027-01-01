/* ============================================================
   F/A-18C HORNET · LOOKING OUT
   What is outside, the head-up display over it, and round it whatever of the front panel shows in
   this picture and moves: the two DDIs are in ddi.js, the warning lights in ifei-warn.js, and the rest
   is here, drawn by the same code as on the front photo.

   Everything is in pixels of the photo. CAM is where the nose points, which the Hornet calls the
   waterline; the gun points BORE degrees above it, and there is its cross. Measured on the photo
   before its symbols were taken off: the ladder is 137, 130 and 125 pixels for five degrees from the
   top down, the speed and height boxes stand at 142.8 (BOXES), and the waterline a third of a degree
   above them, by the angle of attack the same picture gives. The gun cross is 64.7 above the boxes
   at this scale on pages 577 and 579 alike.
   ============================================================ */
import { art } from './hud.art.js';
import { CONTENT } from './ddi.js';
import { gauges as ifei } from './ifei.js';
import { gauges as dials } from './dials.js';
import { onLine } from '../pushbuttons.js';
import { hudMarks, offHim } from '../strike.js';
import { seenFrom } from '../gps.js';
import { drawBombsight } from './bombsight.js';
import { spotter } from '../../kit/spotter.js';
import { outside } from '../../kit/outside.js';
import { text, line, beam, ring } from '../../../core/glyphs.js';
import { funnel, bullet, timeTo, glass, closure, off180 } from '../../kit/fight.js';
import { BORE, CIRCLE, sel, gunUp, rounds, left, locked, tracks, target, second, alive, seeker, marks, onGlass, zone, clockOf, steering, shoot, countdown, weaponWords, helmet, threats } from '../combat.js';

export { BORE };
export const CAM = { x: 902, y: 133, deg: 26.4 }, BOXES = 142.8;
const RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10 || 0, r2 = v => Math.round(v * 100) / 100 || 0, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* a place on the glass, in degrees right and up of the nose, in pixels */
export const px = p => [CAM.x + p.x * CAM.deg, CAM.y - p.y * CAM.deg];
const poly = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };

/* ---------------- outside, and the two panes of the HUD's glass ---------------- */
export const PANE = [[733, 0], [1063, 0], [1136, 80], [1118, 100], [1098, 215], [1068, 400], [1068, 456], [1009, 482], [797, 482], [737, 455], [735, 400], [700, 215], [680, 100], [666, 80]];
/* and the glass itself, on under the posts */
const TINT = [[733, 0], [1063, 0], [1137, 80], [1128, 110], [1112, 215], [1084, 400], [1084, 462], [1009, 483], [797, 483], [722, 462], [722, 400], [688, 215], [668, 100], [666, 80]];
const edge = (x0, y0, x1, y1, w = 1.3) => { const l = Math.hypot(x1 - x0, y1 - y0), u = (y1 - y0) / l * w, v = -(x1 - x0) / l * w; return [[x0 + u, y0 + v], [x1 + u, y1 + v], [x1 - u, y1 - v], [x0 - u, y0 - v]]; };
const EDGES = [[704, -2, 648, 74], [734, -2, 667, 79], [1062, -2, 1135, 81], [1091, -2, 1153, 82], [736, 454, 797, 483], [1069, 455, 1009, 483]];
/* over the water at the ship and low down, over land otherwise; a fight is over land (S.air.scene, as in the other jets) */
const sky = S => S.air.scene ? 'land' : S.air.ground > 0 || (S.air.ias > 60 && S.air.alt < 5000) ? 'sea' : S.air.alt > 5000 ? 'land' : 'low';
const out = outside({ id: 'hudOut', view: 'hud', cam: CAM, art, windows: 'win', sky,
  glass: [{ poly: TINT, fill: 'rgba(46,44,96,.17)' }, ...[[[704, 0], [733, 0], [666, 80], [648, 74]], [[1063, 0], [1091, 0], [1153, 82], [1136, 80]]].map(p => ({ poly: p, fill: 'rgba(70,120,116,.13)' })),
    ...EDGES.map(e => ({ poly: edge(...e), fill: 'rgba(66,92,80,.85)' }))],
  gun: { from: [0, -3], colour: [255, 206, 120] } });

/* ---------------- the HUD ---------------- */
export const GREEN = '#7dffb0';
/* words and figures by the middle of their height */
export const word = (c, s, x, y, { h = 13.2, w = h * .58, gap = h * .22, align = 'center', width = 1.6 } = {}) => {
  s = String(s); const wide = s.length * (w + gap) - gap;
  text(c, s, align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2, y - h / 2, { h, w, gap, width }); return wide;
};
export const hudLit = S => onLine(S) && S.sw.hudBright === 'on';

/* The velocity vector, degrees below the nose: where the path is in the world's terms, seen in a bank.
   A hand on the stick moves the nose and the path with it. */
function path(S) {
  const a = S.air, lean = a.lean ? a.lean.pitch : 0, gamma = a.ias > 60 ? Math.atan2(a.vs, Math.max(a.tas, 60) * 101.3) / RAD : 0;
  return clamp((gamma + lean - a.pitch) / Math.max(.3, Math.cos(a.bank * RAD)), -11.5, 3);
}
/* In a drill at the ground the marks, and the velocity vector they hang on, are where the ground is drawn: path() is some degrees out in a steep dive */
const onGround = S => { const ag = hudMarks(S); return ag ? { ag, vv: ag.fpm[1] } : {}; };
/* What every master mode shows. The weapons add theirs to it. */
export function hudData(S) {
  if (!hudLit(S)) return { on: 0 };
  const n = CONTENT.hud(S), sw = S.sw, rej = { rej1: 1, rej2: 2 }[sw.hudSymRej] || 0;
  return { on: 1, m: sw.masterModeAA === 'aa' ? 'aa' : sw.masterModeAG === 'ag' ? 'ag' : 'nav', rej, dim: sw.hudDayNight === 'night' ? 1 : 0,
    hdg: n.hdg, pitch: r2(S.air.pitch), bank: r1(S.air.bank), vv: r2(path(S)), ias: n.ias, alt: n.alt, vs: n.vs, from: n.from, alpha: n.alpha, aoa: r2(n.trueAoa), mach: n.mach, g: n.g, gear: n.gear, nws: n.nws, ...(S.cm.hud ? { rwr: threats(S).map(e => [e.s, e.rel, e.ring, e.lock ? 1 : 0]) } : {}), ...(sel(S) ? { arms: weapons(S) } : {}), ...(S.strike ? onGround(S) : {}) };
}
/* Heights over 1,000 ft: the thousands are the bigger figures. */
function height(c, v, right, y) {
  const s = String(v), big = s.length > 3 ? s.slice(0, -3) : '', wide = word(c, big ? s.slice(-3) : s, right, y + .6, { h: 14.4, align: 'right' });
  if (big) word(c, big, right - wide - 3.4, y, { h: 16.4, align: 'right' });
}
/* The rungs hang on the velocity vector and bend towards the horizon at half their own angle; below it they are dashed. */
function ladder(c, d) {
  const b = d.bank * RAD, mid = d.vv * Math.sin(b), k = CAM.deg;
  /* a rung that would run through the heading scale is left out, or neither can be read, as on the HUD page */
  const top = d.rej > 1 ? -99 : d.m === 'nav' ? 58 - CAM.y : 20 - CAM.y;
  const clear = y => ![-88, -69, -49, -29, 29, 49, 69, 88].some(r => { const u = mid * k + r, X = u * Math.cos(b) + y * Math.sin(b), Y = y * Math.cos(b) - u * Math.sin(b); return Math.abs(X) < 134 && Y > top - 8 && Y < top + 34; });
  c.save(); c.translate(CAM.x, CAM.y); c.rotate(-b); c.translate(mid * k, 0);
  for (let a = Math.ceil((d.pitch - 24) / 5) * 5; a <= d.pitch + 24; a += 5) {
    if (Math.abs(a) > 90) continue;
    const y = (d.pitch - a) * k, n = Math.abs(a), way = Math.sign(a);
    if (a && !clear(y)) continue;
    for (const s of [-1, 1]) {
      if (!a) { line(c, s * 30, y, s * (d.gear ? 190 : 97), y); if (!d.gear) line(c, s * 97, y, s * 97, y + 20); continue; }
      const at = r => [s * r, y - way * Math.tan(Math.min(45, n / 2) * RAD) * (r - 29)], [ox, oy] = at(69);
      if (a > 0) line(c, ...at(29), ox, oy); else for (let r = 29; r < 66; r += 8.4) line(c, ...at(r), ...at(Math.min(69, r + 5)));
      line(c, ox, oy, ox, oy + way * 12); word(c, n, s * (n > 9 ? 87 : 81), oy + way * 4);
    }
  }
  c.restore();
}

/* ---------------- the weapons ----------------
   Everything in degrees right and up of the waterline (combat.js). Sizes and places are measured on the guide's pictures, pages 577 to 597,
   and there from the gun cross, which is BORE higher. */
const FT = 6076.12, P2 = p => [r2(p.x), r2(p.y)];
function weapons(S) {
  const k = sel(S), gun = gunUp(S), f = target(S), M = marks(S), trk = tracks(S), stt = locked(S), R = S.r, c = seeker(S);
  const d = { k, line: weaponWords(S), peak: Math.max(S.air.g, S.w.peak).toFixed(1), acm: !stt && R.acm || '' };
  if (gun) d.rounds = rounds(S) || 'XXX';
  if (k === 'S' && S.w.mode === 'LOFT') d.loft = 1;
  if (gun && !stt) { d.funnel = funnel(S, 40.5, 500, 3000, 14).map(p => [r2(p.x), r2(p.y), r2(p.half)]); d.dots = [1000, 2000].map(r => P2(bullet(S, timeTo(r)))); }
  if (c) d.nine = [...P2(M.sees), c.r];
  if (!trk) { if (k === 'S' || k === 'C') d.open = left(S) ? 1 : 0; return d; }
  const G = glass(S, f), in_ = !!M.box;
  /* the box stops at the edge of the glass, and a line points on to where he is */
  let at = G; if (!in_) { let s = 1; while (s > .02 && !onGlass({ x: G.x * s, y: G.y * s })) s -= .02; at = { x: G.x * s, y: G.y * s }; const l = Math.hypot(G.x, G.y); d.way = [r2(G.x / l), r2(G.y / l), Math.round(l)]; }
  Object.assign(d, { box: P2(at), vc: Math.round(closure(S, f) / 10) * 10, rng: gun ? Math.round(f.rng * FT / 100) * 100 + ' FT' : f.rng.toFixed(1) + 'RNG', shoot: shoot(S) ? 1 : 0, time: countdown(S), ...(k === 'S' || k === 'C' ? { rdr: 1 } : {}) });
  const b = second(S); if (R.dt2 >= 0 && alive(b)) { const g = glass(S, b); if (onGlass(g)) d.two = P2(g); }
  if (M.pipper) { d.pip = P2(M.pipper); d.arc = r1(Math.min(360, f.rng * FT * .03)); d.lean = r1(clamp(S.air.bank, -21, 21)); }
  const z = !gun && zone(S), s = steering(S);
  if (z) { d.nird = [clockOf(z, f.rng), clockOf(z, z.ne), clockOf(z, z.aero)].map(v => r1(Math.min(v, 352))); d.dot = P2(s); d.side = Math.round(off180(f.hdg - f.brg)); }
  return d;
}
/* dashes round a circle: `n` of them, `on` the drawn part, the first one starting at `from` degrees */
const dashed = (c, x, y, r, n, on, from = 0) => { for (let i = 0; i < n; i++) ring(c, x, y, r, from + i * 360 / n, from + (i + on) * 360 / n); };
const arrow = (c, x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0); line(c, x0, y0, x1, y1); line(c, x1 - Math.cos(a - .3) * 9, y1 - Math.sin(a - .3) * 9, x1, y1, x1 - Math.cos(a + .3) * 9, y1 - Math.sin(a + .3) * 9); };
/* and in words */
const said = d => [d.k === 'G' ? `GUN ${d.rounds}` : d.line, d.box ? `target at ${d.rng.replace('RNG', ' nm').replace('FT', 'ft')}` : { gacq: 'big dashed circle', bst: 'small dashed circle' }[d.acm] || '', d.shoot ? 'SHOOT' : ''].filter(Boolean);
function drawArms(c, d) {
  const k = CAM.deg, X = CAM.x, Y = CAM.y, at = p => px({ x: p[0], y: p[1] }), T = (s, x, y, o) => word(c, s, X + x * k, Y - (y + BORE) * k, { h: 14, ...o });
  T(d.peak, -4.32, -9.25, { align: 'right', h: 13.2 });
  T(d.line, 0, -10.15, { h: 16.4 }); if (d.rounds) T(d.rounds, 0, -10.9, { h: 16.4 });
  const [bx, by] = px({ x: 0, y: BORE });
  if (d.k === 'G') { line(c, bx - 8.2, by, bx + 8.2, by); line(c, bx, by - 8.2, bx, by + 8.2); }
  if (d.funnel) {
    /* half his wingspan to each side, level with your own wings however you turn (page 577) */
    for (const s of [-1, 1]) line(c, ...d.funnel.flatMap(([x, y, h]) => px({ x: x + h * s, y })));
    for (const p of d.dots) { const [x, y] = at(p); c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill(); }
  }
  if (d.acm === 'gacq') dashed(c, X, Y + 4 * k, 10.05 * k, 32, .5, 3);
  if (d.acm === 'bst') dashed(c, X, Y, 1.68 * k, 45, .55);
  if (d.acm === 'vacq') { c.save(); c.setLineDash([9, 7]); line(c, X - 3 * k, 0, X - 3 * k, Y + 13 * k); line(c, X + 3 * k, 0, X + 3 * k, Y + 13 * k); c.restore(); }
  if (d.acm === 'wacq' || d.acm === 'hacq') T(d.acm, 4, -7.8);
  if (d.open) { if (d.k === 'S') ring(c, X, Y, 6.1 * k); else { dashed(c, X, Y, 7.6 * k, 12, 2 / 3); T('VISUAL', 0, -10.9, { h: 16.4 }); } }
  if (d.loft) T('LOFT', 0, -10.9, { h: 16.4 });
  if (d.nine) ring(c, X + d.nine[0] * k, Y - d.nine[1] * k, d.nine[2] * k);
  if (d.two) { const [x, y] = at(d.two), r = .5 * k; line(c, x - r, y - r, x + r, y + r); line(c, x - r, y + r, x + r, y - r); }
  if (!d.box) return;
  T(d.vc + 'V', 4.87, -5.12, { align: 'right' }); T('C', 5, -5.35, { h: 10.5 }); T(d.rng, d.k === 'G' ? 4.85 : 5.2, -5.97, { align: 'right' });
  if (d.rdr) T('RDR', 5.3, -4.72, { align: 'left' });
  if (d.time) { const n = d.time.match(/^\d+/)[0]; T(n, 4, -8.3, { align: 'right' }); T(d.time.slice(n.length), 4.12, -8.3, { align: 'left' }); }
  const [x, y] = at(d.box), r = 1.03 * k, say = (u, v) => word(c, 'SHOOT', u, v, { h: 14, w: 9.2, gap: 2.7, width: 1.8 });
  line(c, x, y - r, x + r, y, x, y + r, x - r, y, x, y - r);
  if (d.way) { const [u, v] = d.k === 'G' ? [bx, by] : [X, Y]; arrow(c, u, v, u + d.way[0] * 2.3 * k, v - d.way[1] * 2.3 * k); if (d.k !== 'G') word(c, d.way[2], X + 4, Y + 10.6); }
  if (d.pip) {
    const [u, v] = at(d.pip), q = 1.46 * k, a = d.arc * RAD, on = (g, r0, r1) => line(c, u + Math.sin(g) * r0, v - Math.cos(g) * r0, u + Math.sin(g) * r1, v - Math.cos(g) * r1);
    ring(c, u, v, q); c.save(); c.lineWidth = 3.4; ring(c, u, v, q, 0, Math.max(.1, d.arc)); c.restore();
    on(a, q, q - .5 * k); on(140 * RAD, q, q + .49 * k);
    c.beginPath(); c.arc(u, v, 1.9, 0, 7); c.fill();
    c.save(); c.translate(u + 4, v + 2.6); c.rotate(-d.lean * RAD); line(c, -1.6, -1.6, 1.6, 1.6); line(c, -1.6, 1.6, 1.6, -1.6); for (const s of [-1, 1]) line(c, s * .36 * k, 0, s * .87 * k, 0); line(c, 0, .68 * k, 0, .84 * k); c.restore();
    if (d.shoot) say(u, v - 1.73 * k);
  } else if (d.shoot) say(x, y - 1.44 * k);
  if (d.nird) { nird(c, d, X, Y); const [u, v] = at(d.dot); c.beginPath(); c.arc(u, v, .14 * k, 0, 7); c.fill(); }
}
/* the circle that is a range scale, with his aspect outside it */
function nird(c, d, X, Y) {
    const k = CAM.deg, q = CIRCLE * k, [far, ne, aero] = d.nird, tip = (a, r) => [X + Math.sin(a * RAD) * r, Y - Math.cos(a * RAD) * r];
    const hat = a => { const [u, v] = tip(a, q); c.save(); c.translate(u, v); c.rotate(a * RAD); line(c, 0, 0, 4, -7.1, -4, -7.1, 0, 0); c.restore(); };
    ring(c, X, Y, q); line(c, ...tip(0, q), ...tip(0, q - .17 * k)); c.save(); c.lineWidth = 3.4; ring(c, X, Y, q, 0, Math.max(.1, far)); c.restore(); line(c, ...tip(far, q), ...tip(far, q - .22 * k));
    hat(75); hat(180); if (ne > 78 && ne < 177) hat(ne);
    { const [u, v] = tip(aero, q + 5.5), e = 5.5; line(c, u, v - e, u + e, v, u, v + e, u - e, v, u, v - e); }
    arrow(c, ...tip(d.side, q), ...tip(d.side, q + .75 * k));
}
/* The warning receiver on the HUD, with HUD boxed on the EW page: stems round a clock, your nose at 12 (page 608). Short: he searches. Long and
   dashed: he tracks you. Long and whole: a missile. */
function drawRwr(c, l) {
  const k = CAM.deg, X = CAM.x, Y = CAM.y + 3.9 * k, on = (a, r) => [X + Math.sin(a) * r * k, Y - Math.cos(a) * r * k];
  for (const [s, rel, ring_, lock] of l) {
    const a = rel * RAD, far = ring_ === 'non-lethal';
    if (ring_ === 'lethal') for (let r = 2.55; r < 5.6; r += .54) line(c, ...on(a, r), ...on(a, Math.min(5.7, r + .36))); else line(c, ...on(a, far ? 4.1 : 2.55), ...on(a, 5.7));
    const [x, y] = on(a, 6.25); word(c, s, x, y, { h: 14 }); if (lock) { c.beginPath(); c.arc(x, y + 3, 11.5, .25, Math.PI - .25); c.stroke(); }
  }
}
/* alpha is a fish */
const fish = (c, x, y) => { c.beginPath(); c.moveTo(x + 11.9, y - 5.6); c.bezierCurveTo(x + 2.4, y - 4.2, x - .6, y + 5.4, x - 6.6, y + 5.4); c.bezierCurveTo(x - 12, y + 5.4, x - 12, y - 5.4, x - 6.6, y - 5.4); c.bezierCurveTo(x - .6, y - 5.4, x + 2.4, y + 3.8, x + 11.9, y + 5.6); c.stroke(); };
/* c is clipped to the glass already, and in the HUD's ink */
export function drawHud(c, d) {
  const nav = d.m === 'nav', up = nav ? 0 : 37.7, X = CAM.x;
  ladder(c, d);
  const y = CAM.y - d.vv * CAM.deg;
  ring(c, X, y, 8.3); line(c, X - 8.3, y, X - 28.5, y); line(c, X + 8.3, y, X + 28.5, y); line(c, X, y - 8.3, X, y - 23);
  if (d.gear) {
    line(c, X - 20, CAM.y - 1, X - 11, CAM.y - 1, X - 6, CAM.y + 10, X, CAM.y + 1, X + 6, CAM.y + 10, X + 11, CAM.y - 1, X + 20, CAM.y - 1);
    const e = clamp(y + (d.aoa - 8.1) * 11.4, 20, 440);                       // on speed with its middle on the velocity vector
    line(c, X - 25, e - 28, X - 35, e - 28, X - 35, e + 28, X - 25, e + 28); line(c, X - 35, e, X - 28, e);
  }
  if (d.rej < 2) {
    for (let h = Math.ceil((d.hdg - 16) / 5) * 5; h <= d.hdg + 16; h += 5) {
      const x = X + (h - d.hdg) * 8.75, big = h % 10 === 0;
      if (big) word(c, String(((h % 360) + 360) % 360).padStart(3, '0'), x, 65.7 - up);
      line(c, x, (big ? 76.5 : 79.5) - up, x, 84 - up);
    }
    line(c, X - 6.4, 95 - up, X, 84 - up, X + 6.4, 95 - up);
  }
  c.lineWidth = 1.5;
  if (!d.rej) { c.strokeRect(722.6, BOXES - 11, 60.5, 22); c.strokeRect(1008.6, BOXES - 11, 72.6, 22); }
  c.lineWidth = 1.75;
  word(c, d.ias, 780.4, BOXES, { h: 16.2, align: 'right' }); height(c, d.alt, 1075.6, BOXES);
  if (d.from.trim()) word(c, d.from, 1086, BOXES, { align: 'left' });
  if (nav) word(c, d.vs, 1075.6, 114.8, { align: 'right' });
  fish(c, 723.6, 234.2);
  word(c, d.alpha, 788, 234.4, { align: 'right' });
  if (!d.gear && !d.rej) { word(c, 'M', 735.4, 263); word(c, d.mach, 758, 263, { align: 'left' }); word(c, 'G', 735.4, 291.6); word(c, d.g, 788, 291.6, { align: 'right' }); }
  if (d.nws) word(c, 'NWS', 1041, 265);
  if (nav && !d.rej) {
    const at = (a, r) => [X - Math.sin(a * RAD) * r, 141 + Math.cos(a * RAD) * r], R = 275.5;
    for (const a of [-45, -30, -15, -5, 0, 5, 15, 30, 45]) line(c, ...at(a, R), ...at(a, R + (a ? Math.abs(a) > 5 ? 8.4 : 5.4 : 10)));
    const b = -clamp(d.bank, -47, 47), [x, v] = at(-b, R);                      // the pointer goes to the left in a left bank
    c.save(); c.translate(x, v); c.rotate(-b * RAD * -1); line(c, 0, 0, -4.6, -8.4, 4.6, -8.4, 0, 0); c.restore();
  }
}
const hud = { id: 'hudSym', view: 'hud', kind: 'inst', name: 'HUD', x: 664, y: 0, w: 474, h: 484, data: hudData,
  draw(c, d) {
    if (!d.on) return;
    c.save(); poly(c, PANE); c.clip(); beam(c, GREEN, 1.75, 0); c.shadowColor = 'rgba(0,40,20,.5)'; c.shadowBlur = 2.5; if (d.dim) c.globalAlpha = .7;
    drawHud(c, d); if (d.ag) { c.lineWidth = 1.75; drawBombsight(c, d.ag, { X: CAM.x, Y: CAM.y, deg: CAM.deg, word, right: 1008, top: BOXES + 58 }); } if (d.rwr) { c.lineWidth = 1.75; drawRwr(c, d.rwr); } if (d.arms) { c.lineWidth = 1.75; drawArms(c, d.arms); } c.restore();
  },
  read(S) {
    if (!hudLit(S)) return 'dark';
    const d = hudData(S);
    return [{ nav: 'NAV', aa: 'A/A', ag: 'A/G' }[d.m], `${d.ias} kt`, `${d.alt} ft${d.from === 'R' ? ' radar' : ''}`, `heading ${String(Math.round(d.hdg) % 360).padStart(3, '0')}`, ...(d.arms ? said(d.arms) : []), ...(d.ag ? [d.ag.mode, d.ag.rel === undefined ? '' : d.ag.rel + ' REL', d.ag.tgt === undefined ? '' : d.ag.tgt + ' TGT', d.ag.cross ? 'CCIP cross' : '', d.ag.ball ? 'TDC on the HUD' : '', d.ag.left || '', d.ag.rng ? 'IN RNG' : '', d.ag.x ? 'breakaway X' : '', ...(d.ag.rows || []).map(r => r[1]), d.ag.dia ? 'target diamond' : '', d.ag.laser || '', d.ag.code ? 'CODE flashing' : ''].filter(Boolean) : []), ...(d.rwr || []).map(e => `${e[0]} at ${Math.round(e[1] / 30) % 12 || 12} o'clock`)].join(', ');
  } };

/* ---------------- the helmet ----------------
   The same marks at the same size, hung on where you look and not on the nose (pages 344 and 585 to 588). They go out while you look through the
   HUD. The cross, the DAC, sits in the middle while you look down, and climbs as you look up. */
const HMD = '#5cf0b4';
const helm = { id: 'hudHelmet', view: 'hud', kind: 'inst', name: 'HELMET DISPLAY', x: 0, y: 0, w: 690, h: 520,
  data(S) {
    const h = onLine(S) && helmet(S); if (!h) return { on: 0 };
    const a = S.air, n = CONTENT.hud(S), up = Math.round(a.pitch + h.y * Math.cos(a.bank * RAD)), f = target(S), c = seeker(S), stt = locked(S);
    const d = { on: 1, at: P2(h), up, look: r1((((a.hdg + h.x) % 360) + 360) % 360), hdg: Math.round(((a.hdg % 360) + 360) % 360), ias: n.ias, alt: n.alt, alpha: n.alpha, mach: n.mach, g: n.g, peak: Math.max(a.g, S.w.peak).toFixed(1), line: sel(S) ? weaponWords(S) : '', hacq: !stt && S.r.acm === 'hacq' ? 1 : 0 };
    if (c) d.nine = [r2(c.x), r2(c.y), c.r];
    if (stt) { const z = zone(S); Object.assign(d, { box: P2(glass(S, f)), vc: Math.round(closure(S, f) / 10) * 10, rng: f.rng.toFixed(1) }); if (z) { d.nird = [clockOf(z, f.rng), clockOf(z, z.ne), clockOf(z, z.aero)].map(v => r1(Math.min(v, 352))); d.side = Math.round(off180(f.hdg - f.brg)); } }
    return d;
  },
  draw(c, d) {
    if (!d.on) return;
    const k = CAM.deg, [X, Y] = px({ x: d.at[0], y: d.at[1] }), T = (s, x, y, o) => word(c, s, X + x * k, Y - y * k, { h: 13.2, ...o }), three = v => String(((v % 360) + 360) % 360).padStart(3, '0');
    c.save(); beam(c, HMD, 1.7, 0); c.shadowColor = 'rgba(0,30,20,.85)'; c.shadowBlur = 3.5;
    T((d.up < 0 ? '-' : '+') + Math.abs(d.up), 0, 9.65); T(three(d.hdg), 0, 7.7);
    for (let h = Math.ceil((d.look - 15) / 5) * 5; h <= d.look + 15; h += 5) { const x = (h - d.look) / 3; line(c, X + x * k, Y - 8.25 * k, X + x * k, Y - (h % 10 ? 8.4 : 8.55) * k); if (h % 10 === 0) T(three(h), x, 8.9); }
    c.strokeRect(X - 6.97 * k, Y - 4.52 * k, 2.31 * k, .83 * k); T(d.ias, -4.8, 4.1, { h: 16, align: 'right' });
    c.strokeRect(X + 4.66 * k, Y - 4.52 * k, 2.81 * k, .83 * k); height(c, d.alt, X + 7.25 * k, Y - 4.1 * k);
    fish(c, X - 7.9 * k, Y + .1 * k); T('M', -7.7, -.9); T('G', -7.7, -1.7); [d.alpha, d.mach, d.g, d.peak].forEach((s, i) => T(s, -5.5, -.1 - i * .8, { align: 'right' }));
    T(d.line, 0, -8.3, { h: 16.4 });
    const y = Y - (d.up > 0 ? .3 * d.up : 0) * k; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, X + u * .18 * k, y + v * .18 * k, X + u * .65 * k, y + v * .65 * k);
    if (d.hacq) { dashed(c, X, y, 1.68 * k, 45, .55); T('HACQ', 4, -1.6); }
    if (d.nine) { const [u, v] = px({ x: d.nine[0], y: d.nine[1] }); ring(c, u, v, d.nine[2] * k); }
    if (d.box) { const [u, v] = px({ x: d.box[0], y: d.box[1] }), r = 1.03 * k; line(c, u, v - r, u + r, v, u, v + r, u - r, v, u, v - r); T(d.vc + ' VC', 5.7, -4.9); T(d.rng + ' RNG', 5.7, -5.7); }
    if (d.nird) nird(c, d, X, Y);
    c.restore();
  },
  read(S) {
    const h = onLine(S) && helmet(S); if (!h) return S.sw.hmdKnob === 'off' ? 'OFF' : 'dark while you look through the HUD';
    const c = seeker(S); return [`looking ${Math.abs(Math.round(h.x))} degrees ${h.x < 0 ? 'left' : 'right'}`, sel(S) ? weaponWords(S) : '', c ? c.held ? 'small circle on him' : 'big seeker circle' : '', S.r.acm === 'hacq' ? 'HACQ' : ''].filter(Boolean).join(', ');
  } };

/* ---------------- what the front photo has too ----------------
   The same instrument, laid here by `T` (a canvas transform) and cut to `seen`. */
const all = [...ifei, ...dials], find = id => all.find(g => g.id === id);
const moved = (from, id, [x, y, w, h], [sx, sy, ax, ay, bx, by], more = {}) => {
  const g = find(from);                                     // ax, ay on the front photo is bx, by here
  return { id, view: 'hud', kind: 'inst', deco: true, name: g.name, x, y, w, h, art: g.art, data: g.data, smooth: g.smooth, ...more,
    draw(c, d, A) {
      const B = more.bare ? { ...A, face() {} } : A;
      c.beginPath(); c.rect(x, y, w, h); c.clip();
      c.translate(bx, by); c.scale(sx, sy); c.translate(-ax, -ay); g.draw(c, d, B);
    } };
};
const bare = { bare: true }, OPT_Y = [665.5, 717, 767, 815.5, 864];
const copies = [
  moved('dgUfcPad', 'hudUfcPad', [727, 656, 167, 32], [1.42, 1.3, 875, 138.7, 810.5, 672]),
  ...OPT_Y.map((y, i) => moved('dgUfcOpt' + (i + 1), 'hudUfcOpt' + (i + 1), [949, y - 8, 126, 34], [1.36, 1.27, 1017, [136.6, 177, 216.7, 256.2, 296.1][i], 1012, y + 3])),
  moved('dgUfcComm1', 'hudComm1', [684, 861, 36, 31], [1.4, 1.25, 804, 296.4, 711.9, 870], bare),
  moved('dgUfcComm2', 'hudComm2', [1088, 856, 34, 31], [1.4, 1.25, 1090.4, 296, 1113.9, 866], bare),
  moved('dgIfeiEng', 'hudRpm', [437, 1061, 105, 19], [1.39, 1.27, 625.2, 560, 469, 1064.6], bare),
  moved('dgIfeiFuel', 'hudFuel', [604, 1061, 73, 19], [1.39, 1.27, 763.1, 562.1, 660, 1064.6], bare),
  moved('dgAlr67', 'hudAlr67', [1310, 1043, 122, 37], [1.333, 1.333, 1287, 582.4, 1370.5, 1078.6]),
  moved('dgStbyAdi', 'hudStbyAdi', [1150, 1045, 100, 35], [1.37, 1.37, 1160.2, 578.2, 1199.8, 1072]),
];

/* The compass: a drum seen from its left. `CARD.line` is how far round the bearing under the line is. */
const CARD = { x: 1789.5, r: 61, line: 32.2 };
const compass = { id: 'hudCompass', view: 'hud', kind: 'inst', deco: true, name: 'MAGNETIC COMPASS', x: 1776, y: 966, w: 98, h: 56,
  data: S => ({ hdg: r1(((S.air.hdg % 360) + 360) % 360) }),
  draw(c, d) {
    poly(c, [[1784, 968.5], [1874, 968], [1866, 1021], [1777, 1021]]); c.clip(); beam(c, '#c9cdca', 1.5, 0);
    for (let b = 0; b < 360; b += 5) {
      const a = CARD.line + ((d.hdg - b + 540) % 360) - 180; if (a < -20 || a > 84) continue;
      const x = CARD.x + CARD.r * Math.sin(a * RAD), k = .16 + .84 * Math.cos(a * RAD), y = 996.4 - 22 * (1 - Math.cos((a - 22) * RAD)), big = b % 30 === 0;
      c.globalAlpha = clamp(.3 + k, 0, 1); c.lineWidth = (big ? 3.2 : b % 10 ? 1.1 : 1.8) * k + .3; line(c, x, y - (big ? 7.4 : b % 10 ? 4 : 5.6), x, y);
      if (!big) continue;
      c.save(); c.translate(x, y - 15.6); c.scale(k, 1); word(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[b] || b / 10, 0, 0, { h: 12.6, w: 7.4, gap: 2.2, width: 1.9 }); c.restore();
    }
    c.globalAlpha = 1; c.lineWidth = 1.4; c.strokeStyle = '#b3b7b2'; c.beginPath(); c.moveTo(1826, 968); c.quadraticCurveTo(1824.6, 998, 1817, 1016); c.stroke();
  } };

/* The indexer on the left post, with the wheels down (guide page 132): a green V over a ring over a red one upside down. */
const indexer = { id: 'hudIndexer', view: 'hud', kind: 'inst', deco: true, name: 'AOA INDEXER', x: 634, y: 326, w: 40, h: 84,
  data(S) {
    const a = S.air.aoa, on = onLine(S) && S.sw.aoaIndexer !== 'off' && S.gear > .5 && S.air.ias > 60;
    return { slow: on && a > 8.8 ? 1 : 0, good: on && a >= 6.9 && a <= 9.3 ? 1 : 0, fast: on && a < 7.4 ? 1 : 0 };
  },
  draw(c, d) {
    c.lineCap = 'round';
    for (const [w, k] of [[8, .22], [3.6, 1]]) {
      c.lineWidth = w; c.globalAlpha = k;
      if (d.slow) { c.strokeStyle = '#6dff9a'; line(c, 649, 332, 655, 348); line(c, 666, 332, 662, 348); }
      if (d.good) { c.strokeStyle = '#ffb43c'; ring(c, 658.4, 367.5, 9); }
      if (d.fast) { c.strokeStyle = '#ff6a4a'; line(c, 649, 402, 655, 386); line(c, 666, 402, 662, 386); }
    }
  } };

/* the hit, seen from outside: by then the jet has turned away from it */
const hits = spotter({ id: 'hudHit', view: 'hud', box: [1215, 40, 600, 353], far: S => seenFrom(S)[0], up: S => seenFrom(S)[1], guns: true, when: offHim });
export const gauges = [out, hud, helm, ...copies, compass, indexer, hits];
