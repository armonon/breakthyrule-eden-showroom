// BREAKLINE part (test, phase 1 of docs/breakline/8-realism-plan.md): a Gaussian splat drawn over the map by Spark
// (breakline/vendor/spark, MIT). Off unless the page is opened with ?splat=<url>; main.js fetches this file only then.
// The boxes stay the game: collision, movement, bots and bullets never see the splat.
//   ?splat=<url>[,<url>...]   .spz / .ply / .splat / .sog files to draw
//   &splatAt=x,y,z            where (default 0,0,0)       &splatRot=rx,ry,rz  degrees (default 180,0,0: most
//   &splatScale=s             size (default 1)                                trainers are y-down, three is y-up)
//   &splatProxy=1|0           the map's boxes stop drawing colour but keep writing depth (default 1), so fighters
//                             behind a splat wall are hidden by the box under it and splats inside boxes are cut
//   &splatLod=<count>         Spark's level of detail with this many splats drawn (default off: every splat)
//   &splatStdDev=<n>          how far out a splat is drawn, in standard deviations (Spark's default sqrt(8))
// Debug: breakline.splat() → { loaded, splats, loadMs, sortMs, ... }; breaklineSplat.meshes.
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';

export function install(ctx) {
  const { THREE, renderer, scene, hooks } = ctx;
  const q = new URLSearchParams(location.search), list = (q.get('splat') || '').split(',').filter(Boolean);
  const nums = (k, d) => { const v = q.get(k); return v ? v.split(',').map(Number) : d; };
  const at = nums('splatAt', [0, 0, 0]), rot = nums('splatRot', [180, 0, 0]), scale = +(q.get('splatScale') || 1);
  const proxy = q.get('splatProxy') !== '0', lod = +(q.get('splatLod') || 0);
  const opts = { renderer };
  if (q.get('splatStdDev')) opts.maxStdDev = +q.get('splatStdDev');
  if (lod) Object.assign(opts, { enableLod: true, lodSplatCount: lod });
  const spark = new SparkRenderer(opts); spark.name = 'splat-renderer'; scene.add(spark);
  const state = { urls: list, loaded: 0, failed: 0, splats: 0, startedAt: performance.now(), loadMs: null, sorts: 0, sortMs: [], proxy };

  const meshes = list.map(url => {
    const m = new SplatMesh({ url, lod: lod ? true : undefined });
    m.position.set(at[0], at[1], at[2]); m.rotation.set(rot[0] * Math.PI / 180, rot[1] * Math.PI / 180, rot[2] * Math.PI / 180); m.scale.setScalar(scale);
    m.name = 'splat ' + url.split('/').pop();
    m.initialized.then(() => {
      state.loaded++; state.splats += m.packedSplats?.numSplats ?? m.numSplats ?? 0;
      if (state.loaded + state.failed === list.length) state.loadMs = Math.round(performance.now() - state.startedAt);
    }).catch(e => { state.failed++; console.error('[breakline] splat failed', url, e); });
    scene.add(m); return m;
  });

  // Sort cost: Spark sorts in a worker; time each round trip it reports through its own hooks where it has them.
  // (The worker time is not on the main thread; what the frame pays is the upload, seen in breakline.perf().)
  const sortWas = spark.driveSort?.bind(spark);
  // A sort round is the GPU depth readback (async) plus the worker's sort; early returns (nothing to sort) don't count.
  if (sortWas) spark.driveSort = async (...a) => { const t = performance.now(), was = spark.lastSortTime; const r = await sortWas(...a);
    if (spark.lastSortTime !== was) { state.sorts++; state.sortMs.push(performance.now() - t); if (state.sortMs.length > 300) state.sortMs.shift(); } return r; };

  // Depth proxy: the map's own boxes write depth only. Done on every map build (the map can change between matches).
  const proxied = new WeakSet();
  function proxyMap() {
    const root = ctx.arena?.root; if (!proxy || !root?.traverse) return;
    root.traverse(o => {
      if (!o.isMesh || proxied.has(o)) return; proxied.add(o);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      // Transparent dressing (glows, signs) would only darken the splat; it goes. Solids keep writing depth.
      if (mats.some(m => m.transparent)) { o.visible = false; return; }
      const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
      o.material = depthOnly; o.castShadow = false; o.receiveShadow = false;
    });
  }
  // The street's dressing arrives after the boxes (loadNuApple), so it is checked again now and then.
  let tick = 0; proxyMap(); hooks.on('prewarm', proxyMap); hooks.on('frame', () => { if (++tick % 60 === 0) proxyMap(); });

  const api = window.breaklineSplat = { spark, meshes, state, proxyMap,
    stats() {
      const s = [...state.sortMs].sort((a, b) => a - b), p = k => s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(2) : null;
      return { urls: state.urls, loaded: state.loaded, failed: state.failed, splats: state.splats, loadMs: state.loadMs, sorts: state.sorts, sort50: p(.5), sort95: p(.95), proxy, lod: lod || null,
        heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
    } };
  if (ctx.game) ctx.game.splat = () => api.stats();
  return api;
}
