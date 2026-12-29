/* ============================================================
   F-4E · THE GLASS
   What is drawn with light and shows in more than one photo: the picture on the two
   radar scopes, the radar warning scope and the words on its buttons, the warning light
   panel, and any other lamp with a word on it. A photo gives the corners of the thing;
   it is drawn on a flat sheet of its own and laid into them.

   The photos were taken in the air with everything alight. Whatever is lit in one of them
   has to be taken off for a cold jet: `face` is a cut-out of the clean glass, laid down
   first. Without one a patch of the glass's own colour does it, which is right for the
   scopes and the button caps: they are flat and nearly black. `clean`: the photo has nothing
   lit in it to begin with, as the one called fight.
   ============================================================ */
import { radarPicture, rwrPicture } from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GREEN = '#2fdc62', AMBER = '#e8b04c', RED = '#e2453c', BLUE = '#4fb9e6', WHITE = '#f3e7b6';
/* three corners of a flat sheet w by h, in the photo: top left, top right, bottom left */
const onto = (c, [[x, y], [rx, ry], [bx, by]], w, h) => c.transform((rx - x) / w, (ry - y) / w, (bx - x) / h, (by - y) / h, x, y);
const frame = pts => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X))), y = Math.max(0, Math.floor(Math.min(...Y)));
  return { x, y, w: Math.min(W, Math.ceil(Math.max(...X))) - x, h: Math.min(H, Math.ceil(Math.max(...Y))) - y }; };
