/* Boots the actual application against a minimal fake DOM. It will not tell you
   whether anything *looks* right, but it does catch the whole class of bugs a
   browser would throw on load: missing exports, missing element ids, bad
   selectors, top-level exceptions and anything that dies in the first frames. */

const listeners = [];
let rafQueue = [];

/* a canvas that only counts what is drawn on it */
const pen = node => new Proxy({ canvas: node }, {
  get: (t, k) => k in t ? t[k] : /^(fill|stroke|drawImage|fillRect)$/.test(k) ? () => { node.strokes++; }
    : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === 'measureText' ? s => ({ width: String(s).length * 6 }) : () => {},
  set: (t, k, v) => { t[k] = v; return true; } });

function makeEl(tag = 'div') {
  const kids = [];
  const node = {
    tagName: tag.toUpperCase(),
    children: kids, childNodes: kids,
    style: new Proxy({ cssText: '' }, { get:(t,k)=>t[k] ?? '', set:(t,k,v)=>(t[k]=v, true) }),
    dataset: {},
    _classes: new Set(),
    textContent: '', title: '', src: '', alt: '', value: '',
    _virtual: [],
    classList: {
      add: c => node._classes.add(c),
      remove: c => node._classes.delete(c),
      contains: c => node._classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) throw new Error(
          'classList.toggle("' + c + '") called without an explicit boolean — ' +
          'that flips every frame. Pass a real boolean.');
        force ? node._classes.add(c) : node._classes.delete(c);
        return force;
      },
    },
    appendChild(c) { kids.push(c); c.parentNode = node; return c; },
    insertBefore(c) { kids.unshift(c); c.parentNode = node; return c; },
    removeChild(c) { const i = kids.indexOf(c); if (i >= 0) kids.splice(i, 1); return c; },
    remove() { node.parentNode?.removeChild(node); },
    addEventListener(t, f) { listeners.push([node, t, f]); },
    removeEventListener() {},
    _attrs: {},
    setAttribute(k, v) { node._attrs[k] = String(v); },
    getAttribute: k => node._attrs[k] ?? null,
    removeAttribute(k) { delete node._attrs[k]; },
    setPointerCapture() {}, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left:0, top:0, width:100, height:100 }),
    scrollIntoView() {},
    animate: () => ({ finished: Promise.resolve() }),
    width: 0, height: 0, strokes: 0,
    getContext: () => node._ctx ??= pen(node),
    querySelector: sel => node._find(sel)[0] ?? null,
    querySelectorAll: sel => node._find(sel),
    _find(sel) {
      const hit = [];
      const walk = n => {
        for (const c of [...n.children, ...n._virtual]) {
          if (matches(c, sel)) hit.push(c);
          walk(c);
        }
      };
      walk(node);
      return hit;
    },
    contains: n => n === node || node.children.some(c => c.contains(n)),
    closest: () => null,
    get firstChild() { return kids[0]; },
    get clientWidth() { return 1400; },
    get clientHeight() { return 800; },
    focus() {},
    click() { listeners.filter(([n,t]) => n === node && t === 'click').forEach(([,,f]) => f({ preventDefault(){}, stopPropagation(){} })); },
  };
  Object.defineProperty(node, 'className', {
    get: () => [...node._classes].join(' '),
    set: v => { node._classes = new Set(String(v).split(/\s+/).filter(Boolean)); },
  });
  Object.defineProperty(node, 'onclick', { set: f => node.addEventListener('click', f) });
  // innerHTML is parsed just far enough that querySelector can find the elements
  // the app builds as markup strings (the INS page, the checklist rows).
  Object.defineProperty(node, 'innerHTML', {
    get: () => node._html ?? '',
    set: v => {
      node._html = v;
      node._virtual = [];
      // a real browser drops appended children too; without this the shim keeps
      // stale nodes and anything counting elements gets the wrong answer
      node.children.length = 0;
      for (const m of String(v).matchAll(/<(\w+)([^>]*)>/g)) {
        const stub = makeEl(m[1]);
        const attrs = m[2];
        const cls = /class="([^"]*)"/.exec(attrs);
        if (cls) stub.className = cls[1];
        for (const d of attrs.matchAll(/data-([\w-]+)(?:="([^"]*)")?/g)) {
          stub.dataset[d[1].replace(/-(\w)/g, (_, c) => c.toUpperCase())] = d[2] ?? '';
        }
        node._virtual.push(stub);
      }
    },
  });
  return node;
}

