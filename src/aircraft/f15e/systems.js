/* ============================================================
   F-15E STRIKE EAGLE · SYSTEMS
   What each switch does. There is no battery switch: a pulled handle lets stored
   pressure spin up a small turbine, the jet fuel starter. A finger lift clutches one
   engine to it, the throttle gives that engine fuel, and the first generator wakes the
   rest of the jet. Figures, and what is lit when, are from Chuck's F-15E guide, parts
   3 to 6, 8, 10 and 11: its pictures on pages 146, 155, 156, 162, 168 and 177 to 180
   show the cockpit at every stage.
   ============================================================ */
import { makeSystems } from '../kit/systems.js';
import { clamp } from '../../core/sim.js';

const toward = (v, to, by) => v + clamp(to - v, -by, by);
const on = (S, id) => S.sw[id] === 'on';
const SIDES = ['L', 'R'], NAME = { L: 'Left', R: 'Right' };
const two = n => String(Math.floor(n)).padStart(2, '0');
const mmss = s => two(s / 60) + ':' + two(s % 60);
const r1 = v => Math.round(v * 10) / 10;
const onWheels = S => S.air.ias < 60 && S.air.alt <= S.air.ground + 5;

/* ---------------- numbers that several pictures share ----------------
   one place for each, so that no two of them can disagree. The position and its error, the
   worksheet and the frequencies are those of the guide's own start */
export const PLACE = { lat: 'N37\u00b000.341', lon: 'E 35\u00b026.383', wasLat: 'N37\u00b000.522', wasLon: 'E 35\u00b026.415', mv: 'E4 46\'' };
export const FREQ = { r1: 'U243.000', r2: 'U133.000', ch1: '1', ch2: 'GV' };
export const STEER = { base: { name: 'B', brg: 179, nm: 0 }, wp: { name: '1A', brg: 48, nm: 38.1 } };
export const BULL = '346-121', CHAFF = 120, FLARES = 60, LAW = 250, ROUNDS = '510', BINGO = 3000;
export const CODE = { start: '1688', gbu: '1655' };
const BANDIT = '22-1';                                                       // how high the target flies, in thousands of feet: the radar page and the HUD both say it
/* lb in each group of tanks, full: tank 1, each wing, the left and right feed tank, each conformal tank */
const TANKS = { t1: 3800, wing: 3250, feedL: 1200, feedR: 1500, conf: 4700 };
const INTERNAL = TANKS.t1 + 2 * TANKS.wing + TANKS.feedL + TANKS.feedR;

/* ---------------- where the current comes from ----------------
   The starter feeds the vital things, a main generator everything. */
export const jfsReady = S => S.jfs.run && S.jfs.rpm > 99 && !S.crank;
const ess = S => S.power || S.jfs.run && S.jfs.rpm > 99;
const turning = S => Math.max(S.eng.L.n2, S.eng.R.n2);
export const lampTest = S => S.power && on(S, 'ltTest');
export const wLampTest = S => S.power && on(S, 'wLtTest');
const fire = S => ess(S) && S.sw.fireTest === 'test';
export const hudOn = S => S.power && S.sw.hudPwr !== 'off';
export const ufcOn = S => S.power && S.sw.ufcPwr !== 'min';
export const wUfcOn = S => S.power && S.sw.wUfcPwr !== 'min';

/* ---------------- what the dials read ---------------- */
/* The engine monitor wakes at 15 %. On the starter's power it only has RPM and TEMP, as in the guide's picture on page 155 */
export function engPicture(S) {
  if (!S.power && turning(S) < 15) return { on: 0 };
  const d = { on: S.power ? 2 : 1 };
  for (const k of SIDES) { const e = S.eng[k];
    Object.assign(d, { ['rpm' + k]: Math.round(e.n2), ['temp' + k]: Math.max(200, Math.round(e.egt / 10) * 10), ['ff' + k]: Math.round(e.ff / 100) * 100, ['noz' + k]: Math.round(nozzle(S, k)), ['oil' + k]: !e.lit && e.n2 < 27 ? 0 : Math.round(e.oil) }); }
  return d;
}
/* % open: wide with the engine still, nearly so at idle, shut at full dry power, open again in burner */
export const nozzle = (S, k) => { const e = S.eng[k]; return !e.lit ? 100 : e.ab ? 70 : clamp(80 - (e.n2 - 72) * 4.1, 4, 80); };
export const engSays = S => { const d = engPicture(S);
  return !d.on ? 'dark' : `RPM ${d.rpmL} / ${d.rpmR} %, TEMP ${d.tempL} / ${d.tempR}` + (d.on > 1 ? `, FF ${d.ffL} / ${d.ffR}, NOZ ${d.nozL} / ${d.nozR} %, OIL ${d.oilL} / ${d.oilR} psi` : ''); };
export const psi = (S, v) => S.power ? v : 0;                              // S.util, S.hyd.pc1, S.hyd.pc2
/* units. The needle lies at 0 without power and at 10 on the ground with it, as in the pictures on pages 146 and 178 */
export const aoa = S => !S.power ? 0 : S.air.alt <= S.air.ground + 5 ? Math.max(10, S.air.aoa) : S.air.aoa;
export const saiOn = S => S.power && S.sw.stbyAdi === 'uncaged', wSaiOn = S => S.power && S.sw.wStbyAdi === 'uncaged';
export const baro = S => S.sw.stbyAlt === 'set' ? '2992' : '2985';
export const cabinAlt = S => Math.min(Math.max(0, S.air.alt), 8000) + Math.max(0, S.air.alt - 23000) * .4;
export const radAlt = S => Math.max(0, S.air.alt - S.air.ground), radAltOn = S => S.power && on(S, 'rdrAlt');
export const breath = (S, rear) => on(S, rear ? 'wOxySupply' : 'oxySupply') ? Math.floor(S.t / 2.5) % 2 : 0;      // the FLOW blinker: 1 white, 0 black
export const oxyPsi = (S, rear) => S.sw[rear ? 'wOxySupply' : 'oxySupply'] === 'off' ? 0 : 60;
/* what the fuel gauge says: the pointer, the total and the two counters, which belong to the knob. Without power 0 and an OFF flag */
export function fuelPicture(S) {
  if (!S.power) return { on: 0, int: 0, total: 0, left: 0, right: 0 };
  const sel = S.sw.fuelSel, int = S.fuel - S.cft, feed = Math.min(1, int / (TANKS.feedL + TANKS.feedR)), rest = Math.max(0, int - TANKS.feedL - TANKS.feedR) / (INTERNAL - TANKS.feedL - TANKS.feedR);
  const [l, r] = { bit: [600, 600], feed: [TANKS.feedL * feed, TANKS.feedR * feed], intlwng: [TANKS.wing * rest, TANKS.wing * rest], tank1: [TANKS.t1 * rest, 0], conf: [S.cft / 2, S.cft / 2] }[sel] || [0, 0];
  const h = v => Math.round(v / 100) * 100, bit = sel === 'bit';
  return { on: 1, int: bit ? 6000 : h(int), total: bit ? 6000 : h(S.fuel), left: h(l), right: h(r) };
}
export const fuelSays = S => { const d = fuelPicture(S); return !d.on ? 'OFF flag' : `${d.int} lb internal, ${d.total} lb in all, LEFT ${d.left}, RIGHT ${d.right}`; };

/* ---------------- the starter ---------------- what has to be put right before it runs, or before this engine turns */
export const jfsNeeds = S => S.jfs.run ? '' : on(S, 'jfsSw') ? 'jfsHandle' : 'jfsSw';
export const crankNeeds = (S, k) => S.eng[k].lit || S.crank === k ? '' : !on(S, 'engMaster' + k) ? 'engMaster' + k : jfsNeeds(S) || (jfsReady(S) || S.crank && !S.eng[S.crank].lit ? 'lift' + k : '');           // the other one on the clutch by mistake lets go for this one
export const lightNeeds = (S, k) => S.eng[k].lit ? '' : S.sw['throttle' + k] === 'off' ? S.eng[k].n2 > 20 ? 'throttle' + k : crankNeeds(S, k) : S.crank === k ? '' : crankNeeds(S, k);

/* and before a fire light can come on at all: some current */
export const testNeeds = (S, k) => S.power || ess(S) && (!k || turning(S) >= 15) ? '' : k ? crankNeeds(S, k) : jfsNeeds(S);

/* ---------------- the inertial navigator ---------------- */
const NEED = { gc: 240, store: 40 };                                        // seconds
const quiet = S => S.sw.ins === 'store' ? 10 : 60;                          // NO TAXI for the first minute
export const counting = S => S.tm.align.ok || S.tm.align.t >= quiet(S);
export const insWords = S => {
  const m = S.tm.align, k = S.sw.ins, tag = k === 'store' ? 'SH' : 'GC';
  return !['gc', 'store'].includes(k) ? '' : tag + ' ' + (m.ok ? 'OK' : !counting(S) ? 'NO TAXI' : (15.9 * (m.need - m.t) / (m.need - quiet(S))).toFixed(1));
};
/* Each kind of alignment has its own clock: a turn to the other one by mistake neither finishes this one nor loses it */
function alignment(S, to) {
  const m = S.tm.align, w = S.insWas;
  if (w.as && w.as !== to) { w[w.as] = m.ok ? NEED[w.as] : m.t; m.t = w[to]; m.ok = m.t >= NEED[to]; }
  w.as = to;
}
export const attitude = S => S.sw.ins !== 'off' && counting(S);             // from then on the displays know which way is up
const steer = S => !S.home && S.air.ias > 60 || S.load === 'gbu' ? STEER.wp : STEER.base;
const navBlock = S => { const w = steer(S); return { str: w.name, brg: w.brg, nm: w.nm, ttg: w.nm && S.air.tas > 60 ? '00:' + mmss(w.nm / S.air.tas * 3600) : 'OFF' }; };

