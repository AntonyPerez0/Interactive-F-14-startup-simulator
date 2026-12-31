/* ============================================================
   JET KIT · WHAT THE SENSORS SEE
   The displays of a jet that attacks something on the ground, all of the one world in S.strike (kit/ground.js): the video of the targeting pod and of a
   missile's seeker, the ground map of the radar, the numbers of the bombing marks on the HUD, and the load under the wings with its page. The land in the
   video is the one outside the window: terrain.js paints it for both.

   Everything that moves is a small state the jet keeps in S and hands in: podState(), seekerState(), mapState(), storesState(). All plain values, they survive
   structuredClone. Each has a …Tick(S, state, dt, { x, y, real }) for once a frame, where x and y, -1 to 1, are the hand that slews (right, and up) and `real` the seconds of the
   hand, for a clock that runs fast; a …Data(S, state) for the data() of an instrument; and a …Picture(k, box, data, look) for its draw(). A picture is a square `box` [x, y, w, h],
   and it returns in words what it shows; …Words(S, state) says the same for read(). `look` is how this jet's display has its marks; false for one leaves it out.
   What is asked for and cannot be done answers with the reason, in a plain sentence, and with '' when it is done.

   THE POD          S.pod = podState({ fovs:[4, 1], mode:'whot' })
     on, f          it is switched on; which of the fields of view `fovs` (degrees across), and `zoom` on top of that
     mode           'whot', 'bhot' or 'ccd'
     at, id         the place or the thing it stays on, whatever you fly. Without one: az, el, degrees right of the nose and up from it
     track          '' only held there, 'area', 'point' on a thing: podTrack(S, P, 'point')
     laser          null: the pod has nothing to do with it. podLaser(S, P, true, 1688) fires it at where the pod looks: podTick keeps S.strike.laser there, and off as long as the pod is blind
     limit, shade   how far its head turns: { off, up, down } degrees; and where a wing or the belly is in the way: [[az from, to, el from, to], …]
     podLook(S, P)  { hdg, pitch, az, el, off, to:{ n, e, u } or null, slant ft, nm, hidden:'' | 'turn' | 'wing' | 'hill' }. A HUD puts its diamond on `to` with onGlass()
     slave(S, P, w) looks at a place or an id now. The seeker has the same
     slewTo(S, P, w)  the hand that brings the cross on to w: { x, y } for the tick, null when it is there. For a page where SLEW is one press. The seeker and the map have it too
   THE SEEKER       S.mav = seekerState({ mode:'ir' | 'irbhot' | 'ccd', fov, reach nm, limit:{ off, up, down }, hole:{ az, el } })
     seekerLock(S, Q)        locks on to what is under its cross; `gate` runs from 1 to 0 while it closes. unlock(Q)
     seekerZone(S, Q, kind)  { min, max, best, nm, az, el, hole, inRange, ok }: hole is whether it looks near enough straight ahead
     drop(S, { kind, aim:Q.id, locked:Q.lock, … })
   THE GROUND MAP   S.map = mapState({ shape:'ppi' | 'b', range nm, side deg, sweep s, tall })
     grain: how much of it is the snow of the receiver, 1 as an old one has it
     cells: how many echoes there are across it, 200 if left out: with fewer it is coarser
     tall: how much of the height the full range takes, 1 for all of it; left out, as much as lets both sides in
     the antenna goes from one side to the other in `sweep` seconds, and the picture is what it met on its way: `is` where it has been, `was` before that
     cur, patch     the cursor, 0 to 1 from the left and from the top. patch: { n, e, wide ft }: only that much of the country, sharper. gmt: only what moves, as blocks; `under` as well: with the ground map under them
     mapPlace(M, x, y) → { n, e }, mapSpot(M, w) → { x, y, in }: from the picture to the ground and back. mapMark(S, M) designates what the cursor is on
   THE HUD          bombMarks(S, kind, mark, { floor, from, high, n, gap, pair, zone }): numbers in degrees of the gun cross, as onGlass() has them; the drawing is the jet's. See there
   THE LOAD         S.stores = storesState([{ no, kind, left }, …], { mode, qty, gap, fuze }), nextStore, take, refill, leftOf; storesPage() and pageWords() draw on a page of 480 x 480
   ============================================================ */
import { axes, clear, eye, find, FT, glassOf, groundAt, impact, KINDS, KT, nameOf, noise, onGlass, placeOf, RAD, ray, seen, sizeOf, solve, velocity, whole, zone as reachOf } from './ground.js';
import { countryOf, groundData, paintGround, paintThings, seaAt } from './terrain.js';
import { off180 } from './fight.js';
import { text } from '../../core/glyphs.js';

const { sin, cos, tan, asin, atan2, hypot, abs, min, max, exp, sign, round, floor, ceil, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), r2 = v => round(v * 100) / 100, r4 = v => round(v * 1e4) / 1e4, r5 = v => round(v * 1e5) / 1e5, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };
const miles = ft => (ft / FT).toFixed(1);

/* ---------------- a head that turns ---------------- the pod's and the seeker's alike */
/* az, el from the nose, in the jet's own axes, as a direction in the world; and back */
const wayOf = (S, az, el) => { const A = axes(S.air.hdg, S.air.pitch, S.air.bank), c = cos(el * RAD), a = c * cos(az * RAD), b = c * sin(az * RAD), u = sin(el * RAD); return A.f.map((v, i) => v * a + A.r[i] * b + A.u[i] * u); };
const fromNose = (S, d) => { const A = axes(S.air.hdg, S.air.pitch, S.air.bank), f = dot(d, A.f); return { az: atan2(dot(d, A.r), f) / RAD, el: asin(clamp(dot(d, A.u), -1, 1)) / RAD, off: Math.acos(clamp(f, -1, 1)) / RAD }; };
const goalOf = (S, H) => { const o = H.id && find(S, H.id); return o ? placeOf(S, o) : H.at; };
function lookOf(S, H) {
  const m = eye(S), g = goalOf(S, H), d = unit(g ? [g.n - m[0], g.e - m[1], g.u - m[2]] : wayOf(S, H.az, H.el)), b = fromNose(S, d), to = g || ray(S, m, d), slant = to ? hypot(to.n - m[0], to.e - m[1], to.u - m[2]) : null, l = H.limit;
  const hidden = b.off > l.off || b.el > l.up || b.el < -l.down ? 'turn' : (H.shade || []).some(([a, z, lo, hi]) => b.az >= a && b.az <= z && b.el >= lo && b.el <= hi) ? 'wing' : g && !clear(S, m, [g.n, g.e, g.u + 4]) ? 'hill' : '';
  return { dir: d, hdg: (atan2(d[1], d[0]) / RAD + 360) % 360, pitch: asin(clamp(d[2], -1, 1)) / RAD, ...b, to: to && { n: to.n, e: to.e, u: to.u }, slant, nm: slant === null ? null : slant / FT, hidden };
}
/* turned by hand: x and y degrees across its own picture. What it then looks at it stays on, if that is ground; `hold: false` keeps it still in the jet instead */
function slews(S, H, x, y) {
  const L = lookOf(S, H), A = axes(L.hdg, L.pitch, 0); let d = unit(A.f.map((v, i) => v + A.r[i] * tan(x * RAD) + A.u[i] * tan(y * RAD))), b = fromNose(S, d);
  if (b.off > H.limit.off || b.el > H.limit.up || b.el < -H.limit.down) return;                // against the stop
  const g = H.hold === false ? null : ray(S, eye(S), d); H.id = null; H.at = g ? { n: g.n, e: g.e, u: g.u } : null; H.az = b.az; H.el = b.el;
}
export function slave(S, H, w) { const id = typeof w === 'string' ? w : w && w.type ? w.id : null; H.id = null; H.at = null; if (id) H.id = id; else if (w) H.at = placeOf(S, w); if (H.lock) unlock(H); }
/* what stands under the cross of a picture so many degrees wide, or why nothing of it can be locked */
function underCross(S, H, fov, { least = .01, reach = 99, near = .05 } = {}) {
  const L = lookOf(S, H), m = eye(S); if (L.hidden === 'turn' || L.hidden === 'wing') return { why: 'It cannot see there: it is turned as far as it goes, or a part of the jet is in the way.' };
  let best = null, off = 9e9;
  for (const o of S.strike.things) {
    if (o.type === 'field' || o.type === 'runway') continue;
    const p = placeOf(S, o), v = [p.n - m[0], p.e - m[1], p.u - m[2]], r = hypot(...v), a = Math.acos(clamp(dot(unit(v), L.dir), -1, 1)) / RAD, big = max(...sizeOf(o)) / r / RAD;
    if (a > max(big * .6, fov * near) || a >= off || !clear(S, m, [p.n, p.e, p.u + 4])) continue; off = a; best = { o, r, big };
  }
  if (!best) return { why: 'Nothing under the cross to lock on to: move it on to the target.' };
  if (best.r > reach * FT) return { why: 'Too far away to lock on yet: get closer.', o: best.o };
  if (best.big < fov * least) return { why: 'He is too small in the picture to lock on: zoom in, or get closer.', o: best.o };
  return { why: '', o: best.o };
}
/* The hand of somebody who has only one press for the cursor: { x, y } for podTick, seekerTick or mapTick that brings the cross to `w`, an id or a place, as fast as that display is slewed by hand and slower at
   the end, or null once it is there. null as well for what the map does not show: ask mapSpot first. { x:0, y:0 } if it is as far round as it goes */
