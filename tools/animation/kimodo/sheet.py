"""Contact sheet of takes as stick figures, to choose by eye: python sheet.py <models> <takes folder> <out.png> [id ...]"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

models, takes, out, ids = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4:]
parents = json.loads((models / 'm/kimodo_meta.json').read_text())['skeleton30']['parents']
files = [f for f in sorted(takes.glob('*.npz')) if not ids or any(f.stem.startswith(i) for i in ids)]; N, W, H = 12, 104, 122
im = Image.new('RGB', (N * W + 120, H * len(files)), 'white'); d = ImageDraw.Draw(im)
for r, f in enumerate(files):
    z = np.load(f); p = z['pos']; n = len(p); d.text((4, r * H + 6), f.stem, fill='black'); d.line([(0, r * H), (im.width, r * H)], fill='#ccc')
    for c in range(N):
        i = round(c * (n - 1) / (N - 1)); q = p[i] - [p[i, 0, 0], 0, p[i, 0, 2]]
        x = lambda v: 120 + c * W + W / 2 + (v[2] * .85 + v[0] * .5) * 52; y = lambda v: (r + 1) * H - 12 - (v[1] - v[0] * .12) * 56   # three-quarter view
        for j, k in enumerate(parents):
            if k >= 0: d.line([(x(q[k]), y(q[k])), (x(q[j]), y(q[j]))], fill='#c33' if 10 <= j <= 15 or 22 <= j <= 25 else '#236' if j >= 16 else '#222', width=3)
        d.text((122 + c * W, r * H + H - 12), f'{i / 30:.1f}s {p[i, 0, 2]:.1f}m', fill='#888')
im.save(out)