/* ---------------- the upfront control ---------------- six lines, left and right. The front and the rear one show the same page */
export function ufcLines(S, rear) {
  if (!(rear ? wUfcOn(S) : ufcOn(S))) return null;
  const pod = { off: 'OFF', stby: 'STBY', on: 'ON' }, star = id => on(S, id) ? '*' : ' ', typed = rear ? S.wTyped : S.typed;
  const top = S.ufc === 'pp' ? [['PP-EGI', 'EGI'], [S.lat ? PLACE.lat : PLACE.wasLat, "20' V"], [S.lon ? PLACE.lon : PLACE.wasLon, "18' H"], ['MV ' + PLACE.mv, 'HUD TITL']]
    : [[`LAW ${LAW}'`, 'STR ' + steer(S).name], ['TCN OFF', 'A/P OFF'], ['IFF OFF', 'AAI/EID'], ['TF ' + pod[S.sw.tfRdr], 'N-F ' + (on(S, 'navFlir') ? 'NORM' : pod[S.sw.navFlir])]];
  return [...top, [' ' + FREQ.r1, FREQ.r2 + ' '], [star('radio1') + FREQ.ch1, FREQ.ch2 + star('radio2'), typed]];
}
export const ufcSays = (S, rear) => { const l = ufcLines(S, rear); return !l ? 'dark' : l.map(p => p.map(w => w.trim()).filter(Boolean).join(' \u00b7 ')).join(' | '); };
/* before the button beside a line does any good: the knob, the digits */
export const typeNeeds = (S, what) => !ufcOn(S) ? 'ufcPwr' : S.ufc !== 'pp' ? 'ins' : what === 'lon' && !S.lat ? S.typed[0] === 'N' ? 'ufcL2' : 'ufcKeypad' : S.typed[0] === { lat: 'N', lon: 'E' }[what] ? '' : 'ufcKeypad';

/* ---------------- the seven displays ----------------
   L, R and C in front, OL, IL, IR, OR in the back: outer and inner, left and right. Twenty buttons round each:
   l1 to l5 and r1 to r5 from the top down, t1 to t5 and b1 to b5 from the left. KEYS lists those that can be pressed here,
   GO where they lead. The lowest one on the right always goes back a page. */
export const PWR = { L: 'mpdLPwr', R: 'mpdRPwr', C: 'mpcdPwr', OL: 'wMpcdLPwr', IL: 'wMpdLPwr', IR: 'wMpdRPwr', OR: 'wMpcdRPwr' };
export const KEYS = { L: 'l2 l3 t1 t2 t3 t4 t5 r1 r2 r3 r4 r5 b1 b3 b5', R: 'l2 r3 r5', C: 'l5 r5', OL: 'l5 r5', IL: 'l1 t2 r2 r4 r5 b5', IR: 'l2 l3 t3 r5 b1 b2 b3', OR: 'l1 r5' };
const GO = {
  menu: { l1: 'adi', l2: 'armt', l3: 'hsi', l5: 'tsd', r1: 'aardr', r3: 'tews', r4: 'tpod' },
  armt: { l2: 'aacmbt', l3: 'agcmbt', b2: 'agload', b3: 'aaload', r5: 'menu' },
  aaload: { b3: 'agload', r5: 'armt' }, agload: { b3: 'aaload', r5: 'armt' },
  aacmbt: { r5: 'armt' }, agcmbt: { l2: 'aacmbt', r5: 'armt' },
};
const ways = (D, page) => Object.entries(GO[page] || { r5: 'menu' }).filter(([k]) => KEYS[D].split(' ').includes(k));
export const lit = (S, D) => S.power && on(S, PWR[D]);
export const page = (S, D) => lit(S, D) ? S.pg[D] : 'dark';
/* what to press next on the way to a page: the power rocker, a button, or nothing once it is there */
export function go(S, D, to) {
  if (!S.power) return '';
  if (!lit(S, D)) return PWR[D];
  if (S.pg[D] === to) return '';
  if (D === 'L' && S.boxed) return 'L_b1';
  const seen = new Set([S.pg[D]]);
  let front = ways(D, S.pg[D]);
  while (front.length) {
    const hit = front.find(([, p]) => p === to);
    if (hit) return `${D}_${hit[0]}`;
    front = front.filter(([, p]) => !seen.has(p) && seen.add(p)).flatMap(([k, p]) => ways(D, p).map(([, q]) => [k, q]));
  }
  return '';
}
/* the display sequence: PROG boxed on the menu page, and the pages in the order they were pressed */
const PAGEWORD = { adi: 'ADI', armt: 'ARMT', hsi: 'HSI', tsd: 'TSD', aardr: 'A/A RDR', agrdr: 'A/G RDR', tews: 'TEWS', tpod: 'TPOD' };
export const SEQUENCE = ['aardr', 'agrdr', 'tpod'], SEQ_KEY = { aardr: 'L_r1', agrdr: 'L_r2', tpod: 'L_r4' };
export const progDone = S => SEQUENCE.every(p => S.prog.includes(p));
export const progNeeds = S => S.boxed ? SEQ_KEY[SEQUENCE.find(p => !S.prog.includes(p))] || '' : go(S, 'L', 'menu') || 'L_b1';

/* ---- the armament pages ---- what the worksheet says hangs where. Bombs have to be entered by hand */
export const STATIONS = ['s2', 'lc', 's5', 'rc', 's8'], STATION_KEY = { s2: 'L_t1', lc: 'L_t2', s5: 'L_t3', rc: 'L_t4', s8: 'L_t5' };
export const TYPES = [
  { l1: 'CBU87', l2: 'CBU89', l3: 'MK20', l4: 'CBU97', r2: 'CBU52', r3: 'CBU58', r4: 'CBU71' },
  { l1: 'MK82SE', l2: 'MK82', l3: 'MK84', l4: 'MC1', l5: 'BDU33', r2: 'BLU107', r3: 'MK82AR', r4: 'MK84AR' },
];
const TYPE_KEY = { MK82AR: 'L_r3', MK84: 'L_l3' };
export const loaded = (S, type, ...st) => st.every(k => S.ag.on[k] === type);
/* the next button on the way to that type boxed, or to that type on those stations */
export function loadNeeds(S, type, ...st) {
  if (st.length && loaded(S, type, ...st)) return '';
  const way = go(S, 'L', 'agload');
  if (way) return way;
  if (S.ag.page !== 1) return 'L_b5';
  if (type && S.ag.type !== type) return TYPE_KEY[type];
  const next = st.find(k => S.ag.on[k] !== type);
  return next ? STATION_KEY[next] : '';
}
/* the weapon program on the A/G combat page. It asks for one thing after another: delivery, sequence, fuzing */
const OPTIONS = [['CDIP', 'AUTO'], ['1/STA', 'STEP', 'RP SGL', 'RP MPL'], ['NOSE', 'TAIL', 'N/T']], PART = ['mode', 'seq', 'fuze'];
export function weaponNeeds(S, n) {                                        // n: 0 the bomb itself, 1 AUTO, 2 1/STA, 3 N/T
  const way = go(S, 'IR', 'agcmbt'), w = S.wp;
  if (way) return way;
  if (!w.sta) return 'IR_t3';
  if (n > 0 && w.mode !== 'AUTO') return ['IR_b2', 'IR_b1', 'IR_b3', 'IR_b1'][w.ask];
  if (n > 1 && w.seq !== '1/STA') return ['IR_b2', 'IR_b1', 'IR_b3', 'IR_b2'][w.ask];
  if (n > 2 && w.fuze !== 'N/T') return ['IR_b2', 'IR_b1', 'IR_b3', 'IR_b3'][w.ask];
  return '';
}
function key(sim, D, k) {
  const S = sim.S, pg = page(S, D), to = (GO[pg] || { r5: 'menu' })[k];
  if (pg === 'dark') return;
  if (pg === 'menu') {
    const what = to || (k === 'r2' ? 'agrdr' : '');
    if (k === 'b1') { if (D === 'L') S.boxed = !S.boxed; else sim.emit('Only the left front display is programmed in this trainer.', 'warn'); return; }
    if (D === 'L' && S.boxed && what) { if (!S.prog.includes(what)) S.prog = [...S.prog, what].slice(-3); return; }
    if (!to) { sim.emit('That page is not drawn in this trainer.', 'warn'); return; }
  }
  if (to) { S.pg[D] = to; return; }
  if (pg === 'agload' && S.load === 'start') {
    const type = TYPES[S.ag.page][k];
    if (k === 'b5') S.ag.page = (S.ag.page + 1) % TYPES.length;
    else if (type) S.ag.type = type;
    else if (k[0] === 't') { if (S.ag.type) S.ag.on[STATIONS[k[1] - 1]] = S.ag.type; else sim.emit('Pick the type of bomb first: press the button beside it.', 'warn'); }
  }
  if (pg === 'agcmbt') {
    const w = S.wp, n = +k[1] - 1;
    if (k === 't3') w.sta = !w.sta;
    else if (k[0] === 'b' && n < 3) { if (w.ask === 3) w.ask = n; else if (OPTIONS[w.ask][n]) { w[PART[w.ask]] = OPTIONS[w.ask][n]; w.ask++; } }
  }
  if (pg === 'tpod') {
    const p = S.pod;
    if (k === 't2') { if (S.wTyped) { p.code = S.wTyped; S.wTyped = ''; } else sim.emit('Type the code on the UFC first.', 'warn'); }
    if (!podLive(S)) return;
    if (k === 'l1') p.cdes = !p.cdes;
    if (k === 'r2') p.exp = !p.exp;
    if (k === 'b5') p.kind = p.kind === 'ATRK' ? 'PTRK' : 'ATRK';
  }
}
const keys = Object.fromEntries(Object.entries(KEYS).flatMap(([D, l]) => l.split(' ').map(k => [`${D}_${k}`, (sim, to) => { if (to === 'in') key(sim, D, k); }])));

