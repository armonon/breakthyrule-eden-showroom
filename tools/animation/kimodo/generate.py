"""Moves from sentences: NVIDIA Kimodo (SOMA-RP v1.2, ONNX) run on an ordinary processor, no graphics card.

  python generate.py <models> <out> [--steps 24] [--jobs 1/2] [id ...]

Reads moves.json beside this file and writes one <id>.<seed>.npz per take (raw: joint positions, world rotations, root,
foot contacts, 30 frames a second); pick.py then chooses and trims, and bake.cjs puts them on the game's skeleton.
Takes that exist are left alone, so a longer list only makes what is new. README.md says where <models> comes from.
"""
import argparse, json, math, os, sys, time
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent


class Text:
    """The sentence as the 4096 numbers Kimodo listens to: Qwen3-Embedding-0.6B with the kimodo-qwen3 adapter merged in."""

    def __init__(self, models):
        import torch
        from safetensors.torch import load_file
        from transformers import AutoModel, AutoTokenizer
        self.torch = torch
        self.tok = AutoTokenizer.from_pretrained(str(models / 'qwen'), padding_side='left')
        self.net = AutoModel.from_pretrained(str(models / 'qwen'), dtype=torch.float32).eval()
        cfg = json.loads((models / 'ad/config.json').read_text()); sd = load_file(str(models / 'ad/adapter.safetensors'))
        scale = cfg['lora']['lora_alpha'] / cfg['lora']['r']; params = dict(self.net.named_parameters()); merged = 0
        for key, a in sd.items():
            if not key.startswith('lora.') or '.lora_A.' not in key: continue
            b = sd[key.replace('.lora_A.', '.lora_B.')]
            name = key[len('lora.'):].split('.lora_A.')[0].replace('base_model.model.', '') + '.weight'
            with torch.no_grad(): params[name] += (b.float() @ a.float()) * scale
            merged += 1
        assert merged == 28 * 7, f'{merged} adapter layers merged'
        p = cfg['projector']; nn = torch.nn
        self.proj = nn.Sequential(nn.Linear(p['in_dim'], p['hidden_dim']), nn.LayerNorm(p['hidden_dim']), nn.GELU(), nn.Identity(),
                                  nn.Linear(p['hidden_dim'], p['hidden_dim']), nn.LayerNorm(p['hidden_dim']), nn.GELU(), nn.Identity(),
                                  nn.Linear(p['hidden_dim'], p['out_dim'])).eval()
        self.proj.load_state_dict({k[len('projector.net.'):]: v.float() for k, v in sd.items() if k.startswith('projector.')})

    def __call__(self, text):
        t = self.torch
        with t.no_grad():
            e = self.tok([text], return_tensors='pt'); h = self.net(**e).last_hidden_state[:, -1]
            return self.proj(t.nn.functional.normalize(h, dim=-1)).numpy()[:, None, :]


class Kimodo:
    def __init__(self, models, threads):
        import onnxruntime as ort
        o = ort.SessionOptions(); o.intra_op_num_threads = threads
        make = lambda f: ort.InferenceSession(str(models / 'm' / f), o, providers=['CPUExecutionProvider'])
        self.net, self.dec = make('kimodo_denoiser.onnx'), make('kimodo_decode.onnx')
        self.meta = json.loads((models / 'm/kimodo_meta.json').read_text()); self.alphas = np.array(self.meta['diffusion']['alphasCumprodBase'])
        self.mean, self.std = (np.array(self.meta[n], np.float32) for n in ('mean', 'stdEps')); self.names = self.meta['skeleton30']['names']

    def __call__(self, text, frames, seed, steps=24, weight=2.0):
        rng = np.random.default_rng(seed); x = rng.standard_normal((1, frames, 369)).astype(np.float32); zero = np.zeros_like(x)
        at = np.linspace(0, len(self.alphas) - 1, steps).round().astype(int)[::-1]
        def clean(x, t, words):
            return self.net.run(None, {'x': x, 'x_pad_mask': np.ones((1, frames), bool), 'text_feat': words.astype(np.float32), 'timesteps': np.array([t], np.int64),
                                       'first_heading_angle': np.zeros(1, np.float32), 'motion_mask': zero, 'observed_motion': zero})[0]
        for i, t in enumerate(at):   # DDIM: the net guesses the finished movement, and each step moves part of the way there
            plain = clean(x, t, np.zeros_like(text)); x0 = plain + weight * (clean(x, t, text) - plain)
            a, b = self.alphas[t], self.alphas[at[i + 1]] if i + 1 < steps else 1.0
            eps = (x - math.sqrt(a) * x0) / math.sqrt(1 - a); x = (math.sqrt(b) * x0 + math.sqrt(max(0, 1 - b)) * eps).astype(np.float32)
        out = dict(zip([o.name for o in self.dec.get_outputs()], self.dec.run(None, {'features': (x * self.std + self.mean).astype(np.float32)})))
        return {k: v[0] for k, v in out.items()}


def main():
    a = argparse.ArgumentParser(); a.add_argument('models', type=Path); a.add_argument('out', type=Path); a.add_argument('ids', nargs='*')
    a.add_argument('--steps', type=int, default=24); a.add_argument('--threads', type=int, default=4); a.add_argument('--jobs', default='1/1')
    a = a.parse_args(); a.out.mkdir(parents=True, exist_ok=True); part, parts = map(int, a.jobs.split('/'))
    spec = json.loads((HERE / 'moves.json').read_text()); todo = []
    for group, g in spec['groups'].items():
        for i, line in enumerate(g['lines']):
            name = f'{group}{i + 1}'
            if a.ids and name not in a.ids and group not in a.ids: continue
            for seed in range(1, g.get('takes', 2) + 1): todo.append((name, line, g['seconds'], seed))
    todo = [t for t in todo if not (a.out / f'{t[0]}.{t[3]}.npz').exists()][part - 1::parts]
    if not todo: return print('nothing to make')
    words = Text(a.models); texts = {l: words(l) for l in {t[1] for t in todo}}; del words
    k = Kimodo(a.models, a.threads); print(len(todo), 'takes', flush=True)
    for name, line, seconds, seed in todo:
        t = time.time(); r = k(texts[line], int(round(seconds * 30)), seed * 1000 + sum(map(ord, name)), a.steps)
        np.savez_compressed(a.out / f'{name}.{seed}.npz', rot=r['global_rot_mats'].astype(np.float32), pos=r['posed_joints'].astype(np.float32), root=r['root_positions'].astype(np.float32), contacts=r['foot_contacts'].astype(np.float32), text=line)
        print(f'{name}.{seed} {time.time() - t:.1f}s', flush=True)


if __name__ == '__main__': main()
