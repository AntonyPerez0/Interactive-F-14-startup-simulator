/* ============================================================
   CORE · APP
   Wires everything together. Reads its whole layout from the
   aircraft module, so adding a jet needs no changes in here.
   ============================================================ */
import { $, $$, clearCard, el, finishCard, glue, media, put, toast, smallScreen } from './dom.js';
import { createSim } from './sim.js';
import { createViews, webpOf } from './views.js';
import { holdOf, howTo } from './howto.js';
import { createChecklist } from './checklist.js';
import { createKneecard } from './kneecard.js';
import { createStats, mmss, statId } from './stats.js';
import { createPresence } from './presence.js';
import { createAudio } from './audio.js';
import { profileOf } from './engine-profile.js';
import { LINES } from './radio-lines.js';
import { soundState } from './sound-state.js';
import { PRESENCE_URL } from './config.js';
import { createMenu, nameOf, photo } from './menu.js';
import { arrived } from './flight.js';
import { catalogue, byId } from '../aircraft/registry.js';

const ac  = byId(new URLSearchParams(location.search).get('aircraft') || 'f14b');
const sim = createSim(ac);
const V   = createViews(sim, ac);
const K   = createChecklist(sim, ac);
const KB  = createKneecard(sim, ac);
const ST  = createStats();
let cardAt = -1e9;                    // the finish card came up, perhaps under a finger
K.onFinish = r => { cardAt = performance.now(); return ST.finished(statId(ac.id, K.procedure.meta.id), r); };

sim.on((m, k) => toast(m, k));

/* ---------------- chrome built from the aircraft ---------------- */
let crew = ac.views[0].crew;

document.querySelector('[data-brand]').textContent = ac.short || (/\d/.test(ac.name.split(' ')[0]) ? ac.name.split(' ')[0] : ac.name);

/* A new photo starts framed whole. The pan and zoom left over from the last one
   mean nothing on it. */
const showView = id => {
  V.setView(id);
  const cue = current && !K.completed ? controlOf(K.target()) || gaugeOf(K.target()) : null, v = ac.views.find(x => x.id === id);
  /* A phone shows the middle of a photo first, which in one with a seat there is no switch
     at all: that one is shown whole, unless there is something on it to go to. */
  if (v.whole && !(V.guided && cue && viewsOf(cue).includes(id))) V.fit(); else V.reset();
  seeCue(cue);
};

const tabs = $('#tabs');
$('#top').classList.toggle('many', ac.views.filter(v => v.crew === crew).length > 6);
/* the bar scrolls by itself: scrollIntoView would take the whole page along */
const tabInSight = b => { if (b && tabs.scrollTo) tabs.scrollTo({ left: b.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); };
ac.views.forEach((v, i) => {
  const b = el('button', 'tab' + (i === 0 ? ' on' : ''));
  b.dataset.view = v.id;
  b.dataset.crew = v.crew;
  b.textContent = v.label;
  b.classList.toggle('away', v.crew !== crew);      // the other seat's
  b.setAttribute('aria-pressed', String(i === 0));
  b.appendChild(el('span', 'sr'));                  // "the next switch is here", when it is
  b.addEventListener('click', () => showView(v.id));
  tabs.appendChild(b);
});

/* ---------------- the flight data line ----------------
   The dials in the photo are live now, so this is not a second instrument
   panel. It is for watching a figure while you work on a photo that does not
   have its dial: the throttle on one, the rpm on another. References are kept
   rather than re-querying the DOM every frame. */
const strip = $('#strip');
/* What you fly by, for the procedures that start in the air or end up there. They
   push out the figures that only matter on the ground. A landing is flown by the
   height over what is below, so that is what it gives then. `s` is for a phone,
   where all four have to go in side by side. */
let landing = false;
const metric = !!sim.S.air.metric;       // km/h, metres and m/s, as this jet's own dials have it
const tens = v => ((Math.round(v / 10) || 0) * 10).toLocaleString('en-US');
const over0 = v => (v > 0 ? '+' : '') + v.toLocaleString('en-US');
const FLYING = [
  { k: metric ? 'Airspeed km/h' : 'Airspeed kt', s:'Speed', read: s => ((s.air.ias < 30 && !s.landing && !s.air.taxi ? 0 : s.air.ias) * (metric ? 1.852 : 1)).toFixed(0) },
  { k: metric ? 'Altitude m' : 'Altitude ft', s:'Height', read: s => tens((landing ? s.air.alt - s.air.ground : s.air.alt) * (metric ? .3048 : 1)) },
  metric ? { k:'Climb m/s', s:'Climb', read: s => over0(Math.round(s.air.vs * .00508) || 0) }
    : { k:'Climb ft/min', s:'Climb', read: s => over0((Math.round(s.air.vs / 50) || 0) * 50) },
  { k: 'AoA', read: s => s.air.aoa.toFixed(1) + (s.air.units ? ' units' : '\u00b0') },
].map(c => ({ ...c, air: true }));
const GROUND = /^(TIT|EGT|Oil|Nozzle|Hyd|HYD|INS|Brake|APU|Bleed)/;
const stripCells = FLYING.concat(ac.strip).map(c => {
  const cell = el('div', 'cell');
  const k = el('div', 'k'); k.textContent = c.k;
  const v = el('div', 'v');
  cell.appendChild(k); cell.appendChild(v);
  strip.appendChild(cell);
  // the first to go when there is not the width for all of them
  cell.classList.toggle('spare', /^(Brake|Oil|Bleed)/.test(c.k));
  return { k: c.k, s: c.s, read: c.read, cell, name: k, node: v, air: !!c.air, ground: !c.air && GROUND.test(c.k), ins: /^INS/.test(c.k), was: null };
});
const pickCells = flying => stripCells.forEach(c => c.cell.classList.toggle('gone', flying ? c.ground : c.air));
const nameCells = () => stripCells.forEach(c => put(c.name, smallScreen() && c.s || (landing ? c.k.replace('Altitude', 'Radar alt') : c.k)));

/* How long the alignment still has to run, on the aircraft's clock, from how
   far it moved since the last look. */
const align = { t: 0, pct: 0, left: null };
function insLeft(S) {
  const pct = ac.insPct ? ac.insPct(S) : 0;
  if (S.ins.complete || pct <= 0 || pct >= 1 || S.t < align.t) { align.left = null; align.t = S.t; align.pct = pct; return ''; }
  if (S.t - align.t >= 1) {
    align.left = pct > align.pct ? (1 - pct) * (S.t - align.t) / (pct - align.pct) : null;
    align.t = S.t; align.pct = pct;
  }
  return align.left === null ? '' : '  ' + mmss(align.left) + (window.innerWidth <= 1200 ? '' : ' to go');
}

/* Only the lamps that are lit. A row of dark ones said nothing. */
const cautionCell = el('div', 'cell cautioncell');
const cautionLabel = el('div', 'k'); cautionLabel.textContent = 'Cautions';
const cautionBox = el('div'); cautionBox.id = 'cautions';
const cautionNone = el('span', 'clnone'); cautionNone.textContent = 'none';
cautionBox.appendChild(cautionNone);
cautionCell.appendChild(cautionLabel); cautionCell.appendChild(cautionBox);
strip.appendChild(cautionCell);
const cautionLamps = ac.cautions.map(([id, label]) => {
  const d = el('div', 'cl');
  d.dataset.c = id;
  d.textContent = label;
  cautionBox.appendChild(d);
  return { id, label, node: d };
});
const cautionMore = el('button', 'clmore gone');         // opens the list of them all
cautionBox.appendChild(cautionMore);
let cautionRoom = 8, cautionWas = '';                 // how many fit in two rows: see layout()
const dataHide = el('button', 'striphide');
dataHide.textContent = '×';
dataHide.title = 'Hide the flight data line (D)';
dataHide.setAttribute('aria-label', 'Hide the flight data line');
strip.appendChild(dataHide);

/* A small thing to remember between visits. Private mode refuses, and that is fine. */
const remember = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
const recall = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

/* ---------------- procedures, chosen from the home screen ---------------- */
const A = createAudio(profileOf(ac.sound, sim.S.eng.E ? ['E'] : ['L', 'R']), LINES[ac.id]);

/* What a control sounds like depends on what it is. A rotary detent, a covered
   guard and a throttle lever are three different noises in the real cockpit. */
function soundFor(id) {
  const c = controlOf(id);
  if (!c) return 'click';
  if (c.guard) return 'guard';
  if (c.kind === 'knob') return 'detent';
  if (c.kind === 'push') return 'push';
  if (c.kind === 'lever') return 'lever';
  return 'click';
}

/* The panels that drop from the top bar and the checklist's foot: one open at a
   time, and a click anywhere else, or Escape, shuts it. The button that opens
   one says so in aria-expanded. */
const pops = [];
function popup(button, panel, onOpen) {
  const open = want => {
    if (panel.hidden === !want) return;
    if (!want) focus(false);
    panel.hidden = !want;
    button.setAttribute('aria-expanded', want ? 'true' : 'false');
    if (want) { shutPops(panel); if (onOpen) onOpen(); focus(true); }
  };
  const focus = minding(button, panel, w => open(w));
  button.onclick = e => { e.stopPropagation(); open(!!panel.hidden); };
  panel.addEventListener('click', e => e.stopPropagation());
  pops.push({ panel, open });
  return open;
}
function shutPops(except) {
  pops.forEach(p => { if (p.panel !== except && !p.panel.hidden) p.open(false); });
}

/* Into the panel that has opened, and back to its button when it shuts, so the
   Tab key carries on from where you are. Tab out of it shuts it. */
function minding(button, panel, open) {
  let was = null;
  panel.addEventListener('focusout', e => {
    if (!panel.hidden && e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget !== button) open(false);
  });
  return want => {
    if (want) {
      was = button;
      const first = panel.querySelector('button:not([disabled]), input');
      if (first) first.focus({ preventScroll: true });
    } else if (was && (!document.activeElement || document.activeElement === document.body || panel.contains(document.activeElement))) {
      was.focus({ preventScroll: true });
    }
    if (!want) was = null;
  };
}

/* Sound settings. One chip instead of three, because the top bar is already
   full on a phone. Browsers will not start audio outside a click, so enabling
   has to happen inside these handlers. */
{
  const chip = $('#soundchip');
  const panel = $('#soundpanel');
  const onBtn = $('#sp_on');
  const crewBtn = $('#sp_crew');
  const vol = $('#sp_vol');

  const paint = () => {
    const word = A.on ? 'Sound on' : 'Sound off';
    $('#soundword').textContent = word;
    chip.setAttribute('aria-label', word + ', sound settings');   /* WCAG 2.5.3 */
    chip.classList.toggle('muted', !A.on);
    $('#sp_onv').textContent = A.on ? 'ON' : 'OFF';
    onBtn.classList.toggle('yes', A.on);
    onBtn.setAttribute('aria-pressed', String(A.on));

    const ready = A.voiceReady;
    crewBtn.disabled = !ready;
    $('#sp_crewv').textContent = !ready ? 'NONE' : (A.speaking ? 'ON' : 'OFF');
    crewBtn.classList.toggle('yes', ready && A.speaking);
    crewBtn.setAttribute('aria-pressed', String(!!(ready && A.speaking)));
    crewBtn.title = ready ? '' : 'Nobody speaks in this jet yet';

    vol.value = Math.round(A.volume * 100);
    vol.disabled = !A.on;
  };

  const open = popup(chip, panel, () => paint());
  onBtn.onclick = () => { A.enable(!A.on); paint(); };
  crewBtn.onclick = () => { A.setSpeaking(!A.speaking); paint(); };
  vol.oninput = () => {
    A.setVolume(vol.value / 100);
    // a tick to hear what the new level sounds like
    A.play('detent');
  };

  /* Repaint after the first interaction, since that is when a remembered
     "on" actually becomes audible. */
  ['pointerdown', 'keydown'].forEach(e =>
    document.addEventListener(e, () => setTimeout(paint, 0), { once: true, capture: true }));

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) open(false);   // even from the volume slider
    // typing, that is; the volume slider is an input too, and M still mutes from there
    if (e.target.matches && e.target.matches('input, textarea') && e.target.type !== 'range') return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'm' || e.key === 'M') { A.enable(!A.on); paint(); }
  });

  paint();
}

