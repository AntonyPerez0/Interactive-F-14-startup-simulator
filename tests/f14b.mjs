/* ============================================================
   F-14B · AT THE GROUND · nobody gets stuck. Each drill is worked up to a step, a mistake is made there, and from then on only what
   the step and its hint say is done: the drill has to finish with the trucks burning, or with the sites firing at the decoy.

   node tests/f14b.mjs [drill]
   ============================================================ */
import { byId } from '../src/aircraft/registry.js';
import { find } from '../src/aircraft/kit/ground.js';
import { owes, sight, flag } from '../src/aircraft/f14b/strike.js';
import { report, student } from './kit.mjs';

/* Skip says so in a small message: somewhere for it to go. The run is over before its timers come round */
const node = () => ({ children: [], appendChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, querySelector: () => null, style: {}, dataset: {} });
globalThis.document = { querySelector: node, createElement: node };
globalThis.window = { innerWidth: 1600, innerHeight: 900, matchMedia: () => ({ matches: false, addEventListener() {} }) };
globalThis.matchMedia = window.matchMedia;
const T = report(), ac = byId('f14b');
const drills = ['mk82-ccip', 'mk82-ccrp', 'mk82-rio', 'zuni', 'gun-ag', 'tald'].filter(id => !process.argv[2] || id === process.argv[2]);

/* to step k, doing what is asked; then the mistake, and `idle` seconds in which nobody does anything */
function worked(proc, k, mistake, { idle = 0, pause = .4 } = {}) {
  const me = student(ac, proc, 1 / 10), { sim, S, K } = me;      // ten frames a second: there are many runs to make
  K.check(0);
  while (k !== null && K.curStep < k && S.t < 900 && !K.sync().every(Boolean)) me.run({ limit: S.t + pause + .2, pause });
  mistake?.(me);
  for (let t = 0; t < idle; t += .1) { mistake?.held?.(me); sim.tick(.1); K.check(.1); }
  if (mistake?.held) Object.assign(S.fight.stick, { x: 0, y: 0 });                      // let go
  const r = me.run({ pause, limit: S.t + 2400 });
  for (let t = 0; t < 60; t += .1) sim.tick(.1);                                       // who skips the look at the hit has bombs in the air still
  const decoy = proc.meta.fight === 'decoy', burns = decoy ? S.strike.drawn > 0 : find(S, 'truck').gone !== null;
  return r.ok && burns ? '' : `step ${(k ?? 0) + 1}: stopped at #${r.at + 1} "${proc.steps[r.at].t.replace(/<.*?>/g, '')}"${burns ? '' : decoy ? ', nobody fired at a decoy' : ', the truck stands'}; last said: ${me.said.at(-1)?.[1]}`;
}
const press = id => me => me.sim.click(id, 1);
const put = (id, v) => me => { if (me.S.sw[id] !== v) { me.sim.set(id, v); me.S.hand[id] = v; } };
const ask = (...acts) => me => acts.forEach(a => me.sim.aircraft.radio(me.sim, a));
const all = (...list) => me => list.forEach(f => f(me));
const holds = (x, y) => { const f = () => {}; f.held = me => Object.assign(me.S.fight.stick, { x, y, idle: 0 }); return f; };

const PILOT = {
  'STORE RELEASE pressed out of turn': press('storeRel'),
  'the trigger': press('trigger'),
  'Jester asked for the wrong things': ask('jSafe', 'jSingle', 'jStaAll'),
  'Jester asked for the other mode': me => ask(me.S.sw.attkMode === 'tgt' ? 'jPlt' : 'jTgt')(me),
  'switches knocked off': all(put('hudArm', 'off'), put('weaponSel', 'sw'), put('masterMode', 'cruise'), put('sweepThumb', 'auto')),
  'TARGET DESIGNATE pressed out of turn': all(put('tgtDes', 'fwd'), me => me.sim.set('tgtDes', 'up')),
};
const RIO = {
  'switches knocked off': all(put('wpnType', 'mk83h'), put('attkMode', 'man'), put('mechFuze', 'safe'), put('elecFuze', 'safe'), put('tidMode', 'gnd')),
  'stations wrong': all(put('sta3', 'safe'), put('sta4', 'sel'), put('sta1', 'b'), put('sta8', 'sw')),
  'the delivery wrong': all(put('dlvyStp', 'rpl'), put('dlvySgl', 'sgl'), put('dlvyQty', '04'), put('tcsFov', 'nar')),
  'the pilot told too early': ask('pCleared'),
};

