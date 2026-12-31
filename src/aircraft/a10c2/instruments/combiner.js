/* ============================================================
   A-10C II · WHAT THE HUD WRITES
   One drawing of it for every photo it shows in. Its unit is a pixel of the picture it was measured on, page 252 of
   Chuck's guide, 29.8 of them to a degree, counted from the gun cross. The letters, the columns and the strokes are
   from there and from pages 279 to 286 (guns) and 383 to 388 (air to air).

     combiner({ id, view, name, deco, eye:{ x, y, k, lean }, edge, face, art })

   eye    the photo's pixel at the gun cross, photo pixels to a unit, and how far the photo leans, degrees clockwise. Or a function of S, for a seat that goes up.
          outside() takes the same, as camOf(eye), so that the ladder's horizon lies on the painted one.
   edge   the glass you see it through
   near   how large it is to be on the screen when a step looks at it: core/app.js

   What is drawn is hudPicture(S) of the systems file, plain values. For the fight it holds, in degrees of the gun cross, x right and y up:
     seek     { x, y, state:'caged' | 'search' | 'lock', wide }  the Sidewinder's circle, always of one size; wide: it looks past the edge of the glass
     funnel   [[x, y, half], …] from near to far                its two lines: the middle, and half his wingspan there, level with your wings; null for none
     amil     { x, y }                                          the top of the air mass impact line: it points at the ground
     arc      [r, apart, long]                                  the strokes round the cross, for one who flies across you
     pac      0, 1 at the first detent, 2 while it fires
     pip      { x, y, far }                                     where rounds land, and how far that is, nm; null, and `none` 1, if that is nowhere on the ground
     low      1 to -1, or null                                  the small triangle beside the ring, for the least height: strike.js
     menu     { title, cur, wide, lines: [[words, value], …] }  a page of the IFFCC, and then nothing else is there: iffcc.js
     bomb     null, or the marks for what is let go in CCIP: sight() of bombs.js. { ring, dash, line, bar ft, miles, left, tri ft, staple, low, asl, cue:{ x, y, s, x_ }, tof, rkt, bare: 1 without the cross of the gun }, places as above
     rels     null, or the marks of CCRP: ccrpSight() of ccrp.js. { ring, asl: [top, foot], cue: { x, y, s, x_ }, bar ft, tri ft, tof }
     dlz      null, or the bracket of what flies to a place by itself: bracket() of jdam.js. { top, foot, y: the caret, nm, t, asl: [top, foot] }, and for the GBU-54 { shut, inv, to }: only the flag, CCRP INVALID, and which way he is from the velocity vector
     tdc, pod the square of the TDC once it is out of the velocity vector, { x, y, spi } or { off }, and the diamond of the targeting pod, { x, y, spi, box }: with `spi` it has the tail
     rel, pro, sta   how it is let go, the profile and its stations, the words at the left
     land     1 in a drill at the ground: the TDC sits in the velocity vector while the HUD is the sensor of interest, the steerpoint has its tail and its marks under the headings
   ============================================================ */
import { addSky, outside } from '../../kit/outside.js';
import { MENU, MODE, dropAt, hudPicture, hudSays, lowerAt, skyFor } from '../systems.js';
import { HUDGREEN as INK, frame, line, path, ring, words } from './glass.js';

const RAD = Math.PI / 180;
/* the desert of Nevada, where the jet is parked: a DCS picture, tools/instruments/a10c2/desert.py */
addSky('desert', { src: 'assets/a10c2/desert-1.webp', w: 560, h: 918, up: 470, top: [38, 84, 132], foot: [140, 118, 88], haze: [186, 188, 186] });
export const PER = 29.8;                                                    // units to a degree
/* the window */
export const windows = o => outside({ sky: skyFor, ...o });
/* From where the lower photos are taken nobody is seen who flies ahead of you: only the country, level when you are level. So it is not called OUTSIDE, or the page would show its stick there */
export const country = o => ({ ...windows({ fight: () => null, ...o }), name: 'THE COUNTRY BELOW' });
export const camOf = e => ({ x: e.x, y: e.y, deg: PER * e.k, lean: e.lean || 0 });

const T = { w: 5.7, h: 9.8, p: 8.2, ink: INK, thick: 2, plain: true }, BIG = { ...T, w: 7, h: 12.8, p: 10.4, thick: 2.35 };
const L = { ...T, align: 'right' }, R = { ...T, align: 'left' };
const dot = (c, x, y, r = 1.3) => c.fillRect(x - r, y - r, 2 * r, 2 * r);
const seg = (c, pts, w = 2.3) => { c.strokeStyle = c.fillStyle = INK; c.lineWidth = w; pts.forEach(([x, y, X, Y]) => line(c, [x, y], [X, Y])); };

