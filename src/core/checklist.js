/* ============================================================
   CORE · CHECKLIST
   Renders whichever procedure is active and ticks its steps off
   by watching aircraft state. Steps are gated in order, so a step
   whose condition happens to hold on a cold jet still waits its
   turn rather than passing for free.
   ============================================================ */
import { $, el, finishCard, glue, media, put, toast } from './dom.js';
import { flyTo, arrived } from './flight.js';
import { titled } from './howto.js';
import { DASH, TICK, dial, liveDial, sections } from './dial.js';

/* A step that is already right when you get to it stays up this long, in real
   seconds, so you see where its switch is before the list moves on. */
const DWELL = 4, READ = 6;            // the longer one if there is a dial to look at
const words = html => html.replace(/<[^>]+>/g, '');
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times';

const aimOf = (st, S) => typeof st.tgt === 'function' ? st.tgt(S) : st.tgt;
/* The switches a step asks about: the ones its done() reads and the one it points at. */
const READS = new WeakMap(), ASKS = new WeakMap();
function reads(st) {
  if (!READS.has(st)) {
    const ids = new Set([...String(st.done || '').matchAll(/s\.sw\.(\w+)/g)].map(m => m[1]));
    if (typeof st.tgt === 'string') ids.add(st.tgt);
    READS.set(st, ids);
  }
  return READS.get(st);
}
/* and with them the ones it says are to stay as they are from here on (`keeps`) */
export function asks(st) {
  if (!ASKS.has(st)) ASKS.set(st, new Set([...reads(st), ...(st.keeps || [])]));
  return ASKS.get(st);
}
/* the positions its done() asks for by name */
const named = (st, id) => [...String(st.done || '').matchAll(new RegExp('s\\.sw\\.' + id + "\\s*===\\s*'(\\w+)'", 'g'))].map(m => m[1]);
/* Back where it was by itself: a crank switch, or a button that was only pressed, where
   'in' just records that it was. Pressed again, nothing has been undone. */
const returns = c => !!c.spring || c.kind === 'push' && c.states.length === 2 && c.states[1] === 'in' && !c.latch;

