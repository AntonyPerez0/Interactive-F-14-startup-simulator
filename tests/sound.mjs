/* ============================================================
   SOUND · what each jet sounds like, measured

   Nobody can listen here, so this holds the figures: that a cold jet is silent and a
   running one has its own engines' tones, at their own pitch; that none of it is loud,
   sharp or sudden; and that it costs a phone little. The rules for the way out, the
   switches and the voices are in run.js.
   ============================================================ */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { aircraft } from '../src/aircraft/registry.js';
import { createAudio } from '../src/core/audio.js';
import { curve } from '../src/core/engine-loops.js';
import { profileOf } from '../src/core/engine-profile.js';
import { createEngineSound } from '../src/core/engine-sound.js';
import { soundState } from '../src/core/sound-state.js';
import { createSim } from '../src/core/sim.js';
import { dB, fakeAudio, listen, loopsOf } from './hear.mjs';
import { report, student } from './kit.mjs';

const T = report(), ok = T.ok, root = new URL('../', import.meta.url);
const VOLUME = dB(.7 ** 2);                        // the volume the page starts at
const keysOf = S => S.eng.E ? ['E'] : ['L', 'R'];
/* a jet with somebody in it, whose clock is told */
function cockpit(key, P) {
  const ctx = fakeAudio(), jet = createEngineSound(ctx, ctx.destination, P, (p, take) => { loopsOf(key, p).forEach(take); });
  const go = (state, secs, look) => { for (const end = ctx.currentTime + secs; ctx.currentTime < end - 1e-9;) { ctx.pass(ctx.currentTime + .04); jet.set(typeof state === 'function' ? state() : state); look?.(); } return listen(ctx); };
  return { ctx, jet, go };
}
/* the state of a jet with its engines at this speed */
const still = (S, n2, more = {}) => ({ run: 1, clock: 1, power: true, avionics: 1, air: 0, canopy: 0, gear: 1, ias: 0, onGround: true, speed: 0, ...more,
  eng: Object.fromEntries(keysOf(S).map(k => [k, { n2, lit: n2 > 40, ab: !!more.ab }])) });

/* First-stage whine at idle on the wheels, Hz: the engine's own fan speed times its blades. Where the figures are from: engine-profile.js and each jet's sound */
const WHINE = { f14b: 1660, fa18c: 2432, f16c: 1735, f4e: 1697, a10c2: 952, mig21: 1367, av8b: 1405, m2000: 2217, jf17: 2621 };
const shape = {}, idles = {};

