/* A PLACEHOLDER, for the logic tests only: written by sheet/jf17_contract.py. The real ones get the clean faces of the photo. */
import { oxyBlink, warnings } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  warnings({ id:'warnP', view:'warn', name:'WARNING PANEL' }),
  oxyBlink({ id:'oxyG', view:'warn', name:'OXY BLINK' }),
];
