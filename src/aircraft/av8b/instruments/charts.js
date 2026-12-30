/* ============================================================
   AV-8B · INSTRUMENTS · THE CHARTS OF THE GROUND DRILLS
   The moving map has a paper chart of the country the drill is flown in. glass.js draws the one of Georgia and lays all of them; here are the others, drawn like it and as roughly:
     coast   the same sheet of Georgia with the Black Sea in the west of it (page 335), for the four markers of the F10 map
     gulf    the coast by Bandar Abbas with its islands (349, 352): the sea is gray, for the paler chart lies over it
     hama    the plain round Hamah with its web of roads, the green valley and the hills west of it (365 to 368, 380 to 384)
   Which one a drill has, and where on it the 0, 0 of kit/ground.js lies, is `map` in RUNS (plans.js). Units of the sheet: x east, y south, NM of them to a mile, the middle of it 0, 0. The shore of the gulf runs as it does in the
   window near him, and from there on about as it does. Towns are where they are, near enough; nothing on it is to be read off.
   ============================================================ */
export const NM = 6.7, SEA = '#a3d3dc';
const at = P => P.map(([e, n]) => [e * NM, -n * NM]);                        // miles east and north
const BLACK_SEA = [[-340, -190], [-318, -90], [-300, -34], [-296, 0], [-293, 24], [-290, 64], [-284, 112], [-272, 160], [-262, 200], [-250, 236], [-262, 262], [-292, 300], [-300, 340], [-400, 340], [-400, -190]];
const SHEETS = {
  gulf: {
    under: '#aab4c0', edge: 'rgba(66,84,104,.8)', low: [212, 200, 166], high: [198, 160, 118], rough: .55, plain: 26,
    land: [at([[-60, -16], [-48, -14], [-36, -12], [-26, -9], [-14, -5], [-6, 0], [-3, .4], [-1, .05], [0, -.22], [1, -.48], [2.4, -.1], [4, 1.6], [7, 3], [10, 3.6], [15, 3.2], [22, 1.6], [30, 1], [36, -6], [40, -20], [42, -44], [60, -60], [60, 60], [-60, 60]]),
      at([[11, -9.5], [4, -9], [-4, -12], [-10, -11.5], [-16, -11], [-18, -15], [-26, -20], [-38, -26], [-43, -30], [-30, -29], [-14, -24], [-4, -19], [4, -16], [10, -13]]), at([[19, -2.4], [21, -1.8], [22.6, -3], [22, -4.8], [20, -5.2], [18.8, -4]]), at([[13, -14.6], [15.6, -13.6], [17.6, -15], [16.6, -17.4], [14, -17.6]])],
    towns: [[10.4, 4.6, 9, 'BANDAR ABBAS'], [10, -11, 4, 'Qeshm'], [-17.5, -13.5, 3, 'Laft'], [20.6, -3.4, 3, 'Hormuz'], [15.4, -15.4, 2.6, 'Larak'], [-26, -7.2, 4, 'Khamir'], [35, 2, 5, 'MINAB']],
    roads: [[[-60, -11], [-26, -6.4], [-12, -1.6], [-1, 2], [4, 3.4], [10.4, 5], [22, 4], [35, 2], [44, -10], [48, -40]], [[-1, 2], [0, .5]], [[10.4, 5], [9, 16], [14, 32], [10, 60]], [[-12, -1.6], [-18, 12], [-32, 26], [-40, 60]], [[10, -11], [-3, -15], [-17.5, -14], [-28, -22], [-40, -28]], [[35, 2], [34, 20], [42, 60]]],
    boxes: [[-9, 4, 13, 11, 6], [4, -8, 15, 9, 6], [-26, -4, 12, 14, 6]], grid: [1.5, 134, 134], figures: [['27', -20, -14], ['8', 9, 9], ['5', -34, 6], ['0', 24, -24]],
  },
  hama: {
    under: '#d6c994', edge: '', low: [220, 203, 134], high: [186, 146, 100], rough: .8, plain: 1e9,
    west: -23, south: 20, valley: at([[-17, 40], [-15, 20], [-13.5, 8], [-11, 2], [-8, -3], [-10, -6], [-15, -3], [-19, 6], [-20.5, 20], [-22, 40]]),
    towns: [[1.7, .9, 11, 'HAMAH'], [-.5, -23.5, 14, 'HIMS'], [15.8, -6.2, 6, 'Salamiyah'], [.3, -11.8, 5, 'Ar Rastan'], [-19, -3.6, 5, 'Masyaf'], [-16, 14, 5, 'As Suqaylabiyah'], [-5, 9, 5, 'Muhradah'], [-3.6, 19, 5, 'Khan Shaykhun'], [2, 8, 3, 'Taybat al Imam'], [6, 14, 3, 'Suran'], [-5, -5, 3, "Kafr Buhum"], [-3, 31, 6, "Ma'arrat"], [9, 5, 2.4, 'Umm Tuwaynah'], [20, 6, 2.6, "As Sa'n"], [-9, -9, 2.6, 'Hir Banafsih'], [24, -18, 3, 'Al Mukharram'], [9, -16, 2.6, 'Al Mishrifah']],
    /* the web: every town with its nearest ones, and the great roads */
    web: 4, roads: [[[-2, -44], [-.5, -23.5], [.3, -11.8], [1.7, .9], [1, 8], [-3.6, 19], [-3, 31], [-2, 48]], [[1.7, .9], [-5, 9], [-16, 14], [-26, 24]], [[1.7, .9], [15.8, -6.2], [30, -4], [48, -8]], [[1.7, .9], [-8, -1.6], [-19, -3.6], [-34, -8]]],
    rail: [[[-1, -44], [1, -23.5], [3, -11], [3.6, 1], [6, 14], [9, 30], [8, 48]]], river: [[[-3, -44], [-2.4, -24], [-1, -12], [3, -6], [1.7, .9], [-3, 6], [-9, 8.6], [-13, 14], [-15.6, 26], [-18, 48]]], grid: [-1, 100, 82], figures: [['37', 12, -20], ['12', 5, -8], ['16', -9, 3.5], ['28', 24, 14], ['35', -24, -20]],
  },
};
const area = (c, P) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); };

