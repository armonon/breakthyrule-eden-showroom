"""The turning films and pictures of the necklaces with the pendant larger on its chain (owner's choice, December 2026).
The chain comes from <slug>-full-packed.mp4 and the pendant from the closer <slug>-detail-packed.mp4 (same turn, four times as near), so it stays
sharp. The 3D models grow by the same amount as they load: PENDANT_SCALE in asset-loader.js; keep the two in step.
  node tools/site/pendants/outline.cjs http://127.0.0.1:8970 outline.json
  python3 tools/site/pendants/build-big-pendants.py outline.json [slug...]      (ffmpeg, numpy, Pillow; about half a minute a necklace)
Writes <slug>-big-packed.mp4 and <slug>-big-poster.webp beside the originals."""
import json, subprocess, sys
import numpy as np
from PIL import Image
GROW, CHAIN, W, H = 1.85, .86, 640, 900 # CHAIN: the necklace drawn a little smaller, to make room
outline = json.load(open(sys.argv[1])); slugs = [a for a in sys.argv[2:] if not a.startswith('--')] or list(outline); one = '--still' in sys.argv

def frames(path, w):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    while len(b := p.stdout.read(w * 2 * H * 3)) == w * 2 * H * 3:
        a = np.frombuffer(b, np.uint8).reshape(H, w * 2, 3).astype(np.float32)
        yield a[:, :w], np.clip((a[:, w:, 0] - 2) / 253, 0, 1)
    p.stdout.close()

def warp(rgb, alpha, scale, at, to): # scaled about `at` (x, y in the source), landing on `to`; premultiplied, so edges stay clean
    box = (at[0] - to[0] / scale, at[1] - to[1] / scale, at[0] + (W - to[0]) / scale, at[1] + (H - to[1]) / scale)
    size = (W, H); pre = [rgb[..., i] * alpha for i in range(3)] + [alpha * 255]; out = []
    x0, y0, x1, y1 = [int(np.floor(v)) for v in box[:2]] + [int(np.ceil(v)) for v in box[2:]]
    l, t = max(0, -x0), max(0, -y0); r, b = max(0, x1 - alpha.shape[1]), max(0, y1 - alpha.shape[0])
    for c in pre:
        c = np.pad(c, ((t, b), (l, r))); out.append(np.asarray(Image.fromarray(c).resize(size, Image.LANCZOS, box=(box[0] + l, box[1] + t, box[2] + l, box[3] + t))))
    a = np.clip(out[3] / 255, 0, 1); return np.stack(out[:3], -1), a

def build(slug):
    o = outline[slug]; P, C = o['pendant'], o['chain']; base = f'pendant-collection/media/{slug}/{slug}'
    pivot = C[1] + .002; cal = None; enc = None # the pendant grows about where the chain rests in its loop
    for f, ((fr, fa), (dr, da)) in enumerate(zip(frames(base + '-full-packed.mp4', 640), frames(base + '-detail-packed.mp4', 1220))):
        rows = np.array(o['rows'][f]); n = len(rows)
        if cal is None:
            ys, xs = np.where(fa > .5); up = ys < 400; s = (xs[up].max() - xs[up].min() + 1) / (C[3] - C[0]); cx = (xs[up].max() + xs[up].min() + 1) / 2 - s * (C[3] + C[0]) / 2; top = ys.min() + s * C[4]
            ys, xs = np.where(da > .5); bot = ys.max() + 1; tall = P[4] - P[1]; guess = 715 / tall; best = None # every close view shows the pendant about 715 pixels tall
            for part in (.3, .5): # the exact scale from the width of its lower part; an arm held out at the edge of the band can spoil one of the two
                low = rows[int(n * part):]; low = low[low[:, 0] < 9]; k = guess
                for _ in range(4): band = ys > bot - k * tall * (1 - part); k = (xs[band].max() - xs[band].min() + 1) / (low[:, 1].max() - low[:, 0].min())
                if best is None or abs(k - guess) < abs(best[0] - guess): best = (k, low, band)
            ds, ext, cut = best
            dx = (xs[cut].max() + xs[cut].min() + 1) / 2 - ds * (ext[:, 1].max() + ext[:, 0].min()) / 2; dtop = bot + ds * P[1]; cal = (s, cx, top, ds, dx, dtop)
            wide = max(max(abs(r[0]), abs(r[1])) for fr_ in o['rows'] for r in fr_ if r[0] < 9); grow = min(GROW, (W / 2 - 14) / (wide * s * CHAIN)); print(slug, [round(v, 1) for v in cal], round(grow, 2), flush=True)
        s, cx, top, ds, dx, dtop = cal
        def region(h, w, k, x0, y0, pad): # where the pendant is in a picture k pixels a metre
            y = np.clip(((P[4] - (y0 - np.arange(h) - .5) / k) / (P[4] - P[1]) * n), -1, n); i = np.clip(y.astype(int), 0, n - 1); lo = rows[:, 0].copy(); hi = rows[:, 1].copy()
            for q in range(1, n):
                if lo[q] > 8: lo[q], hi[q] = lo[q - 1], hi[q - 1]
            reach = max(1, int(np.ceil(pad / k / (P[4] - P[1]) * n))); L = np.min([np.roll(lo, d) if d else lo for d in range(-reach, reach + 1)], 0); R_ = np.max([np.roll(hi, d) for d in range(-reach, reach + 1)], 0); L[-reach:] = lo[-reach:].min(); R_[-reach:] = hi[-reach:].max(); L[:reach] = lo[:reach].min(); R_[:reach] = hi[:reach].max()
            X = np.arange(w) + .5; m = (X > x0 + k * L[i][:, None] - pad) & (X < x0 + k * R_[i][:, None] + pad); rr = np.arange(h) + .5; m[(rr < y0 - k * P[4] - pad)] = False; low_ = rr > y0 - k * (C[1] - .0015); m[low_] = True; return m
        fa = np.where(region(H, 640, s, cx, top, 2), 0, fa); da = np.where(region(H, 1220, ds, dx, dtop, 5), da, 0)
        lowest = (pivot - P[1]) * s * CHAIN * grow; high = (C[4] - pivot) * s * CHAIN; at = (W / 2, high + (H - high - lowest) / 2)
        c, ca = warp(fr, fa, CHAIN, (cx, top - s * pivot), at); d, daa = warp(dr, da, s * CHAIN * grow / ds, (dx, dtop - ds * pivot), at)
        rgb = d + c * (1 - daa[..., None]); a = daa + ca * (1 - daa); rgb = np.where(a[..., None] > .004, rgb / np.maximum(a, .004)[..., None], 0)
        rgb = np.clip(rgb, 0, 255).astype(np.uint8); A = np.round(a * 255).astype(np.uint8)
        if f == 0: Image.fromarray(np.dstack([rgb, A])).save(base + '-big-poster.webp', quality=88, method=6)
        if one:
            if f in (0, 30, 60, 100): Image.fromarray(np.dstack([rgb, A])).save(f'{sys.argv[1]}.{slug}.{f}.png')
            if f == 100: return
            continue
        enc = enc or subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1280x900', '-r', '24', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', base + '-big-packed.mp4'], stdin=subprocess.PIPE)
        enc.stdin.write(np.concatenate([rgb, np.repeat(A[..., None], 3, 2)], 1).tobytes())
    if enc: enc.stdin.close(); enc.wait()
for slug in slugs: build(slug)
