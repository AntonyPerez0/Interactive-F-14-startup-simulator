/* A PLACEHOLDER, for the logic tests only: written by sheet/mig21_contract.py. The real dials are cut out of the photo. */
import { LENS, gearLts, lens } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  gearLts({ id:'gearLts', view:'lfront', name:'WHEELS AND FLAPS' }),
  lens({ id:'stabLt', view:'lfront', name:'AUTOPILOT STAB LIGHT', items:LENS.stab_lfront }),
];
