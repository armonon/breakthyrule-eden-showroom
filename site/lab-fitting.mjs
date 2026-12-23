// The Garment Lab's fitting room: one 3D stage where a Form Studio garment is sewn and draped on a body.
// Used by Make your garment (site/lab-make.mjs) and by Design your garment's "On your model" view (site/lab-onmodel.mjs).
//
// Bodies:
//  - Your model / Random model: real Eden characters (site/lab-character.mjs), posed to Form's fitting A-pose, measured,
//    shoulder-aligned with Form's layout body, and their skin (plus the default trousers, for tops) is what the cloth
//    collides with.
//  - Studio fit model: Form's own anatomical fitting body at a standard size.
// Built bodies are cached per character and shared by every room on the page.
import { loadCharacterSystem, savedCharacter, randomCharacter, buildCharacter, fitCharacter, showLowerBody, measureBody, shoulderTop, shiftFit, crotchZ } from './lab-character.mjs?v=14';

const LOWER_GARMENTS = new Set(['shorts', 'trousers', 'skirt', 'dress']);
/**
 * Which build of a real character a garment kind is fitted on: legwear (shorts, trousers, skirt) on the character
 * wearing the starter top, with long arms swung wider (`top`, `wide`); tops and dresses on the bare torso. A block is
 * cut to the measurements of the same build it drapes on.
 */
// Fitting body under tops and dresses: an inseam over 47% of the height counts as long-legged and is fitted at 45%
// (capping every body moved a few cm of hip under the cloth and pushed through at the back on ordinary proportions).
const INSEAM_LONG = .47, INSEAM_CAP = .45;
export function bodyVariant(kind) { const legwear = LOWER_GARMENTS.has(kind) && kind !== 'dress'; return { top: legwear, wide: legwear }; }
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const cache = new Map();
let F = null, T = null;

export async function loadFabric() { F ||= await import('./form/form-fabric.mjs?v=2'); T = window.THREE; return F; }

/** A starting estimate from the character's sliders; the real posed body is then tape-measured. */
function bodyFromCharacter(c, heightMm) {
  const a = c.appearance || {}, n = (k, d) => Number.isFinite(a[k]) ? a[k] : d;
  const sex = n('sex', .5) >= .5 ? 'male' : 'female';
  const build = Math.round(clamp((n('weight', .5) * .75 + n('belly', 0) * .15 + .12) * 100, 5, 95));
  const profile = { sex, build, pose: 'neutral' }, m = F.bodyMeasurementsForProfile(profile, clamp(heightMm, 1300, 2200));
  m.shoulder = Math.round(m.shoulder * (1 + n('shoulders', 0) * .08));
  m.waist = Math.round(m.waist * (1 + n('waist', 0) * .1 + n('belly', 0) * .06));
  m.hip = Math.round(m.hip * (1 + n('hips', 0) * .08));
  return { profile, measurements: m };
}
async function formBody(size) {
  const preset = F.AVATAR_PRESETS.find(p => p.size === size) || F.AVATAR_PRESETS[2];
  const profile = { ...F.DEFAULT_AVATAR_PROFILE }, measurements = structuredClone(preset.measurements);
  const visual = F.createBuiltInAvatar(profile, measurements).object;
  // A cool grey dress form, so no cloth colour (stone, sand, skin tones) melts into it.
  visual.traverse(n => { if (n.isMesh) n.material = new T.MeshStandardMaterial({ color: 0x8b9096, roughness: .6, metalness: .05 }); });
  // Its skin sinks where the cloth covers it, like a real character's (skinMask): the cloth collides with a smoothed
  // body, so small forms (a nipple, a shoulder point) would otherwise show through.
  visual.updateMatrixWorld(true);
  const pairs = [], meshes = []; visual.traverse(n => { if (n.isMesh) meshes.push(n); });
  for (const m of meshes) { const baked = { geometry: m.geometry.clone().applyMatrix4(m.matrixWorld) }; baked.geometry.computeVertexNormals(); pairs.push({ live: m, baked, discard: false, lower: false, worn: false }); }
  const skin = meshes.reduce((a, b) => (b.geometry.attributes.position.count > (a?.geometry.attributes.position.count || 0) ? b : a), null);
  return { kind: 'form', key: 'form:' + preset.size, profile, measurements, visual, pairs, skin: skin && { geometry: pairs[meshes.indexOf(skin)].baked.geometry }, box: new T.Box3().setFromObject(visual),
    collider: await F.builtInAvatarCollider(profile, measurements), label: 'Studio fit model · ' + preset.size };
}
async function realBody(c, label, top = false, wide = top) {
  await loadCharacterSystem({ poseOnly: true });
  // A frame for the page between the heavy steps, so building a model never freezes it for long.
  const rest = () => new Promise(r => setTimeout(r, 0));
  // Timings in the browser's performance panel and performance.getEntriesByType('measure') ('lab body: …').
  let at = performance.now(); const step = name => { const now = performance.now(); try { performance.measure('lab body: ' + name, { start: at, end: now }); } catch {} at = now; };
  const model = await buildCharacter(c, { top }); step('build'); await rest();
  const fit = fitCharacter(T, model, { legwear: wide }); step('pose'); await rest();
  const base = bodyFromCharacter(c, Math.round(fit.height * 1000));
  let measurements = base.measurements;
  try { measurements = measureBody(fit.surface, base.measurements); if (fit.armLength > .4 && fit.armLength < .9) measurements.armLength = Math.round(fit.armLength * 1000); } catch (err) { console.warn('Lab model measure:', err); }
  step('measure'); await rest();
  // Form's own fitting body for these measurements, built once and used three ways below.
  let ref = null; try { ref = F.createBuiltInAvatar(base.profile, measurements).object; } catch (err) { console.warn('Lab model align:', err); }
  step('reference body'); await rest();
  // Form lays the cloth out around its own fitting body; line the character's shoulders up with that body's (within
  // 5 cm), so the shoulder seams start just above the real shoulders instead of inside them.
  try { const dz = ref ? shoulderTop(ref) - shoulderTop(fit.skin) : NaN; if (Number.isFinite(dz)) shiftFit(fit, clamp(dz, -.05, .05)); }
  catch (err) { console.warn('Lab model align:', err); }
  // Two collision fields: bare skin for garments that cover the legs (the default trousers are hidden then), and
  // skin + trousers for tops, so a T-shirt falls over the waistband instead of inside it.
  // One collision surface: skin plus the fitting-room trousers (which stand in for the legs under legwear).
  // Built by triangle (quickSdf, about a second); Form's BVH-built field only if that finds no surface.
  const collider = await quickSdf(fit.withBottoms, .012) || await F.buildBodySdf(fit.withBottoms, .012), legsCollider = collider;
  if (!collider) throw new Error('No collision surface');
  step('collision field');
  // Shoulder-top to crotch on this body, for capping a template's length (fitTemplateLength).
  // The garment first settles on Form's fitting body, whose crotch can sit higher than the character's: use the higher.
  let crotch = fit.skin.geometry.boundingBox.min.z + measurements.inseam / 1000;
  try { if (ref) crotch = Math.max(crotch, crotchZ(ref)); } catch {}
  const torsoDrop = Math.min(shoulderTop(fit.skin), (() => { try { return ref ? shoulderTop(ref) : Infinity; } catch { return Infinity; } })()) - crotch;
  return { kind: 'real', key: JSON.stringify(c) + (top ? ':top' : '') + (wide ? ':wide' : ''), top, wide, torsoDrop, model, profile: base.profile, measurements, visual: fit.stage, box: fit.skin.geometry.boundingBox.clone(), collider, legsCollider, skin: fit.skin, surface: fit.surface, pairs: fit.pairs,
    label: `${label} · ${Math.round(fit.height * 100)} cm` };
}
/**
 * The body's collision field on the same grid as Form's buildBodySdf (tools/lab/form-fabric/btr-sdf.ts), in about a
 * tenth of the time. That one asks a BVH for the closest surface point at every cell near the skin (150 000 queries on
 * a character, seven seconds); this one goes the other way round: each triangle writes its exact distance into the
 * cells within `reach` of it, signed like Form's (the side of the closest point's smoothed normal). Cells farther out
 * take their distance and side from the nearest exact cell, by a chamfer sweep (only cloth near the skin needs exact
 * values). Like Form's rule the side is decided locally, so holes in the character's mesh (skin removed under the
 * fitting trousers) do not matter.
 */
