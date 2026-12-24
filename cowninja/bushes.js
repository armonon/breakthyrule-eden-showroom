// Bushes to hide in: thick shrubs you cannot see into, each several clumps grown together. A clump is a dark lumpy
// core (so nothing shows through) under small cards painted with clusters of leaves, their normals pointing out from
// its middle so it shades as one soft mass. All bushes share two instanced meshes; one you push through is
// shaken (its instance matrix wobbles) and the leaves sway a little in the wind.
import * as THREE from 'three/webgpu';
import { texture, uv, positionLocal, vec3, vec4, sin, time, instanceIndex, hash, mix } from 'three/tsl';

function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const x = 20 + rnd() * 216, y = 20 + rnd() * 216, r = 6 + rnd() * 10, a = rnd() * Math.PI, k = .55 + rnd() * .55;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = `rgb(${Math.round((40 + rnd() * 40) * k)},${Math.round((70 + rnd() * 60) * k)},${Math.round((24 + rnd() * 26) * k)})`;
    g.beginPath(); g.ellipse(0, 0, r, r * .45, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(20,30,10,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// A shrub is several clumps growing into each other, each [x, height, z, size] in bush radii: a broad skirt and a few
// uneven crowns, so the outline is never a ball.
const CLUMPS = [[0, .5, 0, .74], [.56, .34, .12, .5], [-.5, .36, .34, .52], [.1, .34, -.58, .5], [-.46, .4, -.36, .44], [-.18, .98, .1, .42], [.34, .86, -.16, .36], [.3, .5, .56, .4]];
function template(r) {
  const pos = [], nor = [], uvs = [], idx = [], cp = [], ci = []; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ball = new THREE.IcosahedronGeometry(1, 1).attributes.position, t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), out = new THREE.Vector3(), v = new THREE.Vector3();
  CLUMPS.forEach(([ox, oy, oz, size], k) => {
    // The dark inside of the clump: a small lumpy ball.
    for (let i = 0; i < ball.count; i++) { v.fromBufferAttribute(ball, i); const n = size * r * .8 * (1 + .16 * Math.sin(v.x * 5 + v.z * 3 + k) + .1 * Math.sin(v.y * 7 + k * 2)); ci.push(cp.length / 3); cp.push(ox * r + v.x * n, Math.max(-.05, oy * r + v.y * n * .9), oz * r + v.z * n); }
    // Its leaves: small cards laid over it, facing out at a slant, none on the side that is inside the bush.
    for (let i = 0, want = Math.round(12 + size * 22), tries = 0; i < want && tries < 200; tries++) {
      const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, w = Math.sqrt(1 - u * u); out.set(w * Math.cos(th), u, w * Math.sin(th)); const e = size * r * (.8 + rnd() * .22), cx = ox * r + out.x * e, cy = oy * r + out.y * e * .92, cz = oz * r + out.z * e;
      if (cy < .04 || CLUMPS.some((o, j) => j !== k && Math.hypot(cx - o[0] * r, cy - o[1] * r, cz - o[2] * r) < o[3] * r * .72)) continue; i++;
      const S = r * (.3 + rnd() * .26); t1.set(rnd() - .5, 1, rnd() - .5).cross(out).normalize(); t2.crossVectors(out, t1).normalize().addScaledVector(out, .35 + rnd() * .3).normalize();
      out.y += .25; out.normalize(); const b = pos.length / 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + (t1.x * a + t2.x * c) * S * .5, Math.max(.02, cy + (t1.y * a + t2.y * c) * S * .5), cz + (t1.z * a + t2.z * c) * S * .5); nor.push(out.x, out.y, out.z); uvs.push((a + 1) / 2, (c + 1) / 2); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  });
  const core = new THREE.BufferGeometry(); core.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); core.setIndex(ci); core.computeVertexNormals();
  const cards = new THREE.BufferGeometry(); cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cards.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cards.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); cards.setIndex(idx);
  return { core, cards };
}

export function createBushes({ scene, spots, radius = 1.8 }) {
  const { core, cards } = template(radius * .75), map = leafTexture(), n = spots.length;
  const coreMat = new THREE.MeshStandardNodeMaterial({ color: 0x1d2a14, roughness: .95 });
  coreMat.colorNode = vec4(mix(vec3(.04, .07, .03), vec3(.08, .11, .05), hash(instanceIndex)), 1);
  const leafMat = new THREE.MeshStandardNodeMaterial({ roughness: .85, side: THREE.DoubleSide, alphaTest: .4 });
  const tex = texture(map); leafMat.colorNode = vec4(tex.rgb.mul(mix(vec3(.85, 1, .8), vec3(1.15, 1.05, .7), hash(instanceIndex.add(3)))), 1); leafMat.opacityNode = tex.a;
  leafMat.positionNode = positionLocal.add(vec3(sin(time.mul(1.4).add(positionLocal.y.mul(2)).add(hash(instanceIndex).mul(6))).mul(.03).mul(positionLocal.y), 0, 0));
  const coreMesh = new THREE.InstancedMesh(core, coreMat, n), leafMesh = new THREE.InstancedMesh(cards, leafMat, n);
  coreMesh.castShadow = leafMesh.castShadow = true; coreMesh.receiveShadow = leafMesh.receiveShadow = true; scene.add(coreMesh, leafMesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const list = spots.map(([x, z], i) => ({ x, z, r: radius, yaw: (i * 2.39) % 6.28, size: .9 + (i * 37 % 10) * .03, shake: 0, i }));
  function place(b, t = 0) {
    e.set(Math.sin(t * 18) * .05 * b.shake, b.yaw, Math.cos(t * 15) * .05 * b.shake); q.setFromEuler(e); p.set(b.x, 0, b.z); sc.set(b.size, b.size * (.95 + (b.i % 3) * .06), b.size);
    m4.compose(p, q, sc); coreMesh.setMatrixAt(b.i, m4); leafMesh.setMatrixAt(b.i, m4);
  }
  list.forEach(b => place(b)); coreMesh.instanceMatrix.needsUpdate = leafMesh.instanceMatrix.needsUpdate = true;
  function update(dt, t) {
    let moved = false;
    for (const b of list) if (b.shake > 0) { b.shake = Math.max(0, b.shake - dt * 1.8); place(b, t); moved = true; }
    if (moved) coreMesh.instanceMatrix.needsUpdate = leafMesh.instanceMatrix.needsUpdate = true;
  }
  return { list, update };
}
