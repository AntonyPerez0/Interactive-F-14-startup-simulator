/* ============================================================
   AV-8B N/A HARRIER II · THE CAS PAGE AND THE TARGET POINTS
   What somebody on the ground sends to the jet, as records on the pages CAS and RCALL, and how one of them becomes a target point: USE, the figure on the UFC, ENT. Then the map with those points: the EHSD and its page DATA.
   From Chuck's AV-8B guide, pages 328-335 and 344-349. The bomb that flies to such a point is jdam.js; with one that goes to what the pod has the map is the same.

   S.cas  null, or in a drill with `cas` in RUNS (plans.js):
     list     the records that have come: { no, t, n, e, u, elev, lat, lng, zone, x, y, brg, nm, time, … }: n and e in feet as in kit/ground.js, brg and nm as they were when it came: they do not count on (334)
     at       which of them is on the page CAS, and has the star on RCALL
     use      the number of the record for which USE has been pressed: what is typed now is the target point it goes to
     tp       the target points: { 2: number of the record }
     fresh    a point has been set, and the EHSD comes up on DATA next (335). last: which one that was
     msg      a record has come from the JTAC and nobody has looked at it yet: MSG on the HUD (346)
     got, read, map   seconds since they came with the HUD lit, the record has been on the page, and the map on the display

   RECORDS below has them all. The one the guide never shows, #TP03, is worked out from the coordinates of the other three; its height is ours. Which figure is typed for a record is the one behind #TP: the trainer types it for you.
   ============================================================ */
import { find, FT, groundAt, pathOf, range } from '../kit/ground.js';
import { armed, PAGES, setPage, STICK, storeKeys, storeWords } from './strike.js';
import { drill, places } from './runs.js';
import { heard } from './radio.js';
import { NM } from './instruments/charts.js';
import { bars, block, chosen, designate, other, toGo } from './jdam.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, three = v => String(Math.round((v % 360 + 360) % 360) % 360).padStart(3, '0'), two = n => String(Math.floor(n)).padStart(2, '0'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* t: the target point it belongs to. n, e: from #TP02, or from the truck */
const mark = (no_, t, n, e, elev, lat, lng, x, y) => ({ no: no_, t, n, e, elev, lat, lng, zone: '37T GG', x, y, desc: 'UNKN', more: '?', mark: 'NONE', frnd: '', far: '', rmks: '', low: 'P', fac: 'C', end: '_0', mv: 6.2 });
const RECORDS = {
  f10: [mark('251658247', 1, -9243, -5109, 27, 'N42\u00b014.101', 'E041\u00b051.715', '36153', '79836'), mark('251658248', 2, 0, 0, 20, 'N42\u00b015.500', 'E041\u00b053.103', '37973', '82491'),
    mark('251658249', 3, 8416, 6995, 33, 'N42\u00b016.724', 'E041\u00b054.882', '40341', '84840'), mark('251658250', 4, 17735, 14776, 51, 'N42\u00b018.079', 'E041\u00b056.860', '42974', '87440')],
  jtac: [{ no: '271062470', t: 1, n: 0, e: 0, elev: 24, lat: 'N27\u00b007.058', lng: 'E056\u00b004.495', zone: '40R DQ', x: '08311', y: '99802', desc: 'VEHCL', more: '1 VEHICLES  ON A FIELD', mark: 'NONE', frnd: 'SE', far: '789', rmks: '?', low: '', fac: 'JTAC', end: '', mv: 1.5 }],
};
/* have: they are in the jet already, each in its own target point, as when the markers have been sent on the ground (333) */
export function casStart(S, Q) {
  const C = { from: Q.from, list: [], at: 0, use: '', tp: {}, fresh: false, last: 0, msg: false, got: 0, read: 0, map: 0 }; S.cas = C; if (!Q.have) return; comes(S); for (const r of C.list) C.tp[r.t] = r.no; C.msg = false;
}
const clock = t => [t / 3600 % 24, t / 60 % 60, t % 60].map(two).join(':'), ZULU = 6 * 3600 + 53;
/* they come: bearing and range are worked out now, and stay. The markers have the local time at which they were made, four hours on */
function comes(S) {
  const C = S.cas; C.list = RECORDS[C.from].map(r => { const p = { n: r.n, e: r.e, u: groundAt(S, r.n, r.e) }, q = range(S, p); return { ...structuredClone(r), u: p.u, brg: (q.brg % 360 + 360) % 360, nm: q.x / FT, time: C.from === 'f10' ? clock(ZULU + 4 * 3600) + '.9' : clock(ZULU + S.t) + '.1' }; });
  C.at = C.list.length - 1; C.msg = C.from === 'jtac';
}
const rec = S => S.cas.list[S.cas.at] || null;
/* who stands there: t1 to t4, or the truck, t */
const idOf = (S, t) => S.cas.from === 'f10' ? 't' + t : 't';
/* the place of a target point: { n, e, u, id }, or null as long as there is none */
export function pointOf(S, t) { const r = S.cas && S.cas.list.find(q => q.no === S.cas.tp[t]); return r ? { n: r.n, e: r.e, u: r.u, ...(find(S, idOf(S, t)) ? { id: idOf(S, t) } : {}) } : null; }
export const recordOf = (S, t) => S.cas.list.find(q => q.no === S.cas.tp[t]) || null;

