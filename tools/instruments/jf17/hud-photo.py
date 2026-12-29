#!/usr/bin/env python3
"""The photo of the view `fight`, assets/jf17/fight-<rev>.jpg, from two DCS pictures of Chuck's JF-17 guide (pages 233 and 100).

    python3 -I tools/instruments/jf17/hud-photo.py <page 233's picture> <page 100's picture> <out.jpg>

Page 233 is the HUD with a lock and the three displays, 1763 wide: it is laid out 1.04 times as big, and what is then missing at the left edge,
83 of its pixels, comes from page 100, taken from the same seat: one homography, found by the marks on the panel, fits the frame, the sill and the wall.
The cockpit lay in the shadow and is lifted to daylight.

Then what the trainer draws itself is taken off: the pages, the letters of the UFCP, the light of its HNS key, two status lights, the clock, the card of the
compass and the white lines of three knobs. The clouds in the mirror are blurred away. What is outside, the HUD's symbols with it, is painted over by fight.js."""
import sys
import cv2, numpy as np

A, B, OUT = sys.argv[1:4]
W, H, K, X0, Y0 = 1920, 1080, 1.04, -83.15, 14
T = np.array([[K, 0, -X0 * K + (K - 1) / 2], [0, K, -Y0 * K + (K - 1) / 2], [0, 0, 1.]])
SEAT = np.array([[1.431284, -.01931039, -585.396], [.0204872, 1.389804, -230.3166], [4.487237e-05, -3.823308e-05, 1.]])          # page 100 to page 233
lift = lambda p, g: ((cv2.imread(p).astype(np.float32) / 255) ** g * 255).astype(np.uint8)
im = cv2.warpAffine(lift(A, .6), T[:2], (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
side = cv2.warpPerspective(lift(B, .8), np.array([[1, 0, 0], [0, 1, 40], [0, 0, 1.]]) @ T @ SEAT, (W, H + 40), flags=cv2.INTER_AREA).astype(np.float32)


def poly(*p): return cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
def rect(x0, y0, x1, y1): return poly((x0, y0), (x1, y0), (x1, y1), (x0, y1))
def oval(x, y, rx, ry): return cv2.ellipse(np.zeros((H, W), np.uint8), (round(x * 8), round(y * 8)), (round(rx * 8), round(ry * 8)), 0, 0, 360, 255, -1, cv2.LINE_AA, 3)
def lay(over, mask, soft=1.):
    global im
    m = (cv2.GaussianBlur(mask, (0, 0), soft) if soft else mask)[..., None].astype(np.float32) / 255; im = im * (1 - m) + over * m
def shift(dx, dy): return cv2.warpAffine(im, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H))                     # what lay dx, dy away is here now
def flat(mask, *rgb, soft=.8):
    """from its top to its foot, evenly spread"""
    ys = np.nonzero(mask.max(1))[0]; t = np.clip((np.arange(H) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1); c = np.float32(rgb)[:, ::-1]
    lay(np.stack([np.interp(t, np.linspace(0, 1, len(c)), c[:, i]) for i in range(3)], 1)[:, None, :] * np.ones((H, W, 1)), mask, soft)
def heal(mask, r=4):
    global im
    im = cv2.inpaint(np.clip(im, 0, 255).astype(np.uint8), (mask > 60).astype(np.uint8), r, cv2.INPAINT_TELEA).astype(np.float32)


# the left edge. The windshield's frame is a little wider there: at the seam it comes down to meet its other half. And its light brought to that of the picture it joins, row by row
cut = round(-X0 * K) + 3; u, v = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
side = cv2.remap(side, u, 40 + v - 27 * np.clip(u / cut, 0, 1.2) * np.clip((330 - v) / 150, 0, 1), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
a = im[:, cut + 2:cut + 22].mean(1); b = side[:, cut + 2:cut + 22].mean(1); k = cv2.GaussianBlur((a + 6) / (b + 6), (0, 0), sigmaX=1, sigmaY=22).clip(.6, 1.5)
fade = np.clip((cut + 14 - np.arange(W)) / 13, 0, 1)[None, :, None]; im = im * (1 - fade) + np.clip(side * k[:, None, :], 0, 255) * fade

# the three displays: sheets of 480 by 640 (glass.js), corners top left, top right, bottom left, bottom right
for a, b, c, d in (((289.4, 572.8), (615.5, 569.4), (320.9, 977), (632.8, 970.9)), ((709.4, 813.8), (1020.2, 808.6), (715.7, 1216), (1022.8, 1208)), ((1102, 564), (1416.4, 560.6), (1095.6, 962), (1394.7, 955.6))):
    flat(poly(a, b, d, c), (37, 37, 49), (31, 31, 40), (28, 28, 36), (26, 26, 32))

# the UFCP: the third line is dark in the picture, and so the other three get its glass. A gray bead for the green one of HNS
dark = im[582:607, 821:948].copy()
for x0, y0, x1, y1 in ((819.5, 500, 947.5, 526), (820.5, 541, 947.5, 567), (823, 619.5, 946.5, 643.5)):
    M = np.float32([[(x1 - x0) / 127, 0, x0], [0, (y1 - y0) / 25, y0]]); lay(cv2.warpAffine(dark, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), rect(x0, y0, x1, y1), .7)
lay(shift(41, -.6), poly((1041, 540), (1077, 540), (1077, 560.4), (1041, 560.4)), 1.5)
grey = im.mean(2, keepdims=True) * np.float32([1.03, 1, .98]); lay(grey, rect(1036, 534, 1084, 578), 3)          # and what it threw round it

# A/A and AB, the clock
lay(shift(-39.6, 0), rect(1146, 451, 1171, 471), 1); lay(shift(39.6, 0), rect(1181, 483, 1206, 512), 1)
flat(rect(1466.5, 954.5, 1531.5, 971.5), (40, 41, 41), (36, 37, 37)); lay(im.mean(2, keepdims=True) * np.float32([1, 1, .98]), rect(1462, 928, 1537, 1022), 2); flat(rect(1464.5, 984, 1529.5, 1000.5), (39, 40, 40), (35, 36, 36))

# the card of the compass: every row in the color it has between the figures
card = poly((1651.5, 591.5), (1668, 594), (1690, 595.5), (1712, 595.5), (1732, 594), (1727.5, 627), (1690, 630), (1649, 626)); over = im.copy(); s = np.sort(im[588:634, 1656:1722], axis=1); s = np.concatenate([s[:11, 44:58].mean(1), s[11:, 14:26].mean(1)]); s = cv2.GaussianBlur(s, (0, 0), sigmaX=1, sigmaY=2.2)
over[588:634] = s[:, None, :]; lay(over, card, 1.2)
over = im.copy(); over[:, 1702:1715] = im[:, 1696:1697]; lay(over, poly((1704, 589.5), (1714, 589.5), (1711, 602), (1702, 602)), .8)

# the white lines of HUD CONT, HUD BRT and UFCP BRT: fight.js draws them where the knobs stand. Down the side of the first one each row is carried across
y = np.arange(716, 764); mid = np.interp(y, [716, 722, 761, 764], [704.8, 703.8, 696.3, 696.3]); over = im.copy()
for v, x in zip(y, mid):
    l, r = round(x - 8), round(x + 8); p, q = im[v, l - 2:l + 1].mean(0), im[v, r:r + 3].mean(0); t = np.linspace(0, 1, r - l + 1)[:, None]; over[v, l:r + 1] = p * (1 - t) + q * t + (np.sin(np.arange(r - l + 1) * 1.25 + 1) * 5)[:, None]
lay(over, poly((697, 721), (711, 721), (704.5, 762), (688.5, 762)), 1)
for p in (((689, 759), (704, 759), (707, 782), (692, 782)), ((779.5, 770.5), (808.5, 769.5), (808.5, 780.5), (779.5, 781.5)), ((1027.5, 766), (1056.5, 766), (1056.5, 777), (1027.5, 777))): heal(poly(*p), 5)

# the mirror: only its light is left
m = poly((1757.5, 150), (1767, 131), (1800, 116), (1840, 114), (1862, 122), (1880, 145), (1921, 272), (1921, 594), (1880, 612), (1852, 615), (1838, 605), (1825, 582), (1762, 200)); w = m[..., None].astype(np.float32) / 255
blur = lambda v: cv2.resize(cv2.GaussianBlur(cv2.resize(v, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 16), (W, H), interpolation=cv2.INTER_LINEAR)
lay(blur(im * w) / np.maximum(blur(m.astype(np.float32) / 255), .02)[..., None], cv2.erode(m, np.ones((3, 3), np.uint8)), 1)

# lifted out of the dark, the picture's own compression shows as flecks of color on the black panels: their light stays, their color is calmed
lab = cv2.cvtColor(np.clip(im, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32); calm = cv2.GaussianBlur(cv2.medianBlur(lab.astype(np.uint8), 9)[..., 1:].astype(np.float32), (0, 0), 3)
near = cv2.GaussianBlur(((lab[..., 0] < 92) & (np.abs(lab[..., 1] - 128) + np.abs(lab[..., 2] - 128) < 26)).astype(np.float32), (0, 0), 1.5); near[:372] = 0; lab[..., 1:] = lab[..., 1:] * (1 - near[..., None]) + calm * near[..., None]
im = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
cv2.imwrite(OUT, im, [cv2.IMWRITE_JPEG_QUALITY, 88])
