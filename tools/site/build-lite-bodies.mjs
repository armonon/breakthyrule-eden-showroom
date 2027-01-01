// Lighter copies of the gallery's bodies (models/gallery/) for the wall of turning shirts, where a garment is no more than a few
// hundred pixels tall: models/gallery/lite/<body>.glb (about a sixth of the triangles) and <body>.webp (the sewing at 512 px).
//   SLIM_MODULES=<folder with the packages> node tools/site/build-lite-bodies.mjs [body…]
// Run it after tools/site/garment-bodies/finish.py. Needs @gltf-transform/core, /extensions, /functions, meshoptimizer (and python3 with Pillow).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const need = createRequire((process.env.SLIM_MODULES || process.cwd()) + '/x.js');
const { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS } = need('@gltf-transform/extensions'), { compactPrimitive, prune, reorder } = need('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = need('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const FROM = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../models/gallery'), TO = path.join(FROM, 'lite'), TRIANGLES = 7000;
fs.mkdirSync(TO, { recursive: true });
const asked = process.argv.slice(2), names = fs.readdirSync(FROM).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).filter(n => !asked.length || asked.includes(n));
for (const name of names) {
  const doc = await io.read(path.join(FROM, name + '.glb')), p = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const all = key => { const a = p.getAttribute(key), size = a.getElementSize(), out = new Float32Array(a.getCount() * size), e = []; for (let i = 0; i < a.getCount(); i++) out.set(a.getElement(i, e).slice(0, size), i * size); return out; };
  const at = all('POSITION'), N = all('NORMAL'), uv = all('TEXCOORD_0'), open = all('_OPEN'), n = open.length, extra = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { extra.set(N.subarray(i * 3, i * 3 + 3), i * 6); extra.set(uv.subarray(i * 2, i * 2 + 2), i * 6 + 3); extra[i * 6 + 5] = open[i]; }
  const was = p.getIndices().getCount() / 3, [index, error] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(p.getIndices().getArray()), at, 3, extra, 6, [.35, .35, .35, 1, 1, .25], null, TRIANGLES * 3, .03, []);
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(index)).setBuffer(doc.getRoot().listBuffers()[0]));
  compactPrimitive(p); await doc.transform(prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }));
  await io.write(path.join(TO, name + '.glb'), doc);
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nImage.open(sys.argv[1]).convert("RGB").resize((512,512),Image.LANCZOS).save(sys.argv[2],quality=86,method=6)', path.join(FROM, name + '.webp'), path.join(TO, name + '.webp')]);
  const kb = f => Math.round(fs.statSync(f).size / 1024);
  console.log(name.padEnd(10), was, '->', index.length / 3, 'triangles, error', error.toFixed(4), ';', kb(path.join(FROM, name + '.glb')) + kb(path.join(FROM, name + '.webp')), '->', kb(path.join(TO, name + '.glb')) + kb(path.join(TO, name + '.webp')), 'KB');
}
