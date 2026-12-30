/* ============================================================
   AV-8B N/A HARRIER II · THE TARGETING POD
   What it looks at and follows, what the stick, the TDC and the buttons round its page do with it, its laser and the code of that, the target point T0, and the page EHSD in A/G. The picture itself, and how the head turns, is
   podState() of kit/sensors.js. From Chuck's AV-8B guide, pages 182-205 and 251-288; what undesignate and TDC DOWN lead to is the chart on page 201.

   S.pod  what kit/sensors.js keeps (f 0 WD, 1 NR; mode 'ccd', 'whot', 'bhot'; track, at, id), and
          oper       OPER, else STBY: a black page. In DCS it cools for 6 to 8 minutes first (193)
          how        what it is told to look at: 'hud' what the INS has, 'slv' the same after a mark has been taken back, 'vv' where you fly, 'snow' the ground ahead, 'des' the place that is designated with it
          trk        what follows when TDC DOWN is pressed: '' AR without a box, SLAVE in one, or 'PT', 'MT', 'AR'
          z, to      the figure beside ZM, and where the button is taking it; far: the most of it here
          hand       the thumb is on the TDC and brings the cross on to him. slid: it has been moved since the place was designated: DESG TGT, and not STP (256)
          arm, las, fire     SAFE or ARMED; TRNL or LASR; FIRE is in its box
          only       the code of what hangs under the wings, if it follows a laser; hat: see plans.js
   S.g    sensor     'tpod': the stick works the pod, and TPOD stands where INS was. code: what the laser shines with, typed behind CODE on the EHSD. t0: the target point; wp: 'T0' when that is the one that is selected
   What is designated is S.strike.mark, for the HUD, the EHSD and the computer alike.
   ============================================================ */
import { find, FT, groundAt, pathOf, placeOf, RAD, range } from '../kit/ground.js';
import { podData, podFov, podLook, podState, podTick, podTrack, podWords, slave, slewTo } from '../kit/sensors.js';
import { armed, groundMode, PAGES, setPage, STICK, storeKeys, storeWords } from './strike.js';
import { drill, diving, places, struck } from './runs.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), three = v => String(Math.round((v % 360 + 360) % 360) % 360).padStart(3, '0');
export function podStart(o) {
  const { ir = false, zoom = 5.4, laser = 0, sensor, ...more } = o === true ? {} : o, z = more.f || more.hat ? zoom : 1;
  return podState({ fovs: [4.4, 1.14], on: false, laser: false, oper: false, how: 'hud', trk: '', z, to: z, far: zoom, hand: false, slid: false, arm: false, las: 'TRNL', fire: false, only: laser, hat: false, ...more, mode: ir ? 'whot' : 'ccd' });
}
/* the hand, the head and the laser can be used */
export const podOn = S => !!S.pod && S.pod.oper && S.power;
/* it is on him, and holds on to him by itself */
export const onTarget = S => !!S.pod && S.pod.how === 'des' && S.pod.track === 'point' && S.pod.id === S.strike.at;
export const lasing = S => podOn(S) && S.pod.arm && S.pod.fire && groundMode(S) && armed(S) && S.pod.how === 'des';
/* L on the HUD and on the page: there when it is armed and has something to shine at, and it blinks while it does (199) */
export const letterL = S => podOn(S) && S.pod.arm && armed(S) && groundMode(S) && S.pod.how === 'des' && !(lasing(S) && Math.floor(S.t * 3) % 2);

/* ---------------- where it looks ----------------
   Snowplow looks at the ground ahead. The trainer has it look so that he is in the picture, though not under the cross, as long as he lies ahead */
