/* ============================================================
   CORE · STATS
   Keeps a record of what you have run and how it went, in the
   browser's own storage. Nothing leaves the machine, and it works
   on a static host with no backend.

   Every call is wrapped, because storage throws in private windows
   and in some embedded viewers. If it is unavailable the trainer
   still works, it just forgets between reloads.
   ============================================================ */

const KEY = 'dcs-trainer-stats-v1';

/* What a procedure is filed under. Several aircraft have a 'cold-start', so the
   aircraft goes in front. The first two were filed by the bare id, and stay so:
   nobody loses the times they have already set. */
const BARE = ['f14b', 'fa18c'];
export const statId = (aircraft, id) => BARE.includes(aircraft) ? id : aircraft + '/' + id;

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : { procs: {} };
  } catch (e) {
    return { procs: {} };
  }
}

function write(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch (e) { return false; }
}

/* Runs that got to the end with nothing skipped. Records from before this was
   counted say only how the last one went. */
export const wholeRuns = r => r.whole ?? Math.max(r.clean, r.completed && !r.skips ? 1 : 0);

export function createStats() {
  let data = read();
  let live = write(data);          // false when storage is unavailable

  const rec = id => (data.procs[id] ||= {
    runs: 0, completed: 0, clean: 0, best: null, last: null, lastAt: null,
  });
  const told = [];                 // who wants to hear that a run has ended

  return {
    get available() { return live; },

    /* a run begins. `open` stays set until it is finished, so the menu can tell
       a run you walked away from. Records saved before it existed lack it. */
    started(id) {
      const r = rec(id);
      r.runs++;
      r.startedAt = Date.now();
      r.open = true;
      live = write(data);
    },

    /* A run ends, with how it went. `again` is the same run come to its end once
       more, after going back to what was skipped: that is not another run, and it
       sets no time. */
    finished(id, { seconds, skips, faults, missed = 0, again = false }) {
      const r = rec(id);
      r.whole = wholeRuns(r) + (skips === 0 ? 1 : 0);
      if (!again) r.completed++;
      r.last = seconds;
      r.lastAt = Date.now();
      r.open = false;
      r.skips = skips;               // how the last one went, for the menu
      r.faults = faults;
      const clean = !again && skips === 0 && faults === 0 && missed === 0;
      if (clean) r.clean++;
      // only a clean run counts for a best time — otherwise skipping wins
      const isBest = clean && (r.best === null || seconds < r.best);
      if (isBest) r.best = seconds;
      live = write(data);
      told.forEach(fn => fn(id, skips === 0));
      return { isBest, clean, best: r.best };
    },
    onFinish(fn) { told.push(fn); },

    of(id) { return data.procs[id] || null; },

    /* which of these was used most recently, or null if none has been */
    latest(ids) {
      const when = id => { const r = data.procs[id]; return Math.max(r.startedAt || 0, r.lastAt || 0); };
      return ids.filter(id => data.procs[id])
        .reduce((a, b) => (a === null || when(b) >= when(a) ? b : a), null);
    },

    /* totals for the hangar */
    summary() {
      const all = Object.values(data.procs);
      return {
        runs: all.reduce((n, r) => n + r.runs, 0),
        completed: all.reduce((n, r) => n + wholeRuns(r), 0),
        clean: all.reduce((n, r) => n + r.clean, 0),
        attempted: all.length,
      };
    },

    clear() {
      data = { procs: {} };
      live = write(data);
    },
  };
}

export const mmss = s =>
  s == null ? '—' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
