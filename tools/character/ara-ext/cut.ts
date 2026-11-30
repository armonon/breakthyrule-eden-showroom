/**
 * BreakThyRule store garments, cut on the character's own body instead of fitted from a finished model: the raw-hem
 * tee, the crewneck and the pullover hoodie (hood down, kangaroo pouch, rib cuffs and hem), with the store's artwork
 * projected onto the finished cloth. Because the cloth is built from the body it is worn on, it fits every build and
 * moves with the body's own skin weights: no tearing at the sleeves or hems.
 *
 * The body of the garment (fitted shell eased onto a drape envelope, hanging part lofted from the shell's hem) follows
 * the generator's own oversized tee (olatunde85/3d-gen, src/core/garments/street.ts, MIT).
 */
import { subdivide, vertexNormals, type PolyMesh } from '@ara/src/core/geometry';
import type { Vec3 } from '@ara/src/core/math';
import { cm, noise3, REGION, type Body, type VInfo } from '@ara/src/core/garments/body';
import { garmentById, GARMENTS } from '@ara/src/core/garments/catalog';
import { crotchY, dressPts, hideMask, knee, looseSkin, soleY } from '@ara/src/core/garments/drape';
import { clamp, hplane, isTrunk, isUpper, limbBand, mat, points, shell, torsoY, type GarmentDef, type GCtx, type GPart, type Slot } from '@ara/src/core/garments/kit';
import { timed, settle, type Collider } from './sim';
import { cord, ellipsoid, frameOf, hullRing, loftRings, merge, orientOutward, rayRing, solidBand, v3 } from '@ara/src/core/garments/ring';

type Kind = 'tee' | 'crewneck' | 'hoodie' | 'longsleeve';
/** `fit`: how closely the hanging cloth follows the body's own outline (0 hangs straight from the chest, 1 is skin tight). */
interface Cut { long: boolean; ease: number; hem: number; rib: boolean; neckRib: boolean; hood: boolean; pouch: boolean; fit: number; waistCuff: boolean }
/** Height of a rib waist cuff: it grips the waist, and the body of the garment blouses over it. */
const CUFF = cm(5.5);
/** Every top is cropped to the same line: the waist, where the trousers' waistband begins. */
const WAIST = -0.2;
/** A short sleeve ends this far down the upper arm (0 shoulder, 1 elbow): mid upper arm. */
const SLEEVE = 0.5;
const CUTS: Record<Kind, Cut> = {
  tee: { long: false, ease: cm(0.45), hem: WAIST, rib: false, neckRib: true, hood: false, pouch: false, fit: 0.92, waistCuff: false },
  crewneck: { long: true, ease: cm(0.8), hem: WAIST, rib: true, neckRib: true, hood: false, pouch: false, fit: 0.78, waistCuff: false },
  hoodie: { long: true, ease: cm(1.1), hem: WAIST, rib: true, neckRib: false, hood: true, pouch: true, fit: 0.8, waistCuff: true },
  // A close-fitting long-sleeve top in the tee's jersey: rib collar, rib cuffs at the wrists and a rib cuff at the waist.
  longsleeve: { long: true, ease: cm(0.55), hem: WAIST, rib: true, neckRib: true, hood: false, pouch: false, fit: 0.9, waistCuff: true },
};
const legY = (b: Body, f: number) => b.L.hipY - (b.L.hipY - knee(b)) * f;
const smooth = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

/** How much more cloth than the body each garment is cut with, and how stiffly it folds. */
const SLACK: Record<Kind, { round: number; length: number; sleeveRound: number; sleeveLength: number; bend: number; steps: number }> = {
  tee: { round: 0.015, length: 1.01, sleeveRound: 1.04, sleeveLength: 1, bend: 0.2, steps: 140 },
  crewneck: { round: 0.03, length: 1.03, sleeveRound: 1.04, sleeveLength: 1.04, bend: 0.22, steps: 150 },
  hoodie: { round: 0.05, length: 1.04, sleeveRound: 1.06, sleeveLength: 1.05, bend: 0.3, steps: 150 },
  longsleeve: { round: 0.03, length: 1.04, sleeveRound: 1.05, sleeveLength: 1.05, bend: 0.2, steps: 140 },
};
/** The surface cloth rests on: the body's own skin (trunk, neck, arms, thighs). */
function bodyCollider(g: GCtx): Collider {
  const b = g.body, C = b.coords, nv = C.length / 3, Nr = new Float32Array(nv * 3), fv = g.faceVerts;
  for (let f = 0; f < fv.length; f += 4) {
    const [a, c, d, e] = [fv[f], fv[f + 1], fv[f + 2], fv[f + 3]];
    const ux = C[d * 3] - C[a * 3], uy = C[d * 3 + 1] - C[a * 3 + 1], uz = C[d * 3 + 2] - C[a * 3 + 2], wx = C[e * 3] - C[c * 3], wy = C[e * 3 + 1] - C[c * 3 + 1], wz = C[e * 3 + 2] - C[c * 3 + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const v of [a, c, d, e]) { Nr[v * 3] += nx; Nr[v * 3 + 1] += ny; Nr[v * 3 + 2] += nz; }
  }
  // Cloth lies over the chest as one soft shape: small sharp points there (which would hold it up like a tent pole
  // and leave a pinched crease) are evened out of the surface it rests on.
  const S = Float32Array.from(C), chest = (v: number) => { const i = b.info[v]; return !!i && isTrunk(i) && i.tt > 0.45 && i.tt < 0.92 && C[v * 3 + 2] > b.L.torsoZ; };
  { const nbr: number[][] = Array.from({ length: nv }, () => []);
    for (let f = 0; f < fv.length; f += 4) for (let k = 0; k < 4; k++) { const a = fv[f + k], c = fv[f + ((k + 1) % 4)]; if (a < b.info.length && c < b.info.length) { nbr[a].push(c); nbr[c].push(a); } }
    for (let pass = 0; pass < 16; pass++) { const O = S.slice(); for (let v = 0; v < Math.min(nv, b.info.length); v++) { if (!chest(v) || nbr[v].length < 3) continue; for (let d = 0; d < 3; d++) { let m = 0; for (const j of nbr[v]) m += O[j * 3 + d]; S[v * 3 + d] = (O[v * 3 + d] + m / nbr[v].length) / 2; } } } }
  const keep: number[] = [];
  let facing = 0;
  for (let v = 0; v < Math.min(nv, b.info.length); v++) {
    const i = b.info[v];
    if (!i || !(isTrunk(i) || i.region === REGION.neck || i.region === REGION.upperarm || i.region === REGION.lowerarm || i.region === REGION.upperleg)) continue;
    const l = Math.hypot(Nr[v * 3], Nr[v * 3 + 1], Nr[v * 3 + 2]);
    if (!(l > 0)) continue;
    Nr[v * 3] /= l; Nr[v * 3 + 1] /= l; Nr[v * 3 + 2] /= l;
    if (isTrunk(i)) facing += Nr[v * 3] * C[v * 3] + Nr[v * 3 + 2] * (C[v * 3 + 2] - b.L.torsoZ);
    keep.push(v);
  }
  // The body's own points are too far apart to rest cloth on: each face adds its centre and the middles of its edges.
  const sign = facing < 0 ? -1 : 1, kept = new Uint8Array(nv), pp: number[] = [], pn: number[] = [];
  for (const v of keep) { kept[v] = 1; pp.push(S[v * 3], S[v * 3 + 1], S[v * 3 + 2]); pn.push(Nr[v * 3] * sign, Nr[v * 3 + 1] * sign, Nr[v * 3 + 2] * sign); }
  const mix = (vs: number[]) => { const p = [0, 0, 0], q = [0, 0, 0]; for (const v of vs) for (let d = 0; d < 3; d++) { p[d] += S[v * 3 + d] / vs.length; q[d] += Nr[v * 3 + d] * sign; } const l = Math.hypot(q[0], q[1], q[2]) || 1; pp.push(p[0], p[1], p[2]); pn.push(q[0] / l, q[1] / l, q[2] / l); };
  for (let f = 0; f < fv.length; f += 4) {
    const q = [fv[f], fv[f + 1], fv[f + 2], fv[f + 3]];
    if (!q.every((v) => kept[v])) continue;
    mix(q);
    for (let k = 0; k < 4; k++) if (q[k] < q[(k + 1) % 4]) mix([q[k], q[(k + 1) % 4]]);
  }
  return { P: Float32Array.from(pp), N: Float32Array.from(pn) };
}