/* ---------------- the radar and the missile ---------------- */
export const RANGE = { aero: 24, opt: 18, pi: 16, turn: 9, min: 3 };        // miles: the marks beside the range scale, for the trainer's kind of shot
const CLOSING = 1140;                                                       // knots: he comes at you
export const armed = S => S.power && S.sw.masterArm === 'arm';
export const locked = S => !!S.bogey && S.bogey.lock && !S.tm.hit.ok;
export const mslReady = S => S.mm === 'aa' && armed(S) && S.sw.wpnSel === 'mrm' && S.shots < 2;
const scale = S => S.bogey && S.bogey.rng <= 19 && S.bogey.lock ? 20 : S.bogey && S.bogey.rng <= 38 && S.acq ? 40 : 80;
/* where the steering dot is, in circles off the middle: 1 is on the rim */
export const dot = S => ({ x: clamp((S.bogey ? S.bogey.brg - S.air.hdg : 0) / 9, -2.2, 2.2), y: clamp(.25 - S.air.vs / 9000, -1, 1) });
export const canShoot = S => mslReady(S) && locked(S) && S.bogey.rng <= RANGE.aero && S.bogey.rng >= RANGE.min && Math.hypot(dot(S).x, dot(S).y) < 1;
/* seconds until the missile looks for itself, and from then to the target; before the shot what it would take */
const toActive = nm => nm > 10 ? Math.round((nm - 9.6) * 2.63) : 1;          // from the guide's own HUD: 83 s at 41.2 miles, 4 at 11.1
export const timeTo = S => { const b = S.bogey, a = S.tm.active, h = S.tm.hit;
  return !b ? '' : !S.shots ? b.rng > 10 ? toActive(b.rng) + ' SEC' : 'M ' + Math.round(b.rng) + ' SEC' : !a.ok ? Math.ceil(a.need - a.t) + ' SEC' : h.ok ? '' : 'M ' + Math.ceil(h.need - h.t) + ' SEC'; };
/* what is missing for a lock, in the order it is done. The lock itself is the last thing */
export const lockNeeds = S => locked(S) ? '' : S.sw.radarPwr !== 'on' ? 'radarPwr' : S.mm !== 'aa' ? 'mmAa' : go(S, 'L', 'aardr') || (!S.cmd ? 'castle' : !S.acq ? 'tdcSlew' : 'tdcPress');
export const shotNeeds = S => S.mm !== 'aa' ? 'mmAa' : S.sw.wpnSel !== 'mrm' ? 'wpnSel' : S.sw.masterArm !== 'arm' ? 'masterArm' : lockNeeds(S);
export function radarPicture(S) {
  const b = S.bogey, st = S.sw.radarPwr, live = st === 'on' || st === 'emerg';
  const d = { st: live ? 'on' : st, hdg: hdg3(S), tas: Math.round(S.air.tas), bank: Math.round(S.air.bank), pitch: Math.round(S.air.pitch), cmd: S.cmd ? 1 : 0, range: scale(S), sweep: live ? Math.floor(S.t * 4) % 24 : 12, bull: BULL };
  if (!live || !b || S.tm.hit.ok) return Object.assign(d, { seen: 0, acq: [0, .5], acqAlt: '--' });
  Object.assign(d, { seen: 1, lock: b.lock ? 1 : 0, az: r1((b.brg - S.air.hdg) / 60 * 10) / 10, rng: r1(b.rng), brg: String(b.brg).padStart(3, '0'), acq: S.acq ? null : [-.3, .3], acqAlt: '-4', alt: BANDIT });
  if (b.lock) { const p = dot(S); Object.assign(d, { dot: [r1(p.x), r1(p.y)], shoot: canShoot(S) ? 1 : 0, vc: CLOSING, msl: S.shots ? 1 : 0, time: timeTo(S) }); }
  return d;
}
const hdg3 = S => String(((Math.round(S.air.hdg) % 360) + 360) % 360).padStart(3, '0');

/* ---------------- the targeting pod and the bomb ---------------- */
const PACE = S => Math.max(200, S.air.tas) / 3600, DROP = 4;                 // miles a second, and the miles from the target at which it lets go
export const podState = S => { const p = S.sw.wTgtFlir; return !S.power ? 'dark' : p === 'off' ? 'off' : !S.tm.podWarm.ok ? 'nrdy' : p === 'stby' ? 'stby' : S.tm.unstow.ok ? 'oper' : 'unstow'; };
const podLive = S => ['oper', 'unstow'].includes(podState(S));
export const trel = S => S.tgt ? Math.max(0, (S.tgt.rng - DROP) / PACE(S)) : 0;
export const lasing = S => S.lase && S.sw.wLaser === 'arm' && podLive(S) && S.gear < 1 && S.air.alt < 25000;
/* what is missing for the next step with the pod, as far as `to`: page, code, cmd, plow, slew, track, des. Pilot's work is a call */
export function podNeeds(S, to) {
  const p = S.pod, way = S.sw.wTgtFlir !== 'on' ? 'wTgtFlir' : go(S, 'IL', 'tpod');
  if (way || to === 'page') return way || '';
  const chain = [['code', p.code !== CODE.gbu, S.wTyped ? 'IL_t2' : 'wUfcKeypad'], ['cmd', !p.cmd, 'lhcCoolie'], ['plow', !p.plow, 'lhcPlow'], ['slew', !p.slewed, 'lhcSlew'], ['track', !p.track, 'lhcHalf'], ['des', !p.des, 'lhcFull']];
  for (const [k, missing, id] of chain) { if (missing) return id; if (k === to) return ''; }
  return '';
}
export function podPicture(S) {
  const st = podState(S), p = S.pod, t = S.tgt;
  const d = { st, code: p.code, arm: S.sw.wLaser === 'arm' ? 'ARM' : 'SAFE', north: -Math.round(S.air.hdg) };
  if (st === 'off' || st === 'nrdy' || st === 'stby') return Object.assign(d, { kind: p.kind });
  const slant = t ? Math.hypot(t.rng, radAlt(S) / 6076) : 0, plowed = p.plow, las = lasing(S);
  return Object.assign(d, { opened: S.tm.unstow.ok && S.t - S.podAt < 5 + S.tm.unstow.need ? 1 : 0, cmd: p.cmd ? 1 : 0, cdes: p.cdes ? 1 : 0, exp: p.exp ? 1 : 0, kind: p.kind, track: p.track ? 1 : 0, plow: plowed ? 1 : 0,
    zoom: p.zoom, on: p.slewed ? 1 : 0, az: t && p.slewed ? Math.round(clamp(t.brg - S.air.hdg, -99, 99)) : 0, el: t && p.slewed ? Math.round(Math.atan2(radAlt(S) / 6076, t.rng) * 180 / Math.PI) : 2,
    slr: p.slewed ? slant.toFixed(1) : '15.9', las: las ? Math.round(slant * 607.6) * 10 : 0, blink: las ? Math.floor(S.t * 2) % 2 : 0, alt: Math.round(S.air.alt / 100), bull: '039-95',
    des: p.des ? 1 : 0, says: p.des && S.t - p.desAt < 5 ? 'DESIGNATE' : '', trel: p.des && !S.bomb.match(/away|hit/) ? mmss(Math.ceil(trel(S))) : '', timpct: S.bomb === 'away' ? mmss(Math.ceil(S.fall)) : '', hit: S.bomb === 'hit' && !S.wide ? 1 : 0 });
}
const PODWORD = { off: 'TPOD OFF - STOWED', nrdy: 'TPOD NRDY - STOWED', stby: 'TPOD STBY - STOWED', unstow: 'TPOD ON - UNSTOWING', oper: '' };

