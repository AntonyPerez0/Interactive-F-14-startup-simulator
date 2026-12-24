/* ============================================================
   MIG-21BIS · THE GLASS
   What is drawn with light and shows in more than one photo: the words of the warning
   lights, the radar's screen, the net and the pipper of the gunsight, the lamps under their
   lenses, the wheels' own lights, and the figures in the little windows. A photo gives the
   corners of a thing; it is drawn on a flat sheet of its own and laid into them. What each
   shows comes from the systems file, as plain values.

   The photos were taken in the air, or in a lamp test, with a good deal alight. A word that
   is lit in the photo is painted over in the colour of its dark window, lit or not, so
   nothing shows through. Where there is a landscape behind the glass, at the gunsight, only
   a clean cut-out can take it off: `face`, laid down first. Every function takes one.

   Corners are top left, top right, bottom left, bottom right, in photo pixels, fitted to the
   edges of the windows in each photo, most of them within a pixel.
   ============================================================ */
import { FUEL, GEAR, LEFT, STORES, WARN, gearSays, radarPicture, radarSays, says, sightPicture, sightSays } from '../systems.js';

const RAD = Math.PI / 180, W = 1920, H = 1080;
export const INK = { green: ['#dcffd8', 'rgba(26,170,30,', '#06160a'], red: ['#ff2412', 'rgba(190,20,6,', '#120505'], yellow: ['#fbf01c', 'rgba(120,112,0,', '#0d0c04'] };      // the letters, what glows round them, and the glass behind

/* ---------------- laying a flat sheet into a photo ----------------
   in pieces, each with the lie of its own middle, because a canvas knows no perspective */