/* ---------------- the ladder, and where the jet goes ----------------
   The bars are the true horizon and the angles over the ground. They stand round the total velocity vector and turn about it.
   Under the horizon they are broken; the ends point at the horizon. */
function ladder(c, d) {
  c.save(); c.translate(0, -d.tvy * PER); c.rotate(-d.bank * RAD); c.lineCap = 'round';
  for (let a = -90; a <= 90; a += 5) {
    const y = -(a - d.fpa) * PER, s = String(Math.abs(a)).padStart(2, '0'), to = a > 0 ? 1 : -1;
    if (Math.abs(y) > 700) continue;
    if (!a) { seg(c, [[-67, y, -23, y], [23, y, 67, y]]); continue; }
    c.strokeStyle = INK; c.lineWidth = 2.3;
    for (const k of [-1, 1]) {
      if (a < 0) c.setLineDash([9, 5.4]);
      line(c, [k * 59, y], [k * 21, y]); c.setLineDash([]);
      line(c, [k * 59, y], [k * 59, y + to * 5]);
      words(c, s, k * 70, y + to * 2.6, T); c.strokeStyle = INK; c.lineWidth = 2.3;
    }
  }
  c.restore();
  if (!d.tvv || d.ias < 50) return;
  c.strokeStyle = INK; c.lineWidth = 2.3; const y = -d.tvy * PER;
  ring(c, 0, y, 9); seg(c, [[-20, y, -9, y], [9, y, 20, y], [0, y - 9, 0, y - 15]]);
  if (d.land && d.soi && !d.tdc) { c.lineWidth = 1.8; c.strokeRect(-6, y - 6, 12, 12); dot(c, 0, y, 1.1); }                          // the TDC is caged there: pages 243, 272, 277 and 279
}
/* What is the SPI has a tail, towards the velocity vector: pages 261, 262, 271, 298 and 327 */
function tail(c, d, x, y) { const X = -x, Y = -d.tvy * PER - y, l = Math.hypot(X, Y), long = Math.min(27, l - 9.5) - 8; if (long > 4) seg(c, [[x + X / l * 8, y + Y / l * 8, x + X / l * (8 + long), y + Y / l * (8 + long)]], 2.2); }
/* With another SPI the steerpoint is a small ring at the side, level with the velocity vector, and its thick tail points to where the steerpoint lies, up being ahead: measured on pages 261, 264 and 329, to two degrees */
function tadpole(c, d, o) {
  const b = d.bank * RAD, k = (Math.sign(o) || 1) * 158, x = k * Math.cos(b), y = -d.tvy * PER - k * Math.sin(b), a = o * RAD; c.strokeStyle = INK; c.lineWidth = 2.2; ring(c, x, y, 6); seg(c, [[x + 6 * Math.sin(a), y - 6 * Math.cos(a), x + 19 * Math.sin(a), y - 19 * Math.cos(a)]], 4.2);
}
/* the steerpoint: a square where it is, or at the side of the glass with how far round it is above it, and the miles below. d.spot: where on the glass, for one near by, on the ground */
function steerpoint(c, d) {
  const o = ((d.brg - d.hdg + 540) % 360) - 180, far = Math.abs(o) > 6, k = Math.sign(o) || 1, b = d.bank * RAD;
  if (far && d.spi !== 'STPT') return tadpole(c, d, o); const near = !far && d.spot, x = far ? k * 178 * Math.max(.3, Math.cos(b)) : near ? near.x * PER : (o * Math.cos(b)) * PER, y = far ? 4 : near ? -near.y * PER : -(d.tvy - d.fpa * Math.cos(b)) * PER;
  c.strokeStyle = INK; c.lineWidth = 2.2; c.strokeRect(x - 6.6, y - 6.6, 13.2, 13.2);
  if (far) { words(c, Math.round(Math.abs(o) / 10) * 10, x, y - 17.5, T); words(c, d.nm, x, y + 16.5, T); }
  else if (near && d.spi === 'STPT') tail(c, d, x, y);                                                                // it is what the sensors are slaved to
}
/* ---------------- the four gunsights ---------------- round where the rounds land; the ring is a degree and a half either way */
const four = (c, a, b) => seg(c, [[0, -a, 0, -b], [0, a, 0, b], [-a, 0, -b, 0], [a, 0, b, 0]]);
const SIGHTS = {
  ccip(c, d) {
    ring(c, 0, 0, 42.5); four(c, 42.5, 51);
    const ft = Math.min(12, d.pip.far * 6.076), end = ft / 12 * 360 * RAD;                                          // the bar unwinds to the figure of a clock: 5 o'clock is 5,000 ft
    ring(c, 0, 0, 37.5, -90, -90 + ft / 12 * 360); line(c, [37.5 * Math.sin(end), -37.5 * Math.cos(end)], [30 * Math.sin(end), -30 * Math.cos(end)]);
    if (d.pip.far < 3) seg(c, [[-21, -5.2, -21, 5.2], [21, -5.2, 21, 5.2]]);                                         // where to put one that drives across at 20 kt
    dot(c, 0, 0); dot(c, 0, lowerAt(d.pip.far * 6076.12) * PER);                                                    // armour-piercing above, high explosive below: further out it falls shorter
    if (d.low !== null) { const y = -d.low * 51; c.lineWidth = 2; path(c, [[54, y], [64, y - 6.5], [64, y + 6.5]]); c.stroke(); }       // the least height is reached when it is level with the middle: page 278
    words(c, d.pip.far.toFixed(1), 0, 60, T);
  },
  cross(c, d) { four(c, 7.6, 17.6); seg(c, [[-5.6, -17.6, 5.6, -17.6]]); dot(c, 0, 0); words(c, d.pip.far.toFixed(1), 0, 25.5, T); },
  4812(c) { const y = dropAt(8000) * PER; ring(c, 0, 0, 42.5); four(c, 42.5, 51); for (const ft of [4000, 8000, 12000]) dot(c, 0, dropAt(ft) * PER - y); },
  wind(c) { four(c, 6.6, 18); dot(c, 0, 0); },
};
const AT = { 4812: 8000, wind: 4000 };                                      // these two do not know how far it is: they stay where rounds are at that range

