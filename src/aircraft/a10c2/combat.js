/* ============================================================
   A-10C II WARTHOG · THE FIGHT
   The gun, the Sidewinder, the dispensers and the warning set, and who is out there. The HUD, the stores page, the warning
   scope and the window only read what is kept here, and all of them read the same man in S.fight.
   What each switch does and where the marks are is from Chuck's A-10C guide: the gun 274-280 and 449, in the air 382-386,
   the Sidewinder 387-388, the dispensers and the warning set 393-404.

   S.mode   nav, guns or aa, the HUD's master mode; S.soi the HUD is the sensor of interest; S.prof whose wings the funnel fits
   S.nine   the Sidewinder that is up: uncaged, locked, hot (he is in its circle while it is caged), and where the circle is, degrees of the gun cross
   S.cm     chaff and flares, the program and the jammer
   S.tac    how far the drill has got: which of them is flown is S.air.scene
   ============================================================ */
import { aim, bullet, closes, dodge, fightState, fightTick, glass, gunTick, launch, launchAt, off180, offBy, putOn, shotAt, timeTo, turnsWith } from '../kit/fight.js';
import { armed, cms, gunReady, hudOn, lampTest, pac, radAlt } from './systems.js';

const RAD = Math.PI / 180, FT = 6076.12, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, hypot = Math.hypot;
export const alive = f => !!f && f.gone === null;
const no = (sim, words) => sim.emit(words, 'warn');

/* ---------------- the gun ---------------- 1,150 rounds, 65 of them a second, 3,324 ft/s: the arcs of the HUD on pages 382 to 387 fit that speed to one part in a hundred */
export const ROUNDS = 1150, RATE = 65, VM = 3324;
/* what the DMS steps through: those with a small ring in the AAS menu on page 384. The manual ones are empty until somebody fills them in, and an empty one has no funnel */
export const PROFILES = ['A-10', 'F-15', 'SU-25', 'AH-64', 'MAN-FXD', 'MAN-RTY'], SPAN = { 'A-10': 57.5, 'F-15': 42.8, 'SU-25': 47, 'AH-64': 48 };
/* In the air: your speed goes with the round, and that is not quite where the gun points, so it goes a little low from the start. Degrees */
const LOW = -.35;
export const roundsLeft = S => Math.max(0, ROUNDS - S.fight.gun.fired);
export const roundsShown = S => Math.round(roundsLeft(S) / 10) * 10;
/* How far a round has fallen under the gun cross, degrees, at a range in ft: from the dots of the 4/8/12 reticle on page 277 */
const DROP = [[0, 0], [4000, .27], [5470, .47], [8000, .81], [12000, 1.83], [22500, 7.2]];
/* and as the rounds of kit/fight.js fly it, near, and as on pages 279 and 449, far out: where the CCIP pipper is */
const FALL = [[0, 0], [2000, .22], [4250, .55], [5470, .81], [8000, 1.3], [13400, 2.1], [22500, 7.2]];
const along = (P, x) => { for (let i = 1; i < P.length; i++) { const [a, u] = P[i - 1], [b, v] = P[i]; if (x <= b || i === P.length - 1) return u + (v - u) * (x - a) / (b - a); } };
export const dropAt = ft => along(DROP, ft);
/* where they meet the ground, degrees of the gun cross, and how far that is, nm. The figure under the ring: 9.9 is as far as it goes, and it says that too when there is no ground under the mark */
export function pipper(S) {
  const b = S.air.bank * RAD, h = radAlt(S), at = ft => { const d = along(FALL, ft); return { x: d * Math.sin(b), y: -d * Math.cos(b) }; };
  const up = ft => ft * Math.sin(Math.max(.02, (along(FALL, ft) - S.air.pitch * Math.cos(b)) * RAD));
  let a = 0, c = 9.9 * FT; if (up(c) >= h) for (let i = 0; i < 24; i++) { const m = (a + c) / 2; if (up(m) < h) a = m; else c = m; }
  return { ...at(Math.min(c, 22500)), far: c / FT };
}
export const slant = S => pipper(S).far;

