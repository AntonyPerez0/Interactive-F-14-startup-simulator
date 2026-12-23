# Jet sheets

A jet with no cockpit photos is a **sheet** (`tools/jets/<id>.json`: panels, switches, dials,
checklists) and a **systems file** (`src/aircraft/<id>/systems.js`: what the switches do).
The rest is made from them:

```bash
node tools/build-jet.mjs f16c                         # the sheet → src/aircraft/f16c/index.js. Says what is wrong with it
python3 tools/draw-jet.py f16c --view left --look a.png    # a flat sketch in seconds, and what lies on what
python3 tools/render-jet.py f16c --view left --size .5 --samples 12 --look b.png   # the real look, small (half a minute)
python3 tools/render-jet.py f16c                      # the pictures, the moving switches, parts.js (minutes)
node tools/build-pages.mjs && python3 tools/build-sw.py    # last, as always
```

The cockpits are 3D models made here. Nothing in them comes from the game or from a photograph.
To change a picture that is already on the site, raise the view's `rev`: `/assets` is cached for good.

## The sheet

```json
{ "id":"f16c", "name":"F-16C Viper", "maker":"Eagle Dynamics", "source":"Chuck's DCS F-16C guide, Parts 4-6 and 11",
  "look":{ "panel":"#282b2d", "wall":"#4b5358", "ink":"#e4e6dd" },
  "views":[…], "controls":[…], "gauges":[…], "procedures":[…], "menus":{…}, "kneeboard":[…],
  "start":{…}, "scramble":{…}, "strip":[…], "cautions":[…] }
```

**views** — each is one 1920x1080 picture:

```json
{ "id":"left", "label":"Left Console", "crew":"pilot",
  "panels":[ { "x":40, "y":44, "w":460, "h":400, "title":"TEST", "rows":[["probeHeat","fireTest"],["flcsPwrTest","-","flcsPwr"]] } ],
  "deco":[ { "type":"throttle", "x":1010, "y":760, "w":870, "h":270, "n":1 } ] }
```

- `rows` spreads the named controls and instruments evenly over the panel and leaves room for their lettering.
  `"-"` is a gap; `{ "id":"x", "dx":10, "dy":-6 }` nudges one. Leave rows out and give a control its own `view`, `x`, `y`
  (its middle) to place it by hand. `tone` colours one panel, `titleAt:"bottom"`, `screws:false`.
- `window: 70` on the front view puts sky, windscreen bows and a glareshield above y = 70. Panels then start at about y = 230.
- `deco` is only to look at: `throttle` (`n` levers), `stick`, `vent`, `blank` (a cover plate). Use it to fill what would be bare.
- `wall`, `ambient`, `sun`, `shade:false`, `exposure` per view.
- Fill the picture: panels sized to what is on them, no large bare ones. Leave 10-14 px between panels, 40 round the edge.
- Lay the panels out as the real cockpit has them: what is forward, aft, inboard and outboard of what.

**controls** — `{ "id", "kind", "name", "states", … }`. States run **bottom to top** (or left to right with `"axis":"x"`), so that a
left click always goes up or right. Ids match `\w+` and are used in the code as `s.sw.<id>`; state names match `\w+`.

| kind | drawn as | notes |
|---|---|---|
| `sw` | a toggle; `"look":"guard"` puts a red cover over it, `"guard":"off"` the position in which it is shut | `size` 1 is normal; `tip` colours it; `cover` colours the guard |
| `knob` | `r` (34); `"look":"wheel"` for a valve or trim wheel | `angles`, one a state, 0 up and clockwise; spread evenly if left out |
| `push` | a button, `w` `h` or round with `r`; `cap` is printed on it (`\|` starts a new line) | states are `["out","in"]`; it lets go again by itself after a second. `"latch":true` stays, with any two states |
| `lever` | in a slot, `len` `grip` `w`; `style` `block`, `wheel` (landing gear), `ball`, `stripe` | |
| `lever` or `sw` with `"look":"pull"` | a T-handle that comes out; `cap` or yellow stripes, `tone` | |
| `lamp` | a caption light: `cap`, `color` red, amber, green, white, blue; `round` for a plain one | `watch` is the lamp's name in the systems file, or code |

