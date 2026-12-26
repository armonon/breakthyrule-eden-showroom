// The Garment Lab's cloth: a cut and sewn pattern (Form's buildGarmentClothTopology) as something that hangs, stretches,
// folds and slides like the fabric it is made of. The arithmetic is in the kernel (tools/lab/cloth-kernel/kernel.c);
// this module turns a pattern into the kernel's arrays, moves the flat pattern under a cloth that is already hanging
// (a drag in the pattern editor), and starts a newly cut cloth from where the last one hung.
//
// No three.js and no page: the same code runs in the cloth worker (lab-cloth-worker.mjs), on the page and in node's tests.
import { physicsOf } from './lab-fabrics.mjs?v=1';

let compiled = null;
/** A kernel of its own for one garment. `js: true` takes the plain JavaScript one (also where WebAssembly is missing). */
export async function makeKernel({ js = false } = {}) {
  if (!js && typeof WebAssembly === 'object') {
    try {
      compiled ||= (async () => { const { WASM } = await import('./lab-cloth-kernel.mjs?v=1'), text = atob(WASM), bytes = new Uint8Array(text.length); for (let i = 0; i < bytes.length; i++) bytes[i] = text.charCodeAt(i); return WebAssembly.compile(bytes); })();
      return { ...(await WebAssembly.instantiate(await compiled, {})).exports, kind: 'wasm' };
    } catch { compiled = null; }
  }
  return { ...(await import('./lab-cloth-kernel-js.mjs?v=1')).make(), kind: 'js' };
}

const RAD = Math.PI / 180;
/**
 * What of a cut pattern the cloth needs, as plain arrays (it is posted to the worker). `project` gives each piece's grain
 * and place, `topo` is Form's topology. Pairs are the stitches: which particle is sewn to which.
 */
export function clothOf(topo, project) {
  const pieces = topo.pieceParticleRanges.map(r => { const p = project.pieces.find(q => q.id === r.pieceId) || {}; return { id: r.pieceId, offset: r.offset, count: r.count, grain: (p.grainAngle || 0) * RAD, role: p.role || 'free', region: p.stockPlacement?.region || '', layer: Number(p.layer || p.stockPlacement?.layer) || 0, cloth: p.fabric || null, edges: topo.pieceBoundaries?.[r.pieceId]?.map(e => Int32Array.from(e)) || [] }; });
  // A seam's own lengthwise stiffeners join neighbours on one edge; what is left joins two edges.
  const n = topo.inverseMass.length, along = new Set(); for (const p of pieces) for (const e of p.edges) for (let i = 1; i < e.length; i++) along.add(Math.min(e[i - 1], e[i]) * n + Math.max(e[i - 1], e[i]));
  const pairs = []; for (const c of topo.constraints) if (c.kind === 'seam' && c.a !== c.b && !along.has(Math.min(c.a, c.b) * n + Math.max(c.a, c.b))) pairs.push(c.a, c.b);
  const held = Uint8Array.from(topo.inverseMass, m => m <= 0 ? 1 : 0);
  return { positions: Float32Array.from(topo.positions), triangles: Uint32Array.from(topo.triangles), material: Float32Array.from(topo.materialCoordinates), pairs: Int32Array.from(pairs), held, pieces };
}

/** Joins indices into groups: returns the leader of each. */
function leaders(n, pairs) {
  const up = Int32Array.from({ length: n }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let k = 0; k < pairs.length; k += 2) { const a = find(pairs[k]), b = find(pairs[k + 1]); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); }
  return up.map((_, i) => find(i));
}