export const arms = () => ({
  fight: fightState(),
  mode: 'nav', ground: 'nav', modeAt: -99, soi: false, reticle: 'wind', prof: 'A-10',
  wpn: '', nines: 2, nine: { unc: false, lock: false, hot: false, quick: false, help: false, t: 0, ...CAGED },
  cm: { ch: 240, fl: 120, prog: 'A', left: 0, t: 0, out: 0, jam: false, held: false },
  tac: { t: 0, on: false, burst: 0, sang: '', at: null, beaten: false, since: 0, hdg: 0 },
});
export const target = S => S.fight.foes.find(alive) || null;

/* ---------------- what the HUD draws of it ---------------- in degrees of the gun cross, x right and y up */
const spot = p => ({ x: r2(p.x), y: r2(p.y) });
/* The points of the funnel are 250 m apart, and it ends at 1,500 m, or before that where it is about half a degree wide. In a turn it hangs as far down as the rounds fall behind:
   on pages 382 and 386 it is cut off short only because AIR TO AIR stands there, see combiner.js; on 383 it goes on */
const POINTS = [820, 1640, 2460, 3280, 4100, 4920];
export function funnelOf(S) {
  const span = SPAN[S.prof]; if (S.mode !== 'aa' || !span) return null;
  return POINTS.map(r => ({ ...bullet(S, timeTo(r, VM), VM), half: Math.atan2(span / 2, r) / RAD })).filter(p => p.half > .26).map(p => [r2(p.x), r2(p.y), r2(p.half)]);
}
/* the air mass impact line points at the ground, half a degree long */
export const amilOf = S => { const p = bullet(S, timeTo(900, VM), VM), b = S.air.bank * RAD; return S.mode === 'aa' ? spot({ x: p.x * .62 + .12 * Math.sin(b), y: p.y * .62 - .12 * Math.cos(b) }) : null; };
/* Five strokes stand on an arc round the cross: the lead for one who crosses at the speed of the profile. Known for these three */
export const ARC = { 'SU-25': [11.5, 6, .6], 'MAN-FXD': [1.5, 62, .12], 'MAN-RTY': [1.5, 62, .12] };

/* ---------------- the Sidewinder ----------------
   Caged its seeker looks straight ahead, a hair right of the gun cross. Uncaged it looks round by itself, in a circle that grows, and once it is on something hot
   it stays there. Caged it hears him too, if you put the circle on him: page 387 calls that limiting but usable. The circle is always of one size, .45 of a degree to the rim.
   AIR TO AIR brings the missile up by itself: the HUD of the gun drill in the guide has the circle and RDY as well, and nobody has been to the DSMS page there. */
const CAGED = { x: .2, y: -.05 };
const up = S => S.mode === 'aa' && !!S.wpn && S.nines > 0 && hudOn(S);
export function seeker(S) {
  if (!up(S)) return null;
  const n = S.nine, wide = Math.abs(n.x) > 8.2 || n.y > 3.1 || n.y < -9;      // it sees further round than the glass goes: then it says so
  return { x: clamp(n.x, -8.2, 8.2), y: clamp(n.y, -9, 3.1), state: n.lock ? 'lock' : n.unc ? 'search' : 'caged', wide: wide ? 1 : 0 };
}
export const tone = S => !up(S) ? '' : S.nine.lock || S.nine.hot ? 'high' : S.nine.unc ? 'growl' : '';
const cage = S => Object.assign(S.nine, { unc: false, lock: false, hot: false, quick: false, help: false, t: 0, ...CAGED });
const inside = (g, deg) => !!g && hypot(g.x - CAGED.x, g.y - CAGED.y) < deg;
/* he is inside the caged circle, or it already has him */
export const ringed = S => { const f = target(S); return S.nine.lock || !S.nine.unc && !!f && inside(glass(S, f), .4); };
/* a missile is on its way that will get there */
export const sent = S => S.fight.shots.some(s => !s.at_me && s.hit) || S.fight.foes.some(f => f.gone !== null);
function looks(sim, r) {
  const S = sim.S, n = S.nine, T = S.tac, f = target(S), g = f && glass(S, f);
  if (!up(S)) cage(S);
  else if (!n.unc) { const was = n.hot; cage(S); n.hot = !!f && f.rng < 3 && inside(g, was ? .6 : .45); }
  else if (n.lock) { if (!g || hypot(g.x, g.y) > 26) Object.assign(n, { lock: false, help: false, t: 0 }); else { n.x = g.x; n.y = g.y; } }
  else {
    n.t += r;
    const R = Math.min(2.4, .3 + n.t * .45), c = n.help && g && hypot(g.x, g.y) < 12 ? g : CAGED, q = n.help ? .3 : 1;
    n.x = c.x + q * R * Math.sin(n.t * 1.9); n.y = c.y + q * R * Math.sin(n.t * 2.7 + .6) * .8;
    if (g && f.rng < 3 && n.t > (n.quick ? 1.6 : 3.2) && hypot(g.x - n.x, g.y - n.y) < .6) Object.assign(n, { lock: true, x: g.x, y: g.y });
  }
  const sings = tone(S);
  if (sings !== T.sang) { T.sang = sings; if (S.air.scene === 'dog') return; if (sings === 'growl') sim.emit('Low growl: the seeker is looking.', 'good'); if (sings === 'high') sim.emit('High tone: it has him.', 'good'); }
}

