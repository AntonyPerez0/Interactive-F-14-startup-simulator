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
import { askew, obey, report, student, views } from './kit.mjs';

const T = report(), ok = T.ok;
const TICK = .1, PRESSES = 24;
const few = l => { const u = [...new Set(l)]; return u.slice(0, 6).join(' | ') + (u.length > 6 ? ` | and ${u.length - 6} more` : ''); };

const [onlyJet, onlyProc] = process.argv.slice(2);
for (const ac of aircraft.filter(a => !onlyJet || a.id === onlyJet)) {
  console.log('\n' + ac.name + '\n' + '-'.repeat(ac.name.length));
  const control = id => ac.controls.find(c => c.id === id);
  const gauge = id => ac.gauges.find(g => g.id === id);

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
    const lost = [], blind = [], wrong = [];
    let cues = 0, followed = 0;
    L.forEach((st, i) => {
      const S = met[i];
      if (!S) return;
      [].concat(st.look || [], st.ctx || []).forEach(id => { const no = !control(id) && !gauge(id) && 'no such thing'; if (no) lost.push(`#${i + 1} ${id}: ${no}`); });
      if (st.ack && typeof st.tgt === 'string' && gauge(st.tgt) && !st.look) blind.push(`#${i + 1} ${st.tgt}`);

      /* what it points at */
      const cue = (S, after) => {
        /* that press was the step itself: the page is at the next one, and a button that has done its work may be gone */
        if (after && !st.ack && (() => { try { return !!st.done(S); } catch (e) { return false; } })()) return;
        const id = at(i, S).K.target();
        cues++;
        const no = id && missing(id, S);
        if (no) lost.push(`#${i + 1} ${id}${after}: ${no}`);
      };
      cue(S, '');
      if (typeof st.tgt === 'function' || st.first)
        for (const c of ac.controls) if (c.states && c.states.length > 1 && !(c.live && !c.live(S)))
          askew(ac, S, c, TICK).forEach(x => cue(x.S, ` with ${c.id} at ${x.v}`));

      /* and what it says to do about it */
      const named = [st.tgt, st.first, st.done].map(f => typeof f === 'function' ? f.toString() : `'${f}'`).join();
      const ids = new Set([...named.matchAll(/'(\w+)'|s\.sw\.(\w+)/g)].map(m => m[1] || m[2]).concat(st.ctx || [], at(i, S).K.target() || []));
      const mine = [...ids].map(control).filter(c => c && c.states && c.states.length > 1 && !c.pb);
      const from = [{ S, say: '' }, ...mine.flatMap(c => askew(ac, S, c, TICK).map(x => ({ S: x.S, say: ` from ${c.id} at ${x.v}` })))];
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
      const st = L[i], { sim, K, S } = at(i, S0), V = views(ac, sim);
      const hand = { touch, tap };
      const there = () => { try { return st.ack ? !K.wants() : !!st.done(S); } catch (e) { return false; } };
      let presses = 0, last = '';
      for (let t = 0; t < 900;) {
        K._want = null;                                    // it holds an answer for two real seconds
        if (there()) return '';
        const id = K.target(), c = control(id);
        if (!c || !c.states) { if (id && !gauge(id)) return ''; sim.tick(TICK); t += TICK; if (id && gauge(id) && gauge(id).hits) return ''; continue; }
        const no = missing(id, S);
        if (no) return `sent to ${id}, ${no}`;
        const did = obey(ac, K, V, hand);
        if (did.no) return did.no;
        if (!did.says) { sim.tick(TICK); t += TICK; continue; }
        if (++presses > PRESSES) return `${PRESSES} presses on, still "${did.says}"`;
        last = did.says;
        sim.tick(TICK); t += TICK;
      }
      return last ? `after "${last}" nothing more, and not done` : 'nothing to do, and not done';
    }
  }
}

console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nEvery hint does what it says\n');
process.exit(T.bad ? 1 : 0);
