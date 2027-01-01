// Cuts and sews a pattern into Form's cloth (buildGarmentClothTopology) off the page's thread, for the Lab's fitting
// room (lab-fitting.mjs): { id, project, fine, three, fabric, onto? } in, { id, topo } out (its arrays transferred) or
// { id, error }. A classic worker, so it can load the page's own three.js build (which sets window.THREE) before
// Form's engine, which reads globalThis.THREE.
self.window = self;
let F = null, L = null;
self.onmessage = async ({ data: { id, project, fine, three, fabric, onto } }) => {
  try {
    if (!F) { if (!self.THREE) importScripts(three); F = await import(fabric); }
    if (!project) return self.postMessage({ id, topo: null });
    // A drafted block is dressed by lab-launch.mjs; anything else by Form's own builder, as before.
    L ||= await import(new URL('./lab-launch.mjs?v=6', self.location.href).href);
    const topo = L.canLaunch(project) ? L.launchGarment(F, project, onto) : F.buildGarmentClothTopology(project, fine, false, true, true), out = {}, moved = new Set();
    for (const [k, v] of Object.entries(topo)) { if (typeof v === 'function') continue; out[k] = v; if (ArrayBuffer.isView(v)) moved.add(v.buffer); }
    self.postMessage({ id, topo: out }, [...moved]);
  } catch (error) { self.postMessage({ id, error: String(error?.stack || error?.message || error) }); }
};
