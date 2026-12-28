/* ============================================================
   F-14B · TACTICAL INFORMATION DISPLAY
   The picture on the big round scope between the RIO's knees and,
   with HSD MODE in TID, on the pilot's HSD. Only the symbology is
   drawn here: whoever calls drawTid paints the glass under it.

   Two pages. While the NAV MODE selector is on an ALIGN position it
   is the alignment display: the clock, three ticks, and the caret on
   its way past them. Otherwise it is the tactical display, own ship
   at the foot of the scope and the tracks where they are, as seen
   from above.
   ============================================================ */
import { insCaret, insWeaponsReady, shotRange, picture, inbound, active, left, isStt, tee, circle, SEES } from '../systems.js';

const round1 = v => Math.round(v * 10) / 10 || 0;
const RAD = Math.PI / 180;

/* ---------------- what the radar is doing (the DDD wants it too) ---------------- */

/* tracks reach the scope in these; the two search modes draw on the DDD alone */
export const PICTURE = ['rws', 'twsman', 'twsauto', 'pdstt', 'pulsestt'];
export { isStt };
const isTws = S => S.sw.radarMode === 'twsman' || S.sw.radarMode === 'twsauto';

/* the best shot, as a part of the longest: from the bars on page 421 */
const BEST = .55;

/* bars to degrees of elevation covered, from the manual */
const BARS = { 1: 2.3, 2: 3.6, 4: 6.3, 8: 11.5 };

/* The track the antenna belongs to: the lock, or the hooked one, or none. */
export function subject(S) {
  const B = S.bvr;
  if (!B) return null;
  const all = picture(S);
  return all.find(c => c.id === B.sttLock) || all.find(c => c.id === B.hooked && c.tracked) || null;
}

/* Up or down to a contact, in degrees. Its height is in thousands of feet. */
const lookAt = (S, c) => Math.atan2(c.alt * 1000 - (S.air ? S.air.alt : 0), c.rng * 6076) / RAD;

/* Where the dish points. The scan runs its width at 80 degrees a second, steps
   up a bar at each end, and starts again from the bottom. On the ground, or in
   standby, nothing is transmitted and it sits still. */
export function antenna(S) {
  const B = S.bvr, lock = isStt(S) && subject(S);
  const seen = picture(S).filter(c => c.rng < SEES);
  const centre = seen.length ? seen.reduce((a, c) => a + lookAt(S, c), 0) / seen.length : 0;
  if (lock) return { az: lock.az, el: lookAt(S, lock), centre: lookAt(S, lock), half: 0, dir: 0 };
  if (S.sw.wcsMode !== 'xmt' || !B) return { az: 0, el: 0, centre, half: (BARS[S.sw.elBars] || 3.6) / 2, dir: 0 };
  const w = +S.sw.azScan || 20, bars = +S.sw.elBars || 2, cover = BARS[bars] || 3.6;
  const leg = 2 * w / 80, n = Math.floor(S.t / leg), at = S.t / leg - n, dir = n % 2 ? -1 : 1;
  const step = bars > 1 ? cover / 2 - cover * (n % bars) / (bars - 1) : 0;
  return { az: dir * (2 * at - 1) * w, el: centre + (bars > 1 ? -step : 0), centre, half: cover / 2, dir };
}

/* Miles from own ship, near the foot, to about the top of the scope, as the RANGE knob has it. */
export const tidRange = S => +S.sw.tidRange || 100;

/* ---------------- what is on it ---------------- */

/* Seen from the back seat the scope is dark until the WCS is up. From the front
   the same page is wanted while Jester looks after all that by himself. */
export const tidAlive = S => !!S.power && (!!S.rio.wcsUp || !S.rioSeat);

const aligning = S => S.rioSeat ? ['gnd', 'align', 'cva'].includes(S.sw.navMode)
  : !!S.ins.mode && S.ins.t < 9000 && !S.bvr;

/* the figures on the kneeboard, which are the ones the CAP takes */
const POS = { lat: '25 01 4', lon: '055 22 6' };
const three = v => String(((Math.round(v) % 360) + 360) % 360).padStart(3, '0');

