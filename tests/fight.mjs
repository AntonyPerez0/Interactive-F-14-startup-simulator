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
   'decoy': they fire at what was let go (S.strike.drawn, seconds since the first did), and stand at the end.

   A jet none of whose drills keeps a fight yet is named and passed over.

   node tests/fight.mjs [aircraft [procedure]]
   ============================================================ */
import { aircraft } from '../src/aircraft/registry.js';
import * as K from '../src/aircraft/kit/fight.js';
import * as G from '../src/aircraft/kit/ground.js';
import { podLook } from '../src/aircraft/kit/sensors.js';
import { obey, report, student, views } from './kit.mjs';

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
  try { me.run({ watch(s, at, st) { if (s.strike.things.every(o => o.gone === null) && st.tgt === F.trigger && /^space$/i.test(st.key) && (st.way || c.states.length < 3)) { i = at; throw me; } } }); } catch (e) { if (e !== me) throw e; }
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
/* Switches that take what the drill needs away without a word: the HUD, a display, the box behind it. Two names with a space between are two switches at once, both generators. Each is put wrong as each step comes up, and then only the hints are followed, to the end; once as it is and once with Skip pressed */
const KNOCKS = {
  mig21: { s5: [['lockBeam', 'off'], ['masterMode', 'air'], ['sightMsl', 'msl'], ['wpnSel', 's24a'], ['wpnRel', 'in']],
    fab250: [['sightShoot', 's'], ['masterMode', 'air'], ['bombCover', 'closed'], ['wpnSel', 'rkt8'], ['throttle', 'mil'], ['wpnRel', 'in']], 'gun-ag': [['gunPwr', 'off'], ['lockBeam', 'off'], ['sightGun', 'lnc'], ['sightMsl', 'gyro'], ['trigger', 'in']], upk23: [['upkPwr', 'off'], ['upkSel', 'gsh'], ['lockBeam', 'off'], ['masterMode', 'air'], ['trigger', 'in']],
    kh66: [['lockBeam', 'off'], ['radarMode', 'stby'], ['netSw', 'off'], ['wpnSel', 's24b'], ['wpnRel', 'in']], jettison: [['jettInCover', 'closed'], ['pyl12', 'off'], ['battSw', 'off'], ['jettOut', 'in'], ['tankDrop', 'in']] },
  fa18c: { 'mk82-ccip': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudNightL', 'off'], ['hudBrt', 'off'], ['hpbL6', 'in'], ['hpbL20', 'in'], ['hpbL18', 'in'], ['wpnRel', 'in']],
    'mk82-auto': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hpbL20', 'in'], ['hpbL14', 'in'], ['tdcPress', 'in'], ['wpnRel', 'in']],
    'mk20-ccip': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudNightL', 'off'], ['hpbL6', 'in'], ['hpbL1', 'in'], ['hpbL14', 'in'], ['wpnRel', 'in']],
    'rockets-ccip': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudBrt', 'off'], ['hpbL6', 'in'], ['hpbL11', 'in'], ['hpbL2', 'in'], ['hpbL20', 'in'], ['hpbL4', 'in'], ['hpbL18', 'in'], ['wpnRel', 'in'], ['trigger', 'in']],
    'gun-strafe': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudBrt', 'off'], ['hpbL6', 'in'], ['hpbL11', 'in'], ['hpbL2', 'in'], ['hpbL20', 'in'], ['hpbL4', 'in'], ['hpbL18', 'in'], ['trigger', 'in'], ['wpnRel', 'in']],
    'gbu38-load': [['lGen rGen', 'off'], ['masterModeAA', 'aa'], ['masterModeAG', 'ag'], ['ddiLBright', 'off'], ['ufcAP', 'in']],
    'gbu38-pp': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['wpnRel', 'in'], ['trigger', 'in']],
    'gbu38-too': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['flirSw', 'off'], ['flirSw', 'stby'], ['sensorSel', 'right'], ['tdcPress', 'in'], ['wpnRel', 'in']],
    'agm154-too': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['ufcAP', 'in'], ['wpnRel', 'in']],
    gbu12: [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['ufcAP', 'in'], ['flirSw', 'off'], ['flirSw', 'stby'], ['ltdr', 'safe'], ['ltdr', 'aft'], ['sensorSel', 'right'], ['undesig', 'in'], ['tdcPress', 'in'], ['hpbL6', 'in'], ['wpnRel', 'in']] ,
    'agm65f-seeker': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['hpbL18', 'in'], ['hpbL6', 'in'], ['uncage', 'held'], ['sensorSel', 'left'], ['sensorSel', 'right'], ['wpnRel', 'in'], ['tdcPress', 'in'], ['tdc', 'in'], ['hpbL15', 'in'], ['hpbL5', 'in']],
    'agm65f-pod': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['hpbL18', 'in'], ['hpbL6', 'in'], ['uncage', 'held'], ['sensorSel', 'left'], ['sensorSel', 'right'], ['wpnRel', 'in'], ['flirSw', 'off'], ['flirSw', 'stby'], ['undesig', 'in'], ['tdcPress', 'in']],
    'agm65f-gmt': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['hpbL18', 'in'], ['hpbL6', 'in'], ['uncage', 'held'], ['sensorSel', 'left'], ['sensorSel', 'right'], ['wpnRel', 'in'], ['radarKnob', 'stby'], ['radarKnob', 'off'], ['hpbR5', 'in'], ['tdc', 'in'], ['tdcPress', 'in'], ['undesig', 'in']],
    agm65e: [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['hpbL18', 'in'], ['hpbL6', 'in'], ['uncage', 'held'], ['sensorSel', 'left'], ['sensorSel', 'right'], ['wpnRel', 'in'], ['flirSw', 'off'], ['flirSw', 'stby'], ['undesig', 'in'], ['tdcPress', 'in'], ['ltdr', 'safe'], ['ltdr', 'aft'], ['ufcAP', 'in'], ['hpbL14', 'in']],
    'agm65e-jtac': [['lGen rGen', 'off'], ['hudArm', 'safe'], ['hudAG', 'off'], ['hudAA', 'aa'], ['hudNightL', 'off'], ['hudNightR', 'off'], ['hudBrt', 'off'], ['hpbL18', 'in'], ['hpbL6', 'in'], ['uncage', 'held'], ['sensorSel', 'left'], ['sensorSel', 'right'], ['wpnRel', 'in'], ['ufcAP', 'in'], ['hpbL14', 'in']] },
  a10c2: { 'gau8-air': [['iffcc', 'off'], ['iffcc', 'test'], ['masterArm', 'safe'], ['dms', 'left']], aim9: [['iffcc', 'off'], ['iffcc', 'test'], ['cicu', 'off'], ['mfcdL', 'off'], ['masterArm', 'safe']], defend: [['disp', 'off'], ['rwr', 'off'], ['cmsHat', 'aft'], ['cmsPress', 'short']],
    gau8: [['acGenL acGenR', 'off'], ['deskArm', 'safe'], ['deskGun', 'gunarm'], ['iffcc', 'test']], 'gau8-30mm': [['acGenL acGenR', 'off'], ['iffcc', 'on'], ['iffcc', 'off'], ['deskArm', 'safe']], 'gau8-uphill': [['acGenL acGenR', 'off'], ['deskArm', 'train'], ['iffcc', 'off'], ['dms', 'left']],
    'mk82-ccip': [['acGenL acGenR', 'off'], ['iffcc', 'off'], ['lOsb1', 'in'], ['dms', 'left']], 'mk82-ccip-cr': [['acGenL acGenR', 'off'], ['iffcc', 'test'], ['deskArm', 'safe'], ['weaponRelease', 'in']], 'hydra-ccip': [['acGenL acGenR', 'off'], ['mfcdL', 'off'], ['lOsb20', 'in'], ['masterMode', 'short']],
    'mk82air-tdc': [['acGenL acGenR', 'off'], ['lOsb7', 'in'], ['tms', 'aftLong'], ['coolieHat', 'rightLong']], 'mk82air-tgp': [['acGenL acGenR', 'off'], ['tgpPwr', 'off'], ['rOsb3', 'in'], ['chinaHat', 'aftLong']], gbu12: [['acGenL acGenR', 'off'], ['tgpPwr', 'off'], ['rOsb5', 'in'], ['laserArm', 'safe'], ['ufc3', 'in']],
    'jtac-9line': [['acGenL acGenR', 'off'], ['uhfSel', 'preset'], ['aapPage', 'steer'], ['cdu8', 'in']], 'gbu38-jtac': [['acGenL acGenR', 'off'], ['dms', 'right'], ['ufcSteer', 'down'], ['tgpPwr', 'off']], 'gbu38-tgp': [['acGenL acGenR', 'off'], ['tgpPwr', 'off'], ['chinaHat', 'aftLong'], ['cicu', 'off'], ['steerPt', 'fltplan'], ['rOsb7', 'in']], cbu105: [['acGenL acGenR', 'off'], ['chinaHat', 'aftLong'], ['lOsb18', 'in'], ['lOsb6', 'in'], ['tms', 'aftLong']],
    'laser-codes': [['acGenL acGenR', 'off'], ['tgpPwr', 'off'], ['rOsb3', 'in'], ['ufc3', 'in'], ['lOsb9', 'in'], ['lOsb14', 'in']],
    apkws: [['acGenL acGenR', 'off'], ['tgpPwr', 'off'], ['laser', 'off'], ['lOsb6', 'in'], ['masterMode', 'short'], ['rOsb5', 'in'], ['weaponRelease', 'in']] },
};
/* Several hands at one step, each `switch=position`, and Skip so many times after them: ways that once ended nowhere, or at a switch the page had no word for */
const TANGLES = {
  fa18c: [['mk82-ccip', 5, 'hpbL4=in hpbL4=out', 0, 'a list left open'], ['mk82-ccip', 15, 'hpbL14=in ufcAP=in', 0, 'the UFC taken for something else'], ['mk82-ccip', 14, 'hudOpt3=in hudKeypad=in', 1, 'the figure typed in the wrong window, and Skip'], ['mk82-ccip', 24, 'hpbL5=in hpbL2=in', 0, 'the mode changed on the way in'],
    ['mk82-auto', 26, 'hudAG=off hudAG=ag', 3, 'three Skips from the dive on'], ['mk82-auto', 28, 'tdcPress=in tdcPress=out', 1, 'designated again, and Skip'], ['mk20-ccip', 9, 'hpbL4=in hpbL4=out', 2, 'the height skipped'],
    ['rockets-ccip', 11, 'hpbL11=in hpbL4=in hpbL20=in', 0, 'the gun taken on the way in'], ['rockets-ccip', 11, 'wpnRel=in wpnRel=out wpnRel=in wpnRel=out trigger=in', 0, 'two rockets, and the trigger'], ['rockets-ccip', 8, 'hpbL18=in', 3, 'another page, and three Skips'], ['rockets-ccip', 8, 'hudArm=safe', 5, 'five Skips from the dive on'],
    ['gun-strafe', 11, 'hpbL6=in hpbL2=in hpbL20=in', 0, 'the rockets taken on the way in'], ['gun-strafe', 9, 'trigger=in trigger=out trigger=in trigger=out', 0, 'two bursts from too far'], ['gun-strafe', 4, 'hpbL11=in hpbL11=out', 2, 'the gun let go of, and two Skips'], ['gun-strafe', 8, 'weaponSel=aft', 5, 'the gun of A/A, and five Skips'],
    ['gbu38-load', 20, 'masterModeAA=aa ddiLBright=off', 0, 'A/A, and the display off, with the height typed'], ['gbu38-load', 24, 'ufcAP=in', 4, 'the UFC taken for something else, and four Skips'], ['gbu38-pp', 12, 'hudAG=off hudAG=ag', 3, 'both pages gone on the way in, and three Skips'], ['gbu38-pp', 15, 'wpnRel=in wpnRel=out wpnRel=in wpnRel=out', 0, 'the button let go of too early'],
    ['gbu38-too', 16, 'flirSw=off flirSw=stby', 0, 'the pod put to sleep before the slew'], ['gbu38-too', 26, 'flirSw=off hudAG=off', 2, 'the pod and A/G gone on the way in, and two Skips'], ['gbu38-too', 13, 'tdcPress=in tdc=in undesig=in', 5, 'the pod worked too early, and five Skips'],
    ['gbu12', 14, 'undesig=in undesig=in undesig=in undesig=in', 0, 'the pod back in VVSLV before the laser is armed'], ['gbu12', 20, 'undesig=in', 0, 'the target let go of at the code'], ['gbu12', 31, 'undesig=in', 3, 'the track lost while the bomb falls, and three Skips'], ['gbu12', 31, 'ltdr=safe', 0, 'the laser safed under the bomb'], ['gbu12', 30, 'wpnRel=in wpnRel=out', 2, 'the button let go of too early, and two Skips'],
    ['agm154-too', 22, 'hudAA=aa hudAA=off', 2, 'the first release skipped'], ['agm154-too', 24, 'wpnRel=in undesig=in', 1, 'one more for the first waypoint, and Skip'],
    ['agm65f-seeker', 9, 'uncage=held uncage=out uncage=held', 0, 'uncaged and caged again'], ['agm65f-seeker', 11, 'tdcPress=in tdcPress=out', 0, 'let go before the slew'], ['agm65f-seeker', 13, 'uncage=held', 1, 'caged at the let go, and Skip'], ['agm65f-seeker', 5, 'wpnRel=in uncage=held', 5, 'pressed while it cools, and five Skips'],
    ['agm65f-pod', 12, 'undesig=in', 0, 'the target let go of'], ['agm65f-pod', 20, 'uncage=held sensorSel=right', 2, 'uncaged with the diamond on the pod page'], ['agm65f-pod', 25, 'undesig=in', 3, 'no designation at the shot, and three Skips'],
    ['agm65f-gmt', 14, 'tdc=in undesig=in', 2, 'the TDC moved early, and two Skips'], ['agm65f-gmt', 20, 'undesig=in', 0, 'the track dropped'], ['agm65f-gmt', 20, 'radarKnob=stby', 3, 'the radar asleep, and three Skips'],
    ['agm65e', 12, 'hpbL14=in ufcAP=in', 0, 'the code box left'], ['agm65e', 31, 'ltdr=safe', 0, 'the laser safed before the shot'], ['agm65e', 31, 'ltdr=safe', 5, 'and five Skips'], ['agm65e', 33, 'ltdr=safe', 3, 'the laser safed under the missile'],
    ['agm65e-jtac', 5, 'uncage=held', 4, 'uncaged too early, and four Skips'], ['agm65e-jtac', 11, 'uncage=held uncage=out uncage=held', 2, 'caged again, and two Skips']],
  mig21: [['gun-ag', 4, 'dcGen=off battSw=off', 0, 'no current before the gun is loaded'], ['gun-ag', 5, 'dcGen=off battSw=off', 0, 'and with READY still dark'], ['upk23', 3, 'dcGen=off battSw=off', 0, 'no current before the pods are loaded'], ['fab250', 11, 'bombCover=closed', 1, 'the bar over TACT DROP skipped'],
    ['fab250', 13, 'throttle=off throttleLock=locked', 0, 'the engine off, and the lever locked there'], ['fab250', 16, 'bombArm=off bombCover=closed', 0, 'the bar shut again over TACT DROP'], ['kh66', 13, 'inv1=off inv2=off acGen=off', 0, 'no AC for the radar'], ['fab250', 15, 'throttle=off', 1, 'a dive with the engine off, skipped']],
  a10c2: [['gbu38-jtac', 8, 'lOsb1=in lOsb19=in', 0, 'the station chosen again before SAVE'], ['gbu38-jtac', 8, 'coolieHat=up dms=left', 0, 'WPNS OFF before SAVE'], ['gbu38-jtac', 6, 'coolieHat=up dms=right', 0, 'the GBU-31 while the settings are up'],
    ['gbu38-tgp', 18, 'coolieHat=rightLong tms=right', 0, 'marked again without the laser'], ['gbu38-tgp', 13, 'chinaHat=aftLong laser=off', 4, 'no mark, and four Skips'], ['gbu38-tgp', 13, 'tms=right', 5, 'a mark without the laser, and five Skips'], ['gbu38-tgp', 16, 'tms=right coolieHat=up dms=up tms=aftLong chinaHat=fwdLong', 4, 'the pod sent to the steerpoint'],
    ['gbu38-tgp', 11, 'rOsb3=in boat=centre', 0, 'the pod put to sleep, and the camera chosen'], ['mk82air-tgp', 14, 'lOsb14=in lOsb1=in lOsb7=in lOsb3=in', 0, 'the fuze changed, and that saved'], ['mk82-ccip-cr', 9, 'lOsb14=in lOsb1=in lOsb6=in', 0, 'another way to release, not saved'],
    ['mk82-ccip', 19, 'iffcc=test ufcData=up ufcData=centre deskSel=down deskSel=centre deskSel=down', 0, 'the menu left with the arrow elsewhere'], ['hydra-ccip', 15, 'iffcc=test ufcData=up ufcData=centre deskSel=down deskSel=centre deskSel=down', 0, 'the menu left with the arrow elsewhere'], ['mk82air-tgp', 11, 'masterMode=short coolieHat=up dms=left', 0, 'mode and profile both wrong'], ['mk82air-tgp', 9, 'slew=slew', 3, 'three Skips from the cross on']],
};
function tangled(ac, ok) {
  for (const [id, step, hands, skips, what] of (TANGLES[ac.id] || []).filter(d => !onlyProc || d[0] === onlyProc)) { const proc = ac.procedures.find(p => p.meta.id === id), no = byHints(ac, proc, step - 1, hands, '', skips); ok(`${proc.meta.name}: ${what}`, !no, no); }
}
/* The DMS goes on to the next profile whichever page of the stores is up: every page, with every profile */
function paged(ac, ok) {
  for (const proc of ac.procedures.filter(p => p.meta.fight === 'ground' && (!onlyProc || p.meta.id === onlyProc))) {
    const { S, sim } = student(ac, proc), bad = new Set(); let n = 0; if (!S.pro || !S.pro.sub) continue;
    for (const sub of ['stat', 'prof', 'set', 'list']) for (let i = 0; i <= Object.keys(S.pro.list).length; i++) {
      S.soi = 'hud'; S.lPage = 'dsms'; S.pro.sub = sub; sim.set('dms', 'centre'); sim.set('dms', 'right'); n++;
      try { for (const g of ac.gauges) { g.data?.(S); g.read?.(S); } for (const c of ac.controls) { c.says?.(S); c.live?.(S); } } catch (e) { bad.add(`${sub}, ${S.pro.cur?.name}: ${e.message}`); }
    }
    /* and one who reads five minutes before he touches anything is not told that he has flown past somebody */
    const slow = student(ac, proc, 1 / 12); for (let t = 0; t < 300; t += 1 / 12) slow.frame(); const lost = slow.said.find(q => /again/.test(q[1])); ok(`${proc.meta.name}: five minutes with nothing pressed, and no run is lost`, !lost, lost && lost[1]);
    ok(`${proc.meta.name}: every page of the stores with every profile`, !bad.size, [...bad].slice(0, 2).join(' | ') || n + ' looks');
  }
}
function byHints(ac, proc, at, id, to, skips) {
  const me = student(ac, proc, 1 / 12), { S, K, sim } = me, V = views(ac, sim); let done = false, wait = .6, presses = 0, mute = 0; K.check(0);
  for (let t = 0; t < 600 && !K.sync().every(Boolean); t += 1 / 12) {
    if (!done && K.curStep >= at) { done = true; for (const k of id.split(' ')) { const [c, v] = k.split('='); sim.set(c, v || to); if (v) for (let i = 0; i < 6; i++) me.frame(); } for (let i = 0; i < 12; i++) me.frame(); for (let n = skips; n-- && !K.sync().every(Boolean);) { K.sync()[K.curStep] = K.skipped()[K.curStep] = true; K.out = {}; K.kept = {}; K.check(0); } }
    /* a talk on the radio: what there is to say now is the row of the menu that is only there while it is its turn */
    const talk = wait <= 0 && !K.already && /^comms:(.+)/.exec(K.target() || ''), row = talk && !K.idle() && Object.values(ac.menus[talk[1]]).flat().find(q => q && q.act && q.when && q.when(S)); if (row) { ac.radio(sim, row.act); wait = .6; if (++presses > 90) break; }
    const c = wait <= 0 && !K.already && ac.controls.find(x => x.id === K.target() && x.states);
    if (c) { K._want = null; if (!K.idle()) { K._want = null; const r = obey(ac, K, V, {}, me.frame); if (r.says && ++presses > 90) break; mute = r.says || c.states.length < 3 ? 0 : mute + 1; if (mute > 6) return `${id} ${to} at #${at + 1}${skips ? ' and Skip' : ''}: at #${K.curStep + 1} no word for ${c.id}`; } } if (wait <= 0) wait = .6;
    wait -= 1 / 12; me.frame();
  }
  return K.sync().every(Boolean) ? '' : `${id} ${to} at #${at + 1}${skips ? ' and Skip' : ''}: at #${K.curStep + 1} for good, ${K.target()}`;
}
/* The nose pushed down for some seconds from the beginning of a step on, then hands off and only the hints: until the next thing goes nobody waits longer than so many seconds with nothing to press, and there is a word for it all that time */
const PUSHES = { mig21: [['fab250', [15, 16, 17], [3, 4, 6], 20]] };
function pushed(ac, ok) {
  for (const [id, steps, secs, most] of (PUSHES[ac.id] || []).filter(d => !onlyProc || d[0] === onlyProc)) {
    const proc = ac.procedures.find(p => p.meta.id === id), all = [], bad = [];
    for (const at of steps) for (const long of secs) {
      const me = student(ac, proc, 1 / 12), { S, K, sim } = me, V = views(ac, sim); let left = long, press = .6, still = 0, worst = 0, mute = 0; K.check(0);
      for (let t = 0; t < 400 && !S.strike.falling.length && !S.strike.last; t += 1 / 12) {
        const push = K.curStep >= at - 1 && left > 0 && S.fight.chase; S.fight.stick.y = push ? -1 : 0; if (push) left -= 1 / 12;
        const c = !K.already && !K.idle() && ac.controls.find(x => x.id === K.target() && x.states), says = K.waiting(K.current()); if (press <= 0 && !push) { press = .6; if (c) { K._want = null; obey(ac, K, V, {}, me.frame); } } press -= 1 / 12; me.frame();
        if (left <= 0) { still = K.idle() ? still + 1 / 12 : 0; worst = Math.max(worst, still); if (K.idle() && !says) mute += 1 / 12; }
      }
      all.push(worst); if (left > 0 || worst > most || mute > 1 || !(S.strike.falling.length || S.strike.last)) bad.push(`#${at}, ${long} s: ${worst.toFixed(0)} s with nothing to press, ${mute.toFixed(0)} s of it without a word`);
    }
    ok(`${proc.meta.name}: the nose pushed down, and let go: another try before long`, !bad.length, bad.length ? bad.slice(0, 3).join(' | ') : `${all.length} ways, ${Math.max(...all).toFixed(0)} s at most`);
  }
}
function knocked(ac, ok) {
  for (const [id, list] of Object.entries(KNOCKS[ac.id] || {})) if (!onlyProc || id === onlyProc) {
    const proc = ac.procedures.find(p => p.meta.id === id), bad = []; let n = 0;
    for (let i = 0; i < proc.steps.length; i++) for (const [k, to] of list) for (const skips of [0, 1]) { n++; const no = byHints(ac, proc, i, k, to, skips); if (no) bad.push(no); }
    ok(`${proc.meta.name}: a switch knocked out, and Skip: the hints lead to the end`, !bad.length, bad.length ? bad.slice(0, 3).join(' | ') : `${n} ways`);
  }
}
/* ---------------- at the ground ----------------
   On copies of the jet in its first dive: one squeeze from too far, one with the stick held over, one as late as half a mile, and none at all with the nose held up */
