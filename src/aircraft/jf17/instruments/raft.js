/* ============================================================
   JF-17 · EXTERIOR LIGHTS
   Nothing on these panels has a needle. At the top edge of the photo two knobs of the
   panels in front of them look in, the ECS knob and COM2. They are worked in the picture of
   the avionics and stand here as they do there; the photo has them at NORM and in the middle.
   ============================================================ */
import { art } from './raft.art.js';

/* The pieces lie on a sheet of their own, each with a point marked in it: `to` is where on the photo that point goes. */
const seen = (id, name, home, pre, to, [x, y, w, h]) => ({
  id: id + '_raft', view: 'raft', kind: 'inst', name, deco: true, art, x, y, w, h,
  data: S => ({ at: S.sw[id] }),
  draw(c, d, A) {
    const s = d.at !== home && art.sprites[pre + d.at];
    if (s) A.put(pre + d.at, { dx: to[0] - s[6], dy: to[1] - s[7] });
  },
  read: S => S.sw[id] });

export const gauges = [
  seen('ecsKnob', 'ECS KNOB', 'norm', 'ecs_', [900, 30], [846, 0, 136, 72]),
  seen('volCom2', 'COM2 VOLUME', 'mid', 'vol_', [652, 8], [628, 0, 50, 24]),
];
