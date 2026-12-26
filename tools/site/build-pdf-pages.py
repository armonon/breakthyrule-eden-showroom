#!/usr/bin/env python3
"""Draws a PDF of the shelf as ready-made page pictures, so the Library opens it at once instead of fetching the whole file.

  python3 tools/site/build-pdf-pages.py library/<name>.pdf     (needs poppler's pdftoppm and Pillow)

Writes library/pages/<name>/<page>.webp and prints the `pages` line for the book's entry in books.js."""
import glob, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

WIDE = 1100
source = sys.argv[1]
name = os.path.splitext(os.path.basename(source))[0]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
out = os.path.join(root, 'library', 'pages', name)
os.makedirs(out, exist_ok=True)
with tempfile.TemporaryDirectory() as work:
    subprocess.run(['pdftoppm', '-scale-to-x', str(WIDE), '-scale-to-y', '-1', '-png', source, os.path.join(work, 'p')], check=True)
    files = sorted(glob.glob(os.path.join(work, 'p-*.png')))
    def save(item):
        n, file = item
        image = Image.open(file).convert('RGB')
        image.save(os.path.join(out, f'{n}.webp'), quality=74, method=6)
        return image.size
    with ThreadPoolExecutor(4) as pool:
        sizes = list(pool.map(save, enumerate(files, 1)))
total = sum(os.path.getsize(f) for f in glob.glob(os.path.join(out, '*.webp')))
print(f"pages:{{count:{len(files)},ratio:{sizes[0][0] / sizes[0][1]:.4f},base:'/library/pages/{name}/'}}  {total / 1e6:.1f} MB")
