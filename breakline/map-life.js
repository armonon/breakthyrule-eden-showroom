// BREAKLINE part: what makes the Nu Apple map feel lived in (map-nuapple.js is the shape and the surfaces).
// Real models from the repository, baked into a few merged meshes: wooden crates and barrels where the layout has them,
// a statue on each plinth, shrubs in the planters, and outside the bays a street with Poly Haven lamps, parked and
// passing pickups, oaks and an elevated tram, all seen from the launch decks and above the long walls. Wall lanterns with
// moths, steam from the chimneys, bunting that blows in the wind, and a crowd of onlookers on the roofs that cheers at
// kills and flinches at blasts, with the city's ambience under it and the crowd's roar over it. Nothing here is solid:
// the layout's boxes decide what can be walked on or shot. No lights are added; the crowd and the lamps carry heat for
// the thermal scope through ctx.heatDraws (thermal.js).
import { BOUNDS, BAY_X } from './arena.js?v=bdacec849af7';

const P = '/assets/cowninja/props/', LP = '/assets/look-pilot/';
const MODELS = { lamp: P + 'street_lamp_01.glb', crate: P + 'wooden_crate_01.glb', barrel: P + 'barrel_01.glb', shrub: P + 'shrub_03.glb', car: P + 'pickup.glb', statue: LP + 'gothic_statue.glb', trees: '/assets/breakline/trees.glb',
  hydrant: P + 'fire_hydrant.glb', cbox: P + 'cardboard_box_01.glb', bollard: '/assets/world-props/ancient-bronze-bollard-v001.glb', signpost: '/assets/world-props/old-wood-signpost-v001.glb', column: '/assets/props/broken-column-v002.glb' };
const SOUNDS = ['amb-night-city', 'amb-crowd', 'crowd-cheer', 'crowd-gasp', 'crowd-roar', 'car-pass', 'vice-car-horn', 'church-bell', 'dog-bark'];
const got = { models: {}, audio: {} };
let loading = null;

// Fetches what the map needs once per page: the models now, the sound files' bytes (decoded when the player first acts).
export function loadLife() {
  if (loading) return loading;
  const glb = ([key, url]) => new window.ShowroomGLTFLoader().loadAsync(url).then(g => { got.models[key] = g.scene; }).catch(e => console.warn('[breakline] model', key, e));
  // Which takes exist comes from the sound list, so nothing is asked for that is not there.
  const list = fetch('/assets/audio/sfx/manifest.json').then(r => r.json()).then(j => j.groups || {}).catch(() => ({}));
  const sound = groups => key => Promise.all((groups[key] || []).slice(0, 2).map(f => fetch('/assets/audio/sfx/' + f).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null))).then(l => { got.audio[key] = l.filter(Boolean); });
  return loading = Promise.all([...Object.entries(MODELS).map(glb), list.then(g => Promise.all(SOUNDS.map(sound(g))))]).then(() => got);
}