/* kind: see above. home: the sheet of Georgia; size: how wide a sheet is, fine: pixels to a unit; canvas, noise, line, spot, wind: glass.js has them */
export function chartOf(kind, { home, size, fine, canvas, noise, line, wind }) {
  const v = canvas(size * fine, size * fine), c = v && v.getContext('2d'); if (!c) return null; const half = size / 2, a = noise(kind.length * 31), b = noise(57), t = noise(211);
  /* a shore or a road does not run straight */
  const wavy = (P, by, s, shut) => P.flatMap((p, i) => { const q = P[i + 1] || shut && P[0]; if (!q) return [p]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m = Math.max(1, Math.round(L / 6)), x = (p[1] - q[1]) / L, y = (q[0] - p[0]) / L; return Array.from({ length: m }, (_, k) => { const f = k / m, X = p[0] + (q[0] - p[0]) * f, Y = p[1] + (q[1] - p[1]) * f, e = k ? (b(X / 9 + s + 90, Y / 9 + s + 90) - .5) * by : 0; return [X + x * e, Y + y * e]; }); });
  const base = () => c.setTransform(fine, 0, 0, fine, half * fine, half * fine); c.lineCap = c.lineJoin = 'round';
  const say = (s, x, y, h, ink, o = 'bold') => { c.save(); c.font = `${o} ${h}px Arial, Helvetica, sans-serif`; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.restore(); };
  if (kind === 'coast') {
    if (!home) return null; c.drawImage(home, 0, 0); base(); area(c, wavy(BLACK_SEA, 9, 4, true)); c.fillStyle = SEA; c.fill(); c.strokeStyle = 'rgba(70,100,120,.8)'; c.lineWidth = 1; c.stroke(); return v;
  }
  const K = SHEETS[kind], R = v.width; base(); c.fillStyle = K.under; c.fillRect(-half, -half, size, size);
  /* the land: its colour goes from low to high, with shade on the slopes away from the north-west */
  const L = canvas(R, R), l = L && L.getContext('2d'); if (!l) return null;
  l.setTransform(fine, 0, 0, fine, half * fine, half * fine); l.fillStyle = '#d4c8a0'; if (K.land) for (const P of K.land) { area(l, wavy(P, 5, 2, true)); l.fill(); } else l.fillRect(-half, -half, size, size);
  if ('createImageData' in l) {
    const img = l.getImageData(0, 0, R, R), D = img.data, smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), G = Math.ceil(R / 3) + 2, H = new Float32Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const x = i * 3 / fine - half, y = j * 3 / fine - half, f = (a(x / 40 + 50, y / 40 + 50) + .5 * a(x / 17 + 70, y / 17 + 50) + .3 * b(x / 7 + 60, y / 7 + 60)) / 1.8, ridge = 1 - Math.abs(2 * a(x / 24 + 80, y / 50 + 80) - 1);
      const up = kind === 'gulf' ? smooth((-y - K.plain - x * .1) / 60) + smooth((x - 230) / 60) + (y > 60 && x < 80 ? .35 : 0) : smooth((K.west * NM - x + 14 * (f - .5)) / 24) + .22 * smooth((y - K.south * NM * .4 + x * .1) / 90) + .2 * smooth((-y - 150) / 80); H[j * G + i] = .12 * f + up * (.25 + .75 * ridge * f * 1.6);
    }
    for (let Y = 0, o = 0; Y < R; Y++) for (let X = 0; X < R; X++, o += 4) {
      if (!D[o + 3]) continue; const i = X / 3 | 0, j = Y / 3 | 0, k = j * G + i, u = X / 3 - i, w = Y / 3 - j, h = (H[k] * (1 - u) + H[k + 1] * u) * (1 - w) + (H[k + G] * (1 - u) + H[k + G + 1] * u) * w, slope = (H[k + 1] - H[k]) * .75 + (H[k + G] - H[k]) * .66, dark = Math.max(-.12, Math.min(.5, -slope * 6 * K.rough)), m = Math.min(1, h * 1.15), grain = 1 + ((X * 7919 + Y * 104729 ^ X * Y) % 13 - 6) * .004;
      for (let n = 0; n < 3; n++) D[o + n] = (K.low[n] + (K.high[n] - K.low[n]) * m) * (1 - dark) * grain;
    }
    l.putImageData(img, 0, 0);
  }
  c.drawImage(L, -half, -half, size, size); if (K.edge) { c.strokeStyle = K.edge; c.lineWidth = .9; for (const P of K.land) { area(c, wavy(P, 5, 2, true)); c.stroke(); } }
  if (K.valley) { c.save(); area(c, wavy(K.valley, 14, 6, true)); c.fillStyle = 'rgba(122,150,84,.62)'; c.fill(); c.restore(); }
  for (const P of K.river || []) { const Q = wavy(at(P), 12, 7); c.strokeStyle = '#6f9fb8'; c.lineWidth = 1.3; wind(c, Q); }
  const T = K.towns.map(([e, n, r, s]) => [e * NM, -n * NM, r, s]), road = (P, w, s) => { c.strokeStyle = 'rgb(92,72,70)'; c.lineWidth = w; wind(c, wavy(P, 7, s)); };
  /* small roads: from each town to its nearest ones, and in the plain from village to village */
  if (K.web) {
    const V = [...T, ...Array.from({ length: 210 }, (_, i) => [((i * .7549 + .5) % 1 - .5) * size, ((i * .5698 + .5) % 1 - .5) * size, 1]).filter(([x, y]) => x > K.west * NM && Math.abs(x) < half && Math.abs(y) < half)];
    V.forEach((p, i) => V.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1]), j]).sort((x, y) => x[0] - y[0]).slice(1, K.web).forEach(([, j]) => { if (j > i || i >= T.length) road([p, V[j]], .75, i + j); })); c.fillStyle = 'rgb(108,100,100)'; for (const [x, y] of V) c.fillRect(x - .9, y - .7, 1.8, 1.4);
  }
  K.roads.forEach((P, i) => road(at(P), 1.3, i * 5 + 2)); for (const P of K.rail || []) { const Q = wavy(at(P), 4, 40); c.strokeStyle = 'rgb(58,50,52)'; c.lineWidth = .9; wind(c, Q); c.lineCap = 'butt'; c.lineWidth = 3; c.setLineDash([.7, 12]); wind(c, Q); c.setLineDash([]); c.lineCap = 'round'; }
  for (const [x, y, r, s] of T) { c.beginPath(); for (let k = 0; k < 13; k++) { const u = k / 13 * 6.283, q = r * (.5 + .55 * t(x + 400 + Math.cos(u) * 1.7, y + 400 + Math.sin(u) * 1.7)); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(u) * q, y + Math.sin(u) * q * .85); } c.closePath(); c.fillStyle = 'rgb(118,110,112)'; c.fill(); say(s, x + 4, y + r * .7 + 3.6, s === s.toUpperCase() ? 6 : 4.4, '#3a3230'); }
  /* borders of the air, as large frames; the lines of the grid; a figure in each field for how high the ground is */
  c.strokeStyle = 'rgba(70,92,150,.55)'; c.lineWidth = 1.8; for (const [e, n, w, h, q] of K.boxes || []) { c.save(); c.translate(e * NM, -n * NM); c.rotate(q * Math.PI / 180); c.strokeRect(0, 0, w * NM, h * NM); c.restore(); }
  { const [turn, gx, gy] = K.grid; c.save(); c.rotate(turn * Math.PI / 180); c.strokeStyle = 'rgba(52,48,56,.6)'; c.lineWidth = .6; for (let g = -3.5; g < 4; g++) { line(c, [g * gx, -460], [g * gx, 460]); line(c, [-460, g * gy], [460, g * gy]); } c.restore(); }
  for (const [s, e, n] of K.figures) say(s, e * NM, -n * NM, 15, 'rgba(56,66,108,.75)'); return v;
}
