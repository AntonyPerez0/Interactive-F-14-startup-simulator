/* ============================================================
   JET KIT · WHAT IS OUTSIDE
   The sky and the ground through the windows of a photo, and in it whoever is there to be shot at, the missile that
   leaves the rail, its smoke, tracers, and what is left of him afterwards. The sky is a DCS picture (assets/sky), and it turns, climbs and
   leans with the jet. The aircraft and missiles are little solid models, so that they look right from any side.

     outside({ id, view, cam:{ x, y, deg }, sky:'land' | 'sea' | 'low' | S => …, art, windows:'win', glass:[{ poly, fill }], S fight })

   cam      the pixel of the photo that the nose of the jet points at (the gun cross), and the pixels to a degree. THE SAME the HUD uses.
            `lean`, if the photo itself leans: degrees clockwise. Or a function of S, for a seat that goes up and down
   windows  the cut-out that is solid where there is a window (tools/make-windows.py makes it), or a list of outlines
   sky      null for a jet that paints its own outside: then only the others are drawn, over it
   fight    S => S.fight, or a function that says it in the words of kit/fight.js, for a jet that keeps its man elsewhere
   glass    what lies over the view: outlines and their colour. `fill` may be (c, d) => a gradient or a colour by what is seen (d.land: the ground of S.strike), and `mode` 'multiply' is for glass that is tinted
   gun      { from:[x, y] ft right and up of the eye, vm, rate, colour } for the tracers. `near`: seconds after which a round is first drawn, .055 if left
            out; smaller, and the stream is seen all the way from the muzzle. `pair`: they go two by two, so many degrees to each side. `smoke`: how thick
            the smoke behind them is, 0 to 1. `flashes`: true, and rounds that hit him flash on him.
            `bold`: so many times thicker, and `core`: the colour inside the glow, nearly white if left out: for a stream that has to stand out from what else is drawn on the glass
            `cloud`: [from, wide], for one whose gun wraps the nose in smoke, over the ground (S.strike.muzzle): so many degrees under the nose it begins, and so many to each side
            `wings`: two streams that leave so many ft to the left and to the right of `from`, from pods under the wings, and meet where they go. Or all of it a function of S, for a jet that has either
   What it draws depends only on the state, so it can be looked at from any moment on.
   A jet with S.strike (kit/ground.js) has true ground under that sky, painted by terrain.js, and everything is then seen through a true camera, aircraft and missiles too:
   straight on it is the same, 15 degrees off the nose it is 2 % further out. Foes with `ground: true` are things on it, and not drawn here. Nothing has to be said for that.
   ============================================================ */
import { axes, body, clamp, dot, flat, glow, less, mix, noise, puff, quad, rgb, ribbon, SUN, twice } from './paint.js';
import { groundData, paintGround, paintThings, reach } from './terrain.js';
import { azOf, elOf, off180, run, shotAt, bullet, offBy, timeTo } from './fight.js';

const RAD = Math.PI / 180, FT = 6076.12, r2 = v => Math.round(v * 100) / 100;

/* ---------------- the sky ---------------- its horizon is `up` pixels down, and PER of its pixels are a degree */
const PER = 28, SKIES = {
  land: { src: 'assets/sky/land-1.webp', w: 1145, h: 1050, up: 640, top: [26, 48, 92], foot: [92, 86, 100], haze: [178, 200, 210] },
  sea: { src: 'assets/sky/sea-1.webp', w: 1145, h: 1050, up: 640, top: [26, 48, 92], foot: [30, 66, 104], haze: [170, 194, 206], even: true },
  low: { src: 'assets/sky/low-1.webp', w: 790, h: 1080, up: 495, top: [150, 176, 205], foot: [92, 84, 66], haze: [196, 208, 216] },
};
/* a jet may bring a sky of its own, and then name it: the same figures */
export const addSky = (name, s) => { SKIES[name] = s; };
let seen = 0;                                                                 // goes up when a picture has come, so that it is painted again
function skyOf(name) {
  const s = SKIES[name] || SKIES.land;
  if (!s.img && typeof Image !== 'undefined') {
    s.img = new Image(); s.img.onload = () => { s.ok = true; seen++; }; s.img.onerror = () => { s.img = null; };
    s.img.src = /^data:/.test(s.src) ? s.src : new URL(s.src, document.baseURI || 'http://x/').href;
  }
  return s;
}
/* Once round of it, put together once, at its own size (PER pixels are a degree): the picture, beside it its mirror image, over both the
   same upside down, and that fades into the colour at the top. Straight down there is no more picture: `rows` are its lowest part again, each
   coarser, turned round and shifted, so that nothing looks like a mirror. The haze of the ground lies on all of it. Null where no canvas is to be had */