export function buildLife(scene, L, root) {
  const THREE = window.THREE, merge = window.ShowroomBufferGeometryUtils.mergeGeometries, ctx = window.breaklineCtx, hooks = ctx.hooks;
  const owned = [], offs = [], dynamic = [];
  const keep = o => (owned.push(o), o);
  let seed = 311; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wind = { value: 0 };

  // ---------------------------------------------------------------- models baked into merged meshes
  const bins = new Map(), outBins = new Map();   // material -> geometries (outBins: the world outside the walls, drawn only while it can be seen)
  let into = bins;
  const outside = new THREE.Group(); outside.name = 'nuapple outside'; root.add(outside);
  const fl = (g, name, n) => { const a = g.attributes[name]; if (!a) return; const out = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) { out[i * n] = a.getX(i); if (n > 1) out[i * n + 1] = a.getY(i); if (n > 2) out[i * n + 2] = a.getZ(i); } g.setAttribute(name, new THREE.BufferAttribute(out, n)); };
  function bake(key) {
    const m = got.models[key]; if (!m) return null;
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m), parts = [];
    m.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      fl(g, 'position', 3); fl(g, 'normal', 3); fl(g, 'uv', 2); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.applyMatrix4(o.matrixWorld);
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      parts.push({ g: g.index ? g.toNonIndexed() : g, mat });
    });
    return { parts, box, size: box.getSize(new THREE.Vector3()), mid: box.getCenter(new THREE.Vector3()) };
  }
  const baked = {};
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
  // Stands a model on the ground at (x, y, z), turned about y, its height scaled to h (or to fit a box exactly).
  function put(b, x, y, z, yaw, h, fit) {
    if (!b) return;
    const s = fit ? v3b.set(fit[0] / b.size.x, fit[1] / b.size.y, fit[2] / b.size.z) : v3b.setScalar(h / b.size.y);
    M.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), s).multiply(new THREE.Matrix4().makeTranslation(-b.mid.x, -b.box.min.y, -b.mid.z));
    for (const { g, mat } of b.parts) { const c = g.clone().applyMatrix4(M); if (!into.has(mat)) into.set(mat, []); into.get(mat).push(c); }
  }

  // ---------------------------------------------------------------- the layout's own boxes, dressed with real models
  // dress(b) is told about every box; it returns true for the ones a model will stand in for once the models have
  // arrived (the map draws a plain placeholder for them, which ready() hides).
  const planters = [], plinths = [], crates = [], barrels = [], bxs = [];
  function dress(b) {
    bxs.push(b);
    if (b.tag === 'crate') { crates.push(b); return true; }
    if (b.tag === 'barrel') { barrels.push(b); return true; }
    if (b.tag === 'planter') planters.push(b);
    if (b.tag === 'plinth') plinths.push(b);
    return false;
  }
  function finishDressing() {
    for (const b of planters) { const alongZ = b.maxZ - b.minZ > b.maxX - b.minX, len = alongZ ? b.maxZ - b.minZ : b.maxX - b.minX, n = Math.max(1, Math.round(len / 3));
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = alongZ ? (b.minX + b.maxX) / 2 : b.minX + t * len, z = alongZ ? b.minZ + t * len : (b.minZ + b.maxZ) / 2; put(baked.shrub, x, b.maxY, z, rand() * 6.28, .85 + rand() * .35); } }
    // Street dressing, each standing on a box the layout already has or within .25 m of a wall (a body keeps .3 m off it).
    const wall = [[-12.5, 16.75, Math.PI], [12.5, -16.75, 0], [6.7, 16.75, Math.PI], [-6.7, -16.75, 0]];
    for (const [x, z, yaw] of wall) put(baked.hydrant, x, 0, z, yaw, .78);
    const rails = bxs.filter(b => b.tag === 'rail');
    for (const b of rails) { const cz = (b.minZ + b.maxZ) / 2; put(baked.bollard, b.minX + .14, b.maxY, cz, 0, .55); put(baked.bollard, b.maxX - .14, b.maxY, cz, 0, .55); }
    planters.forEach((b, i) => { const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, alongZ = b.maxZ - b.minZ > b.maxX - b.minX, end = (i % 2 ? .38 : -.38) * (alongZ ? b.maxZ - b.minZ : b.maxX - b.minX);
      if (i % 2 === 0) put(baked.column, alongZ ? cx : cx + end, b.maxY, alongZ ? cz + end : cz, i * 1.3, .85); else put(baked.signpost, alongZ ? cx : cx + end, b.maxY, alongZ ? cz + end : cz, i * 2.1, 1.7); });
    for (const b of crates) if (b.tag === 'crate' && b.maxY - b.minY < 1.3 && b.maxX - b.minX < 1.6) put(baked.cbox, (b.minX + b.maxX) / 2, b.maxY, (b.minZ + b.maxZ) / 2, (b.minX * 7) % 3, .45);
    for (const b of plinths) put(baked.statue, (b.minX + b.maxX) / 2, b.maxY, (b.minZ + b.maxZ) / 2, Math.atan2((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2) + Math.PI, 2.3);
  }

  const unfreeze = () => { for (const o of dynamic) o.matrixAutoUpdate = true; };
  function mergeBins() {
    for (const [set, parent] of [[bins, root], [outBins, outside]]) {
      for (const [mat, geos] of set) {
        let list = geos; if (list.some(g => g.index) && list.some(g => !g.index)) list = list.map(g => g.index ? g.toNonIndexed() : g);
        const m = new THREE.Mesh(merge(list), mat); m.name = 'nuapple model ' + (mat.name || ''); parent.add(m); m.updateMatrix(); m.matrixAutoUpdate = false; list.forEach(g => g.dispose());
      }
      set.clear();
    }
  }
  // ---------------------------------------------------------------- models: street outside the bays, trees, crates, statues
  function useModels() {
    for (const k of Object.keys(MODELS)) if (k !== 'car' && k !== 'trees') baked[k] = bake(k);
    for (const b of crates) { const w = b.maxX - b.minX, d = b.maxZ - b.minZ; put(baked.crate, (b.minX + b.maxX) / 2, b.minY, (b.minZ + b.maxZ) / 2, 0, 0, [w, b.maxY - b.minY, d]); }
    for (const b of barrels) { const r = Math.min(b.maxX - b.minX, b.maxZ - b.minZ); put(baked.barrel, (b.minX + b.maxX) / 2, b.minY, (b.minZ + b.maxZ) / 2, 0, 0, [r, b.maxY - b.minY, r]); }
    if (baked.crate && (crates.length || barrels.length)) { const ph = root.getObjectByName('nuapple crate'); if (ph) ph.visible = false; }
  into = outBins;
  const lampBake = baked.lamp;
  for (const s of [-1, 1]) {
    for (const z of [-12, 0, 12]) { put(lampBake, s * 39.5, 0, z, s > 0 ? Math.PI / 2 : -Math.PI / 2, 5.2); }
  }
  // Oaks, four kinds, outside the bays and in the corners behind the long walls (they show above the roofs).
  if (got.models.trees) {
    const forest = got.models.trees; forest.updateMatrixWorld(true);
    const kinds = []; forest.children.forEach(c => { const bx = new THREE.Box3().setFromObject(c); if (isFinite(bx.min.x) && bx.getSize(v3b).y > 1) kinds.push({ node: c, box: bx.clone() }); });
    const spots = [[-46, -12], [46, -10]];
    spots.forEach(([x, z], i) => {
      const k = kinds[i % kinds.length]; if (!k) return;
      const size = k.box.getSize(new THREE.Vector3()), mid = k.box.getCenter(new THREE.Vector3()), height = 10 + rand() * 5, sc = height / size.y;
      k.node.traverse(o => {
        if (!o.isMesh) return;
        const g = o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
        fl(g, 'position', 3); fl(g, 'normal', 3); fl(g, 'uv', 2); const gi = g.index ? g.toNonIndexed() : g;
        M.compose(v3.set(x, 0, z), q.setFromEuler(e.set(0, rand() * 6.28, 0)), v3b.setScalar(sc)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -k.box.min.y, -mid.z)).multiply(o.matrixWorld);
        gi.applyMatrix4(M); const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!into.has(mat)) into.set(mat, []); into.get(mat).push(gi);
      });
    });
  }

    into = bins; finishDressing(); mergeBins(); makeCars();
  }
  let used = false;

  // ---------------------------------------------------------------- the crowd
  const crowdSpots = [];
  const roofY = 7.05;
  for (const s of [-1, 1]) for (let x = -20.5; x <= 20.5; x += 1.3) if (rand() < .72) crowdSpots.push([x + (rand() - .5) * .4, roofY, s * (BOUNDS.maxZ + .5) + (rand() - .5) * .3, s < 0 ? 0 : Math.PI]);
  for (const s of [-1, 1]) for (const z of [-16, -13.5, -11, -8.5, -6, 6, 8.5, 11, 13.5, 16]) for (const dx of [.6, 2.1]) if (rand() < .7) crowdSpots.push([s * (BAY_X + dx + 1.1), roofY, z + (rand() - .5) * .5, s < 0 ? Math.PI / 2 : -Math.PI / 2]);
  const parts = [], part = (g, id, rgb) => { const n = g.attributes.position.count; g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(n).fill(id), 1)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => rgb).flat(), 3)); parts.push(g.index ? g.toNonIndexed() : g); };
  const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  part(bx(.15, .82, .16, -.1, .41, 0), 5, [.08, .08, .1]); part(bx(.15, .82, .16, .1, .41, 0), 5, [.08, .08, .1]);
  part(bx(.44, .62, .26, 0, 1.13, 0), 0, [1, 1, 1]);
  part(bx(.1, .6, .11, -.285, 1.07, 0), 1, [1, 1, 1]); part(bx(.1, .6, .11, .285, 1.07, 0), 2, [1, 1, 1]);
  part(new THREE.SphereGeometry(.125, 7, 5).translate(0, 1.58, 0), 4, [.86, .66, .52]);
  part(new THREE.CylinderGeometry(.19, .2, .06, 8).translate(0, 1.7, 0), 3, [1, 1, 1]); part(new THREE.CylinderGeometry(.11, .12, .13, 8).translate(0, 1.76, 0), 3, [1, 1, 1]);
  const personGeo = merge(parts); parts.forEach(g => g.dispose());
  const COATS = [[.55, .16, .14], [.16, .28, .4], [.3, .3, .32], [.5, .38, .2], [.18, .35, .24], [.6, .55, .45], [.35, .16, .3], [.12, .12, .14]];
  const cheer = { v: 0, hold: 0 }, flinch = { v: 0 }, crowdU = { uTime: { value: 0 }, uCheer: { value: 0 }, uFlinch: { value: 0 } };
  const crowdMat = new THREE.MeshLambertMaterial({ fog: true });
  crowdMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, crowdU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float aPart; attribute vec3 aBase; attribute vec3 aCoat; attribute vec2 aSeed; uniform float uTime, uCheer, uFlinch; varying vec3 vTint;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = aBase * (aPart < 3.5 ? aCoat : aPart < 4.5 ? vec3(1.) : vec3(1.));
      if (aPart > 2.5 && aPart < 3.5) { vTint = aCoat * .55; if (aSeed.y < .5) transformed.y -= 3.; }
      float ph = aSeed.x * 6.2831, hop = uCheer * abs(sin(uTime * 7.5 + ph)) * .2, sw = sin(uTime * 1.5 + ph) * .01;
      if (aPart > .5 && aPart < 2.5) { float side = aPart < 1.5 ? -1. : 1.; vec3 sh0 = vec3(side * .26, 1.36, 0.); vec3 r = transformed - sh0; float a = side * uCheer * (2.5 + sin(uTime * 9. + ph) * .4) + (1. - uCheer) * side * sw * 3.; float c = cos(a), s = sin(a); transformed = sh0 + vec3(r.x * c - r.y * s, r.x * s + r.y * c, r.z); }
      transformed.y = transformed.y * (1. - .2 * uFlinch) + hop; transformed.z -= uFlinch * .22 * transformed.y; transformed.x += sw;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;');
  };
  const crowd = keep(new THREE.InstancedMesh(personGeo, crowdMat, crowdSpots.length)); crowd.name = 'nuapple crowd'; crowd.frustumCulled = false;
  { const coat = new Float32Array(crowdSpots.length * 3), seedA = new Float32Array(crowdSpots.length * 2);
    crowdSpots.forEach(([x, y, z, yaw], i) => { M.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, yaw + (rand() - .5) * .5, 0)), v3b.setScalar(.92 + rand() * .2)); crowd.setMatrixAt(i, M);
      const c = COATS[(rand() * COATS.length) | 0]; coat.set(c, i * 3); seedA[i * 2] = rand(); seedA[i * 2 + 1] = rand() < .45 ? 1 : 0; });
    personGeo.setAttribute('aCoat', new THREE.InstancedBufferAttribute(coat, 3)); personGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seedA, 2)); }
  root.add(crowd);
  // A brass rail along the roofs they lean on.
  { const rails = []; for (const s of [-1, 1]) { const z = s * (BOUNDS.maxZ + .5); const g = new THREE.BoxGeometry(41.6, .05, .05); g.translate(0, roofY + .95, z + s * .4); rails.push(g);
      for (let x = -20.5; x <= 20.5; x += 2.6) rails.push(new THREE.BoxGeometry(.05, .95, .05).translate(x, roofY + .47, z + s * .4)); }
    const r = new THREE.Mesh(merge(rails), new THREE.MeshStandardMaterial({ color: 0xc89a4e, roughness: .4, metalness: .6 })); r.name = 'nuapple rail'; root.add(r); }

  // ---------------------------------------------------------------- lanterns on the shop fronts, and the moths round them
  const lanternSpots = []; for (const s of [-1, 1]) for (let i = 0; i < 10; i += 1) if (i % 2 === 0) lanternSpots.push([-BAY_X + (i + .5) * (BAY_X * 2 / 10), 3.7, s * (BOUNDS.maxZ - .5), -s]);
  const lanternParts = [], bulbParts = [];
  for (const [x, y, z, out] of lanternSpots) {
    lanternParts.push(new THREE.BoxGeometry(.05, .05, .4).translate(x, y + .28, z + out * .2), new THREE.CylinderGeometry(.13, .1, .08, 6).translate(x, y + .3, z + out * .4), new THREE.CylinderGeometry(.04, .13, .08, 6).translate(x, y - .17, z + out * .4));
    bulbParts.push(new THREE.SphereGeometry(.09, 6, 4).translate(x, y + .06, z + out * .4));
  }
  const iron = new THREE.Mesh(merge(lanternParts.map(g => g.index ? g.toNonIndexed() : g)), new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: .6, metalness: .5 })); iron.name = 'nuapple lantern iron'; root.add(iron);
  const bulbs = new THREE.Mesh(merge(bulbParts), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })); bulbs.name = 'nuapple lantern bulbs'; root.add(bulbs);
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return keep(new THREE.CanvasTexture(c)); })();
  // Warm glow behind each lantern, flat on the wall.
  { const glows = lanternSpots.map(([x, y, z, out]) => { const g = new THREE.PlaneGeometry(2.6, 2.6); g.rotateY(out > 0 ? 0 : Math.PI); g.translate(x, y + .1, z + out * .02); return g; });
    const m = new THREE.Mesh(merge(glows), new THREE.MeshBasicMaterial({ map: soft, color: 0xffb060, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.name = 'nuapple lantern glow'; root.add(m); }
  // Moths and steam share one tiny shader: points that orbit or rise from a centre.
  function sprites(name, centres, per, { size, color, opacity, orbit, rise, blending }) {
    const n = centres.length * per, pos = new Float32Array(n * 3), seedA = new Float32Array(n * 4);
    centres.forEach(([x, y, z], i) => { for (let k = 0; k < per; k++) { const j = i * per + k; pos.set([x, y, z], j * 3); seedA.set([rand() * 6.28, .5 + rand(), .3 + rand() * .7, rand()], j * 4); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seedA, 4));
    const mat = new THREE.ShaderMaterial({ uniforms: { uTime: crowdU.uTime, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uMap: { value: soft } }, transparent: true, depthWrite: false, blending, fog: false,
      vertexShader: `attribute vec4 aSeed; uniform float uTime; varying float vA;
        void main() { vec3 p = position; float t = uTime * aSeed.y + aSeed.x * 4.;
          ${orbit ? `float r = ${orbit.toFixed(2)} * (.5 + aSeed.z); p += vec3(cos(t * 2.1) * r, sin(t * 1.3) * r * .7, sin(t * 2.1 + aSeed.w * 6.) * r); vA = .5 + .5 * sin(t * 9.);` : `float life = fract(t * .12 + aSeed.w); p += vec3(sin(aSeed.x * 3. + life * 3.) * .5 * life + life * 1.2, life * ${rise.toFixed(1)}, cos(aSeed.x * 5. + life * 2.) * .4 * life); vA = sin(life * 3.1416) * .8;`}
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = ${size.toFixed(1)} * (${orbit ? '1.' : '.6 + life * 1.8'}) * 320. / max(1., -mv.z); }`,
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; uniform sampler2D uMap; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a * uOpacity * vA; if (a < .01) discard; gl_FragColor = vec4(uColor, a); }' });
    const p = new THREE.Points(g, mat); p.name = 'nuapple ' + name; p.frustumCulled = false; root.add(p); return p;
  }
  sprites('moths', lanternSpots.map(([x, y, z, out]) => [x, y + .15, z + out * .45]), 3, { size: .05, color: 0xfff0c8, opacity: .9, orbit: .32, blending: THREE.AdditiveBlending });
  const vents = []; for (const s of [-1, 1]) { for (const cz of [-3.4, 3.1]) vents.push([s * (BOUNDS.maxX + 1.6), 4.3, cz]); vents.push([s * 9, roofY + 1.2, s * (BOUNDS.maxZ + .5)], [s * -13, roofY + 1.2, s * (BOUNDS.maxZ + .5)]); }
  sprites('steam', vents, 9, { size: 1.1, color: 0xb9b2ac, opacity: .22, rise: 5, blending: THREE.NormalBlending });

  // ---------------------------------------------------------------- the elevated tram, and the road behind each bay
  const windowTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#22201e'; g.fillRect(0, 0, 256, 32); for (let i = 0; i < 12; i++) { g.fillStyle = i % 5 === 3 ? '#e9c27a' : '#ffd98f'; g.fillRect(6 + i * 21, 6, 15, 18); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return keep(t); })();
  const trams = [];
  for (const [z, dir, y] of [[-27, 1, 9.6], [27, -1, 10.4]]) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(15, 2.5, 2.6), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshBasicMaterial({ map: i === 4 || i === 5 ? windowTex : null, color: i === 4 || i === 5 ? 0xffffff : 0x4a1f1c, toneMapped: false })));
    keep(body.geometry); body.name = 'nuapple tram'; body.frustumCulled = false; root.add(body); dynamic.push(body);
    const girder = new THREE.Mesh(merge([new THREE.BoxGeometry(150, .6, 3.4).translate(0, y - 1.7, z), ...[-60, -40, -20, 0, 20, 40, 60].map(x => new THREE.BoxGeometry(.9, y - 1.7, .9).translate(x, (y - 1.7) / 2, z))]), new THREE.MeshStandardMaterial({ color: 0x1b1b21, roughness: .8, metalness: .3 })); girder.name = 'nuapple viaduct'; root.add(girder);
    trams.push({ body, z, y, dir, x: -60 + rand() * 120 });
  }
  const roads = []; for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(7, 90); g.rotateX(-Math.PI / 2); g.translate(s * 36, .01, 0); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 27) / 54, (p.getZ(i) + 17) / 34); roads.push(g); }
  const road = new THREE.Mesh(merge(roads), new THREE.MeshStandardMaterial({ color: 0x4a4540, roughness: .9, map: null })); road.name = 'nuapple road'; road.receiveShadow = true; outside.add(road);
  // Cars: the pickup's parts, one instanced mesh each, tinted on the body. Four parked, four driving.
  const cars = [], carMeshes = []; let taxiGeo = null;
  function makeCars() { const car = got.models.car; if (car) {
    car.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(car), mid = box.getCenter(new THREE.Vector3());
    const PAINT = [0x1c1e21, 0xd9b030, 0x6a2227, 0xcfc6b0, 0x1f3328, 0xd9b030, 0x262c3d, 0x6a2227];
    // Parts that share a material become one geometry, so a car is a handful of draws, not fourteen.
    const byMat = new Map();
    car.traverse(o => {
      if (!o.isMesh) return; const g = o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      fl(g, 'position', 3); fl(g, 'normal', 3); fl(g, 'uv', 2); g.applyMatrix4(o.matrixWorld); g.translate(-mid.x, -box.min.y, -mid.z);
      const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!byMat.has(mat)) byMat.set(mat, []); byMat.get(mat).push(g.index ? g.toNonIndexed() : g);
    });
    for (const [mat, list] of byMat) {
      const g = merge(list), im = keep(new THREE.InstancedMesh(g, mat, PAINT.length)); im.name = 'nuapple car ' + (mat.name || ''); im.frustumCulled = false;
      const body = /body|paint|car/i.test(mat.name) && !/glass|wheel|tire|light|chrome/i.test(mat.name);
      PAINT.forEach((c, i) => im.setColorAt(i, body ? new THREE.Color(c) : new THREE.Color(1, 1, 1))); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); outside.add(im); dynamic.push(im); carMeshes.push(im);
    }
    // The parked yellow one is a taxi: a lit roof sign on the highest part of its cab, drawn once (it never moves).
    { let top = -1e9; for (const list of byMat.values()) for (const g of list) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) top = Math.max(top, a.getY(i)); }
      let sx = 0, sz = 0, cnt = 0; for (const list of byMat.values()) for (const g of list) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > top - .08) { sx += a.getX(i); sz += a.getZ(i); cnt++; } }
      if (cnt) { sx /= cnt; sz /= cnt;
        const c = document.createElement('canvas'); c.width = 128; c.height = 48; const g2 = c.getContext('2d'); g2.fillStyle = '#ffe9a0'; g2.fillRect(0, 0, 128, 48); g2.fillStyle = '#1a1208'; g2.font = '900 34px Arial Black, Arial, sans-serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('TAXI', 64, 26);
        const tt = keep(new THREE.CanvasTexture(c)); tt.colorSpace = THREE.SRGBColorSpace;
        const sg = new THREE.BoxGeometry(.7, .22, .24); sg.translate(sx, top + .11, sz); sg.applyMatrix4(new THREE.Matrix4().compose(v3.set(-33, 0, 7), q.setFromEuler(e.set(0, Math.PI, 0)), v3b.setScalar(1)));
        const sm = keep(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tt, toneMapped: false }))); sm.name = 'nuapple taxi sign'; sm.matrixAutoUpdate = false; sm.updateMatrix(); outside.add(sm); keep(sg); keep(sm.material); taxiGeo = sg; } }
    const parked = [[33, -11, 0], [-33, 7, Math.PI]], run = [[36.5, 0, 1], [-36.5, 20, -1]];
    parked.forEach(([x, z, yaw]) => cars.push({ x, z, yaw, v: 0 })); run.forEach(([x, z, d]) => cars.push({ x, z, yaw: d > 0 ? 0 : Math.PI, v: d * (6 + rand() * 3) }));
  } setCars(); }
  const setCars = () => { cars.forEach((c, i) => { M.compose(v3.set(c.x, 0, c.z), q.setFromEuler(e.set(0, c.yaw, 0)), v3b.setScalar(1)); for (const im of carMeshes) im.setMatrixAt(i, M); }); for (const im of carMeshes) im.instanceMatrix.needsUpdate = true; };

  // ---------------------------------------------------------------- heat for the thermal scope: people warm, lamps hot, stone cold
  let heat = null;
  function setupHeat() {
    const kit = ctx.heatKit; if (heat || !kit) return;
    const mk = (g, h, inst) => { const m = new THREE.ShaderMaterial({ uniforms: { ...kit.shared, uHeat: { value: h } }, side: THREE.DoubleSide,
      vertexShader: `varying float vZ;
        void main() {
          #ifdef USE_INSTANCING
          vec4 p = instanceMatrix * vec4(position, 1.);
          #else
          vec4 p = vec4(position, 1.);
          #endif
          vec4 mv = modelViewMatrix * p; vZ = -mv.z; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `${kit.OCCLUDE} uniform float uHeat; void main() { if (behindWorld()) discard; gl_FragColor = vec4(uHeat, min(1., vZ / 48.), 0., 1.); }` }); return m; };
    const scn = new THREE.Scene();
    const people = new THREE.InstancedMesh(personGeo, mk(personGeo, .72), crowdSpots.length); people.instanceMatrix = crowd.instanceMatrix; people.frustumCulled = false; scn.add(people);
    const lamps = new THREE.Mesh(bulbs.geometry, mk(bulbs.geometry, 1)); lamps.frustumCulled = false; scn.add(lamps);
    for (const s of [-1, 1]) for (const z of [-12, 0, 12]) { const g = new THREE.SphereGeometry(.28, 6, 4).translate(s * 39.2, 4.9, z); const m = new THREE.Mesh(g, mk(g, .95)); m.frustumCulled = false; scn.add(m); }
    const v = [...vents].map(([x, y, z]) => new THREE.SphereGeometry(.7, 6, 4).translate(x, y + 1.2, z)); const steam = new THREE.Mesh(merge(v), mk(null, .5)); steam.frustumCulled = false; scn.add(steam);
    scn.matrixAutoUpdate = false;
    heat = { scn, people };
    (ctx.heatDraws ??= []).push(heat.draw = (renderer, camera) => { if (!root.visible) return; renderer.render(scn, camera); });
  }

  // ---------------------------------------------------------------- sound: the city's bed, the crowd's roar over it
  const snd = { c: null, master: null, bed: null, crowd: null, buf: {}, next: 0, on: false };
  function startSound() {
    if (snd.c || !window.AudioContext) return;
    try { snd.shared = !!ctx.audioContext; snd.c = ctx.audioContext || new AudioContext();   // one sound context for the page: a second one cost 50 ms as the match began
      snd.master = snd.c.createGain(); snd.master.gain.value = (ctx.settings?.volume ?? .8) * .6; snd.master.connect(snd.c.destination); } catch { snd.c = null; return; }
    snd.c.resume?.();
    for (const [key, list] of Object.entries(got.audio)) { snd.buf[key] = []; for (const ab of list) snd.c.decodeAudioData(ab.slice(0)).then(b => { snd.buf[key].push(b); if (snd.buf[key].length === 1) loop(key); }).catch(() => { }); }
  }
  function loop(key) {
    if (key !== 'amb-night-city' && key !== 'amb-crowd' || !snd.c) return;
    const g = snd.c.createGain(), src = snd.c.createBufferSource(); g.gain.value = 0; src.buffer = snd.buf[key][0]; src.loop = true; src.connect(g).connect(snd.master); src.start(); snd[key === 'amb-crowd' ? 'crowd' : 'bed'] = g;
  }
  function shot(key, gain = .5) { const l = snd.buf[key]; if (!snd.c || !l?.length || snd.c.state !== 'running') return; const s = snd.c.createBufferSource(), g = snd.c.createGain(); s.buffer = l[(Math.random() * l.length) | 0]; g.gain.value = gain; s.playbackRate.value = .95 + Math.random() * .1; s.connect(g).connect(snd.master); s.start(); }

  // ---------------------------------------------------------------- reactions
  let excite = 0;
  const react = {
    died: (o, by) => { cheer.v = Math.max(cheer.v, .9); cheer.hold = 1.8; excite = Math.min(1, excite + .35); shot('crowd-cheer', .45); },
    explode: (x, y, z, info) => { flinch.v = 1; excite = Math.min(1, excite + .3); shot('crowd-gasp', .5); },
    roundEnd: () => { cheer.v = 1; cheer.hold = 3.5; excite = 1; shot('crowd-roar', .6); },
    go: () => { cheer.v = .7; cheer.hold = 1.6; excite = Math.min(1, excite + .5); shot('crowd-roar', .45); },
    matchEnd: () => { cheer.v = 1; cheer.hold = 5; excite = 1; shot('crowd-roar', .7); },
    match: () => { if (!ctx.rehearsing) startSound(); },
    prewarm: () => { setupHeat(); try { if (heat) ctx.renderer.compile(heat.scn, ctx.camera); } catch { } },
  };
  for (const [name, fn] of Object.entries(react)) offs.push(hooks.on(name, fn));

  // ---------------------------------------------------------------- the crowd as real people
  // The stand-in figures above are replaced by the baked people of Nu Apple (nu-apple-life.js, the same Rocketbox people
  // in coats and hats, each walk/idle/cheer baked once into a vertex animation texture, one instanced draw per person).
  // They idle and look about, cheer with an arm up at kills and rounds, and crouch at blasts: the same cheer and flinch
  // numbers drive them. The simple figures stay (invisible) as the thermal scope's silhouettes, which share their matrices.
  const live = { kinds: [], want: '', t: 0 };
  function coarsen(mesh, cell = .024) {
    const g = mesh.geometry, P = g.attributes.position, n = P.count, uv = g.attributes.uv, seen = new Map(), map = new Int32Array(n), keep = [];
    for (let i = 0; i < n; i++) {
      const key = Math.floor(P.getX(i) / cell) + ',' + Math.floor(P.getY(i) / cell) + ',' + Math.floor(P.getZ(i) / cell) + ',' + (uv ? Math.round(uv.getX(i) * 12) + ',' + Math.round(uv.getY(i) * 6) : '');
      let j = seen.get(key); if (j === undefined) { j = keep.length; seen.set(key, j); keep.push(i); } map[i] = j;
    }
    const old = g.index.array, idx = []; for (let t = 0; t < old.length; t += 3) { const a = map[old[t]], b = map[old[t + 1]], c = map[old[t + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
    const out = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) {
      if (a.isInstancedBufferAttribute) { out.setAttribute(name, a); continue; }
      const size = a.itemSize, arr = new a.array.constructor(keep.length * size);
      keep.forEach((s, d) => { for (let c = 0; c < size; c++) arr[d * size + c] = a.array[s * size + c]; });
      out.setAttribute(name, new THREE.BufferAttribute(arr, size, a.normalized));
    }
    out.setIndex(idx.length > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    if (g.boundingSphere) out.boundingSphere = g.boundingSphere.clone(); mesh.geometry = out; g.dispose();
  }
  async function bakeCrowd() {
    if (window.btrSoftwareGL?.() || /[?&]crowd=simple(&|$)/.test(location.search)) return;
    if (!window.createNuAppleLife) await new Promise((res, rej) => { const el = document.createElement('script'); el.src = '/nu-apple-life.js'; el.onload = res; el.onerror = rej; document.head.append(el); });
    const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    const hold = new THREE.Group(), nl = window.createNuAppleLife({ T: THREE, scene: hold, camera: ctx.camera, district: { root: { visible: true } }, layout: {}, bakeOnly: true, mobile: phone });
    const ids = phone ? ['boulevard', 'riviera'] : ['boulevard', 'riviera', 'harbor', 'garden'], per = Math.ceil(crowdSpots.length / ids.length) + 1, made = [];
    for (const id of ids) { if (gone) return; made.push(...await nl.bake(id, per, { clips: ['idle', 'look', 'wave', 'cower'], outfits: 1, slot: phone ? 256 : 512 })); }
    if (gone) { for (const k of made) { k.mesh.geometry.dispose(); k.mesh.material.map?.dispose(); k.u.uVat.value.dispose(); } return; }
    hold.removeFromParent(); const Mx = new THREE.Matrix4();
    // Far away and small: the same people with their vertices merged to a fifth of the triangles (each kept vertex still reads
    // its own row of the animation texture, so the bake is shared).
    for (const k of made) coarsen(k.mesh);
    for (const k of made) { k.people = []; k.mesh.removeFromParent(); k.mesh.count = 0; root.add(k.mesh); k.mesh.renderOrder = 0; keep(k.mesh.geometry); keep(k.mesh.material); keep(k.u.uVat.value); if (k.mesh.material.map) keep(k.mesh.material.map); }
    crowdSpots.forEach(([x, y, z, yaw], i) => {
      const k = made[i % made.length], n = k.people.length, sc = .96 + rand() * .1;
      Mx.compose(v3.set(x, y, z), q.setFromEuler(e.set(0, yaw + (rand() - .5) * .5, 0)), v3b.setScalar(sc)); k.mesh.setMatrixAt(n, Mx);
      k.people.push({ phase: rand() * 40, rate: .85 + rand() * .3, look: rand() < .5 }); k.mesh.count = n + 1;
      // Night on a roof over a lit street: cool sky on top of them, and the street's lamps and bulbs coming up warm from
      // in front and below (the shader's one key light), stronger for those at the rail than for those behind.
      const sky = .78 + rand() * .3, glowUp = .5 + rand() * .45, fx = Math.sin(yaw), fz = Math.cos(yaw), il = 1 / Math.hypot(fx, .42, fz);
      k.aLight.array.set([.36 * sky, .39 * sky, .5 * sky], n * 3); k.aKey?.array.set([.62 * glowUp, .43 * glowUp, .22 * glowUp], n * 3); k.aKeyDir?.array.set([fx * il, -.42 * il, fz * il], n * 3);
    });
    for (const k of made) { k.mesh.instanceMatrix.needsUpdate = true; k.aLight.needsUpdate = true; if (k.aKey) k.aKey.needsUpdate = true; if (k.aKeyDir) k.aKeyDir.needsUpdate = true; }
    live.kinds = made; live.want = ''; crowd.visible = false;
  }
  function setCrowd(want) {
    live.want = want;
    for (const k of live.kinds) {
      const c = k.clips[want] || k.clips.idle, A = k.aAnim.array;
      k.people.forEach((p, n) => { const name = want === 'idle' && p.look ? 'look' : want, cc = k.clips[name] || c, r = cc.len / cc.period * p.rate * (want === 'wave' ? 1.15 : 1); A[n * 4] = cc.start; A[n * 4 + 1] = cc.len; A[n * 4 + 2] = r; A[n * 4 + 3] = p.phase; });
      k.aAnim.needsUpdate = true;
    }
  }
  function stepCrowd(dt) {
    if (!live.kinds.length) return; live.t = (live.t + dt) % 1000;
    for (const k of live.kinds) k.u.uTime.value = live.t;
    const want = flinch.v > .25 ? 'cower' : cheer.v > .15 ? 'wave' : 'idle';
    if (want !== live.want) setCrowd(want);
  }
  let gone = false;
  ctx.crowdReady = bakeCrowd().catch(err => console.warn('[breakline] the roof crowd stays simple:', err));

  // ---------------------------------------------------------------- every frame
  let time = 0, farAt = 12;
  offs.push(hooks.on('frame', dt => {
    if (!root.visible) return; dt = Math.min(dt || .016, .1); time += dt; wind.value = time; crowdU.uTime.value = time;
    if (cheer.hold > 0) cheer.hold -= dt; else cheer.v = Math.max(0, cheer.v - dt * .5);
    flinch.v = Math.max(0, flinch.v - dt * 1.8); excite = Math.max(0, excite - dt * .12);
    crowdU.uCheer.value = cheer.v; crowdU.uFlinch.value = flinch.v; stepCrowd(dt);
    for (const t of trams) { t.x += t.dir * 9 * dt; if (Math.abs(t.x) > 75) t.x = -Math.sign(t.dir) * 75; t.body.position.set(t.x, t.y, t.z); }
    let moved = false; for (const c of cars) if (c.v) { c.z += c.v * dt; if (Math.abs(c.z) > 48) c.z = -Math.sign(c.v) * 48; moved = true; } if (moved) setCars();
    if (!heat) setupHeat();
    // The street, trees and cars beyond the walls only show from the decks and the walkway.
    { const c = ctx.camera; if (c) { outside.visible = c.position.y > 2.2 || Math.abs(c.position.x) > 17.5; } }
    if (snd.c) {
      const t = snd.c.currentTime; snd.bed?.gain.setTargetAtTime(.34, t, .8); snd.crowd?.gain.setTargetAtTime(.1 + excite * .55, t, .5);
      if (time > farAt) { farAt = time + 14 + Math.random() * 16; shot(['car-pass', 'vice-car-horn', 'church-bell', 'dog-bark'][(Math.random() * 4) | 0], .14); }
    }
  }));

  return {
    root, wind, dress, unfreeze, ready() { if (used) return; used = true; try { useModels(); } catch (err) { console.warn('[breakline] map models', err); } },
    dispose() {
      gone = true; for (const off of offs) off(); const i = ctx.heatDraws?.indexOf(heat?.draw); if (i >= 0) ctx.heatDraws.splice(i, 1);
      try { snd.bed?.gain.setTargetAtTime(0, snd.c.currentTime, .1); snd.crowd?.gain.setTargetAtTime(0, snd.c.currentTime, .1); setTimeout(() => { if (snd.shared) snd.master?.disconnect(); else snd.c?.close(); }, 400); } catch { }
      heat?.scn.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); for (const o of owned) o.dispose?.();
    },
  };
}