/* Tones follow the messages the sim already emits, so nothing new is plumbed
   through the aircraft files. */
sim.on((msg, kind) => {
  if (kind === 'bad')  A.play('warning');
  else if (kind === 'good') A.play('good');
  if (/fox|launch|\baway\b(?! from)/i.test(msg)) A.play('launch');      // 'Missile away.', and not 'turned away from him'

  /* Only crew speech gets voiced. The rest of the messages are narration and
     would be exhausting read aloud. */
  const said = /^(Jester|WSO|Pilot|Ground|Deck)\s*:\s*(.+)$/i.exec(msg);
  if (said) A.say(said[1].toLowerCase(), said[2].trim());
});

const P = createPresence(PRESENCE_URL);
/* Picking an aircraft in the hangar.

   Everything above — the sim, the views, the checklist, the kneeboard, the tab
   strip, the status cells and the caution lamps — is built ONCE at module load
   from `ac`, and `ac` comes from the query string. That was invisible while
   there was one aircraft: whatever you picked, it was the Tomcat anyway. With
   two, picking the Hornet started the Hornet's CHECKLIST against the Tomcat's
   cockpit, which is a convincing and completely wrong screen.

   Switching in place would mean rebuilding all of the above and re-binding
   every handler that closed over the old objects. A reload does the same job
   correctly, cannot half-succeed, and is nearly free because the service worker
   has already cached everything. The procedure travels in the URL so the
   reload lands where the pilot was going. */
const menu = createMenu(catalogue, (picked, procedure) => {
  if (picked && picked.id !== ac.id) { swapAircraft(picked, procedure); return; }
  startProcedure(procedure);
}, ST, P);
/* Menu, in the cockpit, means this aircraft's procedures and not the first
   aircraft in the catalogue. */
/* The hangar can be browsed as far as another aircraft's list and then closed,
   so this cockpit's own entry is kept and put back whenever the menu reopens. */
const ownEntry = catalogue.find(c => c.module === ac) || menu.entry;
menu.entry = ownEntry;

/**
 * Change aircraft, without showing the old one on the way out.
 *
 * The hangar closes itself before it calls back — `this.close(); onPick(...)` —
 * which uncovers the cockpit that was built at boot. Then the reload takes
 * anywhere from fifty milliseconds on a warm cache to a couple of seconds on a
 * phone. In that gap you get a clear look at the WRONG AEROPLANE, which is
 * alarming in a trainer whose whole promise is showing you the right one.
 *
 * So a curtain goes up first, and the navigation waits two frames for it to be
 * painted. One frame is not reliably enough: the browser can begin tearing the
 * document down before it has composited, and then the curtain never appears.
 *
 * The browser may also keep this page whole and hand it back on Back, curtain
 * and all, so coming back takes the curtain down and opens the hangar again.
 */
function swapAircraft(picked, procedure) {
  const q = new URLSearchParams({ aircraft: picked.id, proc: procedure.meta.id });
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.dataset.jet = picked.id;
  curtain.innerHTML = photo(picked, { wide: '(min-width:641px)', first: true }) +
    `<p><b>${nameOf(picked)}</b><span>${procedure.meta.name}</span></p>`;
  document.body.appendChild(curtain);
  window.addEventListener('pageshow', e => {
    if (e.persisted) { curtain.remove(); menu.entry = ownEntry; menu.open(); }
  }, { once: true });

  requestAnimationFrame(() => requestAnimationFrame(() => {
    location.search = '?' + q.toString();
  }));
}

let current = null;
let lastStep = -1, shown = -1;       // the step on show last frame, and the last one you asked to be shown
let looked = false;                  // it has been shown what it is read from
let shownAt = -1;                    // the step that was right already, and has been shown
let waited = false;                  // and that it is waiting for the jet
let handWas = '';                    // the switch it is on, and where that was

function startProcedure(procedure) {
  current = procedure;
  menu.running = true;
  crew = procedure.meta.crew;
  /* Keep the address in step, so a reload comes back to this procedure. Started
     from the list, the list stays behind it for the Back button. A sandboxed
     frame refuses, which costs nothing but the convenience. */
  try {
    const at = new URLSearchParams(location.search);
    history[at.get('aircraft') && !at.get('proc') ? 'pushState' : 'replaceState'](null, '',
      '?' + new URLSearchParams({ aircraft: ac.id, proc: procedure.meta.id }));
  } catch (e) { /* no history here */ }
  V.setEdit(false);
  V.setAlt(false);
  document.querySelectorAll('.tab').forEach(b => {
    b.classList.toggle('away', b.dataset.crew !== crew);
  });
  $('#procname').textContent = $('#procname').title = procedure.meta.name;
  sim.reset();
  sim.S.rioSeat = (crew === 'rio');
  if (procedure.setup) procedure.setup(sim);
  K.resetProgress();
  K.setProcedure(procedure);
  V.buildTray(K.touches());     // only the off-panel controls this one uses
  K.runStart = sim.S.t;
  ST.started(statId(ac.id, procedure.meta.id));
  landing = procedure.meta.phase === 'landing';
  pickCells(['landing', 'combat', 'takeoff'].includes(procedure.meta.phase));
  $('#btnScramble').hidden = !K.canScramble().length;
  setRate(1);
  closeComms();
  KB.render();
  V.view = null;
  layout();
  openingView();
}

/* The photo a procedure starts on, whole, with nothing over it. */
function openingView() {
  const want = current && current.meta.view;
  const first = ac.views.find(v => v.id === want) || ac.views.find(v => v.crew === crew);
  V.setView(first.id);
  V.reset();
  setRail(false);
  lastStep = -1;                    // so the first step frames what it is read from, if it does
}

function hardReset() {
  seenIt();
  V.setEdit(false);
  V.setAlt(false);
  sim.reset();
  sim.S.rioSeat = (crew === 'rio');
  if (current && current.setup) current.setup(sim);   // a landing restarts in the air
  K.resetProgress();
  K.build();
  if (current) ST.started(statId(ac.id, current.meta.id));
  setRate(1);
  closeComms();
  KB.render();
  openingView();
}

/* ---------------- input ---------------- */
const stage = $('#stage');
stage.addEventListener('contextmenu', e => e.preventDefault());

let tapDir = 1;                       // touch has no right button
let touching = media('(hover:none)');  // a finger or a mouse, whichever was last used
window.addEventListener('pointerdown', e => { touching = e.pointerType === 'touch'; }, true);
const setTap = dir => {
  tapDir = dir;
  $('#tapup').setAttribute('aria-pressed', String(dir > 0));
  $('#tapdown').setAttribute('aria-pressed', String(dir < 0));
};
/* the one the next switch needs is lit */
let tapLit = 0;
const tapWant = dir => {
  if (dir === tapLit) return;
  tapLit = dir;
  $('#tapup').classList.toggle('want', dir > 0);
  $('#tapdown').classList.toggle('want', dir < 0);
};
$('#tapup').onclick   = () => setTap(1);
$('#tapdown').onclick = () => setTap(-1);

const controlOf = id => ac.controls.find(x => x.id === id);
const gaugeOf = id => ac.gauges.find(x => x.id === id);

/* ---------------- seeing it move ----------------
   After you have worked a switch the photo stays where it is long enough to see it go
   over. The ring round it goes green if that is where it is wanted, also when the step has
   more switches to it, or time to run: the next one gets its own ring at once. If it
   finished the step, that says Done, and only then does the page go on to what comes next.
   Show me does not wait. */
const SEE = 1300;                     // ms
/* `asked`: it was what the page pointed at, `back` as one to be put back; `was`: where it
   was; `right`: it is where it is wanted now; `got`: and that finished the step. */
let seeTill = 0, seeing = null;
const posOf = id => { const c = controlOf(id); return c && sim.S.sw[c.sets ? c.sets.id : id]; };
const looking = () => !!seeing && !K.completed && performance.now() < seeTill;
const see = id => {
  const c = controlOf(K.target()), out = K.astray();
  seeing = { id, step: K.curStep, list: K.procedure, back: !!out, right: false, got: false, was: posOf(id),
             asked: !K.already && !!c && (c.id === id || !!c.sets && c.sets.id === id) };
  seeTill = performance.now() + SEE;
};
/* Is the switch just worked where it is wanted? */
function wentRight() {
  const { id, step, asked, back, was } = seeing, c = controlOf(id), st = K.current();
  if (K.astray()) return false;
  if (asked && (back || K.sync()[step] && !K.skipped()[step])) return seeing.got = true;
  if (posOf(id) === was && c.kind !== 'push') return false;               // it did not go anywhere
  if (!asked) return c.kind !== 'push' && K.ahead(id);                    // a step still to come wants it there
  if (K.curStep !== step || st.first && st.first(sim.S)) return false;
  return K.target() !== id || !K.wants() && !K.tooSoon();                 // on to the next one, or only time to run
}
const seenIt = () => { seeTill = 0; seeing = null; K.paused = false; };
/* Something else is wanted before the time is up: on to where the list has got. */
const settle = () => { if (seeing) { seenIt(); moveOn(K.completed ? null : K.target()); stepMoved(); } };
K.onLeave = settle;
KB.landed = n => V.landed(n);

