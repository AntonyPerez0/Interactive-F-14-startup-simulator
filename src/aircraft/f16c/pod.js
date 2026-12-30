/* ============================================================
   F-16C VIPER · THE TARGETING POD
   The LITENING on the right side of the intake: what it follows, what the stick does with it and what its page has. The picture itself, and how it turns, is podState() of
   kit/sensors.js. From Chuck's F-16C guide, pages 246-274, 347-351 and 382-385.

   S.pod  what kit/sensors.js keeps (f 0 WIDE, 1 NARO; zoom; mode 'ccd' TV, 'whot', 'bhot'; track '' 'area' 'point'; at, id), and
          z, to     the figure under WIDE or NARO, 0 to 9, and where the knob is turning it
          sp        snowplow: it looks straight ahead at the ground
          hand      the thumb is on the cursor and brings the cross on to the target
          cold      seconds until it is ready after its switch: about three minutes in DCS
          mine      what is designated is where it looks
   What it follows with no track of its own: in CCIP the pipper, else the steerpoint. With a track, the place it looks at is what the computer aims the bomb at (S.strike.mark).
   ============================================================ */
import { find, FT, groundAt, heightOver, placeOf, RAD, range, under } from '../kit/ground.js';
import { podData, podFov, podLook, podState, podTick, podTrack, podWords, slave, slewTo } from '../kit/sensors.js';
import { computed, delivery, groundMode, heatSeeker, lasing, laserReady, maverick, PAGES, pageOn, WORKS } from './strike.js';
import { stations } from './mav.js';
import { clockTo, goal, sight } from './runs.js';
import { placeAt, RUNS } from './plans.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* how far one turn of the knob goes: all the way, or to where the drill wants it. RUNS: zoom */
const stop = S => RUNS[S.air.scene].zoom || 9;
const COLD = 6, FAR = 10 * FT;                                                // FAR: snowplow, half of a 20 nm scale
export const podStart = () => ({ pod: podState({ fovs: [4.4, 1.25], mode: 'ccd', laser: false, z: 0, to: 0, sp: false, hand: false, cold: 0, mine: false }) });
export const podPower = S => S.power && S.sw.rightHdpt === 'on';
/* it only looks along with the pipper: in CCIP, with rockets and with the gun nothing can be designated with it */
const tied = S => groundMode(S) && !computed(S);
const steerpoint = S => { const p = S.g.pts[S.nav.no]; return p ? { n: p[0], e: p[1], u: groundAt(S, ...p) } : null; };
const ahead = S => { const h = S.air.hdg * RAD, n = S.strike.me.n + FAR * Math.cos(h), e = S.strike.me.e + FAR * Math.sin(h); return { n, e, u: groundAt(S, n, e) }; };

export function podFrame(S, dt, real) {
  const P = S.pod, T = S.strike, w = real === 0 ? 0 : dt;
  if (!podPower(S)) { P.cold = COLD; P.on = false; } else if (P.cold > 0) P.cold = Math.max(0, P.cold - w);
  P.on = podPower(S) && P.cold === 0;
  if (!P.on || tied(S)) { P.track = ''; P.hand = P.sp = false; P.id = null; }
  if (!P.track) { const q = tied(S) && sight(S), g = q && q.at ? under(S, q.at.x, q.at.y) : P.sp ? ahead(S) : P.mine ? steerpoint(S) : goal(S); if (g) slave(S, P, g); }
  if (P.z !== P.to) P.z = P.to > P.z ? Math.min(P.to, P.z + 7 * w) : Math.max(P.to, P.z - 7 * w); P.zoom = 1 + P.z * 8 / 9;
  /* the hand on the cursor: right on to him, however wide the picture is */
  const go = P.hand && P.track ? slewTo(S, P, T.at, { near: .004 / podFov(P) }) : null; if (P.hand && !go) P.hand = false;
  P.laser = P.on && lasing(S); P.code = S.g.code; podTick(S, P, dt, { x: go ? go.x * 1.6 : 0, y: go ? go.y * 1.6 : 0, real }); if (!P.on) T.laser.on = false;
  if (P.track) { const o = P.id && find(S, P.id), at = P.at; T.mark = { n: at.n, e: at.e, u: o ? groundAt(S, o.n, o.e) : at.u, ...(o ? { id: o.id } : {}) }; P.mine = true; } else if (P.mine) { T.mark = null; P.mine = false; }
}

