/* ============================================================
   JF-17 THUNDER · THE FIGHT
   The stores, the gun, the radar, the seekers, and who is out there. The HUD and the three displays only read
   what is kept here, and all of them read the same man in S.fight.
   What each switch does and where the marks are is from Chuck's JF-17 guide: the radar 139-164, the gun 374-379,
   the PL-5E II 365-366, the SD-10 367-372, the warning receiver and the dispensers 384-389.

   S.w    the stores: which missile is chosen, what hangs where, the gun with its page, its sight, its limiter and its belt
   S.r    the radar: on the air or not, where the asterisk is, the ACM mode, the marker, who is bugged and whether it is a lock
   S.cm   chaff and flares: MAN or AUTO, the program, what is left, and the one that is running
   S.tac  how far the drill has got: which of them is flown is S.air.scene

   What the guide does not say, and what is done here instead: which ACM sub-mode S1 FWD gives first (VT, the first it describes);
   how fast the gun fires, how well it hits, and how long FEED blinks (RATE, NEED, LOADS); how far down the gun points (BORE, so that
   the pipper is where its pictures have it); the flight times of the PL-5; how near he lets you come;
   when his missile comes, how soon the MAWS sees it, that you beat it across him, and with how much chaff.
   With no INS and no SHARS the pitch lines go and the weapon's marks stay: ours too.
   ============================================================ */
import { aim, azOf, aspect, bullet, closes, closure, dodge, down as shootDown, elOf, fightTick, glass, gunTick, launch, launchAt, offBy, putOn, shotAt, timeTo, turnsWith } from '../kit/fight.js';
import { acOn, airborne, along, attOk, baro, heading, hudOn, lineUp, n2, off180, on, onWheels, picturesNeed, r1, radarOn, smsOn, two, WAY, wmmc } from './power.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, FT = 6076.12, r2 = v => Math.round(v * 100) / 100 || 0;
const SCALES = [10, 20, 40, 80], CLOSE = 10, PRFS = ['HI', 'MED', 'AUTO'];       // nm on the radar page (142); in ACM it shows 10 miles (157 to 161)
/* nm: how far the SD-10 reaches if he flies straight on, how far off he cannot get away from it any more, and too near. Nose to nose is ours, between pages 150 (21.7 and 10.4) and 163 (31.6 and 13);
   from behind there is no bracket for the first, and the bar stands at 9.4 (369 to 372). `EYES`: what its own radar sees by itself (372) */
const HEADON = { far: 24, sure: 13, near: .3 }, TAIL = { far: 0, sure: 9.4, near: .4 }, EYES = 10;
const HEAT = 3.8;                                                             // nm: from there the PL-5E II sees him. Ours
export const DRUM = 180;                                                      // rounds (page 252)
const RATE = 50, NEED = 13, LOADS = 4, BORE = -2.3, FEEDS = 3;                // rounds a second, good hits, seconds, degrees; and FEED works three times (374)
/* where each hangs: feet right, up and forward of the eye */
const HUNG = { 1: [-15, -11, -8], 2: [-9, -18, -6], 6: [9, -18, -6], 7: [15, -11, -8] };
/* and that is lower than the rails: they have dropped by the time they are seen. After a second the SD-10 is 3.5 degrees out and 6.6 down on the glass (370) */
const RACKS = { pl5: [1, 7], sd10: [2, 6] }, FULL = { 1: 1, 2: 2, 6: 2, 7: 1 };

const LOAD = { ch: 36, fl: 32 };                                              // all there is of each (389)
export const arms = () => ({
  w: { wpn: 'pl5', load: { ...FULL }, at: { pl5: 7, sd10: 2 }, fresh: false, free: false, held: false, gun: false, menu: '', limiter: '0.5', sight: 'LCOS', feeds: 0, feed: 0, loaded: false, burst: 0, fired: 0, late: 0, dry: 0 },
  r: { tx: false, soi: 'c', acm: '', mark: false, bug: false, lock: false, lockT: 0, scale: 40, az: 25, prf: 'HI', px: 0, pr: 0 },
  cm: { mode: 'man', prog: 5, ch: LOAD.ch, fl: LOAD.fl, out: 0, run: null },
  tac: { on: false, good: 0, in: false, t: 0, beaten: false },
});

/* ---------------- who is there ---------------- */
export const man = S => S.fight.foes[0] || null;
const alive = f => !!f && f.gone === null;
export const range = S => man(S) ? man(S).rng : 0;
/* he is hit, and that has been worth looking at */
export const downed = S => { const f = man(S); return !!f && f.gone !== null; };
export const down = S => downed(S) && man(S).gone > (S.air.scene === 'pl5' ? 3 : 8);      // far off it takes longer to find him: you fly on toward him meanwhile
/* one of yours that is still on its way to him */
export const inFlight = S => S.fight.shots.find(s => !s.at_me && s.hit && s.t < s.tof) || null;
export const shot = S => !!inFlight(S) || downed(S);
export const onWay = S => { const s = inFlight(S); return s ? `On its way: ${Math.max(1, Math.ceil(s.tof - s.t))} s to go.` : downed(S) && !down(S) ? 'A hit.' : ''; };

/* ---------------- the stores ---------------- */
export const fights = S => wmmc(S) && S.sw.mms === 'aa';
export const armed = S => S.sw.masterArm === 'arm';
export const dogfight = S => fights(S) && !!S.r.acm;                          // DGFT on the HUD
const kindOf = S => S.w.wpn === 'pl5' ? 'PL5' : 'SD10';
const left = (S, k = S.w.wpn) => RACKS[k].filter(n => S.w.load[n] > 0);
const station = (S, k = S.w.wpn) => { const all = left(S, k); return all.includes(S.w.at[k]) ? S.w.at[k] : all[0] || 0; };
export const rounds = S => Math.max(0, DRUM - Math.round(S.fight.gun.fired));
/* a missile is chosen: not while the gun is */
export const missile = (S, k) => fights(S) && smsOn(S) && !S.w.gun && S.w.wpn === k;
export const stores = S => { const w = S.w, none = S.sw.mms === 'nav'; return { on: smsOn(S) ? 1 : 0, load: { ...w.load }, at: none || w.gun && S.sw.mms !== 'aa' ? 0 : station(S), wpn: none ? '' : kindOf(S), ok: S.tm.warm.ok ? 1 : 0, blink: S.tm.warm.ok || Math.floor(S.rt * 3) % 2 === 0 ? 1 : 0, arm: armed(S) ? 1 : 0,
  gun: w.gun && !none ? 1 : 0, rounds: rounds(S), menu: w.menu, limiter: w.limiter, sight: w.sight, feed: w.feed !== 0 && Math.floor(S.rt * 3) % 2 === 0 ? 1 : 0,
  word: { off: 'SAFE', sim: 'SIM', arm: 'RDY' }[S.sw.masterArm], not: armed(S) && none ? 1 : 0 }; };          // SAFE as long as MASTER ARM is off (page 108); RDY crossed out while no weapon is chosen (136)
export function storesSay(S) {
  const d = stores(S); if (!d.on) return 'SMS OFF';
  if (S.sw.mms === 'nav') return `SMS, ${d.word}${d.not ? ' crossed out' : ''}`;
  if (d.gun) return `GUN boxed, LIMITER ${d.limiter}, GUN SIGHT ${d.sight}, ${d.rounds} rounds, ` + (S.w.feed ? 'FEED blinks, ' : '') + (d.menu ? `choices for ${d.menu === 'lim' ? 'LIMITER' : 'GUN SIGHT'}, ` : '') + d.word;
  return `${d.wpn} ON${d.ok ? '' : ' blinks'}, ${d.word}`;
}

