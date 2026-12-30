/* ============================================================
   AV-8B · INSTRUMENTS · THE HUD IN A/G
   What glass.js draws in flight, drawn for the A/G master mode: d.ag, from hudMarks() in ../runs.js. Measured on the pictures of the guide's pages 237 to 292, and kept in the pixels of the view `fight` like the rest: 26 to
   a degree, the nose of the jet at 961, 104. Places are in degrees of the nose. The words stand where they do in the other modes; what is named here by its height is counted from the gun cross, as the guide's pictures were measured.

     bomb   the marker, a line of dashes down from it, and at its end the CCIP cross: a bar with a gap and a leg, no arm upwards. Broken, it only waits at the foot of the glass, and then the thick bar stands on the line
            as far over it as the true point is under it (239). four strokes: they have gone (237, 260)
     tray   the pull-up cue for the height typed behind PUC; arrow: the ground proximity warning
     ring   for the gun and for rockets: the dot is where they land, the thick part is the range. It runs back from the full round to 12 o'clock, past the two forks, which are the greatest and the least range (276, 291)
     line   the bomb fall line of a release by the computer: one whole line through him, from the top of the glass to its foot. cue: the bar on it, that comes down to the marker. sec: seconds to the release (243, 257, 271)
     pod    the eight-sided ring where the pod looks (205, 256). L: its laser, blinking while it fires (199)
     tv     the TV in the nose: a dot in the marker while it looks where you fly, an oblong on the place it has, larger and with four ticks while it is moved (175, 176, 248)
     sa     the circle of the Sidearm with its four ticks, broken as long as it is caged (294)
     mav    the Maverick: the count, its name, in a box while the stick works it, U for uncaged; a second ring round the marker as long as it looks along that; a square with four ticks on whoever it has locked on to; IN RNG (298, 308, 309). For the laser one an X where it looks, and a plain square on the spot it has found (314, 322, 323)
     t0     what is designated: a diamond with a dot, four corners when it is off the glass. wp: the waypoint that is selected, a circle. tick: where that lies, beside the caret under the heading
     jd     the JDAM (338 to 341): on: the circle, with the triangle at its foot, the most it can go; min: the one for the least, degrees from the top; end: the thick bow, that has run up to there; dot: how far to the side the
            point lies; n: N or T, and behind it the points, large in range; cent: how near to the best place; turn: the arrow through the marker, with that many degrees to go
   Drawing tools come from glass.js, handed over: the two files must not need each other.
   ============================================================ */
const RAD = Math.PI / 180, X0 = 961, Y0 = 104, DEG = 26, CROSS = -2.06;
const at = p => [X0 + p.x * DEG, Y0 - p.y * DEG], from = y => Y0 - (y + CROSS) * DEG;
const go = (c, r, a) => [Math.sin(a * RAD) * r, -Math.cos(a * RAD) * r];

