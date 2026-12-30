/* ============================================================
   F-16C VIPER · THE HARM
   The missile that flies at a radar: its power, its page WPN with HAS and POS, the threat tables on the DED, from where it gets there, and what lets one go. From Chuck's F-16C guide, pages 436-472.
   The marks on the HUD are in instruments/bombsight.js, the page is painted in instruments/glass.js; both only have what stands here.

   S.harm  on          PWR on the stores page
           mode, sub   'HAS' it searches itself, 'POS' it is sent to the steerpoint; and with POS 'PB', 'EOM' or 'RUK'
           page        '' the page of that mode, 'modes' the list of modes, 'filter' the types it looks for
           tbl, tables the table that is up, and what is in the three: five types each, by the numbers the DED has for them
           look, pick  which of the five HAS looks for; which one POS is sent for
           fov         HAS: 0 WIDE, 1 CTR, 2 LT, 3 RT
           t, of, sct  the search: seconds into this look round, the types it was begun with, and how many there have been
           heard       the id of the site that has been found; cur, hand: the cursor, and that the thumb is bringing it there
           lock, give  the site that has been handed to the missile, and seconds since
           sta, ways   the station that goes next; and those on their way: { sta, no, name, stick }
           ded         the page of the DED: { tbl, line }
           within      how long the caret has been in the long part of the bracket, seconds of the clock on the wall. With the HTS pod not before it has measured well enough: only then is anybody asked to look there

   A site is a thing with `radiates` and `code`, the number of its type; `ring`: how far it shoots, nm, and `sign`, the word in the middle of that ring on the HSD.
   ============================================================ */
import { drop, find, flightTime, FT, onAir, pathOf, range, refuse } from '../kit/ground.js';
import { DEDS, harm, PAGES, readyShown, STORE_PAGES, WORKS } from './strike.js';
import { astray, goal, toHit } from './runs.js';
import { RUNS, STAYS, TURNS } from './plans.js';
import { chosen, htsWaits, quality, spent } from './hts.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), two = n => String(Math.floor(n)).padStart(2, '0');
/* what the warning scope and the page call each type, page 444 */
export const LETTERS = {
  101: 'S', 102: 'S', 103: 'CS', 104: 'BB', 107: 'SD', 108: '6', 109: 'DE', 110: '10', 115: '11', 117: '8', 118: '13', 119: '15', 120: '19', 121: 'A', 122: 'S', 123: '3', 124: 'RP', 125: 'RT', 126: '2', 127: '7', 128: 'HQ', 129: '5', 130: 'TS',
  201: 'RO', 202: 'P', 203: 'HK', 204: 'HK', 205: 'RO', 206: 'HK', 207: 'A', 208: 'A', 209: 'NS', 301: 'SW', 303: 'T2', 306: 'HP', 309: 'TP', 312: 'PS', 313: 'HN', 315: 'AE', 319: 'TP', 320: 'SW',
  401: '49', 402: 'SS', 403: 'SS', 404: 'SS', 405: 'SS', 406: 'SS', 407: '40', 408: 'PS', 409: 'MR', 410: 'HN', 411: 'MR', 412: 'AE', 413: 'SS',
};
export const lettersOf = o => LETTERS[o.code] || 'U';
const FOVS = ['WIDE', 'CTR', 'LT', 'RT'], SUBS = ['PB', 'EOM', 'RUK'], GIVES = 2.5, FOUND = .12;
export const harmStart = () => ({ harm: {
  on: false, mode: 'HAS', sub: 'PB', page: '', tbl: 1, tables: { 1: [110, 104, 103, 115, 107], 2: [120, 119, 117, 121, 109], 3: [123, 122, 108, 126, 118] }, look: [true, true, true, true, true], pick: 0, fov: 0,
  t: 0, of: [0, 1, 2, 3, 4], sct: 1, heard: null, cur: { x: 240, y: 235 }, hand: false, lock: null, give: 0, sta: 3, ways: [], ded: { tbl: 1, line: 0 }, within: 0 } });

