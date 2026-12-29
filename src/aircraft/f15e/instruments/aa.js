/* ============================================================
   F-15E STRIKE EAGLE · THE FIGHT, DRAWN
   The symbols of the HUD in A/A, the radar page and the armament page: for glass.js, which has the glass they are on.
   What they show comes from combat.js as plain values. Where each mark is, how big and in which form was measured on the HUD and display
   pictures of Chuck's F-15E guide, pages 696 to 754.
   ============================================================ */
import { line, path, ring, solid, words } from './ink.js';

const RAD = Math.PI / 180;
/* shoot: six points */
export const star = (c, x, y, r) => { for (const a of [0, 60]) { c.save(); c.translate(x, y); c.rotate(a * RAD); path(c, [[0, -r], [r * .87, r / 2], [-r * .87, r / 2]]); c.stroke(); c.restore(); } };
/* and for an AIM-7 an open triangle */
const cue = (c, n, x, y, k) => { if (n === 1) star(c, x, y, 8 * k); else if (n === 2) { path(c, [[x, y - 8 * k], [x - 7.5 * k, y + 7 * k], [x + 7.5 * k, y + 7 * k]]); c.stroke(); } };
/* a locked target on the radar page: five points */
const five = (c, x, y, r) => { path(c, Array.from({ length: 10 }, (_, i) => { const a = i * 36 * RAD, q = i % 2 ? r * .42 : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; })); c.stroke(); };
const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const dashed = (c, x, y, r, n) => { for (let i = 0; i < n; i++) ring(c, x, y, r, i * 360 / n, i * 360 / n + 160 / n); };

/* ---------------- the HUD ----------------
   In the pixels of the photo `hud`: 21.5 to a degree, and everything counted from the gun cross. The nose, W, is two degrees under it */
