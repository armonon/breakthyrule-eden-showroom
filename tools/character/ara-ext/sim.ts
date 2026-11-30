/**
 * Cloth settling: a garment's mesh, given slightly more cloth than the body needs, falls under gravity and comes to
 * rest against the body (and anything worn under it). Position-based dynamics over the mesh's own quads: every edge
 * keeps its length, diagonals resist shearing, and points two apart resist bending, which is what gathers the slack
 * into folds of a natural size instead of a crumple. Runs once when a character is built; the result is then skinned
 * like any other garment.
 */
export interface Collider { P: Float32Array; N: Float32Array }
/** Where a build's time went, by step (milliseconds); the worker clears it before each build and reports it. */
export const clock: Record<string, number> = {};
export function timed<T>(step: string, run: () => T): T { const t = performance.now(); try { return run(); } finally { clock[step] = (clock[step] ?? 0) + performance.now() - t; } }
export interface SettleOpts {
  /** 1 where a vertex takes part (turned-in hems follow afterwards instead). */
  sim: Uint8Array;
  /** 1 where the cloth is held (shoulders, neckline, cuffs). */
  pinned: Uint8Array;
  /** Length the cloth wants between two vertices (its cut size, not its starting size). */
  rest: (a: number, b: number) => number;
  collider: Collider;
  /** Distance kept from the surface under the cloth (decimetres). */
  margin: number;
  steps: number;
  iters: number;
  /** How much of its weight each vertex feels (default 1). */
  weight?: Float32Array;
  /** Anything else a point of cloth must stay clear of (moves it in place). */
  keepOut?: (Q: Float32Array, i: number) => void;
  /** Bending resistance, 0..1: higher gives broader, softer folds. */
  bend: number;
  /** Anything else the result depends on that the arrays here do not show (what `keepOut` was built from). */
  key?: string;
}

// While a slider is being dragged the creator asks for a quick build: the cloth gets under a third of its settling
// steps, enough to follow the body, and the full settle runs when the slider is let go.
let quick = false;
export const setDraft = (on: boolean) => { quick = on; };

// Settling is the slowest step of a build and its result depends only on the cloth as cut, the body under it and the
// numbers above. Changing a face, hair or a colour changes none of those, so the last few results are kept and reused.
const settled = new Map<string, Float32Array>(), KEEP = 6;
function digest(parts: (ArrayBufferView | string)[]): string {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  const eat = (b: number) => { h1 = Math.imul(h1 ^ b, 0x01000193); h2 = Math.imul(h2 + b, 0x85ebca6b) ^ (h2 >>> 13); };
  for (const p of parts) {
    if (typeof p === 'string') { for (let i = 0; i < p.length; i++) eat(p.charCodeAt(i)); eat(255); continue; }
    const u = new Uint8Array(p.buffer, p.byteOffset, p.byteLength); for (let i = 0; i < u.length; i++) eat(u[i]); eat(254);
  }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}

