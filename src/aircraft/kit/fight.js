/* ============================================================
   JET KIT · THE FIGHT
   Somebody to shoot at, and what you shoot at him with. A jet's systems file says when a missile may go and
   whether it hits; this keeps where everybody is, so that outside.js can draw it and the HUD can put its box on it.

   S.fight = { foes: [ … ], shots: [ … ], gun: { on, t, fired, hits }, now }
   One to be shot at:
     { type:'mig29', brg deg, rng nm, alt ft      where he is: always as seen from you
       hdg, bank, pitch deg, v kt                 which way he goes
       burner                                     his burners are lit
       gone: null, or the seconds since he was hit }
   A missile on its way:
     { kind:'aim9m', t, tof, …                    seconds since it left, and until it is there
       hit: true, or false for one that goes past }
   Always knots, feet, miles and degrees, whatever the jet's dials say. Everything here survives structuredClone.

     chase                                      you are behind him with the gun: the page shows its stick (core/app.js). `trigger` is the switch that Space presses,
                                                and `once`, if what it lets go goes once for a press however long it is held, is the word on the page's button: 'Drop'.
                                                `held`: true, and Space and that button have to be kept down as long as the control's own `holdFor` says; a tap says that it was too short
     stick: { x, y, idle }                      what it asks for, -1 to 1: right, and pull; and the seconds since it was let go

     bore                                       for a gun that points up or down: the degrees from the nose (the cam of outside.js) up to where its rounds start

   In the systems file:
     state: () => ({ fight: fightState() })
     tick(sim, dt, real) { fightTick(sim.S, dt, real); … }
     launch(S, { kind:'aim9m', side:1, tof:6, foe:S.fight.foes[0] })
   A jet that keeps its man somewhere else (S.bogey) gives outside.js a function that says it in these words.
   ============================================================ */
const RAD = Math.PI / 180, FT = 6076.12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const off180 = v => ((v + 180) % 360 + 360) % 360 - 180;

export const fightState = (foes = []) => ({ foes, shots: [], gun: { on: false, t: 0, fired: 0, hits: 0 }, now: 0, chase: false, stick: { x: 0, y: 0, idle: 99 } });

/* ---------------- where he is from you ----------------
   az degrees right of the nose and el degrees above the HORIZON; on the glass, x right and y up of the
   gun cross in degrees, with your bank and pitch taken into account. */
export const azOf = (S, f) => off180(f.brg - S.air.hdg);
export const elOf = (S, f) => Math.atan2(f.alt - S.air.alt, f.rng * FT) / RAD;
export function glass(S, f) {
  const a = azOf(S, f), e = elOf(S, f) - S.air.pitch, b = S.air.bank * RAD;
  return { x: a * Math.cos(b) - e * Math.sin(b), y: e * Math.cos(b) + a * Math.sin(b) };
}
/* and the other way round: put him where he is seen at x, y on the glass, keeping his distance */
export function putOn(S, f, x, y) {
  const b = S.air.bank * RAD, a = x * Math.cos(b) + y * Math.sin(b), e = y * Math.cos(b) - x * Math.sin(b);
  f.brg = S.air.hdg + a;
  f.alt = S.air.alt + Math.tan((e + S.air.pitch) * RAD) * f.rng * FT;
}
/* 0 is looking at his tail, 180 is nose to nose */
export const aspect = (S, f) => 180 - Math.abs(off180(f.brg - f.hdg + 180));
/* closing speed, kt */
export const closure = (S, f) => {
  const los = f.brg * RAD, me = S.air.hdg * RAD, him = f.hdg * RAD;
  return Math.round(S.air.tas * Math.cos(me - los) - f.v * Math.cos(him - los));
};

/* ---------------- how he flies ----------------
   closes: the range goes down at his and your speed (or `kt`), but no nearer than `hold` nm: a student who
   takes his time does not run into him.
   turnsWith: for the gun. He is in a turn and you are in it behind him: he drifts to x, y on the glass at `rate`
   degrees a second, and banks and turns as you do. */
