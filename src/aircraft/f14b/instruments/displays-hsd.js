/* ============================================================
   F-14B · HSD, NAV PAGE
   The compass rose the pilot steers by. The RIO has the same picture
   on his ECMD, so it is drawn about a centre and a radius: 1 here is
   one pixel on the pilot's, whose rose is 140 across the ticks.

   Two of its pages: destination steering, and TACAN steering, which is
   what you land on. The range is in whole miles on the first and in
   tenths on the second, as in the jet.
   ============================================================ */
import { text, line } from '../../../core/glyphs.js';
import { steering, turn, wrap, landing, RUNWAY } from './displays-nav.js';

const RAD = Math.PI / 180;
const r1 = v => Math.round(v * 10) / 10 || 0;
const pad = (v, n) => String(Math.round(v)).padStart(n, '0');

export function hsdNav(S) {
  const s = steering(S), h = S.air.hdg;
  if (landing(S)) {
    /* how far to the side the course line lies: five degrees to a dot, two dots a side */
    const off = s.tacan === null ? 0 : Math.asin(Math.sin((s.tacan - RUNWAY) * RAD)) / RAD;
    return {
      hdg: r1(wrap(h)), crs: r1(turn(RUNWAY - h)), set: pad(RUNWAY, 3), tac: s.tacan === null ? null : r1(turn(s.tacan - h)),
      rng: s.tacan === null ? '' : s.tacRng.toFixed(1).padStart(5, '0'),
      dev: s.tacan === null ? null : r1(Math.max(-12, Math.min(12, off))), from: Math.abs(turn((s.tacan ?? 0) - RUNWAY)) > 90,
    };
  }
  return {
    hdg: r1(wrap(h)), dest: r1(turn(s.dest - h)), cmd: r1(turn(s.cmd - h)),
    tac: s.tacan === null ? null : r1(turn(s.tacan - h)),
    rng: pad(s.rng, 3), wind: 'W' + pad(s.wind.from, 3) + '/' + pad(s.wind.kt, 3), tas: pad(s.tas, 4), gs: pad(s.gs, 4),
  };
}

export const hsdWords = S => {
  const s = steering(S), way = v => pad(v % 360, 3);
  if (landing(S)) return `TACAN steering, heading ${way(wrap(S.air.hdg))}, course ${way(RUNWAY)}` +
    (s.tacan === null ? ', no TACAN' : `, station ${way(s.tacan)} at ${s.tacRng.toFixed(1)} nm`);
  return `NAV, heading ${way(wrap(S.air.hdg))}, DEST ${way(s.dest)} at ${pad(s.rng, 1)} nm` +
    (s.tacan === null ? ', no TACAN' : `, TACAN ${way(s.tacan)}`) + `, ground speed ${pad(s.gs, 1)}`;
};

const LETTER = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
const FINE = '#226a28', BOLD = '#298830';

const put = (c, str, x, y, h, w, adv) => text(c, str, x + .15, y, { h, w: w - .35, gap: adv - w + .35, width: 1.3 });

/* The figures on the rose. A one is only a stroke, and takes half the room. */
function mark(c, str) {
  const wide = ch => ch === '1' ? .8 : 5.4;
  let x = -[...str].reduce((a, ch) => a + wide(ch) + 2.1, -2.1) / 2;
  for (const ch of str) {
    if (ch === '1') line(c, x + .4, -134.6, x + .4, -126);
    else text(c, ch, x, -134.6, { h: 8.6, w: 5.2, width: 1.25 });
    x += wide(ch) + 2.1;
  }
}

