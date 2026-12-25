"""Hangs a flat pattern on an unseen mannequin with Blender's cloth: python drape.py <body> <out folder> [frames]

The garment starts as it lies on a table, two layers sewn at the seams; the mannequin starts flat between them, fills out
and lowers its arms, and the cloth settles round it. Writes <body>.npz (settled places, the pattern, its lines).
"""
import sys, time, math
from pathlib import Path
import numpy as np, bpy
sys.path.insert(0, str(Path(__file__).parent))
from pattern import cut

def mesh(name, verts, faces):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(verts).tolist(), [], [tuple(int(i) for i in f) for f in faces]); m.update(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def loft(rows, n=40):  # rows: height, half width, half depth, forward, squareness; along -y
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); v, f = [], []
    ys = [r[0] for r in rows]; fine = np.arange(max(ys), min(ys) - 1e-6, -.012); R = np.array(rows)[::-1]
    for y in fine:
        _, a, d, z, p = [np.interp(y, R[:, 0], R[:, k]) for k in range(5)]; c, s = np.cos(t), np.sin(t)
        v += np.c_[a * np.sign(c) * abs(c) ** (2 / p), np.full(n, y), z + d * np.sign(s) * abs(s) ** (2 / p)].tolist()
    k = len(fine)
    for i in range(k - 1):
        for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    f.append(tuple(range(n - 1, -1, -1))); f.append(tuple((k - 1) * n + j for j in range(n))); return np.array(v), f
TORSO = [(.10, .054, .056, .005, 2), (.03, .057, .058, .0, 2), (.004, .070, .060, -.006, 2), (-.018, .108, .066, -.008, 2), (-.045, .150, .078, -.006, 2.1), (-.075, .172, .092, -.002, 2.2), (-.12, .176, .104, .002, 2.3),
         (-.20, .172, .116, .008, 2.4), (-.30, .163, .112, .008, 2.4), (-.42, .150, .102, .004, 2.3), (-.55, .158, .106, 0, 2.3), (-.66, .168, .110, -.002, 2.3), (-.80, .165, .104, 0, 2.3), (-1.3, .150, .10, 0, 2.2)]
ARM = [(.030, .030, .030, 0, 2), (.0, .056, .058, 0, 2), (-.06, .054, .056, 0, 2), (-.16, .047, .049, 0, 2), (-.29, .040, .042, .006, 2), (-.42, .035, .037, .020, 2), (-.56, .028, .030, .036, 2), (-.64, .030, .022, .044, 2), (-.70, .02, .016, .05, 2)]

def main():
    name, out = sys.argv[1], Path(sys.argv[2]); frames = int(sys.argv[3]) if len(sys.argv) > 3 else 110; C = cut(name); b = C['b']; slim = b.get('slim', 1); t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); sc.frame_start = 1; sc.frame_end = frames
    v = np.c_[C['pts'], C['layer'] * .0045]; o = mesh('cloth', v, C['faces']); me = o.data
    fill, lower = 24, 46  # frames: the body fills out, the arms come down
    def collide(ob, friction):
        ob.modifiers.new('c', 'COLLISION'); s = ob.collision; s.thickness_outer = .003; s.thickness_inner = .02; s.cloth_friction = friction; s.use_culling = False; s.use_normal = True
    tv, tf = loft(TORSO); tv[:, 0] *= slim; tv[:, 2] *= slim; body = mesh('torso', tv, tf); collide(body, 6)
    parts = [body]
    if True:
        for s in (1, -1):
            av, af = loft(ARM); av[:, 2] *= slim; av[:, 0] *= slim
            if s < 0: af = [tuple(reversed(f)) for f in af]; av[:, 0] *= -1
            a = mesh('arm', av, af); a.location = (s * .163 * slim, -.078, 0); parts.append(a); collide(a, 3)
            start = math.radians(90 - b.get('angle', 62)); end = math.radians(90 - b['hang'])
            for f, r in ((1, start), (fill, start), (lower, end)): a.rotation_euler = (0, 0, s * r); a.keyframe_insert('rotation_euler', frame=f)
            if b.get('tank'): a.hide_viewport = False
    for p in parts:
        for f, z in ((1, .02), (fill, 1)): p.scale = (1, 1, z); p.keyframe_insert('scale', frame=f)
    # ribs are knitted tighter than the cloth they hold
    g = o.vertex_groups.new(name='tight'); amount = {1: .55 if not b.get('tank') else .35, 2: 1.0, 3: 1.0}
    for k, w in amount.items():
        ids = np.unique(C['faces'][C['rib'] == k]);
        if len(ids): g.add([int(i) for i in ids], w, 'REPLACE')
    p0 = o.vertex_groups.new(name='none')
    c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; thick = b.get('thick')
    s.quality = 9; s.mass = .00045 if thick else .00028; s.mass = max(s.mass, .0003)
    s.tension_stiffness = s.compression_stiffness = 30 if thick else 22; s.shear_stiffness = 14 if thick else 9; s.bending_stiffness = .6 if thick else .09
    s.tension_damping = s.compression_damping = 8; s.shear_damping = 6; s.bending_damping = .6; s.air_damping = 1.5
    s.vertex_group_shrink = 'tight'; s.shrink_min = 0; s.shrink_max = .16 if thick else .1
    q = c.collision_settings; q.collision_quality = 4; q.distance_min = .003; q.use_self_collision = True; q.self_distance_min = .0025; q.self_friction = 3
    c.point_cache.frame_end = frames
    dg = bpy.context.evaluated_depsgraph_get(); last = None
    for f in range(1, frames + 1):
        sc.frame_set(f); 
        if f % 10 == 0 or f == frames:
            e = o.evaluated_get(dg); p = np.empty(len(me.vertices) * 3); e.data.vertices.foreach_get('co', p); p = p.reshape(-1, 3); print(name, f, round(time.time() - t0), 's moved', None if last is None else round(float(np.linalg.norm(p - last, axis=1).mean() * 1000), 2), 'mm  box', p.min(0).round(2), p.max(0).round(2), flush=True); last = p.copy()
    np.savez_compressed(out / f'{name}.npz', p=last, flat=C['flat'], faces=C['faces'], front=C['front'], rib=C['rib'], pts=C['pts'], layer=C['layer'])
if __name__ == '__main__': main()
