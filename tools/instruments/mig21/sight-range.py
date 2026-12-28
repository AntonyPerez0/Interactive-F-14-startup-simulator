#!/usr/bin/env python3
"""The sight of the MiG-21 without its red range needle, and with nothing printed on its two wheels: tools/photos/mig21/sight-range.jpg.

    python3 tools/instruments/mig21/sight-range.py p205-img1.jpg

The picture is from page 205 of Chuck's MiG-21bis guide: there the needle stands at the far end, so what is printed under it here can be
read off: where that picture is darker than what is round it, ours is made darker by as much."""
import pathlib, sys
import cv2, numpy as np
R = pathlib.Path(__file__).resolve().parents[3]
im = cv2.imread(str(R / 'assets/mig21/sight-1.jpg')); H, W = im.shape[:2]; other = cv2.imread(sys.argv[1])
grey = lambda i: cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY))
s = cv2.SIFT_create(8000, contrastThreshold=.01); m = np.zeros((H, W), np.uint8); m[445:600, 860:1190] = 255
k1, d1 = s.detectAndCompute(grey(im), m); k2, d2 = s.detectAndCompute(grey(other), None)
M = [a for a, b in cv2.BFMatcher().knnMatch(d1, d2, k=2) if a.distance < .75 * b.distance]
T, ok = cv2.findHomography(np.float32([k2[a.trainIdx].pt for a in M]), np.float32([k1[a.queryIdx].pt for a in M]), cv2.RANSAC, 1.5)
print(len(M), 'pairs,', int(ok.sum()), 'fit'); there = cv2.warpPerspective(other, T, (W, H), flags=cv2.INTER_LANCZOS4)
line = np.zeros((H, W), np.uint8); cv2.line(line, (int(906.6 * 16), int(467.5 * 16)), (int(926.6 * 16), int(515 * 16)), 255, 10, cv2.LINE_AA, 4)
line = (line > 40).astype(np.uint8) * 255
out = cv2.inpaint(im, line, 3, cv2.INPAINT_TELEA)
g = cv2.cvtColor(there, cv2.COLOR_BGR2GRAY).astype(np.float32); round_ = cv2.GaussianBlur(cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((9, 9))), (0, 0), 2)
ink = np.clip(g / np.maximum(round_, 1), 0, 1); ink = np.where(ink > .86, 1, ink)
lum = out.astype(np.float32).mean(2, keepdims=True) + 1; keep = (1 - line.astype(np.float32) / 255)[..., None]; near = cv2.GaussianBlur(im * keep, (0, 0), 5) / np.maximum(cv2.GaussianBlur(keep, (0, 0), 5)[..., None], .01)      # and in the colour of what is beside it
out = np.where(line[..., None] > 0, np.clip(lum * near / (near.mean(2, keepdims=True) + 1), 0, 255), out)
soft = cv2.GaussianBlur(line.astype(np.float32) / 255, (0, 0), .8)[..., None]
out = out * (1 - soft) + out * np.clip(ink, .22, 1)[..., None] * soft
out = out.astype(np.uint8)
for poly in ([[776, 626], [819, 626], [816, 645], [814, 675], [814, 754], [778, 754], [774, 700], [774, 660]], [[1224, 626], [1262, 626], [1262, 752], [1226, 752], [1224.5, 690]]):
    a = np.zeros((H, W), np.uint8); cv2.fillPoly(a, [np.round(np.array(poly)).astype(np.int32)], 255); b = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY); lit = ((b.astype(int) - cv2.medianBlur(b, 31)) > 9) & (a > 0)
    out = cv2.inpaint(out, cv2.dilate(lit.astype(np.uint8) * 255, np.ones((4, 4))), 4, cv2.INPAINT_TELEA)
cv2.imwrite(str(R / 'tools/photos/mig21/sight-range.jpg'), out, [cv2.IMWRITE_JPEG_QUALITY, 93])
