/* ============================================================
   F-14B · INSTRUMENTS
   One file per part of the cockpit, in instruments/. See
   core/instruments.js for what an instrument is.
   ============================================================ */
import { gauges as engine } from './instruments/engine.js';
import { gauges as flight } from './instruments/flight.js';
import { gauges as displays } from './instruments/displays.js';
import { gauges as rio } from './instruments/rio.js';
import { gauges as noLabels } from './instruments/labels.js';
import { gauges as hud } from './instruments/hud.js';

/* the painted out labels are part of the photo, so they go under everything */
export const gauges = [...noLabels, ...engine, ...flight, ...displays, ...rio, ...hud];