const BESIDE = [-300, -38];
function ahead(S) {
  const h = S.air.hdg * RAD, o = placeOf(S, S.strike.at), r = range(S, o); if (Math.abs(r.az) < 25 && r.nm > 1.5) { const l = r.brg * RAD, [a, b] = BESIDE.map(v => v * clamp(r.nm / 11, .3, 1.2)); return { n: o.n + a * Math.cos(l) - b * Math.sin(l), e: o.e + a * Math.sin(l) + b * Math.cos(l) }; }
  return { n: S.strike.me.n + 8 * FT * Math.cos(h), e: S.strike.me.e + 8 * FT * Math.sin(h) };
}
export function podFrame(S, dt, real) {
  const P = S.pod; if (!P) return; const T = S.strike; P.on = podOn(S); if (!P.on) { P.hand = false; P.fire = false; T.laser.on = false; return; }
  if (P.fire && (!P.arm || !armed(S) || !groundMode(S) || P.how !== 'des')) P.fire = false;
  if (P.how === 'snow' && !P.slid) { const g = ahead(S); slave(S, P, { ...g, u: groundAt(S, g.n, g.e) }); P.track = ''; }
  else if (P.how === 'hud' || P.how === 'vv' || P.how === 'slv') { P.at = null; P.id = null; P.track = ''; P.az = 0; P.el = P.how === 'vv' ? pathOf(S) - S.air.pitch : -S.air.pitch - 1.5; }
  if (P.z !== P.to) { const w = 4 * Math.max(0, real); P.z = P.to > P.z ? Math.min(P.to, P.z + w) : Math.max(P.to, P.z - w); } P.zoom = P.z;
  const go = P.hand ? slewTo(S, P, T.at, { near: .01 }) : null; if (P.hand && !go) P.hand = false;
  P.laser = lasing(S) && P.las === 'LASR'; P.code = S.g.code; podTick(S, P, dt, { x: go ? go.x * 1.7 : 0, y: go ? go.y * 1.7 : 0, real });
  if (P.how === 'des') { const o = P.id && find(S, P.id), q = P.at; if (q) T.mark = { n: q.n, e: q.e, u: o ? groundAt(S, o.n, o.e) : q.u, ...(o ? { id: o.id } : {}) }; }
}

/* ---------------- the stick and the throttle ---------------- */
const dark = S => !S.pod ? 'No pod hangs there.' : !S.pod.oper ? 'The pod is at STBY: the button beside that word on its page first.' : '';
const works = f => sim => { const why = dark(sim.S); return why ? no(sim, why) : f(sim, sim.S, sim.S.pod); };
/* what the pod has is forgotten; the place that is designated only if that was done with the pod */
const forget = S => { const P = S.pod; if (P.how === 'des') S.strike.mark = null; P.track = ''; P.id = null; P.hand = P.slid = P.fire = false; };
/* Undesignate, whichever sensor is in charge. From a mark first back to what the INS has, then to where you fly, and from there on to and fro with snowplow (201) */
export function undesignates(sim) {
  const S = sim.S, P = S.pod; if (!P || !P.oper) return null;
  if (P.how === 'des') { forget(S); P.how = 'slv'; return true; } if (S.strike.mark) return null;
  if (P.how === 'hud' || P.how === 'slv') { P.how = 'vv'; return true; } if (S.g.sensor !== 'tpod') return no(sim, 'Nothing is designated. It goes on to SNWPLW only when the pod is in charge: sensor select DOWN, twice.');
  forget(S); P.how = P.how === 'vv' ? 'snow' : 'vv'; return true;
}
const TRACKS = ['', 'PT', 'MT', 'AR'], camera = P => { P.mode = P.mode === 'ccd' ? 'whot' : 'ccd'; }, field = P => { P.f = 1 - P.f; }, follow = P => { P.trk = TRACKS[TRACKS.indexOf(P.trk) % 3 + 1]; };
STICK.any.sssDown2 = works((sim, S, P) => { setPage(S, 'r', 'tpod'); S.g.sensor = S.g.sensor === 'tpod' ? 'any' : 'tpod'; if (S.g.sensor === 'any') { P.hand = false; if (!S.dmt) sim.emit('That took it out of charge again: INS stands there. DOWN twice once more.', 'warn'); } return true; });
STICK.any.wpInc = sim => {
  const S = sim.S, m = S.strike.mark; if (!m) return no(sim, 'There is nothing designated that could become T0. TDC DOWN on him first.'); S.g.t0 = { n: m.n, e: m.e, u: m.u }; S.g.wp = 'T0'; return true;
};
STICK.tpod = {
  sssRightL: works((sim, S, P) => { camera(P); return true; }), sssLeft: works((sim, S, P) => { field(P); return true; }), sssAft: works((sim, S, P) => { follow(P); return true; }),
  tdcSlew: works((sim, S, P) => {
    if (['hud', 'slv', 'vv'].includes(P.how)) return no(sim, 'It does not move: it is tied to ' + (P.how === 'vv' ? 'where you fly' : 'the INS') + '. Undesignate until SNWPLW stands there.');
    P.hand = true; P.slid = true; return true;
  }),
  tdc: works((sim, S, P) => {
    if (P.hand) return no(sim, 'The cross is still moving. Let it stop first.'); if (P.how === 'hud' || P.how === 'slv') P.how = 'vv'; if (!podLook(S, P).to) return no(sim, 'There is only sky under the cross, and nothing to designate.');
    const point = P.trk === 'PT' || P.trk === 'MT', why = podTrack(S, P, point ? 'point' : 'area'); P.how = 'des'; P.slid = false; S.g.sensor = 'tpod';
    if (why) { podTrack(S, P, 'area'); sim.emit('No vehicle under the cross, so it took the ground there: AREA. SLEW on to him, and TDC DOWN again.', 'warn'); } return true;
  }),
};

