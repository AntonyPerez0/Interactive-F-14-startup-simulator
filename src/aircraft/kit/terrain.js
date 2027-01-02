/* ============================================================
   JET KIT · THE GROUND, SEEN
   The country under S.strike (kit/ground.js) from any place in any direction, in true perspective: hills, roads, a town, trees, fields, the sea,
   and on it what there is to be hit, bombs and rockets on their way, bursts, dust and smoke. The window of a jet uses it through outside(),
   which needs nothing said: a jet with S.strike gets this ground, one without keeps the picture of the sky. A sensor calls it itself:

     const d = groundData(S)                 plain values, everything the picture depends on. Goes into the data() of an instrument
     paintGround(k, d, cam, box, opt)        the sky and the land, into box [x, y, w, h] of the 2D context k
     paintThings(k, d, cam, box, opt)        what is on it, over that

   cam      { x, y, deg, lean }: the pixel the nose points at and pixels to a degree THERE. As for outside(); a point of the world is where seen(d, cam, [n, e, u]) says
   from     another eye than the pilot's: groundData(S, { hdg, pitch, bank }) looks that way from the jet, and { at:[n, e, u] } as well from somewhere else
   opt      sky    { img, ok, w, h, up, top, haze } of outside.js, or nothing for a plain sky
            tone   'ccd' grey, 'whot' hot is white, 'bhot' hot is black; left out: colours
   S.strike.land   'desert' the brown Gulf coast; 'plain' yellow grass with round irrigated fields; 'field' green farmland with woods; 'sea'; 'coast' desert with the sea
                   on one side. Roads, a town, trees and fields are laid from `seed` round `mid`, never on the things. To say where they go:
     scene  { mid:{ n, e } the middle of it all, else the first of the things as groundTick() first finds it, towns:[{ n, e, r }], coast:{ n, e, hdg } the sea is that way, roads:[{ to:[[n, e], …], w, bed: true for a dry river bed: pale }], bare:true for nothing at all, look:{ tint, fog } other than the land's own, for paler sand or clearer air }
   Things are those of SIZES in ground.js. A `field` is a round one; `cut`: a quarter of it was never sown, from that bearing on round to the right, so that it can be told from the others round it. `pale`: 2 makes a thing twice as bright for a camera (ccd). A group is a column: `of` what (a type, or some in turn, 'truck' if left out) and `count` of them; size: [long, wide, high] makes one larger or smaller.

   The land is painted by WebGL on one canvas that all share. Where there is none, only one that a program plays, or it was lost, a coarser one is worked out by hand (slowly()), with everything in
   the same place. Nothing is touched before the first picture is asked for. What it draws depends only on the state.
   ============================================================ */
import { clear, groundAt, KINDS, ray, seen, SIZES, sizeOf, whole } from './ground.js';
import { axes, body, clamp, dot, flat, glow, mix, noise, puff, quad, RAD, rgb, twice } from './paint.js';

const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000, r5 = v => Math.round(v * 1e5) / 1e5, DEG = 1 / RAD;
/* a lower sun than that of the aircraft: it is evening in the guide, and the ground lives by its shadows */
const SUN = (() => { const v = [.55, -.62, .5], l = Math.hypot(...v); return v.map(n => n / l); })(), SHADE = [-SUN[0] / SUN[2], -SUN[1] / SUN[2]];
const WIND = [9, 13];                                                       // ft/s: what the smoke drifts with

const TILES = { sand: { src: 'assets/ground/sand.webp', mean: [118, 91, 74] }, grass: { src: 'assets/ground/grass.webp', mean: [177, 159, 114] }, crop: { src: 'assets/ground/crop.webp' } };
/* tint: the tile times this. fog: the feet after which two thirds of it is haze */
const LANDS = {
  desert: { tile: 'sand', tint: [1.04, 1.03, .97], fog: 82000, relief: 1, towns: 2, trees: 420, tracks: 1, dust: [198, 168, 136] },
  plain: { tile: 'grass', tint: [.86, .84, .76], fog: 78000, relief: .35, rounds: 1, trees: 160, tracks: 1, dust: [188, 170, 128] },
  field: { tile: 'grass', tint: [.6, .68, .62], fog: 74000, relief: .6, parcels: 1, towns: 2, trees: 700, tracks: 1, dust: [150, 134, 104] },
  sea: { tile: 'sand', tint: [1, 1, 1], fog: 95000, relief: 0, wet: 1, dust: [236, 242, 244] },
};
LANDS.coast = { ...LANDS.desert, wet: 2 };
const landOf = s => ({ ...LANDS[s.land] || LANDS.desert, ...s.scene && s.scene.look });

/* ---------------- what the picture depends on ---------------- */
const only = (o, ...keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));      // what is not said is left out
let seenTimes = 0;                                                            // goes up when a tile has come, or the graphics card has: it is painted again
export function groundData(S, from) {
  const a = S.air, s = S.strike, at = from && from.at, look = from || a, fine = from ? r5 : r3;            // a sensor's picture may be one degree wide
  return {
    v: seenTimes,
    air: { hdg: fine(look.hdg), pitch: fine(look.pitch), bank: r3(look.bank || 0), alt: r1(at ? at[2] : a.alt), tas: Math.round(a.tas) },
    strike: {
      me: at ? { n: r1(at[0]), e: r1(at[1]) } : { n: r1(s.me.n), e: r1(s.me.e) }, floor: s.floor, land: s.land, seed: s.seed, hills: s.hills, scene: s.scene || null,
      now: landOf(s).wet ? r1(s.now) : 0,
      things: s.things.map(t => ({ id: t.id, type: t.type, n: r1(t.n), e: r1(t.e), hdg: r1(t.hdg || 0), v: Math.round(t.v || 0), ...only(t, 'alt', 'size', 'of', 'count', 'home', 'cut', 'pale'), hot: t.hot ? 1 : 0, radiates: t.radiates ? 1 : 0, smoke: t.smoke ? 1 : 0, gone: t.gone === null || t.gone === undefined ? null : r3(t.gone) })),
      falling: s.falling.map(f => Object.defineProperty({ kind: f.kind, t: r3(f.t), over: f.over === null ? null : r3(f.over), open: f.open === null ? null : r3(f.open), p: f.p.map(r1), v: f.v.map(r1) }, 'trail', { value: f.trail })),      // its trail is long, and changes only with t: nobody has to compare it
      bursts: s.bursts.map(b => ({ n: r1(b.n), e: r1(b.e), u: r1(b.u), t: r3(b.t), size: b.size, hit: b.hit ? 1 : 0, dud: b.dud ? 1 : 0 })),
    },
  };
}