/* ---------------- what is up ---------------- */
const table = S => S.harm.tables[S.harm.tbl], names = S => table(S).map(c => LETTERS[c]), site = S => find(S, S.strike.at), hung = S => S.stores.stations.filter(s => s.kind === 'agm88' && s.left > 0).map(s => s.no);
const wanted = S => { const H = S.harm; return [0, 1, 2, 3, 4].filter(i => H.look[i]); };
const works = S => S.power && harm(S) && S.harm.on;
/* how long one look round takes, s. Pages 446 to 450: five types 1:30, two of them 0:35, and with a narrower field a good deal less */
const lasts = S => { const H = S.harm, n = H.of.length; return Math.max(1, Math.round((n > 4 ? 90 : n * 17.5) * [1, .23, .49, .49][H.fov])); };
/* where a site stands on the page: right or left of the upright line as it is right or left of your nose. null: outside the field of view. The guide has no figures at the ticks; the scale is the trainer's own */
function shown(S, o) {
  const f = S.harm.fov, az = range(S, o).az, [mid, per, a, b] = [[240, 2.75, -60, 60], [240, 5.5, -30, 30], [406, 5.5, -60, 0], [75, 5.5, 0, 60]][f];
  return az < a || az > b ? null : { x: mid + az * per + (az < 0 ? -21 : 21), y: 222 };
}
const sees = S => { const o = site(S); return !!o && !!shown(S, o); };
const fresh = S => { const H = S.harm; Object.assign(H, { t: 0, of: wanted(S), sct: H.sct + 1, heard: null, hand: false, lock: null, give: 0, cur: { x: 240, y: H.fov > 1 ? 240 : 235 } }); };
const drops = S => { Object.assign(S.harm, { lock: null, give: 0, hand: false }); };
const to = (S, mode) => { const H = S.harm; H.page = ''; if (H.mode !== mode) { H.mode = mode; fresh(S); } };
const tableUp = S => { const H = S.harm; H.tbl = H.tbl % 3 + 1; H.look = H.look.map(() => true); fresh(S); };

/* ---------------- from where it gets there ----------------
   Pages 456 to 472: the bracket was read off the pictures at their height, speed and path. PB and EOM have two parts: in the upper one it only gets there from a pull-up, in the lower one from level flight too. RUK has the lower one alone */
export function reach(S) {
  const { sub } = S.harm, h = S.air.alt / 1000, m = S.air.mach, up = clamp(pathOf(S), 0, 60);
  const level = sub === 'PB' ? 34.4 + .55 * (h - 9.11) + 17 * (m - .92) : sub === 'EOM' ? 41.5 + h - 18.53 + 14 * (m - .85) : 35 + .9 * (h - 21.4) + (m - .95) * 10;
  const mmz = Math.max(8, level + (sub === 'RUK' ? 0 : 14 * (1 - Math.exp(-up / 16)))), far = sub === 'PB' ? 45.6 + .55 * (h - 9.11) + 17 * (m - .92) : level + 10.5;
  return { min: 4, mmz, level, max: sub === 'RUK' ? mmz : Math.max(mmz, far) };
}
const miles = S => { const w = goal(S); return w ? range(S, w).x / FT : 999; };
/* The cues of the pull-up, degrees of your path: between `least` and `most` it gets there, `best` is only there with PB */
export function cues(S) {
  const { sub } = S.harm; if (sub === 'RUK') return null; const r = miles(S), Z = reach(S), d = r - Z.level;
  return { most: clamp(60 + Math.min(0, d) * .85, 40, 61), least: d > 0 ? 1.25 * d : .5 * d, best: sub === 'PB' ? clamp(39 + .71 * (r - 35) - .7 * (S.air.alt / 1000 - 9.38), 25, 45) : null };
}
/* the caret has been in there for so many seconds, so that what comes up with it can be read */
export const within = (S, s) => S.harm.within > s;
export const inMmz = S => { const r = miles(S), Z = reach(S); return r <= Z.mmz && r >= Z.min; };
const inBoth = S => { const r = miles(S), Z = reach(S); return r <= Z.max && r >= Z.min; };
const between = S => { const q = cues(S), p = pathOf(S); return !q || p >= q.least - .5 && p <= q.most + .5; };
const off = S => { const w = goal(S); return w ? range(S, w).az : 180; };
/* How many degrees beside the nose the place may be, pages 456 to 466, and what is said when it is more. EOM: any way at all */
const SIDE = { PB: 10, RUK: 120, EOM: 180 }, ASIDE = { PB: 'with PB no more than 10 degrees to the side', RUK: 'with RUK no more than 120 degrees to the side' }, pointed = S => Math.abs(off(S)) <= SIDE[S.harm.sub];
/* Why nothing would leave, the deepest first; '' and the box on the HUD flashes */
const HAS = [[s => s.harm.lock, 'Nothing leaves: the missile has been given no radar. Cursor on the letters it has found, then TMS UP.'], [s => s.harm.give >= GIVES, 'Nothing leaves: the radar is still being handed to the missile. Wait for RDY, and for the box on the HUD to flash.']];
const POS = [[s => goal(s), 'Nothing leaves: there is no steerpoint for it to go to.'], [s => miles(s) >= reach(s).min, 'Too close: the caret has gone out of the bracket at the bottom.'], [s => miles(s) <= reach(s).max, 'Too far away: the caret is still above the bracket.'],
  [s => miles(s) <= reach(s).mmz, 'Too early: the caret is in the upper part of the bracket, and from here it falls short. Wait until it is in the long part.']];