const CAP = 1.8;                                                              // how far up it goes, in heights of what the picture has of the sky
function panorama(s) {
  if (s.round !== undefined || !s.ok) return s.round;
  const sheet = (w, h) => { const o = typeof document !== 'undefined' && document.createElement('canvas'), k = o && o.getContext && o.getContext('2d'); if (k) { o.width = w; o.height = h; } return k; };
  const high = Math.ceil(s.up * CAP), down = s.h - s.up, k = sheet(2 * s.w, high + down); if (!k) return s.round = null;
  const pair = (k, paint) => { for (const i of [0, 1]) { k.save(); k.translate(i * 2 * s.w, 0); k.scale(i ? -1 : 1, 1); paint(); k.restore(); } };
  /* the haze, from `y` pixels under the horizon on, where a pixel of k is `u` of them */
  const haze = (k, y, u, h) => { const g = k.createLinearGradient(0, (down * .55 - y) / u, 0, (down * (s.even ? .97 : 2.6) - y) / u); g.addColorStop(0, rgb(s.foot, 0)); if (!s.even) g.addColorStop(.22, rgb(s.foot, .62)); g.addColorStop(1, rgb(s.foot, s.even ? 1 : .9)); k.fillStyle = g; k.fillRect(0, 0, 2 * s.w, h); };
  k.translate(0, high);
  let g = k.createLinearGradient(0, -s.up - 600, 0, 0); g.addColorStop(0, rgb(s.top)); g.addColorStop(1, rgb(s.haze)); k.fillStyle = g; k.fillRect(0, -high, 2 * s.w, high);
  pair(k, () => { k.drawImage(s.img, 0, -s.up, s.w, s.h); k.translate(0, -2 * s.up + 1); k.scale(1, -1); k.drawImage(s.img, 0, 0, s.w, s.up * .7, 0, -s.up, s.w, s.up * .7); });
  g = k.createLinearGradient(0, -s.up * .8, 0, -high); g.addColorStop(0, rgb(s.top, 0)); g.addColorStop(1, rgb(s.top, 1)); k.fillStyle = g; k.fillRect(0, -high, 2 * s.w, high - s.up * .8);
  haze(k, 0, 1, down);
  return s.round = { o: k.canvas, high, down, sheet, pair, haze, rows: new Map() };
}
/* from where to where that box reaches, up and down, as k is turned now */
function span(k, box, R) {
  const m = k.getTransform && k.canvas ? k.getTransform() : null, n = m && m.a * m.a + m.b * m.b; if (!n) return [-R, R];
  const [x, y, w, h] = box || [0, 0, k.canvas.width, k.canvas.height], v = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([u, v]) => (m.a * (v - m.f) - m.b * (u - m.e)) / n);
  return [Math.min(...v) - 2, Math.max(...v) + 2];
}
/* k: its middle where the nose points, level, up is up. Beyond its edges it goes on as in a mirror. `box`: the part of the canvas that is wanted, in its own pixels */
function paintSky(k, s, cam, d, box) {
  const z = cam.deg / PER, y0 = d.pitch * cam.deg, W = s.w * z, x0 = -((((d.hdg * cam.deg + W * .42) % (2 * W)) + 2 * W) % (2 * W)), R = 2300, p = panorama(s);
  if (!p) {
    const g = k.createLinearGradient(0, y0 - s.up * z - 900, 0, y0);
    g.addColorStop(0, rgb(s.top)); g.addColorStop(1, rgb(s.haze)); k.fillStyle = g; k.fillRect(-R, -R - 2000, 2 * R, y0 + R + 2001);
    k.fillStyle = rgb(s.foot); k.fillRect(-R, y0, 2 * R, R + 2000); return;
  }
  const foot = y0 + p.down * z, head = y0 - p.high * z;
  const [hi, lo] = span(k, box, R), along = (o, x, y, wide, tall) => { if (y > lo || y + tall < hi) return; for (x -= wide * Math.ceil((x + R) / wide); x < R; x += wide) k.drawImage(o, x, y, wide + 1, tall); };
  k.fillStyle = rgb(s.top); k.fillRect(-R, -R - 2000, 2 * R, head + R + 2001);
  k.fillStyle = rgb(s.foot); k.fillRect(-R, foot - 1, 2 * R, R + 2000);
  along(p.o, x0, head, 2 * W, p.o.height * z);
  if (s.even || foot - 70 > lo) return;
  const low = p.down * .45, tall = Math.ceil(low * 1.1);
  const row = j => {                                                          // the haze on it depends on how big it is painted: it starts 70 pixels up
    const key = j + ' ' + z; let o = p.rows.get(key); if (o) return o;
    if (p.rows.size > 11) p.rows.clear();
    const q = p.sheet(2 * s.w, tall); p.pair(q, () => q.drawImage(s.img, 0, s.h - low, s.w, low, 0, 0, s.w, tall)); p.haze(q, p.down - 70 / z + j * low * 1.6, 1.5 + j * .35, tall);
    p.rows.set(key, o = q.canvas); return o;
  };
  const put = j => { const u = z * (1.5 + j * .35); along(row(j), (x0 * 1.1 + j * 777) % (2 * s.w * u), foot - 70 + j * low * z * 1.6, 2 * s.w * u, tall * u); };
  for (const [lift, much] of [[70, .3], [52, .4], [34, .5], [16, 1]]) {
    k.save(); k.beginPath(); k.rect(-R, foot - lift, 2 * R, much < 1 ? 18.5 : R + 1500); k.clip(); k.globalAlpha = much;
    for (let j = 0; j < (much < 1 ? 1 : 4); j++) put(j);
    k.restore();
  }
}

