// BREAKLINE arena: the Proving Hall. An original, point-symmetric block arena: two launch bays behind light barriers,
// low and full cover, a centre tower with steps, two side towers. Everything solid is an axis-aligned box, so the
// shared movement (player-movement.js + parkour.js) can vault and climb it, bullets can be traced against it, and the
// bots' walking grid is made from it.
const T = () => window.THREE;

export const BOUNDS = { minX: -27, maxX: 27, minZ: -17, maxZ: 17 };
export const BAY_X = 22.2;          // barrier line; the bays are beyond |x| > BAY_X
export const PAD_X = 19.5;          // flag capture pads
export const TEAM = [
  { name: 'EMBER', color: 0xff8a2a, css: '#ff8a2a', side: -1 },
  { name: 'TIDE', color: 0x2ad4ff, css: '#2ad4ff', side: 1 },
];

// Half the cover as [cx, cz, w, d, h]; the other half is the same turned about the centre.
const HALF = [
  [-17.2, -6.5, 1.1, 4.2, 1.1], [-17.2, 6.5, 1.1, 4.2, 1.1],
  [-12.5, 0, 2.2, 2.2, 2.6],
  [-12.5, -11.5, 4.4, 1.1, 2.6], [-12.5, 11.2, 3.6, 1.1, 1.15],
  [-7.6, -5.2, 1.2, 1.2, 1.15], [-7.4, 5.4, 3.2, 1.2, 2.6],
  [-6.2, -12.6, 2.6, 2.6, 3.5], [-6.2, -10.4, 2.6, 1.8, 1.6],      // side tower and its step
  [-3.4, 8.6, 1.2, 3.2, 1.15], [-3.6, -3.6, 1.2, 1.2, 2.6],
  [-21, -13.5, 1.1, 2.4, 1.6], [-21, 13.5, 1.1, 2.4, 1.6],
];
// The middle is open floor ringed by four pillars and two low walls: the long rifle and the neutral flag sit in it.
const CENTRE = [[2.9, 2.9, 1.3, 1.3, 2.6], [-2.9, 2.9, 1.3, 1.3, 2.6], [2.9, -2.9, 1.3, 1.3, 2.6], [-2.9, -2.9, 1.3, 1.3, 2.6], [0, 5.4, 3, .9, 1.15], [0, -5.4, 3, .9, 1.15]];

function boxOf([cx, cz, w, d, h], kind = 'cover') {
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY: 0, maxY: h, kind };
}

export function layout() {
  const boxes = [];
  for (const b of HALF) { boxes.push(boxOf(b)); boxes.push(boxOf([-b[0], -b[1], b[2], b[3], b[4]])); }
  for (const b of CENTRE) boxes.push(boxOf(b));
  // Perimeter walls (tall, not climbable to the top: 60 m tops count as walls only for parkour).
  const H = 7, t = 1;
  boxes.push({ minX: BOUNDS.minX - t, maxX: BOUNDS.maxX + t, minZ: BOUNDS.minZ - t, maxZ: BOUNDS.minZ, minY: 0, maxY: H, kind: 'wall' });
  boxes.push({ minX: BOUNDS.minX - t, maxX: BOUNDS.maxX + t, minZ: BOUNDS.maxZ, maxZ: BOUNDS.maxZ + t, minY: 0, maxY: H, kind: 'wall' });
  boxes.push({ minX: BOUNDS.minX - t, maxX: BOUNDS.minX, minZ: BOUNDS.minZ, maxZ: BOUNDS.maxZ, minY: 0, maxY: H, kind: 'wall' });
  boxes.push({ minX: BOUNDS.maxX, maxX: BOUNDS.maxX + t, minZ: BOUNDS.minZ, maxZ: BOUNDS.maxZ, minY: 0, maxY: H, kind: 'wall' });
  // Bay side walls: each bay is a 7 m wide mouth in the middle of its end.
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? BOUNDS.minX : BAY_X, x1 = s < 0 ? -BAY_X : BOUNDS.maxX;
    boxes.push({ minX: x0, maxX: x1, minZ: BOUNDS.minZ, maxZ: -4.6, minY: 0, maxY: H, kind: 'wall' });
    boxes.push({ minX: x0, maxX: x1, minZ: 4.6, maxZ: BOUNDS.maxZ, minY: 0, maxY: H, kind: 'wall' });
  }
  const barriers = [-1, 1].map(s => ({ minX: s * BAY_X - .15, maxX: s * BAY_X + .15, minZ: -4.6, maxZ: 4.6, minY: 0, maxY: H, kind: 'barrier', up: true, side: s }));
  boxes.push(...barriers);
  const spawns = [-1, 1].map(s => [-2.7, -0.9, 0.9, 2.7].map(z => ({ x: s * 25.2, z, yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2 })));
  const landings = [-1, 1].map(s => [-7.5, -2.5, 2.5, 7.5].map(z => ({ x: s * 15.2, z })));
  const pickups = [
    { kind: 'halflight', x: 0, z: 0, y: 0 },
    { kind: 'breach', x: -6.2, z: -12.6, y: 3.5 }, { kind: 'breach', x: 6.2, z: 12.6, y: 3.5 },
    { kind: 'lancer', x: -12.5, z: 0, y: 2.6 }, { kind: 'lancer', x: 12.5, z: 0, y: 2.6 },
    { kind: 'frag', x: -9.5, z: 9.6, y: 0 }, { kind: 'frag', x: 9.5, z: -9.6, y: 0 },
  ];
  return { boxes, barriers, spawns, landings, pickups };
}

