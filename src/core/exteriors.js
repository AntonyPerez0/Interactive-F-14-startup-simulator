/* ============================================================
   CORE · THE JETS FROM OUTSIDE
   One jet in the air for each aircraft, for the screens before the
   cockpit, the curtain on the way in and the card at the end.

     sky    the whole picture, for a wide screen
     near   a square one, close in: phones, and beside the procedures
     tall   the first thing a phone shows, with sky above for the title

   An aircraft with none here is shown by its own front panel instead,
   so a new jet needs nothing from this file to work. Its colours are
   in style.css, under [data-jet].
   ============================================================ */
export const EXTERIORS = {
  f14b:  { sky:'assets/ext/f14b-sky.jpg',  near:'assets/ext/f14b-near.jpg', tall:'assets/ext/f14b-tall.jpg' },
  fa18c: { sky:'assets/ext/fa18c-sky.jpg', near:'assets/ext/fa18c-near.jpg' },
  f16c:  { sky:'assets/ext/f16c-sky.jpg',  near:'assets/ext/f16c-near.jpg' },
  a10c2: { sky:'assets/ext/a10c2-sky.jpg', near:'assets/ext/a10c2-near.jpg' },
  f15e:  { sky:'assets/ext/f15e-sky.jpg',  near:'assets/ext/f15e-near.jpg' },
  f4e:   { sky:'assets/ext/f4e-sky.jpg',   near:'assets/ext/f4e-near.jpg' },
};
