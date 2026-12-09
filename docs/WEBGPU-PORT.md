# WebGPU port (opt-in)

three.js's `WebGPURenderer` (WebGPU, with its own WebGL2 fallback backend) runs the Eden showroom when you opt in.
**WebGL stays the default** and loads exactly as before until this path reaches parity.

## How to try it

| URL | What runs |
|---|---|
| `showroom.html` | WebGL, as always (`assets/three.min.js`, `WebGLRenderer`, the GLSL post chain) |
| `showroom.html?renderer=webgpu` | `assets/three.webgpu.min.js`, `WebGPURenderer` on WebGPU (WebGL2 backend if the browser has no WebGPU) |
| `showroom.html?renderer=webgpu-gl` | the same, forced onto the WebGL2 backend |
| `...&renderer-save=1` | keeps the choice for later visits (`localStorage['eden-renderer']`); `?renderer=webgl` forgets it |

There is no menu control yet, on purpose: players see nothing new. `window.edenWebGPU` says which backend is running,
`window.edenWebGPUSkipped` lists every GLSL material and `onBeforeCompile` patch that did not run (with the file and
line it came from), so this page can be checked against the running game.

## How it is put together

- `tools/pipeline/build-three-webgpu-bundle.mjs` builds `assets/three.webgpu.min.js` from
  `tools/pipeline/three-webgpu/entry.js`: three/webgpu + three/tsl + the same addons and globals as `three.min.js`
  (`THREE`, `ShowroomGLTFLoader` with KTX2/meshopt, `ShowroomBufferGeometryUtils`, `showroomEnableKTX2`), plus
  `THREE_TSL`, `edenTSL` (helpers for ports) and `createEdenPostWebGPU`. `WebGLRenderer`, `ShaderChunk`, `ShaderLib`,
  `UniformsLib` and `UniformsUtils` come along from `three` (same `three.core.js`, so the classes are shared): the spin
  viewer and character creator keep their own WebGL canvases, and code that only builds GLSL strings does not crash.
  It rewrites the bundle's `?v=` hash inside `renderer-select.js`.
- `renderer-select.js` (a small synchronous script before three.js) swaps the three.js `<script>` tag's `src` only when
  opted in; with no flag it returns at once.
- `app.js` creates `WebGPURenderer` and `await renderer.init()` when the WebGPU bundle is loaded, then
  `edenAdaptWebGPURenderer` adds the few `WebGLRenderer` members the game reads (`capabilities`, `properties`, a
  `readRenderTargetPixels` that throws, as callers already catch).
- `tools/pipeline/three-webgpu/compat.js` hooks the node library that turns each material into a node material:
  - `material.edenNodeMaterial = (W, TSL) => NodeMaterial` replaces a `ShaderMaterial` with its TSL port;
  - `material.edenNodePatch = (nodeMaterial, TSL) => {}` is the TSL port of an `onBeforeCompile` patch;
  - a `ShaderMaterial` with no port discards every fragment (no error, no white mesh); an `onBeforeCompile` with no
    port is simply not run, so the plain built-in material shows. Both are listed in `window.edenWebGPUSkipped`.
  - `edenTSL(TSL)`: `u(holder)` (a uniform node that follows a GLSL `{value}` uniform), `tex(holder, uv)`,
    `fromDisplay(c)` (colour the GLSL wrote straight to the screen, turned into linear light for the output pass).
- `eden-post.js` hands over to `tools/pipeline/three-webgpu/eden-post.js` when its renderer is a `WebGPURenderer`
  (same API). That chain is drawn as one full-screen quad through `renderer.render`, so the renderer's own output pass
  does AgX + sRGB and the weapon in hand (drawn on the canvas afterwards with autoClear off) lands on top; three's
  `RenderPipeline` writes straight to the canvas and the next canvas render would overwrite it.
- Code with a WebGPU-only branch (all guarded by `renderer.isEdenWebGPU` or `window.THREE_TSL`): `pocket-worlds.js`
  (linear half-float target, no XR-target trick), `eden-photoreal.js` (no planar pond reflection: a render inside a
  render), `worlds.js` (`finish?.()`).

