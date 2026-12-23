/* ============================================================
   READINGS · do the dials say what the jet is doing?

   The other suites only ask that an instrument draws. This one follows the needle
   to the photo: with the jet in a known state, does the tip of it point at the mark
   printed for that number? The marks were read off the photos, in photo pixels, and
   not taken from the instruments' own tables. After that come the things a reversed
   sign or a wrong rate would teach: banks, turns, climbs, engines and fuel.
   ============================================================ */
import { createSim } from '../src/core/sim.js';
import { aircraft } from '../src/aircraft/registry.js';
import { flyTo } from '../src/core/flight.js';
import { report, fakePage, painted, bearing, apart } from './kit.mjs';

fakePage();
const T = report(), ok = T.ok;
const [f14, f18] = ['f14b', 'fa18c'].map(id => aircraft.find(a => a.id === id));
const G = (ac, id) => { const g = ac.gauges.find(x => x.id === id); if (!g) throw new Error('no instrument ' + id); return g; };

/* a jet with both engines at idle and its generators on the line */
function running(ac) {
  const sim = createSim(ac);
  ac.procedures.find(p => p.meta.phase === 'shutdown' && p.meta.crew !== 'rio').setup(sim);
  for (let i = 0; i < 60 * 20; i++) sim.tick(1 / 60);
  return sim;
}
const SIMS = { f14b: running(f14), fa18c: running(f18) };
/* the same jet with some of its numbers put where we want them */
const jet = (ac, air = {}, over = {}) => {
  const S = SIMS[ac.id].S;
  return { ...S, eng: { L: { ...S.eng.L }, R: { ...S.eng.R } }, ...over, sw: { ...S.sw, ...over.sw }, air: { ...S.air, ground: 0, ...air } };
};

/* ---------------- needles against the printed marks ----------------
   hub, and the tip of the needle where the cut-out was photographed (or lies on its
   bench), then for each state the mark it should point at. */