export function closes(S, f, dt, { hold = 1, kt = closure(S, f) } = {}) {
  if (f.gone !== null && f.gone !== undefined) return;
  f.rng = f.rng > hold ? Math.max(hold, f.rng - Math.max(0, kt) / 3600 * dt) : Math.min(hold, f.rng + 60 / 3600 * dt);
}
export const LET_GO = 2.5, NOSE = 7;                                              // seconds without a hand on the stick, and then the trainer flies again; degrees a second at full stick
export function turnsWith(S, f, dt, { x = 0, y = 0, rate = 2.5, wobble = .25 } = {}) {
  const p = f.on || (f.on = glass(S, f)), d = Math.hypot(x - p.x, y - p.y), k = d > rate * dt ? rate * dt / d : 1, T = S.fight && S.fight.stick;
  if (T && T.idle < LET_GO) {
    /* flown by hand: the nose goes where the stick says, he goes the other way across the glass, and he does not hold still */
    const b = S.air.bank * RAD, u = T.x * NOSE * dt, v = T.y * NOSE * dt, w = f.w || 0, j = .55 * dt;
    p.x = clamp(p.x - u + Math.sin(w * .9) * j, -16, 16); p.y = clamp(p.y - v + Math.cos(w * .63) * j, -16, 12);
    const lean = S.air.lean || (S.air.lean = { hdg: 0, pitch: 0 }), h = u * Math.cos(b) + v * Math.sin(b), q = clamp(v * Math.cos(b) - u * Math.sin(b), -12 - lean.pitch, 12 - lean.pitch);
    lean.hdg += h; lean.pitch += q; S.air.hdg += h; S.air.pitch += q;
  } else { p.x += (x - p.x) * k; p.y += (y - p.y) * k; if (S.air.lean) { const o = Math.exp(-dt / 2); S.air.lean.pitch *= o; S.air.lean.hdg *= o; } }
  f.w = (f.w || 0) + dt;
  putOn(S, f, p.x + Math.sin(f.w * 1.1) * wobble, p.y + Math.sin(f.w * .73 + 1) * wobble);
  const r = Math.max(2000, (S.air.tas * 1.688) ** 2 / (32.2 * Math.max(.05, Math.abs(Math.tan(S.air.bank * RAD)))));      // your turning circle, ft
  f.hdg = S.air.hdg + Math.sign(S.air.bank) * Math.min(40, f.rng * FT / r / RAD * (Math.abs(S.air.bank) > 5 ? 1 : 0));
  f.bank = S.air.bank * 1.04; f.pitch = S.air.pitch;
}

/* ---------------- missiles ----------------
   side: -1 the left wing, 1 the right one, 0 the belly. off: where it hangs, ft right, up and forward of your eye.
   ejected: dropped clear before the motor lights (AIM-54, AIM-7 and AIM-120 from the belly). */
const BURN = { aim9m: 5.2, aim9x: 5, aim9p: 4.5, magic: 3, pl5: 4, r60: 3.5, r3s: 2.5, r3r: 2.6, aim7: 11, s530d: 8, sd10: 8, aim120: 8, aim54: 27 };
export function launch(S, { kind, side = 1, tof, foe, off, ejected = side === 0, loft = 0, hit = true, at }) {
  const a = S.air, rng = foe ? foe.rng * FT : 5 * FT, v = a.tas * 1.688, far = foe ? Math.max(rng * .25, rng + v * tof - (closure(S, foe) * 1.688 * tof)) : 9 * FT;      // from here to where they meet
  const s = { kind, t: 0, tof, side, off: off || (side ? [side * 14, -4, -4] : [0, -9, 0]), ejected, loft, hit, foe: foe && S.fight ? S.fight.foes.indexOf(foe) : -1,
    hdg: a.hdg, pitch: a.pitch, climb: Math.atan2(a.vs / 60, Math.max(60, v)) / RAD, bank: a.bank, v, burn: BURN[kind] || 5, far: Math.max(far, v * tof * 1.05),
    brg: foe ? foe.brg : a.hdg, el: foe ? elOf(S, foe) : a.pitch, me: [0, 0, 0], ...(at || {}) };
  if (S.fight) { S.fight.shots = S.fight.shots.filter(o => o.t < o.tof + 30).slice(-7); S.fight.shots.push(s); }
  return s;
}
/* how far along it is after t seconds, ft from where it was let go. Your own speed, and then what its motor adds */
export function run(s, t) {
  const go = Math.max(0, t - (s.ejected ? .45 : 0)), grow = u => u < s.burn ? u * u / 2 : s.burn * (u - s.burn / 2), all = grow(Math.max(.1, s.tof - (s.ejected ? .45 : 0)));
  return s.v * t + (s.far - s.v * s.tof) * grow(go) / all;
}
/* ---------------- one that is meant for you ----------------
   launchAt(S, foe, { kind, tof }) is his missile. It flies at you until it is beaten or there. Each frame the jet's tick asks
     dodge(S, shot, { decoys, need, beam })     decoys let go since it was launched, how many it takes, and for a radar missile `beam`:
                                                it also has to have you abeam, within so many degrees of 90 off the nose
   which says 'beaten' once, 'hit' once if it gets there first, and otherwise null. After a hit nobody is dead: say what was missing, and launchAt again. */
