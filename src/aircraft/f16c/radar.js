/* ============================================================
   F-16C VIPER · THE RADAR OVER THE GROUND
   The FCR page in A-G: AGR, which only measures, with a bomb, a rocket or the gun up by sight; the ground map, GM, with CCRP and PRE; and what moves on it, GMT, with the crosshair, EXP and the
   designation. The map itself is mapState() of kit/sensors.js. From Chuck's F-16C guide, pages 220-237 and 428-434.

   S.map  the ground map: gmt, patch (EXP) and cur, the crosshair, among others
   S.gm   list      the modes of the radar stand down the right side of the page
          spot      where the crosshair has been moved to, { n, e }. null: it is on the steerpoint
          hand      the thumb is on the cursor and brings it on to what moves: one press is enough
          sp        snowplow: the crosshair stays in the middle of the page, whatever goes by under it
          mine, id  what is designated, S.strike.mark, has been designated here, and the picture is frozen; and who that is, null for bare ground. The radar follows him: groundTick() moves the mark
   Only a drill with `radar` in its line of RUNS has something to designate here. In the others the page is there to be looked at.
   ============================================================ */
import { find, FT, range } from '../kit/ground.js';
import { mapData, mapMark, mapPatch, mapPlace, mapSpot, mapTick, mapWords, slewTo } from '../kit/sensors.js';
import { clock, delivery, groundMode, PAGES, WORKS } from './strike.js';
import { RUNS } from './plans.js';
import { clockTo, goal } from './runs.js';
import { held } from './mav.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, r3 = v => Math.round(v * 1000) / 1000;
const WIDE = 20 * FT, ON = .02;                                               // EXP shows a quarter of what 40 miles shows; and so near the crosshair is on it, in parts of the page
export const radarStart = () => ({ gm: { list: false, spot: null, hand: false, sp: false, mine: false, id: null } });
/* where the radar paints the ground at all */
export const maps = S => groundMode(S) && S.power && S.sw.fcrPwr === 'on' && ['CCRP', 'PRE'].includes(delivery(S));
const works = S => !!RUNS[S.air.scene]?.radar;

const anew = S => { const M = S.map; M.is = M.was = null; M.beam = -1; M.dir = 1; };
const forget = S => { const G = S.gm; if (G.mine) S.strike.mark = null; G.mine = false; G.id = null; };
/* the whole of it in one go: a picture that is frozen gets no sweep of its own */
const expand = (S, on, w) => { const M = S.map; mapPatch(S, M, on ? WIDE : 0, w); if (S.gm.mine) mapTick(S, M, M.sweep); };
const target = S => find(S, S.strike.at);
/* where he is on the page, if the antenna has been there; the picture is what it met on its way */
function painted(S) { const M = S.map, o = M.on && M.is && M.is.things.find(t => t.id === S.strike.at), p = o && mapSpot(M, o); return p && p.in && (M.was || (M.patch ? p.x * 2 - 1 : p.az / M.side) <= M.beam) ? p : null; }
const over = S => { const p = painted(S), c = S.map.cur; return !!p && Math.hypot(p.x - c.x, p.y - c.y) < ON; };

/* once a frame: what the antenna has swept, and where the crosshair is. dt: of the country, which goes slower while a switch is wrong. The antenna does not, where somebody waits for what it finds */
export function radarFrame(sim, dt, wide, real) {
  const S = sim.S, M = S.map, G = S.gm; M.on = maps(S); if (S.pod.track) G.mine = false;      // the pod has a place of its own now
  if (!M.on) { forget(S); Object.assign(G, radarStart().gm); M.gmt = M.under = false; M.patch = null; anew(S); return; }
  if (G.mine && !S.strike.mark) { G.mine = false; G.id = null; }
  const go = G.hand ? slewTo(S, M, S.strike.at, { near: .003 }) : null;
  if (!G.mine) mapTick(S, M, works(S) ? dt : wide, { x: go ? go.x : 0, y: go ? go.y : 0, real });
  if (G.hand && !go) { G.hand = false; G.spot = mapPlace(M); if (S.sw.cursor === 'slew') sim.set('cursor', 'centre'); }
  if (G.hand) return; if (M.patch || G.sp) { M.cur = { x: .5, y: .5 }; return; }
  const w = G.mine ? S.strike.mark : G.spot || goal(S), p = w && mapSpot(M, w); if (p && p.in) M.cur = { x: p.x, y: p.y };
}

