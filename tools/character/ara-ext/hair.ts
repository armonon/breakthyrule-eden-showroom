/**
 * BreakThyRule wild hairstyles, built on the head as worn pieces (Ara's accessory slot), so they need no change to the
 * generator: a cloud afro, twin puffs, a high top, liberty spikes, a fan mohawk, spiked-out hair, bantu knots and a
 * fountain of locs. Each is grown from the character's own scalp, follows the head rigidly and takes the hair colour.
 */
import type { PolyMesh } from '@ara/src/core/geometry';
import type { Vec3 } from '@ara/src/core/math';
import { cm, noise3, REGION, type Body } from '@ara/src/core/garments/body';
import { garmentById, GARMENTS } from '@ara/src/core/garments/catalog';
import { hplane, isTrunk, mat, points, type GarmentDef, type GCtx, type GPart } from '@ara/src/core/garments/kit';
import { cord, hullRing, loftRings, merge, orientOutward, rayRing, v3 } from '@ara/src/core/garments/ring';
import { render, type TexOut } from '@ara/src/core/garments/textures';
import { scalpMask } from '@ara/src/core/looks/hair';
import { braidTexture, spikeTexture } from '@ara/src/core/looks/textures';

export const WILD_HAIR = ['afro', 'puffs', 'hightop', 'spikes', 'fan', 'anime', 'bantu', 'fountain',
  'sleek', 'rapunzel', 'bob', 'pony', 'twintails', 'emo', 'topknot', 'waves', 'ringlets', 'mane', 'coils', 'curlytop', 'frohawk', 'locs', 'crop', 'textured', 'swept', 'layered', 'lob'] as const;
export type WildHair = (typeof WILD_HAIR)[number];
export const wildHairId = (style: string) => `btr_hair_${style}`;

/** The unmorphed body (the worker sets it once): the hairline is defined on it. */
let baseCoords: Float32Array | null = null;
export const setHairBase = (coords: Float32Array) => { baseCoords = coords; };

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const frac = (x: number) => x - Math.floor(x);
const rnd = (i: number, k = 0) => frac(Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453);

/** Tight curls: packed round bumps (greyscale, tinted by the hair colour) with relief. */
function curlTexture(): TexOut {
  return render(128, (u, v) => {
    let h = 0;
    for (const [f, o] of [[7, 0.13], [11, 0.61]] as const) {
      const x = u * f + o, y = v * f + o * 2, cx = Math.floor(x), cy = Math.floor(y);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const px = cx + i, py = cy + j, m = (n: number) => ((n % f) + f) % f;
        const jx = px + 0.5 + (rnd(m(px) * 13 + m(py) * 7, f) - 0.5) * 0.7, jy = py + 0.5 + (rnd(m(px) * 5 + m(py) * 11, f + 1) - 0.5) * 0.7;
        h = Math.max(h, 1 - Math.hypot(x - jx, y - jy) / 0.62);
      }
    }
    h = Math.max(0, h);
    const g = 70 + 185 * h ** 0.8;
    return { c: [g, g, g], h, a: Math.min(1, h * 1.15) };
  }, true, 4);
}

/**
 * Fine strands for hair cards (alpha mask, greyscale, relief): the left half is a dense sheet that only breaks up
 * into separate hairs near the tip, the right half is wispy flyaway hair. Roots are at the top of the image.
 */
function strandTexture(): TexOut {
  const N = 64, S = 512;
  // Hairs end at very different lengths and each thins to a point, so a lock's tip feathers out instead of ending in a row.
  const strands = [0, 1].map((half) => Array.from({ length: N }, (_, k) => ({ x: (k + 0.5 + (rnd(k, 20 + half) - 0.5) * 0.95) / N, len: half ? 0.4 + 0.6 * rnd(k, 22) : 0.56 + 0.44 * rnd(k, 23) ** 0.7, w: (half ? 0.4 : 0.98) / N * (0.75 + 0.5 * rnd(k, 24)), shade: 0.6 + 0.4 * rnd(k, 25 + half), ph: rnd(k, 27) * 6.3, sway: 0.004 + 0.012 * rnd(k, 28) })));
  return render(S, (u, v) => {
    const half = u < 0.5 ? 0 : 1, x = (u - half * 0.5) * 2;
    let a = 0, shade = 0, hgt = 0;
    for (const st of strands[half]) {
      if (v > st.len) continue;
      const q0 = v / st.len, d = Math.abs(x - st.x - Math.sin(v * 7 + st.ph) * st.sway * (0.3 + v)), w = st.w * (1 - q0 ** 2.5) + 0.0012;
      if (d < w) { const q = 1 - d / w; if (q > hgt) { hgt = q; shade = st.shade; a = q0 > 0.86 ? Math.min(1, (1 - q0) / 0.14 + 0.45) : 1; } }
    }
    // The dense sheet is solid behind its strands near the root, and thins out by columns well before the tip.
    if (!half && !a && v < (0.62 + 0.3 * rnd(Math.floor(x * 90), 31)) * Math.min(1, Math.min(x, 1 - x) / 0.16 + 0.25 * rnd(Math.floor(x * 60), 33)) && x > 0.02 && x < 0.98) { a = 1; shade = 0.42 + 0.16 * rnd(Math.floor(x * 140), 32); hgt = 0.1; }
    const g = 255 * shade;
    return { c: [g, g, g], a, h: hgt };
  }, true, 2.2);
}

interface Head { C: Vec3; W: number; H: number; D: number; crown: number; scalp: { p: Vec3; n: Vec3; d: Vec3 }[]; pts: Vec3[] }

