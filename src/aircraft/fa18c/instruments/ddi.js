/* ============================================================
   F/A-18C HORNET · THE THREE DISPLAYS
   Left and right DDI and the AMPCD. The glass, with its reflections,
   is the photo's own with the page taken off it; what is on it is
   drawn (ddi-pages.js), because the photo can only show one page.

   Which page is on which display is S.ddiPage, set by the pushbuttons
   (../pushbuttons.js). The HSI's map comes up when the alignment is complete,
   as in DCS.
   ============================================================ */
import { art } from './ddi.art.js';
import { pen } from './ddi-pen.js';
import * as pages from './ddi-pages.js';
import { KNOB, on as powered } from '../pushbuttons.js';
import { weight, height } from '../systems.js';
import { storesPage, radarPage, ewPage, threats, weaponWords } from '../combat.js';
import { smsData } from '../strike.js';
import { gpsData, gpsFlir, gpsHsi, gpsWords, flirWords } from '../gps.js';
import * as jpages from './gps-pages.js';
import { mavData, mavRadar, mavVideo, mavWords } from '../mav.js';
import { podData } from '../../kit/sensors.js';

const GREEN = 'rgb(80,212,18)', YELLOW = 'rgb(226,214,66)', RED = 'rgb(236,38,34)';
const WARM = 4;                             // seconds from the knob to a picture

const n0 = v => Math.round(v) || 0;
const r1 = v => (Math.round(v * 10) / 10 || 0).toFixed(1);
const pad = (v, n = 2) => String(n0(v)).padStart(n, '0');
const around = v => ((v % 360) + 360) % 360;

/* ---------------- power ---------------- */
/* A tube takes a few seconds to light. When it was switched on is not part of the
   jet's state, so it is noticed here; one that is on when first seen is warm. */
const seen = new WeakMap();
function lit(S, side) {
  const id = KNOB[side], on = powered(S, side);
  let m = seen.get(S);
  if (!m) seen.set(S, m = {});
  const k = m[id];
  if (!k) m[id] = { on, t: on ? -99 : S.t };
  else if (k.on !== on) { k.on = on; k.t = S.t; }
  if (!on) return 0;
  const up = Math.min(1, Math.max(0, (S.t - m[id].t - 1.2) / (WARM - 1.2)));
  return Math.round(up * 20) / 20;
}
const dimmer = pos => (pos === 'night' ? .5 : 1);

/* ---------------- what the jet is doing ---------------- */
const flying = S => S.air.ias > 60;
const running = S => S.eng.L.gen && S.eng.R.gen;
/* the platform knows which way is up and north a few seconds into an alignment */
const level = S => S.ins.complete || (!!S.ins.mode && S.ins.t > 12);

const PAGES = { tac: 'TAC menu', supt: 'SUPT menu', fcs: 'FCS page', bit: 'BIT page', fcsmc: 'FCS-MC BIT page', chklst: 'CHKLST page',
                hud: 'HUD page', mav: 'Maverick page', stores: 'STORES page', radar: 'RDR ATTK page', map: 'RDR ATTK page, ground map', ew: 'EW page', jdam: 'weapon DSPLY page', msn: 'MSN page', flir: 'FLIR page', hsi: 'HSI page' };

/* the radar page is the ground map in the air to ground mode */
const shown = (S, side) => { const p = S.ddiPage[side]; return p === 'radar' && S.sw.masterModeAG === 'ag' ? 'map' : p; };

/* ---------------- cautions ---------------- */
function cautionList(S) {
  const C = S.warn, out = [], add = (on, ...t) => { if (on) out.push(...t); };
  const hyd = k => S.hyd[k] < 1500;
  add(C.ckSeat, 'CK SEAT');
  add(C.apuAcc, 'APU ACC');
  add(C.battSw, 'BATT SW');
  add(C.fuelLo, 'FUEL LO');
  add(S.sw.wingFold !== 'spreadlocked', 'WING UNLK');
  add(S.sw.canopy !== 'closed', 'CANOPY');
  add(S.bleedClosed, 'L BLD OFF', 'R BLD OFF');
  add(!S.eng.L.gen, 'L AMAD PR');
  add(!S.eng.R.gen, 'R AMAD PR');
  add(!S.fcsOk, 'FCS', 'FLAPS OFF', 'AIL OFF');
  add(!level(S), 'INS ATT');
  add(hyd('a'), 'HYD 1A', 'HYD 1B');
  add(hyd('b'), 'HYD 2A', 'HYD 2B');
  add(C.genTie, 'GEN TIE');
  add(C.lGen, 'L GEN');
  add(C.rGen, 'R GEN');
  return out;
}

