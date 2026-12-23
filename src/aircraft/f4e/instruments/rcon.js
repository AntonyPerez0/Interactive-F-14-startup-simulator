/* ============================================================
   F-4E · INSTRUMENTS · THE RIGHT CONSOLE
   The COMM CMD and NAV CMD lamps and the cabin altimeter, and what else is alive in this
   photo: the two KY-28 lamps, the warning light panel above them and the edge of the right
   nozzle dial.

   The photo was taken in the air: COMM CMD, NAV CMD, the amber KY-28 lamp and two external
   fuel lights are lit in it. The faces in tools/instruments/f4e/rcon.json are the same glass
   with the lamp out; a lamp that is on is the photo, or a cut-out of it.
   ============================================================ */
import { art } from './rcon.art.js';
import * as own from '../systems.js';
import { angleOf } from '../../kit/dials.js';
import { needle } from '../../kit/needles.js';
import { telelights, captions } from './glass.js';

const VIEW = 'rcon', RAD = Math.PI / 180;

/* `off` is the face with the lamp out, for one that was lit; `on` lays a cut-out over one that was dark */
const lamps = ({ items, ...g }) => ({ view: VIEW, kind: 'inst', art, ...g,
  data: S => ({ on: items.map(i => i.lit(S) ? 1 : 0).join('') }),
  draw(c, d, A) { items.forEach((i, k) => { if (d.on[k] === '1') i.on && A.put(...i.on); else i.off && A.face(i.off); }); },
  read: S => items.filter(i => i.lit(S)).map(i => i.says).join(', ') || 'dark',
});

/* ---------------- cabin altitude ----------------
   The dial is seen at a slant, as an ellipse, and its needle turns in that plane. The marks are
   where they are printed in the photo, thousands of feet; `flat` is their angle on the dial. */
const CX = 1139.1, CY = 461.9, LEAN = 16, FLAT = 50.9 / 62.2;
const flat = (x, y) => {
  const dx = x - CX, dy = y - CY, cs = Math.cos(LEAN * RAD), sn = Math.sin(LEAN * RAD);
  return Math.atan2((dy * cs - dx * sn) / FLAT, dx * cs + dy * sn) / RAD;
};
const MARKS = [[0, 1183, 502], [5, 1156, 512], [10, 1126, 511], [15, 1101, 496], [20, 1082, 476], [25, 1078, 448], [30, 1093, 425], [35, 1119, 411], [40, 1151, 412], [45, 1180, 428], [50, 1198, 452]];
const CABIN = MARKS.reduce((s, [v, x, y]) => { let a = flat(x, y); while (s.length && a < s[s.length - 1][1]) a += 360; return [...s, [v * 1000, a]]; }, []);
const HOME = flat(1139.6, 514);
const cabin = { id: 'cabinG', view: VIEW, kind: 'inst', name: 'CABIN PRESSURE ALTITUDE', x: 1072, y: 398, w: 134, h: 124, art,
  data: S => ({ a: Math.round(angleOf(CABIN, own.cabinAlt(S)) * 10) / 10 }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face('cabin');
    c.save(); c.translate(CX, CY); c.rotate(LEAN * RAD); c.scale(1, FLAT); c.rotate((d.a - HOME) * RAD); c.scale(1, 1 / FLAT); c.rotate(-LEAN * RAD); c.translate(-CX, -CY);
    A.put('cabinN'); c.restore();
  },
  read: S => `${own.cabinAlt(S).toFixed(0)} ft`,
};

/* the spare caps say so when the lamps are tested */
const SPARES = [[731.6, 13.5], [732.5, 75.5], [736.5, 108], [737.5, 139.5], [739.6, 170.5]];
const spares = captions({ id: 'spares_rcon', view: VIEW, name: 'SPARE LIGHTS', deco: true,
  items: SPARES.map(at => ({ lamp: own.lampTest, words: 'SPARE', at, w: 60, h: 24, turn: -6, px: 14, ink: '#e6da62' })) });

export const gauges = [
  telelights({ id: 'telelight_rcon', view: VIEW, name: 'WARNING LIGHTS', deco: true, art, face: 'words' }),
  spares,
  lamps({ id: 'cmdLts', name: 'COMM CMD AND NAV CMD LIGHTS', x: 654, y: 432, w: 156, h: 146, items: [
    { lit: S => S.caution.commCmd, off: 'comOff', says: 'COMM CMD' },
    { lit: S => own.cni(S) && S.caution.commCmd, off: 'navOff', says: 'NAV CMD' },
  ] }),
  cabin,
  lamps({ id: 'kyLts_rcon', name: 'KY-28 MODE LIGHTS', deco: true, x: 300, y: 152, w: 46, h: 162, items: [
    { lit: S => S.caution.kyPlain, off: 'kyOff', says: 'P' },
    { lit: S => S.caution.kyCipher, on: ['green', { dx: 327 - 683.5, dy: 288.3 - 529.5, sx: .84, sy: 1.04 }], says: 'C' },
  ] }),
  /* only the CLOSE end of it is in the photo: wide open, the needle is out of the picture */
  { ...needle({ id: 'nozR_rcon', view: VIEW, name: 'RIGHT NOZZLE', x: 0, y: 0, w: 92, h: 138, art, face: 'nozzle',
    hands: [{ put: 'nozzleN', home: 18.2, scale: [[0, 33.5], [25, 5.9], [50, -12.8], [75, -33.4], [100, -63]], value: S => own.nozzle(S, 'R') }],
    on: S => S.power, rest: 0, unit: '% open' }), deco: true },
];
