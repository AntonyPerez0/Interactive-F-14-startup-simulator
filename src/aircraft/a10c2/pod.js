/* ============================================================
   A-10C II WARTHOG · THE TARGETING POD
   The LITENING under the right wing: its warm-up, its page on an MFCD with the control page behind it, what the hats do with it while that screen is the sensor of interest, and the laser. The picture itself, and how the head
   turns, is podState() of kit/sensors.js. From Chuck's A-10C guide, pages 168-184, 224, 262-263 and 325-328. Whose the SPI is, and what follows from that, is ccrp.js; the painter is PAGES.tgp in instruments/glass.js.

   S.tgp  null in a drill without a pod, else what kit/sensors.js keeps (f 0 WIDE, 1 NARO; mode 'ccd', 'whot', 'bhot'; track '' 'area' 'point'; at, id; code), and
          z       the zoom, 0 to 9
          cold    seconds until it is ready: two minutes in DCS. In here WARM, and the last of them only with its page up, so that it is seen
          ag      A-G has been pressed: the head is out. Else STBY
          cntl    the control page is up
          latch   LATCH ON: the laser goes on with one press and off with the next
          hand    the thumb is on the slew control and brings the cross on to the target
          least   the nearest the cross has come to him under the thumb, degrees, and stuck: seconds since then
          with    somebody who drives, his id: once the cross has been on him, the thumb keeps it there, at AREA too, until it is sent elsewhere. In DCS AREA holds the ground, and he drives out of it
          slaved  China hat forward, held: every sensor looks at the SPI. The HUD then has the TDC's square round the pod's diamond. With the steerpoint as the SPI the pod stays on that, whichever it is
          beam    LSR the laser, IR the pointer, which measures nothing, BTH both. Its button works in the drill that makes a markpoint
          side    the MFCD the drill wants its page on: 'R', or 'L' (`side` in RUNS) where the right one is for the Maverick, page 340. In those it can be up on either, and is worked on the one that has it: podAt(). The hints go by `side`

   What the fields of view are is worked out from the figure beside the cross, the metres under its right arm: 43 at 0Z and 4.6 miles, 7 at 8Z and 6.4 (pages 262 and 328). How much narrower NARO is the guide does not show.
   ============================================================ */
import { eye, find, groundAt, KINDS, placeOf, RAD } from '../kit/ground.js';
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
export const ARM = .218, LONG = .42, GATE = .058;                           // the arm of the cross, of half the picture, and before something is tracked (pages 177, 340, 364 and 375); half the box of POINT, the same at every range and zoom: pages 369, 378 and 381
const STUCK = 1.5;                                                          // seconds at a stop
const REACH = 2.3;                                                          // the metres beside the long arm are so many times those of the short one: pages 375 and 376
const podFresh = () => podState({ fovs: [WIDE, NARO], mode: 'ccd', laser: false, code: 1688, el: BORE, z: 0, cold: WARM, ag: false, cntl: false, latch: false, hand: false, least: null, stuck: 0, with: null, slaved: false, beam: 'LSR', bore: 150, side: 'R' });