/* where the HUD has its marks, for the test and whoever draws them. The pipper is the middle of the funnel at his range */
export function marks(S) {
  const f = target(S), k = seeker(S), M = { box: null, pipper: null, sees: null, tracking: false, locked: false, vm: VM };
  if (!hudOn(S) || S.mode !== 'aa' || !f) return M;
  if (SPAN[S.prof]) { M.pipper = aim(S, f, VM); M.tracking = S.prof === 'SU-25'; }
  if (k) { M.sees = { x: k.x, y: k.y }; M.locked = k.state === 'lock' && !k.wide; }
  return M;
}
/* his wing tips touch both lines of the funnel */
export const framed = S => { const f = target(S); return !!f && f.rng < .29 && S.mode === 'aa' && offBy(S, f, VM) < 14; };
export const closeTo = (S, deg) => { const f = target(S), g = f && glass(S, f); return !!f && hypot(g.x, g.y) < deg; };

/* ---------------- chaff, flares, jammer ---------------- the programs as the jet has them, page 400: chaff, flares, seconds between, how often */
const PROGRAMS = { A: [2, 0, 1, 10], B: [4, 0, .5, 10], C: [0, 4, 1, 10], D: [2, 2, 1, 10], E: [2, 2, .5, 10], F: [4, 4, 1, 10], G: [4, 4, .5, 10], H: [1, 0, 1, 1], I: [2, 0, 1, 1], J: [0, 1, 1, 1], K: [0, 2, 1, 1], L: [1, 0, 1, 20], M: [0, 1, 1, 20] };
const LETTERS = Object.keys(PROGRAMS).join('');
export const dispensing = S => S.cm.left > 0;
/* The figure that goes down flashes */
export const flashes = S => dispensing(S) && S.fight.now % .4 < .16;
const system = (S, k) => cms(S) && S.sw[k] === 'on';
export const listening = S => system(S, 'rwr');
/* one that is on its way to you */
export const inbound = S => S.fight.shots.filter(s => s.at_me && !s.beat && !s.there).pop() || null;
export const launchSeen = S => system(S, 'mws') && !!inbound(S);
/* the warning scope: `list` of { sym, brg round from the nose, out 0 middle to 1 rim, lock: 0 searching, 1 tracking you, 2 a missile is flying } */
export function rwrPicture(S) {
  if (!cms(S) || S.sw.rwr === 'off') return { on: 0 };
  const m = launchSeen(S) && inbound(S), blink = S.fight.now % .5 < .25 ? 1 : 0;
  const list = S.sw.rwr === 'on' ? S.fight.foes.filter(f => alive(f) && f.radar).map(f => { const lock = { search: 0, track: 1, launch: 2 }[f.radar]; return { sym: '29', brg: Math.round(f.brg - S.air.hdg), out: [.7, .55, .38][lock], lock, off: lock === 2 && blink ? 1 : 0 }; }) : [];
  const v = m ? shotAt(m, m.t).map((x, i) => x - m.me[i]) : null;
  return { on: 1, list, m: v ? { brg: Math.round(Math.atan2(v[1], v[0]) / RAD - S.air.hdg), out: .47 } : null };
}
export const abeam = S => { const f = S.fight.foes[0]; return !!f && Math.abs(90 - Math.abs(off180(f.brg - S.air.hdg))) < 15; };
export const noseOn = S => { const f = S.fight.foes[0]; return !!f && Math.abs(off180(f.brg - S.air.hdg)) < 8; };
/* why nothing would come out */
const dead = S => !cms(S) ? 'the CMSP is off.' : S.sw.cmspMode === 'stby' ? 'the CMSP MODE knob is at STBY.' : S.sw.disp !== 'on' ? 'the DISP switch is not at ON.' : !armed(S) ? 'MASTER ARM is not at ARM.' : '';