const DIALS = [
  [f14, 'inVsi', 'vsiNeedle', [369.5, 338.9], [427.8, 351], [
    ['0 ft/min', { vs: 0 }, [310.5, 340]], ['1,000 up', { vs: 1000 }, [349, 279]], ['1,000 down', { vs: -1000 }, [350, 400.8]],
    ['500 up', { vs: 500 }, [316.8, 301.8]], ['500 down', { vs: -500 }, [320.9, 381.8]], ['2,000 down', { vs: -2000 }, [392.5, 399.3]],
    ['4,000 up', { vs: 4000 }, [422.1, 302]]]],
  [f14, 'inAsi', 'asiNeedle', [550.8, 306.7], [550.8, 380], [
    ['80 kt', { ias: 80 }, [583.7, 226.2]], ['100 kt', { ias: 100 }, [604, 235.7]], ['120 kt', { ias: 120 }, [620.3, 251.5]],
    ['150 kt', { ias: 150 }, [637, 285.8]], ['300 kt', { ias: 300 }, [544.2, 342.3]]]],
  [f14, 'inAlt', 'altNeedle', [535.2, 518.8], [535.2, 433], [
    ['200 ft', { alt: 200 }, [619.5, 492.2]], ['1,500 ft', { alt: 1500 }, [535.8, 605.8]], ['800 ft', { alt: 800 }, [449.5, 492.2]]]],
  [f14, 'ndRadalt', 'raltNeedle', [325.5, 524.5], [80, 37], [
    ['100 ft', 100, [383.5, 459.8]], ['200 ft', 200, [412.7, 511.8]], ['600 ft', 600, [316.3, 610.7]], ['1,000 ft', 1000, [251, 572.3]],
    ['3,000 ft', 3000, [237.3, 513.8]]]
    .map(([n, h, m]) => [n, { alt: h }, m, { sw: { radAltKnob: 'on' }, radalt: { ...SIMS.f14b.S.radalt, value: h, bitDone: true } }])],
  [f14, 'inG', 'gNeedle', [1522.2, 780.9], [80, 150], [
    ['4 g', { g: 4 }, [1501.4, 735.5]], ['2 g', { g: 2 }, [1474.3, 764.3]], ['6 g', { g: 6 }, [1540, 735.5]]], -1],
  [f14, 'dgHyd', 'hydL', [369.6, 914.7], [388.5, 915], [
    ['COMB 3,000', {}, [391, 914.7], { hydComb: 3000, hydFlt: 0 }], ['COMB 0', {}, [369.6, 935.5], { hydComb: 0, hydFlt: 3000 }]]],
  [f14, 'dgHyd', 'hydR', [428.8, 914.7], [410, 915], [
    ['FLT 0', {}, [428.8, 935.5], { hydComb: 3000, hydFlt: 0 }], ['FLT 3,000', {}, [407, 914.7], { hydComb: 0, hydFlt: 3000 }]]],
  ...[['L', 'nozNL', [373.9, 781.7], [388.1, 763], [362.3, 801.9], [351.4, 781.4]], ['R', 'nozNR', [438.2, 779.4], [452.6, 761.3], [426.1, 799.3], [415, 779.5]]]
    .map(([side, name, hub, tip, open, shut]) => [f14, 'dgNoz', name, hub, tip, [['open', 100, open], ['shut', 0, shut]].map(([w, v, m]) =>
      [side + ' ' + w, {}, m, { eng: { L: { ...SIMS.f14b.S.eng.L, noz: side === 'L' ? v : 40 }, R: { ...SIMS.f14b.S.eng.R, noz: side === 'R' ? v : 40 } } }])]),

  [f18, 'dgStbyAsi', 'asi', [1131.2, 679.6], [1131.4, 650], [
    ['100 kt', { ias: 100 }, [1154.9, 661.3]], ['150 kt', { ias: 150 }, [1157, 694.9]], ['200 kt', { ias: 200 }, [1119.1, 707]], ['300 kt', { ias: 300 }, [1107, 697.7]]]],
  [f18, 'dgStbyAlt', 'alt', [1220.5, 679.3], [1229.6, 655.3], [
    ['500 ft', { alt: 500 }, [1219.9, 706.3]], ['1,200 ft', { alt: 1200 }, [1247.7, 671.6]]]],
  [f18, 'dgStbyVvi', 'vsi', [1310.8, 679.7], [1290.5, 679.9], [
    ['0 ft/min', { vs: 0 }, [1281, 679.9]], ['1,000 up', { vs: 1000 }, [1299.9, 653.9]], ['1,000 down', { vs: -1000 }, [1297.7, 707.3]],
    ['2,000 up', { vs: 2000 }, [1317.4, 650.9]], ['2,000 down', { vs: -2000 }, [1315.6, 707.7]]]],
  [f18, 'dgRadAlt', 'radF', [1421.8, 878.3], [1416.5, 845.9], [
    ['0 ft', 0, [1413.7, 837.9]], ['200 ft', 200, [1462.8, 872.9]], ['300 ft', 300, [1459.7, 901.6]], ['1,000 ft', 1000, [1382.5, 887.7]]]
    .map(([n, h, m]) => [n, { alt: h }, m, { sw: { radAltKnob: '200' } }])],
  ...['a', 'b'].map((sys, i) => [f18, 'dgHydPress', 'hydF', [1424.2, 984.4], [1396.4, 985.3], [
    ['0 psi', 0, [1452.7, 978.3]], ['1,000 psi', 1000, [1446.8, 1007.9]], ['2,000 psi', 2000, [1415.4, 1012.3]], ['4,000 psi', 4000, [1405.2, 958]]]
    .map(([n, p, m]) => [`HYD ${i + 1} ${n}`, {}, m, { hyd: { ...SIMS.fa18c.S.hyd, a: 3000, b: 3000, [sys]: p } }]), i]),
];

console.log('\nNeedles against the printed marks');
console.log('---------------------------------');
for (const [ac, id, name, hub, tip, states, nth] of DIALS) {
  const g = G(ac, id), off = [];
  for (const [what, air, mark, over] of states) {
    const p = await painted(g, jet(ac, air, over));
    const by = apart(bearing(hub, p.where(name, tip, nth ?? 0)), bearing(hub, mark));
    if (by > 4) off.push(`${what}: ${by.toFixed(0)}\u00b0 out`);
  }
  ok(`${ac.id} ${g.name}${name.match(/[LR]$/) && !/radF|hydF/.test(name) ? ' ' + name.at(-1) : ''}${id === 'dgHydPress' ? ' ' + (nth + 1) : ''}`, !off.length, off.join(', ') || states.map(s => s[0]).join(', '));
}