// Kinds that can be stood on: cover, the steps of a stair and a raised deck. 'post' and 'roof' cannot.
export const walkable = b => b.kind === 'cover' || b.kind === 'step' || b.kind === 'deck';

// The shared movement wants walls as [cx, cz, w, d, top] and walkable tops as surfaces.
export function movementWorld(boxes) {
  const walls = [], surfaces = [];
  for (const b of boxes) {
    const w = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, b.maxZ - b.minZ, walkable(b) || b.kind === 'post' ? b.maxY : 60];
    if (b.minY > 0) w.push(b.minY);   // a bottom: you pass underneath
    walls.push(w); b.wall = w;
    if (walkable(b)) { const s = { minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, top: b.maxY, bottom: b.minY }; surfaces.push(s); b.surface = s; }
  }
  return { walls, surfaces };
}

export function setBarrier(b, up) {
  b.up = up;
  if (b.wall) { if (up) { b.wall[0] = (b.minX + b.maxX) / 2; b.wall[1] = 0; b.wall[2] = b.maxX - b.minX; b.wall[3] = b.maxZ - b.minZ; b.wall[4] = 60; } else { b.wall[1] = 1e6; b.wall[2] = 0; b.wall[3] = 0; b.wall[4] = -10; } }
  if (b.mesh) b.mesh.visible = up;
}

export const solidBoxes = boxes => boxes.filter(b => b.kind !== 'barrier' || b.up);

// Ray against every solid box: distance to the first hit or Infinity.
export function rayBoxes(boxes, ox, oy, oz, dx, dy, dz, max = 200) {
  let best = max, hitBox = null;
  for (const b of boxes) {
    if (b.kind === 'barrier' && !b.up) continue;
    let t0 = 0, t1 = best;
    const slab = (o, d, lo, hi) => {
      if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
      let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a];
      if (a > t0) t0 = a; if (c < t1) t1 = c; return t0 <= t1;
    };
    if (slab(ox, dx, b.minX, b.maxX) && slab(oy, dy, b.minY, b.maxY) && slab(oz, dz, b.minZ, b.maxZ) && t0 < best) { best = t0; hitBox = b; }
  }
  // The floor.
  if (dy < -1e-6) { const t = -oy / dy; if (t > 0 && t < best) { best = t; hitBox = 'floor'; } }
  return { t: best, box: hitBox };
}

export function floorAt(boxes, x, z, below = 99) {
  let top = 0;
  for (const b of boxes) if (walkable(b) && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.maxY <= below + .05) top = Math.max(top, b.maxY);
  return top;
}