/* ---------------- a moment of it ---------------- */
export function casFrame(sim, dt, real) {
  const S = sim.S, C = S.cas; if (!C) return; const s = Math.max(0, real ?? dt), lit = S.power && S.sw.mpcdLBrt === 'brt';
  if (C.from === 'jtac' && !C.list.length && heard(S, 'jtacRead')) comes(S);
  if (S.ufc.page !== 'tgt') C.use = '';
  if (C.list.length && S.power && S.sw.hudSym === 'brt') C.got += s; if (lit && S.lpg === 'cas' && C.list.length) { C.read += s; C.msg = false; } if (lit && S.lpg === 'ehsd') C.map += s;
}
/* a drill in which nothing is let go: straight on, and slower and slower, so that nobody gets there while you read */
export function cruise(S) { const Q = drill(S).cruise, r = range(S, S.strike.at).nm; S.air.aoa = Q.nose; S.air.pitch = S.nose = pathOf(S) + Q.nose; return clamp((r - Q.stop) / Q.over, .015, 1); }

/* ---------------- the keys ---------------- */
STICK.any.sendRec = sim => {
  const S = sim.S, C = S.cas; if (!C || C.from !== 'f10') return no(sim, 'Nothing is sent: there are no markers on the F10 map here.'); if (C.list.length) return no(sim, 'They have come already.');
  comes(S); sim.emit('Four records have come: the markers of the F10 map.', 'good'); return true;
};
const by = (S, d) => { const C = S.cas; C.at = clamp(C.at + d, 0, Math.max(0, C.list.length - 1)); };
const arrows = { L2: S => by(S, -1), L3: S => by(S, 1) };
/* what is typed after USE, and after TGPT (pages 334 and 338); null: this is no page of these */
export const typing = S => S.cas && ['tgt', 'qa'].includes(S.ufc.page) ? { l: '', r: S.ufc.pad ? String(typed(S)) : '' } : null;
const typed = S => S.ufc.page === 'tgt' ? S.cas.list.find(r => r.no === S.cas.use)?.t ?? '' : drill(S).type?.tgpt ?? 1;
/* ENT; false: it was for something else */
export function enters(sim) {
  const S = sim.S, C = S.cas; if (!typing(S) || !S.ufc.field) return false; if (!S.ufc.pad) { no(sim, 'Nothing typed yet, so there is nothing to enter.'); return true; }
  const t = typed(S);
  if (S.ufc.page === 'qa') { if (!pointOf(S, t)) no(sim, `There is nothing in T${t} yet.`); else S.g.wp = 'T' + t; }
  else { for (const k in C.tp) if (C.tp[k] === C.use) delete C.tp[k]; C.tp[t] = C.use; C.last = t; C.fresh = true; C.use = ''; }
  S.ufc = { page: 'comm', field: '', pad: false }; return true;
}

