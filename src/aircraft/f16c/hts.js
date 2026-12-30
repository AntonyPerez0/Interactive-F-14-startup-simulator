/* ============================================================
   F-16C VIPER · THE HTS POD
   The pod on the left side of the intake that hears radars and finds out where they stand, and its page HAD: from where a HARM gets there, who has been heard, and which of them is
   designated. What is designated here is S.strike.mark, for the missile, the bombs, the pod and the HUD alike. From Chuck's F-16C guide, pages 473-493. The page is painted in instruments/glass.js.

   S.hts  hung    it is on the jet: `hts: true` in the drill's entry of RUNS
          seen    who has been heard, by the id of the thing: { from: the bearing he was first heard on, turn: how many degrees that has changed since }. The more it turns the better his place is known
          cur     the cursor, on the page's square of 480; hand: the thumb is bringing it there
          sel     the one that is designated; mine: S.strike.mark is his place, and not that of the targeting pod
   A thing may have `hts: [n, e]`: so many feet beside him the pod believes him to be.
   RUNS: had: the id of the one to be designated, if that is not the target. heard: { id: turn }, who was heard before the drill begins.
   Its switch is LEFT HDPT, on the right console; RIGHT HDPT is the targeting pod. How long it takes to start the guide does not say, so here it does not wait.
   ============================================================ */
import { find, flightTime, FT, groundAt, onAir, range } from '../kit/ground.js';
import { off180 } from '../kit/fight.js';
import { ahead, armed, harm, PAGES, pageOn, WORKS } from './strike.js';
import { RUNS } from './plans.js';
import { inMmz, lettersOf, reach } from './harm.js';
import { goal } from './runs.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, two = n => String(Math.floor(n)).padStart(2, '0');
export const htsStart = () => ({ hts: { hung: false, seen: {}, cur: { x: 238, y: 226 }, hand: false, sel: null, mine: false } });
export const htsOn = S => S.hts.hung && S.power && S.sw.leftHdpt === 'on';
/* why it hears nothing, or '' */
export const htsDark = S => !S.hts.hung ? 'There is no HTS pod on the jet.' : !htsOn(S) ? 'The HTS pod has no power: LEFT HDPT, on the right console.' : '';

/* ---------------- who has been heard, and where he is ---------------- */
const wantedId = S => RUNS[S.air.scene]?.had || S.strike.at, brgOf = (S, o) => range(S, o).brg;
const believed = (S, id) => { const o = find(S, id), [a, b] = o.hts || [0, 0]; return { n: o.n + a, e: o.e + b, u: groundAt(S, o.n + a, o.e + b) }; };
/* Pages 477 and 486 to 493: how long and how wide the ellipse is, nm, and the quality. By how far he has moved round to the side: only that lets the pod take a cross bearing. The degrees are the trainer's own */
const SIZE = [[0, 34, 1.9], [2.2, 12, 1.5], [3.2, 5.4, 1.5], [8, 3.9, .766], [14, .54, .44], [30, .3, .3]];
function known(S, id) {
  const t = S.hts.seen[id].turn, i = Math.max(0, SIZE.findIndex(q => q[0] >= t) - 1), a = SIZE[i], b = SIZE[i + 1] || a, k = b === a ? 0 : Math.min(1, (t - a[0]) / (b[0] - a[0]));
  return { long: a[1] * (b[1] / a[1]) ** k, wide: a[2] * (b[2] / a[2]) ** k, pgm: t < 1.5 ? 5 : t < 2 ? 4 : t < 3.2 ? 3 : t < 20 ? 2 : 1 };
}
/* who was heard before the drill begins. He may be off the air for good, so switching the pod off does not take him away */
export const before = S => Object.fromEntries(Object.entries(RUNS[S.air.scene]?.heard || {}).map(([id, turn]) => [id, { from: 0, turn }]));
const SCAN = 3;                                                               // seconds until the first of them is heard
export function htsFrame(S, dt, real) {
  const H = S.hts, w = real === 0 ? 0 : dt; if (!H.hung) return;
  if (!htsOn(S)) Object.assign(H, { seen: before(S), sel: null, hand: false, t: 0 });
  else {
    H.t = (H.t || 0) + w; onAir(S).forEach(({ o, brg }, i) => { const q = H.seen[o.id]; if (q) q.turn = Math.max(q.turn, Math.abs(off180(brg - q.from))); else if (H.t > SCAN + i * 2) H.seen[o.id] = { from: brg, turn: 0 }; });
    if (H.sel && !H.seen[H.sel]) H.sel = null;
  }
  /* the targeting pod has let go: it is the place of this pod again at once, or a quick TMS RIGHT would catch the steerpoint */
  if (H.sel && !S.pod.track) { S.strike.mark = believed(S, H.sel); H.mine = true; S.pod.mine = false; } else if (H.mine) { if (!S.pod.track) S.strike.mark = null; H.mine = false; }
  if (H.hand) { const p = H.seen[wantedId(S)] && onPage(S, wantedId(S)); if (!p) H.hand = false; else { const x = p.x - H.cur.x, y = p.y - H.cur.y, l = Math.hypot(x, y), k = Math.min(1, 70 * w / (l || 1)); H.cur.x += x * k; H.cur.y += y * k; if (l < 1) H.hand = false; } }
}
/* the shot takes the designation with it: page 491 */
export function spent(S) { const H = S.hts; if (!H.sel) return; H.sel = null; if (H.mine) { S.strike.mark = null; H.mine = false; } }

