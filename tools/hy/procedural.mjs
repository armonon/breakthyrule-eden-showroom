// Procedural hy product sources that have no standalone mesh in the repository.
//
// boots: a standalone build of the character creator's boots (tools/character/ara-ext/boots.ts, id
// btr_sheepskin_boots). There the boot is wrapped round a character's foot at run time and nothing is exported, so
// this rebuilds the same design on a fixed last with the same measurements: rounded toe (6.4 cm toe box), flat
// 3.6 cm sole in six rings, soft straight shaft 21 cm above the ankle with a 5.9 cm minimum radius, 0.32 cm slouch
// folds, 0.5 cm flare at the top, 1.15 cm cuff cord, 0.13 cm seams round the ankle and up the back.
const cm = v => v / 100;
const smooth01 = x => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const SIDES = 72;

function loft(THREE, rings, closedCaps = [false, false]) {
  const n = rings[0].length, pos = [], idx = [];
  for (const ring of rings) for (const p of ring) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + (k + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c);
  }
  const cap = (ringIndex, flip) => { const ring = rings[ringIndex], base = pos.length / 3; let cx = 0, cz = 0; for (const p of ring) { cx += p[0] / n; cz += p[2] / n; } pos.push(cx, ring[0][1], cz); for (let k = 0; k < n; k++) { const a = ringIndex * n + k, b = ringIndex * n + (k + 1) % n; flip ? idx.push(base, b, a) : idx.push(base, a, b); } };
  if (closedCaps[0]) cap(0, true); if (closedCaps[1]) cap(rings.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function cord(THREE, points, radius, closed) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed);
  return new THREE.TubeGeometry(curve, points.length * 3, radius, 10, closed);
}

// The sole's outline as a radius for every direction round the shaft's centre (which sits over the ankle).
function footRadius() {
  const outline = [], N = 400, heel = -cm(8.6), toe = cm(19.6);
  for (let i = 0; i < N; i++) {
    const t = i / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const z = (heel + toe) / 2 + (toe - heel) / 2 * Math.sign(c) * Math.pow(Math.abs(c), 0.72);
    const along = (z - heel) / (toe - heel), half = cm(4.5) + cm(1.45) * smooth01(along / 0.62) - cm(0.5) * smooth01((along - 0.72) / 0.28);
    const side = Math.sign(s) * Math.pow(Math.abs(s), 0.78), x = half * side + (side > 0 ? cm(0.35) : 0) * smooth01(along / 0.7);
    outline.push([x, z]);
  }
  const radius = new Float32Array(SIDES);
  for (let k = 0; k < SIDES; k++) { const a = k / SIDES * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); let best = 0; for (const [x, z] of outline) { const along = x * dx + z * dz, off = Math.abs(x * dz - z * dx); if (along > 0 && off < cm(0.5)) best = Math.max(best, Math.hypot(x, z)); } radius[k] = best || cm(6); }
  for (let pass = 0; pass < 4; pass++) { const copy = radius.slice(); for (let k = 0; k < SIDES; k++) radius[k] = (copy[(k + SIDES - 1) % SIDES] + 2 * copy[k] + copy[(k + 1) % SIDES]) / 4; }
  return radius;
}