export function launchAt(S, f, { kind = 'r27', tof = 14 } = {}) {
  const e = elOf(S, f), c = Math.cos(e * RAD) * f.rng * FT, b = f.brg * RAD;
  const s = { kind, t: 0, tof, at_me: true, hit: true, beat: null, burn: BURN[kind] || 6, bank: 0, foe: S.fight.foes.indexOf(f), brg: f.brg, from: [c * Math.cos(b), c * Math.sin(b), f.rng * FT * Math.sin(e * RAD)], me: [0, 0, 0] };
  S.fight.shots = S.fight.shots.filter(o => o.t < o.tof + 30).slice(-7); S.fight.shots.push(s); return s;
}
/* degrees off the beam of where it comes from: 0 with it exactly abeam */
export const offBeam = (S, s) => { const v = shotAt(s, s.t).map((x, i) => x - s.me[i]); return Math.abs(90 - Math.abs(off180(Math.atan2(v[1], v[0]) / RAD - S.air.hdg))); };
export function dodge(S, s, { decoys = 0, need = 2, beam = null } = {}) {
  if (!s || !s.at_me || s.beat || s.there) return null;
  if (s.t < s.tof && s.t > 1 && decoys >= need && (beam === null || offBeam(S, s) <= beam)) { s.hit = false; s.beat = { t: s.t, me: s.me.slice() }; return 'beaten'; }
  if (s.t >= s.tof) { s.there = true; return 'hit'; }
  return null;
}
function atMe(s, t) {
  const u = t / s.tof, k = u * u * .35 + u * .65, to = s.beat ? s.beat.me : s.me, wide = s.beat ? Math.max(0, t - s.beat.t) / Math.max(.5, s.tof - s.beat.t) : 0;
  return s.from.map((v, i) => v + (to[i] - v) * k - (i === 2 ? wide * wide * 900 : 0));
}

/* where it is after t seconds: north, east and up of where it was let go (of where you were then, for one that is meant for you), ft */
export function shotAt(s, t) {
  if (s.at_me) return atMe(s, t);
  const d = run(s, t), k = clamp(t / Math.min(5, s.tof * .7), 0, 1), e = k * k * (3 - 2 * k), up = s.loft * Math.sin(Math.PI * clamp(t / s.tof, 0, 1));
  const dir = (h, p) => [Math.cos(h * RAD) * Math.cos(p * RAD), Math.sin(h * RAD) * Math.cos(p * RAD), Math.sin(p * RAD)];
  /* at first it has your speed, along your path, and what its motor adds along its own nose; at the end it is on the line to where he will be */
  const path = dir(s.hdg, s.climb), nose = dir(s.hdg, s.pitch), him = dir(s.brg, s.el + up), own = s.v * t, away = Math.max(0, 1 - t / (s.tof * .8));
  const h = s.hdg * RAD, c = Math.cos(s.bank * RAD), q = Math.sin(s.bank * RAD), x = s.off[0] * away, y = s.off[1] * away - (s.ejected ? Math.min(t, .8) * 13 : 0) * away, right = x * c + y * q, rise = y * c - x * q, ahead = s.off[2] * away;
  const o = [ahead * Math.cos(h) - right * Math.sin(h), ahead * Math.sin(h) + right * Math.cos(h), rise];
  const w = clamp(t / s.tof, 0, 1) ** 2;
  return o.map((v, i) => v + (path[i] * own + nose[i] * (d - own)) * (1 - e) + him[i] * d * e + (s.fix ? s.fix[i] * w : 0));
}
/* It was let go at a place on that line: higher, nearer or further to the side he is by then somewhere else, and it goes there. `fix` is how far that is from the end of the line */
function homes(S, s, f) {
  const b = f.brg * RAD, r = f.rng * FT, to = [r * Math.cos(b), r * Math.sin(b), f.alt - S.air.alt], v = (f.v || 0) * 1.688 * (s.tof - s.t), h = (f.hdg ?? s.brg) * RAD; s.fix = null;
  const end = shotAt(s, s.tof); s.fix = [to[0] + v * Math.cos(h), to[1] + v * Math.sin(h), to[2]].map((p, i) => s.me[i] + p - end[i]);
}