async function quickSdf(object, cell = .012, pad = .06, { reach = 3, grid = null, only = () => true } = {}) {
  object.updateMatrixWorld(true);
  // Gives the page a frame after every ~80 ms of work rather than at fixed steps: each wait costs a frame of the room.
  let lap = performance.now();
  const breathe = async () => { if (performance.now() - lap < 80) return; await new Promise(r => setTimeout(r, 0)); lap = performance.now(); };
  const meshes = [], v = new T.Vector3(), parts = [];
  object.traverse(m => { if (m.isMesh && m.geometry?.attributes.position && only(m)) meshes.push(m); });
  for (const m of meshes) {
    const P = m.geometry.attributes.position, idx = m.geometry.index?.array, n = P.count, W = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
    // Smoothed normals: area-weighted face normals summed over every vertex at the same place (UV seams split them).
    // Same place = the same position to 0.1 mm, as one number (each axis within ±3 m), not a text key per vertex.
    const ids = new Map(), id = new Int32Array(n);
    for (let i = 0; i < n; i++) { const k = ((Math.round(W[i * 3] * 1e4) + 3e4) * 6e4 + Math.round(W[i * 3 + 1] * 1e4) + 3e4) * 6e4 + Math.round(W[i * 3 + 2] * 1e4) + 3e4; let j = ids.get(k); if (j === undefined) ids.set(k, j = ids.size); id[i] = j; }
    const N = new Float32Array(ids.size * 3), count = idx ? idx.length : n, at = t => idx ? idx[t] : t;
    for (let t = 0; t < count; t += 3) {
      const a = at(t) * 3, b = at(t + 1) * 3, c = at(t + 2) * 3;
      const ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], wx = W[c] - W[a], wy = W[c + 1] - W[a + 1], wz = W[c + 2] - W[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const q of [a, b, c]) { const j = id[q / 3] * 3; N[j] += nx; N[j + 1] += ny; N[j + 2] += nz; }
    }
    for (let j = 0; j < N.length; j += 3) { const l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; N[j] /= l; N[j + 1] /= l; N[j + 2] /= l; }
    const pt = new Float32Array(count * 3), pn = new Float32Array(count * 3);
    for (let t = 0; t < count; t++) { const q = at(t), j = id[q] * 3; pt[t * 3] = W[q * 3]; pt[t * 3 + 1] = W[q * 3 + 1]; pt[t * 3 + 2] = W[q * 3 + 2]; pn[t * 3] = N[j]; pn[t * 3 + 1] = N[j + 1]; pn[t * 3 + 2] = N[j + 2]; }
    parts.push([pt, pn]);
    await breathe();
  }
  const total3 = parts.reduce((a, [pt]) => a + pt.length, 0), tri = new Float32Array(total3), nor = new Float32Array(total3);
  { let o = 0; for (const [pt, pn] of parts) { tri.set(pt, o); nor.set(pn, o); o += pt.length; } }
  if (!tri.length) return null;
  const bounds = new T.Box3().setFromObject(object).expandByScalar(pad), min = bounds.min.toArray(), size = bounds.getSize(new T.Vector3()).toArray();
  const dims = grid ? grid(size) : size.map(a => Math.max(4, Math.ceil(a / cell) + 1)), [dx, dy, dz] = dims, h = size.map((a, k) => a / (dims[k] - 1));
  cell = Math.max(...h);
  const total = dx * dy * dz, R = reach * cell, best = new Float32Array(total).fill(R * R), values = new Float32Array(total), near = new Uint8Array(total);
  // Exact distances by triangle (closest point on a triangle: Ericson, Real-Time Collision Detection 5.1.5).
  let bu = 0, bv = 0, bw = 0;
  const closest = (px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) { bu = 1; bv = 0; bw = 0; return; }
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { bu = 0; bv = 1; bw = 0; return; }
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); bu = 1 - t; bv = t; bw = 0; return; }
    const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) { bu = 0; bv = 0; bw = 1; return; }
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); bu = 1 - t; bv = 0; bw = t; return; }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); bu = 0; bv = 1 - t; bw = t; return; }
    const den = 1 / (va + vb + vc); bv = vb * den; bw = vc * den; bu = 1 - bv - bw;
  };
  const lo = (x, k) => Math.max(0, Math.ceil((x - R - min[k]) / h[k])), hi = (x, k) => Math.min(dims[k] - 1, Math.floor((x + R - min[k]) / h[k]));
  for (let t = 0; t < tri.length; t += 9) {
    const ax = tri[t], ay = tri[t + 1], az = tri[t + 2], bx = tri[t + 3], by = tri[t + 4], bz = tri[t + 5], cx = tri[t + 6], cy = tri[t + 7], cz = tri[t + 8];
    const x0 = lo(Math.min(ax, bx, cx), 0), x1 = hi(Math.max(ax, bx, cx), 0), y0 = lo(Math.min(ay, by, cy), 1), y1 = hi(Math.max(ay, by, cy), 1), z0 = lo(Math.min(az, bz, cz), 2), z1 = hi(Math.max(az, bz, cz), 2);
    for (let z = z0; z <= z1; z++) { const pz = min[2] + z * h[2]; for (let y = y0; y <= y1; y++) { const py = min[1] + y * h[1]; let i = x0 + dx * (y + dy * z); for (let x = x0; x <= x1; x++, i++) {
      const px = min[0] + x * h[0];
      closest(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz);
      const qx = ax * bu + bx * bv + cx * bw, qy = ay * bu + by * bv + cy * bw, qz = az * bu + bz * bv + cz * bw, ex = px - qx, ey = py - qy, ez = pz - qz, d2 = ex * ex + ey * ey + ez * ez;
      if (d2 >= best[i]) continue;
      best[i] = d2; near[i] = 1;
      const nx = nor[t] * bu + nor[t + 3] * bv + nor[t + 6] * bw, ny = nor[t + 1] * bu + nor[t + 4] * bv + nor[t + 7] * bw, nz = nor[t + 2] * bu + nor[t + 5] * bv + nor[t + 8] * bw, d = Math.sqrt(d2);
      values[i] = ex * nx + ey * ny + ez * nz >= 0 ? d : -d;
    } } }
    if (t % 900 === 891) await breathe();
  }
  // Far cells: distance and side from the nearest exact cell, by a chamfer sweep both ways over the 26 neighbours.
  const D = new Float32Array(total), S = new Float32Array(total);
  for (let i = 0; i < total; i++) { D[i] = near[i] ? Math.abs(values[i]) : Infinity; S[i] = values[i] < 0 ? -1 : 1; }
  const half = []; for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { if (z === 0 && (y > 0 || (y === 0 && x >= 0))) continue; half.push([x, y, z, Math.hypot(x * h[0], y * h[1], z * h[2])]); }
  // Visits cells in the same order as one flat pass (z, then y, then x; reversed for dir -1), with flat neighbour
  // tables instead of unpacking arrays, and a pause between slabs so the page keeps drawing.
  const OX = Int8Array.from(half, o => o[0]), OY = Int8Array.from(half, o => o[1]), OZ = Int8Array.from(half, o => o[2]), OW = Float32Array.from(half, o => o[3]), K = half.length;
  const sweep = async dir => {
    const OI = Int32Array.from(half, o => dir * (o[0] + dx * (o[1] + dy * o[2])));
    for (let zi = 0; zi < dz; zi++) {
      const z = dir > 0 ? zi : dz - 1 - zi;
      for (let yi = 0; yi < dy; yi++) {
        const y = dir > 0 ? yi : dy - 1 - yi;
        for (let xi = 0; xi < dx; xi++) {
          const x = dir > 0 ? xi : dx - 1 - xi, i = x + dx * (y + dy * z); if (near[i]) continue;
          let d = D[i], s = S[i];
          for (let k = 0; k < K; k++) {
            const X = x + OX[k] * dir, Y = y + OY[k] * dir, Z = z + OZ[k] * dir;
            if (X < 0 || Y < 0 || Z < 0 || X >= dx || Y >= dy || Z >= dz) continue;
            const j = i + OI[k], e = D[j] + OW[k]; if (e < d) { d = e; s = S[j]; }
          }
          D[i] = d; S[i] = s;
        }
      }
      await breathe();
    }
  };
  await sweep(1); await sweep(-1);
  for (let i = 0; i < total; i++) if (!near[i]) values[i] = S[i] * Math.max(R, Number.isFinite(D[i]) ? D[i] : R);
  return { min, max: bounds.max.toArray(), dimensions: dims, values };
}
/**
 * Form's fitting body's collision field (what F.builtInAvatarCollider returns: Form's buildAvatarMeshSdf over the
 * anatomical surface, 64 cells along the longest side, padded 9 cm), on exactly its grid but built by quickSdf (a
 * quarter of a second of work and a few pauses instead of 33 000 BVH queries and sixteen). Form's own is the fallback.
 */
const fitFields = new Map();
async function fitBodyField(profile, avatar) {
  const key = JSON.stringify([profile, avatar]);
  if (!fitFields.has(key)) {
    const job = (async () => {
      const body = F.createBuiltInAvatar(profile, avatar).object;
      try {
        const field = await quickSdf(body, .03, .09, { grid: size => { const most = Math.max(...size); return size.map(a => Math.max(12, Math.round(a / Math.max(1e-9, most) * 64))); },
          only: m => !body.userData.formBuiltInAvatar || m.name === 'Anatomical body surface' });
        return field || await F.builtInAvatarCollider(profile, avatar);
      } finally { body.traverse(n => { if (n.isMesh) { n.geometry?.dispose(); for (const m of [].concat(n.material)) m?.dispose?.(); } }); }
    })();
    fitFields.set(key, job); job.catch(() => fitFields.delete(key));
    while (fitFields.size > 4) fitFields.delete(fitFields.keys().next().value);
  }
  const f = await fitFields.get(key);
  return { ...f, min: [...f.min], max: [...f.max], dimensions: [...f.dimensions], values: f.values.slice() };
}
function cached(key, make) {
  if (!cache.has(key)) { const job = make(); cache.set(key, job); job.catch(() => cache.delete(key)); while (cache.size > 4) { const old = cache.keys().next().value; cache.get(old).then(b => b.kind === 'real' && window.GardenCharacter?.disposeParts?.([b.model.root])).catch(() => {}); cache.delete(old); } }
  return cache.get(key);
}
/**
 * Sinks the patches of skin that sit just beneath a settled garment (a standard dressing technique), so a shoulder or
 * shoulder blade never pokes through the cloth. Only skin with fabric directly over it (within 5 cm along the skin's
 * normal) or skin that has pushed through the fabric (within 3 cm) counts, so a neck above a neckline or a wrist past a
 * cuff stays visible.
 */
