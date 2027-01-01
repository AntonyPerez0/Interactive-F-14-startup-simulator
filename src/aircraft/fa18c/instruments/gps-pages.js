/* ============================================================
   F/A-18C HORNET · THE PAGES OF GPS WEAPONS AND OF THE POD
   STORES with a JDAM or a JSOW (pages 397, 403 and 422 of Chuck's guide), its display page (398, 405 to 407), its mission page (401, 402, 412, 424), the launch
   zone on the HSI (404 to 406 and 428), and the FLIR page (264, 272, 411). Laid out as in ddi-pages.js: pixels of the photo from the middle of the glass,
   legends at the pushbuttons. This file imports nothing of the jet but the pen's letters.
   ============================================================ */
import { SMALL } from './ddi-pen.js';
import { podPicture, seekerPicture } from '../../kit/sensors.js';

const PBX = [-68.5, -34.5, 0, 34.5, 68.5], PBY = [-72, -36, 0, 37, 74], TOP = -98, BOT = 99, LEFT = -101, RIGHT = 101, HAIR = { h: 5.2, w: 3.1, p: 4.1 }, TINY = { h: 4.6, w: 3, p: 3.95 };
const wide = (s, f = SMALL) => (s.length - 1) * f.p + f.w;
const boxed = (p, s, x, y, f = SMALL) => { const w = wide(s, f) + 4; p.centre(s, x, y, f).box(x - w / 2, y - 4.6, w, 9.2); };
const maybe = (p, on, s, x, y, f) => on ? boxed(p, s, x, y, f) : p.centre(s, x, y, f);
const L = (p, n, s, off = 0) => p.down(s, LEFT + off, PBY[5 - n]), R = (p, n, s, off = 0) => p.down(s, RIGHT + off, PBY[n - 11]);
const ring = (p, x, y, s) => { const h = s.length * 3.05 + 1.2; p.box(x - 3.2, y - h, 6.4, h * 2); };
const choices = (p, l) => l.forEach(([s, n]) => s === 'AUTO LOFT' ? (L(p, n, 'AUTO'), L(p, n, 'LOFT', 6)) : L(p, n, s));
const head = (p, g, x = PBX[0]) => { maybe(p, g.sel, g.bomb, x, TOP); if (g.other) p.centre(g.other, PBX[1], TOP); if (g.rdy) p.centre('RDY', x, TOP + 12); };
const mode = (p, g) => { L(p, 5, 'MODE'); L(p, 5, g.mode, 6); };

