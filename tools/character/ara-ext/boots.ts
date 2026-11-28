/**
 * BreakThyRule footwear: plain all-white sheepskin boots (a round toe, a soft straight shaft to mid-calf with a
 * fleece cuff, a flat sole), and the rule that trousers always stack over them: every trouser leg is gathered into
 * folds resting on the boot's foot and held outside its shaft.
 */
import type { PolyMesh } from '@ara/src/core/geometry';
import type { Vec3 } from '@ara/src/core/math';
import { cm, noise3, REGION, type Body } from '@ara/src/core/garments/body';
import { garmentById, GARMENTS } from '@ara/src/core/garments/catalog';
import { hideMask } from '@ara/src/core/garments/drape';
import { hplane, mat, type GarmentDef, type GCtx, type GPart } from '@ara/src/core/garments/kit';
import { capRing, last, rigidFeet, soleOutline } from '@ara/src/core/garments/last';
import { cord, hullRing, loftRings, merge, orientOutward, rayRing, v3 } from '@ara/src/core/garments/ring';

export const BOOTS_ID = 'btr_sheepskin_boots';
const SHAFT = cm(21), SIDES = 40;

interface Boot { upper: PolyMesh; sole: PolyMesh; shaft: PolyMesh; cuff: PolyMesh; seams: PolyMesh; mid: Vec3; rings: { y: number; c: Vec3; r: number }[]; top: number; rest: number }

const smooth01 = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const centroid = (r: Vec3[]): Vec3 => { let c: Vec3 = [0, 0, 0]; for (const p of r) c = v3.add(c, v3.scale(p, 1 / r.length)); return c; };

