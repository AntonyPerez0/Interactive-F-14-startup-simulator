/* ============================================================
   JET KIT · PAINT
   What the pictures of the air (outside.js) and of the ground (terrain.js) are both made with: colours, solid
   bodies with a light on them, clouds of smoke, and light itself. Nothing here knows what it is a picture of.
   ============================================================ */
export const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (v, a = 1) => `rgba(${v.map(n => Math.round(clamp(n, 0, 255))).join()},${Math.round(a * 100) / 100})`;
export const less = (a, b) => a.map((v, i) => v - b[i]);

/* ---------------- solid bodies ---------------- feet: x forward, y right, z up. A face is its corners, its colour above and, if it has one, another below */
export const quad = (F, P, top, low = top, both = 0) => { const u = P[1].map((v, i) => v - P[0][i]), w = P[P.length - 1].map((v, i) => v - P[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; F.push({ P, n: n.map(v => v / l), m: P.reduce((s, p) => s.map((v, i) => v + p[i] / P.length), [0, 0, 0]), top, low, both }); };
/* a body: sections [x, half width, half height, z, y] from nose to tail, round or `square` */
export function body(F, S, top, low, n = 10, square = 0) {
  const ring = ([x, w, h, z = 0, y = 0]) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = 1 - square * .5, g = v => Math.sign(v) * Math.abs(v) ** q; return [x, y + w * g(s), z + h * g(c)]; });
  const R = S.map(ring);
  for (let i = 1; i < R.length; i++) for (let j = 0; j < n; j++) { const a = R[i - 1][j], b = R[i - 1][(j + 1) % n], c = R[i][(j + 1) % n], d = R[i][j]; const up = (a[2] + c[2]) / 2 >= (S[i][3] || 0) - S[i][2] * .15; quad(F, [a, b, c, d], up ? top : low); }
  const end = R[R.length - 1]; quad(F, end.slice().reverse(), [40, 38, 38]);
}
export const flat = (F, P, top, low, thick = 0) => { quad(F, P, top, low, 1); if (thick) { /* a leading edge that catches the light */ } };
export const twice = (F, P, top, low) => { flat(F, P, top, low); flat(F, P.map(([x, y, z]) => [x, -y, z]).reverse(), top, low); };
export const SUN = (() => { const v = [.42, -.5, .76], l = Math.hypot(...v); return v.map(n => n / l); })();
/* the axes of something that points along hdg, pitch and leans bank */
export function axes(hdg, pitch, bank) {
  const h = hdg * RAD, p = pitch * RAD, b = bank * RAD, F = [Math.cos(p) * Math.cos(h), Math.cos(p) * Math.sin(h), Math.sin(p)], r0 = [-Math.sin(h), Math.cos(h), 0], u0 = [-Math.sin(p) * Math.cos(h), -Math.sin(p) * Math.sin(h), Math.cos(p)];
  return [F, r0.map((v, i) => v * Math.cos(b) - u0[i] * Math.sin(b)), u0.map((v, i) => v * Math.cos(b) + r0[i] * Math.sin(b))];
}

/* ---------------- smoke and light ---------------- */
export const noise = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/* smoke and fire are stamped from a few soft, ragged clouds, painted once: smooth from near and far, and no two the same */
const clouds = [];
export function cloud(i, col) {
  const n = i & 3, key = col.map(v => Math.round(clamp(v, 0, 255) / 12) * 12).join(), row = clouds[n] || (clouds[n] = new Map());
  if (row.has(key)) return row.get(key);
  if (row.size > 60) row.clear();
  const o = typeof document !== 'undefined' && document.createElement('canvas'), k = o && o.getContext && o.getContext('2d'); if (!k) return null;
  o.width = o.height = 96;
  for (let j = 0; j < 26; j++) {
    const a = noise(j * 7 + n * 31) * 6.283, q = Math.sqrt(noise(j * 3 + n * 17 + 5)) * 25, R = 11 + noise(j + n * 11 + 90) * 13, x = 48 + Math.cos(a) * q, y = 48 + Math.sin(a) * q, l = .84 + .26 * (1 - (y - 22) / 52) + (noise(j + n * 5 + 40) - .5) * .16;      // lit from above
    const g = k.createRadialGradient(x, y, 0, x, y, R), c = key.split(',').map(v => v * l); g.addColorStop(0, rgb(c, .34)); g.addColorStop(.5, rgb(c, .16)); g.addColorStop(1, rgb(c, 0)); k.fillStyle = g; k.fillRect(0, 0, 96, 96);
  }
  row.set(key, o); return o;
}
export function puff(k, x, y, r, col, a, i = Math.floor(x + y)) {
  if (r < .4 || a < .01 || Math.abs(x) > 2600 || Math.abs(y) > 2600) return;
  const o = r > 2.5 && cloud(Math.abs(i), col), was = k.globalAlpha;
  if (o) { const t = noise(i) * 6.283; k.save(); k.globalAlpha = was * Math.min(1, a); k.translate(x, y); k.rotate(Math.sin(t) * .5); k.drawImage(o, 0, 0, 96, 96, -r * 1.35, -r * 1.35, r * 2.7, r * 2.7); k.restore(); return; }
  k.fillStyle = rgb(col, a); k.beginPath(); k.arc(x, y, r, 0, 7); k.fill();
}
/* light, not smoke: it is added to what is behind it */
export function glow(k, x, y, r, col, a) { if (r < .4 || a < .01) return; const g = k.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb([255, 255, 246], a)); g.addColorStop(.12, rgb(mix(col, [255, 250, 226], .6), a * .9)); g.addColorStop(.3, rgb(col, a * .42)); g.addColorStop(.6, rgb(col, a * .1)); g.addColorStop(1, rgb(col, 0)); k.fillStyle = g; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); }
/* smoke along a line of points { x, y, w half its width, a how thick, col, s a number of its own }: clouds a third of a width apart, a thin line where it is far away */
export function ribbon(k, P) {
  let left = 0, room = 420;
  for (let i = 1; i < P.length; i++) {
    const p = P[i - 1], q = P[i], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy), w = (p.w + q.w) / 2; if (l > 3200 || p.a + q.a < .01) { left = 0; continue; }
    if (w < 2.2) { k.strokeStyle = rgb(p.col, (p.a + q.a) / 2 * clamp(w, .35, 1)); k.lineWidth = Math.max(1, w * 1.7); k.lineCap = 'butt'; k.beginPath(); k.moveTo(p.x, p.y); k.lineTo(q.x, q.y); k.stroke(); left = 0; continue; }
    const gap = Math.max(1.4, w * .42);
    for (let d = left; d < l; d += gap) { if (--room < 0) return; const t = l ? d / l : 0, W = p.w + (q.w - p.w) * t, n = Math.round((p.s ?? i) * 97 + d / gap), j = (noise(n) - .5) * W * .34; puff(k, p.x + dx * t - dy / (l || 1) * j, p.y + dy * t + dx / (l || 1) * j, W * (.9 + noise(n + 7) * .35), mix(p.col, q.col, t), (p.a + (q.a - p.a) * t) * .62, n); }
    left = Math.max(0, gap - ((l - left) % gap));
  }
}