/* ---------------- defences ---------------- what the TEWS page shows */
export function tewsPicture(S) {
  const ics = !on(S, 'wIcs') ? '' : !S.tm.ics.ok ? 'BIT' : S.sw.wIcsMode === 'man' ? 'MAN' : 'STB', b = S.bogey;
  return { hdg: +hdg3(S), ics, cmd: S.sw.wCmdMode !== 'off' ? 1 : 0, auto: S.sw.wIcsMode === 'auto' ? 1 : 0, rwr: on(S, 'wRwr') ? 1 : 0, ...navBlock(S),
    list: b && on(S, 'wRwr') && !S.tm.hit.ok ? [{ sym: '29', brg: Math.round(b.brg - S.air.hdg) }] : [] };
}
/* a page and everything on it, as plain values */
export function mpdPicture(S, D) {
  const p = page(S, D), d = { p, D };
  if (p === 'dark') return d;
  if (p === 'menu') return Object.assign(d, { boxed: D === 'L' && S.boxed ? 1 : 0, prog: D === 'L' ? S.prog.map(k => PAGEWORD[k]) : [] });
  if (p === 'agload') return Object.assign(d, S.load === 'gbu' ? { types: {}, sel: '', on: ['FUEL', 'GBU12C', 'GBU12C', 'GBU12C', 'FUEL'], n: [1, 2, 1, 2, 1] } : { types: TYPES[S.ag.page], sel: S.ag.type, on: STATIONS.map(k => S.ag.on[k]), n: [1, 6, 1, 6, 1] });
  if (p === 'aacmbt') return Object.assign(d, { rdy: mslReady(S) ? 1 : 0, sel: S.mm === 'aa' && S.sw.wpnSel === 'mrm' ? 1 : 0, left: 2 - S.shots, aa: S.mm === 'aa' ? 1 : 0, gbu: S.load === 'gbu' ? 1 : 0, stores: STATIONS.map(k => S.ag.on[k]) });
  if (p === 'agcmbt') return Object.assign(d, { ...S.wp, ag: S.mm === 'ag' ? 1 : 0, gbu: S.load === 'gbu' ? 1 : 0, left5: S.load === 'gbu' && S.bomb.match(/away|hit/) ? 0 : 1, opts: OPTIONS[S.wp.ask] || [], stores: S.load === 'gbu' ? [] : STATIONS.map(k => S.ag.on[k]) });
  if (p === 'aardr') return Object.assign(d, radarPicture(S));
  if (p === 'tpod') return Object.assign(d, podPicture(S));
  if (p === 'tews') return Object.assign(d, tewsPicture(S));
  const a = S.air;
  if (p === 'tsd') return Object.assign(d, { hdg: Math.round(a.hdg), wp: steer(S).nm ? steer(S).brg : -1, bull: '346-12' });
  if (p === 'hsi') return Object.assign(d, { hdg: +hdg3(S), ...navBlock(S) });
  if (p === 'adi') return Object.assign(d, { att: attitude(S) ? 1 : 0, hdg: +hdg3(S), pitch: Math.round(a.pitch), bank: Math.round(a.bank), ias: Math.round(a.ias), alt: Math.round(a.alt / 10) * 10, aoa: aoa(S).toFixed(1), vv: Math.round(a.vs / 10) * 10, brg: steer(S).brg });
  return d;
}
const SAYS = {
  menu: d => 'menu' + (d.boxed ? ', PROG boxed' : '') + (d.prog.length ? ', ' + d.prog.map((w, i) => i + 1 + ' ' + w).join(', ') : ''), armt: () => 'armament menu',
  aaload: () => 'A/A load: 120V, 9M, 9M, 120V', agload: d => 'A/G load' + (d.sel ? `, ${d.sel} boxed` : '') + ': ' + (d.on.some(Boolean) ? d.on.map(w => w || '\u2014').join(' ') : 'no types entered') + (d.types.r3 === 'MK82AR' ? ', types from MK82SE' : ''),
  aacmbt: d => 'A/A combat, ' + (d.sel ? `120V ${d.rdy ? 'RDY' : 'STBY'}` : 'all STBY'), agcmbt: d => `A/G combat, station 5 ${d.sta ? 'boxed' : 'not chosen'}, ${d.mode}, ${d.seq}, ${d.fuze}`,
  tews: d => 'TEWS' + (d.cmd ? `, CHF ${CHAFF}, FLR ${FLARES}` : '') + (d.ics ? ', jammer ' + d.ics : '') + (d.list.length ? ', 29 about' : ''), tsd: d => 'moving map, heading ' + String(((d.hdg % 360) + 360) % 360).padStart(3, '0'), hsi: d => 'HSI, heading ' + String(d.hdg).padStart(3, '0') + ', STR ' + d.str,
  adi: d => 'ADI, ' + (d.att ? `${d.ias} kt, ${d.alt} ft` : 'no attitude yet'),
  aardr: d => 'A/A radar' + (d.st !== 'on' ? ', ' + d.st.toUpperCase() : `, ${d.range} nm` + (!d.seen ? ', nothing about' : d.lock ? `, locked at ${d.rng.toFixed(0)} nm` + (d.shoot ? ', SHOOT star' : '') : `, contact at ${d.rng.toFixed(0)} nm` + (d.acq ? '' : ', symbol on it')) + (d.cmd ? ', in command' : '')),
  tpod: d => ({ off: 1, nrdy: 1, stby: 1 })[d.st] ? PODWORD[d.st] : ['pod', d.st === 'unstow' ? 'UNSTOWING' : d.opened ? 'OPER - UNSTOWED' : '', d.arm + ' ' + d.code, d.cmd ? 'in command' : '', d.plow && !d.track ? 'STAB' : '', ['wide', 'narrow', 'expanded'][d.zoom], d.cdes ? 'CDES' : '', d.exp ? 'EXP' : '', d.track ? d.kind + ' boxed' : d.kind, d.says, d.trel && 'TREL ' + d.trel, d.timpct && 'TIMPCT ' + d.timpct, d.las ? 'LASE' : '', d.hit ? 'hit' : ''].filter(Boolean).join(', '),
};
export const mpdSays = (S, D) => { const d = mpdPicture(S, D); return d.p === 'dark' ? 'dark' : SAYS[d.p](d); };

/* ---------------- the HUD ---------------- */
export function hudPicture(S) {
  if (!hudOn(S)) return { on: 0 };
  const a = S.air, b = S.bogey, n = navBlock(S), g = a.ias < 60 ? 0 : Math.atan2(a.vs, a.ias * 101) * 180 / Math.PI, w = S.pod;
  const d = { on: 1, dim: S.sw.hudPwr === 'mid' ? 1 : 0, mode: S.mm, att: attitude(S) ? 1 : 0, ias: Math.round(a.ias), alt: Math.max(0, Math.round(a.alt / 10) * 10), aoa: aoa(S).toFixed(1), vv: Math.round(a.vs / 10) * 10, hdg: r1(((a.hdg % 360) + 360) % 360), pitch: r1(a.pitch), bank: Math.round(a.bank), fpa: r1(g),
    air: a.ias > 60 ? 1 : 0, gear: S.gear > .5 ? 1 : 0, g: a.g.toFixed(1), mach: a.mach.toFixed(3).replace(/^0/, ''), ins: insWords(S), str: n.str, nm: n.nm, ttg: n.ttg, brg: n.brg, bull: BULL, msl: 2 - S.shots, arm: armed(S) ? 1 : 0, mrm: S.sw.wpnSel === 'mrm' ? 1 : 0 };
  if (radAltOn(S) && (d.gear || radAlt(S) < 1700)) d.ra = Math.round(radAlt(S) / 10) * 10;
  if (S.mm === 'aa' && b && locked(S)) { const p = dot(S); Object.assign(d, { tgt: [r1(b.brg - a.hdg), 1.2], dot: [r1(p.x), r1(p.y)], rng: r1(b.rng), up: BANDIT, scale: scale(S), vc: CLOSING, time: timeTo(S), shoot: canShoot(S) ? 1 : 0 }); }
  if (S.mm === 'ag' && S.tgt && w.des) Object.assign(d, { asl: r1(S.tgt.brg - a.hdg), trel: S.bomb.match(/away|hit/) ? '' : mmss(Math.ceil(trel(S))), cue: S.bomb.match(/away|hit/) || trel(S) > 10 ? null : r1(trel(S) / 2), timpct: S.bomb === 'away' ? mmss(Math.ceil(S.fall)) : '', rng: r1(S.tgt.rng) });
  return d;
}
export function hudSays(S) {
  const d = hudPicture(S), mode = { aa: 'A/A', ag: 'A/G', nav: 'NAV', inst: 'INST' }[d.mode];
  if (!d.on) return 'dark';
  return [mode, d.ins, d.att ? '' : 'attitude OFF', d.ias + ' kt', d.alt + ' ft', '\u03b1 ' + d.aoa, d.air ? d.vv + ' ft/min' : '', d.rng !== undefined && d.mode === 'aa' ? `locked, ${d.rng.toFixed(1)} nm, dot ${Math.hypot(...d.dot) < 1 ? 'inside' : 'outside'} the circle, ${d.time}` : '', d.shoot ? 'SHOOT star' : '', d.trel ? 'TREL ' + d.trel : '', d.timpct ? 'TIMPCT ' + d.timpct : ''].filter(Boolean).join(', ');
}

