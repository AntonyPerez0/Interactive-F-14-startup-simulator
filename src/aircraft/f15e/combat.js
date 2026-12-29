/* ============================================================
   F-15E STRIKE EAGLE · THE FIGHT
   What hangs on the jet and which of it is up, the seekers, the radar, and who is out there. The HUD, the radar page, the armament
   page and the warning receiver only read what is kept here, and all of them read the same man in S.fight.
   What each switch does and where the marks are is from Chuck's F-15E guide: the switches on stick and throttle 241 to 259, the radar's
   auto acquisition 281 and 306 to 316, its track while scan 291 to 305, the gun 692 to 707, the AIM-9 709 to 721, the AIM-7 722 to 731,
   the AIM-120 732 to 755, the warning receiver and the dispenser 761 to 772.

   S.mm   the master mode, of systems.js        S.cmd  the display that the castle switch has taken, 'L', 'R', 'C' or ''
   S.w    the stores: what hangs where, the missile that is up in each group, its cooling, and `free`: 0 caged, -1 uncaged with nobody
          to look at, or one more than the number of the man it holds. The gun's rate and its sight, FNL or GDS
   S.r    the radar: how it searches (`sub`), its range, the acquisition symbol, what it has seen, and who is locked (`bug`, -1 for nobody). Track while scan
          is `tws`, the name of its pattern: then `bug` is the first target, the star, and `sdt` are the others it follows, the small squares
   S.cm   chaff and flares: what is left, how many of a program are still to come, and how much chaff went since he shot
   S.tac  how far the drill has got: which of them is flown is S.air.scene, and SCENES has them

   Everybody else imports these from systems.js, which hands them on.
   ============================================================ */
import { fightTick, gunTick, turnsWith, closes, closure, aspect, glass, putOn, aim, offBy, launch, launchAt, dodge, funnel, azOf, elOf, bullet, timeTo, off180 } from '../kit/fight.js';
import { go, page } from './displays.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, FT = 6076.12;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, P2 = p => p && [r2(p.x), r2(p.y)];

/* ---------------- the stores ----------------
   the wing's four rails from the left, and under the conformal tanks two in front and two behind. `side` and the rest: feet right, up and forward of the eye */
export const RAILS = {
  lo: { at: [-14.5, -5, -6] }, li: { at: [-11, -5, -6] }, ri: { at: [11, -5, -6] }, ro: { at: [14.5, -5, -6] },
  fl: { at: [-5, -7, -2], drop: true }, fr: { at: [5, -7, -2], drop: true }, rl: { at: [-5, -7, -14], drop: true }, rr: { at: [5, -7, -14], drop: true },
};
/* a straight line from one pair of figures to the next: miles, and what belongs to them */
const between = (list, v) => { const i = list.findIndex(([x]) => x >= v); if (i < 1) return list.at(i)[1]; const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + (q - p) * (v - a) / (b - a); };
/* seconds that an AIM-7 and an AIM-9 are given at so many miles: read off the guide's HUD pictures, pages 715 to 730 */
const AIM7 = [[0, 1], [8.8, 15], [11.8, 21], [22.7, 55], [26.7, 72], [40, 128]], AIM9 = [[0, 1], [.5, 9], [.7, 16], [1, 24], [7.6, 63], [7.9, 79], [10, 90]];
/* `rail`: the order in which they go. The first of each is the guide's (pages 710, 714, 724, 734), the rest is the other side in turn */
export const MSL = {
  V: { name: '120V', group: 'mrm', hud: n => `A${n}V MS`, kind: 'aim120', rail: ['li', 'ri', 'rl', 'rr', 'lo', 'ro'], tof: r => 1.6 * r + .8 },
  S: { name: '7M', group: 'mrm', hud: n => `M${n}M MS`, kind: 'aim7', rail: ['fl', 'fr'], tof: r => between(AIM7, r) },
  M: { name: '9M', group: 'srm', hud: n => `S${n}M`, kind: 'aim9m', rail: ['ro', 'lo', 'ri', 'li'], tof: r => 1.5 + 3.1 * r },
  P: { name: '9P', group: 'srm', hud: n => `S${n}P`, kind: 'aim9p', rail: ['lo', 'ro', 'li', 'ri'], tof: r => 1.5 + 3.2 * r },
};
export const GUN = 510, RATE = { HIGH: 6000, LOW: 4000 };
/* as the worksheet of the start has it, and as the guide's pictures of the weapons do: two under the front, two under the back, four on the wings */
const PARKED = { lo: 'V', li: 'M', ri: 'M', ro: 'V' }, LOAD = { fl: 'S', fr: 'S', lo: 'M', li: 'V', ri: 'V', ro: 'M', rl: 'V', rr: 'V' };

export const arms = () => ({
  cmd: '',
  w: { load: { ...PARKED }, typ: { mrm: 'V', srm: 'M' }, rate: 'HIGH', sight: 'fnl', cold: 0, free: 0 },
  r: { sub: 'rws', rng: 40, bug: -1, cur: { x: 0, r: 20 }, go: -1, p: {}, t: 0, lockT: 0, tws: '', sdt: [], out: [], auto: true, at: 0 },
  cm: { ch: 120, fl: 60, left: 0, t: 0, out: 0 },
  tac: { on: false, burst: 0, t: 0, read: 0, gds: false, shot: false, beaten: false },
});

/* ---------------- what is up ---------------- */
export const armed = S => S.power && S.sw.masterArm === 'arm';
export const typeOf = S => S.w.typ[S.sw.wpnSel] || null;                    // null with the gun up
export const left = (S, k = typeOf(S)) => k ? MSL[k].rail.filter(n => S.w.load[n] === k) : [];
export const station = S => left(S)[0] || '';
export const rounds = S => GUN - Math.floor(S.fight.gun.fired);
export const gunUp = S => S.sw.wpnSel === 'guns' && S.mm !== 'ag';
export const gunHot = S => gunUp(S) && armed(S) && S.fight.gun.fired < GUN;
export const weaponWord = S => typeOf(S) ? MSL[typeOf(S)].hud(left(S).length) : String(rounds(S));
export const mslReady = S => S.mm === 'aa' && armed(S) && left(S).length > 0;

/* ---------------- the radar ---------------- */
export const radarOn = S => S.power && ['on', 'emerg'].includes(S.sw.radarPwr);
const alive = f => !!f && f.gone === null;
export const target = S => alive(S.fight.foes[S.r.bug]) ? S.fight.foes[S.r.bug] : null;
export const locked = S => !!target(S);
export const commanded = S => !!S.cmd && page(S, S.cmd) === 'aardr';
/* Where it looks when it locks by itself, in degrees of the gun cross (the nose, W, is two degrees under it), and from where to where in miles.
   Pages 281 and 306 to 316 */
export const AUTO = {
  gun: { x: 0, y: -2, w: 30, h: 10, from: .5, to: 15 }, ss: { x: 0, y: -5.9, w: 10, h: 10, from: .08, to: 10 }, bst: { x: 0, y: -2, r: 2, from: .08, to: 10 },
  lr: { x: 0, y: -2, r: 1.25, from: .5, to: 40 }, vts: { x: 0, y: 28, w: 3.75, h: 25, from: .08, to: 10 },
};
const within = (S, f, k = S.r.sub) => { const a = AUTO[k]; if (!a || !alive(f) || f.rng < a.from || f.rng > a.to) return false; const g = glass(S, f); return a.r ? Math.hypot(g.x - a.x, g.y - a.y) < a.r : Math.abs(g.x - a.x) < a.w && Math.abs(g.y - a.y) < a.h; };
/* the range on the page: with a lock the smallest that holds him, looking for somebody what belongs to the way it looks */
export const scale = S => { const f = target(S); return f ? [10, 20, 40, 80].find(v => f.rng < v && (!S.r.tws || v >= S.r.rng)) || 160 : { gun: 20, ss: 10, bst: 10, vts: 10 }[S.r.sub] || S.r.rng; };
const ready = (S, i) => S.r.p[i] && alive(S.fight.foes[i]);
/* Track while scan, page 292: how far to each side it looks. The middle is always between those it follows */
const WIDE = { '3HDT': 15, '2HDT': 15, '4TWS': 15, '2TWS': 30 };
const middle = S => { const a = [S.r.bug, ...S.r.sdt].map(i => azOf(S, S.fight.foes[i])); return clamp((Math.min(...a) + Math.max(...a)) / 2, -45, 45); };
const rest = S => S.fight.foes.map((f, i) => i).filter(i => i !== S.r.bug && alive(S.fight.foes[i]));
/* who is under the acquisition symbol, -1 for nobody */
export const under = S => S.fight.foes.findIndex((f, i) => ready(S, i) && Math.abs(S.r.p[i].az - S.r.cur.x) < 3 && Math.abs(S.r.p[i].r - S.r.cur.r) < 2.5);
/* his aspect as the jet writes it, in tens of degrees: H nose to nose, T his tail, 3L his left side from thirty degrees off the tail */
export const aspectWord = (S, f) => { const n = Math.round(aspect(S, f) / 10), side = off180(f.hdg - f.brg) >= 0 ? 'R' : 'L'; return n === 0 ? 'T' : n === 18 ? 'H' : n + side; };
const height = f => { const n = Math.round(f.alt / 100); return Math.floor(n / 10) + '-' + n % 10; };