function bombLine(c, line, fpm, q) {
  const [x, y] = at(fpm), [X, Y] = at(q), l = Math.hypot(X - x, Y - y), a = Math.atan2(Y - y, X - x); c.save(); c.translate(x, y); c.rotate(a); c.lineWidth = 1.6; c.setLineDash([15.6, 7]); line(c, [6, 0], [l, 0]); c.setLineDash([]); c.restore();
  c.save(); c.translate(X, Y); c.rotate(a - Math.PI / 2); c.lineWidth = 1.7;
  if (q.dash) { for (const f of [-1, 1]) { line(c, [f * 4.5, 0], [f * 11, 0]); line(c, [f * 14, 0], [f * 20.5, 0]); } line(c, [0, 5], [0, 10]); line(c, [0, 13], [0, 18.5]); } else { line(c, [-20.5, 0], [-4, 0]); line(c, [4, 0], [20.5, 0]); line(c, [0, 1], [0, 18]); }
  c.restore(); return a - Math.PI / 2;
}
function ringMark(c, line, r) {
  const [x, y] = at(r), R = 1.25 * DEG; c.save(); c.translate(x, y);
  c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke();
  const e = Math.min(359.9, r.end); if (e > .5) { c.save(); c.lineCap = 'butt'; c.lineWidth = 5.4; c.beginPath(); c.arc(0, 0, R - .6, -Math.PI / 2, (e - 90) * RAD); c.stroke(); for (const a of e > 359 ? [0] : [0, e]) { c.save(); c.rotate(a * RAD); c.fillRect(-3, -R - 3.6, 6, 8.4); c.restore(); } c.restore(); }
  const tick = (a, l) => line(c, go(c, R + 4, a), go(c, R + 4 + l * DEG, a)); tick(0, .5); tick(270, .65); tick(315, .5);
  if (r.forks) for (const a of r.forks) for (const s of [-1, 1]) { const p = go(c, R + 1, a), q = go(c, .75 * DEG, a + s * 14); line(c, p, [p[0] + q[0], p[1] + q[1]]); }
  c.beginPath(); c.arc(0, 0, 1.6, 0, 7); c.fill(); c.restore();
}
function diamond(c, line, p) {
  const [x, y] = at(p), r = .625 * DEG, P = [[0, -r], [r, 0], [0, r], [-r, 0]].map(([a, b]) => [x + a, y + b]); c.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], m = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; if (p.out) { line(c, a, m(.32)); line(c, m(.68), b); } else line(c, a, b); }
  c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill();
}
function octagon(c, line, p) { const [x, y] = at(p), r = .65 * DEG / Math.cos(Math.PI / 8); c.lineWidth = 1.4; line(c, ...Array.from({ length: 9 }, (_, i) => go(c, r, i * 45 + 22.5)).map(([a, b]) => [x + a, y + b])); c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill(); }
/* 48 pixels to a degree on page 298: the name's box 1.75 x .76, the square .73, its ticks .13 */
function mavMarks(c, line, ring, N, m, f) {
  const y = from(-4.65), x = v => X0 + v * DEG; N(m.n, x(4.18), y, { align: 'right' }); N(m.name, x(5.42), y); if (m.box) { c.lineWidth = 1.4; c.strokeRect(x(4.55), y - .38 * DEG, 1.75 * DEG, .76 * DEG); } if (m.u) N('U', x(6.75), y);
  if (m.rng) N('IN RNG', x(6.3), from(-5.42), { align: 'right' }); c.lineWidth = 1.4; if (m.ring) ring(c, ...f, .32 * DEG);
  if (m.lock) { const [X, Y] = at(m.lock), r = .365 * DEG, t = r - .13 * DEG; c.strokeRect(X - r, Y - r, 2 * r, 2 * r); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, [X + a * r, Y + b * r], [X + a * t, Y + b * t]); }
  if (m.eye) { const [X, Y] = at(edge(m.eye)), r = .375 * DEG; line(c, [X - r, Y - r], [X + r, Y + r]); line(c, [X - r, Y + r], [X + r, Y - r]); } if (m.spot) { const [X, Y] = at(edge(m.spot)), r = .3 * DEG; c.strokeRect(X - r, Y - r, 2 * r, 2 * r); }
}
/* 44 pixels to a degree on page 340, 36.4 on 339 */
function jdam(c, line, ring, B, N, d, [fx, fy]) {
  const x = X0, y = from(-.62), R = 2.38 * DEG, tri = a => { c.save(); c.translate(x, y); c.rotate(a * RAD); line(c, [0, -R - 1.6], [.285 * DEG, -R - .6 * DEG - 1.6], [-.285 * DEG, -R - .6 * DEG - 1.6], [0, -R - 1.6]); c.restore(); };
  c.lineWidth = 1.5; if (d.on) { ring(c, x, y, R); tri(180); } if (d.min) tri(d.min);
  if (d.end) { const r = 2.12 * DEG, e = Math.min(359.9, d.end); c.save(); c.lineCap = 'butt'; c.lineWidth = 2.7; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, (e - 90) * RAD); c.stroke(); for (const a of [0, e]) { const p = go(c, 2.06 * DEG, a), q = go(c, 2.65 * DEG, a); line(c, [x + p[0], y + p[1]], [x + q[0], y + q[1]]); } c.restore(); }
  c.beginPath(); c.arc(x + d.dot * DEG, y, .155 * DEG, 0, 7); c.fill();
  { const Y = from(-3.77); N(d.n, x - .57 * DEG, Y + .345 * DEG, { h: .69 * DEG, w: 12, thick: 1.5 }); let X = x + .02 * DEG; for (const [q, big] of d.list || []) { const h = (big ? .66 : .45) * DEG; N(q, X, Y + .69 * DEG - h / 2, { h, w: big ? 10.6 : 8, thick: 1.5 }); X += (big ? .54 : .45) * DEG; } }
  if (d.cent !== undefined) N(d.cent, x, from(-5.45)); if (d.rng) N('IN RNG', x + 6.3 * DEG, from(-6.2), { align: 'right' });
  if (d.turn) { c.save(); c.translate(fx, fy); c.rotate(d.turn * RAD); c.lineWidth = 1.5; const h = .85 * DEG; line(c, [0, h], [0, -h * .35]); line(c, [0, -h], [.2 * DEG, -h * .3], [-.2 * DEG, -h * .3], [0, -h]); c.restore(); }
}
/* a mark off the glass stays at its edge */
const edge = p => ({ ...p, x: Math.max(-7.6, Math.min(7.6, p.x)), y: Math.max(-14.3, Math.min(2.4, p.y)) });