function head(b: Body): Head | null {
  if (!baseCoords) return null;
  const verts = b.verts(REGION.head), pts = verts.map((v) => b.p(v));
  let crown = -Infinity, W = 0, zMin = Infinity, zMax = -Infinity;
  const picked: number[] = [];
  for (const v of verts) {
    const m = scalpMask([baseCoords[v * 3], baseCoords[v * 3 + 1], baseCoords[v * 3 + 2]]);
    if (m < 0.6) continue;
    picked.push(v);
    const p = b.p(v);
    crown = Math.max(crown, p[1]); W = Math.max(W, Math.abs(p[0])); zMin = Math.min(zMin, p[2]); zMax = Math.max(zMax, p[2]);
  }
  if (picked.length < 50) return null;
  const D = (zMax - zMin) / 2, H = W * 1.22, C: Vec3 = [0, crown - H, (zMin + zMax) / 2];
  const scalp = picked.map((v) => { const p = b.p(v); return { p, n: v3.norm([b.normals[v * 3], b.normals[v * 3 + 1], b.normals[v * 3 + 2]]), d: v3.norm(v3.sub(p, C)) }; });
  return { C, W, H, D, crown, scalp, pts };
}
/** The scalp point lying in direction d from the head's centre. */
function root(h: Head, d: Vec3) { let best = h.scalp[0], m = -2; for (const s of h.scalp) { const k = v3.dot(s.d, d); if (k > m) { m = k; best = s; } } return best; }
/** Evenly spread directions over the scalp (a golden spiral), front of the face left bare. */
function spread(h: Head, n: number, minY = -0.15): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const y = 1 - (i + 0.5) / (n * 1.9), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963;
    const d: Vec3 = [Math.cos(a) * r, y, Math.sin(a) * r];
    if (y < minY) break;
    const s = root(h, d);
    if (v3.dot(s.d, d) > 0.93) out.push(d);
  }
  return out;
}

/** A closed bumpy ball of hair: radius(d) gives the distance from `c` in each direction. */
function blob(c: Vec3, radius: (d: Vec3) => number, seg = 40, rings = 26, tile = 5): PolyMesh {
  const R: Vec3[][] = [];
  for (let i = 0; i <= rings; i++) {
    const phi = Math.max(0.02, Math.min(Math.PI - 0.02, (i / rings) * Math.PI)), ring: Vec3[] = [];
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2, d: Vec3 = [Math.sin(phi) * Math.sin(th), Math.cos(phi), Math.sin(phi) * Math.cos(th)];
      ring.push(v3.madd(c, d, radius(d)));
    }
    R.push(ring);
  }
  const m = loftRings(R, { closedAround: true, uRepeats: tile * 2, tileV: 0.1 });
  // v by ring index (even tiling from pole to pole).
  for (let k = 0; k < m.uvs.length; k += 2) m.uvs[k + 1] = (m.uvs[k + 1] / (m.uvs[m.uvs.length - 1] || 1)) * tile;
  return orientOutward(m, c);
}
const curl = (d: Vec3, amp: number, f = 7) => (noise3(d[0] * f + 3, d[1] * f + 9, d[2] * f + 5) - 0.5) * 2 * amp + (noise3(d[0] * f * 2.7, d[1] * f * 2.7, d[2] * f * 2.7) - 0.5) * amp;

/** A tapering, optionally bent spike from `p` along `dir`; `flat` squashes it into a blade across `across`. */
function spike(p: Vec3, dir: Vec3, len: number, r0: number, o: { bend?: Vec3; flat?: number; across?: Vec3; sides?: number; steps?: number } = {}): PolyMesh {
  const sides = o.sides ?? 7, steps = o.steps ?? 6, rings: Vec3[][] = [];
  let a = v3.norm(v3.cross(dir, o.across ?? (Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])));
  if (o.across) a = v3.norm(o.across);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, at = v3.add(v3.madd(p, dir, len * t - r0 * 0.6), v3.scale(o.bend ?? [0, 0, 0], len * t * t));
    const tangent = v3.norm(v3.add(dir, v3.scale(o.bend ?? [0, 0, 0], 2 * t)));
    const bx = v3.norm(v3.sub(a, v3.scale(tangent, v3.dot(a, tangent)))), by = v3.cross(tangent, bx);
    const r = r0 * Math.max(0.03, (1 - t) ** 0.85), ring: Vec3[] = [];
    for (let j = 0; j < sides; j++) { const th = (j / sides) * Math.PI * 2; ring.push(v3.add(at, v3.add(v3.scale(bx, Math.cos(th) * r), v3.scale(by, Math.sin(th) * r * (o.flat ?? 1))))); }
    rings.push(ring);
  }
  return loftRings(rings, { closedAround: true, uRepeats: 2, tileV: 0.06 });
}

// --- Loose hair: locks that grow from the scalp, are combed, fall under their own weight and rest on the head,
// --- round the face and on the shoulders and back. Straight, wavy or coiled.

interface Flow { len: [number, number]; width: number; thick: number; lift: number; wave?: number; freq?: number; coil?: boolean; tube?: boolean; fringe?: number; back?: number; sweep?: number; stiff?: number;
  /** Cut short: lies along the scalp the way it is combed and never reaches the face. */
  short?: boolean;
  /** The way each lock is combed, from its direction on the scalp. */
  comb?: (d: Vec3, i: number) => Vec3;
  /** Share of locks with a stray wisp standing off them (default 0.16). */
  stray?: number;
  /** How far hair on the sides of a short cut is combed straight down (default 1). */
  sides?: number;
  /** Where the hair is gathered: each lock runs to the nearest of these points and ends there. */
  to?: Vec3[] }

/** How far the torso (with room for clothes) reaches from its axis at height y in a direction. */
function torsoReach(b: Body) {
  const pts = points(b, (v) => isTrunk(v) || v.region === REGION.neck || (v.region === REGION.upperarm && v.t < 0.4)), rings = new Map<number, Vec3[] | null>();
  return (y: number, dx: number, dz: number): number => {
    const k = Math.round(y / cm(2));
    if (!rings.has(k)) rings.set(k, hullRing(pts, hplane(b, k * cm(2)), { slab: cm(1.6), samples: 40, offset: cm(3.4) }));
    const ring = rings.get(k), l = Math.hypot(dx, dz) || 1;
    return ring ? rayRing(ring, [0, k * cm(2), b.L.torsoZ], [dx / l, 0, dz / l]) ?? 0 : 0;
  };
}

