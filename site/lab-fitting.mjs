// The Garment Lab's fitting room: one 3D stage where a Form Studio garment is sewn and draped on a body.
// Used by Make your garment (site/lab-make.mjs) and by Design your garment's "On your model" view (site/lab-onmodel.mjs).
//
// Bodies:
//  - Your model / Random model: real Eden characters (site/lab-character.mjs), posed to Form's fitting A-pose, measured,
//    shoulder-aligned with Form's layout body, and their skin (plus the default trousers, for tops) is what the cloth
//    collides with.
//  - Studio fit model: Form's own anatomical fitting body at a standard size.
// Built bodies are cached per character and shared by every room on the page.
import { loadCharacterSystem, savedCharacter, randomCharacter, buildCharacter, fitCharacter, showLowerBody, measureBody, shoulderTop, shiftFit, crotchZ } from './lab-character.mjs?v=17';
import { personOf, nextPerson, announce, readyDrape } from './lab-people.mjs?v=1';
import { clothOf, structure, strainOf, clothGrid, openEdges } from './lab-cloth.mjs?v=2';
import { makeLook } from './lab-cloth-look.mjs?v=1';
import { addPatches, addClosures, ribNormal, isRib } from './lab-trims.mjs?v=11';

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
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const cache = new Map();
let F = null, T = null;

export async function loadFabric() { F ||= await import('./form/form-fabric.mjs?v=6'); T = window.THREE; return F; }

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
  // A ready-made person (lab-people.mjs) is a file with its measurements beside it; anybody else is generated here.
  const person = await personOf(c), variant = top ? 'top' : 'bare', known = person?.bodies[variant]; if (person) announce(person);
  const model = await buildCharacter(c, { top }); step('build'); await rest();
  const fit = fitCharacter(T, model, { legwear: wide }); step('pose'); await rest();
  const base = bodyFromCharacter(c, Math.round(fit.height * 1000));
  let measurements = base.measurements;
  if (known) measurements = { ...known.measurements };
  else try { measurements = measureBody(fit.surface, base.measurements); if (fit.armLength > .4 && fit.armLength < .9) measurements.armLength = Math.round(fit.armLength * 1000); } catch (err) { console.warn('Lab model measure:', err); }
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
  // Kept on the device by character, so the same body comes back without building its field again (fieldStore).
  const fieldKey = [FIELD_VERSION, window.BTRAra?.WORKER, window.BTRAra?.ASSETS, JSON.stringify(c), top, wide].join('|');
  let made = null;
  const field = () => made ||= (async () => {
    let f = await storedField(fieldKey);
    if (!f) { f = await quickSdf(fit.withBottoms, .012) || await F.buildBodySdf(fit.withBottoms, .012); if (f) storeField(fieldKey, f = floored(f, fit.skin.geometry.boundingBox.min.z)); }
    if (!f) throw new Error('No collision surface'); return f;
  })().catch(error => { made = null; throw error; });
  // Only a solve needs it: a ready-made person usually comes with the drape already settled, so theirs waits until then.
  const collider = known ? null : await field(), legsCollider = collider;
  step('collision field');
  // Shoulder-top to crotch on this body, for capping a template's length (fitTemplateLength).
  // The garment first settles on Form's fitting body, whose crotch can sit higher than the character's: use the higher.
  let crotch = fit.skin.geometry.boundingBox.min.z + measurements.inseam / 1000;
  try { if (ref) crotch = Math.max(crotch, crotchZ(ref)); } catch {}
  const shoulderZ = shoulderTop(fit.skin);
  // The stage frames everything drawn, hair included (body.box is the body itself, for fitting).
  const frameBox = new T.Box3().setFromBufferAttribute(fit.skin.geometry.attributes.position);
  const torsoDrop = Math.min(shoulderZ, (() => { try { return ref ? shoulderTop(ref) : Infinity; } catch { return Infinity; } })()) - crotch;
  // The posed bounds of each skinned part (a pass over every vertex) are worked out here, while the body is built in
  // idle time, not by three on the first frame it is drawn (about 0.1-0.3 s).
  fit.stage.traverse(n => { if (n.isSkinnedMesh && !n.boundingSphere) n.computeBoundingSphere(); });
  return { kind: 'real', key: JSON.stringify(c) + (top ? ':top' : '') + (wide ? ':wide' : ''), top, wide, torsoDrop, shoulderZ, frameBox, model, profile: base.profile, measurements, visual: fit.stage, box: fit.skin.geometry.boundingBox.clone(), collider, legsCollider, field, person: known ? person : null, variant, skin: fit.skin, surface: fit.surface, pairs: fit.pairs,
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
  const meshes = [], v = new T.Vector3();
  object.traverse(m => {
    if (!m.isMesh || !m.geometry?.attributes.position || !only(m)) return;
    const P = m.geometry.attributes.position, n = P.count, W = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
    meshes.push({ W, idx: m.geometry.index ? m.geometry.index.array.slice() : null });
  });
  if (!meshes.length) return null;
  const bounds = new T.Box3().setFromObject(object).expandByScalar(pad), min = bounds.min.toArray(), size = bounds.getSize(new T.Vector3()).toArray();
  const dims = grid ? grid(size) : size.map(a => Math.max(4, Math.ceil(a / cell) + 1)), h = size.map((a, k) => a / (dims[k] - 1));
  const values = await sdfJob(meshes, { min, h, dims, reach });
  return values && { min, max: bounds.max.toArray(), dimensions: dims, values };
}
// The field is built in a worker (lab-sdf-worker.mjs), so the page never waits on it; without module workers it is
// built here, with a frame for the page after every ~80 ms of work.
let sdfWorker = null, sdfJobs = 0;
const sdfWaiting = new Map();
function sdfJob(meshes, grid) {
  if (sdfWorker !== false) {
    try {
      if (!sdfWorker) {
        sdfWorker = new Worker(new URL('./lab-sdf-worker.mjs?v=3', import.meta.url), { type: 'module' });
        sdfWorker.onmessage = ({ data }) => { const job = sdfWaiting.get(data.id); if (!job) return; sdfWaiting.delete(data.id); data.error ? job.no(new Error(data.error)) : job.ok(data.values); };
        sdfWorker.onerror = e => { e.preventDefault?.(); const jobs = [...sdfWaiting.values()]; sdfWaiting.clear(); sdfWorker.terminate(); sdfWorker = false; for (const j of jobs) j.retry(); };
      }
      return new Promise((ok, no) => {
        const id = ++sdfJobs, copy = meshes.map(m => ({ W: m.W.slice(), idx: m.idx }));
        sdfWaiting.set(id, { ok, no, retry: () => inPage(meshes, grid).then(ok, no) });
        sdfWorker.postMessage({ id, meshes: copy, grid }, copy.map(m => m.W.buffer));
      });
    } catch { sdfWorker = false; }
  }
  return inPage(meshes, grid);
}
// Cutting and sewing a pattern into cloth (Form's buildGarmentClothTopology, most of a second for a hoodie) also runs
// in a worker (lab-topo-worker.js), loaded when a fitting room opens; the page does it itself if that fails.
let topoWorker = null, topoJobs = 0;
const topoWaiting = new Map();
function topoJob(project, fine, onto = null) {
  if (topoWorker === false) return Promise.reject(new Error('no worker'));
  if (!topoWorker) {
    topoWorker = new Worker(new URL('./lab-topo-worker.js?v=7', import.meta.url));
    topoWorker.onmessage = ({ data }) => { const job = topoWaiting.get(data.id); if (!job) return; topoWaiting.delete(data.id); data.error ? job.no(new Error(data.error)) : job.ok(data.topo); };
    topoWorker.onerror = e => { e.preventDefault?.(); topoWorker.terminate(); topoWorker = false; for (const j of topoWaiting.values()) j.no(new Error('worker failed')); topoWaiting.clear(); };
  }
  return new Promise((ok, no) => {
    const id = ++topoJobs; topoWaiting.set(id, { ok, no });
    try { topoWorker.postMessage({ id, project, fine, onto, three: document.querySelector('script[src*="three.min.js"]')?.src, fabric: new URL('./form/form-fabric.mjs?v=6', import.meta.url).href }); }
    catch (e) { topoWaiting.delete(id); no(e); }
  });
}
/** The ground is solid too: a long hem lies on it and never hangs through. */
function floored(f, floor) {
  const [nx, ny, nz] = f.dimensions, h = (f.max[2] - f.min[2]) / Math.max(1, nz - 1); for (let k = 0; k < nz; k++) { const d = f.min[2] + k * h - floor; if (d > .3) break; for (let i = nx * ny * k; i < nx * ny * (k + 1); i++) if (f.values[i] > d) f.values[i] = d; } return f;
}
/** What a drafted block is dressed on (lab-launch.mjs): the character's collision field and joints, both sides averaged. */
function characterMarks(body, field) {
  const v = body.visual, bones = body.model?.byName; if (body.kind !== 'real' || !bones || !field) return null;
  v.updateWorldMatrix(true, true); const M = v.matrix.clone().multiply(v.matrixWorld.clone().invert()), at = n => bones[n] && new T.Vector3().setFromMatrixPosition(bones[n].matrixWorld).applyMatrix4(M), marks = {};
  for (const [name, bone] of [['shoulder', 'upperarm01'], ['elbow', 'lowerarm01'], ['wrist', 'wrist'], ['hip', 'upperleg01'], ['knee', 'lowerleg01'], ['ankle', 'foot']]) { const l = at(bone + '.L'), r = at(bone + '.R'); if (!l || !r) return null; marks['l-' + name] = [(Math.abs(l.x) + Math.abs(r.x)) / 2, (l.y + r.y) / 2, (l.z + r.z) / 2]; }
  return { field: { min: [...field.min], max: [...field.max], dimensions: [...field.dimensions], values: field.values }, marks, floor: body.box.min.z, rise: (body.box.min.z + body.box.max.z) / 2 };
}
function warmTopology() { try { topoJob(null, 0).catch(() => {}); } catch {} }
async function clothTopology(project, fine, onto = null) {
  try { const t = await topoJob(project, fine, onto); if (t?.positions) return t; } catch {}
  const L = await import('./lab-launch.mjs?v=7'); if (L.canLaunch(project)) return L.launchGarment(F, project, onto); // a drafted block
  return F.buildGarmentClothTopology(project, fine, false, true, true);
}
async function inPage(meshes, grid) {
  const { sdfField } = await import('./lab-sdf.mjs?v=3');
  let lap = performance.now();
  return sdfField(meshes, grid, async () => { if (performance.now() - lap < 80) return; await new Promise(r => setTimeout(r, 0)); lap = performance.now(); });
}
/**
 * A body's collision field kept in IndexedDB (about 2 MB each, the newest six), keyed by everything that shapes it: the
 * character, the generator's version and FIELD_VERSION. Raise FIELD_VERSION when fitCharacter, shiftFit or the field
 * itself changes, or bodies keep yesterday's field.
 */