/* ---------------- how far they go ----------------
   Miles: the marks beside the range scale, read off the guide's HUD pictures. The triangle, the ring, the thick bar, the golf tee, and the
   bracket from `run` down to `min`; an AIM-9 has neither of the first two, and one more bar under its bracket */
export const RANGE = {
  V: { aero: 26, opt: 20, pi: 12.5, turn: 14.5, run: 5.8, min: .7 },         // he comes at you, 5000 to 20,000 ft
  S: { aero: 28.5, opt: 21.8, pi: 13.7, turn: 11.3, run: 4.4, min: 1.7 },
  M: { pi: 4.6, run: 1.8, min: .55, bar: .3 }, P: { pi: 4.6, run: 1.8, min: .55, bar: .3 },      // from behind him
};
const reachOf = S => { const q = MSL[typeOf(S)]; return q ? RANGE[typeOf(S)] : null; }, farthest = z => z.aero || z.run;
const alone = nm => Math.max(1, Math.round((nm - 9.6) * 2.63));              // seconds until an AIM-120 looks for itself: 83 at 41.2 miles, 4 at 11.1, in the same pictures
/* the big circle round the W, in degrees: the dot has to be in it */
export const circle = (S, f) => typeOf(S) === 'S' ? between([[0, 5.95], [12, 5.95], [22.7, 5.6], [26.7, 3], [40, 1.7]], f.rng) : f.rng <= RANGE.V.aero ? 5.95 : clamp(5.95 - (f.rng - RANGE.V.aero) * .28, 1.7, 5.95);
/* the steering dot: over him, and a little higher, for the climb it starts with */
export const dot = S => { const f = target(S); if (!f) return null; const g = glass(S, f), up = heat(S) ? Math.min(5, .4 + .58 * f.rng) : 1.6; return { x: clamp(g.x + (heat(S) ? .4 : 0), -9, 9), y: clamp(g.y + up, -13, 3) }; };
export const steered = S => { const d = dot(S), f = target(S); return !!d && (heat(S) || Math.hypot(d.x, d.y + 2) < circle(S, f)); };
/* The star or the triangle under his box, and the lights on the canopy bow: master arm, a lock, the range and the dot (pages 729 and 739). For an AIM-9 the guide
   does not say when it comes: at 1.0 nm it is there with him still outside the seeker's circle (718), at 0.7 nm caged it is missing and uncaged it is there (719).
   Here it is there inside the bracket, and the shot goes by the tone and not by it. It stays on with a missile under way (720, 730, 740), so a second one may go */
export const canShoot = S => { const f = target(S), z = reachOf(S); return !!z && mslReady(S) && !!f && f.rng <= farthest(z) && f.rng >= z.min && steered(S); };
export const inbound = (S, i) => S.fight.shots.find(o => !o.at_me && !o.blind && o.foe === i && o.t < o.tof);
const mine = S => S.fight.shots.filter(o => !o.at_me), last = S => mine(S).at(-1);
/* nobody of them flies any more: there was somebody, and he is down */
const finished = S => S.fight.foes.length > 0 && !S.fight.foes.some(alive);
/* shot at, or down already, whatever did it: what comes before the shot in a drill has no more to say then */
export const shots = S => Math.max(mine(S).filter(o => !o.blind).length, finished(S) ? 1 : 0);
/* it looks for itself. An AIM-7 never does, and nobody waits for that */
const onItsOwn = s => s.go === undefined || s.t >= s.go || s.t >= s.tof;
export const active = S => { const s = last(S); return !!s && onItsOwn(s); };
export const toActive = S => { const s = last(S); return s && s.go !== undefined ? Math.max(0, Math.ceil(s.go - s.t)) : 0; };
export const toHit = S => { const s = last(S); return s ? Math.max(0, Math.ceil(s.tof - s.t)) : 0; };
/* The seconds on HUD and radar page: what the next one would need, and under it the one that is on its way. S for an AIM-9, T for an AIM-7;
   an AIM-120 has the seconds until it looks for itself, and an M once it does */
const two = n => String(Math.round(n)).padStart(2);
const seconds = S => {
  const f = target(S), k = typeOf(S), s = f && (inbound(S, S.r.bug) || S.fight.shots.findLast(o => !o.at_me && o.kind === 'aim120' && o.t < o.tof)); if (!f || !k) return ['', ''];
  return [k === 'V' ? f.rng <= 41 ? ' ' + two(alone(f.rng)) : '' : k === 'S' ? 'T' + two(between(AIM7, f.rng)) : 'S' + two(between(AIM9, f.rng)),
    !s || s.kind.startsWith('aim9') ? '' : s.kind === 'aim7' ? 'T' + two(Math.ceil(s.tof - s.t)) : s.t < s.go ? ' ' + two(Math.ceil(s.go - s.t)) : 'M' + two(Math.ceil(s.tof - s.t))];
};

/* ---------------- a heat seeker ----------------
   MASTER ARM cools it, and it wants 25 seconds (page 710). Caged it looks a little under the W, or at it. A low growl while it sees nobody warm, a high
   tone when it does. The button on the stick uncages it: then it holds him by itself, or, with nobody there, wanders until it is caged again. */
export const COLD = 25;
const CAGED = { M: { x: 0, y: -2.65 }, P: { x: 0, y: -2 } }, EYE = .85, WARM = 2.6;        // degrees round its middle, and miles from behind
export const heat = S => { const q = MSL[typeOf(S)]; return !!q && q.group === 'srm' && S.mm === 'aa' && left(S).length > 0; };
export const cooling = S => armed(S) && S.w.cold < COLD ? Math.ceil(COLD - S.w.cold) : 0;
const cooled = S => armed(S) && !cooling(S);
export function seeker(S) {
  if (!heat(S)) return null;
  const w = S.w, f = w.free > 0 ? S.fight.foes[w.free - 1] : null, at = CAGED[typeOf(S)];
  if (alive(f)) return { ...glass(S, f), on: f, held: true };
  if (w.free < 0) return { x: 3.4 * Math.sin(S.t * .61), y: -5.4 + 5.6 * Math.sin(S.t * .43 + 2), on: null, held: false };
  const on = cooled(S) && S.fight.foes.find(q => { if (!alive(q) || q.rng > WARM || aspect(S, q) > 100) return false; const g = glass(S, q); return Math.hypot(g.x - at.x, g.y - at.y) < EYE; }) || null;
  return { ...at, on, held: false };
}
export const tone = S => { const k = armed(S) ? seeker(S) : null; return !k ? null : k.on ? 'lock' : 'growl'; };
export const sees = S => { const k = seeker(S); return !!k && !!k.on; };
export const holds = S => { const k = seeker(S); return !!k && k.held; };

/* ---------------- the gun ----------------
   FNL, the funnel, always; GDS only while the radar has him. The middle of the reticle is where the rounds are at his range */
export const sight = S => gunUp(S) ? locked(S) ? S.w.sight : 'fnl' : '';
const FAR = 5000, WING = 40;                                                // ft: as far as the funnel goes, and the wingspan it is as wide as at every range (page 696)
const reach = f => Math.min(f.rng * FT, FAR);