/** One lock's centre line: from p0 heading v0, `length` long. */
function flow(h: Head, b: Body, reach: ReturnType<typeof torsoReach>, p0: Vec3, v0: Vec3, length: number, f: Flow, side: number, i: number, fringe: boolean): Vec3[] {
  const steps = Math.max(8, Math.min(34, Math.round(length / cm(2.2)))), ds = length / steps, path: Vec3[] = [p0];
  let p = p0, v = v3.norm(v0);
  const lift = cm(f.lift), stiff = f.stiff ?? 0;
  for (let k = 1; k <= steps; k++) {
    // Hair is heavy: it turns down within a finger's length of the scalp instead of standing out from it.
    v = v3.norm(v3.add(v, [0, -(0.42 + k * 0.12) * (1 - stiff) * (f.short ? Math.min(1, ds / cm(2.2)) : 1), 0]));
    // Below the jaw, hair gathers behind the shoulders (or in front of them) instead of lying along their tops.
    if (!fringe && p[1] < h.C[1] - h.H * 0.55 && p[1] > b.L.neckY - cm(9)) { const fwd = p0[2] > h.C[2] + h.D * 0.45 ? 1 : -1; v = v3.norm([v[0] - Math.sign(p[0]) * 0.07 * Math.min(1, Math.abs(p[0]) / (h.W * 0.6)), v[1], v[2] + fwd * 0.3]); }
    if (f.to) { let best = f.to[0]; for (const t of f.to) if (v3.len(v3.sub(t, p)) < v3.len(v3.sub(best, p))) best = t; const gap = v3.sub(best, p); if (v3.len(gap) < ds * 1.3) { path.push(best); break; } v = v3.norm(v3.lerp(v, v3.norm(gap), 0.55)); }
    p = v3.madd(p, v, ds);
    // Rest on the skull.
    const e: Vec3 = [(p[0] - h.C[0]) / (h.W + lift), (p[1] - h.C[1]) / (h.H + lift), (p[2] - h.C[2]) / (h.D + lift)], m = Math.hypot(e[0], e[1], e[2]);
    if (m < 1 && p[1] > h.C[1] - h.H * 0.75) p = [h.C[0] + (p[0] - h.C[0]) / m, h.C[1] + (p[1] - h.C[1]) / m, h.C[2] + (p[2] - h.C[2]) / m];
    // Short hair follows the head: it lies along the scalp, its ends lifting only as far as the cut allows.
    else if (f.short && !fringe) { const top = 1 + (k / steps) ** 1.5 * (0.5 * lift / h.W) * smooth(-0.1, 0.6, (p[1] - h.C[1]) / h.H); if (m > top) { p = [h.C[0] + (p[0] - h.C[0]) * top / m, h.C[1] + (p[1] - h.C[1]) * top / m, h.C[2] + (p[2] - h.C[2]) * top / m]; v = v3.norm(v3.sub(p, path[path.length - 1])); } }
    // Keep the face clear: hair in front of it parts to the sides (a fringe stops above the brows instead).
    // The opening is an arch: narrow at the top of the forehead, the full width of the face from the brows down, so
    // hair from the parting falls away to each side as a curtain instead of being cut square.
    if (!fringe && !f.short && p[2] > h.C[2] + h.D * 0.3 && p[1] < h.C[1] + h.H * 0.74 && p[1] > h.C[1] - h.H * 1.05) { const u = Math.max(0, Math.min(1, (p[1] - h.C[1] - h.H * 0.12) / (h.H * 0.62))), half = h.W * (0.97 + 0.04 * rnd(i, 7)) * (1 - u * u) ** 0.35; if (Math.abs(p[0]) < half) { p = [side * half, p[1], p[2]]; v = v3.norm([v[0] * 0.5 + side * 0.25, v[1], v[2]]); } }
    // Past the chin the two sides are free to close in a little: locks fan across the chest instead of hanging as two cords.
    if (!fringe && p[1] <= h.C[1] - h.H * 1.05 && p[2] > b.L.torsoZ && Math.abs(p[0]) > h.W * (0.45 + 0.5 * rnd(i, 9))) v = v3.norm([v[0] - side * 0.07, v[1], v[2]]);
    // Hanging hair stays close: no wider than the head beside the face and neck, a little wider once it is past the
    // shoulders. (Styles with body to them are allowed more.)
    if (!fringe && p[1] < h.C[1]) { const wide = h.W * (1.1 + 0.09 * f.lift) + cm(0.5) + cm(1.6) * smooth(b.L.neckY - cm(2), b.L.neckY - cm(16), p[1]); if (Math.abs(p[0]) > wide) { p = [Math.sign(p[0]) * (wide + (Math.abs(p[0]) - wide) * 0.15), p[1], p[2]]; v = v3.norm([v[0] * 0.3, v[1], v[2]]); } }
    // Rest on the chest and back: hair falls in front of the shoulders or behind them, not out along their tops.
    if (p[1] < b.L.neckY + cm(3)) { const dx = p[0], dz = p[2] - b.L.torsoZ, r = Math.hypot(dx, dz) || 1e-6, R = reach(p[1], dx, dz);
      if (r < R) { const fwd = p0[2] > h.C[2] + h.D * 0.45 ? 1 : -1, z2 = Math.sqrt(Math.max(0, R * R - dx * dx)); p = z2 > cm(1.5) ? [dx, p[1], b.L.torsoZ + fwd * z2] : [(dx / r) * R, p[1], b.L.torsoZ + (dz / r) * R]; } }
    path.push(p);
  }
  if (!f.wave) return path;
  // Waves and coils ride on the fallen line, growing from the root.
  return path.map((q, k) => {
    if (k === 0) return q;
    const t = v3.norm(v3.sub(path[Math.min(path.length - 1, k + 1)], path[k - 1])), a = v3.norm(v3.cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), c = v3.cross(t, a);
    const s2 = k * ds, ph = s2 * (f.freq ?? 3) + i * 1.7, amp = cm(f.wave!) * Math.min(1, s2 / cm(4));
    return f.coil ? v3.add(q, v3.add(v3.scale(a, Math.cos(ph) * amp), v3.scale(c, Math.sin(ph) * amp))) : v3.madd(q, a, Math.sin(ph) * amp);
  });
}