/* where a drill begins */
export function podStart(S) {
  const q = Q(S), o = q.pod; S.tgp = null; if (q.page) S.rPage = q.page; if (q.soi) S.soi = q.soi; if (!o) return;
  S.tgp = podFresh(); if (q.side) S.tgp.side = q.side; if (o.warm) Object.assign(S.tgp, { cold: 0, ag: !o.stby }); if (o.z) S.tgp.z = o.z; for (const k of ['beam', 'mode', 'code', 'latch']) if (o[k]) S.tgp[k] = o[k]; frame(S, 0, 0);
}
export const podPower = S => S.sw.tgpPwr === 'on';
/* the screen its page belongs on, and the one it is worked on: the sensor of interest if that has it, else whichever has it */
export const podSide = S => S.tgp ? S.tgp.side : 'R';
const shown = (S, side) => mfcdPage(S, side) === 'tgp', sides = S => podSide(S) === 'L' ? ['L', 'R'] : ['R', 'L'];
export const podAt = S => (S.soi === 'L' || S.soi === 'R') && shown(S, S.soi) ? S.soi : sides(S).find(side => shown(S, side)) || podSide(S);
/* the way the coolie hat goes to it; a button of the screen it belongs on, and the one under its tab. For the hints */
export const podWay = S => podSide(S) === 'L' ? 'LEFT, HELD' : 'RIGHT, HELD';
const key = (S, n) => (podSide(S) === 'L' ? 'lOsb' : 'rOsb') + n, tab = S => key(S, podSide(S) === 'L' ? 13 : 15), onIts = S => S[podSide(S) === 'L' ? 'lPage' : 'rPage'] === 'tgp';
/* the head is out and looks */
export const podLooks = S => !!S.tgp && S.tgp.on;
/* the place it looks at, null for the sky or for a pod that does not look */
export const podPlace = S => { const P = S.tgp; if (!podLooks(S)) return null; if (P.id && find(S, P.id)) return { ...placeOf(S, P.id), id: P.id }; return podLook(S, P).to; };
export const podWarming = S => !!S.tgp && podPower(S) && S.tgp.cold > 0 && shown(S, podAt(S));
export const firing = S => podLooks(S) && S.fires && S.sw.laser === 'on';      // by the switch too: the checklist asks what would be if that stood elsewhere

const free = P => { P.track = ''; P.id = P.with = null; P.at = null; P.az = 0; P.el = -P.bore * 360 / 6400; P.hand = false; };
export function podFrame(S, dt, real) {
  const P = S.tgp; if (!P) return;
  if (!podPower(S)) { if (P.ag || P.cold < WARM) { free(P); Object.assign(P, { cold: WARM, ag: false, cntl: false, slaved: false }); } }
  else if (P.cold > 0) P.cold = Math.max(shown(S, podAt(S)) ? 0 : WARM - 4, P.cold - real);
  frame(S, dt, real);
}
/* The thumb runs so many degrees behind one who drives, .3 of a second in slewTo(), and would never catch up with him: near enough is a little more than that */
const behindHim = S => { const o = find(S, S.strike.at); return o && o.v ? .3 * o.v * 1.688 * S.strike.pace / Math.hypot(...lineTo(S)) / RAD : 0; };
function frame(S, dt, real) {
  const P = S.tgp; P.on = podPower(S) && !P.cold && P.ag; P.zoom = 1 + P.z * .9;
  /* what it was looking at lies behind the jet by now, and the head stands at its stop: from there no thumb would bring it round */
  if (P.on && P.hand && podLook(S, P).off > 100) { P.at = null; P.id = null; P.az = 0; P.el = BORE; }
  /* and the same if its head stands at a stop on the way to one it could see: once he comes no nearer for a while, the cross is put on him. The world may hardly move meanwhile, so nothing else would end it */
  if (!P.on || !P.hand) { P.least = null; P.stuck = 0; } else { const b = beside(S); if (P.least === null || b < P.least - .02) { P.least = b; P.stuck = 0; } else P.stuck += real; if (P.stuck > STUCK && !podBlind(S)) { P.id = null; P.at = placeOf(S, S.strike.at); } }
  P.rate = Math.max(HAND, P.on && P.hand ? beside(S) / 3 : 0) / podFov(P);                 // from far off faster, or it would take half a minute from the steerpoint
  const go = P.on && P.hand ? slewTo(S, P, S.strike.at, { near: Math.max(.003, behindHim(S) * 1.4) / podFov(P) }) : null; if (P.hand && (!go || !go.x && !go.y)) { P.hand = false; P.with = !go && find(S, S.strike.at)?.v ? S.strike.at : null; }
  const o = find(S, P.id || P.with); if (P.blind > 4) P.with = null; else if (P.on && P.id && o && o.v) P.with = P.id; else if (P.on && P.with && !P.id && o) P.at = { n: o.n, e: o.e, u: groundAt(S, o.n, o.e) };
  if (P.on && P.slaved && S.spi === 'STPT' && S.pts) { P.id = P.with = null; P.track = ''; P.at = placeOf(S, current(S).at); }
  P.laser = ranges(S); podTick(S, P, dt, { x: go ? go.x : 0, y: go ? go.y : 0, real }); if (!P.on) S.strike.laser.on = false;
}

