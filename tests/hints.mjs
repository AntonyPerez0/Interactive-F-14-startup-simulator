/* ============================================================
   HINTS · what the page tells you to do, done word for word.

   Every step of every checklist is reached as a student reaches it. Then, on a copy of
   the jet, switches are put wrong with real clicks, and two things have to hold:
   whatever the step points at is there to be pressed, in the photos or among the levers,
   and doing what the line under it says, and nothing else, gets the step done.

   node tests/hints.mjs [aircraft [procedure]]
   ============================================================ */
import { aircraft } from '../src/aircraft/registry.js';
import { createSim } from '../src/core/sim.js';
import { createChecklist } from '../src/core/checklist.js';
import { createViews, OFF_PHOTO } from '../src/core/views.js';
import { holdOf, howTo, placard } from '../src/core/howto.js';
import { report, student } from './kit.mjs';

const T = report(), ok = T.ok;
const TICK = .1, PRESSES = 24;
const few = l => { const u = [...new Set(l)]; return u.slice(0, 6).join(' | ') + (u.length > 6 ? ` | and ${u.length - 6} more` : ''); };

const [onlyJet, onlyProc] = process.argv.slice(2);
for (const ac of aircraft.filter(a => !onlyJet || a.id === onlyJet)) {
  console.log('\n' + ac.name + '\n' + '-'.repeat(ac.name.length));
  const control = id => ac.controls.find(c => c.id === id);
  const gauge = id => ac.gauges.find(g => g.id === id);
  const lever = c => (OFF_PHOTO[ac.id][c.id] || [])[2] || 'bat';

  for (const proc of ac.procedures.filter(p => !onlyProc || p.meta.id === onlyProc)) {
    const who = proc.meta.name + (proc.meta.crew === 'rio' ? ', RIO' : ''), L = proc.steps;

    /* the jet as each step finds it */
    const met = [], me = student(ac, proc);
    met[0] = structuredClone(me.S);
    me.run({ watch(S, i) { met[i] ??= structuredClone(S); } });

    /* That jet again, and the checklist standing at that step. */
    const at = (i, S) => {
      const sim = createSim(ac);
      sim.S = structuredClone(S);
      const K = createChecklist(sim, ac);
      K.procedure = proc;
      K.sync().fill(true, 0, i);
      K.curStep = i;
      return { sim, K, S: sim.S };
    };
    const seat = ac.views.filter(v => v.crew === proc.meta.crew).map(v => v.id);
    const seen = r => (ac.sharedViews[r.view] || [r.view]).some(v => seat.includes(v));
    const levers = me.K.touches();
    /* why it cannot be pressed or looked at, or nothing if it can */
    const missing = (id, S) => {
      const [kind, what] = id.split(':');
      if (kind === 'comms') return ac.menus[what] && (what === 'ground' || what === (proc.meta.crew === 'pilot' && ac.menus.jester ? 'jester' : 'pilot')) ? '' : 'no such crew to call';
      if (kind === 'kb') return what === 'close' || ac.kneeboard.pages.some(p => p.id === what) ? '' : 'no such page';
      const c = control(id), g = gauge(id);
      if (!c && !g) return 'no such thing';
      if (c && c.tray) return levers.has(id) ? '' : 'not among the levers';
      if (!seen(c || g)) return 'in no photo of this seat';
      return c && c.live && !c.live(S) ? 'dead button' : '';
    };
    /* every position of a switch a student can click it to from here, with the jet as that leaves it */
    const askew = (S, c) => {
      const out = [], was = S.sw[c.id], had = new Set([was]);
      const tries = c.stack ? c.states.map((v, k) => [[1, (k + .5) / c.states.length]]) : [1, -1].flatMap(d => c.states.slice(1).map((v, k) => Array(k + 1).fill([d, null])));
      for (const clicks of tries) {
        const sim = createSim(ac);
        sim.S = structuredClone(S);
        clicks.forEach(([d, f]) => sim.click(c.id, d, f));
        const v = sim.S.sw[c.id];
        if (had.has(v)) continue;
        had.add(v);
        sim.tick(TICK);
        out.push({ v, S: sim.S });
      }
      return out;
    };

    const lost = [], blind = [], wrong = [];
    let cues = 0, followed = 0;
    L.forEach((st, i) => {
      const S = met[i];
      if (!S) return;
      [].concat(st.look || [], st.ctx || []).forEach(id => { const no = !control(id) && !gauge(id) && 'no such thing'; if (no) lost.push(`#${i + 1} ${id}: ${no}`); });
      if (st.ack && typeof st.tgt === 'string' && gauge(st.tgt) && !st.look) blind.push(`#${i + 1} ${st.tgt}`);

      /* what it points at */
      const cue = (S, after) => {
        const id = at(i, S).K.target();
        cues++;
        const no = id && missing(id, S);
        if (no) lost.push(`#${i + 1} ${id}${after}: ${no}`);
      };
      cue(S, '');
      if (typeof st.tgt === 'function' || st.first)
        for (const c of ac.controls) if (c.states && c.states.length > 1 && !(c.live && !c.live(S)))
          askew(S, c).forEach(x => cue(x.S, ` with ${c.id} at ${x.v}`));

      /* and what it says to do about it */
      const named = [st.tgt, st.first, st.done].map(f => typeof f === 'function' ? f.toString() : `'${f}'`).join();
      const ids = new Set([...named.matchAll(/'(\w+)'|s\.sw\.(\w+)/g)].map(m => m[1] || m[2]).concat(st.ctx || [], at(i, S).K.target() || []));
      const mine = [...ids].map(control).filter(c => c && c.states && c.states.length > 1 && !c.pb);
      const from = [{ S, say: '' }, ...mine.flatMap(c => askew(S, c).map(x => ({ S: x.S, say: ` from ${c.id} at ${x.v}` })))];
      from.forEach((f, n) => {
        // a mouse one time, a finger the next, and the finger set either way
        const no = follow(i, f.S, n % 3 ? { touch: true, tap: n % 3 === 1 ? 1 : -1 } : {});
        followed++;
        if (no) wrong.push(`#${i + 1}${f.say}: ${no}`);
      });
    });
    ok(who, !lost.length && !blind.length, few(lost.concat(blind.map(b => b + ' is to be checked and never shown'))) || `${cues} cues, all of them there`);
    ok('  and the hints, done to the letter, get there', !wrong.length, few(wrong) || `${followed} ways in`);

    function follow(i, S0, { touch = false, tap = 1 } = {}) {
      const st = L[i], { sim, K, S } = at(i, S0), V = createViews(sim, ac);
      V.levers = ac.controls.filter(c => c.tray || c.peek).map(c => ({ c, kind: lever(c), spots: [] }));
      const there = () => { try { return st.ack ? !K.wants() : !!st.done(S); } catch (e) { return false; } };
      let presses = 0, last = '';
      for (let t = 0; t < 900;) {
        K._want = null;                                    // it holds an answer for two real seconds
        if (there()) return '';
        const id = K.target(), c = control(id);
        if (!c || !c.states) { if (id && !gauge(id)) return ''; sim.tick(TICK); t += TICK; if (id && gauge(id) && gauge(id).hits) return ''; continue; }
        const no = missing(id, S);
        if (no) return `sent to ${id}, ${no}`;
        const own = typeof st.how === 'function' ? st.how(S) : st.how;
        const says = howTo(K, { touch, tap, knob: c => lever(c) === 'press' });
        if (!says || /^Not yet/.test(says)) { sim.tick(TICK); t += TICK; continue; }
        if (++presses > PRESSES) return `${PRESSES} presses on, still "${says}"`;
        last = says;
        const way = /^(?:(Left-click|Click|Tap)|(Right-click)|Press (Up|Down), then tap) it(?: (twice|(\d+) times))?(?: to (.+?))?( first)?\.$/.exec(says);
        if (says === own || holdOf(c, S) || says === 'Press it.') sim.click(id, 1);
        else if (way) {
          if (way[3]) tap = way[3] === 'Up' ? 1 : -1;
          const d = way[2] ? -1 : touch ? tap : 1;
          for (let n = way[4] === 'twice' ? 2 : +way[5] || 1; n--;) sim.click(id, d);
          if (way[6] && placard(c, S.sw[id]) !== way[6]) return `"${says}" leaves ${id} at ${placard(c, S.sw[id])}`;
        } else {
          const to = /^Press (.+)\.$/.exec(says)[1], k = c.states.findIndex(v => placard(c, v) === to);
          if (c.stack && k >= 0) sim.click(id, 1, (k + .5) / c.states.length);
          else if (c.tray && k >= 0) V.moveLever(id, c.states[k]);
          else if ((c.pb && to === c.says(S) || c.name.startsWith(to)) && c.kind === 'push') sim.click(id, 1);
          else return `"${says}" names nothing on ${id}`;
          if ((c.stack || c.tray) && S.sw[id] !== c.states[k] && !c.spring && ac.controls.find(x => x.id === id) && lever(c) !== 'modes' && lever(c) !== 'press') return `"${says}" leaves ${id} at ${placard(c, S.sw[id])}`;
        }
        sim.tick(TICK); t += TICK;
      }
      return last ? `after "${last}" nothing more, and not done` : 'nothing to do, and not done';
    }
  }
}

console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nEvery hint does what it says\n');
process.exit(T.bad ? 1 : 0);
