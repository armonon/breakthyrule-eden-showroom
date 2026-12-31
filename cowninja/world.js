// The COWNinja site: a small rural abattoir built in Blender by tools/cowninja/build-site.py.
//   assets.site      site.glb: the architecture (with baked bounce light, lightmap on uv1), bespoke kit and terrain
//   assets.siteData  site.json: collision boxes, lights, props, scatter and every gameplay point
// This module turns that into the running world: Jolt bodies for every box, the walkers' 2D walls, the lamps, the
// chain-link fence, Poly Haven and main-game props (loose ones are physics bodies), the countryside scatter, the pen
// gate planks and the red lever. Units are metres; +x east, -z north (the way out).
import * as THREE from 'three/webgpu';
import { buildMask, groundMaterial } from '/cowninja/ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mergeParts } from '/cowninja/merge.js';
import { TUNE } from '/cowninja/config.js';
import { groundGlow, setGlow } from '/cowninja/glow.js';
import { positionWorldDirection, mix, vec3, vec2, smoothstep, pow, max, float, time, mx_fractal_noise_float, mx_noise_float, texture as tslTexture, equirectUV, Fn, Loop, exp, dot, clamp, hash, screenUV, vec4, atan, uv as tslUv, attribute, instancedBufferAttribute } from 'three/tsl';
// The night sky with volumetric cloud: the photographed sky behind, and a layer of cloud between 900 m and 1,700 m
// marched through in ten steps per pixel. Each step's density comes from drifting 3D noise; a second look toward the
// moon darkens what is in the cloud's own shadow, so tops catch silver light and undersides go dark.
// The march is costly (seventy noise samples a pixel), so it is not done per screen pixel: it is baked into a small
// texture over the upper sky (CLOUD_W × CLOUD_H, azimuth across, elevation up) a slice at a time, and the background
// only samples that. The clouds drift a few metres a second a kilometre up: a refresh every few frames is invisible.
const CLOUD_W = 768, CLOUD_H = 192, CLOUD_SLICES = 6;
const skyDir = (u, v) => { const az = u.mul(Math.PI * 2), el = v.mul(v).mul(Math.PI / 2), c = el.cos(); return vec3(az.sin().mul(c), el.sin(), az.cos().mul(c)); };
function cloudBake(moonDir) {
  return Fn(([at]) => {
    const d = skyDir(at.x, at.y), up = max(d.y, float(.035)), md = vec3(moonDir.x, moonDir.y, moonDir.z);
    const T = float(1).toVar(), light = vec3(0).toVar();
    const jitter = float(.5);
    const t0 = float(900).div(up), t1 = float(1700).div(up), dt = t1.sub(t0).div(10), wind = vec3(time.mul(3.2), 0, time.mul(1.4));
    Loop(10, ({ i }) => {
      const p = d.mul(t0.add(dt.mul(float(i).add(jitter)))).add(wind);
      const n = mx_fractal_noise_float(p.mul(.0011), 4).mul(.5).add(.5), h = clamp(p.y.sub(900).div(800), float(0), float(1));
      const dens = max(n.sub(.56).mul(3.2).mul(smoothstep(float(0), float(.25), h)).mul(smoothstep(float(1), float(.6), h)), float(0));
      const shade = mx_fractal_noise_float(p.add(md.mul(160)).mul(.0011), 3).mul(.5).add(.5), lit = exp(max(shade.sub(.5), float(0)).mul(-7));
      const a = float(1).sub(exp(dens.mul(dt).mul(-.004)));
      light.addAssign(mix(vec3(.012, .016, .028), vec3(.2, .23, .3), lit).mul(a).mul(T));
      T.mulAssign(float(1).sub(a));
    });
    return vec4(light, T);
  });
}
function nightSky(sky, cloudTex, intensity) {
  const d = positionWorldDirection, base = tslTexture(sky, equirectUV(d)).rgb.mul(intensity);
  const u = atan(d.x, d.z).div(Math.PI * 2).fract(), v = max(d.y, float(0)).asin().div(Math.PI / 2).sqrt();
  const c = tslTexture(cloudTex, vec2(u, v));
  const horizon = smoothstep(float(.0), float(.12), d.y);   // thin out at the horizon, where the layer would be endless
  // The sky photograph's own hills smear into streaks when stretched this low, so below about ten degrees the sky is a
  // haze that ends in exactly the fog's colour, with two ranges of wooded hills cut out of it and a town's glow behind.
  const flat = vec3(d.x, 0, d.z).normalize(), haze = vec3(.0062, .0086, .0116), town = flat.dot(vec3(-.62, 0, -.78)).max(0).pow(5);
  const low = mix(vec3(.021, .029, .041), vec3(.012, .018, .029), smoothstep(float(0), float(.2), d.y)).add(vec3(.03, .017, .007).mul(town).mul(smoothstep(float(.16), float(0), d.y)));
  const sky2 = mix(low, mix(base, base.mul(c.a).add(c.rgb), horizon), smoothstep(float(.05), float(.24), d.y));
  const ridge = (scale, seed, height, rough) => mx_noise_float(flat.mul(scale).add(seed)).mul(.5).add(.5).mul(height).add(mx_noise_float(flat.mul(scale * 5.3).add(seed)).mul(height * .16)).add(mx_noise_float(flat.mul(190).add(seed)).mul(rough));
  const far = ridge(2.1, 3.7, .085, .0012).add(.012), near = ridge(3.4, 11.3, .048, .0035).add(.004), cut = (h, soft) => smoothstep(h.sub(soft), h.add(soft), d.y);
  const behind = mix(mix(haze, vec3(.0085, .0122, .0175), smoothstep(float(0), float(.07), d.y)), sky2, cut(far, .0016));
  return mix(mix(haze, vec3(.0034, .005, .0068), smoothstep(float(0), float(.045), d.y)), behind, cut(near, .0012));
}
// Anime skies: dusk, graded from a hot pink-orange horizon through rose and lavender to deep violet, with dark
// painted cloud banks drifting across it; rain, a heavy grey-blue overcast with darker rolling cloud.
function animeSky(mood) {
  const d = positionWorldDirection, y = d.y, uv = vec2(d.x, d.z).div(max(y, float(.04)).add(.12)).mul(.35);
  const n = mx_fractal_noise_float(vec3(uv.x.add(time.mul(.004)), uv.y, float(.3)), 4).mul(.5).add(.5);
  if (mood === 'dusk') {
    const g = mix(mix(vec3(1.9, .85, .55), vec3(1.6, .72, 1.05), smoothstep(float(0), float(.14), y)), vec3(.42, .24, .72), smoothstep(float(.12), float(.65), y));
    const cloud = smoothstep(float(.5), float(.72), n).mul(smoothstep(float(.0), float(.08), y));
    return mix(g, vec3(.2, .1, .26), cloud.mul(.85));
  }
  const g = mix(vec3(.6, .65, .7), vec3(.36, .41, .47), smoothstep(float(0), float(.5), y));
  return mix(g, vec3(.24, .27, .31), smoothstep(float(.38), float(.7), n).mul(.7));
}
function paintedSky() {
  const y = positionWorldDirection.y, top = vec3(.18, .38, .72), mid = vec3(.55, .74, .92), low = vec3(.98, .86, .7);
  return mix(mix(low, mid, smoothstep(float(-.02), float(.18), y)), top, pow(max(y, float(0)), float(.65)));
}

// three writes every object's data afresh each frame as soon as the picture keeps motion vectors (temporal anti-aliasing),
// because anything might have moved. What never moves (userData.still) is checked the ordinary way instead: once its
// data is on the graphics card it is only drawn. The camera's own motion is shared by all and still goes up every frame.
if (!THREE.NodeMaterialObserver.prototype.cowninjaSteady) {
  const proto = THREE.NodeMaterialObserver.prototype, needsRefresh = proto.needsRefresh, needsVelocity = proto.needsVelocity; let steady = false; proto.cowninjaSteady = true;
  proto.needsVelocity = function (renderer) { return !steady && needsVelocity.call(this, renderer); };
  proto.needsRefresh = function (renderObject, frame) { steady = renderObject.object.userData.still === true; const r = needsRefresh.call(this, renderObject, frame); steady = false; return r; };
}