/* ---------------- fingers ----------------
   The page moves nothing while a finger is down, or the finger would come up on something
   else and work that. And for a moment after it has moved the photo, or anything that lay
   over it has gone, a tap does nothing: it was meant for what was there before. The one
   switch that is asked for may be pressed as soon as the photo has gone to it. */
const LAND = 350;                     // ms
const fingers = new Set();
let downAt = 0, shutAt = -1e9, stale = false;
window.addEventListener('pointerdown', e => {
  if (e.isPrimary) fingers.clear();
  fingers.add(e.pointerId);
  downAt = performance.now();
  const n = e.target.closest && e.target.closest('.hs, button[data-tray], button[data-lever]');
  const asked = n && [n.dataset.id, n.dataset.tray, n.dataset.lever].includes(K.target());
  stale = downAt - Math.max(shutAt, V.shutAt) < LAND || downAt - V.movedAt < LAND && !asked;
}, true);
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, e => { fingers.delete(e.pointerId); }, true));
window.addEventListener('blur', () => fingers.clear());
/* Not a press of what is under it now: also if something moved between the two. */
const missed = e => !!e.detail && (stale || Math.max(V.movedAt, V.shutAt, shutAt) > downAt);
/* Buttons that are not in the cockpit may shut something, and a second tap would go through. */
window.addEventListener('click', e => {
  if (e.detail && e.target.closest && !e.target.closest('#world, #dock, #tapdir, #zoompad')) shutAt = performance.now();
});

/* The one that is ringed is right as it is: to press it is to have checked it, and it
   stays where it is. Knocking it out only to put it back would teach nothing. */
const checked = id => {
  if (!K.already || !V.guided || K.target() !== id) return false;
  A.play(soundFor(id));
  K.confirm();
  return true;
};

/* Every press of a switch, however it came. */
const work = (id, dir, frac = null) => {
  const c = controlOf(id);
  if (!c || !c.states || V.edit || c.live && !c.live(sim.S)) return;
  if (checked(id)) return;
  K.hurry();
  A.play(soundFor(id));
  see(id);
  sim.click(id, dir, frac);
};
const onClick = (e, dir) => {
  const hs = e.target.closest('.hs');
  if (!hs || V.edit) return;
  e.preventDefault();
  if (missed(e)) return;                       // from the keyboard there is no finger
  const c = controlOf(hs.dataset.id);
  if (!c || holdOf(c, sim.S)) return;          // that one goes when it has been held: see below
  let frac = null;
  if (c.stack === 'v') {
    const r = hs.getBoundingClientRect();
    frac = (e.clientY - r.top) / r.height;
  }
  work(c.id, dir, frac);
};
V.work = (id, dir) => { const c = controlOf(id); if (c && holdOf(c, sim.S)) holdDown(id, V.nodes[id]); else work(id, dir); };

/* A button the jet only answers to when it is held (`holdFor`, in seconds, or a
   function of S that gives them): a bar fills while you do, and letting go early
   does nothing but say so. */
let holding = null;
function holdDown(id, node) {
  const c = controlOf(id), secs = c ? holdOf(c, sim.S) : 0;
  if (!secs || holding || V.edit) return;
  A.play(soundFor(id));
  node.style.setProperty('--hold', secs + 's');
  node.classList.add('held');
  holding = { node, timer: setTimeout(() => { letGo(true); work(id, 1); }, secs * 1000) };
}
function letGo(done) {
  if (!holding) return;
  clearTimeout(holding.timer);
  holding.node.classList.remove('held');
  holding = null;
  if (done === false) toast('You let go too early. Keep it pressed until the bar is full.', 'bad');
}
window.addEventListener('pointerdown', e => {
  const n = e.target.closest && e.target.closest('.hs, button[data-tray]');
  if (n && e.isPrimary && e.button === 0 && !stale) holdDown(n.dataset.id || n.dataset.tray, n);
});
['pointerup', 'pointercancel', 'keyup', 'blur'].forEach(t => window.addEventListener(t, () => letGo(false)));
$('#world').addEventListener('click', e => {
  const trk = e.target.closest('[data-trk]');
  if (trk) { e.preventDefault(); ac.hook(sim, +trk.dataset.trk); return; }
  const dial = e.target.closest('.inst');
  V.tell(dial && !V.edit ? dial.dataset.id : null);
  onClick(e, tapDir);
});
/* A finger resting on the glass makes one of these too, and that is not a right click. */
$('#world').addEventListener('contextmenu', e => { if (!touching) onClick(e, -1); });

V.mount();
KB.mount();
/* The levers under the photo. They are rebuilt per procedure, so listen on the
   dock instead of on them. A press goes to the position under it, also through the
   handle: where the lever already is, that is nowhere. */
const leverTo = (id, to) => { if (checked(id)) return; K.hurry(); if (sim.S.sw[id] !== to) { A.play(soundFor(id)); see(id); } V.moveLever(id, to); };
const spotAt = (l, x) => {
  const r = l.handle.parentNode.getBoundingClientRect(), n = l.spots.length;
  return l.c.states[Math.max(0, Math.min(n - 1, Math.floor((x - r.left) / r.width * n)))];
};
const leverOf = e => {
  const b = e.target.closest('button[data-tray]');
  return b && V.levers.find(l => l.handle === b);
};
$('#dock').addEventListener('click', e => {
  if (missed(e)) return;
  const to = e.target.closest('button[data-lever]');
  if (to) { leverTo(to.dataset.lever, to.dataset.to); return; }
  const hat = e.target.closest('button[data-hat]');
  if (hat || e.target.closest('.gpic') && !e.target.closest('button')) { V.grips.open(hat && !hat.closest('.open') ? hat : null); return; }
  const l = leverOf(e);
  if (!l) return;
  if (l.hat && l.kind === 'two') leverTo(l.c.id, l.c.states[1 - l.c.states.indexOf(sim.S.sw[l.c.id])]);
  else if (l.spots.length) { if (e.detail) leverTo(l.c.id, spotAt(l, e.clientX)); }
  else if (!holdOf(l.c, sim.S)) work(l.c.id, 1);
  else if (!e.detail) holdDown(l.c.id, l.handle);
});
$('#dock').addEventListener('contextmenu', e => {
  const b = e.target.closest('button[data-tray], button[data-lever]');
  if (!b) return;
  e.preventDefault();
  if (touching) return;
  const id = b.dataset.tray || b.dataset.lever, at = controlOf(id).states.indexOf(sim.S.sw[id]);
  if (at > 0) leverTo(id, controlOf(id).states[at - 1]);
});
$('#dock').addEventListener('keydown', e => { if (e.key === 'Escape' && V.grips.open(null)) e.stopPropagation(); });
/* and the handle can be dragged along its slot */
let slide = null;
$('#dock').addEventListener('pointerdown', e => {
  const l = e.isPrimary && !stale && leverOf(e);
  slide = l && l.spots.length ? { l, to: sim.S.sw[l.c.id], x: e.clientX, y: e.clientY, on: false } : null;
});
window.addEventListener('pointermove', e => {
  if (!slide) return;
  // not before it is plainly a drag along the slot, or a finger that scrolls them would move one
  if (!slide.on) {
    const dx = Math.abs(e.clientX - slide.x), dy = Math.abs(e.clientY - slide.y);
    if (dy > 10 && dy > dx) { slide = null; return; }
    if (dx < 6) return;
    slide.on = true;
  }
  const to = spotAt(slide.l, e.clientX);
  if (to !== slide.to) leverTo(slide.l.c.id, slide.to = to);
});
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, () => { slide = null; }));

/* a button goes in under the finger and comes out when it lifts */
let pushed = null, pushedAt = 0;
const IN = 180;                       // ms: a quick tap still shows it go in
const letUp = now => {
  const id = pushed, left = now ? 0 : IN - (performance.now() - pushedAt);
  pushed = null;
  if (!id || !V.art) return;
  if (left <= 0) V.art.press(id, null);
  else setTimeout(() => { if (pushed !== id && V.art) V.art.press(id, null); }, left);
};
stage.addEventListener('pointerdown', e => {
  const hs = e.target.closest('.hs');
  if (!hs || !V.art || V.edit || stale || !e.isPrimary || hs.classList.contains('ro')) return;
  pushedAt = performance.now();
  const r = $('#world').getBoundingClientRect();
  V.art.press(pushed = hs.dataset.id, [(e.clientX - r.left) / V.zoom, (e.clientY - r.top) / V.zoom]);
});
window.addEventListener('pointerup', () => letUp(false));
window.addEventListener('pointercancel', () => letUp(true));

/* pan, zoom, drag-to-calibrate */
let drag = null;
/* Once the photo is being moved, no switch is being pressed: a button under the finger
   comes back out, and a hold is called off. */
const notAPress = () => { letUp(true); letGo(null); };
stage.addEventListener('pointerdown', e => {
  if (!e.isPrimary) { drag = null; panned = true; notAPress(); return; }   // a second finger is a pinch, not a pan
  if (V.edit) {
    const hs = e.target.closest('.hs, .gauge:not(.deco)');
    if (hs) {
      drag = { mode:'edit', node:hs, sx:e.clientX, sy:e.clientY,
               ox:parseFloat(hs.style.left) || 0, oy:parseFloat(hs.style.top) || 0 };
      e.preventDefault();
      return;
    }
  }
  if (e.target.closest('#comms,#zoompad,#flystick,#tapdir,#databack,#editbar,#kneecard,#done')) return;
  drag = { mode:'pan', sx:e.clientX, sy:e.clientY, ox:V.panX, oy:V.panY, moved:false };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  if (drag.mode === 'pan') {
    // a finger is never quite still: a small wobble is a tap
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > (e.pointerType === 'touch' ? 12 : 4)) { drag.moved = true; notAPress(); }
    if (drag.moved) V.panTo(drag.ox + (e.clientX - drag.sx), drag.oy + (e.clientY - drag.sy));
  } else {
    const nx = drag.ox + (e.clientX - drag.sx) / V.zoom;
    const ny = drag.oy + (e.clientY - drag.sy) / V.zoom;
    drag.node.style.left = Math.round(nx) + 'px';
    drag.node.style.top  = Math.round(ny) + 'px';
    const id = drag.node.dataset.id;
    const rec = ac.controls.find(x => x.id === id) || ac.gauges.find(x => x.id === id);
    if (rec) { rec.x = Math.round(nx); rec.y = Math.round(ny); }
  }
});
/* The click that ends a pan must not work whatever switch it ends on, however late a
   slow phone sends it. The next real one has a press of its own first. */
