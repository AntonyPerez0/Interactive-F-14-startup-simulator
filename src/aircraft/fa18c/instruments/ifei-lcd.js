/* ============================================================
   F/A-18C · What the small windows share
   The photo is a screenshot, a little soft when you come close. Lettering
   drawn over it razor sharp gives itself away, so it is drawn on a sheet of
   its own at twice the photo and laid down from there.
   ============================================================ */
const SHARP = 2;
let sheet = null;

/* fn(c) paints in photo coordinates; the result lands on `c` inside the box */
export function soft(c, [x, y, w, h], fn) {
  if (typeof document === 'undefined') return;
  sheet = sheet || document.createElement('canvas');
  const W = Math.ceil(w * SHARP), H = Math.ceil(h * SHARP);
  if (sheet.width < W || sheet.height < H) { sheet.width = Math.max(sheet.width, W); sheet.height = Math.max(sheet.height, H); }
  const s = sheet.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, sheet.width, sheet.height);
  s.setTransform(SHARP, 0, 0, SHARP, -x * SHARP, -y * SHARP);
  s.save(); fn(s); s.restore();
  c.drawImage(sheet, 0, 0, W, H, x, y, W / SHARP, H / SHARP);
}

/* Is a generator or the APU turning? On the battery alone most of these stay dark. */
export const mains = S => !!S.power && (S.apu.ready || S.eng.L.gen || S.eng.R.gen);

/* Things the switches do not remember: which UFC page was asked for last, when
   the stopwatch was started. Kept per run of the simulator, never on S. */
export const memory = make => {
  const all = new WeakMap();
  return S => { let m = all.get(S); if (!m) all.set(S, m = make(S)); return m; };
};

/* The numerals of the IFEI: seven bars mitred into each other, so the corners
   close up and only a hairline shows between them. x, y is the outside top left
   corner of a digit w by h, t the thickness of a bar. */
const ON = { 0:'abcdef', 1:'bc', 2:'abged', 3:'abgcd', 4:'fgbc', 5:'afgcd', 6:'afgedc', 7:'abc', 8:'abcdefg', 9:'abcdfg' };
export function bars(c, ch, x, y, w, h, t) {
  const m = h / 2, n = t / 2, e = .035, k = t * .32;      // e: half the hairline; k: the corner taken off
  const S = {
    a: [k + e, 0, w - k - e, 0, w - t - e, t, t + e, t],
    d: [t + e, h - t, w - t - e, h - t, w - k - e, h, k + e, h],
    g: [n + e, m, t + e, m - n, w - t - e, m - n, w - n - e, m, w - t - e, m + n, t + e, m + n],
    f: [0, k + e, t, t + e, t, m - n - e, n, m - e, 0, m - n * .6 - e],
    e: [0, h - k - e, t, h - t - e, t, m + n + e, n, m + e, 0, m + n * .6 + e],
    b: [w, k + e, w - t, t + e, w - t, m - n - e, w - n, m - e, w, m - n * .6 - e],
    c: [w, h - k - e, w - t, h - t - e, w - t, m + n + e, w - n, m + e, w, m + n * .6 + e],
  };
  c.beginPath();
  for (const s of ON[ch] || '') {
    const p = S[s];
    for (let i = 0; i < p.length; i += 2) i ? c.lineTo(x + p[i], y + p[i + 1]) : c.moveTo(x + p[0], y + p[1]);
    c.closePath();
  }
  c.fill();
}
