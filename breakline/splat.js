// BREAKLINE part: the Nu Apple map drawn as a Gaussian splat by Spark (breakline/vendor/spark, MIT) — phase 3 of
// docs/breakline/8-realism-plan.md (docs/breakline/10-splat-bake.md says how it is made and what it costs).
// The boxes stay the game: collision, movement, bots and bullets never see the splat.
//
// By default (desktop, the Nu Apple map): assets/breakline/splat/nuapple-lod.rad, the street path-traced in Form Studio
// and trained into a splat, with its level-of-detail tree built offline; Spark draws at most LOD_BUDGET splats a frame.
// Until it has arrived (or if it never does) the Form look (map-nuapple.js) shows as it always did. Once it has, the
// Form meshes stop drawing colour and only write depth, pushed a few centimetres in along their normals, so a fighter
// behind a splat wall is hidden by the mesh under it and nothing of the mesh peeks through the splat's surface. The
// game's own dressing that the Form look does not cover (shop fronts, crates, people, bunting) is drawn as before.
// main.js loads this file only on desktop with the Nu Apple map; phones and ?splat=0 keep the Form look.
//
// The phase-1 test switches still work:
//   ?splat=<url>[,<url>...]   .rad / .spz / .ply / .splat / .sog files to draw instead
//   &splatAt=x,y,z  &splatRot=rx,ry,rz (degrees; default 0,0,0 for the Nu Apple bake, 180,0,0 for other files)
//   &splatScale=s   &splatProxy=1|0   &splatStdDev=<n>
//   &splatOpt=k:v,...         SparkRenderer options by hand (e.g. lodRaycast:0,minSortIntervalMs:100)
//   &splatGain=g              colour gain on the splat (default SPLAT_GAIN)
//   &splatPaged=1             the file is a chunked RAD (build-lod --rad-chunked), paged in by Spark
//   &splatLod=<count>         splats drawn a frame (default LOD_BUDGET; 0 = every splat, no level of detail)
// Debug: breakline.splat() → { loaded, splats (the whole set), drawn (a frame), loadMs, sort50, sort95, shown, proxied, ... }; breaklineSplat.meshes.
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';

export const NUAPPLE_SPLAT = '/assets/breakline/splat/nuapple-lod.rad';
export const LOD_BUDGET = 300000;     // docs/breakline/9-splat-test.md: ~300k drawn a frame holds 60 fps on the target
const INSET = .03;                    // metres the depth proxy sits behind the drawn surface
const SPLAT_GAIN = 1;                 // colour gain on the splat (&splatGain= to try others)
// The Form materials the committed splat was captured with (assets/breakline/form/nuapple.glb's meshes, one a material).
const BAKED = new Set(['cobble', 'dark', 'brass', 'neon', 'stone', 'plaster', 'window', 'glass', 'roof', 'wood', 'iron', 'lamp']);

