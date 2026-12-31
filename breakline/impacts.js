// BREAKLINE part: hits that read by what they hit. Connected through hooks.js (see docs/breakline/README.md).
//
// A bullet that ends on the map leaves a hole that sits on the surface and fades, throws what that surface is made of
// (plaster dust and crumbs, brass sparks, wood splinters, glass glints, stone chips, cloth lint) and sounds like it
// (the recorded metal / stone / wood / dirt groups, bullet-hit-glass, a ricochet now and then off metal). A bullet that
// ends on a fighter flashes their shield shell in the team's colour or puffs off their armour. Spent cases jump out of
// the gun, bounce with a tink and lie on the ground a while; shotgun hulls come out on the pump. Grenades scorch the
// ground and the nearest wall. In the thermal lens fresh hits glow for a moment (thermal.js listens to 'impact').
//
// Material: materialAt(hit) is the one lookup. hit = { box, x, y, z, nx, ny, nz, matId? }. A modelled map that knows
// the surface passes matId (an index into MATS, or a name); otherwise the box's own `mat` (maps.js MAT_OF_TAG), and for
// the shop-front walls the part of the painted front the hit lands on (window, door, awning, sign, brass band).
//
// Cost: three draws (holes, debris, cases), no lights. Holes and debris live on the GPU: each is written once into an
// instanced buffer (only the written range goes up) and moves and fades in its vertex shader on one time uniform, so
// nothing is looped over per frame. Only flying cases are stepped on the CPU (a handful). All pools are fixed, all
// shaders compile in prewarm. Phones get smaller pools and fewer bits per hit.
import { rayBoxes, floorAt, TEAM, BOUNDS, BAY_X } from './arena.js?v=96e16929c737';

export const MATS = ['plaster', 'brass', 'wood', 'glass', 'cobble', 'stone', 'fabric', 'metal', 'paper'];

// How each material takes a bullet. hole: atlas tile; dust/chip colours; n: bits; sparks: hot sparks; snd: [group,
// gain, pitch]; heat: how hot the hit shows in the thermal lens.
const LOOK = {
  plaster: { hole: 0, size: .12, dust: 0xc9b694, dustN: 4, chip: 0xe2d2b2, chipN: 4, chipSize: .022, sparks: 0, snd: ['stone', .4, 1.18], heat: .35 },
  brass:   { hole: 1, size: .07, dust: 0x6b5a40, dustN: 1, chip: 0xffcf70, chipN: 3, chipSize: .012, sparks: 9, snd: ['metal', .45, 1.05], ric: .3, heat: .7 },
  metal:   { hole: 1, size: .07, dust: 0x4a4a4e, dustN: 1, chip: 0xffd090, chipN: 2, chipSize: .012, sparks: 8, snd: ['metal', .45, .92], ric: .3, heat: .7 },
  wood:    { hole: 2, size: .09, dust: 0x8a6a48, dustN: 2, chip: 0xb48a5c, chipN: 5, chipSize: .03, splinter: true, sparks: 0, snd: ['wood', .5, 1], heat: .3 },
  glass:   { hole: 3, size: .2, dust: 0xbfd8e8, dustN: 1, chip: 0xd8f0ff, chipN: 7, chipSize: .016, sparks: 3, sparkColor: 0xe8f6ff, snd: ['bullet-hit-glass', .35, 1], heat: .3 },
  cobble:  { hole: 4, size: .1, dust: 0x77706a, dustN: 3, chip: 0x8a8680, chipN: 4, chipSize: .02, sparks: 2, snd: ['stone', .45, .9], heat: .4 },
  stone:   { hole: 4, size: .1, dust: 0xa09a8c, dustN: 3, chip: 0xb8b0a0, chipN: 4, chipSize: .02, sparks: 2, snd: ['stone', .45, 1], heat: .4 },
  fabric:  { hole: 5, size: .06, dust: 0xd8c8b0, dustN: 2, chip: 0xb03a30, chipN: 2, chipSize: .014, sparks: 0, snd: ['dirt', .3, 1.3], heat: .2 },
  paper:   { hole: 8, size: .078, dust: 0xb8ac94, dustN: 2, chip: 0xcfc4a8, chipN: 3, chipSize: .016, sparks: 0, snd: ['dirt', .3, 1.45], heat: .2 },   // a poster on a wall
};
const LIT = .16;                                // probe light to how bright a hole is drawn
const NAMED = Object.fromEntries(MATS.map((m, i) => [m, i]));

