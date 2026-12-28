"""The radar's tube for the photo `engine`, as it looks with the sun behind you: dark glass, and what is printed on it red.

    python3 tools/instruments/mig21/engine-scope.py <folder of guide pictures>

In the photo the glass mirrors a blue sky, and the scale on it can hardly be read. The guide's pages 205 and 206 have the same tube from
the same seat with a black glass, p205-img2.jpg and p206-img2.jpg. They are laid over the photo, mark on mark, and what is inside the
edge of the glass is taken from there, without the yellow lines the radar had just drawn. The square in the middle is the one of
engine-clean, the radar OFF, with the blue taken out: the lit one is drawn by glass.js. Writes tools/photos/mig21/engine-scope.jpg, for the face `tube`."""
import sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
PIC = Path(sys.argv[1])
# in the photo, and in p206-img2: the four little triangles, the ring, the circle, two corners of LNCH and HR, one of INTERF
HERE = np.float32([[593.3, 486], [629.7, 499], [718.3, 495.3], [753.3, 480], [824.7, 392.3], [670.7, 405.7], [503.2, 344.4], [529.6, 498.1], [604, 553.3]])
THERE = np.float32([[377, 511], [425, 535], [546, 543], [597, 527], [706, 416], [492, 413], [276, 311], [288, 517], [383, 609]])
# inside the edge of the glass, in the photo; and the square on it
GLASS = np.int32([[676, 197], [735, 200], [787, 213], [828, 240], [860, 278], [882, 320], [890, 370], [887, 410], [872, 455], [840, 498], [797, 530], [745, 550], [680, 562], [610, 562], [552, 546], [500, 517], [462, 476], [446, 425], [443, 378], [453, 330], [482, 283], [522, 243], [570, 215], [620, 201]])
SQUARE = np.int32([[575, 290], [759, 289], [783, 317], [790, 518], [557, 520], [551, 319]])

photo = cv2.imread(str(ROOT / 'assets/mig21/engine-1.jpg'))
clean = cv2.imread(str(ROOT / 'tools/photos/mig21/engine-clean.jpg')).astype(np.float32)
size = (photo.shape[1], photo.shape[0])
marks = lambda im: cv2.GaussianBlur(sum(cv2.morphologyEx(im[:, :, 2].astype(np.float32), op, np.ones((n, n))) for op, n in ((cv2.MORPH_TOPHAT, 15), (cv2.MORPH_BLACKHAT, 9))), (0, 0), 1.2)
where = np.zeros(photo.shape[:2], np.uint8)
cv2.fillPoly(where, [np.int32([[500, 335], [560, 295], [780, 295], [850, 330], [850, 440], [790, 520], [600, 565], [500, 510]])], 255)


def laid(name, guess):
    """that picture in the photo's own pixels. `guess` takes a pixel of the photo to one of the picture"""
    im = cv2.imread(str(PIC / name))
    m = cv2.warpPerspective(where, guess, (im.shape[1], im.shape[0]), flags=cv2.INTER_NEAREST)
    _, warp = cv2.findTransformECC(marks(photo), marks(im), guess, cv2.MOTION_HOMOGRAPHY, (3, 200, 1e-6), m, 3)
    return cv2.warpPerspective(im, warp, size, flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP).astype(np.float32), warp


H = cv2.findHomography(HERE, THERE, cv2.RANSAC, 4)[0].astype(np.float32)
a, warp = laid('p206-img2.jpg', H)
b, _ = laid('p205-img2.jpg', np.float32([[.985, 0, -16.8], [0, .98, -24.5], [0, 0, 1]]) @ warp)      # nearly the same picture, a little smaller
tube = np.minimum(a, b)
yellow = ((np.maximum(a, b)[:, :, 1] > 52) & (np.maximum(a, b)[:, :, 0] < 60)).astype(np.uint8) * 255
tube = cv2.inpaint(np.clip(tube, 0, 255).astype(np.uint8), cv2.dilate(yellow, np.ones((9, 9))), 5, cv2.INPAINT_TELEA).astype(np.float32)

# the dark square: the same grey as the glass round it now
band = np.zeros(photo.shape[:2], np.uint8)
cv2.fillPoly(band, [np.int32([[560, 526], [780, 524], [778, 534], [600, 538]])], 255)
tone = np.array([np.median(tube[:, :, i][band > 0]) / max(1, np.median(clean[:, :, i][band > 0])) for i in range(3)])
sq = np.zeros(photo.shape[:2], np.uint8)
cv2.fillPoly(sq, [SQUARE], 255)
sq = cv2.GaussianBlur(sq, (0, 0), .8)[:, :, None] / 255.
tube = tube * (1 - sq) + clean * tone * sq

m = np.zeros(photo.shape[:2], np.uint8)
cv2.fillPoly(m, [GLASS], 255)
m = cv2.GaussianBlur(cv2.erode(m, np.ones((5, 5))), (0, 0), 2.2)[:, :, None] / 255.
# between the glass and its rim the wall of the tube mirrors the same sky
rim = np.zeros(photo.shape[:2], np.uint8)
cv2.ellipse(rim, (653, 360), (258, 222), 8, 0, 360, 255, -1)
rim = cv2.GaussianBlur(rim, (0, 0), 4)[:, :, None] / 255.
photo = photo.astype(np.float32)
plain = photo.copy()
plain[:, :, 0] = np.minimum(plain[:, :, 0], plain[:, :, 2] * 1.02 + 2)
plain[:, :, 1] = np.minimum(plain[:, :, 1], plain[:, :, 2] * 1.02 + 2)
photo = photo * (1 - rim) + plain * rim
cv2.imwrite(str(ROOT / 'tools/photos/mig21/engine-scope.jpg'), np.clip(photo * (1 - m) + tube * m, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
print('tone', tone.round(2))
