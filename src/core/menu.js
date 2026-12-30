/* ============================================================
   CORE · MENU
   Three screens. The hangar shows the aircraft that are built;
   picking one moves to its procedures, grouped by phase in the order
   you would fly them; the third says what the site keeps. This file
   also adds the way onward to the card at the end of a procedure.

   All of it is generated from the registry and the aircraft
   modules, so adding a jet or a procedure needs no change here. A
   line for it in BRIEFS is welcome but nothing depends on one.
   ============================================================ */
import { $, el, finishCard, glue, media } from './dom.js';
import { mmss, statId, wholeRuns } from './stats.js';
import { countingOff, setCounting } from './presence.js';
import { webpOf } from './views.js';
import { EXTERIORS } from './exteriors.js';
import { DASH, TICK, dial, sections } from './dial.js';
import { FEEDBACK_URL, SIM_LINK } from './config.js';
import { BUILD, BUILT } from './build.js';

const VWA_1X = 'assets/brand/vwa-72.png';
const VWA_2X = 'assets/brand/vwa-144.png';

/* In flying order: the list, the landing pages and "what next" all follow it. */
export const PHASES = [
  { id:'startup',  label:'Start-up' },
  { id:'takeoff',  label:'Takeoff' },
  { id:'combat',   label:'Combat' },
  { id:'landing',  label:'Landing' },
  { id:'shutdown', label:'Shutdown' },
];

/* What you practise in each one, in a line. Taken from the steps themselves. */
export const BRIEFS = {
  'pilot-start':         'Ground power to both engines running, displays up, wings forward.',
  'pilot-start-carrier': 'The same start on the deck, set up for the catapult.',
  'rio-shore':           'Type in your position, align the INS, set datalink and defences.',
  'rio-carrier':         'Align from the ship over datalink, then the same set-up.',
  'aa-gun':              'Master arm, gun rate and selector, then pull the lead and fire.',
  'aa-sidewinder':       'Cool the seekers, acquire with SEAM, shoot when the growl turns to a high-pitched tone.',
  'aa-sparrow':          'Have Jester lock him, centre the steering T, hold it to impact.',
  'aa-phoenix-stt':      'Cooling and missile prep, one locked target, a held trigger.',
  'aa-phoenix-tws':      'Build the track-while-scan picture, sort it, launch at several.',
  'landing-shore':       'The break, gear, flaps and DLC, then on speed to the runway.',
  'landing-carrier':     'Three miles astern to the wire, or the bolter.',
  'shutdown-pilot':      'Clear the runway, sweep the wings, cut both engines.',
  'shutdown-rio':        'Radar, sensors, datalink and IFF off, seat safe.',
  'cold-start':          'Battery to taxi: APU, both engines, displays, INS and flight control checks.',
  'carrier-launch':      'Off the chocks, spread and lock the wings, onto the shuttle and away.',
  'combat':              'Arm it, pick a master mode, set radar, pod and countermeasures, then safe it.',
  'case1-landing':       'Radio, hook and landing checks, then the break, the ball call and the trap.',
  'shutdown':            'Secure the jet and turn the systems off in order, battery last.',
};

/* A jet built from a sheet brings its own line, `brief`: BRIEFS is about the first two. */
export const briefOf = (ac, p) => p.meta.brief || (ac.kit ? '' : BRIEFS[p.meta.id]) || '';

/* A phase nobody has listed above still gets a heading of its own, under its
   own name, so a procedure can never be built and then not be reachable. */
const phasesOf = procedures => {
  const known = PHASES.map(p => p.id);
  const extra = [...new Set(procedures.map(p => p.meta.phase))].filter(id => !known.includes(id));
  return PHASES.concat(extra.map(id => ({ id, label: id || 'Other' })));
};
/* and one phase may be more than one list: `group` on a procedure is the heading it stands under, after those that have none */
export const partsOf = procedures => phasesOf(procedures).flatMap(ph => [{ ...ph, group: '' },
  ...[...new Set(procedures.filter(p => p.meta.phase === ph.id && p.meta.group).map(p => p.meta.group))].map(g => ({ id: ph.id, label: g, group: g }))]);
export const inOrder = procedures =>
  partsOf(procedures).flatMap(ph => procedures.filter(p => p.meta.phase === ph.id && (p.meta.group || '') === ph.group));

const SEATS = { pilot:'Pilot', rio:'RIO', wso:'WSO' };
const seatsOf = ac => Object.keys(SEATS).filter(s => ac.procedures.some(p => p.meta.crew === s));

/* A tandem canopy from the side, nose to the left, two heads under it and yours
   filled in. Drawn as well as written, so a glance down the list finds it. */
const seatIcon = crew =>
  '<svg class="tandem" viewBox="0 0 36 15" width="36" height="15" aria-hidden="true" ' +
  'fill="none" stroke="currentColor" stroke-width="1.2">' +
  '<path d="M1 14.4 9 9.6h26M9 9.6C12 3.4 16 .8 22 .8S32 4 35 9.6" opacity=".6"/>' +
  [['pilot', 16.5], [crew === 'wso' ? 'wso' : 'rio', 26]].map(([id, x]) =>
    `<circle cx="${x}" cy="6" r="2.9"${id === crew ? ' fill="currentColor"' : ''}/>`).join('') + '</svg>';