const PX = 21.5, X = v => 895 + v * PX, Y = v => 371 - v * PX, R = v => v * PX, NOSE = -2;
export function fightSymbols(c, d, arm, T, nm, bull) {
  const w = (s, x, y, o) => words(c, s, x, y, { ...T, align: 'left', ...o }), thin = c.lineWidth;
  if (arm) { path(c, [[X(0), Y(.31)], [X(.31), Y(0)], [X(0), Y(-.31)], [X(-.31), Y(0)]]); c.stroke(); line(c, [X(-.39), Y(0)], [X(.39), Y(0)]); line(c, [X(0), Y(.39)], [X(0), Y(-.39)]); }
  if (!d.gun) line(c, [883, 411], [887, 411], [891, 417], [895, 411], [899, 417], [903, 411], [907, 411]);
  w(d.says, 713, 541);
  const lock = d.rng !== undefined;
  /* the block at the right */
  if (d.unc || d.asp) w(d.unc ? 'UNC' : d.asp, d.unc || d.asp.length > 2 ? 1068 : 1075, d.unc && !lock ? 523 : 527);
  if (d.sight) w(d.sight, 1074, 541);
  if (lock) { w(d.alt.padStart(4), 1016, 527); w('R ' + d.rng.toFixed(1).padStart(4), 1016, 555); if (d.sec) { w(d.sec[0] && d.sec[0] + ' SEC', 1016, 570); w(d.sec[1] && d.sec[1] + '      SEC', 1016, 584); } }
  else w('N ' + nm.toFixed(1).padStart(5), 1016, 555);
  w(bull, 1016, 614);

  /* the gun: the funnel with its three pippers, or the reticle once the radar has him */
  if (d.funnel) { c.setLineDash([5.4, 2.2]); for (const s of [-1, 1]) line(c, ...d.funnel.map(([x, y, h]) => [X(x + s * h), Y(y)])); c.setLineDash([]); }
  if (d.pips) for (const [x, y] of d.pips) ring(c, X(x), Y(y), 1.6);
  if (d.ret) {
    const [x, y] = [X(d.ret[0]), Y(d.ret[1])], r = R(1.4);
    ring(c, x, y, r); disc(c, x, y, 1.4); for (let a = 0; a < 360; a += 30) line(c, ...[r, r + (a % 90 ? 4.7 : 6)].map(q => [x + Math.sin(a * RAD) * q, y - Math.cos(a * RAD) * q]));
    if (d.fire) { path(c, [[x - 3.4, y - 2.6], [x + 3.4, y - 2.6], [x, y + 3.6]]); c.stroke(); }
    if (d.gds) { const [part, ex, ey] = d.gds, a = part * 360, s = Math.sin(a * RAD), k = Math.cos(a * RAD); c.lineWidth = 2.8; ring(c, x, y, r - 2, -90, a - 90); line(c, [x + s * r, y - k * r], [x + s * (r - 8), y - k * (r - 8)]); c.lineWidth = 1.8; line(c, [X(0), Y(0)], [X(ex * 14.5), Y(ey * 14.5)]); c.lineWidth = thin; }
  }
  /* the seeker: what it can see, and where it looks */
  if (d.view) ring(c, X(0), Y(-2.65), R(1.6));
  if (d.eye) ring(c, X(d.eye[0]), Y(d.eye[1]), R(.72));
  /* where the radar looks for somebody to lock */
  if (d.look === 'ss') ring(c, X(0), Y(-5.9), R(8.9)); if (d.look === 'bst') ring(c, X(0), Y(NOSE), R(2)); if (d.look === 'lr') ring(c, X(0), Y(NOSE), R(1.25)); if (d.look === 'vts') line(c, [X(0), Y(NOSE)], [X(0), Y(12)]);
  if (d.dog) dashed(c, X(0), Y(NOSE), R(5.95), 16);                                                                 // no lock: what an AIM-120 itself would see
  if (!lock) return;

  if (d.ring) (d.dash ? dashed : ring)(c, X(0), Y(NOSE), R(d.ring), ...(d.dash ? [d.ring > 3 ? 16 : 10] : []));
  if (d.tail) { const [s, k] = d.tail, r = d.ring || .2; line(c, ...[r, r + 1.45].map(q => [X(s * q), Y(NOSE + k * q)])); }           // his aspect: up is his tail, down is hot
  if (d.near !== undefined) { const a = d.near * 360, r = R(1.6), s = Math.sin(a * RAD), k = Math.cos(a * RAD); ring(c, X(0), Y(NOSE), r, -90, a - 90); line(c, [X(0) + s * r, Y(NOSE) - k * r], [X(0) + s * (r + R(.38)), Y(NOSE) - k * (r + R(.38))]); }
  if (d.box) { const [x, y] = [X(d.box[0]), Y(d.box[1])], h = R(1.45) / 2; c.strokeRect(x - h, y - h, 2 * h, 2 * h); c.lineWidth = thin * .8; cue(c, d.shoot, x, y + R(1.23), .95); c.lineWidth = thin; }
  if (d.dot) disc(c, X(d.dot[0]), Y(d.dot[1]), 2.7);

  /* the range scale, with his mark on it and how fast you close */
  const x = X(3.97), at = v => Y(-7.85 + 6.88 * v / d.scale), top = at(d.scale);
  line(c, [x + 6.5, top], [x, top], [x, at(0)], [x + 6.5, at(0)]); for (const v of [.25, .5, .75]) line(c, [x, at(d.scale * v)], [x + 6.5, at(d.scale * v)]);
  w(d.scale, x, top - 10.5, { align: 'center' }); w(d.scale / 2, x + 13, at(d.scale / 2), {});
  if (d.at <= d.scale) { const y = at(d.at); line(c, [x - 7, y - 4], [x - .5, y], [x - 7, y + 4]); w(d.vc, x - 13, y, { align: 'right' }); }
  if (d.zone) zone(c, d.zone, x, v => v <= d.scale ? at(v) : null, top, 1.4);
}
/* What the missile can do, on a range scale. Off the scale the triangle and the ring wait at its top. An AIM-9 has the two bars and a bracket with thick ends */
function zone(c, z, x, at, top, k, flip = 1) {
  const thin = c.lineWidth, e = v => x + v * flip, hot = !z.aero, bar = (y, w = 2.8) => { if (y === null) return; c.lineWidth = w; line(c, [e(1.5), y], [e(12), y]); c.lineWidth = thin; };
  if (z.aero) { const y = at(z.aero) ?? top; path(c, [[x, y - 3.4 * k], [x - 3.3 * k, y + 3.3 * k], [x + 3.3 * k, y + 3.3 * k]]); c.stroke(); ring(c, x, at(z.opt) ?? top, 3.6 * k); }
  bar(at(z.pi));
  if (z.turn && at(z.turn) !== null) { const y = at(z.turn); solid(c, [e(1), y], [e(12), y - 3], [e(12), y + 3]); }
  const a = at(z.run) ?? top, b = at(z.min);
  if (b !== null) { line(c, [e(1.5), a], [e(11), a], [e(11), b], [e(1.5), b]); if (hot) { bar(a); bar(b); bar(at(z.bar)); } }
}