export function slewTo(S, H, w, { near = .012 } = {}) {
  const go = v => clamp(v / .3, -1, 1);
  if (H.cur) { const p = mapSpot(H, (typeof w === 'string' && H.is && H.is.things.find(t => t.id === w)) || placeOf(S, w)); if (!p || !p.in) return null; const x = p.x - H.cur.x, y = H.cur.y - p.y; return hypot(x, y) < near ? null : { x: go(x / H.rate), y: go(y / H.rate) }; }
  const g = placeOf(S, w); if (!g) return null;
  const L = lookOf(S, H), A = axes(L.hdg, L.pitch, 0), m = eye(S), v = unit([g.n - m[0], g.e - m[1], g.u - m[2]]), f = dot(v, A.f), a = dot(v, A.r), b = dot(v, A.u), off = atan2(hypot(a, b), f) / RAD, l = hypot(a, b) || 1, fov = H.fovs ? podFov(H) : H.fov, q = off / (H.rate * fov);
  if (off < fov * near) return null;
  const at = fromNose(S, v); if (at.off > H.limit.off || at.el > H.limit.up || at.el < -H.limit.down) return { x: 0, y: 0 };
  const k = min(1, q / .3); return { x: a / l * k, y: b / l * k };
}
const headTick = (S, H, dt) => {
  const o = H.id && find(S, H.id), L = lookOf(S, H); if (o) H.at = placeOf(S, o); else if (H.id) H.id = null;
  H.blind = L.hidden ? H.blind + dt : 0; H.az = L.az; H.el = L.el; return L;
};

/* ---------------- the targeting pod ---------------- */
export const podState = (o = {}) => ({ on: true, az: 0, el: -10, at: null, id: null, track: '', fovs: [4, 1], f: 0, zoom: 1, mode: 'whot', rate: .45, limit: { off: 150, up: 25, down: 180 }, shade: [], laser: null, code: 1688, blind: 0, ...o });
export const podFov = P => P.fovs[P.f] / P.zoom;
export const podLook = (S, P) => ({ ...lookOf(S, P), fov: podFov(P) });
export function podTick(S, P, dt, { x = 0, y = 0, real = dt } = {}) {
  if (!P.on) { if (P.laser) aims(S, P, false); return; }
  if ((x || y) && real) { slews(S, P, x * P.rate * podFov(P) * real, y * P.rate * podFov(P) * real); if (P.track === 'point') P.track = P.at ? 'area' : ''; }
  const L = headTick(S, P, dt), o = P.id && find(S, P.id);
  if (o && o.v && P.blind > 4) { P.id = null; if (P.track === 'point') P.track = 'area'; }          // out of sight, he drove on: it stays where it saw him last
  if (P.laser !== null) aims(S, P, P.laser && !L.hidden && !!L.to, L);
}
function aims(S, P, on, L) { const T = S.strike.laser; T.on = on; T.code = P.code; T.by = 'pod'; if (L && L.to) T.at = P.id || { ...L.to }; }
export function podLaser(S, P, on, code = P.code) { P.laser = !!on; P.code = code; podTick(S, P, 0); }
/* 'point', 'area' or '' for none. Says why not */
export function podTrack(S, P, how = 'point') {
  if (!P.on) return 'The pod is not on.';
  const L = lookOf(S, P);
  if (!how) { P.at = L.to; P.id = null; P.track = ''; return ''; }
  if (how === 'area') { if (!L.to) return 'There is only sky under the cross: move it on to the ground.'; P.at = L.to; P.id = null; P.track = 'area'; return ''; }
  const q = underCross(S, P, podFov(P)); if (q.why) return q.why;
  P.id = q.o.id; P.at = placeOf(S, q.o); P.track = 'point'; return '';
}
/* how the picture leans against the display: the head has to roll as the jet does. 0 as long as you fly level */
const leanOf = (S, L) => { const J = axes(S.air.hdg, S.air.pitch, S.air.bank), A = axes(L.hdg, L.pitch, 0), a = atan2(dot(J.u, A.r), dot(J.u, A.u)) / RAD; return ((a + 45) % 90 + 90) % 90 - 45; };
const gateOf = (S, id, slant, fov) => { const o = id && find(S, id); if (!o) return 0; const [l, w, h] = sizeOf(o); return r4(clamp(max(min(l, 260), w, h) / slant / 2 / tan(fov / 2 * RAD), .03, .6)); };
/* what a video needs to be drawn: the ground as seen from there, and how */
function video(S, H, fov, mode, rot, more) {
  const L = lookOf(S, H), d = groundData(S, { hdg: L.hdg, pitch: L.pitch, bank: rot });
  return { ...d, eye: { on: 1, fov, mode, hidden: L.hidden === 'hill' ? '' : L.hidden, lean: round(leanOf(S, L) * 5) / 5, grain: floor(S.strike.now * 10) % 97, ...more(L) } };
}
export function podData(S, P, { rot = 0 } = {}) {
  if (!P.on) return { eye: { on: 0, words: 'The pod is off' } }; const f = podFov(P);
  return video(S, P, f, P.mode, rot, L => ({ track: P.track, gate: P.track === 'point' ? gateOf(S, P.id, L.slant, f) : 0, north: round(L.hdg), words: podWords(S, P) }));
}
export function podWords(S, P) {
  if (!P.on) return 'The pod is off'; const L = lookOf(S, P), o = P.id && find(S, P.id);
  if (L.hidden === 'turn' || L.hidden === 'wing') return 'Black: the jet itself is in the way';
  return `${{ whot: 'Heat picture, hot is white', bhot: 'Heat picture, hot is black', ccd: 'Camera picture' }[P.mode]}: ${o ? nameOf(o) + (o.gone !== null ? ', burning' : '') : L.to ? 'the ground' : 'the sky'}${L.nm === null ? '' : `, ${L.nm.toFixed(1)} miles`}${P.track ? `, ${P.track} track` : ''}`;
}

