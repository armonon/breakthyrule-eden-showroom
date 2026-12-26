"""A draped garment (drape.py) into what the site loads: python finish.py <drapes folder> [body ...]

models/gallery/<body>.glb   the cloth: smoothed, hems folded over, how open each place is to the light (_open)
models/gallery/<body>.webp  its sewing: seams, stitches and ribs as a relief (red, green) and how deep they lie (blue)
site/data/gallery-bodies.json  what the page needs to lay a print on the cloth
The texture coordinates are the flat pattern: the front in the upper half of the picture, the back (seen from behind) below.
"""
import sys, json, struct, subprocess, math
from pathlib import Path
import numpy as np, cv2
sys.path.insert(0, str(Path(__file__).parent))
from pattern import cut, lines, BODIES, HOOD, FACE, even, away, inside
ROOT = Path(__file__).resolve().parents[3]; OUT = ROOT / 'models/gallery'; OUT.mkdir(parents=True, exist_ok=True)
SIZE = 2048

def unit(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def normals(p, f):
    n = np.zeros_like(p); fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], fn)
    return unit(n)
def edges(f): e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); return e
def soften(p, f, q, b, keep=.7):  # shallower folds where prints lie, so words can be read: depth eases towards its own average over about 5 cm
    e = np.unique(np.sort(np.r_[f[:, :2], f[:, 1:], f[:, ::2]], 1), axis=0); cnt = np.zeros(len(p)); np.add.at(cnt, e[:, 0], 1); np.add.at(cnt, e[:, 1], 1); low = p[:, 2].copy()
    for _ in range(90):
        a = np.zeros(len(p)); np.add.at(a, e[:, 0], low[e[:, 1]]); np.add.at(a, e[:, 1], low[e[:, 0]]); low += .6 * (a / np.maximum(cnt, 1) - low)
    w = np.clip((b['w'] / 2 - .015 - abs(q[:, 0])) / .06, 0, 1) * np.clip((-q[:, 1] - .10) / .08, 0, 1); w = w * w * (3 - 2 * w); p = p.copy(); p[:, 2] += w * (1 - keep) * (low - p[:, 2]); return p
def smooth(p, f, rounds=10):  # takes off the simulation's grain, keeps the folds (Taubin)
    e = np.unique(np.sort(edges(f), 1), axis=0); n = len(p); deg = np.bincount(e.ravel(), minlength=n)[:, None]
    u, c = np.unique(np.sort(edges(f), 1), axis=0, return_counts=True); rim = np.zeros(n, bool); rim[u[c == 1].ravel()] = True; re = u[c == 1]; rd = np.bincount(re.ravel(), minlength=n)[:, None]
    for _ in range(rounds):
        for k in (.55, -.57):
            s = np.zeros_like(p); np.add.at(s, e[:, 0], p[e[:, 1]]); np.add.at(s, e[:, 1], p[e[:, 0]]); q = s / deg
            s = np.zeros_like(p); np.add.at(s, re[:, 0], p[re[:, 1]]); np.add.at(s, re[:, 1], p[re[:, 0]]); q[rim] = (s / np.maximum(rd, 1))[rim]; p = p + (q - p) * k
    return p
