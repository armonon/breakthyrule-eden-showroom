// BREAKLINE part: the effects of a firefight. Connected through hooks.js (see docs/breakline/README.md).
//
// Muzzle flashes from a drawn sheet (four fronts, four side plumes, never the same twice running), a wisp of smoke
// off every shot that the next flash lights, tracers that fly at bullet speed and cool from white to their team's
// colour, grenade blasts (white core, fireball, a shock ring along the ground, embers, a column of smoke), shield
// ripples and the burst when a shield breaks, dust under running feet, and the light all of it throws on what is
// near: soft cards laid on the ground and the nearest wall, never a light in the scene.
//
// Cost: three draws (particles, tracers, and nothing else: cards are particles too). Everything is written once into
// an instanced ring buffer and moves on the GPU from one clock; only the written range goes up. Fixed pools, compiled
// in prewarm, fewer of everything on phones. Bright parts are written above 1 (HDR) so a bloom pass picks them up;
// on a plain canvas the tone mapper rolls them off to white.
//
// For other parts:
//   ctx.fx.lights            four short-lived lights as uniforms { fxLightPos: vec4[4] (xyz, reach), fxLightCol: vec3[4] }
//                            and ctx.fx.lights.glsl, a function `vec3 fxLight(vec3 worldPos)`: a map or body shader
//                            that adds `albedo * fxLight(p)` is lit by flashes and blasts. Zero when nothing is firing.
//   ctx.fx.light(x, y, z, reach, hex, power, life)   add one
//   ctx.fx.smoke / dust / sparks / glow / flash / tracer / blast     see below
//   ctx.fx.hold(true)        freezes the effects' clock (pictures)
import { rayBoxes, floorAt, TEAM } from './arena.js?v=a92a1aa2abae';

