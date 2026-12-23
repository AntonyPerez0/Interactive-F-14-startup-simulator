/* ============================================================
   F-4E · THE WARNING LIGHTS
   The warning light panel, the generator lights above it, and what else is alive in this
   photo: the two KY-28 lamps, the COMM CMD and NAV CMD lamps and the cabin altimeter.

   The photo was taken with some of them lit. The faces in tools/instruments/f4e/rsub.json are
   the same glass with the lamp out; a lamp that is on is the photo, or a cut-out of it.
   ============================================================ */
import { art } from './rsub.art.js';
import * as own from '../systems.js';
import { angleOf } from '../../kit/dials.js';
import { telelights, captions } from './glass.js';

const VIEW = 'rsub', RAD = Math.PI / 180, DULL = 'rgb(204,68,66)';

/* ---------------- the hook handle ----------------
   It stands in front of the warning lights, wherever it is, and a canvas lies on top of the
   switches: so it is left out of everything that is painted there. */
const HANDLE = {
  up: [[240, 424], [300, 417], [395, 406], [412, 414], [422, 438], [422, 474], [417, 500], [416, 531], [402, 538], [372, 538], [364, 533], [352, 512], [341, 492], [322, 481], [240, 480]],
  down: [[34, 468], [77, 499], [120, 524], [177, 559], [234, 599], [277, 641], [303, 676], [322, 721], [386, 790], [395, 822], [392, 847], [367, 871], [352, 898], [325, 906], [309, 884], [300, 812], [270, 768], [213, 682], [130, 622], [42, 560]],
};
function behindHandle(c, S) {
  c.beginPath(); c.rect(0, 0, 1920, 1080);
  HANDLE[S].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
  c.clip('evenodd');
}
const hidden = g => ({ ...g,
  data: S => ({ ...g.data(S), hook: S.sw.hook === 'down' ? 'down' : 'up' }),
  draw(c, d, A) { c.save(); behindHandle(c, d.hook); g.draw(c, d, A); c.restore(); },
});

/* the spare caps say so when the lamps are tested */
const SPARES = [[348.1, 470.7], [350.7, 498.3], [417.5, 461.1], [419.9, 487.9], [422.2, 514.6], [488.7, 529.7], [490.7, 555.2], [492.8, 580.6], [554.4, 592.9], [557.9, 641.5], [559.7, 665.6], [561.5, 689.6], [563.2, 713.5]];
const spares = captions({ id: 'spares_rsub', view: VIEW, name: 'SPARE LIGHTS', deco: true,
  items: SPARES.map(at => ({ lamp: own.lampTest, words: 'SPARE', at, w: 54, h: 22, turn: -9, px: 12.5, ink: '#e6da62' })) });

/* ---------------- lamps ---------------- */
/* `off` is the face with the lamp out, for one that was lit; `on` lays a cut-out over one that was dark */
const lamps = ({ items, ...g }) => ({ view: VIEW, kind: 'inst', deco: true, art, ...g,
  data: S => ({ on: items.map(i => i.lit(S) ? 1 : 0).join('') }),
  draw(c, d, A) { items.forEach((i, k) => { if (d.on[k] === '1') i.on && A.put(...i.on); else i.off && A.face(i.off); }); },
  read: S => items.filter(i => i.lit(S)).map(i => i.says).join(', ') || 'dark',
});

/* ---------------- cabin altitude ----------------
   The dial lies on the console and is seen as an ellipse: the needle turns in that plane. The
   angles are those of the printed marks, thousands of feet, laid flat. */
const CX = 905.4, CY = 894.2, LEAN = 17.1, FLAT = 70.8 / 97.8;
const flat = (x, y) => {
  const dx = x - CX, dy = y - CY, cs = Math.cos(LEAN * RAD), sn = Math.sin(LEAN * RAD);
  return Math.atan2((dy * cs - dx * sn) / FLAT, dx * cs + dy * sn) / RAD;
};
const MARKS = [[0, 946, 919.9], [5, 926.7, 929.7], [10, 904.5, 931.1], [15, 882.8, 924.5], [20, 866.2, 909.3], [30, 866, 873], [40, 905, 858], [50, 947, 881]];
const CABIN = MARKS.reduce((s, [v, x, y]) => { let a = flat(x, y); while (s.length && a < s[s.length - 1][1]) a += 360; return [...s, [v * 1000, a]]; }, []);
const HOME = flat(923.2, 928.6);
const cabin = { id: 'cabin_rsub', view: VIEW, kind: 'inst', deco: true, name: 'CABIN PRESSURE ALTITUDE', x: 850, y: 845, w: 112, h: 96, art,
  data: S => ({ a: Math.round(angleOf(CABIN, own.cabinAlt(S)) * 10) / 10 }), smooth: { a: 5 },
  draw(c, d, A) {
    A.face('cabin');
    c.save(); c.translate(CX, CY); c.rotate(LEAN * RAD); c.scale(1, FLAT); c.rotate((d.a - HOME) * RAD); c.scale(1, 1 / FLAT); c.rotate(-LEAN * RAD); c.translate(-CX, -CY);
    A.put('cabinN'); c.restore();
  },
  read: S => `${own.cabinAlt(S).toFixed(0)} ft`,
};

export const gauges = [
  hidden(telelights({ id: 'telelight', view: VIEW, name: 'WARNING LIGHTS', art, face: 'words', hidden: [] })),
  hidden(spares),
  captions({ id: 'genLts', view: VIEW, name: 'GENERATOR LIGHTS', items: [
    { lamp: 'lhGen', words: 'LH GEN OUT', at: [414, 168], w: 57, h: 27, turn: 1.5, px: 10.5, ink: DULL },
    { lamp: 'rhGen', words: 'RH GEN OUT', at: [415, 203.5], w: 57, h: 27, turn: 1.5, px: 10.5, ink: DULL },
    { lamp: 'busTie', words: 'BUS TIE|OPEN', at: [417, 238], w: 57, h: 25, turn: 1.5, px: 10, ink: DULL },
  ] }),
  lamps({ id: 'kyLts_rsub', name: 'KY-28 MODE LIGHTS', x: 205, y: 720, w: 40, h: 140, items: [
    { lit: S => S.caution.kyPlain, off: 'kyOff', says: 'P' },
    { lit: S => S.caution.kyCipher, on: ['green', { dx: 226.5 - 561.5, dy: 839 - 991, sx: .82, sy: 1.02 }], says: 'C' },
  ] }),
  lamps({ id: 'cmd_rsub', name: 'COMM CMD AND NAV CMD LIGHTS', x: 540, y: 896, w: 116, h: 114, items: [
    { lit: S => S.caution.commCmd, off: 'comOff', says: 'COMM CMD' },
    { lit: S => own.cni(S) && S.caution.commCmd, off: 'navOff', says: 'NAV CMD' },
  ] }),
  cabin,
];
