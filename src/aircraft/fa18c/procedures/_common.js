/* Shared helper for the F/A-18C procedure files.

   Stamps each step with the view its target lives on, so "show me" switches to
   the right tab instead of hunting on whichever one is open. A target can be a
   switch or an instrument to read. The test suite checks this agreement for the
   F-14B; doing it here keeps the two aircraft honest in the same way. */
import { controls } from '../controls.js';
import { gauges } from '../gauges.js';

const VIEW = Object.fromEntries([...gauges, ...controls.filter(c => !c.tray)].map(c => [c.id, c.view]));

/* On from the start and needed all the way: what the displays run on, and the displays. */
export const LIT = ['battSw', 'lGen', 'rGen', 'ddiLBright', 'ddiRBright', 'ampcdBright'];

/* What a step waits for, in words, or nothing once the jet is there. */
export const slowTo = kt => s => s.air.ias > kt ? `Slowing: ${Math.round(s.air.ias)} kt. Wait for ${kt}.` : '';

export const stamp = steps => steps.map(s => ({
  ...s,
  view: s.view ?? (typeof s.tgt === 'string' ? VIEW[s.tgt] : undefined),
}));
