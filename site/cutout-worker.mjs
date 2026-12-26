// Finds what stands in front in a picture (U2-Net, small; site/vendor/cutout) on the visitor's own device.
import * as ort from '/site/vendor/ort/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths = '/site/vendor/ort/'; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
let net = null; const N = 320;
onmessage = async e => {
  try {
    net ||= await ort.InferenceSession.create('/site/vendor/cutout/u2netp.onnx', { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    const { pixels } = e.data, d = new Float32Array(3 * N * N), mean = [.485, .456, .406], std = [.229, .224, .225]; let top = 1; for (let i = 0; i < pixels.length; i += 4) top = Math.max(top, pixels[i], pixels[i + 1], pixels[i + 2]);
    for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) d[c * N * N + i] = (pixels[i * 4 + c] / top - mean[c]) / std[c];
    const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', d, [1, 3, N, N]) }), m = out[net.outputNames[0]].data; let lo = 1, hi = 0; for (const v of m) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = (m[i] - lo) / Math.max(1e-6, hi - lo); postMessage({ mask: a }, [a.buffer]);
  } catch (error) { postMessage({ error: error?.message || 'failed' }); }
};
