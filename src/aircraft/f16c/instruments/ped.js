/* ============================================================
   F-16C · THE CENTRE PEDESTAL
   The electronic HSI, and the lower halves of the angle of attack tape, the
   attitude indicator and the climb tape, which this photo cuts off at the top.

   The HSI's compass rose, with the course and bearing arrows on it, is cut out
   of the photo whole (tools/instruments/f16c/ped.json) and turned to the
   heading. The tapes and the ball have to show what was not in view, so their
   scales are drawn, on the photo's own background. All the spacings were
   measured in this photo, and what is further along each tape was taken from
   other DCS screenshots of the same dials.
   ============================================================ */
import { art } from './ped.art.js';

const RAD = Math.PI / 180, tenth = v => Math.round(v * 10) / 10;
const held = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };

/* ---------------- the lettering ----------------
   Engraved figures, one line wide. In a box 1 by 1, from its top left corner. */
const FIGURE = {
  0(c) { c.moveTo(0, .33); c.bezierCurveTo(0, -.11, 1, -.11, 1, .33); c.lineTo(1, .67); c.bezierCurveTo(1, 1.11, 0, 1.11, 0, .67); c.closePath(); },
  1(c) { c.moveTo(.5, 0); c.lineTo(.5, 1); },
  2(c) { c.moveTo(.05, .25); c.bezierCurveTo(.08, -.09, .95, -.09, .95, .27); c.bezierCurveTo(.95, .5, .3, .7, 0, 1); c.lineTo(1, 1); },
  3(c) { c.moveTo(.08, 0); c.lineTo(.92, 0); c.lineTo(.45, .4); c.bezierCurveTo(1.15, .38, 1.15, 1, .5, 1); c.quadraticCurveTo(.12, 1, 0, .8); },
  4(c) { c.moveTo(.62, 0); c.lineTo(0, .72); c.lineTo(1, .72); c.moveTo(.72, .44); c.lineTo(.72, 1); },
  5(c) { c.moveTo(.9, 0); c.lineTo(.16, 0); c.lineTo(.08, .45); c.bezierCurveTo(.4, .25, 1, .35, 1, .67); c.bezierCurveTo(1, 1.04, .35, 1.12, 0, .86); },
  6(c) { c.moveTo(.75, 0); c.bezierCurveTo(.3, .25, 0, .5, 0, .7); c.bezierCurveTo(0, 1.1, 1, 1.1, 1, .7); c.bezierCurveTo(1, .32, .2, .3, .03, .6); },
  N(c) { c.moveTo(0, 1); c.lineTo(0, 0); c.lineTo(1, 1); c.lineTo(1, 0); },
  E(c) { c.moveTo(1, 0); c.lineTo(0, 0); c.lineTo(0, 1); c.lineTo(1, 1); c.moveTo(0, .5); c.lineTo(.85, .5); },
  G(c) { c.moveTo(.95, .25); c.bezierCurveTo(.85, -.1, 0, -.12, 0, .4); c.lineTo(0, .62); c.bezierCurveTo(0, 1.1, 1, 1.12, 1, .7); c.lineTo(1, .55); c.lineTo(.55, .55); },
};
const ADVANCE = { 1: .55, '.': .36 };
/* centred on x, y; w and h are of one figure */
function figures(c, s, x, y, w, h, line) {
  const wide = [...s].reduce((a, ch) => a + (ADVANCE[ch] || 1) * w, 0) + (s.length - 1) * w * .24;
  c.lineWidth = line; c.lineCap = c.lineJoin = 'round';
  let at = x - wide / 2;
  for (const ch of s) {
    const own = (ADVANCE[ch] || 1) * w;
    if (ch === '.') { c.beginPath(); c.arc(at + own / 2, y + h / 2 - line * .1, line * .62, 0, 7); c.fill(); }
    else {
      c.save(); c.translate(at - (w - own) / 2, y - h / 2); c.scale(w, h);
      c.beginPath(); FIGURE[ch](c); c.restore();          // the path keeps its shape, the pen its width
      c.stroke();
    }
    at += own + w * .24;
  }
}
const bar = (c, x0, x1, y, w) => { c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); };

/* ---------------- the HSI ---------------- */
const HOME = 102, lit = S => !!S.gen;
const heading = S => String(Math.round((S.air.hdg % 360 + 360) % 360) || 360).padStart(3, '0') + '\u00b0';
const ehsi = {
  id: 'ehsi', view: 'ped', kind: 'inst', name: 'EHSI', x: 636, y: 272, w: 280, h: 272, art,
  data: S => ({ on: lit(S) ? 1 : 0, hdg: tenth(S.air.hdg) }), smooth: { hdg: 6 },
  draw(c, d, A) {
    A.face(d.on ? 'glass' : 'off');
    if (!d.on) return;
    A.put('mark', { rot: 180 });                          // the left hand mark, under the heading bug in the photo
    A.put('fixed');
    A.put('rose', { rot: HOME - d.hdg });
  },
  read: S => lit(S) ? 'heading ' + heading(S) : 'dark',
};

