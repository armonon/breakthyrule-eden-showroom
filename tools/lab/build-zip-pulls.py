#!/usr/bin/env python3
"""Outlines of the zip pulls a made garment can carry, for the 3D drape and the studio (site/data/zip-pulls.json).

The centaur is the brand logo's, traced from assets/centaur-icon-180.png (the site icon): the figure is metal,
holes bigger than a few millimetres at pendant size stay open. Outlines are in a 1 x 1 box (y up), the eye for the
zip's slider at the top. Run again if the artwork changes: python3 tools/lab/build-zip-pulls.py (needs opencv, Pillow).
"""
import json, math, os, sys
import cv2, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def trace(path, size=420, eps=0.0035, min_hole=0.004):
  im = Image.open(path).convert('RGB'); a = np.array(im).astype(np.float32)
  # The logo is white and red on black: everything that is not the black tile is metal. Upscaled smoothly first.
  a = cv2.resize(a, (a.shape[1] * 6, a.shape[0] * 6), interpolation=cv2.INTER_CUBIC); a = cv2.GaussianBlur(a, (0, 0), 2.2)
  ink = (a.max(axis=2) > 70).astype(np.uint8) * 255
  ys, xs = np.nonzero(ink); ink = ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
  h, w = ink.shape; k = size / max(h, w); ink = cv2.resize(ink, (max(1, int(w * k)), max(1, int(h * k))), interpolation=cv2.INTER_AREA)
  ink = (ink > 100).astype(np.uint8) * 255
  # One solid casting: close small gaps, join it to itself, drop specks.
  ink = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
  n, lab, st, _ = cv2.connectedComponentsWithStats(ink, 8); keep = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])) if n > 1 else 0
  # Everything big enough joins the main piece through a bridge to its nearest point, so the pendant is one part.
  main = (lab == keep).astype(np.uint8) * 255
  for i in range(1, n):
    if i == keep or st[i, cv2.CC_STAT_AREA] < 160: continue
    part = (lab == i).astype(np.uint8) * 255; d = cv2.distanceTransform(255 - main, cv2.DIST_L2, 3); py, px = np.nonzero(part); j = int(np.argmin(d[py, px]))
    my, mx = np.nonzero(main); m = int(np.argmin((my - py[j]) ** 2 + (mx - px[j]) ** 2)); main |= part; cv2.line(main, (int(px[j]), int(py[j])), (int(mx[m]), int(my[m])), 255, 7)
  H, W = main.shape; s = 1 / max(H, W)
  cs, hier = cv2.findContours(main, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
  outer, holes = None, []
  for i, c in enumerate(cs):
    c = cv2.approxPolyDP(c, eps * max(H, W), True)[:, 0, :]
    pts = [[round((x - W / 2) * s, 4), round((H / 2 - y) * s, 4)] for x, y in c]
    if hier[0][i][3] < 0:
      if outer is None or cv2.contourArea(cs[i]) > cv2.contourArea(cs[outer[0]]): outer = (i, pts)
    elif cv2.contourArea(cs[i]) * s * s > min_hole: holes.append((hier[0][i][3], pts))
  return { 'outline': outer[1], 'holes': [p for parent, p in holes if parent == outer[0]], 'aspect': round(W / H, 4) }

def ring(n=48, r=.5, t=.16):
  o = [[round(r * math.cos(2 * math.pi * i / n), 4), round(r * math.sin(2 * math.pi * i / n), 4)] for i in range(n)]
  return { 'outline': o, 'holes': [[[p[0] * (r - t) / r, p[1] * (r - t) / r] for p in o][::-1]], 'aspect': 1 }

def tab():
  return { 'outline': [[-.18, .5], [.18, .5], [.24, -.42], [.16, -.5], [-.16, -.5], [-.24, -.42]], 'holes': [[[-.08, .4], [-.08, .2], [.08, .2], [.08, .4]]], 'aspect': .48 }

out = { 'centaur': trace(os.path.join(ROOT, 'assets/centaur-icon-180.png')), 'ring': ring(), 'tab': tab() }
dest = os.path.join(ROOT, 'site/data/zip-pulls.json')
json.dump(out, open(dest, 'w'), separators=(',', ':'))
print(dest, os.path.getsize(dest), 'bytes;', {k: (len(v['outline']), len(v['holes'])) for k, v in out.items()})