## Audit of every custom shader

Difficulty: **S** a direct TSL rewrite of a small shader; **M** a longer shader, vertex animation, points or instanced
attributes; **L** edits to three's lighting model or global shader chunks (needs a custom lighting/environment node), or
a multi-pass effect. Status: **ported** (TSL, runs under the flag), **partial**, **degraded** (plain material or
nothing, no error).

### Whole-frame and lighting systems

| File | What it does on screen | Diff. | Status |
|---|---|---|---|
| `eden-post.js` | The post chain: AO, bloom, light shafts, lens flare/glare, eye adaptation, haze, cloud shadows, wet ground, DOF, motion blur, TAA + sharpen, grain, LUT grade, Beyond Eden's body-camera sensor (lens bend, chroma, noise, blocks, flash clip, jolt), weapon overlay merge | L | **partial**: scene pass with 4x MSAA (instead of TAA), bloom, warm grade (warmth, saturation, contrast, vignette in linear light), tone mapping + sRGB. Everything else missing; Beyond Eden reads brighter and flatter without eye adaptation and the night grade |
| `eden-styles.js` | 36 whole-picture visual styles (NOIR, INK, NEON, ... TRAILS) over the finished frame | M each | degraded: the style picker does nothing under the flag |
| `eden-baked-light.js` | Rewrites three's global shader chunks so every standard/physical material reads the baked Eden/Beyond light: probe grids (3D textures), ground lightmap, moon and lamp static shadows, lamp softening | L | degraded: chunk edits have no effect on node materials; only real-time lights + environment. The single biggest gap for Beyond Eden's night look |
| `eden-lighting.js:28` | The environment sky rendered into the PMREM image-based light (day sky, ground bounce, photographed HDR sky, moonlit night) | S | **ported** |
| `garden.js:55` | Eden's sky dome (gradient, sun, photographed sky, night with moon) | S | **ported** (colour mapped through `fromDisplay`, so it differs slightly from WebGL) |
| `eden-skybox.js:60` | The painted sky-box walls: horizon treeline, panel seams up close, hidden door frame, glitch tears, impact flashes | M | **ported** |
| `eden-photoreal.js:6` | Photographed sky panorama used by both skies | S | **ported** |
| `eden-photoreal.js:42` | Photoreal pond: planar reflection water (High/Photoreal) | M | degraded: the plain pond shows; no planar reflection (needs a reflector node) |
| `matrix-world.js:150` | Beyond Eden's surface system on every model: scanned stone/plaster/road layers in world space, street cracks, dirt, wheel tracks, wet ground, glyph "forming" effect, stone grain normals | L | degraded: models show their own textures |
| `matrix-world.js:74` | The Matrix sky (glyph rain, typed program, stars) | M | degraded (hidden) |
| `matrix-world.js:324` | Forming: models crystallise out of glyphs | M | degraded |
| `matrix-world.js:391` | Light falling from the break in the sky onto the cross | S | degraded |

### Eden garden