const FIELD_VERSION = 6, FIELD_KEEP = 6;
let fieldDbOpen = null;
// Stores: 'field' holds collision fields, 'drape' settled cloth positions, 'used' only when each entry (named
// 'field|key' or 'drape|key') was last used, so marking one as used (and pruning) never reads or rewrites megabytes.
function fieldDb() {
  return fieldDbOpen ||= new Promise(resolve => {
    try {
      const r = indexedDB.open('btr-lab-fields', 3);
      r.onupgradeneeded = () => { for (const n of [...r.result.objectStoreNames]) r.result.deleteObjectStore(n); for (const n of ['field', 'drape', 'used']) r.result.createObjectStore(n); };
      r.onsuccess = () => resolve(r.result); r.onerror = r.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}
async function fieldTx(name, mode, run) {
  const d = await fieldDb(); if (!d) return null;
  return new Promise(resolve => { try { const t = d.transaction(name, mode), out = run(t.objectStore(name)); t.oncomplete = () => resolve(out?.result ?? null); t.onerror = t.onabort = () => resolve(null); } catch { resolve(null); } });
}
async function kept(store, key) {
  try { const v = await fieldTx(store, 'readonly', st => st.get(key)); if (v != null) fieldTx('used', 'readwrite', st => st.put(Date.now(), store + '|' + key)); return v; }
  catch { return null; }
}
async function keep(store, key, value, limit) {
  try {
    await fieldTx(store, 'readwrite', st => st.put(value, key));
    await fieldTx('used', 'readwrite', st => st.put(Date.now(), store + '|' + key));
    const keys = await fieldTx('used', 'readonly', st => st.getAllKeys()), when = await fieldTx('used', 'readonly', st => st.getAll());
    if (!keys || !when) return;
    const mine = keys.map((k, i) => [String(k), when[i]]).filter(([k]) => k.startsWith(store + '|'));
    if (mine.length <= limit) return;
    const old = mine.sort((a, b) => b[1] - a[1]).slice(limit).map(([k]) => k);
    await fieldTx(store, 'readwrite', st => { for (const k of old) st.delete(k.slice(store.length + 1)); });
    await fieldTx('used', 'readwrite', st => { for (const k of old) st.delete(k); });
  } catch {}
}
async function storedField(key) {
  const f = await kept('field', key);
  return f && f.values instanceof Float32Array && f.values.length === f.dimensions[0] * f.dimensions[1] * f.dimensions[2] ? f : null;
}
function storeField(key, field) { return keep('field', key, { min: [...field.min], max: [...field.max], dimensions: [...field.dimensions], values: field.values }, FIELD_KEEP); }
// Settled drapes, so coming back to the same design on the same body shows it draped without solving again. Raise
// DRAPE_VERSION when the solver, its settings or the cloth's cutting change.
const DRAPE_VERSION = 6, DRAPE_KEEP = 16, drapeStoreKey = key => [DRAPE_VERSION, window.BTRAra?.WORKER, key].join('|');
async function storedDrape(key) { const p = await kept('drape', drapeStoreKey(key)); return p instanceof Float32Array ? p : null; }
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
function maskUnderCloth(body, cloth, open, legwearTop = null, moving = null) {
  // `moving` (kept between calls while the cloth moves): one part of the body a call, hair and face left for when it rests.
  let masks = skinMask(body); if (!masks) return;
  if (moving) { const parts = masks.filter(m => !m.discard || m.worn), k = moving.at = ((moving.at ?? -1) + 1) % parts.length; masks = [parts[k]]; if (!k) moving.grid = null; }
  const box = new T.Box3().setFromObject(cloth).expandByScalar(.03);
  // `open`: the particles on the garment's real openings (neckline, hem, cuffs), not on a seam.
  const cp = cloth.geometry.attributes.position.array, grid = moving?.grid || clothGrid(cp, cloth.geometry.index.array, open), o = new T.Vector3(), d = new T.Vector3();
  if (moving) moving.grid = grid;
  // The face is not masked like the rest: skin, brows and lashes in front of the ears (hairline to chin: 6–26 cm below
  // the crown, front half of the head) would show a hole for any stray hit. Only a face point the fabric actually lies
  // outside of (between it and the head's centre: a hood's rim across the brow) is tucked in.
  const top = body.box.max.z, sp = body.skin.geometry.attributes.position.array; let hx = 0, hy = 0, hn = 0;
  for (let i = 0; i < sp.length; i += 3) if (sp[i + 2] > top - .2) { hx += sp[i]; hy += sp[i + 1]; hn++; }
  const headX = hn ? hx / hn : 0, headY = hn ? hy / hn : 0, isFace = (x, y, z) => z > top - .26 && z < top - .06 && y < headY + .01 && Math.abs(x - headX) < .085; // on a short model 26 cm reaches the shoulders: they are no part of the face
  const headC = new T.Vector3(headX, headY, top - .12);
  const faceOut = [];
  const pokedThrough = (x, y, z) => { o.set(x, y, z); d.copy(o).sub(headC); return d.lengthSq() > 1e-8 && grid.crosses(headC.x, headC.y, headC.z, x, y, z); };
  // The legwear's waistband rim, as its height in 48 directions round the body (open cloth edges within 20 cm of the
  // garment's top: the leg hems are lower).
  let rimAt = null;
  if (legwearTop != null && Number.isFinite(legwearTop)) {
    const bins = 48, sum = new Float32Array(bins), n = new Float32Array(bins), bin = (x, y) => ((Math.floor((Math.atan2(y - headY, x - headX) + Math.PI) / (2 * Math.PI) * bins) % bins) + bins) % bins;
    for (let i = 0; i < open.length; i++) if (open[i] && cp[i * 3 + 2] > legwearTop - .2) { const k = bin(cp[i * 3], cp[i * 3 + 1]); sum[k] += cp[i * 3 + 2]; n[k]++; }
    if (n.some(Boolean)) {
      const rim = new Float32Array(bins);
      for (let k = 0; k < bins; k++) { let j = 0; while (!n[(k + j) % bins] && !n[(k - j + bins) % bins]) j++; const a = (k + j) % bins, b = (k - j + bins) % bins; rim[k] = n[a] ? sum[a] / n[a] : sum[b] / n[b]; }
      rimAt = (x, y) => { const f = (Math.atan2(y - headY, x - headX) + Math.PI) / (2 * Math.PI) * bins - .5, k = Math.floor(f), t = f - k; return rim[(k % bins + bins) % bins] * (1 - t) + rim[((k + 1) % bins + bins) % bins] * t; };
    }
  }
  for (const m of masks) {
  const nrm = m.nrm, was = m.was ||= new Float32Array(m.verts.length).fill(-1), sent = () => { let same = true; m.verts.forEach((v, k) => { if (was[k] !== m.hide[v]) { was[k] = m.hide[v]; same = false; } }); if (!same) m.mesh.geometry.attributes.labHide.needsUpdate = true; };
  for (const v of m.verts) m.hide[v] = 0;
  // The starter top under legwear: cut along a smooth line 2 cm under the waistband's rim (a value that changes
  // smoothly from point to point and is not cut short, so the cut runs straight across its big triangles, at that height).
  if (m.worn && !m.lower && rimAt) {
    for (const v of m.verts) { const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; m.hide[v] = .5 + (rimAt(x, y) - .02 - z) / .03; }
    sent(); continue;
  }
  // Under a top the fitting trousers stay whole (the top hangs over them); they are hidden where covered under legwear
  // and dresses (legwearTop: the height above which they go entirely, Infinity for a dress).
  if (m.lower && legwearTop == null) { sent(); continue; }
  for (const v of m.verts) {
    if (isFace(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) { if (!m.discard && box.containsPoint(o.set(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) && pokedThrough(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) faceOut.push(v * 3, m.pos); continue; }
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2]; o.set(x, y, z); if (!box.containsPoint(o)) continue;
    // Bare skin by a hem, a cuff or a neckline can be seen from outside, up the sleeve: sunk there, an arm shows a step.
    // It stays as built unless the cloth has slipped inside it.
    if (!m.discard && z < top - .3 && grid.near(x, y, z, .06, true)) { d.set(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]).normalize(); if (grid.crosses(x - d.x * .03, y - d.y * .03, z - d.z * .03, x + d.x * .002, y + d.y * .002, z + d.z * .002)) m.hide[v] = 1; continue; }
    // Skin close to the fabric and away from its openings is inside the garment (this catches small seam gaps).
    if (grid.near(x, y, z, .03) && !grid.near(x, y, z, .045, true)) { m.hide[v] = 1; continue; }
    // The fitting trousers under legwear, by a hem (not the waistband): a ray from just below a flared hem would find the hem and cut a hole
    // in the trousers that shows through below it. Elsewhere the ray still hides them where they push through the cloth.
    if (m.lower && legwearTop != null && z < legwearTop - .12 && grid.near(x, y, z, .045, true)) continue;
    // Fabric just outside this skin (covering it), or just inside it (the skin has pushed through): hide the skin.
    d.set(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]).normalize();
    if (grid.crosses(x - d.x * .05, y - d.y * .05, z - d.z * .05, x + d.x * .05, y + d.y * .05, z + d.z * .05)) m.hide[v] = 1;
  }
  // Legwear: the fitting trousers above the garment's waistband sit under the top; hide them so no band peeks out.
  if (m.lower && legwearTop != null) for (const v of m.verts) if (m.pos[v * 3 + 2] > legwearTop - .1) m.hide[v] = 1; // 10 cm lower: their triangles are large, and the garment covers all of that
  // Grow the sunk region by one ring of neighbours, so the edge of a covered patch never peeks out.
  const idx = m.mesh.geometry.index?.array; if (idx && !m.worn) { const { hide } = m, grown = m.grown ||= new Uint8Array(hide.length); for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (hide[a] || hide[b] || hide[c]) grown[a] = grown[b] = grown[c] = 1; } for (const v of m.verts) { if (grown[v] && !hide[v] && !isFace(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])) hide[v] = 1; grown[v] = 0; } }
  // Hair is drawn as many small strands: one partly covered would leave its uncovered end floating on the cloth, so a
  // strand with any covered point goes whole. Large pieces (a scalp cap joined to its strands) are left as they are,
  // and so is what is worn (trousers under a dress or shorts would go whole, and the legs with them).
  if (m.discard && !m.worn && idx) {
    if (!m.strands) {
      const n = m.hide.length, root = new Int32Array(n).map((_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
      for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]), b = find(idx[t + 1]), c = find(idx[t + 2]); if (a !== b) root[a] = b; const r = find(b); if (r !== c) root[c] = r; }
      const by = new Map(); for (const v of m.verts) { const r = find(v); (by.get(r) || by.set(r, []).get(r)).push(v); } m.strands = [...by.values()].filter(l => l.length < n * .04);
    }
    for (const l of m.strands) if (l.some(v => m.hide[v])) for (const v of l) m.hide[v] ||= 1;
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
  sent();
  }
  // Face points the cloth has slipped inside of (a hood's rim across the brow): the face stays as built and the cloth
  // near them is moved out from the head's centre to 4 mm outside the skin.
  if (faceOut.length && !moving) {
    // The triangle the ray from the head's centre crosses has its three corners moved out (twice: a move can bring a
    // neighbouring triangle in front of another point).
    const pos = cloth.geometry.attributes.position, pull = (i, r) => { const dx = cp[i * 3] - headC.x, dy = cp[i * 3 + 1] - headC.y, dz = cp[i * 3 + 2] - headC.z, cr = Math.hypot(dx, dy, dz); if (cr >= r || cr < 1e-6) return; const k = r / cr; cp[i * 3] = headC.x + dx * k; cp[i * 3 + 1] = headC.y + dy * k; cp[i * 3 + 2] = headC.z + dz * k; };
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < faceOut.length; k += 2) {
        const P = faceOut[k + 1], i3 = faceOut[k]; o.set(P[i3], P[i3 + 1], P[i3 + 2]); d.copy(o).sub(headC); const dist = d.length(), hit = []; grid.crosses(headC.x, headC.y, headC.z, o.x, o.y, o.z, (a, b, c) => hit.push(a, b, c));
        for (const i of hit) pull(i, dist + .004);
      }
      pos.needsUpdate = true; cloth.geometry.computeBoundingSphere();
    }
    cloth.geometry.computeVertexNormals();
  }
}
function unmask(body) { for (const m of body?.mask || []) { m.hide.fill(0); m.was = null; m.mesh.geometry.attributes.labHide.needsUpdate = true; } }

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

