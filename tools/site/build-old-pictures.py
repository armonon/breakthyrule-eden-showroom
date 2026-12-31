#!/usr/bin/env python3
"""The archive's Gallery: pictures from public domain books, fetched from their scans on the Internet Archive.

  python3 tools/site/build-old-pictures.py [cache folder]   fetch every picture listed in tools/site/old-pictures.json, write
                                                       images/old-pictures/ and site/data/old-pictures.json

The list is chosen and captioned by a person looking at the pages. Needs Pillow and a network that reaches archive.org and
iiif.archive.org, so tools/ship.sh does not run it. Pictures already in images/old-pictures/ are kept as they are: delete one to
make it again. The plates from our own shelf (build-plates.py) join the wall in the page itself, under `plates` in the list.
"""
import importlib, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
shelf = importlib.import_module('build-plates')
OUT = os.path.join(shelf.ROOT, 'images', 'old-pictures')
LIST = os.path.join(shelf.ROOT, 'tools', 'site', 'old-pictures.json')
DATA = os.path.join(shelf.ROOT, 'site', 'data', 'old-pictures.json')
CACHE = sys.argv[1] if len(sys.argv) > 1 else None


def page(scan, leaves, leaf, width=1400):
    kept = CACHE and os.path.join(CACHE, f'{scan}-{leaf}.jpg')
    if kept and os.path.exists(kept): return Image.open(kept).convert('RGB')
    data = shelf.fetch(f"{leaves[leaf]['service']}/full/{width},/0/default.jpg")
    if kept:
        os.makedirs(CACHE, exist_ok=True)
        with open(kept, 'wb') as file: file.write(data)
    return Image.open(io.BytesIO(data)).convert('RGB')


def lines(gray, across):
    """The mean brightness of every column (across) or row of a picture."""
    size = (gray.width, 1) if across else (1, gray.height)
    return list(gray.resize(size, Image.BOX).tobytes())


def run(values, wanted, gap):
    """The longest stretch of values that pass, letting short gaps through."""
    best, start, last = (0, len(values)), None, None
    longest = 0
    for i, value in enumerate(values + [None]):
        good = value is not None and wanted(value)
        if good:
            if start is None: start = i
            last = i
        elif start is not None and (value is None or i - last > gap):
            if last + 1 - start > longest: longest, best = last + 1 - start, (start, last + 1)
            start = None
    return best


def untable(image):
    """Cut off the scanner's black table around a page."""
    gray = image.convert('L')
    x = run(lines(gray, True), lambda v: v > 90, 4)
    y = run(lines(gray.crop((x[0], 0, x[1], gray.height)), False), lambda v: v > 90, 4)
    return image.crop((x[0], y[0], x[1], y[1]))


def plate(image, gaps=60):
    """The printed picture on a page of plain paper: the largest dark block, letting light bands of 1/gaps through."""
    gray = image.convert('L')
    paper = sorted(gray.resize((60, 60)).tobytes())[int(3600 * .85)]
    wanted, gap = lambda v: v < paper * .87, max(6, image.width // gaps)
    y = run(lines(gray, False), wanted, gap)
    x = run(lines(gray.crop((0, y[0], gray.width, y[1])), True), wanted, gap)
    return image.crop((x[0], y[0], x[1], y[1]))


def joined(left, right):
    a, b = plate(untable(left)), plate(untable(right))
    height = min(a.height, b.height)
    a, b = (p.resize((round(p.width * height / p.height), height), Image.LANCZOS) for p in (a, b))
    out = Image.new('RGB', (a.width + b.width, height))
    out.paste(a, (0, 0)); out.paste(b, (a.width, 0))
    return out


def make(book, item, leaves):
    image = page(book['scan'], leaves, item['leaf'])
    if 'join' in item: image = joined(image, page(book['scan'], leaves, item['join']))
    crop = item.get('crop', book.get('crop'))
    if crop == 'head': image = image.crop((round(image.width * .04), 0, round(image.width * .97), round(image.height * .43)))
    elif crop == 'photo': image = plate(image)
    elif crop == 'card': image = plate(image.crop((0, round(image.height * .1), image.width, image.height)), 8)
    elif crop: image = image.crop(tuple(round(part * (image.height if n % 2 else image.width)) for n, part in enumerate(crop)))
    if book.get('ink'): image = ImageOps.autocontrast(image, cutoff=(1, 20), preserve_tone=True)
    if item.get('turn'): image = image.rotate(item['turn'], expand=True)
    return image


def main():
    with open(LIST) as file: chosen = json.load(file)
    os.makedirs(OUT, exist_ok=True)
    keep, books = set(), {}

    def one(key, book):
        names = [f"{key}-{item['leaf']:04d}" for item in book['items']]
        missing = [i for i, name in enumerate(names) if not all(os.path.exists(os.path.join(OUT, name + end)) for end in ('.webp', '-s.webp'))]
        if missing:
            leaves = shelf.leaves(book['scan'])
            def draw(i):
                image = make(book, book['items'][i], leaves)
                scale = min(1, 900 / image.width, 1300 / image.height)
                if scale < 1: image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
                image.save(os.path.join(OUT, names[i] + '.webp'), 'WEBP', quality=52, method=6)
                image.resize((400, round(image.height * 400 / image.width)), Image.LANCZOS).save(os.path.join(OUT, names[i] + '-s.webp'), 'WEBP', quality=58, method=6)
            with ThreadPoolExecutor(3) as pool: list(pool.map(draw, missing))
        rows = []
        for name, item in zip(names, book['items']):
            keep.update((name + '.webp', name + '-s.webp'))
            with Image.open(os.path.join(OUT, name + '-s.webp')) as small: w, h = small.size
            row = [item['leaf'], item['cap'], w, h]
            if item.get('theme'): row.append(item['theme'])
            rows.append(row)
        print(key, len(rows), 'pictures,', len(missing), 'new', flush=True)
        return key, {**{part: book[part] for part in ('scan', 'title', 'author', 'year', 'theme')}, 'items': rows}

    with ThreadPoolExecutor(4) as pool: books = dict(pool.map(lambda pair: one(*pair), chosen['books'].items()))
    for file in os.listdir(OUT):
        if file not in keep: os.remove(os.path.join(OUT, file))
    with open(DATA, 'w') as file: json.dump({'themes': chosen['themes'], 'plates': chosen['plates'], 'books': books}, file, ensure_ascii=False, separators=(',', ':'))
    print(f"gallery: {sum(len(book['items']) for book in books.values())} pictures from {len(books)} books")


if __name__ == '__main__': main()
