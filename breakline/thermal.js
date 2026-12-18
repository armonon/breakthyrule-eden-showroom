// BREAKLINE part: the thermal scope and the smoke grenade it plays against.
// Connected through hooks.js; see docs/breakline/README.md for the connection points and who owns which file.
//
// Heat picture: the world is drawn into a target with its depth; every fighter's own meshes are then drawn again into a
// second, half-size heat target with a plain heat material (so it works for boxes, skinned people and any map), each
// fragment thrown away where the world's depth is in front of it: nothing shows through a wall. One full-screen pass
// turns the two into the lens. Nothing is drawn unless the player is scoped with a thermal weapon.
//
// For other parts: userData.heat on any object under a figure sets how warm it is (1 body, 0 not drawn), and its
// children inherit it. f.scoped says a fighter is looking through a thermal scope. ctx.throwFrag(f, target, 'smoke')
// throws a smoke grenade (a bot can also set f.wantSmoke = [x, y, z]); ctx.smoked(ax,ay,az,bx,by,bz) says whether
// smoke lies on a line; ctx.sightBlocked is that, except for a viewer whose thermal scope is up. A bot that catches a
// lens glint gets brain.B.glintAt / glintFrom.

const GLOWS = 32, CLOUDS = 3, PUFFS = 30, SOLIDS = 10, GLINT_RANGE = 60, GLINT_COS = Math.cos(12 * Math.PI / 180);
const PARK = -500;

