/* ============================================================
   F/A-18C · THE ALR-67 AZIMUTH INDICATOR AND THE STANDBY CAUTION PANEL
   ============================================================ */
import { art } from './ifei.art.js';
import { beam, line, text } from '../../../core/glyphs.js';
import { soft } from './ifei-lcd.js';
import { heardWords } from './ddi.js';
import { listening, threats, status } from '../combat.js';

/* ---------------- ALR-67 ---------------- */
/* The rings and ticks are engraved on the glass; only the symbols are light. Somebody searching is outside the
   third ring, one who tracks you between the second and the third, and a missile inside the second (page 606). Who
   there is to hear: combat.js. */
const RWR = { x: 1287, y: 582.3 }, BAND = { critical: 17.4, lethal: 30.2, 'non-lethal': 40.2 };
const mode = S => ({ a:'A', u:'U', f:'F', i:'I' })[S.sw.cmdsDisType] || 'N';

const alr = {
  id:'dgAlr67', view:'front', kind:'inst', x: 1239, y: 534, w: 97, h: 96, name:'ALR-67 azimuth indicator',
  data: S => !listening(S) ? { on: false } :
    { on: true, mode: mode(S), bright: S.sw.rwrInt === 'set', seen: threats(S).map(e => [e.s, e.rel, e.ring, e.lock ? 1 : 0]) },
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
      for (const [s, rel, band, lock] of d.seen) {
        const a = rel * Math.PI / 180, x = RWR.x + BAND[band] * Math.sin(a), y = RWR.y - BAND[band] * Math.cos(a);
        put(s, x, y, 6);
        beam(c, ink, .95, 0);
        if (lock) { c.beginPath(); c.arc(x, y + 1.2, 4.6, .2, Math.PI - .2); c.stroke(); }      // no hats here, but the arc of one who has locked you
      }
    });
  },
  read: S => {
    if (!listening(S)) return 'off';
    return heardWords(S) || 'on, nothing heard';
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

const AMBER = '255,150,30', RED = '255,40,24', GREEN = '40,200,80';
function lamp(c, A, key, [x0, y0, x1, y1], [ux, uy], size, rgb = AMBER, warm = .2) {
  const W = Math.hypot(x1 - x0, y1 - y0), H = Math.hypot(ux, uy);
  const ax = (x1 - x0) / W, ay = (y1 - y0) / W, bx = -ux / H, by = -uy / H;
  c.save();
  /* the glass warms up behind the letters */
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 + ux, y1 + uy); c.lineTo(x0 + ux, y0 + uy); c.closePath();
  c.clip();
  c.transform(ax, ay, bx, by, (x0 + x1 + ux) / 2, (y0 + y1 + uy) / 2);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, W * .55);
  g.addColorStop(0, `rgba(${rgb},${warm})`); g.addColorStop(1, `rgba(${rgb},${warm / 4})`);
  c.fillStyle = g; c.fillRect(-W, -W, 2 * W, 2 * W);
  /* the letters are cut out 40 high and centred on 300, 300 */
  const k = size / 40;
  c.scale(k, k); c.translate(-300, -300);
  c.shadowColor = `rgba(${rgb},.55)`; c.shadowBlur = 6;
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

/* ---------------- the lights either side of the UFC ---------------- */
/* Six windows down and two across on each side, from the DCS guide. Most of them
   have nothing here to light them; LT TEST lights every one. */
