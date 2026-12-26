#!/usr/bin/env python3
"""Lifts the prints off the gallery's garment photos so our 3D bodies can wear them.

  python3 tools/site/build-recreations.py [--sheet folder] [id ...]

Reads tools/site/recreations.json (which photo, where the torso is), writes images/recreations/<id>-<side>.webp and
site/data/recreations.json (body, cloth colour, where each print sits on the torso, the garment's proportions).
Needs numpy, scipy and opencv. The photo is squared up to the torso, the bare cloth's colour and shading are worked out
from the cloth around the ink, and what differs from the cloth is kept as ink in its photographed colour.
"""
import json, sys
from pathlib import Path
from multiprocessing import Pool
import numpy as np, cv2
from scipy.ndimage import gaussian_filter as blur

ROOT = Path(__file__).resolve().parents[2]
SPEC = json.loads((ROOT / 'tools/site/recreations.json').read_text())['items']
PHOTOS = {i['id']: i for i in json.loads((ROOT / 'site/data/gallery.json').read_text())['items']}
OUT = ROOT / 'images/recreations'; OUT.mkdir(parents=True, exist_ok=True)
TALL = 1400
cv2.setNumThreads(0)  # before the work is split between processes, or OpenCV's own threads lock up

def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def lab(rgb): return cv2.cvtColor(np.clip(rgb, 0, 1).astype(np.float32), cv2.COLOR_RGB2LAB)

def fit(stencil, far, side):
    """The same silkscreen on another garment: turn and stretch the clean stencil until it lies on this photo's print."""
    h, w = far.shape; k = 500 / h; size = (int(w * k), 500)
    x0, y0, x1, y1 = side['print']; area = np.zeros((500, size[0]), np.uint8); area[int(y0 * 500):int(y1 * 500), int(x0 * size[0]):int(x1 * size[0])] = 255
    lo, hi = np.percentile(far, 40), np.percentile(far[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)], 96)
    target = blur(cv2.resize(np.clip((far - lo) / (hi - lo), 0, 1).astype(np.float32), size, interpolation=cv2.INTER_AREA), 1.5)
    source = blur(cv2.resize(stencil, size, interpolation=cv2.INTER_AREA), 1.5); best = None
    ys, xs = np.where(source > .3); cx, cy = xs.mean(), ys.mean(); box = side.get('at', [xs.min() / size[0], ys.min() / 500, xs.max() / size[0], ys.max() / 500])
    sx, sy = (box[2] - box[0]) * size[0] / np.ptp(xs), (box[3] - box[1]) * 500 / np.ptp(ys)
    start = np.array([[1 / sx, 0, xs.min() - box[0] * size[0] / sx], [0, 1 / sy, ys.min() - box[1] * 500 / sy], [0, 0, 1]], np.float32)
    for blurring in (15, 5):
        try: score, start = cv2.findTransformECC(target, source, start, cv2.MOTION_HOMOGRAPHY, (3, 200, 1e-6), area, blurring)
        except cv2.error: score = 0
    print('  stencil on', side['photo'], 'match', round(float(score), 3), flush=True)
    up = np.array([[stencil.shape[1] / size[0], 0, 0], [0, stencil.shape[0] / 500, 0], [0, 0, 1]]) @ start @ np.array([[size[0] / w, 0, 0], [0, 500 / h, 0], [0, 0, 1]])
    return np.clip(cv2.warpPerspective(stencil, up, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP), 0, 1)