/* ---------------- the stick on its page ---------------- */
const blind = S => !S.power || S.sw.fcrPwr !== 'on' ? 'The radar is off: the FCR switch, on the right console.' : !maps(S) ? `In ${delivery(S)} the radar only measures the range. The ground map comes with CCRP and PRE.` : !works(S) ? 'Nothing happens: there is nothing to designate with the radar here. DMS DOWN takes the stick to the other display.' : S.gm.list ? 'The page shows the list of modes. Pick one first: the button beside GMT.' : '';
const exp = (S, sim) => { const G = S.gm, M = S.map; if (G.hand) return no(sim, 'The crosshair is still on its way.'); if (!M.patch && G.sp) { G.spot = mapPlace(M); G.sp = false; } expand(S, !M.patch, M.patch ? undefined : G.mine ? S.strike.mark : mapPlace(M) || goal(S)); };
WORKS.fcr = {
  tms(sim, to) {
    const S = sim.S, G = S.gm, M = S.map, why = blind(S); if (why) return no(sim, why);
    if (to === 'down') { if (!G.mine) return no(sim, 'Nothing is designated yet.'); G.spot = { n: S.strike.mark.n, e: S.strike.mark.e }; forget(S); anew(S); return; }
    if (!to.startsWith('up')) return no(sim, 'TMS to the side does nothing on this page.');
    if (G.hand) return no(sim, 'The crosshair is still on its way.'); if (G.mine) return;
    if (G.sp) { G.sp = false; G.spot = mapPlace(M); return; }                  // the first one only stops it on the ground
    const m = mapMark(S, M, { snap: ON }); if (!m) return no(sim, 'The crosshair is outside what the radar sees.');
    /* the column is one square, and the radar takes the one that is meant */
    if (over(S) && m.id) Object.assign(m, { ...placed(S), id: S.strike.at }); Object.assign(S.pod, { track: '', id: null, mine: false });      // what is designated last is what counts, with the pod or with the radar
    G.mine = true; G.id = m.id || null; G.spot = null; mapTick(S, M, M.sweep * 2);      // whole, and frozen like that
    if (!G.id) no(sim, M.gmt ? 'There is no white square under the crosshair: you have designated the bare ground. TMS DOWN lets go of it.' : 'You have designated a place on the ground, and it does not move with him. TMS DOWN lets go of it.');
  },
  slew(sim) {
    const S = sim.S, G = S.gm, M = S.map, why = blind(S); if (why) return no(sim, why);
    if (G.mine) return no(sim, 'It is designated, and the picture is frozen. TMS DOWN lets go of it, and then the cursor moves the crosshair.');
    if (G.sp) return no(sim, 'In snowplow the crosshair stays in the middle. TMS UP first: that stops it on the ground.');
    if (!M.gmt) return no(sim, 'On this map he is one bright spot among thousands. GMT shows what moves: the button over GM, and then the one beside GMT.');
    const p = painted(S); if (!p) return no(sim, 'There is no white square yet. Give the antenna one sweep.');
    if (M.patch) { const o = M.is.things.find(t => t.id === S.strike.at); G.spot = { n: o.n, e: o.e }; expand(S, true, G.spot); return; }      // here the picture goes, and the crosshair stays
    G.hand = true;
  },
  press() {},
  fov(sim) { const why = blind(sim.S); if (why) return no(sim, why); exp(sim.S, sim); },
};
const placed = S => { const o = target(S), m = S.strike.mark; return { n: o.n, e: o.e, u: m.u }; };

