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
interface Cut { long: boolean; ease: number; hem: number; rib: boolean; neckRib: boolean; hood: boolean; pouch: boolean }
const CUTS: Record<Kind, Cut> = {
  tee: { long: false, ease: cm(1.6), hem: 0.3, rib: false, neckRib: true, hood: false, pouch: false },
  crewneck: { long: true, ease: cm(1.9), hem: 0.1, rib: true, neckRib: true, hood: false, pouch: false },
  hoodie: { long: true, ease: cm(2.2), hem: 0.12, rib: true, neckRib: false, hood: true, pouch: true },
};
const legY = (b: Body, f: number) => b.L.hipY - (b.L.hipY - knee(b)) * f;
const smooth = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

function drapeEnvelope(b: Body, src: Vec3[], yStart: number, yEnd: number, c: [number, number]) {
  const N = 96, step = cm(1), rows: Float32Array[] = [], cum = new Float32Array(N);
  for (let k = 0, y = yStart; y >= yEnd - step; k++, y = yStart - k * step) {
    const ring = hullRing(src, hplane(b, y), { slab: cm(1.2), samples: 96, offset: 0 });
    if (ring) for (let j = 0; j < N; j++) { const a = -Math.PI + (2 * Math.PI * j) / N, r = rayRing(ring, [c[0], y, c[1]], [Math.sin(a), 0, Math.cos(a)]); if (r !== null) cum[j] = Math.max(cum[j], r); }
    rows.push(cum.slice());
  }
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
  const neck = (v: VInfo) => (v.ax / ((cut.hood ? 0.42 : 0.38) * sx)) ** 2 + ((1.02 - v.tt) / (Math.abs(v.tth) > Math.PI / 2 ? 0.035 : cut.hood ? 0.1 : 0.08)) ** 2 < 1;
  const yJoin = torsoY(b, 0.16), hem = legY(b, cut.hem), cuffT = 0.9;
  const top = shell(g, {
    covers: (v, p) => ((isUpper(v) && p[1] > yJoin) || (v.region === REGION.upperarm && (cut.long || v.t < 0.82)) || (cut.long && v.region === REGION.lowerarm && v.t < cuffT)) && !neck(v),
    offset: (v) => {
      if (inner) return ease;
      if (v.region === REGION.upperarm) return cut.long ? ease + cm(0.4) : ease + cm(1.6) + cm(3.4) * clamp(v.t / 0.82, 0, 1);
      // A long sleeve stays full to the wrist, then gathers into the cuff.
      if (v.region === REGION.lowerarm) return ease + cm(0.4) + cm(0.5) * Math.sin(Math.PI * clamp(v.t / cuffT, 0, 1)) - (ease - cm(0.2)) * smooth((v.t - cuffT * 0.72) / (cuffT * 0.28));
      return ease;
    },
    tile: 0.3, relax: 6, noRim: true,
  });
  if (!top?.mesh.ref) return [];
  const drop = ease + cm(0.4) + (g.layered.bottom ? cm(2.4) : 0);
  const axis: [number, number] = [0, b.L.torsoZ];
  const env = drapeEnvelope(b, dressPts(b), torsoY(b, 0.78), hem, axis);
  const yFrom = torsoY(b, 0.97), yEase = torsoY(b, 0.7);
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
  // The lowest open edge is the waist: the cloth carries on straight down from it to the hem.
  const loops = boundaryLoops(top.mesh), avgY = (l: number[]) => l.reduce((s2, v) => s2 + P[v * 3 + 1], 0) / l.length;
  const waist = loops.reduce((a, l) => (avgY(l) < avgY(a) ? l : a));
  const angle = (v: number) => Math.atan2(P[v * 3] - axis[0], P[v * 3 + 2] - axis[1]);
  waist.sort((a, c) => angle(a) - angle(c));
  const n0 = P.length / 3, Wn = waist.length, R = Math.max(6, Math.ceil((avgY(waist) - hem) / cm(1.5)));
  const pos = Array.from(P), uvs = Array.from(top.mesh.uvs), fv = Array.from(top.mesh.faceVerts), fu = Array.from(top.mesh.faceUVs), sizes = Array.from(top.mesh.faceSizes), refs = Array.from(top.mesh.ref), uvBase = uvs.length / 2;
  const hemRing: Vec3[] = [];
  for (let i = 1; i <= R; i++) {
    const t = i / R;
    for (const v of waist) {
      const a = angle(v), y0 = P[v * 3 + 1], y = y0 + (hem - y0) * t;
      // A rib hem gathers the cloth: it blouses out above the band and draws in at it.
      const gather = cut.rib && !inner ? cm(0.5) * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (t < 0.87 ? 1 : 0) - cm(1.6) * smooth((t - 0.7) / 0.3) : 0;
      const r = Math.max(env(y, a) + (inner ? ease : cm(0.9)), env(y, a) + drop + cm(0.5) * t * Math.sin(a * 7 + 0.4) * (cut.rib ? 1 - t : 1) + gather);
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
  const yLoose = torsoY(b, 0.55);
  for (let i = 0; i < n0; i++) if (refs[i] >= 0 && isTrunk(b.info[refs[i]]) && pos[i * 3 + 1] < yLoose) refs[i] = -1;
  const body: PolyMesh = { positions: Float32Array.from(pos), uvs: Float32Array.from(uvs), faceVerts: Uint32Array.from(fv), faceUVs: Uint32Array.from(fu), faceSizes: Uint8Array.from(sizes), ref: Int32Array.from(refs) };
  // Folds: cloth is never smooth. Compression rings gather at the elbows of a long sleeve, soft drag lines run
  // from the underarms and across the waist, and the hanging cloth ripples; the chest (where artwork sits) stays calm.
  if (!inner) {
    const N = vertexNormals(body), Q = body.positions, src = top.mesh.ref, chestTop = b.L.neckY - cm(6), chestBot = torsoY(b, 0.42);
    const ridge = (x: number, y: number, z: number) => { const n = noise3(x, y, z); return (1 - Math.abs(2 * n - 1)) ** 2; };
    for (let i = 0; i < Q.length / 3; i++) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], v = i < n0 && src[i] >= 0 ? b.info[src[i]] : null;
      let d = 0;
      if (v && (v.region === REGION.upperarm || v.region === REGION.lowerarm)) {
        const along = v.region === REGION.upperarm ? v.t : 1 + v.t;
        if (cut.long) d = cm(0.6) * Math.exp(-(((along - 1.02) / 0.3) ** 2)) * Math.sin(along * 34 + noise3(x * 2, y * 2, z * 2) * 5) + cm(0.2) * smooth((along - 1.45) / 0.3) * Math.sin(along * 40 + v.theta * 1.5);
        else d = cm(0.18) * (ridge(x * 1.6 + 5, y * 2.6, z * 1.6) - 0.3);
      } else {
        const calm = z > b.L.torsoZ ? smooth((y - chestBot) / cm(6)) * smooth((chestTop - y) / cm(5)) * smooth((b.L.shoulderX * 0.85 - Math.abs(x)) / cm(4)) : 0;
        // Drag lines slant from the underarm towards the opposite hip; ripples deepen towards the hem.
        const slant = ridge(x * 0.9 + 3, (y + Math.abs(x) * 0.55) * 2.4, z * 0.9), low = smooth((torsoY(b, 0.55) - y) / cm(22));
        d = (cm(0.42) * (slant - 0.3) + cm(0.45) * low * (ridge(x * 1.9 + 9, y * 0.9, z * 1.9) - 0.3)) * (1 - 0.85 * calm);
      }
      Q[i * 3] += N[i * 3] * d; Q[i * 3 + 1] += N[i * 3 + 1] * d; Q[i * 3 + 2] += N[i * 3 + 2] * d;
    }
  }
  const cloth: GPart = { mesh: body, material: m, hides: top.covered, smooth: true, skinAt: looseSkin(b, body) };
  const parts: GPart[] = [cloth];
  if (inner) return parts;
  const loose = (mesh: PolyMesh | null, material = ribMat) => { if (mesh) parts.push({ mesh, material, skinAt: looseSkin(b, mesh) }); };
  const fitted = (mesh: PolyMesh | null, material = ribMat) => { if (mesh) parts.push({ mesh, material }); };
  // Turned hems with a double row of stitching: round the bottom of a tee and round every open sleeve end.
  const stitchMat = mat(name('stitch'), null, { color: '#cfcabf', roughness: 0.8 });
  if (!cut.rib && hemRing.length > 8) {
    const c: Vec3 = [axis[0], hem, axis[1]], ring = (dy: number, out: number) => hemRing.map((p) => { const d = v3.norm([p[0] - c[0], 0, p[2] - c[2]]); return [p[0] + d[0] * out, hem + dy, p[2] + d[2] * out] as Vec3; });
    loose(orientOutward(loftRings([ring(cm(-0.05), cm(-0.05)), ring(cm(-0.08), cm(0.16)), ring(cm(2.3), cm(0.16)), ring(cm(2.4), cm(0.02))], { closedAround: true, tileU: 0.3, tileV: 0.3 }), c), m);
    for (const dy of [1.75, 2.15]) loose(cord(ring(cm(dy), cm(0.2)), cm(0.055), true, 4), stitchMat);
  }
  if (!cut.long) for (const loop of loops) {
    if (loop === waist || loop.length < 8) continue;
    const info = loop.map((v) => (top.mesh.ref![v] >= 0 ? b.info[top.mesh.ref![v]] : null));
    if (!info.every((v) => v && v.region === REGION.upperarm)) continue;
    const s = info[0]!.side, [a0, a1] = b.axis(REGION.upperarm, s), ax = v3.norm(v3.sub(a1, a0));
    const at = (v: number): Vec3 => [body.positions[v * 3], body.positions[v * 3 + 1], body.positions[v * 3 + 2]];
    let c: Vec3 = [0, 0, 0];
    for (const v of loop) c = v3.add(c, v3.scale(at(v), 1 / loop.length));
    const u = v3.norm(v3.cross(ax, [0, 0, 1])), w = v3.cross(ax, u);
    const ordered = [...loop].sort((p, q) => Math.atan2(v3.dot(v3.sub(at(p), c), w), v3.dot(v3.sub(at(p), c), u)) - Math.atan2(v3.dot(v3.sub(at(q), c), w), v3.dot(v3.sub(at(q), c), u))).map(at);
    const ring = (up: number, out: number, k = 1) => ordered.map((p) => { const r = v3.sub(p, c), rad = v3.sub(r, v3.scale(ax, v3.dot(r, ax))), l = v3.len(rad) || 1; return v3.add(v3.madd(v3.add(c, v3.scale(r, k)), ax, -up), v3.scale(rad, out / l)); });
    fitted(orientOutward(loftRings([ring(cm(-0.05), cm(-0.05)), ring(cm(-0.08), cm(0.16)), ring(cm(2.1), cm(0.16), 0.965), ring(cm(2.2), cm(0.02), 0.96)], { closedAround: true, tileU: 0.3, tileV: 0.3 }), c), m);
    for (const up of [1.6, 1.95]) fitted(cord(ring(cm(up), cm(0.2), 0.968), cm(0.055), true, 4), stitchMat);
  }
  // Rib hem band, on the cloth's own hem; rib cuffs at the wrists.
  if (cut.rib && hemRing.length > 8) {
    const c: Vec3 = [axis[0], hem, axis[1]], ring = (dy: number, out: number) => hemRing.map((p) => { const d = v3.norm([p[0] - c[0], 0, p[2] - c[2]]); return [p[0] + d[0] * out, hem + dy, p[2] + d[2] * out] as Vec3; });
    loose(orientOutward(loftRings([ring(cm(0.4), cm(-0.1)), ring(cm(0.5), cm(0.4)), ring(cm(-2.6), cm(0.45)), ring(cm(-5.4), cm(0.3)), ring(cm(-5.6), cm(-0.2))], { closedAround: true, uRepeats: 60, tileV: 0.3 }), c));
    for (const s of [1, -1]) fitted(limbBand(b, REGION.lowerarm, s, cuffT + 0.035, cm(6), cm(0.4), cm(0.75), 0.02));
  }
  if (cut.neckRib) {
    const neckPts = points(b, (v) => v.region === REGION.neck || (isTrunk(v) && v.tt > 0.9));
    fitted(solidBand(neckPts, { origin: [0, b.L.neckY - cm(1.6), b.L.torsoZ], normal: v3.norm([0, 1, 0.3]) }, cm(2), cm(0.35), ease * 0.6, { samples: 64, slab: cm(1.2), uRepeats: 40 }));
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
    const surf = new Surface([cloth]), w = Math.min(cm(19), sx * 0.95), y0 = hem + cm(3.5), y1 = hem + cm(24);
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
export interface PrintSpec { part: string; side: 'front' | 'back'; rect?: [number, number, number, number]; u?: [number, number, number]; v?: [number, number, number]; flat?: string; mesh?: { xy: Float32Array; index: Uint32Array } }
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
      for (let i = 0; i < uv.length / 2; i++) { const x = P[i * 3] / k, y = (P[i * 3 + 1] - top) / k; uv[i * 2] = spec.u[0] * x + spec.u[1] * y + spec.u[2]; uv[i * 2 + 1] = 1 - (spec.v[0] * x + spec.v[1] * y + spec.v[2]); }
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

export function registerCuts() {
  for (const kind of Object.keys(CUTS) as Kind[]) for (const [suffix, slot, mode] of [['', 'top', 'normal'], ['@inner', 'top', 'inner'], ['@outer', 'jacket', 'outer']] as [string, Slot, 'normal' | 'inner' | 'outer'][]) {
    const id = `btr_${kind}${suffix}`;
    const def: GarmentDef = { id, label: kind, slot, patterns: ['solid'], color: '#ffffff', color2: '#000000', preserveUnderJacket: true, build: (g) => knit(kind, g, mode) };
    const old = GARMENTS.findIndex((d) => d.id === id);
    if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
    garmentById.set(id, def);
  }
}
