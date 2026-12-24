# The Hollow Man: the tall faceless figure of the Free World's dead city (open-world-stalker.js). Original model, made
# entirely here: its own skeleton (named as the game's shared rig, character-anim.js), a suit cut from lofted patterns
# and draped with Blender's cloth simulation, long-fingered hands, and a head with nothing on it.
#   Blender -b -P tools/enemies/build-stalker.py -- <out.glb> [preview folder]
# Colour is per vertex; alpha says what a vertex is (1 cloth, .8 shirt, .6 tie, .4 leather, .2 skin) for the page's shader.
import bpy, sys, math
import numpy as np
from mathutils import Vector, noise
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; PREVIEW = args[1] if len(args) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

V = lambda *a: np.array(a, float)
lerp = lambda a, b, t: a + (b - a) * t
def smooth(t, a=0., b=1.):
    t = np.clip((np.asarray(t, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ skeleton (metres, facing -Y, 2.72 m tall)
HIP = 1.43
SH, EL, WR = {}, {}, {}
J = {'root': (V(0, .01, HIP), None), 'spine03': (V(0, .0, 1.55), 'root'), 'spine02': (V(0, .005, 1.70), 'spine03'),
     'spine01': (V(0, .02, 1.88), 'spine02'), 'neck01': (V(0, .035, 2.17), 'spine01'), 'head': (V(0, .015, 2.36), 'neck01')}
FING = {}
for s, c in ((1, 'L'), (-1, 'R')):
    J['clavicle.' + c] = (V(s * .035, .025, 2.09), 'spine01')
    d = V(s * .42, .0, -.907); d /= np.linalg.norm(d)
    sh = V(s * .185, .025, 2.075); el = sh + d * .60; d2 = V(s * .36, -.10, -.93); d2 /= np.linalg.norm(d2); wr = el + d2 * .60
    SH[c], EL[c], WR[c] = sh, el, wr
    J['upperarm01.' + c] = (sh, 'clavicle.' + c); J['lowerarm01.' + c] = (el, 'upperarm01.' + c); J['wrist.' + c] = (wr, 'lowerarm01.' + c)
    # The hand: f along the fingers, a across the palm (towards the thumb, forwards), n out of its back.
    f = d2; a = V(0, -1, 0) - f * np.dot(V(0, -1, 0), f); a /= np.linalg.norm(a); n = np.cross(f, a) * s
    FING[c] = []
    for i, (off, base, lens) in enumerate([(.036, .125, (.088, .066, .050)), (.012, .135, (.098, .074, .054)), (-.012, .130, (.092, .070, .052)), (-.034, .118, (.072, .054, .044))]):
        spread = f + a * (off * 1.5); spread /= np.linalg.norm(spread); p = wr + f * base + a * off; pts = [p]
        for k, L in enumerate(lens):
            dd = spread - n * (.10 + .16 * k); dd /= np.linalg.norm(dd); pts.append(pts[-1] + dd * L)
        FING[c].append(('f%d' % (i + 1), pts, .0105 - .0008 * abs(i - 1)))
    td = f * .72 + a * .62 - n * .25; td /= np.linalg.norm(td); p = wr + f * .035 + a * .034; td2 = f * .93 + a * .3 - n * .2; td2 /= np.linalg.norm(td2)
    FING[c].append(('f0', [p, p + td * .068, p + td * .068 + td2 * .058, p + td * .068 + td2 * .102], .0118))
    for name, pts, r in FING[c]:
        for k in range(3): J['%s%s.%s' % (name, 'abc'[k], c)] = (pts[k], 'wrist.' + c if k == 0 else '%s%s.%s' % (name, 'abc'[k - 1], c))
    hip = V(s * .085, .012, 1.40); kn = V(s * .083, .0, .75); an = V(s * .080, .03, .085)
    J['upperleg01.' + c] = (hip, 'root'); J['lowerleg01.' + c] = (kn, 'upperleg01.' + c); J['foot.' + c] = (an, 'lowerleg01.' + c); J['toes.' + c] = (V(s * .092, -.14, .03), 'foot.' + c)
NAMES = list(J); IDX = {n: i for i, n in enumerate(NAMES)}

parts = []   # (name, verts, faces, weights[nv, nb], colour[nv,4], pin or None)
def W(n): return np.zeros((n, len(NAMES)))
def grid(rows, cols, closed=True, flip=False):
    f = []
    for r in range(rows - 1):
        for c in range(cols if closed else cols - 1):
            a, b = r * cols + c, r * cols + (c + 1) % cols; q = (a, b, b + cols, a + cols); f.append(q[::-1] if flip else q)
    return f
def interp(table, z):
    t = np.array(table, float); return [np.interp(z, t[:, 0], t[:, k]) for k in range(1, t.shape[1])]
def col(n, rgb, kind): return np.tile(np.array([*rgb, kind], float), (n, 1))
CLOTH, SHIRT, TIE, LEATHER, SKIN = 1., .8, .6, .4, .2

# ------------------------------------------------------------------ torso patterns
TORSO = [  # z, half width, half depth, centre y
    (1.18, .186, .140, .020), (1.30, .186, .138, .018), (1.42, .180, .130, .014), (1.55, .160, .116, .010), (1.66, .150, .110, .008), (1.78, .163, .118, .010),
    (1.90, .182, .126, .014), (2.00, .197, .124, .020), (2.06, .200, .112, .026), (2.10, .188, .098, .031), (2.135, .150, .083, .034), (2.165, .104, .072, .036), (2.195, .070, .066, .036)]
def torso(theta, z, off=0.):   # theta 0 at the front (-Y), growing to the figure's left (+X)
    hw, hd, cy = interp(TORSO, z); p = 2.35; c, s = np.cos(theta), np.sin(theta)
    r = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p)
    hw = hw * 1.; x = (hw + off) * r * s; y = cy - (hd + off) * r * c
    y = y + .012 * np.exp(-((z - 1.98) / .1) ** 2) * (np.cos(theta) < -.2)       # shoulder blades
    return np.stack([x, y, np.broadcast_to(z, x.shape)], -1)
def torso_weights(P):
    w = W(len(P)); z = P[:, 2]; c = [('root', 1.43), ('spine03', 1.58), ('spine02', 1.74), ('spine01', 1.96)]
    zs = [h for _, h in c]
    for i, (n, h) in enumerate(c): w[:, IDX[n]] = np.interp(z, zs, np.eye(4)[i])
    k = smooth(z, 2.12, 2.24) * .7; w *= (1 - k)[:, None]; w[:, IDX['neck01']] = k
    for s, n in ((1, 'L'), (-1, 'R')):
        k = smooth(P[:, 0] * s, .07, .19) * smooth(z, 1.90, 2.05) * .75; w *= (1 - k)[:, None]; w[:, IDX['clavicle.' + n]] += k
    # The skirt of the jacket goes a little way with each leg.
    k = smooth(-z, -1.40, -1.18) * .42; l = smooth(P[:, 0], -.09, .09); w *= (1 - k)[:, None]; w[:, IDX['upperleg01.L']] += k * l; w[:, IDX['upperleg01.R']] += k * (1 - l)
    return w

# Jacket: open in a V to the button, closed below it, cut away at the hem. The grid follows the opening, so its edge is clean.
R, C = 118, 132
zs = np.linspace(1.18, 2.185, R)
def opening(z): return np.interp(z, [1.18, 1.26, 1.36, 1.66, 1.70, 1.90, 2.05, 2.13, 2.185], [.42, .20, .055, .012, .05, .27, .44, .66, 1.15])
P = np.concatenate([torso(np.linspace(o, 2 * math.pi - o, C), z, .016 + .006 * smooth(1.42 - z, 0, .25)) for z, o in zip(zs, opening(zs))])
pin = np.concatenate([np.maximum(np.maximum(smooth(np.full(C, z), 1.98, 2.08), .85 * smooth(np.abs(np.linspace(-1, 1, C)), .93, 1.)), 0) for z in zs])
parts.append(('jacket', P, grid(R, C, False), torso_weights(P), col(len(P), (.020, .021, .025), CLOTH), pin))
# Lapels: strips laid along the opening, with a notch; and the collar behind the neck.
def lapel(sg):
    n, m = 60, 9; vs = []
    for z in np.linspace(1.67, 2.165, n):
        w = np.interp(z, [1.67, 1.75, 1.92, 2.02, 2.028, 2.05, 2.075, 2.165], [.004, .030, .066, .082, .046, .050, .062, .045]); hw = float(interp(TORSO, z)[0]); o = float(opening(z))
        for k in range(m):
            t = k / (m - 1); vs.append(torso(np.array([sg * (o - .05 + w / max(.09, hw) * t)]), z, .0185 + .0095 * math.sin(math.pi * min(1, t * .8 + .12)) - .004 * t)[0])
    return np.array(vs), grid(n, m, False, sg < 0)
for sg in (1, -1):
    P, F = lapel(sg); parts.append(('lapel', P, F, torso_weights(P), col(len(P), (.013, .013, .016), CLOTH), None))
n, m = 64, 8; vs = []
for i in range(n):
    th = lerp(.80, 2 * math.pi - .80, i / (n - 1))
    for k in range(m):
        t = k / (m - 1); back = smooth(1 - abs(i / (n - 1) * 2 - 1), 0, .35); z = 2.150 + .052 * math.sin(t * 2.2) * lerp(.55, 1, back); vs.append(torso(np.array([th]), min(z, 2.195), .030 - .012 * t + .006 * back)[0] + V(0, 0, max(0, z - 2.195)))
P = np.array(vs); parts.append(('collar', P, grid(n, m, False, True), torso_weights(P), col(len(P), (.016, .016, .020), CLOTH), None))
# Shirt front with its collar, and the tie.
n, m = 60, 36; P = np.concatenate([torso(np.linspace(-1.35, 1.35, m), z, .002) for z in np.linspace(1.55, 2.19, n)]); parts.append(('shirt', P, grid(n, m, False), torso_weights(P), col(len(P), (.50, .50, .47), SHIRT), None))
n, m = 72, 7; vs = []
for i in range(n):
    th = lerp(.10, 2 * math.pi - .10, i / (n - 1)); drop = .030 * smooth(1 - abs(math.sin(th / 2)), .55, 1.)
    for k in range(m):
        t = k / (m - 1); r = .069 + .010 * math.sin(t * math.pi) + .004 * t; vs.append(V(math.sin(th) * r, .032 - math.cos(th) * r * 1.0 - .006 * t * (math.cos(th) > 0), 2.225 - t * (.040 + drop)))
P = np.array(vs); parts.append(('shirt collar', P, grid(n, m, False), torso_weights(P), col(len(P), (.56, .56, .53), SHIRT), None))
n, m = 70, 9; vs = []
for i in range(n):
    z = lerp(2.172, 1.585, i / (n - 1)); w = np.interp(z, [1.585, 1.63, 1.9, 2.10, 2.125, 2.150, 2.172], [.002, .036, .028, .017, .021, .024, .020])
    for k in range(m):
        t = k / (m - 1) * 2 - 1; q = torso(np.array([0.]), z, .0135 + .006 * (1 - t * t) + .010 * smooth(z, 2.10, 2.13))[0]; vs.append(q + V(t * w, .05 * abs(t) ** 2 * w, 0))
P = np.array(vs); parts.append(('tie', P, grid(n, m, False, True), torso_weights(P), col(len(P), (.010, .009, .010), TIE), None))
for z in (1.665, 1.555, 1.445):   # buttons
    c0 = torso(np.array([.03]), z, .026)[0]; vs = [c0 + V(0, -.004, 0)] + [c0 + V(math.cos(a) * .0105, 0, math.sin(a) * .0105) for a in np.linspace(0, 2 * math.pi, 14, False)]
    P = np.array(vs); parts.append(('button', P, [(0, 1 + (i + 1) % 14, 1 + i) for i in range(14)], torso_weights(P), col(15, (.006, .006, .007), LEATHER), None))

# ------------------------------------------------------------------ limbs: tubes along a path
def frame_tube(path, radii, cols, flat=1., ref=V(0, -1, 0)):
    path = np.array(path); out = []; T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    for p, t, r in zip(path, T, radii):
        a = ref - t * np.dot(ref, t); a /= np.linalg.norm(a); b = np.cross(t, a); th = np.linspace(0, 2 * math.pi, cols, False)
        out.append(p + np.outer(np.cos(th) * r * flat, a) + np.outer(np.sin(th) * r, b))
    return np.concatenate(out)
def bend(a, b, c, n, soft=.08):
    L1, L2 = np.linalg.norm(b - a), np.linalg.norm(c - b); s = np.linspace(0, L1 + L2, n); p = np.array([a + (b - a) * x / L1 if x < L1 else b + (c - b) * (x - L1) / L2 for x in s])
    for _ in range(int(soft * n)): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    return p, s, L1
for s, c in ((1, 'L'), (-1, 'R')):
    n, m = 124, 44
    top = SH[c] + V(-s * .028, 0, .020); end = WR[c] + (WR[c] - EL[c]) / .60 * -.012
    path, S, L1 = bend(top, EL[c], end, n); u = S / S[-1]
    P = frame_tube(path, np.interp(u, [0, .035, .09, .2, .46, .55, .8, 1], [.030, .066, .079, .072, .056, .056, .048, .046]), m, 1.06)
    k = np.repeat(S, m); w = W(len(P)); e = smooth(k, L1 - .06, L1 + .06); top_ = 1 - smooth(k, .0, .13)
    w[:, IDX['clavicle.' + c]] = top_ * .65; w[:, IDX['upperarm01.' + c]] = (1 - e) * (1 - top_ * .65); w[:, IDX['lowerarm01.' + c]] = e
    pin = np.maximum(1 - smooth(k, .06, .16), .9 * smooth(k, S[-1] - .025, S[-1] - .005)); parts.append(('sleeve', P, grid(n, m), w, col(len(P), (.020, .021, .025), CLOTH), pin))
    # Cuff
    d = (WR[c] - EL[c]) / .60; path = [WR[c] + d * x for x in np.linspace(-.05, .012, 8)]; P = frame_tube(path, np.linspace(.0385, .036, 8), 32, 1.06); w = W(len(P)); w[:, IDX['lowerarm01.' + c]] = 1
    parts.append(('cuff', P, grid(8, 32), w, col(len(P), (.50, .50, .47), SHIRT), None))
    # Trouser leg
    n, m = 150, 48; hip, kn, an = J['upperleg01.' + c][0], J['lowerleg01.' + c][0], J['foot.' + c][0]
    path, S, L1 = bend(hip + V(-s * .004, 0, .16), kn, an + V(0, -.004, -.022), n); u = S / S[-1]
    P = frame_tube(path, np.interp(u, [0, .12, .22, .5, .58, .8, 1], [.088, .096, .092, .066, .063, .060, .066]), m, 1.12, V(0, -1, 0))
    k = np.repeat(S, m); w = W(len(P)); e = smooth(k, L1 - .08, L1 + .08); h = 1 - smooth(k, .06, .26); w[:, IDX['root']] = h; w[:, IDX['upperleg01.' + c]] = (1 - e) * (1 - h); w[:, IDX['lowerleg01.' + c]] = e
    pin = np.maximum(1 - smooth(k, .08, .2), .75 * smooth(k, S[-1] - .012, S[-1]))
    parts.append(('leg', P, grid(n, m), w, col(len(P), (.018, .019, .023), CLOTH), pin))
    # Shoe: long, narrow, polished
    n, m = 40, 28; vs = []; x0 = an[0]
    for i in range(n):
        t = i / (n - 1); y = lerp(.105, -.235, t); hw = np.interp(t, [0, .04, .12, .35, .62, .85, .96, 1], [.004, .026, .037, .034, .045, .036, .020, .003]); hh = np.interp(t, [0, .04, .15, .36, .5, .7, .9, 1], [.03, .075, .108, .112, .078, .052, .036, .014]); x = x0 + s * .012 * t
        for k in range(m):
            a = 2 * math.pi * k / m; cx, cz = math.cos(a), math.sin(a); sole = cz < -.35; vs.append(V(x + hw * np.sign(cx) * abs(cx) ** .8 * (1.05 if sole else 1), y, max(.0, hh * .5 + hh * .5 * np.sign(cz) * abs(cz) ** .75) + .002))
    P = np.array(vs); w = W(len(P)); e = smooth(-P[:, 1], .10, .16); w[:, IDX['foot.' + c]] = 1 - e; w[:, IDX['toes.' + c]] = e
    parts.append(('shoe', P, grid(n, m, True, True), w, col(len(P), (.008, .008, .009), LEATHER), None))

# ------------------------------------------------------------------ skin: neck and head, hands (joined, remeshed)
def new_object(name, P, F):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in P], [], F); me.update(); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
def read(o): return np.array([v.co for v in o.data.vertices]), [tuple(p.vertices) for p in o.data.polygons]
def ico(c, r, stretch=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1, location=(0, 0, 0)); o = bpy.context.object; P, F = read(o); bpy.data.objects.remove(o); r = np.array(r if np.ndim(r) else (r, r, r), float); return P * r + c, F
def join(chunks):
    P, F, k = [], [], 0
    for p, f in chunks: P.append(p); F += [tuple(i + k for i in q) for q in f]; k += len(p)
    return np.concatenate(P), F
