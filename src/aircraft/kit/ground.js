/* ============================================================
   JET KIT · THE GROUND
   The world under the jet and every sum about it: where you are over it, what stands on it, what falls on it and why it
   missed. No canvas in here, and nothing is touched at import: it runs in node. terrain.js paints it, sensors.js looks at it.

   One flat frame for all: feet north `n`, feet east `e`, and `u` feet above the sea. Headings and angles in degrees, speeds in knots
   (S.air, things) or ft/s (what falls).

     S.strike = {
       me: { n, e }                      where you are. Height, speed, heading and path come from S.air and from nowhere else
       floor, land, seed, hills          the ground: groundAt(S, n, e) is its height. land: 'desert', 'field', 'sea': what terrain.js paints.
                                         hills: [{ n, e, r, h }], and `long` (ft) and `hdg` for a ridge
       scene                             towns, roads, coast and the middle of the country, see terrain.js. `mid` left out: the first of the things, as it stands at the first groundTick
       things: [{ id, type, n, e, hdg, v kt, alt?, gone: null or seconds, hurt 0..1, smoke, hot, radiates, name?, size? }]      SIZES has the types. One who drives gets `home`: where he set off
                                         radiates: his radar is on the air. duty: [seconds on, seconds off], over and over: groundTick switches it. onAir(S) is whoever can be heard now
       falling: [{ kind, t, p:[n,e,u], v:[n,e,u] ft/s, trail:[[n,e,u,t] …], open: null or seconds, over: null or seconds, … }]     `over`: it has hit, and only its smoke is left
       rounds: [{ in, n, e, u, k }]      gun rounds on their way: k of them, there in `in` seconds
       bursts: [{ n, e, u, t, kind, size, hit, dud }]      where something has come down, t seconds ago
       at                                the id of the target: what the run flies at and what a miss is measured from
       mark: null or { n, e, u, id? }    what is designated: with HUD, pod or radar, one place for all of them
       laser: { on, code, t, at?, by? }  on: it is firing, t seconds of it. at: an id or a place, else it is on `mark`. by: 'man' for somebody on the ground
       last: null or { n, hit, why, kind, id, miss:{ long, right } ft }      what came of the last thing let go; n goes up by one each time
       says: [[words, kind] …]           what the student is to be told: tell(sim) hands it on
       muzzle                            0 to 1: how thick the smoke of the gun is round your nose. strafe() keeps it, outside() paints it for a jet with `cloud`
       pace                              how fast the world runs, 1 as it is: a drill's `slow` puts it down while he aims
       run                               how far the trainer has got with flying you: see run()
     }

   Where S.strike.things[i] is, is the one truth. foesFrom(S, 'tank') puts it into S.fight.foes too, and from then on groundTick writes there, each time:
     brg deg, rng nm ALONG THE GROUND (so that elOf and glass of kit/fight.js hold), slant nm IN A STRAIGHT LINE (what a HUD shows), alt, hdg, v, gone. Those foes have `ground: true`:
     outside.js leaves them to terrain.js. Nobody else moves them.

   THE CAMERA. The ground is seen through a true camera: seen(S, cam, [n, e, u]) → { x, y, r, z, px } is the pixel, how far (ft), how far ahead (ft) and the pixels to a foot
   there, or null for what is behind you. cam: { x, y, deg, lean? } as for outside(), or a function of S. onGlass(S, p) is the same place in degrees of the gun cross, x right and
   y up: a HUD that draws at cam.x + x * cam.deg, cam.y - y * cam.deg is on it to the pixel, always. (These degrees are those of a flat pane, tan(a) in units of a degree: at 15 off the nose they
   are 2 % more than the angle.) Never glass() of kit/fight.js for the ground: in a dive it is wrong.

   IN A JET, once a frame, in this order. All of it takes the clock's dt and slows it by `pace` itself; `real` is only for the hand on the stick:
     run(S, dt, plan, real)              if the trainer flies this drill: see there for the plan. It writes S.air, and core/flight.js then leaves that alone
     groundTick(S, dt, real)             moves you (unless run has), the things, what falls, the bursts, the foes. A jet that has no run and turns its own nose does that AFTER this, or its rounds land a frame of flight too far
     release(S, dt, held, { kind, … })   a bomb the computer lets go, while the button is held. In a jet that has no run: before groundTick, for its height follows only at the end of the frame
     strafe(S, dt, on, { kind, at, … })  the gun, instead of gunTick
     fightTick(S, dt, real); tell(sim)
   and at a press, for what goes at once: drop(S, { kind, … }), if refuse(S, [[ok, 'why not'], …]) has nothing to say.
   impact(S, kind) is where it would hit if it went now, solve(S, kind, mark) how long until that is on the mark. All of the state survives structuredClone.
   The figures in KINDS and HARD (drag, reach, how much it takes) are the trainer's own, near enough to look right. They are not for the words of a step.
   ============================================================ */
import { LET_GO, NOSE, off180 } from './fight.js';
import { figures } from '../../core/flight.js';

