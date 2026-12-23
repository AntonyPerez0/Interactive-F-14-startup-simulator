/* ============================================================
   F-4E · THE LEFT WALL
   Nothing here is read by a checklist. The flap lever is mounted on the striped emergency
   handle and goes along when that is pulled, which one switch cut-out cannot do for another:
   while the handle is out this draws the two together, over their cut-outs. The photo was
   taken in the air with the green dispenser light on and a frequency on the VOR panel.
   ============================================================ */
import { art } from './lwall.art.js';
import { cni } from '../systems.js';

const VIEW = 'lwall', RAD = Math.PI / 180;
const deco = o => ({ view: VIEW, kind: 'inst', deco: true, art, ...o });

/* ---------------- the flap lever on the emergency handle ----------------
   Both angles are from the photo, anticlockwise: the handle about its bolt, the lever about its collar. */
const BOLT = [1248, 547], PULLED = 25, LEVER = { norm: 0, out: 19, outdown: 38 };
/* the two white wires at rest and with the handle pulled, from the end that stays */
const WIRES = [
  [[1220, 517.8], [1206, 509], [1194, 497], [1189, 486], [1206, 508.5], [1188, 503], [1167, 508.5]],
  [[1224, 509], [1212, 502], [1199, 489], [1194, 480], [1210, 501], [1190, 495], [1169, 503]],
];
const flapBox = deco({
  id: 'flapbox_lwall', name: 'FLAP LEVER ON THE EMERGENCY HANDLE', x: 1020, y: 392, w: 262, h: 304,
  data: S => ({ a: S.sw.emerFlap === 'pulled' ? PULLED : 0, l: LEVER[S.sw.flapLever] ?? 0 }), smooth: { a: 14, l: 16 },
  draw(c, d, A) {
    if (d.a < .05) return;                                 // the cut-outs do it
    const k = d.a / PULLED, turned = (dx, dy, fn) => { c.save(); c.translate(BOLT[0] + dx * k, BOLT[1] + dy * k); c.rotate(-d.a * RAD); c.translate(-BOLT[0], -BOLT[1]); fn(); c.restore(); };
    A.face('wall');
    turned(5, 10, () => A.put('blockShade'));
    turned(4 + d.l * .15, 4 + d.l * .5, () => A.put('knobShade'));
    for (const [p, ...q] of WIRES) {
      const at = i => [q[i][0] + (q[i + 3][0] - q[i][0]) * k, q[i][1] + (q[i + 3][1] - q[i][1]) * k];
      for (const [w, ink] of [[6, 'rgba(120,116,110,.5)'], [5, 'rgb(196,192,185)'], [3.6, 'rgb(226,223,217)'], [2.2, 'rgb(240,237,232)']]) {
        c.lineWidth = w; c.strokeStyle = ink;
        c.beginPath(); c.moveTo(...p); c.bezierCurveTo(...at(0), ...at(1), ...at(2)); c.stroke();
      }
    }
    turned(0, 0, () => { A.put('knob', { rot: -d.l }); A.put('block'); });
    A.put('plate');
  },
  read: S => S.sw.emerFlap === 'pulled' ? 'pulled' : 'forward',
});

/* ---------------- the AN/ALE-40 lights ---------------- */
const ale = deco({
  id: 'ale_lwall', name: 'DISPENSER LIGHTS', x: 796, y: 734, w: 42, h: 62,
  data: S => ({ on: S.caution.aleOn ? 1 : 0, flares: S.caution.flaresLt ? 1 : 0 }),
  draw(c, d, A) {
    if (!d.on) A.face('green');
    if (d.flares) A.put('red', { dx: 810 - 1044.5, dy: 780 - 783, sx: .57, sy: .53 });
  },
  read: S => [S.caution.aleOn && 'on', S.caution.flaresLt && 'flares'].filter(Boolean).join(', ') || 'out',
});

/* ---------------- the VOR frequency ---------------- */
const vor = deco({
  id: 'vor_lwall', name: 'VOR/ILS FREQUENCY', x: 1100, y: 996, w: 46, h: 84,
  data: S => ({ on: cni(S) && S.sw.navVol === 'on' ? 1 : 0 }),
  draw(c, d, A) { if (!d.on) A.face('vor'); },
  read: S => cni(S) && S.sw.navVol === 'on' ? '108.00' : 'dark',
});

export const gauges = [flapBox, ale, vor];