/* ---------------- drawing the video ---------------- */
/* the camera of a square picture so many degrees wide: with it seen(data, cameraOf(box, fov), [n, e, u]) is where a place is in the picture */
export const cameraOf = ([x, y, w, h], fov) => ({ x: x + w / 2, y: y + h / 2, deg: w / 2 / tan(fov / 2 * RAD) * RAD });
export const inPicture = (d, box, w) => seen(d, cameraOf(box, d.eye.fov), Array.isArray(w) ? w : [w.n, w.e, w.u]);
let snow = null;
function grainOf() {
  if (snow !== null) return snow; const o = typeof document !== 'undefined' && document.createElement('canvas'), k = o && o.getContext && o.getContext('2d'); if (!k || typeof ImageData === 'undefined') return snow = false;
  o.width = o.height = 192; const im = k.createImageData(192, 192), D = im.data; for (let i = 0, p = 0; i < 192 * 192; i++, p += 4) { const v = noise(i * .731) + noise(i * 1.37 + 5) - 1, line = (noise(floor(i / 192) * 3.3) - .5) * .5; D[p] = D[p + 1] = D[p + 2] = v + line > 0 ? 255 : 0; D[p + 3] = abs(v + line) * 200; }
  k.putImageData(im, 0, 0); return snow = o;
}
function film(k, box, d, much) {
  const E = d.eye, [x, y, w, h] = box, tone = { ir: 'whot', irbhot: 'bhot' }[E.mode] || E.mode;
  k.fillStyle = '#060606'; k.fillRect(x, y, w, h);
  if (!E.hidden) { const cam = cameraOf(box, E.fov); paintGround(k, d, cam, box, { tone }); paintThings(k, d, cam, box, { tone }); }
  const g = much && grainOf(); if (g) { k.globalAlpha = (tone === 'ccd' ? .1 : .17) * much; const q = w / 300, s = 192 * q, a = noise(E.grain) * s, b = noise(E.grain + 50) * s; for (let i = x - a; i < x + w; i += s) for (let j = y - b; j < y + h; j += s) k.drawImage(g, i, j, s, s); k.globalAlpha = 1; }
}
/* what the turned head cuts off */
function corners(k, [x, y, w, h], lean) { const s = w * .58; if (abs(lean) < 4) return; k.save(); k.beginPath(); k.rect(x - 1, y - 1, w + 2, h + 2); [[-s, -s], [-s, s], [s, s], [s, -s]].forEach(([a, b], i) => { const c = cos(lean * RAD), q = sin(lean * RAD), X = x + w / 2 + a * c - b * q, Y = y + h / 2 + a * q + b * c; i ? k.lineTo(X, Y) : k.moveTo(X, Y); }); k.closePath(); k.fillStyle = '#050505'; k.fill('evenodd'); k.restore(); }
const lines = (k, L) => { k.beginPath(); for (const [a, b, c, d] of L) { k.moveTo(a, b); k.lineTo(c, d); } k.stroke(); };
const brackets = (k, x, y, w, h, l) => lines(k, [-1, 1].flatMap(a => [-1, 1].flatMap(b => [[x + a * w, y + b * h, x + a * (w - l), y + b * h], [x + a * w, y + b * h, x + a * w, y + b * (h - l)]])));
const stroke = (k, w, ink, f) => { k.strokeStyle = 'rgba(0,0,0,.45)'; k.lineWidth = w * 2.1; f(); k.strokeStyle = ink; k.lineWidth = w; f(); };                     // white on white can still be read
/* look: ink, line (its width), cross: [gap, arm] in parts of the half width, brackets: the same, grain 0 to 1, corners. The gate is as large as what it is on, or with a number always that, half its width in parts of the half width */
export function podPicture(k, box, d, { ink = '#eceeea', line = box[2] / 230, cross = [.05, .22], brackets: B = .29, gate = true, grain = 1, corners: C = true } = {}) {
  const E = d.eye, [x, y, w, h] = box, cx = x + w / 2, cy = y + h / 2, u = w / 2;
  k.save(); k.beginPath(); k.rect(...box); k.clip(); if (!E.on) { k.fillStyle = '#050505'; k.fillRect(...box); k.restore(); return E.words; }
  film(k, box, d, grain); if (C) corners(k, box, E.lean);
  if (!E.hidden) stroke(k, line, ink, () => {
    const g = !E.gate || !gate ? 0 : max(cross ? cross[0] : 0, gate === true ? E.gate : gate);
    if (cross) { const a = max(g, cross[0]) * u, b = max(a + u * .1, cross[1] * u); lines(k, [[cx - b, cy, cx - a, cy], [cx + a, cy, cx + b, cy], [cx, cy - b, cx, cy - a], [cx, cy + a, cx, cy + b]]); }
    if (B) brackets(k, cx, cy, max(B, g * 1.5) * u, max(B, g * 1.5) * u, u * .07);
    if (g) k.strokeRect(cx - g * u, cy - g * u, 2 * g * u, 2 * g * u);
  });
  k.restore(); return E.words;
}

/* ---------------- the seeker of a missile ---------------- */
export const seekerState = (o = {}) => ({ on: true, az: 0, el: 0, at: null, id: null, hold: true, lock: false, gate: 1, mode: 'ir', fov: 3, rate: .5, reach: 8, least: .015, limit: { off: 40, up: 30, down: 54 }, hole: { az: 20, el: 15 }, blind: 0, lost: '', ...o });
export function unlock(Q) { Q.lock = false; Q.gate = 1; Q.track = ''; if (Q.id) Q.id = null; }
export function seekerTick(S, Q, dt, { x = 0, y = 0, real = dt } = {}) {
  if (!Q.on) { if (Q.lock) unlock(Q); return; }
  if ((x || y) && real) { if (Q.lock) unlock(Q); slews(S, Q, x * Q.rate * Q.fov * real, y * Q.rate * Q.fov * real); }
  const L = headTick(S, Q, dt);
  if (!Q.lock) { if (L.hidden === 'turn' && (Q.at || Q.id)) { Q.at = null; Q.id = null; Q.az = clamp(L.az, -Q.limit.off * .7, Q.limit.off * .7); Q.el = clamp(L.el, -min(Q.limit.down, Q.limit.off * .7), Q.limit.up); } return; }      // at its stop it comes along with the jet
  Q.gate = max(0, Q.gate - dt / .6);
  if (Q.blind > .6) { Q.lost = L.hidden === 'hill' ? 'The missile lost him: something came in the way.' : 'The missile lost him: he went out of its view. Turn towards him and lock again.'; unlock(Q); }
}
export function seekerLock(S, Q) {
  if (!Q.on) return 'The seeker of the missile is not on.';
  const q = underCross(S, Q, Q.fov, { reach: Q.reach, least: Q.least, near: .12 }); if (q.why) return q.why;
  Q.id = q.o.id; Q.at = placeOf(S, q.o); Q.lock = true; Q.gate = 1; Q.lost = ''; Q.track = 'lock'; return '';
}
export function seekerZone(S, Q, kind, own) { const L = lookOf(S, Q), z = reachOf(S, kind, L.to, own), hole = abs(L.az) <= Q.hole.az && abs(L.el) <= Q.hole.el, inRange = L.nm !== null && L.nm >= z.min && L.nm <= z.max; return { ...z, nm: L.nm, az: L.az, el: L.el, hole, inRange, ok: Q.lock && hole && inRange }; }
export function seekerData(S, Q, { rot = 0 } = {}) {
  if (!Q.on) return { eye: { on: 0, words: 'The seeker is off' } };
  const hole = abs(Q.az) <= Q.hole.az && abs(Q.el) <= Q.hole.el;
  return video(S, Q, Q.fov, Q.mode, rot, L => ({ lock: Q.lock ? 1 : 0, gate: Q.lock ? gateOf(S, Q.id, L.slant, Q.fov) : 0, shut: r2(Q.gate), az: r2(L.az), el: r2(L.el), hole: hole ? 1 : 0, blink: hole ? 1 : floor(S.strike.now * 3) % 2, words: seekerWords(S, Q) }));
}
export function seekerWords(S, Q) { if (!Q.on) return 'The seeker is off'; const L = lookOf(S, Q), o = Q.lock && find(S, Q.id); return `${Q.mode === 'ccd' ? 'The missile sees' : 'The missile sees the heat of'} ${o ? 'the ' + nameOf(o) : L.to ? 'the ground' : 'the sky'}${L.nm === null ? '' : `, ${L.nm.toFixed(1)} miles`}: ${Q.lock ? 'locked' : 'not locked'}`; }
/* look: cross: the long lines from edge to edge with this gap; marks: short bars under it, in parts of the half width; brackets; pointer: the small cross that shows where the missile looks, the edge being `span`
   degrees off the nose: it blinks while that is too far off to launch. gate: 'cross', the long lines close on him, or 'box' */