/* ---------------- where the HUD has its marks ---------------- */
const inHud = p => p.x > -10.3 && p.x < 14 && p.y < 4 && p.y > -14.2;
export function marks(S) {
  const f = target(S), g = f && S.mm === 'aa' ? glass(S, f) : null, k = seeker(S), M = { box: null, pipper: null, sees: null, locked: false, tracking: false };
  if (g && inHud(g)) M.box = g;
  if (k) { M.sees = { x: k.x, y: k.y }; M.locked = k.held; }
  if (f && S.mm === 'aa' && gunUp(S)) { M.pipper = bullet(S, timeTo(reach(f))); M.tracking = f.rng * FT < FAR; }
  return M;
}
/* All that the HUD shows in A/A, in degrees of the gun cross, as plain values: instruments/aa.js draws it */
export function airPicture(S) {
  const a = S.air, f = target(S), M = marks(S), k = typeOf(S), gun = gunUp(S), d = { gun: gun ? 1 : 0, says: weaponWord(S), sight: sight(S).toUpperCase() };
  /* the path: straight down the glass from the cross to where it meets the way he goes over the ground */
  const path = Math.atan2(a.vs / 60, Math.max(60, a.tas * 1.688)) / RAD; d.path = r2(clamp((path - a.pitch) / Math.max(.3, Math.cos(a.bank * RAD)), -12.4, 1));
  if (gun) {
    d.fire = S.fight.gun.on ? 1 : 0;
    if (sight(S) === 'fnl') d.funnel = funnel(S, WING, 830, FAR, 12).map(p => [r2(p.x), r2(p.y), r2(p.half)]);
    if (!f) d.pips = [1000, 2250, 4000].map(r => P2(bullet(S, timeTo(r))));
    else { d.ret = P2(M.pipper); if (S.w.sight === 'gds') { const e = bullet(S, timeTo(3000)), l = Math.max(.5, Math.hypot(e.x, e.y)); d.gds = [r2(Math.min(1, f.rng * FT / 12000)), r2(e.x / l), r2(e.y / l)]; } }
  }
  /* the seeker: what it can see at all without the radar, and where it looks */
  const eye = seeker(S);
  if (eye) { d.eye = P2(eye); if (S.w.free) d.unc = 1; if (!f && k === 'M' && !eye.held) d.view = 1; }
  if (!f) { if (AUTO[S.r.sub] && radarOn(S)) d.look = S.r.sub; else if (k === 'V' && left(S).length) d.dog = 1; return d; }
  Object.assign(d, { box: P2(M.box), alt: height(f), asp: aspectWord(S, f), rng: r1(f.rng), at: r2(f.rng), scale: scale(S), vc: closure(S, f) });
  if (!k || !left(S).length) return d;
  const u = off180(f.hdg - f.brg) * RAD; d.tail = [r2(Math.sin(u)), r2(Math.cos(u))];
  Object.assign(d, { dot: P2(dot(S)), sec: seconds(S), zone: RANGE[k], shoot: canShoot(S) ? k === 'S' ? 2 : 1 : 0 });
  if (!eye) { d.ring = r2(circle(S, f)); d.dash = k === 'V' ? 1 : 0; }
  else { if (k === 'M') d.ring = 2; if (f.rng * FT < 12000) d.near = r2(f.rng * FT / 12000); }
  return d;
}
const LOOKS = { gun: 'radar in GUNS', ss: 'Supersearch', bst: 'Boresight', lr: 'long range Boresight', vts: 'Vertical Scan' };
export const airSays = d => [d.sight || d.says, d.gun ? d.says + ' rounds' : '', d.unc ? 'UNC' : '', d.rng !== undefined ? `locked, ${d.rng.toFixed(1)} nm, ${d.asp}, closing ${d.vc} kt` : LOOKS[d.look] || '',
  d.ring && !d.eye ? `dot ${Math.hypot(d.dot[0], d.dot[1] + 2) < d.ring ? 'inside' : 'outside'} the circle` : '', d.sec && (d.sec[1] || d.sec[0]) ? (d.sec[1] || d.sec[0]).trim() + ' SEC' : '', d.shoot ? ['', 'SHOOT star', 'SHOOT triangle'][d.shoot] : '', d.fire ? 'firing' : ''].filter(Boolean).join(', ');

/* ---------------- the radar page ---------------- */
const three = n => String(((Math.round(n) % 360) + 360) % 360).padStart(3, '0');
export function radarPicture(S, D) {
  const a = S.air, R = S.r, f = target(S), live = radarOn(S), auto = AUTO[R.sub], st = live ? 'on' : S.sw.radarPwr === 'emerg' ? 'off' : S.sw.radarPwr;
  const d = { st, tas: Math.round(a.tas), bank: Math.round(a.bank), pitch: Math.round(a.pitch), cmd: S.cmd === D ? 1 : 0, range: scale(S), sweep: live && !f ? Math.floor(S.t * 4) % 24 : 12, word: '', see: [], hdg: three(a.hdg), foot: '' };
  if (!live) return d;
  const bar = Math.floor(S.t / 1.4) % 6 + 1;
  if (!f) {
    d.word = { gun: bar + ' GUN', ss: bar + ' SS', bst: 'BST', lr: 'LR BST', vts: 'VTS' }[R.sub] || '3 HI';
    const x = auto ? 0 : R.cur.x, r = auto ? d.range / 2 : R.cur.r, up = r * FT * Math.tan(10 * RAD), k = v => v < -9000 ? '--' : String(Math.round(v / 1000));
    Object.assign(d, { hdg: three(a.hdg + x), foot: String(Math.round(r)), acq: [r1(x), r1(r)], acqAlt: [k(a.alt + up), k(a.alt - up)], scan: R.sub === 'gun' ? 30 : auto ? 10 : 60 });
    d.see = Object.entries(R.p).filter(([i]) => alive(S.fight.foes[i])).map(([, p]) => [r1(p.az), r1(p.r), Math.cos((p.hdg - a.hdg) * RAD) > 0 ? 1 : 0, Math.round(p.alt / 1000)]);
    return d;
  }
  const turn = off180(f.hdg - a.hdg) * RAD;
  Object.assign(d, { word: gunUp(S) ? 'GUN' : 'HI', gun: gunUp(S) ? 1 : 0, hdg: three(f.brg), foot: String(Math.round(f.rng)), lock: [r1(azOf(S, f)), r2(f.rng)], dir: [r2(Math.sin(turn)), r2(-Math.cos(turn))], data: [Math.round(f.v), aspectWord(S, f), Math.round(((f.brg % 360) + 360) % 360)], alt: height(f), vc: closure(S, f) });
  if (R.by === 'auto') d.on = 1; else if (R.cur.r < d.range) d.acq = [r1(R.cur.x), r1(R.cur.r)];
  /* track while scan: the others it follows, those it only sees, where it looks from and to, and how high that is where the first one is */
  if (R.tws) {
    const c = middle(S), w = WIDE[R.tws], to = q => { const u = off180(q.hdg - a.hdg) * RAD; return [r2(Math.sin(u)), r2(-Math.cos(u))]; }, el = Math.atan2(f.alt - a.alt, f.rng * FT) / RAD, up = v => Math.round((a.alt + f.rng * FT * Math.tan((el + v) * RAD)) / 1000);
    Object.assign(d, { word: R.tws, tws: 1, auto: R.auto ? 1 : 0, rim: [r1(c - w), r1(c + w)], high: [up(3.6), up(-3.6)], sweep: Math.floor(S.t * 4) % 24, acq: R.cur.r < d.range ? [r1(R.cur.x), r1(R.cur.r)] : null,
      sdt: R.sdt.filter(i => alive(S.fight.foes[i])).map(i => { const q = S.fight.foes[i]; return [r1(azOf(S, q)), r2(q.rng), ...to(q), Math.round(q.alt / 1000)]; }),
      see: rest(S).filter(i => !R.sdt.includes(i) && R.p[i]).map(i => [r1(R.p[i].az), r1(R.p[i].r)]) });
  }
  const m = typeOf(S);
  if (m && left(S).length) { const p = dot(S); Object.assign(d, { dot: [r1(p.x), r1(p.y + 2)], sec: seconds(S), shoot: canShoot(S) ? m === 'S' ? 2 : 1 : 0, zone: RANGE[m] }); if (!heat(S)) { d.ring = r2(circle(S, f)); d.dash = m === 'V' ? 1 : 0; } }
  return d;
}
export const radarSays = d => 'A/A radar' + (d.st !== 'on' ? ', ' + d.st.toUpperCase() : `, ${d.word}, ${d.range} nm` + (d.lock ? `, locked at ${d.lock[1].toFixed(1)} nm` + (d.sdt && d.sdt.length ? `, ${d.sdt.length} more followed` : '') + (d.see.length ? `, ${d.see.length} only seen` : '') + (d.shoot ? ['', ', SHOOT star', ', SHOOT triangle'][d.shoot] : '') + (d.tws ? d.auto ? ', AUTO boxed' : ', AUTO not boxed' : '') : d.see.length ? `, contact at ${d.see[0][1].toFixed(0)} nm` + (Math.abs(d.see[0][0] - d.acq[0]) < 3 && Math.abs(d.see[0][1] - d.acq[1]) < 2.5 ? ', symbol on it' : '') : ', nothing about') + (d.cmd ? ', in command' : ''));

