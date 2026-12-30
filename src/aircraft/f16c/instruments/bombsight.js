/* ============================================================
   F-16C · THE HUD OVER THE GROUND
   What the HUD has more of in A-G: the fall line and the pipper, the delay cue and the pull-up cue, the strafe ring, the steering line with its cue, the
   box on the target, the line that points to him, the steerpoint, the range scale and the marks of a Maverick. Where everything is comes
   from sight() in runs.js; sizes are degrees, measured on the pictures of pages 325 to 435 of Chuck's guide.

   sightData(S) → the plain numbers, or null. drawSight(c, d, { px, deg, say }) lays them on the glass: px turns { x, y } in degrees of the gun cross into pixels
     line [from, to], pip, held     fall line and pipper; tdc: the delay cue, up: the pull-up cue; bar: the rockets reach him
     ring { at, r, rng }            the strafe ring: how far it is, and the range that has been set, ft
     asl [top, foot], cue           the steering line and the cue that comes down it
     box { at, big }                the target. far: he is off the glass: the box is crossed, and a line with so many degrees points to him
     tll [x, y]                     which way he is, or the steerpoint, off to the side: the same line without the figure. crossed: the box is, although no line points to it. clean: nothing stands under the weapon's word
     harm { half, lit }, loft       the box of a HARM, so wide to each side, and lit or not while it flashes; and the cues of the pull-up on the steering line: [the longest, the shortest, the best or null], where the middle of each stands
     stp { at, off }                the steerpoint. tad { at, way }: the small circle beside the marker, whose tail points to it: upright, and it is dead ahead
     scale { min, max, at, say }    the range scale, 20 nm high, for a Maverick (`say`: with the miles beside the caret) and a WCMD; for a HARM and a JSOW 80 (`top`), with a tick where its lower part begins, `foot` and `turn` under it, and `say` the words at the caret. eye: { x, y } where the missile looks. cross: the BORE cross
   ============================================================ */
import { computed, gps, harm, jsow, kit, lasing, marksByEye, maverick, smart } from '../strike.js';
import { ENVELOPE, eyeAt, measured, ring as eyeRing } from '../mav.js';
import { clockTo, fpm, goal, inGlass as seen, pullUp, sight, toGo, toHit, weapon } from '../runs.js';
import { cues, reach, ready } from '../harm.js';
import { boxOn } from '../mark.js';
import { flightTime, FT, impact, onGlass, pathOf, range } from '../../kit/ground.js';
import { leftOf } from '../../kit/sensors.js';
import { line, ring } from '../../../core/glyphs.js';

const RAD = Math.PI / 180, r2 = v => Math.round(v * 100) / 100, P2 = p => p && [r2(p.x), r2(p.y)], hyp = Math.hypot;
/* The part of the glass that shows symbols. What is outside it is held on a circle round its middle */
const MID = -5.9, RIM = 7.7;
const held = p => { const l = hyp(p.x, p.y - MID) || 1; return { x: p.x / l * RIM, y: MID + (p.y - MID) / l * RIM }; };
/* a place on the glass or at its rim, also one that is behind you: that is somewhere to the side */
function spot(S, w) { const g = onGlass(S, w); if (g && seen(g)) return { at: P2(g), off: 0 }; const r = range(S, w); return { at: P2(held(g || { x: Math.sign(r.az) * 60, y: -20 })), off: 1 }; }
/* miles, and inside one of them hundreds of feet */
const far = ft => ft >= FT ? 'F' + (ft / FT).toFixed(1).padStart(5, '0') : 'F ' + String(Math.round(ft / 100)).padStart(3, '0');
const three = v => String(Math.round(v)).padStart(3, '0');

