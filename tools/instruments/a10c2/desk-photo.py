#!/usr/bin/env python3
"""The photo of the view Displays & UFC, assets/a10c2/desk-<rev>.jpg, from a DCS picture of Chuck's A-10C guide (page 37).

    python3 -I tools/instruments/a10c2/desk-photo.py <page 37's first picture>        writes tools/photos/a10c2/desk-lit.jpg, as it was
    python3 tools/make-windows.py a10c2/desk                                         finds the windows in that
    python3 -I tools/instruments/a10c2/desk-photo.py                                 takes off what the trainer paints or moves itself

It is the picture of the main panel, front-1, from further back: the same light and the same second. So what is taken off a dial there fits here too,
and instruments/desk.js lays the dials of front.js over these. Taken off here is what front-1 has not: the hands of the accelerometer, the card of the compass, the two screens and what is outside."""
import pathlib, shutil, sys
import cv2, numpy as np

R = pathlib.Path(__file__).resolve().parent.parent.parent.parent
LIT = R / 'tools/photos/a10c2/desk-lit.jpg'
if len(sys.argv) > 1: shutil.copy(sys.argv[1], LIT); sys.exit()
im = cv2.imread(str(LIT)); H, W = im.shape[:2]


def poly(*p): return cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.array(p, np.float32) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
def lay(over, mask, soft=1.):
    global im
    m = (cv2.GaussianBlur(mask, (0, 0), soft) if soft else mask)[..., None].astype(np.float32) / 255
    im = np.clip(im * (1 - m) + over * m, 0, 255).astype(np.uint8)
def bar(a, b, w, ink):
    lay(np.full_like(im, ink), cv2.line(np.zeros((H, W), np.uint8), *[tuple(round(v * 8) for v in p) for p in (a, b)], 255, w, cv2.LINE_AA, 3), .6)


# the hands of the accelerometer, and the ticks and the 2 they stood on
near = cv2.dilate(poly([607, 62], [632, 76], [630, 82], [616, 74]) | poly([602, 96], [640, 89], [640, 98], [603, 102]) | poly([605, 109], [628, 99], [630, 105], [609, 112]), np.ones((5, 5), np.uint8))
im = cv2.inpaint(im, near, 3, cv2.INPAINT_TELEA); INK = (72, 74, 74)
bar((606, 66), (613, 70), 2, INK); bar((600, 97), (608, 97), 2, INK); bar((605, 110), (611, 107), 2, INK)
two = [(615, 76), (616.5, 73.5), (619, 73.5), (620, 76), (615, 81.5), (620.5, 81.5)]
for a, b in zip(two, two[1:]): bar(a, b, 1, (96, 98, 98))
# the card of the compass: its window goes dark
lay(np.full_like(im, (22, 21, 21)), poly([1236, 71], [1316, 72], [1315, 126], [1236, 126]), .7)
# the screens
for q in (([325, 639], [588, 641], [592.5, 890], [338, 888]), ([1322, 647], [1588, 650], [1575, 901], [1311, 898])): lay(np.full_like(im, (31, 29, 28)), poly(*q), .5)
# slivers of sky between the struts of the glass, too small to be windows
B = im.astype(int); thin = np.zeros((H, W), np.uint8)
for x0, y0, x1, y1 in ((738, 120, 800, 335), (796, 362, 811, 404), (1118, 120, 1190, 345), (1103, 362, 1118, 404)):
    z = B[y0:y1, x0:x1]; thin[y0:y1, x0:x1] = np.where((z[..., 0] > 95) & (z[..., 0] + 20 > z[..., 2]), 255, 0)
win = cv2.imread(str(R / 'tools/instruments/a10c2/win-desk.png'), 0)
thin[cv2.dilate(win, np.ones((5, 5), np.uint8)) > 8] = 0; im = cv2.inpaint(im, cv2.dilate(thin, np.ones((3, 3), np.uint8)), 3, cv2.INPAINT_TELEA)
# what is outside: just inside the windows the frame goes on for a few pixels, so that no old sky shines round it, and behind that is haze
w = ((win > 4) * 255).astype(np.uint8); w = cv2.dilate(w, np.ones((3, 3), np.uint8)); inside = lambda n: cv2.erode(w, np.ones((n, n), np.uint8), borderValue=255)
edge = ((w > 0) & (inside(13) == 0)).astype(np.uint8); bare = im.copy(); bare[w > 0] = 0
im = np.where((w > 0)[..., None], cv2.inpaint(bare, edge, 4, cv2.INPAINT_TELEA), im)
y = np.arange(H); haze = np.stack([np.interp(y, [0, 380, 430, H], v) for v in ([150, 186, 160, 110], [148, 200, 172, 150], [104, 176, 176, 168])], 1)[:, None] * np.ones((1, W, 1))
m = cv2.GaussianBlur(inside(9), (0, 0), 1)[..., None] / 255.
cv2.imwrite(str(R / 'assets/a10c2/desk-1.jpg'), np.clip(im * (1 - m) + haze * m, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
