# Switch cut-outs

The trainer does not draw switches, it moves the ones in the photos.
`tools/build-parts.py` cuts the lever, knob or button out of the cockpit photo,
repairs the panel behind it, and packs the pieces into one image per photo.
Needles, counters and displays are in [tools/instruments](../instruments/README.md).

Each `<aircraft>/*.json` holds specs by control id. All coordinates are photo
pixels (1920x1080), x right, y down. Angles are degrees clockwise; for a knob 0 is up.

```json
"battSw": {
  "home": "on",
  "clean": [ ...repairs, in order... ],
  "toggle": { ... } | "knob": { ... } | "push": shape | "layers": [ ... ]
}
```

**`home`** is the state the photo shows. In that state the page shows the bare
photo. Leave it out only when the photo matches none of the states (a knob
photographed between two detents). `"skip": true` marks a control that has nothing to move.

**Shapes**: `{"circle":[x,y,r]}`, `{"ellipse":[x,y,rx,ry,deg]}`, `{"poly":[[x,y],…]}`,
`{"rect":[x,y,w,h,radius]}`, `{"line":[x0,y0,x1,y1,width0,width1]}` (a tapered capsule).
A list is a union. `"grow":px` on any of them widens it.

## Kinds

- **toggle** `{"pivot":[x,y],"tip":[x,y],"cap":shape,"shaft":shape,"tips":{state:[x,y]},"cone":false,"capScale":{state:1.0}}`
  `pivot` is where the lever enters the bushing, `tip` the centre of its end in the photo.
  The shaft pivots and stretches to each state's tip; the cap rides on it. `cone:true`
  turns the cap with the lever (pointed or paddle-shaped ends). A lever sticks UP out of the panel
  and the camera is off to one side, so tip = pivot + n + k*throw, where n is the way knobs on
  that panel lean and throw points at the printed legend. Centre is therefore pivot + n, not pivot.
- **knob** `{"rim":[x,y,rx,ry,deg],"home":angle,"mask":shape,"angles":{state:deg}}`
  `rim` is the ellipse the round face makes in the photo; it turns in that plane. `home` is the
  screen angle its pointer has in the photo. `angles` defaults to the control's own `angles`.
  Give a `mask` when a grip or pointer sticks out past the rim. The turning ellipse covers itself, so
  a plain round face needs no `clean` unless part of its pointer runs down the side or onto the panel.
- **push** a shape, or a list of shapes for a keypad or a stack (in the order of its states). It sinks and darkens when pressed.
- **layers** anything else: `{"mask":shape,"o":[x,y],"at":{state:[transforms]},"show":[states],"feather":0.7}`.
  Transforms are CSS order about `o`: `["t",dx,dy] ["r",deg] ["s",sx,sy] ["m",a,b,c,d]`.
  `show` limits a layer to some states. `"from":[dx,dy]` moves the cut-out by minus that much, so a sibling
  switch photographed in the wanted position can lend its lever (`"photo":"other-stem"` for another photo).
  `"gain"` brightens or darkens, `"cut":shape` removes from the mask, `"under":true` puts it below other parts,
  `"text":{legend}` draws a printed or lit caption instead of a cut-out. `"lit":true` shows it only while the control's light is on.
  `"sink":1` makes it press like a `push` (for one drawn with layers).
  Kinds can be combined in one spec.

## Repairs (`clean`)

`inpaint {mask,r}` · `clone {mask,from:[dx,dy]}` copies what is at (x+dx, y+dy) · `blend` the same but matched to
its new surroundings · `mirror {mask,c}` the opposite side of a point, good for bushings and rings ·
`flip {mask,c,deg}` reflect in a line · `fill {mask,color,alpha}` · `shade {mask,gain}` ·
`text {s,at,size,rot,color,bold,wide,blur,alpha}` reprint a hidden legend.

Repair text by wiping the WHOLE word to clean panel first (clone/blend a blank patch) and then reprinting it whole;
half-old, half-new letters show. Inpainting next to lettering smears it: clone clean panel there instead.