function drapeEnvelope(b: Body, src: Vec3[], yStart: number, yEnd: number, c: [number, number], fit = 0) {
  const N = 96, step = cm(1), cum = new Float32Array(N), peak = new Float32Array(N).fill(yStart);
  let rows: Float32Array[] = [];
  for (let k = 0, y = yStart; y >= yEnd - step; k++, y = yStart - k * step) {
    const ring = hullRing(src, hplane(b, y), { slab: cm(1.2), samples: 96, offset: 0 });
    const row = cum.slice();
    if (ring) {
      const rs = new Float32Array(N).fill(-1);
      for (let j = 0; j < N; j++) { const a = -Math.PI + (2 * Math.PI * j) / N, r = rayRing(ring, [c[0], y, c[1]], [Math.sin(a), 0, Math.cos(a)]); if (r !== null) { rs[j] = r; if (r >= cum[j]) { cum[j] = r; peak[j] = y; } } }
      for (let j = 0; j < N; j++) {
        if (rs[j] < 0) continue;
        // Cloth leaving the chest hangs free for a hand's width before it settles back towards the body. How far
        // below the chest's fullest point a column is, is read across its neighbours too, and the front blends into
        // the sides: a jump from one column to the next would be cut into the cloth as a crease.
        let pk = 0, wsum = 0; for (let d = -8; d <= 8; d++) { const w = 9 - Math.abs(d); pk += peak[(j + d + N) % N] * w; wsum += w; }
        const a = -Math.PI + (2 * Math.PI * j) / N, front = smooth((1.3 - Math.abs(a)) / 0.5), held = 0.4 + 0.6 * smooth((pk / wsum - y) / cm(8));
        row[j] = rs[j] + (cum[j] - rs[j]) * (1 - fit * (1 + (held - 1) * front));
      }
    }
    // Cloth bridges hollows round the body rather than dipping into each one.
    rows.push(row.map((_, j) => Math.max(row[j], (row[(j + 1) % N] + row[(j + N - 1) % N]) / 2)) as unknown as Float32Array);
  }
  // Cloth spans small points and hollows (chest tips, the dip between them): widen every bump, then even it out.
  const K = rows.length, at2 = (k: number, j: number) => rows[clamp(k, 0, K - 1)][(j + N) % N];
  rows = rows.map((_, k) => Float32Array.from({ length: N }, (_2, j) => { let m = 0; for (let dk = -3; dk <= 3; dk++) for (let dj = -3; dj <= 3; dj++) if ((dk / 3.5) ** 2 + (dj / 3.5) ** 2 <= 1) m = Math.max(m, at2(k + dk, j + dj)); return m; }));
  // Cloth cannot pinch in sharply just above something wider below it (a waistband): it tapers up from it.
  for (let k = K - 2; k >= 0; k--) for (let j = 0; j < N; j++) rows[k][j] = Math.max(rows[k][j], rows[k + 1][j] - 0.3 * step);
  for (let it = 0; it < 5; it++) rows = rows.map((_, k) => Float32Array.from({ length: N }, (_2, j) => (at2(k, j) * 4 + at2(k - 1, j) + at2(k + 1, j) + at2(k, j - 1) + at2(k, j + 1)) / 8));
  return (y: number, a: number) => {
    const fk = clamp((yStart - y) / step, 0, rows.length - 1), k0 = Math.floor(fk), k1 = Math.min(rows.length - 1, k0 + 1);
    const fj = (((a + Math.PI) / (2 * Math.PI)) * N + N) % N, j0 = Math.floor(fj) % N, j1 = (j0 + 1) % N;
    const at = (row: Float32Array) => row[j0] + (row[j1] - row[j0]) * (fj - Math.floor(fj));
    return at(rows[k0]) + (at(rows[k1]) - at(rows[k0])) * (fk - k0);
  };
}
/** Least-squares fit of a smooth closed curve f(angle) with `H` harmonics. */
function fourier(a: number[], f: number[], H: number): (x: number) => number {
  const n = 2 * H + 1, basis = (x: number) => { const o = [1]; for (let k = 1; k <= H; k++) o.push(Math.cos(k * x), Math.sin(k * x)); return o; };
  const M = Array.from({ length: n }, () => new Float64Array(n + 1));
  a.forEach((x, i) => { const bs = basis(x); for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) M[r][c] += bs[r] * bs[c]; M[r][n] += bs[r] * f[i]; } });
  for (let r = 0; r < n; r++) M[r][r] += 1e-9;
  for (let c = 0; c < n; c++) {
    let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r;
    [M[c], M[pv]] = [M[pv], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / d; for (let q = c; q <= n; q++) M[r][q] -= k * M[c][q]; }
  }
  const co = M.map((row, r) => row[n] / (row[r] || 1e-12));
  return (x) => basis(x).reduce((s, v, i) => s + v * co[i], 0);
}
/** Open edges of a mesh, each in the direction its own face runs along it. */
function openEdges(m: { faceSizes: ArrayLike<number>; faceVerts: ArrayLike<number> }): [number, number][] {
  const seen = new Map<string, [number, number, number]>();
  for (let f = 0, c = 0; f < m.faceSizes.length; c += m.faceSizes[f++]) for (let k = 0; k < m.faceSizes[f]; k++) {
    const a = m.faceVerts[c + k], b = m.faceVerts[c + ((k + 1) % m.faceSizes[f])], key = a < b ? `${a},${b}` : `${b},${a}`, e = seen.get(key);
    if (e) e[2]++; else seen.set(key, [a, b, 1]);
  }
  return [...seen.values()].filter((e) => e[2] === 1).map((e) => [e[0], e[1]]);
}
function boundaryLoops(m: PolyMesh): number[][] {
  const count = new Map<string, number>(), key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  for (let f = 0, c = 0; f < m.faceSizes.length; c += m.faceSizes[f++]) for (let k = 0; k < m.faceSizes[f]; k++) { const e = key(m.faceVerts[c + k], m.faceVerts[c + ((k + 1) % m.faceSizes[f])]); count.set(e, (count.get(e) ?? 0) + 1); }
  const nb = new Map<number, number[]>();
  for (const [e, n] of count) { if (n !== 1) continue; const [a, b] = e.split(',').map(Number); nb.set(a, [...(nb.get(a) ?? []), b]); nb.set(b, [...(nb.get(b) ?? []), a]); }
  const seen = new Set<number>(), loops: number[][] = [];
  for (const v0 of nb.keys()) {
    if (seen.has(v0)) continue;
    const loop: number[] = [], stack = [v0];
    while (stack.length) { const v = stack.pop()!; if (seen.has(v)) continue; seen.add(v); loop.push(v); for (const w of nb.get(v) ?? []) if (!seen.has(w)) stack.push(w); }
    loops.push(loop);
  }
  return loops;
}

/** Rays along z onto cloth: the outermost point of `meshes` at (x, y), seen from the front or the back. */
class Surface {
  private tris: { a: Vec3; b: Vec3; c: Vec3; part: number; v: number }[] = [];
  private grid = new Map<string, number[]>();
  private cell = 0.25;
  constructor(readonly parts: GPart[]) {
    parts.forEach((part, pi) => {
      const m = part.mesh, P = m.positions, at = (v: number): Vec3 => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
      for (let f = 0, c = 0; f < m.faceSizes.length; c += m.faceSizes[f++]) for (let k = 1; k + 1 < m.faceSizes[f]; k++) {
        const ia = m.faceVerts[c], t = { a: at(ia), b: at(m.faceVerts[c + k]), c: at(m.faceVerts[c + k + 1]), part: pi, v: ia }, id = this.tris.push(t) - 1;
        const x0 = Math.floor(Math.min(t.a[0], t.b[0], t.c[0]) / this.cell), x1 = Math.floor(Math.max(t.a[0], t.b[0], t.c[0]) / this.cell), y0 = Math.floor(Math.min(t.a[1], t.b[1], t.c[1]) / this.cell), y1 = Math.floor(Math.max(t.a[1], t.b[1], t.c[1]) / this.cell);
        for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k2 = i + ',' + j; let l = this.grid.get(k2); if (!l) this.grid.set(k2, (l = [])); l.push(id); }
      }
    });
  }
  hit(x: number, y: number, front: boolean): { p: Vec3; at: Vec3 } | null {
    let best: { p: Vec3; at: Vec3 } | null = null;
    for (const id of this.grid.get(Math.floor(x / this.cell) + ',' + Math.floor(y / this.cell)) ?? []) {
      const { a, b, c, part, v } = this.tris[id];
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, q = 1 - u - w;
      if (u < -1e-6 || w < -1e-6 || q < -1e-6) continue;
      const z = a[2] * u + b[2] * w + c[2] * q;
      if (best && (front ? z <= best.p[2] : z >= best.p[2])) continue;
      const sk = this.parts[part].skinAt;
      best = { p: [x, y, z], at: sk ? [sk[v * 3], sk[v * 3 + 1], sk[v * 3 + 2]] : a };
    }
    return best;
  }
  /** A patch laid on the cloth over the rectangle, `lift` proud of it; UVs run 0..1 across it as seen by a viewer. */
  patch(x0: number, x1: number, y0: number, y1: number, front: boolean, lift: number, nx = 22, ny = 26, outline?: (u: number, v: number) => boolean): { mesh: PolyMesh; skinAt: Float32Array; edge: Vec3[] } | null {
    const idx = new Int32Array((nx + 1) * (ny + 1)).fill(-1), pos: number[] = [], uv: number[] = [], sk: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny;
      if (outline && !outline(u, v)) continue;
      const h = this.hit(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, front);
      if (!h) continue;
      idx[j * (nx + 1) + i] = pos.length / 3;
      pos.push(h.p[0], h.p[1], h.p[2] + (front ? lift : -lift)); sk.push(...h.at);
      uv.push(front ? u : 1 - u, v);
    }
    const fv: number[] = [], sizes: number[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [idx[j * (nx + 1) + i], idx[j * (nx + 1) + i + 1], idx[(j + 1) * (nx + 1) + i + 1], idx[(j + 1) * (nx + 1) + i]];
      if (q.some((k) => k < 0)) continue;
      // Cloth that folds away under the patch (a sleeve behind the chest) leaves a jump in depth: no face there.
      const zs = q.map((k) => pos[k * 3 + 2]); if (Math.max(...zs) - Math.min(...zs) > cm(4)) continue;
      if (!front) q.reverse();
      sizes.push(4); fv.push(...q);
    }
    if (!sizes.length) return null;
    const edge: Vec3[] = [];
    return { mesh: { positions: Float32Array.from(pos), uvs: Float32Array.from(uv), faceVerts: Uint32Array.from(fv), faceUVs: Uint32Array.from(fv), faceSizes: Uint8Array.from(sizes) }, skinAt: Float32Array.from(sk), edge };
  }
}

