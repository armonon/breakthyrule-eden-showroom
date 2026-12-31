// BREAKLINE's picture pipeline: the world and the gun in hand are drawn into one linear HDR picture (half floats, with
// depth), and a short chain turns that into the frame: ambient occlusion from depth, temporal anti-aliasing, bloom from
// what is brighter than white (neon, bulbs, muzzle flash, tracers), then tone mapping (three's ACES, as the plain
// renderer uses), a night grade, vignette, grain and a light sharpen. Made for a night street with neon.
//
//   LOW     the chain is off: the frame is drawn as before (ACES in the materials, 4x MSAA)
//   MEDIUM  HDR + TAA, bloom, grade, vignette, grain                (phones: this at most, with a shorter bloom)
//   HIGH    the same with ambient occlusion and sharpen
// (4x MSAA on the half-float picture was measured at 2560x1440: several ms a frame more than TAA, so TAA is the
// anti-aliasing on both tiers; post.aa('msaa') still tries it.)
//
// Chosen in the menu and on the pause screen (Graphics; Auto picks by device), kept in settings.post; ?post=low|medium|high
// for one visit. Motion blur (from the camera's own movement only) is a setting, off by default.
//
// main.js calls, each frame it draws:   post.begin()  ·  renderer.clear(), the world  ·  post.drawView(viewScene, viewCam)  ·  post.end(now)
// begin() remembers the target that was bound (the screen, or the picture a visual style draws from: styles.js) and the
// finished frame is written there, with the scene's depth when that target keeps one, so styles read depth as before.
// The thermal lens is display-referred and composes as it always did: while it is open the chain steps aside.
//
// For the other parts (window.breaklineCtx.post):
//   post.set({ ... })   knobs, all live; post.get() reads them:
//     exposure 1.35            the same exposure the plain renderer uses
//     bloom .5                 how much of the bloom picture is added
//     bloomThreshold 1         linear scene value (before exposure) where bloom starts; plain walls stay under it
//     bloomKnee .5             how softly it starts (0 = hard)
//     bloomRadius .6           how far the glow spreads (0 tight .. 1 wide)
//     ao .8, aoRadius .9 (m), aoIntensity 2.6, aoFar 42 (m)
//     taaFeedback .9           how much of the last frames is kept
//     sharpen .3, vignette .26, grain .016, contrast .1, saturation 1.06
//     shadowTint [r,g,b]       multiplies the darks (deep blue), highTint [r,g,b] the lights (warm), lift [r,g,b] is added to black
//     motionBlur .6            strength when the setting is on
//   Emissive things: a material with toneMapped:false (or any colour above 1) lands in the HDR picture as it is; give neon and
//   bulbs colours of about 2 to 6 and they glow, with their hue kept by the tone curve. Under bloomThreshold nothing glows.
//   Shaders that write display colours straight to gl_FragColor (no <colorspace_fragment>) are adopted when a map loads:
//   their output is read as display colour and turned linear while the chain is on, so they look as they did.
//   post.tier(), post.setTier('high'), post.view('ao'|'bloom'|'hdr'|null), post.stats() (sizes, passes, GPU ms with ?gputime),
//   post.aa('taa'|'msaa'|null) tries the other anti-aliasing on any tier.
const GUN = .02;   // the gun in hand is drawn into the nearest 2% of the depth range: closer than the world can be, and a mask for the chain
const TIERS = ['low', 'medium', 'high'];
const phoneLike = () => (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) || /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
// The tier the page starts with (main.js asks before the renderer exists: the canvas only needs its own MSAA on LOW).
export function tierAtLoad(settings) {
  const q = new URLSearchParams(location.search).get('post');
  if (q === '0' || q === 'off') return 'low';
  if (TIERS.includes(q)) return q;
  if (TIERS.includes(settings.post)) return settings.post === 'high' && phoneLike() ? 'medium' : settings.post;
  return window.btrSoftwareGL?.() ? 'low' : phoneLike() ? 'medium' : 'high';
}

// A material with toneMapped:false says "this is the colour the screen shows" (signs, bulbs, the sky, a muzzle flash).
// In the linear picture that colour is turned back into the light that the chain's tone curve shows as that colour
// (the inverse of three's ACES at the game's exposure): it looks as it did, and where it was bright it is now brighter
// than white, so it glows. Only in materials the chain has adopted (BL_DISPLAY), and only when drawing into a linear
// picture (on the screen, or in a style's picture, linearToOutputTexel is the sRGB curve and nothing changes).
const EXPOSURE = 1.35;
export function patchChunks(T) {
  const C = T.ShaderChunk; if (C.tonemapping_fragment.includes('BL_DISPLAY')) return;
  C.tonemapping_fragment = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#elif defined( BL_DISPLAY )
	if ( linearToOutputTexel( vec4( .5 ) ).r < .51 ) {
		vec3 blY = clamp( inverse( mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 ) ) * clamp( gl_FragColor.rgb, 0., 1. ), 0., .975 );
		vec3 blA = 1. - .983729 * blY, blB = .0245786 - .4329510 * blY, blC = -.000090537 - .238081 * blY;
		gl_FragColor.rgb = max( inverse( mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 ) ) * ( ( -blB + sqrt( max( blB * blB - 4. * blA * blC, 0. ) ) ) / ( 2. * blA ) ), 0. ) / ${(EXPOSURE / .6).toFixed(4)};
	}