/* ---------------- the angle of attack tape ---------------- */
const WHITE = '#e2e0d8';
const AOA = {
  y: s => 23.2 + 19.75 * s - .2 * s * s,                  // s: degrees below the index
  mid: y => 482 + y * .07,
  zones: [[8.53, 11.17, '#dfd13c'], [11.17, 13.82, '#37a85a'], [13.82, 16.47, '#c93a4b']],
};
const aoa = {
  id: 'aoaPed', view: 'ped', kind: 'inst', deco: true, name: 'AOA', x: 420, y: 0, w: 126, h: 140, art,
  data: S => ({ a: tenth(held(S.air.aoa, -5, 32)) }), smooth: { a: 4 },
  draw(c, d, A) {
    A.face('aoa');
    c.save();
    path(c, [[450.4, 0], [515.4, 0], [522.7, 126], [521.8, 130], [518, 131.6], [459.4, 131.6]]); c.closePath(); c.clip();
    c.strokeStyle = c.fillStyle = WHITE;
    const at = (v, f) => { const y = AOA.y(d.a - v); c.save(); c.translate(AOA.mid(y), y); c.rotate(-.75 * RAD); f(c, y); c.restore(); };
    for (const [from, to, colour] of AOA.zones) {
      const y0 = AOA.y(d.a - to), y1 = AOA.y(d.a - from);
      if (y1 < 0 || y0 > 140) continue;
      const x0 = AOA.mid(y0), x1 = AOA.mid(y1);
      c.fillStyle = colour; path(c, [[x0 + 10.6, y0], [x0 + 32.4, y0 - .3], [x1 + 32.4, y1 - .3], [x1 + 10.6, y1]]); c.fill();
    }
    c.fillStyle = WHITE;
    for (let v = Math.ceil(d.a - 7); v <= d.a + 3; v++) at(v, c => {
      if (v % 5 === 0) {
        const s = String(Math.abs(v)), two = s.length > 1;
        bar(c, -32, two ? -11 : -10.6, 0, v ? 2.1 : 3.9); bar(c, two ? 11.5 : 10.4, 32, 0, v ? 2.1 : 3.9);
        figures(c, s, two ? .4 : 0, -.4, two ? 8 : 8.4, 17, 2.4);
      } else if (v > 0) bar(c, -10.8, 11, 0, 2);
      else { bar(c, -11, -2, 0, 2); bar(c, 2.4, 11, 0, 2); }
    });
    [['N', -1.57], ['E', -2.57], ['G', -3.55]].forEach(([s, v]) => at(v, c => figures(c, s, 19.8, -.4, 6.4, 11, 2.3)));
    /* the tape bends away at the bottom and the frame shades it */
    const g = c.createLinearGradient(0, 96, 0, 132);
    g.addColorStop(0, 'rgba(20,22,26,0)'); g.addColorStop(1, 'rgba(20,22,26,.28)'); c.fillStyle = g; c.fillRect(445, 96, 80, 40);
    c.restore();
    c.strokeStyle = 'rgba(12,13,15,.45)'; c.lineWidth = 1.6; path(c, [[447, 25], [521, 23.9]]); c.stroke();
    c.strokeStyle = '#dfdfde'; c.lineWidth = 2.5; path(c, [[444.8, 23.6], [523, 22.4]]); c.stroke();
  },
};

/* ---------------- the climb tape ----------------
   Dark on light going up, light on dark coming down, in thousands of feet a minute. */
