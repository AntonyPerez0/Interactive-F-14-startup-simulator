/* ============================================================
   AV-8B N/A HARRIER II · THE TV IN THE NOSE
   The DMT: its switch on the pedestal, its page, what sensor select and the TDC do with it, and the drill that marks a building with it for the computer. From Chuck's AV-8B guide, pages 174-177 and 245-250.
   The release is auto.js, as with the pod. The picture is the pod's camera of kit/sensors.js with one field of view of its own; how wide that is, is ours. WIDE and NITE on the page do nothing here.

   S.dmt  what kit/sensors.js keeps of a camera, and
          how        'vv' it looks where you fly, under the marker; 'des' at the place that has been designated with it
          hand       the thumb is on the TDC and brings the cross on to him. slid: it has been moved since the place was designated: DESG TGT, and not STP (248). did: he has had it there once
          alt        feet over him to fly at from then on
   S.g    sensor     'tv': the stick and the TDC work it, and TV stands where INS was. 'lst': the laser spot tracker, that looks for somebody else's laser: AFT goes to and fro (174)
   What is designated is S.strike.mark, for the HUD, the EHSD and the computer alike.

   The run has two parts. Down a shallow dive with the marker near him, since in level flight that lies on the horizon and there is no ground under it; and from the press on level, along the line.
   ============================================================ */
import { LET_GO } from '../kit/fight.js';
import { again, find, groundAt, onGlass, pathOf, placeOf, RAD, range, under } from '../kit/ground.js';
import { podData, podFov, podState, podTick, podWords, slewTo } from '../kit/sensors.js';
import { ground, PAGES, setPage, STICK, storeKeys, storeWords } from './strike.js';
import { away, pace as level, toGo } from './auto.js';
import { drill, fpm, leg, struck } from './runs.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), three = v => String(Math.round((v % 360 + 360) % 360) % 360).padStart(3, '0');
export const dmtStart = () => podState({ on: false, fovs: [.95], mode: 'ccd', limit: { off: 60, up: 20, down: 60 }, how: 'vv', hand: false, slid: false, did: false, alt: 0 });
const powered = S => S.power && S.sw.dmtSw === 'on';
/* TV or LST, whoever looks through it */
const mine = S => S.g.sensor === 'tv' || S.g.sensor === 'lst';
export const tvOn = S => !!S.dmt && powered(S) && S.g.sensor === 'tv';
/* a place has been taken with it; that is where he stands */
export const seized = S => !!S.dmt && S.dmt.how === 'des' && !!S.strike.mark && (powered(S) || away(S));
const off = (S, m) => { const o = find(S, S.strike.at); return m ? Math.hypot(m.n - o.n, m.e - o.e) : 1e9; };
export const onSpot = S => seized(S) && off(S, S.strike.mark) < 60;

/* ---------------- a moment of it ---------------- */
const forget = S => { const D = S.dmt; D.how = 'vv'; D.at = D.id = null; D.hand = D.slid = D.did = false; S.strike.mark = null; S.g.hold = false; };
export function frame(sim, dt, real) {
  const S = sim.S, D = S.dmt; if (!D) return; D.on = powered(S);
  if (!D.on) { if (mine(S)) S.g.sensor = 'any'; if (D.how === 'des' && !away(S)) { forget(S); again(S, 'The DMT is off, and what it had designated is gone. You start the run again.'); } D.hand = false; return; }
  if (D.how === 'des' && !S.strike.mark && !away(S)) { forget(S); again(S, 'Nothing is designated any more. You start the run again.'); }
  if (D.how !== 'des') { D.at = D.id = null; D.az = 0; D.el = pathOf(S) - S.air.pitch; podTick(S, D, dt, { real }); return; }
  /* one press goes all the way, however far that is */
  const go = D.hand ? slewTo(S, D, S.strike.at, { near: .012 }) : null, gap = clamp(off(S, S.strike.mark) / range(S, S.strike.at).slant / RAD / (D.rate * podFov(D)) / 1.8, 1.6, 12);
  podTick(S, D, dt, { x: go ? go.x * gap : 0, y: go ? go.y * gap : 0, real });
  if (D.hand && D.at) { S.strike.mark = { n: D.at.n, e: D.at.e, u: groundAt(S, D.at.n, D.at.e) }; if (!go) { D.hand = false; D.did = true; const o = find(S, S.strike.at); D.id = o.id; S.strike.mark = { n: o.n, e: o.e, u: groundAt(S, o.n, o.e), id: o.id }; } }
}

