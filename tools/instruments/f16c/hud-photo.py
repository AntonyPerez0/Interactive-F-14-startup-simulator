#!/usr/bin/env python3
"""The photo of the HUD view, assets/f16c/hud-<rev>.jpg, from two DCS pictures of Chuck's F-16C guide (pages 561 and 568).

    python3 -I tools/instruments/f16c/hud-photo.py <page 561's picture> <page 568's picture> <out.jpg>

It was taken at dusk with an AMRAAM on its way, so the cockpit is lifted to daylight, and whatever the trainer draws itself is taken off:
the pages of the displays, the words of the data entry display, the threat symbol, the needles and the counters. What a needle hid
comes from the other picture, where it points elsewhere. What is outside is painted over by hud.js and stays as it is."""
import sys
import cv2, numpy as np

A, B, OUT = sys.argv[1:4]
lift = lambda p: ((cv2.imread(p).astype(np.float32) / 255) ** .68 * 255).astype(np.uint8)
im, other = lift(A), lift(B)
poly = lambda *p: cv2.fillPoly(np.zeros(im.shape[:2], np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
disc = lambda x, y, r: cv2.circle(np.zeros(im.shape[:2], np.uint8), (round(x * 8), round(y * 8)), round(r * 8), 255, -1, cv2.LINE_AA, 3)


def lay(over, mask, soft=1.2):
    global im
    m = cv2.GaussianBlur(mask, (0, 0), soft)[..., None].astype(np.float32) / 255
    im = np.clip(im * (1 - m) + over * m, 0, 255).astype(np.uint8)


def heal(mask, r=3, grow=1):
    global im
    m = cv2.dilate(mask, np.ones((2 * grow + 1,) * 2, np.uint8)) if grow else mask
    im = cv2.inpaint(im, (m > 40).astype(np.uint8), r, cv2.INPAINT_TELEA)


def borrow(box, at, mask):
    """the same dial in the other picture, laid on this one: `at` where its corner is there, roughly"""
    x, y, w, h = box
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)[y:y + h, x:x + w].astype(np.float32); o = cv2.cvtColor(other, cv2.COLOR_BGR2GRAY).astype(np.float32)
    k = 1.066; M = np.array([[k, 0, at[0]], [0, k, at[1]]], np.float32)
    _, M = cv2.findTransformECC(g, o, M, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 400, 1e-6), None, 5)
    got = cv2.warpAffine(other, M, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    full = im.copy(); full[y:y + h, x:x + w] = got; lay(full, mask, .8)


def flat(mask, top, foot):
    y = np.linspace(0, 1, im.shape[0])[:, None, None]; ys = np.nonzero(mask.max(1))[0]; t = np.clip((y * im.shape[0] - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)
    lay(np.broadcast_to(np.array(top) * (1 - t) + np.array(foot) * t, im.shape).astype(np.float32), mask, .9)


def rounded(x0, y0, x1, y1, r):
    m = np.zeros(im.shape[:2], np.uint8); cv2.rectangle(m, (x0 + r, y0), (x1 - r, y1), 255, -1); cv2.rectangle(m, (x0, y0 + r), (x1, y1 - r), 255, -1)
    for a in (x0 + r, x1 - r):
        for b in (y0 + r, y1 - r): cv2.circle(m, (a, b), r, 255, -1, cv2.LINE_AA)
    return m


# the two displays and the data entry display: dark glass
flat(rounded(502, 780, 709, 988, 16), (13, 10, 10), (8, 6, 6))
flat(rounded(1198, 787, 1408, 994, 16), (13, 10, 10), (8, 6, 6))
flat(poly((1205, 560), (1411, 560), (1409, 634), (1203, 634)), (30, 25, 23), (28, 24, 22))

# what glows green on the scope, its button and the HUD's projector
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); green = cv2.inRange(hsv, (38, 90, 45), (92, 255, 255))
for area in (disc(672, 648, 60), poly((535, 667), (566, 667), (566, 682), (535, 682))): heal(cv2.bitwise_and(green, area), 4, 2)
grey = np.repeat(im.mean(2, keepdims=True), 3, 2) * np.array([.97, 1, .98]); lay(np.minimum(grey, np.where(cv2.dilate(green, np.ones((5, 5)))[..., None] > 0, 26, 255)), disc(672, 648, 58), .5)
ring = (74, 80, 76)
for r in (14, 41.6): cv2.ellipse(im, (round(672.5 * 8), round(649.5 * 8)), (round(r * 8),) * 2, 0, 0, 360, ring, 1, cv2.LINE_AA, 3) if r < 20 else cv2.ellipse(im, (round(672.5 * 8), round(649.5 * 8)), (round(r * 8),) * 2, 0, 236, 304, ring, 1, cv2.LINE_AA, 3)
for a, b in (((672.6, 594), (672.6, 636)), ((672.6, 663), (672.6, 678)), ((600, 649), (658, 649.4)), ((687, 649.8), (724, 650))): cv2.line(im, tuple(round(v * 8) for v in a), tuple(round(v * 8) for v in b), ring, 1, cv2.LINE_AA, 3)
lay(np.full_like(im, (44, 48, 50)), cv2.ellipse(np.zeros(im.shape[:2], np.uint8), (956, 477), (19, 11), 0, 180, 360, 255, -1, cv2.LINE_AA), .8)
flat(poly((935, 476), (978, 476), (981.5, 480), (984, 516), (930, 516), (932, 480)), (46, 50, 52), (30, 33, 35)); lay(np.full_like(im, (62, 67, 70)), poly((935, 476), (978, 476), (979, 477.6), (934, 477.6)), .5)
# the lit chevron of the indexer
lit = cv2.inRange(cv2.cvtColor(im, cv2.COLOR_BGR2HSV), (8, 90, 90), (36, 255, 255)); heal(cv2.bitwise_and(lit, poly((632, 484), (666, 484), (666, 516), (632, 516))), 4, 3)

dull = im.mean(2, keepdims=True) * np.array([1.08, .98, .94]); lay(np.minimum(dull, 27), poly((622, 440), (668, 440), (668, 524), (622, 524)), 1.5); flat(poly((537, 670), (564, 670), (564, 682), (537, 682)), (26, 24, 23), (26, 24, 23))

# the dials. What a needle hid comes from the other picture, and the rest is filled
borrow((778, 924, 160, 156), (724, 926), poly((794, 984), (822, 990), (822, 997), (812, 998), (794, 991)))
flat(cv2.bitwise_and(disc(856, 1003, 46), 255 - poly((790, 900), (820, 900), (815, 1080), (790, 1080))), (43, 37, 34), (36, 30, 27))
borrow((964, 926, 160, 154), (926, 928), poly((974, 980), (998, 984), (994, 994), (974, 990)))
flat(poly((990, 992), (1069, 992), (1069, 1019), (990, 1019)), (30, 26, 24), (28, 24, 22)); flat(poly((1018, 985), (1036, 985), (1036, 1028), (1018, 1028)), (32, 28, 26), (30, 26, 24))
frame = (150, 156, 152)
for a, b in (((992, 994), (1019, 994)), ((992, 994), (992, 1017)), ((992, 1017), (1019, 1017)), ((1036, 994), (1068, 994)), ((1068, 994), (1068, 1017)), ((1036, 1017), (1068, 1017))): cv2.line(im, a, b, frame, 1, cv2.LINE_AA)
flat(poly((1349, 698), (1407, 698), (1407, 713), (1349, 713)), (34, 29, 26), (34, 29, 26)); flat(poly((1370, 690), (1384, 690), (1384, 720), (1370, 720)), (32, 28, 25), (32, 28, 25))
dial = ((36, 31, 28), (34, 29, 26))
flat(poly((1487, 786), (1503, 791), (1502, 800), (1486, 793)), (26, 23, 22), (26, 23, 22))
flat(poly((1532, 884), (1539, 884), (1551, 898), (1549, 902), (1531, 893)), *dial)
flat(poly((1506, 983), (1538, 988), (1538, 999), (1504, 999)), *dial)
hundred = im[862:876, 1498:1516].copy(); full = im.copy(); full[986:1000, 1505:1523] = hundred; lay(full, poly((1506, 987), (1522, 987), (1522, 999), (1506, 999)), .7)      # the 100 of the dial above
flat(poly((1221, 657), (1284, 657), (1286, 704), (1220, 704)), (30, 26, 24), (24, 21, 20))
cv2.imwrite(OUT, im, [cv2.IMWRITE_JPEG_QUALITY, 93])