/* a station with one of them, or with a rack and its diamond: how many, which, and whether it is ready */
export function rackOf(p, g, no, [name, count, holds], u, v) {
  const two = holds > 1, low = two ? 14.8 : 8, mine = g.sel && name === g.bomb, up = mine && no === g.sta;
  p.line(u, v, u, v + 2.8); if (two) p.line(u, v + 4, u + 2.8, v + 7.4, u, v + 10.8, u - 2.8, v + 7.4, u, v + 4);
  p.centre(count, u, v + low, TINY); maybe(p, up, name, u, v + low + 7.6, TINY);
  if (g.mav) { if (mine && g.mav.mav === 'e') p.centre(g.mav.code, u, v + low + 15.6, TINY); return; }
  if (mine && g.laser) maybe(p, up && g.code, up && g.code || 'XXXX', u, v + low + 15.6, TINY);      // only the station that is up shows it: page 436
  else if (mine) p.centre(g.rdy && g.qty.includes(no) ? 'RDY' : 'STBY', u, v + low + (up ? 15.6 : 14), TINY);
}
/* a laser bomb: its code on the left, and the programme at the foot (pages 434 and 436) */
function laserStores(p, g) {
  if (g.menu === 'efuz') choices(p, [['OFF', 5], ['INST', 3], ['DLY1', 2], ['DLY2', 1]]);
  else if (g.menu === 'mode') choices(p, [['AUTO', 5], ['FD', 4], ['CCIP', 3], ['MAN', 2]]);
  else { L(p, 5, 'MODE'); L(p, 3, 'EFUZ'); L(p, 1, 'CODE'); }
  R(p, 13, 'STEP'); R(p, 14, 'UFC'); if (g.box) ring(p, RIGHT, PBY[3], 'UFC'); p.centre('PROG', PBX[0], BOT);
  p.centre('PROG 1', 0, 40).line(-13, 44, 13, 44);
  [['MODE', g.mode, 'QTY', '1'], ['MFUZ', 'OFF', 'MULT', '1'], ['EFUZ', g.efuz], ['DRAG', 'FF']].forEach((r, i) => r.forEach((s, j) => p.text(s, [-48, -21, 6, 34][j], 51 + i * 6.8, HAIR)));
}
/* a Maverick: its name, crossed out until it has a lock: pages 441 and 455 */
const crossed = (p, x, y, s, on, out) => { maybe(p, on, s, x, y); const w = wide(s) / 2 + 3; if (out) p.line(x - w, y - 4.6, x + w, y + 4.6).line(x - w, y + 4.6, x + w, y - 4.6); };
export function storesOf(p, g, menu, armed) {
  if (g.mav) {
    crossed(p, PBX[0], TOP, g.bomb, g.sel, g.sel && !g.mav.lock); if (g.sel && g.mav.lock) p.centre('RDY', PBX[0], TOP + 12);
    p.centre(menu, 0, BOT).centre('DATA', PBX[3], BOT).centre('TONE', PBX[1], BOT); R(p, 11, 'GUN'); if (!armed) R(p, 15, 'SIM'); if (g.sel) { R(p, 13, 'STEP'); if (g.mav.mav === 'e') R(p, 14, 'UFC'); }
    return;
  }
  head(p, g); p.centre(menu, 0, BOT).centre('DATA', PBX[3], BOT); if (!armed) R(p, 15, 'SIM');                            // pages 410 and 403
  if (!g.sel) { R(p, 11, 'GUN'); p.centre('TONE', PBX[1], BOT); return; }
  if (g.laser) { R(p, 11, 'GUN'); p.centre('TONE', PBX[1], BOT); return laserStores(p, g); }
  if (g.menu === 'efuz') choices(p, [['OFF', 5], ['INST', 3], ['VT1', 2]]);
  else { mode(p, g); L(p, 3, 'EFUZ'); L(p, 2, 'ERASE'); L(p, 2, g.name, 6); L(p, 1, 'ARM'); }
  R(p, 11, g.name, -6); R(p, 11, 'DSPLY'); if (g.step) R(p, 13, 'STEP');
  if (g.timing) p.text('TIMING ' + g.timing, -84, -83); if (g.cue) p.right(g.cue, 76, -77);
  p.centre('ALN QUAL ' + g.qual, 0, 23).text('EFUZ  ' + g.efuz, -62, 51);
}