- `init` is where it is in a cold jet (first state if left out). `lab` is the word for each state in the text, `marks` the word printed
  on the panel where that differs (`""` for none), `marks:false` for no words at all. `plate` is the engraved name, `|` for a new line.
- `"spring":true` for one that goes back by itself: also give it a `springs` entry in the systems file.
- `"tray":["Throttle quadrant","Throttle","throttle"]` puts a control among the levers under the picture instead: where it is, its
  short name, and `throttle`, `lever`, `bat`, `thumb`, `stripe`, `wheel` or `press`. For the stick, throttles, seat, pedals, canopy.
- `holdFor` seconds, for a button that must be held. `watch` on a button lights it.

**gauges** — see `src/aircraft/kit/dials.js`. Round ones take `r`, the others `w` `h`. `value`, `on`, `page`, `note` and rows are code, with `S` the state.

```json
{ "type":"dial", "id":"rpm", "name":"RPM", "r":52, "scale":[[0,-140],[60,-60],[110,165]], "marks":[0,20,40,60,80,100], "title":"RPM|%", "unit":"%", "value":"S.eng.E.n2", "on":"S.power" }
{ "type":"dial", …, "hands":[{"name":"left","value":"S.eng.L.n2"},{"name":"right","value":"S.eng.R.n2","colour":"#f2b43a"}] }
{ "type":"horizon" | "compass" | "altimeter" | "climb", "id", "name", "r", "metric":true }
{ "type":"digits", "id", "name", "w":96, "h":34, "value":"Math.round(S.fuel)" }
{ "type":"captions", "id", "name", "w":330, "h":210, "cols":3, "items":[["genL","L GEN","amber"]] }
{ "type":"screen", "id", "name", "w":270, "h":236, "on":"…", "page":"S.pg", "pages":{ "fcr":{ "title":"RWS", "picture":"radar", "rows":[["RNG","S.bogey?S.bogey.rng.toFixed(0):'40'"]] } } }
{ "type":"hud", "id", "name", "w":296, "h":190, "on":"…" }
```

The second thing in a row of a page is code: words need quotes inside the quotes, `"'ALIGN'"`. Every instrument has to move or change
its words at some point in the jet's checklists (a test looks), so leave out what nothing drives. Pictures for a page: `radar`, `hsi`, `map`, `stores`, `horizon`.

**procedures** — `{ "id", "phase", "crew", "name", "view", "setup", "scramble", "ending":{ "title","sub" }, "steps":[…] }`. Phases: `startup`, `takeoff`,
`combat`, `landing`, `shutdown`. `crew` is `pilot`, or `wso` for a back seat, whose views have the same `crew`. `setup` is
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
- `call`: a row of `menus` with that `act`.
- `wait`: code that gives words while the step has to wait, `""` when it can go on. `waitFor(s,'align','Aligning')` counts one of the timers down.
- `first`: code that gives the id of a switch that has to be put right before this step can go on, or something false.
- `look` things must all be in one picture. `keeps:["parkBrake"]` says it stays as it is from here.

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

## The systems file

`export const sys = makeSystems({ … })`, described at the top of `src/aircraft/kit/systems.js`; `src/aircraft/f16c/systems.js` is a full example. Anything else it exports
can be used in the sheet's code as `own.name(…)`. What the state holds: `S.eng.L` `S.eng.R` or `S.eng.E` (`n2` %, `rpm`, `egt`, `ff`, `oil`, `lit`, `gen`, `ab`), `S.power`, `S.gen`, `S.hyd`, `S.on` (latches),
`S.tm` (timers: `t`, `need`, `ok`), `S.caution` (lamps), `S.did` (when a button was last pressed), `S.call`, `S.gear` 0-1, `S.flaps`, `S.fuel`, `S.air`, and whatever its own `state()` adds.
Everything on the state must survive `structuredClone`: no functions in it.