function boot(b: Body, s: number): Boot | null {
  const l = last(b, s, { margin: cm(1.25), toeH: cm(6.4), instep: cm(1.9), toe: cm(1.5), heel: cm(1.3), collarRise: cm(2.6), toeFrom: 0.66 });
  if (!l) return null;
  const { minY, sx0, sx1, world, collarY } = l, L = sx1 - sx0;
  const { level: raw, zMid } = soleOutline(l, cm(1.3), 0.3);
  // The generator's outline ends square at the toe and heel: resample it evenly and round it off.
  const level = (y: number, inset: number) => {
    const src = raw(y, inset), n = src.length, cum = [0];
    for (let i = 0; i < n; i++) cum.push(cum[i] + v3.len(v3.sub(src[(i + 1) % n], src[i])));
    const M = 72, even: Vec3[] = [];
    for (let k = 0, i = 0; k < M; k++) { const d = (cum[n] * k) / M; while (cum[i + 1] < d) i++; even.push(v3.lerp(src[i], src[(i + 1) % n], (d - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]))); }
    let ring = even;
    for (let it = 0; it < 10; it++) ring = ring.map((q, i) => v3.lerp(q, v3.scale(v3.add(ring[(i + 1) % M], ring[(i + M - 1) % M]), 0.5), 0.5));
    // Smoothing shrinks the outline a little: push it back out to the size it had.
    let c0: Vec3 = [0, 0, 0]; for (const q of ring) c0 = v3.add(c0, v3.scale(q, 1 / M));
    const size = (r: Vec3[]) => r.reduce((a, q) => a + Math.hypot(q[0] - c0[0], q[2] - c0[2]), 0), k = size(even) / size(ring);
    return ring.map((q) => [c0[0] + (q[0] - c0[0]) * k, y, c0[2] + (q[2] - c0[2]) * k] as Vec3);
  };
  const sTop = minY + cm(1.5), sBot = minY - cm(2.1);
  const soleRings = [level(sTop, cm(0.5)), level(sTop - cm(0.3), cm(0.08)), level(sTop - cm(0.8), 0), level(sBot + cm(0.5), 0), level(sBot + cm(0.12), cm(0.25)), level(sBot, cm(0.6))];
  const sole = orientOutward(merge([loftRings(soleRings, { closedAround: true, tileU: 0.12, tileV: 0.05 }), capRing(soleRings[0], true), capRing(soleRings[soleRings.length - 1], false)])!, world(sx0 + L / 2, minY - cm(0.5), zMid));
  // Shaft: the lower leg's outline pushed out and rounded towards a straight, roomy tube with soft slouch folds.
  const leg = b.verts(REGION.lowerleg, s).map((v) => b.p(v)), foot = b.verts(REGION.foot, s).map((v) => b.p(v));
  const ankle = b.joint(`foot${s > 0 ? '.L' : '.R'}____head`);
  const y0 = collarY - cm(3.2), top = ankle[1] + SHAFT, rows = 14;
  // A sheepskin boot's shaft is a soft, nearly straight tube: one outline (the widest the leg gets inside it, kept
  // roomy and round) carried up the leg's own line, with a couple of broad slouch folds and a slight flare at the top.
  const slices: { c: Vec3; r: Float32Array }[] = [];
  for (let i = 0; i <= rows; i++) {
    const y = y0 + (top - y0) * (i / rows);
    // The leg's mesh is coarse: widen the slice until it holds an outline.
    const src = y < collarY + cm(1) ? [...leg, ...foot.filter((p) => p[1] > y - cm(1.5))] : leg;
    let hull: Vec3[] | null = null;
    for (const slab of [1.6, 3, 5, 8]) if ((hull = hullRing(src, hplane(b, y), { slab: cm(slab), samples: SIDES, offset: cm(1.5) }))) break;
    if (!hull) return null;
    const c = centroid(hull), r = new Float32Array(SIDES);
    for (let k = 0; k < SIDES; k++) { const a = (k / SIDES) * Math.PI * 2; r[k] = rayRing(hull, c, [Math.sin(a), 0, Math.cos(a)]) ?? cm(6); }
    slices.push({ c, r });
  }
  const cLo = slices[2].c, cHi = slices[rows].c, wide = new Float32Array(SIDES);
  for (let k = 0; k < SIDES; k++) { let m2 = 0; for (let i = 2; i <= rows; i++) m2 = Math.max(m2, slices[i].r[k]); wide[k] = m2; }
  const mean = wide.reduce((x, y) => x + y, 0) / SIDES;
  const rings: Vec3[][] = [], info: Boot['rings'] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, y = y0 + (top - y0) * t, f = (y - (y0 + (top - y0) * (2 / rows))) / (top - (y0 + (top - y0) * (2 / rows)));
    const c: Vec3 = [cLo[0] + (cHi[0] - cLo[0]) * f, y, cLo[2] + (cHi[2] - cLo[2]) * f];
    let rmax = 0;
    const ring: Vec3[] = [];
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2;
      // Round the outline off (sheepskin holds its own shape), keep a roomy minimum, sink the foot end into the upper.
      let r = Math.max(cm(5.9), wide[k] * 0.55 + mean * 0.45) + cm(0.5) * smooth01((t - 0.75) / 0.25);
      r += cm(0.32) * Math.sin(t * 7.5 + 1.3 * Math.sin(a + s) + noise3(Math.sin(a) + s * 5, Math.cos(a), t * 2) * 2) * Math.sin(Math.PI * Math.min(1, t * 1.1));
      r *= 0.8 + 0.2 * smooth01(t / 0.16);
      rmax = Math.max(rmax, r);
      ring.push([c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r]);
    }
    rings.push(ring);
    info.push({ y, c, r: rmax + (i >= rows - 1 ? cm(1.3) : 0) });
  }
  const shaft = orientOutward(loftRings(rings, { closedAround: true, tileU: 0.12, tileV: 0.12 }), [info[0].c[0], (y0 + top) / 2, info[0].c[2]]);
  const topRing = rings[rows].map((p) => [p[0], p[1] + cm(0.3), p[2]] as Vec3);
  const cuff = cord(topRing, cm(1.15), true, 10);
  // Seams: round the ankle where the shaft meets the foot, and straight up the back.
  const ank = rings[3].map((p) => { const c = info[3].c; return v3.madd(p, v3.norm([p[0] - c[0], 0, p[2] - c[2]]), cm(0.08)); });
  let back = 0;
  for (let k = 1; k < SIDES; k++) if (rings[0][k][2] < rings[0][back][2]) back = k;
  const spine = rings.map((r, i) => v3.madd(r[back], v3.norm([r[back][0] - info[i].c[0], 0, r[back][2] - info[i].c[2]]), cm(0.08)));
  const seams = merge([cord(ank, cm(0.13), true, 4), cord(spine, cm(0.13), false, 4)])!;
  return { upper: l.upper, sole, shaft, cuff, seams, mid: l.mid, rings: info, top, rest: collarY + cm(0.6) };
}

const cache = new WeakMap<Body, (Boot | null)[]>();
function boots(b: Body) {
  let c = cache.get(b);
  if (!c) cache.set(b, (c = [boot(b, 1), boot(b, -1)]));
  return c;
}

