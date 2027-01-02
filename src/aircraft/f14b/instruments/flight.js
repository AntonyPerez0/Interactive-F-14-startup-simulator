/* ============================================================
   F-14B · FLIGHT INSTRUMENTS
   The dials either side of the VDI, the two tapes either side of
   the HUD, and the back seat's copies of them. Every face, needle
   and drum is cut from the photo (tools/instruments/f14b/flight.json
   and flight-plates.py); this file only says where each one points.
   Angles are clockwise from the top, measured off the printed marks.
   ============================================================ */
import { scale } from '../../../core/glyphs.js';
import { art } from './flight.art.js';
import { steering } from './displays-nav.js';

const r1 = v => Math.round(v * 10) / 10;
const RAD = Math.PI / 180;

/* a piece kept on the bench: put its pivot at x, y */
const place = (A, name, x, y, o = {}) => {
  const s = art.sprites[name];
  if (s) A.put(name, { ...o, dx: x - s[6], dy: y - s[7] });
};
/* The lettering of a moving scale is kept as light on black and added to the
   glass, so the reflections stay still while the scale turns under them. It has
   to stay inside the face: added to nothing, the black would show. */
const ink = (c, x, y, r, fn) => clip(c, () => r.length ? c.rect(x, y, ...r) : c.arc(x, y, r, 0, 7), () => { c.globalCompositeOperation = 'lighter'; fn(); });
const clip = (c, path, fn) => { c.save(); c.beginPath(); path(); c.clip(); fn(); c.restore(); };
const wedge = (c, x, y, r0, r, a0, a1) => {
  c.arc(x, y, r, (a0 - 90) * RAD, (a1 - 90) * RAD);
  c.arc(x, y, r0, (a1 - 90) * RAD, (a0 - 90) * RAD, true);
  c.closePath();
};
/* A counter wheel in its window. The strips run 8 9 0 1 … 8 9 0 1, so there is
   always a neighbour to roll in; `mid` is where the current digit sits. */
const wheel = (c, A, name, at, cell, [x, y, w, h], mid) =>
  clip(c, () => c.rect(x, y, w, h), () => place(A, name, x, mid - (((at % 10) + 10) % 10 + 2.5) * cell));

/* What a dial remembers from one moment to the next. */
const memory = new WeakMap();
const recall = S => { let m = memory.get(S); if (!m) memory.set(S, m = {}); return m; };

/* ---------------- vertical speed ---------------- */
const VSI = scale([[-6000, 97.75], [-5000, 109], [-4500, 115.75], [-4000, 122.25], [-3500, 130.25], [-3000, 139], [-2500, 150.25],
  [-2000, 159.25], [-1500, 179], [-1000, 198.25], [-900, 204.25], [-800, 210.75], [-700, 216.75], [-600, 223], [-500, 229.25],
  [-400, 237.25], [-300, 245.25], [-200, 253.5], [-100, 261.75], [0, 269.25], [100, 276.25], [200, 283.5], [300, 290.5], [400, 297.5],
  [500, 305], [600, 312.25], [700, 319.75], [800, 327], [900, 334.25], [1000, 340.75], [1500, 360], [2000, 379], [2500, 388.5],
  [3000, 398], [3500, 407], [4000, 414.5], [4500, 421.5], [5000, 427.75], [5500, 433], [6000, 438.25]]);

/* ---------------- radar altimeter ---------------- */
const RALT = scale([[0, 0], [20, 8.75], [40, 17.25], [60, 25.5], [80, 33.75], [100, 41.75], [120, 49.75], [140, 57.75], [160, 65.75],
  [180, 73.5], [200, 81.25], [300, 120.25], [400, 160.75], [450, 167.5], [500, 173.75], [600, 186.75], [700, 199.25], [800, 212.25],
  [900, 225], [1000, 237.5], [1500, 247.25], [2000, 257], [3000, 277], [4000, 297], [4500, 307.25], [5000, 317.75]]);
const raltOn = s => s.power && s.sw.radAltKnob === 'on';
/* past the end of its scale it has lost the ground: the pointer goes behind its mask */
const raltLost = s => raltOn(s) && s.radalt.bitDone && s.air.alt - s.air.ground > 5000;

/* ---------------- airspeed and Mach ----------------
   The pointer reads the fixed scale outside up to 200 kt, then an inner scale
   the disc hides except through the window that goes round with the pointer.
   The Mach ring turns so that the same pointer reads Mach on it as well. */