/* ---------------- the radar ---------------- */
export const transmits = S => radarOn(S) && S.r.tx;
/* a bugged man is kept in the middle of the scan (369), so then it may go anywhere the antenna does */
const inScan = S => { const f = man(S), R = S.r; return transmits(S) && alive(f) && (R.lock || R.acm || f.rng < R.scale) && Math.abs(azOf(S, f)) < (R.bug || R.lock || S.sw.mms !== 'aa' ? 50 : Math.min(50, R.az)); };
export const contact = S => inScan(S) && !S.r.acm;
const sweeping = S => contact(S) && !S.tm.sweep.ok;                            // two seconds, and there he is: nothing to press until then
export const seen = S => contact(S) && S.tm.sweep.ok || inScan(S) && S.r.lock;
export const locked = S => S.r.lock && alive(man(S));
export const drop = S => { S.r.lock = S.r.bug = S.r.mark = false; S.r.lockT = 0; };
/* seconds of an SD-10 in the air, from pages 369 and 370; those of a PL-5 are ours */
const flight = r => along([[1, 3], [4, 9], [9, 20], [12.3, 28], [19, 29], [28, 42]], r), quick = r => 1.4 + 2.9 * r;
export const tof = S => { const s = inFlight(S), f = man(S); return s ? Math.round(s.tof - s.t) : f ? Math.round(S.w.gun ? timeTo(f.rng * FT) : (S.w.wpn === 'pl5' ? quick : flight)(f.rng)) : 0; };      // whole seconds: the HUD and the radar page say the same
/* until it looks for itself. That is late: 20 seconds from him it had 2 to go (370) */
export const toa = S => { const s = inFlight(S); return s && s.go ? Math.max(0, Math.ceil(s.go - s.t)) : 0; };
export const active = S => { const s = inFlight(S); return !!s && !!s.go && s.t >= s.go; };
/* The circle hangs under the cross. It is small while he is out of reach. With a lock it opens as he comes nearer, and it is wide once he cannot get away any more. While he is
   only bugged it stays small until the missile would see him by itself (150, 369), and then it is as wide (372) */
export const RING = -1.6;                                                     // this and the sizes are measured on pages 150, 157, 163, 369, 370 and 372
const NARROW = 1.23, OPEN = 6.11, OPENS = [[0, NARROW], [.52, 1.89], [.86, 3.27], [1, OPEN]];
const zones = S => closure(S, man(S)) < 500 ? TAIL : HEADON;
const bugged = S => S.r.bug && !S.r.lock && seen(S);
const held = S => locked(S) || bugged(S);
export const sure = S => alive(man(S)) && range(S) <= (S.r.lock ? zones(S).sure : EYES);
const wide = S => { if (!held(S)) return NARROW; if (sure(S)) return OPEN; const z = zones(S); return S.r.lock && z.far ? along(OPENS, (z.far - range(S)) / (z.far - z.sure)) : NARROW; };
const offRing = S => { const g = glass(S, man(S)); return Math.hypot(g.x, g.y - RING); };
export const inRing = S => held(S) && offRing(S) < (S.r.lock ? wide(S) - .05 : OPEN * .4);
export const inReach = S => alive(man(S)) && range(S) <= (zones(S).far || zones(S).sure);
const tooNear = S => range(S) < zones(S).near;
/* The words of page 370 have SHOOT for the no escape zone. In the pictures of pages 157 and 163 it is on earlier, with the arrow still left of the box: as soon as he is in reach */
/* In the drill without a lock S3 is refused while he is locked, and then it must not say SHOOT either */
export const shoot = S => held(S) && !(S.r.lock && S.air.scene === 'maddog') && (S.r.lock ? inReach(S) : sure(S)) && !tooNear(S) && offRing(S) < wide(S) && armed(S) && missile(S, 'sd10') && S.tm.warm.ok && !shot(S);
/* which arrow stands at the box: 1 left, in reach; 2 under it, he cannot get away; 3 over it, still too far for that; 4 right, too near (163, 369) */
const arrowAt = S => tooNear(S) ? 4 : range(S) <= zones(S).sure ? 2 : !S.r.lock ? 0 : inReach(S) ? 1 : 3;

/* ---- ACM: nobody is marked, the first one in a small part of the sky is locked. Degrees from the cross */
const LOOKS = {
  vt: g => Math.abs(g.x) < 5 && g.y > -13 && g.y < 37,                        // 10 by 50 degrees (156)
  bs: g => Math.hypot(g.x, g.y - 1.53) < 1.94,                                // a cone of 4 (158), where the circle is on page 159
  ha: g => Math.abs(g.x) < 8.5 && g.y > -9 && g.y < 6,                        // all of the HUD (160)
};
function hunt(S, r) {
  const R = S.r, f = man(S), sees = R.acm && !R.lock && transmits(S) && alive(f) && f.rng < CLOSE && LOOKS[R.acm](glass(S, f));
  R.lockT = sees ? R.lockT + r : Math.min(0, R.lockT + r);
  if (R.lockT > .9) { R.lock = true; R.bug = R.mark = false; R.lockT = 0; }
}
export function radar(S) {
  const f = man(S), a = S.air, R = S.r, ok = attOk(S), acm = dogfight(S), scale = acm ? CLOSE : R.scale, tws = S.sw.mms === 'aa' && !acm;
  const d = { off: radarOn(S) ? 0 : 1, mode: acm ? R.acm.toUpperCase() : S.sw.mms === 'aa' ? 'TWS' : 'RWS', acm: acm ? 1 : 0, scale, tx: R.tx ? 1 : 0, ias: Math.round(a.ias), hdg: Math.round(heading(S)) % 360, alt: Math.round(baro(S)), pitch: ok ? r1(a.pitch) : 0, bank: ok ? r1(a.bank) : 0,
    path: a.ias < 30 ? 0 : r1(Math.atan2(a.vs, a.ias * 101) * WAY - (ok ? a.pitch : 0)), wide: acm ? R.acm === 'ha' ? 57 : 5 : tws ? R.az : 60, prf: R.prf, bar: R.lock ? 1 : 1 + Math.floor(S.rt / 1.4) % (acm ? 4 : R.az === 25 ? 3 : 2) };
  if (d.off || !d.tx) return d;
  const beat = (S.rt * 24) % 100, reach = Math.min(25, d.wide); d.sweep = r1(((beat < 50 ? beat : 100 - beat) / 25 - 1) * reach);
  d.mx = 9; d.mr = scale * .65;                                               // where the marker waits
  d.el = R.lock || R.bug ? Math.round(elOf(S, f || { rng: 1, alt: a.alt })) : 0;
  const tops = m => { const s = tws && R.az === 25 || acm ? 1.05 : .6, h = e => Math.max(0, Math.round((baro(S) + Math.tan((d.el + e) * RAD) * m * FT) / 1000)); d.hi = h(s); d.lo = h(-s); }; tops(d.mr);      // thousands of feet, top and foot of the scan where the marker is
  if (!seen(S)) return d;
  Object.assign(d, { seen: 1, x: r1(azOf(S, f)), rng: r1(f.rng), ft: Math.round(f.alt / 1000), vr: closure(S, f), tti: `0:${two(tof(S))}`, asp: figure(S) });
  if (R.bug || R.lock) {                                                      // the marker stays where it was pressed, and beside the frame is how far and which way he is from it (150)
    d.mx = r1(R.px); d.mr = r1(R.pr); if (R.acm) { d.mx = d.x; d.mr = d.rng; }
    const p = (v, m) => [Math.sin(v * RAD) * m, Math.cos(v * RAD) * m], [x, y] = p(f.brg, f.rng), [u, v] = R.acm ? [x, y] : p(a.hdg + R.px, R.pr);
    d.off2 = [r1(Math.hypot(x - u, y - v)).toFixed(1), (((Math.atan2(x - u, y - v) / RAD) % 360 + 360) % 360).toFixed(1)];
  } else if (R.mark) { d.mx = d.x; d.mr = d.rng; }
  tops(d.mr); d.way = Math.round(off180(f.hdg - a.hdg));                      // he points where he flies
  if (R.lock) d.sweep = d.x; else if (R.bug) d.sweep = r1(d.sweep + d.x);     // locked, the antenna stays on him (145)
  if (R.bug || R.lock) { d.bug = 1; if (!S.w.gun) Object.assign(d, { dotX: r1(clamp(azOf(S, f) * 1.4, -20, 20)), ring: Math.round(Math.max(47, (missile(S, 'sd10') ? inFlight(S) ? OPEN : wide(S) : NARROW) * 29.3)) }); if (missile(S, 'sd10')) Object.assign(d, zones(S)); }
  if (R.lock) d.lock = 1;
  return d;
}
/* which way he points: in tens of degrees, and the side */
const figure = S => { const f = man(S); return Math.round(aspect(S, f) / 10) + (off180(f.brg - f.hdg) >= 0 ? 'R' : 'L'); };

