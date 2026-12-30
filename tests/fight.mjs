/* ============================================================
   THE FIGHT · whatever is shot in the trainer has to hit for the reason it would in DCS.

   Every checklist of phase `combat` whose jet keeps a fight (S.fight, src/aircraft/kit/fight.js) is worked by the
   student of tests/kit.mjs, and watched:
     somebody is there, in front of the glass, when the weapon goes; a missile leaves the rail and he goes down when it arrives;
     the HUD's box, pipper and seeker circle (`marks` in the systems file) are where he is drawn, to a third of a degree;
     the gun misses while the nose is held off him, and hits when it is not; a hand on the stick moves him across the glass.
   A procedure says so when nobody has to go down: meta.fight 'defend' (what was shot at you must not hit).
   With meta.fight 'ground' and S.strike (kit/ground.js) it is a target on the ground: it has to be destroyed at the end, the gun's mark (`dots` of marks) on it when it fires, and
   the same squeeze from too far out, or with the nose held off to the side, must not hit, and has to say why. With S.stores: once more with everything of the kind gone when it is asked for. 'friend': one on the ground that weapons are only lined up on. Nothing may be let go at him.

   A jet none of whose drills keeps a fight yet is named and passed over.

   node tests/fight.mjs [aircraft [procedure]]
   ============================================================ */
import { aircraft } from '../src/aircraft/registry.js';
import * as K from '../src/aircraft/kit/fight.js';
import * as G from '../src/aircraft/kit/ground.js';
import { report, student } from './kit.mjs';

const T = report(), ok = T.ok, [onlyJet, onlyProc] = process.argv.slice(2), FT = 6076.12;

/* ---------------- the model itself ---------------- */
if (!onlyJet || onlyJet === "model") {
  console.log('\nThe model\n---------');
  const S = () => ({ air: { ias: 350, tas: 480, alt: 20000, hdg: 40, pitch: 3, bank: 0, vs: 0 }, fight: K.fightState([{ type: 'mig29', brg: 44, rng: 2, alt: 20500, hdg: 40, v: 400, gone: null }]) });
  for (const bank of [0, 45, -70]) { const s = S(); s.air.bank = bank; K.putOn(s, s.fight.foes[0], 3, -2); const g = K.glass(s, s.fight.foes[0]); ok(`he is seen where he was put, at ${bank}\u00b0 of bank`, Math.hypot(g.x - 3, g.y + 2) < .02, `${g.x.toFixed(2)}, ${g.y.toFixed(2)}`); }
  /* as he is seen from the jet when it gets there, sideways, in height and in range: wherever he was and whichever way he goes */
  for (const [name, o] of [['a little to the right', {}], ['far above', { alt: 26000 }], ['far below', { alt: 14000 }], ['going across', { hdg: 130, cross: 6 }]]) { const s = S(), f = Object.assign(s.fight.foes[0], o), m = K.launch(s, { kind: 'aim9m', side: 1, tof: 6, foe: f });
    for (let t = 0; t < 6.5; t += 1 / 60) { if (f.gone === null) f.brg += (o.cross || 0) / 60; K.closes(s, f, 1 / 60); if (m.t + 1 / 60 >= 6 && f.gone === null) m.him = [f.brg, f.rng * FT, f.alt - s.air.alt]; K.fightTick(s, 1 / 60); if (f.gone === 0 || !m.end && m.t >= 6) m.end = K.shotAt(m, 6).map((v, i) => v - m.me[i]); }
    const [b, r, u] = m.him, at = b * Math.PI / 180, miss = Math.hypot(m.end[0] - r * Math.cos(at), m.end[1] - r * Math.sin(at), m.end[2] - u);
    ok(`a missile ends where he is, ${name}, and he goes down when it does`, miss < 60 && f.gone > .3 && f.gone < .7, `${miss.toFixed(0)} ft off, down for ${f.gone?.toFixed(2)} s`); }
  { const s = S(); K.launch(s, { kind: 'aim9m', tof: 3, foe: s.fight.foes[0], hit: false }); for (let t = 0; t < 5; t += .02) K.fightTick(s, .02); ok('one that is to miss does', s.fight.foes[0].gone === null); }
  { const s = S(); s.air.bank = 60; const p = K.bullet(s, .8); ok('in a turn the rounds fall behind: down the glass, to the belly', p.y < -1 && Math.abs(p.x) < Math.abs(p.y) * .7, `${p.x.toFixed(2)}, ${p.y.toFixed(2)}`); }
  for (const [off, name, dies] of [[0, 'on him', true], [2.5, 'two degrees and a half off him', false]]) {
    const s = S(), f = s.fight.foes[0]; f.rng = 1500 / FT; s.air.bank = 50; let t = 0;
    for (; t < 3 && f.gone === null; t += 1 / 60) { const a = K.aim(s, f); K.putOn(s, f, a.x + off, a.y); K.fightTick(s, 1 / 60); K.gunTick(s, f, 1 / 60, true); }
    ok(`the gun, ${name}: ${dies ? 'he goes down' : 'nothing'}`, (f.gone !== null) === dies, `${t.toFixed(1)} s, ${Math.round(s.fight.gun.fired)} rounds, ${s.fight.gun.hits.toFixed(1)} hits`);
  }
  for (const [decoys, turn, says] of [[4, 90, 'beaten'], [4, 0, 'hit'], [0, 90, 'hit']]) { const s = S(), m = K.launchAt(s, s.fight.foes[0], { kind: 'r27', tof: 10 }); let got = null;
    for (let t = 0; t < 12 && !got; t += 1 / 60) { s.air.hdg = 44 - Math.min(turn, t * 15); K.fightTick(s, 1 / 60); got = K.dodge(s, m, { decoys, need: 3, beam: 20 }); }
    ok(`one at you, ${decoys} decoys, ${turn ? 'it abeam' : 'nose on'}: ${says}`, got === says, String(got)); }
  ok('the state can be copied', !!structuredClone(S()));
}