/** The parts of a cloth that stay the same while its pieces change shape. */
export function structure(cloth) {
  const { triangles: T, pieces, pairs } = cloth, n = cloth.positions.length / 3, rep = leaders(n, pairs), pieceOf = new Int32Array(n);
  pieces.forEach((p, k) => pieceOf.fill(k, p.offset, p.offset + p.count));
  const sizes = new Int32Array(n); for (const r of rep) sizes[r]++;
  const groups = [], groupAt = new Map(); rep.forEach((r, i) => { if (sizes[r] < 2) return; if (!groupAt.has(r)) { groupAt.set(r, groups.length); groups.push([]); } groups[groupAt.get(r)].push(i); });
  // Hinges: the two triangles either side of an edge, and the two either side of a seam, so a fold carries on across it.
  const edges = new Map(), hinges = [], rim = new Uint8Array(n);
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + (k + 1) % 3], c = T[t + (k + 2) % 3], key = Math.min(a, b) * n + Math.max(a, b), e = edges.get(key); if (e) e.push([a, b, c]); else edges.set(key, [[a, b, c]]); }
  const open = new Map();
  for (const e of edges.values()) {
    if (e.length > 1) { hinges.push([e[0][0], e[0][1], e[0][2], e[1][2], e[0][0], e[0][1], 0]); continue; }
    const [a, b] = e[0], key = Math.min(rep[a], rep[b]) * n + Math.max(rep[a], rep[b]); if (open.has(key)) open.get(key).push(e[0]); else open.set(key, [e[0]]);
  }
  for (const e of open.values()) {
    if (e.length < 2) { const [a, b] = e[0]; rim[a] = rim[b] = 1; continue; }
    const [a, b, c] = e[0]; for (let k = 1; k < e.length; k++) { let [a2, b2, c2] = e[k]; if (rep[a2] !== rep[a]) [a2, b2] = [b2, a2]; if (rep[c] !== rep[c2]) hinges.push([a, b, c, c2, a2, b2, 1]); }
  }
  for (let i = 0; i < n; i++) if (sizes[rep[i]] > 1) rim[i] = 0;
  // Particles within two steps of one another over the sewn cloth: they never count as cloth lying on cloth.
  const next = Array.from({ length: n }, () => new Set()); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = rep[T[t + k]], b = rep[T[t + (k + 1) % 3]]; if (a !== b) { next[a].add(b); next[b].add(a); } }
  const nearS = new Int32Array(n + 1), nearI = []; for (let i = 0; i < n; i++) { if (rep[i] === i) { const s = new Set([i]); for (const j of next[i]) { s.add(j); for (const k of next[j]) s.add(k); } nearI.push(...s); } nearS[i + 1] = nearI.length; }
  return { n, rep, pieceOf, groups, hinges, rim, nearS, nearI: Int32Array.from(nearI) };
}

/**
 * The flat pattern as the kernel's rest shape: each triangle in its own piece's warp and weft, each hinge's bending
 * weights, each particle's mass. `out` is filled in place (the kernel's own memory when a piece is being dragged).
 */
export function measure(cloth, s, fabric, out) {
  const base = physicsOf(fabric), each = cloth.pieces.map(p => p.cloth ? physicsOf({ ...fabric, ...p.cloth }) : base), M = cloth.material, T = cloth.triangles, { tr, hk, mass, mu } = out;
  mass.fill(0);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2], q = s.pieceOf[a], g = cloth.pieces[q].grain, sn = Math.sin(g) / 1000, cs = Math.cos(g) / 1000;
    const x1 = M[b * 2] - M[a * 2], y1 = M[b * 2 + 1] - M[a * 2 + 1], x2 = M[c * 2] - M[a * 2], y2 = M[c * 2 + 1] - M[a * 2 + 1];
    const u1 = x1 * sn + y1 * cs, u2 = x2 * sn + y2 * cs, v1 = x1 * cs - y1 * sn, v2 = x2 * cs - y2 * sn, det = u1 * v2 - u2 * v1, area = Math.abs(det) / 2, o = t * 2;
    const long = Math.max(u1 * u1 + v1 * v1, u2 * u2 + v2 * v2, (u1 - u2) ** 2 + (v1 - v2) ** 2), thin = Math.abs(det) < 2e-3 * Math.sqrt(long); // under 2 mm high: its neighbours carry it
    if (thin) { tr[o] = tr[o + 1] = tr[o + 2] = tr[o + 3] = tr[o + 5] = 0; tr[o + 4] = area; }
    else { tr[o] = v2 / det; tr[o + 1] = -v1 / det; tr[o + 2] = -u2 / det; tr[o + 3] = u1 / det; tr[o + 4] = area; tr[o + 5] = each[q].weft / base.weft; }
    const m = area * each[q].density / 3; mass[a] += m; mass[b] += m; mass[c] += m;
  }
  // Hems and other finished edges are turned over twice: 2 cm of them weighs double.
  if (s.rimEdges) for (const [a, b] of s.rimEdges) { const l = Math.hypot(M[a * 2] - M[b * 2], M[a * 2 + 1] - M[b * 2 + 1]) / 1000, m = l * .02 * base.density / 2; mass[a] += m; mass[b] += m; }
  let sum = 0; for (const m of mass) sum += m; const least = sum / mass.length * .25; for (let i = 0; i < mass.length; i++) { if (mass[i] < least) mass[i] = least; mu[i] = each[s.pieceOf[i]].friction * (s.rim[i] ? 1.15 : 1); }
  const cot = (p, q, r) => { const ax = M[q * 2] - M[p * 2], ay = M[q * 2 + 1] - M[p * 2 + 1], bx = M[r * 2] - M[p * 2], by = M[r * 2 + 1] - M[p * 2 + 1]; return Math.max(-8, Math.min(8, (ax * bx + ay * by) / Math.max(1e-6, Math.abs(ax * by - ay * bx)))); };
  const area = (p, q, r) => Math.abs((M[q * 2] - M[p * 2]) * (M[r * 2 + 1] - M[p * 2 + 1]) - (M[q * 2 + 1] - M[p * 2 + 1]) * (M[r * 2] - M[p * 2])) / 2e6;
  s.hinges.forEach(([a, b, c, d, a2, b2, sewn], h) => {
    const c1 = cot(a, b, c), c2 = cot(a2, b2, d), c3 = cot(b, a, c), c4 = cot(b2, a2, d), o = h * 5, k = Math.sqrt(each[s.pieceOf[a]].bend * each[s.pieceOf[d]].bend);
    hk[o] = c3 + c4; hk[o + 1] = c1 + c2; hk[o + 2] = -c1 - c3; hk[o + 3] = -c2 - c4; hk[o + 4] = 3 * k * (sewn ? 2.5 : 1) / Math.max(2e-5, area(a, b, c) + area(a2, b2, d));
  });
}

