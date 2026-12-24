#!/usr/bin/env python3
"""Real covers for our own books: python3 tools/site/build-book-covers.py [slug ...]
Reads tools/site/book-covers.json (chosen by eye), fetches each front board through the live site's /api/book-page and
writes images/book-covers/<slug>.webp and site/data/book-covers.json ({ slug: { src, cloth, ratio } }; cloth is the
board's own colour, for the spine). build-reading-room.mjs puts them on the shelf. Needs Pillow and the network, so
tools/ship.sh does not run it. A cached download can be given as COVERS_CACHE=<folder of <scan>.jpg>.

python3 tools/site/build-book-covers.py --mind   the books the archive reads by itself (site/data/mind), run by the nightly
workflow. Nobody looks at those, so a board is used only when it plainly holds a drawn design and no library sticker
(`fit`); any other book is written down as null and keeps the drawn cloth. Writes site/data/mind/covers.json and .webp."""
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

def fit(image):
    """Is this board worth showing without a person having looked at it?"""
    small = image.resize((90, 132)).crop((9, 13, 81, 119)); pixels = list(small.getdata()); near = list(small.filter(ImageFilter.BoxBlur(4)).getdata())
    light = sum(map(sum, pixels)) / 765 / len(pixels); white = sum(min(p) > 140 and max(p) - min(p) < 45 for p in pixels)
    drawn = sum(max(abs(a - b) for a, b in zip(p, q)) > 14 for p, q in zip(pixels, near)) / len(pixels)
    return .04 < light < .5 and white < 12 and drawn > .15 and .55 < image.width / image.height < .85

def make(slug, how=None, image=None, out=OUT, src='/images/book-covers/'):
    how = how or chosen[slug]; image = image or board(how['scan']); w, h = image.size
    for x, y, pw, ph, way in how.get('patch', []):
        box = [round(x * w), round(y * h), round((x + pw) * w), round((y + ph) * h)]; pw, ph = box[2] - box[0], box[3] - box[1]
        if way == 'mirror': piece = ImageOps.mirror(image.crop((w - box[2], box[1], w - box[0], box[3])))
        else: piece = image.crop((box[2] + 8, box[1], box[2] + 8 + pw, box[3]))
        soft = Image.new('L', (pw, ph), 0); edge = max(4, w // 90); soft.paste(255, (0 if box[0] == 0 else edge, 0 if box[1] == 0 else edge, pw - edge, ph if box[3] >= h - 2 else ph - edge)); image.paste(piece, box[:2], soft.filter(ImageFilter.GaussianBlur(edge / 2)))
    a, b, c, d = how.get('crop', [0.006, 0.006, 0.006, 0.006]); image = image.crop((round(a * w), round(b * h), round(w - c * w), round(h - d * h)))
    grey = image.convert('L').resize((80, 120)); mean = sum(grey.getdata()) / 9600 / 255
    if mean < .3: image = image.point([round(255 * (i / 255) ** (.8 if mean > .14 else .7)) for i in range(256)] * 3) # the scans of dark cloth are darker than the cloth
    image.thumbnail((640, 960), Image.LANCZOS); os.makedirs(out, exist_ok=True); image.save(os.path.join(out, slug + '.webp'), quality=80, method=6)
    small = image.resize((40, 60)); r, g, b = (sorted(v)[len(v) // 2] / 255 for v in zip(*small.getdata())); hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    r, g, b = colorsys.hls_to_rgb(hue, max(.13, min(.27, light)), sat) # deep enough for gilt to read on the spine
    return slug, {'src': f'{src}{slug}.webp', 'cloth': '#%02x%02x%02x' % tuple(round(v * 255) for v in (r, g, b)), 'ratio': round(image.width / image.height, 3)}

def mind():
    folder = os.path.join(ROOT, 'site', 'data', 'mind'); path = os.path.join(folder, 'covers.json'); read = lambda name, other: json.load(open(os.path.join(folder, name))) if os.path.exists(os.path.join(folder, name)) else other
    known = read('covers.json', {}); books = read('books.json', []) + [b for b in [read('state.json', {}).get('now')] if b]
    for book in books:
        slug = book['slug']
        if slug in known: continue
        try: image = board(book['scan'])
        except Exception as error: print(slug, 'not tonight:', error); continue
        known[slug] = make(slug, {'scan': book['scan']}, image, os.path.join(folder, 'covers'), '/site/data/mind/covers/')[1] if fit(image) else None; print(slug, 'its own cover' if known[slug] else 'drawn cloth')
    with open(path, 'w') as file: json.dump(known, file, indent=1); file.write('\n')

if '--mind' in sys.argv: mind(); sys.exit()
wanted = sys.argv[1:] or list(chosen); done = json.load(open(DATA)) if os.path.exists(DATA) else {}
with ThreadPoolExecutor(6) as pool: done.update(pool.map(make, wanted))
json.dump({slug: done[slug] for slug in sorted(chosen) if slug in done}, open(DATA, 'w'), indent=1); open(DATA, 'a').write('\n')
print(len(done), 'covers')
