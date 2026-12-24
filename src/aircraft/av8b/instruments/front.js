/* A PLACEHOLDER, for the logic tests only: written by sheet/av8b_contract.py. The real dials are cut out of the photo. */
import { cautLts, channels, modeLts, mpcd, odu, ufc, warnLts } from './glass.js';
import * as own from '../systems.js';

export const gauges = [
  ufc({ id:'ufc', view:'front', name:'UP-FRONT CONTROL' }),
  odu({ id:'odu', view:'front', name:'OPTION DISPLAY' }),
  channels({ id:'chans', view:'front', name:'COMM CHANNELS' }),
  mpcd({ id:'mpcdL', view:'front', side:'l', name:'LEFT MPCD' }),
  modeLts({ id:'modeLts', view:'front', name:'MASTER MODE LIGHTS' }),
  warnLts({ id:'warnR', view:'front', name:'WARNING LIGHTS' }),
  cautLts({ id:'cautL', view:'front', name:'CAUTION LIGHTS' }),
];
