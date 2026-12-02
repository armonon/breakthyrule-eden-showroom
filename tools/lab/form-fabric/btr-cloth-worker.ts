/// <reference lib="webworker" />
// Break Thy Rule Garment Lab cloth worker, on Form Studio's cloth solver (app/fabric-solver.ts).
//
// Form dresses a garment on its own fitting body: panels launch around that body, collar and waistband are pinned
// to it ("support bands") and a soft dressing guide holds the cloth near the launch pose while the seams close.
// To fit a real Eden character, the drape runs in three stages:
//   1. settle  — Form's own dressing on its fitting body, built to the character's measurements (pins and guide on);
//   2. morph   — the body turns into the character: the collision field is blended from Form's body to the
//                character's, point by point on one grid, while the pins are released and the guide fades out;
//   3. rest    — the cloth comes to rest on the character alone.
// Without a character field it behaves like Form's own worker.
import { createClothSolverState, stepClothSolver, sampleMeshSdf, type CapsuleCollider, type ClothConstraint, type ClothSolverConfig, type ClothSolverState, type MeshSdfCollider } from "FORM_APP/fabric-solver.ts";

type Init = {
  type: "init"; runId: string; positions: Float32Array; triangles: Uint32Array; inverseMass: Float32Array; layers: Uint16Array; constraints: ClothConstraint[];
  config: Partial<ClothSolverConfig>; colliders: CapsuleCollider[];
  fitCollider: MeshSdfCollider | null; bodyCollider?: MeshSdfCollider | null;
  stages?: { settle: number; morph: number }; bodyThickness?: number;
  /** Legwear: keep the waistband pinned and move it onto the character's waist during the morph (a real waistband
   *  holds by its closure, not by friction). Tops release their collar pins instead. */
  keepPins?: boolean;
};

let state: ClothSolverState | null = null, init: Init | null = null, config: Partial<ClothSolverConfig> = {};
let fit: MeshSdfCollider | null = null, body: MeshSdfCollider | null = null, fitOnBodyGrid: Float32Array | null = null, blended: MeshSdfCollider | null = null;
let pinned: number[] = [], freeMass = 1, frame = 0, running = false, timer: number | null = null;

/** Form's fitting-body field resampled onto the character's grid, so the two can be blended value by value. */
function resample(from: MeshSdfCollider, onto: MeshSdfCollider) {
  const [nx, ny, nz] = onto.dimensions, out = new Float32Array(onto.values.length);
  const sx = (onto.max[0] - onto.min[0]) / Math.max(1, nx - 1), sy = (onto.max[1] - onto.min[1]) / Math.max(1, ny - 1), sz = (onto.max[2] - onto.min[2]) / Math.max(1, nz - 1);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = sampleMeshSdf(from, onto.min[0] + i * sx, onto.min[1] + j * sy, onto.min[2] + k * sz), at = i + nx * (j + ny * k);
    out[at] = Number.isFinite(v) ? v : Math.max(onto.values[at], .25);
  }
  return out;
}

/** Moves pinned waistband particles along the field's gradient to sit `offset` off the body: out if inside, in if loose. */
function snapPinned(field: MeshSdfCollider, offset: number) {
  if (!state) return;
  const p = state.positions, e = .006;
  for (const i of pinned) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], d = sampleMeshSdf(field, x, y, z);
    if (!Number.isFinite(d)) continue;
    let gx = sampleMeshSdf(field, x + e, y, z) - sampleMeshSdf(field, x - e, y, z), gy = sampleMeshSdf(field, x, y + e, z) - sampleMeshSdf(field, x, y - e, z);
    const len = Math.hypot(gx, gy); if (!Number.isFinite(len) || len < 1e-6) continue;
    // Horizontal only: the waistband stays at its height and closes in or opens out around the body.
    gx /= len; gy /= len;
    const move = Math.max(-.03, Math.min(.03, offset - d)) * .25;
    p[i * 3] += gx * move; p[i * 3 + 1] += gy * move;
    state.previous[i * 3] = p[i * 3]; state.previous[i * 3 + 1] = p[i * 3 + 1];
  }
}

function step() {
  if (!state || !init) return;
  const settle = init.stages?.settle ?? 110, morph = init.stages?.morph ?? 70;
  let collider = fit, capsules = init.colliders, cfg = config;
  if (body && fitOnBodyGrid && blended) {
    if (frame === settle && !init.keepPins) {
      // Release the collar: from here the real body carries the top.
      for (const i of pinned) state.inverseMass[i] = freeMass;
    }
    if (frame >= settle) {
      const t = Math.min(1, (frame - settle) / Math.max(1, morph)), s = t * t * (3 - 2 * t);
      if (t < 1 || frame === settle + morph) { const a = fitOnBodyGrid, b = body.values, v = blended.values; for (let i = 0; i < v.length; i++) v[i] = a[i] + (b[i] - a[i]) * s; }
      collider = blended; capsules = [];
      cfg = { ...config, dressingGuide: (config.dressingGuide ?? 0) * (1 - s), collisionThickness: (config.collisionThickness ?? .008) + ((init.bodyThickness ?? config.collisionThickness ?? .008) - (config.collisionThickness ?? .008)) * s };
    }
  }
  const stats = stepClothSolver(state, cfg, capsules, collider);
  if (init.keepPins && frame >= settle && blended) snapPinned(blended, (cfg.collisionThickness ?? .008) + .004);
  frame++;
  const positions = state.positions.slice();
  self.postMessage({ type: "frame", runId: init.runId, positions, stats: { ...stats, stage: !body ? "form" : frame <= settle ? "settle" : frame <= settle + morph ? "morph" : "rest" } }, { transfer: [positions.buffer] });
}
function loop() { if (!running) return; step(); timer = self.setTimeout(loop, 0); }

self.onmessage = (event: MessageEvent<Init | { type: "start" | "pause" }>) => {
  const m = event.data;
  if (m.type === "init") {
    running = false; if (timer != null) self.clearTimeout(timer);
    init = m; config = { ...m.config }; frame = 0;
    state = createClothSolverState(m.positions, m.triangles, m.inverseMass, m.layers, m.constraints);
    fit = m.fitCollider; body = m.bodyCollider ?? null;
    pinned = []; let sum = 0, n = 0;
    for (let i = 0; i < m.inverseMass.length; i++) { if (m.inverseMass[i] <= 0) pinned.push(i); else { sum += m.inverseMass[i]; n++; } }
    freeMass = n ? sum / n : 1;
    if (fit && body) { fitOnBodyGrid = resample(fit, body); blended = { ...body, values: fitOnBodyGrid.slice() }; } else { fitOnBodyGrid = null; blended = null; }
    self.postMessage({ type: "ready", runId: m.runId, particles: state.inverseMass.length, pinned: pinned.length });
    return;
  }
  if (m.type === "start") { if (!state || running) return; running = true; loop(); }
  else if (m.type === "pause") { running = false; if (timer != null) self.clearTimeout(timer); }
};

export {};
