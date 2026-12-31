#!/usr/bin/env python3
"""The games page's pictures (showroom-start.html), so the page draws three files where the old cover fetched hundreds:
images/games/wall.webp (the graphics as stickers on paper), images/games/rail.webp (the adverts, one above the other, which
run down both edges) and images/games/thumb/ (the games' pictures at Polaroid size). Run again when a game's picture changes
or with another seed for another wall: python3 tools/site/build-games-art.py [seed]"""
import json, pathlib, random, sys
from PIL import Image, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'images/games'
random.seed(int(sys.argv[1]) if len(sys.argv) > 1 else 7)
load = lambda url: Image.open(ROOT / url.split('?')[0].lstrip('/')).convert('RGBA')

source = (ROOT / 'breakthyrule-assets.js').read_text()
graphics = json.JSONDecoder().raw_decode(source, source.index('{"graphics"'))[0]['graphics']
W, H = 1600, 1000
wall = Image.new('RGBA', (W, H), '#eeebe4')
random.shuffle(graphics)
cells = [(x, y) for y in range(6) for x in range(9)]
random.shuffle(cells)
for (cx, cy), g in zip(cells, graphics):
    art = load(g['thumb'])
    box = art.getbbox()
    art = art.crop(box) if box else art
    k = (random.uniform(190, 260) ** 2 / (art.width * art.height)) ** .5
    k = min(k, 300 / art.width, 280 / art.height)
    art = art.resize((max(1, round(art.width * k)), max(1, round(art.height * k))), Image.LANCZOS).rotate(random.uniform(-16, 16), Image.BICUBIC, expand=True)
    x = round((cx + .5 + random.uniform(-.25, .25)) * W / 9 - art.width / 2)
    y = round((cy + .5 + random.uniform(-.25, .25)) * H / 6 - art.height / 2)
    for dx in (-W, 0, W):       # it repeats sideways and downwards without a seam
        for dy in (-H, 0, H):
            if x + dx < W and y + dy < H and x + dx + art.width > 0 and y + dy + art.height > 0:
                wall.paste(art, (x + dx, y + dy), art)
wall.convert('RGB').save(OUT / 'wall.webp', quality=58, method=6)

boxes = [b for b in json.loads((ROOT / 'site/data/ad-boxes.json').read_text())['boxes'] if b['id'] != '20-grape']
random.shuffle(boxes)
strips = []
for b in boxes:
    art = load(b['src'])
    strips.append(art.resize((220, round(220 * art.height / art.width)), Image.LANCZOS))
rail = Image.new('RGB', (220, sum(s.height for s in strips)), '#141414')
y = 0
for s in strips:
    rail.paste(s, (0, y), s); y += s.height
rail.save(OUT / 'rail.webp', quality=70, method=6)

(OUT / 'thumb').mkdir(exist_ok=True)
AT = {'dimintorman': .54, 'cowninja': .12, 'character': .5}   # where to cut, from the left
for name in ['character', 'eden', 'nu-apple', 'orchard-court', 'breakline', 'beyond-eden', 'dimintorman', 'cowninja', 'one-world']:
    art = Image.open(OUT / f'{name}.webp').convert('RGB')
    w = min(art.width, round(art.height * 4 / 3)); x = round((art.width - w) * AT.get(name, .5))
    art = art.crop((x, 0, x + w, art.height)); h = 300
    art.resize((400, h), Image.LANCZOS).save(OUT / 'thumb' / f'{name}.webp', quality=74, method=6)
for f in [OUT / 'wall.webp', OUT / 'rail.webp', *sorted((OUT / 'thumb').iterdir())]:
    print(f.relative_to(ROOT), Image.open(f).size, round(f.stat().st_size / 1000), 'KB')
