/* ============================================================
   F-16C VIPER · MARKED BY EYE
   In DTOS and VIS the box on the HUD sits on the flight path marker until something is marked: the cursor takes it off there and lays it on the ground, or the helmet's cross does that for
   what stands outside the glass, and TMS UP marks the place. From Chuck's F-16C guide, pages 355-358, 361 and 373. What is marked is S.strike.mark, for the computer, the pod and the HUD alike.

   S.g    td        where the box has been laid on the ground, { n, e, u }; null: it sits on the marker, or on what is marked
          thumb     the cursor is being pushed: the box goes to the target by itself, one press is enough. slide: where it is on the glass on its way, degrees of the gun cross
          hs        the box rides on the helmet's cross, after a long TMS UP
          brief     seconds since a short TMS UP that did nothing: the hat goes through it on its way to a long one, so it is only spoken of when none came
   S.look           where the head looks, the same as in the air: the trainer turns it
   ============================================================ */
import { find, groundAt, onGlass, RAD, under } from '../kit/ground.js';
import { delivery, groundMode, marksByEye, WORKS } from './strike.js';
import { RUNS } from './plans.js';
import { fpm, inGlass } from './runs.js';

const no = (sim, why) => { sim.emit(why, 'warn'); return false; }, hyp = Math.hypot;
const IDLE = 'Nothing happens: the stick is on the HUD. DMS DOWN gives it to a display.';
const spot = (S, x, y) => { const g = under(S, x, y); return g && { n: g.n, e: g.e, u: g.u }; };
const goal = S => { const o = find(S, S.strike.at); return { n: o.n, e: o.e, u: groundAt(S, o.n, o.e) }; };
/* The helmet finds only about the right place: the cross lies so many feet from his middle, along a ship */
const ASIDE = 230;
const eyed = S => { const o = find(S, S.strike.at), n = o.n - ASIDE * Math.cos(o.hdg * RAD), e = o.e - ASIDE * Math.sin(o.hdg * RAD); return { n, e, u: groundAt(S, n, e) }; };
/* laid on the HUD for a Maverick, the box comes down only close by him: who he is, is seen in the picture of the missile */
const layAt = S => { const b = RUNS[S.air.scene].beside, g = goal(S); if (!b) return g; const n = g.n + b[0], e = g.e + b[1]; return { n, e, u: groundAt(S, n, e) }; };
const off = (a, b) => hyp(a.n - b.n, a.e - b.e);
/* where the box is before anything is marked: on the ground, or null while it sits on a marker that points at the sky */
export const boxAt = S => { const f = fpm(S); return S.g.slide ? spot(S, S.g.slide.x, S.g.slide.y) : S.g.td || spot(S, f.x, f.y); };
export const boxOn = S => S.g.slide || (S.g.td ? onGlass(S, S.g.td) : fpm(S));
/* the helmet shows in DTOS with the stick on the HUD, and while he is off the glass but not behind your shoulder */
const helm = S => { const g = onGlass(S, goal(S)); return groundMode(S) && RUNS[S.air.scene].helmet && delivery(S) === 'DTOS' && S.g.soi === 'hud' && S.power && S.sw.hmcsInt !== 'off' && g && !inGlass(g) && g.x > 9 && g.x < 30 ? g : null; };
const crossed = S => { const g = onGlass(S, eyed(S)); return !!g && !!S.look && hyp(S.look.x - g.x, S.look.y - g.y) < .12; };

export function markFrame(sim, dt, real) {
  const S = sim.S, G = S.g, w = real === 0 ? 0 : dt; if (!marksByEye(S)) { G.td = G.slide = null; G.thumb = G.hs = false; }
  const g = helm(S);
  if (!g) { S.look = null; G.hs = false; }
  else {
    const p = onGlass(S, eyed(S)), to = G.hs ? p : S.strike.mark ? { x: g.x + 1.5, y: g.y + 1.6 } : { x: g.x - 3.6, y: g.y + 1.6 };
    if (!S.look) S.look = { x: g.x - 6, y: g.y + 5 };
    const l = hyp(to.x - S.look.x, to.y - S.look.y), q = G.hs ? 1.6 : 4, k = l > q * w ? q * w / l : 1; S.look = { x: S.look.x + (to.x - S.look.x) * k, y: S.look.y + (to.y - S.look.y) * k };
  }
  if (G.brief > 0 && (G.brief += w) > .5) { G.brief = 0; no(sim, 'A short press does nothing here yet: hold TMS UP for more than half a second, and the box comes on to the cross of the helmet.'); }
  if (!G.thumb) return;
  const him = layAt(S), to = onGlass(S, him); if (!to) { G.thumb = false; G.slide = null; return; }
  const from = G.slide || (S.strike.mark ? onGlass(S, S.strike.mark) : boxOn(S)) || to, l = hyp(to.x - from.x, to.y - from.y), k = 5 * w;
  if (l <= Math.max(k, .02)) { G.thumb = false; G.slide = null; if (S.strike.mark) S.strike.mark = him; else G.td = him; return; }
  const at = { x: from.x + (to.x - from.x) * k / l, y: from.y + (to.y - from.y) * k / l };
  if (S.strike.mark) S.strike.mark = spot(S, at.x, at.y) || S.strike.mark; else G.slide = at;
}

