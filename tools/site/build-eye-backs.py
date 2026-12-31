"""Garments whose photographs show nothing on the back carry the FW27 eye sun there, in a colour that belongs to the piece
(owner's choice, December 2026). The hue is taken from the front print; a piece in black, white and grey gets the eye in greys.

  python3 tools/site/build-eye-backs.py [--sheet file]      (needs Pillow and numpy; run after build-recreations.py and build-dark-prints.py)

Writes images/recreations/<id>-eye.webp (and, for tone on tone, -eye-dark.webp and -eye-light.webp for the other cloth colours) and the `back` of each
piece in site/data/recreations.json, marked `eye`. A real back print is never touched. Raise V in site/recreations.mjs afterwards."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]; DATA = ROOT / 'site/data/recreations.json'; OUT = ROOT / 'images/recreations'
# Where the eye lies on each body, in metres on the flat pattern: its top edge and its height (as on the FW27 pieces, site/featured-garment-materials.mjs).
PLACE = {'tee': (.115, .47), 'tee-boxy': (.11, .42), 'long': (.115, .46), 'long-crop': (.11, .37), 'crew': (.115, .45), 'hood': (.255, .37), 'hood-up': (.255, .37), 'tank': (.17, .38), 'tank-long': (.17, .34)}

lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
gam = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
lab = lambda rgb: np.cbrt(lin(rgb) @ M1.T) @ M2.T
rgb = lambda l: gam((l @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T)
def fit(l):  # colours a screen can show: less strong until they are
    out = rgb(l)
    for k in np.linspace(.95, 0, 20):
        bad = (out.min(-1) < -.002) | (out.max(-1) > 1.002)
        if not bad.any(): break
        t = l[bad].copy(); t[:, 1:] *= k; out[bad] = rgb(t)
    return np.clip(out, 0, 1)

eye = np.asarray(Image.open(ROOT / 'images/breakthyrule/eye-sun.webp').convert('RGBA')) / 255.
EYE, ALPHA = lab(eye[..., :3]), eye[..., 3]; CHROMA = np.hypot(EYE[..., 1], EYE[..., 2])
HUE = np.angle(((EYE[..., 1] + 1j * EYE[..., 2]) * ALPHA).sum())
def colour_of(piece):
    """(hue, tonal): the front print's main hue, or the cloth's when the print has none (None: all black, white and grey). Tonal: too close to the cloth to stand out by colour, so it must by light."""
    cloth = lab(np.array([int(piece['cloth'][i:i + 2], 16) / 255 for i in (1, 3, 5)])); own = cloth[1] + 1j * cloth[2]; dyed = abs(own) > .045; hue = None
    if piece.get('front'):
        im = np.asarray(Image.open(ROOT / piece['front']['art'].split('?')[0].lstrip('/')).convert('RGBA').resize((160, 160))) / 255.; ink = lab(im[..., :3][im[..., 3] > .6]); z = ink[:, 1] + 1j * ink[:, 2]
        if dyed: z = z[np.abs(np.angle(z / own)) > .5]  # the cloth showing through is not the print's colour
        z = z[np.abs(z) > .045]
        if len(z) > .07 * len(ink):
            bins = np.histogram(np.angle(z), 36, (-np.pi, np.pi), weights=np.abs(z))[0]; best = int(np.argmax(bins + np.roll(bins, 1) + np.roll(bins, -1))); near = np.exp(1j * ((best + .5) / 36 * 2 * np.pi - np.pi))
            hue = float(np.angle(z[np.abs(np.angle(z / near)) < .35].sum()))
    if hue is None and dyed: hue = float(np.angle(own))
    return hue, hue is None or dyed and abs(np.angle(np.exp(1j * hue) / own)) < .9
def paint(hue, tone=None):
    l = EYE.copy(); turn = 0 if hue is None else np.exp(1j * (hue - HUE)); z = (EYE[..., 1] + 1j * EYE[..., 2]) * turn * (.7 if tone else 1); l[..., 1], l[..., 2] = np.real(z), np.imag(z)
    if tone:
        L = EYE[..., 0]; lo, hi = np.percentile(L[ALPHA > .5], (3, 97)); t = np.clip((L - lo) / (hi - lo), 0, 1); l[..., 0] = .14 + .50 * t if tone == 'ink' else .55 + .42 * t
    return Image.fromarray((np.dstack([fit(l), ALPHA]) * 255 + .5).astype('uint8'), 'RGBA')

if __name__ == '__main__':
    d = json.loads(DATA.read_text()); bodies = json.loads((ROOT / 'site/data/gallery-bodies.json').read_text()); done = []
    for p in d['items']:
        if p.get('back') and not p['back'].get('eye'): continue
        body = bodies[p['body']]; top, tall = PLACE[p['body']]; wide = tall * eye.shape[1] / eye.shape[0]
        box = [round(.5 - wide / 2 / body['w'], 4), round(top / body['h'], 4), round(.5 + wide / 2 / body['w'], 4), round((top + tall) / body['h'], 4)]
        (hue, tonal) = colour_of(p); save = lambda name, im: (im.save(OUT / f"{p['id']}-{name}.webp", quality=86, method=6, alpha_quality=90), f"/images/recreations/{p['id']}-{name}.webp")[1]
        back = {'art': None, 'box': box, 'eye': True}
        if tonal:
            light = lab(np.array([int(p['cloth'][i:i + 2], 16) / 255 for i in (1, 3, 5)]))[0] > .6
            back['art'] = save('eye', paint(hue, 'ink' if light else 'pale'))
            other = {'art': save('eye-' + ('dark' if light else 'light'), paint(hue, 'pale' if light else 'ink')), 'box': box}; back['dark' if light else 'light'] = other
        else: back['art'] = save('eye', paint(hue))
        p['back'] = back; done.append((p, hue))
    DATA.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n')
    print(len(done), 'backs:', sum(h is None for _, h in done), 'in greys')
    if '--sheet' in sys.argv:
        s = Image.new('RGB', (10 * 170, -(-len(done) // 10) * 190), (40, 40, 40))
        for n, (p, h) in enumerate(done):
            t = Image.new('RGB', (166, 186), p['cloth']); at = (n % 10 * 170, n // 10 * 190)
            for k, f in enumerate([p['front']['art'] if p.get('front') else None, p['back']['art']]):
                if f: i = Image.open(ROOT / f.split('?')[0].lstrip('/')).convert('RGBA'); i.thumbnail((80, 170)); t.paste(i, (2 + 82 * k, 6), i)
            s.paste(t, at)
        s.save(sys.argv[sys.argv.index('--sheet') + 1])
