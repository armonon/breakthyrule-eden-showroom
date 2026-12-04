// The Lab's body collision field: Form Studio's buildAvatarMeshSdf (app/avatar-model.ts) without its 64-cell cap, so a
// real character's forehead, nose, knees and shins are resolved at ~1.2 cm instead of ~3 cm. Same sign rule as Form:
// the side of the closest surface point's smoothed normal.
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { CoherentSurfaceQuery } from "FORM_APP/coherent-surface-query.ts";
import { ClothSurfaceNormals } from "FORM_APP/cloth-surface-normals.ts";
import type { MeshSdfCollider } from "FORM_APP/fabric-solver.ts";

export async function buildBodySdf(object: THREE.Object3D, cell = .012, pad = .06): Promise<MeshSdfCollider | null> {
  object.updateMatrixWorld(true);
  const meshes: { mesh: THREE.Mesh; query: CoherentSurfaceQuery; normals: ClothSurfaceNormals; inverse: THREE.Matrix4; normalMatrix: THREE.Matrix3 }[] = [];
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh) || !child.geometry?.getAttribute("position")) return;
    try {
      const bvh = new MeshBVH(child.geometry, { targetLeafSize: 12, verbose: false });
      meshes.push({ mesh: child, query: new CoherentSurfaceQuery(bvh), normals: new ClothSurfaceNormals(child.geometry), inverse: child.matrixWorld.clone().invert(), normalMatrix: new THREE.Matrix3().getNormalMatrix(child.matrixWorld) });
    } catch { /* skip a damaged part */ }
  });
  if (!meshes.length) return null;
  const bounds = new THREE.Box3().setFromObject(object).expandByScalar(pad), size = bounds.getSize(new THREE.Vector3());
  const w = new THREE.Vector3(), l = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3();
  const far = Math.max(size.x, size.y, size.z);
  const exact = (x: number, y: number, z: number) => {
    w.set(x, y, z); let best = Infinity, signed = Infinity;
    for (const e of meshes) {
      l.copy(w).applyMatrix4(e.inverse); const hit = e.query.closest(l); if (!hit) continue;
      c.copy(hit.point).applyMatrix4(e.mesh.matrixWorld); const dist = c.distanceTo(w); if (dist >= best) continue;
      e.normals.at(hit.faceIndex, hit.point, n).applyMatrix3(e.normalMatrix).normalize();
      best = dist; signed = d.copy(w).sub(c).dot(n) >= 0 ? dist : -dist;
    }
    return Number.isFinite(signed) ? signed : far;
  };
  // Two levels: a coarse grid (3 × the cell) everywhere, then exact values only for fine cells near the surface (where
  // cloth can be); farther cells take the coarse field, which is accurate enough there.
  const dims = (h: number) => [size.x, size.y, size.z].map(a => Math.max(4, Math.ceil(a / h) + 1)) as [number, number, number];
  const coarseCell = cell * 3, cd = dims(coarseCell), coarse = new Float32Array(cd[0] * cd[1] * cd[2]);
  const at = (dm: number[], i: number, k: number) => bounds.min.getComponent(k) + i / (dm[k] - 1) * size.getComponent(k);
  let q = 0;
  for (let z = 0; z < cd[2]; z++) { for (let y = 0; y < cd[1]; y++) for (let x = 0; x < cd[0]; x++) coarse[q++] = exact(at(cd, x, 0), at(cd, y, 1), at(cd, z, 2)); if (z % 8 === 7) await new Promise<void>(r => setTimeout(r, 0)); }
  const sampleCoarse = (px: number, py: number, pz: number) => {
    const g = [px, py, pz].map((v, k) => Math.min(cd[k] - 1.0001, Math.max(0, (v - bounds.min.getComponent(k)) / size.getComponent(k) * (cd[k] - 1))));
    const [x0, y0, z0] = g.map(Math.floor), [tx, ty, tz] = g.map((v, k) => v - [x0, y0, z0][k]);
    const v = (i: number, j: number, k: number) => coarse[(x0 + i) + cd[0] * ((y0 + j) + cd[1] * (z0 + k))], m = (a: number, b: number, t: number) => a + (b - a) * t;
    return m(m(m(v(0, 0, 0), v(1, 0, 0), tx), m(v(0, 1, 0), v(1, 1, 0), tx), ty), m(m(v(0, 0, 1), v(1, 0, 1), tx), m(v(0, 1, 1), v(1, 1, 1), tx), ty), tz);
  };
  const dimensions = dims(cell), values = new Float32Array(dimensions[0] * dimensions[1] * dimensions[2]), band = coarseCell * 1.8;
  let i = 0;
  for (let z = 0; z < dimensions[2]; z++) {
    for (let y = 0; y < dimensions[1]; y++) for (let x = 0; x < dimensions[0]; x++) {
      const px = at(dimensions, x, 0), py = at(dimensions, y, 1), pz = at(dimensions, z, 2), approx = sampleCoarse(px, py, pz);
      values[i++] = Math.abs(approx) < band ? exact(px, py, pz) : approx;
    }
    if (z % 6 === 5) await new Promise<void>(r => setTimeout(r, 0));
  }
  return { min: [bounds.min.x, bounds.min.y, bounds.min.z], max: [bounds.max.x, bounds.max.y, bounds.max.z], dimensions, values };
}