const TICKS = [between, 'The box is not flashing: your marker has to be between the two ticks on the steering line.'];
const WHY = [[s => s.harm.on, 'Nothing leaves: the HARM has no power. PWR, beside it on the stores page.'], [s => !s.harm.page, 'Nothing leaves: the weapon page is still asking you something. Finish that first.']];
const cannot = S => refuse(S, [...WHY, ...(S.harm.mode === 'HAS' ? HAS : [...POS, [pointed, `You do not point at it closely enough: ${ASIDE[S.harm.sub]}. Turn towards the steering line first.`], TICKS])]);
export const ready = S => works(S) && !cannot(S);

/* ---------------- once a frame ---------------- */
export function harmFrame(sim, dt, real) {
  const S = sim.S, H = S.harm, w = real === 0 ? 0 : dt; H.within = harm(S) && inMmz(S) && (!RUNS[S.air.scene].hts || quality(S) <= 2) ? H.within + (real ?? dt) : 0; if (!H.ways.length && !harm(S)) return;
  H.ways = H.ways.filter(q => S.strike.falling.some(f => f.stick === q.stick && f.over === null));
  const L = hung(S); if (L.length && !L.includes(H.sta)) H.sta = L[0];
  if (!works(S)) { if (H.lock || H.heard) fresh(S); return; }
  if (H.mode !== 'HAS' || !w) return;
  const on = onAir(S).map(q => q.o), gone = id => id && !on.some(o => o.id === id);
  if (gone(H.lock)) { drops(S); H.heard = null; no(sim, 'That radar has gone off the air, and the missile hears nothing any more.'); }
  if (H.lock) { H.give += w; return; }
  if (gone(H.heard) || H.heard && !shown(S, find(S, H.heard))) { H.heard = null; H.hand = false; }
  /* the types one after the other: each has its share of the time, and somebody of that type is there a little after it has begun */
  H.t += w; const all = lasts(S);
  if (!H.heard && H.of.length) for (const o of on) { const k = H.of.indexOf(table(S).indexOf(o.code)); if (k >= 0 && shown(S, o) && H.t >= (k + FOUND) / H.of.length * all) { H.heard = o.id; break; } }
  if (H.t >= all) { H.t %= all; H.sct++; H.of = wanted(S); }
  if (H.hand) { const p = H.heard && shown(S, find(S, H.heard)); if (!p) H.hand = false; else { const x = p.x - H.cur.x, y = p.y - H.cur.y, l = Math.hypot(x, y), k = Math.min(1, 45 * w / (l || 1)); H.cur.x += x * k; H.cur.y += y * k; if (l < 1) H.hand = false; } }
}
const over = S => { const H = S.harm, p = H.heard && shown(S, find(S, H.heard)); return !!p && Math.hypot(p.x - H.cur.x, p.y - H.cur.y) < 12; };

