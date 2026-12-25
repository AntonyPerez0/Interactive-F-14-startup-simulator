# Instrument cut-outs

The needles, pointers and counters in the trainer are the ones in the photos.
`tools/build-instruments.py` cuts them out, repairs the dial behind them, and packs
the pieces of one area into one image. The code that moves them is in
`src/aircraft/<aircraft>/instruments/<area>.js`.

Each `<aircraft>/<area>.json` holds:

```json
{ "photo": "pilot-front",
  "faces":   { "rpm":    { "clean": [ ...repairs, in order... ] } },
  "sprites": { "needle": { "mask": shape, "pivot": [x, y] },
               "digits": { "strip": { "s": "0123456789", "cell": [w, h], "size": px } } } }
```

- **faces** are patches of dial with the needle taken off. `A.face('rpm')` lays one down.
  Only what the repairs touched is kept. `"whole": shape` brings a region along as it is.
- **sprites** are what moves. `A.put('needle', { rot })` turns one about its `pivot`,
  in degrees clockwise from where it was photographed.
- **strip** is a counter wheel, one cell a character, for `A.drum`.

Shapes and repairs are the ones `build-parts.py` uses, described in
[tools/parts/README.md](../parts/README.md). Any entry may name a `photo` of its own.

```bash
pip install numpy pillow opencv-python-headless                               # once
python3 tools/build-instruments.py --only f14b/engine --sheet /tmp/a.png --zoom 4   # look first
python3 tools/build-instruments.py --only f14b/engine                         # then write
python3 tools/build-instruments.py --check                                    # is anything stale?
```

Three areas start from pictures that a script beside them draws, so run that first if you
change it or the photo:

- `f14b/flight-plates.py` makes `flight-*.png`: the compass card, Mach ring and attitude
  ball turn whole under fixed reflections, so their lettering is kept apart from the glass.
- `f14b/labels-plates.py` makes `labels-*.png`: the photos without the red page buttons.
- `av8b/hud-plates.py` makes `hud-low`, `-plain`, `-run`, `-mid`, `-high`, `-sea`, `-high-sea`, `-ship`, `-deck`: what is outside in
  flight, cut from the pictures of Chuck's guide, whose pdf it is given. It writes the sprites of `av8b/hud.json` too.
  Their `"matte":[dx,dy]` is where, in the same picture, a grey one says how solid they are; `"quality"` is the WebP's.

The output, `assets/<aircraft>/inst-<area>-<hash>.webp` and `<area>.art.js`, is
committed. Do not edit it. Run `python3 tools/build-sw.py` afterwards.