/* ---------------- the eye of a PL-5 ---------------- it looks as soon as it is chosen and warm. T2 lets it go, and then it holds on to what it finds */
const EYE = -3;                                                               // degrees under the cross: there it is on page 366, where it has just found somebody. Where it waits the guide does not show
export const looks = S => missile(S, 'pl5') && S.tm.warm.ok && airborne(S) && !shot(S) && left(S, 'pl5').length > 0;
export const inEye = S => { if (!looks(S) || !alive(man(S))) return false; const g = glass(S, man(S)); return Math.hypot(g.x, g.y - EYE) < .6; };
export const has = S => { if (!looks(S) || !S.w.free || !alive(man(S)) || range(S) > HEAT) return false; const g = glass(S, man(S)); return S.w.held ? Math.hypot(g.x, g.y) < 12 : inEye(S); };

/* ---------------- the gun ---------------- */
export const gunUp = S => fights(S) && smsOn(S) && S.w.gun;
export const gunHot = S => gunUp(S) && !!S.r.acm && armed(S) && S.w.loaded && rounds(S) > 0;
const ranged = S => gunUp(S) && !!S.r.acm && locked(S);
export const onHim = S => { if (!ranged(S)) return false; const a = aim(S, man(S)), g = glass(S, man(S)); return Math.hypot(a.x - g.x, a.y - g.y) < .8; };
export const feetTo = S => range(S) * FT;
/* the arc of the LCOS is 400 ft a mark, and full at 4800: nearer than that it runs back. And it has been on him long enough to see that */
export const steady = S => downed(S) || ranged(S) && rounds(S) > 0 && feetTo(S) < 1750 && S.tac.good > 2.5;
/* what the chase waits for, in words */
export const follows = S => S.w.feed > 0 ? 'It loads.' : !rounds(S) ? 'The drum is empty. The trainer fills it again.' : !onHim(S) ? 'He turns, and you follow.' : S.w.sight !== 'LCOS' ? 'On him. Keep it there.' : feetTo(S) > 4800 ? 'On him. Now the ring has to run back.' : 'The ring runs back: hold him there.';
/* where the rounds of the last seconds are: from under the cross down the glass. Near the jet it is drawn from the cross; from his range on (`at`) it is where they are */
function hotLine(S, to = 8000, at = 3000) {
  const P = [], n = 14;
  for (let i = 0; i <= n; i++) { const r = to * (i / n) ** 1.3, b = bullet(S, timeTo(r)), k = (1 - Math.min(1, r / at)) ** 2, p = [r2(b.x), r2(b.y - k * (BORE + .35))]; if (p[1] < -8.4 || Math.abs(p[0]) > 7) break; P.push(p); }
  return P;
}
export function gunSight(S) {
  if (!dogfight(S) || !gunUp(S)) return null;
  const w = S.w, d = { sight: w.sight }, M = marks(S).pipper, ft = feetTo(S);
  if (w.sight !== 'LCOS') d.line = hotLine(S, M && w.sight === 'SSLC' ? ft : 8000, M ? ft : 3000);
  if (!M) return w.sight === 'LCOS' ? null : d;
  d.px = r2(M.x); d.py = r2(M.y);
  if (w.sight !== 'SS') { d.arc = r1(Math.min(360, ft / 400 * 30)); d.tri = r1(clamp(closure(S, man(S)) / 200 * 30, -170, 170)); }
  return d;
}
/* where the HUD has its marks */
const SIDE = 3.6;                                                             // the box goes no farther out: the height stands there. The guide's have been seen at 4.7, with the figures wider apart
const inField = g => g.y < 1.56 && g.y > -7.6 && Math.abs(g.x) < SIDE;
export function marks(S) {
  const f = man(S), g = alive(f) ? glass(S, f) : null, M = { box: null, pipper: null, sees: null, locked: false, tracking: false };
  if (!g || !fights(S) || !hudOn(S)) return M;
  if ((S.r.lock || S.r.bug && seen(S)) && inField(g)) M.box = g;
  if (looks(S)) { M.locked = has(S); M.sees = M.locked ? g : { x: 0, y: EYE }; }
  if (ranged(S)) { M.pipper = aim(S, f); M.tracking = true; }
  return M;
}
/* and what the HUD adds to its words for them, all in degrees from the cross */
export function hudMarks(S, d) {
  const f = man(S), R = S.r, M = marks(S), gun = gunUp(S);
  if (dogfight(S)) { d.dgft = 1; if (!R.lock) d.acm = R.acm; }
  const G = gunSight(S); if (G) d.gun = G;
  if (M.sees) Object.assign(d, { eye: M.locked ? 2 : 1, ex: r2(M.sees.x), ey: r2(M.sees.y) });
  if (alive(f) && (R.lock || R.bug && seen(S))) {
    const g = glass(S, f), x = clamp(g.x, -SIDE, SIDE), y = clamp(g.y, -7.6, 1.55), s = inFlight(S), kt = closure(S, f);
    Object.assign(d, { td: 1, tx: r2(x), ty: r2(y), away: M.box ? null : r1(Math.atan2(g.y - y, g.x - x) / RAD), sec: s && s.go ? toa(S) : tof(S), rng: f.rng.toFixed(1), vr: (kt < 0 ? '' : '+') + kt, asp: figure(S), word: s && s.go ? 'TOA' : 'TOF', in: 0, gunned: gun ? 1 : 0 });
    if (gun) { if (f.rng > .3 && f.rng < 9) { d.ring = OPEN; d.ry = RING; d.in = 2; } d.dx = r2(x * .75); d.dy = r2(RING + (y - RING) * .5); }        // the pictures have the wide circle at 0.5 and 0.6 miles and not at 0.2
    else if (S.w.wpn === 'sd10') { const e = Math.max(1, Math.hypot(g.x, g.y - RING) / 3.6); d.in = arrowAt(S); Object.assign(d, { ring: s ? OPEN : wide(S), ry: RING, dx: r2(g.x / e), dy: r2(RING + (g.y - RING) * .6 / e), shoot: shoot(S) ? 1 : 0 }); }
  }
}

