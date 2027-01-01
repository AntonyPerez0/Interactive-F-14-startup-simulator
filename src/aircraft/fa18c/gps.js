/* ============================================================
   F/A-18C HORNET · AT THE GROUND: GPS WEAPONS
   The JDAM and the JSOW, pages 395 to 431 of Chuck's guide, and as much of the targeting pod as they need, pages 264 to 284. The table
   is in plans.js, the pages are drawn in instruments/gps-pages.js. In the air this file flies level: the jet is turned on to the target
   once everything is set, and the stick may turn it too. What has to be pressed next is need(), and owes() is the first of them that is wrong.

     S.gps   id      the drill; sel: the weapon is boxed; mode: 'PP' or 'TOO'; efuz, rel: fuze and release type; qty: the stations that are boxed
             sta     the station that is up; pp: which point of it; menu: '', 'efuz', 'rel' or 'qty': a list that is open
             al      seconds it has been aligning
             u       the UFC: box (TGT UFC or TOO UFC), menu 'main', 'elev' or 'posn', opt the option chosen, typed
             tgt     what has been typed for station 2: lat, lon (half of it or all), elev. ht: the burst height of a JSOW
             wp      the waypoint that is up on the HSI; dsg: what holds the designation: '', 'flir' or the number of a waypoint
             pod     the targeting pod, podState() of kit/sensors.js, and with it: t seconds of power, look 'stow', 'vv' or 'snow', aimed, go (on its way), own (it has the TDC)
             und     seconds left for the second of two presses on Undesignate
             held    the release button is kept in, t for how long
             code    the laser code entered for the bomb on STORES, '' until it is; ltdc: the pod's has been entered by hand
             fired   something has left on this pass; spent: ever. lased: the laser has fired on this pass
             leg     'in' or 'away'; ready: seconds since the last switch was right; gone: since the last one left
   Ranges, speeds and how fast the world runs are the trainer's own. No step prints them.
   ============================================================ */
import { fightTick, LET_GO, off180 } from '../kit/fight.js';
import { drop, fallTime, find, flightTime, foesFrom, FT, groundTick, onGlass, pathOf, placeOf, range, RAD, refuse, release, solve, speedOf, strikeState, tell } from '../kit/ground.js';
import { bombMarks, podFov, podLook, podState, podTick, podTrack, slave, slewTo } from '../kit/sensors.js';
import { figures } from '../../core/flight.js';
import { volts } from './combat.js';
import { onLine, toPage } from './pushbuttons.js';
import { pullCue } from './strike.js';
import { mavActs, mavAgain, mavAwaits, mavCage, mavData, mavKeys, mavMarks, mavPace, mavSense, mavState, mavTdc, mavTick, mavWords, mavWrong, mayGo as mavMayGo } from './mav.js';
import { ELEV, POINTS, RUNS } from './plans.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;
const hang = l => Object.fromEntries(Object.entries(l).map(([n, q]) => [n, [...q, q[1]]]));
export const plan = S => RUNS[S.gps.id];
const jsow = S => plan(S).bomb === 'JSA';
/* a laser-guided bomb: page 434 on */
export const lgb = S => !!plan(S).laser;
/* the pod's laser has to steer it in: the bomb, and the AGM-65E with its own */
const lasing = S => lgb(S) || plan(S).mav === 'laser';
const CUE = 10, LASE = 12, LONG = 250;
export const loads = S => plan(S).by === 'load';
const ALIGNED = 180, WARM = 8, TWICE = 8;

export function gpsArrive(S, id) {
  const Q = RUNS[id], b = Q.begin;
  S.gps = { id, sel: !!b.sel, mode: b.mode, efuz: b.efuz || 'OFF', rel: b.rel || 'AUTO LOFT', qty: [...(b.qty || [2])], sta: Q.steps[0], pp: 1, menu: '', al: b.aligned ? ALIGNED + 3 : 0,
    u: fresh(), tgt: { lat: '', lon: '', elev: '' }, ht: 1500, wp: 0, dsg: '', pod: b.pod ? { ...podState({ fovs: [4, 1], zoom: 5, limit: { off: 165, up: 25, down: 180 } }), t: 99, look: 'stow', aimed: false, go: false, own: false } : null, und: 0,
    held: false, t: 0, leg: 'in', ready: 0, gone: 99, dry: 0, code: '', ltdc: false, fired: false, spent: false, lased: false };
  S.w.load = hang(Q.load); S.w.sel = '';
  if (Q.mav) { S.gps.mav = mavState(Q); S.sw.radarKnob = Q.mav === 'gmt' ? 'stby' : S.sw.radarKnob; }
  if (loads(S)) return;
  S.strike = strikeState(structuredClone(Q.strike)); foesFrom(S, ...Q.foes);
  if (b.pod) S.sw.flirSw = 'stby';
  Object.assign(S.fight, { trigger: 'wpnRel', once: 'Hold', held: true });
  begin(S);
}
const fresh = (o) => ({ box: false, menu: 'main', opt: '', typed: '', ...o });

/* ---------------- how it stands ---------------- */
export const warm = S => !!S.gps.pod && S.gps.pod.t >= WARM;
export const podUp = S => warm(S) && S.sw.flirSw === 'on' && onLine(S);
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
export const aligned = S => S.gps.al >= ALIGNED;
/* whom the next one goes to: by its station, by the pod, or by the waypoint */
const goals = S => { const Q = plan(S); return Q.wps || Q.steps.filter(n => Q.aims[n]).map(n => Q.aims[n]); };
const coming = (S, id) => S.strike.falling.some(f => f.over === null && f.to === id) || S.strike.queue.some(q => q.o.aim === id);
const dealt = (S, id) => find(S, id).gone !== null || coming(S, id);
export const stage = S => { const i = goals(S).findIndex(id => !dealt(S, id)); return i < 0 ? goals(S).length : i; };
export const sent = S => stage(S) === goals(S).length;
export const busy = S => S.strike.falling.some(f => f.over === null);
export const burnt = (S, secs = 0) => S.fight.foes.every(f => { const o = find(S, f.id); return o.gone !== null && o.gone >= secs; });
const stock = S => { const Q = plan(S), g = S.gps; return Q.steps.filter(n => (Q.mav || g.qty.includes(n)) && S.w.load[n][1] > 0); };
/* the target as the jet has it: the point of the station, or what is designated */
export function aimed(S) {
  const g = S.gps; if (!S.strike || !g.sel) return '';
  if (g.mode === 'PP') return jsow(S) || g.pp !== 1 ? '' : plan(S).aims[g.sta] || '';
  return g.dsg === 'flir' || g.dsg === 'rdr' ? 'truck' : g.dsg ? goals(S)[g.dsg - 1] : '';
}
const away = (S, id = aimed(S)) => range(S, id).x / FT;
/* seconds to the edge of its reach, and then the words */
export const tmr = S => Math.max(0, Math.ceil((away(S) - plan(S).reach[2]) * FT / speedOf(S)));
export const inRng = S => { const id = aimed(S), R = plan(S).reach; return !!id && away(S) <= R[2] && away(S) >= R[0]; };
export const inZone = S => inRng(S) && !jsow(S) && away(S) <= plan(S).reach[1];
/* Where the computer aims a laser bomb: a little beyond him. Falling by itself it comes down there, and only the laser brings it back on to him */
function past(S) { const m = S.strike.mark, me = S.strike.me, h = Math.atan2(m.e - me.e, m.n - me.n); return { n: m.n + LONG * Math.cos(h), e: m.e + LONG * Math.sin(h), u: m.u }; }
/* seconds to the release */
export const toGo = S => { const q = S.strike.mark && solve(S, plan(S).kind, past(S)); return q && q.t !== null ? q.t : 1e9; };
export const cued = S => toGo(S) <= CUE;
/* seconds the bomb still falls */
const tti = S => { const f = S.strike.falling.find(q => q.over === null); return f ? fallTime(Math.max(0, f.p[2] - S.strike.floor), f.v[2]) : 0; };
const mayGo = S => plan(S).mav ? mavMayGo(S) : lgb(S) ? cued(S) && toGo(S) > -1 && lined(S) : jsow(S) ? inRng(S) : inZone(S);
const aside = S => { const id = aimed(S); return id ? range(S, id).az : 0; };
export const lined = S => Math.abs(aside(S)) < 1.5;
/* seconds the last one that left still flies */
export const flies = S => { if (S.strike && lgb(S)) return Math.ceil(tti(S)); const f = S.strike && S.strike.falling.filter(q => q.over === null).pop(); return f ? Math.max(0, Math.ceil(f.T - f.t)) : 0; };

