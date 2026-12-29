/* ============================================================
   JF-17 THUNDER · WHAT HAS POWER
   Where the jet is, what its engine turns, and which of its boxes are alive for it. systems.js and combat.js both
   ask here, and neither asks the other for it: small functions of the state, and nothing that changes it.
   ============================================================ */
import { clamp } from '../../core/sim.js';

export const E = S => S.eng.E, on = (S, id) => S.sw[id] === 'on';
export const toward = (v, to, by) => v + clamp(to - v, -by, by);
export const along = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[P.length - 1][1]; };
export const r1 = v => Math.round(v * 10) / 10 || 0, two = n => String(Math.max(0, Math.floor(n))).padStart(2, '0'), three = n => String(Math.round(n)).padStart(3, '0');
export const on360 = v => ((v % 360) + 360) % 360;
export const off180 = v => ((v + 540) % 360 + 360) % 360 - 180;
export const WAY = 180 / Math.PI;
export const IDLE = 70.5, DRY = 99.2;                                         // % N2 (pages 88 and 120)
export const LIGHT = 10, LINE = 60, LETS_GO = 50;                                    // %: fuel and sparks, pump and generators, and where the starter leaves (that one from papers on the RD-33)
export const TANKS = { t1: 1091, t2: 1896, t3: 1069, wings: 1070 };           // lb (page 125)
export const INSIDE = 5126;

/* ---------------- height, speed, attitude ---------------- */
export const height = S => Math.max(0, S.air.alt - S.air.ground);
export const airborne = S => height(S) > 1;
export const onWheels = S => !airborne(S), standing = S => onWheels(S) && S.air.ias < 3;
export const leans = S => `${Math.abs(S.air.pitch).toFixed(0)}\u00b0 nose ${S.air.pitch < 0 ? 'down' : 'up'}, ` + (Math.abs(S.air.bank) < 1 ? 'wings level' : `${Math.abs(S.air.bank).toFixed(0)}\u00b0 ${S.air.bank < 0 ? 'left' : 'right'} bank`);
export const alpha = S => S.air.ias > 40 ? S.air.aoa : .9;                    // the vane hangs a little open while there is no wind
/* the BARO knob: what it is set to, and the height that makes of it. 29.92 is right today */
export const QNH = { low: '29.82', set: '29.92', high: '30.02' };
export const baro = S => S.air.alt + { low: -100, set: 0, high: 100 }[S.sw.baroKnob];
export const feet = n => Math.round(n).toLocaleString('en-US');

/* ---------------- the engine ---------------- */
export const n2 = S => E(S).n2, t4 = S => E(S).egt;                           // %, and Celsius
export const lineUp = S => E(S).lit && n2(S) >= LINE;                          // the pump turns, and so do the generators
export const acOn = S => lineUp(S) && on(S, 'acGenSw'), dcOn = S => lineUp(S) && on(S, 'dcGenSw');
export const ecsOn = S => n2(S) >= LINE && E(S).lit && S.sw.ecsKnob === 'norm';
/* tank 1, the wings and tank 3 empty first, the feed tank stays full to the last */
export const fuelPicture = S => { const rest = Math.max(0, S.fuel - TANKS.t2), full = INSIDE - TANKS.t2; return { total: Math.round(S.fuel), feed: Math.round(Math.min(S.fuel, TANKS.t2)), t: r1(clamp(S.fuel / INSIDE, 0, 1) * 100), f: r1(clamp(S.fuel / TANKS.t2, 0, 1) * 100), t1: r1(clamp(rest / full * 1.15, 0, 1) * 100), t3: r1(clamp(rest / full * 1.6, 0, 1) * 100) }; };
export const thin = S => Math.exp(-S.air.alt / 26000);

/* ---------------- what has power ----------------
   The two mission computers feed the displays, the HUD and the keypad, from the battery as well. The radar waits for the generator */
export const wmmc = S => S.power && on(S, 'aapWmmc1') && on(S, 'aapWmmc2');
export const hudOn = S => wmmc(S) && S.sw.hudBrt !== 'off';
export const ufcpOn = S => wmmc(S) && S.sw.ufcpBrt !== 'min';
export const radarOn = S => wmmc(S) && on(S, 'aapCmbt') && acOn(S);
export const smsOn = S => wmmc(S) && on(S, 'aapCmbt');                        // the weapon interface, SAIU, comes with CMBT
export const insOn = S => S.power && on(S, 'aapIns');
export const pump = S => S.power && on(S, 'emgHyd') && n2(S) < LINE;           // the emergency pump runs by itself when the engine does not
export const blink = S => Math.floor(S.rt * 3) % 2 === 0;                     // by your clock, however fast the jet's runs

/* ---------------- attitude ---------------- SHARS is the spare, the INS the real one */
export const aligned = S => S.tm.align.ok;
export const navOk = S => insOn(S) && aligned(S) && S.sw.insKnob === 'nav' && on(S, 'aapNav');
export const attOk = S => navOk(S) || S.power && on(S, 'shars') && S.tm.shars.ok;
export const source = S => navOk(S) ? 'NORM' : 'BACKUP';
export const heading = S => attOk(S) ? r1(on360(S.air.hdg)) : 0;

/* what is still in the way of a picture: the switch to see to next, or nothing */
export const dead = S => !on(S, 'battSw') && !S.gen;                                 // asks the switch, not the wire: it is right the moment it is up again
export const picturesNeed = S => dead(S) ? 'battSw' : !on(S, 'aapWmmc1') ? 'aapWmmc1' : !on(S, 'aapWmmc2') ? 'aapWmmc2' : '';