def capsule(a, b, ra, rb):
    P, F = [], []; L = np.linalg.norm(b - a); d = (b - a) / L; ref = V(1, 0, 0) if abs(d[0]) < .9 else V(0, 1, 0); x = np.cross(d, ref); x /= np.linalg.norm(x); y = np.cross(d, x); m = 14; rows = []
    for t in np.linspace(-math.pi / 2, 0, 5): rows.append((a + d * math.sin(t) * ra, max(1e-5, math.cos(t) * ra)))
    for t in np.linspace(0, math.pi / 2, 5): rows.append((b + d * math.sin(t) * rb, max(1e-5, math.cos(t) * rb)))
    for c, r in rows:
        for k in range(m): an = 2 * math.pi * k / m; P.append(c + (x * math.cos(an) + y * math.sin(an)) * r)
    return np.array(P), grid(len(rows), m)
def remeshed(name, P, F, voxel, it):
    o = new_object(name, P, F); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = it; apply(o); P, F = read(o); bpy.data.objects.remove(o); return P, F
def seg(P, a, b):
    d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - (a + t[:, None] * d), axis=1)
for s, c in ((1, 'L'), (-1, 'R')):
    f = (WR[c] - EL[c]) / .60; a = V(0, -1, 0) - f * np.dot(V(0, -1, 0), f); a /= np.linalg.norm(a); ch = [capsule(WR[c] - f * .05, WR[c] + f * .03, .025, .022)]
    for name, pts, r in FING[c]:
        if name != 'f0': ch.append(capsule(WR[c] + f * .02 + a * np.dot(pts[0] - WR[c], a) * .6, pts[0], .017, .0135))
        else: ch.append(capsule(WR[c] + f * .02 + a * .010, pts[0], .018, .0135))
        for k in range(3): ch.append(capsule(pts[k], pts[k + 1], r * (1 - .14 * k) * .95, r * (1 - .14 * (k + 1)) * (.62 if k == 2 else .92)))
        for k in range(3): ch.append(ico(pts[k], r * (1.22 - .13 * k)))   # knuckles
    P, F = remeshed('hand', *join(ch), .0036, 5)
    w = W(len(P)); D = {'wrist.' + c: np.minimum(seg(P, WR[c] - f * .05, WR[c] + f * .11), np.min([seg(P, WR[c] + f * .02, q[1][0]) for q in FING[c]], axis=0))}
    for name, pts, r in FING[c]:
        for k in range(3): D['%s%s.%s' % (name, 'abc'[k], c)] = seg(P, pts[k], pts[k + 1])
    names = list(D); M = np.stack([D[q] for q in names], 1); G = np.exp(-((M - M.min(1)[:, None]) / .0045)); G /= G.sum(1)[:, None]
    for i, q in enumerate(names): w[:, IDX[q]] = G[:, i]
    # Skin: pale, greyer at the knuckles, the nails and the tips dark as if burnt.
    tip = np.min([np.linalg.norm(P - q[1][3], axis=1) for q in FING[c]], axis=0); kn = np.min([np.linalg.norm(P - q[1][k], axis=1) for q in FING[c] for k in range(3)], axis=0)
    base = np.outer(1 - .22 * np.exp(-(kn / .012) ** 2), (.50, .47, .43)); dark = smooth(.075 - tip, 0, .075)[:, None]; rgb = base * (1 - .86 * dark) + np.array([.02, .018, .02]) * dark * .86
    parts.append(('hand', P, F, w, np.concatenate([rgb, np.full((len(P), 1), SKIN)], 1), None))