/* ---------------- where things are on the pages ---------------- */
const at = S => S.ddiPage.l, CHOICES = { efuz: { OFF: 5, INST: 3, VT1: 2 }, rel: { MAN: 5, 'AUTO LOFT': 4, FD: 3 } }, HOME = { efuz: 'stores', mode: 'stores', rel: 'jdam', qty: 'jdam' };
/* a laser bomb has its delivery mode off a list, and other fuzes: page 434 */
const LGB = { efuz: { OFF: 5, INST: 3, DLY1: 2, DLY2: 1 }, mode: { AUTO: 5, FD: 4, CCIP: 3, MAN: 2 } };
const lists = S => lgb(S) ? LGB : CHOICES;
export const stations = S => jsow(S) ? { 2: 11, 8: 14 } : { 2: 11, 3: 12, 7: 13, 8: 14 };
const open = S => S.gps.menu && HOME[S.gps.menu] === at(S) ? S.gps.menu : '';
const close = S => { const m = open(S); return m ? 'hpbL' + (m === 'qty' ? 15 : lists(S)[m][S.gps[m]]) : ''; };
/* the next press on the way to a page of the left display, and '' once it is there */
export function toLeft(S, page) {
  if (S.sw.ddiLBright === 'off') return 'hudNightL';
  const p = at(S); if (p === page) return '';
  if (open(S)) return close(S);
  if (page === 'msn' && p === 'jdam') return 'hpbL4';
  if (page === 'jdam' && p === 'msn') return 'hpbL19';
  const to = toPage(S, 'l', 'stores', 'hud'); if (to !== 'hudDdiL') return to;
  return page === 'stores' ? '' : S.gps.sel ? 'hpbL11' : 'hpbL6';
}
export function toRight(S, page) {
  const p = S.ddiPage.r; if (S.sw.ddiRBright === 'off') return 'hudNightR';
  if (p === page) return '';
  if (page === 'flir') return p === 'tac' ? S.sw.flirSw === 'off' ? 'flirSw' : 'hpbR6' : toPage(S, 'r', 'tac', 'hud');
  return toPage(S, 'r', page, 'hud');
}

/* ---------------- what is still to be pressed ---------------- */
const typedFor = S => { const g = S.gps, [a, b, c, d] = POINTS[g.sta] || [], { opt } = g.u, t = g.tgt;
  return opt === 'feet' || opt === 'mtrs' ? ELEV : opt === 'ht' ? '100' : opt === 'mcode' || opt === 'ltdc' && plan(S).mav ? '1456' : opt === 'ltdc' || opt === 'code' ? '1688' : opt === 'lat' ? t.lat === a ? b : a : opt === 'lon' ? t.lon === c ? d : c : ''; };