/** A lock of hair along a line: a flattened strand, full for most of its length, tapering to the tip. */
function strand(path: Vec3[], h: Head, width: number, thick: number, sides = 6): PolyMesh {
  const rings: Vec3[][] = [], n = path.length - 1;
  for (let k = 0; k <= n; k++) {
    const t = v3.norm(v3.sub(path[Math.min(n, k + 1)], path[Math.max(0, k - 1)]));
    // Flat side against the head / body: the lock's width runs across the outward direction.
    const out = v3.norm([path[k][0] - h.C[0], 0.2, path[k][2] - h.C[2]]);
    let across = v3.cross(t, out);
    if (v3.len(across) < 0.2) across = v3.cross(t, [1, 0, 0]);
    across = v3.norm(across);
    const nrm = v3.cross(across, t), u = k / n, taper = Math.max(0.06, Math.min(1, u * 6 + 0.45) * (u > 0.72 ? 1 - ((u - 0.72) / 0.28) ** 1.6 * 0.94 : 1)), ring: Vec3[] = [];
    for (let j = 0; j < sides; j++) { const th = (j / sides) * Math.PI * 2; ring.push(v3.add(path[k], v3.add(v3.scale(across, Math.cos(th) * cm(width) * 0.5 * taper), v3.scale(nrm, Math.sin(th) * cm(thick) * 0.5 * taper)))); }
    rings.push(ring);
  }
  return loftRings(rings, { closedAround: true, uRepeats: 1, tileV: 0.08 });
}

/**
 * A lock of hair as layered cards: a dense sheet of fine strands with one or two wispy sheets floating just over it.
 * Far more hair-like than a solid strand: the edges and tips break up into individual hairs.
 */
function cards(path: Vec3[], h: Head, width: number, thick: number, i: number, layers = 2, first = 0): PolyMesh {
  const n = path.length - 1, pos: number[] = [], uv: number[] = [], fv: number[] = [], sizes: number[] = [];
  for (let layer = first; layer < first + layers; layer++) {
    const base = pos.length / 3, u0 = layer ? 0.52 + 0.24 * rnd(i, 40 + layer) : 0.02 + 0.24 * rnd(i, 40), du = 0.22, lift = cm(0.28) * layer, shift = layer ? (rnd(i, 44 + layer) - 0.5) * cm(width) * 0.5 : 0, w = cm(width) * 0.5 * (layer ? 1.15 : 1);
    for (let k = 0; k <= n; k++) {
      const t = v3.norm(v3.sub(path[Math.min(n, k + 1)], path[Math.max(0, k - 1)])), out = v3.norm([path[k][0] - h.C[0], 0.2, path[k][2] - h.C[2]]);
      let across = v3.cross(t, out);
      if (v3.len(across) < 0.2) across = v3.cross(t, [1, 0, 0]);
      across = v3.norm(across);
      let nrm = v3.cross(across, t);
      if (v3.dot(nrm, out) < 0) nrm = v3.scale(nrm, -1);
      const f = k / n, wk = w * Math.min(1, 0.6 + f * 4) * (1 - 0.35 * smooth(0.6, 1, f)), c = v3.add(v3.madd(path[k], nrm, lift), v3.scale(across, shift * f));
      for (const [a, b] of [[-1, 0], [0, 1], [1, 0]] as const) { const q = v3.add(c, v3.add(v3.scale(across, a * wk), v3.scale(nrm, b * cm(thick) * 0.5))); pos.push(q[0], q[1], q[2]); uv.push(u0 + du * (a + 1) / 2, 0.985 - 0.97 * f); }
      if (k < n) for (let j = 0; j < 2; j++) { const a0 = base + k * 3 + j; sizes.push(4); fv.push(a0, a0 + 1, a0 + 4, a0 + 3); }
    }
  }
  return { positions: Float32Array.from(pos), uvs: Float32Array.from(uv), faceVerts: Uint32Array.from(fv), faceUVs: Uint32Array.from(fv), faceSizes: Uint8Array.from(sizes) };
}