export function install(ctx) {
  const { THREE, hooks, scene, game } = ctx;
  const Q = new URLSearchParams(location.search);
  if (Q.get('fx') === '0') return;   // ?fx=0: the plain effects, for A/B timing
  const lite = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 500;
  const N = lite ? 480 : 2400, TRACERS = lite ? 24 : 56, PARK = -500;
  let T = 0, held = false;
  const uTime = { value: 0 };
  const cam = ctx.camera;
  const near = (x, y, z, d) => (cam.position.x - x) ** 2 + (cam.position.y - y) ** 2 + (cam.position.z - z) ** 2 < d * d;

  // ---------------------------------------------------------------- the sheet: 4 x 4 tiles of 128 px, drawn once
  // row 0 flash fronts, row 1 flash plumes (pointing +x), row 2 smoke, row 3: ring, soft glow, streak, shard
  const atlas = (() => {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 4; const g = c.getContext('2d');
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const at = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 4) * S, ((i / 4) | 0) * S, S, S); g.clip(); g.translate((i % 4) * S + S / 2, ((i / 4) | 0) * S + S / 2); fn(); g.restore(); };
    const radial = (r, stops, x = 0, y = 0) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); for (const [k, col] of stops) gr.addColorStop(k, col); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); };
    const spike = (a, len, w, col) => { g.save(); g.rotate(a); const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(len * .5, -w * .35, len, 0); g.quadraticCurveTo(len * .5, w * .35, 0, w); g.fill(); g.restore(); };
    for (let i = 0; i < 4; i++) at(i, () => {   // fronts: an uneven star of gas jets round a white core
      g.globalCompositeOperation = 'lighter';
      radial(58, [[0, 'rgba(255,190,90,.5)'], [.5, 'rgba(255,120,40,.16)'], [1, 'rgba(255,90,20,0)']]);
      const n = 5 + (i % 3), a0 = rand() * 6.28;
      for (let k = 0; k < n; k++) spike(a0 + k / n * 6.28 + (rand() - .5) * .5, 34 + rand() * 26, 7 + rand() * 6, 'rgba(255,214,140,.85)');
      for (let k = 0; k < 9; k++) spike(rand() * 6.28, 14 + rand() * 20, 2 + rand() * 3, 'rgba(255,240,200,.6)');
      radial(20, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,244,214,.9)'], [1, 'rgba(255,200,120,0)']]);
    });
    for (let i = 0; i < 4; i++) at(4 + i, () => {   // plumes: a tongue of flame to the right of the left edge
      g.globalCompositeOperation = 'lighter'; g.translate(-56, 0);
      const len = 86 + rand() * 22;
      spike((rand() - .5) * .06, len, 15 + rand() * 5, 'rgba(255,170,70,.75)');
      spike((rand() - .5) * .1, len * .72, 9 + rand() * 3, 'rgba(255,226,160,.9)');
      for (let k = 0; k < 4; k++) spike((rand() - .5) * .9, 30 + rand() * 30, 4 + rand() * 3, 'rgba(255,200,120,.5)');
      radial(16, [[0, 'rgba(255,255,255,1)'], [.5, 'rgba(255,240,200,.8)'], [1, 'rgba(255,200,120,0)']], 10, 0);
    });
    for (let i = 0; i < 4; i++) at(8 + i, () => {   // smoke: blotches that overlap into a ragged puff, lit from above
      for (let k = 0; k < 26; k++) { const a = rand() * 6.28, d = rand() * 30, r = 14 + rand() * 20, x = Math.cos(a) * d, y = Math.sin(a) * d, v = 170 + ((-y / 50) * 60 + rand() * 30) | 0; radial(r, [[0, `rgba(${v},${v},${v},.22)`], [.6, `rgba(${v},${v},${v},.1)`], [1, `rgba(${v},${v},${v},0)`]], x, y); }
    });
    at(12, () => { g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(0, 0, 30, 0, 0, 62); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.72, 'rgba(255,255,255,.16)'); gr.addColorStop(.9, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-64, -64, 128, 128); });
    at(13, () => radial(62, [[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.55)'], [.6, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]));
    at(14, () => { const gr = g.createLinearGradient(-60, 0, 60, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.8, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 60, 9, 0, 0, 6.29); g.fill(); });
    at(15, () => { g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.moveTo(-40, 26); g.lineTo(6, -44); g.lineTo(44, 12); g.lineTo(-6, 40); g.fill(); g.fillStyle = 'rgba(190,200,210,1)'; g.beginPath(); g.moveTo(-40, 26); g.lineTo(6, -44); g.lineTo(0, 8); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  })();

  // ---------------------------------------------------------------- lights without lights
  const L4 = { pos: [0, 1, 2, 3].map(() => new THREE.Vector4(0, PARK, 0, 1)), col: [0, 1, 2, 3].map(() => new THREE.Vector3()), base: [0, 1, 2, 3].map(() => new THREE.Vector3()), born: [0, 0, 0, 0], life: [0, 0, 0, 0], at: 0 };
  const lights = {
    uniforms: { fxLightPos: { value: L4.pos }, fxLightCol: { value: L4.col } },
    glsl: `uniform vec4 fxLightPos[4]; uniform vec3 fxLightCol[4];
      vec3 fxLight(vec3 p) { vec3 l = vec3(0.); for (int i = 0; i < 4; i++) { float d = distance(p, fxLightPos[i].xyz) / fxLightPos[i].w; float k = max(0., 1. - d); l += fxLightCol[i] * k * k; } return l; }`,
  };
  const lc = new THREE.Color();
  function light(x, y, z, reach, hex, power = 1, life = .07) {
    // The oldest slot, unless one is already burning at this spot (a held trigger keeps one slot).
    let i = -1; for (let k = 0; k < 4; k++) if (T - L4.born[k] < L4.life[k] && Math.abs(L4.pos[k].x - x) + Math.abs(L4.pos[k].y - y) + Math.abs(L4.pos[k].z - z) < 1.2) i = k;
    if (i < 0) i = L4.at++ % 4;
    lc.setHex(hex); L4.pos[i].set(x, y, z, reach); L4.base[i].set(lc.r * power, lc.g * power, lc.b * power); L4.born[i] = T; L4.life[i] = life;
  }
  function stepLights() { for (let i = 0; i < 4; i++) { const k = Math.max(0, 1 - (T - L4.born[i]) / (L4.life[i] || 1)); L4.col[i].copy(L4.base[i]).multiplyScalar(k * k); } }

  // ---------------------------------------------------------------- particles: one instanced draw
  // aP xyz + tile; aV velocity + drag (cards: the surface normal); aS size at birth, size at the end, turn, spin (streaks:
  // width, length, the floor under it, -); aT born, life, mode, gravity; aC colour + alpha.
  // mode 0 smoke (lit, alpha), 1 glow (additive), 2 streak along its flight (additive), 3 card on a surface (additive)
  const STRIDE = 20, A = new Float32Array(N * STRIDE); for (let i = 0; i < N; i++) A[i * STRIDE + 12] = -1e9;
  const buf = new THREE.InstancedInterleavedBuffer(A, STRIDE); buf.setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.InstancedBufferGeometry(); geo.copy(new THREE.PlaneGeometry(1, 1));
  for (const [name, off] of [['aP', 0], ['aV', 4], ['aS', 8], ['aT', 12], ['aC', 16]]) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, 4, off));
  geo.instanceCount = N;
  const FOG = { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 } };
  const uAmb = { value: new THREE.Color(.42, .44, .52) };
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: atlas }, uTime, uAmb, ...lights.uniforms, ...FOG }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
    vertexShader: `attribute vec4 aP, aV, aS, aT, aC; uniform float uTime; uniform vec3 uAmb; varying vec2 vUv; varying vec4 vC; varying float vMode, vDepth; varying vec3 vLit;
      ${lights.glsl}
      void main() {
        float age = uTime - aT.x, k = age / aT.y, mode = aT.z; vMode = mode;
        if (age < 0. || k >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vUv = (uv + vec2(mod(aP.w, 4.), 3. - floor(aP.w / 4.))) / 4.;
        vec3 p = aP.xyz; vec2 q = position.xy; vec4 mv; vC = aC; vLit = vec3(1.);
        if (mode > 2.5) {                        // a card lying on a surface
          vec3 n = aV.xyz, u = normalize(cross(abs(n.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), n)), w = cross(n, u);
          float size = mix(aS.x, aS.y, 1. - (1. - k) * (1. - k)), r = aS.z;
          q = mat2(cos(r), sin(r), -sin(r), cos(r)) * q;
          mv = viewMatrix * vec4(p + (u * q.x + w * q.y) * size + n * .03, 1.);
          vC.a *= (1. - k) * (1. - k);
        } else {
          float d = aV.w, tt = d > 0. ? (1. - exp(-d * age)) / d : age;
          p += aV.xyz * tt; p.y -= .5 * aT.w * age * age;
          if (mode > 1.5) {                      // a streak: stretched along the way it flies on screen
            p.y = max(p.y, aS.z + .01);
            vec3 vel = aV.xyz * exp(-d * age); vel.y -= aT.w * age;
            mv = viewMatrix * vec4(p, 1.);
            vec2 dir = (viewMatrix * vec4(vel, 0.)).xy; float sp = length(vel); dir = length(dir) > 1e-4 ? normalize(dir) : vec2(1., 0.);
            mv.xy += dir * q.x * aS.y * clamp(sp * .06, .25, 1.6) + vec2(-dir.y, dir.x) * q.y * aS.x;
            vC.a *= 1. - k * k;
          } else {
            float size = mix(aS.x, aS.y, mode < .5 ? sqrt(k) : k), r = aS.z + aS.w * age;
            mv = viewMatrix * vec4(p, 1.);
            mv.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * q * size;
            vC.a *= mode < .5 ? smoothstep(0., .08, k) * pow(1. - k, 1.5) : 1. - k * k;
            if (mode < .5) vLit = uAmb + fxLight(p);
          }
        }
        vDepth = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 fogColor; uniform float fogNear, fogFar; varying vec2 vUv; varying vec4 vC; varying float vMode, vDepth; varying vec3 vLit;
      void main() {
        vec4 t = texture2D(map, vUv); float fog = smoothstep(fogNear, fogFar, vDepth);
        if (vMode < .5) {
          float a = t.a * vC.a; if (a < .004) discard;
          gl_FragColor = vec4(mix(vC.rgb * t.rgb * vLit, fogColor, fog), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a);
        } else {
          float a = t.a * vC.a * (1. - fog); if (a < .004) discard;
          gl_FragColor = vec4(vC.rgb * t.rgb * a, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.a = 0.;
        }
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'fx particles'; mesh.userData.heat = 0; scene.add(mesh);
  let at = 0, lo = 1e9, hi = -1; const col = new THREE.Color();
  function put(mode, tile, x, y, z, vx, vy, vz, drag, s0, s1, rot, spin, life, grav, hex, alpha, power = 1) {
    const i = at++ % N, o = i * STRIDE; col.setHex(hex);
    A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = tile; A[o + 4] = vx; A[o + 5] = vy; A[o + 6] = vz; A[o + 7] = drag;
    A[o + 8] = s0; A[o + 9] = s1; A[o + 10] = rot; A[o + 11] = spin; A[o + 12] = T; A[o + 13] = life; A[o + 14] = mode; A[o + 15] = grav;
    A[o + 16] = col.r * power; A[o + 17] = col.g * power; A[o + 18] = col.b * power; A[o + 19] = alpha;
    if (i < lo) lo = i; if (i > hi) hi = i;
  }
  const rnd = (a = 1) => (Math.random() - .5) * a, R = () => Math.random();
  // Smoke: a soft grey puff that drifts, rises and thins. shade 0 (soot) .. 1 (pale).
  function smoke(x, y, z, vx = 0, vy = .3, vz = 0, size = .3, life = 1.4, shade = .7, alpha = .5, tint) {
    const v = Math.round(shade * 255), hex = tint ?? ((v << 16) | (v << 8) | v);
    put(0, 8 + ((R() * 4) | 0), x, y, z, vx, vy, vz, 2.2, size * .45, size * (1.5 + R()), R() * 6.28, rnd(.9), life * (.8 + R() * .4), -.35, hex, alpha);
  }
  function dust(x, y, z, n = 2, hex = 0x8a8078, size = .28, alpha = .32) {
    for (let i = 0; i < n; i++) put(0, 8 + ((R() * 4) | 0), x + rnd(.2), y + .05 + R() * .08, z + rnd(.2), rnd(.9), .25 + R() * .3, rnd(.9), 3, size * .4, size * (1.2 + R()), R() * 6.28, rnd(1.2), .7 + R() * .5, -.1, hex, alpha);
  }
  // Hot sparks thrown off a surface: bright streaks that fall and bounce no further than the floor under them.
  function sparks(x, y, z, nx, ny, nz, n = 6, hex = 0xffc878, speed = 5, power = 3, fat = 1, last = 1, spread = 1.5) {
    const floor = floorAt(ctx.L.boxes, x, z, y + .05);
    for (let i = 0; i < n; i++) { const sp = speed * (.35 + R());
      put(2, 14, x, y, z, (nx + rnd(spread)) * sp, (ny + rnd(spread) + .35) * sp, (nz + rnd(spread)) * sp, 1.2, (.012 + R() * .01) * fat, (.16 + R() * .14) * (.5 + fat * .5), floor, 0, (.25 + R() * .35) * last, 9, hex, 1, power); }
  }
  // Glints: small bright shards that tumble and fall (glass, a broken shield).
  function shards(x, y, z, nx, ny, nz, n = 5, hex = 0xdff2ff, speed = 3, power = 1.6) {
    for (let i = 0; i < n; i++) { const sp = speed * (.4 + R());
      put(1, 15, x, y, z, (nx + rnd(1.6)) * sp, (ny + rnd(1.6) + .3) * sp, (nz + rnd(1.6)) * sp, 1.5, .03 + R() * .035, .012, R() * 6.28, rnd(24), .5 + R() * .4, 9, hex, .9, power); }
  }
  // A soft patch of light on a surface (normal n), for an instant.
  function glow(x, y, z, nx, ny, nz, radius, hex, power = 1, life = .08) { put(3, 13, x, y, z, nx, ny, nz, 0, radius * 2, radius * 2.3, 0, 0, life, 0, hex, 1, power); }
  // The light a flash or blast throws: one uniform light for shaders that read it, a card on the ground under it and on
  // the nearest wall beside it.
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function throwLight(x, y, z, reach, hex, power, life, walls) {
    light(x, y, z, reach * 1.6, hex, power, life);
    const boxes = ctx.L.boxes, gy = floorAt(boxes, x, z, y + .1), h = y - gy;
    if (h < reach) glow(x, gy, z, 0, 1, 0, reach * (.55 + .45 * h / reach), hex, power * .5 * (1 - h / reach), life);
    if (!walls) return;
    for (const [dx, dz] of DIRS) { const r = rayBoxes(boxes, x, y, z, dx, 0, dz, reach); if (!r.box || r.box === 'floor' || r.box.kind === 'barrier' || r.t < .05) continue;
      glow(x + dx * r.t, y, z + dz * r.t, -dx, 0, -dz, reach * (.5 + .5 * r.t / reach), hex, power * .55 * (1 - r.t / reach), life); }
  }

  // ---------------------------------------------------------------- muzzle flashes
  let lastTile = 0;
  const FLASH = 0xffc890;
  // A flash at a muzzle pointing along d. seen: drawn in the world (other fighters); the player's own is drawn over the
  // view by viewguns.js and only throws its light and smoke here.
  function flash(x, y, z, dx, dy, dz, scale = 1, seen = true) {
    const close = near(x, y, z, 45);
    if (seen && close) {
      lastTile = (lastTile + 1 + ((R() * 3) | 0)) % 4;
      const s = .34 * scale * (.85 + R() * .3);
      put(1, lastTile, x + dx * .06, y + dy * .06, z + dz * .06, 0, 0, 0, 0, s, s * 1.25, R() * 6.28, 0, .05, 0, FLASH, 1, 3.2);
      put(1, 13, x + dx * .1, y + dy * .1, z + dz * .1, 0, 0, 0, 0, s * 2.6, s * 3.2, 0, 0, .07, 0, 0xff9a50, .55, 1.6);
      // the tongue of flame, as a streak along the barrel
      put(2, 14, x, y, z, dx * 7, dy * 7, dz * 7, 30, .07 * scale, .5 * scale, -1e3, 0, .05, 0, FLASH, .9, 3);
    }
    if (close) throwLight(x + dx * .3, y, z + dz * .3, 3.2 * Math.sqrt(scale), 0xffb070, .5 * scale, .075, !seen || near(x, y, z, 18));
    if (near(x, y, z, 25) && (!lite || R() < .5)) smoke(x + dx * .15, y + dy * .15, z + dz * .15, dx * 1.6 + rnd(.3), .15 + dy * 1.6, dz * 1.6 + rnd(.3), .16 * scale, .7, .75, .22);
  }

  // ---------------------------------------------------------------- tracers: one instanced draw
  // a0 start + born; a1 end + speed; aC colour + width. The streak runs from the muzzle at bullet speed, white-hot at
  // its head, cooling to the colour behind and the further it has flown.
  const tA = new Float32Array(TRACERS * 12); for (let i = 0; i < TRACERS; i++) tA[i * 12 + 3] = -1e9;
  const tBuf = new THREE.InstancedInterleavedBuffer(tA, 12); tBuf.setUsage(THREE.DynamicDrawUsage);
  const tGeo = new THREE.InstancedBufferGeometry(); tGeo.copy(new THREE.PlaneGeometry(1, 1, 4, 1));
  for (const [name, off] of [['a0', 0], ['a1', 4], ['aC', 8]]) tGeo.setAttribute(name, new THREE.InterleavedBufferAttribute(tBuf, 4, off));
  tGeo.instanceCount = TRACERS;
  const STREAK = 9;
  const tMat = new THREE.ShaderMaterial({
    uniforms: { uTime, ...FOG }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 a0, a1, aC; uniform float uTime; varying vec2 vQ; varying vec3 vC; varying float vHeat, vDepth;
      void main() {
        float age = uTime - a0.w; vec3 seg = a1.xyz - a0.xyz; float len = length(seg); vec3 dir = seg / max(len, 1e-4);
        float streak = min(${STREAK.toFixed(1)}, len), head = age * a1.w, tail = head - streak;
        if (age < 0. || tail >= len) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float h = min(head, len), t = max(tail, 0.), along = mix(t, h, position.x + .5);
        vec3 p = a0.xyz + dir * along;
        vec3 toCam = normalize(cameraPosition - p), side = normalize(cross(dir, toCam));
        float dist = distance(cameraPosition, p), w = aC.w * (1. + dist * .035);   // never thinner than a pixel or so far away
        p += side * position.y * w;
        vQ = vec2(position.x + .5, position.y * 2.); vC = aC.rgb; vHeat = 1. - .6 * clamp(h / 70., 0., 1.);
        vec4 mv = viewMatrix * vec4(p, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float fogNear, fogFar; varying vec2 vQ; varying vec3 vC; varying float vHeat, vDepth;
      void main() {
        float across = 1. - abs(vQ.y), core = smoothstep(.55, 1., across), body = across * across;
        float along = smoothstep(0., .75, vQ.x) * (1. - smoothstep(.97, 1., vQ.x));   // a long cooling tail behind a hot head
        vec3 hot = mix(vC, vec3(1., .96, .86), core * along * vHeat);
        vec3 c = hot * (body * along * (1.2 + 3.2 * along * along * vHeat)) * (1. - smoothstep(fogNear, fogFar, vDepth) * .7);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const tMesh = new THREE.Mesh(tGeo, tMat); tMesh.frustumCulled = false; tMesh.renderOrder = 4; tMesh.name = 'fx tracers'; tMesh.userData.heat = 0; scene.add(tMesh);
  let tAt = 0, tLo = 1e9, tHi = -1;
  function tracer(x0, y0, z0, x1, y1, z1, hex = 0xffd9a0, width = .022) {
    const i = tAt++ % TRACERS, o = i * 12, len = Math.hypot(x1 - x0, y1 - y0, z1 - z0); col.setHex(hex);
    tA[o] = x0; tA[o + 1] = y0; tA[o + 2] = z0; tA[o + 3] = T; tA[o + 4] = x1; tA[o + 5] = y1; tA[o + 6] = z1;
    tA[o + 7] = Math.min(420, (len + Math.min(STREAK, len)) / .055);   // bullet speed, but seen for at least three frames
    tA[o + 8] = col.r; tA[o + 9] = col.g; tA[o + 10] = col.b; tA[o + 11] = width;
    if (i < tLo) tLo = i; if (i > tHi) tHi = i;
  }

  // ---------------------------------------------------------------- grenade blasts
  function blast(x, y, z, r = 3) {
    const boxes = ctx.L.boxes, gy = floorAt(boxes, x, z, y + .3), k = lite ? .5 : 1, low = y - gy < 1.5;
    // the white core and its bloom
    put(1, 13, x, y + .2, z, 0, 0, 0, 0, r * .9, r * 2.2, 0, 0, .1, 0, 0xfff0d0, 1, 5);
    put(1, 1, x, y + .2, z, 0, 0, 0, 0, r * .7, r * 1.7, R() * 6.28, 0, .12, 0, 0xffd9a0, 1, 4);
    put(1, 13, x, y + .2, z, 0, 0, 0, 0, r * 2.5, r * 4, 0, 0, .28, 0, 0xff8a40, .5, 1.5);
    // the fireball: lumps of flame that swell, rise and go out
    for (let i = 0; i < Math.round(9 * k); i++) { const a = R() * 6.28, d = R() * r * .28, up = R();
      put(1, 8 + ((R() * 4) | 0), x + Math.cos(a) * d, y + .15 + up * r * .22, z + Math.sin(a) * d, Math.cos(a) * 2.5, 1.2 + up * 2.2, Math.sin(a) * 2.5, 3, r * .22, r * (.5 + R() * .25), R() * 6.28, rnd(2), .32 + R() * .2, 0, i % 3 ? 0xff7a28 : 0xffc060, .85, 2.6); }
    // the shock: a ring along the ground and one facing the eye
    if (low) put(3, 12, x, gy, z, 0, 1, 0, 0, r * .25, r * 1.6, 0, 0, .3, 0, 0xffe6c0, .9, 1.6);
    put(1, 12, x, y + .3, z, 0, 0, 0, 0, r * .3, r * 2.4, 0, 0, .18, 0, 0xfff4e0, .22, 1.2);
    // embers
    for (let i = 0; i < Math.round(22 * k); i++) { const a = R() * 6.28, e = R() * 1.2, sp = 4 + R() * 9;
      put(2, 14, x, y + .2, z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp + 2, Math.sin(a) * Math.cos(e) * sp, .9, .018 + R() * .014, .2 + R() * .2, gy, 0, .5 + R() * .7, 9.8, i % 4 ? 0xffa040 : 0xffe0a0, 1, 3.5); }
    // the smoke it leaves: dark at the heart, paler round it, lit from inside while the fire lasts
    for (let i = 0; i < Math.round(16 * k); i++) { const a = R() * 6.28, d = R() * r * .35;
      smoke(x + Math.cos(a) * d, y + .3 + R() * r * .35, z + Math.sin(a) * d, Math.cos(a) * (1 + R() * 2.4), .8 + R() * 1.6, Math.sin(a) * (1 + R() * 2.4), r * (.42 + R() * .3), 2.8 + R() * 1.6, i < 5 ? .2 : .36 + R() * .3, 1.5); }
    if (low) for (let i = 0; i < Math.round(8 * k); i++) { const a = i / 8 * 6.28 + rnd(.4); dust(x + Math.cos(a) * r * .5, gy, z + Math.sin(a) * r * .5, 1, 0x6e665e, .8, .35); }
    throwLight(x, y + .4, z, r * 2.4, 0xffb060, 1.6, .32, true);
  }

  // ---------------------------------------------------------------- shields
  // The shell round a fighter: a faint honeycomb that only shows where it is struck. A hit sends a ripple out from the
  // point of impact; a break flares the whole shell and throws it off as shards.
  const shellVS = `varying vec3 vP, vN, vV; void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
  const shellFS = `uniform vec3 uColor; uniform vec4 uHit; uniform float uAge, uPower, uBreak; varying vec3 vP, vN, vV;
    float hex(vec2 p) { p.x *= 1.1547; p.y += mod(floor(p.x), 2.) * .5; p = abs(fract(p) - .5); return abs(max(p.x * 1.5 + p.y, p.y * 2.) - 1.); }
    void main() {
      float rim = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2);
      float ang = atan(vP.x, vP.z); float cells = 1. - smoothstep(.0, .14, hex(vec2(ang * 3.2, vP.y * 7.)));
      float d = distance(vP, uHit.xyz), ring = exp(-pow((d - uAge * 2.6) * 7., 2.)), spot = exp(-d * d * 9.) * exp(-uAge * 9.);
      float fade = exp(-uAge * 4.2) * uPower;
      float a = fade * (rim * .38 + cells * (.05 + ring * 1.1) + ring * .7 + spot * 2.) + uBreak * (rim * 1.4 + cells * .9 + .12);
      vec3 c = mix(uColor, vec3(1.), clamp(spot * 1.5 + ring * .35 + uBreak * .5, 0., 1.)) * a * 1.7;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  // One material per body (its own hit point and clock), one program for all.
  function shieldMaterial(team) {
    return new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(TEAM[team].color) }, uHit: { value: new THREE.Vector4(0, .3, .4, 0) }, uAge: { value: 9 }, uPower: { value: 0 }, uBreak: { value: 0 } },
      vertexShader: shellVS, fragmentShader: shellFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  const v3 = new THREE.Vector3();
  // Where the latest bullet ended, so the next shield hit knows its point (the 'shot' hook comes first).
  const lastShot = { x: 0, y: 0, z: 0, at: -9 };
  hooks.on('shot', (f, ex, ey, ez, wall) => { if (!wall) { lastShot.x = ex; lastShot.y = ey; lastShot.z = ez; lastShot.at = T; } });
  // shell: the fighter's shell mesh (a capsule about its own origin). Call on every hit; power 1 shield up.
  function shieldHit(shell, power = 1) {
    const u = shell.material.uniforms; if (!u) return;
    shell.updateWorldMatrix(true, false);
    if (T - lastShot.at < .05) { v3.set(lastShot.x, lastShot.y, lastShot.z); shell.worldToLocal(v3); if (v3.length() > 1.6) v3.set(0, .3, .42); else v3.setLength(Math.max(.42, Math.min(.9, v3.length()))); }
    else v3.set(rnd(.5), .2 + rnd(.6), .42);
    u.uHit.value.set(v3.x, v3.y, v3.z, 0); u.uAge.value = 0; u.uPower.value = power; shell.userData.fxAt = T;
  }
  // Each frame: age the ripple; returns whether the shell still shows.
  function shieldStep(shell, dt) {
    const u = shell.material.uniforms; if (!u) return false;
    if (held) return u.uPower.value > 0 || u.uBreak.value > 0;
    u.uAge.value += dt; if (u.uBreak.value > 0) { u.uBreak.value = Math.max(0, u.uBreak.value - dt * 5); shell.scale.setScalar(1 + (1 - u.uBreak.value) * .35); } else if (shell.scale.x !== 1) shell.scale.setScalar(1);
    if (u.uAge.value > 1.1) u.uPower.value = 0;
    return u.uPower.value > 0 || u.uBreak.value > 0;
  }
  function shieldBreak(o) {
    const c = TEAM[o.team].color, x = o.x, y = o.y + 1.05, z = o.z, n = lite ? 8 : 18;
    const shell = o.fig?.shell; if (shell?.material.uniforms) { shell.material.uniforms.uBreak.value = 1; shell.visible = true; }
    for (let i = 0; i < n; i++) { const a = R() * 6.28, e = rnd(2.2), sp = 2.5 + R() * 4, cx = Math.cos(a) * Math.cos(e), cz = Math.sin(a) * Math.cos(e), cy = Math.sin(e);
      put(1, 15, x + cx * .42, y + cy * .6, z + cz * .42, cx * sp, cy * sp + 1, cz * sp, 2.5, .05 + R() * .07, .02, R() * 6.28, rnd(18), .45 + R() * .35, 5, c, .9, 2.4); }
    put(1, 12, x, y, z, 0, 0, 0, 0, .7, 2.6, 0, 0, .22, 0, c, .8, 2);
    put(1, 13, x, y, z, 0, 0, 0, 0, 1.2, 2.2, 0, 0, .14, 0, 0xffffff, .5, 1.5);
    throwLight(x, y, z, 3.5, c, .7, .16, false);
  }
  hooks.on('hurt', (o, by, hadShield, popped) => { if (popped && near(o.x, o.y, o.z, 60)) shieldBreak(o); });

  // ---------------------------------------------------------------- what the game reports
  hooks.on('fire', (f, w, W) => {
    if (ctx.feel?.replaying?.() || W.hammer) return;
    const quiet = (w.att >> 2 & 3) === 1, me = f === game.me, scale = (W.pellets ? 1.5 : W.zoom >= 4 ? 1.35 : W.auto ? .85 : 1.05) * ((w.att >> 2 & 3) === 2 ? 1.2 : 1);
    if (quiet) return;   // a suppressed gun shows no flash
    if (me) {
      const [ox, oy, oz] = ctx.eyeOf(f), [bx, by, bz] = ctx.dirOf(f), rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw);
      flash(ox + bx * .75 - rx * .14, oy - .12 + by * .75, oz + bz * .75 - rz * .14, bx, by, bz, scale, false);
    } else { const m = f.fig.muzzle(), cy = Math.cos(f.pitch || 0); flash(m.x, m.y, m.z, Math.sin(f.yaw) * cy, -Math.sin(f.pitch || 0), Math.cos(f.yaw) * cy, scale, true); }
  });
  // Dust under running feet: a puff every stride and a half for anyone on the ground moving fast, a bigger one where
  // somebody lands or slides.
  const strides = new WeakMap();
  function feet() {
    for (const f of game.fighters) {
      if (!f.alive) continue;
      let s = strides.get(f); if (!s) strides.set(f, s = { d: 0, x: f.x, z: f.z, air: false });
      const dx = f.x - s.x, dz = f.z - s.z, step = Math.hypot(dx, dz); s.x = f.x; s.z = f.z;
      const air = !!(f.air || f.launch);
      if (s.air && !air && near(f.x, f.y, f.z, 40)) dust(f.x, f.y, f.z, lite ? 2 : 4, 0x8a8078, .5, .3);
      s.air = air; if (air || step > 2) continue;
      const sp = Math.hypot(f.vx || 0, f.vz || 0); if (sp < 4.2) { s.d = 0; continue; }
      s.d += step; if (s.d < (f.sliding ? .5 : 1.7)) continue; s.d = 0;
      if (near(f.x, f.y, f.z, lite ? 18 : 32)) dust(f.x - dx * 2, f.y, f.z - dz * 2, 1, 0x8a8078, f.sliding ? .42 : .26, f.sliding ? .3 : .2);
    }
  }

  const syncFog = () => { const F = scene.fog; if (F) { FOG.fogColor.value.copy(F.color); FOG.fogNear.value = F.near ?? 1; FOG.fogFar.value = F.far ?? 1000; uAmb.value.copy(F.color).multiplyScalar(.8).addScalar(.5); } };
  syncFog();
  hooks.on('frame', dt => {
    if (!held) { T += Math.min(dt, .1); uTime.value = T; stepLights(); if (game.phase === 'live' || game.phase === 'launch') feet(); }
    if (hi >= 0) { buf.clearUpdateRanges(); buf.addUpdateRange(lo * STRIDE, (hi - lo + 1) * STRIDE); buf.needsUpdate = true; lo = 1e9; hi = -1; }
    if (tHi >= 0) { tBuf.clearUpdateRanges(); tBuf.addUpdateRange(tLo * 12, (tHi - tLo + 1) * 12); tBuf.needsUpdate = true; tLo = 1e9; tHi = -1; }
  });
  function clear() {
    for (let i = 0; i < N; i++) A[i * STRIDE + 12] = -1e9; lo = 0; hi = N - 1;
    for (let i = 0; i < TRACERS; i++) tA[i * 12 + 3] = -1e9; tLo = 0; tHi = TRACERS - 1;
    for (let i = 0; i < 4; i++) L4.life[i] = 0;
    syncFog();
  }
  hooks.on('round', clear); hooks.on('match', clear);
  hooks.on('prewarm', () => { syncFog(); for (let m = 0; m < 4; m++) put(m, 13, 0, PARK, 0, 0, 1, 0, 0, .1, .1, 0, 0, 1, 0, 0xffffff, 1); tracer(0, PARK, 0, 1, PARK, 0); buf.needsUpdate = tBuf.needsUpdate = true; try { ctx.renderer.initTexture(atlas); } catch { } setTimeout(clear, 0); });

  ctx.fx = { atlas, lights, light, smoke, dust, sparks, shards, glow, flash, tracer, blast, throwLight, shieldMaterial, shieldHit, shieldStep, shieldBreak, lite,
    hold(on) { held = !!on; }, get held() { return held; }, get clock() { return T; },
    stats: () => ({ particles: Math.min(at, N), tracers: Math.min(tAt, TRACERS), pools: { N, TRACERS }, lite, clock: +T.toFixed(2) }) };
}