function fight(c, d) {
  c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.3; c.lineJoin = 'round';
  if (d.none && !d.title) { words(c, 'CCIP', 0, 110.5, BIG); words(c, 'INVALID', 0, 129.5, BIG); }                     // where page 295 has CCRP INVALID
  if (d.mode === 'guns' && d.pip) {
    c.save(); c.translate(d.pip.x * PER, (AT[d.reticle] ? dropAt(AT[d.reticle]) : -d.pip.y) * PER); SIGHTS[d.reticle](c, d); c.restore();
  }
  if (d.mode !== 'aa') return;
  if (d.funnel) {
    c.save(); if (d.title) round(c, 'aa');
    for (const k of [-1, 1]) line(c, ...d.funnel.map(([x, y, h]) => [(x + k * h) * PER, -y * PER]));
    c.restore();
  }
  if (d.arc) { const [r, apart, long] = d.arc, n = apart > 30 ? 1 : 2; for (let i = -n; i <= n; i++) { const s = Math.sin(i * apart * RAD), q = Math.cos(i * apart * RAD); line(c, [(r - long / 2) * PER * s, (r - long / 2) * PER * q], [(r + long / 2) * PER * s, (r + long / 2) * PER * q]); } }
  if (d.amil) { const b = d.bank * RAD, x = d.amil.x * PER, y = -d.amil.y * PER; line(c, [x, y], [x + 14 * Math.sin(b), y + 14 * Math.cos(b)]); }
  if (d.seek) ring(c, d.seek.x * PER, -d.seek.y * PER, 13.3);
}

