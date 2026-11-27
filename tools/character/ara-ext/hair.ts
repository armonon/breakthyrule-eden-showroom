/**
 * BreakThyRule wild hairstyles, built on the head as worn pieces (Ara's accessory slot), so they need no change to the
 * generator: a cloud afro, twin puffs, a high top, liberty spikes, a fan mohawk, spiked-out hair, bantu knots and a
 * fountain of locs. Each is grown from the character's own scalp, follows the head rigidly and takes the hair colour.
 */
import type { PolyMesh } from '@ara/src/core/geometry';
import type { Vec3 } from '@ara/src/core/math';
import { cm, noise3, REGION, type Body } from '@ara/src/core/garments/body';
import { garmentById, GARMENTS } from '@ara/src/core/garments/catalog';
import { hplane, mat, type GarmentDef, type GCtx, type GPart } from '@ara/src/core/garments/kit';
import { cord, hullRing, loftRings, merge, orientOutward, v3 } from '@ara/src/core/garments/ring';
import { render, type TexOut } from '@ara/src/core/garments/textures';
import { scalpMask } from '@ara/src/core/looks/hair';
import { braidTexture, spikeTexture } from '@ara/src/core/looks/textures';

export const WILD_HAIR = ['afro', 'puffs', 'hightop', 'spikes', 'fan', 'anime', 'bantu', 'fountain'] as const;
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
    return { c: [g, g, g], h };
  }, false, 4);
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

type Built = { mesh: PolyMesh | null; tex: 'curl' | 'spike' | 'braid'; rough: number }[];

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
};

function build(style: WildHair, g: GCtx, color: string): GPart[] {
  const h = head(g.body);
  if (!h) return [];
  const tex = { curl: () => g.texture('btr_hair_curl', curlTexture), spike: () => g.texture('btr_hair_spike', spikeTexture), braid: () => g.texture('btr_hair_braid', braidTexture) };
  const parts: GPart[] = [];
  for (const piece of STYLES[style](h, g.body)) {
    if (!piece.mesh) continue;
    // Rigid on the head: every vertex takes its weights from the middle of the skull.
    const skinAt = new Float32Array(piece.mesh.positions.length);
    for (let i = 0; i < skinAt.length; i += 3) { skinAt[i] = h.C[0]; skinAt[i + 1] = h.C[1] + h.H * 0.5; skinAt[i + 2] = h.C[2]; }
    parts.push({ mesh: piece.mesh, material: mat('Hair wild ' + piece.tex, tex[piece.tex](), { color, roughness: piece.rough, alpha: 'opaque' }), skinAt });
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
