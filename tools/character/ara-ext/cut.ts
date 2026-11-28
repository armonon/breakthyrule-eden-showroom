/**
 * BreakThyRule store garments, cut on the character's own body instead of fitted from a finished model: the raw-hem
 * tee, the crewneck and the pullover hoodie (hood down, kangaroo pouch, rib cuffs and hem), with the store's artwork
 * projected onto the finished cloth. Because the cloth is built from the body it is worn on, it fits every build and
 * moves with the body's own skin weights: no tearing at the sleeves or hems.
 *
 * The body of the garment (fitted shell eased onto a drape envelope, hanging part lofted from the shell's hem) follows
 * the generator's own oversized tee (olatunde85/3d-gen, src/core/garments/street.ts, MIT).
 */
import { vertexNormals, type PolyMesh } from '@ara/src/core/geometry';
import type { Vec3 } from '@ara/src/core/math';
import { cm, noise3, REGION, type Body, type VInfo } from '@ara/src/core/garments/body';
import { garmentById, GARMENTS } from '@ara/src/core/garments/catalog';
import { dressPts, knee, looseSkin } from '@ara/src/core/garments/drape';
import { clamp, hplane, isTrunk, isUpper, limbBand, mat, points, shell, torsoY, type GarmentDef, type GCtx, type GPart, type Slot } from '@ara/src/core/garments/kit';
import { cord, hullRing, loftRings, merge, orientOutward, rayRing, solidBand, v3 } from '@ara/src/core/garments/ring';

type Kind = 'tee' | 'crewneck' | 'hoodie';
/** `fit`: how closely the hanging cloth follows the body's own outline (0 hangs straight from the chest, 1 is skin tight). */
interface Cut { long: boolean; ease: number; hem: number; rib: boolean; neckRib: boolean; hood: boolean; pouch: boolean; fit: number }
/** Every top is cropped to the same line: the waist, where the trousers' waistband begins. */
const WAIST = -0.2;
/** A short sleeve ends this far down the upper arm (0 shoulder, 1 elbow): mid upper arm. */
const SLEEVE = 0.5;
const CUTS: Record<Kind, Cut> = {
  tee: { long: false, ease: cm(0.45), hem: WAIST, rib: false, neckRib: true, hood: false, pouch: false, fit: 0.92 },
  crewneck: { long: true, ease: cm(0.8), hem: WAIST, rib: true, neckRib: true, hood: false, pouch: false, fit: 0.78 },
  hoodie: { long: true, ease: cm(1.1), hem: WAIST, rib: true, neckRib: false, hood: true, pouch: true, fit: 0.68 },
};
const legY = (b: Body, f: number) => b.L.hipY - (b.L.hipY - knee(b)) * f;
const smooth = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