/* ---------------- its page ---------------- */
const LINES = { hud: ['HUD DES', ''], slv: ['HUD DES', 'SLV DES'], vv: ['NO DES', 'SLV VV'], snow: ['SNWPLW', ''], des: ['TPOD DES', 'TPOD DES'] };
/* where he stands, by the guide's own figures: page 255 */
const HOME = { lat: 35 * 60 + 6.999, lng: 36 * 60 + 43.383, x: 92501, y: 88352 };
const written = (o, g) => { const a = (v, d) => String(Math.floor(v / 60)).padStart(d, '0') + ' ' + (v % 60).toFixed(3).padStart(6, '0'), n = g.n - o.n, e = g.e - o.e; return [`37S BU ${Math.round(HOME.x + e * .3048)} ${Math.round(HOME.y + n * .3048)}`, 'N ' + a(HOME.lat + n / FT, 2), 'E' + a(HOME.lng + e / FT / .818, 3), 'ELV  ' + Math.round(g.floor) + 'F']; };
const target = S => find(S, 't') || find(S, S.strike.at);
PAGES.tpod = {
  words(S) {
    const P = S.pod; if (!P) return {}; const ir = P.mode !== 'ccd', L = { L1: ir ? 'FLIR' : 'CCD', L2: '~ZM, the arrow up', L3: '~ZM, the arrow down', L4: 'DATA', R5: P.oper ? 'OPER' : 'STBY', T1: P.arm ? 'ARMED' : 'SAFE', T4: P.las, T5: 'SWFV' };
    if (!P.oper) return { ...L, L5: P.f ? 'NR' : 'WD' };
    return { ...L, L5: '=' + (P.f ? 'NR' : 'WD'), ...(P.arm ? { T2: 'LTIP', T3: (P.fire ? '=' : '') + 'FIRE' } : {}), ...(ir ? { R1: P.mode === 'whot' ? 'WH' : 'BH' } : {}), R4: 'MTC', B1: P.trk ? '=' + P.trk : 'AR', B2: 'INR', B4: 'PIP', B5: (P.trk ? '' : '=') + 'SLAVE' };
  },
  keys(S) {
    const P = S.pod; if (!P) return {}; if (!P.oper) return { R5: () => { P.oper = P.on = true; } };
    return {
      T1: () => { P.arm = !P.arm; if (!P.arm) P.fire = false; }, T4: () => { P.las = P.las === 'LASR' ? 'TRNL' : 'LASR'; }, L1: () => camera(P), L5: () => field(P), B1: () => follow(P), R5: () => { P.oper = false; forget(S); P.how = 'hud'; if (S.g.sensor === 'tpod') S.g.sensor = 'any'; },
      L2: (_, sim) => { if (P.to >= P.far && P.z === P.to) no(sim, `${P.far.toFixed(1)}X is as near as the trainer goes here.`); P.to = P.far; }, L3: () => { P.to = 1; }, ...(P.mode !== 'ccd' ? { R1: () => { P.mode = P.mode === 'whot' ? 'bhot' : 'whot'; } } : {}),
      ...(P.arm ? { T2: (_, sim) => { if (P.how !== 'des') no(sim, 'LTIP measures how far it is to what is designated, and nothing is.'); }, T3: (_, sim) => fires(sim) } : {}),
    };
  },
  data(S) {
    const P = S.pod; if (!P) return { video: null }; const o = { sens: `${S.g.sensor === 'tpod' ? 'TPOD' : 'INS '} ${S.g.code}`, z: P.z.toFixed(1) + 'X' }; if (!P.oper) return { ...o, video: null };
    const L = podLook(S, P), g = L.to, des = P.how === 'des', half = g ? 2 * L.slant * Math.tan(podFov(P) / 2 * RAD) * .3048 * .12 : 0, a = (L.hdg - S.air.hdg) * RAD, k = clamp((90 + L.pitch) / 90, 0, 1), W = places(S), m = S.strike.mark, r = m && range(S, m), h = L.hdg * RAD;
    return { ...o, video: P.on ? podData(S, P) : null, ir: P.mode === 'ccd' ? 0 : 1, wide: P.f ? 0 : 1, yard: half ? Math.max(1, half > 60 ? Math.round(half / 10) * 10 : Math.round(half)) + 'M' : '', gate: des && P.track === 'point' ? 1 : 0, how: LINES[P.how], track: des ? P.track.toUpperCase() : '', L: letterL(S) ? 1 : 0, at: des && g ? written(target(S), { ...g, floor: groundAt(S, g.n, g.e) }) : [],
      tas: Math.round(S.air.tas), alt: Math.round(S.air.alt), pitch: Math.round(S.air.pitch * 5) / 5, bank: Math.round(S.air.bank), path: Math.round(pathOf(S) * 5) / 5, brg: des && r ? `${three(r.brg)} / ${W.nmTo(m).toFixed(1)}` : '',
      looks: [Math.sin(a) * k, -Math.cos(a) * k].map(v => Math.round(v * 100) / 100), north: [-Math.sin(h), Math.cos(h) * Math.sin(-L.pitch * RAD)].map(v => Math.round(v * 50) / 50) };
  },
  read(S) {
    const P = S.pod; if (!P) return 'no pod'; if (!P.oper) return `STBY, code ${S.g.code}`;
    return [S.g.sensor === 'tpod' ? 'TPOD' : 'INS', `code ${S.g.code}`, LINES[P.how].filter(Boolean).join(', '), P.f ? 'NR' : 'WD', P.z.toFixed(1) + 'X', podWords(S, P), P.arm ? 'laser ARMED' : 'laser SAFE', P.las, lasing(S) ? 'firing' : ''].filter(Boolean).join(', ');
  },
};
function fires(sim) {
  const S = sim.S, P = S.pod; if (P.fire) { P.fire = false; return; }
  const why = !groundMode(S) ? 'The laser does not fire: this is not A/G.' : !armed(S) ? 'The laser does not fire: MASTER ARM is off.' : P.how !== 'des' ? 'The laser does not fire: the pod has nothing designated. TDC DOWN on him first.' : ''; if (why) { no(sim, why); return; }
  P.fire = true; if (P.las !== 'LASR') no(sim, 'It fires, but TRNL is only for training: nothing follows it. Press TRNL until it reads LASR.');
}

