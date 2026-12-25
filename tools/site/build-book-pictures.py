#!/usr/bin/env python3
"""The pictures inside our own books, for the reader (site/reading-pictures.mjs).

  python3 tools/site/build-book-pictures.py [cache folder]            fetch every picture listed in tools/site/book-pictures.json
                                                                      into images/book-pictures/<slug>/<id>.webp
  python3 tools/site/build-book-pictures.py [cache folder] --sheets   also draw contact sheets into the cache folder

The list is made by tools/site/list-book-pictures.mjs; a person marks what is not a picture ("no") and which lie on
their side ("turn"), and puts right captions the scanner misread ("say"). Then `node tools/site/build-reading-room.mjs` puts them in their places. Needs Pillow and a
network that reaches iiif.archive.org, so tools/ship.sh does not run it. The scans are public domain.
"""
import io, json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'images', 'book-pictures')
WIDE = 860   # fetched; kept at KEPT
KEPT = 720


def fetch(url, tries=4):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'library-pictures-build/1.0'}), timeout=60) as answer:
                return answer.read()
        except Exception:
            if attempt == tries - 1: raise
            time.sleep(1 + attempt * 3)


def coloured(image):
    """A colour plate, not black ink on yellowed paper: hues that differ from the paper's own."""
    small = image.convert('RGB').resize((60, 60), Image.BOX); px = list(small.get_flattened_data() if hasattr(small, 'get_flattened_data') else small.getdata())
    paper = max(px, key=sum); odd = 0
    for r, g, b in px:
        light = (r + g + b) / max(1, sum(paper))
        if abs((r - g) - (paper[0] - paper[1]) * light) + abs((g - b) - (paper[1] - paper[2]) * light) > 34: odd += 1
    return odd > len(px) * .12


def clean(image):
    """The paper's grain goes white and the ink keeps its strength (the page draws the ink only; grain is most of a file's weight)."""
    tones = image.histogram(); total = sum(tones); run = 0; paper = 255
    for tone, count in enumerate(tones):
        run += count
        if run >= total * .9: paper = tone; break
    if paper < 110: return image  # a dark photograph
    top = paper - 9
    return image.point([255 if v >= top else round(v * 255 / top) for v in range(256)])


def main():
    cache = next((a for a in sys.argv[1:] if not a.startswith('-')), os.path.join(ROOT, 'node_modules', '.cache', 'book-pictures')); os.makedirs(cache, exist_ok=True)
    with open(os.path.join(ROOT, 'tools', 'site', 'book-pictures.json')) as file: books = json.load(file)
    jobs = [(slug, pic) for slug, pics in books.items() for pic in pics]
    done = [0]

    def one(job):
        slug, pic = job; raw = os.path.join(cache, slug, pic['id'] + '.jpg'); os.makedirs(os.path.dirname(raw), exist_ok=True); done[0] += 1
        if done[0] % 200 == 0: print(done[0], 'of', len(jobs), flush=True)
        try:
            if not os.path.exists(raw):
                data = fetch(f"{pic['src']}/{min(pic['w'], WIDE if pic.get('turn') is None else 1200)},/0/default.jpg")
                with open(raw, 'wb') as file: file.write(data)
            path = os.path.join(OUT, slug, pic['id'] + '.webp')
            if pic.get('no'):
                if os.path.exists(path): os.remove(path)
                return
            image = Image.open(raw)
            if pic.get('turn'): image = image.rotate(pic['turn'], expand=True)
            if not coloured(image): image = clean(image.convert('L'))
            most = KEPT if pic.get('turn') else min(KEPT, max(300, round(pic['s'] * 880)))  # twice as wide as it is ever shown on the page
            if image.width > most: image = image.resize((most, round(image.height * most / image.width)), Image.LANCZOS)
            os.makedirs(os.path.dirname(path), exist_ok=True); image.save(path, 'WEBP', quality=36, method=6)
        except Exception as error: print('failed', slug, pic['id'], str(error)[:90], flush=True)
    with ThreadPoolExecutor(8) as pool: list(pool.map(one, jobs))
    wanted = {(slug, pic['id'] + '.webp') for slug, pic in jobs if not pic.get('no')}
    for slug in os.listdir(OUT):
        for name in os.listdir(os.path.join(OUT, slug)):
            if (slug, name) not in wanted: os.remove(os.path.join(OUT, slug, name))
    if '--sheets' in sys.argv:
        for slug, pics in books.items():
            for part in range(0, len(pics), 70):
                some = pics[part:part + 70]; sheet = Image.new('L', (10 * 190, -(-len(some) // 10) * 206), 255); draw = ImageDraw.Draw(sheet)
                for i, pic in enumerate(some):
                    x, y = i % 10 * 190, i // 10 * 206
                    try: image = Image.open(os.path.join(cache, slug, pic['id'] + '.jpg')).convert('L')
                    except Exception: continue
                    if pic.get('turn'): image = image.rotate(pic['turn'], expand=True)
                    image.thumbnail((184, 176)); sheet.paste(image, (x, y)); draw.text((x + 2, y + 178), f"{part + i}{' NO' if pic.get('no') else ''} {pic['cap'][:26]}".encode('ascii', 'ignore').decode(), fill=0)
                sheet.save(os.path.join(cache, f'{slug}-{part // 70}.png'))


if __name__ == '__main__': main()