export function seekerPicture(k, box, d, { ink = '#e6e8ea', line = box[2] / 210, cross = .05, marks = [.2, .4, .6], brackets: B = .5, pointer = { span: 45, arm: .15 }, gate = 'cross', grain = 1 } = {}) {
  const E = d.eye, [x, y, w, h] = box, cx = x + w / 2, cy = y + h / 2, u = w / 2;
  k.save(); k.beginPath(); k.rect(...box); k.clip(); if (!E.on) { k.fillStyle = '#050505'; k.fillRect(...box); k.restore(); return E.words; }
  film(k, box, d, grain);
  if (!E.hidden) stroke(k, line, ink, () => {
    const wide = cross + (E.lock ? max(0, E.gate - cross) + E.shut * .3 : gate === 'cross' ? .12 : 0), g = wide * u;
    if (cross) lines(k, [[x, cy, cx - g, cy], [cx + g, cy, x + w, cy], [cx, y, cx, cy - g], [cx, cy + g, cx, y + h]]);
    for (const m of marks || []) if (m * u > g) lines(k, [[cx - u * .045, cy + m * u, cx + u * .045, cy + m * u]]);
    if (B) brackets(k, cx, cy, B * u, B * u, u * .09);
    if (E.lock && gate === 'box') k.strokeRect(cx - g, cy - g, 2 * g, 2 * g);
    if (pointer && E.blink) { const p = pointer.span, X = cx + clamp(E.az / p, -.92, .92) * u, Y = cy - clamp(E.el / p, -.92, .92) * u, a = pointer.arm * u; lines(k, [[X - a, Y, X - a * .2, Y], [X + a * .2, Y, X + a, Y], [X, Y - a, X, Y - a * .2], [X, Y + a * .2, X, Y + a]]); }
  });
  k.restore(); return E.words;
}