function skinMask(body) {
  if (body.mask) return body.mask;
  const masks = [];
  for (const { live, baked, discard, lower, worn } of body.pairs || []) {
    live.geometry = live.geometry.clone();
    const hide = new Float32Array(live.geometry.attributes.position.count); live.geometry.setAttribute('labHide', new T.BufferAttribute(hide, 1));
    live.material = live.material.clone();
    live.material.onBeforeCompile = sh => {
      // Covered skin sinks 2.5 cm along its normal (before skinning), so it disappears behind the fabric with smooth
      // edges instead of leaving cut-out holes.
      if (discard) {
        sh.vertexShader = 'attribute float labHide;\nvarying float vLabHide;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLabHide = labHide;');
        // Hair goes wherever any of its triangle is covered; worn pieces (fitting trousers, the starter top) are cut half way
        // between covered and uncovered points, so their big triangles never leave a hole past a hem or a waistband.
        sh.fragmentShader = 'varying float vLabHide;\n' + sh.fragmentShader.replace('void main() {', `void main() {\nif (vLabHide > ${worn ? '.5' : '.01'}) discard;`);
      } else {
        // labHide 2: covered skin that would still show after sinking (an ear under a hood: its normal runs along the
        // ear) is cut out instead; the fabric covers the gap.
        sh.vertexShader = 'attribute float labHide;\nvarying float vLabHide;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLabHide = labHide;\ntransformed -= normalize(objectNormal) * min(labHide, 1.0) * .025;');
        sh.fragmentShader = 'varying float vLabHide;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vLabHide > 1.02) discard;');
      }
    };
    live.material.customProgramCacheKey = () => discard ? (worn ? 'lab-worn-cut' : 'lab-hair-hide') : 'lab-skin-sink2';
    if (!baked.geometry.attributes.normal) baked.geometry.computeVertexNormals();
    masks.push({ mesh: live, discard, lower, worn, hide, verts: [...new Set(live.geometry.index ? live.geometry.index.array : [])], pos: baked.geometry.attributes.position.array, nrm: baked.geometry.attributes.normal.array });
  }
  return body.mask = masks.length ? masks : null;
}
function maskUnderCloth(body, cloth, owner, legwearTop = null) {
  const masks = skinMask(body); if (!masks) return;
  const box = new T.Box3().setFromObject(cloth).expandByScalar(.03);
  const cp = cloth.geometry.attributes.position.array, idx = cloth.geometry.index.array, cell = .03;
  // The garment's real openings (neckline, hem, cuffs): edges used by one triangle, minus seams, where an edge of a
  // different pattern piece lies within 2.5 cm.
  const edges = new Map();
  for (let t = 0; t < idx.length; t += 3) for (const [a, b] of [[idx[t], idx[t + 1]], [idx[t + 1], idx[t + 2]], [idx[t + 2], idx[t]]]) { const k = a < b ? a + ':' + b : b + ':' + a; edges.set(k, (edges.get(k) || 0) + 1); }
  const rim = new Set(); for (const [k, n] of edges) if (n === 1) for (const v of k.split(':')) rim.add(+v);
  const grid = (list) => { const g = new Map(); for (const i of list) { const k = Math.floor(cp[i * 3] / cell) + ',' + Math.floor(cp[i * 3 + 1] / cell) + ',' + Math.floor(cp[i * 3 + 2] / cell); (g.get(k) || g.set(k, []).get(k)).push(i); } return g; };
  const near = (g, x, y, z, r, test = () => true) => { const gx = Math.floor(x / cell), gy = Math.floor(y / cell), gz = Math.floor(z / cell), n = Math.ceil(r / cell); let best = Infinity;
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (let c = -n; c <= n; c++) for (const i of g.get((gx + a) + ',' + (gy + b) + ',' + (gz + c)) || []) { if (!test(i)) continue; const d = (cp[i * 3] - x) ** 2 + (cp[i * 3 + 1] - y) ** 2 + (cp[i * 3 + 2] - z) ** 2; if (d < best) best = d; }
    return Math.sqrt(best); };
  const rimGrid = grid(rim), open = [...rim].filter(i => near(rimGrid, cp[i * 3], cp[i * 3 + 1], cp[i * 3 + 2], .025, j => owner[j] !== owner[i]) > .025);
  const all = grid(Array.from({ length: cp.length / 3 }, (_, i) => i)), openGrid = grid(open);
  const ray = new T.Raycaster(), o = new T.Vector3(), d = new T.Vector3(), probe = new T.Mesh(cloth.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  probe.matrixWorld.copy(cloth.matrixWorld);
  // The face is not masked like the rest: skin, brows and lashes in front of the ears (hairline to chin: 6–26 cm below
  // the crown, front half of the head) would show a hole for any stray hit. Only a face point the fabric actually lies
  // outside of (between it and the head's centre: a hood's rim across the brow) is tucked in.
  const top = body.box.max.z, sp = body.skin.geometry.attributes.position.array; let hx = 0, hy = 0, hn = 0;
  for (let i = 0; i < sp.length; i += 3) if (sp[i + 2] > top - .2) { hx += sp[i]; hy += sp[i + 1]; hn++; }
  const headX = hn ? hx / hn : 0, headY = hn ? hy / hn : 0, isFace = (x, y, z) => z > top - .26 && z < top - .06 && y < headY + .01;
  const headC = new T.Vector3(headX, headY, top - .12);
  const faceOut = [];
  const pokedThrough = (x, y, z) => { o.set(x, y, z); d.copy(o).sub(headC); const dist = d.length(); if (dist < 1e-4) return false; ray.set(headC, d.normalize()); ray.far = dist; return ray.intersectObject(probe, false).length > 0; };
  // The legwear's waistband rim, as its height in 48 directions round the body (open cloth edges within 20 cm of the
  // garment's top: the leg hems are lower).
  let rimAt = null;
  if (legwearTop != null && Number.isFinite(legwearTop)) {
    const bins = 48, sum = new Float32Array(bins), n = new Float32Array(bins), bin = (x, y) => ((Math.floor((Math.atan2(y - headY, x - headX) + Math.PI) / (2 * Math.PI) * bins) % bins) + bins) % bins;
    for (const i of open) if (cp[i * 3 + 2] > legwearTop - .2) { const k = bin(cp[i * 3], cp[i * 3 + 1]); sum[k] += cp[i * 3 + 2]; n[k]++; }
    if (n.some(Boolean)) {
      const rim = new Float32Array(bins);
      for (let k = 0; k < bins; k++) { let j = 0; while (!n[(k + j) % bins] && !n[(k - j + bins) % bins]) j++; const a = (k + j) % bins, b = (k - j + bins) % bins; rim[k] = n[a] ? sum[a] / n[a] : sum[b] / n[b]; }
      rimAt = (x, y) => { const f = (Math.atan2(y - headY, x - headX) + Math.PI) / (2 * Math.PI) * bins - .5, k = Math.floor(f), t = f - k; return rim[(k % bins + bins) % bins] * (1 - t) + rim[((k + 1) % bins + bins) % bins] * t; };
    }
  }
  for (const m of masks) {
  const nrm = m.nrm;
  m.hide.fill(0);
  // The starter top under legwear: cut along a smooth line 1.5 cm under the waistband's rim (a value that changes
  // smoothly from point to point, so the cut runs straight across its big triangles instead of zigzagging along them).
  if (m.worn && !m.lower && rimAt) {
    for (const v of m.verts) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; m.hide[v] = Math.min(1, Math.max(0, .5 + (rimAt(x, y) - .015 - z) / .03)); }
    m.mesh.geometry.attributes.labHide.needsUpdate = true; continue;
  }
  // Under a top the fitting trousers stay whole (the top hangs over them); they are hidden where covered under legwear
  // and dresses (legwearTop: the height above which they go entirely, Infinity for a dress).
  if (m.lower && legwearTop == null) { m.mesh.geometry.attributes.labHide.needsUpdate = true; continue; }
  for (const v of m.verts) {
    if (isFace(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) { if (!m.discard && box.containsPoint(o.set(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) && pokedThrough(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) faceOut.push(v * 3, m.pos); continue; }
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; o.set(x, y, z); if (!box.containsPoint(o)) continue;
    // Skin close to the fabric and away from its openings is inside the garment (this catches small seam gaps).
    if (near(all, x, y, z, .03) < .03 && near(openGrid, x, y, z, .045) > .045) { m.hide[v] = 1; continue; }
    // The fitting trousers under legwear, by a hem (not the waistband): a ray from just below a flared hem would find the hem and cut a hole
    // in the trousers that shows through below it. Elsewhere the ray still hides them where they push through the cloth.
    if (m.lower && legwearTop != null && z < legwearTop - .12 && near(openGrid, x, y, z, .045) <= .045) continue;
    // Fabric just outside this skin (covering it), or just inside it (the skin has pushed through): hide the skin.
    d.set(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]).normalize();
    ray.set(o, d); ray.far = .05; let hit = ray.intersectObject(probe, false).length > 0;
    if (!hit) { ray.set(o, d.negate()); ray.far = .05; hit = ray.intersectObject(probe, false).length > 0; }
    if (hit) m.hide[v] = 1;
  }
  // Legwear: the fitting trousers above the garment's waistband sit under the top; hide them so no band peeks out.
  if (m.lower && legwearTop != null) for (const v of m.verts) if (m.pos[v * 3 + 2] > legwearTop) m.hide[v] = 1;
  // Grow the sunk region by one ring of neighbours, so the edge of a covered patch never peeks out.
  const idx = m.mesh.geometry.index?.array; if (idx && !m.worn) { const grown = m.hide.slice(); for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (m.hide[a] || m.hide[b] || m.hide[c]) for (const v of [a, b, c]) if (!isFace(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) grown[v] = 1; } m.hide.set(grown); }
  // Hair is drawn as many small strands: one partly covered would leave its uncovered end floating on the cloth, so a
  // strand with any covered point goes whole. Large pieces (a scalp cap joined to its strands) are left as they are.
  if (m.discard && idx) {
    const n = m.hide.length, root = new Int32Array(n).map((_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]), b = find(idx[t + 1]), c = find(idx[t + 2]); if (a !== b) root[a] = b; const r = find(b); if (r !== c) root[c] = r; }
    const size = new Int32Array(n), hit = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const r = find(i); size[r]++; if (m.hide[i]) hit[r] = 1; }
    for (let i = 0; i < n; i++) { const r = find(i); if (hit[r] && size[r] < n * .04 && !m.hide[i]) m.hide[i] = 1; }
  }
  // On the head, covered skin whose sunk place is still outside the fabric is cut out (labHide 2), and so are covered
  // ears (beside the face, brow to jaw height): their normals run along the ear, so sinking slides them sideways.
  const ear = (x, z) => z > top - .2 && z < top - .06 && Math.abs(x - headX) > .06;
  if (!m.discard) for (const v of m.verts) {
    if (m.hide[v] !== 1 || m.pos[v * 3 + 2] < top - .3) continue;
    if (ear(m.pos[v * 3], m.pos[v * 3 + 2])) { m.hide[v] = 2; continue; }
    const nl = Math.hypot(m.nrm[v * 3], m.nrm[v * 3 + 1], m.nrm[v * 3 + 2]) || 1;
    if (pokedThrough(m.pos[v * 3] - m.nrm[v * 3] / nl * .025, m.pos[v * 3 + 1] - m.nrm[v * 3 + 1] / nl * .025, m.pos[v * 3 + 2] - m.nrm[v * 3 + 2] / nl * .025)) m.hide[v] = 2;
  }
  m.mesh.geometry.attributes.labHide.needsUpdate = true;
  }
  // Face points the cloth has slipped inside of (a hood's rim across the brow): the face stays as built and the cloth
  // near them is moved out from the head's centre to 4 mm outside the skin.
  if (faceOut.length) {
    // The triangle the ray from the head's centre crosses has its three corners moved out (twice: a move can bring a
    // neighbouring triangle in front of another point).
    const pos = cloth.geometry.attributes.position, pull = (i, r) => { const dx = cp[i * 3] - headC.x, dy = cp[i * 3 + 1] - headC.y, dz = cp[i * 3 + 2] - headC.z, cr = Math.hypot(dx, dy, dz); if (cr >= r || cr < 1e-6) return; const k = r / cr; cp[i * 3] = headC.x + dx * k; cp[i * 3 + 1] = headC.y + dy * k; cp[i * 3 + 2] = headC.z + dz * k; };
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < faceOut.length; k += 2) {
        const P = faceOut[k + 1], i3 = faceOut[k]; o.set(P[i3], P[i3 + 1], P[i3 + 2]); d.copy(o).sub(headC); const dist = d.length(); ray.set(headC, d.normalize()); ray.far = dist;
        for (const h of ray.intersectObject(probe, false)) for (const i of [h.face.a, h.face.b, h.face.c]) pull(i, dist + .004);
      }
      pos.needsUpdate = true; cloth.geometry.computeBoundingSphere();
    }
    cloth.geometry.computeVertexNormals();
  }
}
function unmask(body) { for (const m of body?.mask || []) { m.hide.fill(0); m.mesh.geometry.attributes.labHide.needsUpdate = true; } }