# Head: an egg drawn long, brow and cheekbones under taut skin, shallow hollows where eyes would be. No features.
n, m = 120, 120; vs, shade = [], []
for i in range(n):
    ph = math.pi * i / (n - 1); 
    for k in range(m):
        th = 2 * math.pi * k / m; d = V(math.sin(ph) * math.sin(th), -math.sin(ph) * math.cos(th), math.cos(ph)); x, y, z = d; front = max(0, -y)
        sup = (abs(x) ** 2.35 + abs(y) ** 2.2 + abs(z) ** 2.35) ** (-1 / 2.3); jaw = smooth(-z, .0, .95); r = sup * V(.094 * (1 - .27 * jaw) * (1 - .05 * smooth(z, .3, 1)), .122 * (1 - .20 * jaw) * (1 + .06 * (y > 0) * max(0, z + .2)), .158)
        q = d * r; g = lambda cx, cz, sx, sz: math.exp(-((q[0] - cx) / sx) ** 2 - ((q[2] - cz) / sz) ** 2) * smooth(front, .15, .6)
        eye = g(.037, .018, .023, .021) + g(-.037, .018, .023, .021); cheek = g(.052, -.030, .022, .020) + g(-.052, -.030, .022, .020); hollow = g(.046, -.078, .020, .030) + g(-.046, -.078, .020, .030)
        brow = g(0, .050, .062, .013); nose = g(0, -.008, .0095, .030); mouth = g(0, -.088, .030, .0045); temple = math.exp(-((q[2] - .055) / .035) ** 2) * smooth(abs(x), .75, 1.)
        push = -.0145 * eye + .0060 * cheek - .0085 * hollow + .0050 * brow + .0065 * nose - .0024 * mouth - .006 * temple
        pull = .0010 * math.sin(q[0] * 210 + math.sin(q[2] * 40) * 1.2) * g(0, -.088, .055, .020)      # skin drawn tight across where a mouth would be
        vs.append(q + d * (push + pull) + V(0, -.012, 2.500)); shade.append(eye * .42 + hollow * .22 + mouth * .30 + temple * .12)