let panned = false;
window.addEventListener('pointerdown', e => { if (e.isPrimary) panned = false; }, true);
window.addEventListener('click', e => { if (panned && e.detail) { panned = false; e.stopPropagation(); e.preventDefault(); } }, true);
const endDrag = () => {
  if (drag && drag.mode === 'pan' && drag.moved) panned = true;
  drag = null;
};
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);

stage.addEventListener('wheel', e => {
  if (e.target.closest('#kneecard,#comms,#done')) return;   // these scroll themselves
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  V.zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
}, { passive:false });

let pinch = null;
stage.addEventListener('touchstart', e => {
  if (e.touches.length === 2) {
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                         e.touches[0].clientY - e.touches[1].clientY);
    pinch = { d, z:V.zoom };
  }
}, { passive:true });
stage.addEventListener('touchmove', e => {
  if (pinch && e.touches.length === 2) {
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                         e.touches[0].clientY - e.touches[1].clientY);
    const r = stage.getBoundingClientRect();
    V.setZoom(pinch.z * (d / pinch.d),
      (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left,
      (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top);
  }
}, { passive:true });
stage.addEventListener('touchend', () => { pinch = null; });

$('#zin').onclick  = () => V.zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 1.25);
$('#zout').onclick = () => V.zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 0.8);
$('#zfit').onclick = () => V.fit();
window.addEventListener('resize', () => {
  layout();
  V.reset();
  // turned on its side: the dials to watch come back into the picture
  if (!current || K.completed) return;
  const st = K.current(), c = controlOf(K.target());
  if (looked || waited) lookAt(st, waited ? c : null);
  else if (shown === K.curStep && inHand()) frameSwitch(c, st);
});