/* ---------------- bombs and rockets in CCIP ---------------- measured on pages 245, 246, 254, 255 and 272 */
const X = p => p.x * PER, Y = p => -p.y * PER;
const cross = (c, x, y, a, b) => seg(c, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * a, y + j * a, x + i * b, y + j * b]), 3.2);
function bombs(c, d) {
  const B = d.bomb; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.3; c.lineJoin = 'round'; c.lineCap = 'butt';
  if (d.pip && d.pip.y > -15.4 && !(B && B.bare)) { c.save(); c.translate(X(d.pip), Y(d.pip)); SIGHTS.cross(c, d); c.restore(); }            // the gun cross is on as well, with its own miles under it
  if (!B) return;
  if (B.line) { if (B.dash) c.setLineDash([13.4, 9]); line(c, [X(B.line[0]), Y(B.line[0])], [X(B.line[1]), Y(B.line[1])]); c.setLineDash([]); }
  if (B.asl) line(c, ...B.asl.map(p => [X(p), Y(p)]));
  if (B.cue) { const x = X(B.cue), y = Y(B.cue); ring(c, x, y, 7.4); dot(c, x, y, 1.1); words(c, B.cue.s, x + 14, y, R); if (B.cue.x_) { c.strokeStyle = INK; cross(c, x, y, 0, 9); } c.strokeStyle = INK; c.lineWidth = 2.3; }
  if (B.staple) { const x = X(B.staple), y = Y(B.staple); line(c, [x - 19, y + 6], [x - 19, y], [x + 19, y], [x + 19, y + 6]); }
  if (!B.ring) return;
  c.save(); c.translate(X(B.ring), Y(B.ring));
  if (B.dash) c.setLineDash([9.5, 6.3]); ring(c, 0, 0, 42.5); c.setLineDash([]); four(c, 42.5, 51); dot(c, 0, 0);
  if (B.left) words(c, B.left, -8, 0, L);
  clock(c, B.bar, B.tri);
  if (B.low) cross(c, 0, 0, 7, 21);
  if (B.rkt) { words(c, 'RKT', 0, 60, T); if (B.miles) words(c, B.miles.toFixed(1), 0, 76, T); }
  c.restore();
}
/* ---------------- CCRP ---------------- the ring does not compute, it hangs under the velocity vector; the line from it to the top of the glass says where they would come down, and the other one where he is.
   Measured on pages 261, 262, 264, 327 and 329 */
function ccrp(c, d) {
  const M = d.rels; if (!M) return; const x = X(M.ring), y = Y(M.ring); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.3; c.lineJoin = 'round'; c.lineCap = 'butt';
  line(c, [x, -89], [x, y - 42.5]); line(c, ...M.asl.map(p => [X(p), Y(p)]));
  if (M.cue) { const u = X(M.cue), v = Y(M.cue); ring(c, u, v, 7.4); dot(c, u, v, 1.1); words(c, M.cue.s, u + 14, v, R); c.strokeStyle = INK; if (M.cue.x_) cross(c, u, v, 0, 9); c.strokeStyle = INK; c.lineWidth = 2.3; }
  c.save(); c.translate(x, y); ring(c, 0, 0, 42.5); four(c, 42.5, 51); dot(c, 0, 0); clock(c, M.bar, M.tri); c.restore();
}
/* ---------------- what flies to a place by itself ---------------- no ring and no cue: the line through him, and left of the speed the bracket. The flag is as far as it goes, the foot the least, the caret with the miles is where he is, and under it the time.
   Measured on pages 298, 309 and 319, with the GBU-54 on 363, 366 and 368 */
