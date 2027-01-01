// Your Eden character in the Garment Lab.
// Loads the showroom's character system (the same scripts showroom.html uses), finds the visitor's saved character
// (the creator stores it in localStorage), builds it with GardenCharacter, and can pose it for a cloth fitting:
// arms swung out to Form Studio's fitting A-pose, rotated into Form's frame (Z up, facing -Y, centred) and its skin
// baked into a static mesh the cloth solver can collide with.
const SCRIPTS = ['/movement-state.js', '/assets/character-human-base.js', '/assets/character-human-full.js', '/assets/character-human-assets.js',
  '/character-details.js', '/character-human-proxies.js', '/character-anim.js', '/character-motion.js', '/character-rocketbox.js',
  '/character-recipe.js', '/character-wardrobe.js', '/character-look.js', '/character-ara.js', '/character-model.js'];
// Fitting pose: arms 23° out, as on Form's own fitting body, so the drape that starts on Form's body carries over cleanly.
// Arms long enough to hang past the hip joints would put the hands in the path of a loose hem or a skirt (it snags and
// flares), so those swing out: 30° for tops and dresses (long sleeves still follow the arm out of Form's pose; at 40°
// they were left hanging) and 40° for legwear (trousers and skirts on a tall slim body measured cleaner).
const FORM_ARM_ANGLE = 23 * Math.PI / 180, LONG_ARM_TOP = 30 * Math.PI / 180, LONG_ARM_LEGWEAR = 40 * Math.PI / 180, ARM_LONG_BELOW = 0; // metres
export const LOWER_BODY_MATERIALS = /sweatpants|jeans|cargo|trousers|pants|uniform|denim|belt|cord|band/i;
// What the creator alone runs on: no stand-in bodies (half a megabyte) and no game characters.
const CREATOR = ['/movement-state.js', '/character-anim.js', '/character-motion.js', '/character-recipe.js', '/character-wardrobe.js', '/character-look.js', '/character-ara.js'];
let loading = null;

const scripts = new Map();
function script(src) {
  if (!scripts.has(src)) scripts.set(src, fetchScript(src).catch(error => { scripts.delete(src); throw error; }));
  return scripts.get(src);
}
function fetchScript(src) {
  return new Promise((resolve, reject) => {
    // async=false: scripts added together download in parallel but still run in the order they were added.
    const s = document.createElement('script'); s.src = src; s.async = false; s.dataset.labCharacter = src;
    s.onload = resolve; s.onerror = () => reject(new Error('Character files could not load.')); document.head.append(s);
  });
}
/**
 * The character system, once per page. Scripts must run in order (each registers globals the next uses).
 * `poseOnly`: the Lab's fitting room only stands its characters in the idle pose, so it loads a library of that one clip
 * (21 KB) instead of the game's whole set; pages that animate characters (the home page's crowd) leave it off.
 */
export function loadCharacterSystem({ poseOnly = false } = {}) {
  return loading ||= (async () => {
    if (poseOnly && !window.GardenAnim) window.GardenAnimURL ||= '/assets/anim/lab-clips.json?v=1';
    if (!window.GardenCharacter) await Promise.all(SCRIPTS.map(script));
    // Wait for it: posed before it arrives, a character stood in the procedural stance instead and measured differently.
    await window.GardenAnim?.load?.();
    const schema = await window.BTRAra.loadSchema();
    return { schema, R: window.BTRCharacterRecipe };
  })().catch(e => { loading = null; throw e; });
}

/** The newest version-2 character this browser saved (worn into Eden, or a creator draft). */
export function savedCharacter() {
  let best = null;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!/^eden-character-(draft|worn)-v2-/.test(key)) continue;
      const e = JSON.parse(localStorage.getItem(key) || 'null');
      if (e?.appearance?.version === 2 && (!best || (e.at || 0) > best.at)) best = { c: e.appearance, at: e.at || 0 };
    }
  } catch {}
  return best?.c || null;
}

