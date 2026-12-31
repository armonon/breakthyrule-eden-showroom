#!/usr/bin/env python3
"""Records COWNinja's narrator from assets/cowninja/narrator/lines.json with a free voice that runs on this machine.

    python3 -m venv v && v/bin/pip install kokoro-onnx soundfile numpy        (also needs ffmpeg)
    npm pack kokoro-q8-shards@1.0.0   the model (Apache-2.0), in pieces: cat package/kokoro-q8.part{0,1,2,3,4,5}.bin > model.onnx
    npm pack kokoro-js@1.2.1          the voices: package/voices/*.bin
    v/bin/python tools/cowninja/narrate.py model.onnx package/voices [--jobs 3] [--force]

Only what changed is recorded: each take's words, voice and speed are hashed into manifest.json, the same file (and the
same names) tools/audio/elevenlabs.mjs announcer --dir assets/cowninja/narrator writes, so either can replace the other.
"""
import argparse, hashlib, json, os, subprocess, sys
from multiprocessing import Pool

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/cowninja/narrator')
VOICE = None

def begin(model, voices, name):
    global VOICE
    import numpy as np, onnxruntime as rt
    from kokoro_onnx import Kokoro
    options = rt.SessionOptions(); options.intra_op_num_threads = 1; options.inter_op_num_threads = 1
    pack = os.path.join(os.path.dirname(model) or '.', f'{name}-{os.getpid()}.npz')
    np.savez(pack, **{name: np.fromfile(os.path.join(voices, name + '.bin'), '<f4').reshape(-1, 1, 256)})
    VOICE = Kokoro.from_session(rt.InferenceSession(model, options, providers=['CPUExecutionProvider']), pack); os.remove(pack)

def record(job):
    text, voice, speed, path = job
    sound, rate = VOICE.create(text, voice=voice, speed=speed, lang='en-gb' if voice[0] == 'b' else 'en-us')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03'
    # Trimmed, a little more chest, levelled, small: about 5 KB a second.
    chain = f'{trim},areverse,{trim},areverse,highpass=f=60,equalizer=f=140:t=q:w=1:g=2.5,equalizer=f=3400:t=q:w=1:g=1.5,loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.005'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', chain, '-ac', '1', '-ar', '24000', '-b:a', '40k', path], input=sound.astype('<f4').tobytes(), check=True)
    return path

def main():
    a = argparse.ArgumentParser(); a.add_argument('model'); a.add_argument('voices'); a.add_argument('--jobs', type=int, default=3); a.add_argument('--force', action='store_true'); a = a.parse_args()
    script = json.load(open(os.path.join(ROOT, 'lines.json'))); place = os.path.join(ROOT, 'manifest.json')
    old = json.load(open(place)) if os.path.exists(place) else {'hashes': {}}
    files, hashes, jobs = {}, {}, []
    for id, line in script['lines'].items():
        v = script['voices'][line['v']]; files[id] = []
        for i, text in enumerate(line['t']):
            name = f"{line['v']}/{id}-{i}.mp3"; h = hashlib.sha256(json.dumps([text, v['kokoro'], v['speed']]).encode()).hexdigest()[:16]
            files[id].append(name); hashes[name] = h; path = os.path.join(ROOT, name)
            if a.force or old['hashes'].get(name) != h or not os.path.exists(path): jobs.append((text, v['kokoro'], v['speed'], path))
    print(len(jobs), 'takes to record', flush=True)
    if jobs:
        with Pool(a.jobs, begin, (a.model, a.voices, jobs[0][1])) as pool:
            for n, path in enumerate(pool.imap_unordered(record, jobs), 1):
                if n % 50 == 0: print(n, flush=True)
    # Takes nobody asks for any more.
    for folder, _, names in os.walk(ROOT):
        for n in names:
            rel = os.path.relpath(os.path.join(folder, n), ROOT)
            if n.endswith('.mp3') and rel not in hashes: os.remove(os.path.join(folder, n))
    json.dump({'version': 1, 'files': files, 'hashes': hashes}, open(place, 'w'), indent=1); print('done')

if __name__ == '__main__': main()