const entered = S => ['elev', 'lat', 'lon'].every(k => ok(S, k));
const type = (S, opt, n) => { const u = S.gps.u; return u.opt !== opt ? 'hudOpt' + n : u.typed !== typedFor(S) ? 'hudKeypad' : 'hudEnt'; };
/* TGT UFC twice brings the first list back */
const main = (S, menu) => { const u = S.gps.u; return !u.box || u.menu !== 'main' && u.menu !== menu ? 'hpbL14' : ''; };
const point = (menu, n, opt, m) => S => toLeft(S, 'msn') || main(S, menu) || (S.gps.u.menu === 'main' ? 'hudOpt' + n : type(S, opt, m));
const KEYS = {
  view: [S => !volts(S) && (loads(S) || S.sw.hudBright === 'on'), S => volts(S) || 'hudBrt'],
  nav: [S => S.sw.masterModeAA !== 'aa', () => 'hudAA'],
  arm: [S => S.sw.hudArm === 'arm', () => 'hudArm'], ag: [S => S.sw.masterModeAG === 'ag', () => 'hudAG'],
  sel: [S => S.gps.sel, S => toLeft(S, 'stores') || 'hpbL6'],
  mode: [S => S.gps.mode === plan(S).want.mode, S => lgb(S) ? toLeft(S, 'stores') || (open(S) === 'mode' ? '' : close(S)) || 'hpbL5' : close(S) || (['stores', 'jdam', 'msn'].includes(at(S)) && S.sw.ddiLBright !== 'off' ? 'hpbL5' : toLeft(S, 'stores'))],
  efuz: [S => S.gps.efuz === 'INST' || lgb(S) && S.gps.efuz === 'DLY1', S => toLeft(S, 'stores') || 'hpbL3'],                 // the list and INST in it are beside the same button
  rel: [S => S.gps.rel === 'MAN', S => toLeft(S, 'jdam') || (open(S) === 'rel' ? 'hpbL5' : close(S) || 'hpbL3')],
  qty: [S => same(S.gps.qty, plan(S).want.qty) && open(S) !== 'qty', S => toLeft(S, 'jdam') || (open(S) === 'rel' ? close(S) : open(S) !== 'qty' ? 'hpbL15' : 'hpbL' + (stations(S)[Object.keys(stations(S)).find(n => S.gps.qty.includes(+n) !== plan(S).want.qty.includes(+n))] || 15))],
  pp: [S => S.gps.pp === 1, S => toLeft(S, 'msn') || 'hpbL6'],
  sta: [S => S.gps.sta === 2 || entered(S), S => toLeft(S, 'msn') || 'hpbL13'],
  elev: [S => S.gps.tgt.elev === ELEV + ' FT', point('elev', 4, 'feet', 3)],
  lat: [S => S.gps.tgt.lat === POINTS[2].slice(0, 2).join(''), point('posn', 3, 'lat', 1)],
  lon: [S => S.gps.tgt.lon === POINTS[2].slice(2).join(''), point('posn', 3, 'lon', 3)],
  ht: [S => S.gps.ht === plan(S).want.ht, S => toLeft(S, 'msn') || (!S.gps.u.box ? 'hpbL14' : type(S, 'ht', 3))],
  hsi: [S => !toRight(S, 'hsi'), S => toRight(S, 'hsi')], flir: [S => !toRight(S, 'flir'), S => toRight(S, 'flir')],
  disp: [S => !toLeft(S, 'jdam'), S => toLeft(S, 'jdam')],
  pod: [S => S.sw.flirSw === 'on', () => 'flirSw'], own: [S => S.gps.pod.own, () => 'sensorSel'],
  vv: [S => S.gps.pod.look !== 'stow', () => 'undesig'], snow: [S => S.gps.pod.look === 'snow', () => 'undesig'],
  slew: [S => S.gps.pod.aimed, S => S.gps.pod.track ? 'undesig' : S.gps.pod.go ? '' : 'tdc'],
  nar: [S => S.gps.pod.f === 1, () => 'hpbR6'], zoom: [S => S.gps.pod.zoom > plan(S).want.zoom, () => 'hpbR5'], track: [S => plan(S).want.track ? S.gps.pod.track === plan(S).want.track : !!S.gps.pod.track, () => 'sensorSel'],
  ltdr: [S => S.sw.ltdr === 'arm', () => 'ltdr'],
  ltdc: [S => S.gps.ltdc, S => coded(S, 'ltdc', 'r', 'flir', 'hpbR14', 'hudOpt1')],
  code: [S => S.gps.code === plan(S).want.code, S => coded(S, 'code', 'l', 'stores', close(S) || 'hpbL1', 'hudOpt5')],
  wp: [S => S.gps.wp === stage(S) + 1, S => S.gps.wp <= stage(S) ? 'hpbR12' : 'hpbR13'],
  dsg: [S => S.gps.pod ? S.gps.dsg === 'flir' : S.gps.dsg === stage(S) + 1, S => S.gps.pod ? 'tdcPress' : 'hpbR14'],
};
/* a code on the UFC: the box for it on its own page, the option, the figure, ENT */
const coded = (S, what, side, page, box, option) => { const u = S.gps.u; return (side === 'l' ? toLeft(S, page) : toRight(S, page)) || (!(u.box && u.for === what) ? box : u.opt !== what ? option : u.typed ? 'hudEnt' : 'hudKeypad'); };
const POD = ['pod', 'own', 'vv', 'snow', 'slew', 'nar', 'zoom', 'track'];
/* with the target designated the pod has done its work */
/* (for a laser bomb the pod has to stay on: it is what lases) */
const key = (S, k) => KEYS[k] || mavKeys()[k];
export const ok = (S, k) => !k || POD.includes(k) && S.gps.dsg === 'flir' && !(k === 'pod' && lasing(S)) || key(S, k)[0](S);
export const need = (S, k) => ok(S, k) ? '' : key(S, k)[1](S);
export function owes(S, before) {
  if (!S.gps) return '';
  for (const k of plan(S).order) {
    if (k === before) break;
    if (ok(S, k)) continue;
    if (k !== 'pod' && POD.includes(k) && !podUp(S)) return '';                             // it warms up: there is nothing to press for that
    return need(S, k);
  }
  return '';
}
export const toFire = S => sent(S) ? '' : owes(S);
/* while a laser bomb falls: whatever stands between the laser and him */
export function laserNeed(S) {
  if (!lasing(S) || !busy(S)) return '';
  for (const k of ['view', 'pod', 'ltdr', 'own', 'vv', 'snow', 'slew', 'track', 'dsg']) if (!ok(S, k)) return need(S, k);
  return '';
}
/* nothing wrong, and the pod is not still at work: that is not the same as owing nothing */
const set = S => plan(S).order.every(k => ok(S, k));
/* a Maverick is turned on to its target before it is uncaged */
const turns = S => plan(S).order.slice(0, plan(S).mav ? plan(S).order.indexOf('unc') >>> 0 : undefined).every(k => ok(S, k));
export const onTarget = S => Math.abs(range(S, 'truck').az) < 3;
export const fires = S => sent(S) ? laserNeed(S) : owes(S) || (set(S) && mayGo(S) && !S.gps.held ? 'wpnRel' : '');

/* ---------------- what stands beside the buttons ---------------- */
const act = (page, n, says, can, f) => ({ page, n, says, can: S => !!S.gps && can(S), act: f });
const boxes = what => S => { S.gps.u = S.gps.u.box && S.gps.u.for === what ? fresh() : fresh({ box: true, for: what }); };
/* the pages are there in NAV and in A/G, and the STORES page is another one in A/A */
const mine = S => S.sw.masterModeAA !== 'aa', plain = S => mine(S) && S.gps.sel && !open(S) && !plan(S).mav;
const ALL = [['stores', plain], ['jdam', plain], ['msn', plain]];
const leave = (S, page) => { S.gps.menu = ''; S.ddiPage.l = page; };
const turned = (S, k, v) => { S.gps[k] = v; S.gps.menu = ''; };
const steps = S => { const l = plan(S).steps.filter(n => S.gps.qty.includes(n) && (!lgb(S) || S.w.load[n][1] > 0 || n === S.gps.sta)), i = l.indexOf(S.gps.sta); S.gps.sta = l[(i + 1) % l.length]; S.gps.u = { ...fresh(), box: S.gps.u.box }; };
const both = S => mine(S) && S.gps.qty.length > 1 && S.gps.sel && !open(S);
/* a way point that is not the designated one any more is a waypoint again (page 430) */
const waypoint = by => S => { S.gps.wp = clamp(S.gps.wp + by, 0, goals(S).length); S.gps.dsg = ''; S.strike.mark = null; };
/* handed over as a function: this file and pushbuttons.js import each other */
export const gpsActs = () => [...ACTS, ...mavActs()];
const ACTS = [
  act('stores', 6, S => plan(S).bomb, S => mine(S) && !open(S) && !plan(S).mav, S => { S.gps.sel = !S.gps.sel; S.gps.menu = ''; }),
  act('stores', 5, 'MODE', S => plain(S) && lgb(S), S => { S.gps.menu = 'mode'; }),
  act('stores', 1, 'CODE', S => plain(S) && lgb(S), boxes('code')), act('flir', 14, 'UFC', S => lasing(S) && podUp(S), boxes('ltdc')),
  ...ALL.map(([p, can]) => act(p, 5, 'MODE', S => can(S) && !lgb(S), S => { S.gps.mode = S.gps.mode === 'PP' ? 'TOO' : 'PP'; S.gps.u = fresh(); })),
  ...ALL.map(([p]) => act(p, 13, 'STEP', both, steps)),
  act('stores', 3, 'EFUZ', plain, S => { S.gps.menu = 'efuz'; }), act('jdam', 3, 'REL TYPE', plain, S => { S.gps.menu = 'rel'; }), act('jdam', 15, 'QTY', plain, S => { S.gps.menu = 'qty'; }),
  ...[CHOICES, LGB].flatMap(t => Object.entries(t).flatMap(([k, l]) => Object.entries(l).map(([v, n]) => act(HOME[k], n, v, S => mine(S) && open(S) === k && lists(S) === t, S => turned(S, k, v))))),
  ...[2, 3, 7, 8].map(n => act('jdam', { 2: 11, 3: 12, 7: 13, 8: 14 }[n], 'STA' + n, S => open(S) === 'qty' && n in stations(S), S => {
    const g = S.gps; g.qty = g.qty.includes(n) ? g.qty.filter(q => q !== n) : [...g.qty, n]; if (!g.qty.includes(g.sta)) g.sta = plan(S).steps.find(q => g.qty.includes(q)) || plan(S).steps[0]; })),
  act('jdam', 15, 'RTN', S => open(S) === 'qty', S => { S.gps.menu = ''; }),
  act('stores', 11, S => `${jsow(S) ? 'JSOW' : 'JDAM'} DSPLY`, S => plain(S) && !lgb(S), S => leave(S, 'jdam')), act('jdam', 4, 'MSN', plain, S => leave(S, 'msn')), act('msn', 19, 'RETURN', () => true, S => leave(S, 'jdam')),
  ...[1, 2, 3, 4, 5].map(i => act('msn', 5 + i, S => S.gps.mode + i, S => plain(S) && (i < 3 || S.gps.mode === 'PP'), S => { S.gps.pp = i; S.gps.u = fresh(); })),
  act('msn', 14, 'TGT UFC', S => plain(S) && loads(S) && S.gps.mode === 'PP', S => { S.gps.u = { ...fresh(), box: !S.gps.u.box }; }),
  act('msn', 14, 'TOO UFC', S => plain(S) && jsow(S) && S.gps.mode === 'TOO', S => { S.gps.u = { ...fresh(), box: !S.gps.u.box }; }),
  act('tac', 6, 'FLIR', S => !!S.gps.pod && S.sw.flirSw !== 'off', (S, sim, d) => { S.ddiPage[d] = 'flir'; }),
  act('flir', 6, S => S.gps.pod.f ? 'NAR' : 'WIDE', podUp, S => { S.gps.pod.f = 1 - S.gps.pod.f; }),
  act('flir', 5, 'ZOOM up', podUp, S => { S.gps.pod.zoom = Math.min(10, S.gps.pod.zoom + 1); }), act('flir', 3, 'ZOOM down', podUp, S => { S.gps.pod.zoom = Math.max(1, S.gps.pod.zoom - 1); }),
  act('flir', 1, 'CCD or FLIR', podUp, S => { const P = S.gps.pod; P.mode = P.mode === 'ccd' ? 'whot' : 'ccd'; }),
  act('flir', 13, 'VVSLV', S => podUp(S) && !S.gps.dsg, S => swing(S)),
  act('hsi', 12, 'next waypoint', S => !loads(S) && jsow(S), waypoint(1)), act('hsi', 13, 'waypoint before', S => !loads(S) && jsow(S), waypoint(-1)),
  act('hsi', 14, 'WPDSG', S => !loads(S) && jsow(S) && S.gps.wp > 0 && !S.gps.dsg, S => { const id = goals(S)[S.gps.wp - 1]; S.gps.dsg = S.gps.wp; S.strike.mark = { ...placeOf(S, id), id }; }),
];