/* the tapes: the top of the bar against the printed line */
const eng = (key, l, r) => ({ eng: { L: { ...SIMS.f14b.S.eng.L, [key]: l }, R: { ...SIMS.f14b.S.eng.R, [key]: r } } });
for (const [id, name, states] of [
  ['tapeRpm', 'rpmL', [['80 %', {}, 826.8, eng('n2', 80, 60)], ['60 %', {}, 886.8, eng('n2', 60, 80)], ['100 %', {}, 766.5, eng('n2', 100, 80)]]],
  ['tapeRpm', 'rpmR', [['80 %', {}, 826.8, eng('n2', 60, 80)], ['60 %', {}, 886.8, eng('n2', 80, 60)]]],
  ['inAoa', 'aoaBar', [['15 units', { aoa: 15 }, 100], ['10 units', { aoa: 10 }, 123.2], ['20 units', { aoa: 20 }, 76]]],
  ['inSweep', 'swpBar', [['20\u00b0', {}, 25, { sweep: 20 }], ['50\u00b0', {}, 118.3, { sweep: 50 }], ['68\u00b0', {}, 165.8, { sweep: 68 }]]],
]) {
  const off = [];
  for (const [what, air, y, over] of states) {
    const got = (await painted(G(f14, id), jet(f14, air, over))).top(name);
    if (Math.abs(got - y) > 1.5) off.push(`${what}: at ${got.toFixed(1)}, printed at ${y}`);
  }
  ok(`f14b ${G(f14, id).name} ${name}`, !off.length, off.join(', ') || states.map(s => s[0]).join(', '));
}

/* the altimeter's own counters: the row of the strip that sits in the window, which runs 8 9 0 1 … */
{
  const g = G(f14, 'inAlt'), wrong = [];
  for (const [alt, digit] of [[3000, 3], [7000, 7], [2000, 2]]) {
    const p = await painted(g, jet(f14, { alt }));
    const [, sy] = p.where('thou', [3, 3 + (digit + 2.5) * 16], 1);       // the second time it is used is the thousands
    if (Math.abs(sy - 519.3) > 1.5) wrong.push(alt + ' ft');
  }
  ok('f14b ALTIMETER thousands counter', !wrong.length, wrong.join(', '));
}