function homography([[x0, y0], [x1, y1], [x3, y3], [x2, y2]], w, h) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const at = (x, y) => { const u = x / w, v = y / h, z = g * u + k * v + 1; return [(a * u + b * v + x0) / z, (d * u + e * v + y0) / z]; };
  const lie = (x, y) => { const z = g * x / w + k * y / h + 1, [X, Y] = at(x, y), m = [(a - X * g) / z / w, (d - Y * g) / z / w, (b - X * k) / z / h, (e - Y * k) / z / h]; return [...m, X - m[0] * x - m[2] * y, Y - m[1] * x - m[3] * y]; };
  return { at, lie };
}
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
/* `out`: how far a thing may reach over the edge of the sheet */
function lay(c, q, w, h, paint, n = 1, out = 0) {
  const m = homography(q, w, h);
  if (n === 1) { c.save(); c.transform(...m.lie(w / 2, h / 2)); paint(c); c.restore(); return; }
  const o = w / 300;                                                       // pieces overlap, or a seam shows
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = w / n * i, y = h / n * j, X = x + w / n, Y = y + h / n, l = x - (i ? o : out), t = y - (j ? o : out), r = X + (i < n - 1 ? o : out), b = Y + (j < n - 1 ? o : out);
    c.save(); path(c, [[l, t], [r, t], [r, b], [l, b]].map(p => m.at(...p))); c.clip(); c.transform(...m.lie((x + X) / 2, (y + Y) / 2)); paint(c); c.restore();
  }
}
const frame = (pts, by = 2) => { const X = pts.map(p => p[0]), Y = pts.map(p => p[1]), x = Math.max(0, Math.floor(Math.min(...X) - by)), y = Math.max(0, Math.floor(Math.min(...Y) - by));
  return { x, y, w: Math.min(W, Math.ceil(Math.max(...X) + by)) - x, h: Math.min(H, Math.ceil(Math.max(...Y) + by)) - y }; };
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const record = (g, name, edge, rest) => ({ id: g.id, view: g.view, kind: 'inst', name: g.name || name, deco: g.deco, art: g.art, ...frame(edge), ...rest });
/* a sheet of `cols` by `rows` equal windows, w by h with gaps between: the corners of each */
const grid = (q, cols, rows, w, h, gx, gy) => { const m = homography(q, cols * (w + gx) - gx, rows * (h + gy) - gy); return (u, v) => { const x = u * (w + gx), y = v * (h + gy); return [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(p => m.at(...p)); }; };

/* ---------------- letters ----------------
   The cockpit is lettered in fat round capitals, every stroke equally thick, the O a circle. No computer is sure to have
   such a font, so here they are: width, then strokes, ten units high. `~` bends the stroke round its points. */
const ABC = {
  A: [7.6, '0,10 3.8,0 7.6,10', '1.5,6.7 6.1,6.7'], B: [5.4, '2.8,4.7 0,4.7 0,0 2.8,0', '~2.8,0 4.8,.3 4.8,4.4 2.8,4.7', '0,4.7 0,10 3,10', '~2.8,4.7 5.7,5 5.7,9.7 3,10'], C: [7, '~7,1.8 5.6,0 3.6,0 0,1.2 0,8.8 3.6,10 5.6,10 7,8.2'],
  D: [6.4, '2.2,0 0,0 0,10 2.2,10', '~2.2,0 6.8,.2 6.8,9.8 2.2,10'], E: [4.4, '4.4,0 0,0 0,10 4.4,10', '0,5 4,5'], F: [4.2, '4.2,0 0,0 0,10', '0,5 3.8,5'], G: [7.6, '~7,1.6 5.6,0 3.6,0 0,1.2 0,8.8 3.6,10 7.6,9.6 7.6,5.2', '7.6,5.2 4.4,5.2'],
  H: [6, '0,0 0,10', '6,0 6,10', '0,5 6,5'], I: [0, '0,0 0,10'], J: [3.6, '3.6,0 3.6,7', '~3.6,7 3.6,10 1.4,10 0,9'], K: [5.8, '0,0 0,10', '5.4,0 0,5.8', '1.9,4 5.8,10'], L: [4, '0,0 0,10 4,10'], M: [8, '0,10 1.2,0 4,7.6 6.8,0 8,10'], N: [6.2, '0,10 0,0 6.2,10 6.2,0'],
  O: [8.4, '~4.2,0 8.4,0 8.4,10 4.2,10', '~4.2,0 0,0 0,10 4.2,10'], P: [5, '0,10 0,0 2.6,0', '~2.6,0 5.4,.2 5.4,5.4 2.6,5.6', '2.6,5.6 0,5.6'], R: [5.4, '0,10 0,0 2.6,0', '~2.6,0 5.4,.2 5.4,5.2 2.6,5.4', '2.6,5.4 0,5.4', '2.6,5.4 5.6,10'],
  S: [4.8, '~4.6,1.4 4,0 .3,-.3 .2,2.5 .3,4.6 4.8,4.4 4.8,7.4 4.8,10.4 .8,10.4 0,8.2'], T: [5, '0,0 5,0', '2.5,0 2.5,10'], U: [5.8, '0,0 0,6.6', '~0,6.6 0,10.2 5.8,10.2 5.8,6.6', '5.8,6.6 5.8,0'], V: [6.8, '0,0 3.4,10 6.8,0'], W: [9.6, '0,0 2.5,10 4.8,1.6 7.1,10 9.6,0'],
  X: [6, '0,0 6,10', '6,0 0,10'], Y: [6, '0,0 3,4.8 6,0', '3,4.8 3,10'], Z: [5.4, '0,0 5.4,0 0,10 5.4,10'],
  0: [5.6, '~2.8,0 5.6,0 5.6,10 2.8,10', '~2.8,0 0,0 0,10 2.8,10'], 1: [2, '0,1.8 2,0 2,10'], 2: [5, '~.2,2.6 .4,0 4.8,-.4 4.9,2.8 4.8,5 2,7 0,10', '0,10 5,10'], 3: [4.8, '~.2,1.6 1,-.2 4.6,-.4 4.6,2.4 4.6,4.6 2.6,4.8 1.8,4.8', '~1.8,4.8 4.9,4.8 5.2,9.8 2.4,10 .8,10 0,8.4'],
  4: [5.6, '4.2,10 4.2,0 0,7 5.6,7'], 5: [4.8, '4.4,0 1,0 .5,4.4', '~.5,4.4 2,3.6 5,4 5,7 5,10 1.4,10.8 0,8.6'], 6: [5.2, '3.8,0 .8,4.8', '~2.6,3.8 -.8,4 -.8,10 2.6,10 6,10 6,4 2.6,3.8'], 7: [5, '0,0 5,0 1.6,10'], 8: [5, '~2.5,4.7 -.2,4.6 -.2,0 2.5,0 5.2,0 5.2,4.6 2.5,4.7', '~2.5,4.7 -.8,4.9 -.8,10 2.5,10 5.8,10 5.8,4.9 2.5,4.7'], 9: [5.2, '1.4,10 4.4,5.2', '~2.6,6.2 6,6 6,0 2.6,0 -.8,0 -.8,6 2.6,6.2'],
  '\u00b0': [1.8, '~.9,0 1.9,0 1.9,2 .9,2 -.1,2 -.1,0 .9,0'], ' ': [1.4],
};
const POINTS = Object.fromEntries(Object.entries(ABC).map(([k, [w, ...runs]]) => [k, { w, runs: runs.map(r => ({ bent: r[0] === '~', p: r.replace('~', '').split(' ').map(q => q.split(',').map(Number)) })) }]));
/* x, y is the middle of the word, h the height of its letters. Wider than `most`, and it is squeezed */
function words(c, s, x, y, h, { ink = '#fff', thick = 2.35, gap = 3.5, most, lean = 1 } = {}) {
  const wide = [...s].reduce((n, t) => n + (POINTS[t] || POINTS[' ']).w + gap, -gap) + thick, k = h / (10 + thick), kx = Math.min(k * lean, most ? most / wide : 9);
  c.save(); c.translate(x - (wide - thick) / 2 * kx, y - 5 * k); c.strokeStyle = ink; c.lineWidth = thick * (k + kx) / 2; c.lineJoin = 'round'; c.lineCap = 'butt';
  let at = 0;
  for (const t of s) {
    const l = POINTS[t] || POINTS[' '], X = p => (at + p[0]) * kx, Y = p => p[1] * k;
    for (const { bent, p } of l.runs) {
      c.beginPath(); c.moveTo(X(p[0]), Y(p[0]));
      if (!bent) p.slice(1).forEach(q => c.lineTo(X(q), Y(q)));
      else if (p.length === 4) c.bezierCurveTo(X(p[1]), Y(p[1]), X(p[2]), Y(p[2]), X(p[3]), Y(p[3]));
      else for (let i = 1; i < p.length - 1; i++) { const e = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; c.quadraticCurveTo(X(p[i]), Y(p[i]), X(e), Y(e)); }
      c.stroke();
    }
    at += l.w + gap;
  }
  c.restore();
}

/* ============================================================
   THE WARNING LIGHTS      warnLts, leftLts, fuelLts, storeLts({ id, view, name, deco, face, art })
   Blocks of black windows. Dark, there is nothing to be seen in them; lit, the letters shine and the glass round them
   glows. `clip` is the part that can be seen, where something stands in front. `none` is said when all are out.
   ============================================================ */
export const BLOCK = {
  warn: { list: WARN, name: 'WARNING LIGHTS', cols: 2, h: 43, gx: 31, gy: 14,
    engine: { q: [[1450, 402.5], [1630, 416.7], [1434.2, 608.3], [1607.1, 626.7]] }, front: { q: [[1376.2, 924.5], [1451.2, 937.5], [1369.2, 1008.8], [1443, 1022]] }, rfront: { q: [[497.1, 441.7], [642.9, 401.7], [512.9, 643.3], [652.1, 596.7]] } },
  left: { list: LEFT, name: 'LIGHTS LEFT OF THE EGT DIAL', cols: 1, h: 46, gx: 0, gy: 10,
    engine: { q: [[1000, 468.3], [1085.8, 466.7], [1001.7, 641.7], [1086.7, 639.2]] }, main: { q: [[1703.5, 676.8], [1762.4, 675.9], [1674.7, 797.1], [1733.5, 795]] }, front: { q: [[1194.5, 948.8], [1224.5, 948.8], [1193.5, 1013], [1224.5, 1013.8]] },
    rfront: { q: [[185.2, 693.8], [257.2, 647.5], [220.2, 876.2], [281, 833]], clip: [[222, 640], [220, 685], [218, 715], [210, 735], [202, 782], [202, 890], [299, 890], [299, 630]] } },
  fuel: { list: FUEL, name: 'FUEL LIGHTS', cols: 1, h: 46, gx: 0, gy: 8,
    engine: { q: [[1438.3, 673.8], [1518.3, 678.3], [1429.2, 830], [1505.8, 835.8]] }, front: { q: [[1371.5, 1032.5], [1405.8, 1038.8], [1368, 1107], [1402, 1113.2]] }, rfront: { q: [[531.7, 705], [594.2, 687.1], [538.8, 850], [604.2, 828.8]] } },
  /* three blocks side by side, each with a lie of its own */
  stores: { list: STORES, name: 'PYLON AND TANK LIGHTS', cols: 1, rows: 4, h: 46, gx: 0, gy: 8,
    ped: { q: [[791.6, 459.1], [871.2, 475.6], [775.9, 623.1], [854.1, 640.3]], more: [[[898.8, 482.5], [985.3, 502.8], [877.5, 653.8], [963.4, 670]], [[1005.6, 509.1], [1095.6, 527.8], [980, 675.6], [1066.6, 694.4]]] } },
};
function win(c, q, wh, text, ink, on) {                                     // one window, 100 by wh
  const [letters, glow, glass] = INK[ink || 'green'];
  lay(c, q, 100, wh, k => {
    k.fillStyle = 'rgb(3,4,3)'; k.beginPath(); k.roundRect(3, 2, 94, wh - 4, 3); k.fill();
    if (!on) return;
    k.fillStyle = glass; k.fillRect(3, 2, 94, wh - 4);
    k.save(); k.translate(50, wh / 2); k.scale(1, wh / 100); const s = k.createRadialGradient(0, 0, 4, 0, 0, 50);      // the light hangs about the word and is gone at the frame
    s.addColorStop(0, glow + '.36)'); s.addColorStop(.55, glow + '.22)'); s.addColorStop(1, glow + '0)'); k.fillStyle = s; k.fillRect(-47, -47, 94, 94); k.restore();
    k.shadowColor = glow + '1)'; k.shadowBlur = 7;
    const L = text.split('|'); L.forEach((t, i) => words(k, t, 50, wh / 2 + (i - (L.length - 1) / 2) * wh * .335, wh * .3, { ink: letters, most: 82, lean: .84, thick: 2.9, gap: 3.9 }));
  });
}
function block(kind) {
  const b = BLOCK[kind];
  return g => {
    const s = { ...b[g.view], ...g }, rows = b.rows || b.list.length / b.cols, blocks = [s.q, ...(s.more || [])].map(q => grid(q, b.cols, rows, 100, b.h, b.gx, b.gy));
    const items = b.list.map(([lamp, w, ink], i) => { const n = i % (rows * b.cols); return { lamp, w, ink, q: blocks[Math.floor(i / (rows * b.cols))](n % b.cols, Math.floor(n / b.cols)) }; }).filter(i => i.q[2][1] < H + 20 && i.q[0][1] < H - 4);
    return record(g, b.name, items.flatMap(i => i.q), {
      data: S => ({ on: items.map(i => S.caution[i.lamp] ? 1 : 0).join('') }),
      draw(c, d, A) {
        if (g.face) A.face(g.face);
        c.save(); if (s.clip) { path(c, s.clip); c.clip(); }
        items.forEach((i, n) => { const on = d.on[n] === '1'; if (on || !g.face) win(c, i.q, b.h, i.w, i.ink, on); });
        c.restore();
      },
      read: S => says(S, b.list, g.none || 'all dark'),
    });
  };
}
export const warnLts = block('warn'), leftLts = block('left'), fuelLts = block('fuel'), storeLts = block('stores');

/* ============================================================
   THE WHEELS AND FLAPS      gearLts({ id, view, name, deco, face, art })
   Three red lights with the wheels up, three green with them down, none while they move; and the words GEAR DOWN,
   FLAPS OUT, AIRBRAKE OUT. `legs`: left, nose, right, each with the middle of the red light, half its size and lean, and the
   middle of the green one. In both photos the reds are burned in: they stay as they are while they are lit, and are painted over when not.
   `behind`: what can be seen of FLAPS OUT past the gear lever, which hangs in front of it while it stands in the middle.
   ============================================================ */
export const WHEELS = {
  lfront: { win: [[[1221.7, 541.7], [1301, 552.7], [1219.3, 570.7], [1298.3, 583.3]], [[1467.3, 585], [1548.3, 596], [1464, 616], [1544, 627.3]], [[1459.3, 632.7], [1538.3, 643.3], [1456.7, 661.7], [1533.3, 674]]],
    legs: [[1333.3, 567.3, 13, 6, 5, 1324, 601.5], [1388.2, 560, 7, 11, 4, 1385, 595], [1438.4, 587.5, 13, 6, 5, 1430, 621.5]], green: [5.5, 9.5, 6], behind: [1, [[1512, 540], [1492, 622], [1492, 640], [1600, 640], [1600, 540]]] },
  main: { win: [], legs: [[249.5, 874.5, 10, 5, -28, 253.5, 903.8], [280, 844.5, 5, 7, -20, 286, 872], [316, 840, 9, 5, -26, 321.7, 866]], green: [4, 7, 8] },
};
/* a small green glass, longer than wide: the lamp sits behind its upper half */
function pill(c, x, y, w, h, lean) {
  c.save(); c.translate(x, y); c.rotate(lean * RAD);
  c.shadowColor = 'rgba(0,190,30,.55)'; c.shadowBlur = w; c.fillStyle = '#07821a'; c.beginPath(); c.roundRect(-w, -h, w * 2, h * 2, w * .8); c.fill(); c.shadowBlur = 0; c.clip();
  let f = c.createRadialGradient(-w * .1, -h * .3, 0, 0, -h * .1, h * 1.15); [[0, '#2fe04c'], [.4, '#14c232'], [.75, '#0a9a22'], [1, '#056a14']].forEach(([at, k]) => f.addColorStop(at, k)); c.fillStyle = f; c.fillRect(-w, -h, w * 2, h * 2);
  c.fillStyle = 'rgba(0,70,10,.28)'; c.beginPath(); c.moveTo(-w, -h * .1); c.quadraticCurveTo(0, h * .12, w, -h * .22); c.lineTo(w, h); c.lineTo(-w, h); c.closePath(); c.fill();
  c.restore();
}
export function gearLts(g) {
  const s = { ...WHEELS[g.view], ...g };
  return record(g, 'WHEELS AND FLAPS', [...s.win.flat(), ...s.legs.flatMap(([x, y, a, b]) => [[x - a * 1.6, y - b * 1.6], [x + a * 1.6, y + b * 1.6 + 30]])], {
    data: S => ({ legs: S.caution.green ? 'green' : S.caution.red ? 'red' : '', on: GEAR.map(([k]) => S.caution[k] ? 1 : 0).join(''), mid: s.behind && S.sw.gearLever === 'neutral' ? 1 : 0 }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      const blob = (x, y, a, b, turn, ink, glow) => { c.save(); c.translate(x, y); c.rotate(turn * RAD); if (glow) { c.shadowColor = glow; c.shadowBlur = 8; } c.fillStyle = ink; c.beginPath(); c.ellipse(0, 0, a, b, 0, 0, 7); c.fill(); c.restore(); };
      for (const [x, y, a, b, turn, gx, gy] of s.legs) {
        if (!g.face && d.legs !== 'red') blob(x, y, a + 3.5, b + 3, turn, 'rgb(18,11,9)');
        if (g.face && d.legs === 'red') blob(x, y, a, b, turn, '#ff1c08', 'rgba(255,40,10,.8)');
        if (d.legs === 'green' && gx) pill(c, gx, gy, ...s.green);
      }
      s.win.forEach((q, i) => { if (d.on[i] !== '1') return; c.save(); if (d.mid && s.behind[0] === i) { path(c, s.behind[1]); c.clip(); } win(c, q, 38, GEAR[i][1], GEAR[i][2], true); c.restore(); });
    },
    read: gearSays,
  });
}

/* ============================================================
   LAMPS UNDER A LENS      lens({ id, view, name, items:LENS.…, none, says, deco, face, art })
   at: the middle of the glass, half its width and height, lean. The light falls through a shade with openings: `n` 3, three petals that meet
   in the middle; `dots`, the same three apart; `n` 4, the four wedges of SORC. Without either it is a plain bright spot. `bar` is the long red
   light beside the sight, `band` the edge of glass under the cap on the canopy rail. `lit`: the photo has it burning, so it is left alone
   while it is lit, and a dark glass is laid over it when it is out. With a clean cut-out for one of several lamps give `face` by name, { egress:'…' }:
   it is laid down only while that lamp is out, and one that is `lit` keeps its light from the photo.
   Glass has its colour without light too: ERR is red, and ATC RESP amber, in a jet without power (p94, p160, p203). ERR does not burn in any photo.
   ============================================================ */
export const LENS = {
  oil_engine: [{ k: 'oilLt', w: 'OIL', n: 3, at: [1042.5, 164, 24, 24], lit: 1 }], oil_main: [{ k: 'oilLt', w: 'OIL', n: 3, at: [1808, 443, 17, 17] }], oil_rfront: [{ k: 'oilLt', w: 'OIL', n: 3, at: [187, 306, 22, 24] }], oil_front: [{ k: 'oilLt', w: 'OIL', n: 3, at: [1213, 829, 13, 12] }],
  sorc_main: [{ k: 'sorc', w: 'SORC', n: 4, at: [915, 244, 32, 33] }], sorc_front: [{ k: 'sorc', w: 'SORC', n: 4, at: [787, 752.5, 15, 16] }],
  gyro_main: [{ k: 'cage', w: 'GYROS', n: 3, at: [1628, 848, 18, 15] }], gyro_engine: [{ k: 'cage', w: 'GYROS', n: 3, at: [952, 715, 24, 24] }], gyro_ped: [{ k: 'cage', w: 'GYROS', n: 3, at: [1577, 48, 34, 27] }], gyro_front: [{ k: 'cage', w: 'GYROS', n: 3, at: [1169, 1044, 12, 10] }], gyro_rfront: [{ k: 'cage', w: 'GYROS', n: 3, at: [207, 983, 17, 21] }],
  arrest_main: [{ k: 'arrest', w: 'ARREST', n: 3, at: [687, 601, 13, 13] }], arrest_front: [{ k: 'arrest', w: 'ARREST', n: 3, at: [677, 921, 8, 8] }],
  sight_sight: [{ k: 'lnch', w: 'LNCH', dots: 1, at: [656.5, 498.5, 17, 18, 70] }, { k: 'lockLt', w: 'LOCK', ink: 'green', at: [891, 569.5, 13, 13] }, { k: 'egress', w: 'EGRESS', dots: 1, at: [1206, 489, 22, 23, 90], lit: 1 }],
  sight_front: [{ k: 'lnch', w: 'LNCH', dots: 1, at: [763, 443, 9, 9, 70] }, { k: 'lockLt', w: 'LOCK', ink: 'green', at: [876, 477, 6, 6] }, { k: 'egress', w: 'EGRESS', dots: 1, at: [1028.2, 441.4, 12.6, 12, 90], lit: 1 }],
  r60_sight: [{ k: 'r60', w: '62', n: 3, ink: 'green', at: [1375, 1050, 16, 16, 30] }], r60_front: [{ k: 'r60', w: '62', n: 3, ink: 'green', at: [1106, 700, 9, 9, 30] }], r60_main: [{ k: 'r60', w: '62', n: 3, ink: 'green', at: [1639, 141, 16, 16, 30] }],
  sua_sight: [{ k: 'sua', w: 'ANGLE OF ATTACK', bar: 1, at: [693, 232, 26, 17] }, { k: 'sua', w: '', bar: 1, at: [1335, 230, 27, 17] }], sua_front: [{ k: 'sua', w: 'ANGLE OF ATTACK', bar: 1, at: [765.5, 297.5, 15, 9], lit: 1 }, { k: 'sua', w: '', bar: 1, at: [1101.5, 296.5, 15, 9], lit: 1 }],
  seal_lfront: [{ k: 'sealLt', w: 'CANOPY', at: [1437, 12, 17, 9], band: [[1419, 3], [1423, 12], [1431, 18], [1443, 20.5], [1453, 19], [1452, 12], [1440, 10.5], [1429, 6]] }],
  seal_main: [{ k: 'sealLt', w: 'CANOPY', at: [184, 461, 14, 6], band: [[170, 456.4], [170.7, 461.4], [176.4, 464.3], [183.6, 465.4], [192.1, 464.6], [197, 462.5], [197, 457], [183.6, 457.5]] }], seal_front: [{ k: 'sealLt', w: 'CANOPY', at: [437.5, 869, 7, 3], band: [[431.3, 867.3], [432.5, 870.7], [437.7, 871.4], [442.8, 870.3], [443.7, 868.1]] }],
  stab_lfront: [{ k: 'stab', w: 'STAB', ink: 'green', at: [1377, 825.4, 12.5, 11], lit: 1 }], stab_main: [{ k: 'stab', w: 'STAB', ink: 'green', at: [344.5, 1012, 6.5, 7] }],
  iff_rcon: [{ k: 'iffTr', w: 'TRANSP', n: 3, ink: 'green', at: [1036.5, 641, 18, 16, 20], lit: 1 }, { k: 'iffCod', w: 'COD', n: 3, ink: 'green', at: [1038, 702, 19, 17, 20] }, { k: 'iffDec', w: 'DEC', n: 3, ink: 'green', at: [1035, 760, 18, 17, 20] }],
  iff_rfront: [{ k: 'iffTr', w: 'TRANSP', n: 3, ink: 'green', at: [1574, 860.5, 18, 16, 20], lit: 1 }, { k: 'iffCod', w: 'COD', n: 3, ink: 'green', at: [1567, 920, 18, 16, 20] }, { k: 'iffDec', w: 'DEC', n: 3, ink: 'green', at: [1555, 982, 17, 16, 20] }],
  rad_rfront: [{ k: 'radErr', w: 'ERR', n: 3, at: [683, 721, 13, 13] }, { k: 'radLow', w: 'LOW ALT', n: 3, ink: 'green', at: [771, 729, 13, 13] }, { k: 'radBeam', w: 'LOCKED BEAM', n: 3, ink: 'green', at: [861, 740, 13, 13] }], rad_rcon: [{ k: 'radErr', w: 'ERR', n: 3, at: [99, 642, 13, 13] }, { k: 'radLow', w: 'LOW ALT', n: 3, ink: 'green', at: [204, 636, 13, 13] }, { k: 'radBeam', w: 'LOCKED BEAM', n: 3, ink: 'green', at: [304, 631, 13, 13] }],
  rsbn_lcon: [{ k: 'rsbnLt', w: 'RSBN', n: 3, ink: 'green', at: [918, 485, 13, 13], lit: 1 }, { k: 'rsbnLt', w: '', n: 3, ink: 'green', at: [993, 483, 13, 13], lit: 1 }], rsbn_lchute: [{ k: 'rsbnLt', w: 'RSBN', n: 3, ink: 'green', at: [1746, 138, 27, 18, -24], lit: 1 }, { k: 'rsbnLt', w: '', n: 3, ink: 'green', at: [1872, 142, 27, 18, -24], lit: 1 }], rsbn_lfront: [{ k: 'rsbnLt', w: 'RSBN', n: 3, ink: 'green', at: [133, 531, 14, 12, 10] }, { k: 'rsbnLt', w: '', n: 3, ink: 'green', at: [221, 511, 14, 12, 10] }],
  atc_sight: [{ k: 'atcResp', w: 'ATC RESP', ink: 'amber', at: [1711, 748.7, 17.8, 18.3], lit: 1 }], atc_front: [{ k: 'atcResp', w: 'ATC RESP', ink: 'amber', at: [1264.9, 562.4, 10.4, 9.4], lit: 1 }],
};
const SHINE = { red: ['#ff1a0c', '255,30,10', 'rgb(37,9,11)', '#ff5040'], green: ['#16f050', '30,230,80', 'rgb(16,42,26)', '#6cffa0'], amber: ['#ff8a18', '255,130,20', 'rgb(66,30,10)', '#ffd060'] };      // full, glow, dark; and the brightest spot
/* one opening of the shade, pointing right, the middle of the glass at 0,0 and its edge at 1. It lies deep in the glass: bright at its wide end, and no edge is sharp */
function spot(c, x, a, b, ...stops) { c.save(); c.translate(x, 0); c.scale(a, b); const f = c.createRadialGradient(0, 0, 0, 0, 0, 1); stops.forEach(([at, k]) => f.addColorStop(at, k)); c.fillStyle = f; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
const OPENING = {
  petal(c, bright, full, glow) { spot(c, .2, .44, .22, [0, `rgba(${glow},.55)`], [.5, `rgba(${glow},.4)`], [1, `rgba(${glow},0)`]); spot(c, .46, .46, .32, [0, `rgba(${glow},.95)`], [.45, `rgba(${glow},.75)`], [1, `rgba(${glow},0)`]); spot(c, .66, .4, .46, [0, bright], [.3, full], [.58, `rgba(${glow},.75)`], [1, `rgba(${glow},0)`]); },
  dot(c, bright, full, glow) { spot(c, .46, .36, .3, [0, full], [.6, `rgba(${glow},.7)`], [1, `rgba(${glow},0)`]); spot(c, .6, .4, .42, [0, full], [.6, full], [.8, `rgba(${glow},.55)`], [1, `rgba(${glow},0)`]); },
  wedge(c, bright, full, glow) { spot(c, .5, .42, .24, [0, `rgba(${glow},.95)`], [.5, `rgba(${glow},.7)`], [1, `rgba(${glow},0)`]); spot(c, .74, .34, .46, [0, bright], [.35, full], [.66, `rgba(${glow},.8)`], [1, `rgba(${glow},0)`]); },
};
export function lens(g) {
  return record(g, 'LIGHT', g.items.flatMap(({ at: [x, y, a, b] }) => [[x - a * 1.8, y - b * 1.8], [x + a * 1.8, y + b * 1.8]]), {
    data: S => ({ on: g.items.map(i => S.caution[i.k] ? 1 : 0).join('') }),
    draw(c, d, A) {
      const each = g.face && typeof g.face === 'object';
      if (g.face && !each) A.face(g.face);
      g.items.forEach(({ k, at: [x, y, a, b, turn = 0], ink = 'red', n, dots, bar, band, lit }, i) => {
        const on = d.on[i] === '1', [full, glow, dark, bright] = SHINE[ink];
        if (each && g.face[k] && !on) return A.face(g.face[k]);
        if (g.face && !each ? !on : on === !!lit) return;                     // the photo, or its clean cut-out, has it right
        c.save();
        if (band) { path(c, band); c.fillStyle = '#ff2210'; c.shadowColor = `rgba(${glow},.8)`; c.shadowBlur = 5; c.fill(); c.restore(); return; }
        c.translate(x, y); c.rotate(turn * RAD); c.scale(a, b);
        const round = (r, stops, u = 0, v = 0) => { const f = c.createRadialGradient(u, v, 0, 0, 0, r); stops.forEach(([at, k]) => f.addColorStop(at, k)); c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
        if (bar) {
          c.fillStyle = 'rgb(26,5,5)'; c.beginPath(); c.roundRect(-1, -1, 2, 2, .15); c.fill();
          if (on) { const f = c.createRadialGradient(0, 0, .1, 0, 0, 1.6); f.addColorStop(0, '#ff8a3c'); f.addColorStop(.35, '#ff3a10'); f.addColorStop(.62, 'rgba(255,40,10,.55)'); f.addColorStop(1, 'rgba(255,40,10,0)'); c.fillStyle = f; c.fillRect(-1.7, -1.7, 3.4, 3.4); }
        } else if (!on && ink === 'amber') {                                   // amber without light: brown, black below, and the sky in its upper half
          round(1.06, [[0, 'rgb(112,58,18)'], [.4, 'rgb(86,41,13)'], [.75, 'rgb(46,21,9)'], [.94, 'rgb(20,12,9)'], [1, 'rgba(20,12,9,0)']], .2, -.3);
          c.translate(-.28, -.3); c.scale(1, .8); round(.62, [[0, 'rgba(226,188,146,.62)'], [.35, 'rgba(206,150,96,.34)'], [1, 'rgba(160,90,40,0)']]);
        } else if (k === 'stab') {                                                    // a lens deep in its ring: the light fills the lower part of it and has no edge
          if (!on) round(1.12, [[0, 'rgb(17,50,36)'], [.35, 'rgb(12,36,27)'], [.62, 'rgb(12,20,16)'], [.8, 'rgba(16,14,12,.96)'], [1, 'rgba(18,14,12,0)']], 0, -.1);
          else { round(1.5, [[.3, `rgba(${glow},.22)`], [1, `rgba(${glow},0)`]]); round(1, [[0, '#5cf674'], [.35, '#22e04a'], [.68, 'rgba(14,170,48,.9)'], [1, 'rgba(8,90,28,0)']], 0, .12); }
        } else if (!on) {
          round(1, [[0, dark], [.7, dark], [.92, 'rgba(9,8,8,.95)'], [1, 'rgba(9,8,8,.5)']]);
          c.rotate(-turn * RAD); c.translate(-.24, -.36); round(.42, [[0, 'rgba(255,255,255,.1)'], [1, 'rgba(255,255,255,0)']]);
        } else if (n || dots) {                                              // the glass stays dark, and the light stands in the openings
          const many = dots ? 3 : n, shape = OPENING[dots ? 'dot' : n === 4 ? 'wedge' : 'petal'];
          if (n === 4) round(1, [[0, 'rgba(120,8,8,.55)'], [.8, 'rgba(150,12,10,.55)'], [1, 'rgba(150,12,10,0)']]);
          else round(1.25, [[.3, `rgba(${glow},.2)`], [1, `rgba(${glow},0)`]]);
          for (let k = 0; k < many; k++) { c.save(); c.rotate((n === 4 ? 0 : -30) * RAD + k * 2 * Math.PI / many); shape(c, bright, full, glow); c.restore(); }
        } else {
          round(1.6, [[.4, `rgba(${glow},.4)`], [1, `rgba(${glow},0)`]]);
          round(1, [[0, bright], [.4, full], [.68, full], [.86, `rgba(${glow},.55)`], [1, `rgba(${glow},0)`]]);
        }
        c.restore();
      });
    },
    read: g.says || (S => g.items.filter(i => i.w && S.caution[i.k]).map(i => i.w + ' lit').join(', ') || g.none || 'out'),
  });
}

/* ============================================================
   THE RADAR'S SCREEN      radar({ id, view, name, deco, face, art })
   The sheet is the lit square in the middle, 480 by 480, as the photo `engine` has it: every mark on it was measured there,
   and falls on the same mark in `main` within two pixels. 0 km is 437 down, and every kilometre 12.6 higher.
   Lit, the square is olive at the edges and red-brown in the middle, brighter right of a line down the centre and green in the lower
   right corner: `base` and `red` are that light, measured on the photo with everything on it taken off. `print` is the ink of the scale and how
   strong it is, `mark` what the radar writes in, `haze` how much of the clutter gets through dark glass, `ghost` the shadow the scale throws on the glass behind it. `off` is for a photo that has the screen lit.
   `on`, two colours, is laid down in place of the light: a view gives clear ones where its `face` has the light in it.
   ============================================================ */
export const SCOPE = {
  engine: { q: [[555, 294.2], [779.2, 292.7], [560.8, 515.4], [785, 512.7]], off: ['rgb(24,17,34)', 'rgb(27,22,36)'], base: ['rgb(34,25,30)', 'rgb(38,35,45)'], red: .11, print: '172,102,62', ink: .4, mark: '#bcc41c', haze: .72, ghost: 0 },
  main: { q: [[1312, 492.5], [1479.7, 498.5], [1293, 650.8], [1456.9, 660.3]], off: ['rgb(30,8,8)', 'rgb(16,7,7)'], base: ['rgb(50,28,9)', 'rgb(47,27,9)'], red: .145, print: '176,124,94', ink: 1, mark: '#e0dc14', ghost: .3, n: 3 },
  front: { q: [[1007.9, 850.6], [1096.4, 850], [1010.2, 938], [1098.7, 936.9]], base: ['rgb(33,18,7)', 'rgb(30,17,7)'], red: .105, print: '164,112,84', ink: .9, mark: '#dcd816', ghost: 0 },
};
const LIT = [[66, 4], [420, 0], [478, 57], [477, 470], [470, 478], [34, 490], [1, 450], [-3, 74]];                // the lit square, its corners cut
const kmY = km => 437 - 12.6 * km, degX = a => 240 + a * 8.6;
const markX = km => km <= 5 ? km * 19.2 : km <= 10 ? 96 + (km - 5) * 12.8 : Math.min(220, 160 + (km - 10) * 6);       // where the locked picture has its 5 and its 10
function scale(c, ink) {                                                    // what is printed on the glass
  c.strokeStyle = c.fillStyle = ink; c.lineWidth = 3.4; c.lineCap = 'butt';
  const w = (s, x, y) => words(c, s, x, y, 19.5, { ink, thick: 1.75, gap: 2.8, lean: 1.3 });
  w('30', 240, 58); line(c, [180, 58], [206, 58]); line(c, [275, 57], [301, 57]);
  for (const x of [66, 144, 336, 412]) line(c, [x, 62], [x, 88]);
  w('20', 13, 194); line(c, [38, 193], [62, 192]); w('20', 468, 183); line(c, [418, 184], [442, 183]); w('10', 19, 321); line(c, [42, 320], [66, 319]); w('10', 470, 309); line(c, [418, 311], [442, 310]);
  frames(c); line(c, [240, 226], [240, 260]); line(c, [223, 243], [257, 243]); w('0', 243, 445);
  for (const [x, y, n] of [[145, 242, '5'], [337, 236, '5'], [80, 246, '10'], [400, 233, '10']]) { line(c, [x, y - 14], [x, y + 14]); w(n, x, y + 35); }
  c.lineWidth = 4; for (const [x, y] of [[70, 416], [148, 446], [337, 440], [412, 407]]) { path(c, [[x, y - 9], [x + 10, y + 8], [x - 10, y + 8]]); c.stroke(); }
}
function frames(c) { line(c, [230, 191], [215, 192], [219, 438], [270, 434], [268, 190], [253, 190]); c.beginPath(); c.arc(240, 243, 23, 0, 7); c.stroke(); }
/* the light in the square, and the shadow of the scale: the same marks a little larger, black and weak */
function shine(k, s) {
  let f = k.createLinearGradient(0, 0, 480, 0); f.addColorStop(0, s.base[0]); f.addColorStop(1, s.base[1]); k.fillStyle = f; k.fillRect(-40, -40, 560, 560);
  k.save(); k.globalCompositeOperation = 'lighter';
  f = k.createRadialGradient(290, 240, 0, 290, 240, 330); [[0, 1], [.35, .86], [.65, .45], [.85, .14], [1, 0]].forEach(([p, a]) => f.addColorStop(p, `rgba(255,8,2,${s.red * a * .72})`)); k.fillStyle = f; k.fillRect(-40, -40, 560, 560);
  f = k.createLinearGradient(208, 0, 480, 0); [[0, 0], [.2, 1], [.55, .65], [1, 0]].forEach(([p, a]) => f.addColorStop(p, `rgba(255,8,2,${s.red * a * .3})`)); k.fillStyle = f; k.fillRect(200, -40, 290, 560);
  k.restore();
  f = k.createLinearGradient(385, 415, 430, 455); f.addColorStop(0, 'rgba(18,30,8,0)'); f.addColorStop(1, 'rgba(18,30,8,.55)'); k.fillStyle = f; k.fillRect(300, 300, 220, 220);
  if (!s.ghost) return;
  k.save(); k.translate(238, 325); k.scale(1.11, 1.11); k.translate(-238, -325); k.strokeStyle = `rgba(8,4,2,${s.ghost})`; k.lineWidth = 5; frames(k); for (const [x, y] of [[145, 236], [337, 230], [80, 240], [400, 227]]) line(k, [x, y - 26], [x, y + 18]); k.restore();
}
/* a handful of numbers that are always the same: the clutter must not change at every frame */
const speck = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const wave = (x, by) => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return speck(i + by) * (1 - u) + speck(i + 1 + by) * u; };
/* what the ground sends back: narrow upright strips that run into one another, some bright, some dull, and cloudy from top to bottom. First the even
   band at the foot of the screen, then two banks 17 to 31 km out, low over the ground: from, to, top and bottom of each, and how far its lower edge sags */
const BANKS = [[22, 460, 345, 451, 0], [64, 352, 12, 104, 6], [26, 458, 88, 176, 26]];
function clutter(c, bank, strong) {
  const [from, to, top, foot, sag] = BANKS[bank], step = 5.5, n = Math.round((to - from) / step), soft = bank ? .2 : .07, by = bank * 211;
  for (let i = -1; i < n; i++) {
    const t = (i + .5) / n, side = Math.min(1, .3 + Math.min(i + 1, n - 1 - i) / (bank ? 5 : 9)), y = top + (bank ? 16 * (wave(i / 6, by + 40) - .5) : 0), h = foot - y + sag * (4 * t * (1 - t) + wave(i / 7, by + 90) - .5);
    const a = strong * side * (.42 + .42 * wave(i / 5.2, by + 300) + .4 * wave(i / 1.7, by + 500)), f = c.createLinearGradient(0, y, 0, y + h);
    f.addColorStop(0, 'rgba(166,176,0,0)'); f.addColorStop(1, 'rgba(166,176,0,0)');
    for (let k = 0; k < 7; k++) f.addColorStop(soft + (1 - 2 * soft) * k / 6, `rgba(166,176,0,${(a * (.72 + .4 * wave(i / 2.4, by + 700 + k * 37))).toFixed(3)})`);
    c.fillStyle = f; c.fillRect(from + i * step, y, step * 2, h);           // everywhere two strips deep, or a comb shows
  }
}
function picture(c, d, ink, haze = 1) {
  const bar = (x, y, w, h) => { const r = Math.min(2.4, Math.min(w, h) * .4); c.save(); c.fillStyle = ink; c.shadowColor = ink; c.shadowBlur = 3; c.globalAlpha = .96; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.restore(); };
  if (d.clutter && d.st !== 'lock') { clutter(c, 0, haze * Math.min(.66, .12 + .44 * d.clutter)); if (d.clutter > 1) { clutter(c, 1, haze * .42); clutter(c, 2, haze * .5); } }
  if (d.st === 'search') {
    bar(244, kmY(d.tdc + 2.8), 50, 6.5); bar(244, Math.min(434, kmY(Math.max(0, d.tdc - 2.8))), 50, 6.5);
    if (d.seen) {
      const x = degX(d.az), y = kmY(d.rng);
      if (d.iff) bar(x, y, 30, 7);                                           // one line: nobody answers
      else { bar(x, y, 28, 7); if (d.up >= 0) bar(x, y - 14, 7, 15); if (d.up <= 0) bar(x, y + 14, 7, 15); }
    }
  }
  if (d.st === 'lock') {
    const x = 240 + d.az * 10, y = 243 - d.el * 14, r = markX(d.rng);
    c.save(); c.translate(240, y); c.rotate(-d.bank * RAD);                  // the horizon reaches a little over the edge, as in DCS
    bar(-181, 0, 182, 8.5); bar(181, 0, 182, 8.5); bar(-r, -14, 5, 28); bar(r, -14, 5, 28);
    c.restore(); bar(x, y, 33, 8.5); bar(x, y - 18, 8, 22);
  }
}
export function radar(g) {
  const s = { ...SCOPE[g.view], ...g }, m = homography(s.q, 480, 480), n = s.n || 1;
  /* the lamps of the screen itself: a red ring for EGRESS, and SW OFF RADAR under it when the alcohol is gone */
  const ring = m.at(580, 210), foot = m.at(330, 552), big = Math.hypot(s.q[1][0] - s.q[0][0], s.q[1][1] - s.q[0][1]) / 480;
  return record(g, 'RADAR SCREEN', [...LIT.map(p => m.at(...p)), [ring[0] + 36 * big, ring[1]], [foot[0], foot[1] + 20 * big], m.at(480, 560), m.at(-34, 120), m.at(-34, 420)], {
    data: S => { const d = radarPicture(S); delete d.sweep; return d; },       // the beam cannot be seen in DCS
    draw(c, d, A) {
      const up = d.st !== 'off' && d.st !== 'stby', plain = t => k => { const f = k.createLinearGradient(0, 0, 480, 480); f.addColorStop(0, t[0]); f.addColorStop(1, t[1]); k.fillStyle = f; k.fillRect(-40, -40, 560, 560); };
      c.save();
      if (g.face) A.face(g.face);
      if (up || !g.face && s.off) lay(c, s.q, 480, 480, k => {
        k.save(); path(k, LIT); k.clip(); if (!up) plain(s.off)(k); else if (g.on) plain(g.on)(k); else shine(k, s); k.restore();
        if (up) { k.save(); if (d.st !== 'lock') { path(k, LIT); k.clip(); } picture(k, d, s.mark, s.haze); k.restore(); }
        k.save(); k.globalAlpha = up ? s.ink : .2; scale(k, `rgb(${s.print})`); k.restore();
      }, n, 34);
      if (d.egress) { c.strokeStyle = '#ff2a16'; c.shadowColor = 'rgba(255,40,16,.9)'; c.shadowBlur = 10; c.lineWidth = 17 * big; c.beginPath(); c.arc(...ring, 26 * big, 0, 7); c.stroke(); c.shadowBlur = 0; }
      if (d.swoff) { c.fillStyle = '#ff2a16'; c.shadowColor = 'rgba(255,40,16,.8)'; c.shadowBlur = 8; c.fillRect(foot[0] - 50 * big, foot[1] - 17 * big, 100 * big, 34 * big); c.shadowBlur = 0; words(c, 'SW OFF', foot[0], foot[1] - 7 * big, 12 * big, { ink: '#2a0403' }); words(c, 'RADAR', foot[0], foot[1] + 8 * big, 12 * big, { ink: '#2a0403' }); }
      c.restore();
    },
    read: radarSays,
  });
}

/* ============================================================
   THE GUNSIGHT      sight({ id, view, name, deco, face, art })
   The fixed net and the pipper, thrown on the slanted glass. Drawn in the pixels of the photo `sight` from the middle of the
   cross, where 17 are 10 thousandths. `at` and `k` are that middle and the scale in another photo; `clip` is the edge of the glass.
   It is light on glass, and what is behind shines through: `ink` is the net and the pipper at the middle of their knobs, measured against the photo with the
   net taken off. Greenish yellow before the brown clouds of `sight`, nearly white before the violet ones of `front`.
   Take the burned-in one off with a `face`: there are clouds behind it.
   ============================================================ */
export const SIGHT = {
  sight: { at: [982.8, 282.7], k: 1, ink: ['246,252,134', '244,242,112'], clip: [[826, 450], [812, 253], [797, 230], [810, 180], [847, 123], [900, 83], [963, 67], [1020, 65], [1077, 70], [1137, 90], [1187, 127], [1220, 180], [1238, 227], [1220, 253], [1203, 407], [1163, 450]] },
  front: { at: [919.4, 244.8], k: .705, ink: ['214,222,196', '232,234,196'], clip: [[840, 412], [830, 307], [824, 299], [832, 277], [851, 257], [882, 241], [905, 234], [935, 232], [962, 234], [989, 240], [1024, 257], [1043, 277], [1049, 299], [1043, 307], [1034, 407]] },
};
const GLOW = [0, .26, .45, .68], DOT = [0, .5, .86, 1];                       // dark, and three places of a knob
function net(c) {
  const both = f => { f(1); f(-1); }, tick = (y, w) => line(c, [-w, y], [w, y]);
  line(c, [0, -78], [0, 8]); tick(-69, 5); tick(-34, 5);
  both(s => { line(c, [s * 34, 0], [s * 17, 0]); line(c, [s * 34, -6], [s * 34, 6]); line(c, [s * 68, -6], [s * 68, 6]); });
  for (const y of [19.5, 40]) { line(c, [-4.5, y - 4.5], [4.5, y + 4.5]); line(c, [4.5, y - 4.5], [-4.5, y + 4.5]); }     // the two crosses, 11.5 and 26.5 thousandths under the middle
  for (const y of [34, 51]) for (const [a, b] of [[-10, -5], [5, 10]]) line(c, [a, y], [b, y]);
  line(c, [0, 28], [0, 34]); line(c, [0, 51], [0, 170]); for (const [y, w] of [[68, 10], [85, 5], [102, 9], [119, 5], [136, 9], [153, 5]]) tick(y, w);
  const dash = (r, a, b) => both(s => { c.beginPath(); for (let i = 0; i <= 6; i++) { const t = (a + (b - a) * i / 6) * RAD; c[i ? 'lineTo' : 'moveTo'](s * Math.cos(t) * r, Math.sin(t) * r); } c.stroke(); });
  dash(103.4, -9, 9); dash(103.4, 17, 27); dash(103.4, 35, 43); dash(103.4, 51, 61); dash(103.4, 68, 76);       // the ring of 60, and part of the one of 100
  dash(167, 51, 58); dash(167, 67, 75); dash(167, 82, 87);
  both(s => { const at = (r, a) => [s * Math.cos(a * RAD) * r, Math.sin(a * RAD) * r];
    line(c, at(84, 68), at(120, 66)); line(c, at(152, 68), at(176, 67));       // the marks for wings of 8, 12 and 15 metres at 400 m
    line(c, [s * 36, 36], [s * 129, 128]); for (const [x, y, h] of [[48, 48, 2.4], [61, 60, 2.4], [98, 97, 4], [120, 119, 13]]) line(c, [s * (x - h / 1.4), y + h / 1.4], [s * (x + h / 1.4), y - h / 1.4]); });
}
function ringOf(c) {                                                         // eight leaves round a point, each leaning a little, as if they turned
  c.beginPath(); c.arc(0, 0, 2.1, 0, 7); c.fill();
  for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * 45 * RAD); c.translate(17.6, 0); c.rotate(18 * RAD); c.beginPath(); c.moveTo(-4.8, 0); c.quadraticCurveTo(-1, -2.6, 4.8, 0); c.quadraticCurveTo(1, 2.6, -4.8, 0); c.closePath(); c.fill(); c.restore(); }
}
export function sight(g) {
  const s = { ...SIGHT[g.view], ...g };
  return record(g, 'SIGHT GLASS', s.clip, {
    data: sightPicture, smooth: { x: 4, y: 4 },
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      if (!d.net && !d.pip) return;
      c.save(); path(c, s.clip); c.clip(); c.translate(...s.at); c.scale(s.k, s.k); c.lineCap = 'round';
      if (d.net) for (const [wide, a] of [[4.2, .28], [2.1, .8]]) { c.strokeStyle = `rgba(${s.ink[0]},${GLOW[d.net] * a})`; c.lineWidth = wide; net(c); }       // a soft edge and a core
      if (d.pip) { c.translate(d.x, d.y); c.fillStyle = `rgba(${s.ink[1]},${DOT[d.pip]})`; ringOf(c); }
      c.restore();
    },
    read: sightSays,
  });
}
/* The two red windows of the sight, BASE and ANGLE. The photos have them lit; dark, the red goes and the figures with it */
export const WINDOWS = { sight: [[[846, 647], [895, 645], [847, 718], [897, 717]], [[1144, 647], [1194, 647], [1144, 719], [1194, 719]]], front: [[[857, 518], [880, 518], [856, 551], [880, 552]], [[998, 517], [1023, 517], [998, 551], [1022, 551]]] };
export function sightWindows(g) {
  const q = g.q || WINDOWS[g.view];
  return record({ deco: true, ...g }, 'SIGHT WINDOWS', q.flat(), {
    data: S => ({ on: S.power && S.sw.sightPwr === 'on' ? 1 : 0 }),
    draw(c, d, A) { if (g.face && !d.on) A.face(g.face); else if (!d.on) q.forEach(p => lay(c, p, 50, 72, k => { k.fillStyle = 'rgb(34,9,8)'; k.beginPath(); k.roundRect(0, 0, 50, 72, 6); k.fill(); })); },
  });
}