export function settle(Q: Float32Array, quads: Uint32Array, o: SettleOpts): void {
  const n = Q.length / 3, { sim, pinned } = o, steps = quick ? Math.ceil(o.steps * 0.3) : o.steps;
  const seen = new Set<number>(), nb: number[][] = Array.from({ length: n }, () => []);
  const ca: number[] = [], cb: number[] = [], cr: number[] = [], ck: number[] = [];
  const graph: [number, number][][] = Array.from({ length: n }, () => []);
  const link = (a: number, b: number, k: number, edge: boolean) => {
    if (!sim[a] || !sim[b] || a === b) return;
    const key = a < b ? a * n + b : b * n + a;
    if (seen.has(key)) return;
    seen.add(key);
    const len = o.rest(a, b);
    if (edge) { nb[a].push(b); nb[b].push(a); }
    if (k >= 0.5) { graph[a].push([b, len]); graph[b].push([a, len]); }
    if (pinned[a] && pinned[b]) return;
    ca.push(a); cb.push(b); cr.push(len); ck.push(k);
  };
  for (let f = 0; f < quads.length; f += 4) for (let k = 0; k < 4; k++) link(quads[f + k], quads[f + ((k + 1) % 4)], 1, true);
  for (let f = 0; f < quads.length; f += 4) { link(quads[f], quads[f + 2], 0.5, false); link(quads[f + 1], quads[f + 3], 0.5, false); }
  // Bending: neighbours on opposite sides of a vertex keep their distance.
  for (let v = 0; v < n; v++) {
    const l = nb[v];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j];
      const ax = Q[a * 3] - Q[v * 3], ay = Q[a * 3 + 1] - Q[v * 3 + 1], az = Q[a * 3 + 2] - Q[v * 3 + 2], bx = Q[b * 3] - Q[v * 3], by = Q[b * 3 + 1] - Q[v * 3 + 1], bz = Q[b * 3 + 2] - Q[v * 3 + 2];
      if ((ax * bx + ay * by + az * bz) / (Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz) || 1) < -0.8) link(a, b, o.bend, false);
    }
  }
  const CA = Int32Array.from(ca), CB = Int32Array.from(cb), CR = Float32Array.from(cr), CK = Float32Array.from(ck), nc = CA.length;

  // Only the body within reach of the cloth matters (a point of cloth looks no further than one grid cell).
  let memo = '';
  { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) if (sim[i]) for (let d = 0; d < 3; d++) { const v = Q[i * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; }
    const P0 = o.collider.P, N0 = o.collider.N, reach: number[] = [], pad = 1.2;
    for (let i = 0; i < P0.length; i += 3) if (P0[i] > lo[0] - pad && P0[i] < hi[0] + pad && P0[i + 1] > lo[1] - pad && P0[i + 1] < hi[1] + pad && P0[i + 2] > lo[2] - pad && P0[i + 2] < hi[2] + pad) reach.push(P0[i], P0[i + 1], P0[i + 2], N0[i], N0[i + 1], N0[i + 2]);
    memo = digest([Q, Float32Array.from(reach), CA, CB, CR, CK, sim, pinned, o.weight ?? '', `${o.margin}|${steps}|${o.iters}|${o.bend}|${o.key ?? ''}`]);
    const hit = settled.get(memo);
    if (hit) { settled.delete(memo); settled.set(memo, hit); Q.set(hit); return; }
  }
  const tSettle = performance.now();

  // The surface under the cloth, as points with normals in a grid.
  const CP = o.collider.P, CN = o.collider.N, cell = 0.3, grid = new Map<number, number[]>();
  // (One number per cell, exact: cells are 3 cm and a body spans well under 512 of them each way.)
  const key = (x: number, y: number, z: number) => (x + 256) + (y + 256) * 512 + (z + 256) * 262144;
  for (let i = 0; i < CP.length / 3; i++) { const k = key(Math.floor(CP[i * 3] / cell), Math.floor(CP[i * 3 + 1] / cell), Math.floor(CP[i * 3 + 2] / cell)); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(i); }
  const near = new Int32Array(n).fill(-1);
  const free: number[] = [];
  for (let i = 0; i < n; i++) if (sim[i] && !pinned[i]) free.push(i);
  const refresh = () => {
    for (const i of free) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], ix = Math.floor(x / cell), iy = Math.floor(y / cell), iz = Math.floor(z / cell);
      let best = -1, bd = cell * cell;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const l = grid.get(key(ix + dx, iy + dy, iz + dz));
        if (l) for (const c of l) { const d = (CP[c * 3] - x) ** 2 + (CP[c * 3 + 1] - y) ** 2 + (CP[c * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = c; } }
      }
      near[i] = best;
    }
  };
  const contact = (friction: number, prev: Float32Array | null) => {
    for (const i of free) {
      o.keepOut?.(Q, i);
      const c = near[i];
      if (c < 0) continue;
      const nx = CN[c * 3], ny = CN[c * 3 + 1], nz = CN[c * 3 + 2];
      const h = (Q[i * 3] - CP[c * 3]) * nx + (Q[i * 3 + 1] - CP[c * 3 + 1]) * ny + (Q[i * 3 + 2] - CP[c * 3 + 2]) * nz;
      if (h >= o.margin) continue;
      const push = o.margin - h;
      Q[i * 3] += nx * push; Q[i * 3 + 1] += ny * push; Q[i * 3 + 2] += nz * push;
      // Cloth resting on a surface grips it: most of its sliding stops.
      if (prev) for (let d = 0; d < 3; d++) prev[i * 3 + d] = Q[i * 3 + d] - (Q[i * 3 + d] - prev[i * 3 + d]) * friction;
    }
  };
  // (Math.sqrt, not Math.hypot, in the loops that run every step: hypot is several times slower and the extra
  // precision it guards against overflow for is never needed at body scale.)
  const solve = () => {
    for (let c = 0; c < nc; c++) {
      const a = CA[c], b = CB[c], wa = pinned[a] ? 0 : 1, wb = pinned[b] ? 0 : 1;
      const dx = Q[b * 3] - Q[a * 3], dy = Q[b * 3 + 1] - Q[a * 3 + 1], dz = Q[b * 3 + 2] - Q[a * 3 + 2], len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      const s = ((len - CR[c]) / len) * CK[c] / (wa + wb);
      if (wa) { Q[a * 3] += dx * s; Q[a * 3 + 1] += dy * s; Q[a * 3 + 2] += dz * s; }
      if (wb) { Q[b * 3] -= dx * s; Q[b * 3 + 1] -= dy * s; Q[b * 3 + 2] -= dz * s; }
    }
  };
  // Cloth does not stretch: no point can be further from where the garment is held than the cloth between them is long.
  const tetherTo = new Int32Array(n).fill(-1), tetherLen = new Float32Array(n).fill(Infinity);
  { const heap: [number, number][] = [];
    const push = (d: number, v: number) => { heap.push([d, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r2 = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r2 < heap.length && heap[r2][0] < heap[m][0]) m = r2; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (let i = 0; i < n; i++) if (sim[i] && pinned[i]) { tetherLen[i] = 0; tetherTo[i] = i; push(0, i); }
    while (heap.length) { const [d, v] = pop(); if (d > tetherLen[v]) continue; for (const [w, len] of graph[v]) if (d + len < tetherLen[w]) { tetherLen[w] = d + len; tetherTo[w] = tetherTo[v]; push(d + len, w); } }
  }
  const tether = () => {
    for (const i of free) {
      const a = tetherTo[i];
      if (a < 0) continue;
      const dx = Q[i * 3] - Q[a * 3], dy = Q[i * 3 + 1] - Q[a * 3 + 1], dz = Q[i * 3 + 2] - Q[a * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), L = tetherLen[i];
      if (d > L) { const k = L / d; Q[i * 3] = Q[a * 3] + dx * k; Q[i * 3 + 1] = Q[a * 3 + 1] + dy * k; Q[i * 3 + 2] = Q[a * 3 + 2] + dz * k; }
    }
  };
  const prev = Q.slice(), g = 98 / 3600 * 0.12, damp = 0.9;
  for (let s = 0; s < steps; s++) {
    for (const i of free) for (let d = 0; d < 3; d++) { const p = Q[i * 3 + d], v = (p - prev[i * 3 + d]) * damp; prev[i * 3 + d] = p; Q[i * 3 + d] = p + v - (d === 1 ? g * (o.weight ? o.weight[i] : 1) : 0); }
    if (s % 4 === 0) refresh();
    for (let it = 0; it < o.iters; it++) { solve(); tether(); contact(0.35, it === o.iters - 1 ? prev : null); }
  }
  // Settle out the last jitter, then make sure nothing is left inside the body.
  for (let pass = 0; pass < 10; pass++) {
    const old = Q.slice();
    for (const i of free) { const l = nb[i]; if (l.length < 3) continue; for (let d = 0; d < 3; d++) { let m = 0; for (const j of l) m += old[j * 3 + d]; Q[i * 3 + d] = old[i * 3 + d] * 0.6 + (m / l.length) * 0.4; } }
  }
  refresh();
  for (let it = 0; it < 4; it++) contact(1, null);
  settled.set(memo, Q.slice());
  clock.settle = (clock.settle ?? 0) + performance.now() - tSettle;
  for (const k of settled.keys()) { if (settled.size <= KEEP) break; settled.delete(k); }
}