export function tidData(S) {
  if (!tidAlive(S)) return { on: false };
  const B = S.bvr, R = S.rio, air = S.air || {}, own = !B && (air.ias || 0) < 60;
  const d = { on: true, page: aligning(S) ? 'align' : 'tac' };

  /* what is being typed goes to the buffer register at the top, digit by digit */
  const f = R.capField;
  d.buf = !f ? '' : { lat: 'L', lon: 'L', alt: 'AL', mag: 'VM' }[f] +
    ({ lat: { NE: 'N', SW: 'S' }, lon: { NE: 'E', SW: 'W' }, alt: { NE: ' +', SW: ' -' }, mag: { NE: ' +', SW: ' -' } }[f][R.capSign] || '') +
    ' ' + R.capDigits;
  /* the two readouts either side: own ship on the ground, else the hooked track */
  const sub = subject(S), known = k => !S.rioSeat || S.ins.mode === 'cva' || R.entered[k] || S.ins.complete;
  if (sub) { d.l = 'RA ' + Math.round(sub.rng); d.r = 'BR ' + three((air.hdg || 0) + sub.az); }
  else if (!own) { d.l = 'VM +1.7'; d.r = 'MH ' + three(air.hdg || 0); }
  else if (f === 'alt') { d.l = 'AL ' + (known('alt') ? '197' : '0'); d.r = ''; }
  else if (R.msg === 'magvar') { d.l = 'VM ' + (known('mag') ? '+1.7' : '+0.0'); d.r = 'MH ' + three(air.hdg || 0); }
  else { d.l = 'LN ' + (known('lat') ? POS.lat : '00 00 0'); d.r = 'LE ' + (known('lon') ? POS.lon : '000 00 0'); }

  if (d.page === 'align') {
    /* it opens on 0.7 and the clock takes over from there; past 9.9 it goes round */
    d.t = S.ins.mode ? Math.max(7, Math.floor(S.ins.t / 6)) % 100 : 7;
    d.at = Math.round(insCaret(S) * 500) / 500;
    d.dia = insWeaponsReady(S);
    d.dot = !!S.ins.complete;
    d.hs = !!S.ins.handset && !(!S.ins.handsetArmed && Math.floor(S.t * 2) % 2);
    return d;
  }

  const a = antenna(S), stt = isStt(S) && !!sub, up = !!B && !B.tidBlind && PICTURE.includes(S.sw.radarMode);
  d.range = tidRange(S);
  d.bank = round1(air.bank || 0);
  d.pitch = round1(air.pitch || 0);
  d.az = stt ? null : +S.sw.azScan || 20;
  d.strobe = stt ? round1(sub.az) : null;
  d.el = (a.centre < 0 ? '-' : '+') + Math.abs(a.centre).toFixed(1).padStart(4, '0');
  const reach = d.range * .6 * 6.076, tan = v => Math.tan((a.centre + v) * RAD);
  d.top = Math.max(0, Math.min(99, Math.round((air.alt || 0) / 1000 + reach * tan(a.half))));
  d.bot = Math.max(0, Math.min(99, Math.round((air.alt || 0) / 1000 + reach * tan(-a.half))));
  d.run = Math.floor(S.t * 6) % 180;
  d.run2 = B ? 405 : 0;
  const nav = S.sw.navMode;
  d.nav = nav === 'ahrs' || nav === 'imu' ? 'AH' : nav === 'ins' || S.ins.complete ? 'IN' : 'MV';
  d.trk = [];
  if (!B) return d;

  d.rate = up && sub ? Math.round(sub.kt / 10) * 10 : null;
  d.wpn = !B.armed ? '' : { gun: 'G', sw: 'SW', sp: 'SP' + (B.prepped ? left(S).length : ''), ph: 'PH' + (B.prepped ? left(S).length : '') }[B.weapon] || '';
  if (!up) return d;

  const [reachable, near] = B.weapon === 'ph' || B.weapon === 'sp' ? shotRange(B) : [0, 0];
  d.trk = picture(S).filter(c => c.tracked).map(c => {
    const s = inbound(S, c.id);
    const secs = v => (c.rng - v) / Math.max(60, c.kt) * 3600;
    /* the launch zone takes the velocity vector's place a minute before the
       track is in range, which is when the WCS brings it up by itself; it stays after the shot (422) */
    const zone = reachable && B.armed && (c.prio != null || B.sttLock === c.id || s) && secs(reachable) < 60;
    return { id: c.id, az: round1(c.az), rng: round1(c.rng), alt: Math.round(c.alt / 10), iff: c.iff,
             hook: B.hooked === c.id || B.sttLock === c.id, hot: !!s, no: !!c.noAttack, dir: Math.round(c.dir / 3) * 3,
             prio: isTws(S) && B.weapon === 'ph' ? c.prio : null,
             tti: s ? Math.ceil(s.tof - s.t) : null, off: !!(s && active(S, s) && Math.floor(S.t * 3) % 2),      // it flashes once the missile is active (419)
             zone: zone ? [reachable, reachable * BEST, near].map(v => Math.round(Math.max(-60, Math.min(180, secs(v))))) : null };
  });
  /* where to point the jet, and how far off it may be when the shot goes */
  const first = d.trk.filter(t => t.prio != null || B.sttLock === t.id);
  /* The middle of the ones queued up to be shot at. With one it is that track, and with
     one underneath it, it would read as the X of a track that is being lost. */
  const mid = first.length > 1 && isTws(S) ?  { az: round1(first.reduce((q, t) => q + t.az, 0) / first.length), rng: round1(first.reduce((q, t) => q + t.rng, 0) / first.length) } : null;
  if (mid) {
    const p = spot(mid, d.range);
    if (d.trk.every(t => { const q = spot(t, d.range); return Math.abs(q.x - p.x) > 13 || Math.abs(q.y - p.y) > 13; })) d.x = mid;
  }
  if (reachable && B.armed && first.length) {
    /* With a lock, the T and the circle of the VDI in the size they have here (418). In TWS AUTO only the square, to the side, and only while the
       front seat has its HUD in A/A (290, 421) */
    if (stt) { const q = 35 / circle(sub.rng, reachable), T = tee(sub.az, sub.el - (air.pitch || 0)); d.steer = { x: round1(T.x * q), y: round1(T.y * q), ase: 1, out: sub.rng < near ? 1 : 0 }; }
    else if (S.sw.radarMode === 'twsauto' && S.sw.masterMode === 'aa') d.steer = { x: round1(tee(mid ? mid.az : first[0].az, 0).x * .4), y: 0 };
  }
  return d;
}