/* the option buttons and keys of the UFC. One press of the keypad stands for the whole figure */
export function gpsType(S, id) {
  const g = S.gps, u = g && g.u; if (!u || !u.box) return;
  const n = { ufcOpt1: 1, ufcOpt3: 3, ufcOsb: 4, ufcOpt5: 5 }[id];
  if (n) {
    const to = u.for === 'mcode' ? { 3: 'mcode' }[n] : u.for === 'ltdc' ? { 1: 'ltdc' }[n] : u.for === 'code' ? { 5: 'code' }[n] : jsow(S) ? { 3: 'ht' }[n] : u.menu === 'main' ? { 3: '>posn', 4: '>elev' }[n] : u.menu === 'elev' ? { 3: 'feet', 4: 'mtrs' }[n] : { 1: 'lat', 3: 'lon' }[n];
    if (to) { if (to[0] === '>') u.menu = to.slice(1); else { u.opt = to; if ((to === 'lat' || to === 'lon') && g.sta === 2) g.tgt[to] = ''; } u.typed = ''; }
  } else if (id === 'ufcKeypad') u.typed = typedFor(S);
  else if (id === 'ufcEnt' && u.typed) {
    if (u.opt === 'ht') g.ht = +u.typed;
    else if (u.opt === 'ltdc') { g.ltdc = true; if (plan(S).mav) g.pod.code = +u.typed; }
    else if (u.opt === 'mcode') g.mav.code = u.typed;
    else if (u.opt === 'code') g.code = u.typed;
    else if (g.sta === 2) { const t = g.tgt; if (u.opt === 'feet' || u.opt === 'mtrs') t.elev = `${u.typed} ${u.opt === 'feet' ? 'FT' : 'MTR'}`; else t[u.opt] = u.typed.length > 4 ? u.typed : t[u.opt] + u.typed; }
    u.typed = '';
  }
}
/* the windows of the UFC, and its scratchpad: null while it is not boxed */
export function gpsUfc(S) {
  const g = S.gps, u = g && g.u; if (!u || !u.box) return null;
  const l = u.for === 'mcode' ? ['', '', 'CODE', '', ''] : u.for === 'ltdc' ? ['LTDC', 'LSTC', '', '', ''] : u.for === 'code' ? ['', '', '', '', 'CODE'] : jsow(S) ? ['HDG', '', 'HT', '', 'VEL'] : { main: ['TERM', '', 'POSN', 'ELEV', ''], elev: ['', '', 'FEET', 'MTRS', ''], posn: ['LAT', '', 'LON', '', ''] }[u.menu];
  const m = /^([NE])(\d\d)(\d\d)(\d\d)$/.exec(u.typed);
  return { pad: m ? [m[1], `${m[2]}\u00b0${m[3]}'${m[4]}`] : ['', (u.opt === 'lat' || u.opt === 'lon') && u.typed ? 'o' + u.typed : u.typed], opts: l.map(s => (s && s.toLowerCase() === u.opt ? ':' : '') + s) };
}

/* ---------------- the stick and the throttle ---------------- */
const no = (sim, why) => { sim.emit(why, 'warn'); return false; };
function swing(S) { const P = S.gps.pod; P.look = P.look === 'vv' ? 'snow' : 'vv'; rest(P); S.gps.und = 0; }
const rest = P => { P.aimed = P.go = false; P.track = ''; P.at = P.id = null; };
/* Undesignate: once it lets go of what is designated or tracked, twice it goes from VVSLV to snowplow and back (pages 272 and 282) */
export function gpsUndesignate(sim) {
  const S = sim.S, g = S.gps, P = g.pod; if (loads(S)) return;
  if (!P) { g.dsg = ''; S.strike.mark = null; return; }
  if (g.dsg || P.track) { g.dsg = ''; S.strike.mark = null; rest(P); P.look = 'snow'; g.und = 0; return; }
  if (!podUp(S)) return no(sim, 'The pod is not on: FLIR switch to ON, on the right console.');
  if (!P.own) return no(sim, 'The TDC is not on the FLIR page: Sensor Control Switch RIGHT first.');
  if (g.und > 0) swing(S); else g.und = TWICE;
}
export function gpsSense(sim, to) {
  const S = sim.S, P = S.gps.pod;
  if (S.gps.mav && mavSense(sim, to)) return;
  if (!P || to !== 'right') return no(sim, 'Nothing in this drill wants the TDC moved there.');
  if (S.ddiPage.r !== 'flir') return no(sim, 'The FLIR page is not on the right display yet.');
  if (!podUp(S)) return no(sim, 'The pod is not on: FLIR switch to ON, on the right console.');
  if (!P.own) { P.own = true; return; }
  /* the AGM-65F drill may still toggle the track after the designation: page 444 */
  if (S.gps.dsg && !(plan(S).mav === 'pod' && P.aimed)) return;
  if (!P.aimed) return no(sim, P.look === 'snow' ? `Not yet: in a track it can no longer be slewed. Put the reticle on the ${plan(S).who} first.` : `The pod does not look at the ${plan(S).who} yet.`);
  if (P.track) P.track = P.track === 'area' ? 'point' : 'area'; else podTrack(S, P, 'area');
}
export function gpsTdc(sim, what) {
  const S = sim.S, P = S.gps.pod;
  if (S.gps.mav && mavTdc(sim, what)) return;
  if (!P) return no(sim, 'Nothing in this drill wants the TDC.');
  if (S.gps.dsg) return no(sim, what === 'slew' ? `The ${plan(S).who} is designated: leave it there.` : 'It is designated already.');
  if (!podUp(S) || !P.own) return no(sim, 'The TDC is not on the FLIR page: FLIR switch ON, then Sensor Control Switch RIGHT.');
  if (P.look !== 'snow') return no(sim, 'The pod is not in snowplow: press Undesignate twice.');
  if (what === 'slew') { if (P.track) return no(sim, 'In a track it cannot be slewed. Undesignate, once, lets go of it.'); if (!P.aimed) P.go = true; return; }
  if (!P.aimed) return no(sim, `The reticle is not on the ${plan(S).who} yet: slew it there with the TDC.`);
  S.gps.dsg = 'flir'; S.strike.mark = { ...placeOf(S, 'truck'), id: 'truck' };
}