/* ---------------- chips and buttons ---------------- */
$$('#speed button').forEach(b => { b.onclick = () => setRate(+b.dataset.rate); });
function setRate(rate) {
  sim.S.rate = rate;
  $$('#speed button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.rate === rate)));
}

const openView = popup($('#viewchip'), $('#viewpanel'));
const openAgain = popup($('#btnAgain'), $('#againmenu'));
popup(cautionMore, $('#cautionpanel'));
document.addEventListener('click', () => shutPops());

/* a row that is on or off, and says which */
const flip = (sel, on) => {
  const b = $(sel);
  b.setAttribute('aria-pressed', String(on));
  b.classList.toggle('yes', on);
  $(sel.replace('chip', 'v')).textContent = on ? 'ON' : 'OFF';
};
const setLabels = on => {
  V.labels = on;
  if (on) setTimeout(() => { if (V.labels && V.crowded) toast('Zoom in for the names there is no room for yet.'); }, 300);
  document.body.classList.toggle('labels', on);
  flip('#labelchip', on);
};
const setGuided = on => { V.guided = on; flip('#modechip', on); };
const setData = on => {
  document.body.classList.toggle('nodata', !on);
  remember('data-line', on ? '1' : '0');
  flip('#datachip', on);
  layout();
  V.reset();
};
$('#labelchip').onclick = () => setLabels(!V.labels);
$('#modechip').onclick  = () => setGuided(!V.guided);
$('#datachip').onclick  = () => setData(document.body.classList.contains('nodata'));
$('#databack').onclick  = () => setData(true);
dataHide.onclick        = () => setData(false);

/* ---------------- the help card ---------------- */
{
  const seats = ac.views.filter(v => v.crew === ac.views[0].crew).length;
  const keys = [
    ['H', 'Show me the switch'],
    ['1 – ' + seats, 'Change photo'],
    ['F', 'Fit the whole photo'],
    ['\\', 'Ground crew radio menu'],
    ['A', ac.menus.jester ? 'Jester menu' : 'Cockpit menu'],
    ['Shift K', 'Kneeboard, then [ and ] to turn the page'],
    ['Enter', 'Done, for a step you fly'],
    ['Tab, arrows', 'Go round the switches, and round the instruments'],
    ['Enter, \u2212', 'Move the switch you are on up, or down'],
    ['T', 'Clock speed'],
    ['L', 'Name every switch'],
    ['G', 'Point out the next switch, on or off'],
    ['D', 'Flight data line'],
    ['M', 'Mute'],
    ['?', 'This card'],
    ['Esc', 'Close whatever is open'],
  ];
  const dl = $('#keylist');
  keys.forEach(([k, what]) => {
    const row = el('div'), dt = el('dt'), dd = el('dd');
    dt.appendChild(el('kbd', '', { textContent: k }));
    dd.textContent = what;
    row.appendChild(dt); row.appendChild(dd);
    dl.appendChild(row);
  });
}
const setHelp = open => {
  if ($('#helppanel').hidden === !open) return;
  $('#helppanel').hidden = !open;
  $('#helpchip').setAttribute('aria-expanded', String(open));
  ['#top', '#left', '#rail', '#stepbar'].forEach(q => { $(q).inert = open; });
  (open ? $('#helpclose') : $('#helpchip')).focus();
};
$('#helpchip').onclick  = () => setHelp(true);
$('#helprow').onclick   = () => { openView(false); setHelp(true); };
$('#helpclose').onclick = () => setHelp(false);
$('#helppanel').addEventListener('click', e => { if (e.target === $('#helppanel')) setHelp(false); });

/* ---------------- fitting the page round the photo ----------------
   The photo is as wide as the space beside the checklist, so on most screens
   there is height left over. If the levers fit in it they live there, with the
   messages beside them. If not, they fold to a tab and open over the photo only
   when a step wants one. The photo never gives anything up for them. */
let docked = false;
function layout() {
  const small = smallScreen(), body = document.body;
  /* on a wide bar the zoom buttons sit by the tabs, off the photo altogether */
  const inBar = !small && window.innerWidth >= 1100;
  if (inBar) $('#top').insertBefore($('#zoompad'), $('#topright'));
  else $('#stage').appendChild($('#zoompad'));

  const dock = $('#dock'), left = $('#left');
  dock.style.height = '';
  body.classList.toggle('docked', true);
  body.classList.toggle('nolog', false);
  body.classList.toggle('roomy', true);                // full-size levers if they go in
  const free = left.offsetHeight - strip.offsetHeight - left.offsetWidth * 1080 / 1920;
  if (dock.offsetHeight > free) body.classList.toggle('roomy', false);
  const need = dock.offsetHeight;
  docked = !small && need <= free + 1;
  body.classList.toggle('docked', docked);
  if (!docked) body.classList.toggle('roomy', false);
  if (docked) dock.style.height = Math.floor(Math.min(free, need + 70)) + 'px';
  if (!docked) V.shutTray(true);
  nameCells();
  cautionRoom = small ? 99 : window.innerWidth <= 1200 ? 1 : window.innerWidth < 1700 ? 4 : 8;
  // no room for the message list: they show beside the checklist instead
  body.classList.toggle('nolog', !docked || $('#logbox').offsetWidth < 200);
}

const isMenuTarget = t => !!t && (t.startsWith('comms:') || t.startsWith('kb:'));

/* What a step is read from (`look`), brought into view all together: as many of
   them as can still be read at once, the first ones first. `more` is a control to
   show with them if it can be. Returns false if there is none of it in the photos. */
const lookIds = st => [].concat((st && st.look) || []);
const viewsOf = r => !r || r.tray ? [] : V.viewsOf(r).length ? V.viewsOf(r) : [r.view];
/* How big it has to be on a small screen, in pixels, to be read: a display has
   lettering on it, and a dial only a needle. */
const readable = (r, z) => z >= .36 && (r.w * r.h > 40000 ? Math.min(r.w, r.h) * z >= 118 : Math.max(r.w, r.h) * z >= 38);
const EDGE = 8;
/* and how far in to go for it, at most: enough to read the smallest of them with ease */
/* A display with small print says itself how large it is to be, `near`, in pixels: the page of a multifunction display with a picture on it */
const nearOf = r => (typeof r.near === 'function' ? r.near(sim.S) : r.near) || 0;
const closeTo = rects => Math.max(...rects.map(r => nearOf(r) ? V.reach(r, nearOf(r), 2.2) : V.reach(r, r.states ? 34 : Math.min(r.w, r.h) / Math.max(r.w, r.h) * (r.w * r.h > 40000 ? 230 : 80))));
/* The biggest lot of them that can still be read when they are all in the picture.
   Of two the same size, the one with the earlier dials in it. */
function together(rects) {
  let best = [rects[0]];
  for (let m = 1; m < 1 << rects.length; m++) {
    const some = rects.filter((r, i) => m >> i & 1), z = V.zoomFor(some, closeTo(some), EDGE);
    if (some.length > best.length && some.every(r => readable(r, z))) best = some;
  }
  return best;
}
function lookAt(st, more) {
  const button = controlOf(st && st.tgt);
  if (pageOf(button) && lookIds(st).every(id => id === button.beside)) return framePage(button);
  const all = lookIds(st).map(id => gaugeOf(id) || controlOf(id)).filter(r => viewsOf(r).length);
  if (!all.length) return false;
  const on = v => all.filter(r => viewsOf(r).includes(v)).length;
  const best = [V.view, ...viewsOf(all[0])].reduce((a, v) => on(v) > on(a) ? v : a);
  if (best !== V.view) V.setView(best);
  let rects = all.concat(more && !all.includes(more) ? more : []).filter(r => viewsOf(r).includes(V.view)).map(r => r.states ? V.at(r) : r);
  if (!docked) V.shutTray(true);
  if (smallScreen()) { rects = together(rects); V.frameOn(rects, closeTo(rects), EDGE); }
  else V.frameOn(rects, closeTo(rects));
  KB.clear(rects.map(r => V.gnodes[r.id] || V.nodes[r.id]));
  return true;
}

/* Is there a switch in the photos still to be worked for this step? Until it has
   been, that is what to look at, and not what comes of it. */
function inHand() {
  const id = K.target() || '', c = controlOf(id);
  if (K.already || !c || !c.states || c.tray) return false;
  return !!K.wants() || K.tooSoon() || (c.kind === 'push' || !!c.sets) && handWas === id + ' ' + sim.S.sw[id];
}

/* Show me. Whatever the step wants ends up on screen, and whatever was lying on
   top of it goes away: the checklist sheet on a phone, a radio menu left open
   from an earlier step, the kneeboard if it covers the switch. `keys` when it was
   asked for from the keyboard, which then goes to the switch too. */
const hint = keys => {
  if (K.completed) { whatNext(); return; }
  if (!K.peek) settle();               // no waiting: this is asked for
  const tgt = K.target() || '', step = K.current();
  shown = K.curStep;
  if (!tgt.startsWith('comms:')) closeComms();

  const c = controlOf(tgt) || gaugeOf(tgt);
  // nothing to work: show what it is read from
  if (!inHand() && !isMenuTarget(tgt) && !(c && c.tray) && lookIds(step).length) { setRail(false); if (lookAt(step)) return; }
  if (!c && !isMenuTarget(tgt)) {      // the sheet stays: the step to tap is on it
    toast(step && step.ack ? 'Nothing to click for this one. Fly it, then press Done.'
                           : 'Nothing to click for this one. It ticks itself.', 'radio');
    return;
  }
  setRail(false);
  if (tgt.startsWith('comms:')) { openComms(tgt.split(':')[1]); return; }
  if (tgt === 'kb:close')       { KB.toggle(false); return; }
  if (tgt.startsWith('kb:'))    { KB.goto(tgt.split(':')[1]); return; }

  if (c.tray) {
    const row = V.nodes['tray:' + c.id];
    if (!row) return;
    V.shutTray(false);
    row.parentNode.scrollIntoView({ block:'nearest' });
    besideLevers(step);
    KB.clear(row);
    const l = V.levers.find(x => x.handle === row), to = K.wants();
    const spot = l && to ? l.spots[c.states.indexOf(to.to)] : null;
    if (keys) (spot || row).focus({ preventScroll: true });
    (l && l.hat ? spot && spot.offsetWidth ? spot : row : l && l.kind === 'modes' ? spot || row.parentNode : row).animate(
      [{ boxShadow:'0 0 0 0 rgba(242,177,52,.7)' }, { boxShadow:'0 0 0 14px rgba(242,177,52,0)' }],
      { duration:900, iterations:2 });
    return;
  }
  frameSwitch(c, step);
  const n = V.nodes[c.id] || V.gnodes[c.id];
  if (keys && n) { if (n._works) V.stopAt(n); n.focus({ preventScroll: true }); }
};

/* A button round a display (`beside` names it) is pressed by what the page says, and one often follows another: the page is shown with all of its buttons,
   as large as `near` of the display has it, and the photo stays there from one to the next. */
const pageOf = c => { const g = c && c.beside && gaugeOf(c.beside); return g && nearOf(g) && g.view === c.view ? g : null; };
function framePage(c) {
  const g = pageOf(c); if (!g) return false;
  if (!docked) V.shutTray(true);
  V.setView(c.view);
  V.frameOn([g, ...ac.controls.filter(o => o.beside === c.beside && o.view === c.view)], closeTo([g]), EDGE);
  KB.clear([V.nodes[c.id], V.gnodes[g.id]]);
  return true;
}
/* A switch in the photos, and what it is worked by, in the picture. */
function frameSwitch(c, step) {
  if (framePage(c)) return;
  if (!docked) V.shutTray(true);             // open, it covers part of the cockpit
  const views = V.viewsOf(c).length ? V.viewsOf(c) : [c.view];
  if (!views.includes(V.view)) V.setView(views[0]);
  V.setAlt(!!c.peek);                  // show the photo the switch actually lives on

  // keep anything the control reads out on screen too, so you can watch the
  // result while you work it — the CAP keypad and its TID line, for instance
  const extra = [].concat(c.ctx || [], (step && step.ctx) || [], lookIds(step));
  const here = V.at(c);
  const rects = here === c ? [c] : [here, c];     // a handle that travels: where it is, and its slot
  const dials = [];                    // read, not worked
  extra.forEach(id => {
    const r = controlOf(id) || gaugeOf(id);
    if (r && r.x != null && viewsOf(r).includes(V.view)) { rects.push(V.at(r)); if (!r.states) dials.push(r); }
  });
  V.frameOn(rects);
  /* On a phone, far-flung context can shrink the switch itself past tapping. The
     readouts go first, so a keypad still shows whole, then everything else. A
     radar display is shown alone from the start, or its tracks are too close
     together for a finger. */
  const tiny = () => smallScreen() && Math.min(here.w, here.h) * V.zoom < 20;
  if (tiny()) V.frameOn(rects.filter(r => !dials.includes(r)));
  if (tiny()) V.frameOn([here]);
  if (tiny()) V.frameOn([here], 3);
  if (smallScreen() && c.hits) V.frameOn([here], 3);
  KB.clear([c, ...dials].map(r => V.nodes[r.id] || V.gnodes[r.id]));
}
K.onHint = () => hint();

/* the card again, after Stay in the cockpit */
const whatNext = () => {
  setRail(false);
  finishCard(true);
  const b = [...document.querySelectorAll('#done .gaterow .btn')].find(n => n.offsetWidth);
  if (b) b.focus({ preventScroll: true });
};

/* Where the current step's switch is, for the line on its card. */
const nameHere = id => ((controlOf(id) || gaugeOf(id) || {}).name || '').replace(/\s*\([^)]*\)\s*$/, '');
K.whereIs = () => {
  const t = K.target(), st = K.current(), ack = K.flown();       // no Done while there is something to put right
  const by = ack && !K.said ? ((st.hold ?? K.ackHold) > 0 ? ' Moves on by itself, or press Done.' : ' Then press Done.') : '';
  const watch = lookIds(st).map(nameHere).filter(Boolean);
  const place = r => {
    const on = viewsOf(r), v = ac.views.find(x => x.id === on[0]);
    return on.includes(V.view) ? 'on this photo.' : v ? 'on the ' + v.label + ' photo.' : '';
  };
  if (!t) {
    if (watch.length) return 'Watch: ' + watch.join(', ') + '.' + (by || (K.already ? '' : ' Ticks itself.'));
    return ack ? (arrived(sim.S) ? '' : 'The jet is on its way.') + by : 'Ticks itself when the aircraft gets there.';
  }
  if (t === 'comms:ground') return touching ? 'On the radio menu.' : 'On the radio menu, key \\';
  if (t.startsWith('comms:')) return 'On the ' + (ac.menus[t.split(':')[1]]?.title || 'radio').replace(/\s*\(.*/, '') + ' menu' + (touching ? '.' : ', key A');
  if (t.startsWith('kb:')) return touching ? 'On the kneeboard.' : 'On the kneeboard, key Shift K';
  const c = controlOf(t) || gaugeOf(t);
  if (!c) return '';
  /* its switch is worked and the page has gone to what comes of it: say which dial that is */
  const dial = (looked || waited) && c.states && !inHand() && !(c.tray && K.wants()) && !viewsOf(c).includes(V.view) && lookIds(st).map(id => gaugeOf(id)).find(g => viewsOf(g).length);
  if (dial) return 'Watch: ' + nameHere(dial.id) + ', ' + place(dial) + (K.already || ack ? '' : ' Ticks itself.') + by;
  if (c.tray) { const g = V.grips.of(c.id); return g ? `On the ${g.name.toLowerCase()}, under the photo.` : 'Not in the photos: use the levers under them.'; }
  if (c.states || K.already) return place(c).replace(/^on/, 'On') + by;
  return [nameHere(t), place(c)].filter(Boolean).join(', ').replace(/^on/, 'On') + (ack ? '' : ' Ticks itself.') + by;
};

/* What to do to it, in words: see howto.js. Not said when you are testing yourself. */
K.howTo = () => (V.guided ? howTo(K, { touch: touching, tap: tapDir, knob: c => !(V.levers.find(l => l.c === c) || { spots: [] }).spots.length }) : K.astray() ? 'You moved this.' : '');
/* A switch you have knocked out is said aloud too: nothing the keyboard is on has changed. */
const aloud = document.body.appendChild(el('div', 'sr'));
aloud.setAttribute('role', 'status');
let strayWas = '';
function sayStray() {
  const name = K.completed ? '' : K.lost();
  if (name === strayWas) return;
  put(aloud, name ? 'Put this back: ' + name + '. ' + K.howTo() : 'Back in place.');
  strayWas = name;
}

/* The step's buttons sit on the step, so a press must not also count as a tap on it. */
const press = (id, fn) => { $(id).onclick = e => { e.stopPropagation(); fn(e); }; };
press('#btnHint', e => hint(e.detail === 0));          // no detail: pressed with a key
press('#btnNext', () => whatNext());
/* One of these that has only just turned into something else is not what was aimed at. */
const settled = e => !e.detail || performance.now() - stepbarAt >= LAND;
press('#btnOk',   e => { if (settled(e)) K.confirm(); });
/* While a step that is done is still on show, Skip is past that one and not the next. */
press('#btnSkip', () => { if (document.body.classList.contains('did')) settle(); else { seenIt(); K.skip(); } });
$('#btnReset').onclick = () => {
  openAgain(false);
  hardReset();
  toast({ landing:'Back to the start of the approach.', startup:'Cold and dark.' }
        [current && current.meta.phase] || 'Back to the start.', 'good');
};
$('#btnScramble').onclick = () => {
  openAgain(false);
  hardReset();
  const n = K.scramble();
  toast(n ? 'Some switches are in the wrong position. Check the cockpit before you start.'
          : 'Nothing here can be left wrong.', 'radio');
};
const setRail = open => {
  document.body.classList.toggle('rail-open', open);
};
// three separate targets: the text and the chevron open the sheet, Show me does not
const toggleRail = () => setRail(!document.body.classList.contains('rail-open'));
$('#stepbarOpen').onclick = toggleRail;
$('#stepbarC').onclick    = toggleRail;
$('#stepbarShow').onclick = e => {
  e.stopPropagation();
  if (!settled(e)) return;
  K.completed ? whatNext() : stepbarFlown ? K.confirm() : hint(e.detail === 0);
};
$('#railgrab').onclick = () => setRail(false);

// swipe the handle down to dismiss
{
  let y0 = null;
  const grab = $('#railgrab');
  grab.addEventListener('pointerdown', e => { y0 = e.clientY; });
  grab.addEventListener('pointermove', e => {
    if (y0 !== null && e.clientY - y0 > 40) { setRail(false); y0 = null; }
  });
  grab.addEventListener('pointerup', () => { y0 = null; });
  grab.addEventListener('pointercancel', () => { y0 = null; });
}
$('#btnMenu').onclick = () => { menu.entry = ownEntry; menu.open('procs'); };
$('#btnKnee').onclick = () => { setRail(false); KB.toggle(); };
$('#btnRadio').onclick = () => { setRail(false); toggleComms(commsFor()); };
$('#btnEdit').onclick = () => { openView(false); closeComms(); V.setEdit(true); };
$('#edDone').onclick  = () => V.setEdit(false);
$('#edCopy').onclick  = () => V.copyLayout();
$('#done').addEventListener('click', e => {
  if (e.detail && performance.now() - cardAt < LAND) { e.stopPropagation(); e.preventDefault(); }
}, true);
$('#doneStay').onclick  = () => finishCard(false);
$('#doneAgain').onclick = () => { finishCard(false); $('#btnReset').click(); };

/* ---------------- radio menus ---------------- */
let commsMenu = null, commsPath = 0, commsPage = 'root', commsStep = -1, commsUp = 0;

/* A row with `when` is only there while that holds: what can be said now, and not what comes later. */
const rowsOf = rows => rows.filter(r => !r.when || r.when(sim.S));

/* The crew you can talk to from this seat, and the one the step is waiting for. */
const crewMenus = () => Object.keys(ac.menus)
  .filter(m => m === 'ground' || m === (crew === 'rio' ? 'pilot' : ac.menus.jester ? 'jester' : 'pilot'));
const commsFor = () => {
  const t = K.target() || '';
  return t.startsWith('comms:') ? t.split(':')[1] : 'ground';
};
/* 'Ground Crew  ( \\ )' is a name with its key after it */
const crewName = m => ac.menus[m].title.replace(/\s*\(.*/, '');

/* The keys the step's note gives, in order: F8, then F2, then F1. The next one is
   picked out in the menu, the same way the next switch is in the cockpit. */
const saidKeys = menu => {
  const st = K.current(), t = K.target() || '';
  if (!V.guided || !st || t !== 'comms:' + menu || K.idle()) return [];
  const said = ((st.key || '') + ' ' + (st.key ? '' : st.note || '')).match(/\bF\d{1,2}\b|\bC\+\d+/g);
  const works = foundKeys(menu, st);
  return works.length ? works : said || [];
};

/* Better than the note, which may name two calls: find the one that settles the
   step by making each of them on a copy of the aircraft, as wants() does with a
   switch. */
let foundAt = '', found = [];
function foundKeys(menu, st) {
  /* it may not be the step's own call, but one that has to come `first`: a lock that is gone, or a switch in the other seat */
  const here = 'comms:' + menu, pre = !!st.first && st.first(sim.S) === here;
  const at = K.procedure.meta.id + K.curStep + menu + pre;
  if (foundAt === at) return found;
  foundAt = at; found = [];
  const m = ac.menus[menu], seen = [], calls = [], todo = [['root', []]];
  const settles = (acts, ticks = 80) => {
    try {
      const copy = { ...sim, S: structuredClone(sim.S), listeners: [], emit() {} };
      const now = K.target();
      acts.forEach(a => ac.radio(copy, a));
      for (let i = 0; i < ticks; i++) {
        if (pre && st.first(copy.S) !== here) return true;
        if (st.done && st.done(copy.S) || !st.done && typeof st.tgt === 'function' && st.tgt(copy.S) !== now) return true;
        copy.tick(0.25);
      }
    } catch (e) { /* not this one */ }
    return false;
  };
  if ((st.done || pre) && settles([])) return found;                      // it comes about by itself
  while (todo.length) {
    const [page, keys] = todo.shift();
    if (!m[page] || seen.includes(page)) continue;
    seen.push(page);
    for (const r of rowsOf(m[page])) {
      if (r.act) calls.push([r.act, [...keys, r.k]]);
      if (r.go && !r.back) todo.push([r.go, [...keys, r.k]]);
    }
  }
  // one call, or else the first of two
  const one = calls.find(([a]) => settles([a]))
    || calls.find(([a]) => calls.some(([b]) => b !== a && settles([a, b], 4)));
  return found = one ? one[1] : [];
}

/* how many keys from the root of a menu it is to a page of it */
function depthOf(m, page) {
  for (let seen = ['root'], depth = 0; seen.length && depth < 9; depth++) {
    if (seen.includes(page)) return depth;
    seen = seen.flatMap(p => (m[p] || []).filter(r => r.go && !r.back).map(r => r.go));
  }
  return 0;
}
/* A menu with `at` opens on the page that names: in the middle of a talk, where the talk has got to. */
function openComms(menu, page) {
  const m = ac.menus[menu];
  if (!m) return;
  page ||= m.at && m.at(sim.S) || 'root';
  if (!Array.isArray(m[page])) page = 'root';
  commsPath = depthOf(m, page);
  commsMenu = menu; commsPage = page; commsStep = K.curStep;
  $('#commsTitle').textContent = 'Radio menu';
  const tabs = $('#commsTabs');
  tabs.innerHTML = '';
  crewMenus().forEach(id => {
    const b = el('button', 'ctab' + (id === menu ? ' on' : ''));
    b.textContent = crewName(id);
    b.setAttribute('aria-pressed', String(id === menu));
    b.onclick = () => openComms(id);
    tabs.appendChild(b);
  });
  const next = saidKeys(menu)[commsPath];
  const body = $('#commsBody');
  body.innerHTML = '';
  rowsOf(m[page]).forEach(item => {
    const r = el('button', 'row' + (item.back ? ' back' : '') + (item.k === next ? ' next' : ''));
    r.innerHTML = `<kbd>${item.k}</kbd><span>${item.t}</span>${item.go && !item.back ? '<i aria-hidden="true">›</i>' : ''}`;
    r.onclick = () => {
      if (item.act) {
        ac.radio(sim, item.act); foundAt = '';
        /* `stay`: there is more to say to him, and the menu waits for it */
        if (item.stay && rowsOf(m[page]).some(q => !q.back)) openComms(menu, page); else closeComms();
      }
      else if (item.go) openComms(menu, item.go);
    };
    body.appendChild(r);
  });
  $('#comms').classList.add('open');
  body.querySelector('.next')?.scrollIntoView({ block: 'nearest' });      // on a phone held sideways it can be below the edge
}
/* Opened while the step was still waiting for a call: the row lights up once it has come. */
function commsLater() {
  /* a switch in the cockpit has called it up: S.menuUp is when */
  const up = sim.S.menuUp || 0;
  if (up !== commsUp) { commsUp = up; if (up && sim.S.t - up < 1) { openComms('ground'); return; } }
  if (commsMenu && commsPage !== 'root' && K.curStep !== commsStep) {
    if (rowsOf(ac.menus[commsMenu][commsPage]).every(r => r.back)) closeComms(); else openComms(commsMenu, commsPage);
  }
  const idle = K.idle();
  if (idle === commsIdle) return;
  commsIdle = idle;
  if (commsMenu && commsPath === 0) openComms(commsMenu, commsPage);
}
let commsIdle = false;
function closeComms() { $('#comms').classList.remove('open'); commsMenu = null; }
function toggleComms(menu) {
  if ($('#comms').classList.contains('open') && commsMenu === menu) closeComms();
  else openComms(menu);
}
$('#commsClose').onclick = () => closeComms();

/* While a radio menu is open its printed keys pick from it. C+3 is Ctrl+3 in
   the sim, but a browser tends to keep that for its own tabs, so a plain 3 does
   as well. True if the key was the menu's to deal with. */
function commsKey(e) {
  if (!$('#comms').classList.contains('open')) return false;
  const want = /^[1-9]$/.test(e.key) ? 'C+' + e.key : e.key;
  const row = [...document.querySelectorAll('#commsBody .row')]
    .find(r => r.querySelector('kbd').textContent === want);
  if (row) row.click();
  if (!row && !/^F\d+$/.test(e.key)) return false;   // F5 must not reload mid-call either way
  e.preventDefault();
  return true;
}

/* Every cockpit shortcut. M is not here: it only mutes, and lives with the
   sound panel above. */
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (menu.isOpen) {
    if (e.key === 'Escape' && menu.running) menu.close();
    return;
  }
  if (!$('#helppanel').hidden) { if (e.key === 'Escape' || e.key === '?') setHelp(false); return; }
  if (!$('#done').classList.contains('gone')) { if (e.key === 'Escape') finishCard(false); return; }
  if (commsKey(e)) return;
  // Ctrl+F and the rest belong to the browser; AltGr is how some layouts type a backslash
  if ((e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState('AltGraph')) return;
  const k = e.key.toLowerCase();
  if (k === '\\') { e.preventDefault(); toggleComms('ground'); }
  else if (k === 'a') toggleComms(ac.menus.jester ? 'jester' : 'pilot');
  else if (k === 'h') hint(true);
  else if (k === 'escape') { shutPops(); closeComms(); KB.toggle(false); V.setEdit(false); setRail(false); }
  else if ((k === 'arrowleft' || k === 'arrowright') && e.target.matches && e.target.matches('.tab')) {
    const seat = [...document.querySelectorAll('.tab:not(.away)')], i = seat.indexOf(e.target);
    seat[(i + (k === 'arrowleft' ? -1 : 1) + seat.length) % seat.length].focus();
  }
  else if (k === '?') setHelp(true);
  else if (k === 'l') setLabels(!V.labels);
  else if (k === 'g') setGuided(!V.guided);
  else if (k === 'd') setData(document.body.classList.contains('nodata'));
  else if (k === 't') setRate(sim.S.rate === 1 ? 4 : sim.S.rate === 4 ? 16 : 1);
  else if (k === 'enter' && !(e.target.closest && e.target.closest('button, a, input'))) K.confirm();
  else if (k === 'k' && e.shiftKey) { e.preventDefault(); KB.toggle(); }
  else if (k === '[') KB.step(-1);
  else if (k === ']') KB.step(1);
  else if (k === 'f') V.fit();
  else if (/^[1-9]$/.test(k)) {
    const v = ac.views.filter(v => v.crew === crew)[+k - 1];
    if (v) showView(v.id);
  }
});

/* ---------------- the stick ----------------
   Behind somebody with the gun (S.fight.chase, kit/fight.js) the aiming can be done by hand: the pad in the
   corner, or the arrow keys, with Space for the trigger (S.fight.trigger names the control). Whoever leaves it alone is flown by the trainer. */
const fly = { x: 0, y: 0, keys: new Set(), pad: null, fire: false, tap: false, was: false, in: 0, all: false, up: false, told: false, since: 0 };
const ARROWS = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };        // down is pull, as on the real one
const windows = new Set(ac.gauges.filter(g => g.name === 'OUTSIDE').map(g => g.view));             // the photos he can be seen from
const chasing = () => !menu.isOpen && !!(sim.S.fight && sim.S.fight.chase) && windows.has(V.view);
const elsewhere = e => !!(e.target.closest && e.target.closest('button, a, input, [role=tab], #comms, #rail, #dock'));
window.addEventListener('keydown', e => {
  if (!chasing() || e.ctrlKey || e.metaKey || e.altKey || !$('#helppanel').hidden || elsewhere(e)) return;
  const k = e.key.toLowerCase();
  if (ARROWS[k]) { fly.keys.add(k); e.preventDefault(); e.stopImmediatePropagation(); }
  else if (k === ' ' && sim.S.fight.trigger) { fly.tap ||= !fly.fire; fly.fire = true; e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
window.addEventListener('keyup', e => { fly.keys.delete(e.key.toLowerCase()); if (e.key === ' ') fly.fire = false; }, true);
window.addEventListener('blur', () => { fly.keys.clear(); fly.fire = false; fly.pad = null; });
{
  const pad = $('#flypad'), at = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); fly.pad = [x / l, y / l]; };
  pad.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); pad.setPointerCapture(e.pointerId); pad.focus({ preventScroll: true }); at(e); });
  pad.addEventListener('pointermove', e => { if (fly.pad) at(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => pad.addEventListener(t, () => { fly.pad = null; }));
  const shoot = $('#flyfire'), hold = on => { fly.fire = on; if (on) fly.tap = true; shoot.classList.toggle('on', on); };
  shoot.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); shoot.setPointerCapture(e.pointerId); hold(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => shoot.addEventListener(t, () => hold(false)));
}
/* no longer behind him, or he looks elsewhere: nobody holds the stick, and it goes back to the middle */
function handsOff() { unhold(); fly.keys.clear(); fly.fire = fly.tap = false; fly.pad = null; fly.x = fly.y = 0; const T = sim.S.fight && sim.S.fight.stick; if (T) T.x = T.y = 0; }
/* the press of a button that wants to be held, off again */
function unhold() { fly.since = 0; $('#flyfire').classList.remove('held'); }
function flyFrame(dt) {
  const on = chasing();
  if (on !== fly.up) { fly.up = on; $('#flystick').classList.toggle('gone', !on); $('#flyfire').classList.toggle('gone', !sim.S.fight?.trigger); if (!on) handsOff(); else if (!fly.told) { fly.told = true; $('#flysays').classList.add('new'); setTimeout(() => $('#flysays').classList.remove('new'), 8000); } }
  if (!on) return;
  /* a tap that is over before the frame comes round counts all the same. `once`: what one press lets go, a bomb, goes once however long it is held; it is the word on the button */
  const F = sim.S.fight, fire = fly.fire || fly.tap, want = fly.pad || [...fly.keys].reduce((a, k) => [a[0] + ARROWS[k][0], a[1] + ARROWS[k][1]], [0, 0]), ease = fly.pad ? 1 : Math.min(1, dt * 7);
  fly.tap = false; put($('#flyfire'), F.once || 'Fire'); put($('#flykey'), F.held ? 'is the release button: hold it' : F.once ? 'is the release button' : 'is the trigger'); if (F.once !== fly.once) { fly.once = F.once; $('#flyfire').setAttribute('aria-label', F.held ? 'Weapon release. Keep it pressed until it goes' : F.once === 'Hold' ? 'Weapon release. One press holds it, a second one lets go' : F.once ? 'Weapon release. One press' : 'Trigger. Hold it down to keep firing'); }
  $('#flyfire').classList.toggle('cue', !K.completed && K.target() === F.trigger && !K.idle());
  fly.x += (want[0] - fly.x) * ease; fly.y += (want[1] - fly.y) * ease;
  for (const k of ['x', 'y']) if (Math.abs(fly[k]) < .02) fly[k] = 0;
  F.stick.x = fly.x; F.stick.y = fly.y;
  $('#flyknob').style.transform = `translate(${fly.x * 34}px,${fly.y * 34}px)`;
  $('#flystick').classList.toggle('on', F.stick.idle < 2.5);
  /* A trigger with a detent on the way goes there first, and all the way with the next squeeze. At once if that is what the step asks for; and whoever keeps it there goes on firing */
  const at = () => sim.S.sw[F.trigger], end = controlOf(F.trigger)?.states.at(-1), fresh = fire && !fly.was;
  if (F.held && F.once) {
    /* A button the jet only answers to when it is held: the bar under it fills, and it goes when that is full. It may be held down and the nose moved */
    const secs = holdOf(controlOf(F.trigger), sim.S), now = performance.now();
    if (fresh && at() !== end) { fly.since = now; $('#flyfire').style.setProperty('--hold', secs + 's'); $('#flyfire').classList.add('held'); }
    else if (fly.since && !fire) { unhold(); toast('Too short: keep it pressed until the bar is full, and it goes.', 'bad'); }
    else if (fly.since && now - fly.since >= secs * 1000) { unhold(); K.hurry(); sim.click(F.trigger, 1); }
  } else if (fire && at() !== end && (fresh || !F.once && (fly.all || at() === 'out'))) {
    const through = fly.all || fresh && K.target() === F.trigger && K.wants()?.to === end;
    K.hurry(); sim.click(F.trigger, 1); if (through && at() !== end) sim.click(F.trigger, 1);
    fly.in = performance.now();
  } else if (fresh && F.once && at() === end && performance.now() - fly.in > 400) sim.click(F.trigger, 1);      // still in, for the computer has not let go yet: a second press lets go of it, as on the picture of the stick. A double click is one press
  fly.all = fire && (fly.all || at() === end); fly.was = fire;
}