/** A different real Eden character each time: random body, height, skin and hair, like the creator's Randomize. */
export function randomCharacter(schema, R) {
  const a = R.defaults(schema), rnd = (lo, hi) => lo + Math.random() * (hi - lo);
  for (const [k, s] of Object.entries(schema.numbers)) {
    if (s.tab === 'body' && s.simple) a[k] = +(k === 'height' ? rnd(.38, Math.min(s.max ?? .58, .58)) : rnd(Math.max(s.min ?? 0, -.7), Math.min(s.max ?? 1, .9))).toFixed(2);
  }
  if ('sex' in a) a.sex = Math.random() < .5 ? 0 : 1;
  for (const [k, s] of Object.entries(schema.choices)) if (s.tab === 'details') { const o = Object.keys(s.options); a[k] = o[Math.floor(Math.random() * o.length)]; }
  for (const [k, s] of Object.entries(schema.colors || {})) if (s.tab === 'details' && Array.isArray(s.options) && s.options.length) a[k] = s.options[Math.floor(Math.random() * s.options.length)];
  try { R.validate(schema, a); } catch { return { version: 2, appearance: R.defaults(schema), outfit: {}, metrics: { heightCm: 175 } }; }
  return { version: 2, name: 'Random model', appearance: a, outfit: {}, metrics: { heightCm: Math.round(rnd(a.sex ? 168 : 156, a.sex ? 196 : 184)) } };
}

/**
 * Builds the character and resolves once its generated body is in place (not the stand-in). With `top`, it wears the
 * creator's starter top (the plain black Core tee: "nobody starts undressed"), for fittings of legwear only.
 */
export async function buildCharacter(character, { timeout = 90000, top = false } = {}) {
  let outfit = {};
  if (top) {
    try { const W = window.BTRWardrobe; await W.load(); const e = W.entries().find(x => x.id === 'core-tee' && x.wearable) || W.entries().find(x => x.wearable && x.slot === 'top'); if (e) outfit = { items: [{ slot: 'top', config: W.defaultConfig(e, { color: 'black' }) }] }; } catch {}
  }
  return new Promise((resolve, reject) => {
    // The Lab dresses the body itself: store wardrobe pieces stay off, and the character wears its slimmest trousers
    // (in its own colour). The generator removes the skin hidden under clothing, so these trousers are the leg surface
    // that legwear drapes over and that hips and inseam are measured from.
    const def = { ...character, outfit, appearance: { ...character.appearance, baseBottom: 'uniform_trousers', baseShoes: 'sneakers' } };
    let model;
    try { model = window.GardenCharacter.create(window.THREE, def); } catch (e) { reject(e); return; }
    // A character already generated once on this page is fitted inside create() itself, before a ready callback
    // could be attached: it is ready now.
    if (model.characterId === 'ara3d') { resolve(model); return; }
    const timer = setTimeout(() => reject(new Error('Your character took too long to build.')), timeout);
    model.onCharacterReady = m => { clearTimeout(timer); resolve(m); };
  });
}

/**
 * Poses the model for a fitting and returns it in Form's frame:
 *  - `stage`: a group holding the live character, rotated and moved into Form space (show it in the scene);
 *  - `skin`: a static mesh of the posed skin in Form space (for Form's collision field and measurements);
 *  - `withBottoms`: the skin plus the default trousers, so tops drape over the trousers instead of under them;
 *  - `height`: metres.
 */
