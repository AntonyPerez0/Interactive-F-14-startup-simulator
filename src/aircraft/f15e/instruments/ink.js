/* ============================================================
   F-15E STRIKE EAGLE · WHAT IS DRAWN WITH LIGHT IS DRAWN WITH
   The colours, a line, a ring, and the letters of the displays and the HUD: for glass.js and aa.js.
   ============================================================ */
const RAD = Math.PI / 180;
export const GREEN = '#17e02c', PALE = '#dedcc2', HUDGREEN = '#5cf7a0', AMBER = '#ffe04a', CAPGREEN = '#2fe08c', ORANGE = '#ff8a1c', RED = '#ff1c08';

export const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
export const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
export const ring = (c, x, y, r, a = 0, b = 360) => { c.beginPath(); c.arc(x, y, r, a * RAD, b * RAD); c.stroke(); };
export const solid = (c, ...p) => { path(c, p); c.fill(); };
export const on360 = v => ((v % 360) + 360) % 360, near = v => on360(v + 180) - 180;

/* ---------------- letters made of strokes ----------------
   on a grid 4 wide and 6 high, two figures to a point */
export const STROKES = {
  A: '0602204246 0444', B: '00063645443303 3342413000', C: '4130100105163645', D: '00063645413000', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '1030 2026 1636',
  J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026',
  U: '000516364540', V: '002640', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
  0: '103041453616050110 0541', 1: '012026 1636', 2: '01103041420646', 3: '01103041423313 334445361605', 4: '36300444', 5: '400003334445361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 1304051636454433', 9: '4313020110304145361605',
  '-': '1333', '\u2014': '0343', '+': '0343 2125', '/': '0640', '.': '2526', ',': '2516', ':': '2122 2425', '\u00b0': '1020211110', '*': '2125 0244 0442', "'": '2021', '%': '0640 0010110100 3545463635', '\u03b1': '4125150402112145', '|': '2026', '(': '30212536', ')': '10212516',
};
/* x, y is the middle of the first letter, or of the word, or of the last one; w and h of a letter and p from one to the next.
   `box` draws a box round the word, `on` fills one behind it */
export function words(c, s, x, y, { w = 5.8, h = 11, p = w * 1.41, ink = GREEN, align = 'center', thick = h * .14, box, on, wide, plain } = {}) {
  s = String(s);
  if (wide && p * s.length > wide) { const k = wide / (p * s.length); w *= k; p *= k; }
  const x0 = align === 'left' ? x : align === 'right' ? x - p * (s.length - 1) : x - p * (s.length - 1) / 2;
  if (on) { c.fillStyle = on; c.fillRect(x0 - p * .75, y - h * .8, p * (s.length + .5), h * 1.6); }
  c.strokeStyle = ink; c.lineWidth = thick; c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  let i = 0;
  for (const ch of s) {
    const X = x0 + i++ * p - w / 2, Y = y - h / 2;
    for (const run of ((plain && ch === '0' ? STROKES.O : STROKES[ch]) || '').split(' ')) for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X + run[k] * w / 4, Y + run[k + 1] * h / 6);
  }
  c.stroke();
  if (box) c.strokeRect(x0 - p * .75, y - h * .8, p * (s.length + .5), h * 1.6);
}