console.log('\nWhich way things go');
console.log('-------------------');
const photographed = [f14, f18];                    // the drawn jets are asked the same in drawn.mjs
for (const ac of photographed) {
  /* flown by the same code as the checklists */
  const fly = (to, seconds, from = {}) => {
    const sim = createSim(ac);
    ac.procedures.find(p => p.steps.some(s => s.fly)).setup(sim);
    Object.assign(sim.S.air, { ias: 300, alt: 5000, hdg: 90, bank: 0, vs: 0 }, from);
    flyTo(sim.S, [{ fly: to }], 0);
    for (let i = 0; i < seconds * 60; i++) sim.tick(1 / 60);
    return sim.S;
  };
  const right = fly({ hdg: 180 }, 4), left = fly({ hdg: 0 }, 4);
  ok(`${ac.id}: a turn to the right banks right and heading goes up`, right.air.bank > 20 && right.air.hdg > 95, `bank ${right.air.bank.toFixed(0)}, heading ${right.air.hdg.toFixed(0)}`);
  ok(`${ac.id}: and to the left, left and down`, left.air.bank < -20 && left.air.hdg < 85, `bank ${left.air.bank.toFixed(0)}, heading ${left.air.hdg.toFixed(0)}`);

  /* The horizon stays level with the world: from a jet banked to the right its right
     hand end is the higher one. Nose up, and it sinks. */
  const id = ac === f14 ? 'inSai' : 'dgStbyAdi', g = G(ac, id);
  const up = { power: true, sw: ac === f14 ? { stbyAdi: 'erect' } : { stbyAdiCage: 'normal' } };
  const ends = async air => {
    const p = await painted(g, jet(ac, air, up));
    // the Hornet's ball goes down in strips, but the ring of marks round it turns with it
    return ac === f14 ? [p.where('ball', [230, 100]), p.where('ball', [270, 100])]
      : [p.where('ring', [1132, 578.2], 0, 'faces'), p.where('ring', [1190, 578.2], 0, 'faces')];
  };
  const [lo, hi] = await ends({ bank: 30, pitch: 0 });
  ok(`${ac.id}: banked right, the standby horizon is high on the right`, hi[1] < lo[1] - 10, `${(lo[1] - hi[1]).toFixed(0)} px`);
  if (ac === f14) {
    const [flat] = await ends({ bank: 0, pitch: 0 }), [nose] = await ends({ bank: 0, pitch: 10 });
    ok('f14b: nose up, it sinks', nose[1] > flat[1] + 8, `${(nose[1] - flat[1]).toFixed(0)} px`);
  }
  const words = air => g.read(jet(ac, air, up));
  ok(`${ac.id}: and it says so`, /right bank/.test(words({ bank: 30, pitch: 0 })) && /left bank/.test(words({ bank: -30, pitch: 0 })) && /nose up/.test(words({ bank: 0, pitch: 10 })), words({ bank: 30, pitch: 10 }));

  const [tid, sprite, box] = ac === f14 ? ['dgTurn', 'turn', [950, 179]] : ['dgStbyAdi', 'turn', [1161, 623]];
  const needle = async bank => (await painted(G(ac, tid), jet(ac, { bank, ias: 250, tas: 270 }, up))).where(sprite, box)[0];
  const [l, mid, r] = [await needle(-30), await needle(0), await needle(30)];
  ok(`${ac.id}: the turn needle leans into the turn`, l < mid - 2 && r > mid + 2, `${(l - mid).toFixed(0)} / +${(r - mid).toFixed(0)} px`);

  /* what the climb needle says is what the altimeter does */
  for (const [what, to, from] of [['down', { alt: 600, vs: 700 }, { alt: 1500, ias: 150 }], ['up', { alt: 6000, vs: 1500 }, { alt: 3000 }]]) {
    const sim = createSim(ac);
    ac.procedures.find(p => p.steps.some(s => s.fly)).setup(sim);
    Object.assign(sim.S.air, { ias: 300, vs: 0, bank: 0 }, from);
    flyTo(sim.S, [{ fly: { hdg: sim.S.air.hdg, ias: sim.S.air.ias, ...to } }], 0);
    const run = s => { for (let i = 0; i < s * 60; i++) sim.tick(1 / 60); };
    run(8);
    const a = sim.S.air.alt, vs = sim.S.air.vs;
    run(10);
    const did = (sim.S.air.alt - a) * 6;
    ok(`${ac.id}: going ${what}, the climb needle and the altimeter agree`, Math.abs(did - vs) < 40 && Math.abs(Math.abs(vs) - to.vs) < 30, `${vs.toFixed(0)} ft/min, ${did.toFixed(0)} flown`);
  }
  {
    const s = fly({ alt: 2000, ias: 150 }, 3, { alt: 0, ias: 40 });
    ok(`${ac.id}: nothing climbs before it has flying speed`, s.air.ias > 120 || s.air.alt < 1, `${s.air.ias.toFixed(0)} kt, ${s.air.alt.toFixed(0)} ft`);
  }
}

