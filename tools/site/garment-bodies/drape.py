"""Hangs a flat pattern on an unseen mannequin: python3 drape.py <out folder> [body ...]   (needs numba)

The garment starts as it lies on a table, two layers sewn at the seams. The mannequin starts flat between them, fills out
and lowers its arms, and the cloth settles round it. The cloth is points held at their distances in the pattern (position
based dynamics); the mannequin is one smooth shape (body, neck and arms run into each other), so cloth is never caught
between two parts of it. Writes <body>.npz: settled places, the pattern, its lines.
"""
import sys, time
from pathlib import Path
import numpy as np
from numba import njit
from scipy.interpolate import PchipInterpolator
sys.path.insert(0, str(Path(__file__).parent))
from pattern import cut, BODIES

# height, half width, half depth, forward, squareness
TORSO = np.array([(.30, .060, .078, .022, 2), (.24, .078, .098, .020, 2), (.17, .080, .100, .018, 2), (.12, .064, .080, .012, 2), (.08, .054, .058, .006, 2), (.03, .057, .058, .0, 2), (.004, .070, .060, -.006, 2), (-.020, .106, .064, -.008, 2), (-.050, .148, .074, -.006, 2.1), (-.080, .160, .090, -.002, 2.2), (-.12, .158, .102, .002, 2.3),
         (-.20, .158, .114, .008, 2.4), (-.30, .160, .110, .008, 2.4), (-.42, .150, .102, .004, 2.3), (-.55, .158, .106, 0, 2.3), (-.66, .168, .110, -.002, 2.3), (-.80, .165, .104, 0, 2.3), (-1.4, .150, .10, 0, 2.2)])[::-1].copy()
# along the arm, half width, half depth, forward
ARM = np.array([(0, .046, .054, 0), (.06, .050, .055, 0), (.16, .047, .050, 0), (.29, .041, .043, .008), (.42, .036, .038, .024), (.56, .029, .031, .044), (.64, .030, .024, .054), (.88, .028, .024, .070)])

def fine(R, n): t = np.linspace(R[0, 0], R[-1, 0], n); return np.c_[t, PchipInterpolator(R[:, 0], R[:, 1:])(t)]
TORSO, ARM = fine(TORSO, 341), fine(ARM, 73)  # even steps, no kinks
@njit(cache=True)
def row(R, t, k):
    n = len(R); u = (t - R[0, 0]) / (R[n-1, 0] - R[0, 0]) * (n - 1); u = min(max(u, 0.), n - 1.001); i = int(u); u -= i; return R[i, k] * (1 - u) + R[i+1, k] * u
@njit(cache=True)
def body(x, y, z, T, A, full, ang, slim, head):
    # torso (and head); nobody stands quite straight: the hips a little to one side, one arm a little lower
    x -= .008 * full * np.sin(min(max(-y, 0.), .9) * 4.2); z += .035 * full * x * min(max(-y, 0.), .8); lean = .03 * full if x > 0 else -.02 * full
    top = .29 if head else .10
    yy = min(y, top); a = row(T, yy, 1) * slim; d = row(T, yy, 2) * full * slim; zz = z - row(T, yy, 3) * full; p = row(T, yy, 4); fx = abs(x) / a; fz = abs(zz) / d
    f = (fx ** p + fz ** p) ** (1 / p) + 1e-9
    gx = (fx / f) ** (p - 1) / a; gz = (fz / f) ** (p - 1) / d; t = (f - 1) / ((gx * gx + gz * gz) ** .5 + 1e-9); t = max(t, -.05)
    if y > top: t = max(t, 0.) + (y - top)
    # arm
    s = abs(x) - ang[1]; ca, sa = np.cos(ang[0] + lean), np.sin(ang[0] + lean); h = y - ang[2]; u = s * ca - h * sa; v = s * sa + h * ca  # along, across
    uu = min(max(u, 0.), .88); aw = row(A, uu, 1) * slim; ad = row(A, uu, 2) * full * slim; aw = aw * (.25 + .75 * full); zz = z - row(A, uu, 3) * full
    over = u - uu; fv = abs(v) / aw; fz = abs(zz) / ad; f = (fv * fv + fz * fz + (over / aw) ** 2) ** .5 + 1e-9; gx = fv / f / aw; gz = fz / f / ad; go = abs(over) / aw / aw / f
    q = (f - 1) / ((gx * gx + gz * gz + go * go) ** .5 + 1e-9)
    k = .035 * full + .002; h = max(k - abs(t - q), 0.) / k; return min(t, q) - h * h * k * .25
@njit(cache=True, fastmath=True)
def solve(p, prev, E, L, C, w, T, A, full, ang, slim, head, gap, mu, grip):
    for i in range(len(E)):
        a, b = E[i, 0], E[i, 1]; dx, dy, dz = p[a, 0] - p[b, 0], p[a, 1] - p[b, 1], p[a, 2] - p[b, 2]; d = (dx*dx + dy*dy + dz*dz) ** .5 + 1e-12; c = (d - L[i]); s = C[i] if c > 0 else w[i]
        g = c / d * s * .5; p[a, 0] -= dx*g; p[a, 1] -= dy*g; p[a, 2] -= dz*g; p[b, 0] += dx*g; p[b, 1] += dy*g; p[b, 2] += dz*g