for (const ac of aircraft) {
  console.log('\n' + ac.name + '\n' + '-'.repeat(ac.name.length));
  const cold = createSim(ac), S = cold.S, P = profileOf(ac.sound, keysOf(S));
  ok('it says what it sounds like', ac.sound && Object.keys(P.engines).join() === keysOf(S).join() && JSON.stringify(ac.sound) === JSON.stringify(structuredClone(ac.sound)), keysOf(S).length + ' engine' + (keysOf(S).length > 1 ? 's' : ''));

  {
    const c = cockpit(ac.id, P), was = JSON.stringify(S), heard = c.go(() => soundState(ac, S), 3);
    ok('cold and dark it is silent, and costs nothing', heard.total === 0 && c.ctx.playing.length === 0 && c.ctx.nodes.length <= 10, c.ctx.nodes.length + ' nodes at rest');
    ok('and listening changes nothing in the jet', JSON.stringify(S) === was);
  }

  /* ---------- idle, full power, in the air ---------- */
  const st = ac.procedures.find(p => p.meta.phase === 'startup' && p.meta.crew === 'pilot') || ac.procedures[0];
  const c = cockpit(ac.id, P), me = student(ac, st), wrong = new Set();
  let most = 0, look = 0, stage = 0, lit = null, before = [];
  const rush = [];
  me.run({ watch(S) {
    if (S.t < look) return;
    look = S.t + .04;
    c.ctx.pass(S.t); c.jet.set(soundState(ac, S));
    most = Math.max(most, c.ctx.nodes.length);
    const low = () => listen(c.ctx).power(40, 400), any = keysOf(S).some(k => S.eng[k].lit);
    if (!lit) { if (!any) { if (S.t > stage && keysOf(S).some(k => S.eng[k].n2 > 5)) { stage = S.t + .2; before.push(low()); } } else lit = S.t; }
    else if (S.t < lit + 3 && S.t > stage) { stage = S.t + .1; rush.push(low()); }
  } });
  const end = listen(c.ctx), N = S => Math.max(...keysOf(S).map(k => S.eng[k].n2));
  const idle = N(me.S);
  ok('the whole start-up, listened to: never more than 60 nodes', most <= 60, most + ' at most');
  ok('light-off is a swell of the low notes', Math.max(...rush) > 1.8 * before.at(-1), '+' + (dB(Math.max(...rush)) - dB(before.at(-1))).toFixed(1) + ' dB, 40 to 400 Hz');
  c.ctx.nodes.forEach(n => n.kind === 'gain' && c.ctx.jumps.push(...n.gain.jumps));
  const jumps = c.ctx.jumps.filter(j => j[0] > .1);                 // what is put in its place before the first sound is no jump
  ok('and no loudness ever jumps', !jumps.length, jumps.slice(0, 2).map(j => `${j[1].toFixed(3)} to ${j[2].toFixed(3)} at ${j[0].toFixed(1)} s`).join(', '));
  ok('at the end it runs, and is heard', idle > 50 && dB(end.total) > -40, `${idle.toFixed(0)} %, ${dB(end.total).toFixed(1)} dB`);

  const f0 = P.fan.lines[0][0] * curve(P.n1, idle) / 60;
  ok('its whine is the note of its own fan', Math.abs(f0 / (WHINE[ac.id] || f0) - 1) < .02, f0.toFixed(0) + ' Hz at idle');
  const open = cockpit(ac.id, P).go(still(S, idle, { canopy: 1 }), 4), shut = cockpit(ac.id, P).go(still(S, idle, { air: 1 }), 6);
  const part = (h, a, b) => dB(h.power(a, b) / h.total), whine = part(open, f0 * .94, f0 * 1.06);
  const near = dB(open.power(f0 * .98, f0 * 1.02) / .04 / (Math.min(open.power(f0 * .85, f0 * .92), open.power(f0 * 1.08, f0 * 1.15)) / .07));
  ok('at idle, canopy open, it stands out of the noise', near > 6, near.toFixed(1) + ' dB over what is beside it');
  ok('and stays well under the rumble', whine < -8, whine.toFixed(1) + ' dB of the whole');
  ok('  with the canopy shut, further', part(shut, f0 * .94, f0 * 1.06) < whine - 2, part(shut, f0 * .94, f0 * 1.06).toFixed(1) + ' dB');
  ok('nothing much where ears tire, 2 to 5 kHz', part(open, 2000, 5000) < -10 && part(shut, 2000, 5000) < -15, `${part(open, 2000, 5000).toFixed(1)} dB open, ${part(shut, 2000, 5000).toFixed(1)} shut`);
  ok('no hiss above that', part(open, 5000, 2e4) < -20 && part(shut, 5000, 2e4) < -25, `${part(open, 5000, 2e4).toFixed(1)} dB open, ${part(shut, 5000, 2e4).toFixed(1)} shut`);
  /* one line by itself, against the noise round it: what is in no way loud is still all one hears if nothing covers it. The whine is meant to be heard */
  const lone = (h, most) => { let top = [-99, 0]; for (let f = 2000; f < 8000; f *= 1.015) if (Math.abs(Math.log(f / f0)) > .08) { const v = h.tone(f); if (v > top[0] && dB(h.power(f * .965, f * 1.035) / h.total) > -60) top = [v, f]; } return [top[0] < most, `${top[0].toFixed(1)} dB at ${top[1].toFixed(0)} Hz`]; };
  const real = soundState(ac, me.S), as = m => cockpit(ac.id, P).go({ ...still(S, idle), avionics: real.avionics, air: real.air, ...m }, 6);
  const [a, b] = [lone(as({ canopy: 1 }), 10), lone(as({}), 8)];
  ok('no lone thin line from 2 to 8 kHz', a[0] && b[0], `most over its own band ${a[1]} open, ${b[1]} shut`);
  const lets = dB(open.power(1000, 5000)) - dB(cockpit(ac.id, P).go(still(S, idle), 4).power(1000, 5000));
  ok('an open canopy lets more in', lets > 3, '+' + lets.toFixed(1) + ' dB above 1 kHz');

  /* Two sines and a noise did this job before, all under 320 Hz: -34 dB RMS at idle and -32 at full power, at the volume the page starts at. These are
     0 to 8 dB above that, and as the A curve weighs it, 6 to 14 at idle and 11 to 16 at full power. */
  const loud = { idle: open, 'idle, shut': shut, full: cockpit(ac.id, P).go(still(S, 98, { air: 1, avionics: 1 }), 5),
    fast: cockpit(ac.id, P).go(still(S, 86, { air: 1, ias: 480, onGround: false, gear: 0 }), 6),
    ...(P.burner ? { burner: cockpit(ac.id, P).go(still(S, 100, { air: 1, ias: 300, onGround: false, gear: 0, ab: true }), 6) } : {}) };
  const level = Object.entries(loud).map(([k, h]) => [k, dB(h.total) + VOLUME]);
  ok('it is heard, and never loud', level.every(([, l]) => l > -40 && l < -23), level.map(([k, l]) => `${k} ${l.toFixed(0)}`).join(', ') + ' dB');
  idles[ac.id] = dB(open.total);
  const THIRDS = Array.from({ length: 18 }, (_, i) => 80 * 2 ** (i / 3));
  const third = h => THIRDS.map(f => dB(h.power(f * .891, f * 1.122) / h.total));
  shape[ac.id] = { idle: third(open), full: third(loud.full), cruise: third(cockpit(ac.id, P).go(still(S, 84, { air: 1, ias: 340, onGround: false, gear: 0 }), 6)) };
  /* and where this one's own fight finds it */
  { const it = student(ac, ac.procedures.find(p => p.meta.phase === 'combat')); for (let i = 0; i < 300; i++) it.frame(); shape[ac.id].combat = third(cockpit(ac.id, P).go({ ...soundState(ac, it.S), clock: 1 }, 6)); }

  /* ---------- one engine is on its own side ---------- */
  if (keysOf(S).length > 1) {
    const lean = (k, more) => { const s = still(S, 0, { ...more, avionics: 0 }), n = cockpit(ac.id, P); s.eng[k] = { n2: 20, cranking: true, ...more.one }; const h = n.go(s, 5), [l, r] = h.ears(), [x, y] = h.ears(300, 2000), way = k === 'R' ? 1 : -1; return [way * (dB(r) - dB(l)), way * (dB(y) - dB(x))]; };
    const crank = lean('R', {}), run = lean('L', { one: { n2: idle, lit: true, cranking: false } });
    ok('one engine alone is heard on its own side', Math.min(...crank, ...run) > 1.5, `right cranked +${crank[0].toFixed(1)} dB, left running +${run[0].toFixed(1)}`);
  }

  /* ---------- a landing and a take-off, where most things move at once ---------- */
  for (const p of ['landing', 'takeoff'].map(f => ac.procedures.find(p => p.meta.phase === f)).filter(Boolean)) {
    const l = cockpit(ac.id, P), it = student(ac, p), voices = new Set();
    let most = 0, look = 0;
    it.run({ watch(S) { if (S.t < look) return; look = S.t + .04; l.ctx.pass(S.t); l.jet.set(soundState(ac, S)); most = Math.max(most, l.ctx.nodes.length); voices.add(l.ctx.playing.length); } });
    const jumps = l.ctx.jumps.filter(j => j[0] > .1);
    ok(`a ${p.meta.phase}, listened to: never more than 60 nodes, no jump`, most <= 60 && !jumps.length && voices.size > 2, most + ' at most');
  }

  /* ---------- it follows, whatever the clock does ---------- */
  {
    const d = cockpit(ac.id, P), rate = () => { const v = d.ctx.playing.find(n => n.buffer === fanLoop); return v ? v.playbackRate.read(d.ctx.currentTime) : 0; };
    let fanLoop = null; const make = d.ctx.createBufferSource; d.ctx.createBufferSource = () => make();
    d.go(still(S, 1), .2);
    fanLoop = d.ctx.playing.map(n => n.buffer).find(b => b.getChannelData(0) === loopsOf(ac.id, P).find(l => l.name === 'fan').data[0]);
    const seen = [];
    for (const n2 of [15, 30, 45, 60, idle, 80, 95]) { d.go(still(S, n2), 1.5); seen.push(rate() * P.fan.rpm / curve(P.n1, n2)); }
    ok('its pitch follows the rpm all the way up', seen.every(x => Math.abs(x - 1) < .02), seen.map(x => x.toFixed(3)).join(' '));
    /* 16 times: from standstill to idle in two seconds, and it neither shrieks nor stutters */
    let had = 0, worst = 0, n2 = 0;
    const e = cockpit(ac.id, P);
    e.go(() => still(S, n2 = Math.min(idle, n2 + 60 * .04), { clock: 16 }), 4, () => { const src = e.ctx.playing.find(n => n.buffer.getChannelData(0) === fanLoop.getChannelData(0)); if (!src) return; const v = src.playbackRate.read(e.ctx.currentTime) * P.fan.rpm; worst = Math.max(worst, v - had); had = v; });
    const quick = cockpit(ac.id, P), up = [];
    n2 = 0;
    quick.go(() => still(S, n2 = Math.min(idle, n2 + 60 * .04), { clock: 16, canopy: 1 }), 2, () => { if (quick.ctx.currentTime > 1 && up.length < 8) { const h = listen(quick.ctx); up.push(part(h, 2000, 5000)); } });
    ok('at 16 times it climbs no faster than an ear can follow', worst < curve(P.n1, 100) * .1, `${worst.toFixed(0)} rpm of ${curve(P.n1, 100)} in one look`);
    ok('  and does not shriek', Math.max(...up) < -8, Math.max(...up).toFixed(1) + ' dB of it in 2 to 5 kHz');

    /* behind the menu, and another procedure */
    d.go(null, .7);
    ok('behind the menu it sinks to nothing', !d.ctx.playing.length && listen(d.ctx).total === 0);
    d.go(still(S, idle), 2);
    const from = d.ctx.playing.length;
    d.go(still(S, 0, { run: 2, power: false, avionics: 0 }), 1.4);
    ok('and another procedure fades it over', from > 5 && !d.ctx.playing.length, 'no run-down from ' + idle.toFixed(0) + ' %');
    d.go(still(S, idle), 1); d.jet.stop(); d.ctx.pass(d.ctx.currentTime + 1);
    ok('stopped, nothing goes on', !d.ctx.playing.length);
  }

  /* ---------- a lever moves nothing in a jet with no power and no pressure ---------- */
  {
    const loud = [];
    for (const c of ac.controls.filter(c => c.states && /gear|flap|slat|speed ?br/i.test(c.id + ' ' + c.name))) for (const to of c.states) {
      const it = createSim(ac), n = cockpit(ac.id, P);
      const go = secs => n.go(() => { it.tick(.04); return soundState(ac, it.S); }, secs);
      go(.2); it.set(c.id, to); let on = 0; for (let i = 0; i < 60; i++) { go(.1); on = Math.max(on, n.ctx.playing.length); }
      if (on && !it.S.power) loud.push(c.id + ' ' + to);
    }
    ok('nor does a lever make a noise in a dead jet', !loud.length, loud.join(', '));
    const n = cockpit(ac.id, P), set = m => still(S, 70, { ias: 250, onGround: false, gear: 0, ...m });
    n.go(set({ flaps: null }), 2); const rest = n.ctx.playing.length;
    n.go(set({ flaps: null, gear: null, brake: null }), 1);
    ok('  what nothing drives stays where it is', n.ctx.playing.length === rest);
  }
  /* one movement is one noise */
  {
    const p = ac.procedures.find(p => p.meta.phase === 'takeoff') || ac.procedures.find(p => p.meta.phase === 'landing'), it = student(ac, p), S = it.S;
    let was = null, still = 0, starts = 0, twice = 0, look = 0, way = 0;
    it.run({ watch() { if (S.t < look) return; look = S.t + .04; const v = +soundState(ac, S).flaps || 0; if (was !== null) { const d = Math.sign(Math.round((v - was) * 1e4)); if (d) { if (still > .3) { starts++; if (still < 2 && d === way) twice++; } still = 0; way = d; } else still += .04; } was = v; } });
    ok('the flaps go in one movement, not in two', !twice, starts + ' movements');
  }

  /* ---------- pulled back or shut off, it takes its time ---------- */
  {
    const it = createSim(ac), p = ac.procedures.find(p => p.meta.phase === 'shutdown' && p.meta.crew === 'pilot');
    p.setup?.(it);
    const thr = ac.controls.filter(c => /^throttle/.test(c.id)), e = it.S.eng[keysOf(it.S)[0]], at = pos => { for (const c of thr) it.set(c.id, pos); };
    if (thr[0].id === 'throttleR' || thr[0].id === 'throttleL') it.set('fingerLifts', 'up');
    let drop = 0; const go = secs => { for (let i = 0; i < secs * 60; i++) { const n = e.n2; it.tick(1 / 60); drop = Math.max(drop, n - e.n2); } };
    go(1); const from = e.n2; drop = 0;
    at(thr[0].states[0]); if (e.lit) at('off');
    let t = 0; while (e.n2 > from / 2 && t < 30) { go(1 / 60); t += 1 / 60; }
    ok('shut off, it is half way down after 7 to 13 s', !e.lit && t > 7 && t < 13 && drop * 60 < 7, `${t.toFixed(1)} s, ${(drop * 60).toFixed(1)} % a second at most`);
  }
  {
    const it = student(ac, ac.procedures.find(p => p.meta.phase === 'landing')); let was = null, worst = 0;
    it.run({ watch(S) { const v = keysOf(S).map(k => S.eng[k].n2); if (was) v.forEach((x, i) => { worst = Math.max(worst, was[i] - x); }); was = v; } });
    ok('and nowhere in a landing do the engines drop in one step', worst * 60 < 25, `${(worst * 60).toFixed(0)} % a second at most`);
  }

  /* ---------- what moves, by itself and not by the switch ---------- */
  {
    const d = cockpit(ac.id, P), fly = more => still(S, 80, { ias: 200, onGround: false, gear: 0, air: 1, ...more });
    d.go(fly(), 2);
    const quiet = d.ctx.playing.length;
    d.go(fly({ gear: 1 }), 1);
    const moving = d.ctx.playing.length;
    d.go(fly({ gear: 1 }), 9);
    ok('the wheels are heard on their way, and then not', moving > quiet && d.ctx.playing.length <= moving, `${quiet}, ${moving}, ${d.ctx.playing.length} voices`);
    const n = d.ctx.playing.length;
    d.go(still(S, idle, { ias: 130, speed: 130, air: 1 }), .1);
    ok('touching down is a thump', d.ctx.playing.length > n);
  }
}

