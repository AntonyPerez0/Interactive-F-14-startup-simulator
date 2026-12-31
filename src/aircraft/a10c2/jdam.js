/* ============================================================
   A-10C II WARTHOG · WHAT FINDS ITS OWN WAY TO A PLACE
   The GBU-38 and the CBU-105: from where to where they can go, the bracket on the HUD that says so (the DLZ), and the button that has to be held until the bomb has left. The way there, the SPI, the refusals and the steps are those of
   ccrp.js, which asks here for what is different: no ring and no cue, the velocity vector on the line, and MAN REL instead of a moment. For the drills whose `drop` in RUNS is of these kinds. From Chuck's A-10C guide, pages 298, 309 and 319.

   HOW FAR. The bracket of the guide's five pictures (4,450 to 11,820 ft, 257 to 322 kt) is, for the GBU-38, twice as far as a plain bomb would fly from there, and for the CBU-105 once as far. That is worked out from them, and so is where it ends: the trainer's own, and in no step.
   ============================================================ */
import { fallFrom, flightTime, FT, pathOf, RAD, range, speedOf } from '../kit/ground.js';
import { calmOf, line, nameHim, ready, spiPlace, sure, toHit } from './ccrp.js';
import { drill } from './strike.js';

const KINDS = () => ({ gbu38: { far: 2, min: 1.1 }, cbu105: { far: 1, min: .35 } });
const GIVES = 1;                                                            // the button is held for a full second: page 224
export const gps = S => { const Q = drill(S); return !!Q && !!Q.ccrp && Q.drop.kind in KINDS(); };
const kind = S => drill(S).drop.kind, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;

const THROWN = new Map();
function thrown(S, u) {
  const h = Math.round((S.air.alt - u) / 20) * 20, v = Math.round(speedOf(S) / 2) * 2, p = Math.round(pathOf(S)), key = [h, v, p].join(); let f = THROWN.get(key);
  if (f === undefined) { if (THROWN.size > 300) THROWN.clear(); f = h > 0 ? (fallFrom('mk82', h, v, p)?.x || 0) / FT : 0; THROWN.set(key, f); } return f;
}
/* nm along the ground; in: he is between them */
export function zoneOf(S, w = spiPlace(S)) { const K = KINDS()[kind(S)], max = Math.max(K.min + .3, thrown(S, w.u) * K.far), d = range(S, w).x / FT; return { min: K.min, max, best: max - .1, d, in: d <= max && d >= K.min }; }
/* seconds until he is in range, below nought: since then */
export const toRange = S => { const z = zoneOf(S), r = range(S, spiPlace(S)), on = Math.cos(r.az * RAD); return (z.d - z.max) * FT / speedOf(S) / Math.max(.05, on); };
/* The time to the target. For the GBU-38 it is what stands beside the steerpoint, on all five pictures; the CBU-105 falls longer than you would fly */
export const toTarget = S => { const w = spiPlace(S); return kind(S) === 'gbu38' ? range(S, w).slant / speedOf(S) : flightTime(S, kind(S), w); };
const clock = t => { t = clamp(Math.round(t), 0, 5999); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

/* ---------------- the bracket ---------------- plain numbers for combiner.js, degrees of the gun cross. As long as he is out of range the caret stands still, a degree above the flag, and only the miles and the R count down */
const MIDDLE = -5.15, MILE = .73, OVER = 1;
export function bracket(S) {
  const z = zoneOf(S), h = (z.max - z.min) * MILE / 2, top = MIDDLE + h, foot = MIDDLE - h, out = z.d > z.max, l = line(S);
  return { top: r2(top), foot: r2(foot), y: r2(out ? top + OVER : Math.max(foot - .35, top - (z.max - z.d) * MILE)), nm: Math.min(99, range(S, spiPlace(S)).nm).toFixed(1), t: (out ? 'R' : '') + clock(out ? toRange(S) : toTarget(S)), in: z.in ? 1 : 0, asl: l.asl, side: l.side };
}
export const bracketSays = m => `${m.side ? `the line is to the ${m.side > 0 ? 'right' : 'left'} of the velocity vector, ` : 'the velocity vector is on the line, '}${m.nm} nm, ${m.in ? 'between the ends of the bracket, time to the target ' + m.t : m.t[0] === 'R' ? 'above the bracket, in range in ' + m.t.slice(1) : 'below the bracket: too close'}`;

/* ---------------- letting go ---------------- */
export const how = S => { const { min, max, best } = zoneOf(S); return { gives: GIVES, zone: { min, max, best }, ...(kind(S) === 'cbu105' ? { own: { open: S.pro.hof[5] } } : {}) }; };
export const past = (S, w) => { const z = zoneOf(S, w); return z.d < z.min + .05; };
/* the dispenser is about to open, or has: that is there to be seen */
export const opens = S => kind(S) === 'cbu105' && S.strike.falling.some(f => f.over === null && f.p[2] - S.strike.floor < S.pro.hof[5] + 700);

/* how fast the world goes while he aims: there is no moment to hit in here, only a stretch of it. off: degrees he is beside the line */
export function drawsNear(S, off, steady) {
  const z = zoneOf(S), t = toRange(S), left = (z.d - z.min) * FT / speedOf(S); if (Math.abs(off) > 2.5) return t < 5 ? .5 : 1;
  if (S.hold) return t > 8 ? 2.5 : 1;
  return t > 9 ? steady > 1.5 ? clamp(t / 5, 1.6, 9) : 1.6 : t > 0 ? 1 : left > 14 ? .6 : Math.max(.12, .35 * calmOf(S));
}

/* ---------------- what the steps ask and say ---------------- */
export const inReach = S => sure(S) || S.hold || S.tac.leg === 'dive' && ready(S) && zoneOf(S).in;
const what = S => kind(S) === 'gbu38' ? 'the bomb' : 'the dispenser';
export function reachWords(S, k, off) {
  const z = zoneOf(S), t = toRange(S), who = nameHim(S), side = off > 0 ? 'right' : 'left';
  if (Math.abs(off) > drill(S).ccrp.off * (k === 'line' ? .6 : 1)) return `The line is to the ${side} of the velocity vector: turn ${side}.`; if (k === 'line') return '';
  if (S.hold) return k === 'hold' || k === 'range' ? '' : z.d > z.max ? `Keep holding: ${Math.max(0, Math.ceil(t))} s until the ${who} is in range.` : `Keep holding, until ${what(S)} has gone.`;
  return z.d > z.max ? `${Math.max(1, Math.ceil(t))} s until the ${who} is in range.` : '';
}
/* it is on its way: the words until it hits */
export function onWay(S) {
  const t = toHit(S); if (t === null) return 'It has come down.'; if (kind(S) !== 'cbu105') return `On its way by itself: ${Math.ceil(t)} s.`;
  const f = S.strike.falling.find(q => q.over === null); return f && f.open !== null ? 'It has opened, and the bomblets come down.' : `On its way: ${Math.ceil(t)} s. It opens at 2,200 ft.`;
}