function launchZone(c, d) {
  const M = d.dlz; if (!M) return; const x = -5.98 * PER, X1 = x + 13.5, a = -M.top * PER, b = -M.foot * PER, y = -M.y * PER; c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.3; c.lineJoin = 'miter'; c.lineCap = 'butt';
  if (!M.inv) line(c, ...M.asl.map(p => [X(p), Y(p)])); if (M.shut) c.strokeRect(x, a, 13.5, 7); else line(c, [X1, b], [x, b], [x, a], [X1, a], [X1, a + 7], [x, a + 7]);
  if (M.to) { const v = -d.tvy * PER, [p, q] = M.to; line(c, [p * 9, v - q * 9], [p * 39, v - q * 39]); }
  if (M.inv && !d.title) { words(c, 'CCRP', 0, 110.5, BIG); words(c, 'INVALID', 0, 129.5, BIG); }
  if (!M.inv) { c.strokeStyle = INK; c.lineWidth = 2.3; line(c, [x - 9.5, y - 4.6], [x - 4, y], [x - 9.5, y + 4.6]); } words(c, M.nm, x - 15.5, y, L); words(c, M.t, -166, 207, L);
}
/* the bar inside a ring, a clock of 12,000 ft, and the small triangle on the same circle */
function clock(c, bar, tri) {
  c.strokeStyle = INK; c.lineWidth = 2.3;
  if (bar !== null) { const a = bar / 12000 * 360, e = a * RAD; ring(c, 0, 0, 37.5, -90, -90 + a); if (a < 359) line(c, [37.5 * Math.sin(e), -37.5 * Math.cos(e)], [29 * Math.sin(e), -29 * Math.cos(e)]); }
  if (tri !== null) { c.save(); c.rotate(tri / 12000 * 2 * Math.PI); c.lineWidth = 2; path(c, [[0, -28], [-5, -36.5], [5, -36.5]]); c.stroke(); c.restore(); }
}
/* the square of the TDC and the diamond of the pod, on the ground they look at */
function sensors(c, d) {
  if (d.tdc && !d.tdc.off) { const x = X(d.tdc), y = Y(d.tdc); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.2; c.strokeRect(x - 6.6, y - 6.6, 13.2, 13.2); dot(c, x, y, 1.1); if (d.tdc.spi) tail(c, d, x, y); }
  if (d.pod) { const x = X(d.pod), y = Y(d.pod); c.strokeStyle = INK; c.lineWidth = 2.2; path(c, [[x, y - 6.8], [x + 6.8, y], [x, y + 6.8], [x - 6.8, y]]); c.stroke(); if (d.pod.box) c.strokeRect(x - 8, y - 8, 16, 16); if (d.pod.spi) tail(c, d, x, y); }
}
/* While the name of the mode stands there, nothing else is drawn where it is: pages 382 and 386 cut the ladder, the velocity vector and the funnel off round it */
function round(c, mode) { const w = MODE[mode].length * 5.2 + 10; c.beginPath(); c.rect(-900, -900, 1800, 1800); c.rect(-w, 92, 2 * w, 38); c.clip('evenodd'); }
function flying(c, d) {
  c.strokeStyle = c.fillStyle = INK; c.lineCap = 'round';
  c.save(); if (d.title) round(c, d.mode); else if (d.none || d.dlz && d.dlz.inv) { c.beginPath(); c.rect(-900, -900, 1800, 1800); c.rect(-42, 100, 84, 40); c.clip('evenodd'); } ladder(c, d); c.restore();
  if (d.brg) steerpoint(c, d); if (d.land) sensors(c, d);
  if (d.mode !== 'nav') seg(c, [[-4.2, 0, 4.2, 0], [0, -4.2, 0, 4.2]], 2.6);                                           // the gun bore line
  if (d.mode !== 'aa') { c.lineWidth = 2.3; c.setLineDash([7.5, 6]); ring(c, 0, -59, 21.5); c.setLineDash([]); dot(c, 0, -59, 1); }      // the depressible pipper
  if (d.title) words(c, MODE[d.mode], 0, 111, BIG);
  /* left column: g, speed, radar height, the asterisk of the sensor of interest, what is chosen */
  words(c, d.g, -122, 38.5, L); words(c, d.ias, -122.5, 151, { ...BIG, align: 'right' }); words(c, 'R0', -122, 173, L); if (d.las) words(c, d.beam, -141, 207, L);
  if (d.soi) words(c, '*', -124.6, 223, { ...L, w: 4.6, h: 6.4 });
  if (d.mode === 'guns') words(c, d.ammo + '/' + d.rounds, -122, 260, L);
  else if (d.mode === 'aa') words(c, d.prof + '/' + d.rounds, -122, 260, L);
  else if (d.pro) { words(c, d.rel, -122, 239, L); words(c, d.pro, -122, 260, L); words(c, d.sta, -122, 344, L); }
  const tof = (d.bomb || d.rels || { tof: null }).tof; if (tof !== null) words(c, tof, -171, 207, L);
  words(c, d.q, -122, 281, L); if (d.pac) words(c, 'PAC-' + d.pac, -122, 302, L); words(c, d.arm, -122, 323, L); words(c, d.spi, -122, 365.5, L);
  if (d.pad) words(c, d.pad, 0, 362, T);                                                                               // what is being typed on the UFC: page 184
  if (d.mode === 'aa' && d.wpn && d.left) { if (d.seek && d.seek.wide) words(c, 'FOV LIM', -122, 344, L); else { words(c, 'E', -180, 344, L); words(c, 'RDY', -122, 344, L); } }
  /* right column: height, flight path, radar height, steerpoint, time */
  words(c, d.alt, 167, 151.5, { ...BIG, align: 'right' }); words(c, Math.round(d.fpa) || 0, 157, 177.5, { ...BIG, align: 'right' });
  [d.radAlt + 'R', d.wp, d.nm + 'M/DTS', d.ttg + (d.tot && '/' + d.tot), d.time].forEach((s, i) => words(c, s, 124.5, 260 + i * 21.2, R));
  /* the heading along the bottom, in tens */
  c.save(); c.beginPath(); c.rect(-63, 316, 126, 24); c.clip(); c.fillStyle = INK;
  for (let t = Math.floor(d.hdg / 5) * 5 - 20; t <= d.hdg + 20; t += 5) { const x = (t - d.hdg) * 4.23; if (t % 10 === 0) { words(c, String(((t / 10 % 36) + 36) % 36).padStart(2, '0'), x, 328.5, T); c.fillStyle = INK; } c.fillRect(x - 1.1, 334, 2.2, 4.4); }
  c.restore();
  c.fillStyle = c.strokeStyle = INK; c.lineWidth = 1.8; line(c, [-5.8, 343.6], [5.8, 343.6]); path(c, [[0, 338.6], [-4, 342], [4, 342]]); c.fill();
  if (d.brg) {
    const o = ((d.brg - d.hdg + 540) % 360) - 180, k = d.land && o < 0 ? -1 : 1;
    if (d.land && Math.abs(o) <= 14) seg(c, [[o * 4.23 - 2.6, 350, o * 4.23 - 2.6, 358], [o * 4.23 + 2.6, 350, o * 4.23 + 2.6, 358]], 2);                                        // it is on the tape: two strokes under it
    else { words(c, String(Math.round(d.brg)).padStart(3, '0'), k * 55.6, 346, k < 0 ? L : R); c.lineWidth = 2; line(c, [k * 43, 346], [k * 48, 346]); path(c, [[k * 51.5, 346], [k * 46.5, 342.6], [k * 46.5, 349.4]]); c.fill(); }      // or its bearing, on the side you have to turn to
  }
  if (d.mode === 'ccip' && d.pro) { c.save(); if (d.title) round(c, 'ccip'); bombs(c, d); c.restore(); }
  if (d.dlz) { c.save(); if (d.title) round(c, 'ccrp'); launchZone(c, d); c.restore(); }
  if (d.rels) { c.save(); if (d.title) round(c, 'ccrp'); ccrp(c, d); c.restore(); }
  fight(c, d);
}