/* The jet from outside, for the place it is shown in: `as` is the picture that stands
   there (see exteriors.js), and `wide` a media query for the whole one instead. A jet
   without any is shown by its own first cockpit photo. Markup rather than elements, and
   lazy, so nothing is fetched for a screen that is not open. */
const DESK = '(min-width:900px) and (min-height:600px) and (hover:hover)';
export const photo = (ac, { as = 'near', wide = '', first = false } = {}) => {
  const x = EXTERIORS[ac.id], base = x ? x[as] || x.near : ac.views[0].src;
  const from = (src, on) => {
    const webp = webpOf(src), q = on ? ` media="${on}"` : '';
    return (webp ? `<source type="image/webp"${q} srcset="${webp}">` : '') +
      (on ? `<source${q} srcset="${src}">` : '');
  };
  return `<span class="acphoto ${ac.id}${x ? '' : ' panel'}" data-jet="${ac.id}"><picture>` +
    (x && wide ? from(x.sky, wide) : '') + from(base) +
    `<img alt="" loading="${first ? 'eager' : 'lazy'}"${first ? ' fetchpriority="high"' : ''} decoding="async" src="${base}"></picture></span>`;
};

/* "F-14B Tomcat" is a number and a name, and the name is what is set large. Its longest
   word says how large that can be, and its first letter how far in from the margin the
   drawing of it starts, for these are large enough to see it: .desig and .nick in menu.css. */
const inset = s => (/^[ATVWXY4]/i.test(s) ? 0 : /^[JSZ1-9]/i.test(s) ? .063 : .094);
export const nameOf = ac => {
  const m = /^(\S*\d\S*(?: II)?) (.+)$/.exec(ac.name), nick = m ? m[2] : ac.name;
  const one = / [IVX]+$/.test(nick);                      // Phantom II stays on one line
  const len = one ? nick.length : Math.max(...nick.split(' ').map(w => w.length));
  return (m ? `<span class="desig" style="--in:${inset(m[1])}">${m[1]}</span> ` : '') +
    `<span class="nick${one ? ' one' : / /.test(nick) ? ' two' : ''}" style="--len:${len};--all:${nick.length};--in:${inset(nick)}">${nick}</span>`;
};

/* 'F-14B' is not broken at its hyphen at the end of a line */
const whole = s => s.replace(/[A-Z][\w/]*-\d+\w*|\d+-\d+/g, '<span class="nb">$&</span>');

const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

/* Everything the menu covers. While it is up these are inert, so the Tab key
   does not walk through a cockpit you cannot see. */
const BEHIND = ['#top', '#main', '#stepbar', '#strip'];

/* A sandboxed frame or a file:// page refuses history. The menu works without. */
const here = () => new URLSearchParams(location.search);
const past = (how, state, query) => {
  try { history[how + 'State'](state, '', query || location.pathname); return true; }
  catch (e) { return false; }
};
const cameFromHangar = () => {
  try { return !!(history.state && history.state.hangar); } catch (e) { return false; }
};

