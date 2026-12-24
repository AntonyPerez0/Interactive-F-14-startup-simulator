/* ============================================================
   CORE · DIAL
   How far you have got, the same on every screen: a dial with one
   mark for each step and a wider gap where a section ends. Marks turn
   green as steps are done, one that was skipped is a short white one
   at the rim, and the yellow needle is on the one to do now.

   Everything of one colour is one path, so the longest checklist is
   four shapes. Plain strings, as the lists are, and the colours are
   in style.css.
   ============================================================ */
const R = 49;                                    // the rim, in a box 100 across
const f = n => +n.toFixed(2);
const at = (r, a) => `${f(50 + r * Math.sin(a))} ${f(50 - r * Math.cos(a))}`;

/* The middle of each mark and half its width, as angles from the top. Long lists have
   thin marks and short ones broad ones, with a gap between, so it is a ring either way. */
function places(parts) {
  const total = parts.reduce((n, x) => n + x, 0) || 1, round = 2 * Math.PI;
  const cuts = parts.length > 1 ? parts.length : 0;
  const gap = cuts ? Math.min(.075, round * .16 / cuts) : 0;
  const slot = (round - gap * cuts) / total, half = slot < .25 ? slot * .27 : (slot - .11) / 2;
  const mid = [];
  let a = -slot / 2;                             // the first one is at the very top, as on a clock
  parts.forEach(n => { for (let k = 0; k < n; k++) mid.push(a + slot * (k + .5)); a += slot * n + gap; });
  return { mid, half, deep: slot < .25 ? 11 : 8 };
}

/* `parts`: how many steps each section has. `is(i)`: 'lit', 'miss', 'now' or nothing.
   Every mark ends on the rim, so it is a true circle however it went.
   `mid`: a drawing for the middle, see below. Gives the drawing, and where the needle goes. */
function face(parts, is, mid) {
  const { mid: angles, half, deep } = places(parts), d = { off: '', lit: '', miss: '', now: '' };
  let to = null;
  angles.forEach((a, i) => {
    const k = is(i) || 'off', h = k === 'now' ? Math.max(half, .045) : half, r = k === 'miss' ? R - 2 : R - deep / 2;
    if (k === 'now') to = a;
    d[k] += `M${at(r, a - h)}A${r} ${r} 0 ${h > 1.57 ? 1 : 0} 1 ${at(r, a + h)}`;
  });
  return { to, svg: open => '<svg class="dial" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
    Object.keys(d).map(k => (d[k] ? `<path class="${k}" d="${d[k]}" stroke-width="${k === 'miss' ? 4 : deep}"/>` : '')).join('') +
    mid + (open || '') + '</svg>' };
}
export const TICK = '<path class="tick" d="M34 51.500l11 11 22-25"/>';
export const DASH = '<path class="dash" d="M36 50h28"/>';

/* One that stays as it is drawn. */
export function dial(parts, is = () => '', mid = '') {
  const { to, svg } = face(parts, is, mid);
  return svg(to === null ? '' :
    `<path class="point" d="M50 18l5.500 34a5.500 5.500 0 0 1-11 0z" transform="rotate(${f(to * 180 / Math.PI)} 50 50)"/>`);
}

/* One that is kept up to date: the marks are drawn again when one changes, and the
   needle stays and turns. */
export function liveDial(node, el) {
  if (!node) return () => {};
  node.innerHTML = '';
  const marks = node.appendChild(el('span', 'dialface')), hand = node.appendChild(el('i', 'dialhand'));
  return (parts, is, mid = '') => {
    const { to, svg } = face(parts, is, mid);
    marks.innerHTML = svg();
    hand.classList.toggle('off', to === null);
    if (to !== null) hand.style.transform = `rotate(${f(to * 180 / Math.PI)}deg)`;
  };
}

/* The sections of a checklist, as numbers of steps. */
export const sections = steps => steps.reduce((n, st, i) => {
  if (!i || st.g !== steps[i - 1].g) n.push(1); else n[n.length - 1]++;
  return n;
}, []);
