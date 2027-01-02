/* ============================================================
   F-14B · THE RIO'S INSTRUMENTS
   Three photos taken from the same seat. The radar scopes and what is
   round them are in all of them, the right side of the panel in two,
   and each console in one, so most of these are mounted more than once.
   ============================================================ */
import { tcsData, drawTcs } from './tcs.js';
import { art } from './rio.art.js';
import { digits } from '../../../core/glyphs.js';
import { UHF1, VUHF2, uhfOn, vuhfOn } from './engine.js';
import { drawNav, hsdNav, hsdWords } from './displays-hsd.js';
import { drawRwr, rwrData, rwrRead } from './displays-rwr.js';
import { antenna, drawTid, isStt, subject, tidData, tidHits, tidWords } from './tid.js';
import { dddData, dddRange, dddWords, drawDdd, wcsLit } from './rio-radar.js';
import { spotter } from '../../kit/spotter.js';

export const gauges = [];
/* one instrument in each of the views that show it; the first keeps the plain id */
const add = (id, views, rec) => views.forEach(view => gauges.push({ id: `${id}_${view}`, view, kind: 'inst', art, ...rec, ...(rec.on ? rec.on(view) : null) }));
const ALL = ['rioL', 'rioC', 'rioR'], RIGHT = ['rioL', 'rioC'], LEFT = ['rioC', 'rioR'];

const mode = S => S.sw.radarMode;
const pulse = S => mode(S) === 'pulsesrch' || mode(S) === 'pulsestt';
const r1 = v => Math.round(v * 10) / 10 || 0;

/* ================= the two radar scopes ================= */
const TID = { x: 766, y: 438, w: 392, h: 392 };

/* ---------------- the TCS on the TID ---------------- TID MODE at TV, in a drill at the ground (373): the camera's picture in green (tcs.js). It is held on the
   trucks, which is the trainer's choice */
const tcsUp = S => !!S.strike && S.sw.tidMode === 'tv' && !!S.power;
const tcs = S => S.sw.irtvPower !== 'on' ? { on: false, tv: 1 } : { on: true, tv: 1, ...tcsData(S, S.strike.at) };

add('scTid', ALL, { ...TID, name: 'TID', round: true, art: null,
  data: S => tcsUp(S) ? tcs(S) : tidData(S),
  read: S => !tcsUp(S) ? tidWords(S) : S.sw.irtvPower !== 'on' ? 'TV, no picture: IR/TV POWER is not ON' : `TCS picture, ${S.sw.tcsFov === 'wide' ? 'wide' : 'narrow'}, on the trucks`,
  hits: S => tcsUp(S) ? [] : tidHits(S, TID),
  draw(c, d) { scope(c, d.on); if (d.tv) { if (d.on) drawTcs(c, d, [961.5, 640, 300, 300]); } else drawTid(c, d, TID, 457); } });