/* ---------------- the stick on its page ---------------- */
const MODES = ['ccd', 'whot', 'bhot'], SHOWS = { ccd: 'TV', whot: 'WHOT', bhot: 'BHOT' };
const sensor = S => { S.pod.mode = MODES[(MODES.indexOf(S.pod.mode) + 1) % 3]; }, field = S => { S.pod.f = 1 - S.pod.f; };
const free = S => { const P = S.pod; P.track = ''; P.id = null; P.hand = P.sp = false; };
const dark = S => !podPower(S) ? 'The pod has no power: RIGHT HDPT, on the right console.' : S.pod.cold > 0 ? 'The pod is still starting up.' : '';
Object.assign(WORKS.tgp, {
  tms(sim, to) {
    const S = sim.S, P = S.pod, why = dark(S); if (why) return no(sim, why);
    if (to === 'left') { sensor(S); return; }
    if (tied(S)) return no(sim, `In ${delivery(S)} the pod looks where the pipper is, and nothing can be designated with it.`);
    if (to === 'down') { free(S); return; }                                 // with nothing to drop it lets go of the steerpoint, on the way to snowplow: page 349
    const say = podTrack(S, P, to.startsWith('up') ? 'point' : 'area'); if (say) return no(sim, say); P.sp = P.hand = false;
  },
  slew(sim) { const S = sim.S, P = S.pod, why = dark(S) || (P.track ? '' : P.sp ? 'It does not move in snowplow. TMS RIGHT first: that stops it on the ground.' : `It does not move: it follows the ${tied(S) ? 'pipper' : 'steerpoint. TMS RIGHT first'}.`); if (why) return no(sim, why); P.hand = true; },
  press() {},
  fov(sim) { const why = dark(sim.S); if (why) return no(sim, why); field(sim.S); },
  zoom(sim, by) { const why = dark(sim.S); if (why) return no(sim, why); const P = sim.S.pod, z = stop(sim.S); P.to = by <= 0 ? 0 : P.to < z ? z : 9; },
});