/* ---------------- frame loop ---------------- */
K.build();
setGuided(true);
setData(recall('data-line') !== '0');
menu.mount();
/* Arriving with ?proc= means we have just reloaded to change aircraft: go
   straight to the procedure the pilot picked, rather than making them find it
   again in a hangar they have already been through. */
const arrival = new URLSearchParams(location.search);
const wanted = ac.procedures.find(p => p.meta.id === arrival.get('proc'));
if (wanted) startProcedure(wanted);
// a link that names only the aircraft, from its landing page, has still picked one
else menu.open(arrival.get('aircraft') === ac.id ? 'procs' : undefined);
let last = performance.now();
let lastStepLabel = '';
let lastCue = null, stepbarFlown = false, stepbarAt = 0, barStep = -1, barWas = {};
document.fonts?.ready.then(() => { barWas = {}; layout(); });   // measured again in the real lettering

/* On this photo but out of sight, the ring would be too: show the whole of it. Under a
   button or a message, it only has to move clear. */
function seeCue(c) {
  if (!V.guided || !c || c.tray || c.peek || !viewsOf(c).includes(V.view)) return;
  const g = pageOf(c); if (g && !(V.onScreen(V.at(c)) && V.inFrame(g) && Math.min(g.w, g.h) * V.zoom > .65 * Math.min(nearOf(g), innerWidth))) { framePage(c); return; }
  if (V.onScreen(V.at(c))) return;
  if (!V.inFrame(V.at(c))) V.reset(true);
  if (!V.onScreen(V.at(c))) V.bring(V.at(c));
}
/* The cue has moved on. If the switch is on another photo its tab says so, and
   if it is a lever folded away, the levers come out for it. */