P = np.array(vs); w = W(len(P)); w[:, IDX['head']] = 1; ve = np.array([noise.noise(Vector(p * 28)) for p in P]); vein = smooth(1 - np.abs(np.array([noise.noise(Vector(p * 15 + 7)) for p in P])) * 9, 0, 1) * .10
rgb = np.outer(1 - np.clip(np.array(shade), 0, .8) - .05 * ve - vein, (.58, .555, .52)); parts.append(('head', P, grid(n, m, True, True), w, np.concatenate([rgb, np.full((len(P), 1), SKIN)], 1), None))
# Neck: thin, corded
n, m = 40, 48; vs = []
for i in range(n):
    t = i / (n - 1); z = lerp(2.13, 2.43, t); r = np.interp(t, [0, .25, .6, 1], [.064, .051, .047, .056]); cy = lerp(.036, .004, t)
    for k in range(m):
        th = 2 * math.pi * k / m; cord = .0045 * math.exp(-((abs(math.sin(th)) - lerp(.35, .85, t)) / .16) ** 2) * (math.cos(th) > -.1); vs.append(V(math.sin(th) * (r + cord), cy - math.cos(th) * (r * 1.08 + cord), z))
P = np.array(vs); w = W(len(P)); k = smooth(P[:, 2], 2.30, 2.42); w[:, IDX['neck01']] = 1 - k; w[:, IDX['head']] = k; parts.append(('neck', P, grid(n, m), w, col(len(P), (.50, .475, .44), SKIN), None))