/* ---------------- its own two pages ---------------- */
const block = (p, g, rdy) => p.text(`STA ${g.sta}${rdy ? ' RDY' : ''}`, -76, -74, HAIR).text(g.mode + g.pp, -76, -66.6, HAIR).text(g.bomb, -76, -59.2, HAIR);
export function jdam(p, d) {
  const g = d.gps; head(p, g); block(p, g, g.rdy);
  p.centre('TM', PBX[1], BOT).centre(d.menu, 0, BOT);
  if (g.menu === 'rel') choices(p, [['MAN', 5], ['AUTO LOFT', 4], ['FD', 3]]);
  else if (!g.menu) { mode(p, g); L(p, 4, 'MSN'); L(p, 3, 'REL'); L(p, 3, 'TYPE', 6); L(p, 2, 'ERASE'); L(p, 2, g.name, 6); }
  if (g.menu === 'qty') { for (const [s, n] of g.other ? [[2, 11], [8, 14]] : [[2, 11], [3, 12], [7, 13], [8, 14]]) { R(p, n, 'STA' + s); if (g.qty.includes(s)) ring(p, RIGHT, PBY[n - 11], 'STA2'); } R(p, 15, 'RTN'); }
  else { R(p, 11, 'HSI', -6); R(p, 11, 'DCLTR'); if (g.step) R(p, 13, 'STEP'); R(p, 15, 'QTY'); ring(p, RIGHT, PBY[4], 'QTY'); }
  if (g.cue) p.right(g.cue, 76, -77); if (g.tof) p.right(g.tof, 76, -70); if (g.flt) p.right('FLT ' + g.flt, 76, g.tof ? -63 : -70);
  if (g.tof) p.text('TOF ' + g.tof, -27, -33, HAIR);
  p.text('ALN QUAL ' + g.qual, -27, -25, HAIR).text('ON TIME  ' + g.on, -27, -17.4, HAIR).text(`RELEASE  ${g.rel === 'AUTO LOFT' ? 'LOFT' : g.rel}   QTY ${g.n}`, -27, -1, HAIR);
}
export function msn(p, d) {
  const g = d.gps, pp = g.mode === 'PP';
  for (let i = 1; i <= (pp ? 5 : 2); i++) {
    maybe(p, i === g.pp, g.mode + i, PBX[i - 1], TOP);
    if (pp && !(i === 1 && g.at && g.at.whole)) p.line(PBX[i - 1] - 11, TOP - 4, PBX[i - 1] + 11, TOP + 4).line(PBX[i - 1] - 11, TOP + 4, PBX[i - 1] + 11, TOP - 4);
  }
  p.centre(`MISSION:${g.mode}${g.pp}`, 4, -84, HAIR); if (pp) p.centre('LAUNCH POINT', 0, -70, HAIR); else p.centre('O/S TARGET', 2, -17, HAIR);
  block(p, g, 0); p.text(pp ? 'TGT' : 'ORP', -77, -6, HAIR).text('O/S', 11, -6, HAIR);
  if (g.at) g.at.rows.forEach((s, i) => s && p.text(s, -77, 1.8 + i * 7.4, HAIR));
  mode(p, g); L(p, 2, 'UNDF'); L(p, 2, 'HDG', -6 + 12); L(p, 1, 'JPF');
  if (pp) { R(p, 12, 'LP', -6); R(p, 12, 'UFC'); } if (g.step) R(p, 13, 'STEP');
  R(p, 14, pp ? 'TGT' : 'TOO', -6); R(p, 14, 'UFC'); if (g.box) ring(p, RIGHT, PBY[3], 'UFC'); R(p, 15, 'O/S', -6); R(p, 15, 'UFC');
  p.text('TERM', -50, 25, HAIR).text('JPF', -50, 39.4, HAIR);
  [['HDG', '0\u00b0 T'], g.ht === null ? ['ANG', '0\u00b0'] : ['HT', g.ht + ' FT'], ['VEL', '0 FT/SEC'], ['ARM', '0 SEC'], ['DLY', g.efuz]].forEach(([a, b], i) => p.text(a, -14, 25 + i * 7.2, HAIR).right(b, 36, 25 + i * 7.2, HAIR));
  p.centre('RETURN', PBX[1], BOT).centre(d.menu, 0, BOT);
}

/* ---------------- the launch zone on the HSI ----------------
   The circles of the greatest and the least range round the target, and the wedge towards you, of which alone is left once you are in it. The rose is as many miles in radius as the
   scale says. What would run off the page is left out */