/* A dive that comes to nothing, and the next one from the top, as the page shows it: nothing to press for as long as the step says to wait, then the trigger, and that hits. And each squeeze of one dive fires */
function secondDive(ac, proc, ok, name) {
  const me = student(ac, proc), { S, K } = me, F = S.fight, c = ac.controls.find(x => x.id === F.trigger), end = c.states.at(-1); let i = -1;
  try { me.run({ watch(s, at, st) { if (s.strike.things.every(o => o.gone === null) && st.tgt === F.trigger && st.key === 'SPACE' && st.way) { i = at; throw me; } } }); } catch (e) { if (e !== me) throw e; }
  if (i < 0) return ok(`${name}: a second dive`, false, 'no step asks for the trigger'); if (K.current().first && K.current().first(S)) return;
  me.sim.set(F.trigger, 'out'); let dives = 0, was = true, wrong = 0, waits = 0, press = null; const said = me.said.length;
  for (let t = 0; t < 120 && press === null; t += 1 / 60) {
    me.frame(); if (F.chase && !was) dives++; was = F.chase; if (!dives || !F.chase || Math.round(t * 60) % 15) continue; K._want = null;
    if (K.waiting(K.current())) { waits++; if (!K.idle()) wrong++; } else if (K.target() === F.trigger && !K.idle()) press = G.range(S, S.strike.at).nm;
  }
  ok(`${name}: the next dive: nothing to press while it says to wait`, press !== null && waits > 10 && !wrong, `${waits} looks, ${wrong} with something to press, then the trigger at ${press === null ? 'never' : press.toFixed(2) + ' nm'}`); if (press === null) return;
  const go = (x, s) => { for (let t = 0; t < s; t += 1 / 60) x.tick(1 / 60); }, copy = { ...me.sim, S: structuredClone(S), listeners: [] }, squeeze = x => { for (let n = 0; n < 3 && x.S.sw[F.trigger] !== end; n++) x.click(F.trigger, 1); };
  squeeze(me.sim); for (let t = 0; t < 8 && S.strike.things.every(o => o.gone === null); t += 1 / 60) me.frame(); ok(`${name}: and pressed there it hits`, S.strike.things.some(o => o.gone !== null), me.said.slice(said).map(q => q[1]).at(-1));
  if (c.states.length > 2) { const q = copy.S; q.fight.stick.idle = 0; q.strike.things.forEach(o => { o.hard = 1e6; }); squeeze(copy); go(copy, 1.5); const one = q.fight.gun.fired; copy.click(F.trigger, 1); go(copy, .5); ok(`${name}: after a burst one more squeeze fires again`, q.fight.gun.fired > one + 10, `${Math.round(one)} rounds, then ${Math.round(q.fight.gun.fired)}`); }
}
/* Everything of the kind has been wasted by the time it is asked for: there has to be more of it, said once, and the drill goes on to the end by the hints alone */
function wasted(ac, proc, ok, name) {
  const me = student(ac, proc), { S, K } = me; let at = 0, kind = null;
  const r = me.run({ watch() { if (kind || !S.stores || !S.stores.sel || S.strike.count || K.target() !== S.fight.trigger) return; kind = S.stores.sel; at = me.said.length; for (const q of S.stores.stations) if (q.kind === kind) q.left = 0; } });
  if (kind) { const n = me.said.slice(at).filter(q => /trainer|new ones|hung/i.test(q[1])).length; ok(`${name}: with nothing left when it is asked for there is more, and it is worked to the end`, r.ok && n === 1, `${r.ok ? '' : `stuck at #${r.at + 1}. `}said ${n} times`); }
}
/* Presses nobody asked for that once left a drill without an end: what is pressed, one after the other, and from the beginning of which step on. After them by the hints alone */
const DETOURS = {
  av8b: [['mk82-dmt', { 12: ['grB3', 'grR3', 'grR5', 'grR5', 'grB3', 'grL4'] }, 'the pod is woken and put to sleep again'], ['mk82-dmt', { 16: ['grB3', 'grR3', 'grR5', 'sssDown2'] }, 'the pod has taken over from the TV'], ['mk82-pbd', { 7: ['flB3', 'glL2', 'flT5'], 8: ['trigger', 'pickle'] }, 'a burst of the gun, and then the red button']],
};
function detours(ac, ok) {
  for (const [id, by, what] of (DETOURS[ac.id] || []).filter(d => !onlyProc || d[0] === onlyProc)) {
    const proc = ac.procedures.find(p => p.meta.id === id), me = student(ac, proc), todo = Object.entries(by).flatMap(([step, ids]) => ids.map(k => [step - 1, k])); let at = 0;
    const r = me.run({ watch(S, i) { if (todo.length && i >= todo[0][0] && S.t >= at) { me.sim.click(todo.shift()[1], 1); at = S.t + .3; } } });
    ok(`${proc.meta.name}: ${what}, and it is worked to the end all the same`, r.ok && !todo.length && me.S.t < 150, r.ok ? `${Math.round(me.S.t)} s` : `stuck at #${r.at + 1}`);
  }
}
/* ---------------- at the ground ----------------
   On copies of the jet in its first dive: one squeeze from too far, one with the stick held over, one as late as half a mile, and none at all with the nose held up */
function atTheGround(ac, me, S, early, aimed) {
  const T = S.strike, F = S.fight, D = ac.marks && ac.marks(S).dots, o = G.find(S, T.at), c = ac.controls.find(x => x.id === F.trigger);
  if (!D || !o || !c) return;
  const g = G.onGlass(S, [o.n, o.e, G.groundAt(S, o.n, o.e)]), nm = G.range(S, o).nm;
  if (F.gun.on && F.gun.t < .02 && g) aimed.push(Math.hypot(g.x - D.x, g.y - D.y));
  const squeeze = over => { const s = { ...me.sim, S: structuredClone(S), listeners: [] }, q = s.S, n = q.strike.last ? q.strike.last.n : 0, on = d => { for (let t = 0; t < d; t += 1 / 60) { if (over) { q.fight.stick.x = t < .8 && !q.fight.gun.on ? 1 : 0; q.fight.stick.idle = 0; } me.sim.tick.call(s, 1 / 60); } };
    if (over) on(.8); s.set(F.trigger, c.states.at(-1)); for (let t = 0; t < 8 && (q.strike.last ? q.strike.last.n : 0) === n; t += .1) on(.1);
    return { hit: G.find(q, o.id).gone !== null, why: q.strike.last ? q.strike.last.why : '' }; };
  if (!F.chase || F.gun.on || o.gone !== null) return;
  if (!early.far && nm > 1.7 && D.far > 1.7 && Math.hypot(g.x - D.x, g.y - D.y) < .3) early.far = squeeze(false);
  if (!early.side && nm < 1) early.side = squeeze(true);
  /* what is said and done in the next `secs` seconds, and the longest leap over the ground in one frame, ft */
  const goes = (secs, each) => { const said = [], s = { ...me.sim, S: structuredClone(S), listeners: [m => said.push(m)] }, q = s.S; let leap = 0; for (let t = 0; t < secs; t += 1 / 60) { each(q, s); const { n, e } = q.strike.me; me.sim.tick.call(s, 1 / 60); leap = Math.max(leap, Math.hypot(q.strike.me.n - n, q.strike.me.e - e)); } return { said, leap, dead: G.find(q, o.id).gone !== null }; };
  let shot = false; if (!early.late && nm < 1) early.late = goes(14, (q, s) => { if (!shot && G.range(q, o.id).nm < .5) { shot = true; s.set(F.trigger, c.states.at(-1)); } });
  if (!early.wide && nm < 1.1) early.wide = goes(16, q => { q.fight.stick.x = q.fight.chase && !q.fight.gun.on ? 1 : 0; q.fight.stick.idle = 0; if (q.fight.chase && G.range(q, o.id).nm < .85 && q.sw[F.trigger] !== c.states.at(-1)) me.sim.set.call({ ...me.sim, S: q, listeners: [] }, F.trigger, c.states.at(-1)); });
  if (!early.up && nm < 2) early.up = goes(30, q => { q.fight.stick.y = q.fight.chase ? 1 : 0; q.fight.stick.idle = 0; });
}

/* ---------------- every jet, every drill ---------------- */
for (const ac of aircraft.filter(a => !onlyJet || a.id === onlyJet)) {
  const drills = ac.procedures.filter(p => p.meta.phase === 'combat' && (!onlyProc || p.meta.id === onlyProc));
  console.log('\n' + ac.name + '\n' + '-'.repeat(ac.name.length));
  ok('it has drills for the air', drills.length > 0, drills.length + '');
  /* none of them has been moved to kit/fight.js yet: said, and passed over. As soon as one has, all of them have to hold */
  if (!drills.some(p => student(ac, p).S.fight)) { console.log(`  ----  nobody to shoot at yet in ${drills.map(p => p.meta.id).join(', ')}`); continue; }
  let glassed = false;
  for (const proc of drills) {
    const me = student(ac, proc), kind = proc.meta.fight || 'air', F0 = me.S.fight, name = proc.meta.name;
    if (!F0 && kind === 'ground') { console.log(`  ----  ${name}: at the ground, nobody to shoot down`); continue; }
    if (!F0) { ok(`${name}: somebody to shoot at (S.fight)`, false); continue; }
    glassed = true;
    const off = new Map(), gone = [], shots = [], odd = new Set(); let gunAt = null, chased = false, before = 0, sideways = null, held = null, seenAtShot = null; const early = {}, aimed = [];
    const r = me.run({ watch(S, i) {
      const F = S.fight;
      for (const f of F.foes) for (const k of ['brg', 'rng', 'alt', 'hdg']) if (!Number.isFinite(f[k])) odd.add(`#${i + 1} ${k} is ${f[k]}`);
      if (F.shots.length && F.shots.at(-1).t < .1 && shots.at(-1) !== F.shots.at(-1).n + '') {
        const s = F.shots.at(-1), n = s.kind + S.t.toFixed(0);
        if (shots.at(-1) !== n) { shots.push(n); const f = F.foes[s.foe]; if (f && !s.at_me) { const g = K.glass(S, f); seenAtShot = Math.hypot(g.x, g.y); } }
      }
      if (S.strike) atTheGround(ac, me, S, early, aimed);
      if (F.gun.on && gunAt === null) gunAt = S.t;
      F.foes.forEach((f, n) => { if (f.gone !== null && !gone.includes(n)) gone.push(n); });
      if (F.chase) chased = true;
      const M = ac.marks ? ac.marks(S) : null, near = F.foes.filter(f => f.gone === null);
      if (M && near.length) for (const k of ['box', 'sees']) if (M[k]) { const d = Math.min(...near.map(f => { const g = K.glass(S, f); return Math.hypot(g.x - M[k].x, g.y - M[k].y); })); if (k === 'box' || M.locked) off.set(k, Math.max(off.get(k) || 0, d)); }
      if (M && M.pipper && near.length && F.chase) { const a = K.aim(S, near[0], M.vm); const d = Math.hypot(a.x - M.pipper.x, a.y - M.pipper.y); if (M.tracking) off.set('pipper', Math.max(off.get('pipper') || 0, d)); }
      /* once he is behind him: a copy of the jet, with the nose held off */
      if (F.chase && !held && near.length && !S.strike && before > 90) {
        held = true; const s2 = { ...me.sim, S: structuredClone(S), listeners: [] }, f = s2.S.fight.foes.find(q => q.gone === null), g0 = K.glass(s2.S, f);
        for (let t = 0; t < 1.2; t += 1 / 60) { s2.S.fight.stick.x = 1; s2.S.fight.stick.idle = 0; me.sim.tick.call(s2, 1 / 60); }
        const g1 = K.glass(s2.S, f); sideways = g0.x - g1.x;
      }
      if (F.chase) before++;
    } });
    const bad = r.ok ? '' : `stuck at #${r.at + 1} ${proc.steps[r.at].t.replace(/<.*?>/g, '')}`;
    ok(`${name}: worked to the end`, r.ok, bad);
    ok(`${name}: every place is a number`, !odd.size, [...odd].slice(0, 3).join(', '));
    if (kind === 'air') {
      ok(`${name}: something is fired`, shots.length > 0 || gunAt !== null, shots.length ? shots.length + ' off the rail' : gunAt !== null ? 'the gun' : '');
      ok(`${name}: and somebody goes down for it`, gone.length > 0, gone.length + ' of ' + me.S.fight.foes.length);
      if (seenAtShot !== null) ok(`${name}: he is in front of the glass when it goes`, seenAtShot < 60, seenAtShot.toFixed(1) + '\u00b0 off the nose');
    }
    if (me.S.strike) {
      const L = me.S.strike.things.filter(o => me.S.fight.foes.some(f => f.id === o.id));
      if (kind === 'friend') ok(`${name}: he is a friend: nothing is let go, and he stands at the end`, L.length > 0 && L.every(o => o.gone === null && !o.hurt) && !me.S.strike.last && !me.S.strike.count);
      else ok(`${name}: every target is destroyed`, L.length > 0 && L.every(o => o.gone !== null), L.map(o => `${G.nameOf(o)} ${o.gone === null ? 'stands' : 'burns'}`).join(', '));
      ok(`${name}: its things and the ones to be shot at are the same`, me.S.fight.foes.every(f => { const r = G.range(me.S, f.id); return f.ground && Math.abs(f.slant - r.nm) < .02 && (f.gone === null) === (G.find(me.S, f.id).gone === null); }), me.S.fight.foes.map(f => f.id + ' ' + (f.slant - G.range(me.S, f.id).nm).toFixed(3)).join(', '));
      ok(`${name}: the run can be flown as it is planned`, !(me.S.strike.run && me.S.strike.run.cannot), me.S.strike.run ? me.S.strike.run.cannot : '');
      wasted(ac, proc, ok, name);
      if (aimed.length) ok(`${name}: the gun's mark is on it when it fires`, Math.max(...aimed) < .2, aimed.map(d => d.toFixed(2) + '\u00b0').join(', '));
      if (gunAt !== null) {
        ok(`${name}: the nose can be flown by hand (S.fight.chase)`, chased);
        ok(`${name}: the trigger too early does not hit, and it says so`, early.far && !early.far.hit && /too far/.test(early.far.why), early.far ? early.far.why : 'never seen');
        ok(`${name}: nor held off to the side`, early.side && !early.side.hit && /to the (right|left)/.test(early.side.why), early.side ? early.side.why : 'never seen');
        ok(`${name}: from half a mile he burns, and nobody is sent back for it`, early.late && early.late.dead && early.late.leap < 200 && !early.late.said.some(w => /again/.test(w)), early.late ? early.late.said.join(' ') : 'never seen');
        ok(`${name}: held off to the side and firing until the pull-up: where they went, not that it was too late`, early.wide && !early.wide.dead && !early.wide.said.some(w => /too late/.test(w)) && early.wide.said.some(w => /short|long|to the (right|left)|over the horizon/.test(w)), early.wide ? early.wide.said.join(' ') : 'never seen');
        secondDive(ac, proc, ok, name);
        ok(`${name}: high over him with the nose up, nothing is said of too low`, early.up && early.up.said.length > 0 && !early.up.said.some(w => /too low/i.test(w)), early.up ? early.up.said.join(' ') : 'never seen');
      }
    }
    const mine = me.S.fight.shots.filter(s => s.at_me);
    if (kind === 'defend') ok(`${name}: what was shot at you misses`, !!mine.length && !mine.at(-1).hit && !!mine.at(-1).beat, mine.length + ' at you');
    if (gunAt !== null && kind === 'air') { ok(`${name}: the gun can be aimed by hand (S.fight.chase)`, chased); ok(`${name}:   and he slides left when the stick goes right`, sideways !== null && sideways > 3, sideways === null ? 'never behind him' : sideways.toFixed(1) + '\u00b0'); }
    for (const [k, d] of off) ok(`${name}: the HUD's ${k} is where he is drawn`, d < .34, d.toFixed(2) + '\u00b0 at worst');
  }
  detours(ac, ok);
  if (glassed) { ok('its HUD says where it draws its marks (marks in the systems file)', typeof ac.marks === 'function');
    const out = ac.gauges.filter(g => g.name === 'OUTSIDE'); ok('and there is a window to see him through', out.length > 0, out.map(g => g.view).join(', ')); }
}
console.log(T.bad ? `\n${T.bad} PROBLEM(S)\n` : '\nThe fight is as it should be\n');
process.exit(T.bad ? 1 : 0);
