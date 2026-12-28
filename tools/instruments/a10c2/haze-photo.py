#!/usr/bin/env python3
"""Takes what is outside off a photo whose windows outside() paints, with the symbols that were burned into it.

    python3 -I tools/instruments/a10c2/haze-photo.py <view> <the photo> <out.jpg>

    sight   what sight-photo.py wrote            -> assets/a10c2/sight-1.jpg
    hud     tools/photos/a10c2/hud-lit.jpg       -> assets/a10c2/hud-2.jpg

The windows are the outlines of win-<view>.src.json. Just inside them the frame goes on for a few pixels, so that no old sky shines round it;
behind that is haze, for as long as the painted sky takes to come."""
import json, pathlib, sys
import cv2, numpy as np

VIEW, SRC, OUT = sys.argv[1:4]
im = cv2.imread(SRC); H, W = im.shape[:2]
J = json.loads((pathlib.Path(__file__).resolve().parent / f'win-{VIEW}.src.json').read_text()); w = np.zeros((H, W), np.uint8)
for p in J['sky']: cv2.fillPoly(w, [np.array(p, np.int32)], 255)
for p in J['solid']: cv2.fillPoly(w, [np.array(p, np.int32)], 0)
w = cv2.dilate(w, np.ones((3, 3), np.uint8))
inside = lambda n: cv2.erode(w, np.ones((n, n), np.uint8), borderValue=255)
near = ((w > 0) & (inside(13) == 0)).astype(np.uint8); bare = im.copy(); bare[w > 0] = 0
im = np.where((w > 0)[..., None], cv2.inpaint(bare, near, 4, cv2.INPAINT_TELEA), im)
y = np.arange(H); haze = np.stack([np.interp(y, [0, 250, 300, H], v) for v in ([212, 214, 176, 118], [176, 200, 172, 140], [128, 186, 170, 158])], 1)[:, None] * np.ones((1, W, 1))
m = cv2.GaussianBlur(inside(9), (0, 0), 1)[..., None] / 255.
cv2.imwrite(OUT, np.clip(im * (1 - m) + haze * m, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