/* ---------------- the stick and the throttle ---------------- */
STICK.any.sssAft = sim => {
  const S = sim.S; if (!S.dmt) return no(sim, 'No sensor answers to that side of the switch now.'); if (!powered(S)) return no(sim, 'The DMT is off: its switch on the pedestal first.');
  S.g.sensor = S.g.sensor === 'tv' ? 'lst' : 'tv'; if (S.g.sensor === 'lst') sim.emit('That is LST: it looks for a laser of somebody else, and there is none. AFT once more for TV.', 'warn'); return true;
};
STICK.tv = {
  tdc(sim) {
    const S = sim.S, D = S.dmt; if (D.hand) return no(sim, 'The cross is still moving. Let it stop first.');
    if (D.how === 'des' && S.strike.mark) { D.slid = false; if (S.g.wp === 'T0') S.g.t0 = { n: S.strike.mark.n, e: S.strike.mark.e, u: S.strike.mark.u }; return true; }      // T0 comes along, and it is STP again (248)
    const v = fpm(S), p = under(S, v.x, v.y); if (!p) return no(sim, 'There is only sky under the marker, and nothing to designate. In the dive it lies on the ground.');
    S.strike.mark = { n: p.n, e: p.e, u: groundAt(S, p.n, p.e) }; Object.assign(D, { how: 'des', at: { ...S.strike.mark }, id: null, slid: false, did: false, alt: clamp(S.air.alt - S.strike.floor - 400, 6000, 9500) });
    const d = off(S, S.strike.mark); if (d > AREA) sim.emit(`That is ${(Math.round(d / 1000) * 1000).toLocaleString('en-US')} ft from the ${drill(S).what}. SLEW brings the cross on to it.`, 'warn'); return true;
  },
  tdcSlew(sim) { const D = sim.S.dmt; if (D.how !== 'des') return no(sim, 'It does not move: until a place is designated the TV looks where you fly. TDC DOWN first.'); D.hand = D.slid = true; return true; },
};
/* undesignate, if it was designated with this one. null: that is not for me */
export function gives(sim) {
  const S = sim.S; if (!S.dmt || S.dmt.how !== 'des') return null; forget(S);
  if (!struck(S) && !away(S)) again(S, 'Nothing is designated any more. You start the run again.'); return true;
}

/* ---------------- its page ---------------- */
PAGES.dmt = {
  words: S => ({ ...storeWords(S), L1: 'CODE', L2: 'WIDE', L5: 'NITE', R5: 'EW', B5: 'POS/INS' }),
  keys: (S, side) => ({ ...storeKeys(S), R5: () => setPage(S, side, 'ew') }),
  data(S) {
    const D = S.dmt; if (!D) return { video: null, sens: 'INS' };
    return { video: D.on && S.g.sensor !== 'lst' ? podData(S, D) : null, on: D.on ? 1 : 0, sens: { tv: 'TV', lst: 'LST' }[S.g.sensor] || 'INS', gate: D.how === 'des' ? 1 : 0, hdg: three(S.air.hdg), alt: Math.round(S.air.alt / 10) * 10, bank: Math.round(S.air.bank), path: Math.round(pathOf(S) * 5) / 5 };
  },
  read(S) { const D = S.dmt; return !D || !D.on ? 'no picture, the DMT is off' : [{ tv: 'TV', lst: 'LST' }[S.g.sensor] || 'INS', D.how === 'des' ? 'designated, a small square in the cross' : 'it looks where you fly', S.g.sensor === 'lst' ? 'no laser found' : podWords(S, D)].join(', '); },
};