// The random model stays the same for this browser until New model is pressed, so coming back finds its body (and
// its collision field) already on the device instead of building a stranger from scratch.
const RANDOM_KEY = 'btr-lab-random-model';
let randomChar = (() => { try { const c = JSON.parse(localStorage.getItem(RANDOM_KEY) || 'null'); return c?.version === 2 && c.appearance ? c : null; } catch { return null; } })();
const keepRandom = c => { try { localStorage.setItem(RANDOM_KEY, JSON.stringify(c)); } catch {} return c; };
// A kept model is checked against today's character schema; one that no longer fits it is replaced.
// A first visit meets one of the ready-made people, and New random goes through the rest before anyone is generated.
async function randomModel(sys) {
  if (randomChar) { try { sys.R.validate(sys.schema, { ...randomChar.appearance }); } catch { randomChar = null; } }
  if (randomChar) return randomChar;
  const met = await nextPerson(document.documentElement.dataset.labPerson).catch(() => null);
  return randomChar ||= keepRandom(met || randomCharacter(sys.schema, sys.R));
}
export function newRandomModel() { randomChar = null; try { localStorage.removeItem(RANDOM_KEY); } catch {} }
/**
 * Builds the body a new fitting room would stand first (the visitor's saved character, else the random model, for a
 * top) into the shared cache, so the first drape starts at once. Call it in idle time; a room asking for the same body
 * meanwhile waits on this same job.
 */
