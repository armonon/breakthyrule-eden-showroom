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
  const pieces = topo.pieceParticleRanges.map(r => { const p = project.pieces.find(q => q.id === r.pieceId) || {}; return { id: r.pieceId, offset: r.offset, count: r.count, grain: (p.grainAngle || 0) * RAD, role: p.role || 'free', region: p.stockPlacement?.region || '', side: p.stockPlacement?.side || 0, layer: Number(p.layer || p.stockPlacement?.layer) || 0, cloth: p.fabric || null, edges: topo.pieceBoundaries?.[r.pieceId]?.map(e => Int32Array.from(e)) || [] }; });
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

/**
 * The parts of a cloth that stay the same while its pieces change shape. Particles sewn together are one point of the
 * cloth from the start (a pattern is launched with its seams closed): `to` says which point each particle is.
 */
export function structure(cloth) {
  const { triangles: T, pieces, pairs } = cloth, all = cloth.positions.length / 3, rep = leaders(all, pairs), pieceOf = new Int32Array(all);
  pieces.forEach((p, k) => pieceOf.fill(k, p.offset, p.offset + p.count));
  const to = new Int32Array(all), from = []; for (let i = 0; i < all; i++) if (rep[i] === i) { to[i] = from.length; from.push(i); } for (let i = 0; i < all; i++) to[i] = to[rep[i]];
  // Which part of the garment and which layer: a hood lies on what is under it, and so do pieces with a layer of their own.
  const parts = [], codes = pieces.map(p => { const name = p.region === 'torso' || !p.region ? 'torso' : p.region + p.side; let k = parts.indexOf(name); if (k < 0) k = parts.push(name) - 1; return Math.max(0, p.layer + (p.region === 'hood' ? 1 : 0)) * 16 + k % 16; });
  const n = from.length, tri = Int32Array.from(T, i => to[i]), order = new Int32Array(n).fill(-2);
  for (let i = 0; i < all; i++) { const l = codes[pieceOf[i]]; order[to[i]] = order[to[i]] === -2 || order[to[i]] === l ? l : -1; }
  const over = Int32Array.from({ length: T.length / 3 }, (_, t) => codes[pieceOf[T[t * 3]]]);
  // Hinges: the two triangles either side of an edge, across a seam as well, so a fold carries on over it. Kept as points
  // (a, b on the edge, c, d opposite) and as the particles of either side, which know where they lie on the flat pattern.
  const edges = new Map(), hinges = [], rim = new Uint8Array(n), rimEdges = [], rows = [];
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + (k + 1) % 3], c = T[t + (k + 2) % 3], key = Math.min(to[a], to[b]) * n + Math.max(to[a], to[b]), e = edges.get(key); if (e) e.push([a, b, c]); else edges.set(key, [[a, b, c]]); }
  for (const e of edges.values()) {
    const [a, b, c] = e[0]; if (e.length < 2) { rim[to[a]] = rim[to[b]] = 1; rimEdges.push([a, b]); rows.push([a, b]); continue; }
    for (let k = 1; k < e.length; k++) { let [a2, b2, d] = e[k]; if (to[a2] !== to[a]) [a2, b2] = [b2, a2]; if (to[c] !== to[d]) hinges.push([a, b, c, d, a2, b2, a === a2 ? 0 : 1]); if (a !== a2) rows.push([a, b]); }
  }
  // Points within two steps of one another: they never count as cloth lying on cloth.
  const next = Array.from({ length: n }, () => new Set()); for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = tri[t + k], b = tri[t + (k + 1) % 3]; if (a !== b) { next[a].add(b); next[b].add(a); } }
  const nearS = new Int32Array(n + 1), nearI = []; for (let i = 0; i < n; i++) { const s = new Set([i]); for (const j of next[i]) { s.add(j); for (const k of next[j]) s.add(k); } nearI.push(...s); nearS[i + 1] = nearI.length; }
  return { all, n, to, from: Int32Array.from(from), tri, pieceOf, order, over, hinges, rim, rimEdges, rows, nearS, nearI: Int32Array.from(nearI) };
}

/**
 * The flat pattern as the kernel's rest shape: each triangle in its own piece's warp and weft, each hinge's bending
 * weights, each particle's mass. `out` is filled in place (the kernel's own memory when a piece is being dragged).
 */