/* ---------------- its pages ---------------- */
PAGES.cas = {
  words: S => ({ T1: 'SAVE', T2: 'ARON', T3: 'PCLR', T4: 'BMODE', T5: 'FTEXT', L1: 'NETS', L2: '~the arrow up', L3: '~the arrow down', R2: 'DSR', R3: 'SEND', R4: 'DPIP', R5: 'EW', ...(rec(S) ? { B1: (S.cas.use ? '=' : '') + 'USE' } : {}), B2: 'RCALL', B4: '=CAS' }),
  keys: (S, side) => ({ B2: () => setPage(S, side, 'rcall'), R5: () => setPage(S, side, 'ew'), ...(rec(S) ? { ...arrows, B1: S => { S.cas.use = rec(S).no; S.ufc = { page: 'tgt', field: 'tp', pad: false }; } } : {}) }),
  /* [column, row, words]: the columns of glass.js, the rows as on page 334 */
  data(S) {
    const r = rec(S), f = v => r ? v(r) : '', on = r && Object.values(S.cas.tp).includes(r.no);
    return { r: f(q => q.no), on: on ? 1 : 0, form: [[0, 1, 'IP'], [3, 1, 'WPT'], [0, 2, 'BRG', f(q => q.brg.toFixed(1))], [0, 3, 'POSB', f(q => q.brg.toFixed(1))], [0, 4, 'RNG', f(q => q.nm.toFixed(3))], [2, 4, 'NM'], [0, 5, 'POSR', f(q => q.nm.toFixed(3))], [2, 5, 'NM'], [0, 6, 'ELEV', r ? r.elev : 0], [2, 6, 'FT'],
      [0, 7, 'DESC', r ? r.desc : 'UNKN'], [1, 8, f(q => q.more)], [0, 9, 'L/L', f(q => q.lat)], [1, 10, f(q => q.lng)], [0, 11, 'MARK', 'NONE'], [3, 11, 'CODE'], [0, 12, 'FRND', f(q => q.frnd)], [2, 12, f(q => q.far)], [4, 13, 'CP'], [3, 13, 'WPT'],
      [0, 17, 'RMKS', f(q => q.rmks)], [1, 18, f(q => q.low)], [0, 20, 'TOT'], [5, 20, 'CS/T'], [5, 21, 'FAC:'], [6, 21, r ? r.fac : '----'], [7, 21, f(q => q.end)]] };
  },
  read(S) { const r = rec(S), t = r && Object.keys(S.cas.tp).find(k => S.cas.tp[k] === r.no); return !r ? 'an empty form' : [`record ${r.no}`, t ? 'ACTIVE' : '', `${r.brg.toFixed(1)}\u00b0, ${r.nm.toFixed(3)} nm`, `ELEV ${r.elev} FT`, `${r.desc} ${r.more}`.trim(), r.frnd && `friends ${r.frnd} ${r.far}`, S.cas.use ? 'USE pressed' : ''].filter(Boolean).join(', '); },
};
PAGES.rcall = {
  words: () => ({ T2: 'ARON', T4: 'BMODE', L2: '~the arrow up', L3: '~the arrow down', R3: 'SEND', R5: 'EW', B2: '=RCALL', B4: '=CAS' }),
  keys: (S, side) => ({ B4: () => setPage(S, side, 'cas'), R5: () => setPage(S, side, 'ew'), ...(rec(S) ? arrows : {}) }),
  data: S => ({ list: S.cas.list.map((r, i) => ({ no: r.no, at: `${r.zone} ${r.x.replace(/^0/, '')}${r.y}`, time: r.time, t: Object.keys(S.cas.tp).filter(k => S.cas.tp[k] === r.no).join(''), star: i === S.cas.at ? 1 : 0 })) }),
  read: S => S.cas.list.map((r, i) => { const t = Object.keys(S.cas.tp).find(k => S.cas.tp[k] === r.no); return `${i === S.cas.at ? '* ' : ''}${i + 1} ${r.no}${t ? ' T' + t : ''}`; }).join(', ') || 'no records',
};