export function install(ctx) {
  const { THREE, hooks, game, P, settings, camera, renderer, scene, WEAPONS } = ctx;
  const $ = id => document.getElementById(id), put = ctx.put;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = new THREE.Vector2(), clearWas = new THREE.Color(), v = new THREE.Vector3();

  // ---------------------------------------------------------------- the two targets
  let worldRT = null, heatRT = null;
  const shared = { uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: camera.near }, uFar: { value: camera.far } };
  function ensureSize() {
    renderer.getDrawingBufferSize(size);
    const w = Math.max(2, size.x | 0), h = Math.max(2, size.y | 0);
    if (worldRT && worldRT.width === w && worldRT.height === h) return;
    worldRT?.dispose(); heatRT?.dispose();
    worldRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h) });
    heatRT = new THREE.WebGLRenderTarget(w >> 1, h >> 1);
    shared.uDepth.value = worldRT.depthTexture; shared.uRes.value.set(w >> 1, h >> 1);
    comp.uniforms.tWorld.value = worldRT.texture; comp.uniforms.tDepth.value = worldRT.depthTexture; comp.uniforms.tHeat.value = heatRT.texture;
    comp.uniforms.uRes.value.set(w, h);
  }

  // Shared by every heat shader: is the world in front of this fragment?
  const OCCLUDE = `
    uniform sampler2D uDepth; uniform vec2 uRes; uniform float uNear, uFar; varying float vZ;
    bool behindWorld() { float d = texture2D(uDepth, gl_FragCoord.xy / uRes).x; return vZ > uNear * uFar / (uFar - d * (uFar - uNear)) + .1 + vZ * .004; }`;

  ctx.heatKit = { shared, OCCLUDE };   // for other parts: the map's crowd and lamps draw their own heat (ctx.heatDraws)

  // ---------------------------------------------------------------- fighters as heat
  const states = new Map();   // fighter -> { mats: [], diedAt }
  const meshCache = new WeakMap();
  function stateOf(f) { let s = states.get(f); if (!s) { s = { mats: [], diedAt: 0 }; states.set(f, s); } return s; }
  // A mesh may carry aHeat (one number a vertex, 0 to 1) to make some of its parts warmer than others.
  function heatMaterial(gain, map, parts) {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...shared, uHeat: { value: gain }, uMap: { value: map } },
      defines: { ...(map ? { CUTOUT: '' } : {}), ...(parts ? { PARTS: '' } : {}) },
      side: THREE.DoubleSide,
      vertexShader: `
        #include <common>
        #include <morphtarget_pars_vertex>
        #include <skinning_pars_vertex>
        #ifdef PARTS
        attribute float aHeat;
        #endif
        varying float vZ, vPart; varying vec2 vCut; varying vec3 vN, vEye;
        void main() {
          #include <beginnormal_vertex>
          #include <morphnormal_vertex>
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <defaultnormal_vertex>
          #include <begin_vertex>
          #include <morphtarget_vertex>
          #include <skinning_vertex>
          #include <project_vertex>
          vZ = -mvPosition.z; vCut = uv; vN = transformedNormal; vEye = -mvPosition.xyz;
          vPart = 1.;
          #ifdef PARTS
          vPart = aHeat;
          #endif
        }`,
      fragmentShader: `${OCCLUDE}
        uniform float uHeat; varying float vPart; varying vec2 vCut; varying vec3 vN, vEye;
        #ifdef CUTOUT
        uniform sampler2D uMap;
        #endif
        void main() {
          #ifdef CUTOUT
          if (texture2D(uMap, vCut).a < .4) discard;     // hair and lash cards keep their shape
          #endif
          if (behindWorld()) discard;
          // Surfaces turned away read cooler, which gives a body its shape. Green carries the distance.
          float facing = abs(dot(normalize(vN), normalize(vEye)));
          gl_FragColor = vec4(uHeat * vPart * mix(.6, 1., facing), min(1., vZ / 48.), 0., 1.);
        }`,
    });
    m.gain = gain; m.map = map; m.parts = parts; return m;
  }
  function heatFor(st, mesh, src, gain) {
    const cached = meshCache.get(mesh);
    if (cached && cached.st === st && cached.src === src && cached.gain === gain) return cached.out;
    const one = src => {
      const map = (src.alphaTest > 0 || src.transparent) && src.map ? src.map : null, skin = !!mesh.isSkinnedMesh, parts = !!mesh.geometry.attributes.aHeat;
      let m = st.mats.find(m => m.gain === gain && m.map === map && m.skin === skin && m.parts === parts);
      if (!m) { m = heatMaterial(gain, map, parts); m.skin = skin; st.mats.push(m); }
      return m;
    };
    const out = Array.isArray(src) ? src.map(one) : one(src);
    meshCache.set(mesh, { st, src, gain, out });
    return out;
  }
  const swapped = [], originals = [], hidden = [];
  function dress(o, st, gain) {
    if (!o.visible) return;
    if (o.userData.heat !== undefined) gain = o.userData.heat;
    if (o.isSprite || o.isLine || o.isPoints) { o.visible = false; hidden.push(o); return; }
    if (o.isMesh) {
      const src = o.material, first = Array.isArray(src) ? src[0] : src;
      // Shield shells and other glows are light, not warmth.
      if (!gain || (first.blending === THREE.AdditiveBlending && o.userData.heat === undefined)) { o.visible = false; hidden.push(o); return; }
      swapped.push(o); originals.push(src); o.material = heatFor(st, o, src, gain);
    }
    const c = o.children; for (let i = 0; i < c.length; i++) dress(c[i], st, gain);
  }
  function drawFighters(everyone) {
    const now = game.timeIn || 0;
    for (let i = 0; i < game.fighters.length; i++) {
      const f = game.fighters[i], root = f.fig.root;
      if (!root.visible || (f === game.me && !everyone)) continue;
      const st = stateOf(f);
      dress(root, st, 1);
      // A body cools from white to warm over six seconds.
      const level = f.alive ? 1 : 1 - .45 * Math.min(1, (now - st.diedAt) / 6);
      for (let k = 0; k < st.mats.length; k++) st.mats[k].uniforms.uHeat.value = st.mats[k].gain * level;
      renderer.render(root, camera);
      for (let k = 0; k < swapped.length; k++) swapped[k].material = originals[k];
      for (let k = 0; k < hidden.length; k++) hidden[k].visible = true;
      swapped.length = originals.length = hidden.length = 0;
    }
  }

  // ---------------------------------------------------------------- glows: muzzle flashes, blasts, grenades
  const quad = new THREE.PlaneGeometry(2, 2);
  function instanced(count, layout) {
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    const stride = layout.reduce((n, [, k]) => n + k, 0), buf = new THREE.InstancedInterleavedBuffer(new Float32Array(count * stride), stride);
    buf.setUsage(THREE.DynamicDrawUsage); let at = 0;
    for (const [name, k] of layout) { g.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, k, at)); at += k; }
    g.instanceCount = 0; return { g, buf, a: buf.array, stride };
  }
  const glows = instanced(GLOWS, [['iPos', 3], ['iSize', 1], ['iHeat', 1]]);
  const glowScene = new THREE.Scene();
  const glowMesh = new THREE.Mesh(glows.g, new THREE.ShaderMaterial({
    uniforms: { ...shared }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec3 iPos; attribute float iSize, iHeat; varying vec2 vUv; varying float vHeat, vZ;
      void main() { vec4 mv = viewMatrix * vec4(iPos, 1.); mv.xy += position.xy * iSize; vUv = position.xy; vHeat = iHeat; vZ = -mv.z - .15; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `${OCCLUDE} varying vec2 vUv; varying float vHeat;
      void main() { float d = dot(vUv, vUv); if (d > 1. || behindWorld()) discard; gl_FragColor = vec4(vHeat * (1. - d * d), 0., 0., 0.); }`,
  }));
  glowMesh.frustumCulled = false; glowScene.add(glowMesh);
  const flares = Array.from({ length: 16 }, () => ({ x: 0, y: 0, z: 0, size: 0, heat: 0, life: 0, max: 1 }));
  let flareAt = 0, glowN = 0;
  function flare(x, y, z, sz, heat, life) { const s = flares[flareAt++ % flares.length]; s.x = x; s.y = y; s.z = z; s.size = sz; s.heat = heat; s.life = s.max = life; }
  function glow(x, y, z, sz, heat) {
    if (glowN >= GLOWS) return; const a = glows.a, i = glowN++ * glows.stride;
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = sz; a[i + 4] = heat;
  }
  function fillGlows() {
    glowN = 0;
    for (let i = 0; i < flares.length; i++) { const s = flares[i]; if (s.life > 0) { const k = s.life / s.max; glow(s.x, s.y, s.z, s.size * (1.3 - .3 * k), s.heat * Math.sqrt(k)); } }
    const nades = ctx.nades || [];
    for (let i = 0; i < nades.length; i++) { const p = nades[i].m.position; glow(p.x, p.y, p.z, .24, .85); }
    for (let i = 0; i < glints.length; i++) if (glints[i].visible) { const p = glints[i].position; glow(p.x, p.y, p.z, .12, 1); }
    glows.g.instanceCount = glowN; glows.buf.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the lens picture
  const comp = new THREE.ShaderMaterial({
    uniforms: { tWorld: { value: null }, tDepth: { value: null }, tHeat: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: shared.uNear, uFar: shared.uFar,
      uLens: { value: 100 }, uAround: { value: 0 }, uWhite: { value: 0 }, uTime: { value: 0 }, uOpen: { value: 1 } },
    depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tWorld, tDepth, tHeat; uniform vec2 uRes; uniform float uNear, uFar, uLens, uAround, uWhite, uTime, uOpen; varying vec2 vUv;
      float depthAt(vec2 uv) { return uNear * uFar / (uFar - texture2D(tDepth, uv).x * (uFar - uNear)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 iron(float t) {
        vec3 c = mix(vec3(.24, .02, .42), vec3(.66, .04, .46), smoothstep(.1, .34, t));
        c = mix(c, vec3(.96, .26, .05), smoothstep(.34, .56, t)); c = mix(c, vec3(1., .6, .02), smoothstep(.56, .72, t));
        c = mix(c, vec3(1., .92, .3), smoothstep(.72, .88, t)); return mix(c, vec3(1., 1., .94), smoothstep(.88, 1., t));
      }
      void main() {
        float r = length(gl_FragCoord.xy - uRes * .5);
        if (r > uLens) {
          // Outside the lens: black on the long rifle; the burst rifle keeps a dimmed view round its smaller window.
          if (uAround == 0.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
          vec3 world = texture2D(tWorld, vUv).rgb;
          float l = dot(world, vec3(.2126, .7152, .0722));
          gl_FragColor = vec4(mix(vec3(l), world, .6) * .38 * uAround * smoothstep(uLens, uLens + 5., r), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return;
        }
        vec3 world = texture2D(tWorld, vUv).rgb;
        float z = depthAt(vUv); vec2 px = 1.5 / uRes;
        float g = sqrt(clamp(dot(world, vec3(.2126, .7152, .0722)), 0., 1.)) * (1. - .6 * smoothstep(8., 60., z));
        float edge = clamp((abs(depthAt(vUv + vec2(px.x, 0.)) - z) + abs(depthAt(vUv + vec2(0., px.y)) - z)) / z * 8. - .1, 0., 1.);
        g += edge * .14 * (1. - smoothstep(20., 70., z));
        vec3 c = mix(mix(vec3(.012, .016, .07), vec3(.3, .11, .5), g), vec3(.02 + g * .26), uWhite);
        float h = texture2D(tHeat, vUv).r;
        if (h > .02) {
          // The middle of a body is hotter than its rim: how much of the neighbourhood is warm too.
          vec2 o = max(4., uLens * .024) / uRes; float n = 0.;
          n += texture2D(tHeat, vUv + vec2(o.x, 0.)).r + texture2D(tHeat, vUv - vec2(o.x, 0.)).r + texture2D(tHeat, vUv + vec2(0., o.y)).r + texture2D(tHeat, vUv - vec2(0., o.y)).r;
          n += texture2D(tHeat, vUv + o * .7).r + texture2D(tHeat, vUv - o * .7).r + texture2D(tHeat, vUv + vec2(o.x, -o.y) * .7).r + texture2D(tHeat, vUv - vec2(o.x, -o.y) * .7).r;
          float t = h * mix(.86, 1., smoothstep(.5, 1., n / (8. * h)));
          vec3 body = mix(iron(t), vec3(.06 + .94 * t * t * (1.6 - .6 * t)), uWhite);
          // A dark line round whatever stands in front, so two bodies (or an arm over a chest) stay apart.
          vec4 me = texture2D(tHeat, vUv);
          if (me.a > .5) {
            float far = me.g / me.a - .3 / 48., front = 0.; vec2 s = max(2., uLens * .007) / uRes;
            vec4 q = texture2D(tHeat, vUv + vec2(s.x, 0.)); if (q.a > .9 && q.g < far) front += 1.;
            q = texture2D(tHeat, vUv - vec2(s.x, 0.)); if (q.a > .9 && q.g < far) front += 1.;
            q = texture2D(tHeat, vUv + vec2(0., s.y)); if (q.a > .9 && q.g < far) front += 1.;
            q = texture2D(tHeat, vUv - vec2(0., s.y)); if (q.a > .9 && q.g < far) front += 1.;
            body *= 1. - .75 * min(1., front * .7);
          }
          c = mix(c, body, smoothstep(.02, .14, h));
        }
        c += (hash(gl_FragCoord.xy + floor(uTime * 24.) * 7.13) - .5) * .07;
        c *= 1. - .55 * smoothstep(uLens * .78, uLens, r);
        c *= 1. - smoothstep(uLens * uOpen - 2., uLens * uOpen, r);                  // the shutter opening
        c *= 1. - .85 * smoothstep(uLens - 4., uLens - 1., r);                        // the rim
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const compScene = new THREE.Scene(), compCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const compMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp); compMesh.frustumCulled = false; compScene.add(compMesh);

  // The long rifle shows nothing outside its lens, so only the square the lens sits in is drawn: less work than the
  // plain view it replaces. The burst rifle needs the whole picture.
  function cropTo(rt, side, scale) {
    rt.scissorTest = side > 0;
    if (side > 0) rt.scissor.set((rt.width - side * scale) >> 1, (rt.height - side * scale) >> 1, Math.ceil(side * scale), Math.ceil(side * scale));
  }
  // Shield shells are light, and the brightened world picture would turn them into a halo round every body.
  const shells = [];
  function hideShells(o) {
    if (!o.visible) return;
    if (o.isMesh && !Array.isArray(o.material) && o.material.blending === THREE.AdditiveBlending) { o.visible = false; shells.push(o); return; }
    const c = o.children; for (let i = 0; i < c.length; i++) hideShells(c[i]);
  }
  function drawThermal(everyone = false) {
    ensureSize();
    const side = !everyone && comp.uniforms.uAround.value === 0 ? Math.min(worldRT.width, Math.ceil(comp.uniforms.uLens.value * 2) + 48) : 0;
    cropTo(worldRT, side, 1); cropTo(heatRT, side, heatRT.width / worldRT.width);
    smokeMat.uniforms.uThermal.value = 1;
    if (!everyone) for (let i = 0; i < game.fighters.length; i++) hideShells(game.fighters[i].fig.root);
    renderer.setRenderTarget(worldRT); renderer.clear(); renderer.render(scene, camera);
    for (let i = 0; i < shells.length; i++) shells[i].visible = true; shells.length = 0;
    smokeMat.uniforms.uThermal.value = 0;
    renderer.getClearColor(clearWas); const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(heatRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.setClearColor(clearWas, alpha);
    drawFighters(everyone);
    if (ctx.heatDraws) for (const draw of ctx.heatDraws) draw(renderer, camera);
    fillGlows(); if (glowN) renderer.render(glowScene, camera);
    renderer.setRenderTarget(null); renderer.render(compScene, compCam);
  }
  ctx.drawWorld = () => { if (lens) drawThermal(); else renderer.render(scene, camera); };

  // ---------------------------------------------------------------- lens state and its marks
  let lens = null, openAt = 0, rangeAt = 0;
  const el = $('thermal'), range = $('thermal-range'), ticks = [...$('friend-ticks').children], veil = $('smoke-veil'), count = $('smokes');
  function wanted() {
    const f = game.me;
    if (!settings.thermal || game.phase === 'menu' || game.phase === 'over' || !f.alive || f.flag || f.launch || !P.aim) return null;
    const W = WEAPONS[f.weapons[f.slot]?.kind];
    return W?.thermal && P.zoom >= 1 + (W.zoom - 1) * .85 ? W : null;
  }
  function setLens(W, now) {
    if (W === lens) return;
    if (W && !lens) { openAt = now; ctx.tone(2100, .035, 'square', .03); ctx.snd('lock-click', undefined, 0, 0, .3); }
    lens = W; ctx.lensOpen = !!W; document.body.classList.toggle('thermal-lens', !!W);
    el.classList.toggle('narrow', !!W && W.zoom < 4); el.classList.toggle('white', settings.thermalColor === 'white');
    if (!W) for (const t of ticks) put(t, 'display', 'none');
  }
  function frameLens(now) {
    const u = comp.uniforms, narrow = lens.zoom < 4;
    ensureSize();
    u.uLens.value = Math.min(u.uRes.value.x, u.uRes.value.y) * (narrow ? .23 : .34);
    u.uAround.value = narrow ? 1 : 0; u.uWhite.value = settings.thermalColor === 'white' ? 1 : 0;
    u.uTime.value = still.matches ? 0 : now / 1000;
    u.uOpen.value = still.matches ? 1 : Math.min(1, (now - openAt) / 170);
    if (now - rangeAt > 100) {
      rangeAt = now; const me = game.me, [dx, dy, dz] = ctx.dirOf(me), tr = ctx.trace(me, dx, dy, dz, 200), d = tr.best ? tr.best.t : tr.wall.t;
      put(range, 'text', d < 199 ? `${Math.round(d)} m` : '– – m');
    }
    // A small tick over team mates, told apart from enemies by the mark and not by their heat.
    const me = game.me, R = Math.min(innerWidth, innerHeight) * (narrow ? .23 : .34);
    let k = 0;
    for (let i = 0; i < game.fighters.length && k < ticks.length; i++) {
      const f = game.fighters[i]; if (f === me || f.team !== me.team || !f.alive) continue;
      const p = f.fig.root.position, y = p.y + (f.crouch > .5 ? 1.65 : 2.05);
      v.set(p.x, y, p.z).project(camera);
      const sx = (v.x * .5 + .5) * innerWidth, sy = (.5 - v.y * .5) * innerHeight;
      const show = v.z < 1 && Math.hypot(sx - innerWidth / 2, sy - innerHeight / 2) < R - 8 && ctx.los(camera.position.x, camera.position.y, camera.position.z, p.x, y - .35, p.z);
      put(ticks[k], 'display', show ? 'block' : 'none'); if (show) put(ticks[k], 'transform', `translate(${sx | 0}px,${sy | 0}px)`);
      k++;
    }
    while (k < ticks.length) put(ticks[k++], 'display', 'none');
  }

  // ---------------------------------------------------------------- lens glints
  const glintTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const halo = g.createRadialGradient(64, 64, 0, 64, 64, 40); halo.addColorStop(0, 'rgba(255,255,255,1)'); halo.addColorStop(.18, 'rgba(235,245,255,.9)'); halo.addColorStop(1, 'rgba(170,210,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, 128, 128);
    for (const [w, h] of [[128, 3], [3, 76]]) { const s = g.createRadialGradient(64, 64, 0, 64, 64, Math.max(w, h) / 2); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(64 - w / 2, 64 - h / 2, w, h); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glintMat = new THREE.SpriteMaterial({ map: glintTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  const glints = Array.from({ length: 4 }, () => { const s = new THREE.Sprite(glintMat); s.position.y = PARK; s.visible = false; scene.add(s); return s; });
  const eyeY = f => f.y + (f.crouch > .5 ? 1.15 : 1.62);
  // Is `a` looking through its scope within 12 degrees of `b`, close enough to flash?
  function scopedAt(a, b) {
    const dx = b.x - a.x, dy = eyeY(b) - eyeY(a), dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
    if (d > GLINT_RANGE || d < 4) return 0;
    const cp = Math.cos(a.pitch);
    return (dx * Math.sin(a.yaw) * cp + dy * Math.sin(a.pitch) + dz * Math.cos(a.yaw) * cp) / d >= GLINT_COS ? d : 0;
  }
  function frameGlints(now) {
    const me = game.me; let n = 0;
    if (game.phase === 'live' && me.alive) for (let i = 0; i < game.fighters.length && n < glints.length; i++) {
      const f = game.fighters[i]; if (f.team === me.team || !f.alive || !f.scoped) continue;
      const d = scopedAt(f, me); if (!d) continue;
      const x = f.x + Math.sin(f.yaw) * .45, y = eyeY(f) + Math.sin(f.pitch) * .45 - .04, z = f.z + Math.cos(f.yaw) * .45;
      const c = camera.position;
      if (!ctx.los(c.x, c.y, c.z, x, y, z) || (!lens && smoked(c.x, c.y, c.z, x, y, z))) continue;
      const s = glints[n++]; s.visible = true; s.position.set(x, y, z);
      // The same size on screen however far, so it reads across the hall.
      s.scale.setScalar(d * Math.tan(camera.fov * Math.PI / 360) * .19 * (still.matches ? 1 : .85 + .15 * Math.sin(now / 90 + i)));
    }
    while (n < glints.length) { glints[n].visible = false; glints[n++].position.y = PARK; }
  }

  // Who is looking through a thermal scope (ten times a second), and bots answering the glint they see.
  let scopeClock = 0;
  function tickScopes() {
    for (let i = 0; i < game.fighters.length; i++) {
      const f = game.fighters[i], w = f.weapons[f.slot], thermal = f.alive && !f.flag && !f.launch && !!WEAPONS[w?.kind]?.thermal;
      if (!f.bot) { f.scoped = thermal && P.aim; continue; }
      let on = false;
      if (thermal && !(w.reloading > 0)) {
        const B = f.brain.B; on = !!B.target;
        if (!on) for (const m of B.memory.values()) if (f.clock - m.at < 4) { on = true; break; }
      }
      f.scoped = on;
    }
    for (let i = 0; i < game.fighters.length; i++) {
      const b = game.fighters[i]; if (!b.bot || !b.alive) continue;
      for (let j = 0; j < game.fighters.length; j++) {
        const s = game.fighters[j]; if (s.team === b.team || !s.alive || !s.scoped || !scopedAt(s, b)) continue;
        const toS = Math.atan2(s.x - b.x, s.z - b.z);
        if (Math.cos(toS - b.yaw) < -.3 || !ctx.los(b.x, eyeY(b), b.z, s.x, eyeY(s), s.z) || smoked(b.x, eyeY(b), b.z, s.x, eyeY(s), s.z) && !b.scoped) continue;
        const B = b.brain.B;
        B.memory.set(s.id, { x: s.x, z: s.z, y: s.y, at: b.clock }); B.glintAt = b.clock; B.glintFrom = s;
        if (!B.target) { B.yawGoal = toS; B.turn = 7; }
        // Step out of the line.
        if (b.clock > (b.dodgeAt || 0)) { const side = Math.random() < .5 ? -1 : 1; b.push = [Math.cos(toS) * side * .9, -Math.sin(toS) * side * .9]; b.dodgeAt = b.clock + 2.5; }
        break;
      }
    }
  }

  // ---------------------------------------------------------------- smoke
  const clouds = Array.from({ length: CLOUDS }, () => ({ on: false, x: 0, y: 0, z: 0, age: 0, life: 12, r: 4.5, grow: .6 }));
  // Each cloud is the same ball of puffs, turned: [x, y, z (unit ball, y up), size, shade, spin].
  const seed = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const puffs = Array.from({ length: PUFFS }, (_, i) => {
    const a = i * 2.39996, r = i < 5 ? .2 * seed() : .35 + .42 * seed(), y = i < 5 ? seed() * .5 - .2 : 1 - 2 * ((i - 5 + .5) / (PUFFS - 5)), h = Math.sqrt(1 - Math.min(1, y * y));
    return [Math.cos(a) * h * r, y * r, Math.sin(a) * h * r, .44 + .2 * seed(), .82 + .3 * (y * .5 + .5) + .08 * seed(), seed() * 6.28];
  });
  const puffTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 46; i++) {
      const a = seed() * 6.28, d = Math.sqrt(seed()) * 36, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rad = 14 + seed() * 14;
      const s = g.createRadialGradient(x, y, 0, x, y, rad); s.addColorStop(0, 'rgba(255,255,255,.34)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return new THREE.CanvasTexture(c);
  })();
  const smoke = instanced(CLOUDS * PUFFS, [['iPos', 3], ['iSize', 1], ['iLook', 4]]);   // look: alpha, shade, spin, first solid
  // The solid boxes round each cloud. A puff fades out as it nears one (or the ground), so no hard edge shows where its
  // flat card would cut into a floor, wall or roof. No depth texture needed, so the ordinary view and the replay get it.
  const lows = Array.from({ length: CLOUDS * SOLIDS }, () => new THREE.Vector3(0, -999, 0)), highs = lows.map(v => v.clone()), near = [];
  function solidsFor(c, i) {
    const reach = c.r * 1.4, boxes = ctx.L.boxes; near.length = 0;
    c.ceiling = Infinity;
    for (let k = 0; k < boxes.length; k++) {
      const b = boxes[k]; if (b.kind === 'barrier') continue;
      const dx = Math.max(b.minX - c.x, 0, c.x - b.maxX), dz = Math.max(b.minZ - c.z, 0, c.z - b.maxZ), d = Math.hypot(dx, dz), low = b.minY || 0;
      if (d > reach || low > c.y + reach) continue;
      const over = d === 0 && low > c.y + .5;
      if (over) c.ceiling = Math.min(c.ceiling, low);
      near.push({ b, d: over ? -1 : d, over });
    }
    near.sort((a, b) => a.d - b.d);
    for (let k = 0; k < SOLIDS; k++) {
      const s = near[k], at = i * SOLIDS + k;
      if (!s) { lows[at].set(0, -999, 0); highs[at].set(0, -999, 0); continue; }
      // A roof over the cloud holds it down: nothing is drawn above it either.
      lows[at].set(s.b.minX, s.b.minY || 0, s.b.minZ); highs[at].set(s.b.maxX, s.over ? 99 : s.b.maxY, s.b.maxZ);
    }
  }
  const smokeMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: puffTex }, uThermal: { value: 0 }, uLow: { value: lows }, uHigh: { value: highs } }, transparent: true, depthWrite: false,
    defines: { SOLIDS, TOTAL: CLOUDS * SOLIDS },
    vertexShader: `attribute vec3 iPos; attribute vec4 iLook; attribute float iSize; varying vec2 vUv; varying vec2 vLook; varying vec3 vAt; flat varying int vFirst;
      void main() {
        vec4 mv = viewMatrix * vec4(iPos, 1.);
        // Puffs right at the eye shrink to nothing: standing inside costs no more than standing outside.
        float s = iSize * smoothstep(.6, 2.4, -mv.z);
        float c = cos(iLook.z), n = sin(iLook.z); vec2 p = mat2(c, n, -n, c) * position.xy;
        mv.xy += p * s; vUv = position.xy * .5 + .5; vLook = iLook.xy; vFirst = int(iLook.w + .5);
        // Where this corner is in the world (the view matrix only turns and moves).
        vAt = iPos + vec3(p.x * s, p.y * s, 0.) * mat3(viewMatrix);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uThermal; uniform vec3 uLow[TOTAL], uHigh[TOTAL]; varying vec2 vUv; varying vec2 vLook; varying vec3 vAt; flat varying int vFirst;
      void main() {
        float a = min(1., texture2D(uMap, vUv).a * 1.5) * vLook.x * smoothstep(0., 1., vAt.y);
        if (a < .004) discard;
        float gap = 9.;
        for (int k = 0; k < SOLIDS; k++) { vec3 d = max(uLow[vFirst + k] - vAt, vAt - uHigh[vFirst + k]); gap = min(gap, length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.)); }
        a *= smoothstep(0., .75, gap);
        vec3 c = vec3(.33, .34, .35) * vLook.y;
        if (uThermal > .5) { a *= .13; c = vec3(.5); }
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const smokeMesh = new THREE.Mesh(smoke.g, smokeMat); smokeMesh.frustumCulled = false; smokeMesh.renderOrder = 3; scene.add(smokeMesh);

  const spread = c => { const k = Math.min(1, c.age / c.grow); return 1 - (1 - k) * (1 - k); };
  const thinning = c => Math.min(1, Math.max(0, (c.life - c.age) / 1.8));
  function smokeAt(x, y, z) {
    const S = ctx.rules().smoke;
    let c = clouds.find(c => !c.on) || clouds.reduce((a, b) => b.age > a.age ? b : a);
    Object.assign(c, { on: true, x, y: Math.max(0, y - .1), z, age: 0, life: S.life, r: S.radius, grow: S.grow });
    solidsFor(c, clouds.indexOf(c));
    const me = game.me, d = Math.hypot(me.x - x, me.z - z);
    ctx.crackle(.3 / (1 + d * .12), 2600, 1.8); ctx.snd('whoosh-punch', x, y + .5, z, .9, .45);
  }
  // Does smoke lie on this line? Each cloud is a squat ball a little inside what is drawn.
  function smoked(ax, ay, az, bx, by, bz) {
    for (let i = 0; i < CLOUDS; i++) {
      const c = clouds[i]; if (!c.on || thinning(c) < .5) continue;
      const rx = c.r * .9 * spread(c), ry = rx * .72; if (rx < .5) continue;
      const px = (ax - c.x) / rx, py = (ay - c.y - 1) / ry, pz = (az - c.z) / rx;
      const dx = (bx - ax) / rx, dy = (by - ay) / ry, dz = (bz - az) / rx, l = dx * dx + dy * dy + dz * dz || 1;
      const t = Math.max(0, Math.min(1, -(px * dx + py * dy + pz * dz) / l));
      if ((px + dx * t) ** 2 + (py + dy * t) ** 2 + (pz + dz * t) ** 2 < 1) return true;
    }
    return false;
  }
  ctx.smokeAt = smokeAt; ctx.smoked = smoked; ctx.clouds = clouds;
  ctx.sightBlocked = (ax, ay, az, bx, by, bz) => {
    if (!smoked(ax, ay, az, bx, by, bz)) return false;
    // Bots ask from a fighter's own eye: one with its thermal scope up sees through.
    for (let i = 0; i < game.fighters.length; i++) { const f = game.fighters[i]; if (f.x === ax && f.z === az) return !f.scoped; }
    return true;
  };
  function fillSmoke() {
    let n = 0;
    const a = smoke.a;
    for (let i = 0; i < CLOUDS; i++) {
      const c = clouds[i]; if (!c.on) continue;
      const g = spread(c), r = c.r * g, fade = thinning(c), turn = i * 2.1 + c.age * .06, co = Math.cos(turn), si = Math.sin(turn);
      for (let k = 0; k < PUFFS; k++) {
        const p = puffs[k], o = n++ * smoke.stride;
        a[o] = c.x + (p[0] * co - p[2] * si) * r; a[o + 1] = Math.min(c.ceiling - .6, c.y + 1.15 + p[1] * r * .72 + (1 - fade) * .6); a[o + 2] = c.z + (p[0] * si + p[2] * co) * r;
        a[o + 3] = p[3] * c.r * (.35 + .65 * g) * (1.25 - .25 * fade); a[o + 4] = .92 * fade * Math.min(1, c.age * 8); a[o + 5] = p[4]; a[o + 6] = p[5] + c.age * (k & 1 ? .12 : -.1); a[o + 7] = i * SOLIDS;
      }
    }
    if (n || smoke.g.instanceCount) { smoke.g.instanceCount = n; smoke.buf.needsUpdate = true; }
  }
  // Standing inside one: a flat grey over the view (no extra drawing).
  function frameVeil() {
    let d = 0; const p = camera.position;
    for (let i = 0; i < CLOUDS; i++) {
      const c = clouds[i]; if (!c.on) continue;
      const rx = c.r * spread(c) || 1, q = Math.hypot((p.x - c.x) / rx, (p.y - c.y - 1) / (rx * .72), (p.z - c.z) / rx);
      d = Math.max(d, Math.min(1, Math.max(0, (1.02 - q) / .3)) * thinning(c));
    }
    put(veil, 'opacity', (d * (lens ? .1 : .95)).toFixed(2));
  }
  function clearSmoke() { for (const c of clouds) c.on = false; fillSmoke(); }

  // ---------------------------------------------------------------- the round
  hooks.on('match', () => { states.clear(); });
  hooks.on('round', () => {
    clearSmoke(); for (const s of flares) s.life = 0;
    for (const f of game.fighters) { f.smokes = ctx.rules().smoke.count; f.scoped = false; f.dodgeAt = 0; }
  });
  hooks.on('died', o => { stateOf(o).diedAt = game.timeIn || 0; o.scoped = false; });
  hooks.on('smoke', (x, y, z) => smokeAt(x, y, z));
  hooks.on('fire', f => {
    const cp = Math.cos(f.pitch), me = f === game.me;
    flare(f.x + Math.sin(f.yaw) * cp * .9 - (me ? Math.cos(f.yaw) * .14 : 0), eyeY(f) - .2 + Math.sin(f.pitch) * .9, f.z + Math.cos(f.yaw) * cp * .9 + (me ? Math.sin(f.yaw) * .14 : 0), .3, 1, .12);
  });
  hooks.on('explode', (x, y, z, o) => { flare(x, y + .3, z, (o?.radius || 4) * .5, 1, .5); flare(x, y + .5, z, (o?.radius || 4) * .35, .55, 2.5); });
  hooks.on('tick', dt => {
    for (let i = 0; i < CLOUDS; i++) { const c = clouds[i]; if (c.on && (c.age += dt) >= c.life) c.on = false; }
    for (let i = 0; i < flares.length; i++) if (flares[i].life > 0) flares[i].life -= dt;
    if ((scopeClock += dt) >= .1) { scopeClock = 0; tickScopes(); }
  });
  hooks.on('frame', (dt, now) => {
    if (game.phase === 'menu') clearSmoke();
    setLens(wanted(), now);
    if (lens) frameLens(now);
    frameGlints(now);
    fillSmoke(); frameVeil();
    const S = ctx.rules().smoke, n = game.me.smokes || 0;
    put(count, 'text', '●'.repeat(n) + '○'.repeat(Math.max(0, S.max - n)));
  });

  // Everything compiled and allocated before the first shot: the targets, the world as drawn into a target, heat for
  // still and skinned meshes, the lens, the smoke and the glint.
  hooks.on('prewarm', () => {
    const bone = new THREE.Bone(), geo = new THREE.BoxGeometry(.1, .1, .1), n = geo.attributes.position.count;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4));
    const weights = new Float32Array(n * 4); for (let i = 0; i < n; i++) weights[i * 4] = 1;
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    const dummy = new THREE.Group(), st = { mats: [] };
    const marked = geo.clone(); marked.setAttribute('aHeat', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    for (const src of [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial({ map: puffTex, alphaTest: .5 })]) for (const g of [geo, marked]) {
      const skin = new THREE.SkinnedMesh(g, src); skin.add(bone); skin.bind(new THREE.Skeleton([bone])); skin.frustumCulled = false; dummy.add(skin);
      const flat = new THREE.Mesh(g, src); flat.frustumCulled = false; dummy.add(flat);
    }
    const culled = []; scene.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    smoke.g.instanceCount = CLOUDS * PUFFS; for (const s of glints) s.visible = true; flare(0, PARK, 0, .1, 1, .1); flares[(flareAt - 1) % flares.length].life = .1;
    renderer.compile(scene, camera);
    drawThermal(true);
    renderer.setRenderTarget(heatRT); dress(dummy, st, 1); renderer.render(dummy, camera); renderer.setRenderTarget(null);
    for (let k = 0; k < swapped.length; k++) swapped[k].material = originals[k]; swapped.length = originals.length = hidden.length = 0;
    smoke.g.instanceCount = 0; for (const s of glints) s.visible = false; for (const s of flares) s.life = 0;
    for (const o of culled) o.frustumCulled = true;
    renderer.clear();
  });
}