/**
 * Fit: room in the body of a top on top of Form's close-cut block (about 5 cm round the chest). Millimetres added at
 * each side seam of the front and of the back, so the round grows by four times this: slim +0, regular +8 cm, relaxed +18 cm.
 */
export const EASE = { slim: 0, regular: 20, relaxed: 45 };
/** Widens (or narrows) a top's body by `delta` mm at each side seam; the neckline (and a skirt's waistband) keeps its place. */
export function widen(proj, delta) {
  if (!delta) return proj;
  let draft = proj;
  for (const p of proj.pieces) {
    if (p.stockPlacement?.region !== 'torso') continue;
    const xs = p.points.map(q => q.x), c = (Math.min(...xs) + Math.max(...xs)) / 2, half = (Math.max(...xs) - Math.min(...xs)) / 2 || 1;
    const neck = i => /^(neck|attach-hood)/.test(p.edgeNames[i] || ''), map = q => ({ ...q, x: Math.round(q.x + Math.sign(q.x - c) * delta * Math.min(1, Math.abs(q.x - c) / half)) });
    // A skirt's waistband sits on the waist whatever the ease: only the hips and hem get more room.
    const waist = i => { const n = p.edgeNames.length; return p.edgeNames[i] === 'waist' || p.edgeNames[(i + n - 1) % n] === 'waist'; };
    const keep = i => neck(i) || (proj.kind === 'skirt' && waist(i));
    draft = F.updatePatternPiece(draft, { ...p, points: p.points.map((q, i) => keep(i) ? q : map(q)), curves: p.curves?.map(cv => keep(cv.edgeIndex) && keep((cv.edgeIndex + 1) % p.points.length) ? cv : { ...cv, c1: map(cv.c1), c2: map(cv.c2) }) });
  }
  return draft;
}

let randomChar = null;
export function newRandomModel() { randomChar = null; }
/**
 * Builds the body a new fitting room would stand first (the visitor's saved character, else the random model, for a
 * top) into the shared cache, so the first drape starts at once. Call it in idle time; a room asking for the same body
 * meanwhile waits on this same job.
 */
export async function prebuildBody() {
  await loadFabric();
  const sys = await loadCharacterSystem({ poseOnly: true }), saved = savedCharacter();
  const c = saved || (randomChar ||= randomCharacter(sys.schema, sys.R));
  return cached(JSON.stringify(c), () => realBody(c, saved ? (c.name || 'Your model') : 'Random model', false, false));
}

/**
 * A standard top (T-shirt, hoodie, crewneck, long sleeve) is sized by overall height; on a long-legged body its hem can
 * fall below the crotch, where it snags between the legs. Real tops end at the hip, so a template's hem is raised to end
 * at least 12 cm above the crotch on the flat pattern (cloth drops a few cm as it hangs). Only used on blocks the visitor has not reshaped.
 */
export function fitTemplateLength(project, body) {
  if (!body?.torsoDrop || !['tshirt', 'hoodie'].includes(project.kind)) return project;
  const pieces = project.pieces.map(pc => {
    if (pc.stockPlacement?.region !== 'torso') return pc;
    const top = Math.max(...pc.points.map(q => q.y)), limit = top - (body.torsoDrop * 1000 - 120);
    if (Math.min(...pc.points.map(q => q.y)) >= limit) return pc;
    // Scale the part below the waist so the lowest point lands on the limit; the hem keeps its shape.
    const waistIdx = pc.edgeNames.findIndex(n => /side-waist/.test(n)), minY = Math.min(...pc.points.map(q => q.y));
    const waistY = waistIdx >= 0 ? pc.points[waistIdx].y : top - (top - minY) * .6;
    if (limit >= waistY - 40) return pc;
    const k = (waistY - limit) / (waistY - minY), map = q => q.y < waistY ? { ...q, y: Math.round(waistY - (waistY - q.y) * k) } : q;
    return { ...pc, points: pc.points.map(map), curves: pc.curves?.map(c => ({ ...c, c1: map(c.c1), c2: map(c.c2) })) };
  });
  // Long sleeves end at the wrist bone: pattern sleeve length (cap top to cuff) at most the arm length less 3 cm.
  const arm = body.measurements?.armLength;
  const sleeved = pieces.map(pc => {
    if (pc.stockPlacement?.region !== 'sleeve' || !arm) return pc;
    const ys = pc.points.map(q => q.y), top = Math.max(...ys), bottom = Math.min(...ys), want = arm - 30;
    if (top - bottom <= want) return pc;
    const cuff = bottom, newCuff = top - want, capBottom = [...ys].sort((a, b) => a - b)[2];
    if (newCuff >= capBottom - 20) return pc;
    const k = (capBottom - newCuff) / (capBottom - cuff), map = q => q.y < capBottom ? { ...q, y: Math.round(capBottom - (capBottom - q.y) * k) } : q;
    return { ...pc, points: pc.points.map(map), curves: pc.curves?.map(c => ({ ...c, c1: map(c.c1), c2: map(c.c2) })) };
  });
  return { ...project, pieces: sleeved };
}

/**
 * A fitting room on `el` (an empty element sized by CSS). `onStatus(text, isError)` and `onLabel(text)` report progress.
 * room.model: 'yours' | 'random' | 'standard'; room.view: 'model' | 'solo'.
 */
/** Facings are cut and sewn inside the garment: they go to the cutter but not on the drape (the cloth is one layer). */
export function clothOnly(project) {
  const gone = new Set(project.pieces.filter(p => p.role === 'facing').map(p => p.id)); if (!gone.size) return project;
  return { ...project, pieces: project.pieces.filter(p => !gone.has(p.id)), seams: project.seams.filter(sm => !gone.has(sm.a.pieceId) && !gone.has(sm.b.pieceId)), graphics: (project.graphics || []).filter(g => !gone.has(g.pieceId)) };
}
/**
 * A jersey knit as a normal map, drawn once: columns of V-shaped loops (wales) in rows (courses), with a soft slub in the
 * yarn so a large panel never looks printed on. One tile is 32 mm of cloth (16 wales, 22 courses); pieces repeat it at
 * their real size. Under it, a cloth sheen (MeshPhysicalMaterial) gives the soft rim that reads as fabric, not plastic.
 */
let knitTex = null;
function knitNormal() {
  if (knitTex) return knitTex;
  const N = 256, wales = 16, courses = 22, hgt = new Float32Array(N * N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const slub = Array.from({ length: wales }, () => .75 + rnd() * .5);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * wales, v = y / N * courses, w = Math.floor(u), fu = u - w - .5, fv = v - Math.floor(v);
    // Each loop is two legs leaning in towards the bottom of the course: a V.
    const leg = Math.abs(Math.abs(fu) - (.32 - .18 * fv));
    hgt[y * N + x] = Math.max(0, 1 - leg / .2) * (.8 + .2 * Math.sin(fv * Math.PI)) * slub[w % wales];
  }
  const c = document.createElement('canvas'); c.width = c.height = N; const ctx = c.getContext('2d'), img = ctx.createImageData(N, N), k = 2.2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const hx = hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N], hy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x];
    let nx = -hx * k, ny = hy * k, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * N + x) * 4; img.data[i] = (nx * .5 + .5) * 255; img.data[i + 1] = (ny * .5 + .5) * 255; img.data[i + 2] = (nz * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  knitTex = new T.CanvasTexture(c); knitTex.wrapS = knitTex.wrapT = T.RepeatWrapping; knitTex.colorSpace = T.NoColorSpace; knitTex.anisotropy = 8;
  return knitTex;
}
/** Cloth material for one pattern piece `b` (its graphic bounds, mm): knit at real scale, sheen, matte. */
function clothMaterial(fabric, b) {
  const knit = /jersey|knit|fleece|rib|terry/i.test(fabric?.name || fabric?.id || 'jersey'), tile = 32;
  const normalMap = knitNormal().clone(); normalMap.needsUpdate = true; normalMap.repeat.set(Math.max(1, b.width / tile), Math.max(1, b.height / tile));
  // Cloth sheen takes the colour of its own fibres: a little lighter than the cloth, never grey.
  const col = new T.Color(fabric?.color || '#777'), l = col.getHSL({}).l, sheenColor = col.clone().lerp(new T.Color(1, 1, 1), .18).multiplyScalar(l < .2 ? 1.6 : .6);
  const m = new T.MeshPhysicalMaterial({ color: col, roughness: knit ? .86 : .7, metalness: 0, side: T.DoubleSide, normalMap, normalScale: new T.Vector2(knit ? .35 : .12, knit ? .35 : .12),
    sheen: 1, sheenRoughness: .6, sheenColor });
  // The inside of a garment is in its own shade: where a seam or a hem turns it towards the eye it reads as a shadowed
  // fold, not as a pale lit sliver.
  // `outward` is 1 when the piece's front faces are its outside, -1 for a piece triangulated the other way (set per drape).
  m.userData.outward = { value: 1 };
  m.onBeforeCompile = s => { s.uniforms.uOutward = m.userData.outward;
    s.fragmentShader = 'uniform float uOutward;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nbool clothInside = gl_FrontFacing != (uOutward > 0.);\nif (clothInside) diffuseColor.rgb *= .72;')
    .replace('#include <lights_fragment_begin>', '#ifdef USE_SHEEN\nif (clothInside) material.sheenColor *= .5;\n#endif\n#include <lights_fragment_begin>'); };
  m.customProgramCacheKey = () => 'btr-cloth-inside';
  return m;
}
/**
 * Form launches a hood up over the head, where its rim hides the face. A hoodie is shown with the hood down: before the
 * drape the hood is folded back about a line across the back of the neck (Form frame: z up), turning less near the
 * neckline seam so the seam stays sewn, and gravity lays it down the back.
 */
