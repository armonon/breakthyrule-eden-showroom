// node tools/enemies/pack-glb.mjs <in.glb> <out.glb>   Smaller vertex data for one skinned mesh from Blender: normals as
// bytes, weights and joints as bytes, colours as shorts, 16-bit indices (KHR_mesh_quantization, which our loader reads).
import fs from 'node:fs';
const [src, dst] = process.argv.slice(2), buf = fs.readFileSync(src), jl = buf.readUInt32LE(12), g = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(20 + jl + 8);
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], A = TYPES[a.componentType], n = N[a.type] * a.count, off = (v.byteOffset || 0) + (a.byteOffset || 0); return new A(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + n * A.BYTES_PER_ELEMENT)); };
const swap = new Map();
for (const m of g.meshes) for (const p of m.primitives) {
  delete p.attributes.TEXCOORD_0; const a = p.attributes, n = g.accessors[a.POSITION].count;
  const pad = (s, w, f, T) => { const o = new T(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) o[i * 4 + k] = k < w ? f(s[i * w + k], i, k) : 0; return o; };
  swap.set(a.NORMAL, { d: pad(read(a.NORMAL), 3, v => Math.round(v * 127), Int8Array), type: 'VEC3', ct: 5120, stride: 4, norm: true });
  const w = read(a.WEIGHTS_0), wo = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let s = 0, big = 0; for (let k = 0; k < 4; k++) { wo[i * 4 + k] = Math.round(w[i * 4 + k] * 255); s += wo[i * 4 + k]; if (wo[i * 4 + k] > wo[i * 4 + big]) big = k; } wo[i * 4 + big] += 255 - s; }
  swap.set(a.WEIGHTS_0, { d: wo, type: 'VEC4', ct: 5121, norm: true });
  const c = read(a.COLOR_0), cn = N[g.accessors[a.COLOR_0].type], cf = c instanceof Float32Array ? 65535 : c instanceof Uint8Array ? 257 : 1; swap.set(a.COLOR_0, { d: pad(c, cn, v => Math.round(v * cf), Uint16Array), type: 'VEC4', ct: 5123, norm: true });
  if (n < 65536) swap.set(p.indices, { d: Uint16Array.from(read(p.indices)), type: 'SCALAR', ct: 5123 });
}
const chunks = [], views = []; let at = 0; const used = new Map(), acc = [];
const keep = i => { if (used.has(i)) return used.get(i); const a = { ...g.accessors[i] }, s = swap.get(i), d = s ? s.d : read(i), b = Buffer.from(d.buffer, d.byteOffset, d.byteLength), old = g.bufferViews[g.accessors[i].bufferView], v = { buffer: 0, byteOffset: at, byteLength: b.length, ...(old.target ? { target: old.target } : {}) };
  if (s) { a.componentType = s.ct; a.type = s.type; if (s.norm) a.normalized = true; if (s.stride) v.byteStride = s.stride; delete a.min; delete a.max; } delete a.byteOffset; a.bufferView = views.push(v) - 1; chunks.push(b); at += b.length; if (at % 4) { chunks.push(Buffer.alloc(4 - at % 4)); at += 4 - at % 4; } used.set(i, acc.push(a) - 1); return acc.length - 1; };
for (const m of g.meshes) for (const p of m.primitives) { for (const k in p.attributes) p.attributes[k] = keep(p.attributes[k]); p.indices = keep(p.indices); }
for (const s of g.skins || []) if (s.inverseBindMatrices != null) s.inverseBindMatrices = keep(s.inverseBindMatrices);
g.accessors = acc; g.bufferViews = views; g.buffers = [{ byteLength: at }]; g.extensionsUsed = [...new Set([...(g.extensionsUsed || []), 'KHR_mesh_quantization'])]; g.extensionsRequired = [...new Set([...(g.extensionsRequired || []), 'KHR_mesh_quantization'])];
let j = Buffer.from(JSON.stringify(g)); if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - j.length % 4, 32)]);
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + at, 8); head.writeUInt32LE(j.length, 12); head.write('JSON', 16); const bh = Buffer.alloc(8); bh.writeUInt32LE(at, 0); bh.write('BIN\0', 4);
fs.writeFileSync(dst, Buffer.concat([head, j, bh, ...chunks])); console.log(dst, (buf.length / 1024 | 0) + ' KB ->', (fs.statSync(dst).size / 1024 | 0) + ' KB', g.accessors.map(a => a.type + a.componentType).join(' '));