const VVI = { y: s => 12.3 + 95.5 * s - 2.9 * s * s, l: 1019, r: 1082.6 }, INK = '#39434a';
const vvi = {
  id: 'vviPed', view: 'ped', kind: 'inst', deco: true, name: 'VVI', x: 1010, y: 0, w: 82, h: 130, art,
  data: S => ({ v: Math.round(held(S.air.vs, -6000, 6000) / 10) / 100 }), smooth: { v: 4 },
  draw(c, d, A) {
    A.face('vvi');
    const { l, r } = VVI, y = v => VVI.y(d.v - v);
    c.save();
    path(c, [[l, 0], [r - .2, 0], [r, 116], [r - 1.5, 120.4], [l + .4, 120.4]]); c.closePath(); c.clip();
    const edge = y(-.08);
    if (edge < 122) {                                     // the part below nought
      const top = Math.max(-2, edge), g = c.createLinearGradient(0, 0, 0, 120);
      g.addColorStop(0, '#50565d'); g.addColorStop(1, '#34373d');
      c.fillStyle = g; c.fillRect(l - 1, top, 1070.4 - l + 1, 126 - top);
      c.strokeStyle = 'rgba(52,62,70,.85)';
      for (let v = -.25; v > -6; v -= .5) if (y(v) > -3 && y(v) < 124) bar(c, 1070.4, r, y(v), 1.6);
      if (edge > -3) bar(c, 1070.4, r, edge, 1.6);
    }
    for (let i = Math.floor((d.v + .2) * 10); i >= (d.v - 1.4) * 10; i--) {
      if (Math.abs(i) > 60) continue;                     // the tape ends there, and a dive goes past it
      const v = i / 10, at = y(v), up = v > -.05, ink = up ? INK : WHITE;
      c.strokeStyle = c.fillStyle = ink;
      if (i === 0) {
        c.fillStyle = '#3b3f45'; c.beginPath(); c.roundRect(1047, at - 14, 19.4, 24, 2); c.fill();
        c.strokeStyle = c.fillStyle = WHITE; figures(c, '0', 1056.6, at - .4, 8.6, 17, 2.2);
      } else if (i % 5) {
        bar(c, l, l + 14.4, at, 1.9);
        if (i === 1) { bar(c, l, 1047, at, 1.5); bar(c, 1066, r, at, 1.5); }
      } else {
        const n = Math.abs(v), s = n < 1 ? '.5' : n === 1 ? '1' : n.toFixed(1);
        bar(c, l, l + 20.4, at, 3.9);
        figures(c, s, n < 1.2 ? 1057.4 : 1055.4, at - (v >= 2 ? 2.6 : 0), 9.2, 17.2, 2.6);
      }
    }
    if (edge < 122) {                                     // the shade the photo has in this corner, on the new part of the tape
      const g = c.createLinearGradient(1074, 0, r, 0);
      g.addColorStop(0, 'rgba(24,42,56,0)'); g.addColorStop(1, 'rgba(24,42,56,.45)'); c.fillStyle = g; c.fillRect(1074, Math.max(80, edge), 10, 44);
    }
    c.restore();
  },
};

/* ---------------- the attitude indicator ----------------
   A ball seen from in front. It is geared up, and not quite evenly: where the lines for
   every 5 degrees are on it, measured. */
