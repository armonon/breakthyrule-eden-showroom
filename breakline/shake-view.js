// SHAKE IT UP: how the breakable building looks (shake-world.js has what it is): an old brick tower in daylight, lamplit
// inside, with the baths open to the sky on top and the steel of the storeys to come standing over them.
//
// The cells are drawn in blocks of 18 x 17 columns and one storey: only faces with air in front, four corners each, in one
// material that wears photographs of real surfaces (shake-skin.js). Where something has broken, the corners round it are
// pushed about (the same corner the same way every time, so nothing gaps) and the raw inside shows. Each corner knows how
// tucked in it is (soft shadow) and each face which of its sides are outer edges (worn). A block that changed is made
// again, a few milliseconds a frame at most.
//
// Light without lights: a 3D picture of the building's air holds how much lamplight (colour) and open sky (alpha) reaches
// each half metre, worked out by rays and by spreading through the cells, so day falls through a hole the moment there is
// one and a lamp dies with its ceiling. The sun is the scene's own, with its shadow. The storey you are on is copied into
// atmos.js's probes, so people, guns and chunks stand in the same light. What shines mirrors its own storey (four small
// pictures taken once). Water: a sheet a pool, that sinks as the pool drains, rings where people wade, runs out of holes.
//
// root.shake (used by shake-feel.js): update(dt, now) · falling(group) · landed(group) · lampAt(x, y, z) · splash(x, z, how) · stats()
import { BOUNDS, BAY_X, TEAM, disposeTree } from './arena.js?v=c80dc72931a2';
import { S, V, NX, NZ, PITCH, MATERIALS } from './shake-world.js?v=c80dc72931a2';
import { SKINS, WINDOW, STONE, COBBLE, IRON, COMMON, loadSkin, dropSkin, skinTexture, blankSkin, wearSkin, wearLight } from './shake-skin.js?v=c80dc72931a2';
import { setProbes, sampleProbes } from './atmos.js?v=c80dc72931a2';

