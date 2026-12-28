"""The left wall of the MiG-21 with the red cover of the chaff and flare button up: tools/photos/mig21/lcon-cover.jpg, for the face `cover`.

    python3 tools/instruments/mig21/lcon-cover.py p262-img1.jpg

The picture is from page 262 of Chuck's MiG-21bis guide, where the cover stands open. The top of the little box with its button is laid on ours by its
four corners; the cover is stood on the edge it hinges on, as far up and out as it is there, counted in the box's own edges."""
import pathlib, sys
import cv2, numpy as np
R = pathlib.Path(__file__).resolve().parents[3]
im = cv2.imread(str(R / 'assets/mig21/lcon-1.jpg')); H, W = im.shape[:2]; other = cv2.imread(sys.argv[1])
soft = lambda polys, s=.9: cv2.GaussianBlur(cv2.fillPoly(np.zeros((H, W), np.uint8), [np.round(np.float32(p) * 16).astype(np.int32) for p in polys], 255, cv2.LINE_AA, 4), (0, 0), s)[..., None] / 255.
# what the shut cover hid, and its shadow on the box
hid = cv2.fillPoly(np.zeros((H, W), np.uint8), [np.int32([[1545, 846], [1562, 831], [1590, 836], [1616, 856], [1646, 902], [1641, 908], [1606, 914], [1566, 900], [1534, 878], [1532, 862]])], 255)
out = cv2.inpaint(im, hid, 5, cv2.INPAINT_TELEA).astype(np.float32)
# the end of the quadrant goes on to its edge, the white line over it too
side = soft([[[1538, 841], [1560, 840.5], [1585, 837.5], [1592, 848], [1594, 862], [1540, 866]]], 1.2); out = out * (1 - side) + np.median(im[846:858, 1524:1536].reshape(-1, 3), 0) * .8 * side
rule = soft([[[1540, 838.3], [1562, 838.6], [1584.6, 835.4], [1585.2, 837], [1562, 840.4], [1540, 840]]], .6); out = out * (1 - rule * .85) + np.float32([196, 190, 178]) * rule * .85
# front, right, left and back corner of the box's top
top_there, top_here = np.float32([[598, 571], [661, 527], [552, 543], [611, 494]]), np.float32([[1546, 918], [1641, 903], [1519, 870], [1606, 857]])
T = cv2.getPerspectiveTransform(top_there, top_here); top = cv2.warpPerspective(other, T, (W, H), flags=cv2.INTER_CUBIC).astype(np.float32)
at = lambda P, M: cv2.perspectiveTransform(np.float32(P)[None], M)[0]
a = soft([at([[598, 570], [660, 527], [612, 495], [600, 497], [553, 543]], T)])
near = a[..., 0] > .5; tone = np.median(im[892:912, 1530:1546].reshape(-1, 3), 0) / np.maximum(1, np.median(top[892:912, 1530:1546].reshape(-1, 3), 0)); print('tone', tone.round(2))
out = out * (1 - a) + top * np.clip(tone, .8, 1.1) * a
A = np.vstack([cv2.getAffineTransform(np.float32([[612, 490], [663, 527], [690, 457]]), np.float32([[1606, 856], [1641, 902], [1687, 847]])), [0, 0, 1]])
red = cv2.warpPerspective(other, A, (W, H), flags=cv2.INTER_CUBIC).astype(np.float32)
b = soft([at([[614, 487], [614, 470], [617, 453], [626, 436], [640, 424], [652, 425], [664, 432], [682, 444], [692, 456], [695, 470], [700, 474], [699, 480], [688, 508], [678, 519], [668, 524], [661, 524], [640, 510], [625, 499]], A)])
out = out * (1 - b) + red * b
cv2.imwrite(str(R / 'tools/photos/mig21/lcon-cover.jpg'), np.clip(out, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
