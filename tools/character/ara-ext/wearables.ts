/**
 * BTR wearable extension for Ara's garment registry (a source extension of src/core/garments, not an upload format).
 *
 * A BTR wearable is a real store garment that tools/wardrobe/bind-wearable.ts has bound to Ara's base mesh, the way
 * MakeHuman clothes proxies are: every garment vertex keeps three base-mesh vertices (stable across every body shape,
 * because morph targets move vertices but never renumber them), its barycentric weights and an offset in that
 * triangle's local frame. Rebuilding on any body puts the cloth back at the same distance from the skin, so the
 * garment keeps its cut and volume, and every piece (cloth, rib, hood, pouch, stitching, embroidery, print) follows
 * the same triangles and skin weights, so nothing floats when the character moves.
 */
import { garmentById, GARMENTS } from '@ara/src/core/garments/catalog';
import type { GarmentDef, GPart, Slot } from '@ara/src/core/garments/kit';
import type { Material } from '@ara/src/core/mesh';

export interface WearablePart {
  name: string;
  /** Material key; the page replaces it with the product's real material (colour, artwork, normal map). */
  material: string;
  color: string;
  vertices: number;
  triangles: number;
  /**
   * base64 of: refs Uint32[3n], bary Float32[3n], offset Float32[3n] (decimetres, world axes, from the bound skin point); for a dual part a
   * second refs/bary/offset (the trunk binding; the first is the arm's) and mix Float32[n] (the arm's share); then
   * uv Float32[2n], index Uint32[3t].
   */
  data: string;
  /** Hidden when another BTR garment covers it (e.g. a tee's hem under a hoodie never is). */
  innerOnly?: boolean;
  /** Two bindings blended by a per-vertex weight (sleeved cloth): see tools/wardrobe/bind-wearable.ts. */
  dual?: boolean;
  /** 'front' for solid cloth modelled with an inner and an outer face; 'double' for single surfaces. */
  side?: 'front' | 'double';
}
export interface WearablePack {
  format: 'btr-wearable-fit';
  version: 2;
  id: string;
  slot: 'top' | 'hat' | 'acc' | 'bottom';
  label: string;
  /** Base-mesh contract this was bound against; refused if it differs. */
  body: { generator: string; data: string; vertexCount: number };
  /** Upper-arm direction (unit, per side: '1' left, '-1' right) of the body the cloth was bound on. */
  arms?: Record<string, [number, number, number]>;
  /** base64 Uint32 list of base faces this garment hides (skin it fully covers). */
  hides: string;
  hidesHair?: boolean;
  headwear?: boolean;
  parts: WearablePart[];
}

/** Build counters, for checks: vertices lifted over the trousers, worn points seen. */
export const wearableStats = { raised: 0, worn: 0, vertices: 0 };
type Bound = { refs: Uint32Array; bary: Float32Array; off: Float32Array };
const decoded = new Map<string, { parts: { part: WearablePart; refs: Uint32Array; bary: Float32Array; off: Float32Array; second?: Bound; mix?: Float32Array; uv: Float32Array; index: Uint32Array; deg: Uint32Array; nbr: Uint32Array }[]; hides: Uint32Array; pack: WearablePack }>();
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export const wearableLoaded = (id: string) => decoded.has(id);