/** A full head of loose hair. */
function loose(h: Head, b: Body, n: number, f: Flow, minY = -0.12): PolyMesh[] {
  const reach = torsoReach(b), out: PolyMesh[] = [];
  spread(h, n, minY).forEach((d, i) => {
    const r = root(h, d), front = d[2] > 0.3 && d[1] < 0.93, side = (f.sweep ? Math.sign(f.sweep) : 0) || (Math.abs(d[0]) > 0.04 ? Math.sign(d[0]) : i % 2 ? 1 : -1);
    const fringe = !!f.fringe && front && Math.abs(d[0]) < 0.62;
    const comb: Vec3 = fringe ? [(f.sweep ?? 0) * 0.9, -0.35, 0.75] : f.comb ? v3.lerp(f.comb(d, i), [0, -1, -0.15], f.short ? smooth(0.5, 0.05, d[1]) * (f.sides ?? 1) : 0) : [d[0] * 0.4 + side * (front ? 0.5 : 0.05) + (f.sweep ?? 0) * 0.4, -0.6, d[2] * 0.35 - (f.back ?? 0.25)];
    const length = fringe ? cm(f.fringe! * (0.85 + 0.3 * rnd(i, 5))) : f.len[0] + (f.len[1] - f.len[0]) * rnd(i, 1);
    const path = flow(h, b, reach, v3.madd(r.p, r.n, -cm(0.3)), v3.add(v3.scale(r.n, 0.28 + f.lift * 0.14), v3.norm(comb)), length, fringe ? { ...f, wave: (f.wave ?? 0) * 0.4 } : f, side, i, fringe);
    out.push(f.tube ? strand(path, h, f.width * (0.8 + 0.4 * rnd(i, 2)), f.thick) : cards(path, h, f.width * (0.8 + 0.4 * rnd(i, 2)), f.thick, i, f.coil ? 2 : 3));
    // Real hair is never all in place: here and there a thin wisp stands off its lock and ends short of it.
    if (!f.tube && !fringe && rnd(i, 60) < (f.stray ?? 0.16)) {
      const j: Vec3 = [(rnd(i, 61) - 0.5) * 0.3, (rnd(i, 62) - 0.5) * 0.2, (rnd(i, 63) - 0.5) * 0.3];
      const wisp = flow(h, b, reach, v3.madd(r.p, r.n, -cm(0.2)), v3.add(v3.scale(r.n, 0.3 + f.lift * 0.14), v3.norm(v3.add(v3.norm(comb), j))), length * (0.45 + 0.5 * rnd(i, 64)), { ...f, lift: f.lift + 0.25 + (f.short ? 0.6 : 0.7) * rnd(i, 65), wave: (f.wave ?? 0) + 0.35, freq: f.freq ?? 1.4, coil: false }, side, i + 977, false);
      out.push(cards(wisp, h, f.width * 0.45, f.thick, i + 977, 1, 1));
    }
  });
  return out;
}
/** A gathered tail of hair from one point (a ponytail, a bunch). */
function tail(h: Head, b: Body, at: Vec3, dir: Vec3, n: number, f: Flow, seed: number): PolyMesh[] {
  const reach = torsoReach(b), out: PolyMesh[] = [];
  for (let i = 0; i < n; i++) {
    const j: Vec3 = [(rnd(i, seed) - 0.5) * 0.55, (rnd(i, seed + 1) - 0.5) * 0.35, (rnd(i, seed + 2) - 0.5) * 0.55], k = i + seed * 31;
    const path = flow(h, b, reach, v3.add(at, v3.scale(j, cm(1.6))), v3.add(dir, j), f.len[0] + (f.len[1] - f.len[0]) * rnd(i, seed + 3), f, Math.sign(at[0]) || (i % 2 ? 1 : -1), k, false);
    out.push(cards(path, h, f.width, f.thick, k, 2));
  }
  return out;
}
/** Hair drawn tight over the skull (under a ponytail or a knot), cut back round the face and at the nape. */
function sleekCap(h: Head, scale = 1.05, grain = 0): PolyMesh {
  return blob(h.C, (d) => {
    const ell = 1 / Math.sqrt((d[0] / h.W) ** 2 + (d[1] / h.H) ** 2 + (d[2] / h.D) ** 2);
    return ell * (scale - 0.5 * smooth(0.2, 0.75, d[2]) * smooth(0.5, 0.1, d[1]) - 0.5 * smooth(-0.15, -0.8, d[1])) * (1 + (grain ? curl(d, grain, 8) : 0));
  }, 34, 22, grain ? 6 : 3);
}
/** Hair drawn back over the skull to where it is tied, hair by hair, over the close layer. */
function pulled(h: Head, b: Body, ties: Vec3[]): PolyMesh[] {
  return loose(h, b, 280, { len: [2.6, 2.8], width: 2.6, thick: 0.5, lift: 0.3, short: true, stiff: 1, stray: 0, sides: 0, to: ties, comb: (d) => { const p = root(h, d).p; let best = ties[0]; for (const t of ties) if (v3.len(v3.sub(t, p)) < v3.len(v3.sub(best, p))) best = t; return v3.norm(v3.sub(best, p)); } });
}
const band = (c: Vec3, r: number, axis: Vec3): PolyMesh => { const a = v3.norm(v3.cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), e = v3.cross(axis, a), ring: Vec3[] = []; for (let k = 0; k < 14; k++) { const t = (k / 14) * Math.PI * 2; ring.push(v3.add(c, v3.add(v3.scale(a, Math.cos(t) * r), v3.scale(e, Math.sin(t) * r)))); } return cord(ring, cm(0.7), true, 6); };

type Built = { mesh: PolyMesh | null; tex: 'curl' | 'spike' | 'braid' | 'strand'; rough: number }[];
/** Loose hair with the close layer under it, so no scalp shows through a parting. */
const full = (h: Head, b: Body, n: number, f: Flow, rough = 0.45): Built => [{ tex: 'strand', rough, mesh: merge(loose(h, b, n, f)) }, { tex: 'spike', rough, mesh: sleekCap(h, 1.025) }];

