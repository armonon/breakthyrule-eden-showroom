"""The prints for dark cloth. A print measured on a white shirt has gaps where the shirt showed through (a face, the eye of a letter), and its
black lines are lost on black. As a printer lays white under a picture on a dark shirt, this lays white under each one: gaps closed, a thin
edge all round. site/recreations.mjs `printFor` wears them. Run after build-recreations.py (which calls it); needs opencv and scipy.
    python3 tools/site/build-dark-prints.py [--sheet file] [id...]"""
import json, re, sys
from multiprocessing import Pool
from pathlib import Path
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = Path(__file__).resolve().parents[2]; DATA = ROOT / 'site/data/recreations.json'; WHITE = np.array([244, 241, 234], np.float32)
SHOP = set(re.findall(r'"remade": "([^"]+)', (ROOT / 'garment-catalog.js').read_text()))  # only the shop has a choice of colour
SPEC = {i['id']: i for i in json.loads((ROOT / 'tools/site/recreations.json').read_text())['items']}
def grow(m, r): return cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, 5) <= r if m.any() else m
def close(m, r): n = int(r) + 3; big = grow(np.pad(m, n), r); return (cv2.distanceTransform(big.astype(np.uint8), cv2.DIST_L2, 5) > r)[n:-n, n:-n] | m

def make(row, side):
    s, tune = row[side], SPEC[row['id']].get(side, {}).get('dark', {})
    im = np.array(Image.open(ROOT / s['art'].split('?')[0].lstrip('/')).convert('RGBA')).astype(np.float32); h0, w0 = im.shape[:2]
    wide = (s['box'][2] - s['box'][0]) * .55; cm = w0 / wide / 100  # pixels to a centimetre on the shirt
    pad = int(round(cm * 1.2)); im = np.pad(im, ((pad, pad), (pad, pad), (0, 0))); rgb, a = im[..., :3], im[..., 3] / 255
    if 'crop' in tune: x0, y0, x1, y1 = [int(round(v * (w0, h0)[n % 2])) + pad for n, v in enumerate(tune['crop'])]; keep = np.zeros_like(a); keep[y0:y1, x0:x1] = 1; a = a * keep
    if s.get('sheer'):  # black ink seen on coloured cloth: take the cloth's colour out, as the shader does on white
        c = np.array([int(row['cloth'][i:i + 2], 16) for i in (1, 3, 5)], np.float32); lin = lambda v: (v / 255) ** 2.2
        ink, cl = lin(rgb), lin(c); t = np.clip((ink @ cl) / (cl @ cl), 0, 1.05)[..., None]; other = np.linalg.norm(ink - cl * t, axis=2) / (np.linalg.norm(ink, axis=2) + .03)
        k = np.clip((other - .28) / .22, 0, 1)[..., None]; k = k * k * (3 - 2 * k); rgb = 255 * (lin(WHITE) * t * (1 - k) + ink * k) ** (1 / 2.2)
    # Folds and stains of the photographed shirt that came along: pale, colourless, standing on their own.
    lab, n = nd.label(grow(a > .25, cm * .12)); cloth = np.array([int(row['cloth'][i:i + 2], 16) for i in (1, 3, 5)], np.float32); sat_cloth = np.ptp(cloth) if not s.get('sheer') else 0; lum, sat, total = rgb.mean(2), rgb.max(2) - rgb.min(2), (a > .25).sum()
    for i, box in enumerate(nd.find_objects(lab), 1):
        m = (lab[box] == i) & (a[box] > .25); size = m.sum()
        if not size: continue
        l, c = np.percentile(lum[box][m], 20), np.median(sat[box][m]); edge = box[0].start < pad * 1.6 or box[1].start < pad * 1.6 or box[0].stop > im.shape[0] - pad * 1.6 or box[1].stop > im.shape[1] - pad * 1.6
        tone = np.median(rgb[box][m], 0); like = sat_cloth > 60 and np.abs(tone / tone.max() - cloth / cloth.max()).max() < .16  # a crease of coloured cloth
        if size < cm * cm * .012 or (size < total * (.05 if edge else .012) and ((edge and like) or (l > tune.get('pale', 135 if edge else 150) and c < 60))): a[box][lab[box] == i] = 0
    solid = a > .35; base = close(solid, cm * tune.get('close', .55))
    holes, n = nd.label(~base)
    if n:
        size = np.bincount(holes.ravel()); size[holes[0, 0]] = 0; rim = np.unique(np.concatenate([holes[0], holes[-1], holes[:, 0], holes[:, -1]])); size[rim] = 0
        base |= np.isin(holes, np.flatnonzero((size > 0) & (size < cm * cm * tune.get('fill', 60))))
    base = grow(base, cm * .16).astype(np.float32); base = np.clip((cv2.GaussianBlur(base, (0, 0), max(.8, cm * .07)) - .25) * 2, 0, 1)
    out = np.dstack([rgb * a[..., None] + WHITE * (1 - a[..., None]), np.maximum(base, a * (a > .6)) * 255]).clip(0, 255).astype(np.uint8)
    ys, xs = np.where(out[..., 3] > 8); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; b = s['box']; sx, sy = (b[2] - b[0]) / w0, (b[3] - b[1]) / h0
    file = f"images/recreations/{row['id']}-{side}-dark.webp"; Image.fromarray(out[y0:y1, x0:x1]).save(ROOT / file, quality=84, method=6)
    dark = {'art': '/' + file, 'box': [round(v, 4) for v in (b[0] + (x0 - pad) * sx, b[1] + (y0 - pad) * sy, b[0] + (x1 - pad) * sx, b[1] + (y1 - pad) * sy)]}
    return dark

def job(j): return make(*j)
def main(only=(), sheet=None):
    data = json.loads(DATA.read_text()); light = lambda row: sum(int(row['cloth'][i:i + 2], 16) for i in (1, 3, 5)) / 3
    jobs = [(row, side) for row in data['items'] for side in ('front', 'back') if side in row and light(row) > 60 and row['id'] in SHOP and (not only or row['id'] in only)]
    with Pool() as pool:
        for (row, side), dark in zip(jobs, pool.map(job, jobs, chunksize=1)): row[side]['dark'] = dark
    DATA.write_text(json.dumps(data, indent=1) + '\n'); shown = [(row['id'], Image.open(ROOT / row[side]['dark']['art'][1:])) for row, side in jobs]
    if sheet:
        W = Image.new('RGB', (9 * 220, -(-len(shown) // 9) * 240), '#151619')
        for n, (_, im) in enumerate(shown): im.thumbnail((210, 230)); W.paste(im, (n % 9 * 220 + 5, n // 9 * 240 + 5), im)
        W.save(sheet)

if __name__ == '__main__':
    args = sys.argv[1:]; sheet = args.pop(args.index('--sheet') + 1) if '--sheet' in args else None; main([a for a in args if a != '--sheet'], sheet)
