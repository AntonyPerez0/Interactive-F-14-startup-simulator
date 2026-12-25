/* A PLACEHOLDER, for the logic tests only: written by sheet/jf17_contract.py. The real ones get the clean faces of the photo. */
import { altTape, hud, speedTape } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  hud({ id:'hud', view:'hud', name:'HUD' }),
  speedTape({ id:'asi', view:'hud', name:'HUD, AIRSPEED' }),
  altTape({ id:'alt', view:'hud', name:'HUD, ALTITUDE' }),
];
