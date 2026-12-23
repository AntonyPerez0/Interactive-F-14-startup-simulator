/* F-14B · what the two landings share. */
import { nextOf, unfit, wingsText, SWEEP } from '../systems.js';

/* "At 250 kt, gear down" is not done at 300: the words a step gives while the jet is
   still too fast for it. */
export const slowing = (kt, what) => s => s.air.ias > kt + .5 ? `Slowing: ${Math.round(s.air.ias)} kt. ${what} at ${kt}.` : '';

/* The thumb switch does nothing until the emergency handle is stowed and MASTER RESET
   has given the wings back to the computer. */
const handle = s => s.sw.wingSweep !== 'detent' ? 'wingSweep' : !s.cadcReset && 'masterReset';
export const AFT = { tgt:'sweepThumb', first:handle, ctx:['wingSweep'], view:'consoles',
  wait:s=>handle(s) ? '' : wingsText(s, SWEEP.aft),
  done:s=>s.sw.wingSweep==='detent'&&s.sweep>=67.5 };
export const STOWED = kt => ({ tgt:'sweepThumb', first:handle, ctx:['wingSweep'], view:'consoles',
  wait:s=>slowing(kt, 'Wings')(s) || (handle(s) ? '' : wingsText(s, SWEEP.forward)),
  done:s=>s.sw.wingSweep==='detent'&&s.sweep<=20.5 });

/* DLC will not engage with the flaps up. */
export const DLC = { first:s=>s.sw.flapsLever!=='down' && 'flapsLever', ctx:['flapsLever'], tgt:'dlc', done:s=>s.dlcActive };

/* From the landing checklist to the touchdown. What is not as it has to be is pointed
   at, and the step waits for it. Up again is for when she has stopped. */
export const FIT = { keeps:['gearHandle','flapsLever','hookHandle','wingSweep'], ctx:['gearHandle','flapsLever','hookHandle','sweepThumb'],
  first:s=>{ const no = unfit(s); return no && !wingsText(s, SWEEP.forward) && no[0]; },
  wait:s=>wingsText(s, SWEEP.forward) || (unfit(s) || ['', '', '']).slice(1).join(' ').trim() };

export const NO_CAUTIONS = { t:'MASTER CAUTION — <b>out</b>, both generators <b>NORM</b>',
  note:'Find a fault out here, not in the pattern. The caution panel says which system it is.',
  tgt:s=>s.sw.masterGenL==='norm'&&s.sw.masterGenR==='norm' ? 'masterCaution' : nextOf(s,[['masterGenL','norm'],['masterGenR','norm']]),
  ctx:['masterCaution','masterGenL','masterGenR'],
  done:s=>s.sw.masterGenL==='norm'&&s.sw.masterGenR==='norm'&&!s.caution.masterCaution };