/* ---------------- the pages ---------------- */
STORE_PAGES.harm = {
  words: S => ({ 2: '', 7: S.harm.on ? 'PWR|ON' : 'PWR|OFF', 8: 'BIT' }),
  keys: S => ({ 7: () => { S.harm.on = !S.harm.on; S.harm.page = ''; fresh(S); S.harm.sct = 1; } }),
  data: S => ({ sta: { at: S.harm.sta, all: hung(S) } }), step: S => { const L = hung(S), H = S.harm; if (L.length) H.sta = L[(L.indexOf(H.sta) + 1) % L.length]; },
};
/* a list down the left side, from the top; `bright` says of which */
const down = (L, bright = () => false) => Object.fromEntries(L.map((s, i) => [20 - i, (bright(i) ? '*' : '') + s]));
PAGES.harm = {
  words(S) {
    const H = S.harm; if (!works(S)) return {};
    if (H.page === 'modes') return { 1: H.mode, ...down(['POS', 'HAS', 'DL'], i => ['POS', 'HAS'][i] === H.mode) };
    if (H.page === 'filter') return { 1: 'HAS', ...down(names(S), i => H.look[i]) };
    const top = { 1: H.mode, 2: 'TBL' + H.tbl, 5: 'UFC' };
    if (H.mode === 'POS') return { ...top, 3: H.sub, 10: 'T|I', ...down(names(S), i => i === H.pick && !S.hts.sel) };
    const L = wanted(S), at = H.lock && table(S).indexOf(find(S, H.lock).code); return { ...top, 3: FOVS[H.fov], ...(H.lock ? {} : { 4: 'SRCH', 7: 'R|S' }), ...down(L.map(i => names(S)[i]), i => H.lock && L[i] === at) };
  },
  keys(S) {
    const H = S.harm, set = f => () => f(S); if (!works(S)) return {};
    if (H.page === 'modes') return { 1: () => { H.page = ''; }, 20: () => to(S, 'POS'), 19: () => to(S, 'HAS') };
    if (H.page === 'filter') return { 1: () => { H.page = ''; }, ...Object.fromEntries(H.look.map((_, i) => [20 - i, () => { H.look[i] = !H.look[i]; }])) };
    const both = { 1: () => { H.page = 'modes'; }, 2: set(tableUp) };
    if (H.mode === 'POS') return { ...both, 3: () => { H.sub = SUBS[(SUBS.indexOf(H.sub) + 1) % 3]; }, ...Object.fromEntries(H.look.map((_, i) => [20 - i, () => { H.pick = i; }])) };
    return { ...both, 3: set(field), ...(H.lock ? {} : { 4: () => { H.page = 'filter'; H.hand = false; }, 7: set(fresh) }) };
  },
  data(S) {
    const H = S.harm; if (!works(S)) return { hand: 0, harm: { off: 1 } };
    const sta = { at: H.sta, all: hung(S) }, rdy = ready(S) && readyShown(S) ? 1 : 0; if (H.page) return { harm: { list: 1 } };
    if (H.mode === 'HAS') {
      const o = find(S, H.lock || H.heard), p = o && shown(S, o), left = Math.max(0, lasts(S) - H.t);
      return { harm: { has: 1, sta, rdy, fov: H.fov, lock: H.lock ? 1 : 0, him: p ? [Math.round(p.x), Math.round(p.y), LETTERS[o.code] + 'A'] : null, cur: [Math.round(H.cur.x), Math.round(H.cur.y)], left: two(left / 60) + ':' + two(left % 60), sct: H.sct } };
    }
    const w = goal(S), t = w && H.sub !== 'RUK' && inMmz(S) ? flightTime(S, 'agm88', w) : null;
    return { hand: 0, harm: { pos: 1, sta, rdy, type: S.hts.sel ? lettersOf(find(S, S.hts.sel)) : names(S)[H.pick], no: S.nav.no, time: t === null ? '' : ms(t), clock: t === null ? '' : hms(55800 + S.t + t),
      ways: H.ways.map(q => { const f = S.strike.falling.find(x => x.stick === q.stick); return { sta: q.sta, no: q.no, name: q.name, time: q.timed && f ? ms(Math.max(0, f.T - f.t)) : '' }; }) } };
  },
  read(S) {
    const H = S.harm; if (!works(S)) return 'dark: the HARM has no power'; if (H.page) return H.page === 'modes' ? 'the list of modes, now ' + H.mode : 'looks for ' + (wanted(S).map(i => names(S)[i]).join(', ') || 'nothing');
    const all = H.ways.length ? `${H.ways.length} on the way` : ''; if (H.mode === 'POS') return [`POS, ${H.sub}, TBL${H.tbl}`, S.hts.sel ? lettersOf(find(S, S.hts.sel)) + ' where the HTS pod has it' : `${names(S)[H.pick]} at steerpoint ${S.nav.no}`, all, ready(S) && readyShown(S) ? 'RDY' : ''].filter(Boolean).join(', ');
    return ['HAS', 'TBL' + H.tbl, FOVS[H.fov], H.lock ? LETTERS[find(S, H.lock).code] + ' handed to the missile' : H.heard ? LETTERS[find(S, H.heard).code] + 'A found' : 'searching for ' + wanted(S).map(i => names(S)[i]).join(', '), ready(S) && readyShown(S) ? 'RDY' : ''].filter(Boolean).join(', ');
  },
};
const ms = t => Math.floor(t / 60) + ':' + two(t % 60), hms = t => `${two(t / 3600 % 24)}:${two(t / 60 % 60)}:${two(t % 60)}`;
function field(S) { S.harm.fov = (S.harm.fov + 1) % 4; fresh(S); }