/* ---------------- who looks at you ----------------
   The RWR lies over the HSD (384, 385): yellow and far out while he searches, red and on the inner band once he has you locked, flashing when he shoots.
   The MAWS shows the missile itself, in brackets (387): M for one that needs his radar. It has no range, only whether it comes from above or below, by more than 100 m */
const TYPES = { mig29: 'M29' }, SEES = 5, LEVEL = 328;                         // seconds after it left; feet
export const warned = smsOn;                                                  // CMBT wakes the RWR with the rest
export const threats = S => !warned(S) ? [] : S.fight.foes.filter(f => alive(f) && f.radar).map(f => ({ id: TYPES[f.type] || 'FA', az: r1(azOf(S, f)), lock: f.radar !== 'search', launch: f.radar === 'launch' }));
const inbound = S => S.fight.shots.filter(s => s.at_me && !s.beat && !s.there);
export const fired = S => warned(S) && inbound(S).length > 0;                 // MSL LCH
export const comes = S => !warned(S) ? [] : inbound(S).filter(s => s.t > SEES).map(s => { const [n, e, u] = shotAt(s, s.t).map((v, i) => v - s.me[i]); return { az: r1(off180(Math.atan2(e, n) / RAD - S.air.hdg)), up: u > LEVEL ? 1 : u < -LEVEL ? -1 : 0 }; });
/* the same, and it has been there long enough to see: he is red, MSL LCH is on, the brackets are there */
export const reds = S => S.tac.beaten || threats(S).some(t => t.launch || t.lock && S.tac.t > 2);
export const shotSeen = S => S.tac.beaten || warned(S) && inbound(S).some(s => s.t > 2.5);
export const missileSeen = S => S.tac.beaten || warned(S) && inbound(S).some(s => s.t > SEES + 3);
const offAbeam = S => { const f = man(S); return f ? Math.abs(90 - Math.abs(azOf(S, f))) : 90; };
export const abeam = S => offAbeam(S) < 12;
export const ahead = S => downed(S) || !!man(S) && Math.abs(azOf(S, man(S))) < 8;

/* ---------------- chaff and flares ---------------- the five programs as DCS has them (388): how many salvos, seconds between them, how many in each, seconds between those */
const PROGS = { 1: { ch: [3, 2, 4, .2] }, 2: { ch: [3, 1, 3, 1] }, 3: { fl: [2, 2, 4, .2] }, 4: { fl: [3, 1, 4, 1] }, 5: { ch: [3, .5, 4, .2], fl: [3, .5, 4, .2] } };
const kindIs = n => [PROGS[n].ch && 'CH', PROGS[n].fl && 'FL'].filter(Boolean).join('+');
const FIRST = { CH: 3, FL: 5, 'CH+FL': 1 };                                   // the first program of the next kind
const NEEDED = 8;                                                             // so much chaff, and with him abeam it is enough
const when = p => p ? Array.from({ length: p[0] * p[2] }, (_, i) => Math.floor(i / p[2]) * ((p[2] - 1) * p[3] + p[1]) + i % p[2] * p[3]) : [];
export const oesp = S => ({ on: warned(S) ? 1 : 0, mode: S.cm.mode.toUpperCase(), type: kindIs(S.cm.prog), prog: 'PROG0' + S.cm.prog, ch: S.cm.ch, fl: S.cm.fl });
export const oespSays = S => { const d = oesp(S); return d.on ? `CMBT: ${d.mode}, ${d.type}, ${d.prog}, ${d.ch} chaff, ${d.fl} flares` : 'CMBT, no power for the dispensers'; };
function start(sim) {
  const c = sim.S.cm, p = PROGS[c.prog], ch = when(p.ch), fl = when(p.fl);
  if (ch.length > c.ch || fl.length > c.fl) { c.ch = LOAD.ch; c.fl = LOAD.fl; sim.emit('Not enough left for the whole program. The trainer fills the dispensers again.', 'warn'); }
  c.run = { t: 0, ch, fl };
}
/* T2 */
export function dispense(sim, to) {
  const S = sim.S, c = S.cm; if (to === 'centre') return;
  if (to === 'fwd') return no(sim, 'There is no jammer under the jet today.');
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (!warned(S)) return no(sim, 'Nothing comes out: the dispensers have no power. CMBT on the AAP panel.');
  if (c.mode !== 'man') return no(sim, 'Nothing comes out: at AUTO it decides for itself. MAN first, on the CMBT page of the left display.');
  if (c.run) return no(sim, 'It is still running: one press is a whole program.');
  start(sim);
}
function chaff(sim, r) {
  const S = sim.S, c = S.cm;
  if (c.mode === 'auto' && !c.run && !c.out && comes(S).length) start(sim);   // AUTO does it for you (389)
  const q = c.run; if (!q) return;
  q.t += r;
  while (q.ch.length && q.ch[0] <= q.t) { q.ch.shift(); c.ch--; if (comesNow(S)) c.out++; }      // `out`: what the missile that is coming has met
  while (q.fl.length && q.fl[0] <= q.t) { q.fl.shift(); c.fl--; }
  if (!q.ch.length && !q.fl.length) c.run = null;
}

/* ---------------- what is still wrong ----------------
   The first switch that a step needs to be somewhere else, for `first` in the sheet; '' when nothing is. */