/* ---------------- the page ----------------
   You are at 238, 336 and the way you go is up; 60 miles are 279 */
const ME = [238, 336], PER = 4.65, NEAR = 13;
const spot = ([a, b]) => ({ x: ME[0] + b * PER, y: ME[1] - a * PER });
const onPage = (S, id) => { const q = believed(S, id); return spot(ahead(S)(q.n, q.e)); };
const under = S => Object.keys(S.hts.seen).map(id => { const p = onPage(S, id); return { id, l: Math.hypot(p.x - S.hts.cur.x, p.y - S.hts.cur.y) }; }).filter(q => q.l < NEAR).sort((a, b) => a.l - b.l)[0]?.id || null;
/* how far a HARM gets, page 474: miles to the right and ahead with EOM at 42 miles, the same to the left; RUK reaches four fifths of that, and PB is a narrow wedge */
const FOOT = [[0, 0], [11, -3], [22, 1], [28, 12], [28, 27], [21, 35], [12, 40], [1, 42]];
function footprint(S) {
  const { sub } = S.harm, far = reach(S).level, k = far / 42, A = sub === 'PB' ? [[0, 0], [far * Math.sin(5 * Math.PI / 180), far]] : FOOT.map(p => p.map(v => v * k));
  return [...A, ...A.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => { const p = spot([y, x]); return [Math.round(p.x), Math.round(p.y)]; });
}
const miles = v => v < .995 ? Math.round(v * FT) + 'FT' : (v < 9.95 ? v.toFixed(1) : Math.round(v)) + 'NM';
Object.assign(PAGES.had, {
  words: () => ({ 1: 'DEP', 3: 'NORM', 4: 'THRT', 5: 'CNTL', 8: 'FR|ON', 9: 'GS|OF', 10: 'T|I', 16: 'MEM', 18: 'NO' }),
  data(S) {
    const H = S.hts, at = ahead(S), o = H.sel && find(S, H.sel), q = o && known(S, H.sel), near = o && harm(S) && S.harm.on && S.harm.mode === 'POS' && inMmz(S), t = near ? flightTime(S, 'agm88', goal(S)) : null;
    return { had: {
      dark: htsOn(S) ? 0 : 1, route: Object.entries(S.g.pts).map(([n, [a, b]]) => { const p = spot(at(a, b)); return [+n === S.nav.no ? 1 : 0, Math.round(p.x), Math.round(p.y)]; }), foot: S.harm.on ? footprint(S) : null, wide: reach(S).level > 60 ? 1 : 0,
      cur: [Math.round(H.cur.x), Math.round(H.cur.y)], sub: S.harm.sub, time: t === null ? '' : Math.floor(t / 60) + ':' + two(t % 60), clock: t === null ? '' : [3600, 60, 1].map((k, i) => two((55800 + S.t + t) / k % (i ? 60 : 24))).join(':'),
      seen: Object.keys(H.seen).map(id => { const p = onPage(S, id), e = find(S, id); return [Math.round(p.x), Math.round(p.y), lettersOf(e), e.radiates && e.gone === null ? 1 : 0, id === H.sel ? 1 : 0]; }),
      line: q ? [String(Math.round((brgOf(S, o) + 180 - Math.max(0, 10 - 2.5 * H.seen[H.sel].turn) + 360) % 360)).padStart(3, ' ') + '\u00b0', miles(q.long), miles(q.wide), armed(S) ? 'ARM' : '', 'PGM' + q.pgm] : null } };
  },
  read(S) {
    const H = S.hts, L = Object.keys(H.seen); if (!htsOn(S)) return 'the HTS pod has no power';
    return [L.map(id => { const o = find(S, id); return `${lettersOf(o)} ${o.radiates && o.gone === null ? 'on the air' : 'off the air'}${id === H.sel ? ', designated, PGM' + known(S, id).pgm : ''}`; }).join('; ') || 'nobody heard yet', S.harm.sub].join(', ');
  },
});