/* ---------------- the captions ----------------
   the pilot's panel a row at a time, lamp and words. Green or amber; the last four are spare */
export const PANEL = [
  ['program', 'PROGRAM', 'green'], ['minimum', 'MINIMUM'], ['chaffC', 'CHAFF'], ['flareC', 'FLARE'], ['emerBst', 'EMER BST ON'], ['bstMal', 'BST SYS MAL'], ['nuclear', 'NUCLEAR'], ['fuelLow', 'FUEL LOW'], ['lGen', 'L GEN'], ['rGen', 'R GEN'],
  ['engineC', 'ENGINE'], ['fltContr', 'FLT CONTR'], ['hydC', 'HYD'], ['avBit', 'AV BIT'], ['dspFlow', 'DSPFLOLO'], ['oxygenC', 'OXYGEN'], ['spare1', 'SPARE'], ['spare2', 'SPARE'], ['spare3', 'SPARE'], ['spare4', 'SPARE'],
];
const never = () => false;
const C = {
  program: S => ['semi', 'auto'].includes(S.sw.wCmdMode),
  emerBst: S => !(S.eng.L.gen && S.eng.R.gen),                              // one main generator alone: the emergency boost pump helps out
  fuelLow: S => { const f = Math.min(1, (S.fuel - S.cft) / (TANKS.feedL + TANKS.feedR)); return TANKS.feedL * f < 600 || TANKS.feedR * f < 1000; },
  lGen: S => !S.eng.L.gen, rGen: S => !S.eng.R.gen,
  engineC: S => SIDES.some(k => S.eng[k].n2 < 55 || !on(S, 'engCtl' + k)),
  fltContr: S => ['casYaw', 'casRoll', 'casPitch'].some(k => !on(S, k)),
  hydC: S => Math.min(S.util, S.hyd.pc1, S.hyd.pc2) < 1500,
  dspFlow: S => S.sw.airCond === 'off' || S.sw.airSource === 'off',
  oxygenC: S => S.sw.oxySupply === 'off',
};
const CAUTIONS = ['emerBst', 'fuelLow', 'lGen', 'rGen', 'engineC', 'fltContr', 'hydC', 'dspFlow', 'oxygenC'];       // these set off the master caution
const lamp = f => S => lampTest(S) || S.power && !!f(S);
/* the strip over the back seat's displays: the red ones, MASTER CAUTION, and the rest. A row at a time */
export const STRIP = {
  red: [['wFireL', 'ENG FIRE|LEFT'], ['wFireR', 'ENG FIRE|RIGHT'], ['wCanopyLt', 'CANOPY|UNLOCKED'], ['wLowAlt', 'LOW ALT'], ['wAi', 'AI'], ['wSam', 'SAM'], ['wObst', 'OBST'], ['wTfFail', 'TF FAIL']],
  rest: [['wEngineC', 'ENGINE'], ['wHydC', 'HYD'], ['wFltC', 'FLT|CONTROL'], ['wAvBit', 'AV BIT'], ['wArmLt', 'MASTER|ARM', 'green'], ['wApLt', 'A/P', 'green'], ['wProgram', 'PROGRAM', 'green'], ['wMinimum', 'MINIMUM'], ['wFlow', 'DISPLAY|FLOW LOW'],
    ['wLGen', 'L GEN'], ['wRGen', 'R GEN'], ['wEmis', 'EMIS LMT'], ['wFuelLow', 'FUEL LOW'], ['wNuclear', 'NUCLEAR'], ['wUnarmed', 'UNARMED|NO ATF', 'orange'], ['wChaffC', 'CHAFF'], ['wFlareC', 'FLARE'], ['wOxygenC', 'OXYGEN']],
};
const back = f => S => wLampTest(S) || S.power && !!f(S);
const canopyOpen = S => S.canopy > 0 || S.sw.canopy !== 'locked';
const low = S => radAltOn(S) && radAlt(S) < LAW && S.air.ias > 60 && S.sw.gearHandle === 'up';
const says = (S, list, none = 'all dark') => { const l = list.filter(([k]) => S.caution[k]); return !l.length ? none : l.length === list.length ? 'every light on (test)' : l.map(([, w]) => w.replace('|', ' ')).join(', '); };
export const panelSays = S => says(S, PANEL);
export const stripSays = S => says(S, [...STRIP.red, ['wMasterC', 'MASTER CAUTION'], ...STRIP.rest]);
export const WARN = [['aiLt', 'AI'], ['samLt', 'SAM'], ['lowAlt', 'LOW|ALT'], ['obstLt', 'OBST'], ['tfFail', 'TF|FAIL'], ['canUnlkd', 'CAN|UNLKD']];
export const warnSays = S => says(S, [...WARN, ['laserArmed', 'LASER|ARMED'], ['apLt', 'A/P']]);
/* the lights under the HUD's controls, and in a box of the back seat */
export const MODES = [['mAa', 'A/A'], ['mAg', 'A/G'], ['mNav', 'NAV'], ['mInst', 'INST']];
export const FIRE = [['fireAmad', 'AMAD FIRE'], ['fireL', 'L ENGINE FIRE'], ['fireR', 'R ENGINE FIRE'], ['burnL', 'L BURN THRU'], ['burnR', 'R BURN THRU']];
export const fireSays = S => says(S, FIRE);

const engine = k => ({
  key: k,
  crank: S => S.crank === k && S.jfs.run,
  /* without its electronic control it lights and runs all the same, in its secondary mode: no burner, MIL at most, and the ENGINE light */
  fuel: S => S.sw['throttle' + k] !== 'off' && on(S, 'engMaster' + k),
  lever: S => ({ mid: .4, mil: 1, max: 1 })[S.sw['throttle' + k]] || 0,
  burner: S => S.sw['throttle' + k] === 'max' && on(S, 'engCtl' + k),
  motor: 26, lightMin: 20, spool: 13, idle: 72, mil: 97, toIdle: 27, genAt: 57,
  egt: [690, 480, 960, 1000], ff: [1800, 11000, 44000], oil: 30,
});