const STYLES: Record<WildHair, (h: Head, b: Body) => Built> = {
  // A cloud of an afro: far wider than the head, cut back round the face and above the shoulders.
  afro: (h) => {
    const c: Vec3 = [0, h.C[1] + h.H * 0.32, h.C[2] - h.D * 0.12];
    return [{ tex: 'curl', rough: 0.95, mesh: blob(c, (d) => {
      const face = smooth(0.25, 0.8, d[2]) * smooth(0.5, 0.05, d[1]), under = smooth(-0.25, -0.9, d[1]);
      return h.W * (2.05 - 1.25 * face - 0.9 * under) * (1 + curl(d, 0.05));
    }, 48, 32, 9) }];
  },
  // Two big puffs high on the head.
  puffs: (h) => [1, -1].map((s) => {
    const d = v3.norm([s * 0.72, 0.62, -0.25]), r = root(h, d), c = v3.madd(r.p, d, h.W * 0.42);
    return { tex: 'curl' as const, rough: 0.95, mesh: blob(c, (q) => h.W * 0.66 * (1 + curl(q, 0.07, 6)), 28, 18, 4) };
  }),
  // A tall flat top rising straight from the crown, faded sides below it.
  hightop: (h, b) => {
    const y0 = h.crown - h.H * 0.52, rise = cm(11.5), rings: Vec3[][] = [];
    const baseRing = hullRing(h.pts, hplane(b, y0), { slab: cm(1.4), samples: 44, offset: cm(-0.5) }), wide = hullRing(h.pts, hplane(b, y0 + cm(2.5)), { slab: cm(1.6), samples: 44, offset: cm(0.7) });
    if (!baseRing || !wide) return [];
    let c: Vec3 = [0, 0, 0];
    for (const p of wide) c = v3.add(c, v3.scale(p, 1 / wide.length));
    const lift = (r: Vec3[], y: number, k: number) => r.map((p) => [c[0] + (p[0] - c[0]) * k, y, c[2] + (p[2] - c[2]) * k] as Vec3);
    const top = h.crown + rise;
    rings.push(baseRing, lift(wide, y0 + cm(2.5), 1), lift(wide, h.crown, 1.04), lift(wide, top - cm(1.2), 1.1), lift(wide, top - cm(0.3), 1.07), lift(wide, top, 0.98), lift(wide, top + cm(0.1), 0.6), lift(wide, top + cm(0.1), 0.2), lift(wide, top + cm(0.1), 0.01));
    return [{ tex: 'curl', rough: 0.95, mesh: orientOutward(loftRings(rings, { closedAround: true, tileU: 0.035, tileV: 0.035 }), [c[0], h.crown, c[2]]) }];
  },
  // Liberty spikes: long gelled cones radiating from the head.
  spikes: (h) => {
    const dirs: Vec3[] = [];
    for (let i = 0; i < 9; i++) { const a = -0.45 + (i / 8) * 2.85; dirs.push([0, Math.cos(a - 0.5), -Math.sin(a - 0.5)]); }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const a = -0.2 + (i / 4) * 2.2; dirs.push(v3.norm([s * 0.75, Math.cos(a - 0.5) * 0.75, -Math.sin(a - 0.5) * 0.8])); }
    return [{ tex: 'spike', rough: 0.35, mesh: merge(dirs.map((d, i) => { const r = root(h, d); return spike(r.p, v3.norm(v3.lerp(r.n, d, 0.6)), cm(15 + 6 * rnd(i)), cm(2.1), { sides: 8, steps: 5 }); })) }];
  },
  // A fan mohawk: tall blades in one crest from the forehead to the nape.
  fan: (h) => {
    const blades: PolyMesh[] = [], n = 13;
    for (let i = 0; i < n; i++) { const a = -0.95 + (i / (n - 1)) * 2.75, d: Vec3 = [0, Math.cos(a), -Math.sin(a)], r = root(h, d); blades.push(spike(r.p, d, cm(19 + 4 * Math.sin((i / (n - 1)) * Math.PI) + 1.5 * rnd(i)), cm(3.1), { flat: 0.3, across: v3.cross(d, [1, 0, 0]), sides: 8, steps: 5 })); }
    return [{ tex: 'spike', rough: 0.35, mesh: merge(blades) }];
  },
  // Spiked-out hair: thick curved locks bursting in every direction over a full head of hair.
  anime: (h) => {
    const locks = spread(h, 46).map((d, i) => { const r = root(h, d), out = v3.norm(v3.add(v3.lerp(r.n, d, 0.5), [0, 0.25, -0.2])); return spike(r.p, out, cm(9 + 9 * rnd(i, 1)), cm(2.6 + rnd(i, 2)), { bend: [(rnd(i, 3) - 0.5) * 0.5, -0.25 + rnd(i, 4) * 0.4, -0.2], sides: 6, steps: 5, flat: 0.75 }); });
    const cap = blob([h.C[0], h.C[1] + h.H * 0.18, h.C[2] - h.D * 0.08], (d) => (h.W * 1.13 - h.W * 0.55 * smooth(0.2, 0.75, d[2]) * smooth(0.45, 0.05, d[1]) - h.W * 0.6 * smooth(-0.1, -0.8, d[1])) * (1 + Math.abs(d[2]) * 0.12), 28, 18, 3);
    return [{ tex: 'spike', rough: 0.45, mesh: merge([cap, ...locks]) }];
  },
  // Bantu knots: coiled knots set in rows over the scalp.
  bantu: (h) => {
    const knots = spread(h, 15, 0.05).map((d, i) => {
      const r = root(h, d), up = r.n, a = v3.norm(v3.cross(up, Math.abs(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), c = v3.cross(up, a), path: Vec3[] = [];
      for (let k = 0; k <= 40; k++) { const t = k / 40, th = t * Math.PI * 2 * 3.2 + i, rad = cm(1.75) * (1 - t * 0.82); path.push(v3.add(v3.madd(r.p, up, cm(0.2) + cm(3.1) * t), v3.add(v3.scale(a, Math.cos(th) * rad), v3.scale(c, Math.sin(th) * rad)))); }
      return cord(path, cm(0.62), false, 6);
    });
    return [{ tex: 'braid', rough: 0.6, mesh: merge(knots) }];
  },
  // A fountain of locs: gathered at the crown, rising, then spilling out and down on every side.
  fountain: (h) => {
    const d0 = v3.norm([0, 1, -0.22]), top = v3.madd(root(h, d0).p, d0, cm(0.5)), locs: PolyMesh[] = [], n = 54;
    for (let i = 0; i < n; i++) {
      const az = (i / n) * Math.PI * 2 + rnd(i) * 0.1, front = Math.max(0, Math.cos(az)), reach = cm(6 + 9 * rnd(i, 1)) * (1 - 0.35 * front), drop = cm(16 + 26 * rnd(i, 2)) * (1 - 0.72 * front ** 2), up = cm(7 + 5 * rnd(i, 3));
      const out: Vec3 = [Math.sin(az), 0, Math.cos(az)], path: Vec3[] = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12, rise = up * Math.sin(Math.min(1, t * 2.4) * Math.PI / 2) - drop * Math.max(0, t - 0.3) ** 1.6 / 0.7 ** 1.6; path.push(v3.add(v3.madd(top, out, cm(1.2) + reach * t ** 0.8 + cm(2.5) * t * t), [0, rise, 0])); }
      locs.push(cord(path, cm(0.5 + 0.14 * rnd(i, 4)), false, 5));
    }
    const band: Vec3[] = [];
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; band.push([top[0] + Math.sin(a) * cm(2.6), top[1] + cm(2.2), top[2] + Math.cos(a) * cm(2.6)]); }
    return [{ tex: 'braid', rough: 0.6, mesh: merge([...locs, cord(band, cm(0.75), true, 6)]) }];
  },
  // --- Straight ---
  sleek: (h, b) => full(h, b, 170, { len: [4.6, 5.4], width: 4.4, thick: 0.9, lift: 0.5, back: 0.3 }),
  rapunzel: (h, b) => full(h, b, 170, { len: [10.5, 12.5], width: 4.4, thick: 0.9, lift: 0.6, back: 0.4 }),
  bob: (h, b) => full(h, b, 150, { len: [2.05, 2.25], width: 3.8, thick: 1.0, lift: 1.2, fringe: 6.2, back: 0.15, stiff: 0.25 }),
  pony: (h, b) => { const d = v3.norm([0, 0.72, -0.7]), at = v3.madd(root(h, d).p, d, cm(1.2)); return [{ tex: 'spike', rough: 0.4, mesh: merge([sleekCap(h, 1.02), band(v3.madd(at, d, cm(0.6)), cm(1.9), d)]) }, { tex: 'strand', rough: 0.45, mesh: merge([...pulled(h, b, [at]), ...tail(h, b, at, v3.add(d, [0, 0.9, -0.2]), 60, { len: [6.5, 8], width: 3, thick: 0.9, lift: 0.4, wave: 0.5, freq: 1.3, stiff: 0.2 }, 3)]) }]; },
  twintails: (h, b) => { const caps: PolyMesh[] = [sleekCap(h)], hair: PolyMesh[] = loose(h, b, 40, { len: [0.5, 0.6], width: 3.4, thick: 0.8, lift: 0.5, fringe: 6 }, 0.55);
    for (const s of [1, -1]) { const d = v3.norm([s * 0.8, 0.55, -0.2]), at = v3.madd(root(h, d).p, d, cm(1)); caps.push(band(v3.madd(at, d, cm(0.5)), cm(1.6), d)); hair.push(...tail(h, b, at, v3.add(d, [s * 0.5, 0.5, 0]), 40, { len: [6, 7.5], width: 2.8, thick: 0.9, lift: 0.4, wave: 0.4, freq: 1.2, stiff: 0.15 }, s > 0 ? 5 : 9)); }
    hair.push(...pulled(h, b, [1, -1].map((s) => { const d = v3.norm([s * 0.8, 0.55, -0.2]); return v3.madd(root(h, d).p, d, cm(1)); })));
    return [{ tex: 'spike', rough: 0.4, mesh: merge(caps) }, { tex: 'strand', rough: 0.45, mesh: merge(hair) }]; },
  emo: (h, b) => full(h, b, 140, { len: [1.5, 2.3], width: 3.6, thick: 0.9, lift: 1.4, fringe: 9.5, sweep: 0.9, back: 0.05, stiff: 0.3 }),
  topknot: (h, b) => { const d = v3.norm([0, 1, -0.25]), at = v3.madd(root(h, d).p, d, cm(2.6)); return [{ tex: 'strand', rough: 0.45, mesh: merge(pulled(h, b, [v3.madd(at, d, -cm(2.2))])) }, { tex: 'spike', rough: 0.4, mesh: merge([sleekCap(h), blob(at, (q) => cm(3.3) * (1 + curl(q, 0.06, 5)) * (1 - 0.25 * Math.abs(q[1])), 18, 12, 2), band(v3.madd(at, d, -cm(2.2)), cm(1.9), d)]) }]; },
  // --- Wavy and curly ---
  waves: (h, b) => full(h, b, 160, { len: [4.2, 5.2], width: 4.2, thick: 1.1, lift: 1.3, wave: 1.1, freq: 2.2, back: 0.25 }, 0.5),
  ringlets: (h, b) => [{ tex: 'spike', rough: 0.6, mesh: merge([sleekCap(h, 1.025), ...loose(h, b, 150, { len: [2.6, 3.4], width: 1.15, thick: 0.95, lift: 1.6, wave: 0.85, freq: 5.5, coil: true, tube: true, back: 0.2 })]) }],
  mane: (h, b) => [{ tex: 'spike', rough: 0.65, mesh: merge([sleekCap(h, 1.025), ...loose(h, b, 210, { len: [3, 4.6], width: 1.2, thick: 1.0, lift: 4.2, wave: 1.2, freq: 4.4, coil: true, tube: true, back: 0.1, stiff: 0.45 })]) }],
  coils: (h) => [{ tex: 'curl', rough: 0.95, mesh: sleekCap(h, 1.2, 0.05) }],
  curlytop: (h) => [{ tex: 'curl', rough: 0.95, mesh: blob([h.C[0], h.C[1] + h.H * 0.1, h.C[2]], (d) => { const ell = 1 / Math.sqrt((d[0] / h.W) ** 2 + (d[1] / h.H) ** 2 + (d[2] / h.D) ** 2); return ell * (0.86 + 0.5 * smooth(0.3, 0.75, d[1]) + 0.12 * smooth(0.2, 0.8, d[2]) * smooth(0.3, 0.7, d[1])) * (1 + curl(d, 0.07, 7)); }, 38, 26, 7) }],
  frohawk: (h) => { const out: PolyMesh[] = []; for (let i = 0; i < 6; i++) { const a = -0.75 + (i / 5) * 2.45, d: Vec3 = [0, Math.cos(a), -Math.sin(a)], r = root(h, d), size = h.W * (0.52 + 0.12 * Math.sin((i / 5) * Math.PI)); out.push(blob(v3.madd(r.p, d, size * 0.55), (q) => size * (1 - 0.3 * Math.abs(q[0])) * (1 + curl(q, 0.08, 6)), 22, 14, 3)); } return [{ tex: 'curl', rough: 0.95, mesh: merge(out) }]; },
  // --- Short cuts, hair by hair ---
  crop: (h, b) => full(h, b, 300, { len: [0.28, 0.5], width: 2.1, thick: 0.5, lift: 0.7, short: true, stiff: 0.55, stray: 0.1, comb: (d, i) => [d[0] * 0.5 + (rnd(i, 70) - 0.5) * 0.3, -0.15, 0.9] }),
  textured: (h, b) => full(h, b, 300, { len: [0.5, 0.85], width: 2.2, thick: 0.6, lift: 1.7, short: true, stiff: 0.75, stray: 0.22, comb: (d, i) => [d[0] * 0.3 + (rnd(i, 70) - 0.5) * 0.9, 0.35 + 0.3 * rnd(i, 71), 0.5 + (rnd(i, 72) - 0.5) * 0.8] }),
  swept: (h, b) => full(h, b, 280, { len: [0.7, 1.15], width: 2.4, thick: 0.6, lift: 1.3, short: true, stiff: 0.5, comb: (d, i) => [d[0] * 0.25 + (rnd(i, 70) - 0.5) * 0.15, 0.2, -1] }),
  layered: (h, b) => full(h, b, 280, { len: [0.8, 1.35], width: 2.6, thick: 0.6, lift: 1.1, short: true, stiff: 0.35, comb: (d, i) => [0.85 + (rnd(i, 70) - 0.5) * 0.2, d[0] < -0.35 ? -0.6 : 0.1, -0.25 + d[2] * 0.2] }),
  lob: (h, b) => full(h, b, 160, { len: [2.9, 3.3], width: 4, thick: 1.0, lift: 1.1, back: 0.2, wave: 0.35, freq: 1.2 }),
  locs: (h, b) => [{ tex: 'braid', rough: 0.7, mesh: merge(loose(h, b, 64, { len: [2.6, 3.8], width: 1.25, thick: 1.15, lift: 1.5, wave: 0.25, freq: 3, back: 0.2, stiff: 0.2, tube: true })) }],
};