/* ---------------- letting go ---------------- */
/* a laser bomb goes as in AUTO: the computer lets it go while the button is held */
function lgbWrong(S) {
  const g = S.gps, who = plan(S).who;
  const why = refuse(S, [[!sent(S), burnt(S) ? 'It burns already.' : 'It is on its way already.'], [onLine(S), 'No generator is on the line.'], [ok(S, 'arm'), 'MASTER ARM is at SAFE.'], [ok(S, 'ag'), 'Not in A/G: press the A/G master mode button.'],
    [g.sel, 'No bomb is chosen: the button over 82LG on STORES.'], [ok(S, 'mode'), 'MODE is not AUTO.'], [ok(S, 'efuz'), 'EFUZ is not at INST.'], [podUp(S), 'The targeting pod is not on: FLIR switch to ON, on the right console.'],
    [ok(S, 'ltdr'), 'The laser is not armed: LTD/R switch to ARM, on the right console.'], [g.dsg === 'flir', `Nothing is designated: the pod on the ${who}, then TDC DEPRESS.`],
    [g.ltdc, 'The pod\u2019s laser code, LTDC, is not entered: UFC on the FLIR page.'], [ok(S, 'code'), 'The bomb has no laser code: CODE on STORES.'], [stock(S).length > 0, 'None is left. The trainer hangs new ones on.']]);
  if (why) return why;
  if (g.leg !== 'in') return 'This pass is over: another one comes.';
  if (!cued(S)) return `Too early: ${Math.ceil(toGo(S))} s to the release. Hold it when the release cue comes.`;
  return Math.abs(aside(S)) < 3 ? '' : 'The velocity vector is off the steering line: bring it back on to the ASL.';
}
function wrong(S) {
  if (plan(S).mav) return mavWrong(S);
  if (lgb(S)) return lgbWrong(S);
  const g = S.gps, Q = plan(S), id = aimed(S), it = Q.bomb;
  const why = refuse(S, [[!sent(S), burnt(S) ? 'It burns already.' : 'It is on its way already.'], [onLine(S), 'No generator is on the line.'], [ok(S, 'arm'), 'MASTER ARM is at SAFE.'], [ok(S, 'ag'), 'Not in A/G: press the A/G master mode button.'],
    [g.sel, `No weapon is chosen: the button over ${it} on STORES.`], [ok(S, 'mode'), `MODE is not ${Q.want.mode}.`], [ok(S, 'efuz'), 'EFUZ is not at INST.'], [ok(S, 'rel'), 'The release type is not MAN.'], [ok(S, 'qty'), 'QTY: the stations are not the ones of this drill.'],
    [ok(S, 'pp'), `The wrong point is chosen: ${g.mode}1 on the MSN page.`], [!('ht' in Q.want) || ok(S, 'ht'), 'HT is not entered: TOO UFC on the MSN page.'], [!!id, 'Nothing is designated: it has no place to go to.'],
    [!id || !dealt(S, id), 'One is on its way there already: designate the next waypoint.'], [stock(S).length > 0, 'None is left. The trainer hangs new ones on.']]);
  if (why) return why;
  if (g.leg !== 'in') return 'This pass is over: another one comes.';
  if (away(S) > Q.reach[2]) return `Too early: ${tmr(S)} s to go until IN RNG.`;
  if (!mayGo(S)) return 'IN RNG, but not IN ZONE yet: wait for it.';
  return lined(S) || Math.abs(aside(S)) < 20 ? '' : 'The nose is too far beside the target: steer on to it.';
}
export function gpsRelease(sim) {
  const S = sim.S, why = wrong(S); if (why) { sim.set('wpnRel', 'out'); return no(sim, why); }
  S.gps.held = true; S.gps.t = .5; return true;
}
function goes(sim) {
  const S = sim.S, g = S.gps, Q = plan(S), id = aimed(S), R = Q.reach;
  if (Q.mav) { drop(S, { kind: Q.kind, aim: 'truck', side: g.sta < 5 ? -1 : 1, ...(g.mav.code ? { code: +g.mav.code } : {}) }); g.fired = true; return spend(sim); }
  drop(S, { kind: Q.kind, aim: id, side: g.sta < 5 ? -1 : 1, zone: { min: R[0] * .8, max: R[2] * 1.05 }, ...(jsow(S) ? { own: { open: g.ht } } : {}) });
  spend(sim);
}
function spend(sim) {
  const S = sim.S, g = S.gps, Q = plan(S);
  S.w.load[g.sta][1]--; g.gone = 0;
  sim.emit(`${Q.mav ? 'Maverick' : jsow(S) ? 'JSOW' : 'Bomb'} gone from station ${g.sta}.`, 'good');
  const l = stock(S), i = Q.steps.indexOf(g.sta); if (!S.w.load[g.sta][1] && l.length) g.sta = l.find(n => Q.steps.indexOf(n) > i) || l[0];
}