export function measure(cloth, s, fabric, out) {
  const base = physicsOf(fabric), each = cloth.pieces.map(p => p.cloth ? physicsOf({ ...fabric, ...p.cloth }) : base), M = cloth.material, T = cloth.triangles, { tr, hk, mass, mu } = out, { to } = s;
  mass.fill(0);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2], q = s.pieceOf[a], g = cloth.pieces[q].grain, sn = Math.sin(g) / 1000, cs = Math.cos(g) / 1000;
    const x1 = M[b * 2] - M[a * 2], y1 = M[b * 2 + 1] - M[a * 2 + 1], x2 = M[c * 2] - M[a * 2], y2 = M[c * 2 + 1] - M[a * 2 + 1];
    const u1 = x1 * sn + y1 * cs, u2 = x2 * sn + y2 * cs, v1 = x1 * cs - y1 * sn, v2 = x2 * cs - y2 * sn, det = u1 * v2 - u2 * v1, area = Math.abs(det) / 2, o = t * 2;
    const long = Math.max(u1 * u1 + v1 * v1, u2 * u2 + v2 * v2, (u1 - u2) ** 2 + (v1 - v2) ** 2), thin = Math.abs(det) < 2e-3 * Math.sqrt(long); // under 2 mm high: its neighbours carry it
    if (thin) { tr[o] = tr[o + 1] = tr[o + 2] = tr[o + 3] = tr[o + 5] = 0; tr[o + 4] = area; }
    else { tr[o] = v2 / det; tr[o + 1] = -v1 / det; tr[o + 2] = -u2 / det; tr[o + 3] = u1 / det; tr[o + 4] = area; tr[o + 5] = each[q].weft / base.weft; }
    const m = area * each[q].density / 3; mass[to[a]] += m; mass[to[b]] += m; mass[to[c]] += m;
  }
  // Hems and other finished edges are turned over twice: 2 cm of them weighs double.
  for (const [a, b] of s.rimEdges) { const l = Math.hypot(M[a * 2] - M[b * 2], M[a * 2 + 1] - M[b * 2 + 1]) / 1000, m = l * .02 * base.density / 2; mass[to[a]] += m; mass[to[b]] += m; }
  let sum = 0; for (const m of mass) sum += m; const least = sum / mass.length * .25; for (let i = 0; i < mass.length; i++) { if (mass[i] < least) mass[i] = least; mu[i] = each[s.pieceOf[s.from[i]]].friction * (s.rim[i] ? 1.15 : 1); }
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
  const s = structure(cloth), { n, to } = s, nt = s.tri.length / 3, nh = s.hinges.length;
  K.reset();
  const at = {}, make = (name, len, kind = Float32Array) => { at[name] = [K.alloc(Math.max(1, len) * 4), len, kind]; };
  for (const [name, len, kind] of [['x', n * 3], ['p', n * 3], ['v', n * 3], ['w', n], ['tri', nt * 3, Int32Array], ['tr', nt * 6], ['hin', nh * 4, Int32Array], ['hk', nh * 5], ['anchor', n * 3], ['hold', n], ['mu', n], ['extra', n], ['slack', n], ['flatSlack', nt],
    ['ci', n * 4 * 4, Int32Array], ['cf', n * 4 * 5], ['cells', 4099 + 1, Int32Array], ['items', nt * 40, Int32Array], ['nearS', n + 1, Int32Array], ['nearI', s.nearI.length, Int32Array], ['order', n, Int32Array], ['over', nt, Int32Array]]) make(name, len, kind);
  // The kernel's memory moves when it grows: views are made afresh whenever it has.
  let buffer = null, views = {}; const A = name => { if (K.memory.buffer !== buffer) { buffer = K.memory.buffer; views = {}; } const [o, len, kind] = at[name]; return views[name] ||= new kind(buffer, o, len); };
  const P = name => at[name][0];
  const gather = (from, out) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = from[s.from[i] * 3 + k]; return out; };
  gather(cloth.positions, A('x')); A('p').set(A('x')); A('anchor').set(A('x')); A('tri').set(s.tri); A('hin').set(s.hinges.flatMap(h => [to[h[0]], to[h[1]], to[h[2]], to[h[3]]])); A('nearS').set(s.nearS); A('nearI').set(s.nearI); A('order').set(s.order); A('over').set(s.over);
  const mass = new Float32Array(n), held = new Uint8Array(n); cloth.held.forEach((h, i) => { if (h) held[to[i]] = 1; }); let physics = null;
  const weigh = () => { const w = A('w'); for (let i = 0; i < n; i++) w[i] = held[i] ? 0 : 1 / mass[i]; };
  const flat = (f = fabric) => {
    fabric = f; physics = physicsOf(f); measure(cloth, s, f, { tr: A('tr'), hk: A('hk'), mass, mu: A('mu') }); weigh();
    K.cloth(physics.warp, physics.weft, physics.shear, physics.limitWarp, physics.limitWeft, 1);
    cling(clinging);
  };
  let clinging = true; const cling = on => { clinging = on; K.layers(!on ? 0 : gap ?? .0035 + physics.thickness, n * 4, P('ci'), P('cf'), 4099, P('cells'), P('items'), nt * 40, P('nearS'), P('nearI'), P('order'), P('over')); };
  K.garment(n, nt, nh, P('x'), P('p'), P('v'), P('w'), P('tri'), P('tr'), P('hin'), P('hk'), P('anchor'), P('hold'), P('mu'), P('extra'), P('slack'), P('flatSlack')); flat();
  const mean = Math.sqrt(A('tr').reduce((a, v, i) => i % 6 === 4 ? a + v : a, 0) / nt * 2.3);
  // Bodies: any number of fields kept in the kernel; one is in use.
  let inUse = null, band = null;
  const body = f => { inUse = f; if (!f) return K.body(0, 0, 0, 0, 0, 0, 0, 1, 1, 1); const [nx, ny, nz] = f.dimensions, h = k => (f.max[k] - f.min[k]) / (f.dimensions[k] - 1); K.body(f.at, nx, ny, nz, ...f.min, h(0), h(1), h(2)); };
  const load = f => { const o = K.alloc(f.values.length * 4); new Float32Array(K.memory.buffer, o, f.values.length).set(f.values); return { min: [...f.min], max: [...f.max], dimensions: [...f.dimensions], at: o, length: f.values.length }; };
  return {
    n, s, cloth, held, mass, array: A, body, load, get physics() { return physics; }, get field() { return inUse; },
    /** A field that is `a` turning into `b` (both on b's grid); returns a function of the share. */
    morph(a, b) { const out = { ...b, at: K.alloc(b.length * 4) }; return t => { K.blend(out.at, a.at, b.at, b.length, t); return out; }; },
    distance(x, y, z) { const o = K.distance(x, y, z); return new Float32Array(K.memory.buffer, o, 4); },
    /** Another cloth, or the flat pattern (cloth.material) has moved. */
    flat, weigh,
    /** Whether the garment's parts keep off one another. Not while it is being dressed: they would knot. */
    cling,
    /** Where every particle of the cut pattern is now (sewn ones share a place). */
    out(into = new Float32Array(s.all * 3)) { const x = A('x'); for (let i = 0; i < s.all; i++) { const j = to[i] * 3; into[i * 3] = x[j]; into[i * 3 + 1] = x[j + 1]; into[i * 3 + 2] = x[j + 2]; } return into; },
    set(positions) { gather(positions, A('x')); A('p').set(A('x')); A('v').fill(0); },
    /**
     * Moves the held points until they lie `offset` off the body, and shares the edge they are on out evenly between
     * them. A waistband moves level and keeps its height; a collar (`collar`: true) moves along the skin's own slope, and
     * slides down where it stands on the neck above `neckZ`, or it would ride up to the chin.
     */
    snap(offset, { collar = false, neckZ = null, share = .25 } = {}) {
      const x = A('x'), near = band ||= (() => { const m = new Map(); for (const [a, b] of s.rows) { const i = to[a], j = to[b]; if (!held[i] || !held[j]) continue; const l = Math.hypot(cloth.material[a * 2] - cloth.material[b * 2], cloth.material[a * 2 + 1] - cloth.material[b * 2 + 1]); for (const [u, v] of [[i, j], [j, i]]) { if (!m.has(u)) m.set(u, new Map()); m.get(u).set(v, l); } } return [...m].filter(([, l]) => l.size === 2).map(([i, l]) => [i, [...l]]); })();
      for (let i = 0; i < n; i++) if (held[i]) {
        const g = K.distance(x[i * 3], x[i * 3 + 1], x[i * 3 + 2]), [d, gx, gy, gz] = new Float32Array(K.memory.buffer, g, 4); if (d > 1) continue;
        const l = Math.hypot(gx, gy, collar ? gz : 0); if (l < 1e-6) continue; const move = Math.max(-.03, Math.min(.03, offset - d)) * share / l;
        x[i * 3] += gx * move; x[i * 3 + 1] += gy * move; if (collar) { x[i * 3 + 2] += gz * move; if (neckZ != null && x[i * 3 + 2] > neckZ && Math.abs(gz) < .6 * l) x[i * 3 + 2] -= Math.min(.002, x[i * 3 + 2] - neckZ); }
      }
      for (const [i, [[a, la], [b, lb]]] of near) for (const k of [0, 1, 2]) x[i * 3 + k] += ((x[a * 3 + k] * lb + x[b * 3 + k] * la) / (la + lb) - x[i * 3 + k]) * (k < 2 ? .5 : .1) * share * 2;
    },
    still() { A('v').fill(0); },
    step({ dt = 1 / 60, substeps = 12, thick = .009, gravity = 9.81, drag = 4, calm = .1, most = 3 } = {}) { const o = K.step(dt, substeps, thick, gravity, drag, calm, most, Math.max(.012, mean)), q = new Float32Array(K.memory.buffer, o, 4); return { energy: q[0], fastest: q[1], contacts: q[2], touching: q[3] }; }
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
