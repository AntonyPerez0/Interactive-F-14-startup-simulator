/* ============================================================
   F-15E · INSTRUMENTS · OXYGEN, BACK SEAT
   The FLOW window, and what shows here but is worked in the view `wright`: the three FAIL
   lights and four switches of the TEWS and INTERIOR panels. The photo was taken in the air,
   with ICS, RWR and EWWS on; a cold jet has them off, so off is what is laid over the photo.
   ============================================================ */
import { art } from './woxy.art.js';
import { failLts } from './glass.js';
import * as own from '../systems.js';

const view = 'woxy';

/* The photo has the window black. The blinker is white while you breathe in */
const flow = { id: 'wOxyFlow', view, kind: 'inst', name: 'OXYGEN FLOW, REAR', art, x: 754, y: 356, w: 57, h: 31,
  data: S => ({ white: own.breath(S, 1) }),
  draw(c, d, A) { if (d.white) A.face('flowWhite'); },
  read: S => own.breath(S, 1) ? 'white' : 'black' };

const SWITCHES = { icsOff: S => S.sw.wIcs === 'off', rwrOff: S => S.sw.wRwr === 'off', ewwsOff: S => S.sw.wEwws === 'off', ltOn: S => S.sw.wLtTest === 'on' };
const switches = { id: 'wTews_woxy', view, kind: 'inst', deco: true, name: 'TEWS AND LT TEST SWITCHES', art, x: 872, y: 612, w: 456, h: 468,
  data: S => Object.fromEntries(Object.entries(SWITCHES).map(([k, is]) => [k, is(S) ? 1 : 0])),
  draw(c, d, A) { for (const k in SWITCHES) if (d[k]) A.face(k); },
  read: S => ['wIcs', 'wRwr', 'wEwws', 'wLtTest'].map(k => S.sw[k]).join(', ') };

export const gauges = [flow, switches, failLts({ id: 'wFailLts_woxy', view, deco: true, art })];
