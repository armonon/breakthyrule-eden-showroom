#!/usr/bin/env node
// Makes the shop's web models (fast-models/*.glb) smaller without changing what the page gets from them.
//
//   node tools/site/repack-fast-models.mjs [--dry-run]
//
// Two things, both invisible in the loaded model:
//  - Coordinates are rounded before meshopt packs them: positions to 15 bits of the model's size (well under a tenth of a
//    millimetre on a garment), normals to 8 bits, texture coordinates to 12. They stay 32-bit floats in the file, so the
//    loader, vertex order, node transforms and every script that reads the geometry see what they saw before; the rounded
//    floats simply pack to about half the bytes.
//  - Pictures over 300 KB (lossless prints and normal maps) are stored as high-quality WebP.
// A repacked file gets a new name (the hash of its bytes, as /fast-models/* is cached for a year) and the map in
// asset-loader.js is rewritten to it; the old file is removed. Files already done carry `extras.btrPacked` and are left.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = 1;
const BITS = { POSITION: 15, NORMAL: 8, TEXCOORD_0: 12, TEXCOORD_1: 12 };
const PICTURE_LIMIT = 300 * 1024;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dry = process.argv.includes('--dry-run');
const loaderPath = path.join(root, 'asset-loader.js');

await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

function round(doc) {
  const done = new Set();
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    if (prim.listTargets().length) continue;
    for (const [key, bits] of Object.entries(BITS)) {
      const accessor = prim.getAttribute(key);
      if (!accessor || done.has(accessor) || accessor.getComponentType() !== 5126 || accessor.getSparse()) continue;
      done.add(accessor);
      const array = accessor.getArray();
      let largest = 0;
      for (const v of array) { const a = Math.abs(v); if (a > largest) largest = a; }
      if (!Number.isFinite(largest) || !largest) continue;
      const step = 2 ** (Math.ceil(Math.log2(largest)) - bits);
      for (let i = 0; i < array.length; i++) array[i] = Math.round(array[i] / step) * step;
      accessor.setArray(array);
    }
  }
}

async function pictures(doc) {
  let saved = 0;
  for (const texture of doc.getRoot().listTextures()) {
    const image = texture.getImage();
    if (!image || image.byteLength < PICTURE_LIMIT) continue;
    const normal = doc.getGraph().listParentEdges(texture).some(edge => /normal/i.test(edge.getName()));
    const webp = await sharp(image).webp(normal
      ? { quality: 92, smartSubsample: false, effort: 6 }
      : { quality: 90, alphaQuality: 100, smartSubsample: true, effort: 6 }).toBuffer();
    if (webp.length > image.byteLength * 0.8) continue;
    saved += image.byteLength - webp.length;
    texture.setImage(webp).setMimeType('image/webp');
    doc.createExtension(EXTTextureWebP).setRequired(true);
  }
  return saved;
}

let loader = fs.readFileSync(loaderPath, 'utf8');
const names = [...new Set([...loader.matchAll(/"\/fast-models\/([0-9a-f]{40}\.glb)"/g)].map(m => m[1]))];
let before = 0, after = 0, changed = 0;
for (const name of names) {
  const file = path.join(root, 'fast-models', name);
  if (!fs.existsSync(file)) { console.warn('missing', name); continue; }
  const size = fs.statSync(file).size;
  const doc = await io.read(file);
  doc.setLogger({ debug() {}, info() {}, warn() {}, error: console.error });
  const asset = doc.getRoot().getAsset();
  if (asset.extras?.btrPacked >= VERSION) { before += size; after += size; continue; }
  round(doc);
  await pictures(doc);
  asset.extras = { ...asset.extras, btrPacked: VERSION };
  const bytes = await io.writeBinary(doc);
  before += size;
  if (bytes.length > size * 0.97) { after += size; continue; }
  after += bytes.length; changed++;
  const next = createHash('sha1').update(bytes).digest('hex') + '.glb';
  console.log(`${name.slice(0, 10)} ${(size / 1024 | 0)}K -> ${(bytes.length / 1024 | 0)}K  ${next.slice(0, 10)}`);
  if (dry) continue;
  fs.writeFileSync(path.join(root, 'fast-models', next), bytes);
  loader = loader.split('/fast-models/' + name).join('/fast-models/' + next);
  if (next !== name) fs.unlinkSync(file);
}
if (!dry && changed) fs.writeFileSync(loaderPath, loader);
console.log(`${changed} of ${names.length} repacked: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB${dry ? ' (dry run)' : ''}`);
