// Break Thy Rule Garment Lab: Form's buildGarmentClothTopology, with every piece placed on the body.
//
// Form dresses its six stock garments well (every piece has a `stockPlacement`: torso, sleeve, leg or hood), but one
// piece without a placement (a pocket, a cuff, anything drawn) sent the WHOLE garment to its plain fallback: panels
// wrapped round a cylinder at chest height, no sewn construction, no collar or waistband support; a T-shirt with a
// pocket fell to the hips. Here every piece gets a place:
//
//   - stock pieces: Form's own stock mapper, unchanged (a garment of stock pieces alone is Form's topology exactly);
//   - a piece sewn to a placed piece (cuffs, bands, collars, waistbands, anything the visitor sews on) is a band:
//     its longest run of edges sewn to placed pieces lies on those edges in 3D and the rest of it carries on away
//     from them (down from a hem, up from a neckline, along the arm from a cuff), in pattern millimetres;
//   - `place: { type: 'patch', host, u, v, open }` (pockets): laid on the host at (u, v), a fraction of the host's
//     pattern box, a little off it, and tacked to it along every edge not listed in `open`;
//   - drawn fronts and backs sewn to nothing placed: wrapped round the body's own cross-section from the shoulders
//     down (tops) at their own cut widths, so a garment drawn from a blank page dresses like a stock one;
//   - a piece that is none of these (not sewn to anything placed) is left out of the drape, listed in `unplaced`.
//
// Then Form's sewn construction (seams closed before rest lengths are set) runs whenever every draped piece is placed.
import { Ray, Vector3, DoubleSide } from "three";
import { createStockLaunchMapper, fittingSurface } from "FORM_APP/fabric-stock-fit.ts";
import { createGarmentLaunchMapper, refinePatternMesh, garmentSolverProfile, buildGarmentClothTopology as formTopology } from "FORM_APP/fabric-topology.ts";
import { pointAlongPatternEdge, samplePatternEdge, patternEdgeLength, patternOutline } from "FORM_APP/fabric-pattern-geometry.ts";
import { clothPatternMesh } from "FORM_APP/cloth-pattern-mesh.ts";
import { synchronizeClothSeamSamples } from "FORM_APP/cloth-seam-sampling.ts";
import { constructSewnClothLaunch } from "FORM_APP/cloth-launch-construction.ts";
import { seamPhysicsProfile, type FabricPoint, type GarmentProject, type PatternPiece } from "FORM_APP/fabric-engine.ts";
import { buildAvatarColliders, buildClothConstraints, type ClothConstraint } from "FORM_APP/fabric-solver.ts";

