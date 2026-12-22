/* ============================================================
   F-14B · THE RIO'S INSTRUMENTS
   Three photos taken from the same seat. The radar scopes and what is
   round them are in all of them, the right side of the panel in two,
   and each console in one, so most of these are mounted more than once.
   ============================================================ */
import { art } from './rio.art.js';
import { beam, digits, line, text } from '../../../core/glyphs.js';
import { antenna, drawTid, isStt, subject, tidData, tidHits, tidRange, tidWords } from './tid.js';
import { dddData, dddRange, dddWords, drawDdd, wcsLit } from './rio-radar.js';

export const gauges = [];
/* one instrument in each of the views that show it; the first keeps the plain id */
const add = (id, views, rec) => views.forEach(view => gauges.push({ id: `${id}_${view}`, view, kind: 'inst', art, ...rec, ...(rec.on ? rec.on(view) : null) }));
const ALL = ['rioL', 'rioC', 'rioR'], RIGHT = ['rioL', 'rioC'], LEFT = ['rioC', 'rioR'];

const mode = S => S.sw.radarMode;
const pulse = S => mode(S) === 'pulsesrch' || mode(S) === 'pulsestt';
const r1 = v => Math.round(v * 10) / 10 || 0;

/* ================= the two radar scopes ================= */
const TID = { x: 766, y: 438, w: 392, h: 392 };

add('scTid', ALL, { ...TID, name: 'TID', round: true, art: null,
  data: tidData, read: tidWords, hits: S => tidHits(S, TID),
  draw(c, d) { scope(c, d.on); drawTid(c, d, TID); } });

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
  read: S => wcsLit(S) ? 'RDR, ' + { pdstt: 'PD STT', pulsestt: 'PULSE STT', pdsrch: 'PD SRCH', pulsesrch: 'PULSE SRCH' }[mode(S)] || MODE[mode(S)] : 'dark' });
/* on the left console view the seven are controls and light by themselves */
gauges.push({ id: 'wcsKeys_rioL', view: 'rioL', kind: 'inst', art, x: 1180, y: 184, w: 36, h: 36, name: 'DDD DISPLAY',
  data: S => ({ on: wcsLit(S) }), draw(c, d, A) { A.face('rdrOff'); if (d.on) A.put('rdr'); }, read: S => wcsLit(S) ? 'RDR' : 'dark' });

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

/* the scale the scope is on: 25, 50, 100, 200 and 400 are 45 degrees apart */
add('tidRange', ALL, { x: 1037, y: 987, w: 57, h: 57, name: 'TID RANGE',
  data: S => ({ a: { 25: -90, 50: -45, 100: 0 }[tidRange(S)] }), smooth: { a: 9 },
  draw(c, d, A) { A.put('rngKnob', { rot: d.a - 90 }); },
  read: S => tidRange(S) + ' nm across' });

/* ================= radios ================= */
const uhfOn = S => !!S.power && S.sw.uhfFunc !== 'off';
add('uhfRemote', LEFT, { x: 510, y: 349, w: 112, h: 28, name: 'UHF 1 REMOTE',
  data: S => ({ on: uhfOn(S) }),
  draw(c, d, A) { A.face('uhf'); if (d.on) digits(c, '243.000', 566.5, 354, { h: 16.5, w: 9.6, gap: 6.9, t: 2.1, align: 'center', color: '#c22a48', glow: 1.5 }); },
  read: S => uhfOn(S) ? '243.000' : 'off' });

const vuhfOn = S => !!S.power && S.sw.vuhfFunc !== 'off';
add('vuhfWindow', ['rioL'], { x: 104, y: 475, w: 114, h: 28, name: 'V/UHF 2',
  data: S => ({ on: vuhfOn(S) }), draw(c, d, A) { if (!d.on) A.face('vuhf'); }, read: S => vuhfOn(S) ? '124.000' : 'off' });

