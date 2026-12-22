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
       hits: S => [{id, x, y, w, h, label}],   what can be clicked on it
       deco: true }         only a picture: no label, nothing to point at
   It is painted only when what data() returns has changed, and only while
   it is on the screen. If one of its functions throws, that instrument is
   marked lost and the rest of the cockpit carries on.
   ============================================================ */
import { el } from './dom.js';

/* No finger can hit a track a few pixels across, so on a small screen it is
   given this much room, in screen pixels, wherever there is that much to give. */
const FINGER = 24;
/* The most pixels one canvas may hold. The biggest display at four times life
   size is under this; a mistake in a record is not. */
const MOST = 4e6;
const WORDS = 250;                        // ms between readings in words: nobody reads faster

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

/* ---------------- one instrument ----------------
   `settled` is called when its cut-outs arrive, or turn out not to be coming. */
export function mountInstrument(g, settled = () => {}) {
  const node = el('div', 'gauge inst' + (g.deco ? ' deco' : ''));
  node.dataset.id = g.id;
  node.style.cssText = `left:${g.x}px;top:${g.y}px;width:${g.w}px;height:${g.h}px`;
  const canvas = el('canvas');
  canvas.style.cssText = `width:${g.w}px;height:${g.h}px`;
  node.appendChild(canvas);
  let val = null;
  if (g.deco) node.setAttribute('aria-hidden', 'true');
  else {
    val = node._val = el('div', 'val');
    val.textContent = g.name;
    node.appendChild(val);
    // one picture with its reading as its name; a group if there is something in it to press
    node.setAttribute('role', g.hits ? 'group' : 'img');
    node.setAttribute('aria-label', g.name);
  }
  /* no canvas in the tests' stand-in for a browser */
  const c = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  const x0 = g.x, y0 = g.y;                 // where it was drawn for, whatever Calibrate does

  let key = null, scale = 0, at = 0, eased = null, words = null, saidAt = -Infinity, hitKey = null;
  let broken = false, told = false;
  const sheet = sheetOf(g.art, () => { key = null; settled(); });

  const it = {
    node, g,
    get ready() { return sheet.ready; },
    get lost() { return broken || sheet.ready === false; },
    /* `seen` is the part of the photo on the screen, or nothing for all of it.
       With `wait` it leaves a picture it already has for a later frame. Returns
       how much it painted, in photo pixels. */
    render(S, zoom, seen, wait) {
      let done = 0;
      try {
        done = paint(S, zoom, seen, wait);
        broken = false;
      } catch (e) {
        /* Not worth stopping the aircraft for. The photo is left to show, with
           the name over it, and it is tried again next frame. */
        broken = true;
        it.drop();
        if (!told) { told = true; console.error('instrument ' + g.id + ':', e); }
      }
      node.classList.toggle('lost', it.lost);
      return done;
    },
    /* Give the canvas memory back. It is painted afresh if it is wanted again. */
    drop() {
      if (scale) canvas.width = canvas.height = 0;
      scale = 0; key = null;
    },
  };
  return it;

  function paint(S, zoom, seen, wait) {
    const now = performance.now();
    if (val && g.read && now - saidAt >= WORDS) {
      saidAt = now;
      const w = g.read(S);
      if (w !== words) {
        words = w;
        val.textContent = w ? g.name + ': ' + w : g.name;
        node.setAttribute('aria-label', val.textContent);
      }
    }
    if (g.hits) hits(S, zoom);
    if (!c || sheet.ready !== true) return 0;
    if (seen && (x0 > seen.x + seen.w || y0 > seen.y + seen.h || x0 + g.w < seen.x || y0 + g.h < seen.y)) {
      if (scale > 2) it.drop();             // zoomed in and panned away: that is a big canvas to keep
      return 0;
    }

    let d = g.data(S);
    const gone = now - at, dt = gone / 1000;
    at = now;
    if (g.smooth) {
      d = { ...d };
      // back after being out of sight, it is simply where it should be by now
      if (eased && gone < 250 && !still()) for (const k in g.smooth) {
        const gap = d[k] - eased[k];
        if (Math.abs(gap) > 1e-3) d[k] = eased[k] + gap * (1 - Math.exp(-g.smooth[k] * dt));
      }
      eased = d;
    }
    /* sharp at whatever size it is on the screen, within reason */
    const want = zoom * (globalThis.devicePixelRatio || 1);
    const z = Math.min(want <= 1 ? 1 : want <= 2 ? 2 : want <= 3 ? 3 : 4, Math.sqrt(MOST / (g.w * g.h)));
    const k = JSON.stringify(d);
    if ((k === key && z === scale) || (wait && scale)) return 0;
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
    key = k;
    return g.w * g.h;
  }

  /* Things on a display you can point at: a radar track, say. Buttons laid over
     the drawing, so they can be tapped, tabbed to and read out. */
  function hits(S, zoom) {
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
    grown(list, zoom).forEach((h, i) => {
      const b = node._hits[i];
      const css = `left:${h.x - x0}px;top:${h.y - y0}px;width:${h.w}px;height:${h.h}px`;
      if (b._css !== css) b.style.cssText = b._css = css;
      const l = list[i].label;
      if (l && b._label !== l) { b._label = l; b.setAttribute('aria-label', l); b.title = l; }
    });
  }
}

/* The same boxes, made big enough for a finger at this zoom. Where two would
   meet, each gets half of what is between them, so neither covers the other. */
export function grown(list, zoom, least = FINGER) {
  const half = least / 2 / zoom, r = v => Math.round(v * 10) / 10;
  const mid = list.map(h => [h.x + h.w / 2, h.y + h.h / 2]);
  return list.map((h, i) => {
    const apart = mid.map((m, j) => j === i ? Infinity : Math.max(Math.abs(m[0] - mid[i][0]), Math.abs(m[1] - mid[i][1])));
    const room = Math.max(5, Math.min(...apart) / 2);
    const w = Math.min(room, Math.max(h.w / 2, half)), t = Math.min(room, Math.max(h.h / 2, half));
    return { x: r(mid[i][0] - w), y: r(mid[i][1] - t), w: r(w * 2), h: r(t * 2) };
  });
}
