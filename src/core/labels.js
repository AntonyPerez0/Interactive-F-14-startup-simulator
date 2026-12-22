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

const touch = (a, b, by = 0) => a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by;

/* The places a label can go about a box, the usual one first. */
function spotsFor(box, w, h, gap) {
  const mid = box.x + box.w / 2 - w / 2, level = box.y + box.h / 2 - h / 2;
  const up = box.y - gap - h, down = box.y + box.h + gap;
  const lined = [mid, box.x, box.x + box.w - w];            // centred, or in line with an edge
  return [
    ...lined.map(x => [x, up]), ...lined.map(x => [x, down]),
    [box.x + box.w + gap, level], [box.x - gap - w, level],
  ];
}

/* `box` is what is being named, `size` the label, `near` everything else you can
   point at, `seen` the part of the photo on the screen, `gap` the space between.
   `keep` is what must stay in sight whatever it costs: the dial you are to watch,
   the buttons round a display. `over` is what lies on top of the photo and would
   hide the label itself. */
export function placeLabel(box, size, near, seen, gap, keep = [], over = []) {
  const { w, h } = size;
  const spots = spotsFor(box, w, h, gap);
  if (keep.length) {
    /* past whatever stands round it, and outside a dial it is the knob of */
    const all = keep.filter(k => touch(k, box, 40)).concat(box);
    const x0 = Math.min(...all.map(k => k.x)), y0 = Math.min(...all.map(k => k.y));
    const round = { x: x0, y: y0, w: Math.max(...all.map(k => k.x + k.w)) - x0, h: Math.max(...all.map(k => k.y + k.h)) - y0 };
    keep.filter(k => touch(k, box, 8)).concat(round).forEach(k => spots.push(...spotsFor(k, w, h, gap)));
    // or along the foot or the head of a big display, over its frame
    spots.push([box.x + box.w / 2 - w / 2, box.y + box.h - h], [box.x + box.w / 2 - w / 2, box.y]);
  }
  /* and with all of that taken, wherever there is room not too far off */
  const last = spots.length;
  for (let j = -4; j <= 4; j++) for (let i = -3; i <= 3; i++)
    spots.push([box.x + box.w / 2 - w / 2 + i * (box.w + w) / 4, box.y + box.h / 2 - h / 2 + j * (box.h + h) / 4]);
  let best = null;
  spots.forEach(([x, y], n) => {
    const i = Math.min(n, last);
    const at = { w, h,
      x: Math.max(seen.x + gap, Math.min(seen.x + seen.w - w - gap, x)),
      y: Math.max(seen.y + gap, Math.min(seen.y + seen.h - h - gap, y)) };
    /* A box that holds this one, a keypad round its key, is not in the way: the
       label is over it wherever it goes. */
    const hides = near.reduce((n, o) => n + (area(o, box) > .9 * box.w * box.h ? 0
      : area(at, o) + area(at, { x: o.x - PRINT, y: o.y - PRINT, w: o.w + 2 * PRINT, h: o.h + 2 * PRINT }) * .5), 0)
      + keep.concat(over).reduce((n, o) => n + area(at, o), 0) * 20;
    // far from what it names is bad, and all else equal the first of these is where you expect it
    const away = Math.hypot(Math.max(box.x - at.x - w, 0, at.x - box.x - box.w), Math.max(box.y - at.y - h, 0, at.y - box.y - box.h));
    const cost = hides + area(at, box) * 1.5 + (i + away / gap * .5) * w * h * .01;
    if (!best || cost < best.cost) best = { x: at.x, y: at.y, cost };
  });
  return best;
}

/* Every name at once. Each takes the best place left that hides no other name
   and next to nothing you can press; one with no such place gets null, and has
   to wait until there is more room, closer in. `items` are { box, w, h }, the
   ones that matter most first. */
export function placeNames(items, gap) {
  const put = [], photo = { w: 1920, h: 1080 };
  return items.map(({ box, w, h }) => {
    let best = null;
    spotsFor(box, w, h, gap).forEach(([x, y], i) => {
      const at = { w, h, x: Math.max(2, Math.min(photo.w - w - 2, x)), y: Math.max(2, Math.min(photo.h - h - 2, y)) };
      if (put.some(o => touch(o, at, gap)) || area(at, box) > .15 * w * h) return;
      let hides = 0;
      for (const { box: o } of items)
        if (o !== box && area(o, box) < .9 * box.w * box.h) {
          const a = area(at, o);
          if (a > .4 * o.w * o.h) return;
          hides += a;
        }
      const cost = hides + i * w * h * .02;
      if (!best || cost < best.cost) best = { ...at, cost };
    });
    if (best) put.push(best);
    return best;
  });
}
