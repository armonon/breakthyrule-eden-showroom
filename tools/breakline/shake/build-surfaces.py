#!/usr/bin/env python3
"""SHAKE IT UP's surfaces: scans already in the repository (credits: assets/breakline/CREDITS.txt), packed into two tall
strips a texture array is filled from (breakline/shake-skin.js LAYERS, same order): `d` colour with the scan's own
occlusion worked in, `n` the normal's x and y in red and green and the roughness in blue. Run again after a change here:
  python3 tools/breakline/shake/build-surfaces.py
"""
import os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '../../..')
A, OUT = os.path.join(ROOT, 'assets/'), os.path.join(ROOT, 'assets/breakline/shake/')
S, C, R = 'beyond-eden/scan/', 'cowninja/tex/', 'look-pilot/rooms/'
# name, colour, normal, (roughness file, channel) or a number, (occlusion file, channel) or None, options
LAYERS = [
    ('plaster', 'breakline/form/tex/plaster-worn.webp', None, .86, None, {'bump': 2.2}),
    ('peeling', S + 'plaster-d.webp', S + 'plaster-n.webp', (S + 'plaster-m.webp', 0), None, {}),
    ('brick', S + 'brick-d.webp', S + 'brick-n.webp', (S + 'brick-m.webp', 0), None, {}),
    ('planks', S + 'planks-d.webp', S + 'planks-n.webp', (S + 'planks-m.webp', 0), None, {}),
    ('boards', 'castle/planks.webp', 'castle/planks-nor.webp', .7, None, {}),
    ('cracked', S + 'concrete-d.webp', S + 'concrete-n.webp', (S + 'concrete-m.webp', 0), None, {}),
    ('concrete', R + 'plaster_col.jpg', R + 'plaster_nor.jpg', .84, None, {}),
    ('metal', C + 'rusty_metal_02-diff.webp', C + 'rusty_metal_02-nor.webp', (C + 'rusty_metal_02-arm.webp', 1), (C + 'rusty_metal_02-arm.webp', 0), {}),
    ('whitetile', C + 'long_white_tiles-diff.webp', C + 'long_white_tiles-nor.webp', (C + 'long_white_tiles-arm.webp', 1), (C + 'long_white_tiles-arm.webp', 0), {}),
    ('floortile', R + 'tiles_col.jpg', None, .42, None, {'bump': 3.2}),
    ('marble', R + 'marble_col.jpg', R + 'marble_nor.jpg', (R + 'marble_rough.jpg', 0), None, {}),
    ('travertine', R + 'travertine_col.jpg', R + 'travertine_nor.jpg', (R + 'travertine_rough.jpg', 0), None, {}),
    ('cobble', 'castle/cobble.webp', 'castle/cobble-nor.webp', .72, None, {}),
]
N = 1024
load = lambda p, mode='RGB': np.asarray(Image.open(A + p).convert(mode).resize((N, N), Image.LANCZOS)).astype(np.float32) / 255
def bump(lum, k):   # a normal from the colour's own light and dark, joined at the edges
    g = lambda a, ax: (np.roll(a, -1, ax) - np.roll(a, 1, ax)) * .5
    dx, dy = -g(lum, 1) * k * 4, g(lum, 0) * k * 4; l = np.sqrt(dx * dx + dy * dy + 1); return dx / l * .5 + .5, dy / l * .5 + .5
D, M = [], []
for name, col, nor, rough, ao, o in LAYERS:
    c = load(col)
    if ao: c = c * (.35 + .65 * load(ao[0])[..., ao[1]:ao[1] + 1])
    if nor: n = load(nor); nx, ny = n[..., 0], n[..., 1]
    else: nx, ny = bump(c.mean(2), o['bump'])
    r = np.full((N, N), rough, np.float32) if isinstance(rough, float) else load(rough[0])[..., rough[1]]
    D.append(c); M.append(np.stack([nx, ny, r], 2)); print(name, 'mean', c.mean((0, 1)).round(2), 'rough', round(float(r.mean()), 2))
os.makedirs(OUT, exist_ok=True)
for size, q in ((1024, 82), (512, 80)):
    for key, L, qq in (('d', D, q), ('n', M, q + 6)):
        strip = Image.new('RGB', (size, size * len(L)))
        for i, a in enumerate(L): strip.paste(Image.fromarray((a.clip(0, 1) * 255 + .5).astype(np.uint8)).resize((size, size), Image.LANCZOS), (0, i * size))
        f = f'{OUT}surfaces-{size}-{key}.webp'; strip.save(f, quality=qq, method=5); print(f.split('/')[-1], os.path.getsize(f) // 1024, 'KB')