function build(g: GCtx): GPart[] {
  const b = g.body, pair = boots(b).filter((x): x is Boot => !!x);
  if (pair.length < 2) return [];
  const top = Math.min(pair[0].top, pair[1].top);
  const suede = mat('Sheepskin boot', null, { color: '#f3f0e9', roughness: 0.97 });
  const rigid = (pick: (x: Boot) => PolyMesh, material: GPart['material'], extra: Partial<GPart> = {}): GPart => { const mesh = merge(pair.map(pick))!; return { mesh, material, skinAt: rigidFeet(mesh, pair.map((x) => x.mid)), ...extra }; };
  const hides = hideMask(g, (v, y) => v.region === REGION.foot || (v.region === REGION.lowerleg && y < top - cm(1.5)));
  return [
    rigid((x) => x.upper, suede, { hides }),
    rigid((x) => x.sole, mat('Sheepskin boot sole', null, { color: '#ece8df', roughness: 0.9 }), { ground: true }),
    { mesh: merge(pair.map((x) => x.shaft))!, material: suede },
    { mesh: merge(pair.map((x) => x.cuff))!, material: mat('Sheepskin boot fleece', null, { color: '#fbf9f4', roughness: 1 }) },
    { mesh: merge(pair.map((x) => x.seams))!, material: mat('Sheepskin boot seams', null, { color: '#e2ddd2', roughness: 0.9 }) },
  ];
}

/** Which shoes the character being built has on (the worker sets it before each build). */
let wearing = false;
export const setBootsWorn = (on: boolean) => { wearing = on; };

/** Trouser legs over the boots: gathered into stacked folds on the boot's foot and kept outside the shaft. */
function stackOver(b: Body, parts: GPart[]): GPart[] {
  const pair = boots(b);
  for (const part of parts) {
    const P = part.mesh.positions;
    for (const s of [1, -1]) {
      const bt = pair[s > 0 ? 0 : 1];
      if (!bt) continue;
      const zone = bt.rest + cm(13);
      let lo = Infinity;
      for (let i = 0; i < P.length; i += 3) if (P[i] * s > 0 && P[i + 1] < zone) lo = Math.min(lo, P[i + 1]);
      if (!(lo < bt.rest)) lo = bt.rest;
      const squeeze = (zone - bt.rest) / (zone - lo);
      for (let i = 0; i < P.length; i += 3) {
        if (P[i] * s <= 0 || P[i + 1] > bt.top + cm(10)) continue;
        let y = P[i + 1], fold = 0;
        if (y < zone) {
          const d = (zone - y) / (zone - lo);
          y = zone - (zone - y) * squeeze;
          fold = Math.min(1, (1 - squeeze) * 2.6) * Math.min(1, d * 2.5);
        }
        // Shaft radius at this height.
        const R = bt.rings; let k = 0;
        while (k < R.length - 2 && R[k + 1].y < y) k++;
        const f = Math.max(0, Math.min(1, (y - R[k].y) / (R[k + 1].y - R[k].y)));
        const cx = R[k].c[0] + (R[k + 1].c[0] - R[k].c[0]) * f, cz = R[k].c[2] + (R[k + 1].c[2] - R[k].c[2]) * f, rad = R[k].r + (R[k + 1].r - R[k].r) * f;
        const dx = P[i] - cx, dz = P[i + 2] - cz, r = Math.hypot(dx, dz) || 1e-6;
        const a = Math.atan2(dx, dz);
        const bulge = fold * (cm(0.4) + cm(1.7) * (0.5 + 0.5 * Math.sin(y / cm(1.15) + noise3(Math.sin(a) * 2 + s * 4, Math.cos(a) * 2, y * 2.5) * 5)));
        const fade = 1 - smooth01((y - bt.top - cm(1)) / cm(9));
        const want = Math.max(r, (rad + cm(1.0)) * fade) + bulge;
        P[i] = cx + (dx / r) * want; P[i + 1] = y; P[i + 2] = cz + (dz / r) * want;
      }
    }
  }
  return parts;
}

export function registerBoots() {
  if (garmentById.has(BOOTS_ID)) return;
  const def: GarmentDef = { id: BOOTS_ID, label: 'White sheepskin boots', slot: 'feet', patterns: ['solid'], color: '#f3f0e9', color2: '#fbf9f4', build };
  GARMENTS.push(def); garmentById.set(BOOTS_ID, def);
  for (const d of GARMENTS) {
    if (d.slot !== 'bottom') continue;
    const inner = d.build;
    d.build = (g, st) => { const parts = inner(g, st); return wearing ? stackOver(g.body, parts) : parts; };
  }
}
