#!/usr/bin/env python3
"""The photo of the close view of the HUD, assets/a10c2/sight-<rev>.jpg, from a DCS picture of Chuck's A-10C guide (page 252).

    python3 -I tools/instruments/a10c2/sight-photo.py <page 252's second picture> <between.png>

It was taken low over the sea with the sun behind, so the cockpit is lifted to daylight. What the trainer moves itself is taken off: the
hands of the accelerometer and the card of the compass. tools/photos/a10c2/sight-lit.jpg, written beside it, still has them, to cut them from.
Then haze-photo.py takes away what is outside."""
import pathlib, sys
import cv2, numpy as np

SRC, OUT = sys.argv[1:3]
R = pathlib.Path(__file__).resolve().parent.parent.parent.parent
im = cv2.resize(cv2.imread(SRC)[34:880], (1920, 1080), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
im = np.clip(im + .6 * (im - cv2.GaussianBlur(im, (0, 0), 1.6)), 0, 255)
im = ((im / 255) ** .6 * 255).astype(np.uint8)
cv2.imwrite(str(R / 'tools/photos/a10c2/sight-lit.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 95])


def poly(*p):
    return cv2.fillPoly(np.zeros(im.shape[:2], np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)


def lay(over, mask, soft=1.):
    global im
    m = cv2.GaussianBlur(mask, (0, 0), soft)[..., None].astype(np.float32) / 255
    im = np.clip(im * (1 - m) + over * m, 0, 255).astype(np.uint8)


def bar(a, b, w, ink):
    m = cv2.line(np.zeros(im.shape[:2], np.uint8), *[tuple(round(v * 8) for v in p) for p in (a, b)], 255, w, cv2.LINE_AA, 3)
    lay(np.full_like(im, ink), m, .8)


# the accelerometer: its hands, then the ticks and the figure they stood on
hands = poly([88, 122], [150, 122], [186, 126], [190, 154], [166, 160], [165, 172], [148, 184], [112, 186], [102, 184], [88, 162])
y, x = np.mgrid[0:1080, 0:1920].astype(np.float32); near = cv2.dilate(hands, np.ones((25, 25), np.uint8)) > 0
ring = near & (cv2.dilate(hands, np.ones((9, 9), np.uint8)) == 0) & (im.max(2) < 58)
A = np.stack([np.ones(ring.sum()), x[ring], y[ring], x[ring] * y[ring] / 1e3], 1); flat = np.zeros(im.shape, np.float32)
for i in range(3):
    k, *_ = np.linalg.lstsq(A, im[..., i][ring].astype(np.float32), rcond=None); flat[..., i] = k[0] + k[1] * x + k[2] * y + k[3] * x * y / 1e3
lay(flat + np.random.default_rng(1).normal(0, 1.1, im.shape[:2])[..., None], hands, 2)
INK = (70, 71, 71)
bar((93, 136.6), (113, 136.8), 4, INK); bar((97, 158.6), (112, 155.6), 3, INK); bar((106, 181), (122, 174.4), 4, INK)
shift = np.roll(im, (-1, -152), (0, 1)); lay(shift, poly([130, 153], [152, 153], [152, 180], [130, 180]), 1)      # the 0 of its 10

# the compass: the line, and the figures and ticks of its card, which bulges a little to the right
card = poly([1617, 102], [1778, 102.4], [1791, 166], [1614, 166.6])
glass = poly([1622, 74], [1790, 74], [1796, 82], [1793, 190], [1786, 196], [1622, 197], [1615, 190], [1618, 82])
g = im.astype(np.float32); plain = np.full_like(g, 0); xs = np.linspace(0, 1, 1920)
for a, b, ink in ((74, 102.5, (28, 28, 28)), (102.5, 166.4, (47, 43, 41)), (166.4, 198, (28, 28, 28))): plain[int(a):int(b) + 1] = ink
u = np.clip((x - 1615) / 175, 0, 1)[..., None]; shine = 1 - .28 * (1 - u) + .32 * np.exp(-((u - .9) / .09) ** 2)
plain[103:166] = (plain * shine)[103:166]; plain[103:166, 1786:] = 30
plain[:75] = 30; plain[197:] = 30; lay(plain, glass | poly([1692, 69], [1716, 69], [1716, 80], [1692, 80]) | poly([1686, 190], [1712, 190], [1712, 201], [1686, 201]), .8); lay((plain * 0 + 30), poly([1779, 100], [1800, 100], [1800, 168], [1791.5, 168]), .8)
bar((1780.4, 106), (1790, 163), 2, (112, 112, 110))

# three glints of sky in the tips of the gaps, too small to be windows
for q in ((560.5, 250.5, 5), (1357.5, 250.5, 5), (1387, 342, 4)): lay(np.full_like(im, 26), cv2.circle(np.zeros(im.shape[:2], np.uint8), (round(q[0] * 8), round(q[1] * 8)), q[2] * 8, 255, -1, cv2.LINE_AA, 3), .8)
cv2.imwrite(OUT, im)
