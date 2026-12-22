/* F-14B · what the two landings share. */
import { nextOf } from '../systems.js';

/* "At 250 kt, gear down" is not done at 300: the words a step gives while the jet is
   still too fast for it. */
export const slowing = (kt, what) => s => s.air.ias > kt + .5 ? `Slowing: ${Math.round(s.air.ias)} kt. ${what} at ${kt}.` : '';

/* The thumb switch does nothing until the emergency handle is stowed and MASTER RESET
   has given the wings back to the computer. */
const handle = s => s.sw.wingSweep !== 'detent' ? 'wingSweep' : !s.cadcReset && 'masterReset';
export const AFT = { tgt:'sweepThumb', first:handle, ctx:['wingSweep'], view:'consoles',
  done:s=>s.sw.wingSweep==='detent'&&s.sweep>=67.5 };
export const STOWED = { tgt:'sweepThumb', first:handle, ctx:['wingSweep'], view:'consoles',
  done:s=>s.sw.wingSweep==='detent'&&s.sweep<=20.5 };

export const NO_CAUTIONS = { t:'MASTER CAUTION — <b>out</b>, both generators <b>NORM</b>',
  note:'Find a fault out here, not in the pattern. The caution panel says which system it is.',
  tgt:s=>s.sw.masterGenL==='norm'&&s.sw.masterGenR==='norm' ? 'masterCaution' : nextOf(s,[['masterGenL','norm'],['masterGenR','norm']]),
  ctx:['masterCaution','masterGenL','masterGenR'],
  done:s=>s.sw.masterGenL==='norm'&&s.sw.masterGenR==='norm'&&!s.caution.masterCaution };