/* ============================================================
   FIGURES IN A WINDOW      figures({ id, view, name, what:'channel'|'code', deco, face, art })
   The radio's channel and the IFF code: white on a black wheel. The window is painted over, because the photo has one of its own in it.
   ============================================================ */
export const FIGURES = {
  channel: { rfront: { q: [[1137, 671], [1177, 672], [1136, 704], [1176, 705]] }, rcon: { q: [[581, 510], [626, 512], [580, 546], [625, 548]] } },
  code: { rfront: { q: [[1794, 925], [1834, 929], [1791, 961], [1831, 965]] }, rcon: { q: [[1249, 662], [1288, 666], [1249, 700], [1287, 704]] } },
};
export const channel = S => S.sw.radioCh, code = S => S.sw.iffCode.slice(1);
export function figures(g) {
  const s = { ...FIGURES[g.what][g.view], ...g }, read = g.what === 'code' ? code : channel;
  return record(g, g.what === 'code' ? 'IFF CODE' : 'RADIO CHANNEL', s.q, {
    data: S => ({ n: read(S) }),
    draw(c, d, A) {
      if (g.face) A.face(g.face);
      lay(c, s.q, 44, 36, k => { if (!g.face) { k.fillStyle = 'rgb(13,14,15)'; k.fillRect(0, 0, 44, 36); } words(k, d.n, 22, 18, 25, { ink: 'rgb(226,226,220)', thick: 1.9, gap: 3.4, lean: .86 }); });
    },
    read,
  });
}