function knit(kind: Kind, g: GCtx, mode: 'normal' | 'inner' | 'outer'): GPart[] {
  const b = g.body, cut = CUTS[kind], inner = mode === 'inner';
  let skinSurface: Collider | null = null;
  const surface = () => (skinSurface ??= bodyCollider(g));
  const name = (part: string) => `BTR|${kind}|${part}`;
  const m = mat(name('cloth'), null, { color: '#d8d4ca', roughness: 0.95, doubleSided: true });
  const ribMat = mat(name('rib'), null, { color: '#d8d4ca', roughness: 0.95, doubleSided: true });
  const sx = b.L.shoulderX, ease = inner ? cm(0.55) : cut.ease + (mode === 'outer' ? cm(0.5) : 0);
  const neck = (v: VInfo) => (v.ax / ((cut.hood ? 0.42 : 0.38) * sx)) ** 2 + ((1.02 - v.tt) / (Math.abs(v.tth) > Math.PI / 2 ? 0.035 : cut.hood ? 0.085 : 0.1)) ** 2 < 1;
  const yJoin = torsoY(b, 0.36), hem = legY(b, cut.hem), cuffT = 0.9;
  const top = shell(g, {
    covers: (v, p) => ((isUpper(v) && p[1] > yJoin) || (v.region === REGION.upperarm && (cut.long || v.t < SLEEVE)) || (cut.long && v.region === REGION.lowerarm && v.t < cuffT)) && !neck(v),
    offset: (v) => {
      if (inner) return ease;
      if (v.region === REGION.upperarm) return cut.long ? ease + cm(0.3) : ease + cm(0.4) + cm(0.6) * clamp(v.t / SLEEVE, 0, 1);
      // A long sleeve stays full to the wrist, then gathers into the cuff.
      if (v.region === REGION.lowerarm) return ease + cm(0.4) + cm(0.5) * Math.sin(Math.PI * clamp(v.t / cuffT, 0, 1)) - (ease - cm(0.2)) * smooth((v.t - cuffT * 0.72) / (cuffT * 0.28));
      return ease;
    },
    tile: 0.3, relax: 6, noRim: true,
  });
  if (!top?.mesh.ref) return [];
  // Worn over trousers, the cloth is measured over them (their waistband included), so it lies on them, not through them.
  let under: Vec3[] | null = null;
  if (g.layered.bottom && g.layered.bottomId) try {
    const def = garmentById.get(g.layered.bottomId), yMin = hem - cm(3);
    under = [];
    for (const part of def ? def.build(g, { pattern: def.patterns[0], color: def.color, color2: def.color2 } as never) : []) { if (/cord$/.test(part.material.name)) continue; const Q = part.mesh.positions; for (let i = 0; i < Q.length; i += 3) if (Q[i + 1] > yMin) under.push([Q[i], Q[i + 1], Q[i + 2]]); }
  } catch { under = null; }
  const drop = ease + cm(0.2) + (g.layered.bottom ? (under?.length ? cm(0.5) : cm(1.7)) : 0);
  const axis: [number, number] = [0, b.L.torsoZ];
  const env = drapeEnvelope(b, under?.length ? [...dressPts(b), ...under] : dressPts(b), torsoY(b, 0.78), hem, [0, b.L.torsoZ], inner ? 0 : cut.fit);
  // A waist cuff hugs whatever it goes round (the body, or the trousers worn under it).
  const cuffed = cut.waistCuff && !inner, envFit = cuffed ? drapeEnvelope(b, under?.length ? [...dressPts(b), ...under] : dressPts(b), torsoY(b, 0.78), hem, [0, b.L.torsoZ], 1) : env;
  const cuffR = (y: number, a: number) => envFit(y, a) + cm(0.4);
  const yFrom = torsoY(b, 0.86), yEase = torsoY(b, 0.7);
  const P = top.mesh.positions;
  for (let i = 0; i < P.length / 3; i++) {
    const r = top.mesh.ref[i];
    if (r < 0 || !isTrunk(b.info[r])) continue;
    const y = P[i * 3 + 1];
    if (y >= yFrom) continue;
    const w = smooth((yFrom - y) / (yFrom - yEase));
    const dx = P[i * 3] - axis[0], dz = P[i * 3 + 2] - axis[1], rc = Math.hypot(dx, dz) || 1, target = env(y, Math.atan2(dx, dz)) + drop;
    if (rc >= target) continue;
    const k = (rc + (target - rc) * w) / rc;
    P[i * 3] = axis[0] + dx * k; P[i * 3 + 2] = axis[1] + dz * k;
  }
  // A short sleeve is a tube of cloth hanging from the shoulder: it follows the arm's own outline closely, rounded a
  // little towards a tube and widening slightly to an open end.
  if (!cut.long && !inner) for (const side of [1, -1]) {
    const [A, B] = b.axis(REGION.upperarm, side), ax = v3.sub(B, A), len2 = v3.dot(ax, ax);
    const radial = (q: Vec3) => { const t = v3.dot(v3.sub(q, A), ax) / len2, c = v3.add(A, v3.scale(ax, t)); return { c, d: v3.sub(q, c) }; };
    const radii = b.verts(REGION.upperarm, side).filter((v) => b.info[v].t > 0.15 && b.info[v].t < SLEEVE).map((v) => v3.len(radial(b.p(v)).d)).sort((x, y) => x - y);
    const Rb = radii[Math.floor(radii.length * 0.8)] ?? cm(5);
    for (let i = 0; i < P.length / 3; i++) {
      const r = top.mesh.ref[i], v = r >= 0 ? b.info[r] : null;
      if (!v || v.region !== REGION.upperarm || v.side !== side) continue;
      const q: Vec3 = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], { c, d } = radial(q), cur = v3.len(d) || 1, k = clamp(v.t / SLEEVE, 0, 1), w = smooth((v.t - 0.04) / 0.22);
      const R = cur + Math.max(0, Rb + cm(0.45) + cm(0.25) * k - cur) * w * 0.7;
      // The tube hangs off the shoulder point: its open end sits a little away from the body.
      P[i * 3] = c[0] + (d[0] / cur) * R + side * cm(0.12) * k * w; P[i * 3 + 1] = c[1] + (d[1] / cur) * R; P[i * 3 + 2] = c[2] + (d[2] / cur) * R;
    }
  }
  const loops = boundaryLoops(top.mesh), avgY = (l: number[]) => l.reduce((s2, v) => s2 + P[v * 3 + 1], 0) / l.length;
  // The neck and waist edges are the two that are not sleeve ends (on some builds the neck edge runs along neck skin).
  const onTrunk = (l: number[]) => l.filter((v) => { const q = top.mesh.ref![v]; return q >= 0 && (b.info[q].region === REGION.upperarm || b.info[q].region === REGION.lowerarm); }).length < l.length / 2;
  const angle = (v: number) => Math.atan2(P[v * 3] - axis[0], P[v * 3 + 2] - axis[1]);
  // The neckline is cut as one clean curve (the body's own faces leave it stepped).
  const neckLoop = loops.filter(onTrunk).reduce((a, l) => (avgY(l) > avgY(a) ? l : a)).sort((a, c) => angle(a) - angle(c));
  const nc: [number, number] = [neckLoop.reduce((s2, v) => s2 + P[v * 3], 0) / neckLoop.length, neckLoop.reduce((s2, v) => s2 + P[v * 3 + 2], 0) / neckLoop.length];
  const neckA = neckLoop.map((v) => Math.atan2(P[v * 3] - nc[0], P[v * 3 + 2] - nc[1]));
  const neckR = fourier(neckA, neckLoop.map((v) => Math.hypot(P[v * 3] - nc[0], P[v * 3 + 2] - nc[1])), 4), neckH = fourier(neckA, neckLoop.map((v) => P[v * 3 + 1]), 4);
  neckLoop.forEach((v, i) => { const a = neckA[i], r = neckR(a); P[v * 3] = nc[0] + Math.sin(a) * r; P[v * 3 + 1] = neckH(a); P[v * 3 + 2] = nc[1] + Math.cos(a) * r; });
  // The lowest open edge is the waist: the cloth carries on straight down from it to the hem.
  const waist = loops.filter(onTrunk).reduce((a, l) => (avgY(l) < avgY(a) ? l : a));
  waist.sort((a, c) => angle(a) - angle(c));
  // The edge itself sits exactly where the hanging cloth starts, or a crease shows round the waist.
  for (const v of waist) { const dx = P[v * 3] - axis[0], dz = P[v * 3 + 2] - axis[1], rc = Math.hypot(dx, dz) || 1, k = Math.max(rc, env(P[v * 3 + 1], Math.atan2(dx, dz)) + drop) / rc; P[v * 3] = axis[0] + dx * k; P[v * 3 + 2] = axis[1] + dz * k; }
  const n0 = P.length / 3, Wn = waist.length, R = Math.max(6, Math.ceil((avgY(waist) - hem) / cm(0.9))), rowH = (avgY(waist) - hem) / R, RT = inner || cuffed ? R : R + 3;
  const pos = Array.from(P), uvs = Array.from(top.mesh.uvs), fv = Array.from(top.mesh.faceVerts), fu = Array.from(top.mesh.faceUVs), sizes = Array.from(top.mesh.faceSizes), refs = Array.from(top.mesh.ref), uvBase = uvs.length / 2;
  // Notes kept per vertex and carried onto the finer mesh: height above the bottom edge, whether it is hem turned to
  // the inside, and which arm vertex a sleeve's cloth belongs to.
  const hemAbove: number[] = new Array(n0).fill(9), turned: number[] = new Array(n0).fill(0), armRef: number[] = Array.from(top.mesh.ref);
  const hemRing: Vec3[] = [];
  for (let i = 1; i <= R; i++) {
    const t = i / R;
    for (const v of waist) {
      const a = angle(v), y0 = P[v * 3 + 1], y = y0 + (hem + (inner || cuffed ? 0 : cm(0.3) * Math.sin(a * 3 + 1.1) + cm(0.2) * Math.sin(a * 8 + 0.3)) - y0) * t;
      // Light cloth swings out a little from the body and falls into soft flutes that deepen towards the hem.
      const flow = inner || cuffed ? 0 : cm(0.25) * t + cm(0.6) * t * (Math.sin(a * 5 + 0.4) + 0.55 * Math.sin(a * 9 + 1.9) + 0.3 * Math.sin(a * 14 + 0.2));
      const free = Math.max(env(y, a) + (inner ? ease : cm(0.9)), env(y, a) + drop + flow + (g.layered.bottom && !inner ? cm(0.2) * t : 0)), above = (R - i) * rowH;
      // Inside a waist cuff the cloth is gathered to the cuff; just above it, it opens out again.
      const r = cuffed ? cuffR(y, a) + (Math.max(free, cuffR(y, a)) - cuffR(y, a)) * smooth((above - CUFF) / cm(6)) : free;
      const q: Vec3 = [axis[0] + Math.sin(a) * r, y, axis[1] + Math.cos(a) * r];
      pos.push(...q); refs.push(-1); hemAbove.push((R - i) * rowH); turned.push(0); armRef.push(-1);
      if (i === R) hemRing.push(q);
    }
  }
  // A real hem: the bottom edge is turned to the inside and stitched, so the edge has the thickness of folded cloth.
  const TURN_IN = [cm(0.1), cm(0.26), cm(0.28)], TURN_UP = [-cm(0.07), cm(0.2), cm(1.9)];
  if (!inner && !cuffed) for (let k = 0; k < 3; k++) hemRing.forEach((q, j) => {
    const a = angle(waist[j]), r = Math.hypot(q[0] - axis[0], q[2] - axis[1]) - TURN_IN[k];
    pos.push(axis[0] + Math.sin(a) * r, q[1] + TURN_UP[k], axis[1] + Math.cos(a) * r); refs.push(-1); hemAbove.push(0); turned.push(1); armRef.push(-1);
  });
  const hemUV = new Map<number, number>();
  for (let k = 0; k < top.mesh.faceVerts.length; k++) if (!hemUV.has(top.mesh.faceVerts[k])) hemUV.set(top.mesh.faceVerts[k], top.mesh.faceUVs[k]);
  for (let i = 1; i <= RT; i++) for (const v of waist) { const t0 = hemUV.get(v)!; uvs.push(top.mesh.uvs[t0 * 2], top.mesh.uvs[t0 * 2 + 1] - (i * rowH * 0.1) / 0.3); }
  const vid = (i: number, j: number) => (i === 0 ? waist[j % Wn] : n0 + (i - 1) * Wn + (j % Wn));
  const uid = (i: number, j: number) => (i === 0 ? hemUV.get(waist[j % Wn])! : uvBase + (i - 1) * Wn + (j % Wn));
  const outward = (() => {
    const a = vid(1, 0), c = vid(1, 1), d = vid(2, 0), p0 = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], e1 = [0, 1, 2].map((k) => pos[c * 3 + k] - p0[k]), e2 = [0, 1, 2].map((k) => pos[d * 3 + k] - p0[k]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    return n[0] * (p0[0] - axis[0]) + n[2] * (p0[2] - axis[1]) > 0;
  })();
  for (let i = 0; i < RT; i++) for (let j = 0; j < Wn; j++) {
    const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
    if (!outward) q.reverse();
    sizes.push(4); fv.push(...q.map(([r, c]) => vid(r, c))); fu.push(...q.map(([r, c]) => uid(r, c)));
  }
  // The same turned hem at the open end of each short sleeve.
  if (!cut.long && !inner) {
    const edges = openEdges(top.mesh);
    for (const loop of loops.filter((l) => !onTrunk(l))) {
      const inLoop = new Set(loop), first = loop.find((v) => top.mesh.ref![v] >= 0);
      if (first === undefined) continue;
      const side = b.info[top.mesh.ref[first]].side, [A, B] = b.axis(REGION.upperarm, side), ax = v3.sub(B, A), len2 = v3.dot(ax, ax), axn = v3.norm(ax);
      const made = new Map<number, [number, number][]>();
      for (const v of loop) {
        const q: Vec3 = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], t = v3.dot(v3.sub(q, A), ax) / len2, d = v3.norm(v3.sub(q, v3.add(A, v3.scale(ax, t)))), t0 = hemUV.get(v)!, ids: [number, number][] = [];
        for (let k = 0; k < 3; k++) {
          const nq = v3.add(q, v3.add(v3.scale(d, -TURN_IN[k]), v3.scale(axn, -TURN_UP[k] * 0.85)));
          ids.push([pos.length / 3, uvs.length / 2]);
          pos.push(...nq); refs.push(-1); hemAbove.push(9); turned.push(1); armRef.push(top.mesh.ref[v]);
          uvs.push(top.mesh.uvs[t0 * 2], top.mesh.uvs[t0 * 2 + 1] - 0.02 * (k + 1));
        }
        made.set(v, ids);
      }
      for (const [a, c] of edges) if (inLoop.has(a) && inLoop.has(c)) {
        let pa: [number, number] = [a, hemUV.get(a)!], pc: [number, number] = [c, hemUV.get(c)!];
        for (let k = 0; k < 3; k++) { const na = made.get(a)![k], nx = made.get(c)![k]; sizes.push(4); fv.push(pc[0], pa[0], na[0], nx[0]); fu.push(pc[1], pa[1], na[1], nx[1]); pa = na; pc = nx; }
      }
    }
  }
  const yLoose = torsoY(b, 0.6);
  for (let i = 0; i < n0; i++) if (refs[i] >= 0 && isTrunk(b.info[refs[i]]) && pos[i * 3 + 1] < yLoose) refs[i] = -1;
  const body: PolyMesh = { positions: Float32Array.from(pos), uvs: Float32Array.from(uvs), faceVerts: Uint32Array.from(fv), faceUVs: Uint32Array.from(fu), faceSizes: Uint8Array.from(sizes), ref: Int32Array.from(refs) };
  // Where each point of cloth takes its movement from: fitted cloth from the skin it lies on, hanging cloth from the torso.
  const nB = pos.length / 3, skin0 = looseSkin(b, body), A1 = new Float32Array(nB * 3), A2 = new Float32Array(nB * 3);
  const isArm = (i: number) => { const r = armRef[i]; return r >= 0 && (b.info[r].region === REGION.upperarm || b.info[r].region === REGION.lowerarm); };
  for (let i = 0; i < nB; i++) {
    const r = refs[i] >= 0 ? refs[i] : turned[i] && armRef[i] >= 0 ? armRef[i] : -1;
    if (r >= 0) skin0.set(b.p(r), i * 3);
    if (isArm(i)) { const v = b.info[armRef[i]]; A1[i * 3] = 1; A1[i * 3 + 1] = v.region === REGION.upperarm ? v.t : 1 + v.t; }
    A2[i * 3] = turned[i]; A2[i * 3 + 1] = hemAbove[i];
  }
  // The armhole seam: where sleeve meets body the cloth is stitched down, a fine line round the shoulder.
  { const trunk = (i: number) => i < n0 && top.mesh.ref![i] >= 0 && isTrunk(b.info[top.mesh.ref![i]]);
    for (let f = 0, c = 0; f < body.faceSizes.length; c += body.faceSizes[f++]) { const vs = Array.from(body.faceVerts.subarray(c, c + body.faceSizes[f])); if (vs.some(isArm) && vs.some(trunk)) for (const v of vs) if (isArm(v)) A1[v * 3 + 2] = 1; } }
  let mesh: PolyMesh = body, skinAt = skin0;
  // Folds: cloth is never smooth. They are worked into a mesh four times finer than the cut, so they hold their shape:
  // creases fanning from the underarm, compression wrinkles at the sides of the waist, soft sag in the hanging cloth,
  // rings at the elbow of a long sleeve. The chest (where artwork sits) stays calmer.
  if (!inner) {
    const sub = subdivide({ ...body, ref: undefined, morphs: [skin0, A1, A2] }), [S0, B1, B2] = sub.morphs!;
    mesh = { positions: sub.positions, uvs: sub.uvs, faceVerts: sub.faceVerts, faceUVs: sub.faceUVs, faceSizes: sub.faceSizes }; skinAt = S0;
    const Q = mesh.positions, nQ = Q.length / 3, slack = SLACK[kind], yPin = torsoY(b, 0.86);
    const armOf = (i: number) => B1[i * 3] > 0.5, alongOf = (i: number) => B1[i * 3 + 1] / (B1[i * 3] || 1);
    // Held: the yoke on the shoulders and the neckline, the head of each sleeve, and a long sleeve's end inside its cuff.
    const sim = new Uint8Array(nQ), pinned = new Uint8Array(nQ);
    for (let i = 0; i < nQ; i++) { sim[i] = B2[i * 3] > 0.5 ? 0 : 1; pinned[i] = armOf(i) ? (alongOf(i) < 0.1 || (cut.long && alongOf(i) > 1 + cuffT - 0.07) ? 1 : 0) : Q[i * 3 + 1] > yPin || (cuffed && B2[i * 3 + 1] < CUFF) ? 1 : 0; }
    // Turned-in hems do not take part: each of their points rides on the nearest point of the outer cloth.
    let N = vertexNormals(mesh);
    const frame = (i: number, n: Float32Array): [Vec3, Vec3, Vec3] => { const nn: Vec3 = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]], up: Vec3 = Math.abs(nn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], e1 = v3.norm(v3.sub(up, v3.scale(nn, v3.dot(up, nn)))); return [nn, e1, [nn[1] * e1[2] - nn[2] * e1[1], nn[2] * e1[0] - nn[0] * e1[2], nn[0] * e1[1] - nn[1] * e1[0]]]; };
    const riders: { i: number; a: number; c: Vec3 }[] = [];
    for (let i = 0; i < nQ; i++) if (!sim[i]) {
      let a = -1, bd = 1e9;
      for (let j = 0; j < nQ; j++) if (sim[j]) { const d = (Q[j * 3] - Q[i * 3]) ** 2 + (Q[j * 3 + 1] - Q[i * 3 + 1]) ** 2 + (Q[j * 3 + 2] - Q[i * 3 + 2]) ** 2; if (d < bd) { bd = d; a = j; } }
      const off: Vec3 = [Q[i * 3] - Q[a * 3], Q[i * 3 + 1] - Q[a * 3 + 1], Q[i * 3 + 2] - Q[a * 3 + 2]], f = frame(a, N);
      riders.push({ i, a, c: [v3.dot(off, f[0]), v3.dot(off, f[1]), v3.dot(off, f[2])] });
    }
    // The cloth is cut with slack: more round the body below the yoke, a little more length, and fuller, longer sleeves.
    const ySlack = torsoY(b, 0.64);
    const armAxis = [1, -1].map((s) => [REGION.upperarm, REGION.lowerarm].map((r) => { const [A, B] = b.axis(r, s); return v3.norm(v3.sub(B, A)); }));
    const rest = (a: number, c: number) => {
      const dx = Q[c * 3] - Q[a * 3], dy = Q[c * 3 + 1] - Q[a * 3 + 1], dz = Q[c * 3 + 2] - Q[a * 3 + 2];
      if (armOf(a) && armOf(c)) {
        const ax = armAxis[Q[a * 3] >= 0 ? 0 : 1][alongOf(a) > 1 ? 1 : 0], da = dx * ax[0] + dy * ax[1] + dz * ax[2], dr = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - da * da));
        return Math.hypot(dr * slack.sleeveRound, da * slack.sleeveLength);
      }
      // (No slack across the chest itself: spare cloth there has nowhere to go and gathers into a tuck at each point.)
      const low = smooth((ySlack - (Q[a * 3 + 1] + Q[c * 3 + 1]) / 2) / cm(9));
      return Math.hypot(Math.hypot(dx, dz) * (1 + slack.round * low), dy * (1 + (slack.length - 1) * low));
    };
    // A breath of unevenness, so slack has somewhere to start folding.
    for (let i = 0; i < nQ; i++) if (sim[i] && !pinned[i]) { const k = cm(0.08) * (noise3(Q[i * 3] * 2.3, Q[i * 3 + 1] * 2.3, Q[i * 3 + 2] * 2.3) - 0.5); for (let d = 0; d < 3; d++) Q[i * 3 + d] += N[i * 3 + d] * k; }
    // Trousers under the top: cloth coming down onto them is led outside their widest line, so it hangs over the
    // waistband instead of catching on top of it.
    let keepOut: ((P: Float32Array, i: number) => void) | undefined;
    if (under?.length) {
      const yU = under.reduce((m2, q) => Math.max(m2, q[1]), -Infinity), envU = drapeEnvelope(b, under, yU, hem - cm(3), axis, 0);
      keepOut = (P2, i) => {
        const y = P2[i * 3 + 1];
        if (y > yU + cm(3)) return;
        const dx = P2[i * 3] - axis[0], dz = P2[i * 3 + 2] - axis[1], r = Math.sqrt(dx * dx + dz * dz) || 1, need = envU(Math.min(y, yU), Math.atan2(dx, dz)) + cm(0.45);
        if (r >= need) return;
        const k = (r + (need - r) * smooth((yU + cm(3) - y) / cm(3))) / r;
        P2[i * 3] = axis[0] + dx * k; P2[i * 3 + 2] = axis[1] + dz * k;
      };
    }
    // Sleeves are cut for an arm at the side: settling them on the raised arm of the rest pose would leave a sag
    // that turns into a bulge once the arm comes down, so they feel only a little of their weight here.
    const weight = Float32Array.from({ length: nQ }, (_, i) => (armOf(i) ? 0.3 : 1));
    settle(Q, mesh.faceVerts, { sim, pinned, rest, keepOut, weight, collider: surface(), margin: cm(0.6), steps: slack.steps, iters: 8, bend: slack.bend,
      key: under?.length ? under.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(';') + '|' + axis.join(',') + '|' + hem.toFixed(3) : '' });
    // Across the chest the cloth is one calm surface. Where the mesh's lines converge on a point (as they do at each
    // chest point) plain smoothing leaves a nub, so each vertex there is set onto the curved surface that best fits
    // the cloth a little further out round it.
    { const F = mesh.faceVerts, nbr = new Map<number, Set<number>>(), yA = torsoY(b, 0.5), yB = torsoY(b, 0.9), add = (a: number, c: number) => (nbr.get(a) ?? nbr.set(a, new Set()).get(a)!).add(c);
      const inChest = (i: number) => sim[i] && !pinned[i] && !armOf(i) && Q[i * 3 + 2] > b.L.torsoZ && Q[i * 3 + 1] > yA && Q[i * 3 + 1] < yB && Math.abs(Q[i * 3]) < b.L.shoulderX * 1.15;
      for (let f = 0; f < F.length; f += 4) for (let k = 0; k < 4; k++) { const a = F[f + k], c = F[f + ((k + 1) % 4)]; if (sim[a] && sim[c]) { add(a, c); add(c, a); } }
      const chest = [...nbr.keys()].filter(inChest);
      for (let pass = 0; pass < 4; pass++) { const Nn = vertexNormals(mesh), O = Q.slice();
        for (const i of chest) {
          const r1 = nbr.get(i)!, far = new Set<number>(); for (const j of r1) for (const k of nbr.get(j) ?? []) { if (k !== i && !r1.has(k)) far.add(k); for (const k2 of nbr.get(k) ?? []) if (k2 !== i && !r1.has(k2)) far.add(k2); }
          if (far.size < 10) continue;
          const n: Vec3 = [Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]], up: Vec3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], e1 = v3.norm(v3.sub(up, v3.scale(n, v3.dot(up, n)))), e2: Vec3 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
          const M = Array.from({ length: 6 }, () => new Float64Array(7));
          for (const j of far) { const d: Vec3 = [O[j * 3] - O[i * 3], O[j * 3 + 1] - O[i * 3 + 1], O[j * 3 + 2] - O[i * 3 + 2]], u = v3.dot(d, e1), v = v3.dot(d, e2), w = v3.dot(d, n), bs = [u * u, u * v, v * v, u, v, 1]; for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) M[r][c] += bs[r] * bs[c]; M[r][6] += bs[r] * w; } }
          for (let r = 0; r < 6; r++) M[r][r] += 1e-9;
          for (let c = 0; c < 6; c++) { let pv = c; for (let r = c + 1; r < 6; r++) if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r; [M[c], M[pv]] = [M[pv], M[c]]; const dv = M[c][c] || 1e-12; for (let r = 0; r < 6; r++) if (r !== c) { const k = M[r][c] / dv; for (let q = c; q <= 6; q++) M[r][q] -= k * M[c][q]; } }
          const lift = clamp(M[5][6] / (M[5][5] || 1e-12), -cm(1), cm(1));
          for (let d = 0; d < 3; d++) Q[i * 3 + d] = O[i * 3 + d] + n[d] * lift * 0.85;
        } } }
    // The held cloth (yoke, neckline, sleeve heads) is lifted clear of the skin too: the finer mesh rounds off over
    // ridges like the top of the shoulder, and skin must not show through beside the collar.
    { const col = surface(), CP = col.P, CN = col.N, want = cm(0.3);
      for (let i = 0; i < nQ; i++) { if (!pinned[i] || !sim[i]) continue; let best = -1, bd = cm(3) ** 2; for (let c = 0; c < CP.length / 3; c++) { const d = (CP[c * 3] - Q[i * 3]) ** 2 + (CP[c * 3 + 1] - Q[i * 3 + 1]) ** 2 + (CP[c * 3 + 2] - Q[i * 3 + 2]) ** 2; if (d < bd) { bd = d; best = c; } }
        if (best < 0) continue; const h = (Q[i * 3] - CP[best * 3]) * CN[best * 3] + (Q[i * 3 + 1] - CP[best * 3 + 1]) * CN[best * 3 + 1] + (Q[i * 3 + 2] - CP[best * 3 + 2]) * CN[best * 3 + 2]; if (h < want) for (let d = 0; d < 3; d++) Q[i * 3 + d] += CN[best * 3 + d] * (want - h); } }
    // Settled cloth hangs a little lower than it was cut: the hem is brought back to the waist line it was cut to.
    { let drop = 0, k = 0; for (let i = 0; i < nQ; i++) if (sim[i] && !armOf(i) && B2[i * 3 + 1] < cm(0.5)) { drop += Q[i * 3 + 1]; k++; }
      const yRef = torsoY(b, 0.62), yHem = k ? drop / k : hem, lift = hem - yHem;
      if (k && Math.abs(lift) > cm(0.2) && yRef > yHem) for (let i = 0; i < nQ; i++) if (sim[i] && !pinned[i] && !armOf(i) && Q[i * 3 + 1] < yRef) Q[i * 3 + 1] += lift * clamp((yRef - Q[i * 3 + 1]) / (yRef - yHem), 0, 1.15); }
    N = vertexNormals(mesh);
    for (const r of riders) { const f = frame(r.a, N); for (let d = 0; d < 3; d++) Q[r.i * 3 + d] = Q[r.a * 3 + d] + f[0][d] * r.c[0] + f[1][d] * r.c[1] + f[2][d] * r.c[2]; }
    // What the settling cannot give at this mesh size: the fine crumple of worn cotton, stitch lines and the armhole seam.
    N = vertexNormals(mesh);
    const ridge = (x: number, y: number, z: number) => { const n = noise3(x, y, z); return (1 - Math.abs(2 * n - 1)) ** 2; };
    for (let i = 0; i < nQ; i++) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], ret = B2[i * 3] > 0.5;
      let d = cm(0.1) * (ridge(x * 4.3 + 2, y * 3.1, z * 4.3) - 0.3) * smooth((b.L.neckY - cm(2.5) - y) / cm(5));
      if (armOf(i)) { if (!cut.long && !ret && Math.abs(alongOf(i) - (SLEEVE - 0.09)) < 0.02) d -= cm(0.1); }
      else if (!cuffed && !ret && Math.abs(B2[i * 3 + 1] - cm(2)) < cm(0.3)) d -= cm(0.1);
      d = (d - cm(0.18) * B1[i * 3 + 2]) * (ret ? -1 : 1);
      Q[i * 3] += N[i * 3] * d; Q[i * 3 + 1] += N[i * 3 + 1] * d; Q[i * 3 + 2] += N[i * 3 + 2] * d;
    }
  }
  // Each four-sided patch of cloth is drawn as two triangles. Over a curve the choice of diagonal matters: the wrong
  // one leaves a notch. Take the diagonal across which the two triangles lie flattest.
  if (!inner) {
    const Q = mesh.positions, F = mesh.faceVerts, U = mesh.faceUVs, fv2: number[] = [], fu2: number[] = [];
    const nrm = (a: number, c: number, d: number): Vec3 => { const ux = Q[c * 3] - Q[a * 3], uy = Q[c * 3 + 1] - Q[a * 3 + 1], uz = Q[c * 3 + 2] - Q[a * 3 + 2], wx = Q[d * 3] - Q[a * 3], wy = Q[d * 3 + 1] - Q[a * 3 + 1], wz = Q[d * 3 + 2] - Q[a * 3 + 2]; return v3.norm([uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]); };
    for (let f = 0; f < F.length; f += 4) {
      const [a, c, d, e] = [F[f], F[f + 1], F[f + 2], F[f + 3]];
      const flatAD = v3.dot(nrm(a, c, d), nrm(a, d, e)), flatCE = v3.dot(nrm(c, d, e), nrm(c, e, a));
      const order = flatAD >= flatCE ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0];
      for (const k of order) { fv2.push(F[f + k]); fu2.push(U[f + k]); }
    }
    mesh = { positions: Q, uvs: mesh.uvs, faceVerts: Uint32Array.from(fv2), faceUVs: Uint32Array.from(fu2), faceSizes: new Uint8Array(fv2.length / 3).fill(3) };
  }
  // Skin stays whole near a short sleeve's open end: hidden there, the arm shows holes once it hangs down.
  const hides = top.covered ? Uint8Array.from(top.covered) : undefined;
  if (hides && !cut.long) for (let f = 0; f < hides.length; f++) if (hides[f] && [...g.faceVerts.subarray(f * 4, f * 4 + 4)].some((v) => b.info[v].region === REGION.upperarm && b.info[v].t > SLEEVE - 0.3)) hides[f] = 0;
  const cloth: GPart = { mesh, material: m, hides, smooth: inner, skinAt };
  const parts: GPart[] = [cloth];
  if (inner) return parts;
  const loose = (mesh: PolyMesh | null, material = ribMat) => { if (mesh) parts.push({ mesh, material, skinAt: looseSkin(b, mesh) }); };
  const fitted = (mesh: PolyMesh | null, material = ribMat) => { if (mesh) parts.push({ mesh, material }); };
  // Cropped tops end in the cloth's own free edge (a hem band would hold it stiff); long sleeves keep their rib cuffs.
  if (cut.rib) {
    for (const s of [1, -1]) fitted(limbBand(b, REGION.lowerarm, s, cuffT + 0.035, cm(6), cm(0.4), cm(0.75), 0.02));
  }
  if (cuffed) {
    // Rib waist cuff: a close band of rib knit round the waist, its edges rolled in, standing just proud of the
    // gathered cloth it is sewn to.
    const NA = 96, prof: [number, number][] = [[-cm(0.15), -cm(0.2)], [-cm(0.05), cm(0.26)], [CUFF * 0.25, cm(0.36)], [CUFF * 0.5, cm(0.38)], [CUFF * 0.75, cm(0.36)], [CUFF + cm(0.05), cm(0.26)], [CUFF + cm(0.2), -cm(0.15)]];
    const rings = prof.map(([up, out]) => Array.from({ length: NA }, (_, j) => { const a = -Math.PI + (2 * Math.PI * j) / NA, y = hem + up, r = cuffR(clamp(y, hem, hem + CUFF), a) + out; return [axis[0] + Math.sin(a) * r, y, axis[1] + Math.cos(a) * r] as Vec3; }));
    loose(orientOutward(loftRings(rings, { closedAround: true, uRepeats: 64, tileV: 0.3 }), [axis[0], hem + CUFF / 2, axis[1]]), ribMat);
  }
  if (cut.neckRib) {
    // Rib collar: a band sewn to the cloth's own neck edge (so there is never a gap between them), lying up the base
    // of the neck and rolled over at its inner edge. Its slope at each point is read from the skin there.
    const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x)), M = cloth.mesh.positions;
    const next = new Map<number, number>();
    for (const [a, c] of openEdges(cloth.mesh)) next.set(a, c);
    let edge: number[] = [], top = -Infinity;
    { const used = new Set<number>(); for (const start of next.keys()) { if (used.has(start)) continue; const loop: number[] = []; let v: number | undefined = start; while (v !== undefined && !used.has(v)) { used.add(v); loop.push(v); v = next.get(v); } const y = loop.reduce((s2, q) => s2 + M[q * 3 + 1], 0) / loop.length; if (loop.length > 8 && y > top) { top = y; edge = loop; } } }
    const skinPts = points(b, (v) => v.region === REGION.neck || (isTrunk(v) && v.tt > 0.8)).map((q) => ({ q, a: Math.atan2(q[0] - nc[0], q[2] - nc[1]), r: Math.hypot(q[0] - nc[0], q[2] - nc[1]) }));
    const fa: number[] = [], fp: number[] = [];
    for (let j = 0; j < 96; j++) {
      const a = -Math.PI + (2 * Math.PI * j) / 96, r0 = neckR(a), y0 = neckH(a); let inw = 0, up = 0, n = 0;
      for (const s of skinPts) { if (Math.abs(wrap(s.a - a)) > 0.22 || s.r > r0 - cm(0.8) || s.q[1] < y0 - cm(0.5)) continue; const dist = Math.hypot(r0 - s.r, s.q[1] - y0); if (dist < cm(1) || dist > cm(4)) continue; inw += r0 - s.r; up += s.q[1] - y0; n++; }
      if (n >= 2) { fa.push(a); fp.push(clamp(Math.atan2(up, inw), 0.15, 1.3)); }
    }
    const phiF = fa.length > 8 ? fourier(fa, fp, 3) : () => 0.9, NE = edge.length;
    const E = edge.map((v) => { const q: Vec3 = [M[v * 3], M[v * 3 + 1], M[v * 3 + 2]], a = Math.atan2(q[0] - nc[0], q[2] - nc[1]), ph = clamp(phiF(a), 0.15, 1.3), sa = Math.sin(a), ca = Math.cos(a); return { q, a, d: [-sa * Math.cos(ph), Math.sin(ph), -ca * Math.cos(ph)] as Vec3, n: [sa * Math.sin(ph), Math.cos(ph), ca * Math.sin(ph)] as Vec3 }; });
    const ring = (s: number, lift: number) => {
      const out = E.map((e) => v3.add(e.q, v3.add(v3.scale(e.d, s), v3.scale(e.n, lift)))), need = new Array(NE).fill(0);
      if (s > cm(0.4)) E.forEach((e, j) => { for (const sp of skinPts) { if (Math.abs(wrap(sp.a - e.a)) > 0.3) continue; const v = v3.sub(out[j], sp.q), h = v3.dot(v, e.n); if (v3.dot(v, v) - h * h < cm(1) ** 2 && h < lift) need[j] = Math.max(need[j], Math.min(cm(0.5), lift - h)); } });
      for (let it = 0; it < 2; it++) { const o = need.slice(); for (let j = 0; j < NE; j++) need[j] = Math.max(o[j], o[(j + NE - 1) % NE], o[(j + 1) % NE]); }
      for (let it = 0; it < 12; it++) { const o = need.slice(); for (let j = 0; j < NE; j++) need[j] = (o[(j + NE - 1) % NE] + 2 * o[j] + o[(j + 1) % NE]) / 4; }
      return out.map((q, j) => v3.add(q, v3.scale(E[j].n, need[j])));
    };
    if (NE > 8) {
      const rings = [ring(0, 0), ring(cm(0.06), cm(0.13)), ring(cm(0.5), cm(0.15)), ring(cm(1.1), cm(0.15)), ring(cm(1.55), cm(0.13)), ring(cm(1.75), cm(0.06)), ring(cm(1.72), -cm(0.04))];
      // Where it is sewn on, the band moves with the cloth edge; towards its inner edge it moves with the neck it lies on.
      const band = orientOutward(loftRings(rings, { closedAround: true, uRepeats: 64, tileV: 0.3 }), [nc[0], neckH(0) - cm(10), nc[1]]), BP = band.positions, bandSkin = new Float32Array(BP.length), CS = cloth.skinAt!;
      for (let i = 0; i < BP.length; i += 3) { let best = 0, bd = 1e9; E.forEach((e, j) => { const d = (e.q[0] - BP[i]) ** 2 + (e.q[1] - BP[i + 1]) ** 2 + (e.q[2] - BP[i + 2]) ** 2; if (d < bd) { bd = d; best = j; } }); const v = edge[best], t = clamp(Math.sqrt(bd) / cm(1.8), 0, 1) * 0.85; for (let d = 0; d < 3; d++) bandSkin[i + d] = CS[v * 3 + d] * (1 - t) + BP[i + d] * t; }
      parts.push({ mesh: band, material: ribMat, skinAt: bandSkin });
    }
  }
  if (cut.hood) {
    // The hood, down: sewn to the neckline, it stands a little way up the neck, rolls outward and falls: a soft roll
    // over the shoulders that deepens into the hood's bag lying on the upper back. Its two front ends run down to
    // the neckline at the centre front, where the drawstrings come out.
    const col = surface(), NA = 64, a0 = 0.16, rings: Vec3[][] = [], clear = ease + cm(0.75);
    const yEnvTop = torsoY(b, 0.78);
    for (let i = 0; i <= NA; i++) {
      const a = a0 + ((2 * Math.PI - 2 * a0) * i) / NA, sa = Math.sin(a), ca = Math.cos(a), back = ((1 - ca) / 2) ** 1.5, side = sa * sa;
      const f = smooth(Math.min(a - a0, 2 * Math.PI - a0 - a) / 0.5), r0 = neckR(a), y0 = neckH(a);
      const stand = cm(1.6 + 1.0 * back) * f, fall = cm(1.8 + 2.2 * side + 16 * back * back) * f, w = (0.4 + 0.6 * f) * (1 + 0.45 * back);
      // Round the closed fold: up the neck, over the roll, down the outside, back underneath.
      const profile: [number, number][] = [[0, 0], [cm(0.35), stand * 0.6], [cm(1.0), stand], [cm(2.3), stand * 0.8], [cm(3.4), stand * 0.25 - fall * 0.12], [cm(4.0), -fall * 0.5], [cm(3.7), -fall], [cm(2.7), -fall * 0.97], [cm(1.5), -fall * 0.5], [cm(0.5), -fall * 0.12]];
      rings.push(profile.map(([out, up]) => [nc[0] + sa * (r0 + out * w), y0 + up, nc[1] + ca * (r0 + out * w)] as Vec3));
    }
    // It rests on the shoulders and back instead of passing through them.
    for (let pass = 0; pass < 2; pass++) for (const ringPts of rings) ringPts.forEach((q, k) => {
      if (k < 3) return;
      let best = -1, bd = cm(9) ** 2;
      for (let c = 0; c < col.P.length / 3; c++) { const d = (col.P[c * 3] - q[0]) ** 2 + (col.P[c * 3 + 1] - q[1]) ** 2 + (col.P[c * 3 + 2] - q[2]) ** 2; if (d < bd) { bd = d; best = c; } }
      if (best >= 0) { const want = clear + (k >= 4 && k <= 6 ? cm(1.1) : cm(0.25)), h = (q[0] - col.P[best * 3]) * col.N[best * 3] + (q[1] - col.P[best * 3 + 1]) * col.N[best * 3 + 1] + (q[2] - col.P[best * 3 + 2]) * col.N[best * 3 + 2]; if (h < want) for (let d = 0; d < 3; d++) q[d] += col.N[best * 3 + d] * (want - h); }
      // Lower down, the garment itself hangs clear of the body: stay outside that too.
      if (q[1] < yEnvTop) { const dx = q[0] - axis[0], dz = q[2] - axis[1], r = Math.hypot(dx, dz) || 1, need = env(q[1], Math.atan2(dx, dz)) + drop + (k >= 4 && k <= 6 ? cm(1.3) : cm(0.35)); if (r < need) { q[0] = axis[0] + (dx / r) * need; q[2] = axis[1] + (dz / r) * need; } }
    });
    // Evened out round the neck, so the roll is one soft shape.
    for (let it = 0; it < 3; it++) { const old = rings.map((r2) => r2.map((q) => [...q] as Vec3)); for (let i = 1; i < NA; i++) for (let k = 3; k < 10; k++) for (let d = 0; d < 3; d++) rings[i][k][d] = (old[i - 1][k][d] + 2 * old[i][k][d] + old[i + 1][k][d]) / 4; }
    const hood = orientOutward(loftRings(rings, { closedAround: true, tileU: 0.3, tileV: 0.3 }), [nc[0], neckH(Math.PI) - cm(6), nc[1] - cm(9)]);
    parts.push({ mesh: hood, material: m, skinAt: looseSkin(b, hood), smooth: true, overlay: true } as GPart);
    // Drawstrings from the hood's front ends, lying on the settled cloth.
    const face = new Surface([cloth]);
    for (const s of [1, -1]) {
      const x = s * cm(3.2), line: Vec3[] = [];
      for (let k = 0; k <= 9; k++) { const y = neckH(0) - cm(0.5) - cm(2.2) * k, xx = x + s * cm(0.5) * Math.sin(k * 0.9), h = face.hit(xx, y, true); if (h) line.push([xx, y, h.p[2] + cm(0.4)]); }
      if (line.length > 2) loose(cord(line, cm(0.3), false, 6), ribMat);
    }
  }
  if (cut.pouch) {
    // Kangaroo pouch: a panel laid on the front above the hem band, narrower at the top, its side openings cut in.
    const surf = new Surface([cloth]), w = Math.min(cm(19), sx * 0.95), y0 = hem + (cuffed ? CUFF + cm(1.2) : cm(2.5)), y1 = hem + cm(17);
    const p = surf.patch(-w, w, y0, y1, true, cm(0.55), 24, 14, (u, v) => { const x = Math.abs(u - 0.5) * 2; return x <= 1 - 0.36 * smooth((v - 0.3) / 0.7) + 1e-6; });
    if (p) parts.push({ mesh: p.mesh, material: m, skinAt: p.skinAt });
  }
  return parts;
}