function matches(n, sel) {
  return sel.split(',').some(s => {
    s = s.trim();
    if (s.startsWith('.')) return n._classes.has(s.slice(1));
    const attr = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(s);
    if (attr) {
      const key = attr[1].replace(/^data-/, '').replace(/-(\w)/g, (_, c) => c.toUpperCase());
      return attr[2] === undefined ? key in n.dataset : n.dataset[key] === attr[2];
    }
    return n.tagName === s.toUpperCase();
  });
}

import { readFileSync } from 'node:fs';

/* which jet, and which of its checklists if not the first: node tests/dom-smoke.js
   fa18c case1-landing. It is started straight into one, because behind the menu
   the cockpit is not drawn. */
const AC = process.argv[2] || 'f14b', PROC = process.argv[3];
const { byId: jet } = await import('../src/aircraft/registry.js');
const ac = jet(AC), first = ac.views[0].src;
const search = '?aircraft=' + ac.id + '&proc=' + (PROC || ac.procedures[0].meta.id);

/* An inline style always beats a stylesheet rule, so a `display` set inline can
   never be overridden by CSS. That is what stopped the tray collapsing. */
{
  const src = ['views.js', 'app.js', 'menu.js', 'kneecard.js', 'checklist.js']
    .map(f => readFileSync(new URL('../src/core/' + f, import.meta.url), 'utf8')).join('\n');
  const css = ['style.css', 'menu.css'].map(f => readFileSync(new URL('../src/core/' + f, import.meta.url), 'utf8')).join('\n');
  const bad = [];
  for (const m of css.matchAll(/([#.][\w-]+(?:\.[\w-]+)?[^{]*)\{[^}]*display\s*:[^;}]+/g)) {
    const sel = m[1].trim();
    const cls = sel.match(/\.([\w-]+)\s*$/);
    if (!cls) continue;
    // does the JS set display inline on an element carrying that class?
    const re = new RegExp("'" + cls[1] + "'[\\s\\S]{0,400}?cssText\\s*=\\s*'[^']*display:");
    if (re.test(src)) bad.push(sel);
  }
  if (bad.length) { console.log('  FAIL  CSS display rule can never win against an inline style: ' + bad.join(', ')); process.exit(1); }
  console.log('  PASS  no display rule is blocked by an inline style');
}

/* index.html is parsed just far enough to know which ids exist */
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
const dupes = [...new Set(ids.filter(i => ids.filter(j => j === i).length > 1))];
if (dupes.length) {
  console.log('  FAIL  duplicate ids in index.html: ' + dupes.join(', '));
  process.exit(1);
}
const byId = Object.fromEntries(ids.map(id => [id, makeEl()]));
byId.doneTitle.appendChild(makeEl('span'));             // its words sit before a second line in the page
const byAttr = { '[data-brand]': makeEl(), '[data-gate-sub]': makeEl() };
const registry = [];

const doc = {
  body: makeEl('body'),
  createElement: makeEl,
  querySelector(sel) {
    if (sel.startsWith('#')) return byId[sel.slice(1)] ?? null;
    if (byAttr[sel]) return byAttr[sel];
    return makeEl();
  },
  querySelectorAll(sel) {
    return registry.filter(n => sel.split(',').some(s => n._classes.has(s.trim().replace(/^\./, ''))));
  },
  addEventListener(t, f) { listeners.push([doc, t, f]); },
};
const origCreate = doc.createElement;
doc.createElement = tag => { const n = origCreate(tag); registry.push(n); return n; };

globalThis.document = doc;
globalThis.window = {
  addEventListener(t, f) { listeners.push([globalThis.window, t, f]); },
  location: { search },
};
globalThis.location = { search, protocol: 'http:' };
doc.readyState = 'complete';
globalThis.fetch = async () => { throw new Error('no network in the tests'); };
/* an offline worker, and the long wait before it is handed the photos cut short */
const handed = [], waiting = [];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
  clipboard: { writeText: async () => {} },
  serviceWorker: { register: async () => {}, ready: Promise.resolve({ active: { postMessage: m => handed.push(m) } }) } } });
const later = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms, ...a) => ms >= 5000 ? (waiting.push(fn), 0) : later(fn, ms, ...a);
let clock = 1000;
globalThis.performance = { now: () => clock };
globalThis.requestAnimationFrame = fn => { rafQueue.push(fn); return rafQueue.length; };
globalThis.URLSearchParams = URLSearchParams;

/* ------------------------------------------------------------------ run */
let failed = 0;
try {
  await import('../src/core/app.js');
} catch (e) {
  console.log('  FAIL  app.js threw on load: ' + e.message);
  failed++;
}