/* ================= the other lights of the consoles ================= */
add('tapeLamp', ['rioL'], { x: 159, y: 419, w: 28, h: 28, name: 'RECORDER',
  data: S => ({ on: !!S.power }), draw(c, d, A) { if (!d.on) A.face('tape'); }, read: S => S.power ? 'standing by' : 'off' });
/* the pod's panel is photographed switched on, so all it wants is power */
[['OPER', 197, 795, 45, 48], ['LASER', 78, 878, 45, 45], ['FLIR', 194, 1010, 46, 46]].forEach(([n, x, y, w, h]) => gauges.push({
  id: 'pod' + n, view: 'rioL', kind: 'inst', art, x, y, w, h, name: 'LANTIRN ' + n,
  data: S => ({ on: !!S.power }), draw(c, d, A) { if (!d.on) A.face('pod'); }, read: S => S.power ? 'lit' : 'dark' }));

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
  data: S => ({ w: wheels(Math.max(0, S.fuel)) }),
  draw(c, d, A) {
    A.face('fuel');
    [d.w[2], d.w[1], d.w[0], 0, 0].forEach((v, i) => A.drum('fuelD', v, [1257.6 + i * 12.75, 527.8, 11, 17]));
    /* a wheel curves away at the top and bottom of its window */
    const g = c.createLinearGradient(0, 526, 0, 546);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.24, 'rgba(0,0,0,0)'); g.addColorStop(.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)');
    c.fillStyle = g; c.fillRect(1257, 527.6, 64, 17.6);
  },
  read: S => Math.round(S.fuel / 100) * 100 + ' lb' });

