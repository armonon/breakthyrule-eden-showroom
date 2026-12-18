#!/usr/bin/env node
// Lossless meshopt (EXT_meshopt_compression, QUANTIZE method) for models whose code reads raw vertex data
// (assets/eden-hero, assets/flora). No quantize, no reorder: the decoded vertex data equals the original byte for byte;
// meshopt may only rotate each triangle's indices (same triangle, same winding). The script checks both and writes
// the file in place only with WRITE=1, when it is identical and at least 10% smaller.
// Run from the repo root (gltf-transform and meshoptimizer resolvable, e.g. npm install --prefix tools/asset-pipeline):
//   WRITE=1 node tools/pipeline/meshopt-lossless.mjs assets/eden-hero/*.glb assets/flora/*.glb
// Bump the model's ?v= where it is loaded afterwards.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
for (const file of process.argv.slice(2)) {
  const doc = await io.read(file);
  const idx = d => new Set(d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).map(p => p.getIndices()).filter(Boolean));
  // Index buffers: each triangle canonicalised by rotation (keeps winding), since meshopt may rotate triangles.
  const canon = arr => { const o = Array.from(arr); for (let i = 0; i + 2 < o.length; i += 3) { const t = [o[i], o[i + 1], o[i + 2]]; const k = t.indexOf(Math.min(...t)); o[i] = t[k]; o[i + 1] = t[(k + 1) % 3]; o[i + 2] = t[(k + 2) % 3]; } return Buffer.from(Uint32Array.from(o).buffer); };
  const dump = d => { const I = idx(d); return d.getRoot().listAccessors().map(a => I.has(a) ? canon(a.getArray()) : Buffer.from(a.getArray().buffer, a.getArray().byteOffset, a.getArray().byteLength)); };
  const before = dump(doc);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = await io.writeBinary(doc);
  const back = await io.readBinary(out);
  const after = dump(back);
  const same = before.length === after.length && before.every((b, i) => b.equals(after[i]));
  const a = fs.statSync(file).size;
  console.log(file, (a / 1048576).toFixed(2), '->', (out.length / 1048576).toFixed(2), 'MB', same ? 'IDENTICAL' : 'DIFFERENT');
  if (same && out.length < a * 0.9 && process.env.WRITE) fs.writeFileSync(file, out);
}