const pick = (S, want, id, cell) => S.pg.l !== 'sms' ? 'oLD4' : S.w.menu === cell ? id : cell === 'lim' ? 'oLR4' : 'oLR5';
/* the radar lives on the AC generator, and that on the engine: which of its switches is off */
const current = S => !lineUp(S) && !on(S, 'startPump') ? 'startPump' : !lineUp(S) && !on(S, 'engCtrl') ? 'engCtrl' : !on(S, 'acGenSw') ? 'acGenSw' : '';
/* they are all right, and it only takes time. `first`: what the step points at, which is then the figure to watch */
const N2 = 'mfcdLF';
export const spool = (S, first) => first === N2 ? `The engine comes back: N2 ${n2(S).toFixed(0)}\u00a0%.` : '';
/* the antenna has just started again, or he has just come back on the page: nobody to put the marker on, or to press it on, yet */
export const sweeps = (S, first) => !first && sweeping(S) && !S.r.lock && !shot(S) ? 'One sweep of the antenna.' : '';
const NEEDS = {
  power: S => picturesNeed(S) || (!on(S, 'aapCmbt') ? 'aapCmbt' : ''),
  hud: S => S.sw.hudBrt === 'off' ? 'hudBrt' : '',
  arm: S => armed(S) ? '' : 'masterArm',
  aa: S => S.sw.mms === 'aa' ? '' : 'mms',
  intc: S => S.r.acm ? 'mmsUp' : '',
  sms: S => S.pg.l === 'sms' ? '' : 'oLD4',
  gun: S => S.w.gun ? '' : S.pg.l === 'sms' ? 'oLL2' : 'oLD4',
  half: S => S.w.limiter === '0.5' ? '' : pick(S, '0.5', 'oLL5', 'lim'),
  lcos: S => S.w.sight === 'LCOS' ? '' : pick(S, 'LCOS', 'oLL3', 'sight'), ss: S => S.w.sight === 'SS' ? '' : pick(S, 'SS', 'oLL5', 'sight'),
  fed: S => S.w.loaded || S.w.feed > 0 ? '' : S.pg.l === 'sms' ? 'oLU2' : 'oLD4',
  page: S => !acOn(S) ? current(S) || N2 : S.pg.c !== 'rdr' ? 'osbCenD2' : '',      // while the engine winds up there is only its N2 to look at, on the left display
  radar: S => NEEDS.page(S) || (S.r.tx ? '' : 'oCU3'),
  acm: S => S.r.acm ? '' : 'ssSw',
  lock: S => S.r.lock || downed(S) || S.r.acm === 'bs' ? '' : 'scHat',
  pl5: S => !S.w.gun && S.w.wpn === 'pl5' ? '' : 'mslType', sd10: S => !S.w.gun && S.w.wpn === 'sd10' ? '' : 'mslType',
  free: S => S.w.free || !S.tm.warm.ok ? '' : 'cage',                       // it does not answer before it is warm
  soi: S => S.r.soi === 'c' ? '' : 'ssSw',
  rng40: S => S.r.scale === 40 || S.r.lock ? '' : S.r.scale < 40 ? 'oCR1' : 'oCR2', az25: S => S.r.az === 25 || S.r.lock ? '' : 'oCL3', hi: S => S.r.prf === 'HI' || S.r.lock ? '' : 'oCR5',
  hsd: S => S.pg.r === 'hsd' ? '' : 'oRD2', cmbt: S => S.pg.l === 'cmbt' ? '' : 'oLD2',
  man: S => S.cm.mode === 'man' ? '' : NEEDS.cmbt(S) || 'oLL3', chaff: S => PROGS[S.cm.prog].ch ? '' : NEEDS.cmbt(S) || 'oLL5',
  scale: S => S.r.lock || !man(S) || range(S) < S.r.scale ? '' : 'oCR1',       // so far up that he is on the page
  open: S => S.r.lock ? 'scSw' : '',                                          // bugged and no more
  mark: S => S.r.mark || S.r.bug || S.r.lock || sweeping(S) ? '' : 'tdcSlew', bug: S => S.r.bug || S.r.lock || sweeping(S) ? '' : 'tdc', stt: S => S.r.lock || sweeping(S) ? '' : S.r.mark || S.r.bug ? 'tdc' : 'tdcSlew',
};
/* `levers`: what of it is on the stick or the throttle. The page lays out the ones it finds named in the sheet, and here they would be out of its sight */
export function need(S, list, ...levers) { for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; } return ''; }
/* the same, but not once he is down: then only the end of the drill is left. And for a missile, not while one is on its way */
export const till = (S, list) => downed(S) ? '' : need(S, list);
export const before = (S, list) => shot(S) ? '' : need(S, list);

/* the missile is not beaten yet, and nothing is on its way out that could: T2, and whatever it lacks */
export const comesNow = S => inbound(S).length > 0;
export const more = S => S.tac.beaten ? '' : need(S, 'power hud hsd') || (comesNow(S) && S.cm.out < NEEDED && !S.cm.run ? need(S, 'man chaff') || 'cms' : '');

/* what the shot still waits for, in words, once every switch is right */
export const warming = S => S.tm.warm.ok ? '' : `Warming up: ${Math.max(1, Math.ceil(S.tm.warm.need - S.tm.warm.t))} s to go.`;
export const notYet = S => warming(S) || (S.w.wpn === 'pl5' ? has(S) ? '' : 'He is not in the circle yet.' : shoot(S) ? '' : sure(S) || inReach(S) && S.r.lock ? 'Not yet: bring him into the circle.' : 'Not yet: no SHOOT.');
/* it went astray, or never went: the button again, as soon as a shot is there */
export const again = S => notYet(S) ? '' : 'wpnRel';

/* ---------------- letting go ---------------- */
const dead = S => 'The radar has no power: ' + (!wmmc(S) ? 'WMMC1 and WMMC2 on the AAP panel.' : !on(S, 'aapCmbt') ? 'CMBT on the AAP panel.' : !on(S, 'acGenSw') ? 'AC GEN is OFF.' : 'the engine does not turn its generator.');
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
export function release(sim) {
  const S = sim.S, w = S.w, f = man(S), k = w.wpn;
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (!wmmc(S) || !smsOn(S)) return no(sim, 'Nothing leaves the rail: the weapon computer has no power. AAP panel: WMMC1, WMMC2, CMBT.');
  if (S.sw.mms !== 'aa') return no(sim, 'No missile is chosen: T1 up, for AA.');
  if (!armed(S)) return no(sim, 'Nothing leaves the rail: MASTER ARM is not at ARM.');
  if (w.gun) return no(sim, 'The gun is chosen, and it fires with S4. S8 takes a missile instead.');
  if (downed(S)) return no(sim, 'He is down already.');
  if (k === 'sd10' && !radarOn(S)) return no(sim, dead(S) + ' It has nobody for the missile to go to.');
  if (inFlight(S)) return no(sim, 'One is on its way. Wait.');
  if (!S.tm.warm.ok) return no(sim, 'The missile is still warming up.');
  if (k === 'pl5') { if (!w.free) return no(sim, 'Its eye is still caged: T2 first.'); if (!has(S)) return no(sim, 'It does not see him yet. Bring him into the small circle.'); }
  else {
    if (!transmits(S)) return no(sim, 'The radar is in standby. It has nobody for the missile to go to.');
    if (!held(S)) return no(sim, S.r.acm ? 'No lock: let the radar find him, or T1 up again for INTC.' : 'Nobody is marked: it would take the first jet it meets. T5 onto him, and press.');
    if (S.r.lock && S.air.scene === 'maddog') return no(sim, S.r.acm ? 'He is locked, and this one goes without. T1 up again for INTC, T5 onto him, and press once.' : 'He is locked, and this one goes without. S2 pressed in, T5 onto him, and press once.');
    if (tooNear(S)) return no(sim, 'He is too near for it.');
    if (!S.r.lock && !sure(S)) return no(sim, 'Without a lock it has only its own eye, and that sees 10 miles. Get nearer, or lock him: T5 once more.');
    if (S.r.lock && !inReach(S)) return no(sim, 'He is out of reach. Wait for SHOOT.');
    if (!shoot(S)) return no(sim, 'He is outside the circle.');
  }
  const n = station(S), t = k === 'pl5' ? quick(f.rng) : Math.round(flight(f.rng));
  const s = launch(S, { kind: k, side: n < 4 ? -1 : 1, off: HUNG[n], tof: t, foe: f, loft: 0 });
  if (k === 'sd10' && S.r.lock) s.go = Math.max(2, Math.round(t - 18));        // with no lock it looks for itself from the rail on
  w.load[n]--; w.free = w.held = false; step(S);
  sim.emit('Missile away.', 'good');
  if (!left(S, k).length) for (const q of RACKS[k]) w.load[q] = FULL[q];     // the trainer hangs new ones: nobody runs out of a drill
  return true;
}
/* the next of the same kind: S5 */
export const step = S => { const k = S.w.wpn, all = left(S, k); if (all.length > 1) { S.w.at[k] = all[(all.indexOf(station(S)) + 1) % all.length]; S.w.free = S.w.held = false; } return all.length > 1; };
/* nobody has to ask for it: `fight` does it two seconds after the last round, or a press on the empty gun before that */
function refill(sim) { sim.S.fight.gun.fired = sim.S.w.dry = 0; return no(sim, `The drum was empty: ${DRUM} rounds is all there is. The trainer has filled it again.`); }
export function squeeze(sim) {
  const S = sim.S, w = S.w;
  if (onWheels(S)) return no(sim, 'Not on the ground.');
  if (!wmmc(S) || !smsOn(S)) return no(sim, 'The gun does not fire: the weapon computer has no power. AAP panel: WMMC1, WMMC2, CMBT.');
  if (S.sw.mms !== 'aa') return no(sim, 'The gun does not fire: the master mode is not AA. T1 up.');
  if (!armed(S)) return no(sim, 'The gun does not fire: MASTER ARM is not at ARM.');
  if (!w.gun) return no(sim, 'The gun is not chosen. Press the button beside GUN on the left display.');
  if (!S.r.acm) return no(sim, 'The gun does not fire: the HUD says INTC, and it has to say DGFT. S1 forward, for ACM.');
  if (!w.loaded) return no(sim, w.feed ? 'The gun is still loading: FEED blinks.' : 'The gun is not loaded. Press the button over FEED on the left display.');
  if (!rounds(S)) return refill(sim);
  w.burst = w.limiter === 'OFF' ? 1 : +w.limiter;                             // so long one press lasts, with the limiter off a second
  return true;
}