/* ---------------- its page ---------------- */
const BASE = [37 * 60 + 37.906, 115 * 60 + 45.415, 'W'];                      // N 37 37.906, W 115 45.415: where the target of page 348 stands. There the page has the letters, on 493, 502, 514 and 524 it has none
const angle = (v, k, wide) => k + String(Math.floor(v / 60)).padStart(wide, '0') + ' ' + (v % 60).toFixed(3).padStart(6, '0');
const written = (S, g) => { const p = placeAt(S, g.n, g.e, BASE), k = p.own ? ['', ''] : ['N', p.ew]; return [angle(p.lat, k[0], 2), angle(p.lng, k[1], p.ew === 'W' ? 3 : 2), Math.round(g.u)]; };
Object.assign(PAGES.tgp, {
  words(S) {
    const P = S.pod; if (!P.on) return podPower(S) ? { 1: 'STBY', 4: 'OVRD', 5: 'CNTL' } : {};
    return { 1: 'A-G', 2: S.mav.auto && heatSeeker(S) ? 'AUTO' : 'MAN', 3: P.f ? 'NARO' : 'WIDE', 4: 'OVRD', 5: 'CNTL', 6: SHOWS[P.mode], 7: 'N|T', 8: P.track || tied(S) ? '' : (P.sp ? '*' : '') + 'S|P', 9: 'C|Z', 10: 'T|G|T', 18: 'A|G|C', 20: 'GRAY|OFF' };
  },
  keys(S) { const P = S.pod; return !P.on ? {} : { ...(heatSeeker(S) ? { 2: () => { S.mav.auto = !S.mav.auto; } } : {}), 3: field, 6: sensor, ...(P.track || tied(S) ? {} : { 8: () => { P.sp = !P.sp; } }), ...(P.track ? { 9: free } : {}) }; },
  data(S) {
    const P = S.pod; if (!P.on) return { cold: podPower(S) ? 1 : 0 };
    const L = podLook(S, P), g = L.to, r = g && range(S, g), firing = S.strike.laser.on, mil = g ? 2 * L.slant * Math.tan(podFov(P) / 2 * RAD) * .3048 : 0, h = L.hdg * RAD, k = .957 * clamp((90 + L.pitch) / 90, 0, 1), a = (L.hdg - S.air.hdg) * RAD;
    return { video: podData(S, P), wide: P.f ? 0 : 1, z: Math.round(P.z), track: P.track ? 1 : 0, sp: P.sp ? 1 : 0, how: P.track.toUpperCase(), at: g ? written(S, g) : [], high: S.sw.rdrAlt === 'on' ? Math.round(heightOver(S) / 10) * 10 : '',
      yard: Math.round(mil * (P.track || P.sp ? .054 : .11)) + 'M', las: !laserReady(S) ? 0 : firing && Math.floor(S.t * 3) % 2 ? 0 : 1, rng: r ? (firing ? 'L' : 'T') + ' ' + (L.slant / FT).toFixed(1) : '', code: firing ? 'L' + P.code : '', time: clockTo(S), code2: 1688, ...(maverick(S) ? { sta: stations(S, 'tgp') } : {}),
      north: [-Math.sin(h), Math.cos(h) * Math.sin(-L.pitch * RAD)].map(v => Math.round(v * 50) / 50), looks: [k * Math.sin(a), -k * Math.cos(a)].map(v => Math.round(v * 100) / 100) };
  },
  read: S => S.pod.on ? `${S.pod.f ? 'NARO' : 'WIDE'} ${Math.round(S.pod.z)}Z, ${podWords(S, S.pod)}${S.strike.laser.on ? ', laser on' : ''}` : podPower(S) ? 'starting up' : 'off',
});

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const L = (S, n) => 'osbL' + n, astray = S => { const P = S.pod, m = podLook(S, P), o = placeOf(S, S.strike.at), r = range(S, o); return Math.hypot((r.az - (((m.hdg - S.air.hdg) % 360 + 540) % 360 - 180)) * Math.cos(r.el * RAD), r.el - m.pitch); };
/* it looks so far past him that nobody finds him again with the cursor: back to the steerpoint first */
const lost = S => S.pod.sp || !!S.pod.track && astray(S) > .6;
export const onTarget = S => S.pod.track === 'point' && S.pod.id === S.strike.at;
export const PODNEED = {
  pod: S => S.sw.rightHdpt === 'on' ? '' : 'rightHdpt',
  tgp(S) { const D = S.g.L; if (pageOn(S, 'L') === 'tgp') return ''; if (D.menu) return L(S, 19); const i = D.slots.indexOf('tgp'); return L(S, i < 0 ? 12 : 14 - i); },
  soi: S => S.g.soi === 'L' ? '' : 'dms',
  area: S => lost(S) ? 'tms' : S.pod.track ? '' : 'tmsR',
  naro: S => S.pod.f ? '' : 'expFov', zoom: S => S.pod.to >= stop(S) ? '' : 'manRng',
  over: S => onTarget(S) || astray(S) < .011 ? '' : 'cursor', point: S => onTarget(S) ? '' : 'tms',
};
/* the same for mav.js, which this file imports: in a circle only a function will do (tools/bundle.py) */
export const podNeed = (what, S) => PODNEED[what](S);
export const tmsWay = S => lost(S) ? 'DOWN' : 'UP';
export const podCold = S => podPower(S) && S.pod.cold > 0 ? `The pod starts up: ${Math.ceil(S.pod.cold)} s. In DCS it takes about 3 minutes.` : '';