/* ---------------- the hats, with its screen as the sensor of interest ---------------- */
const dark = S => !S.tgp ? 'There is no pod in this one.' : !shown(S, podAt(S)) ? `The ${podSide(S) === 'L' ? 'left' : 'right'} MFCD does not show the pod: the button under TGP.` : !podPower(S) ? 'The pod has no power: TGP on the armament panel.' : S.tgp.cold ? 'The pod is still warming up.' : !S.tgp.ag ? 'The pod is in STBY: the button under A-G brings its head out.' : '';
/* all of these: say(words) for what does not go */
export const podHats = {
  slew(S, say) { const why = dark(S) || (podBlind(S) ? 'The pod cannot see him from here: it is turned as far as it goes, or a part of the jet is in the way.' : ''); if (why) return say(why); const P = S.tgp; P.hand = true; P.with = null; P.track = P.track === 'point' ? 'area' : P.track; P.id = null; P.slaved = false; },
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
    ...(P.ag ? { 1: () => { P.cntl = !P.cntl; } } : {}), ...(P.ag && !page && marks(S) ? { 7: () => { P.beam = { LSR: 'IR', IR: 'BTH', BTH: 'LSR' }[P.beam]; } } : {}), ...(P.ag && !page && P.mode !== 'ccd' ? { 5: (s, sim) => { free(P); if (S.pad) { P.bore = Math.min(999, +takePad(S)); P.el = -P.bore * 360 / 6400; } P.slaved = false; void sim; } } : {}),
    ...(page ? { 18: (s, sim) => { if (S.pad.length !== 4) return no(sim, S.pad ? `${S.pad} does not go in. A laser code has four figures.` : 'Nothing goes in: type the code on the UFC first, then press the button beside L.'); P.code = +takePad(S); }, 8: () => { P.latch = !P.latch; } } : {}),
  };
}
export const podSays = S => { const P = S.tgp; if (!P) return {}; return { 1: P.cntl ? 'RTN' : 'CNTL', 2: 'A-G', 3: 'STBY', 4: 'A-A', ...(P.cntl ? { 6: 'FOCUS RESET', 7: 'LL', 8: 'LATCH ' + (P.latch ? 'ON' : 'OFF'), 9: 'METRIC', 20: 'TAAF', 19: 'FRND ON', 18: 'L ' + P.code, 17: 'LSS 1688', ...(P.mode !== 'ccd' ? { 10: 'AGC', 16: 'INT COLD' } : {}) } : { ...(P.mode !== 'ccd' ? { 5: 'B-S' } : {}), 6: 'LSS', 7: P.beam }) }; };

