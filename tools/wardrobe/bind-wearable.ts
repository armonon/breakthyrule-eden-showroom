// Prepares store garments as BTR wearables bound to ara3d's base mesh (see tools/character/ara-ext/wearables.ts).
//   $ARA_SRC/node_modules/.bin/tsx tools/wardrobe/bind-wearable.ts [construction or product ids...]
//
// For each construction in tools/wardrobe/wearables.json:
//  1. read the original store display GLB (never modified), weld and simplify every piece with meshoptimizer;
//  2. place it on ara3d's reference body (default parameters, A-pose): ground it, seat its shoulders on the body's,
//     turn its sleeves to the A-pose arm angle about the shoulder joint;
//  3. bind every vertex to the nearest base-mesh triangle of the matching body region (trunk cloth to the trunk,
//     sleeves to the arms, hoods to the neck and head): three base vertices, barycentric weights and an offset in the
//     triangle's frame, pushed out to a minimum clearance where the source sat inside the skin;
//  4. find the skin it fully covers (rays out along the body normals that hit the main cloth), less one ring at every
//     opening so collars, cuffs and hems never show a gap;
//  5. write assets/wardrobe/fit/<id>.json and the product materials and textures under assets/wardrobe/products/.
// Product decoration (prints, embroidered logos) is bound per product, so artwork keeps its source size and placement.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { REPO, ara, library } from '../character/ara-node.ts';

type V3 = [number, number, number];
const SPEC = JSON.parse(readFileSync(join(REPO, 'tools/wardrobe/wearables.json'), 'utf8'));
const PIN = JSON.parse(readFileSync(join(REPO, 'tools/character/ara-pin.json'), 'utf8'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

// ---------------------------------------------------------------- reference body
const { lib } = await library();
const { DEFAULT_PARAMS } = await ara('src/core/params.ts');
const { applyTargets, targetWeights } = await ara('src/core/morph.ts');
const { makeBody, REGION } = await ara('src/core/garments/body.ts');
const sliders = new Map(lib.catalog.sliders.flatMap((g: any) => g.sliders.map((s: any) => [s.id, s])));
const tw = targetWeights({ ...DEFAULT_PARAMS }, sliders); await lib.loadTargets([...tw.keys()]);
const C0: Float32Array = applyTargets(lib, tw);
let C: Float32Array = C0;
const REG: Uint8Array = lib.base.arrays.regions, FV: Uint32Array = lib.base.arrays.faceVerts, NV = C.length / 3, NF = FV.length / 4;
const body = makeBody(C0, new Float32Array(C0.length), REG, lib.base.meta.joints);
const skinV = (v: number) => REG[v] !== 255;
const tris: number[] = [], triFace: number[] = [];
for (let f = 0; f < NF; f++) {
  const q = [FV[f * 4], FV[f * 4 + 1], FV[f * 4 + 2], FV[f * 4 + 3]];
  if (!q.every(skinV)) continue;
  tris.push(q[0], q[1], q[2]); triFace.push(f);
  if (q[3] !== q[2] && q[3] !== q[0]) { tris.push(q[0], q[2], q[3]); triFace.push(f); }
}
let groundY = Infinity; for (let v = 0; v < NV; v++) if (skinV(v)) groundY = Math.min(groundY, C[v * 3 + 1]);
// Region classes for binding: trunk (neck, torso, hips), arms (upper/lower arm, hand), head, legs.
const CLASS: Record<number, string> = { [REGION.head]: 'head', [REGION.neck]: 'trunk', [REGION.torso]: 'trunk', [REGION.hips]: 'trunk', [REGION.upperarm]: 'arm', [REGION.lowerarm]: 'arm', [REGION.hand]: 'hand', [REGION.upperleg]: 'leg', [REGION.lowerleg]: 'leg', [REGION.foot]: 'foot' };
const triClass = (t: number) => CLASS[REG[tris[t * 3]]] ?? 'other';

const P = (v: number): V3 => [C[v * 3], C[v * 3 + 1], C[v * 3 + 2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// The body every placement and binding step works on: the reference body, or a copy with its arms raised to a
// garment's sleeve angle (see poseArms). Normals and the triangle grid follow it.
let N = new Float32Array(C0.length);
const CELL = 0.4, grid = new Map<string, number[]>();
const key = (x: number, y: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
function setBody(coords: Float32Array) {
  C = coords; N = new Float32Array(C.length); grid.clear();
  for (let t = 0; t < tris.length; t += 3) { const n = cross(sub(P(tris[t + 1]), P(tris[t])), sub(P(tris[t + 2]), P(tris[t]))); for (let k = 0; k < 3; k++) for (let d = 0; d < 3; d++) N[tris[t + k] * 3 + d] += n[d]; }
  for (let v = 0; v < NV; v++) { const n = norm([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]); N.set(n, v * 3); }
  for (let t = 0; t < tris.length / 3; t++) {
    const a = P(tris[t * 3]), b = P(tris[t * 3 + 1]), c = P(tris[t * 3 + 2]);
    const lo = [0, 1, 2].map((d) => Math.floor(Math.min(a[d], b[d], c[d]) / CELL)), hi = [0, 1, 2].map((d) => Math.floor(Math.max(a[d], b[d], c[d]) / CELL));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const kk = `${i},${j},${k}`; if (!grid.has(kk)) grid.set(kk, []); grid.get(kk)!.push(t); }
  }
}
// Arms raised (positive) or lowered about the shoulder joints in the body's frontal plane, by linear blend skinning with
// ara3d's own game rig and MakeHuman weights: display garments hold their sleeves higher than the A-pose, so the body is
// posed to the garment for binding; triangle-local offsets then bring the sleeves down with the arms on every body.
const { placeBones, baseSkin, skeletonDefs } = await ara('src/core/rig/rig.ts');
const rigDefs = skeletonDefs(lib, { type: 'game', face: false });
const rigJoint = (name: string): V3 => { const idx = lib.base.meta.joints[name], s: V3 = [0, 0, 0]; for (const v of idx) for (let d = 0; d < 3; d++) s[d] += C0[v * 3 + d]; return [s[0] / idx.length, s[1] / idx.length, s[2] / idx.length]; };
const rigBones = placeBones(rigDefs, rigJoint), rigSkin = baseSkin(lib, rigDefs);
function poseArms(raise: Record<number, number>) {
  const X: { R: number[]; t: V3 }[] = [];
  const mulMV = (R: number[], v: V3): V3 => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  const mulMM = (A: number[], B: number[]) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));
  rigBones.forEach((b: any, i: number) => {
    let x = b.parent >= 0 ? X[b.parent] : { R: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] as V3 };
    const side = b.name === 'LeftArm' ? 1 : b.name === 'RightArm' ? -1 : 0;
    if (side && raise[side]) {
      const a = raise[side] * side, c = Math.cos(a), sn = Math.sin(a), q = [c, -sn, 0, sn, c, 0, 0, 0, 1];
      const h = (() => { const r = mulMV(x.R, b.head as V3); return [r[0] + x.t[0], r[1] + x.t[1], r[2] + x.t[2]] as V3; })();
      const tq = mulMV(q, sub(x.t, h));
      x = { R: mulMM(q, x.R), t: [tq[0] + h[0], tq[1] + h[1], tq[2] + h[2]] };
    }
    X[i] = x;
  });
  const out = new Float32Array(C0.length);
  for (let v = 0; v < NV; v++) { const p: V3 = [C0[v * 3], C0[v * 3 + 1], C0[v * 3 + 2]]; let o: V3 = [0, 0, 0], ws = 0;
    for (let k = 0; k < 4; k++) { const w = rigSkin.w[v * 4 + k]; if (!w) continue; const x = X[rigSkin.j[v * 4 + k]], q = mulMV(x.R, p); o = [o[0] + (q[0] + x.t[0]) * w, o[1] + (q[1] + x.t[1]) * w, o[2] + (q[2] + x.t[2]) * w]; ws += w; }
    if (ws < 1e-6) o = p; else if (Math.abs(ws - 1) > 1e-4) o = [o[0] / ws, o[1] / ws, o[2] / ws];
    out.set(o, v * 3); }
  return out;
}
setBody(C0);
// Closest point on a triangle (Ericson), as barycentric weights.
function closest(p: V3, a: V3, b: V3, c: V3): [number, number, number] {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return [0, 1 - w, w]; }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return [1 - v - w, v, w];
}
function nearest(p: V3, ok: (t: number) => boolean) {
  const ci = p.map((x) => Math.floor(x / CELL)); let best = { t: -1, d: Infinity, w: [1, 0, 0] as [number, number, number] };
  for (let r = 0; r < 12; r++) {
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
      for (const t of grid.get(`${ci[0] + i},${ci[1] + j},${ci[2] + k}`) ?? []) {
        if (!ok(t)) continue;
        const a = P(tris[t * 3]), b = P(tris[t * 3 + 1]), c = P(tris[t * 3 + 2]), w = closest(p, a, b, c);
        const q: V3 = [w[0] * a[0] + w[1] * b[0] + w[2] * c[0], w[0] * a[1] + w[1] * b[1] + w[2] * c[1], w[0] * a[2] + w[1] * b[2] + w[2] * c[2]], d = Math.hypot(...sub(p, q));
        if (d < best.d) best = { t, d, w };
      }
    }
    if (best.t >= 0 && best.d < r * CELL) break;
  }
  return best;
}
const frame = (t: number) => { const a = P(tris[t * 3]), b = P(tris[t * 3 + 1]), c = P(tris[t * 3 + 2]), e1 = norm(sub(b, a)), n = norm(cross(sub(b, a), sub(c, a))); return { a, b, c, e1, n, e2: cross(n, e1) }; };

