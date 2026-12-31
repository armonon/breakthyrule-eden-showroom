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
  /** Tops: the collar stays held after the settle, moved onto the character's own neck and shoulders (in 3D) through
   *  the morph and rest. Released, a neckline cut for Form's body could slide off a narrower character's shoulder,
   *  pulled by the weight of a hood behind it; a real collar sits there because the opening is smaller than the body. */
  holdCollar?: { neckZ: number | null } | null;
  /** The flat pattern's own length for each constraint (metres; NaN keeps the launch length). Form launches the cloth
   *  in a sewn shape whose triangle edges run 0.4–3.6× their pattern length; over `restRamp` the solver's rest lengths
   *  move to the pattern's, so the cloth settles to the size it was cut, and a pattern cut too small pulls tight. */
  patternRest?: Float32Array; restRamp?: { start: number; length: number };
  /** Most solver steps per frame sent to the page (default 8). */
  batch?: number;
};

let state: ClothSolverState | null = null, init: Init | null = null, config: Partial<ClothSolverConfig> = {};
let fit: MeshSdfCollider | null = null, body: MeshSdfCollider | null = null, fitOnBodyGrid: Float32Array | null = null, blended: MeshSdfCollider | null = null;
let launchRest: Float32Array | null = null;
let pinned: number[] = [], rimExtra: Float32Array | null = null, freeMass = 1, frame = 0, running = false, timer: number | null = null;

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

/** Moves pinned collar particles along the field's full gradient to sit `offset` off the body: onto the neck and the
 *  tops of the shoulders, out if inside, in if loose. */
function snapCollar(field: MeshSdfCollider, offset: number, neckZ: number | null) {
  if (!state) return;
  const p = state.positions, e = .006;
  for (const i of pinned) {
    // Above the base of the neck, where the body's surface stands upright, the collar slides down (2 mm a frame):
    // Form's neck can be longer than the character's, and a collar held there would ride up to the chin.
    if (neckZ != null && p[i * 3 + 2] > neckZ) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      const gz = sampleMeshSdf(field, x, y, z + e) - sampleMeshSdf(field, x, y, z - e), gx = sampleMeshSdf(field, x + e, y, z) - sampleMeshSdf(field, x - e, y, z), gy = sampleMeshSdf(field, x, y + e, z) - sampleMeshSdf(field, x, y - e, z);
      if (Math.abs(gz) < .6 * Math.hypot(gx, gy, gz)) p[i * 3 + 2] -= Math.min(.002, z - neckZ);
    }
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], d = sampleMeshSdf(field, x, y, z);
    if (!Number.isFinite(d)) continue;
    let gx = sampleMeshSdf(field, x + e, y, z) - sampleMeshSdf(field, x - e, y, z), gy = sampleMeshSdf(field, x, y + e, z) - sampleMeshSdf(field, x, y - e, z), gz = sampleMeshSdf(field, x, y, z + e) - sampleMeshSdf(field, x, y, z - e);
    const len = Math.hypot(gx, gy, gz); if (!Number.isFinite(len) || len < 1e-6) continue;
    gx /= len; gy /= len; gz /= len;
    const move = Math.max(-.03, Math.min(.03, offset - d)) * .25;
    p[i * 3] += gx * move; p[i * 3 + 1] += gy * move; p[i * 3 + 2] += gz * move;
    state.previous[i * 3] = p[i * 3]; state.previous[i * 3 + 1] = p[i * 3 + 1]; state.previous[i * 3 + 2] = p[i * 3 + 2];
  }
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

function projectOut(field: MeshSdfCollider, clearance: number) {
  if (!state) return;
  const p = state.positions, e = .004;
  for (let i = 0; i < state.inverseMass.length; i++) {
    if (state.inverseMass[i] <= 0) continue;
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], d = sampleMeshSdf(field, x, y, z);
    const want = clearance + (rimExtra ? rimExtra[i] : 0);
    if (!Number.isFinite(d) || d >= want) continue;
    let gx = sampleMeshSdf(field, x + e, y, z) - sampleMeshSdf(field, x - e, y, z);
    let gy = sampleMeshSdf(field, x, y + e, z) - sampleMeshSdf(field, x, y - e, z);
    let gz = sampleMeshSdf(field, x, y, z + e) - sampleMeshSdf(field, x, y, z - e);
    const len = Math.hypot(gx, gy, gz); if (!Number.isFinite(len) || len < 1e-6) continue;
    const push = want - d; gx /= len; gy /= len; gz /= len;
    p[i * 3] += gx * push; p[i * 3 + 1] += gy * push; p[i * 3 + 2] += gz * push;
    // No bounce: the point arrives at the surface at rest.
    state.previous[i * 3] = p[i * 3]; state.previous[i * 3 + 1] = p[i * 3 + 1]; state.previous[i * 3 + 2] = p[i * 3 + 2];
  }
}

