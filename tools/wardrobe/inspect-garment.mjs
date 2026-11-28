// Compact structural dump of a store display GLB: nodes, mesh bounds, vertex counts, materials, textures, skins.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const file of process.argv.slice(2)) {
  const doc = await io.read(file), root = doc.getRoot();
  console.log('==', file, 'skins', root.listSkins().length, 'anims', root.listAnimations().length);
  for (const node of root.listNodes()) {
    const mesh = node.getMesh(); const m = node.getWorldMatrix();
    const t = [m[12], m[13], m[14]].map(v => v.toFixed(3)).join(',');
    if (!mesh) { console.log(' node', node.getName(), 'T', t); continue; }
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION'), mat = prim.getMaterial();
      const tex = mat && [mat.getBaseColorTexture(), mat.getNormalTexture()].map(x => x ? x.getName() + ':' + x.getSize()?.join('x') : '-').join('|');
      console.log(' mesh', node.getName(), 'T', t, 'S', node.getScale().map(v=>v.toFixed(3)).join(','), 'R', node.getRotation().map(v=>v.toFixed(2)).join(','), 'v', pos.getCount(), 'idx', prim.getIndices()?.getCount(), 'min', pos.getMin([]).map(v => v.toFixed(3)).join(','), 'max', pos.getMax([]).map(v => v.toFixed(3)).join(','), 'mat', mat?.getName(), 'col', mat?.getBaseColorFactor().map(v=>v.toFixed(2)).join(','), 'tex', tex, 'uv', !!prim.getAttribute('TEXCOORD_0'), 'targets', prim.listTargets().length);
    }
  }
}