const KNOTS = scale([[0, 0], [80, 22.25], [90, 29.3], [100, 36.75], [110, 44], [120, 51.25], [130, 59.3], [140, 67.5], [150, 75.5],
  [160, 83.5], [170, 91.75], [180, 99.75], [190, 108], [200, 116.5], [250, 155.5], [260, 163], [270, 170], [280, 176.5], [290, 183.25],
  [300, 190.5], [340, 212], [400, 235], [500, 266], [600, 291.7], [700, 313], [800, 332], [850, 340]]);
const MACH = scale([[.32, 104], [.4, 133.75], [.5, 164], [.6, 189.25], [.7, 211.25], [.8, 230.25], [.9, 248.25], [1, 265], [1.1, 280.25],
  [1.2, 295.5], [1.3, 308.75], [1.4, 321.6], [1.6, 341.4], [1.8, 357.75], [2, 374], [2.4, 405]]);
const asi = {
  data: s => ({ p: r1(KNOTS(s.air.ias)), ring: r1(KNOTS(s.air.ias) - MACH(s.air.mach)) }),
  smooth: { p: 6, ring: 6 },
  read: s => (s.air.ias < 40 ? 0 : Math.round(s.air.ias)) + ' kt' + (s.air.mach >= .3 ? ' · Mach ' + s.air.mach.toFixed(2) : ''),
  draw: (x, y, k, n, home) => (c, d, A) => {
    A.face(n.face);
    ink(c, x, y, 85.6 * k, () => {
      clip(c, () => wedge(c, x, y, 46 * k, 92 * k, 118.2, 343), () => A.put(n.ring, { rot: d.ring - home }));
      /* it goes out of sight under the mask, rather than being cut across a figure */
      for (let a = 343; a < 353; a += 2)
        clip(c, () => wedge(c, x, y, 46 * k, 92 * k, a, a + 2), () => A.put(n.ring, { rot: d.ring - home, alpha: (353 - a) / 12 }));
      clip(c, () => wedge(c, x, y, 20 * k, 45 * k, d.p - 32, d.p + 32), () => A.put(n.inner));
    });
    A.put(n.bugM); A.put(n.bugK);
    place(A, n.needle, x, y, { rot: d.p - 180 });             // photographed pointing straight down
  },
};

/* ---------------- barometric altimeter ---------------- */
const roll = v => Math.floor(v) + Math.max(0, (v % 1) * 10 - 9);      // a slow drum turns over as the one below comes round
const alt = {
  data: s => { const a = Math.max(0, Math.round(s.air.alt)); return { a, stby: !s.power }; },
  read: s => Math.round(s.air.alt).toLocaleString('en-US') + ' ft · 29.92' + (s.power ? '' : ' · STBY'),
  draw: n => (c, d, A) => {
    A.face(n.face);
    if (d.stby) place(A, n.stby, ...n.flag);
    const t = d.a / 1000;
    wheel(c, A, n.thou, Math.floor(d.a / 1e4) + Math.max(0, (d.a % 1e4) / 100 - 99), n.cell, n.ten, n.mid);
    wheel(c, A, n.thou, Math.floor(t) + Math.max(0, (d.a % 1000) / 100 - 9), n.cell, n.one, n.mid);
    wheel(c, A, n.hund, d.a / 100, n.cell, n.hun, n.mid2);
    place(A, 'altNeedle', ...n.hub, { rot: d.a * .36, sx: n.k, sy: n.k });
  },
};

/* ---------------- standby attitude ---------------- */
const sai = {
  data: sw => s => {
    const up = s.sw[sw] === 'erect' && s.power;
    return { p: up ? r1(Math.max(-55, Math.min(55, s.air.pitch))) : 0, b: up ? r1(s.air.bank) : 0, off: !up };
  },
  read: sw => s => {
    if (s.sw[sw] !== 'erect') return 'caged, OFF flag';
    if (!s.power) return 'no power, OFF flag';
    const p = Math.round(s.air.pitch), b = Math.round(s.air.bank);
    return (p ? Math.abs(p) + '° nose ' + (p > 0 ? 'up' : 'down') : 'level') + (b ? ' · ' + Math.abs(b) + '° ' + (b > 0 ? 'right' : 'left') + ' bank' : '');
  },
  draw: (n, x, y, r, u, tag, shade) => (c, d, A) => {
    A.face(n.face);
    clip(c, () => c.arc(x, y, r, 0, 7), () => {
      const a = -d.b * RAD, q = d.p * u;
      place(A, n.ball, x - Math.sin(a) * q, y + Math.cos(a) * q, { rot: -d.b });
      /* the drum curves away under the bezel */
      const g = c.createRadialGradient(x, y, r * .8, x, y, r);
      g.addColorStop(0, 'rgba(12,15,20,0)'); g.addColorStop(.8, 'rgba(12,15,20,.1)'); g.addColorStop(1, 'rgba(12,15,20,.55)');
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (shade) shade(c);
    });
    place(A, n.wings, ...n.at);
    if (d.off) place(A, n.flag, ...tag);
  },
};

