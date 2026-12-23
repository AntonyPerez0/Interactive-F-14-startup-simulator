/* ============================================================
   CORE · PARTS
   The switches themselves. Nothing here is drawn: each part is
   the lever, knob or button cut out of the cockpit photo by
   tools/build-parts.py, with the panel behind it repaired, and
   this puts it back at whatever position the switch is in.

   One control is a `base` (the repaired panel) and some `move`
   pieces over it. In the position it was photographed in
   (`home`) all of it fades away and the photo itself shows.
   ============================================================ */
import { el } from './dom.js';

const box = (n, b) => {
  n.style.cssText = `left:${b[4]}px;top:${b[5]}px;width:${b[2]}px;height:${b[3]}px;` +
                    `background-position:${-b[0]}px ${-b[1]}px`;
  return n;
};

/* Fetch the cut-outs and unpack them, so that they can all be drawn at once. Tried
   again once: a switch that cannot move misleads. */
function fetchSheet(src, done, again = true) {
  if (typeof Image === 'undefined') { done(true); return; }
  const img = new Image();
  img.onload = () => img.decode ? img.decode().then(() => done(true), () => done(true)) : done(true);
  img.onerror = () => again ? setTimeout(() => fetchSheet(src, done, false), 1500) : done(false);
  img.src = src;
  return img;
}

/* Build the parts of one photo. Returns { node, ready, set, press, … }.
   `ready` is null until the cut-outs arrive, then true, or false if they never
   do; `settled` is called when it changes. Nothing shows until then. */
export function buildParts(sheet, controls, settled = () => {}) {
  const node = el('div', 'parts wait');
  // absolute, or it would be looked for beside the stylesheet that uses it
  const src = /^data:/.test(sheet.src) ? sheet.src : new URL(sheet.src, document.baseURI || 'http://x/').href;
  const live = {};
  let ready = null;
  const sheetImg = fetchSheet(src, ok => {
    ready = ok;
    if (ok) {
      node.style.cssText += `;--atlas:url("${src}")`;
      node.classList.remove('wait');
    }
    settled(ok);
  });

  const on = [];                        // every repaired panel goes under every lever
  controls.forEach(c => {
    const p = sheet.parts[c.id];
    if (!p) return;
    const a = live[c.id] = { c, p, base: null, move: [], state: null, down: -1 };
    if (p.base) node.appendChild(a.base = box(el('div', 'part base'), p.base));
    p.move.forEach(m => {
      const n = box(el('div', 'part' + (m.press ? ' button' : '')), m.box);
      if (m.o) n.style.transformOrigin = m.o[0] + 'px ' + m.o[1] + 'px';
      a.move.push({ m, n });
      if (m.under) node.appendChild(n); else on.push(n);
    });
  });
  on.forEach(n => node.appendChild(n));

  const paint = (a, held) => {
    const buttons = a.move.filter(x => x.m.press);
    buttons.forEach((x, i) =>
      x.n.classList.toggle('in', a.down === i || held === true || (held === i && !x.m.show)));
    /* at rest the photo shows through; a button going down needs its cut-out back */
    if (a.base && buttons.length) a.base.classList.toggle('in', buttons.some(x => x.n.classList.contains('in')));
  };

  return {
    node, img: sheetImg,                // held on to, or it may have to be unpacked again
    get ready() { return ready; },
    /* Put where they belong without being seen to go there: until the first frame has
       set them, and it has been drawn, a switch would leave an empty hole behind. */
    still(on) { node.classList.toggle('still', on); },
    /* no finger on any of them */
    rest() { for (const id in live) if (live[id].down >= 0) this.press(id, null); },
    has: id => !!live[id],
    /* where the handle is now, if it has travelled out of its control's box */
    hit: (id, state) => ready && live[id] && live[id].p.hit && live[id].p.hit[state],
    lights: id => !!ready && !!live[id] && live[id].p.move.some(m => m.lit),
    /* `held`: true or a cell number while a button stays in. `lit`: its light. */
    set(id, state, held, lit) {
      const a = live[id];
      if (!a) return;
      if (a.state !== state) {
        a.state = state;
        const home = a.p.home !== undefined && state === a.p.home;    // a lamp has neither
        if (a.base) a.base.classList.toggle('home', home);
        a.move.forEach(({ m, n }) => {
          if (m.at) n.style.transform = m.at[state] || '';
          n.classList.toggle('home', home);
        });
      }
      if (a.held !== held) { a.held = held; paint(a, held); }
      a.move.forEach(({ m, n }) => {
        if (!m.show && !m.lit) return;
        const gone = (!!m.show && !m.show.includes(state)) || (!!m.lit && !lit);
        if (n._gone !== gone) n.classList.toggle('gone', n._gone = gone);
      });
    },
    /* Finger down on a button, at a point on the photo; null to let go. */
    press(id, at) {
      const a = live[id];
      if (!a) return;
      a.down = -1;
      if (at) {
        let best = Infinity;
        a.move.filter(x => x.m.press).forEach(({ m, n }, i) => {
          if (n._gone) return;
          const [, , w, h, x, y] = m.box;
          const d = Math.hypot(Math.max(x - at[0], 0, at[0] - x - w), Math.max(y - at[1], 0, at[1] - y - h));
          if (d < best) { best = d; a.down = i; }
        });
      }
      paint(a, a.held);
    },
  };
}