export function fitCharacter(T, model, { legwear = false } = {}) {
  const root = model.root;
  model.handle?.motion?.animate?.(0); // idle stance
  root.updateMatrixWorld(true);
  const bone = n => model.byName[n];
  const wp = n => n && new T.Vector3().setFromMatrixPosition(n.matrixWorld);
  // Wrist height at Form's angle against the hip joints (bone lengths do not depend on the pose).
  let angle = FORM_ARM_ANGLE;
  { const u = wp(bone('upperarm01.L')), l = wp(bone('lowerarm01.L')), w = wp(bone('wrist.L')), hip = wp(bone('upperleg01.L'));
    if (u && l && w && hip) { const reach = (u.distanceTo(l) + l.distanceTo(w)) * Math.cos(FORM_ARM_ANGLE), below = hip.y - (u.y - reach); model.armBelowHip = below; if (below > ARM_LONG_BELOW) angle = legwear ? LONG_ARM_LEGWEAR : LONG_ARM_TOP; } }
  model.fitArmDeg = angle * 180 / Math.PI;
  // Straighten the elbows and swing each arm out to Form's A-pose, in world space then back into the bone's frame.
  for (const side of ['L', 'R']) {
    const upper = bone('upperarm01.' + side), lower = bone('lowerarm01.' + side), wrist = bone('wrist.' + side);
    if (!upper || !lower || !wrist) continue;
    const out = Math.sign(new T.Vector3().setFromMatrixPosition(upper.matrixWorld).x - new T.Vector3().setFromMatrixPosition(root.matrixWorld).x) || (side === 'L' ? 1 : -1);
    const want = new T.Vector3(out * Math.sin(angle), -Math.cos(angle), 0).normalize();
    for (const [b, child] of [[upper, lower], [lower, wrist]]) {
      root.updateMatrixWorld(true);
      const a = new T.Vector3().setFromMatrixPosition(b.matrixWorld), c = new T.Vector3().setFromMatrixPosition(child.matrixWorld);
      const have = c.sub(a).normalize(), turn = new T.Quaternion().setFromUnitVectors(have, want);
      const parentWorld = new T.Quaternion(); b.parent.getWorldQuaternion(parentWorld);
      const boneWorld = new T.Quaternion(); b.getWorldQuaternion(boneWorld);
      b.quaternion.copy(parentWorld.clone().invert().multiply(turn.multiply(boneWorld)));
    }
  }
  root.updateMatrixWorld(true);
  // Arm length from the skeleton: shoulder joint to wrist, plus the shoulder point beyond the joint (~3 cm).
  const at = n => n && new T.Vector3().setFromMatrixPosition(n.matrixWorld);
  const arms = ['L', 'R'].map(sd => { const a = at(bone('upperarm01.' + sd)), b = at(bone('lowerarm01.' + sd)), c = at(bone('wrist.' + sd)); return a && b && c ? a.distanceTo(b) + b.distanceTo(c) + .03 : 0; }).filter(Boolean);
  const armLength = arms.length ? arms.reduce((x, y) => x + y) / arms.length : 0;
  // Bake the posed skin (CPU skinning) into world space, plus the default trousers for tops to rest over.
  const meshes = []; root.traverse(n => { if (n.isSkinnedMesh) meshes.push(n); });
  const skinMesh = meshes.find(n => /^skin$/i.test(n.material?.name || '')) || meshes[0];
  if (!skinMesh) throw new Error('Your character has no body mesh yet.');
  // The same sum as three's SkinnedMesh.getVertexPosition (morph targets, then each weight times bone world x bone
  // inverse on the bind-space point, then bind inverse and the mesh's world), with every bone's matrix multiplied once
  // instead of once per weight of every vertex: about ten times faster.
  const bake = mesh => {
    mesh.skeleton.update();
    const src = mesh.geometry, P = src.attributes.position, count = P.count, pos = new Float32Array(count * 3);
    const SI = src.attributes.skinIndex, SW = src.attributes.skinWeight;
    if (!SI || !SW) { const p = new T.Vector3(); for (let i = 0; i < count; i++) { mesh.getVertexPosition(i, p); p.applyMatrix4(mesh.matrixWorld); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; } }
    else {
      const bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses, B = new Float64Array(bones.length * 16), m = new T.Matrix4();
      for (let b = 0; b < bones.length; b++) { m.multiplyMatrices(bones[b].matrixWorld, inv[b]); B.set(m.elements, b * 16); }
      const bi = mesh.bindMatrix.elements, A = mesh.bindMatrixInverse.elements, W = mesh.matrixWorld.elements;
      const morphs = src.morphAttributes.position, infl = mesh.morphTargetInfluences, rel = src.morphTargetsRelative;
      const live = morphs && infl ? morphs.map((a, k) => [a, infl[k]]).filter(([, h]) => h !== 0) : [];
      const get = [SW.getX.bind(SW), SW.getY.bind(SW), SW.getZ.bind(SW), SW.getW.bind(SW)], gi = [SI.getX.bind(SI), SI.getY.bind(SI), SI.getZ.bind(SI), SI.getW.bind(SI)];
      for (let i = 0; i < count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        if (live.length) { let mx = 0, my = 0, mz = 0; for (const [a, h] of live) { const qx = a.getX(i), qy = a.getY(i), qz = a.getZ(i); if (rel) { mx += qx * h; my += qy * h; mz += qz * h; } else { mx += (qx - x) * h; my += (qy - y) * h; mz += (qz - z) * h; } } x += mx; y += my; z += mz; }
        const bx = bi[0] * x + bi[4] * y + bi[8] * z + bi[12], by = bi[1] * x + bi[5] * y + bi[9] * z + bi[13], bz = bi[2] * x + bi[6] * y + bi[10] * z + bi[14], bw = bi[3] * x + bi[7] * y + bi[11] * z + bi[15];
        let sx = 0, sy = 0, sz = 0;
        for (let k = 0; k < 4; k++) { const w = get[k](i); if (w === 0) continue; const o = gi[k](i) * 16; sx += w * (B[o] * bx + B[o + 4] * by + B[o + 8] * bz + B[o + 12] * bw); sy += w * (B[o + 1] * bx + B[o + 5] * by + B[o + 9] * bz + B[o + 13] * bw); sz += w * (B[o + 2] * bx + B[o + 6] * by + B[o + 10] * bz + B[o + 14] * bw); }
        let d = 1 / (A[3] * sx + A[7] * sy + A[11] * sz + A[15]);
        const ux = (A[0] * sx + A[4] * sy + A[8] * sz + A[12]) * d, uy = (A[1] * sx + A[5] * sy + A[9] * sz + A[13]) * d, uz = (A[2] * sx + A[6] * sy + A[10] * sz + A[14]) * d;
        d = 1 / (W[3] * ux + W[7] * uy + W[11] * uz + W[15]);
        pos[i * 3] = (W[0] * ux + W[4] * uy + W[8] * uz + W[12]) * d; pos[i * 3 + 1] = (W[1] * ux + W[5] * uy + W[9] * uz + W[13]) * d; pos[i * 3 + 2] = (W[2] * ux + W[6] * uy + W[10] * uz + W[14]) * d;
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); if (src.index) g.setIndex(src.index.clone());
    return g;
  };
  // Into Form's frame: Y up -> Z up, facing +Z -> facing -Y, centred on the body's own box.
  const toForm = new T.Matrix4().makeRotationX(Math.PI / 2);
  const skinGeo = ownBounds(bake(skinMesh)); skinGeo.applyMatrix4(toForm); skinGeo.computeBoundingBox();
  const box = skinGeo.boundingBox.clone(), centre = box.getCenter(new T.Vector3()), place = new T.Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z);
  skinGeo.applyMatrix4(place); skinGeo.computeBoundingBox();
  const skin = new T.Mesh(skinGeo, new T.MeshBasicMaterial());
  const bottoms = new T.Group(); bottoms.add(skin.clone());
  // Live mesh ↔ baked surface pairs, for hiding whatever ends up beneath a settled garment.
  const pairs = [{ live: skinMesh, baked: skin }];
  // The skin's detail overlay (pores, blush, stubble) sits on the skin and must sink with it, or it shows through.
  for (const m of meshes) if (/^skin details$/i.test(m.material?.name || '')) { const g = bake(m); g.applyMatrix4(toForm); g.applyMatrix4(place); pairs.push({ live: m, baked: new T.Mesh(g) }); }
  // Everything worn (fitting trousers, the starter top) is part of the surface; head details and shoes are not.
  const HEAD = /mouth|eye|teeth|tongue|hair|buzz|beard|brow|lash|earring|gold|pearl|boot|shoe|sneaker|sole|fleece|seams|^skin details$/i;
  for (const m of meshes) if (m !== skinMesh && !HEAD.test(m.material?.name || '')) { const g = bake(m); g.applyMatrix4(toForm); g.applyMatrix4(place); const baked = new T.Mesh(g, new T.MeshBasicMaterial()); bottoms.add(new T.Mesh(capped(g), baked.material)); pairs.push({ live: m, baked, lower: LOWER_BODY_MATERIALS.test(m.material?.name || ''), worn: true, discard: true }); if (!LOWER_BODY_MATERIALS.test(m.material?.name || '')) m.userData.labWorn = true; }
  // Hair and face details are not collision surface (spiky hair would hold a hood off the head), but whatever of them a
  // garment covers (a hood over hair, a collar over a beard) is hidden outright.
  // Shoes are solid for the cloth (a trouser hem lies over a boot) but are never sunk or hidden.
  for (const m of meshes) if (/boot|shoe|sneaker|sole|fleece/i.test(m.material?.name || '')) { const g = bake(m); g.applyMatrix4(toForm); g.applyMatrix4(place); bottoms.add(new T.Mesh(g, new T.MeshBasicMaterial())); }
  const HAIR = /hair|buzz|beard|brow|lash|earring|gold|pearl/i;
  for (const m of meshes) if (HAIR.test(m.material?.name || '')) { const g = bake(m); g.applyMatrix4(toForm); g.applyMatrix4(place); pairs.push({ live: m, baked: new T.Mesh(g), discard: true }); }
  const stage = new T.Group(); stage.add(root);
  stage.matrixAutoUpdate = false; stage.matrix.copy(place.clone().multiply(toForm)); stage.matrixWorldNeedsUpdate = true;
  // One static surface (skin + trousers) for tape-measuring hips and inseam, where the skin itself has been removed.
  // Only each part's own vertices (the shared buffer also holds the hair: long hair behind the back read as chest).
  const parts = bottoms.children.map(m => { const a = m.geometry.attributes.position.array, used = usedVertices(m.geometry), out = []; for (let i = 0; i < used.length; i++) if (used[i]) out.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); return out; });
  const merged = new Float32Array(parts.reduce((n, a) => n + a.length, 0));
  let o = 0; for (const a of parts) { merged.set(a, o); o += a.length; }
  const surfaceGeo = new T.BufferGeometry(); surfaceGeo.setAttribute('position', new T.BufferAttribute(merged, 3)); surfaceGeo.computeBoundingBox();
  return { stage, skin, withBottoms: bottoms, pairs, surface: new T.Mesh(surfaceGeo), height: box.max.z - box.min.z, armLength };
}