/* ---------------- the stick on its page ---------------- only HAS has something for it */
const deaf = S => !S.harm.on ? 'The HARM has no power: PWR, on the stores page.' : S.harm.mode !== 'HAS' || S.harm.page ? 'There is nothing on this page for the stick. The buttons round it do it all.' : '';
WORKS.harm = {
  tms(sim, way) {
    const S = sim.S, H = S.harm, why = deaf(S); if (why) return no(sim, why);
    if (way === 'left') return tableUp(S); if (way === 'right') return no(sim, 'TMS RIGHT does nothing on this page.');
    if (way === 'down') { if (!H.lock) return no(sim, 'The missile has not been given anybody, so there is nobody to let go of.'); drops(S); return; }
    if (H.lock) return; if (!H.heard) return no(sim, 'There is nothing on the page to hand over yet. Wait until the search has found something.');
    if (!over(S)) return no(sim, 'There is nothing between the two bars of the cursor. SLEW them on to the letters first.'); H.lock = H.heard; H.give = 0; H.hand = false;
  },
  slew(sim) { const S = sim.S, H = S.harm, why = deaf(S); if (why) return no(sim, why); if (H.lock) return no(sim, 'It has been handed over. TMS DOWN lets go of it, and then the cursor moves again.'); if (!H.heard) return no(sim, 'There is nothing on the page to put the cursor on yet.'); H.hand = true; },
  press() {},
  fov(sim) { const why = deaf(sim.S); if (why) return no(sim, why); field(sim.S); },
};