/* ---------------- what the hands do ---------------- called by the systems file */
export const hands = {
  dms(sim, to) {
    const S = sim.S, by = to === 'right' ? 1 : -1, on = (list, v) => list[(list.indexOf(v) + by + list.length) % list.length];
    if (to === 'centre') return;
    if (!S.soi) return no(sim, 'The HUD is not the sensor of interest: Coolie hat up first.');
    if (S.mode === 'guns') S.reticle = on(['ccip', 'cross', '4812', 'wind'], S.reticle); else S.prof = on(PROFILES, S.prof);
  },
  tms(sim, to) {
    const S = sim.S;
    if (to === 'aft') return void cage(S);
    if (to !== 'forward') return;
    if (S.mode !== 'aa' || !S.wpn) return no(sim, 'Nothing to uncage: the HUD has to be in AIR TO AIR with the missile selected.');
    if (!S.nines) return no(sim, 'Both Sidewinders are gone.');
    if (!S.nine.unc) Object.assign(S.nine, { unc: true, lock: false, quick: S.nine.hot, hot: false, help: false, t: 0 });
  },
  slew(sim, to) {
    if (to !== 'slew') return; const S = sim.S;
    if (!up(S) || !S.nine.unc) return no(sim, 'Nothing moves: the seeker is caged. TMS forward first.');
    if (!S.nine.lock) S.nine.help = true;
  },
  /* In AIR TO AIR there is nothing at the first detent, so a pull goes right through. In GUNS it is a place to stop: PAC holds the nose */
  trigger(sim, to) {
    const S = sim.S;
    if (to === 'first' && S.mode !== 'guns') return void sim.set('trigger', 'second');
    if (to === 'first' && gunReady(S) && !pac(S)) no(sim, 'No attitude correction: it wants GUN PAC at ARM, EAC at ARM and all four SAS switches engaged.');
    if (to !== 'second') return;
    if (!armed(S)) return no(sim, 'The gun stays silent: MASTER ARM is not at ARM.');
    if (!gunReady(S)) return no(sim, 'The gun stays silent: GUN PAC is at SAFE, and GUN READY is dark.');
    if (S.mode === 'nav') return no(sim, 'The gun stays silent: in NAV the weapons are off.');
    if (roundsLeft(S) < 1) return no(sim, 'The drum is empty.');
    S.tac.burst = 1.4;                                                       // one squeeze is a burst, however short the click
  },
  weaponRelease(sim, to) {
    const S = sim.S, f = target(S);
    if (to !== 'in') return;
    if (!armed(S)) return no(sim, 'Nothing leaves the rail: MASTER ARM is not at ARM.');
    if (S.mode !== 'aa') return no(sim, 'Nothing leaves the rail: the HUD is not in AIR TO AIR.');
    if (S.air.scene === 'dog') return no(sim, 'That is the button for the Sidewinder. This one is for the gun: the trigger.');
    if (!S.nines) return no(sim, 'Both Sidewinders are gone.');
    if (!S.nine.lock && !S.nine.hot || !f) return no(sim, S.nine.unc ? 'Nothing leaves the rail: only the low growl. Wait for the high tone.' : 'Nothing leaves the rail: he is not inside the circle. Turn on to him, or uncage it: TMS forward, short.');
    S.nines--;
    if (f.rng > 1.6) {                                                       // it runs dry behind him
      launch(S, { kind: 'aim9m', side: 1, off: [23, -5, -4], tof: 12, foe: f, hit: false, at: { far: (f.rng * FT + f.v * 1.688 * 12) * .86 } }); cage(S);
      return no(sim, 'Fox two, but from too far: he runs away from it, and it burns out behind him. Close in first.');
    }
    launch(S, { kind: 'aim9m', side: 1, off: [23, -5, -4], tof: 1.4 + 3.1 * f.rng, foe: f }); cage(S); sim.emit('Fox two.', 'good');
  },
  cmsHat(sim, to) {
    const S = sim.S, c = S.cm; if (to === 'centre') return;
    if (!cms(S) || S.sw.disp !== 'on') return no(sim, 'No program to change: the dispensers are off.');
    c.prog = LETTERS[(LETTERS.indexOf(c.prog) + (to === 'forward' ? 1 : -1) + LETTERS.length) % LETTERS.length]; c.left = 0;
  },
  cmsPress(sim, to) {
    const S = sim.S, c = S.cm; if (to !== 'short') return;
    const why = dead(S); if (why) return no(sim, 'Nothing comes out: ' + why);
    if (c.left > 0) { c.left = 0; return sim.emit('Program stopped.', 'warn'); }
    c.left = PROGRAMS[c.prog][3]; c.t = 0;
  },
};
/* the first thing still to be put right, of those that are named: ids of controls, for `first` in the sheet */
const NEEDS = {
  arm: S => armed(S) ? '' : 'masterArm', gun: S => S.sw.gunPac === 'gunarm' || S.sw.gunPac === 'arm' && S.air.scene !== 'dog' ? '' : 'gunPac', pac: S => S.sw.gunPac !== 'arm' ? 'gunPac' : S.sw.eac !== 'arm' ? 'eac' : ['yawSasL', 'yawSasR', 'pitchSasL', 'pitchSasR'].find(k => S.sw[k] === 'off') || '',
  aa: S => S.mode === 'aa' ? '' : 'masterMode', guns: S => S.mode === 'guns' ? '' : 'masterMode', soi: S => S.soi ? '' : 'coolieHat',
  prof: S => S.prof === 'SU-25' ? '' : S.soi ? 'dms' : 'coolieHat', ccip: S => S.reticle === 'ccip' ? '' : S.soi ? 'dms' : 'coolieHat',
  nine: S => S.wpn || S.mode === 'aa' ? '' : S.lPage !== 'dsms' ? 'osbDsms' : 'osbAim9', page: S => S.lPage === 'dsms' ? '' : 'osbDsms', unc: S => S.nine.unc || sent(S) ? '' : 'tms',
  mode: S => S.sw.cmspMode === 'man' ? '' : 'cmspMode', mws: S => S.sw.mws === 'on' ? '' : 'mws', jmr: S => S.sw.jmr === 'on' ? '' : 'jmr', rwr: S => S.sw.rwr === 'on' ? '' : 'rwr', disp: S => S.sw.disp === 'on' ? '' : 'disp', prog: S => S.cm.prog === 'D' ? '' : 'cmsHat',
};
export const need = (S, list) => { for (const k of list.split(' ')) { const id = NEEDS[k](S); if (id) return id; } return ''; };