/* rockets and gun have switches of their own to get wrong */
const AIMED = {
  zuni: {
    'Jester asked for one rocket and a short interval': ask('jQty1', 'jInt10'),
    'Jester asked for pairs, and one of each': ask('jPairs', 'jQty1'),
    'the selector at GUN, and the trigger': all(put('weaponSel', 'gun'), press('trigger')),
  },
  'gun-ag': {
    'gun switches knocked off': all(put('hudGunRate', 'high'), put('airSource', 'off'), put('vdiMode', 'norm'), put('weaponSel', 'sw')),
    'the drum shot empty': me => { me.S.fight.gun.fired = 676; },
    'the selector at OFF, and the trigger': all(put('weaponSel', 'off'), press('trigger')),
  },
  tald: {
    'Jester asked for the Snakeyes, item 1 instead of 2': ask('jSnake'),
    'Jester asked for pairs, and the Snakeyes': ask('jPairs', 'jSnake'),
    'the HSD back at NAV, or off': all(put('hsdMode', 'nav'), put('hsdPower', 'off')),
    'STORE RELEASE let go of again at once': all(press('storeRel'), me => me.sim.tick(.1), me => me.sim.set('storeRel', 'out')),
    'no power': all(put('masterGenL', 'off'), put('masterGenR', 'off')),
  },
};