/* the steerpoint as the HUD has it in NAV too */
export const steerMark = S => { const p = S.g.pts[S.nav.no]; return p ? spot(S, { n: p[0], e: p[1] }) : null; };
/* On the guide's pictures (333, 338, 340, 366, 388) it stands level with the marker, beside it by as much as you have to turn, but never further than 2.9 degrees */
export const tadpole = S => { const p = S.g.pts[S.nav.no]; if (!p) return null; const r = range(S, { n: p[0], e: p[1] }), f = fpm(S); return { at: P2({ x: f.x + Math.max(-2.9, Math.min(2.9, r.az)), y: f.y }), way: Math.round(r.az) }; };
const ways = r => three((r.brg + 360) % 360) + ' ' + (r.x / FT < 9.95 ? (r.x / FT).toFixed(1) : ' ' + Math.round(r.x / FT));
/* the steering line goes no further to the side than 5.4 degrees, and waits there for you to turn */
const aside = (S, q) => { const o = q.steer ? Math.max(-5.4, Math.min(5.4, q.steer.off)) - q.steer.off : 0, b = S.air.bank * RAD; return p => ({ x: p.x + o * Math.cos(b), y: p.y + o * Math.sin(b) }); };
export function sightData(S) {
  const q = sight(S); if (!q) return null;
  const d = { fp: P2(q.fpm), how: q.how, low: q.how === 'STRF' ? 1 : 0 }, w = goal(S), p = steerMark(S), fcr = S.sw.fcrPwr === 'on';
  if (p) d.stp = p;
  if (harm(S)) return harmSight(S, d, q, w); if (maverick(S)) return mavSight(S, d, q, w);
  /* DTOS and VIS before the mark: the box, on the flight path marker or where it has been laid. Pages 355 and 373 */
  if (marksByEye(S) && !S.strike.mark) { const b = boxOn(S), h = S.g.pts[S.nav.no], r = gps(S) ? h && range(S, { n: h[0], e: h[1] }) : w && range(S, w); if (b && seen(b)) d.box = { at: P2(b), big: .6 }; if (gps(S)) { delete d.stp; d.clean = 1; d.tll = aimAt(S, r); } d.say = ['', r ? clockTo(S) : '', r ? ways(r) : '']; return d; }
  if (gps(S) && w) return gpsSight(S, d, q, w);
  if (computed(S) && w) {
    const r = range(S, w), b = spot(S, w), s = toHit(S) !== null;
    const by = aside(S, q);
    if (q.steer?.top && q.steer.foot) { const u = by(q.steer.top), v = by(q.steer.foot); d.asl = [P2({ x: u.x + (u.x - v.x) * .5, y: u.y + (u.y - v.y) * .5 }), P2(v)];      // from the top of the glass to its foot
      const c = by(q.bar && !s ? q.bar : q.steer.mid); d.cue = [r2(c.x), r2(q.bar && !s ? c.y : c.y + 3)]; }
    if (!S.strike.mark) delete d.stp;                                         // the box is on it
    d.box = { at: b.at, big: q.how === 'CCRP' ? .4 : .6 }; const g = onGlass(S, w);
    if (b.off) { const l = hyp(...b.at), g = onGlass(S, w); d.far = [r2(b.at[0] / l), r2(b.at[1] / l), g ? Math.round(Math.atan(hyp(g.x, g.y) * RAD) / RAD / 10) * 10 : Math.round(Math.abs(r.az) / 10) * 10]; }
    d.say = [b.off && !S.strike.mark || !fcr && !lasing(S) ? '' : far(r.slant), clockTo(S), ways(r)];
    if (q.how === 'CCRP') return d;
    d.say[0] = '';
    /* marked with a press in CCIP, page 338: the range is still that of a bomb let go now, the steerpoint stays, and nothing points to him once he is off the glass */
    if (S.g.post) { d.tad = tadpole(S); const f = impact(S, weapon(S)); d.box.big = .4; if (b.off) { delete d.box; delete d.far; } d.say = [f && fcr ? far(f.slant) : '', clockTo(S), null]; }
    /* pages 373 and 374: the bracket from the furthest to the nearest it gets to, and over the time to him the seconds to the release, for the last ten of them; on page 493, with the HTS pod, they are there much sooner */
    if (smart(S)) { d.scale = { min: q.min, max: q.max, at: r2(r.x / FT) }; const t = toGo(S); if (!s && t !== null && t > 0 && t < (S.hts.hung ? 60 : 10)) d.say[0] = '00:' + String(Math.floor(t)).padStart(2, '0'); }
    return d;
  }
  d.say = [q.slant && fcr && q.how ? far(q.slant) : '', null, null];
  if (!q.at) return d;
  d.pip = P2(q.at); d.held = q.held ? 1 : 0; if (q.how !== 'STRF') d.tad = tadpole(S);
  if (q.how === 'STRF') { d.ring = { r: Math.round(q.slant / 20) * 20, rng: S.g.rng }; return d; }
  if (S.stores.sel === 'hydra') { d.bar = !q.held && q.slant < 8000 ? 1 : 0; return d; }
  d.line = [P2(q.line[0]), P2(q.line[1])];
  /* it stands as far over the pipper as the true point is under it, but never nearer the marker than 4 degrees */
  if (q.held) { const [a, b] = q.line, l = hyp(b.x - a.x, b.y - a.y), k = Math.max(4, l - q.under) / l; d.tdc = [r2(a.x + (b.x - a.x) * k), r2(a.y + (b.y - a.y) * k)]; }
  const u = pullUp(S); if (u !== null && u < 11) d.up = r2(u);
  return d;
}

