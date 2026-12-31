"""Takes from generate.py -> assets/anim/cowninja.json, the moves cowninja/moves.js loads.

  python bake.py <models> <takes folder> [--report]

Finds where each take does its thing (the instant a fist or foot reaches furthest, a tackle's drive, a body's jolt),
keeps the better try of each move, trims it to what the game shows, and turns it so that a blow points straight ahead.
SOMA stands in a T-pose with every bone unrotated and x = left, y = up, z = forward, which is the library's own frame,
so world rotations go in as they are. choices.json: takes picked or dropped by eye ("jab4": 2, "flip3": 0).
"""
import base64, json, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]; FPS = 30
models, takes = Path(sys.argv[1]), Path(sys.argv[2])
sk = json.loads((models / 'm/kimodo_meta.json').read_text())['skeleton30']; names = sk['names']; rest = np.array(sk['neutralJoints']); at = names.index
spec = json.loads((HERE / 'moves.json').read_text()); chosen = json.loads((HERE / 'choices.json').read_text()) if (HERE / 'choices.json').exists() else {}
MAP = {'root': 'Hips', 'spine03': 'Spine1', 'spine02': 'Spine2', 'spine01': 'Chest', 'neck01': 'Neck1', 'head': 'Head'}
CHILD = {'root': 'Spine1', 'spine03': 'Spine2', 'spine02': 'Chest', 'spine01': 'Neck1', 'neck01': 'Head'}
for s, n in (('L', 'Left'), ('R', 'Right')):
    MAP |= {f'clavicle.{s}': n + 'Shoulder', f'upperarm01.{s}': n + 'Arm', f'lowerarm01.{s}': n + 'ForeArm', f'wrist.{s}': n + 'Hand', f'upperleg01.{s}': n + 'Leg', f'lowerleg01.{s}': n + 'Shin', f'foot.{s}': n + 'Foot', f'toes.{s}': n + 'ToeBase'}
    CHILD |= {f'clavicle.{s}': n + 'Arm', f'upperarm01.{s}': n + 'ForeArm', f'lowerarm01.{s}': n + 'Hand', f'wrist.{s}': n + 'HandMiddleEnd', f'upperleg01.{s}': n + 'Shin', f'lowerleg01.{s}': n + 'Foot', f'foot.{s}': n + 'ToeBase'}
BONES = json.loads((ROOT / 'assets/anim/clips.json').read_text())['bones']; HIP = -rest[at('LeftFoot'), 1] + .079   # the hips' height standing, over the soles (an ankle is 7 cm up; the rest measured on the ninja, view.html)