/* ---------------- a moment of it ---------------- */
function begin(S) {
  const s = plan(S).start, a = S.air, h = s.hdg * RAD, o = find(S, S.strike.at);
  S.strike.me = { n: o.n - Math.cos(h) * s.nm * FT, e: o.e - Math.sin(h) * s.nm * FT };
  Object.assign(a, { alt: S.strike.floor + s.up, ias: s.ias, hdg: s.hdg + s.aside, pitch: 2, bank: 0, vs: 0, g: 1, aoa: 2 }); figures(a);
  Object.assign(S.gps, { leg: 'in', held: false, ready: 0, fired: false, lased: false });
  if (S.gps.mav) mavAgain(S);
}
function again(S, why) { S.strike.says.push([why + ' You are flown round for another run.', 'warn']); if (!stock(S).length) S.w.load = hang(plan(S).load); S.gps.sta = (S.gps.mav || plan(S).want.qty.includes(S.gps.sta)) && S.w.load[S.gps.sta][1] ? S.gps.sta : stock(S)[0] || plan(S).steps[0]; begin(S); S.fight.stick.idle = LET_GO; }
/* The world never stands still. It slows while something is still to be pressed, the more the nearer he is, and hurries while there is only the way to go */
function pace(S) {
  const g = S.gps, Q = plan(S), far = away(S, goals(S)[Math.min(stage(S), goals(S).length - 1)]), some = busy(S) ? .5 : .02;
  if (Q.mav) return mavPace(S, turns(S));
  if (lgb(S) && busy(S)) return laserNeed(S) ? .5 : flies(S) > LASE + 2 ? 4 : 1.5;
  if (lgb(S) && !sent(S) && set(S)) { const t = toGo(S); return g.held ? t > 3 ? 2 : 1 : !lined(S) ? 1 : t > 25 ? 5 : t > 18 ? 2 : t > CUE ? 1 : .05; }
  if (sent(S)) { const t = flies(S); return !busy(S) ? 1 : g.gone < 4 ? 1 : t > 4 ? Q.fast : 1; }
  if (g.held) return 1;
  if (!set(S)) return clamp((far - Q.reach[2] - 1.5) / 5, some, 1);
  if (!lined(S)) return 1;
  if (far > Q.reach[2]) { const t = tmr(S); return t > 12 ? 6 : t > 5 ? 2.5 : 1; }
  return mayGo(S) ? Math.max(some, .1) : 2.5;
}
function fly(S, dt, real) {
  const a = S.air, g = S.gps, K = S.strike, w = dt * K.pace, h = Math.max(w, real * .5), st = S.fight.stick, falls = lasing(S) && busy(S), over = sent(S) && g.gone > 5 && !falls;
  const near = goals(S)[Math.min(stage(S), goals(S).length - 1)], az = range(S, near).az;
  S.fight.chase = g.leg === 'in' && !sent(S) && turns(S);
  if (over) g.leg = 'away';
  /* until everything is right he stays as far beside the nose as he was: there is something left to steer */
  /* with a laser bomb falling it turns a little, never away: the pod has to keep him */
  const to = g.leg === 'away' ? off180(plan(S).start.hdg + 70 - a.hdg) : falls ? off180(plan(S).start.hdg + 25 - a.hdg) : st.idle < LET_GO && S.fight.chase ? st.x * 9 : g.ready > 3 || busy(S) ? az : az + plan(S).start.aside;
  const turn = clamp(to, -5 * Math.min(h, real * 1.5), 5 * Math.min(h, real * 1.5));
  a.hdg += turn; a.bank = clamp(turn / Math.max(real, 1e-3) * 5, -35, 35); a.vs = 0; a.pitch = a.aoa = 2; figures(a); a.flown = true;
}
function look(S, real) {
  const g = S.gps, P = g.pod; if (!P) return;
  P.t = S.sw.flirSw !== 'off' && onLine(S) ? P.t + real : 0;
  if (S.ddiPage.r !== 'flir' || !podUp(S)) P.own = P.go = false;
  if (!P.t && P.look !== 'stow') { rest(P); P.look = 'stow'; }                              // without power it stows itself. What was designated stays so
  /* what is designated stays designated: powered again, the pod goes back to it */
  if (lasing(S) && g.dsg && P.look === 'stow' && podUp(S)) { P.look = 'snow'; P.aimed = true; P.track = 'point'; slave(S, P, 'truck'); }
  P.on = podUp(S) && P.look !== 'stow';
  if (lasing(S)) { P.laser = P.on && busy(S) && S.sw.ltdr === 'arm' && (!lgb(S) || tti(S) <= LASE); if (P.laser) g.lased = true; else S.strike.laser.on = false; }
  if (!P.on) return;
  let hand = null;
  P.rate = 1.5 / podFov(P);                                                                // as fast zoomed in as not: nobody waits for it
  if (P.go) { hand = slewTo(S, P, 'truck'); if (!hand) { P.go = false; P.aimed = true; slave(S, P, 'truck'); } }
  else if (!P.aimed) { P.at = P.id = null; P.az = 0; P.el = P.look === 'vv' ? pathOf(S) - S.air.pitch : -8; }
  podTick(S, P, real, { ...(hand || {}), real });
}
/* what goes on without a flight as well: the alignment, lists that are left, the second press that did not come */
export function gpsTick(S, real) {
  const g = S.gps; if (!(real > 0)) return;
  if (g.sel || g.al) g.al += real * (g.al < ALIGNED ? 15 : 1);
  if (g.menu && !open(S)) g.menu = '';
  /* the UFC lets go when the page it types for is left */
  if (!(g.u.for === 'mcode' ? at(S) === 'mav' : g.u.for === 'code' ? at(S) === 'stores' : g.u.for === 'ltdc' ? S.ddiPage.r === 'flir' : at(S) === 'msn')) g.u = fresh();
  g.und = Math.max(0, g.und - real);
}
export function gpsFrame(sim, clock, real) {
  const dt = real > 0 ? Math.min(clock, real) : clock, S = sim.S, g = S.gps, K = S.strike;
  gpsTick(S, real);
  if (real > 0) { g.ready = turns(S) ? g.ready + real : 0; g.gone += real; K.pace += (pace(S) - K.pace) * Math.min(1, 8 * real); fly(S, dt, real); }
  /* the one that arrives next is the one that is looked at, and that a hit is measured by */
  if (jsow(S) && busy(S)) K.at = K.falling.filter(f => f.over === null).sort((a, b) => a.T - a.t - b.T + b.t)[0].to;
  if (lgb(S) && real > 0 && dt > 0 && g.held && S.sw.wpnRel === 'in' && !lgbWrong(S)) {
    const q = release(S, dt, true, { kind: plan(S).kind, aim: past(S), code: +g.code });
    if (q && q.went) { Object.assign(g, { code: '', fired: true, spent: true, held: false }); spend(sim); sim.set('wpnRel', 'out'); }
  }
  groundTick(S, dt, real);
  if (real > 0) {
    look(S, real);
    if (g.mav) mavTick(sim, real);
    /* the LTD/R switch goes back to SAFE by itself once he is destroyed: page 438 */
    if (lasing(S) && g.lased && !busy(S) && burnt(S) && S.sw.ltdr === 'arm') { g.lased = false; sim.set('ltdr', 'safe'); }
    if (g.held && S.sw.wpnRel === 'in') {
      const why = wrong(S);
      if (why) { g.held = false; sim.set('wpnRel', 'out'); if (!sent(S)) no(sim, why); }
      else if (!lgb(S) && (g.t -= real) <= 0) { g.t = .8; goes(sim); if (jsow(S) || g.mav || sent(S)) { g.held = false; sim.set('wpnRel', 'out'); } }
    } else g.held = false;
    if ((lgb(S) || g.mav) && g.fired && !busy(S) && !burnt(S)) again(S, 'Something still stands.');
    else if (lgb(S) && g.leg === 'in' && !sent(S) && set(S) && toGo(S) < -2) again(S, 'Too late for this pass: it was not let go.');
    else if (g.leg === 'in' && !sent(S) && away(S, goals(S)[stage(S)]) < plan(S).reach[0]) again(S, 'Too close now: this pass is over.');
    else if (!sent(S) && !busy(S) && g.leg === 'away') again(S, 'Something still stands.');
    g.dry = !sent(S) && !busy(S) && !stock(S).length && g.qty.length ? g.dry + real : 0;
    if (g.dry > 2) { g.dry = 0; S.w.load = hang(plan(S).load); g.sta = stock(S)[0] || g.sta; sim.emit('Those were the last. The trainer hangs new ones on.', 'info'); }
  }
  fightTick(S, dt, real); tell(sim);
}

