/* A PLACEHOLDER, for the logic tests only: written by sheet/av8b_contract.py. The real dials are cut out of the photo. */
import { engPanel, mpcd } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  engPanel({ id:'engP', view:'frontR', name:'ENGINE PANEL' }),
  mpcd({ id:'mpcdR', view:'frontR', side:'r', name:'RIGHT MPCD' }),
];