/* ---------------- the armament page ---------------- state over each missile, and which goes next */
export function storesPicture(S) {
  const next = S.mm === 'aa' ? station(S) : '', ok = !!next && mslReady(S);
  /* an AIM-7 that is up has MRM over it, and so has the other one; the rest say RDY, and only the one that is next (pages 710 to 734) */
  const says = n => ok && S.w.load[n] === 'S' && typeOf(S) === 'S' ? 'MRM' : ok && n === next ? 'RDY' : 'STBY';
  return { load: Object.fromEntries(Object.entries(S.w.load).map(([n, k]) => [n, [MSL[k].name, says(n)]])), next, mrm: S.sw.wpnSel === 'mrm' ? 1 : 0, rate: S.w.rate, rounds: rounds(S), aa: S.mm === 'aa' ? 1 : 0, cft: S.load === 'aa' ? 1 : 0 };
}
export const storesSay = d => `A/A combat, gun ${d.rate}, ${d.rounds} rounds, ` + (d.next ? d.load[d.next].join(' ') : 'all STBY');

/* ---------------- what is still wrong ----------------
   The first switch that a step needs to be somewhere else, for `first` in the sheet; '' when nothing is. Deepest first: without current nothing else helps. */
const current = S => { for (const k of ['L', 'R']) { const id = ['gen', 'engMaster', 'throttle'].map(n => n + k).find((n, i) => S.sw[n] === 'off'); if (id) return id; } return ''; };
const at = (id, v) => S => S.sw[id] === v ? '' : id;
const kind = k => S => typeOf(S) === k || !left(S, k).length ? '' : 'boat';
const NEEDS = {
  pw: S => S.power ? '' : current(S), gun: at('wpnSel', 'guns'), hud: S => S.sw.hudPwr === 'off' ? 'fHud' : '',
  aa: S => S.mm === 'aa' ? '' : 'fAa', arm: at('fArm', 'arm'), srm: at('wpnSel', 'srm'), mrm: at('wpnSel', 'mrm'), on: at('radarPwr', 'on'),
  M: kind('M'), P: kind('P'), S: kind('S'), V: kind('V'),
  pacs: S => go(S, 'L', 'aacmbt', 'f'), rdr: S => go(S, 'R', 'aardr', 'f'), cmd: S => commanded(S) || locked(S) ? '' : 'castle',
  cage: S => S.w.free < 0 ? 'nwsBtn' : '',                                   // uncaged with nobody in front of it, it finds nobody any more
  ss: S => locked(S) || S.r.sub === 'ss' || S.r.sub === 'bst' ? '' : 'autoAcq', bst: S => locked(S) || S.r.sub === 'bst' ? '' : 'autoAcq',
  /* any way of searching that locks by itself. GUNS wants him half a mile off at least */
  auto: S => locked(S) || S.r.sub === 'gun' && S.fight.foes[0].rng >= AUTO.gun.from || ['ss', 'bst', 'lr'].includes(S.r.sub) || finished(S) ? '' : 'autoAcq', gds: S => !locked(S) || S.w.sight === 'gds' ? '' : 'coolie',
  rws: S => locked(S) || S.r.sub === 'rws' ? '' : 'autoAcqIn', over: S => locked(S) || under(S) >= 0 || !S.fight.foes.some(alive) ? '' : 'tdcSlew',
  lock: S => locked(S) || !S.fight.foes.some(alive) ? '' : under(S) >= 0 ? 'tdcPress' : 'tdcSlew',
  /* two of them: track while scan, the other one followed as well, and the star on the one that nothing is on its way to */
  tws: S => !locked(S) || S.r.tws || !rest(S).length ? '' : 'autoAcq',
  two: S => { const o = rest(S); return !o.length || o.some(i => S.r.sdt.includes(i)) ? '' : !commanded(S) ? 'castle' : o.includes(under(S)) ? 'tdcPress' : 'tdcSlew'; },
  step: S => fresh(S) || !rest(S).some(i => free(S, i)) ? '' : 'coolie',
  tews: S => go(S, 'R', 'tews', 'f'),
};
export function need(S, list) { for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; if (k === 'pw' && !S.power) return ''; } return ''; }
/* All of it is as it has to be. A step is done only while its own `first` has nothing to say, or it would tick itself off with a switch wrong */
export const set = (S, list) => S.power && !need(S, list);
/* the switches are right again and only the engines are not there yet */
export const winding = S => !S.power && !current(S) ? 'The engines are winding up. The current comes back with them.' : '';
/* what the steps ask: a contact on the page, the nose nearly on him with the dot well inside, and why the shot has to wait, in words, while no switch is wrong */
export const seen = S => S.fight.foes.some((f, i) => ready(S, i));
export const onto = S => { const f = target(S); return !!f && steered(S) && Math.abs(azOf(S, f)) < 2; };
export const coolWait = (S, list) => shots(S) || !set(S, list) || !cooling(S) ? '' : `The seeker is cooling: ${cooling(S)} s.`;
export const toneWait = (S, list) => shots(S) || !set(S, list) || sees(S) ? '' : coolWait(S, list) || 'Bringing him into the small circle.';
/* the gun: he is where the rounds go, and near enough for his wings to fill the funnel */
export const framed = S => { const f = S.fight.foes[0]; return !!f && (!alive(f) || f.rng * FT < 1900 && offBy(S, f) / (f.rng * FT) / RAD < .7); };
export const gunWait = S => framed(S) ? '' : S.fight.foes[0].rng * FT < 1900 ? 'Bringing him in.' : `Closing: ${Math.round(S.fight.foes[0].rng * 60.76)}00 ft.`;
/* One that went blind is no use: he still flies and nothing is on its way to him. What it takes to shoot again, or '' */
/* With two of them: how many are down or as good as down, the one with the star still to be shot at, and what it takes until every one has his */
const free = (S, i) => alive(S.fight.foes[i]) && !inbound(S, i);
export const fresh = S => locked(S) && free(S, S.r.bug);
export const dealt = S => S.fight.foes.filter((f, i) => !free(S, i)).length;
export const both = S => S.r.sdt.length > 0 || dealt(S) > 0;
export const onOther = S => !!S.r.tws && rest(S).includes(under(S));
/* what is said while the last of them are under way: by who is left */
const flying = S => S.fight.foes.filter(alive).length;
export const bothWait = S => flying(S) > 1 ? 'Not active yet: keep them in front of you.' : 'One down. Keep the other in front of you.';
export const lastWait = S => flying(S) > 1 ? 'On their way.' : 'On its way.';
export const allActive = S => S.fight.foes.every((f, i) => { const s = inbound(S, i); return !alive(f) || !!s && onItsOwn(s); });
/* until then the missile still wants to hear from your radar, so without a lock he has to be locked again */
export const hold = S => !locked(S) && S.fight.foes.some((f, i) => { const s = inbound(S, i); return alive(f) && !!s && !onItsOwn(s); }) ? need(S, 'pw on aa rdr cmd rws lock') : '';
/* and with two of them, from the first shot to the second: the first may have gone blind, and then it is his turn again */
export const second = (S, list) => dealt(S) > 1 ? '' : need(S, list + ' tws two') || (dealt(S) ? need(S, 'step') : canShoot(S) ? 'pickle' : '');
export const toGo = (S, list) => !S.fight.foes.some((f, i) => free(S, i)) ? '' : need(S, list + ' rws lock') || (fresh(S) ? canShoot(S) ? 'pickle' : '' : need(S, 'tws two step'));
export const again = (S, list) => alive(S.fight.foes[0]) && !inbound(S, 0) ? need(S, list) || 'pickle' : '';

