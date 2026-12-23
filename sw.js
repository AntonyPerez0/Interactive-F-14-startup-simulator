/* Offline cache.

   Code is fetched network-first so a deploy is always picked up — you can never
   be stranded on a stale build, even if the cache was not rebuilt. Photos and
   icons are cache-first because they are large and never change.

   Version is a hash of file contents, so any edit invalidates the old cache.
   Regenerate with: python3 tools/build-sw.py */
const CACHE = 'dcs-trainer-4a4f68db';
const SHELL = [
  "./assets/brand/og-card.png",
  "./assets/brand/vwa-144.png",
  "./assets/brand/vwa-72.png",
  "./assets/f14b/inst-displays-d39ff0e4.webp",
  "./assets/f14b/inst-engine-6e2b4669.webp",
  "./assets/f14b/inst-flight-583c9af4.webp",
  "./assets/f14b/inst-labels-13459b89.webp",
  "./assets/f14b/inst-rio-bb9f8017.webp",
  "./assets/f14b/parts-pilot-consoles-seat-83591223.webp",
  "./assets/f14b/parts-pilot-front-2d2e4e3f.webp",
  "./assets/f14b/parts-rio-centre-1e8a51b2.webp",
  "./assets/f14b/parts-rio-left-169a1b0b.webp",
  "./assets/f14b/parts-rio-right-b47d07d8.webp",
  "./assets/f14b/pilot-consoles-seat.jpg",
  "./assets/f14b/pilot-consoles-seat.webp",
  "./assets/f14b/pilot-front.jpg",
  "./assets/f14b/pilot-front.webp",
  "./assets/f14b/rio-centre.jpg",
  "./assets/f14b/rio-centre.webp",
  "./assets/f14b/rio-left.jpg",
  "./assets/f14b/rio-left.webp",
  "./assets/f14b/rio-right.jpg",
  "./assets/f14b/rio-right.webp",
  "./assets/f16c/arm-1.jpg",
  "./assets/f16c/arm-1.webp",
  "./assets/f16c/avionics-1.jpg",
  "./assets/f16c/avionics-1.webp",
  "./assets/f16c/caution-1.jpg",
  "./assets/f16c/caution-1.webp",
  "./assets/f16c/elec-1.jpg",
  "./assets/f16c/elec-1.webp",
  "./assets/f16c/engine-1.jpg",
  "./assets/f16c/engine-1.webp",
  "./assets/f16c/front-1.jpg",
  "./assets/f16c/front-1.webp",
  "./assets/f16c/gear-1.jpg",
  "./assets/f16c/gear-1.webp",
  "./assets/f16c/inst-arm-1bbe32d7.webp",
  "./assets/f16c/inst-caution-45088c02.webp",
  "./assets/f16c/inst-engine-d4a0210a.webp",
  "./assets/f16c/inst-front-074cdc35.webp",
  "./assets/f16c/inst-gear-1a921e29.webp",
  "./assets/f16c/inst-instr-8f16bd96.webp",
  "./assets/f16c/inst-ped-e0884dc2.webp",
  "./assets/f16c/inst-sensor-bb364931.webp",
  "./assets/f16c/inst-start-bddf36e9.webp",
  "./assets/f16c/instr-1.jpg",
  "./assets/f16c/instr-1.webp",
  "./assets/f16c/parts-arm-1-826a344d.webp",
  "./assets/f16c/parts-avionics-1-d800adbe.webp",
  "./assets/f16c/parts-elec-1-e67b317c.webp",
  "./assets/f16c/parts-engine-1-823f16ce.webp",
  "./assets/f16c/parts-front-1-89951ee4.webp",
  "./assets/f16c/parts-gear-1-f1ec0793.webp",
  "./assets/f16c/parts-instr-1-4bc01081.webp",
  "./assets/f16c/parts-ped-1-9e150973.webp",
  "./assets/f16c/parts-sensor-1-ba1967c3.webp",
  "./assets/f16c/parts-start-1-1ef28fc9.webp",
  "./assets/f16c/parts-test-1-f12c697f.webp",
  "./assets/f16c/ped-1.jpg",
  "./assets/f16c/ped-1.webp",
  "./assets/f16c/sensor-1.jpg",
  "./assets/f16c/sensor-1.webp",
  "./assets/f16c/start-1.jpg",
  "./assets/f16c/start-1.webp",
  "./assets/f16c/test-1.jpg",
  "./assets/f16c/test-1.webp",
  "./assets/fa18c/front.jpg",
  "./assets/fa18c/front.webp",
  "./assets/fa18c/inst-ddi-48d187ab.webp",
  "./assets/fa18c/inst-dials-98cf1cff.webp",
  "./assets/fa18c/inst-ifei-6ae4751c.webp",
  "./assets/fa18c/knees.jpg",
  "./assets/fa18c/knees.webp",
  "./assets/fa18c/lcon.jpg",
  "./assets/fa18c/lcon.webp",
  "./assets/fa18c/lconA.jpg",
  "./assets/fa18c/lconA.webp",
  "./assets/fa18c/lconAlt.jpg",
  "./assets/fa18c/lconAlt.webp",
  "./assets/fa18c/lconF.jpg",
  "./assets/fa18c/lconF.webp",
  "./assets/fa18c/lconM.jpg",
  "./assets/fa18c/lconM.webp",
  "./assets/fa18c/panels.jpg",
  "./assets/fa18c/panels.webp",
  "./assets/fa18c/parts-front-9fc47dfc.webp",
  "./assets/fa18c/parts-lcon-9a5a4af6.webp",
  "./assets/fa18c/parts-lconAlt-bac034d3.webp",
  "./assets/fa18c/parts-rcon-9fbca272.webp",
  "./assets/fa18c/rcon.jpg",
  "./assets/fa18c/rcon.webp",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-16.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/favicon-48.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./favicon.ico",
  "./favicon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./src/aircraft/f14b/controls.js",
  "./src/aircraft/f14b/gauges.js",
  "./src/aircraft/f14b/index.js",
  "./src/aircraft/f14b/instruments/displays-hsd.js",
  "./src/aircraft/f14b/instruments/displays-nav.js",
  "./src/aircraft/f14b/instruments/displays-rwr.js",
  "./src/aircraft/f14b/instruments/displays-vdi.js",
  "./src/aircraft/f14b/instruments/displays.art.js",
  "./src/aircraft/f14b/instruments/displays.js",
  "./src/aircraft/f14b/instruments/engine-bits.js",
  "./src/aircraft/f14b/instruments/engine.art.js",
  "./src/aircraft/f14b/instruments/engine.js",
  "./src/aircraft/f14b/instruments/flight.art.js",
  "./src/aircraft/f14b/instruments/flight.js",
  "./src/aircraft/f14b/instruments/labels.art.js",
  "./src/aircraft/f14b/instruments/labels.js",
  "./src/aircraft/f14b/instruments/rio-radar.js",
  "./src/aircraft/f14b/instruments/rio.art.js",
  "./src/aircraft/f14b/instruments/rio.js",
  "./src/aircraft/f14b/instruments/tid.js",
  "./src/aircraft/f14b/parts.js",
  "./src/aircraft/f14b/procedures/aa-common.js",
  "./src/aircraft/f14b/procedures/aa-gun.js",
  "./src/aircraft/f14b/procedures/aa-phoenix-stt.js",
  "./src/aircraft/f14b/procedures/aa-phoenix-tws.js",
  "./src/aircraft/f14b/procedures/aa-sidewinder.js",
  "./src/aircraft/f14b/procedures/aa-sparrow.js",
  "./src/aircraft/f14b/procedures/landing-carrier.js",
  "./src/aircraft/f14b/procedures/landing-common.js",
  "./src/aircraft/f14b/procedures/landing-shore.js",
  "./src/aircraft/f14b/procedures/pilot-start-carrier.js",
  "./src/aircraft/f14b/procedures/pilot-start-common.js",
  "./src/aircraft/f14b/procedures/pilot-start.js",
  "./src/aircraft/f14b/procedures/rio-align-carrier.js",
  "./src/aircraft/f14b/procedures/rio-align-shore.js",
  "./src/aircraft/f14b/procedures/rio-common.js",
  "./src/aircraft/f14b/procedures/shutdown-pilot.js",
  "./src/aircraft/f14b/procedures/shutdown-rio.js",
  "./src/aircraft/f14b/systems.js",
  "./src/aircraft/f16c/index.js",
  "./src/aircraft/f16c/instruments/arm.art.js",
  "./src/aircraft/f16c/instruments/arm.js",
  "./src/aircraft/f16c/instruments/caution.art.js",
  "./src/aircraft/f16c/instruments/caution.js",
  "./src/aircraft/f16c/instruments/engine.art.js",
  "./src/aircraft/f16c/instruments/engine.js",
  "./src/aircraft/f16c/instruments/front.art.js",
  "./src/aircraft/f16c/instruments/front.js",
  "./src/aircraft/f16c/instruments/gear.art.js",
  "./src/aircraft/f16c/instruments/gear.js",
  "./src/aircraft/f16c/instruments/glass.js",
  "./src/aircraft/f16c/instruments/instr.art.js",
  "./src/aircraft/f16c/instruments/instr.js",
  "./src/aircraft/f16c/instruments/ped.art.js",
  "./src/aircraft/f16c/instruments/ped.js",
  "./src/aircraft/f16c/instruments/sensor.art.js",
  "./src/aircraft/f16c/instruments/sensor.js",
  "./src/aircraft/f16c/instruments/start.art.js",
  "./src/aircraft/f16c/instruments/start.js",
  "./src/aircraft/f16c/parts.js",
  "./src/aircraft/f16c/systems.js",
  "./src/aircraft/fa18c/controls.js",
  "./src/aircraft/fa18c/gauges.js",
  "./src/aircraft/fa18c/index.js",
  "./src/aircraft/fa18c/instruments/ddi-pages.js",
  "./src/aircraft/fa18c/instruments/ddi-pen.js",
  "./src/aircraft/fa18c/instruments/ddi.art.js",
  "./src/aircraft/fa18c/instruments/ddi.js",
  "./src/aircraft/fa18c/instruments/dials.art.js",
  "./src/aircraft/fa18c/instruments/dials.js",
  "./src/aircraft/fa18c/instruments/ifei-lcd.js",
  "./src/aircraft/fa18c/instruments/ifei-ufc.js",
  "./src/aircraft/fa18c/instruments/ifei-warn.js",
  "./src/aircraft/fa18c/instruments/ifei.art.js",
  "./src/aircraft/fa18c/instruments/ifei.js",
  "./src/aircraft/fa18c/parts.js",
  "./src/aircraft/fa18c/procedures/_common.js",
  "./src/aircraft/fa18c/procedures/carrier-launch.js",
  "./src/aircraft/fa18c/procedures/case1-landing.js",
  "./src/aircraft/fa18c/procedures/cold-start.js",
  "./src/aircraft/fa18c/procedures/combat.js",
  "./src/aircraft/fa18c/procedures/shutdown.js",
  "./src/aircraft/fa18c/pushbuttons.js",
  "./src/aircraft/fa18c/systems.js",
  "./src/aircraft/fa18c/ufc.js",
  "./src/aircraft/kit/dials.js",
  "./src/aircraft/kit/needles.js",
  "./src/aircraft/kit/systems.js",
  "./src/aircraft/registry.js",
  "./src/core/app.js",
  "./src/core/audio.js",
  "./src/core/build.js",
  "./src/core/checklist.js",
  "./src/core/config.js",
  "./src/core/dom.js",
  "./src/core/flight.js",
  "./src/core/glyphs.js",
  "./src/core/howto.js",
  "./src/core/instruments.js",
  "./src/core/kneecard.js",
  "./src/core/labels.js",
  "./src/core/menu.css",
  "./src/core/menu.js",
  "./src/core/parts.js",
  "./src/core/presence.js",
  "./src/core/sim.js",
  "./src/core/stats.js",
  "./src/core/style.css",
  "./src/core/views.js"
];
const STATIC = /\/assets\//;                 // big, immutable

