/* ============================================================
   F-16C VIPER · THE JSOW
   A glide bomb full of bomblets. It is told its place as a JDAM is, while weapon release is held, and goes by letGps() of jdam.js; here are its page, one or two for a press, and the steerpoints typed on the DED for
   several in one pass. From Chuck's F-16C guide, pages 509-527 and 704.

   S.g.js  on, t, mode   its power, seconds since, 'PRE' or 'VIS', as with the JDAM
           rip, gap      0 one at a time, 1 a pair one behind the other, 2 a pair side by side; and how many feet apart they come down
           sta, hits     the station that goes next, and S.t when it hits
   ============================================================ */
import { atLast, awake, countdown, DEDS, STORE_PAGES, type, wcMode } from './strike.js';
import { placeAt } from './plans.js';
import { hung, letGps, otherStation, station } from './jdam.js';

const HOW = ['one at a time', 'a pair, one behind the other', 'a pair, side by side'];
/* The target size cannot be changed yet, and the lines in the middle do nothing in DCS either: page 512 */
STORE_PAGES.jsow = {
  words(S) { const J = S.g.js; return { 5: 'CNTL', 7: J.on ? 'PWR|ON' : 'PWR|OFF', 8: awake(S) ? '' : 'BIT', 18: J.rip ? J.gap + 'FT' : '', 19: '~' + HOW[J.rip], 20: 'TGT|MED' }; },
  keys(S) { const J = S.g.js; return { 2: () => wcMode(S, J.mode === 'VIS' ? 'PRE' : 'VIS'), 7: () => { J.on = !J.on; J.t = 0; }, 19: () => { J.rip = (J.rip + 1) % 3; }, ...(J.rip ? { 18: type('gap', 'IMPACT SPACING', 4, 'FT') } : {}) }; },
  step: otherStation,
  data: S => ({ js: { rip: S.g.js.rip, wakes: countdown(S), sta: { at: station(S), all: hung(S) } } }),
  read: S => `${HOW[S.g.js.rip]}${S.g.js.rip ? `, ${S.g.js.gap} FT` : ''}, station ${station(S)}`,
};

/* as letJdam(). With one left a pair is only one. Further apart than this one comes down short of them and one beyond: how wide it lies is the trainer's own */
const WIDE = 500;
export function letJsow(S, dt, held, aim, zone) {
  const J = S.g.js, two = J.rip && S.stores.stations.reduce((n, s) => n + (s.kind === 'agm154' ? s.left : 0), 0) > 1, id = letGps(S, dt, held, aim, zone, two ? { n: 2, side: undefined, ...(J.rip === 1 ? { gap: J.gap } : { pair: J.gap }) } : {});
  if (id && two && J.gap > WIDE && S.strike.sticks[id]) S.strike.sticks[id].but = `They were set to come down ${J.gap} ft apart, and he stood between them. That figure has to be much smaller.`; return !!id;
}

/* ---------------- a steerpoint typed in: page 704 ---------------- ICP 4 on the first page of the DED opens this one, in a drill with `typed` in its S.g */
const go = (sim, to) => { const S = sim.S, L = Object.keys(S.g.pts).map(Number); if (atLast(sim, to)) return; S.nav.no = L[(L.indexOf(S.nav.no) + (to === 'up' ? 1 : L.length - 1)) % L.length]; S.w.key = ''; };
DEDS.stpt = {
  arrows: go,
  key(sim, d) { const S = sim.S; S.w.key = (S.w.key + d).slice(-2); },
  entr(sim) { const S = sim.S, n = +S.w.key; if (!S.w.key) return; S.w.key = ''; if (S.g.pts[n]) S.nav.no = n; else sim.emit(`Nothing is stored under ${n}. The markpoints are 26 to 30.`, 'warn'); },
};
/* the key that comes next for steerpoint n, from whatever stands there */
const KEY = { 2: 'icp2', 6: 'hudTime', 7: 'icp7', 8: 'icp8', 9: 'icp9' };
export const keyOf = (S, n) => { const v = String(n), k = S.w.key; return k === v ? 'hudEntr' : v.startsWith(k) ? KEY[v[k.length]] : 'hudRcl'; };
/* What the DED writes about a steerpoint: page 518. One that nobody has filled lies at nought */
const AT = [35 * 60 + 22.384, 36 * 60 + 22.48, 'E'], five = v => String(Math.round(v)).padStart(5, '0');
export function placeLines(S, no) {
  const [n, e] = S.g.pts[no] || [1e9, 0], there = Math.abs(n) < 1e6, mins = (v, wide) => String(Math.floor(v / 60)).padStart(wide, '0') + '\u00b0' + (v % 60).toFixed(3).padStart(6, '0') + "'", p = there ? placeAt(S, n, e, AT) : { lat: 0, lng: 0, ew: 'E' };
  return { lat: 'N ' + mins(p.lat, 2), lng: p.ew + mins(p.lng, 3), elev: (there ? Math.round(S.strike.floor) : 0) + 'FT', grid: there ? `37SBV ${five(61498 + e * .3048)}/${five(17579 + n * .3048)}` : '31NAA 66021/0' };
}