/**
 * Store artwork on a garment, as recorded from the product's own model (tools/wardrobe/print-specs.mjs): a picture
 * over a rectangle (metres on the source garment, y down from its top edge; `u`/`v` map a point to the image), or a
 * stitched mark kept as a flat outline (`mesh`).
 */
export interface PrintSpec { part: string; side: 'front' | 'back'; rect?: [number, number, number, number]; u?: [number, number, number]; v?: [number, number, number]; flat?: string; turn?: number; mesh?: { xy: Float32Array; index: Uint32Array } }
function prints(owner: string, list: PrintSpec[], g: GCtx): GPart[] {
  const on = (g.jacketParts?.length ? g.jacketParts : g.topParts)?.filter((p) => /\|cloth$/.test(p.material.name) && !(p as { overlay?: boolean }).overlay);
  if (!on?.length) return [];
  // Source garment metres -> this body: scaled with the shoulders, hung from just above the base of the neck.
  const b = g.body, surf = new Surface(on), k = clamp(b.L.shoulderX / 1.95, 0.78, 1.12) * 10, top = b.L.neckY + cm(1.4), out: GPart[] = [];
  for (const spec of list) {
    const front = spec.side === 'front', material = mat(`BTR|${owner}|${spec.part}`, null, { alpha: spec.rect ? 'blend' : 'opaque', roughness: 0.9 });
    if (spec.rect && spec.u && spec.v) {
      const [x0, x1, y0, y1] = spec.rect, p = surf.patch(x0 * k, x1 * k, top + y0 * k, top + y1 * k, front, cm(0.12), 44, 50);
      if (!p) continue;
      // The patch's own UVs are replaced by the artwork's mapping on the source garment.
      const P = p.mesh.positions, uv = p.mesh.uvs;
      for (let i = 0; i < uv.length / 2; i++) { const x = P[i * 3] / k, y = (P[i * 3 + 1] - top) / k; const U = spec.u[0] * x + spec.u[1] * y + spec.u[2], V = spec.v[0] * x + spec.v[1] * y + spec.v[2];
        // `turn`: the artwork picture lies on its side (its top is at the picture's left edge).
        if (spec.turn) { uv[i * 2] = V; uv[i * 2 + 1] = U; } else { uv[i * 2] = U; uv[i * 2 + 1] = 1 - V; } }
      out.push({ mesh: p.mesh, material, skinAt: p.skinAt });
    } else if (spec.mesh) {
      const { xy, index } = spec.mesh, n = xy.length / 2, pos = new Float32Array(n * 3), sk = new Float32Array(n * 3), ok = new Uint8Array(n);
      for (let i = 0; i < n; i++) { const h = surf.hit(xy[i * 2] * k, top + xy[i * 2 + 1] * k, front); if (!h) continue; ok[i] = 1; pos.set([h.p[0], h.p[1], h.p[2] + (front ? cm(0.14) : -cm(0.14))], i * 3); sk.set(h.at, i * 3); }
      const fv: number[] = [];
      for (let f = 0; f < index.length; f += 3) if (ok[index[f]] && ok[index[f + 1]] && ok[index[f + 2]]) fv.push(index[f], index[f + 1], index[f + 2]);
      if (fv.length) out.push({ mesh: { positions: pos, uvs: new Float32Array(2), faceVerts: Uint32Array.from(fv), faceUVs: new Uint32Array(fv.length), faceSizes: new Uint8Array(fv.length / 3).fill(3) }, material: { ...material, doubleSided: true }, skinAt: sk });
    }
  }
  return out;
}
export function registerPrints(id: string, owner: string, list: PrintSpec[]) {
  const def: GarmentDef = { id, label: 'Artwork', slot: 'acc', patterns: ['solid'], color: '#ffffff', color2: '#000000', build: (g) => timed('prints', () => prints(owner, list, g)) };
  const old = GARMENTS.findIndex((d) => d.id === id);
  if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
  garmentById.set(id, def);
}

