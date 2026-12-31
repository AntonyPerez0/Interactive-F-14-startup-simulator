/* ============================================================
   A-10C II WARTHOG · THE TARGETING POD
   The LITENING under the right wing: its warm-up, its page on the right MFCD with the control page behind it, what the hats do with it while that screen is the sensor of interest, and the laser. The picture itself, and how the head
   turns, is podState() of kit/sensors.js. From Chuck's A-10C guide, pages 168-184, 224, 262-263 and 325-328. Whose the SPI is, and what follows from that, is ccrp.js; the painter is PAGES.tgp in instruments/glass.js.

   S.tgp  null in a drill without a pod, else what kit/sensors.js keeps (f 0 WIDE, 1 NARO; mode 'ccd', 'whot', 'bhot'; track '' 'area' 'point'; at, id; code), and
          z       the zoom, 0 to 9
          cold    seconds until it is ready: two minutes in DCS. In here WARM, and the last of them only with its page up, so that it is seen
          ag      A-G has been pressed: the head is out. Else STBY
          cntl    the control page is up
          latch   LATCH ON: the laser goes on with one press and off with the next
          hand    the thumb is on the slew control and brings the cross on to the target
          slaved  China hat forward, held: every sensor looks at the SPI. The HUD then has the TDC's square round the pod's diamond. With the steerpoint as the SPI the pod stays on that, whichever it is
          beam    LSR the laser, IR the pointer, which measures nothing, BTH both. Its button works in the drill that makes a markpoint

   What the fields of view are is worked out from the figure beside the cross, the metres under its right arm: 43 at 0Z and 4.6 miles, 7 at 8Z and 6.4 (pages 262 and 328). How much narrower NARO is the guide does not show.
   ============================================================ */
import { eye, find, groundAt, placeOf, RAD } from '../kit/ground.js';
import { podData, podFov, podLook, podState, podTick, podTrack, podWords, slave, slewTo } from '../kit/sensors.js';
import { spiTo } from './ccrp.js';
import { need } from './combat.js';
import { bothAt, takePad } from './desk.js';
import { bombCode, types } from './dsms.js';
import { RUNS } from './plans.js';
import { current, goodMark, markHere, written } from './points.js';
import { mfcdPage, screen } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, Q = S => S.strike && RUNS[S.air.scene] || {};
export const WARM = 9;
const BORE = -150 * 360 / 6400;                                             // so many degrees under the nose it looks when it has just come out: 150 mils, page 184
const WIDE = 2.7, NARO = .9, HAND = 1.5;                                    // degrees across at 0Z; and degrees a second under the thumb, whatever the zoom, near him
export const ARM = .218;                                                    // the arm of the cross, of half the picture
const podFresh = () => podState({ fovs: [WIDE, NARO], mode: 'ccd', laser: false, code: 1688, el: BORE, z: 0, cold: WARM, ag: false, cntl: false, latch: false, hand: false, slaved: false, beam: 'LSR', bore: 150 });

/* where a drill begins */
export function podStart(S) {
  const q = Q(S), o = q.pod; S.tgp = null; if (q.page) S.rPage = q.page; if (q.soi) S.soi = q.soi; if (!o) return;
  S.tgp = podFresh(); if (o.warm) Object.assign(S.tgp, { cold: 0, ag: !o.stby }); if (o.z) S.tgp.z = o.z; if (o.beam) S.tgp.beam = o.beam; frame(S, 0, 0);
}
export const podPower = S => S.sw.tgpPwr === 'on';
/* the head is out and looks */
export const podLooks = S => !!S.tgp && S.tgp.on;
/* the place it looks at, null for the sky or for a pod that does not look */
export const podPlace = S => { const P = S.tgp; if (!podLooks(S)) return null; if (P.id && find(S, P.id)) return { ...placeOf(S, P.id), id: P.id }; return podLook(S, P).to; };
export const podWarming = S => !!S.tgp && podPower(S) && S.tgp.cold > 0 && mfcdPage(S, 'R') === 'tgp';
export const firing = S => podLooks(S) && S.fires && S.sw.laser === 'on';      // by the switch too: the checklist asks what would be if that stood elsewhere