const CLOSE = { 'gau8-uphill': .74, 'mig21/gun-ag': .6, upk23: .6 };                                         // miles from which the stick held over is tried, if not 1: with a sight for 4,000 ft what is fired from further out falls short first of all. The MiG-21's pipper only gets up to him at three quarters of a mile
const EARLY = { 'mig21/gun-ag': .65, upk23: .65 };                                  // and from how far the squeeze is too early, if not 1.7: its gun is for 600 m
const LATE = { 'mig21/gun-ag': .32, upk23: .32, 'f14b/gun-ag': .65 };                // and from where the late one has to hit, if not half a mile. The Tomcat is pulled out at that speed from over half a mile
function atTheGround(ac, me, S, early, aimed, proc) {
  const T0 = S.strike, own = m => m[ac.id + '/' + proc.meta.id] || m[proc.meta.id], near = own(CLOSE) || 1, soon = own(EARLY) || 1.7;
  /* he is shot at from further out than that: the same dive as it would have gone on, with nobody at the trigger */
  if (T0.at && S.fight.chase && !S.fight.gun.on && !T0.rounds.length && !early.side && Math.round(S.t * 60) % 15 === 0) early.before = structuredClone(S);
  if (S.fight.gun.on && early.before && !early.side) {
    const s = { ...me.sim, S: early.before, listeners: [] }, q = s.S; early.before = null;
    for (let t = 0; t < 40 && q.fight.chase && G.range(q, q.strike.at).nm >= near; t += 1 / 60) me.sim.tick.call(s, 1 / 60);
    if (q.fight.chase) atTheGround(ac, me, q, early, [], proc);
  }
  const T = S.strike, F = S.fight, D = ac.marks && ac.marks(S).dots, o = G.find(S, T.at), c = ac.controls.find(x => x.id === F.trigger);
  if (!D || !o || !c) return;
  const g = G.onGlass(S, [o.n, o.e, G.groundAt(S, o.n, o.e)]), nm = G.range(S, o).nm;
  if (F.gun.on && F.gun.t < .02 && g) aimed.push(Math.hypot(g.x - D.x, g.y - D.y));
  const squeeze = over => { const s = { ...me.sim, S: structuredClone(S), listeners: [] }, q = s.S, n = q.strike.last ? q.strike.last.n : 0, on = d => { for (let t = 0; t < d; t += 1 / 60) { if (over) { q.fight.stick.x = t < .8 && !q.fight.gun.on ? 1 : 0; q.fight.stick.idle = 0; } me.sim.tick.call(s, 1 / 60); } };
    if (over) on(.8); s.set(F.trigger, c.states.at(-1)); for (let t = 0; t < 8 && (q.strike.last ? q.strike.last.n : 0) === n; t += .1) on(.1);
    return { hit: G.find(q, o.id).gone !== null, why: q.strike.last ? q.strike.last.why : '' }; };
  if (!F.chase || F.gun.on || T.rounds.length || o.gone !== null) return;
  if (!early.far && nm > soon && D.far > soon && Math.hypot(g.x - D.x, g.y - D.y) < .3) early.far = squeeze(false);
  if (!early.side && nm < near) early.side = squeeze(true);
  /* what is said and done in the next `secs` seconds of the world down there, which may be slowed, and the longest leap over the ground in one frame, ft */
  const goes = (secs, each) => { const said = [], s = { ...me.sim, S: structuredClone(S), listeners: [m => said.push(m)] }, q = s.S, t0 = q.strike.now; let leap = 0; for (let t = 0; t < 4 * secs && (t < secs || q.strike.now - t0 < secs); t += 1 / 60) { each(q, s); const { n, e } = q.strike.me; me.sim.tick.call(s, 1 / 60); leap = Math.max(leap, Math.hypot(q.strike.me.n - n, q.strike.me.e - e)); } return { said, leap, dead: G.find(q, o.id).gone !== null }; };
  let shot = false; if (!early.late && nm < 1) early.late = goes(14, (q, s) => { if (!shot && G.range(q, o.id).nm < (own(LATE) || .5)) { shot = true; s.set(F.trigger, c.states.at(-1)); } });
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
    /* the hit looked at on the page of the pod: he must not be behind the tail then, from the release until three seconds after it */
    const onPod = proc.steps.some(s => /own\.gone\(/.test(String(s.done)) && (s.look || []).includes('deskR')), dark = [];
    const r = me.run({ watch(S, i) {
      const F = S.fight;
      if (onPod && S.tgp && S.tgp.on && (S.strike.falling.some(q => q.over === null) || S.strike.things.some(o => o.gone !== null && o.gone < 3)) && podLook(S, S.tgp).hidden) dark.push(S.t);
      for (const f of F.foes) for (const k of ['brg', 'rng', 'alt', 'hdg']) if (!Number.isFinite(f[k])) odd.add(`#${i + 1} ${k} is ${f[k]}`);
      if (F.shots.length && F.shots.at(-1).t < .1 && shots.at(-1) !== F.shots.at(-1).n + '') {
        const s = F.shots.at(-1), n = s.kind + S.t.toFixed(0);
        if (shots.at(-1) !== n) { shots.push(n); const f = F.foes[s.foe]; if (f && !s.at_me) { const g = K.glass(S, f); seenAtShot = Math.hypot(g.x, g.y); } }
      }
      if (S.strike) atTheGround(ac, me, S, early, aimed, proc);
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
    if (onPod) ok(`${name}: the pod sees him hit`, !dark.length, dark.length ? `masked from ${dark[0].toFixed(1)} to ${dark.at(-1).toFixed(1)} s` : '');
    ok(`${name}: every place is a number`, !odd.size, [...odd].slice(0, 3).join(', '));
    if (kind === 'air') {
      ok(`${name}: something is fired`, shots.length > 0 || gunAt !== null, shots.length ? shots.length + ' off the rail' : gunAt !== null ? 'the gun' : '');
      ok(`${name}: and somebody goes down for it`, gone.length > 0, gone.length + ' of ' + me.S.fight.foes.length);
      if (seenAtShot !== null) ok(`${name}: he is in front of the glass when it goes`, seenAtShot < 60, seenAtShot.toFixed(1) + '\u00b0 off the nose');
    }
    if (me.S.strike) {
      const L = me.S.strike.things.filter(o => me.S.fight.foes.some(f => f.id === o.id));
      if (kind === 'decoy') ok(`${name}: the sites fire at the decoy, and every one of them stands`, me.S.strike.drawn > 0 && L.length > 0 && L.every(o => o.gone === null && !o.hurt));
      else if (kind === 'friend') ok(`${name}: he is a friend: nothing is let go, and he stands at the end`, L.length > 0 && L.every(o => o.gone === null && !o.hurt) && !me.S.strike.last && !me.S.strike.count);
      else ok(`${name}: every target is destroyed`, L.length > 0 && L.every(o => o.gone !== null), L.map(o => `${G.nameOf(o)} ${o.gone === null ? 'stands' : 'burns'}`).join(', '));
      ok(`${name}: its things and the ones to be shot at are the same`, me.S.fight.foes.every(f => { const r = G.range(me.S, f.id); return f.ground && Math.abs(f.slant - r.nm) < .02 && (f.gone === null) === (G.find(me.S, f.id).gone === null); }), me.S.fight.foes.map(f => f.id + ' ' + (f.slant - G.range(me.S, f.id).nm).toFixed(3)).join(', '));
      ok(`${name}: the run can be flown as it is planned`, !(me.S.strike.run && me.S.strike.run.cannot), me.S.strike.run ? me.S.strike.run.cannot : '');
      wasted(ac, proc, ok, name);
      if (aimed.length) ok(`${name}: the gun's mark is on it when it fires`, Math.max(...aimed) < .2, aimed.map(d => d.toFixed(2) + '\u00b0').join(', '));
      if (gunAt !== null) {
        ok(`${name}: the nose can be flown by hand (S.fight.chase)`, chased);
        ok(`${name}: the trigger too early does not hit, and it says so`, early.far && !early.far.hit && /too far/.test(early.far.why), early.far ? early.far.why : 'never seen');
        ok(`${name}: nor held off to the side`, early.side && !early.side.hit && /to the (right|left)/.test(early.side.why), early.side ? early.side.why : 'never seen');
        ok(`${name}: from ${LATE['mig21/' + proc.meta.id] || LATE[proc.meta.id] ? '600 m' : LATE[ac.id + '/' + proc.meta.id] ? 'a little further' : 'half a mile'} he burns, and nobody is sent back for it`, early.late && early.late.dead && early.late.leap < 200 && !early.late.said.some(w => /again/.test(w)), early.late ? early.late.said.join(' ') : 'never seen');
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
  detours(ac, ok); pushed(ac, ok); knocked(ac, ok); tangled(ac, ok); paged(ac, ok);
  if (glassed) { ok('its HUD says where it draws its marks (marks in the systems file)', typeof ac.marks === 'function');
    const out = ac.gauges.filter(g => g.name === 'OUTSIDE'); ok('and there is a window to see him through', out.length > 0, out.map(g => g.view).join(', ')); }
}
console.log(T.bad ? `\n${T.bad} PROBLEM(S)\n` : '\nThe fight is as it should be\n');
process.exit(T.bad ? 1 : 0);
