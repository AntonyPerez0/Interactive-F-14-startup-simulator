/* ============================================================
   F/A-18C · THE ALR-67 AZIMUTH INDICATOR AND THE STANDBY CAUTION PANEL
   ============================================================ */
import { art } from './ifei.art.js';
import { beam, line, text } from '../../../core/glyphs.js';
import { soft, mains } from './ifei-lcd.js';

/* ---------------- ALR-67 ---------------- */
/* The rings and ticks are engraved on the glass; only the symbols are light.
   Three bands: emitters that are no danger inside, lethal ones between the
   rings, and in the outer band those tracking you or guiding a missile. */
const RWR = { x: 1287, y: 582.3, inner: 17.4, lethal: 30, critical: 39.6 };
const CRIT = 'critical', LETHAL = 'lethal', NON = 'non-lethal';
const BAND = { [CRIT]: RWR.critical, [LETHAL]: RWR.lethal, [NON]: RWR.inner };
/* Somebody to look at in the combat procedure: a fighter, its SAMs, a search radar. */
const EMITTERS = [
  { s:'29', at: 55, band: LETHAL, air: true, is:'MiG-29' },
  { s:'11', at: 118, band: CRIT, is:'SA-11 tracking' },
  { s:'SD', at: 131, band: NON, is:'SA-11 search radar' },
  { s:'S', at: 322, band: NON, is:'search radar' },
];
const heard = S => S.air.alt > 10000 ? EMITTERS.map(e => ({ ...e, rel: Math.round((((e.at - S.air.hdg) % 360) + 360) % 360) })) : [];
const mode = S => ({ a:'A', u:'U', f:'F', i:'I' })[S.sw.cmdsDisType] || 'N';
const listening = S => mains(S) && S.sw.alr67Power === 'on';

const alr = {
  id:'dgAlr67', view:'front', kind:'inst', x: 1239, y: 534, w: 97, h: 96, name:'ALR-67 azimuth indicator',
  data: S => !listening(S) ? { on: false } :
    { on: true, mode: mode(S), bright: S.sw.rwrInt === 'set', seen: heard(S).map(e => [e.s, e.rel, e.band, !!e.air]) },
  draw(c, d) {
    if (!d.on) return;
    soft(c, [1239, 534, 97, 96], c => {
      const ink = d.bright ? '#7dff6a' : '#5fdc52';
      beam(c, ink, .95, 0);
      const put = (s, x, y, h) => {
        text(c, s, x, y - h / 2, { h, align: 'center', color: 'rgba(24,130,30,.35)', width: 2.2 });
        text(c, s, x, y - h / 2, { h, align: 'center', color: ink, width: .95 });
      };
      put(d.mode, RWR.x - 3.4, RWR.y - 3, 4.6);
      for (const [s, rel, band, air] of d.seen) {
        const a = rel * Math.PI / 180, x = RWR.x + BAND[band] * Math.sin(a), y = RWR.y - BAND[band] * Math.cos(a);
        put(s, x, y, 6);
        beam(c, ink, .95, 0);
        if (air) line(c, x - 4.2, y - 4.2, x, y - 6.6, x + 4.2, y - 4.2);     // it flies: a hat
      }
    });
  },
  read: S => {
    if (!listening(S)) return 'off';
    const e = heard(S);
    return e.length ? e.map(q => `${q.s} (${q.is}) ${q.band} at ${Math.round(q.rel / 30) || 12} o'clock`).join(', ') : 'on, nothing heard';
  },
};

/* Its row of buttons under the AMPCD. Four of them only have a name when there
   is power on the set; the fifth, POWER, is a switch and lights its own. */
const KEYS = [['BIT', 927.4], ['OFFSET', 952.5], ['SPECIAL', 977.7], ['DISPLAY', 1002.9]];
const keys = {
  id:'dgAlr67Keys', view:'front', kind:'inst', x: 914, y: 863, w: 101, h: 25, name:'ALR-67 control indicator', art,
  data: S => ({ on: listening(S) }),
  draw(c, d, A) {
    if (!d.on) return;
    for (const [s, x] of KEYS) {
      c.save(); c.translate(x, 880.8); c.scale(.112, .112); c.translate(-300, -300);
      c.shadowColor = 'rgba(40,220,70,.6)'; c.shadowBlur = 5;
      A.put('key' + s);
      c.restore();
    }
  },
  read: S => listening(S) ? 'powered' : 'off',
};

