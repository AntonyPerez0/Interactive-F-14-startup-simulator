/* ============================================================
   F/A-18C HORNET · INSTRUMENTS
   One file per part of the cockpit, in instruments/. See
   core/instruments.js for what an instrument is.
   ============================================================ */
import { gauges as ddi } from './instruments/ddi.js';
import { gauges as ifei } from './instruments/ifei.js';
import { gauges as dials } from './instruments/dials.js';
import { gauges as hud } from './instruments/hud.js';

export const gauges = [...hud, ...ddi, ...ifei, ...dials];