/* ---------------- the map with the target points ----------------
   Its picture is the chart of the country the drill is in: instruments/charts.js. In the drills without target points the page in A/G stays black, as their pictures have it: pod.js hands over to this only with S.cas */
/* pixels of the page to a mile, by what stands under SCL: measured on pages 335 to 341 */
export const PER = { 13: 14.8, 25: 7.5 };
const scale = S => S.jd && places(S).nmTo(S.strike.mark || places(S).wp) < (S.cas ? 11.5 : 10.2) ? 13 : 25;
export const mapEhsd = {
  words: S => ({ ...(S.stores.stations.length ? storeWords(S) : { T5: 'ROUTE' }), L1: S.stores.stations.length ? (S.ufc.page === 'code' ? '=' : '') + 'CODE' : 'TCN', L2: S.stores.stations.length ? 'WIDE' : 'AWLS', L3: 'MAPM', L4: 'DATA', L5: (S.strike.mark ? '=' : '') + 'DESG', R1: '=WYPT', R2: '~the arrow up', R2L: '~the arrow up', R3: '~the arrow down', R5: 'DCTR', B1: 'SCL', B2: 'MKO', B5: 'POS/INS' }),
  keys: (S, side) => ({ ...(S.stores.stations.length ? storeKeys(S) : {}), L4: () => setPage(S, side, 'data'), ...(S.jd ? { L5: (_, sim) => designate(sim) } : {}), ...(!S.cas ? { L1: S => { S.ufc = { page: 'code', field: '', pad: false }; } } : {}), ...(S.jd && S.cas ? { R2L: S => { S.ufc = { page: 'qa', field: '', pad: false }; } } : {}) }),
  data(S) {
    const m = S.strike.mark, W = places(S), r = range(S, W.wp), nm = r.x / FT, s = nm / Math.max(60, S.air.tas) * 3600, k = scale(S), hdg = Math.round(S.air.hdg * 2) / 2, put = p => { const q = range(S, p); return [Math.round((q.brg - S.air.hdg) * 5) / 5, Math.round(q.x / FT * 20) / 20]; };
    return { map: 1, hdg, scl: k, arm: S.stores.stations.length ? armed(S) ? 'ARM' : 'SAFE' : '', sens: S.g.sensor === 'tpod' ? 'TPOD' : 'INS', gs: Math.round(S.air.tas), brg: three(r.brg), nm: nm.toFixed(1), eta: `${Math.floor(s / 60)}:${two(s % 60)}`, wp: W.name, spot: S.g.wp ? null : put(W.wp), desg: m ? other(S) ? 'TGT' : 'STP' : '',
      aim: m ? put(m) : null, pts: !S.cas ? S.g.wp === 'T0' && S.g.t0 ? [[...put(S.g.t0), 0]] : [] : (S.strike.mark ? toGo(S) : chosen(S)).map(t => [...put(pointOf(S, t)), t]), ...(S.jd ? { bars: bars(S).map(([p, a, b]) => [put(p)[0], put(p)[1], a, b]), term: S.jd.term, foot: block(S) } : {}), ...sheet(S) };
  },
  read(S) { const d = mapEhsd.data(S); return ['map', d.arm, `${d.wp} selected`, `${d.brg}\u00b0, ${d.nm} nm`, d.pts.length ? d.pts.length < 2 ? 'triangle ' + d.pts[0][2] : 'triangles ' + d.pts.map(p => p[2]).join(' and ') : '', S.jd ? d.desg ? 'DESG ' + d.desg : 'nothing designated' : ''].filter(Boolean).join(', '); },
};
/* which chart lies under it, and where on that this place is */
const sheet = (S, p = S.strike.me) => { const M = drill(S).map, r1 = v => Math.round(v * 10) / 10; return M ? { land: M.sheet, at: [r1(M.at[0] + p.e / FT * NM), r1(M.at[1] - p.n / FT * NM)] } : {}; };
PAGES.data = {
  words: () => ({ L1: 'DTX', L2: 'OLX', L3: 'MAPM', L4: '=DATA', L5: 'PTRN', R1: 'NSEQ', R2: '~the arrow up', R3: '~the arrow down', R4: 'BULL', R5: 'EW', B1: 'SCL', B2: '=WYPT', B4: 'TCN', B5: 'A/C' }),
  keys: (S, side) => ({ L4: () => { if (S.cas) S.cas.fresh = false; setPage(S, side, 'ehsd'); }, R5: () => setPage(S, side, 'ew') }),
  data(S) {
    const C = S.cas, t = C && (C.last || +(S.g.wp || '').slice(1)) || 0, r = t && recordOf(S, t); if (!r) return { map: 1, hdg: Math.round(S.air.hdg), none: 1, ...sheet(S) }; const q = range(S, r), m = r.nm * 1852;
    return { map: 1, hdg: Math.round(S.air.hdg), ...sheet(S, r), t, lat: r.lat.replace('N', 'N  '), lng: r.lng.replace('E', 'E '), elev: r.elev, grid: `${r.zone} ${r.x}${r.y}`, brg: (r.brg - r.mv).toFixed(2), rng: m < 2e4 ? Math.round(m) + ' M' : r.nm.toFixed(3) + ' NM', me: [Math.round(q.brg + 180) % 360, Math.round(q.x / FT * 10) / 10] };
  },
  read(S) { const d = PAGES.data.data(S); return d.none ? 'no target point' : `T ${d.t}, ${d.lat.replace(/ +/, '')} ${d.lng.replace(/ +/, '')}, ELEV ${d.elev} FT`; },
};