console.log('\nEngines and fuel, in frames as the browser runs them');
console.log('---------------------------------------------------');
const START = {
  f14b: { ready: s => { f14.radio(s, 'gpuOn'); f14.radio(s, 'airOn'); }, wait: 2, crank: [['R', 'right'], ['L', 'left']], light: 20, idle: [62, 78] },
  fa18c: { ready: s => { s.set('battSw', 'on'); s.set('apuSw', 'on'); }, wait: 30, crank: [['R', 'r'], ['L', 'l']], light: 25, idle: [60, 72] },
};
for (const ac of photographed) for (const hz of [60, 144]) for (const rate of [1, 4]) {
  const how = START[ac.id], sim = createSim(ac), S = sim.S, run = s => { for (let i = 0; i < s / rate * hz; i++) sim.tick(1 / hz); };
  S.rate = rate;
  how.ready(sim); run(how.wait);
  const notes = [];
  for (const [side, pos] of how.crank) {
    sim.set('engCrank', pos);
    let t = 0;
    while (S.eng[side].n2 < how.light - .1 && t < 60) { run(1); t++; }
    if (t >= 60) { notes.push(`${side} stuck at ${S.eng[side].n2.toFixed(1)} %`); continue; }
    sim.set('throttle' + side, 'idle');
    run(75);
    const n = S.eng[side].n2;
    if (n < how.idle[0] || n > how.idle[1] || !S.eng[side].lit) notes.push(`${side} at ${n.toFixed(0)} %`);
    else notes.push(`${side} ${t} s to ${how.light} %`);
  }
  ok(`${ac.id}: both engines start from rest at ${hz} frames a second, ${rate}x`, notes.length === 2 && notes.every(n => / s to /.test(n)) && !S.faults.length, notes.concat(S.faults).join(', '));
}
for (const ac of photographed) {
  const sim = running(ac), S = sim.S, was = S.fuel;
  let flow = 0;
  for (let i = 0; i < 600 * 60; i++) { sim.tick(1 / 60); flow += (S.eng.L.ff + S.eng.R.ff) / 3600 / 60; }
  const burned = was - S.fuel;
  ok(`${ac.id}: ten minutes at idle burns what the flow gauges say`, Math.abs(burned - flow) < flow * .05 && burned > 100 && burned < 700, `${burned.toFixed(0)} lb, the gauges add up to ${flow.toFixed(0)}`);
}

console.log('\nPushbuttons round the Hornet displays');
console.log('-------------------------------------');
{
  /* numbered as in the jet: 1 to 5 up the left, 6 to 10 along the top, 11 to 15 down the right, 16 to 20 back along the bottom */
  const at = (d, n) => { const c = f18.controls.find(x => x.id === 'pb' + d + n); return c && [c.x + c.w / 2, c.y + c.h / 2]; };
  const glass = { L: 'scDdiL', R: 'scDdiR', M: 'scAmpcd' };
  for (const d of 'LRM') {
    const g = G(f18, glass[d]), wrong = [], x0 = g.x, x1 = g.x + g.w, y0 = g.y, y1 = g.y + g.h;
    for (let n = 1; n <= 20; n++) {
      const p = at(d, n);
      if (!p) continue;
      const side = n <= 5 ? 'left' : n <= 10 ? 'top' : n <= 15 ? 'right' : 'bottom', k = (n - 1) % 5;
      const along = side === 'left' ? 4 - k : side === 'bottom' ? 4 - k : k;          // counted from the top, or from the left
      const [out, pos] = side === 'left' ? [p[0] < x0 + 12, (p[1] - y0) / (y1 - y0)] : side === 'right' ? [p[0] > x1 - 12, (p[1] - y0) / (y1 - y0)]
        : side === 'top' ? [p[1] < y0 + 12, (p[0] - x0) / (x1 - x0)] : [p[1] > y1 - 12, (p[0] - x0) / (x1 - x0)];
      if (!out || Math.abs(pos - (.5 + (along - 2) * .145)) > .075) wrong.push(n);
    }
    ok(`${g.name}: each is where the jet has it`, !wrong.length, wrong.length ? 'not ' + wrong.join(', ') : '');
  }
  /* and does what is written beside it */
  const sim = running(f18);
  Object.assign(sim.S.sw, { ddiLBright: 'day', ddiRBright: 'day' });
  sim.S.ddiPage.l = 'tac';
  sim.click('pbL18'); const supt = sim.S.ddiPage.l;
  sim.click('pbL15'); const fcs = sim.S.ddiPage.l;
  ok('MENU then FCS brings up the flight control page', supt === 'supt' && fcs === 'fcs', `${supt}, ${fcs}`);
}

console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nReadings agree with the photos\n');
process.exit(T.bad ? 1 : 0);