/* ---------------- compass card and bearing pointers ---------------- */
/* The station is where the HSD has it. Told as so far off the nose, and without
   ever jumping from one side of the tail to the other. */
function tacan(s) {
  const n = s.power ? steering(s) : null;
  if (!n || n.tacan === null) return { rel: null, nm: null };
  const m = recall(s), rel = n.tacan - s.air.hdg;
  m.rel = rel + 360 * Math.round(((m.rel ?? 0) - rel) / 360);
  return { rel: r1(m.rel), nm: Math.round(n.tacRng) };
}
const north = h => ((Math.round(h) % 360) + 359) % 360 + 1;
/* The card is slaved to the platform: without power it stays where it stopped. */
function card(s) {
  const m = recall(s);
  if (s.power || s.air.ias > 30) m.hdg = s.air.hdg;
  return r1(m.hdg ?? s.air.hdg - 23);
}
const bdhi = {
  data: s => { const t = tacan(s); return { h: card(s), t: t.rel ?? -7, nm: t.nm }; },
  smooth: { h: 3, t: 2.5 },
  read: s => { const t = tacan(s); return String(north(card(s))).padStart(3, '0') + '°' + (t.nm === null ? ' · no TACAN' : ' · TACAN ' + t.nm + ' nm'); },
  draw: (n, home) => (c, d, A) => {
    A.face(n.face);
    ink(c, ...n.glass, () => {
      A.put(n.card, { rot: home - d.h });
      if (d.nm !== null) [100, 10, 1].forEach((p, i) => {
        const y = n.dme[1] + i * n.cell;
        wheel(c, A, n.wheel, Math.floor(d.nm / p) % 10, n.cell, [n.dme[0], y - n.cell / 2 + .7, n.cell * .7, n.cell - 1.6], y);
      });
    });
    A.put(n.adf);
    place(A, n.tacan, ...n.hub, { rot: d.t });
  },
};

/* ---------------- clock: 08:15 when the run starts ---------------- */
const START = (8 * 60 + 15) * 60;
const clock = {
  data: s => ({ t: Math.floor(s.t || 0) }),
  read: s => { const t = START + Math.floor(s.t || 0), two = v => String(Math.floor(v) % 60).padStart(2, '0'); return two(t / 3600 % 24) + ':' + two(t / 60) + ':' + two(t); },
  draw: (n, x, y, dim) => (c, d, A) => {
    A.face(n.face);
    const t = START + d.t;
    for (const [name, a] of [[n.hour, t / 120], [n.min, Math.floor(t / 5) * .5], [n.sec, t % 60 * 6]])
      place(A, name, x, y, { rot: a % 360, alpha: dim ? .62 - .33 * Math.cos(a * RAD) : 1 });
  },
};

