#!/usr/bin/env python3
"""Real covers for our own books: python3 tools/site/build-book-covers.py [slug ...]
Reads tools/site/book-covers.json (chosen by eye), fetches each front board through the live site's /api/book-page and
writes images/book-covers/<slug>.webp and site/data/book-covers.json ({ slug: { src, cloth, ratio } }; cloth is the
board's own colour, for the spine). build-reading-room.mjs puts them on the shelf. Needs Pillow and the network, so
tools/ship.sh does not run it. A cached download can be given as COVERS_CACHE=<folder of <scan>.jpg>."""
import colorsys, io, json, os, sys, urllib.request, warnings
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter, ImageOps
warnings.simplefilter("ignore", DeprecationWarning)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT, DATA = os.path.join(ROOT, 'images', 'book-covers'), os.path.join(ROOT, 'site', 'data', 'book-covers.json')
chosen, kept = json.load(open(os.path.join(ROOT, 'tools/site/book-covers.json')))['covers'], os.environ.get('COVERS_CACHE', '')

def board(scan):
    path = os.path.join(kept, scan + '.jpg')
    if kept and os.path.exists(path): return Image.open(path).convert('RGB')
    ask = urllib.request.Request(f'https://breakthyrule.com/api/book-page?ia={scan}&n=0&w=800', headers={'User-Agent': 'library-covers-build/1.0'})
    return Image.open(io.BytesIO(urllib.request.urlopen(ask, timeout=40).read())).convert('RGB')

def make(slug):
    how, image = chosen[slug], board(chosen[slug]['scan']); w, h = image.size
    for x, y, pw, ph, way in how.get('patch', []):
        box = [round(x * w), round(y * h), round((x + pw) * w), round((y + ph) * h)]; pw, ph = box[2] - box[0], box[3] - box[1]
        if way == 'mirror': piece = ImageOps.mirror(image.crop((w - box[2], box[1], w - box[0], box[3])))
        else: piece = image.crop((box[2] + 8, box[1], box[2] + 8 + pw, box[3]))
        soft = Image.new('L', (pw, ph), 0); edge = max(4, w // 90); soft.paste(255, (0 if box[0] == 0 else edge, 0 if box[1] == 0 else edge, pw - edge, ph if box[3] >= h - 2 else ph - edge)); image.paste(piece, box[:2], soft.filter(ImageFilter.GaussianBlur(edge / 2)))
    a, b, c, d = how.get('crop', [0.006, 0.006, 0.006, 0.006]); image = image.crop((round(a * w), round(b * h), round(w - c * w), round(h - d * h)))
    grey = image.convert('L').resize((80, 120)); mean = sum(grey.getdata()) / 9600 / 255
    if mean < .3: image = image.point([round(255 * (i / 255) ** (.8 if mean > .14 else .7)) for i in range(256)] * 3) # the scans of dark cloth are darker than the cloth
    image.thumbnail((640, 960), Image.LANCZOS); os.makedirs(OUT, exist_ok=True); image.save(os.path.join(OUT, slug + '.webp'), quality=80, method=6)
    small = image.resize((40, 60)); r, g, b = (sorted(v)[len(v) // 2] / 255 for v in zip(*small.getdata())); hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    r, g, b = colorsys.hls_to_rgb(hue, max(.13, min(.27, light)), sat) # deep enough for gilt to read on the spine
    return slug, {'src': f'/images/book-covers/{slug}.webp', 'cloth': '#%02x%02x%02x' % tuple(round(v * 255) for v in (r, g, b)), 'ratio': round(image.width / image.height, 3)}

wanted = sys.argv[1:] or list(chosen); done = json.load(open(DATA)) if os.path.exists(DATA) else {}
with ThreadPoolExecutor(6) as pool: done.update(pool.map(make, wanted))
json.dump({slug: done[slug] for slug in sorted(chosen) if slug in done}, open(DATA, 'w'), indent=1); open(DATA, 'a').write('\n')
print(len(done), 'covers')
