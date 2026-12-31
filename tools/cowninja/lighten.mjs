// Makes COWNinja's models lighter, after build-site.py / build-cow.py / pack-props.py and compress.sh:
//   node tools/cowninja/lighten.mjs all        everything below; files already done are left alone
//   node tools/cowninja/lighten.mjs all --again   makes every phone copy afresh
//   cow.glb    gains `cow-low`: the same vertices and bones under a sparser set of triangles, drawn further off and in shadows
//   site.glb   the ground's flat stretches lose the triangles nobody can see (never more than 3 cm off)
//   lite/      copies of the props and the generated pieces for phones: fewer triangles, smaller pictures (assets.js)
// Names, parts, materials and places are unchanged. Needs the packages listed in slim.mjs, found the same way (SLIM_MODULES).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
if (!process.argv.includes('all')) { console.log('usage: node tools/cowninja/lighten.mjs all [--again]'); process.exit(0); }
const need = createRequire((process.env.SLIM_MODULES || process.cwd()) + '/x.js');
const { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS } = need('@gltf-transform/extensions'), { listTextureSlots, simplifyPrimitive, weldPrimitive, prune } = need('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = need('meshoptimizer'), sharp = need('sharp');
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready; sharp.concurrency(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), A = path.join(ROOT, 'assets/cowninja'), again = process.argv.includes('--again');
const kb = n => Math.round(n / 1024) + ' KB', tris = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() || 0) / 3, 0);
const save = async (doc, file) => { await doc.transform(prune({ keepLeaves: true, keepAttributes: true, keepExtras: true })); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, await io.writeBinary(doc)); };

{ // the plain cow
  const file = path.join(A, 'cow.glb'), doc = await io.read(file), root = doc.getRoot(), nodes = root.listNodes(), cow = nodes.find(n => n.getName() === 'cow');
  if (cow && !nodes.some(n => n.getName() === 'cow-low')) {
    const p = cow.getMesh().listPrimitives()[0], P = p.getAttribute('POSITION'), at = new Float32Array(P.getCount() * 3), e = [];
    for (let i = 0; i < P.getCount(); i++) { P.getElement(i, e); at.set(e.slice(0, 3), i * 3); }
    const [index, error] = MeshoptSimplifier.simplify(new Uint32Array(p.getIndices().getArray()), at, 3, 1500 * 3, .02, []);
    const low = p.clone().setIndices(doc.createAccessor('cow-low').setType('SCALAR').setArray(new Uint16Array(index)).setBuffer(root.listBuffers()[0]));
    const node = doc.createNode('cow-low').setMesh(doc.createMesh('cow-low').addPrimitive(low)).setSkin(cow.getSkin()).setTranslation(cow.getTranslation()).setRotation(cow.getRotation()).setScale(cow.getScale());
    const parent = cow.getParentNode(); if (parent) parent.addChild(node); else root.listScenes()[0].addChild(node);
    const before = fs.statSync(file).size; await save(doc, file); console.log('cow.glb  low body', index.length / 3, 'triangles, error', error.toFixed(4), kb(before), '->', kb(fs.statSync(file).size));
  } }

{ // the ground
  const file = path.join(A, 'site.glb'), doc = await io.read(file), node = doc.getRoot().listNodes().find(n => n.getName() === 'terrain'), p = node?.getMesh().listPrimitives()[0];
  if (p && p.getIndices().getCount() / 3 > 60000) {
    const before = fs.statSync(file).size, from = p.getIndices().getCount() / 3, s = Math.max(...node.getScale()); const P = p.getAttribute('POSITION'), e = [], at = new Float32Array(P.getCount() * 3);
    for (let i = 0; i < P.getCount(); i++) { P.getElement(i, e); at.set(e.slice(0, 3), i * 3); }
    const size = MeshoptSimplifier.getScale(at, 3) * s, [index, error] = MeshoptSimplifier.simplify(new Uint32Array(p.getIndices().getArray()), at, 3, 0, .03 / size, ['LockBorder']);
    p.setIndices(doc.createAccessor('ground').setType('SCALAR').setArray(new Uint32Array(index)).setBuffer(doc.getRoot().listBuffers()[0]));
    const { compactPrimitive } = need('@gltf-transform/functions'); compactPrimitive(p);
    await save(doc, file); console.log('site.glb ground', from, '->', index.length / 3, 'triangles, at most', (error * size * 100).toFixed(1), 'cm off,', kb(before), '->', kb(fs.statSync(file).size));
  } }

// the phones' copies
let before = 0, after = 0, t0 = 0, t1 = 0, made = 0;
for (const kind of ['props', 'modly']) for (const name of fs.readdirSync(path.join(A, kind)).filter(f => f.endsWith('.glb'))) {
  const from = path.join(A, kind, name), to = path.join(A, 'lite', kind, name); if (!again && fs.existsSync(to) && fs.statSync(to).mtimeMs >= fs.statSync(from).mtimeMs) continue;
  const doc = await io.read(from); t0 += tris(doc); before += fs.statSync(from).size;
  const seen = new Set();
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const n = (p.getIndices()?.getCount() || 0) / 3; if (n < 160 || seen.has(p) || p.getMaterial()?.getAlphaMode() !== 'OPAQUE') continue; seen.add(p);   // leaves and cards stay whole
    weldPrimitive(p); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: n > 4000 ? .3 : .45, error: .012 });
  }
  for (const t of doc.getRoot().listTextures()) {
    const image = t.getImage(); if (!image) continue; const color = listTextureSlots(t).some(s => /baseColor|emissive/.test(s)), max = color ? 320 : 192, meta = await sharp(image).metadata();
    const small = await sharp(image).resize(max, max, { fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' }).webp({ quality: color ? 74 : 70, alphaQuality: 85, effort: 5 }).toBuffer();
    if (small.length < image.length || Math.max(meta.width, meta.height) > max) t.setImage(new Uint8Array(small)).setMimeType('image/webp');
  }
  await save(doc, to); t1 += tris(doc); after += fs.statSync(to).size; made++;
}
{ // the ground's photographs, which the phones lay over the whole yard
  const from = path.join(A, 'tex/ground'), to = path.join(A, 'lite/tex/ground'); fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from).filter(f => /-(diff|nor)\.webp$/.test(f))) if (again || !fs.existsSync(path.join(to, f))) await sharp(path.join(from, f)).resize(640, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(path.join(to, f));
}
console.log(`lite/    ${made} files: ${kb(before)} -> ${kb(after)}, ${Math.round(t0 / 1000)}k -> ${Math.round(t1 / 1000)}k triangles`);