#endif`;
}

export function install(ctx) {
  const { THREE: T, renderer, scene, camera, hooks, settings, saveSettings } = ctx;
  patchChunks(T);
  const query = new URLSearchParams(location.search), gl = renderer.getContext();
  const phone = phoneLike() || !!ctx.feel?.touch;
  const able = renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const canvasAA = !!gl.getContextAttributes()?.antialias;
  let tier = able ? tierAtLoad(settings) : 'low', aaForce = ['taa', 'msaa'].includes(query.get('postaa')) ? query.get('postaa') : null, shed = 0, view = 0;   // ?postaa=taa|msaa tries the other anti-aliasing
  const K = { exposure: EXPOSURE, bloom: .5, bloomThreshold: 1, bloomKnee: .5, bloomRadius: .6, ao: .8, aoRadius: .9, aoIntensity: 2.6, aoFar: 42,
    taaFeedback: .9, sharpen: .3, vignette: .26, grain: .016, contrast: .1, saturation: 1.06, shadowTint: [.9, .97, 1.12], highTint: [1.045, 1, .93], lift: [.002, .004, .011], motionBlur: .6 };
  // What this frame's chain does, from the tier, the device and what the adaptive step has shed.
  const plan = () => {
    const high = tier === 'high';
    return { aa: aaForce || 'taa', ao: high && shed < 1 && K.ao > 0, sharpen: high && shed < 2 && K.sharpen > 0, levels: Math.max(3, (phone ? 4 : high ? 6 : 5) - (shed >= 2 ? 1 : 0)), blur: !!settings.motionBlur && !matchMedia('(prefers-reduced-motion: reduce)').matches };
  };

  // ---------------------------------------------------------------- targets
  const size = new T.Vector2(); let W = 0, H = 0;
  const half = (w, h, filter = T.LinearFilter) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, minFilter: filter, magFilter: filter, generateMipmaps: false });
  let sceneRT = null, sceneAA = '', history = [null, null], hi = 0, historyValid = false, aoA = null, aoB = null, down = [], up = [], plainRT = null;
  function makeScene(aa) {
    sceneRT?.depthTexture?.dispose(); sceneRT?.dispose();
    const depth = new T.DepthTexture(W, H); depth.type = T.UnsignedIntType;
    sceneRT = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: aa === 'msaa' ? 4 : 0, depthTexture: depth, generateMipmaps: false });
    sceneAA = aa; historyValid = false;
  }
  function ensure(p) {
    renderer.getDrawingBufferSize(size);
    const w = Math.max(2, size.x | 0), h = Math.max(2, size.y | 0), resized = w !== W || h !== H;
    if (resized) { W = w; H = h; for (const t of [...history, aoA, aoB, ...down, ...up]) t?.dispose(); history = [null, null]; aoA = aoB = null; down = []; up = []; }
    if (resized || sceneAA !== p.aa) makeScene(p.aa);
    if (p.aa === 'taa' || p.ao) { if (!history[0]) { history = [half(W, H), half(W, H)]; historyValid = false; } } else if (history[0]) { history[0].dispose(); history[1].dispose(); history = [null, null]; }
    if (p.ao) { if (!aoA) { aoA = half(W >> 1, H >> 1, T.NearestFilter); aoB = half(W >> 1, H >> 1, T.NearestFilter); } } else if (aoA) { aoA.dispose(); aoB.dispose(); aoA = aoB = null; }
    if (down.length !== p.levels) {
      for (const t of [...down, ...up]) t.dispose(); down = []; up = [];
      for (let i = 0, bw = W, bh = H; i < p.levels; i++) { bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); down.push(half(bw, bh)); if (i < p.levels - 1) up.push(half(bw, bh)); }
    }
  }

  // ---------------------------------------------------------------- passes
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new T.Mesh(tri); quad.frustumCulled = false;
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  const all = [];
  const mat = (fragmentShader, uniforms, defines = {}, extra = {}) => { const m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false, ...extra }); all.push(m); return m; };
  const u = v => ({ value: v });
  function pass(material, out) { quad.material = material; renderer.setRenderTarget(out); renderer.render(quad, quadCam); passes++; }
  let passes = 0;
  const COMMON = `
    float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
    vec3 tm(vec3 c) { return c / (1. + luma(c)); }                    // a reversible squeeze, so one neon pixel cannot outweigh its neighbours
    vec3 itm(vec3 c) { return c / max(1. - luma(c), 1e-3); }`;

  // Ambient occlusion at half size: the view position from depth, the normal from the flatter neighbour on each axis,
  // eight spiral samples in a radius given in metres. Not on the sky, not on the gun in hand.
  const proj = { uProjInv: u(new T.Matrix4()), uTexel: u(new T.Vector2()) };
  const aoMat = mat(`varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uProjInv; uniform vec2 uTexel; uniform float uRadius, uProjScale, uIntensity, uTurn, uFar, uAspect;
    vec3 viewPos(vec2 uv) { float d = texture2D(tDepth, uv).x; vec4 p = uProjInv * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }
    void main() {
      float d = texture2D(tDepth, vUv).x;
      if (d >= 1. || d < ${GUN}) { gl_FragColor = vec4(1., d < ${GUN} ? 0. : 1e4, 0., 1.); return; }
      vec3 p = viewPos(vUv);
      vec3 r = viewPos(vUv + vec2(uTexel.x, 0.)) - p, l = p - viewPos(vUv - vec2(uTexel.x, 0.)), t = viewPos(vUv + vec2(0., uTexel.y)) - p, b = p - viewPos(vUv - vec2(0., uTexel.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)); if (dot(n, p) > 0.) n = -n;
      float sr = min(uRadius * uProjScale / -p.z, .14), occ = 0.;
      vec2 cell = mod(floor(gl_FragCoord.xy), 4.); float turn = (dot(cell, vec2(4., 1.)) * 7. + .5) / 16. * 6.2832 + uTurn, jit = mod(cell.x + cell.y * 2., 4.) / 4.;
      for (int i = 0; i < 8; i++) {
        float k = (float(i) + jit) / 8., a = turn + k * 18.85; vec2 s = vUv + vec2(cos(a) / uAspect, sin(a)) * sr * k;
        vec3 v = viewPos(s) - p; float len = length(v) + 1e-4;
        occ += max(0., dot(v / len, n) - .1) * clamp(1. - len / uRadius, 0., 1.);
      }
      float ao = clamp(1. - occ / 8. * uIntensity, 0., 1.);
      gl_FragColor = vec4(mix(ao, 1., smoothstep(uFar * .55, uFar, -p.z)), -p.z, 0., 1.);
    }`, { tDepth: u(null), ...proj, uRadius: u(1), uProjScale: u(1), uIntensity: u(1), uTurn: u(0), uFar: u(40), uAspect: u(1) });
  // A blur that stops at depth edges, so the shade never bleeds over a silhouette.
  const aoBlur = mat(`varying vec2 vUv; uniform sampler2D tAO; uniform vec2 uDir;
    void main() { vec2 c = texture2D(tAO, vUv).xy; float sum = c.x, w = 1.;
      for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 s = texture2D(tAO, vUv + uDir * float(i)).xy; float k = exp(-abs(s.y - c.y) / (.05 * c.y + .02)) * (1. - abs(float(i)) / 4.); sum += s.x * k; w += k; }
      gl_FragColor = vec4(sum / w, c.y, 0., 1.); }`, { tAO: u(null), uDir: u(new T.Vector2()) });

  // The resolve: the occlusion goes onto the frame (spared where the frame is a light), and with TAA the last frames are
  // found again through depth and the camera's movement, pulled into the colours of the pixel's neighbourhood (so nothing
  // trails behind a fighter) and blended in. The gun in hand moves with the screen, so its history is where it is.
  const RESOLVE = `varying vec2 vUv; uniform sampler2D tScene, tHistory, tDepth, tAO; uniform mat4 uReproj, uProjInv; uniform vec2 uTexel, uAOTexel; uniform float uFeedback, uAO, uReset;
    ${COMMON}
    vec3 toY(vec3 c) { return vec3(.25 * c.r + .5 * c.g + .25 * c.b, .5 * c.r - .5 * c.b, -.25 * c.r + .5 * c.g - .25 * c.b); }
    vec3 fromY(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
    #ifdef AO
    float aoAt(vec2 uv, float z) {
      vec2 f = uv / uAOTexel - .5, b = (floor(f) + .5) * uAOTexel, w = fract(f); float sum = 0., tot = 0.;
      for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec2 a = texture2D(tAO, b + vec2(float(i), float(j)) * uAOTexel).xy;
        float k = (i == 0 ? 1. - w.x : w.x) * (j == 0 ? 1. - w.y : w.y) * exp(-abs(a.y - z) / (.04 * z + .02)) + 1e-5; sum += a.x * k; tot += k; }
      return sum / tot;
    }
    #endif
    #ifdef TAA
    vec3 historyAt(vec2 uv) {                                          // Catmull-Rom in five taps: the kept frames stay sharp while the view moves
      vec2 pos = uv / uTexel, c = floor(pos - .5) + .5, f = pos - c;
      vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w12 = w1 + w2;
      vec2 t0 = (c - 1.) * uTexel, t3 = (c + 2.) * uTexel, t12 = (c + w2 / w12) * uTexel;
      vec3 r = texture2D(tHistory, vec2(t12.x, t0.y)).rgb * (w12.x * w0.y) + texture2D(tHistory, vec2(t0.x, t12.y)).rgb * (w0.x * w12.y) + texture2D(tHistory, t12).rgb * (w12.x * w12.y)
        + texture2D(tHistory, vec2(t3.x, t12.y)).rgb * (w3.x * w12.y) + texture2D(tHistory, vec2(t12.x, t3.y)).rgb * (w12.x * w3.y);
      return max(r / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y), 0.);
    }
    #endif
    void main() {
      vec3 c = texture2D(tScene, vUv).rgb; float d = texture2D(tDepth, vUv).x, shade = 1.;
      #ifdef AO
      if (d < 1. && d >= ${GUN}) { vec4 p = uProjInv * vec4(vec3(vUv, d) * 2. - 1., 1.); shade = mix(1., aoAt(vUv, -p.z / p.w), uAO * (1. - smoothstep(.5, 1.5, luma(c)))); }
      #endif
      c *= shade;
      #ifdef TAA
      vec3 cy = toY(tm(c)), m1 = cy, m2 = cy * cy, lo = cy, hi = cy;
      // The neighbourhood is the pixel's plus (five taps): the four corners cost a fifth of the pass and changed nothing visible.
      for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(uTexel.x, 0.) : i == 1 ? vec2(-uTexel.x, 0.) : i == 2 ? vec2(0., uTexel.y) : vec2(0., -uTexel.y);
        vec3 s = toY(tm(texture2D(tScene, vUv + o).rgb * shade)); m1 += s; m2 += s * s; lo = min(lo, s); hi = max(hi, s); }
      m1 /= 5.; vec3 sd = sqrt(max(m2 / 5. - m1 * m1, 0.)); lo = max(lo, m1 - sd * 1.5); hi = min(hi, m1 + sd * 1.5);
      // Whatever is nearest in the pixel's cross says how it moved: a thin wire then carries its own history, not the wall's behind it.
      float dn = d; dn = min(dn, texture2D(tDepth, vUv + vec2(uTexel.x, 0.)).x); dn = min(dn, texture2D(tDepth, vUv - vec2(uTexel.x, 0.)).x); dn = min(dn, texture2D(tDepth, vUv + vec2(0., uTexel.y)).x); dn = min(dn, texture2D(tDepth, vUv - vec2(0., uTexel.y)).x);
      vec2 prev = vUv; if (dn >= ${GUN}) { vec4 q = uReproj * vec4(vec3(vUv, dn) * 2. - 1., 1.); prev = q.xy / q.w * .5 + .5; }
      float keep = uFeedback * (1. - uReset); if (prev.x < 0. || prev.x > 1. || prev.y < 0. || prev.y > 1.) keep = 0.;
      keep *= 1. - .12 * clamp(length((prev - vUv) / uTexel) / 24., 0., 1.);
      vec3 h = clamp(toY(tm(historyAt(prev))), lo, hi);
      c = min(itm(max(fromY(mix(cy, h, keep)), 0.)), 64.);
      #endif
      gl_FragColor = vec4(c, 1.);
    }`;
  const resolveU = () => ({ tScene: u(null), tHistory: u(null), tDepth: u(null), tAO: u(null), uReproj: u(new T.Matrix4()), ...proj, uAOTexel: u(new T.Vector2()), uFeedback: u(.9), uAO: u(0), uReset: u(1) });
  const resolve = { taa: mat(RESOLVE, resolveU(), { TAA: 1 }), taaAO: mat(RESOLVE, resolveU(), { TAA: 1, AO: 1 }), ao: mat(RESOLVE, resolveU(), { AO: 1 }) };

  // Bloom. The first step keeps only what is above the threshold (softly), weighted so a single hot pixel does not
  // flicker; then a chain of halvings and a chain back up, each level mixed with the wider one below it. Every step
  // sums to one, so the glow never holds more light than was above the threshold.
  const bright = mat(`varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold, uKnee;
    ${COMMON}
    void main() { vec3 sum = vec3(0.); float tot = 0.;
      for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec3 s = min(texture2D(tSrc, vUv + (vec2(float(i), float(j)) * 2. - 1.) * uTexel).rgb, 64.); float w = 1. / (1. + luma(s)); sum += s * w; tot += w; }
      vec3 c = sum / tot; float br = max(c.r, max(c.g, c.b)), soft = clamp(br - uThreshold + uKnee, 0., 2. * uKnee); soft = soft * soft / (4. * uKnee + 1e-4);
      gl_FragColor = vec4(c * max(soft, br - uThreshold) / max(br, 1e-4), 1.); }`, { tSrc: u(null), uTexel: u(new T.Vector2()), uThreshold: u(1), uKnee: u(.5) });
  const downMat = mat(`varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
    void main() { vec3 c = texture2D(tSrc, vUv).rgb * 4.; c += texture2D(tSrc, vUv + uTexel * vec2(-1, -1)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1, -1)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1, 1)).rgb + texture2D(tSrc, vUv + uTexel).rgb; gl_FragColor = vec4(c / 8., 1.); }`,
    { tSrc: u(null), uTexel: u(new T.Vector2()) });
  const upMat = mat(`varying vec2 vUv; uniform sampler2D tSrc, tBase; uniform vec2 uTexel; uniform float uRadius;
    void main() { vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-2, 0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(2, 0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0, -2)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0, 2)).rgb;
      c += (texture2D(tSrc, vUv + uTexel * vec2(-1, -1)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1, -1)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1, 1)).rgb + texture2D(tSrc, vUv + uTexel).rgb) * 2.;
      gl_FragColor = vec4(mix(texture2D(tBase, vUv).rgb, c / 12., uRadius), 1.); }`, { tSrc: u(null), tBase: u(null), uTexel: u(new T.Vector2()), uRadius: u(.6) });

  // The last pass: sharpen, add the glow, tone map (three's ACES), grade for a night street (deep blue darks that keep
  // their detail, warm lights), vignette, a little grain (which also dithers the dark sky), sRGB.
  const FINAL = `varying vec2 vUv; uniform sampler2D tScene, tBloom, tDepth, tAO; uniform mat4 uReproj; uniform vec2 uTexel; uniform vec3 uShadow, uHigh, uLift;
    uniform float uExposure, uBloom, uSharpen, uVignette, uGrain, uTime, uContrast, uSaturation, uAspect, uBlur, uView;
    ${COMMON}
    vec3 fit(vec3 v) { vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081; return a / b; }
    vec3 aces(vec3 c) { c *= uExposure / .6;
      c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = fit(c);
      return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
    vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec3 c = texture2D(tScene, vUv).rgb;
      #ifdef BLUR
      { float d = texture2D(tDepth, vUv).x;
        if (d >= ${GUN}) { vec4 q = uReproj * vec4(vec3(vUv, d) * 2. - 1., 1.); vec2 vel = (vUv - (q.xy / q.w * .5 + .5)) * uBlur; float len = length(vel / uTexel);
          if (len > 1.5) { vel *= min(1., 28. / len); float j = hash(gl_FragCoord.xy + uTime) - .5; vec3 sum = c; float n = 1.;
            for (int i = 1; i < 6; i++) { vec2 s = vUv - vel * ((float(i) + j) / 5. - .5); if (texture2D(tDepth, s).x >= ${GUN}) { sum += texture2D(tScene, s).rgb; n += 1.; } }
            c = mix(c, sum / n, smoothstep(1.5, 5., len)); } } }
      #endif
      #ifdef SHARPEN
      { vec3 a = tm(texture2D(tScene, vUv + vec2(uTexel.x, 0.)).rgb), b = tm(texture2D(tScene, vUv - vec2(uTexel.x, 0.)).rgb), e = tm(texture2D(tScene, vUv + vec2(0., uTexel.y)).rgb), f = tm(texture2D(tScene, vUv - vec2(0., uTexel.y)).rgb), m = tm(c);
        vec3 lo = min(m, min(min(a, b), min(e, f))), hi = max(m, max(max(a, b), max(e, f)));
        c = itm(clamp(m + (m - (a + b + e + f) * .25) * uSharpen, lo, hi)); }
      #endif
      vec3 glow = texture2D(tBloom, vUv).rgb;
      c += glow * uBloom;
      if (uView > .5) c = uView < 1.5 ? vec3(texture2D(tAO, vUv).x) * .6 / uExposure : uView < 2.5 ? glow : texture2D(tScene, vUv).rgb;
      c = srgb(aces(c));
      if (uView < .5) {
        float l = luma(c);
        c = c * mix(uShadow, vec3(1.), smoothstep(0., .45, l)) * mix(vec3(1.), uHigh, smoothstep(.45, 1., l)) + uLift * (1. - smoothstep(0., .3, l));
        c = mix(c, c * c * (3. - 2. * c), uContrast);
        c = mix(vec3(luma(c)), c, uSaturation);
        vec2 q = (vUv - .5) * vec2(mix(1., uAspect, .35), 1.); c *= 1. - uVignette * smoothstep(.38, 1.05, length(q) * 1.45);
        c += (hash(gl_FragCoord.xy + fract(uTime) * 311.7) - .5) * uGrain * (1.2 - luma(c));
      }
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
      #ifdef DEPTH
      gl_FragDepth = texture2D(tDepth, vUv).x;
      #endif
    }`;
  const finalU = () => ({ tScene: u(null), tBloom: u(null), tDepth: u(null), tAO: u(null), uReproj: u(new T.Matrix4()), uTexel: proj.uTexel, uShadow: u(new T.Vector3()), uHigh: u(new T.Vector3()), uLift: u(new T.Vector3()),
    uExposure: u(1), uBloom: u(0), uSharpen: u(0), uVignette: u(0), uGrain: u(0), uTime: u(0), uContrast: u(0), uSaturation: u(1), uAspect: u(1), uBlur: u(0), uView: u(0) });
  // One program per combination that can be asked for: sharpen (HIGH), motion blur (the setting), depth out (a visual style).
  const finals = {};
  for (const s of [0, 1]) for (const b of [0, 1]) for (const d of [0, 1]) {
    const defines = {}; if (s) defines.SHARPEN = 1; if (b) defines.BLUR = 1; if (d) defines.DEPTH = 1;
    finals[`${s}${b}${d}`] = mat(FINAL, finalU(), defines, d ? { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth } : {});
  }
  const copy = mat('varying vec2 vUv; uniform sampler2D tSrc; void main() { gl_FragColor = texture2D(tSrc, vUv); }', { tSrc: u(null) });

  // ---------------------------------------------------------------- shaders that write display colours
  // A ShaderMaterial without <colorspace_fragment> writes what the screen should show. Into the linear picture that would
  // come out too bright, so while the chain is on its output is read as display colour (additive and multiply blends both
  // come out as they did). Done once per material, when a map or a match has loaded.
  const LIN = { value: 0 }; let adoptedMap = null;
  function adopt() {
    const seen = new Set();
    const one = m => {
      if (!m?.isShaderMaterial || m.isRawShaderMaterial || seen.has(m)) return; seen.add(m);
      const f = m.fragmentShader; if (!f || m.glslVersion || !m.uniforms || m.uniforms.blLinear || !f.includes('gl_FragColor') || /colorspace_fragment|linearToOutputTexel|blLinear/.test(f) || !/void\s+main\s*\(\s*\)/.test(f)) return;
      m.fragmentShader = f.replace(/void\s+main\s*\(\s*\)/, 'void blMain()') + '\nuniform float blLinear;\nvoid main() { blMain(); if (blLinear > .5) gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.), vec3(2.2)); }';
      m.uniforms.blLinear = LIN; m.needsUpdate = true;
    };
    // toneMapped:false: see patchChunks above.
    const shown = m => { if (m && m.toneMapped === false && !m.defines?.BL_DISPLAY && !all.includes(m)) { m.defines = { ...(m.defines || {}), BL_DISPLAY: 1 }; m.needsUpdate = true; } };
    for (const root of [scene, ctx.viewScene]) root?.traverse(o => { const m = o.material; for (const x of Array.isArray(m) ? m : [m]) { one(x); shown(x); } });
  }

  // ---------------------------------------------------------------- the frame
  const HALTON = Array.from({ length: 8 }, (_, i) => { const h = (n, b) => { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; }; return [h(i + 1, 2) - .5, h(i + 1, 3) - .5]; });
  const vp = new T.Matrix4(), prevVP = new T.Matrix4(), inv = new T.Matrix4(), reproj = new T.Matrix4(), keepProj = new T.Matrix4(), keepView = new T.Matrix4(), lastPos = new T.Vector3(), nowPos = new T.Vector3();
  let mode = '', out = null, P = null, frameN = 0, jx = 0, jy = 0, lastEnd = 0, hadPrev = false;
  const on = () => tier !== 'low' && able && !ctx.lensOpen;
  function begin() {
    out = renderer.getRenderTarget(); passes = 0;
    if (!on()) {
      historyValid = false; LIN.value = 0;
      // The plain frame. The canvas has its own MSAA only when the page began on LOW: otherwise the frame is drawn
      // into a multisampled picture and copied over (a visual style has its own picture, and needs neither).
      // Half floats, as styles.js: an 8-bit sRGB picture would be encoded twice.
      // The thermal lens is one full-screen picture (and the gun is hidden): it needs no MSAA at all.
      if (out || canvasAA || ctx.lensOpen || !able) { mode = ''; return false; }
      renderer.getDrawingBufferSize(size);
      if (!plainRT) { plainRT = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: query.get('aa') === '0' ? 0 : 4 }); plainRT.texture.colorSpace = T.SRGBColorSpace; plainRT.isXRRenderTarget = true; }
      if (plainRT.width !== size.x || plainRT.height !== size.y) plainRT.setSize(size.x, size.y);
      mode = 'plain'; renderer.setRenderTarget(plainRT); return true;
    }
    if (plainRT) { plainRT.dispose(); plainRT = null; }
    if (ctx.L?.id !== adoptedMap) { adoptedMap = ctx.L?.id; adopt(); }
    P = plan(); ensure(P); mode = 'hdr'; LIN.value = 1; frameN++;
    sceneRT.resolveDepthBuffer = P.ao || P.aa === 'taa' || P.blur || !!out?.depthTexture;
    camera.updateMatrixWorld(); inv.copy(camera.matrixWorld).invert(); vp.multiplyMatrices(camera.projectionMatrix, inv);
    reproj.copy(vp).invert().premultiply(prevVP);
    keepProj.copy(camera.projectionMatrix);
    if (P.aa === 'taa') { [jx, jy] = HALTON[frameN % HALTON.length]; camera.projectionMatrix.elements[8] += jx * 2 / W; camera.projectionMatrix.elements[9] += jy * 2 / H; } else jx = jy = 0;
    renderer.setRenderTarget(sceneRT); return true;
  }
  // The gun in hand, over the world: into the front slice of the depth range instead of over a cleared depth.
  function drawView(viewScene, viewCam) {
    if (mode !== 'hdr') { renderer.clearDepth(); renderer.render(viewScene, viewCam); return; }
    const e = viewCam.projectionMatrix.elements; keepView.copy(viewCam.projectionMatrix);
    for (const c of [0, 4, 8, 12]) e[c + 2] = GUN * e[c + 2] - (1 - GUN) * e[c + 3];
    e[8] += jx * 2 / W; e[9] += jy * 2 / H;
    renderer.render(viewScene, viewCam);
    viewCam.projectionMatrix.copy(keepView);
  }
  function end(now = performance.now()) {
    if (mode === 'plain') { copy.uniforms.tSrc.value = plainRT.texture; pass(copy, out); mode = ''; return; }
    if (mode !== 'hdr') return;
    mode = ''; LIN.value = 0;
    timeBegin();
    const taa = P.aa === 'taa', depth = sceneRT.depthTexture;
    proj.uProjInv.value.copy(camera.projectionMatrix).invert(); proj.uTexel.value.set(1 / W, 1 / H);
    camera.projectionMatrix.copy(keepProj);
    // A cut (a respawn, a new round, a long pause) starts the history again.
    nowPos.setFromMatrixPosition(camera.matrixWorld);
    if (!hadPrev || now - lastEnd > 250 || nowPos.distanceToSquared(lastPos) > 9) historyValid = false;
    lastPos.copy(nowPos); lastEnd = now; hadPrev = true;
    let hdr = sceneRT.texture;
    if (P.ao) {
      const a = aoMat.uniforms; a.tDepth.value = depth; a.uRadius.value = K.aoRadius; a.uProjScale.value = camera.projectionMatrix.elements[5] * .5; a.uIntensity.value = K.aoIntensity; a.uFar.value = K.aoFar; a.uAspect.value = W / H;
      a.uTurn.value = taa ? (frameN % 8) * .785 : 0;
      pass(aoMat, aoA);
      aoBlur.uniforms.tAO.value = aoA.texture; aoBlur.uniforms.uDir.value.set(1 / aoA.width, 0); pass(aoBlur, aoB);
      aoBlur.uniforms.tAO.value = aoB.texture; aoBlur.uniforms.uDir.value.set(0, 1 / aoA.height); pass(aoBlur, aoA);
    }
    if (taa || P.ao) {
      const m = taa ? (P.ao ? resolve.taaAO : resolve.taa) : resolve.ao, r = m.uniforms, to = history[hi], from = history[1 - hi];
      r.tScene.value = sceneRT.texture; r.tHistory.value = from.texture; r.tDepth.value = depth; r.tAO.value = aoA?.texture || null; r.uReproj.value.copy(reproj);
      if (aoA) r.uAOTexel.value.set(1 / aoA.width, 1 / aoA.height);
      r.uFeedback.value = K.taaFeedback; r.uAO.value = K.ao; r.uReset.value = historyValid ? 0 : 1;
      pass(m, to); hdr = to.texture; hi = 1 - hi; historyValid = taa;
    }
    // Bloom.
    bright.uniforms.tSrc.value = hdr; bright.uniforms.uTexel.value.set(1 / W, 1 / H); bright.uniforms.uThreshold.value = K.bloomThreshold; bright.uniforms.uKnee.value = K.bloomKnee;
    pass(bright, down[0]);
    for (let i = 1; i < down.length; i++) { downMat.uniforms.tSrc.value = down[i - 1].texture; downMat.uniforms.uTexel.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); pass(downMat, down[i]); }
    upMat.uniforms.uRadius.value = K.bloomRadius;
    for (let i = up.length - 1; i >= 0; i--) { const src = i === up.length - 1 ? down[i + 1] : up[i + 1]; upMat.uniforms.tSrc.value = src.texture; upMat.uniforms.tBase.value = down[i].texture; upMat.uniforms.uTexel.value.set(.5 / src.width, .5 / src.height); pass(upMat, up[i]); }
    // The frame.
    const wantDepth = !!out?.depthTexture, m = finals[`${P.sharpen ? 1 : 0}${P.blur ? 1 : 0}${wantDepth ? 1 : 0}`], f = m.uniforms;
    f.tScene.value = hdr; f.tBloom.value = up[0].texture; f.tDepth.value = depth; f.tAO.value = aoA?.texture || null; f.uReproj.value.copy(reproj);
    f.uShadow.value.fromArray(K.shadowTint); f.uHigh.value.fromArray(K.highTint); f.uLift.value.fromArray(K.lift);
    f.uExposure.value = K.exposure; f.uBloom.value = K.bloom; f.uSharpen.value = K.sharpen; f.uVignette.value = K.vignette; f.uGrain.value = K.grain; f.uTime.value = (now / 1000) % 64;
    f.uContrast.value = K.contrast; f.uSaturation.value = K.saturation; f.uAspect.value = W / H; f.uBlur.value = K.motionBlur; f.uView.value = view;
    pass(m, out);
    prevVP.copy(vp);
    timeEnd();
  }

  // ---------------------------------------------------------------- compile ahead, measure
  // Every program of the chain is linked before a match (the 'prewarm' hook) by drawing it once into a tiny picture.
  let compiled = false;
  function compile() {
    if (!able) return;
    const was = renderer.getRenderTarget();
    if (!compiled) {
      const tiny = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(4, 4) });
      for (const m of all) pass(m, tiny);
      tiny.depthTexture.dispose(); tiny.dispose(); compiled = true;
    }
    adopt();
    if (on()) ensure(plan());
    renderer.setRenderTarget(was);
  }
  hooks.on('prewarm', compile);
  (window.requestIdleCallback || setTimeout)(() => { try { compile(); } catch (e) { console.warn('[breakline] post chain did not compile', e); } });

  // ?gputime: the chain's own GPU time (after the world and the gun are drawn), from timer queries.
  const timer = query.has('gputime') ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null; let tq = null, pending = null; const times = [];
  function timeBegin() {
    if (!timer) return;
    if (pending && gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) { times.push(gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6); if (times.length > 300) times.shift(); } gl.deleteQuery(pending); pending = null; }
    if (!pending) { tq = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, tq); }
  }
  function timeEnd() { if (tq) { gl.endQuery(timer.TIME_ELAPSED_EXT); pending = tq; tq = null; } }

  // ---------------------------------------------------------------- settings
  const VIEWS = { ao: 1, bloom: 2, hdr: 3 };
  function setTier(t, save = false) {
    if (t === 'auto') { delete settings.post; if (save) saveSettings(); t = tierAtLoad(settings); } else if (save) { settings.post = t; saveSettings(); }
    tier = able && TIERS.includes(t) ? (t === 'high' && phone ? 'medium' : t) : 'low'; shed = 0; historyValid = false;
    for (const s of document.querySelectorAll('select[data-post]')) s.value = TIERS.includes(settings.post) ? settings.post : 'auto';
  }
  for (const lab of document.querySelectorAll('[data-style-lab]')) {
    const l = document.createElement('label'); l.title = 'Low: plain. Medium: glow and colour. High: adds soft shadows in corners and a sharper picture. To or from Low takes effect from the menu.';
    l.innerHTML = 'Graphics <select data-post><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>';
    const b = document.createElement('label'); b.className = 'check'; b.innerHTML = '<input type="checkbox" data-post-blur> Motion blur';
    lab.after(l, b);
    const sel = l.querySelector('select'), box = b.querySelector('input');
    if (phone) sel.querySelector('[value=high]').remove();
    // Between LOW and the rest the canvas itself changes (its own MSAA or none) and every shader has another variant:
    // from the menu the page reloads, as LOOK does; in a match the choice is kept and takes effect with the next load.
    sel.onchange = () => { const was = tier, menu = ctx.game?.phase === 'menu'; setTier(sel.value, true); const crossed = (was === 'low') !== (tier === 'low'); if (crossed && !menu) tier = was; if (crossed && menu) { const q = new URLSearchParams(location.search); q.delete('post'); const t = q.toString(); location.replace(location.pathname + (t ? '?' + t : '')); } };
    box.checked = !!settings.motionBlur; box.onchange = () => { settings.motionBlur = box.checked; saveSettings(); for (const o of document.querySelectorAll('[data-post-blur]')) o.checked = box.checked; };
  }
  setTier(tier);

  ctx.post = {
    begin, drawView, end, compile, knobs: K,
    // The picture the world is drawn into while the chain is on (null on LOW): main.js binds it when it compiles shaders ahead.
    target() { if (!able || tier === 'low') return null; adopt(); adoptedMap = ctx.L?.id; ensure(plan()); return sceneRT; },
    set(o = {}) { for (const k of Object.keys(o)) if (k in K) K[k] = Array.isArray(K[k]) ? [...o[k]] : +o[k]; return { ...K }; },
    get: () => ({ ...K }),
    tier: () => tier, setTier,
    aa(v) { aaForce = v === 'taa' || v === 'msaa' ? v : null; historyValid = false; return plan().aa; },
    view(v) { view = VIEWS[v] || 0; return v || null; },
    reset() { historyValid = false; },
    // The adaptive step (main.js adapt): +1 sheds one thing (ambient occlusion first; sharpen and a bloom level only once
    // the resolution is at its floor), -1 gives one back. Returns whether anything changed.
    shed(dir, atFloor = false) { const max = tier === 'low' ? 0 : atFloor ? 2 : tier === 'high' ? 1 : 0, to = dir > 0 ? Math.min(max, shed + 1) : Math.max(0, shed - 1); if (to === shed || (dir > 0 && to < shed)) return false; shed = to; return true; },
    shedLevel: () => shed,
    stats() { const p = on() ? plan() : null, s = [...times].sort((a, b) => a - b); return { tier, on: on(), able, phone, ...(p || {}), shed, size: [W, H], passes, canvasAA, gpuMs: s.length ? { n: s.length, median: +s[s.length >> 1].toFixed(2), p90: +s[Math.floor(s.length * .9)].toFixed(2) } : timer ? 'waiting' : 'add ?gputime' }; },
  };
}
