/* ============================================================
   A-10C II · WHAT THE HUD WRITES
   One drawing of it for every photo it shows in. Its unit is a pixel of the picture it was measured on, page 252 of
   Chuck's guide, 29.8 of them to a degree, counted from the gun cross. The letters, the columns and the strokes are
   from there and from pages 279 to 286 (guns) and 383 to 388 (air to air).

     combiner({ id, view, name, deco, eye:{ x, y, k, lean }, edge, face, art })

   eye    the photo's pixel at the gun cross, photo pixels to a unit, and how far the photo leans, degrees clockwise.
          outside() takes the same, as camOf(eye), so that the ladder's horizon lies on the painted one.
   edge   the glass you see it through

   What is drawn is hudPicture(S) of the systems file, plain values. For the fight it holds, in degrees of the gun cross, x right and y up:
     seek     { x, y, state:'caged' | 'search' | 'lock', wide }  the Sidewinder's circle, always of one size; wide: it looks past the edge of the glass
     funnel   [[x, y, half], …] from near to far                its two lines: the middle, and half his wingspan there, level with your wings; null for none
     amil     { x, y }                                          the top of the air mass impact line: it points at the ground
     arc      [r, apart, long]                                  the strokes round the cross, for one who flies across you
     pac      0, 1 at the first detent, 2 while it fires
     pip      { x, y, far }                                     where rounds land, and how far that is, nm; null, and `none` 1, if that is nowhere on the ground
   ============================================================ */
import { addSky, outside } from '../../kit/outside.js';
import { MENU, MODE, dropAt, hudPicture, hudSays, skyFor } from '../systems.js';
import { HUDGREEN as INK, frame, line, path, ring, words } from './glass.js';

const RAD = Math.PI / 180;
/* the desert of Nevada, where the jet is parked: a DCS picture, tools/instruments/a10c2/desert.py */
addSky('desert', { src: 'assets/a10c2/desert-1.webp', w: 560, h: 918, up: 470, top: [38, 84, 132], foot: [140, 118, 88], haze: [186, 188, 186] });
export const PER = 29.8;                                                    // units to a degree
/* the window */
export const windows = o => outside({ sky: skyFor, ...o });
/* From where the lower photos are taken nobody is seen who flies ahead of you: only the country, level when you are level. So it is not called OUTSIDE, or the page would show its stick there */
export const country = o => ({ ...windows({ fight: () => null, ...o }), name: 'THE COUNTRY BELOW' });
export const camOf = e => ({ x: e.x, y: e.y, deg: PER * e.k, lean: e.lean || 0 });

const T = { w: 5.7, h: 9.8, p: 8.2, ink: INK, thick: 2, plain: true }, BIG = { ...T, w: 7, h: 12.8, p: 10.4, thick: 2.35 };
const L = { ...T, align: 'right' }, R = { ...T, align: 'left' };
const dot = (c, x, y, r = 1.3) => c.fillRect(x - r, y - r, 2 * r, 2 * r);
const seg = (c, pts, w = 2.3) => { c.strokeStyle = c.fillStyle = INK; c.lineWidth = w; pts.forEach(([x, y, X, Y]) => line(c, [x, y], [X, Y])); };

/* ---------------- the ladder, and where the jet goes ----------------
   The bars are the true horizon and the angles over the ground. They stand round the total velocity vector and turn about it.
   Under the horizon they are broken; the ends point at the horizon. */