/* ---------------- the map, without its map ---------------- pages 256, 265 and 270: in A/G it is a black page */
/* the place has been moved since it was designated, with whichever of the two */
const moved = S => [S.pod, S.dmt].some(P => P && P.how === 'des' && P.slid);
PAGES.ehsd = {
  words: S => ({ ...storeWords(S), L1: (S.ufc.page === 'code' ? '=' : '') + 'CODE', L2: 'WIDE', L3: 'MAPM', L4: 'DATA', L5: (S.strike.mark ? '=' : '') + 'DESG', R1: '=WYPT', R2: '~next waypoint', R3: '~waypoint before', R5: 'DCTR', B1: 'SCL', B2: 'MKO', B5: 'POS/INS' }),
  keys: S => ({ ...storeKeys(S), L1: S => { S.ufc = { page: 'code', field: '', pad: false }; } }),
  data(S) {
    const m = S.strike.mark, W = places(S), t0 = S.g.wp === 'T0', r = range(S, m || W.wp), nm = W.nmTo(m || W.wp), s = nm / Math.max(60, S.air.tas) * 3600, t0r = S.g.t0 && range(S, S.g.t0);
    return { arm: armed(S) ? 'ARM' : 'SAFE', sens: { tpod: 'TPOD', tv: 'TV', lst: 'LST' }[S.g.sensor] || 'INS', hdg: Math.round(S.air.hdg * 2) / 2, gs: Math.round(S.air.tas * Math.cos(pathOf(S) * RAD)), brg: three(r.brg), nm: nm.toFixed(1), eta: `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, wp: t0 ? 'T 0' : 'W ' + W.no,
      desg: m ? moved(S) ? 'TGT' : 'STP' : '', spot: [Math.round((r.brg - S.air.hdg) * 5) / 5, Math.round(nm * 20) / 20, m || t0 ? 1 : 0], ...(t0r && m && moved(S) ? { t0: [Math.round((t0r.brg - S.air.hdg) * 5) / 5, Math.round(t0r.nm * 20) / 20] } : {}) };
  },
  read(S) { const d = PAGES.ehsd.data(S); return [d.arm, d.sens, `${d.wp} selected`, `${d.brg}\u00b0, ${d.nm} nm`, d.desg ? 'DESG ' + d.desg : 'nothing designated', S.ufc.page === 'code' ? 'CODE chosen' : ''].filter(Boolean).join(', '); },
};

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const lit = (S, id) => S.sw[id] === 'brt' ? '' : id, late = S => diving(S) || S.tac.went;
const right = (S, b) => (late(S) && !/L[1-4]/.test(b) ? 'fr' : 'gr') + b;
const page = S => lit(S, 'mpcdRBrt') || (S.rpg === 'tpod' ? '' : right(S, S.rpg === 'menu' ? 'R3' : 'B3'));
const button = b => S => page(S) || right(S, b);
/* the stick only works the pod while it is in charge */
const thumb = id => S => S.g.sensor === 'tpod' ? id : 'sssDown2';
const either = (id, b) => S => S.pod.hat ? thumb(id)(S) : button(b)(S);
const left = (S, p, b) => { const k = late(S) ? 'fl' : 'gl'; return lit(S, 'mpcdLBrt') || (S.lpg === p ? '' : k + (S.lpg === 'menu' ? b : 'B3')); };
/* he is under the cross, near enough to be taken */
const off = S => { const P = S.pod, L = podLook(S, P), o = range(S, S.strike.at); return Math.hypot((((L.hdg - o.brg) % 360 + 540) % 360 - 180) * Math.cos(L.pitch * RAD), L.pitch - o.el); };
const over = S => !S.pod.hand && off(S) < Math.max(.012, podFov(S.pod) * .035);
export const PODNEED = {
  tpage: S => onTarget(S) ? '' : page(S), oper: S => S.pod.oper ? '' : page(S) || right(S, 'R5'), sens: S => S.g.sensor === 'tpod' ? '' : 'sssDown2', unmark: S => ['hud', 'slv'].includes(S.pod.how) ? 'undes' : '', free: S => ['snow', 'des'].includes(S.pod.how) ? '' : 'undes',
  ir: S => S.pod.mode === 'whot' ? '' : S.pod.mode === 'bhot' ? button('R1')(S) : either('sssRightL', 'L1')(S), track: S => S.pod.trk === 'PT' || onTarget(S) ? '' : either('sssAft', 'B1')(S), narrow: S => S.pod.f ? '' : either('sssLeft', 'L5')(S), zoom: S => S.pod.to >= S.pod.far ? '' : button('L2')(S),
  wide: S => S.pod.f ? PODNEED.oper(S) || button('L5')(S) : '',
  laser: S => S.pod.arm ? '' : button('T1')(S), lasr: S => S.pod.las === 'LASR' ? '' : button('T4')(S), over: S => onTarget(S) || over(S) ? '' : S.pod.hand ? '' : 'tdcSlew', point: S => onTarget(S) ? '' : S.pod.hand ? '' : 'tdc', fire: S => S.pod.fire ? '' : button('T3')(S),
  t0(S) { const a = S.g.t0, o = find(S, S.strike.at); return S.g.wp === 'T0' && a && Math.hypot(a.n - o.n, a.e - o.e) < 60 ? '' : 'wpInc'; },
  ehsd: S => S.tac.went ? '' : left(S, 'ehsd', 'L4'),
  code(S) { const want = drill(S).type.code; return S.g.code === want ? '' : S.ufc.page !== 'code' ? left(S, 'ehsd', 'L4') || (late(S) ? 'flL1' : 'glL1') : S.sw.ufcBrt !== 'brt' ? 'ufcBrt' : S.ufc.field !== 'code' ? 'odu1' : S.ufc.pad ? 'ufcEnt' : 'ufcPad'; },
};
/* and out again to the wide field of view, before the hit: it is not in the list, for the run needs the narrow one */
export const widens = S => PODNEED.wide(S);
/* the cross is on its way to him, and nothing has to be pressed until it is there */
export const slewing = S => !!S.pod && S.pod.hand && !struck(S);
export const GOES = 'The cross goes to him.';
export const guides = S => lasing(S) && S.pod.las === 'LASR';
/* the way to switch it off again */
export const offKey = S => button('T3')(S);