/* The glass of it, cut off flat by the shroud along the top. */
function scope(c, on) {
  c.save();
  c.beginPath(); c.arc(961.5, 633, 196, 0, 7); c.clip();
  c.beginPath(); c.rect(760, 457, 404, 380); c.clip();
  c.fillStyle = on ? '#010202' : '#060908'; c.fillRect(760, 450, 404, 390);
  const g = c.createRadialGradient(911, 573, 10, 961.5, 633, 196);
  g.addColorStop(0, 'rgba(120,150,140,.05)'); g.addColorStop(.7, 'rgba(110,135,130,.028)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(760, 450, 404, 390);
  c.restore();
}

/* What the CAP is feeding the computer is the bright line at the top of the
   scope. This only gives that line a name and a place for "show me" to frame. */
gauges.push({ id: 'dgCap_rioL', view: 'rioL', kind: 'inst', x: 896, y: 497, w: 132, h: 20, name: 'CAP ENTRY',
  data: () => ({}), draw() {}, read: S => S.rio.capLine });

add('scDdd', ALL, { x: 876, y: 112, w: 183, h: 160, name: 'DDD', data: dddData, draw: drawDdd, read: dddWords });

/* ================= round the DDD ================= */
/* Left pointer: where the antenna is. Right pointer: the middle of its pattern. */
const EL0 = 210.3, ELPX = 1.432;
add('elev', ALL, { x: 706, y: 102, w: 62, h: 232, name: 'ANTENNA ELEVATION',
  data(S) {
    if (!wcsLit(S)) return { rdr: -2.2, ec: 0 };
    const a = antenna(S);
    return { rdr: r1(a.el), ec: r1(a.centre) };
  },
  smooth: { rdr: 14, ec: 5 },
  draw(c, d, A) {
    A.face('el');
    A.put('elRdr', { dy: EL0 - d.rdr * ELPX - 213.3 });
    A.put('elEc', { dy: EL0 - d.ec * ELPX - 209.6 });
  },
  read: S => wcsLit(S) ? `radar ${antenna(S).centre.toFixed(1)}°, ${S.sw.elBars} bar scan` : 'at rest' });

add('ddRange', ALL, { x: 946, y: 62, w: 40, h: 27, name: 'DDD RANGE',
  data: S => ({ on: pulse(S) }),
  draw(c, d, A) { if (d.on) { A.face('range'); A.put('r100'); } },
  read: S => pulse(S) ? dddRange + ' nm' : 'blank in pulse doppler' });

add('trkLamps', ALL, { x: 822, y: 67, w: 281, h: 23, name: 'RADAR TRACK LIGHTS',
  on: view => ({
    /* the lights are small and far apart: only they are worth pointing at */
    data: S => { const k = wcsLit(S) && isStt(S) && !!subject(S); return { dark: view === 'rioR', on: k ? [0, 1] : [] }; } }),
  draw(c, d, A) { if (d.dark) A.face('trkOff'); d.on.forEach(i => A.put('trk' + i)); },
  read: S => wcsLit(S) && isStt(S) && subject(S) ? 'ANT TRK and RDROT, holding the target' : 'out' });

const DRUM = { pdstt: 'pd', pdsrch: 'pd', pulsestt: 'pulse', pulsesrch: 'pulse' };
const MODE = { pd: 'PD', pulse: 'PULSE', rws: 'RWS', twsman: 'TWS MAN', twsauto: 'TWS AUTO' };
add('wcsDrum', ALL, { x: 1201, y: 300, name: 'RADAR MODE',
  on: view => ({ w: view === 'rioR' ? 36 : 55, h: 22,
    data: S => ({ m: DRUM[mode(S)] || mode(S), r: view === 'rioR' }) }),
  draw(c, d, A) {
    if (d.r) { c.beginPath(); c.rect(1200, 300, 36.5, 22); c.clip(); }      // the console hides the rest of it
    A.face(d.r ? 'modeR' : 'mode'); A.put('m_' + d.m);
  },
  read: S => MODE[DRUM[mode(S)] || mode(S)] });

/* The caption on a lit button. */
const lit = (A, name, n) => { for (const h of ['h', '']) for (let i = 0; i < n; i++) A.put(name + i + h); };

add('wcsKeys', LEFT, { x: 1177, y: 183, name: 'DISPLAY AND WCS MODE',
  on: view => ({ w: view === 'rioR' ? 60 : 206, h: view === 'rioR' ? 98 : 138,
    data: S => ({ r: view === 'rioR', on: wcsLit(S), m: mode(S) }) }),
  draw(c, d, A) {
    if (d.r) { c.beginPath(); c.rect(1176, 182, 60.5, 100); c.clip(); }
    A.face('rdrOff'); A.face(d.r ? 'wcsOffR' : 'wcsOff');
    if (!d.on) return;
    A.put('rdr');
    if (d.m === 'pdstt' || (!d.r && (d.m === 'rws' || d.m === 'twsauto'))) A.put('w_' + d.m);
    else if (!d.r || d.m === 'pulsestt') { A.face('blank_' + d.m); lit(A, 'w_' + d.m, 2); }
  },
  read: S => wcsLit(S) ? 'RDR, ' + ({ pdstt: 'PD STT', pulsestt: 'PULSE STT', pdsrch: 'PD SRCH', pulsesrch: 'PULSE SRCH' }[mode(S)] || MODE[mode(S)]) : 'dark' });
/* on the left console view the seven are controls and light by themselves */
gauges.push({ id: 'wcsKeys_rioL', view: 'rioL', kind: 'inst', art, x: 1180, y: 184, w: 36, h: 36, name: 'DDD DISPLAY',
  data: S => ({ on: wcsLit(S) }), draw(c, d, A) { A.face('rdrOff'); if (d.on) A.put('rdr'); }, read: S => wcsLit(S) ? 'RDR' : 'dark' });
/* their light stays with the mode picked, so until the WCS is up this puts it out */
const KEY = { pdstt: [1176, 243.5, 38, 38.5], pulsestt: [1217, 243.5, 38, 38.5], pdsrch: [1267.5, 243.5, 38, 38.5], rws: [1308, 243.5, 38, 38.5],
  twsauto: [1263, 284.5, 39, 38.5], twsman: [1304.5, 284.5, 39, 38.5], pulsesrch: [1345, 284.5, 39, 38.5] };
gauges.push({ id: 'wcsDark_rioL', view: 'rioL', kind: 'inst', deco: true, art, x: 1176, y: 243, w: 208, h: 80, name: '',
  data: S => ({ m: wcsLit(S) ? '' : mode(S) }),
  draw(c, d, A) { if (!KEY[d.m]) return; c.beginPath(); c.rect(...KEY[d.m]); c.clip(); A.face('wcsDark'); } });

/* ================= round the TID ================= */
add('navLights', ['rioL', 'rioR'], { x: 714, y: 418, w: 54, h: 38, name: 'INS STATUS',
  on: view => ({ data: S => ({ r: view === 'rioR', s: !!S.rio.stbyLight, y: !!S.rio.readyLight }) }),
  draw(c, d, A) { if (d.r) A.face('navOff'); if (d.s) A.put('stby'); if (d.y) A.put('ready'); },
  read: S => [S.rio.stbyLight && 'STBY', S.rio.readyLight && 'READY'].filter(Boolean).join(' and ') || 'out' });

const source = S => { const t = tidData(S), h = subject(S); return !t.on ? '' : h ? (h.prio === 1 ? 'tgt' : 'sym') : S.rio.msg === 'ownac' ? 'own' : ''; };
add('readDrum', ALL, { x: 932, y: 398, w: 66, h: 24, name: 'DATA READOUT',
  data: S => ({ s: source(S) }),
  draw(c, d, A) { if (d.s) { A.face('readout'); A.put('d_' + d.s); } },
  read: S => ({ own: 'OWN A/C', tgt: 'TGT 1', sym: 'SYMBOL' })[source(S)] || 'blank' });

const steering = S => !S.power ? '' : S.bvr && S.bvr.armed && ['sp', 'ph'].includes(S.bvr.weapon) ? 'ld' : 'dest';
add('steerDrum', ALL, { x: 1155, y: 442, w: 54, h: 22, name: 'STEERING',
  data: S => ({ s: steering(S) }),
  draw(c, d, A) { A.face('steer'); if (d.s) A.put('s_' + d.s); },
  read: S => ({ dest: 'DEST, destination', ld: 'LD CLSN, lead collision' })[steering(S)] || 'blank' });

add('tidKeys', ALL, { x: 838, y: 899, w: 257, h: 84, name: 'TID DISPLAY BUTTONS',
  data(S) {
    if (!wcsLit(S)) return { on: [] };
    const t = tidData(S), on = ['alt', 'sym', 'non', 'vel'];
    if (S.sw.dlPower !== 'off') on.push('dl');
    if (t.trk && t.trk.some(q => q.zone)) on.push('lz');
    return { on };
  },
  draw(c, d, A) { A.face('keysOff'); d.on.forEach(k => A.put('k_' + k)); },
  read: S => wcsLit(S) ? 'altitude, symbols, non attack and velocity vectors shown' : 'dark' });

/* ================= radios =================
   Whether each set is on, and what it is tuned to, is decided in engine.js with the
   pilot's own readouts of them. */
add('uhfRemote', LEFT, { x: 510, y: 349, w: 112, h: 28, name: 'UHF 1 REMOTE',
  data: S => ({ on: uhfOn(S) }),
  draw(c, d, A) { A.face('uhf'); if (d.on) digits(c, UHF1, 566.5, 354, { h: 16.5, w: 9.6, gap: 6.9, t: 2.1, align: 'center', color: '#c22a48', glow: 1.5 }); },
  read: S => uhfOn(S) ? UHF1 : 'off' });

add('vuhfWindow', ['rioL'], { x: 104, y: 475, w: 114, h: 28, name: 'V/UHF 2',
  data: S => ({ on: vuhfOn(S) }), draw(c, d, A) { if (!d.on) A.face('vuhf'); }, read: S => vuhfOn(S) ? VUHF2 : 'off' });

/* ================= the other lights of the consoles ================= */
add('tapeLamp', ['rioL'], { x: 159, y: 419, w: 28, h: 28, name: 'RECORDER',
  data: S => ({ on: !!S.power }), draw(c, d, A) { if (!d.on) A.face('tape'); }, read: S => S.power ? 'standing by' : 'off' });
/* the pod's panel is photographed switched on, so all it wants is power */
[['OPER', 197, 795, 45, 48], ['LASER', 78, 878, 45, 45], ['FLIR', 194, 1010, 46, 46]].forEach(([n, x, y, w, h]) => gauges.push({
  id: 'pod' + n, view: 'rioL', kind: 'inst', art, x, y, w, h, name: 'LANTIRN ' + n,
  /* in the drills at the ground there is no pod on the jet */
  data: S => ({ on: !!S.power && !S.strike }), draw(c, d, A) { if (!d.on) A.face('pod'); }, read: S => S.power && !S.strike ? 'lit' : 'dark' }));

const airborne = S => !!S.air && S.air.ias > 60;
const hcu = S => !S.power ? [] : [
  ...(S.sw.irtvPower === 'stby' ? [0] : []),
  ...(S.sw.wcsMode !== 'off' && (!S.rio.wcsUp || (S.sw.wcsMode === 'xmt' && !airborne(S))) ? [2] : [])];
add('hcuLamps', ['rioR'], { x: 523, y: 767, w: 167, h: 26, name: 'HAND CONTROL LIGHTS',
  data: S => ({ on: hcu(S) }),
  draw(c, d, A) { A.face('hcuOff'); d.on.forEach(i => A.put('hcu' + i)); },
  read: S => hcu(S).map(i => i ? 'WCS not ready to transmit' : 'IR/TV standby').join(', ') || 'out' });
add('hcuKeys', ['rioR'], { x: 481, y: 865, w: 45, h: 86, name: 'HAND CONTROL MODE',
  data: S => ({ on: wcsLit(S) }),
  draw(c, d, A) { A.face('hcuOff'); if (d.on) lit(A, 'hRdr', 1); else A.put('hRdrOff'); },
  read: S => wcsLit(S) ? 'RDR' : 'dark' });

/* Data link indicator. A carrier or an E-2 on the frequency with nothing to say
   is NO MSG; ten seconds of silence is TILT. */
const link = S => !S.power || S.sw.dlPower === 'off' ? '' : S.sw.dlPower === 'on' && ['092', '184', '209'].includes(S.sw.dlFreq) ? 'NoMsg' : 'Tilt';
add('ddi', ['rioR'], { x: 1664, y: 31, w: 197, h: 159, name: 'DATA LINK INDICATOR',
  data: S => ({ s: link(S) }),
  draw(c, d, A) { A.face('ddi'); if (d.s) A.put('ddi' + d.s); },
  read: S => ({ NoMsg: 'NO MSG, link good', Tilt: 'TILT, nothing received' })[link(S)] || 'dark' });
add('decmLight', ['rioR'], { x: 1274, y: 288, w: 60, h: 24, name: 'DECM STANDBY',
  data: S => ({ on: !!S.power && S.sw.decmMode === 'stby' }), draw(c, d, A) { if (d.on) A.put('decm'); },
  read: S => S.power && S.sw.decmMode === 'stby' ? 'lit, warming up' : 'out' });

/* ================= right side of the panel ================= */
/* The hundreds wheel steps over halfway to the next one, and the wheels to the
   left of it turn over with it. */
const wheels = v => {
  const h = v / 100, part = h - Math.floor(h);
  const out = []; let low = Math.floor(h) % 10 + Math.max(0, Math.min(1, (part - .4) / .2));
  out.push(low);
  for (const p of [1000, 10000]) {
    const n = Math.floor(v / p) % 10, carry = Math.max(0, low - 9);
    out.push(low = n + carry);
  }
  return out.map(q => Math.round(q * 50) / 50 % 10);
};
add('fuelTotal', RIGHT, { x: 1254, y: 525, w: 68, h: 22, name: 'TOTAL FUEL',
  /* driven, like the pilot's TOTAL: without power both run down to nought */
  data: S => ({ t: S.power ? Math.round(Math.max(0, S.fuel) / 5) * 5 : 0 }), smooth: { t: 2.2 },
  draw(c, d, A) {
    A.face('fuel');
    const w = wheels(d.t);
    [w[2], w[1], w[0], 0, 0].forEach((v, i) => A.drum('fuelD', v, [1257.6 + i * 12.75, 527.8, 11, 17]));
    /* a wheel curves away at the top and bottom of its window */
    const g = c.createLinearGradient(0, 526, 0, 546);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.24, 'rgba(0,0,0,0)'); g.addColorStop(.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)');
    c.fillStyle = g; c.fillRect(1257, 527.6, 64, 17.6);
  },
  read: S => S.power ? Math.round(S.fuel / 100) * 100 + ' lb' : 'no power' });

