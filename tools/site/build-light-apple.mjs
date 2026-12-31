#!/usr/bin/env node
// The brand's 3D apple, light enough for an icon and the games screen: models/apple/apple-light.glb (about 0.2 MB) from
// site/netlify-snippets/apple-leaf-optimized.glb (3.2 MB, 153,000 triangles). The pupil and the leaves come out as parts of
// their own ("pupil", "leaves"), so a page can turn the eye without searching the mesh.
//   node tools/site/build-light-apple.mjs      (needs the dev packages: @gltf-transform/*, meshoptimizer, sharp)
// Give the file a new ?v= where it is loaded (site/splash.js, index.html, site/games.mjs) after a change.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, meshopt, simplifyPrimitive, textureCompress, weldPrimitive, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../../', import.meta.url));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(root + 'site/netlify-snippets/apple-leaf-optimized.glb');
await doc.transform(dequantize());
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0], buffer = doc.getRoot().listBuffers()[0];
const holder = doc.getRoot().listNodes().find(node => node.getMesh()), mesh = holder.getMesh();

// Triangles kept from each part, and how far a surface may move (share of the apple's size).
const PARTS = { skin: [.3, .0012], leaves: [.16, .004], eye: [.3, .001], black: [.12, .0015], pupil: [.5, .001], backing: [.4, .002] };
const partOf = name => /^Red apple/.test(name) ? 'skin' : /^Green/.test(name) ? 'leaves' : /^White eye/.test(name) ? 'eye' : /^Pure black/.test(name) ? 'black' : 'backing';

function add(name, source, indices) {
  const seen = new Map(), order = [], out = new Uint32Array(indices.length);
  indices.forEach((v, i) => { if (!seen.has(v)) { seen.set(v, order.length); order.push(v); } out[i] = seen.get(v); });
  const prim = doc.createPrimitive().setMaterial(source.getMaterial());
  const skin = name === 'skin';
  for (const semantic of source.listSemantics()) {
    if (semantic.startsWith('TEXCOORD') && !skin) continue; // only the skin has a picture
    const from = source.getAttribute(semantic), size = from.getElementSize(), array = new Float32Array(order.length * size), el = [];
    order.forEach((v, i) => array.set(from.getElement(v, el), i * size));
    prim.setAttribute(semantic, doc.createAccessor().setType(from.getType()).setArray(array).setBuffer(buffer));
  }
  prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(out).setBuffer(buffer));
  weldPrimitive(prim);
  const [ratio, error] = PARTS[name], was = indices.length / 3;
  simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio, error });
  console.log(name.padEnd(8), was, '→', prim.getIndices().getCount() / 3, 'triangles');
  holder.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
for (const prim of mesh.listPrimitives()) {
  const name = partOf(prim.getMaterial().getName()), all = [...prim.getIndices().getArray()];
  if (name !== 'black') { add(name, prim, all); continue; }
  // The pupil shares the cavity's black: it is the small disc on the eye (the rule the old cover used, by the source's vertex numbers).
  const at = prim.getAttribute('POSITION'), pupil = [], rest = [], p = [];
  for (let i = 0; i < all.length; i += 3) {
    const t = all.slice(i, i + 3), c = [0, 0, 0];
    for (const v of t) { at.getElement(v, p); for (let k = 0; k < 3; k++) c[k] += p[k] / 3; }
    (t.every(v => v < 101275) && c[2] > .55 && ((c[0] - .475) / .118) ** 2 + ((c[1] + .108) / .126) ** 2 < 1 ? pupil : rest).push(...t);
  }
  add('black', prim, rest); add('pupil', prim, pupil);
}
holder.setMesh(null);
await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }));
fs.mkdirSync(root + 'models/apple', { recursive: true });
await io.write(root + 'models/apple/apple-light.glb', doc);
console.log('models/apple/apple-light.glb', Math.round(fs.statSync(root + 'models/apple/apple-light.glb').size / 1000) + ' KB');