export function drawNav(c, d, cx, cy, k = 1) {
  c.save();
  c.translate(cx, cy); c.scale(k, k);
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = FINE;
  c.lineWidth = 1.2;
  c.shadowColor = 'rgba(40,150,50,.5)'; c.shadowBlur = .9 * c.getTransform().a;

  /* the rose, a hair wider than it is tall */
  c.save(); c.scale(1.009, 1);
  for (let m = 0; m < 360; m += 5) {
    c.save();
    c.rotate((m - d.hdg) * RAD);
    if (m % 30) line(c, 0, -139.5, 0, m % 10 ? -127.5 : -121.5);
    else {
      line(c, 0, -140, 0, -137.4); line(c, 0, -123.8, 0, -121.2);
      c.strokeStyle = BOLD;
      mark(c, LETTER[m] || String(m / 10));
    }
    c.restore();
  }
  c.restore();

  /* the lubber marks: a cut diamond, top and bottom, always there */
  for (const y of [-129.6, 129]) {
    c.beginPath();
    [[-2.5, -12.6], [2.5, -12.6], [12.4, -2], [12.4, 2], [2.5, 12.6], [-2.5, 12.6], [-12.4, 2], [-12.4, -2]]
      .forEach(([x, q], i) => c[i ? 'lineTo' : 'moveTo'](x, y + q));
    c.closePath(); c.stroke();
  }
  /* the ADF bug, parked at three o'clock because nobody is listening to it */
  line(c, 97, -9.5, 111.5, -9.5, 122.5, 0, 111.5, 9.5, 97, 9.5);

  /* course to the destination, or the one set: head and tail, with the middle left out */
  c.save();
  c.rotate((d.dest ?? d.crs) * RAD);
  line(c, 0, -61, 0, -117.4); line(c, -3.6, -108.5, 0, -117.4, 3.6, -108.5);
  line(c, 0, 62.5, 0, 119);
  if (d.set) {
    for (const x of [-71, -35.5, 35.5, 71]) { line(c, x, -14, x, -4); line(c, x, 4, x, 14); line(c, x - 5.4, 0, x + 5.4, 0); }
    if (d.dev !== null) {
      /* the bar is the course line itself; its head points along the course until the station is behind you */
      const x = d.dev * 7.1, q = d.from ? -1 : 1;
      line(c, x, -39, x, 39); line(c, x - 3.6, -30 * q, x, -39 * q, x + 3.6, -30 * q);
    }
  }
  c.restore();
  /* the heading that will hold it */
  c.save();
  c.rotate((d.cmd ?? d.crs) * RAD);
  line(c, -9.2, -156, 0, -142.8, 9.2, -156);
  c.restore();
  if (d.tac !== null) {
    c.save();
    c.rotate(d.tac * RAD);
    c.beginPath(); c.moveTo(0, -160.5); c.lineTo(6.8, -150); c.lineTo(-6.8, -150); c.closePath(); c.stroke();
    line(c, 0, 149.5, 0, 163.5); line(c, -7, 156.5, 7, 156.5);
    c.restore();
  }

  c.strokeStyle = BOLD;
  put(c, 'RNG', -151.8, -171, 9.3, 5.7, 8.8);
  if (d.set) {
    /* tens and units of a mile, the dot, and the tenths after it */
    put(c, d.rng.slice(0, 3), -160.3, -157.6, 10, 6, 8.8); put(c, d.rng.slice(4), -129.4, -157.6, 10, 6, 8.8); line(c, -132.4, -148.4, -132.3, -148.2);
    put(c, 'CRS', 130, -171, 9.3, 5.7, 8.8); put(c, d.set, 130, -157.6, 10, 6, 8.8);
    put(c, 'IN', -7.4, 164, 9.5, 5.6, 8);
    /* the jet, seen from above */
    c.strokeStyle = FINE;
    line(c, -16.5, 0, 16.5, 0); line(c, 0, -15.5, 0, 20); line(c, -4, 20, 4, 20);
    c.restore();
    return;
  }
  put(c, d.rng, -160.3, -157.6, 10, 6, 8.8); line(c, -132.4, -148.4, -132.3, -148.2);
  put(c, 'DEST', -14.6, -29.8, 9.5, 5.6, 8);
  put(c, d.wind, -29.4, -13.4, 10.2, 5.8, 7.45);
  put(c, 'TAS', -31.2, 3.6, 9.5, 5.6, 8.4); put(c, d.tas, -4.6, 3.4, 10.2, 5.9, 8.8);
  put(c, 'GS', -27.2, 20.6, 9.5, 5.6, 8.6); put(c, d.gs, -7.2, 20.4, 10.2, 5.9, 8.8);
  c.restore();
}