/* ---------------- what the steps say while there is nothing to press ---------------- */
export const podWaits = S => S.gps.dsg || !S.gps.pod || S.sw.flirSw !== 'on' ? '' : !warm(S) ? `The pod warms up: ${Math.ceil(WARM - S.gps.pod.t)} s here.` : S.gps.pod.go ? `The reticle is going to the ${plan(S).who}.` : '';
export function awaits(S, what) {
  if (burnt(S)) return '';
  if (plan(S).mav) return mavAwaits(S, what);
  if (lgb(S) && sent(S)) { const t = flies(S); return laserNeed(S) ? '' : what === 'laser' && t > LASE ? `The laser fires in ${Math.ceil(t - LASE)} s.` : what === 'hit' || what === 'away' ? `On the way: ${t} s.` : ''; }
  if (sent(S)) return what === 'hit' ? `On the way: ${flies(S)} s.` : '';
  if (owes(S)) return '';
  if (podWaits(S)) return podWaits(S);
  if (!lined(S)) return what === 'steer' && S.fight.stick.idle < LET_GO ? '' : 'Turning on to the target.';
  if (what === 'steer') return '';
  if (lgb(S)) { const t = Math.ceil(toGo(S)); return what === 'cue' ? cued(S) ? '' : `${t} s to release.` : S.gps.held ? 'Held: it goes at 0 REL. In DCS your thumb stays on the button.' : cued(S) ? '' : `${t} s to release: wait for the cue.`; }
  if (away(S) > plan(S).reach[2]) return what === 'tmr' ? '' : `${tmr(S)} s until IN RNG.`;
  if (what === 'rng' || what === 'tmr' || mayGo(S)) return !S.gps.held ? '' : S.gps.qty.length > 1 ? 'Held: they go one after the other.' : 'Held.';
  return 'IN RNG. Wait for IN ZONE.';
}
/* room for the picture from outside: shortly before the last of them arrives, and after that */
export const gpsSeen = S => !loads(S) && sent(S) && S.gps.gone > 5 && (!busy(S) || flies(S) < 8);
export const seenFrom = S => (S.gps && plan(S).seen) || [700, 240];

/* ---------------- the HUD's marks, and the displays ---------------- */
const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const cue = S => !aimed(S) || lgb(S) ? '' : inZone(S) ? 'IN ZONE' : inRng(S) ? 'IN RNG' : away(S) < plan(S).reach[0] ? '' : Math.min(99, tmr(S)) + ' TMR';
export function gpsMarks(S) {
  if (S.sw.masterModeAG !== 'ag' || !S.strike) return null;
  const g = S.gps, v = bombMarks(S, 'mk82', null).fpm, d = { mode: '', fpm: [r2(v.x), r2(v.y)], pull: pullCue(S, v) }, id = aimed(S);
  if (S.sw.ltdr === 'arm' && lgb(S)) d.laser = S.strike.laser.on ? 'LTD/R' : 'L ARM';
  if (lgb(S) && g.spent && !g.code && g.sel) d.code = 1 + Math.floor(S.t * 2) % 2;      // it flashes
  if (plan(S).mav) { if (S.sw.ltdr === 'arm' && lasing(S)) d.laser = S.strike.laser.on ? 'LTD/R' : 'L ARM'; if (id) Object.assign(d, marked(S, v, id)); mavMarks(S, d, id); return d; }
  if (!g.sel) return d;
  const rows = lgb(S) ? [[3.05, g.mode]] : [[3.05, g.rel === 'MAN' ? 'MAN' : g.rel === 'FD' ? 'FD' : 'AUTO'], [3.7, `${plan(S).bomb} ${g.mode}`.replace('JSA ', 'JSA  ')]];
  if (lgb(S)) {
    const B = g.mode === 'AUTO' && id && bombMarks(S, plan(S).kind, S.strike.mark, { floor: 11, from: CUE }), P = p => [r2(p.x), r2(p.y)], n = count(S);
    if (n) rows.push([3.7, n]);
    if (B && B.steer && B.steer.top && B.steer.foot) { d.asl = [P(B.steer.top), P(B.steer.foot)]; if (!sent(S) && cued(S) && toGo(S) > -1) d.cue = [r2(B.steer.mid.x), r2(B.fpm.y + B.cue * 9)]; }
  }
  if (id) {
    const t = tmr(S), r = range(S, id);
    if (!sent(S) && !lgb(S)) rows.push([1.6, inZone(S) || inRng(S) ? cue(S) : cue(S) && `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} TMR`]);
    rows.push([5.9, (r.x / FT).toFixed(1) + ' TGT']);
    if (g.dsg === 'flir') rows.push([2.4, 'FLIR']);
    Object.assign(d, marked(S, v, id));
  }
  d.rows = rows.filter(r => r[1]); return d;
}
/* the diamond on what is designated, the steering cue, and the line to it when the glass ends before it */
function marked(S, v, id) {
  const q = onGlass(S, id), r = range(S, id), x = q ? clamp(q.x, -7.5, 7.5) : Math.sign(r.az) * 7.5, y = q ? clamp(q.y, -11, 3.5) : -11, off = !q || q.x !== x || q.y !== y;
  const d = { dia: [r2(x), r2(y)], steer: r2(clamp(r.az, -16, 16)) };
  if (off && q) { const u = q.x - v.x, w = q.y - v.y, l = Math.hypot(u, w); d.loc = [r2(u / l), r2(w / l), Math.round(Math.hypot(q.x, q.y))]; }
  return d;
}
/* the line of the HUD and of the pod page under the weapon: seconds to the release, to the laser, and to the hit */
function count(S) {
  if (!lgb(S) || !S.strike.mark || S.gps.mode !== 'AUTO') return '';
  if (busy(S)) { const t = tti(S); return S.sw.ltdr === 'arm' && t > LASE ? `${Math.ceil(t - LASE)} LASER` : `${Math.ceil(t)} TTI`; }
  return sent(S) || toGo(S) < -1 ? '' : `${Math.min(99, Math.max(0, Math.ceil(toGo(S))))} REL`;
}
/* degrees, minutes and seconds of a place: the first target of page 396 is the middle of the country */
const LAT = 30 * 3600 + 17 * 60 + 15.33, LON = 56 * 3600 + 57 * 60 + 49.29;
const dms = (c, v, n) => { const q = Math.round(v * 100), s = (q % 6000) / 100; return `${c} ${String(Math.floor(q / 360000)).padStart(n, '0')}\u00b0 ${String(Math.floor(q / 6000) % 60).padStart(2, '0')}' ${s.toFixed(2).padStart(5, '0')}"`; };
const lat = p => LAT + p.n / 101.34, lon = p => LON + p.e / 87.6;
const typedAs = (a, n) => { const m = /^(.)(\d\d)(\d\d)(\d\d)(\d\d)?$/.exec(a); return m ? `${m[1]} ${m[2]}\u00b0 ${m[3]}' ${m[4]}.${m[5] || '00'}"` : ''; };
function place(S) {
  const g = S.gps;
  if (g.mode === 'PP') {
    if (g.pp !== 1 || jsow(S)) return null;
    const own = loads(S) && g.sta === 2, [a, b, c, d] = POINTS[g.sta], l = own ? [g.tgt.lat, g.tgt.lon, g.tgt.elev] : [a + b, c + d, ELEV + ' FT'];
    return { rows: [typedAs(l[0]), typedAs(l[1]), l[2] && `ELEV ${l[2]} WGS`], whole: !own || entered(S) ? 1 : 0 };
  }
  const id = aimed(S), p = id && placeOf(S, id);
  return p ? { rows: [dms('N', lat(p), 2), dms('E', lon(p), 2), `ELEV ${Math.round(S.strike.floor * .3048)} MTR WGS`], whole: 1 } : null;
}
export function gpsData(S) {
  const g = S.gps, Q = plan(S);
  if (Q.mav) return { bomb: Q.bomb, name: '', sel: g.sel ? 1 : 0, sta: g.sta, qty: [], menu: '', pod: g.pod ? 1 : 0, mav: mavData(S) };
  const t = g.al, hot = S.sw.hudArm === 'arm' && S.sw.masterModeAG === 'ag' && g.sel && aligned(S), left = Math.max(0, 599 - Math.floor(t)), id = aimed(S), fl = S.strike ? flies(S) : 0;
  return { bomb: Q.bomb, other: jsow(S) ? 'JSC' : '', name: jsow(S) ? 'JSOW' : 'JDAM', sel: g.sel ? 1 : 0, mode: g.mode, efuz: g.efuz, rel: g.rel, qty: [...g.qty], n: g.qty.length, sta: g.sta, menu: open(S), rdy: hot && (!lgb(S) || g.code) ? 1 : 0, ...(lgb(S) ? { laser: 1, code: g.code } : {}), pod: g.pod ? 1 : 0, step: g.qty.length > 1 ? 1 : 0,
    qual: t < 63 ? '10 UNST' : t < 107 ? '06 MARG' : t < 140 ? '03 GOOD' : '01 GOOD', timing: aligned(S) ? '' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, on: `${Math.floor(t / 3600)}:${clock(Math.floor(t) % 3600)}`,
    cue: S.strike && sent(S) ? '' : cue(S) || (g.sel ? '99 TMR' : ''), tof: id && !sent(S) && inZone(S) ? clock(Math.round(flightTime(S, Q.kind, id))) : '', flt: fl ? clock(fl) : '',
    pp: g.pp, at: place(S), box: g.u.box ? 1 : 0, ht: jsow(S) ? g.ht : null, edits: loads(S) || jsow(S) ? 1 : 0 };
}
export const gpsWords = (S, n) => {
  const d = gpsData(S); if (!d.sel) return `${d.bomb} not chosen`;
  if (d.mav) return n === 'stores' ? mavWords(S) : `${d.bomb} chosen`;
  if (d.laser) return [`${d.bomb} chosen`, `MODE ${d.mode}`, `EFUZ ${d.efuz}`, `CODE ${d.code || 'XXXX'}`, d.rdy && 'RDY', d.menu && `choosing ${d.menu.toUpperCase()}`].filter(Boolean).join(', ');
  const many = [`${d.bomb} chosen`, `MODE ${d.mode}`, `EFUZ ${d.efuz}`, d.menu && `choosing ${d.menu.toUpperCase()}`];
  return (n === 'stores' ? [...many, `ALN QUAL ${d.qual}`, d.timing && `TIMING ${d.timing}`, d.rdy && 'RDY', d.cue]
    : n === 'jdam' ? [`STA ${d.sta}`, d.mode + d.pp, `RELEASE ${d.rel}`, `QTY ${d.n}`, `ALN QUAL ${d.qual}`, d.cue, d.tof && `TOF ${d.tof}`, d.flt && `FLT ${d.flt}`, d.menu && `choosing ${d.menu === 'rel' ? 'REL TYPE' : 'QTY'}`]
      : [`MISSION ${d.mode}${d.pp}`, `STA ${d.sta}`, d.at && d.at.whole ? d.at.rows.join(' ') : 'no coordinates', d.ht && `HT ${d.ht} FT`, d.box && 'UFC boxed']).filter(Boolean).join(', ');
};

