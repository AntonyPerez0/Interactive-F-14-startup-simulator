/* ============================================================
   F-15E · INSTRUMENTS · THE HUD
   The glass itself, and under the glareshield the tops of the lamps that show in this photo:
   EMIS LMT and MASTER CAUTION at the left, the red warning lights at the right.

   The photo was taken in flight with the symbols alight. tools/photos/f15e/hud-clean.jpg is the
   sky behind them: each stroke lifted off and the cloud carried on across it.

   Unlit, the lamps are the photo's own. Lit, the red ones are those of another picture of the
   same panel (tools/photos/f15e/hud-warn.jpg, laid over this one by its lettering and screws);
   the two at the left are lit in no picture, so their words are drawn where the dark ones are.
   ============================================================ */
import { art } from './hud.art.js';
import { hud, masterCau, warnLts } from './glass.js';

const VIEW = 'hud';
/* the record from glass.js with lamps cut out of a photo: `items` is lamp, then the cut-outs it is made of */
const lamps = (g, items, box) => ({ ...g, ...box, art,
  data: S => ({ on: items.map(([k]) => S.caution[k] ? 1 : 0).join('') }),
  draw(c, d, A) { items.forEach(([, ...cuts], i) => { if (d.on[i] === '1') cuts.forEach(n => A.put(n)); }); } });

/* The symbols of the photo are thinner than light on paper: what is behind them comes through, there
   by a good third, here by a seventh, so that they can still be read when the picture is small.
   So the clean glass is laid over them once more, that much of it, but not with the knob half way. It is the photo itself, and changes nothing else. */
const THROUGH = .15;
const glass = hud({ id: 'hudG', view: VIEW, name: 'HUD', art, face: 'hud' });
const veiled = { ...glass, draw(c, d, A) {
  glass.draw(c, d, A);
  if (!d.on || d.dim) return;                     // turned down they are thin enough already
  c.save(); c.globalAlpha = THROUGH; A.face('hud'); c.restore();
} };

export const gauges = [
  veiled,
  lamps(masterCau({ id: 'masterCau_hud', view: VIEW, deco: true }),
    [['emisLmt', 'emisGlow', 'emis'], ['masterCaution', 'masterGlow', 'master']], { x: 308, y: 1060, w: 196, h: 20 }),
  /* OBST is there too, but nothing ever lights it. AI and SAM are all but hidden by the HUD's foot */
  lamps(warnLts({ id: 'warnLts_hud', view: VIEW, deco: true }),
    [['aiLt', 'ai'], ['samLt', 'sam'], ['lowAlt', 'lowAlt'], ['tfFail', 'tfFail'], ['canUnlkd', 'canUnlkd']], { x: 1264, y: 1032, w: 232, h: 48 }),
];