const BX = 18, BZ = 17, BY = 24;
const LAMP_R = 8;
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 - .5; };
// Each face: outward step, and its four corners (counter-clockwise from outside) as cell offsets.
const FACES = [
  [1, 0, 0, [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [-1, 0, 0, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

// What the map fetches before it can look right (PLAY waits): the surfaces, the sky, a few real things for the walls.
const PROPS = { basin: 'old-white-painted-washbasin-v001', radiator: 'worn-iron-radiator-v001', cabinet: 'worn-white-painted-medicine-cabinet-v001', pipe: 'worn-iron-drainpipe-v001' };
const isPhone = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const got = { skin: null, sky: null, props: {} };
export async function loadShake() {
  const T = window.THREE, say = what => e => console.warn('[breakline] ' + what + ' did not load', e);
  await Promise.all([
    loadSkin(isPhone()).then(p => { got.skin = p; }).catch(say('surfaces')),
    got.sky ? null : new T.TextureLoader().loadAsync('/assets/eden-photo/sky-4k.webp').then(t => { t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; got.sky = t; }).catch(say('sky')),
    ...Object.entries(PROPS).map(([k, f]) => got.props[k] ? null : new window.ShowroomGLTFLoader().loadAsync(`/assets/world-props/${f}.glb`).then(g => { got.props[k] = g.scene; }).catch(say(k))),
  ]);
}

export function buildShake(scene, L) {
  const THREE = window.THREE, W = L.world, { NY } = W, root = new THREE.Group(); root.name = 'Shake It Up'; scene.add(root);
  const TOP = L.floors[L.floors.length - 1], WALL = TOP + 5;   // the top floor, and how high the outer walls go
  const merge = window.ShowroomBufferGeometryUtils.mergeGeometries;
  const phone = isPhone(), cx = window.breaklineCtx || {};

  // ---------------------------------------------------------------- the light in the air
  const LX = NX, LY = Math.ceil(NY / 2), LZ = NZ, sum = new Float32Array(LX * LY * LZ * 3), bytes = new Uint8Array(LX * LY * LZ * 4);
  const lightTex = new THREE.Data3DTexture(bytes, LX, LY, LZ); lightTex.format = THREE.RGBAFormat; lightTex.type = THREE.UnsignedByteType; lightTex.minFilter = lightTex.magFilter = THREE.LinearFilter; lightTex.unpackAlignment = 1; lightTex.needsUpdate = true;
  const FULL = 4;   // a byte of 255 stands for this much light
  const lamps = L.lamps.map(l => { const c = new THREE.Color(l.color).lerp(new THREE.Color(1, .93, .82), .45); const hangs = l.y % PITCH > 4 || l.y < 3; return { ...l, r: c.r * l.power, g: c.g * l.power, b: c.b * l.power, hangs, reach: null, stale: true, lit: 0,
    hold: hangs ? hold(l.x, l.y, l.z, 1) : hold(l.x, l.y, l.z, -1) }; });
  function hold(x, y, z, way) { const i = Math.floor((x - BOUNDS.minX) / S), j = Math.floor((z - BOUNDS.minZ) / S); for (let k = Math.floor(y / V); k >= 0 && k < NY; k += way) if (W.mat[W.at(i, j, k)]) return W.at(i, j, k); return -1; }
  // Is the air clear from a lamp to here? Half metre steps are enough for light.
  function clear(x0, y0, z0, x1, y1, z1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = Math.ceil(Math.max(Math.abs(dx) / S, Math.abs(dz) / S, Math.abs(dy) / V)); if (n < 2) return true;
    for (let q = 1; q < n; q++) { const t = q / n, i = Math.floor((x0 + dx * t - BOUNDS.minX) / S), j = Math.floor((z0 + dz * t - BOUNDS.minZ) / S), k = Math.floor((y0 + dy * t) / V); if (i < 0 || j < 0 || i >= NX || j >= NZ || k < 0 || k >= NY) continue; if (W.mat[(j * NX + i) * NY + k]) return false; }
    return true;
  }
  let lightMoved = true;
  const pane = (v, w) => { const f = ((v + 54) / w) % 1; return f > .24 && f < .76; };   // where along a wall its windows are
  function lightLamp(l) {
    l.stale = false; const on = l.hold < 0 || W.mat[l.hold] ? 1 : 0, i0 = Math.max(0, Math.floor((l.x - LAMP_R - BOUNDS.minX) / S)), i1 = Math.min(LX - 1, Math.floor((l.x + LAMP_R - BOUNDS.minX) / S)), j0 = Math.max(0, Math.floor((l.z - LAMP_R - BOUNDS.minZ) / S)), j1 = Math.min(LZ - 1, Math.floor((l.z + LAMP_R - BOUNDS.minZ) / S)), k0 = Math.max(0, Math.floor((l.y - 6.5) / .5)), k1 = Math.min(LY - 1, Math.floor((l.y + 5) / .5));
    l.reach ??= new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1)); let n = 0;
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++, n++) {
      const x = BOUNDS.minX + (i + .5) * S, y = (k + .5) * .5, z = BOUNDS.minZ + (j + .5) * S, d = Math.hypot(x - l.x, y - l.y, z - l.z); let v = 0;
      if (on && d < LAMP_R) { const f = 1 - d / LAMP_R, solid = W.mat[W.at(i, j, Math.min(NY - 1, k * 2))] && W.mat[W.at(i, j, Math.min(NY - 1, k * 2 + 1))]; if (!solid) v = f * (clear(l.x, l.y, l.z, x, y, z) ? f * 5.6 * (l.y - y > -.2 ? 1 : .22 + .1 * Math.hypot(x - l.x, z - l.z) / LAMP_R) / (1 + d * d * .14) : .32 * f); }   // the shade throws it down; what is out of its sight gets the room's share
      const was = l.reach[n]; if (was === v) continue; l.reach[n] = v; const o = (j * LY + k) * LX + i, q = v - was; sum[o * 3] += q * l.r; sum[o * 3 + 1] += q * l.g; sum[o * 3 + 2] += q * l.b;
      for (let a = 0; a < 3; a++) bytes[o * 4 + a] = Math.max(0, Math.min(255, sum[o * 3 + a] / FULL * 255));
    }
    l.lit = on; lightMoved = true;
  }
  const lampAt = (x, y, z) => { const i = Math.floor((x - BOUNDS.minX) / S), j = Math.floor((z - BOUNDS.minZ) / S), k = Math.floor(y / .5); if (i < 0 || j < 0 || k < 0 || i >= LX || j >= LZ || k >= LY) return [0, 0, 0]; const o = ((j * LY + k) * LX + i) * 3; return [sum[o], sum[o + 1], sum[o + 2]]; };

  // The open sky in the air: straight down it falls as it is, round corners it loses an eighth every half metre. Windows let
  // some in at the walls. A cell that breaks lets more in and the change spreads from there; only a rebuilt house starts again.
  const shut = o => { const j = (o / (LX * LY)) | 0, r = o - j * LX * LY, k = (r / LX) | 0, i = r % LX, n = W.at(i, j, Math.min(NY - 1, k * 2)); return W.mat[n] && (k * 2 + 1 >= NY || W.mat[n + 1]); };
  const NO = LX * LY * LZ, ring = new Int32Array(NO + 1), queued = new Uint8Array(NO); let head = 0, tail = 0, skyAll = true;
  const askSky = o => { if (!queued[o]) { queued[o] = 1; ring[tail] = o; tail = (tail + 1) % (NO + 1); } }, sky8 = (o, v) => { if (v > bytes[o * 4 + 3]) { bytes[o * 4 + 3] = v; askSky(o); lightMoved = true; } };
  function spreadSky(most = Infinity) {
    for (let n = 0; head !== tail && n < most; n++) {
      const o = ring[head]; head = (head + 1) % (NO + 1); queued[o] = 0; const v = bytes[o * 4 + 3]; if (v < 6) continue; const j = (o / (LX * LY)) | 0, r = o - j * LX * LY, k = (r / LX) | 0, i = r % LX, w = v * .875 | 0;
      if (k && !shut(o - LX)) sky8(o - LX, v === 255 ? 255 : w); if (k < LY - 1 && !shut(o + LX)) sky8(o + LX, w); if (i && !shut(o - 1)) sky8(o - 1, w); if (i < LX - 1 && !shut(o + 1)) sky8(o + 1, w); if (j && !shut(o - LX * LY)) sky8(o - LX * LY, w); if (j < LZ - 1 && !shut(o + LX * LY)) sky8(o + LX * LY, w);
    }
  }
  function wholeSky() {
    skyAll = false; for (let o = 0; o < NO; o++) bytes[o * 4 + 3] = 0; for (let j = 0; j < LZ; j++) for (let i = 0; i < LX; i++) sky8((j * LY + LY - 1) * LX + i, 255);
    for (const y of L.floors) for (let k = Math.floor((y + 1.4) / .5); k < (y + 4.4) / .5; k++) { for (let i = 0; i < LX; i++) if (pane(BOUNDS.minX + (i + .5) * S, 4.5)) for (const j of [0, LZ - 1]) { const o = (j * LY + k) * LX + i; if (!shut(o)) sky8(o, 150); } for (let j = 0; j < LZ; j++) if (pane(BOUNDS.minZ + (j + .5) * S, 4.25)) for (const i of [0, LX - 1]) { const o = (j * LY + k) * LX + i; if (!shut(o)) sky8(o, 150); } }
    spreadSky(); lightMoved = true;
  }

  // ---------------------------------------------------------------- one material for everything that breaks
  const box = { x: BOUNDS.minX, z: BOUNDS.minZ, w: LX * S, h: LY * .5, d: LZ * S }, blank = blankSkin(THREE), pools = L.pools;
  const uni = { uLamps: { value: lightTex }, uLampK: { value: FULL }, uTime: { value: 0 }, uSkinD: { value: blank.d }, uSkinN: { value: blank.n }, uMean: { value: blank.mean }, uEnvK: { value: 0 }, uPools: { value: Array.from({ length: 4 }, (_, i) => { const p = pools[i]; return p ? new THREE.Vector4(p.x0 + .46, p.x1 - .46, p.z0 + .46, p.z1 - .46) : new THREE.Vector4(9e3, 9e3, 9e3, 9e3); }) }, uLevels: { value: new THREE.Vector4() } };
  const mat = wearSkin(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), uni, box, phone);

  // ---------------------------------------------------------------- cells into faces
  // One index list for every block: faces are always four corners.
  let index = null, indexed = 0; const quadIndex = n => { if (n > indexed) { indexed = Math.max(4096, Math.ceil(n * 1.5)); const a = new Uint32Array(indexed * 6); for (let q = 0; q < indexed; q++) a.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6); index = new THREE.BufferAttribute(a, 1); } return index; };
  let cap = 12000, sp = new Float32Array(cap * 12), sn = new Int8Array(cap * 16), sc = new Uint8Array(cap * 16), sl = new Uint8Array(cap * 16), n = 0;
  // Colours go up as sRGB (squared again in the shader), so dark ones keep their steps.
  const bytes3 = h => [h >> 16 & 255, h >> 8 & 255, h & 255], colours = SKINS.map(s => s && { skin: bytes3(s.color), core: bytes3(s.core) });
  // A face's own two directions, as the shader reads them, by face: offsets [i, j, k] of the step along u and along v.
  const ALONG = FACES.map(F => F[1] ? [[1, 0, 0], [0, 1, 0]] : F[0] ? [[0, 1, 0], [0, 0, 1]] : [[1, 0, 0], [0, 0, 1]]);
  const SOFT = [108, 158, 206, 255], ao = [255, 255, 255, 255]; void MATERIALS;
  const inside = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < NX && j < NZ && k < NY;
  // A corner is pushed about if any of the eight cells round it has broken.
  const corner = [0, 0, 0];
  function push(i, j, k) {
    corner[0] = BOUNDS.minX + i * S; corner[1] = k * V; corner[2] = BOUNDS.minZ + j * S; let raw = false;
    for (let b = -1; b <= 0 && !raw; b++) for (let a = -1; a <= 0 && !raw; a++) for (let c = -1; c <= 0; c++) if (inside(i + a, j + b, k + c) && W.dead[W.at(i + a, j + b, k + c)]) { raw = true; break; }
    if (raw) { if (i > 0 && i < NX) corner[0] += hash(i, j, k) * .3; if (k > 0) corner[1] += hash(k, i, j + 9) * .12; if (j > 0 && j < NZ) corner[2] += hash(j + 5, k, i) * .3; }
    return raw;
  }
  function face(i, j, k, f, m, solid = W.solidAt) {
    if (n >= cap) { cap *= 2; const g = (a, T, l) => { const b = new T(l); b.set(a); return b; }; sp = g(sp, Float32Array, cap * 12); sn = g(sn, Int8Array, cap * 16); sc = g(sc, Uint8Array, cap * 16); sl = g(sl, Uint8Array, cap * 16); }
    const F = FACES[f], c = colours[m], ii = i + F[0], jj = j + F[2], kk = k + F[1], raw = m === 11 || (inside(ii, jj, kk) && W.dead[W.at(ii, jj, kk)] === 1), q = raw ? c.core : c.skin, id = W.at(i, j, k);
    const hurt = MATERIALS[m].hp === Infinity || !W.hp[id] ? 0 : Math.max(0, 1 - Math.ceil(W.hp[id] / MATERIALS[m].hp * 4) / 4);
    // Which sides end in the open, and how shut in each corner is.
    const [U, Y] = ALONG[f], um = solid(ii - U[0], jj - U[1], kk - U[2]), up = solid(ii + U[0], jj + U[1], kk + U[2]), ym = solid(ii - Y[0], jj - Y[1], kk - Y[2]), yp = solid(ii + Y[0], jj + Y[1], kk + Y[2]);
    const edges = (!um && !solid(i - U[0], j - U[1], k - U[2]) ? 1 : 0) | (!up && !solid(i + U[0], j + U[1], k + U[2]) ? 2 : 0) | (!ym && !solid(i - Y[0], j - Y[1], k - Y[2]) ? 4 : 0) | (!yp && !solid(i + Y[0], j + Y[1], k + Y[2]) ? 8 : 0);
    for (let v = 0; v < 4; v++) { const o = F[3][v], a = (F[0] ? o[2] : o[0]) ? 1 : -1, b = (F[1] ? o[2] : o[1]) ? 1 : -1, s1 = a > 0 ? up : um, s2 = b > 0 ? yp : ym; ao[v] = SOFT[s1 && s2 ? 0 : 3 - (s1 ? 1 : 0) - (s2 ? 1 : 0) - (solid(ii + a * U[0] + b * Y[0], jj + a * U[1] + b * Y[1], kk + a * U[2] + b * Y[2]) ? 1 : 0)]; }
    const turn = ao[0] + ao[2] < ao[1] + ao[3] ? 1 : 0;
    for (let v = 0; v < 4; v++) { const g = (v + turn) & 3, o = F[3][g], w = n * 4 + v; push(i + o[0], j + o[2], k + o[1]); sp[w * 3] = corner[0]; sp[w * 3 + 1] = corner[1]; sp[w * 3 + 2] = corner[2]; sn[w * 4] = F[0] * 127; sn[w * 4 + 1] = F[1] * 127; sn[w * 4 + 2] = F[2] * 127;
      sc[w * 4] = q[0]; sc[w * 4 + 1] = q[1]; sc[w * 4 + 2] = q[2]; sc[w * 4 + 3] = ao[g]; sl[w * 4] = m; sl[w * 4 + 1] = hurt * 4; sl[w * 4 + 2] = edges; sl[w * 4 + 3] = raw && m !== 11 ? 1 : 0; }
    n++;
  }
  function upload(g) {
    const need = n * 4; if (!g.attributes.position || g.attributes.position.count < need) {
      if (g.attributes.position) g.dispose(); const room = Math.max(256, Math.ceil(n * 1.35)) * 4;
      for (const [name, A, size, norm] of [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['color', Uint8Array, 4, true], ['aLook', Uint8Array, 4]]) { const a = new THREE.BufferAttribute(new A(room * size), size, !!norm); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
    }
    for (const [name, a, size] of [['position', sp, 3], ['normal', sn, 4], ['color', sc, 4], ['aLook', sl, 4]]) { const t = g.attributes[name]; t.array.set(a.subarray(0, need * size)); t.clearUpdateRanges(); t.addUpdateRange(0, need * size); t.needsUpdate = true; }
    g.setIndex(quadIndex(n)); g.setDrawRange(0, n * 6);
  }
  const blocks = [], MX = Math.ceil(NX / BX), MZ = Math.ceil(NZ / BZ), MY = Math.ceil(NY / BY), stale = new Set();
  for (let c = 0; c < MY; c++) for (let b = 0; b < MZ; b++) for (let a = 0; a < MX; a++) {
    const g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = `cells ${a} ${b} ${c}`;
    g.boundingBox = new THREE.Box3(new THREE.Vector3(BOUNDS.minX + a * BX * S, c * BY * V, BOUNDS.minZ + b * BZ * S), new THREE.Vector3(BOUNDS.minX + (a + 1) * BX * S, (c + 1) * BY * V, BOUNDS.minZ + (b + 1) * BZ * S)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += .5;
    root.add(m); blocks.push({ m, a, b, c });
  }
  function make(e) {
    const B = blocks[e]; n = 0;
    for (let j = B.b * BZ, je = Math.min(NZ, j + BZ); j < je; j++) for (let i = B.a * BX, ie = Math.min(NX, i + BX); i < ie; i++) for (let k = B.c * BY, ke = Math.min(NY, k + BY); k < ke; k++) {
      const m = W.mat[W.at(i, j, k)]; if (!m) continue;
      for (let f = 0; f < 6; f++) { const F = FACES[f]; if (!W.solidAt(i + F[0], j + F[2], k + F[1])) face(i, j, k, f, m); }
    }
    B.m.visible = n > 0; upload(B.m.geometry);
  }
  W.tell = (i, j, k) => {
    for (const c of new Set([k - 1, k, k + 1].map(v => v / BY | 0))) for (const b of new Set([j - 1, j, j + 1].map(v => v / BZ | 0))) for (const a of new Set([i - 1, i, i + 1].map(v => v / BX | 0))) if (a < MX && b < MZ && c < MY) stale.add((c * MZ + b) * MX + a);
    const x = BOUNDS.minX + i * S, z = BOUNDS.minZ + j * S; for (const l of lamps) if (!l.stale && Math.abs(l.x - x) < LAMP_R && Math.abs(l.z - z) < LAMP_R) l.stale = true;
    if (W.mat[W.at(i, j, k)]) return; { const o = (j * LY + (k >> 1)) * LX + i; if (!shut(o)) { for (const d of [-1, 1, -LX, LX, -LX * LY, LX * LY]) if (o + d >= 0 && o + d < NO && bytes[(o + d) * 4 + 3]) askSky(o + d); } }
  };
  for (let e = 0; e < blocks.length; e++) make(e); for (const l of lamps) lightLamp(l); wholeSky();

  // ---------------------------------------------------------------- pieces on their way down
  const fallers = new Map();
  function falling(g) {
    const has = new Set(); for (let a = 0; a < g.cells.length; a += 2) has.add(g.cells[a]); n = 0; const of = (i, j, k) => inside(i, j, k) && has.has(W.at(i, j, k));
    for (let a = 0; a < g.cells.length; a += 2) { const id = g.cells[a], m = g.cells[a + 1], c = (id / NY) | 0, i = c % NX, j = (c / NX) | 0, k = id % NY; for (let f = 0; f < 6; f++) { const F = FACES[f], ii = i + F[0], jj = j + F[2], kk = k + F[1]; if (!of(ii, jj, kk)) face(i, j, k, f, m, of); } }
    const geo = new THREE.BufferGeometry(); upload(geo); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
    const pivot = new THREE.Group(); pivot.position.set(g.x, 0, g.z); m.position.set(-g.x, 0, -g.z); pivot.add(m); root.add(pivot); fallers.set(g, { pivot, m, tilt: [hash(g.id, 1, 2) * .16, hash(g.id, 3, 4) * .16] });
  }
  function landed(g) { const f = fallers.get(g); if (!f) return; root.remove(f.pivot); f.m.geometry.setIndex(null); f.m.geometry.dispose(); fallers.delete(g); }

  // ---------------------------------------------------------------- what never breaks: the ground, the walls round it, the sky
  const texture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // Fixed pieces in the building's own material, as quads: ground, walls with their windows, the steel above.
  function still() {
    const pos = [], nor = [], col = [], look = [], idx = [];
    const quad = (p, normal, m, shade = [1, 1, 1, 1], edges = 0) => {
      const b = pos.length / 3, c = colours[m].skin, [A, B, C] = p, n = [0, 1, 2].map(a => { const u = (a + 1) % 3, v = (a + 2) % 3; return (B[u] - A[u]) * (C[v] - A[v]) - (B[v] - A[v]) * (C[u] - A[u]); }), flip = n[0] * normal[0] + n[1] * normal[1] + n[2] * normal[2] < 0;
      p.forEach((q, i) => { pos.push(...q); nor.push(normal[0] * 127, normal[1] * 127, normal[2] * 127, 0); col.push(...c, shade[i] * 255 | 0); look.push(m, 0, edges, 0); });
      idx.push(...(flip ? [b, b + 2, b + 1, b, b + 3, b + 2] : [b, b + 1, b + 2, b, b + 2, b + 3]));
    };
    const solid = (x0, x1, y0, y1, z0, z1, m) => { for (const [x, X] of [[x0, -1], [x1, 1]]) quad([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [X, 0, 0], m); for (const [y, Y] of [[y0, -1], [y1, 1]]) quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, Y, 0], m); for (const [z, Z] of [[z0, -1], [z1, 1]]) quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, Z], m); };
    const mesh = name => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setAttribute('aLook', new THREE.BufferAttribute(new Uint8Array(look), 4)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); return m; };
    return { quad, solid, mesh };
  }
  { const g = still(); for (let x = -99; x < 99; x += 9) for (let z = -85; z < 85; z += 8.5) g.quad([[x, 0, z], [x + 9, 0, z], [x + 9, 0, z + 8.5], [x, 0, z + 8.5]], [0, 1, 0], COBBLE); g.mesh('ground'); }
  // The four outer walls: brick on the street, paint in the store, paper in the hotel, tile in the baths; tall windows set
  // back in stone, and pilasters between them that stand out by a hand (what a body bumps into stays the flat wall).
  const DRESS = [5, 6, 16, 18];
  function outer(width, bay, to, face_, name) {   // to(a, y, d): along the wall, up, and outwards from its face
    const g = still(), q = (a0, a1, y0, y1, d, m, sh) => g.quad([to(a0, y0, d), to(a1, y0, d), to(a1, y1, d), to(a0, y1, d)], face_, m, sh), side = (a, y0, y1, d0, d1, dir, m, s0 = 1, s1 = .5) => g.quad([to(a, y0, d0), to(a, y1, d0), to(a, y1, d1), to(a, y0, d1)], dir, m, [s0, s0, s1, s1]), flat_ = (a0, a1, y, d0, d1, up, m, s0 = 1, s1 = .5) => g.quad([to(a0, y, d0), to(a1, y, d0), to(a1, y, d1), to(a0, y, d1)], [0, up, 0], m, [s0, s0, s1, s1]);
    const p0 = to(0, 0, 0), p1 = to(1, 0, 0), A = [0, 1, 2].map(i => p1[i] - p0[i]), nA = A.map(v => -v);
    const slab = (a0, a1, y0, y1, out, m) => { q(a0, a1, y0, y1, -out, m); side(a0, y0, y1, -out, 0, nA, m); side(a1, y0, y1, -out, 0, A, m); flat_(a0, a1, y1, -out, 0, 1, m); flat_(a0, a1, y0, -out, 0, -1, m); };
    const bars = (a0, a1, y0, y1, m) => { q(a0, a1, y0, y1, .2, m); side(a0, y0, y1, .2, .27, nA, m); side(a1, y0, y1, .2, .27, A, m); flat_(a0, a1, y1, .2, .27, 1, m); flat_(a0, a1, y0, .2, .27, -1, m); };
    for (let s = 0; s < L.floors.length; s++) {
      const y = L.floors[s], m = DRESS[s % 4], top = y + 5.5;
      for (let b = 0; b < Math.round(width / bay); b++) {
        const a0 = -width / 2 + b * bay, a1 = a0 + bay, w0 = a0 + bay / 2 - 1.15, w1 = w0 + 2.3, sill = y + 1.2, head = y + 4.6;
        for (const [l, r] of [[a0, w0], [w0, w1], [w1, a1]]) { q(l, r, y, y + .5, 0, m, [.55, .55, .95, .95]); q(l, r, y + .5, sill, 0, m, [.95, .95, 1, 1]); q(l, r, head, top - .4, 0, m); q(l, r, top - .4, top, 0, m, [1, 1, .6, .6]); if (l !== w0) q(l, r, sill, head, 0, m); }
        q(a0, a1, top, y + 6, 0, STONE);                                                              // the edge of the floor
        side(w0, sill, head, 0, .27, A, STONE); side(w1, sill, head, 0, .27, nA, STONE); flat_(w0, w1, sill, 0, .27, 1, STONE); flat_(w0, w1, head, 0, .27, -1, STONE); slab(w0 - .12, w1 + .12, sill - .14, sill, .05, STONE); slab(w0 - .15, w1 + .15, head, head + .22, .03, STONE);
        q(w0, w1, sill, head, .26, WINDOW); for (const k of [0, 1, 2, 3]) bars(w0 + k * 2.24 / 3, w0 + k * 2.24 / 3 + .06, sill, head, IRON); for (const k of [0, 1, 2, 3, 4]) bars(w0, w1, sill + k * 3.34 / 4, sill + k * 3.34 / 4 + .06, IRON);
        slab(a0 - .28, a0 + .28, y, top, .07, s === 0 ? STONE : s === 3 ? 18 : 2);
      }
      slab(-width / 2, width / 2, y, y + .22, .04, s === 3 ? 14 : s === 0 ? STONE : 12); slab(-width / 2, width / 2, top - .3, top, .1, 2);
    }
    // Outside, seen from the menu: brick with the same windows, and a band of stone at each floor.
    const o = (a0, a1, y0, y1, d, m) => g.quad([to(a0, y0, d), to(a1, y0, d), to(a1, y1, d), to(a0, y1, d)], face_.map(v => -v), m), D = .8;
    for (const y of L.floors) for (let b = 0; b < Math.round(width / bay); b++) { const a0 = -width / 2 + b * bay, a1 = a0 + bay, w0 = a0 + bay / 2 - 1.15, w1 = w0 + 2.3, sill = y + 1.2, head = y + 4.6; o(a0, a1, y, sill, D, 5); o(a0, a1, head, y + 6, D, 5); o(a0, w0, sill, head, D, 5); o(w1, a1, sill, head, D, 5); o(w0, w1, sill, head, D - .3, IRON); side(w0, sill, head, D - .3, D, A, STONE); side(w1, sill, head, D - .3, D, nA, STONE); flat_(w0, w1, sill, D - .3, D, 1, STONE); flat_(w0, w1, head, D - .3, D, -1, STONE); o(w0 - .2, w1 + .2, head, head + .35, D + .04, STONE); o(w0 - .2, w1 + .2, sill - .2, sill, D + .06, STONE); for (const k of [0, 1, 2]) for (const q of [0, 1, 2, 3]) o(w0 + .08 + k * .75, w0 + .72 + k * .75, sill + .08 + q * .84, sill + .82 + q * .84, D - .29, 10); }
    for (const y of L.floors) o(-width / 2 - .8, width / 2 + .8, y + 5.5, y + 6, D + .05, STONE);
    slab(-width / 2, width / 2, WALL, WALL + .35, .12, STONE); flat_(-width / 2, width / 2, WALL + .35, 0, .8, 1, STONE); return g.mesh(name);
  }
  outer(54, 4.5, (a, y, d) => [a, y, -17 - d], [0, 0, 1], 'wall n'); outer(54, 4.5, (a, y, d) => [-a, y, 17 + d], [0, 0, -1], 'wall s'); outer(34, 4.25, (a, y, d) => [-27 - d, y, -a], [1, 0, 0], 'wall w'); outer(34, 4.25, (a, y, d) => [27 + d, y, a], [-1, 0, 0], 'wall e');
  // The storeys still to come stand over the baths as bare steel.
  { const g = still(), b = (x, y, z, w, h, d) => g.solid(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, IRON), up = 36 - WALL, mid = (36 + WALL) / 2;
    const post = (x, z) => { b(x, mid, z, .09, up, .4); b(x - .2, mid, z, .05, up, .4); b(x + .2, mid, z, .05, up, .4); }; for (const x of [-27, -13.5, 0, 13.5, 27]) for (const z of [-17.3, 17.3]) post(x, z); for (const z of [-5.7, 5.7]) for (const x of [-27.3, 27.3]) post(x, z);
    for (let s = L.floors.length; s < 6; s++) { const y = s * PITCH; for (const z of [-17.3, 17.3]) { b(0, y, z, 54.6, .4, .08); b(0, y - .2, z, 54.6, .05, .34); b(0, y + .2, z, 54.6, .05, .34); } for (const x of [-27.3, 27.3]) { b(x, y, 0, .08, .4, 34.6); b(x, y - .2, 0, .34, .05, 34.6); b(x, y + .2, 0, .34, .05, 34.6); } if (s === 5) for (const x of [-13.5, 0, 13.5]) { b(x, y, 0, .08, .4, 34.6); b(x, y - .2, 0, .3, .05, 34.6); } }
    for (const x of [-27.4, 27.4]) for (const z of [-17.4, 17.4]) g.solid(x - .42, x + .42, 0, WALL + .35, z - .42, z + .42, STONE);
    const m = g.mesh('steel'); m.castShadow = !phone; }
  // The names of the storeys: painted boards on the end walls.
  for (const s of [-1, 1]) L.floors.forEach((y, i) => { const t = texture(1024, 128, (g, a, b) => { g.fillStyle = ['#23302c', '#4a1f1a', '#2b2438', '#e2ddcf'][i % 4]; g.fillRect(0, 0, a, b); const ink = i % 4 === 3 ? '#1f3d3a' : '#d9c79a'; g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(12, 12, a - 24, b - 24); g.font = '700 74px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; g.fillText(L.storeys[i].name.split('').join('\u200a'), a / 2, b / 2 + 5); g.globalCompositeOperation = 'multiply'; for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(90,70,45,${Math.random() * .16})`; g.fillRect(Math.random() * a, Math.random() * b, 1 + Math.random() * 40, 1 + Math.random() * 3); } });
    const m = new THREE.Mesh(new THREE.BoxGeometry(5.4, .62, .05), wearLight(new THREE.MeshStandardMaterial({ map: t, roughness: .6 }), uni, box)); m.position.set(0, y + 4.98, s * 16.88); if (s > 0) m.rotation.y = Math.PI; root.add(m); });
  // The sky: a photograph (Poly Haven, assets/eden-photo), its sun where the scene's is; the trees at its foot are left under the edge.
  const SUN = new THREE.Vector3(-14, 26, 11).normalize(), sunU = .60004, turnU = sunU - Math.atan2(SUN.z, SUN.x) / (Math.PI * 2);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSky: { value: null }, uHas: { value: 0 }, uTurn: { value: turnU }, uSun: { value: SUN } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D uSky; uniform float uHas, uTurn; uniform vec3 uSun; varying vec3 vP;
      void main() { vec3 p = normalize(vP); float el = asin(clamp(p.y, -1., 1.)) * 57.2958, e2 = el < 0. ? 21. : 21. + el * (69. / 90.); vec2 uv = vec2(fract(atan(p.z, p.x) / 6.28319 + uTurn), (e2 + 6.) / 96.); vec3 c = uHas > .5 ? textureLod(uSky, uv, 0.).rgb : mix(vec3(.62, .7, .78), vec3(.2, .36, .62), max(p.y, 0.));
        c = mix(c, vec3(dot(c, vec3(.3, .55, .15))), .18) * vec3(1.05, 1., .95); c += c * c * 1.1; c = mix(vec3(.62, .66, .69), c, smoothstep(-2., 16., el) * .85 + .15 * step(0., el)); c += vec3(1., .93, .8) * pow(max(dot(p, uSun), 0.), 900.) * 9.; gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), skyMat); sky.renderOrder = -10; sky.name = 'sky'; root.add(sky);

  // ---------------------------------------------------------------- lamps, pads, shutters, springs
  const enamel = wearLight(new THREE.MeshStandardMaterial({ color: 0x1f3a31, roughness: .35, metalness: .1, side: THREE.DoubleSide, emissive: 0xffb060, emissiveIntensity: .1 }), uni, box);
  const shade = new THREE.InstancedMesh(new THREE.LatheGeometry([[.035, .2], [.06, .19], [.075, .12], [.12, .07], [.27, .0], [.285, -.015], [.27, -.005]].map(p => new THREE.Vector2(...p)), 20), enamel, lamps.length);
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(.012, .012, 1, 6), wearLight(new THREE.MeshStandardMaterial({ color: 0x15130f, roughness: .6 }), uni, box), lamps.length);
  const globe = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps.length), M4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), col = new THREE.Color();
  function placeLamps() { lamps.forEach((l, i) => { const on = l.lit, top = l.hold < 0 ? l.y + .3 : (l.hold % NY + (l.hangs ? 0 : 1)) * V, foot = l.y + (l.hangs ? .18 : -.04), len = Math.abs(top - foot); globe.setMatrixAt(i, M4.compose(v0.set(l.x, on ? l.y : -50, l.z), q0, v1.set(1, 1.15, 1))); globe.setColorAt(i, col.setHex(l.color).multiplyScalar(5)); shade.setMatrixAt(i, M4.compose(v0.set(l.x, on ? l.y + .02 : -50, l.z), q0, v1.set(1, 1, 1))); const w = l.hangs ? 1 : 2.4; cord.setMatrixAt(i, M4.compose(v0.set(l.x, on ? (foot + top) / 2 : -50, l.z), q0, v1.set(w, len, w))); }); for (const m of [globe, shade, cord]) m.instanceMatrix.needsUpdate = true; if (globe.instanceColor) globe.instanceColor.needsUpdate = true; }
  globe.frustumCulled = cord.frustumCulled = shade.frustumCulled = false; root.add(globe, cord, shade); placeLamps();
  const pads = [];   // no capture pads: the map is a free for all
  const slats = texture(64, 512, (g, w, h) => { for (let y = 0; y < h; y += 32) { const k = g.createLinearGradient(0, y, 0, y + 32); k.addColorStop(0, '#2d302f'); k.addColorStop(.25, '#8b8f8b'); k.addColorStop(.8, '#6a6e6b'); k.addColorStop(1, '#1e2020'); g.fillStyle = k; g.fillRect(0, y, w, 32); } }), shutter = wearLight(new THREE.MeshStandardMaterial({ map: slats, roughness: .5, metalness: .2, side: THREE.DoubleSide }), uni, box);
  for (const b of L.barriers) { const h = b.maxY - b.minY, m = new THREE.Mesh(new THREE.PlaneGeometry(9, h), shutter); m.rotation.y = Math.PI / 2; m.position.set((b.minX + b.maxX) / 2, b.minY + h / 2, 0); root.add(m); b.mesh = m; }
  const plate = wearLight(new THREE.MeshStandardMaterial({ color: 0x4a4d4a, roughness: .45, metalness: .35 }), uni, box), pad = wearLight(new THREE.MeshStandardMaterial({ color: 0x8c2a1c, roughness: .55 }), uni, box), ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc26a).multiplyScalar(2) });
  const springs = L.springs.map(s => { const g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(.74, .8, .1, 28), plate), top = new THREE.Mesh(new THREE.CylinderGeometry(.58, .6, .07, 28), pad), ring_ = new THREE.Mesh(new THREE.TorusGeometry(.67, .018, 6, 40).rotateX(Math.PI / 2), ringMat); base.position.y = .05; top.position.y = .16; ring_.position.y = .105; g.add(base, top, ring_); g.position.set(s.x, s.y, s.z); root.add(g); return { s, top }; });

  // ---------------------------------------------------------------- real things against the walls: basins, radiators, cabinets, pipes
  // Not solid (they stand within a hand of the wall) and held by the cell they hang on or stand on: when that goes, so do they.
  const hung = []; let props = [];
  function placeProps() {
    const open = (x, y, z) => { const i = Math.floor((x - BOUNDS.minX) / S), j = Math.floor((z - BOUNDS.minZ) / S), k = Math.round(y / V); for (let a = -1; a <= 1; a++) { if (!W.solidAt(i + a, j, k - 1)) return -1; for (let b = 0; b < 8; b++) if (W.solidAt(i + a, j, k + b)) return -1; } return W.at(i, j, k - 1); };
    const spots = { basin: [], radiator: [], cabinet: [], pipe: [] };
    for (const s of [-1, 1]) for (let b = 1; b < 11; b++) { const x = -27 + (b + .5) * 4.5; L.floors.forEach((y, i) => {
      const under = open(x, y, s * 16.75), by = open(x + 2.25, y, s * 16.75); if (under >= 0 && i > 0) spots[i === 3 ? 'basin' : 'radiator'].push([x, y, s * (i === 3 ? 16.72 : 16.86), s, under]); if (by >= 0 && Math.abs(x + 2.25) < 21) spots[i === 0 || i === 1 ? 'pipe' : 'cabinet'].push([x + 2.25, i < 2 ? y : y + 1.3, s * 16.84, s, by]); }); }
    for (const [key, list] of Object.entries(spots)) {
      const src = got.props[key]; if (!src || !list.length) continue; src.updateMatrixWorld(true); let one = null; src.traverse(o => { if (o.isMesh && !one) one = o; }); if (!one) continue;
      const g = one.geometry.clone(); for (const n of ['position', 'normal']) { const a = g.attributes[n], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute(n, new THREE.BufferAttribute(f, 3)); }
      g.applyMatrix4(one.matrixWorld); g.computeBoundingBox(); const bb = g.boundingBox, size = bb.getSize(new THREE.Vector3()); if (size.x < size.z) { g.rotateY(Math.PI / 2); g.computeBoundingBox(); g.boundingBox.getSize(size); }
      const tall = { basin: .92, radiator: .78, cabinet: .85, pipe: 5.2 }[key], k = tall / size.y, deep = Math.min(1, { basin: .5, radiator: .2, cabinet: .2, pipe: .16 }[key] / (size.z * k)); g.translate(-(g.boundingBox.min.x + g.boundingBox.max.x) / 2, -g.boundingBox.min.y, -(g.boundingBox.min.z + g.boundingBox.max.z) / 2); g.scale(key === 'pipe' ? .14 / size.x : k * (key === 'radiator' ? 2.2 : 1), k, k * deep);
      const from = one.material, m = wearLight(new THREE.MeshStandardMaterial({ map: from.map, normalMap: from.normalMap, roughness: key === 'basin' ? .35 : .65, metalness: 0 }), uni, box), im = new THREE.InstancedMesh(g, m, list.length); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.name = 'props ' + key; root.add(im); hung.push({ im, list });
    }
  }
  let hangT = 0;
  function hang(dt) {   // twice a second: whatever still hangs and is near enough to be seen
    if ((hangT -= dt) > 0) return; hangT = .5; const c = cx.camera?.position; if (!c) return;
    for (const { im, list } of hung) { let q = 0; for (const [x, y, z, s, hold] of list) { if (!W.mat[hold] || Math.abs(y - c.y + 1) > 5.5 || Math.hypot(x - c.x, z - c.z) > (phone ? 14 : 30)) continue; im.setMatrixAt(q++, M4.compose(v0.set(x, y, z), q0.setFromAxisAngle(v1.set(0, 1, 0), s > 0 ? Math.PI : 0), v1.set(1, 1, 1))); } q0.identity(); im.count = q; im.visible = q > 0; im.instanceMatrix.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- water
  // A sheet for each pool. It mirrors the sky and the storey round it (more the flatter you look), is rippled by the wind and
  // rings out from whoever wades, and lets the tiles show through. Where the pool leaks, streams fall to the storey below.
  const RINGS = 10, rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -9, 0)); let ringAt = 0, clock = 0;
  const waterUni = { ...uni, uRings: { value: rings }, uClock: { value: 0 }, uSky: skyMat.uniforms.uSky, uHas: skyMat.uniforms.uHas, uTurn: skyMat.uniforms.uTurn, uSun: { value: SUN } };
  const waterMat = new THREE.ShaderMaterial({ uniforms: waterUni, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${COMMON(box)} uniform float uLampK, uClock, uHas, uTurn; uniform vec4 uRings[${RINGS}]; uniform sampler2D uSky; uniform vec3 uSun; varying vec3 vW;
      void main() { vec2 p = vW.xz; float t = uTime; vec2 g = vec2(0.); for (int i = 0; i < 3; i++) { float f = 2.1 * pow(2.1, float(i)); vec2 q = p * f + vec2(t * (.5 + .3 * float(i)), -t * .4); float e = .04; g += vec2(vn(q + vec2(e, 0.)) - vn(q - vec2(e, 0.)), vn(q + vec2(0., e)) - vn(q - vec2(0., e))) / (2. * e) * .035; }
        for (int i = 0; i < ${RINGS}; i++) { vec4 r = uRings[i]; float age = uClock - r.z; if (age > 2.4 || r.w <= 0.) continue; vec2 d = p - r.xy; float l = length(d), w = l - age * 1.5; g += d / (l + .05) * sin(w * 14.) * exp(-w * w * 7.) * (1. - age / 2.4) * r.w * .5; }
        vec3 n = normalize(vec3(-g.x, 1., -g.y)), V = normalize(cameraPosition - vW), R = reflect(-V, n); R.y = abs(R.y); float fr = .03 + .97 * pow(1. - clamp(dot(n, V), 0., 1.), 5.);
        float e2 = 21. + asin(clamp(R.y, 0., 1.)) * 57.2958 * (69. / 90.); vec3 s = uHas > .5 ? textureLod(uSky, vec2(fract(atan(R.z, R.x) / 6.28319 + uTurn), (e2 + 6.) / 96.), 0.).rgb : vec3(.5, .62, .72); s += s * s * .8;
        vec4 air = texture(uLamps, airUv(vW + vec3(0., .5, 0.))); float wall = smoothstep(.42, .16, R.y); s = mix(s, vec3(.42, .4, .36) * (.35 + air.a) + air.rgb * .5, wall * .85); s += vec3(1., .92, .78) * pow(max(dot(R, uSun), 0.), 350.) * 14.;
        vec3 body = vec3(.05, .16, .15) * (air.a * 1.1 + dot(air.rgb, vec3(.3))); float a = mix(.34, 1., fr); gl_FragColor = vec4(mix(body, s, fr / a), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const sheets = pools.map(p => { const m = new THREE.Mesh(new THREE.PlaneGeometry(p.x1 - p.x0 - 1, p.z1 - p.z0 - 1).rotateX(-Math.PI / 2), waterMat); m.position.set((p.x0 + p.x1) / 2, p.y + p.level, (p.z0 + p.z1) / 2); m.renderOrder = 3; m.name = 'water'; root.add(m); return m; });
  const POUR = 24, pourMat = new THREE.ShaderMaterial({ uniforms: { uTime: uni.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying float vS; void main() { vU = vec2(uv.x, position.y * length(instanceMatrix[1].xyz)); vS = instanceMatrix[3].x; vec3 q = position; q.x *= 1. + .5 * (.5 - position.y); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(q, 1.); }',
    fragmentShader: `uniform float uTime; varying vec2 vU; varying float vS; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { float s = n(vec2(vU.x * 9. + vS, vU.y * 1.1 + uTime * 8.)) * .6 + n(vec2(vU.x * 22. + vS, vU.y * 2.3 + uTime * 11.)) * .4, a = smoothstep(.3, .85, s) * smoothstep(0., .18, vU.x) * smoothstep(1., .82, vU.x); gl_FragColor = vec4(vec3(.72, .8, .82), a * .42);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const pour = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), pourMat, POUR * 2); pour.frustumCulled = false; pour.count = 0; pour.visible = false; pour.renderOrder = 4; root.add(pour); let pourT = 0; const wades = new WeakMap(), Yax = new THREE.Vector3(0, 1, 0);
  function splash(x, z, how = .5) { const r = rings[ringAt++ % RINGS]; r.set(x, z, clock, how); }
  function flow(dt) {
    clock += dt; waterUni.uClock.value = clock; const lv = uni.uLevels.value; pools.forEach((p, i) => { const y = p.y + p.level; if (i < 4) lv.setComponent(i, p.level > .02 ? y : -9); sheets[i].position.y = y; sheets[i].visible = p.level > .02; });
    const g = cx.game; if (g?.wet) for (const f of g.fighters) { const w = f.foot?.wet; if (!(w > .05)) continue; const s = Math.hypot(f.vx || 0, f.vz || 0), t = (wades.get(f) || 0) - dt * (.6 + s); if (t > 0) { wades.set(f, t); continue; } wades.set(f, 1.3); splash(f.x, f.z, .15 + Math.min(.35, s * .09)); }
    hang(dt); if ((pourT -= dt) > 0) return; pourT = .15; let n = 0;
    for (const p of pools) { if (!(p.level > p.sill + .03)) continue; for (const [x, z, sill, ox, oz] of p.leaks) { if (n >= POUR) break; const X = x + ox * .32, Z = z + oz * .32, y1 = p.y + (sill || -.05), y0 = W.floorAt(X, Z, p.y - .2 + (ox || oz ? .3 : 0)), h = Math.max(.2, y1 - y0), w = .4 * (.5 + .5 * Math.min(1, p.level / .5)); for (const a of ox || oz ? [Math.atan2(ox, oz), Math.atan2(ox, oz) + .5] : [.4, 1.97]) pour.setMatrixAt(n * 2 + (a > 1.2 && !(ox || oz) ? 1 : 0) + (ox || oz ? (a === Math.atan2(ox, oz) ? 0 : 1) : 0), M4.compose(v0.set(X, (y0 + y1) / 2, Z), q0.setFromAxisAngle(Yax, a), v1.set(w, h, 1))); q0.identity(); n++;
      if (Math.random() < .5) { cx.fx?.smoke(X, y0 + .1, Z, (Math.random() - .5), .5, (Math.random() - .5), .35, .8, .5, .22, 0xc8d4d6); } } }
    pour.count = n * 2; pour.visible = n > 0; if (n) pour.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the light on whatever moves, and what shines
  let airNew = true, airT = 0, airOf = -1, envs = [], envRT = [], envOf = -1; const HEMI = [1.5, 1.62, 1.8];
  function standIn(dt) {
    const c = cx.camera?.position; if (!c) return; const s = Math.max(0, Math.min(L.floors.length - 1, Math.floor((c.y + .4) / PITCH))); airT -= dt;
    if (s !== airOf || (airNew && airT <= 0)) {
      airOf = s; airNew = false; airT = .35; const px = new Uint8Array(LX * LZ * 8), y = L.floors[s];
      for (const [q, h] of [[0, 1.1], [1, 2.6]]) { const k = Math.min(LY - 1, Math.floor((y + h) / .5)); for (let j = 0; j < LZ; j++) for (let i = 0; i < LX; i++) { const o = (j * LY + k) * LX + i, d = ((q * LZ + j) * LX + i) * 4, sk = bytes[o * 4 + 3] / 255; for (let a = 0; a < 3; a++) px[d + a] = Math.pow(Math.min(1, (sum[o * 3 + a] * 3.14 + sk * HEMI[a] + .05) / 6), 1 / 2.2) * 255; px[d + 3] = 255; } }
      setProbes({ pixels: px, width: LX, height: LZ, min: [BOUNDS.minX, BOUNDS.minZ], cell: S, heights: [y + 1.1, y + 2.6], scale: 6, gain: 1, keep: .04 }); cx.lightAt = sampleProbes;
    }
    if (envRT.length && s !== envOf) { envOf = s; mat.envMap = envRT[s].texture; cx.envMap = envRT[s].texture; }
  }
  // The gun in hand takes the light of the air round the eye (as Nu Apple's does).
  const hand = cx.viewScene?.children.find(l => l.isHemisphereLight), handWas = hand && [hand.intensity, hand.color.clone()], handCol = new THREE.Color(1, 1, 1), want = new THREE.Color(), pl = [0, 0, 0]; let level = 1;
  const offs = [];
  if (hand && cx.hooks) offs.push(cx.hooks.on('frame', () => { const c = cx.camera.position; sampleProbes(c.x, c.y - .3, c.z, pl); const m = Math.max(pl[0], pl[1], pl[2], 1e-3), l = pl[0] * .3 + pl[1] * .55 + pl[2] * .15; want.setRGB(.5 + .5 * pl[0] / m, .5 + .5 * pl[1] / m, .5 + .5 * pl[2] / m); handCol.lerp(want, .08); level += (Math.min(1.35, .28 + l * .5) - level) * .08; hand.color.copy(handWas[1]).multiply(handCol); hand.intensity = handWas[0] * level; }));
  if (cx.hooks) offs.push(cx.hooks.on('rebuilt', () => { skyAll = true; }));
  function capture(renderer) {
    const pm = new THREE.PMREMGenerator(renderer), size = phone ? 64 : 128, auto = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping, hide = [...sheets, pour, cord]; for (const m of hide) m.visible = false; renderer.toneMapping = THREE.NoToneMapping;
    try { for (const y of L.floors) { const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }), cam = new THREE.CubeCamera(.2, 200, rt); cam.position.set(-11.7, y + 2.1, y === 0 ? 2.6 : 2.2); scene.add(cam); cam.update(renderer, scene); scene.remove(cam); envRT.push(pm.fromCubemap(rt.texture)); rt.dispose(); } }
    catch (e) { console.warn('[breakline] no reflections', e); } finally { pm.dispose(); renderer.shadowMap.autoUpdate = auto; renderer.toneMapping = tone; for (const m of hide) m.visible = true; pour.visible = false; }
    if (envRT.length === L.floors.length) { mat.envMap = envRT[0].texture; mat.needsUpdate = true; uni.uEnvK.value = 1; envOf = -1; } else envRT = [];
  }
  let dressed = false;
  function ready(renderer) {   // the files are here (main.js calls it once they have loaded, before the shaders are compiled)
    if (dressed) return; dressed = true;
    if (got.skin) { const p = got.skin; uni.uSkinD.value = skinTexture(THREE, p.d, p.size, true, phone); uni.uSkinN.value = skinTexture(THREE, p.n, p.size, false, phone); uni.uMean.value = p.mean; got.skin = null; dropSkin(); envs = [uni.uSkinD.value, uni.uSkinN.value]; for (const t of envs) { try { renderer.initTexture(t); } catch { } t.image = { width: p.size, height: p.size, depth: t.image.depth, data: null }; } }
    if (got.sky) { skyMat.uniforms.uSky.value = got.sky; skyMat.uniforms.uHas.value = 1; }
    placeProps(); capture(renderer); hangT = 0;
    // The picture: daylight, soft, close to neutral.
    if (cx.post?.set) { gradeWas = cx.post.get(); cx.post.set({ contrast: .12, saturation: .96, bloom: .32, vignette: .3, grain: .022, shadowTint: [.97, .99, 1.04], highTint: [1.02, 1, .97], lift: [.001, .0015, .002], aoRadius: .7 }); }
  }
  let gradeWas = null, iris = 1;
  // The eye gets used to the light: a room by lamplight is opened up, the baths under the sky stopped down.
  function adapt(dt) { if (!gradeWas) return; const c = cx.camera.position, i = Math.floor((c.x - BOUNDS.minX) / S), j = Math.floor((c.z - BOUNDS.minZ) / S), k = Math.floor(c.y / .5), sk = i < 0 || j < 0 || i >= LX || j >= LZ || k >= LY ? 1 : bytes[((j * LY + k) * LX + i) * 4 + 3] / 255; iris += (1.42 - .72 * Math.min(1, sk * 1.15) - iris) * Math.min(1, dt * 1.6); cx.post.knobs.exposure = gradeWas.exposure * iris; }
  function gone() { for (const f of offs) f(); setProbes(null); if (cx.lightAt === sampleProbes) cx.lightAt = null; if (envRT.some(r => r.texture === cx.envMap)) cx.envMap = null; for (const r of envRT) r.dispose(); for (const t of [blank.d, blank.n, ...envs]) t.dispose(); if (hand) { hand.intensity = handWas[0]; hand.color.copy(handWas[1]); } if (gradeWas) cx.post.set(gradeWas); skyMat.uniforms.uSky.value = null; }

  // The scene's own lights: day. Put back when the map goes.
  const was = { background: scene.background, fog: scene.fog, lights: [] }; scene.background = new THREE.Color(0x9aa6ad); scene.fog = new THREE.Fog(0x9aa3a8, 40, 260);
  for (const l of scene.children) if (l.isLight) { was.lights.push([l, l.color.clone(), l.intensity, l.position.clone(), l.groundColor?.clone()]);
    if (l.isHemisphereLight) { l.color.setHex(0xdfe9f7); l.groundColor.setHex(0x8d8373); l.intensity = 1.75; } else if (l.castShadow) { l.color.setHex(0xfff0d8); l.intensity = 3.9; l.position.set(-14, 26, 11); } else l.intensity = 0; }

  // ---------------------------------------------------------------- who can be seen at all
  // Lines from the eye to a body: head, middle, feet and a metre to either side, so somebody about to come round a corner
  // is already there. Asked every frame of those hidden, now and then of those in view; hidden only after a quarter second
  // with every line cut. What stands behind a wall or a floor is then neither posed nor drawn.
  const views = new WeakMap(); let asks = 0;
  function sees(who, x, y, z, camera, dt) {
    let v = views.get(who); if (!v) views.set(who, v = { on: true, out: 0, n: asks++ % 6 });
    if (v.on && v.n++ % 6 && !v.out) return true;
    const c = camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), ex = c.x, ey = c.y, ez = c.z; let ok = d < 3 && Math.abs(y - ey) < 3;
    if (!ok) { const sx = -dz / (d || 1) * .95, sz = dx / (d || 1) * .95; ok = clear(ex, ey, ez, x, y + 1.65, z) || clear(ex, ey, ez, x, y + .95, z) || clear(ex, ey, ez, x, y + .3, z) || clear(ex, ey, ez, x + sx, y + 1.4, z + sz) || clear(ex, ey, ez, x - sx, y + 1.4, z - sz) || clear(ex, ey, ez, x, y + 2.1, z); }
    if (ok) { v.on = true; v.out = 0; } else if (v.on && (v.out += dt) > .25) v.on = false;
    return v.on;
  }

  // The sun's shadows are drawn again every second frame: sixteen people and the whole building are a lot to draw twice.
  const shadows = window.breaklineCtx?.renderer?.shadowMap, autoWas = shadows?.autoUpdate; let odd = false; if (shadows) shadows.autoUpdate = false;

  let done = 0, spent = 0;
  function update(dt, now = 0) {
    if (shadows && (odd = !odd)) shadows.needsUpdate = true;
    // The world first, a few milliseconds a frame; then the lamps, one at a time.
    if (stale.size) { const t = performance.now(); for (const e of stale) { stale.delete(e); make(e); done++; if (performance.now() - t > 3) break; } spent = performance.now() - t; }
    else { const l = lamps.find(o => o.stale); if (l) { const on = l.lit; lightLamp(l); if (on !== l.lit) placeLamps(); } }
    if (skyAll) wholeSky(); else if (head !== tail) spreadSky(2500);
    if (lightMoved) { lightMoved = false; lightTex.needsUpdate = true; airNew = true; }
    uni.uTime.value = now / 1000 % 1000; standIn(dt); adapt(dt); flow(dt);
    for (const [g, f] of fallers) { f.pivot.position.y = g.y - g.y0; const k = Math.min(1, g.t / g.dur); f.pivot.rotation.set(f.tilt[0] * k * k, 0, f.tilt[1] * k * k); }
for (const s of springs) s.top.position.y = .16 + (s.s.cool > .35 ? .5 * (s.s.cool - .35) / .35 : 0);
  }
  const shake = { update, sees, falling, landed, lampAt, splash, probe: () => sampleProbes(cx.camera.position.x, cx.camera.position.y, cx.camera.position.z), stats: () => ({ blocks: blocks.length, stale: stale.size, made: done, spent: +spent.toFixed(1), faces: blocks.reduce((a, b) => a + b.m.geometry.drawRange.count / 6, 0), falling: fallers.size, lamps: lamps.filter(l => l.lit).length }) };
  return {
    root, pads, shake, ready,
    swap() { },   // sides change by the spawns alone (story.js): the building is the same from both
    surfaceOf: (box, p) => { const hit = !box || box === 'floor' ? 'cobble' : box.mat || 'stone'; void p; return { id: hit, hit }; },
    dispose() { W.tell = null; gone(); if (shadows) shadows.autoUpdate = autoWas; for (const g of [...fallers.keys()]) landed(g); for (const b of blocks) b.m.geometry.setIndex(null); lightTex.dispose(); scene.background = was.background; scene.fog = was.fog; for (const [l, c, i, p, g] of was.lights) { l.color.copy(c); l.intensity = i; l.position.copy(p); if (g) l.groundColor.copy(g); } disposeTree(scene, root); },
  };
}
