#!/usr/bin/env python3
"""Take the red page labels off the cockpit photos.

    python3 tools/instruments/f14b/labels-plates.py

The photos come from a touch-screen profile and carry its seven page buttons:
LEFT, BOTTOM, PILOT, RIGHT, NAV, ABOUT, RIO. They do nothing here and look like
broken controls. They are a third of pure red laid over the picture, with
lettering on top, so the panel behind can still be read through them: this takes
the red back out and only makes up what the letters and the rims hide.

Writes labels-<photo>.png beside itself, black but for the repaired patches;
labels.json cuts its faces from those. Run it again if a photo changes, then
tools/build-instruments.py --only f14b/labels.
"""
import pathlib
import cv2, numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ASSETS = HERE.parents[2] / 'assets/f14b'
PHOTOS = ['pilot-front', 'pilot-consoles', 'rio-left', 'rio-centre', 'rio-right']
ALPHA, RED = .30, np.array([255, 4, 4], np.float32)
AREAS = [(700, 915, 104, 155), (1122, 915, 125, 155)]          # where to look: x y w h
MARGIN = 5


def boxes(im):
    """The labels, by their redness, to half a pixel."""
    s = cv2.GaussianBlur(im, (0, 0), 1); d = s[..., 0] - (s[..., 1] + s[..., 2]) / 2
    red = np.zeros(d.shape, np.uint8)
    for x, y, w, h in AREAS: red[y:y + h, x:x + w] = d[y:y + h, x:x + w] > 36
    red = cv2.morphologyEx(red, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, _, st, _ = cv2.connectedComponentsWithStats(red)
    return [tuple(int(v) for v in st[i][:4]) for i in range(1, n) if st[i][4] > 800]


def clean(im):
    H, W = im.shape[:2]; out = im.copy(); patch = np.zeros((H, W), np.float32)
    for x, y, w, h in boxes(im):
        X, Y = x - 16, y - 16; X1, Y1 = min(W, x + w + 16), min(H, y + h + 16)
        at = np.s_[Y:Y1, X:X1]; a = out[at].copy(); hh, ww = a.shape[:2]
        cover = np.zeros((hh, ww), np.float32); cover[y - Y:y - Y + h, x - X:x - X + w] = 1
        soft = cv2.GaussianBlur(cover, (0, 0), 1.5) * ALPHA
        back = np.clip((a - soft[..., None] * RED) / (1 - soft[..., None]), 0, 255)
        grey = back @ np.array([.1, .55, .35], np.float32)     # the red channel is the least use here

        """what cannot be read through: the lettering, any underline, and the rim"""
        orange = (a[..., 0] - a[..., 2] > 100) | (a[..., 0] > 185)
        white = (a.min(2) > 95) & (a.min(2) > cv2.erode(a.min(2), np.ones((9, 9))) + 45)
        ink = ((orange | white) & (cover > 0)).astype(np.uint8)
        ink = cv2.dilate(ink, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        rim = cv2.dilate(cover, np.ones((5, 5))) - cv2.erode(cover, np.ones((5, 5)))
        hole = np.maximum(ink, (rim > 0).astype(np.uint8)) * 255

        """the colour is averaged over a wide patch: a JPEG keeps little of it, and red least of all"""
        ok = (cv2.dilate(cover, np.ones((9, 9))) == 0).astype(np.float32)
        tint = a - (a @ np.array([.1, .55, .35], np.float32))[..., None]
        k = lambda v: cv2.GaussianBlur(v, (0, 0), 7)
        tint = k(tint * ok[..., None]) / np.maximum(k(ok), 1e-3)[..., None]
        flat = np.clip(grey[..., None] + tint, 0, 255).astype(np.uint8)
        flat = np.where((cover > 0)[..., None] | (hole > 0)[..., None], flat, np.clip(a, 0, 255).astype(np.uint8))
        flat = cv2.inpaint(flat, hole, 4, cv2.INPAINT_TELEA).astype(np.float32)
        rng = np.random.default_rng(x * 7919 + y)              # the photo has a grain, and a smooth patch shows
        n = cv2.GaussianBlur(rng.normal(0, 1, (hh, ww)).astype(np.float32), (0, 0), .8) * 3
        flat += (n * (hole > 0))[..., None]
        m = cv2.GaussianBlur(cv2.dilate(cover, np.ones((2 * MARGIN - 3,) * 2)), (0, 0), .8)[..., None]
        out[at] = a * (1 - m) + np.clip(flat, 0, 255) * m
        patch[Y:Y1, X:X1] = np.maximum(patch[Y:Y1, X:X1], cv2.dilate(cover, np.ones((2 * MARGIN + 7,) * 2)))
    return np.where(patch[..., None] > 0, np.clip(out, 0, 255), 0).round().astype(np.uint8)


if __name__ == '__main__':
    for p in PHOTOS:
        im = np.asarray(Image.open(ASSETS / f'{p}.jpg').convert('RGB'), np.float32)
        Image.fromarray(clean(im)).save(HERE / f'labels-{p}.png', optimize=True)
        print(p, boxes(im))
