/* ============================================================
   JF-17 THUNDER · INSTRUMENTS · THE FRONT PANEL
   The three displays, the UFCP, the status lights and the clock: what they show is glass.js, what they lie
   on is this photo's own glass. The pages, the words and the figures that were burned in when it was taken
   were wiped off it, and the clouds that are mirrored in it go on underneath (tools/photos/jf17/front-clean).
   Only to look right: the dot of HNS, MASTER WARNING, the top of the warning panel, the needle of the oxygen
   gauge, and at the lower left the gear lever, which is up in the photo, with the lights beside it. The lever
   down is that of the guide's pages 84 and 115, the lights are cut from there too.
   ============================================================ */
import { art } from './front.art.js';
import { clock, master, mfcd, status, ufcp, warnings } from './glass.js';
import { needle } from '../../kit/needles.js';
import * as own from '../systems.js';

const view = 'front';

/* the dot of HNS as it was photographed, with its glow; dark, the key is a cut-out of its own. It goes in with the key */
const hns = { id: 'hnsG_front', view, kind: 'inst', name: 'KEY LIGHTS OF THE UFCP', deco: true, art, x: 1172, y: 214, w: 60, h: 60,
  data: S => ({ on: own.ufcpPicture(S).hns, in: S.sw.ufcpHns === 'in' ? 1 : 0 }),
  draw(c, d, A) { if (d.on) A.put('hns', d.in ? { dy: .6, sx: .93, sy: .93 } : {}); },
  read: S => own.ufcpPicture(S).hns ? 'HNS lit' : 'dark' };

/* hundreds of psi. The angles are those of the printed marks, seen from the middle of the needle */
const PSI = [[0, -133.5], [5, -96.7], [10, -62.9], [15, -27.6], [20, 7.4], [25, 44.5], [30, 82.2], [35, 119.9]], HOME = 13.7;
const oxygen = needle({ id: 'oxyP_front', view, name: 'OXYGEN PRESSURE', deco: true, art, x: 1606, y: 826, w: 124, h: 124, face: 'oxy',
  hands: [{ put: 'oxyT', home: HOME, scale: PSI, value: own.oxyPsi }, { put: 'oxyN', home: HOME, scale: PSI, value: own.oxyPsi }],
  read: S => (own.oxyPsi(S) * 100).toFixed(0) + ' psi' });

/* the lever at DN is almost out of the picture */
const lever = { id: 'gearLever_front', view, kind: 'inst', name: 'LANDING GEAR LEVER', deco: true, art, x: 150, y: 940, w: 162, h: 140,
  data: S => ({ dn: S.sw.gearLever === 'dn' ? 1 : 0 }), draw(c, d, A) { if (d.dn) A.face('gearDn'); }, read: S => S.sw.gearLever === 'dn' ? 'DN' : 'UP' };
const gearLts = { id: 'gearLts_front', view, kind: 'inst', name: 'GEAR PANEL LIGHTS', deco: true, art, x: 8, y: 950, w: 170, h: 116, data: own.gearPicture,
  draw(c, d, A) { if (d.dn) A.put('gearLit'); if (d.way) A.put('gearWay'); for (const k of ['sb', 'dch', 'tef']) if (d[k]) A.put(k); }, read: own.gearSays };

/* Where the glass ends: at the upper corners it goes on behind the UFCP, and so do the words on it. The photo was taken with all three
   alight and in the sun; without power the glass behind the reflections is black (page 82). `rim`: the edge of the UFCP without the green
   of a word that ran behind it */
const GLASS = {
  l: [[230, 233.5], [618.4, 233.5], [630.6, 296], [637, 332], [643.8, 416], [651.2, 512], [659.4, 608], [664.8, 703], [315, 703]],
  c: [[756, 532], [1126.6, 532.6], [1113.6, 963.6], [773.6, 963.6]],
  r: [[1262.8, 233.5], [1231, 416], [1225.4, 512], [1218.6, 608], [1214.8, 703], [1567, 703.4], [1645, 234]],
};
const display = g => { const lit = mfcd({ ...g, face: undefined, clean: true }); return { ...lit, draw(c, d, A) {
  if (g.side === 'r') A.face('rim');
  A.face(g.face);
  c.save(); c.beginPath(); GLASS[g.side].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  if (d.on) { c.clip(); lit.draw(c, d, A); } else { c.fillStyle = 'rgba(6,6,14,.6)'; c.fill(); }
  c.restore();
} }; };

export const gauges = [
  display({ id: 'mfcdL', view, name: 'LEFT DISPLAY', side: 'l', art, face: 'left' }),
  display({ id: 'mfcdC', view, name: 'CENTER DISPLAY', side: 'c', art, face: 'center' }),
  display({ id: 'mfcdR', view, name: 'RIGHT DISPLAY', side: 'r', art, face: 'right' }),
  ufcp({ id: 'ufcpG', view, name: 'UFCP', art, face: 'ufcp' }),
  status({ id: 'statG', view, name: 'STATUS LIGHTS', art, face: 'status' }),
  clock({ id: 'clockG', view, name: 'CLOCK', art, face: 'clock' }),
  hns,
  master({ id: 'masterW_front', view, deco: true, art }),
  warnings({ id: 'warnP_front', view, deco: true, art }),
  oxygen, lever, gearLts,
];