type Patch = { type: "patch"; host: string; u: number; v: number; open?: number[]; angle?: number };
type Placed = PatternPiece & { place?: Patch };
type Mapper = (point: FabricPoint, piece: PatternPiece, layer: number) => [number, number, number];

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const area = (pts: FabricPoint[]) => pts.reduce((t, q, i) => { const r = pts[(i + 1) % pts.length]; return t + q.x * r.y - r.x * q.y; }, 0);
const box = (p: PatternPiece) => {
  const xs = p.points.map(q => q.x), ys = p.points.map(q => q.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
const lower = (kind: string) => kind === "trousers" || kind === "shorts" || kind === "skirt";

/** How each piece is placed: 'stock', 'band' (with its run), 'patch', 'torso' (drawn panel) or 'none'. */
export function placementPlan(project: GarmentProject) {
  const pieces = project.pieces as Placed[], byId = new Map(pieces.map(p => [p.id, p]));
  const how = new Map<string, { type: string; run?: Array<{ edge: number; host: string; hostEdge: number }> }>();
  for (const p of pieces) if (p.stockPlacement) how.set(p.id, { type: "stock" });
  // Drawn panels: a front or back sewn to no stock piece, when the garment has no stock body.
  if (!pieces.some(p => p.stockPlacement?.region === "torso" || p.stockPlacement?.region === "leg"))
    for (const p of pieces) if (!how.has(p.id) && !p.place && (p.role === "front" || p.role === "back")) how.set(p.id, { type: "torso" });
  const seams = project.seams.filter(s => s.enabled);
  for (let changed = true; changed;) {
    changed = false;
    for (const p of pieces) {
      if (how.has(p.id)) continue;
      if (p.place?.type === "patch") { if (how.has(p.place.host) && byId.has(p.place.host)) { how.set(p.id, { type: "patch" }); changed = true; } continue; }
      // Edges of p sewn to a placed piece.
      const sewn = new Map<number, { host: string; hostEdge: number }>();
      for (const s of seams) for (const [me, other] of [[s.a, s.b], [s.b, s.a]] as const)
        if (me.pieceId === p.id && other.pieceId !== p.id && how.has(other.pieceId) && !sewn.has(me.edgeIndex)) sewn.set(me.edgeIndex, { host: other.pieceId, hostEdge: other.edgeIndex });
      if (!sewn.size) continue;
      // The longest run of consecutive sewn edges (by length), going round the outline.
      const n = p.points.length, len = (e: number) => { try { return patternEdgeLength(p, e); } catch { return 0; } };
      let best: number[] = [], bestLen = -1;
      for (const start of sewn.keys()) {
        if (sewn.has((start - 1 + n) % n) && sewn.size < n) continue;
        const run: number[] = []; let total = 0;
        for (let e = start; sewn.has(e) && run.length < n; e = (e + 1) % n) { run.push(e); total += len(e); }
        if (total > bestLen) { best = run; bestLen = total; }
      }
      if (!best.length) { const e = [...sewn.keys()][0]; best = [e]; }
      how.set(p.id, { type: "band", run: best.map(e => ({ edge: e, ...sewn.get(e)! })) });
      changed = true;
    }
  }
  for (const p of pieces) if (!how.has(p.id)) how.set(p.id, { type: "none" });
  return how;
}

/** Launch positions for every placed piece (metres, Form's frame: Z up, front towards −Y). */
export function createPlacedLaunchMapper(project: GarmentProject, plan = placementPlan(project)): Mapper {
  const pieces = project.pieces as Placed[], byId = new Map(pieces.map(p => [p.id, p]));
  // Drawn fronts and backs go through Form's own stock torso placement (shoulder seams closed over the shoulder, the
  // armhole kept open, a long panel flared like a dress below the hips), moved into the stock frame: centred, their
  // highest point on the stock shoulder line (0.30 of the height above the body's middle). Form's mapper then sees
  // them as its torso, so a stock sleeve sewn into a drawn armhole starts from that armhole.
  const framed = new Map<string, { piece: PatternPiece; dx: number; dy: number }>();
  for (const p of pieces) {
    if (plan.get(p.id)?.type !== "torso") continue;
    const xs = p.points.map(q => q.x), ys = p.points.map(q => q.y);
    const dx = -(Math.min(...xs) + Math.max(...xs)) / 2, dy = project.avatar.height * .30 - Math.max(...ys);
    const move = (q: FabricPoint) => ({ x: q.x + dx, y: q.y + dy });
    framed.set(p.id, { dx, dy, piece: { ...p, points: p.points.map(move), curves: p.curves?.map(c => ({ ...c, c1: move(c.c1), c2: move(c.c2) })), stockPlacement: { region: "torso" } } as PatternPiece });
  }
  const stockProject = framed.size ? { ...project, kind: project.kind === "custom" ? "dress" : project.kind, pieces: pieces.map(p => framed.get(p.id)?.piece ?? p) } as GarmentProject : project;
  let stock: Mapper | null = null;
  if (pieces.some(p => p.stockPlacement) || framed.size) { try { stock = createStockLaunchMapper(stockProject) as Mapper; } catch { stock = null; } }
  // Sleeves launch to a length Form scales by garment kind (long for hoodies, short otherwise): a long sleeve on a
  // T-shirt or a short one on a hoodie uses the other kind's mapper, so it starts along the arm at its own length.
  const sleeveMappers = new Map<string, Mapper>();
  const sleeveMapper = (p: PatternPiece): Mapper | null => {
    if (!stock) return null;
    const ys = p.points.map(q => q.y), long = (Math.max(...ys) - Math.min(...ys)) > project.avatar.armLength * .55;
    const kind = long ? "hoodie" : "tshirt";
    if (stockProject.kind === kind || (kind === "tshirt" && stockProject.kind === "dress")) return stock as Mapper;
    if (!sleeveMappers.has(kind)) sleeveMappers.set(kind, createStockLaunchMapper({ ...stockProject, kind } as GarmentProject) as Mapper);
    return sleeveMappers.get(kind)!;
  };
  const { bvh, normals } = fittingSurface(project);
  const h = project.avatar.height * .001, clearance = project.kind === "hoodie" ? .022 : .016;
  const ray = new Ray(), tmp = new Vector3();
  const geo = (bvh as any).geometry; if (geo && !geo.boundingBox) geo.computeBoundingBox();
  const crotch = (geo?.boundingBox?.min.z ?? -h / 2) + project.avatar.inseam * .001;
  const surfacePoint = (center: Vector3, dir: Vector3, fallback: number) => {
    ray.set(center, dir);
    const hit = bvh.raycastFirst(ray, DoubleSide, 0, Math.max(.12, fallback * 2));
    return center.clone().addScaledVector(dir, (hit ? hit.distance : fallback) + clearance);
  };
  const nrm = new Vector3();
  /** Inside the body or closer than `gap` to it: out along the surface normal, as Form's stock mapper does. */
  const keepOut = (p: Vector3, gap = clearance) => {
    const hit = bvh.closestPointToPoint(p);
    if (!hit) return p;
    normals.at(hit.faceIndex, hit.point, nrm);
    const away = tmp.copy(p).sub(hit.point), inside = away.dot(nrm) < 0;
    if (inside || hit.distance < gap) {
      if (away.lengthSq() > 1e-14) nrm.copy(away).normalize().multiplyScalar(inside ? -1 : 1);
      p.copy(hit.point).addScaledVector(nrm, gap);
    }
    return p;
  };
  // Drawn panels: their tops at the shoulder line, wrapped round the body at their own row widths.
  const torsoTop = Math.max(...pieces.filter(p => plan.get(p.id)?.type === "torso").flatMap(p => p.points.map(q => q.y)), 0);
  const rowHalf = (p: PatternPiece, y: number) => {
    let left = Infinity, right = -Infinity; const pts = p.points;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a.y - y) * (b.y - y) > 0 || a.y === b.y) continue;
      const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); left = Math.min(left, x); right = Math.max(right, x);
    }
    const c = (left + right) / 2, w = (right - left) / 2;
    return Number.isFinite(w) && w > 1 ? { c, w } : { c: 0, w: 100 };
  };
  const stockTorso = (q: FabricPoint, p: PatternPiece): [number, number, number] | null => {
    const f = framed.get(p.id); if (!f || !stock) return null;
    try { const out = (stock as Mapper)({ x: q.x + f.dx, y: q.y + f.dy }, f.piece, 0); return out.every(Number.isFinite) ? out : null; } catch { return null; }
  };
  const torso = (q: FabricPoint, p: PatternPiece): [number, number, number] => {
    const legs = lower(project.kind), topZ = h * (legs ? .115 : .30);
    const z = Math.max(-h * .45, (q.y - torsoTop) * .001 + topZ);
    const row = rowHalf(p, q.y), angle = clamp((q.x - row.c) / row.w, -1, 1) * Math.PI / 2;
    const dir = new Vector3(Math.sin(angle), (p.role === "back" ? 1 : -1) * Math.cos(angle), 0);
    // Above the crotch, from the middle out (the arms are further out); below it, from outside in, so a long panel hangs
    // round both legs like a skirt instead of starting between them.
    const center = new Vector3(0, -.01 * h, z);
    let out: Vector3;
    if (z > crotch + .03) out = surfacePoint(center, dir, Math.max(.08, row.w * .002 / Math.PI));
    else {
      const far = center.clone().addScaledVector(dir, .6); ray.set(far, dir.clone().negate());
      const hit = bvh.raycastFirst(ray, DoubleSide, 0, .6);
      out = hit ? far.addScaledVector(dir, -(hit.distance - clearance)) : center.addScaledVector(dir, Math.max(.08, row.w * .002 / Math.PI) + clearance);
    }
    return [out.x, out.y, z];
  };
  const memo = new Map<string, { at: Vector3[]; away: Vector3[] }>();
  const depth = { n: 0 };
  const map: Mapper = (q, p, layer) => {
    const how = plan.get(p.id)?.type;
    if (how === "stock") return ((p.stockPlacement!.region === "sleeve" && sleeveMapper(p)) || stock!)(q, p, layer);
    if (how === "torso") return stockTorso(q, p) ?? torso(q, p);
    if (how === "patch") return patch(q, p as Placed, layer);
    if (how === "band") return band(q, p, layer);
    return [q.x * .001, 0.4, q.y * .001];
  };
  /** 3D positions and the "away" direction (out of the host, past the edge) along a host edge, 33 samples. */
  const along = (host: PatternPiece, edge: number) => {
    const key = host.id + ":" + edge;
    if (memo.has(key)) return memo.get(key)!;
    if (++depth.n > 64) throw new Error("Pieces are sewn in a loop that has no placed piece");
    const sign = area(host.points) >= 0 ? 1 : -1, at: Vector3[] = [], away: Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const { point, tangent } = pointAlongPatternEdge(host, edge, i / 32);
      // Inward normal of a counter-clockwise outline is the tangent turned left.
      const inward = { x: -tangent.y * sign, y: tangent.x * sign };
      const P = new Vector3(...map(point, host, 0)), Q = new Vector3(...map({ x: point.x + inward.x * 20, y: point.y + inward.y * 20 }, host, 0));
      at.push(P); away.push(P.clone().sub(Q).normalize());
    }
    depth.n--;
    const out = { at, away }; memo.set(key, out); return out;
  };
  const sample = (s: { at: Vector3[]; away: Vector3[] }, t: number) => {
    const f = clamp(t) * 32, i = Math.min(31, Math.floor(f)), u = f - i;
    return { at: s.at[i].clone().lerp(s.at[i + 1], u), away: s.away[i].clone().lerp(s.away[i + 1], u).normalize() };
  };
  // Band: per piece, its run's edges as polylines in pattern space and their hosts oriented end to end in 3D.
  const bands = new Map<string, { segs: Array<{ pts: FabricPoint[]; lens: number[]; total: number; host: { at: Vector3[]; away: Vector3[] }; flip: boolean }>; sign: number }>();
  const bandOf = (p: PatternPiece) => {
    if (bands.has(p.id)) return bands.get(p.id)!;
    const run = plan.get(p.id)!.run!;
    const segs = run.map(r => {
      const pts = samplePatternEdge(p, r.edge, .5), lens = [0];
      for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      return { pts, lens, total: lens.at(-1)! || 1, host: along(byId.get(r.host)!, r.hostEdge), flip: false };
    });
    // Orient the hosts end to end: each host edge runs from where the last one ended.
    const ends = (s: typeof segs[number]) => s.flip ? [s.host.at[32], s.host.at[0]] : [s.host.at[0], s.host.at[32]];
    if (segs.length > 1) {
      const [a0, a1] = [segs[0].host.at[0], segs[0].host.at[32]], [b0, b1] = [segs[1].host.at[0], segs[1].host.at[32]];
      segs[0].flip = Math.min(a0.distanceTo(b0), a0.distanceTo(b1)) < Math.min(a1.distanceTo(b0), a1.distanceTo(b1));
      for (let i = 1; i < segs.length; i++) { const end = ends(segs[i - 1])[1]; segs[i].flip = segs[i].host.at[32].distanceTo(end) < segs[i].host.at[0].distanceTo(end); }
    }
    const out = { segs, sign: area(p.points) >= 0 ? 1 : -1 }; bands.set(p.id, out); return out;
  };
  const band = (q: FabricPoint, p: PatternPiece, _layer: number): [number, number, number] => {
    const b = bandOf(p);
    // Nearest point on the run: which edge, how far along it, how far into the piece.
    let best = { d: Infinity, seg: 0, t: 0, inward: 0 };
    b.segs.forEach((s, k) => {
      for (let i = 1; i < s.pts.length; i++) {
        const a = s.pts[i - 1], c = s.pts[i], dx = c.x - a.x, dy = c.y - a.y, L2 = dx * dx + dy * dy || 1;
        const u = clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / L2), x = a.x + dx * u, y = a.y + dy * u, d = Math.hypot(q.x - x, q.y - y);
        if (d < best.d - 1e-9) {
          const L = Math.sqrt(L2), inward = ((q.x - x) * -dy + (q.y - y) * dx) / L * b.sign;
          best = { d, seg: k, t: (s.lens[i - 1] + u * Math.sqrt(L2)) / s.total, inward: Math.max(0, inward) };
        }
      }
    });
    const s = b.segs[best.seg], at = sample(s.host, s.flip ? 1 - best.t : best.t);
    // Past the edge, away from the host, by the point's distance from the run (a cuff runs on down the arm).
    const P = at.at.addScaledVector(at.away, best.inward * .001);
    return keepOut(P).toArray() as [number, number, number];
  };
  const patch = (q: FabricPoint, p: Placed, layer: number): [number, number, number] => {
    const pl = p.place!, host = byId.get(pl.host)!, hb = box(host), pb = box(p);
    const a = (pl.angle || 0) * Math.PI / 180, cx = (pb.x0 + pb.x1) / 2, cy = (pb.y0 + pb.y1) / 2;
    const lx = q.x - cx, ly = q.y - cy;
    const at = { x: hb.x0 + (hb.x1 - hb.x0) * pl.u + lx * Math.cos(a) - ly * Math.sin(a), y: hb.y0 + (hb.y1 - hb.y0) * pl.v + lx * Math.sin(a) + ly * Math.cos(a) };
    const P = new Vector3(...map(at, host, layer));
    const hit = bvh.closestPointToPoint(P);
    const out = hit ? P.clone().sub(hit.point).normalize() : new Vector3(0, host.role === "back" ? 1 : -1, 0);
    const spacing = (project.fabric.thickness >= .5 ? .016 : .01) * 1.35 + .002;
    return P.addScaledVector(out, spacing * 1.25).toArray() as [number, number, number];
  };
  return map;
}

