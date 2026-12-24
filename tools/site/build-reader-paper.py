#!/usr/bin/env python3
"""The open book's materials (site/book-pages.mjs), drawn from noise, no photographs:
python3 tools/site/build-reader-paper.py  ->  images/reader/{paper,endpaper,desk}.webp. Needs numpy and Pillow.
paper: a right-hand page, spine at the left, uneven edges on the other three (see-through beyond them)."""
import os
import numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'images', 'reader'); os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(1911)

def cloud(w, h, cells, octaves=5, fall=.55, stretch=1):
    out, amp, total = np.zeros((h, w)), 1, 0
    for o in range(octaves):
        cw = max(2, int(cells * 2 ** o)); ch = max(2, int(cells * 2 ** o * h / w * stretch))
        tile = Image.fromarray(R.random((ch + 1, cw + 1)).astype('float32')).resize((w, h), Image.BICUBIC)
        out += np.asarray(tile) * amp; total += amp; amp *= fall
    out /= total; return (out - out.min()) / (out.max() - out.min())
mix = lambda a, b, t: a + (np.array(b, float) - a) * np.clip(t, 0, 1)[..., None]

def paper(w=900, h=1240):
    y, x = np.mgrid[0:h, 0:w].astype(float); page = np.ones((h, w, 3)) * (231, 215, 178)
    page = mix(page, (214, 190, 142), cloud(w, h, 3) ** 1.6 * .75); page = mix(page, (242, 230, 200), cloud(w, h, 5) ** 3 * .8)
    # pulp: grain, long fibres and the faint laid lines of the mould
    page += ((cloud(w, h, 220, 2) - .5) * 13 + R.normal(0, 2.2, (h, w)))[..., None]; page += (np.sin(y / 3.1 * np.pi) * .8)[..., None]
    fibre = Image.new('L', (w, h)); ink = __import__('PIL.ImageDraw', fromlist=['x']).Draw(fibre)
    for _ in range(620):
        a, b, t, n = R.uniform(0, w), R.uniform(0, h), R.uniform(0, 6.28), R.uniform(8, 34); bend = R.uniform(-.09, .09); line = [(a, b)]
        for _ in range(8): t += bend; a += np.cos(t) * n / 8; b += np.sin(t) * n / 8; line.append((a, b))
        ink.line(line, fill=int(R.uniform(30, 110)))
    page = mix(page, (150, 118, 76), np.asarray(fibre.filter(ImageFilter.GaussianBlur(.6))) / 255 * .55)
    # uneven edges
    def edge(n, deep): v = cloud(n, 2, 9, 6, .62)[0]; nick = cloud(n, 2, 26, 3)[0]; return v * deep + np.clip(nick - .8, 0, 1) * deep * 3.2
    right, top, foot = w - 1 - x - edge(h, 9)[:, None], y - edge(w, 5)[None, :], h - 1 - y - edge(w, 6)[None, :]
    near = np.minimum(np.minimum(right, top), foot); alpha = np.clip(near / 1.6, 0, 1)
    wander = .55 + cloud(w, h, 6) * .9; brown = np.exp(-near / (34 * wander)); page = mix(page, (150, 104, 52), brown * .62); page = mix(page, (92, 58, 26), np.exp(-near / (7 * wander)) * .55)
    # foxing, a tide mark in the lower corner, thumbed corner
    for _ in range(64):
        a, b, r = R.uniform(20, w), R.uniform(0, h), R.uniform(1.5, 9) * (1.8 if R.random() < .12 else 1); d = np.hypot(x - a, y - b); page = mix(page, (158, 102, 48), np.exp(-(d / r) ** 2) * R.uniform(.12, .42))
    d = np.hypot(x - w * .98, (y - h * 1.02) * 1.1) + (cloud(w, h, 7) - .5) * 90; page = mix(page, (170, 124, 68), np.where(d < 235, .07 + np.exp(-(235 - d) / 9) * .13, 0))
    page = mix(page, (120, 82, 42), np.exp(-np.hypot(x - w, y - h * .8) / 90) * .22)
    return Image.fromarray(np.dstack([np.clip(page, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')

def endpaper(w=900, h=1240):
    # combed marbling: bands of colour pulled by a comb, then disturbed
    y, x = np.mgrid[0:h, 0:w].astype(float); a, b = cloud(w, h, 4, 4), cloud(w, h, 4, 4)
    comb = np.abs(((x + (a - .5) * 46) / 46) % 1 - .5) * 2; u = (y + (b - .5) * 150 + comb ** 1.6 * 64 * np.where(((x + (a - .5) * 46) // 46) % 2 > 0, 1, -1)) / 17
    inks = np.array([(94, 22, 20), (196, 158, 88), (34, 42, 58), (120, 34, 26), (222, 200, 150), (46, 62, 48), (150, 60, 36)], float); i = np.floor(u).astype(int) % 7; f = np.clip((u % 1 - .82) / .18, 0, 1)
    page = inks[i] * (1 - f[..., None]) + inks[(i + 1) % 7] * f[..., None]; vein = np.exp(-((u % 1 - .06) / .07) ** 2); page = mix(page, (30, 20, 18), vein * .5)
    page = page * .74 + (cloud(w, h, 200, 2)[..., None] - .5) * 20; page = mix(page, (52, 32, 20), cloud(w, h, 3) * .4); near = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); page = mix(page, (30, 18, 10), np.exp(-near / 40) * .6)
    return Image.fromarray(np.clip(page, 0, 255).astype('uint8'))

def desk(w=1600, h=1000):
    y, x = np.mgrid[0:h, 0:w].astype(float); out = np.zeros((h, w, 3)); tall = 250
    for n in range(4):
        rows = slice(n * tall, (n + 1) * tall); warp = cloud(w, tall, 2.5, 3, .5, 3) * 60; yy = y[rows] - n * tall
        ring = np.sin((yy + warp) / R.uniform(5, 8) + cloud(w, tall, 2, 3) * 9) * .5 + .5; pore = np.asarray(Image.fromarray(R.random((tall, 70)).astype('float32')).resize((w, tall), Image.BICUBIC))
        wood = np.ones((tall, w, 3)) * (np.array((54, 34, 20)) * R.uniform(.85, 1.15)); wood = mix(wood, (27, 16, 9), ring * .6); wood = mix(wood, (16, 9, 5), (pore > .74) * .4); seam = np.exp(-np.minimum(yy, tall - yy) / 1.8); out[rows] = mix(wood, (5, 3, 2), seam * .95)
    out += R.normal(0, 1.3, (h, w))[..., None]; glow = np.exp(-(((x - w / 2) / (w * .5)) ** 2 + ((y - h * .42) / (h * .55)) ** 2)); return Image.fromarray(np.clip(out * (.35 + glow[..., None] * .95), 0, 255).astype('uint8'))

for name, image, q in (('paper', paper(), 72), ('endpaper', endpaper(), 66), ('desk', desk(), 62)): image.save(os.path.join(OUT, name + '.webp'), quality=q, method=6); print(name, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB')
