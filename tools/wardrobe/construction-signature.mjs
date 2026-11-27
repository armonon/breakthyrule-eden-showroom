// Groups store GLBs by construction: the names and vertex counts of their cloth meshes (artwork planes excluded).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), groups = new Map();
for (const file of process.argv.slice(2)) {
  let doc; try { doc = await io.read(file); } catch (e) { console.log('ERR', file, e.message); continue; }
  const sig = [], bbox = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const node of doc.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh) continue;
    for (const p of mesh.listPrimitives()) { const n = p.getAttribute('POSITION').getCount(); const name = node.getName();
      const mn = p.getAttribute('POSITION').getMin([]), mx = p.getAttribute('POSITION').getMax([]); for (let i=0;i<3;i++){bbox[i]=Math.min(bbox[i],mn[i]);bbox[i+3]=Math.max(bbox[i+3],mx[i]);}
      if (!/print|logo|artwork/i.test(name + ' ' + (p.getMaterial()?.getName() || ''))) sig.push(name.replace(/\.\d+$/, '') + ':' + n); } }
  const key = sig.sort().join('|'); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(file.split('/').pop() + ' [' + bbox.map(v=>v.toFixed(2)).join(',') + ']');
}
let i = 0; for (const [key, files] of groups) console.log('#' + (i++), files.length, 'files\n  sig:', key.slice(0, 300), '\n  ', files.join('\n   '));