function ladder(c, d) {
  c.save(); c.translate(0, -d.tvy * PER); c.rotate(-d.bank * RAD); c.lineCap = 'round';
  for (let a = -90; a <= 90; a += 5) {
    const y = -(a - d.fpa) * PER, s = String(Math.abs(a)).padStart(2, '0'), to = a > 0 ? 1 : -1;
    if (Math.abs(y) > 700) continue;
    if (!a) { seg(c, [[-67, y, -23, y], [23, y, 67, y]]); continue; }
    c.strokeStyle = INK; c.lineWidth = 2.3;
    for (const k of [-1, 1]) {
      if (a < 0) c.setLineDash([9, 5.4]);
      line(c, [k * 59, y], [k * 21, y]); c.setLineDash([]);
      line(c, [k * 59, y], [k * 59, y + to * 5]);
      words(c, s, k * 70, y + to * 2.6, T); c.strokeStyle = INK; c.lineWidth = 2.3;
    }
  }
  c.restore();
  if (!d.tvv || d.ias < 50) return;
  c.strokeStyle = INK; c.lineWidth = 2.3; const y = -d.tvy * PER;
  ring(c, 0, y, 9); seg(c, [[-20, y, -9, y], [9, y, 20, y], [0, y - 9, 0, y - 15]]);
}
/* the steerpoint: a square where it is, or at the side of the glass with how far round it is above it, and the miles below. d.spot: where on the glass, for one near by, on the ground */
function steerpoint(c, d) {
  const o = ((d.brg - d.hdg + 540) % 360) - 180, far = Math.abs(o) > 6, k = Math.sign(o) || 1, b = d.bank * RAD;
  const near = !far && d.spot, x = far ? k * 178 * Math.max(.3, Math.cos(b)) : near ? near.x * PER : (o * Math.cos(b)) * PER, y = far ? 4 : near ? -near.y * PER : -(d.tvy - d.fpa * Math.cos(b)) * PER;
  c.strokeStyle = INK; c.lineWidth = 2.2; c.strokeRect(x - 6.6, y - 6.6, 13.2, 13.2);
  if (far) { words(c, Math.round(Math.abs(o) / 10) * 10, x, y - 17.5, T); words(c, d.nm, x, y + 16.5, T); }
}
/* ---------------- the four gunsights ---------------- round where the rounds land; the ring is a degree and a half either way */
const four = (c, a, b) => seg(c, [[0, -a, 0, -b], [0, a, 0, b], [-a, 0, -b, 0], [a, 0, b, 0]]);
const SIGHTS = {
  ccip(c, d) {
    ring(c, 0, 0, 42.5); four(c, 42.5, 51);
    const ft = Math.min(12, d.pip.far * 6.076), end = ft / 12 * 360 * RAD;                                          // the bar unwinds to the figure of a clock: 5 o'clock is 5,000 ft
    ring(c, 0, 0, 37.5, -90, -90 + ft / 12 * 360); line(c, [37.5 * Math.sin(end), -37.5 * Math.cos(end)], [30 * Math.sin(end), -30 * Math.cos(end)]);
    if (d.pip.far < 3) seg(c, [[-21, -5.2, -21, 5.2], [21, -5.2, 21, 5.2]]);                                         // where to put one that drives across at 20 kt
    dot(c, 0, 0); dot(c, 0, 1 + 3 * Math.min(4, d.pip.far));                                                        // armour-piercing above, high explosive below: further out it falls shorter
    words(c, d.pip.far.toFixed(1), 0, 60, T);
  },
  cross(c, d) { four(c, 7.6, 17.6); seg(c, [[-5.6, -17.6, 5.6, -17.6]]); dot(c, 0, 0); words(c, d.pip.far.toFixed(1), 0, 25.5, T); },
  4812(c) { const y = dropAt(8000) * PER; ring(c, 0, 0, 42.5); four(c, 42.5, 51); for (const ft of [4000, 8000, 12000]) dot(c, 0, dropAt(ft) * PER - y); },
  wind(c) { four(c, 6.6, 18); dot(c, 0, 0); },
};
const AT = { 4812: 8000, wind: 4000 };                                      // these two do not know how far it is: they stay where rounds are at that range

function fight(c, d) {
  c.strokeStyle = c.fillStyle = INK; c.lineWidth = 2.3; c.lineJoin = 'round';
  if (d.none && !d.title) { words(c, 'CCIP', 0, 110.5, BIG); words(c, 'INVALID', 0, 129.5, BIG); }                     // where page 295 has CCRP INVALID
  if (d.mode === 'guns' && d.pip) {
    c.save(); c.translate(d.pip.x * PER, (AT[d.reticle] ? dropAt(AT[d.reticle]) : -d.pip.y) * PER); SIGHTS[d.reticle](c, d); c.restore();
  }
  if (d.mode !== 'aa') return;
  if (d.funnel) {
    c.save(); if (d.title) round(c, 'aa');
    for (const k of [-1, 1]) line(c, ...d.funnel.map(([x, y, h]) => [(x + k * h) * PER, -y * PER]));
    c.restore();
  }
  if (d.arc) { const [r, apart, long] = d.arc, n = apart > 30 ? 1 : 2; for (let i = -n; i <= n; i++) { const s = Math.sin(i * apart * RAD), q = Math.cos(i * apart * RAD); line(c, [(r - long / 2) * PER * s, (r - long / 2) * PER * q], [(r + long / 2) * PER * s, (r + long / 2) * PER * q]); } }
  if (d.amil) { const b = d.bank * RAD, x = d.amil.x * PER, y = -d.amil.y * PER; line(c, [x, y], [x + 14 * Math.sin(b), y + 14 * Math.cos(b)]); }
  if (d.seek) ring(c, d.seek.x * PER, -d.seek.y * PER, 13.3);
}