add('clock', RIGHT, { x: 1260, y: 346, w: 116, h: 106, name: 'CLOCK',
  /* wound, not wired: five past twelve when the photo was taken, and running */
  data: S => ({ s: 12 * 3600 + 5 * 60 + 40 + Math.floor(S.t) }),
  draw(c, d, A) {
    A.face('clock');
    c.beginPath(); c.rect(1262, 346.5, 114, 96); c.clip();
    A.put('cHour', { rot: d.s / 120 % 360 });
    A.put('cMin', { rot: d.s / 10 % 360 });
    A.put('cSec', { rot: d.s * 6 % 360 });
  },
  read(S) { const s = 12 * 3600 + 340 + Math.floor(S.t), p = n => String(n).padStart(2, '0'); return `${Math.floor(s / 3600) % 24}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; } });

const rwrOn = S => !!S.power && S.sw.alr67Power === 'on';
add('rwr', RIGHT, { x: 1402, y: 286, w: 146, h: 146, name: 'ALR-67 SCOPE',
  data: S => ({ on: rwrOn(S) }), draw(c, d, A) { A.face('rwr'); if (d.on) A.put('rwrN', { sx: 1 }); },
  read: S => rwrOn(S) ? 'on, normal priority, nothing heard' : 'off' });

/* Heading card under a fixed index. Neither needle has a station to point at. */
const BX = 1473.7, BY = 534;
add('bdhi', RIGHT, { x: 1391, y: 455, w: 157, h: 141, name: 'BDHI',
  data: S => ({ h: r1((((S.air ? S.air.hdg : 0) % 360) + 360) % 360) }),
  draw(c, d, A) {
    A.face('bdhi');
    c.save();
    c.beginPath(); c.moveTo(1390, 455); c.lineTo(1549, 455); c.lineTo(1549, 596); c.lineTo(1510, 596); c.lineTo(1503.6, 592); c.lineTo(1500.5, 593.4);
    c.lineTo(1445, 594.6); c.lineTo(1436, 596); c.lineTo(1390, 596); c.closePath(); c.clip();       // the stick is in front of the foot of it
    c.beginPath(); c.arc(BX, BY, 75, 0, 7); c.clip();
    c.save(); c.translate(BX, BY); c.rotate(-d.h * Math.PI / 180);
    c.strokeStyle = 'rgba(196,198,196,.9)'; c.lineCap = 'butt';
    for (let a = 0; a < 360; a += 2) {
      const ten = a % 10 === 0;
      c.save(); c.rotate(a * Math.PI / 180);
      c.lineWidth = ten ? 1.25 : .8; c.globalAlpha = ten ? .95 : .62;
      line(c, 0, ten ? -65.6 : -68.6, 0, ten ? -73.8 : -71.8);
      c.restore();
    }
    c.restore();
    for (let i = 0; i < 12; i++) A.put('b' + i, { rot: i * 30 - d.h });
    for (const n of ['bOneTail', 'bOne', 'bTwoTail', 'bTwo']) A.put(n);
    c.restore();
  },
  read: S => `heading ${String(Math.round(((S.air.hdg % 360) + 360) % 360) % 360).padStart(3, '0')}°` });

/* The display by the right knee repeats the pilot's navigation page, and runs
   off the same HSD switch as his. */
const ecmdOn = S => !!S.power && S.sw.hsdPower === 'on';
const EC = { x: 1690, y: 907.5, r: 116.5, sy: .947 };
const three = v => String(((Math.round(v) % 360) + 360) % 360).padStart(3, '0');
add('ecmd', RIGHT, { x: 1534, y: 760, w: 302, h: 266, name: 'NAV DISPLAY',
  data: S => !ecmdOn(S) ? { on: false } : { on: true, h: r1(((S.air.hdg % 360) + 360) % 360), tas: Math.round(S.air.tas) },
  draw: drawEcmd,
  read: S => ecmdOn(S) ? `heading ${three(S.air.hdg)}°, true airspeed ${Math.round(S.air.tas)} kt` : 'off' });

function drawEcmd(c, d) {
  c.beginPath();
  [[1540, 770], [1546, 764], [1796, 761], [1816, 787], [1816, 842], [1831, 882], [1831, 1010], [1822, 1021], [1553, 1023], [1541, 1012]]
    .forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
  c.closePath(); c.fillStyle = d.on ? '#000100' : '#050807'; c.fill(); c.clip();
  if (!d.on) return;
  beam(c, '#2a9131', 1.05, .8);
  c.save();
  c.translate(EC.x, EC.y); c.scale(1, EC.sy);
  const R = EC.r, NAMES = ['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'];
  const turned = (a, f) => { c.save(); c.rotate(a * Math.PI / 180); f(); c.restore(); };
  for (let a = 0; a < 360; a += 5) turned(a - d.h, () => {
    if (a % 30) return line(c, 0, -R, 0, -R + 12);
    line(c, 0, -R, 0, -R + 2.4); line(c, 0, -R + 10.8, 0, -R + 13.2);
    text(c, NAMES[a / 30], -1.3, -R + 3.7, { h: 6, w: 3.8, gap: 1.5, align: 'center', width: .95 });
  });
  for (const s of [-1, 1]) {                                                   // lubber lines, nose and tail
    const y = s * (R - 6.4);
    line(c, 0, y - 10.5, 11, y, 0, y + 10.5, -11, y, 0, y - 10.5);
  }
  turned(30 - d.h, () => line(c, -8, -R + 37, -8, -R + 22, 0, -R + 13.5, 8, -R + 22, 8, -R + 37));      // command heading
  turned(153 - d.h, () => { line(c, 0, -R + 14, 0, -R + 58); line(c, -4, -R + 20, 0, -R + 14, 4, -R + 20); line(c, 0, R - 14, 0, R - 58); });   // and course
  c.restore();
  const t = (s, x, y, o) => text(c, s, x, y, { h: 7.6, w: 4.8, gap: 1.7, width: 1.15, ...o });
  t('RNG', 1563, 771); t('000.', 1555.5, 782);
  t('DEST', EC.x, 883.8, { align: 'center' });
  t('W000/000', EC.x, 897.4, { align: 'center' });
  t('TAS' + String(d.tas).padStart(4, '0'), EC.x, 910.8, { align: 'center' });
  t('GS ' + String(d.tas).padStart(4, '0'), EC.x, 924.4, { align: 'center' });
}