/* ---------------- what the page shows ---------------- plain values */
/* what the laser measures: the pointer alone does not */
export const ranges = S => firing(S) && S.tgp.beam !== 'IR';
/* where the line of sight through the middle of him meets the ground */
function behind(S) { const p = placeOf(S, S.tgp.id), m = eye(S), g = groundAt(S, p.n, p.e), k = (m[2] - g) / Math.max(1, m[2] - p.u); return { n: m[0] + (p.n - m[0]) * k, e: m[1] + (p.e - m[1]) * k, u: g }; }
const marks = S => Q(S).ccrp?.by === 'MARK';
/* fall: seconds until it hits, or how long it would fall if it went now; gone: it has gone */
export function podShows(S, { fall, gone, time, none }) {
  const P = S.tgp, on = podPower(S), d = { state: !on ? 'off' : P.cold > WARM - 2.5 ? 'cold' : P.cold > 1.5 ? 'warm' : P.cold ? 'last' : P.ag ? 'ag' : 'stby', z: P.z, naro: P.f, cam: { ccd: 'CCD', whot: 'WHOT', bhot: 'BHOT' }[P.mode], alt: Math.round(S.air.alt / 10) * 10 };
  if (d.state !== 'ag') return d;
  const L = podLook(S, P), exact = marks(S) && ranges(S), p = marks(S) && P.id && !exact ? behind(S) : podPlace(S), h = L.hdg * RAD, a = (L.hdg - S.air.hdg) * RAD, k = Math.max(0, Math.min(1, (90 + L.pitch) / 90));
  return Object.assign(d, { video: podData(S, P), cntl: P.cntl ? 1 : 0, bore: P.bore, track: P.track.toUpperCase(), armed: S.sw.laserArm === 'arm' ? 1 : 0, fires: P.laser && !L.hidden ? S.t % .5 > .25 ? 2 : 1 : 0, nm: L.nm === null ? '' : L.nm.toFixed(1), at: p ? written(S, p) : '', beam: P.beam, el: p ? String(Math.round(placeOf(S, p).u - (p.id && !exact ? 4.5 : 0))) : '', code: P.code, latch: P.latch ? 'ON' : 'OFF',
    yard: L.slant ? Math.round(L.slant * Math.tan(podFov(P) / 2 * RAD) * ARM * (P.track ? 1 : REACH) * .3048) + 'M' : '', time, clock: none || S.pts && !P.track && !gone ? '' : (gone ? 'I' : 'R') + mmss(fall ?? 300), north: [-Math.sin(h), Math.cos(h)].map(v => Math.round(v * 50) / 50), looks: [k * Math.sin(a), k * Math.cos(a)].map(v => Math.round(v * 100) / 100) });
}
const mmss = t => { t = Math.max(0, Math.min(5999, Math.round(t))); return String(Math.floor(t / 60)).padStart(3, '0') + ':' + String(t % 60).padStart(2, '0'); };
export function podReads(S) {
  const P = S.tgp; if (!podPower(S)) return 'TGP OFF'; if (P.cold) return 'NOT TIMED OUT'; if (!P.ag) return 'STBY';
  return `${P.cntl ? 'control page, ' : ''}${P.f ? 'NARO' : 'WIDE'} ${P.z}Z, ${podWords(S, P)}${P.hand ? ', the cross is moving' : ''}, laser code ${P.code}${P.cntl ? ', LATCH ' + (P.latch ? 'ON' : 'OFF') : ''}${firing(S) ? ', the laser is firing' : ''}`;
}

