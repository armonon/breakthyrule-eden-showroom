#!/usr/bin/env python3
"""The wood of Eden's card jacaranda: the whole trunk and the main limbs of the scanned tree.

The card tree's own wood was cut down so far that its lower forks came apart into slabs. The photoreal setting's
middle model (assets/eden-photo/jacaranda-mid.glb, Poly Haven, CC0) holds the same tree in the same place, so its
limbs are taken from the largest down to a triangle budget (the twigs are hidden by the fronds). The trunk comes from
the near model. The scan's trunk is 37 loose shells with open seams, which gape once it is simplified, so it is cast
again as one closed solid: which side of the shells a point lies on is read from their winding number (it does not mind
holes), the distance to them gives a smooth field, and the surface of that is simplified.
Needs `pip install fast-simplification scipy scikit-image`; takes a minute.
Positions and normals only: the bark is laid on in the shader (woodSkin in eden-flora.js).

  python3 tools/pipeline/build-jacaranda-wood.py [limb triangles, default 1900]
"""
import json, struct, sys
from pathlib import Path
import fast_simplification
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage import measure

ROOT = Path(__file__).resolve().parents[2]
BUDGET = int(sys.argv[1]) if len(sys.argv) > 1 else 1900
TYPES = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}

TRUNK = 3200


def load(which):
    raw = (ROOT / f"assets/eden-photo/jacaranda-{which}.glb").read_bytes(); size = struct.unpack("<I", raw[12:16])[0]
    return json.loads(raw[20:20 + size]), raw[28 + size:]


def read(index):
    a = doc["accessors"][index]; v = doc["bufferViews"][a["bufferView"]]; t = np.dtype(TYPES[a["componentType"]])
    n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]; step = v.get("byteStride") or n * t.itemsize
    start = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    rows = np.stack([np.frombuffer(data, t, n, start + i * step) for i in range(a["count"])]).astype(np.float64)
    return rows / np.iinfo(t).max if a.get("normalized") else rows


def mesh(name):
    p = next(m for m in doc["meshes"] if m["name"] == name)["primitives"][0]
    pos, idx = read(p["attributes"]["POSITION"]), read(p["indices"]).astype(int).reshape(-1, 3)
    # One vertex per place (the scan splits them along its picture's seams), and each triangle once: the scan has every
    # one twice, back to back. The copy whose own normals point away from the wood (a positive volume) is kept.
    _, first, back = np.unique(np.round(pos, 4), axis=0, return_index=True, return_inverse=True); idx = back.reshape(-1)[idx]; pos = pos[first]
    idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]
    _, once = np.unique(np.sort(idx, axis=1), axis=0, return_index=True); idx = idx[np.sort(once)]
    out = []
    for _, tris in limbs(pos, idx):
        q = pos[tris] - pos[tris].mean((0, 1)); out.append(tris if np.einsum("ij,ij->i", q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() > 0 else tris[:, ::-1])
    return pos, np.vstack(out)


def normals(pos, idx):
    n = np.zeros((len(pos), 3)); face = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    for k in range(3): np.add.at(n, idx[:, k], face)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def solid(pos, idx, step=.024, band=.075):
    """The shells cast again as one closed surface."""
    t = pos[idx]; low = pos.min(0) - .15; dims = np.ceil((pos.max(0) + .15 - low) / step).astype(int)
    size = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) / 2; rng = np.random.default_rng(1)
    pick = np.repeat(np.arange(len(t)), np.maximum(3, (size / 4e-5).astype(int))); u, v = rng.random((2, len(pick))); flip = u + v > 1; u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    skin = t[pick, 0] + (t[pick, 1] - t[pick, 0]) * u[:, None] + (t[pick, 2] - t[pick, 0]) * v[:, None]
    grid = low + np.stack(np.meshgrid(*[np.arange(d) for d in dims], indexing="ij"), -1).reshape(-1, 3) * step
    far = cKDTree(skin).query(grid, distance_upper_bound=band, workers=-1)[0]; near = np.flatnonzero(np.isfinite(far)); wind = np.zeros(len(near), "f4")
    a, b, c = (t[:, k].astype("f4") for k in range(3))
    for i in range(0, len(near), 400):
        g = grid[near[i:i + 400], None].astype("f4"); x, y, z = a - g, b - g, c - g; lx, ly, lz = (np.sqrt((w * w).sum(-1)) for w in (x, y, z))
        det = (x * np.cross(y, z)).sum(-1); wind[i:i + 400] = np.arctan2(det, lx * ly * lz + (x * y).sum(-1) * lz + (y * z).sum(-1) * lx + (z * x).sum(-1) * ly).sum(-1) / (2 * np.pi)
    # Beyond the band a point is outside or deep inside; the deep ones are the pockets the band closes off from the edge.
    field = np.full(len(grid), band); field[near] = np.where(wind > .5, -far[near], far[near]); field = field.reshape(dims)
    open_, _ = ndimage.label((field >= band - 1e-9)); field[(open_ > 0) & (open_ != open_[0, 0, 0])] = -band
    v, f, _, _ = measure.marching_cubes(ndimage.gaussian_filter(field, .8), 0); v = v * step + low
    if np.einsum("ij,ij->i", v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum() < 0: f = f[:, ::-1]
    return v, f


def limbs(pos, idx):
    root = np.arange(len(pos))
    def find(i):
        while root[i] != i: root[i] = root[root[i]]; i = root[i]
        return i
    for a, b, c in idx: root[find(a)] = find(b); root[find(b)] = find(c)
    group = np.array([find(t[0]) for t in idx]); out = []
    for g in np.unique(group):
        tris = idx[group == g]; p = pos[tris]
        out.append((np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1).sum() / 2, tris))
    return sorted(out, key=lambda x: -x[0])


