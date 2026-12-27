"""The icon of every page: the brand logo's centaur, white with red lines on a black tile (owner's choice, 26 December 2026;
it was the bitmap apple before). Drawn from images/breakthyrule/graphics/full/centaur.webp, whose lines alone vanish at tab size,
so the figure is filled in first; the smaller the icon, the brighter its lines.
Writes assets/centaur-icon-32.png, assets/centaur-icon-180.png (phones' home screens) and /favicon.ico, and
/assets/favicon-32.png and apple-touch-icon.png, the old addresses. The apple at assets/favicon-smooth-512.png stays: the Library's reading room draws it.
Run: python3 tools/site/build-favicon.py (needs Pillow, numpy, scipy)"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

PAD, BRIDGE = 60, 16
art = np.array(Image.open('images/breakthyrule/graphics/full/centaur.webp').convert('RGBA'))[..., 3] > 90

def area(*polygons):
    m = Image.new('1', art.shape[::-1])
    for p in polygons: ImageDraw.Draw(m).polygon(p, fill=1)
    return np.array(m)

# the shadow on the ground, and the open air round the legs that the filling would close
shadow = area([(0, 1265), (505, 1265), (490, 1330), (450, 1400), (0, 1400)], [(645, 1255), (825, 1255), (820, 1310), (660, 1310)], [(610, 1318), (700, 1318), (700, 1400), (610, 1400)], [(885, 1262), (1000, 1262), (1000, 1310), (885, 1310)])
air = area([(600, 1265), (615, 1160), (640, 1080), (690, 1035), (745, 985), (790, 890), (840, 880), (905, 1000), (905, 1130), (850, 1262)],
           [(350, 925), (440, 855), (520, 870), (610, 905), (620, 960), (600, 1010), (585, 1130), (490, 1010)])
line = np.pad(art & ~shadow, PAD)
fill = nd.binary_fill_holes(nd.distance_transform_edt(~line) < BRIDGE)
fill = (nd.distance_transform_edt(fill) > BRIDGE) & ~np.pad(air, PAD)
fill = nd.binary_opening(fill, iterations=3) | line
ys, xs = np.where(fill)
box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)

def icon(n, red, square=False):
    figure = np.zeros((*line.shape, 4), np.uint8)
    figure[fill] = (255, 255, 255, 255)
    figure[line] = (*red, 255)
    figure = Image.fromarray(figure).crop(box)
    big = 1024
    figure.thumbnail((big * .93, big * .93), Image.LANCZOS)
    tile = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    ImageDraw.Draw(tile).rounded_rectangle((0, 0, big - 1, big - 1), 0 if square else big * .17, fill=(11, 11, 11, 255))
    tile.alpha_composite(figure, ((big - figure.width) // 2, (big - figure.height) // 2))
    return tile.resize((n, n), Image.LANCZOS)

BRIGHT, RED, DEEP = (236, 52, 62), (212, 32, 44), (158, 18, 28)
small = icon(32, RED)
for name in ('centaur-icon-32', 'favicon-32'): small.save(f'assets/{name}.png', optimize=True)
for name in ('centaur-icon-180', 'apple-touch-icon'): icon(180, DEEP, square=True).convert('RGB').save(f'assets/{name}.png', optimize=True)
icon(48, RED).save('favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=[icon(16, BRIGHT), small])