@njit(cache=True, fastmath=True)
def touch(p, prev, T, A, full, ang, slim, head, gap, mu):
    e = .001
    for i in range(len(p)):
        x, y, z = p[i]; d = body(x, y, z, T, A, full, ang, slim, head)
        if d < gap:
            gx = body(x+e, y, z, T, A, full, ang, slim, head) - body(x-e, y, z, T, A, full, ang, slim, head); gy = body(x, y+e, z, T, A, full, ang, slim, head) - body(x, y-e, z, T, A, full, ang, slim, head); gz = body(x, y, z+e, T, A, full, ang, slim, head) - body(x, y, z-e, T, A, full, ang, slim, head)
            n = (gx*gx + gy*gy + gz*gz) ** .5 + 1e-12; gx /= n; gy /= n; gz /= n; m = min(gap - d, .008); x += gx*m; y += gy*m; z += gz*m
            vx, vy, vz = x - prev[i, 0], y - prev[i, 1], z - prev[i, 2]; k = vx*gx + vy*gy + vz*gz; vx -= k*gx; vy -= k*gy; vz -= k*gz; v = (vx*vx + vy*vy + vz*vz) ** .5 + 1e-12; s = min(1., mu * m / v)
            p[i, 0] = x - vx*s; p[i, 1] = y - vy*s; p[i, 2] = z - vz*s
@njit(cache=True, fastmath=True)
def apart(p, flat3, r, head_, nxt):  # cloth keeps off cloth
    n = len(p); M = 1 << 16; head_[:] = -1
    for i in range(n):
        h = (int(np.floor(p[i, 0] / r)) * 73856093 ^ int(np.floor(p[i, 1] / r)) * 19349663 ^ int(np.floor(p[i, 2] / r)) * 83492791) & (M - 1); nxt[i] = head_[h]; head_[h] = i
    for i in range(n):
        cx, cy, cz = int(np.floor(p[i, 0] / r)), int(np.floor(p[i, 1] / r)), int(np.floor(p[i, 2] / r))
        for a in range(-1, 2):
            for b in range(-1, 2):
                for c in range(-1, 2):
                    j = head_[((cx+a) * 73856093 ^ (cy+b) * 19349663 ^ (cz+c) * 83492791) & (M - 1)]
                    while j >= 0:
                        if j > i:
                            dx, dy, dz = p[i, 0]-p[j, 0], p[i, 1]-p[j, 1], p[i, 2]-p[j, 2]; d2 = dx*dx + dy*dy + dz*dz
                            if d2 < r*r and d2 > 1e-14:
                                fx, fy, fz = flat3[i, 0]-flat3[j, 0], flat3[i, 1]-flat3[j, 1], flat3[i, 2]-flat3[j, 2]
                                if fx*fx + fy*fy + fz*fz > 6*r*r:
                                    d = d2 ** .5; g = (r - d) / d * .25; p[i, 0] += dx*g; p[i, 1] += dy*g; p[i, 2] += dz*g; p[j, 0] -= dx*g; p[j, 1] -= dy*g; p[j, 2] -= dz*g
                        j = nxt[j]