// Walking grid for the bots: 0.5 m cells, blocked where a body would touch cover.
export function navGrid(boxes, R = .5) {
  const S = .5, nx = Math.round((BOUNDS.maxX - BOUNDS.minX) / S), nz = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / S);
  const blocked = new Uint8Array(nx * nz);
  const cx = i => BOUNDS.minX + (i + .5) * S, cz = j => BOUNDS.minZ + (j + .5) * S;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = cx(i), z = cz(j);
    for (const b of boxes) { if (b.kind === 'barrier' || b.maxY < .4 || b.minY > 1.9) continue; if (x > b.minX - R && x < b.maxX + R && z > b.minZ - R && z < b.maxZ + R) { blocked[j * nx + i] = 1; break; } }
  }
  const cell = (x, z) => [Math.max(0, Math.min(nx - 1, Math.floor((x - BOUNDS.minX) / S))), Math.max(0, Math.min(nz - 1, Math.floor((z - BOUNDS.minZ) / S)))];
  const free = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && !blocked[j * nx + i];
  function nearestFree(i, j) { if (free(i, j)) return [i, j]; for (let r = 1; r < 12; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (free(i + di, j + dj)) return [i + di, j + dj]; return [i, j]; }
  // Straight walk between two points without touching a blocked cell.
  function clear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .25); for (let k = 1; k <= n; k++) { const [i, j] = cell(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n); if (!free(i, j)) return false; } return true; }
  // A* with 8 neighbours and an octile heuristic; the path is straightened by line-of-walk.
  function path(x0, z0, x1, z1) {
    const [si, sj] = nearestFree(...cell(x0, z0)), [ti, tj] = nearestFree(...cell(x1, z1));
    const N = nx * nz, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const start = sj * nx + si, goal = tj * nx + ti; g[start] = 0;
    // Binary heap of [f, k].
    const heap = [[0, start]];
    const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const h = k => { const i = k % nx, j = (k / nx) | 0, a = Math.abs(i - ti), b = Math.abs(j - tj); return Math.max(a, b) + .414 * Math.min(a, b); };
    let found = false, guard = 0;
    while (heap.length && guard++ < 20000) {
      const [, cur] = pop();
      if (closed[cur]) continue; closed[cur] = 1; if (cur === goal) { found = true; break; }
      const ci = cur % nx, cj = (cur / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (!free(i, j)) continue;
        if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue;
        const k = j * nx + i, ng = g[cur] + (di && dj ? 1.414 : 1);
        if (ng < g[k]) { g[k] = ng; from[k] = cur; push([ng + h(k), k]); }
      }
    }
    if (!found) return [[x1, z1]];
    const pts = []; for (let k = goal; k !== -1; k = from[k]) pts.push([cx(k % nx), cz((k / nx) | 0)]);
    pts.reverse(); pts[pts.length - 1] = [x1, z1];
    const out = []; let ax = x0, az = z0, k = 0;
    while (k < pts.length) { let far = k; for (let m = pts.length - 1; m > k; m--) if (clear(ax, az, pts[m][0], pts[m][1])) { far = m; break; } out.push(pts[far]); [ax, az] = pts[far]; k = far + 1; }
    return out;
  }
  return { path, clear, free: (x, z) => free(...cell(x, z)), cell, nx, nz };
}

// ---- The look: dark stone floor with brass seams, pale concrete blocks with lit edges, team light at each end.
function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#3a3c42'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { const v = 48 + Math.random() * 22; g.fillStyle = `rgba(${v},${v + 2},${v + 6},.5)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 8, 2 + Math.random() * 8); }
  g.strokeStyle = 'rgba(190,160,100,.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509);
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(27, 17); t.anisotropy = 8; t.colorSpace = T().SRGBColorSpace; return t;
}
function blockTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const v = 150 + Math.random() * 60; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.35)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 126, 256, 4); g.fillRect(126, 0, 4, 256);
  const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.colorSpace = T().SRGBColorSpace; return t;
}