/* ---------------- the country ---------------- laid once for a place, from its seed: lists in feet, north and east */
const turn = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/* how far out to sea, ft; less than nothing is dry. The same sum is in the shader */
const wetAt = (c, n, e) => { const x = (n - c.n) * c.c + (e - c.e) * c.s, y = (e - c.e) * c.c - (n - c.n) * c.s; return x + 900 * Math.sin(y * .00031 + c.k) + 380 * Math.sin(y * .0011 + 2) + 120 * Math.sin(y * .0041); };
const FLATS = ['runway', 'field'], FINE = 13000, MID = 38000, WIDE = 96000;         // how much country each of the three charts holds, ft
let lands = null;
/* the same country for a radar: { mid, L, roads, houses, rounds, coast, turn }, and how far out at sea a place is, ft */
export const countryOf = d => country(d), seaAt = (C, n, e) => wetAt(C.coast, n, e);
function country(d) {
  const s = d.strike, L = landOf(s), scene = s.scene || {}, at0 = t => t.home || [whole(t.n), whole(t.e)];
  /* nothing is laid anew because somebody drives, or stops when he is hit: he counts where he set off */
  const all = s.things.map(t => t.cut === undefined ? [t.type, ...at0(t)] : [t.type, ...at0(t), t.cut]), [n0, e0] = s.things.length ? at0(s.things[0]) : [0, 0], mid = scene.mid || { n: n0, e: e0 };
  const key = JSON.stringify([s.land, s.seed, s.floor, s.hills, { ...scene, mid: 0 }, mid, all]);
  if (lands && lands.key === key) return lands;
  let i = s.seed * 977 + 13; const R = () => noise(i++), a0 = R() * Math.PI, C = { key, mid, L, roads: [], houses: [], trees: [], towns: [], rounds: [], parcels: [], woods: [], coast: null };
  const near = (n, e, r) => s.things.some(t => Math.hypot(at0(t)[0] - n, at0(t)[1] - e) < r + (t.type === 'runway' ? sizeOf(t)[0] / 2 : 0)), go = (a, r) => ({ n: mid.n + Math.cos(a) * r, e: mid.e + Math.sin(a) * r });
  if (L.wet === 2) { const c = scene.coast || { ...go(a0 + 1.57, 9000), hdg: a0 * DEG + 90 }; C.coast = { n: c.n, e: c.e, c: Math.cos(c.hdg * RAD), s: Math.sin(c.hdg * RAD), k: s.seed % 6 }; }
  const dry = (n, e, m = 150) => !C.coast || wetAt(C.coast, n, e) < -m;
  if (L.wet !== 1 && !scene.bare) {
    /* tracks: two side by side past the middle, one across, further ones */
    const track = (from, a, w, twin, bend = 1) => { const P = [], k = R() * 6; for (let x = -46000; x <= 46000; x += 400) { const y = bend * (1500 * Math.sin(x * .00016 + k) - 1500 * Math.sin(k) + 260 * (Math.sin(x * .0009 + k) - Math.sin(k))), [n, e] = turn(a, x, y); P.push([from.n + n, from.e + e]); } C.roads.push({ to: P, w, twin }); };
    if (scene.roads) C.roads.push(...scene.roads);
    else if (L.tracks) { const [n, e] = turn(a0, 0, 260); track({ n: mid.n + n, e: mid.e + e }, a0, 26, s.land !== 'field'); track(go(a0 + .4, 3900), a0 + 1.25, 20, false); track(go(a0 + 2.6, 9000), a0 + .5, 30, false, .6); track(go(a0 - 1.8, 15000), a0 + 1.9, 30, false, .6); }
    C.towns = scene.towns || (L.towns ? [{ ...go(a0 + 1.25, 6100), r: 2300 }, { ...go(a0 - 1.1, 14500), r: 4200 }, { ...go(a0 + 3.4, 19000), r: 3000 }] : []);
    for (const T of C.towns) {
      const a = T.a = a0 + R() * .5, bw = 330, bl = 520, st = 44; T.blocks = [];
      const edge = (n, e) => Math.hypot(n, e) < T.r * (.74 + .3 * Math.sin(Math.atan2(e, n) * 3 + s.seed) * Math.sin(Math.atan2(e, n) * 2 + 1));
      const far = Math.hypot(T.n - mid.n, T.e - mid.e) > 9000;
      for (let x = -T.r; x < T.r; x += bw + st) for (let y = -T.r; y < T.r; y += bl + st) {
        const [cn, ce] = turn(a, x + bw / 2, y + bl / 2); if (!edge(cn, ce) || R() < .06 || !dry(T.n + cn, T.e + ce, 300)) continue;
        T.blocks.push([x, y, bw, bl]);
        for (let u = 0; u < 5; u++) for (let v = 0; v < 8; v++) {
          if (R() < (far ? .45 : .2)) continue;
          const w = 32 + R() * 22, l = 34 + R() * 26, hx = x + 8 + u * 66 + w / 2 + R() * 6, hy = y + 6 + v * 65 + l / 2 + R() * 4, [n, e] = turn(a, hx, hy), N = T.n + n, E = T.e + e;
          if (near(N, E, 260)) continue;
          const c = R(), q = .82 + R() * .3; C.houses.push({ n: N, e: E, a, w, l, h: R() < .05 ? 40 + R() * 30 : 11 + R() * 14, col: (c < .62 ? [206, 194, 172] : c < .8 ? [186, 166, 140] : c < .93 ? [168, 164, 160] : [204, 176, 112]).map(v => v * q) });
        }
        for (let u = 0; u < 3; u++) if (R() < .5) { const [n, e] = turn(a, x + R() * bw, y + R() * bl); C.trees.push([T.n + n, T.e + e, 16 + R() * 16]); }
      }
    }
    if (L.rounds) for (let x = -13; x <= 13; x++) for (let y = -13; y <= 13; y++) { if (R() < .3) continue; const [n, e] = turn(a0, x * 3300 + 1500, y * 3300 + 1700), N = mid.n + n, E = mid.e + e; if (!s.things.some(t => t.type === 'field' && Math.hypot(t.n - N, t.e - E) < 2900) && !near(N, E, 1500)) C.rounds.push({ n: N, e: E, r: 1320, a: R() * 360, dry: R() }); }
    if (L.parcels) {
      const cols = [[98, 110, 62], [126, 120, 76], [84, 98, 58], [140, 126, 92], [112, 98, 72], [76, 92, 60], [150, 142, 98]], cw = 1050, cl = 1700;
      for (let x = -44; x < 44; x++) for (let y = -27; y < 27; y++) {
        const big = noise((x >> 2) * 31 + (y >> 1) * 17 + s.seed), [n, e] = turn(a0 + .1, (x + .5) * cw, (y + .5) * cl), N = mid.n + n, E = mid.e + e, wood = big > .74 && !near(N, E, 1500);
        if (wood) { C.woods.push([x * cw, y * cl, cw + 30, cl + 30]); if (Math.hypot(n, e) < 9500) for (let j = 0; j < 150; j++) { const [tn, te] = turn(a0 + .1, (x + R()) * cw, (y + R()) * cl); if (C.trees.length < 3600) C.trees.push([mid.n + tn, mid.e + te, 32 + R() * 22]); } }
        else if (R() < .85) for (let j = 0, m = 1 + Math.floor(R() * 3); j < m; j++) C.parcels.push([x * cw + cw * j / m, y * cl, cw / m, cl, cols[Math.floor(R() * cols.length)], .35 + R() * .5]);
      }
      C.turn = a0 + .1;
    }
    for (let j = 0; j < (L.trees || 0); j++) { const g = R() * 6.283, q = 500 + R() ** .7 * 15000, m = 1 + Math.floor(R() * 5), c = go(g, q); for (let l = 0; l < m; l++) { const n = c.n + (R() - .5) * 300, e = c.e + (R() - .5) * 300; if (!near(n, e, 140) && dry(n, e)) C.trees.push([n, e, 13 + R() * 17]); } }
  }
  for (const t of s.things) if (t.type === 'field') C.rounds.push({ n: t.n, e: t.e, r: sizeOf(t)[0] / 2, a: 0, dry: 0, ...only(t, 'cut') });
  if (C.rounds.length) C.trees = C.trees.filter(([n, e]) => !C.rounds.some(q => Math.hypot(q.n - n, q.e - e) < q.r + 30));
  C.maps = null; lands = C; return C;
}
/* the flat part of it from straight above, on a canvas: `ft` of country round the middle. Three of them, so that a road or a town that goes on from one to the next looks the same in both */
function chart(d, C, px, ft) {
  const o = document.createElement('canvas'), k = o.getContext && o.getContext('2d'); if (!k) return null;
  o.width = o.height = px; const z = px / ft, one = 1 / z, close = ft === FINE, near = ft < WIDE;
  k.setTransform(z, 0, 0, z, px / 2 - C.mid.e * z, px / 2 + C.mid.n * z);
  const to = (a, x, y, c = C.mid) => { const [n, e] = turn(a, x, y); return [c.e + e, -c.n - n]; }, area = (a, [x, y, w, l], c) => { k.beginPath(); [[x, y], [x + w, y], [x + w, y + l], [x, y + l]].forEach(([p, q], i) => i ? k.lineTo(...to(a, p, q, c)) : k.moveTo(...to(a, p, q, c))); k.closePath(); };
  for (const [x, y, w, l, col, a] of C.parcels) { area(C.turn, [x + 14, y + 14, w - 28, l - 28]); k.fillStyle = rgb(col, a); k.fill(); if (close) { k.strokeStyle = rgb(col.map(v => v * .8), .35); k.lineWidth = 9; for (let j = 40; j < w - 20; j += 34) { k.beginPath(); k.moveTo(...to(C.turn, x + j, y + 20)); k.lineTo(...to(C.turn, x + j, y + l - 20)); k.stroke(); } } }
  for (const w of C.woods) { area(C.turn, w); k.fillStyle = rgb([46, 58, 38], .93); k.fill(); }
  /* crowns of trees, so that a wood is no carpet, and its edge no line */
  C.woods.forEach(([x, y, w, l], i) => { if (Math.hypot(x + w / 2, y + l / 2) > (close ? 9500 : near ? 26000 : 36000)) return; const big = close ? 1 : near ? 1.6 : 3; for (let j = 0, m = close ? 420 : near ? 150 : 40; j < m; j++) { const t = i * 1009 + j, [p, q] = to(C.turn, x - 25 + noise(t) * (w + 30), y - 25 + noise(t + .4) * (l + 30)); k.fillStyle = rgb(mix([34, 46, 30], [74, 84, 48], noise(t + .7)), .8); k.beginPath(); k.arc(p, q, (17 + 19 * noise(t + .2)) * big, 0, 7); k.fill(); } });
  const way = P => { k.beginPath(); P.forEach(([n, e], i) => i ? k.lineTo(e, -n) : k.moveTo(e, -n)); };
  k.lineJoin = 'round';
  for (const r of C.roads) for (const side of r.twin ? [-46, 46] : [0]) {
    const P = side ? r.to.map(([n, e], i) => { const [a, b] = [r.to[Math.max(0, i - 1)], r.to[Math.min(r.to.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [n - (b[1] - a[1]) / l * side, e + (b[0] - a[0]) / l * side]; }) : r.to, w = r.w || 26;
    /* where a dot of the chart is wider than the road, it is as much paler */
    const wide = Math.max(w, one * 1.1); way(P);
    if (r.bed) { for (const [a, b, c] of [[1.5, [168, 140, 116], .5], [1, [222, 204, 178], .95], [.35, [238, 224, 202], .8]]) { k.strokeStyle = rgb(b, c * Math.min(1, w * a / one)); k.lineWidth = Math.max(w * a, one * 1.1); k.stroke(); } continue; } if (w > one) { k.strokeStyle = rgb([92, 78, 68], .28); k.lineWidth = w * 2; k.stroke(); } k.strokeStyle = rgb([84, 69, 58], .88 * w / wide); k.lineWidth = wide; k.stroke();
  }
  const crop = tile('crop');
  for (const q of C.rounds) {
    k.save(); k.translate(q.e, -q.n); if (q.cut !== undefined) { k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, q.r + 27, q.cut * RAD, (q.cut + 270) * RAD); k.closePath(); k.clip(); } k.rotate(q.a * RAD); k.fillStyle = rgb([92, 84, 72], .8); k.beginPath(); k.arc(0, 0, q.r + 26, 0, 7); k.fill(); k.globalAlpha = q.dry > .75 ? .45 : 1;
    if (crop.ok) k.drawImage(crop.img, -q.r, -q.r, 2 * q.r, 2 * q.r); else { k.fillStyle = rgb([78, 96, 54]); k.beginPath(); k.arc(0, 0, q.r, 0, 7); k.fill(); }
    k.restore();
  }
  for (const T of C.towns) {
    k.fillStyle = rgb([92, 80, 70], .85); for (const [x, y, w, l] of T.blocks || []) { area(T.a, [x - 24, y - 24, w + 48, l + 48], T); k.fill(); }
    (T.blocks || []).forEach(([x, y, w, l], i) => { k.fillStyle = rgb(mix([134, 112, 92], [112, 100, 88], noise(i)), .95); area(T.a, [x, y, w, l], T); k.fill(); });
  }
  if (C.coast) { /* the pale edge of the beach is the shader's */ }
  /* a house: its shadow, that is where it stands and the same moved away from the sun, joined up; and its roof, for whoever sees no more of it than this */
  for (const h of C.houses) {
    if (!near) { k.fillStyle = 'rgba(40,34,34,.6)'; k.fillRect(h.e + 8, -h.n, h.l, h.w); k.fillStyle = rgb(h.col.map(v => v * .85)); k.fillRect(h.e - h.l / 2, -h.n - h.w / 2, h.l, h.w); continue; }
    const P = [[-h.w, -h.l], [h.w, -h.l], [h.w, h.l], [-h.w, h.l]].map(([x, y]) => { const [n, e] = turn(h.a, x / 2, y / 2); return [h.e + e, -(h.n + n)]; }), v = [SHADE[1] * h.h, -SHADE[0] * h.h], to2 = Q => { k.beginPath(); Q.forEach((p, i) => i ? k.lineTo(...p) : k.moveTo(...p)); k.fill(); };
    k.fillStyle = 'rgba(26,22,24,.62)'; to2(hull([...P, ...P.map(p => [p[0] + v[0], p[1] + v[1]])])); if (small) { k.fillStyle = rgb(h.col.map(v => v * .85)); to2(P); }
  }
  if (near) { k.fillStyle = 'rgba(26,22,24,.55)'; for (const [n, e, h] of C.trees) { const v = [SHADE[1] * h * .55, -SHADE[0] * h * .55]; k.beginPath(); k.ellipse(e + v[0], -n + v[1], h * 1.1, h * .3, Math.atan2(v[1], v[0]), 0, 7); k.fill(); } }
  else { k.fillStyle = 'rgba(48,56,38,.5)'; for (const [n, e, h] of C.trees) k.fillRect(e - h / 2, -n - h / 2, h, h); }
  return o;
}
/* the outline round some points */
function hull(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = Q => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(P), ...half(P.reverse())];
}
function tile(name) {
  const t = TILES[name];
  if (!t.img && typeof Image !== 'undefined') {
    t.img = new Image(); t.img.onload = () => { t.ok = true; seenTimes++; if (name === 'crop' && lands) lands.maps = null; if (G) G.world = null; }; t.img.onerror = () => { t.img = null; };
    t.img.src = /^data:/.test(t.src) ? t.src : new URL(t.src, document.baseURI || 'http://x/').href;
  }
  return t;
}
function charts(d, C) { if (!C.maps) { const n = small ? 1024 : 2048; C.maps = { wide: chart(d, C, n, WIDE), mid: chart(d, C, byHand ? 2048 : n, MID), fine: chart(d, C, n, FINE) }; } return C.maps; }
let small = false, byHand = false;                                                            // half the detail in the charts: a phone, or by hand

/* ---------------- WebGL ---------------- */
const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec3 uEye, uF, uR, uSkyBox, uTop, uHaze; uniform float uHdg, uFog, uFloor, uHasSky, uNear; uniform int uTone; uniform sampler2D uSky, uRim;
vec3 heaven(float az, float el, float lod) {
  if (uHasSky < .5) return mix(uHaze, uTop, clamp(el / 45., 0., 1.));
  float W = uSkyBox.x, u = mod(az * 28. + uHdg * 28. + W * .42, 2. * W), v = el * 28.;
  vec3 c = textureLod(uSky, vec2((u > W ? 2. * W - u : u) / W, abs(uSkyBox.z - v) / uSkyBox.y), lod).rgb;
  return mix(c, uTop, smoothstep(uSkyBox.z * .8, uSkyBox.z * 1.8, v));
}
float azOf(vec3 d) { return degrees(atan(dot(d.xy, uR.xy), dot(d.xy, uF.xy))); }
/* where the ground ends: the sky just over it, all of one colour from left to right a little */
vec3 rim(float az) { if (uHasSky < .5) return uHaze; float W = uSkyBox.x, u = mod(az * 28. + uHdg * 28. + W * .42, 2. * W); return texture(uRim, vec2((u > W ? 2. * W - u : u) / W, .5)).rgb; }
vec3 shown(vec3 c, float hot) {
  if (uTone == 0) return c;
  float g = dot(c, vec3(.3, .55, .15)); if (uTone == 1) return vec3(clamp((g - .3) * 1.2 + .4, 0., 1.));
  g = clamp((g - .3) * .7 + .34 + hot, 0., 1.); return vec3(uTone == 2 ? g : 1. - g);
}
/* the haze lies low: from high up you look through less of it */
float misty(float r) { float h = max(uEye.z - uFloor, 100.) / 9000.; r *= (1. - exp(-h)) / h; return max(1. - exp(-pow(r / uFog, 1.25)), smoothstep(2.5e5, 9e5, r)); }
`;
const SKY_V = `#version 300 es
in vec2 p; uniform vec3 uD, uDx, uDy; out vec3 vD; void main() { vD = uD + p.x * uDx + p.y * uDy; gl_Position = vec4(p, 0., 1.); }`;
const SKY_F = COMMON + `in vec3 vD; out vec4 o;
void main() { vec3 d = normalize(vD); float az = azOf(d), el = degrees(asin(d.z)); vec3 c = mix(rim(az), heaven(az, el, 0.), smoothstep(0., 1.5, el)); o = vec4(uTone > 1 ? vec3(uTone == 2 ? .12 : .88) : shown(c, 0.), 1.); }`;
const LAND_V = `#version 300 es
in vec3 p; in vec2 s; uniform mat4 uM; uniform vec3 uEye; out vec3 vP; out vec2 vS; void main() { vP = p; vS = s; gl_Position = uM * vec4(p - uEye, 1.); }`;
const LAND_F = COMMON + `in vec3 vP; in vec2 vS; out vec4 o;
uniform sampler2D uTile, uWide, uMiddle, uFine; uniform vec3 uTint, uSun, uMean; uniform vec2 uMid; uniform vec4 uCoast; uniform float uCoastK, uRelief, uNow; uniform int uWet;
vec3 T(vec2 p, float s) { return texture(uTile, p / s).rgb / uMean; }
float lum(vec3 c) { return dot(c, vec3(.33)); }
/* so large that near by one of its dots would be a hill: never sharper than this */
vec3 wide_(vec2 p, float s, float least) { vec2 a = dFdx(p), b = dFdy(p); return textureLod(uTile, p / s, max(least, log2(max(length(a), length(b)) * 512. / s))).rgb / uMean; }
vec4 chart(sampler2D m, vec2 p, float ft) { vec2 q = p - uMid; return texture(m, vec2(q.y, -q.x) / ft + .5); }
float out_(vec2 p) { vec2 q = p - uCoast.xy; float x = dot(q, uCoast.zw), y = q.y * uCoast.z - q.x * uCoast.w; return x + 900. * sin(y * .00031 + uCoastK) + 380. * sin(y * .0011 + 2.) + 120. * sin(y * .0041); }
void main() {
  vec3 to = vP - uEye; float r = length(to), az = azOf(to); vec3 d = to / r, hz = rim(az); vec2 p = vP.xy;
  vec2 a = vec2(p.x * .83 - p.y * .56, p.x * .56 + p.y * .83), b = vec2(p.x * .31 + p.y * .95, p.y * .31 - p.x * .95);
  float wet = uWet == 1 ? 1e6 : uWet == 2 ? out_(p) : -1e6; vec3 c; float hot = 0.;
  if (wet > 0.) {
    vec2 q = vec2(a.x, a.y * .42), w1 = q / 520. + vec2(uNow * .004, 0.), w2 = b / 1900. - vec2(0., uNow * .0016), e = vec2(.012, 0.);
    float h0 = lum(texture(uTile, w1).rgb) + lum(texture(uTile, w2).rgb);
    vec2 g = vec2(lum(texture(uTile, w1 + e).rgb) + lum(texture(uTile, w2 + e).rgb), lum(texture(uTile, w1 + e.yx).rgb) + lum(texture(uTile, w2 + e.yx).rgb)) - h0;
    vec3 N = normalize(vec3(-g * 1.15, 1.)); float up = max(dot(N, -d), 0.);
    float F = .02 + .98 * pow(1. - up, 5.), swell = lum(T(b, 9000.)) * lum(T(a, 2600.));
    c = mix(vec3(.125, .27, .335) * (.72 + .28 * swell), mix(vec3(.36, .53, .61), hz, .35) * .92, F * .8) * (1. + 1.1 * (dot(N, uSun) - uSun.z));
    c += smoothstep(.56, .7, lum(texture(uTile, a / 610. + uNow * .003).rgb) * 1.25 * lum(T(b, 260.))) * .35 * (1. - smoothstep(2e3, 1.8e4, r));
    c = mix(vec3(.2, .36, .38), c, smoothstep(0., 700., wet)); c = mix(vec3(.72, .7, .64), c, smoothstep(0., 26., wet));
    hot = -.18;
  } else {
    /* one tile here, turned round there, so that nobody sees it come again */ float w = smoothstep(-.35, .35, sin(p.x / 1900. + 1.3 * sin(p.y / 2300.)) * sin(p.y / 1700. + sin(p.x / 2600.))); vec3 t1 = 1. + (mix(T(p, 1280.), T(a + 370., 1530.), w) - 1.) / sqrt(w * w + (1. - w) * (1. - w)), t2 = wide_(a, 5200., 1.2), t3 = wide_(b, 21000., 2.6), t = vec3(1.); float s_ = r * uNear, calm = 1. - .85 * smoothstep(6e3, 4e4, s_); t = mix(vec3(1.), t1, .46) * mix(vec3(1.), t2, .24 * calm) * mix(vec3(1.), t3, .7);
    float n = 1. - smoothstep(1500., 8000., s_); if (n > 0.) t *= mix(vec3(1.), T(a, 230.), .8 * n);
    vec2 up = uSun.xy * 240.; float rel = lum(t3) - lum(wide_(b + vec2(up.x * .31 + up.y * .95, up.y * .31 - up.x * .95), 21000., 2.6)); rel += .4 * calm * (lum(t2) - lum(wide_(a + 60. * vec2(uSun.x * .83 - uSun.y * .56, uSun.x * .56 + uSun.y * .83), 5200., 1.2)));
    c = uMean * uTint * t;
    vec2 q = abs(p - uMid); float in_ = 1. - smoothstep(${(FINE * .46).toFixed(1)}, ${(FINE * .495).toFixed(1)}, max(q.x, q.y)), on = 1. - smoothstep(${(WIDE * .44).toFixed(1)}, ${(WIDE * .495).toFixed(1)}, max(q.x, q.y));
    float half_ = 1. - smoothstep(${(MID * .42).toFixed(1)}, ${(MID * .495).toFixed(1)}, max(q.x, q.y));
    vec4 m = mix(mix(chart(uWide, p, ${WIDE.toFixed(1)}) * on, chart(uMiddle, p, ${MID.toFixed(1)}), half_), chart(uFine, p, ${FINE.toFixed(1)}), in_);
    c = c * (1. - m.a) + m.rgb * mix(1., lum(t1) * lum(t2), .7);
    if (uWet == 2) c = mix(c, vec3(.74, .62, .47), smoothstep(-70., -20., wet));
    vec3 N = normalize(vec3(-vS, 1.)); float slope = 1. - N.z;
    c *= (.36 + 1.25 * max(dot(N, uSun), 0.)) / (.36 + 1.25 * uSun.z) * (1. + uRelief * clamp(rel * 1.1, -.2, .2)) * (1. - .5 * slope);
    hot = m.a * .05;
  }
  o = vec4(mix(shown(c, hot), uTone > 1 ? vec3(.4) : shown(hz, 0.), misty(r) * (uTone > 1 ? .5 : 1.)), 1.);
}`;
/* houses and trees */
const STAND_V = `#version 300 es
in vec3 p; in vec3 c; in vec4 n; uniform mat4 uM; uniform vec3 uEye; out vec3 vP, vC, vN; out float vK; void main() { vP = p; vC = c; vN = n.xyz; vK = n.w; gl_Position = uM * vec4(p - uEye, 1.); }`;
const STAND_F = COMMON + `in vec3 vP, vC, vN; in float vK; uniform vec3 uSun; out vec4 o;
void main() { vec3 to = vP - uEye, N = normalize(vN); float r = length(to), l = .4 + .16 * N.z + .85 * max(dot(N, uSun), 0.); vec3 c = vC;
  if (vK > .5 && abs(N.z) < .5) { vec2 w = vec2(dot(vP.xy, vec2(-N.y, N.x)) / 11., vP.z / 10.5); vec2 q = abs(fract(w) - .5); c *= 1. - .5 * (1. - smoothstep(.2, .26, q.x)) * (1. - smoothstep(.2, .26, q.y)) * (1. - smoothstep(2500., 6500., r)); }
  o = vec4(mix(shown(c * l, vK > .5 ? .1 : -.05), uTone > 1 ? vec3(.4) : shown(rim(azOf(to)), 0.), misty(r) * (uTone > 1 ? .5 : 1.)), 1.); }`;

let G = null, off = false;                                                    // the one canvas; `off`: there is none to be had
/* for a look: what paints the ground, to do without the graphics card, and `full`: with WebGL even where a program plays the graphics card, which is five times slower than by hand */
export const terrain = { get by() { return open() && !G.lost ? 'webgl' : 'hand'; }, without(v = true) { off = v; seenTimes++; }, full(v = true) { open(); if (G) G.full = v; if (v) { small = byHand = false; if (lands) lands.maps = null; } seenTimes++; }, get gl() { return G && G.gl; } };
function open() {
  if (G || off) return off || G.weak && !G.full ? null : G;
  const o = typeof document !== 'undefined' && document.createElement('canvas'); let gl = null;
  try { gl = o && o.getContext && o.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); } catch { gl = null; }
  if (!gl || typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) { off = true; return null; }
  G = { o, gl, lost: false, world: null, sky: null };
  o.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; seenTimes++; });
  o.addEventListener('webglcontextrestored', () => { G.lost = false; G.world = G.sky = G.rim = null; if (!start()) off = true; seenTimes++; });
  if (!start()) { off = true; return null; }
  return G.weak && !G.full ? null : G;
}
function start() {
  const { gl } = G, prog = (v, f) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error('terrain:', gl.getProgramInfoLog(p), gl.getShaderInfoLog(gl.getAttachedShaders(p)[1])); return null; }
    const at = {}; return { p, u: n => n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n)) };
  };
  const i = gl.getExtension('WEBGL_debug_renderer_info'), who = i ? String(gl.getParameter(i.UNMASKED_RENDERER_WEBGL)) : '';
  G.weak = /swiftshader|llvmpipe|basic render|software/i.test(who); small = !G.full && typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches;
  G.sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  G.prog = { sky: prog(SKY_V, SKY_F), land: prog(LAND_V, LAND_F), stand: prog(STAND_V, STAND_F) };
  if (!G.prog.sky || !G.prog.land || !G.prog.stand) return false;
  G.all = gl.createVertexArray(); gl.bindVertexArray(G.all); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(G.prog.sky.p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  return true;
}
function texture(old, img, { wrap = true, mean, sharp = 4 } = {}) {
  const { gl } = G, t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...(mean || [0, 0, 0]), mean ? 255 : 0]));
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  if (G.sharp) gl.texParameterf(gl.TEXTURE_2D, G.sharp.TEXTURE_MAX_ANISOTROPY_EXT, small ? 2 : sharp);
  return t;
}
/* lines of the net the hills hang on: close together where there are any, further and further apart to the horizon */
function net(d, C) {
  const H = d.strike.hills, reach = clamp(Math.max(6000, ...H.map(h => Math.max(Math.abs(h.n - C.mid.n), Math.abs(h.e - C.mid.e)) + h.r + (h.long || 0) / 2)), 6000, 45000), N = H.length ? 110 : 8, step = 2 * reach / N, one = [];
  for (let i = 0; i <= N; i++) one.push(i * step - reach);
  for (let x = reach, g = step; x < 1.6e6;) { g *= 1.32; x += g; one.push(x); one.unshift(-x); }
  return one;
}
function world(d) {
  const C = country(d), t = tile(C.L.tile), { gl } = G, W = G.world;
  if (W && W.C === C && W.maps === C.maps && C.maps) return W;
  const old = W || {}, w = { C, ...old }; w.C = C;
  charts(d, C); w.maps = C.maps;
  w.tile = texture(old.tile, t.ok ? t.img : null, { mean: t.mean }); w.wide = texture(old.wide, C.maps.wide, { wrap: false, sharp: 8 }); w.mid = texture(old.mid, C.maps.mid, { wrap: false, sharp: 8 }); w.fine = texture(old.fine, C.maps.fine, { wrap: false, sharp: 8 });
  /* the hills */
  const X = net(d, C), m = X.length, h = new Float32Array(m * m), v = new Float32Array(m * m * 5), I = new Uint32Array((m - 1) * (m - 1) * 6);
  for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) h[i * m + j] = groundAt(d, C.mid.n + X[i], C.mid.e + X[j]);
  for (let i = 0, k = 0; i < m; i++) for (let j = 0; j < m; j++) { const a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(m - 1, j + 1); v[k++] = C.mid.n + X[i]; v[k++] = C.mid.e + X[j]; v[k++] = h[i * m + j]; v[k++] = (h[b * m + j] - h[a * m + j]) / (X[b] - X[a]); v[k++] = (h[i * m + e] - h[i * m + c]) / (X[e] - X[c]); }
  for (let i = 0, k = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I[k++] = a; I[k++] = a + 1; I[k++] = a + m; I[k++] = a + 1; I[k++] = a + m + 1; I[k++] = a + m; }
  const mesh = (was, p, data, attrs, idx) => {
    const o = was || { a: gl.createVertexArray(), b: gl.createBuffer(), i: gl.createBuffer() }; gl.bindVertexArray(o.a); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [n, size, type, norm, stride, at] of attrs) { const l = gl.getAttribLocation(p, n); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, stride, at); }
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); } o.n = idx ? idx.length : data.byteLength / attrs[0][4]; return o;
  };
  w.land = mesh(old.land, G.prog.land.p, v, [['p', 3, gl.FLOAT, false, 20, 0], ['s', 2, gl.FLOAT, false, 20, 12]], I);
  const s = standing(d, C); w.stand = mesh(old.stand, G.prog.stand.p, s, [['p', 3, gl.FLOAT, false, 20, 0], ['c', 3, gl.UNSIGNED_BYTE, true, 20, 12], ['n', 4, gl.BYTE, true, 20, 16]]);
  gl.bindVertexArray(null); G.world = w; return w;
}
/* the houses, five sides each, and the trees */
function standing(d, C) {
  const most = C.houses.length * 30 * 2 + C.trees.length * 60, buf = new ArrayBuffer(most * 20), F = new Float32Array(buf), B = new Uint8Array(buf), N = new Int8Array(buf); let k = 0;
  const pt = (n, e, u, col, nn, ne, nu, kind) => { const i = k * 5, j = k * 20; F[i] = n; F[i + 1] = e; F[i + 2] = u; for (let c = 0; c < 3; c++) B[j + 12 + c] = clamp(col[c], 0, 255); N[j + 16] = nn * 127; N[j + 17] = ne * 127; N[j + 18] = nu * 127; N[j + 19] = kind * 127; k++; };
  const box = (n, e, a, w, l, z0, z1, col, roof) => {
    const c = [[-w, -l], [w, -l], [w, l], [-w, l]].map(([x, y]) => { const [p, q] = turn(a, x / 2, y / 2); return [n + p, e + q]; });
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nn = (q[1] - p[1]) / L, ne = -(q[0] - p[0]) / L; for (const [r, z] of [[p, z0], [q, z0], [q, z1], [p, z0], [q, z1], [p, z1]]) pt(r[0], r[1], z, col, nn, ne, 0, 1); }
    for (const i of [0, 1, 2, 0, 2, 3]) pt(c[i][0], c[i][1], z1, roof, 0, 0, 1, 1);
  };
  C.houses.forEach((h, i) => {
    const u = groundAt(d, h.n, h.e), roof = h.col.map(v => v * (.8 + .2 * noise(i + 3))); box(h.n, h.e, h.a, h.w, h.l, u - 6, u + h.h, h.col, roof);
    if (noise(i) < .45) { const [n, e] = turn(h.a, h.w * (noise(i + 1) - .5) * .5, h.l * (noise(i + 2) - .5) * .5); box(h.n + n, h.e + e, h.a, h.w * .36, h.l * .34, u + h.h, u + h.h + 7, h.col, roof); }
  });
  C.trees.forEach(([n, e, h], i) => {                                       // a round crown on five sides, dark below
    const u = groundAt(d, n, e), t0 = noise(i + 9) * 6, col = mix([52, 62, 36], [84, 84, 50], noise(i)), low = col.map(v => v * .62), at = (j, z, r) => { const a = t0 + j * 1.2566; return [n + Math.cos(a) * r * h, e + Math.sin(a) * r * h, u + z * h, z < .5 ? low : col, Math.cos(a) * .8, Math.sin(a) * .8, z < .5 ? -.1 : .55, 0]; }, foot = [n, e, u + h * .1, low, 0, 0, -1, 0], tip = [n, e, u + h, col.map(v => v * 1.1), 0, 0, 1, 0];
    for (let j = 0; j < 5; j++) { const a = at(j, .32, .47), b = at(j + 1, .32, .47), c = at(j, .74, .4), g = at(j + 1, .74, .4); for (const p of [foot, b, a, a, b, g, a, g, c, c, g, tip]) pt(...p); }
  });
  return new Uint8Array(buf, 0, k * 20);
}
/* the eye: which way is forward, right and up before it leans, and how far it leans on the glass */
function eyeOf(d, cam) {
  const a = d.air, h = a.hdg * RAD, p = a.pitch * RAD;
  return { at: [d.strike.me.n, d.strike.me.e, a.alt], F: [Math.cos(p) * Math.cos(h), Math.cos(p) * Math.sin(h), Math.sin(p)], R: [-Math.sin(h), Math.cos(h), 0], U: [-Math.sin(p) * Math.cos(h), -Math.sin(p) * Math.sin(h), Math.cos(p)], b: ((cam.lean || 0) - a.bank) * RAD, f: cam.deg * DEG, flat: [Math.cos(h), Math.sin(h), 0] };
}
function byCard(k, d, cam, box, { sky, tone }) {
  const g = open(); if (!g || g.lost) return false;
  const { gl } = g, w = world(d), E = eyeOf(d, cam), L = w.C.L, [bx, by, bw, bh] = box, m = k.getTransform ? k.getTransform() : { a: 1, b: 0 };
  const z = Math.hypot(m.a, m.b) || 1;
  const W = Math.max(8, Math.round(bw * z)), H = Math.max(8, Math.round(bh * z));
  if (g.o.width < W || g.o.height < H || !tone && g.o.width > W * 3) { g.o.width = W; g.o.height = H; }
  gl.viewport(0, g.o.height - H, W, H); gl.scissor(0, g.o.height - H, W, H); gl.enable(gl.SCISSOR_TEST); gl.clearColor(.6, .65, .7, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const s = sky && sky.ok ? sky : null; if (s && g.skyOf !== s) { g.sky = texture(g.sky, s.img, { wrap: false }); g.rim = texture(g.rim, rimRow(s), { wrap: false }); g.skyOf = s; } if (!g.sky) { g.sky = texture(null, null); g.rim = texture(null, null); g.skyOf = null; }
  const top = (sky && sky.top || [70, 110, 160]).map(v => v / 255), haze = (sky && sky.haze || [180, 200, 212]).map(v => v / 255), cb = Math.cos(E.b), sb = Math.sin(E.b);
  const put = P => {
    gl.useProgram(P.p); gl.uniform3fv(P.u('uEye'), E.at); gl.uniform3fv(P.u('uF'), E.flat); gl.uniform3fv(P.u('uR'), E.R); gl.uniform3f(P.u('uSkyBox'), sky ? sky.w : 1, sky ? sky.h : 1, sky ? sky.up : 1); gl.uniform3fv(P.u('uTop'), top); gl.uniform3fv(P.u('uHaze'), haze);
    gl.uniform1f(P.u('uHdg'), d.air.hdg); gl.uniform1f(P.u('uFog'), L.fog); gl.uniform1f(P.u('uNear'), tone ? 1719 / E.f / z : 1); gl.uniform1f(P.u('uFloor'), d.strike.floor); gl.uniform1f(P.u('uHasSky'), s ? 1 : 0); gl.uniform1i(P.u('uTone'), ['', 'ccd', 'whot', 'bhot'].indexOf(tone || '')); gl.uniform1i(P.u('uSky'), 0); gl.uniform1i(P.u('uRim'), 4); gl.uniform3fv(P.u('uSun'), SUN);
  };
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, g.rim); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.sky);
  /* the sky: a ray for every pixel, forward and so much to the right and down */
  const ray = (x, y) => { const X = (x * cb + y * sb) / E.f, Y = (y * cb - x * sb) / E.f; return E.F.map((v, i) => v + X * E.R[i] - Y * E.U[i]); };
  const o = ray(bx + bw / 2 - cam.x, by + bh / 2 - cam.y), rx = ray(bx + bw - cam.x, by + bh / 2 - cam.y), ry = ray(bx + bw / 2 - cam.x, by - cam.y);
  put(g.prog.sky); gl.uniform3fv(g.prog.sky.u('uD'), o); gl.uniform3fv(g.prog.sky.u('uDx'), rx.map((v, i) => v - o[i])); gl.uniform3fv(g.prog.sky.u('uDy'), ry.map((v, i) => v - o[i]));
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(g.all); gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* the land */
  const cx = (cam.x - bx) / bw * 2 - 1, cy = 1 - (cam.y - by) / bh * 2, fx = 2 * E.f / bw, fy = 2 * E.f / bh, n = 25, far = 2.6e6, A = (far + n) / (far - n), B = -2 * far * n / (far - n), M = new Float32Array(16);
  for (let i = 0; i < 3; i++) { M[i * 4] = cx * E.F[i] + fx * (E.R[i] * cb + E.U[i] * sb); M[i * 4 + 1] = cy * E.F[i] - fy * (E.R[i] * sb - E.U[i] * cb); M[i * 4 + 2] = A * E.F[i]; M[i * 4 + 3] = E.F[i]; } M[14] = B;
  gl.enable(gl.DEPTH_TEST);
  const P = g.prog.land; put(P); gl.uniformMatrix4fv(P.u('uM'), false, M);
  [['uTile', w.tile, 1], ['uWide', w.wide, 2], ['uFine', w.fine, 3], ['uMiddle', w.mid, 5]].forEach(([name, t, i]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u(name), i); }); gl.activeTexture(gl.TEXTURE0);
  const c = w.C.coast || { n: 0, e: 0, c: 1, s: 0, k: 0 }; gl.uniform3fv(P.u('uTint'), L.tint); gl.uniform3fv(P.u('uMean'), TILES[L.tile].mean.map(v => v / 255)); gl.uniform2f(P.u('uMid'), w.C.mid.n, w.C.mid.e); gl.uniform4f(P.u('uCoast'), c.n, c.e, c.c, c.s); gl.uniform1f(P.u('uCoastK'), c.k); gl.uniform1i(P.u('uWet'), L.wet || 0); gl.uniform1f(P.u('uRelief'), L.relief); gl.uniform1f(P.u('uNow'), d.strike.now);
  gl.bindVertexArray(w.land.a); gl.drawElements(gl.TRIANGLES, w.land.n, gl.UNSIGNED_INT, 0);
  if (w.stand.n) { const Q = g.prog.stand; put(Q); gl.uniformMatrix4fv(Q.u('uM'), false, M); gl.bindVertexArray(w.stand.a); gl.drawArrays(gl.TRIANGLES, 0, w.stand.n); }
  gl.bindVertexArray(null);
  k.drawImage(g.o, 0, 0, W, H, bx, by, bw, bh);
  return true;
}

/* ---------------- without a graphics card ---------------- one ray for every so many pixels, the same tiles and charts, the same hills. No houses, no trees but as spots */
const bits = {};
function pixels(o) { try { const c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true }); c.width = o.width; c.height = o.height; k.drawImage(o, 0, 0); return { w: o.width, h: o.height, d: k.getImageData(0, 0, o.width, o.height).data }; } catch { return null; } }
function slowly(k, d, cam, box, { sky, tone }) {
  const C = country(d), L = C.L, E = eyeOf(d, cam), [bx, by, bw, bh] = box, s = d.strike; if (!small || !byHand) { small = byHand = true; C.maps = null; if (G) G.world = null; }
  const W = Math.max(8, Math.min(s.hills.length ? 300 : 360, Math.round(bw / (tone ? 1.6 : 4)))), H = Math.max(8, Math.round(W * bh / bw)), t = tile(L.tile);
  const o = bits.o || (bits.o = document.createElement('canvas')), q = o.getContext && o.getContext('2d'); if (!q || typeof ImageData === 'undefined') return false;
  charts(d, C); if (bits.C !== C || bits.maps !== C.maps) { bits.C = C; bits.maps = C.maps; bits.wide = pixels(C.maps.wide); bits.mid = pixels(C.maps.mid); bits.fine = pixels(C.maps.fine); bits.hill = null; } if (t.ok && bits.name !== L.tile) { bits.tile = pixels(t.img); bits.name = L.tile; }
  if (!bits.wide || !bits.wide.d) return false;
  /* the hills on a net of their own, as far as they go */
  if (!bits.hill && s.hills.length) { const m = 140, r = Math.max(...s.hills.map(h => Math.max(Math.abs(h.n - C.mid.n), Math.abs(h.e - C.mid.e)) + h.r + (h.long || 0) / 2)), g = 2 * r / (m - 1), z = new Float32Array(m * m); let top = -1e9; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) top = Math.max(top, z[i * m + j] = groundAt(d, C.mid.n - r + i * g, C.mid.e - r + j * g)); bits.hill = { m, r, g, z, top }; }
  const hill = s.hills.length ? bits.hill : null, high = (n, e) => { const i = (n - C.mid.n + hill.r) / hill.g, j = (e - C.mid.e + hill.r) / hill.g, m = hill.m; if (i < 0 || j < 0 || i >= m - 1 || j >= m - 1) return s.floor; const a = i | 0, b = j | 0, u = i - a, v = j - b, z = hill.z, l = a * m + b; return (z[l] * (1 - v) + z[l + 1] * v) * (1 - u) + (z[l + m] * (1 - v) + z[l + m + 1] * v) * u; };
  if (o.width !== W || o.height !== H) { o.width = W; o.height = H; } const im = q.createImageData(W, H), D = im.data, cb = Math.cos(E.b), sb = Math.sin(E.b), mean = TILES[L.tile].mean, base = mean.map((v, i) => v * L.tint[i]), hz = rimOf(sky), T = bits.tile, lit = .36 + 1.25 * SUN[2], up = E.at[2] - s.floor, low = lowOf(d), row = 1.5 / E.f * bh / H;
  const grain = (n, e, ft) => { if (!T) return 1; const m = T.w, x = ((e / ft * m) % m + m) % m | 0, y = ((n / ft * m) % m + m) % m | 0; return T.d[(y * m + x) * 4 + 1] / mean[1]; };
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p += 4) {
    const px = bx + (x + .5) / W * bw - cam.x, py = by + (y + .5) / H * bh - cam.y, X = (px * cb + py * sb) / E.f, Y = (py * cb - px * sb) / E.f, a = E.F[0] + X * E.R[0] - Y * E.U[0], b = E.F[1] + X * E.R[1] - Y * E.U[1], c = E.F[2] - Y * E.U[2], l = Math.sqrt(1 + X * X + Y * Y);
    let r = c < -1e-5 ? up / -c : 1e9, N = 1, solid = 1, just = 1, edge = 0;
    if (hill && (c < 0 || E.at[2] < hill.top)) {
      const most = Math.min(r, 60000), from = c < 0 ? Math.max(0, (E.at[2] - hill.top) / -c) : 0, off_ = r2 => E.at[2] + c * r2 - high(E.at[0] + a * r2, E.at[1] + b * r2); let was = from;
      for (let g = from, u; g < most; g += clamp(u * .55, 60, 1800)) { u = off_(g); if (u < 0) { let lo = was, hi = g; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; off_(m) < 0 ? hi = m : lo = m; } r = hi; break; } was = g; const v = u / (g * row); if (v < just) { just = v; edge = g; } }
      if (r > 1e8 && just < 1 && edge > 200) { r = edge; solid = 1 - just; }        // it just misses the edge of a hill: the edge is there in part, or it would be a staircase
      if (r < 1e8) { const n = E.at[0] + a * r, e = E.at[1] + b * r, w = hill.g, sn = (high(n + w, e) - high(n - w, e)) / (2 * w), se = (high(n, e + w) - high(n, e - w)) / (2 * w), q2 = Math.sqrt(1 + sn * sn + se * se); N = (.36 + 1.25 * Math.max(0, (-sn * SUN[0] - se * SUN[1] + SUN[2]) / q2)) / lit; }
    }
    if (r > 1e8) { if (c < row && !hill) { D[p] = hz[0]; D[p + 1] = hz[1]; D[p + 2] = hz[2]; D[p + 3] = 255; } else if (!tone && c > -row) { const u = Math.max(0, 1 - Math.max(0, c) / l / .0262); if (u > 0) { D[p] = hz[0]; D[p + 1] = hz[1]; D[p + 2] = hz[2]; D[p + 3] = 255 * u * u * (3 - 2 * u); } } continue; }      // the ground goes one row over the horizon, or a seam is left; and over that the haze goes into the sky within a degree and a half, as the graphics card does it
    const n = E.at[0] + a * r, e = E.at[1] + b * r, far = r * l, mist = Math.max(1 - Math.exp(-((far * low / L.fog) ** 1.25)), clamp((far - 2.5e5) / 6.5e5, 0, 1)); let R, Q, B;
    const wet = L.wet === 1 ? 1 : C.coast ? wetAt(C.coast, n, e) : -1e6, foot = r / E.f * bw / W, deep = foot / Math.max(.05, -c / l);
    if (wet > 0) { const F = .02 + .98 * (1 - clamp(-c / l, 0, 1)) ** 5, g = foot < 60 ? .8 + .2 * grain(n, e, 1900) : 1; R = (32 + 60 * F) * g; Q = (69 + 72 * F) * g; B = (85 + 74 * F) * g; }
    else {
      let g = (deep < 22 ? 1 + .7 * (1 - deep / 22) * (grain(n, e, 1280) - 1) : 1) * (foot < 90 ? 1 + .3 * (1 - foot / 90) * (grain(e, -n, 5200) - 1) : 1) * (.58 + .42 * grain(n * .8 + e * .6, e * .8 - n * .6, 21000)) * (deep < 3 ? 1 + .4 * (1 - deep / 3) * (grain(n, e, 230) - 1) : 1); if (wet > -60) g = 1.5; R = base[0] * g; Q = base[1] * g; B = base[2] * g;
      const dn = C.mid.n - n, de = e - C.mid.e, m = Math.max(Math.abs(dn), Math.abs(de)), M = m < FINE * .49 ? bits.fine : m < MID * .49 ? bits.mid : m < WIDE * .49 ? bits.wide : null;
      /* far off a pixel is long: a look at its near end, its middle and its far end, or a road would be a row of dashes */
      if (M) { const ft = M === bits.fine ? FINE : M === bits.mid ? MID : WIDE, long = foot / Math.max(.02, -c), many = long > 15 ? 3 : 1, t2 = .4 + .6 * g; let ar = 0, ag = 0, ab = 0, aa = 0; const fx = (de / ft + .5) * M.w - .5, fy = (dn / ft + .5) * M.h - .5, u0 = Math.floor(fx), v0 = Math.floor(fy), near = long * M.w < ft * 2 && u0 >= 0 && v0 >= 0 && u0 < M.w - 1 && v0 < M.h - 1;
        /* near by a dot of the chart covers several of ours: from the four round it, or the edge of a road would be a saw */
        if (near) for (let j = 0; j < 4; j++) { const x2 = j & 1, y2 = j >> 1, i = ((v0 + y2) * M.w + u0 + x2) * 4, al = M.d[i + 3] / 255 * (x2 ? fx - u0 : 1 - fx + u0) * (y2 ? fy - v0 : 1 - fy + v0); ar += M.d[i] * al; ag += M.d[i + 1] * al; ab += M.d[i + 2] * al; aa += al; }
        else for (let j = 0; j < many; j++) { const o = many > 1 ? (j - 1) * long * .33 : 0, y2 = (dn - a * o) / ft + .5, x2 = (de + b * o) / ft + .5; if (y2 < 0 || x2 < 0 || y2 >= 1 || x2 >= 1) continue; const i = ((y2 * M.h | 0) * M.w + (x2 * M.w | 0)) * 4, al = M.d[i + 3] / 255 / many; ar += M.d[i] * al; ag += M.d[i + 1] * al; ab += M.d[i + 2] * al; aa += al; } if (aa) { R = R * (1 - aa) + ar * t2; Q = Q * (1 - aa) + ag * t2; B = B * (1 - aa) + ab * t2; } }
      R *= N; Q *= N; B *= N;
    }
    R += (hz[0] - R) * mist; Q += (hz[1] - Q) * mist; B += (hz[2] - B) * mist;
    if (tone) { let g = .3 * R + .55 * Q + .15 * B; g = tone === 'ccd' ? (g - 76) * 1.2 + 102 : (g - 76) * .7 + 87; if (tone === 'bhot') g = 255 - g; R = Q = B = g; }
    D[p] = R; D[p + 1] = Q; D[p + 2] = B; D[p + 3] = 255 * solid;
  }
  q.putImageData(im, 0, 0); k.drawImage(o, 0, 0, W, H, bx, by, bw, bh); return true;
}
/* the sky picture just over its horizon, all along it, smoothed: every ray that ends in the haze gets one of these. The same one in slowly() for all */
function rimRow(sky) { const o = document.createElement('canvas'), k = o.getContext('2d'); o.width = 16; o.height = 1; k.imageSmoothingQuality = 'high'; k.drawImage(sky.img, 0, sky.up - 38, sky.w, 22, 0, 0, 16, 1); return o; }
/* the colour the ground goes into: that of the sky picture just over its horizon */
function rimOf(sky) {
  if (!sky) return [180, 200, 212]; if (sky.rim) return sky.rim; if (!sky.ok) return sky.haze;
  try { const o = document.createElement('canvas'), k = o.getContext('2d'); o.width = o.height = 1; k.drawImage(sky.img, 0, sky.up - 30, sky.w, 20, 0, 0, 1, 1); const v = k.getImageData(0, 0, 1, 1).data; if (v && v[3]) return sky.rim = [v[0], v[1], v[2]]; } catch { /* not ours to read: the colour it was given */ }
  return sky.haze;
}
/* under: paints a sky for the second way, with the horizon as many pixels below the nose as this says */
export function paintGround(k, d, cam, box, opt = {}) {
  tile('crop');
  k.save(); k.beginPath(); k.rect(...box); k.clip();
  if (!byCard(k, d, cam, box, opt)) {
    const a = d.air, y = clamp(Math.tan(clamp(a.pitch, -89, 89) * RAD) * DEG, -80, 80); k.save(); k.translate(cam.x, cam.y); k.rotate(((cam.lean || 0) - a.bank) * RAD);
    if (opt.under && !opt.tone) opt.under(y); else { const c = opt.tone ? [30, 30, 30].map(v => opt.tone === 'bhot' ? 255 - v : v) : rimOf(opt.sky), low = opt.tone ? [90, 90, 90] : landOf(d.strike).wet === 1 ? [40, 88, 106] : mix([0, 0, 0], TILES[landOf(d.strike).tile].mean, 1); k.fillStyle = rgb(c); k.fillRect(-4000, -4000, 8000, 4000 + y * cam.deg); k.fillStyle = rgb(low); k.fillRect(-4000, y * cam.deg, 8000, 8000); }
    k.restore();
    slowly(k, d, cam, box, opt);
  }
  k.restore();
}

/* ---------------- what stands on it ---------------- feet: x forward, y right, z up from the ground */
const cache = new Map();
const box = (F, x0, x1, y0, y1, z0, z1, col, top = col, side = 0) => {       // side: how much narrower it is on top
  const a = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], s = side, b = [[x0 + s, y0 + s, z1], [x1 - s, y0 + s, z1], [x1 - s, y1 - s, z1], [x0 + s, y1 - s, z1]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(F, [a[i], a[j], b[j], b[i]], col); } quad(F, b, top);
};
const wheel = (F, x, y, r, w = 1) => { const n = 8, P = s => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [x + r * Math.cos(a), y + s * w / 2, r + r * Math.sin(a)]; }), A = P(-1), B = P(1), c = [38, 36, 35]; for (let i = 0; i < n; i++) quad(F, [A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]], c, c, 1); quad(F, A, [52, 48, 45], [52, 48, 45], 1); quad(F, B, [52, 48, 45], [52, 48, 45], 1); };
const tube = (F, p, q, r, col) => { const u = q.map((v, i) => v - p[i]), l = Math.hypot(...u), a = Math.abs(u[2]) < l * .8 ? [0, 0, 1] : [1, 0, 0], s = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]], m = Math.hypot(...s), S = s.map(v => v / m * r), T = [u[1] * S[2] - u[2] * S[1], u[2] * S[0] - u[0] * S[2], u[0] * S[1] - u[1] * S[0]].map(v => v / l), R = c => [0, 1, 2, 3, 4].map(i => { const t = i / 5 * 2 * Math.PI; return c.map((v, j) => v + S[j] * Math.cos(t) + T[j] * Math.sin(t)); }), A = R(p), B = R(q); for (let i = 0; i < 5; i++) quad(F, [A[i], A[(i + 1) % 5], B[(i + 1) % 5], B[i]], col, col, 1); };
const OLIVE = [98, 98, 72], DARK = [58, 58, 48], GREY = [150, 154, 154];
const track = (F, l, y, h) => { for (const s of [-1, 1]) { const a = s * y - 1.05, b = s * y + 1.05; quad(F, [[l, a, h * .55], [l, b, h * .55], [l - 1.8, b, 0], [l - 1.8, a, 0]], DARK, DARK, 1); quad(F, [[-l, a, h * .55], [-l, b, h * .55], [-l + 1.8, b, 0], [-l + 1.8, a, 0]], DARK, DARK, 1); for (const v of [a, b]) quad(F, [[l, v, h * .55], [l - 1, v, h], [-l + 1, v, h], [-l, v, h * .55], [-l + 1.8, v, 0], [l - 1.8, v, 0]], [66, 62, 54], DARK, 1); quad(F, [[l - 1, a, h], [l - 1, b, h], [-l + 1, b, h], [-l + 1, a, h]], [84, 84, 62], DARK, 1); } };
const lorry = (F, c = OLIVE) => { box(F, 5, 11, -3.7, 3.7, 3, 8.6, c, c, .5); box(F, 11, 14, -3.3, 3.3, 3, 6, c); quad(F, [[10.6, -3.2, 6], [10.6, 3.2, 6], [10.4, 2.9, 8.3], [10.4, -2.9, 8.3]], [46, 56, 62], DARK, 1); box(F, -13, 4.4, -4, 4, 3.4, 5, DARK); for (const x of [10, -5, -9.6]) for (const s of [-1, 1]) wheel(F, x, s * 3.3, 1.9); };
const MODELS = {
  truck(F) { lorry(F); box(F, -13, 4.2, -4, 4, 5, 9.8, [120, 114, 86], [138, 130, 98], .4); return { long: 27, heat: [12, 0, 4.5] }; },
  tank(F) { track(F, 11, 4.9, 3.1); box(F, -10.5, 10, -3.9, 3.9, 1.6, 4.1, OLIVE); quad(F, [[10, -3.9, 4.1], [12, -3.9, 2.6], [12, 3.9, 2.6], [10, 3.9, 4.1]], [112, 112, 84], DARK, 1); body(F, [[5.2, 2.6, .9, 5.2], [3, 4, 1.35, 5.2], [-3, 4.1, 1.35, 5.2], [-5.6, 2.8, 1, 5.2]], [106, 106, 78], OLIVE, 8, .6); tube(F, [4.5, 0, 5.4], [20.5, 0, 6], .3, DARK); box(F, -1.4, .8, 1, 2.8, 6.3, 7.3, DARK); box(F, -10.6, -7, -3.4, 3.4, 4.1, 4.7, [76, 76, 58]); return { long: 23, heat: [-9, 0, 4] }; },
  apc(F) { body(F, [[12.5, 3, .5, 3.6], [8, 4.6, 2, 4.1], [-9, 4.7, 2.2, 4.3], [-12.5, 4, 1.7, 4.1]], [108, 106, 80], OLIVE, 8, .85); for (const x of [8.2, 3.4, -2.6, -7.6]) for (const s of [-1, 1]) wheel(F, x, s * 4.1, 1.95, 1.2); body(F, [[4.6, 1, .5, 7], [2.8, 1.7, .7, 7], [.6, 1.6, .7, 7]], [104, 102, 78], OLIVE, 8); tube(F, [4, 0, 7.1], [9, 0, 7.4], .16, DARK); return { long: 25, heat: [-10, 0, 5] }; },
  ifv(F) { track(F, 10.4, 4.2, 2.9); body(F, [[11.2, 3.6, .5, 3.3], [6.6, 4.5, 1.5, 3.9], [-9.6, 4.5, 1.6, 4], [-10.6, 4.2, 1.3, 4]], [108, 108, 80], OLIVE, 8, .7); body(F, [[3.4, 1.4, .5, 6.1], [1.8, 2.3, .95, 6.1], [-1.4, 2.4, .95, 6.1], [-2.8, 1.5, .6, 6.1]], [106, 106, 78], OLIVE, 8, .6); tube(F, [3, 0, 6.3], [8.4, 0, 6.6], .24, DARK); return { long: 23, heat: [8, 1, 4.5] }; },
  sam(F) { track(F, 11.5, 4.6, 3.2); box(F, -11, 11, -4.8, 4.8, 3, 6, OLIVE, [112, 110, 82], .5); body(F, [[4, 3.4, 1, 7], [-4, 3.4, 1, 7]], OLIVE, OLIVE, 8, .6); for (const s of [-1, 0, 1]) { tube(F, [-9, s * 2.4, 8.6], [8, s * 2.4, 13], .62, [212, 212, 204]); tube(F, [8, s * 2.4, 13], [11, s * 2.4, 13.8], .3, [196, 92, 60]); } return { long: 24, heat: [-9, 0, 5] }; },
  radar(F) { lorry(F); box(F, -13, 3, -4, 4, 5, 11, OLIVE, [112, 110, 82]); tube(F, [-5, 0, 11], [-5, 0, 15], .6, DARK); for (let i = -3; i < 3; i++) { const g = v => -4 - (v / 9) ** 2 * 3; quad(F, [[g(i * 3), i * 3, 14.2], [g(i * 3 + 3), i * 3 + 3, 14.2], [g(i * 3 + 3) - .8, i * 3 + 3, 20.5], [g(i * 3) - .8, i * 3, 20.5]], [128, 130, 108], [98, 100, 84], 1); } return { long: 27, heat: [-6, 0, 8] }; },
  bunker(F) { box(F, -35, 30, -25, 25, 0, 9, [140, 121, 98], [128, 110, 90], 11); box(F, -24, 19, -14, 14, 9, 13, [140, 121, 98], [126, 108, 88], 8); box(F, 21, 35, -9, 9, 0, 11, [152, 148, 140], [170, 164, 152]); quad(F, [[35.2, -5, 0], [35.2, 5, 0], [35.2, 5, 8], [35.2, -5, 8]], [40, 38, 36], DARK, 1); return { long: 70, heat: [30, 0, 5] }; },
  car(F) { box(F, -7.5, 7.5, -2.9, 2.9, .9, 3, [170, 168, 160]); box(F, -5.4, 2.6, -2.7, 2.7, 3, 5, [70, 76, 80], [176, 174, 166], .7); for (const x of [4.6, -4.6]) for (const s of [-1, 1]) wheel(F, x, s * 2.7, 1.1, .7); return { long: 15, heat: [6, 0, 3] }; },
  gun(F) { track(F, 8, 3.6, 2.6); box(F, -7, 7, -3.4, 3.4, 2.4, 4.4, OLIVE); body(F, [[3, 2.6, 1.3, 5.6], [-3.6, 2.8, 1.3, 5.6]], [106, 106, 78], OLIVE, 8, .6); for (const s of [-1, -.4, .4, 1]) tube(F, [2.6, s, 6], [9.4, s, 8.4], .14, DARK); return { long: 16, heat: [-6, 0, 4] }; },
  man(F) { box(F, -.5, .5, -.9, .9, 0, 3, [74, 76, 58]); box(F, -.6, .6, -1.1, 1.1, 3, 5, [90, 88, 66]); box(F, -.4, .4, -.4, .4, 5, 6, [120, 96, 78]); return { long: 6, heat: [0, 0, 4] }; },
  tower(F) { box(F, -8, 8, -8, 8, 0, 54, [196, 188, 172]); box(F, -12, 12, -12, 12, 54, 58, [150, 146, 138]); box(F, -10, 10, -10, 10, 58, 66, [52, 66, 74]); box(F, -12, 12, -12, 12, 66, 69, [186, 180, 166], [168, 162, 150]); tube(F, [0, 0, 69], [0, 0, 84], .4, DARK); return { long: 40, heat: [0, 0, 60] }; },
  tanks(F) { for (const [x, y] of [[-25, -25], [-25, 25], [25, -25], [25, 25]]) { const n = 14, P = z => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [x + 20 * Math.cos(a), y + 20 * Math.sin(a), z]; }), A = P(0), B = P(38); for (let i = 0; i < n; i++) { quad(F, [A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]], [206, 204, 196]); } quad(F, B, [188, 186, 178]); } return { long: 90, heat: [0, 0, 36] }; },
  building(F) { box(F, -36, 36, -22, 22, 0, 32, [200, 190, 172], [168, 160, 148]); box(F, -10, 8, -8, 8, 32, 42, [188, 178, 160], [160, 152, 140]); for (const s of [-1, 1]) for (let z = 5; z < 30; z += 10) for (let x = -31; x < 32; x += 10) quad(F, [[x, s * 22.2, z], [x + 5, s * 22.2, z], [x + 5, s * 22.2, z + 5], [x, s * 22.2, z + 5]], [70, 74, 78], DARK, 1); for (const s of [-1, 1]) for (let z = 5; z < 30; z += 10) for (let y = -17; y < 18; y += 10) quad(F, [[s * 36.2, y, z], [s * 36.2, y + 5, z], [s * 36.2, y + 5, z + 5], [s * 36.2, y, z + 5]], [70, 74, 78], DARK, 1); return { long: 72, heat: [0, 0, 36] }; },
  hangar(F) { const n = 10, L = 60, W = 46, P = i => { const a = i / n * Math.PI; return [Math.cos(a) * W, Math.sin(a) * 38]; }; for (let i = 0; i < n; i++) { const [a, b] = P(i), [c, e] = P(i + 1); quad(F, [[L, a, b], [L, c, e], [-L, c, e], [-L, a, b]], [152, 156, 152], [120, 122, 118], 1); } for (const s of [-1, 1]) quad(F, Array.from({ length: n + 1 }, (_, i) => [s * L, ...P(i)]), s > 0 ? [58, 60, 62] : [136, 138, 134], DARK, 1); return { long: 120, heat: [60, 0, 8] }; },
  parked(F) { const a = [134, 146, 154], b = [112, 122, 130]; body(F, [[30, .1, .1, 6.5], [25, 1.3, 1.3, 7], [14, 2.4, 2.6, 7.6], [0, 3.4, 2, 7.2], [-14, 2.8, 1.6, 7.2], [-26, 1.8, 1.4, 7.2]], a, b); body(F, [[19, .3, .3, 9.6], [15, 1.1, 1.2, 10], [8, .9, .9, 9.8]], [44, 56, 66], a, 8); twice(F, [[8, 3, 7.4], [-10, 19, 7.2], [-15, 19, 7.2], [-13, 3, 7.4]], a, b); twice(F, [[-18, 2, 7], [-27, 9.5, 7], [-31, 9.5, 7], [-28, 2, 7]], a, b); twice(F, [[-12, 4, 8], [-22, 5, 16.5], [-27, 5, 16.5], [-25, 4, 8]], b, b); for (const [x, y] of [[18, 0], [-6, 5], [-6, -5]]) { tube(F, [x, y, 6.4], [x, y, 1.6], .3, GREY); wheel(F, x, y, 1.4, .8); } return { long: 58, heat: [-26, 0, 7] }; },
  /* a large one with four engines under a high wing, and the tailplane on top of the fin */
  transport(F) {
    const a = [206, 208, 204], b = [168, 172, 170], e = [120, 124, 124]; body(F, [[75, .4, .4, 13], [70, 4.4, 4, 14], [58, 8, 8, 15], [-22, 8, 8, 15], [-52, 5, 5, 18], [-72, 1.4, 1.6, 21]], a, b, 10); quad(F, [[70.5, -3.4, 17], [70.5, 3.4, 17], [65, 4.4, 20.6], [65, -4.4, 20.6]], [44, 54, 62], DARK, 1);
    twice(F, [[24, 6, 23], [-10, 82, 20], [-20, 82, 20], [-6, 6, 23]], a, b); quad(F, [[-44, 0, 21], [-62, 0, 45], [-75, 0, 45], [-70, 0, 21]], a, b, 1); twice(F, [[-60, 0, 45.4], [-73, 27, 45.4], [-79, 27, 45.4], [-74, 0, 45.4]], a, b);
    for (const s of [-1, 1]) { for (const [x, y] of [[20, 27], [8, 50]]) body(F, [[x + 10, 3, 3, 15.5, s * y], [x - 10, 2.3, 2.3, 16, s * y]], e, e, 8); box(F, -14, 14, s > 0 ? 7 : -11, s > 0 ? 11 : -7, 3, 9, b); for (const x of [-9, 0, 9]) wheel(F, x, s * 9, 2.4, 2.4); } wheel(F, 56, 0, 2, 2.4); tube(F, [56, 0, 8], [56, 0, 2], .6, GREY);
    return { long: 150, heat: [4, 0, 16] };
  },
  bridge(F) { const c = [150, 144, 134]; box(F, -300, 300, -18, 18, 21, 26, c, [98, 92, 86]); for (const s of [-1, 1]) box(F, -300, 300, s * 17 - 1, s * 17 + 1, 26, 29, c); for (let x = -240; x <= 240; x += 80) box(F, x - 5, x + 5, -15, 15, -20, 21, [132, 126, 118]); return { long: 600, heat: [0, 0, 26] }; },
  warship(F) {
    const a = [160, 168, 172], b = [128, 136, 142], deck = [118, 122, 122]; hullOf(F, 230, 27, 24, 15, b, deck);
    box(F, 40, 110, -20, 20, 17, 38, a, a, 3); box(F, 55, 92, -15, 15, 38, 54, a, a, 2); quad(F, [[92.3, -13, 47], [92.3, 13, 47], [91.8, 13, 51], [91.8, -13, 51]], [40, 46, 52], DARK, 1); box(F, 60, 78, -7, 7, 54, 96, a, a, 4); box(F, -60, 20, -18, 18, 16, 34, a, a, 3); box(F, -30, -4, -9, 9, 34, 60, b, [50, 52, 54], 3); box(F, -46, -36, -5, 5, 34, 74, a, a, 3); box(F, -120, -72, -17, 17, 16, 32, a, a, 2);
    body(F, [[150, 5, 4, 24], [142, 7, 6, 24], [130, 7, 6, 24]], a, b, 8, .6); tube(F, [148, 0, 26], [172, 0, 29], .9, b); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tube(F, [44 + i * 14 - 60, s * 22, 24], [68 + i * 14 - 60, s * 24, 30], 2.4, b); return { long: 460, heat: [-17, 0, 52], sea: 1, wide: 27 };
  },
  tanker(F) { const a = [132, 60, 48], d = [150, 76, 58]; hullOf(F, 400, 58, 34, 22, [70, 44, 42], a); box(F, -370, -300, -48, 48, 22, 100, [214, 212, 204], [190, 190, 184], 2); box(F, -330, -318, -72, 72, 86, 98, [214, 212, 204]); box(F, -385, -368, -14, 14, 22, 118, [180, 96, 52], [40, 38, 38], 2); tube(F, [-280, 0, 28], [360, 0, 28], 3, d); for (let x = -240; x < 340; x += 90) tube(F, [x, -44, 27], [x, 44, 27], 2, d); for (const s of [-1, 1]) tube(F, [20, s * 12, 22], [20, s * 12, 66], 2, GREY); return { long: 800, heat: [-376, 0, 110], sea: 1, wide: 58 }; },
  boat(F) { const a = [168, 172, 172]; hullOf(F, 22, 6, 6, 3.4, [92, 100, 106], [140, 140, 134]); box(F, -6, 6, -4, 4, 4, 10, a, a, .8); tube(F, [-2, 0, 10], [-2, 0, 17], .3, GREY); tube(F, [10, 0, 6], [16, 0, 7], .35, DARK); return { long: 44, heat: [-16, 0, 4], sea: 1, wide: 6 }; },
};
/* half its length, half its width, how high the bow stands and the side */
function hullOf(F, L, W, bow, side, col, deck) {
  const S = [[L, 0, bow], [L * .82, W * .55, bow * .86], [L * .55, W * .93, side * 1.08], [0, W, side], [-L * .8, W * .94, side], [-L, W * .8, side]];
  for (let i = 1; i < S.length; i++) { const [a, w, h] = S[i - 1], [b, v, g] = S[i]; for (const s of [-1, 1]) quad(F, [[a, s * w, h], [b, s * v, g], [b, s * v * .9, 0], [a - (i === 1 ? L * .07 : 0), s * w * .8, 0]], col, col, 1); quad(F, [[a, -w, h - 1], [a, w, h - 1], [b, v, g - 1], [b, -v, g - 1]], deck, deck, 1); }
  quad(F, [[-L, -W * .8, side], [-L, W * .8, side], [-L, W * .72, 0], [-L, -W * .72, 0]], col, col, 1);
}
/* what falls: length, width, colour, fins [from the nose, chord, how far they stand out] */
const DARTS = {
  bomb: [7.3, .9, [104, 108, 84], [[6.4, 1.5, .35]]], big: [12.6, 1.5, [104, 108, 84], [[11, 2.4, .6]]], drag: [7.3, .9, [104, 108, 84], [[6.6, .5, 1.9]]], guided: [11, .95, [112, 116, 98], [[1.3, .8, .6], [9.8, 2.4, 1]]], glide: [13, 1.2, [150, 156, 158], [[6, 1.4, 4], [12, 1, .8]]],
  cluster: [7.7, 1.3, [220, 220, 212], [[6.8, 1.3, .5]]], heavy: [7.6, .8, [150, 154, 148], [[7.1, .9, .7]]], rocket: [5, .24, [92, 98, 74], [[4.7, .5, .3]]], missile: [8.2, 1, [190, 192, 184], [[5.4, 3.6, .7]]], long: [13.7, .84, [214, 216, 210], [[6.4, 2.2, 1.2], [12.8, 1, .7]]],
};
/* which of these a kind of ground.js looks like */
const shapeOf = kind => { const K = KINDS[kind] || {}; return DARTS[kind] ? kind : K.how === 'rocket' ? K.size === 'bomb' ? 'heavy' : 'rocket' : K.how === 'missile' ? K.guide === 'antiradar' || K.size === 'big' ? 'long' : 'missile' : K.how === 'drag' ? 'drag' : K.open ? 'cluster' : K.glide > 2 ? 'glide' : K.guide ? 'guided' : K.size === 'big' ? 'big' : 'bomb'; };
function model(name) {
  if (cache.has(name)) return cache.get(name);
  const F = []; let more;
  if (MODELS[name]) more = MODELS[name](F);
  else { const [L, w, col, fins] = DARTS[name] || DARTS.bomb, r = w / 2, dk = col.map(v => v * .7); body(F, [[L / 2, .02, .02], [L / 2 - w * .9, r * .8, r * .8], [L / 2 - w * 2, r, r], [-L / 4, r, r], [-L / 2, r * .45, r * .45]], col, col, 8); for (const [at, chord, out] of fins) for (const a of [45, 135, 225, 315]) { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), x = L / 2 - at; flat(F, [[x + chord / 2, r * c, r * s], [x - chord * .2, (r + out) * c, (r + out) * s], [x - chord / 2, (r + out) * c, (r + out) * s], [x - chord / 2, r * c, r * s]], dk, dk); } more = { long: L }; }
  const m = { F, pts: F.flatMap(q => q.P), ...more }; cache.set(name, m); return m;
}

/* ---------------- from here ---------------- */
/* the haze lies low: from high up you look through less of it */
const lowOf = d => { const h = Math.max(d.air.alt - d.strike.floor, 100) / 9000; return (1 - Math.exp(-h)) / h; };
function viewOf(d, cam, sky, tone) {
  const E = eyeOf(d, cam), L = landOf(d.strike), rim = rimOf(sky), low = lowOf(d);
  const V = {
    d, cam, E, L, tone, f: E.f, deep: p => (p[0] - E.at[0]) * E.F[0] + (p[1] - E.at[1]) * E.F[1] + (p[2] - E.at[2]) * E.F[2], far: p => Math.hypot(p[0] - E.at[0], p[1] - E.at[1], p[2] - E.at[2]),
    at: p => seen(d, cam, p), mist: r => 1 - Math.exp(-((r * low / L.fog) ** 1.25)),
    /* its colour from so far away; hot: 0 to 1, for a sensor */
    col(c, r = 0, hot = 0) { const v = r ? mix(c, rim, V.mist(r)) : c; if (!tone) return v; let g = .3 * v[0] + .55 * v[1] + .15 * v[2]; g = tone === 'ccd' ? (g - 76) * 1.2 + 102 : (g - 76) * .35 + 87 + hot * 190; if (tone === 'bhot') g = 255 - g; return [g, g, g]; },
    /* a flat piece of the world, cut off where it goes behind you */
    path(k, P) { const D = P.map(V.deep), Q = []; P.forEach((p, i) => { const j = (i + 1) % P.length, a = D[i], b = D[j], N = 8; if (a > N) Q.push(p); if (a > N !== b > N) { const t = (N - a) / (b - a); Q.push(p.map((v, l) => v + (P[j][l] - v) * t)); } }); if (Q.length < 3) return false; k.beginPath(); Q.forEach((p, i) => { const s = V.at(p); i ? k.lineTo(s.x, s.y) : k.moveTo(s.x, s.y); }); k.closePath(); return true; },
  };
  return V;
}
const lift = (d, n, e, u = .6) => [n, e, groundAt(d, n, e) + u];
function stand(k, V, name, at, A, { size: by = null, hot = 0, dim = 1, shadow = true, burnt = 0 } = {}) {
  if (by) A = A.map((v, i) => v.map(q => q * by[i]));
  const m = model(name), r = V.far(at), size = m.long * V.f / r, z = V.deep(at); if (z < 4) return;
  const put = p => [0, 1, 2].map(i => at[i] + p[0] * A[0][i] + p[1] * A[1][i] + p[2] * A[2][i]), ink = c => V.col(burnt ? mix(c, [30, 27, 25], burnt) : c, r, hot);
  if (size < 3.2) { const s = V.at(at), w = Math.max(size, 1.2) / 2; k.save(); k.globalAlpha *= clamp(size / 1.3, .3, 1); k.fillStyle = rgb(ink([58, 56, 46])); k.fillRect(s.x - w, s.y - w * .9, 2 * w, Math.max(1.1, w * 1.1)); k.restore(); return; }
  if (shadow && !m.sea && size < 4000) { const u = groundAt(V.d, at[0], at[1]) + .3, P = hull(m.pts.map(p => { const q = put(p), h = Math.max(0, q[2] - u); return [q[0] + SHADE[0] * h, q[1] + SHADE[1] * h]; })).map(([n, e]) => [n, e, u]); if (V.path(k, P)) { k.fillStyle = rgb(V.col([24, 21, 22], r), .6); k.fill(); } }
  const eye = V.E.at, list = m.F.map(q => { const c = put(q.m), n = [0, 1, 2].map(i => q.n[0] * A[0][i] + q.n[1] * A[1][i] + q.n[2] * A[2][i]), see = n[0] * (c[0] - eye[0]) + n[1] * (c[1] - eye[1]) + n[2] * (c[2] - eye[2]) < 0; return { q, n, see, z: V.far(c) }; }).filter(o => o.see || o.q.both).sort((a, b) => b.z - a.z);
  k.lineWidth = .6; k.lineJoin = 'round';
  for (const { q, n, see } of list) {
    const nw = see ? n : n.map(v => -v), light = (.46 + .16 * nw[2] + .66 * Math.max(0, dot(nw, SUN))) * dim, c = (q.both && !see ? q.low : q.top).map(v => v * light);
    if (!V.path(k, q.P.map(put))) continue; k.fillStyle = k.strokeStyle = rgb(ink(c)); k.fill(); k.stroke();
  }
  if (hot && V.tone && V.tone !== 'ccd' && m.heat && dim === 1 && V.deep(put(m.heat)) > 8) { const s = V.at(put(m.heat)); glowTone(k, V, s, Math.max(1.5, m.long * .2 * V.f / r), hot); }
}
const glowTone = (k, V, s, r, a) => { const g = k.createRadialGradient(s.x, s.y, 0, s.x, s.y, r), w = V.tone === 'bhot' ? [0, 0, 0] : [255, 255, 255]; g.addColorStop(0, rgb(w, a)); g.addColorStop(1, rgb(w, 0)); k.fillStyle = g; k.beginPath(); k.arc(s.x, s.y, r, 0, 7); k.fill(); };
function light(k, V, p, ft, col, a) { const z = V.deep(p); if (z < 20 || a < .02) return; const s = V.at(p), r = Math.max(2.4, ft * V.f / z); if (V.tone) { if (V.tone !== 'ccd') glowTone(k, V, s, Math.min(r, 900), a); else glow(k, s.x, s.y, Math.min(r, 900), [230, 230, 230], a); return; } glow(k, s.x, s.y, Math.min(r, 1400), col, a); }
/* one cloud in the world; near by it thins out, or flying through it would cover the window. Heat goes through smoke: for a sensor of that kind it is as thick as it is hot */
function smoke(k, V, p, ft, col, a, s, hot = 0) { const z = V.deep(p); if (z < 12) return; const q = V.at(p), r = ft * V.f / z; if (V.tone && V.tone !== 'ccd') a *= clamp(.12 + 1.2 * hot, 0, 1); puff(k, q.x, q.y, r, V.col(col, z, hot), a * clamp((z - 12) / (ft * 3 + 30), 0, 1), s); }
/* smoke that goes up from a place and off with the wind: a cloud every `gap` seconds, and what becomes of each in `life` */
function plume(k, V, at, t, { life = 80, gap = 1.1, r0 = 7, grow = 1.5, rise = 24, col = [30, 28, 27], pale = [96, 92, 90], a = .8, s = 0, upTo = 1e9, hot = 0 }) {
  const near = clamp(V.f * r0 / V.far(at) / 6, .9, 2.6), g = gap / near, n0 = Math.max(0, Math.ceil((t - life) / g)), n1 = Math.floor(Math.min(t, upTo) / g), L = [];
  for (let j = n0; j <= n1; j++) { const q = t - j * g, w = noise(j * 7 + s), v = noise(j * 5 + s + 3) - .5, h = rise * q ** .82; L.push([[at[0] + WIND[0] * q * (.5 + .5 * Math.min(1, q / 25)) + v * r0 * .9, at[1] + WIND[1] * q * (.5 + .5 * Math.min(1, q / 25)) + (w - .5) * r0 * .9, at[2] + r0 * .4 + h], (r0 * (.7 + .5 * w) + grow * q), mix(col, pale, clamp(q / life * 1.2, 0, 1)), a * clamp(1.15 * (1 - q / life), 0, 1) * clamp(q * 2.5, .35, 1), j + s * 13, hot * clamp(1 - q / 8, 0, 1)]); }
  /* the far side of it first */
  if (L.length > 1 && V.far(L[0][0]) < V.far(L[L.length - 1][0])) L.reverse();
  for (const o of L) smoke(k, V, ...o);
}
function fire(k, V, at, ft, t, s, a = 1) {
  const n = Math.floor(t * 14); light(k, V, [at[0], at[1], at[2] + ft * .5], ft * 2.2, [255, 150, 60], .5 * a * (.8 + .3 * noise(n + s)));
  for (let i = 0; i < 6; i++) { const u = noise(i * 9 + s + n * .31), h = ((t * 1.6 + i / 6) % 1); smoke(k, V, [at[0] + (noise(i + s) - .5) * ft * .8 + WIND[0] * h * .3, at[1] + (noise(i + s + 4) - .5) * ft * .8 + WIND[1] * h * .3, at[2] + h * ft * 1.3], ft * (.42 - .28 * h) * (.8 + .4 * u), h < .35 ? [255, 214, 120] : [250, 128, 40], .85 * a * (1 - h * .8), i + n, 1); }
}

/* ---------------- bursts ---------------- big: 1 is a bomb of 500 lb */
const BIG = { rocket: .34, bomblet: .26, bomb: 1, big: 1.75 };
function spout(k, V, b, i) {                                                  // a round of the gun: a jet of dust, or water
  const s = noise(b.n * 3.1 + b.e * 1.7 + i), wet = V.wet(b.n, b.e), at = [b.n, b.e, b.u], life = wet ? 1.6 : 3.4, t = b.t; if (t > life || t < 0) return;
  const up = (18 + 17 * s) * (wet ? 1.5 : 1) * (1 - Math.exp(-t * 9)), a = clamp(1.1 * (1 - t / life), 0, 1), c = wet ? [232, 240, 242] : V.L.dust, dark = wet ? c : mix(c, [92, 74, 62], .45);
  if (b.hit) { light(k, V, [at[0], at[1], at[2] + 5], 9 + 6 * s, [255, 190, 96], clamp(1 - t / .16, 0, 1)); smoke(k, V, [at[0], at[1], at[2] + 4 + t * 9], 3 + 3.5 * t, [120, 114, 108], a * .6, i); return; }
  if (t < .08) light(k, V, [at[0], at[1], at[2] + 2], 6, [255, 220, 150], 1 - t / .08);
  const x = WIND[0] * t * .5, y = WIND[1] * t * .5; smoke(k, V, [at[0] + x, at[1] + y, at[2] + 2], 6 + 9 * (1 - Math.exp(-t * 2)), dark, a * .75, i); smoke(k, V, [at[0] + x, at[1] + y, at[2] + up * .5], 4.5 + 4.6 * t, c, a * .8, i + 1); smoke(k, V, [at[0] + x * 1.3, at[1] + y * 1.3, at[2] + up], 3 + 5 * t, mix(c, [255, 255, 255], .12), a * .7, i + 2);
}
function burst(k, V, b, i) {
  if (b.size === 'round') return spout(k, V, b, i);
  const B = b.big || BIG[b.size] || 1;
  const s = Math.floor(noise(b.n * .37 + b.e * .11 + i) * 900), t = b.t, wet = V.wet(b.n, b.e), at = [b.n, b.e, b.u], R = 42 * B ** .72, dust = V.L.dust;
  if (b.dud) { plume(k, V, at, t, { life: 5, gap: .3, r0: 6, grow: 3, rise: 8, col: dust, pale: dust, a: .6, s, upTo: .6 }); return; }
  if (wet) {                                                                 // a white column that falls back
    const h = R * 4.2 * (1 - Math.exp(-t * 3)) * clamp(1.6 - t / 4, 0, 1); if (t > 9) return;
    for (let j = 0; j < 14; j++) { const q = j / 14, w = noise(j + s); smoke(k, V, [at[0] + (w - .5) * R * .7, at[1] + (noise(j + s + 7) - .5) * R * .7, at[2] + h * q], R * (.36 + .3 * (1 - q)) * (1 + t * .16), [230, 238, 241], .9 * clamp(1.5 - t / 5, 0, 1), j + s); }
    for (let j = 0; j < 30; j++) { const a = j * 2.4, q = R * (.5 + 2.4 * (1 - Math.exp(-t * 1.3)) * noise(j + s + 20) ** .5); smoke(k, V, [at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q, at[2] + 3], R * (.3 + .2 * noise(j + s + 9)), [222, 233, 237], .5 * clamp(1 - t / 8, 0, 1), j + s + 40); }
    if (t < .2) light(k, V, at, R * 3, [255, 220, 160], 1 - t / .2); return;
  }
  /* the burnt ground: black, and so nothing for a sensor of heat */
  const P = Array.from({ length: 16 }, (_, j) => { const a = j / 16 * 6.283, q = R * (.75 + .35 * noise(j + s)); return lift(V.d, at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q, .8); }); if ((!V.tone || V.tone === 'ccd') && V.path(k, P)) { k.fillStyle = rgb(V.col([44, 36, 32], V.far(at)), .5 * clamp(t * 3, 0, 1)); k.fill(); }
  const life = 55 * B ** .3, dark = mix(dust, [72, 60, 52], .66), pale = mix(dust, [158, 142, 124], .5);
  if (t < life) {
    /* dust runs out along the ground, then the column goes up through it */
    if (t < 9) for (let j = 0; j < 34; j++) { const a = j * 2.4 + s, q = R * (.4 + 3 * (1 - Math.exp(-t * 2.4)) * (.25 + .75 * noise(j + s) ** .5)); const p = lift(V.d, at[0] + Math.cos(a) * q + WIND[0] * t * .4, at[1] + Math.sin(a) * q + WIND[1] * t * .4, R * .16); smoke(k, V, p, R * (.34 + .4 * (1 - Math.exp(-t * 1.4)) + t * .05), dust, .5 * clamp(1 - t / 9, 0, 1), j + s, .1); }
    const n = 44, top = R * (1.2 + 5 * (1 - Math.exp(-t * .75))) + 4 * t, L = [];
    for (let j = 0; j < n; j++) { const q = j / (n - 1), w = noise(j * 3 + s), v = noise(j * 5 + s + 2), wide = R * (1.15 - .62 * Math.sin(q * 2.2) + (q > .6 ? .9 * (q - .45) : 0)) * (1 - Math.exp(-t * 6)) * (1 + t * .04); L.push([[at[0] + (w - .5) * 2 * wide + WIND[0] * t * (.25 + q * .75), at[1] + (v - .5) * 2 * wide + WIND[1] * t * (.25 + q * .75), at[2] + top * q * (1 - Math.exp(-t * 5)) + R * .1], R * (.5 + .42 * w) * (1 + t * .05) * (.6 + .4 * (1 - Math.exp(-t * 4))), mix(dark, pale, clamp(w * .7 + t / life, 0, 1)), .88 * clamp(1.25 * (1 - t / life), 0, 1) * (1 - .35 * q), j + s, clamp(1 - t / 5, 0, 1)]); }
    L.sort((a, b) => V.far(b[0]) - V.far(a[0])).forEach(o => smoke(k, V, ...o));
    if (t < 1.3) for (let j = 0; j < 12; j++) { const a = noise(j + s + 9) * 6.283, q = R * .9 * (1 - Math.exp(-t * 7)) * noise(j + s + 3); smoke(k, V, [at[0] + Math.cos(a) * q, at[1] + Math.sin(a) * q, at[2] + R * .3 + noise(j + s) * R * (.7 + t)], R * .46 * (1 - Math.exp(-t * 12)), t < .25 ? [255, 236, 180] : j % 3 ? [250, 138, 48] : [120, 74, 48], clamp(1.15 - t / 1.2, 0, 1), j + s, 1); }
    if (t < 3 && (!V.tone || V.tone === 'ccd')) { k.strokeStyle = rgb(V.col([70, 58, 50], V.far(at)), clamp(1 - t / 3, 0, 1) * .8); k.lineWidth = Math.max(.8, 1.2 * V.f / V.far(at)); for (let j = 0; j < 16; j++) { const a = noise(j + s + 50) * 6.283, v = R * (1.6 + 2.6 * noise(j + s + 60)), e = R * (2.2 + 2.4 * noise(j + s + 70)), g = q => [at[0] + Math.cos(a) * v * q, at[1] + Math.sin(a) * v * q, at[2] + e * q - 16 * q * q]; if (g(t)[2] < at[2]) continue; const p = g(t), o = g(Math.max(0, t - .09)); if (V.deep(p) < 20 || V.deep(o) < 20) continue; const x = V.at(p), y = V.at(o); k.beginPath(); k.moveTo(y.x, y.y); k.lineTo(x.x, x.y); k.stroke(); } }
    if (t < .32) light(k, V, [at[0], at[1], at[2] + R * .4], R * 5, [255, 214, 140], 1 - t / .32);
  }
}
/* ---------------- one thing ---------------- */
function thing(k, V, t) {
  const { d } = V, h = t.hdg * RAD, g = t.gone;
  if (t.type === 'group') { const n = t.count || 3, of = t.of || 'truck'; for (let i = 0; i < n; i++) { const b = 90 * (i - (n - 1) / 2); thing(k, V, { ...t, id: t.id + '.' + i, type: Array.isArray(of) ? of[i % of.length] : of, n: t.n - Math.cos(h) * b + Math.sin(h) * 9 * (i & 1), e: t.e - Math.sin(h) * b - Math.cos(h) * 9 * (i & 1), gone: g === null ? null : Math.max(0, g - i * .35) || (g > i * .35 ? 0 : null) }); } return; }
  if (t.type === 'field') return;
  if (t.type === 'runway') return runway(k, V, t);
  const name = MODELS[t.type] ? t.type : 'truck', m = model(name), by = t.size && SIZES[t.type] ? t.size.map((v, i) => v / SIZES[t.type][i]) : null, u = groundAt(d, t.n, t.e), at = [t.n, t.e, t.alt ?? u], r = V.far(at); if (V.deep(at) < -m.long) return;
  if (m.sea) wake(k, V, t, at, m);
  /* on a slope it stands as the slope does */
  let pitch = 0, bank = 0; if (d.strike.hills.length && !m.sea && m.long < 130) { const s = 12, up = (a, b) => groundAt(d, t.n + a, t.e + b); pitch = Math.atan2(up(Math.cos(h) * s, Math.sin(h) * s) - up(-Math.cos(h) * s, -Math.sin(h) * s), 2 * s) * DEG; bank = Math.atan2(up(Math.sin(h) * s, -Math.cos(h) * s) - up(-Math.sin(h) * s, Math.cos(h) * s), 2 * s) * DEG; }
  const s = Math.floor(noise(String(t.id).split('').reduce((a, c) => a * 7 + c.charCodeAt(0), 3)) * 700), size = Math.min(m.long, 120), sink = m.sea && g !== null ? clamp(g / 90, 0, 1) : 0;
  stand(k, V, name, [at[0], at[1], at[2] - sink * 24], axes(t.hdg, pitch + sink * -5, bank + sink * 14), { size: by, hot: g !== null ? .8 : t.v || t.hot ? .75 : .25, burnt: g === null ? t.dark || 0 : .72 * clamp(g * 2, 0, 1), dim: V.tone === 'ccd' && t.pale || 1, shadow: g === null || !V.tone || V.tone === 'ccd' });
  const top = [at[0], at[1], at[2] + Math.min(8, size * .2)];
  if (m.sea && g === null && name === 'warship') { const A = axes(t.hdg, 0, 0), f = m.heat, c = [0, 1, 2].map(i => at[i] + A[0][i] * f[0] + A[2][i] * f[2]); plume(k, V, c, 900, { life: 9, gap: .8, r0: 7, grow: 2.2, rise: 12, col: [120, 118, 116], pale: [168, 170, 170], a: .22, s }); }
  if (g === null) { if (t.smoke) plume(k, V, top, 900, { life: 26, gap: .7, r0: 4, grow: 1.1, rise: 15, col: [72, 68, 66], pale: [140, 136, 132], a: .5, s }); return; }
  const Q = clamp(size / 24, .8, 3.2), burns = !['building', 'bunker', 'bridge', 'tower'].includes(name);
  if (g < 4) burst(k, V, { n: t.n, e: t.e, u: at[2] + 2, t: g, big: burns ? .32 * Q : .8 }, s);
  plume(k, V, top, g, { life: 95, gap: 1.15, r0: 9 * Q ** .7, grow: 1.6 * Q ** .4, rise: 23, col: burns ? [26, 24, 23] : [96, 88, 82], pale: burns ? [92, 88, 86] : [150, 142, 134], a: .86 * clamp(1.4 - g / 500, .3, 1), s, hot: .5 });
  if (g < 400) fire(k, V, top, (burns ? 11 : 8) * Q ** .7 * clamp(1.25 - g / 320, .3, 1), g, s);
}
/* one shorter than 3,000 ft is an apron: concrete, and nothing painted on it */
function runway(k, V, t) {
  const [long, wide] = sizeOf(t), h = t.hdg * RAD, p = (x, y) => lift(V.d, t.n + Math.cos(h) * x - Math.sin(h) * y, t.e + Math.sin(h) * x + Math.cos(h) * y, .5);
  const strip = (x0, x1, y0, y1, col, a = 1) => { const P = [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)]; if (V.path(k, P)) { const r = V.far(p((x0 + x1) / 2, (y0 + y1) / 2)); k.fillStyle = rgb(V.col(col, r), a); k.fill(); } }, W = wide / 2, L = long / 2, n = 16;
  const near = V.far([t.n, t.e, 0]) < 40000;
  for (let i = 0; i < n; i++) { const a = -L + long * i / n, b = a + long / n + 1; strip(a, b, -W - 14, W + 14, [148, 132, 112], .6); strip(a, b, -W, W, long < 3000 ? mix([168, 164, 155], [163, 159, 150], noise(i + 3)) : mix([104, 100, 96], [88, 85, 83], noise(i + 3))); }
  if (!near || long < 3000) return;
  for (const s of [-1, 1]) { strip(-L, L, s * (W - 6) - 1.5, s * (W - 6) + 1.5, [206, 204, 196], .75); strip(s * (L - 1300) - 700, s * (L - 1300) + 700, -26, 26, [50, 47, 46], .38); for (let y = 8; y < W - 14; y += 11.5) for (const q of [-1, 1]) strip(s * (L - 40), s * (L - 190), q * y, q * (y + 6), [214, 212, 204], .85); strip(s * (L - 1000), s * (L - 1150), 24, 48, [214, 212, 204], .85); strip(s * (L - 1000), s * (L - 1150), -48, -24, [214, 212, 204], .85); }
  for (let x = -L + 400; x < L - 400; x += 200) strip(x, x + 120, -1.5, 1.5, [214, 212, 204], .85);
}
function wake(k, V, t, at, m) {
  if (t.v < 2) return;
  const h = t.hdg * RAD, p = (x, y) => [at[0] + Math.cos(h) * x - Math.sin(h) * y, at[1] + Math.sin(h) * x + Math.cos(h) * y, .4], L = m.long / 2, W = m.wide, far = clamp(t.v / 18, .3, 1.6), T = m.long * 5 * far, r = V.far(at), foam = [214, 226, 230];
  const area = (P, a, c = foam) => { if (V.path(k, P)) { k.fillStyle = rgb(V.col(c, r), a); k.fill(); } };
  for (let i = 0; i < 9; i++) { const a = -L * .9 - T * (i / 9) ** 1.5, b = -L * .9 - T * ((i + 1) / 9) ** 1.5, w = x => W * (.8 + 1.9 * (-x - L * .9) / T); area([p(a, -w(a)), p(a, w(a)), p(b, w(b)), p(b, -w(b))], .42 * (1 - i / 9.5), mix(foam, [86, 128, 142], i / 12)); }
  for (const s of [-1, 1]) { area([p(L * .97, 0), p(L * .5, s * W * 1.25), p(-L * .4, s * W * 1.5), p(-L, s * W * 1.35), p(-L, s * W * .7), p(L * .5, s * W * .85)], .5); for (let i = 0; i < 6; i++) { const x = L * .9 - (i + .3) * L * .9, X = x - L * .8, y = W * .4 + (L - x) * .26, Y = W * .4 + (L - X) * .26; area([p(x, s * y), p(x, s * (y + W * .16)), p(X, s * (Y + W * .3)), p(X, s * Y)], .26 * (1 - i / 6) * far); } }
}
/* what is in a CBU-97 or 105 comes down under parachutes, a dark tube under each: page 320 of the A-10C guide. The lowest of them where the sum has it, and from far off they are larger than they would be, or nobody would see them */
function chutes(k, V, f, n) {
  const q = f.open, out = 1 - Math.exp(-q * 1.6);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + noise(i), R = 230 * out * (.25 + .75 * noise(i + 30)), p = [f.p[0] + Math.cos(a) * R, f.p[1] + Math.sin(a) * R, f.p[2] + 260 * out * noise(i + 60)]; if (V.deep(p) < 20) continue;
    const s = V.at(p), r = Math.max(4.4, 7 * s.px) * clamp(q * 3, .3, 1), w = Math.max(1.2, r * .3); k.fillStyle = rgb(V.col([44, 44, 40], s.r * .4)); k.fillRect(s.x - w / 2, s.y - r * 1.5, w, r * 1.5);
    k.fillStyle = rgb(V.col([228, 220, 200], s.r * .4)); k.beginPath(); k.arc(s.x, s.y - r * 2, r, Math.PI, 0); k.quadraticCurveTo(s.x, s.y - r * 1.55, s.x - r, s.y - r * 2); k.fill();
  }
  if (q < .5) smoke(k, V, f.p, 34 + q * 60, [214, 210, 204], .7 * (1 - q * 2), 3);
}
/* on its way down, and the smoke behind it: thicker the older it is */
function falls(k, V, f) {
  const shape = shapeOf(f.kind), K = KINDS[f.kind] || {}, gone = f.over || 0;
  if (f.trail) {
    const slim = shape === 'rocket', burn = K.burn || 4, L = f.trail.concat(f.over === null ? [[...f.p, f.t]] : []), N = [];
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.max(1, Math.min(16, Math.round(l / 8))); for (let j = 0; j < m; j++) { const t = j / m, then = a[3] + (b[3] - a[3]) * t, q = f.t + gone - then; if (q < 0 || q > 13) continue; const a_ = (slim ? .62 : .7) * (then > burn ? .35 : 1) * clamp(1 - q / 13, 0, 1) * clamp(q * 9, .2, 1); N.push([[a[0] + (b[0] - a[0]) * t + WIND[0] * q * .5, a[1] + (b[1] - a[1]) * t + WIND[1] * q * .5, a[2] + (b[2] - a[2]) * t], (slim ? .8 : 1.4) + (slim ? 2.4 : 3.6) * (1 - Math.exp(-q * .9)) + q * (slim ? .5 : .7), slim ? [246, 245, 242] : [234, 231, 226], a_, i * 17 + j]); } }
    if (N.length > 1 && V.far(N[0][0]) < V.far(N[N.length - 1][0])) N.reverse();
    for (const o of N) smoke(k, V, ...o);
    if (f.t < burn && f.over === null) { const v = Math.hypot(...f.v) || 1; light(k, V, f.p.map((x, j) => x - f.v[j] / v * 4), slim ? 3.4 : 5, [255, 190, 110], 1); }
  }
  if (f.over !== null) return;
  const v = Math.hypot(...f.v) || 1;
  if (f.open !== null && K.chutes) { chutes(k, V, f, K.chutes); return; }
  if (f.open !== null) { for (let i = 0; i < 26; i++) { const q = f.open, a = noise(i) * 6.283, R = q * 90 * noise(i + 30), p = [f.p[0] + Math.cos(a) * R - f.v[0] * .04 * noise(i + 9), f.p[1] + Math.sin(a) * R - f.v[1] * .04 * noise(i + 9), f.p[2] + (noise(i + 60) - .5) * 40]; if (V.deep(p) < 20) continue; const s = V.at(p), w = Math.max(1.8, .7 * s.px); k.fillStyle = rgb(V.col([52, 52, 48], s.r)); k.fillRect(s.x - w / 2, s.y - w / 2, w, w); } if (f.open < .5) smoke(k, V, f.p, 6 + f.open * 14, [214, 210, 204], .7 * (1 - f.open * 2), 3); return; }
  stand(k, V, shape, f.p, axes(Math.atan2(f.v[1], f.v[0]) * DEG, Math.asin(clamp(f.v[2] / v, -1, 1)) * DEG, f.t * 40), { shadow: false, hot: .3 });
}
/* everything on the ground and over it, the far ones first */
export function paintThings(k, d, cam, box, { sky, tone } = {}) {
  const V = viewOf(d, cam, sky, tone), E = V.E, s = d.strike, C = country(d), L = []; V.wet = (n, e) => V.L.wet === 1 || !!(C.coast && wetAt(C.coast, n, e) > 0);
  k.save(); k.beginPath(); k.rect(...box); k.clip();
  s.things.filter(t => FLATS.includes(t.type)).forEach(t => thing(k, V, t));
  for (const t of s.things) if (!FLATS.includes(t.type)) { const p = [t.n, t.e, (t.alt ?? groundAt(d, t.n, t.e)) + 8]; if (clear(d, E.at, p)) L.push([V.far(p), () => thing(k, V, t)]); }
  const wrecks = s.things.filter(t => t.gone !== null && t.type !== 'group' && !FLATS.includes(t.type));
  s.bursts.forEach((b, i) => { const p = [b.n, b.e, b.u + 10]; if (V.deep(p) > -400 && clear(d, E.at, p)) L.push([V.far(p) + (b.hit && wrecks.some(t => Math.hypot(t.n - b.n, t.e - b.e) < 60) ? 60 : -3), () => burst(k, V, b, i)]); });      // whoever burns there stands before the dust, or nobody would see him burn
  s.falling.forEach(f => { if (V.deep(f.p) > 3 || f.trail) L.push([V.far(f.p), () => falls(k, V, f)]); });
  L.sort((a, b) => b[0] - a[0]).forEach(([, f]) => { k.save(); f(); k.restore(); });
  k.restore();
}
/* how far it is along the nose to the ground, ft, or null: rounds go no further than that */
export const reach = S => { const p = ray(S, eyeOf(S, { deg: 1 }).at, eyeOf(S, { deg: 1 }).F, 24000); return p && p.slant; };