if (!failed) {
  console.log('  PASS  app boots against a fake DOM');

  /* The cockpit photos are 1920x1080 apiece. Only the one on screen may be
     fetched at boot; the rest wait until their tab is opened. */
  const photos = () => registry.filter(n => n.tagName === 'IMG' && ac.views.some(v => n.src === v.src || n.src === v.altSrc));
  const atBoot = photos().map(n => n.src);
  if (atBoot.length === 1 && atBoot[0] === first) {
    console.log('  PASS  only the first cockpit photo is fetched at boot');
  } else {
    console.log('  FAIL  cockpit photos fetched at boot: ' + (atBoot.join(', ') || 'none'));
    failed++;
  }
  const webp = registry.filter(n => n.tagName === 'SOURCE' && n.srcset);
  if (webp.length === 1 && webp[0].type === 'image/webp' &&
      webp[0].srcset === first.replace('.jpg', '.webp')) {
    console.log('  PASS  and it is offered as WebP first');
  } else {
    console.log('  FAIL  WebP sources at boot: ' + webp.map(n => n.srcset).join(', '));
    failed++;
  }

  waiting.splice(0).forEach(fn => fn());
  await new Promise(r => later(r, 0));
  const asked = new Set(handed.flatMap(m => m.warm || []));
  const unasked = ac.views.map(v => v.src).concat(Object.values(ac.parts).map(p => p.src), ac.gauges.map(g => g.art && g.art.src).filter(Boolean)).filter(f => !asked.has(f));
  if (asked.size && !unasked.length) console.log('  PASS  the worker is asked to keep the rest for offline (' + asked.size + ')');
  else { console.log('  FAIL  the worker is not asked to keep ' + (unasked.slice(0, 3).join(', ') || 'anything')); failed++; }

  /* Only the current view's controls get built, so rendering one view exercises
     a fraction of them. Walk every tab instead. */
  try {
    const tabs = doc.querySelectorAll('.tab');
    let drawn = 0;
    for (const v of ac.views) {
      const tab = tabs.find(t => t.dataset.view === v.id);
      if (tab) tab.click();
      const q = rafQueue; rafQueue = [];
      for (const fn of q) fn(performance.now());
      const there = new Set(registry.filter(n => n._classes.has('hs') || n._classes.has('gauge')).map(n => n.dataset.id));
      if (ac.gauges.filter(g => g.view === v.id).every(g => there.has(g.id))) drawn++;
    }
    if (drawn !== ac.views.length) throw new Error('only ' + drawn + ' of ' + ac.views.length + ' views have their instruments');
    console.log('  PASS  every view rendered, instruments and all (' + drawn + ')');
    const loaded = new Set(photos().map(n => n.src));
    const unloaded = ac.views.filter(v => !loaded.has(v.src)).map(v => v.id);
    if (unloaded.length) {
      console.log('  FAIL  views opened without their photo: ' + unloaded.join(', '));
      failed++;
    } else console.log('  PASS  each photo is fetched when its view is opened');
  } catch (e) {
    console.log('  FAIL  rendering a view threw: ' + e.message);
    console.log(e.stack.split('\n').slice(1, 4).join('\n'));
    failed++;
  }

  /* so many frames of the page, a sixtieth of a second apart */
  const say = (good, what, note = '') => { console.log((good ? '  PASS  ' : '  FAIL  ') + what + (note ? '  ' + note : '')); if (!good) failed++; };
  const frames = n => {
    for (let i = 0; i < n && rafQueue.length; i++) {
      const q = rafQueue; rafQueue = [];
      for (const fn of q) {
        try { fn(clock += 1000 / 60); }
        catch (e) { say(false, 'frame ' + i + ' threw: ' + e.message); console.log(e.stack.split('\n').slice(1, 5).join('\n')); return false; }
      }
    }
    return true;
  };
  if (frames(240)) say(true, '240 frames rendered with no exception');

  /* Built is not painted: go from photo to photo and look at every canvas. The ones
     left behind give their memory back, or a phone runs out of it. */
  const insts = () => registry.filter(n => n._classes.has('inst'));
  const canvas = n => n.children.find(c => c.tagName === 'CANVAS');
  const blank = [], kept = [];
  let drawn = 0;
  for (const v of [...ac.views, ac.views[0]]) {
    const before = new Set(insts());
    const tab = () => doc.querySelectorAll('.tab').find(t => t.dataset.view === v.id);
    tab().click();
    frames(60);
    if (!tab()._classes.has('on')) { tab().click(); frames(60); }      // a landing that opens with flying goes on to its next step by itself
    const fresh = insts().filter(n => !before.has(n));
    if (fresh.length) kept.push(...[...before].filter(n => canvas(n).width).map(n => n.dataset.id));
    for (const g of ac.gauges.filter(g => g.view === v.id && g.kind === 'inst')) {
      const c = [...fresh].reverse().filter(n => n.dataset.id === g.id).map(canvas)[0];
      if (!c || !c.width) blank.push(v.id + ' ' + g.id);
      else if (c.strokes) drawn++;
    }
  }
  // some have nothing to show on a cold jet, and dials are cut from pictures there are none of here
  say(!blank.length && drawn > 5, 'every instrument is painted when its photo is opened', blank.slice(0, 5).join(', ') || drawn + ' with something on them');
  say(!kept.length, 'and the canvases of the photo you left are let go', kept.slice(0, 5).join(', '));

  /* The panels that drop from the top bar. */
  const chip = byId.soundchip, panel = byId.soundpanel;
  panel.hidden = true;
  chip.click();
  const opened = !panel.hidden;
  chip.click();
  say(opened && panel.hidden, 'the sound button opens its panel and shuts it');

  /* A finger. Resting on a switch it makes a context menu, which is a mouse's right
     click; a drag that ends on one makes a click; and a tap on its way when the page
     moves the photo was meant for what was there before. None of them works a switch. */
  {
    const fire = (node, type, props = {}) => listeners.filter(([n, t]) => n === node && t === type).forEach(([,, f]) =>
      f({ type, isPrimary: true, button: 0, detail: 1, clientX: 50, clientY: 50, pointerType: 'touch', target: makeEl(), preventDefault() {}, stopPropagation() { this.stopped = true; }, ...props }));
    const win = globalThis.window, world = byId.world, stage = byId.stage;
    byId.btnReset.click(); frames(90);
    const says = n => (frames(2), n.getAttribute('aria-label'));
    const hot = () => registry.filter(n => n._classes.has('hs') && n.parentNode && n.parentNode.children.includes(n));
    /* on the first photo that has a plain three-way switch */
    const plainOn = v => ac.controls.find(c => c.view === v.id && c.kind === 'sw' && c.states.length === 3 && !c.spring && !c.holdFor && !c.live && !c.tray && !c.stack);
    const homeOf = ac.views.find(plainOn), plain = plainOn(homeOf);
    if (homeOf !== ac.views[0]) { doc.querySelectorAll('.tab').find(t => t.dataset.view === homeOf.id).click(); frames(90); }
    const sw = hot().filter(n => n.dataset.id === plain.id).at(-1), on = { target: { closest: q => q.includes('.hs') ? sw : null } };
    const down = p => { fire(win, 'pointerdown', { ...on, ...p }); fire(stage, 'pointerdown', { ...on, ...p }); };
    const up = () => fire(win, 'pointerup', on);
    let was = says(sw);
    down(); fire(world, 'contextmenu', on); up();
    say(says(sw) === was, 'a finger resting on a switch does not work it', plain.id);
    down(); up(); fire(world, 'click', on);
    let now = says(sw);
    if (now === was) { byId.tapdown.click(); down(); up(); fire(world, 'click', on); now = says(sw); byId.tapup.click(); }
    say(now !== was, 'a tap does', now);
    was = now;
    down(); fire(win, 'pointermove', { clientX: 90 }); up();
    let stopped = false;
    fire(win, 'click', { ...on, stopPropagation() { stopped = true; } });
    say(stopped, 'and the click at the end of a drag is stopped');
    down(); fire(win, 'pointermove', { clientX: 55, clientY: 54 }); up();
    stopped = false; fire(win, 'click', { ...on, stopPropagation() { stopped = true; } });
    say(!stopped, 'a tap that wobbles is still a tap');

    /* The step's own switch: the page waits until it has been seen to move. */
    byId.btnReset.click(); frames(120);
    let took = 0;
    for (let i = 0; i < 25 && !took; i++) {
      byId.btnHint.click(); frames(60);                      // it may be on another photo
      const cue = hot().find(n => n._classes.has('cue')), c = cue && ac.controls.find(x => x.id === cue.dataset.id);
      if (!c || c.holdFor || c.spring) { byId.btnSkip.click(); frames(100); continue; }
      const at = { target: { closest: q => q.includes('.hs') ? cue : null } };
      for (const way of ['tapup', 'tapup', 'tapdown', 'tapdown']) {      // skipping may have left it two positions away
        byId[way].click(); fire(win, 'pointerdown', at); fire(win, 'pointerup', at); fire(world, 'click', at); frames(1);
        if (doc.body._classes.has('did')) break;
      }
      if (doc.body._classes.has('did')) { const from = clock; while (doc.body._classes.has('did') && clock - from < 5000) frames(1); took = clock - from; }
      else { byId.btnSkip.click(); frames(100); }
    }
    byId.tapup.click();
    say(took > 1000 && took < 2000, 'a switch that ends a step is shown before the page moves on', Math.round(took) + ' ms');

    /* And it never moves the photo while a finger is down: the finger would come up on
       something else. The same steps with a finger on the glass, and then without. */
    byId.btnReset.click(); frames(120);
    let under = 0, after = 0;
    for (let i = 0; i < 40; i++) {
      byId.btnHint.click(); frames(60);                      // or the step's switch may never be on the photo that is open
      const cue = hot().find(n => n._classes.has('cue')), c = cue && ac.controls.find(x => x.id === cue.dataset.id);
      const at = cue && { target: { closest: q => q.includes('.hs') ? cue : null } };
      if (c && !c.holdFor) for (const way of ['tapup', 'tapdown']) {
        byId[way].click(); fire(win, 'pointerdown', at); fire(win, 'pointerup', at); fire(world, 'click', at); frames(1);
        if (doc.body._classes.has('did')) break;
      }
      for (let k = 0; k < 9; k++) byId.zin.click();                    // close in, so what comes next is out of the picture
      const put = world.style.cssText;
      fire(win, 'pointerdown'); frames(100);
      if (world.style.cssText !== put) under++;
      fire(win, 'pointerup'); frames(5);
      if (world.style.cssText !== put) after++;
      byId.btnSkip.click(); frames(40);
    }
    byId.tapup.click();
    // in the air most steps are read and not pressed, so there it only has to stay put
    say(!under && (PROC || after > 0), 'the page moves the photo only once the finger is off it', after + ' times after, ' + under + ' under');
    byId.btnReset.click(); frames(60);
  }

  /* The jet's own page, behind Procedures: a row for every checklist, in its own words. */
  if (!PROC) {
    let why = '';
    const before = registry.length;
    try { byId.btnMenu.click(); } catch (e) { why = 'it threw: ' + e.message; }
    const rows = registry.slice(before).filter(n => n._classes.has('proc') && !n._classes.has('proclink')).map(n => n.innerHTML);
    const lost = ac.procedures.filter(p => !rows.some(r => r.includes('<b>' + p.meta.name + '</b>') && (!p.meta.brief || r.includes(p.meta.brief)))).map(p => p.meta.id);
    say(!why && !lost.length, 'its menu lists every checklist', why || lost.join(', ') || String(rows.length));
    /* several jets have a checklist called cold-start, and the way back has to name this one */
    const bar = registry.slice(before).filter(n => n._classes.has('paused')).map(n => n.innerHTML);
    say(bar.length === 1 && bar[0].includes(ac.name + ','), 'the bar back to the cockpit names this jet', bar.join(' ').replace(/<[^>]+>/g, ' ').trim() || 'there is none');
    const face = byId.progwrap.children[0].innerHTML, marks = (face.match(/M[\d.]+ [\d.]+A/g) || []).length;
    say(marks === ac.procedures[0].steps.length, 'the dial has a mark for every step', marks + ' of ' + ac.procedures[0].steps.length);
  }

  /* Start again puts a landing back in the air where it began. */
  if (PROC) {
    const alt = AC === 'f14b' ? 'inAlt' : ac.kit ? 'alt' : 'dgStbyAlt';
    const home = ac.views.find(v => v.id === ac.gauges.find(g => g.id === alt).view).id;
    const show = () => { const tab = doc.querySelectorAll('.tab').find(t => t.dataset.view === home); tab.click(); frames(90);
      return insts().filter(n => n.dataset.id === alt).at(-1)._val.textContent; };
    const { createSim } = await import('../src/core/sim.js');
    const sim = createSim(ac), g = ac.gauges.find(x => x.id === alt);
    ac.procedures.find(p => p.meta.id === PROC).setup(sim);
    const start = g.name + ': ' + g.read(sim.S);
    byId.btnReset.click();
    for (let i = 0; i < ac.procedures.find(p => p.meta.id === PROC).steps.length; i++) { byId.btnSkip.click(); frames(20); }
    frames(600);
    const low = show();
    byId.btnReset.click();
    const back = show();
    byId.btnScramble.click();                                // and with switches left wrong it still runs
    say(frames(30) && start === back && start !== low, 'Start again goes back to where the approach begins', [start, low, back].join(' | '));
  }
}

console.log(failed ? '\n' + failed + ' FAILURE(S)' : '\nDOM smoke test passed');
process.exit(failed ? 1 : 0);
