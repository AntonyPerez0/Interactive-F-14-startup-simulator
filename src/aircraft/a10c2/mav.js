/* ============================================================
   A-10C II WARTHOG · THE MAVERICK
   The place for the MAV page of the right MFCD and for what the hats do while that screen is the sensor of interest. The screens, the tab, the buttons and the hats come here from desk.js, ccrp.js, systems.js and instruments/glass.js: what the
   page shows and what a hat does is filled in here. From Chuck's A-10C guide, pages 154 and 155 (the hats), 192-196 and 237, 331-346 (the one that sees heat) and 347-358 (the one that sees a laser, AGM-65L).

   S.mav   null in a drill without one. Else plain values that survive structuredClone: a push of a hat is taken back with them, hat() in ccrp.js. As soon as it is there the right MFCD has its MAV page, and the pod is on the left one if RUNS says
           side: 'L': podSide() in pod.js. Which of the two a hat works is sensor() in desk.js
   ============================================================ */
import { mfcdPage } from './systems.js';

/* its page is up, and lit */
export const mavUp = S => !!S.mav && mfcdPage(S, 'R') === 'mav';

/* ---------------- the buttons of its page ---------------- by their numbers, for desk.js: what they do, (S, sim) => …, and what stands beside them */
export const mavKeys = () => ({});
export const mavSays = () => ({});
/* ---------------- what the page shows ---------------- plain values for PAGES.mav in instruments/glass.js, and the same in words */
export const mavShows = () => ({});
export const mavReads = () => '';

/* ---------------- the hats, with its screen as the sensor of interest ---------------- all of them: say(words) for what does not go. In brackets what the guide has there, pages 154 and 155 */
const not = say => say('Not needed in here.');
export const mavHats = {
  slew: (S, say) => not(say),                                               // [slew MAV]
  field: (S, say) => not(say),                                              // China hat FORWARD [FOV change]
  cage: (S, say) => not(say),                                               // China hat AFT [recage, manual sequence]
  slave: () => {},                                                          // China hat FORWARD, HELD [slave all to SPI]: whichever sensor is the one of interest, and after the pod. Without a word, for the pod has its own
  track: (S, say) => not(say),                                              // TMS FORWARD [track]
  spi: (S, say) => not(say),                                                // TMS FORWARD, HELD [make SPI]
  still: (S, say) => not(say),                                              // TMS AFT [ground stabilise]
  boat: () => {},                                                           // (S, to): 'fwd', 'centre', 'aft' [what is hot is dark or light; with the AGM-65L the figures of its code, page 349]
};