/* ---------------- the test menus ---------------- a line at a time: x, y of its first letter */
const TEST = {
  ask: [['ENGAGE PREFLIGHT BIT YES', -118, 54]],
  run: [['PREFLIGHT BIT', -118, -11], ['TESTING', -118, 19]],
  done: [['PREFLIGHT BIT', -118, -11], ['TESTING COMPLETE', -118, 19], ['NO FAILURES FOUND', -118, 49], ['EXIT', -118, 107, 1]],
};
/* The menus in the air, page 252: the letters a little larger, the values so many letters further on */
function iffcc(c, { title, cur, wide, lines }) {
  const M = { ...BIG, p: 10, align: 'left' }, x = -170, at = i => -17 + i * 18.4; words(c, title, x, -54, M); if (wide > 16) words(c, 'V3.00', x + 170, -54, M);
  lines.forEach(([s, v], i) => { words(c, s, x, at(i), M); if (v) words(c, v, x + wide * 10, at(i), M); if (i === cur) words(c, '>', x - 17, at(i), M); });
}
function menus(c, d) {
  if (d.menu) return iffcc(c, d.menu);
  if (d.test === 'menu') { words(c, 'GROUND BIT', -161, -21, R); MENU.forEach((t, i) => { words(c, i === 3 ? t + ' - WARNING NVM INFO WILL BE' : t, -161, 13 + i * 20.5, R); if (i === d.cur) words(c, '>', -178, 13 + i * 20.5, R); }); return; }
  (TEST[d.test] || []).forEach(([t, x, y, here]) => { words(c, t, x, y, R); if (here) words(c, '>', x - 17, y, R); });
  if (d.trim) words(c, 'CENTER YAW TRIM AND PRESS T.O. TRIM', -161, 82, R);
}

export function combiner(g) {
  const seat = typeof g.eye === 'function' ? g.eye : null;
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...(g.near ? { near: g.near, close: true } : {}), ...frame(g.edge),
    data: seat ? S => ({ ...hudPicture(S), eye: seat(S) }) : hudPicture,
    draw(c, d, A) {
      const { x, y, k, lean = 0 } = seat ? d.eye : g.eye;
      c.save();
      if (g.face) A.face(g.face);
      if (d.on) {
        path(c, g.edge); c.clip();
        c.shadowColor = 'rgba(110,240,130,.45)'; c.shadowBlur = 3;
        c.translate(x, y); c.rotate(lean * RAD); c.scale(k, k);
        (d.test ? menus : flying)(c, d);
      }
      c.restore();
    },
    read: hudSays,
  };
}
