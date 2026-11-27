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
import { cord, hullRing, loftRings, merge, orientOutward, v3 } from '@ara/src/core/garments/ring';

export const BOOTS_ID = 'btr_sheepskin_boots';
const SHAFT = cm(21), SIDES = 40;

interface Boot { upper: PolyMesh; sole: PolyMesh; shaft: PolyMesh; cuff: PolyMesh; seams: PolyMesh; mid: Vec3; rings: { y: number; c: Vec3; r: number }[]; top: number; rest: number }

const smooth01 = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const centroid = (r: Vec3[]): Vec3 => { let c: Vec3 = [0, 0, 0]; for (const p of r) c = v3.add(c, v3.scale(p, 1 / r.length)); return c; };

function boot(b: Body, s: number): Boot | null {
  const l = last(b, s, { margin: cm(1.25), toeH: cm(6.4), instep: cm(1.9), toe: cm(1.5), heel: cm(1.3), collarRise: cm(2.6), toeFrom: 0.66 });
  if (!l) return null;
  const { minY, sx0, sx1, world, collarY } = l, L = sx1 - sx0;
  const { level, zMid } = soleOutline(l, cm(1.45), 0.75);
  const sTop = minY + cm(0.9), sBot = minY - cm(2.1);
  const soleRings = [level(sTop, cm(0.3)), level(sTop - cm(0.2), 0), level(sBot + cm(0.5), 0), level(sBot + cm(0.12), cm(0.25)), level(sBot, cm(0.6))];
  const sole = orientOutward(merge([loftRings(soleRings, { closedAround: true, tileU: 0.12, tileV: 0.05 }), capRing(soleRings[0], true), capRing(soleRings[soleRings.length - 1], false)])!, world(sx0 + L / 2, minY - cm(0.5), zMid));
  // Shaft: the lower leg's outline pushed out and rounded towards a straight, roomy tube with soft slouch folds.
  const leg = b.verts(REGION.lowerleg, s).map((v) => b.p(v)), foot = b.verts(REGION.foot, s).map((v) => b.p(v));
  const ankle = b.joint(`foot${s > 0 ? '.L' : '.R'}____head`);
  const y0 = collarY - cm(2.2), top = ankle[1] + SHAFT, rows = 12;
  const rings: Vec3[][] = [], info: Boot['rings'] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, y = y0 + (top - y0) * t;
    // The leg's mesh is coarse: widen the slice until it holds an outline.
    const src = y < collarY + cm(1) ? [...leg, ...foot.filter((p) => p[1] > y - cm(1.5))] : leg;
    let hull: Vec3[] | null = null;
    for (const slab of [1.6, 3, 5, 8]) if ((hull = hullRing(src, hplane(b, y), { slab: cm(slab), samples: SIDES, offset: cm(1.7) }))) break;
    if (!hull) return null;
    const c = centroid(hull), floor = cm(5.7) + cm(0.5) * t;
    let rmax = 0;
    const ring = hull.map((p) => {
      const d: Vec3 = [p[0] - c[0], 0, p[2] - c[2]], r0 = Math.hypot(d[0], d[2]) || 1e-6;
      const slouch = cm(0.28) * Math.sin(y / cm(1.9) + noise3(d[0] * 3 + s * 5, d[2] * 3, y * 3) * 5) * Math.sin(Math.PI * Math.min(1, t * 1.15));
      const r = (Math.max(r0, floor) + slouch) * (i === 0 ? 0.72 : 1);
      rmax = Math.max(rmax, r);
      return [c[0] + (d[0] / r0) * r, y, c[2] + (d[2] / r0) * r] as Vec3;
    });
    rings.push(ring);
    info.push({ y, c, r: rmax + (i >= rows - 1 ? cm(1.3) : 0) });
  }
  const shaft = orientOutward(loftRings(rings, { closedAround: true, tileU: 0.12, tileV: 0.12 }), [info[0].c[0], (y0 + top) / 2, info[0].c[2]]);
  const topRing = rings[rows].map((p) => [p[0], p[1] + cm(0.3), p[2]] as Vec3);
  const cuff = cord(topRing, cm(1.0), true, 8);
  // Seams: round the ankle where the shaft meets the foot, and straight up the back.
  const ank = rings[2].map((p) => { const c = info[2].c; return v3.madd(p, v3.norm([p[0] - c[0], 0, p[2] - c[2]]), cm(0.08)); });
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
