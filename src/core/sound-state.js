/* ============================================================
   CORE · SOUND STATE
   What there is to hear in the jet right now, read off its state for
   core/engine-sound.js, which says what each figure means. It only reads: the
   jet does the same whether anybody listens or not.

   Most of it is found where every jet keeps it. What a jet keeps somewhere of its
   own, or has a lever for and no figure, it tells with a `hear(S)` in its systems
   file, which gives any of these.
   ============================================================ */

export const onWheels = S => S.air.alt <= S.air.ground + 5;

export function soundState(ac, S) {
  const { cranking = {}, burning = {}, ...own } = ac.hear ? ac.hear(S) : {}, a = S.air, ground = onWheels(S);
  const keys = S.eng.E ? ['E'] : ['L', 'R'];
  const eng = {};
  for (const k of keys) {
    const { n2, lit, ab } = S.eng[k];
    eng[k] = { n2, lit, ab: !!(ab || burning[k]) && n2 > 90, cranking: !!cranking[k] };                       // the burner lights once the engine is up there
  }
  return {
    run: S, clock: S.rate, power: !!S.power, avionics: S.power ? 1 : 0,
    air: S.power && keys.some(k => S.eng[k].n2 > 50) ? 1 : 0,
    canopy: 0, gear: S.gear ?? 1, flaps: +S.flaps || 0,
    ias: a.ias, onGround: ground, speed: ground ? a.ias : 0,
    ...own, eng,
  };
}