const free = P => { P.track = ''; P.id = null; P.at = null; P.az = 0; P.el = -P.bore * 360 / 6400; P.hand = false; };
export function podFrame(S, dt, real) {
  const P = S.tgp; if (!P) return;
  if (!podPower(S)) { if (P.ag || P.cold < WARM) { free(P); Object.assign(P, { cold: WARM, ag: false, cntl: false, slaved: false }); } }
  else if (P.cold > 0) P.cold = Math.max(mfcdPage(S, 'R') === 'tgp' ? 0 : WARM - 4, P.cold - real);
  frame(S, dt, real);
}
function frame(S, dt, real) {
  const P = S.tgp; P.on = podPower(S) && !P.cold && P.ag; P.zoom = 1 + P.z * .9;
  /* what it was looking at lies behind the jet by now, and the head stands at its stop: from there no thumb would bring it round */
  if (P.on && P.hand && podLook(S, P).off > 100) { P.at = null; P.id = null; P.az = 0; P.el = BORE; }
  P.rate = Math.max(HAND, P.on && P.hand ? beside(S) / 3 : 0) / podFov(P);                 // from far off faster, or it would take half a minute from the steerpoint
  const go = P.on && P.hand ? slewTo(S, P, S.strike.at, { near: .003 / podFov(P) }) : null; if (P.hand && (!go || !go.x && !go.y)) P.hand = false;
  if (P.on && P.slaved && S.spi === 'STPT' && S.pts) { P.id = null; P.track = ''; P.at = placeOf(S, current(S).at); }
  P.laser = ranges(S); podTick(S, P, dt, { x: go ? go.x : 0, y: go ? go.y : 0, real }); if (!P.on) S.strike.laser.on = false;
}

/* ---------------- the hats, with its screen as the sensor of interest ---------------- */
const dark = S => !S.tgp ? 'There is no pod in this one.' : mfcdPage(S, 'R') !== 'tgp' ? 'The right MFCD does not show the pod: the button under TGP.' : !podPower(S) ? 'The pod has no power: TGP on the armament panel.' : S.tgp.cold ? 'The pod is still warming up.' : !S.tgp.ag ? 'The pod is in STBY: the button under A-G brings its head out.' : '';
/* all of these: say(words) for what does not go */
export const podHats = {
  slew(S, say) { const why = dark(S); if (why) return say(why); const P = S.tgp; P.hand = true; P.track = P.track === 'point' ? 'area' : P.track; P.id = null; P.slaved = false; },
  field(S, say) { const why = dark(S); if (why) return say(why); S.tgp.f = 1 - S.tgp.f; },
  zoom(S, by, say) { const why = dark(S); if (why) return say(why); S.tgp.z = Math.max(0, Math.min(9, S.tgp.z + by)); },
  /* area, point, area: page 263 */
  track(S, say) { const why = dark(S) || (S.tgp.hand ? 'The cross is still on its way. Wait until it stands.' : ''); if (why) return say(why); const no_ = podTrack(S, S.tgp, S.tgp.track === 'area' ? 'point' : 'area'); if (no_) say(no_); else S.tgp.slaved = false; },      // it holds on to that now, and does not go back to the SPI by itself
  spi(S, say) { const why = dark(S) || (S.tgp.hand ? 'The cross is still on its way. Wait until it stands.' : !podPlace(S) ? 'There is only sky under the cross.' : ''); if (why) return say(why); spiTo(S, 'TGP'); },
  steerpoint(S, place, say) { const why = dark(S); if (why) return say(why); free(S.tgp); slave(S, S.tgp, place); },
  /* TMS RIGHT: a markpoint where it looks. Not measured with the laser, that is the ground where the line of sight comes down: behind him, page 306 */
  mark(S, say) {
    const why = dark(S) || (S.tgp.hand ? 'The cross is still on its way. Wait until it stands.' : !podPlace(S) ? 'There is only sky under the cross.' : !podLocked(S) ? 'That would mark the ground out there, and not him. TMS FORWARD until it says POINT first.' : ''); if (why) return say(why);
    const on = ranges(S), p = on ? placeOf(S, S.tgp.id) : behind(S); if (!on && goodMark(S)) return say('Without the laser that mark would lie on the ground behind him. In here markpoint A stays as it is, measured with the laser.'); markHere(S, p, on); if (!on) say('Markpoint A, but without the laser it lies on the ground behind him. In here that one is wiped: laser on, and TMS RIGHT once more.');
  },
  camera(S, to) { if (S.tgp) S.tgp.mode = { fwd: 'bhot', centre: 'ccd', aft: 'whot' }[to]; },
};

