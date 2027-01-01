/* ============================================================
   CORE · VIEWS
   Draws the cockpit photos, the clickable hotspots over them and
   the live instruments. Knows nothing about any particular
   aircraft beyond the shape of its control and gauge records.
   ============================================================ */
import { $, el, put, toast, smallScreen } from './dom.js';
import { buildParts } from './parts.js';
import { mountInstrument } from './instruments.js';
import { placeLabel, placeNames } from './labels.js';
import { legend, placard } from './howto.js';
import { createGrips } from './grips.js';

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

/* An instrument bigger than this, in photo pixels, takes real work to paint. */
const BIG = 6000;
/* How finely the view outside is painted, where a machine cannot keep up with it: a little coarser after a while of slow frames, and again
   once more, but only as long as that helps. Where it does not (a screen held at 30 a second to save the battery, say) it goes back, for good.
   Given the time, the ms a frame takes lately, and whether the view is moving at all. 1 is all there is to see. */
export function easing() {
  let fine = 1, was = 1, slow = 0, tried = 0, before = 0, stop = false;
  return (now, pace, moving) => {
    if (stop || !moving) { slow = 0; return fine; }
    if (tried) {
      if (now - tried < 1200) return fine;
      tried = slow = 0;
      if (pace > before * .9) { fine = was; stop = true; }
    } else if (pace <= 24) slow = 0;
    else if (!slow) slow = now;
    else if (now - slow > 1500 && fine > .5) { was = fine; before = pace; tried = now; fine *= .7; }
    return fine;
  };
}
const QUICKEST = 11;                       // ms between two pictures: on a screen of 120 Hz every other frame
/* how long, in ms, a photo waits in the dark for its cut-outs before it is shown without them */
const SLOW = 4000;

/* Controls no photo shows, as [where it is, name, kind of handle]. `modes` are
   separate buttons, so picking one does not run through its neighbours. */
export const OFF_PHOTO = {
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

/* A control's name without the list of positions some carry: 'BATT switch (ON /
   OFF / ORIDE)' is the BATT switch, and its position is printed after it. */
const nameOf = c => c.name.replace(/\s*\([^)]*\/[^)]*\)\s*$/, '');

/* The name cut to what tells it from its neighbours, for when all of them show. */
const shortName = c => nameOf(c).replace(/(\s+(switch|knob|pushbutton|button|handle|lever|selector|light \/ reset))+$/i, '');
/* How far a drag may pull the photo in from the edge, in screen pixels: enough to
   bring what is in a corner out from under the buttons there. */
const SLACK = 70;