// ---------------------------------------------------------------- source garments
interface Piece { name: string; key: string; role: string; pos: Float32Array; uv: Float32Array | null; index: Uint32Array; prim: Primitive; }
function readPieces(doc: any): { name: string; prim: Primitive; matrix: number[] }[] {
  const out: any[] = [];
  for (const node of doc.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; for (const prim of mesh.listPrimitives()) out.push({ name: node.getName(), prim, matrix: node.getWorldMatrix() }); }
  return out;
}
// Weld by position (+uv) and simplify with meshoptimizer; positions in decimetres on the reference body's ground.
function prepare(src: { name: string; prim: Primitive; matrix: number[] }, ratio: number, error = 0.004): { pos: Float32Array; uv: Float32Array | null; index: Uint32Array } {
  const pa = src.prim.getAttribute('POSITION')!, ua = src.prim.getAttribute('TEXCOORD_0'), ia = src.prim.getIndices(), m = src.matrix;
  const n = pa.getCount(), pos0 = new Float32Array(n * 3), uv0 = ua ? new Float32Array(n * 2) : null, e: number[] = [];
  for (let i = 0; i < n; i++) { pa.getElement(i, e); const [x, y, z] = e; pos0[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; pos0[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; pos0[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; if (ua && uv0) { ua.getElement(i, e); uv0[i * 2] = e[0]; uv0[i * 2 + 1] = e[1]; } }
  let idx0 = ia ? Uint32Array.from(ia.getArray()!) : Uint32Array.from({ length: n }, (_, i) => i);
  // Weld vertices that share position and uv (source meshes are split per face corner).
  const map = new Map<string, number>(), remap = new Uint32Array(n), pos: number[] = [], uv: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(pos0[i * 3] * 1e5)},${Math.round(pos0[i * 3 + 1] * 1e5)},${Math.round(pos0[i * 3 + 2] * 1e5)}` + (uv0 ? `,${Math.round(uv0[i * 2] * 1e4)},${Math.round(uv0[i * 2 + 1] * 1e4)}` : '');
    let j = map.get(k); if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(pos0[i * 3], pos0[i * 3 + 1], pos0[i * 3 + 2]); if (uv0) uv.push(uv0[i * 2], uv0[i * 2 + 1]); }
    remap[i] = j;
  }
  idx0 = idx0.map((i) => remap[i]);
  const P32 = new Float32Array(pos);
  let index = idx0;
  if (ratio < 1) {
    const target = Math.max(36, Math.floor((idx0.length * ratio) / 3) * 3);
    const [simplified] = MeshoptSimplifier.simplify(idx0, P32, 3, target, error, ['LockBorder']);
    index = simplified;
  }
  // Compact to the vertices still used; to decimetres on the body's ground.
  const used = new Map<number, number>(), outP: number[] = [], outU: number[] = [];
  const outI = Uint32Array.from(index, (i) => { let j = used.get(i); if (j === undefined) { j = used.size; used.set(i, j); outP.push(P32[i * 3] * 10, P32[i * 3 + 1] * 10 + groundY, P32[i * 3 + 2] * 10); if (uv0) outU.push(uv[i * 2], 1 - uv[i * 2 + 1]); } return j; });
  return { pos: new Float32Array(outP), uv: uv0 ? new Float32Array(outU) : null, index: outI };
}

// ---------------------------------------------------------------- placement on the reference body
function columnTop(points: Float32Array, x0: number, x1: number, isBody: boolean) {
  // Highest point in a narrow column over the shoulder (|x| in [x0, x1], |z| < 0.6 dm).
  let top = -Infinity;
  if (isBody) { for (let v = 0; v < NV; v++) if (skinV(v) && REG[v] !== REGION.head && Math.abs(C[v * 3]) >= x0 && Math.abs(C[v * 3]) <= x1 && Math.abs(C[v * 3 + 2] - body.L.torsoZ) < 0.6) top = Math.max(top, C[v * 3 + 1]); }
  else for (let i = 0; i < points.length; i += 3) if (Math.abs(points[i]) >= x0 && Math.abs(points[i]) <= x1 && Math.abs(points[i + 2] - body.L.torsoZ) < 0.6) top = Math.max(top, points[i + 1]);
  return top;
}
function placement(spec: any, main: Float32Array) {
  const sx = body.L.shoulderX;
  // Seat: the cloth's top over the shoulder rests `ease` above the body's (mean over three columns).
  let dy = 0;
  if (spec.seatDy !== undefined) dy = spec.seatDy;
  else if (spec.seat !== false) { const cols = [[0.55, 0.75], [0.75, 0.95], [0.95, 1.15]].map(([a, b]) => columnTop(new Float32Array(), a * sx, b * sx, true) + (spec.ease ?? 0.06) - columnTop(main, a * sx, b * sx, false)); dy = cols.reduce((s, x) => s + x, 0) / cols.length; }
  const sleeves: Record<number, { pivot: V3; angle: number; current: number; from: number; to: number }> = {};
  if (spec.sleeves) for (const s of [1, -1]) {
    const sh = body.joint(s > 0 ? 'upperarm01.L____head' : 'upperarm01.R____head'), el = body.joint(s > 0 ? 'lowerarm01.L____head' : 'lowerarm01.R____head');
    const target = Math.atan2(el[1] - sh[1], (el[0] - sh[0]) * s);
    // Sleeve axis of the cloth: from the middle of the armhole slice to the middle of the outermost slice (a short
    // sleeve's opening is as tall as the sleeve is long, so a principal-axis fit is ambiguous).
    let maxX = 0; for (let i = 0; i < main.length; i += 3) maxX = Math.max(maxX, main[i] * s);
    const mean = (lo: number, hi: number) => { let x = 0, y = 0, n = 0; for (let i = 0; i < main.length; i += 3) { const xs = main[i] * s; if (xs >= lo && xs <= hi) { x += xs; y += main[i + 1] + dy; n++; } } return [x / n, y / n]; };
    // From the shoulder joint to the outermost band of cloth: the cuff of a long sleeve (hanging or raised) or the
    // opening of a short one; a boxy body's side panels never reach that far out.
    const far = mean(maxX - 0.3, maxX), dir = [far[0] - sh[0] * s, far[1] - sh[1]];
    const current = Math.atan2(dir[1], dir[0]);
    sleeves[s] = { pivot: [sh[0], sh[1], sh[2]], angle: target - current, current, from: sx * 0.7, to: sx * 1.0 };
  }
  // Depth: display garments are modelled flatter than a body and centred on z = 0. Per height, centre the cloth on the
  // trunk and give it at least `easeZ` in front and behind, keeping its own shape (a reference-body fit correction).
  const slices: { y: number; bc: number; cc: number; sz: number }[] = [];
  if (spec.depthFit !== false) {
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < main.length; i += 3) if (Math.abs(main[i]) < sx) { lo = Math.min(lo, main[i + 1] + dy); hi = Math.max(hi, main[i + 1] + dy); }
    hi = Math.min(hi, body.L.neckY);
    for (let y = lo; y <= hi + 1e-6; y += 0.4) {
      let b0 = Infinity, b1 = -Infinity, c0 = Infinity, c1 = -Infinity;
      for (let v = 0; v < NV; v++) if (skinV(v) && [REGION.torso, REGION.hips, REGION.neck].includes(REG[v]) && Math.abs(C[v * 3 + 1] - y) < 0.25 && Math.abs(C[v * 3]) < sx * 0.8) { b0 = Math.min(b0, C[v * 3 + 2]); b1 = Math.max(b1, C[v * 3 + 2]); }
      for (let i = 0; i < main.length; i += 3) if (Math.abs(main[i + 1] + dy - y) < 0.25 && Math.abs(main[i]) < sx * 0.8) { c0 = Math.min(c0, main[i + 2]); c1 = Math.max(c1, main[i + 2]); }
      if (!Number.isFinite(b0) || !Number.isFinite(c0)) continue;
      slices.push({ y, bc: (b0 + b1) / 2, cc: (c0 + c1) / 2, sz: Math.max(1, (b1 - b0 + 2 * (spec.easeZ ?? 0.15)) / (c1 - c0)) });
    }
  }
  return { dy, sleeves, slices };
}
function depthAt(slices: { y: number; bc: number; cc: number; sz: number }[], y: number) {
  if (!slices.length) return { bc: 0, cc: 0, sz: 1 };
  if (y <= slices[0].y) return slices[0]; const last = slices[slices.length - 1]; if (y >= last.y) return last;
  for (let i = 1; i < slices.length; i++) if (y <= slices[i].y) { const a = slices[i - 1], b = slices[i], t = (y - a.y) / (b.y - a.y); return { bc: a.bc + (b.bc - a.bc) * t, cc: a.cc + (b.cc - a.cc) * t, sz: a.sz + (b.sz - a.sz) * t }; }
  return last;
}
function place(pos: Float32Array, pl: ReturnType<typeof placement>) {
  const out = new Float32Array(pos.length), sleeveW = new Float32Array(pos.length / 3);
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i], y = pos[i + 1] + pl.dy, z = pos[i + 2]; const s = x >= 0 ? 1 : -1, sl = pl.sleeves[s];
    { const d = depthAt(pl.slices, y); z = d.bc + (z - d.cc) * d.sz; }
    // Sleeve membership: outward of the shoulder and within the sleeve's angle about the shoulder joint, so the side
    // panels of a wide body (which reach past the shoulder line lower down) stay where they are.
    const sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    if (sl) { const ang = Math.atan2(y - sl.pivot[1], (x - sl.pivot[0]) * s), w = sm(sl.from, sl.to, x * s) * sm(sl.current - 0.9, sl.current - 0.45, ang), a = sl.angle * w * s, dx = x - sl.pivot[0], dyy = y - sl.pivot[1];
      x = sl.pivot[0] + dx * Math.cos(a) - dyy * Math.sin(a); y = sl.pivot[1] + dx * Math.sin(a) + dyy * Math.cos(a); sleeveW[i / 3] = w; }
    out[i] = x; out[i + 1] = y; out[i + 2] = z;
  }
  return { pos: out, sleeveW };
}

// ---------------------------------------------------------------- binding
interface Binding { refs: Uint32Array; bary: Float32Array; off: Float32Array; refs2?: Uint32Array; bary2?: Float32Array; off2?: Float32Array; mix?: Float32Array; pushed?: number; maxOff?: number }
const frameOf = (r: ArrayLike<number>, j: number) => { const a = P(r[j * 3]), b = P(r[j * 3 + 1]), c = P(r[j * 3 + 2]), e1 = norm(sub(b, a)), n = norm(cross(sub(b, a), sub(c, a))); return { a, b, c, e1, n, e2: cross(n, e1) }; };
function bind(pos: Float32Array, sleeveW: Float32Array, spec: any, part: any, index?: Uint32Array): Binding {
  const n = pos.length / 3, clear = part.clearance ?? spec.clearance ?? 0.035; let pushed = 0, maxOff = 0;
  const allow = (cls: string[]) => (t: number) => cls.includes(triClass(t));
  // One binding to a class of skin: nearest triangle, barycentric weights, offset in the triangle's frame.
  const one = (classes: string[], P0: Float32Array) => { const refs = new Uint32Array(n * 3), bary = new Float32Array(n * 3), off = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const p: V3 = [P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]], hit = nearest(p, allow(classes)); if (hit.t < 0) throw Error(`No body triangle for ${part.key} vertex ${i}`);
      const f = frame(hit.t), w = hit.w, q: V3 = [0, 1, 2].map((d) => w[0] * f.a[d] + w[1] * f.b[d] + w[2] * f.c[d]) as V3, dvec = sub(p, q);
      // Offset in world axes from the skin point (stable for cloth that hangs far from the body), with any lift along the skin normal.
      const o: V3 = [dvec[0] + f.n[0] * (part.lift ?? 0), dvec[1] + f.n[1] * (part.lift ?? 0), dvec[2] + f.n[2] * (part.lift ?? 0)];
      maxOff = Math.max(maxOff, Math.hypot(...o)); refs.set([tris[hit.t * 3], tris[hit.t * 3 + 1], tris[hit.t * 3 + 2]], i * 3); bary.set(w, i * 3); off.set(o, i * 3); }
    return { refs, bary, off }; };
  // First keep clear of every part of the skin (a shoulder cap must clear the deltoid whatever it is bound to).
  const Q = new Float32Array(pos);
  for (let i = 0; i < n; i++) { let p: V3 = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]];
    for (let pass = 0; pass < 2; pass++) { const any = nearest(p, () => true); if (any.t < 0) break; const f0 = frame(any.t), q0: V3 = [0, 1, 2].map((d) => any.w[0] * f0.a[d] + any.w[1] * f0.b[d] + any.w[2] * f0.c[d]) as V3, h = dot(sub(p, q0), f0.n); if (h >= clear) break; p = [p[0] + f0.n[0] * (clear - h), p[1] + f0.n[1] * (clear - h), p[2] + f0.n[2] * (clear - h)]; pushed++; }
    Q.set(p, i * 3); }
  if (!(spec.sleeves && !part.bindTo && index)) return { ...one(part.bindTo ?? spec.trunk ?? ['trunk'], Q), pushed, maxOff };
  // Sleeved cloth gets two bindings, to the arm and to the trunk, and a weight between them. The runtime arm angle is
  // not the binding pose's, so cloth bound to only one or the other would tear along the boundary; blended, the body
  // panel stays with the trunk, the sleeve follows the arm, and the armhole and underarm stretch smoothly between.
  // The weight starts as "clearly nearer the arm than the trunk" and is diffused over the cloth's own connectivity.
  let m = new Float32Array(n);
  for (let i = 0; i < n; i++) { const q: V3 = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], ha = nearest(q, allow(['arm'])), ht = nearest(q, allow(['trunk'])); m[i] = ha.t >= 0 && ha.d + (spec.armBias ?? 0.3) < ht.d ? 1 : 0; }
  const nb: number[][] = Array.from({ length: n }, () => []);
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) { nb[index[t + k]].push(index[t + (k + 1) % 3]); nb[index[t + (k + 1) % 3]].push(index[t + k]); }
  { const same = new Map<string, number[]>(); for (let i = 0; i < n; i++) { const k = `${Math.round(pos[i * 3] * 200)},${Math.round(pos[i * 3 + 1] * 200)},${Math.round(pos[i * 3 + 2] * 200)}`; if (!same.has(k)) same.set(k, []); same.get(k)!.push(i); }
    for (const g of same.values()) for (let k = 1; k < g.length; k++) { nb[g[0]].push(g[k]); nb[g[k]].push(g[0]); } }
  if (part.wholePieces) {
    // Separate pieces of one part (two cuffs and a hem band) each go wholly to the arm or to the trunk.
    // Pieces are found by position, not by the mesh's own vertices: UV seams split one cuff into many islands.
    const same = new Map<string, number[]>(); for (let i = 0; i < n; i++) { const k = `${Math.round(pos[i * 3] * 200)},${Math.round(pos[i * 3 + 1] * 200)},${Math.round(pos[i * 3 + 2] * 200)}`; if (!same.has(k)) same.set(k, []); same.get(k)!.push(i); }
    for (const g of same.values()) for (let k = 1; k < g.length; k++) { nb[g[0]].push(g[k]); nb[g[k]].push(g[0]); }
    const comp = new Int32Array(n).fill(-1); let nc = 0;
    for (let i = 0; i < n; i++) if (comp[i] < 0) { const stack = [i]; comp[i] = nc; while (stack.length) { const v = stack.pop()!; for (const j of nb[v]) if (comp[j] < 0) { comp[j] = nc; stack.push(j); } } nc++; }
    if (process.env.DEBUG_COVER) console.log('   pieces of', part.key, nc);
    const sum = new Float32Array(nc), cnt = new Float32Array(nc); for (let i = 0; i < n; i++) { sum[comp[i]] += m[i]; cnt[comp[i]]++; }
    for (let i = 0; i < n; i++) m[i] = sum[comp[i]] / cnt[comp[i]] > 0.5 ? 1 : 0;
  } else {
    for (let it = 0; it < (spec.blendPasses ?? 40); it++) { const next = new Float32Array(n); for (let i = 0; i < n; i++) { let sm = m[i]; for (const j of nb[i]) sm += m[j]; next[i] = sm / (nb[i].length + 1); } m = next; }
    for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (m[i] - 0.15) / 0.7)); m[i] = t * t * (3 - 2 * t); }
  }
  const A = one(['arm'], Q), B = one(['trunk'], Q);
  return { refs: A.refs, bary: A.bary, off: A.off, refs2: B.refs, bary2: B.bary, off2: B.off, mix: m, pushed, maxOff };
}
// Decoration and stitching follow the cloth: each vertex takes the binding(s) and blend weight of the nearest cloth
// vertex, and that vertex's offset plus its own displacement from it in the same triangle frame, kept at least `lift`
// outside the cloth along the normal. Prints, embroidery and seams then move exactly with the fabric they are on.
function bindToCloth(pos: Float32Array, cloth: { pos: Float32Array; b: Binding }[], lift: number): Binding {
  const cell = 0.3, g = new Map<string, [number, number][]>();
  cloth.forEach((c, ci) => { for (let i = 0; i < c.pos.length / 3; i++) { const k = `${Math.floor(c.pos[i * 3] / cell)},${Math.floor(c.pos[i * 3 + 1] / cell)},${Math.floor(c.pos[i * 3 + 2] / cell)}`; if (!g.has(k)) g.set(k, []); g.get(k)!.push([ci, i]); } });
  const n = pos.length / 3, dual = cloth.some((c) => c.b.mix), mk = () => ({ refs: new Uint32Array(n * 3), bary: new Float32Array(n * 3), off: new Float32Array(n * 3) }), A = mk(), B = mk(), mix = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p: V3 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], ci = p.map((x) => Math.floor(x / cell)); let best: [number, number] | null = null, bd = Infinity;
    for (let r = 0; r < 8 && !(best && bd < r * cell); r++) for (let a = -r; a <= r; a++) for (let bb = -r; bb <= r; bb++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(bb), Math.abs(c)) !== r) continue;
      for (const [k, j] of g.get(`${ci[0] + a},${ci[1] + bb},${ci[2] + c}`) ?? []) { const q = cloth[k].pos, d = Math.hypot(p[0] - q[j * 3], p[1] - q[j * 3 + 1], p[2] - q[j * 3 + 2]); if (d < bd) { bd = d; best = [k, j]; } } }
    if (!best) throw Error('Decoration vertex far from the cloth.');
    const [k, j] = best, cb = cloth[k].b, d = sub(p, [cloth[k].pos[j * 3], cloth[k].pos[j * 3 + 1], cloth[k].pos[j * 3 + 2]]);
    const copy = (to: ReturnType<typeof mk>, refs: Uint32Array, bary: Float32Array, off: Float32Array) => { const f = frameOf(refs, j); to.refs.set(refs.subarray(j * 3, j * 3 + 3), i * 3); to.bary.set(bary.subarray(j * 3, j * 3 + 3), i * 3);
      const up = Math.max(0, lift - dot(d, f.n)); for (let k = 0; k < 3; k++) to.off[i * 3 + k] = off[j * 3 + k] + d[k] + f.n[k] * up; };
    copy(A, cb.refs, cb.bary, cb.off);
    if (dual) { if (cb.mix) { copy(B, cb.refs2!, cb.bary2!, cb.off2!); mix[i] = cb.mix[j]; } else { copy(B, cb.refs, cb.bary, cb.off); mix[i] = 1; } }
  }
  return dual ? { ...A, refs2: B.refs, bary2: B.bary, off2: B.off, mix } : A;
}
// Positions as the worker rebuilds them on the reference body (after clearance), for coverage checks.
function rebuild(b: Binding) {
  const n = b.refs.length / 3, out = new Float32Array(n * 3);
  const at = (refs: Uint32Array, bary: Float32Array, off: Float32Array, i: number): V3 => { const f = frameOf(refs, i); return [0, 1, 2].map((d) => bary[i * 3] * f.a[d] + bary[i * 3 + 1] * f.b[d] + bary[i * 3 + 2] * f.c[d] + off[i * 3 + d]) as V3; };
  for (let i = 0; i < n; i++) { const pa = at(b.refs, b.bary, b.off, i); if (b.mix) { const pb = at(b.refs2!, b.bary2!, b.off2!, i), m = b.mix[i]; out.set([0, 1, 2].map((d) => m * pa[d] + (1 - m) * pb[d]), i * 3); } else out.set(pa, i * 3); }
  return out;
}
// Drop vertices no triangle uses any more.
function compact<T extends { pos: Float32Array; uv: Float32Array | null; index: Uint32Array; sleeveW: Float32Array }>(m: T): T {
  const map = new Map<number, number>(), P: number[] = [], U: number[] = [], W: number[] = [];
  const index = Uint32Array.from(m.index, (i) => { let j = map.get(i); if (j === undefined) { j = map.size; map.set(i, j); P.push(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); if (m.uv) U.push(m.uv[i * 2], m.uv[i * 2 + 1]); W.push(m.sleeveW[i]); } return j; });
  return { ...m, pos: new Float32Array(P), uv: m.uv ? new Float32Array(U) : null, index, sleeveW: new Float32Array(W) };
}
// Solidified cloth has an inner shell facing the skin: keep only triangles that face away from the body (the outer
// shell is drawn double-sided, so openings still show the inside).
function outerShell(pos: Float32Array, index: Uint32Array) {
  const nt = index.length / 3, out = new Float32Array(nt);
  // Vertices welded by position, so faces across a UV seam are neighbours.
  const wid = new Uint32Array(pos.length / 3), seen = new Map<string, number>();
  for (let i = 0; i < wid.length; i++) { const k = `${Math.round(pos[i * 3] * 200)},${Math.round(pos[i * 3 + 1] * 200)},${Math.round(pos[i * 3 + 2] * 200)}`; let j = seen.get(k); if (j === undefined) { j = seen.size; seen.set(k, j); } wid[i] = j; }
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => [pos[index[t * 3 + k] * 3], pos[index[t * 3 + k] * 3 + 1], pos[index[t * 3 + k] * 3 + 2]] as V3);
    const m: V3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], n = norm(cross(sub(b, a), sub(c, a)));
    const hit = nearest(m, (tt) => ['trunk', 'arm', 'head'].includes(triClass(tt))), f = frame(hit.t), q: V3 = [0, 1, 2].map((d) => hit.w[0] * f.a[d] + hit.w[1] * f.b[d] + hit.w[2] * f.c[d]) as V3;
    const dv = sub(m, q), len = Math.hypot(...dv); out[t] = dot(n, len > 1e-6 ? norm(dv) : f.n);
  }
  // Solid cloth is two sheets joined only at its rims (hems, cuffs, collar), where the surface turns sharply. Cut the
  // face graph at sharp edges, and judge each resulting sheet as a whole by its area-weighted verdict: a sleeve face
  // hanging beside the trunk can be misjudged alone, but its sheet cannot.
  const fn: V3[] = [], area = new Float32Array(nt);
  for (let t = 0; t < nt; t++) { const [a, b, c] = [0, 1, 2].map((k) => [pos[index[t * 3 + k] * 3], pos[index[t * 3 + k] * 3 + 1], pos[index[t * 3 + k] * 3 + 2]] as V3), cr = cross(sub(b, a), sub(c, a)); area[t] = Math.hypot(...cr) / 2; fn.push(norm(cr)); }
  const edge = new Map<string, number[]>();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = wid[index[t * 3 + k]], b = wid[index[t * 3 + (k + 1) % 3]], key = a < b ? `${a},${b}` : `${b},${a}`; if (!edge.has(key)) edge.set(key, []); edge.get(key)!.push(t); }
  const nbF: number[][] = Array.from({ length: nt }, () => []);
  for (const ts of edge.values()) if (ts.length === 2 && dot(fn[ts[0]], fn[ts[1]]) > 0.35) { nbF[ts[0]].push(ts[1]); nbF[ts[1]].push(ts[0]); }
  const sheet = new Int32Array(nt).fill(-1); let ns = 0; const score: number[] = [], size: number[] = [];
  for (let t = 0; t < nt; t++) if (sheet[t] < 0) { const stack = [t]; sheet[t] = ns; let sc = 0, ar = 0; while (stack.length) { const u = stack.pop()!; sc += out[u] * area[u]; ar += area[u]; for (const w2 of nbF[u]) if (sheet[w2] < 0) { sheet[w2] = ns; stack.push(w2); } } score.push(sc / (ar || 1)); size.push(ar); ns++; }
  let v = Float32Array.from({ length: nt }, (_, t) => score[sheet[t]]);
  const total = size.reduce((a, b) => a + b, 0);
  if (Math.max(...size) > total * 0.7) {
    // No sharp rim (a rounded raw hem): the two sheets are one piece, so vote face by face among edge neighbours.
    const all: number[][] = Array.from({ length: nt }, () => []); for (const ts of edge.values()) if (ts.length === 2) { all[ts[0]].push(ts[1]); all[ts[1]].push(ts[0]); }
    v = out; for (let it = 0; it < 6; it++) { const nx = new Float32Array(nt); for (let t = 0; t < nt; t++) { let sm = v[t] * 2; for (const u of all[t]) sm += v[u]; nx[t] = sm / (all[t].length + 2); } v = nx; }
  }
  if (process.env.DEBUG_COVER) console.log('   sheets', ns, 'largest', [...size].sort((a, b) => b - a).slice(0, 4).map((x) => x.toFixed(1)).join(' '));
  const keep: number[] = []; for (let t = 0; t < nt; t++) if (v[t] >= 0) keep.push(index[t * 3], index[t * 3 + 1], index[t * 3 + 2]);
  return Uint32Array.from(keep);
}
// Moves every vertex that is inside the skin, or nearer than `clear`, out along the skin normal.
function pushClear(pos: Float32Array, clear: number) {
  const Q = new Float32Array(pos); let pushed = 0;
  for (let i = 0; i < Q.length / 3; i++) { let p: V3 = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], moved = false;
    for (let pass = 0; pass < 3; pass++) { const any = nearest(p, () => true); if (any.t < 0) break; const f0 = frame(any.t), q0: V3 = [0, 1, 2].map((d) => any.w[0] * f0.a[d] + any.w[1] * f0.b[d] + any.w[2] * f0.c[d]) as V3, h = dot(sub(p, q0), f0.n); if (h >= clear) break; p = [p[0] + f0.n[0] * (clear - h), p[1] + f0.n[1] * (clear - h), p[2] + f0.n[2] * (clear - h)]; moved = true; }
    if (moved) { pushed++; Q.set(p, i * 3); } }
  return { pos: Q, pushed };
}
// Blender settles the main cloth on the posed body (tools/wardrobe/settle-cloth.py): gravity, the body as a collider,
// heavy-cotton stiffness. The cloth is welded by position for the solver (UV seams must not open) and the result is
// mapped back to every vertex. Cached by content under tools/wardrobe/.work/.
function settle(cid: string, pos: Float32Array, index: Uint32Array, spec: any): Float32Array {
  const blender = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
  const wid = new Uint32Array(pos.length / 3), seen = new Map<string, number>(), wv: number[] = [];
  for (let i = 0; i < wid.length; i++) { const k = `${Math.round(pos[i * 3] * 200)},${Math.round(pos[i * 3 + 1] * 200)},${Math.round(pos[i * 3 + 2] * 200)}`; let j = seen.get(k); if (j === undefined) { j = seen.size; seen.set(k, j); wv.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); } wid[i] = j; }
  const wf: number[] = []; for (let t = 0; t < index.length; t += 3) { const a = wid[index[t]], b = wid[index[t + 1]], c = wid[index[t + 2]]; if (a !== b && b !== c && a !== c) wf.push(a, b, c); }
  const bv: number[] = [], bmap = new Map<number, number>(), bf: number[] = [];
  for (const v of tris) { let j = bmap.get(v); if (j === undefined) { j = bmap.size; bmap.set(v, j); bv.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); } bf.push(j); }
  const input = JSON.stringify({ unit: 0.1, body: { v: bv.map((x) => +x.toFixed(4)), f: bf }, cloth: { v: wv.map((x) => +x.toFixed(4)), f: wf }, ...(spec.settle || {}) });
  const dir = join(REPO, 'tools/wardrobe/.work'), hash = createHash('sha256').update(input).update(readFileSync(join(REPO, 'tools/wardrobe/settle-cloth.py'))).digest('hex').slice(0, 16), fin = join(dir, `${cid}-${hash}.in.json`), fout = join(dir, `${cid}-${hash}.out.json`);
  mkdirSync(dir, { recursive: true });
  if (!existsSync(fout)) { writeFileSync(fin, input); const log = execFileSync(blender, ['-b', '--factory-startup', '--python', join(REPO, 'tools/wardrobe/settle-cloth.py'), '--', fin, fout], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); console.log('  ' + (log.split('\n').find((l) => l.startsWith('settled')) || 'blender ran')); }
  const sv: number[] = JSON.parse(readFileSync(fout, 'utf8')).v, out = new Float32Array(pos.length);
  // The solver's result is taken as a displacement, limited (a settle is centimetres; more is the solver losing a
  // sleeve between arm and trunk) and smoothed over the welded cloth, so a local blow-up cannot become a spike.
  const nw = wv.length / 3, D = new Float32Array(nw * 3), cap = spec.settleCap ?? 0.8;
  for (let i = 0; i < nw; i++) { const d = [0, 1, 2].map((k) => sv[i * 3 + k] - wv[i * 3 + k]), l = Math.hypot(...d), f = l > cap ? cap / l : 1; for (let k = 0; k < 3; k++) D[i * 3 + k] = d[k] * f; }
  const nbw: number[][] = Array.from({ length: nw }, () => []); for (let t = 0; t < wf.length; t += 3) for (let k = 0; k < 3; k++) { nbw[wf[t + k]].push(wf[t + (k + 1) % 3]); nbw[wf[t + (k + 1) % 3]].push(wf[t + k]); }
  let E = D; for (let it = 0; it < (spec.settleSmooth ?? 4); it++) { const N2 = new Float32Array(nw * 3); for (let i = 0; i < nw; i++) for (let k = 0; k < 3; k++) { let sm = E[i * 3 + k]; for (const j of nbw[i]) sm += E[j * 3 + k]; N2[i * 3 + k] = sm / (nbw[i].length + 1); } E = N2; }
  for (let i = 0; i < wid.length; i++) for (let d = 0; d < 3; d++) out[i * 3 + d] = wv[wid[i] * 3 + d] + E[wid[i] * 3 + d];
  return pushClear(out, spec.clearance ?? 0.035).pos;
}
// Pieces that are not simulated (rib, hood, pouch, seams) move with the cloth: each vertex takes the displacement of the
// nearest main-cloth vertex.
function follow(pos: Float32Array, before: Float32Array, after: Float32Array): Float32Array {
  const cell = 0.4, g = new Map<string, number[]>();
  for (let i = 0; i < before.length / 3; i++) { const k = `${Math.floor(before[i * 3] / cell)},${Math.floor(before[i * 3 + 1] / cell)},${Math.floor(before[i * 3 + 2] / cell)}`; if (!g.has(k)) g.set(k, []); g.get(k)!.push(i); }
  const out = new Float32Array(pos);
  for (let i = 0; i < pos.length / 3; i++) { const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], ci = p.map((x) => Math.floor(x / cell)); let best = -1, bd = Infinity;
    for (let r = 0; r < 8 && !(best >= 0 && bd < r * cell); r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) !== r) continue;
      for (const j of g.get(`${ci[0] + a},${ci[1] + b},${ci[2] + c}`) ?? []) { const d = Math.hypot(p[0] - before[j * 3], p[1] - before[j * 3 + 1], p[2] - before[j * 3 + 2]); if (d < bd) { bd = d; best = j; } } }
    if (best >= 0) for (let d = 0; d < 3; d++) out[i * 3 + d] += after[best * 3 + d] - before[best * 3 + d]; }
  return out;
}
// Skin fully covered by the cloth: per body vertex, a ray along its normal meets the cloth within `reach`.
function caster(pieces: { pos: Float32Array; index: Uint32Array }[], reach = 1.6) {
  const tri: V3[][] = [], g = new Map<string, number[]>(), cell = 0.5;
  for (const pc of pieces) for (let t = 0; t < pc.index.length; t += 3) { const v = [0, 1, 2].map((k) => [pc.pos[pc.index[t + k] * 3], pc.pos[pc.index[t + k] * 3 + 1], pc.pos[pc.index[t + k] * 3 + 2]] as V3); const id = tri.length; tri.push(v);
    const lo = [0, 1, 2].map((d) => Math.floor(Math.min(v[0][d], v[1][d], v[2][d]) / cell)), hi = [0, 1, 2].map((d) => Math.floor(Math.max(v[0][d], v[1][d], v[2][d]) / cell));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const kk = `${i},${j},${k}`; if (!g.has(kk)) g.set(kk, []); g.get(kk)!.push(id); } }
  const hitRay = (o: V3, d: V3) => { const seen = new Set<number>();
    for (let s = 0; s <= reach; s += cell * 0.5) { const p: V3 = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
      for (const id of g.get(`${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${Math.floor(p[2] / cell)}`) ?? []) { if (seen.has(id)) continue; seen.add(id); const [a, b, c] = tri[id];
        const e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) continue; const f = 1 / det, sv = sub(o, a), u = f * dot(sv, h); if (u < 0 || u > 1) continue; const q = cross(sv, e1), v = f * dot(d, q); if (v < 0 || u + v > 1) continue; const t = f * dot(e2, q); if (t > -0.02 && t < reach) return true; } }
    return false; };
  return hitRay;
}
function coverage(pieces: { pos: Float32Array; index: Uint32Array }[], reach = 1.6) {
  const hitRay = caster(pieces, reach);
  const covered = new Uint8Array(NV);
  for (let v = 0; v < NV; v++) if (skinV(v)) covered[v] = hitRay(P(v), [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]) ? 1 : 0;
  const hidden = new Uint8Array(NF);
  for (let f = 0; f < NF; f++) hidden[f] = [0, 1, 2, 3].every((k) => covered[FV[f * 4 + k]]) ? 1 : 0;
  // One ring back from every opening, so an edge of skin always stays under the cloth's edge.
  const edge = new Uint8Array(NV); for (let f = 0; f < NF; f++) if (!hidden[f]) for (let k = 0; k < 4; k++) edge[FV[f * 4 + k]] = 1;
  const out: number[] = []; for (let f = 0; f < NF; f++) if (hidden[f] && ![0, 1, 2, 3].some((k) => edge[FV[f * 4 + k]])) out.push(f);
  if (process.env.DEBUG_COVER) { let cv = 0, torso = 0, ct = 0; for (let v = 0; v < NV; v++) { cv += covered[v]; if (REG[v] === REGION.torso) { torso++; ct += covered[v]; } } console.log('   coverage: covered verts', cv, 'torso', ct, '/', torso, 'hidden faces before ring', hidden.reduce((s, x) => s + x, 0)); }
  return Uint32Array.from(out);
}
const b64 = (arrays: ArrayBufferView[]) => Buffer.concat(arrays.map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))).toString('base64');

// ---------------------------------------------------------------- materials and textures
const textureCache = new Map<string, string>();
async function saveTexture(tex: any, dir: string, name: string, maxSize: number, kind: 'color' | 'normal') {
  const img = tex.getImage(); if (!img) return undefined;
  const hash = createHash('sha256').update(img).digest('hex').slice(0, 12), file = `${name}-${hash}.webp`, k = `${dir}/${file}`;
  if (textureCache.has(hash + dir)) return textureCache.get(hash + dir);
  mkdirSync(join(REPO, dir), { recursive: true });
  await sharp(Buffer.from(img)).resize({ width: maxSize, height: maxSize, fit: 'inside', withoutEnlargement: true }).webp({ quality: kind === 'normal' ? 90 : 86, alphaQuality: 90 }).toFile(join(REPO, k));
  textureCache.set(hash + dir, '/' + k); return '/' + k;
}
async function materialOf(prim: Primitive, dir: string, slug: string) {
  const m = prim.getMaterial(); if (!m) return { color: '#808080', roughness: 0.9 };
  const f = m.getBaseColorFactor(), hex = '#' + f.slice(0, 3).map((x: number) => Math.round(Math.min(1, x) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');
  const out: any = { name: m.getName(), color: hex, roughness: Number(m.getRoughnessFactor().toFixed(2)), metalness: Number(m.getMetallicFactor().toFixed(2)) };
  if (m.getAlphaMode() !== 'OPAQUE') { out.alpha = m.getAlphaMode().toLowerCase(); out.alphaCutoff = m.getAlphaCutoff(); }
  const map = m.getBaseColorTexture(), nrm = m.getNormalTexture();
  if (map) out.map = await saveTexture(map, dir, slug + '-art', 1024, 'color');
  if (nrm) { out.normalMap = await saveTexture(nrm, 'assets/wardrobe/shared', 'normal', 256, 'normal'); out.normalScale = Number((m.getNormalScale?.() ?? 1).toFixed(2)); }
  const tr = map && m.getBaseColorTextureInfo()?.getExtension?.('KHR_texture_transform');
  if (tr) out.uvTransform = { offset: tr.getOffset(), scale: tr.getScale(), rotation: tr.getRotation() };
  else { const ti = nrm && m.getNormalTextureInfo()?.getExtension?.('KHR_texture_transform'); if (ti) out.normalTransform = { offset: ti.getOffset(), scale: ti.getScale(), rotation: ti.getRotation() }; }
  return out;
}

// ---------------------------------------------------------------- run
const manifest: any = JSON.parse((() => { try { return readFileSync(join(REPO, 'assets/wardrobe/manifest.json'), 'utf8'); } catch { return '{"constructions":{},"products":{}}'; } })());
const want = new Set(process.argv.slice(2));
// Products from the store's own catalog: every design still offered, each Core colour as its own source model.
const { PRODUCT_DESIGNS } = await import(join(REPO, 'labkit/product-options.mjs'));
const coreWin: any = {}; new Function('window', readFileSync(join(REPO, 'core-collection/catalog.js'), 'utf8'))(coreWin);
const storeProducts: { id: string; design: string; color?: string; label: string; source: string; garment: string; archiveShape: boolean }[] = [];
for (const d of Object.values<any>(PRODUCT_DESIGNS)) {
  if (d.available === false) continue;
  const core = d.core && coreWin.BTR_CORE.find((c: any) => c.id === d.id);
  if (core) for (const color of core.colors) storeProducts.push({ id: `${d.id}~${color}`, design: d.id, color, label: `${d.name} (${color})`, source: core.models[color].replace(/^\//, ''), garment: d.garment, archiveShape: !!d.archiveShape });
  else storeProducts.push({ id: d.id, design: d.id, label: d.name, source: d.model.replace(/^\//, '').replace(/\?.*$/, ''), garment: d.garment, archiveShape: !!d.archiveShape });
}
const signatureOf = async (file: string) => readPieces(await io.read(join(REPO, file))).map((p) => p.name);
const productNames = new Map<string, string[]>(); for (const p of storeProducts) productNames.set(p.id, await signatureOf(p.source));
SPEC.products = {};
for (const p of storeProducts) { const cid = Object.entries<any>(SPEC.constructions).find(([, c]) => productNames.get(p.id)!.some((n) => n.startsWith(c.signature)))?.[0]; if (cid) SPEC.products[p.id] = { ...p, construction: cid }; }
manifest.unassigned = storeProducts.filter((p) => !SPEC.products[p.id]).map((p) => ({ id: p.id, garment: p.garment, source: p.source, reason: 'No prepared construction matches this source model yet.' }));
const bodyContract = { generator: `ara3d@${PIN.commit.slice(0, 7)}`, data: PIN.dataVersion, vertexCount: NV };
mkdirSync(join(REPO, 'assets/wardrobe/fit'), { recursive: true });
// Spec pieces -> source pieces: every source piece whose name starts with `match` (or only the index-th of them).
function selectPieces(spec: any, src: { name: string; prim: Primitive; matrix: number[] }[]) {
  const out: { part: any; src: any }[] = [];
  for (const part of spec.parts) { const found = src.filter((s) => s.name.startsWith(part.match)); const pick = part.index === undefined ? found : found[part.index] ? [found[part.index]] : []; pick.forEach((s, i) => out.push({ part: i ? { ...part, key: part.key + (i + 1) } : part, src: s })); }
  return out;
}

for (const [cid, spec] of Object.entries<any>(SPEC.constructions)) {
  const products = Object.entries<any>(SPEC.products).filter(([, p]) => p.construction === cid);
  if (want.size && !want.has(cid) && !products.some(([id]) => want.has(id))) continue;
  const t0 = Date.now(), doc = await io.read(join(REPO, spec.source)), src = readPieces(doc);
  // Construction pieces, in spec order; the first is the main cloth (it hides skin and drives the placement).
  const chosen = selectPieces(spec, src);
  const prepared = chosen.map(({ part, src: s }) => ({ part, src: s, ...prepare(s, part.ratio ?? 0.3, part.error) }));
  const main = prepared[0];
  setBody(C0);
  let pl = placement(spec, main.pos);
  if (spec.poseArms) {
    // Raise the body's arms to the garment's sleeves instead of turning the sleeves down (no tearing at the underarm).
    // The arm angle at which the most arm skin lies inside the sleeve (searched, per side, from 60 degrees down to 50 up).
    const hit = caster([{ pos: place(main.pos, { ...pl, sleeves: {} } as any).pos, index: main.index }]), raise: Record<number, number> = {};
    for (const side of [1, -1]) { let best = 0, bestScore = -1;
      for (let deg = -60; deg <= 50; deg += 3) { const a = (deg * Math.PI) / 180; setBody(poseArms({ [side]: a })); let n = 0, c = 0;
        // An arm pressed into the torso is not a pose: the forearm and elbow must stay 2.5 cm clear of the trunk.
        let clash = false;
        for (let v = 0; v < NV && !clash; v += 3) if (REG[v] === REGION.lowerarm && C[v * 3] * side > 0) { const h = nearest(P(v), (t) => triClass(t) === 'trunk'); if (h.t >= 0 && h.d < 0.25) clash = true; }
        if (clash) continue;
        for (let v = 0; v < NV; v++) if ([REGION.upperarm, REGION.lowerarm].includes(REG[v]) && C[v * 3] * side > 0) { if (spec.shortSleeve && REG[v] === REGION.lowerarm) continue; n++; if (hit(P(v), [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]])) c++; }
        const score = c / n - Math.abs(deg) * 0.0004; if (score > bestScore) { bestScore = score; best = a; } }
      raise[side] = best; }
    setBody(poseArms(raise)); pl = { ...placement({ ...spec, sleeves: false, seatDy: pl.dy }, main.pos), raised: raise } as any;
    if (process.env.DEBUG_COVER) { const ext = (q: Float32Array) => { let mx = -Infinity, my = 0; for (let v = 0; v < NV; v++) if (skinV(v) && q[v * 3] > mx) { mx = q[v * 3]; my = q[v * 3 + 1]; } return `hand tip x ${mx.toFixed(2)} y ${my.toFixed(2)}`; }; console.log('   unposed', ext(C0), 'posed', ext(C)); }
    console.log(`  ${cid}: body arms raised ${JSON.stringify(Object.fromEntries(Object.entries(raise).map(([s, a]) => [s, Math.round((a as number) * 180 / Math.PI)])))} deg for binding`);
  }
  if (process.env.DEBUG_COVER) for (const y of [1.0, 2.0, 3.0, 4.0, 5.0]) { const ext = (pts: Float32Array, isBody: boolean) => { let x = 0, z0 = Infinity, z1 = -Infinity; const n = isBody ? NV : pts.length / 3; for (let i = 0; i < n; i++) { if (isBody && (!skinV(i) || ![REGION.torso, REGION.hips].includes(REG[i]))) continue; const px = isBody ? C[i * 3] : pts[i * 3], py = isBody ? C[i * 3 + 1] : pts[i * 3 + 1] + pl.dy, pz = isBody ? C[i * 3 + 2] : pts[i * 3 + 2]; if (Math.abs(py - y) > 0.15 || Math.abs(px) > 1.2) continue; z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); if (Math.abs(pz) < 0.3) x = Math.max(x, Math.abs(px)); } return `x±${x.toFixed(2)} z ${z0.toFixed(2)}..${z1.toFixed(2)}`; }; console.log('   y', y, 'body', ext(main.pos, true), '| cloth', ext(main.pos, false)); }
  // Place, clear the skin (display garments start partly inside this body), then keep the outer sheet of solid cloth.
  let placed = prepared.map((p) => { const q0 = { ...p, ...place(p.pos, pl) }, q = p.part.role === 'detail' ? q0 : { ...q0, pos: pushClear(q0.pos, p.part.clearance ?? spec.clearance ?? 0.035).pos }; return p.part.shell === 'outer' ? compact({ ...q, index: outerShell(q.pos, q.index) }) : q; });
  // `orig`: where each piece sat before settling (prints and seams are located against it).
  placed = placed.map((p) => ({ ...p, orig: p.pos }));
  if (spec.settle !== false && !process.env.NO_SETTLE) {
    const before = placed[0].pos, after = settle(cid, before, placed[0].index, spec);
    let moved = 0; for (let i = 0; i < before.length; i += 3) moved = Math.max(moved, Math.hypot(after[i] - before[i], after[i + 1] - before[i + 1], after[i + 2] - before[i + 2]));
    console.log(`  ${cid}: cloth settled in Blender, largest move ${(moved * 10).toFixed(1)} cm`);
    placed = placed.map((p, k) => ({ ...p, pos: k === 0 ? after : follow(p.pos, before, after) }));
  }
  if (process.env.DEBUG_COVER) { const ext = (q: Float32Array) => { let a = [Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < q.length; i += 3) if (q[i] > 2.2) { a = [Math.min(a[0], q[i]), Math.max(a[1], q[i]), Math.min(a[2], q[i + 1]), Math.max(a[3], q[i + 1])]; } return a.map((v) => v.toFixed(2)).join(','); }; console.log('   sleeve +x before', ext(main.pos), 'after', ext(placed[0].pos), 'dy', pl.dy.toFixed(2), JSON.stringify(pl.sleeves[1])); }
  // Cloth pieces first; seams and stitching then follow the cloth they sit on.
  const isCloth = (p: any) => p.part.role !== 'detail';
  const clothBound = placed.filter(isCloth).map((p) => ({ p, b: bind(p.pos, p.sleeveW, spec, p.part, p.index) }));
  const clothAll = clothBound.map(({ p, b }) => ({ pos: p.pos, b }));
  const settledMain = { before: placed[0].orig as Float32Array, after: placed[0].pos };
  const bound = placed.map((p) => isCloth(p) ? clothBound.find((c) => c.p === p)! : { p, b: { ...bindToCloth(p.pos, clothAll, p.part.lift ?? 0.006), pushed: 0, maxOff: 0 } as Binding });
  const hides = coverage(bound.filter(({ p }) => p.part.covers !== false && p.part.role !== 'detail').slice(0, spec.coverParts ?? 2).map(({ p, b }) => ({ pos: rebuild(b), index: p.index })));
  // The outer cloth surface, for binding each product's prints and embroidery onto the cloth itself.
  const clothRef = clothBound.filter(({ p }) => p.part.decorBase !== false).map(({ p, b }) => ({ pos: (p as any).orig as Float32Array, b }));
  const parts = bound.map(({ p, b }) => {
    console.log(`  ${cid}/${p.part.key}: ${p.pos.length / 3} v, ${p.index.length / 3} t, pushed ${b.pushed}, max offset ${((b.maxOff ?? 0) * 10).toFixed(1)} cm${b.mix ? ', blended ' + b.mix.filter((x) => x > 0.02 && x < 0.98).length : ''}`);
    return { name: p.part.key, material: `${cid}|${p.part.key}`, color: '#777777', side: p.part.side ?? 'double', vertices: p.pos.length / 3, triangles: p.index.length / 3, dual: !!b.mix, data: b64([b.refs, b.bary, b.off, ...(b.mix ? [b.refs2!, b.bary2!, b.off2!, b.mix] : []), p.uv ?? new Float32Array(p.pos.length / 3 * 2), p.index]) };
  });
  // The upper-arm direction of the body the cloth was bound on, per side: the worker turns each sleeve's offsets by the
  // rotation from this to the wearer's own arm direction.
  const jointNow = (name: string): V3 => { const idx = lib.base.meta.joints[name], q: V3 = [0, 0, 0]; for (const v of idx) for (let d = 0; d < 3; d++) q[d] += C[v * 3 + d] / idx.length; return q; };
  const arms = Object.fromEntries([['L', 1], ['R', -1]].map(([n, sd]) => [sd, norm(sub(jointNow(`lowerarm01.${n}____head`), jointNow(`upperarm01.${n}____head`)))]));
  const pack = { format: 'btr-wearable-fit', version: 2, id: `btr_${cid}`, arms, slot: spec.slot, label: spec.label, body: bodyContract, hides: b64([hides]), hidesHair: !!spec.hidesHair, headwear: !!spec.headwear, parts,
    source: { file: spec.source, sha256: createHash('sha256').update(readFileSync(join(REPO, spec.source))).digest('hex') }, placement: { seatDm: Number(pl.dy.toFixed(3)), sleeveTurnDeg: Object.fromEntries(Object.entries(pl.sleeves).map(([s, v]) => [s, Number((v.angle * 180 / Math.PI).toFixed(1))])), bodyArmRaiseDeg: (pl as any).raised ? Object.fromEntries(Object.entries((pl as any).raised).map(([s, a]) => [s, Number(((a as number) * 180 / Math.PI).toFixed(1))])) : null } };
  const json = JSON.stringify(pack), version = createHash('sha256').update(json).digest('hex').slice(0, 10);
  writeFileSync(join(REPO, `assets/wardrobe/fit/${cid}.json`), json);
  manifest.constructions[cid] = { ara: `btr_${cid}`, slot: spec.slot, label: spec.label, fit: `/assets/wardrobe/fit/${cid}.json?v=${version}`, version, triangles: parts.reduce((s, p) => s + p.triangles, 0), hiddenFaces: hides.length, frontParts: parts.filter((p) => p.side === 'front').map((p) => p.name), cut: spec.cut, layer: spec.layer ?? 1, source: spec.source, placement: pack.placement };
  console.log(`${cid}: seat ${(pl.dy * 10).toFixed(1)} cm, sleeves ${JSON.stringify(pack.placement.sleeveTurnDeg)}, hides ${hides.length} faces, ${(json.length / 1e6).toFixed(2)} MB, ${Math.round((Date.now() - t0) / 1000)} s`);

  // Products of this construction: their own materials for each construction piece, and their decoration bound per product.
  for (const [pid, prod] of products) {
    if (want.size && !want.has(cid) && !want.has(pid)) continue;
    const pdoc = prod.source === spec.source ? doc : await io.read(join(REPO, prod.source)), psrc = readPieces(pdoc), dir = `assets/wardrobe/products/${pid}`;
    const materials: any = {};
    for (const { part, src: s } of selectPieces(spec, psrc)) materials[part.key] = await materialOf(s.prim, dir, pid);
    // Decoration: every piece that is not part of the construction (prints, logos, embroidery).
    const decor = psrc.filter((s) => !spec.parts.some((part: any) => s.name.startsWith(part.match)));
    let decorRef: any = null;
    if (decor.length) {
      const dparts: any[] = [];
      for (const [i, s] of decor.entries()) {
        const isPrint = !!s.prim.getAttribute('TEXCOORD_0') && !!s.prim.getMaterial()?.getBaseColorTexture(), keyName = `decor${i}`;
        const pr = prepare(s, isPrint ? 0.6 : (spec.logoRatio ?? 0.05), isPrint ? 0.002 : 0.01), pp = place(pr.pos, pl);
        const b = bindToCloth(pp.pos, clothRef, isPrint ? 0.012 : 0.008);
        materials[keyName] = await materialOf(s.prim, dir, pid); materials[keyName].source = s.name;
        dparts.push({ name: keyName, material: `${pid}-decor|${keyName}`, color: '#777777', vertices: pr.pos.length / 3, triangles: pr.index.length / 3, dual: !!b.mix, data: b64([b.refs, b.bary, b.off, ...(b.mix ? [b.refs2!, b.bary2!, b.off2!, b.mix] : []), pr.uv ?? new Float32Array(pr.pos.length / 3 * 2), pr.index]) });
      }
      const dpack = { format: 'btr-wearable-fit', version: 2, id: `btr_${pid}_decor`, arms, slot: 'acc', label: `${prod.label} decoration`, body: bodyContract, hides: b64([new Uint32Array(0)]), parts: dparts, source: { file: prod.source } };
      const dj = JSON.stringify(dpack), dv = createHash('sha256').update(dj).digest('hex').slice(0, 10);
      writeFileSync(join(REPO, `assets/wardrobe/fit/${pid}-decor.json`), dj);
      decorRef = { ara: `btr_${pid}_decor`, fit: `/assets/wardrobe/fit/${pid}-decor.json?v=${dv}`, version: dv, triangles: dparts.reduce((s, p) => s + p.triangles, 0), pieces: decor.map((s) => s.name) };
    }
    manifest.products[pid] = { ...prod, construction: cid, materials, decor: decorRef, sourceSha256: createHash('sha256').update(readFileSync(join(REPO, prod.source))).digest('hex') };
    console.log(`  product ${pid}: ${Object.keys(materials).length} materials, decoration ${decorRef ? decorRef.pieces.length + ' pieces' : 'none'}`);
  }
}
manifest.generatedBy = 'tools/wardrobe/bind-wearable.ts'; manifest.body = bodyContract; manifest.format = 1;
writeFileSync(join(REPO, 'assets/wardrobe/manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