export function createChecklist(sim, ac) {
  const K = {
    sim, ac,
    procedure: ac.procedures[0],
    done: {},                       // keyed by procedure id, so lists can never cross
    passed: {},                     // the ones among them you skipped, kept the same way
    curStep: 0,
    completed: false, skips: 0, runStart: 0,
    ackT: 0, ackHold: 5,          // a flown step confirms itself after this many seconds
    readT: 0,                     // how long it has been up to be read
    already: false,               // the step on show was right before you got to it
    kept: null,                   // where the steps so far have left each switch
    out: {},                      // the ones among them you have moved since
    aim: null,                    // what was pointed at when you last had a hand on something
    back: null,                   // and the switch it wanted put back, if that is what it was
    detour: false,                // or it was something that had to come `first`
    paused: false,                // you are still looking at the last switch: nothing counts down
    peek: false,                  // you are looking up another step, see build()
    wrong: [],                    // switches set wrong on purpose: { id, value, was, found }

    steps() { return this.procedure.steps; },
    key()   { return this.procedure.meta.id; },

    /* the completion array is always exactly as long as the list on screen */
    sync() {
      const k = this.key(), n = this.steps().length;
      if (!this.done[k] || this.done[k].length !== n) {
        this.done[k] = new Array(n).fill(false);
        this.passed[k] = new Array(n).fill(false);
      }
      return this.done[k];
    },
    skipped() { this.sync(); return this.passed[this.key()]; },

    /* From the top, with nothing remembered. */
    fresh() {
      this.completed = this.again = false;
      this.skips = 0;
      this.said = this.already = this.flush = this.detour = false;
      this.wrong = [];
      this.kept = this.aim = this.back = null;
      this.out = {};
      this.seen = -1; this.dwell = 0;
      this.runStart = sim.S.t;
      finishCard(false);
    },

    setProcedure(p) {
      this.procedure = p;
      this.fresh();
      this.build();
      this._lastNow = -1;
    },

    resetProgress() {
      this.done = {};
      this.passed = {};
      this.sync();
      this.curStep = 0;
      this.fresh();
    },

    /* Sections fold. The one you are in is open and the rest show how far they
       have got, until you open another to read ahead. */
    build() {
      this.sync();
      const b = $('#board');
      $('#rail').appendChild($('#nowacts'));     // out of the step first, or it goes with it
      b.innerHTML = '';
      b.dataset.key = this.key();
      b.dataset.ac = ac.id;                // two jets can have a checklist of the same id
      this.groups = [];
      this.rows = [];
      this._lastNow = -1;
      let group = null;
      this.steps().forEach((st, i) => {
        if (!group || st.g !== group.g) {
          const m = /^\d+ · (.*)$/.exec(st.g || '');
          // without its number: the steps are numbered too, and two counts side by side confuse
          group = { g: st.g, name: m ? m[1] : (st.g || 'Checklist'), steps: [], open: false };
          const h = group.node = el('button', 'grp');
          h.appendChild(el('span', 'gname', { textContent: group.name }));
          h.appendChild(group.count = el('span', 'gcount'));
          const mine = group;
          h.onclick = () => this.unfold(mine, !mine.open);
          b.appendChild(h);
          this.groups.push(group);
        }
        group.steps.push(i);
        const d = el('div', 'step');
        d.dataset.i = i;
        const keys = st.key && st.key.split(/( \+ | and | → )/)
          .map((k, n) => n % 2 ? k : `<kbd>${k}</kbd>`).join('');
        d.innerHTML = `<div class="n">${st.n ?? i + 1}</div><div class="t">` +
          `<div class="do">${this.ask(st)}</div><div class="back" data-back></div>` +
          // a button, so the list can be worked from the keyboard
          `<button class="what">${glue(st.t)}<span class="sr" data-state></span></button>` +
          (st.note ? `<div class="note">${glue(st.note)}</div>` : '') +
          (keys ? `<div class="keys">In DCS: ${keys}</div>` : '') +
          `<div class="how" data-how></div><div class="wait" data-wait></div><div class="where" data-where></div></div>`;
        d.classList.toggle('ack', !!st.ack);
        d.addEventListener('click', () => {
          // a step that is flown rather than switched is confirmed by tapping it
          if (st.ack && i === this.curStep) { this.confirm(); return; }
          if (this.skipped()[i]) { this.goBack(i); return; }
          this.rows.forEach(r => r.classList.toggle('peek', r === d));   // its note, to read ahead
          this.onLeave?.();                    // the step you are on first, as it is
          const at = this.curStep;
          this.curStep = i;
          this.peek = true;                    // this step's switch, not one you have knocked out
          this.onHint?.();
          this.peek = false;
          this.curStep = at;                   // or the count on a flown step would begin again
        });
        b.appendChild(d);
        this.rows.push(d);
      });

      /* the dial at the head of the list, and the one in the bar on a phone */
      this.dials = [liveDial($('#progwrap'), el), liveDial($('#stepbarDial'), el)];
      this._dial = '';
    },

    /* One mark to a step: see dial.js. Drawn again only when a step changes. */
    mark(i) { return this.skipped()[i] ? 'miss' : this.sync()[i] ? 'lit' : i === this.curStep ? 'now' : ''; },
    face() { return [sections(this.steps()), i => this.mark(i), this.sync().every(Boolean) ? (this.skips ? DASH : TICK) : '']; },
    paintDials(n) {
      const now = [n, this.skips, this.curStep].join();
      if (now === this._dial) return;
      this._dial = now;
      this.dials.forEach(d => d(...this.face()));
    },

    unfold(group, open) {
      group.open = open;
      group.node.classList.toggle('open', open);
      group.node.setAttribute('aria-expanded', String(open));
      group.steps.forEach(i => this.rows[i].classList.toggle('shut', !open));
    },

    check(dtReal = 0) {
      const S = sim.S, L = this.steps(), done = this.sync();
      const was = this.curStep;
      let now = false;
      this.handled();
      for (let i = 0; i < L.length; i++) {
        if (done[i]) continue;
        this.curStep = i;
        if (this.moved()) { this.seen = i; this.dwell = 0; now = false; break; }
        if (L[i].ack) break;                 // waits for you to confirm it
        let ok = false;
        try { ok = L[i].done(S) && !this.waiting(L[i]); } catch (e) {}
        if (!ok) { this.seen = i; this.dwell = 0; now = false; break; }
        /* Right before you got to it. Left at that it would tick in the same
           instant and you would never be shown where it is. */
        if (this.seen !== i && !this.flush && dtReal > 0) {
          if (!this.paused) this.dwell += dtReal;
          if (this.dwell < (L[i].look ? READ : DWELL)) { now = true; break; }
        }
        this.dwell = 0;
        this.tick(i);
      }
      this.already = now;
      this.flush = false;
      this.wrong.forEach(w => {
        if (S.sw[w.id] === w.value) return;
        w.found = true;
        if (S.sw[w.id] === w.was && this.stays(w.id) && !(w.id in this.kept)) this.kept[w.id] = w.was;
      });
      const i = done.findIndex(d => !d);
      this.curStep = i < 0 ? L.length - 1 : i;
      if (this.curStep !== was) { this.ackT = 0; this.readT = 0; this.said = false; }
      flyTo(S, L, this.curStep);

      /* A step that is flown rather than switched can be tapped, or it confirms
         itself after a short dwell so the pattern keeps moving, counted from when
         the jet has got to where the step wants it. Real seconds, not aircraft
         seconds, so time compression does not blitz through it. */
      const cur = L[this.curStep];
      if (cur && cur.ack && !done[this.curStep]) {
        const hold = cur.hold ?? this.ackHold;
        if (!this.paused) this.readT += dtReal;
        if (this.waiting(cur) || this.moved() || this.owes(cur) || !arrived(S)) this.ackT = 0;
        else if (hold > 0 || this.said) {
          if (!this.paused) this.ackT += dtReal;
          if (this.said || this.left(cur) <= 0) { this.tick(this.curStep); this.ackT = 0; }
        }
      } else {
        this.ackT = 0;
      }
      const out = this.astray();
      this.back = out && out.id;
      this.aim = i < 0 ? null : this.target();             // finished: nothing is asked for
      this.detour = !!cur && !out && !!cur.first && !!cur.first(S) && this.aim !== aimOf(cur, S);
    },
    tick(i) { this.sync()[i] = true; this.keep(this.steps()[i]); },

    /* ---------- what you have already set ----------
       A step that ticks leaves its switches where it wanted them, and that is
       written down. If you knock one of them out later the checklist stops, points
       at it and says how to put it back, whatever step you are on. Moving what is
       pointed at is never wrong, and nor is a switch that a step still to come
       wants where you have put it: that is working ahead. Unless a step before that one
       `keeps` it: then it is too early. */
    keep(st) {
      asks(st).forEach(id => {
        const c = ac.controls.find(x => x.id === id);
        if (c && c.states && !returns(c) && sim.S.sw[id] !== undefined) this.kept[id] = sim.S.sw[id];
      });
    },
    /* `meta.keep`: right from the start, and to stay so */
    stays(id) { return (this.procedure.meta.keep || []).includes(id); },
    begin() {
      this.kept = {}; this.out = {}; sim.S.hand = {};
      (this.procedure.meta.keep || []).forEach(id => { this.kept[id] = sim.S.sw[id]; });
    },
    handled() {
      const S = sim.S;
      if (!this.kept) this.begin();
      const at = ac.controls.find(x => x.id === this.aim);
      const asked = id => id === this.aim || !!at && !!at.sets && at.sets.id === id;
      let slip = false;
      for (const id in S.hand) {
        if (!asked(id) && !this.ahead(id)) slip = true;
        if (!(id in this.kept)) continue;
        /* What had to come `first` is only for now: after it the switch goes back. And
           one that is on its way back has not got there until it is where it was, though
           the jet may have moved it on since, as it does a crank switch. */
        if (asked(id) && !this.detour && (this.back !== id || S.hand[id] === this.kept[id])) { this.kept[id] = S.sw[id]; delete this.out[id]; }
        else this.out[id] = S.sw[id];
      }
      /* One the jet has moved by itself, as a page or a switch does that turns itself off,
         stays where that is. But not when it went with one you knocked out. */
      for (const id in this.kept) {
        if (S.sw[id] === (id in this.out ? this.out[id] : this.kept[id])) continue;
        if (slip) this.out[id] = S.sw[id];
        else { this.kept[id] = S.sw[id]; delete this.out[id]; }
      }
      S.hand = {};
    },
    /* The first switch that is not where you left it, as { id, value }, or nothing. */
    moved() {
      const S = sim.S, st = this.current();
      if (!this.kept || this.peek) return null;
      for (const id in this.out) {
        if (S.sw[id] === this.kept[id]) { delete this.out[id]; continue; }
        if (this.completed || !st || this.own(st, id) || this.ahead(id) || this.firstAt(st, id, this.kept[id]) === id) continue;
        return { id, value: this.kept[id] };
      }
      return null;
    },
    /* What would have to come first with that switch there? The one itself: then it cannot
       go back until this step is over. */
    firstAt(st, id, value) { return st.first && st.first({ ...sim.S, sw: { ...sim.S.sw, [id]: value } }); },
    /* Is it the business of this step anyway? Not if the step wants it back where it was
       and is pointing at something else. */
    own(st, id) {
      if (aimOf(st, sim.S) === id) return true;
      if (!reads(st).has(id)) return false;
      const to = named(st, id);
      return !to.includes(this.kept[id]) || to.includes(sim.S.sw[id]);
    },
    /* Is it where the next step to ask about it will want it? */
    ahead(id) {
      const S = sim.S, done = this.sync();
      const st = this.steps().find((x, i) => !done[i] && (i > this.curStep ? asks(x).has(id) : i === this.curStep && (x.keeps || []).includes(id)));
      if (!st || !reads(st).has(id)) return false;
      try { if (st.done(S)) return true; } catch (e) { /* not that far yet */ }
      return named(st, id).includes(S.sw[id]);
    },

    /* Seconds until a flown step moves on: the dwell, and time to have read it,
       at four words a second. */
    left(st) {
      const words = ((st.t || '') + ' ' + (st.note || '')).replace(/<[^>]+>/g, ' ').split(/\s+/).length;
      return Math.max((st.hold ?? this.ackHold) - this.ackT, Math.min(20, words / 4) - this.readT);
    },

    current() { return this.steps()[this.curStep]; },
    ask(st) {
      if (st.ack) return st.tgt || st.look ? 'Check this now' : 'Fly this now';
      return st.look && !aimOf(st, sim.S) ? 'Check this now' : 'Do this now';        // nothing to work: it is read
    },

    /* You are working ahead: do not hold you up on what is already right. */
    hurry() { if (this.already) this.flush = true; },

    /* What a step is still waiting on that is not yours to do, in words: `wait`
       on a step returns them, or nothing once it can go ahead. "At 250 kt, gear
       down" is not done at 300. */
    waiting(st) { return st === this.current() && this.moved() ? '' : (st.wait && st.wait(sim.S)) || ''; },
    /* A step that says itself that nothing is to be pressed while it waits, `still` in the sheet: then its `way` is a blank.
       Trying it out would say otherwise if a press now came good after all, some seconds on. */
    rests(st) { return !!st.way && !!this.waiting(st) && !this.owes(st) && st.way(sim.S) === ' '; },
    /* Your part of it is done and the rest is only time: nothing to point at. */
    idle() { const st = this.current(); return !!st && !this.completed && !!this.waiting(st) && !this.wants() && !this.tooSoon(); },

    /* Yours to say when it is done: not while something has to be put right. */
    flown() { const st = this.current(); return !!(st && st.ack && !this.completed && !this.moved() && !this.waiting(st) && !this.owes(st)); },
    /* Something has to come `first`: what the step tells you to look at is not there yet. */
    owes(st) { return !!(st.first && st.first(sim.S)); },

    /* You say a flown step is done. If the jet is not there yet it hurries. */
    confirm() {
      const st = this.current();
      if (this.already) { this.dwell = 0; this.already = false; this.tick(this.curStep); return; }     // this one, and the next is shown in its turn
      if (!this.flown()) return;
      this.said = true;
      if (arrived(sim.S)) this.tick(this.curStep);
      else sim.S.air.rush = true;
    },

    /* Every control this procedure has anything to do with — what a step points
       at, what it lists as context, what has to come first, and whatever its
       done() reads. Used to keep the tray down to what is relevant. */
    touches() {
      const ids = new Set();
      const add = v => { if (typeof v === 'string') ids.add(v); };
      this.steps().forEach(st => {
        add(st.tgt);
        [].concat(st.ctx || []).forEach(add);
        // ids named inside a function, e.g. nextOf(s,[['hookHandle','up']])
        [st.tgt, st.first].forEach(f => {
          if (typeof f === 'function')
            for (const m of f.toString().matchAll(/'([A-Za-z_][\w]*)'/g)) ids.add(m[1]);
        });
        if (typeof st.done === 'function')
          for (const m of st.done.toString().matchAll(/s\.sw\.(\w+)/g)) ids.add(m[1]);
      });
      (this.procedure.meta.scramble || []).forEach(add);      // a lever set wrong has to be there to put right
      return ids;
    },

    /* Would setting this switch to this value satisfy the first step that asks
       about it? What is wrong for a cold start can be exactly right for a
       launch, and Scramble must never do the work for you. */
    solvedBy(id, value) {
      const asks = new RegExp('s\\.sw\\.' + id + '\\b');
      const st = this.steps().find(x => x.done && asks.test(x.done.toString()));
      if (!st) return false;
      const sw = sim.S.sw, was = sw[id];
      sw[id] = value;
      let ok = false;
      try { ok = !!st.done(sim.S); } catch (e) {}
      sw[id] = was;
      return ok;
    },

    /* Set some switches wrong for this procedure to find. `meta.scramble` lists
       the ones that matter to it; without a list, the ones its steps name. */
    canScramble() {
      const all = ac.scramble || {}, mine = this.procedure.meta.scramble, named = mine ? null : this.touches();
      return (mine || Object.keys(all).filter(id => named.has(id))).filter(id => id in all);
    },
    scramble(rand = Math.random) {
      const S = sim.S, all = ac.scramble;
      this.begin();                                              // what is right is written down first
      const usable = this.canScramble().filter(id => S.sw[id] !== all[id] && !this.solvedBy(id, all[id]));
      const picked = usable.filter(() => rand() < 0.6);
      this.wrong = (picked.length ? picked : usable.slice(0, 2)).map(id => ({ id, value: all[id], was: S.sw[id], found: false }));
      this.wrong.forEach(w => { S.sw[w.id] = w.value; delete this.kept[w.id]; });
      return this.wrong.length;
    },

    /* Which way the control the step points at has to go: { to, via, dir, n,
       stays }. `to` is the position it wants, `dir` the click (1 up, -1 down, 0
       for either), `n` how many of those, and `via` where they leave it, which is
       not yet `to` when the way there turns round. `stays` is a switch that is
       back where it was by itself. Nothing says so in the steps, so it is found
       by trying: each position, and then each click, on a copy of the aircraft. */
    wants() {
      const st = this.current(), S = sim.S, id = this.target();
      const c = id && ac.controls.find(x => x.id === id);
      if (!c || !c.states || c.states.length < 2 || this.already || this.rests(st)) { this._want = null; return null; }
      const key = [this.key(), this.curStep, id, S.sw[id]].join(), old = this._want;
      // looked at again now and then: no answer yet may only mean that the engine has not wound up far enough
      if (old && old.key === key && Date.now() - old.at < (old.soon ? 300 : 2000)) return old.to === undefined ? null : old;
      const w = this._want = { key, at: Date.now(), to: undefined, dir: 0, n: 1 };
      try { this.work(c, st, w); } catch (e) { /* no hint, then */ }
      return w.to === undefined ? null : w;
    },
    tooSoon() { return !this.wants() && !!(this._want && this._want.soon); },
    work(c, st, w) {
      const S = sim.S, id = c.id, cur = S.sw[id], at = v => c.states.indexOf(v);
      const out = this.astray(), held = !out && this.moved();        // held: one you have moved waits behind this one, and until it is back the step does not tick, done or not
      const settled = s => {
        if (out) return s.sw[out.id] === out.value;
        const pre = st.first && st.first(s);
        const t = pre || aimOf(st, s);
        return t !== id || !held && !!(st.done && !st.ack && st.done(s));
      };
      const near = c.states.filter(v => v !== cur).sort((a, b) => Math.abs(at(a) - at(cur)) - Math.abs(at(b) - at(cur)));

      /* the same aircraft, somewhere nobody can see or hear it */
      const copy = (s = S) => ({ ...sim, S: structuredClone(s), listeners: [], emit() {} });
      const press = (s, d, frac) => { const x = copy(s); x.click(id, d, frac); return { v: x.S.sw[id], S: x.S, path: [d] }; };
      /* The presses that take it to each position. Not every switch goes through
         them in line, and some positions it may not go to at all. */
      const ways = new Map([[cur, { v: cur, S, path: [] }]]);
      const reach = (x, from) => { if (!ways.has(x.v)) ways.set(x.v, { ...x, from, path: [...from.path, ...x.path] }); };
      if (c.stack) c.states.forEach((v, i) => reach(press(S, 1, (i + .5) / c.states.length), ways.get(cur)));
      else for (const from of ways.values()) for (const d of [1, -1]) reach(press(from.S, d), from);
      w.to = near.find(v => ways.has(v) && settled({ ...S, sw: { ...S.sw, [id]: v }, touched: { ...S.touched, [id]: true } }));

      const once = { 1: press(S, 1), [-1]: press(S, -1) };
      let way = ways.get(w.to);
      if (!way) {
        const ends = s => { const x = copy(s); for (let i = 0; i < 80; i++) { if (settled(x.S)) return true; x.tick(0.25); } return false; };
        /* It only wants time. But what has to come `first` and has its word in `way` is said all the same: the ring is on it, and time is the longer way. Not found by trying, for then any press would seem to help */
        const time = !st.ack && ends(S);
        if (time && !(st.first && st.first(S) === id && st.way && st.way(S))) return;
        if (!time) way = [once[1], once[-1], ...[...ways.values()].filter(x => x.path.length > 1)].find(x => ends(x.S));
        /* A trigger, or a knob turned full circle, is back where it was by now. */
        if (way && way.v === cur) {
          const d = way.path[0];
          w.stays = true;
          w.dir = once[-d].v === cur && ends(once[-d].S) ? 0 : d;
        }
      }
      /* what the step says, as a last resort: `way`, a function of S, for a switch that has to be pressed
         more than once and not always the same way, or its title */
      if (!way) {
        const says = ' ' + words((st.way && st.way(S)) || st.t).toUpperCase().replace(/[^A-Z0-9/]+/g, ' ') + ' ';
        const name = v => String((c.lab && c.lab[v]) ?? v).split(' \u00b7 ')[0].toUpperCase().replace(/[^A-Z0-9/]+/g, ' ').trim();
        const first = v => name(v).split(' ')[0];
        const said = c.states.filter(v => name(v) && says.includes(' ' + name(v) + ' ')
          || first(v).length > 3 && says.includes(' ' + first(v) + ' ') && c.states.filter(x => first(x) === first(v)).length === 1);
        const last = v => Math.max(says.lastIndexOf(' ' + name(v) + ' '), says.lastIndexOf(' ' + first(v) + ' '));
        said.sort((a, b) => last(b) - last(a) || name(b).length - name(a).length);      // 'OFF to IDLE': the last one named is where it ends up. And 'UP long' is not UP
        if (said.length && said[0] !== cur) way = ways.get(said[0]);
      }
      if (!way) return;
      /* right, but too soon: it would go down as a fault, so it is not suggested yet */
      if (way.S.faults.length > S.faults.length) { w.soon = true; w.to = undefined; return; }
      w.to = w.via = way.v;
      if (w.stays) return;
      // as far as the presses all go the same way
      let first = way;
      w.n = way.path.findIndex(d => d !== way.path[0]);
      if (w.n < 0) w.n = way.path.length;
      if (c.far) w.n = 1;                                      // it is not under the pointer any more after one
      while (first.path.length > w.n) first = first.from;
      w.via = first.v;
      w.dir = c.stack || w.n === 1 && once[-way.path[0]].v === w.via ? 0 : way.path[0];
      w.times = times(w.n);
    },

    /* a step's tgt may be a string or a function of state, so a multi-press
       sequence can walk the cue from one control to the next as you go. `first`
       names a control that has to be put right before the target will respond,
       and returns false once it has been. */
    target() {
      const st = this.current();
      if (!st) return null;
      const out = this.astray();
      if (out) return this.button(out);
      return st.first && st.first(sim.S) || aimOf(st, sim.S) || null;
    },
    /* The switch you have moved, when putting that back is what comes next. What a
       step needs `first` goes before it: an engine that has been shut down takes
       more than its throttle back at IDLE. */
    astray() {
      const st = this.current(), S = sim.S, out = this.moved(), pre = out && st.first && st.first(S);
      if (!pre || pre === aimOf(st, S)) return out;
      // what comes first may be the very switch you moved, and all it wants is to be put back
      const value = this.kept[pre];
      return pre in this.out && this.firstAt(st, pre, value) !== pre ? { id: pre, value } : null;
    },

    /* its name, as the page gives it */
    lost() {
      const out = this.astray(), c = out && ac.controls.find(x => x.id === this.button(out));
      return c ? titled(c) : '';
    },

    /* a mode picked with a row of buttons is put back with the button for it */
    button({ id, value }) {
      const b = ac.controls.find(c => c.sets && c.sets.id === id && c.sets.value === value);
      return b ? b.id : id;
    },

    skip() {
      if (this.completed || this.sync()[this.curStep]) return;   // nothing left to skip
      this.dwell = 0;
      if (this.already) { this.tick(this.curStep); return; }     // it was right: nothing was missed
      const out = this.moved();
      for (const id in this.out) delete this.kept[id];           // what you have moved may stay there, then. But nobody asks for it there: a later step may want it put right
      this.out = {};
      this.sync()[this.curStep] = true;
      this.skipped()[this.curStep] = true;
      this.skips++;
      toast((out ? titled(ac.controls.find(c => c.id === out.id)) + ' stays where it is. ' : '') + 'Step skipped. Press it in the list to go back to it.');
    },
    /* Take up a step you skipped, also from the end: the card comes up again
       once it is done. */
    goBack(i) {
      if (this.completed) { this.completed = false; this.again = true; }
      this.sync()[i] = this.skipped()[i] = false;
      this.skips--;
      this.seen = -1; this.dwell = 0;
      this.check();
      this.onHint?.();
    },

    /* The step on show, which is the one that has just been done: see `did` in app.js. */
    sayDone() { const row = this.rows && this.rows[this._lastNow]; if (row) put(row.querySelector('.do'), 'Done'); },

    render() {
      const done = this.sync(), missed = this.skipped();
      const board = $('#board');
      if (board.dataset.key !== this.key() || !this.rows || this.rows.length !== this.steps().length) {
        this.build();
        this._lastNow = -1;
      }
      this.rows.forEach((d, i) => {
        const is = missed[i] ? 'skipped' : done[i] ? 'done' : i === this.curStep ? 'now' : '';
        if (d._is === is) return;
        d._is = is;
        d.classList.toggle('done', !!done[i]);
        d.classList.toggle('skipped', !!missed[i]);
        d.classList.toggle('now', is === 'now');
        const b = d.querySelector('.what');
        if (is === 'now') b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
        d.querySelector('[data-state]').textContent = is === 'skipped' ? ', skipped' : is === 'done' ? ', done' : '';
      });

      const n = done.filter(Boolean).length, total = this.steps().length;
      const all = n === total;
      const cs = this.current();
      const here = this.groups.find(g => g.steps.includes(this.curStep));
      this.groups.forEach(g => {
        const miss = g.steps.filter(i => missed[i]).length;
        const got = g.steps.filter(i => done[i]).length - miss, now = got + ' ' + miss;
        if (g.got === now) return;
        g.got = now;
        g.count.textContent = got + ' of ' + g.steps.length + (miss ? ', ' + miss + ' skipped' : '');
        g.node.classList.toggle('all', got === g.steps.length);
      });
      this.paintDials(n);
      put($('#phaseName'), all ? (this.skips ? 'End of the checklist' : 'Complete') : (here ? here.name : '—'));
      put($('#stepcount'), all ? (this.skips ? `${this.skips} of ${total} skipped` : `${total} steps`) : `Step ${this.curStep + 1} of ${total}`);
      $('#btnNext').classList.toggle('gone', !all);

      /* A flown step counts itself down on its own button. */
      const out = all ? null : this.astray();
      const flown = !all && this.flown(), wait = all || !cs ? '' : this.waiting(cs);
      const hold = flown ? (cs.hold ?? this.ackHold) : 0;
      const ok = $('#btnOk');
      /* and one that was right already counts down the same way, so it is plain that it
         is the list that moves on, and that nobody has pressed anything */
      const next = !all && this.already && !!cs;
      ok.classList.toggle('gone', !flown && !next);
      $('#btnHint').classList.toggle('gone', flown && !cs.tgt && !cs.look);
      $('#btnHint').classList.toggle('go', !flown && !this.already && !this.idle());
      // the count only means something once the jet is where the step wants it
      if (next) put(ok, 'Next (' + Math.max(1, Math.ceil((cs.look ? READ : DWELL) - this.dwell)) + ')');
      else if (flown) put(ok, this.said ? 'Nearly there' : hold > 0 && this.ackT > 0 ? 'Done (' + Math.max(1, Math.ceil(this.left(cs))) + ')' : 'Done');

      const row = this.rows[this.curStep];
      if (row) {
        put(row.querySelector('[data-where]'), !all && this.whereIs ? this.whereIs() : '');
        put(row.querySelector('[data-wait]'), wait);
        put(row.querySelector('[data-how]'), all || wait || !this.howTo ? '' : this.howTo());
        put(row.querySelector('.do'), out ? 'Put this back' : this.already ? 'Already right' : wait ? (this.idle() ? 'Wait' : 'Do this now') : this.ask(cs));
        put(row.querySelector('[data-back]'), out ? this.lost() : '');
        row.classList.toggle('already', this.already && !all);
        row.classList.toggle('astray', !!out);
      }

      /* the last switch of all, undone again while it was still being looked at */
      if (all && !this.completed && Object.keys(this.out).some(id => asks(cs).has(id) && sim.S.sw[id] !== this.kept[id])) {
        done[total - 1] = false;
        this.out = {};
        return;
      }
      if (all && !this.completed && !this.paused) { this.completed = true; this.showComplete(); }

      if (this._lastNow !== this.curStep) {
        this._lastNow = this.curStep;
        this.rows.forEach(r => r.classList.remove('peek'));
        this.groups.forEach(g => this.unfold(g, g === here));
        if (row) row.querySelector('.t').appendChild($('#nowacts'));
        this.follow();
      }
    },

    /* Bring the current step to the top of the list, with the one just finished
       above it. Measured from the row before: the current one is sticky, so its
       own position is wherever it is stuck. */
    follow() {
      const board = $('#board');
      if (!board.scrollTo) return;
      let up = this.rows[this.curStep];
      do up = up && up.previousElementSibling; while (up && up.classList.contains('shut'));
      board.scrollTo({ top: up ? up.offsetTop : 0,
        behavior: media('(prefers-reduced-motion:reduce)') ? 'auto' : 'smooth' });
    },

    showComplete() {
      const S = sim.S;
      const secs = Math.max(0, S.t - this.runStart);
      const mmss = Math.floor(secs / 60) + ':' + String(Math.floor(secs % 60)).padStart(2, '0');
      const lost = this.wrong.filter(w => !w.found);
      const clean = this.skips === 0 && S.faults.length === 0 && !lost.length;
      /* Each procedure says what finishing it actually means. A shutdown does
         not leave you ready to taxi. */
      const M = this.procedure.meta;
      const fallback = { startup:'Ready to Taxi', takeoff:'Airborne', landing:'Down and Clear',
                         combat:'Weapon Away', shutdown:'Secured' };
      const end = M.ending || { title: fallback[M.phase] || 'Complete', sub:'' };
      /* and with steps skipped it is not finished, so it does not say it is */
      const total = this.steps().length, n = this.skips;
      $('#done').classList.toggle('part', n > 0);
      $('#doneDial').innerHTML = dial(...this.face());
      $('#doneKick').textContent = n ? 'End of the checklist' : 'Procedure complete';
      $('#doneTitle').firstChild.textContent = n ? n + (n === 1 ? ' step skipped' : ' steps skipped') : end.title;
      $('#doneSub').textContent = n
        ? `${M.name}: ${total - n} of ${total} steps done. The ones you skipped have a dash in the list.`
        : (end.sub ? end.sub + ' ' : '') + glue(M.name) + ', ' + total + '\u00a0steps.';
      const res = this.onFinish
        ? this.onFinish({ seconds: secs, skips: this.skips, faults: S.faults.length, missed: lost.length, again: this.again })
        : null;
      const rows = [
        ['Aircraft time', mmss + (res && res.isBest ? '   NEW BEST' : ''), false],
        ['Steps skipped', this.skips === 0 ? 'none' : String(this.skips), this.skips > 0],
        ['Faults logged', S.faults.length === 0 ? 'none'
          : S.faults.map(f => '<small>' + f + '</small>').join(''), S.faults.length > 0],
      ];
      if (this.wrong.length) {
        const name = w => `<small${w.found ? ' class="ok"' : ''}>` + ac.controls.find(c => c.id === w.id).name + '</small>';
        rows.push(['Switches left wrong', `found ${this.wrong.length - lost.length} of ${this.wrong.length}` +
          this.wrong.filter(w => w.found).map(name).join(''), false]);
        if (lost.length) rows.push(['Never put right', lost.map(name).join(''), true]);
      }
      // one line of context that suits the phase
      if (ac.kit && M.phase === 'startup') {                 // the jets on the kit keep no mode, and some align nothing
        if (ac.insPct && ac.insPct(S)) rows.push(['Alignment', S.ins.complete ? 'finished' : 'not finished', !S.ins.complete]);
      } else if (M.phase === 'startup')
        rows.push(['Alignment', !S.ins.mode ? 'none' : S.ins.complete || S.ins.aligned ? S.ins.mode.toUpperCase() : 'not finished',
                   !(S.ins.mode && (S.ins.complete || S.ins.aligned))]);
      else if (M.phase === 'combat') {
        if (S.bvr) rows.push(['Weapons away', String(S.bvr.fired), false]);
      } else if (M.phase === 'shutdown' && M.crew === 'rio')   // no throttles back there
        rows.push(['WCS', S.rio.wcsUp ? 'still up' : 'down', S.rio.wcsUp]);
      else if (M.phase === 'shutdown')
        rows.push([S.eng.L === S.eng.R ? 'Engine' : 'Engines', S.eng.L.lit || S.eng.R.lit ? 'still running' : S.eng.L.n2 >= 1 || S.eng.R.n2 >= 1 ? 'running down' : S.eng.L === S.eng.R ? 'run down' : 'both run down',
                   S.eng.L.lit || S.eng.R.lit]);
      else
        rows.push(['Fuel remaining', Math.round(S.fuel) + ' ' + (S.air.fuel || (S.air.metric ? 'L' : 'lb')), false]);
      if (res && res.best != null) {
        const b = Math.floor(res.best / 60) + ':' + String(Math.floor(res.best % 60)).padStart(2, '0');
        rows.splice(1, 0, ['Best clean run', b, false]);
      }
      $('#doneStats').innerHTML = rows.map(([k, v, w]) =>
        `<div><dt>${k}</dt><dd class="${w ? 'warn' : ''}">${v}</dd></div>`).join('');
      finishCard(true);
      if (n) toast('End of the checklist, ' + n + ' skipped.');
      else toast(clean ? 'Complete — clean run.' : 'Complete.', 'good');
    },
  };
  return K;
}