Object.assign(WORKS.hud, {
  tms(sim, to) {
    const S = sim.S, G = S.g; if (!marksByEye(S)) return no(sim, IDLE);
    if (to === 'down') { if (!S.strike.mark && !G.td && !G.hs && !G.thumb) return no(sim, 'Nothing is marked, and the box sits on the flight path marker already.'); S.strike.mark = null; G.td = G.slide = null; G.hs = G.thumb = false; return; }
    if (to === 'upl') {
      G.brief = 0; if (delivery(S) !== 'DTOS') return;
      if (S.sw.hmcsInt === 'off') return no(sim, 'The helmet is dark: HMCS SYMBOLOGY INT, on the left panel.');
      if (!S.look) return no(sim, 'He is on the glass of the HUD, and there the helmet shows nothing. Lay the box on him with the cursor.');
      S.strike.mark = null; G.td = G.slide = null; G.thumb = false; G.hs = true; return;
    }
    if (to !== 'up') return no(sim, 'TMS to the side does nothing on the HUD.');
    if (G.hs) { const p = spot(S, S.look.x, S.look.y); if (!p) return no(sim, 'There is only sky under the cross.'); S.strike.mark = p; G.hs = false; return; }
    if (S.strike.mark) return;
    if (S.look && !G.td && !G.thumb) { G.brief = .01; return; }
    const p = boxAt(S); if (!p) return no(sim, 'The box sits on the flight path marker, and that points at the sky. The cursor takes it off there first.');
    S.strike.mark = p; G.td = G.slide = null; G.thumb = false;
  },
  slew(sim) { const S = sim.S; if (!marksByEye(S)) return no(sim, IDLE); if (S.g.hs) return no(sim, 'The box rides on the cross of the helmet. TMS UP lays it down, and then the cursor moves it.'); S.g.thumb = true; },
  press() {},
});

/* ---------------- what the steps ask ---------------- '' when it is right, else the control that puts it right */
const NEAR = 450, laid = S => S.g.td && off(S.g.td, goal(S)) < NEAR;
export const marked = S => !!S.strike.mark && off(S.strike.mark, goal(S)) < NEAR;
export const riding = S => S.g.hs && S.sw.hmcsInt !== 'off' || marked(S);      // with the helmet dark nothing rides there
export const boxed = S => !!laid(S) || marked(S);
export const MARKNEED = {
  hmcs: S => S.sw.hmcsInt === 'off' ? 'hmcsInt' : '',
  hud: S => S.g.soi === 'hud' ? '' : 'dms',
  mark(S) { if (marked(S)) return ''; if (S.strike.mark) return 'tms'; if (S.g.hs) return crossed(S) ? 'tms' : ''; if (S.look) return 'tms'; if (laid(S)) return 'tms'; const g = onGlass(S, goal(S)); return S.g.thumb || !g || !inGlass(g) ? '' : 'cursor'; },
  mid: S => S.g.thumb || S.strike.mark && off(S.strike.mark, goal(S)) < 60 ? '' : 'cursor',
};
export const markWay = S => marked(S) ? '' : S.strike.mark ? 'DOWN' : S.look && !S.g.hs ? 'UP long' : 'UP';
/* what has to come before the mark can be made, or while the hand is still at it */
export function marking(S) {
  if (!marksByEye(S)) return ''; const D = delivery(S) === 'DTOS' && RUNS[S.air.scene].helmet;
  if (S.g.soi !== 'hud' || D && S.sw.hmcsInt === 'off') return '';                  // a switch first
  if (S.g.thumb) return 'The box is on its way to him.'; if (marked(S)) return ''; if (S.g.hs) return crossed(S) ? '' : 'You turn your head to him.';
  if (S.look || S.strike.mark || laid(S)) return ''; const g = onGlass(S, goal(S)); return g && inGlass(g) ? '' : D ? 'He is too far round for the helmet.' : 'He is not on the glass yet.';
}
