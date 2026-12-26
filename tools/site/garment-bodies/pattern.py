"""Flat patterns for the gallery's own garment bodies: outline -> triangles, front and back sewn at the seams.

Metres, seen from the front. y = 0 is the shoulder's highest point beside the neck, x = 0 the middle. The cloth's place
in this drawing is also its texture coordinate, so a print measured on a photo of the piece lying flat lands where it was.
"""
import numpy as np
from scipy.spatial import Delaunay

# w body width, h length, neck half width, front/back neck drop, band neckband width, sh half shoulder width, slope,
# arm armhole depth, sleeve length along the top, angle of the sleeve below level, cuff its opening. A hood carries on up from the
# neckline, front and back, sewn over the top, with a slit down the front for the face.
HOOD = np.array([[0, .345], [.075, .338], [.128, .285], [.140, .20], [.130, .10], [.108, .03]]); FACE = .285
BODIES = {
    'tee':       dict(w=.545, h=.745, neck=.088, drop=.092, back=.018, band=.021, sh=.232, slope=.05, arm=.232, sleeve=.215, angle=27, cuff=.165, hang=48, hem=.022),
    'tee-boxy':  dict(w=.60, h=.665, neck=.090, drop=.088, back=.018, band=.024, sh=.262, slope=.055, arm=.248, sleeve=.205, angle=24, cuff=.18, hang=44, hem=.022),
    'polo':      dict(w=.555, h=.735, neck=.084, drop=.078, back=.018, band=.010, sh=.234, slope=.05, arm=.238, sleeve=.215, angle=27, cuff=.158, hang=50, hem=.022, polo=1),
    'long':      dict(w=.555, h=.74, neck=.088, drop=.09, back=.018, band=.021, sh=.235, slope=.05, arm=.25, sleeve=.60, angle=56, cuff=.095, hang=58, tight=.90, hem=.022),
    # the thermal: the long sleeve in a waffle knit (waffle: drawn by the page's cloth shader) with a long ribbed cuff (cuffrib: a cuff's rib where it is not the waistband's) and no ribbed waistband
    'thermal':   dict(w=.555, h=.74, neck=.088, drop=.09, back=.018, band=.021, sh=.235, slope=.05, arm=.25, sleeve=.645, angle=56, cuff=.085, hang=58, tight=.90, hem=.022, cuffrib=.115, waffle=1),
    # the FW27 long sleeve: a little cropped, the sleeves wide and open at the wrist (no cuff)
    'long-open': dict(w=.585, h=.665, neck=.090, drop=.088, back=.018, band=.021, sh=.250, slope=.052, arm=.255, sleeve=.585, angle=55, cuff=.135, hang=58, hem=.022),
    'long-crop': dict(w=.60, h=.60, neck=.092, drop=.085, back=.018, band=.021, sh=.262, slope=.055, arm=.255, sleeve=.575, angle=54, cuff=.115, hang=59, hem=.022),
    'crew':      dict(w=.60, h=.70, neck=.092, drop=.082, back=.02, band=.026, sh=.27, slope=.06, arm=.28, sleeve=.585, angle=56, cuff=.10, hang=60, hem=.06, rib=.065, thick=1),
    'hood':      dict(w=.61, h=.72, neck=.098, drop=.095, back=.022, band=.012, sh=.275, slope=.06, arm=.285, sleeve=.59, angle=56, cuff=.10, hang=60, hem=.065, rib=.065, thick=1, hood='down', pocket=1),
    'hood-up':   dict(w=.61, h=.72, neck=.098, drop=.095, back=.022, band=.012, sh=.275, slope=.06, arm=.285, sleeve=.59, angle=56, cuff=.10, hang=60, hem=.065, rib=.065, thick=1, hood='up'),
    'tank':      dict(w=.47, h=.76, neck=.098, drop=.17, back=.10, band=.013, sh=.142, slope=.012, arm=.235, tank=1, hang=50, hem=.02),
    'tank-long': dict(w=.40, h=1.12, neck=.088, drop=.255, back=.10, band=.013, sh=.13, slope=.012, arm=.25, tank=1, hang=50, hem=.02, slim=.9),
}