/* ---------------- the switches ---------------- */
const words = (sim, S, f) => S.pg.l === 'cmbt' ? no(sim, 'On this page nothing happens there. For the weapons take the SMS page.') : S.pg.l !== 'sms' ? no(sim, 'That word is on the SMS page. It is not up.') : !smsOn(S) ? no(sim, 'The weapon computer is off: CMBT on the AAP panel.') : S.sw.mms !== 'aa' ? no(sim, 'There is nothing to choose in this master mode. T1 up, for AA.') : f();
/* the three buttons beside the dispensers on the CMBT page: MAN or AUTO, the kind, the program */
function set(sim, S, i) {
  const c = S.cm; if (!warned(S)) return no(sim, 'The dispensers have no power: CMBT on the AAP panel.');
  if (i === 0) c.mode = c.mode === 'man' ? 'auto' : 'man'; else c.prog = i === 1 ? FIRST[kindIs(c.prog)] : c.prog % 5 + 1;
}
const table = S => S.w.gun || S.w.wpn === 'pl5';                              // the page with LIMITER and GUN SIGHT at its right edge
export const BUTTONS = {
  oLL2: (sim, S) => words(sim, S, () => { if (S.w.gun) no(sim, 'GUN is boxed: it is chosen already.'); S.w.gun = true; S.w.menu = ''; }),
  oLR4: (sim, S) => words(sim, S, () => { if (!table(S)) return no(sim, 'That one is right as it is.'); S.w.menu = 'lim'; }),
  oLR5: (sim, S) => words(sim, S, () => { if (!table(S)) return no(sim, 'That one is right as it is.'); S.w.menu = 'sight'; }),
  ...Object.fromEntries(['oLL3', 'oLL4', 'oLL5'].map((id, i) => [id, (sim, S) => S.pg.l === 'cmbt' ? set(sim, S, i) : words(sim, S, () => {
    const w = S.w; if (!w.menu) return no(sim, 'There is nothing to choose here yet: first the button beside LIMITER or GUN SIGHT.');
    if (w.menu === 'lim') w.limiter = ['OFF', '0.2', '0.5'][i]; else w.sight = ['LCOS', 'SSLC', 'SS'][i];
    w.menu = '';
  })])),
  oLU2: (sim, S) => words(sim, S, () => {
    const w = S.w; w.menu = '';
    if (w.feed) return no(sim, w.feed < 0 ? 'FEED has been used three times. That was all of them.' : 'It is loading already: FEED blinks.');
    if (++w.feeds > FEEDS) { w.feed = -1; w.loaded = true; return no(sim, 'FEED works three times, and it keeps blinking now. The gun stays loaded.'); }
    w.feed = LOADS; w.loaded = false;
  }),
};
/* S1 */
export function sensor(sim, to) {
  const S = sim.S, R = S.r; if (to === 'centre') return;
  if (to === 'fwd') {
    if (S.sw.mms !== 'aa') return no(sim, 'ACM belongs to the AA master mode here: T1 up first.');
    if (!radarOn(S)) return no(sim, dead(S));
    if (!R.tx) return no(sim, 'The radar is in standby. Press the button over STBY on the center display.');
    if (R.acm) return;
    letGo(sim); R.acm = 'vt'; R.soi = 'c'; return;
  }
  if (R.acm) return;                                                          // in ACM the others do nothing
  R.soi = to === 'left' ? 'l' : to === 'right' ? 'r' : S.sw.mms === 'aa' || R.soi !== 'c' ? 'c' : 'h';        // aft: in AA always the center display, else HUD and center display in turn (page 137)
}
/* S2 */
export function control(sim, to) {
  const S = sim.S, R = S.r; if (to === 'centre') return;
  if (!dogfight(S)) {                                                         // while it searches: range up and down (149)
    if (to === 'fwd' || to === 'aft') return rescale(sim, to === 'fwd' ? 1 : -1);
    return no(sim, to === 'left' ? 'That goes from TWS to another way of searching. TWS is right.' : 'To the right it does nothing here.');
  }
  const m = { fwd: 'bs', aft: 'vt', right: 'ha' }[to]; if (!m) return;
  if (R.acm !== m) { letGo(sim); R.acm = m; }
}
export function unlock(sim) {
  const S = sim.S, R = S.r; if (!R.lock && !R.bug) return shot(S) ? null : no(sim, 'Nobody is locked.');
  letGo(sim); if (R.acm) R.lockT = -2;
}
export const intercept = sim => { letGo(sim); sim.S.r.acm = ''; };                     // T1 up once more leaves ACM (156)
/* T5 */
export function slew(sim) {
  const S = sim.S, R = S.r;
  if (R.lock) return no(sim, 'He is locked already.');
  if (!radarOn(S)) return no(sim, dead(S));
  if (!transmits(S)) return no(sim, 'Nothing to put it on: the radar is in standby.');
  if (R.acm) return no(sim, 'In ACM there is nothing to mark: the radar locks by itself. T1 up again goes back to INTC.');
  if (R.soi !== 'c') return no(sim, 'It moves nothing: the asterisk is not on the center display. S1 aft.');
  if (!seen(S)) return no(sim, 'Nobody there yet. Give the antenna a moment.');
  R.mark = true;
}
export function enter(sim) {
  const S = sim.S, R = S.r;
  if (R.lock) return no(sim, 'He is locked already.');
  if (!radarOn(S)) return no(sim, dead(S));
  if (!transmits(S)) return no(sim, 'Nothing to bug: the radar is in standby.');
  if (R.acm) return no(sim, 'In ACM there is nothing to mark: the radar locks by itself. T1 up again goes back to INTC.');
  if (R.soi !== 'c') return no(sim, 'The asterisk is not on the center display. S1 aft.');
  if (!R.mark) return no(sim, 'The marker is not on him. Move it there first.');
  if (!seen(S)) return no(sim, 'Nobody there yet. Give the antenna a moment.');
  R.px = azOf(S, man(S)); R.pr = range(S);
  if (R.bug) R.lock = true; else R.bug = true;
}
/* what stands round the radar page: range, azimuth with its bars, PRF (142, 144) */
const page = (sim, S) => S.pg.c !== 'rdr' ? no(sim, 'That word is on the radar page. It is not up.') : !radarOn(S) ? no(sim, 'The radar has no power.') : S.sw.mms !== 'aa' ? no(sim, 'That one is right as it is.') : S.r.acm ? no(sim, 'In ACM the radar sets that itself.') : true;
export function rescale(sim, by) {
  const S = sim.S, R = S.r; if (page(sim, S) !== true) return;
  const to = SCALES[SCALES.indexOf(R.scale) + by]; if (!to) return no(sim, by > 0 ? '80 miles is the most it shows.' : '10 miles is the least it shows.');
  R.scale = to;
}
export const AROUND = {
  oCR1: sim => rescale(sim, 1), oCR2: sim => rescale(sim, -1),
  oCL3: (sim, S) => { if (page(sim, S) === true) S.r.az = S.r.az === 25 ? 60 : 25; },
  oCL5: (sim, S) => { if (page(sim, S) === true) no(sim, 'In TWS the bars go with the azimuth: 3 with 25 degrees, 2 with 60.'); },
  oCR5: (sim, S) => { if (page(sim, S) === true) S.r.prf = PRFS[(PRFS.indexOf(S.r.prf) + 1) % 3]; },
};
/* T2, pressed */
export function uncage(sim) {
  const S = sim.S;
  if (!smsOn(S)) return no(sim, 'The missiles have no power: ' + (wmmc(S) ? 'CMBT' : 'WMMC1 and WMMC2') + ' on the AAP panel.');
  if (S.sw.mms !== 'aa') return no(sim, 'No missile is chosen: T1 up, for AA.');
  if (!missile(S, 'pl5')) return no(sim, 'That is for the PL-5E II. It is not chosen.');
  if (downed(S)) return no(sim, 'He is down already.');
  if (inFlight(S)) return no(sim, 'One is on its way. Wait.');
  if (!looks(S)) return no(sim, 'The missile is not awake yet.');
  if (S.w.free) return no(sim, 'Its eye is free already.');
  S.w.free = true;
}
/* S8 */
export function nextType(sim) {
  const S = sim.S, w = S.w;
  if (S.sw.mms !== 'aa') return no(sim, 'It only chooses in the AA master mode: T1 up.');
  if (inFlight(S)) return no(sim, 'One is on its way. Wait.');
  if (w.gun) w.gun = false; else w.wpn = w.wpn === 'pl5' ? 'sd10' : 'pl5';    // from the gun back to the missile that was up
  w.menu = ''; w.fresh = true; w.free = w.held = false;
}
/* let go of him while the missile still needs your radar, and it flies past: whichever switch it was */
function letGo(sim) { const was = sim.S.r.lock; drop(sim.S); if (was) lost(sim); }
function lost(sim) {
  const s = inFlight(sim.S); if (!s || !s.go || s.t >= s.go) return;
  s.hit = false; sim.emit('Too early: the missile still followed your radar, and now it is lost. Lock him again for the next one.', 'warn');
}
export const mode = (sim, to) => { const S = sim.S; S.w.menu = ''; S.w.fresh = true; S.r.soi = 'c'; if (to !== 'aa') { S.w.free = S.w.held = false; intercept(sim); } };
export const silence = sim => { sim.S.r.tx = !sim.S.r.tx; letGo(sim); };

