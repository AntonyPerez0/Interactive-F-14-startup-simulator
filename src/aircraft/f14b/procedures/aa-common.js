/* F-14B · what the air to air drills share. */
import { warming, warmText } from '../systems.js';

/* Right from the start, and to stay so: the radar is cooled by the bleed air and runs
   off the generators. */
export const KEEP = ['airSource', 'masterGenL', 'masterGenR'];

/* What has to come before a shot, and what it waits for once that is all right. After
   the shot, number `n` of them, nothing has to. */
export const shot = (first, wait = warmText, n = 1) => {
  const pre = s => s.bvr.fired < n && first(s);
  return { first: pre, wait: s => pre(s) ? '' : wait(s) };
};
export const trigger = s => warming(s) ? null : 'trigger';

/* The steps that only mean anything while he is locked. */
export const locked = s => !!s.bvr && s.bvr.sttLock !== null;
export const LOCKED = { first: s => !locked(s) && 'comms:jester',
  wait: s => locked(s) ? '' : 'The lock is gone. Ask Jester to lock him up again: C+2, then C+1.' };