/* ---------------- what the steps ask ---------------- '' when it is right, else the button that comes next */
const active = (S, t) => !!recordOf(S, t);
export const casWay = (S, p) => S.sw.mpcdLBrt !== 'brt' ? 'mpcdLBrt' : S.lpg === p ? '' : p === 'menu' ? 'glB3' : p === 'ehsd' ? ['menu', 'data'].includes(S.lpg) ? 'glL4' : 'glB3' : p === 'rcall' && S.lpg === 'cas' ? 'glB2' : ['menu', 'rcall'].includes(S.lpg) ? 'glB4' : 'glB3';
const indexOf = (S, t) => S.cas.list.findIndex(r => r.t === t);
/* the record that belongs to target point t is on the page */
export const casAt = (S, t) => active(S, t) || S.cas.list.length > 0 && S.cas.at === indexOf(S, t);
export const casUsed = (S, t) => active(S, t) || !!S.cas.use && S.cas.use === S.cas.list[indexOf(S, t)]?.no;
export const casTyped = (S, t) => active(S, t) || casUsed(S, t) && S.ufc.pad;
export const casSet = active;
export function casNext(S, t) {
  const C = S.cas; if (active(S, t)) return ''; if (!C.list.length) return C.from === 'f10' ? 'sendRec' : ''; if (casUsed(S, t)) return S.sw.ufcBrt !== 'brt' ? 'ufcBrt' : S.ufc.pad ? 'ufcEnt' : 'ufcPad';
  const w = casWay(S, 'cas'), i = indexOf(S, t); return w || (C.at > i ? 'glL2' : C.at < i ? 'glL3' : 'glB1');
}
export const casRead = S => S.cas.read > 6;