/* ---------------- the buttons of its page ---------------- by their numbers, for desk.js */
export function podKeys(S) {
  const P = S.tgp; if (!P || !podPower(S)) return {}; const out = P.cold ? sim => no(sim, 'NOT TIMED OUT: the pod is still warming up.') : null, page = P.cntl && P.ag;
  return {
    2: (s, sim) => { if (out) return out(sim); if (!P.ag) { P.ag = true; free(P); } }, 3: (s, sim) => { if (out) return out(sim); P.ag = P.cntl = P.slaved = false; free(P); if (S.spi === 'TGP') spiTo(S, 'STPT'); },
    ...(P.ag ? { 1: () => { P.cntl = !P.cntl; } } : {}), ...(P.ag && !page && marks(S) ? { 7: () => { P.beam = { LSR: 'IR', IR: 'BTH', BTH: 'LSR' }[P.beam]; } } : {}), ...(P.ag && !page ? { 5: (s, sim) => { free(P); if (S.pad) { P.bore = Math.min(999, +takePad(S)); P.el = -P.bore * 360 / 6400; } P.slaved = false; void sim; } } : {}),
    ...(page ? { 18: (s, sim) => { if (S.pad.length !== 4) return no(sim, S.pad ? `${S.pad} does not go in. A laser code has four figures.` : 'Nothing goes in: type the code on the UFC first, then press the button beside L.'); P.code = +takePad(S); }, 8: () => { P.latch = !P.latch; } } : {}),
  };
}
export const podSays = S => { const P = S.tgp; if (!P) return {}; return { 1: P.cntl ? 'RTN' : 'CNTL', 2: 'A-G', 3: 'STBY', 4: 'A-A', ...(P.cntl ? { 6: 'FOCUS RESET', 7: 'LL', 8: 'LATCH ' + (P.latch ? 'ON' : 'OFF'), 9: 'METRIC', 20: 'TAAF', 19: 'FRND ON', 18: 'L ' + P.code, 17: 'LSS 1688' } : { 5: 'B-S', 6: 'LSS', 7: P.beam }) }; };

