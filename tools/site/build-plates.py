#!/usr/bin/env python3
"""The Library's plates: illustrations from the books' own scans on the Internet Archive.

  python3 tools/site/build-plates.py scan <folder> [slug ...]   look through every leaf of each scan for pictures and
                                                                write <folder>/<slug>.json (leaves ranked by how much
                                                                picture they hold) and a contact sheet to choose from
  python3 tools/site/build-plates.py build                      fetch the leaves chosen in tools/site/plates.json, write
                                                                images/plates/ and site/data/reading/plates.json

The choice and the captions in tools/site/plates.json are made by a person looking at the contact sheets; the scan only
suggests. Needs Pillow and a network that reaches archive.org and iiif.archive.org (the scans are public domain).
"""
import io, json, os, sys, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
READING = os.path.join(ROOT, 'site', 'data', 'reading')
CHOSEN = os.path.join(ROOT, 'tools', 'site', 'plates.json')
OUT = os.path.join(ROOT, 'images', 'plates')
AGENT = {'User-Agent': 'library-plates-build/1.0'}


def fetch(url, tries=4):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=90) as answer:
                return answer.read()
        except Exception:
            if attempt == tries - 1: raise
            time.sleep(2 + attempt * 4)


def leaves(scan):
    """Every leaf of a scan: its picture service and size."""
    manifest = json.loads(fetch(f'https://iiif.archive.org/iiif/3/{scan}/manifest.json'))
    out = []
    for canvas in manifest['items']:
        body = canvas['items'][0]['items'][0]['body']
        out.append({'service': body['service'][0]['id'], 'w': canvas['width'], 'h': canvas['height']})
    return out


def picture(service, width):
    return Image.open(io.BytesIO(fetch(f'{service}/full/{width},/0/default.jpg'))).convert('L')


def score(image):
    """How much of a leaf is picture, not print. Shrunk small, lines of type blur to a light grey while engravings and
    photographs keep dark and mid-grey masses; the margins are left out and the paper's own tone is taken as white."""
    small = image.resize((48, 72), Image.BOX).crop((5, 6, 43, 66))
    values = sorted(small.tobytes())
    paper = max(values[int(len(values) * .9)], 1)
    dark = sum(1 for value in values if value < paper * .62) / len(values)
    black = sum(1 for value in values if value < paper * .3) / len(values)
    return round(dark, 4), round(black, 4), paper


def books():
    with open(os.path.join(READING, 'index.json')) as file: return json.load(file)['books']


def scan(folder, only):
    os.makedirs(folder, exist_ok=True)
    for book in books():
        slug, ident = book['slug'], (book.get('scan') or '').rstrip('/').split('/')[-1]
        if not ident or (only and slug not in only) or os.path.exists(os.path.join(folder, slug + '.json')): continue
        try: pages = leaves(ident)
        except Exception as error: print(slug, 'no manifest:', error, flush=True); continue
        def look(i):
            try: image = picture(pages[i]['service'], 96); return i, score(image), image
            except Exception: return i, None, None
        with ThreadPoolExecutor(6) as pool: seen = list(pool.map(look, range(len(pages))))
        rows = []
        for i, marks, image in seen:
            # bindings and endpapers at either end are dark all over, and so are blank black leaves
            if marks and 6 <= i < len(pages) - 6 and marks[0] > .1 and marks[1] < .55 and marks[2] > 90:
                rows.append({'leaf': i, 'dark': marks[0], 'black': marks[1], 'image': image})
        rows.sort(key=lambda row: -row['dark'])
        rows = rows[:60]
        sheet = Image.new('L', (10 * 100, max(1, (len(rows) + 9) // 10) * 160), 255)
        for n, row in enumerate(rows): sheet.paste(row['image'].resize((96, 148)), (n % 10 * 100 + 2, n // 10 * 160 + 2))
        sheet.save(os.path.join(folder, slug + '.png'))
        with open(os.path.join(folder, slug + '.json'), 'w') as file:
            json.dump({'scan': ident, 'leaves': len(pages), 'found': [{k: row[k] for k in ('leaf', 'dark', 'black')} for row in rows]}, file)
        print(slug, len(pages), 'leaves,', len(rows), 'with pictures', flush=True)


def trim(image):
    """Cut the scanner's dark surround and the book's gutter shadow, keeping the page."""
    mask = image.point(lambda v: 255 if v > 95 else 0)
    box = mask.getbbox()
    if box and (box[2] - box[0]) > image.width * .6 and (box[3] - box[1]) > image.height * .6: image = image.crop(box)
    return image


def build():
    with open(CHOSEN) as file: chosen = json.load(file)['plates']
    shelf = {book['slug']: book for book in books()}
    os.makedirs(OUT, exist_ok=True)
    cache, plates, keep, texts = {}, [], set(), {}
    for item in chosen:
        slug, leaf = item['s'], item['leaf']
        if slug not in shelf: continue
        ident = shelf[slug]['scan'].rstrip('/').split('/')[-1]
        name = f'{slug}-{leaf:04d}'
        full, thumb = os.path.join(OUT, name + '.webp'), os.path.join(OUT, name + '-s.webp')
        keep.update((name + '.webp', name + '-s.webp'))
        if not (os.path.exists(full) and os.path.exists(thumb)):
            if ident not in cache: cache[ident] = leaves(ident)
            image = trim(picture(cache[ident][leaf]['service'], 1200))
            if item.get('turn'): image = image.rotate(item['turn'], expand=True)
            if image.width > 1000: image = image.resize((1000, round(image.height * 1000 / image.width)), Image.LANCZOS)
            image.save(full, 'WEBP', quality=58, method=6)
            small = image.resize((420, round(image.height * 420 / image.width)), Image.LANCZOS)
            small.save(thumb, 'WEBP', quality=70, method=6)
            print('fetched', name, flush=True)
        with Image.open(thumb) as small: w, h = small.size
        plate = {'s': slug, 'cap': item['cap'], 'thumb': f'/images/plates/{name}-s.webp', 'full': f'/images/plates/{name}.webp', 'w': w, 'h': h,
                 'src': f'https://archive.org/details/{ident}/page/n{leaf}/mode/1up'}
        if item.get('p') is not None:
            # where the text carries that printed page, the plate links to its paragraph
            if slug not in texts:
                with open(os.path.join(READING, slug + '.json')) as file: texts[slug] = json.load(file)
            for c, chapter in enumerate(texts[slug]['chapters']):
                at = next((b for b, block in enumerate(chapter['b']) if block[0] == 'p' and len(block) > 2 and str(block[2]) == str(item['p'])), None)
                if at is not None: plate['c'], plate['b'] = c, at; break
        plates.append(plate)
    for file in os.listdir(OUT):
        if file not in keep: os.remove(os.path.join(OUT, file))
    with open(os.path.join(READING, 'plates.json'), 'w') as file: json.dump({'plates': plates}, file, ensure_ascii=False, separators=(',', ':'))
    print(f'plates: {len(plates)} from {len({plate["s"] for plate in plates})} books')


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'scan': scan(sys.argv[2], set(sys.argv[3:]))
    elif len(sys.argv) > 1 and sys.argv[1] == 'build': build()
    else: print(__doc__)