// ---------------------------------------------------------------- the one lookup
// The shop fronts (map-street.js shopfront, map-nuapple.js fronts): bays of about 4.5 m along each wall; in a bay of
// width w, from its left edge as seen from the street: window .095-.59 of w and .62-2.2 m up, door .675-.905 (glass
// pane 1-2.05 m), a wooden bulkhead under the window, the awning's cloth 2.38-2.98 m (it juts .85 m, so the cloth is
// what a bullet meets there), the lit name board 3.15-3.85, brass bands, the upper windows at .3 and .7 of w, 4.75-6.05.
function bayOf(b, hit) {
  const alongX = Math.abs(hit.nz) > .5;       // the long walls face ±z; the bay mouths ±x
  if (alongX ? Math.abs(hit.x) > BAY_X : Math.abs(hit.z) < 4.6) return null;
  const from = alongX ? -BAY_X : hit.z < 0 ? BOUNDS.minZ : 4.6, to = alongX ? BAY_X : hit.z < 0 ? -4.6 : BOUNDS.maxZ;
  const count = Math.max(1, Math.round((to - from) / 4.5)), w = (to - from) / count, p = alongX ? hit.x : hit.z;
  let u = ((p - from) % w) / w;
  // Left as seen from the street: the panels are turned to face out of the wall.
  const facing = alongX ? -Math.sign(hit.z) : -Math.sign(hit.x);
  if (alongX ? facing < 0 : facing > 0) u = 1 - u;
  return { u, w };
}
function shopfront(b, hit) {
  const bay = bayOf(b, hit); if (!bay) return 'plaster';
  const { u, w } = bay, y = hit.y;
  if (y < .62 && u > .07 && u < .62) return 'wood';
  if (y >= .62 && y <= 2.2 && u > .095 && u < .59) return 'glass';
  if (u > .675 && u < .905 && y < 2.22) return y > 1 && y < 2.05 && u > .7 && u < .88 ? 'glass' : 'wood';
  if (y > 2.38 && y < 2.98 && u * w > .25 && u * w < w - .25) return 'fabric';
  if (y > 3.15 && y < 3.85) return y > 3.8 || y < 3.2 ? 'brass' : 'glass';
  if (y > 4.62 && y < 4.75) return 'brass';
  if (y > 4.75 && y < 6.05 && (Math.abs(u * w - w * .3) < .45 || Math.abs(u * w - w * .7) < .45)) return 'glass';
  if (y > 6.9) return 'brass';
  return 'plaster';
}
export function materialAt(hit) {
  if (hit.matId !== undefined && hit.matId !== null) return typeof hit.matId === 'number' ? MATS[hit.matId] || 'plaster' : NAMED[hit.matId] !== undefined ? hit.matId : 'plaster';
  const b = hit.box;
  if (!b || b === 'floor') return 'cobble';
  let m = b.mat;
  if (!m) m = b.kind === 'barrier' ? 'energy' : b.kind === 'wall' ? 'stone' : b.kind === 'post' || b.kind === 'step' ? 'metal' : 'stone';   // maps without materials (the Proving Hall)
  if (m === 'shopfront') return shopfront(b, hit);
  // A brass band runs round the top edge of most blocks (map-nuapple.js trim).
  if (m !== 'energy' && hit.ny < .5 && hit.y > b.maxY - .07 && b.kind !== 'wall' && (m === 'plaster' || m === 'wood' || m === 'stone')) return 'brass';
  return m;
}