/* the HSI: the waypoint or the target, and round that the launch zone, in miles from you */
export function gpsHsi(S) {
  const g = S.gps, Q = plan(S), id = aimed(S), s = Q.start, h = (s.hdg + 180) * RAD, base = { n: Math.cos(h) * (s.nm + 15) * FT, e: Math.sin(h) * (s.nm + 15) * FT, u: S.strike.floor };
  const to = range(S, g.dsg ? id || base : g.wp ? goals(S)[g.wp - 1] : base), t = id && range(S, id), zone = !!id && inZone(S);
  return { wp: String(g.wp), wpt: Math.round(to.brg), brg: String(Math.round(to.brg) % 360).padStart(3, '0') + '\u00b0', rng: (to.x / FT).toFixed(1), scl: Q.scale, dsg: g.dsg ? 1 : 0,
    lar: id && !lgb(S) && !Q.mav ? { at: [Math.round(t.az * 2) / 2, r2(t.x / FT)], rings: zone ? null : [Q.reach[2], Q.reach[0]], wedge: jsow(S) ? null : [Q.reach[0] + .4, Q.reach[1] + .9] } : null };
}

/* the page of the pod. The numbers of its video are podData() of kit/sensors.js */
export function gpsFlir(S) {
  const g = S.gps, P = g.pod, up = podUp(S), L = P.on ? podLook(S, P) : null, id = g.dsg === 'flir' ? 'truck' : '', to = L && L.to;
  const side = L ? Math.round(L.az) : -180, min = (v, c, n) => { const q = Math.round(v / 60 * 100); return `${c}${String(Math.floor(q / 6000)).padStart(n, '0')}\u00b0${((q % 6000) / 100).toFixed(2).padStart(5, '0')}'`; };
  const laser = lasing(S) ? { code: String(P.code), trig: 1, laser: S.sw.ltdr === 'arm' ? S.strike.laser.on ? 'LTD/R' : 'L ARM' : '', count: count(S), box: g.u.box && g.u.for === 'ltdc' ? 1 : 0 } : {};
  return { ...laser, state: up ? 'OPR' : warm(S) ? 'STBY' : 'RDY', cold: warm(S) ? 0 : 1, track: up ? { area: 'ATRK', point: 'PTRK' }[P.track] || '' : '', nar: P.f, z: P.zoom - 1, ccd: P.mode === 'ccd' ? 1 : 0, vv: P.look === 'vv' ? 1 : 0, own: P.own ? 1 : 0, dsg: id ? 1 : 0, look: P.on ? 1 : 0,
    side: `${side}\u00b0 ${side > 0 ? 'R' : 'L'}`.replace('-', side === -180 ? '-' : ''), az: L ? Math.round(L.az) : 180, el: L ? `${Math.round(L.el)}\u00b0` : '', tgt: id ? (range(S, id).x / FT).toFixed(1) + ' TGT' : '',
    at: to ? [min(lat(to), 'N ', 2), min(lon(to), 'E', 3), String(Math.round(S.strike.floor))] : null, ias: Math.round(S.air.ias), mach: 'M ' + S.air.mach.toFixed(2), alt: Math.round(S.air.alt / 10) * 10 };
}
export const flirWords = S => { const d = gpsFlir(S); return [d.state === 'RDY' ? 'not timed out' : d.state, d.look ? '' : 'stowed', d.vv ? 'VVSLV' : '', d.nar ? 'NAR' : 'WIDE', `Z${d.z}`, d.track, d.own ? 'TDC here' : '', d.tgt, d.laser, d.count, S.gps.pod.on && S.gps.pod.aimed ? find(S, 'truck').gone !== null ? `the ${plan(S).who} burns` : `on the ${plan(S).who}` : ''].filter(Boolean).join(', '); };
