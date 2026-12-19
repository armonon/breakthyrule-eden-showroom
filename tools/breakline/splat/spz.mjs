// A small SPZ (Niantic's packed Gaussian splat format, version 2) reader and writer for Node, no dependencies.
// Layout after the gzip: 16-byte header (magic NGSP, version, count, sh degree, fractional bits, flags, reserved), then
// per attribute in blocks: positions (3 × 24-bit fixed point), alphas (8-bit sigmoid), colours (8-bit DC), scales
// (8-bit log), rotations (3 × 8-bit xyz of a unit quaternion with w ≥ 0), spherical harmonics (8-bit).
// Splats are plain objects of typed arrays: { n, pos: Float32Array(3n), alpha: Float32Array(n) 0..1,
//   rgb: Float32Array(3n) 0..1 (base colour), logScale: Float32Array(3n), rot: Float32Array(4n) xyzw, sh: degree, shBytes }
import zlib from 'node:zlib';
const SH_C0 = 0.28209479177387814, COLOR_SCALE = 0.15;
const SH_DIM = [0, 3, 8, 15];
const clamp8 = v => Math.max(0, Math.min(255, Math.round(v)));

export function writeSpz(s, { fractionalBits = 12 } = {}) {
  const n = s.n, shN = SH_DIM[s.sh || 0] * 3, bytes = new Uint8Array(16 + n * (9 + 1 + 3 + 3 + 3 + shN));
  const dv = new DataView(bytes.buffer);
  dv.setUint32(0, 0x5053474e, true); dv.setUint32(4, 2, true); dv.setUint32(8, n, true);
  bytes[12] = s.sh || 0; bytes[13] = fractionalBits; bytes[14] = s.antialiased ? 1 : 0; bytes[15] = 0;
  let o = 16; const f = 1 << fractionalBits;
  for (let i = 0; i < n * 3; i++) { let v = Math.round(s.pos[i] * f); if (v < 0) v += 1 << 24; bytes[o++] = v & 255; bytes[o++] = (v >> 8) & 255; bytes[o++] = (v >> 16) & 255; }
  for (let i = 0; i < n; i++) bytes[o++] = clamp8(s.alpha[i] * 255);
  for (let i = 0; i < n * 3; i++) bytes[o++] = clamp8(((s.rgb[i] - .5) / SH_C0 * COLOR_SCALE + .5) * 255);
  for (let i = 0; i < n * 3; i++) bytes[o++] = clamp8((s.logScale[i] + 10) * 16);
  for (let i = 0; i < n; i++) {
    let x = s.rot[i * 4], y = s.rot[i * 4 + 1], z = s.rot[i * 4 + 2], w = s.rot[i * 4 + 3]; const l = Math.hypot(x, y, z, w) || 1;
    const sg = w < 0 ? -1 : 1; x *= sg / l; y *= sg / l; z *= sg / l;
    bytes[o++] = clamp8(x * 127.5 + 127.5); bytes[o++] = clamp8(y * 127.5 + 127.5); bytes[o++] = clamp8(z * 127.5 + 127.5);
  }
  if (shN) bytes.set(s.shBytes.subarray(0, n * shN), o);
  return zlib.gzipSync(bytes, { level: 6 });
}

export function readSpz(buf) {
  const b = new Uint8Array(zlib.gunzipSync(buf)), dv = new DataView(b.buffer, b.byteOffset);
  if (dv.getUint32(0, true) !== 0x5053474e) throw Error('not an SPZ');
  const version = dv.getUint32(4, true), n = dv.getUint32(8, true), sh = b[12], fb = b[13], shN = SH_DIM[sh] * 3;
  if (version !== 2) throw Error('only SPZ version 2 is read here, this is ' + version);
  const s = { n, sh, antialiased: !!(b[14] & 1), pos: new Float32Array(n * 3), alpha: new Float32Array(n), rgb: new Float32Array(n * 3), logScale: new Float32Array(n * 3), rot: new Float32Array(n * 4), shBytes: new Uint8Array(n * shN) };
  let o = 16; const f = 1 << fb;
  for (let i = 0; i < n * 3; i++) { let v = b[o] | b[o + 1] << 8 | b[o + 2] << 16; if (v & 0x800000) v -= 1 << 24; s.pos[i] = v / f; o += 3; }
  for (let i = 0; i < n; i++) s.alpha[i] = b[o++] / 255;
  for (let i = 0; i < n * 3; i++) s.rgb[i] = ((b[o++] / 255 - .5) / COLOR_SCALE) * SH_C0 + .5;
  for (let i = 0; i < n * 3; i++) s.logScale[i] = b[o++] / 16 - 10;
  for (let i = 0; i < n; i++) { const x = b[o++] / 127.5 - 1, y = b[o++] / 127.5 - 1, z = b[o++] / 127.5 - 1; s.rot.set([x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))], i * 4); }
  s.shBytes.set(b.subarray(o, o + n * shN));
  return s;
}

// A deterministic generator (mulberry32) so test files are the same on every run.
export function rng(seed = 1) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