SCREENS = {}
def lift(side, stencil=None):
    name = side['photo']; raw = cv2.imread(str(ROOT / (name if '/' in name else PHOTOS[name]['src'].split('?')[0].lstrip('/'))), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    if side.get('turn'): raw = np.rot90(raw, -side['turn'] // 90 % 4).copy()  # photographed on its side: degrees clockwise
    photo = raw[:, :, 2::-1].copy(); cut = raw[:, :, 3] if raw.shape[2] == 4 else None
    if side.get('whole'):   # a cut-out that let parts of the garment go clear: everything within its outline counts
        solid = cv2.morphologyEx((cut > .1).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((61, 61))); lines, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cut = cv2.drawContours(np.zeros_like(solid), [max(lines, key=cv2.contourArea)], -1, 1, -1).astype(np.float32)
    H, W = photo.shape[:2]
    q = np.array(side['quad'], np.float32) * [W, H]
    wide = (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2
    tall = (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2
    th, tw = TALL, int(round(TALL * wide / tall))
    M = cv2.getPerspectiveTransform(q.astype(np.float32), np.array([[0, 0], [tw, 0], [tw, th], [0, th]], np.float32))
    flat = np.clip(cv2.warpPerspective(photo, M, (tw, th), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0, 1)
    there = np.ones((th, tw), bool) if cut is None else cv2.erode(cv2.warpPerspective(cut, M, (tw, th)), np.ones((9, 9))) > .98
    x0, y0, x1, y1 = side['print']; x0, x1, y0, y1 = int(x0 * tw), int(x1 * tw), int(y0 * th), int(y1 * th)
    L = lab(flat)
    # The bare cloth: start from the commonest colour round the print, then leave out what is clearly ink and even the rest out.
    box = L[y0:y1, x0:x1][there[y0:y1, x0:x1]]
    if 'cloth' in side: base = lab(np.array([[side['cloth']]], np.float32) / 255)[0, 0]
    else:
        h, e = np.histogramdd(box, bins=(25, 32, 32), range=((0, 100), (-80, 80), (-80, 80))); i = np.unravel_index(h.argmax(), h.shape)
        c = np.array([(e[k][i[k]] + e[k][i[k] + 1]) / 2 for k in range(3)]); base = np.median(box[np.linalg.norm(box - c, axis=1) < 9], 0)
    weight = np.array([side.get('light', .75), 1, 1]); t0, t1 = side['ink']
    L[~there] = base; flat[~there] = cv2.cvtColor(np.asarray(base, np.float32)[None, None], cv2.COLOR_LAB2RGB)[0, 0]  # past the garment's edge: cloth
    tone = lab(np.array([[side['tone']]], np.float32) / 255)[0, 0] if 'tone' in side else None
    def cloth_like(px, ground, limit):  # bare cloth: close to the cloth's colour, and nearer to it than to the ink's
        d = px - ground; ok = np.linalg.norm(d * weight, axis=-1) < limit
        if tone is None: return ok
        way = (tone - ground) * weight; return ok & (((d * weight) * way).sum(-1) / (way * way).sum(-1) < .3)
    # The cloth's colour across the photo: one smooth surface (so a big solid print can't pass for cloth), then the
    # finer shading, trusted only where there is bare cloth close by. Worked out at a quarter of the size.
    small = cv2.resize(L, (tw // 4, th // 4), interpolation=cv2.INTER_AREA); sh, sw = small.shape[:2]
    yy, xx = np.mgrid[0:sh, 0:sw]; u, v = xx / sw - .5, yy / sh - .5
    P = np.stack([np.ones_like(u), u, v, u * u, u * v, v * v], 2).reshape(-1, 6)
    pad = .03; near_box = ((u + .5 > side['print'][0] - pad) & (u + .5 < side['print'][2] + pad) & (v + .5 > side['print'][1] - pad) & (v + .5 < side['print'][3] + pad)).ravel()
    flat_l = small.reshape(-1, 3); surface = np.broadcast_to(base, flat_l.shape)
    for reach in (2.2, 1.6, 1.3, 1.1):
        ok = near_box & cloth_like(flat_l, surface, t1 * reach * .8)
        A = P[ok]; coef = np.linalg.solve(A.T @ A + np.diag([0, 1, 1, 6, 6, 6]) * len(A) * .002, A.T @ flat_l[ok]); surface = P @ coef
    surface = surface.reshape(sh, sw, 3); rest = small - surface
    keep = cloth_like(small, surface, t0 * 1.15).astype(np.float32); keep = cv2.erode(keep, np.ones((3, 3)))
    for sigma in (9, 6):
        w = blur(keep, sigma); trust = np.clip((w - .25) / .45, 0, 1)
        fine = np.stack([blur(rest[..., k] * keep, sigma) / (w + 1e-4) for k in range(3)], 2) * trust[..., None]
        keep = cv2.erode(cloth_like(small, surface + fine, t0).astype(np.float32), np.ones((3, 3)))
    ground = cv2.resize((surface + fine).astype(np.float32), (tw, th), interpolation=cv2.INTER_CUBIC); keep = cv2.resize(keep, (tw, th))
    if side.get('plain'): ground = np.broadcast_to(base, L.shape).astype(np.float32)
    if tone is None: far = np.linalg.norm((L - ground) * weight, axis=2)
    else:  # one ink: how far along the way from the cloth's colour to the ink's
        way = (tone - ground) * weight; far = (((L - ground) * weight) * way).sum(2) / (way * way).sum(2); t0, t1 = side.get('ramp', (.3, .65))
    for spot in side.get('bare', []): far[int(spot[1] * th):int(spot[3] * th), int(spot[0] * tw):int(spot[2] * tw)] = 0
    far = blur(far, .7); a = np.clip((far - t0) / (t1 - t0), 0, 1); a = a if side.get('soft') else a * a * (3 - 2 * a)
    if stencil is not None:  # now that the ink's place is known, read the cloth again without it
        a = fit(stencil, far, side); bare = cv2.resize(cv2.dilate(a, np.ones((13, 13))), (sw, sh), interpolation=cv2.INTER_AREA) < .1
        ok = near_box & bare.ravel(); mid = np.median(flat_l[ok], 0); ok &= np.linalg.norm((flat_l - mid) * weight, axis=1) < 16
        A = P[ok]; coef = np.linalg.solve(A.T @ A + np.diag([0, 1, 1, 6, 6, 6]) * len(A) * .002, A.T @ flat_l[ok])
        ground = cv2.resize((P @ coef).reshape(sh, sw, 3).astype(np.float32), (tw, th)); keep = cv2.resize(ok.reshape(sh, sw).astype(np.float32), (tw, th))
    # Specks that are not part of any drawing (lint, weave) go.
    n, lbl, stat, _ = cv2.connectedComponentsWithStats((a > .35).astype(np.uint8), 8)
    small = np.isin(lbl, [k for k in range(1, n) if stat[k, 4] < side.get('speck', 0 if side.get('soft') else 60)]); a[cv2.dilate(small.astype(np.uint8), np.ones((5, 5))) > 0] = 0
    rgb_ground = cv2.cvtColor(ground.astype(np.float32), cv2.COLOR_LAB2RGB); gl = lin(np.clip(rgb_ground, 0, 1))
    inside = keep[y0:y1, x0:x1] > .9
    cloth = np.median(gl[y0:y1, x0:x1][inside], 0) if inside.any() else gl.mean((0, 1))
    # Ink in even light: divide out how the cloth's brightness changes across the photo.
    shade = gl.mean(2, keepdims=True) / cloth.mean(); ink = lin(flat) / np.clip(shade, .5, 2)
    # Edge pixels are part cloth: take the ink's colour from the solid ink beside them.
    solid = (a > .92).astype(np.float32); s = blur(solid, 2.2) + 1e-4
    near = np.stack([blur(ink[..., k] * solid, 2.2) / s for k in range(3)], 2)
    m = np.clip(a[..., None], 0, 1) ** 2 * (s[..., None] > .02) + (s[..., None] <= .02); ink = ink * m + near * (1 - m)
    if stencil is not None:  # the ink's own colour, read through the stencil and evened out
        sure = (cv2.erode(a, np.ones((3, 3))) > .9).astype(np.float32); r = side.get('even', 16)
        off = np.linalg.norm(L - ground, axis=2); sure *= off > .75 * blur(off * sure, 40) / (blur(sure, 40) + 1e-4)  # not the cloth showing between
        raw = lin(flat) / np.clip(shade, .5, 2)
        whole = (raw * sure[..., None]).sum((0, 1)) / sure.sum()  # far from any sure ink, the ink's average colour
        s = blur(sure, r); ink = np.stack([(blur(raw[..., k] * sure, r) + whole[k] * .004) / (s + .004) for k in range(3)], 2)
    if side.get('panel'):  # an all-over print has no edge to cut along: the whole printed panel, let go softly into the cloth
        a = np.zeros((th, tw), np.float32); a[y0:y1, x0:x1] = 1; a *= there; f = side['panel'] * tw
        for spot in side.get('bare', []): a[int(spot[1] * th):int(spot[3] * th), int(spot[0] * tw):int(spot[2] * tw)] = 0
        a = np.pad(a, 1); a = np.clip(cv2.distanceTransform((a > .5).astype(np.uint8), cv2.DIST_L2, 5)[1:-1, 1:-1] / f, 0, 1); a = a * a * (3 - 2 * a)
        # The photo's cloth is laid over our own: same colour where bare, so only the print shows.
        want = lin(np.array(side['dye'], np.float32) / 255) if 'dye' in side else cloth
        ink = lin(flat) * np.clip(want / np.maximum(gl, .02), .5, 2)
        # Creases are not print: a pixel that is only the bare cloth lit brighter or darker goes clear (our own cloth has
        # its own folds and light), and what is left of the print keeps its colour.
        k = np.clip((ink * want).sum(2) / (want ** 2).sum(), *side.get('folds', (.70, 1.6))); even = lab(srgb(ink / k[..., None]).astype(np.float32)); far = np.linalg.norm((even - lab(srgb(want)[None, None].astype(np.float32))) * [.8, 1, 1], axis=2)
        lo, hi = side.get('clear', (3.5, 11)); near = np.clip((blur(far, 1.1) - lo) / (hi - lo), 0, 1); near = near * near * (3 - 2 * near); near = np.maximum(near, np.minimum(1, blur(near, 5) * 1.15) * near ** .5)
        if not side.get('pale'):  # no white ink: what is lighter than the cloth is a crease catching the light
            up = lab(srgb(ink).astype(np.float32))[..., 0] - lab(srgb(want)[None, None].astype(np.float32))[0, 0, 0]; near *= 1 - np.clip((blur(up, 1.1) - 1.5) / 5, 0, 1)
        a *= near; n, lbl, stat, _ = cv2.connectedComponentsWithStats((a > .12).astype(np.uint8), 8)  # flecks standing alone at the print's edge
        if n > 1:
            size = stat[:, 4].astype(float); size[0] = 0; main = blur((lbl == size.argmax()).astype(np.float32), .05 * tw); weight = np.bincount(lbl.ravel(), a.ravel(), n) / np.maximum(stat[:, 4], 1); close = np.bincount(lbl.ravel(), main.ravel(), n) / np.maximum(stat[:, 4], 1)
            gone = (size < side.get('fleck', 2500)) & (weight < .62) & (close < .25); gone[0] = False; a[cv2.dilate(gone[lbl].astype(np.uint8), np.ones((5, 5))) > 0] = 0
    # A white piece photographed in dim or blue light is still a white piece: cloth and print are lifted together.
    L0 = lab(srgb(cloth)[None, None].astype(np.float32))[0, 0]; tint = float(np.hypot(L0[1], L0[2]))
    if 'dye' not in side and L0[0] > 74 and tint < 14:
        lift_to = np.array([max(L0[0], 93.5 if tint < 9 else 90), *(L0[1:] * (.4 if tint < 6 or L0[2] < 0 else .9))], np.float32); white = lin(np.clip(cv2.cvtColor(lift_to[None, None], cv2.COLOR_LAB2RGB)[0, 0], 0, 1)); gain = white / cloth; ink = ink * gain; cloth = white
    rgba = np.dstack([srgb(ink), a])
    crop = rgba[y0:y1, x0:x1]; whole = np.zeros_like(a); whole[y0:y1, x0:x1] = a[y0:y1, x0:x1]; ys, xs = np.where(crop[..., 3] > .3)
    if len(xs): 
        X0, X1, Y0, Y1 = max(0, xs.min() - 6), min(crop.shape[1], xs.max() + 7), max(0, ys.min() - 6), min(crop.shape[0], ys.max() + 7)
        crop = crop[Y0:Y1, X0:X1]; x0, y0 = x0 + X0, y0 + Y0
    h, w = crop.shape[:2]
    return whole, flat, crop, [round(float(v), 4) for v in (x0 / tw, y0 / th, (x0 + w) / tw, (y0 + h) / th)], cloth, tall / wide

def original(side, flat, cloth):
    """The print from the artwork itself, laid where the photo shows it and in the colours the photo shows it came out in."""
    g = cv2.imread(str(ROOT / f"images/breakthyrule/graphics/full/{side['art']}.webp"), cv2.IMREAD_UNCHANGED); k = min(1, 1800 / max(g.shape[:2])); g = cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    alpha = g[..., 3] if g.shape[2] == 4 else np.ones(g.shape[:2], np.float32); rgb = g[..., 2::-1] * alpha[..., None] + (1 - alpha[..., None]); seen = (np.clip(flat, 0, 1) * 255).astype(np.uint8)
    sift = cv2.SIFT_create(9000, contrastThreshold=.02); p, d = sift.detectAndCompute(cv2.cvtColor((rgb * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY), None); q, e = sift.detectAndCompute(cv2.cvtColor(seen, cv2.COLOR_RGB2GRAY), None)
    m = [x for x, y in cv2.BFMatcher().knnMatch(d, e, k=2) if x.distance < .78 * y.distance]
    M, ok = cv2.estimateAffine2D(np.float32([p[x.queryIdx].pt for x in m]), np.float32([q[x.trainIdx].pt for x in m]), ransacReprojThreshold=12, maxIters=5000)
    th, tw = flat.shape[:2]; big = min(2., 1 / np.sqrt(abs(np.linalg.det(M[:, :2]))) ); M2 = M * big; size = (round(tw * big), round(th * big)); put = lambda im, A, s, back: cv2.warpAffine(im, A, s, flags=cv2.INTER_AREA if big < 1.01 else cv2.INTER_CUBIC, borderValue=back)
    there = put(alpha, M, (tw, th), 0); low = lin(np.clip(put(rgb, M, (tw, th), (1, 1, 1)), 0, 1)); real = lin(flat); near = cv2.dilate((there > .1).astype(np.uint8), np.ones((9, 9))) == 0; near &= cv2.dilate((there > .1).astype(np.uint8), np.ones((121, 121))) > 0
    base = np.median(real[near], 0) if near.sum() > 500 else cloth; y = np.clip(cv2.GaussianBlur(real.astype(np.float32), (0, 0), 5) * (cloth.mean() / max(base.mean(), .02)), 0, 1)[there > .6]; x = cv2.GaussianBlur(low.astype(np.float32), (0, 0), 5)[there > .6]; X = np.c_[x, np.ones(len(x))]
    fit = np.linalg.solve(X.T @ X + np.eye(4) * len(X) * 3e-4, X.T @ y)
    high = np.clip(put(rgb, M2, size, (1, 1, 1)), 0, 1); a = np.clip(put(alpha, M2, size, 0), 0, 1); done = np.clip(lin(high) @ fit[:3] + fit[3], 0, 1)
    far = np.linalg.norm((lab(srgb(np.clip(done, 0, 1)).astype(np.float32)) - lab(srgb(cloth)[None, None].astype(np.float32))) * [.9, 1, 1], axis=2); a = a * np.clip((far - 3) / 12, 0, 1)
    ys, xs = np.where(a > .08); b = [max(0, xs.min() - 4), max(0, ys.min() - 4), min(size[0], xs.max() + 5), min(size[1], ys.max() + 5)]; print(side['art'], int(ok.sum()), 'points agree, scale', round(big, 2), 'colours', fit.round(2).tolist())
    return np.dstack([srgb(np.clip(done, 0, 1)), a])[b[1]:b[3], b[0]:b[2]], [round(float(v), 4) for v in (b[0] / size[0], b[1] / size[1], b[2] / size[0], b[3] / size[1])], big

def one(job):
    item, sheet = job
    row = {'id': item['id'], 'body': item['body'], 'photos': item['photos']}
    for name in ('front', 'back'):
        if name not in item: continue
        side = item[name]
        if 'file' in side:  # no photo to read: the picture as it is, where the box says
            art = cv2.imread(str(ROOT / side['file']), cv2.IMREAD_UNCHANGED); cv2.imwrite(str(OUT / f"{item['id']}-{name}.webp"), art, [cv2.IMWRITE_WEBP_QUALITY, 88])
            row.update({'cloth': item['cloth'], 'tall': item['tall'], name: {'art': f"/images/recreations/{item['id']}-{name}.webp", 'box': side['box']}}); continue
        _, flat, art, box, cloth, ratio = lift(side, SCREENS.get(side.get('screen')))
        big = 1
        if 'art' in side: art, box, big = original(side, flat, cloth)
        if 'cloth' not in row: row['cloth'] = '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in (np.array(side['dye']) / 255 if 'dye' in side else srgb(cloth))); row['tall'] = round(float(item.get('tall', ratio)), 3)
        bgra = (np.clip(art[..., [2, 1, 0, 3]], 0, 1) * 255).round().astype(np.uint8)
        cv2.imwrite(str(OUT / f"{item['id']}-{name}.webp"), bgra, [cv2.IMWRITE_WEBP_QUALITY, 88])
        down = side.get('shift', 0); box = [box[0], round(box[1] + down, 4), box[2], round(box[3] + down, 4)]
        row[name] = {'art': f"/images/recreations/{item['id']}-{name}.webp", 'box': box, **({'sheer': True} if side.get('sheer') else {})}
        if sheet:
            if big != 1: art = np.clip(cv2.resize(art.astype(np.float32), (round((box[2] - box[0]) * flat.shape[1]), round((box[3] - box[1]) * flat.shape[0])), interpolation=cv2.INTER_AREA), 0, 1)
            full = np.broadcast_to(srgb(cloth), flat.shape).astype(np.float32).copy(); y, x = round((box[1] - side.get('shift', 0)) * flat.shape[0]), round(box[0] * flat.shape[1])
            art = art[:full.shape[0] - y, :full.shape[1] - x]; full[y:y + art.shape[0], x:x + art.shape[1]] = art[..., :3] * art[..., 3:] + srgb(cloth) * (1 - art[..., 3:])
            pair = cv2.resize(np.hstack([flat, full]).astype(np.float32), None, fx=.4, fy=.4, interpolation=cv2.INTER_AREA)
            cv2.imwrite(str(sheet / f"{item['id']}-{name}.png"), (pair[..., ::-1] * 255).astype(np.uint8))
    return row

def main():
    args = sys.argv[1:]; sheet = None
    if '--sheet' in args: i = args.index('--sheet'); sheet = Path(args[i + 1]); del args[i:i + 2]
    file = ROOT / 'site/data/recreations.json'
    old = {i['id']: i for i in json.loads(file.read_text())['items']} if file.exists() else {}
    for i in SPEC:  # the stencils other garments borrow
        if i['id'] in {x[k]['screen'] for x in SPEC for k in ('front', 'back') if 'screen' in x.get(k, {})}: SCREENS[i['id']] = lift(i['front'])[0].astype(np.float32)
    with Pool() as pool: new = {row['id']: row for row in pool.map(one, [(i, sheet) for i in SPEC if not args or i['id'] in args], chunksize=1)}
    made = [new.get(i['id']) or old.get(i['id']) for i in SPEC]; made = [m for m in made if m]
    for row in new.values(): print(row['id'], row['cloth'], row['tall'], {k: row[k]['box'] for k in ('front', 'back') if k in row})
    file.write_text(json.dumps({'items': made}, indent=1) + '\n')
    import importlib; sys.path.insert(0, str(Path(__file__).parent)); importlib.import_module('build-dark-prints').main([r['id'] for r in new.values()] if args else ())
    # Which gallery photo has which 3D version.
    def seen(item, photo):  # a photo of the back opens on the back
        spec = next(x for x in SPEC if x['id'] == item['id']); back = spec.get('back', {}).get('photo', '-').rsplit('/', 1)[-1].rsplit('.', 1)[0].lower()
        return item['id'] + (':back' if 'front' not in spec or photo in spec.get('backs', []) or photo.lower().endswith(back) else '')
    of = {p: seen(m, p) for m in made for p in m['photos']}
    text = "// Written by tools/site/build-recreations.py: gallery photo -> its 3D version.\nwindow.btrRemade=" + json.dumps(of, indent=0) + ';\n'
    (ROOT / 'site/gallery-remade.js').write_text(text)

if __name__ == '__main__': main()
