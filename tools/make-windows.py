#!/usr/bin/env python3
"""Which part of a cockpit photo is window, for src/aircraft/kit/outside.js to paint the sky in.

    python3 tools/make-windows.py f16c/hud [--sheet look.png]

Reads tools/instruments/<aircraft>/win-<view>.src.json:
    { "photo": "hud-1",                       as build-parts.py names it
      "sky":   [ [[x,y],…], … ],              rough outlines, a few pixels INSIDE or OUTSIDE of the real edge does not matter
      "solid": [ [[x,y],…], … ],              what stands in front of it all the same: the HUD's frame, a mirror, a post
      "sure":  [ [[x,y],…], … ],              window whatever it looks like (lit symbols, a missile that was in the picture)
      "firm":  [ [[x,y],…], … ],              never window: a grey sill in front of grey houses, where the look of it does not tell
      "band": 9,                              how far, in pixels, the real edge may be from the outlines: it is looked for in there
      "soft": 0.8 }
and writes win-<view>.png beside it, white where there is window. Name it in the spec of the cut-outs:
    "sprites": { "win": { "photo":"tools/instruments/f16c/win-hud.png", "mask":[["rect",0,0,1920,1080]], "matte":[0,0], "fill":[0,0,0] } }
The edge is found by GrabCut, so a frame with a ragged outline comes out ragged."""
import json, pathlib, sys
import cv2, numpy as np
R = pathlib.Path(__file__).resolve().parent.parent
job = sys.argv[1]; ac, view = job.split('/')
src = R / f'tools/instruments/{ac}/win-{view}.src.json'; J = json.loads(src.read_text())
kept = R / f'tools/photos/{ac}/{J["photo"]}.jpg'                                       # one that is no longer shown as it was taken
im = cv2.imread(str(kept if kept.exists() else R / f'assets/{ac}/{J["photo"]}.jpg')); H, W = im.shape[:2]
def fill(L):
    m = np.zeros((H, W), np.uint8)
    for p in L: cv2.fillPoly(m, [np.round(np.array(p)).astype(np.int32)], 255)
    return m
m = fill(J['sky']); m[fill(J.get('solid', [])) > 0] = 0
b = J.get('band', 9)
if b:
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * b + 1, 2 * b + 1)); pad = cv2.copyMakeBorder(m, b, b, b, b, cv2.BORDER_REPLICATE)
    inner = cv2.erode(pad, k)[b:-b, b:-b]; outer = cv2.dilate(pad, k)[b:-b, b:-b]
    g = np.where(inner > 0, cv2.GC_FGD, np.where(outer > 0, np.where(m > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD), cv2.GC_BGD)).astype(np.uint8)
    far = cv2.dilate(outer, np.ones((61, 61), np.uint8)); keep = far > 0
    g[~keep] = cv2.GC_BGD
    cv2.grabCut(im, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    m = np.where((g == cv2.GC_FGD) | (g == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    m = cv2.medianBlur(m, 5)
m[fill(J.get('sure', [])) > 0] = 255
m[fill(J.get('firm', [])) > 0] = 0
s = J.get('soft', .8); out = cv2.GaussianBlur(m, (0, 0), s) if s else m
cv2.imwrite(str(src.with_name(f'win-{view}.png')), out)
if '--sheet' in sys.argv:
    a = out[..., None] / 255.; look = im * (1 - a) + np.array([200, 60, 220]) * a
    cv2.imwrite(sys.argv[sys.argv.index('--sheet') + 1], look)
print(f'{job}: {100 * (out > 127).mean():.1f}% of the picture is window')
