/* ============================================================
   F-14B · SOUND
   What is different from core/engine-profile.js, and why. Two F110-GE-400 a long
   way apart, so each is heard mostly on its own side, about 3 dB more there while it runs alone, and the two beat. No cockpit measurement
   of an F-14 was found: the fan is the F110-GE-129's as NASA measured it, its 32
   first-stage blades rest on one source, and the levels are a judgement.

   A cart outside, its turbine at 42,000 rpm, gives current and air. The cockpit is long
   and deep for two, so it booms lower than a single-seater's, and once an engine runs the
   conditioned air grows over most of it. In the game nobody lights the burners.
   ============================================================ */
export const sound = {
  seed: 1400, trim: -4.5,
  engines: { L: { pan: -.4 }, R: { pan: .4, off: .0023, coreOff: -.0021, gain: -.6 } },
  n2Full: 14934,
  fan: { second: -13, sum: -24, twice: -21 },                                 // its air covers little up there, and a lone line over 3 kHz is the first thing to tire of
  canopy: { room: [84, .8, 3] },
  air: { level: -28.5, noise: [[50, -10], [80, -4], [125, 0], [200, 1], [315, 0], [500, -1], [800, -3], [1250, -6], [2000, -11], [3150, -16], [5000, -21]] },
  wind: { level: -22, rate: .8 },
  levels: {
    fan: [[0, -80], [4, -58], [12, -43], [25, -36], [45, -33], [70, -34.4], [90, -32.5], [100, -33]],
    burn: [[0, -40], [18, -27], [30, -27.5], [50, -30], [70, -31.5], [86, -33], [98, -33]],
    whine: [[0, -80], [3, -67], [10, -49], [25, -39], [40, -38], [55, -44], [70, -61], [76, -62], [84, -100]],
    roar: [[0, -80], [18, -52], [50, -43], [70, -37], [80, -31.5], [90, -26.5], [98, -23.5], [105, -22]],
  },
  turbine: { from: 'cart', up: 5, down: 14, rpm: 42000,
    lines: [[1, 0, -6, .008, .6], [2, -9, -120], [2.378, -4, -4, .01, .6], [.21, 2, 0, .06, .5], [12.66, 6, 5, .011, .8], [15.04, 10, 9, .011, .8], [17.4, 5, 4, .011, .8]],
    level: [[0, -90], [5, -55], [30, -42], [70, -38], [100, -37]], rush: [[0, -90], [5, -56], [30, -43], [60, -35], [100, -30]],
    noise: [[40, -12], [63, -8], [100, -4], [160, 0], [250, -1], [315, -4], [500, -11], [800, -15], [1250, -13], [2000, -8], [3150, -9], [5000, -14]] },
  starter: { rpm: 7467, lines: [[14, 0, 0, .02, .8], [28, -8, -8, .02, .9], [9, -120, 7, .3], [5, -120, 5, .4]] },
};