function step(): any {
  if (!state || !init) return null;
  const settle = init.stages?.settle ?? 110, morph = init.stages?.morph ?? 70;
  let collider = fit, capsules = init.colliders, cfg = config;
  if (body && fitOnBodyGrid && blended) {
    if (frame === settle && !init.keepPins && !init.holdCollar) {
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
  if (init.patternRest && launchRest && init.restRamp) {
    const { start, length } = init.restRamp, t = Math.min(1, Math.max(0, (frame - start) / Math.max(1, length))), s = t * t * (3 - 2 * t);
    if (frame >= start && frame <= start + length + 1) { const pr = init.patternRest, cs = state.constraints; for (let i = 0; i < cs.length; i++) { const target = pr[i]; if (target === target) cs[i].rest = launchRest[i] + (target - launchRest[i]) * s; } }
  }
  const stats = stepClothSolver(state, cfg, capsules, collider);
  if (init.keepPins && frame >= settle && blended) snapPinned(blended, (cfg.collisionThickness ?? .008) + .004);
  if (init.holdCollar && frame >= settle && blended) snapCollar(blended, (cfg.collisionThickness ?? .008) + .012, init.holdCollar.neckZ ?? null);
  // Rest stage: a hard guarantee on top of the solver's soft contact. Every cloth point inside the body (or closer than
  // the cloth's own thickness) is projected straight back out along the body's surface normal.
  if (body && frame >= settle + morph) projectOut(body, init.bodyThickness ?? .009);
  frame++;
  return { ...stats, stage: !body ? "form" : frame <= settle ? "settle" : frame <= settle + morph ? "morph" : "rest" };
}
// Steps run back to back for up to ~14 ms, then one frame goes to the page with how many steps it holds: the page
// paints once per batch instead of once per step, and a MessageChannel tick (unlike setTimeout) is never clamped to
// 4 ms. `batch` 1 (the page's frame-exact checks) posts every step.
const tick = new MessageChannel();
tick.port1.onmessage = () => loop();
function loop() {
  if (!running || !state || !init) return;
  const t0 = performance.now(), most = Math.max(1, init.batch ?? 8);
  let steps = 0, stats: any = null;
  do { stats = step(); steps++; } while (running && steps < most && performance.now() - t0 < 14);
  const positions = state.positions.slice();
  self.postMessage({ type: "frame", runId: init.runId, positions, frame, steps, stats }, { transfer: [positions.buffer] });
  if (running) tick.port2.postMessage(0);
}

self.onmessage = (event: MessageEvent<Init | { type: "start" | "pause" }>) => {
  const m = event.data;
  if (m.type === "init") {
    running = false; if (timer != null) self.clearTimeout(timer);
    init = m; config = { ...m.config }; frame = 0;
    state = createClothSolverState(m.positions, m.triangles, m.inverseMass, m.layers, m.constraints);
    launchRest = m.patternRest && m.patternRest.length === state.constraints.length ? Float32Array.from(state.constraints, c => c.rest) : null;
    fit = m.fitCollider; body = m.bodyCollider ?? null;
    pinned = []; let sum = 0, n = 0;
    for (let i = 0; i < m.inverseMass.length; i++) { if (m.inverseMass[i] <= 0) pinned.push(i); else { sum += m.inverseMass[i]; n++; } }
    freeMass = n ? sum / n : 1;
    // Open edges (neckline, cuffs, hems): triangle edges used once that are not sewn to anything. They rest 10 mm
    // further off the body, so a collar lies on the neck instead of tucking under its skin between cloth points.
    const sewn = new Set<number>(); for (const c of m.constraints) if (c.kind === 'seam') { sewn.add(c.a); sewn.add(c.b); }
    const uses = new Map<string, number>(), tri = m.triangles;
    for (let t = 0; t < tri.length; t += 3) for (const [a, b] of [[tri[t], tri[t + 1]], [tri[t + 1], tri[t + 2]], [tri[t + 2], tri[t]]]) { const k = a < b ? a + ':' + b : b + ':' + a; uses.set(k, (uses.get(k) || 0) + 1); }
    rimExtra = new Float32Array(m.inverseMass.length);
    for (const [k, u] of uses) if (u === 1) for (const v of k.split(':').map(Number)) if (!sewn.has(v)) rimExtra[v] = .010;
    if (fit && body) { fitOnBodyGrid = resample(fit, body); blended = { ...body, values: fitOnBodyGrid.slice() }; } else { fitOnBodyGrid = null; blended = null; }
    self.postMessage({ type: "ready", runId: m.runId, particles: state.inverseMass.length, pinned: pinned.length });
    return;
  }
  if (m.type === "start") { if (!state || running) return; running = true; tick.port2.postMessage(0); }
  else if (m.type === "pause") { running = false; }
};

export {};
