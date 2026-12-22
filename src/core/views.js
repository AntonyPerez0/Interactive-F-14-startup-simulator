/* ============================================================
   CORE · VIEWS
   Draws the cockpit photos, the clickable hotspots over them and
   the live instruments. Knows nothing about any particular
   aircraft beyond the shape of its control and gauge records.
   ============================================================ */
import { $, el, toast, smallScreen } from './dom.js';
import { buildParts } from './parts.js';
import { mountInstrument } from './instruments.js';

/* Every cockpit JPEG has a WebP twin beside it (tools/make-webp.py), and
   <picture> lets the browser take whichever it can decode, so nothing here
   sniffs for support. In the single-file bundle the paths have already been
   swapped for data: URIs, which have no twin, so there is no <source> there. */
export const webpOf = src =>
  /^assets\/[\w/-]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '.webp') : null;

/* Build the <picture> but do not fetch anything yet: the URLs wait on the
   element until fetchPhoto() is called for it. */
function photo(src, alt) {
  const pic = el('picture');
  const webp = webpOf(src);
  let source = null;
  if (webp) {
    source = el('source');
    source.type = 'image/webp';
    pic.appendChild(source);
  }
  const img = el('img');
  img.alt = alt;
  img.decoding = 'async';
  img.width = 1920;
  img.height = 1080;
  pic.appendChild(img);
  pending.set(img, () => {
    if (source) source.srcset = webp;
    img.src = src;
  });
  return { pic, img };
}

const pending = new Map();
function fetchPhoto(img) {
  const go = pending.get(img);
  if (!go) return;
  pending.delete(img);
  go();
}

/* Controls no photo shows, as [where it is, name, kind of handle]. `modes` are
   separate buttons, so picking one does not run through its neighbours. */
const OFF_PHOTO = {
  f14b: {
    ejectSeat:  ['Ejection seat', 'Arming handle', 'stripe'],
    weaponSel:  ['Control stick', 'Weapon selector', 'thumb'],
    trigger:    ['Control stick', 'Trigger', 'press'],
    dlc:        ['Control stick', 'DLC', 'wheel'],
    cageSeam:   ['Throttle grips', 'CAGE / SEAM', 'thumb'],
    speedBrake: ['Throttle grips', 'Speed brake', 'thumb'],
    sweepThumb: ['Throttle grips', 'Wing sweep', 'thumb'],
    noseStrut:  ['Landing gear panel', 'Nose strut', 'bat'],
    radarMode:  ['Radar, RIO seat', 'WCS mode', 'modes'],
    designate:  ['Radar, RIO seat', 'Hooked track is', 'modes'],
    noAttack:   ['Radar, RIO seat', 'Do not attack', 'press'],
    canopy:     ['Right cockpit wall', 'Canopy handle', 'lever'],
  },
  fa18c: {
    harness:    ['Left of the seat', 'Harness lock', 'lever'],
    throttleL:  ['Throttle quadrant', 'Left', 'throttle'],
    throttleR:  ['Throttle quadrant', 'Right', 'throttle'],
    fingerLifts:['Throttle quadrant', 'Finger lifts', 'thumb'],
    fireTest:   ['Behind the throttles', 'Fire and bleed air test', 'bat'],
    gndPwr1:    ['Behind the throttles', 'GND PWR 1', 'bat'],
    auxRel:     ['Elsewhere in the cockpit', 'AUX REL', 'bat'],
    canopy:     ['Right canopy sill', 'Canopy switch', 'bat'],
    ejectSeat:  ['Right of the seat', 'Seat arming handle', 'stripe'],
  },
};

/* What is printed at a position: 'SW · Sidewinder' is SW on the panel, and the
   rest is for the tooltip. A dash is a button at rest, which prints nothing. */
const legend = (c, st) => String((c.lab && c.lab[st]) ?? st);
/* A control's name without the list of positions some carry: 'BATT switch (ON /
   OFF / ORIDE)' is the BATT switch, and its position is printed after it. */
const nameOf = c => c.name.replace(/\s*\([^)]*\/[^)]*\)\s*$/, '');
const placard = (c, st) => legend(c, st).split(' \u00b7 ')[0];