export function buildArena(scene, L) {
  const THREE = T(), root = new THREE.Group(); root.name = 'Proving Hall'; scene.add(root);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS.maxX - BOUNDS.minX, BOUNDS.maxZ - BOUNDS.minZ), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: .55, metalness: .15 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const tex = blockTexture(), edge = new THREE.LineBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .55 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a4e58, roughness: .8, metalness: .1 });
  // Static blocks are merged: one draw for all cover, one for the walls, one for the edges, one per strip colour.
  const coverGeos = [], wallGeos = [], edgeGeos = [], stripGeos = {};
  for (const b of L.boxes) {
    const w = b.maxX - b.minX, d = b.maxZ - b.minZ, h = b.maxY - b.minY;
    if (b.kind === 'barrier') {
      const side = b.side < 0 ? 0 : 1, m = new THREE.Mesh(new THREE.BoxGeometry(w, 4.2, d), new THREE.MeshBasicMaterial({ color: TEAM[side].color, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      m.position.set((b.minX + b.maxX) / 2, 2.1, (b.minZ + b.maxZ) / 2); root.add(m); b.mesh = m; continue;
    }
    const g = new THREE.BoxGeometry(w, h, d);
    // UVs in metres so the concrete texture keeps its scale on every block.
    const uv = g.attributes.uv, pos = g.attributes.position, nrm = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)); const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i); uv.setXY(i, ny > .5 ? px / 2 : nx > .5 ? pz / 2 : px / 2, ny > .5 ? pz / 2 : py / 2); }
    const cx0 = (b.minX + b.maxX) / 2, cz0 = (b.minZ + b.maxZ) / 2, cy0 = (b.minY + b.maxY) / 2;
    (b.kind === 'wall' ? wallGeos : coverGeos).push(g.clone().translate(cx0, cy0, cz0));
    if (walkable(b)) { edgeGeos.push(new THREE.EdgesGeometry(g).translate(cx0, cy0, cz0));
      // A glowing strip round the top, tinted by which half of the hall it is in.
      const cx = (b.minX + b.maxX) / 2, tint = Math.abs(cx) < 1 ? 0xfff1d6 : cx < 0 ? TEAM[0].color : TEAM[1].color;
      (stripGeos[tint] ??= []).push(new THREE.BoxGeometry(w + .02, .05, d + .02).translate(cx, b.maxY - .06, (b.minZ + b.maxZ) / 2)); }
  }
  const merge = window.ShowroomBufferGeometryUtils.mergeGeometries;
  const cover = new THREE.Mesh(merge(coverGeos), new THREE.MeshStandardMaterial({ map: tex, roughness: .7, metalness: .05, color: 0xffffff })); cover.castShadow = cover.receiveShadow = true; root.add(cover);
  const walls = new THREE.Mesh(merge(wallGeos), wallMat); walls.receiveShadow = true; root.add(walls);
  root.add(new THREE.LineSegments(merge(edgeGeos), edge));
  for (const [tint, geos] of Object.entries(stripGeos)) root.add(new THREE.Mesh(merge(geos), new THREE.MeshBasicMaterial({ color: +tint })));
  // Team light washes on the end walls, launch pads and capture pads.
  const glow = (color, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
  const pads = [];
  for (const s of [0, 1]) {
    const sx = TEAM[s].side, c = TEAM[s].color;
    glow(c, 7, 5, sx * (BOUNDS.maxX - .02), 3, 0, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const sp of L.spawns[s]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .08, 24), new THREE.MeshBasicMaterial({ color: c })); p.position.set(sp.x, .04, sp.z); root.add(p); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(sx * PAD_X, .03, 0); root.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .12, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(sx * PAD_X, .025, 0); root.add(disc);
    pads.push({ ring, disc });
    // Lane stripes in the team colour leading out of the bay.
    for (const z of [-4.2, 4.2]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(4.8, .08), new THREE.MeshBasicMaterial({ color: c })); st.rotation.x = -Math.PI / 2; st.position.set(sx * 24.6, .02, z); root.add(st); }
  }
  // Centre mark where the neutral flag stands.
  const mark = new THREE.Mesh(new THREE.RingGeometry(.9, 1.05, 40), new THREE.MeshBasicMaterial({ color: 0xfff1d6, side: THREE.DoubleSide })); mark.rotation.x = -Math.PI / 2; mark.position.set(0, .03, 0); root.add(mark);
  // Ceiling of lights: long strips high up, drawn as unlit planes (no extra light sources).
  for (let x = -24; x <= 24; x += 8) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.4, 30), new THREE.MeshBasicMaterial({ color: 0xfff4e0 })); s.rotation.x = Math.PI / 2; s.position.set(x, 12, 0); root.add(s); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 12.1; root.add(ceil);
  return { root, pads, dispose: () => disposeTree(scene, root) };
}

// Frees everything a map put on the GPU: its geometry, materials and textures.
export function disposeTree(scene, root) {
  const done = new Set(), drop = o => { if (o && !done.has(o)) { done.add(o); o.dispose?.(); } };
  root.traverse(o => { drop(o.geometry); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) drop(v); drop(m); } if (o.isInstancedMesh) o.dispose(); });
  scene.remove(root);
}