/* ---------------- how it is flown ---------------- */
/* what the marker is flown to: the ground a little beside him, for the guide only wants it in his area, and the TDC does the rest */
const beside = S => { const q = drill(S), o = find(S, S.strike.at), h = q.plan.hdg * RAD, [a, b] = q.dmt.beside; return { n: o.n + a * Math.cos(h) - b * Math.sin(h), e: o.e + a * Math.sin(h) + b * Math.cos(h), u: S.strike.floor }; };
export function plan(S) {
  const Q = drill(S), hold = leg(S) === 'hold' ? { hand: 0 } : {};
  return S.dmt.how === 'des' ? { ...Q.dmt.plan, alt: S.dmt.alt, dist: S.tac.went ? 1 : 0, ...hold } : { at: beside(S), dist: S.tac.went ? .5 : Q.plan.dist, ...hold };
}
/* Down to the place to press slower and slower, but only while the marker is near him: to get there the nose needs the world to go on, and the same on the line as long as he is not marked as he should be */
export function pace(S, Q, ready) {
  if (leg(S) !== 'aim' || away(S) || struck(S)) return level(S, Q, ready); const r = range(S, S.strike.at), side = Math.abs(r.az) > 14;
  if (S.dmt.how !== 'des') return side || !nearHim(S) ? .8 : clamp((r.nm - 8.4) / 2, .01, 1);
  const t = toGo(S); return ready ? Math.min(level(S, Q, ready), t > 30 ? 2.5 : t > 14 ? 1.4 : 1) : side ? .8 : clamp((r.nm - 5) / 2.5, .01, .8);
}

/* ---------------- what the steps ask ---------------- */
/* The marker lies on the ground near him, and has for a moment: near on the glass, and no more than so many feet over the ground, for at a flat angle a degree is a mile */
const AREA = 9000, beneath = S => { const v = fpm(S); return under(S, v.x, v.y); };
const close = S => { const p = placeOf(S, S.strike.at), g = onGlass(S, [p.n, p.e, groundAt(S, p.n, p.e)]), v = fpm(S); return !!g && Math.hypot(g.x - v.x, g.y - v.y) < 1.7 && off(S, beneath(S)) < AREA; };
export const nearHim = S => leg(S) === 'aim' && S.tac.steady >= 2.5 && close(S);
const late = S => S.tac.went || leg(S) === 'aim';
const page = S => S.sw.mpcdLBrt !== 'brt' ? 'mpcdLBrt' : S.lpg === 'dmt' ? '' : (late(S) ? 'fl' : 'gl') + (S.lpg === 'menu' ? 'L3' : 'B3');
export const DMTNEED = {
  dpow: S => S.sw.dmtSw === 'on' ? '' : 'dmtSw', dpage: page, clean: S => S.strike.mark && S.dmt.how !== 'des' ? 'undes' : '', tv: S => S.g.sensor === 'tv' ? '' : S.g.sensor === 'tpod' ? 'sssDown2' : 'sssAft',      // with the pod in charge AFT works the pod: that goes out of charge first
  take: S => seized(S) || !nearHim(S) ? '' : 'tdc', dt0: S => !seized(S) || S.g.wp === 'T0' && S.g.t0 ? '' : 'wpInc', put: S => !seized(S) || S.dmt.did && onSpot(S) || S.dmt.hand ? '' : 'tdcSlew',
};
export const targeted = S => seized(S) && S.g.wp === 'T0' && !!S.g.t0;
export const placed = S => onSpot(S) && S.dmt.did && !S.dmt.hand;
export const pulling = S => !!S.dmt && S.dmt.hand && !struck(S);
/* the way back to the map on the right display, large */
export const mapRight = S => S.sw.mpcdRBrt !== 'brt' ? 'mpcdRBrt' : S.rpg === 'ehsd' ? '' : S.rpg === 'menu' ? 'grL4' : 'grB3';
/* on the way down, as long as nothing is designated */
export const awaits = S => ground(S) && !!S.dmt && !seized(S) && leg(S) === 'aim' && !nearHim(S) ? close(S) ? 'The marker comes on to the ground near him.' : S.fight.stick.idle < LET_GO ? 'The marker is not near him yet. Let go of the stick, and you are flown there.' : 'The marker is not near him yet. You are flown there.' : '';