export function install(ctx) {
  const { THREE, renderer, scene, hooks } = ctx;
  const q = new URLSearchParams(location.search), given = (q.get('splat') || '').split(',').filter(u => u && u !== '1');
  const auto = !given.length, list = auto ? [NUAPPLE_SPLAT] : given;
  const nums = (k, d) => { const v = q.get(k); return v ? v.split(',').map(Number) : d; };
  const paged = q.get('splatPaged') === '1';
  // The splat's colours are the bake's, not tone mapped by the game (the Form look is, ACES at 1.35): a gain matches them.
  const gain = +(q.get('splatGain') || SPLAT_GAIN);   // a chunked RAD (build-lod --rad-chunked): Spark fetches its pages as needed
  const at = nums('splatAt', [0, 0, 0]), rot = nums('splatRot', auto ? [0, 0, 0] : [180, 0, 0]), scale = +(q.get('splatScale') || 1);
  const proxy = q.get('splatProxy') !== '0', lod = q.has('splatLod') ? +q.get('splatLod') : LOD_BUDGET;
  const opts = { renderer };
  if (q.get('splatStdDev')) opts.maxStdDev = +q.get('splatStdDev');
  if (lod) Object.assign(opts, { enableLod: true, lodSplatCount: lod });
  // Tuning by hand: &splatOpt=lodRaycast:0,minSortIntervalMs:100 sets SparkRenderer options (numbers, true, false).
  for (const kv of (q.get('splatOpt') || '').split(',').filter(Boolean)) { const [k, v] = kv.split(':'); opts[k] = v === 'true' ? true : v === 'false' ? false : +v; }
  const spark = new SparkRenderer(opts); spark.name = 'splat-renderer'; scene.add(spark);
  const state = { urls: list, auto, loaded: 0, failed: 0, splats: 0, startedAt: performance.now(), loadMs: null, sorts: 0, sortMs: [], proxy, shown: false };

  const meshes = list.map(url => {
    // A .rad file carries its own level-of-detail tree; anything else builds one in the page when LoD is on.
    const m = new SplatMesh({ url, lod: lod && !/\.rad$/i.test(url) ? true : undefined, paged: paged || undefined });
    m.position.set(at[0], at[1], at[2]); m.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180); m.scale.setScalar(scale);
    m.name = 'splat ' + url.split('/').pop(); m.visible = false;
    if (gain !== 1) m.recolor = new THREE.Color(gain, gain, gain);
    m.initialized.then(() => {
      state.loaded++;
      if (state.loaded + state.failed === list.length) state.loadMs = Math.round(performance.now() - state.startedAt);
      update();
    }).catch(e => { state.failed++; console.warn('[breakline] the splat did not load; the Form look stays', url, e); update(); });
    scene.add(m); return m;
  });

  // Sort cost: a sort round is the GPU depth readback (async) plus the worker's sort; early returns don't count.
  const sortWas = spark.driveSort?.bind(spark);
  if (sortWas) spark.driveSort = async (...a) => { const t = performance.now(), was = spark.lastSortTime; const r = await sortWas(...a);
    if (spark.lastSortTime !== was) { state.sorts++; state.sortMs.push(performance.now() - t); if (state.sortMs.length > 300) state.sortMs.shift(); } return r; };

  // The depth proxy: one material for every proxied mesh, colour off, its surface pushed INSET metres in.
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  depthOnly.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position) - normalize(normal) * ${INSET.toFixed(3)};`); };
  depthOnly.customProgramCacheKey = () => 'breakline-splat-proxy';
  // mesh → its own material, draw order and shadow, so the Form look comes back if the splat goes. The proxy writes no
  // colour, so it has to be drawn before everything else: whatever drew earlier would keep its colour behind a wall.
  const swapped = new Map();
  const proxyOn = o => { if (!o.isMesh || swapped.has(o)) return; swapped.set(o, [o.material, o.renderOrder, o.castShadow]); o.material = depthOnly; o.renderOrder = -1000; o.castShadow = false; };
  // Only the Form surfaces the splat was baked from turn into its proxy; surfaces added to the Form scene since (dressing
  // in their own materials) keep drawing over it. Props merged into a baked material still go: rebake to bring them back.
  const proxyBaked = o => { if (o.isMesh && BAKED.has(o.name.replace(/^nuapple form /, ''))) proxyOn(o); };
  const proxyOff = () => { for (const [o, [m, r, c]] of swapped) { o.material = m; o.renderOrder = r; o.castShadow = c; } swapped.clear(); };

  // Test mode (?splat=<url>): every mesh of the map draws depth only, as in phase 1; transparent dressing goes.
  const hiddenTest = [];
  function proxyWholeMap() {
    const root = ctx.arena?.root; if (!root?.traverse) return;
    root.traverse(o => {
      if (!o.isMesh || swapped.has(o) || !o.visible) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some(m => m.transparent)) { o.visible = false; hiddenTest.push(o); return; }
      proxyOn(o);
    });
  }

  // Shown only on the Nu Apple map, once a splat has loaded, over the Form look (the proxy needs its meshes).
  let group = null;
  function update() {
    const ready = state.loaded > 0, nu = ctx.L?.id === 'nuapple', form = ctx.arena?.formGroup?.() || null;
    const show = ready && (auto ? nu && !!form : true);
    if (form !== group) { proxyOff(); group = form; }
    for (const m of meshes) m.visible = show;
    spark.visible = show;
    if (show && proxy) { if (auto) group.traverse(proxyBaked); else proxyWholeMap(); }
    if (!show && swapped.size) proxyOff();
    state.shown = show;
  }
  // The map can be rebuilt between matches (a new Form group) and the street's dressing arrives after the boxes.
  let tick = 0; hooks.on('prewarm', update); hooks.on('frame', () => { if (++tick % 30 === 0) update(); });
  update();

  const api = window.breaklineSplat = { spark, meshes, state, update, depthOnly,
    stats() {
      const s = [...state.sortMs].sort((a, b) => a - b), p = k => s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2) : null;
      // With level of detail numSplats is what is drawn a frame; the whole set (with its LoD nodes) sits in the context.
      state.splats = meshes.reduce((n, m) => n + ((m.context?.splats || m.packedSplats)?.numSplats || 0), 0);
      const drawn = meshes.reduce((n, m) => n + (m.visible ? m.numSplats || 0 : 0), 0);
      return { urls: state.urls, auto, loaded: state.loaded, failed: state.failed, splats: state.splats, drawn, loadMs: state.loadMs, shown: state.shown, proxied: swapped.size,
        sorts: state.sorts, sort50: p(.5), sort95: p(.95), proxy, lod: lod || null, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
    },
    // Debug: show or hide the splat by hand (the proxy follows).
    show(on) { for (const m of meshes) m.visible = on; spark.visible = on; if (!on) proxyOff(); else if (proxy) (auto && group ? group.traverse(proxyBaked) : proxyWholeMap()); state.shown = on; return on; } };
  if (ctx.game) ctx.game.splat = () => api.stats();
  return api;
}
