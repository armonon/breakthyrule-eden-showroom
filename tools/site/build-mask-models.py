#!/usr/bin/env python3
"""The tube masks' 3D models: a printed tube with a plain lining and rolled hems.

  python3 tools/site/build-mask-models.py

Reads the wrap textures in tools/site/masks/ (side A then side B, left to right) and writes
graphic-models/models/lion-mask.glb, jesus-rules-america-mask.glb and mask-pair.glb (both side by side).
Needs numpy only."""
import json, os, struct
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# name: (wrap texture, flat width / height)
MASKS = {'lion-mask': ('lion.jpg', .445), 'jesus-rules-america-mask': ('jesus-rules-america.jpg', .513)}
H, NU, NV = .48, 128, 80

def tube(ratio, seed, dx=0.):
    r = 2 * ratio * H / (2 * np.pi)
    U, V = np.meshgrid(np.linspace(0, 1, NU + 1), np.linspace(0, 1, NV + 1))
    th = U * 2 * np.pi - np.pi / 2
    def shell(off):
        # soft folds that run down the cloth, a slight oval, a little flare at the hems
        fold = .022 * np.sin(3 * th + 2.6 * V + seed) + .014 * np.sin(5 * th - 4.1 * V + 2 * seed) + .008 * np.sin(9 * th + 7 * V)
        R = (r + off) * (1 + fold + .03 * (2 * V - 1) ** 4)
        return np.stack([R * 1.12 * np.sin(th) + dx, (V - .5) * H + .004 * np.sin(4 * th + seed) * (.3 + V), R * .88 * np.cos(th)], -1)
    def normals(P):
        du = np.roll(P, -1, 1) - np.roll(P, 1, 1); du[:, 0] = P[:, 1] - P[:, -2]; du[:, -1] = du[:, 0]
        n = np.cross(np.gradient(P, axis=0), du); return n / np.linalg.norm(n, axis=-1, keepdims=True)
    def quads(first, flip):
        i = first[:, None] * (NU + 1) + np.arange(NU)[None]; a, b, c, d = i, i + 1, i + NU + 1, i + NU + 2
        return (np.stack([a, c, b, b, c, d], -1) if flip else np.stack([a, b, c, b, d, c], -1)).reshape(-1).astype(np.uint16)
    Po, Pi = shell(0), shell(-.0025); No, Ni = normals(Po), -normals(Pi)
    hp, hn = [], []
    for row, s in ((0, -1), (NV, 1)):  # hems: a small rolled edge joining the two shells
        for k in range(5):
            a = k / 4 * np.pi; w = (1 + np.cos(a)) / 2
            p = Po[row] * w + Pi[row] * (1 - w); p[:, 1] += s * .0016 * np.sin(a)
            n = No[row] * np.cos(a) + np.array([0, s, 0]) * np.sin(a); hp.append(p); hn.append(n / np.linalg.norm(n, axis=-1, keepdims=True))
    hems = np.concatenate([quads(np.arange(4), True), quads(5 + np.arange(4), False)])
    rows = np.arange(NV)
    return [(Po, No, quads(rows, False), np.stack([U, 1 - V], -1)), (Pi, Ni, quads(rows, True), None), (np.array(hp), np.array(hn), hems, None)]

def write(out, parts, name):
    """parts: [(texture file, ratio, seed, dx)]"""
    blobs, views, acc, prims, images, materials = [], [], [], [], [], [{'name': 'Mask lining', 'pbrMetallicRoughness': {'baseColorFactor': [.93, .92, .9, 1], 'metallicFactor': 0, 'roughnessFactor': .95}}]
    def add(arr, target=None, typ=None, ct=5126, mm=False):
        b = arr.tobytes(); off = sum(len(x) for x in blobs); blobs.append(b + b'\0' * ((4 - len(b) % 4) % 4))
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), **({'target': target} if target else {})})
        if typ:
            a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': int(arr.size if typ == 'SCALAR' else len(arr)), 'type': typ}
            if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
            acc.append(a); return len(acc) - 1
    f32 = lambda a: np.ascontiguousarray(a.reshape(-1, a.shape[-1]), np.float32)
    for n, (tex, ratio, seed, dx) in enumerate(parts):
        materials.append({'name': 'Mask print', 'pbrMetallicRoughness': {'baseColorTexture': {'index': n}, 'metallicFactor': 0, 'roughnessFactor': .92}})
        for P, N, ix, uv in tube(ratio, seed, dx):
            at = {'POSITION': add(f32(P), 34962, 'VEC3', mm=True), 'NORMAL': add(f32(N), 34962, 'VEC3')}
            if uv is not None: at['TEXCOORD_0'] = add(f32(uv), 34962, 'VEC2')
            prims.append({'attributes': at, 'indices': add(ix, 34963, 'SCALAR', 5123), 'material': n + 1 if uv is not None else 0})
    for tex, *_ in parts:
        add(np.frombuffer(open(os.path.join(ROOT, 'tools/site/masks', tex), 'rb').read(), np.uint8)); images.append({'bufferView': len(views) - 1, 'mimeType': 'image/jpeg'})
    j = {'asset': {'version': '2.0', 'generator': 'tools/site/build-mask-models.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'mesh': 0, 'name': name}], 'meshes': [{'name': name, 'primitives': prims}], 'materials': materials,
         'textures': [{'sampler': 0, 'source': i} for i in range(len(images))], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 33071}],
         'images': images, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': sum(len(b) for b in blobs)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4); bn = b''.join(blobs)
    path = os.path.join(ROOT, 'graphic-models/models', out)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bn)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bn), 0x004E4942) + bn)
    print(out, os.path.getsize(path) // 1024, 'KB')

if __name__ == '__main__':
    for i, (name, (tex, ratio)) in enumerate(MASKS.items()): write(name + '.glb', [(tex, ratio, 11 + 4 * i, 0)], name)
    (a, ra), (b, rb) = MASKS.values(); write('mask-pair.glb', [(a, ra, 11, -.13), (b, rb, 15, .13)], 'mask-pair')