export function install(ctx) {
  const { THREE, hooks, scene, game } = ctx;
  if (new URLSearchParams(location.search).get('hits') === '0') return;   // ?hits=0: the plain sparks, for A/B timing
  const lite = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
  const HOLES = lite ? 64 : 320, BITS = lite ? 240 : 720, CASES = lite ? 20 : 64, HOLE_LIFE = lite ? 18 : 75, CASE_LIFE = lite ? 8 : 24;
  const PARK = -500;
  let T = 0;                                    // the effects' clock (seconds), advanced by drawn frames
  const uTime = { value: 0 };

  // ---------------------------------------------------------------- the hole atlas, drawn once (4 x 3 tiles of 128 px)
  const atlas = (() => {
    const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 3; const g = c.getContext('2d');
    let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const at = (i, fn) => { g.save(); g.translate((i % 4) * S + S / 2, ((i / 4) | 0) * S + S / 2); fn(); g.restore(); };
    const radial = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [k, col] of stops) gr.addColorStop(k, col); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill(); };
    const ragged = (r, jag, n = 18) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.283, rr = r * (1 - jag + rand() * jag * 2); i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); };
    // A chipped crater, dark to the middle: a faint ring of soot, a broken edge, the floor of the chip, the deep core. The
    // edge is only a little paler than the wall and never a whole ring, or a hole reads as a flower.
    const crater = (rim, floor, core, edge, ground, jag, n) => {
      radial(rim + 24, [[0, 'rgba(20,16,12,.5)'], [.5, 'rgba(24,19,14,.3)'], [1, 'rgba(24,19,14,0)']]);
      for (let i = 0; i < 9; i++) { const a = rand() * 6.28, d = rim * (.72 + rand() * .3); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(rand() * 6); g.fillStyle = edge; ragged(rim * (.16 + rand() * .2), .45, 6); g.fill(); g.restore(); }
      g.fillStyle = ground; ragged(rim, jag, n); g.fill(); g.fillStyle = 'rgba(38,30,23,.75)'; ragged(floor, jag, n - 4); g.fill(); g.fillStyle = 'rgba(7,5,4,.96)'; ragged(core, jag, 11); g.fill();
    };
    const crack = (from, to, n) => { g.strokeStyle = 'rgba(22,17,13,.6)'; g.lineWidth = 1.2; for (let i = 0; i < n; i++) { let a = rand() * 6.28; g.beginPath(); g.moveTo(Math.cos(a) * from, Math.sin(a) * from); for (let k = 1; k <= 3; k++) { a += (rand() - .5) * .35; const d = from + (to - from) * k / 3 * (.7 + rand() * .3); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); } };
    // 0 plaster: a chipped crater with hairline cracks
    at(0, () => { crater(27, 18, 10, 'rgba(196,184,160,.75)', 'rgba(112,98,78,.95)', .26, 17); crack(18, 56, 4); });
    // 1 metal: a bright scuffed ring round a dark dent
    at(1, () => { radial(60, [[0, 'rgba(0,0,0,0)'], [.45, 'rgba(255,236,190,.85)'], [.62, 'rgba(200,170,110,.5)'], [1, 'rgba(60,50,30,0)']]); radial(26, [[0, 'rgba(15,12,10,1)'], [.8, 'rgba(60,48,30,.9)'], [1, 'rgba(90,70,40,0)']]); });
    // 2 wood: a dark hole with torn grain either side (the grain runs up the tile)
    at(2, () => { g.fillStyle = 'rgba(214,170,120,.7)'; for (let i = 0; i < 10; i++) { const x = (rand() - .5) * 36, l = 30 + rand() * 30; g.fillRect(x, -l, 3 + rand() * 4, l * 2); } g.fillStyle = 'rgba(30,18,10,.85)'; ragged(24, .35, 14); g.fill(); radial(14, [[0, 'rgba(5,3,2,1)'], [1, 'rgba(20,12,6,.9)']]); });
    // 3 glass: a star of cracks and rings round a small clean hole
    at(3, () => { g.strokeStyle = 'rgba(235,248,255,.85)'; g.lineWidth = 1.6; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28 + rand() * .3, l = 32 + rand() * 30; g.beginPath(); g.moveTo(0, 0); let x = 0, y = 0; for (let s = 1; s <= 4; s++) { x = Math.cos(a + (rand() - .5) * .2) * l * s / 4; y = Math.sin(a + (rand() - .5) * .2) * l * s / 4; g.lineTo(x, y); } g.stroke(); }
      g.lineWidth = 1; for (const r of [12, 22, 34]) { g.beginPath(); for (let i = 0; i <= 13; i++) { const a = i / 13 * 6.28, rr = r * (.8 + rand() * .4); i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); }
      radial(13, [[0, 'rgba(240,250,255,.9)'], [.5, 'rgba(20,24,28,.95)'], [1, 'rgba(200,230,250,.4)']]); });
    // 4 stone: a lighter chipped crater
    at(4, () => { crater(24, 15, 8, 'rgba(168,164,154,.7)', 'rgba(92,88,82,.95)', .32, 12); });
    // 5 fabric: a frayed tear
    at(5, () => { g.strokeStyle = 'rgba(20,12,10,.8)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { const a = rand() * 6.28; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * (22 + rand() * 16), Math.sin(a) * (22 + rand() * 16)); g.stroke(); } radial(20, [[0, 'rgba(0,0,0,1)'], [.8, 'rgba(10,6,4,.9)'], [1, 'rgba(10,6,4,0)']]); });
    // 6 scorch: soot that thins out in streaks
    at(6, () => { radial(62, [[0, 'rgba(8,6,5,.92)'], [.45, 'rgba(18,14,10,.75)'], [.8, 'rgba(30,24,18,.3)'], [1, 'rgba(30,24,18,0)']]); g.strokeStyle = 'rgba(12,10,8,.18)'; g.lineCap = 'round'; for (let i = 0; i < 40; i++) { const a = rand() * 6.28, l = 34 + rand() * 26; g.lineWidth = 3 + rand() * 7; g.beginPath(); g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke(); } });
    // 7 a second plaster hole, smaller crater
    at(7, () => { crater(20, 14, 9, 'rgba(190,178,154,.7)', 'rgba(104,90,72,.95)', .3, 14); crack(14, 40, 2); });
    // 8 paper: a small punched hole, the paper torn back in a few short pale tongues of different lengths
    at(8, () => { radial(34, [[0, 'rgba(10,8,8,.45)'], [1, 'rgba(10,8,8,0)']]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rand() * .7, l = 17 + rand() * rand() * 22, w = .16 + rand() * .2; g.fillStyle = i % 3 ? 'rgba(186,176,152,.95)' : 'rgba(120,110,94,.95)'; g.beginPath(); g.moveTo(Math.cos(a - w) * 12, Math.sin(a - w) * 12); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + w) * 12, Math.sin(a + w) * 12); g.fill(); }
      g.fillStyle = 'rgba(6,5,5,.98)'; ragged(14, .28, 11); g.fill(); crack(14, 34, 2); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();

  const FOG = { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 } };
  const fogVS = '\n#include <fog_pars_vertex>\n', fogFS = '\n#include <fog_pars_fragment>\n';

  // ---------------------------------------------------------------- holes and scorches: one instanced draw
  const holeGeo = new THREE.InstancedBufferGeometry(); holeGeo.copy(new THREE.PlaneGeometry(1, 1));
  const hM = new Float32Array(HOLES * 12), hI = new Float32Array(HOLES * 4).fill(-1e9);   // matrix rows (3 x vec4: x axis+px, y axis+py, z axis+pz); tile + how lit it is (0-.98), born, life, dim
  const hInfo = new THREE.InstancedBufferAttribute(hI, 4);
  // vec4 x3 as one attribute is not allowed: three of them, sharing the array.
  const hBuf = new THREE.InstancedInterleavedBuffer(hM, 12);
  holeGeo.setAttribute('aX', new THREE.InterleavedBufferAttribute(hBuf, 4, 0)); holeGeo.setAttribute('aY', new THREE.InterleavedBufferAttribute(hBuf, 4, 4)); holeGeo.setAttribute('aZ', new THREE.InterleavedBufferAttribute(hBuf, 4, 8));
  holeGeo.setAttribute('aInfo', hInfo); holeGeo.instanceCount = HOLES;
  hBuf.setUsage(THREE.DynamicDrawUsage); hInfo.setUsage(THREE.DynamicDrawUsage);
  const holeMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas }, uTime, ...FOG }, transparent: true, depthWrite: false, fog: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: `attribute vec4 aX, aY, aZ, aInfo; uniform float uTime; varying vec2 vUv; varying float vA, vL; ${fogVS}
      void main() {
        float age = uTime - aInfo.y; vA = clamp((aInfo.z - age) / 4., 0., 1.) * step(0., age) * aInfo.w;
        float tile = floor(aInfo.x); vL = fract(aInfo.x); vUv = (uv + vec2(mod(tile, 4.), 2. - floor(tile / 4.))) / vec2(4., 3.);
        vec3 p = vec3(aX.w, aY.w, aZ.w) + aX.xyz * position.x + aY.xyz * position.y;
        vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = vA > 0. ? projectionMatrix * mvPosition : vec4(2., 2., 2., 1.);
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vA, vL; ${fogFS}
      void main() { vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb * vL, c.a * vA); if (gl_FragColor.a < .01) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const holes = new THREE.Mesh(holeGeo, holeMat); holes.frustumCulled = false; holes.renderOrder = 1; holes.name = 'impact holes'; scene.add(holes);
  let holeAt = 0, hLo = 1e9, hHi = -1;
  const U = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
  function hole(x, y, z, nx, ny, nz, size, tile, life = HOLE_LIFE, dim = 1, lift = .004, lit = .8) {
    const i = holeAt++ % HOLES, o = i * 12, a = Math.random() * 6.283, c = Math.cos(a) * size, s = Math.sin(a) * size;
    N.set(nx, ny, nz); U.crossVectors(Math.abs(ny) > .9 ? X : UP, N).normalize(); V.crossVectors(N, U);
    // x axis = (U c + V s), y axis = (-U s + V c): a random turn, so neighbouring holes differ.
    hM[o] = U.x * c + V.x * s; hM[o + 1] = U.y * c + V.y * s; hM[o + 2] = U.z * c + V.z * s; hM[o + 3] = x + nx * lift;
    hM[o + 4] = -U.x * s + V.x * c; hM[o + 5] = -U.y * s + V.y * c; hM[o + 6] = -U.z * s + V.z * c; hM[o + 7] = y + ny * lift;
    hM[o + 8] = nx; hM[o + 9] = ny; hM[o + 10] = nz; hM[o + 11] = z + nz * lift;
    hI[i * 4] = tile + lit; hI[i * 4 + 1] = T; hI[i * 4 + 2] = life; hI[i * 4 + 3] = dim;
    hLo = Math.min(hLo, i); hHi = Math.max(hHi, i);
  }

  // ---------------------------------------------------------------- debris: dust, chips and splinters, moved on the GPU
  // per bit: p0 (xyz) + kind; v (xyz) + size; born, life, spin, floor; colour (rgb) + alpha
  const STRIDE = 16, dA = new Float32Array(BITS * STRIDE); for (let i = 0; i < BITS; i++) dA[i * STRIDE + 8] = -1e9;
  const dBuf = new THREE.InstancedInterleavedBuffer(dA, STRIDE); dBuf.setUsage(THREE.DynamicDrawUsage);
  const bitGeo = new THREE.InstancedBufferGeometry(); bitGeo.copy(new THREE.PlaneGeometry(1, 1));
  bitGeo.setAttribute('aP', new THREE.InterleavedBufferAttribute(dBuf, 4, 0)); bitGeo.setAttribute('aV', new THREE.InterleavedBufferAttribute(dBuf, 4, 4));
  bitGeo.setAttribute('aT', new THREE.InterleavedBufferAttribute(dBuf, 4, 8)); bitGeo.setAttribute('aC', new THREE.InterleavedBufferAttribute(dBuf, 4, 12)); bitGeo.instanceCount = BITS;
  const bitMat = new THREE.ShaderMaterial({
    uniforms: { uTime, ...FOG }, transparent: true, depthWrite: false, fog: true,
    vertexShader: `attribute vec4 aP, aV, aT, aC; uniform float uTime; varying vec2 vUv; varying vec4 vC; varying float vKind; ${fogVS}
      void main() {
        float age = uTime - aT.x, k = age / aT.y;
        vUv = position.xy; vKind = aP.w; vC = aC;
        if (age < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 p; float size = aV.w, a = 1.;
        if (aP.w < .5) {            // dust: drifts out, slows, rises a little, grows and thins
          p = aP.xyz + aV.xyz * (1. - exp(-4. * age)) / 4. + vec3(0., .18 * age, 0.);
          size *= 1. + 2.6 * sqrt(k); a = pow(1. - k, 1.6);
        } else {                    // chips and splinters: thrown, falling, stopped by the ground they started over
          p = aP.xyz + aV.xyz * age + vec3(0., -4.9 * age * age, 0.); p.y = max(p.y, aT.w + .01);
          a = 1. - smoothstep(.75, 1., k);
        }
        vec4 mvPosition = viewMatrix * vec4(p, 1.);
        float r = aT.z * age; vec2 q = mat2(cos(r), sin(r), -sin(r), cos(r)) * position.xy;
        if (aP.w > 1.5) q.y *= 3.2;   // splinters are long
        mvPosition.xy += q * size; vC.a *= a;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vUv; varying vec4 vC; varying float vKind; ${fogFS}
      void main() {
        float d = length(vUv) * 2.;
        float a = vKind < .5 ? (1. - smoothstep(.2, 1., d)) * .55 : step(abs(vUv.x) + abs(vUv.y) * .8, .5);
        a *= vC.a; if (a < .01) discard;
        float shade = vKind < .5 ? 1. - d * .25 : .75 + .5 * vUv.y;
        gl_FragColor = vec4(vC.rgb * shade, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const bits = new THREE.Mesh(bitGeo, bitMat); bits.frustumCulled = false; bits.renderOrder = 2; bits.name = 'impact debris'; scene.add(bits);
  let bitAt = 0, dLo = 1e9, dHi = -1; const col = new THREE.Color();
  // kind 0 dust, 1 chip, 2 splinter
  function bit(kind, x, y, z, vx, vy, vz, size, life, color, alpha = 1, floor = 0) {
    const i = bitAt++ % BITS, o = i * STRIDE; col.setHex(color);
    dA[o] = x; dA[o + 1] = y; dA[o + 2] = z; dA[o + 3] = kind; dA[o + 4] = vx; dA[o + 5] = vy; dA[o + 6] = vz; dA[o + 7] = size;
    dA[o + 8] = T; dA[o + 9] = life; dA[o + 10] = (Math.random() - .5) * 30; dA[o + 11] = floor;
    dA[o + 12] = col.r; dA[o + 13] = col.g; dA[o + 14] = col.b; dA[o + 15] = alpha;
    dLo = Math.min(dLo, i); dHi = Math.max(dHi, i);
  }
  // A spray off a surface: mostly along the normal, spread round it.
  function spray(kind, n, x, y, z, nx, ny, nz, speed, size, life, color, alpha, floor) {
    for (let i = 0; i < n; i++) {
      const sx = (Math.random() - .5) * 1.6, sy = (Math.random() - .5) * 1.6 + .5, sz = (Math.random() - .5) * 1.6, sp = speed * (.5 + Math.random() * .8);
      bit(kind, x + nx * .02, y + ny * .02, z + nz * .02, (nx + sx) * sp, (ny + sy) * sp, (nz + sz) * sp, size * (.7 + Math.random() * .6), life * (.7 + Math.random() * .5), color, alpha, floor);
    }
  }

  // ---------------------------------------------------------------- spent cases: one instanced draw, stepped while they fly
  const caseGeo = new THREE.CylinderGeometry(1, 1, 1, 8); caseGeo.rotateZ(Math.PI / 2);   // lies along x
  const caseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .32, metalness: .85, emissive: 0x3a2610 });
  const cases = new THREE.InstancedMesh(caseGeo, caseMat, CASES); cases.frustumCulled = false; cases.name = 'spent cases';
  cases.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const C = Array.from({ length: CASES }, () => ({ on: false, fly: false, x: 0, y: PARK, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, roll: 0, spin: 0, floor: 0, born: -1e9, bounces: 0, len: .02, r: .005 }));
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3();
  const BRASS = new THREE.Color(0xd9a850), HULL = new THREE.Color(0xb02a22);
  for (let i = 0; i < CASES; i++) { M4.makeScale(0, 0, 0); M4.setPosition(0, PARK, 0); cases.setMatrixAt(i, M4); cases.setColorAt(i, BRASS); }
  scene.add(cases);
  let caseAt = 0, cLo = 1e9, cHi = -1;
  function placeCase(i) {
    const c = C[i];
    if (!c.on) { M4.makeScale(0, 0, 0); M4.setPosition(0, PARK, 0); }
    else { E.set(0, c.yaw, c.roll, 'YXZ'); Q.setFromEuler(E); M4.compose(P3.set(c.x, c.y, c.z), Q, S3.set(c.len, c.r, c.r)); }
    cases.setMatrixAt(i, M4); cLo = Math.min(cLo, i); cHi = Math.max(cHi, i);
  }
  function eject(x, y, z, vx, vy, vz, hull, rifle) {
    const i = caseAt++ % CASES, c = C[i];
    Object.assign(c, { on: true, fly: true, x, y, z, vx, vy, vz, yaw: Math.random() * 6.28, roll: Math.random() * 6.28, spin: 14 + Math.random() * 16, born: T, bounces: 0,
      len: hull ? .07 : rifle ? .055 : .03, r: hull ? .013 : rifle ? .0075 : .0065, floor: floorAt(ctx.L.boxes, x, z, y) });
    cases.setColorAt(i, hull ? HULL : BRASS); cases.instanceColor.needsUpdate = true;
    placeCase(i);
  }
  let lastTink = 0;
  function stepCases(dt) {
    for (let i = 0; i < CASES; i++) {
      const c = C[i]; if (!c.on) continue;
      if (!c.fly) { if (T - c.born > CASE_LIFE) { c.on = false; placeCase(i); } continue; }
      c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.yaw += c.spin * .4 * dt; c.roll += c.spin * dt;
      if (c.y - c.r <= c.floor) {
        c.y = c.floor + c.r;
        if (c.vy < -.6 && c.bounces < 3) {
          c.vy = -c.vy * .32; c.vx *= .55; c.vz *= .55; c.spin *= .6; c.bounces++;
          if (T - lastTink > .045 && near(c.x, c.y, c.z, 14)) { lastTink = T; ctx.snd('casing', c.x, c.y, c.z, c.r > .01 ? .25 : .18, c.r > .01 ? .75 : 1 + Math.random() * .15); }
        } else { c.fly = false; c.vy = 0; c.roll = Math.round(c.roll / Math.PI) * Math.PI; c.born = T; }   // comes to rest lying on its side
      }
      placeCase(i);
    }
  }

  // ---------------------------------------------------------------- what a hit does
  const cam = ctx.camera;
  const near = (x, y, z, d) => (cam.position.x - x) ** 2 + (cam.position.y - y) ** 2 + (cam.position.z - z) ** 2 < d * d;
  let lastSnd = 0;
  function sound(key, x, y, z, gain, pitch) {
    if (T - lastSnd < .03 || !near(x, y, z, 40)) return; lastSnd = T;
    ctx.snd(key, x, y, z, gain, pitch * (.94 + Math.random() * .12));
  }
  // How bright a hole is drawn: the map's own baked light just in front of it (the holes are not lit by the scene).
  const lp = [0, 0, 0];
  function litAt(x, y, z) { if (!ctx.lightAt) return .8; ctx.lightAt(x, y, z, lp); return Math.max(.08, Math.min(.9, (lp[0] + lp[1] + lp[2]) / 3 * LIT)); }
  function surfaceHit(mat, x, y, z, nx, ny, nz, { scale = 1, quiet = false, lift = .004 } = {}) {
    const S = LOOK[mat] || LOOK.plaster, far = !near(x, y, z, 30), cut = lite || far ? .5 : 1, floor = floorAt(ctx.L.boxes, x, z, y + .05);
    const tile = mat === 'plaster' && Math.random() < .5 ? 7 : S.hole;
    hole(x, y, z, nx, ny, nz, S.size * 1.6 * scale * (.85 + Math.random() * .3), tile, HOLE_LIFE, 1, lift, litAt(x + nx * .4, y + ny * .4, z + nz * .4));
    if (S.dustN) spray(0, Math.max(1, Math.round(S.dustN * cut)), x, y, z, nx, ny, nz, 1.6, .09 * scale, .9, S.dust, .55, floor);
    if (S.chipN) spray(S.splinter ? 2 : 1, Math.max(1, Math.round(S.chipN * cut)), x, y, z, nx, ny, nz, 3.4, S.chipSize, .9, S.chip, 1, floor);
    const fx = ctx.fx;
    if (S.sparks) {
      if (fx) {   // hot streaks that fall, and for an instant the light they throw on the surface
        fx.sparks(x + nx * .03, y + ny * .03, z + nz * .03, nx, ny, nz, Math.max(2, Math.round(S.sparks * cut)), S.sparkColor || 0xffc878, S.sparks > 4 ? 6 : 3.5, S.sparks > 4 ? 3.2 : 1.6);
        if (S.sparks > 4 && !far) { fx.glow(x, y, z, nx, ny, nz, .35, 0xffb060, 1.1, .09); fx.light(x + nx * .1, y + ny * .1, z + nz * .1, 1.6, 0xffb060, .7, .08); }
      } else ctx.burst(x + nx * .03, y + ny * .03, z + nz * .03, S.sparkColor || 0xffd27a, Math.max(2, Math.round(S.sparks * cut)), 4.5, .05, .22);
    }
    if (fx && !far) {
      // What hangs in the air after: a slow lit cloud of plaster or stone dust, glints of glass falling.
      if (mat === 'plaster' || mat === 'stone' || mat === 'cobble') fx.smoke(x + nx * .08, y + ny * .08, z + nz * .08, nx * .9 + (Math.random() - .5) * .4, ny * .9 + .1, nz * .9 + (Math.random() - .5) * .4, .34 * scale, lite ? 1.2 : 2, .8, .3, S.dust);
      else if (mat === 'wood') fx.smoke(x + nx * .06, y + ny * .06, z + nz * .06, nx * .6, ny * .6 + .1, nz * .6, .2 * scale, 1, .7, .2, S.dust);
      else if (mat === 'glass') fx.shards(x + nx * .04, y + ny * .04, z + nz * .04, nx, ny, nz, lite ? 3 : 6);
    }
    if (!quiet) { sound(S.snd[0], x, y, z, S.snd[1], S.snd[2]); if (S.ric && Math.random() < S.ric) ctx.snd('ricochet', x, y, z, .3); }
    hooks.emit('impact', x, y, z, S.heat, mat);
  }

  // Where on a box the line came in, and which way that face looks.
  function faceOf(b, ox, oy, oz, dx, dy, dz) {
    let best = -1e9, n = [0, 1, 0];
    for (const [o, d, lo, hi, axis] of [[ox, dx, b.minX, b.maxX, 0], [oy, dy, b.minY, b.maxY, 1], [oz, dz, b.minZ, b.maxZ, 2]]) {
      if (Math.abs(d) < 1e-9) continue;
      const t = ((d > 0 ? lo : hi) - o) / d; if (t > best) { best = t; n = [0, 0, 0]; n[axis] = d > 0 ? -1 : 1; }
    }
    return n;
  }
  const hit = { box: null, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, matId: undefined };
  // The awnings over the shop fronts are cloth in front of the wall: a bullet that crosses one marks it on its way.
  function throughAwning(ox, oy, oz, dx, dy, dz, len) {
    if (ctx.L.id !== 'nuapple') return;
    const K = .36 / .85, nl = Math.hypot(K, 1);   // the cloth drops .36 m over the .85 m it juts: y + K * out = 2.98
    for (const [axis, wall] of [[2, BOUNDS.minZ], [2, BOUNDS.maxZ], [0, -BAY_X], [0, BAY_X]]) {
      const inward = wall < 0 ? 1 : -1, o = axis ? oz : ox, d = axis ? dz : dx, den = dy + K * d * inward;
      if (Math.abs(den) < 1e-6) continue;
      const t = (2.98 - oy - K * (o - wall) * inward) / den; if (t <= .3 || t >= len - .02) continue;
      const out = (o + d * t - wall) * inward; if (out < .02 || out > .85) continue;
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      if (axis === 0 && Math.abs(z) < 4.6 || axis === 2 && Math.abs(x) > BAY_X) continue;
      const probe = { nx: axis ? 0 : inward, ny: 0, nz: axis ? inward : 0, x, y: 2.7, z };
      if (shopfront(null, probe) !== 'fabric') continue;
      // hit from below, the hole shows on the cloth's underside
      const s = dy * 1 + K * d * inward > 0 ? -1 : 1;
      surfaceHit('fabric', x, y, z, s * (axis ? 0 : inward * K) / nl, s / nl, s * (axis ? inward * K : 0) / nl, { quiet: false });
    }
  }
  function onWall(f, ex, ey, ez) {
    const [ox, oy, oz] = ctx.eyeOf(f); let dx = ex - ox, dy = ey - oy, dz = ez - oz; const len = Math.hypot(dx, dy, dz); if (len < .05) return;
    dx /= len; dy /= len; dz /= len;
    const r = rayBoxes(ctx.L.boxes, ox, oy, oz, dx, dy, dz, len + .2), b = r.box;
    let n; if (!b || b === 'floor') n = [0, 1, 0]; else n = faceOf(b, ox, oy, oz, dx, dy, dz);
    hit.box = b; hit.x = ex; hit.y = ey; hit.z = ez; [hit.nx, hit.ny, hit.nz] = n; hit.matId = undefined; let proud = 0;
    // Where the Form look is drawn (map-nuapple.js), its own surface table names what the bullet meets; the shop fronts keep
    // the finer lookup by point below (glass, door, awning), as the table holds one surface per box side, unless the point is on
    // one of the Form look's props.
    if (b && b !== 'floor') { const s = ctx.surfaceOf?.(b, hit); proud = s?.proud || 0; if (s?.form && (b.mat !== 'shopfront' || s.prop)) hit.matId = s.id === 'paper' ? 'paper' : s.hit === 'cloth' ? 'fabric' : s.hit; }   // a prop on a shop front (a poster, a sign) counts too
    throughAwning(ox, oy, oz, dx, dy, dz, len);
    const mat = materialAt(hit);
    if (mat === 'energy') {   // the light barriers: a splash of the team's light, nothing left behind
      ctx.burst(ex, ey, ez, TEAM[b.side < 0 ? 0 : 1].color, lite ? 4 : 8, 3, .06, .3); sound('electric-zap', ex, ey, ez, .15, 1.4); hooks.emit('impact', ex, ey, ez, .5, mat); return;
    }
    // Keep the hole on the face it hit: slid in from the edges of a narrow post or block.
    let x = ex, y = ey, z = ez;
    if (b && b !== 'floor') { const m = .05; if (!n[0]) x = Math.min(b.maxX - m, Math.max(b.minX + m, x)); if (!n[1]) y = Math.min(b.maxY - m, Math.max(b.minY + m, y)); if (!n[2]) z = Math.min(b.maxZ - m, Math.max(b.minZ + m, z)); }
    // The shop fronts stand proud of their wall box (map-street.js relief): the hole goes on the front, not behind it.
    const lift = b && b.mat === 'shopfront' ? ({ glass: .045, wood: .07, brass: .21, fabric: .02 })[mat] || .016 : .004 + proud;
    surfaceHit(mat, x, y, z, n[0], n[1], n[2], { lift });
  }
  // A hit on a fighter: the shield shell flashes and crackles; on bare armour, a dark puff and a fleck of plate.
  function onFighter(f, ex, ey, ez) {
    let o = null, best = .8;
    for (const g of game.fighters) { if (!g.alive || g === f) continue; const d = Math.hypot(g.x - ex, g.z - ez) + Math.max(0, g.y - ey, ey - g.y - 1.9); if (d < best) { best = d; o = g; } }
    if (!o) return;
    const [ox, , oz] = ctx.eyeOf(f), back = Math.hypot(ox - ex, oz - ez) || 1, nx = (ox - ex) / back, nz = (oz - ez) / back;
    const me = o === game.me, head = ey > o.y + (o.crouch > .5 ? 1.1 : 1.5);
    if (o.shield > 0) {
      const c = TEAM[o.team].color;
      if (ctx.fx) { ctx.fx.sparks(ex, ey, ez, nx, .2, nz, lite ? 3 : 6, c, 3.5, 2.2); ctx.fx.glow(ex + nx * .05, ey, ez + nz * .05, nx, 0, nz, .28, c, 1.2, .1); }   // the shell itself ripples (fx.js)
      else { ctx.burst(ex, ey, ez, c, lite ? 5 : 11, 3.2, .07, .28); ctx.burst(ex, ey, ez, 0xffffff, lite ? 1 : 3, 5, .05, .12); }
      if (!me) sound('electric-zap', ex, ey, ez, .18, 1.25);
      hooks.emit('impact', ex, ey, ez, .9, 'shield');
    } else {
      const floor = floorAt(ctx.L.boxes, ex, ez, ey);
      spray(0, lite ? 1 : 2, ex, ey, ez, nx, 0, nz, 1.2, .08, .6, 0x2a201c, .7, floor);
      spray(1, lite ? 1 : 3, ex, ey, ez, nx, 0, nz, 2.6, .014, .6, head ? 0x8a8f98 : 0x55504c, 1, floor);
      if (ctx.fx) {   // stylised: a quick dark-red mist and a few sparks off the plate, nothing that stays
        ctx.fx.smoke(ex + nx * .05, ey, ez + nz * .05, nx * 1.2, .2, nz * 1.2, .16, .45, .5, .5, 0x7a1c1c);
        ctx.fx.sparks(ex, ey, ez, nx, .1, nz, lite ? 1 : 3, 0xffb070, 3, 1.6);
      } else ctx.burst(ex, ey, ez, 0xffb070, lite ? 1 : 3, 3, .05, .14);
      if (!me) sound(head ? 'head' : 'body', ex, ey, ez, head ? .4 : .3, 1);
      hooks.emit('impact', ex, ey, ez, 1, 'body');
    }
  }

  // ---------------------------------------------------------------- the hooks
  ctx.hitFx = true;   // main.js leaves its plain wall spark to this part
  // list(): the holes showing now, as [tile, x, y, z, age] (for tools)
  const list = () => { const out = []; for (let i = 0; i < HOLES; i++) { const age = T - hI[i * 4 + 1]; if (age >= 0 && age < hI[i * 4 + 2]) out.push([Math.floor(hI[i * 4]), +hM[i * 12 + 3].toFixed(2), +hM[i * 12 + 7].toFixed(2), +hM[i * 12 + 11].toFixed(2), +age.toFixed(1)]); } return out; };
  // The breakable building (shake-world.js): a hole goes with the wall it was in. heal(world): those with no cell behind them.
  function heal(W) { let any = false; for (let i = 0; i < HOLES; i++) { if (T - hI[i * 4 + 1] > hI[i * 4 + 2]) continue; const o = i * 12, x = hM[o + 3] - hM[o + 8] * .1, y = hM[o + 7] - hM[o + 9] * .1, z = hM[o + 11] - hM[o + 10] * .1, a = Math.floor((x + 27) * 2), b = Math.floor((z + 17) * 2); if (y > 0 && a >= 0 && b >= 0 && a < W.NX && b < W.NZ && !W.solidAt(a, b, Math.floor(y * 4))) { hI[i * 4 + 2] = 0; hLo = Math.min(hLo, i); hHi = Math.max(hHi, i); any = true; } } return any; }
  function clear() { for (let i = 0; i < HOLES; i++) hI[i * 4 + 2] = 0; hLo = 0; hHi = HOLES - 1; }
  // A wall of boxes cut by a blast (breach-view.js): the marks on what went, go. h: [minX, minY, minZ, maxX, maxY, maxZ].
  function wipe(h) { for (let i = 0; i < HOLES; i++) { if (T - hI[i * 4 + 1] > hI[i * 4 + 2]) continue; const o = i * 12, x = hM[o + 3], y = hM[o + 7], z = hM[o + 11]; if (x > h[0] - .05 && x < h[3] + .05 && y > h[1] - .05 && y < h[4] + .05 && z > h[2] - .05 && z < h[5] + .05) { hI[i * 4 + 2] = 0; hLo = Math.min(hLo, i); hHi = Math.max(hHi, i); } } }
  ctx.impacts = { heal, clear, wipe, materialAt, surfaceHit, hole, eject, list, caseList: () => C.filter(c => c.on).map(c => [+c.x.toFixed(2), +c.y.toFixed(3), +c.z.toFixed(2), c.fly ? 'fly' : 'rest']), stats: () => ({ holes: Math.min(holeAt, HOLES), bits: Math.min(bitAt, BITS), cases: C.filter(c => c.on).length, flying: C.filter(c => c.fly).length, pools: { HOLES, BITS, CASES }, lite, pending: pending.length, clock: +T.toFixed(2) }) };
  hooks.on('shot', (f, ex, ey, ez, wall) => {
    if (wall) onWall(f, ex, ey, ez);
    else onFighter(f, ex, ey, ez);
  });

  // Cases: thrown to the right and up from the breech; a shotgun's hull comes out on the pump, a bolt rifle's on the bolt.
  const pending = [];
  hooks.on('fire', (f, w, W) => {
    // A weapon may say what it throws out: W.case = 'pistol' | 'rifle' | 'hull' | 'none' (a revolver keeps its cases).
    if (!W || W.case === 'none' || ctx.feel?.replaying?.()) return;
    const me = f === game.me;
    if (!me && !near(f.x, f.y, f.z, 28)) return;
    const kind = W.case || (W.pellets ? 'hull' : W.zoom >= 1.6 ? 'rifle' : 'pistol'), hull = kind === 'hull', rifle = kind === 'rifle';
    const delay = W.pump ? .42 : W.zoom >= 4 && W.rate > .5 ? .55 : 0;   // on the pump, on the bolt
    pending.push({ at: T + delay, f, me, hull, rifle });
  });
  function ejectNow(p) {
    const f = p.f; if (!f.alive && !p.me) return;
    const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), fx = sy * Math.cos(f.pitch || 0), fz = cy * Math.cos(f.pitch || 0), rx = cy, rz = -sy;
    let x, y, z;
    if (p.me) { const [ex, ey, ez] = ctx.eyeOf(f); x = ex + fx * .45 + rx * .2; y = ey - .06; z = ez + fz * .45 + rz * .2; }   // clear of the gun drawn over the view, so the case is seen leaving
    else { const m = f.fig.muzzle(); x = m.x - fx * .32 + rx * .04; y = m.y + .03; z = m.z - fz * .32 + rz * .04; }
    const out = 1.5 + Math.random() * .9, up = (p.me ? 1.9 : 1.3) + Math.random() * .8, bwd = -.2 - Math.random() * .4;
    eject(x, y, z, rx * out + fx * bwd + (f.vx || 0), up, rz * out + fz * bwd + (f.vz || 0), p.hull, p.rifle);
  }

  // Grenades: a scorch on the ground under the blast and on any wall close by, a ring of thrown grit.
  hooks.on('explode', (x, y, z, info) => {
    const R = (info?.radius || 4), boxes = ctx.L.boxes, gy = floorAt(boxes, x, z, y + .3);
    if (y - gy < 1.4) {
      hole(x, gy, z, 0, 1, 0, R * .6, 6, HOLE_LIFE * 1.5);
      const floorMat = gy > .01 ? 'stone' : 'cobble', S = LOOK[floorMat];
      spray(1, lite ? 6 : 16, x, gy + .05, z, 0, 1, 0, 5.5, .03, 1.1, S.chip, 1, gy);
      spray(0, lite ? 3 : 7, x, gy + .2, z, 0, .6, 0, 4, .45, 1.8, 0x2a2622, .5, gy);
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const r = rayBoxes(boxes, x, y + .2, z, dx, 0, dz, R * .45); if (!r.box || r.box === 'floor' || r.box.kind === 'barrier') continue;
      const n = faceOf(r.box, x, y + .2, z, dx, 0, dz); hole(x + dx * r.t, y + .2, z + dz * r.t, n[0], n[1], n[2], R * .45 * (1 - r.t / (R * .5)), 6, HOLE_LIFE * 1.5);
    }
  });

  hooks.on('frame', dt => {
    T += dt; uTime.value = T;
    for (let i = pending.length - 1; i >= 0; i--) if (T >= pending[i].at) { ejectNow(pending[i]); pending.splice(i, 1); }
    stepCases(Math.min(dt, .05));
    // Send up only what was written this frame.
    if (hHi >= 0) { hBuf.clearUpdateRanges(); hBuf.addUpdateRange(hLo * 12, (hHi - hLo + 1) * 12); hBuf.needsUpdate = true; hInfo.clearUpdateRanges(); hInfo.addUpdateRange(hLo * 4, (hHi - hLo + 1) * 4); hInfo.needsUpdate = true; hLo = 1e9; hHi = -1; }
    if (dHi >= 0) { dBuf.clearUpdateRanges(); dBuf.addUpdateRange(dLo * STRIDE, (dHi - dLo + 1) * STRIDE); dBuf.needsUpdate = true; dLo = 1e9; dHi = -1; }
    if (cHi >= 0) { const a = cases.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(cLo * 16, (cHi - cLo + 1) * 16); a.needsUpdate = true; cLo = 1e9; cHi = -1; }
  });
  // Fog follows the scene's; the map can change it.
  const syncFog = () => { const F = scene.fog; if (F) { FOG.fogColor.value.copy(F.color); FOG.fogNear.value = F.near; FOG.fogFar.value = F.far; } };
  syncFog();
  function clear() {
    for (let i = 0; i < HOLES; i++) hI[i * 4 + 1] = -1e9; hLo = 0; hHi = HOLES - 1;
    for (let i = 0; i < BITS; i++) dA[i * STRIDE + 8] = -1e9; dLo = 0; dHi = BITS - 1;
    for (let i = 0; i < CASES; i++) { C[i].on = C[i].fly = false; placeCase(i); }
    pending.length = 0;
  }
  hooks.on('round', clear);
  hooks.on('match', clear);
  // Everything compiled and on the GPU before play: one of each piece drawn once, out of sight, then cleared; and the
  // impact sounds asked for once so the lazy ones are fetched.
  hooks.on('prewarm', () => {
    syncFog();
    hole(0, PARK, 0, 0, 1, 0, .1, 0); bit(0, 0, PARK, 0, 0, 0, 0, .1, 1, 0xffffff); bit(1, 0, PARK, 0, 0, 0, 0, .1, 1, 0xffffff);
    const k = caseAt++ % CASES; Object.assign(C[k], { on: true, fly: false, x: 0, y: PARK, z: 0, born: T }); placeCase(k);
    hBuf.needsUpdate = hInfo.needsUpdate = dBuf.needsUpdate = true; cases.instanceMatrix.needsUpdate = true; cases.instanceColor.needsUpdate = true;
    for (const key of ['bullet-hit-glass', 'electric-zap', 'ricochet']) ctx.snd(key, 0, PARK, 0, 0);
    setTimeout(clear, 0);
  });
}