/* ---------------- how it is flown ----------------
   The angle between the gun cross and where the jet goes, degrees: five of the guide's HUD pictures, from 228 to 330 kt and 1 to 2.2 g, fit this line. */
export const alpha = (ias, g) => 2.235e5 * g / ias ** 2 - 1.52;
const units = deg => (Math.max(0, deg) + 3) / .9;
/* a level turn: `bank` is held, and the heading comes round at the rate that goes with it */
function fly(S, r, bank = 0, to = {}) {
  const a = S.air, c = Math.max(.3, Math.cos(a.bank * RAD)), deg = alpha(a.ias, 1 / c), path = Math.atan2(a.vs, a.tas * 101.27) / RAD;
  a.to = { ias: a.home.ias, alt: a.home.alt, aoa: units(deg), pitch: path + deg * c, ...to, bank };
  a.hdg += 1091 * Math.tan(a.bank * RAD) / Math.max(180, a.tas) * r;
}
/* Once he burns he is let go: he goes straight on, slower and slower, and down, and you fly on from where you are. So a turn takes him out at the side of the glass */
function falls(S, f, r) {
  const b = f.brg * RAD, h = f.hdg * RAD, m = S.air.hdg * RAD, me = S.air.tas * 1.688 * r, he = f.v * 1.688 * r;
  f.v = Math.max(90, f.v - 22 * r); f.down = (f.down || 0) + 22 * r;
  const n = f.rng * FT * Math.cos(b) + he * Math.cos(h) - me * Math.cos(m), e = f.rng * FT * Math.sin(b) + he * Math.sin(h) - me * Math.sin(m);
  f.brg = S.air.hdg + off180(Math.atan2(e, n) / RAD - S.air.hdg); f.rng = Math.max(.02, hypot(n, e) / FT); f.alt = Math.max(100, f.alt - f.down * r);
}
const ease = (S, f, x, y) => { const p = f.on || glass(S, f); return hypot(p.x - x, p.y - y); };