/**
 * One sweatpants leg (side s), hanging from the waistband: over the seat it follows that half of the hips with room
 * to spare, then below the crotch it eases out to a wide leg that falls nearly straight and stacks over the shoe.
 * The two legs overlap along the centre, where real trousers have their centre seam. (The leg's shape below the
 * crotch follows the generator's own wide leg: olatunde85/3d-gen, src/core/garments/drape.ts, MIT.)
 */
function sweatLeg(b: Body, s: number, yTop: number, yHem: number): { mesh: PolyMesh; skinAt: Float32Array } | null {
  const yC = crotchY(b) + cm(1.5);
  const src = points(b, (v) => ((v.region === REGION.upperleg || v.region === REGION.lowerleg) && v.side === s) || (isTrunk(v) && v.t < 0.34)).filter((p) => p[0] * s > -cm(1.2));
  const legOnly = points(b, (v) => (v.region === REGION.upperleg || v.region === REGION.lowerleg) && v.side === s).filter((p) => p[0] * s > cm(1));
  const hulls = new Map<number, Vec3[] | null>();
  const hullAt = (y: number) => { const k = Math.round(y / cm(1)); if (!hulls.has(k)) hulls.set(k, hullRing(k * cm(1) > yC ? src : legOnly, hplane(b, k * cm(1)), { slab: cm(1.2), samples: 96, offset: 0 })); return hulls.get(k)!; };
  const thigh = hullRing(legOnly, hplane(b, yC), { slab: cm(1.2), samples: 96, offset: 0 });
  if (!thigh) return null;
  let cTop: Vec3 = [0, 0, 0];
  for (const p of thigh) cTop = v3.add(cTop, v3.scale(p, 1 / thigh.length));
  const ank = b.joint(`foot${s > 0 ? '.L' : '.R'}____head`), cBot: Vec3 = [ank[0], 0, ank[2] + cm(1)];
  let thighR = 0;
  for (const p of thigh) thighR += Math.hypot(p[0] - cTop[0], p[2] - cTop[2]) / thigh.length;
  const seatEase = cm(2.2), legEase = cm(1.6), topW = thighR + cm(2.4), hemW = Math.max(cm(10), thighR * 0.98);
  const N = 56, R = Math.max(26, Math.round((yTop - yHem) / cm(1.6)));
  const dirs: Vec3[] = [], radius: number[][] = [], ys: number[][] = [];
  for (let j = 0; j < N; j++) { const a = ((j / N) * 2 * Math.PI - Math.PI) * s; dirs.push([Math.sin(a), 0, Math.cos(a)]); }
  const down = (y: number) => clamp((yC - y) / (yC - yHem), 0, 1);
  const centre = (t: number): Vec3 => { const k = smooth(t); return [cTop[0] + (cBot[0] - cTop[0]) * k, 0, cTop[2] + (cBot[2] - cTop[2]) * k]; };
  for (let i = 0; i <= R; i++) {
    const rr: number[] = [], yy: number[] = [];
    for (let j = 0; j < N; j++) {
      const d = dirs[j], y = yTop + (yHem + cm(2.2) * Math.max(0, d[2]) - yTop) * (i / R), t = down(y), c = centre(t);
      const w = topW + (hemW - topW) * smooth(Math.min(1, t * 1.6)), hull = hullAt(y), legR = hull ? rayRing(hull, [c[0], y, c[2]], d) : null;
      const seat = smooth((y - yC + cm(4)) / cm(8)), fit = legR !== null ? legR + legEase + (seatEase - legEase) * seat : 0, drape = 1 / Math.hypot(d[0] / (w * 0.95), d[2] / (w * 1.06));
      let r = Math.max(fit, fit + (drape - fit) * smooth(t / 0.16));
      // Drape folds: low-frequency, irregular, growing down the leg; a few slack creases across the lap.
      r += cm(1.0) * smooth(t * 1.3) * (noise3(d[0] * 1.3 + s * 3, d[2] * 1.3, y * 2.2) - 0.5) * 2;
      r += cm(0.5) * seat * Math.max(0, d[2]) * (noise3(d[0] * 0.8 + s, y * 3.4, 2) - 0.45);
      // Stacking over the shoe: bunched horizontal folds rather than a flare.
      const st = Math.max(0, (t - 0.8) / 0.2);
      r += st * (cm(0.3) + cm(0.9) * Math.sin(y / cm(1.6) + noise3(d[0] * 2 + 7, d[2] * 2, y * 4) * 4));
      rr.push(r); yy.push(y);
    }
    radius.push(rr); ys.push(yy);
  }
  for (let it = 0; it < 2; it++) for (let i = 1; i < R; i++) for (let j = 0; j < N; j++) radius[i][j] = (radius[i - 1][j] + 2 * radius[i][j] + radius[i + 1][j]) / 4;
  for (let it = 0; it < 2; it++) for (let i = 0; i <= R; i++) { const o = radius[i].slice(); for (let j = 0; j < N; j++) radius[i][j] = (o[(j + N - 1) % N] + 2 * o[j] + o[(j + 1) % N]) / 4; }
  // The outside leg seam: a fine stitched line from waistband to hem.
  const seamJ = Math.round(0.75 * N) % N;
  for (let i = 0; i <= R; i++) radius[i][seamJ] -= cm(0.22);
  const pos: number[] = [], uv: number[] = [], look: number[] = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
    const jj = j % N, d = dirs[jj], r = radius[i][jj], y = ys[i][jj], c = centre(down(y));
    pos.push(c[0] + d[0] * r, y, c[2] + d[2] * r);
    uv.push(((j / N) * 2 * Math.PI * hemW * 0.1) / 0.3, (-(yTop - y) * 0.1) / 0.3);
    look.push(c[0] + d[0] * r * 0.35, y, c[2] + d[2] * r * 0.35);
  }
  const sizes: number[] = [], fv: number[] = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; sizes.push(4); fv.push(a, a + 1, a + N + 2, a + N + 1); }
  const mesh = orientOutward({ positions: Float32Array.from(pos), faceSizes: Uint8Array.from(sizes), faceVerts: Uint32Array.from(fv), faceUVs: Uint32Array.from(fv), uvs: Float32Array.from(uv) }, [cTop[0], (yTop + yHem) / 2, cTop[2]]);
  return { mesh, skinAt: Float32Array.from(look) };
}