function hoodDown(pos, topo, project, owner) {
  const ranges = topo.pieceParticleRanges, region = k => project.pieces.find(p => p.id === ranges[k]?.pieceId)?.stockPlacement?.region;
  const isHood = i => owner[i] >= 0 && region(owner[i]) === 'hood', hood = [], seam = new Set();
  for (let i = 0; i < owner.length; i++) if (isHood(i)) hood.push(i);
  if (!hood.length) return;
  for (const c of topo.constraints) if (c.kind === 'seam' && isHood(c.a) !== isHood(c.b)) seam.add(isHood(c.a) ? c.a : c.b);
  if (!seam.size) return;
  // Which way is back: from the front piece's centre towards the back piece's.
  const centre = role => { let y = 0, n = 0; ranges.forEach((r, k) => { const p = project.pieces.find(q => q.id === r.pieceId); if (p?.role === role && p.stockPlacement?.region === 'torso') for (let i = r.offset; i < r.offset + r.count; i++) { y += pos[i * 3 + 1]; n++; } }); return n ? y / n : 0; };
  const back = Math.sign(centre('back') - centre('front')) || 1;
  // Hinge: the back of the neckline seam, its height the seam's mean.
  let hz = 0, hy = -Infinity * back; for (const i of seam) { hz += pos[i * 3 + 2]; if ((pos[i * 3 + 1] - hy) * back > 0) hy = pos[i * 3 + 1]; } hz /= seam.size;
  const seamPts = [...seam].map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), angle = 2.75;
  for (const i of hood) {
    if (seam.has(i)) continue;
    let d = Infinity; for (const q of seamPts) d = Math.min(d, Math.hypot(pos[i * 3] - q[0], pos[i * 3 + 1] - q[1], pos[i * 3 + 2] - q[2]));
    const t = Math.min(1, Math.max(0, (d - .005) / .025)), a = angle * t * t * (3 - 2 * t);
    // In the plane of up (w) and back (u) about the hinge: up turns towards back, then down.
    const u = (pos[i * 3 + 1] - hy) * back, w = pos[i * 3 + 2] - hz, ca = Math.cos(a), sa = Math.sin(a);
    const u2 = u * ca + w * sa, w2 = w * ca - u * sa;
    pos[i * 3 + 1] = hy + Math.max(u2, .02 * t) * back; pos[i * 3 + 2] = hz + w2;
  }
}
const drapeCache = new Map();
/** What a drape depends on: the cut, the seams, the cloth's physical properties and the body (not names, colour or art). */
function drapeKey(project, body) {
  const geo = JSON.stringify([project.kind, project.pieces.map(p => [p.id, p.role, p.points, p.curves, p.edgeNames, p.position, p.rotation, p.grainAngle, p.stockPlacement]), project.seams.map(s => [s.a, s.b, s.type, s.enabled]), { ...project.fabric, color: 0, name: 0 }, project.avatar, project.avatarProfile, body.key]);
  let h = 2166136261; for (let i = 0; i < geo.length; i++) { h ^= geo.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + ':' + geo.length;
}
function remember(key, positions) { if (!positions) return; drapeCache.delete(key); drapeCache.set(key, positions.slice()); while (drapeCache.size > 12) drapeCache.delete(drapeCache.keys().next().value); }
/** The flat pattern's length of each structural constraint (metres), NaN for the rest (seams, bend, across pieces). */
export function patternLengths(topo, owner) {
  const M = topo.materialCoordinates, out = new Float32Array(topo.constraints.length).fill(NaN);
  topo.constraints.forEach((c, i) => { if (c.kind !== 'structural' || owner[c.a] !== owner[c.b]) return; const l = Math.hypot(M[c.a * 2] - M[c.b * 2], M[c.a * 2 + 1] - M[c.b * 2 + 1]) / 1000; if (l > 1e-5) out[i] = l; });
  return out;
}
export function createFittingRoom(el, { onStatus = () => {}, onLabel = () => {}, size = () => 'M', frameLift = 0, onPick = null, onDraped = () => {} } = {}) {
  const room = { model: savedCharacter() ? 'yours' : 'random', view: 'model', character: savedCharacter(), body: null, project: null };
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setClearColor(0x000000, 0);
  window.showroomEnableKTX2?.(renderer); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .05, 50); camera.up.set(0, 0, 1);
  // Dressing-chamber light: warm amber key, cool fill, a soft rim.
  scene.add(new T.HemisphereLight(0xfff1dc, 0x4a3f30, 1.7));
  const key = new T.DirectionalLight(0xffe2b0, 2.3); key.position.set(-2, -3, 4); scene.add(key);
  const rim = new T.DirectionalLight(0xdfe8ff, 1.1); rim.position.set(3, 2.5, 2); scene.add(rim);
  const turn = new T.Group(); scene.add(turn);
  // A thin bar along the bottom of the stage shows how far the drape has got.
  const bar = document.createElement('div'); bar.className = 'fit-progress'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Draping'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.hidden = true;
  bar.append(document.createElement('i')); el.append(bar);
  // 'busy': the model is being built or the pattern cut (no fraction to show yet), a band moving along the bar.
  const progress = v => { bar.classList.toggle('is-busy', v === 'busy'); if (v == null) { bar.hidden = true; return; } bar.hidden = false; if (v === 'busy') { bar.removeAttribute('aria-valuenow'); return; } const pc = Math.round(Math.max(0, Math.min(1, v)) * 100); bar.firstChild.style.width = pc + '%'; bar.setAttribute('aria-valuenow', String(pc)); };
  const st = { yaw: .45, pitch: .06, zoom: 1, frame: 0, solver: null, cloth: null, run: 0, focus: null, focusSize: 0, bodyBox: null };
  let bodyJob = 0, drag = null;
  el.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!drag) return; st.yaw = drag.yaw + (e.clientX - drag.x) * .01; st.pitch = clamp(drag.pitch + (e.clientY - drag.y) * .005, -.5, .6); render(); });
  // A click (no drag) on the garment picks its pattern piece.
  el.addEventListener('pointerup', e => { const d = drag; drag = null; if (onPick && d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) { const hit = pickPoint(e.clientX, e.clientY); if (hit) onPick(hit.id, hit.at); } });
  el.addEventListener('pointercancel', () => drag = null);
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  function pick(x, y) {
    if (!st.cloth?.visible || !st.groupPieces) return null;
    const r = el.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(st.cloth, false)[0]; if (!hit) return null;
    const at = hit.faceIndex * 3, gi = st.cloth.geometry.groups.findIndex(g => at >= g.start && at < g.start + g.count);
    return st.groupPieces[gi] || null;
  }
  /** Where on the flat pattern a point of the draped cloth comes from: { id, at: {x, y} } in the piece's millimetres. */
  function pickPoint(x, y) {
    if (!st.cloth?.visible || !st.groupPieces || !st.material) return null;
    const r = el.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(st.cloth, false)[0]; if (!hit?.face) return null;
    const at = hit.faceIndex * 3, gi = st.cloth.geometry.groups.findIndex(g => at >= g.start && at < g.start + g.count), id = st.groupPieces[gi];
    if (!id) return null;
    const P = st.cloth.geometry.attributes.position, { a, b, c } = hit.face, local = st.cloth.worldToLocal(hit.point.clone());
    const w = new T.Vector3(); T.Triangle.getBarycoord(local, new T.Vector3().fromBufferAttribute(P, a), new T.Vector3().fromBufferAttribute(P, b), new T.Vector3().fromBufferAttribute(P, c), w);
    const M = st.material, mx = M[a * 2] * w.x + M[b * 2] * w.y + M[c * 2] * w.z, my = M[a * 2 + 1] * w.x + M[b * 2 + 1] * w.y + M[c * 2 + 1] * w.z;
    return Number.isFinite(mx + my) ? { id, at: { x: mx, y: my } } : { id, at: null };
  }
  // Fit map: how much each part of the settled cloth is stretched (red) or eased/compressed (blue) against its pattern.
  let fitMap = false;
  // Strain is measured from the solver's own positions (the drawn cloth is lifted off the body, which would read as
  // stretch) against the flat pattern itself: how much the cut cloth has to stretch or gather to sit this way.
  // Only the warp and weft links count: diagonals change length whenever cloth shears on the bias, which it does freely,
  // so they would read a relaxed garment as tight. Stretch is judged against what the fabric gives in that direction
  // (a jersey takes 18% lengthwise and 42% across, a denim 1–2%): per particle, the share of that allowance in use
  // (0.5 = half of it); cloth gathered in (shorter than the pattern) reads as the negative strain itself.
  function strainField() {
    const c = st.cloth; if (!c || !st.launch || !st.links) return null;
    const pos = st.simPositions || c.geometry.attributes.position.array, L = st.links, n = pos.length / 3;
    const sum = new Float32Array(n), cnt = new Float32Array(n);
    for (let k = 0; k < L.length; k += 4) {
      const a = L[k], b = L[k + 1], strain = Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) / L[k + 2] - 1;
      const v = strain > 0 ? strain / L[k + 3] : strain;
      sum[a] += v; sum[b] += v; cnt[a]++; cnt[b]++;
    }
    for (let i = 0; i < n; i++) sum[i] = cnt[i] ? sum[i] / cnt[i] : 0;
    return sum;
  }
  const TIGHT = .5, SNUG = .25, EASED = -.02;
  /**
   * The fit in words, per pattern piece: the share of its cloth using over half the fabric's stretch (tight), over a
   * quarter (snug), or gathered in by over 2% (eased), and the third of the piece (top, middle, bottom of the flat
   * pattern) where most of the strain is.
   */
  function fitReport() {
    const v = strainField(); if (!v || !st.ranges) return null;
    const M = st.material;
    return st.ranges.map(r => {
      let lo = Infinity, hi = -Infinity;
      for (let i = r.offset; i < r.offset + r.count; i++) { lo = Math.min(lo, M[i * 2 + 1]); hi = Math.max(hi, M[i * 2 + 1]); }
      let tight = 0, snug = 0, eased = 0; const band = [0, 0, 0];
      for (let i = r.offset; i < r.offset + r.count; i++) {
        if (v[i] > SNUG) { snug++; if (v[i] > TIGHT) tight++; band[Math.min(2, Math.floor((hi - M[i * 2 + 1]) / Math.max(1e-6, hi - lo) * 3))]++; } else if (v[i] < EASED) eased++;
      }
      const n = Math.max(1, r.count);
      return { pieceId: r.pieceId, tight: tight / n, snug: snug / n, eased: eased / n, where: snug ? ['top', 'middle', 'bottom'][band.indexOf(Math.max(...band))] : null };
    });
  }
  function strainColors() {
    const c = st.cloth, v = strainField(); if (!v) return;
    const n = v.length, col = new Float32Array(n * 3), cold = new T.Color(0x3b6fd6), mid = new T.Color(0xf2efe6), hot = new T.Color(0xd2232a), tmp = new T.Color();
    let tight = 0;
    for (let i = 0; i < n; i++) {
      const k = v[i] > 0 ? Math.min(1, v[i] / (TIGHT * 1.4)) : Math.max(-1, v[i] / .04); if (v[i] > TIGHT) tight++;
      tmp.copy(mid).lerp(k > 0 ? hot : cold, Math.abs(k)); col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    c.geometry.setAttribute('color', new T.BufferAttribute(col, 3));
    return { tightShare: n ? tight / n : 0 };
  }
  let fitMaterial = null, savedMaterials = null;
  function applyFitMap() {
    const c = st.cloth; if (!c) return null;
    if (fitMap) {
      const info = strainColors();
      fitMaterial ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide });
      if (!savedMaterials) { savedMaterials = c.material; c.material = Array.isArray(savedMaterials) ? savedMaterials.map(() => fitMaterial) : fitMaterial; }
      render(); return info;
    }
    if (savedMaterials) { c.material = savedMaterials; savedMaterials = null; }
    render(); return null;
  }
  el.addEventListener('wheel', e => { e.preventDefault(); st.zoom = clamp(st.zoom * (e.deltaY > 0 ? .92 : 1.08), .7, 3); render(); }, { passive: false });
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); st.yaw += d * Math.PI / 8; render(); } });
  new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render(); }).observe(el);

  function render() {
    if (st.frame) return;
    st.frame = requestAnimationFrame(() => {
      st.frame = 0; turn.rotation.z = st.yaw;
      // Design and Make share built bodies; a body stands in whichever room is drawing.
      if (room.body && room.body.visual.parent !== turn) { turn.add(room.body.visual); room.body.visual.visible = room.view === 'model'; }
      // Frame the whole body on a model; frame just the cloth when the garment is shown alone.
      const box = st.bodyBox, hgt = box ? box.max.z - box.min.z : 1.7, solo = room.view === 'solo' && st.focus;
      const focus = solo ? st.focus : box ? new T.Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, box.min.z + hgt * (.52 - frameLift)) : new T.Vector3(0, 0, 0);
      const dist = (solo ? st.focusSize * 2.2 : hgt * (2.15 + frameLift)) / st.zoom;
      camera.position.set(focus.x, focus.y - dist * Math.cos(st.pitch), focus.z + dist * Math.sin(st.pitch)); camera.lookAt(focus);
      renderer.render(scene, camera);
    });
  }
  /** Resolves the body for the current model choice; falls back to the fit model if a character cannot build. */
  // The newest request's promise: an older request that finishes late hands back the newest body instead of its own.
  let latestBody = null;
  function prepareBody(opts) { const job = buildBody(opts); latestBody = job; return job; }
  async function buildBody({ top = false, wide = top } = {}) {
    const job = ++bodyJob;
    let next;
    try {
      if (room.model === 'standard') next = await cached('form:' + size(), () => formBody(size()));
      else {
        const sys = await loadCharacterSystem({ poseOnly: true });
        const c = room.model === 'yours' && room.character ? room.character : (randomChar ||= randomCharacter(sys.schema, sys.R));
        const label = room.model === 'yours' ? (c.name || 'Your model') : 'Random model', key = JSON.stringify(c) + (top ? ':top' : '') + (wide ? ':wide' : '');
        // Only say so when a body is really being built (a block change on the same body is instant).
        // Every caller drapes next, and the drape takes the bar over.
        if (!cache.has(key)) { onStatus(room.model === 'yours' ? 'Bringing in your Eden character…' : 'Building a random model…'); progress('busy'); }
        next = await cached(key, () => realBody(c, label, top, wide));
      }
    } catch (err) {
      console.warn('Lab model:', err);
      onStatus('That model could not be built on this device, so the studio fit model is standing in.', true);
      next = await cached('form:' + size(), () => formBody(size()));
    }
    if (job !== bodyJob) return latestBody;
    if (room.body && room.body !== next) turn.remove(room.body.visual);
    room.body = next; onLabel(next.label);
    return next;
  }
  /** Sews `project` and drapes it on the current body. Resolves when the solve is running. */
  /** Start positions for an edit of the last drape on this body (see drape), or null to drape from the start. */
  function warmStart(topo, project, body) {
    const L = st.last;
    if (!L?.positions || L.body !== body || L.kind !== project.kind || window.labCold) return null;
    const out = new Float32Array(topo.positions.length), M = topo.materialCoordinates, PM = L.material, P = L.positions;
    for (const r of topo.pieceParticleRanges) {
      const o = L.ranges.find(x => x.pieceId === r.pieceId); if (!o) return null;
      // Nearest old particle on the flat pattern, through a 40 mm grid of the old piece.
      const cell = 40, grid = new Map(), key = (x, y) => x + ',' + y;
      for (let j = o.offset; j < o.offset + o.count; j++) { const k = key(Math.floor(PM[j * 2] / cell), Math.floor(PM[j * 2 + 1] / cell)); (grid.get(k) || grid.set(k, []).get(k)).push(j); }
      for (let i = r.offset; i < r.offset + r.count; i++) {
        const x = M[i * 2], y = M[i * 2 + 1], gx = Math.floor(x / cell), gy = Math.floor(y / cell); let best = -1, bd = Infinity;
        for (let ring = 0; ring < 6 && (best < 0 || ring < 2); ring++) for (let dx = -ring; dx <= ring; dx++) for (let dy = -ring; dy <= ring; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          for (const j of grid.get(key(gx + dx, gy + dy)) || []) { const d = (PM[j * 2] - x) ** 2 + (PM[j * 2 + 1] - y) ** 2; if (d < bd) { bd = d; best = j; } }
        }
        if (best < 0 || bd > 150 * 150) return null; // the piece grew too far to start from the old cloth
        out[i * 3] = P[best * 3]; out[i * 3 + 1] = P[best * 3 + 1]; out[i * 3 + 2] = P[best * 3 + 2];
      }
    }
    return out;
  }
  // `stale()` true means a newer drape is on its way: this one stops at its next wait instead of cutting and sewing a
  // pattern about to be replaced (Make's first drape waits for the body, and the pattern is then cut to it).
  async function drape(project, { maxFrames = 240, stale = () => false } = {}) {
    project = clothOnly(project);
    room.project = project;
    const run = ++st.run;
    st.solver?.terminate(); st.solver = null; progress('busy');
    // The last drape stays on the model, dimmed, until the new one is ready to show: the model is never left bare
    // while a change drapes.
    const dispose = c => { if (!c) return; turn.remove(c); c.geometry.dispose(); for (const m of [].concat(c.material)) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } };
    if (st.prev) dispose(st.prev);
    st.prev = st.cloth; st.cloth = null; savedMaterials = null;
    if (st.prev) for (const m of [].concat(st.prev.material)) { m.transparent = true; m.opacity = .55; m.depthWrite = false; m.needsUpdate = true; }
    const dropPrev = () => { if (st.prev) { dispose(st.prev); st.prev = null; } };
    let body = room.body || await prepareBody();
    // Legwear is fitted on the character wearing the creator's starter top; tops on the bare torso they drape over.
    const { top: wantsTop, wide: wantsWide } = bodyVariant(project.kind);
    if (body.kind === 'real' && (!!body.top !== wantsTop || !!body.wide !== wantsWide)) body = await prepareBody({ top: wantsTop, wide: wantsWide });
    if (run !== st.run || stale()) return;
    if (st.prev && st.prevBody !== body) dropPrev();
    if (body.pairs && !st.prev) unmask(body);
    st.prevBody = body;
    if (body.visual.parent !== turn) { turn.add(body.visual); }
    st.bodyBox = body.box; body.visual.visible = room.view === 'model';
    const legs = LOWER_GARMENTS.has(project.kind);
    // The fitting-room trousers stay on under legwear too: the skin beneath them has been removed by the generator.
    if (body.kind === 'real') showLowerBody(body.model, true);
    const field = body.kind === 'real' && legs ? body.legsCollider : body.collider;
    if (!project.pieces.length || !project.seams.length) { dropPrev(); progress(null); onStatus(project.pieces.length ? 'Sew the pieces together to drape them: draw more pieces or press Auto-sew.' : 'Draw a piece to begin.'); render(); return; }
    // Tops and dresses first settle on Form's fitting body, built from these measurements. On a long-legged character
    // (inseam near half the height) that body's legs part high enough for a skirt to drop between them, and it stays
    // trapped there when the body turns into the character: the fitting body gets an ordinary inseam instead. Legwear
    // too: high-parted legs caught trousers, shorts and skirts at the hips (side fins, a torn skirt). Only the settle
    // body changes; the pattern is still cut to the real inseam.
    if (body.kind === 'real' && project.avatar?.inseam && project.avatar?.height) {
      const { height, inseam } = project.avatar;
      if (inseam > height * INSEAM_LONG) project = { ...project, avatar: { ...project.avatar, inseam: Math.round(height * INSEAM_CAP) } };
    }
    onStatus('Cutting and sewing the pattern…');
    await new Promise(r => setTimeout(r, 0));
    if (run !== st.run || stale()) return;
    try {
      // Bodies get a finer cloth (20 mm instead of 30 mm), so it follows the curve of the shoulders and an armhole is
      // sewn at enough points that the sleeve cap can't bow away from the body between them.
      const topo = F.buildGarmentClothTopology(project, body.kind === 'real' || body.pairs ? 5 : 3, false, true, true);
      const geo = new T.BufferGeometry(), count = topo.inverseMass.length;
      geo.setAttribute('position', new T.BufferAttribute(topo.positions.slice(), 3));
      const uv = new Float32Array(count * 2), owner = new Int32Array(count).fill(-1), mats = [];
      for (const [k, range] of topo.pieceParticleRanges.entries()) {
        const p = project.pieces.find(x => x.id === range.pieceId), b = F.patternGraphicBounds(p);
        for (let i = range.offset; i < range.offset + range.count; i++) { uv.set(F.garmentUV(p, topo.materialCoordinates[i * 2], topo.materialCoordinates[i * 2 + 1], b), i * 2); owner[i] = k; }
        const mat = clothMaterial(project.fabric, b); mats.push(mat);
        F.garmentPieceTexture(project, p).then(tex => { if (!tex || run !== st.run) return tex?.dispose(); tex.anisotropy = 4; mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; render(); }).catch(() => {});
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      // One draw group per pattern piece, so each piece carries its own printed texture.
      const byPiece = mats.map(() => []), tris = topo.triangles;
      for (let t = 0; t < tris.length; t += 3) byPiece[Math.max(0, owner[tris[t]])].push(tris[t], tris[t + 1], tris[t + 2]);
      const index = []; byPiece.forEach((list, k) => { geo.addGroup(index.length, list.length, k); index.push(...list); });
      geo.setIndex(index); geo.computeVertexNormals();
      st.cloth = new T.Mesh(geo, mats); turn.add(st.cloth); frameGarment(); render();
      st.groupPieces = topo.pieceParticleRanges.map(r => r.pieceId); st.ranges = topo.pieceParticleRanges.map(r => ({ ...r }));
      // The warp and weft links inside each piece with their length on the flat pattern: what the fit map measures.
      const patternRest = patternLengths(topo, owner), links = [];
      // Each link's stretch allowance comes from the fabric (Form's stretchWarp / stretchWeft, %), by its direction
      // against the piece's grain (0° = vertical, grain vector (sin a, cos a)).
      const fab = project.fabric || {}, warp = (fab.stretchWarp ?? 2) / 100, weft = (fab.stretchWeft ?? 3) / 100, M0 = topo.materialCoordinates;
      const grainOf = new Map(project.pieces.map(p => [p.id, (p.grainAngle || 0) * Math.PI / 180])), pieceOf = topo.pieceParticleRanges.map(r => r.pieceId);
      topo.constraints.forEach((c, i) => {
        if (!(patternRest[i] > 0)) return;
        const g = grainOf.get(pieceOf[owner[c.a]]) || 0, dx = M0[c.b * 2] - M0[c.a * 2], dy = M0[c.b * 2 + 1] - M0[c.a * 2 + 1], d = Math.hypot(dx, dy) || 1;
        const cos2 = ((dx * Math.sin(g) + dy * Math.cos(g)) / d) ** 2;
        links.push(c.a, c.b, patternRest[i], Math.max(.01, warp * cos2 + weft * (1 - cos2)));
      });
      st.links = links; st.material = topo.materialCoordinates; st.launch = topo.positions.slice(); savedMaterials = null;
      // Real characters drape in three stages (tools/lab/form-fabric/btr-cloth-worker.ts): Form's dressing on its fitting
      // body built to the character's measurements, then that body morphs into the character (pins released), then rest.
      // An edit to the garment last draped on this body starts from where that cloth lies: each particle takes the place
      // of the nearest particle (on the flat pattern) of the same piece last time, and the cloth only settles again,
      // in seconds instead of a full dressing. A new piece, another garment or another body drapes from the start.
      const warm = warmStart(topo, project, body);
      const staged = body.kind === 'real' && !warm, settle = 110, morph = 140, total = staged ? settle + morph + 150 : warm ? 130 : maxFrames;
      const fitField = staged ? await fitBodyField(project.avatarProfile, project.avatar) : field;
      if (run !== st.run) return;
      // Stitch groups from Form's seam constraints (particles sewn together), found once per drape.
      const parent = new Int32Array(count).map((_, i) => i), find = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
      for (const c of topo.constraints) if (c.kind === 'seam') { const a = find(c.a), b = find(c.b); if (a !== b) parent[a] = b; }
      const groupsOf = new Map(); for (let i = 0; i < count; i++) { const r = find(i); if (r !== i || groupsOf.has(r)) (groupsOf.get(r) || groupsOf.set(r, [r]).get(r)).push(i); }
      const stitches = [...groupsOf.values()].filter(g => g.length > 1);
      // Cloth beside a seam: the stitched particles and two rings around them. Drawn with three passes of smoothing, so the
      // ridge the solver leaves where two panels meet reads as a seam, not as a fin of cloth.
      const nbr = Array.from({ length: count }, () => new Set());
      for (let t = 0; t < tris.length; t += 3) { const a = tris[t], b = tris[t + 1], c = tris[t + 2]; nbr[a].add(b).add(c); nbr[b].add(a).add(c); nbr[c].add(a).add(b); }
      const near = new Set(); for (const g of stitches) for (const i of g) { near.add(i); for (const j of nbr[i]) { near.add(j); for (const k of nbr[j]) near.add(k); } }
      const nearList = [...near], nbrList = nearList.map(i => [...nbr[i]]), tmp = new Float32Array(nearList.length * 3);
      const smoothSeams = arr => {
        for (let pass = 0; pass < 3; pass++) {
          nearList.forEach((i, k) => { const N = nbrList[k]; let x = 0, y = 0, z = 0; for (const j of N) { x += arr[j * 3]; y += arr[j * 3 + 1]; z += arr[j * 3 + 2]; } const n = N.length || 1; tmp[k * 3] = arr[i * 3] * .5 + x / n * .5; tmp[k * 3 + 1] = arr[i * 3 + 1] * .5 + y / n * .5; tmp[k * 3 + 2] = arr[i * 3 + 2] * .5 + z / n * .5; });
          nearList.forEach((i, k) => { arr[i * 3] = tmp[k * 3]; arr[i * 3 + 1] = tmp[k * 3 + 1]; arr[i * 3 + 2] = tmp[k * 3 + 2]; });
          weld(arr, 3);
        }
      };
      // The solver can leave buckles one cloth cell wide where cloth is squeezed sideways (a skirt between the legs);
      // real cloth folds wider than that. The drawing (never the simulation) gets two rounds of Taubin smoothing, a
      // shrink-free filter: cell-sized ripples wash out, folds and the garment's shape stay.
      const off = new Int32Array(count + 1); for (let i = 0; i < count; i++) off[i + 1] = off[i] + nbr[i].size;
      const adj = new Int32Array(off[count]); for (let i = 0; i < count; i++) { let k = off[i]; for (const j of nbr[i]) adj[k++] = j; }
      const lap = new Float32Array(count * 3);
      const taubin = arr => {
        for (const f of [.5, -.53, .5, -.53]) {
          for (let i = 0; i < count; i++) { const a = off[i], b = off[i + 1]; if (b === a) { lap[i * 3] = lap[i * 3 + 1] = lap[i * 3 + 2] = 0; continue; } let x = 0, y = 0, z = 0; for (let k = a; k < b; k++) { const j = adj[k]; x += arr[j * 3]; y += arr[j * 3 + 1]; z += arr[j * 3 + 2]; } const n = b - a; lap[i * 3] = x / n - arr[i * 3]; lap[i * 3 + 1] = y / n - arr[i * 3 + 1]; lap[i * 3 + 2] = z / n - arr[i * 3 + 2]; }
          for (let i = 0; i < count * 3; i++) arr[i] += f * lap[i];
          weld(arr, 3);
        }
      };
      const weld = (arr, k) => {
        for (const g of stitches) {
          let x = 0, y = 0, z = 0; for (const i of g) { x += arr[i * k]; y += arr[i * k + 1]; z += arr[i * k + 2]; }
          x /= g.length; y /= g.length; z /= g.length;
          for (const i of g) { arr[i * k] = x; arr[i * k + 1] = y; arr[i * k + 2] = z; }
        }
      };
      const sign = i => owner[i] >= 0 ? outward[owner[i]] : 1;
      const weldNormals = nrm => {
        for (const g of stitches) {
          let x = 0, y = 0, z = 0; for (const i of g) { const k = sign(i); x += nrm[i * 3] * k; y += nrm[i * 3 + 1] * k; z += nrm[i * 3 + 2] * k; }
          const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
          for (const i of g) { const k = sign(i); nrm[i * 3] = x * k; nrm[i * 3 + 1] = y * k; nrm[i * 3 + 2] = z * k; }
        }
      };
      // Every drape runs on the Lab's worker: rest lengths move from Form's launch shape to the flat pattern's.
      // Drawing one solver frame: the cloth a hair off the body (its real thickness), so skin never flickers through a
      // settled garment. Seams are welded for drawing: both sides of a stitch share one position and one normal, so the
      // lift never opens a crack between panels.
      // Which side of each piece is its outside. A mirrored copy is triangulated the other way round, so its front faces
      // point into the body; the lift and the shading of the inside have to know. On a body the cloth is convex: the
      // cloth round a point (within 12 cm) has its centre on the inner side, so a piece's outside is where most of its
      // normals point away from that centre.
      const outward = new Float32Array(mats.length).fill(1), pieceSample = mats.map(() => []);
      for (let i = 0; i < count; i++) if (owner[i] >= 0) pieceSample[owner[i]].push(i);
      pieceSample.forEach((l, k) => { const step = Math.max(1, Math.floor(l.length / 160)); pieceSample[k] = l.filter((_, j) => j % step === 0); });
      const refStep = Math.max(1, Math.floor(count / 900)), refs = []; for (let i = 0; i < count; i += refStep) refs.push(i);
      const orient = (pos, nrm) => {
        const R2 = .12 * .12;
        pieceSample.forEach((list, k) => {
          let vote = 0;
          for (const i of list) {
            const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let cx = 0, cy = 0, cz = 0, n = 0;
            for (const j of refs) { const dx = pos[j * 3] - x, dy = pos[j * 3 + 1] - y, dz = pos[j * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < R2) { cx += dx; cy += dy; cz += dz; n++; } }
            if (n < 4) continue;
            const d = -(nrm[i * 3] * cx + nrm[i * 3 + 1] * cy + nrm[i * 3 + 2] * cz) / n; vote += d > 0 ? 1 : d < 0 ? -1 : 0;
          }
          if (vote) outward[k] = vote > 0 ? 1 : -1; mats[k].userData.outward.value = outward[k];
        });
      };
      let paints = 0;
      const paint = positions => {
        const out = geo.attributes.position.array; st.simPositions = positions; out.set(positions); weld(out, 3); taubin(out); smoothSeams(out); geo.computeVertexNormals();
        const nrm = geo.attributes.normal.array, lift = body.kind === 'real' ? .005 : .004;
        if (paints++ % 12 === 0) orient(out, nrm);
        // Pieces either side of a seam can be wound opposite ways (a mirrored sleeve, the back): their raw normals point
        // opposite ways, and a plain average cancels into a wrong normal that lights the seam as a pale or dark streak.
        // Each side's normal is turned to the outside before the average and given back in its own winding.
        weldNormals(nrm);
        for (let i = 0; i < count; i++) { const l = lift * (owner[i] >= 0 ? outward[owner[i]] : 1); out[i * 3] += nrm[i * 3] * l; out[i * 3 + 1] += nrm[i * 3 + 1] * l; out[i * 3 + 2] += nrm[i * 3 + 2] * l; }
        geo.attributes.position.needsUpdate = true;
      };
      const finish = () => {
        progress(null); dropPrev();
        st.last = { body, kind: project.kind, positions: st.simPositions?.slice(), material: topo.materialCoordinates, ranges: st.ranges };
        if (fitMap) setTimeout(applyFitMap, 0);
        if (staged || body.pairs) { st.cloth.visible = true; try { maskUnderCloth(body, st.cloth, owner, wantsTop ? new T.Box3().setFromObject(st.cloth).max.z - .02 : project.kind === 'dress' ? Infinity : null); } catch (err) { console.warn('Lab skin mask:', err); } }
        frameGarment(); onStatus('Draped. Drag to turn it.'); render(); onDraped();
      };
      // The same cut on the same body drapes the same way: a settled drape is kept, so undo, redo, artwork and colour
      // changes (which do not move the cloth) show at once instead of solving again.
      const dkey = drapeKey(project, body), hit = drapeCache.get(dkey);
      if (hit && hit.length === count * 3 && !window.labStopAt) { drapeCache.delete(dkey); drapeCache.set(dkey, hit); st.cloth.visible = true; paint(hit.slice()); finish(); onStatus('Draped. Drag to turn it.'); render(); return; }
      const worker = new Worker(new URL('./form/btr-cloth-worker.mjs?v=3', import.meta.url), { type: 'module' }); st.solver = worker;
      let frames = 0, still = 0, lastPos = null;
      const calm = staged ? settle + morph + 20 : warm ? 50 : 125, doneAt = staged ? settle + morph : 40;
      if (staged) { st.cloth.visible = false; onStatus('Fitting the garment to your model…'); }
      progress(0);
      worker.onmessage = e => {
        if (run !== st.run || !e.data.positions) return;
        frames++;
        const stage = e.data.stats?.stage;
        // While the garment settles on Form's fitting body it is out of place on the character: keep it hidden until
        // the body starts turning into the character (with reduced motion, until it has come to rest).
        // Fit-check hook: window.labStopAt = n freezes the drape after n frames (shown, solver stopped).
        if (!staged && frames === 1) dropPrev();
        if (window.labStopAt && frames >= window.labStopAt) { dropPrev(); st.cloth.visible = true; const out = geo.attributes.position.array; out.set(e.data.positions); geo.computeVertexNormals(); geo.attributes.position.needsUpdate = true; worker.terminate(); if (st.solver === worker) st.solver = null; render(); onStatus('Draped. Drag to turn it.'); return; }
        if (staged) { const show = reduced ? frames > total : stage !== 'settle'; if (st.cloth.visible !== show) { st.cloth.visible = show; if (show) { dropPrev(); if (body.pairs) unmask(body); } } if (!show && frames <= total) { if (frames % 5 === 0) progress(frames / doneAt); return; } }
        // Draw the cloth a hair off the body (its real thickness), so skin never flickers through a settled garment.
        // Seams are welded for drawing: both sides of a stitch share one position and one normal, so the lift never
        // opens a crack between panels.
        paint(e.data.positions); if (frames < doneAt) progress(frames / doneAt);
        if (frames % 20 === 0) frameGarment();
        render();
        if (staged && frames === settle + 1) onStatus('Settling onto your model…');
        // Once it reads as draped the bar goes: the last few frames only settle small folds.
        if (frames === doneAt) { onStatus('Draped. Drag to turn it.'); progress(null); }
        // Settled cloth ends the drape early: once the rest lengths have reached the pattern's (the ramp is over), ten
        // frames in a row where no particle moves more than 0.2 mm.
        const p = e.data.positions;
        if (frames > calm && lastPos && lastPos.length === p.length) { let most = 0; for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - lastPos[i]); if (d > most) most = d; } still = most < .0002 ? still + 1 : 0; }
        lastPos = lastPos && lastPos.length === p.length ? (lastPos.set(p), lastPos) : p.slice();
        if (frames > total || still >= 10 || (!staged && reduced && frames > 130)) {
          worker.terminate(); if (st.solver === worker) st.solver = null;
          remember(dkey, st.simPositions); finish();
        }
      };
      const { positions, triangles, constraints, capsules, solverProfile } = topo;
      if (warm) positions.set(warm); else if (project.hoodDown !== false) hoodDown(positions, topo, project, owner);
      const copy = f => f ? { ...f, min: [...f.min], max: [...f.max], dimensions: [...f.dimensions], values: f.values.slice() } : null;
      worker.postMessage({ type: 'init', runId: String(run), positions, triangles, inverseMass: new Float32Array(topo.inverseMass), layers: new Uint16Array(topo.layers), constraints,
        config: { iterations: staged ? 12 : 8, selfCollision: false, adaptiveSubsteps: true, maxSubsteps: 4, collisionThickness: solverProfile.collisionThickness, selfCollisionRadius: solverProfile.selfCollisionRadius, dressingGuide: solverProfile.dressingGuide },
        colliders: capsules, meshCollider: copy(field), fitCollider: copy(fitField), bodyCollider: staged ? copy(field) : null, stages: { settle, morph }, keepPins: wantsTop, patternRest, restRamp: staged ? { start: settle, length: morph } : warm ? { start: 0, length: 40 } : { start: 30, length: 90 }, bodyThickness: Math.max(solverProfile.collisionThickness * 1.4, .009) });
      worker.postMessage({ type: 'start' });
      if (!staged) onStatus(warm ? 'Settling the change…' : 'Draping the cloth…');
    } catch (err) { dropPrev(); progress(null); onStatus('This pattern cannot be sewn yet: ' + (err.message || 'check the pieces and seams.'), true); render(); }
  }
  function frameGarment() {
    if (!st.cloth) return;
    const box = new T.Box3().setFromObject(st.cloth); if (box.isEmpty()) return;
    st.focus = box.getCenter(new T.Vector3()); st.focusSize = Math.max(.35, box.getSize(new T.Vector3()).length());
  }
  return Object.assign(room, {
    /** For fit checks (site/lab-fitcheck.mjs): the live renderer, scene, camera and cloth. */
    debug: () => ({ renderer, scene, camera, turn, cloth: st.cloth, body: room.body, solving: !!st.solver, st }),
    prepareBody, drape, render,
    /** Fit map on or off; returns { tightShare } (share of the cloth using over half the fabric's stretch) when on. */
    setFitMap(on) { fitMap = !!on; return applyFitMap(); },
    refreshFitMap() { return fitMap ? applyFitMap() : null; },
    /** Per piece: { pieceId, tight, snug, eased, where } (shares of its cloth), from the settled drape; null before one. */
    fitReport,
    pick,
    setView(v) { room.view = v; if (room.body) room.body.visual.visible = v === 'model'; render(); },
    setModel(kind) { room.model = kind; },
    setCharacter(c) { room.character = c; room.model = 'yours'; },
    turnTo(side) { st.yaw = side === 'back' ? Math.PI : 0; render(); },
    /** A 720×900 JPEG of the stage, for commission previews. */
    snapshot() {
      const c = document.createElement('canvas'); c.width = 720; c.height = 900; const ctx = c.getContext('2d');
      ctx.fillStyle = '#1b160f'; ctx.fillRect(0, 0, 720, 900);
      const src = renderer.domElement, k = Math.min(720 / src.width, 900 / src.height);
      ctx.drawImage(src, (720 - src.width * k) / 2, (900 - src.height * k) / 2, src.width * k, src.height * k);
      return c.toDataURL('image/jpeg', .82);
    },
    stop() { st.run++; st.solver?.terminate(); st.solver = null; progress(null); if (st.prev) { turn.remove(st.prev); st.prev = null; } }
  });
}