/* ---------------- what the page shows ---------------- plain values */
/* what the laser measures: the pointer alone does not */
export const ranges = S => firing(S) && S.tgp.beam !== 'IR';
/* where the line of sight through the middle of him meets the ground */
function behind(S) { const p = placeOf(S, S.tgp.id), m = eye(S), g = groundAt(S, p.n, p.e), k = (m[2] - g) / Math.max(1, m[2] - p.u); return { n: m[0] + (p.n - m[0]) * k, e: m[1] + (p.e - m[1]) * k, u: g }; }
const marks = S => Q(S).ccrp?.by === 'MARK';
/* fall: seconds until it hits, or how long it would fall if it went now; gone: it has gone */
export function podShows(S, { fall, gone, time }) {
  const P = S.tgp, on = podPower(S), d = { state: !on ? 'off' : P.cold > WARM - 2.5 ? 'cold' : P.cold > 1.5 ? 'warm' : P.cold ? 'last' : P.ag ? 'ag' : 'stby', z: P.z, naro: P.f, cam: { ccd: 'CCD', whot: 'WHOT', bhot: 'BHOT' }[P.mode], alt: Math.round(S.air.alt / 10) * 10 };
  if (d.state !== 'ag') return d;
  const L = podLook(S, P), exact = marks(S) && ranges(S), p = marks(S) && P.id && !exact ? behind(S) : podPlace(S), h = L.hdg * RAD, a = (L.hdg - S.air.hdg) * RAD, k = Math.max(0, Math.min(1, (90 + L.pitch) / 90));
  return Object.assign(d, { video: podData(S, P), cntl: P.cntl ? 1 : 0, bore: P.bore, track: P.track.toUpperCase(), armed: S.sw.laserArm === 'arm' ? 1 : 0, fires: P.laser && !L.hidden ? S.t % .5 > .25 ? 2 : 1 : 0, nm: L.nm === null ? '' : L.nm.toFixed(1), at: p ? written(S, p) : '', beam: P.beam, el: p ? String(Math.round(placeOf(S, p).u - (p.id && !exact ? 4.5 : 0))) : '', code: P.code, latch: P.latch ? 'ON' : 'OFF',
    yard: L.slant ? Math.round(L.slant * Math.tan(podFov(P) / 2 * RAD) * ARM * .3048) + 'M' : '', time, clock: S.pts && !P.track && !gone ? '' : (gone ? 'I' : 'R') + mmss(fall ?? 300), north: [-Math.sin(h), Math.cos(h)].map(v => Math.round(v * 50) / 50), looks: [k * Math.sin(a), k * Math.cos(a)].map(v => Math.round(v * 100) / 100) });
}
const mmss = t => { t = Math.max(0, Math.min(5999, Math.round(t))); return String(Math.floor(t / 60)).padStart(3, '0') + ':' + String(t % 60).padStart(2, '0'); };
export function podReads(S) {
  const P = S.tgp; if (!podPower(S)) return 'TGP OFF'; if (P.cold) return 'NOT TIMED OUT'; if (!P.ag) return 'STBY';
  return `${P.cntl ? 'control page, ' : ''}${P.f ? 'NARO' : 'WIDE'} ${P.z}Z, ${podWords(S, P)}${P.hand ? ', the cross is moving' : ''}, laser code ${P.code}${P.cntl ? ', LATCH ' + (P.latch ? 'ON' : 'OFF') : ''}${firing(S) ? ', the laser is firing' : ''}`;
}