/* ---------------- who is out there ---------------- at: degrees off the nose on the glass; for the long one az */
const him = o => ({ type: 'mig29', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, radar: null, gone: null, ...o });
const SCENES = {
  lcos: { foe: { rng: 1.7 }, at: [9.4, 1], w: { wpn: 'pl5', at: { pl5: 1, sd10: 2 }, sight: 'SS', limiter: 'OFF' }, r: { tx: true } },
  ss: { foe: { rng: 1.7 }, at: [-9.4, 1], w: { wpn: 'pl5', at: { pl5: 1, sd10: 2 }, sight: 'LCOS', limiter: 'OFF' }, r: { tx: true } },
  pl5: { foe: { rng: 2.7, burner: true }, nose: 1.5, at: [13, -.5], w: { wpn: 'sd10' } },
  sd10: { foe: { rng: 38.5, v: 480, radar: 'search' }, nose: 1.5, az: 13, up: -900, w: { wpn: 'pl5' }, r: { scale: 20, az: 60, prf: 'AUTO' } },
  defend: { foe: { rng: 25, v: 480 }, nose: 2.5, az: 3, up: 6000, r: { tx: true, scale: 40 }, cm: { mode: 'auto', prog: 4 }, pg: { r: 'clnk' } },
  maddog: { foe: { rng: 13 }, nose: 1.5, az: 10.5, up: -900, tail: true, w: { wpn: 'pl5' }, r: { scale: 20 } },
};
export function scene(S) {
  const Q = SCENES[S.air.scene]; S.fight.foes = []; S.fight.shots = []; S.fight.trigger = 'trigger'; S.fight.bore = BORE; if (!Q) return;
  Object.assign(S.w, structuredClone(Q.w || {})); Object.assign(S.r, structuredClone(Q.r || {})); Object.assign(S.cm, Q.cm || {}); Object.assign(S.pg, Q.pg || {});
  const a = S.air, f = him(Q.foe); S.fight.foes = [f]; a.pitch = a.aoa = Q.nose || 3; a.home = { ias: a.ias, alt: a.alt, aoa: a.aoa };
  if (Q.at) { putOn(S, f, ...Q.at); f.hdg = a.hdg; } else { f.brg = a.hdg + Q.az; f.alt = a.alt + Q.up; f.hdg = f.brg + (Q.tail ? 0 : 180); }
}
/* You are flown: `bank` is held, and with it the heading comes round at the rate it does. */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air; a.to = { ias: a.home.ias, alt: a.home.alt, aoa: a.home.aoa + 1.8 * (1 / Math.max(.3, Math.cos(a.bank * RAD)) - 1), ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
}
const drift = (S, f, r, x, y, rate = 1.1) => turnsWith(S, f, r, { x, y, rate, wobble: .12 });
const past = (S, f, r, near) => { f.rng = Math.max(near, f.rng - S.air.tas / 3600 * r); };      // once he is burning you carry on past where it was
const READS = 16;                                                             // seconds: the step with his figures takes 13
const PLAY = {
  /* behind him with the gun. He flies on until the gun is ready and he is locked, and then he turns */
  gun(S, f, r) {
    const T = S.tac, fight = alive(f) && gunHot(S) && locked(S), side = S.air.scene === 'ss' ? -1 : 1; S.fight.chase = fight;
    fly(S, r, fight ? 48 : 0, fight ? { ias: 390 } : {});                      // to the right: there the sight hangs clear of the figures at the lower right
    if (!alive(f)) { past(S, f, r, .45); return; }
    f.burner = fight;
    if (fight) {
      const kt = Math.min(190, Math.max(0, f.rng - .2) * 1100 + 5); f.v = S.air.tas - kt; closes(S, f, r, { hold: .2, kt });
      const a = aim(S, f); turnsWith(S, f, r, { x: a.x, y: a.y, rate: 2.2, wobble: .2 });
    } else { f.v = S.air.tas - (f.rng > 1.02 ? 60 : 0); closes(S, f, r, { hold: 1, kt: 60 }); const bs = S.r.acm === 'bs'; drift(S, f, r, bs || S.r.lock ? 0 : side * 9.2, 1, 1.4); }
    T.good = fight && onHim(S) ? Math.min(4, T.good + r) : Math.max(0, T.good - r);
  },
  heat(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, .45); return; }
    if (inFlight(S)) { fly(S, r); f.v = S.air.tas - 70; closes(S, f, r, { hold: .5, kt: 70 }); f.bank = 0; return; }
    const ready = S.w.free && looks(S), hold = ready ? 1.2 : 1.8; if (ready) S.tac.on = true;                     // once you have turned toward him he stays near the circle
    fly(S, r, ready && !S.w.held ? 14 : 0);
    f.v = S.air.tas - (f.rng > hold ? 120 : 0); closes(S, f, r, { hold, kt: 120 });
    drift(S, f, r, ready ? .3 : S.tac.on ? 3 : 11, ready ? EYE + .05 : -.4, 1.5);
  },
  /* nose to nose, from far out. No nearer than this until you are ready for him: reading takes as long as it takes */
  long(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, 2.2); return; }
    const T = S.tac; if (S.r.lock) T.good += r;                               // locked, you fly on until his figures have been read, once: only then he comes into the circle
    const s = inFlight(S), az = azOf(S, f), hold = s ? 4 : !S.r.lock ? 28 : S.tac.in ? 9 : 25.5;
    S.tac.in = S.r.lock && (S.tac.in || inRing(S));
    f.hdg = f.brg + 180; closes(S, f, r, { hold }); fly(S, r, S.r.lock && (T.good > READS || s) && Math.abs(az) > .15 ? clamp(az * 9, -38, 38) : 0);
  },
  /* he shoots first: he searches, locks you, and lets one go. Not before everything is set up to meet it */
  defend(S, f, r, sim) {
    const T = S.tac, c = S.cm, turn = to => { const miss = off180(azOf(S, f) - to); fly(S, r, clamp(miss * 4, -74, 74), { ias: 430 }); };
    if (!alive(f)) {
      for (const s of inbound(S)) { s.hit = false; s.beat = { t: s.t, me: s.me.slice() }; }            // it needs his radar, and that is gone
      fly(S, r); past(S, f, r, 2);
      if (f.gone > 4 && !T.beaten) { S.fight.foes[0] = him({ type: f.type, rng: 26, v: 480, brg: S.air.hdg + 3, alt: S.air.alt + 6000, hdg: S.air.hdg + 183 }); Object.assign(T, { on: false, t: 0 }); sim.emit('He is down, but this one is about his missile. Here comes the next.', 'warn'); }
      return;
    }
    if (warned(S) && !f.radar) f.radar = 'search';
    if (!need(S, 'power hsd man chaff')) T.on = true;
    if (T.on) T.t += r;
    if (!T.beaten && f.radar === 'search' && T.t > 10) { f.radar = 'track'; T.t = 0; if (warned(S)) sim.emit('\u201cTracking! Tracking! Tracking!\u201d', 'warn'); }
    if (f.radar === 'track' && T.t > 8) { f.radar = 'launch'; T.t = 0; c.out = 0; launchAt(S, f, { kind: 'r27', tof: 40 }); }
    const s = f.radar === 'launch' ? S.fight.shots.filter(o => o.at_me).at(-1) : null, says = s ? dodge(S, s, { decoys: c.out, need: NEEDED, beam: 22 }) : null;
    if (says === 'beaten') { f.radar = 'search'; T.beaten = true; T.t = 0; sim.emit('It has lost you: it goes for the chaff and falls behind.', 'good'); }
    if (says === 'hit') { sim.emit(offAbeam(S) > 22 ? 'That one would have had you: you were not across him yet. He shoots again.' : 'That one would have had you: not enough chaff. He shoots again.', 'bad'); f.radar = 'track'; T.t = 4; }
    if (T.beaten ? T.t > 5 : s && s.t > 11) turn(T.beaten ? 0 : 90); else fly(S, r);
    if ((S.r.lock || S.r.bug) && Math.abs(azOf(S, f)) > 60) drop(S);                                  // the antenna does not go that far round (144)
    f.hdg = f.brg + 180; closes(S, f, r, { hold: s || T.beaten ? 11 : 17, kt: Math.abs(azOf(S, f)) > 60 ? 380 : 820 });
  },
  /* behind him, no lock. He is off to one side until the circle has opened: then you turn, and he slides into it */
  mad(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, 2); return; }
    const T = S.tac, s = inFlight(S), az = azOf(S, f), mine = held(S); if (mine && sure(S)) T.good += r; if (!mine && !s) T.good = 0;
    f.v = S.air.tas - 264; f.hdg = f.brg; closes(S, f, r, { hold: s ? 3 : !mine ? 10.6 : 5, kt: 264 });
    fly(S, r, (T.good > 5 || s) && Math.abs(az) > .15 ? clamp(az * 6, -30, 30) : 0);
  },
};

