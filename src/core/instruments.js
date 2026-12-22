/* ============================================================
   CORE · INSTRUMENTS
   The dials, tapes, counters and displays. One canvas each, laid
   over the instrument it belongs to on the cockpit photo.

   A dial is not a drawing: tools/build-instruments.py cuts the real
   needle out of the photo and repairs the face behind it, and the
   instrument puts the two back together at today's reading. A
   display is drawn, because the photo can only show one page of it.

   An instrument is a gauge record:
     { id, view, kind:'inst', x, y, w, h, name,
       art,                 its cut-outs (…/<area>.art.js), if it has any
       data: S => ({…}),    everything the picture depends on, plain values
       draw: (c, d, A) => …  paints it, in photo coordinates
       read: S => '62 %',   the reading in words, for the hover label
       smooth: {key: rate}, numbers in data that trail behind, per second
       hits: S => [{id, x, y, w, h, label}] }   what can be clicked on it
   It is painted only when what data() returns has changed.
   ============================================================ */
import { el } from './dom.js';

/* ---------------- the cut-outs ---------------- */
const sheets = new Map();                 // src -> { img, ready: null | true | false }

function sheetOf(art, changed) {
  if (!art || !art.src || typeof Image === 'undefined') return { ready: true, img: null };
  let s = sheets.get(art.src);
  if (!s) {
    sheets.set(art.src, s = { img: null, ready: null, tell: [] });
    const go = again => {
      const img = new Image();
      img.onload = () => { s.img = img; s.ready = true; s.tell.forEach(f => f()); };
      img.onerror = () => {
        if (again) { setTimeout(() => go(false), 1500); return; }
        s.ready = false; s.tell.forEach(f => f());
      };
      img.src = /^data:/.test(art.src) ? art.src : new URL(art.src, document.baseURI || 'http://x/').href;
    };
    go(true);
  }
  if (s.ready === null) s.tell.push(changed);
  return s;
}

/* What draw() gets as A. Everything is in photo pixels. */
function painter(c, art, sheet) {
  const img = sheet.img;
  return {
    /* the repaired face: the dial with its needle taken off */
    face(name) {
      const f = art && art.faces[name];
      if (img && f) c.drawImage(img, f[0], f[1], f[2], f[3], f[4], f[5], f[2], f[3]);
    },
    /* a cut-out, by default where it was photographed. `rot` turns it clockwise,
       in degrees from there, about its own pivot; dx, dy move it; sx, sy stretch it. */
    put(name, { rot = 0, dx = 0, dy = 0, sx = 1, sy = 1, alpha = 1 } = {}) {
      const s = art && art.sprites[name];
      if (!img || !s) return;
      const px = s[6], py = s[7];
      c.save();
      c.globalAlpha *= alpha;
      c.translate(px + dx, py + dy);
      if (rot) c.rotate(rot * Math.PI / 180);
      if (sx !== 1 || sy !== 1) c.scale(sx, sy);
      c.drawImage(img, s[0], s[1], s[2], s[3], s[4] - px, s[5] - py, s[2], s[3]);
      c.restore();
    },
    /* a drum: `name` is a column of n equal cells (0 on top), and the window shows
       the one `at` is on, rolling smoothly in between. at 3.5 is half way to 4. */
    drum(name, at, [x, y, w, h], n = 10) {
      const s = art && art.sprites[name];
      if (!img || !s) return;
      const cell = s[3] / n, k = h / cell;
      at = ((at % n) + n) % n;
      c.save();
      c.beginPath(); c.rect(x, y, w, h); c.clip();
      for (let i = Math.floor(at) - 1; i <= Math.floor(at) + 2; i++) {
        const row = ((i % n) + n) % n;
        c.drawImage(img, s[0], s[1] + row * cell, s[2], cell, x, y + (i - at) * cell * k, w, cell * k);
      }
      c.restore();
    },
    has: name => !!(art && (art.sprites[name] || art.faces[name])),
  };
}

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- one instrument ---------------- */
export function mountInstrument(g) {
  const node = el('div', 'gauge inst');
  node.dataset.id = g.id;
  node.style.cssText = `left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px`;
  const val = el('div', 'val');
  val.textContent = g.name;
  const canvas = el('canvas');
  canvas.style.cssText = `width:${g.w}px;height:${g.h}px`;
  node.appendChild(canvas);
  node.appendChild(val);
  /* no canvas in the tests' stand-in for a browser */
  const c = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  const x0 = g.x, y0 = g.y;                 // where it was drawn for, whatever Calibrate does

  let key = null, scale = 0, at = 0, eased = null, words = null, hitKey = null;
  const sheet = sheetOf(g.art, () => { key = null; });

  return {
    node, g,
    get ready() { return sheet.ready; },
    render(S, zoom) {
      if (g.read) {
        const w = g.read(S);
        if (w !== words) { words = w; val.textContent = w ? g.name + ' \u25b8 ' + w : g.name; }
      }
      if (g.hits) hits(S);
      if (sheet.ready === false) node.classList.add('lost');
      if (!c || sheet.ready !== true) return;

      let d = g.data(S);
      const now = performance.now(), dt = Math.min(.25, (now - at) / 1000);
      at = now;
      if (g.smooth) {
        d = { ...d };
        if (eased && !still()) for (const k in g.smooth) {
          const gap = d[k] - eased[k];
          if (Math.abs(gap) > 1e-3) d[k] = eased[k] + gap * (1 - Math.exp(-g.smooth[k] * dt));
        }
        eased = d;
      }
      /* sharp at whatever size it is on the screen, within reason */
      const want = zoom * (globalThis.devicePixelRatio || 1);
      const z = want <= 1 ? 1 : want <= 2 ? 2 : want <= 3 ? 3 : 4;
      const k = JSON.stringify(d);
      if (k === key && z === scale) return;
      key = k;
      if (z !== scale) {
        scale = z;
        canvas.width = Math.round(g.w * z);
        canvas.height = Math.round(g.h * z);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(z, 0, 0, z, -x0 * z, -y0 * z);
      c.imageSmoothingQuality = 'high';
      c.save();
      g.draw(c, d, painter(c, g.art, sheet));
      c.restore();
    },
  };

  /* Things on a display you can point at: a radar track, say. Buttons laid over
     the drawing, so they can be tapped, tabbed to and read out. */
  function hits(S) {
    const list = g.hits(S) || [];
    const k = list.map(h => h.id).join();
    if (k !== hitKey) {
      hitKey = k;
      node.querySelectorAll?.('.hit').forEach(n => n.remove());
      node._hits = list.map(h => {
        const b = el('button', 'hit');
        b.dataset.trk = h.id;
        node.appendChild(b);
        return b;
      });
    }
    list.forEach((h, i) => {
      const b = node._hits[i], css = `left:${h.x - x0}px;top:${h.y - y0}px;width:${h.w}px;height:${h.h}px`;
      if (b._css !== css) b.style.cssText = b._css = css;
      if (h.label && b._label !== h.label) { b._label = h.label; b.setAttribute('aria-label', h.label); b.title = h.label; }
    });
  }
}
