/* ============================================================
   CORE · LABELS
   Where the name of a switch or an instrument goes while you point at
   it: beside it, on the side where it covers least of anything else,
   and never off the screen. All in photo coordinates.
   ============================================================ */

const area = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

/* What is printed about a switch is printed this close to it. */
const PRINT = 24;

/* `box` is what is being named, `size` the label, `near` everything else you can
   point at, `seen` the part of the photo on the screen, `gap` the space between. */
export function placeLabel(box, size, near, seen, gap) {
  const { w, h } = size;
  const mid = box.x + box.w / 2 - w / 2, level = box.y + box.h / 2 - h / 2;
  const up = box.y - gap - h, down = box.y + box.h + gap;
  const lined = [mid, box.x, box.x + box.w - w];            // centred, or in line with an edge
  const spots = [
    ...lined.map(x => [x, up]), ...lined.map(x => [x, down]),
    [box.x + box.w + gap, level], [box.x - gap - w, level],
  ];
  let best = null;
  spots.forEach(([x, y], i) => {
    const at = { w, h,
      x: Math.max(seen.x + gap, Math.min(seen.x + seen.w - w - gap, x)),
      y: Math.max(seen.y + gap, Math.min(seen.y + seen.h - h - gap, y)) };
    /* A box that holds this one, a keypad round its key, is not in the way: the
       label is over it wherever it goes. */
    const hides = near.reduce((n, o) => n + (area(o, box) > .9 * box.w * box.h ? 0
      : area(at, o) + area(at, { x: o.x - PRINT, y: o.y - PRINT, w: o.w + 2 * PRINT, h: o.h + 2 * PRINT }) * .5), 0);
    // over what it is naming is bad too, and all else equal the first of these is where you expect it
    const cost = hides + area(at, box) * 1.5 + i * w * h * .01;
    if (!best || cost < best.cost) best = { x: at.x, y: at.y, cost };
  });
  return best;
}