/* ---------------- standby cautions ---------------- */
/* Three across and four down. Each legend is its own lamp behind dark glass.
   The panel is in two of the photos, from different sides, so a legend is
   printed flat and leaned to fit the ledge its window stands on: `ledge` is the
   two ends of that ledge, `up` the way from it to the top of the window. */
const ROWS = [['ckSeat', 'apuAcc', 'battSw'], ['fcsHot', 'genTie', null], ['fuelLo', 'fces', null], ['lGen', 'rGen', null]];
const SAYS = { ckSeat:'CK SEAT', apuAcc:'APU ACC', battSw:'BATT SW', fcsHot:'FCS HOT', genTie:'GEN TIE', fuelLo:'FUEL LO', fces:'FCES', lGen:'L GEN', rGen:'R GEN' };
const LIT = Object.keys(SAYS);

function lamp(c, A, key, [x0, y0, x1, y1], [ux, uy], size) {
  const W = Math.hypot(x1 - x0, y1 - y0), H = Math.hypot(ux, uy);
  const ax = (x1 - x0) / W, ay = (y1 - y0) / W, bx = -ux / H, by = -uy / H;
  c.save();
  /* the glass warms up behind the letters */
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 + ux, y1 + uy); c.lineTo(x0 + ux, y0 + uy); c.closePath();
  c.clip();
  c.transform(ax, ay, bx, by, (x0 + x1 + ux) / 2, (y0 + y1 + uy) / 2);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, W * .55);
  g.addColorStop(0, 'rgba(255,150,30,.2)'); g.addColorStop(1, 'rgba(255,140,20,.05)');
  c.fillStyle = g; c.fillRect(-W, -W, 2 * W, 2 * W);
  /* the letters are cut out 40 high and centred on 300, 300 */
  const k = size / 40;
  c.scale(k, k); c.translate(-300, -300);
  c.shadowColor = 'rgba(255,140,20,.55)'; c.shadowBlur = 6;
  A.put(key);
  c.restore();
}

const lights = S => LIT.filter(k => S.caution[k]);
const panel = (id, view, at, ledge, up, size) => ({
  id, view, kind:'inst', ...at, name:'Standby cautions', art,
  data: S => ({ on: lights(S), b: S.sw.warnCautLt === 'dim' || S.sw.warnCautLt === 'min' ? .92 : 1 }),
  draw(c, d, A) {
    c.globalAlpha = d.b;
    ROWS.forEach((row, r) => row.forEach((key, i) => { if (key && d.on.includes(key)) lamp(c, A, key, ledge[r][i], up, size); }));
  },
  read: S => lights(S).map(k => SAYS[k]).join(', ') || 'none lit',
});

export const gauges = [
  alr, keys,
  panel('dgStbyCaut', 'front', { x: 1486, y: 938, w: 180, h: 77 }, [
    [[1490.8, 958.3, 1540.8, 957.2], [1543.3, 957.2, 1593, 955.5], [1595.3, 955.5, 1647, 954.3]],
    [[1494.2, 976.2, 1544.2, 974.7], [1547, 974.7, 1596.7, 973.7], [1599.2, 973.7, 1651.7, 972.2]],
    [[1497.5, 993.8, 1548, 993], [1550.8, 993, 1600.8, 992.2], [1603.3, 992, 1656.7, 991.2]],
    [[1500.8, 1013.3, 1552, 1012.2], [1555, 1012, 1605.8, 1011.2], [1609, 1011, 1663, 1010.5]],
  ], [-3.2, -15.4], 8.9),
  panel('dgStbyCaut_r', 'rcon', { x: 436, y: 220, w: 208, h: 206 }, [
    [[454.5, 377.5, 499.5, 330], [502, 327.5, 544.2, 282], [546.3, 279.5, 589.5, 234.5]],
    [[473.8, 392.5, 517.5, 345.5], [520, 343, 562.5, 298.2], [563.8, 296.2, 606.3, 250.8]],
    [[492.5, 407, 536.3, 360.5], [538, 358.8, 580, 312.5], [581.3, 311.8, 623.8, 266.2]],
    [[512, 422, 555, 376.2], [556.3, 374.5, 598, 327], [599, 327, 640, 282.5]],
  ], [-15.4, -12.4], 11.2),
];