/* ---------------- the pages ---------------- 480 by 480. P is glass.js's pen: P.w writes in the ink of the display */
const L = 52, U = 50, E = 435, F = 427, MX = 243, MY = 238.5, HUDPX = 14.6;
export function radarPage(c, d, P) {
  const px = v => MX + v * 3.19, py = v => F - v / d.range * 377, l = { align: 'left' }, r = { align: 'right' }, B = { h: 10.6, w: 6.2, p: 8.3, thick: 1.5 }, w = (s, x, y, o) => P.w(s, x, y, { ...B, ...o }), small = { h: 9.2, w: 5, p: 6.8 };
  w(d.hdg, 43, 19); w('CHAN A1', 128, 16); w('E-1', 242, 20); w('E-2', 318, 20); w('E-3', 391, 20); w(d.range, 459, 36, r); if (d.foot) w(d.foot, 51, 35, r);
  for (const [s, x, y] of [['COR', 18, 82], ['EL', 18, 161, 1], ['FS', 18, 232, 1], ['SL', 17, 376], ['RCD', 469, 297]]) if (s.length === 3 || s === 'SL') [...s].forEach((t, i) => w(t, x, y + i * 13.5)); else w(s, x, y);
  w(d.lock ? d.on ? 8 : 6 : d.word.endsWith('HI') ? 6 : 8, 18, 175); w('1', 18, 246); ['GM', 'ME', 'TD', 'R'].forEach((s, i) => w(s, 20, 287 + i * 15.4, { h: 9, w: 5.4, p: 8.6 })); w('M', 469, 382);
  if (d.st !== 'on') [...{ stby: 'STBY', off: 'OFF' }[d.st]].forEach((t, i) => w(t, 451, 348 + i * 13.2));
  c.strokeRect(L, U, E - L, F - U);
  for (const [i, x] of [147.5, MX, 339].entries()) if (i === 1) { line(c, [x, U], [x, 192]); line(c, [x, 284], [x, F]); } else line(c, [x, U], [x, F]);
  for (const [i, y] of [144, MY, 333].entries()) if (i === 1) { line(c, [L - 7, y], [197, y]); line(c, [289, y], [E + 7, y]); } else line(c, [L - 7, y], [E + 7, y]);
  for (const x of [179, 211, 275, 307]) line(c, [x, F], [x, F - 8]); for (const y of [175, 207, 270, 301]) line(c, [L, y], [L - 7, y]);
  c.save(); if (d.acqAlt) { const [x, y] = [px(d.acq[0]) + 16, py(d.acq[1]) - 15]; c.beginPath(); c.rect(0, 0, 480, 480); c.rect(x, y, 22, 30); c.clip('evenodd'); }                                 // not through the two heights beside the bars
  c.translate(MX, MY); c.rotate(-d.bank * RAD); c.translate(0, d.pitch * 1.6); line(c, [-110, 8], [-110, 0], [-21, 0]); line(c, [21, 0], [110, 0], [110, 8]); c.restore();         // the horizon
  w(`G ${String(d.tas).padStart(3)} ${d.bull}`, 64, 442, l); w('T ' + String(d.tas).padStart(3), 411, 442, r);
  w('HI', 95, 458); c.strokeRect(69, 450, 51, 16); w('RGH', 167, 458); w('VCTR', 242, 458); w(d.tws ? 'AUTO' : 'ENTER', 391, 458); if (d.tws) { w('SORT', 317, 458); if (d.auto) c.strokeRect(367, 450, 48, 16); }
  if (d.cmd) { c.lineWidth = 3; for (const x of [134, 208, 278, 352]) line(c, [x, 451], [x, 465]); c.lineWidth = 1.7; }        // the page is in command
  if (d.st !== 'on') return;
  w(d.word, d.tws ? 63 : d.word === 'HI' || d.word === 'BST' || d.word === 'GUN' ? 87 : 72, 413, l);
  /* where the antenna looks: at him, or to and fro across what it searches */
  const over = (d.sweep < 12 ? d.sweep : 23 - d.sweep) / 5.5 - 1, look = d.tws ? (d.rim[0] + d.rim[1]) / 2 + over * (d.rim[1] - d.rim[0]) / 2 : d.lock ? d.lock[0] : (d.acq && d.scan < 60 ? d.acq[0] : 0) + over * d.scan * .97, s = px(Math.max(-58, Math.min(58, look)));
  line(c, [s - 4, F - 7], [s, F - 1], [s + 4, F - 7]);
  if (!d.lock && d.scan >= 30) { for (const v of [-d.scan, d.scan]) ring(c, px(v), F, 5); ring(c, L, 176, 5); ring(c, L, 247, 5); if (d.acqAlt && d.scan === 30) [176, 248].forEach((y, i) => w(d.acqAlt[i], L + 11, y, { ...small, align: 'left' })); }
  if (!d.lock || d.on) line(c, [L + 7, MY - 5], [L, MY], [L + 7, MY + 5]);
  const bars = (x, y) => { for (const v of [-8.5, 8.5]) line(c, [x + v, y - 8.5], [x + v, y + 8.5]); };
  /* track while scan, page 748: how far it looks to each side and how high, a block for one that is only seen, and a small square with a line for one that is followed too */
  if (d.tws) {
    for (const v of d.rim) ring(c, px(v), F, 5); [MY - 30, MY + 22].forEach((y, i) => { ring(c, L, y, 5); w(d.high[i], L + 10, y, l); });
    for (const [az, rng] of d.see) c.fillRect(px(az) - 4, py(rng) - 3.5, 8, 7);
    for (const [az, rng, u, v, alt] of d.sdt) { const x = px(az), y = py(rng); c.strokeRect(x - 4, y - 3.5, 8, 7); line(c, [x + u * 5, y + v * 5], [x + u * 31, y + v * 31]); w(alt, x, y + (v < 0 && Math.abs(u) < .6 ? 16 : -16), small); }
  }
  if (d.acq && (d.lock || d.scan >= 30)) { const [x, y] = [px(d.acq[0]), py(d.acq[1])]; bars(x, y); if (d.acqAlt) { w(d.acqAlt[0], x + 27, y - 7.5); w(d.acqAlt[1], x + 27, y + 7.5); } }
  if (!d.lock) {                                                                                                                 // a contact: point down is hot
    for (const [az, rng, cold, alt] of d.see) { const x = px(az), y = py(rng), k = cold ? -1 : 1; solid(c, [x - 5, y - 4.5 * k], [x + 5, y - 4.5 * k], [x, y + 4.5 * k]); if (Math.abs(az - d.acq[0]) < 3 && Math.abs(rng - d.acq[1]) < 2.5) w(alt, x - 17, y, { ...small, align: 'right' }); }
    return;
  }
  const x = px(d.lock[0]), y = py(d.lock[1]);
  w(d.data[0], 72, 38, l); w(d.data[1], 113, 38, l); w(d.data[2], 157, 38, r);
  five(c, x, y, 9); line(c, [x + d.dir[0] * 9, y + d.dir[1] * 9], [x + d.dir[0] * 33, y + d.dir[1] * 33]); w(Math.round(+d.alt.split('-')[0]), x, y + (d.dir[1] < 0 && Math.abs(d.dir[0]) < .6 ? 19 : -19), small);
  if (d.on) bars(x, y);
  w(d.vc, 416, y, r); line(c, [E - 8, y - 5], [E, y], [E - 8, y + 5]); line(c, [L + 7, MY - 5], [L, MY], [L + 7, MY + 5]); w(d.alt, L + 13, MY, { ...small, align: 'left' });
  if (!d.dot) { if (d.gun) disc(c, MX, MY, 3); return; }
  if (d.ring) (d.dash ? dashed : ring)(c, MX, MY, d.ring * HUDPX, ...(d.dash ? [d.ring > 3 ? 16 : 10] : []));
  const [a, b] = [MX + Math.max(-12, Math.min(12, d.dot[0])) * HUDPX, MY - Math.max(-12, Math.min(12, d.dot[1])) * HUDPX]; disc(c, a, b, 3); line(c, [a - 6.5, b], [a + 6.5, b]); line(c, [a, b - 6.5], [a, b + 6.5]);
  zone(c, d.zone, E, v => v <= d.range ? py(v) : null, U, 1.4, -1);
  if (d.sec[0].trim()) w(d.sec[0][0] === ' ' ? d.sec[0].trim().padStart(2, '0') : d.sec[0].replace(' ', '0'), 268, 442); if (d.sec[1].trim()) w(d.sec[1].trim(), 309, 38);
  cue(c, d.shoot, 242, 439, .95);
}