export function createWorld({ scene, physics, assets, shadows = 7, quality = 0, style = 'photo' }) {
  const painted = style === 'painted', dusk = style === 'dusk', rain = style === 'rain', toon = painted || dusk || rain;
  const data = assets.siteData, P = { ...data.points, exit: TUNE.finish.exit, spawn: { ...data.points.spawn, ...TUNE.start }, gates: data.points.gates?.map(g => g.kind === 'main' ? { ...g, lever: TUNE.mainLever } : g) };   // the safe ground is a rule of the game (config.js), not of the map
  const root = new THREE.Group(); root.name = 'COWNinja site'; scene.add(root);
  let clouds = null, view = null;   // the baked cloud layer; the camera (setCamera), for culling the scatter
  const walls2d = [], solids = [], dynamic = [], lights = [];
  const box3 = new THREE.Box3(), tmp = new THREE.Matrix4();

  // ---- the built site, with its baked light
  // The ground: the yard inside the fence and the countryside round it, re-dressed with the blended surfaces
  // (ground.js) on a mask built from the site's paved areas. Kept when the textures are missing.
  const groundFence = P.fence ? [Math.min(...P.fence.map(f => Math.min(f[0], f[2]))), Math.max(...P.fence.map(f => Math.max(f[0], f[2]))), Math.min(...P.fence.map(f => Math.min(f[1], f[3]))), Math.max(...P.fence.map(f => Math.max(f[1], f[3])))] : null;
  // The countryside's height (site.json terrain: a 4 m grid), for anything that stands on the slopes.
  const T = data.terrain;
  function heightAt(x, z) {
    if (!T) return 0; const fx = (x - T.x0) / T.step, fz = (z - T.z0) / T.step, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= T.n - 1 || j >= T.n - 1) return 0;
    const u = fx - i, v = fz - j, k = j * T.n + i, h = T.h;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + T.n] * (1 - u) + h[k + T.n + 1] * u) * v;
  }
  const groundMask = buildMask({ paved: P.paved || [], fence: groundFence, fields: P.fields, track: P.track, creek: P.creek, pond: P.pond,
    bounds: T ? [T.x0, T.x0 + (T.n - 1) * T.step, T.z0, T.z0 + (T.n - 1) * T.step] : undefined, res: T ? 640 : 512 });
  // Tread plate: raised lozenges, alternately leaning, on worn steel. One small picture, made once.
  function treadPlate() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), n = 8; c.width = c.height = 256; g.fillStyle = '#7c8082'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 3 ? '40,38,36' : '150,152,152'},.1)`; g.fillRect((i * 97) % 256, (i * 53) % 256, 6 + (i * 31) % 60, 1 + i % 5); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.save(); g.translate((x + .5) * 256 / n, (y + .5) * 256 / n); g.rotate((x + y) % 2 ? Math.PI / 4 : -Math.PI / 4); g.beginPath(); g.ellipse(0, 1.5, 12, 3.6, 0, 0, 6.3); g.fillStyle = '#4b4e50'; g.fill(); g.beginPath(); g.ellipse(0, 0, 11, 2.6, 0, 0, 6.3); g.fillStyle = '#c3c7c8'; g.fill(); g.restore(); }
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.repeat.set(1.6, 1.6); return { map };
  }
  if (assets.site) {
    const site = assets.site; root.add(site);
    const lm = assets.lightmap, scale = (P.lightmap?.scale || 1) * .3, lit = new Map();
    site.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = !/terrain|ground|road|apron|floor|carpark|pad|backyard|killtile|drain|straw/i.test(o.name); o.receiveShadow = true;
      for (const m of [].concat(o.material)) {
        if (m.map) m.map.anisotropy = 8;
        { const wet = { killtile: .38, floor: .55, apron: .8 }[m.name] ?? (m.name?.startsWith('blood_') ? .6 : null); if (wet !== null && !m.userData.wet) { m.userData.wet = true; m.roughness *= wet; } }
        if (/^(gravel|apron|grass|mud|tracks)$/.test(m.name) && !m.userData.toned) { m.userData.toned = true; m.color.multiplyScalar({ gravel: .38, grass: .42, apron: .7, mud: .4, tracks: .5 }[m.name]); if (m.name === 'mud') m.roughness = Math.min(m.roughness, .3); }
        // The grating's scan reads as wicker at any distance: a steel tread plate drawn in code instead.
        if (m.name === 'grate' && !m.userData.steel) { m.userData.steel = true; const tread = treadPlate(); m.map = tread.map; m.normalMap = null; m.aoMap = null; m.bumpMap = tread.map; m.bumpScale = 1.5; m.roughnessMap = m.metalnessMap = null; m.color.set(0xb4babd); m.roughness = .45; m.metalness = .55; }
        if (m.transparent) { m.depthWrite = false; m.side = THREE.DoubleSide; }
        if (lm && (o.userData.lightmap || o.parent?.userData?.lightmap) && o.geometry.attributes.uv1) {
          // Its own copy: the same material may also be on unbaked kit, which has no lightmap UVs.
          if (!lit.has(m)) { const c = m.clone(); c.lightMap = lm; c.lightMapIntensity = scale * (painted ? .45 : dusk ? .5 : rain ? .55 : 1); c.envMapIntensity = .2; lit.set(m, c); }
          if (Array.isArray(o.material)) o.material = o.material.map(x => x === m ? lit.get(m) : x); else o.material = lit.get(m);
        }
      }
    });
  }
  const mat = { wood: null };
  { const loader = new THREE.TextureLoader(), map = loader.load('/assets/castle/planks.webp'), nor = loader.load('/assets/castle/planks-nor.webp');
    for (const t of [map, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } map.colorSpace = THREE.SRGBColorSpace;
    mat.wood = new THREE.MeshStandardMaterial({ map, normalMap: nor, color: 0xa79a8c, roughness: .85 }); }

  // ---- collision
  for (const s of data.solids) {
    const [x0, y0, z0, x1, y1, z1] = s.b;
    physics.staticBox([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]);
    solids.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, top: y1, bottom: y0, roof: false, surface: s.s });
    if (s.w && y1 - y0 > .25 && y0 < 1 && y1 > .3) walls2d.push([x0, x1, z0, z1]);
  }
  for (const r of data.ramps) physics.staticBox(r.c, r.h, r.q);
  // The country beyond the yard is ground as well: four slabs round the yard's own, level with it (people and cows
  // only ever fall near the road, where the land is flat), and one far below that nothing should ever reach.
  for (const [x0, x1, z0, z1] of [[-420, -64, -460, 330], [108, 420, -460, 330], [-64, 108, -460, -70], [-64, 108, 80, 330]]) physics.staticBox([(x0 + x1) / 2, -.75, (z0 + z1) / 2], [(x1 - x0) / 2, .75, (z1 - z0) / 2]);

  // ---- helpers for props
  function place(name, x, y, z, { yaw = 0, scale = 1, part = null, pitch = 0, cast = true } = {}) {
    // Generated pieces come with their origin anywhere: they are anchored by their bounding box instead, at the base
    // centre (standing things) or, with part 'top', at the top centre (hanging things).
    if (name.startsWith('modly:')) {
      const model = assets.clone(name); if (!model) return null;
      model.updateMatrixWorld(true); box3.setFromObject(model);
      const c = box3.getCenter(new THREE.Vector3()); model.position.set(-c.x, part === 'top' ? -box3.max.y : -box3.min.y, -c.z);
      const holder = new THREE.Group(); holder.add(model); holder.scale.setScalar(scale); holder.rotation.set(pitch, yaw, 0); holder.position.set(x, y, z);
      root.add(holder); return holder;
    }
    const m = assets.clone(name, part); if (!m) return null;
    m.scale.setScalar(scale); m.rotation.set(pitch, yaw, 0); m.position.set(x, y, z);
    if (!cast) m.traverse(o => { o.castShadow = false; });
    root.add(m); return m;
  }
  function looseModel(name, x, z, { yaw = 0, scale = 1, mass = 30, part = null, y = 0, shrink = .92 } = {}) {
    const model = assets.clone(name, part); if (!model) return null;
    model.scale.setScalar(scale); model.updateMatrixWorld(true); box3.setFromObject(model);
    const size = box3.getSize(new THREE.Vector3()), centre = box3.getCenter(new THREE.Vector3());
    const holder = new THREE.Group(); model.position.sub(centre); holder.add(model); root.add(holder);
    const half = [Math.max(.06, size.x / 2 * shrink), Math.max(.06, size.y / 2 * shrink), Math.max(.06, size.z / 2 * shrink)];
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const body = physics.dynamicBox([x, y + size.y / 2 + .02, z], half, { mass, friction: .7, restitution: .12, angularDamping: .3, quat: [q.x, q.y, q.z, q.w] });
    const item = { mesh: holder, body, home: [x, y + size.y / 2, z] }; dynamic.push(item); return item;
  }
  function loose(center, half, material, mass) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(half[0] * 2, half[1] * 2, half[2] * 2), material); m.castShadow = m.receiveShadow = true; root.add(m);
    const body = physics.dynamicBox(center, half, { mass, friction: .6, restitution: .15, angularDamping: .25 });
    const item = { mesh: m, body, home: [...center] }; dynamic.push(item); return item;
  }
  // Many copies of one model (or one of its parts) in a single draw call per mesh.
  // Copies are split into 48 m tiles so each tile is culled on its own (one batch spanning the whole map would be
  // drawn in full for every camera and every shadow).
  // The countryside scatter: one instanced mesh per piece for the whole map, refilled with only the instances within
  // reach of the camera whenever it has moved a little (small plants close, shrubs further, trees far).
  const scatterSets = []; let scatterAt = { x: 1e9, z: 1e9 };
  const REACH = name => /tree|fir|boulder|trunk|stump/.test(name) ? 450 : /shrub|searsia|rooibos|sapling|rock_moss|root|pine_roots/.test(name) ? 160 : 75;
  // Plants drawn as crossed cards (impostors and distance versions): each variant's two cards have their own picture
  // and material, two draws a variant. They are gathered per species instead (cardJobs) and drawn as one instanced
  // mesh over a picture atlas, each copy picking its variant's size and pictures: one draw a species.
  const cardJobs = new Map();
  const cardPieces = node => { const ms = []; node.traverse(m => { if (m.isMesh) ms.push(m); }); return ms.length === 2 && ms.every(m => m.geometry.attributes.position.count === 4 && m.material.map?.image?.width && m.geometry.attributes.uv) ? ms : null; };
  function scattered(node, placements, reach, near = 0, cards = null) {
    if (!node || !placements.length) return; node.updateMatrixWorld(true);
    if (cards && cardPieces(node)) { const k = cards + '|' + reach + '|' + near; if (!cardJobs.has(k)) cardJobs.set(k, { reach, near, jobs: [] }); cardJobs.get(k).jobs.push({ node, placements }); return; }
    node.traverse(m => { if (!m.isMesh) return;
      const mats = placements.map(p => new THREE.Matrix4().multiplyMatrices(p, m.matrixWorld)), at = placements.map(p => [p.elements[12], p.elements[14]]);
      const im = new THREE.InstancedMesh(m.geometry, m.material, mats.length); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; root.add(im);
      const xz = new Float32Array(at.length * 2); at.forEach((a, i) => { xz[i * 2] = a[0]; xz[i * 2 + 1] = a[1]; });
      im.visible = false; scatterSets.push({ im, mats, xz, r2: reach * reach * (quality >= 3 ? .4 : 1), n2: near * near }); });
  }
  // Refilled when the camera has moved a few metres or turned: copies within reach and inside a wedge a little wider
  // than the view (everything close by is kept, for the edges of the screen and quick turns).
  let scatterYaw = 1e9, scatterTime = -1e9;
  const viewDir = new THREE.Vector3();
  const sheets = [];   // the far plants' picture sheets (main.js packs them for the graphics card)
  function buildCards({ reach, near, jobs }) {
    const box = new THREE.Box3(), V = () => new THREE.Vector3();
    const per = jobs.map(j => { const ms = cardPieces(j.node).sort((a, b) => (a.material.name || '').localeCompare(b.material.name || '')); box.makeEmpty();
      for (const m of ms) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); }
      const size = box.getSize(V()); return { j, ms, c: box.getCenter(V()), s: Math.max(size.x, size.y, size.z) || 1 }; });
    const cells = per.length * 2, cols = Math.ceil(Math.sqrt(cells)), rows = Math.ceil(cells / cols), cell = Math.min(per[0].ms[0].material.map.image.width, Math.floor(2048 / cols));
    const canvas = document.createElement('canvas'); canvas.width = cols * cell; canvas.height = rows * cell; const g = canvas.getContext('2d');
    per.forEach((p, k) => { p.rects = p.ms.map((m, side) => { const i = k * 2 + side, x = (i % cols) * cell, y = Math.floor(i / cols) * cell; g.drawImage(m.material.map.image, x, y, cell, cell); return [x / canvas.width, y / canvas.height, cell / canvas.width, cell / canvas.height]; }); });
    const atlas = new THREE.CanvasTexture(canvas); atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4; sheets.push(atlas);
    // The first variant's two cards, centred and brought to unit size: every copy scales and moves it into place.
    const P0 = per[0], pos = [], nor = [], uvs = [], side = [], idx = [], v = V();
    P0.ms.forEach((m, k) => { const ga = m.geometry.attributes, base = pos.length / 3, nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < 4; i++) { v.fromBufferAttribute(ga.position, i).applyMatrix4(m.matrixWorld).sub(P0.c).divideScalar(P0.s); pos.push(v.x, v.y, v.z);
        if (ga.normal) { v.fromBufferAttribute(ga.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } else nor.push(0, 0, 1);
        uvs.push(ga.uv.getX(i), ga.uv.getY(i)); side.push(k); }
      const ix = m.geometry.index; if (ix) for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i)); else idx.push(base, base + 1, base + 2, base, base + 2, base + 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('side', new THREE.Float32BufferAttribute(side, 1)); geo.setIndex(idx);
    const total = jobs.reduce((a, j) => a + j.placements.length, 0), ra = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4), rb = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4);
    const src = P0.ms[0].material, mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: src.alphaTest || .5, roughness: src.roughness ?? .9, metalness: 0 });
    const rect = mix(instancedBufferAttribute(ra, 'vec4'), instancedBufferAttribute(rb, 'vec4'), attribute('side', 'float'));
    mat.colorNode = tslTexture(atlas, rect.xy.add(tslUv().mul(rect.zw)));
    const im = new THREE.InstancedMesh(geo, mat, total); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.visible = false; root.add(im);
    const mats = [], xz = new Float32Array(total * 2), rects = new Float32Array(total * 8), local = new THREE.Matrix4(); let n = 0;
    for (const p of per) { local.makeScale(p.s, p.s, p.s).setPosition(p.c);
      for (const at of p.j.placements) { mats.push(new THREE.Matrix4().multiplyMatrices(at, local)); xz[n * 2] = at.elements[12]; xz[n * 2 + 1] = at.elements[14]; rects.set(p.rects[0], n * 8); rects.set(p.rects[1], n * 8 + 4); n++; } }
    scatterSets.push({ im, mats, xz, r2: reach * reach * (quality >= 3 ? .4 : 1), n2: near * near, rects, ra, rb });
  }
  function updateScatter(focus, now) {
    let cx = focus.x, cz = focus.z, fx = 0, fz = 0, cone = -2;
    if (view) { cx = view.position.x; cz = view.position.z; view.getWorldDirection(viewDir); const l = Math.hypot(viewDir.x, viewDir.z) || 1; fx = viewDir.x / l; fz = viewDir.z / l;
      const half = Math.atan(Math.tan(view.fov * Math.PI / 360) * view.aspect) + .5; cone = Math.cos(Math.min(Math.PI, half)); }
    const yaw = Math.atan2(fx, fz), turned = Math.abs(Math.atan2(Math.sin(yaw - scatterYaw), Math.cos(yaw - scatterYaw)));
    if (Math.hypot(cx - scatterAt.x, cz - scatterAt.z) < 5 && turned < .17) return;
    if (now - scatterTime < 90 && Math.hypot(cx - scatterAt.x, cz - scatterAt.z) < 12 && turned < .5) return;
    scatterAt = { x: cx, z: cz }; scatterYaw = yaw; scatterTime = now;
    const bx = cx - fx * 6, bz = cz - fz * 6;   // the wedge's apex a little behind the camera
    for (const s of scatterSets) { let n = 0; const xz = s.xz, m = s.mats.length;
      for (let i = 0; i < m; i++) { const dx = xz[i * 2] - cx, dz = xz[i * 2 + 1] - cz, d2 = dx * dx + dz * dz; if (d2 >= s.r2 || d2 < s.n2) continue;
        if (d2 > 144 && cone > -1) { const ex = xz[i * 2] - bx, ez = xz[i * 2 + 1] - bz, e = Math.sqrt(ex * ex + ez * ez); if ((ex * fx + ez * fz) < cone * e) continue; }
        if (s.rects) { s.ra.array.set(s.rects.subarray(i * 8, i * 8 + 4), n * 4); s.rb.array.set(s.rects.subarray(i * 8 + 4, i * 8 + 8), n * 4); }
        s.im.setMatrixAt(n++, s.mats[i]); }
      s.im.count = n; s.im.visible = n > 0; if (n) { s.im.instanceMatrix.needsUpdate = true; if (s.rects) { s.ra.needsUpdate = true; s.rb.needsUpdate = true; } } }
  }
  // Phones (quality 3): fewer, larger tiles, and everything small stops being drawn sooner. A phone is held back by how
  // many things are drawn, not by how many triangles they have.
  const LITE = quality >= 3;
  function instanced(node, placements, { cast = true, tile = 48, detail = true } = {}) {
    if (!node || !placements.length) return; if (LITE) tile *= 2;
    node.updateMatrixWorld(true);
    const tiles = new Map(), pos = new THREE.Vector3();
    for (const p of placements) { pos.setFromMatrixPosition(p); const k = Math.floor(pos.x / tile) + ':' + Math.floor(pos.z / tile); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(p); }
    node.traverse(m => {
      if (!m.isMesh) return;
      for (const list of tiles.values()) {
        const im = new THREE.InstancedMesh(m.geometry, m.material, list.length);
        list.forEach((p, i) => im.setMatrixAt(i, tmp.multiplyMatrices(p, m.matrixWorld)));
        im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.detail = detail; root.add(im);
      }
    });
  }
  // The named variants inside a model (Poly Haven packs several clumps or shrubs in one file).
  const variants = name => { const m = assets.models.get(name); if (!m) return []; const out = []; m.traverse(o => { if (o !== m && o.name && (o.isMesh || o.children.some(k => k.isMesh)) && (o.parent === m || o.parent?.parent === m && !o.parent.isMesh && o.parent.children.length === 1)) out.push(o.name); }); return out.length > 1 ? out : []; };

  // Props: a model placed more than once becomes one instanced mesh per piece (one draw instead of one per copy).
  { const groups = new Map();
    for (const pr of data.props) { const [name, , , , , , part] = pr; if (name.startsWith('modly:')) { place(name, pr[1], pr[2], pr[3], { yaw: pr[4], scale: pr[5], part }); continue; } const k = name + '|' + (part || ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(pr); }
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const list of groups.values()) {
      const [name, , , , , , part] = list[0];
      if (list.length < 4) { for (const one of list) place(name, one[1], one[2], one[3], { yaw: one[4], scale: one[5], part }); continue; }
      if (list.length < 2) { place(name, list[0][1], list[0][2], list[0][3], { yaw: list[0][4], scale: list[0][5], part }); continue; }
      const node = assets.clone(name, part); if (!node) continue;
      instanced(node, list.map(([, x, y, z, yaw, sc]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, yaw).clone(), new THREE.Vector3(sc, sc, sc))), { cast: true, tile: 48 });   // tiled, so the camera and the shadows can cull them
    } }
  // Loose things standing where a cow is brought to are pushed clear of the bay (still cover, still climbable).
  const inBay = (x, z) => TUNE.line.stations.some(([sx, sz]) => Math.abs(x - sx) < 2 && Math.abs(z - sz) < 1.6);
  for (const [name, x0, z, yaw, scale, mass, part, y] of data.loose) { const x = inBay(x0, z) ? x0 + 4.6 : x0; looseModel(name, x, z, { yaw, scale, mass, part, y }); }

  // Countryside: each model's variants share the copies out; grass and weeds cast no shadow.
  for (let [name, list] of Object.entries(new URLSearchParams(location.search).get('veg') === '0' ? {} : data.scatter)) {
    // The long grass in the cover strips is drawn by the grass field (grass.js) now: skip the heavy clumps there.
    if (/^grass_medium/.test(name)) list = list.filter(([x, , z]) => !(P.cover || []).some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3]));
    const kinds = variants(name), groups = new Map();
    list.forEach((p, i) => { const v = kinds.length ? kinds[i % kinds.length] : null; if (!groups.has(v)) groups.set(v, []); groups.get(v).push(p); });
    for (const [v, ps] of groups) {
      const node = assets.clone(name, v); if (!node) continue;
      node.position.set(0, 0, 0);
      // A distance version (cards) exists for this plant: the model up close, the cards beyond.
      const farNode = assets.models.has(name + '_far') ? assets.clone(name + '_far', v) : null, NEAR = 42;
      if (farNode) { farNode.position.set(0, 0, 0); scattered(farNode, ps.map(([x, y, z, yaw, s]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s, s, s))), REACH(name), NEAR, name + '_far'); }
      scattered(node, ps.map(([x, y, z, yaw, s]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s, s, s))), farNode ? NEAR : REACH(name), 0, name);   // plants: no shadow casting
    }
  }

  if (new URLSearchParams(location.search).get('atlas') !== '0') for (const job of cardJobs.values()) buildCards(job);
  else for (const job of cardJobs.values()) for (const j of job.jobs) { scattered(j.node, j.placements, job.reach, job.near); }

  // Chain-link fence panels along the perimeter runs.
  const panel = assets.clone('modular_chainlink_fence', 'modular_chainlink_fence');
  if (panel) {
    box3.setFromObject(panel); const width = Math.max(.5, box3.max.x - box3.min.x), start = box3.min.x, placements = [];
    for (const [x1, z1, x2, z2] of P.fence) {
      const length = Math.hypot(x2 - x1, z2 - z1), count = Math.ceil(length / width), dx = (x2 - x1) / length, dz = (z2 - z1) / length, stretch = length / (count * width);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-dz, dx));
      for (let i = 0; i < count; i++) placements.push(new THREE.Matrix4().compose(new THREE.Vector3(x1 + dx * (i * width * stretch - start * stretch), 0, z1 + dz * (i * width * stretch - start * stretch)), q, new THREE.Vector3(stretch, 1, 1)));
    }
    instanced(panel, placements, { cast: false, detail: false });   // the fence line stays at any distance
  }

  if (assets.site && assets.maps.get('ground/aerial_grass_rockdiff')) {
    const swapped = new Map();
    assets.site.traverse(o => { if (!o.isMesh) return; const m = o.material; if (Array.isArray(m) || !/^(ground|grass)$/.test(m?.name || '')) return;
      if (!swapped.has(m)) swapped.set(m, groundMaterial({ maps: assets.maps, mask: groundMask, base: m, quality, wet: rain })); o.material = swapped.get(m); o.receiveShadow = true; });
  }
  // ---- gates and their levers. Every enclosure (the holding pen in the hall, six pens on the farm) has a barred
  // gate and a red lever beside it; the main gate has its lever in the gatehouse. A closed gate is a barrier for
  // cows, the rider and anyone on foot (who can climb over). A lever swings its gate open; enough force breaks it.
  const gates = [], gateListeners = [];
  const steel = new THREE.MeshStandardMaterial({ color: 0x4d5357, roughness: .5, metalness: .75 }), rust = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: .8, metalness: .4 });
  const leverParts = { paint: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: .55, metalness: .3 }), dark: new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: .5, metalness: .7 }), grip: new THREE.MeshStandardMaterial({ color: 0xc4130d, roughness: .45, emissive: 0x4a0603 }),
    cube: new THREE.BoxGeometry(1, 1, 1), rod: new THREE.CylinderGeometry(.5, .5, 1, 12) };
  function makeLever(at, big) {
    const lever = new THREE.Group(), base = at.y || 0; lever.position.set(at.x, base, at.z); root.add(lever);
    const { paint, dark, grip, cube, rod } = leverParts;
    const part = (g, m, x, y, z, sx, sy, sz, parent = lever) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o; };
    part(cube, dark, 0, .04, 0, .5, .08, .5); part(cube, paint, 0, .55, 0, .26, 1.0, .2); part(cube, dark, 0, 1.0, 0, .32, .1, .26);
    const arm = new THREE.Group(); arm.position.set(0, .82, .13); arm.rotation.x = -.85; lever.add(arm);
    part(rod, dark, 0, .36, 0, .045, .72, .045, arm); part(rod, grip, 0, .74, 0, .09, .2, .09, arm);
    const sign = part(cube, new THREE.MeshBasicMaterial({ color: 0xff3020 }), 0, 2.25, 0, .16, .16, .16);
    // Only the hall's and the main gate's levers carry a real light (lights are costly); the rest glow.
    const light = null;   // the sign glows by itself; real lights come from the lamp pool
    mergeParts(lever); mergeParts(arm);
    // A pool of red light on the ground marks it from afar (painted, no lamp); green once it is pulled.
    const pool = groundGlow(0xff3a20); pool.position.y = .06; pool.scale.set(big ? 9 : 5, 1, big ? 9 : 5); setGlow(pool, .5); lever.add(pool);
    physics.staticBox([at.x, base + .55, at.z], [.14, .55, .12]);
    return { group: lever, arm, sign, pool, light, pulled: 0 };
  }
  function makeLeaf(g, from, to, height) {   // one barred leaf hinged at `from`, reaching to `to` (distances along the gate)
    const hinge = new THREE.Group(), along = g.axis === 'x' ? [1, 0] : [0, 1], len = Math.abs(to - from), dirn = Math.sign(to - from);
    hinge.position.set(g.x + along[0] * from, 0, g.z + along[1] * from); hinge.rotation.y = Math.atan2(-along[1] * dirn, along[0] * dirn); root.add(hinge);
    const bar = (x, y, sx, sy, m = steel) => { const o = new THREE.Mesh(leverParts.cube, m); o.position.set(x, y, 0); o.scale.set(sx, sy, .06); o.castShadow = true; hinge.add(o); };
    const rails = Math.max(4, Math.round(height / .32)); for (let i = 0; i < rails; i++) bar(len / 2, .22 + i * (height - .3) / (rails - 1), len, .07);
    bar(.04, height / 2, .09, height); bar(len - .04, height / 2, .09, height); bar(len / 2, height / 2, .07, height, rust);
    { const o = new THREE.Mesh(leverParts.cube, rust); o.position.set(len / 2, height / 2, 0); o.scale.set(Math.hypot(len, height - .3), .06, .05); o.rotation.z = Math.atan2(height - .3, len); hinge.add(o); }
    mergeParts(hinge);   // a dozen bars, two draws
    return { hinge, rest: hinge.rotation.y, dirn, len };
  }
  for (const data of P.gates || [{ id: 'hall', kind: 'hall', x: P.gate.x, z: P.gate.z, axis: 'z', half: P.gate.half, n: [-1, 0], lever: P.lever, strength: 30 }]) {
    const g = { ...data, open: false, broken: false, openedAt: 0 }, height = g.kind === 'main' ? 2.3 : 1.45, t = .14;
    const hx = g.axis === 'x' ? g.half : t, hz = g.axis === 'x' ? t : g.half;
    g.wall = [g.x - hx, g.x + hx, g.z - hz, g.z + hz]; walls2d.push(g.wall);
    g.solid = { minX: g.x - hx, maxX: g.x + hx, minZ: g.z - hz, maxZ: g.z + hz, top: height, bottom: 0, roof: false, surface: false, gate: g }; solids.push(g.solid);
    g.body = physics.staticBox([g.x, height / 2, g.z], [hx, height / 2, hz]);
    g.leaves = g.kind === 'main' ? [makeLeaf(g, -g.half, 0, height), makeLeaf(g, g.half, 0, height)] : [makeLeaf(g, -g.half, g.half, height)];
    g.post = makeLever(g.lever, g.kind !== 'pen'); g.height = height;
    gates.push(g);
  }
  // Open a gate: by its lever (swings clear) or by force (`broken`: the leaves burst into loose bars along `dir`).
  function openGate(id = 'hall', { broken = false, dir = null, power = 0 } = {}) {
    const g = gates.find(o => o.id === id); if (!g || g.open) return false;
    g.open = true; g.broken = broken; g.openedAt = performance.now();
    const i = walls2d.indexOf(g.wall); if (i >= 0) walls2d.splice(i, 1);
    g.solid.open = true; g.solid.top = -10; g.solid.bottom = -11; g.solid.minX = g.solid.maxX = 1e6; g.body.remove(); g.body = null;
    g.post.pulled = g.openedAt; g.post.sign.material.color.set(0x35ff5a); g.post.pool.material.color.set(0x35ff5a); g.post.light?.color.set(0x35ff5a);
    if (broken) {
      const d = dir || g.n, along = g.axis === 'x' ? [1, 0] : [0, 1], push = 40 + Math.min(80, power);
      for (const leaf of g.leaves) { leaf.hinge.visible = false; leaf.hinge.userData.hidden = true; }
      const bars = g.kind === 'main' ? 9 : 5;
      for (let k = 0; k < bars; k++) { const s = (k / (bars - 1) * 2 - 1) * (g.half - .8), y = .4 + (k % 3) * .45;
        const piece = loose([g.x + along[0] * s, y, g.z + along[1] * s], g.axis === 'x' ? [.75, .05, .04] : [.04, .05, .75], steel, 16);
        piece.body.impulse(d[0] * push * (1 + (k % 3) * .3) + along[0] * (k % 2 ? 20 : -20), 30 + (k % 4) * 14, d[1] * push * (1 + (k % 3) * .3) + along[1] * (k % 2 ? 20 : -20)); piece.body.spinImpulse((k % 3 - 1) * 6, (k % 2 ? 5 : -5), (k % 4 - 1.5) * 4); }
    }
    for (const fn of gateListeners) fn(g);
    return true;
  }
  // Back to the start (a retry without reloading the page): every gate shut and whole again, the bars of broken ones
  // taken out of the physics world, loose props back where they stood.
  let firstLoose = Infinity;
  function reset() {
    for (const g of gates) {
      g.wear = 0; g.ajarFor = 0; g.ajarNow = 0; if (!g.open) for (const leaf of g.leaves) leaf.hinge.rotation.y = leaf.rest;
      if (!g.open) continue;
      g.open = false; g.broken = false; g.openedAt = 0; walls2d.push(g.wall);
      Object.assign(g.solid, { open: false, minX: g.wall[0], maxX: g.wall[1], minZ: g.wall[2], maxZ: g.wall[3], top: g.height, bottom: 0 });
      g.body = physics.staticBox([g.x, g.height / 2, g.z], [(g.wall[1] - g.wall[0]) / 2, g.height / 2, (g.wall[3] - g.wall[2]) / 2]);
      for (const leaf of g.leaves) { leaf.hinge.visible = true; leaf.hinge.userData.hidden = false; leaf.hinge.rotation.y = leaf.rest; }
      g.post.pulled = 0; g.post.arm.rotation.x = -.85; g.post.sign.material.color.set(0xff3020); g.post.pool.material.color.set(0xff3a20);
    }
    for (const d of dynamic.splice(firstLoose)) { d.body.remove(); d.mesh.removeFromParent(); d.mesh.geometry?.dispose(); }
    for (const d of dynamic) { d.body.place(...d.home, ...d.homeQ); d.body.setVelocity(0, 0, 0); d.body.setSpin(0, 0, 0); }
    detailAt = { x: 1e9, z: 1e9 };
  }
  const closedAt = (g, x, z, r) => !g.open && x > g.wall[0] - r && x < g.wall[1] + r && z > g.wall[2] - r && z < g.wall[3] + r;
  const gateAt = (x, z, r = .4) => gates.find(g => closedAt(g, x, z, r)) || null;
  const gateNear = (x, z, r = 6) => { let best = null, d = r; for (const g of gates) if (!g.open) { const q = Math.hypot(Math.max(0, Math.abs(x - g.x) - (g.axis === 'x' ? g.half : 0)), Math.max(0, Math.abs(z - g.z) - (g.axis === 'z' ? g.half : 0))); if (q < d) { d = q; best = g; } } return best; };
  const leverNear = (x, z, r = 2.4, y = null) => { let best = null, d = r; for (const g of gates) if (!g.open && (y == null || Math.abs(y - (g.lever.y || 0)) < 1.2)) { const q = Math.hypot(x - g.lever.x, z - g.lever.z); if (q < d) { d = q; best = g; } } return best; };
  const gateBroken = () => gates[0].open;
  // The safe ground beyond the main gate: a ring of marker lamps where rescued cows are counted.
  { const E = P.exit, lamp = new THREE.MeshBasicMaterial({ color: 0x6dffa0 }), post = new THREE.CylinderGeometry(.05, .05, 1.2, 6);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, o = new THREE.Mesh(post, lamp); o.position.set(E.x + Math.cos(a) * E.radius, .6, E.z + Math.sin(a) * E.radius); { const pool = groundGlow(0x3dff8a); pool.position.set(o.position.x, .09, o.position.z); pool.scale.set(5, 1, 5); setGlow(pool, .4); root.add(pool); } root.add(o); } }

  // The way in: warm light lies through the staff gate and up to the first lever, so the first steps are plain to see.
  for (const [x, z, size, k] of [[101, 30, 11, .3], [94, 28, 12, .24], [87.5, 25.5, 11, .24]]) { const pool = groundGlow(0xffbf7a); pool.position.set(x, .05, z); pool.scale.set(size, 1, size); setGlow(pool, k); root.add(pool); }

  // ---- light: the night sky as image-based light (dimmed: the baked map carries the ambient on the architecture),
  // a cold moon whose shadow follows the action, and the site's lamps (tubes stutter)
  if (assets.sky) { scene.environment = assets.sky; scene.environmentIntensity = .25; /* clamped sky: reflections and a little fill */ scene.background = assets.sky; scene.backgroundIntensity = .22; scene.backgroundBlurriness = .04;
    if (new URLSearchParams(location.search).get('clouds') !== '0') {
      clouds = { target: new THREE.RenderTarget(CLOUD_W, CLOUD_H, { type: THREE.HalfFloatType, depthBuffer: false }), slice: 0, primed: false };
      clouds.target.texture.wrapS = THREE.RepeatWrapping; clouds.target.texture.generateMipmaps = false;
      const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = cloudBake(new THREE.Vector3(-38, 60, -30).normalize())(tslUv()); m.toneMapped = false;
      clouds.quad = new THREE.QuadMesh(m);
      scene.backgroundNode = nightSky(assets.sky, clouds.target.texture, .22);
    } }
  scene.add(painted ? new THREE.HemisphereLight(0xbcd6f2, 0x5e6a3c, 1.25) : dusk ? new THREE.HemisphereLight(0xc9a6d6, 0x2a2238, .9) : rain ? new THREE.HemisphereLight(0x9fb0c0, 0x30363c, 1.1) : new THREE.HemisphereLight(0x8fa4b5, 0x1d1b18, .35));
  const moon = painted ? new THREE.DirectionalLight(0xffd7a0, 4.2) : dusk ? new THREE.DirectionalLight(0xffb0a0, 3.2) : rain ? new THREE.DirectionalLight(0xc8d4e0, 1.1) : new THREE.DirectionalLight(0xbfd2e6, 2.4); moon.castShadow = true;
  // The painted style is late afternoon: a sky graded from deep blue overhead through pale blue to a warm haze at the
  // horizon, low warm sun, cool shade, and a soft haze that pales distant hills.
  if (toon) {
    clouds = null; scene.backgroundNode = painted ? paintedSky() : animeSky(dusk ? 'dusk' : 'rain'); scene.environment = null; scene.environmentIntensity = 0;
    scene.fog = painted ? new THREE.Fog(0xdfe6df, 70, 420) : dusk ? new THREE.Fog(0xb89ab8, 50, 360) : new THREE.Fog(0x8a96a2, 25, 220);
  }
  moon.shadow.autoUpdate = false; moon.shadow.mapSize.set(quality >= 3 ? 1024 : 2048, quality >= 3 ? 1024 : 2048); const SPAN = quality >= 3 ? 30 : 40; /* metres of moon shadow round you; phones take less of the yard, drawn sharper */ Object.assign(moon.shadow.camera, { left: -SPAN, right: SPAN, top: SPAN, bottom: -SPAN, near: 10, far: 190 }); moon.shadow.bias = -.0003; moon.shadow.normalBias = .04;
  // painted: a low afternoon sun, long shadows; dusk: the sun on the horizon behind the site; rain: high and dim.
  const moonOffset = painted ? new THREE.Vector3(-70, 34, -46) : dusk ? new THREE.Vector3(30, 14, 70) : rain ? new THREE.Vector3(-20, 70, -10) : new THREE.Vector3(-38, 60, -30);
  moon.position.copy(moonOffset); scene.add(moon, moon.target);
  const glow = new THREE.BoxGeometry(1, 1, 1);
  // Ceiling tubes indoors are spotlights pointing down that cast shadows (rails, chains, carcasses, people throw real
  // shadows on the floor); the rest are point lights. `shadows` is how many may cast (0 on slow devices).
  // Lamps: every lamp keeps its glowing fitting, but only a fixed pool of real lights is ever live: the nearest
  // lamps to the action borrow them (a few times a second). The baked light map already carries the lamps' light
  // on the architecture; the pool lights people, cows and anything that moves, and gives the speculars. A fixed
  // count means no shader rebuilds as you move. Indoor tubes that cast shadows share a smaller pool of spotlights.
  const POOL = quality >= 3 ? 4 : quality >= 2 ? 6 : 8, SPOTS = Math.min(shadows, quality >= 3 ? 0 : quality >= 2 ? 1 : 2);
  const lamps = data.lights.map(L => {
    const bulb = new THREE.Mesh(glow, new THREE.MeshBasicMaterial({ color: L.c })); bulb.position.set(...L.p); bulb.scale.set(...(L.b || [.28, .08, .28])); root.add(bulb);
    return { L, bulb, base: L.i, flicker: L.f, phase: Math.random() * 10, tube: !!(L.b && L.b[0] > 1 && indoors(L.p[0], L.p[2])), drop: 1 };
  });
  const pool = Array.from({ length: POOL }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); scene.add(l); return { light: l, lamp: null }; });
  const spotPool = Array.from({ length: SPOTS }, () => { const l = new THREE.SpotLight(0xffffff, 0, 10, 1.25, .85, 1.6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0006; l.shadow.normalBias = .03; l.shadow.camera.near = .2; l.shadow.autoUpdate = false; scene.add(l, l.target); return { light: l, lamp: null }; });
  let poolAt = -1e9, frameNo = 0;
  const looseSets = [], ONE = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Vector3(0, 0, 0);
  const stirs = [], stirred = (x, z, r) => { for (let i = 0; i < stirs.length; i += 2) if ((stirs[i] - x) ** 2 + (stirs[i + 1] - z) ** 2 < r * r) return true; return false; };
  function assignLamps(focus, now) {
    if (now - poolAt < 250) return; poolAt = now;
    const score = m => { const dx = m.L.p[0] - focus.x, dz = m.L.p[2] - focus.z; return (dx * dx + dz * dz) / Math.max(.3, m.L.d * m.L.d); };
    const tubes = lamps.filter(m => m.tube).sort((a, b) => score(a) - score(b)).slice(0, SPOTS);
    const rest = lamps.filter(m => !tubes.includes(m)).sort((a, b) => score(a) - score(b)).slice(0, POOL);
    // A tube that already has a spotlight keeps that one (two lights swapping tubes would redraw both shadow maps).
    { const want = tubes.slice(), slots = spotPool.map(s => { const k = want.indexOf(s.lamp); return k < 0 ? null : want.splice(k, 1)[0]; }); tubes.length = 0; for (const m of slots) tubes.push(m || want.shift()); }
    // A spotlight that stays on its tube has its shadow map redrawn here (four times a second) only while something
    // alive stands under it (cows shifting in a pen); a light moved to another tube always draws it afresh.
    spotPool.forEach((s, i) => { const m = tubes[i], same = s.lamp === m; s.lamp = m || null; if (!m) { s.light.intensity = 0; return; }
      if (same) { if (!api.idlersNear || api.idlersNear(m.L.p[0], m.L.p[2], s.light.distance + 2)) s.light.shadow.needsUpdate = true; return; }
      s.light.color.set(m.L.c); s.light.distance = m.L.d * 1.3; s.light.position.set(...m.L.p); s.light.target.position.set(m.L.p[0], 0, m.L.p[2]); s.light.target.updateMatrixWorld(); s.light.shadow.camera.far = m.L.d * 1.3; s.light.shadow.needsUpdate = true; });
    pool.forEach((s, i) => { const m = rest[i]; s.lamp = m || null; if (!m) { s.light.intensity = 0; return; } s.light.color.set(m.L.c); s.light.distance = m.L.d; s.light.position.set(...m.L.p); });
  }
  // ---- queries
  // The walkers' walls in an 8 m grid (rebuilt whenever a wall comes or goes: a gate opens).
  const WCELL = 8, wallGrid = new Map(); let wallGridFor = -1, wallGridRef = null;
  function wallsIn(x, z) {
    if (wallGridFor !== walls2d.length || wallGridRef !== walls2d[walls2d.length - 1]) { wallGrid.clear(); wallGridFor = walls2d.length; wallGridRef = walls2d[walls2d.length - 1];
      for (const w of walls2d) for (let i = Math.floor((w[0] - 1) / WCELL); i <= Math.floor((w[1] + 1) / WCELL); i++) for (let j = Math.floor((w[2] - 1) / WCELL); j <= Math.floor((w[3] + 1) / WCELL); j++) { const k = i * 4096 + j; let l = wallGrid.get(k); if (!l) wallGrid.set(k, l = []); l.push(w); } }
    return wallGrid.get(Math.floor(x / WCELL) * 4096 + Math.floor(z / WCELL));
  }
  function blocked(x, z, r = .35) { if (r > 1) { for (const w of walls2d) if (x > w[0] - r && x < w[1] + r && z > w[2] - r && z < w[3] + r) return true; return false; }
    const l = wallsIn(x, z); if (!l) return false; for (const w of l) if (x > w[0] - r && x < w[1] + r && z > w[2] - r && z < w[3] + r) return true; return false; }
  function walk(p, dx, dz, r) {
    if (!blocked(p.x + dx, p.z + dz, r)) { p.x += dx; p.z += dz; return true; }
    if (!blocked(p.x + dx, p.z, r)) { p.x += dx; return true; }
    if (!blocked(p.x, p.z + dz, r)) { p.z += dz; return true; }
    return false;
  }
  // Is there something solid at eye height on the straight line between two points? An exact test of the line
  // against each box (thin walls count; a sampled test used to step over them).
  function sightBlocked(x1, z1, x2, z2) {
    const dx = x2 - x1, dz = z2 - z1;
    for (const b of solids) {
      if (!(b.top > 1.45 && b.bottom < 1.2 && b.surface !== false)) continue;
      let t0 = .02, t1 = .98;
      if (Math.abs(dx) < 1e-9) { if (x1 <= b.minX || x1 >= b.maxX) continue; } else { const a = (b.minX - x1) / dx, c = (b.maxX - x1) / dx; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); if (t0 > t1) continue; }
      if (Math.abs(dz) < 1e-9) { if (z1 <= b.minZ || z1 >= b.maxZ) continue; } else { const a = (b.minZ - z1) / dz, c = (b.maxZ - z1) / dz; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); if (t0 > t1) continue; }
      return true;
    }
    return false;
  }
  // The same in three dimensions, for looking up at someone on a roof or a walkway (and through its floor).
  function lineBlocked(x1, y1, z1, x2, y2, z2) {
    const from = [x1, y1, z1], d = [x2 - x1, y2 - y1, z2 - z1];
    for (const b of solids) {
      if (b.surface === false) continue; const lo = [b.minX, b.bottom, b.minZ], hi = [b.maxX, b.top, b.maxZ]; let t0 = .02, t1 = .97, miss = false;
      for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (from[k] <= lo[k] || from[k] >= hi[k]) { miss = true; break; } } else { const a = (lo[k] - from[k]) / d[k], c = (hi[k] - from[k]) / d[k]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); if (t0 > t1) { miss = true; break; } } }
      if (!miss) return true;
    }
    return false;
  }
  // Blocked for a drover with a cow on a rope: the pen gates do not count (he has the key).
  const blockedButGates = (x, z, r = .35) => { for (const w of walls2d) if (x > w[0] - r && x < w[1] + r && z > w[2] - r && z < w[3] + r && !gates.some(g => g.wall === w)) return true; return false; };
  // He swings the gate open and lets it fall shut again: only a picture, it stays closed for everyone else.
  const ajar = (id, seconds = 4) => { const g = gates.find(o => o.id === id); if (g && !g.open) g.ajarFor = seconds; };
  // Walls for the herd and the staff only (crawl holes a person fits through on hands and knees).
  for (const w of P.cowWalls || []) walls2d.push(w);
  const solidAt = (x, y, z, pad = .15) => { for (const b of solids) if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad && y < b.top + pad && y > b.bottom - pad) return true; return false; };
  // The lowest ceiling over a point (Infinity outdoors), and whether a point is under a roof.
  const ceilingAt = (x, z) => { let y = Infinity; for (const c of data.ceilings) if (x > c[0] && x < c[1] && z > c[2] && z < c[3]) y = Math.min(y, c[4]); return y; };
  function indoors(x, z) { return data.interiors.some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3]); }

  function update(time, focus = null) {
    // A loose body that moved since the last frame is noted (stirs): a tube's shadow map near it is drawn again.
    for (const d of dynamic) { const t = d.body.read(), o = d.mesh.position, q = d.mesh.quaternion; if (Math.abs(o.x - t.p[0]) + Math.abs(o.y - t.p[1]) + Math.abs(o.z - t.p[2]) > 2e-4 || Math.abs(q.x - t.q[0]) + Math.abs(q.y - t.q[1]) + Math.abs(q.z - t.q[2]) > 2e-4) stirs.push(t.p[0], t.p[2]); else if (d.inst && d.inst.shown === d.mesh.visible) continue; o.set(t.p[0], t.p[1], t.p[2]); q.set(t.q[0], t.q[1], t.q[2], t.q[3]);
      // A loose prop drawn with its kind (looseSets): its copy follows the body; hidden by the detail culling, it shrinks to nothing where it stands.
      const I = d.inst; if (I) { I.shown = d.mesh.visible; tmp.compose(o, q, I.shown ? ONE : ZERO).multiply(I.local); I.set.im.setMatrixAt(I.i, tmp); I.set.dirty = true; } }
    for (const set of looseSets) if (set.dirty) { set.dirty = false; set.im.instanceMatrix.needsUpdate = true; set.im.computeBoundingSphere(); }
    for (const m of lamps) if (m.flicker) {
      const n = Math.sin(time * 31 + m.phase) * Math.sin(time * 7.3 + m.phase * 2); m.drop = n > .82 - m.flicker * .25 ? .15 : 1;
      m.bulb.material.color.set(m.L.c).multiplyScalar(m.drop);
    }
    if (focus) assignLamps(focus, performance.now());
    for (const s of pool) if (s.lamp) s.light.intensity = s.lamp.base * s.lamp.drop * (s.lamp.flicker ? .92 + .08 * Math.sin(time * 60 + s.lamp.phase) : 1);
    frameNo++;
    // A tube's shadow map is drawn again (every other frame) only while something that moves is under it, and once
    // more after it has gone; the rest of the time the walls, rails and carcasses it shows stand still.
    for (const s of spotPool) if (s.lamp) { s.light.intensity = s.lamp.base * 1.6 * s.lamp.drop;
      if (frameNo % 2 === 0) { const busy = !api.moversNear || api.moversNear(s.light.position.x, s.light.position.z, s.light.distance + 2) || stirred(s.light.position.x, s.light.position.z, s.light.distance + 2); if (busy || s.busy) s.light.shadow.needsUpdate = true; s.busy = busy; } }
    if (frameNo % 2 === 0) stirs.length = 0;
    if (focus) { updateScatter(focus, performance.now()); cullDetails(view ? view.position.x : focus.x, view ? view.position.z : focus.z); }
    const now = performance.now();
    for (const g of gates) {
      const post = g.post, pulled = post.pulled ? Math.min(1, (now - post.pulled) / 260) : 0; post.arm.rotation.x = -.85 + pulled * 1.7;
      if (g.open ? !g.broken && now - g.openedAt < 1000 : g.ajarFor > 0 || g.ajarNow > .001) stirs.push(g.x, g.z);   // a leaf swinging
      if (!g.open && (g.ajarFor > 0 || g.ajarNow > .001)) { const dt = Math.min(.1, Math.max(0, time - (g.ajarAt ?? time))); g.ajarAt = time; g.ajarFor = Math.max(0, (g.ajarFor || 0) - dt); g.ajarNow = Math.max(0, Math.min(1, (g.ajarNow || 0) + (g.ajarFor > 0 ? dt : -dt) * 1.6)); const swing = (g.axis === 'x' ? -g.n[1] : g.n[0]) * 1.3 * g.ajarNow; for (const leaf of g.leaves) leaf.hinge.rotation.y = leaf.rest + swing * leaf.dirn; } else g.ajarAt = time;
      if (!g.open) { const pulse = .65 + .35 * Math.sin(time * 4 + g.x); post.sign.material.color.setRGB(pulse, pulse * .19, pulse * .12); if (post.light) post.light.intensity = 10 + Math.sin(time * 4) * 5; }
      else if (!g.broken) { const k = Math.min(1, (now - g.openedAt) / 900), ease = 1 - (1 - k) * (1 - k), swing = (g.axis === 'x' ? -g.n[1] : g.n[0]) * 1.75;
        for (const leaf of g.leaves) leaf.hinge.rotation.y = leaf.rest + swing * leaf.dirn * ease; }
    }
    if (focus) { const fx = Math.round(focus.x / 2) * 2, fz = Math.round(focus.z / 2) * 2; if (quality >= 3 ? frameNo % 4 === 1 : frameNo % 2 === 1) moon.shadow.needsUpdate = true; if (moon.target.position.x !== fx || moon.target.position.z !== fz) { moon.shadow.needsUpdate = true; moon.target.position.set(fx, 0, fz); moon.position.set(fx + moonOffset.x, moonOffset.y, fz + moonOffset.z); moon.target.updateMatrixWorld(); } }
  }

  // ---- static batching. Everything placed on its own (props, kit, posts, bulbs) that shares a material and stands in
  // the same 40 m tile becomes one mesh in world space: one draw instead of dozens. Small things stop casting shadows.
  // Then the whole static world stops recomputing its matrices every frame (only gates, levers and loose bodies move).
  // What stands inside a building is not seen from far off outside: each thing knows its room (an index into the site's
  // interiors, -1 outdoors), and cullDetails leaves a whole room out while the camera is well away from it.
  const roomAt = (x, z, r = 0) => (data.interiors || []).findIndex(c => x - r > c[0] - .6 && x + r < c[1] + .6 && z - r > c[2] - .6 && z + r < c[3] + .6);
  const moving = new Set([...dynamic.map(d => d.mesh), ...gates.flatMap(g => [...g.leaves.map(l => l.hinge), g.post.group])]);
  const batchStats = { before: 0, after: 0 };
  if (new URLSearchParams(location.search).get('batch') !== '0') {
    const TILE = LITE ? 80 : 40, groups = new Map(), sphere = new THREE.Sphere(), attrKey = g => Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize).join(',');
    for (const top of root.children) {
      if (moving.has(top) || top === assets.site || top.isInstancedMesh) continue;
      top.updateMatrixWorld(true);
      top.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || o.geometry.groups.length > 1 || o.geometry.morphAttributes.position || !o.geometry.attributes.position) return;
        for (let p = o; p; p = p.parent) if (moving.has(p) || !p.visible) return;
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
        if (sphere.radius < .35) o.castShadow = false;
        const k = [o.material.uuid, o.castShadow, o.receiveShadow, attrKey(g), Math.floor(sphere.center.x / TILE), Math.floor(sphere.center.z / TILE), roomAt(sphere.center.x, sphere.center.z)].join('|');
        let l = groups.get(k); if (!l) groups.set(k, l = []); l.push(o); batchStats.before++;
      });
    }
    // A plain float copy of a geometry in world space (quantised and interleaved attributes come out as float).
    const flat = (o) => {
      const src = o.geometry, out = new THREE.BufferGeometry(), m = o.matrixWorld;
      for (const [name, a] of Object.entries(src.attributes)) { const arr = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) arr[i * a.itemSize + c] = a.getComponent(i, c);
        out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize)); }
      let index = src.index ? Array.from(src.index.array) : Array.from({ length: src.attributes.position.count }, (_, i) => i);
      if (m.determinant() < 0) for (let i = 0; i < index.length; i += 3) { const t = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = t; }
      out.setIndex(index); out.applyMatrix4(m); return out;
    };
    for (const list of groups.values()) {
      if (list.length < 2) { batchStats.after++; continue; }
      let merged = null; try { merged = mergeGeometries(list.map(flat), false); } catch (error) { merged = null; }
      if (!merged) { batchStats.after += list.length; continue; }
      merged.computeBoundingSphere(); merged.computeBoundingBox();
      const one = new THREE.Mesh(merged, list[0].material); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; one.name = 'batch'; one.userData.biggest = Math.max(...list.map(o => o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis()));
      root.add(one); for (const o of list) o.removeFromParent(); batchStats.after++;
    }
    // Drop the groups left empty.
    const prune = o => { for (const c of [...o.children]) prune(c); if (o !== root && !o.isMesh && !o.isLight && !o.children.length && !moving.has(o) && o.type === 'Group') o.removeFromParent(); };
    prune(root);
  }
  for (const top of root.children) {
    if (moving.has(top)) continue;
    top.updateMatrixWorld(true); top.traverse(o => { o.matrixAutoUpdate = false; }); top.matrixWorldAutoUpdate = false;
  }
  // Small props placed in instanced groups stop casting shadows too.
  root.traverse(o => { if (o.isInstancedMesh && o.castShadow) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < .35) o.castShadow = false; } });

  // ---- detail culling: a prop drawn on its own is hidden beyond about 90 times its radius (never nearer than 35 m),
  // checked whenever the camera has moved a few metres. Loose props are measured where their body is now.
  const NEAREST = LITE ? 20 : 35, TIMES = LITE ? 42 : 90;
  const details = [], dynHolders = new Map(dynamic.map(d => [d.mesh, d]));
  { const box = new THREE.Box3(), sph = new THREE.Sphere(); root.updateMatrixWorld(true);
    for (const top of root.children) {
      if (top === assets.site || top.isLight || (top.isInstancedMesh && !top.userData.detail)) continue;
      if (top.isInstancedMesh) {   // a tile of copies: how big one copy is decides the reach; measured from the tile's edge
        if (!top.geometry.boundingSphere) top.geometry.computeBoundingSphere(); const e = new THREE.Matrix4().fromArray(top.instanceMatrix.array, 0);
        const reach = Math.max(NEAREST, top.geometry.boundingSphere.radius * e.getMaxScaleOnAxis() * TIMES); if (reach > 300 && roomAt(top.boundingSphere.center.x, top.boundingSphere.center.z, top.boundingSphere.radius * .7) < 0) continue;
        const b = top.boundingSphere; details.push({ o: top, x: b.center.x, z: b.center.z, r2: (reach + b.radius) ** 2, dyn: null, room: roomAt(b.center.x, b.center.z, b.radius * .7) }); continue;
      }
      if (top.name === 'batch') { const b = top.geometry.boundingSphere, B = top.geometry.boundingBox, room = roomAt(b.center.x, b.center.z), reach = Math.max(NEAREST, top.userData.biggest * TIMES);
        const whole = room >= 0 && roomAt(B.min.x, B.min.z) === room && roomAt(B.max.x, B.max.z) === room; if (reach > 300 && !whole) continue; details.push({ o: top, x: b.center.x, z: b.center.z, r2: (reach + b.radius) ** 2, dyn: null, room: whole ? room : -1 }); continue; }
      box.setFromObject(top); if (box.isEmpty()) continue; box.getBoundingSphere(sph);
      const reach = Math.max(NEAREST, sph.radius * TIMES), room = dynHolders.has(top) ? -1 : roomAt(sph.center.x, sph.center.z, sph.radius * .7); if (reach > 300 && room < 0) continue;
      details.push({ o: top, room, x: sph.center.x, y: sph.center.y, z: sph.center.z, r2: reach * reach, dyn: dynHolders.get(top) || null, dx: sph.center.x - top.position.x, dz: sph.center.z - top.position.z });
    } }
  // ---- loose props of one kind share a draw. Thirty crates were thirty draws in the picture and in every shadow map
  // they stood in; now the copies of one model that start in the same 48 m tile are one instanced mesh, each copy
  // following its own physics body (its holder group stays, empty, as the thing the rest of the code moves and hides).
  if (new URLSearchParams(location.search).get('batch') !== '0') {
    const kinds = new Map();
    for (const d of dynamic) { if (!d.mesh.isGroup) continue; let mesh = null, n = 0; d.mesh.updateMatrixWorld(true); d.mesh.traverse(o => { if (o.isMesh) { n++; mesh = o; } });
      if (n !== 1 || mesh.isSkinnedMesh || mesh.isInstancedMesh || Array.isArray(mesh.material) || mesh.geometry.morphAttributes.position) continue;
      const k = [mesh.geometry.uuid, mesh.material.uuid, mesh.castShadow, mesh.receiveShadow, Math.floor(d.home[0] / 48), Math.floor(d.home[2] / 48)].join('|');
      let l = kinds.get(k); if (!l) kinds.set(k, l = []); l.push({ d, mesh }); }
    for (const list of kinds.values()) { if (list.length < 3) continue;
      const first = list[0].mesh, im = new THREE.InstancedMesh(first.geometry, first.material, list.length); im.name = 'loose'; im.castShadow = first.castShadow; im.receiveShadow = first.receiveShadow;
      const set = { im, dirty: true }; looseSets.push(set);
      list.forEach(({ d, mesh }, i) => { d.inst = { set, i, local: new THREE.Matrix4().copy(d.mesh.matrixWorld).invert().multiply(mesh.matrixWorld), shown: null }; im.setMatrixAt(i, mesh.matrixWorld); mesh.removeFromParent(); });
      im.computeBoundingSphere(); im.matrixAutoUpdate = false; root.add(im); im.updateMatrixWorld(true);
    }
    batchStats.loose = looseSets.length;
  }
  // ---- the still world's shadows. Every building part, prop and post that never moves used to be its own draw in every
  // shadow map; their shapes alone (no pictures) are joined here by tile (32 m, 14 m under a roof) and drawn once each. They live on layers
  // only the shadow cameras look at: 1 for all of them, 2 for the ceiling lamps' alone (what stands under a roof never
  // meets the moon). Cut-out materials (wire, leaves) and whatever moves still cast for themselves.
  const LAYER = 1, INDOOR = 2;
  moon.shadow.camera.layers.enable(LAYER); for (const s of spotPool) { s.light.shadow.camera.layers.enable(LAYER); s.light.shadow.camera.layers.enable(INDOOR); }
  if (new URLSearchParams(location.search).get('casters') !== '0') {
    const jobs = new Map(), plain = new Map(), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), ball = new THREE.Sphere();
    const loosely = new Set(looseSets.map(s => s.im));
    const add = (geo, matrix, side) => {
      if (!geo.boundingSphere) geo.computeBoundingSphere(); ball.copy(geo.boundingSphere).applyMatrix4(matrix);
      const inside = ball.radius < 12 && ball.center.y < ceilingAt(ball.center.x, ball.center.z) && roomAt(ball.center.x, ball.center.z) >= 0; if (inside && !SPOTS) return;
      const k = side + '|' + (inside ? INDOOR : LAYER) + '|' + (ball.radius > 40 ? 'all' : Math.floor(ball.center.x / (inside ? 14 : 32)) + ':' + Math.floor(ball.center.z / (inside ? 14 : 32)));
      let j = jobs.get(k); if (!j) jobs.set(k, j = { side, layer: inside ? INDOOR : LAYER, parts: [], verts: 0, count: 0 });
      const I = trimmed(geo, matrix.getMaxScaleOnAxis()); j.parts.push([geo, matrix.clone(), I]); j.verts += geo.attributes.position.count; j.count += I ? I.count : geo.attributes.position.count; };
    // A shadow map's dot is about 4 cm of ground (8 on phones): in the rich shapes, corners closer together than that become
    // one and the triangles between them go. Thin and simple shapes (posts, bars, sheets) are left exactly as they are.
    const plainer = new Map(), GRID = LITE ? .05 : .03;
    const trimmed = (geo, scale) => { const I = geo.index, P = geo.attributes.position; if (!I || I.count < 1500) return I; if (plainer.has(geo)) return plainer.get(geo);
      if (!geo.boundingBox) geo.computeBoundingBox(); const B = geo.boundingBox, w = [B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z], cell = Math.min(GRID / scale, Math.min(...w) / 5), nx = Math.ceil(w[0] / cell) + 2, ny = Math.ceil(w[1] / cell) + 2;
      if (!(cell > 0)) { plainer.set(geo, I); return I; }
      const first = new Map(), to = new Uint32Array(P.count); for (let i = 0; i < P.count; i++) { const k = Math.round((P.getX(i) - B.min.x) / cell) + nx * (Math.round((P.getY(i) - B.min.y) / cell) + ny * Math.round((P.getZ(i) - B.min.z) / cell)); let f = first.get(k); if (f === undefined) first.set(k, f = i); to[i] = f; }
      const out = []; for (let i = 0; i < I.count; i += 3) { const a = to[I.getX(i)], b = to[I.getX(i + 1)], c = to[I.getX(i + 2)]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
      const r = { count: out.length, getX: i => out[i] }; plainer.set(geo, r); return r; };
    const still = o => { for (let p = o; p && p !== root; p = p.parent) if (moving.has(p) || p.userData.hidden) return false; return true; };
    root.traverse(o => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || loosely.has(o) || Array.isArray(o.material) || o.material.alphaTest > 0 || o.material.transparent || o.material.positionNode || !still(o)) return;
      if (o.isInstancedMesh) { if (scatterSets.some(s => s.im === o)) return; for (let i = 0; i < o.count; i++) add(o.geometry, m4.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld), o.material.side); } else add(o.geometry, o.matrixWorld, o.material.side);
      o.castShadow = false; });
    for (const j of jobs.values()) {
      const pos = new Float32Array(j.verts * 3), index = new Uint32Array(j.count); let at = 0, n = 0;
      for (const [geo, matrix, I] of j.parts) { const P = geo.attributes.position, flip = matrix.determinant() < 0, from = n, total = I ? I.count : P.count;
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(matrix); pos[(at + i) * 3] = v.x; pos[(at + i) * 3 + 1] = v.y; pos[(at + i) * 3 + 2] = v.z; }
        for (let i = 0; i < total; i++) index[n++] = at + (I ? I.getX(i) : i);
        if (flip) for (let i = from; i < n; i += 3) { const t = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = t; }
        at += P.count; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeBoundingSphere();
      if (!plain.has(j.side)) plain.set(j.side, new THREE.MeshBasicMaterial({ side: j.side }));
      const one = new THREE.Mesh(g, plain.get(j.side)); one.name = 'casters'; one.castShadow = true; one.receiveShadow = false; one.matrixAutoUpdate = false; one.matrixWorldAutoUpdate = false; one.layers.set(j.layer); root.add(one);
    }
    batchStats.casters = jobs.size; batchStats.casterTriangles = [...jobs.values()].reduce((n, j) => n + j.count / 3, 0);
  }
  // Whatever stands still says so: the renderer then does not write its place, light and motion afresh every frame (steady, below).
  for (const top of root.children) if (!moving.has(top) && !looseSets.some(s => s.im === top) && !scatterSets.some(s => s.im === top)) top.traverse(o => { if (!o.isMesh) return; o.userData.still = true; const m = o.material; if (m.isMeshStandardMaterial && !m.isNodeMaterial) o.static = true; });   // static: nothing about it is compared either (lamps' bulbs flicker, so theirs are)
  let detailAt = { x: 1e9, z: 1e9 };
  function cullDetails(cx, cz) {
    if (Math.hypot(cx - detailAt.x, cz - detailAt.z) < 3) return; detailAt = { x: cx, z: cz };
    const ROOM = LITE ? 26 : 60, shut = (data.interiors || []).map(c => Math.hypot(Math.max(c[0] - cx, 0, cx - c[1]), Math.max(c[2] - cz, 0, cz - c[3])) > ROOM);
    for (const d of details) { if (d.room >= 0 && shut[d.room]) { d.o.visible = false; continue; } const x = d.dyn ? d.o.position.x + d.dx : d.x, z = d.dyn ? d.o.position.z + d.dz : d.z, ex = x - cx, ez = z - cz; d.o.visible = ex * ex + ez * ez < d.r2 && !d.o.userData.hidden; }
  }
  batchStats.details = details.length;

  // The cloud layer: one slice of the texture per frame (the first time all of it).
  function renderSky(renderer) {
    if (!clouds) return;
    const slices = clouds.primed ? 1 : CLOUD_SLICES, h = CLOUD_H / CLOUD_SLICES, before = renderer.getRenderTarget(), clear = renderer.autoClear;
    renderer.setRenderTarget(clouds.target); renderer.autoClear = false;   // a slice at a time: the rest of the texture is kept
    for (let k = 0; k < slices; k++) { const s = clouds.slice; clouds.slice = (s + 1) % CLOUD_SLICES;
      clouds.target.scissor.set(0, s * h, CLOUD_W, h); clouds.target.scissorTest = true; clouds.quad.render(renderer); }
    clouds.target.scissorTest = false; renderer.autoClear = clear; renderer.setRenderTarget(before); clouds.primed = true;
  }

  firstLoose = dynamic.length; for (const d of dynamic) { const t = d.body.read(); d.home = [...t.p]; d.homeQ = [...t.q]; }
  const api = {
    renderSky, setCamera(cam) { view = cam; }, batchStats, Frustum: THREE.Frustum, Matrix4: THREE.Matrix4,   /* the last two for audits in the console */
    groundMask, sheets, heightAt, fence: groundFence, ceilingsList: data.ceilings || [], root, mat, blocked, walk, update, gateBroken, openGate, reset, gates, gateAt, gateNear, leverNear, onGate: fn => gateListeners.push(fn), pens: P.pens || [], solids, solidAt, sightBlocked, lineBlocked, blockedButGates, ajar, ceilingAt, indoors, walls2d, dynamic, loose, looseModel, place,
    grips: data.grips || [], hay: data.hay || [], roofSteps: data.roofSteps || [],
    inHay: (x, z) => (data.hay || []).some(h => Math.hypot(x - h[0], z - h[1]) < h[2] * .85),
    bushes: [], inBush(x, z) { return this.bushes.find(b => Math.hypot(x - b.x, z - b.z) < b.r * .85) || null; },
    inCover: (x, z) => (P.cover || []).some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3]),
    gatePost: P.lever, spawn: P.spawn, cowSpawn: P.cowSpawn, exit: P.exit, gateZ: P.gateZ, bounds: P.bounds, pen: P.pen, escape: P.escape, truckStart: P.truckStart, patrols: P.patrols,
  };
  return api;
}