/** Where a patch's point sits on its host's pattern (host coordinates, mm). */
function patchToHost(q: FabricPoint, p: Placed, host: PatternPiece) {
  const pl = p.place!, hb = box(host), pb = box(p), a = (pl.angle || 0) * Math.PI / 180;
  const lx = q.x - (pb.x0 + pb.x1) / 2, ly = q.y - (pb.y0 + pb.y1) / 2;
  return { x: hb.x0 + (hb.x1 - hb.x0) * pl.u + lx * Math.cos(a) - ly * Math.sin(a), y: hb.y0 + (hb.y1 - hb.y0) * pl.v + lx * Math.sin(a) + ly * Math.cos(a) };
}

/** Form's topology for a garment of stock pieces alone; otherwise the same steps with every piece placed. */
export function buildGarmentClothTopology(project: GarmentProject, meshDensity = 3, legacyMesh = false, sewnConstruction = !legacyMesh, supportFittingBands = true, onPhase?: (phase: string) => void) {
  const all = project.pieces as Placed[];
  if (all.length && all.every(p => p.stockPlacement && !p.place)) return { ...formTopology(project, meshDensity, legacyMesh, sewnConstruction, supportFittingBands, onPhase as never), unplaced: [] as string[] };
  const plan = placementPlan(project);
  const unplaced = all.filter(p => plan.get(p.id)!.type === "none").map(p => p.id);
  const keep = new Set(all.filter(p => !unplaced.includes(p.id)).map(p => p.id));
  if (!keep.size) {
    // Nothing placed at all (loose drawn pieces): Form's own fallback, as before.
    return { ...formTopology(project, meshDensity, legacyMesh, false, supportFittingBands, onPhase as never), unplaced: [] as string[] };
  }
  const draped: GarmentProject = { ...project, pieces: all.filter(p => keep.has(p.id)), seams: project.seams.filter(s => keep.has(s.a.pieceId) && keep.has(s.b.pieceId)) };
  const density = Math.max(0, Math.min(4, Math.round(meshDensity)));
  const capsules = buildAvatarColliders(draped.avatar, draped.avatarProfile?.pose ?? "neutral");
  const map = createPlacedLaunchMapper(draped, plan);
  onPhase?.("body-launch-mapper");
  const solverProfile = garmentSolverProfile(draped);
  const positionValues: number[] = [], indexValues: number[] = [], massValues: number[] = [], layerValues: number[] = [];
  const materialCoordinates: number[] = [], grainAngles: number[] = [];
  const boundaryByPiece = new Map<string, number[][]>();
  const pieceParticleRanges: Array<{ pieceId: string; offset: number; count: number; layer: number }> = [];
  // Every piece on Form's even pattern mesh (its stock pieces' mesher), not only stock ones: a long thin band
  // triangulated corner to corner and subdivided became slivers.
  const meshFor = (p: PatternPiece) => {
    if (legacyMesh || density <= 0) return refinePatternMesh(p, density, legacyMesh);
    const outline = patternOutline(p), mesh = clothPatternMesh(outline.points, 120 / (density + 1));
    return { ...mesh, edgeVertices: outline.edgeSegments.map(segs => segs.flatMap((seg, i) => i ? mesh.edgeVertices[seg].slice(1) : mesh.edgeVertices[seg])) };
  };
  const meshes = new Map(draped.pieces.filter(p => p.points.length >= 3).map(p => [p.id, meshFor(p)]));
  onPhase?.("pattern-meshing");
  if (sewnConstruction) synchronizeClothSeamSamples(draped, meshes, map);
  onPhase?.("seam-sampling");
  draped.pieces.forEach((piece, layer) => {
    if (piece.points.length < 3) return;
    const refined = meshes.get(piece.id)!, offset = positionValues.length / 3;
    boundaryByPiece.set(piece.id, refined.edgeVertices.map(chain => chain.map(i => offset + i)));
    refined.points.forEach(point => {
      const [x, y, z] = map(point, piece, layer);
      positionValues.push(x, y, z); materialCoordinates.push(point.x, point.y);
      grainAngles.push((piece.grainAngle + piece.rotation) * Math.PI / 180);
      massValues.push(Math.max(0.2, 240 / Math.max(40, draped.fabric.weight))); layerValues.push(layer);
    });
    refined.triangles.forEach(([a, b, c]) => indexValues.push(offset + a, offset + b, offset + c));
    pieceParticleRanges.push({ pieceId: piece.id, offset, count: refined.points.length, layer });
  });
  const positions = new Float32Array(positionValues), triangles = new Uint32Array(indexValues);
  onPhase?.("panel-placement");
  if (sewnConstruction && draped.fitBody.kind !== "imported-surface") {
    const groups = constructSewnClothLaunch(draped, positions, triangles, boundaryByPiece);
    if (supportFittingBands) for (const piece of draped.pieces) boundaryByPiece.get(piece.id)!.forEach((chain, edge) => {
      if (/^(neck(?:-|$)|waist$|attach-hood)/.test(piece.edgeNames[edge] ?? "")) for (const i of chain) for (const member of groups[i]) massValues[member] = 0;
    });
  }
  onPhase?.("sewn-surface-placement");
  const stretchStiffness = (stretch: number) => Math.min(0.995, 0.55 + (1 - Math.min(100, Math.max(0, stretch)) / 100) * 0.44);
  const constraints: ClothConstraint[] = buildClothConstraints(positions, triangles, stretchStiffness(draped.fabric.stretchWeft), 0.04 + draped.fabric.bend * 0.34, {
    coordinates: new Float32Array(materialCoordinates), grainAngles: new Float32Array(grainAngles),
    warpStiffness: stretchStiffness(draped.fabric.stretchWarp), weftStiffness: stretchStiffness(draped.fabric.stretchWeft), biasStiffness: stretchStiffness(draped.fabric.stretchBias),
  });
  const dist2 = (a: number, b: number) => (positions[a * 3] - positions[b * 3]) ** 2 + (positions[a * 3 + 1] - positions[b * 3 + 1]) ** 2 + (positions[a * 3 + 2] - positions[b * 3 + 2]) ** 2;
  let seamSamples = 0;
  for (const seam of draped.seams.filter(s => s.enabled)) {
    const aChain = boundaryByPiece.get(seam.a.pieceId)?.[seam.a.edgeIndex], bChain = boundaryByPiece.get(seam.b.pieceId)?.[seam.b.edgeIndex];
    if (!aChain?.length || !bChain?.length) throw new Error(`${seam.name} references a missing boundary edge`);
    const profile = seamPhysicsProfile(seam.type), rest = profile.gapMm * 0.001 + draped.fabric.thickness * 0.001;
    const samples = Math.max(aChain.length, bChain.length);
    const reverseB = dist2(aChain[0], bChain.at(-1)!) + dist2(aChain.at(-1)!, bChain[0]) < dist2(aChain[0], bChain[0]) + dist2(aChain.at(-1)!, bChain.at(-1)!);
    for (let k = 0; k < samples; k++) {
      const t = samples === 1 ? 0 : k / (samples - 1);
      constraints.push({ a: aChain[Math.round(t * (aChain.length - 1))], b: bChain[Math.round((reverseB ? 1 - t : t) * (bChain.length - 1))], rest, stiffness: profile.crossStiffness, kind: "seam", activationFrames: 45 });
      seamSamples++;
    }
    if (profile.longitudinalStiffness > 0) for (const chain of [aChain, bChain]) chain.slice(0, -1).forEach((i, k) => {
      const j = chain[k + 1];
      constraints.push({ a: i, b: j, rest: Math.sqrt(dist2(i, j)) * profile.lengthScale, stiffness: profile.longitudinalStiffness, kind: "seam", activationFrames: 45 });
    });
  }
  // Patches: every boundary particle on a closed edge is tacked to the nearest host particle (in pattern space).
  const byId = new Map(draped.pieces.map(p => [p.id, p]));
  const rangeOf = new Map(pieceParticleRanges.map(r => [r.pieceId, r]));
  for (const p of draped.pieces as Placed[]) {
    if (plan.get(p.id)?.type !== "patch") continue;
    const host = byId.get(p.place!.host)!, hr = rangeOf.get(host.id)!, hm = meshes.get(host.id)!, open = new Set(p.place!.open || []);
    boundaryByPiece.get(p.id)!.forEach((chain, edge) => {
      if (open.has(edge)) return;
      for (const i of chain) {
        const local = i - rangeOf.get(p.id)!.offset, q = patchToHost(meshes.get(p.id)!.points[local], p, host);
        let best = -1, bd = Infinity;
        hm.points.forEach((hp, k) => { const d = (hp.x - q.x) ** 2 + (hp.y - q.y) ** 2; if (d < bd) { bd = d; best = k; } });
        if (best >= 0 && bd < 40 * 40) { constraints.push({ a: i, b: hr.offset + best, rest: solverProfile.selfCollisionRadius * .8, stiffness: .9, kind: "seam", activationFrames: 45 }); seamSamples++; }
      }
    });
  }
  onPhase?.("constraints");
  return {
    positions, triangles, materialCoordinates: new Float32Array(materialCoordinates), inverseMass: new Float32Array(massValues),
    layers: new Uint16Array(layerValues), constraints, capsules, seamSamples, pieceParticleRanges,
    pieceBoundaries: Object.fromEntries(boundaryByPiece), solverProfile, unplaced,
  };
}
export { createGarmentLaunchMapper };