/* The cockpit photos are most of the weight, so they are not part of install:
   fetching every one of them while the first page is still loading is what
   made the site slow to start. A photo is cached the first time it is shown
   (cache-first, below), and once the page has settled it asks for the rest in
   whichever format it is using, so the whole trainer still works offline. */
const PHOTO = /\.(jpg|webp)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.filter(f => !PHOTO.test(f)).map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('message', e => {
  const want = e.data && Array.isArray(e.data.warm) ? e.data.warm : [];
  // only ever files this worker already knows about
  const urls = want.map(u => './' + String(u).replace(/^\.?\//, ''))
    .filter(u => PHOTO.test(u) && SHELL.includes(u));
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(urls.map(u =>
    c.match(u).then(hit => hit || c.add(u)).catch(() => {})))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;      // never touch the presence beat

  if (STATIC.test(url.pathname)) {                 // cache-first for artwork
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => keep(e, res))));
    return;
  }

  /* Network-first for everything else, and that has to mean the network: the host lets a
     browser hold on to code for hours, so after a deploy it would run the old files, or
     some old and some new. This asks each time, and is told in a few bytes if nothing has
     changed. The page itself is never held on to. */
  e.respondWith((req.mode === 'navigate' ? fetch(req) : fetch(req, { cache: 'no-cache' })).then(res => keep(e, res))
    .catch(() => caches.match(req).then(hit => hit || caches.match('./index.html'))));
});

/* Remember a good answer. An error is passed on and forgotten: kept, one bad
   minute on the server would leave the needles missing until the next build. */
function keep(e, res) {
  if (res.ok) {
    const copy = res.clone();
    e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}));
  }
  return res;
}