doc, data = load("near"); tp, ti = solid(*mesh("trunk")); ti = max(limbs(tp, ti), key=lambda x: x[0])[1]
tp, ti = fast_simplification.simplify(tp.astype("f4"), ti.astype("i4"), target_count=TRUNK, agg=4); tn = normals(tp, ti)
_, shared = np.unique(np.sort(np.vstack([ti[:, [0, 1]], ti[:, [1, 2]], ti[:, [2, 0]]]), axis=1), axis=0, return_counts=True)
print(f"trunk: {(shared == 1).sum()} open edges of {len(shared)}")
doc, data = load("mid"); bp, bi = mesh("branches"); bn = normals(bp, bi); keep, used, parts = [], 0, limbs(bp, bi)
for area, tris in parts:
    if used + len(tris) > BUDGET: continue
    keep.append(tris); used += len(tris)
pos, nor, idx = np.vstack([tp, bp]), np.vstack([tn, bn]), np.vstack([ti, np.vstack(keep) + len(tp)])
live, idx = np.unique(idx, return_inverse=True); idx = idx.reshape(-1, 3); pos, nor = pos[live], nor[live]
P, I = pos.astype("<f4").tobytes(), idx.astype("<u2").reshape(-1).tobytes()
N = np.zeros((len(pos), 4), "i1"); N[:, :3] = np.round(nor * 127); N = N.tobytes(); I += b"\0" * (-len(I) % 4)
out = {"asset": {"version": "2.0", "generator": "build-jacaranda-wood.py", "copyright": "Poly Haven jacaranda_tree, CC0"},
       "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"], "scene": 0, "scenes": [{"nodes": [0]}],
       "nodes": [{"name": "jacaranda_wood", "mesh": 0}], "meshes": [{"name": "jacaranda_wood", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2}]}],
       "accessors": [{"bufferView": 0, "componentType": 5126, "count": len(pos), "type": "VEC3", "min": pos.min(0).tolist(), "max": pos.max(0).tolist()},
                     {"bufferView": 1, "componentType": 5120, "normalized": True, "count": len(pos), "type": "VEC3"},
                     {"bufferView": 2, "componentType": 5123, "count": idx.size, "type": "SCALAR"}],
       "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": len(P), "target": 34962},
                       {"buffer": 0, "byteOffset": len(P), "byteLength": len(N), "byteStride": 4, "target": 34962},
                       {"buffer": 0, "byteOffset": len(P) + len(N), "byteLength": len(I), "target": 34963}],
       "buffers": [{"byteLength": len(P) + len(N) + len(I)}]}
head = json.dumps(out, separators=(",", ":")).encode(); head += b" " * (-len(head) % 4); body = P + N + I
target = ROOT / "assets/flora/jacaranda-wood.glb"
target.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(head) + len(body)) + struct.pack("<I4s", len(head), b"JSON") + head + struct.pack("<I4s", len(body), b"BIN\0") + body)
print(f"{target.relative_to(ROOT)}: trunk {len(ti)}, limbs {used} of {len(bi)} in {len(keep)} of {len(parts)} pieces, {len(pos)} vertices, {target.stat().st_size // 1024} KB")
