"""The cloth's own surface, two small tiles: python cloth.py -> models/gallery/weave.webp, crease.webp
weave: 32 mm of knitted jersey (red, green: relief; blue: how the yarn's tone wavers). crease: 400 mm of soft handling creases."""
from pathlib import Path
import numpy as np, cv2
OUT = Path(__file__).resolve().parents[3] / 'models/gallery'; rng = np.random.default_rng(7); N = 512
def wave(sigma, n=N):  # noise that repeats at the edges
    f = np.fft.fftfreq(n) * n; r2 = f[:, None] ** 2 + f[None] ** 2; g = np.exp(-r2 / (2 * sigma ** 2)); v = np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * g).real; return v / v.std()
def write(file, h, k, blue=None):
    p = np.pad(h, 2, mode='wrap').astype(np.float32); gx = cv2.Sobel(p, cv2.CV_32F, 1, 0, ksize=3)[2:-2, 2:-2] / 8 * k; gy = cv2.Sobel(p, cv2.CV_32F, 0, 1, ksize=3)[2:-2, 2:-2] / 8 * k
    l = np.sqrt(gx ** 2 + gy ** 2 + 1); im = np.stack([blue if blue is not None else .5 / l + .5, gy / l * .5 + .5, -gx / l * .5 + .5], 2); cv2.imwrite(str(OUT / file), (np.clip(im, 0, 1) * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
y, x = np.mgrid[0:N, 0:N] / N; W, C = 28, 36  # stitches across and down
wob = wave(6) * .0011; u = ((x + wob) * W) % 1; v = ((y + wave(6) * .0009) * C); s = abs(u - .5) * 2  # each stitch a V of two legs
leg = np.cos((v + s * .75) * 2 * np.pi) * .5 + .5; across = np.sin(np.clip(s, 0, 1) * np.pi) ** .6; h = across * (.55 + .45 * leg)
fuzz = wave(90) * .10 + wave(40) * .07; write('weave.webp', h + fuzz, 2.6, np.clip(.62 + .16 * (h - .5) + .05 * wave(5) + .05 * wave(60), 0, 1))
def ridge(s): a = wave(s); return np.exp(-(a / .16) ** 2)  # fine lines where the noise crosses nothing
k = np.clip(wave(2.5) * .5 + .5, 0, 1); c = ridge(4) * k * 1.0 + ridge(7) * (1 - k) * .6 + wave(8) * .28 + wave(16) * .1; c = cv2.GaussianBlur(np.pad(c, 8, mode='wrap'), (0, 0), 2.2)[8:-8, 8:-8]; write('crease.webp', c, 3.2)
print([(f, (OUT / f).stat().st_size // 1024) for f in ('weave.webp', 'crease.webp')])
