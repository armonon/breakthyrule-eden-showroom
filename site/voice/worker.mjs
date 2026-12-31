// The natural reading voice, made on the reader's own device (site/reading-voice.mjs starts this worker).
// Supertonic 3 (model/), four small networks run by ONNX Runtime (site/vendor/ort): how long the words take, what they
// are, the sound drawn out of noise in a few steps, the wave. Nothing a reader listens to leaves the device.
// In: {do:'load'} {do:'say', id, text, voice, speed}. Out: progress, ready, wave (44.1 kHz floats), failed.
import * as ort from '/site/vendor/ort/ort.wasm.min.mjs';

const HOME = '/site/voice/model/', STORE = 'btr-voice-st3', RATE = 44100, CHUNK = 3072, DEEP = 144;
export const FILES = [['vector_estimator.int8.onnx', 40686657], ['text_encoder.int8.onnx', 27431318], ['vocoder.int8.onnx', 25977132], ['duration_predictor.int8.onnx', 1521526], ['voice.bin', 517168], ['unicode_indexer.bin', 262144]];
const total = FILES.reduce((n, [, size]) => n + size, 0);
ort.env.wasm.wasmPaths = '/site/vendor/ort/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1; ort.env.logLevel = 'error';

let nets = null, letters, styles, passes = 8, loading = null;
const queue = []; let busy = false, floor = 0;

async function fetchAll() {
  const got = {}, seen = {}; let store = null, told = 0; try { store = await caches.open(STORE); } catch {}
  const tell = () => { const sum = Object.values(seen).reduce((a, b) => a + b, 0), now = performance.now(); if (now - told > 120 || sum >= total) { told = now; postMessage({ is: 'progress', got: sum, total }); } };
  await Promise.all(FILES.map(async ([name, size]) => {
    const kept = store && await store.match(HOME + name).catch(() => null);
    if (kept) { const buffer = await kept.arrayBuffer(); if (buffer.byteLength === size) { got[name] = new Uint8Array(buffer); seen[name] = size; tell(); return; } }
    const answer = await fetch(HOME + name); if (!answer.ok || !answer.body) throw new Error('voice file ' + answer.status);
    const bytes = new Uint8Array(size), reader = answer.body.getReader(); let at = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; if (at + value.length > size) throw new Error('voice file size'); bytes.set(value, at); at += value.length; seen[name] = at; tell(); }
    if (at !== size) throw new Error('voice file cut short');
    try { await store?.put(HOME + name, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } })); } catch {}
    got[name] = bytes;
  }));
  return got;
}
async function load() {
  const got = await fetchAll(); postMessage({ is: 'waking' });
  letters = new Int32Array(got['unicode_indexer.bin'].buffer);
  const raw = got['voice.bin'].buffer, [n, a, b, , c, d] = new BigInt64Array(raw, 0, 6), size = [Number(a * b), Number(c * d)];
  styles = Array.from({ length: Number(n) }, (_, i) => [new Float32Array(raw, 48 + 4 * i * size[0], size[0]), new Float32Array(raw, 48 + 4 * (Number(n) * size[0] + i * size[1]), size[1])]);
  const open = name => ort.InferenceSession.create(got[name], { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  nets = {}; for (const [key, name] of [['time', 'duration_predictor.int8.onnx'], ['words', 'text_encoder.int8.onnx'], ['draw', 'vector_estimator.int8.onnx'], ['wave', 'vocoder.int8.onnx']]) { nets[key] = await open(name); delete got[name]; }
  // a short line wakes the networks, and tells how quick this device is
  await wave('This is the reading voice, waking up.', 0, 1); const began = performance.now(), test = await wave('This is the reading voice, waking up.', 0, 1);
  const cost = (performance.now() - began) / 1000 / (test.length / RATE); passes = cost < .3 ? 10 : cost < .55 ? 8 : cost < .8 ? 6 : 5;
  postMessage({ is: 'ready', cost, steps: passes, slow: cost * (passes + 2) / 10 > .85 });
}
const tensor = (type, data, dims) => new ort.Tensor(type, data, dims);
// Chance from a fixed seed for each text, so a sentence sounds the same when it is heard again.
function noise(length, text) {
  let s = 2166136261; for (let i = 0; i < text.length; i++) s = Math.imul(s ^ text.charCodeAt(i), 16777619);
  const next = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, out = new Float32Array(length);
  for (let i = 0; i < length; i++) out[i] = Math.sqrt(-2 * Math.log(Math.max(1e-4, next()))) * Math.cos(2 * Math.PI * next());
  return out;
}
// Between two passes the messages waiting are read, so a line nobody waits for any more is given up at once.
const bell = new MessageChannel(); let rung = null; bell.port1.onmessage = () => rung?.(); const breathe = () => new Promise(done => { rung = done; bell.port2.postMessage(0); });
async function wave(text, voice, speed, id = Infinity, steps = passes) {
  const line = '<en>' + text.normalize('NFKD') + '</en>', ids = BigInt64Array.from(line, c => BigInt(letters[c.charCodeAt(0)] ?? -1)), n = ids.length, [ttl, dp] = styles[voice] || styles[0];
  const text_ids = tensor('int64', ids, [1, n]), text_mask = tensor('float32', new Float32Array(n).fill(1), [1, 1, n]), style_ttl = tensor('float32', ttl, [1, 50, 256]);
  const [secs] = (await nets.time.run({ text_ids, text_mask, style_dp: tensor('float32', dp, [1, 8, 16]) })).duration.data, samples = Math.floor(secs / speed * RATE), long = Math.max(1, Math.ceil(samples / CHUNK));
  const { text_emb } = await nets.words.run({ text_ids, text_mask, style_ttl }), latent_mask = tensor('float32', new Float32Array(long).fill(1), [1, 1, long]);
  let x = tensor('float32', noise(DEEP * long, text), [1, DEEP, long]);
  for (let i = 0; i < steps; i++) { if (id !== Infinity) { await breathe(); if (id < floor) return null; } x = (await nets.draw.run({ noisy_latent: x, text_emb, style_ttl, latent_mask, text_mask, current_step: tensor('float32', new Float32Array([i]), [1]), total_step: tensor('float32', new Float32Array([steps]), [1]) })).denoised_latent; }
  if (id !== Infinity) { await breathe(); if (id < floor) return null; }
  return new Float32Array((await nets.wave.run({ latent: x })).wav_tts.data).slice(0, samples);
}
async function work() {
  if (busy) return; busy = true;
  while (queue.length) {
    const job = queue.shift(); if (job.id < floor) continue; const began = performance.now();
    try { const pcm = await wave(job.text, job.voice, job.speed, job.id, job.hurry ? Math.min(passes, 6) : passes); if (pcm) postMessage({ is: 'wave', id: job.id, pcm, ms: performance.now() - began }, [pcm.buffer]); } catch (error) { postMessage({ is: 'failed', id: job.id, why: String(error?.message || error) }); }
  }
  busy = false;
}
self.onmessage = ({ data }) => {
  if (data.do === 'load') loading ||= load().catch(error => { loading = null; postMessage({ is: 'failed', id: 0, why: String(error?.message || error) }); });
  else if (data.do === 'say') { queue.push(data); work(); }
  else if (data.do === 'drop') { floor = data.before; }
  else if (data.do === 'steps') passes = data.steps;
};
