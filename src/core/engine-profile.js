/* ============================================================
   CORE · ENGINE PROFILE
   What a jet sounds like, as plain figures. BASE is a middling modern twin and
   is heard in any jet that says nothing about itself, so a new one is never
   silent. A jet's own `sound` gives only what is different about it: objects are
   laid over these, lists replace them, null takes a thing away.

   Shaft speeds and blade counts are the real engines', from NASA reports and the
   makers' figures where those were found. Third-octave shapes are measurements
   too: the air conditioning is NATO's of an F-16A cockpit, the wind its Harrier's.
   How loud one thing is against another could mostly not be found and was set by
   measuring renders against recordings of real jets (tools/measure-sound.mjs).

   Levels are dB RMS of that one voice before the canopy and the helmet.
   A curve is a list of [N2 %, value].
   ============================================================ */

const T = [50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000];
const AIR = [-20, -14, -13, -9, -6, -6, -3, 0, -4, -4, 1, 0, 0, 0, -2, -3, -6, -13, -15, -15, -14, -15, -16];
const WIND = [-20, -17, -8, -9, -9, -13, -7, -6, -4, -5, -1, 0, 0, -1, -2, -3, -4, -6, -9, -12, -14, -17, -20];
const thirds = l => T.map((f, i) => [f, l[i]]);

export const BASE = {
  seed: 1, trim: -4.5,                                            // the dice, and dB on everything
  engines: { L: { pan: -.3 }, R: { pan: .3, off: .0021, coreOff: -.0017, gain: -.5 } },      // which, how far to the side, how much faster than told, dB
  n2Full: 14900,                                                  // rpm at 100 %
  n1: [[0, 0], [10, 150], [18, 420], [26, 660], [40, 1200], [55, 2050], [69.3, 3141], [74.5, 3992], [79.7, 5113], [83.9, 6051], [87.8, 6858], [92.2, 7510], [98.2, 8187], [100, 8240]],      // the fan's rpm, by N2
  fan: { rpm: 8215, blades: [32, 42, 52], second: -11, sum: -11, twice: -15 },      // blades of its stages, and the later ones, their sums and the octave of the first against the first, dB
  buzz: { rpm: 8215, wander: .03, saw: { to: 26, knee: 7, fall: 2.2 } },    // the rasp of a fan going supersonic
  core: { rpm: 14900, gear: 3.49, gearLevel: -9 },                          // shaft hum and accessory gears
  whine: { rpm: 14900, blades: 30 },                                        // the compressor's, on the same shaft
  roar: [[40, -12], [63, -7], [100, -3], [160, 0], [250, 0], [400, 0], [630, -.5], [1000, -2.5], [1600, -6], [2500, -13], [4000, -20]],
  levels: {
    fan: [[0, -80], [4, -58], [12, -43], [25, -35], [45, -31], [60, -31], [70, -31.5], [90, -31], [100, -32]],
    core: [[0, -80], [3, -64], [10, -46], [25, -36], [50, -34], [70, -35], [85, -34], [100, -33]],
    whine: [[0, -80], [3, -67], [10, -49], [25, -39], [40, -38], [55, -43], [70, -50], [76, -51], [84, -100]],      // what climbs during a start, and is gone in the rest once it idles. At power the roar buries it, and it lets go of its nodes
    buzz: [[0, -80], [5, -65], [40, -50], [70, -46], [78, -40], [84, -30], [98, -26], [100, -26]],
    roar: [[0, -80], [18, -52], [50, -44], [70, -39], [80, -33], [90, -27.5], [98, -24], [105, -23]],
    roarRate: [[0, .5], [70, .6], [86, .85], [98, 1], [105, 1.05]],         // its pitch, as playing speed
    burn: [[0, -40], [18, -27], [30, -28], [50, -32], [70, -33.5], [86, -33], [98, -30]],      // the rumble of the fire itself
    burnRate: [[0, 3.4], [18, 3.4], [40, 2.8], [70, 2], [98, 1.7]],
  },
  low: [[25, -14], [40, -5], [63, 0], [90, 0], [125, -2], [180, -5], [250, -10], [400, -18], [800, -32]],
  burner: { level: -28, roar: 2.5, rate: 1.15 },
  thump: { light: -21, burner: -17, gear: -26 },
  air: { level: -28, noise: thirds(AIR) },                        // conditioned air
  wind: { level: -21, noise: thirds(WIND) },                      // over the canopy, at 350 kt
  roll: { level: -30, legs: -30 },                                // the wheels at 60 kt, the legs in the wind at 180
  fans: { power: -39, avionics: -40, lines: [[318, 0, -6, .02, .4], [571, -5, -9, .02, .4], [636, -7, -12, .02, .4], [900, -120, 6, .4], [450, -120, 5, .35]] },      // cooling fans, Hz
  hum: { level: -51, lines: [[1, 0, -30, .002, .12], [2, -3, -30, .002, .12], [3, -8, -30, .002, .12], [4, -9, -30, .002, .12], [6, -16, -30, .002, .12]] },      // 400 Hz supply
  /* a small turbine: what starts the engines, and the shape of its rush, seconds up and down */
  turbine: { from: 'apu', up: 9, down: 14, rpm: 60000, wander: .05,
    lines: [[1, 0, -5, .01, .7], [2, -10, -120], [.44, 0, -2, .05, .6], [.155, -1, -1, .05, .6], [8, 7, 6, .014, .8], [5.3, 4, 3, .014, .8]],
    level: [[0, -90], [5, -53], [30, -41], [70, -37], [100, -36]],
    noise: [[40, -22], [63, -13], [100, -4], [160, 0], [250, 0], [315, -1], [500, -4], [800, -8], [1250, -8], [2000, -7], [3150, -8], [5000, -14]],
    rush: [[0, -90], [5, -58], [30, -44], [60, -36], [100, -32]] },
  /* the air turbine on the engine itself: `rpm` is its shaft with the engine at 50 % */
  starter: { rpm: 8000, wander: .04, lines: [[12, 0, 0, .02, .8], [24, -8, -8, .02, .9], [8, -120, 6, .35]], level: [[0, -46], [5, -36], [18, -30], [40, -30], [50, -32]] },
  /* what moves by itself: seconds from end to end, dB and playing speed of its motor or jack, and of the knock at the end */
  works: { rpm: 3600, wander: .08, lines: [[4, -3, -2, .06, .9], [8, -9, -7, .05, .9], [11.3, -11, -6, .05, .9], [6, -120, 2, .35], [13, -120, -2, .4]] },
  moves: {
    canopy: { secs: 6, level: -31, rate: .8, stop: -24 },
    gear: { secs: 5, level: -27, rate: 1.15, stop: -21, rest: 1 },          // `rest` is where it is while nothing says
    flaps: { secs: 5, level: -33, rate: 1, stop: -36 },
    brake: { secs: 2.5, level: -31, rate: 1.3, stop: -30 },
    sweep: { secs: 7, level: -31, rate: .7, stop: -34 },
  },
  helmet: { shelf: [520, -7.5], low: [2250, .62], low2: [4300, .7] },       // lighter than a real one, which leaves almost no whine
  canopy: { open: [5200, 1.5], shut: [1400, -6], room: [118, 1.1, 1.5], lift: 2 },      // what it lets in, Hz and dB; the closed cockpit as a small room, Hz, Q, dB
};