export const SETTLED = .012; // m/s: slower than this everywhere (nearly), a cloth has come to rest

/** One garment in a kernel. */
export function hang(K, cloth, fabric, { gap = null } = {}) {
  const s = structure(cloth), { n } = s, T = cloth.triangles, nt = T.length / 3, nh = s.hinges.length;
  s.rimEdges = []; { const seen = new Map(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + (k + 1) % 3], key = Math.min(a, b) * n + Math.max(a, b); seen.set(key, seen.has(key) ? null : [a, b]); } for (const e of seen.values()) if (e && s.rim[e[0]] && s.rim[e[1]]) s.rimEdges.push(e); }
  K.reset();
  const at = {}, make = (name, len, kind = Float32Array) => { at[name] = [K.alloc(Math.max(1, len) * 4), len, kind]; };
  for (const [name, len, kind] of [['x', n * 3], ['p', n * 3], ['v', n * 3], ['w', n], ['tri', nt * 3, Int32Array], ['tr', nt * 6], ['hin', nh * 4, Int32Array], ['hk', nh * 5], ['gs', s.groups.length + 1, Int32Array], ['gi', s.groups.reduce((a, g) => a + g.length, 0), Int32Array], ['anchor', n * 3], ['hold', n], ['mu', n], ['extra', n], ['slack', n],
    ['ci', n * 4 * 4, Int32Array], ['cf', n * 4 * 5], ['cells', 4099 + 1, Int32Array], ['items', nt * 40, Int32Array], ['nearS', n + 1, Int32Array], ['nearI', s.nearI.length, Int32Array], ['rep', n, Int32Array], ['order', n, Int32Array], ['material', n * 2], ['piece', n, Int32Array]]) make(name, len, kind);
  // The kernel's memory moves when it grows: views are made afresh whenever it has.
  let buffer = null, views = {}; const A = name => { if (K.memory.buffer !== buffer) { buffer = K.memory.buffer; views = {}; } const [o, len, kind] = at[name]; return views[name] ||= new kind(buffer, o, len); };
  const P = name => at[name][0];
  A('x').set(cloth.positions); A('p').set(cloth.positions); A('anchor').set(cloth.positions); A('tri').set(T); A('hin').set(s.hinges.flatMap(h => h.slice(0, 4))); A('nearS').set(s.nearS); A('nearI').set(s.nearI); A('rep').set(s.rep); A('piece').set(s.pieceOf); A('material').set(cloth.material);
  { const gs = A('gs'), gi = A('gi'); let k = 0; s.groups.forEach((g, j) => { gs[j] = k; for (const i of g) gi[k++] = i; }); gs[s.groups.length] = k; }
  A('order').set(Int32Array.from(s.pieceOf, k => cloth.pieces[k].layer));
  const mass = new Float32Array(n), held = Uint8Array.from(cloth.held); let physics = null;
  const weigh = () => { const w = A('w'); for (let i = 0; i < n; i++) w[i] = held[i] ? 0 : 1 / mass[i]; };
  const flat = (f = fabric) => {
    fabric = f; physics = physicsOf(f); measure(cloth, s, f, { tr: A('tr'), hk: A('hk'), mass, mu: A('mu') }); A('material').set(cloth.material); weigh();
    K.cloth(physics.warp, physics.weft, physics.shear, physics.limitWarp, physics.limitWeft, .35);
    K.layers(gap ?? .0035 + physics.thickness, n * 4, P('ci'), P('cf'), 4099, P('cells'), P('items'), nt * 40, P('nearS'), P('nearI'), P('rep'), P('order'), P('material'), P('piece'));
  };
  K.garment(n, nt, nh, s.groups.length, P('x'), P('p'), P('v'), P('w'), P('tri'), P('tr'), P('hin'), P('hk'), P('gs'), P('gi'), P('anchor'), P('hold'), P('mu'), P('extra')); K.scratch(P('slack')); flat();
  const mean = Math.sqrt(A('tr').reduce((a, v, i) => i % 6 === 4 ? a + v : a, 0) / nt * 2.3);
  // Bodies: any number of fields kept in the kernel; one is in use.
  let inUse = null;
  const body = f => { inUse = f; if (!f) return K.body(0, 0, 0, 0, 0, 0, 0, 1, 1, 1); const [nx, ny, nz] = f.dimensions, h = k => (f.max[k] - f.min[k]) / (f.dimensions[k] - 1); K.body(f.at, nx, ny, nz, ...f.min, h(0), h(1), h(2)); };
  const load = f => { const o = K.alloc(f.values.length * 4); new Float32Array(K.memory.buffer, o, f.values.length).set(f.values); return { min: [...f.min], max: [...f.max], dimensions: [...f.dimensions], at: o, length: f.values.length }; };
  let flip = 0;
  return {
    n, s, cloth, held, mass, array: A, body, load, get physics() { return physics; }, get field() { return inUse; },
    /** A field that is `a` turning into `b` (both on b's grid); returns a function of the share. */
    morph(a, b) { const out = { ...b, at: K.alloc(b.length * 4) }; return t => { K.blend(out.at, a.at, b.at, b.length, t); return out; }; },
    distance(x, y, z) { const o = K.distance(x, y, z); return new Float32Array(K.memory.buffer, o, 4); },
    /** Another cloth, or the flat pattern (cloth.material) has moved. */
    flat, weigh,
    set(positions) { A('x').set(positions); A('p').set(positions); A('v').fill(0); },
    still() { A('v').fill(0); },
    step({ dt = 1 / 60, substeps = 12, thick = .009, gravity = 9.81, drag = 4, calm = .1, sew = 1, most = 3 } = {}) { const o = K.step(dt, substeps, thick, gravity, drag, calm, sew, most, Math.max(.012, mean), flip ^= 1), q = new Float32Array(K.memory.buffer, o, 4); return { energy: q[0], fastest: q[1], contacts: q[2], touching: q[3] }; }
  };
}