/* ---------------- the lettering ---------------- */

/* This scope writes wide letters and square, narrow figures. 4 by 6, as in glyphs.js. */
const F = {
  A: ['060110304146', '0444'], B: ['000636454433', '0030413233', '0333'], D: ['00063645413000'], E: ['40000646', '0333'],
  G: ['4000064643', '4323'], H: ['0006', '4046', '0343'], I: ['2026'], L: ['000646'], M: ['0600234046'], N: ['06004640'],
  P: ['0600404303'], R: ['0600404303', '2346'], S: ['400003434606'], V: ['002640'], W: ['0006234640'],
  0: ['0040460600'], 1: ['2026'], 2: ['0040430306', '0646'], 3: ['00404606', '1343'], 4: ['000343', '4046'], 5: ['400003434606'],
  6: ['300006464303'], 7: ['00404246'], 8: ['0040460600', '0343'], 9: ['4303004046'],
  '+': ['0343', '2125'], '-': ['0343'], '.': ['2526'],
};

function write(c, str, x, y, { h = 9.5, align = 'left' } = {}) {
  const size = ch => ch === ' ' ? h * .5 : ch === '.' ? h * .2 : /[A-Z]/.test(ch) ? h * .92 : h * .66;
  const gap = h * .3, all = [...String(str)];
  const w = all.reduce((a, ch) => a + size(ch) + gap, -gap);
  x -= align === 'center' ? w / 2 : align === 'right' ? w : 0;
  c.beginPath();
  for (const ch of all) {
    const k = size(ch) / 4, v = h / 6;
    for (const s of F[ch] || []) for (let i = 0; i + 1 < s.length; i += 2) {
      const px = x + s[i] * k, py = y + s[i + 1] * v;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    x += size(ch) + gap;
  }
  c.stroke();
}

/* ---------------- the drawing ---------------- */

const DIM = '#2fa83c', BRIGHT = '#8df08a';
const SHIP = 146;                                   // own ship below the middle, scope radius 196
const across = range => 366 / range;                // pixels to a mile, from page 421

const spot = (t, range) => ({ x: t.rng * across(range) * Math.sin(t.az * RAD), y: SHIP - t.rng * across(range) * Math.cos(t.az * RAD) });

function pen(c, bright) {
  c.strokeStyle = c.fillStyle = bright ? BRIGHT : DIM;
  c.shadowColor = bright ? '#4fe85a' : '#1c8f2c';
  c.shadowBlur = bright ? 3 : 1.5;
  c.lineWidth = bright ? 1.5 : 1.15;
  c.lineCap = c.lineJoin = 'round';
}
const seg = (c, ...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.stroke(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

/* `top` is where the glass stops, for the scope whose top is cut off flat. */
export function drawTid(c, d, box, top) {
  if (!d || !d.on) return;
  const k = Math.min(box.w, box.h) / 392;
  c.save();
  if (top) { c.beginPath(); c.rect(box.x, top, box.w, box.h); c.clip(); }
  c.translate(box.x + box.w / 2, box.y + box.h / 2);
  c.scale(k, k);
  c.beginPath(); c.arc(0, 0, 193, 0, 7); c.clip();
  pen(c);
  if (d.l) write(c, d.l, -113, -151);
  if (d.r) write(c, d.r, 113, -151, { align: 'right' });
  if (d.buf) { pen(c, true); write(c, d.buf, 0, -132, { align: 'center' }); pen(c); }
  (d.page === 'align' ? align : tactical)(c, d);
  c.restore();
}

/* Tick to tick is a third of the way each time, whatever the clock says. */
function align(c, d) {
  const y = -104, tick = 82, first = -53;
  write(c, String(d.t).padStart(2, '0'), -134, y - 5, { align: 'center' });
  for (const i of [0, 1, 2]) seg(c, first + i * tick, y - 3.5, first + i * tick, y + 3.5);
  const x = d.at < 1 / 3 ? first - 60 + d.at * 180 : first + (d.at - 1 / 3) * 3 * tick;
  if (d.dia) { seg(c, x, y - 12, x + 6, y - 6, x, y, x - 6, y - 6, x, y - 12); if (d.dot) dot(c, x, y - 6, 1.5); }
  else seg(c, x - 5.5, y - 9.5, x, y - 3.5, x + 5.5, y - 9.5);
  if (d.hs) write(c, 'HS', first + tick / 2, y - 26, { align: 'center' });
}

function tactical(c, d) {
  /* horizon, with a gap in the middle of it */
  c.save();
  c.translate(0, 4); c.rotate(-d.bank * RAD); c.translate(0, Math.max(-120, Math.min(120, d.pitch * 3)));
  seg(c, -240, 0, -21, 0); seg(c, 21, 0, 240, 0);
  c.restore();

  c.beginPath(); c.arc(0, SHIP, 5.6, 0, 7); c.stroke();
  /* the edges of the scan, twenty miles to a dash; one strobe in a single target track */
  const px = across(d.range);
  c.save();
  c.setLineDash([20 * px, 20 * px]);
  for (const a of d.az === null ? [d.strobe] : [-d.az, d.az])
    seg(c, 0, SHIP, 460 * Math.sin(a * RAD), SHIP - 460 * Math.cos(a * RAD));
  c.restore();

  write(c, d.top, -144, -19, { align: 'center' });
  write(c, d.el, -144, -5, { align: 'center' });
  write(c, d.bot, -144, 9, { align: 'center' });
  write(c, d.run2, d.run2 ? -110 : -114, 53, { align: 'center' });
  write(c, String(d.run).padStart(3, '0'), 148, 17, { align: 'center' });
  if (d.rate != null) write(c, (d.rate < 0 ? '-' : '+') + Math.abs(d.rate), 142, -11, { align: 'center' });
  write(c, d.nav, 98, 66, { align: 'center' });
  if (d.wpn) { pen(c, true); write(c, d.wpn, 98, 81, { align: 'center' }); pen(c); }

  if (d.steer) {
    const { ase, out } = d.steer, x = Math.max(-150, Math.min(150, d.steer.x)), y = Math.max(-90, Math.min(90, d.steer.y));
    if (ase) { c.beginPath(); c.arc(0, 0, 35, 0, 7); c.stroke(); seg(c, -7, 0, 7, 0); seg(c, 0, -7, 0, 7); }
    if (out) { seg(c, -60, -60, 60, 60); seg(c, -60, 60, 60, -60); }             // nearer than the shortest shot: break away
    c.strokeRect(x - 3.5, y - 3.5, 7, 7);
  }
  if (d.x) { const p = spot(d.x, d.range); seg(c, p.x - 5, p.y - 5, p.x + 5, p.y + 5); seg(c, p.x - 5, p.y + 5, p.x + 5, p.y - 5); }
  d.trk.forEach(t => track(c, t, spot(t, d.range)));
}

/* A dot with half a shape over it: a staple is unknown, a caret hostile, a bow a
   friend. Tens of thousands of feet to the left, its place in the queue or the
   seconds its missile has left to the right. */
function track(c, t, { x, y }) {
  pen(c, t.hook || t.hot);
  dot(c, x, y, 1.5);
  if (t.iff === 'hostile') seg(c, x - 7, y + 2, x, y - 5.5, x + 7, y + 2);
  else if (t.iff === 'friendly') { c.beginPath(); c.arc(x, y, 7.6, Math.PI, 0); c.stroke(); }
  else seg(c, x - 7, y, x - 7, y - 8.5, x + 7, y - 8.5, x + 7, y);
  if (t.no) seg(c, x, y - 8.5, x, y + 8.5);
  else if (t.zone) {
    /* Page 418: along his way, the time until he is at the missile's shortest range, three minutes of it at the most. The longest range is a
       dot and the best a bar, both measured back from the far end: as each time runs out its mark goes off that end, the bar 8 seconds early. */
    const [out, best, min] = t.zone.map(v => v * 34.3 / 180);
    c.save(); c.translate(x, y); c.rotate((t.dir - 180) * RAD);
    if (min > 0) seg(c, 0, 0, 0, min);
    if (best > 0 && min - best > 4) c.fillRect(-1.4, min - best - 5, 2.8, 8);
    if (out > 0) dot(c, 0, min - out, 1.8);
    c.restore();
  } else seg(c, x, y, x + Math.sin(t.dir * RAD) * 22, y - Math.cos(t.dir * RAD) * 22);        // which way he goes
  write(c, t.alt, x - 9, y - 4, { align: 'right' });
  if (!t.off) { const n = t.tti ?? t.prio; if (n != null) write(c, n, x + 8.5, y - 4); }
}

/* ---------------- what can be hooked ---------------- */

/* On the glass, rather than off the end of the scale. */
const inside = p => Math.hypot(p.x, p.y) < 186 && p.y > -172;
export function tidHits(S, box) {
  const d = tidData(S);
  if (!d.on || !d.trk || !d.trk.length) return [];
  const k = Math.min(box.w, box.h) / 392;
  const seen = d.trk.map(t => ({ t, p: spot(t, d.range) })).filter(q => inside(q.p));
  return seen.map(({ t, p }) => {
    /* wound out, they crowd together: none may cover its neighbour */
    const room = Math.min(...seen.map(q => q.t === t ? 34 : Math.max(Math.abs(q.p.x - p.x), Math.abs(q.p.y - p.y))));
    const s = Math.round(Math.max(9, Math.min(34, room)) * k), name = S.bvr.contacts[t.id - 1].name;
    return { id: t.id, w: s, h: s, x: Math.round(box.x + box.w / 2 + p.x * k - s / 2), y: Math.round(box.y + box.h / 2 + (p.y - 2) * k - s / 2),
             label: `${name} · ${Math.round(t.rng)} nm · ${t.iff}${t.hook ? ' · hooked' : ''}` };
  });
}

/* The same page in words. */
export function tidWords(S) {
  const d = tidData(S);
  if (!d.on) return 'off';
  if (d.page === 'align') {
    const min = (S.ins.t / 60).toFixed(1);
    if (!S.ins.mode) return 'alignment page, waiting to start';
    return `aligning, ${min} min` + (d.dot ? ', full fine' : d.dia ? ', good enough for weapons' : d.at >= 1 / 3 ? ', past coarse' : '') +
      (S.ins.handset ? ', handset' : '');
  }
  if (!S.bvr) return 'tactical page' + (d.buf ? ', entering ' + d.buf : '');
  const mode = { pdsrch: 'PD search, returns on the DDD only', pulsesrch: 'pulse search, returns on the DDD only', rws: 'RWS',
                 twsman: 'TWS manual', twsauto: 'TWS auto', pdstt: 'PD STT', pulsestt: 'pulse STT' }[S.sw.radarMode] || '';
  if (S.bvr.tidBlind) return mode;
  const h = d.trk.find(t => t.hook), n = d.trk.length, off = n - d.trk.filter(t => inside(spot(t, d.range))).length;
  return `${mode}, ${d.range} nm scale, ${n} track${n === 1 ? '' : 's'}` + (off ? `, ${off} beyond the scale` : '') + (h ? `, ${S.bvr.contacts[h.id - 1].name} ${Math.round(h.rng)} nm` : '');
}