/**
 * Closes a worn garment's openings (waist, ankles, neck, cuffs) with a fan of triangles, for collision only. An open lip
 * has no clear inside, and cloth meeting it (a short tee's hem on a waistband) was pushed the wrong way and spiked.
 */
/** Which vertices a geometry's triangles use. A character's parts (skin, hair, beard, shoes) share one vertex buffer,
 *  each drawing its own triangles of it, so a part's own extent is that of the vertices its index names. */
function usedVertices(geo) {
  const n = geo.attributes.position.count, used = new Uint8Array(n);
  if (!geo.index) { used.fill(1); return used; }
  const idx = geo.index.array; for (let i = 0; i < idx.length; i++) used[idx[i]] = 1;
  return used;
}
/** Gives the baked skin a bounding box of its own vertices (three's computeBoundingBox reads the whole shared buffer:
 *  a mohawk or an afro made the body 10-15 cm taller, read as shoulders, and moved the whole fit), except at the
 *  bottom: the skin under shoes and trouser hems is cut away, so the floor is the lowest point of the whole buffer. */
function ownBounds(geo) {
  const used = usedVertices(geo), T = window.THREE;
  geo.computeBoundingBox = function () {
    const p = this.attributes.position, b = this.boundingBox || (this.boundingBox = new T.Box3()); b.makeEmpty(); const v = new T.Vector3();
    let floor = Infinity;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.z < floor) floor = v.z; if (used[i]) b.expandByPoint(v); }
    if (floor < b.min.z) b.min.z = floor;
    return b;
  };
  geo.computeBoundingBox();
  return geo;
}
function capped(geo) {
  const T = window.THREE, g = geo.index ? geo.clone() : geo.clone(), idx = g.index ? Array.from(g.index.array) : [...Array(g.attributes.position.count).keys()];
  const pos = g.attributes.position, edges = new Map();
  for (let t = 0; t < idx.length; t += 3) for (const [a, b] of [[idx[t], idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], idx[t]]]) { const k = a < b ? a + ':' + b : b + ':' + a; const e = edges.get(k); if (e) e.n++; else edges.set(k, { a, b, n: 1 }); }
  // Boundary edges keep their winding (a -> b as in the one triangle that uses them); chain them into loops.
  const next = new Map(); for (const e of edges.values()) if (e.n === 1) next.set(e.a, e.b);
  const seen = new Set(), verts = Array.from({ length: pos.count }, (_, i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]), extra = [];
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let v = start; while (v != null && !seen.has(v)) { seen.add(v); loop.push(v); v = next.get(v); }
    if (loop.length < 3) continue;
    const c = loop.reduce((s, i) => [s[0] + verts[i][0], s[1] + verts[i][1], s[2] + verts[i][2]], [0, 0, 0]).map(x => x / loop.length);
    const ci = verts.length + extra.length; extra.push(c);
    for (let k = 0; k < loop.length; k++) idx.push(loop[(k + 1) % loop.length], loop[k], ci);
  }
  if (!extra.length) return geo;
  const out = new T.BufferGeometry(), arr = new Float32Array((verts.length + extra.length) * 3);
  [...verts, ...extra].forEach((q, i) => arr.set(q, i * 3));
  out.setAttribute('position', new T.BufferAttribute(arr, 3)); out.setIndex(idx); out.computeVertexNormals(); out.computeBoundingBox();
  return out;
}