function boot(THREE, side, palette, probe = {}) {
  const foot = footRadius(), group = new THREE.Group(), ground = cm(2.1);
  const mat = (name, color, roughness, extra = {}) => new THREE.MeshPhysicalMaterial({ name, color, roughness, metalness: 0, side: THREE.DoubleSide, ...extra });
  const suede = mat('Sheepskin boot', palette.suede, 0.97, { sheen: 0.55, sheenRoughness: 0.75, sheenColor: palette.sheen, side: THREE.DoubleSide });
  const ringAt = (y, radiusOf) => Array.from({ length: SIDES }, (_, k) => { const a = k / SIDES * Math.PI * 2, r = radiusOf(k, a); return [side * Math.sin(a) * r, y, Math.cos(a) * r]; });

  // Sole: six rings, as in the source (a top edge, a welt, the wall, and a rounded bottom edge).
  const sTop = ground + cm(1.5), sBot = 0, soleRings = [[sTop, 0.5], [sTop - cm(0.3), 0.08], [sTop - cm(0.8), 0], [sBot + cm(0.5), 0], [sBot + cm(0.12), 0.25], [sBot, 0.6]].map(([y, inset]) => ringAt(y, k => foot[k] + cm(0.55) - cm(inset)));
  group.add(new THREE.Mesh(loft(THREE, soleRings.reverse(), [true, true]), mat('Sheepskin boot sole', palette.sole, 0.9)));

  // Upper and shaft as one lofted surface: the sole's outline rounds over the toe, climbs the instep and becomes the
  // shaft's straight tube.
  const ankle = ground + cm(9.5), collar = ground + cm(12.2), top = ankle + cm(21), toeH = ground + cm(6.4), base = sTop - cm(0.2);
  const shaftR = (k, a, t) => { let r = cm(6.15) + (probe.noFlare ? 0 : cm(0.5) * smooth01((t - 0.75) / 0.25)); r += cm(0.32) * Math.sin(t * 5.2 + 1.3 * Math.sin(a + side) + Math.sin(a * 2 + side * 5) * 0.9) * Math.sin(Math.PI * Math.min(1, t * 1.1)); return r; };
  const rings = [], info = [], rows = 64;
  for (let i = 0; i <= rows; i++) {
    const y = base + (top - base) * Math.pow(i / rows, 1.15), t = Math.max(0, (y - collar) / (top - collar));
    let g; if (y <= toeH) { const u = (y - base) / (toeH - base); g = 1 - 0.3 * (1 - Math.sqrt(Math.max(0, 1 - u * u))); } else g = 0.7 * (1 - smooth01((y - toeH) / (collar - toeH))) ** 1.6;
    const ring = ringAt(y, (k, a) => { const s = shaftR(k, a, t), full = foot[k] + cm(0.35); return y >= collar ? s : s + Math.max(0, full - s) * g + Math.min(0, full - s) * smooth01(1 - (y - base) / (collar - base)); });
    rings.push(ring); info.push({ y, t });
  }
  group.add(new THREE.Mesh(loft(THREE, rings), suede));
  const topRing = rings[rows].map(p => [p[0], p[1] + cm(0.3), p[2]]);
  group.add(new THREE.Mesh(cord(THREE, topRing, cm(1.15), true), mat('Sheepskin boot fleece', palette.fleece, 1, { sheen: 0.8, sheenRoughness: 0.9, sheenColor: palette.sheen })));
  // Inside of the shaft, so the opening reads as lined rather than hollow.
  // Floor inside the shaft, so the opening does not show the ground through the boot.
  const floorY = top - cm(7), floor = new THREE.Mesh(new THREE.CircleGeometry(cm(5.9), 48).rotateX(-Math.PI / 2), mat('Sheepskin boot fleece lining', palette.fleece, 1)); floor.position.y = floorY; if (!probe.noFloor) group.add(floor);
  const seamMat = mat('Sheepskin boot seams', palette.seams, 0.9);
  const out = (p, d) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] + p[0] / l * d, p[1], p[2] + p[2] / l * d]; };
  const ankleRow = info.findIndex(r => r.y >= collar + cm(1.2)), back = SIDES / 2;
  group.add(new THREE.Mesh(cord(THREE, rings[ankleRow].map(p => out(p, cm(0.08))), cm(0.13), true), seamMat));
  group.add(new THREE.Mesh(cord(THREE, rings.filter((_, i) => i >= ankleRow).map(r => out(r[back], cm(0.08))), cm(0.13), false), seamMat));
  group.userData.top = top; return group;
}

const BOOT_PALETTES = {
  // The colours named in boots.ts.
  white: { suede: '#f3f0e9', sole: '#ece8df', fleece: '#fbf9f4', seams: '#e2ddd2', sheen: '#ffffff' },
  // Proposed hy colour direction, not in the source.
  black: { suede: '#1c1c1d', sole: '#141414', fleece: '#2a2a2b', seams: '#0f0f10', sheen: '#6a6a6e' }
};

export function build(THREE, name, job) {
  if (name === 'boots' || name === 'boot') {
    const palette = BOOT_PALETTES[job.color] || BOOT_PALETTES.white, root = new THREE.Group();
    const left = boot(THREE, 1, palette, job.probe); root.add(left);
    if (name === 'boots') { left.position.set(cm(8), 0, 0); left.rotation.y = -0.1; const right = boot(THREE, -1, palette, job.probe); right.position.set(-cm(8), 0, -cm(3)); right.rotation.y = 0.16; root.add(right); }
    return root;
  }
  throw new Error(`no procedural source named ${name}`);
}