| File | What it does on screen | Diff. | Status |
|---|---|---|---|
| `garden.js:149` | The pond water (waves, fresnel, sun glint) | S | **ported** |
| `garden.js:24` | Lawn: large soft colour patches, litter/earth wear, baked sun on the terrain | M | degraded (plain tiled lawn) |
| `garden.js:76` | Garden leaf-card wind | S | degraded (still) |
| `garden.js:206` | Near grass cards shrink with distance (court) | S | degraded |
| `eden-flora.js:21` | Flora wind (sway, flutter), outward normals on double-sided leaves, shade curve, backlight through leaves | M | **partial**: wind ported (phase from instance number); normals, shade curve and backlight not |
| `eden-flora.js:230` | Hero tree bark projected triplanar (no seams) | M | degraded (UV-mapped bark) |
| `foliage-push.js:17` | Plants bend away from nearby characters | M | degraded |
| `eden-grass.js:45` | Grass wind | S | degraded (still) |
| `eden-koi.js:20` | Koi swimming in the pond (vertex-animated strips) | M | degraded (no fish) |
| `eden-atmosphere.js:23/71/88` | Air particles (dust, fireflies), birds, butterflies | M (points need `PointsNodeMaterial` sizes) | degraded |
| `eden-atmosphere.js:50` | Light cones under lanterns (Beyond Eden) | S | degraded |
| `pocket-worlds.js:14/23` | The white corridors inside the pocket worlds (fixed shades, fade to white) | S | degraded |
| `pocket-worlds.js:104` | The doorway showing the world beyond (screen-space lookup of a render target) | S | **ported** |
| `broadcast.js:103` | Lining over Hall B's wall (distance fade) | S | degraded |
| `asset-loader.js:9` | Archive prints: crop bounds and fabric key on garment images | S | degraded |
| `eden-extras.js` (via asset-loader) | Archive print materials | S | degraded |
| `museum-exhibition.js:56/59` | Faces that fade in the museum compositions | S | degraded |
| `museum-graffiti.js:145` | Spray-painted graffiti with distance fade | S | degraded |
| `eden-look-pilot.js` (7 sites, `?look=pilot` only) | Cobbles, travertine triplanar, column shafts, window panes, tree wind | M | degraded |

### Characters and weapons

| File | What it does on screen | Diff. | Status |
|---|---|---|---|
| `character-details.js:32` | Shared character material: a self-lit floor so painted colour survives back-light | S | **ported** (emissive) |
| `character-rocketbox.js:105/137` | Per-look cloth recolour and sheen on Rocketbox characters | M | degraded (base colours) |
| `character-rocketbox.js:117` | Night characters: wrapped skin diffuse, cloth dirt and wear noise, skin roughness and sheen | L | degraded |
| `character-look.js:24` | Skin scatter (light wraps past the shadow line) | L | degraded |
| `character-look.js:34` | Hair strand highlights (Kajiya-style, two lobes, root darkening) | L | degraded |
| `character-look.js:66` | Cloth grain (suede, fleece, denim) chained onto looks | M | degraded |
| `fist-viewmodel.js:36` | Warm wrap light on the bare fists | S | degraded |
| `fist-viewmodel.js:81` | Hand-wrap bands pushed out along normals | M | degraded |
| `combat-arms.js:77` | First-person arms sleeve sheen | M | degraded |
| `combat-arms.js:122` | Gun steel: sharp key glint on the slide | M | degraded |
| `battle-arena.js:171` | World copies of guns (blued steel) reuse the patch above | M | degraded |
| `battle-arena.js:202` | Match zone ring/beam | S | degraded |
| `battle-arena.js:1326` | The Refiner's Fire (six crossed noise-shader flame sheets) | M | degraded (no flames) |
| `combat.js:898/900` | Flipbook smoke and muzzle effects (soft ground fade) | M | degraded |
| `combat.js:939` | Heat haze (framebuffer copy + distortion) | M | degraded |
| `combat.js:1979/1983/1996` | Shot bloom and image-based lens flare (own small post chain) | L | degraded |
| `nu-apple-life.js:213` | Nu Apple crowd (vertex-animation texture, instanced) | M | degraded: pedestrians show without animation |
| `nu-apple-life.js:323/332/370/383` | City-life cars and props (paint, glow, lights per instance, taxi sign) | M | degraded |

### Other pages (not on `showroom.html`; untouched)

`expedition-scene.js` (expedition and open-world sky), `fort-render.js` (fort lab highlight points), `garment.js`
(Form Studio cloth). These pages still create `WebGLRenderer` and never load the WebGPU bundle.

### Count

About 75 custom shader sites on the showroom (counting each `onBeforeCompile`/`ShaderMaterial` once, plus the post
chain and the global baked-light patch): **9 ported or partly ported** (environment sky, sky dome, sky box, photo sky,
pond, pocket doorway, flora wind, character self-lit floor, post chain core), **the rest degraded without errors**.