/* While the name of the mode stands there, nothing else is drawn where it is: pages 382 and 386 cut the ladder, the velocity vector and the funnel off round it */
function round(c, mode) { const w = MODE[mode].length * 5.2 + 10; c.beginPath(); c.rect(-900, -900, 1800, 1800); c.rect(-w, 92, 2 * w, 38); c.clip('evenodd'); }
function flying(c, d) {
  c.strokeStyle = c.fillStyle = INK; c.lineCap = 'round';
  c.save(); if (d.title) round(c, d.mode); else if (d.none) { c.beginPath(); c.rect(-900, -900, 1800, 1800); c.rect(-42, 100, 84, 40); c.clip('evenodd'); } ladder(c, d); c.restore();
  if (d.brg) steerpoint(c, d);
  if (d.mode !== 'nav') seg(c, [[-4.2, 0, 4.2, 0], [0, -4.2, 0, 4.2]], 2.6);                                           // the gun bore line
  if (d.mode !== 'aa') { c.lineWidth = 2.3; c.setLineDash([7.5, 6]); ring(c, 0, -59, 21.5); c.setLineDash([]); dot(c, 0, -59, 1); }      // the depressible pipper
  if (d.title) words(c, MODE[d.mode], 0, 111, BIG);
  /* left column: g, speed, radar height, the asterisk of the sensor of interest, what is chosen */
  words(c, d.g, -122, 38.5, L); words(c, d.ias, -122.5, 151, { ...BIG, align: 'right' }); words(c, 'R0', -122, 173, L); words(c, 'L', -141, 207, L);
  if (d.soi) words(c, '*', -124.6, 223, { ...L, w: 4.6, h: 6.4 });
  if (d.mode === 'guns') words(c, 'CM/' + d.rounds, -122, 260, L);
  else if (d.mode === 'aa') words(c, d.prof + '/' + d.rounds, -122, 260, L);
  words(c, d.q, -122, 281, L); if (d.pac) words(c, 'PAC-' + d.pac, -122, 302, L); words(c, d.arm, -122, 323, L); words(c, 'STPT', -122, 365.5, L);
  if (d.mode === 'aa' && d.wpn && d.left) { if (d.seek && d.seek.wide) words(c, 'FOV LIM', -122, 344, L); else { words(c, 'E', -180, 344, L); words(c, 'RDY', -122, 344, L); } }
  /* right column: height, flight path, radar height, steerpoint, time */
  words(c, d.alt, 167, 151.5, { ...BIG, align: 'right' }); words(c, Math.round(d.fpa) || 0, 157, 177.5, { ...BIG, align: 'right' });
  [d.radAlt + 'R', d.wp, d.nm + 'M/DTS', d.ttg + '/' + d.tot, d.time].forEach((s, i) => words(c, s, 124.5, 260 + i * 21.2, R));
  /* the heading along the bottom, in tens */
  c.save(); c.beginPath(); c.rect(-63, 316, 126, 24); c.clip(); c.fillStyle = INK;
  for (let t = Math.floor(d.hdg / 5) * 5 - 20; t <= d.hdg + 20; t += 5) { const x = (t - d.hdg) * 4.23; if (t % 10 === 0) { words(c, String(((t / 10 % 36) + 36) % 36).padStart(2, '0'), x, 328.5, T); c.fillStyle = INK; } c.fillRect(x - 1.1, 334, 2.2, 4.4); }
  c.restore();
  c.fillStyle = c.strokeStyle = INK; c.lineWidth = 1.8; line(c, [-5.8, 343.6], [5.8, 343.6]); path(c, [[0, 338.6], [-4, 342], [4, 342]]); c.fill();
  if (d.brg) { words(c, String(Math.round(d.brg)).padStart(3, '0'), 55.6, 346, R); c.lineWidth = 2; line(c, [43, 346], [48, 346]); path(c, [[51.5, 346], [46.5, 342.6], [46.5, 349.4]]); c.fill(); }
  fight(c, d);
}

/* ---------------- the test menus ---------------- a line at a time: x, y of its first letter */
const TEST = {
  ask: [['ENGAGE PREFLIGHT BIT YES', -118, 54]],
  run: [['PREFLIGHT BIT', -118, -11], ['TESTING', -118, 19]],
  done: [['PREFLIGHT BIT', -118, -11], ['TESTING COMPLETE', -118, 19], ['NO FAILURES FOUND', -118, 49], ['EXIT', -118, 107, 1]],
};
function menus(c, d) {
  if (d.test === 'menu') { words(c, 'GROUND BIT', -161, -21, R); MENU.forEach((t, i) => { words(c, i === 3 ? t + ' - WARNING NVM INFO WILL BE' : t, -161, 13 + i * 20.5, R); if (i === d.cur) words(c, '>', -178, 13 + i * 20.5, R); }); return; }
  (TEST[d.test] || []).forEach(([t, x, y, here]) => { words(c, t, x, y, R); if (here) words(c, '>', x - 17, y, R); });
  if (d.trim) words(c, 'CENTER YAW TRIM AND PRESS T.O. TRIM', -161, 82, R);
}

export function combiner(g) {
  const { x, y, k, lean = 0 } = g.eye;
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(g.edge),
    data: hudPicture,
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face);
      if (d.on) {
        path(c, g.edge); c.clip();
        c.shadowColor = 'rgba(110,240,130,.45)'; c.shadowBlur = 3;
        c.translate(x, y); c.rotate(lean * RAD); c.scale(k, k);
        (d.test ? menus : flying)(c, d);
      }
      c.restore();
    },
    read: hudSays,
  };
}