/**
 * Loose sweatpants in plain fleece-back jersey: two wide legs hanging from an elastic waistband, with room in the
 * seat, falling nearly straight and stacking over the shoe.
 */
export const SWEATS_ID = 'btr_sweatpants';
function registerSweats() {
  if (garmentById.has(SWEATS_ID)) return;
  const def: GarmentDef = { id: SWEATS_ID, label: 'Loose sweatpants', slot: 'bottom', patterns: ['solid'], color: '#8d8f93', color2: '#8d8f93', build: (g, st) => {
    const b = g.body, jersey = mat('Sweatpants', null, { color: st.color, roughness: 0.97, doubleSided: true });
    const yTop = torsoY(b, 0.215), yHem = soleY(b) + cm(3), parts: GPart[] = [];
    for (const s of [1, -1]) { const leg = sweatLeg(b, s, yTop, yHem); if (leg) parts.push({ mesh: leg.mesh, material: jersey, skinAt: leg.skinAt, smooth: true }); }
    if (parts.length) parts[0] = { ...parts[0], hides: hideMask(g, (v, y) => ((v.region === REGION.upperleg || v.region === REGION.lowerleg) && y > yHem + cm(8)) || (isTrunk(v) && v.t < 0.2)) };
    // Elastic waistband: a soft, slightly gathered band standing a little proud of the legs it holds up.
    const band = solidBand(points(b, isTrunk), hplane(b, torsoY(b, 0.215)), cm(4.4), cm(0.5), cm(2.35), { samples: 72, tileU: 0.25 });
    if (band) {
      parts.push({ mesh: band, material: mat('Sweatpants band', null, { color: st.color, roughness: 0.97, doubleSided: true }) });
      // Drawstring: two cord ends out of the waistband at the centre front, hanging over the lap, each with a knot.
      const BP = band.positions; let zF = -Infinity, yMid = 0, k = 0;
      for (let i = 0; i < BP.length; i += 3) { yMid += BP[i + 1]; k++; if (Math.abs(BP[i]) < cm(3)) zF = Math.max(zF, BP[i + 2]); }
      yMid /= k || 1;
      const cords: (PolyMesh | null)[] = [];
      for (const s of [1, -1]) {
        const line: Vec3[] = [];
        for (let j = 0; j <= 7; j++) line.push([s * (cm(1.1) + cm(0.9) * Math.sin(j * 0.55)), yMid - cm(0.4) - cm(1.6) * j, zF + cm(0.25) + cm(0.25) * Math.sin(j * 0.8)]);
        cords.push(cord(line, cm(0.27), false, 6));
        const end = line[line.length - 1];
        cords.push(ellipsoid(frameOf(end, [0, 0, 1], [0, 1, 0]), [cm(0.45), cm(0.55), cm(0.45)], [0, 0], 8, 5));
      }
      const all = merge(cords);
      if (all) parts.push({ mesh: all, material: mat('Sweatpants cord', null, { color: '#e9e6df', roughness: 0.9, doubleSided: true }), skinAt: looseSkin(b, all) });
    }
    return parts;
  } };
  GARMENTS.push(def); garmentById.set(SWEATS_ID, def);
}

export function registerCuts() {
  registerSweats();
  for (const kind of Object.keys(CUTS) as Kind[]) for (const [suffix, slot, mode] of [['', 'top', 'normal'], ['@inner', 'top', 'inner'], ['@outer', 'jacket', 'outer']] as [string, Slot, 'normal' | 'inner' | 'outer'][]) {
    const id = `btr_${kind}${suffix}`;
    const def: GarmentDef = { id, label: kind, slot, patterns: ['solid'], color: '#ffffff', color2: '#000000', preserveUnderJacket: true, build: (g) => timed('garment', () => knit(kind, g, mode)) };
    const old = GARMENTS.findIndex((d) => d.id === id);
    if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
    garmentById.set(id, def);
  }
}
