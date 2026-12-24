// SHAKE IT UP: how the breakable building looks (shake-world.js has what it is). A fairground tower at sundown, a lamplit
// market street under a department store that is open to the sky.
//
// The cells are drawn in blocks of 18 x 17 columns and one storey: only faces with air in front, four corners each, in one
// material. Where something has broken, the corners round it are pushed about (the same corner the same way every time,
// so nothing gaps) and the raw inside shows. Boards, bricks, tiles and cracks are drawn by the shader from where the
// surface stands in the world. A block that changed is made again, a few milliseconds a frame at most.
//
// Lamps without lights: a 3D picture of the building's air holds how much lamplight reaches each half metre, worked out by
// rays through the cells, so light falls through a hole the moment there is one and a lamp dies with its ceiling. The sun
// is the scene's own, with its shadow, and comes through the holes too.
//
// root.shake (used by shake-feel.js): update(dt, now) · falling(group) · landed(group) · lampAt(x, y, z) · stats()
import { BOUNDS, BAY_X, TEAM, disposeTree } from './arena.js?v=7c91f9ddfa0b';
import { S, V, NX, NZ, PITCH, MATERIALS } from './shake-world.js?v=7c91f9ddfa0b';

const BX = 18, BZ = 17, BY = 24, LOOKS = ['plain', 'panel', 'boards', 'stone', 'brick', 'crate', 'metal', 'glass', 'shelf', 'marble', 'stripes', 'tile'];
const LAMP_R = 8;
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 - .5; };
// Each face: outward step, and its four corners (counter-clockwise from outside) as cell offsets.
const FACES = [
  [1, 0, 0, [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [-1, 0, 0, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

export function buildShake(scene, L) {
  const THREE = window.THREE, W = L.world, { NY } = W, root = new THREE.Group(); root.name = 'Shake It Up'; scene.add(root);
  const TOP = L.floors[L.floors.length - 1], WALL = TOP + 5;   // the top floor, and how high the outer walls go
  const merge = window.ShowroomBufferGeometryUtils.mergeGeometries;
  const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  // ---------------------------------------------------------------- the light in the air
  const LX = NX, LY = Math.ceil(NY / 2), LZ = NZ, sum = new Float32Array(LX * LY * LZ * 3), bytes = new Uint8Array(LX * LY * LZ * 4);
  const lightTex = new THREE.Data3DTexture(bytes, LX, LY, LZ); lightTex.format = THREE.RGBAFormat; lightTex.type = THREE.UnsignedByteType; lightTex.minFilter = lightTex.magFilter = THREE.LinearFilter; lightTex.unpackAlignment = 1; lightTex.needsUpdate = true;
  const FULL = 2.4;   // a byte of 255 stands for this much light
  const lamps = L.lamps.map(l => { const c = new THREE.Color(l.color); const hangs = l.y % PITCH > 4 || l.y < 3; return { ...l, r: c.r * l.power, g: c.g * l.power, b: c.b * l.power, hangs, reach: null, stale: true, lit: 0,
    hold: hangs ? hold(l.x, l.y, l.z, 1) : hold(l.x, l.y, l.z, -1) }; });
  function hold(x, y, z, way) { const i = Math.floor((x - BOUNDS.minX) / S), j = Math.floor((z - BOUNDS.minZ) / S); for (let k = Math.floor(y / V); k >= 0 && k < NY; k += way) if (W.mat[W.at(i, j, k)]) return W.at(i, j, k); return -1; }
  // Is the air clear from a lamp to here? Half metre steps are enough for light.
  function clear(x0, y0, z0, x1, y1, z1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, n = Math.ceil(Math.max(Math.abs(dx) / S, Math.abs(dz) / S, Math.abs(dy) / V)); if (n < 2) return true;
    for (let q = 1; q < n; q++) { const t = q / n, i = Math.floor((x0 + dx * t - BOUNDS.minX) / S), j = Math.floor((z0 + dz * t - BOUNDS.minZ) / S), k = Math.floor((y0 + dy * t) / V); if (i < 0 || j < 0 || i >= NX || j >= NZ || k < 0 || k >= NY) continue; if (W.mat[(j * NX + i) * NY + k]) return false; }
    return true;
  }
  let lightMoved = true;
  function lightLamp(l) {
    l.stale = false; const on = l.hold < 0 || W.mat[l.hold] ? 1 : 0, i0 = Math.max(0, Math.floor((l.x - LAMP_R - BOUNDS.minX) / S)), i1 = Math.min(LX - 1, Math.floor((l.x + LAMP_R - BOUNDS.minX) / S)), j0 = Math.max(0, Math.floor((l.z - LAMP_R - BOUNDS.minZ) / S)), j1 = Math.min(LZ - 1, Math.floor((l.z + LAMP_R - BOUNDS.minZ) / S)), k0 = Math.max(0, Math.floor((l.y - 6.5) / .5)), k1 = Math.min(LY - 1, Math.floor((l.y + 5) / .5));
    l.reach ??= new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1)); let n = 0;
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++, n++) {
      const x = BOUNDS.minX + (i + .5) * S, y = (k + .5) * .5, z = BOUNDS.minZ + (j + .5) * S, d = Math.hypot(x - l.x, y - l.y, z - l.z); let v = 0;
      if (on && d < LAMP_R) { const f = 1 - d / LAMP_R, solid = W.mat[W.at(i, j, Math.min(NY - 1, k * 2))] && W.mat[W.at(i, j, Math.min(NY - 1, k * 2 + 1))]; if (!solid) v = f * f * (clear(l.x, l.y, l.z, x, y, z) ? 2.1 / (1 + d * d * .16) : .07); }
      const was = l.reach[n]; if (was === v) continue; l.reach[n] = v; const o = (j * LY + k) * LX + i, q = v - was; sum[o * 3] += q * l.r; sum[o * 3 + 1] += q * l.g; sum[o * 3 + 2] += q * l.b;
      for (let a = 0; a < 3; a++) bytes[o * 4 + a] = Math.max(0, Math.min(255, sum[o * 3 + a] / FULL * 255)); bytes[o * 4 + 3] = 255;
    }
    l.lit = on; lightMoved = true;
  }
  const lampAt = (x, y, z) => { const i = Math.floor((x - BOUNDS.minX) / S), j = Math.floor((z - BOUNDS.minZ) / S), k = Math.floor(y / .5); if (i < 0 || j < 0 || k < 0 || i >= LX || j >= LZ || k >= LY) return [0, 0, 0]; const o = ((j * LY + k) * LX + i) * 3; return [sum[o], sum[o + 1], sum[o + 2]]; };

  // ---------------------------------------------------------------- one material for everything that breaks
  const uni = { uLamps: { value: lightTex }, uShake: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLook; varying vec2 vLook; varying vec3 vW, vN3;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = aLook; vW = (modelMatrix * vec4(position, 1.)).xyz; vN3 = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D uLamps; varying vec2 vLook; varying vec3 vW, vN3; float gLook, gShine;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
      float line(float v, float w) { float d = abs(fract(v - .5) - .5), a = fwidth(v); return 1. - smoothstep(w, w + a, d); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 a = abs(vN3); bool top = a.y > .5; vec2 u = top ? vW.xz : a.x > .5 ? vW.zy : vW.xy; float k = floor(vLook.x + .5); gLook = k; gShine = 0.;
        vec3 c = diffuseColor.rgb; float raw = step(15.5, k); k = mod(k, 16.);
        float grain = vn(u * 9.) * .5 + vn(u * 31.) * .5, wide = vn(u * .7);
        c *= .86 + .2 * wide + .1 * (grain - .5);
        if (raw > .5) { c *= .72 + .5 * vn(u * 6.) ; c *= 1. - .35 * line(u.y * 4., .06); }                  // broken: rough, layered
        else if (k < .5) { c *= 1. - .1 * smoothstep(.55, .8, vn(u * 2.3)); if (!top && vW.y - floor(vW.y / 6.) * 6. < .12) c *= .6; }
        else if (k < 1.5) { vec2 p = u / vec2(1., 1.); float e = max(line(p.x, .03), line(p.y, .03)); vec2 q = abs(fract(p) - .5); c *= 1. - .45 * e; c *= 1. + .16 * step(max(q.x, q.y), .36); }
        else if (k < 2.5) { float row = floor(u.y * 4.); c *= .82 + .32 * h21(vec2(row, floor(u.x * .5 + h21(vec2(row, 3.)) * 5.))); c *= .9 + .2 * vn(u * vec2(2., 26.)); c *= 1. - .55 * line(u.y * 4., .035); c *= 1. - .5 * line(u.x * .5 + h21(vec2(row, 3.)) * 5., .008); gShine = top ? .35 : .1; }
        else if (k < 3.5) { float r = floor(u.y); c *= 1. - .4 * max(line(u.y, .02), line(u.x + r * .5, .02)); c *= .92 + .16 * h21(vec2(r, floor(u.x + r * .5))); }
        else if (k < 4.5) { float r = floor(u.y * 8.); vec2 q = vec2(u.x * 4. + mod(r, 2.) * .5, u.y * 8.); c *= .78 + .4 * h21(floor(q)); c = mix(c, vec3(.52, .47, .42), .75 * max(line(q.x, .05), line(q.y, .09))); }
        else if (k < 5.5) { vec2 q = fract(u); float e = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); float d = abs(q.x - q.y) * .7; float f = step(e, .11); c *= .82 + .3 * h21(vec2(floor(u.y * 5.), floor(u.x))); c *= 1. - .5 * line(u.y * 5., .04) * (1. - f); if (f > .5 || (d < .07 && !top)) c *= 1.22; c *= 1. - .5 * (smoothstep(.012, .0, abs(e - .11)) + step(e, .012)); }
        else if (k < 6.5) { c *= 1. - .35 * line(u.x * 2., .02); vec2 q = fract(u * 4.) - .5; c *= 1. + .35 * smoothstep(.12, .06, length(q)); c = mix(c, vec3(.35, .16, .08), .5 * smoothstep(.62, .85, vn(u * 3.))); gShine = .5; }
        else if (k < 7.5) { c = mix(c * .55, vec3(.9, 1., 1.), .3 * smoothstep(.45, .5, fract((u.x + u.y) * .7)) * step(fract((u.x + u.y) * .7), .62)); float e = max(line(u.x, .03), line(u.y, .03)); c = mix(c, vec3(.12, .14, .15), e); gShine = .9; }
        else if (k < 8.5) { vec2 q = vec2(u.x * 3., u.y * 2.); float b = h21(floor(q)), e = line(q.y, .06); vec3 g = .5 + .45 * cos(6.283 * (b + vec3(0., .33, .67))); vec2 f = abs(fract(q) - vec2(.5, .42)); c = top ? c : mix(mix(c * .35, g * .75, step(max(f.x * 1.15, f.y), .24 + b * .12)), c, e); }
        else if (k < 9.5) { float v = abs(vn(u * 1.6 + vn(u * 4.) * 1.4) - .5); c *= 1. - .35 * smoothstep(.05, .0, v); gShine = .6; }
        else if (k < 10.5) { c = mix(c, vec3(.96, .9, .78), step(.5, fract(u.x))); if (!top && fract(u.y) > .86) c = mix(c, vec3(.85, .65, .25), .8); }
        else { vec2 q = floor(u * 2.); c *= mix(.62, 1.05, mod(q.x + q.y, 2.)); c *= 1. - .3 * max(line(u.x * 2., .02), line(u.y * 2., .02)); gShine = .5; }
        // Hurt but holding: cracks that open as it weakens, darkest just before it goes.
        if (vLook.y > .01) { float n = abs(vn(u * 3.1 + 7.) - .5) + abs(vn(u * 7.7) - .5) * .5; float w = vLook.y * .13; c *= 1. - .82 * smoothstep(w, w * .35, n); c *= 1. - .22 * vLook.y; }
        diffuseColor.rgb = c;
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .28, gShine);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec3 p = vW + vN3 * .3, lit = texture(uLamps, vec3((p.x + ${(-BOUNDS.minX).toFixed(1)}) / ${(LX * S).toFixed(1)}, p.y / ${(LY * .5).toFixed(1)}, (p.z + ${(-BOUNDS.minZ).toFixed(1)}) / ${(LZ * S).toFixed(1)})).rgb * ${FULL.toFixed(1)};
        lit *= .8 + .2 * vN3.y + .12 * abs(vN3.x);
        float in1 = 1. - smoothstep(${(TOP - .8).toFixed(1)}, ${TOP.toFixed(1)}, vW.y); reflectedLight.indirectDiffuse *= mix(1., .58, in1);   // under a floor the sky gives less
        reflectedLight.directDiffuse += diffuseColor.rgb * lit;
      }`);
  };
  mat.customProgramCacheKey = () => 'shake-cells';

  // ---------------------------------------------------------------- cells into faces
  // One index list for every block: faces are always four corners.
  let index = null, indexed = 0; const quadIndex = n => { if (n > indexed) { indexed = Math.max(4096, Math.ceil(n * 1.5)); const a = new Uint32Array(indexed * 6); for (let q = 0; q < indexed; q++) a.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6); index = new THREE.BufferAttribute(a, 1); } return index; };
  let cap = 12000, sp = new Float32Array(cap * 12), sn = new Int8Array(cap * 16), sc = new Uint8Array(cap * 16), sl = new Float32Array(cap * 8), n = 0;
  const colours = MATERIALS.map(m => { if (!m) return null; const f = h => { const c = new THREE.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; }; return { skin: f(m.color), core: f(m.core), look: LOOKS.indexOf(m.look) }; });
  const inside = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < NX && j < NZ && k < NY;
  // A corner is pushed about if any of the eight cells round it has broken.
  const corner = [0, 0, 0];
  function push(i, j, k) {
    corner[0] = BOUNDS.minX + i * S; corner[1] = k * V; corner[2] = BOUNDS.minZ + j * S; let raw = false;
    for (let b = -1; b <= 0 && !raw; b++) for (let a = -1; a <= 0 && !raw; a++) for (let c = -1; c <= 0; c++) if (inside(i + a, j + b, k + c) && W.dead[W.at(i + a, j + b, k + c)]) { raw = true; break; }
    if (raw) { if (i > 0 && i < NX) corner[0] += hash(i, j, k) * .3; if (k > 0) corner[1] += hash(k, i, j + 9) * .12; if (j > 0 && j < NZ) corner[2] += hash(j + 5, k, i) * .3; }
    return raw;
  }
  function face(i, j, k, f, m) {
    if (n >= cap) { cap *= 2; const g = (a, T, l) => { const b = new T(l); b.set(a); return b; }; sp = g(sp, Float32Array, cap * 12); sn = g(sn, Int8Array, cap * 16); sc = g(sc, Uint8Array, cap * 16); sl = g(sl, Float32Array, cap * 8); }
    const F = FACES[f], c = colours[m], ii = i + F[0], jj = j + F[2], kk = k + F[1], raw = m === 11 || (inside(ii, jj, kk) && W.dead[W.at(ii, jj, kk)] === 1), q = raw ? c.core : c.skin, id = W.at(i, j, k);
    const hurt = MATERIALS[m].hp === Infinity || !W.hp[id] ? 0 : Math.max(0, 1 - Math.ceil(W.hp[id] / MATERIALS[m].hp * 4) / 4);
    for (let v = 0; v < 4; v++) { const o = F[3][v], w = n * 4 + v; push(i + o[0], j + o[2], k + o[1]); sp[w * 3] = corner[0]; sp[w * 3 + 1] = corner[1]; sp[w * 3 + 2] = corner[2]; sn[w * 4] = F[0] * 127; sn[w * 4 + 1] = F[1] * 127; sn[w * 4 + 2] = F[2] * 127;
      sc[w * 4] = q[0]; sc[w * 4 + 1] = q[1]; sc[w * 4 + 2] = q[2]; sc[w * 4 + 3] = 255; sl[w * 2] = c.look + (raw ? 16 : 0); sl[w * 2 + 1] = hurt; }
    n++;
  }
  function upload(g) {
    const need = n * 4; if (!g.attributes.position || g.attributes.position.count < need) {
      if (g.attributes.position) g.dispose(); const room = Math.max(256, Math.ceil(n * 1.35)) * 4;
      for (const [name, A, size, norm] of [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['color', Uint8Array, 4, true], ['aLook', Float32Array, 2]]) { const a = new THREE.BufferAttribute(new A(room * size), size, !!norm); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
    }
    for (const [name, a, size] of [['position', sp, 3], ['normal', sn, 4], ['color', sc, 4], ['aLook', sl, 2]]) { const t = g.attributes[name]; t.array.set(a.subarray(0, need * size)); t.clearUpdateRanges(); t.addUpdateRange(0, need * size); t.needsUpdate = true; }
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
  };
  for (let e = 0; e < blocks.length; e++) make(e); for (const l of lamps) lightLamp(l);

  // ---------------------------------------------------------------- pieces on their way down
  const fallers = new Map();
  function falling(g) {
    const has = new Set(); for (let a = 0; a < g.cells.length; a += 2) has.add(g.cells[a]); n = 0;
    for (let a = 0; a < g.cells.length; a += 2) { const id = g.cells[a], m = g.cells[a + 1], c = (id / NY) | 0, i = c % NX, j = (c / NX) | 0, k = id % NY; for (let f = 0; f < 6; f++) { const F = FACES[f], ii = i + F[0], jj = j + F[2], kk = k + F[1]; if (!inside(ii, jj, kk) || !has.has(W.at(ii, jj, kk))) face(i, j, k, f, m); } }
    const geo = new THREE.BufferGeometry(); upload(geo); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
    const pivot = new THREE.Group(); pivot.position.set(g.x, 0, g.z); m.position.set(-g.x, 0, -g.z); pivot.add(m); root.add(pivot); fallers.set(g, { pivot, m, tilt: [hash(g.id, 1, 2) * .16, hash(g.id, 3, 4) * .16] });
  }
  function landed(g) { const f = fallers.get(g); if (!f) return; root.remove(f.pivot); f.m.geometry.setIndex(null); f.m.geometry.dispose(); fallers.delete(g); }

  // ---------------------------------------------------------------- what never breaks: the ground, the walls round it, the sky
  const texture = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  let seed = 11; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ground = texture(512, 512, (g, w, h) => { g.fillStyle = '#4b4a55'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const v = 96 + rand() * 40; g.fillStyle = `rgb(${v + 8},${v},${v + 10})`; g.beginPath(); g.roundRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 7); g.fill(); } }, 13.5, 8.5);
  const litBy = m => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vN3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vN3 = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler3D; uniform sampler3D uLamps; varying vec3 vW, vN3;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 p = vW + vN3 * .3; reflectedLight.indirectDiffuse *= mix(1., .58, 1. - smoothstep(${(TOP - .8).toFixed(1)}, ${TOP.toFixed(1)}, vW.y)); reflectedLight.directDiffuse += diffuseColor.rgb * texture(uLamps, vec3((p.x + ${(-BOUNDS.minX).toFixed(1)}) / ${(LX * S).toFixed(1)}, p.y / ${(LY * .5).toFixed(1)}, (p.z + ${(-BOUNDS.minZ).toFixed(1)}) / ${(LZ * S).toFixed(1)})).rgb * ${FULL.toFixed(1)}; }`); }; m.customProgramCacheKey = () => 'shake-lit'; return m; };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(54, 34), litBy(new THREE.MeshStandardMaterial({ map: ground, roughness: .7 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  // The walls: painted plaster panels and dark windows, a band between the storeys, and the names of the floors.
  const PAINT = [['#7b3f55', '#a3596d', '#5a2a3c'], ['#33506b', '#5b7f99', '#33506b'], ['#2f5c50', '#5f9382', '#214439']];
  const wallTex = texture(1024, 1024, (g, w, h) => {
    const m = h / WALL; for (let s = L.floors.length - 1; s >= 0; s--) { g.fillStyle = PAINT[s % 3][0]; g.fillRect(0, h - (s * 6 + 5.5) * m, w, 6 * m); g.fillStyle = '#e9c87a'; g.fillRect(0, h - (s * 6 + 6) * m, w, .5 * m); } g.fillRect(0, 0, w, .3 * m);
    for (let s = 0; s < L.floors.length; s++) for (let x = 0; x < 4; x++) { const y = h - (s * 6 + 4.6) * m, x0 = x * w / 4 + 48, ww = w / 4 - 96, hh = 3.2 * m; g.fillStyle = PAINT[s % 3][1]; g.fillRect(x0 - 14, y - 9, ww + 28, hh + 18); const lit = (x + s) % 2 === 0, gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, lit ? '#ffd48a' : '#1b2a44'); gr.addColorStop(1, lit ? '#e58a4a' : '#2f4468'); g.fillStyle = gr; g.fillRect(x0, y, ww, hh); g.fillStyle = PAINT[s % 3][2]; g.fillRect(x0 + ww / 2 - 5, y, 10, hh); g.fillRect(x0, y + hh * .45, ww, 6); }
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, h - .35 * m, w, .35 * m);
  });
  const walls = []; const plane = (w, x, z, ry) => { const g = new THREE.PlaneGeometry(w, WALL); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * w / 16); walls.push(g.rotateY(ry).translate(x, WALL / 2, z)); };
  plane(54, 0, -17, 0); plane(54, 0, 17, Math.PI); plane(34, -27, 0, Math.PI / 2); plane(34, 27, 0, -Math.PI / 2);
  const wall = new THREE.Mesh(merge(walls), litBy(new THREE.MeshStandardMaterial({ map: wallTex, roughness: .85 }))); wall.receiveShadow = true; root.add(wall);
  // The storeys still to come stand over the roof as bare steel, their beams strung with lamps.
  const steel = [], bulbs = []; const beam = (w, h, d, x, y, z) => steel.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  for (const x of [-27, -13.5, 0, 13.5, 27]) for (const z of [-17, 17]) beam(.5, 36 - WALL, .5, x, (36 + WALL) / 2, z); for (const z of [-5.7, 5.7]) for (const x of [-27, 27]) beam(.5, 36 - WALL, .5, x, (36 + WALL) / 2, z);
  for (let s = L.floors.length; s < 6; s++) { const y = s * PITCH; for (const z of [-17, 17]) { beam(54, .4, .3, 0, y, z); for (let x = -26; x <= 26; x += 2) bulbs.push([x, y - .4, z]); } for (const x of [-27, 27]) { beam(.3, .4, 34, x, y, 0); for (let z = -16; z <= 16; z += 2) bulbs.push([x, y - .4, z]); } }
  const frame = new THREE.Mesh(merge(steel), new THREE.MeshStandardMaterial({ color: 0x8f3a34, roughness: .6, metalness: .2 })); root.add(frame);
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 6, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd08a).multiplyScalar(1.6) }), bulbs.length), M4 = new THREE.Matrix4(); bulbs.forEach((p, i) => bulb.setMatrixAt(i, M4.setPosition(...p))); bulb.frustumCulled = false; root.add(bulb);
  // Names of the storeys on the end walls and over the bays.
  const sign = (text, colour, w, h) => { const t = texture(1024, 128, (g, a, b) => { g.clearRect(0, 0, a, b); g.font = '900 92px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = colour; g.shadowBlur = 22; g.fillStyle = '#fff4dc'; g.fillText(text, a / 2, b / 2 + 4); g.fillText(text, a / 2, b / 2 + 4); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); };
  for (const s of [-1, 1]) for (const [text, y, c] of L.floors.map((y, i) => [`${i + 1}  ${L.storeys[i].name}`, y + (i === L.floors.length - 1 ? 4.4 : 4.7), ['#ff7a4a', '#5fd8ff', '#7dffc0'][i % 3]])) { const m = sign(text, c, 10, 1.25); m.position.set(0, y, s * 16.9); m.rotation.y = s > 0 ? Math.PI : 0; root.add(m); }
  // The sky: sundown, one draw, no fog.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vP; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { vec3 p = normalize(vP); float y = max(p.y, 0.); vec3 c = mix(vec3(1., .5, .24), vec3(.62, .25, .42), smoothstep(0., .3, y)); c = mix(c, vec3(.13, .17, .4), smoothstep(.22, .85, y)); vec2 q = p.xz / (y + .25) * 2.2; float k = n(q) * .6 + n(q * 2.3) * .3 + n(q * 5.) * .1; c = mix(c, mix(vec3(1., .66, .42), vec3(.42, .3, .5), y), smoothstep(.5, .75, k) * .7 * smoothstep(.02, .2, y));
        float s = max(dot(p, normalize(vec3(-14., 20., 9.))), 0.); c += vec3(1., .7, .4) * (pow(s, 24.) * .25 + pow(s, 600.) * 2.); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); sky.renderOrder = -10; root.add(sky);

  // ---------------------------------------------------------------- lamps, pads, barriers, springs
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, 1, 6), new THREE.MeshStandardMaterial({ color: 0x2a2226, roughness: .5 }), lamps.length);
  const globe = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps.length), q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), col = new THREE.Color();
  function placeLamps() { lamps.forEach((l, i) => { const on = l.lit, top = l.hold < 0 ? l.y + .3 : (l.hold % NY + (l.hangs ? 0 : 1)) * V, len = Math.abs(top - l.y); globe.setMatrixAt(i, M4.compose(v0.set(l.x, on ? l.y : -50, l.z), q0, v1.set(1, 1, 1))); globe.setColorAt(i, col.setHex(l.color).multiplyScalar(3)); cord.setMatrixAt(i, M4.compose(v0.set(l.x, on ? (l.y + top) / 2 : -50, l.z), q0, v1.set(l.hangs ? .6 : 1.6, len, l.hangs ? .6 : 1.6))); }); globe.instanceMatrix.needsUpdate = cord.instanceMatrix.needsUpdate = true; if (globe.instanceColor) globe.instanceColor.needsUpdate = true; }
  globe.frustumCulled = cord.frustumCulled = false; root.add(globe, cord); placeLamps();
  const flat = (geo, color, opacity, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); root.add(m); return m; };
  const pads = [];   // no capture pads: the map is a free for all
  for (const b of L.barriers) { const h = b.maxY - b.minY, m = new THREE.Mesh(new THREE.PlaneGeometry(9, h), new THREE.MeshBasicMaterial({ color: TEAM[b.side < 0 ? 0 : 1].color, transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.rotation.y = Math.PI / 2; m.position.set((b.minX + b.maxX) / 2, b.minY + h / 2, 0); root.add(m); b.mesh = m; }
  const springs = L.springs.map(s => { const g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(.75, .82, .12, 24), new THREE.MeshStandardMaterial({ color: 0x20343a, roughness: .4 })), top = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .06, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4affd2).multiplyScalar(1.5) })), beam_ = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x4affd2, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); base.position.y = .06; top.position.y = .14; beam_.position.y = 3; g.add(base, top, beam_); g.position.set(s.x, s.y, s.z); root.add(g); return { s, top }; });

  // The scene's own lights, as sundown wants them; put back when the map goes.
  const was = { background: scene.background, fog: scene.fog, lights: [] }; scene.background = new THREE.Color(0x35264a); scene.fog = new THREE.Fog(0x6b4455, 50, 170);
  for (const l of scene.children) if (l.isLight) { was.lights.push([l, l.color.clone(), l.intensity, l.position.clone(), l.groundColor?.clone()]);
    if (l.isHemisphereLight) { l.color.setHex(0xbfc4ff); l.groundColor.setHex(0x8a5a48); l.intensity = 1.35; } else if (l.castShadow) { l.color.setHex(0xffb27a); l.intensity = 3.1; l.position.set(-14, 26, 11); } else { l.color.setHex(0x8fb0ff); l.intensity = .5; } }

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
    if (lightMoved) { lightMoved = false; lightTex.needsUpdate = true; }
    for (const [g, f] of fallers) { f.pivot.position.y = g.y - g.y0; const k = Math.min(1, g.t / g.dur); f.pivot.rotation.set(f.tilt[0] * k * k, 0, f.tilt[1] * k * k); }
    for (const s of springs) s.top.position.y = .14 + (s.s.cool > .35 ? .5 * (s.s.cool - .35) / .35 : 0) + Math.sin(now / 200) * .015;
  }
  const shake = { update, sees, falling, landed, lampAt, stats: () => ({ blocks: blocks.length, stale: stale.size, made: done, spent: +spent.toFixed(1), faces: blocks.reduce((a, b) => a + b.m.geometry.drawRange.count / 6, 0), falling: fallers.size, lamps: lamps.filter(l => l.lit).length }) };
  return {
    root, pads, shake,
    swap() { },   // sides change by the spawns alone (story.js): the building is the same from both
    surfaceOf: (box, p) => { const hit = !box || box === 'floor' ? 'cobble' : box.mat || 'stone'; void p; return { id: hit, hit }; },
    dispose() { W.tell = null; if (shadows) shadows.autoUpdate = autoWas; for (const g of [...fallers.keys()]) landed(g); for (const b of blocks) b.m.geometry.setIndex(null); lightTex.dispose(); scene.background = was.background; scene.fog = was.fog; for (const [l, c, i, p, g] of was.lights) { l.color.copy(c); l.intensity = i; l.position.copy(p); if (g) l.groundColor.copy(g); } void phone; void BAY_X; disposeTree(scene, root); },
  };
}