export function fightTick(S, dt, real = dt) {
  const F = S.fight, a = S.air, r = real || dt;
  if (!F) return;
  F.now += r;
  const v = a.tas * 1.688 * r, h = a.hdg * RAD, p = Math.atan2(a.vs / 60, Math.max(60, a.tas * 1.688));
  for (const s of F.shots) {
    s.t += r;
    s.me[0] += v * Math.cos(h) * Math.cos(p); s.me[1] += v * Math.sin(h) * Math.cos(p); s.me[2] += v * Math.sin(p);
    const f = F.foes[s.foe];
    if (f && s.hit && !s.at_me && s.t < s.tof) homes(S, s, f);
    if (f && s.hit && !s.at_me && s.t >= s.tof && f.gone === null) f.gone = 0;
  }
  for (const f of F.foes) if (f.gone !== null) f.gone += r;
  F.gun.t = F.gun.on ? F.gun.t + r : 0;
  F.stick.idle = F.stick.x || F.stick.y ? 0 : Math.min(99, F.stick.idle + r);
}
/* the gun hit him */
export const down = f => { if (f && f.gone === null) f.gone = 0; };

/* ---------------- the gun ----------------
   A round fired T seconds ago, on the glass in degrees from the gun cross: it went straight on while your nose came round, and it
   fell a little. `vm` its speed at the muzzle over yours, ft/s; `slow` how much of that it loses in a second (as a part).
   So a target at range r is hit when he is where bullet(S, timeTo(r)) says. This is the funnel, the snake and every lead computing sight. */
export const timeTo = (r, vm = 3380, slow = .36) => -Math.log(Math.max(.05, 1 - r * slow / vm)) / slow;
export function bullet(S, T, vm = 3380) {
  const a = S.air, V = Math.max(200, a.tas * 1.688), b = a.bank * RAD, w = 32.2 * Math.tan(clamp(b, -1.35, 1.35)) / V;       // how fast you turn, rad/s
  const up = w * Math.sin(b), side = w * Math.cos(b), behind = T * (1 - V / (2 * (vm + V))) / RAD, g = 16.1 * T / (vm * .85) / RAD;
  return { x: -side * behind + g * Math.sin(b), y: -up * behind - g * Math.cos(b) + (S.fight && S.fight.bore || 0) };
}
/* the gun as a whole, once a frame while somebody is there to be shot at. `on` is the trigger with everything armed. Rounds that go where he is hit him:
   `need` of them bring him down, a third of that and he smokes. Off him they miss, so the trigger alone is no use. */
export const aim = (S, f, vm) => bullet(S, timeTo(f.rng * FT, vm), vm);                    // where he has to be on the glass
export function offBy(S, f, vm) { const a = aim(S, f, vm), g = glass(S, f); return Math.hypot(g.x - a.x, g.y - a.y) * RAD * f.rng * FT; }      // ft
export function gunTick(S, f, dt, on, { rate = 100, vm, need = 22, span = 36, rounds = 9999 } = {}) {
  const G = S.fight.gun; G.rate = rate; G.on = !!on && G.fired < rounds;
  if (!G.on) return;
  G.fired = Math.min(rounds, G.fired + rate * dt);
  if (!f || f.gone !== null || f.rng * FT > 5000 || G.t < timeTo(f.rng * FT, vm)) return;
  G.hits += rate * dt * .42 * Math.exp(-((offBy(S, f, vm) / (span * .42 + f.rng * FT * .004)) ** 2));
  if (G.hits > need / 3) f.smoke = true;
  if (G.hits >= need) down(f);
}
/* the two lines of a funnel: where rounds are at each range, and half of his wingspan there, degrees */
export const funnel = (S, span = 35, from = 600, to = 3000, n = 12, vm) => Array.from({ length: n + 1 }, (_, i) => {
  const r = from + (to - from) * (i / n) ** 1.5, p = bullet(S, timeTo(r, vm), vm);
  return { ...p, r, half: Math.atan2(span / 2, r) / RAD };
});