console.log('\nAll of them');
console.log('-----------');
{
  const apart = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length), ids = aircraft.map(a => a.id);
  for (const k of ['idle', 'full', 'cruise', 'combat']) {
    const all = ids.flatMap((a, i) => ids.slice(i + 1).map(b => [apart(shape[a][k], shape[b][k]), a + ' and ' + b])).sort((a, b) => a[0] - b[0]);
    ok(`no two jets are the same sound, ${k}`, all[0][0] > 1.3, `closest ${all.slice(0, 2).map(x => `${x[1]}, ${x[0].toFixed(1)} dB apart`).join("; ")}`);
  }
  ok('the A-10 is the quiet one', idles.a10c2 < Math.min(...ids.filter(i => i !== 'a10c2').map(i => idles[i])), ids.map(i => `${i} ${idles[i].toFixed(1)}`).join(', '));

  /* ---------- the way out, on a page that is not there ---------- */
  {
    const heard = {}, page = { addEventListener: (e, f) => { (heard[e] ||= []).push(f); }, removeEventListener: (e, f) => { heard[e] = (heard[e] || []).filter(x => x !== f); }, visibilityState: 'visible' };
    const fire = e => [...(heard[e] || [])].forEach(f => f()), ctx = Object.assign(fakeAudio(), { state: 'suspended', asked: 0, resume() { ctx.asked++; ctx.state = 'running'; ctx.onstatechange?.(); return Promise.resolve(); } });
    globalThis.document = page; globalThis.window = { AudioContext: function () { return ctx; } };
    const A = createAudio(profileOf(undefined));
    A.enable(true);
    ok('sound on wakes it', ctx.state === 'running' && A.live);
    const back = [];
    for (const how of ['visibilitychange', 'pointerdown', 'sound']) {
      ctx.state = 'interrupted'; ctx.onstatechange();                        // a call, or Siri: an iPhone says neither running nor suspended
      if (how === 'sound') { A.enable(false); A.enable(true); } else fire(how);
      if (!A.live) back.push(how);
    }
    ok('and after a telephone call so does coming back, a touch, or the button', !back.length, back.join(', '));
    const n = ctx.asked; fire('pointerdown'); fire('pointerdown');
    ok('  and then a touch is only a touch', ctx.asked === n);

    /* The chopper is a stage of its own: added to the swell, it opened it half way in the first instant */
    for (const [name, play] of [['warning', () => A.play('warning')], ['caution', () => A.play('caution')]]) {
      const from = ctx.nodes.length; play();
      const fresh = ctx.nodes.slice(from), chops = fresh.filter(n => n.type === 'square'), gates = chops.map(c => fresh.find(g => g.kind === 'gain' && g.gain === c.to[0].to[0]));
      const whole = chops.every((c, i) => gates[i] && Math.abs(gates[i].gain.at0 - c.to[0].gain.at0) < 1e-9 && gates[i].gain.at0 * 2 <= 1 && !gates[i].gain.ev.length), next = gates.every(g => g && g.to[0].kind === 'gain' && g.to[0].gain.ev.length);
      ok(`the ${name} swells, chopped or not`, chops.length > 0 && whole && next);
    }

    /* The Sidewinder's seeker: it once sang on after the shot, behind the menu and with the page put away */
    const swell = () => { const g = ctx.nodes.filter(n => n.kind === 'gain' && n.to[0] && n.to[0].to?.[0]?.kind === 'limiter').pop().gain.ev, a = g[0], b = g[g.length - 1]; return a.v < .001 && b.v > .01 && b.v < 1 && b.t - a.t >= .2; };
    const singing = () => ctx.nodes.filter(n => (n.kind === 'tone' || n.kind === 'source' && n.loop && n.buffer && n.buffer.duration < 1) && n.from != null && !n.ended);
    const watch = () => ctx.nodes.forEach(n => { if (n.kind === 'tone' && !n.seen) { n.seen = true; n.stop = () => { n.ended = true; }; } if (n.kind === 'source' && !n.seen) { n.seen = true; const s = n.stop; n.stop = (...a) => { n.ended = true; s(...a); }; } });
    watch(); const before = singing().length;
    A.growl('growl'); watch(); const low = singing().length - before;
    A.growl('growl'); watch(); ok('the seeker told the same thing again does not start again', low > 0 && singing().length - before === low);
    ok('  it swells', swell());
    A.growl('lock'); watch(); const high = singing().length - before;
    ok('  a lock takes the place of the growl', high > 0 && high <= 3);
    A.growl(null); ok('  and it stops when there is nothing to hear', singing().length === before);
    A.growl('lock'); watch(); page.visibilityState = 'hidden'; fire('visibilitychange'); page.visibilityState = 'visible';
    ok('  and when the page is put away', singing().length === before);
    A.growl('lock'); watch(); A.enable(false); ok('  and when the sound is switched off', singing().length === before);
    A.enable(true); A.growl('lock'); watch(); ok('  it is back with the sound', singing().length > before); A.growl(null);
    A.growl('guides'); watch(); ok('the warning of a missile goes on while it comes', singing().length > before); A.growl(null); ok('  and stops with it', singing().length === before);
    A.gun(100); watch(); const rounds = singing().length - before; A.gun(100); watch(); ok('the gun is heard for as long as it fires, once', rounds > 0 && singing().length - before === rounds);
    A.gun(0); ok('  and not after', singing().length === before);
    A.gun(100); watch(); A.enable(false); ok('  nor when the sound is switched off', singing().length === before); A.enable(true); A.gun(0);

    { /* in the drill itself: from the first step to the shot and after */
      const ac = aircraft.find(a => a.id === 'f14b'), p = ac.procedures.find(p => p.meta.id === 'aa-sidewinder'), it = student(ac, p), seen = [];
      let bad = '';
      const see = S => { const k = ac.seeker(S); if (k !== seen[seen.length - 1]) seen.push(k); if (k && (!S.bvr.cooled || S.bvr.swFired)) bad = k; };
      see(it.S); it.run({ watch: see }); for (let i = 0; i < 200; i++) { it.frame(); see(it.S); }
      ok('the Sidewinder growls, sings, and is quiet once it is fired', !bad && seen.join() === ',growl,lock,', seen.map(k => k || 'quiet').join(', '));
      { const heard = []; student(ac, ac.procedures.find(q => q.meta.id === 'aa-defend')).run({ watch: S => { const k = ac.seeker(S); if (k !== heard.at(-1)) heard.push(k); } });
        ok('its warning receiver: somebody new, locked, a missile, and quiet', heard.join() === 'heard,tracks,guides,', heard.map(k => k || 'quiet').join(', ')); }
      ok('no other checklist of that jet has either', ac.procedures.filter(q => !/^aa-(sidewinder|defend)/.test(q.meta.id)).every(q => { const o = student(ac, q); let any = false; o.run({ watch: S => { any = any || !!ac.seeker(S); } }); return !any; }));
    }

    /* The crew's radio: a click, a hiss with the voice in it, a click, and quiet again whatever goes wrong */
    ctx.decodeAudioData = (b, yes, no) => { b === 'bad' ? no(new Error('bad')) : yes({ duration: 1.5 }); };                     // as an old Safari has it: no promise
    const asked = [], fetched = globalThis.fetch, soon = () => new Promise(r => setTimeout(r, 0));
    globalThis.fetch = async f => { asked.push(f); return { ok: f !== 'gone.mp3', arrayBuffer: async () => f === 'bad.mp3' ? 'bad' : 'good' }; };
    const R = createAudio(profileOf(undefined), { 'jester|one.': 'one.mp3', 'jester|two.': 'two.mp3', 'jester|gone.': 'gone.mp3', 'jester|bad.': 'bad.mp3' });
    ok('no line of the crew is fetched before sound is on', !asked.length && R.voiceReady);
    R.enable(true); await soon();
    ok('  and all of them then', asked.length === 4, asked.join(', '));
    ctx.pass(ctx.currentTime + 1);
    const call = async t => { const n = ctx.nodes.length; R.say('jester', t); await soon(); await soon(); const f = ctx.nodes.slice(n), voice = f.find(x => x.kind === 'source' && x.buffer && x.buffer.duration === 1.5); return { voice, hiss: f.find(x => x.kind === 'source' && x.loop), f }; };
    const one = await call('one.');
    ok('a line comes over its hiss, after a click', one.voice && one.hiss && one.voice.from > ctx.currentTime && one.f.some(x => x.type === 'bandpass'));
    const lv = one.voice.to[0].gain.at0, rms = 20 * Math.log10(lv * .7) - 20;
    ok('  clear, and well under a shout', rms < -24 && rms > -31, rms.toFixed(1) + ' dB RMS at the volume the page starts at');
    const two = await call('two.');
    ok('only one voice at a time', two.voice && one.voice.till <= ctx.currentTime + .11 && one.hiss.till <= ctx.currentTime + .11);
    two.voice.onended();
    ok('the hiss ends with the voice', two.hiss.till <= ctx.currentTime + .11);
    ok('a file that is gone or broken, or a line without one, is silence and no more', !(await call('gone.')).f.length && !(await call('bad.')).f.length && !(await call('who?')).f.length);
    const three = await call('one.'); R.setSpeaking(false);
    ok('turned off in the middle of a word it stops', three.hiss.till <= ctx.currentTime + .11 && !(await call('one.')).f.length);
    R.enable(false); globalThis.fetch = fetched;
    delete globalThis.document; delete globalThis.window;
  }

  /* a jet nobody has described yet */
  const P = profileOf(undefined), one = profileOf(undefined, ['E']), c = cockpit('none', P), h = c.go(still({ eng: {} }, 68), 3);
  ok('a new jet is never silent', dB(h.total) > -40 && dB(h.total) < -20, dB(h.total).toFixed(1) + ' dB');
  ok('and one engine sits in the middle', Object.keys(one.engines).join() === 'E' && one.engines.E.pan === 0);

  /* If ever there are recordings: small, few, and everybody's name on them. */
  const dir = new URL('assets/sound/', root), files = existsSync(dir) ? readdirSync(dir) : [], credits = readFileSync(new URL('CREDITS.md', root), 'utf8');
  const size = files.map(f => statSync(new URL(f, dir)).size);
  ok('no recording is heavy, foreign or nameless', files.every(f => /\.mp3$/.test(f) && credits.includes(f)) && size.reduce((a, b) => a + b, 0) <= 1.2e6 && size.every(s => s <= 350e3), files.length ? files.join(', ') : 'there are none: it is all made in the browser');
  /* the drawing is code like any other, so it is there with no network, and in the single file */
  const src = readFileSync(new URL('src/core/engine-loops.js', root), 'utf8');
  ok('a worker draws the loops, and the page if there is none', /new Worker\('src\/core\/engine-loops\.js'/.test(src) && /onerror[\s\S]{0,80}here\(\)/.test(src) && /catch \(e\) \{ here\(\); \}/.test(src));
}

console.log(T.bad ? `\n${T.bad} FAILURE(S)\n` : '\nEvery jet sounds as it should\n');
process.exit(T.bad ? 1 : 0);