const BALL = { x: 768.6, y: 12.6, r: 105.4, k: 104 / 105.4, lean: -1.2 };
const CLIMB = [0, 7.1, 16.2, 25, 34, 43, 53, 63, 73, 83], DIVE = [0, 10, 19.3, 28.3, 38, 46.5, 56, 65, 74, 83];
const onBall = p => { const t = p < 0 ? DIVE : CLIMB, k = Math.min(8.99, Math.abs(p) / 5), i = Math.floor(k); return Math.sign(p) * (t[i] + (t[i + 1] - t[i]) * (k - i)) * RAD; };
const SKY = '#7ea5b8', EARTH = '#634b4c', LINE = '#263441', CHALK = '#dccfca';
const adi = {
  id: 'adiPed', view: 'ped', kind: 'inst', deco: true, name: 'ADI', x: 655, y: 0, w: 230, h: 192, art,
  data: S => {
    const a = S.air, on = S.power;
    return { pitch: on ? tenth(held(a.pitch, -40, 40)) : 0, bank: on ? tenth(a.bank) : 0,
      /* one width of the needle is a degree and a half a second of turn */
      turn: on && a.tas > 40 ? tenth(held(1091 * Math.tan(held(a.bank, -80, 80) * RAD) / a.tas / 1.5 * 18, -33, 33)) : 0 };
  },
  smooth: { pitch: 6, bank: 6, turn: 5 },
  draw(c, d, A) {
    const { r } = BALL, th = onBall(d.pitch), S0 = Math.sin(th), C0 = Math.cos(th);
    A.face('turn'); A.put('turnN', { dx: d.turn, dy: -d.turn * .02 });
    c.save();
    c.translate(BALL.x, BALL.y); c.rotate(BALL.lean * RAD); c.scale(1, BALL.k);
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
    c.save();
    c.rotate(-d.bank * RAD);
    /* where a point of the ball is seen: latitude and longitude on it, in radians */
    const spot = (lat, lon) => [r * Math.cos(lat) * Math.sin(lon), r * (Math.cos(lat) * Math.cos(lon) * S0 - Math.sin(lat) * C0)];
    const arc = (lat, a, b) => { const p = []; for (let i = 0; i <= 16; i++) p.push(spot(lat, a + (b - a) * i / 16)); return p; };
    c.fillStyle = SKY; c.fillRect(-r - 2, -r - 2, 2 * r + 4, 2 * r + 4);
    c.fillStyle = EARTH; path(c, arc(0, -Math.PI / 2, Math.PI / 2)); c.arc(0, 0, r + 2, 0, Math.PI); c.closePath(); c.fill();
    c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let p = -45; p <= 45; p += 5) {
      const lat = onBall(p), [, y] = spot(lat, 0);
      if (Math.cos(lat) * C0 + Math.sin(lat) * S0 < .1) continue;       // round the back
      c.strokeStyle = c.fillStyle = p > 0 ? LINE : CHALK; c.lineWidth = p > 0 ? 1.2 : 1.7;
      if (!p) continue;
      const wide = px => Math.asin(Math.min(.98, px / r / Math.cos(lat))), far = wide(p % 10 ? 12.6 : 69), flat = Math.cos(lat) * C0 + Math.sin(lat) * S0;
      const word = (s, x) => { c.save(); c.translate(x, y); c.scale(1, Math.max(.3, Math.sqrt(flat))); c.font = `700 ${s.length > 1 ? 12.4 : 11}px Arial,Helvetica,Roboto,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, .4); c.restore(); };
      if (Math.abs(p) === 30) { path(c, arc(lat, -wide(58), -wide(25))); c.stroke(); path(c, arc(lat, wide(25), wide(58))); c.stroke(); path(c, arc(lat, -wide(11), wide(11))); c.stroke(); word('3', -18.5); word('0', 18.5); }
      else { path(c, arc(lat, -far, far)); c.stroke(); }
      if (p === -15) { word('DI', -20.5); word('VE', 22); }
      if (p === 15) { word('CLI', -22); word('MB', 22); }
    }
    const [, h] = spot(0, 0);
    c.strokeStyle = LINE; c.lineWidth = 1.5; path(c, [[0, -r * .82], [0, h]]); c.stroke();
    c.strokeStyle = CHALK; c.lineWidth = 2; path(c, [[0, h], [0, r * .82]]); c.stroke();
    c.restore();
    /* it is round, and it sits in a well */
    const s = c.createRadialGradient(8, -6, r * .3, 0, 0, r);
    s.addColorStop(0, 'rgba(14,18,24,0)'); s.addColorStop(.55, 'rgba(14,18,24,.08)'); s.addColorStop(.86, 'rgba(14,18,24,.26)'); s.addColorStop(1, 'rgba(14,18,24,.52)');
    c.fillStyle = s; c.fillRect(-r, -r, 2 * r, 2 * r);
    const e = c.createLinearGradient(-r, 0, r, 0);
    e.addColorStop(0, 'rgba(16,20,26,.5)'); e.addColorStop(.17, 'rgba(16,20,26,.12)'); e.addColorStop(.3, 'rgba(16,20,26,0)'); e.addColorStop(.74, 'rgba(16,20,26,0)'); e.addColorStop(.86, 'rgba(16,20,26,.1)'); e.addColorStop(1, 'rgba(16,20,26,.45)');
    c.fillStyle = e; c.fillRect(-r, -r, 2 * r, 2 * r);
    c.save(); c.rotate(-d.bank * RAD);
    /* the bank pointers do not follow the pitch */
    c.fillStyle = '#8c5953'; path(c, [[-8, r * .815], [8, r * .815], [27, r * .955], [27, r * 1.05], [-26, r * 1.05], [-26, r * .955]]); c.closePath(); c.fill();
    c.fillStyle = '#e4dcda'; path(c, [[-6.6, r * .84], [6.4, r * .84], [0, r * .985]]); c.closePath(); c.fill();
    c.fillStyle = '#a9c9d6'; path(c, [[-8, -r * .815], [8, -r * .815], [27, -r * .955], [27, -r * 1.05], [-26, -r * 1.05], [-26, -r * .955]]); c.closePath(); c.fill();
    c.fillStyle = '#dfe6e8'; c.strokeStyle = '#4b5a64'; c.lineWidth = 1; path(c, [[-6.6, -r * .84], [6.4, -r * .84], [0, -r * .985]]); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(12,14,18,.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r - .4, 0, 7); c.stroke();
    /* the wires that hold the little jet */
    c.strokeStyle = 'rgba(58,70,82,.66)'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    path(c, [[-74.5, 4], [-75.5, 13], [-81, 19], [-128, 47]]); c.stroke();
    path(c, [[74.5, 7], [75.5, 15], [81, 21], [128, 50]]); c.stroke();
    c.restore();
    A.put('wings');
  },
};

export const gauges = [ehsi, aoa, vvi, adi];