/* B, N: letters large and small; ladder, marker, block: what is the same in every mode */
export function agHud(c, d, { B, N, line, ring, ladder, marker, block }) {
  const g = d.ag, R = { align: 'right' }, L = { align: 'left' }, [fx, fy] = at(g.fpm), three = String(Math.round(d.hdg) % 360).padStart(3, '0');
  B(three, X0, 66); c.lineWidth = 1.35; line(c, [X0 - 6, 92.5], [X0, 81.5], [X0 + 6, 92.5]);
  { const X = X0 + g.tick.x * DEG; c.lineWidth = 1.5; line(c, [X, 81.5], [X, 95]); if (g.tick.s) N(g.tick.s, X, 103); }
  B('T' + g.tas, 876.4, 114, R);
  const thousand = (v, y) => { const k = Math.floor(v / 1000), s = String(v % 1000).padStart(3, '0'); if (k) { B(k, 1066.5, y, R); N(s, 1093.6, y + .6, { ...R, w: 6.5, p: 8.2 }); } else B(v, 1093.6, y, R); };
  if (g.h) { thousand(g.h, 114); if (g.low !== null) { N(g.by, g.low < 10000 ? 1043 : 1031, 133.7); N(g.low, 1093.6, 133.7, R); } } else { thousand(g.low, 114); B(g.by, 1034, 114); }
  ladder(c, { pitch: g.pitch, vv: g.vv, bank: g.bank }, fy); c.lineWidth = 1.5; marker(c, fx, fy);
  block(c, { ...d, bull: g.bull }); N(three, 1072.6, 430);
  if (g.mav) mavMarks(c, line, ring, N, g.mav, [fx, fy]);
  if (g.jd) jdam(c, line, ring, B, N, g.jd, [fx, fy]);
  if (g.word) N(g.word, 1049, from(-4.75), L); if (g.left) N(g.left, 1064, from(-5.5), L); N(g.tgt, g.tgt.includes('TGT') ? 1129 : 1149.5, 336.4, { ...R, p: 9.6 }); N(d.clock, 1131.6, 374.4, R);

  if (g.wp) { c.lineWidth = 1.4; ring(c, ...at(g.wp), .65 * DEG); }
  if (g.cross) { const lean = bombLine(c, line, g.fpm, g.cross); if (g.bar) { c.save(); c.translate(...at(g.bar)); c.rotate(lean); c.fillRect(-1.05 * DEG, -2.5, 2.1 * DEG, 5); c.restore(); } }
  if (g.line) { const [a, b] = g.line.map(at); c.lineWidth = 2.1; line(c, a, b); if (g.cue) { c.save(); c.translate(...at(g.cue)); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2); c.fillRect(-1.08 * DEG, -2.3, 2.16 * DEG, 4.6); c.restore(); } }
  if (g.sec !== undefined) { N(g.sec, g.sec > 9 ? 1050 : 1062, 355.6, L); N('SEC', 1129, 355.6, R); } if (g.L) N('L', 836, 393);
  if (g.ring) ringMark(c, line, g.ring);
  if (g.plus) { const y = from(0); c.lineWidth = 1.4; line(c, [X0 - 20, y], [X0 + 20, y]); line(c, [X0, y - 20], [X0, y + 20]); }
  if (g.fell) { c.lineWidth = 1.7; const y = from(-5.2); for (let i = 0; i < 4; i++) { const x = X0 + (i - 1.5) * .78 * DEG; line(c, [x - .35 * DEG, y + .95 * DEG], [x + .35 * DEG, y - .95 * DEG]); } }
  if (g.tray !== undefined) { const y = fy + g.tray * DEG, q = DEG; c.lineWidth = 1.7; line(c, [fx - 1.15 * q, y - .3 * q], [fx - .82 * q, y], [fx - .22 * q, y]); line(c, [fx + .22 * q, y], [fx + .82 * q, y], [fx + 1.15 * q, y - .3 * q]); }
  if (g.t0) { const p = edge(g.t0); diamond(c, line, p); }
  if (g.tv) { const [x, y] = at(edge(g.tv)); c.lineWidth = 1.4; if (g.tv.dot) { c.beginPath(); c.arc(x, y, 1.9, 0, 7); c.fill(); } else { const [a, b] = g.tv.big ? [.75, .45] : [.475, .3]; c.strokeRect(x - a * DEG, y - b * DEG, 2 * a * DEG, 2 * b * DEG); if (g.tv.big) { const t = .55 * DEG; for (const s of [-1, 1]) { line(c, [x + s * a * DEG, y], [x + s * (a * DEG + t), y]); line(c, [x, y + s * b * DEG], [x, y + s * (b * DEG + t)]); } c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill(); } } }
  if (g.sa) { const [x, y] = at(g.sa), r = 1.1 * DEG; c.lineWidth = 1.5; if (g.sa.dash) for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(x, y, r, (i * 30 - 10) * RAD, (i * 30 + 10) * RAD); c.stroke(); } else ring(c, x, y, r); for (let a = 0; a < 360; a += 90) { const p = go(c, r, a), q = go(c, r * .6, a); line(c, [x + p[0], y + p[1]], [x + q[0], y + q[1]]); } }
  if (g.pod) octagon(c, line, edge(g.pod));
  /* in the middle of the glass, its point about where the marker is, leaning with the horizon */
  if (g.arrow) { const q = DEG; c.save(); c.translate(X0, fy - .6 * q); c.rotate(-g.bank * RAD); c.lineWidth = 1.6; c.beginPath(); [[0, 0], [3.05, 3.5], [2.05, 3.5], [2.05, 9.3], [0, 7.2], [-2.05, 9.3], [-2.05, 3.5], [-3.05, 3.5]].forEach(([x, y], i) => i ? c.lineTo(x * q, y * q) : c.moveTo(0, 0)); c.closePath(); c.stroke(); c.restore(); }
}
