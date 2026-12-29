/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · LOOKING OUT
   What is outside, the head-up display over it, and the panel under them: the three displays, the UFCP and what lamps there are.
   The photo is two of Chuck's pictures joined (tools/instruments/jf17/hud-photo.py), with everything that is drawn here taken off, so
   nothing is wiped any more: the pages, the lamps and the HUD are glass.js's, laid where they stand in this photo.

   CAM is the gun cross, 25.6 pixels to a degree: the lines for five and ten degrees down lie 126 pixels apart in the guide's picture, those
   for the horizon and five 134, and the boxes stand as far from the cross as they do in the view `hud`, times .877.
   ============================================================ */
import { art } from './fight.art.js';
import { HUDS, altTape, clock, hud, master, mfcd, speedTape, status, ufcp, ufcpDots } from './glass.js';
import { outside } from '../../kit/outside.js';

const view = 'fight', deco = true, RAD = Math.PI / 180, clean = true;
const r3 = v => Math.round(v * 1000) / 1000, r2 = v => Math.round(v * 100) / 100, off180 = v => ((v + 180) % 360 + 360) % 360 - 180;
const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const path = (c, P) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
export const CAM = { x: HUDS.fight.at[0], y: HUDS.fight.at[1], deg: 25.6 };

/* ---------------- the way out ---------------- two sheets of glass: the farther one ends at y 137, and under its edge it is a little darker */
const NEAR = ['to', 'lnd', 'shut'];                                           // the scenes round the airfield
const PANE = HUDS.fight.clip, LOWER = [[677, 137], ...PANE.slice(3, 16), [1048, 137]];
/* the gun has two barrels under the belly. The guide has no picture of a burst: how it looks is ours */
const out = outside({ id: 'outside_fight', view, cam: CAM, art, windows: 'win', sky: S => S.air.alt > 6000 || S.air.scene && !NEAR.includes(S.air.scene) ? 'land' : 'low',
  glass: [{ poly: PANE, fill: 'rgba(70,92,150,.12)' }, { poly: LOWER, fill: 'rgba(40,66,110,.12)' }], gun: { from: [0, -4], near: .02, pair: .08, smoke: .35, flashes: true, colour: [255, 206, 120] } });

/* ---------------- the three knobs ---------------- a white line on the face, up is the middle; HUD CONT's goes on up its side */
const AIM = { min: 270, off: 270, mid: 0, max: 90 };
const KNOBS = { hudCont: { x: 700.6, y: 775.4, side: [704.2, 723] }, hudBrt: { x: 784.6, y: 774.8, side: [787.4, 722] }, ufcpBrt: { x: 1032, y: 770.6, side: [1026.4, 718] } };
const knobs = { id: 'knobs_fight', view, kind: 'inst', deco, name: 'KNOBS', x: 676, y: 712, w: 384, h: 82, data: S => Object.fromEntries(Object.keys(KNOBS).map(k => [k, AIM[S.sw[k]] ?? 90])), smooth: { hudCont: 14, hudBrt: 14, ufcpBrt: 14 },
  draw(c, d) {
    for (const [id, k] of Object.entries(KNOBS)) {
      const a = d[id] * RAD, at = r => [k.x + Math.sin(a) * r * 21.5, k.y - Math.cos(a) * r * 14.5], up = Math.cos(a) > .8; c.lineCap = 'butt';
      const P = [at(-.08), at(.97)]; if (up) P.push([k.side[0] + Math.sin(a) * 26, k.side[1]]);
      for (const [ink, w] of [['rgba(16,20,28,.9)', 7.6], ['rgb(206,210,206)', 3.4]]) { c.strokeStyle = ink; c.lineWidth = w; line(c, ...P); }
    }
  }, read: () => '' };

/* ---------------- the magnetic compass ---------------- as in pit.js. The card is a drum of 51 pixels round 1689; the line stands 19 degrees right of its middle */
const compass = { id: 'compass_fight', view, kind: 'inst', deco, name: 'COMPASS', x: 1644, y: 582, w: 96, h: 64, data: S => { const m = off180(S.air.hdg - 6) * RAD; return { s: r3(Math.sin(m)), k: r3(Math.cos(m)) }; }, smooth: { s: 3, k: 3 },
  draw(c, d) {
    const h = Math.atan2(d.s, d.k) / RAD; c.save(); path(c, [[1650, 585], [1690, 590], [1737, 589], [1729, 638], [1690, 642], [1648, 635]]); c.clip(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 13px Arial, sans-serif';
    for (let v = 0; v < 360; v += 2) {
      const a = (19 + off180(h - v)) * RAD; if (Math.abs(a) > 1.2) continue; const k = Math.cos(a), x = 1689 + 51 * Math.sin(a), y = 594.5 + 3.6 * k, ten = v % 10 === 0;
      if (ten || v % 10 === 4 || v % 10 === 6) { c.strokeStyle = `rgba(190,194,188,${r2(.15 + .5 * k)})`; c.lineWidth = 1.3; line(c, [x, y], [x - .4, y + (v % 30 ? ten ? 7 : 4.5 : 9.5)]); }
      if (v % 30) continue; c.save(); c.translate(x - 1.4, y + 20.5); c.scale(Math.max(.35, k), 1); c.fillStyle = `rgba(206,208,202,${r2(.25 + .6 * k)})`; c.fillText(String(v / 10), 0, 0); c.restore();
    }
    c.restore(); c.lineCap = 'butt'; c.strokeStyle = 'rgba(226,226,220,.9)'; c.lineWidth = 1.8; line(c, [1708.6, 591.5], [1707.6, 600], [1702.8, 629]);
  }, read: () => '' };

/* D/CH stands in the middle in the photo. The lever is drawn where it is otherwise */
const chute = { id: 'dragChute_fight', view, kind: 'inst', deco, art, name: 'D/CH SWITCH', x: 206, y: 808, w: 56, h: 64, data: S => ({ t: { deploy: -1, mid: 0, jett: 1 }[S.sw.dragChute] ?? 0 }), smooth: { t: 22 },
  draw(c, d, A) { if (Math.abs(d.t) < .02) return; A.face('dch'); const x = 218 + Math.abs(d.t) * 6, y = 847 + d.t * (d.t < 0 ? 21 : 13); c.lineCap = 'round'; for (const [ink, w, by] of [['rgba(10,12,16,.55)', 12, 1.6], ['rgb(124,140,148)', 8, 0], ['rgb(188,200,200)', 3.4, -1.4]]) { c.strokeStyle = ink; c.lineWidth = w; line(c, [234, 839 + by], [x, y + by]); } },
  read: S => ({ deploy: 'DEPLOY', mid: 'MIDDLE', jett: 'JETT' })[S.sw.dragChute] || '' };

const page = (side, id) => mfcd({ id, view, side, clean });
export const gauges = [
  out, hud({ id: 'hudF', view }), speedTape({ id: 'asiF', view }), altTape({ id: 'altF', view }),
  page('l', 'mfcdLF'), page('c', 'mfcdCF'), page('r', 'mfcdRF'),
  ufcp({ id: 'ufcpF', view, clean }), ufcpDots({ id: 'ufcpDots_fight', view, deco }), status({ id: 'stat_fight', view, deco }), master({ id: 'master_fight', view, deco }), clock({ id: 'clock_fight', view, deco }),
  knobs, compass, chute,
];
