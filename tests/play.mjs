/* ============================================================
   PLAY · every checklist, worked from end to end as a student works it.

   Time runs in frames of a sixtieth of a second, because a jet that only starts when
   time comes in quarter seconds does not start for anybody. The student presses only
   what the step points at. Along the way the flying is watched: it has to get where
   each step says, at the rate its note says, and to be over before the next one. Where
   one step runs on into the next there is no levelling off between them.

   node tests/play.mjs [aircraft [procedure]]
   ============================================================ */
import { aircraft } from '../src/aircraft/registry.js';
import { arrived } from '../src/core/flight.js';
import { hotTrigger, launchTarget } from '../src/aircraft/f14b/systems.js';
import { report, student } from './kit.mjs';

const T = report(), ok = T.ok;
const plain = t => String(t || '').replace(/<[^>]+>/g, '');
const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

/* How far each weapon is any use in the trainer's kind of shot, in miles. */
const REACH = { sp: 25, sw: 8, gun: 1.5, ph: 60 };
/* "400-500 ft/min", "about 700 ft/min" */
const rates = st => {
  const m = plain(st.t + ' ' + (st.note || '')).replace(/,(?=\d{3})/g, '').match(/(\d+)(?:\s*(?:-|\u2013|to)\s*(\d+))?\s*(?:ft\/min|feet per minute|fpm)/i);
  return m && [+m[1], +(m[2] || m[1])];
};

const [onlyJet, onlyProc] = process.argv.slice(2);
for (const ac of aircraft.filter(a => !onlyJet || a.id === onlyJet)) {
  console.log('\n' + ac.name + '\n' + '-'.repeat(ac.name.length));
  const known = new Set([...ac.controls, ...ac.gauges].map(c => c.id));
  for (const proc of ac.procedures.filter(p => !onlyProc || p.meta.id === onlyProc)) {
    const who = proc.meta.name + (proc.meta.crew === 'rio' ? ', RIO' : '');
    const me = student(ac, proc), L = proc.steps;
    const lost = new Set(), wild = new Set(), hurried = new Set(), late = [], sink = L.map(() => []);
    const flat = new Set();
    let was = 0, there = true, since = 0, got = null;
    const r = me.run({ watch(S, i, st) {
      const a = S.air;
      if (i !== was) {
        if (L[was].ack && !there) hurried.add('#' + (was + 1));
        was = i; since = S.t; got = null;
      }
      there = arrived(S);
      if (there && got === null) { got = S.t - since; if (got > 75) late.push(`#${i + 1} after ${got.toFixed(0)} s`); }
      const t = me.target(st, S);
      if (t && !/^(comms|kb):/.test(t) && !known.has(t)) lost.add(`#${i + 1} ${t}`);

      sink[i].push(a.vs);
      /* from the moment one of these is there until well into the next */
      const on = k => L[k] && L[k].fly && L[k].fly.through && L[k + 1] && L[k + 1].fly && L[k + 1].fly.vs && L[k].fly.vs;
      const joint = on(i) && there ? i : i && on(i - 1) && S.t - since < 3 ? i - 1 : -1;
      if (joint >= 0) {
        const least = Math.min(Math.abs(L[joint].fly.vs), Math.abs(L[joint + 1].fly.vs));
        if (Math.abs(a.vs) < least * .6) flat.add(`#${joint + 1}`);
      }
      const up = a.alt - a.ground;
      if (up < -1) wild.add(`#${i + 1} ${(-up).toFixed(0)} ft underground`);
      if (a.ias < 100 && a.vs > 200) wild.add(`#${i + 1} climbs at ${a.ias.toFixed(0)} kt`);
      if (a.ias > 0 && a.ias < 60 && Math.abs(a.bank) > 5) wild.add(`#${i + 1} banked at ${a.ias.toFixed(0)} kt`);
      if (up < 1000 && a.ias < 200 && a.vs < -1100) wild.add(`#${i + 1} falls at ${(-a.vs).toFixed(0)} ft/min in the pattern`);
      if (ac.id === 'f14b' && S.bvr && hotTrigger(S)) {
        const w = S.sw.weaponSel, c = launchTarget(S), at = c ? c.rng : Math.min(...S.bvr.contacts.filter(k => !k.gone).map(k => k.rng));
        if (at > (REACH[w] ?? 99) + .1) wild.add(`#${i + 1} HOT TRIG for ${w} at ${at.toFixed(0)} nm`);
      }
    } });
    const S = me.S, step = i => `#${i + 1} ${plain(L[i].t).slice(0, 50)}`;
    ok(who, r.ok, r.ok ? `${L.length} steps in ${mmss(S.t)}` : `stuck at ${step(r.at)}, pointing at ${me.target(L[r.at], S)}`);
    if (!r.ok) r.log[r.at].presses.slice(-4).forEach(p => console.log('           tried ' + p));
    const wrong = [
      S.faults.length && 'faults: ' + S.faults.join(', '),
      lost.size && 'points at nothing: ' + [...lost].join(', '),
      hurried.size && 'gone on before the jet was there: ' + [...hurried].join(', '),
      late.length && 'slow to get there: ' + late.join(', '),
      r.hints.length && 'the hint: ' + [...new Set(r.hints)].join(', '),
      flat.size && 'levels off before the next step takes over: ' + [...flat].join(', '),
      wild.size && [...wild].slice(0, 5).join(', '),
    ].filter(Boolean);

    L.forEach((st, i) => {
      const says = rates(st);
      if (!says || !(st.fly && st.fly.alt !== undefined) || !r.log[i].took) return;
      const [lo, hi] = says, most = Math.max(...sink[i].map(Math.abs));
      const moving = sink[i].map(Math.abs).filter(v => v > 60), held = moving.filter(v => v >= lo - 60 && v <= hi + 60).length;
      if (most > hi + 150 || held < moving.length * .5)
        wrong.push(`#${i + 1} says ${lo === hi ? lo : lo + ' to ' + hi} ft/min, the needle goes to ${most.toFixed(0)} and is there ${Math.round(held / Math.max(1, moving.length) * 100)}% of the time`);
    });
    if (proc.meta.phase === 'landing' && r.ok) {
      const a = S.air, up = a.alt - a.ground;
      if (Math.abs(up) > 3 || a.ias > 60 || Math.abs(a.vs) > 30 || Math.abs(a.bank) > 3)
        wrong.push(`ends at ${a.ias.toFixed(0)} kt, ${up.toFixed(0)} ft up, ${a.vs.toFixed(0)} ft/min, bank ${a.bank.toFixed(0)}`);
    }
    ok('  and nothing on the way is wrong', !wrong.length, wrong.join(' | '));

    /* The drill with switches left wrong: following the steps has to put every one right. */
    const wrongly = proc.meta.scramble || [];
    if (wrongly.length) {
      const it = student(ac, proc), K = it.K, left = new Set();
      wrongly.forEach(id => { if (it.S.sw[id] !== ac.scramble[id] && !K.solvedBy(id, ac.scramble[id])) { it.S.sw[id] = ac.scramble[id]; left.add(id); } });
      const n = left.size;
      const q = it.run({ watch: s => left.forEach(id => { if (s.sw[id] !== ac.scramble[id]) left.delete(id); }) });
      ok('  switches left wrong: the steps find them', n > 0 && q.ok && !left.size,
        !n ? 'none of its list can be set wrong' : !q.ok ? 'stuck at ' + step(q.at) : left.size ? 'never put right: ' + [...left].join(', ') : `${n} of them`);
    }
  }
}

console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nEvery checklist plays through\n');
process.exit(T.bad ? 1 : 0);