export function createMenu(catalogue, onPick, stats, presence) {
  const built = catalogue.filter(c => c.module);

  /* Has it been flown to the end with nothing skipped, and is the last go still
     unfinished? */
  const filed = new Map(built.flatMap(c => c.module.procedures.map(p => [p, statId(c.module.id, p.meta.id)])));
  const rec = p => (stats && stats.of(filed.get(p))) || null;
  const finished = p => !!(rec(p) && wholeRuns(rec(p)));
  const leftOpen = p => { const r = rec(p); return !!r && (r.open === undefined ? !r.completed : r.open); };
  const latest = list => {
    const id = stats && stats.latest(list.map(p => filed.get(p)));
    return id ? list.find(p => filed.get(p) === id) : null;
  };

  /* The shore and carrier versions of one job. Having done one, the next thing
     to learn is the next phase; the other version can wait. */
  const twins = (a, b) => a.meta.phase === b.meta.phase &&
    !!a.meta.variant && !!b.meta.variant && a.meta.variant !== b.meta.variant;

  /* What to fly after this one: the next in flying order, from the same seat,
     that has not been finished yet. Null once there is nothing left. */
  const after = (list, p) => {
    const i = list.indexOf(p);
    const rest = list.slice(i + 1).concat(list.slice(0, i)).filter(x => !finished(x));
    const seat = rest.filter(x => x.meta.crew === p.meta.crew);
    return seat.find(x => !twins(x, p)) || seat[0] || rest[0] || null;
  };

  /* The one thing to do next on this aircraft, and why. */
  const suggest = list => {
    const last = latest(list);
    if (!last) return { p: list[0], head:'Start here', why:'' };
    if (leftOpen(last))
      return { p: last, head:'Start again', why:'You left this one unfinished. It starts from step 1.' };
    if (rec(last).skips)
      return { p: last, head:'Try again', why:`Last time ${count(rec(last).skips, 'step')} ${rec(last).skips === 1 ? 'was' : 'were'} skipped.` };
    const next = after(list, last);
    return next
      ? { p: next, head:'Next', why:`You last flew ${last.meta.name}.` }
      : { p: last, head:'Fly it again', why:'Every procedure here is finished.' };
  };

  const M = {
    screen: 'hangar',
    lit: null,              // the jet whose picture fills the hangar
    entry: catalogue.find(c => c.module) || catalogue[0],
    seat: '',               // which seat the list is cut down to, '' for both
    isOpen: false,
    running: false,         // a procedure is under way, so there is something to go back to

    mount() {
      const box = el('div');
      box.id = 'menu';
      box.setAttribute('role', 'region');            // a landmark: it sits outside <main>
      box.setAttribute('aria-label', 'Aircraft and procedures');
      box.setAttribute('tabindex', '-1');            // so the arrow keys have something to scroll
      box.innerHTML = '<div class="menuinner" data-menu="inner"></div>';
      document.body.appendChild(box);
      this.box = box;
      this.inner = box.querySelector('[data-menu="inner"]');
      /* index.html carries a static description of the site for anything that
         reads the page without running it (tools/build-pages.mjs writes it).
         Take it in, so the hangar shows people the same words. */
      this.about = $('#about');
      if (this.about) this.about.remove();
      this.mountDone();
      window.addEventListener('popstate', () => this.arrive());
      if (here().get('page') === 'privacy') this.screen = 'privacy';     // reloaded there
      this.draw();
    },

    open(screen) {
      if (screen) this.screen = screen;
      this.isOpen = true;
      this.box.classList.add('open');
      BEHIND.forEach(s => { $(s).inert = true; });
      this.draw();
      this.box.scrollTop = 0;
      this.box.focus({ preventScroll: true });
      this.box.classList.add('enter');          // it comes up once, and not again when a seat is chosen
      clearTimeout(this.entering);
      this.entering = setTimeout(() => this.box.classList.remove('enter'), 1100);
    },
    close() {
      this.isOpen = false;
      this.box.classList.remove('open');
      BEHIND.forEach(s => { $(s).inert = false; });
      /* Browsing may have moved the address off this cockpit. Put it back, or a
         reload would land somewhere else. */
      const run = this.running && this.current();
      if (run && !here().get('proc'))
        past('push', null, '?' + new URLSearchParams({ aircraft: run.entry.module.id, proc: run.p.meta.id }));
    },

    /* The visitor count has landed. Fill in that one line: redrawing would throw
       away the scroll position and whatever has the keyboard focus. */
    render() {
      if (this.visitors) this.paintVisitors();
    },

    draw() {
      this.inner.innerHTML = '';
      this.visitors = null;
      this.box.dataset.jet = '';
      const screens = { procs:'renderProcs', privacy:'renderPrivacy' };
      const name = screens[this.screen] || 'renderHangar';
      this.inner.className = 'menuinner at-' + (screens[this.screen] ? this.screen : 'hangar');
      this[name]();
    },

    /* the bar for a run that is waiting, at the top of whichever screen */
    waiting(into = this.inner) {
      const run = this.running && this.current();
      if (run) this.pausedBar(run, into);
    },

    /* ---------------- getting about ----------------
       Moving forward leaves an entry behind, so the browser's Back button (the
       one a phone user reaches for) steps back a screen and does not leave. */
    step(where) {
      past('push', { hangar: true }, '?' + new URLSearchParams(where));
    },
    toHangar() {
      if (!this.running && cameFromHangar()) { history.back(); return; }   // arrive() draws it
      if (!this.running) past('replace', null, '');
      this.open('hangar');
    },
    arrive() {
      const q = here();
      const c = built.find(x => x.module.id === q.get('aircraft'));
      const p = c && c.module.procedures.find(x => x.meta.id === q.get('proc'));
      if (p && !this.running) { location.reload(); return; }          // another jet's cockpit: start it
      if (p && this.current()?.p === p) { this.close(); return; }
      /* Back past the start of this run, to one that was dropped for it. This one is
         not thrown away for that: show the list, with the way back to it on top. */
      if (p) past('replace', null, '?' + new URLSearchParams({ aircraft: c.module.id }));
      if (c) this.entry = c;
      this.open(c ? 'procs' : q.get('page') === 'privacy' ? 'privacy' : 'hangar');
    },

    /* `from` is the row that was pressed, for the question to go under. */
    pick(entry, p, from) {
      const run = this.running && this.current();
      // the one already under way is gone back to, not started over
      if (run && run.p === p && run.done < run.total) { this.close(); return; }
      if (run && from && run.done > 1 && run.done < run.total) { this.askLeave(run, entry, p, from); return; }
      this.go(entry, p);
    },

    /* Starting another one drops the run that is waiting. Say so first. */
    askLeave(run, entry, p, from) {
      if (this.leaving) this.leaving.remove();
      const box = this.leaving = el('div', 'leave');
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'Leave the run in progress?');
      box.innerHTML = `<p>Leave ${run.p.meta.name} at step ${run.done + 1} of ${run.total}? It would start over next time.</p>`;
      const keep = el('button', 'btn go', { textContent: 'Back to the cockpit' });
      const go = el('button', 'btn', { textContent: 'Start ' + p.meta.name });
      keep.onclick = () => this.close();
      go.onclick = () => this.go(entry, p);
      box.appendChild(keep);
      box.appendChild(go);
      from.parentNode.insertBefore(box, from.nextSibling);
      box.scrollIntoView({ block: 'nearest' });
      keep.focus({ preventScroll: true });
    },

    go(entry, p) {
      if (!here().get('aircraft'))        // straight from the hangar: leave it to come back to
        this.step({ aircraft: entry.module.id });
      this.isOpen = false;                // whatever starts next sets the address itself
      this.box.classList.remove('open');
      BEHIND.forEach(s => { $(s).inert = false; });
      onPick(entry.module, p);
    },

    /* The procedure under way in the cockpit behind this menu, and how far it
       has got. The checklist itself is the record of that, so read it there. */
    current() {
      const { key, ac } = ($('#board') || {}).dataset || {};
      const entry = built.find(c => c.module.id === ac);         // several jets have a 'cold-start'
      const p = entry && entry.module.procedures.find(x => x.meta.id === key);
      if (!p) return null;
      return { entry, p,
               marks: Array.from(document.querySelectorAll('#board .step'), n =>
                 n.classList.contains('skipped') ? 'miss' : n.classList.contains('done') ? 'lit' : n.classList.contains('now') ? 'now' : ''),
               total: document.querySelectorAll('#board .step').length,
               done: document.querySelectorAll('#board .step.done').length,
               skipped: document.querySelectorAll('#board .step.skipped').length };
    },

    pausedBar({ p, entry, done, total, skipped }, into) {
      const over = total > 0 && done === total;      // nothing to go back for, so no amber
      const bar = el('div', !over ? 'paused' : skipped ? 'paused over part' : 'paused over');
      bar.innerHTML = `<p><b>${p.meta.name}</b><span>${entry.module.name}` +
        (over ? (skipped ? `, ended with ${skipped} skipped` : ', finished') : total ? `, paused at step ${done + 1} of ${total}` : ', paused') + '</span></p>';
      const resume = el('button', 'menuback resume');
      resume.textContent = 'Back to the cockpit';
      resume.onclick = () => this.close();
      bar.appendChild(resume);
      into.appendChild(bar);
    },

    /* The single amber button on a screen: what to do next. */
    nextUp(entry, s, onHangar) {
      const b = el('button', 'nextup');
      b.innerHTML = `<span class="do">${s.head}</span>` +
        `<strong>${onHangar ? entry.module.name + ', ' : ''}${glue(s.p.meta.name)}</strong>` +
        (s.why ? `<span class="why">${s.why}</span>` : '');
      b.onclick = () => this.pick(entry, s.p);
      return b;
    },

    /* ---------------- screen 1: the hangar ---------------- */
    renderHangar() {
      const sum = stats ? stats.summary() : null;
      /* the first screen: the pictures, with the words and the way in over them */
      const line = el('div', 'flightline'), over = el('div', 'over');
      this.waiting(over);
      const head = el('div', 'menuhead');
      head.classList.add('withmark');
      head.innerHTML =
        '<div class="headtext">' +
          '<p class="site"><b>Sortie<i>Prep</i></b> DCS cockpit trainer</p>' +
          '<h1>Choose your aircraft</h1>' +
          '<p class="lede">Every switch works and every dial moves. The checklist ticks itself ' +
          'off, and Show me points to the next control.</p>' +
        '</div>' +
        // the squadron the procedures were reviewed by
        '<a class="marklink" href="https://www.virtualweaponsacademy.org/" ' +
          'target="_blank" rel="noopener noreferrer">' +
          // drawn at 72 CSS px: the 72 px file for 1x screens, 144 px for 2x
          '<img class="mark" alt="Virtual Weapons Academy" title="Virtual Weapons Academy — a good squadron to learn DCS with"' +
          ' width="72" height="68" src=' + JSON.stringify(VWA_1X) +
          ' srcset=' + JSON.stringify(VWA_1X + ' 1x, ' + VWA_2X + ' 2x') + '></a>';
      over.appendChild(head);
      line.appendChild(over);

      // someone who has been here before gets back to work in one tap
      const last = !this.running && latest(built.flatMap(c => c.module.procedures));
      if (last) {
        const c = built.find(x => x.module.procedures.includes(last));
        over.appendChild(this.nextUp(c, suggest(inOrder(c.module.procedures)), true));
        if (!this.lit) this.lit = c.module.id;               // and finds that jet on the screen
      }

      const jets = el('div', 'jets');
      this.cards = built.map((c, i) => this.jetCard(c, i));      // always in the same places
      this.cards.forEach(c => jets.appendChild(c.b));
      line.appendChild(jets);
      line.appendChild(this.onward(jets));
      this.inner.appendChild(line);
      const lit = this.cards.find(c => c.id === this.lit) || this.cards[0];
      this.show(lit);
      if (lit !== this.cards[0] && media(DESK)) lit.b.scrollIntoView({ block: 'nearest', inline: 'nearest' });

      this.notBuilt();

      if (sum && sum.runs) {
        const bar = el('div', 'yourstats');
        bar.innerHTML = '<p>Your record on this device: ' +
          `${count(sum.runs, 'run')}, ${sum.completed} finished, ${sum.clean} clean.</p>`;
        const wipe = el('button', 'wipe');
        wipe.textContent = 'Clear';
        wipe.setAttribute('aria-label', 'Clear your record');
        wipe.onclick = () => { if (confirm('Clear your saved times and progress?')) { stats.clear(); this.draw(); } };
        bar.appendChild(wipe);
        this.inner.appendChild(bar);
      } else if (stats && !stats.available) {
        const warn = el('div', 'yourstats');
        warn.innerHTML = '<p>This browser is blocking local storage, so times will not be kept.</p>';
        this.inner.appendChild(warn);
      }

      this.footer();
    },

    /* One jet at a time: the one you point at, or reach with the Tab key, has the whole
       screen, and the rest stand in a row under it. The picture waits until it has been
       fetched, so there is never a hole. Without a pointer each jet has a picture of its
       own down the page, and menu.css does not look at any of this. */
    show(card) {
      this.lit = card.id;
      card.b.classList.add('near');
      this.cards.forEach(c => c.b.classList.toggle('on', c === card));
      const img = card.b.querySelector('img');
      const up = () => {
        if (this.lit !== card.id || !this.cards.includes(card)) return;
        this.cards.forEach(c => c.b.classList.toggle('lit', c === card));
        this.box.dataset.jet = card.id;
        this.fetchRest();
      };
      if (img && img.decode && !(img.complete && img.naturalWidth)) {
        img.loading = 'eager';
        img.decode().then(up, up);
      } else up();
    },

    /* With a pointer the pictures lie over each other and one is seen, so nothing holds a
       lazy one back. menu.css has them away until they are `near`: one after the other once
       the first is up, and no further than the row can be seen. */
    fetchRest() {
      if (this.fetching || !media(DESK)) return;
      const card = this.cards.find(c => !c.b.classList.contains('near') && c.b.isConnected &&
        c.b.getBoundingClientRect().left < innerWidth);
      const img = card && card.b.querySelector('img');
      if (!img) return;
      const done = () => { this.fetching = false; this.fetchRest(); };
      this.fetching = true;
      card.b.classList.add('near');
      img.loading = 'eager';
      img.decode().then(done, done);
    },

    /* With a pointer the jets are in a row, and when there are more than fit it moves along
       under these two. menu.css has them away everywhere else. */
    onward(jets) {
      const box = el('div', 'onward');
      const [back, on] = [[-1, 'Earlier aircraft'], [1, 'More aircraft']].map(([way, label]) => {
        const b = el('button', way < 0 ? 'back' : 'on');
        b.setAttribute('aria-label', label);
        b.title = label;
        b.onclick = () => jets.scrollBy({ left: way * jets.clientWidth * .8,
          behavior: media('(prefers-reduced-motion:reduce)') ? 'auto' : 'smooth' });
        box.appendChild(b);
        return b;
      });
      const paint = () => {
        const room = jets.scrollWidth - jets.clientWidth;
        box.classList.toggle('none', room < 2);
        back.disabled = jets.scrollLeft < 2;
        on.disabled = jets.scrollLeft > room - 2;
      };
      jets.addEventListener('scroll', paint, { passive: true });
      if (this.rowSize) this.rowSize.disconnect();
      if (typeof ResizeObserver === 'function') (this.rowSize = new ResizeObserver(paint)).observe(jets);
      return box;
    },

    jetCard(c, i) {
      const ac = c.module, all = ac.procedures, done = all.filter(finished).length;
      const b = el('button', 'planecard');
      const first = media(DESK) ? ac.id === (this.lit || built[0].module.id) : !i;      // seen as soon as the page is
      b.dataset.jet = ac.id;
      const seats = seatsOf(ac);
      b.innerHTML = photo(ac, i ? { as: 'band', wide: DESK, first } : { as: 'tall', wide: '(min-width:641px)', first }) +
        `<span class="big" aria-hidden="true">${nameOf(ac)}</span>` +
        `<span class="plate"><b>${nameOf(ac)}</b><span class="maker">${c.maker}</span>` +
        `<span class="tag">${count(all.length, 'procedure')}, ` +
          `${seats.length > 1 ? `pilot and ${SEATS[seats.find(s => s !== 'pilot')]} seats` : 'single seat'}</span>` +
        (all.some(rec)       // one mark to a procedure, green when it has been finished
          ? `<span class="tally"><span class="tallydial" aria-hidden="true">` +
            dial([all.length], i => (finished(inOrder(all)[i]) ? 'lit' : ''), done === all.length ? TICK : '') +
            `</span><span class="tallyn">${done} of ${all.length} finished</span></span>` : '') + '</span>';
      b.onclick = () => {
        this.entry = c;
        this.seat = '';
        this.lit = ac.id;
        this.step({ aircraft: ac.id });
        this.open('procs');
      };
      const card = { id: ac.id, b };
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') this.show(card); });
      b.addEventListener('focus', () => this.show(card));
      return card;
    },

    /* The rest of the catalogue: one line, opened by whoever wants to know. */
    notBuilt() {
      const waiting = catalogue.filter(c => !c.module);
      if (!waiting.length) return;
      const box = el('details', 'fold');
      box.innerHTML = `<summary>${waiting.length} more aircraft are not built yet</summary>`;
      const cats = [...new Set(waiting.map(c => c.cat))];
      cats.forEach(cat => {
        const line = el('p', 'later');
        line.innerHTML = `<b>${cat}</b> ` +
          waiting.filter(c => c.cat === cat).map(c => c.name).join(', ');
        box.appendChild(line);
      });
      this.inner.appendChild(box);
    },

    paintVisitors() {
      /* Absent until the first reply lands, and simply never shown if there is
         no counter behind the site. */
      const p = presence && presence.counts;
      const has = !!p && typeof p.total === 'number' && p.total > 0;
      this.visitors.textContent = !has ? '' :
        [count(p.total, 'visitor').replace(/^\d+/, n => (+n).toLocaleString()),
         typeof p.month === 'number' ? p.month.toLocaleString() + ' this month' : '',
         typeof p.online === 'number' && p.online > 0 ? p.online.toLocaleString() + ' here now' : '']
          .filter(Boolean).join(', ');
    },

    footer() {
      const foot = el('div', 'menufoot');
      if (this.about) {
        const box = el('details', 'fold');
        box.innerHTML = '<summary>About SortiePrep</summary>';
        box.appendChild(this.about);
        foot.appendChild(box);
      }
      const note = el('p', 'unofficial');
      note.innerHTML =
        'An unofficial, non-commercial fan project. Not affiliated with or ' +
        'endorsed by <b>Eagle Dynamics</b>, <b>Heatblur Simulations</b> or any ' +
        'other developer. The cockpit pictures show their artwork and ' +
        'are used here to teach switch positions. Those of the other jets, and the jets in the air, are screenshots from <a href="https://chucksguides.com" target="_blank" rel="noopener noreferrer">Chuck\'s Guides</a>.';
      foot.appendChild(note);

      /* Where the squadron actually stands: they reviewed it, they did not
         build it, and none of this is theirs to answer for. */
      const vwa = el('p', 'unofficial');
      vwa.innerHTML =
        'The insignia above belongs to the <a href="https://www.virtualweaponsacademy.org/" ' +
        'target="_blank" rel="noopener noreferrer">Virtual Weapons Academy</a>. ' +
        'I fly with them and their aircrew corrected a great deal of what is here, ' +
        'but I am not affiliated with the squadron and this site is not theirs. ' +
        'If you want to learn DCS World properly, their Discord is well worth joining.';
      foot.appendChild(vwa);

      const links = el('div', 'footlinks');
      const pl = el('button', 'privlink');
      pl.textContent = 'What this site keeps';
      pl.onclick = () => { this.step({ page: 'privacy' }); this.open('privacy'); };
      links.appendChild(pl);

      if (FEEDBACK_URL) {
        const fb = el('a', 'privlink');
        fb.href = FEEDBACK_URL;
        fb.target = '_blank';
        fb.rel = 'noopener noreferrer';
        fb.textContent = 'Found something wrong?';
        links.appendChild(fb);
      }
      foot.appendChild(links);

      const small = el('div', 'smallprint');
      this.visitors = el('span', 'visitors');
      this.paintVisitors();
      small.appendChild(this.visitors);
      /* A build stamp, so a report can name which deploy it came from. */
      const stamp = el('span', 'buildstamp');
      stamp.textContent = 'build ' + BUILD + ' \u00b7 ' + BUILT;
      stamp.title = 'Quote this if you report a problem';
      small.appendChild(stamp);
      foot.appendChild(small);

      this.inner.appendChild(foot);
    },

    backButton(label) {
      const back = el('button', 'menuback');
      back.innerHTML = '<i aria-hidden="true"></i>' + label;
      back.onclick = () => this.toHangar();
      this.inner.appendChild(back);
    },

    /* ---------------- screen 2: procedures ---------------- */
    renderProcs() {
      const entry = this.entry, ac = entry.module;
      const seats = seatsOf(ac);
      const twoSeats = seats.length > 1;
      if (!seats.includes(this.seat)) this.seat = '';
      const list = inOrder(ac.procedures).filter(p => !this.seat || p.meta.crew === this.seat);
      const run = this.running && this.current();
      const next = run && run.done < run.total ? null : suggest(list);

      this.box.dataset.jet = this.lit = ac.id;
      this.waiting();
      this.backButton('All aircraft');

      const brief = el('div', 'brief');
      const done = ac.procedures.filter(finished).length;
      /* beside the list it is tall, and the close picture fits; over it, wide, the whole one does */
      brief.innerHTML = photo(ac, { wide: '(min-width:641px) and (max-width:1080px), (min-width:641px) and (max-height:560px)', first: true }) +
        `<div class="menuhead"><h1>${nameOf(ac)}</h1>` +
        `<p class="lede">${entry.maker} module. Procedures follow ${whole(ac.source)}.</p>` +
        (ac.pictures ? `<p class="lede">Cockpit pictures: ${ac.pictures}.</p>` : '') +
        (ac.procedures.some(rec) ? `<p class="lede">${done} of ${ac.procedures.length} finished.</p>` : '') +
        '</div>';
      if (next) brief.appendChild(this.nextUp(entry, next));

      if (twoSeats) {
        const pickSeat = el('div', 'seats');
        pickSeat.setAttribute('role', 'group');
        pickSeat.setAttribute('aria-label', 'Show procedures for');
        [['', 'Both seats'], ...seats.map(s => [s, SEATS[s]])].forEach(([id, label]) => {
          const b = el('button', 'seatbtn');
          b.innerHTML = (id ? seatIcon(id) : '') + `<span>${label}</span>`;
          b.setAttribute('aria-pressed', String(this.seat === id));
          b.onclick = () => {
            const at = this.box.scrollTop;
            this.seat = id;
            this.draw();
            this.box.scrollTop = at;
            const again = this.inner.querySelector('.seatbtn[aria-pressed="true"]');
            if (again) again.focus({ preventScroll: true });
          };
          pickSeat.appendChild(b);
        });
        brief.appendChild(pickSeat);
      }
      this.inner.appendChild(brief);

      const board = el('div', 'syllabus' + (twoSeats ? '' : ' solo'));
      const missing = [], notes = [];
      if (list.some(finished))
        notes.push('A clean run has no skipped steps and no faults; only those set a best time. Times are aircraft time.');
      partsOf(ac.procedures).forEach(ph => {
        const some = list.filter(p => p.meta.phase === ph.id && (p.meta.group || '') === ph.group);
        if (!some.length) {
          if (ph.group) return;
          if (!ac.procedures.some(p => p.meta.phase === ph.id)) missing.push(ph.label);
          return;
        }
        const sec = el('div', 'phase');
        const h = el('h2', 'phasehead');
        h.textContent = ph.label;
        sec.appendChild(h);

        some.forEach(p => {
          sec.appendChild(this.procRow(entry, p, twoSeats, run, next));

          /* The interactive trainer sits directly under the checklist it
             partners: that one tells you the steps, this one makes you fly
             them. Same row, different kind of thing, so it has a badge and an
             arrow where the others have a dial, and nothing that would look
             like a step count or a record it does not have. */
          if (SIM_LINK && SIM_LINK.after === p.meta.id) {
            const link = el('a', 'proc proclink');
            link.href = SIM_LINK.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.setAttribute('aria-label',
              SIM_LINK.title.replace(/\s*\u00b7\s*/g, ' ') + ', opens in a new tab');
            link.innerHTML =
              `<span class="n" aria-hidden="true">\u2197</span>` +
              `<span class="what"><b>${SIM_LINK.title}</b></span>` +
              `<span class="crew trainer">${SIM_LINK.badge}</span>` +
              `<span class="stat">opens in a new tab</span>`;
            sec.appendChild(link);
          }
        });
        board.appendChild(sec);
      });

      if (missing.length) notes.push(`Not built yet for this aircraft: ${missing.join(', ').toLowerCase()}.`);
      if (notes.length) {
        const foot = el('p', 'listnote');
        foot.textContent = notes.join(' ');
        board.appendChild(foot);
      }
      this.inner.appendChild(board);
    },

    procRow(entry, p, twoSeats, run, next) {
      const r = rec(p);
      const on = !!run && run.p === p && run.done < run.total;
      const isNext = !!next && next.p === p;
      const clean = !!r && r.clean > 0;

      /* What there is to say about it, and nothing if it has never been run: the
         empty dial says that, without a column of "never run" down the page. */
      const why = r && [r.skips ? r.skips + ' skipped' : '', r.faults ? count(r.faults, 'fault') : '']
        .filter(Boolean).join(', ');
      const [top, sub] =
        on ? [`Step ${run.done + 1} of ${run.total}`, 'paused']
        : isNext && !r ? [next.head, '']
        : !r ? ['', '']
        : clean ? ['Best ' + mmss(r.best), r.clean + ' clean, last ' + mmss(r.last)]
        : r.completed && !finished(p) ? [why || 'Steps skipped', 'to the end in ' + mmss(r.last)]
        : r.completed ? ['Last ' + mmss(r.last), why || 'no clean run yet']
        : ['Not finished', count(r.runs, 'try', 'tries')];

      const box = clean ? 'clean' : finished(p) ? 'done' : r && r.completed ? 'part' : '';
      /* one mark to a step: the run in the cockpit as it stands, or else all or nothing */
      const face = on ? i => run.marks[i] : i => (finished(p) ? 'lit' : isNext && !box && !i ? 'now' : '');
      const row = el('button', 'proc' + (isNext ? ' next' : '') + (on ? ' on' : ''));
      row.innerHTML =
        `<span class="box ${box}">${dial(sections(p.steps), face, on ? '' : clean ? TICK : box === 'part' ? DASH : '')}</span>` +
        `<span class="what"><b>${p.meta.name}</b>` +
          (briefOf(entry.module, p) ? `<span class="teach">${briefOf(entry.module, p)}</span>` : '') + '</span>' +
        (twoSeats ? `<span class="crew ${p.meta.crew}">${seatIcon(p.meta.crew)}${SEATS[p.meta.crew]}</span>` : '') +
        `<span class="n">${count(p.steps.length, 'step')}</span>` +
        `<span class="stat${top ? '' : ' none'}">${top ? `<em>${top}</em>` : '<span class="sr">Not started</span>'}` +
          (sub ? `<small>${sub}</small>` : '') + '</span>';
      row.onclick = () => this.pick(entry, p, row);
      return row;
    },

    /* ---------------- screen 3: privacy ----------------
       What the site keeps, in plain words, with a switch for the one thing that
       is not strictly necessary. */
    renderPrivacy() {
      this.waiting();
      this.backButton('Back');

      const head = el('div', 'menuhead');
      head.innerHTML =
        '<h1>What this site keeps</h1>' +
        '<p class="lede">No cookies, no analytics, no third parties. ' +
        'What is stored is described below.</p>';
      this.inner.appendChild(head);

      const wrap = el('div', 'privacy');
      wrap.innerHTML =
        '<h2>The visitor count</h2>' +
        '<p>Your browser makes up a random string — no name, no address, ' +
        'nothing derived from you — and sends it every 45 seconds so the site ' +
        'can show how many people are here. The server keeps that string and a ' +
        'timestamp, nothing else. Rows older than a year are deleted.</p>' +
        '<p>This is the only thing that leaves your device, and the only part ' +
        'you might reasonably object to, so you can turn it off.</p>';

      const row = el('div', 'optout');
      const btn = el('button', 'btn');
      const paint = () => {
        const off = countingOff();
        btn.textContent = off ? 'Turn counting back on' : 'Do not count my visits';
        row.classList.toggle('off', off);
        row.querySelector('.state').textContent = off ? 'off' : 'on';
      };
      row.innerHTML = '<span>Visitor counting is <b class="state"></b></span>';
      btn.onclick = () => {
        setCounting(countingOff());
        paint();
        const chip = $('#presencechip');
        if (chip) chip.style.display = countingOff() ? 'none' : '';
      };
      row.appendChild(btn);
      paint();
      wrap.appendChild(row);

      const rest = el('div');
      rest.innerHTML =
        '<h2>Your times, kept on your device</h2>' +
        '<p>For each procedure: how many times you ran and finished it, your best ' +
        'and last times, and when you last used it, so the menu can offer it again. ' +
        'This is stored in your browser under <code>dcs-trainer-stats-v1</code> and ' +
        'is never sent anywhere. Clearing your browser data removes it, and so does ' +
        'the Clear button on the aircraft screen.</p>' +

        '<h2>Your settings, kept on your device</h2>' +
        '<p>Whether sound and crew voices are on, how loud, whether the line of ' +
        'engine readings is showing, and whether you ' +
        'have turned the visitor count off. These are never sent anywhere ' +
        'either.</p>' +

        '<h2>What is not here</h2>' +
        '<ul>' +
          '<li>no cookies at all</li>' +
          '<li>no Google Analytics or any other tracker</li>' +
          '<li>no third-party fonts, scripts or embeds</li>' +
          '<li>no IP addresses or request headers recorded</li>' +
          '<li>nothing sold, shared or used for advertising</li>' +
        '</ul>' +
        '<h2>Credit where it is due</h2>' +
        '<p>The cockpit pictures show the artwork of Eagle Dynamics, Heatblur and the other module makers, used ' +
        'to teach switch positions. Those of the other jets, and the jets in the air, are screenshots from <a href="https://chucksguides.com" target="_blank" rel="noopener noreferrer">Chuck\'s Guides</a>. The procedures follow Chuck\'s guide, corrected ' +
        'by aircrew from the Virtual Weapons Academy, who I fly with but do not ' +
        'speak for. This is an unofficial, non-commercial community tool with no ' +
        'affiliation to any of them.</p>' +
        '<p class="fine">The site is served by Cloudflare, which may set its own ' +
        'security cookie on requests as part of blocking bots. That is theirs, ' +
        'not something this site asks for or reads.</p>';
      wrap.appendChild(rest);
      this.inner.appendChild(wrap);
    },

    /* ---------------- the end of a procedure ----------------
       index.html has the card and checklist.js fills it in. Its own buttons only
       go round again or stay put, so add the two ways onward. */
    mountDone() {
      const card = $('#done .card'), row = $('#done .gaterow');
      if (!card || !row || !stats) return;
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-labelledby', 'doneTitle');
      card.setAttribute('tabindex', '-1');

      const next = el('button', 'btn nextbtn');
      const list = el('button', 'btn listbtn');
      list.textContent = 'All procedures';
      row.insertBefore(next, row.firstChild);
      row.appendChild(list);

      /* the jet you made ready, in the air */
      const jet = el('div', 'flown');
      card.insertBefore(jet, card.firstChild);

      let entry = null, p = null;
      stats.onFinish(id => {
        entry = built.find(c => c.module.procedures.some(x => filed.get(x) === id));
        jet.innerHTML = photo(entry.module, { first: true });
        card.dataset.jet = entry.module.id;
        const all = inOrder(entry.module.procedures);
        p = after(all, all.find(x => filed.get(x) === id));
        next.hidden = !p;
        next.innerHTML = p ? `Next: <b>${p.meta.name}</b>` : '';
        /* The card goes up straight after this. Focus the card and not a button,
           so a key held down on the last switch cannot press one. */
        setTimeout(() => card.focus({ preventScroll: true }), 0);
      });
      next.onclick = () => { finishCard(false); onPick(entry.module, p); };
      list.onclick = () => { finishCard(false); this.entry = entry; this.open('procs'); };
    },
  };
  return M;
}