def cross(a, b): return a[0] * b[1] - a[1] * b[0]
def drape(name, out, step=.0075, say=True):
    C = cut(name, step); b = C['b']; f = C['faces']; slim = b.get('slim', 1.); thick = bool(b.get('thick')); t0 = time.time(); rng = np.random.default_rng(3); flat = C['flat']; tank = bool(b.get('tank'))
    # distances to keep: along every edge, and (softly) across every edge, which is what makes cloth resist folding
    edge = {}; opp = {}
    for t in range(len(f)):
        for k in range(3):
            i, j, o = f[t, k], f[t, (k+1) % 3], f[t, (k+2) % 3]; key = (min(i, j), max(i, j)); ln = np.linalg.norm(flat[t, k] - flat[t, (k+1) % 3]); edge.setdefault(key, []).append((ln, C['rib'][t], abs(flat[t, k] - flat[t, (k+1) % 3]))); opp.setdefault(key, []).append((o, flat[t, (k+2) % 3], flat[t, k], flat[t, (k+1) % 3]))
    E, L, S, W = [], [], [], []
    for key, q in edge.items():
        ln = np.mean([a[0] for a in q]); r = max(a[1] for a in q)
        if r == 1: ln *= b.get('tight', .95) if not tank else .97
        elif r: ln *= 1 - .20 * (q[0][2][0] / (q[0][0] + 1e-9)) if r == 2 else .86
        E.append(key); L.append(ln); S.append(1.); W.append(.9 if thick else .75)
    bend = .11 if thick else .02
    for key, q in opp.items():
        if len(q) != 2: continue
        (o1, a, e0, e1), (o2, c, g0, g1) = q; u = (e1 - e0) / np.linalg.norm(e1 - e0); m = abs(cross(u, a - e0)) + abs(cross((g1 - g0) / np.linalg.norm(g1 - g0), c - g0)); along = (a - e0) @ u - (c - g1) @ ((g0 - g1) / np.linalg.norm(g0 - g1)); d = np.hypot(m, along)
        E.append((o1, o2)); L.append(d); S.append(bend); W.append(bend)
    E = np.array(E, np.int64); L = np.array(L); S = np.array(S); W = np.array(W); o = rng.permutation(len(E)); E, L, S, W = E[o], L[o], S[o], W[o]
    p = np.c_[C['pts'], C['layer'] * .006].astype(float); 
    crease = sum(np.sin(p[:, :2] @ rng.normal(0, 22, 2) + rng.uniform(0, 6.3)) for _ in range(14))  # the creases it was put down with, never so deep that a layer reaches the other
    p[:, 2] += np.clip(crease * .0008, -.0025, .0025) * (C['layer'] != 0) + rng.normal(0, .0002, len(p)); prev = p.copy(); flat3 = np.c_[C['pts'], C['layer'] * .2]
    hd = np.empty(1 << 16, np.int64); nx = np.empty(len(p), np.int64); gap = .004 if thick else .003; end = np.array([np.radians(b['hang']), .158 * slim, -.092]); start = end.copy()
    if not tank:  # to begin with the arm runs down the middle of the sleeve
        Q = C['front_lines']; way = Q['way']; tip, low = Q['tip'], Q['cuff'].mean(0); corner = Q['under'][len(Q['under']) // 2]; m = (corner + tip + way * ((corner - tip) @ way)) / 2; go = (low - m) / np.linalg.norm(low - m); root = m - go * (m[0] - .165) / go[0]; start = np.array([np.arctan2(-go[1], go[0]), root[0], root[1]])
    hood = b.get('hood')
    middle = np.where((abs(C['pts'][:, 0]) < .004) & (C['pts'][:, 1] > -.35) & (C['pts'][:, 1] < .02))[0]  # the wearer keeps the neckline straight
    straps = np.where((C['pts'][:, 1] > -.03) & (tank | (abs(C['pts'][:, 0]) < b['neck'] + .03) & (C['pts'][:, 1] < .02)))[0]; keep = C['pts'][straps, 0] * (.108 * slim / ((b['neck'] + b['sh']) / 2) if tank else .92); high = C['pts'][straps, 1]  # and on both shoulders
    n = 1300; dt = 1 / 240; T, A = TORSO.copy(), ARM; last = p.copy()
    if not tank:  # fuller from the chest down, so the cloth hangs in soft folds and the print can be read
        y = -T[:, 0]; more = b.get('fill', .17) * np.clip((y - .10) / .20, 0, 1) * (np.clip((.70 - y) / .16, 0, 1) if thick else 1); T[:, 1] *= 1 + more; T[:, 2] *= 1 + more
    for s in range(n):
        t = s / n; full = .04 + .96 * min(1, t / .30) ** .8; q = np.clip((t - .20) / .40, 0, 1); q = q * q * (3 - 2 * q); ang = start + (end - start) * q
        damp = .985 if t < .8 else .96; v = (p - prev) * damp; lim = .004; m = np.linalg.norm(v, axis=1, keepdims=True); v *= np.minimum(1, lim / (m + 1e-12)); g = np.array([0, -9.81, 0.])
        if hood == 'down' and .3 < t < .6: g = np.array([0, -6., -9.])
        g = g * .2 * np.clip((t - .12) / .15, 0, 1)  # weightless until there is a body to hang on
        prev = p.copy(); p[middle, 0] *= .97; prev[middle, 0] = p[middle, 0]; p[straps, 0] += (keep - p[straps, 0]) * .1; prev[straps, 0] = p[straps, 0]
        if t < .3: p[straps, 1] += (high - p[straps, 1]) * .3; prev[straps, 1] = p[straps, 1]  # held up until there are shoulders to rest on
        p = p + v + g * dt * dt
        for it in range(5): solve(p, prev, E, L, S, W, T, A, full, ang, slim, hood == 'up', gap, .3, 0.); touch(p, prev, T, A, full, ang, slim, hood == 'up', gap, .08 if t < .5 else .5)
        if s % 2 == 0: apart(p, flat3, .0065, hd, nx)
        if say and s % 400 == 399: print(name, s + 1, round(time.time() - t0), 's moved', round(float(np.linalg.norm(p - last, axis=1).mean()) * 1000, 1), 'mm box', p.min(0).round(2), p.max(0).round(2), flush=True); last = p.copy()
    long = np.linalg.norm(p[E[:, 0]] - p[E[:, 1]], axis=1) / L; print(name, 'stretch, 1 in 100 above', np.percentile(long[S == 1], 99).round(2), 'most', long[S == 1].max().round(2), flush=True)
    np.savez_compressed(Path(out) / f'{name}.npz', p=p, flat=C['flat'], faces=f, front=C['front'], rib=C['rib'], pts=C['pts'], layer=C['layer'])
if __name__ == '__main__':
    for k in sys.argv[2:] or BODIES: drape(k, sys.argv[1])