const tracked = air => S => threats(S).some(e => e.lock && e.air === air);      // AI for a radar in the air, SAM for one on the ground (page 609)
const never = () => false;
const WARNINGS = [
  ['wGo', 0, 0, 'GO', never, GREEN], ['wNoGo', 1, 0, 'NO GO', never, AMBER],
  ['wBleedL', 0, 1, 'L BLEED', S => S.caution.bleedL, RED], ['wBleedR', 1, 1, 'R BLEED', S => S.caution.bleedR, RED],
  ['wSpdBrk', 0, 2, 'SPD BRK', never, GREEN], ['wStby', 1, 2, 'STBY', S => S.caution.ecmStby, GREEN],
  ['wBarR', 0, 3, 'L BAR (red)', never, RED], ['wRec', 1, 3, 'REC', S => S.sw.ecmKnob === 'rec', GREEN],
  ['wBarG', 0, 4, 'L BAR (green)', S => S.caution.launchBar, GREEN], ['wXmit', 1, 4, 'XMIT', S => S.caution.ecmXmit, GREEN],
  ['wAspj', 1, 5, 'ASPJ OH', never, AMBER],
];
const ADVISORIES = [
  ['wRcdr', 0, 0, 'RCDR ON', never, GREEN], ['wDisp', 1, 0, 'DISP', S => ['S/A', 'AUTO'].includes(status(S)) && threats(S).some(e => e.lock), GREEN],
  ['wSam', 0, 2, 'SAM', tracked(false), GREEN], ['wAi', 0, 3, 'AI', tracked(true), GREEN],
  ['wAaa', 0, 4, 'AAA', never, GREEN], ['wCw', 0, 5, 'CW', never, GREEN],
];
const FOOT = [129.6, 143.2, 158.8, 172.4, 187.8, 201.2];
/* `at` for the HUD view, where they are bigger and the box of the HUD stands in front of the inner ones */
const block = (id, name, x, cols, list, at = null) => {
  const on = S => list.filter(l => S.ltTest || (S.power && l[4](S)));
  return {
    id, view: at ? 'hud' : 'front', kind:'inst', ...(at ? at.box : { x, y: 116, w: 53, h: 88 }), name, art,
    data: S => ({ on: on(S).map(l => l[0]) }),
    draw(c, d, A) {
      const foot = at ? at.foot : FOOT, k = at ? 1.45 : 1;
      if (at) { c.beginPath(); at.seen.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); c.clip(); }
      for (const [key, col, row, , , rgb] of list) if (d.on.includes(key))
        lamp(c, A, key, [cols[col], foot[row], cols[col] + 20 * k, foot[row]], [0, -11 * k], 4.3 * k, rgb, .34);
    },
    read: S => on(S).map(l => l[3]).join(', ') || 'none lit',
  };
};
/* The FIRE lights are also buttons, so these only paint them. */
const fire = (id, key, watch, box, size, view = 'front') => ({
  id, view, kind:'inst', deco:true, x: box[0], y: box[1], w: box[2], h: box[3], name:'FIRE warning light', art,
  data: S => ({ on: !!S.caution[watch] }),
  draw(c, d, A) {
    const [x, y, w, h] = box;
    if (d.on) lamp(c, A, key, [x, y + h, x + w, y + h], [0, -h], size, RED, .75);
  },
});
/* The gear handle glows until the wheels are where it says. */
const HANDLE = [[339, 753.8], [362, 755.8], [369, 756.8], [373, 759.5], [374.6, 765], [372.5, 787], [364.5, 813], [360.5, 818.5], [345, 818.8], [326.5, 818], [320.5, 805], [324, 781], [329, 765], [334, 756]];
const gearLight = {
  id:'dgGearHandle', view:'front', kind:'inst', deco:true, x: 315, y: 715, w: 82, h: 110, name:'Landing gear handle light',
  data: S => ({ on: S.caution.gearMoving, up: S.sw.gearHandle === 'up' }),
  draw(c, d) {
    if (!d.on) return;
    if (d.up) c.translate(17, -32);
    c.globalCompositeOperation = 'screen';
    c.beginPath(); HANDLE.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    const g = c.createRadialGradient(347, 786, 0, 347, 786, 40);
    g.addColorStop(0, 'rgba(255,190,150,.8)'); g.addColorStop(1, 'rgba(255,60,35,.5)');
    c.shadowColor = 'rgba(255,60,30,.9)'; c.shadowBlur = 24; c.fillStyle = g; c.fill();
  },
};

export const gauges = [
  alr, keys,
  block('dgWarnL', 'Left warning and advisory lights', 700, [702.6, 729.6], WARNINGS),
  block('dgWarnR', 'Right warning and advisory lights', 1129, [1131.6, 1158], ADVISORIES),
  fire('dgFireL', 'wFire', 'fireL', [617.5, 127, 31.5, 29], 11.5), fire('dgFireR', 'wFire', 'fireR', [1232, 127.5, 31.5, 29], 11.5),
  fire('dgFireApu', 'wApuFire', 'fireApu', [1189.5, 135, 22.5, 22.5], 7), gearLight,
  block('hudWarnL', 'Left warning and advisory lights', 0, [566, 604], WARNINGS, { box: { x: 562, y: 528, w: 74, h: 126 },
    foot: [548, 568.5, 589, 609.5, 630, 651.5], seen: [[562, 528], [620, 528], [622, 630], [636, 633], [636, 654], [562, 654]] }),
  block('hudWarnR', 'Right warning and advisory lights', 0, [1168, 1206], ADVISORIES, { box: { x: 1166, y: 526, w: 74, h: 126 },
    foot: [546.5, 567, 587, 606.5, 626.5, 648], seen: [[1183, 526], [1240, 526], [1240, 652], [1166, 652], [1166, 630], [1181, 628]] }),
  fire('hudFireL', 'wFire', 'fireL', [446, 553, 44, 42], 16, 'hud'), fire('hudFireR', 'wFire', 'fireR', [1310, 549, 44, 43], 16, 'hud'),
  fire('hudFireApu', 'wApuFire', 'fireApu', [1251, 552.5, 33, 31], 9.5, 'hud'),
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