/* where each hangs on the armament page */
const SPOT = { fl: [200, 88], fr: [268, 88], lo: [126, 220], li: [181, 220], ri: [288, 220], ro: [344, 220], rl: [201, 311], rr: [269, 311] };
export function storesPage(c, d, P) {
  const l = { align: 'left' }, r = { align: 'right' }, B = { h: 10.6, w: 6.2, p: 8.3, thick: 1.5 }, w = (s, x, y, o) => P.w(s, x, y, { ...B, ...o });
  w(d.rate, 7, 89, l); w(d.rounds + 'P', 7, 102, l); w('MODS', 7, 385, l); w('TM', 463, 89, r); w('PWR', 463, 102, r); w('A/G', 465, 312, r); w('MENU', 465, 385, r);
  if (d.mrm) { w('SAUT', 7, 161, l); w('UNK', 7, 175, l); w('RAUT', 7, 233, l); w('UNK', 7, 247, l); w('1/1', 7, 312, l); }
  w('A/G CMBT', 400, 107); w('A/A CMBT', 400, 128); if (d.aa) c.strokeRect(362, 117, 76, 23);
  line(c, [184, 98], [33, 263], [67, 335], [108, 326], [d.load.rl ? 180 : 286, 326]); line(c, [286, 98], [438, 263], [404, 334], [362, 325], [286, 325]);              // the jet, seen as a plan
  if (!d.load.fl && !d.load.fr) line(c, [184, 98], [200, 80], [270, 80], [286, 98]);
  for (const [n, [kind, says]] of Object.entries(d.load)) { const [x, y] = SPOT[n]; w(says, x, y); w(kind, x, y + 19); if (n === d.next) { c.strokeRect(x - 18, y - 11, 36, 20.5); c.strokeRect(x - 18, y + 9.5, 36, 20.5); } }
}
