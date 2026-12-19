"""The bitmap apple: assets/favicon-smooth-512.png redrawn as dithered pixels in a few levels a channel, hard-edged.
Writes assets/favicon-32.png (every page's icon), favicon-512.png, apple-touch-icon.png (180) and /favicon.ico.
Run: python3 tools/site/build-favicon.py"""
from PIL import Image
B = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
src = Image.open('assets/favicon-smooth-512.png').convert('RGBA')

def bitmap(n, levels=3):
    im = src.resize((n, n), Image.LANCZOS)
    px = im.load()
    for y in range(n):
        for x in range(n):
            r, g, b, a = px[x, y]
            t = (B[y % 4][x % 4] + .5) / 16 - .5
            q = lambda v: max(0, min(255, round((v / 255 * levels + t)) * 255 // levels))
            px[x, y] = (q(r), q(g), q(b), 255 if a > 110 else 0)
    return im

def up(im, size): return im.resize((size, size), Image.NEAREST)

bitmap(32).save('assets/favicon-32.png')
up(bitmap(64), 512).save('assets/favicon-512.png')
up(bitmap(60), 180).save('assets/apple-touch-icon.png')
ico = bitmap(48)
ico.save('favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=[bitmap(16), bitmap(32)])