export function zones(p, z, scale, mid, rose) {
  const k = rose / scale, a = z.at[0] * Math.PI / 180, x = Math.sin(a) * z.at[1] * k, y = mid - Math.cos(a) * z.at[1] * k, on = (u, v) => Math.abs(u) < 84 && v > -86 && v < 74;
  const arc = (r, from, to) => { let old = null; for (let i = 0, n = Math.max(6, Math.ceil((to - from) / 6)); i <= n; i++) { const q = (from + (to - from) * i / n) * Math.PI / 180, e = [x + Math.sin(q) * r * k, y - Math.cos(q) * r * k]; if (old && on(...old) && on(...e)) p.line(...old, ...e); old = e; } };
  if (z.rings) for (const r of z.rings) arc(r, 0, 360);
  if (z.wedge) { const back = z.at[0] + 180, [near, far] = z.wedge; arc(near, back - 46, back + 46); arc(far, back - 46, back + 46);
    for (const s of [-46, 46]) { const q = (back + s) * Math.PI / 180, e = r => [x + Math.sin(q) * r * k, y - Math.cos(q) * r * k]; if (on(...e(near)) && on(...e(far))) p.line(...e(near), ...e(far)); } }
  for (let r = 0; r < z.at[1]; r += scale / 16) { const e = q => [x + (0 - x) * q, y + (mid - y) * q], u = e(r / z.at[1]), v = e(Math.min(1, (r + scale / 34) / z.at[1])); if (on(...u) && on(...v)) p.line(...u, ...v); }      // the course to it
  if (on(x, y)) p.ring(x, y, 1.6);
}

/* ---------------- the pod ---------------- */
const FILM = [-106, -106, 212, 182];
/* The video is green on these displays. The marks over it are the page's own */
export function film(c, ox, oy, d, up) {
  const box = [ox + FILM[0], oy + FILM[1], FILM[2], FILM[3]];
  c.save(); c.globalAlpha = up; podPicture(c, box, d, { cross: false, brackets: 0, gate: false, corners: true });
  c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(52,196,44)'; c.fillRect(...box); c.restore();
}
export function flir(p, d) {
  const q = d.pod, MX = 0, MY = FILM[1] + FILM[3] / 2, f = SMALL;
  p.centre(q.nar ? 'NAR' : 'WIDE', PBX[0], TOP).centre('FRZ', PBX[2], TOP);
  p.text(q.state, -98, -88, f); if (q.cold) p.line(-99, -92, -83, -84).line(-99, -84, -83, -92).text('NOT TIMED OUT', -98, -81, f); else if (q.track) p.text(q.track, -98, -81, f);
  p.centre(q.side, 0, -89, f); p.dot(Math.max(-70, Math.min(70, q.az * .7)), -82).ring(Math.max(-70, Math.min(70, q.az * .7)), -82, 1.4);
  if (q.own) p.line(88, -101, 92, -97, 88, -93, 84, -97, 88, -101).dot(88, -97);
  if (q.at) { p.text(q.at[0], -84, -72, f).text(q.at[1], -84, -64, f).right(q.at[2], -38, -56, f); }
  p.text('\u2191', LEFT - 2, PBY[0] + 10, f).down('ZOOM', LEFT, PBY[1]).text('\u2193', LEFT - 2, PBY[2] - 10, f).text('Z' + q.z, LEFT + 8, PBY[1], f);
  L(p, 1, q.ccd ? 'FLIR' : 'CCD'); R(p, 12, 'RTCL'); ring(p, RIGHT, PBY[1], 'RTCL'); if (!q.dsg) { R(p, 13, 'VVSLV'); if (q.vv) ring(p, RIGHT, PBY[2], 'VVSLV'); } R(p, 14, 'UFC'); if (q.box) ring(p, RIGHT, PBY[3], 'UFC'); R(p, 15, 'GRAY'); if (q.trig) R(p, 11, 'TRIG');
  if (q.laser) p.centre(q.laser, 0, -81, f); if (q.count) p.right(q.count, 90, 6, f);
  p.text(q.el, -84, -4, f); if (q.tgt) p.right(q.tgt, 90, 17, f); p.right('CODE', 90, 31, f).right(q.code || '1688', 90, 37.5, f);
  p.right(q.ias, -62, 82, f).right(q.mach, -62, 89, f).right(q.alt, 92, 82, f).centre('1688', PBX[3], 91, f).centre('LST', PBX[3], BOT, f).centre('DCLTR', PBX[4], BOT, f).centre(d.menu, 0, BOT, f);
  /* level flight, in the circle at the lower left */
  p.ring(-62, 45, 25, 90, 270); for (let a = 90; a <= 270; a += 30) { const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180); p.line(-62 + s * 25, 45 + c * 25, -62 + s * 29, 45 + c * 29); } p.ring(-62, 45, 2).line(-69, 45, -64, 45).line(-60, 45, -55, 45);
  if (!q.look) return;
  const arm = q.track ? 30 : 15, gap = q.track ? 4 : 5;
  if (q.track === 'PTRK') p.line(MX - 5, MY - 5.5, MX - 5, MY + 5.5).line(MX + 5, MY - 5.5, MX + 5, MY + 5.5).line(MX - 16, MY, MX - 5, MY).line(MX + 5, MY, MX + 16, MY);
  else p.line(MX - arm, MY, MX - gap, MY).line(MX + gap, MY, MX + arm, MY).line(MX, MY - arm, MX, MY - gap).line(MX, MY + gap, MX, MY + arm);
  if (!q.nar) for (const a of [-1, 1]) for (const b of [-1, 1]) p.line(MX + a * 26, MY + b * 20, MX + a * 26, MY + b * 26, MX + a * 20, MY + b * 26);
  if (q.dsg && !q.track) p.line(MX, MY - 7, MX + 7, MY, MX, MY + 7, MX - 7, MY, MX, MY - 7);
}