export const RAD = Math.PI / 180, FT = 6076.12, KT = 1.68781, G = 32.174;
const { sin, cos, tan, asin, atan2, sqrt, hypot, abs, min, max, exp, log, sign, round, floor, ceil } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
/* to the foot, and the same whether it has been rounded to a tenth on the way or not */
export const whole = v => round(round(v * 10) / 10);
/* the same for every run */
export const noise = i => { const s = sin(i * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

/* ---------------- what stands on it ---------------- long, wide, high in ft */
export const SIZES = {
  truck: [24, 8, 9], tank: [23, 12, 8], apc: [22, 10, 8], ifv: [22, 10, 8], car: [15, 6, 5], sam: [31, 10, 14], radar: [28, 10, 24], gun: [16, 10, 7], man: [2, 2, 6],
  bunker: [70, 50, 14], building: [80, 45, 30], hangar: [130, 110, 45], tower: [25, 25, 70], tanks: [90, 90, 40], parked: [50, 35, 14], transport: [150, 165, 46], runway: [8000, 150, 0], bridge: [500, 40, 30],
  warship: [440, 52, 70], tanker: [800, 120, 75], boat: [40, 12, 9], group: [220, 60, 9], field: [2600, 2600, 0],
};
export const sizeOf = o => o.size || SIZES[o.type] || SIZES.truck;
export const thing = (id, type, n, e, o = {}) => ({ id, type, n, e, hdg: 0, v: 0, gone: null, hurt: 0, smoke: false, hot: true, radiates: false, ...o });
/* some of a kind, one behind the other: a column on a road, a row of trucks */
export const column = (id, type, n, e, hdg, count, gap = 90, o = {}) => Array.from({ length: count }, (_, i) => thing(id + (i ? i + 1 : ''), type, n - i * gap * cos(hdg * RAD), e - i * gap * sin(hdg * RAD), { hdg, ...o }));

export const strikeState = (o = {}) => ({
  me: { n: 0, e: 0 }, floor: 0, land: 'desert', seed: 1, hills: [], things: [], falling: [], rounds: [], bursts: [], queue: [], sticks: {}, at: null, mark: null,
  laser: { on: false, code: 1688, t: 0 }, last: null, says: [], pace: 1, now: 0, count: 0, metric: false, run: null, salvo: null, muzzle: 0, ...o,
});

/* ---------------- the lie of the land ---------------- */
export function groundAt(S, n, e) {
  const K = S.strike; let u = K.floor;
  for (const h of K.hills) {
    let a = n - h.n, b = e - h.e;
    if (h.long) { const c = cos(h.hdg * RAD), s = sin(h.hdg * RAD), x = a * c + b * s; b = b * c - a * s; a = max(0, abs(x) - h.long / 2); }
    const q = (a * a + b * b) / (h.r * h.r); if (q < 1) u += h.h * (1 - q) * (1 - q);
  }
  return u;
}
/* how steep the ground is there, along a way over it: feet up to a foot on */
const rises = (S, n, e, a, b) => { const l = hypot(a, b) || 1; return S.strike.hills.length ? (groundAt(S, n, e) - groundAt(S, n - a / l * 20, e - b / l * 20)) / 20 : 0; };
/* an id, a thing or a place: always { n, e, u }; `u` half way up a thing */
export const find = (S, id) => S.strike.things.find(o => o.id === id) || null;
export function placeOf(S, w) {
  if (typeof w === 'string') w = find(S, w);
  if (!w) return null;
  if (Array.isArray(w)) return { n: w[0], e: w[1], u: w[2] };
  if (w.type) return { n: w.n, e: w.e, u: (w.alt ?? groundAt(S, w.n, w.e)) + sizeOf(w)[2] / 2 };
  return { n: w.n, e: w.e, u: w.u ?? groundAt(S, w.n, w.e) };
}
export const eye = S => [S.strike.me.n, S.strike.me.e, S.air.alt];
export const heightOver = S => S.air.alt - groundAt(S, S.strike.me.n, S.strike.me.e);
/* from you to there: bearing, degrees up or down from the horizon, feet along the ground, in a straight line, and ahead and to the right of where you go */
export function range(S, w) {
  const p = placeOf(S, w), n = p.n - S.strike.me.n, e = p.e - S.strike.me.e, u = p.u - S.air.alt, x = hypot(n, e), h = S.air.hdg * RAD;
  return { brg: (atan2(e, n) / RAD + 360) % 360, az: off180(atan2(e, n) / RAD - S.air.hdg), el: atan2(u, x) / RAD, x, slant: hypot(x, u), nm: hypot(x, u) / FT, along: n * cos(h) + e * sin(h), right: e * cos(h) - n * sin(h) };
}

/* ---------------- the camera ---------------- */
/* forward, right and up of whatever points along hdg and pitch and leans bank */
export function axes(hdg, pitch, bank) {
  const h = hdg * RAD, p = pitch * RAD, b = bank * RAD, ch = cos(h), sh = sin(h), cp = cos(p), sp = sin(p), cb = cos(b), sb = sin(b), r = [-sh, ch, 0], u = [-sp * ch, -sp * sh, cp];
  return { f: [cp * ch, cp * sh, sp], r: r.map((v, i) => v * cb - u[i] * sb), u: u.map((v, i) => u[i] * cb + r[i] * sb) };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* a direction [n, e, u] on the glass; z is how much of it is ahead: below nought it is behind you, and x and y mean nothing */
export function glassOf(S, d) { const A = axes(S.air.hdg, S.air.pitch, S.air.bank), z = dot(d, A.f); return { x: dot(d, A.r) / z / RAD, y: dot(d, A.u) / z / RAD, z }; }
const vecTo = (S, w) => { const p = Array.isArray(w) ? w : (w = placeOf(S, w), [w.n, w.e, w.u]), m = eye(S); return [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; };
export function onGlass(S, w) { const v = vecTo(S, w), g = glassOf(S, v); return g.z > 1 ? { x: g.x, y: g.y, r: hypot(...v), z: g.z } : null; }
export function seen(S, cam, w) {
  const c = typeof cam === 'function' ? cam(S) : cam, g = onGlass(S, w); if (!g) return null;
  const l = (c.lean || 0) * RAD, x = g.x * c.deg, y = -g.y * c.deg;
  return { x: c.x + x * cos(l) - y * sin(l), y: c.y + x * sin(l) + y * cos(l), r: g.r, z: g.z, px: c.deg / RAD / g.z };
}
/* The radars that can be heard from here: on the air, and no hill between. [{ o, nm along the ground, az right of the nose, brg }], the nearest first: for a warning receiver, a pod that listens, the head of a missile */
export const onAir = S => S.strike.things.filter(o => o.radiates && o.gone === null && clear(S, eye(S), [o.n, o.e, groundAt(S, o.n, o.e) + sizeOf(o)[2]])).map(o => { const r = range(S, o); return { o, nm: r.x / FT, az: r.az, brg: r.brg }; }).sort((a, b) => a.nm - b.nm);
/* the way back: which way a point of the glass looks, and what ground is under it (null for the sky) */
export function lookAlong(S, x, y) { const A = axes(S.air.hdg, S.air.pitch, S.air.bank), v = [0, 1, 2].map(i => A.f[i] + A.r[i] * x * RAD + A.u[i] * y * RAD), l = hypot(...v); return v.map(q => q / l); }
export function under(S, x, y, far = 40 * FT) { return ray(S, eye(S), lookAlong(S, x, y), far); }
/* where a straight line first meets the ground */
export function ray(S, m, d, far = 40 * FT) {
  const K = S.strike, at = r => ({ n: m[0] + d[0] * r, e: m[1] + d[1] * r, u: m[2] + d[2] * r }), over = r => { const p = at(r); return p.u - groundAt(S, p.n, p.e); };
  let a = 0, b = null;
  if (!K.hills.length) { b = d[2] < 0 ? (K.floor - m[2]) / d[2] : null; if (b === null || b > far || b < 0) return null; a = b; }
  else {
    for (let r = 0, s; r < far; r += s) { s = clamp(over(r) * .5, 40, 1500); if (over(r + s) <= 0) { a = r; b = r + s; break; } }
    if (b === null) return null;
    for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (over(c) > 0) a = c; else b = c; }
  }
  const p = at(b); return { ...p, slant: b, x: hypot(p.n - m[0], p.e - m[1]) };
}
/* what stands in the way of a straight line before it gets there: the middle of its way through the nearest thing, `far` ft at most. null: nothing */
export function through(S, m, d, far) {
  let best = null;
  for (const o of S.strike.things) {
    const [l, w, h] = sizeOf(o), c = cos(o.hdg * RAD), s = sin(o.hdg * RAD), n = m[0] - o.n, e = m[1] - o.e; if (!h || o.type === 'field') continue;
    let a = 0, b = best ? best.slant : far;
    for (const [at, go, lo, hi] of [[n * c + e * s, d[0] * c + d[1] * s, -l / 2, l / 2], [e * c - n * s, d[1] * c - d[0] * s, -w / 2, w / 2], [m[2] - (o.alt ?? groundAt(S, o.n, o.e)), d[2], 0, h]]) {
      if (abs(go) < 1e-9) { if (at < lo || at > hi) b = -1; continue; } const p = (lo - at) / go, q = (hi - at) / go; a = max(a, min(p, q)); b = min(b, max(p, q));
    }
    if (a > 0 && a <= b) { const r = (a + b) / 2; best = { n: m[0] + d[0] * r, e: m[1] + d[1] * r, u: m[2] + d[2] * r, slant: a, id: o.id }; }
  }
  return best;
}
/* nothing of the ground between two places: a hill hides him, from you, from the pod and from the laser */
export function clear(S, a, b) {
  if (!S.strike.hills.length) return true;
  const p = Array.isArray(a) ? a : (a = placeOf(S, a), [a.n, a.e, a.u]), q = Array.isArray(b) ? b : (b = placeOf(S, b), [b.n, b.e, b.u]);
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = d[0] * d[0] + d[1] * d[1], low = k => p[2] + d[2] * k < groundAt(S, p[0] + d[0] * k, p[1] + d[1] * k) - 3;
  for (const h of S.strike.hills) {                                            // each hill by itself, where the line is over it: a long line steps over none
    const R = h.r + (h.long || 0) / 2, a = h.n - p[0], b = h.e - p[1], at = l ? (a * d[0] + b * d[1]) / l : 0, off = a * a + b * b - at * at * l; if (off >= R * R) continue;
    const half = l ? sqrt((R * R - off) / l) : 1, from = max(0, at - half), to = min(1, at + half), n = h.long ? 80 : 32;
    for (let i = 0; i <= n && to > from; i++) { const k = from + (to - from) * i / n; if (k > 0 && k < 1 && low(k)) return false; }
  }
  return true;
}

/* ---------------- the kinds of things that fall or fly ----------------
   how      stone: falls as in no air at all, which is what the bomb sights of the guides agree with. drag: the same with `k` per foot of air once `late` seconds are over.
            rocket: `push` ft/s out of the tube, `a` ft/s² for `burn` seconds, then drag. round: `vm` ft/s from the muzzle, drag. missile: it is there after `sec` seconds a mile. glide: it stretches its fall
   guide    laser, gps, seeker, antiradar, tv (steered by its picture: steer()), beam (rides along the line from your eye through a mark on your glass, and so it is seen on that mark all the way: to the thing the mark is on, or to the ground). `pull`: how hard a bomb can steer, ft/s²
   lases    of a GPS one: a laser spot with its code goes before the coordinates, for as long as it sees one. into: { way, down } the heading and the angle it is to come down with, degrees; left out, it takes its own
   pow, kill    how much it does, and to how many feet from it; arm: seconds of fall its fuse needs; open: a cluster opens at this height, ft, and lies `wide` ft to each side; chutes: what comes out of it hangs under so many parachutes */
const bomb = (pow, kill, o) => ({ how: 'stone', pow, kill, arm: 4, size: pow > 9 ? 'big' : 'bomb', ...o }), smart = (guide, o) => ({ guide, ...(guide === 'laser' ? { pull: 14, wild: 170 } : { how: 'glide', glide: 1.1 }), ...o });
const cluster = o => bomb(5, 200, { open: 1500, wide: 260, k: 2.5e-4, late: 99, arm: 3.5, bits: 14, size: 'bomblet', ...o });
const missile = (sec, reach, o) => ({ how: 'missile', sec, reach, pow: 7, kill: 60, arm: 1, guide: 'seeker', size: 'bomb', smoke: 1, ...o }), rocket = o => ({ how: 'rocket', push: 150, a: 2000, burn: 1.1, k: 3.1e-5, pow: 1.3, kill: 25, arm: .6, size: 'rocket', spread: 3, smoke: 1, ...o });
const round_ = (vm, k, pow, far, o) => ({ how: 'round', vm, k, pow, kill: 3, arm: 0, size: 'round', spread: 2, far, ...o });
export const KINDS = {
  mk81: bomb(4, 120), mk82: bomb(6, 150), mk83: bomb(10, 200), mk84: bomb(15, 280), fab250: bomb(6, 150), fab500: bomb(10, 200), low250: bomb(6, 150),
  mk82air: bomb(6, 150, { how: 'drag', k: 9e-4, late: .8, arm: 2.2 }), snakeye: bomb(6, 150, { how: 'drag', k: 6e-4, late: .5, arm: 2 }), mk84air: bomb(15, 280, { how: 'drag', k: 6e-4, late: .8, arm: 2.2 }),
  durandal: bomb(10, 60, { how: 'drag', k: 9e-4, late: .5, arm: 2 }), bap100: bomb(3, 30, { how: 'drag', k: 9e-4, late: .4, arm: 1.5 }),
  mk20: cluster(), cbu87: cluster({ wide: 320 }), cbu97: cluster({ pow: 7, wide: 320, chutes: 10 }), cbu103: cluster({ ...smart('gps'), wide: 320 }), cbu105: cluster({ ...smart('gps'), pow: 7, wide: 320, chutes: 10 }), belouga: cluster({ open: 300, wide: 180, arm: 1.5 }), type200: cluster(), rbk250: cluster(),
  gbu12: bomb(6, 150, smart('laser')), gbu16: bomb(10, 200, smart('laser')), gbu10: bomb(15, 280, smart('laser')), gbu24: bomb(15, 280, smart('laser', { pull: 22 })), gbu54: bomb(6, 150, smart('gps', { lases: true })),
  gbu38: bomb(6, 150, smart('gps')), gbu32: bomb(10, 200, smart('gps')), gbu31: bomb(15, 280, smart('gps')), ls6: bomb(10, 200, smart('gps', { glide: 6 })), agm154: cluster({ ...smart('gps', { glide: 7 }), pow: 7, bits: 24 }), gb6: cluster({ ...smart('gps', { glide: 7 }), wide: 320 }),
  hydra: rocket(), zuni: rocket({ pow: 3, kill: 45, a: 1700, burn: 1.4 }), s5: rocket({ pow: 1 }), s24: rocket({ pow: 7, kill: 110, a: 1100, burn: 1.1, size: 'bomb' }), sneb: rocket(), type90: rocket({ pow: 1.6 }), brm1: rocket({ guide: 'laser', pull: 90, wild: 0 }), apkws: rocket({ guide: 'laser', pull: 90, wild: 0 }),
  gau8: round_(3324, 6.2e-5, .05, 1.6), gau8hei: round_(3324, 6.2e-5, .02, 1.6, { kill: 16 }), gau12: round_(3400, 9e-5, .035, 1.4), m61: round_(3380, 1.2e-4, .02, 1.3), gsh23: round_(2350, 1.3e-4, .025, 1), defa: round_(2660, 9e-5, .035, 1.2),
  agm65: missile(3.2, [.8, 12]), agm65l: missile(3.2, [.8, 12], { guide: 'laser' }), agm88: missile(2.9, [3, 60], { guide: 'antiradar', pow: 5, kill: 90 }), agm45: missile(2.6, [2, 16], { guide: 'antiradar', pow: 5, kill: 90 }), agm122: missile(2.8, [1, 9], { guide: 'antiradar', pow: 5 }), ld10: missile(2.3, [3, 45], { guide: 'antiradar', pow: 5, kill: 90 }),
  agm84: missile(6.4, [4, 60], { pow: 15, kill: 60, skim: 60, size: 'big' }), cm802: missile(6, [4, 90], { pow: 15, kill: 60, skim: 60, size: 'big' }), cm802tv: missile(6, [4, 90], { pow: 15, guide: 'tv', size: 'big' }), slam: missile(6.4, [4, 50], { pow: 10, guide: 'tv', size: 'big' }),
  walleye: missile(6, [1.5, 14], { pow: 12, smoke: 0, size: 'big' }), walleyetv: missile(6, [1.5, 14], { pow: 12, smoke: 0, guide: 'tv', size: 'big' }), agm12: missile(3.4, [1, 8], { guide: 'beam' }), kh66: missile(3.2, [1.3, 5], { guide: 'beam' }),
};
/* how much it takes to be gone. A direct hit does two and a half times what one beside it does */
export const HARD = { truck: .8, car: .6, man: .5, tank: 3, apc: 1.5, ifv: 1.5, sam: 1, radar: .8, gun: 1, bunker: 12, building: 5, hangar: 5, tower: 4, tanks: 3, parked: .8, transport: 1.6, runway: 20, bridge: 12, warship: 30, tanker: 40, boat: 1, group: 1, field: 1e9 };
const NAMES = { car: 'car', man: 'man', apc: 'armoured car', ifv: 'armoured carrier', sam: 'launcher', radar: 'radar', gun: 'gun', tanks: 'fuel tank', parked: 'parked aircraft', transport: 'transport aircraft', warship: 'ship', group: 'column' };
export const nameOf = o => o ? o.name || NAMES[o.type] || o.type : 'target';
const kindOf = k => typeof k === 'string' ? { ...KINDS[k], kind: k } : k;

/* ---------------- how you go, and how it falls ---------------- */
/* the angle of your path, and your speed, ft/s: from the climb rate, as exact as run() writes it. me.drift: degrees your path is right of your nose */
export const speedOf = S => max(60, S.air.tas * KT);
export const pathOf = S => asin(clamp(S.air.vs / 60 / speedOf(S), -.999, .999)) / RAD;
const polar = (v, h, p) => [v * cos(p * RAD) * cos(h * RAD), v * cos(p * RAD) * sin(h * RAD), v * sin(p * RAD)];
export const velocity = S => polar(speedOf(S), S.air.hdg + (S.strike.me.drift || 0), pathOf(S));
const H = 1 / 30, unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };
/* seconds a stone needs from `h` feet up with `vz` up: the sum of every bomb sight in here */
export const fallTime = (h, vz) => { const q = vz * vz + 2 * G * h; return q < 0 ? 0 : (vz + sqrt(q)) / G; };
function pullOn(K, t, v) {
  const a = [0, 0, -G], s = hypot(...v); let q = 0;
  if (K.how === 'rocket') { if (t < K.burn) q = K.a / s; else q = -K.k * s; } else if (K.how === 'drag' ? t > K.late : K.how === 'round' || K.open && t > K.late) q = -K.k * s;
  return q ? a.map((x, i) => x + v[i] * q) : a;
}
function step(K, o, h, more) {
  let a = pullOn(K, o.t, o.v); if (more) a = a.map((x, i) => x + more[i]);
  const w = o.v.map((x, i) => x + a[i] * h / 2); a = pullOn(K, o.t + h / 2, w); if (more) a = a.map((x, i) => x + more[i]);
  o.p = o.p.map((x, i) => x + (o.v[i] + a[i] * h / 2) * h); o.v = o.v.map((x, i) => x + a[i] * h); o.t += h;
}
/* from p with v until it meets the ground, or the height `flat` if that is given. `top`: a cluster opens so high over the ground */
function falls(S, K, p, v, { flat = null, top = K.open || 0 } = {}) {
  const land = q => flat ?? groundAt(S, q[0], q[1]), over = q => q[2] - groundAt(S, q[0], q[1]), plain = K.how === 'stone' || K.how === 'glide';
  if (plain && !top && (flat !== null || !S.strike.hills.length)) {
    const u = flat ?? S.strike.floor, q = v[2] * v[2] + 2 * G * (p[2] - u); if (q < 0) return null;
    const t = (v[2] + sqrt(q)) / G; if (t <= 0) return null;
    return { t, p: [p[0] + v[0] * t, p[1] + v[1] * t, u], v: [v[0], v[1], v[2] - G * t], open: null };
  }
  const o = { t: 0, p: p.slice(), v: v.slice() }, W = plain && !top ? { ...K, how: 'stone' } : K; let up = o.p[2] > land(o.p), open = null;
  while (o.t < 90) {
    const a = { t: o.t, p: o.p, v: o.v }, Q = open !== null ? { ...W, how: 'stone', late: 0 } : { ...W, how: W.how === 'glide' ? 'stone' : W.how, late: W.how === 'drag' ? W.late : 1e9 };
    /* a stone's sum is exact however long the step is, and what brakes falls steadily after a while: longer steps, but not where a cluster is about to open */
    const calm = Q.how === 'round' ? o.t > .5 : Q.how === 'stone' ? !(top && open === null && over(o.p) < top + 9 * H * max(0, -o.v[2])) : Q.how === 'drag' && o.t > Q.late + 1 || Q.how === 'rocket' && o.t > Q.burn, h = calm ? 4 * H : H;
    step(Q, o, h); const g = land(o.p);
    if (top && open === null && o.t > K.arm && over(o.p) <= top) open = o.t;
    if (o.p[2] > g) { up = true; continue; }
    if (!up && flat !== null && o.v[2] > 0) continue;
    let lo = 0, hi = 1; for (let j = 0; j < 14; j++) { const m = (lo + hi) / 2, q = a.p.map((x, n) => x + (o.p[n] - x) * m); if (q[2] > land(q)) lo = m; else hi = m; }
    return { t: a.t + h * hi, p: a.p.map((x, n) => x + (o.p[n] - x) * hi), v: o.v, open };
  }
  return null;
}
/* where it is and how fast when it has just gone. bore: for rounds and rockets, which way the tube points, degrees of the gun cross */
function leaves(S, K, bore) {
  const v = velocity(S), y = S.fight && S.fight.bore || 0, d = K.how === 'round' || K.how === 'rocket' ? lookAlong(S, bore ? bore.x : 0, bore ? bore.y : K.how === 'round' ? y : 0) : null, out = K.how === 'round' ? K.vm : K.push || 0;
  return { p: eye(S), v: d ? v.map((q, i) => q + d[i] * out) : v };
}
/* If it went now: where it hits, after how many seconds, how far that is along the ground and in a straight line (ft), where that is seen from here (degrees: az right of where you go, el under
   the horizon is below nought) and `on`, where it is on the glass, null if that is behind you. null: it does not come down */
export function impact(S, kind, { bore, flat = null } = {}) {
  const K = kindOf(kind), q = leaves(S, K, bore), f = falls(S, K, q.p, q.v, { flat }); if (!f) return null;
  const [n, e, u] = f.p, x = hypot(n - q.p[0], e - q.p[1]), h = q.p[2] - u;
  return { n, e, u, t: f.t, x, slant: hypot(x, h), az: x > 1 ? off180(atan2(e - q.p[1], n - q.p[0]) / RAD - S.air.hdg) : 0, el: atan2(-h, x) / RAD, on: onGlass(S, f.p), v: f.v, open: f.open };
}
/* seconds and feet of a fall from h feet over the target, at v ft/s on a path p degrees up: for a table, a plan, a test */
export const fallFrom = (kind, h, v, p = 0) => { const S = { strike: strikeState() }, f = falls(S, kindOf(kind), [0, 0, h], polar(v, 0, p), { flat: 0 }); return f ? { t: f.t, x: f.p[0], slant: hypot(f.p[0], h), el: atan2(-h, f.p[0]) / RAD, under: p - atan2(-h, f.p[0]) / RAD } : null; };

/* how near and how far it can go from here, nm along the ground */
export function zone(S, kind, w, own) {
  const K = kindOf(kind), z = own || {}, h = max(0, S.air.alt - (w ? placeOf(S, w).u : S.strike.floor));
  if (K.how === 'missile') { const [a, b] = K.reach; return { min: a, max: b, best: (a + b) / 2, ...z }; }
  const f = fallFrom({ ...K, how: 'stone', open: 0 }, h, speedOf(S), pathOf(S)), x = f ? f.x / FT : 0;
  if (K.how !== 'glide') return { min: x, max: x, best: x, ...z };
  const far = x + h * K.glide / FT; return { min: x * .55, max: far, best: x + (far - x) * .35, ...z };
}
/* how the one that is meant goes over the ground, ft/s north and east: an id, a thing, or a mark with the id of one */
const goesOn = (S, w) => { const o = typeof w === 'string' ? find(S, w) : w && (w.type ? w : w.id ? find(S, w.id) : null); return o && o.v && o.gone === null ? polar(o.v * KT, o.hdg, 0) : [0, 0, 0]; };
/* how long it is on its way, s */
export function flightTime(S, kind, w) {
  const K = kindOf(kind), r = range(S, w);
  if (K.how === 'missile') return .8 + K.sec * r.nm;
  if (K.how === 'glide') return max(fallTime(max(1, -(placeOf(S, w).u - S.air.alt)), velocity(S)[2]), r.slant / max(620, speedOf(S) * .97));
  const f = impact(S, K, { flat: placeOf(S, w).u }); return f ? f.t : 0;
}
/* How it stands with a target or a mark (an id, a place, or left out: the mark). t: seconds until it has to go, below nought: too late. steer: degrees to turn, right is more than nought; off: feet to
   the side of the line. fall: seconds it will fall. For what is guided to a place: min, max, best nm, and t until the best of them. A stick of n, gap ft apart, has its middle on the mark; with `pair` they go two by two, as in drop().
   One who drives is met where he will be: t, steer and off are for that place, `ahead` ft further on than he is now. What goes to a place, as a GPS bomb does, goes to where he is now.
   t is null if nothing let go on this path comes down there at all. bore: as for impact(), for rounds and rockets */
export function solve(S, kind, w = S.strike.mark, { n = 1, gap = 0, pair, zone: own, bore } = {}) {
  const K = kindOf(kind), p = w && placeOf(S, w), rows = pair ? ceil(n / 2) : n; if (!p) return null;
  const r = range(S, p), v = velocity(S), run_ = hypot(v[0], v[1]), base = { steer: r.az, off: r.right, slant: r.slant, x: r.x, nm: r.nm };
  if (K.how === 'missile' || K.how === 'glide') {
    /* on the way down the best distance shrinks as you go: how fast you gain on it, from a tenth of a second further on. Not at all, and there is no such time */
    const z = zone(S, K, p, own), d = r.x / FT, left = (d - z.best) * FT, on = sign(r.along || 1), z1 = zone({ ...S, air: { ...S.air, alt: S.air.alt + v[2] * .1 } }, K, p, own), gain = run_ + (z1.best - z.best) * FT / .1 * on, t = left > 0 && on > 0 ? gain > .05 * run_ ? left / gain : null : left / run_ * on;
    return { ...base, ...z, d, t, fall: flightTime(S, K, p), inZone: d >= z.min && d <= z.max && abs(r.az) < 60 };
  }
  /* it leaves as impact() has it, tube and all, from where you will be in t seconds */
  const L = leaves(S, K, bore), go = goesOn(S, w), gone = t => { const f = falls(S, K, L.p.map((x, i) => x + v[i] * t), L.v, { flat: p.u }), q = f && t + f.t; return f ? { left: ((p.n + go[0] * q - f.p[0]) * v[0] + (p.e + go[1] * q - f.p[1]) * v[1]) / run_ - gap * (rows - 1) / 2, fall: f.t } : null; };
  let t = 0, a = gone(0); const now = a && abs(a.left), soon = a && a.fall; if (!a) return { ...base, t: null, fall: 0, inZone: false };
  for (let i = 0; i < 4 && abs(a.left) > .5; i++) { const b = gone(t + .1), k = b ? (b.left - a.left) / .1 : -run_; t += clamp(-a.left / (k < -20 ? k : -run_), -40, 400); const c = gone(t); if (!c) break; a = c; }
  /* what it can steer out if it goes now; and a rocket does not see round a corner */
  const can = K.pull ? K.how === 'rocket' ? min(.22 * K.pull * soon * soon, .15 * r.x) : .35 * K.pull * soon * soon : 150, q = max(0, t) + a.fall, to = go[0] || go[1] ? range(S, { n: p.n + go[0] * q, e: p.e + go[1] * q, u: p.u }) : r;
  return { ...base, steer: to.az, off: to.right, ahead: to.along - r.along, t, fall: a.fall, inZone: now < can && abs(to.right) < can };
}
/* how fast the place it hits walks over the ground as you fly on, ft/s */
function walk(S, K) {
  const v = velocity(S), p = eye(S), a = falls(S, K, p, v), b = a && falls(S, K, p.map((x, i) => x + v[i] * .1), v);
  return a && b ? max(20, ((b.p[0] - a.p[0]) * v[0] + (b.p[1] - a.p[1]) * v[1]) / hypot(v[0], v[1]) / .1) : 400;
}

/* ---------------- letting go ----------------
   drop(S, { kind, n, gap, every, guide, aim, at, side, pair, fuze, arm, code, zone, bore, wait, memory, name })
     n, gap ft on the ground between them, or `every` s; pair: two at a time, so many feet apart; side: -1 or 1, the wing it leaves (0 the belly)
              what goes to a place (GPS) has a place of its own for each of them: the first one short of the aim and the last one beyond it, with `pair` one on each side
     aim      an id or a place; left out: the mark, or what S.strike.at names. guide: else that of its kind; 'none' for one that is to fall as it is
     fuze     'safe': it hits and does not go off. code: of a laser bomb. locked: false for a seeker that has nothing
     own      what is other for this one than KINDS has it: { open, wide, pow, … }; straight: so many seconds a missile goes on ahead before it turns to him, for one shot far to the side or from a steep climb; tube: it comes out of a tube, and is fast at once: rockets that find their way
     memory   an anti-radar missile that flies on to where the radar was. at: { x, y } the mark on the glass a beam rider follows
     wait     seconds from now, to the very moment: what release() uses
   It falls by the same sums as impact(). S.strike.last says what came of it. Returns the number its result will have (S.strike.last.stick). */
export function drop(S, o) {
  const T = S.strike, K = kindOf(o.kind), id = ++T.count, n = o.n || 1, w = o.gap ? walk(S, K) : 0;
  const run_ = o.gap && hypot(velocity(S)[0], velocity(S)[1]), every = o.gap ? o.gap / max(run_ * .25, w) : o.every ?? .12;
  T.sticks[id] = { left: n, kind: o.kind, hit: null, hurt: null, miss: null, cause: '', walk: 0, to: null };
  if (T.run) T.run.fired = true;
  const q = { ...o, stick: id, fuze: o.fuze || 'armed' }; delete q.n; delete q.gap; delete q.wait;
  const rows = o.pair ? ceil(n / 2) : n, places = (o.guide || K.guide) === 'gps' && n > 1;
  for (let i = 0; i < n; i++) {
    const at = (o.wait || 0) + (o.pair ? floor(i / 2) : i) * every, one = { ...q, no: i, side: o.pair ? (i & 1 ? 1 : -1) : o.side ?? (n > 1 ? (i & 1 ? 1 : -1) : 1), ...(places ? { apart: [((o.pair ? floor(i / 2) : i) - (rows - 1) / 2) * (o.gap || 0), o.pair ? (i & 1 ? .5 : -.5) * o.pair : 0] } : {}) };
    if (at <= 0) lets(S, one, 0); else T.queue.push({ in: at, o: one });
  }
  return id;
}
/* the moment it goes. back: seconds ago, for one whose moment was in the middle of a frame */
function lets(S, o, back, from, turned) {
  const T = S.strike, K = { ...kindOf(o.kind), ...(o.own || {}) }, q = leaves(S, K, o.bore), stick = T.sticks[o.stick], p = from || q.p; let v = turned ? q.v.map((x, i) => x + turned[i]) : q.v;      // `turned`: how else you went at that moment
  if (o.arm !== undefined) K.arm = o.arm;
  if (o.pair) { const h = S.air.hdg * RAD, d = o.side * (o.apart ? min(30, o.pair) : o.pair) / 2; p[0] -= d * sin(h); p[1] += d * cos(h); }
  if (K.how === 'missile' || K.how === 'rocket') { const A = axes(S.air.hdg, S.air.pitch, S.air.bank), d = (o.side ?? 1) * 11; for (let i = 0; i < 3; i++) p[i] += A.r[i] * d - A.u[i] * 6; }      // from under the wing
  if (K.spread && K.how === 'rocket') { const l = hypot(...v), j = T.seed * 31 + o.stick * 7 + o.no; v = v.map((x, i) => x + (noise(j * 3 + i) - .5) * 2 * l * K.spread / 1000); }
  const guide = o.guide === 'none' || o.guide === null ? null : o.guide || K.guide || null;
  const s = { kind: o.kind, t: 0, p, v, stick: o.stick, side: o.side ?? 1, no: o.no || 0, fuze: o.fuze, arm: K.arm, ...(o.own ? { own: o.own } : {}), guide, trail: K.smoke ? [] : null, open: null, over: null, from: p.slice(), way: S.air.hdg + (T.me.drift || 0) };
  const to = o.aim ?? (guide ? T.mark : null) ?? T.at, name = typeof to === 'string' ? to : to && (to.type ? to.id : to.id || T.at);
  s.to = name || nearest(S, p, v); stick.to ??= s.to; stick.walk ||= walk(S, K); const him = find(S, stick.to); stick.was ??= him && { n: him.n, e: him.e };
  const f = falls(S, K, p, v);
  if (!guide) s.end = f && { t: f.t, p: f.p, v: f.v, open: f.open };
  else {
    let goal = to && placeOf(S, to); if (goal && o.apart) { const h = atan2(v[1], v[0]), [a, b] = o.apart, n = goal.n + a * cos(h) - b * sin(h), e = goal.e + a * sin(h) + b * cos(h); goal = { n, e, u: groundAt(S, n, e) }; }
    const held = o.locked !== false && !!goal;
    Object.assign(s, { code: o.code ?? T.laser.code, memory: !!o.memory, at: o.at || null, lit: 0, dark: 0, gap: {}, blind: 0, lack: '', acc: 0, aim: guide === 'laser' || guide === 'beam' ? null : !held ? null : guide === 'gps' || guide === 'tv' ? { n: goal.n, e: goal.e, u: goal.u } : name || goal, last: null, wild: K.wild || 0 });
    if (guide === 'antiradar' && !(find(S, name) || {}).radiates) { s.aim = null; s.mute = true; }
    if (K.how === 'missile' || K.how === 'glide') {
      const g = goal || under(S, 0, 0) || { n: p[0], e: p[1], u: T.floor }, z = zone(S, K, g, o.zone), d = hypot(g.n - p[0], g.e - p[1]) / FT;
      s.flat = v[2] / max(1, hypot(v[0], v[1])); s.T = flightTime(S, K, g); if (K.lases) s.top = 1.25 * max(620, hypot(...v)); s.reach = d > z.max ? 'far' : d < z.min ? 'near' : abs(range(S, g).az) > (z.side ?? 60) ? 'side' : '';
    }
  }
  T.falling.push(s); if (back > 0) moves(S, s, back);
}
function nearest(S, p, v) {
  const h = atan2(v[1], v[0]); let best = null, d = 4 * FT;
  for (const o of S.strike.things) { const n = o.n - p[0], e = o.e - p[1], a = n * cos(h) + e * sin(h), x = abs(e * cos(h) - n * sin(h)) + (a < 0 ? 9e9 : 0); if (o.gone === null && x < d) { d = x; best = o.id; } }
  return best;
}
/* While the button is held: lets go by itself at the right moment. Gives what solve() gives, and `went`, the number of the stick, once it has gone.
   gives: seconds the button has to be held, for what is told its target only then and finds its own way there (GPS). It goes at the best of its zone, as the cue of the HUD has it, or, held later than that, as soon as
   those seconds are over, for as long as he is no nearer than its zone begins */
export function release(S, dt, held, o) {
  const T = S.strike, w = dt * T.pace, q = solve(S, o.kind, o.aim || T.mark || T.at, o); if (!q) return null;
  let t = q.t;
  if (T.run && T.run.leg === 'loft') {                                       // in a pull-up the place it would hit runs away faster than on a straight line: by what it did in the last frame
    const f = impact(S, o.kind, { flat: placeOf(S, o.aim || T.mark || T.at).u }), left = f ? q.x + (q.ahead || 0) - f.x : 1e9, was = T.run.left; T.run.left = left; t = left <= 0 ? 0 : was > left ? left / (was - left) * w : 1e9;
  }
  if (T.run && ['up', 'back', 'away'].includes(T.run.leg)) return q;             // the run is over: on the way up nothing is let go at him any more, however long the button is held
  if (o.gives !== undefined) { T.given = held ? (T.given || 0) + dt : 0; if (held && T.given >= o.gives && t !== null && t <= w && q.d >= q.min && abs(q.steer) < 60) { T.given = 0; q.went = drop(S, { ...o, wait: max(0, t) }); } return q; }
  if (held && t !== null && t <= w && t > -1) q.went = drop(S, { ...o, wait: max(0, t) });
  return q;
}
/* the picture weapon's aim point is moved over the ground, as seen from the weapon: x right, y up, -1 to 1 */
export function steer(S, x, y, dt, id) {
  const s = S.strike.falling.filter(q => q.guide === 'tv' && q.over === null && (!id || q.stick === id)).pop(); if (!s || !s.aim) return null;
  const d = [s.aim.n - s.p[0], s.aim.e - s.p[1]], l = hypot(...d) || 1, k = dt * S.strike.pace * clamp(hypot(l, s.p[2] - s.aim.u) * .06, 12, 900), u = [d[0] / l, d[1] / l], slope = clamp(l / max(50, s.p[2] - s.aim.u), 1, 6);
  s.aim.n += (u[0] * y * slope - u[1] * x) * k; s.aim.e += (u[1] * y * slope + u[0] * x) * k; s.aim.u = groundAt(S, s.aim.n, s.aim.e); return s;
}

/* ---------------- on its way ---------------- */
export function laserSpot(S) { const L = S.strike.laser; return L.on ? placeOf(S, L.at || S.strike.mark) : null; }
/* a bomb only falls: a spot that is miles away from the one it is meant for, and many times as far off as it still flies, is out of its sight. ft, over the ground.
   One that glides, and goes to a place without the laser: a spot it cannot glide to any more is left alone, and it goes on to its place */
const AWAY = 6000, SIGHT = 3, BESIDE = 1000, SPARE = 1.3;
const beyond = (s, K, q) => { const u = max(0, s.p[2] - q.u); return hypot(q.n - s.p[0], q.e - s.p[1]) > 300 + SPARE * (hypot(s.v[0], s.v[1]) * fallTime(u, s.v[2]) + K.glide * u); };
const farOff = (S, s, q) => {
  const o = find(S, s.to), K = kindOf(s.kind), way = (a, b) => hypot(q.n - a, q.e - b); if (K.lases && o) return way(o.n, o.e) > BESIDE && beyond(s, K, q);
  return K.how === 'stone' && !!o && way(o.n, o.e) > AWAY && way(s.p[0], s.p[1]) > AWAY + SIGHT * hypot(s.v[0], s.v[1]) * fallTime(max(0, s.p[2] - q.u), s.v[2]);
};
/* `lack`: why a laser weapon sees no spot. off: the laser is; code: it is another one; wide: it shines miles away; hid: a hill; past: the spot is beside or behind it, it cannot see round */
function spotFor(S, s) {
  const L = S.strike.laser, q = laserSpot(S), no = why => { s.lack = why; return null; }; if (!q) return no('off'); if (L.code !== s.code) return no('code'); if (farOff(S, s, q)) return no('wide');
  const to = [q.n, q.e, q.u + 5]; if (dot(unit([q.n - s.p[0], q.e - s.p[1], q.u - s.p[2]]), unit(s.v)) <= .35) return no('past');
  return clear(S, s.p, to) && (L.by === 'man' || clear(S, eye(S), to)) ? q : no('hid');
}
/* `stray`: seconds in which the spot it went for was not on him, whoever moved it */
const ASIDE = 25;
function onto(S, s, q) { const o = q && find(S, s.to); if (o && offFrom(o, q.n, q.e) > ASIDE) s.stray = (s.stray || 0) + H; return q; }
function goalOf(S, s) {
  if (s.guide === 'laser') return onto(S, s, spotFor(S, s));
  if (s.guide === 'beam') { const x = s.at ? s.at.x : 0, y = s.at ? s.at.y : 0, g = under(S, x, y); return through(S, eye(S), lookAlong(S, x, y), g ? g.slant : 40 * FT) || g; }      // to the first thing it meets: a beam that ended only at the water behind a ship would carry the missile over her
  if (!s.aim) return null;
  if (s.guide === 'gps' && KINDS[s.kind].lases) { const q = onto(S, s, spotFor(S, s)); if (q) { s.spot = (s.spot || 0) + H; s.lack = ''; return q; } }
  if (s.guide === 'antiradar') { const o = find(S, s.aim); if (o && !o.radiates && !s.memory && o.gone === null) { s.lack = 'quiet'; return null; } }
  return placeOf(S, s.aim);
}
function moves(S, s, h) {
  const T = S.strike, K = { ...kindOf(s.kind), ...(s.own || {}) };                // what its owner has set other than its kind has it: the height it opens at, how wide it lies
  if (s.over !== null) { s.over += h; return; }
  if (s.trail && (!s.trail.length || s.t - s.trail.at(-1)[3] > .12)) { s.trail.push([...s.p, s.t]); if (s.trail.length > 90) s.trail.splice(1, 1); }
  if (!s.guide) {                                                            // what nobody steers: where it ends was known when it left
    if (!s.end) { s.t += h; if (s.t > 60) ends(S, s, null); return; }
    if (s.t + h >= s.end.t) { s.t = s.end.t; s.p = s.end.p.slice(); s.v = s.end.v.slice(); return ends(S, s, K); }
    for (let left = h; left > 1e-9;) { const d = min(H, left), open = s.end.open !== null && s.t >= s.end.open; step({ ...K, how: open ? 'stone' : K.how === 'glide' ? 'stone' : K.how, late: open ? 0 : K.how === 'drag' ? K.late : 1e9 }, s, d); left -= d; if (open) s.open = s.t - s.end.open; }
    return;
  }
  s.acc += h;
  while (s.acc >= H && s.over === null) { s.acc -= H; guided(S, s, K, H); }
  void T;
}
/* On the beam, and not only at the end of it: what it is beside the line from your eye to `g` it takes out in a quarter of a second, and it goes with that line as you go on or turn. Along it, so fast that it is there in T seconds */
function along(S, s, g, T) {
  const m = eye(S), d = [g.n - m[0], g.e - m[1], g.u - m[2]], l = hypot(...d) || 1, u = d.map(x => x / l), q = s.p.map((x, i) => x - m[i]), on = dot(q, u), rate = s.turn && s.turn.t < s.t ? u.map((x, i) => (x - s.turn.u[i]) / (s.t - s.turn.t)) : [0, 0, 0], v = velocity(S), go = dot(v, u);
  s.turn = { u, t: s.t };
  const side = i => v[i] - go * u[i] + clamp(rate[i], -.2, .2) * on;                    // how the place on the line beside it moves
  return s.v.map((x, i) => (u[i] * (l - on) / T + side(i) - 4 * (q[i] - on * u[i]) - x) * 8);
}
function guided(S, s, K, h) {
  let g = goalOf(S, s); const was = s.p, bombs = K.how === 'stone' || K.how === 'rocket' || K.how === 'drag';
  if (g) { s.lit += h; s.dark = 0; s.gap = {}; s.last = { n: g.n, e: g.e, u: g.u }; }
  else { s.dark += h; if (s.lack) { s.gap[s.lack] = (s.gap[s.lack] || 0) + h; if (s.lack !== 'past') s.blind += h; } }      // gap: how long, for each of the reasons, since it last saw the spot; blind: in all
  if (s.reach === 'far' && s.t > s.T * .55 || s.reach === 'near' || s.reach === 'side') g = null;      // out of breath on the way, or no room to turn
  if (bombs) {
    let a = null; const down = !g && s.last ? s.last.u : g ? g.u : groundAt(S, s.p[0], s.p[1]);
    if (g && s.t > .8) { const go = s.guide === 'laser' ? goesOn(S, S.strike.laser.at || S.strike.mark) : [0, 0, 0], f = K.how === 'stone' ? (t => ({ t, p: [s.p[0] + s.v[0] * t, s.p[1] + s.v[1] * t] }))(fallTime(max(0, s.p[2] - down), s.v[2])) : falls(S, { ...K, burn: K.burn - s.t, late: (K.late || 0) - s.t }, s.p, s.v, { flat: down }) || { t: 9, p: s.p };
      const T = max(.25, f.t), n = 3 * (g.n + go[0] * T - f.p[0]) / T / T, e = 3 * (g.e + go[1] * T - f.p[1]) / T / T, l = hypot(n, e), k = l > K.pull ? K.pull / l : 1; a = [n * k, e * k, 0]; }
    else if (s.wild && (s.lit ? s.dark > 1 : s.t < 12)) { const l = hypot(s.v[0], s.v[1]) || 1, q = s.wild * 2 / 144; a = [-s.v[0] / l * q, -s.v[1] / l * q, 0]; }      // with no spot to go to, or none any more, it wanders off and falls short
    step(K, s, h, a);
  } else {
    if (g && s.stray && s.top && beyond(s, K, g)) g = null;                                        // taken too far off on the way to get there any more
    if (g && s.top) s.T = max(s.T, s.t + hypot(g.n - s.p[0], g.e - s.p[1], g.u - s.p[2]) / s.top);      // sent elsewhere on the way it takes longer: it has no engine to be there in the same time
    const T = s.T - s.t;
    if (g && T > h * 1.5) {
      const d = [g.n - s.p[0], g.e - s.p[1], g.u - s.p[2]]; let a;
      if (K.how === 'glide') { const l = hypot(d[0], d[1]) || 1, V = 640, I = K.into, e = I ? polar(V, I.way, -I.down) : [d[0] / l * V * .55, d[1] / l * V * .55, -V * .83]; a = d.map((x, i) => 6 * (x - s.v[i] * T) / T / T - 2 * (e[i] - s.v[i]) / T); }
      else if (s.t < .45 && !K.tube) a = [0, 0, -G];                                      // off the rail or the rack, and then the motor: soon it is as fast as it has to be, and straight at him, so that it is seen over the nose
      else if (s.guide === 'beam') a = along(S, s, g, T);
      else if (s.t < (K.straight || 0)) { const l = hypot(...s.v); a = s.v.map(x => x / l * 300); }      // on ahead of you with the motor burning, and only then round to him
      else { const c = clamp((T / s.T - .35) / .4, 0, 1), up = max(0, s.flat * hypot(d[0], d[1]) - d[2]) * .8 * c * c * (3 - 2 * c); a = [d[0], d[1], d[2] + up].map((x, i) => (x / T - s.v[i]) * max(1.8, 2.5 / T)); }      // first the way you went when it left, and only half way down on to him: straight at him it would be under the nose all the time
      if (K.skim && T > 5) { const u = s.p[2] - groundAt(S, s.p[0], s.p[1]) - K.skim; a[2] = clamp(-.06 * u - .5 * s.v[2], -45, 90); }
      const l = hypot(...a), top = K.tube || s.guide === 'beam' ? 1500 : 420; if (l > top) a = a.map(x => x * top / l);
      s.p = s.p.map((x, i) => x + (s.v[i] + a[i] * h / 2) * h); s.v = s.v.map((x, i) => x + a[i] * h); s.t += h;
      if (K.open && s.open === null && s.p[2] - groundAt(S, s.p[0], s.p[1]) < K.open && T < 6) s.open = 0;
    } else if (g && hypot(g.n - s.p[0], g.e - s.p[1], g.u - s.p[2]) < 260) { s.p = [g.n, g.e, g.u]; s.t += h; return ends(S, s, K); }
    else step({ ...K, how: 'stone', late: 1e9 }, s, h);
    if (s.open !== null) s.open += h;
  }
  const u = groundAt(S, s.p[0], s.p[1]);
  if (s.p[2] <= u) { const k = clamp((was[2] - u) / max(1e-6, was[2] - s.p[2]), 0, 1); s.p = was.map((x, i) => x + (s.p[i] - x) * k); s.p[2] = u; return ends(S, s, K); }
  if (s.t > 900) ends(S, s, null);
}

/* ---------------- it hits ---------------- */
/* how far a place is from the edge of a thing: 0 on it. With `v`, the way it came: what goes through him on its way to the ground hits him too */
export function offFrom(o, n, e, v = null) {
  const [l, w, h] = sizeOf(o), c = cos(o.hdg * RAD), s = sin(o.hdg * RAD), vh = v ? hypot(v[0], v[1]) : 0, back = v && v[2] < -1 ? min(160, h * vh / -v[2]) : 0; let best = 1e9;
  for (let i = 0; i < (back ? 4 : 1); i++) { const k = back * i / 3, a = n - o.n - (vh ? v[0] / vh * k : 0), b = e - o.e - (vh ? v[1] / vh * k : 0), x = a * c + b * s, y = b * c - a * s; best = min(best, hypot(max(0, abs(x) - l / 2), max(0, abs(y) - w / 2))); }
  return best;
}
function harms(S, K, n, e, v, much) {
  let first = null, killed = null;
  for (const o of S.strike.things) {
    if (o.gone !== null || o.type === 'field') continue;
    const d = offFrom(o, n, e, v); if (d >= K.kill) continue;
    o.hurt += K.pow * much / (o.hard ?? HARD[o.type] ?? 1) * (d <= 0 ? 2.5 : 1 - d / K.kill); if (o.hurt > .35) o.smoke = true;
    if (first === null || d <= 0) first = o.id;
    if (o.hurt >= 1) { gone(o); killed = killed === S.strike.at ? killed : o.id; }
  }
  return { first, killed };
}
const gone = o => { o.gone = 0; o.hurt = 1; o.smoke = o.hot = true; o.radiates = false; };
/* for a jet that knows better: he is hit */
export const destroy = (S, id) => { const o = find(S, id); if (o && o.gone === null) gone(o); };
function burst(S, n, e, kind, size, hit, dud) {
  const T = S.strike, L = T.bursts; L.push({ n, e, u: groundAt(S, n, e), t: 0, kind, size, hit, dud: !!dud, water: T.land === 'sea' && !hit });
  if (L.length > 160) { const i = L.findIndex(b => b.size === 'round'); L.splice(max(0, i), 1); }
}
const missOf = (S, id, n, e, way) => { const o = find(S, id); if (!o) return null; const a = n - o.n, b = e - o.e, h = way * RAD; return { long: a * cos(h) + b * sin(h), right: b * cos(h) - a * sin(h) }; };
function ends(S, s, K) {
  const T = S.strike, G_ = T.sticks[s.stick], o = find(S, s.to), burnt = !!o && o.gone !== null; s.over = 0; s.acc = 0;
  if (!K) { if (G_) { G_.cause ||= 'It is gone: it did not come down near him.'; done(S, s.stick); } return; }
  let dud = s.fuze === 'safe' ? 'Dud: the fuse is on SAFE.' : K.open && (s.guide ? s.open === null : !s.end || s.end.open === null) ? 'Dud: let go too low, it had no time to open.' : s.t < s.arm ? 'Dud: let go too low for the fuse.' : '', r = { first: null, killed: null };
  if (dud) burst(S, s.p[0], s.p[1], s.kind, 'round', null, true);
  else if (K.open) for (let i = 0; i < K.bits; i++) { const a = noise(T.seed + s.stick * 97 + i * 3 + s.no * 41) * 2 * Math.PI, d = sqrt((i + .5) / K.bits) * K.wide, n = s.p[0] + cos(a) * d, e = s.p[1] + sin(a) * d; burst(S, n, e, s.kind, 'bomblet', null); }
  if (!dud) { r = harms(S, K.open ? { ...K, kill: K.wide * 1.25 } : K, s.p[0], s.p[1], K.how === 'missile' && s.last ? null : s.v, 1); if (!K.open) burst(S, s.p[0], s.p[1], s.kind, K.size, r.first); }
  if (!G_) return;
  const m = missOf(S, G_.to, s.p[0], s.p[1], s.way);
  if (m && G_.was) m.from = hypot(s.p[0] - G_.was.n, s.p[1] - G_.was.e);
  if (m && (!G_.miss || hypot(m.long, m.right) < hypot(G_.miss.long, G_.miss.right))) G_.miss = m;
  if (r.killed && G_.hit !== G_.to) G_.hit = r.killed; if (r.first) G_.hurt ??= r.first;
  if (dud) G_.cause ||= dud; else if (s.guide && (!r.killed || r.killed !== G_.to)) { if (!burnt || !m || offFrom(o, s.p[0], s.p[1], s.v) > K.kill) G_.cause ||= blame(S, s, K, o, m, G_.was); }      // one that comes down on a burning wreck has done nothing wrong
  G_.end = s.p.slice(); done(S, s.stick);
}
const secs = t => { const v = round(t * 10) / 10; return v >= 3 ? `${round(v)} seconds` : `${v} s`; };
const far = (S, ft) => S.strike.metric ? `${round(ft * .3048 / 5) * 5} m` : `${round(ft / 10) * 10} ft`;
/* it came down where he was when it left, and he had gone on */
function movedOn(S, o, m, was) {
  const d = o && was ? hypot(o.n - was.n, o.e - was.e) : 0; return m && d > 25 && m.from < .5 * hypot(m.long, m.right) ? `The ${nameOf(o)} moved on: ${far(S, d)} while it fell.` : '';
}
const strayed = (s, him, what) => `The laser was off the ${him} for ${secs(s.stray)}, and the ${what} followed it.`;
/* why a guided one did not get there */
function blame(S, s, K, o, m, was) {
  const L = S.strike.laser, him = nameOf(o), what = (KINDS[s.kind] || K).how === 'rocket' ? 'rocket' : K.how === 'missile' ? 'missile' : 'bomb';
  if (s.reach === 'far') return 'It fell short: you let go from too far out.';
  if (s.reach === 'near') return 'It could not get down to him: you let go from too close.';
  if (s.reach === 'side') return 'It could not turn that far: he was too far off to the side.';
  if (s.guide === 'laser') {
    const never = s.dark >= s.t - .1, long = Object.keys(s.gap).sort((a, b) => s.gap[b] - s.gap[a])[0], end = secs(s.gap[long] || 0);
    /* with the laser off nearly all the time as it should be, and then on with something wrong about it: that is what was wrong, however short it was */
    const why = !never || long === 'past' ? long : s.gap.code && L.code !== s.code ? 'code' : s.gap.wide ? 'wide' : s.gap.hid ? 'hid' : long;
    if (never && why === 'code') return `It never saw the laser: the ${what} looks for code ${s.code}, and the laser is on ${L.code}.`;
    if (why === 'wide' && s.dark > .5) return `The laser was not on the ${him}: it shone miles away from him.`;
    if (never && why === 'off') return 'It never saw the laser: the laser was off all the time.';
    if (never && why === 'hid') return 'It never saw the laser: something was in the way.';
    if (s.dark > .5 && why === 'off') return `It lost the laser: it was off for the last ${end}.`;
    if (s.dark > 1 && why === 'code') return `It lost the laser: for the last ${end} it was on code ${L.code}, and the ${what} looks for ${s.code}.`;
    if (s.dark > .5 && why === 'hid') return `It lost the laser: something was in the way for the last ${end}.`;
    const q = s.last, d = q && o ? offFrom(o, q.n, q.e) : 0; if (d > ASIDE) return `It went to the spot, but the spot was ${far(S, d)} from the ${him}.`; if (s.stray > 1) return strayed(s, him, what);
    if (s.blind > 1 && s.lit < 10) return `It saw the laser too late: only for the last ${secs(s.lit)}.`;
    /* it saw the spot as long as it could, and there was too much left to steer */
    const on = movedOn(S, o, m, was); if (on) return on;
    if (!m || abs(m.right) >= abs(m.long)) return `The ${what} could not turn that far: you let go too far off the line.`;
    return `${far(S, abs(m.long))} ${m.long < 0 ? 'short' : 'long'}: you let go too ${m.long < 0 ? 'early' : 'late'} for the ${what} to steer that out.`;
  }
  if (s.guide === 'antiradar') return s.mute ? 'It heard nothing: that radar was not on the air when you let go.' : s.blind > .5 ? 'It lost him: the radar went off the air.' : 'It could not turn on to him any more: your nose was too far off him when you let go.';
  if (!s.aim && s.guide !== 'beam') return s.guide === 'gps' ? 'It had no place to go to: nothing was designated.' : 'It had no lock when it left.';
  const q = s.last, d = q && o ? offFrom(o, q.n, q.e) : 0;
  /* one that would have followed the laser: how that was */
  const dark = !KINDS[s.kind]?.lases ? '' : s.lack === 'code' ? s.spot ? ` It lost the laser: that was on code ${L.code} at the end, and the ${what} looks for ${s.code}.` : ` It looks for code ${s.code}, and the laser was on ${L.code}.` : s.lack === 'wide' ? ` The laser was not on him: it shone miles away.` : s.lack === 'off' ? s.spot ? ' The laser went off too early.' : ' There was no laser on him.' : '', on = s.guide === 'gps' && movedOn(S, o, m, was);
  /* down much further from him than the place it was sent to last: it never got there, and that is no figure for anybody */
  const short = !!m && hypot(m.long, m.right) > 2 * d + 500;
  if (d > ASIDE && !short) return s.guide === 'gps' ? on && on + dark || `It went where it was sent, but that was ${far(S, d)} from the ${him}.` : s.guide === 'beam' || s.guide === 'tv' ? `It went where you pointed it, ${d > 2 * FT ? 'and that was nowhere near' : 'but that was ' + far(S, d) + ' from'} the ${him}.` : 'It went for something else.';
  if (s.stray > 1) return strayed(s, him, what);
  /* nowhere near him: then it did not hit him at all */
  if (m && o && offFrom(o, s.p[0], s.p[1], s.v) > K.kill) { const long = abs(m.long) >= abs(m.right); return `It came down ${far(S, abs(long ? m.long : m.right))} ${long ? m.long < 0 ? 'short of' : 'beyond' : `to the ${m.right < 0 ? 'left' : 'right'} of`} the ${him}.`; }
  return `It hit, but that was not enough for the ${him}.`;
}
function done(S, id) { const T = S.strike, g = T.sticks[id]; if (--g.left > 0) return; delete T.sticks[id]; result(S, g, id); }
function result(S, g, stick = 0) {
  const T = S.strike, K = KINDS[g.kind], o = find(S, g.to), him = nameOf(o), m = g.miss, hit = !!g.hit && (g.any || g.hit === g.to || !o), other = g.hit && nameOf(find(S, g.hit)), but = g.but && (g.but.words ? m && hypot(m.long, m.right) < g.but.near ? g.but.words : '' : g.but), on = K.how !== 'round' && !g.hurt && movedOn(S, o, m, g.was); let why;
  if (hit) why = `Hit: the ${nameOf(find(S, g.hit))} is burning.`;
  else if (o && o.gone > 0 && !g.cause) why = `The ${him} is burning already.`;
  else if (g.hit) why = other === him ? `You hit another ${him}, not the one that was meant.` : `You hit the ${other}, not the ${him}.`;
  else if (but) why = but;
  else if (g.cause) why = g.cause;
  else if (!m) why = 'It hit nothing but the ground.';
  else if (on) why = on;
  else {
    const l = abs(m.long), r = abs(m.right), side = `${far(S, r)} to the ${m.right > 0 ? 'right' : 'left'}`, end = `${far(S, l)} ${m.long < 0 ? 'short' : 'long'}`;
    if (g.hurt === g.to && o && o.hurt > 0) why = K.how === 'round' ? g.far > K.far * FT ? `You fired from too far: only a few hit the ${him}.` : `You hit the ${him}, but not enough of them did.` : `Close: ${l >= r ? end : side}. The ${him} is damaged.`;
    else if (K.how === 'round') why = g.far > K.far * FT ? 'You fired from too far: they scatter.' : r > l ? `The rounds went ${side}.` : `The rounds fell ${end}.`;
    else if (K.how === 'rocket') why = r > l ? `The rockets went ${side}.` : `The rockets fell ${end}.`;
    else if (l >= r) why = `${end}: you let go ${max(.1, round(l / g.walk * 10) / 10)} s ${m.long < 0 ? 'early' : 'late'}.`;
    else why = `${side}: your line was not over the ${him}.`;
  }
  T.last = { n: (T.last ? T.last.n : 0) + 1, hit, why, kind: g.kind, id: g.hit || g.to, stick, miss: m && { long: round(m.long), right: round(m.right) }, t: T.now };
  if (T.says.length < 6) T.says.push([why, hit ? 'good' : 'warn']);
}

/* ---------------- the gun ----------------
   strafe(S, dt, on, { kind, rate, at, rounds, spread, any, but }) instead of gunTick: `at` is { x, y } on the glass where the jet's own sight says the rounds go (its dot), and there they land. Left out: by the sums of the
   kind. It counts in S.fight.gun: on, fired, rate, hits. When the last round of a burst is down S.strike.last says how it was: of the one S.strike.at names when the burst begins.
     any   true: whichever of the things burns is a hit, and a miss is measured from the one the rounds came nearest to
     but   a sentence of the jet's own for this burst if it misses, when it knows better what was wrong: '' for none. { words, near }: only if the rounds came down that near, ft
   S.strike.salvo is the burst while it lasts: `t0` when it began (S.strike.now), and with `shut` true what is fired from then on may hit, but does not count for where the rounds went */
const mils = (i, s) => (noise(i) + noise(i + .37) + noise(i + .71) - 1.5) * s / 500;      // a hump, not a box
/* Where the rounds land is thrown for each by itself, also when a frame is long: with one throw for three of them a slow phone would hit or miss by luck */
const PAST = 3000;                                                            // ft
export function strafe(S, dt, on, { kind = 'm61', rate = 100, at = null, rounds = 9999, spread, any = false, but = '' } = {}) {
  const T = S.strike, w = dt * T.pace, F = S.fight.gun, K = kindOf(kind); F.rate = rate; F.on = !!on && F.fired < rounds; T.muzzle = clamp((T.muzzle || 0) + (F.on ? w / .25 : -w / .7), 0, 1);
  /* beyond that they are on their way for a quarter of a minute: nobody waits for those */
  const f = F.on || T.salvo ? (at ? under(S, at.x, at.y) : impact(S, K)) : null, here = f && f.slant < K.far * 2.2 * FT && { n: f.n, e: f.e, u: f.u, slant: f.slant };
  if (!F.on || !w) { if (T.salvo && !F.on && !T.rounds.length) { const g = T.salvo; T.salvo = null; if (g.k) { if (g.k > .001) { if (any) meant(S, g); else g.miss = { long: g.long / g.k, right: g.right / g.k }; } result(S, g); } } if (T.salvo && !F.on) T.salvo.from = null; return; }
  if (T.run) T.run.fired = true;
  const to = T.at || nearest(S, eye(S), velocity(S)), g = T.salvo || (T.salvo = { kind, to, any, but, hit: null, hurt: null, cause: '', k: 0, long: 0, right: 0, n: 0, e: 0, t0: T.now, way: S.air.hdg, far: find(S, to) ? range(S, to).slant : 0, from: null }), n = min(rounds - F.fired, rate * w), m = max(1, ceil(w / .04 - 1e-9), round(n)); F.fired += n;
  /* with the nose held up they come down miles behind him, and a quarter of a minute later: that is said at once, too, and without a figure */
  const past = here && find(S, to) && missOf(S, to, here.n, here.e, S.air.hdg).long > PAST;
  if (here && !past) {
    const was = g.from || here, A = -atan2(S.air.alt - here.u, f.x || 1), sig = spread ?? K.spread, V = K.vm + speedOf(S), h = S.air.hdg * RAD, flat = clamp(sin(atan2(rises(S, here.n, here.e, cos(h), sin(h)), 1) - A), .08, 1);
    for (let i = 0; i < m; i++) {
      const k = (i + 1) / m, r = was.slant + (here.slant - was.slant) * k, j = ++T.count, a = mils(j, sig) * r / flat, b = mils(j + .5, sig) * r;
      T.rounds.push({ in: (exp(K.k * r) - 1) / K.k / V - w * (1 - k), n: was.n + (here.n - was.n) * k + a * cos(h) - b * sin(h), e: was.e + (here.e - was.e) * k + a * sin(h) + b * cos(h), k: n / m, kind, r, way: S.air.hdg, down: A, ...(g.shut ? { out: true } : null) });
    }
  } else if (!g.k && !g.shut) { g.cause = !f ? 'Your rounds went over the horizon.' : !past && g.far > K.far * FT ? 'You fired from much too far: nothing gets there.' : `The rounds went far past the ${nameOf(find(S, g.to))}.`; g.k = 1e-6; }
  g.from = past ? null : here;
}
/* with `any`: the one that was hurt, or the nearest to where they landed */
function meant(S, g) {
  const n = g.n / g.k, e = g.e / g.k, off = o => offFrom(o, n, e) + (o.id === g.to ? 0 : 1), o = find(S, g.hit || g.hurt) || S.strike.things.filter(q => q.gone === null && q.type !== 'field').sort((a, b) => off(a) - off(b))[0] || find(S, g.to);
  if (o) { g.to = o.id; g.miss = missOf(S, o.id, n, e, g.way); }
}
function lands(S, q) {
  const T = S.strike, g = T.salvo, K = KINDS[q.kind], h = harms(S, K, q.n, q.e, [cos(q.way * RAD) * cos(q.down), sin(q.way * RAD) * cos(q.down), sin(q.down)], q.k);
  burst(S, q.n, q.e, q.kind, 'round', h.first); if (h.first && S.fight) S.fight.gun.hits += q.k;
  if (g && !q.out) { const m = missOf(S, g.to, q.n, q.e, q.way); if (m) { g.long += m.long * q.k; g.right += m.right * q.k; } g.n += q.n * q.k; g.e += q.e * q.k; g.k += q.k; g.cause = ''; }
  if (g && (h.first === g.to || g.any && h.first)) g.hurt = h.first; if (g && h.killed) g.hit = g.hit === g.to ? g.hit : h.killed;
}

/* ---------------- the trainer flies ----------------
   run(S, dt, plan, real) takes you over the ground and into the run, again and again until he is down: S.air and S.strike.me are its own from the first call, which puts you at the start.
   No step of such a drill has a `fly`. The plan is plain numbers, handed in anew each frame, so a drill may change them as it goes:
     at           the target, an id or a place; left out: S.strike.at. Name the next one when he burns, and you are flown round for a second pass
     what         what he is called when the run comes to nothing, for a plan that flies at a place beside him
     kind         what is let go. It says where the run leads: a bomb falls on him if it goes at the height `release`; the gun and rockets are held on him; with a missile you fly up to him, level
     aim          for a jet with a sight of its own: S => ({ x, y }), its mark on the glass, or a fixed one. The nose is moved until that is on him
     alt, ias     feet over him and knots on the way there (higher, steeper or on another line, if there is no room there to roll in, aim, let go and pull out over the hills: `up`, `steep`, `cannot` in S.strike.run); fast: knots in the dive, if they are others
     hdg          the way you go when you let go. Left out: from where you are at the first call to him
     dive         degrees, 0 for level; turn: how many you roll in through, more than nought to the right (only into a dive: level, you come in straight); dist: nm of straight and level before that; from: with no dive, nm from him where the aiming begins, or with a missile the pull-up
     release      feet over him. Left out, or too low to pull out from or for the fuse: as low as can be. low: feet over the ground that you never go below
     loft         degrees: no dive, a pull-up from level that lets a bomb go at that angle; with a missile you climb on at that angle until it has gone, and `hold` seconds after. pull: true, in a dive: pulls up now (dive toss). release() lets go in both
     veer         degrees you turn away once it has gone, to the right if more than nought: for what finds its own way
     side         how many degrees beside your nose he may come before the run is over, 70 if left out: more for a missile that turns round to him by itself
     hold         seconds straight on after it has gone, or 'hit': until it is there, for a laser that has to stay on him
     ready        false: a switch is wrong still. You circle in front of the place where you would roll in
     quit         in a dive: why nothing can come of this one any more, a sentence. It is said, and you are pulled up and start again; '' as long as something can
     slow         how fast the world runs while he aims, 1 as it is: .4 gives him two and a half times as long
     hand         degrees a second at full stick; 0: not to be flown by hand. nose: degrees it stands over your path. g: of the pull-out; climb: degrees it goes up to, 15 if left out
   S.strike.run: { leg, t, … }: 'level', 'wait' circling, 'roll', 'aim' the nose is the student's, 'hold' it has gone, 'loft', 'up', 'back' round for another pass, 'away' he is down. t: seconds of it.
   S.fight.chase is on in 'aim' and 'hold'. Nothing let go, too low, flown past, missed: it says so, and you are at the start again with the switches as they are.
   In the dive no hand can take you below `low`: it is pulled up for you as long as there is room. */
const PLAN = { alt: 5000, ias: 350, dive: 0, turn: 0, dist: 2, hand: NOSE, nose: 2, g: 4, climb: 15, hold: .8, side: 70, ready: true };
const ahead = h => [cos(h * RAD), sin(h * RAD)], knots = (ias, alt) => max(60, ias * (1 + max(0, alt) * 2e-5) * KT);
const quick = (v, bank) => min(12, 1.5 * G * tan(bank * RAD) / v / RAD);                 // degrees a second in a turn, half as fast again as it would be: as in core/flight.js
/* the pull-out, `t` seconds after it began: the g comes on in half a second. Degrees a second */
const pulls = (g, v, path, t) => (1 + (g - 1) * min(1, t * 2) - cos(path * RAD)) * G / v / RAD;
/* how much height it takes, ft, at g and v ft/s, from a path so many degrees down (that is below nought): for a HUD that says when to pull up, too */
export function sinks(g, v, path) { let u = 0; for (let t = 0; path < 0 && t < 30; t += .05) { u += v * sin(path * RAD) * .05; path += max(1, pulls(g, v, path, t)) * .05; } return -u; }
/* the least there would be under you, or under `from`, if the stick came back now, up to `top` degrees */
function spare(S, P, v, way, path, top = 30, from = eye(S)) {
  let [n, e, u] = from, least = 1e9; const [a, b] = ahead(way);
  for (let t = 0; t < 30; t += .1) { const x = v * cos(path * RAD) * .1; n += a * x; e += b * x; u += v * sin(path * RAD) * .1; least = min(least, u - groundAt(S, n, e)); if (path >= 0 && t > 2 && (!S.strike.hills.length || path >= top && t > 6)) break; path = min(top, path + max(1, pulls(P.g, v, path, t)) * .1); }
  return least;
}
const seat = w => typeof w === 'string' ? w : null;
const steersPath = K => K && (K.how === 'stone' || K.how === 'drag');                      // what falls: he flies a line, and lets go at the right place on it
/* how far before him a bomb has to go, feet, and how high over him, on a path so many degrees down */
function goesAt(P, K, v, path) {
  const down = v * sin(-path * RAD), arm = (K.arm || 0) + .5, high = max(P.release ?? 0, sinks(P.g, v, path) + P.low + 1.5 * down, down * arm + G / 2 * arm * arm), f = fallFrom(K, high, v, path); return { high, x: f ? f.x : 0 };
}
/* which way to him from here: { way, path }, degrees. null: nothing left to steer by, straight on */
function leads(S, P, K, p, v, path) {
  const m = eye(S), n = p.n - m[0], e = p.e - m[1], x = hypot(n, e), way = atan2(e, n) / RAD;
  if (!P.dive) return { way: x > v ? way : null, path: clamp((p.u + P.alt - m[2]) / (4 * v) / RAD, -8, 8) };
  if (!steersPath(K)) return { way: x > 300 ? way : null, path: atan2(p.u - m[2], max(1, x)) / RAD };
  let q = path < -3 ? path : -P.dive, at = null;
  for (let i = 0; i < 5; i++) { at = goesAt(P, K, v, q); q = clamp(atan2(p.u + at.high - m[2], max(1, x - at.x)) / RAD, -75, -2); }
  return x - at.x < 1.5 * v ? null : { way, path: q };
}
/* where the run begins: the line, the place `in` where the level part ends, and `from`, dist before that */
function plans(S, P, R, p) {
  const K = P.kind ? kindOf(P.kind) : null, high = p.u + P.alt, v = knots(P.fast ?? P.ias, high), way = R.line - P.turn, [a, b] = ahead(R.line), roll = []; let n = 0, e = 0, x, u = 0, go = 0;
  const long_ = plansTime(P);
  if (P.dive) {
    for (let i = 0; i < 40; i++) { const k = (i + .5) / 40, h = long_ / 40, d = polar(v, way + P.turn * k, -P.dive * k); n += d[0] * h; e += d[1] * h; u += d[2] * h; roll.push([n, e, u]); }
    const at = steersPath(K) ? goesAt(P, K, v, -P.dive) : { high: 0, x: 0 }; x = max(0, P.alt + u - at.high) / tan(P.dive * RAD) + at.x; go = at.high;
  } else if (P.loft && !(P.from && K && K.how === 'missile')) {
    let q = 0; x = 0; for (let t = 0; q < P.loft && t < 30; t += .02) { x += v * cos(q * RAD) * .02; u += v * sin(q * RAD) * .02; q += pulls(P.g, v, q, t) * .02; }
    const f = K && fallFrom(K, P.alt + u, v, q); x += f ? f.x : 0;
  } else x = P.from ? P.from * FT : K && K.how === 'missile' ? min(8, K.reach[0] + (K.reach[1] - K.reach[0]) * .6) * FT : K && K.how === 'glide' ? zone(S, K, p).max * .9 * FT : (K ? fallFrom(K, P.alt, v, 0)?.x || 0 : 0) + 2.5 * FT;
  const [c, d] = ahead(way), I = { n: p.n - a * x - n, e: p.e - b * x - e };
  return { way, high, secs: long_, in: I, from: { n: I.n - c * P.dist * FT, e: I.e - d * P.dist * FT }, v, u, go, x, end: [I.n + n, I.e + e], line: [a, b], roll };
}
/* Is there room for it like that? After the roll-in there have to be some seconds left to aim before it goes, and no hill may stand in the way of the roll-in, of the dive or of the pull-out */
function fits(S, P, R, p) {
  const K = P.kind ? kindOf(P.kind) : null, Q = plans(S, P, R, p), down = Q.v * sin(P.dive * RAD), sink = sinks(P.g, Q.v, -P.dive), deep = steersPath(K) ? Q.go : P.low + sink + down;
  if (P.alt + Q.u - deep <= 3 * down) return false; if (!S.strike.hills.length) return true;
  const free = (n, e, u, least) => u - groundAt(S, n, e) >= least, [c, d] = Q.line;
  for (const [n, e, u] of Q.roll) if (!free(Q.in.n + n, Q.in.e + e, Q.high + u, P.low + sinks(P.g, Q.v, atan2(u, hypot(n, e)) / RAD * 2))) return false;
  const fall = tan(P.dive * RAD), long = max(0, P.alt + Q.u - deep) / fall; for (let i = 0; i <= 12; i++) { const g = long * i / 12; if (!free(Q.end[0] + c * g, Q.end[1] + d * g, Q.high + Q.u - g * fall, P.low + sink)) return false; }
  /* and the pull-out from the bottom of it, over whatever stands behind him */
  return spare(S, P, Q.v, R.line, -P.dive, 30, [Q.end[0] + c * long, Q.end[1] + d * long, p.u + deep]) > P.low + .5 * down;
}
/* What has to be other than in the plan for that: { up: ft higher, steep: degrees steeper, side: degrees round him to another line, cannot }. A little higher if that will do. Else, with hills about, the
   cheapest of higher, steeper and another line together: from far above he would aim for minutes, and a hill close to the line is in the way from any height.
   cannot: nothing helps, in words for whoever makes the drill. It is flown as the plan has it, and nobody can finish it: tests/fight.mjs says so */
const LINES = [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120, 180];
function room(S, P, R, p) {
  const none = { up: 0, steep: 0, side: 0, cannot: '' }, key = [R.plan, R.base, ...[p.n, p.e, p.u].map(v => round(v / 300))].join(); if (!P.dive) return none; if (R.fit && R.fit.key === key) return R.fit;
  const has = (up, steep, side) => fits(S, { ...P, alt: P.alt + up, dive: P.dive + steep }, { ...R, line: R.base + side }, p), hills = S.strike.hills.length > 0; let best = null, cost = 1e9;
  for (let up = 0; up <= (hills ? 4000 : 20000) && !best; up += 250) if (has(up, 0, 0)) best = { ...none, up };
  if (!best) for (const side of LINES) for (let steep = 0; steep <= 25 && P.dive + steep <= max(60, P.dive); steep += 5) for (let up = 0; up <= 14000; up += 500) {
    const c = up + 200 * steep + (P.hdg === undefined ? 40 : 400) * abs(side); if (c >= cost) break; if (has(up, steep, side)) { cost = c; best = { up, steep, side, cannot: '' }; break; }
  }
  const K = P.kind ? kindOf(P.kind) : null, v = knots(P.fast ?? P.ias, p.u + P.alt), near = K && K.how === 'round' ? (P.low + sinks(P.g, v, -P.dive)) / sin(P.dive * RAD) : 0;
  best ||= { ...none, cannot: `a dive of ${P.dive} degrees at him from ${P.alt} ft: the hills are in the way from every side and every height` };
  if (near > (K ? K.far * .9 * FT : 0) && !best.cannot) best.cannot = `a dive of ${P.dive} degrees with the ${K.kind}: it has to be pulled up before the gun gets there`;
  return R.fit = { ...best, key };
}
/* Back to the start of the run, with the switches as they are. words: '' to say nothing */
export function again(S, words = 'You start the run again.', kind = 'warn') { const T = S.strike; T.run = { ...(T.run || {}), leg: 'start' }; if (words && T.says.length < 6) T.says.push([words, kind]); }

export function run(S, dt, plan = {}, real = dt) {
  const T = S.strike, M = T.me, a = S.air, F = S.fight, P = { ...PLAN, ...plan }, K = P.kind ? kindOf(P.kind) : null, to = P.at ?? T.at ?? T.mark, p = to && placeOf(S, to); if (!p) return null;
  P.low ??= min(500, P.alt * .6); if (!P.dive) P.turn = 0; p.u = find(S, seat(to))?.alt ?? groundAt(S, p.n, p.e);
  const R = T.run || (T.run = { leg: 'start' }), him = find(S, seat(to)), called = P.what || nameOf(him), st = F && F.stick, goes = (leg, o) => Object.assign(R, { leg, t: 0, veered: 0, ...o });
  R.base ??= P.hdg ?? (hypot(p.n - M.n, p.e - M.e) > 1000 ? range(S, p).brg : a.hdg); if (P.hdg !== undefined) R.base = P.hdg;
  const bank_ = () => a.bank * RAD, dir = { way: a.hdg + (M.drift || 0), path: pathOf(S) };
  /* worked out at the start of a run, and when the plan has changed */
  const plan_ = [P.kind, P.dive, P.turn, P.alt, P.ias, P.fast, P.release, P.low, P.hdg, seat(to)].join(); if (R.leg === 'start' || R.plan !== plan_) { R.plan = plan_; const q = room(S, P, R, p); Object.assign(R, { up: q.up, steep: q.steep, line: R.base + q.side, cannot: q.cannot }); } P.alt += R.up; P.dive += R.steep;
  /* one who drives: at where he will be when it gets there. What falls keeps pace with you over the ground, so that is when you would */
  const go = goesOn(S, seat(to)); if (go[0] || go[1]) { const x = hypot(p.n - M.n, p.e - M.e), v = velocity(S), t = steersPath(K) ? min(90, x / max(60, hypot(v[0], v[1]))) : K && (K.how === 'round' || K.how === 'rocket') ? min(6, x / ((K.vm || 1500) * .8)) : 0; p.n += go[0] * t; p.e += go[1] * t; }
  if (R.leg === 'start') {                                                     // you are put there: nothing of the last run is left in how you go
    const Q = plans(S, P, R, p); M.n = Q.from.n; M.e = Q.from.e; a.alt = max(Q.high, groundAt(S, M.n, M.e) + P.low); a.ias = P.ias; a.bank = 0; a.g = 1; dir.way = Q.way; dir.path = 0;
    goes('level', { fired: false, why: '', had: T.last ? T.last.n : 0, part: 0 }); if (st) st.idle = max(st.idle, LET_GO);
  }
  const slow = P.slow !== undefined && (R.leg === 'aim' || R.leg === 'hold') ? P.slow : 1;
  if (P.slow !== undefined) T.pace = abs(slow - T.pace) < .01 ? slow : T.pace + (slow - T.pace) * min(1, 4 * dt);
  const w = real === 0 ? 0 : dt * T.pace, N = max(1, ceil(w / .05 - 1e-9)), h = w / N, hr = real / N; M.was = eye(S);      // where you were, and how you went: for what goes in the middle of a frame
  /* S.air and the drift as they belong to a path */
  const sets = () => { const b = bank_(), up = P.nose; M.drift = -up * sin(b) / max(.2, cos(dir.path * RAD)); a.hdg = dir.way - M.drift; a.pitch = dir.path + up * cos(b); figures(a); a.vs = speedOf(S) * sin(dir.path * RAD) * 60; };
  const lost = why => { if (!R.why) { R.why = why; if (T.says.length < 6) T.says.push([why + ' You start the run again.', 'warn']); } };
  sets(); M.old = velocity(S);
  for (let i = 0; i < N; i++) {
    const v = knots(a.ias, a.alt), was = { ...dir }, most = quick(v, 60); let lean = null, fast = P.ias; R.t += h;
    /* towards a heading and a path, so many degrees a second at most */
    const turnTo = (way, path, side = most, up = 6) => { if (way !== null) { const d = off180(way - dir.way); dir.way += clamp(d * min(1, 2.5 * h), -side * h, side * h); } if (path !== null) dir.path += clamp((path - dir.path) * min(1, 2.5 * h), -up * h, up * h); };
    const height = goal => { let g = goal; for (let k = 0; k <= 12; k += 2) { const [c, d] = ahead(dir.way); g = max(g, groundAt(S, M.n + c * v * k, M.e + d * v * k) + P.low); } return clamp((g - a.alt) / (4 * v) / RAD, -12, 28); };
    /* the nose by so many degrees of the glass */
    const nods = (x, y) => { const b = bank_(); dir.way += (x * cos(b) + y * sin(b)) / max(.3, cos(dir.path * RAD)); dir.path = clamp(dir.path + y * cos(b) - x * sin(b), -80, 45); };
    const Q = ['level', 'wait', 'back'].includes(R.leg) ? plans(S, P, R, p) : null;
    if (R.leg === 'level') {
      const [c, d] = ahead(Q.way), n = M.n - Q.in.n, e = M.e - Q.in.e, off = e * c - n * d; turnTo(Q.way - clamp(atan2(off, 4 * v) / RAD, -40, 40), height(Q.high));
      if (n * c + e * d >= 0) { if (!P.ready) goes('wait', { round: 0 }); else if (P.dive) goes('roll'); else if (P.loft) goes('loft', { fired: false, left: undefined, since: 0 }); else goes('aim', { fired: false }); }
    } else if (R.leg === 'wait') {                                             // once round brings you back to the same place, whenever the switches are right
      const d = min(quick(v, 55) * h, 360 - R.round); dir.way += d; R.round += d; dir.path += (height(Q.high) - dir.path) * min(1, 2 * h); if (R.round >= 360 - 1e-6) goes(P.ready ? 'level' : 'wait', { round: 0 });
    } else if (R.leg === 'roll') {
      const left = max(h, plansTime(P) - R.t), g = leads(S, P, K, p, v, dir.path) || {}, x = off180((g.way ?? dir.way) - dir.way), y = (g.path ?? -P.dive) - dir.path; fast = P.fast ?? P.ias;
      dir.way += clamp(x / left, -20, 20) * h; dir.path += clamp(y / left, -12, 12) * h;
      if (spare(S, P, v, dir.way, dir.path) < P.low + v * sin(max(0, -dir.path) * RAD) * h) { lost('Too low: pull up.'); goes('up'); } else if (left <= h && abs(x) < 2 && abs(y) < 2 || R.t > plansTime(P) + 5) goes('aim', { fired: false });
    } else if (R.leg === 'aim' || R.leg === 'hold') {
      fast = P.fast ?? P.ias; const held = P.hand && st && st.idle < LET_GO, sight = P.aim || K && (K.how === 'round' || K.how === 'rocket');
      if (held) { nods(st.x * P.hand * hr, st.y * P.hand * hr); lean = st.x * 25; }
      else if (sight) {
        /* further out than it reaches, the place it falls on is brought to him only by climbing: until then the nose goes at him */
        const out_ = !P.aim && range(S, p).slant > (K.how === 'round' ? K.far * 1.1 : 2.5) * FT, o = !out_ && onGlass(S, [p.n, p.e, p.u + (him ? sizeOf(him)[2] / 2 : 0)]), q = typeof P.aim === 'function' ? P.aim(S) : P.aim || (impact(S, K, { flat: p.u }) || {}).on;
        if (o && q) { const x = o.x - q.x, y = o.y - q.y, l = hypot(x, y), k = min(l * min(1, 5 * h), 5 * h) / max(1e-9, l); nods(x * k, y * k); } else if (out_) { const r = range(S, p); turnTo(a.hdg + (M.drift || 0) + r.az, r.el); }
        dir.path = min(dir.path, max(was.path, range(S, p).el + (P.aim ? 10 : K.how === 'round' ? 2 : 4)));
      } else { const g = leads(S, P, K, p, v, dir.path); if (g) turnTo(g.way, g.path); }
      const r = range(S, p), near = K && K.how === 'missile' ? K.reach[0] * FT : 0, stay = P.hold === 'hit';
      if (R.leg === 'aim' && R.fired) goes('hold');
      if (R.leg === 'hold' && F && F.gun.on) R.t = 0;
      if (spare(S, P, v, dir.way, dir.path) < P.low + v * sin(max(0, -dir.path) * RAD) * h) { if (!R.fired) lost('Too low: pull up.'); goes('up'); }
      else if (R.leg === 'hold' ? (stay ? !flying(T) : R.t > P.hold) : false) goes('up');
      else if (R.leg === 'aim' && P.quit) { lost(P.quit); goes('up'); }
      else if (R.leg === 'aim' && P.pull) goes('loft', { left: undefined, since: 0 });
      else if (R.leg === 'aim' && ((P.side > 70 ? r.x : r.along) < near || abs(r.az) > P.side)) {      // turned away first: what reaches a long way has a wide `near`, and then he is not too close at all
        const what = !R.fired && flying(T) ? 'not everything has gone' : 'nothing has gone'; lost(near && abs(r.az) <= P.side ? `Too close now, and ${what}.` : r.x > FT ? `You have turned away from the ${called}, and ${what}.` : `You are past the ${called}, and ${what}.`); goes('up');
      }
    } else if (R.leg === 'loft') {
      turnTo(range(S, p).x > v ? range(S, p).brg : null, null); { const more = pulls(P.g, v, dir.path, R.t) * h, top = P.loft || 45; dir.path = !(K && K.how === 'missile') ? dir.path + more : R.fired ? dir.path : dir.path > top ? max(top, dir.path - more) : min(top, dir.path + more); }      // to that angle, also from above: the nose may have been higher when it began. Once it has gone the climb stays as it is, and it is seen over the nose
      if (R.fired) R.since += h; if (R.fired && (!(K && K.how === 'missile') || R.since > P.hold)) goes('up'); else if (K && K.how === 'missile' && range(S, p).along < K.reach[0] * FT) { lost('Too close now, and nothing has gone.'); goes('up'); } else if (dir.path > (P.loft || 45) + 20) { lost('The pull-up is over, and nothing has gone.'); goes('up'); }
    } else if (R.leg === 'up') {
      const top = spare(S, P, v, dir.way, max(0, dir.path), P.climb) < P.low ? max(35, P.climb) : P.climb; if (dir.path < top) dir.path = min(top, dir.path + max(1, pulls(P.g, v, dir.path, R.t)) * h); else dir.path = max(top, dir.path - 6 * h);
      if (R.fired && P.veer && !R.why) { const d = min(quick(v, 50) * h, abs(P.veer) - (R.veered || 0)); R.veered = (R.veered || 0) + d; dir.way += sign(P.veer) * d; }
      if (R.t > 3 && a.alt > p.u + P.alt) dir.path += (height(p.u + P.alt) - dir.path) * min(1, 1.5 * h);
      const down = him ? him.gone !== null : !!(T.last && T.last.n > R.had && T.last.hit);
      if (R.t > 4 && (down || !flying(T) || R.why)) { if (down) { if (dir.path > -1) goes('away'); } else { again(S, R.why ? '' : undefined); break; } }
    } else if (R.leg === 'back') {                                              // abeam of the start, on its right, and round to the left or right on to the line
      const [c, d] = ahead(Q.way), wide = 2 * v / (most * RAD), n = M.n - Q.from.n, e = M.e - Q.from.e; let x;
      if (!R.part) { const B = [Q.from.n - d * wide, Q.from.e + c * wide]; x = off180(atan2(B[1] - M.e, B[0] - M.n) / RAD - dir.way); if (n * c + e * d < 500) R.part = 1; }
      else { x = off180(Q.way - dir.way); if (abs(x) > 60 && x < 0) x += 360; if (abs(x) < 4) goes('level', { part: 0, fired: false, why: '', had: T.last ? T.last.n : 0 }); }
      dir.way += clamp(x * min(1, 2.5 * h), -most * h, most * h); dir.path += (height(Q.high) - dir.path) * min(1, 2 * h);
    } else {                                                                    // he is down: round him, not away over the horizon
      const next = him ? him.gone === null : false; dir.way += R.t > 5 ? quick(v, 30) * h : 0;
      if (spare(S, P, v, dir.way, max(0, dir.path)) < P.low) dir.path = min(35, dir.path + max(1, pulls(P.g, v, dir.path, 1)) * h); else dir.path += (height(p.u + P.alt) - dir.path) * min(1, 1.5 * h); if (next) goes('back', { part: 0 });
    }
    /* how that is flown: the lean that belongs to the turn, and what it weighs */
    const x = h ? off180(dir.way - was.way) / h * RAD * v * cos(dir.path * RAD) / G : 0, y = cos(dir.path * RAD) + (h ? (dir.path - was.path) / h * RAD * v / G : 0);
    lean ??= clamp(atan2(x, max(.4, y)) / RAD, -80, 80); a.bank += (lean - a.bank) * min(1, 3 * h); a.g += (clamp(hypot(x, y) * (y < 0 ? 0 : 1), 0, P.g) - a.g) * min(1, 4 * h);
    a.ias += clamp((fast - a.ias) * .5, -12, 12) * h;
    const d = polar(v, dir.way, dir.path); M.n += d[0] * h; M.e += d[1] * h; a.alt = max(a.alt + d[2] * h, groundAt(S, M.n, M.e) + min(60, P.low)); sets();
  }
  M.moved = w; a.flown = true; if (P.aoa !== undefined) a.aoa = P.aoa; else if (!a.units) a.aoa = P.nose;
  if (F) F.chase = !!P.hand && (R.leg === 'aim' || R.leg === 'hold') && !(him && him.gone !== null);
  return R;
}
const plansTime = P => max(3, P.dive / 6, abs(P.turn) / 12);
/* something is on its way still, and it is not known yet what comes of it */
const flying = T => Object.keys(T.sticks).length > 0 || T.queue.length > 0 || T.rounds.length > 0 || !!T.salvo;

/* ---------------- once a frame ---------------- */
export function foesFrom(S, ...ids) { S.fight.foes = ids.map(id => { const o = find(S, id); return { id, ground: true, type: o.type, brg: 0, rng: 1, slant: 1, alt: 0, hdg: o.hdg, bank: 0, pitch: 0, v: o.v, gone: null }; }); sync(S); return S.fight.foes; }
function sync(S) {
  if (S.fight) for (const f of S.fight.foes) {
    const o = f.ground && find(S, f.id); if (!o) continue;
    if (f.gone !== null && o.gone === null) gone(o);                         // the jet, or gunTick, said so
    const r = range(S, o); f.brg = S.air.hdg + r.az; f.rng = max(.001, r.x / FT); f.slant = r.nm; f.alt = placeOf(S, o).u; f.hdg = o.hdg; f.v = o.v; f.gone = o.gone; f.smoke = o.smoke;
  }
}
export function groundTick(S, dt, real = dt) {
  const T = S.strike, M = T.me; if (!T) return;
  const go = velocity(S), old = M.old || go; let w = real === 0 ? 0 : dt * T.pace, was = M.was || eye(S), now;
  if (M.moved !== undefined) { w = M.moved; now = eye(S); }
  else { const v = go; was = eye(S); M.n += v[0] * w; M.e += v[1] * w; now = [M.n, M.e, S.air.alt + v[2] * w]; }
  delete M.moved; delete M.was; delete M.old;
  if (w > 0 && T.things.length && !(T.scene && T.scene.mid)) T.scene = { ...T.scene, mid: { n: whole(T.things[0].n), e: whole(T.things[0].e) } };      // the country is laid round the first of them, once: it does not follow him
  const N = max(1, ceil(w / .05 - 1e-9)), h = w / N;
  if (w > 0) for (let i = 1; i <= N; i++) {
    T.now += h; T.laser.t = T.laser.on ? T.laser.t + h : 0;
    for (const o of T.things) {
      if (o.v) { o.home ??= [whole(o.n), whole(o.e)]; const d = o.v * KT * h; o.n += d * cos(o.hdg * RAD); o.e += d * sin(o.hdg * RAD); }
      if (o.duty && o.gone === null) { const [on, off] = o.duty; o.clock = ((o.clock || 0) + h) % (on + off); o.radiates = o.clock < on; }
      if (o.gone !== null) { o.gone += h; o.v = max(0, o.v - (o.type === 'warship' || o.type === 'tanker' ? .8 : 14) * h); }
    }
    if (T.mark && T.mark.id && T.mark.id !== true) { const o = find(S, T.mark.id); if (o && o.v) Object.assign(T.mark, placeOf(S, o)); }
    for (const s of T.falling) moves(S, s, h);
    for (const q of T.queue) { q.in -= h; if (q.in <= 0) { const k = clamp((i + q.in / h) / N, 0, 1); lets(S, q.o, -q.in, was.map((x, j) => x + (now[j] - x) * k), go.map((x, j) => (old[j] - x) * (1 - k))); } }
    T.queue = T.queue.filter(q => q.in > 0);
    for (const q of T.rounds) if ((q.in -= h) <= 0) lands(S, q);
    T.rounds = T.rounds.filter(q => q.in > 0);
    for (const b of T.bursts) b.t += h;
  }
  T.falling = T.falling.filter(s => s.over === null || s.trail && s.over < 14);
  T.bursts = T.bursts.filter(b => b.t < (b.size === 'round' ? 7 : b.size === 'rocket' ? 40 : 150));
  sync(S);
}
/* what there is to say, handed on once */
export const tell = sim => { for (const [words, kind] of sim.S.strike.says.splice(0)) sim.emit(words, kind); };
/* Why a weapon does not go: the first line that does not hold. Put the deepest first: power, then the station, then the mode, then the master arm. '' if all is well */
export const refuse = (S, list) => { for (const [ok, words] of list) if (!(typeof ok === 'function' ? ok(S) : ok)) return words; return ''; };