/* the diamond, the cross and the counter */
function aimed(id, proc) {
  /* one squeeze as soon as there is a diamond to see: it falls short, and says that it was too far */
  const me = student(ac, proc, 1 / 10), { sim, S } = me; let shot = false, why = '';
  me.run({ limit: 300, watch() { if (shot) { why ||= S.strike.last?.why || ''; return; } const M = sight(S); if (S.fight.chase && M?.point && !M.close) { shot = true; sim.click('trigger', 1); } } });
  T.ok('fired at the diamond it falls short, and says so', shot && (id === 'zuni' ? /short/ : /too far/).test(why), why || 'nothing came of it');
  /* one pull, looked at every hundredth of a second, by how long each has flown: four rockets, 050 msec apart; or a second of the gun at the low rate */
  const one = student(ac, proc, 1 / 100); let ages = [], most = 0;
  one.run({ limit: 300, watch(s) { const l = s.strike.falling.filter(q => q.kind === 'zuni'); if (l.length > ages.length) ages = l.map(q => q.t); most = Math.max(most, s.fight.gun.fired); } });
  const gaps = ages.slice(1).map((a, i) => ages[i] - a);
  if (id === 'zuni') T.ok('one pull is four rockets, 050 msec apart', ages.length === 4 && gaps.every(g => Math.abs(g - .05) < .011), `${ages.length}: ${gaps.map(g => g.toFixed(2)).join(' ')}`);
  else T.ok('one squeeze is a short burst, and not the drum', most > 30 && most < 120 && !ages.length, `${Math.round(most)} rounds`);
  if (id === 'zuni') {                                       // several wrong at once: Jester says what is still to ask for, one after the other
    const b = student(ac, proc, 1 / 10), W = { 'SELECT ORDNANCE, ZUNI-127 X28': 'jOrd', 'SET COMPUTER PILOT': 'jPlt', 'SET SINGLE': 'jSingle', 'SET MECHANICAL FUZE, NOSE': 'jNose', 'RIPPLE SETTINGS, QUANTITY 4': 'jQty4', 'RIPPLE SETTINGS, TIMER 050': 'jInt50' };
    let next = 'jTgt', n = 0;
    for (const a of ['jPairs', 'jQty1', 'jInt10', 'jSafe']) b.sim.aircraft.radio(b.sim, a);
    for (; next && n < 12; n++) { const at = b.said.length; b.sim.aircraft.radio(b.sim, next); next = W[/Still to ask him: (.*)\./.exec(b.said.slice(at).map(q => q[1]).join(' '))?.[1]]; }
    T.ok('after wrong items, Jester\'s "still to ask" leads to a full set-up', !owes(b.S, 'arm').startsWith('comms'), `${n} asked, then owes ${owes(b.S, 'arm')}`);
  }
  if (id !== 'gun-ag') return;
  /* the ROUNDS counter in tens, and the HUD's figure its hundreds (372), all the way down the drum */
  const a = student(ac, proc).S, of = name => ac.gauges.find(g => g.id === name).data(a), bad = [];
  Object.assign(a.sw, { masterMode: 'ag', weaponSel: 'gun' });
  for (let fired = 0; fired <= 676; fired++) { a.fight.gun.fired = fired; const n = of('dgRounds').n, h = of('hudMain').ag; if (n % 10 || h.word !== 'G' || h.n !== Math.floor(n / 100)) bad.push(`${fired} fired: counter ${n}, HUD ${h.word} ${h.n}`); }
  T.ok('the HUD figure is the hundreds of the counter', !bad.length, bad[0]);
}
/* the decoy: what the displays show, what is refused, and how long anybody waits */
function decoyed(proc) {
  const at = (me, k) => { me.K.check(0); while (me.K.curStep < k && me.S.t < 200) me.run({ limit: me.S.t + .6, pause: .4 }); return me.S; }, read = (S, id) => ac.gauges.find(g => g.id === id).read(S), of = t => proc.steps.findIndex(s => s.t.includes(t)), flags = S => ['1A', '1B', '3', '4', '5', '6', '8B', '8A'].map(n => flag(S, n)).join('');
  const me = student(ac, proc, 1 / 10), S = at(me, of('press and HOLD')), h = ac.gauges.find(g => g.id === 'hudMain').data(S);
  T.ok('the HUD says ORD, with no fall line, pipper or diamond (398)', h.ag.word === 'ORD' && h.ag.vv && !h.ag.line && !h.ag.pipper && !h.ag.diamond, read(S, 'hudMain'));
  T.ok('3, 4, 5 and 6 are checkered, the others white', flags(S) === '11222211', flags(S));
  T.ok('SAM is lit, and not AI', /^lit/.test(read(S, 'hudSam')) && read(S, 'hudAi') === 'out');
  const two = ac.gauges.find(g => g.id === 'hudRwr').data(S).seen; T.ok('two 6 left and right of the top, in the band of those that track you', two.length === 2 && two.every(q => q[0] === '6' && q[2] === 1 && q[3] === 1 && Math.abs(q[1]) > 8 && Math.abs(q[1]) < 20) && two[0][1] * two[1][1] < 0, JSON.stringify(two));
  T.ok('nobody is turned on to them before the receiver has been read', proc.steps[of('two <b>6')].done(at(student(ac, proc, 1 / 10), of('two <b>6'))) === false);
  /* every switch that holds it back, and the nose: nothing goes, and the message names it */
  const why = [[{ masterArm: 'off', hudArm: 'off' }, /MASTER ARM/], [{ weaponSel: 'sw' }, /OFF/], [{ masterMode: 'cruise' }, /A\/G/], [{ wpnType: 'mk82h' }, /TALD.*item 2/], [{ sta3: 'safe', sta4: 'safe', sta5: 'safe', sta6: 'safe' }, /no station/], [{ dlvySgl: 'prs' }, /SET SINGLE/]];
  const tries = [...why.map(([sw, words]) => [s => Object.assign(s.sw, sw), words]), [s => { s.air.hdg += 20; }, /° to the left/], [s => { s.air.hdg -= 20; }, /° to the right/], [s => { s.power = false; }, /no power/]], bad = [];
  for (const [f, words] of tries) { const said = [], sim = { ...me.sim, S: structuredClone(S), listeners: [m => said.push(m)] }; f(sim.S); sim.set('storeRel', 'in'); for (let t = 0; t < 2; t += .1) sim.tick(.1); if (sim.S.strike.decoy || !words.test(said.join(' '))) bad.push(`${words}: ${said.join(' ')}`); }
  T.ok('held back by any of its switches or the nose, it stays on the jet and says why', !bad.length, bad[0]);
  /* a tap, and then held: one decoy, from a window that goes black */
  const held = s => { const said = [], sim = { ...me.sim, S: structuredClone(S), listeners: [m => said.push(m)] }; sim.set('storeRel', 'in'); for (let t = 0; t < s; t += .1) sim.tick(.1); sim.set('storeRel', 'out'); for (let t = 0; t < 3; t += .1) sim.tick(.1); return { S: sim.S, said: said.join(' ') }; }, tap = held(.3), full = held(1.5);
  T.ok('a tap lets nothing go, and says so', !tap.S.strike.decoy && /let go before the decoy went/.test(tap.said), tap.said);
  T.ok('held, one goes: one window black, three checkered', full.S.strike.decoy && flags(full.S) === '11022211', flags(full.S));
  const two_ = { ...me.sim, S: full.S, listeners: [] }; let more = ''; two_.listeners = [m => { more += m; }]; two_.set('storeRel', 'in'); for (let t = 0; t < 2; t += .1) two_.tick(.1);
  T.ok('a second press while it glides is refused', /on its way to them already/.test(more) && flags(two_.S) === '11022211', more);
  /* whoever comes late still sees them fire, and the jet is never flown past them */
  const late = at(student(ac, proc, 1 / 10), 0), long = { ...me.sim, S: full.S, listeners: [] }; for (let t = 0; t < 900; t += .1) long.tick(.1);
  T.ok('a quarter of an hour later the outside view still has the decoy, and the sites are ahead', ac.gauges.find(g => g.id === 'hudTald').data(long.S).on === 1 && Math.abs(ac.gauges.find(g => g.id === 'hudRwr').data(long.S).seen[0][1]) < 60 && late.strike.drawn === null);
  /* hands off from any heading: the longest time with nothing said and nothing to press */
  let worst = 0; for (const turn of [-170, -90, 90, 170]) { const s = structuredClone(S), sim = { ...me.sim, S: s, listeners: [] }; s.air.hdg += turn; let t = 0; for (; t < 90 && !proc.steps[of('nose at the')].done(s); t += .1) sim.tick(.1); worst = Math.max(worst, t); }
  T.ok('turned right away, and let go: back on them inside 25 s', worst < 25, worst.toFixed(0) + ' s');
}
/* Jester's rows are asked in every drill, on the ground or not */
const rows = Object.values(ac.menus.jester).flat().filter(r => r && r.when);
/* the group as a whole: its order, its headings, the places and the kneeboard it names */
const group = ac.procedures.filter(p => p.meta.group === 'Air to ground'), modes = group.flatMap(p => p.steps.filter(s => s.tgt === 'masterMode').map(s => s.note)), column = ac.controls.find(c => c.id === 'masterMode').states;
T.ok('the menu has the six in the order of the guide', group.map(p => p.meta.id).join(' ') === 'mk82-ccip mk82-ccrp mk82-rio zuni gun-ag tald', group.map(p => p.meta.id).join(' '));
const back = group.filter(p => p.steps.some((s, i) => +s.g[0] !== (i ? +p.steps[i - 1].g[0] + (s.g === p.steps[i - 1].g ? 0 : 1) : 1)));
T.ok('the headings of each count up from 1', !back.length, back.map(p => p.meta.id).join(' '));
T.ok('the A/G button is where the notes say it is', column.indexOf('ag') === 3 && modes.length === 5 && modes.every(n => /^The fourth button of the column/.test(n)), modes[0]);
const same = new Map(), twice = []; for (const s of group.flatMap(p => p.steps)) if (typeof s.tgt === 'string' && /^\w+$/.test(s.tgt)) { const name = s.t.split(/[—,]/)[0].replace(/<.*?>/g, '').trim(), k = s.tgt; if (k !== 'storeRel' && same.has(k) && same.get(k) !== name) twice.push(`${k}: ${same.get(k)} / ${name}`); same.set(k, name); }
T.ok('a switch has one name in all of them', !twice.length, twice.join(', '));
const page = id => ac.kneeboard.pages.find(p => p.id === id), col = page('armament').table.head.indexOf('TALD');
T.ok('the kneeboard has the TALD load and setting of page 396', page('loadout-tald').rows.filter(r => /TALD/.test(r[1])).map(r => r[0]).join('') === '3456' && page('armament').table.rows.map(r => r[col]).join('|') === 'TALD|—|STP SGL|—|—|3 4 5 6');
T.ok('and the attack of every drill in the front seat', page('attack').table.rows.length === group.filter(p => p.meta.crew === 'pilot').length);
const threw = ac.procedures.filter(p => { const { S } = student(ac, p); try { rows.forEach(r => r.when(S)); return false; } catch { return true; } });
T.ok('Jester\'s rows can be asked for in every drill', !threw.length, threw.map(p => p.meta.id).join(' '));