/* ---------------- letting go ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
const DOWN = 'He is down already. Nothing is left to shoot at.', DARK = 'Nothing happens: the jet has no current.';
export function release(sim) {
  const S = sim.S, k = typeOf(S), q = MSL[k], z = RANGE[k], hot = heat(S), T = target(S);
  if (!S.power) return no(sim, 'Nothing leaves the jet: it has no current.');
  if (S.air.ias < 100) return no(sim, 'Nothing leaves the jet on the ground.');
  if (finished(S)) return no(sim, DOWN);
  if (S.mm === 'ag') return no(sim, 'Nothing leaves the jet: this is A/G. Press A/A under the UFC.');
  if (!k) return no(sim, 'The gun is up, and it fires with the trigger. This button is for missiles: weapon select FORWARD or MIDDLE.');
  if (S.mm !== 'aa') return no(sim, 'Press A/A under the UFC first: then the HUD shows what the missile needs.');
  if (!armed(S)) return no(sim, 'Nothing leaves the jet: MASTER ARM is at SAFE.');
  if (!left(S).length) return no(sim, `No ${q.name} left. The boat switch forward goes to the other kind.`);
  let f = T;
  if (hot) {
    if (cooling(S)) return no(sim, `Not yet: the seeker is still warm. MASTER ARM cools it, ${cooling(S)} seconds more.`);
    f = seeker(S).on;
    if (!f) return no(sim, S.w.free < 0 ? 'No high tone: uncaged, the seeker looks anywhere but at him. Press the weapons button to cage it.' : (T && canShoot(S) ? 'The star alone is not enough. ' : '') + 'Only the low growl, so the missile sees nobody. Fly the small circle on to him and wait for the high tone.');
  } else if (!f) return no(sim, radarOn(S) ? 'Do not waste it: the radar has nobody locked.' : 'Do not waste it: the RADAR knob is not at ON, so nobody is locked.');
  if (S.fight.shots.some(o => !o.at_me && o.t < 1.5)) return no(sim, 'One has only just left the jet. Let it get clear.');
  const cue = k === 'S' ? 'No triangle under the target box' : 'No star under the target box';
  if (f.rng > (hot ? z.pi : farthest(z))) return no(sim, !T ? 'Too far to judge without a radar. Get closer behind him.' : hot ? `Too far for it: ${f.rng.toFixed(1)} nm. His mark has to come down past the thick bar on the range scale.` : `${cue}: too far, ${f.rng.toFixed(0)} nm. The mark has to come down to the triangle on the scale.`);
  if (f.rng < z.min) return no(sim, T ? cue + ': too near.' : 'Too near for it.');
  if (!hot && !steered(S)) return no(sim, cue + ': the dot is not inside the circle.');
  /* It goes the way the jet flies, and that is under the nose, which stands up: so it is seen low on the glass at first, below his box, with its smoke behind and under it (pages 720, 730, 740).
     Level with you it runs out, and only then up or down to him: kit/fight.js bends the end of the line */
  const n = station(S), path = Math.atan2(S.air.vs / 60, Math.max(60, S.air.tas * 1.688)) / RAD;
  const s = launch(S, { kind: q.kind, side: RAILS[n].at[0] < 0 ? -1 : 1, off: RAILS[n].at, tof: q.tof(f.rng), foe: f, ejected: q.group === 'mrm', at: { pitch: path - 3, el: Math.min(elOf(S, f), path - .25) } });
  if (k === 'V') s.go = Math.min(s.tof - 1, alone(f.rng));
  delete S.w.load[n]; S.w.free = 0;
  sim.emit({ V: 'Fox three.', S: 'Fox one.' }[k] || 'Fox two.', 'good');
  return true;
}
/* the button low on the stick: with an AIM-9 up it uncages the seeker, and cages it again (page 711) */
export function uncage(sim) {
  const S = sim.S, w = S.w;
  if (!heat(S)) return no(sim, S.air.ias < 60 ? 'On the ground it is for the nose wheel, which steers by itself here.' : !S.power ? DARK : finished(S) ? DOWN : S.mm !== 'aa' ? 'In the air this button uncages an AIM-9, and that only in A/A: press A/A under the UFC first.'
    : S.sw.wpnSel !== 'srm' ? 'In the air this button uncages an AIM-9, and none is up: weapon select MIDDLE.' : 'No AIM-9 of this kind is left to uncage. The boat switch forward goes to the other kind.');
  if (!w.free && finished(S)) return no(sim, DOWN);
  if (w.free) { w.free = 0; return; }
  if (!S.power) return no(sim, DARK);
  if (!armed(S)) return no(sim, 'The seeker is not cooled: MASTER ARM is at SAFE.');
  if (cooling(S)) return no(sim, `Not yet: the seeker is still warm. ${cooling(S)} seconds more.`);
  const k = seeker(S);
  if (k.on) { w.free = S.fight.foes.indexOf(k.on) + 1; return; }
  w.free = -1; no(sim, 'It has nobody to hold on to, so its circle wanders. The same button cages it again: then wait for the high tone first.');
}
export function squeeze(sim) {
  const S = sim.S;
  if (gunHot(S) && S.air.ias > 100) { S.tac.burst = 1.1; return; }           // a press is one burst, however short the click
  if (!S.power) no(sim, 'The gun does not fire: the jet has no current.');
  else if (S.air.ias <= 100) no(sim, 'The gun does not fire on the ground.');
  else if (S.mm === 'ag') no(sim, 'This is A/G. Press A/A under the UFC, or pull the weapon select switch AFT.');
  else if (!gunUp(S)) no(sim, 'The gun is not up: weapon select AFT.');
  else if (!armed(S)) no(sim, 'The gun does not fire: MASTER ARM is at SAFE.');
}

/* ---------------- the switches on stick and throttle ---------------- */
const drop = S => { Object.assign(S.r, { bug: -1, go: -1, lockT: 0, tws: '', sdt: [], out: [], auto: true, at: 0 }); };
/* the star goes to number i, and he who had it becomes one of the others */
const star = (S, i) => { const R = S.r; R.sdt = R.sdt.filter(n => n !== i); if (R.bug >= 0) R.sdt.push(R.bug); R.bug = R.go = i; };
/* AFT is a command: the gun, the A/A master mode and the radar's GUNS search at once (pages 259 and 699) */
export function select(sim, to) {
  const S = sim.S, R = S.r; if (!S.power) return;
  if (to === 'guns') { S.mm = 'aa'; S.w.free = 0; if (!locked(S)) { R.sub = 'gun'; R.p = {}; } } else if (R.sub === 'gun') R.sub = 'rws';
}
/* held towards a display it takes the page there: only the radar's can be taken here */
export function castle(sim, to) {
  const S = sim.S, D = { left: 'L', right: 'R', aft: 'C' }[to];
  if (!D) return;
  const it = { L: 'the left MPD', R: 'the right MPD', C: 'the MPCD' }[D], pg = page(S, D);
  if (!S.power) return no(sim, DARK);
  if (pg === 'dark') return no(sim, `Nothing to take: ${it} is switched off.`);
  if (pg !== 'aardr') return no(sim, `There is no radar page on ${it} to take.`);
  S.cmd = D;
}
/* Searching, forward: Supersearch, and once more Boresight. Aft: Vertical Scan. Pressed in: the lock goes, and it searches again.
   With a lock it goes to track while scan and between its patterns, and aft back to the one target (page 292) */