/* the clock and the BDHI beside this are the same instruments as the pilot's, so
   they are made with his, in flight.js */

add('rwr', RIGHT, { x: 1402, y: 286, w: 146, h: 146, name: 'ALR-67 SCOPE', data: rwrData, read: rwrRead,
  draw(c, d, A) { A.face('rwr'); drawRwr(c, d, 1475, 358.5, 71, [-3.6, -4.2]); } });

/* The display by the right knee repeats the pilot's navigation page, and runs
   off the same HSD switch as his. */
const ecmdOn = S => !!S.power && S.sw.hsdPower === 'on';
const EC = { x: 1690, y: 907.5, k: 116.5 / 140, sy: .947 };
add('ecmd', RIGHT, { x: 1534, y: 760, w: 302, h: 266, name: 'NAV DISPLAY',
  data: S => ecmdOn(S) ? { on: true, ...hsdNav(S) } : { on: false },
  draw: drawEcmd,
  read: S => ecmdOn(S) ? hsdWords(S) : 'off' });

function drawEcmd(c, d) {
  c.beginPath();
  [[1540, 770], [1546, 764], [1796, 761], [1816, 787], [1816, 842], [1831, 882], [1831, 1010], [1822, 1021], [1553, 1023], [1541, 1012]]
    .forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
  c.closePath(); c.fillStyle = d.on ? '#000100' : '#050807'; c.fill(); c.clip();
  if (!d.on) return;
  c.translate(EC.x, EC.y); c.scale(1, EC.sy);                 // it leans back a little
  drawNav(c, d, 0, 0, EC.k);
}

/* the impact, from outside */
gauges.push(spotter({ id: 'rioHit', view: 'rioC', box: [1440, 16, 466, 262], far: 700, up: 260, stay: 30 }));