/* ---------------- a moment of it ---------------- */
function gun(S, r) {
  const w = S.w, G = S.fight.gun, f = man(S), fires = (w.burst > 0 || w.limiter === 'OFF' && S.sw.trigger === 'in') && gunHot(S);
  if (w.feed > 0) { w.feed = Math.max(0, w.feed - r); if (!w.feed) w.loaded = true; }
  gunTick(S, f, r, fires, { rate: RATE, need: NEED, rounds: DRUM });
  w.burst = Math.max(0, w.burst - r);
  /* a burst can be over before its first round is there: what is still in the air counts when it arrives */
  if (G.on) { w.fired += r; w.late = 0; return; }
  if (!w.fired) return;
  w.late += r; const T = f ? timeTo(f.rng * FT) : 0;
  if (!alive(f) || w.late >= T || f.rng * FT > 5000) { w.fired = 0; return; }
  if (w.fired + w.late < T) return;
  G.hits += RATE * r * .42 * Math.exp(-((offBy(S, f) / (36 * .42 + f.rng * FT * .004)) ** 2));
  if (G.hits > NEED / 3) f.smoke = true;
  if (G.hits >= NEED) { shootDown(f); w.fired = 0; }
}
export function fight(sim, dt, real) {
  const S = sim.S, k = S.air.scene, f = man(S), r = real;
  S.w.fresh = false; if (r > 0) chaff(sim, r);
  if (S.r.lock && !transmits(S)) { drop(S); lost(sim); }
  if (S.r.bug && !S.r.lock && !transmits(S)) drop(S);
  if (S.r.acm && !fights(S)) S.r.acm = '';
  if (!(r > 0) || !f) { S.fight.chase = false; gun(S, r); return; }
  const was = f.gone;
  if (k === 'lcos' || k === 'ss') PLAY.gun(S, f, r); else if (k === 'pl5') PLAY.heat(S, f, r); else if (k === 'maddog') PLAY.mad(S, f, r); else if (k === 'defend') PLAY.defend(S, f, r, sim); else PLAY.long(S, f, r);
  if (S.w.feed < 0 && (S.w.feed = Math.min(0, S.w.feed + r / 8)) === 0) { S.w.feeds = 0; sim.emit('FEED works three times again: the trainer has put new charges in.', 'warn'); }
  hunt(S, r); S.w.held = has(S); gun(S, r); fightTick(S, dt, r);
  if (rounds(S) || f.gone !== null) S.w.dry = 0; else if ((S.w.dry += r) > 2) refill(sim);
  if (was === null && f.gone !== null) { drop(S); sim.emit('Hit. He goes down burning.', 'good'); }
}
/* a high tone when the PL-5 has him (366), and a fast high beep while his missile comes (385). For a lock the guide has a voice instead: "Tracking!" */
export const tone = S => fired(S) ? 'guides' : has(S) ? 'lock' : null;