export function acquire(sim, to) {
  const S = sim.S, R = S.r;
  if (to === 'centre') return;
  if (!S.power) return no(sim, DARK);
  if (!radarOn(S)) return no(sim, 'The radar does not transmit: the RADAR knob on the left console has to be at ON.');
  if (to === 'press') { drop(S); R.sub = 'rws'; R.p = {}; return; }
  if (S.mm === 'ag') return no(sim, 'Not in A/G: press A/A under the UFC.');
  if (locked(S)) {
    const way = to === 'fwd' ? R.tws === '3HDT' ? '4TWS' : '3HDT' : to === 'fwdl' ? '2HDT' : R.tws ? '' : '2TWS';
    if (!R.tws) { R.at = 0; R.auto = true; R.out = []; R.p = {}; R.by = 'hand'; R.go = -1; }
    R.tws = way; if (!way) R.sdt = [];
    return;
  }
  R.sub = to === 'fwd' ? R.sub === 'ss' ? 'bst' : 'ss' : to === 'fwdl' ? 'lr' : 'vts'; R.lockT = 0; R.p = {};
}
export function tdc(sim, to) {
  const S = sim.S, R = S.r;
  if (to === 'centre') return;
  if (!S.power) return no(sim, DARK);
  if (!radarOn(S)) return no(sim, 'The radar does not transmit: the RADAR knob on the left console has to be at ON.');
  if (!commanded(S)) return no(sim, 'The switch moves nothing: take the radar page first, with the castle switch.');
  if (finished(S)) return no(sim, DOWN);
  if (R.tws) return follow(sim, to);
  if (locked(S) && rest(S).length) return no(sim, 'It looks only at him now. To follow another one as well: auto acquisition FORWARD, short.');
  if (locked(S) || R.sub !== 'rws') return;                                  // it locks by itself, or has done so
  const seen = S.fight.foes.map((f, i) => i).filter(i => ready(S, i)).sort((a, b) => R.p[a].r - R.p[b].r);
  if (to === 'slew') { if (!seen.length) return no(sim, 'There is no contact to put it on yet.'); R.go = seen[0]; return; }
  const i = under(S); if (i < 0) return no(sim, 'Nothing under the symbol to lock.');
  R.bug = i; R.by = 'hand'; sim.emit('Locked.', 'good');
}
/* In track while scan: a press on somebody follows him too, and on one that is followed already it gives him the star */
function follow(sim, to) {
  const S = sim.S, R = S.r, by = (a, b) => R.p[a].r - R.p[b].r, o = rest(S).filter(i => ready(S, i)), next = o.filter(i => !R.sdt.includes(i)).sort(by)[0] ?? o.sort(by)[0];
  if (to === 'slew') { if (next === undefined) return no(sim, 'There is nobody else on the page.'); R.go = next; return; }
  const i = under(S);
  if (i < 0) return no(sim, 'Nothing under the symbol to follow.');
  if (i === R.bug) return no(sim, 'He has the star already.');
  if (R.sdt.includes(i)) star(S, i); else { R.sdt.push(i); R.out = R.out.filter(n => n !== i); }
}
/* the last button at the foot of the radar page, in track while scan */
export const autoBtn = S => { if (S.r.tws) S.r.auto = !S.r.auto; };
/* UP goes from one sight of the gun to the other, but only with a lock is there another one */
export function coolie(sim, to) {
  const S = sim.S;
  if (to !== 'up') return;
  if (!S.power) return no(sim, DARK);
  if (S.r.tws && !gunUp(S)) {                                                // Quick Step: the next one from left to right, and round again
    const R = S.r, az = i => azOf(S, S.fight.foes[i]), l = [R.bug, ...R.sdt].sort((a, b) => az(a) - az(b));
    if (l.length < 2) return no(sim, 'There is nobody to step to: only one is followed.');
    return star(S, l[(l.indexOf(R.bug) + 1) % l.length]);
  }
  if (!gunUp(S)) return no(sim, 'UP changes the sight of the gun, or with several targets the one that has the star. Neither is up.');
  if (!locked(S)) return no(sim, 'Without a radar lock there is only FNL, the funnel. GDS wants a lock.');
  S.w.sight = S.w.sight === 'gds' ? 'fnl' : 'gds';
}
/* forward: the next kind of missile in the group that is up */
export function boat(sim, to) {
  const S = sim.S, R = S.r, g = S.sw.wpnSel;
  if (!['fwd', 'aft'].includes(to)) return;
  if (!S.power) return no(sim, DARK);
  if (to === 'aft' && R.tws) {                                               // lets go of the one under the symbol, or else of the star
    const i = under(S), n = R.sdt.includes(i) ? i : R.bug; R.out.push(n);
    if (n !== R.bug) R.sdt = R.sdt.filter(v => v !== n); else if (R.sdt.length) { R.bug = -1; star(S, R.sdt[0]); } else drop(S);
    return;
  }
  if (to !== 'fwd') return;
  if (g === 'guns') return no(sim, 'The gun is up. Forward, this switch goes from one kind of missile to the next.');
  const had = Object.keys(MSL).filter(k => MSL[k].group === g && left(S, k).length); if (had.length) { S.w.typ[g] = had[(had.indexOf(S.w.typ[g]) + 1) % had.length]; S.w.free = 0; }
}
/* chaff and flares, the pilot's switch. Up is MAN 1: eight of each, in two bursts of 1-2-1 within four seconds (page 771). Down, MAN 2, is the same
   while no threat is known, and what it makes of one the guide does not say: here it stays the same */
const WHEN = [0, .5, .5, 1, 2.5, 3, 3, 3.5];
export function dispense(sim, to) {
  const S = sim.S, m = S.sw.wCmdMode; if (to === 'centre') return;
  if (!S.power) return no(sim, DARK);
  if (['off', 'stby'].includes(m)) return no(sim, `Nothing comes out: the dispenser's MODE knob in the back seat is at ${m === 'off' ? 'OFF' : 'STBY'}.`);
  if (!S.cm.left) { S.cm.left = WHEN.length; S.cm.t = 0; }
}
export const dispensing = (S, what) => S.cm.left > 0 && S.sw.wCmdSel !== { ch: 'flare', fl: 'chaff' }[what];

/* ---------------- who has his radar on you ----------------
   what the warning receiver hears: a MiG-29 reads SB (page 767). The nearer the middle the stronger he is heard, which is mostly the nearer he is.
   `guides`: he has a missile on its way, and then the symbol flashes */
export const listening = S => S.power && S.sw.wRwr === 'on';
export const threats = S => !listening(S) ? [] : S.fight.foes.filter(f => alive(f) && f.radar).map(f => ({ sym: 'SB', brg: Math.round(off180(f.brg - S.air.hdg)), r: Math.round(clamp(34 + f.rng * 1.6, 36, 92)), lock: f.radar !== 'search', guides: f.radar === 'launch' }));
export const dodging = S => S.fight.shots.some(s => s.at_me && !s.beat && !s.there);
const offSide = S => { const f = S.fight.foes[0]; return Math.abs(90 - Math.abs(off180(f.brg - S.air.hdg))); };
export const abeam = S => offSide(S) < 14;
/* what the drill waits for while nothing is on its way to you */
export const hisWait = S => { const l = threats(S); return !l.length ? 'Nobody yet.' : l.some(t => t.lock) ? 'He has you locked.' : 'He is searching.'; };
export const ahead = S => Math.abs(azOf(S, S.fight.foes[0])) < 8;

/* ---------------- who is out there ----------------
   x, y degrees off the nose, or for one far out az alone, and `nose` for one that comes at you. `load` what hangs where, `typ` the kinds that are up, `pg` the displays, as the drill finds them */
const him = (o = {}) => ({ type: 'mig29', brg: 90, rng: 1, alt: 15000, hdg: 90, bank: 0, pitch: 0, v: 400, burner: false, radar: null, gone: null, ...o });
const PAGES = { L: 'menu', R: 'menu', C: 'tsd' };
const SCENES = {
  gun: { gun: true, foes: [him({ rng: .95 })], at: [[3.4, .6]] },
  gunr: { gun: true, foes: [him({ rng: 1.3 })], at: [[36, 1.5]] },
  m9: { kind: 'M', foes: [him({ rng: 1.6, burner: true, v: 430 })], at: [[4.6, .8]] },
  m9r: { kind: 'P', load: { fl: 'S', fr: 'S', lo: 'P', li: 'M', ri: 'M', ro: 'P', rl: 'V', rr: 'V' }, foes: [him({ rng: 3.6, burner: true, v: 260 })], at: [[13.5, 2.5]] },
  fox1: { kind: 'S', foes: [him({ rng: 27, alt: 20600, v: 520, radar: 'search' })], at: [[16]], nose: true },
  fox3: { kind: 'V', foes: [him({ rng: 31, alt: 19400, v: 620, radar: 'search' })], at: [[17]], nose: true },
  tws: { kind: 'V', kb: 5, foes: [him({ rng: 27, alt: 21400, v: 520, radar: 'search' }), him({ rng: 30.5, alt: 23600, v: 520, radar: 'search' })], at: [[12], [22]], nose: true },
  defend: { kind: 'V', kb: 5, foes: [him({ rng: 24, alt: 21000, v: 480 })], at: [[3]], nose: true },
};
export function scene(sim) {
  const S = sim.S, Q = SCENES[S.air.scene]; if (!Q) return;
  S.load = 'aa'; S.kb.page = Q.kb || 4; S.w.load = { ...(Q.load || LOAD) }; Object.assign(S.pg, PAGES);
  S.fight.foes = structuredClone(Q.foes); S.fight.trigger = Q.gun ? 'trigger' : null;
  Q.at.forEach(([x, y], i) => { const f = S.fight.foes[i]; if (y === undefined) f.brg = S.air.hdg + x; else putOn(S, f, x, y); f.hdg = Q.nose ? f.brg + 180 : S.air.hdg; });
}