function build(style: WildHair, g: GCtx, color: string): GPart[] {
  const h = head(g.body);
  if (!h) return [];
  const tex = { curl: () => g.texture('btr_hair_curl2', curlTexture), spike: () => g.texture('btr_hair_spike', spikeTexture), braid: () => g.texture('btr_hair_braid', braidTexture), strand: () => g.texture('btr_hair_strand3', strandTexture) };
  const parts: GPart[] = [];
  // Rigid on the head: every vertex takes its weights from the middle of the skull.
  const rigid = (mesh: PolyMesh) => { const at = new Float32Array(mesh.positions.length); for (let i = 0; i < at.length; i += 3) { at[i] = h.C[0]; at[i + 1] = h.C[1] + h.H * 0.5; at[i + 2] = h.C[2]; } return at; };
  for (const piece of STYLES[style](h, g.body)) {
    if (!piece.mesh) continue;
    const t = tex[piece.tex]();
    parts.push({ mesh: piece.mesh, material: mat('Hair wild ' + piece.tex, t, { color, roughness: piece.rough, alpha: piece.tex === 'strand' ? 'mask' : 'opaque', doubleSided: piece.tex === 'strand' }), skinAt: rigid(piece.mesh) });
    // Coily hair is soft at the edge: thin shells over the solid shape, each showing less of the curl pattern.
    if (piece.tex === 'curl') {
      const P = piece.mesh.positions, c: Vec3 = [0, 0, 0];
      for (let i = 0; i < P.length; i += 3) { c[0] += P[i] * 3 / P.length; c[1] += P[i + 1] * 3 / P.length; c[2] += P[i + 2] * 3 / P.length; }
      for (let k = 1; k <= 4; k++) {
        const Q = new Float32Array(P.length), sc = 1 + 0.024 * k;
        for (let i = 0; i < P.length; i += 3) { Q[i] = c[0] + (P[i] - c[0]) * sc; Q[i + 1] = c[1] + (P[i + 1] - c[1]) * sc; Q[i + 2] = c[2] + (P[i + 2] - c[2]) * sc; }
        const shell = { ...piece.mesh, positions: Q };
        parts.push({ mesh: shell, material: mat('Hair wild curl shell ' + k, t, { color, roughness: 1, alpha: 'mask' }), skinAt: rigid(shell) });
      }
    }
  }
  return parts;
}

export function registerWildHair() {
  for (const style of WILD_HAIR) {
    const id = wildHairId(style);
    if (garmentById.has(id)) continue;
    const def: GarmentDef = { id, label: 'Hair: ' + style, slot: 'acc', patterns: ['solid'], color: '#0f0d0c', color2: '#0f0d0c', build: (g, st) => build(style, g, st.color) };
    GARMENTS.push(def); garmentById.set(id, def);
  }
}