/* ---------------- numbers the pages share ---------------- */
/* Before the FCS is reset the surfaces hang where they drooped. */
function surfaces(S) {
  const a = S.air, f = S.sw.flapSw;
  if (!S.fcsOk) return { lef: 12, tef: 45, ail: 42, rud: 30 };
  if (S.fcsBit.run) {                               // the test drives each of them out and back in turn
    const k = Math.floor(S.fcsBit.t / 3), go = i => (k % 5 === i ? (k % 2 ? -1 : 1) : 0);
    return { lef: 17 + 17 * go(0), tef: 18 + 18 * go(1), ail: 25 * go(2), rud: 30 * go(3) };
  }
  if (f !== 'auto' && a.ias < 250) return f === 'half' ? { lef: 12, tef: 30, ail: 30, rud: flying(S) ? 0 : 30 } : { lef: 12, tef: 45, ail: 42, rud: flying(S) ? 0 : 30 };
  if (!flying(S)) return { lef: 0, tef: 0, ail: 0, rud: 0 };
  return { lef: Math.max(0, Math.min(25, n0(a.aoa * 1.4))), tef: Math.max(0, Math.min(17, n0(a.aoa * .9))), ail: 0, rud: 0 };
}
const stab = S => (!S.fcsOk || S.hyd.a + S.hyd.b < 1500 ? 0 : S.fcsBit.run ? (Math.floor(S.fcsBit.t / 3) % 5 === 4 ? 24 : 0) : flying(S) ? 2 : +S.sw.stabTrim);
const bitWord = B => (B.run ? 'IN TEST' : B.restart ? 'RESTRT' : B.go ? 'GO' : 'PBIT GO');
const gLimit = S => r1(Math.max(5.5, Math.min(7.5, 7.5 * 32357 / weight(S))));
const minutes = t => pad(Math.floor(t / 60) % 100) + pad(t % 60);
const menu = S => (flying(S) ? minutes(Math.floor(S.t)) : 'MENU');    // a clock once airborne
const clock = t => { t = Math.floor(t); return `${pad((8 + Math.floor(t / 3600)) % 24)}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
const speed = S => Math.max(48, n0(S.air.ias));                       // the air data computer does not read below that
const aoa = S => (flying(S) ? S.air.aoa : -3.3);                      // the vanes hang down when nothing blows on them
export const heading = S => (level(S) ? n0(around(S.air.hdg)) % 360 : 0);

/* What the HUD shows, on its glass (hud.js) and on the HUD page, comes from CONTENT.hud alike. */
export const CONTENT = {
  tac: S => ({ flir: S.sw.flirSw !== 'off' }),
  supt: () => ({}),
  fcs: S => ({ ...surfaces(S), stab: stab(S), x: !S.fcsOk, glim: gLimit(S), aoaL: r1(aoa(S)), aoaR: r1(aoa(S) - .2),
               aoaBox: flying(S) ? r1(aoa(S)) : '-99.9' }),
  bit: S => {
    const sw = S.sw, ew = sw.alr67Power === 'on' && sw.dispenser !== 'off', hmd = sw.hmdKnob !== 'off';
    const comm = sw.ufcIFF === 'in' && sw.ufcDL === 'link16', go = v => (v ? 'GO' : 'NOT RDY');
    const list = [['WPNS', 'DEGD'], ['IFF', sw.ufcIFF === 'in' ? '' : 'NOT RDY'], ['D/L', sw.ufcDL === 'link16' ? '' : 'NOT RDY'],
      ['MIDS', sw.ufcDL === 'link16' ? '' : 'NOT RDY'], ['INS', S.ins.complete ? '' : 'NOT RDY'], ['BCN', 'OFF'], ['AUG', 'DEGD'], ['DMS', 'NOT RDY'],
      ['HMD', hmd ? '' : 'NOT RDY'], ['RWR', sw.alr67Power === 'on' ? '' : 'NOT RDY'], ['ALE-47', sw.dispenser !== 'off' ? '' : 'NOT RDY']];
    return { groups: [bitWord(S.fcsBit), 'GO', 'DEGD', go(comm), go(S.ins.complete), go(hmd), 'GO', go(ew)], list: list.filter(l => l[1]).map(l => l.join('=')) };
  },
  fcsmc: S => ({ fcsBit: bitWord(S.fcsBit) }),
  chklst: S => ({ wt: Math.round(weight(S) / 10) * 10, stab: stab(S) }),
  hud: S => {
    const a = S.air, up = flying(S), r = v => Math.round(v * 10) / 10 || 0, flat = level(S);
    /* radar height while there is one; above 5,000 ft it is the barometric height
       with a B that flashes, because that is not what the switch asked for */
    const rdr = S.sw.altSw === 'rdr', h = height(S), lost = h > 5000;
    const from = !rdr ? '' : !lost ? 'R' : Math.floor(S.t * 4) % 2 ? 'B' : ' ';
    return { gear: S.sw.gearHandle === 'down', hdg: Math.round((level(S) ? around(a.hdg) : 0) * 5) / 5, bank: flat ? r(a.bank) : 0,
             /* on the wheels the velocity vector sits on the horizon */
             aoa: up ? r(a.aoa) : -.4, gamma: up ? r(Math.atan2(a.vs, Math.max(a.tas, 60) * 101.3) * 57.3) : 0, trueAoa: aoa(S), alpha: r1(aoa(S)),
             ias: speed(S), alt: Math.max(0, Math.round((rdr && !lost ? h : a.alt) / 10) * 10), vs: Math.round(a.vs / 10) * 10 || 0, from,
             mach: a.mach.toFixed(2), g: r1(a.g), nws: !up && running(S) && S.sw.launchBar !== 'extend' };
  },
  stores: S => ({ aa: S.sw.masterModeAA === 'aa', ag: S.sw.masterModeAG === 'ag', arm: S.sw.masterArm === 'arm', ...storesPage(S), ...(S.sms ? { sms: smsData(S) } : {}), ...(S.gps ? { gps: gpsData(S) } : {}) }),
  jdam: S => ({ gps: gpsData(S) }), msn: S => ({ gps: gpsData(S) }),
  flir: S => ({ pod: gpsFlir(S), ...(S.gps.pod.on ? { video: podData(S, S.gps.pod) } : {}) }),
  radar: S => {
    const k = S.sw.radarKnob, look = k === 'opr' || k === 'emerg', a = S.air, d = radarPage(S), R = S.r;
    /* the antenna goes across and back in a little over two seconds; on a lock it stands on him, and in ACM the line is in the middle */
    const u = (Math.floor(S.t * 15) / 15 / 2.3) % 2, x = u < 1 ? u : 2 - u, wide = d.az * 1.18;
    return { ...d, power: look ? 'OPR' : k === 'stby' ? 'STBY' : 'OFF', look, bar: look ? 1 + Math.floor(S.t / 2.3) % (d.acm ? 5 : d.bars) : 1, sweep: !look || d.acm ? 0 : d.stt && d.at ? n0(d.at.x * 1.18) : n0(wide * (x - .5)),
             hdg: pad(heading(S), 3) + '\u00b0', ias: speed(S), mach: 'M ' + a.mach.toFixed(2), alt: Math.round(a.alt / 10) * 10,
             bra: `${pad(around(heading(S) + R.tdc.x), 3)}\u00b0/${r1(Math.min(R.tdc.r, d.scale * .92))}` };
  },
  ew: S => ewPage(S),
  map: S => { const d = { ...CONTENT.radar(S), sweep: 0, mode: CONTENT.radar(S).power }, rdr = mavRadar(S); return rdr ? { ...d, rdr } : d; },
  mav: S => { if (!S.gps?.mav) return {}; const video = mavVideo(S); return { mav: mavData(S), ...(video ? { video } : {}) }; },
  hsi: S => ({ ...hsiData(S), map: false }),          // only the AMPCD has the map
};

function content(S, name) {
  return { page: name, menu: menu(S), ...CONTENT[name](S) };
}
function advisories(S) {
  return ['BIT', S.sw.antiSkid === 'off' && 'SKID'].filter(Boolean).join(',') + ',';
}

const DRAW = { tac: pages.tac, supt: pages.supt, fcs: pages.fcs, bit: pages.bit, fcsmc: pages.fcsmc, chklst: pages.chklst, hud: pages.hud,
               stores: pages.stores, radar: pages.radar, ew: pages.ew, map: (p, d) => d.rdr ? jpages.gmt(p, d) : pages.groundMap(p, d), mav: jpages.mavPage, hsi: pages.hsi, jdam: jpages.jdam, msn: jpages.msn, flir: jpages.flir };

/* ---------------- a DDI ---------------- */
/* one page, its middle at ox, oy */
function picture(c, d, ox, oy) {
  const ink = { alpha: d.up, mode: 'screen' };       // the light of the tube adds to the light on the glass
  const p = pen(c, ox, oy);
  if (d.page === 'map' && d.look && !d.rdr) pages.groundEcho(c, ox, oy, 'rgb(70,200,40)', d.up);
  if (d.page === 'mav' && d.video) jpages.seekerFilm(c, ox, oy, d.video, d.up);
  if (d.page === 'flir' && d.video) jpages.film(c, ox, oy, d.video, d.up);
  DRAW[d.page](p, d);
  p.ink(GREEN, ink);
  if (d.page === 'radar' && d.look) {
    pages.radarTracks(p, d); p.ink(RED, ink);
    pages.radarTdc(p, d); p.ink(YELLOW, ink);
  }
  if (d.page === 'map' && d.look) { if (d.rdr) jpages.gmtTdc(p, d); else pages.mapTdc(p); p.ink(YELLOW, ink); }
}
function tube(c, d, A, face, ox, oy) {
  A.face(face);
  if (!d.up) return;
  picture(c, d, ox, oy);
  if (!d.cautions) return;
  const [x, y, w, h] = pages.cautionStrip(d);
  c.save();
  c.beginPath(); c.rect(ox + x, oy + y, w, h); c.clip();
  A.face(face);
  c.restore();
  pages.cautions(pen(c, ox, oy), d).ink(GREEN, { alpha: d.up, mode: 'screen' });
}
/* The same in the HUD view, whose photo has bare glass already: T puts the middle of the page, its scale and its
   lean there. What the cautions blank shows the photo again. */
function over(c, d, T) {
  if (!d.up) return;
  c.save(); c.transform(...T);
  picture(c, d, 0, 0);
  if (d.cautions) { c.clearRect(...pages.cautionStrip(d)); pages.cautions(pen(c, 0, 0), d).ink(GREEN, { alpha: d.up, mode: 'screen' }); }
  c.restore();
}
const FACES = { l: ['glassL', 630, 345], r: ['glassR', 1253, 345] };

/* who the warning receiver hears, by the clock */
export const heardWords = S => threats(S).map(e => `${e.s} (${e.is}) ${{ search: 'searching', track: 'tracking you', launch: 'guiding a missile' }[e.radar]} at ${Math.round(e.rel / 30) % 12 || 12} o'clock`).join(', ');
/* the page in words */
function words(S, n, cautions) {
  const d = CONTENT[n](S);
  const more = {
    fcs: () => (d.x ? 'X in the flap and aileron channels' : S.fcsBit.run ? 'surfaces moving, FCS IN TEST' : `no X, LEF ${d.lef} TEF ${d.tef} STAB ${d.stab}`),
    bit: () => 'FCS-MC ' + d.groups[0] + ', NAV ' + d.groups[4] + ', EW ' + d.groups[7], fcsmc: () => 'FCSA and FCSB ' + d.fcsBit,
    chklst: () => `A/C WT ${d.wt}, STAB POS ${d.stab} NU`,
    hud: () => `${d.ias} kt, ${d.alt} ft${d.from === 'R' ? ' radar' : d.from ? ' barometric, B flashing' : ''}, heading ${pad(heading(S), 3)}, AOA ${d.alpha}`,
    jdam: () => gpsWords(S, 'jdam'), msn: () => gpsWords(S, 'msn'), flir: () => flirWords(S),
    stores: () => d.gps && !d.aa ? (d.arm ? 'ARM, ' : 'SAFE, ') + gpsWords(S, 'stores') : (d.arm ? 'ARM' : 'SAFE') + (d.sms && d.sms.shots ? ', A/G' + (d.sms.sta ? `, 68R chosen: ${d.sms.rkt}, ${d.sms.fire}, MTR ${d.sms.mtr}` : d.sms.gun ? `, GUN chosen: ${d.sms.cannon}, ${d.sms.shot.toUpperCase()}, ${d.sms.rate.toUpperCase()}` : '') : d.sms ? ', A/G' + (d.sms.sta ? `, ${d.sms.bomb} chosen, PROG ${d.sms.prog}: ${d.sms.mode}, MFUZ ${d.sms.mfuz}${d.sms.bomb === 'RE' ? '' : `, EFUZ ${d.sms.efuz}, DRAG ${d.sms.drag}`}${d.sms.mfuz === 'VT' && d.sms.bomb === 'RE' ? `, HT ${d.sms.ht}` : ''}, QTY ${d.sms.qty}, MULT ${d.sms.mult}${d.sms.qty > 1 ? `, INT ${d.sms.int} FT` : ''}` : '') + (d.sms.menu ? `, choosing ${d.sms.menu.toUpperCase()}` : '') : d.sel === 'G' ? `, gun, ${d.rounds} rounds, ${{ m50: 'M50', pgu: 'PGU' }[d.shot]}, ${d.rate.toUpperCase()}` : d.aa ? ', A/A, ' + weaponWords(S) : d.ag ? ', A/G' : ''),
    mav: () => d.mav ? mavWords(S) : 'no Maverick', radar: () => [d.power, d.stt ? 'locked' : d.acm ? 'ACM ' + d.acm.toUpperCase() : d.mode, d.at ? `at ${d.at.r.toFixed(1)} nm` : d.hits.length + d.track.length ? 'contacts: ' + (d.hits.length + d.track.length) : '', d.shoot ? 'SHOOT' : ''].filter(Boolean).join(', '), map: () => d.rdr ? [d.power, d.rdr.mode, d.rdr.track ? `GMTT on ${d.rdr.speed} kt heading ${d.rdr.hdg}, ${d.rdr.bricks[0][0]} nm` : `${d.rdr.bricks.length} moving`, d.rdr.own ? 'TDC here' : ''].filter(Boolean).join(', ') : d.power,
    ew: () => [`ALE-47 ${d.ale}${d.box ? `, chaff ${d.chaff}, flares ${d.flare}` : ''}`, d.rwr ? '' : 'ALR-67 off', heardWords(S), d.hudOn ? 'HUD boxed' : ''].filter(Boolean).join(', '), hsi: () => hsiWords(S),
  }[n];
  const c = cautions ? cautionList(S) : [];
  return PAGES[n] + (more ? ', ' + more() : '') + (c.length ? '. Cautions: ' + c.slice(-4).join(', ') + (c.length > 4 ? ` and ${c.length - 4} more` : '') : '');
}

function ddi(id, x, y, w, h, name, side, T = null) {
  const knob = KNOB[side];
  return {
    id, view: T ? 'hud' : 'front', kind: 'inst', x, y, w, h, name, art: T ? null : art,
    smooth: { lef: 1.4, tef: 1.4, ail: 1.4, rud: 2, stab: 2 },
    data(S) {
      const up = lit(S, side) * dimmer(S.sw[knob]);
      if (!up) return { up };
      const d = { up, ...content(S, shown(S, side)) };
      if (side !== 'l') return d; const cautions = cautionList(S);
      return d.page === 'mav' && !cautions.length ? d : { ...d, cautions, adv: advisories(S) };      // no advisories under the Maverick's picture: pages 440 and 449
    },
    draw(c, d, A) { T ? over(c, round(d), T) : tube(c, round(d), A, ...FACES[side]); },
    read(S) {
      if (!powered(S, side)) return S.sw[knob] === 'off' ? 'OFF' : 'dark, no generator on the line';
      return words(S, shown(S, side), side === 'l');
    },
  };
}
/* surfaces that are still moving read in whole degrees */
const round = d => { const o = { ...d }; for (const k of ['lef', 'tef', 'ail', 'rud', 'stab']) if (o[k] !== undefined) o[k] = n0(o[k]); return o; };

/* ---------------- the AMPCD ---------------- */
const SCR = [841.4, 593.4, 202.2, 201.7], AX = 942, AY = 693.5;

/* The quality is the drift you could expect, so it falls fast and then slowly to 0.5. */
const quality = S => (S.ins.complete ? '0.5' : S.ins.t < 12 ? 'NO ATT' : r1(Math.max(.6, 99 * Math.exp(-5.2 * S.ins.t / (S.ins.t + S.insLeft(S))))));

/* Which stretch of the map: over the water at the boat, inland otherwise. */
const atSea = S => S.sw.insKnob === 'cv' || S.air.ground > 0 || (flying(S) && S.air.alt < 5000);

function hsiData(S) {
  const a = S.air, up = flying(S), knob = S.sw.insKnob, aligning = (knob === 'cv' || knob === 'gnd') && !!S.ins.mode;
  /* the ship, when a step says where it is; a waypoint a long way off otherwise */
  const ship = up && a.rng !== null && a.brg !== null;
  const gs = n0(a.tas), rng = ship ? a.rng : up ? Math.max(2, 42.6 - gs * S.t / 3600) : 0, ete = up && gs ? rng / gs * 3600 : 0;
  const align = aligning ? (S.ins.mode === 'cv' ? 'CV CBL' : 'GRND') : '';
  const wpt = align === 'CV CBL' ? null : ship ? n0(around(a.brg)) : up ? 118 : 311;
  return {
    hdg: level(S) ? Math.round(around(a.hdg) * 5) / 5 : 0, track: Math.round((level(S) ? around(a.hdg) : 0) + (up ? 0 : 7)),
    map: S.ins.complete, sea: S.ins.complete && atSea(S), night: S.sw.ampcdDayNgt === 'ngt',
    pos: S.ins.aligned && knob === 'ifa' ? 'POS/AINS' : 'POS/INS', menu: menu(S), clock: clock(S.t), wp: up ? '1' : '0',
    wpt, brg: pad(wpt === null ? 0 : wpt, 3) + '\u00b0', rng: r1(rng), ete: `${pad(Math.floor(ete / 3600))}:${pad(Math.floor(ete / 60) % 60)}:${pad(Math.floor(ete % 60))}`,
    tas: Math.max(70, gs), gs, align, qual: align ? quality(S).padStart(quality(S).length > 4 ? 0 : 5) : '',
    time: align ? ` ${Math.floor(S.ins.t / 60)}:${pad(Math.floor(S.ins.t % 60))}` : '', ok: S.ins.complete,
    std: aligning && !S.ins.complete ? (S.ins.stored ? 'boxed' : 'yes') : '',
    ...(S.gps && S.strike ? gpsHsi(S) : {}),
  };
}

/* Dark glass: the cockpit's light falls on it from the upper left. */
function glass(c, on) {
  const [x, y, w, h] = SCR, g = c.createLinearGradient(x, y, x + w * .8, y + h);
  const k = on ? 1.15 : 1;
  const col = (r, q, b) => `rgb(${n0(r * k)},${n0(q * k)},${n0(b * k)})`;
  g.addColorStop(0, col(35, 40, 44)); g.addColorStop(.38, col(27, 31, 35)); g.addColorStop(.62, col(15, 18, 20)); g.addColorStop(1, col(11, 13, 15));
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
/* the screen sits a little behind its frame */
function recess(c) {
  const [x, y, w, h] = SCR;
  for (const [x1, y1, a] of [[x, y + 5, .5], [x + 4, y, .4]]) {
    const g = c.createLinearGradient(x, y, x1, y1);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(x, y, w, h);
  }
}

/* The map turns under you, track up. It is one screenful, photographed heading 133;
   past its edges it carries on as its own reflection. */
const TILE = 196, SHOT = 133;
function chart(c, d, A) {
  const [x, y, w, h] = SCR, rot = SHOT - d.hdg, k = rot * Math.PI / 180;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const px = d.sea ? -76 : 0, py = d.sea ? 12 : 0;   // what is under the aircraft, from the middle of the sheet
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const u = i * TILE + px, v = j * TILE + py - 4.5;
    if (Math.hypot(u, v) > 290) continue;
    A.put('map', { rot, sx: i % 2 ? -1 : 1, sy: j % 2 ? -1 : 1,
                   dx: AX + u * Math.cos(k) - v * Math.sin(k) - 547, dy: AY + 4.5 + u * Math.sin(k) + v * Math.cos(k) - 98.5 });
  }
  /* turned down, or nothing could be read over it */
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = d.night ? 'rgb(70,72,80)' : 'rgb(128,130,136)';
  c.fillRect(x, y, w, h);
  c.restore();
}

function hsiWords(S) {
  const d = hsiData(S), left = S.insLeft(S);
  if (!S.ins.mode && !S.ins.complete) return 'INS not aligning';
  if (d.align) return `${S.ins.mode === 'cv' ? 'CV' : 'GRND'} QUAL ` + (d.ok ? '0.5 OK, aligned' : `${quality(S).trim()}, ${Math.floor(left / 60)}:${pad(Math.floor(left % 60))} to go`);
  return `${d.pos}, heading ${pad(heading(S), 3)}` + (d.scl ? `, ${d.dsg ? 'TGT' : 'WYPT'} ${d.wp}, ${d.rng} nm${d.lar ? d.lar.rings ? ', launch circles' : ', in zone' : ''}` : '');
}

const ampcd = {
  id: 'scAmpcd', view: 'front', kind: 'inst', x: 840, y: 592, w: 205, h: 204, name: 'AMPCD', art,
  smooth: { lef: 1.4, tef: 1.4, ail: 1.4, rud: 2, stab: 2 },
  data(S) {
    const up = lit(S, 'm'), n = shown(S, 'm');
    return !up ? { up } : n === 'hsi' ? { up, page: n, ...hsiData(S) } : { up, ...content(S, n) };
  },
  draw(c, d, A) {
    glass(c, d.up > 0);
    if (d.up && d.map) { c.save(); c.globalAlpha = d.up; chart(c, d, A); c.restore(); }
    recess(c);
    if (!d.up) return;
    if (d.page !== 'hsi') {                          // a DDI's page, on a slightly smaller screen
      c.save();
      c.beginPath(); c.rect(...SCR); c.clip();
      c.translate(AX, AY); c.scale(.92, .92);
      picture(c, round(d), 0, 0);
      c.restore();
      return;
    }
    const p = pen(c, AX, AY);
    /* a little shade behind the lettering, which the map would otherwise swallow */
    if (d.map) { pages.hsi(p, d); p.ink('rgb(12,22,10)', { alpha: d.up * .5, width: 1.7, halo: .3 }); }
    pages.hsi(p, d);
    p.ink(d.map ? 'rgb(86,226,30)' : GREEN, { alpha: d.up, width: d.map ? .84 : .76 });
  },
  read: S => (powered(S, 'm') ? words(S, shown(S, 'm'), false) : S.sw.ampcdBright === 'off' ? 'OFF' : 'dark, no generator on the line'),
};

export const gauges = [
  ddi('scDdiL', 516, 233, 225, 225, 'LEFT DDI', 'l'),
  ddi('scDdiR', 1142, 233, 223, 224, 'RIGHT DDI', 'r'),
  ampcd,
  ddi('hudDdiL', 309, 700, 317, 309, 'LEFT DDI', 'l', [1.425, -.012, .025, 1.396, 466, 854.5]),
  ddi('hudDdiR', 1186, 698, 293, 300, 'RIGHT DDI', 'r', [1.348, -.012, -.012, 1.345, 1332.8, 844]),
];