/* ---------------- models ---------------- feet: x forward, y right, z up. A face is its corners, its colour above and, if it has one, another below */
const cache = new Map();
const TYPES = {
  mig29(F) {
    const a = [104, 116, 108], b = [128, 142, 146], d = [78, 90, 86];
    body(F, [[30, .1, .1, .2], [26, 1.1, 1.1, .3], [20, 2, 2.1, .7], [14, 2.4, 2.8, 1.4], [8, 2.5, 2.7, 1.5], [0, 2.4, 1.8, 1.1], [-12, 2, 1.2, .8], [-24, .8, .7, .7]], a, b);
    body(F, [[18, .2, .2, 2.9], [15, 1, 1, 3.4], [11, 1.15, 1.2, 3.6], [6, .8, .8, 3.2]], [44, 56, 66], [44, 56, 66], 8);
    for (const s of [-1, 1]) body(F, [[10, 1.7, 1.7, -1.5, s * 4], [4, 1.9, 2, -1.3, s * 4.1], [-10, 1.9, 2, -.6, s * 4.1], [-20, 1.8, 1.8, -.2, s * 4], [-27, 1.4, 1.4, -.1, s * 3.8]], a, b, 10, .5);
    twice(F, [[15, 2.2, .8], [6, 6, .6], [-14, 6, .6], [-14, 0, .8]], a, b);
    twice(F, [[6, 6, .6], [-10.5, 18.6, .3], [-14, 18.6, .3], [-13, 6, .6]], d, b);
    twice(F, [[-17, 5, 0], [-26, 12.8, -.2], [-30.5, 12.8, -.2], [-27.5, 5, 0]], d, b);
    twice(F, [[-9, 5.9, .8], [-20, 7.4, 9.8], [-25.5, 7.4, 9.8], [-23.5, 6, .8]], d, d);
    return { fire: [[-27, 3.8, -.1, 1.35], [-27, -3.8, -.1, 1.35]], span: 37 };
  },
  su27(F) {
    const a = [112, 138, 158], b = [150, 172, 186], d = [96, 122, 146];
    body(F, [[37, .1, .1, -.4], [32, 1.3, 1.3, -.1], [24, 2.3, 2.6, .6], [16, 2.8, 3.3, 1.6], [6, 2.8, 2.6, 1.4], [-6, 2.6, 1.8, 1], [-22, 1.6, 1.3, .8], [-37, .5, .5, .8]], a, b);
    body(F, [[23, .2, .2, 3], [19, 1.2, 1.2, 4], [14, 1.3, 1.4, 4.2], [8, .8, .9, 3.6]], [44, 56, 66], [44, 56, 66], 8);
    for (const s of [-1, 1]) body(F, [[8, 1.9, 2, -2, s * 5], [0, 2.1, 2.3, -1.8, s * 5], [-16, 2.1, 2.2, -1, s * 5], [-26, 2, 2, -.4, s * 5], [-33, 1.7, 1.7, -.2, s * 5]], a, b, 10, .5);
    twice(F, [[20, 2.5, .8], [10, 7.5, .6], [-18, 7.5, .6], [-18, 0, .8]], a, b);
    twice(F, [[6, 7.5, .6], [-13, 24, .4], [-18.5, 24, .4], [-17, 7.5, .6]], d, b);
    twice(F, [[-22, 7, 0], [-32, 16, -.2], [-38, 16, -.2], [-35, 7, 0]], d, b);
    twice(F, [[-16, 7.4, .8], [-27, 7.6, 12], [-33, 7.6, 12], [-30, 7.4, .8]], d, d);
    return { fire: [[-33, 5, -.2, 1.6], [-33, -5, -.2, 1.6]], span: 48 };
  },
  mig21(F) {
    const a = [158, 160, 158], b = [172, 176, 178], d = [142, 146, 146];
    body(F, [[29, .1, .1], [25, 1, 1], [24.8, 1.6, 1.6], [16, 2, 2], [4, 2.1, 2.2], [-12, 2.1, 2.1], [-21, 1.7, 1.7]], a, b);
    body(F, [[17, .2, .2, 1.5], [13, .95, .95, 2], [6, .9, 1.1, 2], [-6, .5, .9, 1.7]], [70, 82, 90], a, 8);
    twice(F, [[5, 1.8, -.2], [-12.5, 11.7, -.4], [-14, 11.7, -.4], [-14, 1.8, -.2]], a, b);
    twice(F, [[-15, 1.5, 0], [-23, 6, 0], [-25.5, 6, 0], [-22, 1.5, 0]], d, b);
    flat(F, [[-6, 0, 1.8], [-20, 0, 9.4], [-25, 0, 9.4], [-21.5, 0, 1.6]], d, d);
    return { fire: [[-21, 0, 0, 1.5]], span: 23.5 };
  },
  mig23(F) {
    const a = [118, 122, 92], b = [146, 160, 168], d = [100, 92, 66];
    body(F, [[28, .1, .1], [23, 1.2, 1.2], [16, 1.9, 2], [8, 2.6, 2.3], [-4, 2.6, 2.4], [-18, 2, 2.2], [-26, 1.7, 1.7]], a, b);
    twice(F, [[4, 2.5, 1.2], [-8, 19, .8], [-13, 19, .8], [-7, 2.5, 1.2]], d, b);
    twice(F, [[-15, 1.8, 0], [-25, 9.4, -.2], [-29, 9.4, -.2], [-25, 1.8, 0]], d, b);
    flat(F, [[-6, 0, 2], [-21, 0, 10.5], [-27, 0, 10.5], [-25, 0, 1.6]], d, d);
    return { fire: [[-26, 0, 0, 1.5]], span: 40 };
  },
  f5(F) {
    const a = [120, 128, 108], b = [160, 168, 172], d = [104, 96, 74];
    body(F, [[25, .1, .1], [20, .9, .8], [12, 1.5, 1.8], [4, 2.4, 1.9], [-8, 2.4, 1.7], [-20, 2, 1.4]], a, b);
    twice(F, [[4, 2.2, -.6], [-6.5, 13.3, -.6], [-9.5, 13.3, -.6], [-10, 2.2, -.6]], d, b);
    twice(F, [[-13, 2, -.4], [-19, 7, -.6], [-22, 7, -.6], [-20, 2, -.4]], d, b);
    flat(F, [[-9, 0, 1.4], [-18, 0, 7.8], [-21, 0, 7.8], [-20, 0, 1]], d, d);
    return { fire: [[-20, 1, 0, .85], [-20, -1, 0, .85]], span: 26.7 };
  },
  /* H-6 or Tu-16: 33 m of swept wing, and an engine in the root of each */
  h6(F) {
    const a = [168, 172, 172], b = [184, 190, 192], d = [148, 154, 156];
    body(F, [[60, .6, .6], [57, 2.6, 2.6], [50, 4, 4.2], [30, 4.1, 4.2], [-20, 4, 4.1], [-46, 2.6, 2.8], [-58, 1.5, 1.6]], a, b, 12);
    body(F, [[55, .3, .3, 2.6], [52, 1.9, 1.4, 3.6], [45, 1.6, 1, 4]], [44, 56, 66], a, 8);
    for (const s of [-1, 1]) { body(F, [[25, 2, 2.2, -.4, s * 5.6], [20, 2.5, 2.7, -.4, s * 5.9], [-8, 2.4, 2.5, -.3, s * 5.9], [-24, 1.7, 1.7, -.2, s * 6.4]], a, b, 10); body(F, [[2, .8, .9, -.4, s * 21], [-8, 1.5, 1.5, -.5, s * 21], [-24, .6, .6, -.4, s * 21]], a, b, 8); }
    twice(F, [[20, 4, -.4], [4, 21, .2], [-17, 54, .6], [-24, 54, .6], [-13, 21, .2], [-12, 4, -.4]], a, b);
    twice(F, [[-40, 1.8, 2.4], [-53, 19, 2.8], [-58.5, 19, 2.8], [-53, 1.8, 2.4]], d, b);
    flat(F, [[-34, 0, 3], [-54, 0, 23], [-62, 0, 23], [-57, 0, 2]], d, d);
    return { fire: [], span: 108 };
  },
  /* a straight, high wing with a pod at each tip, an engine at either side of the body: green and brown, pale blue below */
  su25(F) {
    const a = [96, 112, 76], b = [128, 166, 190], c = [116, 92, 80];
    body(F, [[25, .2, .3, -.3], [23, .9, 1, -.2], [16, 1.8, 2.2, .1], [8, 2, 2.5, .3], [-3, 1.9, 2.2, .3], [-13, 1.4, 1.6, .7], [-25, .4, .6, 1.1]], a, b);
    body(F, [[16, .2, .2, 2], [13, 1.05, 1.1, 2.5], [9, 1.05, 1.2, 2.8], [0, .6, .6, 2.4]], [52, 62, 66], a, 8);
    for (const s of [-1, 1]) {
      body(F, [[9, 1.2, 1.4, .2, s * 3.1], [4, 1.6, 1.8, .1, s * 3.2], [-9, 1.5, 1.6, .3, s * 3.1], [-18, 1.05, 1.1, .6, s * 2.8]], c, b);
      body(F, [[2, .2, .2, .7, s * 23.3], [-.5, .55, .55, .7, s * 23.3], [-7, .5, .5, .7, s * 23.3], [-9, .15, .15, .7, s * 23.3]], a, b, 6);
      for (const y of [9, 13, 17]) body(F, [[2, .1, .1, -.7, s * y], [.5, .35, .35, -.7, s * y], [-6, .35, .35, -.7, s * y]], [150, 154, 150], [150, 154, 150], 6);
    }
    twice(F, [[5, 2.8, 1.3], [2.4, 12, 1], [-6, 12, 1], [-6.2, 2.8, 1.3]], a, b);
    twice(F, [[2.4, 12, 1], [-.8, 23, .7], [-6, 23, .7], [-6, 12, 1]], c, b);
    twice(F, [[-17, 1.2, 1.4], [-20.5, 7.7, 1.6], [-24, 7.7, 1.6], [-23.5, 1.2, 1.4]], c, b);
    flat(F, [[-11, 0, 2], [-19, 0, 9.6], [-24, 0, 9.6], [-23, 0, 1.4]], a, a);
    return { fire: [[-18, 2.8, .6, 1], [-18, -2.8, .6, 1]], span: 47 };
  },
  /* a big one: Tu-95 or Il-76, for the shots that are meant for bombers */
  bomber(F) {
    const a = [150, 156, 160], b = [168, 176, 180];
    body(F, [[80, .3, .3], [74, 3, 3], [60, 4.8, 4.8], [-40, 4.8, 4.8], [-76, 1.5, 2]], a, b, 12);
    twice(F, [[18, 4, 1], [-34, 82, 2], [-44, 82, 2], [-10, 4, 1]], a, b);
    twice(F, [[-54, 2, 3], [-68, 24, 3], [-74, 24, 3], [-68, 2, 3]], a, b);
    flat(F, [[-44, 0, 4], [-66, 0, 26], [-76, 0, 26], [-72, 0, 4]], a, a);
    for (const y of [-42, -22, 22, 42]) body(F, [[12 - Math.abs(y) * .3, 1.8, 2, 0, y], [-14 - Math.abs(y) * .3, 1.4, 1.4, 0, y]], a, b, 8);
    return { fire: [], span: 165 };
  },
};
/* missiles: length, width, colour, and their fins: [how far from the nose, chord, how far they stand out] */
const DARTS = {
  aim9m: [9.4, .42, [176, 180, 178], [[1.6, .8, .75], [8.4, 1.7, 1]]], aim9p: [9.4, .42, [226, 228, 226], [[1.6, .8, .75], [8.4, 1.7, 1]]], aim9x: [9.9, .42, [150, 156, 158], [[4.6, .7, .3], [9.1, 1.2, .72]]],
  aim7: [12, .67, [222, 224, 220], [[5.4, 1.6, 1.4], [11.2, 1.2, 1.1]]], aim120: [12, .58, [170, 174, 168], [[6.8, 1.1, .85], [11.2, 1.1, 1]]], aim54: [13, 1.25, [226, 226, 218], [[8.6, 4.4, 1], [12.5, .9, 1]]],
  magic: [9, .52, [224, 226, 224], [[1.7, .8, .8], [8.4, 1.3, 1.05]]], s530d: [12.5, .86, [206, 210, 210], [[8, 5.5, .8], [12, 1, 1]]], pl5: [9.5, .42, [226, 226, 224], [[1.6, .9, .8], [8.6, 1.6, 1]]], sd10: [12.6, .67, [222, 224, 222], [[7, 1.2, 1], [11.8, 1.2, 1.1]]],
  r60: [6.9, .4, [214, 216, 210], [[1, .8, .5], [6, 1.6, .65]]], r3s: [9.3, .42, [216, 218, 214], [[1.6, .8, .75], [8.4, 1.6, .9]]], r3r: [11.2, .42, [216, 218, 214], [[2, .9, .8], [10.2, 1.6, .9]]], r27: [13, .75, [214, 216, 214], [[6, 1.8, 1.4], [12, 1.6, 1.3]]], s75: [35, 1.8, [216, 218, 212], [[15, 5, 2.8], [33, 2.4, 2.2]]], r73: [9.6, .56, [150, 158, 158], [[1.5, .7, .7], [8.6, 1.4, .85]]],
};
function model(name) {
  if (cache.has(name)) return cache.get(name);
  const F = []; let more = {};
  if (DARTS[name]) {
    const [L, w, col, fins] = DARTS[name], r = w / 2, dark = [96, 100, 98];
    body(F, [[L / 2, .02, .02], [L / 2 - w * 1.3, r * .85, r * .85], [L / 2 - w * 2.4, r, r], [-L / 2, r, r]], col, col, 8);
    for (const [at, chord, out] of fins) for (const a of [45, 135, 225, 315]) { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), x = L / 2 - at; flat(F, [[x + chord / 2, r * c, r * s], [x - chord * .1, (r + out) * c, (r + out) * s], [x - chord / 2, (r + out) * c, (r + out) * s], [x - chord / 2, r * c, r * s]], dark, dark); }
    more = { fire: [[-L / 2, 0, 0, r]], span: w, dart: 1 };
  } else more = (TYPES[name] || TYPES.mig29)(F);
  const m = { F, ...more }; cache.set(name, m); return m;
}