/* ---------------- the threat tables on the DED ---------------- LIST, 0, 0. Pages 442 and 443 */
const typeKey = (S, v) => { S.w.key = v; };
DEDS.harm = {
  arrows(sim, way) { const q = sim.S.harm.ded; q.tbl = (q.tbl + (way === 'up' ? 0 : 1)) % 3 + 1; q.line = 0; typeKey(sim.S, ''); },
  dcs(sim, way) { const q = sim.S.harm.ded; q.line = (q.line + (way === 'down' ? 1 : 4)) % 5; typeKey(sim.S, ''); },
  key(sim, d) { typeKey(sim.S, (sim.S.w.key + d).slice(-3)); },
  entr(sim) {
    const S = sim.S, H = S.harm, q = H.ded, v = +S.w.key; if (!S.w.key) return;
    if (!LETTERS[v]) no(sim, 'No radar has that number, so nothing has been stored. Each type has a number of three figures.'); else { H.tables[q.tbl][q.line] = v; if (q.tbl === H.tbl) fresh(S); } typeKey(S, '');
  },
};
export const tableLines = S => { const q = S.harm.ded, L = S.harm.tables[q.tbl]; return L.map((v, i) => { const on = i === q.line, s = on && S.w.key ? S.w.key.padStart(3) : String(v); return (i ? ''.padEnd(16) : ` HARM TBL${q.tbl}\u2195`.padEnd(16)) + `T${i + 1} ${on ? `*${s}*` : ` ${s}`}`; }); };

/* ---------------- letting one go ---------------- */
const right = S => { const w = goal(S), o = site(S); return !!w && !!o && Math.hypot(w.n - o.n, w.e - o.e) < 6 * FT; };
/* one that would fly for a minute and a half and find nobody is held back, and it says why */
const HELD = [[s => [s.hts.sel, s.harm.lock].every(id => !id || id === s.strike.at), 'The trainer has held it back: that is another radar, much further away. Designate the nearer one.'], [s => s.harm.mode === 'HAS' || right(s), 'The trainer has held it back: no radar stands at that steerpoint. Look at the DED: which one is selected?'], [s => s.harm.mode === 'HAS' || s.hts.sel || table(s)[s.harm.pick] === site(s).code, 'The trainer has held it back: the missile only looks for the one type that is bright on its page, and the radar down there is another.']];
export function shootHarm(sim) {
  const S = sim.S, H = S.harm; if (toHit(S) !== null) return no(sim, 'One is on its way to him already.');
  const why = cannot(S) || refuse(S, HELD); if (why) return no(sim, why);
  const s = S.stores.stations.find(q => q.no === H.sta && q.kind === 'agm88'), id = H.lock || S.strike.at; s.left--;
  const stick = drop(S, { kind: 'agm88', aim: id, side: s.side, own: { straight: 3 }, zone: { min: 3, max: 90, side: H.mode === 'HAS' ? 60 : SIDE[H.sub] } }); H.ways.push({ sta: s.no, no: S.nav.no, name: LETTERS[find(S, id).code], stick, timed: H.sub !== 'RUK' }); fresh(S); spent(S);
  const L = hung(S); if (L.length) H.sta = L[0]; sim.emit('Magnum. Missile away.', 'good'); return true;
}

