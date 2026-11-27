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
  /** base64 of: refs Uint32[3n], bary Float32[3n], offset Float32[3n] (decimetres, triangle frame), uv Float32[2n], index Uint32[3t] */
  data: string;
  /** Hidden when another BTR garment covers it (e.g. a tee's hem under a hoodie never is). */
  innerOnly?: boolean;
  /** 'front' for solid cloth modelled with an inner and an outer face; 'double' for single surfaces. */
  side?: 'front' | 'double';
}
export interface WearablePack {
  format: 'btr-wearable-fit';
  version: 1;
  id: string;
  slot: 'top' | 'hat' | 'acc' | 'bottom';
  label: string;
  /** Base-mesh contract this was bound against; refused if it differs. */
  body: { generator: string; data: string; vertexCount: number };
  /** base64 Uint32 list of base faces this garment hides (skin it fully covers). */
  hides: string;
  hidesHair?: boolean;
  headwear?: boolean;
  parts: WearablePart[];
}

/** Build counters, for checks: vertices lifted over the trousers, worn points seen. */
export const wearableStats = { raised: 0, worn: 0, vertices: 0 };
const decoded = new Map<string, { parts: { part: WearablePart; refs: Uint32Array; bary: Float32Array; off: Float32Array; uv: Float32Array; index: Uint32Array }[]; hides: Uint32Array; pack: WearablePack }>();
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export const wearableLoaded = (id: string) => decoded.has(id);

export function registerWearable(pack: WearablePack) {
  if (pack.format !== 'btr-wearable-fit' || pack.version !== 1) throw Error(`Unsupported wearable ${pack.id}.`);
  const parts = pack.parts.map((part) => {
    const raw = bytes(part.data), n = part.vertices, t = part.triangles, buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    let at = 0;
    const take = <A>(C: new (b: ArrayBuffer, o: number, l: number) => A, len: number, size: number) => { const a = new C(buf, at, len); at += len * size; return a; };
    const refs = take(Uint32Array, n * 3, 4), bary = take(Float32Array, n * 3, 4), off = take(Float32Array, n * 3, 4), uv = take(Float32Array, n * 2, 4), index = take(Uint32Array, t * 3, 4);
    if (at !== buf.byteLength) throw Error(`Wearable ${pack.id} is damaged.`);
    return { part, refs, bary, off, uv, index };
  });
  const h = bytes(pack.hides);
  decoded.set(pack.id, { parts, hides: new Uint32Array(h.buffer, h.byteOffset, h.byteLength / 4), pack });
  // A top is registered three ways: on its own, as the outer layer over another top (Ara's jacket slot), and as the
  // inner layer under one, pulled in close to the body so it can never show through the outer garment.
  const ids: [string, Slot, Mode][] = pack.slot === 'top' ? [[pack.id, 'top', 'normal'], [`${pack.id}@inner`, 'top', 'inner'], [`${pack.id}@outer`, 'jacket', 'normal']] : [[pack.id, pack.slot as Slot, 'normal']];
  for (const [id, slot, mode] of ids) {
    // preserveUnderJacket: layering is handled by the inner variant, not by Ara's cut for open jackets.
    const def: GarmentDef = { id, label: pack.label, slot, patterns: ['solid'], color: '#ffffff', color2: '#000000', preserveUnderJacket: true, build: (g) => build(pack.id, g.body.coords, g.faceVerts.length / 4, mode, pack.slot === 'top' ? g.worn : undefined) };
    const old = GARMENTS.findIndex((d) => d.id === id);
    if (old >= 0) GARMENTS.splice(old, 1, def); else GARMENTS.push(def);
    garmentById.set(id, def);
  }
}
type Mode = 'normal' | 'inner';
/** Under an outer layer the inner top sits at most this far from the skin (decimetres). */
const INNER_CAP = 0.06;