/* ---------------- a moment of it ---------------- */
function radar(sim, r) {
  const S = sim.S, R = S.r, F = S.fight;
  R.t += r;
  if (!radarOn(S)) { drop(S); R.p = {}; if (R.sub !== 'gun') R.sub = 'rws'; return; }
  if (R.bug >= 0) {
    R.sdt = R.sdt.filter(i => alive(F.foes[i]));
    if (!target(S)) { if (R.sdt.length) { R.bug = -1; star(S, R.sdt[0]); } else { drop(S); if (R.sub !== 'gun') R.sub = 'rws'; return; } }
    if (R.tws) follows(sim, r);
    return;
  }
  if (!F.foes.length) return;
  if (AUTO[R.sub]) {
    const i = S.mm === 'ag' ? -1 : F.foes.findIndex(f => within(S, f));
    R.lockT = i < 0 ? 0 : R.lockT + r;
    if (R.lockT > 1.2) { R.bug = i; R.by = 'auto'; R.lockT = 0; sim.emit('Locked.', 'good'); }
    return;
  }
  /* searching: each of them is painted as the beam comes by, and stays where it was until the next time */
  F.foes.forEach((f, i) => {
    const p = R.p[i], az = azOf(S, f);
    if (!alive(f) || Math.abs(az) > 60 || f.rng > R.rng) { if (!alive(f) || p && R.t - p.t > 6) delete R.p[i]; return; }
    if (!p || R.t - p.t > 2.6) R.p[i] = { az, r: f.rng, alt: f.alt, hdg: f.hdg, t: R.t };
  });
  slews(R, r);
}
const slews = (R, r) => { if (R.go >= 0 && R.p[R.go]) { const p = R.p[R.go], c = R.cur, k = Math.min(1, r * 4); c.x += (p.az - c.x) * k; c.r += (p.r - c.r) * k; } };
/* track while scan: those that are followed are where they are, the others where the beam last met them */
function follows(sim, r) {
  const S = sim.S, R = S.r, c = middle(S), w = WIDE[R.tws]; R.at += r;
  S.fight.foes.forEach((f, i) => {
    const mine = i === R.bug || R.sdt.includes(i), p = R.p[i], az = azOf(S, f), out = !alive(f) || !mine && (Math.abs(az - c) > w || f.rng > R.rng);
    if (out) { if (!alive(f) || p && R.t - p.t > 6) delete R.p[i]; } else if (mine || !p || R.t - p.t > 1.8) R.p[i] = { az, r: f.rng, alt: f.alt, hdg: f.hdg, t: R.t };
  });
  /* AUTO in its box takes the rest by itself. Here it leaves you the time to do as the guide does, and to take the box off */
  if (R.auto && R.at > 40) { const l = rest(S).filter(i => ready(S, i) && !R.sdt.includes(i) && !R.out.includes(i)); if (l.length) { R.sdt.push(...l); sim.emit('AUTO is in its box, so the radar has taken the other one by itself.', 'good'); } }
  slews(R, r);
}
/* An AIM-7 goes where your radar shines, all the way. No lock on him for a second, and it is lost (page 730) */
function guide(sim, r) {
  const S = sim.S;
  for (const s of S.fight.shots) {
    if (s.kind !== 'aim7' || s.at_me || s.blind || s.t >= s.tof || !alive(S.fight.foes[s.foe])) continue;
    s.dark = S.r.bug === s.foe ? 0 : (s.dark || 0) + r;
    if (s.dark > 1) { s.blind = true; s.hit = false; no(sim, 'Your radar let go of him, so the missile is dumb and misses. Lock him and shoot again.'); }
  }
}
function weapons(sim, r) {
  const S = sim.S, w = S.w, T = S.tac, G = S.fight.gun, fires = (S.sw.trigger === 'in' || T.burst > 0) && gunHot(S) && S.air.ias > 100; T.burst = Math.max(0, T.burst - r);
  gunTick(S, S.fight.foes.find(alive), r, fires, { rounds: GUN, need: 18, rate: RATE[w.rate] / 60 });
  if (G.fired >= GUN) { G.fired = 0; G.on = false; T.burst = 0; no(sim, `The drum was empty: at ${w.rate} 510 rounds are ${w.rate === 'HIGH' ? 'five' : 'not quite eight'} seconds. The trainer has filled it again. Short bursts.`); }
  /* the seeker: cold after 25 seconds, and at the same pace warm again once it is switched off */
  w.cold = clamp(w.cold + (armed(S) ? r : -r), 0, COLD);
  if (w.free && (!heat(S) || w.free > 0 && (!alive(S.fight.foes[w.free - 1]) || !cooled(S)))) w.free = 0;
  if (w.free > 0) { const g = glass(S, S.fight.foes[w.free - 1]); if (Math.hypot(g.x, g.y) > 25) w.free = 0; }
  guide(sim, r);
  /* nobody runs out: with the last one of the drill's kind gone and him still flying there are new ones */
  const Q = SCENES[S.air.scene];
  if (Q && Q.kind && S.fight.foes.some(alive) && !left(S, Q.kind).length && !mine(S).some(o => !o.blind && o.t < o.tof)) { S.w.load = { ...(Q.load || LOAD) }; no(sim, `No ${MSL[Q.kind].name} left, and he still flies. The trainer has hung up new ones.`); }
  const c = S.cm;
  while (c.left > 0 && c.t >= WHEN[WHEN.length - c.left]) { if (dispensing(S, 'ch') && c.ch) { c.ch--; c.out++; } if (dispensing(S, 'fl') && c.fl) c.fl--; c.left--; }
  c.t += r;
  if (!c.left && c.t > 5 && (!c.ch || !c.fl)) { Object.assign(c, arms().cm); no(sim, 'The dispenser was empty. The trainer has filled it again.'); }
}

/* You are flown: `bank` is held, and with it the heading comes round at the rate it does. */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air; a.to = { ias: a.home.ias, alt: a.home.alt, pitch: a.home.pitch, aoa: a.home.aoa + 5 * (Math.min(2.4, 1 / Math.max(.3, Math.cos(a.bank * RAD))) - 1), ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(200, a.tas) * r;
}
/* once he is burning you carry on past where it was */
const past = (S, f, r, near) => { f.rng = Math.max(near, f.rng - S.air.tas / 3600 * r); };