export function registerWearable(pack: WearablePack) {
  if (pack.format !== 'btr-wearable-fit' || pack.version !== 2) throw Error(`Unsupported wearable ${pack.id}.`);
  const parts = pack.parts.map((part) => {
    const raw = bytes(part.data), n = part.vertices, t = part.triangles, buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    let at = 0;
    const take = <A>(C: new (b: ArrayBuffer, o: number, l: number) => A, len: number, size: number) => { const a = new C(buf, at, len); at += len * size; return a; };
    const refs = take(Uint32Array, n * 3, 4), bary = take(Float32Array, n * 3, 4), off = take(Float32Array, n * 3, 4);
    const second = part.dual ? { refs: take(Uint32Array, n * 3, 4), bary: take(Float32Array, n * 3, 4), off: take(Float32Array, n * 3, 4) } : undefined, mix = part.dual ? take(Float32Array, n, 4) : undefined;
    const uv = take(Float32Array, n * 2, 4), index = take(Uint32Array, t * 3, 4);
    if (at !== buf.byteLength) throw Error(`Wearable ${pack.id} is damaged.`);
    // Vertex neighbours (CSR), for smoothing the lift that keeps cloth outside skin and trousers.
    const deg = new Uint32Array(n + 1); for (let e = 0; e < index.length; e += 3) for (let q = 0; q < 3; q++) { deg[index[e + q] + 1] += 2; }
    for (let v = 0; v < n; v++) deg[v + 1] += deg[v];
    const nbr = new Uint32Array(deg[n]), fill = new Uint32Array(n);
    for (let e = 0; e < index.length; e += 3) for (let q = 0; q < 3; q++) { const a = index[e + q], b = index[e + (q + 1) % 3], c = index[e + (q + 2) % 3]; nbr[deg[a] + fill[a]++] = b; nbr[deg[a] + fill[a]++] = c; }
    return { part, refs, bary, off, second, mix, uv, index, deg, nbr };
  });
  const h = bytes(pack.hides);
  decoded.set(pack.id, { parts, hides: new Uint32Array(h.buffer, h.byteOffset, h.byteLength / 4), pack });
  // A top is registered three ways: on its own, as the outer layer over another top (Ara's jacket slot), and as the
  // inner layer under one, pulled in close to the body so it can never show through the outer garment.
  const ids: [string, Slot, Mode][] = pack.slot === 'top' ? [[pack.id, 'top', 'normal'], [`${pack.id}@inner`, 'top', 'inner'], [`${pack.id}@outer`, 'jacket', 'normal']] : [[pack.id, pack.slot as Slot, 'normal']];
  for (const [id, slot, mode] of ids) {
    // preserveUnderJacket: layering is handled by the inner variant, not by Ara's cut for open jackets.
    const def: GarmentDef = { id, label: pack.label, slot, patterns: ['solid'], color: '#ffffff', color2: '#000000', preserveUnderJacket: true, build: (g) => build(pack.id, g.body.coords, g.faceVerts.length / 4, mode, pack.slot === 'top' || pack.slot === 'acc' ? g.worn : undefined, (n) => g.body.joint(n)) };
    const old = GARMENTS.findIndex((d) => d.id === id);
    if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
    garmentById.set(id, def);
  }
}
type Mode = 'normal' | 'inner';
/** Under an outer layer the inner top sits at most this far from the skin (decimetres). */
const INNER_CAP = 0.06;

