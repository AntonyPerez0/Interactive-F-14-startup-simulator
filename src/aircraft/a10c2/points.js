/* ============================================================
   A-10C II WARTHOG · THE STEERPOINTS OF A GROUND DRILL
   The waypoints of the mission and the markpoints: which of them is the steerpoint, how the DMS and the STEER rocker step through them, and what the map (TAD) shows of them. Only for the drills with `pts` in RUNS (plans.js); in the
   others there is one steerpoint, and nothing of this is there. From Chuck's A-10C guide, pages 292-296 and 303-309. The CDU page on which one is made is jtac.js; the picture is PAGES.tad in instruments/glass.js.

   S.pts  null, or
     list    the waypoints, { n: its number, name, at: [n, e, u], plan: 1 for one of the flight plan, el, cr: false as long as it is only a copy of where you were }
     marks   the markpoints, { n: 'A', name: 'MRK  A', at, lased }. lased: made while the laser measured how far he is
     sel     which one is chosen, for each of the three places of the STEER PT knob: a number, a letter, or null: nothing chosen there yet, and the steerpoint stays what it was
   ============================================================ */
import { FT, placeOf, RAD, range } from '../kit/ground.js';
import { RUNS } from './plans.js';
import { firstPoint } from './systems.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, Q = S => S.strike && RUNS[S.air.scene] || {};
export function pointsStart(S) { const p = Q(S).pts; S.pts = p ? { list: structuredClone(p), marks: [], sel: { fltplan: 1, mission: 1, mark: null } } : null; }

const groupOf = S => { const P = S.pts, k = S.sw.steerPt; return k === 'mark' ? P.marks : k === 'fltplan' ? P.list.filter(p => p.plan) : P.list; };
/* the steerpoint. With the knob at MARK and no mark chosen yet it is the one of the mission */
export function current(S) { const P = S.pts, k = S.sw.steerPt, l = groupOf(S); return l.find(p => p.n === P.sel[k]) || P.list.find(p => p.n === P.sel.mission) || P.list[0]; }
export function stepPoint(sim, by, say = why => no(sim, why)) {
  const S = sim.S, P = S.pts, k = S.sw.steerPt, l = groupOf(S); if (!l.length) return say('There is no markpoint yet. With STEER PT at MARK it steps through those.');
  const i = l.findIndex(p => p.n === P.sel[k]); const to = i < 0 ? l[0] : l[i + by]; if (!to) return void say(by > 0 ? 'That is the last one already.' : 'That is the first one already. DMS UP goes on.'); P.sel[k] = to.n;
}
/* TMS RIGHT, with the pod on somebody. Not measured with the laser, it lies where the line of sight meets the ground: behind him. page 306 */
export function markHere(S, place, lased) { S.pts.marks = [{ n: 'A', name: 'MRK  A', at: [place.n, place.e, place.u], lased }]; if (S.pts.sel.mark) S.pts.sel.mark = 'A'; }

/* ---------------- a place in the world ---------------- degrees and minutes. `place` in RUNS says what the middle of the world is there; without it the drill is in Nevada, and its steerpoint is waypoint 1 of the CDU */
const minutes = s => { const [d, m] = s.slice(1).split('\u00b0'); return d * 60 + +m; }, two = (v, wide) => String(Math.floor(v / 60)).padStart(wide, '0'), rest = v => (v % 60).toFixed(3).padStart(6, '0');
export function placeWords(S, p) {
  const own = Q(S).place, [n, e] = own ? [0, 0] : Q(S).at || [0, 0], lat = (own ? own[0] : minutes(firstPoint().lat)) + (p.n - n) / FT, x = (p.e - e) / FT / Math.cos(lat / 60 * RAD), lon = own ? own[1] + x : minutes(firstPoint().lon) - x;
  return { ns: 'N', ew: own ? 'E' : 'W', lat: [two(lat, 2), rest(lat)], lon: [two(lon, 3), rest(lon)] };
}
/* as the pod and the map write it, and as the CDU does */
export const written = (S, p) => { const w = placeWords(S, p); return `${w.ns}${w.lat.join(' ')} ${w.ew}${w.lon.join(' ')}`; };
export const onCdu = (S, p) => { const w = placeWords(S, p); return { lat: w.ns + w.lat.join('\u00b0'), lon: w.ew + w.lon.join('\u00b0') }; };

/* what systems.js calls the steerpoint: number, name, where, how far */
export function steerTo(S) { const p = current(S), r = range(S, p.at); return { n: p.n, name: p.name, ...onCdu(S, placeOf(S, p.at)), el: Math.round(p.el ?? p.at[2]), brg: Math.round(r.brg) || 360, nm: Math.round(r.nm * 10) / 10 }; }

/* ---------------- the map ---------------- plain values: miles to the right of the nose and ahead, for each of them; where the SPI is; and slaved, every sensor looks there */
export function mapPoints(S, spi) {
  const at = w => { const r = range(S, w), a = r.az * RAD, d = r.x / FT; return [Math.round(d * Math.sin(a) * 50) / 50, Math.round(d * Math.cos(a) * 50) / 50]; }, k = S.sw.steerPt === 'mark' && S.pts.marks.length ? [...S.pts.list, ...S.pts.marks] : S.pts.list;
  return { list: k.map(p => [String(p.n), ...at(p.at)]), spi: at([spi.n, spi.e, spi.u]), line: S.tgp && S.tgp.slaved ? 1 : 0, at: written(S, placeOf(S, current(S).at)) };
}

/* the hand on the DMS, with the HUD as the sensor of interest: to get to RIGHT the page goes through UP, and that is taken back, with what it said: `say` is that of hat() in ccrp.js */
export function dmsPoints(sim, to, say) { if (to === 'up' || to === 'down') stepPoint(sim, to === 'up' ? 1 : -1, say); }

/* ---------------- what the drill needs ---------------- the point it is about: its number, or 'A' for the mark */
const wants = S => Q(S).ccrp?.by === 'MARK' ? 'A' : Q(S).point;
export const goodMark = S => !!S.pts && S.pts.marks.some(m => m.lased);
export const rightPoint = S => !S.pts || !wants(S) || current(S).n === wants(S);
export const knobNeed = S => !S.pts || !wants(S) || rightPoint(S) ? '' : S.sw.steerPt !== (Q(S).ccrp?.by === 'MARK' ? 'mark' : 'mission') ? 'steerPt' : '';
export function pointNeed(S) { return !S.pts || !wants(S) || rightPoint(S) ? '' : knobNeed(S) || (S.soi !== 'hud' ? 'coolieHat' : 'dms'); }