/* ---------------- seen from here ---------------- a point given as north, east, up in feet from your eye */
const bore = d => { const h = d.hdg * RAD, p = d.pitch * RAD; return [Math.cos(h) * Math.cos(p), Math.sin(h) * Math.cos(p), Math.sin(p)]; };
/* k is turned with the horizon already: x right and y down of the nose, in pixels */
function where(cam, d, [n, e, u]) {
  if (d.land) {                                                                 // a true camera, as seen() of kit/ground.js
    const h = d.hdg * RAD, p = d.pitch * RAD, on = n * Math.cos(h) + e * Math.sin(h), z = Math.max(on * Math.cos(p) + u * Math.sin(p), 1), f = cam.deg / RAD;
    return { x: (e * Math.cos(h) - n * Math.sin(h)) / z * f, y: (on * Math.sin(p) - u * Math.cos(p)) / z * f, r: Math.hypot(n, e, u) };
  }
  const flat2 = Math.hypot(n, e);
  return { x: off180(Math.atan2(e, n) / RAD - d.hdg) * cam.deg, y: -(Math.atan2(u, flat2) / RAD - d.pitch) * cam.deg, r: Math.hypot(flat2, u) };
}
function solid(k, m, cam, at, A, { haze = [180, 200, 212], thick = 0, burn = 0, dim = 1 } = {}) {
  const f = cam.deg / RAD, los = at.v.map(n => n / at.r), flat2 = Math.hypot(los[0], los[1]) || 1e-6, right = [-los[1] / flat2, los[0] / flat2, 0], up = [los[1] * right[2] - los[2] * right[1], los[2] * right[0] - los[0] * right[2], los[0] * right[1] - los[1] * right[0]].map(v => -v);
  if (up[2] < 0) up.forEach((v, i) => { up[i] = -v; });
  const turn = p => { const w = [0, 1, 2].map(i => p[0] * A[0][i] + p[1] * A[1][i] + p[2] * A[2][i]); return [dot(w, right), dot(w, up), dot(w, los)]; };
  const spot = p => { const q = turn(p), z = f / Math.max(4, at.r + q[2]); return [at.x + q[0] * z, at.y - q[1] * z, q[2]]; };
  const size = m.span * f / at.r;
  if (!m.dart && size < 5) {                                                   // far away he is a dark speck, as he is in DCS
    k.fillStyle = rgb(mix([34, 38, 44], haze, thick * .8)); k.globalAlpha *= clamp(size / 2.2, .25, 1); k.beginPath(); k.ellipse(at.x, at.y, Math.max(1.1, size / 2), Math.max(.9, size / 5), 0, 0, 7); k.fill(); return;
  }
  const flames = lit => { for (const [x, y, z, r] of m.fire || []) { const [a, b, c] = spot([x, y, z]), R = r * f / at.r, back = turn([1, 0, 0])[2]; if ((back > 0) !== lit) continue;      // looking up his tail pipe
    const g = k.createRadialGradient(a, b, 0, a, b, R * (burn ? 2.6 : 1.15)); if (burn) { g.addColorStop(0, 'rgba(255,248,226,1)'); g.addColorStop(.32, 'rgba(255,190,110,.95)'); g.addColorStop(.5, 'rgba(255,120,50,.45)'); g.addColorStop(1, 'rgba(255,90,30,0)'); } else { g.addColorStop(0, 'rgba(92,58,40,.95)'); g.addColorStop(.7, 'rgba(40,32,30,.95)'); g.addColorStop(1, 'rgba(24,22,22,.8)'); }
    k.fillStyle = g; k.beginPath(); k.arc(a, b, R * (burn ? 2.6 : 1.05), 0, 7); k.fill(); void c; } };
  if (!m.dart) flames(false);
  const list = m.F.map(q => { const n = turn(q.n), c = turn(q.m), face = c[0] * n[0] + c[1] * n[1] + (at.r + c[2]) * n[2]; return { q, z: c[2], see: face < 0, n: q.n }; }).filter(o => o.q.both || o.see).sort((a, b) => b.z - a.z);
  k.lineWidth = .6; k.lineJoin = 'round';
  for (const { q, see } of list) {
    const nw = [0, 1, 2].map(i => (q.n[0] * A[0][i] + q.n[1] * A[1][i] + q.n[2] * A[2][i]) * (see ? 1 : -1)), col = q.both ? (see === (q.n[2] >= 0) ? q.top : q.low) : q.top;
    const light = .5 + .18 * nw[2] + .52 * Math.max(0, dot(nw, SUN)), v = mix(col.map(c => c * light * dim), haze, thick);
    k.fillStyle = k.strokeStyle = rgb(v); k.beginPath(); q.P.forEach((p, i) => { const s = spot(p); i ? k.lineTo(s[0], s[1]) : k.moveTo(s[0], s[1]); }); k.closePath(); k.fill(); k.stroke();
  }
  if (!m.dart) flames(true);
}
const SMOKE = { aim9m: .3, aim9x: .28, aim120: .3, sd10: .6, aim54: .9, aim7: .85 };      // how thick: some motors hardly smoke
function missile(k, cam, d, s, haze) {
  const f = cam.deg / RAD, gone = s.t > s.tof, P = [], lit = s.t > (s.ejected ? .45 : 0) && s.t < s.burn + (s.ejected ? .45 : 0) && !gone, thick = SMOKE[s.kind] ?? .8;
  const here = t => { const v = less(shotAt(s, t), s.me), w = where(cam, d, v); return { ...w, v }; };
  const from = Math.max(s.ejected ? .45 : .02, s.t - 14), to = Math.min(s.t, s.tof, s.burn + (s.ejected ? .45 : 0));
  /* only what is in front of you */
  for (let i = 0, n = 60; i <= n && to > from; i++) { const t = to - (to - from) * (i / n) ** 1.5, age = s.t - t, p = here(t); const ahead = dot(p.v, bore(d)); if (ahead < 7) continue; const r = .45 + 3.6 * (1 - Math.exp(-age / .9)) + age * .85; P.push({ x: p.x, y: p.y + age * .15, w: Math.min(300, r * f / Math.max(12, p.r)), a: thick * clamp(1 - age / 14, 0, 1) * clamp(age * 7, .3, 1) * clamp((ahead - 7) / 160, 0, 1), col: mix(mix([255, 226, 196], [236, 236, 236], clamp(age * 4, 0, 1)), haze, clamp(p.r / 60000, 0, .7)), s: Math.round(t * 30) }); }
  ribbon(k, P);
  if (gone) return;
  const p = here(s.t), ahead = here(s.t + .05), dir = less(ahead.v, p.v), next = less(shotAt(s, s.t + .05), shotAt(s, s.t)), hd = Math.atan2(next[1], next[0]) / RAD, pt = Math.atan2(next[2], Math.hypot(next[0], next[1])) / RAD; void dir;
  if (dot(p.v, bore(d)) < 5) return;
  const m = model(s.kind), size = 10 * f / p.r;
  const F0 = axes(hd, pt, s.bank)[0], tail = p.v.map((v, i) => v - F0[i] * 6), q = where(cam, d, tail);
  if (size > 3) solid(k, m, cam, p, axes(hd, pt, s.bank), { haze, thick: clamp(p.r / 40000, 0, .6) });
  if (lit) {                                                                    // its motor is the brightest thing in the sky
    const R = Math.max(2.4, 1.15 * f / q.r) * (1 + .14 * noise(Math.floor(s.t * 40)));
    glow(k, q.x, q.y, R * 5.5, [255, 176, 96], .55); glow(k, q.x, q.y, R * 2.2, [255, 214, 150], 1);
  } else if (size <= 3) { k.fillStyle = 'rgba(60,64,68,.7)'; k.beginPath(); k.arc(p.x, p.y, 1, 0, 7); k.fill(); }
}
/* whoever is there: whole, or burning on his way down */
function foe(k, cam, d, f, haze) {
  const g = f.gone, r = f.rng * FT, b = f.brg * RAD, v0 = [r * Math.cos(b) * Math.cos(f.e), r * Math.sin(b) * Math.cos(f.e), r * Math.sin(f.e)], A = axes(f.hdg, f.pitch || 0, f.bank || 0), thick = clamp(1 - Math.exp(-f.rng / 9), 0, .75), m = model(f.type), fpx = cam.deg / RAD;
  if (g === null || g === undefined) {
    if (f.smoke && f.rng < 7) { const P = []; for (let i = 0; i < 14; i++) { const v = v0.map((n, j) => n - A[0][j] * (28 + i * 45)), w = where(cam, d, v); P.push({ x: w.x, y: w.y, w: (1.4 + i * .5) * fpx / w.r, a: .17 * (1 - i / 14), col: [58, 56, 54] }); } ribbon(k, P); }
    solid(k, m, cam, { ...where(cam, d, v0), v: v0 }, A, { haze, thick, burn: f.burner ? 1 : 0 });
    if (f.sparks) sparks(k, cam, d, v0, A, m.span, fpx);
    return;
  }
  /* he keeps going, slower and slower, and falls; where he was hit there is smoke, and from there a black trail */
  const big = clamp(m.span / 37, .8, 2.4), slip = t => 520 * (1 - Math.exp(-t / 2.6)) - 520 / 2.6 * t * .25, fall = t => 11 * t * t / (1 + t * .09), way = t => v0.map((n, j) => n + A[0][j] * slip(t) - (j === 2 ? fall(t) : 0));
  const P = [], n = 40; for (let i = 0; i <= n; i++) { const t = g * (1 - (i / n) ** 1.2), age = g - t, w = where(cam, d, way(t)); P.push({ x: w.x + Math.sin(t * 5) * 2 * fpx / w.r, y: w.y, w: big * (4 + 14 * (1 - Math.exp(-age / 2)) + age) * fpx / w.r, a: clamp(1.1 - age / 24, 0, .85) * clamp(1.3 - g / 30, 0, 1), col: mix(mix([28, 26, 25], [92, 90, 90], clamp(age / 12, 0, 1)), haze, thick * .8) }); }
  if (g > .12) ribbon(k, P);
  const c0 = where(cam, d, v0.map((n, j) => n + A[0][j] * Math.min(60, g * 160))), R = big * 62 * fpx / c0.r;
  for (let i = 0; i < 13; i++) { const a = noise(i + 3) * 6.28, q = noise(i + 40) * (1 - Math.exp(-g * 3.4)), x = c0.x + Math.cos(a) * R * q * 1.1, y = c0.y + Math.sin(a) * R * q * .85 - Math.min(g, 6) * R * .02; puff(k, x, y, R * (.35 + .75 * (1 - Math.exp(-g * 2.2))) * (.6 + noise(i + 9) * .6), mix(mix([46, 42, 40], [120, 116, 114], noise(i + 77)), haze, thick * .7), .62 * clamp(1.25 - g / 13, 0, 1)); }
  if (g < 2.2) for (let i = 0; i < 10; i++) { const a = noise(i + 13) * 6.28, q = noise(i + 60) * (1 - Math.exp(-g * 5)); puff(k, c0.x + Math.cos(a) * R * q * .8, c0.y + Math.sin(a) * R * q * .7, R * (.25 + .6 * Math.min(1, g * 3)) * (.5 + noise(i + 5) * .5), g < .35 ? [255, 236, 190] : [255, 150, 60], clamp(1 - g / 2.2, 0, 1) * .9); }
  if (g < .4) glow(k, c0.x, c0.y, Math.max(7, R * 4.2), [255, 206, 130], 1 - g / .4);
  for (let i = 0; i < 12 && g < 5; i++) { const a = noise(i + 21) * 6.28, q = R * (1 - Math.exp(-g * 1.6)) * (1.2 + noise(i + 31) * 2.6), x = c0.x + Math.cos(a) * q, y = c0.y + Math.sin(a) * q * .8 + g * g * 9 * fpx / c0.r; k.fillStyle = rgb(i % 3 ? [255, 176, 80] : [40, 38, 38], clamp(1.2 - g / 3.6, 0, 1)); k.fillRect(x, y, Math.max(1, .9 * fpx / c0.r), Math.max(1, .7 * fpx / c0.r)); }
  const v = way(g), w = where(cam, d, v); if (w.r > 200) { solid(k, m, cam, { ...w, v }, axes(f.hdg + g * 34, clamp((f.pitch || 0) - g * 9, -70, 30), (f.bank || 0) + g * 150), { haze, thick, dim: .55 }); for (let i = 0; i < 5; i++) puff(k, w.x + (noise(i + Math.floor(g * 24)) - .5) * 14 * fpx / w.r, w.y + (noise(i + 7 + Math.floor(g * 24)) - .5) * 9 * fpx / w.r, big * (7 + noise(i) * 9) * fpx / w.r, i % 2 ? [255, 200, 110] : [255, 128, 44], .85); }
}
/* rounds going off on him: a few short flashes, somewhere else on him twelve times a second */
function sparks(k, cam, d, v0, A, span, fpx) {
  const n = Math.floor(d.gun * 12);
  for (let i = 0; i < 3; i++) {
    const s = n * 5 + i * 31, a = (noise(s) - .5) * span * .8, b = (noise(s + 3) - .5) * 26, w = where(cam, d, v0.map((v, j) => v + A[1][j] * a + A[0][j] * b)), R = Math.max(5, (6 + noise(s + 7) * 7) * fpx / w.r);
    puff(k, w.x, w.y - R * .3, R * .9, [150, 140, 134], .4, s);
    glow(k, w.x, w.y, R * (i ? 1.6 : 2.6), i ? [255, 128, 40] : [255, 176, 70], 1);
  }
}
/* tracers: in the frame of the jet, so k is not turned with the horizon here */
function tracers(k, cam, d, gun) {
  const { from = [0, -4], vm = 3380, colour = [255, 214, 128], gap = .045, near = .055, pair = 0, wings = 0, smoke = 0, bold = 1, core = [255, 250, 226] } = gun || {}, f = cam.deg / RAD, first = Math.floor(d.gun / gap);
  const spot = (t, o = 0) => { const r = vm * t, b = bullet({ air: d.air, fight: d }, t, vm), n = 1 / Math.max(1, r); return [cam.x + b.x * cam.deg + (from[0] + Math.sign(o) * wings) * f * n + (wings ? 0 : o), cam.y - b.y * cam.deg - from[1] * f * n]; }, sides = wings ? [-1, 1] : pair ? [-pair * cam.deg, pair * cam.deg] : [0];
  if (smoke) for (const o of sides) {
    const end = Math.min(d.gun, .5, d.there || 9), P = []; if (end <= near) break;
    for (let i = 0; i <= 24; i++) { const t = near * (end / near) ** (i / 24), [x, y] = spot(t, o); P.push({ x, y, w: 2.1, a: smoke * clamp(1.15 - t / .5, 0, 1), col: [240, 236, 232], s: i }); }
    ribbon(k, P);
  }
  /* near by a streak would be as long as the glass is high: it gets shorter with the time */
  k.lineCap = 'round';
  for (let i = 0; i < 40; i++) for (const o of sides) {
    const T = d.gun - (first - i) * gap - (o > 0 ? .003 : 0); if (T < near || first - i < 0 || T > (d.there || 1.6)) continue;
    const a = spot(T, o), b = spot(Math.max(near - Math.min(.01, near * .3), T - (near < .05 ? Math.min(.012, T * .16) : .012)), o); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 700) continue;
    const w = bold * clamp(.8 * f / (vm * T), near < .05 ? .9 : 1.4, 4), al = clamp(1.25 - T / 1.4, 0, 1); k.strokeStyle = rgb(colour, al * .4); k.lineWidth = w * 2.6; k.beginPath(); k.moveTo(...b); k.lineTo(...a); k.stroke(); k.strokeStyle = rgb(core, al); k.lineWidth = w; k.beginPath(); k.moveTo(...b); k.lineTo(...a); k.stroke();
  }
}

