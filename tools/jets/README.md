# Jet sheets

Every jet but the first two is made of:

- a **sheet**, `tools/jets/<id>.json`: its pictures, switches and checklists;
- **where things are**, `tools/jets/<id>/<view>.json`, measured on each picture;
- **cut-outs**, `tools/parts/<id>/<view>.json` for what is worked and `tools/instruments/<id>/<view>.json` for needles ([switches](../parts/README.md), [needles](../instruments/README.md));
- its **instruments**, `src/aircraft/<id>/instruments/<view>.js`, and its **systems**, `src/aircraft/<id>/systems.js`, written by hand.

```bash
node tools/build-jet.mjs f16c                 # the sheet → src/aircraft/f16c/index.js. Says what is wrong with it; --draft lets it be unfinished
python3 tools/build-instruments.py --only f16c/front    # before the switches: the jet has to load for those
python3 tools/build-parts.py --ac f16c
node tools/build-pages.mjs && python3 tools/build-sw.py    # last, as always
```

The pictures are `assets/<id>/<view>-<rev>.jpg`, 1920x1080, DCS from the pilot's seat, and a `.webp` twin. To change one that is on the
site raise the view's `rev`: `/assets` is cached for good. `tools/build-parts.py` and `build-instruments.py` call a picture by its file name, `front-1`.

## The sheet

```json
{ "id":"f16c", "name":"F-16C Viper", "maker":"Eagle Dynamics", "source":"Chuck's DCS F-16C guide, Parts 4-6 and 11", "photo":true,
  "pictures":"DCS screenshots from Chuck's Guides (chucksguides.com)",
  "views":[{ "id":"front", "label":"Front \u00b7 ICP", "crew":"pilot" }], "controls":[…], "procedures":[…], "menus":{…}, "kneeboard":[…],
  "start":{…}, "scramble":{…}, "strip":[…], "cautions":[…], "sound":{…} }
```

The first view is the one on the jet's card. Tab names are short: there may be a dozen. A name too long for the bar on a phone gets a `short` one too: `"short":"M-2000C"`.

**controls** — `{ "id", "kind", "name", "states", "view", … }`, kind `sw`, `knob`, `push`, `lever` or `lamp`. States run **bottom to top**, or left to right
or clockwise, so that a left click always goes up or right. Ids and states match `\w+`; the code says `s.sw.<id>`.

- `init` is where it is in a cold jet (the first state if left out). `lab` is the word for each state.
- a `push` has the states `["out","in"]` and lets go again by itself after a second; `"latch":true` stays, with any two states.
- `"spring":true` for one that goes back by itself: also give it a `springs` entry in the systems file. Its `to` may be a function of `S`.
- `"tray":["Throttle quadrant","Throttle","throttle"]` puts what no picture shows among the levers under them: where it is, its
  short name, and `throttle`, `lever`, `bat`, `thumb`, `stripe`, `wheel` or `press`. For the stick, throttles, seat, pedals, canopy.