def openness(p, n, tris, rays=72, reach=.45):
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    t = BVHTree.FromPolygons(p.tolist(), tris.tolist()); rng = np.random.default_rng(4); i = np.arange(rays) + .5; r = np.sqrt(i / rays); a = i * 2.39996
    local = np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - i / rays)]; ref = np.where(abs(n[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); u = unit(np.cross(ref, n)); w = np.cross(n, u); o = p + n * .003; out = np.ones(len(p))
    for k in range(len(p)):
        s = o[k]; d = local[:, :1] * u[k] + local[:, 1:2] * w[k] + local[:, 2:] * n[k]; lost = 0.
        for q in d:
            h = t.ray_cast(Vector(s), Vector(q), reach)[3]
            if h is not None: lost += 1 - .55 * h / reach
        out[k] = 1 - lost / rays
    return out

class Sheet:
    """The sewing, painted on the flat pattern."""
    def __init__(s, b):
        L = lines(b, 'front'); s.b = b; s.half = max(b['w'] / 2, 0 if b.get('tank') else L['over'][-1][0]) + .012; s.high = HOOD[0][1] + .012 if b.get('hood') else .02; low = max(b['h'] + .006, 0 if b.get('tank') else -L['cuff'][1][1]) + .012; s.tall = low + s.high
        s.k = min(SIZE / (2 * s.half), SIZE / 2 / s.tall); s.half = SIZE / 2 / s.k; s.tall = SIZE / 2 / s.k; s.h = np.zeros((SIZE, SIZE), np.float32); s.deep = np.zeros((SIZE, SIZE), np.float32); s.off = 0
    def uv(s, xy, back): x = np.where(back, -xy[..., 0], xy[..., 0]); return np.stack([(x + s.half) / (2 * s.half), ((s.high - xy[..., 1]) / s.tall + back) / 2], -1)
    def px(s, line, off): return np.stack([(line[:, 0] + s.half) * s.k, (s.high - line[:, 1]) * s.k + off], 1)
    def dist(s, line, off):  # metres to a line, in this half of the picture
        m = np.full((SIZE // 2, SIZE), 255, np.uint8); q = s.px(line, 0); cv2.polylines(m, [np.round(q * 16).astype(np.int32)], False, 0, 1, cv2.LINE_8, 4); return cv2.distanceTransform(m, cv2.DIST_L2, 5) / s.k
    def seam(s, line, off, width=.0016, deep=1.):
        for l in (line, line * [-1, 1]):
            g = np.exp(-(s.dist(l, off) / width) ** 2); w = np.exp(-(s.dist(l, off) / (width * 4)) ** 2); v = slice(off, off + SIZE // 2); s.h[v] += -.9 * deep * g + .35 * deep * w; s.deep[v] = np.maximum(s.deep[v], g * deep * .9)
    def stitch(s, line, off, long=.0030, gap=.0011, both=True):
        ss = 4; lay = np.zeros((SIZE // 2 * 2, SIZE * 2), np.uint8)
        for l in ((line, line * [-1, 1]) if both else (line,)):
            d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]; at = np.arange(0, d[-1] - long, long + gap); a, z = [np.stack([np.interp(t, d, l[:, k]) for k in (0, 1)], 1) for t in (at, at + long)]
            for p, q in zip(s.px(a, 0) * 2, s.px(z, 0) * 2): cv2.line(lay, tuple(np.round(p * 16).astype(int)), tuple(np.round(q * 16).astype(int)), 255, max(1, round(.0009 * s.k * 2)), cv2.LINE_AA, 4)
            g = np.exp(-(s.dist(l, off) / .0016) ** 2); s.h[off:off + SIZE // 2] -= .45 * g; s.deep[off:off + SIZE // 2] = np.maximum(s.deep[off:off + SIZE // 2], g * .35)
        m = cv2.resize(lay, (SIZE, SIZE // 2), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; s.h[off:off + SIZE // 2] += m * .9; s.deep[off:off + SIZE // 2] *= 1 - m * .8
    def grid(s): y, x = np.mgrid[0:SIZE // 2, 0:SIZE]; return (x + .5) / s.k - s.half, s.high - (y + .5) / s.k
    def ribs(s, where, along, off, pitch=.0026, high=.8):
        w = np.abs(np.sin(along * np.pi / pitch)) ** .7; v = s.h[off:off + SIZE // 2]; v[where] += (high * (w - .6))[where]; d = s.deep[off:off + SIZE // 2]; d[where] = np.maximum(d, (1 - w) ** 2 * .55)[where]
    def save(s, file, quality=90):
        h = cv2.GaussianBlur(s.h, (0, 0), .6); gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8; k = 1.6
        n = unit(np.stack([-gx * k, gy * k, np.ones_like(gx)], 2)); im = np.stack([1 - np.clip(s.deep, 0, 1), n[..., 1] * .5 + .5, n[..., 0] * .5 + .5], 2)  # b, g, r
        cv2.imwrite(str(file), (im * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, quality])

def shift(line, by): t = unit(np.gradient(line, axis=0)); return line + np.c_[t[:, 1], -t[:, 0]] * by
def pocket(b): y = -b['h'] + b['rib']; return np.array([[.168, y], [.168, y + .065], [.112, y + .205], [0, y + .205]])
def sew(b, name):
    s = Sheet(b); X, Y = s.grid(); ax = abs(X)
    for side, off in (('front', 0), ('back', SIZE // 2)):
        L = lines(b, side); neck = L['neck']; band = shift(neck, b['band']); y0 = -b['h']
        if b.get('hood'):
            s.seam(neck, off, .0018); s.stitch(shift(neck, .005), off)
            if side == 'front': s.stitch(np.array([[.024, -b['drop'] + .012], [.024, FACE - .01], [.012, FACE + .018], [0, FACE + .022]]), off); s.seam(np.array([[0, FACE], [0, HOOD[0][1]]]), off, .0014, .8)
            else: s.seam(np.array([[0, -b['back']], [0, HOOD[0][1]]]), off, .0014, .8)
            if side == 'front' and b.get('pocket'):
                k = pocket(b); s.seam(k, off, .0014, .8); s.stitch(k + (k.mean(0) - k) * [.045, .03], off); s.stitch(k + (k.mean(0) - k) * [.10, .07], off)
        else: s.seam(band, off, .0013); s.stitch(shift(neck, b['band'] + .0028), off)
        near = np.minimum(s.dist(neck, off), s.dist(neck * [-1, 1], off)); b.get('hood') or s.ribs(near < b['band'] - .001, np.arctan2(ax, Y + .02) * (b['neck'] + .02), off, .0034, .6)
        s.seam(L['shoulder'], off, .0014, .8); s.seam(L['side'], off, .0014, .6)
        if b.get('tank'):
            arm = shift(L['armhole'], b['band']); s.seam(arm, off, .0012, .7); s.stitch(shift(L['armhole'], b['band'] * .5), off)
            s.ribs(np.ones_like(X, bool), X, off, .0036, .5)
        else:
            s.seam(L['armhole'], off, .0016); s.stitch(shift(L['armhole'], .0045), off)
            cr = b.get('cuffrib', b.get('rib'))
            if cr:
                c = L['cuff'] - L['way'] * cr; s.seam(c, off, .0017); s.stitch(c - L['way'] * .004, off)
                along = (ax - L['cuff'][0][0]) * L['way'][0] + (Y - L['cuff'][0][1]) * L['way'][1]; across = (ax - L['cuff'][0][0]) * L['way'][1] - (Y - L['cuff'][0][1]) * L['way'][0]
                s.ribs((along > -cr + .001) & (ax > b['w'] / 2 + .015), across, off, .0036)
            elif not b.get('polo'):
                for q in (.018, .0215): s.stitch(L['cuff'] - L['way'] * q, off)
                s.seam(L['cuff'] - L['way'] * .024, off, .003, .3)
        if b.get('polo'):  # ribbed bands on the sleeves; in front the placket's edge and stitches, and the collar's ribs in the empty corners
            c = L['cuff'] - L['way'] * .024; s.seam(c, off, .0015); s.stitch(c - L['way'] * .003, off); along = (ax - L['cuff'][0][0]) * L['way'][0] + (Y - L['cuff'][0][1]) * L['way'][1]; across = (ax - L['cuff'][0][0]) * L['way'][1] - (Y - L['cuff'][0][1]) * L['way'][0]
            s.ribs((along > -.023) & (ax > b['w'] / 2 + .004), across, off, .0030, .6)
            if side == 'front':
                k = placket(b); s.seam(k, off, .0013, .9); s.stitch(k * [.80, 1] + [0, .003], off); y1 = -b['drop'] - PLACKET[1]; s.stitch(np.array([[0, y1 + .022], [PLACKET[0] * .8, y1 + .022]]), off)
                x0, yc = patches(b); s.ribs((ax > x0 - .004) & (ax < x0 + .106) & (Y < yc + .008) & (Y > yc - .30), Y, off, .0030, .55); edge = np.array([[x0 + .0985, yc + .004], [x0 + .0985, yc - .30]]); s.seam(edge, off, .0011, .5)
        if b.get('rib') and not b.get('tank'):
            r = np.array([[0, y0 + b['rib']], [b['w'] / 2, y0 + b['rib']]]); s.seam(r, off, .0017); s.stitch(r + [0, .004], off); s.ribs((Y < y0 + b['rib'] - .001) & (ax < b['w'] / 2 + .01), X, off, .0036)
        else:
            for q in (.018, .0215): s.stitch(L['hem'] + [0, q], off)
            s.seam(L['hem'] + [0, .024], off, .003, .3)
    s.save(OUT / f'{name}.webp', 83 if b.get('polo') else 90); return s  # a polo's ribbed collar is dense: 83 keeps it under 500 KB

PLACKET = (.0175, .150)  # a polo's: half its width, how far it runs down from the neck
def placket(b): w, long = PLACKET; y = -b['drop']; return np.array([[w, y + .004], [w, y - long], [0, y - long]])
def patches(b):  # where a polo's collar lies in the picture: the empty corners under the front's sleeves, one for each half (metres; along the neck is down)
    return b['w'] / 2 + .012, -.40
def collar(p, n, f, z, b, s):
    """A polo's knitted collar and its buttons, built on the draped neck: points, normals, picture places, triangles, and how dark the button holes are."""
    from scipy.interpolate import CubicSpline
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    tree = BVHTree.FromPolygons(p.tolist(), f.tolist())
    w = np.sort(edges(f), 1); k, c = np.unique(w, axis=0, return_counts=True); nxt = {}
    for i, j in k[c == 1]: nxt.setdefault(i, []).append(j); nxt.setdefault(j, []).append(i)
    loops, left = [], set(nxt)
    while left:
        a = left.pop(); loop = [a]
        while True:
            go = [j for j in nxt[loop[-1]] if j in left]
            if not go: break
            left.discard(go[0]); loop.append(go[0])
        loops.append(loop)
    loop = max(loops, key=lambda l: p[l][:, 1].mean() - 9 * (len(l) < 20)); mid = min(loop, key=lambda i: abs(p[i, 0]) - (p[i, 2] > 0)); at = loop.index(mid); loop = loop[at:] + loop[:at]
    if p[loop[3], 0] < 0: loop = [loop[0]] + loop[:0:-1]
    ring = p[loop + loop[:1]]; nn = n[loop + loop[:1]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]; whole = d[-1]
    def ease(a, by):  # the ring without the simulation's small bumps
        for _ in range(by): a = np.r_[a[:1], (a[:-2] + a[1:-1] * 2 + a[2:]) / 4, a[-1:]]
        return a
    t = np.linspace(.0012, whole - .0012, 201); seam = ease(np.stack([np.interp(t, d, ring[:, q]) for q in range(3)], 1), 14); out = unit(ease(np.stack([np.interp(t, d, nn[:, q]) for q in range(3)], 1), 30))
    run = unit(np.gradient(seam, axis=0)); down = np.cross(out, run); centre = seam.mean(0); down *= np.sign(((seam - centre) * down).sum(1, keepdims=True)); down = unit(ease(down, 20))  # along the cloth, away from the neck
    e = np.minimum(t, whole - t); side = np.where(t < whole / 2, 1., -1.); near = np.clip(1 - e / .085, 0, 1); near = near * near * (3 - 2 * near)
    inward = -down * .55 + np.array([0, .85, 0]); inward = unit(inward - run * (inward * run).sum(1, keepdims=True))
    stand = .026 - .012 * near; fold = seam + inward * stand[:, None]                            # lower in front, where it lies open
    lean = np.radians(34) * np.clip(1 - e / .055, 0, 1) ** 1.3; away_ = down * np.cos(lean)[:, None] + run * (side * np.sin(lean))[:, None]
    reach = .040 + .030 * np.clip(1 - e / .075, 0, 1) ** 1.2                                     # longest at the points
    M = 34; T = np.linspace(0, 1, M); line = np.zeros((len(t), M, 3))
    for i in range(len(t)):
        q = seam[i] + away_[i] * reach[i]; hit = tree.ray_cast(Vector(q + out[i] * .06), Vector(-out[i]), .2)[0]; foot = (np.array(hit) if hit is not None else q) + out[i] * .0042
        top = fold[i]; swell = out[i] * .0065 + inward[i] * .001
        pts = [seam[i] - out[i] * .001, seam[i] * .5 + top * .5 - out[i] * .0005, top, top + out[i] * .0045 + down[i] * .0015, top * .62 + foot * .38 + swell, top * .28 + foot * .72 + swell * .62, foot]
        pts = np.array(pts); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; line[i] = CubicSpline(l / l[-1], pts)(T)
    for _ in range(3):                                                                           # nowhere inside the shirt, then eased along the neck
        for i in range(len(t)):
            for j in range(M // 2, M):
                o = line[i, j] + out[i] * .05; hit = tree.ray_cast(Vector(o), Vector(-out[i]), .049)
                if hit[3] is not None: line[i, j] = o - out[i] * (hit[3] - .0034)
        line[1:-1] = (line[:-2] + line[1:-1] * 2 + line[2:]) / 4
    R = len(t); idx = np.arange(R * M).reshape(R, M); a, bb, cc, dd = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(); one = np.r_[np.c_[a, bb, cc], np.c_[cc, bb, dd]]
    L = line.reshape(-1, 3); nl = normals(L, one)
    if (nl.reshape(R, M, 3)[:, -4:] * out[:, None]).sum() < 0: one = one[:, ::-1]; nl = -nl
    thick = .0013 * np.ones(R * M); P = np.r_[L + nl * thick[:, None], L - nl * thick[:, None]]; tri = [one, one[:, ::-1] + R * M]
    rim = np.r_[idx[0], idx[1:, -1], idx[-1, -2::-1]]; x, y = rim[:-1], rim[1:]; strip = np.r_[np.c_[x, y, x + R * M], np.c_[y, y + R * M, x + R * M]]
    fn = np.cross(P[strip[:, 1]] - P[strip[:, 0]], P[strip[:, 2]] - P[strip[:, 0]]).mean(0); mids = P[strip].mean(1); want = mids - np.repeat(L[idx[:, M // 2]].mean(0)[None], len(mids), 0)
    probe = np.cross(P[strip[:, 1]] - P[strip[:, 0]], P[strip[:, 2]] - P[strip[:, 0]]); strip = strip if (probe * want).sum() > 0 else strip[:, ::-1]; tri.append(strip); tri = np.concatenate(tri)
    x0, y0 = patches(b); across = np.linspace(0, .103, M); U = np.zeros((R, M, 2)); U[..., 0] = (x0 + across)[None] * side[:, None]; U[..., 1] = (y0 - e)[:, None]; U = np.r_[U.reshape(-1, 2), U.reshape(-1, 2)]
    dark = np.ones(len(P)); base = len(P); Ps, Us, Ts, Ds = [P], [U], [tri], [dark]
    for drop in (.020, .066, .112):                                                              # the buttons, down the placket
        y = p[loop[0], 1] - drop; hit = tree.ray_cast(Vector((float(seam[0, 0] + seam[-1, 0]) / 2, y, .5)), Vector((0, 0, -1)), 1.); c0, up = np.array(hit[0]), np.array(hit[1]); up = up * np.sign(up[2]); u = unit(np.cross([0, 1., 0], up)); v = np.cross(up, u)
        rings = [(.0058, -.001), (.0058, .0011), (.0054, .0018), (.0046, .0018), (.0041, .0012), (.0, .0012)]; g = 28; q = np.concatenate([[c0 + (u * np.cos(a) + v * np.sin(a)) * rr + up * hh for a in np.arange(g) * 2 * np.pi / g] for rr, hh in rings]); tt = []
        for i in range(len(rings) - 1):
            for m in range(g): A, B, C, D = i * g + m, i * g + (m + 1) % g, (i + 1) * g + m, (i + 1) * g + (m + 1) % g; tt += [[A, B, C], [B, D, C]]
        ex = np.ones(len(q)); ex[4 * g:5 * g] = .8; tt = np.array(tt)
        for hx, hy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            h0 = len(q); q = np.r_[q, [c0 + u * (hx * .0013 + .00055 * np.cos(a)) + v * (hy * .0013 + .00055 * np.sin(a)) + up * .00135 for a in np.arange(8) * np.pi / 4]]; ex = np.r_[ex, np.zeros(8)]; tt = np.r_[tt, [[h0, h0 + m, h0 + m + 1] for m in range(1, 7)]]
        Ps.append(q); Us.append(np.repeat([[x0 + .055, y0 + .012]], len(q), 0) + (q - c0)[:, :2] * .3); Ts.append(tt + base); Ds.append(ex); base += len(q)
    P, U, tri, dark = np.concatenate(Ps), np.concatenate(Us), np.concatenate(Ts), np.concatenate(Ds)
    return P, normals(P, tri), s.uv(U, np.zeros(len(U), bool)), tri, dark

def glb(file, data, idx, name):
    blob, views, acc = b'', [], []; attr = {}
    for key, a in data.items():
        a = np.asarray(a, np.float32); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, 'target': 34962}); d = {'bufferView': len(views) - 1, 'componentType': 5126, 'count': len(a), 'type': {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[a.shape[1]]}
        if key == 'POSITION': d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        attr[key] = len(acc); acc.append(d); blob += a.tobytes()
    i = np.asarray(idx, np.uint32).ravel(); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': i.nbytes, 'target': 34963}); acc.append({'bufferView': len(views) - 1, 'componentType': 5125, 'count': len(i), 'type': 'SCALAR'}); blob += i.tobytes()
    j = {'asset': {'version': '2.0', 'generator': 'garment-bodies'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': name}], 'materials': [{'name': 'Cloth', 'doubleSided': True, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .9}}],
         'meshes': [{'name': name, 'primitives': [{'attributes': attr, 'indices': len(acc) - 1, 'material': 0}]}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
    t = json.dumps(j).encode(); t += b' ' * (-len(t) % 4); blob += b'\0' * (-len(blob) % 4); file.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + blob)

def finish(name, src):
    z = np.load(src / f'{name}.npz'); b = BODIES[name]; f = z['faces']; C = z; p = smooth(z['p'].astype(float), f)
    if not b.get('tank'): p = soften(p, f, z['pts'], b)
    n = normals(p, f)
    if b.get('pocket'):  # the pocket is a second layer of cloth on the front
        k = pocket(b); k = np.r_[k, k[::-1] * [-1, 1]]; q = C['pts']; from_edge = away(q, np.r_[k, k[:1]]); on = (z['layer'] > 0) & inside(q, k); p[on] += n[on] * (.0045 * np.clip(from_edge[on] / .006, 0, 1))[:, None]; n = normals(p, f)
    if b.get('polo'):  # the placket is a second layer, and the collar shades what lies under it
        k = placket(b); k = np.r_[k, k[::-1] * [-1, 1]]; q = C['pts']; from_edge = away(q, np.r_[k, k[:1]]); on = np.zeros(len(p), bool); on[np.unique(f[z['front']])] = True; on &= inside(q, k); p[on] += n[on] * (.0026 * np.clip(from_edge[on] / .004, 0, 1))[:, None]; n = normals(p, f)
    s = sew(b, name); extra = collar(p, n, f, z, b, s) if b.get('polo') else None
    if extra: cp, cn, cu, ct, cd = extra; op = openness(np.r_[p, cp], np.r_[n, cn], np.r_[f, ct + len(p)]); co = op[len(p):] * cd; op = op[:len(p)]
    else: op = openness(p, n, f)
    # split front from back where they are sewn: each has its own place in the picture
    key = f * 2 + (~z['front'])[:, None]; u, first, inv = np.unique(key.ravel(), return_index=True, return_inverse=True); src_v = u // 2; uv = s.uv(z['flat'].reshape(-1, 2)[first], (u % 2).astype(bool)); idx = inv.reshape(-1, 3)
    P, N, O = p[src_v], n[src_v], op[src_v][:, None]
    # open edges: the cloth folded over inside
    e = edges(idx); w = edges(f); k, c = np.unique(np.sort(w, 1), axis=0, return_counts=True); single = set(map(tuple, k[c == 1])); rim = [i for i, q in enumerate(np.sort(w, 1)) if tuple(q) in single]; re = e[rim]; rv = np.unique(re)
    centre = np.zeros_like(P); cnt = np.zeros(len(P)); mid = P[idx].mean(1)
    for q in range(3): np.add.at(centre, idx[:, q], mid); np.add.at(cnt, idx[:, q], 1)
    tan = np.zeros_like(P); np.add.at(tan, re[:, 0], P[re[:, 1]] - P[re[:, 0]]); np.add.at(tan, re[:, 1], P[re[:, 1]] - P[re[:, 0]]); tan = unit(tan)
    inn = centre / np.maximum(cnt, 1)[:, None] - P; inn -= tan * (inn * tan).sum(1, keepdims=True); inn -= N * (inn * N).sum(1, keepdims=True); inn = unit(inn); T = .0032 if b.get('thick') else .0021
    rings = [(P - N * T * .15, N * .7 - inn * .7), (P - N * T * .5 - inn * T * .45, -inn), (P - N * T, -N * .8 - inn * .6), (P - N * T * 1.5 + inn * .006, -N)]; at = {v: i for i, v in enumerate(rv)}; base = len(P); m = len(rv); allP, allN, allU, allO = [P], [N], [uv], [O]; tri = [idx]
    for i, (q, nn) in enumerate(rings): allP.append(q[rv]); allN.append(unit(nn[rv])); allU.append(uv[rv]); allO.append(O[rv] * [1, 1, .7, .45][i])
    look = np.vectorize(at.get); a, c = look(re[:, 0]), look(re[:, 1]); prev = (re[:, 0], re[:, 1])
    for i in range(4): x, y = base + i * m + a, base + i * m + c; tri += [np.c_[prev[1], prev[0], x], np.c_[prev[1], x, y]]; prev = (x, y)
    P, N, U, O, I = np.concatenate(allP), np.concatenate(allN), np.concatenate(allU), np.concatenate(allO), np.concatenate(tri)
    if extra: I = np.r_[I, ct + len(P)]; P, N, U, O = np.r_[P, cp], np.r_[N, cn], np.r_[U, cu], np.r_[O, co[:, None]]
    raw = src / f'{name}.raw.glb'; glb(raw, {'POSITION': P, 'NORMAL': N, 'TEXCOORD_0': U, '_OPEN': O}, I, name)
    tool = str(ROOT / 'node_modules/.bin/gltf-transform'); subprocess.run([tool, 'meshopt', str(raw), str(OUT / f'{name}.glb'), '--level', 'medium'], check=True, stdout=subprocess.DEVNULL)
    print(name, len(P), 'points', (OUT / f'{name}.glb').stat().st_size // 1024, 'KB +', (OUT / f'{name}.webp').stat().st_size // 1024, 'KB sewing', flush=True)
    return {'url': f'/models/gallery/{name}.glb', 'sewing': f'/models/gallery/{name}.webp', 'w': b['w'], 'h': b['h'], 'half': round(s.half, 5), 'high': s.high, 'tall': round(s.tall, 5), **({'thick': True} if b.get('thick') else {}), **({'ribbed': True} if b.get('tank') else {}), **({'waffle': True} if b.get('waffle') else {})}

if __name__ == '__main__':
    src = Path(sys.argv[1]); names = sys.argv[2:] or [n for n in BODIES if (src / f'{n}.npz').exists()]; file = ROOT / 'site/data/gallery-bodies.json'; old = json.loads(file.read_text()) if file.exists() else {}
    for n in names: old[n] = finish(n, src)
    file.write_text(json.dumps(old, indent=1) + '\n')