function drapeEnvelope(b: Body, src: Vec3[], yStart: number, yEnd: number, c: [number, number], fit = 0) {
  const N = 96, step = cm(1), cum = new Float32Array(N), peak = new Float32Array(N).fill(yStart);
  let rows: Float32Array[] = [];
  for (let k = 0, y = yStart; y >= yEnd - step; k++, y = yStart - k * step) {
    const ring = hullRing(src, hplane(b, y), { slab: cm(1.2), samples: 96, offset: 0 });
    const row = cum.slice();
    if (ring) for (let j = 0; j < N; j++) { const a = -Math.PI + (2 * Math.PI * j) / N, r = rayRing(ring, [c[0], y, c[1]], [Math.sin(a), 0, Math.cos(a)]); if (r !== null) {
      if (r >= cum[j]) { cum[j] = r; peak[j] = y; }
      // Cloth leaving the chest hangs free for a hand's width before it settles back towards the body.
      row[j] = r + (cum[j] - r) * (1 - fit * (Math.abs(a) < 1.1 ? 0.6 + 0.4 * smooth((peak[j] - y) / cm(4)) : 1));
    } }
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
  const name = (part: string) => `BTR|${kind}|${part}`;
  const m = mat(name('cloth'), null, { color: '#d8d4ca', roughness: 0.95, doubleSided: true });
  const ribMat = mat(name('rib'), null, { color: '#d8d4ca', roughness: 0.95, doubleSided: true });
  const sx = b.L.shoulderX, ease = inner ? cm(0.55) : cut.ease + (mode === 'outer' ? cm(0.5) : 0);
  const neck = (v: VInfo) => (v.ax / ((cut.hood ? 0.42 : 0.38) * sx)) ** 2 + ((1.02 - v.tt) / (Math.abs(v.tth) > Math.PI / 2 ? 0.035 : 0.1)) ** 2 < 1;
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
    for (const part of def ? def.build(g, { pattern: def.patterns[0], color: def.color, color2: def.color2 } as never) : []) { const Q = part.mesh.positions; for (let i = 0; i < Q.length; i += 3) if (Q[i + 1] > yMin) under.push([Q[i], Q[i + 1], Q[i + 2]]); }
  } catch { under = null; }
  const drop = ease + cm(0.2) + (g.layered.bottom ? (under?.length ? cm(0.5) : cm(1.7)) : 0);
  const axis: [number, number] = [0, b.L.torsoZ];
  const env = drapeEnvelope(b, under?.length ? [...dressPts(b), ...under] : dressPts(b), torsoY(b, 0.78), hem, [0, b.L.torsoZ], inner ? 0 : cut.fit);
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
      // The stitched hem: a shallow line a finger's width above the open end.
      const stitch = Math.abs(v.t - (SLEEVE - 0.085)) < 0.014 ? cm(0.14) : 0;
      const R = cur + Math.max(0, Rb + cm(0.45) + cm(0.25) * k - cur) * w * 0.4 - stitch;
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
  if (!inner) for (let it = 0, n = neckLoop.length; it < 8; it++) {
    const old = neckLoop.map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
    neckLoop.forEach((v, i) => { for (let k = 0; k < 3; k++) P[v * 3 + k] = (old[(i + n - 1) % n][k] + 2 * old[i][k] + old[(i + 1) % n][k]) / 4; });
  }
  // The lowest open edge is the waist: the cloth carries on straight down from it to the hem.
  const waist = loops.filter(onTrunk).reduce((a, l) => (avgY(l) < avgY(a) ? l : a));
  waist.sort((a, c) => angle(a) - angle(c));
  // The edge itself sits exactly where the hanging cloth starts, or a crease shows round the waist.
  for (const v of waist) { const dx = P[v * 3] - axis[0], dz = P[v * 3 + 2] - axis[1], rc = Math.hypot(dx, dz) || 1, k = Math.max(rc, env(P[v * 3 + 1], Math.atan2(dx, dz)) + drop) / rc; P[v * 3] = axis[0] + dx * k; P[v * 3 + 2] = axis[1] + dz * k; }
  const n0 = P.length / 3, Wn = waist.length, R = Math.max(6, Math.ceil((avgY(waist) - hem) / cm(0.9))), hemRow = R - Math.round(cm(2) / ((avgY(waist) - hem) / R));
  const pos = Array.from(P), uvs = Array.from(top.mesh.uvs), fv = Array.from(top.mesh.faceVerts), fu = Array.from(top.mesh.faceUVs), sizes = Array.from(top.mesh.faceSizes), refs = Array.from(top.mesh.ref), uvBase = uvs.length / 2;
  const hemRing: Vec3[] = [];
  for (let i = 1; i <= R; i++) {
    const t = i / R;
    for (const v of waist) {
      const a = angle(v), y0 = P[v * 3 + 1], y = y0 + (hem + (inner ? 0 : cm(0.3) * Math.sin(a * 3 + 1.1) + cm(0.2) * Math.sin(a * 8 + 0.3)) - y0) * t;
      // A rib hem gathers the cloth: it blouses out above the band and draws in at it.
      // Light cloth swings out a little from the body and falls into soft flutes that deepen towards the hem.
      const flow = inner ? 0 : cm(0.25) * t + cm(0.6) * t * (Math.sin(a * 5 + 0.4) + 0.55 * Math.sin(a * 9 + 1.9) + 0.3 * Math.sin(a * 14 + 0.2));
      const r = Math.max(env(y, a) + (inner ? ease : cm(0.9)), env(y, a) + drop + flow + (g.layered.bottom && !inner ? cm(0.2) * t : 0)) - (i === hemRow && !inner ? cm(0.14) : 0);
      const q: Vec3 = [axis[0] + Math.sin(a) * r, y, axis[1] + Math.cos(a) * r];
      pos.push(...q); refs.push(-1);
      if (i === R) hemRing.push(q);
    }
  }
  const hemUV = new Map<number, number>();
  for (let k = 0; k < top.mesh.faceVerts.length; k++) if (!hemUV.has(top.mesh.faceVerts[k])) hemUV.set(top.mesh.faceVerts[k], top.mesh.faceUVs[k]);
  const step = (avgY(waist) - hem) / R;
  for (let i = 1; i <= R; i++) for (const v of waist) { const t0 = hemUV.get(v)!; uvs.push(top.mesh.uvs[t0 * 2], top.mesh.uvs[t0 * 2 + 1] - (i * step * 0.1) / 0.3); }
  const vid = (i: number, j: number) => (i === 0 ? waist[j % Wn] : n0 + (i - 1) * Wn + (j % Wn));
  const uid = (i: number, j: number) => (i === 0 ? hemUV.get(waist[j % Wn])! : uvBase + (i - 1) * Wn + (j % Wn));
  const outward = (() => {
    const a = vid(1, 0), c = vid(1, 1), d = vid(2, 0), p0 = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], e1 = [0, 1, 2].map((k) => pos[c * 3 + k] - p0[k]), e2 = [0, 1, 2].map((k) => pos[d * 3 + k] - p0[k]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    return n[0] * (p0[0] - axis[0]) + n[2] * (p0[2] - axis[1]) > 0;
  })();
  for (let i = 0; i < R; i++) for (let j = 0; j < Wn; j++) {
    const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
    if (!outward) q.reverse();
    sizes.push(4); fv.push(...q.map(([r, c]) => vid(r, c))); fu.push(...q.map(([r, c]) => uid(r, c)));
  }
  const yLoose = torsoY(b, 0.6);
  for (let i = 0; i < n0; i++) if (refs[i] >= 0 && isTrunk(b.info[refs[i]]) && pos[i * 3 + 1] < yLoose) refs[i] = -1;
  const body: PolyMesh = { positions: Float32Array.from(pos), uvs: Float32Array.from(uvs), faceVerts: Uint32Array.from(fv), faceUVs: Uint32Array.from(fu), faceSizes: Uint8Array.from(sizes), ref: Int32Array.from(refs) };
  // Folds: cloth is never smooth. Compression rings gather at the elbows of a long sleeve, soft drag lines run
  // from the underarms and across the waist, and the hanging cloth ripples; the chest (where artwork sits) stays calm.
  if (!inner) {
    const N = vertexNormals(body), Q = body.positions, src = top.mesh.ref, chestTop = b.L.neckY - cm(6), chestBot = torsoY(b, 0.42);
    const ridge = (x: number, y: number, z: number) => { const n = noise3(x, y, z); return (1 - Math.abs(2 * n - 1)) ** 2; };
    // The armhole seam: where sleeve meets body the cloth is stitched down, a fine line round the shoulder.
    const seam = new Uint8Array(Q.length / 3), arm = (i: number) => i < n0 && src[i] >= 0 && b.info[src[i]].region === REGION.upperarm, trunk = (i: number) => i < n0 && src[i] >= 0 && isTrunk(b.info[src[i]]);
    for (let f = 0, c = 0; f < body.faceSizes.length; c += body.faceSizes[f++]) { const vs = Array.from(body.faceVerts.subarray(c, c + body.faceSizes[f])); if (vs.some(arm) && vs.some(trunk)) for (const v of vs) if (arm(v)) seam[v] = 1; }
    for (let i = 0; i < Q.length / 3; i++) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], v = i < n0 && src[i] >= 0 ? b.info[src[i]] : null;
      let d = 0;
      if (v && (v.region === REGION.upperarm || v.region === REGION.lowerarm)) {
        const along = v.region === REGION.upperarm ? v.t : 1 + v.t;
        if (cut.long) d = cm(0.6) * Math.exp(-(((along - 1.02) / 0.3) ** 2)) * Math.sin(along * 34 + noise3(x * 2, y * 2, z * 2) * 5) + cm(0.2) * smooth((along - 1.45) / 0.3) * Math.sin(along * 40 + v.theta * 1.5);
        else d = cm(0.3) * (ridge(x * 1.6 + 5, y * 2.2, z * 1.6) - 0.3) * smooth(v.t / 0.2);
      } else {
        const calm = z > b.L.torsoZ ? smooth((y - chestBot) / cm(6)) * smooth((chestTop - y) / cm(5)) * smooth((b.L.shoulderX * 0.85 - Math.abs(x)) / cm(4)) : 0;
        // Drag lines slant from the underarm towards the opposite hip; ripples deepen towards the hem.
        const slant = ridge(x * 0.9 + 3, (y + Math.abs(x) * 0.55) * 2.4, z * 0.9), low = smooth((torsoY(b, 0.62) - y) / cm(16));
        d = (cm(0.5) * (slant - 0.3) + cm(0.7) * low * (ridge(x * 1.9 + 9, y * 0.7, z * 1.9) - 0.3) + cm(0.16) * (ridge(x * 4.3 + 2, y * 3.1, z * 4.3) - 0.3)) * (1 - 0.85 * calm) * smooth((b.L.neckY - cm(2.5) - y) / cm(5));
      }
      if (seam[i]) d -= cm(0.2);
      Q[i * 3] += N[i * 3] * d; Q[i * 3 + 1] += N[i * 3 + 1] * d; Q[i * 3 + 2] += N[i * 3 + 2] * d;
    }
  }
  // Skin stays whole near a short sleeve's open end: hidden there, the arm shows holes once it hangs down.
  const hides = top.covered ? Uint8Array.from(top.covered) : undefined;
  if (hides && !cut.long) for (let f = 0; f < hides.length; f++) if (hides[f] && [...g.faceVerts.subarray(f * 4, f * 4 + 4)].some((v) => b.info[v].region === REGION.upperarm && b.info[v].t > SLEEVE - 0.3)) hides[f] = 0;
  const cloth: GPart = { mesh: body, material: m, hides, smooth: true, skinAt: looseSkin(b, body) };
  const parts: GPart[] = [cloth];
  if (inner) return parts;
  const loose = (mesh: PolyMesh | null, material = ribMat) => { if (mesh) parts.push({ mesh, material, skinAt: looseSkin(b, mesh) }); };
  const fitted = (mesh: PolyMesh | null, material = ribMat) => { if (mesh) parts.push({ mesh, material }); };
  // Cropped tops end in the cloth's own free edge (a hem band would hold it stiff); long sleeves keep their rib cuffs.
  if (cut.rib) {
    for (const s of [1, -1]) fitted(limbBand(b, REGION.lowerarm, s, cuffT + 0.035, cm(6), cm(0.4), cm(0.75), 0.02));
  }
  if (cut.neckRib) {
    // Rib collar: a flat band sewn to the neckline, lying up the base of the neck and rolled over at its inner edge.
    // It never sinks into the neck: at each angle it stays outside the skin at its own height and just above.
    const NB = 72, buckets: Vec3[][] = Array.from({ length: NB }, () => []);
    for (const q of points(b, (v) => v.region === REGION.neck || (isTrunk(v) && v.tt > 0.8))) buckets[Math.floor(((Math.atan2(q[0] - axis[0], q[2] - axis[1]) + Math.PI) / (2 * Math.PI)) * NB) % NB].push(q);
    const skinY = (r: number, a: number, y0: number) => { const j = Math.floor(((a + Math.PI) / (2 * Math.PI)) * NB); let m = Infinity; for (let d = -2; d <= 2; d++) for (const q of buckets[(j + d + NB) % NB]) if (Math.abs(Math.hypot(q[0] - axis[0], q[2] - axis[1]) - r) < cm(0.6) && q[1] > y0 - cm(0.6)) m = Math.min(m, q[1]); return m === Infinity ? y0 : Math.min(m, y0 + cm(1.3)); };
    const edge = neckLoop.map((v) => [body.positions[v * 3], body.positions[v * 3 + 1], body.positions[v * 3 + 2]] as Vec3);
    const ring = (inward: number, up: number, lift: number) => {
      const out = edge.map((q) => { const dx = q[0] - axis[0], dz = q[2] - axis[1], r0 = Math.hypot(dx, dz) || 1, r = r0 - inward; return [axis[0] + (dx / r0) * r, inward > 0 ? Math.max(q[1] + up, skinY(r, Math.atan2(dx, dz), q[1]) + lift) : q[1] + up, axis[1] + (dz / r0) * r] as Vec3; });
      // Evened out round the neck, so the band is one smooth curve.
      for (let it = 0, n = out.length; it < 6; it++) { const ys = out.map((q) => q[1]); out.forEach((q, i) => { q[1] = (ys[(i + n - 1) % n] + 2 * ys[i] + ys[(i + 1) % n]) / 4; }); }
      return out;
    };
    fitted(orientOutward(loftRings([ring(cm(-0.5), cm(-0.2), 0), ring(cm(-0.3), cm(0.3), 0), ring(cm(0.6), cm(0.5), cm(0.5)), ring(cm(1.5), cm(0.6), cm(0.55)), ring(cm(1.95), cm(0.45), cm(0.4)), ring(cm(2.0), cm(0.1), cm(0.05))], { closedAround: true, uRepeats: 70, tileV: 0.3 }), [axis[0], b.L.neckY - cm(6), axis[1]]));
  }
  if (cut.hood) {
    // The hood, down: a soft roll standing round the neck that deepens into the hood's bag lying on the upper back.
    const neckPts = points(b, (v) => v.region === REGION.neck || (isTrunk(v) && v.tt > 0.93));
    const yN = b.L.neckY - cm(1.2), base = hullRing(neckPts, { origin: [0, yN, b.L.torsoZ], normal: v3.norm([0, 1, 0.3]) }, { slab: cm(1.6), samples: 48, offset: ease * 0.55 });
    if (base) {
      let c: Vec3 = [0, 0, 0];
      for (const p of base) c = v3.add(c, v3.scale(p, 1 / base.length));
      const rings: Vec3[][] = [], A = 2.5, na = 40;
      // Profile round the roll: (out from the neckline, up), scaled by how deep the hood is in that direction.
      const profile: [number, number][] = [[0, 0], [1.4, 2.2], [3.6, 3.2], [6.2, 2.0], [7.4, -3.5], [7.0, -10], [5.2, -14.5], [2.6, -15.5], [0.6, -12], [0.2, -4]];
      for (let i = 0; i <= na; i++) {
        const a = -A + (2 * A * i) / na, back = Math.cos(a / 2) ** 2, w = 0.2 + 0.8 * back ** 1.5, end = Math.sin(Math.PI * i / na) ** 0.35;
        const d: Vec3 = [-Math.sin(a), 0, -Math.cos(a)];
        const r0 = rayRing(base, c, d) ?? cm(6), root: Vec3 = [c[0] + d[0] * r0, c[1], c[2] + d[2] * r0];
        // Height of the neckline in this direction (the plane tilts down to the front).
        let yb = c[1]; { let m2 = -2; for (const p of base) { const k = v3.dot(v3.norm([p[0] - c[0], 0, p[2] - c[2]]), d); if (k > m2) { m2 = k; yb = p[1]; } } }
        rings.push(profile.map(([out, up]) => [root[0] + d[0] * cm(out) * (0.45 + 0.55 * w) * end, yb + cm(up > 0 ? up * (0.55 + 0.45 * w) : up * w) * end, root[2] + d[2] * cm(out) * (0.45 + 0.55 * w) * end] as Vec3));
      }
      // rings run round the neck; each ring is the closed profile.
      loose(orientOutward(loftRings(rings, { closedAround: true, tileU: 0.3, tileV: 0.3 }), [c[0], c[1] - cm(4), c[2] - cm(9)]), m);
      // Drawstrings hanging from the hood's front ends.
      for (const s of [1, -1]) {
        const x = s * cm(3.6), line: Vec3[] = [];
        for (let k = 0; k <= 8; k++) { const y = b.L.neckY - cm(4) - cm(2.3) * k; line.push([x + s * cm(0.5) * Math.sin(k * 0.9), y, axis[1] + env(Math.min(y, torsoY(b, 0.78)), Math.atan2(x, 1)) + drop + cm(0.55)]); }
        loose(cord(line, cm(0.32), false, 5), ribMat);
      }
    }
  }
  if (cut.pouch) {
    // Kangaroo pouch: a panel laid on the front above the hem band, narrower at the top, its side openings cut in.
    const surf = new Surface([cloth]), w = Math.min(cm(19), sx * 0.95), y0 = hem + cm(2.5), y1 = hem + cm(17);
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
  const on = (g.jacketParts?.length ? g.jacketParts : g.topParts)?.filter((p) => /\|cloth$/.test(p.material.name));
  if (!on?.length) return [];
  // Source garment metres -> this body: scaled with the shoulders, hung from just above the base of the neck.
  const b = g.body, surf = new Surface(on), k = clamp(b.L.shoulderX / 1.95, 0.78, 1.12) * 10, top = b.L.neckY + cm(1.4), out: GPart[] = [];
  for (const spec of list) {
    const front = spec.side === 'front', material = mat(`BTR|${owner}|${spec.part}`, null, { alpha: spec.rect ? 'blend' : 'opaque', roughness: 0.9 });
    if (spec.rect && spec.u && spec.v) {
      const [x0, x1, y0, y1] = spec.rect, p = surf.patch(x0 * k, x1 * k, top + y0 * k, top + y1 * k, front, cm(0.12), 26, 30);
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
  const def: GarmentDef = { id, label: 'Artwork', slot: 'acc', patterns: ['solid'], color: '#ffffff', color2: '#000000', build: (g) => prints(owner, list, g) };
  const old = GARMENTS.findIndex((d) => d.id === id);
  if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
  garmentById.set(id, def);
}

/**
 * Sweatpants in the generator's baggy-jeans shape: the same loose leg, in plain fleece-back jersey with none of the
 * denim (no wash, no topstitching, no rivets).
 */
export const SWEATS_ID = 'btr_sweatpants';
function registerSweats() {
  const jeans = garmentById.get('baggy_jeans');
  if (!jeans || garmentById.has(SWEATS_ID)) return;
  const cut = jeans.build;
  const def: GarmentDef = { ...jeans, id: SWEATS_ID, label: 'Loose sweatpants', patterns: ['solid'], color: '#8d8f93', build: (g, st) => {
    const jersey = mat('Sweatpants', null, { color: st.color, roughness: 0.97, doubleSided: true });
    return cut(g, { ...st, pattern: 'solid' }).filter((part) => /^(Baggy jeans|Jeans legs)/.test(part.material.name)).map((part) => ({ ...part, material: jersey }));
  } };
  GARMENTS.push(def); garmentById.set(SWEATS_ID, def);
}

export function registerCuts() {
  registerSweats();
  for (const kind of Object.keys(CUTS) as Kind[]) for (const [suffix, slot, mode] of [['', 'top', 'normal'], ['@inner', 'top', 'inner'], ['@outer', 'jacket', 'outer']] as [string, Slot, 'normal' | 'inner' | 'outer'][]) {
    const id = `btr_${kind}${suffix}`;
    const def: GarmentDef = { id, label: kind, slot, patterns: ['solid'], color: '#ffffff', color2: '#000000', preserveUnderJacket: true, build: (g) => knit(kind, g, mode) };
    const old = GARMENTS.findIndex((d) => d.id === id);
    if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
    garmentById.set(id, def);
  }
}