- what is on the stick or the throttle is worked on a picture of it: `src/aircraft/<id>/grips.js`, by hand (format in `src/core/grips.js`, the
  Hornet's as an example), picked up by `build-jet.mjs`. Pictures: `tools/grips/<id>.json` and `tools/make-grips.py`; then `tests/grips.mjs` and `tools/look-grips.mjs`.
- `watch`, on a lamp or a button that lights: the lamp's name in the systems file, or code. `holdFor` seconds, for a button that must be held; or code, for one where it is not always the same.
- a button round a display: `"pb":7` its number, `"live"` code that says whether it does anything on the page that is up (if not, it cannot be pressed and has no ring), `"says"` code for what the page has beside it: that is
  what the hint then names, "Press PROF1." `"beside":"hudMfdR"` is the display: the photo then comes close enough to read it, with all of its buttons, and stays there from one button to the next. How close, the
  instrument says: `near`, the pixels it wants to be high, a number or a function of `S`; a phone gives it what it has. A step that only looks at it gets the page alone, larger still. With `close: true` as well (or a function of `S`) it also comes nearer when what is worked is on the stick or the throttle. The F-16C's `osbR6` is an example.
  `live` is for any control: two with the same place, for two master modes, are never live together. A hat in a photo that goes four ways is two controls that lie across each other, the second with `live`: while that one
  is asleep the first is pressed through it. The F-16C's `hudDcs` and `hudDcsV` are the example. `beside` also holds a keypad and the display it types on in one picture: its ICP keys and `hudDed`, for a drill that asks for it.

**where things are** — `{ "controls":{ "mainPwr":{ "box":[x,y,w,h] }, "engFeed":{ "box":[…], "angles":[…] } }, "gauges":["rpm"] }`: what is clicked, the angle of each detent
of a knob, and the instruments in this picture that a checklist may point at. Those that are only there to look right have `deco:true` and are not listed.

Things learned: the ids of `deco` instruments end in the view's name, or two pictures clash; what a step looks at has to be in one picture; the first checklist opens on the first view.

**instruments** — records for `src/core/instruments.js`. `needle()` in `src/aircraft/kit/needles.js` makes a dial of a face and a cut-out needle. Every one that is
listed has to move or change its words at some point in the jet's checklists. Nothing in a picture may contradict a cold jet: burned-in displays are dark without power, needles rest, lamps are out.

**procedures** — `{ "id", "phase", "crew", "name", "brief" (what you practise, in a line under its name), "view", "setup", "scramble", "ending":{ "title","sub" }, "steps":[…] }`. Phases: `startup`, `takeoff`,
`combat`, `landing`, `shutdown`. `group` is a heading of its own within the phase, `"group":"Air to ground"`: in the menu and on the landing page they stand under it, after those without one. `crew` is `pilot`, or `wso` for a back seat, whose views have the same `crew`. `setup` is
`{ "kind":"cold" | "running" | "flight", "sw":{…}, "air":{ "ias":300, "alt":1500, "hdg":90 } }`; `sw` puts switches elsewhere than the systems file does.

A step:

```json
{ "g":"1 · Power", "t":"MAIN PWR — <b>BATT</b>", "note":"Why, in a sentence or two.", "want":{ "mainPwr":"batt" } }
{ "g":"…", "t":"RPM climbs to <b>20%</b>", "look":["rpm"], "when":"s.eng.E.n2>=20" }
{ "g":"…", "t":"Hydraulics in the green", "look":["hydA"] }
{ "g":"…", "t":"Downwind at <b>210 kt</b>", "fly":{ "ias":210, "alt":1500, "hdg":270 }, "look":["asi","alt"] }
{ "g":"…", "t":"Ground crew — chocks out", "call":"chocksOut" }
```

- `want`: the switches and where they go; done when all are there, and `when` (code, `s` the state) holds too if given.
- `look` with `when`: done when it is so. `look` alone: something to read, that ticks by itself after a few seconds.
- `fly`: see `src/core/flight.js`: kt, ft and degrees whatever the jet's dials say. With no `want` it needs a `look`.
- `call`: a row of `menus` with that `act`. A row may have `when`, code: it is only in the menu while that holds, so that the calls of a talk can all be F1, one after the other. With `stay` the menu stays open on that page after the call, for the next one; `at` beside the menu's `title`, code, is the page it opens on, '' for the first. A switch in the cockpit opens it by setting `S.menuUp` to `S.t`. The AV-8B's JTAC is the example.
- `wait`: code that gives words while the step has to wait, `""` when it can go on. `waitFor(s,'align','Aligning')` counts one of the timers down.
- `first`: code that gives the id of a switch that has to be put right before this step can go on, or something false.
- `still`: true if there is nothing to press while `wait` speaks: the page then points at nothing. Without it a switch that is asked for by name in the title is pointed at all the same, and one that would come good some seconds after a press now.
- `say`: code that gives the whole line under the title that says what to press, or '' for the usual one: for a switch that `first` asks for and whose reason nobody would guess. One press has to do what it says.
- `way`: code that gives the word on the switch, for one that `first` may name and that takes more than one press, not always the same way round: `own.way(s)` that says `RIGHT`.
- `look` things must all be in one picture. `keeps:["parkBrake"]` says it stays as it is from here.
- `together`: true for a switch pressed until a figure is right, with that figure as its `look`: on a phone both are in the picture from the start.

Rules the tests hold you to:

1. One button or sprung switch to a step, and last in its `want`: it lets go again. The same button in two steps running is fine.
2. In anything but a cold start, **no switch may already be right** when its step comes up: put it wrong in `setup.sw`. A cold start begins as DCS leaves the jet.
3. No step may say left click or right click. The page works out the words.
4. Anything the page tells you to do must work, from any position of the switches, however often: no state that cannot be got out of again. A press that toggles something
   hidden is a trap; make it set the thing instead. A press that only counts later ("at 70 kt, press") is two steps: get there, then press. An engine that was shut off by mistake relights by itself when its fuel is opened again (see the kit).
5. A figure in a note with ft/min in it must match the step's `vs`.
6. A landing ends on the ground: under 60 kt, wings level, `alt` 0 (or the deck's `ground`). Below 1000 ft and 200 kt no steeper than 1100 ft/min. `hdg` runs on past 360 in a turn that way. `aoa` and `pitch` stay as set: put them back to 0 on the ground.
7. `scramble` on a procedure lists switches it may be started with wrong; the sheet's own `scramble` gives the wrong position. Only ones that a step of that procedure puts right, and not where they already are.
8. The flying has to get where each step says in about a minute.

`start` is what the engine test does: `{ "ready":"s=>{s.set('mainPwr','main')}", "wait":"10", "crank":"[['L',s=>s.set('starter','l'),20,s=>s.set('throttleL','idle')]]", "idle":"[60,80]" }`:
`ready` and seconds to wait, then for each engine its key, what turns it, the % at which it takes fuel, and what gives it fuel. An engine that needs nothing more after `ready` has `null` for what turns it.

`strip` is the line of figures under the picture, `cautions` the lamps named beside it. `kneeboard` is a list of pages, `rows` of two and a `foot`.

A jet whose dials are metric has `air: { metric: true }` in its systems file: the line of figures under the picture then gives km/h, metres and m/s. The sheet and the state stay in
knots, feet and ft/min whatever the dials say (1 km/h = 0.54 kt, 1 m = 3.28 ft, 1 m/s = 197 ft/min); the words of the steps are in what the pilot reads.

## What it sounds like

`sound` in the sheet, and it may be left out: then it sounds like a middling modern jet. It holds only what is different from `BASE` in
`src/core/engine-profile.js`, which says what everything is. `why` is for whoever reads the sheet. What matters most, in this order:

- `engines`: `{ "L":{ "pan":-.3 }, "R":{ "pan":.3, "off":.002 } }`, or `{ "E":{ "pan":0 } }` for one. `off` is how much faster than the other: they beat.
- `n1`, the fan's rpm at each N2, and `fan`: `{ "rpm": the highest of those, "blades":[first stage, second, third] }`. That is the note of the whine, so look them up. The fan of a
  modern engine at idle turns at a third of its speed, not at 70 %. A single shaft has `n1` in a straight line.
- `n2Full`, `core.rpm`, `whine.rpm`: the core's rpm at 100 %, which is the hum. `whine.blades` is the compressor's first stage: it climbs from nothing during a start, and at idle its level is
  so low that the fan is heard and not it, or it would be a thin line at 5 kHz with nothing round it.
- `levels`: how loud each is, by N2, in dB. The whine (`fan`) stays 8 dB under everything else at idle with the canopy open: `tests/sound.mjs` says by how much it does.
- `turbine`: what starts it, `from` `apu`, `starter` or `cart`. `burner`: null for none.
- `seed`: any number no other jet has.

`hear: S => ({ … })` in the systems file tells what the page cannot see for itself: `apu`, `starter` or `cart` 0 to 1, `air` (conditioned air), `avionics` (how much of it is on),
`canopy` 1 open, `brake`, `flaps`. null for what has no hydraulic pressure to move it: it stays put and makes no noise. See `src/core/sound-state.js`. Then `node tests/sound.mjs`, and `node tools/measure-sound.mjs <id>` for the real page.
And have somebody listen, with headphones: a test cannot.

## The systems file

`export const sys = makeSystems({ … })`, described at the top of `src/aircraft/kit/systems.js`; `src/aircraft/f16c/systems.js` is a full example. Anything else it exports
can be used in the sheet's code as `own.name(…)`. What the state holds: `S.eng.L` `S.eng.R` or `S.eng.E` (`n2` %, `rpm`, `egt`, `ff`, `oil`, `lit`, `gen`, `ab`), `S.power`, `S.gen`, `S.hyd`, `S.on` (latches),
`S.tm` (timers: `t`, `need`, `ok`), `S.caution` (lamps), `S.did` (when a button was last pressed), `S.call`, `S.gear` 0-1, `S.flaps`, `S.fuel`, `S.air`, and whatever its own `state()` adds.
Everything on the state must survive `structuredClone`: no functions in it.

## The fight

A combat checklist teaches what a pilot then does in DCS, so it has to be the same: the same switches in the same order, the same words and marks on the HUD and the
displays, the same tone, and somebody outside who is really there. `src/aircraft/kit/fight.js` knows where everybody is, `src/aircraft/kit/outside.js` draws it, and the
systems file says when a weapon may go. The first few lines of both say how they are called. `node tests/fight.mjs <id>` works every drill and fails if one of these does not hold.

- **One place for everything.** `state: () => ({ fight: fightState() })`; `setup.air.scene` or `ready` puts the foes there; `tick` calls `closes` or `turnsWith` for how they fly, then
  `fightTick(S, real)`, then `gunTick` for the gun. The radar page, the HUD, the RWR and the window all read that one foe: never a second range or bearing of its own.
- **`marks: S => ({ box, pipper, sees, tracking, locked, vm })`** in the systems file is where the HUD has its box, its gun pipper and its seeker circle, in degrees of the gun cross as `glass()`
  counts them, and the HUD draws from it. `locked`: the seeker has him, so `sees` is on him. `tracking`: the pipper is computed for his range. `vm` if the gun is not an M61.
- **`outside({ … })`** is the first of the HUD photo's instruments, under the glass. `cam.x, cam.y` is the photo's pixel at the gun cross and `cam.deg` its pixels to a degree, measured on the
  pitch ladder of the photo (5° lines, the pixels between them): the HUD's own symbols use the same. The windows are cut by `tools/make-windows.py`. The photo's own burned-in symbols must not show through.
- **A missile** leaves the rail it hangs on: `launch(S, { kind, side, tof, foe })`, with a time of flight that is right for that range in DCS (about 2 to 4 s a mile, less for a long shot). He is `gone` when it gets there. A shot
  that DCS would not give you (no tone, out of range, not armed, wrong page) does nothing, and says why.
- **The gun.** `fight.chase = true` while you are behind him, `fight.trigger = 'trigger'` the switch that Space presses. One with a detent on the way goes there first, and all the way with the next squeeze, or at once if that is what the step asks for. The page then shows a stick: whoever flies it aims for himself, whoever does not is flown on to him. `gunTick`
  counts rounds and hits by where the nose is; the step is done when he is `gone`, and until then the trigger may be pressed again. The funnel is `funnel()`, a computed pipper is `aim()`.
- **Defending.** `launchAt(S, foe, { kind, tof })` and `dodge()`. `fight: 'defend'` on the procedure (`meta.fight`) says that nobody has to go down; `fight: 'ground'` is for a target on the ground, and `fight: 'friend'` for one there at whom nothing may go: weapons are only lined up on him. `fight: 'decoy'`: the sites fire at what you let go, and nobody is hit; the F-14B's `decoy.js` is the example. With `S.strike` (kit/ground.js) the test wants it destroyed at the end,
  the gun's mark on it (`dots` of `marks`, degrees of the gun cross, and `far` in nm) when it fires, and no hit from too far or off to the side. The A-10C's `gau8` is the example: `gunRun` in its `combat.js`.
- Range is as the student sees it: a fighter two miles away is a speck in DCS. Do not make him bigger. Let the box on the HUD show where he is, and let the drill end close enough to see him burn.
- `key` on every step that is on the stick or throttle: what the guide says it is in DCS. Chuck's guide gives them in « ».

## At the ground

Like the fight, one world for everything: `S.strike` (`src/aircraft/kit/ground.js`) holds the land, what stands on it, what falls on it and why it missed. The window, the HUD, the pod, the seeker, the radar map and the range
figures all read the one thing in `S.strike.things`. The heads of `ground.js` (state, sums, the run), `terrain.js` (the picture) and `sensors.js` (pod, seeker, radar map, bombing marks, stores) say how each part is called;
this is the way in. `node tests/ground.mjs` checks all of it without a jet, `node tests/fight.mjs <id>` a drill with `fight: 'ground'`, and `node tools/look-ground.mjs <folder> [name …]` paints fixed situations to look at.

- **The state.** `S.strike = strikeState({ land, seed, hills, things: [thing('tank1', 'tank', n, e, { hdg })], at: 'tank1' })` in `scene`, all targets of the drill at once, then `foesFrom(S, 'tank1', …)`: they are in `S.fight.foes` as well, and only
  `groundTick` moves them. The country is laid round `scene.mid`, else round where the first of them stands at the beginning, and stays there when he drives on. `outside()` sees `S.strike` and paints the ground without being told.
- **Who flies.** `run(S, dt, plan, real)` does: level, roll-in, dive, pull-out, and round again. The student has the nose in the leg `aim` (the page's stick), and is flown on to the target when he lets go of it. The plan says how steep, how high, how fast and what is
  let go; `slow` stretches the time he has to aim, a height that leaves no room for the dive, the fuse or the pull-out is raised, and where a hill is in the way he comes steeper or on another line (`S.strike.run` has `up`, `steep`, `line`). If nothing helps, `cannot` there says why, and `tests/fight.mjs` fails: change the plan or move the hill. `ready: false` keeps him circling while a switch is wrong. It writes `S.air`, so the steps of such a drill have no `fly`. What came to nothing (missed, too low, flown past) starts again by itself, with a word.
  `again(S, words)` does it for a reason of the jet's own, and `quit: 'Too shallow.'` in the plan breaks off a dive that the jet knows to be lost: he is told why, pulled up and flown round.
- **Each frame**, in this order: `run`, `groundTick`, `release` or `strafe`, `fightTick`, `tell(sim)`. A jet that turns its nose itself, as the A-10C does (`gunRun` in its `combat.js`), has no `run`: there it is `release`, `groundTick`, the nose, `strafe`.
- **One photo for the whole drill.** The A-10C's `desk`: the HUD, the keypad, both displays with a control for each button and the arming switches, so the photo does not change in the attack. Its dials are those of the main panel, laid into it (`lay()` in `instruments/desk.js`). A switch that is in two photos is two controls
  kept in step, and in a drill flown from the one the other is asleep (`live`): so nobody can knock it out there. `here()` in its `desk.js` turns the id of the one into that of the other for the hints. What a button of a display does and says is a line in `KEYS` and `WORDS` there, by page.
- **Letting go.** At a press: `const why = refuse(S, [[ok, 'words'], …])`, the deepest cause first; if it is empty, `drop(S, { kind, … })`. Held until the computer lets go: `release(S, dt, held, { kind, … })`. `S.strike.last` has what came of it in one plain sentence, and `tell` hands that on: a jet does not
  write its own. Where it does know better why a burst was nothing (the nose was coming up already), it says so with `but` of `strafe` (`{ words, near }`: only if the rounds came down that near); `any: true` there means that whichever of the targets burns is a hit. One who drives is led by `release`, `solve` and `run`, and by what follows a laser; a GPS bomb goes to where he was. The kinds are in `KINDS`, and how much a target takes in `HARD` (or `hard` on the thing). Those figures are the trainer's own: never print them in the words of a step.
- **A release that is held.** `stays: { weaponRelease: S => S.g.hold }` in the systems file: the button stays in after one press for as long as that says, and a second press lets it go. So a mouse, a finger and a key can hold it; the step says that in
  DCS the thumb stays there. Give that to `release()` as `held` and end the hold when the bomb has gone. On the way up after a run `release()` lets nothing go. What goes to a place by itself (a JDAM) takes `gives: 1.5`: the button has to be held that long, and then it goes at the best of its zone, or at once if he is past that and still inside. The F-16C's `jdam.js` is the example.
- **A pair, or several in one pass.** `drop()` and `release()` with `n: 2` and `gap` (one behind the other) or `pair` (side by side) give each weapon that flies to a place one of its own, half of that before and beyond the mark. For several places in one pass the F-16C has `ripple` in `RUNS`: you fly to whoever's steerpoint is selected, and the run goes on until something has gone to each (`toDo()`, `bind()` in `runs.js`, `jsow.js`).
- **A button pressed again and again**, a keypad or one that goes round the weapons: `quick: (S, id) => bool` in the systems file. Pressed again while it is still in from the last press it counts once more; without that the second
  press within a second only lets it out. Leave the trigger and the release button out of it.
- **A cursor with one press.** `slewTo(S, S.pod, 'tank1')` is the hand that brings the cross of a pod, a seeker or a map on to him: `{ x, y }` for its tick, null when it is there.
- **Places on the glass** come from `onGlass(S, place)` or `seen(S, cam, place)`, never from `glass()` of `kit/fight.js`, which is wrong in a dive. `bombMarks(S, kind, mark, { floor })` has all a bombing HUD needs, as numbers; the drawing is the jet's. Its `t` is null, and `why` says so, where nothing let go on this path comes down on the mark. For a sight of the jet's own, `under(S, x, y)` is the ground under a point of the glass, and
  null for the sky: then there is no mark to draw.
- **Pod, seeker, map.** The jet keeps `podState()`, `seekerState()`, `mapState()` in `S` and ticks them after `groundTick`; an instrument has `data: S => podData(S, S.pod)`, `draw: (k, d) => podPicture(k, box, d, look)`, and `read` from `podWords`. The seeker and the map are the same.
- **The hit, when he is behind you.** `spotter({ id, view, box, when })` (`kit/spotter.js`): a small picture from outside that lies over the photo while something falls and until the smoke stands. `far`, `up` and `mid` say from where, and may change as it falls: a cluster bomb opens far over him. The step that says "see the hit" has it as its `look`. In the sheet it is one of the view's `gauges`.
- **The F-16C is the example of a jet that `run()` flies**: `src/aircraft/f16c/runs.js`. One table of drills (`plans.js`: load, ground, plan, and the switches each needs, in the order they are asked for), `owes()` for the first switch that is wrong, `waits()` and `coming()` for what a step says while
  there is nothing to press, `good()` for "it has left, and it will do", and `pace()`: while a switch is wrong the country comes on slower and slower, so nobody is at the roll-in before he is ready. Its drills with a release by the computer are flown level (`plan` without `dive`): `toGo()` and `toHit()` are the one clock of HUD, pod and steps, `away()` says that it has left, and `pod.js` is the page of a pod with its hats, its field and zoom, the cursor on one press, and the laser. What the pod looks at is `S.strike.mark`, and with that the computer's aim. Its HUD is `instruments/bombsight.js`. What is marked by eye, with the box on the HUD (DTOS, VIS) or with the helmet, is `mark.js`; `S.g.post` is a place marked with a press in CCIP, and from then on the computer has the bomb; a bomb with its own power and page (CBU-105) is `wcmd` in `strike.js`; a missile that sees for itself is `mav.js`: its cooling, its page over `seekerState()`, PRE, VIS and BORE, the handoff from the pod and the boresighting. There `least` and `wait` in `RUNS` say how near you get before all is set: the country comes on slower and slower, and nobody flies past him. What is found with the ground radar is `radar.js`: the page over `mapState()` with its list of modes, what moves (`gmt`, and `under` for the ground map under it), the crosshair on one press, EXP (`patch`), and the designation, which `groundTick()` keeps on somebody who drives.
- **The A-10C** has its drills in `plans.js` (the table) and `strike.js` (who flies, `pace()`, the four gunsights, what the steps ask), and the menus of its IFFCC on the HUD in `iffcc.js`: pages as a table of lines, `menuNeed()` the next press on the way to what has to be taken, `menuAt()` how far that has got. A need list there reads a switch that is in two photos with `bothAt()` of `desk.js`, or after a Skip the hints go round in circles.
  What is let go with the red button is `bombs.js`, for the drills with `drop` in the table: `dropFlies()` flies with `run()`, `pickle()` is the press, `sight()` has the marks of the HUD in CCIP as numbers, `awaits()` the words while a step waits. Its stores pages with the weapon profiles are `dsms.js`: `WEAPONS` in `plans.js` says what each weapon has on them, and `path()` is the next press on the way to the profile the drill wants, with the figure that is typed first on the keypad.
  In CCRP it is `ccrp.js`, for the drills with `ccrp` in the table: whose the SPI is (`S.spi`, `spiPlace()`: steerpoint, the TDC of the HUD, or the pod), the button that is held, `ccrpSight()` with the marks of the HUD, `asks()`, `asksWay()` and `holds()` for the steps. You go past him a little to one side until all is right, slower the nearer he is, and only then on to the line: so the step
  that turns the ring on to it has something to do. The pod is `pod.js`: warm-up, page, control page, hats, laser. A hat with a short and a long push in its picture: the page clicks through the short one to get to the long one, in the same moment, and `hat()` takes back what that did.
  Which sensor a hat works is `sensor()` in `desk.js`: the page on the screen that is the sensor of interest. The Maverick (`S.mav`, `mav.js`) has the right MFCD, and then the page of the pod belongs on the left one: `side: 'L'` in the table, and the hints of `pod.js` name the buttons and the push of the coolie hat of that side.
  What flies to a place by itself, the GBU-38 and the CBU-105, goes the same way through `ccrp.js`, and `jdam.js` has what is different: from where to where it goes, the bracket on the HUD, how fast the country comes on, the words. More than one steerpoint is `points.js` (`pts` in the table): the waypoints, the markpoint, the DMS and the
  STEER rocker, the map; `place` there says where in the world the drill is, so that pod, map and CDU write the same coordinates. In `needs` of such a drill the steerpoint comes before the profile, for both are chosen with one hat, and a push that changes the target of the hint looks to the page like a way out. `jtac.js` is the talk with the man on the ground, his message
  on the right MFCD and the CDU page on which a waypoint is made: a drill with `jtac` in the table and `fight: 'friend'`, in which nothing is let go.
  The GBU-54 does both: to its place through `jdam.js`, and to the laser of the pod as soon as that is on him. Its truck drives (`v` on the thing), so the pod's cross stays on him once it has been there (`with` in `pod.js`), and a new run finds him where he set off.
  The laser rockets are `apkws.js`: fired in CCIP with the ring of `bombs.js`, but with the pod, the SPI and the words of `ccrp.js`, which hands the way there, the press and the attack over to that file. The rocket of kit/ground.js falls short of the guide's figures, so its sums get `APKWS` of `plans.js`
  as the kind, an object, and `drop()` gets `own: LONGER`. In the needs the laser comes before CCIP (`lase`): there is no dive before it is on.
  `codes` in the table is a drill in which only the laser codes are put in: you circle, `fight: 'friend'`, and `codesUp()` of `dsms.js` says that both wings have it.
  Every step whose `first` may name a screen has `wait: own.rests(s, <that first>)` with `still`: the words while the screens start up, and with `'pod'` while the pod warms up or its cross is on its way. `screen()` names what is missing for a display, the generators first.
- **The MiG-21** has no computer that lets go and no mark for the target: `strike.js` flies every drill with `run()`, a dive with `aim` on the pipper, and `plans.js` is the table. One range, `slant()` along the fixed beam of its radar, moves the needles, the pipper, LNCH, EGRESS and the bar on the scope. A pipper that hangs far under the nose swings aside with
  every lean, so `aim` gives `run()` the place it has with the wings level (`steady()`), or hands off the jet rocks for ever. Rockets go where the pipper says, not where the kit's own sums would have them: `bore()` turns the tubes until they do, for every pair anew while a salvo leaves.
  `by` in the table says how a drill is aimed and let go. `rocket`, `gun`: held on him, `aim` above. The pipper of the gun hangs so low at first that he would be under the edge of the glass, so he waits at `hang` until it has climbed up to him; the rounds land where it is (`at` of `strafe()`), wider and wider beyond 600 m. `bomb`: no `aim`, `run()` flies the line on which it falls on him,
  the pipper is `impact()`, and the world nearly stands still while the two meet. `beam`: the Grom, whose mark is the lower small x of the net and not the pipper; it rides where that points until it hits (`ride()`), so the student goes on
  flying after the shot, and a beam that is switched off on the way loses it. `beam` missiles of the kit end at the first thing the mark is on (`through()` in `kit/ground.js`), not at the ground behind it. `jettison` has nobody to shoot at and no `S.strike`: what it needs is `jettNeeds()` in `combat.js`. The gun pods bring a panel of their own (`S.upk`, `hang()` in `combat.js`), and `barrel()` says which gun the trigger means: `gun` of `outside()` is a function of `S` there, with `wings` for two streams. `needs` has where each switch belongs; what is loaded once or lies under a cover is in `NEED`. The release button wants to be held: `S.fight.held`, and Space and the page's button take as long as its `holdFor`. A radar that was off for a minute warms up in 16 seconds (`HASTE`), nobody is flown into a dive before that, and `noBeam()` says why there is no beam, the deepest cause first.
- **The ground map, finer and finer.** `mapPatch(S, M, feet)` shows only so much of the country, and `M.cells` how fine: fewer cells, a coarser picture. Fields are dark on it, with the missing quarter of `cut`. The F-16C's `radar.js` has EXP, DBS1 and DBS2 that way, and the crosshair that comes only about there on the whole map (`radar: 'gm'`, `coarse` in `RUNS`).
- **A field to find him by**: in `land: 'plain'` a thing of type `field` with `cut: 77` is a round field with a quarter missing, from that bearing on.
- **An airfield**: `runway`, and one shorter than 3,000 ft (`size: [1500, 900, 0]`) is an apron of pale concrete; `hangar`, `tower`, `parked` a fighter, `transport` a large one with four engines.
- **The smoke of the gun**: `gun.cloud` of `outside()`, for a jet that has it round the nose.
- **Radars and what flies at them.** A thing with `radiates: true` is on the air; `duty: [40, 15]` switches it on and off, so many seconds each. `onAir(S)` is everybody who can be heard from here, nearest first, for a warning scope or a pod that listens. `agm88` hears nothing if nobody radiates. In `run()` a missile's `loft` holds that angle until it has gone, and `veer: 90` turns you away afterwards. The F-16C's `harm.js` is the example.
- **Not there**: wind on what falls (only smoke drifts); a site that shoots at you; somebody on the radio; decoys; bombs that skip or a runway cut across (a Durandal is a bomb like the others); the picture of a data link other than `steer()` and a camera of `groundData(S, from)`; houses and trees that stand up where there is no WebGL.