/* ---------------- who flies ---------------- for run() and its clock, runs.js */
/* only in a drill with a pull-up, `up` in RUNS: in the others the throttle may stand where it likes */
export const lofts = S => { const H = S.harm; return !!RUNS[S.air.scene].up && harm(S) && H.on && H.mode === 'POS' && H.sub !== 'RUK' && !H.page && right(S) && inMmz(S) && ['mil', 'ab'].includes(S.sw.throttle); };
/* The throttle goes forward, and you are pulled up, to where the arrowheads are; before that and with a switch wrong the stick is not yours. Once one has gone you fly on until it has come up over the nose, and then you turn away */
export const harmPlan = (S, Q, ok) => { const R = S.strike.run, up = R && R.leg === 'loft'; return { ...(up || ok && R && R.leg === 'aim' && lofts(S) ? { pull: true, loft: climb(S, Q), g: 2, ias: Q.slowed || Q.plan.ias } : {}), ...(ok && S.tac.went && (Q.up || Q.sub === 'RUK') ? {} : { hand: 0 }), veer: Q.veer || 100, hold: STAYS, ...(S.harm.sub === 'RUK' && S.harm.mode === 'POS' ? { side: SIDE.RUK } : {}) }; };
const climb = (S, Q) => S.harm.sub === 'PB' ? cues(S).best : Q.up || 36;
/* it has been on its way long enough to be seen leaving: the picture may go on */
export const wentOff = S => { const f = S.strike.falling.filter(q => q.over === null); return find(S, S.strike.at).gone !== null || f.length > 0 && f.every(q => q.t > STAYS); };
/* How fast the country goes by: never nearer than so many miles before all is set; from there on to where he can be shot at, and there slower and slower; and in the pull-up never higher than some 16,000 ft */
export function harmPace(S, Q, ok, struck) { const v = rate(S, Q, ok, struck); return ok && (Q.up || Q.sub === 'RUK') && astray(S) ? Math.max(v, TURNS) : v; }
function rate(S, Q, ok, struck) {
  const t = toHit(S), r = range(S, S.strike.at).x / FT, R = S.strike.run, leg = R ? R.leg : 'level', slows = (a, b) => clamp(a / b, 0, 1);
  if (t !== null) return t > 8 && wentOff(S) ? 5 : 1; if (struck || ['up', 'back', 'away'].includes(leg)) return 1;
  if (leg === 'loft') return lofted(S) ? slows(16500 - S.air.alt, 3500) : 1;
  if (Q.till) return !ok || Q.hts && !chosen(S) ? slows(r - Q.stay, 1.5) : Q.hts && quality(S) > 2 && r > Q.till + 3 ? 2.4 : r > reach(S).mmz + 2 ? 1.6 : r > reach(S).mmz ? 1 : slows(r - Q.till, 4) * .8;
  if (S.harm.mode === 'HAS' || !Q.up) return slows(r - Q.stay, 1.5);
  if (!S.tac.went) return slows(r - Q.stay, 1.5) * (ok ? .5 : 1);
  return ok && r > reach(S).mmz + .4 ? r > reach(S).mmz + 2 ? 1.6 : 1 : slows(r - 28, 4) * .8;
}

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const free = f => S => S.harm.lock ? '' : f(S), code = S => site(S).code, bright = S => { const H = S.harm, i = table(S).indexOf(code(S)); return i < 0 ? [0, 1, 2, 3, 4] : [0, 1, 2].filter(k => k !== i && H.look[k]).concat(H.look[i] ? [] : [i]); };
/* the type is in none of the tables any more: it has to be typed in again, from whatever page the DED has */
const ICP = d => ({ 0: 'hudMsel', 6: 'hudTime' })[d] || 'icp' + d;
function typed(S) {
  if (S.sw.ufcSw !== 'on') return 'ufcSw'; if (S.sw.mmcSw !== 'on') return 'mmcSw'; if (S.ded === 'list' || S.ded === 'misc') return 'hudMsel'; if (S.ded !== 'harm') return 'hudList';
  const v = String(code(S)), k = S.w.key; return k === v ? 'hudEntr' : v.startsWith(k) ? ICP(v[k.length]) : 'hudRcl';
}
const out = S => S.harm.page === 'filter' ? 'osbL1' : S.harm.page === 'modes' ? S.harm.mode === 'HAS' ? 'osbL19' : 'osbL20' : '';
export const HARMNEED = {
  hHas: S => S.harm.page === 'modes' ? 'osbL19' : S.harm.lock || S.harm.mode === 'HAS' ? '' : 'osbL1',      // the list of modes can be opened with him handed over, too
  hPos: S => S.harm.page === 'modes' ? 'osbL20' : S.harm.mode === 'POS' ? '' : 'osbL1',
  hSub: S => S.harm.sub === (RUNS[S.air.scene].sub || 'PB') ? '' : 'osbL3',
  hTbl: free(S => table(S).includes(code(S)) ? '' : Object.values(S.harm.tables).some(t => t.includes(code(S))) ? out(S) || 'osbL2' : typed(S)),
  hPick: S => table(S)[S.harm.pick] === code(S) ? '' : 'osbL' + (20 - table(S).indexOf(code(S))),
  hFilt: free(S => { const L = bright(S); return !L.length ? '' : S.harm.page === 'filter' ? 'osbL' + (20 - L[0]) : 'osbL4'; }),
  hBack: free(S => S.harm.page === 'filter' ? 'osbL1' : ''),
  hFov: free(S => sees(S) ? '' : 'osbL3'),
  hRun: free(S => S.harm.heard || S.harm.of.join() === wanted(S).join() ? '' : 'osbL7'),
  hHear: () => '', hOver: free(S => over(S) || S.harm.hand ? '' : 'cursor'), hLock: free(S => S.harm.hand ? '' : 'tms'),
  mil: S => ['mil', 'ab'].includes(S.sw.throttle) || S.strike.run && S.strike.run.leg === 'loft' ? '' : 'throttle',
};
/* up to here nothing more can be pressed: it searches, or the cursor is on its way */
export const harmStops = (S, k) => k === 'hHear' && !S.harm.lock && !S.harm.heard || k === 'hOver' && S.harm.hand;
/* the types that are not wanted, one by one: is this one out? */
export const without = (S, i) => !!S.harm.lock || !S.harm.look[i];
export const searches = S => { const H = S.harm; return H.hand && !H.lock ? 'The cursor is on its way.' : !H.lock && !H.heard && H.on && H.mode === 'HAS' && !H.page ? `It searches, one type after the other: ${Math.max(0, Math.ceil(lasts(S) - H.t))} s left of this look round.` : ''; };
export const heard = S => !!S.harm.lock || !!S.harm.heard, onSite = S => !!S.harm.lock || over(S), given = S => !!S.harm.lock;
export const upper = S => inBoth(S);
/* pulled up, the marker stands where it should, and he is near enough to the nose: before that nothing would leave, and the turn on to him needs time */
export const lofted = S => { const q = cues(S); return !!q && pointed(S) && S.strike.run?.leg === 'loft' && Math.abs(pathOf(S) - (S.harm.sub === 'PB' ? q.best : 36)) < 3 && S.strike.run.t > 3; };
export const pulling = S => S.strike.run?.leg === 'loft';
/* the letters of those the scope hears; the reach is the trainer's own */
export const scope = S => onAir(S).filter(q => q.nm < 49).map(q => ({ id: LETTERS[q.o.code] || 'U', az: q.az, rng: q.nm, ground: 1 }));
export const heardOnScope = S => onAir(S).some(q => q.o.id === S.strike.at);
/* until the marker is on the line only that is spoken of, and not of how far it is */
export const toLine = S => { const l = S.strike.run ? S.strike.run.leg : 'level'; return ['up', 'back', 'away'].includes(l) ? 'You come round for another run.' : l === 'aim' ? 'Bring the marker on to the line.' : 'You turn towards him.'; };
const few = v => { const n = Math.ceil(v); return n + (n === 1 ? ' mile' : ' miles'); };
export function harmWaits(S) {
  const H = S.harm, t = toHit(S); if (t !== null) return `On its way: ${Math.ceil(t)} s. The trainer lets the clock run faster.`;
  const leg = S.strike.run ? S.strike.run.leg : 'level'; if (['up', 'back'].includes(leg)) return 'You come round for another run.'; if (H.mode === 'HAS') return searches(S) || (H.lock && H.give < GIVES ? 'It is being handed to the missile.' : '');
  if (RUNS[S.air.scene].hts) { const w = htsWaits(S); if (w) return w; if (!chosen(S)) return ''; } else if (!S.tac.went) return 'You turn towards him.'; const r = miles(S), Z = reach(S); return r > Z.mmz ? `Wait: ${few(r - Z.mmz)} until the caret is in the ${H.sub === 'RUK' ? 'bracket' : 'long part'}.` : !pointed(S) ? 'Bring the marker on to the steering line.' : !between(S) ? 'Bring the marker on to the steering line, between the two ticks.' : '';
}