/* where a gun run begins: the target 78 degrees to the right, nearly four miles off */
const PLAY = {
  /* the gun: he turns, and you turn in behind him */
  dog(sim, f, r) {
    const S = sim.S, T = S.tac;
    if (alive(f) && gunReady(S) && S.mode === 'aa' && S.prof === 'SU-25') T.on = true;
    S.fight.chase = T.on && alive(f);
    if (!alive(f)) { fly(S, r, -58, { alt: S.air.home.alt + 1500, vs: 4500 }); if (f) falls(S, f, r); return; }       // out of his turn at once, and up
    fly(S, r, T.on ? 52 : 40);
    if (!T.on) { closes(S, f, r, { hold: .9, kt: 60 }); turnsWith(S, f, r, { x: 6.3, y: 1, rate: 1.5, wobble: .15 }); return; }
    const kt = clamp((f.rng - .22) * 1500 + 8, 0, 190); f.v = S.air.tas - kt; closes(S, f, r, { hold: .22, kt });
    const a = aim(S, f, VM); turnsWith(S, f, r, { x: a.x, y: a.y, rate: 1.9, wobble: .1 });
  },
  /* behind him with a Sidewinder */
  nine(sim, f, r) {
    const S = sim.S, T = S.tac;
    if (!alive(f)) { fly(S, r, f && f.gone > 1.6 ? -42 : 0); if (f) falls(S, f, r); return; }
    if (sent(S)) { fly(S, r, 0); f.v = 235; closes(S, f, r, { hold: .7, kt: 90 }); f.bank = 0; return; }
    if (armed(S) && S.wpn && S.mode === 'aa') T.on = true;
    const p = f.on || glass(S, f), free = S.nine.unc; fly(S, r, T.on ? clamp(p.x * 7, 34, 50) : 0);
    f.v = 235; closes(S, f, r, { hold: T.on ? 1.12 : 2.2, kt: 135 });
    turnsWith(S, f, r, { x: !T.on ? 14 : free ? 1.5 : CAGED.x, y: !T.on ? .8 : free ? .75 : CAGED.y, rate: free ? .5 : clamp(ease(S, f, CAGED.x, CAGED.y) * .7, .6, 2.6), wobble: .12 });
    if (!T.on) f.hdg = f.brg - 4;
  },
  /* he shoots first */
  defend(sim, f, r) {
    const S = sim.S, T = S.tac, s = S.fight.shots.filter(o => o.at_me).pop();
    if (listening(S) && !f.radar) f.radar = 'search';
    if (listening(S) && system(S, 'mws') && !dead(S) && S.sw.cmspMode === 'man' && S.cm.prog === 'D') T.on = true;
    if (T.on) T.t += r;
    if (T.on && f.radar === 'search' && T.t > 8 && !T.beaten) { f.radar = 'track'; T.t = 8; }
    if (f.radar === 'track' && !T.beaten && T.t > (S.cm.jam ? 13 : 40)) { f.radar = 'launch'; T.since = T.since || .01; S.cm.out = 0; launchAt(S, f, { kind: 'r27', tof: 28 }); sim.emit('Missile launch.', 'bad'); }
    const says = f.radar === 'launch' && s ? dodge(S, s, { decoys: S.cm.out, need: 6, beam: 20 }) : null;
    if (says === 'beaten') { f.radar = 'search'; T.beaten = true; T.t = 0; sim.emit('It goes for the chaff and falls away behind you.', 'good'); }
    if (says === 'hit') { sim.emit(S.cm.out < 6 ? 'That one would have had you: not enough chaff in the air. He shoots again.' : 'That one would have had you: he was not on your beam. He shoots again.', 'bad'); f.radar = 'track'; T.t = 8; }
    if (T.since) T.since += r;
    /* away from him until he is abeam, and back in when it is over */
    const back = T.beaten && T.t > 3, hold = T.since > 1.6 && !back, rel = off180(f.brg - S.air.hdg), miss = back ? rel : hold ? off180(rel - 90) : 0;
    fly(S, r, clamp(miss * 4, -72, 72), T.since ? { ias: 300 } : {});
    f.hdg = f.brg + 180 + (T.beaten ? 50 : 0); closes(S, f, r, { hold: T.beaten ? 11 : f.radar === 'search' || !f.radar ? 14 : 10, kt: T.since && !back ? 420 : 760 });
  },
};
/* ---------------- who is out there ---------------- where each drill begins, and what is wrong in it that `setup.sw` cannot reach */
const him = (o = {}) => ({ type: 'su25', brg: 30, rng: 1, alt: 6000, hdg: 30, bank: 0, pitch: 0, v: 240, burner: false, radar: null, gone: null, ...o });
const SCENES = {
  dog: { sky: 'low', foe: him({ rng: .95 }), at: [6.3, 1] },
  nine: { sky: 'land', foe: him({ rng: 2.25, v: 235 }), at: [14, .8] },
  defend: { sky: 'land', foe: him({ type: 'mig29', brg: 60, rng: 18, alt: 14000, hdg: 240, v: 450 }) },
};
export const skyFor = S => (SCENES[S.air.scene] || {}).sky || 'desert';      // what the sky is: the desert where the jet is parked, or what the drill says.
export function scene(S) {
  const Q = SCENES[S.air.scene], a = S.air; if (!Q) return;
  a.home = { ias: a.ias, alt: a.alt }; a.tas = a.ias * (1 + a.alt * 2e-5); a.pitch = alpha(a.ias, 1); a.aoa = units(a.pitch);
  S.prof = 'F-15';
  S.fight.bore = LOW; S.fight.trigger = 'trigger';
  if (Q.foe) { S.fight.foes = [structuredClone(Q.foe)]; if (Q.at) { putOn(S, S.fight.foes[0], ...Q.at); S.fight.foes[0].hdg = a.hdg; } }
}