function build(id: string, C: Float32Array, faceCount: number, mode: Mode, worn?: [number, number, number][]): GPart[] {
  const w = decoded.get(id)!;
  // Tops rest over the trousers already built (Ara builds bottoms first and records their points in g.worn): where a
  // waistband stands off the skin, the cloth above it is held at least 4 mm outside it.
  const CELL = 0.3, wg = new Map<string, [number, number, number][]>();
  wearableStats.worn = worn?.length ?? 0;
  if (worn && mode === 'normal') for (const q of worn) { const k = `${Math.floor(q[0] / CELL)},${Math.floor(q[1] / CELL)},${Math.floor(q[2] / CELL)}`; let l = wg.get(k); if (!l) wg.set(k, (l = [])); l.push(q); }
  const outside = (sx: number, sy: number, sz: number, nx: number, ny: number, nz: number) => {
    let h = -1; const cx = Math.floor(sx / CELL), cy = Math.floor(sy / CELL), cz = Math.floor(sz / CELL);
    for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) for (let c = -2; c <= 2; c++) for (const q of wg.get(`${cx + a},${cy + b},${cz + c}`) ?? []) {
      const dx = q[0] - sx, dy = q[1] - sy, dz = q[2] - sz, along = dx * nx + dy * ny + dz * nz; if (along <= 0 || along > 1.5) continue;
      const lat = Math.hypot(dx - along * nx, dy - along * ny, dz - along * nz); if (lat < 0.45 && along > h) h = along; }
    return h;
  };
  const hides = new Uint8Array(faceCount);
  for (const f of w.hides) if (f < faceCount) hides[f] = 1;
  return w.parts.map(({ part, refs, bary, off, uv, index }, k) => {
    const n = part.vertices, P = new Float32Array(n * 3), at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = refs[i * 3] * 3, b = refs[i * 3 + 1] * 3, c = refs[i * 3 + 2] * 3;
      // The triangle's frame on this body: e1 along its first edge, n its normal, e2 completing it.
      const ux = C[b] - C[a], uy = C[b + 1] - C[a + 1], uz = C[b + 2] - C[a + 2], vx = C[c] - C[a], vy = C[c + 1] - C[a + 1], vz = C[c + 2] - C[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1, ul = Math.hypot(ux, uy, uz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const e1x = ux / ul, e1y = uy / ul, e1z = uz / ul, e2x = ny * e1z - nz * e1y, e2y = nz * e1x - nx * e1z, e2z = nx * e1y - ny * e1x;
      let o0 = off[i * 3], o1 = off[i * 3 + 1], o2 = off[i * 3 + 2]; const wa = bary[i * 3], wb = bary[i * 3 + 1], wc = bary[i * 3 + 2];
      if (mode === 'inner' && o2 > INNER_CAP) { const k = INNER_CAP / o2; o0 *= k; o1 *= k; o2 = INNER_CAP; }
      if (wg.size) { const sx = wa * C[a] + wb * C[b] + wc * C[c], sy = wa * C[a + 1] + wb * C[b + 1] + wc * C[c + 1], sz = wa * C[a + 2] + wb * C[b + 2] + wc * C[c + 2], h = outside(sx, sy, sz, nx, ny, nz); if (h > 0 && o2 < h + 0.05) { o2 = h + 0.05; wearableStats.raised++; } }
      wearableStats.vertices++;
      for (let d = 0; d < 3; d++) P[i * 3 + d] = at[i * 3 + d] = wa * C[a + d] + wb * C[b + d] + wc * C[c + d];
      P[i * 3] += o0 * e1x + o1 * e2x + o2 * nx; P[i * 3 + 1] += o0 * e1y + o1 * e2y + o2 * ny; P[i * 3 + 2] += o0 * e1z + o1 * e2z + o2 * nz;
    }
    const material: Material = { name: `BTR|${part.material}`, color: part.color, roughness: 0.9, metalness: 0, alpha: 'opaque', doubleSided: part.side !== 'front' };
    // The first (main cloth) part hides the skin it covers; trims, prints and stitching sit on it.
    // Skin weights are looked up at the skin point under each vertex (its bound triangle), so the cloth bends exactly as
    // the skin under it does, and a loose hem follows the hips, never a hand that happens to hang near it.
    return { mesh: { positions: P, faceSizes: new Uint8Array(index.length / 3).fill(3), faceVerts: index, faceUVs: index, uvs: uv }, material, skinAt: at, hides: k === 0 && mode === 'normal' ? hides : k === 0 ? hides : undefined, hidesHair: w.pack.hidesHair, headwear: w.pack.headwear };
  });
}