const drift = (S, f, r, x, y, rate = 1.1) => turnsWith(S, f, r, { x, y, rate, wobble: .1 });
const PLAY = {
  /* Behind him with the gun. Without the radar you go in once the gun is up and hot. With it he is off to the right, outside what GUNS searches, until its page is up and
     read, and then you turn: the lock comes by itself. He comes on to the glass and stays to one side, near a mile off, until GDS has been chosen once: with that
     you go in. Near him the nose can be flown by hand */
  gun(S, f, r) {
    const T = S.tac, radio = S.air.scene === 'gunr', hot = gunHot(S) && S.mm === 'aa' && (!radio || locked(S)), look = S.r.sub;
    if (radio ? locked(S) || radarOn(S) && AUTO[look] && commanded(S) : hot) T.on = true;
    if (T.on) T.t += r;
    if (locked(S) && gunUp(S) && S.w.sight === 'gds') T.gds = true;
    const far = radio && !T.gds, near = S.fight.chase = T.on && hot && alive(f), turn = near ? radio ? 64 : -64 : radio && T.t > 7 && Math.abs(azOf(S, f)) > 4 ? 30 : 0; fly(S, r, turn);
    if (!alive(f)) return;
    f.burner = near;
    if (near) { const hold = far ? .9 : .2, kt = Math.min(230, Math.max(0, f.rng - hold) * 1500 + 5), a = aim(S, f), g = glass(S, f); f.v = S.air.tas - kt; closes(S, f, r, { hold, kt }); return turnsWith(S, f, r, { x: a.x + (far ? 2.4 : 0), y: a.y + (far ? -2.2 : 0), rate: Math.hypot(g.x - a.x, g.y - a.y) > 6 ? 5 : 2.2, wobble: .2 }); }
    f.v = S.air.tas - 60; closes(S, f, r, { hold: radio && !T.on ? 1.3 : .9, kt: 60 });
    if (!radio) drift(S, f, r, 3.4, .6); else if (T.t < 7) drift(S, f, r, 36, 1.5); else drift(S, f, r, look === 'bst' || look === 'lr' ? 0 : 3, look === 'vts' ? 8 : -2, 3);
  },
  /* behind him with an AIM-9. Without the radar you turn in once it is cold and caged; with it, once the radar looks where the nose points */
  nine(S, f, r) {
    const radio = S.air.scene === 'm9r', T = S.tac;
    if (!alive(f)) { fly(S, r); past(S, f, r, .5); return; }
    if (inbound(S, 0)) { fly(S, r); closes(S, f, r, { hold: .5, kt: 60 }); f.bank = 0; return; }
    if (radio ? locked(S) || S.r.sub === 'bst' && radarOn(S) : heat(S) && typeOf(S) === 'M' && !cooling(S) && armed(S) && S.w.free >= 0) T.on = true;                  // and there he stays, whatever you press then
    const near = radio ? locked(S) ? 1 : 3.4 : 1.05, kt = radio && locked(S) ? clamp((f.rng - 1) * 420, 30, 320) : 90; fly(S, r, T.on ? 0 : -8);
    f.v = S.air.tas - (f.rng > near + .01 ? kt : 5); closes(S, f, r, { hold: near, kt });
    if (!T.on) drift(S, f, r, radio ? 13.5 : 4.6, radio ? 2.5 : .8);
    else if (!radio) drift(S, f, r, .1, -2.6, 1.5);
    /* the radar has him: he stands off the W until he is near, and then you put him on the circle */
    else drift(S, f, r, locked(S) && f.rng > 1.6 ? 1.7 : .1, locked(S) && f.rng > 1.6 ? -1 : -2, locked(S) ? 1.3 : 3);
  },
  /* nose to nose, from far out: he comes no nearer than is good for the shot. With the lock you turn on to him */
  long(S, f, r) {
    if (!alive(f)) { fly(S, r); past(S, f, r, 2.2); return; }
    const far = S.air.scene === 'fox3', shot = !!inbound(S, 0), az = azOf(S, f); f.hdg = f.brg + 180;
    if (locked(S)) S.tac.on = true;
    closes(S, f, r, shot ? { hold: 1.8 } : S.tac.on ? { hold: far ? 11 : 9 } : { hold: far ? 25 : 20.5, kt: 240 });
    fly(S, r, S.tac.on && Math.abs(az) > .3 ? clamp(az * 5, -36, 36) : 0);
  },
  /* Two of them, nose to nose. You turn on to the star once both are followed, and they come no nearer than is good for the two shots */
  pair(S, f, r) {
    const T = S.tac, b = target(S), F = S.fight.foes; if (S.r.sdt.length || dealt(S)) T.on = true;
    F.forEach((q, i) => { if (!alive(q)) return past(S, q, r, 2.2); q.hdg = q.brg + 180; closes(S, q, r, inbound(S, i) ? { hold: 1.8 } : { hold: (T.on ? 14 : 21.5) + i * (T.on ? 2.2 : 3) }); });
    const az = T.on && b ? azOf(S, b) : 0; fly(S, r, Math.abs(az) > .3 ? clamp(az * 5, -36, 36) : 0);
  },
  /* he shoots first. His clock runs once your warning page is up and there is something to throw out */
  defend(S, f, r, sim) {
    const T = S.tac, N = S.fight.shots, say = (w, k) => sim.emit(w, k);
    /* the warning receiver and the dispenser are the back seat's, where you cannot reach: he keeps them as they have to be */
    for (const [id, bad, to] of [['wRwr', 'off', 'on'], ['wCmdMode', 'off stby', 'semi'], ['wCmdSel', 'flare', 'both']]) if (bad.split(' ').includes(S.sw[id])) { sim.set(id, to); say('The WSO has set the warning receiver and the dispenser again.', 'good'); }
    if (set(S, 'pw tews')) T.on = true;
    if (T.on) T.t += r;
    /* Shot down before he could shoot: whatever of his was in the air has nobody to guide it, and another one comes in his place */
    if (!alive(f) && !T.beaten) {
      for (const o of N) if (o.at_me && !o.beat && !o.there) { o.hit = false; o.beat = { t: o.t, me: o.me.slice() }; }
      fly(S, r); T.shot = false; T.t = 3;
      if (f.gone > 3) { S.fight.shots = N.filter(o => o.at_me); const q = S.fight.foes[0] = structuredClone(SCENES.defend.foes[0]); q.brg = S.air.hdg + 3; q.hdg = q.brg + 180; say('Another one comes in his place. This drill is about his missile, so leave this one his shot.', 'good'); }
      return;
    }
    if (!f.radar && T.t > 13.5) f.radar = 'search';
    if (f.radar === 'search' && T.t > 25 && !T.beaten) f.radar = 'track';
    if (f.radar === 'track' && T.t > 34 && !T.beaten) { f.radar = 'launch'; T.shot = true; S.cm.out = 0; launchAt(S, f, { kind: 'r27', tof: 32 }); if (S.power && S.sw.wCmdMode === 'auto') dispense(sim, 'up'); }
    const s = T.shot ? N.filter(o => o.at_me).at(-1) : null, how = s ? dodge(S, s, { decoys: S.cm.out, need: 6, beam: 22 }) : null;
    if (how === 'beaten') { f.radar = 'search'; Object.assign(T, { beaten: true, shot: false, t: 0 }); say('It goes for the chaff and falls behind.', 'good'); }
    if (how === 'hit') { say(offSide(S) > 22 ? 'That one would have had you: it was never on your beam. He shoots again.' : 'That one would have had you: not enough chaff. He shoots again.', 'bad'); f.radar = 'track'; Object.assign(T, { shot: false, t: 28 }); }
    /* the turn: away from him until he is abeam, and back in when it is over */
    const back = T.beaten && T.t > 6, turning = !T.beaten && s && s.t > 3.5, rel = off180(f.brg - S.air.hdg), want = turning || T.beaten && !back ? 90 : back ? 0 : null, miss = want === null ? 0 : off180(rel - want);
    fly(S, r, want === null ? 0 : clamp(miss * 4, -74, 74));
    f.hdg = f.brg + 180 + (T.beaten ? 40 : 0); closes(S, f, r, { hold: 12.5, kt: Math.abs(rel) > 60 ? 380 : 820 });
  },
};

export function fight(sim, dt, real) {
  const S = sim.S, k = S.air.scene, f = S.fight.foes[0], r = real;
  S.tac.read = page(S, 'L') === 'aacmbt' ? S.tac.read + r : 0;                 // how long the armament page has been there to be read
  if (S.cmd && !commanded(S)) S.cmd = '';
  if (!f) { S.fight.chase = false; radar(sim, r); weapons(sim, r); return; }
  if (r > 0) {
    S.air.home = S.air.home || { ias: S.air.ias, alt: S.air.alt, pitch: S.air.pitch, aoa: S.air.aoa };
    PLAY[{ gun: 'gun', gunr: 'gun', m9: 'nine', m9r: 'nine', tws: 'pair', defend: 'defend' }[k] || 'long'](S, f, r, sim);
    radar(sim, r); weapons(sim, r); fightTick(S, dt, r);
    for (const q of S.fight.foes) if (q.gone !== null && !q.said) { q.said = true; sim.emit(S.fight.foes.filter(o => o.said).length > 1 ? 'Splash two.' : 'Splash one.', 'good'); }
  }
}