/* ---------------- a moment of it ---------------- */
export function combat(sim, dt, r) {
  const S = sim.S, Q = SCENES[S.air.scene], T = S.tac, c = S.cm, f = S.fight.foes[0];
  if (S.sw.cmsPress !== 'held') c.held = false;
  else if (!c.held && S.tm.cmsLong.ok) { c.held = true; if (S.sw.jmr !== 'on' || !cms(S)) no(sim, 'No jammer: the JMR switch on the CMSP is not at ON.'); else c.jam = !c.jam; }
  if (S.sw.jmr !== 'on' || !cms(S)) c.jam = false;
  if (c.left > 0) {
    if (dead(S)) c.left = 0;
    else if ((c.t -= r) <= 0) { const [ch, fl, gap] = PROGRAMS[c.prog]; c.t += gap; c.left--; if (c.ch >= ch) { c.ch -= ch; c.out += ch; } if (c.fl >= fl) c.fl -= fl; }
  }
  if (S.air.scene === 'defend' && !c.left && c.ch < 20) { c.ch = 240; c.fl = 120; sim.emit('The dispensers were nearly empty. In here you get full ones.', 'warn'); }
  if (S.air.scene === 'nine' && !S.nines && !sent(S) && S.fight.shots.every(s => s.t > 4)) { S.nines = 2; sim.emit('Both Sidewinders are gone. In here you get two new ones.', 'warn'); }
  T.burst = Math.max(0, T.burst - r);
  if (Q && roundsLeft(S) < 1 && !T.burst) { S.fight.gun.fired = 0; sim.emit('The drum was empty. In here you get a full one.', 'warn'); }
  const hot = gunReady(S) && S.mode !== 'nav' && (S.sw.trigger === 'second' || T.burst > 0);
  if (Q && r > 0) PLAY[S.air.scene](sim, f, r);
  gunTick(S, target(S), r, hot, { rate: RATE, vm: VM, need: 9, span: 47, rounds: ROUNDS });
  looks(sim, r);
  fightTick(S, dt, r);
}
/* the missile launch light, on the panel under the glareshield */
export const mlLit = S => lampTest(S) || launchSeen(S);
/* for the steps: what the scope says of him, -1 nothing, 0 searching, 1 locked, 2 a missile */
export const heard = S => { const p = rwrPicture(S); return p.on && p.list.length ? Math.max(...p.list.map(t => t.lock)) : -1; };
