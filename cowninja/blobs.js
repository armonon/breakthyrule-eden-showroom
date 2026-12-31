// The soft dark spot under everybody's feet, drawn for the whole yard at once. The character system gives each person a
// spot of their own; each was a draw, so here they are only read (where it lies, whether it shows) and drawn as one.
import * as THREE from 'three/webgpu';
const MOST = 48;
export function createBlobs({ scene }) {
  const known = new WeakMap(), out = new THREE.Matrix4(); let im = null;
  function spot(root) {
    let b = known.get(root); if (b?.parent) return b;
    b = root.getObjectByName?.('Blob shadow'); if (!b) return null; known.set(root, b); b.layers.set(30);   // no camera looks at layer 30
    if (!im) { im = new THREE.InstancedMesh(b.geometry, b.material, MOST); im.name = 'blobs'; im.frustumCulled = false; im.renderOrder = b.renderOrder; im.castShadow = im.receiveShadow = false; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); }
    return b;
  }
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  return {
    update(people) { let n = 0; for (const p of people) { const root = p?.root; if (!root || n >= MOST) continue; const b = spot(root); if (!b || !shown(b)) continue; b.updateWorldMatrix(true, false); im.setMatrixAt(n++, out.copy(b.matrixWorld)); }
      if (im) { im.count = n; im.visible = n > 0; if (n) im.instanceMatrix.needsUpdate = true; } },
    warm() { if (im) { im.count = Math.max(1, im.count); im.visible = true; } return () => {}; },
  };
}