/* ---------------- the pilot's panel ---------------- */
export const gauges = [
  { id:'inVsi', view:'front', kind:'inst', x:304, y:274, w:130, h:130, name:'VERTICAL SPEED', art,
    data: s => ({ a: r1(VSI(s.air.vs)) }), smooth:{ a:4 },
    read: s => { const v = Math.round(s.air.vs / 50) * 50; return v ? (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('en-US') + ' ft/min' : '0 ft/min'; },
    draw(c, d, A) { A.face('vsi'); A.put('vsiNeedle', { rot: d.a - 101.1 }); } },

  { id:'inAsi', view:'front', kind:'inst', x:462, y:218, w:178, h:178, name:'AIRSPEED / MACH', art,
    data: asi.data, smooth: asi.smooth, read: asi.read,
    draw: asi.draw(550.8, 306.7, 1, { face:'asi', ring:'mach', inner:'knots', bugM:'asiBugM', bugK:'asiBugK', needle:'asiNeedle' }, 0) },

  { id:'inAlt', view:'front', kind:'inst', x:447, y:431, w:176, h:176, name:'ALTIMETER', art,
    data: alt.data, read: alt.read,
    draw: alt.draw({ face:'alt', hub:[535.2, 518.8], k:1, thou:'thou', hund:'hund', stby:'stby', cell:16,
      ten:[471, 511.3, 13, 16], one:[487.4, 511.3, 13, 16], hun:[506, 499.6, 14, 39.2], mid:519.3, mid2:520.6, flag:[478.3, 476] }) },

  { id:'ndRadalt', view:'front', kind:'inst', x:236, y:435, w:180, h:180, name:'RADAR ALTIMETER', art,
    data: s => { const on = raltOn(s), lost = raltLost(s); return { a: on && !lost ? r1(RALT(s.radalt.value)) : 0, on, lost, bit: on && !s.radalt.bitDone }; },
    read: s => !raltOn(s) ? 'OFF' : raltLost(s) ? 'above 5,000 ft, OFF flag' : Math.round(s.radalt.value).toLocaleString('en-US') + ' ft',
    draw(c, d, A) {
      A.face('ralt');
      if (!d.on || d.lost) place(A, 'raltOff', 325.5, 568.5);
      if (d.bit) {                                           // the self-test lamp
        const g = c.createRadialGradient(361, 525, 0, 361, 525, 8);
        g.addColorStop(0, 'rgba(150,255,170,.95)'); g.addColorStop(.4, 'rgba(60,220,100,.75)'); g.addColorStop(1, 'rgba(40,200,80,0)');
        c.fillStyle = g; c.fillRect(352, 516, 18, 18);
      }
      const b = d.on ? 8.75 : -6;                            // the low altitude index, on the knob
      place(A, 'asiBugM', 325.5 + 81 * Math.sin(b * RAD), 524.5 - 81 * Math.cos(b * RAD), { rot: b + 13.5, sx:.7, sy:.7 });
      if (d.lost) clip(c, () => wedge(c, 325.5, 524.5, 0, 46.5, -40, 0), () => place(A, 'raltNeedle', 325.5, 524.5, { rot: -21.2 }));
      else place(A, 'raltNeedle', 325.5, 524.5, { rot: d.a });
    } },

  { id:'inSai', view:'front', kind:'inst', x:1274, y:293, w:118, h:118, name:'STANDBY ATTITUDE', art,
    data: sai.data('stbyAdi'), smooth:{ p:7, b:7 }, read: sai.read('stbyAdi'),
    draw: sai.draw({ face:'sai', ball:'ball', wings:'wings', flag:'saiOff', at:[1333.7, 351.6] }, 1332.7, 351.4, 48.3, 1.325, [1285.5, 322.5]) },

  { id:'inBdhi', view:'front', kind:'inst', x:1269, y:438, w:176, h:176, name:'BEARING / HEADING', art,
    data: bdhi.data, smooth: bdhi.smooth, read: bdhi.read,
    draw: bdhi.draw({ face:'bdhi', glass:[1356.5, 526, 84.7], card:'card', adf:'adf', tacan:'tacan', hub:[1356.8, 527], wheel:'dme', dme:[1383.2, 515.4], cell:15 }, 98.67) },

  { id:'inG', view:'front', kind:'inst', x:1467, y:730, w:103, h:103, name:'ACCELEROMETER', art,
    data: s => {
      const m = recall(s), g = s.air.g;                      // the two tell-tales stay at the most and the least it has seen
      m.hi = Math.max(m.hi ?? 2.28, g); m.lo = Math.min(m.lo ?? .46, g);
      return { g: Math.round(g * 100) / 100, hi: Math.round(m.hi * 100) / 100, lo: Math.round(m.lo * 100) / 100 };
    }, smooth:{ g:5, hi:5, lo:5 },
    read: s => s.air.g.toFixed(1) + ' g · max ' + (recall(s).hi ?? 2.28).toFixed(1),
    draw(c, d, A) {
      A.face('g');
      const at = g => 267.1 + (Math.max(-5, Math.min(10, g)) - 1) * 22.5;
      for (const g of [d.lo, d.hi, d.g]) place(A, 'gTail', 1522.2, 780.9, { rot: at(g) });
      for (const g of [d.lo, d.hi, d.g]) place(A, 'gNeedle', 1522.2, 780.9, { rot: at(g) });
    } },

  { id:'inClock', view:'front', kind:'inst', x:1465, y:864, w:104, h:104, name:'CLOCK', art,
    data: clock.data, read: clock.read, draw: clock.draw({ face:'clock', hour:'hour', min:'min', sec:'sec' }, 1516.7, 915.7) },

  { id:'inAoa', view:'front', kind:'inst', x:584, y:20, w:44, h:156, name:'ANGLE OF ATTACK', art,
    data: s => ({ u: s.power || s.air.ias > 60 ? Math.round(Math.max(0, Math.min(30, s.air.aoa)) * 20) / 20 : 0 }), smooth:{ u:6 },
    read: s => (s.power || s.air.ias > 60 ? s.air.aoa.toFixed(1) : '0') + ' units',
    draw(c, d, A) {
      A.face('aoa');
      const top = 170.5 - d.u * 4.683;
      clip(c, () => c.rect(600, top, 11, 180 - top), () => A.put('aoaBar', { sy: (176 - top) / 30 }));
      A.put('aoaRef');                                       // the on-speed bar is printed on the glass
    } },

  { id:'inSweep', view:'front', kind:'inst', x:1282, y:14, w:69, h:167, name:'WING SWEEP', art,
    data: s => {
      const thumb = s.power && s.cadcReset && (s.sw.sweepThumb === 'aft' ? 68 : s.sw.sweepThumb === 'bomb' && 55), w = s.sw.wingSweep;
      return { now: r1(s.sweep), cmd: w === 'oversweep' ? 75 : w === 'detent' && thumb ? thumb : 20, mode: sweepMode(s) };
    }, smooth:{ cmd:4 },
    read: s => s.sweep.toFixed(0) + '°, ' + sweepMode(s),
    draw(c, d, A) {
      A.face('sweep');
      const y = SWEEP(d.now);
      clip(c, () => c.rect(1296, y, 14, 180 - y), () => A.put('swpBar', { sy: (176 - y) / 134 }));
      clip(c, () => c.rect(1282, 14, 30, 164), () => place(A, 'swpCmd', 1295, SWEEP(d.cmd)));
      place(A, 'swpPrg', 1287, SWEEP(20));
      ink(c, 1335, 16, [13.5, 161], () => place(A, 'flag' + d.mode, 1342.3, WINDOW[d.mode]));
    } },
];

const SWEEP = scale([[20, 25], [25, 40.2], [30, 56.3], [35, 72.1], [40, 88], [45, 103.3], [50, 118.2], [55, 132.6], [60, 146.6], [68, 166.4], [75, 176.5]]);      // oversweep is off the foot of the printed scale
const WINDOW = { OFF:28.5, AUTO:57.5, MAN:94, EMER:130.5, OVER:164.5 };

/* The flag says who has the wings. Off the detent it is the emergency handle, and it
   still is once the handle is stowed, until MASTER RESET. */
function sweepMode(s) {
  if (!s.power) return 'OFF';
  if (s.sw.wingSweep !== 'detent' || !s.cadcReset) return s.sweep > 70 ? 'OVER' : 'EMER';
  /* in BOMB the guide's pictures have the flag at MAN (360, 369) */
  return s.sw.sweepThumb === 'aft' || s.sw.sweepThumb === 'bomb' ? 'MAN' : 'AUTO';
}

/* ---------------- approach indexer ----------------
   Three lamps on the left of the windshield frame, worked by angle of attack with the
   wheels down in the air. Slow, on speed, fast, and two together in between. Switched
   for the carrier it flashes for as long as the hook is still up. */
const indexer = s => {
  const u = s.air.aoa;
  if (!s.power || s.sw.gearHandle !== 'down' || s.air.alt - s.air.ground < 5) return [0, 0, 0];
  return [u > 15.5, u >= 14 && u <= 16, u < 14.5].map(Number);
};
const warn = s => s.sw.hookBypass === 'carrier' && s.sw.hookHandle !== 'down';
gauges.push({ id:'inIndexer', view:'front', kind:'inst', x:168, y:139, w:48, h:102, name:'APPROACH INDEXER',
  data: s => { const on = !warn(s) || (s.t || 0) % .7 < .4; const [g, a, r] = indexer(s); return { g: on * g, a: on * a, r: on * r }; },
  read: s => {
    const [g, a, r] = indexer(s);
    return !(g || a || r) ? 'dark' : (g && a ? 'slightly slow' : r && a ? 'slightly fast' : g ? 'slow' : r ? 'fast' : 'on speed') + (warn(s) ? ', flashing: hook is up' : '');
  },
  draw(c, d) {
    const lamp = (rgb, fn) => {
      c.lineCap = 'butt';
      c.shadowColor = `rgba(${rgb},.9)`; c.shadowBlur = 7 * c.getTransform().a;
      c.strokeStyle = `rgb(${rgb})`; c.lineWidth = 4.6; fn();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.4; fn();      // the filament, through the lens
    };
    const bars = (y0, y1, wide, thin) => { for (const q of [-1, 1]) { c.beginPath(); c.moveTo(194.3 + q * wide, y0); c.lineTo(194.3 + q * thin, y1); c.stroke(); } };
    if (d.g) lamp('60,235,95', () => bars(153, 172, 10.5, 3.2));
    if (d.a) lamp('255,178,40', () => { for (const a of [0, Math.PI]) { c.beginPath(); c.arc(194.3, 191.4, 7.4, a + .2, a + Math.PI - .2); c.stroke(); } });
    if (d.r) lamp('255,58,44', () => bars(211, 230, 3.2, 10.5));
  } });

/* ---------------- the back seat, in each photo it is in ---------------- */
const shadow = c => {                                         // the canopy rail shades the left of this one
  const g = c.createLinearGradient(372, 338, 404, 348);
  g.addColorStop(0, 'rgba(8,10,11,.8)'); g.addColorStop(.35, 'rgba(8,10,11,.55)'); g.addColorStop(1, 'rgba(8,10,11,0)');
  c.fillStyle = g; c.fillRect(364, 302, 88, 90);
};
const hose = c => { c.rect(1390, 454, 160, 139.5); c.rect(1390, 593, 48, 20); c.rect(1513, 593, 40, 20); };   // the oxygen hose hangs in front

for (const v of ['rioC', 'rioR']) gauges.push(
  { id:'inSai_' + v, view:v, kind:'inst', x:353, y:291, w:109, h:110, name:'STANDBY ATTITUDE', art,
    data: sai.data('rioStbyAdi'), smooth:{ p:7, b:7 }, read: sai.read('rioStbyAdi'),
    draw: sai.draw({ face:'rSai', ball:'rBall', wings:'rWings', flag:'rSaiOff', at:[407.2, 347.3] }, 407.2, 345.8, 41, 1.162, [365.8, 320.8], shadow) },
  { id:'inAsi_' + v, view:v, kind:'inst', x:261, y:432, w:151, h:152, name:'AIRSPEED / MACH', art,
    data: asi.data, smooth: asi.smooth, read: asi.read,
    draw: asi.draw(336.5, 508, 1 / 1.186, { face:'rAsi', ring:'rMach', inner:'rKnots', bugM:'rBugM', bugK:'rBugK', needle:'rAsiNeedle' }, -83.5) },
  { id:'inAlt_' + v, view:v, kind:'inst', x:453, y:432, w:151, h:151, name:'ALTIMETER', art,
    data: alt.data, read: alt.read,
    draw: alt.draw({ face:'rAlt', hub:[528.7, 507.4], k:.85, thou:'rThou', hund:'rHund', stby:'rStby', cell:14,
      ten:[473.4, 500.2, 12, 14.6], one:[487.4, 500.2, 12, 14.6], hun:[503.3, 490, 12, 33.4], mid:507.6, mid2:506.7, flag:[480.4, 470.3] }) });

/* The back seat's clock and BDHI, made the same way as the pilot's so that the two
   always agree. */
for (const v of ['rioL', 'rioC']) gauges.push(
  { id:'inBdhi_' + v, view:v, kind:'inst', x:1390, y:454, w:160, h:159, name:'BEARING / HEADING', art,
    data: bdhi.data, smooth: bdhi.smooth, read: bdhi.read,
    draw(c, d, A) { clip(c, () => hose(c), () => rioBdhi(c, d, A)); } },
  { id:'inClock_' + v, view:v, kind:'inst', x:1267, y:348, w:104, h:95, name:'CLOCK', art,
    data: clock.data, read: clock.read, draw: clock.draw({ face:'rClock', hour:'rHour', min:'rMin', sec:'rSec' }, 1318.6, 390.9, true) });

const rioBdhi = bdhi.draw({ face:'rBdhi', glass:[1469.5, 533.5, 74.7], card:'rCard', adf:'rAdf', tacan:'rTacan', hub:[1470.5, 533], wheel:'rDme', dme:[1496, 522.2], cell:13.4 }, 300.6);
