/* ============================================================
   THE DRAWN JETS · the same questions readings.mjs asks of the two with photos:
   do the needles go the right way, do the engines start in frames as a browser
   runs them, does the fuel go where the gauges say? And is the jet what its sheet says?

   node tests/drawn.mjs [aircraft]
   ============================================================ */
import { existsSync, readFileSync } from 'node:fs';
import { aircraft } from '../src/aircraft/registry.js';
import { createSim } from '../src/core/sim.js';
import { flyTo } from '../src/core/flight.js';
import { report } from './kit.mjs';

const T = report(), ok = T.ok, only = process.argv[2];
for (const ac of aircraft.filter(a => a.drawn && (!only || a.id === only))) {
  console.log('\n' + ac.name + '\n' + '-'.repeat(ac.name.length));
  const airborne = ac.procedures.find(p => p.meta.phase === 'landing') || ac.procedures.find(p => p.steps.some(s => s.fly) && p.setup);
  const fly = (to, seconds, from = {}) => {
    const sim = createSim(ac);
    airborne.setup(sim);
    Object.assign(sim.S.air, { ias: 300, alt: 5000, hdg: 90, bank: 0, vs: 0 }, from);
    flyTo(sim.S, [{ fly: to }], 0);
    for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60);
    return sim.S;
  };

  /* ---------------- which way things go ---------------- */
  const right = fly({ hdg: 180 }, 4), left = fly({ hdg: 0 }, 4);
  ok('a turn to the right banks right and heading goes up', right.air.bank > 20 && right.air.hdg > 95);
  ok('and to the left, left and down', left.air.bank < -20 && left.air.hdg < 85);
  const S0 = fly({ hdg: 90 }, 1), as = air => ({ ...S0, air: { ...S0.air, ...air } });
  const says = (g, air) => { try { return g.read(as(air)); } catch (e) { return ''; } };
  const adi = ac.gauges.filter(g => /right bank/.test(says(g, { bank: 30, pitch: 0 })));
  ok('there is a horizon, and it says which way it leans', adi.length > 0 && adi.every(g => /left bank/.test(says(g, { bank: -30, pitch: 0 })) && /nose up/.test(says(g, { bank: 0, pitch: 10 })) && /nose down/.test(says(g, { bank: 0, pitch: -10 }))), adi.map(g => g.id).join(', '));
  const moves = (what, a, b) => ac.gauges.filter(g => { try { return JSON.stringify(g.data(as(a))) !== JSON.stringify(g.data(as(b))); } catch (e) { return false; } }).map(g => g.id);
  for (const [what, a, b] of [['airspeed', { ias: 150 }, { ias: 300 }], ['height', { alt: 1000 }, { alt: 9000 }], ['heading', { hdg: 90 }, { hdg: 180 }]]) {
    const g = moves(what, a, b);
    ok(`something shows ${what}`, g.length > 0, g.slice(0, 4).join(', '));
  }
  for (const [what, to, from] of [['down', { alt: 600, vs: 700 }, { alt: 1500, ias: 150 }], ['up', { alt: 6000, vs: 1500 }, { alt: 3000 }]]) {
    const sim = createSim(ac);
    airborne.setup(sim);
    Object.assign(sim.S.air, { ias: 300, vs: 0, bank: 0 }, from);
    flyTo(sim.S, [{ fly: { hdg: sim.S.air.hdg, ias: sim.S.air.ias, ...to } }], 0);
    const run = s => { for (let i = 0; i < s * 60; i++) sim.tick(1 / 60); };
    run(8);
    const a = sim.S.air.alt, vs = sim.S.air.vs;
    run(10);
    ok(`going ${what}, the climb needle and the altimeter agree`, Math.abs((sim.S.air.alt - a) * 6 - vs) < 40, `${vs.toFixed(0)} ft/min`);
  }
  const slow = fly({ alt: 2000, ias: 150 }, 3, { alt: 0, ias: 40 });
  ok('nothing climbs before it has flying speed', slow.air.ias > 120 || slow.air.alt < 1);

  /* ---------------- engines ---------------- */
  const st = ac.start;
  ok('the sheet says how the engines are started', !!(st && st.crank && st.idle));
  if (st) for (const [hz, rate] of [[60, 1], [144, 1], [60, 4]]) {
    const sim = createSim(ac), S = sim.S, run = s => { for (let i = 0; i < s / rate * hz; i++) sim.tick(1 / hz); }, notes = [];
    S.rate = rate;
    st.ready(sim); run(st.wait);
    for (const [side, turn, light, feed] of st.crank) {
      if (turn) turn(sim);
      let t = 0;
      while (S.eng[side].n2 < light - .1 && t < 90) { run(1); t++; }
      if (t >= 90) { notes.push(`${side} stuck at ${S.eng[side].n2.toFixed(1)} %`); continue; }
      feed(sim); run(100);
      const n = S.eng[side].n2;
      notes.push(n < st.idle[0] || n > st.idle[1] || !S.eng[side].lit ? `${side} at ${n.toFixed(0)} %` : `${side} ${t} s to ${light} %`);
    }
    ok(`every engine starts from rest at ${hz} frames a second, ${rate}x`, notes.length === new Set(Object.values(S.eng)).size && notes.every(n => / s to /.test(n)) && !S.faults.length, notes.concat(S.faults).join(', '));
  }
  {
    const sim = createSim(ac), S = sim.S;
    ac.procedures.find(p => p.meta.phase === 'shutdown').setup(sim);
    const was = S.fuel, all = [...new Set(Object.values(S.eng))];
    let flow = 0;
    for (let i = 0; i < 600 * 60; i++) { sim.tick(1 / 60); flow += all.reduce((n, e) => n + e.ff, 0) / 3600 / 60; }
    ok('ten minutes at idle burns what the flow says', Math.abs(was - S.fuel - flow) < flow * .05 && flow > 5, `${(was - S.fuel).toFixed(0)}, the flow adds up to ${flow.toFixed(0)}`);
  }

  /* ---------------- the pictures ---------------- */
  const file = p => new URL('../' + p, import.meta.url);
  const gone = ac.views.flatMap(v => [v.src, v.src.replace('.jpg', '.webp')]).filter(p => !existsSync(file(p)));
  ok('every picture is on the disk', !gone.length, gone.join(', '));
  const lost = ac.controls.filter(c => !c.tray && !(ac.parts[c.view] && ac.parts[c.view].parts[c.id]));
  ok('every control has its cut-out in its own picture', !lost.length, lost.map(c => c.id).join(', '));
  const small = ac.controls.filter(c => !c.tray && c.states && Math.min(c.w, c.h) < 24);
  ok('nothing is too small to press', !small.length, small.map(c => `${c.id} ${c.w}x${c.h}`).join(', '));
  /* ours alone: a DCS picture has no business in a folder of drawings */
  ok('its credits say the cockpit is a drawing', readFileSync(file('CREDITS.md'), 'utf8').includes(ac.name));
}
console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nThe drawn jets hold together\n');
process.exit(T.bad ? 1 : 0);