const four = ([a, b, d]) => [a, b, d, [b[0] + d[0] - a[0], b[1] + d[1] - a[1]]];
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
/* narrow capitals, as they are printed on the caps */
function print(c, word, x, y, px, ink, most) {
  c.save(); c.translate(x, y); c.scale(.8, 1); c.font = `700 ${px}px Arial,Helvetica,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = ink; c.shadowColor = ink; c.shadowBlur = 3; c.fillText(word, 0, 0, most / .8); c.restore();
}
/* a patch with soft edges: what is under it goes, and no edge of it shows. `ink` may be two colours, left and right */
function dab(c, x, y, w, h, ink, soft = 4) {
  if (Array.isArray(ink)) { const s = c.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, ink[0]); s.addColorStop(1, ink[1]); ink = s; }
  c.save(); c.fillStyle = ink; c.globalAlpha *= .45;
  for (let i = 0; i <= soft; i++) { c.beginPath(); c.roundRect(x - soft + i, y - soft + i, w + 2 * (soft - i), h + 2 * (soft - i), soft + 2); c.fill(); }
  c.globalAlpha /= .45; c.beginPath(); c.roundRect(x, y, w, h, 2); c.fill();
  c.restore();
}

/* ---------------- letters made of strokes ----------------
   as both scopes write them: on a grid 2 wide and 4 high */
const STROKES = {
  0: [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0]], 1: [[.4, .8, 1, 0, 1, 4]], 2: [[0, 0, 2, 0, 2, 2, 0, 2, 0, 4, 2, 4]], 3: [[0, 0, 2, 0, 2, 4, 0, 4], [.4, 2, 2, 2]], 4: [[0, 0, 0, 2, 2, 2], [2, 0, 2, 4]],
  5: [[2, 0, 0, 0, 0, 2, 2, 2, 2, 4, 0, 4]], 6: [[2, 0, 0, 0, 0, 4, 2, 4, 2, 2, 0, 2]], 7: [[0, 0, 2, 0, 1, 4]], 8: [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0], [0, 2, 2, 2]], 9: [[2, 2, 0, 2, 0, 0, 2, 0, 2, 4, 0, 4]],
  '-': [[0, 2, 2, 2]], S: [[2, 0, 0, 0, 0, 2, 2, 2, 2, 4, 0, 4]], R: [[0, 4, 0, 0, 2, 0, 2, 2, 0, 2], [.8, 2, 2, 4]], L: [[0, 0, 0, 4, 2, 4]],
};
/* x, y is the middle of the word; w and h of one letter */
function strokes(c, s, x, y, w, h, slashed) {
  const step = w * 1.55, x0 = x - step * (s.length - 1) / 2 - w / 2;
  [...s].forEach((ch, i) => {
    for (const p of STROKES[ch] || []) { c.beginPath(); for (let k = 0; k < p.length; k += 2) c[k ? 'lineTo' : 'moveTo'](x0 + i * step + p[k] * w / 2, y - h / 2 + p[k + 1] * h / 4); c.stroke(); }
    if (slashed && ch === '0') line(c, [x0 + i * step, y + h / 2], [x0 + i * step + w, y - h / 2]);
  });
}

/* ============================================================
   THE RADAR SCOPES
   radarScope({ id, view, seat:'front'|'rear', name, corners, clip, glass, face, art })
   The sheet is 480 by 480, the grid from 92 to 374. `clip` is the outline of the glass that
   can be seen, in photo pixels, if something stands in front of it, and `glass` its colour.
   ============================================================ */
/* measured in the two photos: the grid that is alight in them falls exactly on this one */
export const SCOPE = {
  scope: { corners: [[791.2, 450.2], [1047, 450.2], [791.2, 716.2]], glass: 'rgb(9,10,12)' },
  fight: { corners: [[825, 365], [987.2, 365.4], [826, 534.4]], clean: true },
  wscope: { corners: [[687, 273.6], [1028.8, 234.6], [730.2, 626.4]], glass: 'rgb(11,11,11)',
    clip: [[700, 338], [738, 274], [812, 262], [984, 252], [1030, 300], [1055, 506], [1044, 556], [1026, 580], [1000, 594], [868, 598], [820, 593], [778, 577], [745, 556], [722, 532], [712, 500]] },
};
/* Measured on 34 of the guide's pictures: the level lines are fifths of the range, so nought is one gap under the lowest and the full range one over
   the top one. Azimuth is the same in WIDE and NARROW: 4.1 of the sheet to a degree. MID is the middle of the circle, both ways */
const MID = 236.5, X = az => clamp(MID + az * 4.1, 26, 448), Y = (nm, range) => 468 - Math.min(1, nm / range) * 470;
function grid(c, d) {
  c.strokeStyle = '#22b04c'; c.lineWidth = 2.4;
  if (d.shape === 'ppi') {                                 // a fan with its point at the bottom
    for (const a of [-60, -30, 0, 30, 60]) line(c, [236, 374], [236 + Math.sin(a * RAD) * 300, 374 - Math.cos(a * RAD) * 300]);
    for (const r of [94, 188, 282]) { c.beginPath(); c.arc(236, 374, r, -150 * RAD, -30 * RAD); c.stroke(); }
    return;
  }
  for (const y of [92, 187.5, 280, 374]) line(c, [67, y], [398, y]);
  line(c, [108, 65], [108, 403]); line(c, [358, 65], [358, 403]);
  line(c, [236, 25], [236, 187]); line(c, [236, 280], [236, 448]);
}
/* a handful of numbers that are always the same: the clutter must not change at every frame */
const speck = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
function picture(c, d) {
  grid(c, d);
  c.lineCap = 'round';
  const at = ([az, nm]) => d.shape === 'ppi' ? [236 + nm / d.range * 300 * Math.sin(az * RAD), 374 - nm / d.range * 300 * Math.cos(az * RAD)] : [X(az), Y(nm, d.range)];
  const posts = (x, y, h = 6.5) => { c.lineWidth = 4; for (const s of [-12.5, 12.5]) line(c, [x + s, y - h], [x + s, y + h]); }, INK = '#8bffb0';
  /* ground returns, more of them with the gain up. In a lock the antenna stares at him: only what lies along his line, up and down. Guide pages 328 and 710 */
  if (d.noise && d.mode === 'lock') {
    c.fillStyle = '#1fbf52'; const x = X(d.az);
    for (let i = 0; i < 6 * d.noise; i++) { c.globalAlpha = .35 + .5 * speck(i + 900); c.fillRect(x - 9 + 6 * speck(i), 452 - speck(i + 500) ** 2 * 90, 14, 2.4); }
    c.globalAlpha = 1;
  } else if (d.noise) {
    c.fillStyle = '#1fbf52';
    for (let i = 0; i < 70 * d.noise; i++) { const u = speck(i), v = speck(i + 500); c.globalAlpha = .35 + .5 * speck(i + 900); c.fillRect(80 + u * 300, 452 - v * v * 170, 3 + 7 * speck(i + 300), 2.6); }
    c.globalAlpha = 1;
  }
  c.strokeStyle = '#3fe87a'; c.lineWidth = 4;
  if (d.level) { c.save(); c.translate(236, 236 + d.pitch * 4); c.rotate(-d.bank * RAD); line(c, [-210, 0], [-61, 0]); line(c, [62, 0], [213, 0]); c.restore(); }
  { const y = 240 - clamp(d.elev, -60, 60) * 2.25; line(c, [456, y], [470, y]); }
  c.lineWidth = 3.4;
  { const s = String(d.range); strokes(c, s, d.range < 10 ? 155 : 155.7 - 6.25 * (s.length - 1), 42.5, 10.5, 17); }
  if (d.mode === 'search') {
    const t = d.sweep < 20 ? d.sweep : 40 - d.sweep, x = X(d.half * (t / 10 - 1));       // the beam, there and back
    c.lineWidth = 1.6; c.globalAlpha = .5; if (d.shape === 'b') line(c, [x, 92], [x, 440]); c.globalAlpha = 1;
    /* an echo is wider the nearer he is for the setting */
    if (d.rng) { const [u, v] = at([d.az, d.rng]), w = d.range > 25 ? 12 : 22, h = d.range > 25 ? 4 : 7; c.fillStyle = INK; c.fillRect(u - w / 2, v - h / 2, w, h); }
    posts(...at(d.cur));
  }
  /* straight ahead only: what is there stands on the middle line. Guide page 653 */
  if (d.mode === 'cage') { posts(...at(d.cur)); if (d.rng) { c.fillStyle = INK; c.fillRect(MID - 9, Y(d.rng, d.range) - 4, 18, 8); } }
  /* the search that locks by itself: three upright strips, one after the other, and its mark at the foot. Guide page 656 */
  if (d.mode === 'caa') { const x = X(d.bar); posts(x, 462, 5.5); c.lineWidth = 3.4; line(c, [x - 12.5, 463], [x + 12.5, 463]); }
  if (d.mode === 'lock') {
    strokes(c, d.number, 301, 42.5, 10.5, 17);
    const [x, y] = at([d.az, d.rng]);
    posts(x, y); c.fillStyle = INK; c.fillRect(x - 9, y - 3.5, 18, 7);
    c.lineWidth = 4; if (d.marks) for (const nm of d.marks) { const my = Y(nm, d.range); line(c, [x - 23, my], [x + 23, my]); }      // furthest shot, and no escape
    const r = d.circle, cx = MID + d.dot[0], cy = MID - d.dot[1];
    c.beginPath(); c.arc(MID, MID, r, 0, 7); c.stroke();
    c.fillStyle = '#7dffa6'; c.beginPath(); c.roundRect(cx - 7, cy - 7, 14, 14, 4); c.fill();
  }
}
const TELLS = { standby: 'grid only, radar in standby', search: 'searching', cage: 'looking straight ahead', caa: 'searching up and down, locks by itself' };
const says = d => !d.on ? 'dark' : `${d.range} nm, ` + (d.mode === 'lock' ? `locked at ${d.rng.toFixed(1)} nm, ` + (Math.hypot(...d.dot) < d.circle ? 'dot in the circle' : 'dot outside the circle')
  : TELLS[d.mode] + (d.rng ? `, contact at ${d.rng.toFixed(0)} nm` : ''));
export function radarScope(g) {
  const s = { ...SCOPE[g.view], ...g };
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(s.clip || four(s.corners).map(([x, y], i) => [x + (i % 2 ? 8 : -8), y + (i > 1 ? 8 : -8)])),
    data: S => radarPicture(S, g.seat),
    draw(c, d, A) {
      c.save();
      if (s.clip) { c.beginPath(); s.clip.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip(); }
      if (g.face) A.face(g.face);
      else if (s.clip) { c.fillStyle = s.glass; c.fillRect(0, 0, W, H); }
      else if (!s.clean) { const f = four(s.corners); dab(c, f[0][0] + 6, f[0][1] + 6, f[1][0] - f[0][0] - 12, f[2][1] - f[0][1] - 12, s.glass, 10); }
      if (d.on) { onto(c, s.corners, 480, 480); c.shadowColor = 'rgba(40,230,110,.55)'; c.shadowBlur = 5; picture(c, d); }
      c.restore();
    },
    read: S => says(radarPicture(S, g.seat)),
  };
}

/* ============================================================
   THE RADAR WARNING SCOPE
   rwrScope({ id, view, name, corners, glass, wipe, face, art })
   The sheet is 480 by 480 with the middle of the glass in the middle and its rim at 230. The
   white rings and lines are printed on the glass and are in the photo. `wipe` lists what else
   green is burned in, as boxes on the sheet, and `mend` where the line under it starts again. That is good
   enough from the seat and shows when you lean in: a `face` of the clean glass is better.
   ============================================================ */
export const RWR = {
  fight: { corners: [[1303.6, 270.7], [1474.8, 270.1], [1312.2, 441.9]], clean: true },
  scope: { corners: [[1558.5, 277.5], [1837.1, 273.3], [1587.1, 545.3]], glass: 'rgb(44,63,76)', print: 'rgb(140,152,158)' },
  wfront: { corners: [[1461.5, 514.6], [1668.9, 502], [1476.1, 706.4]], glass: 'rgb(25,36,40)', print: 'rgb(118,130,132)', mend: 346, wipe: [[203, 352, 74, 58, ['rgb(47,58,68)', 'rgb(35,41,42)']], [196, 414, 92, 49, ['rgb(28,40,41)', 'rgb(26,34,35)']]] },
  wky: { corners: [[583.5, -135], [846, -135], [590.7, 130]], glass: 'rgb(42,48,38)', print: 'rgb(188,186,160)', mend: 398, wipe: [[198, 394, 90, 32, ['rgb(45,51,41)', 'rgb(41,47,37)']], [198, 428, 90, 32, ['rgb(58,63,51)', 'rgb(50,56,44)']], [425, 220, 42, 60, 'rgb(36,42,33)']] },
};
const TICKS = [[240, 193, 240, 215], [194, 240, 217, 240], [264, 240, 289, 240], [264, 241, 264, 229]];
function reticle(c, s) {                                   // the green marks off, the print they stood on back
  dab(c, 190, 235, 32, 10, s.glass, 3); dab(c, 259, 234, 34, 18, s.glass, 3); dab(c, 235, 189, 10, 30, s.glass, 3);
  c.strokeStyle = s.print; c.lineWidth = 1.7;
  line(c, [186, 240], [200, 240]); line(c, [280, 240], [294, 240]); line(c, [240, 186], [240, 200]);
  for (const a of [0, 180, 270]) { c.beginPath(); c.arc(240, 240, 40, (a - 16) * RAD, (a + 16) * RAD); c.stroke(); }
}
/* the signs as they stand on guide pages 735 and 736, measured there: a MiG-21 is a flat triangle on a foot */
const SIGNS = {
  fighter: [[[-16, 2], [0, -13], [16, 2], [-16, 2]], [[0, 2], [0, 8]], [[-6.5, 14], [0, 7], [6.5, 14], [-6.5, 14]]],
  sa2: [[[-7.5, -8], [-6, -13], [-1, -15], [4, -14.4], [7, -10.6], [6.6, -6], [3, -1], [-7.5, 14.5], [8, 14.5]]],
  search: [[[7.5, -10], [4, -14.4], [-3, -14.4], [-7, -10.5], [-6, -4.5], [0, -.6], [6, 3.6], [7.4, 9.4], [3.6, 14.4], [-4, 14.4], [-7.6, 10]]],
};
const WHAT = { fighter: 'fighter', sa2: 'SA-2', search: 'search radar' };
export function rwrScope(g) {
  const s = { ...RWR[g.view], ...g };
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(four(s.corners)),
    data: rwrPicture,
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face);
      onto(c, s.corners, 480, 480);
      if (!g.face && !s.clean) {
        for (const [x, y, w, h, ink] of s.wipe || []) dab(c, x, y, w, h, ink || s.glass, 6);
        if (s.wipe) { c.strokeStyle = s.print; c.lineWidth = 2; line(c, [240, s.mend], [240, 468]); }
        if (!d.on) reticle(c, s);
      }
      if (d.on && !(d.test && d.blink)) {
        c.strokeStyle = '#1fe03a'; c.fillStyle = '#1fe03a'; c.lineWidth = 3.4; c.shadowColor = 'rgba(30,224,58,.5)'; c.shadowBlur = 4;
        for (const [a, b, x, y] of TICKS) line(c, [a, b], [x, y]);
        (d.list || []).forEach((t, i) => {
          const r = 210 * t.out, x = 240 + Math.sin(t.brg * RAD) * r, y = 240 - Math.cos(t.brg * RAD) * r;
          SIGNS[t.is].forEach(P => line(c, ...P.map(([u, v]) => [x + u, y + v])));
          /* finer than the sign, as on guide page 735: the circle just fits into the diamond, and with thick lines the two are one blot */
          c.save(); c.lineWidth = 2.5; c.shadowBlur = 0;
          if (t.guides) { c.beginPath(); c.arc(x, y, 20.6, 0, 7); c.stroke(); }
          if (!i) line(c, [x, y - 29.5], [x + 29.5, y], [x, y + 29.5], [x - 29.5, y], [x, y - 29.5]);
          c.restore();
          if (!i) { strokes(c, String((t.brg % 360 + 360) % 360).padStart(3, '0'), 244, 445, 16.5, 29, true); }
        });
      }
      c.restore();
    },
    read(S) {
      const d = rwrPicture(S);
      return !d.on ? 'dark' : d.test ? 'self-test, flashing' : d.list.length ? d.list.map(t => `${WHAT[t.is]}${t.guides ? ', guiding a missile,' : ''} at ${String((t.brg % 360 + 360) % 360).padStart(3, '0')}°`).join(', ') : 'nothing about';
    },
  };
}

/* ---------------- the words on its ten buttons ----------------
   rwrKeys({ id, view, name, corners, cap, face, art }): two rows of five, on a sheet 500 by 220. A key is
   96 by 90. The lower row starts at 130. `cap` is the colour of a dark key. */
export const KEYS = {
  fight: { corners: [[1260, 533.4], [1444.5, 531.4], [1261.5, 614.6]], clean: true },
  scope: { corners: [[1485.9, 727.9], [1778.4, 722.9], [1495.4, 856.5]], cap: 'rgb(28,29,32)' },
  wfront: { corners: [[826.5, 429.4], [1096.5, 424.9], [826, 546.2]], cap: ['rgb(24,25,28)', 'rgb(22,23,26)', 'rgb(23,24,27)', 'rgb(20,21,24)', 'rgb(21,22,25)', ['rgb(104,104,98)', 'rgb(48,47,45)'], 'rgb(70,70,68)', ['rgb(62,61,59)', 'rgb(40,42,42)'], 'rgb(23,24,27)', 'rgb(24,25,28)'] },
  engine: { corners: [[1042, -115], [1363, -97], [1047, 26]], cap: 'rgb(27,28,31)' },
};
/* key, height on it, word, when: `any` for as long as it has power */
const WORDS = [[0, 71, 'OPEN'], [2, 71, 'H', 1], [5, 71, 'TGT SEP'], [7, 71, 'UNKNOWN'], [9, 17, 'SYSTEM'], [9, 71, 'POWER']];
const LIT_IN_PHOTO = [[0, 58, 27], [2, 55, 31], [5, 57, 28], [7, 57, 28], [9, 3, 27], [9, 57, 28]];
export function rwrKeys(g) {
  const s = { ...KEYS[g.view], ...g }, key = i => [i % 5 * 100, i > 4 ? 130 : 0], cap = i => Array.isArray(s.cap) ? s.cap[i] : s.cap;
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(four(s.corners)),
    data: S => { const d = rwrPicture(S); return { on: d.on, test: d.test || 0, blink: d.blink || 0, search: d.search || 0, launch: d.launch || 0 }; },
    draw(c, d, A) {
      c.save();
      if (g.face) A.face(g.face);
      onto(c, s.corners, 500, 220);
      if (!g.face && !s.clean) for (const [i, y, h] of LIT_IN_PHOTO) { const [kx, ky] = key(i); dab(c, kx + 6, ky + y, 84, h - 1, cap(i), 3); }
      if (d.on && !(d.test && d.blink)) {
        const say = (i, y, word, ink = GREEN, bars) => { const [kx, ky] = key(i);
          print(c, word, kx + 48, ky + y, 20, ink, 84);
          if (bars) { c.fillStyle = ink; c.fillRect(kx + 10, ky + y - 12, 13, 24); c.fillRect(kx + 73, ky + y - 12, 13, 24); } };
        for (const [i, y, word, bars] of WORDS) say(i, y, word, GREEN, bars);
        if (d.search || d.test) say(1, 17, 'S', GREEN, 1);
        if (d.launch) { say(3, 17, 'MISSILE', RED); say(3, 71, 'LAUNCH', RED); }
        if (d.test || d.launch) { say(8, 17, 'ACTIVITY', RED); say(8, 71, 'POWER', RED); }
      }
      c.restore();
    },
    read(S) { const d = rwrPicture(S); return !d.on ? 'dark' : d.test ? 'all flashing' : 'SYSTEM POWER' + (d.search ? ', SEARCH' : '') + ', OPEN' + (d.launch ? ', MISSILE LAUNCH, ACTIVITY POWER' : ''); },
  };
}

/* ============================================================
   WORDS THAT LIGHT UP
   captions({ id, view, name, items:[{ lamp, words:'CANOPY|UNLOCKED', at:[x, y], w, h, turn, ink, wipe }], none, face, art })
   `lamp` is a name in the systems file (S.caution) or a function of S. `at` is the middle of the cap in the
   photo and w, h its size, `turn` how far it leans in degrees, `px` the size of the letters if they want
   another. `wipe` is the colour of the dark cap if the photo has it lit.
   ============================================================ */
const isLit = (i, S) => typeof i.lamp === 'function' ? !!i.lamp(S) : !!S.caution[i.lamp];
export function captions(g) {
  const pts = g.items.flatMap(({ at: [x, y], w, h }) => { const r = Math.hypot(w, h) / 2 + 2; return [[x - r, y - r], [x + r, y + r]]; });
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(pts),
    data: S => ({ on: g.items.map(i => isLit(i, S) ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      g.items.forEach((it, i) => {
        const on = d.on[i] === '1';
        if (!on && (!it.wipe || g.face)) return;
        c.save(); c.translate(...it.at); c.rotate((it.turn || 0) * RAD);
        if (it.wipe && !g.face) dab(c, -it.w / 2 + 3, -it.h / 2 + 3, it.w - 6, it.h - 6, it.wipe, 3);
        if (on) {
          const L = String(it.words).split('|'), px = it.px || Math.min(it.h / L.length * .8, it.h * .44);
          if (it.glow !== false) { const s = c.createRadialGradient(0, 0, 0, 0, 0, it.w / 2); s.addColorStop(0, it.ink || AMBER); s.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = .16; c.fillStyle = s; c.fillRect(-it.w / 2, -it.h / 2, it.w, it.h); c.globalAlpha = 1; }
          L.forEach((s, k) => print(c, s, 0, (k - (L.length - 1) / 2) * it.h / L.length * .92, px, it.ink || AMBER, it.w * .9));
        }
        c.restore();
      });
    },
    read: S => g.items.filter(i => isLit(i, S)).map(i => String(i.words).replace(/\|/g, ' ')).join(', ') || g.none || 'all out',
  };
}

/* ---------------- the warning light panel ----------------
   where it is lit: column, row (0 is the top of the first column), lamp, words. The rest are spare. */
export const TELELIGHTS = [
  [0, 2, 'altEnc', 'ALT ENCODER|OUT'], [0, 3, 'iffLt', 'IFF', RED], [0, 4, 'canopyUnl', 'CANOPY|UNLOCKED', RED], [0, 5, 'apTrim', 'AUTOPILOT|PITCH TRIM'], [0, 6, 'extL', 'LEFT EXT|FUEL', GREEN], [0, 7, 'fuelLow', 'FUEL LEVEL|LOW', RED],
  [0, 8, 'antiIceL', 'L ANTI ICE|ON'], [0, 9, 'auxL', 'L AUX AIR|DOOR'], [0, 10, 'wshldHot', 'WINDSHIELD|TEMP HIGH'], [0, 11, 'slatsIn', 'SLATS IN'], [0, 12, 'insOut', 'INERTIAL|NAV SYS OUT'], [0, 13, 'oxyLow', 'OXYGEN|LOW'],
  [1, 3, 'dcBus', 'DC BUS'], [1, 4, 'hookDown', 'HOOK|DOWN', RED], [1, 5, 'apDis', 'AUTOPILOT|DISENGAGE'], [1, 6, 'extC', 'CTR EXT|FUEL', GREEN], [1, 7, 'filters', 'CHK FUEL|FILTERS'], [1, 8, 'antiIceR', 'R ANTI ICE|ON'], [1, 9, 'auxR', 'R AUX AIR|DOOR'],
  [1, 10, 'ductHot', 'DUCT|TEMP HIGH'], [1, 11, 'pitchAug', 'PITCH AUG|OFF'], [1, 12, 'tank7', 'TANK 7|FULL', GREEN],
  [2, 6, 'extR', 'RIGHT EXT|FUEL', GREEN], [2, 7, 'coolOff', 'RADAR CNI|COOL OFF'], [2, 8, 'staticCorr', 'STATIC CORR|OFF'], [2, 9, 'spdBrk', 'SPEEDBRAKE|OUT'], [2, 10, 'checkHyd', 'CHECK HYD|GAUGES'], [2, 11, 'turbOver', 'CABIN TURB|OVERSPEED'],
  [3, 7, 'fireSys', 'FIRE SYS'],
];
/* A panel seen at a slant: `cells` gives the middle of four caps as [column, row, x, y], well apart, and the
   others follow in perspective: PANEL has them. w and h are the size of a cap, `turn` its lean, `wipe` { lamp: colour } for those lit in the photo.
   `hidden` lists the lamps something stands in front of. */
export const PANEL = {                                      // measured, for the three photos it is in
  rsub: { cells: [[0, 3, 355.9, 554.7], [0, 13, 380.9, 819.4], [3, 6, 554.4, 594.4], [3, 11, 563.2, 715]], w: 57, h: 22, turn: -7, wipe: { extL: 'rgb(16,18,23)', extR: 'rgb(16,17,21)' }, hidden: ['altEnc'] },
  rcon: { cells: [[0, 6, 472.8, 56.9], [0, 13, 503.3, 283.3], [3, 7, 732.5, 45.8], [3, 11, 739.4, 169.4]], w: 66, h: 28, turn: -8, wipe: { extL: 'rgb(14,15,18)', extR: 'rgb(13,14,17)' } },
  engine: { cells: [[1, 0, 1690.6, 783.9], [0, 8, 1598.3, 1053.9], [3, 6, 1881.7, 985], [3, 8, 1881.7, 1051]], w: 70, h: 29, turn: -1, wipe: { extC: 'rgb(13,15,20)' }, hidden: ['altEnc', 'iffLt', 'canopyUnl'] },
};
export function telelights(own) {
  const { cells, w, h, turn = 0, wipe = {}, hidden = [], ...g } = { ...PANEL[own.view], ...own }, at = homography(cells);
  return captions({ ...g, none: 'all out', items: TELELIGHTS.filter(t => !hidden.includes(t[2])).map(([col, row, lamp, words, ink]) => ({ lamp, words, ink, at: at(col, row), w, h, turn, wipe: wipe[lamp] }))
    .filter(i => i.at[0] > w / 2 && i.at[1] > h / 2 && i.at[0] < W - w / 2 && i.at[1] < H - h / 2) });
}
/* four points on a flat sheet and where they are in the photo: where is any other? */
function homography(cells) {
  const M = [], v = [];
  for (const [u, t, x, y] of cells) { M.push([u, t, 1, 0, 0, 0, -u * x, -t * x]); v.push(x); M.push([0, 0, 0, u, t, 1, -u * y, -t * y]); v.push(y); }
  for (let i = 0; i < 8; i++) {
    let p = i; for (let r = i; r < 8; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]]; [v[i], v[p]] = [v[p], v[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k < 8; k++) M[r][k] -= f * M[i][k]; v[r] -= f * v[i]; }
  }
  const [a, b, c, d, e, f, g, h] = v.map((q, i) => q / M[i][i]);
  return (u, t) => { const z = g * u + h * t + 1; return [(a * u + b * t + c) / z, (d * u + e * t + f) / z]; };
}

/* ---------------- a round lamp under a coloured lens ----------------
   lens({ id, view, name, items:[{ lamp, at:[x, y], r, ink, photo:'lit'|'dark', says }], … }): `photo` is how it was photographed.
   One that was lit is covered with a dark lens when it is out, one that was dark gets its light. A `face` has them all dark. */
export function lens(g) {
  return { id: g.id, view: g.view, kind: 'inst', name: g.name, deco: g.deco, art: g.art, ...frame(g.items.flatMap(({ at: [x, y], r }) => [[x - r * 2, y - r * 2], [x + r * 2, y + r * 2]])),
    data: S => ({ on: g.items.map(i => isLit(i, S) ? 1 : 0).join('') }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      g.items.forEach(({ at: [x, y], r, ink = GREEN, photo }, i) => {
        const on = d.on[i] === '1', shown = g.face ? false : photo === 'lit';       // a face has every lamp dark
        if (on === shown) return;
        c.save();
        const s = c.createRadialGradient(x, y - r * .2, r * .1, x, y, on ? r * 1.8 : r);
        if (on) { s.addColorStop(0, '#fff'); s.addColorStop(.25, ink); s.addColorStop(.55, ink); s.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'screen'; }
        else { s.addColorStop(0, 'rgb(38,44,40)'); s.addColorStop(.8, 'rgb(18,22,20)'); s.addColorStop(1, 'rgba(14,16,15,.85)'); }
        c.fillStyle = s; c.beginPath(); c.arc(x, y, on ? r * 1.8 : r, 0, 7); c.fill();
        c.restore();
      });
    },
    read: S => g.items.filter(i => isLit(i, S)).map(i => i.says).join(', ') || g.none || 'out',
  };
}
