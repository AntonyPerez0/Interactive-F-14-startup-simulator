/* A PLACEHOLDER, for the logic tests only: written by sheet/jf17_contract.py. The real ones get the clean faces of the photo. */
import { clock, mfcd, status, ufcp } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  mfcd({ id:'mfcdL', view:'front', name:'LEFT DISPLAY', side:'l' }),
  mfcd({ id:'mfcdC', view:'front', name:'CENTER DISPLAY', side:'c' }),
  mfcd({ id:'mfcdR', view:'front', name:'RIGHT DISPLAY', side:'r' }),
  ufcp({ id:'ufcpG', view:'front', name:'UFCP' }),
  status({ id:'statG', view:'front', name:'STATUS LIGHTS' }),
  clock({ id:'clockG', view:'front', name:'CLOCK' }),
];
