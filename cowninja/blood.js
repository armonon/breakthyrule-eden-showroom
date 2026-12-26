// Blood that stays. Two pooled, instanced layers: floor splats (decals just above the ground, never removed, the
// oldest reused only when the pool is full) and airborne droplets that fall under gravity and leave a splat where
// they land. Saturated red is the one colour the grade keeps, so it reads from across the yard.
import * as THREE from 'three/webgpu';

const SPLATS = 420, DROPS = 160;

function splatTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.translate(64, 64);
  for (let i = 0; i < 26; i++) { // a body with thrown lobes and satellite drops
    const a = Math.random() * 6.283, r = i < 6 ? Math.random() * 14 : 16 + Math.random() * 40, s = i < 6 ? 16 + Math.random() * 14 : 2 + Math.random() * 7;
    g.fillStyle = `rgba(255,255,255,${i < 6 ? 1 : .9})`; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, s, s * (.5 + Math.random() * .5), a, 0, 6.283); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createBlood({ scene }) {
  const map = splatTexture();
  // Dark, nearly black where it lies thick (each splat has a shade of its own), and only half glossy: under the lamps
  // a mirror-smooth red goes pink.
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: map, transparent: true, depthWrite: false, roughness: .72, metalness: 0, envMapIntensity: .35, polygonOffset: true, polygonOffsetFactor: -2 });
  const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
  const floor = new THREE.InstancedMesh(plane, floorMat, SPLATS); floor.count = 0; floor.frustumCulled = false; floor.receiveShadow = true; scene.add(floor);
  floor.setColorAt(0, new THREE.Color(0x4a0504)); floor.instanceColor.array.fill(.1);
  // A drop is round, and pulled out along its flight.
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x6d0605, roughness: .34 }), DROPS); drops.count = DROPS; drops.frustumCulled = false; scene.add(drops);
  const live = Array.from({ length: DROPS }, () => ({ alive: false, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, r: .02 })), growing = [], tint = new THREE.Color(), way = new THREE.Vector3();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0), hidden = new THREE.Matrix4().makeTranslation(0, -50, 0);
  for (let i = 0; i < DROPS; i++) drops.setMatrixAt(i, hidden);
  let next = 0, used = 0, total = 0;

  // `along`: the way it was flying when it hit, which draws it out. Every splat spreads into place in a moment (a pool
  // takes its time); it never just appears.
  function splat(x, z, size = .6, along = null) {
    const i = next; next = (next + 1) % SPLATS; used = Math.min(SPLATS, used + 1); total++;
    const sx = size * (.8 + Math.random() * .5), sz = size * (.8 + Math.random() * .5), far = along ? Math.min(2.6, 1 + Math.hypot(along[0], along[1]) * .22) : 1;
    const g = { i, x, z, y: .012 + (i % 9) * .0006, a: along ? Math.atan2(along[0], along[1]) : Math.random() * 6.283, sx: sx / Math.sqrt(far), sz: sz * far, t: 0, T: size > .6 ? .9 : .12 };
    for (let k = growing.length; k--;) if (growing[k].i === i) growing.splice(k, 1); growing.push(g); lay(g, .35);
    const shade = Math.max(0, 1 - size) * .5 + Math.random() * .3; floor.setColorAt(i, tint.setRGB(.052 + shade * .075, .0022 + shade * .002, .0018 + shade * .0016)); floor.instanceColor.needsUpdate = true; floor.count = used;
  }
  function lay(g, k) { q.setFromAxisAngle(yAxis, g.a); s.set(g.sx * k, 1, g.sz * k); p.set(g.x, g.y, g.z); floor.setMatrixAt(g.i, m.compose(p, q, s)); floor.instanceMatrix.needsUpdate = true; }
  // A spray: droplets thrown along (vx, vz) with spread and lift, plus an immediate splat under the wound.
  function burst(x, y, z, vx, vz, n = 12) {
    if (n > 4) splat(x + vx * .04, z + vz * .04, .35 + Math.min(.5, n * .025), [vx * .4, vz * .4]);
    for (let k = 0; k < n; k++) { const d = live.find(d => !d.alive); if (!d) break;
      d.alive = true; d.r = .009 + Math.random() ** 2 * .02; d.x = x + (Math.random() - .5) * .3; d.y = y + Math.random() * .4; d.z = z + (Math.random() - .5) * .3;
      d.vx = vx * (.25 + Math.random() * .5) + (Math.random() - .5) * 4; d.vy = 2.5 + Math.random() * 5; d.vz = vz * (.25 + Math.random() * .5) + (Math.random() - .5) * 4; }
  }
  function update(dt) {
    for (let k = growing.length; k--;) { const g = growing[k]; g.t += dt; const u = Math.min(1, g.t / g.T); lay(g, .35 + .65 * (1 - (1 - u) * (1 - u))); if (u >= 1) growing.splice(k, 1); }
    let changed = false;
    live.forEach((d, i) => {
      if (!d.alive) return; changed = true;
      d.vy -= 19 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y <= .02) { d.alive = false; splat(d.x, d.z, .05 + d.r * 7 + Math.random() * .08, [d.vx, d.vz]); drops.setMatrixAt(i, hidden); return; }
      p.set(d.x, d.y, d.z); way.set(d.vx, d.vy, d.vz); const v = way.length(); q.setFromUnitVectors(yAxis, way.divideScalar(v || 1)); s.set(d.r, d.r * (1 + Math.min(2.4, v * .16)), d.r); drops.setMatrixAt(i, m.compose(p, q, s));
    });
    if (changed) drops.instanceMatrix.needsUpdate = true;
  }
  // A clean floor (a retry without reloading the page).
  function reset() { floor.count = 0; growing.length = 0; next = 0; used = 0; total = 0; for (let i = 0; i < DROPS; i++) { live[i].alive = false; drops.setMatrixAt(i, hidden); } drops.instanceMatrix.needsUpdate = true; }
  // For compiling behind the loading bar: one splat drawn (out of sight, below the ground).
  function warm() { floor.setMatrixAt(0, m.makeTranslation(0, -50, 0)); floor.instanceMatrix.needsUpdate = true; floor.count = 1; return () => { floor.count = used; }; }
  return { splat, burst, update, reset, warm, inspect: () => ({ splats: used, total }) };
}