function build(id: string, C: Float32Array, faceCount: number, mode: Mode, worn: [number, number, number][] | undefined, joint: (name: string) => [number, number, number]): GPart[] {
  const w = decoded.get(id)!;
  // Per side, the rotation from the arm direction the cloth was bound on to this body's arm direction (Rodrigues).
  const armTurn: Record<number, number[] | null> = { 1: null, [-1]: null };
  for (const [name, side] of [['L', 1], ['R', -1]] as const) {
    const u0 = w.pack.arms?.[String(side)]; if (!u0) continue;
    const a = joint(`upperarm01.${name}____head`), b = joint(`lowerarm01.${name}____head`), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, u1 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
    const kx = u0[1] * u1[2] - u0[2] * u1[1], ky = u0[2] * u1[0] - u0[0] * u1[2], kz = u0[0] * u1[1] - u0[1] * u1[0], c = u0[0] * u1[0] + u0[1] * u1[1] + u0[2] * u1[2], f = 1 / (1 + c);
    armTurn[side] = [c + kx * kx * f, kx * ky * f - kz, kx * kz * f + ky, ky * kx * f + kz, c + ky * ky * f, ky * kz * f - kx, kz * kx * f - ky, kz * ky * f + kx, c + kz * kz * f];
  }
  // Tops rest over the trousers already built (Ara builds bottoms first and records their points in g.worn): where a
  // waistband stands off the skin, the cloth above it is held at least 4 mm outside it.
  const CELL = 0.3, wg = new Map<string, [number, number, number][]>();
  wearableStats.worn = worn?.length ?? 0;
  if (worn && mode === 'normal') for (const q of worn) { const k = `${Math.floor(q[0] / CELL)},${Math.floor(q[1] / CELL)},${Math.floor(q[2] / CELL)}`; let l = wg.get(k); if (!l) wg.set(k, (l = [])); l.push(q); }
  const outside = (sx: number, sy: number, sz: number, nx: number, ny: number, nz: number) => {
    let h = -1; const cx = Math.floor(sx / CELL), cy = Math.floor(sy / CELL), cz = Math.floor(sz / CELL);
    for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) for (let c = -2; c <= 2; c++) for (const q of wg.get(`${cx + a},${cy + b},${cz + c}`) ?? []) {
      const dx = q[0] - sx, dy = q[1] - sy, dz = q[2] - sz, along = dx * nx + dy * ny + dz * nz; if (along <= 0 || along > 1.5) continue;
      const lat = Math.hypot(dx - along * nx, dy - along * ny, dz - along * nz); if (lat < 0.6 && along > h) h = along; }
    return h;
  };
  const hides = new Uint8Array(faceCount);
  for (const f of w.hides) if (f < faceCount) hides[f] = 1;
  /** Tops hang this far outside the trousers under them (decimetres), so a moving thigh does not come through a hem. */
  const OVER = 0.1;
  /** Cloth stays at least this far outside the skin it is bound to (decimetres), whatever the body or the blend. */
  const CLEAR = w.pack.slot === 'top' ? 0.07 : 0.02;
  return w.parts.map(({ part, refs, bary, off, second, mix, uv, index, deg, nbr }, k) => {
    const n = part.vertices, P = new Float32Array(n * 3), at = new Float32Array(n * 3), at2 = second ? new Float32Array(n * 3) : undefined;
    // One binding rebuilt on this body: the skin point under the vertex (out[0..2]), the vertex (out[3..5]) and the
    // skin normal there (out[6..8]).
    const out = new Float64Array(9);
    // `arm`: this binding is to the arm, so its offset turns with the wearer's arm.
    const place = (b: Bound, i: number, arm: boolean) => {
      const a = b.refs[i * 3] * 3, bb = b.refs[i * 3 + 1] * 3, c = b.refs[i * 3 + 2] * 3;
      const wa = b.bary[i * 3], wb = b.bary[i * 3 + 1], wc = b.bary[i * 3 + 2];
      const sx = wa * C[a] + wb * C[bb] + wc * C[c], sy = wa * C[a + 1] + wb * C[bb + 1] + wc * C[c + 1], sz = wa * C[a + 2] + wb * C[bb + 2] + wc * C[c + 2];
      let o0 = b.off[i * 3], o1 = b.off[i * 3 + 1], o2 = b.off[i * 3 + 2];
      const R = arm ? armTurn[sx >= 0 ? 1 : -1] : null;
      if (R) { const x = R[0] * o0 + R[1] * o1 + R[2] * o2, y = R[3] * o0 + R[4] * o1 + R[5] * o2, z = R[6] * o0 + R[7] * o1 + R[8] * o2; o0 = x; o1 = y; o2 = z; }
      const len = Math.hypot(o0, o1, o2);
      if (mode === 'inner' && len > INNER_CAP) { const s = INNER_CAP / len; o0 *= s; o1 *= s; o2 *= s; }
      const ux = C[bb] - C[a], uy = C[bb + 1] - C[a + 1], uz = C[bb + 2] - C[a + 2], vx = C[c] - C[a], vy = C[c + 1] - C[a + 1], vz = C[c + 2] - C[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1;
      out[0] = sx; out[1] = sy; out[2] = sz; out[3] = sx + o0; out[4] = sy + o1; out[5] = sz + o2; out[6] = nx / nl; out[7] = ny / nl; out[8] = nz / nl;
    };
    // Per vertex: how much further out it must go (need) and the direction (dir), to clear the skin under it and, for
    // the share bound to the trunk, the trousers. The need is spread to neighbours so the cloth bulges, never spikes.
    const need = new Float32Array(n), dir = new Float32Array(n * 3);
    const require = (i: number, px: number, py: number, pz: number, rest: boolean, weight: number) => {
      const sx = out[0], sy = out[1], sz = out[2], nx = out[6], ny = out[7], nz = out[8], along = (px - sx) * nx + (py - sy) * ny + (pz - sz) * nz;
      let want = mode === 'inner' ? 0.02 : CLEAR;
      if (rest && wg.size) { const h = outside(sx, sy, sz, nx, ny, nz); if (h > 0) want = Math.max(want, h + OVER); }
      const r = (want - along) * Math.min(1, weight * 2);
      if (r > need[i]) { need[i] = r; dir[i * 3] = nx; dir[i * 3 + 1] = ny; dir[i * 3 + 2] = nz; }
      else if (!need[i] && weight >= 0.5) { dir[i * 3] = nx; dir[i * 3 + 1] = ny; dir[i * 3 + 2] = nz; }
    };
    for (let i = 0; i < n; i++) {
      const m = mix ? mix[i] : 1;
      place({ refs, bary, off }, i, !!second);
      const ax = out[0], ay = out[1], az = out[2], px = out[3], py = out[4], pz = out[5], anx = out[6], any = out[7], anz = out[8];
      at[i * 3] = ax; at[i * 3 + 1] = ay; at[i * 3 + 2] = az;
      if (second && at2) {
        place(second, i, false); at2[i * 3] = out[0]; at2[i * 3 + 1] = out[1]; at2[i * 3 + 2] = out[2];
        const x = m * px + (1 - m) * out[3], y = m * py + (1 - m) * out[4], z = m * pz + (1 - m) * out[5]; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
        if (1 - m > 0.15) require(i, x, y, z, true, 1 - m);
        if (m > 0.15) { out[0] = ax; out[1] = ay; out[2] = az; out[6] = anx; out[7] = any; out[8] = anz; require(i, x, y, z, false, m); }
      } else { P[i * 3] = px; P[i * 3 + 1] = py; P[i * 3 + 2] = pz; require(i, px, py, pz, w.pack.slot !== 'hat', 1); }
      wearableStats.vertices++;
    }
    // Spread the need outwards (so a raised patch has a skirt), then even it out (so the surface stays smooth), and
    // even out the directions too: cloth moves as a sheet, not vertex by vertex.
    const avgOf = (src: Float32Array, i: number, stride: number, o: number) => { const a = deg[i], b = deg[i + 1]; if (a === b) return src[i * stride + o]; let sum = 0; for (let e = a; e < b; e++) sum += src[nbr[e] * stride + o]; return sum / (b - a); };
    if (need.some((x) => x > 0)) {
      for (let pass = 0; pass < 8; pass++) { const next = new Float32Array(need); for (let i = 0; i < n; i++) { const v = avgOf(need, i, 1, 0) * 0.92; if (v > next[i]) next[i] = v; } need.set(next); }
      for (let pass = 0; pass < 12; pass++) { const next = new Float32Array(n), nd = new Float32Array(n * 3); for (let i = 0; i < n; i++) { next[i] = 0.5 * need[i] + 0.5 * avgOf(need, i, 1, 0); for (let d = 0; d < 3; d++) nd[i * 3 + d] = 0.5 * dir[i * 3 + d] + 0.5 * avgOf(dir, i, 3, d); } need.set(next); dir.set(nd); }
      for (let i = 0; i < n; i++) { const l = Math.hypot(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]); if (l > 1e-6) { dir[i * 3] /= l; dir[i * 3 + 1] /= l; dir[i * 3 + 2] /= l; } }
    }
    for (let i = 0; i < n; i++) if (need[i] > 0) { P[i * 3] += dir[i * 3] * need[i]; P[i * 3 + 1] += dir[i * 3 + 1] * need[i]; P[i * 3 + 2] += dir[i * 3 + 2] * need[i]; wearableStats.raised++; }
    const material: Material = { name: `BTR|${part.material}`, color: part.color, roughness: 0.9, metalness: 0, alpha: 'opaque', doubleSided: part.side !== 'front' };
    // The first (main cloth) part hides the skin it covers; trims, prints and stitching sit on it.
    // Skin weights are looked up at the skin point under each vertex (its bound triangle), so the cloth bends exactly as
    // the skin under it does, and a loose hem follows the hips, never a hand that happens to hang near it. A dual part
    // mixes the arm's and the trunk's weights by the same share as its position.
    const skin = second && at2 && mix ? { skinMix: [{ at, amount: mix }, { at: at2, amount: mix.map((x) => 1 - x) }] } : { skinAt: at };
    return { mesh: { positions: P, faceSizes: new Uint8Array(index.length / 3).fill(3), faceVerts: index, faceUVs: index, uvs: uv }, material, ...skin, hides: k === 0 ? hides : undefined, hidesHair: w.pack.hidesHair, headwear: w.pack.headwear };
  });
}
