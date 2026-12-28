#!/usr/bin/env python3
"""The desert outside the A-10, from two DCS pictures of Chuck's guide.

    python3 -I tools/instruments/a10c2/desert.py <page 48's picture> <page 14's picture>

assets/a10c2/desert-1.webp   the horizon with its hills, for src/aircraft/kit/outside.js: what page 48 shows to the right of the compass. It is
                             stood upright, the canopy's green is taken off it (page 14 has the same ground past the bow, with no glass before it), and
                             what the bow hides at the upper right is filled with what stands beside it."""
import pathlib, sys
import cv2, numpy as np

HILLS, FREE = sys.argv[1:3]
OUT = pathlib.Path(__file__).resolve().parent.parent.parent.parent / 'assets/a10c2'

# ---- the horizon ---- 30.4 pixels to a degree there, 28 in outside.js; it leans three degrees and passes 1570, 122
a = cv2.imread(HILLS); H, W = a.shape[:2]
edge = lambda y: np.interp(y, [0, 95, 195, 300, 345, 380], [1738, 1794, 1846, 1893, 1914, 1980])      # the bow
b = a.copy()
for y in range(0, 380):
    e = int(edge(y)); n = W - e
    if n > 0: b[y, e:] = b[y, e - n:e][::-1]
k = 28 / 30.4; w, up, down = 560, 470, 448; t = np.radians(3.05)
M = np.array([[np.cos(t) / k, np.sin(t) / k, 0], [-np.sin(t) / k, np.cos(t) / k, 0]], np.float32)       # from the new picture back to the photo
M[:, 2] = np.array([1262., 138.]) - M[:, :2] @ np.array([4., up])
new = cv2.warpAffine(b, M, (w, up + down), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
free = cv2.imread(FREE).astype(np.float32)[560:760, 0:230].reshape(-1, 3).mean(0); mine = new[up + 60:up + 330].reshape(-1, 3).mean(0)
tint = (free / free.mean()) / (mine / mine.mean()); new = np.clip(new * (.25 + .75 * tint) * 1.06, 0, 255)
# over the hills only a few degrees of sky are in the photo: it goes on, deeper and deeper, as in the other skies
y = np.arange(up + down, dtype=np.float32); row = new[up - 75:up - 60].mean((0, 1))
sky = np.stack([np.interp(y, [0, up * .45, up - 70], v) for v in ([132, 190, row[0] + 8], [84, 146, row[1]], [38, 96, row[2] + 4])], 1)[:, None] * np.ones((1, w, 1), np.float32)
soft = np.interp(y, [up - 95, up - 45], [0, 1])[:, None, None]
new = new * soft + sky * (1 - soft)
# outside.js lays it side by side with itself, every other one the other way round: at its ends the hills run out, or each seam would be a butterfly
calm = cv2.GaussianBlur(new, (0, 0), sigmaX=45, sigmaY=5, borderType=cv2.BORDER_REFLECT); x = np.arange(w, dtype=np.float32); ends = np.clip(np.minimum(x, w - 1 - x) / 75, 0, 1); ends = (ends * ends * (3 - 2 * ends))[None, :, None]
grain = cv2.GaussianBlur(np.random.default_rng(5).normal(0, 1, (up + down, w)).astype(np.float32), (0, 0), sigmaX=3, sigmaY=.8)[..., None] * 9 * (y > up + 20)[:, None, None]
new = new * ends + (calm + grain) * (1 - ends)
cv2.imwrite(str(OUT / 'desert-1.webp'), np.clip(new, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