/** `from` (a field on another grid) read at every cell of `onto`'s grid. */
export function resample(from, onto) {
  const [nx, ny, nz] = onto.dimensions, [a, b, c] = from.dimensions, out = new Float32Array(nx * ny * nz), V = from.values, at = (i, k, d) => ((onto.min[k] + i * (onto.max[k] - onto.min[k]) / (onto.dimensions[k] - 1)) - from.min[k]) / (from.max[k] - from.min[k]) * (d - 1);
  let o = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
    const x = at(i, 0, a), y = at(j, 1, b), z = at(k, 2, c); if (x < 0 || y < 0 || z < 0 || x > a - 1 || y > b - 1 || z > c - 1) { out[o] = Math.max(onto.values[o], .25); continue; }
    const i0 = Math.min(a - 2, x | 0), j0 = Math.min(b - 2, y | 0), k0 = Math.min(c - 2, z | 0), u = x - i0, v = y - j0, w = z - k0, q = i0 + a * (j0 + b * k0), up = a * b;
    const m = (p, r, t) => p + (r - p) * t; out[o] = m(m(m(V[q], V[q + 1], u), m(V[q + a], V[q + a + 1], u), v), m(m(V[q + up], V[q + up + 1], u), m(V[q + up + a], V[q + up + a + 1], u), v), w);
  }
  return out;
}
