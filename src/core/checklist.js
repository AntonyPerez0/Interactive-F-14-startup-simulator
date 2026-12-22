/* ============================================================
   CORE · CHECKLIST
   Renders whichever procedure is active and ticks its steps off
   by watching aircraft state. Steps are gated in order, so a step
   whose condition happens to hold on a cold jet still waits its
   turn rather than passing for free.
   ============================================================ */
import { $, el, media, put, toast } from './dom.js';
import { flyTo, arrived } from './flight.js';

export function createChecklist(sim, ac) {
  const K = {
    sim, ac,
    procedure: ac.procedures[0],
    done: {},                       // keyed by procedure id, so lists can never cross
    curStep: 0,
    completed: false, skips: 0, runStart: 0,
    ackT: 0, ackHold: 5,          // a flown step confirms itself after this many seconds

    steps() { return this.procedure.steps; },
    key()   { return this.procedure.meta.id; },

    /* the completion array is always exactly as long as the list on screen */
    sync() {
      const k = this.key(), n = this.steps().length;
      if (!this.done[k] || this.done[k].length !== n) this.done[k] = new Array(n).fill(false);
      return this.done[k];
    },

    setProcedure(p) {
      this.procedure = p;
      this.completed = false;
      this.skips = 0;
      this.said = false;
      this.runStart = sim.S.t;
      $('#done').classList.add('gone');
      this.build();
      this._lastNow = -1;
    },

    resetProgress() {
      this.done = {};
      this.sync();
      this.curStep = 0;
      this.completed = false;
      this.skips = 0;
      this.said = false;
      this.runStart = sim.S.t;
      $('#done').classList.add('gone');
    },

    /* Sections fold. The one you are in is open and the rest show how far they
       have got, until you open another to read ahead. */
    build() {
      this.sync();
      const b = $('#board');
      $('#rail').appendChild($('#nowacts'));     // out of the step first, or it goes with it
      b.innerHTML = '';
      b.dataset.key = this.key();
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
          `<div class="do">${st.ack && st.tgt ? 'Check this now' : 'Do this now'}</div>` +
          `<div class="what">${st.t}</div>` +
          (st.note ? `<div class="note">${st.note}</div>` : '') +
          (keys ? `<div class="keys">In DCS: ${keys}</div>` : '') +
          `<div class="where" data-where></div></div>`;
        d.classList.toggle('ack', !!st.ack);
        d.addEventListener('click', () => {
          // a step that is flown rather than switched is confirmed by tapping it
          if (st.ack && i === this.curStep) { this.confirm(); return; }
          this.rows.forEach(r => r.classList.toggle('peek', r === d));   // its note, to read ahead
          this.curStep = i;
          this.onHint?.();
        });
        b.appendChild(d);
        this.rows.push(d);
      });

      /* one bar per section, as wide as the section is long */
      const bar = $('#progwrap');
      bar.innerHTML = '';
      this.groups.forEach(g => {
        const seg = el('div', 'seg');
        seg.style.flexGrow = g.steps.length;
        seg.appendChild(g.fill = el('i'));
        bar.appendChild(seg);
      });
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
      for (let i = 0; i < L.length; i++) {
        if (done[i]) continue;
        if (L[i].ack) break;                 // waits for you to confirm it
        let ok = false;
        try { ok = L[i].done(S) && !this.waiting(L[i]); } catch (e) {}
        if (ok) { done[i] = true; continue; }
        break;
      }
      const i = done.findIndex(d => !d);
      this.curStep = i < 0 ? L.length - 1 : i;
      if (this.curStep !== was) { this.ackT = 0; this.said = false; }
      flyTo(S, L, this.curStep);

      /* A step that is flown rather than switched can be tapped, or it confirms
         itself after a short dwell so the pattern keeps moving, counted from when
         the jet has got to where the step wants it. Real seconds, not aircraft
         seconds, so time compression does not blitz through it. */
      const cur = L[this.curStep];
      if (cur && cur.ack && !done[this.curStep]) {
        const hold = cur.hold ?? this.ackHold;
        if (this.waiting(cur) || !arrived(S)) this.ackT = 0;
        else if (hold > 0 || this.said) {
          this.ackT += dtReal;
          if (this.said || this.ackT >= hold) { done[this.curStep] = true; this.ackT = 0; }
        }
      } else {
        this.ackT = 0;
      }
    },

    current() { return this.steps()[this.curStep]; },

    /* What a step is still waiting on that is not yours to do, in words: `wait`
       on a step returns them, or nothing once it can go ahead. "At 250 kt, gear
       down" is not done at 300. */
    waiting(st) { return (st.wait && st.wait(sim.S)) || ''; },

    /* You say a flown step is done. If the jet is not there yet it hurries. */
    confirm() {
      const st = this.current();
      if (!st || !st.ack || this.completed) return;
      this.said = true;
      if (arrived(sim.S)) this.sync()[this.curStep] = true;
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

    /* a step's tgt may be a string or a function of state, so a multi-press
       sequence can walk the cue from one control to the next as you go. `first`
       names a control that has to be put right before the target will respond,
       and returns false once it has been. */
    target() {
      const st = this.current();
      if (!st) return null;
      const pre = st.first && st.first(sim.S);
      if (pre) return pre;
      if (!st.tgt) return null;
      const t = typeof st.tgt === 'function' ? st.tgt(sim.S) : st.tgt;
      return t || null;
    },

    skip() {
      if (this.completed || this.sync()[this.curStep]) return;   // nothing left to skip
      this.sync()[this.curStep] = true;
      this.skips++;
      toast('Step skipped.');
    },

    render() {
      const done = this.sync();
      const board = $('#board');
      if (board.dataset.key !== this.key() || !this.rows || this.rows.length !== this.steps().length) {
        this.build();
        this._lastNow = -1;
      }
      this.rows.forEach((d, i) => {
        d.classList.toggle('done', !!done[i]);
        d.classList.toggle('now', i === this.curStep && !done[i]);
      });

      const n = done.filter(Boolean).length, total = this.steps().length;
      const all = n === total;
      const cs = this.current();
      const here = this.groups.find(g => g.steps.includes(this.curStep));
      this.groups.forEach(g => {
        const got = g.steps.filter(i => done[i]).length;
        if (g.got === got) return;
        g.got = got;
        g.count.textContent = got + ' of ' + g.steps.length;
        g.node.classList.toggle('all', got === g.steps.length);
        g.fill.style.width = (got / g.steps.length * 100) + '%';
      });
      put($('#phaseName'), all ? 'Complete' : (here ? here.name : '—'));
      put($('#stepcount'), all ? `${total} steps` : `Step ${this.curStep + 1} of ${total}`);

      /* A flown step counts itself down on its own button. */
      const flown = !!(cs && cs.ack && !all);
      const hold = flown ? (cs.hold ?? this.ackHold) : 0;
      const ok = $('#btnOk');
      ok.classList.toggle('gone', !flown);
      $('#btnHint').classList.toggle('gone', flown && !cs.tgt);
      $('#btnHint').classList.toggle('go', !flown);
      if (flown) put(ok, hold > 0 ? 'Done (' + Math.max(1, Math.ceil(hold - this.ackT)) + ')' : 'Done');

      const row = this.rows[this.curStep];
      const where = !all && this.whereIs ? this.whereIs() : '';
      if (row && (where !== this._where || this._lastNow !== this.curStep)) {
        this._where = where;
        row.querySelector('[data-where]').textContent = where;
      }

      if (all && !this.completed) { this.completed = true; this.showComplete(); }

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
      const clean = this.skips === 0 && S.faults.length === 0;
      /* Each procedure says what finishing it actually means. A shutdown does
         not leave you ready to taxi. */
      const M = this.procedure.meta;
      const fallback = { startup:'Ready to Taxi', takeoff:'Airborne', landing:'Down and Clear',
                         combat:'Weapon Away', shutdown:'Secured' };
      const end = M.ending || { title: fallback[M.phase] || 'Complete', sub:'' };
      $('#doneTitle').firstChild.textContent = end.title;
      $('#doneSub').textContent = (end.sub ? end.sub + ' ' : '') +
        M.name + ', ' + this.steps().length + ' steps.';
      const res = this.onFinish
        ? this.onFinish({ seconds: secs, skips: this.skips, faults: S.faults.length })
        : null;
      const rows = [
        ['Aircraft time', mmss + (res && res.isBest ? '   NEW BEST' : ''), false],
        ['Steps skipped', this.skips === 0 ? 'none' : String(this.skips), this.skips > 0],
        ['Faults logged', S.faults.length === 0 ? 'none'
          : S.faults.map(f => '<small>' + f + '</small>').join(''), S.faults.length > 0],
      ];
      // one line of context that suits the phase
      if (M.phase === 'startup')
        rows.push(['Alignment', S.ins.mode ? S.ins.mode.toUpperCase() : '—', false]);
      else if (M.phase === 'combat') {
        if (S.bvr) rows.push(['Weapons away', String(S.bvr.fired), false]);
      } else if (M.phase === 'shutdown' && M.crew === 'rio')   // no throttles back there
        rows.push(['WCS', S.rio.wcsUp ? 'still up' : 'down', S.rio.wcsUp]);
      else if (M.phase === 'shutdown')
        rows.push(['Engines', S.eng.L.n2 < 1 && S.eng.R.n2 < 1 ? 'both run down' : 'still turning',
                   !(S.eng.L.n2 < 1 && S.eng.R.n2 < 1)]);
      else
        rows.push(['Fuel remaining', Math.round(S.fuel) + ' lb', false]);
      if (res && res.best != null) {
        const b = Math.floor(res.best / 60) + ':' + String(Math.floor(res.best % 60)).padStart(2, '0');
        rows.splice(1, 0, ['Best clean run', b, false]);
      }
      $('#doneStats').innerHTML = rows.map(([k, v, w]) =>
        `<div><dt>${k}</dt><dd class="${w ? 'warn' : ''}">${v}</dd></div>`).join('');
      $('#done').classList.remove('gone');
      toast(clean ? 'Complete — clean run.' : 'Complete.', 'good');
    },
  };
  return K;
}