/* ---------------- the ground map ---------------- */
export const mapState = (o = {}) => ({ on: true, shape: 'ppi', range: 20, side: 60, sweep: 2.4, gain: .5, grain: 1, patch: null, gmt: false, under: false, cur: { x: .5, y: .5 }, rate: .35, beam: -1, dir: 1, is: null, was: null, ...o });
const frameOf = S => ({ n: round(S.strike.me.n), e: round(S.strike.me.e), u: round(S.air.alt), hdg: r2(S.air.hdg), no: round(S.strike.now * 10), things: S.strike.things.map(t => ({ id: t.id, type: t.type, n: whole(t.n), e: whole(t.e), ...(t.home && { home: t.home }), hdg: round(t.hdg), v: round(t.v), ...(t.size && { size: t.size }), ...(t.cut !== undefined && { cut: t.cut }), gone: t.gone === null ? null : 1 })) });
export function mapTick(S, M, dt, { x = 0, y = 0, real = dt } = {}) {
  if (!M.on) { M.is = M.was = null; M.beam = -1; M.dir = 1; return; }
  if (!M.is) M.is = frameOf(S);
  M.cur.x = clamp(M.cur.x + x * M.rate * real, 0, 1); M.cur.y = clamp(M.cur.y - y * M.rate * real, 0, 1);
  let go = 2 * dt / M.sweep; if (go > 4) go = go % 4 + 4;
  while (go > 0) { const left = M.dir > 0 ? 1 - M.beam : M.beam + 1, s = min(left, go); M.beam += M.dir * s; go -= s; if (s === left) { M.beam = M.dir; M.dir = -M.dir; M.was = M.is; M.is = frameOf(S); } }
}
/* the scale: how much of the picture the full range is, and where you are in it */
const tallOf = M => M.tall || min(1, .5 / sin(min(90, M.side) * RAD));
const upOf = (M, F) => atan2(M.patch.e - F.e, M.patch.n - F.n);
/* from the picture to the ground, both 0 to 1 from the left and the top; r and az where that is from you */
function toGround(M, F, x, y) {
  if (M.patch) { const a = upOf(M, F), r = (x - .5) * M.patch.wide, f = (.5 - y) * M.patch.wide, n = M.patch.n + f * cos(a) - r * sin(a), e = M.patch.e + f * sin(a) + r * cos(a); return { n, e, r: hypot(n - F.n, e - F.e), az: off180(atan2(e - F.e, n - F.n) / RAD - F.hdg) }; }
  const R = M.range * FT; let r, az; if (M.shape === 'b') { r = (1 - y) * R; az = (x - .5) * 2 * M.side; } else { const t = R / tallOf(M), a = (x - .5) * t, f = (1 - y) * t; r = hypot(a, f); az = atan2(a, f) / RAD; }
  const h = (F.hdg + az) * RAD; return { n: F.n + r * cos(h), e: F.e + r * sin(h), r, az };
}
function toPicture(M, F, n, e) {
  if (M.patch) { const a = upOf(M, F), p = n - M.patch.n, q = e - M.patch.e; return { x: .5 + (q * cos(a) - p * sin(a)) / M.patch.wide, y: .5 - (p * cos(a) + q * sin(a)) / M.patch.wide }; }
  const r = hypot(n - F.n, e - F.e), az = off180(atan2(e - F.e, n - F.n) / RAD - F.hdg), R = M.range * FT; return M.shape === 'b' ? { x: .5 + az / 2 / M.side, y: 1 - r / R } : { x: .5 + r * sin(az * RAD) / R * tallOf(M), y: 1 - r * cos(az * RAD) / R * tallOf(M) };
}
const scans = (M, q) => q.r <= M.range * FT * (M.patch ? 9 : 1) && abs(q.az) <= M.side;
export function mapPlace(M, x = M.cur.x, y = M.cur.y) { const q = M.is && toGround(M, M.is, x, y); return q && scans(M, q) ? { n: q.n, e: q.e } : null; }
const spotIn = (M, F, w) => { const p = toPicture(M, F, w.n, w.e), q = toGround(M, F, p.x, p.y); return { ...p, az: q.az, in: p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 && scans(M, q) }; };
export function mapSpot(M, w) { return M.is && w ? spotIn(M, M.is, w) : null; }
/* what is painted of a list: from this sweep as far as it has come, beyond that from the last one, as mapPicture() has it */
function painted(S, M, list, high = 25) {
  const fan = M.shape === 'ppi' && !M.patch, on = (F, now) => F ? list(F).filter(t => { const p = spotIn(M, F, t), at = fan ? p.az / M.side : p.x * 2 - 1; return p.in && (M.dir > 0 ? at <= M.beam : at >= M.beam) === now && clear(S, [F.n, F.e, F.u], [t.n, t.e, groundAt(S, t.n, t.e) + high]); }) : [], is = on(M.is, true);
  return [...is, ...on(M.was, false).filter(t => !is.some(o => o.id === t.id))];
}
/* only this much of the country, `wide` ft of it, round a place or what the cursor is on. Nothing: all of it again, with the cursor where it was on the ground */
export function mapPatch(S, M, wide, w = mapPlace(M)) { const p = M.patch; M.patch = wide && w ? { n: w.n, e: w.e, wide } : null; M.was = null; M.is = null; M.beam = -1; M.dir = 1; mapTick(S, M, 0); if (M.patch) M.cur = { x: .5, y: .5 }; else if (p) { const q = mapSpot(M, p); if (q && q.in) M.cur = { x: q.x, y: q.y }; } }
/* how much of it comes back: a thing of the ground map; a small one is there only in a patch */
const ECHO = { warship: 4, tanker: 5, boat: 1.2, building: 2, hangar: 2.6, bunker: 1.6, tower: 1.8, tanks: 2.6, bridge: 2, parked: 1.3, transport: 2.2, radar: 1.2, sam: 1.1, group: 1.3, tank: 1.1, apc: 1, truck: 1, gun: .8, car: .6 };
const moves = t => t.v > 4, echoes = (M, t) => (ECHO[t.type] || 0) > (M.patch ? .4 : 1.5), shows = (M, t) => M.gmt ? moves(t) : echoes(M, t);
/* designates what the cursor is on: a thing if there is an echo of one close by, else the ground there. S.strike.mark; null if the cursor is outside the picture */
export function mapMark(S, M, { snap = .035 } = {}) {
  const g = mapPlace(M); if (!g) return null; let best = null, d = snap;
  for (const t of M.is.things) { if (!shows(M, t)) continue; const p = toPicture(M, M.is, t.n, t.e), q = hypot(p.x - M.cur.x, p.y - M.cur.y); if (q < d) { d = q; best = t.id; } }
  return S.strike.mark = best ? { ...placeOf(S, best), id: best } : { ...g, u: groundAt(S, g.n, g.e) };
}
/* a smooth hill and dale of numbers, for how rough the land is here */
const rough = (x, y, s) => { const a = floor(x), b = floor(y), u = x - a, v = y - b, f = (i, j) => noise((a + i) * 57.3 + (b + j) * 131.7 + s), p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (f(0, 0) * (1 - p) + f(1, 0) * p) * (1 - q) + (f(0, 1) * (1 - p) + f(1, 1) * p) * q; };
/* The echoes, N x N numbers from 0 (nothing) up, -1 where the antenna does not look. No canvas: d is { strike:{ land, seed, floor, hills, scene } }, F a frame */
export function mapCells(d, M, F, N = M.cells || 200) {
  const s = { strike: { ...d.strike, things: F.things } }, C = countryOf(s), Z = new Float32Array(N * N), wet = C.L.wet, hills = d.strike.hills, R = M.range * FT, seed = d.strike.seed, cell = M.patch ? M.patch.wide / N : R / tallOf(M) / N, far = M.patch ? hypot(M.patch.n - F.n, M.patch.e - F.e) + M.patch.wide : R;
  /* what the hills hide: along each line from you the steepest look down so far */
  const A = 180, B = 220, top = hills.length ? new Float32Array(A * B) : null, half = M.patch ? min(M.side, atan2(M.patch.wide * .72, max(1, far - M.patch.wide)) / RAD) : M.side, mid = M.patch ? off180(upOf(M, F) / RAD - F.hdg) : 0;
  if (top) for (let i = 0; i < A; i++) { const h = (F.hdg + mid + (i / (A - 1) * 2 - 1) * half) * RAD, c = cos(h), q = sin(h); let m = -1e9; for (let j = 0; j < B; j++) { top[i * B + j] = m; const r = (j + .5) / B * far; m = max(m, (groundAt(s, F.n + r * c, F.e + r * q) - F.u) / r); } }
  const dark = (az, r, u) => { if (!top) return false; const i = clamp((off180(az - mid) / half + 1) / 2 * (A - 1), 0, A - 1) + .5 | 0, j = clamp(r / far * B - .5, 0, B - 1) | 0; return (u - F.u) / max(1, r) < top[i * B + j] - .0015; };
  const field = C.L.parcels ? C.turn : null, big = M.patch ? 1 : 0;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const g = toGround(M, F, (x + .5) / N, (y + .5) / N); if (!scans(M, g)) { Z[i] = -1; continue; }
    if (M.gmt && !M.under) continue;
    const { n, e, r } = g, sea = wet === 1 ? 1e6 : wet === 2 ? seaAt(C, n, e) : -1e6;
    if (sea > 0) { Z[i] = .035 + .3 * exp(-r / 9000) + (sea < cell * 1.5 ? .25 : 0); continue; }
    const u = hills.length ? groundAt(s, n, e) : 0; if (dark(g.az, r, u)) { Z[i] = .02; continue; }
    let v = .03 + .26 * rough(n / 7000, e / 7000, seed) ** 1.5 + .14 * rough(n / 1700, e / 1700, seed + 9) + (big ? .12 * rough(n / 260, e / 260, seed + 3) : 0);
    if (field !== null) { const a = n - C.mid.n, b = e - C.mid.e, p = (a * cos(field) + b * sin(field)) / 1050, q = (b * cos(field) - a * sin(field)) / 1700; v = .05 + .3 * noise(floor(p) * 31 + floor(q) * 17 + seed) + .3 * v; }
    if (hills.length) { const h = 120, k = 1 / max(1, r), f = (groundAt(s, n + (n - F.n) * k * h, e + (e - F.e) * k * h) - u) / h; v *= clamp(1 + 3.2 * f, .25, 2.6); }
    Z[i] = v + (wet === 2 && -sea < cell * 2 ? .22 : 0);
  }
  if (M.gmt && !M.under) return Z;
  /* one echo: as wide as the beam is there, and as deep as a pulse; `to`: instead of adding, everything there becomes this */
  const spot = (n, e, much, l, w, hdg, to) => {
    const r = hypot(n - F.n, e - F.e), c = toPicture(M, F, n, e), az = atan2(e - F.e, n - F.n), a = hdg === null ? az : hdg * RAD, beam = r * (M.patch ? .0014 : .007), sa = max(l / 2, hdg === null ? cell * .85 : cell * .5), sb = max(w / 2, hdg === null ? beam : 0, cell * (hdg === null ? .85 : .5)), k = M.shape === 'b' && !M.patch ? max(1, R / max(r, R * .05) / (M.side * RAD) / 2) : 1, m = ceil(max(sa, sb) * 2.2 / cell * k) + 1;
    if (to === undefined && dark(off180(az / RAD - F.hdg), r, groundAt(s, n, e) + 25)) return;
    const X = floor(c.x * N), Y = floor(c.y * N); for (let y = max(0, Y - m); y <= min(N - 1, Y + m); y++) for (let x = max(0, X - m); x <= min(N - 1, X + m); x++) {
      const i = y * N + x; if (Z[i] < 0) continue; const g = toGround(M, F, (x + .5) / N, (y + .5) / N), p = g.n - n, q = g.e - e, f = (p * cos(a) + q * sin(a)) / sa, t = (q * cos(a) - p * sin(a)) / sb;
      if (to !== undefined) { if (abs(f) < 1 && abs(t) < 1) Z[i] = min(Z[i], to); } else Z[i] += much * exp(-(f * f + t * t) * 1.4);
    }
  };
  if (cell < 260) for (const q of C.roads) { const st = max(60, cell); for (let i = 1; i < q.to.length; i++) { const [a, b] = [q.to[i - 1], q.to[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (hypot(a[0] - F.n, a[1] - F.e) > far + 800) continue; const h = atan2(b[1] - a[1], b[0] - a[0]) / RAD; for (let t = 0; t < l; t += st) { const p = toPicture(M, F, a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l); if (p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1) spot(a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l, 0, st, (q.w || 26) * (q.twin ? 3 : 1), h, .1); } } }
  /* a watered field gives little back and is a dark round spot; a quarter that was never sown is as light as the land round it */
  for (const q of C.rounds) {
    if (hypot(q.n - F.n, q.e - F.e) > far + q.r) continue; const c = toPicture(M, F, q.n, q.e), m = ceil(q.r / cell * 1.2 * (M.shape === 'b' && !M.patch ? max(1, R / max(hypot(q.n - F.n, q.e - F.e), R * .05) / (M.side * RAD) / 2) : 1)) + 1, X = floor(c.x * N), Y = floor(c.y * N), v = .02 + .03 * noise(q.n * .01 + q.e * .013);
    for (let y = max(0, Y - m); y <= min(N - 1, Y + m); y++) for (let x = max(0, X - m); x <= min(N - 1, X + m); x++) { const i = y * N + x; if (Z[i] < 0) continue; const g = toGround(M, F, (x + .5) / N, (y + .5) / N), a = g.n - q.n, b = g.e - q.e; if (a * a + b * b < q.r * q.r && !(q.cut !== undefined && ((atan2(b, a) / RAD - q.cut) % 360 + 360) % 360 < 90)) Z[i] = v; }
  }
  for (const h of C.houses) { const p = toPicture(M, F, h.n, h.e); if (p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1) spot(h.n, h.e, M.patch ? .1 + h.h * .008 + .35 * noise(h.n) ** 4 : .07, h.l, h.w, null); }
  for (const t of F.things) {
    const [l, w] = sizeOf(t), h = t.hdg * RAD, e = ECHO[t.type]; if (t.type === 'runway') { const st = max(200, cell); for (let q = -l / 2; q <= l / 2; q += st) spot(t.n + q * cos(h), t.e + q * sin(h), 0, st * 1.2, max(w, cell * 1.6), t.hdg, .03); continue; }
    if (!e || !echoes(M, t) || M.gmt && moves(t)) continue; const m = l > cell * 2 ? min(7, ceil(l / cell / 1.5)) : 1; for (let i = 0; i < m; i++) { const q = m > 1 ? (i / (m - 1) - .5) * l * .85 : 0; spot(t.n + q * cos(h), t.e + q * sin(h), e * (m > 1 ? .75 : 1), min(l / m, 90), min(w, 60), null); }
  }
  return Z;
}
export function mapData(S, M) {
  if (!M.on || !M.is) return { on: 0, words: 'The ground map is off' }; const s = S.strike;
  return { on: 1, strike: { land: s.land, seed: s.seed, floor: s.floor, hills: s.hills, scene: s.scene || null }, M: { shape: M.shape, range: M.range, side: M.side, patch: M.patch, gmt: M.gmt ? 1 : 0, ...(M.gmt && M.under && { under: 1 }), ...(M.tall && { tall: M.tall }), ...(M.grain !== 1 && { grain: M.grain }), ...(M.cells && { cells: M.cells }) }, gain: r2(M.gain), beam: r2(M.beam), dir: M.dir, is: M.is, was: M.was, cur: { x: r4(M.cur.x), y: r4(M.cur.y) }, words: mapWords(S, M) };
}
export function mapWords(S, M) {
  if (!M.on || !M.is) return 'The ground map is off';
  const n = painted(S, M, F => F.things.filter(t => shows(M, t))), s = S.strike, C = !M.gmt && countryOf({ strike: { land: s.land, seed: s.seed, floor: s.floor, hills: s.hills, scene: s.scene || null, things: M.is.things } });
  const towns = C ? painted(S, M, () => C.towns.filter(t => t.blocks && t.blocks.length).map((t, i) => ({ id: 'town' + i, n: t.n, e: t.e }))).length : 0, ships = n.filter(t => ['warship', 'tanker', 'boat'].includes(t.type)).length, more = n.length - ships, say = [ships && `${ships} ship${ships > 1 ? 's' : ''}`, more && (M.gmt ? `${more} moving` : `${more} strong echo${more > 1 ? 'es' : ''}`), towns && `${towns} town${towns > 1 ? 's' : ''}`].filter(Boolean).join(', '), c = mapPlace(M);
  return `${M.gmt ? 'Moving targets' : 'Ground map'}, ${M.patch ? miles(M.patch.wide) + ' miles across' : M.range + ' miles'}: ${say || 'nothing stands out'}${c ? `. Cursor ${miles(hypot(c.n - M.is.n, c.e - M.is.e))} miles` : ''}`;
}
const sheets = new Map();
function sheetOf(d, F, tint) {
  const key = JSON.stringify([d.strike, d.M, d.gain, F, tint]); if (sheets.has(key)) return sheets.get(key);
  const N = d.M.cells || 200, o = typeof document !== 'undefined' && document.createElement('canvas'), k = o && o.getContext && o.getContext('2d'); if (!k || typeof ImageData === 'undefined') return null;
  const Z = mapCells(d, d.M, F, N), im = k.createImageData(N, N), D = im.data, g = .5 + d.gain * 1.6, snow = d.M.grain ?? 1; o.width = o.height = N;
  for (let i = 0, p = 0; i < N * N; i++, p += 4) { const z = Z[i]; if (z < 0) continue; const q = noise(i * .917 + F.no * 7.3), v = 1 - exp(-z * g * (1 + .9 * snow * (q - .5)) * 1.35), w = max(0, v - .72) * 1.6; for (let c = 0; c < 3; c++) D[p + c] = tint[c] * v + (255 - tint[c]) * w; D[p + 3] = 255; }
  k.putImageData(im, 0, 0); if (sheets.size > 7) sheets.delete(sheets.keys().next().value); sheets.set(key, o); return o;
}
/* look: tint: the colour of the echoes; ink: of the marks; cursor: 'cross' or 'bars' (two short lines either side); rings: how many range arcs; beam: the bright line where the antenna is;
   blocks: half the side of what moves, in parts of the picture; 0 for a jet that draws them itself */
export function mapPicture(k, box, d, { tint = [86, 226, 120], ink = '#d8f5dc', line = box[2] / 260, cursor = 'cross', rings = 0, beam = true, blocks = .013 } = {}) {
  const [x, y, w, h] = box; k.save(); k.beginPath(); k.rect(...box); k.clip(); k.fillStyle = '#040605'; k.fillRect(...box); if (!d.on) { k.restore(); return d.words; }
  const { M } = d, fan = M.shape === 'ppi' && !M.patch, cx = x + w / 2, cy = y + h, lay = F => {
    const o = F && sheetOf(d, F, tint); if (o) k.drawImage(o, 0, 0, o.width, o.height, x, y, w, h);
    if (F && M.gmt && blocks) for (const t of F.things) { if (!moves(t)) continue; const p = toPicture(M, F, t.n, t.e); if (!scans(M, toGround(M, F, p.x, p.y))) continue; const s = w * blocks; k.fillStyle = ink; k.fillRect(x + p.x * w - s, y + p.y * h - s, 2 * s, 2 * s); }
  };
  lay(d.was);
  const b = d.beam * M.side * RAD, from = -d.dir * M.side * RAD; k.save(); k.beginPath();
  if (fan) { k.moveTo(cx, cy); k.arc(cx, cy, w * 1.6, min(b, from) - PI / 2, max(b, from) - PI / 2); k.closePath(); } else { const a = x + w * (d.beam + 1) / 2, c = d.dir > 0 ? x : x + w; k.rect(min(a, c), y, abs(a - c), h); } k.clip(); if (!d.was) { /* the first look builds up on black */ } else { k.fillStyle = '#040605'; k.fillRect(...box); } lay(d.is); k.restore();
  k.strokeStyle = ink; k.lineWidth = line;
  if (beam) { k.globalAlpha = .35; if (fan) lines(k, [[cx, cy, cx + sin(b) * w * tallOf(M), cy - cos(b) * w * tallOf(M)]]); else lines(k, [[x + w * (d.beam + 1) / 2, y, x + w * (d.beam + 1) / 2, y + h]]); k.globalAlpha = 1; }
  if (rings && !M.patch) { k.globalAlpha = .55; for (let i = 1; i <= rings; i++) { if (fan) { k.beginPath(); k.arc(cx, cy, w * tallOf(M) * i / rings, (-M.side - 90) * RAD, (M.side - 90) * RAD); k.stroke(); } else if (i < rings) lines(k, [[x, y + h * i / rings, x + w * .04, y + h * i / rings], [x + w * .96, y + h * i / rings, x + w, y + h * i / rings]]); } k.globalAlpha = 1; }
  if (cursor) { const X = x + d.cur.x * w, Y = y + d.cur.y * h, a = w * .045; stroke(k, line * 1.3, ink, () => cursor === 'bars' ? lines(k, [[X - a * .5, Y - a * .6, X - a * .5, Y + a * .6], [X + a * .5, Y - a * .6, X + a * .5, Y + a * .6]]) : lines(k, [[X - a, Y, X - a * .3, Y], [X + a * .3, Y, X + a, Y], [X, Y - a, X, Y - a * .3], [X, Y + a * .3, X, Y + a]])); }
  k.restore(); return d.words;
}

/* ---------------- the bombing marks of the HUD ----------------
   bombMarks(S, kind, mark, o)     mark: an id, a place, or left out: S.strike.mark. All places { x, y } in degrees of the gun cross, x right and y up
     o      floor: so many degrees under the cross the glass ends, or the mark is held; from: the seconds at which the release cue starts to move; high: how many degrees over your path it then stands;
            n, gap ft, pair: the ripple; zone: { min, max, best } of a jet that knows better
     fpm    where you go: the velocity vector
     point  where a bomb let go now would hit, null if that is behind you. shown: the same, but `held` at the floor, and `under`: how many degrees below it the true one is
     line   [from, to]: the fall line, from the velocity vector down to what is shown
     t      seconds until it has to go for the mark, below nought: too late, null: let go on this path it never comes down there. cue: 1 at `from` seconds and before, 0 at the release. bar: that as a place on the steering line. fall: seconds of fall if let go now
     steer  { off degrees to turn, right is more than nought; top, mid, foot: places on the upright line through the mark, over you, level with your path and under it }
     box    the mark itself on the glass, null if behind you. slant ft, nm, x ft along the ground
     min, max, best nm for what is guided to a place; inZone: let go now it gets there. why: '' or what is wrong, in words */
const beside = (S, h, el) => { const g = glassOf(S, [cos(el * RAD) * cos(h * RAD), cos(el * RAD) * sin(h * RAD), sin(el * RAD)]); return g.z > .05 ? { x: g.x, y: g.y } : null; };
export function bombMarks(S, kind, mark = S.strike.mark, { floor: low = 99, from = 10, high = 9, n = 1, gap = 0, pair, zone } = {}) {
  const v = velocity(S), course = atan2(v[1], v[0]) / RAD, up = atan2(v[2], hypot(v[0], v[1])) / RAD, fpm = beside(S, course, up) || { x: 0, y: 0 }, K = KINDS[kind] || {}, f = K.how === 'missile' ? null : impact(S, kind);
  const o = { fpm, point: null, shown: null, held: false, under: 0, line: null, t: null, cue: 1, bar: null, fall: f ? f.t : 0, steer: null, box: null, slant: f ? f.slant : null, nm: null, x: f ? f.x : null, min: null, max: null, best: null, inZone: false, why: '' };
  if (f) {
    const p = f.on, down = p || beside(S, course, up - 6); o.point = p && { x: p.x, y: p.y };
    if (p && p.y >= -low) o.shown = { ...o.point }; else if (down && down.y < fpm.y) { const k = (-low - fpm.y) / (down.y - fpm.y); o.shown = { x: fpm.x + (down.x - fpm.x) * k, y: -low }; o.held = true; o.under = p ? -low - p.y : 90; }
    if (o.shown) o.line = [{ ...fpm }, { ...o.shown }];
  }
  const w = mark && placeOf(S, mark), q = w && solve(S, kind, w, { n, gap, pair, zone }); if (!q) { o.why = 'No target is designated.'; return o; }
  const b = onGlass(S, w), h = S.air.hdg + q.steer; o.box = b && { x: b.x, y: b.y };
  Object.assign(o, { t: q.t, slant: q.slant, nm: q.nm, x: q.x, min: q.min ?? null, max: q.max ?? null, best: q.best ?? null, inZone: q.inZone, cue: q.t === null ? 1 : clamp(q.t / from, 0, 1), steer: { off: q.steer, top: beside(S, h, up + high), mid: beside(S, h, up), foot: beside(S, h, up - 12) } });
  o.bar = abs(q.steer) < 60 ? beside(S, h, up + high * o.cue) : null;
  if (!q.inZone) o.why = q.min !== undefined ? q.d > q.max ? 'Too far away: get closer.' : q.d < q.min ? 'Too close: go round again.' : `Turn ${round(abs(q.steer))} degrees ${q.steer > 0 ? 'right' : 'left'}.` : q.t === null ? 'It cannot come down on the mark from here.' : q.t < -.5 ? 'Too late: you are past the point. Go round again.' : abs(q.off) > 150 && abs(q.steer) > 1 ? `Turn ${round(abs(q.steer))} degree${round(abs(q.steer)) === 1 ? '' : 's'} ${q.steer > 0 ? 'right' : 'left'}.` : 'Not yet: too early.';
  return o;
}
/* names as the target what is seen at x, y on the glass, a thing if one is within `snap` degrees, else the ground there. null: sky */
export function markOn(S, x, y, { snap = 0 } = {}) {
  let best = null, d = snap; for (const o of S.strike.things) { const p = snap && o.type !== 'field' && onGlass(S, o); if (p && hypot(p.x - x, p.y - y) < d) { d = hypot(p.x - x, p.y - y); best = o.id; } }
  const A = axes(S.air.hdg, S.air.pitch, S.air.bank), g = best ? placeOf(S, best) : ray(S, eye(S), unit(A.f.map((v, i) => v + A.r[i] * x * RAD + A.u[i] * y * RAD))); if (!g) return null;
  return S.strike.mark = { n: g.n, e: g.e, u: g.u, ...(best ? { id: best } : {}) };
}

/* ---------------- what hangs under the wings ----------------
   { stations:[{ no, kind, left, max, side }], sel: the kind that is chosen, mode, qty, gap, fuze } */
export const storesState = (stations, o = {}) => { const no = stations.map(s => s.no), mid = (min(...no) + max(...no)) / 2, L = stations.map(s => ({ max: s.left, side: sign(s.no - mid), ...s })); return { stations: L, sel: (L.find(s => s.left > 0 && s.kind) || {}).kind || null, mode: 'ccip', qty: 1, gap: 0, fuze: 'armed', ...o }; };
const kinds = T => [...new Set(T.stations.map(s => s.kind).filter(Boolean))];
export const leftOf = (S, kind = S.stores.sel) => S.stores.stations.reduce((n, s) => n + (s.kind === kind ? s.left : 0), 0);
/* the next kind there is any of; back: -1 for the one before */
export function nextStore(S, by = 1) { const T = S.stores, L = kinds(T); if (!L.length) return null; let i = L.indexOf(T.sel); if (i < 0) i = by > 0 ? -1 : 0; for (let j = 0; j < L.length; j++) { i = (i + by + L.length) % L.length; if (leftOf(S, L[i]) > 0) break; } return T.sel = L[i]; }
/* n of the chosen kind go: from the fullest station, one side and then the other. [{ no, side }], fewer if there are no more */
export function take(S, n = S.stores.qty, kind = S.stores.sel) {
  const T = S.stores, out = [], sum = q => T.stations.reduce((a, s) => a + (s.side === q ? s.left : 0), 0);
  for (let i = 0; i < n; i++) { const L = T.stations.filter(s => s.kind === kind && s.left > 0); if (!L.length) break; const heavy = sum(-1) >= sum(1) ? -1 : 1, s = L.sort((a, b) => b.left - a.left || (b.side === heavy) - (a.side === heavy) || abs(b.side) - abs(a.side) || a.no - b.no)[0]; s.left--; out.push({ no: s.no, side: s.side }); }
  return out;
}
export const refill = (S, kind) => { for (const s of S.stores.stations) if (!kind || s.kind === kind) s.left = s.max; };

/* ---------------- a page of 480 x 480 ---------------- in the strokes the jets' own pages are written with */
export function pageWord(k, s, x, y, { h = 14.5, ink = '#4fe07a', box = false, frame = false, align = 'center' } = {}) {
  s = String(s ?? ''); if (!s.trim()) return; const w = h * .64, gap = h * .26, wide = s.length * (w + gap) - gap, a = align === 'left' ? x : align === 'right' ? x - wide : x - wide / 2;
  k.save(); if (box) { k.fillStyle = ink; k.fillRect(a - 3, y - h / 2 - 3, wide + 6, h + 6); } k.strokeStyle = box ? '#05060a' : ink; text(k, s, a, y - h / 2, { h, w, gap, width: h * .115 });
  if (frame) { k.strokeStyle = ink; k.lineWidth = 1.6; k.strokeRect(a - 4, y - h / 2 - 4, wide + 8, h + 8); } k.restore();
}
/* the words beside the buttons, five to a side, '' for none. A star before a word: it is chosen, and filled. Several lines: 'QTY|4' */
export const BUTTONS = { top: [94, 167, 239, 311, 383], bottom: [94, 167, 239, 311, 383], left: [92, 164, 236, 308, 380], right: [92, 164, 236, 308, 380] };
export function pageWords(k, d, { ink, h = 14.5, at = BUTTONS, edge = 19 } = {}) {
  const say = (s, x, y, align) => { if (!s) return; const box = s[0] === '*', L = (box ? s.slice(1) : s).split('|'); L.forEach((q, i) => pageWord(k, q, x, y + (i - (L.length - 1) / 2) * h * 1.35, { ink, h, box, align })); };
  (d.top || []).forEach((s, i) => say(s, at.top[i], edge + (String(s).includes('|') ? h * .7 : 0), 'center')); (d.bottom || []).forEach((s, i) => say(s, at.bottom[i], 480 - edge - (String(s).includes('|') ? h * .7 : 0), 'center')); (d.left || []).forEach((s, i) => say(s, 12, at.left[i], 'left')); (d.right || []).forEach((s, i) => say(s, 468, at.right[i], 'right'));
}
export const storesData = (S, words = {}) => { const T = S.stores; return { stations: T.stations.map(s => ({ no: s.no, kind: s.kind || '', left: s.left, max: s.max, side: s.side })), sel: T.sel, mode: T.mode, qty: T.qty, gap: T.gap, fuze: T.fuze, ...words }; };
/* names: { mk82:'MK82' … }. words: false leaves out mode, number, gap and fuse, for a jet that writes its own */
export function storesPage(k, d, { ink = '#4fe07a', names = {}, words = true, y = 214, h = 13, title = '' } = {}) {
  const L = d.stations, no = L.map(s => s.no), a = min(...no), b = max(...no), n = max(1, b - a), X = s => 240 + ((s - a) / n - .5) * (b > a ? 316 : 0), Y = s => y + 24 + 34 * (1 - abs((s - a) / n - .5) * 2), say = s => names[s] || String(s).toUpperCase(), tight = L.length > 7;
  k.save(); k.strokeStyle = ink; k.lineWidth = 1.7; k.lineJoin = 'round';
  /* the jet from behind: a wing with a body in the middle */
  k.beginPath(); k.moveTo(58, y); k.lineTo(206, y + 12); k.quadraticCurveTo(210, y - 20, 240, y - 20); k.quadraticCurveTo(270, y - 20, 274, y + 12); k.lineTo(422, y); k.moveTo(422, y + 4); k.lineTo(274, y + 21); k.quadraticCurveTo(264, y + 34, 240, y + 34); k.quadraticCurveTo(216, y + 34, 206, y + 21); k.lineTo(58, y + 4); k.stroke();
  for (const s of L) {
    const x = X(s.no), q = Y(s.no) + 12, sel = s.kind && s.kind === d.sel; pageWord(k, s.no, x, q, { ink, h: h * .85, box: sel && s.left > 0 });
    if (!s.kind) continue; const low = tight && (s.no - a) & 1 ? h * 3.6 : 0; if (low) lines(k, [[x, q + h * .8, x, q + low + h * .5]]);
    pageWord(k, s.left ? s.left : '0', x, q + h * 1.6 + low, { ink, h }); pageWord(k, say(s.kind), x, q + h * 3.1 + low, { ink, h: h * (tight ? .78 : .9), frame: sel });
  }
  if (title) pageWord(k, title, 240, 60, { ink, h: h * 1.25 });
  if (words) [['MODE', String(d.mode).toUpperCase()], ['QTY', d.qty], d.gap ? ['GAP', d.gap + ' FT'] : null, ['FUZE', String(d.fuze).toUpperCase()]].filter(Boolean).forEach(([p, q], i) => { pageWord(k, p, 150, 98 + i * h * 1.7, { ink, h, align: 'left' }); pageWord(k, q, 236, 98 + i * h * 1.7, { ink, h, align: 'left' }); });
  k.restore(); return `${d.sel ? say(d.sel) : 'Nothing'} chosen, ${L.reduce((v, s) => v + (s.kind === d.sel ? s.left : 0), 0)} left`;
}