/* ---------------- the way there ---------------- each is '' when that is right, else the control for it */
/* switched on, on its page, warm, looking, and the sensor of interest */
export function podNeed(S) {
  const P = S.tgp; if (!P) return ''; if (bothAt(S, 'leftTgp') !== 'on') return 'tgpPwr'; const black = screen(S, podSide(S)); if (black) return black; const page = onIts(S) ? '' : tab(S); if (!P.ag) return page || (P.cold ? '' : key(S, 2));
  return S.soi !== podSide(S) ? 'coolieHat' : page;                                 // in this order: a short push of that hat turns the page, and for the hint that must not look like getting somewhere
}
/* the same without a hand on it: it only has to look, and to be looked at */
export const eyesNeed = S => { const P = S.tgp; if (!P) return ''; if (bothAt(S, 'leftTgp') !== 'on') return 'tgpPwr'; return screen(S, podSide(S)) || (!onIts(S) ? tab(S) : P.ag || P.cold ? '' : key(S, 2)); };
const on = S => S.tgp.track === 'point' && S.tgp.id === S.strike.at;
const lineTo = S => { const p = placeOf(S, S.strike.at), m = eye(S); return [p.n - m[0], p.e - m[1], p.u - m[2]]; };
/* degrees from the cross to him */
const beside = S => { const d = podLook(S, S.tgp).dir, v = lineTo(S); return Math.acos(Math.max(-1, Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / Math.hypot(...v)))) / RAD; };
/* the cross is near enough for POINT to take him, as podTrack() has it */
const near = S => beside(S) < Math.max(13 / Math.hypot(...lineTo(S)) / RAD, podFov(S.tgp) * .045);
export const crossOn = S => podLooks(S) && !S.tgp.hand && (on(S) || near(S));
export const podLocked = S => podLooks(S) && on(S);
/* he is where its head does not turn to */
export const podBlind = S => { const o = find(S, S.strike.at); return podLooks(S) && !!o && !!podLook(S, { ...S.tgp, id: o.id }).hidden; };
/* it has him, without a hand: for a run that begins again */
export function podHolds(S) { const P = S.tgp, o = find(S, S.strike.at); if (podLooks(S) && o) Object.assign(P, { id: o.id, at: placeOf(S, o), track: 'point', blind: 0, hand: false }); }
/* he is large enough in the picture for POINT */
const large = S => { const P = S.tgp, r = podLook(S, P).slant || 1e6; return 24 / r / RAD > podFov(P) * .012; };
/* and nothing while he is where it cannot look */
export const podFinds = S => !podLooks(S) || S.tgp.hand || on(S) || podBlind(S) ? '' : !crossOn(S) ? 'slew' : S.tgp.track === 'area' && !large(S) ? S.tgp.f ? 'dms' : 'chinaHat' : 'tms';
/* the same code as the bomb that is next, or already on its way */
const wanted = S => { const f = S.strike.falling.find(q => q.over === null && (q.guide === 'laser' || KINDS[q.kind].lases)); return f ? f.code : Q(S).codes ? Q(S).code : bombCode(S) || Q(S).code || (marks(S) ? S.tgp.code : 0); };
export const sameCode = S => !!S.tgp && S.tgp.code === wanted(S);
function cntlPath(S, k) {
  const P = S.tgp; if (!podLooks(S)) return ''; const code = !sameCode(S), latch = !P.latch, done = k === 'main' ? !P.cntl && !code && !latch : k === 'latch' ? !latch : !code; if (done) return '';
  if (!onIts(S)) return tab(S); if (k === 'main') { if (code || latch) return cntlPath(S, code ? 'code' : 'latch'); return key(S, 1); } if (!P.cntl) return key(S, 1); if (k === 'latch') return key(S, 8); const p = types(S, wanted(S), key(S, 18), 0); return p[3] ? need(S, 'hud') : p[0];
}
/* k: 'page' the control page, 'pad' the figure is typed, 'code' taken, 'latch', 'main' back again */
export const cntlAt = (S, k) => { const P = S.tgp; return !podLooks(S) ? false : k === 'page' ? P.cntl || sameCode(S) && P.latch : k === 'pad' ? sameCode(S) || S.pad === String(wanted(S)) : k === 'code' ? sameCode(S) : k === 'latch' ? P.latch : !P.cntl && sameCode(S) && P.latch; };
export const cntlFirst = (S, k) => cntlAt(S, k) ? '' : cntlPath(S, { page: 'code', pad: 'code', code: 'code' }[k] || k);
export const beamNeed = S => S.tgp && podLooks(S) && !sameCode(S) ? cntlPath(S, 'code') : '';
export const latchNeed = S => S.tgp && podLooks(S) && !S.tgp.latch ? cntlPath(S, 'latch') : '';
export const mainNeed = S => S.tgp && podLooks(S) && S.tgp.cntl ? key(S, 1) : '';
export const lsrNeed = S => S.tgp && podLooks(S) && S.tgp.beam === 'IR' ? !onIts(S) ? tab(S) : S.tgp.cntl ? key(S, 1) : key(S, 7) : '';
/* a markpoint made while the laser measures: everything on the way to that; null while the cross is on its way or the pod warms up, and then nothing that comes after it is asked for either. With LATCH at OFF the laser fires for a blink only */
export function markNeed(S) {
  if (!S.pts || goodMark(S)) return ''; const id = podNeed(S) || podFinds(S); if (id) return id; if (!podLocked(S)) return null; if (bothAt(S, 'leftLaser') !== 'arm') return 'laserArm';
  return lsrNeed(S) || latchNeed(S) || mainNeed(S) || (ranges(S) ? 'tms' : 'laser');
}