/** Hides the default trousers when the garment being fitted covers the legs (shorts, trousers, skirt, dress). */
export function showLowerBody(model, visible) {
  model.root.traverse(n => { if (n.isMesh && LOWER_BODY_MATERIALS.test(n.material?.name || '')) n.visible = visible; });
}

/**
 * Tape-measures the posed body (Form frame, millimetres) for pattern grading. Form's general-purpose estimator counts
 * the A-posed arms into the torso, so girths are taken from horizontal slices with the arms set apart: points are
 * split wherever there is a gap across the body and only the central group is measured (convex outline = tape line).
 */
export function measureBody(skin, base) {
  const pos = skin.geometry.attributes.position, n = pos.count, box = skin.geometry.boundingBox;
  const z0 = box.min.z, H = box.max.z - box.min.z;
  // Vertices sorted by height once, so each slice reads only its own band (about 60 slices are taken).
  const Z = new Float32Array(n); for (let i = 0; i < n; i++) Z[i] = pos.getZ(i);
  // Sorted with the native numeric sort on one packed key (height to 0.01 mm, then the index); a slice reads a hair
  // beyond its band and tests each vertex exactly, so the rounding never changes which vertices it takes.
  const keys = new Float64Array(n); for (let i = 0; i < n; i++) keys[i] = Math.round((Z[i] + 8) * 1e5) * 2097152 + i;
  keys.sort(); const order = new Uint32Array(n); for (let k = 0; k < n; k++) order[k] = keys[k] % 2097152;
  const first = z => { let lo = 0, hi = n; while (lo < hi) { const mid = (lo + hi) >> 1; if (Z[order[mid]] < z) lo = mid + 1; else hi = mid; } return lo; };
  const slice = (frac, band = .008) => {
    const z = z0 + H * frac, hit = [];
    for (let k = first(z - band - 1e-4); k < n && Z[order[k]] < z + band + 1e-4; k++) if (Math.abs(Z[order[k]] - z) < band) hit.push(order[k]);
    hit.sort((a, b) => a - b); // the mesh's own order, as before
    return hit.map(i => [pos.getX(i), pos.getY(i)]);
  };
  const centralGroup = pts => {
    if (pts.length < 8) return pts;
    pts.sort((a, b) => a[0] - b[0]);
    const groups = [[pts[0]]];
    for (let i = 1; i < pts.length; i++) { if (pts[i][0] - pts[i - 1][0] > .012) groups.push([]); groups.at(-1).push(pts[i]); }
    // Each group's centre once (the same sums in the same order as before, not recomputed for every comparison).
    const off = groups.map(g => Math.abs(g.reduce((s, p) => s + p[0], 0) / g.length));
    let best = 0; for (let k = 0; k < groups.length; k++) if (off[k] < off[best] || (off[k] === off[best] && groups[k].length > groups[best].length)) best = k;
    return groups[best];
  };
  const hullPerimeter = pts => {
    if (pts.length < 3) return 0;
    const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [], upper = [];
    for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
    for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
    const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
    return hull.reduce((s, q, i) => { const r = hull[(i + 1) % hull.length]; return s + Math.hypot(r[0] - q[0], r[1] - q[1]); }, 0);
  };
  // Girth at the widest / narrowest point of a band of heights, like a tailor finding the line.
  const girth = (from, to, pick) => { let best = null; for (let f = from; f <= to + 1e-9; f += .01) { const g = hullPerimeter(centralGroup(slice(f))); if (g > 0 && (best == null || pick(g, best))) best = g; } return best; };
  const bust = girth(.70, .75, (a, b) => a > b), waist = girth(.58, .64, (a, b) => a < b), hip = girth(.48, .54, (a, b) => a > b), neck = girth(.86, .89, (a, b) => a < b);
  // Crotch: the lowest height where the body no longer has a gap between the legs at the centre line.
  let crotch = .47;
  for (let f = .36; f <= .54; f += .005) { const c = slice(f, .004).filter(p => Math.abs(p[0]) < .012); if (c.length) { crotch = f; break; } }
  // Shoulder width: the body's span just under the shoulder tops (deltoids included), less the deltoid padding.
  let span = 0; for (let f = .80; f <= .825; f += .005) { const pts = slice(f); if (pts.length) { const xs = pts.map(p => p[0]); span = Math.max(span, Math.max(...xs) - Math.min(...xs)); } }
  const m = { ...base, height: Math.round(H * 1000) };
  if (span) m.shoulder = Math.round(clampRange(span * 1000 * .9, base.shoulder * .85, base.shoulder * 1.35));
  const sane = (v, ref, lo = .7, hi = 1.4) => v && v * 1000 > ref * lo && v * 1000 < ref * hi ? Math.round(v * 1000) : ref;
  m.bust = sane(bust, base.bust); m.waist = sane(waist, base.waist); m.hip = sane(hip, base.hip); m.neck = sane(neck, base.neck, .7, 1.3);
  // The tape at the neck also takes in hair and the slope of the trapezius: a neckline cut to it slides off the shoulder.
  m.neck = Math.round(clampRange(m.neck, base.neck * .9, base.neck * 1.06));
  m.inseam = Math.round(clampRange(crotch * H * 1000, H * 350, H * 560));
  return m;
}
const clampRange = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Height of the top of the shoulders (body surface at ±13–17 cm from the centre line, head excluded), in metres. */
export function shoulderTop(object) {
  let hi = -Infinity, lo = Infinity; const v = new (window.THREE.Vector3)(), band = [];
  object.updateMatrixWorld(true);
  object.traverse(n => { if (!n.isMesh) return; const p = n.geometry.attributes.position, used = usedVertices(n.geometry); for (let i = 0; i < p.count; i++) {
    if (!used[i]) continue; v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld); if (v.z > hi) hi = v.z; if (v.z < lo) lo = v.z;
    const x = Math.abs(v.x); if (x > .13 && x < .17) band.push(v.z);
  } });
  if (!band.length) return -Infinity;
  band.sort((a, b) => a - b);
  // From the chest up, the body at shoulder width is one surface up to the shoulders, then the neck (narrower) leaves a
  // gap. Stop at the first gap over 2.5 cm: big hair or ears out at shoulder width above it are not shoulders.
  const chest = lo + .7 * (hi - lo); let k = band.findIndex(z => z >= chest);
  if (k < 0) return band[band.length - 1];
  while (k + 1 < band.length && band[k + 1] - band[k] < .025) k++;
  return band[k];
}
/** Moves the fitted character (live model, collision meshes and box) up or down by dz metres. */
// Everything that is measured against the cloth moves: the skin, the collision surface, and what the cloth hides (worn pieces, hair).
export function shiftFit(fit, dz) {
  if (!dz) return;
  const seen = new Set();
  for (const mesh of [fit.skin, ...fit.withBottoms.children, ...(fit.pairs || []).map(p => p.baked)]) { if (seen.has(mesh.geometry)) continue; seen.add(mesh.geometry); mesh.geometry.translate(0, 0, dz); mesh.geometry.computeBoundingBox(); }
  fit.stage.matrix.premultiply(new (window.THREE.Matrix4)().makeTranslation(0, 0, dz)); fit.stage.matrixWorldNeedsUpdate = true;
}