def curve(p0, p1, p2, p3, n=40):
    t = np.linspace(0, 1, n)[:, None]; return (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t*t*p2 + t**3*p3
def even(line, step):  # points a step apart along a line, both ends kept
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; n = max(1, int(round(d[-1] / step)))
    s = np.linspace(0, d[-1], n + 1); return np.stack([np.interp(s, d, line[:, k]) for k in (0, 1)], 1)
def inside(p, poly):
    x, y = p[:, 0], p[:, 1]; hit = np.zeros(len(p), bool); a = poly; b = np.roll(poly, -1, 0)
    for (x0, y0), (x1, y1) in zip(a, b):
        c = (y0 > y) != (y1 > y); hit ^= c & (x < (x1 - x0) * (y - y0) / (y1 - y0 + 1e-15) + x0)
    return hit
def away(p, line):  # distance to a polyline
    a, b = line[:-1], line[1:]; ab = b - a; d = np.full(len(p), 9.)
    for q, v in zip(a, ab): t = np.clip(((p - q) @ v) / (v @ v + 1e-15), 0, 1); d = np.minimum(d, np.linalg.norm(p - q - t[:, None] * v, axis=1))
    return d

def lines(b, side):
    """The right half's lines: neck (middle out), seam lines joined to the other panel, open edges, and marks on the cloth."""
    A = np.array; drop = b['drop'] if side == 'front' else b['back']; n = b['neck']; hw = b['w'] / 2
    hps = A([n, 0.]); neck = curve(A([0, -drop]), A([n * .62, -drop]), A([n * .97, -drop * .55]), hps)
    tip = A([b['sh'], -b['slope']]); under = A([hw, -b['arm']]); hem = A([hw * b.get('flare', 1), -b['h']])
    side_line = np.array([under, hem])
    out = {'neck': neck, 'shoulder': np.array([hps, tip]), 'side': side_line, 'hem': np.array([hem, [0, -b['h'] - .006]]), 'hps': hps}
    if b.get('tank'):
        out['armhole'] = curve(tip, tip + A([-.030, -.10]), under + A([-.055, .0]), under)
    else:
        a = np.radians(b['angle']); way = A([np.cos(a), -np.sin(a)]); perp = A([-np.sin(a), -np.cos(a)])
        end = tip + way * b['sleeve']; low = end + perp * b['cuff']
        u = (tip - hps) / np.linalg.norm(tip - hps); turn = curve(tip - u * .075, tip - u * .02, tip + way * .02, tip + way * .075); out['shoulder'] = np.array([hps, turn[0]]); out['over'] = np.r_[turn, [end]]; out['tip'] = tip; tip = turn[20]; out['cuff'] = np.array([end, low])
        # the underarm seam: straight from the cuff, rounding into the side seam
        into = under + (low - under) / np.linalg.norm(low - under) * .05; down = under + A([0, -.045]); out['side'] = np.array([down, hem])
        out['under'] = np.r_[np.array([low, into]), curve(into, under * .55 + into * .45, under * .55 + down * .45, down)[1:]]
        out['armhole'] = curve(tip, tip + A([-.035, -.07]), under + A([-.045, .055]), under + A([-.004, -.012]))  # where the sleeve is sewn on
        out['way'] = way
    return out

def cut(name, step=.0075):
    b = BODIES[name]; panels = []
    for side in ('front', 'back'):
        L = lines(b, side); neck, hem = even(L['neck'], step), even(L['hem'], step)
        if b.get('tank'): loop = [neck, even(L['shoulder'], step), even(L['armhole'], step), even(L['side'], step), hem]
        else: loop = [neck, even(L['shoulder'], step), even(L['over'], step), even(L['cuff'], step), even(L['under'], step), even(L['side'], step), hem]
        if b.get('hood'): t = np.r_[HOOD, [[b['neck'], 0]]]; loop[0] = even(np.r_[curve(t[0], [.07, .345], [.142, .32], [.142, .20]), curve([.142, .20], [.142, .10], [.112, .06], t[-1])[1:]], step)
        half = np.concatenate([p[:-1] for p in loop] + [hem[-1:]]); outline = np.r_[half, (half * [-1, 1])[-2:0:-1]]
        # rows that must be edges of the mesh: under the neckband, above the ribs
        def shift(line, by): t = np.gradient(line, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12; return line + np.c_[t[:, 1], -t[:, 0]] * by
        rows = [neck, np.c_[np.zeros(200), np.linspace(-L['neck'][0][1] * 0 + L['neck'][0][1], .34, 200)]] if b.get('hood') else [shift(neck, b['band'])]
        cr = b.get('cuffrib', b.get('rib'))
        if b.get('rib'): rows.append(np.c_[np.linspace(0, b['w'], 200), np.full(200, -b['h'] + b['rib'])])
        if cr: c = L['cuff'] - L['way'] * cr; m = (c[1] - c[0]) * .6; rows.append(np.array([c[0] - m, c[1] + m]))
        fixed = [even(r, step) for r in rows]; fixed = [np.r_[r, r * [-1, 1]] for r in fixed]
        x0, y0 = outline.min(0); x1, y1 = outline.max(0); gy = np.arange(y0, y1, step * .866)
        grid = np.concatenate([np.c_[np.arange(-np.ceil(-x0 / step) * step, x1, step) + (step / 2 if k % 2 else 0), np.full(len(np.arange(-np.ceil(-x0 / step) * step, x1, step)), y)] for k, y in enumerate(gy)])
        shut = np.r_[outline, outline[:1]]; grid = grid[inside(grid, outline)]; grid = grid[away(grid, shut) > step * .62]
        kept = []
        for r in fixed:
            r = r[inside(r, outline)]; r = r[away(r, shut) > step * .55]; r = r[np.unique(np.round(r / (step * .3)).astype(int), axis=0, return_index=True)[1]]; kept.append(r)
        solid = np.concatenate(kept); d = np.min(np.linalg.norm(grid[:, None] - solid[None], axis=2), axis=1) if len(grid) * len(solid) < 6e7 else 1
        pts = np.r_[outline, solid, grid[d > step * .62]]
        tri = Delaunay(pts).simplices; mid = pts[tri].mean(1); tri = tri[inside(mid, outline)]
        e1, e2 = pts[tri[:, 1]] - pts[tri[:, 0]], pts[tri[:, 2]] - pts[tri[:, 0]]; area = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; tri = tri[abs(area) > step * step * .02]; area = area[abs(area) > step * step * .02]
        tri[area < 0] = tri[area < 0][:, ::-1]
        panels.append((pts, tri, len(outline), L))
    (fp, ft, fn, FL), (bp, bt, bn, BL) = panels
    # Weld the back's seams to the front's: outline points that coincide and are not on an open edge.
    def open_edge(L, p):
        q = np.c_[abs(p[:, 0]), p[:, 1]]; o = away(q, L['hem']) if b.get('hood') else np.minimum(away(q, L['neck']), away(q, L['hem']))
        o = np.minimum(o, away(q, L['armhole'] if b.get('tank') else L['cuff'])); return o < 1e-5
    # seam ends belong to both, so they are welded too
    ends = [FL['hps'], FL['shoulder'][-1], FL['side'][-1], FL['side'][0]] + ([] if b.get('tank') else [FL['cuff'][0], FL['cuff'][1]])
    is_end = lambda p: np.min([np.linalg.norm(np.c_[abs(p[:, 0]), p[:, 1]] - e, axis=1) for e in ends], 0) < 1e-6
    weld = np.full(len(bp), -1); cand = np.arange(fn)[~open_edge(FL, fp[:fn]) | is_end(fp[:fn])]
    for i in np.where(~open_edge(BL, bp[:bn]) | is_end(bp[:bn]))[0]:
        d = np.linalg.norm(fp[cand] - bp[i], axis=1); j = d.argmin()
        if d[j] < 1e-5: weld[i] = cand[j]
    new = np.where(weld >= 0, weld, len(fp) + np.cumsum(weld < 0) - 1); pts = np.r_[fp, bp[weld < 0]]
    layer = np.r_[np.ones(len(fp)), -np.ones((weld < 0).sum())]; layer[weld[weld >= 0]] = 0
    faces = np.r_[ft, new[bt][:, ::-1]]; flat = np.r_[fp[ft].reshape(-1, 2), bp[bt][:, ::-1].reshape(-1, 2)].reshape(-1, 3, 2); front = np.r_[np.ones(len(ft), bool), np.zeros(len(bt), bool)]
    # rib: neckband, cuffs and waistband
    mid = flat.mean(1); q = np.c_[abs(mid[:, 0]), mid[:, 1]]; near = np.where(front, away(q, FL['neck']), away(q, BL['neck']))
    rib = (near < b['band']).astype(int) * (not b.get('hood'))
    cr = b.get('cuffrib', b.get('rib'))
    if b.get('rib'): rib[(mid[:, 1] < -b['h'] + b['rib'])  & (q[:, 0] < b['w'] / 2 + .01)] = 2
    if cr: t = FL['cuff']; along = (t[0] - q) @ FL['way']; rib[(along < cr) & (q[:, 0] > b['w'] / 2 + .02)] = 3
    if b.get('hood'):  # cut the slit: what lies left of it gets points of its own
        on = np.where((abs(pts[:, 0]) < 1e-9) & (layer > 0) & (pts[:, 1] > -b['drop'] - 1e-6) & (pts[:, 1] < FACE))[0]; own = np.full(len(pts), -1); own[on] = len(pts) + np.arange(len(on)); left = front & (mid[:, 0] < 0) & (mid[:, 1] > -b['drop'])
        t = faces[left]; faces[left] = np.where(own[t] >= 0, own[t], t); pts = np.r_[pts, pts[on]]; layer = np.r_[layer, layer[on]]
        used, faces = np.unique(faces, return_inverse=True); faces = faces.reshape(-1, 3); pts, layer = pts[used], layer[used]
    return dict(b=b, pts=pts, layer=layer, faces=faces, flat=flat, front=front, rib=rib, front_lines=FL, back_lines=BL)

if __name__ == '__main__':
    import sys, cv2
    for n in sys.argv[2:] or BODIES:
        c = cut(n); im = np.full((900, 1000, 3), 255, np.uint8); S = 600
        for f in np.where(c['front'])[0]: p = (c['flat'][f] * [S, -S] + [500, 280]).astype(np.int32); cv2.fillPoly(im, [p], [(235, 235, 235), (120, 160, 255), (120, 255, 160), (255, 160, 120)][c['rib'][f]]); cv2.polylines(im, [p], True, (90, 90, 90), 1)
        e = np.sort(np.concatenate([c['faces'][:, [0, 1]], c['faces'][:, [1, 2]], c['faces'][:, [2, 0]]]), 1); u, k = np.unique(e, axis=0, return_counts=True); print(n, len(c['pts']), len(c['faces']), 'open', (k == 1).sum(), 'bad', (k > 2).sum()); cv2.imwrite(f'{sys.argv[1]}/pat-{n}.png', im)