function cueMoved(tgt) {
  const c = tgt && controlOf(tgt) || gaugeOf(tgt);
  // first, or the photo is lifted clear of a panel that is about to go
  if (!docked && !(V.guided && c && c.tray)) V.shutTray(true);
  seeCue(c);
  // one you have knocked out is somewhere you were, not somewhere you are being led
  if (V.guided && c && !c.tray && K.astray() && !viewsOf(c).includes(V.view)) frameSwitch(c);
  if (c && KB.open) KB.clear([c, ...[].concat(K.current().ctx || []).map(gaugeOf)].filter(Boolean).map(r => V.nodes[r.id] || V.gnodes[r.id]), true);
  if (!V.guided || !c || !c.tray) return;
  if (!docked && chasing() && c.id === sim.S.fight.trigger) { V.shutTray(true); return; }      // the Fire button is beside the stick, and the levers would cover him
  /* A way out of a mistake can need a lever nobody thought this procedure had. */
  if (!V.nodes['tray:' + c.id]) V.buildTray(K.touches().add(c.id));
  V.showTab(V.nodes['tray:' + c.id]);
  V.shutTray(false);
  V.nodes['tray:' + c.id]?.scrollIntoView({ block:'center', inline:'center' });
  besideLevers(K.current());
}
/* A lever is worked by what it does on a display: that has to be in the picture with it. */
function besideLevers(st) {
  if (K.astray() || !V.tray) return;
  const all = lookIds(st).map(id => gaugeOf(id)).filter(r => viewsOf(r).length);
  if (!all.length) return;
  if (!all.some(r => viewsOf(r).includes(V.view))) V.setView(viewsOf(all[0])[0]);
  let rects = all.filter(r => viewsOf(r).includes(V.view));
  /* `close` on a display: it comes nearer for its levers too, and does not stay as small as it is in the whole photo */
  if (rects.every(r => V.onScreen(r) && (!smallScreen() || readable(r, V.zoom)) && !((typeof r.close === 'function' ? r.close(sim.S) : r.close) && r.h * V.zoom < nearOf(r) * .6))) return;
  /* the first ones first, as many as can be read there without the photo having to make way */
  const fits = l => { const at = V.clearOf(l, closeTo(l), EDGE); return !at.bare && l.every(r => readable(r, at.zoom)); };
  while (rects.length > 1 && !fits(rects)) rects = rects.slice(0, -1);
  V.frameClear(rects, closeTo(rects), EDGE);
}
/* A new step. What it is read from comes into view by itself, and again once you
   have worked its switch, if it has one: the result is what there is to see. While
   it waits for the jet, that is what to watch, and the switch comes after. */
