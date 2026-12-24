// Shrinks the textures inside COWNinja's GLBs that compress.sh has already packed (meshopt + WebP), geometry untouched.
//   node tools/cowninja/slim.mjs [--color 512] [--data 384] [--dry] files...
// Colour maps go to --color pixels, normal and roughness maps to --data (they carry less that the eye can find at
// night). A file is replaced only when it comes out at least a tenth smaller, and a texture only when it shrank, so
// running it again does no harm. Needs, in a folder found through NODE_PATH or beside this repository:
//   npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
import { createRequire } from 'node:module';
import fs from 'node:fs';
if (process.argv.length < 3) { console.log('usage: node tools/cowninja/slim.mjs [--color 512] [--data 384] [--dry] files...'); process.exit(0); }
const need = createRequire((process.env.SLIM_MODULES || process.cwd()) + '/x.js');
const { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS } = need('@gltf-transform/extensions'), { listTextureSlots } = need('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder } = need('meshoptimizer'), sharp = need('sharp');
const args = process.argv.slice(2), opt = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : Number(args.splice(i, 2)[1]); };
const color = opt('color', 512), data = opt('data', 384), dry = args.includes('--dry'), files = args.filter(a => a !== '--dry');
await MeshoptDecoder.ready; await MeshoptEncoder.ready; sharp.concurrency(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
let before = 0, after = 0;
for (const file of files) {
  const size = fs.statSync(file).size, doc = await io.read(file); before += size;
  for (const t of doc.getRoot().listTextures()) {
    const image = t.getImage(); if (!image) continue;
    const slots = listTextureSlots(t), isColor = slots.some(s => /baseColor|emissive/.test(s)), max = isColor ? color : data;
    const meta = await sharp(image).metadata(); if (Math.max(meta.width, meta.height) <= max) continue;
    const small = await sharp(image).resize(max, max, { fit: 'inside', kernel: 'lanczos3' }).webp({ quality: isColor ? 80 : 78, alphaQuality: 90, effort: 5 }).toBuffer();
    if (small.length < image.length) t.setImage(new Uint8Array(small)).setMimeType('image/webp');
  }
  const out = await io.writeBinary(doc);
  if (out.length < size * .9) { if (!dry) fs.writeFileSync(file, out); after += out.length; } else after += size;
}
console.log(`${files.length} files: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