/* ---------------- its page ---------------- */
const mode = (S, gmt) => { const M = S.map; S.gm.list = false; if (M.gmt === gmt) return; forget(S); S.gm.spot = null; S.gm.hand = S.gm.sp = false; M.gmt = M.under = gmt; M.patch = null; anew(S); };
/* N 33 51.488, E 35 59.765: where the crosshair of page 431 is, and where the column of this drill sets off */
const BASE = [33 * 60 + 54.768, 35 * 60 + 64.309], angle = (v, k) => Math.floor(v / 60) + '\u00b0 ' + (v % 60).toFixed(3).padStart(6, '0') + ' ' + k;
const way = (n, e) => String(Math.round(Math.atan2(e, n) * 180 / Math.PI + 360) % 360).padStart(3, '0');
PAGES.fcr = {
  words(S) {
    if (S.sw.fcrPwr !== 'on') return { 1: 'OFF', 4: 'OVRD', 5: 'CNTL' }; if (!maps(S)) return { 1: 'AGR', 4: 'OVRD', 5: 'CNTL' };
    const M = S.map, G = S.gm, name = M.gmt ? 'GMT' : 'GM'; if (G.list) return { 1: name, 4: 'OVRD', 6: 'GM', 7: 'GMT', 8: 'SEA', 9: 'BCN', 10: 'STBY' };
    return { 1: name, 2: M.gmt ? 'MAN' : 'AUTO', 3: M.patch ? 'EXP' : 'NORM', 4: 'OVRD', 5: 'CNTL', 6: 'B|A|R|O', 7: (G.mine ? '*' : '') + 'F|Z', 8: (G.sp ? '*' : '') + 'S|P', 9: 'C|Z', 10: 'T|G|T', 18: 'A|6', ...(M.gmt ? {} : { 17: 'E|G|M' }) };
  },
  keys(S) {
    if (!maps(S) || !works(S)) return {}; const G = S.gm, M = S.map, list = () => { G.list = !G.list; }; if (G.list) return { 1: list, 6: () => mode(S, false), 7: () => mode(S, true) };
    return { 1: list, 3: exp, ...(G.mine || M.patch ? {} : { 8: () => { G.sp = !G.sp; G.hand = false; } }), ...(G.mine || G.spot ? { 9: () => { const m = G.mine; forget(S); G.spot = null; G.hand = false; if (m) anew(S); if (M.patch) expand(S, true, goal(S)); } } : {}) };
  },
  data(S) {
    const M = S.map, G = S.gm, d = { live: S.sw.fcrPwr === 'on' ? 1 : 0, bank: Math.round(S.air.bank), pitch: Math.round(S.air.pitch), time: works(S) ? clockTo(S) : clock(S) };
    if (!maps(S) || !M.is) return d; if (G.list) return { ...d, list: 1 }; Object.assign(d, { map: mapData(S, M), scale: M.range }); if (!M.gmt) { if (G.mine) d.set = set_(S); if (M.patch) d.thin = thin(S); return d; }
    d.gain = 1; if (M.patch) d.thin = thin(S);
    if (G.mine) d.set = set_(S); else { const g = mapPlace(M); if (g) d.bull = way(g.n, g.e) + ' ' + String(Math.round(Math.hypot(g.n, g.e) / FT)).padStart(2, '0'); }
    return d;
  },
  read(S) {
    if (S.sw.fcrPwr !== 'on') return 'off'; if (!maps(S)) return 'AGR, it measures the range'; const G = S.gm, M = S.map; if (G.list) return 'the modes: GM, GMT, SEA, BCN, STBY';
    return `${M.gmt ? 'GMT' : 'GM'}${M.patch ? ', EXP' : ''}. ${G.mine ? mapWords(S, M).split('. Cursor')[0] : mapWords(S, M)}${G.sp ? ', snowplow' : ''}${over(S) ? ', the crosshair is on what moves' : ''}${G.mine ? `, designated and frozen: ${set_(S).way}, ${set_(S).nm} miles` : ''}`;
  },
};
/* bearing, miles and the place itself, page 431 */
function set_(S) { const m = S.strike.mark, r = range(S, m); return { way: way(m.n - S.strike.me.n, m.e - S.strike.me.e) + '\u00b0', nm: (r.x / FT).toFixed(1), at: [angle(BASE[0] + m.n / FT, 'N'), angle(BASE[1] + m.e / FT / Math.cos(33.86 * Math.PI / 180), 'E')] }; }
/* the thin cross of EXP: where the crosshair will be when the whole map is back, page 225 */
function thin(S) { const M = S.map, p = mapSpot({ ...M, patch: null }, S.gm.mine ? S.strike.mark : M.patch); return p ? [r3(p.x), r3(p.y)] : null; }

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
export const roved = S => held(S) || S.gm.mine && S.gm.id === S.strike.at;
const wrong = S => S.gm.mine && !roved(S), guard = f => S => roved(S) ? '' : f(S);
export const RADARNEED = {
  gmt: guard(S => S.map.gmt ? S.gm.list ? 'osbL7' : '' : S.gm.list ? 'osbL7' : 'osbL1'), rsoi: guard(S => S.g.soi === 'L' ? '' : 'dms'),
  rover: guard(S => wrong(S) || S.gm.sp ? 'tms' : S.gm.hand || over(S) || !painted(S) ? '' : 'cursor'),
  exp: guard(S => S.map.patch ? '' : 'expFov'), rmark: guard(S => over(S) ? 'tms' : ''),
};
export const roverStops = S => !roved(S) && (S.gm.hand || !painted(S));
export const roverWaits = S => !works(S) || roved(S) || !S.map.gmt || S.gm.list ? '' : S.gm.hand ? 'The crosshair is on its way.' : painted(S) ? '' : 'The antenna goes across once. What moves comes up behind it.';
export const roverWay = S => wrong(S) ? 'DOWN' : 'UP';
export const onRover = S => roved(S) || S.map.gmt && over(S);
