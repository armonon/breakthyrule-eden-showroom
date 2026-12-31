#!/usr/bin/env python3
"""The public site's typefaces, served from our own address: site/fonts/house/*.woff2 and site/fonts/house.css.
Google's font servers were two more connections, and a stylesheet more, before every page. All of these faces are under the
SIL Open Font License (site/fonts/house/README.txt). A new face: add it to ASK and run this again (needs fonts.googleapis.com
and fonts.gstatic.com). Pages load house.css; the faces in it cost nothing until a page uses them."""
import re, subprocess, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'site/fonts/house'
ASK = ['Barlow+Condensed:wght@500;600;700', 'DM+Sans:wght@400;500;600;700', 'Pirata+One', 'Cormorant+Garamond:ital,wght@0,500;0,600;1,400;1,500',
       'Courier+Prime:ital,wght@0,400;0,700;1,400', 'Cinzel:wght@500;600;700', 'Crimson+Pro:wght@400;600', 'Fraunces:opsz,wght@9..144,400;9..144,600', 'VT323', 'Special+Elite']
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
get = lambda url: subprocess.run(['curl', '-sfL', '-A', UA, url], check=True, capture_output=True).stdout
OUT.mkdir(parents=True, exist_ok=True)
faces = {}
for ask in ASK:
    css = get(f'https://fonts.googleapis.com/css2?family={ask}&display=swap').decode()
    for part, body in re.findall(r'/\* ([\w-]+) \*/\s*@font-face \{(.*?)\}', css, re.S):
        if part not in ('latin', 'latin-ext'): continue
        pick = lambda key: re.search(key + r':\s*([^;]+);', body).group(1).strip()
        url = re.search(r'url\((.*?)\)', body).group(1)
        # One file for several weights is a variable font: one rule for the whole range.
        face = faces.setdefault(url, dict(family=pick('font-family').strip("'"), style=pick('font-style'), part=part, range=pick('unicode-range'), weights=[]))
        face['weights'].append(int(pick('font-weight')))
# The reader's Typewriter and Bitmap looks fetch theirs only when chosen (site/reader.mjs, site/quote-card.mjs).
READER = ('VT323', 'Special Elite')
rules = ['/* Our typefaces, from our own address (made by tools/site/build-house-fonts.py; licences in house/README.txt). */']
reader = ['/* The faces of the reader\'s Typewriter and Bitmap looks (made by tools/site/build-house-fonts.py). */']
for url, f in faces.items():
    lo, hi = min(f['weights']), max(f['weights'])
    name = f"{f['family'].lower().replace(' ', '-')}-{lo if lo == hi else f'{lo}-{hi}'}{'i' if f['style'] == 'italic' else ''}-{f['part']}.woff2"
    (OUT / name).write_bytes(get(url))
    (reader if f['family'] in READER else rules).append(f"@font-face{{font-family:'{f['family']}';font-style:{f['style']};font-weight:{lo if lo == hi else f'{lo} {hi}'};font-display:swap;src:url('/site/fonts/house/{name}') format('woff2');unicode-range:{f['range'].replace(', ', ',')}}}")
    print(name, round((OUT / name).stat().st_size / 1000), 'KB')
(ROOT / 'site/fonts/house.css').write_text('\n'.join(rules) + '\n')
(ROOT / 'site/fonts/reader.css').write_text('\n'.join(reader) + '\n')
(OUT / 'README.txt').write_text('Barlow Condensed, DM Sans, Pirata One, Cormorant Garamond, Courier Prime, Cinzel, Crimson Pro, Fraunces and VT323 (and Special Elite, Apache License 2.0), as served by Google Fonts.\nEach is licensed under the SIL Open Font License 1.1: https://openfontlicense.org\nCopyright belongs to the projects\' authors; see fonts.google.com for each.\n')
