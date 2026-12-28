/* ============================================================
   The stick and the throttle, as pictures. What is on them is worked there and not
   on a lever: a ring round each switch, with its name. One that goes more than two
   ways opens its places round itself, each where the thumb would push it.

   A jet has `grips`, in the order they are shown:

     { name:'Control stick', src:a webp under assets/, crop:[x0, y0, x1, y1], at:{
         trigger: { x, y, r, tag:'l' },                        a button, or a switch of two places
         tms:     { x, y, r, tag:'r', to:{ up:'n', upl:'nn' }, with:{ tmsR:['e', 'RIGHT'] } } } }

   x, y and r are in pixels of the guide's screenshot, of which `crop` is shown. `tag` is
   the side its name is on: l, r, t or b; `name` a shorter one. `to` says where each place
   lies: n, s, e, w, c for pressed in, and nn, ss, ee, ww further out (held longer).
   `with` puts other controls on the same hat, by id: a side, or a side and a word. The
   key is a control, or any word if all of the hat is in `with`. `over`: on top of a bigger ring.
   ============================================================ */

export function createGrips({ ac, el, legend, placard }) {
  const all = ac.grips || [], control = id => ac.controls.find(c => c.id === id);
  const on = (at, id) => !!at.with && id in at.with;
  let hats = [], led = null;

  /* Names and places stay inside their picture, whatever its size: moved in from the edge by as much as they stick out. */
  const fit = pic => {
    const box = pic.getBoundingClientRect();
    if (!box.width) return;                                   // folded away: when it is seen
    const EDGE = 3, by = (a, b, lo, hi) => a < lo + EDGE ? lo + EDGE - a : b > hi - EDGE ? hi - EDGE - b : 0;
    const move = (n, rs) => {
      const [l, r, t, b] = [Math.min(...rs.map(q => q.left)), Math.max(...rs.map(q => q.right)), Math.min(...rs.map(q => q.top)), Math.max(...rs.map(q => q.bottom))];
      n.style.translate = Math.round(by(l, r, box.left, box.right)) + 'px ' + Math.round(by(t, b, box.top, box.bottom)) + 'px';
    };
    hats.filter(h => h.pic === pic).forEach(h => {
      h.cap.style.translate = '';
      if (h.cap.offsetWidth) move(h.cap, [h.cap.getBoundingClientRect()]);
      if (!h.isOpen) return;
      /* the middle one, where it can be pressed in, stands on the switch, and the others round that */
      const ps = [...h.gate.children], w = Math.max(...ps.map(d => d.offsetWidth)), t = Math.max(...ps.map(d => d.offsetHeight));
      const mid = ps.some(d => d.classList.contains('p-c')), r = h.ring.offsetWidth / 2;
      h.gate.style.translate = '';
      h.gate.style.setProperty('--dx', (mid ? w + 3 : r + w / 2 + 3) + 'px'); h.gate.style.setProperty('--dy', (mid ? t + 3 : r + t / 2 + 3) + 'px');
      h.gate.style.setProperty('--w', w + 3 + 'px'); h.gate.style.setProperty('--h', t + 3 + 'px');
      h.box.classList.toggle('mid', mid);
      move(h.gate, ps.map(d => d.getBoundingClientRect()));
    });
  };
  /* One of them open at a time, or none. True if that changed anything. */
  const open = h => {
    let any = false;
    hats.filter(k => k.gate).forEach(k => {
      any = any || k.isOpen !== (k === h);
      k.isOpen = k === h; k.box.classList.toggle('open', k.isOpen); k.ring.setAttribute('aria-expanded', String(k.isOpen));
    });
    if (h) fit(h.pic);
    return any;
  };

  const petal = (gate, dir, words, title) => {
    const [first, ...rest] = words.split(' \u00b7 '), d = el('button', 'det p-' + dir[0] + (dir[1] ? ' far' : ''));
    d.title = title;
    d.appendChild(el('span', '', { textContent: first }));
    if (rest.length) d.appendChild(el('small', '', { textContent: rest.join(' ') }));
    gate.appendChild(d);
    return d;
  };
  function hat(g, key, pic, wanted, nodes) {
    const at = g.at[key], [x0, y0, x1, y1] = g.crop, W = x1 - x0, H = y1 - y0;
    const own = wanted.find(c => c.id === key), more = wanted.filter(c => on(at, c.id)), many = own && own.states.length > 2 || more.length;
    const name = at.name || own && ((own.place || [])[1] || own.name) || key;
    const box = el('div', 'ongrip t-' + (at.tag || 'r') + (at.over ? ' over' : ''));
    box.style.cssText = `left:${(at.x - x0) / W * 100}%;top:${(at.y - y0) / H * 100}%;--r:${at.r / W * 100}cqw`;
    const ring = el('button', 'handle'), cap = el('i', 'cap', { textContent: name });
    ring.title = own ? own.name : name;
    ring.appendChild(el('span', 'sr', { textContent: g.name + ', ' }));
    ring.appendChild(cap);
    box.appendChild(ring); pic.appendChild(box);
    const h = { key, box, ring, cap, pic, gate: null, isOpen: false }, levers = [];
    const lever = (c, kind, handle, spots) => {
      handle.appendChild(handle._value = el('b', 'sr'));
      nodes['tray:' + c.id] = handle;
      levers.push({ c, kind, handle, spots, at: null, hat: h });
    };
    hats.push(h);
    if (!many) {
      ring.dataset.tray = key;
      lever(own, own.kind === 'push' ? 'press' : 'two', ring, []);
      return levers;
    }
    const gate = h.gate = el('div', 'petals');
    gate.setAttribute('role', 'group'); gate.setAttribute('aria-label', name);
    ring.dataset.hat = key; ring.setAttribute('aria-expanded', 'false');
    if (own) lever(own, 'modes', ring, own.states.map(st => {
      if (!(at.to || {})[st]) return el('button', 'det');             // a sprung one goes back there by itself: nothing to press
      const d = petal(gate, at.to[st], legend(own, st), name + ': ' + legend(own, st));
      d.dataset.lever = own.id; d.dataset.to = st;
      return d;
    }));
    more.forEach(c => {
      const [dir, words] = [].concat(at.with[c.id]), d = petal(gate, dir, words || placard(c, c.states.at(-1)), c.name);
      d.dataset.tray = c.id;
      lever(c, 'press', d, []);
    });
    box.appendChild(gate);
    return levers;
  }

  return {
    of: id => all.find(g => g.at[id] || Object.values(g.at).some(a => on(a, id))),
    shown: () => hats.length > 0,
    /* The pictures that have something on them this checklist wants, into `row`. The controls on them, as levers. */
    build(wanted, row, nodes) {
      hats = []; led = null;
      return all.flatMap(g => {
        const keys = Object.keys(g.at).filter(k => wanted.some(c => c.id === k || on(g.at[k], c.id)));
        if (!keys.length) return [];
        const [x0, y0, x1, y1] = g.crop, box = el('section', 'tgroup grip'), pic = el('div', 'gpic');
        box.appendChild(el('h4', '', { textContent: g.name }));
        pic.style.cssText = `--gw:${x1 - x0};--gh:${y1 - y0};background-image:url("${g.src}")`;
        box.appendChild(pic); row.appendChild(box);
        if (window.ResizeObserver) new ResizeObserver(() => fit(pic)).observe(pic);
        return keys.flatMap(k => hat(g, k, pic, wanted, nodes));
      });
    },
    open: ring => open(ring ? hats.find(h => h.ring === ring) : null),
    paint(l, v) {
      const away = v !== (l.c.init ?? l.c.states[0]);
      if (l.handle === l.hat.ring) l.hat.box.classList.toggle('in', away); else l.handle.classList.toggle('on', away);
    },
    /* What to ring for a step that wants this one. It opens for it, once: who shuts it has shut it. */
    cue(l, go) {
      const h = l.hat;
      if (h.gate && led !== l.c.id) { led = l.c.id; open(h); }
      return !h.gate ? l.handle : !h.isOpen ? h.ring : l.handle !== h.ring ? l.handle : l.spots[go] && l.spots[go].parentNode ? l.spots[go] : h.ring;
    },
    /* The step is about something else now. */
    leave(id) { if (led && led !== id) { led = null; open(null); } },
  };
}