export const sys = makeSystems({
  power: S => S.gen || S.gpu && S.sw.extPwr !== 'off',
  fuel: INTERNAL + 2 * TANKS.conf,
  air: { units: true, hdg: 0, taxi: true },
  engines: [engine('L'), engine('R')],
  genOn: (S, k) => on(S, 'gen' + k),
  timers: {
    align: { need: S => NEED[S.sw.ins] || NEED.gc, run: S => S.power && ['gc', 'store'].includes(S.sw.ins), clear: S => S.insOff > (on(S, 'brakeHold') ? 60 : 12) && !S.tm.align.ok },       // with the brake held an interrupted one goes on where it was
    fire: { need: .6, run: fire, clear: S => !fire(S) },
    /* as long as the test is held, in real seconds, so that the page gets to the lights while they burn */
    lamps: { need: S => 4.4 * (S.rate || 1), run: lampTest, clear: S => !lampTest(S) },
    wLamps: { need: S => 4.4 * (S.rate || 1), run: wLampTest, clear: S => !wLampTest(S) },
    ics: { need: 20, run: S => S.power && on(S, 'wIcs'), clear: S => !on(S, 'wIcs') },
    podWarm: { need: 330, run: S => S.power && S.sw.wTgtFlir !== 'off', clear: S => S.sw.wTgtFlir === 'off' && !S.tm.podWarm.ok },        // five to eight minutes, and warm for the rest of the day
    unstow: { need: 8, run: S => podState(S) === 'unstow', clear: S => S.sw.wTgtFlir !== 'on' },
    active: { need: S => S.eta, run: S => S.shots > 0, clear: S => !S.shots },
    hit: { need: 9, run: S => S.tm.active.ok, clear: S => !S.shots },
  },
  align: 'align',
  hyd: { pc1: ['L', 3000], pc2: ['R', 3000] },
  springs: {
    jfsHandle: { to: 'in', after: 1.4 }, ltTest: { to: 'off', after: 5 }, wLtTest: { to: 'off', after: 5 },
    fireTest: { to: 'off', after: 4 }, extPwr: { to: 'norm', after: .8, when: S => S.sw.extPwr === 'reset' },
    ...Object.fromEntries(['casYaw', 'casRoll', 'casPitch'].map(k => [k, { to: 'on', after: 4, when: S => S.sw[k] === 'reset' }])),
  },
  gear: S => S.sw.gearHandle === 'down' || onWheels(S),                     // on its wheels the handle does not fold the legs
  gearTime: 6,
  flaps: S => S.sw.flaps === 'down' && S.util > 800 ? 1 : 0,
  lamps: {
    ...Object.fromEntries(PANEL.map(([k]) => [k, lamp(C[k] || never)])),
    fireAmad: S => lampTest(S) || fire(S),
    fireL: S => lampTest(S) || fire(S) && (S.power || turning(S) >= 15), fireR: S => lampTest(S) || fire(S) && (S.power || turning(S) >= 15),
    burnL: S => lampTest(S) || fire(S) && S.power, burnR: S => lampTest(S) || fire(S) && S.power,
    masterCaution: S => S.power && (S.mc || lampTest(S)),
    emisLmt: lampTest, aiLt: lampTest, samLt: lampTest, obstLt: never, tfFail: lampTest, apLt: lampTest,
    lowAlt: lamp(low), canUnlkd: lamp(canopyOpen), laserArmed: lamp(S => S.sw.wLaser === 'arm' && S.sw.wTgtFlir !== 'off'),
    jfsReadyLt: jfsReady,
    toTrimLt: lamp(S => S.trimmed),
    gearN: lamp(S => S.gear === 1), gearL: lamp(S => S.gear === 1), gearR: lamp(S => S.gear === 1),
    gearRed: lamp(S => S.gear !== (S.sw.gearHandle === 'down' ? 1 : 0)),
    flapMove: lamp(S => S.flaps > 0 && S.flaps < 1), flapDown: lamp(S => S.flaps === 1),
    mAa: lamp(S => S.mm === 'aa'), mAg: lamp(S => S.mm === 'ag'), mNav: lamp(S => S.mm === 'nav'), mInst: lampTest,
    replyLt: lampTest, oxyBit: lampTest,
    /* on the canopy bow, which no photo shows: a lock, and a good shot */
    lockLt: S => S.power && locked(S), shootLt: S => S.power && canShoot(S),
    /* the back seat */
    wFireL: wLampTest, wFireR: wLampTest, wCanopyLt: back(canopyOpen), wLowAlt: back(low), wAi: wLampTest, wSam: wLampTest, wObst: wLampTest, wTfFail: wLampTest,
    wMasterC: S => S.power && (S.mc || wLampTest(S)),
    wEngineC: back(C.engineC), wHydC: back(C.hydC), wFltC: back(C.fltContr), wAvBit: wLampTest, wArmLt: back(S => S.sw.masterArm === 'arm'), wApLt: wLampTest, wProgram: back(C.program), wMinimum: wLampTest, wFlow: back(C.dspFlow),
    wLGen: back(C.lGen), wRGen: back(C.rGen), wEmis: wLampTest, wFuelLow: back(C.fuelLow), wNuclear: wLampTest, wUnarmed: back(() => true), wChaffC: wLampTest, wFlareC: wLampTest, wOxygenC: back(S => S.sw.wOxySupply === 'off'),       // no automatic terrain following in this jet: it burns all day
    wFail: wLampTest,
  },
  warn: [...CAUTIONS, 'canUnlkd'],

  state: () => ({
    jfs: { run: false, rpm: 0 }, crank: '', gpu: false, util: 0, canopy: 1, sb: 0, mc: false, had: {}, trimmed: false, insOff: 99, insWas: { as: '', gc: 0, store: 0 }, home: false, owes: false, auto: '',
    mm: 'aa', cft: 2 * TANKS.conf, was: INTERNAL + 2 * TANKS.conf, load: 'start',
    pg: { L: 'menu', R: 'menu', C: 'menu', OL: 'menu', IL: 'menu', IR: 'menu', OR: 'menu' }, boxed: false, prog: [],
    ag: { page: 0, type: '', on: { s2: '', lc: '', s5: '', rc: '', s8: '' } }, wp: { sta: false, mode: 'CDIP', seq: 'STEP', fuze: 'NOSE', ask: 0 },
    ufc: 'menu', typed: '', wTyped: '', lat: false, lon: false,
    bogey: null, cmd: false, acq: false, shots: 0, eta: 16, splash: false,
    tgt: null, pod: { code: CODE.start, cmd: false, plow: false, slewed: false, track: false, des: false, desAt: -99, cdes: false, exp: false, kind: 'ATRK', zoom: 0 }, podAt: -99, bomb: '', wide: false, fall: 0, lase: false,
  }),

  on: {
    ...keys,
    jfsHandle(sim, to) {
      const S = sim.S;
      if (to !== 'pulled' || S.jfs.run) return;
      if (!on(S, 'jfsSw')) return sim.emit('Nothing happens: the STARTER switch on the ENGINE panel is OFF.', 'warn');
      if (S.eng.L.lit && S.eng.R.lit) return sim.emit('Both engines run: the starter stays off.', 'warn');
      S.jfs.run = true;
    },
    liftL(sim, to) { if (to === 'in') lift(sim, 'L'); }, liftR(sim, to) { if (to === 'in') lift(sim, 'R'); },
    fireTest(sim, to) {
      const S = sim.S;
      if (to === 'discharge') sim.emit('Nothing to put out: no fire light has been pressed.', 'warn');
      if (to === 'test' && ess(S)) sim.emit('Voice warning: AMAD fire' + (S.power || turning(S) >= 15 ? ', engine fire left, engine fire right' : '') + (S.power ? ', burn through left, burn through right' : '') + '.', 'warn');
    },
    masterCaution(sim, to) { if (to === 'in') sim.S.mc = false; },
    toTrim(sim, to) { if (to === 'in' && sim.S.power && onWheels(sim.S)) { if (!sim.S.trimmed) sim.emit('Voice warning: yaw rate, yaw rate. The trim is set.', 'good'); sim.S.trimmed = true; } },
    trimDown(sim, to) { if (to === 'in' && !onWheels(sim.S)) sim.S.trimmed = false; },
    ins(sim, to) { if (NEED[to]) { sim.S.ufc = 'pp'; alignment(sim.S, to); } },
    throttleL: (sim, to) => early(sim, 'L', to), throttleR: (sim, to) => early(sim, 'R', to),
    canopy(sim, to) { if (to !== 'locked' && !onWheels(sim.S)) sim.emit('Not now: the placard says never above 60 knots.', 'warn'); },
    ufcKeypad(sim, to) {
      const S = sim.S;
      if (to !== 'in' || !ufcOn(S)) return;
      if (S.ufc !== 'pp') return sim.emit('Nothing to type: the position page is not up.', 'warn');
      if (S.lat && S.lon) return sim.emit('Both lines already agree with the worksheet.', 'good');
      S.typed = S.lat ? 'E035\u00b026.383' : 'N37\u00b000.341';
    },
    ufcL2(sim, to) { if (to === 'in') enter(sim, 'lat', 'N'); }, ufcL3(sim, to) { if (to === 'in') enter(sim, 'lon', 'E'); },
    wUfcKeypad(sim, to) { if (to === 'in' && wUfcOn(sim.S)) sim.S.wTyped = CODE[sim.S.load]; },
    mmAa: mode('aa'), mmAg: mode('ag'), mmNav: mode('nav'),
    gearHandle(sim, to) { if (to === 'down' && sim.S.air.ias > 255) sim.emit('Too fast for the gear: 250 kt at most, 300 with missiles only.', 'warn'); },
    flaps(sim, to) { if (to === 'down' && sim.S.air.ias > 255) sim.emit('Too fast for the flaps: 250 kt at most.', 'warn'); },
    /* the pilot's sensor switches */
    castle(sim, to) { if (to !== 'in') return; if (page(sim.S, 'L') === 'aardr') sim.S.cmd = true; else sim.emit('There is no radar page on the left display to take.', 'warn'); },
    tdcSlew(sim, to) { const S = sim.S; if (to !== 'in') return; if (S.cmd && S.bogey && S.sw.radarPwr === 'on') S.acq = true; else sim.emit('The switch moves nothing: take the radar page first, with the castle switch.', 'warn'); },
    tdcPress(sim, to) { const S = sim.S; if (to !== 'in' || locked(S)) return; if (S.acq && S.bogey && S.sw.radarPwr === 'on' && !S.shots) { S.bogey.lock = true; sim.emit('Locked.', 'good'); } else sim.emit('Nothing under the symbol to lock.', 'warn'); },
    autoAcq(sim, to) { if (to === 'in' && sim.S.bogey) sim.S.bogey.lock = sim.S.acq = false; },
    pickle(sim, to) {
      const S = sim.S;
      if (to !== 'in') return;
      if (S.sw.masterArm !== 'arm') return sim.emit('Nothing leaves the jet: MASTER ARM is at SAFE.', 'warn');
      if (S.mm !== 'aa' || S.sw.wpnSel !== 'mrm') return sim.emit('No AIM-120 selected.', 'warn');
      if (!canShoot(S)) return sim.emit('No star under the target box, no shot.', 'warn');
      if (S.shots < 1) { S.eta = toActive(S.bogey.rng); S.shots++; sim.emit('Fox three.', 'good'); }
    },
    /* the left hand controller in the back */
    wLaser(sim, to) { if (to === 'safe' && sim.S.bomb === 'hit') sim.S.lase = false; },       // nothing left to guide: it does not come on again by itself
    lhcCoolie(sim, to) { if (to !== 'in') return; if (page(sim.S, 'IL') === 'tpod') sim.S.pod.cmd = true; else sim.emit('There is no pod page on the inner left display to take.', 'warn'); },
    lhcPlow: withPod((S, sim) => { if (['held', 'away'].includes(S.bomb)) return sim.emit('Not now: the bomb needs the cross where it is.', 'warn'); Object.assign(S.pod, { plow: true, slewed: false, track: false, des: false }); }),
    lhcZoom: withPod(S => { S.pod.zoom = (S.pod.zoom + 1) % (S.pod.exp ? 3 : 2); }),
    lhcSlew: withPod((S, sim) => { if (!S.pod.plow) return sim.emit('Point the pod ahead first: snowplow, with the auto acquisition switch.', 'warn'); if (S.tgt) S.pod.slewed = true; }),
    lhcHalf: withPod((S, sim) => { if (S.pod.slewed) S.pod.track = true; else sim.emit('Nothing under the cross to track.', 'warn'); }),
    lhcFull: withPod((S, sim) => { if (S.pod.track) { if (!S.pod.des) { S.pod.des = true; S.pod.desAt = S.t; } } else sim.emit('Track it first: half action.', 'warn'); }),
    lhcLaser: withPod((S, sim) => { if (S.sw.wLaser !== 'arm') return sim.emit('The laser is at SAFE.', 'warn'); S.lase = !S.lase; }),
  },

  tick(sim, dt) {
    const S = sim.S, J = S.jfs;
    if (S.air.to && S.air.to.pitch === undefined && S.air.alt <= S.air.ground + 5) S.air.to = { ...S.air.to, pitch: 0 };       // the ten units it shows on its wheels are no nose up while it rolls
    /* The starter: ten seconds at most to READY. It lets go of an engine at 54 %, needs a moment to come back, and stops for good after the second */
    if (S.crank) { const e = S.eng[S.crank]; if (!J.run || e.n2 >= 54 || !on(S, 'engMaster' + S.crank)) { S.crank = ''; J.rpm = Math.min(J.rpm, 70); } }
    if (J.run && (!on(S, 'jfsSw') || !S.crank && SIDES.every(k => S.eng[k].lit && S.eng[k].n2 >= 54))) J.run = false;
    J.rpm = toward(J.rpm, J.run ? 100 : 0, (J.run ? 12.5 : 16) * dt);
    if (S.auto) pilotStarts(sim);
    if (S.auto === '' && S.call.pStart && S.tm.align.ok && S.sw.ins === 'gc') sim.set('ins', 'nav');
    if (S.sw.ins === 'off' && !S.tm.align.t) S.insWas = { as: '', gc: 0, store: 0 };
    if (S.owes && S.tm.align.ok) { S.owes = false; sim.emit('Pilot: ready to taxi.', 'good'); }
    S.insOff = S.sw.ins === 'off' ? Math.min(99, S.insOff + dt) : 0;
    /* a utility pump on each engine: the left one gives a little more */
    S.util = toward(S.util, Math.max(3000 * clamp(S.eng.L.n2 / 45, 0, 1), 2775 * clamp(S.eng.R.n2 / 45, 0, 1)), 1400 * dt);
    S.canopy = toward(S.canopy, S.sw.canopy === 'up' ? 1 : S.sw.canopy === 'hold' ? S.canopy : 0, dt / 7);
    if (S.sw.speedBrake !== 'hold' && S.util > 800) S.sb = toward(S.sb, S.sw.speedBrake === 'out' ? 1 : 0, dt / 3);
    /* the conformal tanks empty first, unless they are told to stop */
    const used = Math.max(0, S.was - S.fuel); S.was = S.fuel;
    S.cft = clamp(S.sw.confTank === 'norm' ? S.cft - used : S.cft, 0, S.fuel);
    /* a new caution sets off the master caution, and that burns until it is pressed */
    for (const k of CAUTIONS) { const now = S.power && C[k](S); if (now && !S.had[k]) S.mc = true; S.had[k] = now; }
    if (!S.power) S.mc = false;
    if (lampTest(S)) for (const k of [...CAUTIONS, 'canUnlkd']) S.warn[k] = k === 'canUnlkd' ? canopyOpen(S) : !!C[k](S);       // a test lights the lamps, it is no news for the line of figures
    /* somebody to shoot at, once the jet is up where he flies */
    if (!S.bogey && S.air.alt > 15000 && S.air.ias > 200) S.bogey = { rng: 38, brg: Math.round(S.air.hdg) + 20, lock: false };
    if (S.bogey) { const b = S.bogey; const shot = S.shots > 0; b.rng = toward(b.rng, shot ? 4 : b.lock ? 11 : 30, (shot || b.lock ? CLOSING / 3600 : .05) * dt); if (!['on', 'emerg'].includes(S.sw.radarPwr) || !S.power) b.lock = false; }
    if (S.shots && S.tm.hit.ok && !S.splash) { S.splash = true; sim.emit('Splash one.', 'good'); }
    if (page(S, 'L') !== 'aardr') S.cmd = false;
    if (page(S, 'IL') !== 'tpod') S.pod.cmd = false;
    /* the pod: it comes out of its stowed position once it is warm */
    if (S.sw.wTgtFlir !== 'on') { Object.assign(S.pod, { plow: false, slewed: false, track: false, des: S.bomb ? S.pod.des : false }); S.lase = false; S.podAt = S.t; }
    if (!S.pod.exp && S.pod.zoom > 1) S.pod.zoom = 1;
    /* The attack. The last miles are only flown once there is a target, and the jet hangs back a second short of the release point until the pilot is on the button */
    const T = S.tgt, V = PACE(S);
    if (T) {
      const gone = S.bomb === 'away' || S.bomb === 'hit';
      if (gone) T.rng = toward(T.rng, 1.2, V * dt);
      else if (!S.pod.des) T.rng = toward(T.rng, Math.min(T.rng, 9), .02 * dt);
      else T.rng = toward(T.rng, S.bomb === 'held' ? DROP : Math.min(T.rng, DROP + 2 * V), V * dt);
      if (S.bomb === 'held' && T.rng <= DROP) { S.bomb = 'away'; S.fall = 24; S.lase = true; sim.emit('The bomb is gone. The laser fires by itself.', 'good'); }
      else if (S.bomb === 'away') { S.fall = toward(S.fall, 0, dt); if (S.fall <= 0) { S.bomb = 'hit'; S.wide = !lasing(S); sim.emit(lasing(S) ? 'Impact, on the spot.' : 'Impact. The spot was off, so it went wide.', lasing(S) ? 'good' : 'warn'); } }
    }
  },

  radio: {
    chocksOut: heard('mic', (S, sim) => { S.chocks = false; sim.emit('Crew chief: chocks are out.', 'good'); }),
    chocksIn: heard('mic', (S, sim) => { S.chocks = true; sim.emit('Crew chief: chocks are in.', 'good'); }),
    gpuOn: heard('mic', (S, sim) => { S.gpu = true; sim.emit('Crew chief: ground power is on the jet. EXT PWR to NORM takes it.', 'good'); }),
    gpuOff: heard('mic', (S, sim) => { S.gpu = false; sim.emit('Crew chief: ground power is off.', 'good'); }),
    refill: heard('mic', (S, sim) => { sim.emit('Crew chief: the starter bottles are full.', 'good'); }),
    /* the back seat, for the pilot */
    wsoOff(sim) {
      if (sim.S.call.pStart) return sim.emit('That is you. Work your own switches.', 'warn');
      if (!onWheels(sim.S)) return sim.emit('WSO: not in the air, I am using it.', 'warn');
      for (const [id, v] of Object.entries({ wLaser: 'safe', wTgtFlir: 'off', wIcs: 'off', wRwr: 'off', wEwws: 'off', wCmdMode: 'off', wMpcdLPwr: 'off', wMpdLPwr: 'off', wMpdRPwr: 'off', wMpcdRPwr: 'off', wUfcPwr: 'min', wStbyAdi: 'caged', wSeatArm: 'safe' })) sim.set(id, v);
      sim.emit('WSO: pod, jammer and warning receiver are off, my seat is safe.', 'good');
    },
    /* the pilot, for the back seat */
    pStart(sim) { const S = sim.S; if (S.eng.L.gen && S.eng.R.gen) return sim.emit('Pilot: both engines are running.', 'good'); S.auto = 'go'; sim.emit('Pilot: starting the right one first.', 'good'); },
    pReady(sim) {
      const S = sim.S;
      if (!onWheels(S)) return sim.emit('You are flying already.', 'warn');
      if (!S.tm.align.ok) { S.owes = true; return sim.emit('Pilot: not yet. I call you when the INS is aligned.', 'warn'); }
      sim.emit('Pilot: ready to taxi.', 'good');
    },
    pAg(sim) { sim.S.mm = 'ag'; sim.emit('Pilot: A/G it is.', 'good'); },
    pArm(sim) { sim.S.mm = 'ag'; sim.set('masterArm', 'arm'); sim.emit('Pilot: master arm is hot, no old target designated.', 'good'); },
    pPickle(sim) {
      const S = sim.S;
      if (S.sw.masterArm !== 'arm' || S.mm !== 'ag') return sim.emit('Pilot: my master arm is not set. Ask me for it.', 'warn');
      if (!S.wp.sta) return sim.emit('Pilot: no bomb is chosen on the armament page.', 'warn');
      if (!S.pod.des) return sim.emit('Pilot: no target designated yet.', 'warn');
      if (!S.bomb) { S.bomb = 'held'; sim.emit('Pilot: on the pickle, and holding it.', 'good'); }
    },
    pSafe(sim) { sim.set('masterArm', 'safe'); Object.assign(sim.S.pod, { des: false }); sim.emit('Pilot: master arm safe, target dropped.', 'good'); },
  },

  /* found on its wheels or in the air, with all the starting up behind it */
  ready(sim, kind) {
    const S = sim.S, up = kind === 'flight', none = { t: 0, ok: false };
    Object.assign(S, { jfs: { run: false, rpm: 0 }, crank: '', util: 3000, canopy: 0, sb: S.sw.speedBrake === 'out' ? 1 : 0, insOff: 0, lat: true, lon: true, mm: 'aa', prog: [...SEQUENCE], podAt: -99, had: {}, mc: false });
    Object.assign(S.pg, { L: 'aardr', R: 'tews', C: 'tsd', OL: 'tsd', IL: 'tpod', IR: 'hsi', OR: 'adi' });
    Object.assign(S.ag, { page: 1, type: '', on: { s2: 'MK84', lc: 'MK82AR', s5: 'MK84', rc: 'MK82AR', s8: 'MK84' } });
    for (const k of ['active', 'hit', 'fire', 'lamps', 'wLamps', 'unstow']) Object.assign(S.tm[k], none);
    if (!up && on(S, 'brakeHold')) S.chocks = true;                                // about to taxi, not just in
    if (!up) S.air.aoa = 10;                                                      // what the dial says on its wheels, and so the line of figures too
    if (up) {
      const high = S.air.alt > 5000;
      S.home = !high;                                                             // over its own field: that is what it steers for
      S.fuel = high ? 17600 : 4800; S.cft = high ? 5000 : 0;
      if (high) { S.mm = 'nav'; Object.assign(S.pg, { L: 'menu', R: 'menu', IL: 'menu', IR: 'menu' }); }
      if (high && S.air.alt < 15000) { S.load = 'gbu'; S.kb.page = 1; S.tgt = { rng: 13, brg: Math.round(S.air.hdg) + 7 }; }
    }
    S.was = S.fuel;
  },
  /* what there is to hear. A jack with no pressure stays put; the nozzles are turned by an air motor that lives on the engines' own bleed */
  hear: S => ({
    avionics: S.power ? .15 + Object.values(PWR).filter(k => on(S, k)).length * .07 + (S.sw.radarPwr !== 'off' ? .2 : 0) + (S.sw.wTgtFlir !== 'off' ? .15 : 0) : 0,
    air: S.power && turning(S) > 50 && S.sw.airCond !== 'off' && S.sw.airSource !== 'off' ? 1 : 0,
    starter: S.jfs.run ? 1 : 0, canopy: S.canopy,
    brake: S.util > 800 ? S.sb : null, flaps: S.util > 800 ? S.flaps : null, gear: S.util > 800 ? S.gear : null,
    sweep: turning(S) > 55 ? (nozzle(S, 'L') + nozzle(S, 'R')) / 200 : null,
  }),
  running: {
    mic: 'on', throttleL: 'idle', throttleR: 'idle', rollRatio: 'auto', rampL: 'auto', rampR: 'auto', casYaw: 'on', casRoll: 'on', casPitch: 'on', antiSkid: 'norm', confTank: 'norm', airCond: 'auto', airSource: 'both', oxySupply: 'on',
    genL: 'on', genR: 'on', engCtlL: 'on', engCtlR: 'on', engMasterL: 'on', engMasterR: 'on', jfsSw: 'on', canopy: 'locked', seatArm: 'armed',
    mpdLPwr: 'on', mpdRPwr: 'on', mpcdPwr: 'on', hudPwr: 'brt', hudMode: 'auto', ufcPwr: 'brt', radio1: 'on', radio2: 'on', vol1: 'up', vol2: 'up', antiCol: 'on', posLt: '3', formLt: '3', tailFlood: 'brt',
    tfRdr: 'stby', navFlir: 'stby', rdrAlt: 'on', radarPwr: 'stby', ins: 'nav', jtids: 'norm', iffMaster: 'norm', iffAnt: 'both', iffReply: 'audio', stbyAdi: 'uncaged', fuelSel: 'conf', bingo: 'set',
    wMic: 'on', wOxySupply: 'on', wMpcdLPwr: 'on', wMpdLPwr: 'on', wMpdRPwr: 'on', wMpcdRPwr: 'on', wUfcPwr: 'brt', wTgtFlir: 'stby', wRwrIcs: 'combat', wIcsMode: 'auto', wIcs: 'on', wRwr: 'on', wEwws: 'on', wCmdSel: 'both', wCmdMode: 'stby', wStbyAdi: 'uncaged', wCmdValve: 'aft', wSeatArm: 'armed',
  },
  flight: { gearHandle: 'up', throttleL: 'mid', throttleR: 'mid', pitotHeat: 'on', radarPwr: 'on', wCmdMode: 'semi' },
});