## Measurements (2026-12-08, headless Chrome on Apple Metal, real WebGPU, 1280x720, graphics High)

Same spots, same build. `edenPost.bench(30)`: the scene plus post-processing rendered 30 times and GPU-finished (WebGL
`gl.finish`, WebGPU `queue.onSubmittedWorkDone`; the WebGPU bench steps the node frame each render, or its passes would
render once), median of three. "Bare": the same with post-processing off (`renderer.render(scene, camera)`). rAF:
frame-to-frame time over 300 frames including all game work (headless Chrome caps at 60 fps).

| Spot | WebGL post / bare | WebGPU post / bare | WebGL rAF avg / p95 | WebGPU rAF avg / p95 |
|---|---|---|---|---|
| Eden lawn `place(0,14,0,0)` | 6.0 / 5.2 ms | 9.2 / 5.3 ms | 17.1 / 16.8 ms | 16.7 / 16.8 ms |
| Eden pond `place(5,-12,5.7,3.5)` | 6.3 / 6.5 ms | 7.1 / 5.6 ms | 16.6 / 16.7 ms | 16.6 / 16.8 ms |
| Beyond road `place(11.7,-62,11.7,-75)` | 14.9 / 6.7 ms | 12.0 / 11.8 ms | 24.7 / 33.4 ms | 22.2 / 33.4 ms |
| Beyond plaza `place(-47.5,-27.6,-66,-31)` | 14.6 / 11.4 ms | 9.9 / 9.8 ms | 20.6 / 33.4 ms | 23.7 / 33.4 ms |

Read these honestly: the WebGPU frame is **not the same picture**. It skips the baked light, the matrix surfaces,
the characters' custom lighting, most of the post chain (AO, shafts, TAA, eye adaptation, haze...) and every degraded
effect above, yet its GPU-finished time is about the same as WebGL's (slower in Eden, where its post pass is 4x MSAA on
a half-float target, faster in Beyond Eden, where WebGL's full chain is heavy). Frame pacing with all game work is the
same within noise (the city traffic makes Beyond spots vary run to run). No speed win yet; that has to come from
WebGPU-specific work (bundles, compute culling, fewer passes) once the picture matches.

## What is left before WebGPU could be the default

1. The baked light (`eden-baked-light.js`) as a node: a custom lighting or environment node that reads the probe
   grids, ground lightmap and static shadows for every standard material (or `material.lightsNode`/`aoNode`
   additions). Large, and the key to Beyond Eden looking right.
2. `matrix-world.js` surfaces as a shared TSL function set (world-space scan layers, street detail, forming). Large.
3. The post chain: GTAO (`three/addons/tsl/display/GTAONode.js` + an MRT normal pass), TRAA, eye adaptation
   (a luminance reduction), light shafts, lens flare/glare, haze/clouds/wet ground, DOF/motion blur, the body-camera
   sensor, the weapon overlay merge, and the 36 styles. Large, but three ships nodes for most of it.
4. Character lighting (skin wrap, hair strands, night cloth) as small custom lighting models. Medium.
5. The remaining S/M materials above (koi, fire, smoke, atmosphere particles, crowd and car vertex animation, lawn,
   grass wind, bark triplanar, pocket corridors, museum and archive prints). Medium in total: mostly mechanical.
6. Planar reflection for the photoreal pond (`reflector()` node) and the combat heat haze (`viewportSharedTexture`).
7. Then: phone testing (iOS Safari WebGPU, Android Chrome), shader-compile stalls (WebGPU pipelines compile
   asynchronously; `prewarm.js` and `worlds.js` warm-ups use `compileAsync` already), memory, and a side-by-side visual
   sign-off at every landmark.

A rough estimate: items 1-3 are each several focused days; 4-6 another few days; parity testing on devices a week.
Call it three to five weeks of work before WebGPU could replace WebGL as the default without players losing anything.