function stepMoved() {
  const st = K.current(), sw = K.target() || '', waits = !!K.waiting(st);
  if (K.curStep !== lastStep) {
    lastStep = K.curStep;
    V.keep = [].concat(st.ctx || [], st.look || []);
    looked = waited = false; shownAt = -1;
    clearCard();                         // this one's card may be longer
    // nothing to work here: let go of the last switch, or Enter for Done would work that
    const on = document.activeElement;
    if (st.ack && !controlOf(sw) && on && on._works) on.blur();
  }
  if (K.astray()) { looked = waited = false; return; }        // that first, and then all of it again
  /* right already, and somewhere else: you are shown where it is before the list moves on */
  if (K.already && shownAt !== K.curStep) {
    shownAt = K.curStep;
    const c = controlOf(sw);
    if (V.guided && c && !c.tray && !viewsOf(c).includes(V.view)) frameSwitch(c, st);
  }
  /* pressed until a figure is right: on a phone that figure is in the picture with the switch from the start, where the sheet says `together` */
  if (shownAt !== K.curStep && st.together && !waits && V.guided && smallScreen() && inHand()) { shownAt = K.curStep; lookAt(st, controlOf(sw)); }
  if (waits !== waited && lookIds(st).length) {
    waited = waits;
    const c = controlOf(sw);
    if (waits) lookAt(st, c);
    else if (c && c.tray) cueMoved(sw);
    else if (V.guided && inHand()) frameSwitch(c, st);
  }
  if (waits || looked || !lookIds(st).length || inHand()) return;
  // the levers are out and one of them is wanted: they stay until it has been moved, and one that comes back by itself may be wanted again
  const lever = controlOf(sw) || {};
  if (!docked && lever.tray && V.tray && !V.tray.classList.contains('shut') && (K.wants() || lever.kind === 'push' || lever.spring)) return;
  looked = true;
  lookAt(st);
}
const noteHand = sw => { if (sw && !handWas.startsWith(sw + ' ')) handWas = sw + ' ' + sim.S.sw[sw]; };
const moveOn = tgt => {
  if (tgt === lastCue && (menu.isOpen || K.completed || K.curStep === lastStep)) return;
  lastCue = tgt;
  cueMoved(tgt);
};
/* A switch that takes several presses can travel out of sight between them, as a
   canopy handle does. The view goes after it. And the figures under the photo take a
   moment to come at the start: with them the photo gets lower. */
let cueSpot = '';
const followCue = tgt => {
  const c = tgt && controlOf(tgt), b = c && !c.tray && V.at(c);
  const now = b ? [tgt, b.x, b.y, stage.clientHeight].join() : '';
  if (now === cueSpot) return;
  const same = cueSpot.startsWith(tgt + ',');
  cueSpot = now;
  if (same) seeCue(c);
};
let tabsWas = '';
const paintTabs = tgt => {
  const now = [tgt, V.view, V.guided].join();
  if (now === tabsWas) return;
  tabsWas = now;
  const c = V.guided && tgt && (controlOf(tgt) || gaugeOf(tgt));
  const on = !c ? [] : viewsOf(c);
  const here = on.includes(V.view);
  document.querySelectorAll('.tab').forEach(b => {
    const want = !here && on.includes(b.dataset.view);
    b.classList.toggle('want', want);
    b.setAttribute('aria-pressed', String(b.dataset.view === V.view));
    const says = b.querySelector('.sr');
    if (says) says.textContent = want ? ', the next switch is here' : '';
  });
  tabInSight(document.querySelector('.tab.want') || document.querySelector('.tab.on'));
};
/* The second line of the bar on a phone: what it is waiting for, that it was right
   already, what to do, and what has been typed so far on a readout out of sight. */
function barSays(st) {
  if (!smallScreen() || K.completed || !st) return '';
  const wait = K.waiting(st);
  if (wait) return wait;
  if (K.already) return st.look && !(controlOf(K.target()) || {}).states ? 'Nothing to press: read it.' : 'Already right. Tap it to say so.';
  const c = controlOf(K.target()), id = c && [].concat(st.ctx || [], c.ctx || []).find(i => (gaugeOf(i) || {}).read);
  const g = id && gaugeOf(id), typed = g && c.kind === 'push' && !(viewsOf(g).includes(V.view) && V.onScreen(g)) && /\bentering (.+)/.exec(g.read(sim.S));
  const how = K.howTo().replace(/^You moved this\. (?=.)/, '');      // the line above it says to put it back
  return [how, typed && 'So far: ' + typed[1]].filter(Boolean).join(' ') || (st.ack || !c ? '' : K.whereIs().replace(/ Ticks itself\.$/, ''));
}
/* The bar at the foot of a phone. */
function paintBar() {
  const cur = K.current();
  const stepN = cur && !K.completed ? String(cur.n ?? '') : '';
  /* Done where Done is what the step needs: at once if there is nothing to be
     shown, or else once you have been shown it. */
  const flown = !!(K.flown() && (!K.target() || shown === K.curStep)) || !!(K.already && !K.completed);
  if (flown !== stepbarFlown || K.curStep !== barStep) stepbarAt = performance.now();
  barStep = K.curStep;
  stepbarFlown = flown;
  put($('#stepbarShow'), K.completed ? 'What next' : flown ? $('#btnOk').textContent : 'Show me');
  const out = K.completed ? '' : K.lost();
  const stepT = out ? 'Put back: ' + out : K.completed ? (K.skips ? 'End of the checklist' : 'Complete') : (cur ? glue(cur.t.replace(/<[^>]+>/g, '')) : '—');
  $('#stepbar').classList.toggle('waits', !K.completed && !!K.waiting(cur));
  $('#stepbar').classList.toggle('idle', K.idle());                 // nothing to press: the button does not ask for it either, as in the list
  const stepLabel = `Current step: ${[stepN, stepT].filter(Boolean).join(" ")}. Open the checklist`;
  if (stepLabel !== lastStepLabel) {   /* name carries the visible text (WCAG 2.5.3) */
    lastStepLabel = stepLabel;
    $('#stepbarN').textContent = stepN;
    $('#stepbarT').textContent = stepT;
    $('#stepbarOpen').setAttribute('aria-label', stepLabel);
  }
  const how = $('#stepbarHow'), says = barSays(cur), room = [window.innerWidth, stepN, $('#stepbarShow').textContent].join();
  if (says !== barWas.says || room !== barWas.room) {
    barWas = { says, room };
    put(how, says);
    // what to do is worth more than the name of the step: it gets the second line if it needs one
    $('#stepbar').classList.toggle('long', false);
    $('#stepbar').classList.toggle('long', how.scrollWidth > how.clientWidth);
  }
}
let did = false;                      // the switch that did it is still being looked at
function frame(now) {
  requestAnimationFrame(frame);    // first, so one bad frame cannot be the last
  const dt = Math.max(0, now - last) / 1000;      // the first frame can be stamped a hair before the script ran
  last = now;
  flyFrame(dt);
  if (!menu.isOpen) {              // the run waits while you are in the menu
    sim.tick(dt);
    K.paused = looking() || fingers.size > 0;      // nothing counts down while you are looking at something else
    K.check(Math.min(0.25, dt));   // real seconds, for the flown-step dwell
  }
  const tgt = K.completed ? null : K.target();        // finished: nothing left to point at
  if (seeing && !looking()) seenIt();
  const still = !!seeing || fingers.size > 0;
  if (!still) { moveOn(tgt); followCue(tgt); }
  if (!menu.isOpen) {              // it covers all of this
    noteHand(tgt);
    if (!K.completed && !still) stepMoved();
    const w = V.want = V.guided && !K.completed && !K.waiting(K.current()) ? K.wants() : null;
    const c = w && w.dir && controlOf(tgt);
    if (seeing && !seeing.got && seeing.list === K.procedure) seeing.right = wentRight();
    did = !!seeing && seeing.got;
    tapWant(!did && c && !c.tray && !c.stack ? w.dir : 0);
    document.body.classList.toggle('did', did);
    V.did = seeing && seeing.right ? seeing.id : null;
    V.fine = K.already;                                    // right before you came: green from the start
    if (did) V.want = null;
    V.render(did || isMenuTarget(tgt) || K.idle() ? null : tgt);
    V.paintTray();
    paintTabs(tgt);
  }
  if (!did) K.render();            // the words stay with the switch, and go on when it does
  else K.sayDone();
  if (!menu.isOpen) { sayStray(); commsLater(); }

  const S = sim.S;
  stripCells.forEach(c => {
    const now = c.read(S) + (c.ins ? insLeft(S) : '');
    if (now !== c.was) c.node.textContent = c.was = now;
  });
  if (!did) paintBar();
  else put($('#stepbarHow'), barWas.says = 'Done');
  // the cautions themselves where the jet keeps them, and not the lamps, which a test lights
  const lit = cautionLamps.filter(c => (S.warn || S.caution)[c.id]);
  const litNow = cautionRoom + ' ' + lit.map(c => c.id).join();
  if (litNow !== cautionWas) {
    cautionWas = litNow;
    cautionLamps.forEach(c => c.node.classList.toggle('on', lit.indexOf(c) >= 0 && lit.indexOf(c) < cautionRoom));
    cautionNone.classList.toggle('gone', lit.length > 0);
    cautionMore.classList.toggle('gone', lit.length <= cautionRoom);
    cautionMore.textContent = '+' + (lit.length - cautionRoom) + ' more';
    cautionCell.title = lit.map(c => c.label).join(', ');
    $('#cautionlist').textContent = lit.map(c => c.label).join(', ');
  }

  /* The engines and all the rest of the jet: nothing cold and dark, and nothing
     behind the menu, where it stands still. */
  if (A.on) A.engines(menu.isOpen ? null : soundState(ac, S));

  // the Sidewinder seeker, if one is looking
  A.growl(!menu.isOpen && ac.seeker ? ac.seeker(S) : null);
  A.gun(!menu.isOpen && S.fight && S.fight.gun.on ? S.fight.gun.rate || 100 : 0);
}
requestAnimationFrame(frame);

P.onCounts(() => { if (menu.isOpen) menu.render(); });
P.start();

/* Offline support, so it keeps working with no signal and can be installed to a
   home screen. Only over https or localhost — a file:// open has no worker. */
try {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // .catch only handles a rejection; in a sandboxed frame this throws outright
    navigator.serviceWorker.register('./sw.js').catch(() => {});

    /* The worker no longer downloads every cockpit photo at install. Once this
       page has finished loading and sat quiet for a while, hand it the rest of
       this jet's photos, in the format this browser picked for the first one, and the
       switches and needles cut from them, so every view still works with no
       signal. Skipped under Save-Data. */
    const warm = () => {
      if (navigator.connection && navigator.connection.saveData) return;
      const first = V.imgs[ac.views[0].id];
      const webp = /\.webp$/.test((first && first.currentSrc) || '');
      const urls = [{ module: ac }]                          // not every jet's: that would be tens of megabytes
        .flatMap(c => c.module.views.flatMap(v => [v.src, v.altSrc])
          .concat(Object.values(c.module.parts || {}).map(p => p.src),
                  [...new Set(c.module.gauges.map(g => g.art && g.art.src))]))
        .filter(Boolean)
        .map(s => (webp && webpOf(s)) || s)
        .concat(Object.values(LINES[ac.id] || {}));                // and what its crew say
      navigator.serviceWorker.ready
        .then(r => r.active && r.active.postMessage({ warm: urls }))
        .catch(() => {});
    };
    const later = () => setTimeout(warm, 15000);
    if (document.readyState === 'complete') later();
    else addEventListener('load', later, { once: true });
  }
} catch (e) { /* no worker here, and that is fine */ }