/* ---------------- the Mavericks' own pages ---------------- the seeker's picture of the IR one (pages 441 and 446), the search of the laser one (pages 455 and 459) */
export function seekerFilm(c, ox, oy, d, up) {
  const box = [ox - 92, oy - 92, 184, 184];
  c.save(); c.globalAlpha = up; seekerPicture(c, box, d, { cross: 0, marks: [], brackets: 0, pointer: null });
  c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgb(52,196,44)'; c.fillRect(...box); c.restore();
}
export function mavPage(p, d) {
  const q = d.mav; if (!q) return;
  crossed(p, PBX[0], TOP, q.bomb, q.sel, !q.lock);
  p.text('STA ' + q.sta, -76, -76, SMALL); if (q.lock) p.text('RDY', -76, -84, SMALL); if (q.timing) p.text('TIMING ' + q.timing, -76, -68, SMALL);
  p.right(q.caged ? 'CAGED' : 'UNCAGED', 78, -76, SMALL); if (q.rng) p.right('IN RNG', 78, -68, SMALL); if (q.ttmr !== null) p.right(q.ttmr + ' TTMR', 78, -68, SMALL);
  if (q.own) p.line(88, -101, 92, -97, 88, -93, 84, -97, 88, -101).dot(88, -97);
  for (const [s, n] of [['INST', 5], ['DLY1', 4], ['DLY2', 3]]) { L(p, n, s); if (q.fuze === s) ring(p, LEFT, PBY[5 - n], s); }
  R(p, 13, 'STEP'); p.centre(d.menu, 0, BOT);
  if (q.mav === 'f') {
    R(p, 15, 'FOV'); L(p, 1, 'SHIP'); p.centre('WHT', PBX[0], BOT).centre('TRACK', PBX[0], 83, SMALL);
    if (q.caged) p.line(-90, 0, -6, 0).line(6, 0, 90, 0).line(0, -84, 0, -6).line(0, 6, 0, 84);
    else { p.line(-90, 0, -10, 0).line(10, 0, 90, 0).line(0, -84, 0, -10).line(0, 10, 0, 84); if (q.lock) p.box(-9, -9, 18, 18); if (q.x || q.y) p.line(q.x - 9, q.y, q.x + 9, q.y).line(q.x, q.y - 9, q.x, q.y + 9); }
    for (const y of [15, 33, 51]) p.line(-8, y, 8, y);
    if (!q.narrow) for (const a of [-1, 1]) for (const b of [-1, 1]) p.line(a * 55, b * 55 - b * 9, a * 55, b * 55, a * 55 - a * 9, b * 55);
    return;
  }
  R(p, 14, 'UFC'); if (q.box) ring(p, RIGHT, PBY[3], 'UFC');
  for (let a = 0; a < 360; a += 12) { const s = Math.sin(a * Math.PI / 180) * 46, c = Math.cos(a * Math.PI / 180) * 46; p.dot(3 + s, -5 + c); }
  for (let v = -40; v <= 40; v += 8) p.dot(3 + v, -5).dot(3, -5 + v);
  const X = 3 + q.x, Y = -5 + q.y; if (q.found) p.box(X - 5, Y - 5, 10, 10); else p.line(X - 4, Y - 4, X + 4, Y + 4).line(X - 4, Y + 4, X + 4, Y - 4);
  p.line(-7, 56, 12, 56); p.text('CODES', 52, 26, HAIR); q.stations.forEach((n, i) => p.text(`${n} ${q.code}`, 52, 34 + i * 7, HAIR));
}
/* ground moving target, pages 450 and 451: you are at the foot, each brick as far up as he is off */
const FOOT = [-2, 78], TALL = 164;
const spot = ([nm, az], scale) => [FOOT[0] + Math.sin(az * Math.PI / 180) * nm / scale * TALL, FOOT[1] - Math.cos(az * Math.PI / 180) * nm / scale * TALL];
export function gmt(p, d) {
  const q = d.rdr;
  p.text('OPR', -99, -88, SMALL).text(q.mode, -101, -68, SMALL); if (q.track) p.centre('TRACK', FOOT[0], FOOT[1] + 6, SMALL); else { p.centre('INTL', PBX[0], TOP).centre('EXP2', PBX[1], TOP).centre('EXP3', PBX[2], TOP).centre('PEN', PBX[3], TOP); p.box(PBX[3] - 12, TOP - 4.6, 24, 9.2); }
  p.right(String(q.scale), 95, -84, SMALL); if (q.own) p.line(88, -101, 92, -97, 88, -93, 84, -97, 88, -101).dot(88, -97);
  for (const f of [1, .75, .5, .25]) p.ring(FOOT[0], FOOT[1], TALL * f, -33, 33);
  for (const a of [-60, -30, 0, 30, 60]) { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), far = Math.min(TALL, Math.abs(s) > .01 ? 86 / Math.abs(s) : TALL); if (Math.abs(a) <= 30) p.line(FOOT[0] + s * 16, FOOT[1] - c * 16, FOOT[0] + s * far, FOOT[1] - c * far); }
  if (q.mode !== 'GMT') return;
  const w = (q.sweep * 2 - 1) * 33 * Math.PI / 180; p.line(FOOT[0], FOOT[1], FOOT[0] + Math.sin(w) * TALL, FOOT[1] - Math.cos(w) * TALL);
  for (const b of q.bricks) { const [x, y] = spot(b, q.scale); for (const o of [-1, -.3, .3, 1]) p.line(x - 5, y + o * 1.6, x + 5, y + o * 1.6); }
  if (q.track) { const [x, y] = spot(q.bricks[0], q.scale), a = q.lean * Math.PI / 180; p.line(x, y, x + Math.sin(a) * 13, y - Math.cos(a) * 13).right(String(q.speed), x - 9, y, SMALL).text(q.hdg + '\u00b0', x + 9, y, SMALL); }
  p.centre('MENU', 0, BOT);
}
export function gmtTdc(p, d) { const q = d.rdr; if (!q.tdc || q.mode !== 'GMT') return; const [x, y] = spot(q.tdc, q.scale); p.line(x - 8, y - 6, x - 8, y + 6).line(x + 8, y - 6, x + 8, y + 6); }