export async function prebuildBody() {
  fieldDb();
  await loadFabric();
  const sys = await loadCharacterSystem({ poseOnly: true }), saved = savedCharacter();
  const c = saved || await randomModel(sys);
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
function clothMaterial(fabric, b, piece = null) {
  const knit = /jersey|knit|fleece|rib|terry/i.test(fabric?.name || fabric?.id || 'jersey'), tile = 32, rib = isRib(piece);
  const normalMap = (rib ? ribNormal(T) : knitNormal()).clone(); normalMap.needsUpdate = true; normalMap.repeat.set(Math.max(1, b.width / tile), Math.max(1, b.height / tile));
  // Cloth sheen takes the colour of its own fibres: a little lighter than the cloth, never grey.
  const col = new T.Color(fabric?.color || '#777'), l = col.getHSL({}).l, sheenColor = col.clone().lerp(new T.Color(1, 1, 1), .18).multiplyScalar(l < .2 ? 1.6 : .6);
  // Each cloth's face: brushed fleece is soft and nearly smooth (a strong knit there read as corduroy), silk and satin
  // shine, leather has a soft gloss, denim and canvas a firm matte weave.
  const name = String(fabric?.name || fabric?.id || ''), look = /fleece/i.test(name) ? { r: .95, n: .07, sh: 1, sr: .8 } : /silk|satin|charmeuse/i.test(name) ? { r: .32, n: .03, sh: .9, sr: .25 }
    : /leather/i.test(name) ? { r: .48, n: .05, sh: .3, sr: .5 } : /nylon|ripstop/i.test(name) ? { r: .45, n: .08, sh: .6, sr: .35 } : /denim|canvas/i.test(name) ? { r: .9, n: .16, sh: .5, sr: .7 }
    : /wool/i.test(name) ? { r: .9, n: .1, sh: .8, sr: .75 } : knit ? { r: .86, n: .22, sh: 1, sr: .6 } : { r: .7, n: .12, sh: 1, sr: .6 };
  const m = new T.MeshPhysicalMaterial({ color: col, roughness: look.r, metalness: 0, side: T.DoubleSide, normalMap, normalScale: rib ? new T.Vector2(.6, .6) : new T.Vector2(look.n, look.n),
    sheen: look.sh, sheenRoughness: look.sr, sheenColor });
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
function drapeKey(project, body, fine) {
  let geo = JSON.stringify([project.kind, project.pieces.map(p => [p.id, p.role, p.points, p.curves, p.edgeNames, p.position, p.rotation, p.grainAngle, p.stockPlacement]), project.seams.map(s => [s.a, s.b, s.type, s.enabled]), { ...project.fabric, color: 0, name: 0 }, project.avatar, project.avatarProfile, body.key, fine]);
  // Piece ids are made up afresh for each new pattern: named by their order instead, so the same cut matches on another visit.
  project.pieces.forEach((p, i) => { if (p.id) geo = geo.replaceAll(JSON.stringify(p.id), '"#' + i + '"'); });
  let h = 2166136261; for (let i = 0; i < geo.length; i++) { h ^= geo.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + ':' + geo.length;
}
function remember(key, positions) { if (!positions) return; drapeCache.delete(key); drapeCache.set(key, positions.slice()); while (drapeCache.size > 12) drapeCache.delete(drapeCache.keys().next().value); keep('drape', drapeStoreKey(key), positions.slice(), DRAPE_KEEP); }
/**
 * The cloth's own thread (lab-cloth-worker.mjs), one for each room, kept for as long as the room: the garment stays in it,
 * hanging, so a change moves the cloth that is there. Without module workers the page runs the same code itself.
 */
function clothThread(hear) {
  let worker = null, here = null; const has = [];
  const inPage = async () => { const { createLiveCloth } = await import('./lab-cloth-live.mjs?v=2'); return createLiveCloth(m => setTimeout(() => hear(m)), fn => setTimeout(fn)); };
  const start = () => {
    if (worker || here) return;
    try { worker = new Worker(new URL('./lab-cloth-worker.mjs?v=2', import.meta.url), { type: 'module' }); worker.onmessage = e => hear(e.data); worker.onerror = e => { e.preventDefault?.(); console.warn('Lab cloth worker:', e.message); worker?.terminate(); worker = null; here = inPage(); has.length = 0; hear({ type: 'failed', run: 0, error: 'worker' }); }; }
    catch { worker = null; here = inPage(); }
  };
  const send = (m, move = []) => { start(); if (worker) worker.postMessage(m, move); else here.then(f => f(m)); };
  return {
    send,
    /** The thread keeps the last four bodies by name (KEEP in lab-cloth-live.mjs); this side keeps the same list. */
    field(key, f) { const at = has.indexOf(key); if (at >= 0) has.splice(at, 1); else send({ type: 'field', key, field: { min: [...f.min], max: [...f.max], dimensions: [...f.dimensions], values: f.values } }); has.push(key); if (has.length > 4) has.shift(); return key; },
    forget() { has.length = 0; }
  };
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
  // The cloth's two shaders (plain, and with its printed pieces) are compiled while nothing is on show, so neither the
  // first drape nor its prints arriving waits on a compile. The warm materials are kept (never disposed): disposing
  // them would let three drop the compiled programs.
  const ready = obj => renderer.compileAsync(obj, camera, scene).catch(() => {});
  (window.requestIdleCallback || setTimeout)(() => {
    const g = new T.PlaneGeometry(.001, .001), plain = clothMaterial(null, { width: 32, height: 32 }), printed = clothMaterial(null, { width: 32, height: 32 });
    printed.map = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); printed.map.colorSpace = T.SRGBColorSpace; printed.map.needsUpdate = true;
    const warm = new T.Group(); warm.add(new T.Mesh(g, plain), new T.Mesh(g, printed)); warm.position.z = -100;
    ready(warm);
  });
  // The cutting worker loads three.js and Form's engine (about two seconds on a first visit): started now, off the
  // page's thread, so it is ready by the time the model is built.
  warmTopology();
  // A thin bar along the bottom of the stage shows how far the drape has got.
  const bar = document.createElement('div'); bar.className = 'fit-progress'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Draping'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.hidden = true;
  bar.append(document.createElement('i')); el.append(bar);
  // 'busy': the model is being built or the pattern cut (no fraction to show yet), a band moving along the bar.
  // The still of the same person that stood here while everything loaded (lab-product-entry.js) goes once the 3D is dressed.
  const dropStill = (body = null, kind = 'tshirt') => { const still = el.querySelector('.fit-still:not(.is-gone)'); if (!still || (body?.person?.id === still.dataset.person && kind === 'tshirt' && !st.cloth?.visible)) return; still.classList.add('is-gone'); setTimeout(() => still.remove(), 600); };
  const progress = v => { bar.classList.toggle('is-busy', v === 'busy'); if (v == null) { bar.hidden = true; return; } bar.hidden = false; if (v === 'busy') { bar.removeAttribute('aria-valuenow'); return; } const pc = Math.round(Math.max(0, Math.min(1, v)) * 100); bar.firstChild.style.width = pc + '%'; bar.setAttribute('aria-valuenow', String(pc)); };
  const st = { yaw: .45, pitch: .06, zoom: 1, frame: 0, solving: false, cloth: null, hung: null, run: 0, focus: null, focusSize: 0, bodyBox: null };
  // The camera: where it is going (`aim`) and where it is (`cam`), eased each frame, so a turn, a zoom or a fly to a
  // piece glides. `pan` is how far the point looked at is moved from the body's (or the garment's) middle, in the body's
  // own frame, so it turns with the body; zoom divides the distance (1 frames the whole model).
  const aim = { yaw: st.yaw, pitch: st.pitch, zoom: 1, pan: new T.Vector3() }, cam = { yaw: st.yaw, pitch: st.pitch, zoom: 1, pan: new T.Vector3() };
  const ZOOM = [.6, 9], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bodyJob = 0, drag = null, last = 0;
  const fingers = new Map();
  /** The point under the screen point (body or cloth), in the body's frame; null over empty space. */
  function hitAt(x, y) {
    const r = el.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const targets = [st.cloth?.visible && st.cloth, room.view === 'model' && room.body?.visual].filter(Boolean);
    const hit = targets.length ? ray.intersectObjects(targets, true)[0] : null;
    return hit ? turn.worldToLocal(hit.point.clone()) : null;
  }
  /** Zoom by `k` about screen point (x, y): the spot under it stays put, as on a map. Zooming back out recentres. */
  function zoomAbout(k, x, y) {
    const z0 = aim.zoom, z1 = clamp(z0 * k, ...ZOOM); if (z1 === z0) return;
    const p = x == null ? null : hitAt(x, y);
    if (z1 <= 1) aim.pan.set(0, 0, 0);
    else if (z1 < z0) aim.pan.multiplyScalar((z1 - 1) / (z0 - 1));
    else if (p) aim.pan.add(p.sub(baseFocus().add(aim.pan)).multiplyScalar(1 - z0 / z1));
    aim.zoom = z1; render();
  }
  /** Moves the view by a screen distance (dx, dy in pixels), in the camera's plane. */
  function panBy(dx, dy) {
    const per = 2 * distance(cam.zoom) * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, el.clientHeight);
    const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const move = right.multiplyScalar(-dx * per).add(up.multiplyScalar(dy * per)).applyAxisAngle(new T.Vector3(0, 0, 1), -cam.yaw);
    aim.pan.add(move); cam.pan.add(move);
    // Never so far that the model leaves the view.
    const lim = (st.bodyBox ? st.bodyBox.max.z - st.bodyBox.min.z : 1.7) * .6; if (aim.pan.length() > lim) { aim.pan.setLength(lim); cam.pan.copy(aim.pan); }
    if (aim.zoom < 1.05) { aim.zoom = cam.zoom = 1.05; }
    render();
  }
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    if (e.button === 1) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.setPointerCapture(e.pointerId);
    if (fingers.size === 2) { const [a, b] = [...fingers.values()]; drag = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, moved: true }; return; }
    drag = { kind: e.button === 2 || e.shiftKey ? 'pan' : 'turn', x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, yaw: aim.yaw, pitch: aim.pitch };
  });
  el.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!drag) return;
    if (drag.kind === 'pinch') {
      if (fingers.size < 2) return; const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoomAbout(d / Math.max(20, drag.d), mx, my); cam.zoom = aim.zoom; cam.pan.copy(aim.pan); panBy(mx - drag.mx, my - drag.my);
      Object.assign(drag, { d, mx, my }); return;
    }
    if (drag.kind === 'pan') { panBy(e.clientX - drag.lx, e.clientY - drag.ly); drag.lx = e.clientX; drag.ly = e.clientY; return; }
    // Turning follows the finger at once (no easing), so it never feels loose.
    aim.yaw = cam.yaw = drag.yaw + (e.clientX - drag.x) * .01; aim.pitch = cam.pitch = clamp(drag.pitch + (e.clientY - drag.y) * .005, -.5, .9); render();
  });
  // A click (no drag) on the garment picks its pattern piece.
  el.addEventListener('pointerup', e => {
    fingers.delete(e.pointerId); const d = drag;
    if (d?.kind === 'pinch') { drag = null; return; }
    drag = null;
    if (onPick && d?.kind === 'turn' && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) { const hit = pickPoint(e.clientX, e.clientY); if (hit) onPick(hit.id, hit.at); }
  });
  el.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); drag = null; });
  // Double-click (or double tap) flies in to the spot; on empty space, or when already close, back to the whole model.
  let tapAt = 0;
  const flyAt = (x, y) => {
    const p = hitAt(x, y);
    if (!p || aim.zoom >= 3.2) return reset();
    const z = clamp(Math.max(aim.zoom * 1.9, 2.6), ...ZOOM); aim.pan.copy(p.sub(baseFocus())); aim.zoom = z; render();
  };
  el.addEventListener('dblclick', e => { e.preventDefault(); flyAt(e.clientX, e.clientY); });
  el.addEventListener('touchend', e => { if (e.touches.length || e.changedTouches.length !== 1) return; const now = performance.now(), t = e.changedTouches[0]; if (now - tapAt < 300) { flyAt(t.clientX, t.clientY); tapAt = 0; } else tapAt = now; }, { passive: true });
  function reset({ yaw = null } = {}) { aim.pan.set(0, 0, 0); aim.zoom = 1; aim.pitch = .06; if (yaw != null) aim.yaw = nearestTurn(yaw); render(); }
  /** The same facing as `yaw`, reached the short way round from where the camera is. */
  const nearestTurn = yaw => cam.yaw + ((((yaw - cam.yaw) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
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
  // The piece under the pointer on the pattern glows faintly on the cloth, so pattern and garment read as one.
  let lit = null;
  function applyHighlight() {
    const c = st.cloth; if (!c || !st.groupPieces || savedMaterials) return;
    const mats = Array.isArray(c.material) ? c.material : [c.material];
    mats.forEach((m, k) => { if (!m?.emissive) return; const on = lit && st.groupPieces[k] === lit; m.emissive.setHex(on ? 0x55621a : 0x000000); m.emissiveIntensity = on ? .4 : 1; });
    render();
  }
  // Fit map: how much each part of the settled cloth is stretched (red) or eased/compressed (blue) against its pattern.
  let fitMap = false;
  // Strain is measured from the solver's own positions (the drawn cloth is lifted off the body, which would read as
  // stretch) against the flat pattern itself, along the warp and the weft: how much the cut cloth has to stretch or
  // gather to sit this way (strainOf in lab-cloth.mjs). 0.5 is half of what the fabric gives in that direction (a jersey
  // 18% lengthwise and 42% across, a denim 1-2%); cloth gathered in reads as the negative strain itself.
  const strainField = () => st.cloth && st.hung && st.simPositions ? strainOf(st.hung.cloth, st.simPositions, st.hung.fabric) : null;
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
    const n = v.length, had = c.geometry.attributes.color, col = had?.array || new Float32Array(n * 3), cold = new T.Color(0x3b6fd6), mid = new T.Color(0xf2efe6), hot = new T.Color(0xd2232a), tmp = new T.Color();
    let tight = 0;
    for (let i = 0; i < n; i++) {
      const k = v[i] > 0 ? Math.min(1, v[i] / (TIGHT * 1.4)) : Math.max(-1, v[i] / .04); if (v[i] > TIGHT) tight++;
      tmp.copy(mid).lerp(k > 0 ? hot : cold, Math.abs(k)); col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    if (had) had.needsUpdate = true; else c.geometry.setAttribute('color', new T.BufferAttribute(col, 3));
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
    applyHighlight(); render(); return null;
  }
  // Scroll or a trackpad pinch zooms towards the pointer; a mouse wheel's notches and a trackpad's small steps both.
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const step = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, k = Math.exp(-clamp(step, -120, 120) * (e.ctrlKey ? .01 : .0022));
    zoomAbout(k, e.clientX, e.clientY);
  }, { passive: false });
  el.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); aim.yaw += d * Math.PI / 8; render(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAbout(1.25); }
    else if (e.key === '-') { e.preventDefault(); zoomAbout(.8); }
    else if (e.key === '0') { e.preventDefault(); reset(); }
  });
  new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render(); }).observe(el);

  /** The middle of what is framed, in the body's frame: the whole body on a model, the cloth when it is shown alone. */
  function baseFocus() {
    const box = st.bodyBox, hgt = box ? box.max.z - box.min.z : 1.7;
    if (room.view === 'solo' && st.focus) return st.focus.clone();
    return box ? new T.Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, box.min.z + hgt * (.52 - frameLift)) : new T.Vector3(0, 0, 0);
  }
  function distance(zoom) {
    const box = st.bodyBox, hgt = box ? box.max.z - box.min.z : 1.7;
    return (room.view === 'solo' && st.focus ? st.focusSize * 2.2 : hgt * (2.15 + frameLift)) / zoom;
  }
  function render() {
    if (st.frame) return;
    st.frame = requestAnimationFrame(now => {
      st.frame = 0;
      // Ease towards the aim (about a fifth of a second); reduced motion jumps straight there.
      const dt = Math.min(.1, last ? (now - last) / 1000 : .016); last = now;
      const k = reduce ? 1 : 1 - Math.exp(-dt * 11);
      cam.yaw += (aim.yaw - cam.yaw) * k; cam.pitch += (aim.pitch - cam.pitch) * k; cam.zoom *= (aim.zoom / cam.zoom) ** k; cam.pan.lerp(aim.pan, k);
      const settling = Math.abs(aim.yaw - cam.yaw) > 1e-3 || Math.abs(aim.pitch - cam.pitch) > 1e-3 || Math.abs(aim.zoom / cam.zoom - 1) > 1e-3 || aim.pan.distanceTo(cam.pan) > 1e-4;
      if (!settling) { cam.yaw = aim.yaw; cam.pitch = aim.pitch; cam.zoom = aim.zoom; cam.pan.copy(aim.pan); }
      st.yaw = cam.yaw; st.pitch = cam.pitch; st.zoom = cam.zoom; turn.rotation.z = cam.yaw; turn.updateMatrixWorld();
      // Design and Make share built bodies; a body stands in whichever room is drawing.
      if (room.body && room.body.visual.parent !== turn) { turn.add(room.body.visual); room.body.visual.visible = room.view === 'model'; }
      const focus = turn.localToWorld(baseFocus().add(cam.pan)), dist = distance(cam.zoom);
      camera.position.set(focus.x, focus.y - dist * Math.cos(cam.pitch), focus.z + dist * Math.sin(cam.pitch)); camera.lookAt(focus);
      // Close in, the near plane comes in too, or a sleeve seen from 20 cm is cut open.
      const near = clamp(dist * .05, .01, .05); if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
      renderer.render(scene, camera);
      if (settling) render(); else last = 0;
    });
  }
  /** Flies to frame piece `id` on the garment, turned to face it (a sleeve from the side, the back from behind). */
  function look(id) {
    const c = st.cloth, r = st.ranges?.find(x => x.pieceId === id); if (!c?.visible || !r) return false;
    const P = c.geometry.attributes.position, box = new T.Box3(), v = new T.Vector3();
    for (let i = r.offset; i < r.offset + r.count; i++) box.expandByPoint(v.fromBufferAttribute(P, i));
    if (box.isEmpty()) return false;
    box.applyMatrix4(c.matrix); // the cloth's own place under the turntable
    const mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()).length(), axis = baseFocus();
    const off = new T.Vector2(mid.x - axis.x, mid.y - axis.y), hgt = st.bodyBox ? st.bodyBox.max.z - st.bodyBox.min.z : 1.7;
    // Face it: the camera looks along +y, so the piece's way out from the body's middle is turned to -y.
    if (off.length() > hgt * .02) aim.yaw = nearestTurn(-Math.PI / 2 - Math.atan2(off.y, off.x));
    aim.zoom = clamp(distance(1) / (size * 2.1), 1, 4.5); aim.pan.copy(mid.sub(axis)); if (aim.zoom <= 1.05) aim.pan.set(0, 0, 0);
    render(); return true;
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
        const c = room.model === 'yours' && room.character ? room.character : await randomModel(sys);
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
  /** Sews `project` and drapes it on the current body. Resolves when the cloth is on its way. */
  // `stale()` true means a newer drape is on its way: this one stops at its next wait instead of cutting and sewing a
  // pattern about to be replaced (Make's first drape waits for the body, and the pattern is then cut to it).
  async function drape(project, { stale = () => false } = {}) {
    const whole = project; // with the pieces that are cut but not draped: patch pockets are laid on afterwards
    project = clothOnly(project);
    room.project = project;
    const run = ++st.run;
    // The garment on the model stays there until the next one is ready to show. When the next one is an edit of it (same
    // block, same body), it goes on hanging and moving, and the new cut takes its place where it hangs.
    const dispose = c => { if (!c) return; turn.remove(c); c.geometry.dispose(); for (const m of c.userData.cloth) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } };
    const edit = () => !!st.hung && (st.hung.held || st.hung.prime) && st.hung.kind === project.kind && st.hung.block === project.block && st.hung.body === room.body && !!st.cloth && !window.labCold;
    if (!edit()) { progress('busy'); st.hung && (st.hung.held = false); if (st.cloth) for (const m of st.cloth.userData.cloth) { m.transparent = true; m.opacity = .55; m.depthWrite = false; m.needsUpdate = true; } }
    let body = room.body || await prepareBody();
    // Legwear is fitted on the character wearing the creator's starter top; tops on the bare torso they drape over.
    const { top: wantsTop, wide: wantsWide } = bodyVariant(project.kind);
    if (body.kind === 'real' && (!!body.top !== wantsTop || !!body.wide !== wantsWide)) body = await prepareBody({ top: wantsTop, wide: wantsWide });
    if (run !== st.run || stale()) return;
    const dropCloth = () => { if (st.cloth) { dispose(st.cloth); st.cloth = null; st.hung = null; savedMaterials = null; } };
    if (st.cloth && st.hung?.body !== body) dropCloth();
    if (body.pairs && !st.cloth) unmask(body);
    dropStill(body, project.kind);
    if (body.visual.parent !== turn) { await ready(body.visual); if (run !== st.run || stale()) return; turn.add(body.visual); }
    st.bodyBox = body.frameBox || body.box; body.visual.visible = room.view === 'model';
    const legs = LOWER_GARMENTS.has(project.kind);
    // The fitting-room trousers stay on under legwear too: the skin beneath them has been removed by the generator.
    if (body.kind === 'real') showLowerBody(body.model, true);
    let field = body.kind === 'real' && legs ? body.legsCollider : body.collider;
    // Nothing to drape: a drape of the last pattern still on its way is dropped too, or it would be hung on arrival.
    if (!project.pieces.length || !project.seams.length) { dropCloth(); if (st.next) { st.next = null; thread.send({ type: 'stop' }); } if (body.pairs) unmask(body); st.solving = false; st.asked = null; progress(null); onStatus(project.pieces.length ? 'Sew the pieces together to drape them: draw more pieces or press Auto-sew.' : 'Draw a piece to begin.'); render(); return; }
    // Tops and dresses first settle on Form's fitting body, built from these measurements. On a long-legged character
    // (inseam near half the height) that body's legs part high enough for a skirt to drop between them, and it stays
    // trapped there when the body turns into the character: the fitting body gets an ordinary inseam instead. Legwear
    // too: high-parted legs caught trousers, shorts and skirts at the hips (side fins, a torn skirt). Only the settle
    // body changes; the pattern is still cut to the real inseam.
    if (body.kind === 'real' && project.avatar?.inseam && project.avatar?.height) {
      const { height, inseam } = project.avatar;
      if (inseam > height * INSEAM_LONG) project = { ...project, avatar: { ...project.avatar, inseam: Math.round(height * INSEAM_CAP) } };
    }
    const warm = edit(); if (warm && !st.hung.held) st.hung.prime(); if (!warm) onStatus('Cutting and sewing the pattern…');
    await new Promise(r => setTimeout(r, 0));
    if (run !== st.run || stale()) return;
    try {
      // Bodies get a finer cloth (20 mm instead of 30 mm), so it follows the curve of the shoulders and an armhole is
      // sewn at enough points that the sleeve cap can't bow away from the body between them. Phones cut a little coarser,
      // unless this very garment is waiting ready-made at the fine cut.
      const cutAt = performance.now(), settled = body.person ? readyDrape(project, body.person).catch(() => null) : null; // fetched while the pattern is cut
      const fine = !(body.kind === 'real' || body.pairs) ? 3 : phone && !(settled && await settled) ? 4 : 5, onto = project.draft && body.kind === 'real';
      // A drafted block is dressed straight on the character, so it needs no turn from Form's body into theirs.
      if (onto) { field ||= await body.field().catch(() => null); if (run !== st.run || stale()) return; }
      const topo = await clothTopology(project, fine, onto ? characterMarks(body, field) : null);
      try { performance.measure('lab cut', { start: cutAt, end: performance.now() }); } catch {}
      if (run !== st.run || stale()) return;
      const geo = new T.BufferGeometry(), count = topo.inverseMass.length;
      geo.setAttribute('position', new T.BufferAttribute(topo.positions.slice(), 3));
      const uv = new Float32Array(count * 2), owner = new Int32Array(count).fill(-1), mats = [], printed = [];
      for (const [k, range] of topo.pieceParticleRanges.entries()) {
        const p = project.pieces.find(x => x.id === range.pieceId), b = F.patternGraphicBounds(p);
        for (let i = range.offset; i < range.offset + range.count; i++) { uv.set(F.garmentUV(p, topo.materialCoordinates[i * 2], topo.materialCoordinates[i * 2 + 1], b), i * 2); owner[i] = k; }
        // Pockets sit a layer out and bank bands are knit differently: a slightly deeper shade makes them read on the cloth.
        const shade = p.place?.type === 'patch' ? 0xd9d9d9 : p.bank?.item && p.bank.item !== 'pocket' ? 0xececec : 0xffffff;
        const mat = clothMaterial(project.fabric, b, p); mats.push(mat);
        printed.push(F.garmentPieceTexture(project, p).then(tex => { if (!tex || run !== st.run) return tex?.dispose(); tex.anisotropy = 4; mat.map = tex; mat.color.set(shade); mat.needsUpdate = true; render(); }).catch(() => {}));
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      // One draw group per pattern piece, so each piece carries its own printed texture.
      const byPiece = mats.map(() => []), tris = topo.triangles;
      for (let t = 0; t < tris.length; t += 3) byPiece[Math.max(0, owner[tris[t]])].push(tris[t], tris[t + 1], tris[t + 2]);
      const index = []; byPiece.forEach((list, k) => { geo.addGroup(index.length, list.length, k); index.push(...list); });
      geo.setIndex(index); geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, mats); mesh.userData.cloth = mats; mesh.frustumCulled = false; mesh.visible = false;
      addPatches(T, mesh, { project: whole, ranges: topo.pieceParticleRanges, material: topo.materialCoordinates, triangles: topo.triangles, fabric: b => clothMaterial(project.fabric, b) });
      // Buttons and zips are only drawn: a fault there never stops the drape.
      try { addClosures(T, mesh, { project: whole, ranges: topo.pieceParticleRanges, material: topo.materialCoordinates, triangles: topo.triangles }); } catch (e) { console.warn('closures', e); }
      const gone = () => { if (run === st.run && !stale()) return false; geo.dispose(); for (const m of mats) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } return true; };
      // An edit swaps cloth for cloth, so the new one waits until its prints are on it.
      await Promise.all([ready(mesh), warm && Promise.race([Promise.all(printed), new Promise(r => setTimeout(r, 1200))])]); if (gone()) return;
      if (project.hoodDown !== false && !topo.dressed) hoodDown(topo.positions, topo, project, owner);
      const cloth = clothOf(topo, project), lift = body.kind === 'real' ? .005 : .004, key = drapeKey(project, body, fine);
      const hung = { run, body, kind: project.kind, fabric: project.fabric, cloth, mesh, geo, mats, owner, key, edit: warm, block: project.block, draft: project.draft?.sign, held: false, shaped: false, top: null,
        ranges: topo.pieceParticleRanges.map(r => ({ ...r })) };
      hung.legwearTop = () => wantsTop ? new T.Box3().setFromObject(mesh).max.z - .02 : project.kind === 'dress' ? Infinity : null;
      // The same cut on the same body drapes the same way: a settled drape is kept, so undo, redo, artwork and colour
      // changes (which do not move the cloth) show at once instead of solving again.
      let hit = drapeCache.get(key) || await storedDrape(key) || await settled; if (gone()) return;
      if (hit && hit.length !== count * 3) hit = null;
      const send = async (start, hanging = false) => {
        const names = { body: 'body:' + body.key + (legs ? ':legs' : ''), fit: null }; let fit = null;
        if (start !== 'hung' && body.kind === 'real' && !topo.onto) { names.fit = 'fit:' + JSON.stringify([project.avatarProfile, project.avatar]); fit = await fitBodyField(project.avatarProfile, project.avatar); }
        field ||= await body.field(); if (hanging ? st.hung !== hung : st.run !== run) return false;
        thread.field(names.body, field); if (fit) thread.field(names.fit, fit);
        thread.send({ type: 'cut', run, cloth: start === 'hung' ? { ...cloth, positions: hit.slice() } : cloth, fabric: project.fabric, lift, start: start === 'dress' && topo.onto ? 'worn' : start, otherwise: topo.onto ? 'worn' : 'dress', redrawn: start === 'carry' && !!project.draft && !!st.hung?.draft && st.hung.draft !== project.draft.sign, ...names,
          collar: !wantsTop ? { neckZ: Number.isFinite(body.shoulderZ) ? body.shoulderZ + .035 : null } : null });
        return true;
      };
      const show = () => { if (st.cloth === mesh) return; if (st.cloth) dispose(st.cloth); dropStill(); savedMaterials = null; st.cloth = mesh; st.hung = hung; st.groupPieces = hung.ranges.map(r => r.pieceId); st.ranges = hung.ranges; st.material = cloth.material; mesh.visible = true; turn.add(mesh); if (body.pairs && !warm) unmask(body); applyHighlight(); };
      hung.show = show;
      if (hit) {
        drapeCache.delete(key); drapeCache.set(key, hit); show(); st.simPositions = hit.slice();
        const drawn = makeLook(cloth, structure(cloth), lift)(hit, geo.attributes.position.array, geo.attributes.normal.array); wear(hung, drawn.outward);
        settledNow(hung);
        // The thread takes the garment over as it hangs, so the first change moves it at once.
        let primed = null; hung.prime = () => primed ||= send('hung', true).catch(() => { hung.prime = null; });
        if (field) hung.prime(); else if (body.field) setTimeout(hung.prime, 1500);
        return;
      }
      st.solving = true; st.next = hung; if (!warm) { progress(0); if (body.kind === 'real') onStatus('Fitting the garment to your model…'); else onStatus('Draping the cloth…'); }
      if (warm && !st.hung?.held) await st.hung?.prime?.();
      if (!await send(warm ? 'carry' : 'dress')) return;
      // A drag that went on while this was being cut: its newest outline follows.
      if (st.asked) for (const p of st.asked.pieces) if (JSON.stringify([p.points, p.curves]) !== JSON.stringify((q => [q?.points, q?.curves])(project.pieces.find(q => q.id === p.id)))) thread.send({ type: 'shape', run, piece: p.id, points: p.points, curves: p.curves });
    } catch (err) { if (run !== st.run) return; st.solving = false; dropCloth(); if (body.pairs) unmask(body); dropStill(); progress(null); onStatus('This pattern cannot be sewn yet: ' + (err.message || 'check the pieces and seams.'), true); render(); }
  }
  /** What a frame from the thread (or a kept drape) changes on the drawn garment. */
  function wear(h, outward) { h.geo.attributes.position.needsUpdate = h.geo.attributes.normal.needsUpdate = true; h.geo.boundingBox = h.geo.boundingSphere = null; outward.forEach((o, k) => { h.mats[k].userData.outward.value = o; }); }
  const mask = (h, moving = null) => { if (h.body.kind !== 'real' && !h.body.pairs) return; const at = performance.now(); try { maskUnderCloth(h.body, h.mesh, h.open ||= openEdges(h.cloth), h.legwearTop(), moving); } catch (err) { console.warn('Lab skin mask:', err); } st.maskAt = performance.now(); st.maskMs = st.maskAt - at; };
  /** The cloth has come to rest. */
  function settledNow(h) { st.solving = false; progress(null); mask(h); if (fitMap) applyFitMap(); frameGarment();
    // After an edit the line may still say what was edited: it is left to be read first.
    clearTimeout(st.saying); const say = () => { if (st.hung === h && !st.solving) onStatus('Draped. Drag to turn it.'); }; if (h.edit) st.saying = setTimeout(say, 1500); else say(); render(); dropStill(); onDraped(); }
  const thread = clothThread(m => {
    if (m.type === 'ready') { const h = st.hung; if (h?.run !== m.run) return; h.held = true; if (st.asked) { const a = st.asked; st.asked = null; for (const id of a.moved) live(a, id); } return; }
    if (m.type === 'recut') { if (!st.asked || st.solving && st.next?.run !== m.run) return; if (!st.recutting) { st.recutting = true; drape(st.asked).finally(() => { st.recutting = false; }); } return; }
    if (m.type === 'failed') { thread.forget(); if (m.run && m.run !== st.run) return; if (st.hung) st.hung.held = false; if (st.solving) { st.solving = false; progress(null); if (!m.run && st.next && !st.retried) { st.retried = true; drape(room.project); return; } onStatus('This garment could not be draped: ' + m.error, true); } return; }
    const h = st.next?.run === m.run ? st.next : st.hung?.run === m.run ? st.hung : null;
    if (m.type === 'stage') { if (h === st.next && h) progress(m.share); return; }
    const back = () => thread.send({ type: 'back', buffers: [m.sim, m.pos, m.nrm] }, [m.sim.buffer, m.pos.buffer, m.nrm.buffer]);
    if (!h) return back();
    // Dressing for the first time is watched from the moment the fitting body turns into the wearer (with reduced motion,
    // only once it has come to rest). An edit is watched all along.
    if (reduced && m.stage === 'morph') { progress(m.share); return back(); }
    if (h === st.next) { h.show(); h.held = true; if (m.stage === 'morph') onStatus('Settling onto your model…'); st.next = null; if (fitMap) applyFitMap(); frameGarment(); }
    if (st.hung !== h) return back();
    const at = performance.now();
    h.geo.attributes.position.array.set(m.pos); h.geo.attributes.normal.array.set(m.nrm); wear(h, m.outward);
    if (st.simPositions?.length === m.sim.length) st.simPositions.set(m.sim); else st.simPositions = m.sim.slice();
    if (m.material) { h.cloth.material.set(m.material); h.shaped = true; }
    st.frames = (st.frames || 0) + 1; st.stepMs = m.ms; if (st.frames % 20 === 0) frameGarment();
    if (st.solving && h.run === st.run) progress(m.share < 1 ? m.share : null);
    if (fitMap && !m.done) strainColors();
    st.wearMs = performance.now() - at;
    if (m.done) { if (!h.shaped && h.run === st.run && h.fabric === room.project?.fabric) remember(h.key, st.simPositions); if (h.run === st.run) settledNow(h); else mask(h); }
    // Skin the cloth has just left or covered, a part of the body at a time while it moves.
    else if (m.stage === 'live' && st.frames % 3 === 0 && performance.now() - st.maskAt > st.maskMs * 6) mask(h, h.moving ||= {});
    render(); requestAnimationFrame(back);
  });
  /** `project` as it is this moment in a drag, `id` the piece being reshaped: the hanging cloth follows. */
  function live(project, id) {
    const p = project.pieces.find(q => q.id === id), h = st.hung; if (!p || p.role === 'facing') return false;
    st.asked = { ...project, moved: new Set(st.asked?.moved).add(id) };
    if (h && !h.held) h.prime?.();
    if (!h?.held || h.kind !== project.kind || h.body !== room.body) return false;
    thread.send({ type: 'shape', run: h.run, piece: id, points: p.points, curves: p.curves }); return true;
  }
  function frameGarment() {
    if (!st.cloth) return;
    // In the body's frame (the cloth stands on the turntable), so the view turns about the garment's own middle.
    st.cloth.geometry.computeBoundingBox(); const box = st.cloth.geometry.boundingBox.clone().applyMatrix4(st.cloth.matrix); if (box.isEmpty()) return;
    st.focus = box.getCenter(new T.Vector3()); st.focusSize = Math.max(.35, box.getSize(new T.Vector3()).length());
  }
  return Object.assign(room, {
    /** For fit checks (site/lab-fitcheck.mjs): the live renderer, scene, camera and cloth. */
    debug: () => ({ renderer, scene, camera, turn, cloth: st.cloth, body: room.body, solving: st.solving, st, mask: () => st.hung && mask(st.hung) }),
    prepareBody, drape: (project, options) => { st.asked = null; return drape(project, options); }, render, live,
    /** The hanging garment is made of `fabric` from now on: it moves at once (drape follows with the new cut). */
    refabric(fabric) { const h = st.hung; if (h?.held) { h.fabric = fabric; thread.send({ type: 'fabric', run: h.run, fabric }); } },
    /** Fit map on or off; returns { tightShare } (share of the cloth using over half the fabric's stretch) when on. */
    setFitMap(on) { fitMap = !!on; return applyFitMap(); },
    highlight(id) { if ((id || null) === lit) return; lit = id || null; applyHighlight(); },
    refreshFitMap() { return fitMap ? applyFitMap() : null; },
    /** Per piece: { pieceId, tight, snug, eased, where } (shares of its cloth), from the settled drape; null before one. */
    fitReport,
    pick,
    setView(v) { room.view = v; if (room.body) room.body.visual.visible = v === 'model'; aim.pan.set(0, 0, 0); cam.pan.set(0, 0, 0); render(); },
    /** Flies to a pattern piece on the garment (false before a drape shows it). */
    look,
    /** Back to the whole model, facing the way it faces now (or `side`). */
    resetView(side) { reset({ yaw: side === 'back' ? Math.PI : side === 'front' ? 0 : null }); },
    cameraState: () => ({ yaw: aim.yaw, pitch: aim.pitch, zoom: aim.zoom, pan: aim.pan.toArray() }),
    setModel(kind) { room.model = kind; },
    setCharacter(c) { room.character = c; room.model = 'yours'; },
    turnTo(side) { reset({ yaw: side === 'back' ? Math.PI : 0 }); },
    /** A 720×900 JPEG of the stage, for commission previews. */
    snapshot() {
      const c = document.createElement('canvas'); c.width = 720; c.height = 900; const ctx = c.getContext('2d');
      ctx.fillStyle = '#1b160f'; ctx.fillRect(0, 0, 720, 900);
      const src = renderer.domElement, k = Math.min(720 / src.width, 900 / src.height);
      ctx.drawImage(src, (720 - src.width * k) / 2, (900 - src.height * k) / 2, src.width * k, src.height * k);
      return c.toDataURL('image/jpeg', .82);
    },
    stop() { st.run++; st.solving = false; st.next = null; thread.send({ type: 'stop' }); progress(null); }
  });
}