/* the line that points to somebody off to the side: which way, or nothing */
const aimAt = (S, r) => { if (!r || Math.abs(r.az) < 8) return null; const x = Math.sin(r.az * RAD), y = Math.sin(Math.max(-60, r.el) * RAD), l = hyp(x, y); return [r2(x / l), r2(y / l)]; };
/* A JDAM, pages 499 to 508, and a JSOW, 514 to 526: that one has 80 miles on its scale, and JIZ at the caret in the zone. With nothing left to drop the line and the cue go. The cue comes down in the last ten seconds and stays level with the marker as long as he is in the zone; and there is a clock over the bearing: when it will go, and then when it will hit */
const wall = t => [3600, 60, 1].map((k, i) => String(Math.floor((55800 + t) / k % (i ? 60 : 24))).padStart(2, '0')).join('');
function gpsSight(S, d, q, w) {
  const r = range(S, w), b = spot(S, w), by = aside(S, q), hit = toHit(S), t = toGo(S), more = leftOf(S) > 0 || S.g.hold; delete d.stp;
  if (more && q.steer?.top && q.steer.foot && q.bar) { const u = by(q.steer.top), v = by(q.steer.foot), c = by(q.bar); d.asl = [P2({ x: u.x + (u.x - v.x) * .5, y: u.y + (u.y - v.y) * .5 }), P2(v)]; d.cue = P2(c); }
  d.box = { at: b.at, big: .6 }; if (b.off) { d.crossed = 1; d.tll = aimAt(S, r); }
  d.scale = { min: q.min, max: q.max, at: r2(r.x / FT), ...(jsow(S) ? { top: 80, say: q.inZone ? 'JIZ' : '' } : {}) };
  d.clean = 1; d.say = [hit !== null || t > 0 ? clockTo(S).slice(1) : '', t === null && hit === null ? '' : wall(hit !== null ? kit(S).hits : S.t + (t > 0 ? t : flightTime(S, S.stores.sel, w))), ways(r)]; return d;
}
/* A Maverick. PRE: the steering line, the box and the range scale, pages 399, 402 and 414. VIS: no line, and before the mark the box on the flight path marker with the missile's ring in it, 424 to 426.
   BORE: the large cross, with time and miles to the steerpoint, 418 to 420 */
