/* ============================================================
   F-14B · INSTRUMENTS · BITS
   The small mechanisms the engine and fuel instruments are made of:
   tape bars, counter wheels and the unlit numerals of the radios. Everything is in photo pixels.
   ============================================================ */
import { digits } from '../../../core/glyphs.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const to = (v, step) => Math.round(v / step) * step;

/* A tape: the photographed bar, stood on its bottom edge and shown up to `top`. A
   reading higher than the photo's slides copies up from behind it, so the light on
   its foot stays at the foot. */
export function bar(c, A, name, x, top, bottom, long, dx = 0) {
  if (top >= bottom) return;
  const more = bottom - long - top, n = Math.max(0, Math.ceil(more / (long - 3)));
  c.save();
  c.beginPath(); c.rect(x - 1, top, 9, bottom - top + 1); c.clip();
  for (let i = n; i >= 0; i--) A.put(name, { dx, dy: i ? -(more + 1) * i / n : 0 });
  c.restore();
}

/* The numerals on the counter wheels. They are engraved ones, a 1 that is just a
   stroke and a flat-topped 3, which no font at hand has. Unit height, about the centre. */
const R = Math.PI / 180;
const NUM = [
  c => c.ellipse(0, 0, .265, .5, 0, 0, 7),
  c => { c.moveTo(0, -.5); c.lineTo(0, .5); },
  c => { c.arc(0, -.24, .26, 195 * R, 395 * R); c.lineTo(-.27, .5); c.lineTo(.28, .5); },
  c => { c.moveTo(-.25, -.5); c.lineTo(.24, -.5); c.lineTo(-.03, -.1); c.arc(-.02, .2, .3, -80 * R, 145 * R); },
  c => { c.moveTo(.06, -.5); c.lineTo(-.3, .2); c.lineTo(.3, .2); c.moveTo(.1, -.06); c.lineTo(.1, .5); },
  c => { c.moveTo(.23, -.5); c.lineTo(-.2, -.5); c.lineTo(-.23, -.06); c.arc(-.02, .2, .3, -128 * R, 142 * R); },
  c => { c.moveTo(.13, -.5); c.quadraticCurveTo(-.3, -.16, -.29, .2); c.arc(0, .21, .29, 180 * R, 540 * R); },
  c => { c.moveTo(-.27, -.5); c.lineTo(.27, -.5); c.lineTo(-.08, .5); },
  c => { c.arc(0, -.27, .225, 90 * R, 450 * R); c.arc(0, .22, .28, -90 * R, 270 * R); },
  c => { c.moveTo(-.13, .5); c.quadraticCurveTo(.3, .16, .29, -.2); c.arc(0, -.21, .29, 0, 360 * R); },
];
function numeral(c, n, x, y, h, color) {
  c.save();
  c.translate(x, y); c.beginPath(); c.scale(h, h);
  NUM[n](c);
  c.scale(1 / h, 1 / h);
  c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
  /* the photo is a touch soft; a hard-edged numeral beside it gives itself away */
  c.globalAlpha = .4; c.lineWidth = 2.1; c.stroke();
  c.globalAlpha = 1; c.lineWidth = 1.2; c.stroke();
  c.restore();
}

/* A counter: `xs` the middle of each wheel, left to right, `y` the reading line,
   in the window [x, y, w, h]. `still` wheels on the right are printed noughts that
   never turn, so the wheel before them counts in tens or hundreds. The last live
   wheel turns smoothly and carries the next one over as it goes from 9 to 0. */
export function counter(c, win, xs, y, value, { still = 0, h = 10.6, pitch = 15, color = '#dcdcd9' } = {}) {
  const [x0, y0, w, H] = win, live = xs.length - still;
  let v = Math.max(0, value) / 10 ** still, roll = v % 1;
  let n = Math.floor(v);
  const at = [];
  for (let i = live - 1; i >= 0; i--) {
    const d = n % 10;
    at[i] = d + roll;
    roll = d === 9 ? roll : 0;             // only a 9 on its way out moves the wheel beside it
    n = Math.floor(n / 10);
  }
  c.save();
  c.beginPath(); c.rect(x0, y0, w, H); c.clip();
  xs.forEach((x, i) => {
    const a = i < live ? at[i] : 0, d = Math.floor(a);
    for (const k of [-1, 0, 1, 2]) numeral(c, (d + k + 10) % 10, x, y + (d + k - a) * pitch, h, color);
  });
  /* the wheels curve away from you at the edges of the window */
  const g = c.createLinearGradient(0, y0, 0, y0 + H);
  g.addColorStop(0, 'rgba(4,4,5,.75)'); g.addColorStop(.26, 'rgba(4,4,5,0)');
  g.addColorStop(.74, 'rgba(4,4,5,0)'); g.addColorStop(1, 'rgba(4,4,5,.75)');
  c.fillStyle = g; c.fillRect(x0, y0, w, H);
  c.restore();
}

/* The unlit bars of a radio's six numerals, just visible through the glass. */
export const ghost = (c, x, y, { w, h, pitch, t, color }) => digits(c, '888888', x, y, { h, w, gap: pitch - w, t, color });