export function createViews(sim, ac) {
  const V = {
    sim, ac, grips: createGrips({ ac, el, legend, placard }),
    view: ac.views[0].id,
    zoom: 1, panX: 0, panY: 0,
    movedAt: -1e9,                  // when the page last moved the photo
    shutAt: -1e9,                   // and when the levers last came over it or went
    did: null,                      // the switch that has just gone where it is wanted
    fine: false,                    // the one the step is about was right all along
    nodes: {}, gnodes: {}, cue: null,
    labels: false, labelled: false, edit: false, guided: true, lastCue: null,
    imgs: {}, altImgs: {}, altOn: false,
    insts: [], hot: [], near: [], arts: {},
    fresh: 0,
    ease: easing(), pace: 16, drawnAt: 0, turn: 0,                   // ms a frame, lately, and whose turn it is to be drawn
    seen: { x: 0, y: 0, w: 1920, h: 1080 },          // the part of the photo on the screen
    over: null, told: null,                          // whose name is showing: pointed at, tapped
    keep: [],                                        // ids the step reads: a name must not cover them
    want: null,                                      // where the cued control has to go, see checklist.js wants()
    work: null,                                      // (id, dir) => works a switch from the keyboard; app.js sets it

    /* which views a control belongs to ('rioAll' expands to all three back seat photos) */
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
      const ov = $('#overlay');
      ov.addEventListener('pointerover', e => { this.over = e.pointerType === 'touch' ? null : e.target.closest('.hs, .inst'); });
      ov.addEventListener('pointerleave', () => { this.over = null; });
      /* A press must not take the keyboard with it: Enter would then work that
         switch again, and an instrument would jump into frame under the pointer. */
      ov.addEventListener('mousedown', e => e.preventDefault());
      /* From the keyboard: Tab reaches one instrument and one switch, the arrows
         go round the rest, and Enter works a switch. */
      ov.addEventListener('focusin', e => {
        const port = $('#viewport');
        port.scrollLeft = port.scrollTop = 0;         // the browser scrolls to it; this page pans
        this.focused = null;
        if (!e.target.matches(':focus-visible')) return;
        const n = e.target.closest('.inst, .hs');
        const it = n && this.insts.find(x => x.node === n), h = n && this.hot.find(x => x.n === n);
        this.focused = it || h ? n : null;
        if (h) this.bring(this.at(h.c));
        else if (it && !this.onScreen(it.g)) this.frameOn([it.g]);
      });
      ov.addEventListener('focusout', () => { this.focused = null; });
      ov.addEventListener('keydown', e => {
        const by = { ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowUp: [0, -1] }[e.key];
        const i = this.readers.findIndex(r => r.node === e.target);
        if (i >= 0 && by) {
          e.preventDefault();
          const to = this.readers[(i + by[0] + by[1] + this.readers.length) % this.readers.length].node;
          e.target.setAttribute('tabindex', '-1');
          to.setAttribute('tabindex', '0');
          to.focus({ preventScroll: true });
          return;
        }
        const h = this.hot.find(x => x.n === e.target);
        if (!h || e.ctrlKey || e.metaKey || e.altKey) return;
        if (by) {
          e.preventDefault();
          const to = this.beside(h, by);
          if (to) { this.stopAt(to.n); to.n.focus({ preventScroll: true }); }
          return;
        }
        const dir = e.key === 'Enter' || e.key === ' ' ? (e.shiftKey ? -1 : 1) : e.key === '+' || e.key === '=' ? 1 : e.key === '-' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat && this.work) this.work(h.c.id, dir);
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

    /* The switch next to this one, the way the arrow points. */
    beside(from, [dx, dy]) {
      const mid = h => { const b = this.at(h.c); return [b.x + b.w / 2, b.y + b.h / 2]; };
      const [x, y] = mid(from);
      let best = null, cost = Infinity;
      this.hot.forEach(h => {
        if (h === from || !h.n._works || h.n.style.display === 'none' || h.n.classList.contains('idle')) return;
        const [hx, hy] = mid(h);
        const on = (hx - x) * dx + (hy - y) * dy, off = Math.abs((hx - x) * dy) + Math.abs((hy - y) * dx);
        if (on > 3 && on + off * 2.5 < cost) { cost = on + off * 2.5; best = h; }
      });
      return best;
    },
    /* the one switch Tab stops at */
    stopAt(n) {
      if (!n || this.stop === n) return;
      if (this.stop) this.stop.setAttribute('tabindex', '-1');
      n.setAttribute('tabindex', '0');
      this.stop = n;
    },

    /* Where a control is now: its box, or wherever its handle has travelled to. */
    at(c) {
      const h = !this.edit && c.states && this.art && this.art.hit(c.id, sim.S.sw[c.id]);
      return h ? { x: h[0], y: h[1], w: h[2], h: h[3] } : c;
    },

    hasArt(c) { return !!this.art && this.art.has(c.id); },

    /* The controls the photos do not show, drawn as levers in the dock under the
       photo and grouped by where they are in the jet. Each is a slot with its
       positions printed along it: press a position to go to it, or drag the
       handle there. Right click goes one back, like every other switch. */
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
      this.levers.push(...this.grips.build(wanted, row, this.nodes));
      wanted.forEach(c => {
        if (this.grips.of(c.id)) return;                     // on the stick, not among the levers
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

        /* the positions are what the keyboard reaches; the handle just shows which */
        if (kind !== 'press') { handle.setAttribute('tabindex', '-1'); handle.setAttribute('aria-hidden', 'true'); }

        const spots = kind === 'press' ? [] : states.map(st => {
          const d = el('button', 'det');
          d.dataset.lever = c.id;
          d.dataset.to = st;
          d.textContent = placard(c, st);
          d.title = name + ': ' + legend(c, st);
          gate.appendChild(d);
          return d;
        });
        if (kind === 'modes') gate.setAttribute('role', 'group');
        gate.appendChild(handle);
        groups[place].appendChild(box);
        this.levers.push({ c, kind, handle, spots, at: null });
        this.nodes['tray:' + c.id] = handle;
      });
      /* a picture takes room: where the panel lies over the photo one is shown at a time, and the levers by themselves */
      const tabs = [...row.children].reduce((l, n) => { const pic = n.classList.contains('grip'), t = pic || !l.length || l.at(-1).pic ? { pic, name: pic ? n.firstChild.textContent : 'Levers', of: [] } : l.pop(); t.of.push(n); return [...l, t]; }, []);
      this.tabs = this.grips.shown() && tabs.length > 1 ? tabs : null;
      if (this.tabs) {
        const bar = el('div', 'gtabs');
        this.tabs.forEach(t => { t.b = el('button', '', { textContent: t.name }); t.b.onclick = () => this.showTab(t.of[0]); bar.appendChild(t.b); });
        tray.insertBefore(bar, row); row.classList.add('tabbed');
      }
      const dock = $('#dock');
      dock.insertBefore(tray, dock.firstChild);
      this.tray = tray; this.tabFor = null;
      if (this.tabs) this.showTab(this.tabs[0].of[0]);
      this.shutTray(smallScreen());      // start folded where the screen is small
      this.paintTray();
    },
    /* Bring out the picture, or the levers, that this is on. */
    showTab(node) {
      (this.tabs || []).some(t => t.of.some(g => g.contains(node))) && this.tabs.forEach(t => {
        const on = t.of.some(g => g.contains(node));
        t.of.forEach(g => g.classList.toggle('here', on)); t.b.setAttribute('aria-pressed', String(on));
      });
    },
    shutTray(shut) {
      if (!this.tray) return;
      if (this.tray.classList.contains('shut') !== !!shut) this.shutAt = performance.now();
      this.tray.classList.toggle('shut', !!shut);
      if (shut && this.lifted) { this.lifted = false; this.clamp(); this.apply(true); }       // there is no empty space for them to cover any more
      const h = this.tray.querySelector('.trayhead');
      h.setAttribute('aria-expanded', String(!shut));
      h.querySelector('span').textContent = this.grips.shown() ? 'Stick and throttle' : smallScreen() && shut ? 'Levers' : 'Controls not in the photos';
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
        if (l.hat) this.grips.paint(l, v);
        else if (l.spots.length) l.handle.style.left = ((i + 0.5) / l.spots.length * 100) + '%';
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
        sim.S.hand[id] = sim.S.sw[id];
        return;
      }
      sim.S.touched[id] = true;                // pressed where it already is: looked at, and left
      for (let n = c.states.length; n > 0; n--) {
        const was = c.states.indexOf(sim.S.sw[id]), want = c.states.indexOf(to);
        if (was === want) return;
        const up = want > was;
        sim.click(id, up !== !!c.reverse ? 1 : -1);
        if (sim.S.sw[id] !== c.states[was + (up ? 1 : -1)]) return;
      }
    },

    /* The switches cut out of this photo (see parts.js), made when it is first
       shown and kept for when it is shown again. The alternate photo is the same shot with the throttle moved, so it
       keeps them and adds the few that only it shows. */
    showParts() {
      const alt = this.view + ':alt';
      const keys = [this.view, ...(this.altOn ? [alt] : [])].filter(k => ac.parts && ac.parts[k]);
      keys.filter(k => !this.arts[k]).forEach(k => {
        this.arts[k] = buildParts(ac.parts[k], ac.controls, () => this.settle());
      });
      keys.map(k => this.arts[k]).filter(a => a.node.parentNode !== $('#overlay')).forEach(a => {
        $('#overlay').insertBefore(a.node, $('#overlay').firstChild);
        a.still(true);
        this.fresh = 2;                              // frames until they may be seen to move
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
       instead of where they are set, and needles where they pointed that day. */
    settle() {
      const world = $('#world'), sets = this.sets || [];
      const img = (this.altOn ? this.altImgs : this.imgs)[this.view];
      const blank = !!img && (img.complete === false || !!img.decode && !img._drawn);      // fetched is not yet unpacked
      if (blank && !img._settles) {
        img._settles = true;
        const seen = () => { img._drawn = true; this.settle(); };
        if (img.decode) img.decode().then(seen, seen);
        ['load', 'error'].forEach(t => img.addEventListener(t, () => this.settle()));
      }
      world.classList.toggle('blank', blank);
      const waiting = sets.some(a => a.ready === null) || this.insts.some(it => !it.shown);
      world.classList.toggle('waiting', waiting);
      /* A photo just opened stays dark until its lights and needles are over it, or it would
         show every lamp that was lit the day it was taken. Not for long, on a slow line. */
      if (this.opening && !this.building && (!blank && !waiting || performance.now() - this.openedAt > SLOW)) this.opening = false;
      world.classList.toggle('opening', !!this.opening);
      const lost = sets.some(a => a.ready === false);
      if (lost && !world.classList.contains('noart'))
        toast('The moving switches did not load. Every control still works and is outlined; reload to try again.', 'bad');
      world.classList.toggle('noart', lost);
      // said once, and not again while another try is on its way
      const still = this.insts.some(it => it.ready === false);
      if (still && !this.toldStill)
        toast('The moving needles did not load, so some dials only show the photo. Open another photo, or reload, to try again.', 'bad');
      if (still || this.insts.every(it => it.ready)) this.toldStill = still;
    },

    buildOverlay() {
      const ov = $('#overlay');
      ov.innerHTML = '';
      this.gnodes = {};
      this.building = true;
      if (this.opened !== this.view) { this.opened = this.view; this.openedAt = performance.now(); this.opening = true; }
      Object.entries(this.arts).forEach(([k, a]) => { a.node.remove(); a.rest(); if (a.ready === false) delete this.arts[k]; });
      this.showParts();
      this.nodes = Object.fromEntries(
        Object.entries(this.nodes).filter(([k]) => k.startsWith('tray:')));

      this.insts.forEach(it => it.drop());
      this.insts = ac.gauges.filter(g => g.kind === 'inst' && g.view === this.view)
        .map(g => mountInstrument(g, () => this.settle()));
      /* where one lies on another the small one goes on top, or nobody could point at it */
      const bySize = this.insts.filter(it => !it.g.deco).sort((a, b) => b.g.w * b.g.h - a.g.w * a.g.h);
      this.insts.map(it => it.g.deco ? it : bySize.shift()).forEach(it => {
        ov.appendChild(it.node);
        this.gnodes[it.g.id] = it.node;
      });
      /* one tab stop for all of them, in the order you would read a page */
      this.readers = this.insts.filter(it => !it.g.deco)
        .sort((a, b) => Math.floor(a.g.y / 120) - Math.floor(b.g.y / 120) || a.g.x - b.g.x);
      this.readers.forEach((it, i) => it.node.setAttribute('tabindex', i ? '-1' : '0'));
      this.told = this.over = this.focused = null;

      this.hot = [];
      ac.controls.filter(c => this.shows(c) || (c.peek && this.view === c.view)).forEach(c => {
        const n = el('div', 'hs');
        n.dataset.id = c.id;
        n.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`;
        if (c.peek && !this.altOn) n.style.display = 'none';
        const v = n._val = el('div', 'val');
        const name = nameOf(c);
        put(v, name);
        n.appendChild(v);
        if (name !== c.name) n.title = c.name;     // which also lists its positions
        // near an edge of the photo the name goes on the side that has room
        n.classList.toggle('low', c.y < 45);
        n.classList.toggle('atl', c.x + c.w / 2 < 110);
        n.classList.toggle('atr', c.x + c.w / 2 > 1810);
        const art = this.hasArt(c) || !!c.peek;
        n.classList.toggle('art', art);
        n.classList.toggle('plain', !art && !!c.states);     // works, but nothing in the photo moves
        n.classList.toggle('ro', !c.states);                 // a light or a dial: nothing to click
        n._works = !!c.states;
        n.setAttribute('role', c.states ? 'button' : 'img');
        if (c.states) n.setAttribute('tabindex', '-1');
        const lamp = c.kind === 'lamp' ? el('div', 'lamp ' + (c.color || 'amber')) : null;
        if (lamp) n.appendChild(lamp);
        ov.appendChild(n);
        this.nodes[c.id] = n;
        this.hot.push({ c, n, v, name, short: shortName(c), lamp });
      });
      /* one button that is two controls, for two pages, or a hat whose two ways lie across each other: the one that is asleep lets the other be pressed */
      this.hot.forEach(({ c, n }) => n.classList.toggle('shares', !!c.live && this.hot.some(o => o.c !== c && o.c.live && o.c.x < c.x + c.w && c.x < o.c.x + o.c.w && o.c.y < c.y + c.h && c.y < o.c.y + o.c.h)));
      this.near = this.hot.filter(h => this.shows(h.c)).map(h => h.c).concat(this.readers.map(r => r.g));
      this.stop = this._named = null;
      this.stopAt((this.hot.find(h => h.n._works && this.shows(h.c)) || {}).n);
      this.building = false;
      this.settle();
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

    /* Tapping an instrument shows its reading for a while, since there is no
       pointer to hold over it. Tapping anywhere else puts it away. */
    tell(id) {
      clearTimeout(this._tell);
      if (this.told) this.told.classList.remove('told');
      this.told = this.gnodes[id] || null;
      if (!this.told) return;
      this.told.classList.add('told');
      this._tell = setTimeout(() => this.tell(null), 6000);
    },

    /* What lies over the photo, on the stage in screen pixels: the buttons, and on a
       phone the messages. */
    covers() {
      const top = $('#stage').getBoundingClientRect();
      return ['#tapdir', '#zoompad', '#databack', '#tray', '#toast'].map(q => $(q) && $(q).getBoundingClientRect())
        .filter(r => r && r.width && r.height && r.left < top.right && r.right > top.left && r.top < top.bottom && r.bottom > top.top)
        .map(r => ({ x: r.left - top.left, y: r.top - top.top, w: r.width, h: r.height }));
    },
    /* the same in photo coordinates */
    buttons() {
      const z = this.zoom;
      return this.covers().map(r => ({ x: (r.x - this.panX) / z, y: (r.y - this.panY) / z, w: r.w / z, h: r.h / z }));
    },

    /* Put a name where it covers least of what is around it. */
    tag(node) {
      const v = node && node._val;
      if (!v) return;
      const c = ac.controls.find(x => x.id === node.dataset.id), r = c || ac.gauges.find(x => x.id === node.dataset.id);
      if (!r || (c && this.labels)) return;            // with every name printed, each stays in its own place
      const box = c ? this.at(c) : r;
      const S = sim.S, by = b => o => o !== r && o.x < b.x + b.w + 8 && b.x < o.x + o.w + 8 && o.y < b.y + b.h + 8 && b.y < o.y + o.h + 8;
      /* what the step reads, the dial a knob belongs to, and the buttons round a
         display that do something on this page */
      const keep = this.insts.filter(it => !it.g.deco && it.g !== r && (this.keep.includes(it.g.id) || (c && by(c)(it.g)))).map(it => it.g)
        .concat(this.hot.filter(h => h.c !== r && (this.keep.includes(h.c.id) || (!c && h.c.live && h.c.live(S)))).map(h => h.c));
      const key = [v.textContent, box.x, box.y, this.zoom, this.panX, this.panY, !!this.tray && this.tray.classList.contains('shut'), smallScreen() && $('#toast').childElementCount, ...keep.map(k => k.id)].join();
      if (v._put === key) return;
      v.classList.add('put');
      const w = v.offsetWidth, h = v.offsetHeight;
      if (!w) return;                                // not laid out: the tests, or a hidden page
      v._put = key;
      const at = placeLabel(box, { w, h }, this.near.filter(o => o !== r), this.seen, 6 / this.zoom,
        // a dial the step is read from is not to be covered by its own name either
        !c && this.keep.includes(r.id) ? keep.concat(r) : keep, this.buttons());
      const lip = c ? 1.5 : 0;                       // a hotspot has a border, and this is placed inside it
      v.style.left = (at.x - box.x - lip) + 'px';
      v.style.top = (at.y - box.y - lip) + 'px';
    },

    /* All the names at once, as many as there is room for at this zoom. The next
       switch comes first, then the bigger ones, and the display buttons last. */
    nameAll() {
      const z = this.zoom, rank = h => (h.n === this.cue || h.n === this.good ? 4 : h.c.pb ? 0 : h.c.states ? 2 : 1);
      const live = this.hot.filter(h => h.n.style.display !== 'none' && !h.n.classList.contains('idle'));
      const text = h => h.c.pb ? h.c.says(sim.S) : h.short;
      const key = [z, this.cue && this.cue.dataset.id, ...live.map(text)].join();
      if (this._named === key) return;
      this._named = key;
      if (!live.length || !live[0].v.offsetWidth) return;            // not laid out: the tests
      const list = live.map(h => ({ h, box: h.c, w: h.v.offsetWidth, h2: h.v.offsetHeight }));
      list.sort((a, b) => rank(b.h) - rank(a.h) || b.box.w * b.box.h - a.box.w * a.box.h);
      const at = placeNames(list.map(i => ({ box: i.box, w: i.w, h: i.h2 })), 2 / z);
      list.forEach(({ h }, i) => {
        const p = at[i], b = this.at(h.c);
        h.n.classList.toggle('tight', !p);
        h.v.classList.toggle('put', !!p);
        h.v.style.left = p ? (p.x - b.x - 1.5) + 'px' : '';
        h.v.style.top = p ? (p.y - b.y - 1.5) + 'px' : '';
      });
      this.crowded = at.some(p => !p);
    },

    /* ---------------- transform ---------------- */
    /* Show the whole frame. Letterboxes on a narrow screen, which is what the
       FIT button is for. */
    fit(glide = false) {
      const st = $('#stage');
      const z = Math.min(st.clientWidth / 1920, st.clientHeight / 1080);
      this.zoom = z;
      this.panX = (st.clientWidth - 1920 * z) / 2;
      this.panY = (st.clientHeight - 1080 * z) / 2;
      this.apply(glide);
    },

    /* Fill the stage, cropping the sides. A 16:9 cockpit in a portrait phone
       letterboxes to about 40% of the height and nothing is legible, so this is
       the sensible default there — pan and pinch still work. */
    fill(glide = false) {
      const st = $('#stage');
      const z = Math.max(st.clientWidth / 1920, st.clientHeight / 1080);
      this.zoom = z;
      this.panX = (st.clientWidth - 1920 * z) / 2;
      this.panY = (st.clientHeight - 1080 * z) / 2;
      this.apply(glide);
    },

    /* Whichever suits the shape of the screen. */
    reset(glide = false) {
      const st = $('#stage');
      const portrait = st.clientHeight / Math.max(1, st.clientWidth) > 1.15;
      portrait ? this.fill(glide) : this.fit(glide);
    },
    setZoom(z, cx, cy) {
      // never tighter than FIT, or on a phone the minus button would zoom in
      const st = $('#stage');
      const whole = Math.min(st.clientWidth / 1920, st.clientHeight / 1080);
      z = Math.max(Math.min(0.25, whole), Math.min(5, z));
      const wx = (cx - this.panX) / this.zoom, wy = (cy - this.panY) / this.zoom;
      this.zoom = z; this.panX = cx - wx * z; this.panY = cy - wy * z;
      this.clamp(SLACK);
      this.apply();
    },
    panTo(x, y) { this.panX = x; this.panY = y; this.clamp(SLACK); this.apply(); },
    /* No empty space beside the photo while there is photo to fill it with. Where
       it is smaller than the window it sits in the middle. */
    clamp(slack = 0) {
      const st = $('#stage');
      const hold = (pan, room, size) => size <= room + 1 ? (room - size) / 2 : Math.max(room - size - slack, Math.min(slack, pan));
      this.panX = hold(this.panX, st.clientWidth, 1920 * this.zoom);
      this.panY = hold(this.panY, st.clientHeight, 1080 * this.zoom);
    },
    /* where a box is on the stage, in screen pixels */
    screen(b) {
      const z = this.zoom;
      return { x: b.x * z + this.panX, y: b.y * z + this.panY, w: (b.w || 40) * z, h: (b.h || 40) * z };
    },
    /* where something on the photo is on the page once the photo has stopped sliding */
    landed(n) {
      const st = $('#stage').getBoundingClientRect(), z = this.zoom, left = st.left + this.panX + n.offsetLeft * z, top = st.top + this.panY + n.offsetTop * z;
      return { left, top, right: left + n.offsetWidth * z, bottom: top + n.offsetHeight * z };
    },
    inFrame(b) {
      const st = $('#stage'), s = this.screen(b);
      return s.x >= 0 && s.y >= 0 && s.x + s.w <= st.clientWidth && s.y + s.h <= st.clientHeight;
    },
    /* in the picture, and with nothing lying over it */
    onScreen(b) {
      const s = this.screen(b);
      return this.inFrame(b) && !this.covers().some(r => s.x < r.x + r.w && r.x < s.x + s.w && s.y < r.y + r.h && r.y < s.y + s.h);
    },
    /* Lift the photo until this is clear of the buttons over its foot, or lower it out
       from under the messages at its head. */
    dodge(b) {
      const high = $('#stage').clientHeight, s = this.screen(b);
      let up = 0, down = 0;
      this.covers().forEach(r => {
        if (s.x >= r.x + r.w + 6 || r.x >= s.x + s.w + 6 || s.y + s.h <= r.y - 6 || s.y >= r.y + r.h + 6) return;
        if (r.y + r.h / 2 > high / 2) { if (r.y >= s.h + 10) up = Math.max(up, s.y + s.h + 10 - r.y); }
        else if (high - r.y - r.h >= s.h + 10) down = Math.max(down, r.y + r.h + 10 - s.y);
      });
      this.panY += up ? -up : down;
    },
    /* Slide the photo just far enough to show this. */
    bring(b) {
      const st = $('#stage'), s = this.screen(b), by = 30;
      const slip = (at, size, room) => at < by ? by - at : at + size > room - by ? room - by - at - size : 0;
      this.panX += slip(s.x, s.w, st.clientWidth);
      this.panY += slip(s.y, s.h, st.clientHeight);
      this.clamp();
      this.dodge(b);
      this.apply(true);
    },

    zoomAt(cx, cy, f) { this.setZoom(this.zoom * f, cx, cy); },
    /* `glide`: the page is taking you there, so the photo slides over and you can see
       which way it went. Under your own hand it just follows, and another photo is a cut. */
    apply(glide = false) {
      const st = $('#stage'), z = this.zoom, now = [this.panX, this.panY, z, this.view].join();
      if (glide && now !== this._at) this.movedAt = performance.now();
      this._at = now;
      $('#world').classList.toggle('glide', glide && this._on === this.view);
      this._on = this.view;
      this.seen = { x: -this.panX / z, y: -this.panY / z, w: st.clientWidth / z, h: st.clientHeight / z };
      // --z lets the cue ring keep its thickness on the screen at any zoom
      $('#world').style.cssText =
        `transform:translate(${this.panX}px,${this.panY}px) scale(${this.zoom});--z:${this.zoom}`;
    },
    /* How far in to go to show somebody a thing: a little closer than the photo as it
       comes, so that the panel round it still tells you where you are, and more only
       as far as something small needs it to be `size` pixels on the screen, `most` times the photo's own at the utmost. */
    reach(b, size = 34, most = 1.35) {
      const st = $('#stage'), x = st.clientWidth / 1920, y = st.clientHeight / 1080;
      const whole = st.clientHeight / Math.max(1, st.clientWidth) > 1.15 ? Math.max(x, y) : Math.min(x, y);
      return Math.min(most, Math.max(whole * 1.3, size / Math.min(b.w || 40, b.h || 40)));
    },
    /* Fit everything in `rects` on screen at once, rather than slamming the
       zoom to a fixed level and centring on one control. That keeps a readout
       in view while you work the keys that feed it. `edge` is the room to leave
       round it in screen pixels, for a phone, where 70 of the photo's is too much. */
    frameOn(rects, maxZoom = this.reach(rects[0]), edge = 0) {
      const st = $('#stage'), pad = edge ? edge / this.zoomFor(rects, maxZoom, edge) : 70;
      const x0 = Math.min(...rects.map(r => r.x)) - pad;
      const y0 = Math.min(...rects.map(r => r.y)) - pad;
      const x1 = Math.max(...rects.map(r => r.x + (r.w || 40))) + pad;
      const y1 = Math.max(...rects.map(r => r.y + (r.h || 40))) + pad;
      const fit = Math.min(st.clientWidth / 1920, st.clientHeight / 1080);
      const z = edge ? edge / pad : Math.min(maxZoom, st.clientWidth / (x1 - x0), st.clientHeight / (y1 - y0));
      this.zoom = Math.max(z, fit);
      this.panX = st.clientWidth / 2 - ((x0 + x1) / 2) * this.zoom;
      this.panY = st.clientHeight / 2 - ((y0 + y1) / 2) * this.zoom;
      this.clamp();
      this.dodge({ x: x0 + pad, y: y0 + pad, w: x1 - x0 - 2 * pad, h: y1 - y0 - 2 * pad });
      this.apply(true);
    },
    /* how far in that would be, clear of the buttons along the foot of an upright phone */
    zoomFor(rects, maxZoom, edge) {
      const st = $('#stage'), side = (at, size, room) => (room - 2 * edge) / (Math.max(...rects.map(r => r[at] + r[size])) - Math.min(...rects.map(r => r[at])));
      const foot = st.clientHeight > st.clientWidth ? st.clientHeight - Math.min(...this.buttons().map(b => this.screen(b).y).filter(y => y > st.clientHeight / 2), st.clientHeight) : 0;
      return Math.min(maxZoom, side('x', 'w', st.clientWidth), side('y', 'h', st.clientHeight - foot));
    },
    /* These in what the open levers leave of the photo, over them or beside them: { zoom, panX, panY } where they are
       biggest, and of two alike the one with less of the page showing. The photo may end where the levers begin. */
    clearOf(rects, maxZoom, edge) {
      const st = $('#stage'), W = st.clientWidth, H = st.clientHeight, s = st.getBoundingClientRect(), t = this.tray.getBoundingClientRect();
      const over = t.width && t.top < s.bottom && t.bottom > s.top && t.left < s.right, side = t.right - s.left, top = t.top - s.top;
      const lo = at => Math.min(...rects.map(r => r[at])), hi = (at, size) => Math.max(...rects.map(r => r[at] + r[size]));
      const x0 = lo('x'), x1 = hi('x', 'w'), y0 = lo('y'), y1 = hi('y', 'h');
      const rooms = (over ? [[0, top], [side, H]] : [[0, H]]).filter(([x, h]) => W - x > 90 && h > 90);
      return (rooms.length ? rooms : [[0, H]]).map(([x, h]) => {
        const w = W - x, zoom = Math.min(maxZoom, (w - 2 * edge) / (x1 - x0), (h - 2 * edge) / (y1 - y0));
        const panX = Math.max(W - 1920 * zoom, Math.min(x, x + w / 2 - (x0 + x1) / 2 * zoom)), panY = Math.max(h - 1080 * zoom, Math.min(0, h / 2 - (y0 + y1) / 2 * zoom));
        return { zoom, panX, panY, bare: Math.max(0, panX) * top + Math.max(0, H - panY - 1080 * zoom) * Math.max(0, W - side) };
      }).reduce((a, b) => b.zoom > a.zoom * 1.02 || b.zoom > a.zoom * .98 && b.bare < a.bare ? b : a);
    },
    frameClear(rects, maxZoom, edge) {
      const { zoom, panX, panY } = this.clearOf(rects, maxZoom, edge);
      Object.assign(this, { zoom, panX, panY, lifted: true });
      this.apply(true);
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
      ac.gauges.forEach(g => { if (!g.deco) out.gauges[g.id] = { x:g.x, y:g.y, w:g.w, h:g.h }; });
      const txt = JSON.stringify(out, null, 1);
      navigator.clipboard?.writeText(txt).then(
        () => toast('Layout copied to clipboard.', 'good'),
        () => { console.log(txt); toast('Clipboard blocked — layout printed to the console.', 'bad'); });
    },

    /* ---------------- per-frame ---------------- */
    render(cueTarget) {
      const S = sim.S;

      (this.levers || []).forEach(({ c, handle }) => put(handle._value, legend(c, S.sw[c.id])));
      /* Sixty times a second, so nothing here writes to the page unless it has changed. */
      const brief = n => this.labels && n !== this.over && n !== this.cue && n !== this.good && n !== this.focused;
      this.hot.forEach(({ c, n, v: tag, name, short, lamp }) => {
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
          if (lamp) lamp.classList.toggle('on', on);
          n.classList.toggle('lit', on);
          const says = name + (on ? ': lit' : '');
          if (n._says !== says) n.setAttribute('aria-label', n._says = says);
          put(tag, brief(n) ? short : says);
          return;
        }
        if (this.did === c.id && c.pb) return;     // what it was pressed for, though the page it was on has gone
        const idx = c.states.indexOf(S.sw[c.id]);
        const idle = !!c.live && !c.live(S);
        n.classList.toggle('ro', idle);                            // nothing to press it for just now
        n.classList.toggle('idle', idle);
        const pos = c.says ? c.says(S) : legend(c, S.sw[c.id]);
        const says = pos === '\u2014' ? name : name + ': ' + pos;    // a button at rest has no position to give
        if (n._says !== says) n.setAttribute('aria-label', n._says = says);
        put(tag, !brief(n) ? says : c.pb ? pos : short);

        n.classList.toggle('ok', idx > 0);
        if (c.watch) {
          const on = typeof c.watch === 'function' ? c.watch(S) : !!S.caution[c.watch];
          n.classList.toggle('sel', on && !(this.art && this.art.lights(c.id)));
        }
      });

      /* cue ring on whatever the current step wants */
      let cue = null;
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
        cue = this.nodes[cueTarget] || this.gnodes[cueTarget] || this.nodes['tray:' + cueTarget] || null;
      }
      /* The position a lever has to go to is lit. A row of buttons has no handle
         to ring, so there the ring goes on the button itself. */
      const to = cue && this.want && !this.want.stays ? this.want.to : undefined;
      (this.levers || []).forEach(l => {
        const mine = !!cue && cue === l.handle && l.c.id === cueTarget;      // two can be on one hat
        const go = mine && to !== undefined ? l.c.states.indexOf(to) : -1;
        if (l.go !== go) { l.go = go; l.spots.forEach((d, i) => d.classList.toggle('want', i === go)); }
        if (mine && this.tabFor !== cueTarget) { this.tabFor = cueTarget; this.showTab(l.handle); }      // once: another may be looked at
        if (mine && l.hat) cue = this.grips.cue(l, go);
        else if (mine && l.kind === 'modes') cue = l.spots[go] || l.handle.parentNode;
      });
      this.grips.leave(cueTarget); if (this.tabFor !== cueTarget) this.tabFor = null;
      /* In a column of buttons it goes round the one to press. */
      const col = cue && to !== undefined && this.hot.find(h => h.n === cue && h.c.stack);
      if (this.cell && this.cell.parentNode !== (col && col.n)) { this.cell.parentNode.classList.remove('one'); this.cell.remove(); this.cell = null; }
      if (col) {
        if (!this.cell) { col.n.appendChild(this.cell = el('i', 'cell1')); col.n.classList.add('one'); }
        const top = `top:${col.c.states.indexOf(to) / col.c.states.length * 100}%;height:${100 / col.c.states.length}%`;
        if (this.cell._at !== top) this.cell.style.cssText = this.cell._at = top;
      }
      if (cue !== this.cue) {
        if (this.cue) this.cue.classList.remove('cue');
        if (cue) cue.classList.add('cue');
        this.cue = cue;
        // Tab goes to the switch the step wants, unless you are already among them
        if (cue && cue._works && !(this.stop && this.stop === document.activeElement)) this.stopAt(cue);
      }

      /* in green: the one just put right, or the one that needs nothing */
      const lever = this.did && !this.nodes[this.did] && (this.levers || []).find(l => l.c.id === this.did);
      const good = !this.guided ? null : !this.did ? (this.fine ? cue : null) : this.nodes[this.did]
        || (lever && lever.kind === 'modes' ? lever.spots[lever.c.states.indexOf(S.sw[this.did])] : lever && lever.handle) || null;
      if (good !== this.good) {
        if (this.good) { this.good.classList.remove('did'); if (this.good !== cue) this.good.classList.remove('cue'); }
        this.good = good;
      }
      if (good) { good.classList.add('cue'); good.classList.add('did'); }

      if (this.labels !== this.labelled) {
        this.labelled = this.labels;
        this._named = null;
        this.hot.forEach(({ n, v }) => { v._put = null; v.classList.remove('put'); n.classList.remove('tight'); v.style.left = v.style.top = ''; });
      }
      if (this.labels) this.nameAll();

      /* On a machine that cannot keep up, the displays take turns: one big one a
         frame, starting after the last that had its turn. The needles all go, and so
         does what is outside: it moves as a whole, and you see every frame it misses.
         A screen that is quicker than 60 a second gets no more of them than 60. */
      const now = performance.now();
      if (now - this.drawnAt >= QUICKEST) this.renderInsts(S, now);
      if (this.opening || this.insts.length && $('#world').classList.contains('waiting')) this.settle();
      new Set([this.cue, this.good, this.over, this.told, this.focused]).forEach(n => this.tag(n));
      if (this.fresh && !--this.fresh) (this.sets || []).forEach(a => a.still(false));
    },
    renderInsts(S, now) {
      this.pace += (Math.min(100, now - this.drawnAt) - this.pace) * .1;
      this.drawnAt = now;
      const slow = this.pace > 21, n = this.insts.length, first = this.turn;
      const fine = this.ease(now, this.pace, this.moved);
      let spent = 0; this.moved = false;
      for (let k = 0; k < n; k++) {
        const i = (first + k) % n, it = this.insts[i], big = it.g.w * it.g.h > BIG;
        const did = it.render(S, it.g.live ? this.zoom * fine : this.zoom, this.seen, slow && big && !it.g.live && spent > 0);
        if (did && it.g.live) this.moved = true;
        else if (big && did) { spent += did; this.turn = i + 1; }
      }
    },
  };
  return V;
}
