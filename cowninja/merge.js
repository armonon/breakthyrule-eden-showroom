// Fewer draws for things built from many small boxes (gate leaves, levers, pitchforks): the direct mesh children of
// a group that share a material become one mesh in the group's own space. Same picture, one draw per material.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeParts(group, { keep = null } = {}) {   // keep: meshes to leave alone
  const byMaterial = new Map();
  for (const o of group.children) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || Array.isArray(o.material) || keep?.includes(o)) continue;
    let list = byMaterial.get(o.material); if (!list) byMaterial.set(o.material, list = []); list.push(o);
  }
  for (const [material, list] of byMaterial) {
    if (list.length < 2) continue;
    const parts = list.map(o => { o.updateMatrix(); return o.geometry.clone().applyMatrix4(o.matrix); });
    let merged = null; try { merged = mergeGeometries(parts, false); } catch { merged = null; }
    for (const g of parts) g.dispose();
    if (!merged) continue;
    const one = new THREE.Mesh(merged, material); one.castShadow = list.some(o => o.castShadow); one.receiveShadow = list.some(o => o.receiveShadow);
    for (const o of list) o.removeFromParent();
    group.add(one);
  }
  return group;
}