def quats(m):   # rotation matrices -> [x, y, z, w], without sudden sign flips
    w = np.sqrt(np.maximum(0, 1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2])) / 2; x = np.sqrt(np.maximum(0, 1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2])) / 2
    y = np.sqrt(np.maximum(0, 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2])) / 2; z = np.sqrt(np.maximum(0, 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2])) / 2
    c = np.stack([np.stack([4 * x * x, m[..., 0, 1] + m[..., 1, 0], m[..., 0, 2] + m[..., 2, 0], m[..., 2, 1] - m[..., 1, 2]], -1), np.stack([m[..., 0, 1] + m[..., 1, 0], 4 * y * y, m[..., 1, 2] + m[..., 2, 1], m[..., 0, 2] - m[..., 2, 0]], -1),
                  np.stack([m[..., 0, 2] + m[..., 2, 0], m[..., 1, 2] + m[..., 2, 1], 4 * z * z, m[..., 1, 0] - m[..., 0, 1]], -1), np.stack([m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1], 4 * w * w], -1)], -2)
    k = np.argmax(np.stack([x, y, z, w], -1), -1); q = np.take_along_axis(c, k[..., None, None], -2)[..., 0, :]; q /= np.linalg.norm(q, axis=-1, keepdims=True)
    q[0] *= np.where(q[0, ..., 3:] < 0, -1, 1)
    for f in range(1, len(q)): q[f] *= np.where((q[f] * q[f - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    return q
yaw = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
speed = lambda p: np.r_[0, np.linalg.norm(np.diff(p, axis=0), axis=-1)] * FPS

def study(group, z):   # -> dict(a, b, hit, turn, score)
    p, n = z['pos'], len(z['pos']); hips = p[:, 0]; kind = spec['groups'][group].get('strike'); head = p[:, at('Head')]; run = speed(hips[:, [0, 2]]); r = dict(hit=None, turn=0)
    if kind in ('hand', 'any'):
        limbs = ['LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm'] + (['LeftFoot', 'RightFoot', 'LeftShin', 'RightShin', 'Head'] if kind == 'any' else []); best = (-1,)
        for l in limbs:
            q = p[:, at(l)] - hips; v = speed(p[:, at(l)] - hips * [1, 0, 1]); reach = np.linalg.norm(q[:, [0, 2]], axis=1); k = {'LeftFoot': 1.15, 'RightFoot': 1.15}.get(l, .75 if 'ForeArm' in l or 'Shin' in l or l == 'Head' else 1)
            for f in range(4, n - 5): 
                if reach[f] >= reach[max(0, f - 2):f + 3].max(): best = max(best, (reach[f] * (3 + v[max(0, f - 6):f + 1].max()) * k, f, l))
        score, h, l = best; d = p[h, at(l)] - hips[h]; w = {'throwMan': (15, 17), 'thrust': (14, 14), 'sweep': (14, 16), 'shoveMan': (12, 14), 'airAttack': (12, 12)}.get(group, (11, 15)); r |= dict(a=max(0, h - w[0]), b=min(n, h + w[1]), hit=h, turn=-np.arctan2(d[0], d[2]), score=score)
        if hips[r['b'] - 1, 1] < .55: r['score'] *= .4   # a strike that ends on the floor is no use
    elif kind == 'run':
        drive = np.array([run[f] + 2.2 * max(0, (head[f] - hips[f])[2]) + .6 * max(0, (p[f, [at('LeftHand'), at('RightHand')]] - hips[f])[:, 2].mean()) for f in range(n)]); h = int(np.argmax(drive[8:n - 6])) + 8
        d = hips[min(n - 1, h + 2)] - hips[max(0, h - 4)]; r |= dict(a=max(0, h - 11), b=min(n, h + 20), hit=h, turn=-np.arctan2(d[0], d[2]), score=drive[h])
    elif group in ('hurtLight', 'hurtHeavy', 'startled', 'hurtBack', 'hurtGut'):
        v = speed(head) + .6 * speed(p[:, at('Chest')]); h = int(np.argmax(v[2:int(n * .75)])) + 2; s = h
        while s > 0 and v[s] > v[h] * .3: s -= 1
        r |= dict(a=max(0, s), b=min(n, s + {'hurtLight': 20, 'hurtHeavy': 34, 'startled': 40, 'hurtBack': 30, 'hurtGut': 30}[group]), score=v[h])
    elif group == 'dodge':   # from the dip to standing (or crouching) again
        s = int(np.argmax(hips[:, 1] < hips[0, 1] - .08)) or 3; low = s + int(np.argmin(hips[s:, 1])); up = z['rot'][:, 0, 1, 1]
        e = next((f for f in range(low, n) if up[f] > .75 and hips[f, 1] > hips[0, 1] * .72), None); r |= dict(a=max(0, s - 3), b=min(n, (e or n - 1) + 4), score=(up.min() < 0) * 2 + (e is not None) * 3 + run.mean() * .3)
    elif group == 'stop':
        top = run[2:].max(); s = 2 + int(np.argmax(run[2:])); e = next((f for f in range(s, n) if run[f] < top * .75), s); r |= dict(a=max(0, e - 2), b=min(n, e + 22), score=top - run[-6:].mean() * 2)
    elif group == 'land':
        h = int(np.argmin(hips[:, 1])); r |= dict(a=max(0, h - 5), b=min(n, h + 22), score=float(hips[-1, 1] - hips[h, 1]) + (n - h > 15))
    elif group == 'flip':   # the turn itself: upside down somewhere, upright at both ends, hands off the ground
        up = z['rot'][:, 0, 1, 1]; m = int(np.argmin(up)) if up.min() < 0 else int(np.argmax(hips[:, 1])); s = m; e = m
        while s > 0 and up[s] < .85: s -= 1
        while e < n - 1 and up[e] < .85: e += 1
        if e - s < 10: s, e = max(0, m - 9), min(n - 1, m + 9)
        lift = p[m, [at('LeftHand'), at('RightHand')], 1].min(); r |= dict(a=max(0, s - 3), b=min(n, e + 3), score=(1 - up.min()) + (up[e] > .8) * 1.5 + min(.8, max(0, lift)) + hips[m, 1])
    elif group in ('getUpBack', 'getUpFront'):   # from lying to standing; a take that never lies down, or never stands, is no use
        low = (head[:, 1] < .42) & (hips[:, 1] < .42); f0 = int(np.nonzero(low)[0].max()) if low.any() else 0; tall = [f for f in range(f0, n) if hips[f, 1] > HIP * .88 and head[f, 1] > HIP * 1.5]; e = tall[0] if tall else n - 1
        front = z['rot'][f0, 0, 1, 2]; right = front > .35 if group == 'getUpBack' else front < -.35; r |= dict(a=max(0, f0 - 3), b=min(n, e + 6), score=bool(low.any()) * 2 + bool(tall) * 3 + right * 4 - (e - f0) / 90)
    elif group == 'stomp':   # the foot at the end of its drop
        best = (-1, 8, 0)
        for l in ('LeftFoot', 'RightFoot'):
            y = p[:, at(l), 1]
            for f in range(6, n - 5):
                top = y[max(0, f - 9):f].max(); best = max(best, (top - y[f] - 4 * max(0, y[f] - .12), f))[:2] if y[f] <= y[f:f + 3].min() + .01 else best
        h = best[1]; r |= dict(a=max(0, h - 13), b=min(n, h + 14), hit=h, score=best[0]); d = z['rot'][h, 0] @ [0, 0, 1]; r['turn'] = -np.arctan2(d[0], d[2])
    elif group in ('mount', 'dismount'):   # from the leap (the hips' quickest rise or drop) on
        v = np.r_[0, np.diff(hips[:, 1])] * FPS; h = int(np.argmax(v if group == 'mount' else -v)); r |= dict(a=max(0, h - (6 if group == 'mount' else 3)), b=min(n, h + 27), score=float(abs(v[h])))
    elif group == 'turnBack':   # the turn itself
        f = z['rot'][:, 0] @ np.array([0, 0, 1.]); w = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); d = np.array([abs(w[min(n - 1, i + 18)] - w[i]) for i in range(n)]); s = int(np.argmax(d)); r |= dict(a=max(0, s - 2), b=min(n, s + 22), score=float(d[s]))
    elif group == 'startRun':
        s = int(np.argmax(run > .5)); r |= dict(a=max(0, s - 4), b=min(n, s + 26), score=run[s:s + 26].max())
    else: r |= dict(a=0, b=min(n, 110), score=float(speed(p[:, at('RightHand')]).max()))
    return r

clips, report = {}, []
for group, g in spec['groups'].items():
    for i, line in enumerate(g['lines']):
        name = f'{group}{i + 1}'; tries = []
        for seed in range(1, g.get('takes', 2) + 1):
            f = takes / f'{name}.{seed}.npz'
            if f.exists(): z = np.load(f); tries.append((seed, z, study(group, z)))
        want = chosen.get(name)
        if not tries or want == 0: report.append((name, 'dropped' if tries else 'missing')); continue
        seed, z, r = next((t for t in tries if t[0] == want), None) or max(tries, key=lambda t: t[2]['score'])
        a, b = r['a'], r['b']; pick = z['rot'][a:b][:, [at(MAP[o]) for o in BONES]].astype(float); hip = z['pos'][a:b, 0, 1] - HIP
        if r['hit'] is None: d = pick[0, 0] @ [0, 0, 1]; r['turn'] = -np.arctan2(d[0], d[2])   # begins facing ahead
        q = quats(yaw(r['turn']) @ pick)
        if group in ('flip', 'airAttack'): hip *= 0   # the jump itself carries him
        q[1:-1] = (q[:-2] + q[1:-1] * 2 + q[2:]) / 4 if group in ('restless', 'bored') else q[1:-1]; q /= np.linalg.norm(q, axis=-1, keepdims=True)
        enc = lambda v: base64.b64encode(np.round(v).astype('<i2').tobytes()).decode()
        clips['n' + name[0].upper() + name[1:]] = dict(src='soma', loop=False, fps=FPS, n=b - a, duration=round((b - a - 1) / FPS, 3), phase0=0, q=enc(q * 32767), hip=enc(np.clip(hip / HIP, -3, 3) * 10000), group=group, **({'hit': round((r['hit'] - a) / FPS, 3)} if r['hit'] is not None else {}), take=f'{name}.{seed}')
        report.append((name, f"take {seed} frames {a}-{b}" + (f" lands {(r['hit'] - a) / FPS:.2f}s" if r['hit'] is not None else '') + f" score {r['score']:.1f}"))
dirs = {}
for o, c in CHILD.items(): v = rest[at(c)] - rest[at(MAP[o])]; dirs[o] = [round(float(x), 4) for x in v / np.linalg.norm(v)]
out = ROOT / 'assets/anim/cowninja.json'
out.write_text(json.dumps(dict(version=1, bones=BONES, credits='Made with NVIDIA Kimodo (SOMA-RP v1.2) from sentences: tools/animation/kimodo', sources=dict(soma=dict(dirs=dirs)), clips=clips), separators=(',', ':')))
if '--report' in sys.argv: print('\n'.join(f'{a:14}{b}' for a, b in report))
print(len(clips), 'clips,', round(out.stat().st_size / 1e6, 2), 'MB')
