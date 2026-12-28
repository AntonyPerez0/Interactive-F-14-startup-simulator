#!/usr/bin/env python3
"""The pictures of a jet's stick and throttle, from the guide's own screenshots.

  python3 tools/make-grips.py fa18c <folder with the screenshots>

tools/grips/<jet>.json:
  { "stick": { "from": "h43-000.jpg",            the screenshot, as pdfimages gives it
               "crop": [x0, y0, x1, y1],         what of it is shown
               "wipe": [[r,g,b], …],             arrows and boxes of this colour are painted over
               "keep": [[x0, y0, x1, y1], …],    but not in here: a red button is near enough to an orange number
               "lift": 1.25 } }                  brighter, so that it can be read in a dark panel
Writes assets/<jet>/grip-<name>.webp. Where the switches are in it stands in the jet (`grips` in index.js), in pixels of the screenshot."""
import json, sys
from pathlib import Path
import cv2, numpy as np
root = Path(__file__).resolve().parent.parent
jet, src = sys.argv[1], Path(sys.argv[2])
for name, g in json.loads((root / 'tools/grips' / f'{jet}.json').read_text()).items():
    im = cv2.imread(str(src / g['from']))
    if g.get('wipe'):
        m = np.zeros(im.shape[:2], np.uint8)
        for c in g['wipe']:
            d = np.abs(im.astype(int) - np.array(c[::-1])).max(2)
            m |= (d < 75).astype(np.uint8) * 255
        for x0, y0, x1, y1 in g.get('keep', []): m[y0:y1, x0:x1] = 0
        im = cv2.inpaint(im, cv2.dilate(m, np.ones((5, 5), np.uint8)), 4, cv2.INPAINT_TELEA)
    x0, y0, x1, y1 = g['crop']; im = im[y0:y1, x0:x1].astype(float) / 255
    im = np.clip(im ** (1 / g.get('lift', 1)), 0, 1)
    if im.shape[0] > 720: im = cv2.resize(im, (round(im.shape[1] * 720 / im.shape[0]), 720), interpolation=cv2.INTER_AREA)      # shown 340 high, twice that on a fine screen
    out = root / f'assets/{jet}/grip-{name}.webp'
    cv2.imwrite(str(out), (im * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
    print(out.name, im.shape[1], im.shape[0], out.stat().st_size)
