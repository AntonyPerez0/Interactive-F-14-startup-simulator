/* ============================================================
   CORE · THE JETS FROM OUTSIDE
   One jet in the air for each aircraft, for the screens before the
   cockpit, the curtain on the way in and the card at the end.

     sky    the whole picture, for a wide screen
     near   a square one, close in: beside the procedures, and the end card
     tall   the first thing a phone shows, with sky above for the title
     band   a low wide one, for the other jets on a phone

   tools/make-ext.py cuts them. Any of the last two may be missing.
   An aircraft with none here is shown by its own front panel instead,
   so a new jet needs nothing from this file to work. Its colours are
   in style.css, under [data-jet].
   ============================================================ */
export const EXTERIORS = {                       // whole paths: tools/bundle.py looks for them
  f14b:  { sky:'assets/ext/f14b-sky.jpg', near:'assets/ext/f14b-near.jpg',
           tall:'assets/ext/f14b-tall.jpg', band:'assets/ext/f14b-band.jpg' },
  fa18c: { sky:'assets/ext/fa18c-sky.jpg', near:'assets/ext/fa18c-near.jpg',
           tall:'assets/ext/fa18c-tall.jpg', band:'assets/ext/fa18c-band.jpg' },
  f16c:  { sky:'assets/ext/f16c-sky.jpg', near:'assets/ext/f16c-near.jpg',
           tall:'assets/ext/f16c-tall.jpg', band:'assets/ext/f16c-band.jpg' },
  a10c2: { sky:'assets/ext/a10c2-sky.jpg', near:'assets/ext/a10c2-near.jpg',
           tall:'assets/ext/a10c2-tall.jpg', band:'assets/ext/a10c2-band.jpg' },
  f15e:  { sky:'assets/ext/f15e-sky.jpg', near:'assets/ext/f15e-near.jpg',
           tall:'assets/ext/f15e-tall.jpg', band:'assets/ext/f15e-band.jpg' },
  f4e:   { sky:'assets/ext/f4e-sky.jpg', near:'assets/ext/f4e-near.jpg',
           tall:'assets/ext/f4e-tall.jpg', band:'assets/ext/f4e-band.jpg' },
  mig21: { sky:'assets/ext/mig21-sky.jpg', near:'assets/ext/mig21-near.jpg',
           tall:'assets/ext/mig21-tall.jpg', band:'assets/ext/mig21-band.jpg' },
  av8b:  { sky:'assets/ext/av8b-sky.jpg', near:'assets/ext/av8b-near.jpg',
           tall:'assets/ext/av8b-tall.jpg', band:'assets/ext/av8b-band.jpg' },
  m2000: { sky:'assets/ext/m2000-sky.jpg', near:'assets/ext/m2000-near.jpg',
           tall:'assets/ext/m2000-tall.jpg', band:'assets/ext/m2000-band.jpg' },
  jf17:  { sky:'assets/ext/jf17-sky.jpg', near:'assets/ext/jf17-near.jpg',
           tall:'assets/ext/jf17-tall.jpg', band:'assets/ext/jf17-band.jpg' },
};
