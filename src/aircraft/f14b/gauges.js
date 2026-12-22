/* ============================================================
   F-14B · INSTRUMENTS
   One file per part of the cockpit, in instruments/. See
   core/instruments.js for what an instrument is.
   ============================================================ */
import { gauges as engine } from './instruments/engine.js';
import { gauges as flight } from './instruments/flight.js';
import { gauges as displays } from './instruments/displays.js';
import { gauges as rio } from './instruments/rio.js';

export const TAPE_CH = { l: 0, r: 37, w: 10 };
export const gauges = [...engine, ...flight, ...displays, ...rio];