# ------------------------------------------------------------------ drape: the cloth is a little too big and buckles into folds
def body_collider():
    ch = [];zz = np.linspace(1.16, 2.19, 60); P = np.concatenate([torso(np.linspace(0, 2 * math.pi, 64, False), z, -.004) for z in zz]); ch.append((P, grid(60, 64)))
    o = new_object('torso body', *join(ch)); obs = [o]
    for s, c in ((1, 'L'), (-1, 'R')):
        for a, b, ra, rb in ((SH[c], EL[c], .050, .041), (EL[c], WR[c], .041, .034), (J['upperleg01.' + c][0] - V(0, 0, .16), J['lowerleg01.' + c][0], .068, .050), (J['lowerleg01.' + c][0], J['foot.' + c][0], .050, .044)): obs.append(new_object('limb', *capsule(a, b, ra, rb)))
    for o in obs: m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .004; o.collision.cloth_friction = 12
    return obs
bodies = body_collider(); FR = 38; scene.frame_start = 1; scene.frame_end = FR; draped = {}
for i, (name, P, F, w, c, pin) in enumerate(parts):
    if pin is None: continue
    o = new_object('cloth %d' % i, P, F); g = o.vertex_groups.new(name='pin')
    for vi, x in enumerate(pin):
        if x > .001: g.add([vi], float(x), 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 10; s.mass = .35; s.tension_stiffness = 28; s.compression_stiffness = 28; s.shear_stiffness = 12; s.bending_stiffness = {'leg': 2., 'sleeve': 4., 'jacket': 5.}[name]
    s.tension_damping = 12; s.compression_damping = 12; s.air_damping = 3; s.vertex_group_mass = 'pin'; s.pin_stiffness = 2.; s.shrink_min = {'leg': -.06, 'sleeve': -.04, 'jacket': -.018}[name]
    m.collision_settings.distance_min = .005; m.collision_settings.collision_quality = 3; m.point_cache.frame_start = 1; m.point_cache.frame_end = FR; draped[i] = o
for fr in range(1, FR + 1): scene.frame_set(fr)
def soften(P, F, it):   # takes the sharp creases the solver leaves out of the folds, keeps the folds (Taubin)
    E = np.array(sorted({tuple(sorted((q[k], q[(k + 1) % len(q)]))) for q in F for k in range(len(q))})); n = np.bincount(E.ravel(), minlength=len(P)).astype(float)[:, None]
    count = {}
    for q in F:
        for k in range(len(q)): e = tuple(sorted((q[k], q[(k + 1) % len(q)]))); count[e] = count.get(e, 0) + 1
    edge = np.zeros(len(P), bool); edge[[v for e, k in count.items() if k == 1 for v in e]] = True
    for i in range(it * 2):
        A = np.zeros_like(P); np.add.at(A, E[:, 0], P[E[:, 1]]); np.add.at(A, E[:, 1], P[E[:, 0]]); D = A / n - P; D[edge] = 0; P = P + D * (.55 if i % 2 == 0 else -.42)
    return P
dg = bpy.context.evaluated_depsgraph_get()
for i, o in draped.items():
    me = o.evaluated_get(dg).to_mesh(); P = np.array([v.co for v in me.vertices]); name, P0, F, w, c, pin = parts[i]; P = soften(P, F, 4); d = np.linalg.norm(P - P0, axis=1); print('DRAPE', name, 'mean %.4f max %.4f' % (d.mean(), d.max())); parts[i] = (name, P, F, w, c, pin)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ------------------------------------------------------------------ one mesh, thinned, skinned
arm = bpy.data.armatures.new('Hollow Man rig'); ao = bpy.data.objects.new('Hollow Man rig', arm); scene.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; ao.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
for n, (p, par) in J.items():
    b = arm.edit_bones.new(n); b.head = p; b.tail = p + V(0, 0, .04)
    if par: b.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
KEEP = {'jacket': .45, 'sleeve': .42, 'leg': .4, 'hand': .42, 'head': .40, 'shirt': .3, 'neck': .6, 'shoe': .8}
objs = []
for name, P, F, w, c, pin in parts:
    o = new_object(name, P, F); me = o.data; at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', c.astype(np.float32).ravel())
    for j, bn in enumerate(NAMES):
        idx = np.nonzero(w[:, j] > .004)[0]
        if len(idx):
            g = o.vertex_groups.new(name=bn)
            for vi in idx: g.add([int(vi)], float(w[vi, j]), 'REPLACE')
    if KEEP.get(name, 1) < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = KEEP[name]; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    objs.append(o)
bpy.ops.object.select_all(action='DESELECT')
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); body = bpy.context.object; body.name = 'Hollow Man'
mat = bpy.data.materials.new('Hollow Man'); mat.use_nodes = True; bs = mat.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .8; at = mat.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; mat.node_tree.links.new(at.outputs['Color'], bs.inputs['Base Color'])
body.data.materials.clear(); body.data.materials.append(mat)
for p in body.data.polygons: p.material_index = 0
body.parent = ao; m = body.modifiers.new('rig', 'ARMATURE'); m.object = ao
body.data.calc_loop_triangles(); print('MESH', len(body.data.vertices), 'verts', len(body.data.loop_triangles), 'tris')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_skins=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_influence_nb=4, export_texcoords=False, export_def_bones=False)

if PREVIEW:
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 10; scene.cycles.use_denoising = False; scene.render.resolution_x, scene.render.resolution_y = 520, 900; scene.world = bpy.data.worlds.new('w'); scene.world.use_nodes = True; scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.02, .022, .028, 1)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam
    for loc, en, sz in (((-1.4, -3.6, 2.6), 160, .4), ((2.6, 1.8, 3.2), 120, .6)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); l.data.energy = en; l.data.size = sz; l.location = loc; l.rotation_euler = (Vector((0, 0, 1.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); scene.collection.objects.link(l)
    for nm, loc, at, lens in (('front', (0, -6.4, 1.5), (0, 0, 1.36), 70), ('side', (5.6, -3., 1.5), (0, 0, 1.36), 70), ('bust', (-.35, -1.9, 2.42), (0, 0, 2.25), 62), ('hand', (1.3, -1.5, 1.05), (.55, -.05, .80), 62)):
        cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = PREVIEW + '/' + nm + '.png'; bpy.ops.render.render(write_still=True)