function mode(to) { return (sim, v) => { if (v === 'in' && sim.S.power) sim.S.mm = to; }; }
function enter(sim, what, first) {
  const S = sim.S;
  if (!ufcOn(S) || S.ufc !== 'pp') return;
  if (S.typed[0] === first) { S[what] = true; S.typed = ''; }
  else if (!S[what]) sim.emit(S.typed ? 'Those digits belong to the other line.' : 'Type the digits first.', 'warn');
}
/* a switch on the hand controller works on the pod only while its page is in command */
function withPod(f) {
  return (sim, to) => {
    const S = sim.S;
    if (to !== 'in') return;
    if (!podLive(S)) return sim.emit('The pod is not looking out: TGT FLIR to ON.', 'warn');
    if (!S.pod.cmd) return sim.emit('The switch moves nothing: take the pod page first, with the coolie switch.', 'warn');
    f(S, sim);
  };
}
function heard(id, f) { return sim => { if (!onWheels(sim.S)) sim.emit('No answer: the crew chief is on the ground.', 'warn'); else if (sim.S.sw[id] === 'off') sim.emit('No answer: the MIC switch is OFF.', 'warn'); else f(sim.S, sim); }; }

/* An engine that has been started once lights by itself when it gets its fuel back, unless the starter is only just turning it */
function early(sim, k, to) {
  const S = sim.S, e = S.eng[k];
  if (to !== 'idle' || e.lit || e.n2 >= 25 || S.crank !== k && (e.started || S.air.ias > 60)) return;
  sim.emit(S.crank === k ? 'Too early: fuel at 26%, not before.' : 'Nothing lights: the starter is not turning this engine.', 'warn');
}
function lift(sim, k) {
  const S = sim.S;
  if (S.eng[k].lit || S.crank === k) return;
  if (!on(S, 'engMaster' + k)) return sim.emit(NAME[k] + ' ENG MASTER is OFF: the clutch stays open.', 'warn');
  if (!S.jfs.run || S.jfs.rpm <= 99) return sim.emit(S.jfs.run ? 'Too soon: wait for READY.' : 'Nothing turns: the jet fuel starter is not running.', 'warn');
  if (S.crank && S.eng[S.crank].lit) return sim.emit('The starter is still busy with the other engine.', 'warn');
  S.crank = k;
}
/* With somebody in the back seat the pilot starts his own engines, the way his checklist has it, and sees to the alignment. */
const HIS = { mic: 'on', rollRatio: 'auto', rampL: 'auto', rampR: 'auto', casYaw: 'on', casRoll: 'on', casPitch: 'on', airCond: 'auto', airSource: 'both', oxySupply: 'on', genL: 'on', genR: 'on', engCtlL: 'on', engCtlR: 'on', engMasterL: 'on', engMasterR: 'on', jfsSw: 'on' };
function pilotStarts(sim) {
  const S = sim.S;
  for (const [id, v] of Object.entries(HIS)) sim.set(id, v);
  for (const k of ['R', 'L']) {
    const e = S.eng[k];
    if (e.gen) continue;
    if (!e.lit && !S.jfs.run) S.jfs.run = true;
    if (!e.lit && jfsReady(S)) S.crank = k;
    if (e.n2 >= 25 && S.sw['throttle' + k] === 'off') sim.set('throttle' + k, 'idle');
    return;
  }
  if (S.eng.L.n2 < 71 || S.eng.R.n2 < 71) return;
  S.auto = '';
  for (const [id, v] of Object.entries({ canopy: 'locked', mpdLPwr: 'on', mpdRPwr: 'on', mpcdPwr: 'on', hudPwr: 'brt', ufcPwr: 'brt', radio1: 'on', radio2: 'on', rdrAlt: 'on', radarPwr: 'stby', tfRdr: 'stby', navFlir: 'stby', brakeHold: 'on', ins: 'gc', stbyAdi: 'uncaged' })) sim.set(id, v);
  S.lat = S.lon = true; S.mc = false;
  sim.emit('Pilot: both engines running, both generators on. The canopy is coming down and the INS is aligning.', 'good');
}
