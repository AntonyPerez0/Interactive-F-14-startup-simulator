# DCS Cockpit Trainer

A browser trainer for DCS cockpit procedures. Click the switches in the cockpit;
the aircraft is simulated underneath, so each checklist step
ticks itself off when the jet actually reaches that state rather than when you
say it has. The dials, counters and displays are live too, and read
what the simulated jet is doing.

The **F-14B Tomcat** and the **F/A-18C Hornet** are shown on DCS cockpit screenshots, with
the switches cut out of them. So are the other jets, on screenshots from
[Chuck's Guides](https://chucksguides.com): see [The other jets](#the-other-jets).

## F-14B Tomcat — twenty-three procedures: start-up, air to air, air to ground, landing, shutdown

| phase | crew | procedure | steps |
|---|---|---|---|
| start-up | pilot | Cold start · shore | 48 |
| start-up | pilot | Cold start · carrier | 48 |
| start-up | RIO | INS alignment · shore | 35 |
| start-up | RIO | INS alignment · carrier | 33 |
| air to air | pilot | Gun · manual sight | 11 |
| air to air | pilot | Gun · computed sight | 10 |
| air to air | pilot | Gun · with radar lock | 12 |
| air to air | pilot | AIM-9M Sidewinder · without radar | 11 |
| air to air | pilot | AIM-9M Sidewinder · with radar lock | 13 |
| air to air | pilot | AIM-7M Sparrow | 15 |
| air to air | pilot | AIM-54 Phoenix · single target | 17 |
| air to air | RIO | AIM-54 Phoenix · six shooter | 14 |
| air to air | pilot | Defend · beat a radar missile | 9 |
| air to ground | pilot | MK-82 · CCIP, Computer Pilot | 21 |
| air to ground | pilot | MK-82 · CCRP, Computer Target | 21 |
| air to ground | RIO | MK-82 · the armament panel (RIO) | 17 |
| air to ground | pilot | Zuni rockets · CCIP | 23 |
| air to ground | pilot | M61 gun · Air to ground | 20 |
| air to ground | pilot | TALD decoy | 15 |
| landing | pilot | Landing · shore VFR | 26 |
| landing | pilot | Landing · carrier Case I | 42 |
| shutdown | pilot | Shutdown · pilot | 21 |
| shutdown | RIO | Shutdown · RIO | 14 |

## F/A-18C Hornet — twenty-nine procedures, single seat

| phase | procedure | steps |
|---|---|---|
| start-up | Cold start | 58 |
| takeoff | Carrier launch | 28 |
| landing | CASE I recovery | 30 |
| combat | Gun · without radar | 11 |
| combat | Gun · with radar lock | 10 |
| combat | AIM-9M · without radar | 11 |
| combat | AIM-9M · with radar lock | 12 |
| combat | AIM-9X · with the helmet | 10 |
| combat | AIM-7M · hold the lock | 17 |
| combat | AIM-120C · one target | 14 |
| combat | AIM-120C · two targets | 17 |
| combat | Defend · beat a radar missile | 16 |
| combat | Combat systems | 14 |
| combat | Mk-82 · CCIP dive | 29 |
| combat | Mk-82 · AUTO (CCRP) | 33 |
| combat | Mk-20 Rockeye · CCIP | 26 |
| combat | Rockets · CCIP | 14 |
| combat | Gun · strafe | 14 |
| combat | GBU-38 · load coordinates | 36 |
| combat | GBU-38 · pre-planned | 18 |
| combat | GBU-38 · pod, TOO | 33 |
| combat | AGM-154A JSOW · waypoints | 28 |
| combat | GBU-12 · laser-guided | 35 |
| combat | AGM-65F · seeker only | 15 |
| combat | AGM-65F · slaved to the pod | 22 |
| combat | AGM-65F · radar GMT, moving tank | 18 |
| combat | AGM-65E · your own laser | 32 |
| combat | AGM-65E · somebody else’s laser | 16 |
| shutdown | Shutdown | 27 |

Three views, with the APU, both F404s, the generators, hydraulics, the bleed air
the fire test steals, the INS alignment and the pages of the DDIs all simulated,
so most steps confirm themselves off aircraft state rather than off a tap.
`node tests/play.mjs fa18c` plays every checklist through that model and fails if
any step cannot be reached.

## The other jets

Each is a sheet, `tools/jets/<id>.json`, with where everything is in each picture beside it in
`tools/jets/<id>/`, and a systems file. [tools/jets/README.md](tools/jets/README.md) says how, and how to
add another. Switch positions in a cold jet that the source does not show are a sensible guess.

<!-- jets:start  written by tools/build-pages.mjs -->
### F-16C Viper

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 58 |
| takeoff | Pilot | Taxi and takeoff | 22 |
| landing | Pilot | Landing · overhead break | 16 |
| combat | Pilot | Gun · without radar | 15 |
| combat | Pilot | Gun · with radar lock | 11 |
| combat | Pilot | AIM-9M · without radar | 16 |
| combat | Pilot | AIM-9M · with radar lock | 13 |
| combat | Pilot | AIM-9X · with the helmet | 15 |
| combat | Pilot | AIM-120C · single target | 22 |
| combat | Pilot | AIM-120C · two targets | 21 |
| combat | Pilot | Defend · beat a radar missile | 15 |
| combat | Pilot | Mk-82 · CCIP in a dive | 16 |
| combat | Pilot | Mk-82 Snakeye · CCRP | 19 |
| combat | Pilot | Mk-84 · CCRP with the pod | 25 |
| combat | Pilot | Mk-82AIR · CCIP, post-designate | 23 |
| combat | Pilot | Mk-82 · DTOS with the helmet | 21 |
| combat | Pilot | CBU-87 · CCIP on a column | 22 |
| combat | Pilot | CBU-105 · VIS on the HUD | 21 |
| combat | Pilot | CBU-105 · PRE with the pod | 15 |
| combat | Pilot | GBU-12 · CCRP and the laser | 27 |
| combat | Pilot | Gun · strafe | 17 |
| combat | Pilot | Rockets · CCIP | 15 |
| combat | Pilot | AGM-65 · boresight both stations | 25 |
| combat | Pilot | AGM-65G · PRE with the pod | 24 |
| combat | Pilot | AGM-65D · BORE without the pod | 19 |
| combat | Pilot | AGM-65H · VIS without the pod | 21 |
| combat | Pilot | AGM-65K · PRE with the radar | 19 |
| combat | Pilot | AGM-88C HARM · HAS | 23 |
| combat | Pilot | AGM-88C HARM · POS PB | 25 |
| combat | Pilot | AGM-88C HARM · POS RUK | 21 |
| combat | Pilot | AGM-88C HARM · HTS pod and HAD | 24 |
| combat | Pilot | CBU-105 · after the HARM | 19 |
| combat | Pilot | GBU-38 JDAM · PRE with the pod | 26 |
| combat | Pilot | GBU-38 JDAM · VIS on the HUD | 14 |
| combat | Pilot | AGM-154A JSOW · PRE on a steerpoint | 20 |
| combat | Pilot | AGM-154A JSOW · PRE with the radar | 19 |
| combat | Pilot | AGM-154A JSOW · four in one pass | 17 |
| shutdown | Pilot | Shutdown | 22 |

From Chuck's DCS F-16C guide, Parts 4-6, 9-12 and 16.

### A-10C II Warthog

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 62 |
| takeoff | Pilot | Taxi and takeoff | 20 |
| landing | Pilot | Landing · 360 pattern | 15 |
| combat | Pilot | GAU-8 · another aircraft | 12 |
| combat | Pilot | AIM-9 Sidewinder | 15 |
| combat | Pilot | GAU-8 gun run | 21 |
| combat | Pilot | GAU-8 · rounds and lowest height | 26 |
| combat | Pilot | GAU-8 · target above you | 21 |
| combat | Pilot | MK-82 · CCIP dive | 26 |
| combat | Pilot | MK-82 · CCIP, consent to release | 15 |
| combat | Pilot | Hydra 70 rockets · CCIP | 21 |
| combat | Pilot | MK-82AIR · CCRP, target from the HUD | 27 |
| combat | Pilot | MK-82AIR · CCRP, target from the pod | 21 |
| combat | Pilot | GBU-12 · laser-guided | 28 |
| combat | Pilot | JTAC · 9-line into a waypoint | 22 |
| combat | Pilot | GBU-38 JDAM · on coordinates | 22 |
| combat | Pilot | GBU-38 JDAM · on a pod markpoint | 26 |
| combat | Pilot | CBU-105 · cluster bomb, target from the pod | 22 |
| combat | Pilot | Laser codes · bomb and pod | 19 |
| combat | Pilot | APKWS · laser-guided rockets | 25 |
| combat | Pilot | Defend · beat a radar missile | 18 |
| shutdown | Pilot | Shutdown | 30 |

From Chuck's DCS A-10C guide, Parts 4-6 and 9-11.

### F-15E Strike Eagle

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 73 |
| startup | WSO | Cold start, back seat | 22 |
| takeoff | Pilot | Taxi and takeoff | 23 |
| landing | Pilot | Landing · overhead | 24 |
| combat | Pilot | Gun · funnel, no radar | 11 |
| combat | Pilot | Gun · director sight, radar lock | 16 |
| combat | Pilot | AIM-9M · without radar | 10 |
| combat | Pilot | AIM-9P · with a radar lock | 18 |
| combat | Pilot | AIM-7M · lock to the hit | 16 |
| combat | Pilot | AIM-120C · single target | 16 |
| combat | Pilot | AIM-120C · two targets | 23 |
| combat | Pilot | Defend · beat a radar missile | 9 |
| combat | WSO | GBU-12 with the targeting pod | 32 |
| shutdown | Pilot | Shutdown | 25 |

From Chuck's DCS F-15E guide, Parts 4-6 and 10-12.

### AV-8B Harrier II

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 57 |
| takeoff | Pilot | Taxi and short takeoff | 45 |
| takeoff | Pilot | Vertical takeoff | 26 |
| landing | Pilot | Vertical landing | 20 |
| landing | Pilot | Landing on the ship · Case I | 27 |
| combat | Pilot | GAU-12 gun | 14 |
| combat | Pilot | AIM-9M Sidewinder | 13 |
| combat | Pilot | Defend · chaff and beam | 24 |
| combat | Pilot | MK-82 · mark in the dive, drop level | 14 |
| combat | Pilot | MK-82 · AUTO with the TV in the nose | 20 |
| combat | Pilot | MK-82 · AUTO with the targeting pod | 29 |
| combat | Pilot | GBU-12 · pod and laser | 31 |
| combat | Pilot | APKWS · rockets that follow the laser | 24 |
| combat | Pilot | AGM-65E laser Maverick · the JTAC shines | 23 |
| combat | Pilot | AGM-65E2 laser Maverick · your own laser | 28 |
| combat | Pilot | CAS page · targets from the F10 map | 17 |
| combat | Pilot | GBU-38 JDAM · two targets, one pass | 28 |
| combat | Pilot | GBU-38 JDAM · from the side you choose | 32 |
| combat | Pilot | GBU-38 JDAM · at what the pod finds | 34 |
| combat | Pilot | AGM-122 Sidearm · at a radar | 19 |
| shutdown | Pilot | Shutdown | 22 |

From Chuck's DCS AV-8B guide, Parts 3 to 7 and 9 to 11.

### Mirage 2000C

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 60 |
| takeoff | Pilot | Taxi and takeoff | 21 |
| landing | Pilot | Landing · overhead | 29 |
| combat | Pilot | Gun · without radar | 13 |
| combat | Pilot | Gun · with radar lock | 18 |
| combat | Pilot | Magic II · without radar | 13 |
| combat | Pilot | Magic II · with radar lock | 15 |
| combat | Pilot | Super 530D | 25 |
| combat | Pilot | Defend · beat a radar missile | 17 |
| shutdown | Pilot | Shutdown | 17 |

From Chuck's DCS Mirage 2000C guide, Parts 3 to 10 and 13.

### JF-17 Thunder

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 68 |
| takeoff | Pilot | Taxi and takeoff | 29 |
| landing | Pilot | Landing · overhead | 28 |
| combat | Pilot | Gun · LCOS sight | 18 |
| combat | Pilot | Gun · SS sight | 18 |
| combat | Pilot | PL-5E II | 13 |
| combat | Pilot | SD-10 · radar lock | 24 |
| combat | Pilot | SD-10 · no lock | 16 |
| combat | Pilot | Defend · radar missile | 15 |
| shutdown | Pilot | Shutdown | 18 |

From Chuck's DCS JF-17 Thunder guide, Parts 3 to 8 and 11 to 13.

### F-4E Phantom II

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 75 |
| startup | WSO | Cold start and INS alignment | 43 |
| startup | WSO | Quick BATH alignment | 10 |
| takeoff | Pilot | Taxi and takeoff | 29 |
| landing | Pilot | Landing · overhead break | 23 |
| combat | Pilot | Gun · without radar | 10 |
| combat | Pilot | Gun · with radar lock | 17 |
| combat | Pilot | AIM-9M · without radar | 9 |
| combat | Pilot | AIM-9M · with radar lock | 15 |
| combat | Pilot | AIM-7F Sparrow · with JESTER | 17 |
| combat | WSO | Radar lock for the Sparrow | 20 |
| combat | Pilot | Defend · beat an SA-2 | 17 |
| shutdown | Pilot | Shutdown | 27 |

From Chuck's DCS F-4E guide, Parts 3-6, 10-12 and 19.

### MiG-21bis Fishbed

| phase | crew | procedure | steps |
|---|---|---|---|
| startup | Pilot | Cold start | 56 |
| takeoff | Pilot | Taxi and takeoff | 35 |
| landing | Pilot | Landing · straight in | 30 |
| combat | Pilot | GSh-23 · the pipper | 16 |
| combat | Pilot | R-3S · without the radar | 19 |
| combat | Pilot | R-60 · with the radar | 28 |
| combat | Pilot | R-3R · keep the lock | 27 |
| combat | Pilot | Defend · the four lamps | 10 |
| combat | Pilot | S-5 rockets · dive | 23 |
| combat | Pilot | FAB-250 bombs · dive | 24 |
| combat | Pilot | GSh-23 · ground target | 19 |
| combat | Pilot | UPK-23 gun pods · dive | 19 |
| combat | Pilot | Kh-66 Grom · ship | 21 |
| combat | Pilot | Jettison · pods and tank | 11 |
| shutdown | Pilot | Shutdown | 28 |

From Chuck's DCS MiG-21bis guide, Parts 3 to 11.
<!-- jets:end -->

## Sources

Procedures follow Chuck's DCS F-14B guide, corrected throughout by aircrew who
reviewed the trainer directly. Where the guide and the reviewers disagreed, the
reviewers won and the reason is written into the step. The shutdown procedures
are not in the guide at all and say so at the top of the file.

## Running it

It is a static site — no build step, no dependencies.

```bash
npm run dev          # python3 -m http.server 8000
open http://localhost:8000
```

Deploy by pushing the repo and pointing GitHub Pages at the branch root.
The `.nojekyll` file matters: without it GitHub runs Jekyll over the site, which
silently drops any file or folder whose name starts with an underscore.

> Opening `index.html` straight off disk will not work: browsers block ES module
> imports over `file://`. Use the dev server, or build the single-file bundle.

```bash
npm run bundle       # -> dist/trainer.html, one portable file
npm test             # headless checks, no browser needed
```

`npm test` runs these, among others, several at a time. `node tests/all.js f16c` runs what concerns one jet.

- **`tests/run.js`** — drives every procedure to completion through the real sim,
  checks idle engine parameters against the guide's numbers, exercises the failure
  paths (hung start, rejected CAP entry, brake released mid-alignment) and verifies
  no hotspots overlap and every step target resolves.
- **`tests/instruments.mjs`** — works every checklist and asks every instrument
  for its data, its words and its picture at each step. It fails on a NaN, on an
  exception, on a cut-out that is not there, and on an instrument that never moves.
- **`tests/sound.mjs`** — works out what each jet sounds like, without a browser and without
  ears: cold is silent, the whine is the note of its own fan, nothing is loud, sharp or
  sudden, a dead jet's levers move nothing, an engine shut off takes its time to run down,
  and never more than 60 audio nodes. `node tools/measure-sound.mjs f16c` does it for real: Chromium plays a cold start and what comes out is recorded and measured (wants playwright).
- **`tests/readings.mjs`** — puts the jet in a known state and follows each needle to
  the photo: does its tip point at the mark printed for that number? Then the signs
  (bank, turn, climb), both engines from rest at 60 and 144 frames a second, fuel burned
  in ten minutes, and where the display pushbuttons are.
- **`tests/play.mjs`** — works every checklist to the end in frames of a sixtieth of a
  second, pressing only what each step points at. It watches the flying on the way: it has
  to get where the step says, at the rate its note gives, before the next step comes up.
- **`tests/hints.mjs`** — reaches every step, puts its switches in each wrong position
  with real clicks, and then does what the page says, word for word. The step has to get
  done that way, and everything it points at has to be there to be pressed.
- **`tests/drawn.mjs`** — asks the jets built from sheets what `readings.mjs` asks of the other two:
  which way the needles go, whether the engines start, whether the fuel goes where the gauges say.
- **`tests/worker.mjs`** — runs `sw.js` against a server that can be made to fail.
- **`tests/dom-smoke.js`** — boots the actual app against a minimal fake DOM, for
  each jet, and renders every view. It cannot tell you whether anything *looks* right, but it
  catches missing exports, missing element ids, bad selectors and anything that
  throws on load. Its `classList.toggle` also refuses a non-boolean, because
  passing `undefined` there flips the class every frame.
- **`tests/audit.mjs`** — faults that were once live while the rest was green: a
  procedure the menu never listed, a checklist that opened already ticked, a
  scrambled start that solved steps, one control buried under another.

## Layout

```
index.html                     shell; all chrome is generated from the aircraft
src/core/                      everything aircraft-agnostic
  sim.js                       switch state machine, event bus, tick driver
  views.js                     photos, pan/zoom, hotspots, levers, calibration
  instruments.js               the dials and displays: one canvas each, over the photo
  glyphs.js                    the lettering the displays draw with
  labels.js                    where a name goes when you point at something
  flight.js                    airspeed, height and heading, for the flight instruments
  checklist.js                 step gating, progress, completion card
  howto.js                     the line that says how to work a switch, for mouse or finger
  dial.js                      the progress dial: one mark for each step, on every screen
  exteriors.js                 the pictures of the jets in the air; a jet without any shows its front panel
  kneecard.js                  the in-game kneeboard (RSHIFT+K, page with [ and ])
  menu.js  menu.css            the screens before the cockpit, and the completion card
  parts.js                     the switches cut from the photos: moves, presses, lights them
  audio.js                     the way out for all sound, switches, warnings, crew speech
  radio-lines.js               built by tools/build-voices.py: what each jet's crew say, and in which file
  engine-sound.js              the jet itself: engines, starters, air, wind, what moves
  engine-loops.js              draws the loops it plays, in a worker
  engine-profile.js            what a jet sounds like in figures; a jet's own `sound` goes over it
  sound-state.js               what there is to hear in the jet right now
  app.js                       bootstrap, tabs, radio menus, frame loop
  dom.js  style.css            style.css also holds the colours everything uses
src/aircraft/
  registry.js                  built modules, plus the hangar catalogue
  kit/                         what the other jets share: systems.js (engines, electrics, timers), needles.js, dials.js,
                               fight.js (who is there to be shot at, missiles, the gun) and outside.js (what is seen of it)
  f16c/ …                      a jet from a sheet: systems.js and instruments/ by hand, index.js written by the tools
  f14b/
    index.js                   manifest: views, procedures, menus, status strip
    controls.js                every switch, with its photo coordinates
    sound.js                   what is different about its sound, and why
    parts.js                   written by tools/build-parts.py
    gauges.js                  the list of instruments
    instruments/*.js           the instruments, by area of the cockpit
    instruments/*.art.js       written by tools/build-instruments.py
    systems.js                 engines, hydraulics, electrics, INS, CAP entry
    procedures/*.js            one file per checklist
assets/f14b/*.jpg              cockpit photos
.nojekyll                      stops GitHub Pages running Jekyll over the source
tools/bundle.py                single-file build
tools/make-ext.py              cuts the pictures in assets/ext/ from full screenshots
tools/make-brand.mjs           draws the icons and the picture for a shared link
tools/photos/                  photos as they came, where the one shown is not that
tools/f14b-seat.py             the seat in the F-14B's Consoles photo: a model, and the join
tools/jets/                    one sheet for each of the other jets, and how to write one
tools/build-jet.mjs            the sheet into src/aircraft/<id>/index.js
tools/build-voices.py          speaks the crew's lines and puts them through a radio (wants piper-tts); run it when one is added or changed
tools/measure-sound.mjs        records and measures what the page really plays
tools/build-parts.py           cuts the switches out of the photos, per tools/parts/
tools/build-instruments.py     cuts the needles and counters out, per tools/instruments/
tests/                         the checks npm test runs; tests/all.js lists most of them
```

## Adding a procedure

Create `src/aircraft/f14b/procedures/shutdown.js`:

```js
export const meta = { id:'shutdown', crew:'pilot', phase:'shutdown', name:'Shutdown', view:'consoles',
  ending:{ title:'Cold and Dark', sub:'Brake set, chocks in.' } };

export const steps = [
  { n:1, g:'1 · Shutdown', t:'Throttles — <b>CUTOFF</b>',
    tgt:'throttleL', done: s => s.sw.throttleL === 'off' && s.sw.throttleR === 'off' },
];
```

Then add it to the `procedures` array in `src/aircraft/f14b/index.js`. It appears
in the menu automatically, filed under its `phase` — `startup`, `takeoff`, `combat`,
`landing` or `shutdown`. A line about it in `BRIEFS` in `src/core/menu.js` is shown
under its name.

`meta` needs `id`, `crew`, `phase`, `name`, `view` (the tab to open on) and
`ending:{ title, sub }`, the words on the completion card. `scramble` lists the switches
it may be started with wrong (see [Practising without help](#practising-without-help)).

`tick(sim, dt, dtReal)` gets both the compressed and the real elapsed time.
Use `dtReal` for anything that should run at wall-clock speed regardless of the
time chip — instrument self-tests, for instance.

A procedure may also export `setup(sim)`, run straight after the reset, to hand
the aircraft over in some other state. The landing procedures use
`setAirborne()` — engines at half throttle, generators on, hydraulics up, INS
aligned, gear and flaps away — because a landing obviously does not start cold
and dark. **Start again** re-applies it.

Steps that are flown rather than switched carry `ack:true` and a `done` that
never returns true. They have a **Done** button (or press Enter), and left alone
one confirms itself after five real seconds — the button counts down. Override the
dwell with `hold: <seconds>` per step, or `hold: 0` to require a press. The five seconds
start only when the jet has got to where the step wants it; **Done** pressed before that
hurries it along. The landing procedures use these for the pattern work.

There is no flight model. A step says what you should be flying, and the flight
instruments settle there at a believable rate:

```js
{ n:12, t:'Downwind, <b>600 ft</b> at 150 kt', ack:true, fly:{ ias:150, alt:600, hdg:250 } }
```

`fly` takes `ias`, `alt`, `hdg`, `bank`, `aoa`, `pitch`, `ground` (the height of what is
under the wheels), and `rng` and `brg`, how far and which way the ship or field is. A step
only names what changes; the rest is kept from the steps before. Three more hold for that
step alone: `vs`, the ft/min to climb or descend at, `turn`, the bank to turn with, and
`accel`, the kt a second, for a catapult or a wire. If the note gives a rate of descent,
put the same figure in `vs`: a test compares the two. `through:true` is for a descent that
carries on into the next step, so that the jet does not level off in between. What the needles read is `S.air`
(`src/core/flight.js`).

A step that must not be done yet can say what it is waiting for. While `wait` returns
words the step cannot finish, and the words are shown on it:

```js
{ t:'At <b>250 kt</b> — gear <b>DOWN</b>', tgt:'gearHandle', fly:{ ias:240 }, look:['inAsi'],
  wait: s => s.air.ias > 252 ? `Slowing: ${Math.round(s.air.ias)} kt. Gear at 250.` : '',
  done: s => s.sw.gearHandle === 'down' }
```

`look` lists what a step is read from, controls or instruments, all in one photo. The
view goes to them when the step comes up, without a press. Give one to every step that has
nothing to click, and to any whose result shows somewhere else than on its switch.

Do not write which mouse button to press. The page works out which way the switch has to
go and says so in the words for a mouse or for a finger. Where those words will not do, the
step can give its own in `how`, as text or as a function of the state; a function that
returns nothing leaves it to the page.

A step is just `done(state) -> boolean`. Steps are gated in order, so one whose
condition already holds on a cold jet still waits its turn instead of passing
for free.

A rotary may declare `angles`, one entry per state, giving the angle of each
printed detent in degrees with 0 pointing up and clockwise positive. Measure them
off the photo rather than guessing. They are what the knob is turned by when its
cut-out is built (next paragraph), so rebuild after changing one.

Switches are not drawn: each is cut out of the cockpit photo and moved. A new or
moved control therefore needs a short spec in `tools/parts/<aircraft>/*.json`
([how to write one](tools/parts/README.md)), then:

```bash
pip install numpy pillow opencv-python-headless   # once
python3 tools/build-parts.py --ac f14b --ids gearHandle --sheet /tmp/look.png  # every position
python3 tools/build-parts.py                      # writes parts-*.webp and parts.js
python3 tools/build-sw.py                         # last, as always
```

`npm test` fails for a control in a photo that has no cut-out.

A momentary button may declare `sets`, selecting a state on another control —
that is how the seven WCS MODE buttons drive one `radarMode`:

```js
{ id:'rm_twsauto', kind:'push', sets:{ id:'radarMode', value:'twsauto' },
  watch: s => s.sw.radarMode === 'twsauto' }
```

A button that has to be held declares `holdFor`, in seconds, or a function of the state
that returns them.

`watch` may be a predicate as well as a caution-flag name; a control lights when
it returns true.

A control may also declare `ctx`, naming a readout that should stay on screen
when **Show me** frames it — the CAP keys do this so the TID line showing what
you have typed stays visible while you type. Framing fits everything named at
once rather than zooming to a fixed level.

`view` names the tab the step belongs to and must match where its control lives —
a test enforces that. **Show me** derives the view from the control itself, so a
wrong value is harmless but misleading.

`tgt` names the control the cue ring and the **Show me** button point at. It can
also be a function of state, which is how a step that needs several controls
walks the cue from one to the next as you work them:

```js
{ n:30, t:'VDI, HUD and HSD power switches — <b>ON</b>',
  tgt: s => nextOf(s, [['vdiPower','on'], ['hudPower','on'], ['hsdPower','on']]),
  ctx: ['hudPower','hsdPower'],
  done: s => s.sw.vdiPower==='on' && s.sw.hudPower==='on' && s.sw.hsdPower==='on' },
```

`nextOf` points at the first control not yet where it should be, so a verify
step whose switches are already correct skips straight to whatever still needs
doing. The same pattern drives the CAP keypad:

```js
{ n:9, g:'2 · Present Position', t:'Enter latitude — <b>N 25°01.4′</b>',
  tgt: s => capCue(s, 'lat', '25014'),
  done: s => s.rio.entered.lat },
```

## Instruments

Every dial, counter and display in the photos is an instrument: a canvas laid over
its place in the photo. A dial is not drawn. Its needle is cut out of the photo, the
face behind it is repaired, and the two are put back together at today's reading. A
display is drawn, because the photo can only show one page of it.

```js
{ id:'dgBrake', view:'front', kind:'inst', name:'BRAKE PRESSURE',
  x:294, y:999, w:60, h:34, art,              // art comes from the .art.js beside it
  data: S => ({ a: angleOf(S.brakePsi) }),    // all that the picture depends on
  draw(c, d, A) { A.face('brake'); A.put('brake', { rot: d.a }); },
  read: S => S.brakePsi + ' psi',             // the reading in words
  smooth: { a: 4 } }                          // trails behind, as a needle does
```

`draw` works in photo coordinates. It runs only when what `data` returns has changed,
so nothing that ticks belongs in `data` unless it shows. `A.face`, `A.put` and
`A.drum` lay down cut-outs. `hits` lists things on a display that can be pressed, such
as radar tracks. `deco:true` is for something that is only a picture: it has no label
and cannot be pointed at. If an instrument throws, it is marked and logged once and
the rest carry on. The full record is described at the top of `src/core/instruments.js`.

Pointing at one shows its name and reading, tapping does the same on a phone, and from
the keyboard Tab reaches the first and the arrow keys go round the rest.

To change a cut-out, edit its spec in `tools/instruments/<aircraft>/<area>.json`
([how](tools/instruments/README.md)), then:

```bash
python3 tools/build-instruments.py --only f14b/engine --sheet /tmp/look.png --zoom 4
python3 tools/build-instruments.py --only f14b/engine   # writes inst-*.webp and .art.js
python3 tools/build-sw.py                               # last, as always
```

## The kneeboard

`RSHIFT+K` opens it, `[` and `]` page through it. It is rendered from
`kneeboard.pages` on the aircraft module rather than being an image, so the
figures printed on it are the same ones the aircraft will accept — a test
actually types the printed coordinates into the CAP and fails if they are
rejected.

```js
kneeboard: {
  pages: [
    { id:'ground', title:'GROUND SETTINGS',
      rows: [['LATITUDE', "25°01'4  NORTH"], ...],
      foot: 'Degrees, minutes and TENTHS of a minute — not seconds.' },
    { id:'datalink', title:'TACTICAL DATALINK SYSTEMS',
      table: { head:['HOST','FREQ MHz','WHEELS'], rows:[[...]] } },
  ],
}
```

A step points at a page with `tgt:'kb:ground'`, the same way `tgt:'comms:ground'`
points at a radio menu.

## Saved progress

Times and attempts are kept in the browser's own storage — runs, completions,
clean runs and a best time per procedure. Nothing is sent anywhere, and it works
on a static host. The aircraft screen shows your totals with a **Clear** button, the
list of procedures ticks what you have finished with your best time beside it and
marks the one to fly next, and the completion card flags a new record.

A best time only counts for a **clean** run — no skipped steps, no faults —
otherwise skipping everything would win.

If the browser blocks storage, the trainer says so and keeps working; it just
forgets on reload.

## Working offline

There is a web app manifest and a service worker, so the site keeps working with
no connection and can be added to a phone's home screen from Chrome or Safari —
useful given the point is practising away from your PC. It stays an ordinary
website; nothing is packaged or published anywhere.

Code is fetched **network-first**, so a deploy is always picked up and nobody can
get stranded on a stale build. Only the cockpit photos are cache-first, because
they are large and never change. Only good answers are kept: an error from the server is
passed on and asked for again next time.

The photos are left out of the worker's install step, so the first visit does not
download all of them at once. The page fetches only the view on screen; others
load when their tab is first opened. About 15 seconds after the page has loaded,
it asks the worker to cache the remaining photos of that jet and the switches and needles cut
from them (skipped under Save-Data), so every view still works offline.

Every cockpit JPEG has a WebP twin beside it, offered first through `<picture>`
with the JPEG as fallback. After adding a photo run `python3 tools/make-webp.py`
(it only writes files that are missing; `/assets/*` is cached as immutable, so
give a changed image a new name rather than overwriting it). A test fails if a
JPEG has no twin.

Run `python3 tools/build-sw.py` after changing files. The cache version is a hash
of file contents, so any edit invalidates the old one. A test fails if the list
drifts from what is on disk.

## Crawlable pages

The trainer draws its text with JavaScript, so `tools/build-pages.mjs` writes
static copy for anything that reads the HTML without running it:

- the `#about` block in `index.html` (between the `about:start`/`about:end`
  comments). With JavaScript it moves into the hangar footer, and without
  JavaScript it is shown as the whole page;
- a landing page per built aircraft, `/f14b/` and `/fa18c/`, listing its
  procedures with links that open each one in the trainer;
- `sitemap.xml`.

All of it comes from the aircraft modules and copy already on the site. Run
`npm run pages` after adding an aircraft or a procedure; `npm test` fails if any
of these files is out of date. The single-file bundle leaves the block out.

## Counting who is online

GitHub Pages serves files and runs no code, so it cannot count visitors by
itself. That needs a small endpoint somewhere else.

On Cloudflare Pages the endpoint ships with the site: `functions/api/presence.js`
needs only a free D1 binding named `PRESENCE`, and `PRESENCE_URL` already points
at it. On GitHub Pages, deploy `tools/presence-worker.js` as a standalone Worker
and put its URL in `PRESENCE_URL` instead. Either way a chip appears in the top
bar reading "7 here". See **DEPLOY.md**.

The contract is deliberately trivial, so any host will do:

```
POST { "id": "<random per browser>" }   ->   { "online": 7 }
```

With no URL configured nothing is requested and no chip appears. If the endpoint
stops answering, the client gives up after three tries and hides the chip rather
than retrying forever. The only thing stored is a random id per browser and a
timestamp — no addresses, no cookies.

## Adding an aircraft

The hangar lists every entry in `catalogue` in `src/aircraft/registry.js`.
Entries without a `module` are named in one line under the jets that are built, so
the list doubles as a roadmap. To build one, copy the shape of `src/aircraft/f14b/`:

- `controls.js` — one record per switch with its pixel position in the photo,
  its states listed bottom-to-top, and the label for each state
- `gauges.js` — the instruments, usually gathered from `instruments/*.js`
- `systems.js` — `initState`, `onChange`, `tick`; the core calls these and knows
  nothing else about the jet. A jet that starts somewhere other than sea level says
  so with `S.air = parked({ alt, ground })`
- `index.js` — views, procedures, radio menus, status strip
- import it in `src/aircraft/registry.js`, add it to `aircraft`, and hang it on
  its catalogue entry as `module`

It then has a card on the aircraft screen. `?aircraft=<id>` opens its list of
procedures, and `?aircraft=<id>&proc=<id>` goes straight into one.

The catalogue reflects the DCS line-up as I knew it; add or correct entries
freely — they are plain data.

## Levers under the photo

Controls that no photo shows — stick and throttle switches, the seat and canopy — are
levers in a panel under the photo, or behind a **Levers** button on a small screen.
The panel is rebuilt for each procedure and only lists what that procedure actually
involves, worked out from what its steps point at, list as `ctx`, or read in `done()`.
`tray:true` puts a control there, and `place:[where, name, kind]` says where it is in
the jet and what kind of lever it is (`bat`, `lever`, `thumb`, `throttle`, `stripe`,
`wheel`, `modes` or `press`).

A jet with `src/aircraft/<id>/grips.js` shows its stick and throttle as pictures
instead: a ring round each switch, and one that goes several ways opens its places round
itself. What the entries mean is in `src/core/grips.js`. `tools/make-grips.py` cuts the
pictures out of the guide's screenshots, `tests/grips.mjs` checks that every place can be
reached, and `node tools/look-grips.mjs <jet> <folder>` looks at them in a browser: names
that cover each other, rings that cannot be hit. Over the photo one picture shows at a time,
the one with the switch the step wants.

If a step needs an off-panel control that none of that catches, name it in
`ctx`. A test drives every procedure to completion and fails if it had to touch
one the panel would not have offered.

## Practising without help

**View** turns off the amber ring on the next switch. **Start again** offers to leave
a few switches in the wrong position without saying which, to be found the way a
cockpit check finds them.

Which switches is up to the procedure: `scramble` on the aircraft gives the wrong
position of each, and `scramble: ['parkBrake', ...]` in a procedure's `meta` names the
ones that matter to it. Only list one that some step puts right. A test sets them all
wrong, follows the steps, and fails if one is still wrong at the end.

## Placing hotspots

Getting a switch onto its photo coordinate is the fiddly part. Choose **Calibrate**
in the **View** panel, drag any ring or instrument onto the real control, then **Copy layout JSON** and paste
the numbers back into `controls.js`. The box is only what can be clicked; how the
switch itself moves is in its cut-out spec (above).

Controls whose name ends in **(est)** were positioned by feature detection
without visual confirmation — check those first.

## Credits

Cockpit artwork belongs to Heatblur and Eagle Dynamics. Procedures follow Chuck's
DCS guides. See CREDITS.md.