// The showroom's character creator (the Eden dressing chamber), opened over the Lab. It saves on this device the way
// "Wear into Eden" does without an account (localStorage eden-character-worn-v2-guest), so the showroom picks the same
// character up next time; the Lab rebuilds its model when the creator closes with a new character.
let editor = null;
function stylesheet(href) {
  if (document.querySelector(`link[data-lab-character="${href}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.labCharacter = href; document.head.append(l);
}
let creator = null;
/**
 * Everything the creator needs, asked for at once; call it as soon as somebody reaches for its button. A page that has
 * no characters of its own gets the short list and a library of the creator's own poses (assets/anim/creator-clips.json).
 */
export function readyCreator() {
  return creator ||= (async () => {
    stylesheet('/character-creator.css?v=maker-1');
    const own = !window.GardenCharacter && !loading;
    if (own && !window.GardenAnim) window.GardenAnimURL ||= '/assets/anim/creator-clips.json?v=1';
    const parts = own ? CREATOR.map(script) : [loadCharacterSystem()];
    if (!window.lucide) parts.push(script('/assets/lucide.min.js'));
    if (!window.createCharacterEditor) parts.push(script('/character-creator.js?v=maker-1'));
    if (own) parts.push(script('/character-ara.js').then(() => Promise.all([window.GardenAnim?.load?.(), window.BTRAra.loadSchema(), window.BTRWardrobe?.load?.().catch(() => {}), window.BTRAra.starters(!savedCharacter()).catch(() => {})])));
    await Promise.all(parts);
  })().catch(error => { creator = null; throw error; });
}
export async function openCreator({ onSaved, wearLabel = '' } = {}) {
  await readyCreator();
  if (!editor) {
    editor = window.createCharacterEditor({ T: window.THREE, stopMoving() {}, draftOwner: () => 'guest', preview: false, wearLabel, save: async () => {} });
    document.getElementById('character-dialog')?.addEventListener('close', () => {
      const c = savedCharacter(), key = c && JSON.stringify(c);
      if (c && key !== editor.lastKey) { editor.lastKey = key; editor.onSaved?.(c); }
    });
  }
  const current = savedCharacter();
  editor.lastKey = current && JSON.stringify(current); editor.onSaved = onSaved;
  await editor.open(current);
}

/** Crotch height (metres, Form frame) of any body: the lowest height where the body crosses the centre line. */
export function crotchZ(object) {
  const T = window.THREE, v = new T.Vector3(), pts = []; object.updateMatrixWorld(true);
  object.traverse(n => { if (!n.isMesh) return; const p = n.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld); pts.push(v.x, v.z); } });
  let z0 = Infinity, z1 = -Infinity, cx = 0; for (let i = 0; i < pts.length; i += 2) { z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); cx += pts[i]; }
  cx /= pts.length / 2; const H = z1 - z0;
  for (let f = .36; f <= .6; f += .004) { const z = z0 + H * f; for (let i = 0; i < pts.length; i += 2) if (Math.abs(pts[i + 1] - z) < H * .003 && Math.abs(pts[i] - cx) < .012) return z; }
  return z0 + H * .47;
}