/* ---------------- the stick on it ---------------- */
Object.assign(WORKS.had, {
  tms(sim, way) {
    const S = sim.S, H = S.hts, why = htsDark(S); if (why) return no(sim, why);
    if (way === 'left') return no(sim, 'TMS LEFT brings up his place on the DED. The trainer leaves that page out.');
    if (way === 'down') return no(sim, 'TMS DOWN only takes the DED back to its first page. To designate another one, put the cursor on him and TMS UP.');
    if (way === 'right') { const L = Object.keys(H.seen); if (!H.sel) return no(sim, 'Nobody is designated yet: cursor on him, then TMS UP.'); H.sel = L[(L.indexOf(H.sel) + 1) % L.length]; return; }
    const id = under(S); if (!id) return no(sim, Object.keys(H.seen).length ? 'There is nobody between the two bars of the cursor. SLEW them on to the letters first.' : 'The pod has heard nobody yet. Wait a few seconds.');
    H.sel = id; H.hand = false;
  },
  slew(sim) { const S = sim.S, why = htsDark(S); if (why) return no(sim, why); if (!S.hts.seen[wantedId(S)]) return no(sim, 'There is nobody on the page to put the cursor on yet.'); S.hts.hand = true; },
  press() {},
  fov(sim) { return no(sim, 'It would make the map larger round the cursor. The trainer keeps it at NORM.'); },
});

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
/* never with the pod off, also in the moment before it has forgotten them: the checklist asks what would be with a switch the other way (firstAt in core/checklist.js) */
export const chosen = S => htsOn(S) && S.hts.sel === wantedId(S), found = S => htsOn(S) && !!S.hts.seen[wantedId(S)], quality = S => S.hts.sel ? known(S, S.hts.sel).pgm : 9, onLetters = S => chosen(S) || htsOn(S) && under(S) === wantedId(S);
const until = f => S => chosen(S) ? '' : f(S);                                // once he is designated page and stick may go elsewhere
export const HTSNEED = {
  hts: S => S.sw.leftHdpt === 'on' ? '' : 'leftHdpt',
  had: until(S => hadPage(S)), hadUp: S => hadPage(S), hadSoi: until(S => S.g.soi === 'L' ? '' : 'dms'), hadHear: () => '', hadOver: until(S => onLetters(S) || S.hts.hand ? '' : 'cursor'), hadSel: until(S => onLetters(S) ? 'tms' : ''),
};
function hadPage(S) { const D = S.g.L; if (S.sw.mfdSw !== 'on') return 'mfdSw'; if (pageOn(S, 'L') === 'had') return ''; if (D.menu) return 'osbL2'; const i = D.slots.indexOf('had'); return 'osbL' + (i < 0 ? 13 : 14 - i); }
/* up to here nothing more can be pressed: it listens, or the cursor is on its way */
export const htsStops = (S, k) => k === 'hadHear' && !chosen(S) && !found(S) || k === 'hadOver' && !chosen(S) && S.hts.hand;
export const htsWaits = S => !htsOn(S) || chosen(S) ? '' : !found(S) ? 'The pod listens.' : S.hts.hand ? 'The cursor is on its way.' : '';