export function createViews(sim, ac) {
  const V = {
    sim, ac,
    view: ac.views[0].id,
    zoom: 1, panX: 0, panY: 0,
    nodes: {}, gnodes: {}, cue: null,
    labels: false, edit: false, guided: true, lastCue: null,
    imgs: {}, altImgs: {}, altOn: false,

    /* which views a control belongs to ('pilotBoth' expands to both pilot photos) */
    viewsOf(c) {
      if (c.tray) return [];
      return ac.sharedViews[c.view] || [c.view];
    },
    /* A `peek` control is on the view's ALTERNATE photo (v.altSrc) — a shot
       taken with whatever was hiding it moved aside. Its hotspot exists only
       while the alternate photo is showing. */
    shows(c) {
      if (c.peek) return !this.tray && this.view === c.view && this.altOn;
      return this.viewsOf(c).includes(this.view);
    },

    /* ---------------- build ---------------- */
    /* Each photo is 1920x1080 and a few hundred KB, so only the view on screen
       is fetched at start-up; the others are fetched the first time they are
       shown (see show()). */
    mount() {
      const world = $('#world');
      const add = (src, alt, first) => {
        const { pic, img } = photo(src, alt);
        img.style.display = first ? 'block' : 'none';
        world.insertBefore(pic, $('#overlay'));
        if (first) { img.fetchPriority = 'high'; fetchPhoto(img); }
        return img;
      };
      ac.views.forEach((v, i) => {
        this.imgs[v.id] = add(v.src, ac.name + ' — ' + v.label, i === 0);
        if (v.altSrc) this.altImgs[v.id] = add(v.altSrc, ac.name + ' — ' + v.label + ' (alternate)', false);
      });
      this.buildTray();
      this.buildOverlay();
    },

    /* Swing the view's alternate photo (if it has one) in or out, in place of
       the usual one, and with it the hotspots of that view's peek controls. */
    setAlt(on) {
      if (this.altOn === on) return;
      const img = this.altImgs[this.view];
      if (!img) return;
      this.altOn = on;
      if (on) fetchPhoto(img);
      img.style.display = on ? 'block' : 'none';
      this.imgs[this.view].style.display = on ? 'none' : 'block';
      ac.controls.forEach(c => {
        if (c.peek && this.view === c.view) {
          const n = this.nodes[c.id];
          if (n) n.style.display = on ? '' : 'none';
        }
      });
      this.showParts();
      if (on) {
        const v = ac.views.find(x => x.id === this.view);
        if (v && v.altNote) toast(v.altNote, 'radio');
      }
    },

    /* Where a control is now: its box, or wherever its handle has travelled to. */
    at(c) {
      const h = !this.edit && c.states && this.art && this.art.hit(c.id, sim.S.sw[c.id]);
      return h ? { x: h[0], y: h[1], w: h[2], h: h[3] } : c;
    },

    hasArt(c) { return !!this.art && this.art.has(c.id); },

    /* The controls the photos do not show, drawn as levers in the dock under the
       photo and grouped by where they are in the jet. Each is a slot with its
       positions printed along it, and either way of working it is there: press a
       position to go to it, or press the handle to move it one along (right
       click for one back), like every other switch. */
    buildTray(only) {
      if (this.tray) { this.tray.remove(); this.tray = null; }
      Object.keys(this.nodes).filter(k => k.startsWith('tray:')).forEach(k => { delete this.nodes[k]; });
      this.levers = [];
      const places = OFF_PHOTO[ac.id] || {}, order = Object.keys(places);
      const rank = c => (order.indexOf(c.id) + 1) || 99;
      const wanted = ac.controls.filter(c => (c.tray || c.peek) && (!only || only.has(c.id)))
        .sort((p, q) => rank(p) - rank(q));
      if (!wanted.length) return;
      const tray = el('div');
      tray.id = 'tray';

      const h = el('button', 'trayhead');
      h.innerHTML = '<span></span><b></b>';
      h.onclick = () => this.shutTray(!tray.classList.contains('shut'));
      tray.appendChild(h);
      const row = el('div', 'tgroups');
      tray.appendChild(row);

      const groups = {};
      wanted.forEach(c => {
        const [place, name, kind] = c.place || places[c.id] || ['Elsewhere in the cockpit', c.name, 'bat'];
        if (!groups[place]) {
          const g = groups[place] = el('section', 'tgroup');
          const t = el('h4'); t.textContent = place;
          g.appendChild(t);
          row.appendChild(g);
        }
        const states = c.states || [];
        const box = el('div', 'tctl k-' + kind);
        const title = el('span', 'tname'); title.textContent = name;
        box.appendChild(title);
        const gate = el('div', 'gate');
        box.appendChild(gate);

        const handle = el('button', 'handle');
        handle.dataset.tray = c.id;
        handle.title = c.name;
        handle.appendChild(el('span', 'sr', { textContent: place + ', ' + name + ': ' }));
        if (kind === 'press') handle.appendChild(el('i', 'cap', { textContent: placard(c, states[states.length - 1]) }));
        const value = el('b', 'sr');
        handle._value = value;
        handle.appendChild(value);

        const spots = kind === 'press' ? [] : states.map(st => {
          const d = el('button', 'det');
          d.dataset.lever = c.id;
          d.dataset.to = st;
          d.textContent = placard(c, st);
          d.title = name + ': ' + legend(c, st);
          gate.appendChild(d);
          return d;
        });
        gate.appendChild(handle);
        groups[place].appendChild(box);
        this.levers.push({ c, kind, handle, spots, at: null });
        this.nodes['tray:' + c.id] = handle;
      });
      const dock = $('#dock');
      dock.insertBefore(tray, dock.firstChild);
      this.tray = tray;
      this.shutTray(smallScreen());      // start folded where the screen is small
      this.paintTray();
    },
    shutTray(shut) {
      if (!this.tray) return;
      this.tray.classList.toggle('shut', !!shut);
      const h = this.tray.querySelector('.trayhead');
      h.setAttribute('aria-expanded', String(!shut));
      h.querySelector('span').textContent = smallScreen() && shut ? 'Levers' : 'Controls not in the photos';
    },

    /* Put every handle at the position its control is in. */
    paintTray() {
      (this.levers || []).forEach(l => {
        const v = sim.S.sw[l.c.id];
        if (l.at === v) return;
        l.at = v;
        const i = Math.max(0, (l.c.states || []).indexOf(v));
        l.spots.forEach((d, n) => {
          d.classList.toggle('on', n === i);
          d.setAttribute('aria-pressed', String(n === i));
        });
        if (l.spots.length) l.handle.style.left = ((i + 0.5) / l.spots.length * 100) + '%';
      });
    },

    /* Take a lever to a position, through every one on the way as a real one
       goes, so whatever each one sets off still happens. It stops where the
       aircraft stops it. */
    moveLever(id, to) {
      const c = ac.controls.find(x => x.id === id);
      const l = (this.levers || []).find(x => x.c.id === id);
      if (!c || !c.states || !c.states.includes(to)) return;
      if (l && l.kind === 'modes') {           // buttons, one each: nothing in between
        sim.S.touched[id] = true;
        sim.set(id, to);
        return;
      }
      for (let n = c.states.length; n > 0; n--) {
        const was = c.states.indexOf(sim.S.sw[id]), want = c.states.indexOf(to);
        if (was === want) return;
        const up = want > was;
        sim.click(id, up !== !!c.reverse ? 1 : -1);
        if (sim.S.sw[id] !== c.states[was + (up ? 1 : -1)]) return;
      }
    },

    /* The switches cut out of this photo (see parts.js), made when it is first
       shown. The alternate photo is the same shot with the throttle moved, so it
       keeps them and adds the few that only it shows. */
    showParts() {
      const alt = this.view + ':alt';
      const keys = [this.view, ...(this.altOn ? [alt] : [])].filter(k => ac.parts && ac.parts[k]);
      keys.filter(k => !this.arts[k]).forEach(k => {
        this.arts[k] = buildParts(ac.parts[k], ac.controls, () => this.settle());
        $('#overlay').insertBefore(this.arts[k].node, $('#overlay').firstChild);
      });
      Object.entries(this.arts).forEach(([k, a]) => { a.node.style.display = keys.includes(k) ? '' : 'none'; });
      const sets = this.sets = keys.map(k => this.arts[k]);
      const of = id => sets.find(a => a.has(id));
      this.art = sets.length ? {
        has:    id => !!of(id),
        hit:    (id, state) => of(id)?.hit(id, state),
        lights: id => !!of(id)?.lights(id),
        set:    (id, ...a) => of(id)?.set(id, ...a),
        press:  (id, at) => of(id)?.press(id, at),
      } : null;
      this.settle();
    },

    /* The photo and its cut-outs load separately. Neither makes sense alone:
       levers would float on grey, or switches sit where they were photographed
       instead of where they are set. */
    settle() {
      const world = $('#world'), sets = this.sets || [];
      const img = (this.altOn ? this.altImgs : this.imgs)[this.view];
      const blank = !!img && img.complete === false;
      if (blank && !img._settles) {
        img._settles = true;
        ['load', 'error'].forEach(t => img.addEventListener(t, () => this.settle()));
      }
      world.classList.toggle('blank', blank);
      world.classList.toggle('waiting', sets.some(a => a.ready === null));
      const lost = sets.some(a => a.ready === false);
      if (lost && !world.classList.contains('noart'))
        toast('The moving switches did not load. Every control still works and is outlined; reload to try again.', 'bad');
      world.classList.toggle('noart', lost);
    },

    buildOverlay() {
      const ov = $('#overlay');
      ov.innerHTML = '';
      this.gnodes = {};
      this.arts = {};
      this.showParts();
      this.nodes = Object.fromEntries(
        Object.entries(this.nodes).filter(([k]) => k.startsWith('tray:')));

      this.insts = [];
      ac.gauges.filter(g => g.view === this.view).forEach(g => {
        if (g.kind === 'inst') {
          const it = mountInstrument(g);
          this.insts.push(it);
          ov.appendChild(it.node);
          this.gnodes[g.id] = it.node;
          return;
        }
        const n = el('div', 'gauge');
        n.dataset.id = g.id;
        n.style.cssText = `left:${g.x}px;top:${g.y}px;` + (g.w ? `width:${g.w}px;height:${g.h}px;` : '');

        if (g.kind === 'tape') {
          ['l', 'r'].forEach(side => {
            const c = el('div', 'chan');
            c.dataset.side = side;
            c.style.cssText = `left:${ac.TAPE_CH[side]}px;width:${ac.TAPE_CH.w}px;` +
                              `top:0;bottom:-7px;background:${g.empty}`;
            const b = el('b'); b.style.background = g.bar;
            c.appendChild(b); c.appendChild(el('i'));
            n.appendChild(c);
          });
          const chip = el('div', 'gchip');
          chip.style.cssText = 'left:0;right:0;top:1px;height:17px;font-size:11px';
          chip.dataset.chip = '1';
          n.appendChild(chip);

        } else if (g.kind === 'chip') {
          n.className = 'gauge gchip' + (g.bare ? ' bare' : '') + (g.solid ? ' solid' : '');
          n.dataset.id = g.id;
          n.style.fontSize = (g.w < 90 ? 12 : 13) + 'px';

        } else if (g.kind === 'needle') {
          n.className = 'gauge needle';
          n.dataset.id = g.id;
          n.appendChild(el('i'));
          n.appendChild(el('b'));

        } else if (g.kind === 'screen') {
          /* Opaque. These sit on top of a photograph that has its own symbology
             printed on it, and anything less than solid lets that read through
             underneath ours. */
          n.style.background = g.led
            ? 'linear-gradient(180deg,#160b08,#0b0605 60%,#100807)'
            : 'radial-gradient(120% 120% at 50% 8%,#0e1211 0%,#070a09 55%,#040605 100%)';
          n.style.boxShadow = 'inset 0 0 30px rgba(0,0,0,.95),inset 0 1px 0 rgba(255,255,255,.06)';
          n.style.borderRadius = g.round ? '50%' : '5px';
          n.style.transition = 'opacity .25s';
          n.style.pointerEvents = 'none';
          if (g.ins) {
            n.appendChild(insPanel());
            const tl = el('div', 'tidtracks');
            tl.dataset.tracks = '1';
            n.appendChild(tl);
          }
        }
        ov.appendChild(n);
        this.gnodes[g.id] = n;
      });

      ac.controls.filter(c => this.shows(c) || (c.peek && this.view === c.view)).forEach(c => {
        const n = el('div', 'hs');
        n.dataset.id = c.id;
        n.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`;
        if (c.peek && !this.altOn) n.style.display = 'none';
        n.title = c.name;
        const v = el('div', 'val');
        v.textContent = nameOf(c);
        n.appendChild(v);
        // near an edge of the photo the name goes on the side that has room
        n.classList.toggle('low', c.y < 45);
        n.classList.toggle('atl', c.x + c.w / 2 < 110);
        n.classList.toggle('atr', c.x + c.w / 2 > 1810);
        const art = this.hasArt(c) || !!c.peek;
        n.classList.toggle('art', art);
        n.classList.toggle('plain', !art && !!c.states);     // works, but nothing in the photo moves
        n.classList.toggle('ro', !c.states);                 // a light or a dial: nothing to click
        if (c.kind === 'lamp') n.appendChild(el('div', 'lamp ' + (c.color || 'amber')));
        ov.appendChild(n);
        this.nodes[c.id] = n;
      });
      this.flash();
    },

    /* No mouse to hover with: outline what can be tapped for a moment when a
       panel opens. */
    flash() {
      if (typeof matchMedia !== 'function' || !matchMedia('(hover:none)').matches) return;
      const ov = $('#overlay');
      ov.classList.add('flash');
      clearTimeout(this._flash);
      this._flash = setTimeout(() => ov.classList.remove('flash'), 1800);
    },

    setView(id) {
      if (id === this.view) return;
      this.setAlt(false);
      this.view = id;
      Object.entries(this.imgs).forEach(([k, img]) => {
        if (k === id) fetchPhoto(img);
        img.style.display = k === id ? 'block' : 'none';
      });
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.view === id));
      this.buildOverlay();
    },

    /* ---------------- transform ---------------- */
    /* Show the whole frame. Letterboxes on a narrow screen, which is what the
       FIT button is for. */
    fit() {
      const st = $('#stage');
      const z = Math.min(st.clientWidth / 1920, st.clientHeight / 1080);
      this.zoom = z;
      this.panX = (st.clientWidth - 1920 * z) / 2;
      this.panY = (st.clientHeight - 1080 * z) / 2;
      this.apply();
    },

    /* Fill the stage, cropping the sides. A 16:9 cockpit in a portrait phone
       letterboxes to about 40% of the height and nothing is legible, so this is
       the sensible default there — pan and pinch still work. */
    fill() {
      const st = $('#stage');
      const z = Math.max(st.clientWidth / 1920, st.clientHeight / 1080);
      this.zoom = z;
      this.panX = (st.clientWidth - 1920 * z) / 2;
      this.panY = (st.clientHeight - 1080 * z) / 2;
      this.apply();
    },

    /* Whichever suits the shape of the screen. */
    reset() {
      const st = $('#stage');
      const portrait = st.clientHeight / Math.max(1, st.clientWidth) > 1.15;
      portrait ? this.fill() : this.fit();
    },
    setZoom(z, cx, cy) {
      // never tighter than FIT, or on a phone the minus button would zoom in
      const st = $('#stage');
      const whole = Math.min(st.clientWidth / 1920, st.clientHeight / 1080);
      z = Math.max(Math.min(0.25, whole), Math.min(5, z));
      const wx = (cx - this.panX) / this.zoom, wy = (cy - this.panY) / this.zoom;
      this.zoom = z; this.panX = cx - wx * z; this.panY = cy - wy * z;
      this.apply();
    },
    zoomAt(cx, cy, f) { this.setZoom(this.zoom * f, cx, cy); },
    apply() {
      // --z lets the cue ring keep its thickness on the screen at any zoom
      $('#world').style.cssText =
        `transform:translate(${this.panX}px,${this.panY}px) scale(${this.zoom});--z:${this.zoom}`;
    },
    /* Fit everything in `rects` on screen at once, rather than slamming the
       zoom to a fixed level and centring on one control. That keeps a readout
       in view while you work the keys that feed it. */
    frameOn(rects, maxZoom = 1.35) {
      const st = $('#stage'), pad = 70;
      const x0 = Math.min(...rects.map(r => r.x)) - pad;
      const y0 = Math.min(...rects.map(r => r.y)) - pad;
      const x1 = Math.max(...rects.map(r => r.x + (r.w || 40))) + pad;
      const y1 = Math.max(...rects.map(r => r.y + (r.h || 40))) + pad;
      const fit = Math.min(st.clientWidth / 1920, st.clientHeight / 1080);
      const z = Math.min(maxZoom, st.clientWidth / (x1 - x0), st.clientHeight / (y1 - y0));
      this.zoom = Math.max(z, fit);
      this.panX = st.clientWidth / 2 - ((x0 + x1) / 2) * this.zoom;
      this.panY = st.clientHeight / 2 - ((y0 + y1) / 2) * this.zoom;
      this.apply();
    },
    centreOn(c) { this.frameOn([c]); },

    /* ---------------- calibration ---------------- */
    setEdit(on) {
      this.edit = on;
      document.body.classList.toggle('edit', on);
      if (on) toast('Calibrate: drag any ring or gauge onto its real control, then copy the JSON.', 'radio');
    },
    copyLayout() {
      const out = { controls: {}, gauges: {} };
      ac.controls.forEach(c => { if (!c.tray) out.controls[c.id] = { x:c.x, y:c.y, w:c.w, h:c.h }; });
      ac.gauges.forEach(g => { out.gauges[g.id] = { x:g.x, y:g.y, w:g.w, h:g.h }; });
      const txt = JSON.stringify(out, null, 1);
      navigator.clipboard?.writeText(txt).then(
        () => toast('Layout copied to clipboard.', 'good'),
        () => { console.log(txt); toast('Clipboard blocked — layout printed to the console.', 'bad'); });
    },

    /* ---------------- per-frame ---------------- */
    render(cueTarget) {
      const S = sim.S;

      ac.controls.forEach(c => {
        if (c.tray || c.peek) {
          const b = this.nodes['tray:' + c.id];
          if (b) {
            const v = b._value;
            v.textContent = (c.lab && c.lab[S.sw[c.id]]) ?? S.sw[c.id];
            v.style.color = (S.sw[c.id] === c.init) ? '#7e8f93' : 'var(--phos)';
          }
          if (c.tray) return;        // a peek control is on the alternate photo as well
        }
        const n = this.nodes[c.id];
        if (!n) return;
        if (this.art) {
          const v = c.reads ? c.reads(S) : S.sw[c.id], i = c.states ? c.states.indexOf(v) : 0;
          const lit = c.kind === 'lamp' ? !!S.caution?.[c.watch]
            : c.sets ? S.sw[c.sets.id] === c.sets.value
            : c.watch ? (typeof c.watch === 'function' ? !!c.watch(S) : !!S.caution[c.watch]) : i > 0;
          const h = (!this.edit && this.art.hit(c.id, v)) || null;     // calibrating is about the photo
          if ((n._hit || null) !== h) {
            n._hit = h;
            const b = this.at(c);
            n.style.cssText += `;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
          }
          /* 'in' only records that a button was pressed; it has come back up,
             unless it is one that latches. One with a light shows it that way. */
          const stays = c.states?.length === 2 && i > 0 && ((v !== 'in' && v !== 'pressed') || !!c.latch) &&
            !this.art.lights(c.id);
          this.art.set(c.id, v, c.stack ? i : c.sets ? lit : stays, lit);
        }

        if (c.kind === 'lamp') {
          const on = !!S.caution?.[c.watch];
          n.querySelector('.lamp')?.classList.toggle('on', on);
          n.classList.toggle('lit', on);
          n.querySelector('.val').textContent = nameOf(c) + (on ? ': lit' : '');
          return;
        }
        const idx = c.states.indexOf(S.sw[c.id]);
        const lbl = (c.lab && c.lab[S.sw[c.id]]) ?? S.sw[c.id];
        n.querySelector('.val').textContent = nameOf(c) + ': ' + lbl;

        n.classList.toggle('ok', idx > 0);
        if (c.watch) {
          const on = typeof c.watch === 'function' ? c.watch(S) : !!S.caution[c.watch];
          n.classList.toggle('sel', on && !(this.art && this.art.lights(c.id)));
        }
      });

      /* cue ring on whatever the current step wants */
      if (this.cue) { this.cue.classList.remove('cue'); this.cue = null; }
      /* a cued peek control swings the alternate photo in, and the cue moving
         on to an ordinary control swings it back. No cue at all, or the same
         one as before, leaves it as it was, so a SHOW ME on a hidden switch
         keeps it visible until you move on. */
      /* A sprung switch is watched until it lets go, before the cue moves on. */
      const held = this.altOn && ac.controls.some(c =>
        c.peek && c.spring && c.view === this.view && S.sw[c.id] !== c.init);
      if (held) cueTarget = null;
      if (cueTarget) {
        const ct = ac.controls.find(c => c.id === cueTarget);
        if (ct && ct.peek) this.setAlt(true);
        else if (cueTarget !== this.lastCue) this.setAlt(false);
      }
      if (!held) this.lastCue = cueTarget;
      if (this.guided && cueTarget) {
        const n = this.nodes[cueTarget] || this.gnodes[cueTarget] || this.nodes['tray:' + cueTarget];
        if (n) { n.classList.add('cue'); this.cue = n; }
      }

      this.insts.forEach(it => it.render(S, this.zoom));
      ac.gauges.filter(g => g.view === this.view).forEach(g => {
        const n = this.gnodes[g.id];
        if (!n || g.kind === 'inst') return;

        if (g.kind === 'tape') {
          const [l, r] = g.read(S);
          const ch = n.querySelectorAll('.chan');
          [l, r].forEach((v, i) => {
            const px = Math.max(0, Math.min(1, g.frac(v))) * g.h;
            const b = ch[i].querySelector('b');
            b.style.bottom = '7px'; b.style.height = px + 'px';
            ch[i].querySelector('i').style.bottom = (7 + px) + 'px';
          });
          const chip = n.querySelector('[data-chip]');
          chip.textContent = g.fmt(l, r);
          chip.className = 'gchip' + (!S.power || (l < 1 && r < 1) ? ' dim'
            : (g.id === 'tapeTit' && (l > 890 || r > 890)) ? ' bad'
            : (g.id === 'tapeTit' && (l > 600 || r > 600)) ? ' hot' : '');

        } else if (g.kind === 'chip') {
          n.textContent = g.read(S);
          n.classList.toggle('dim', !S.power);

        } else if (g.kind === 'needle') {
          const lit = !g.lit || g.lit(S);
          n.style.opacity = lit ? 1 : 0;
          if (lit) {
            const v = Math.max(g.min, Math.min(g.max, g.read(S)));
            const ang = g.a0 + ((v - g.min) / (g.max - g.min)) * (g.a1 - g.a0);
            n.querySelector('i').style.transform = `translateX(-50%) rotate(${ang}deg)`;
          }

        } else if (g.kind === 'screen') {
          const lit = g.lit(S);
          n.style.opacity = lit ? 0 : 1;

          /* Radar picture. Only when the WCS is up and the radar is actually
             looking — otherwise the TID falls back to the navigation page. */
          const tidRepeat = g.tid || S.sw.hsdMode === 'tid';   // is this screen the TID?
          const tl = n.querySelector('[data-tracks]');
          let tracksUp = false;
          if (tl) {
            const B = S.bvr;
            /* PD and pulse search put their returns on the DDD only, so the TID
               stays blank in those modes even though the tracks exist. */
            const searching = B && !B.tidBlind &&
              ['rws','twsman','twsauto','pdstt','pulsestt'].includes(S.sw.radarMode);
            tracksUp = !!(lit && tidRepeat && searching);
            tl.style.display = tracksUp ? 'block' : 'none';
            n.style.pointerEvents = tracksUp ? 'auto' : 'none';
            if (tracksUp) {
              n.style.opacity = 1;
              const seen = B.contacts.filter(c => c.tracked);
              const key = seen.map(c => c.id).join(',');
              if (tl.dataset.key !== key) {
                tl.dataset.key = key;
                tl.innerHTML = '';
                seen.forEach(c => {
                  const d = el('div', 'trk');
                  d.dataset.trk = c.id;
                  d.innerHTML = '<u></u><b></b><i></i><s></s>';
                  tl.appendChild(d);
                });
              }
              seen.forEach(c => {
                const d = tl.querySelector(`[data-trk="${c.id}"]`);
                if (!d) return;
                d.style.left = (50 + (c.az / 65) * 44) + '%';
                d.style.top  = (92 - (c.rng / 80) * 78) + '%';
                d.classList.toggle('hostile', c.iff === 'hostile');
                d.classList.toggle('friendly', c.iff === 'friendly');
                d.classList.toggle('hooked', B.hooked === c.id);
                d.classList.toggle('noatk', !!c.noAttack);
                d.querySelector('b').textContent = c.prio ?? '';
                d.querySelector('i').textContent = Math.round(c.alt);
                const shot = B.shots.find(s => s.target === c.id);
                const tti = d.querySelector('s');
                tti.textContent = shot ? Math.round(shot.tti) : '';
                tti.classList.toggle('pitbull', !!(shot && shot.active));
              });
            }
          }

          const ip = n.querySelector('[data-ins-panel]');
          if (ip) {
            const show = lit && tidRepeat && !tracksUp;
            ip.style.display = show ? 'block' : 'none';
            if (show) {
              n.style.opacity = 1;
              const pct = ac.insCaret(S);
              ip.querySelector('[data-ins="caret"]').style.left = (7 + pct * 86) + '%';
              // the guide: the number is minutes in tenths, 23 = 2.3 min
              ip.querySelector('[data-ins="num"]').textContent =
                String(Math.min(99, Math.floor(S.ins.t / 6))).padStart(2, '0');
              // the caret becomes a diamond once past the second marker,
              // i.e. once the alignment is good enough to shoot with
              const dia = ac.insWeaponsReady(S);
              ip.querySelector('[data-ins="chev"]').style.display = dia ? 'none' : 'block';
              ip.querySelector('[data-ins="dia"]').style.display  = dia ? 'block' : 'none';
              // the dot means fine alignment is done, not merely good enough to shoot
              ip.querySelector('[data-ins="dot"]').style.display  = S.ins.complete ? 'block' : 'none';
              // HS flashes when the alignment has fallen back to handset
              const hs = ip.querySelector('[data-ins="hs"]');
              hs.style.display = S.ins.handset ? 'block' : 'none';
              // flashing while it waits for data, steady once it has some
              hs.style.opacity = (S.ins.handset && !S.ins.handsetArmed &&
                                  Math.floor(S.t * 2) % 2) ? 0.15 : 1;
            }
          }
        }
      });
    },
  };
  return V;
}