const plain = v => v && typeof v === 'object' && !Array.isArray(v);
const over = (a, b) => { const o = { ...a }; for (const k in b) o[k] = plain(b[k]) && plain(a[k]) ? over(a[k], b[k]) : b[k]; return o; };

/* The lines of a fan with stages of these many blades. Two stages also sing at the sum of theirs. */
function fanLines({ blades: [a, b, c], second: s, sum, twice }) {
  return [[a, 0, -5, .012, .45], [a - 1, -13, -14, .012, .8], [a + 1, -14, -15, .012, .8], [a - 2, -19, -120], [a + 2, -20, -120],
    [b, s, s, .012, .6], [c, s - 2, s - 2, .012, .6], [a * 2, twice, twice, .014, .8], [a + b, sum, sum - 1, .012, .7], [a + c, sum, sum - 1, .012, .7], [a * .9, -120, -3, .3]];
}
function coreLines({ gear, gearLevel: g }) {
  return [[1, -2, -3, .06, .7], [2, -6, -8, .06, .8], [3, -11, -12, .06, .8], [gear, g, -14, .02, .5], [gear * 2, -17, -19, .02, .6], [10.7, -20, -20, .02, .7]];
}
const whineLines = ({ blades: n }) => [[n, 0, -1, .013, .7], [n - 1, -13, -120], [n + 1, -14, -120], [n * 1.27, -6, -6, .015, .7]];

/* The whole profile of a jet. With no word of its engines, `keys` says which it has. */
export function profileOf(own, keys = ['L', 'R']) {
  const P = over(BASE, own || {});
  if (own && own.engines) P.engines = own.engines;                // one in the middle is not a third
  else if (keys.length === 1) P.engines = { [keys[0]]: { pan: 0 } };
  P.fan = { wander: .035, ...P.fan }; P.core = { wander: .03, ...P.core }; P.whine = { wander: .03, ...P.whine };
  P.fan.lines ||= fanLines(P.fan);
  P.core.lines ||= coreLines(P.core);
  P.whine.lines ||= whineLines(P.whine);
  return P;
}
