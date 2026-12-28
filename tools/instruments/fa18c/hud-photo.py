#!/usr/bin/env python3
"""The photo of the HUD view, assets/fa18c/hud-<rev>.jpg, from one DCS picture of Chuck's F/A-18C guide: the one straight ahead over
a town, with the targeting pod on the right display (the 1202nd picture `pdfimages -j` gets out of the pdf).

    python3 -I tools/instruments/fa18c/hud-photo.py <that picture> <out.jpg>

It is lifted to daylight, and whatever the trainer draws itself is taken off: both display pages, the lit A/G, what is left
glowing in the windows of the up-front control, the engine and fuel figures, the card of the compass, the letter on the ALR-67.
The HUD's own symbols and the two black circles on its glass are outside the windows' edge, which instruments/hud.js paints
over; here they are only wiped, so that nothing of them is left along the frame."""
import sys
import cv2, numpy as np

A, OUT = sys.argv[1:3]
raw = cv2.imread(A)
im = ((raw.astype(np.float32) / 255) ** .70 * 255).astype(np.uint8)
H, W = im.shape[:2]
poly = lambda *p: cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
box = lambda x0, y0, x1, y1: poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))


def lay(over, mask, soft=.8):
    global im
    m = (cv2.GaussianBlur(mask, (0, 0), soft) if soft else mask)[..., None].astype(np.float32) / 255
    im = np.clip(im * (1 - m) + over * m, 0, 255).astype(np.uint8)


def flat(mask, top, foot, soft=.8):
    """from one colour (blue, green, red) at the top of the mask to another at its foot, with the grain of the rest"""
    ys = np.nonzero(mask.max(1))[0]; t = np.clip((np.arange(H)[:, None, None] - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)
    lay(np.array(top) * (1 - t) + np.array(foot) * t + grain, mask, soft)


def clone(mask, dx, dy, soft=1):
    lay(np.roll(im, (-dy, -dx), (0, 1)).astype(np.float32), mask, soft)


def heal(mask, r=4):
    global im
    im = cv2.inpaint(im, (mask > 40).astype(np.uint8), r, cv2.INPAINT_TELEA)


grain = np.random.default_rng(18).normal(0, .9, (H, W, 1))

# the glass of the two displays, with the little light that falls on it from the upper left
def glass(x0, y0, x1, y1, r):
    global im
    m = np.zeros((H, W), np.uint8); cv2.rectangle(m, (x0 + r, y0), (x1 - r, y1), 255, -1); cv2.rectangle(m, (x0, y0 + r), (x1, y1 - r), 255, -1)
    for a in (x0 + r, x1 - r):
        for b in (y0 + r, y1 - r): cv2.circle(m, (a, b), r, 255, -1, cv2.LINE_AA)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); u, v = (x - x0) / (x1 - x0), (y - y0) / (y1 - y0)
    k = np.clip(1.15 - .55 * (u * .7 + v), .35, 1.1)[..., None]
    lay(np.array([31, 30, 25]) * k + 6 + grain, m, 1.2)
glass(309, 702, 625, 1007, 34)
glass(1187, 700, 1478, 997, 30)

# the lit A/G
flat(box(171, 899, 214, 920), (20, 18, 17), (24, 22, 21))
# the windows of the up-front control and the two radio channels, all as dark as the first of them
for x0, y0, x1, y1 in ((949, 659, 1075, 691), (950, 710, 1074, 741), (950, 760, 1073, 791), (950, 809, 1072, 839), (950, 858, 1071, 887)):
    flat(box(x0, y0, x1, y1), (22, 24, 19), (16, 19, 14), 1)
flat(box(727, 656, 894, 688), (22, 24, 19), (16, 19, 14), 1)
flat(box(684, 861, 720, 892), (20, 24, 18), (15, 18, 13), .8); flat(box(1088, 856, 1122, 887), (20, 24, 18), (15, 18, 13), .8)

# engine and fuel figures
flat(box(437, 1061, 541, 1080), (34, 28, 36), (30, 25, 32), .8); flat(box(604, 1061, 676, 1080), (34, 28, 36), (30, 25, 32), .8)

# the compass: its card and the line over it
flat(poly((1782, 969), (1851, 969), (1851, 1000), (1779, 1002)), (43, 37, 33), (45, 39, 34), 1)
flat(poly((1815, 998), (1829, 998), (1822, 1017), (1814, 1017)), (45, 39, 34), (48, 36, 31), 1)

# the letter on the ALR-67
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); green = cv2.inRange(hsv, (38, 90, 40), (90, 255, 255)); heal(cv2.dilate(cv2.bitwise_and(green, box(1356, 1066, 1372, 1080)), np.ones((3, 3), np.uint8)), 3)

# the HUD's symbols, and the two circles on its glass with the edges of the glass they lie on
f = raw.astype(np.int16); lit = ((f[..., 1] - np.maximum(f[..., 0], f[..., 2]) > 9) * 255).astype(np.uint8)
heal(cv2.dilate(cv2.bitwise_and(lit, poly((715, 15), (1010, 15), (1062, 60), (1095, 60), (1095, 200), (1072, 400), (1072, 462), (940, 462), (930, 438), (875, 438), (864, 462), (737, 462), (737, 380), (708, 240))), np.ones((7, 7), np.uint8)), 4)
flat(poly((1062, 58), (1098, 48), (1118, 48), (1146, 72), (1134, 72), (1134, 90), (1126, 92), (1120, 100), (1062, 104)), (219, 200, 181), (216, 199, 184), 1.5)
for a, b in (((1098, 40), (1130, 78)), ((1118, 43), (1152, 80))): cv2.line(im, a, b, (150, 158, 140), 2, cv2.LINE_AA)
cv2.imwrite(OUT, im, [cv2.IMWRITE_JPEG_QUALITY, 93])