/* the smoke of the gun, which you fly through: a bank of it over the lower edge of the view, thin at the top, with darker and lighter folds that run back past you */
function muzzle(k, deg, d, [from, wide]) {
  const a = d.cloud, tall = 14 * deg, y = from * deg + tall, g = k.createRadialGradient(0, 0, 0, 0, 0, 1), col = [204, 206, 192];
  k.save(); k.translate(0, y); k.scale(wide * deg, tall); [[0, .97], [.64, .95], [.8, .74], [.91, .3], [1, 0]].forEach(([at, v]) => g.addColorStop(at, rgb(col, v * a))); k.fillStyle = g; k.beginPath(); k.arc(0, 0, 1, 0, 7); k.fill(); k.restore();
  for (let i = 0; i < 9; i++) { const t = (d.roll * 2.4 + i / 9) % 1, x = (noise(i + 5) - .5) * 1.5 * wide * deg; puff(k, x * (1 + .3 * t), (from + 1.5 + 9 * t) * deg, (2.2 + 2.4 * t) * deg, i % 3 ? [222, 222, 210] : [176, 178, 166], .3 * a * Math.sin(t * Math.PI), i); }
}

/* ---------------- the instrument ---------------- */
/* no more of the ground is worked out than there is window */
function windowBox(windows, art, [x, y, w, h]) {
  const s = art && art.sprites && art.sprites[windows], P = Array.isArray(windows) ? windows.flat() : s ? [[s[4], s[5]], [s[4] + s[2], s[5] + s[3]]] : [[x, y], [x + w, y + h]], X = P.map(p => p[0]), Y = P.map(p => p[1]);
  const a = Math.max(x, Math.floor(Math.min(...X))), b = Math.max(y, Math.floor(Math.min(...Y))); return [a, b, Math.min(x + w, Math.ceil(Math.max(...X))) - a, Math.min(y + h, Math.ceil(Math.max(...Y))) - b];
}
export function outside({ id = 'outside', view, cam, sky = 'land', art = null, windows = 'win', glass = [], fight = S => S.fight, gun, box = [0, 0, 1920, 1080] }) {
  const lens = cam, given = gun, shoots = S => typeof gun === 'function' ? gun(S) : gun, which = S => typeof sky === 'function' ? sky(S) : sky, [x, y, w, h] = box;
  return { id, view, kind: 'inst', deco: true, live: true, name: 'OUTSIDE', art, x, y, w, h,
    data(S) {
      const a = S.air, gun = shoots(S), F = fight(S) || {}, name = which(S), s = name && skyOf(name);
      const d = { name, v: s && s.ok ? 1 : 0, seen, hdg: r2(a.hdg), pitch: r2(a.pitch), bank: r2(a.bank), air: { tas: Math.round(a.tas), bank: r2(a.bank) } };
      const hit = gun && gun.flashes && F.gun && F.gun.on ? (F.foes || []).find(f => f.gone === null && F.gun.t > timeTo(f.rng * FT, gun.vm) && offBy({ air: a, fight: F }, f, gun.vm) < 26) : null;
      if (typeof cam === 'function') d.cam = cam(S);
      if (S.strike) d.land = groundData(S);
      d.foes = (F.foes || []).filter(f => !f.ground).map(f => ({ ...(f === hit && hit ? { sparks: 1 } : null), type: f.type || 'mig29', brg: Math.round(f.brg * 200) / 200, e: Math.round(elOf(S, f) * RAD * 4e4) / 4e4, rng: Math.round(f.rng * 2000) / 2000, hdg: r2(f.hdg ?? f.brg), bank: r2(f.bank || 0), pitch: r2(f.pitch || 0), burner: f.burner ? 1 : 0, smoke: f.smoke ? 1 : 0, gone: f.gone === null || f.gone === undefined ? null : r2(f.gone) })).filter(f => f.gone === null || f.gone < 34).filter(f => Math.abs(azOf(S, f)) < 80);
      if (hit) d.there = r2(timeTo(hit.rng * FT, gun.vm));                      // and those rounds go no further
      d.shots = (F.shots || []).filter(o => o.t < Math.min(o.tof, o.burn) + 15);
      d.gun = F.gun && F.gun.on ? r2(F.gun.t) + .001 : 0; if (gun && typeof given === 'function') d.how = gun;
      if (d.gun && d.land && gun) { const far = reach(S); if (far) d.there = r2(timeTo(far, gun.vm)); } if (F.bore) d.bore = F.bore; if (gun && gun.cloud && S.strike && S.strike.muzzle > .01) { d.cloud = r2(S.strike.muzzle); d.roll = r2(S.strike.now % 60); }
      return d;
    },
    draw(c, d, A) {
      const cam = d.cam || lens, how = d.how || gun, s = d.name ? SKIES[d.name] || SKIES.land : null, haze = s ? s.haze : [180, 200, 212];
      c.save();
      if (cam.deg * (c.getTransform ? c.getTransform().a : 1) > PER * .6) c.imageSmoothingQuality = 'low';      // sky and smoke are soft, and made bigger: nothing finer is to be seen in them
      if (Array.isArray(windows)) { c.beginPath(); windows.forEach(P => { P.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); }); c.clip('evenodd'); }
      else { c.beginPath(); c.rect(...windowBox(windows, art, [x, y, w, h])); c.clip(); }
      c.save(); c.translate(cam.x, cam.y); c.rotate(((cam.lean || 0) - d.bank) * RAD);
      if (d.land) {
        const over = windowBox(windows, art, [x, y, w, h]);
        c.restore(); c.save(); paintGround(c, d.land, cam, over, { sky: s, under: pitch => { if (s) paintSky(c, s, cam, { ...d, pitch }); } }); paintThings(c, d.land, cam, over, { sky: s }); c.translate(cam.x, cam.y); c.rotate(((cam.lean || 0) - d.bank) * RAD);
      } else if (s) Array.isArray(windows) ? paintSky(c, s, cam, d) : A.within(windows, b => paintSky(c, s, cam, d, b));
      d.foes.slice().sort((a, b) => b.rng - a.rng).forEach(f => { c.save(); foe(c, cam, d, f, haze); c.restore(); });
      d.shots.forEach(o => missile(c, cam, d, o, haze));
      c.restore();
      if (d.gun) { c.save(); if (cam.lean) { c.translate(cam.x, cam.y); c.rotate(cam.lean * RAD); c.translate(-cam.x, -cam.y); } tracers(c, cam, d, how); c.restore(); }
      if (d.cloud) { c.save(); c.translate(cam.x, cam.y); c.rotate((cam.lean || 0) * RAD); muzzle(c, cam.deg, d, how.cloud); c.restore(); }
      for (const g of glass) { if (g.mode) c.globalCompositeOperation = g.mode; c.fillStyle = typeof g.fill === 'function' ? g.fill(c, d) : g.fill; c.beginPath(); g.poly.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; }
      if (!Array.isArray(windows)) A.cut(windows);
      c.restore();
    } };
}
export { run };