function mavSight(S, d, q, w) {
  const eye = eyeRing(S), pre = q.how === 'PRE', cross = q.how === 'BORE' && eyeAt(S), r = w && range(S, w), at = measured(S);
  if (eye && seen(eye)) d.eye = P2(eye); if (cross && seen(cross)) d.cross = P2(cross);
  const ruler = () => { d.scale = { ...ENVELOPE, at: r2(at), say: 1 }; };
  if (q.how === 'BORE') { d.say = ['', null, null]; if (w) ruler(); return d; }
  if (marksByEye(S) && !S.strike.mark) { const b = boxOn(S); if (b && seen(b)) d.box = { at: P2(b), big: .6 }; d.say = ['', r ? clockTo(S) : '', r ? ways(r) : '']; return d; }
  if (!w) return d;
  const b = spot(S, w), top = q.steer?.top, foot = q.steer?.foot; if (pre && top && foot) d.asl = [P2({ x: top.x + (top.x - foot.x) * .5, y: top.y + (top.y - foot.y) * .5 }), P2(foot)];
  if (!S.strike.mark) delete d.stp; d.box = { at: b.at, big: .6 }; if (b.off) { const l = hyp(...b.at), g = onGlass(S, w); d.far = [r2(b.at[0] / l), r2(b.at[1] / l), g ? Math.round(Math.atan(hyp(g.x, g.y) * RAD) / RAD / 10) * 10 : Math.round(Math.abs(r.az) / 10) * 10]; }
  d.say = ['', clockTo(S), ways(r)]; ruler(); return d;
}
/* A HARM, pages 451 to 471. HAS: its box, and the steerpoint as ever. POS: the steering line, the box on the steerpoint, the scale, and the cues, which stand much nearer to the marker than they are: .058 of a degree for each one */
const NEAR_ = .058;
function harmSight(S, d, q, w) {
  const H = S.harm, pos = H.mode === 'POS'; d.say = ['', null, null]; if (!H.on || H.page) { d.tad = tadpole(S); return d; }
  d.harm = { half: pos && H.sub === 'EOM' ? 2 : 4, lit: ready(S) && Math.floor(S.t * 4) % 2 ? 0 : 1 };
  if (!pos || !w) { d.tad = tadpole(S); return d; }
  const r = range(S, w), nm = r.x / FT, Z = reach(S), L = cues(S), path = pathOf(S), b = spot(S, w), by = aside(S, q); if (!S.strike.mark) delete d.stp; d.box = { at: b.at, big: .6 };
  if (b.off) { const l = hyp(...b.at); d.far = [r2(b.at[0] / l), r2(b.at[1] / l), null]; }
  if (q.steer?.top && q.steer.foot && q.steer.mid) {
    const u = by(q.steer.top), v = by(q.steer.foot), m = by(q.steer.mid), l = hyp(u.x - v.x, u.y - v.y) || 1, on = a => { const k = (a - path) * NEAR_; return [r2(m.x + (u.x - v.x) / l * k), r2(m.y + (u.y - v.y) / l * k)]; };
    d.asl = [P2({ x: u.x + (u.x - v.x) * .5, y: u.y + (u.y - v.y) * .5 }), P2(v)]; if (L) d.loft = [on(L.most), on(L.least), L.best === null ? null : on(L.best)];
  }
  const inside = nm <= Z.mmz, over = nm - Z.level, eom = H.sub === 'EOM', ruk = H.sub === 'RUK', turn = Math.round(inside ? r.az : 0);
  d.scale = { top: 80, min: Z.min, max: r2(Z.max), at: r2(nm), say: ruk ? '' : inside ? eom ? '' : 'A' + Math.round(L.best) : String(Math.max(10, Math.round(19 + (over - 6) * 1.9))), ...(ruk ? {} : { tick: r2(Z.mmz), foot: Math.round(Math.min(eom ? 999 : 136, S.air.alt / 100 + (eom ? 8 : 9 + 3.4 * Math.max(0, path)))) }), ...(eom ? { turn: turn ? (turn < 0 ? 'L' : 'R') + String(Math.abs(turn)).padStart(2, '0') : '00' } : {}) };
  const t = inside ? 0 : (nm - Z.mmz) / Math.max(60, S.air.tas) * 3600; d.say = ['', ruk ? '' : three(Math.floor(t / 60)) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), ways(r)]; return d;
}
/* round corners like any other line: a square or a bracket about a place */
export function drawSight(c, d, { px, deg, say }) {
  const at = p => px({ x: p[0], y: p[1] }), dot = (x, y) => { c.beginPath(); c.arc(x, y, 1.15, 0, 7); c.fill(); };
  if (d.stp) {                                                                // a diamond; at the rim it is crossed all over
    const [x, y] = at(d.stp.at), r = .22 * deg; line(c, x, y - r, x + r, y, x, y + r, x - r, y, x, y - r);
    if (d.stp.off) for (const s of [-1, 1]) for (const o of [-.34, .34]) line(c, x - r * .75 + r * o, y - s * (r * .75 + r * o), x + r * .75 + r * o, y + s * (r * .75 - r * o));
  }
  if (d.tad) { const [x, y] = at(d.tad.at), a = d.tad.way * RAD, r = .165 * deg; ring(c, x, y, r); line(c, x + Math.sin(a) * r, y - Math.cos(a) * r, x + Math.sin(a) * .95 * deg, y - Math.cos(a) * .95 * deg); }
  if (d.line) { const [x, y] = at(d.line[0]), [u, v] = at(d.line[1]), l = hyp(u - x, v - y) || 1, k = Math.max(0, l - .3 * deg) / l; line(c, x, y, x + (u - x) * k, y + (v - y) * k); }      // as far as the ring: the dot stands alone in it
  if (d.tdc) { const [x, y] = at(d.tdc); line(c, x - .47 * deg, y, x + .47 * deg, y); }
  if (d.pip && !d.ring) { const [x, y] = at(d.pip); ring(c, x, y, .3 * deg); dot(x, y); if (d.bar) line(c, x - .36 * deg, y - .38 * deg, x + .36 * deg, y - .38 * deg); }
  if (d.up !== undefined) { const [x, y] = at([d.fp[0], d.fp[1] - d.up]), w = .55 * deg, h = .27 * deg; line(c, x - w, y - h, x - w, y, x + w, y, x + w, y - h); }
  if (d.ring) strafeRing(c, at(d.pip), deg, d.ring, dot);
  if (d.asl) line(c, ...at(d.asl[0]), ...at(d.asl[1]));
  if (d.cue) { const [x, y] = at(d.cue); c.save(); c.lineWidth *= 1.7; line(c, x - .31 * deg, y, x + .31 * deg, y); c.restore(); }
  if (d.box) { const [x, y] = at(d.box.at), r = d.box.big / 2 * deg; c.strokeRect(x - r, y - r, 2 * r, 2 * r); if (d.far || d.crossed) { line(c, x - r, y - r, x + r, y + r); line(c, x - r, y + r, x + r, y - r); } else dot(x, y); }
  if (d.far) { const [x, y] = at([0, 0]); line(c, x, y, x + d.far[0] * 2.55 * deg, y - d.far[1] * 2.55 * deg); if (d.far[2] !== null) say(three(d.far[2]), x - .8 * deg, y); }
  if (d.tll) { const [x, y] = at([0, 0]); line(c, x, y, x + d.tll[0] * 2.55 * deg, y - d.tll[1] * 2.55 * deg); }
  if (d.scale) {
    const [x0, y0] = at([0, 0]), top = d.scale.top || 20, x = x0 + 3.6 * deg, y = nm => y0 + (7.6 - Math.min(top, nm) / top * 4.2) * deg, w = .33 * deg; say(top, x + w * .5, y(top) - 9); line(c, x, y(top), x + w, y(top)); line(c, x, y(0), x + w, y(0));
    line(c, x + w, y(d.scale.max), x, y(d.scale.max), x, y(d.scale.min), x + w, y(d.scale.min)); const v = y(d.scale.at); line(c, x - 8, v - 4.5, x - 1, v, x - 8, v + 4.5); if (d.scale.say) say(d.scale.say === 1 ? Math.round(d.scale.at) : d.scale.say, x - 11, v, { align: 'right' });
    if (d.scale.tick) line(c, x, y(d.scale.tick), x + w, y(d.scale.tick)); if (d.scale.foot) say(d.scale.foot, x + w * .5, y0 + 7.98 * deg); if (d.scale.turn) say(d.scale.turn, x + w * .5, y0 + 8.5 * deg);
  }
  if (d.harm && d.harm.lit) { const [x, y] = at([0, 0]), h = d.harm.half * deg; c.strokeRect(x - h, y + 9.3 * deg, 2 * h, 1.5 * deg); }
  if (d.loft) { const [most, least, best] = d.loft.map(p => p && at(p)); line(c, most[0] - .6 * deg, most[1], most[0] + .6 * deg, most[1]); line(c, least[0] - .3 * deg, least[1], least[0] + .3 * deg, least[1]);
    if (best) for (const s of [-1, 1]) line(c, best[0] + s * 1.1 * deg, best[1] - .3 * deg, best[0] + s * .57 * deg, best[1], best[0] + s * 1.1 * deg, best[1] + .3 * deg); }
  if (d.eye) ring(c, ...at(d.eye), .3 * deg);
  if (d.cross) { const [x, y] = at(d.cross); for (const s of [-1, 1]) { line(c, x + s * .05 * deg, y, x + s * deg, y); line(c, x, y + s * .05 * deg, x, y + s * deg); } }
}
/* 50 mil across. The range stands on it like the hand of a clock: 12,000 ft at the top, 6,000 at the foot. Inside the range that has been set there is an arc up to the hand, further out only the
   hand; the small ring outside is at the range that has been set */
function strafeRing(c, [x, y], deg, { r, rng }, dot) {
  const R = 1.46 * deg, on = (ft, k) => { const a = Math.min(1, ft / 12000) * 2 * Math.PI; return [x + Math.sin(a) * R * k, y - Math.cos(a) * R * k]; };
  ring(c, x, y, R); ring(c, x, y, 2.5); dot(x, y);
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, x + u * R, y + v * R, x + u * R * 1.2, y + v * R * 1.2);
  for (const s of [-1, 1]) line(c, x + s * R * .6, y - R * .17, x + s * R * .6, y + R * .17);
  line(c, ...on(r, 1), ...on(r, .8)); if (r <= rng) { c.beginPath(); c.arc(x, y, R * .8, -Math.PI / 2, -Math.PI / 2 + Math.min(1, r / 12000) * 2 * Math.PI); c.stroke(); }
  const m = on(rng, 1.2); ring(c, m[0], m[1], 2.6); dot(...m);
}