/* ---------------- the way there ---------------- each is '' when that is right, else the control for it */
/* switched on, on its page, warm, looking, and the sensor of interest */
export function podNeed(S) {
  const P = S.tgp; if (!P) return ''; if (bothAt(S, 'leftTgp') !== 'on') return 'tgpPwr'; const black = screen(S, 'R'); if (black) return black; const page = S.rPage === 'tgp' ? '' : 'rOsb15'; if (!P.ag) return page || (P.cold ? '' : 'rOsb2');
  return S.soi !== 'R' ? 'coolieHat' : page;                                 // in this order: a short push of that hat turns the page, and for the hint that must not look like getting somewhere
}
/* the same without a hand on it: it only has to look, and to be looked at */
export const eyesNeed = S => { const P = S.tgp; if (!P) return ''; if (bothAt(S, 'leftTgp') !== 'on') return 'tgpPwr'; return screen(S, 'R') || (S.rPage !== 'tgp' ? 'rOsb15' : P.ag || P.cold ? '' : 'rOsb2'); };
const on = S => S.tgp.track === 'point' && S.tgp.id === S.strike.at;
const lineTo = S => { const p = placeOf(S, S.strike.at), m = eye(S); return [p.n - m[0], p.e - m[1], p.u - m[2]]; };
/* degrees from the cross to him */
const beside = S => { const d = podLook(S, S.tgp).dir, v = lineTo(S); return Math.acos(Math.max(-1, Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / Math.hypot(...v)))) / RAD; };
/* the cross is near enough for POINT to take him, as podTrack() has it */
const near = S => beside(S) < Math.max(13 / Math.hypot(...lineTo(S)) / RAD, podFov(S.tgp) * .045);
export const crossOn = S => podLooks(S) && !S.tgp.hand && (on(S) || near(S));
export const podLocked = S => podLooks(S) && on(S);
/* he is large enough in the picture for POINT */
const large = S => { const P = S.tgp, r = podLook(S, P).slant || 1e6; return 24 / r / RAD > podFov(P) * .012; };
export const podFinds = S => !podLooks(S) || S.tgp.hand ? '' : on(S) ? '' : !crossOn(S) ? 'slew' : S.tgp.track === 'area' && !large(S) ? S.tgp.f ? 'dms' : 'chinaHat' : 'tms';
/* the same code as the bomb that is next, or already on its way */
const wanted = S => { const f = S.strike.falling.find(q => q.over === null && q.guide === 'laser'); return f ? f.code : bombCode(S) || Q(S).code || (marks(S) ? S.tgp.code : 0); };
export const sameCode = S => !!S.tgp && S.tgp.code === wanted(S);
function cntlPath(S, k) {
  const P = S.tgp; if (!podLooks(S)) return ''; const code = !sameCode(S), latch = !P.latch, done = k === 'main' ? !P.cntl && !code && !latch : k === 'latch' ? !latch : !code; if (done) return '';
  if (S.rPage !== 'tgp') return 'rOsb15'; if (k === 'main') { if (code || latch) return cntlPath(S, code ? 'code' : 'latch'); return 'rOsb1'; } if (!P.cntl) return 'rOsb1'; if (k === 'latch') return 'rOsb8'; const p = types(S, wanted(S), 'rOsb18', 0); return p[3] ? need(S, 'hud') : p[0];
}
/* k: 'page' the control page, 'pad' the figure is typed, 'code' taken, 'latch', 'main' back again */
export const cntlAt = (S, k) => { const P = S.tgp; return !podLooks(S) ? false : k === 'page' ? P.cntl || sameCode(S) && P.latch : k === 'pad' ? sameCode(S) || S.pad === String(wanted(S)) : k === 'code' ? sameCode(S) : k === 'latch' ? P.latch : !P.cntl && sameCode(S) && P.latch; };
export const cntlFirst = (S, k) => cntlAt(S, k) ? '' : cntlPath(S, { page: 'code', pad: 'code', code: 'code' }[k] || k);
export const beamNeed = S => S.tgp && podLooks(S) && !sameCode(S) ? cntlPath(S, 'code') : '';
export const latchNeed = S => S.tgp && podLooks(S) && !S.tgp.latch ? cntlPath(S, 'latch') : '';
export const mainNeed = S => S.tgp && podLooks(S) && S.tgp.cntl ? 'rOsb1' : '';
export const lsrNeed = S => S.tgp && podLooks(S) && S.tgp.beam === 'IR' ? S.rPage !== 'tgp' ? 'rOsb15' : S.tgp.cntl ? 'rOsb1' : 'rOsb7' : '';
/* a markpoint made while the laser measures: everything on the way to that; null while the cross is on its way or the pod warms up, and then nothing that comes after it is asked for either. With LATCH at OFF the laser fires for a blink only */
export function markNeed(S) {
  if (!S.pts || goodMark(S)) return ''; const id = podNeed(S) || podFinds(S); if (id) return id; if (!podLocked(S)) return null; if (bothAt(S, 'leftLaser') !== 'arm') return 'laserArm';
  return lsrNeed(S) || latchNeed(S) || mainNeed(S) || (ranges(S) ? 'tms' : 'laser');
}