for (const id of drills) {
  const proc = ac.procedures.find(p => p.meta.id === id), n = proc?.steps.length || 0, steps = [...Array(n).keys()];
  console.log('\n' + id);
  T.ok('the drill is there, in the group Air to ground', proc?.meta.group === 'Air to ground' && proc.meta.fight === (id === 'tald' ? 'decoy' : 'ground'));
  if (!proc) continue;
  const each = (name, f) => { const bad = steps.map(f).filter(Boolean); T.ok(name, !bad.length, bad.slice(0, 2).join(' | ')); };
  if (id === 'tald') decoyed(proc); else if (AIMED[id]) aimed(id, proc);
  for (const pause of [1, 5, 9]) T.ok(`a student who takes ${pause} s a press`, !worked(proc, null, null, { pause }), worked(proc, null, null, { pause }));
  for (const [name, f] of Object.entries(id === 'mk82-rio' ? RIO : { ...PILOT, ...AIMED[id] })) each(`${name}, at any step`, k => worked(proc, k, f));
  each('Skip on any step', k => worked(proc, k, me => me.K.skip()));
  each('Skip twice, from any step', k => worked(proc, k, me => { me.K.skip(); me.K.check(.05); me.K.skip(); }));
  each('nothing done for two minutes at any step', k => worked(proc, k, null, { idle: 120 }));
  if (id !== 'mk82-rio') for (const [way, x, y] of [['left', -1, 0], ['right', 1, 0], ['down', 0, -1], ['up', 0, 1]])
    each(`the nose held ${way} for half a minute, then let go`, k => k % 3 ? '' : worked(proc, k, holds(x, y), { idle: 30 }));
  if (id !== 'mk82-rio') each('the nose held aside for ten minutes', k => k % 4 ? '' : worked(proc, k, holds(1, 0), { idle: 600 }));
}
console.log(T.bad ? `\n${T.bad} PROBLEM(S)\n` : '\nNobody gets stuck\n');
process.exit(T.bad ? 1 : 0);