/* the INS alignment page: caret walks a track and becomes a diamond at full fine */
function insPanel() {
  const p = el('div');
  p.style.cssText = 'position:absolute;inset:0;font-family:var(--data);color:var(--phos);' +
    'text-shadow:0 0 7px rgba(65,224,124,.65);pointer-events:none';
  p.innerHTML =
    // lat / long being aligned to, across the top of the TID
    '<div class="insrow"><span>LN 25&deg;01\'4</span><span>LE 55&deg;22\'6</span></div>' +
    '<div class="instrack">' +
      '<u style="left:33.3%"></u><u style="left:66.6%"></u><u style="left:100%"></u>' +
    '</div>' +
    // full fine marker at the end of the track

    // the progress caret walks the track; the number is minutes in tenths
    '<div data-ins="caret" style="position:absolute;top:30%;left:7%;transform:translateX(-50%);' +
      'text-align:center;line-height:1;transition:left .35s linear">' +
      '<div data-ins="num" style="font-size:11px">00</div>' +
      '<div data-ins="chev" style="font-size:15px;margin-top:1px">\u2304</div>' +
      // hollow diamond at weapons employment; the dot arrives only at full fine
      '<div data-ins="dia" style="display:none;width:11px;height:11px;margin:4px auto 0;' +
        'border:1.5px solid currentColor;transform:rotate(45deg);position:relative">' +
        '<span data-ins="dot" style="display:none;position:absolute;inset:2.5px;' +
        'background:currentColor"></span></div>' +
      // handset alignment, flashing between the two markers when CAINS is lost
      '<div data-ins="hs" style="display:none;position:absolute;top:30%;left:50%;' +
        'transform:translateX(-50%);font-size:13px;letter-spacing:.1em">HS</div>' +
      '</div>';
  p.dataset.insPanel = '1';
  return p;
}
