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
// A neckband, cuff, hem band or elasticated waistband is cut from rib, narrower than the edge it is sewn to, and gives to meet it.
const RIBS = /^(neckband|cuff|hemband|waistband)$/, RIB = { stretchWarp: 18, stretchWeft: 80, stretchBias: 50, bend: .3, weight: 240 };
// A shirt collar (its stand and leaf) is shell cloth with fusing on it: firm, hardly stretching, so it stands and turns.
const INTERFACED = { stretchWarp: 2, stretchWeft: 3, stretchBias: 6, bend: 1.2, weight: 260 }, shirtCollar = p => p.bank?.item === 'collar' || (p.bank?.style === 'shirt' && p.bank?.open);
/**
 * What of a cut pattern the cloth needs, as plain arrays (it is posted to the worker). `project` gives each piece's grain
 * and place, `topo` is Form's topology. Pairs are the stitches: which particle is sewn to which.
 */
export function clothOf(topo, project) {
  const pieces = topo.pieceParticleRanges.map(r => { const p = project.pieces.find(q => q.id === r.pieceId) || {}; return { id: r.pieceId, offset: r.offset, count: r.count, grain: (p.grainAngle || 0) * RAD, role: p.role || 'free', part: p.part || '', region: p.stockPlacement?.region || '', side: p.stockPlacement?.side || 0, layer: Number(p.layer || p.stockPlacement?.layer) || 0, cloth: p.fabric || (shirtCollar(p) ? INTERFACED : RIBS.test(p.part || '') ? RIB : null), edges: topo.pieceBoundaries?.[r.pieceId]?.map(e => Int32Array.from(e)) || [] }; });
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

/** The share of its last pull a triangle or hinge begins the next substep with (see kernel.c). More would hold the weight more
 *  exactly still, but stiff, light cloth (silk, nylon) begins to ring from about .7. HEFT bounds it, in N for each metre of width:
 *  above what any garment weighs, far below what a knot of cloth in the making pulls with, which must not be kept. */
const CARRY = .5, HEFT = 15;
/** One garment in a kernel. */
export function hang(K, cloth, fabric, { gap = null } = {}) {
  const s = structure(cloth), { n, to } = s, nt = s.tri.length / 3, nh = s.hinges.length;
  K.reset();
  const at = {}, make = (name, len, kind = Float32Array) => { at[name] = [K.alloc(Math.max(1, len) * 4), len, kind]; };
  for (const [name, len, kind] of [['x', n * 3], ['p', n * 3], ['v', n * 3], ['w', n], ['tri', nt * 3, Int32Array], ['tr', nt * 6], ['hin', nh * 4, Int32Array], ['hk', nh * 5], ['anchor', n * 3], ['hold', n], ['mu', n], ['extra', n], ['slack', n], ['flatSlack', nt], ['lt', nt * 3], ['lh', nh * 3], ['press', n],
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
  K.garment(n, nt, nh, P('x'), P('p'), P('v'), P('w'), P('tri'), P('tr'), P('hin'), P('hk'), P('anchor'), P('hold'), P('mu'), P('extra'), P('slack'), P('flatSlack')); const carry = (share, fold, cap) => K.pulls(P('lt'), P('lh'), share, fold, cap, P('press')); carry(CARRY, CARRY, HEFT); flat();
  const mean = Math.sqrt(A('tr').reduce((a, v, i) => i % 6 === 4 ? a + v : a, 0) / nt * 2.3);
  // Bodies: any number of fields kept in the kernel; one is in use.
  let inUse = null, band = null;
  const body = f => { inUse = f; if (!f) return K.body(0, 0, 0, 0, 0, 0, 0, 1, 1, 1); const [nx, ny, nz] = f.dimensions, h = k => (f.max[k] - f.min[k]) / (f.dimensions[k] - 1); K.body(f.at, nx, ny, nz, ...f.min, h(0), h(1), h(2)); };
  const load = f => { const o = K.alloc(f.values.length * 4); new Float32Array(K.memory.buffer, o, f.values.length).set(f.values); return { min: [...f.min], max: [...f.max], dimensions: [...f.dimensions], at: o, length: f.values.length }; };
  return {
    n, s, cloth, held, mass, array: A, body, load, get physics() { return physics; }, get field() { return inUse; },
    /** A field that goes through `list` (all on one grid) as the share given to the returned function goes from 0 to 1. */
    morph(list) { const b = list[list.length - 1], out = { ...b, at: K.alloc(b.length * 4) }, n = list.length - 1; return t => { const i = Math.min(n - 1, Math.floor(t * n)); K.blend(out.at, list[i].at, list[i + 1].at, b.length, t * n - i); return out; }; },
    distance(x, y, z) { const o = K.distance(x, y, z); return new Float32Array(K.memory.buffer, o, 4); },
    /** Another cloth, or the flat pattern (cloth.material) has moved. */
    flat, weigh, carry,
    /** Whether the garment's parts keep off one another. Not while it is being dressed: they would knot. */
    cling,
    /** Where every particle of the cut pattern is now (sewn ones share a place). */
    out(into = new Float32Array(s.all * 3)) { const x = A('x'); for (let i = 0; i < s.all; i++) { const j = to[i] * 3; into[i * 3] = x[j]; into[i * 3 + 1] = x[j + 1]; into[i * 3 + 2] = x[j + 2]; } return into; },
    set(positions) { gather(positions, A('x')); A('p').set(A('x')); A('v').fill(0); A('lt').fill(0); A('lh').fill(0); },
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
    step({ dt = 1 / 60, substeps = 16, thick = .009, gravity = 9.81, drag = 4, calm = .1, most = 3, closer = 0 } = {}) { const o = K.step(dt, substeps, thick, gravity, drag, calm, most, Math.max(.012, mean), closer), q = new Float32Array(K.memory.buffer, o, 4); return { energy: q[0], fastest: q[1], contacts: q[2], touching: q[3] }; }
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

/** Each arm in a body's field, level by level: its middle, its inner side and the torso's edge beside it (null where they are one). */
function arms({ min, max, dimensions: [nx, ny, nz] }, V) {
  const hx = (max[0] - min[0]) / (nx - 1), hy = (max[1] - min[1]) / (ny - 1), out = [[], []];
  for (let k = 0; k < nz; k++) {
    const runs = []; let run = null;
    for (let i = 0; i < nx; i++) { let c = 0, y = 0; for (let j = 0; j < ny; j++) if (V[i + nx * (j + ny * k)] < 0) { c++; y += j; } if (!c) { run = null; continue; } if (!run) runs.push(run = { from: i, to: i, c: 0, x: 0, y: 0 }); run.to = i; run.c += c; run.x += c * i; run.y += y; }
    const X = i => min[0] + i * hx, mid = (nx - 1) / 2 - (min[0] + max[0]) / 2 / hx, trunk = runs.find(r => r.from <= mid && r.to >= mid) || null;
    for (const side of [0, 1]) { const r = side ? runs[runs.length - 1] : runs[0], ok = trunk && r && r !== trunk && r.c > 3; out[side].push(ok ? { x: X(r.x / r.c), y: min[1] + r.y / r.c * hy, inner: X(side ? r.from : r.to), trunk: X(side ? trunk.to : trunk.from) } : null); }
  }
  return out;
}
/**
 * The bodies between two (both on `grid`), `steps` of them. Mixing two distance fields makes a body between them only
 * where they overlap: an arm that hangs a few centimetres from the other's would vanish half way and come back beside
 * its sleeve. So the arms are moved across, and only what is left of the difference is mixed.
 */
export function between(a, b, grid, steps) {
  const [nx, ny, nz] = grid.dimensions, A = arms(grid, a), B = arms(grid, b), h = [0, 1, 2].map(k => (grid.max[k] - grid.min[k]) / (grid.dimensions[k] - 1)), FADE = Math.round(.12 / h[2]), at = [];
  for (const side of [0, 1]) {
    const both = []; for (let k = 0; k < nz; k++) if (A[side][k] && B[side][k]) both.push(k); const rows = at[side] = new Array(nz).fill(null); if (both.length < 3) continue;
    // Even out the levels' readings, then carry the last one on: down past the hand, and up into the shoulder, fading.
    const read = (k, name) => { let s = 0, c = 0; for (const q of both) if (Math.abs(q - k) <= 3) { s += name === 'dx' ? B[side][q].x - A[side][q].x : name === 'dy' ? B[side][q].y - A[side][q].y : (name[0] === 'a' ? A : B)[side][q][name.slice(1)]; c++; } return s / c; };
    const low = both[0], high = both[both.length - 1];
    for (let k = 0; k < nz; k++) { const q = Math.max(low, Math.min(high, k)); let n = both.reduce((m, v) => Math.abs(v - q) < Math.abs(m - q) ? v : m, low); const share = k > high ? Math.max(0, 1 - (k - high) / FADE) : 1; if (share) rows[k] = { dx: read(n, 'dx') * share, dy: read(n, 'dy') * share, ai: read(n, 'ainner'), at: read(n, 'atrunk'), bi: read(n, 'binner'), bt: read(n, 'btrunk') }; }
  }
  const get = (V, x, y, k) => { x = Math.max(0, Math.min(nx - 1.001, x)); y = Math.max(0, Math.min(ny - 1.001, y)); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = i + nx * (j + ny * k); return (V[o] * (1 - u) + V[o + 1] * u) * (1 - v) + (V[o + nx] * (1 - u) + V[o + nx + 1] * u) * v; };
  return Array.from({ length: steps }, (_, n) => {
    const t = (n + 1) / (steps + 1), out = new Float32Array(a.length); let o = 0;
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) {
      const x = grid.min[0] + i * h[0], side = i * 2 > nx ? 1 : 0, r = at[side][k]; let w = 0;
      if (r) { const inner = r.ai + (r.bi - r.ai) * t, trunk = r.at + (r.bt - r.at) * t, span = inner - trunk; w = Math.max(0, Math.min(1, (x - trunk) / (Math.abs(span) < h[0] ? (side ? h[0] : -h[0]) : span))); }
      if (!w) { out[o] = a[o] + (b[o] - a[o]) * t; continue; }
      const dx = r.dx * w / h[0], dy = r.dy * w / h[1], p = get(a, i - dx * t, j - dy * t, k), q = get(b, i + dx * (1 - t), j + dy * (1 - t), k); out[o] = p + (q - p) * t;
    }
    return out;
  });
}

const bezier = (a, p, q, b, t) => { const u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t; return [w0 * a.x + w1 * p.x + w2 * q.x + w3 * b.x, w0 * a.y + w1 * p.y + w2 * q.y + w3 * b.y]; };
/** Points at the given shares of the length of a run of points ([x, y] each). */
function shares(line, at) {
  const S = [0]; for (let i = 1; i < line.length; i++) S.push(S[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = S[S.length - 1]; let i = 1;
  return at.map(f => { const u = f * total; while (i < line.length - 1 && S[i] < u) i++; const t = Math.max(0, Math.min(1, (u - S[i - 1]) / (S[i] - S[i - 1] || 1))); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; });
}
/**
 * Reshapes a piece without cutting it again: its outline's particles move along with the outline and carry the inside
 * with them (each inner particle keeps to the weighted middle of its neighbours' moves). Returns
 * shape(pieceId, { points, curves }) → 'moved'; 'stretched' (moved, but its triangles have become so uneven that it
 * should be cut afresh); or 'cut' (nothing moved: this outline cannot be reached without cutting).
 */
export function shaper(cloth) {
  const M = cloth.material, base = M.slice(), T = cloth.triangles, plans = new Map();
  const plan = k => {
    const p = cloth.pieces[k], rim = new Map(), lo = p.offset, n = p.count;
    p.edges.forEach((e, i) => { const S = [0]; for (let j = 1; j < e.length; j++) S.push(S[j - 1] + Math.hypot(base[e[j] * 2] - base[e[j - 1] * 2], base[e[j] * 2 + 1] - base[e[j - 1] * 2 + 1])); const l = S[S.length - 1] || 1; rim.set(i, S.map(v => v / l)); });
    const fixed = new Uint8Array(n); for (const e of p.edges) for (const i of e) fixed[i - lo] = 1;
    const near = Array.from({ length: n }, () => new Map()), tris = [];
    for (let t = 0; t < T.length; t += 3) {
      if (T[t] < lo || T[t] >= lo + n) continue; tris.push(t);
      for (let j = 0; j < 3; j++) { const a = T[t + j], b = T[t + (j + 1) % 3], c = T[t + (j + 2) % 3], ux = base[a * 2] - base[c * 2], uy = base[a * 2 + 1] - base[c * 2 + 1], vx = base[b * 2] - base[c * 2], vy = base[b * 2 + 1] - base[c * 2 + 1], w = Math.max(.05, Math.min(5, (ux * vx + uy * vy) / Math.max(1e-6, Math.abs(ux * vy - uy * vx)))); near[a - lo].set(b - lo, (near[a - lo].get(b - lo) || 0) + w); near[b - lo].set(a - lo, (near[b - lo].get(a - lo) || 0) + w); }
    }
    const start = [0], to = [], weight = [], inner = [];
    for (let i = 0; i < n; i++) { let sum = 0; for (const w of near[i].values()) sum += w; for (const [j, w] of near[i]) { to.push(j); weight.push(w / sum); } start.push(to.length); if (!fixed[i] && near[i].size) inner.push(i); }
    return { lo, n, rim, inner, tris, start: Int32Array.from(start), to: Int32Array.from(to), weight: Float32Array.from(weight), move: new Float32Array(n * 2) };
  };
  return (id, { points, curves }) => {
    const k = cloth.pieces.findIndex(p => p.id === id); if (k < 0) return 'cut';
    const p = cloth.pieces[k]; if (!points || points.length !== p.edges.length || p.edges.some(e => e.length < 2)) return 'cut';
    let q = plans.get(k); if (!q) plans.set(k, q = plan(k));
    const { lo, n, move } = q, before = move.slice();
    p.edges.forEach((e, i) => {
      const a = points[i], b = points[(i + 1) % points.length], c = curves?.find(c => c.edgeIndex === i), line = c ? Array.from({ length: 33 }, (_, j) => bezier(a, c.c1, c.c2, b, j / 32)) : [[a.x, a.y], [b.x, b.y]];
      shares(line, q.rim.get(i)).forEach(([x, y], j) => { const v = e[j]; move[(v - lo) * 2] = x - base[v * 2]; move[(v - lo) * 2 + 1] = y - base[v * 2 + 1]; });
    });
    // From where the last step left the inside, forty sweeps bring it to rest.
    for (let pass = 0; pass < 40; pass++) { let most = 0; for (const i of q.inner) { let x = 0, y = 0; for (let j = q.start[i]; j < q.start[i + 1]; j++) { x += move[q.to[j] * 2] * q.weight[j]; y += move[q.to[j] * 2 + 1] * q.weight[j]; } const dx = (x - move[i * 2]) * 1.7, dy = (y - move[i * 2 + 1]) * 1.7; move[i * 2] += dx; move[i * 2 + 1] += dy; most = Math.max(most, Math.abs(dx), Math.abs(dy)); } if (most < .05) break; }
    let least = 9, most = 0; const X = i => base[i * 2] + move[(i - lo) * 2], Y = i => base[i * 2 + 1] + move[(i - lo) * 2 + 1];
    for (const t of q.tris) {
      const a = T[t], b = T[t + 1], c = T[t + 2], was = (base[b * 2] - base[a * 2]) * (base[c * 2 + 1] - base[a * 2 + 1]) - (base[b * 2 + 1] - base[a * 2 + 1]) * (base[c * 2] - base[a * 2]);
      if (Math.abs(was) < 4) continue; const r = ((X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a))) / was; least = Math.min(least, r); most = Math.max(most, r);
    }
    if (least < .05) { move.set(before); return 'cut'; }
    for (let i = 0; i < n; i++) { M[(lo + i) * 2] = base[(lo + i) * 2] + move[i * 2]; M[(lo + i) * 2 + 1] = base[(lo + i) * 2 + 1] + move[i * 2 + 1]; }
    return least < .3 || most > 3 ? 'stretched' : 'moved';
  };
}

/**
 * A newly cut cloth laid where another one hangs (`was`, its particles at `positions`): each particle takes its place
 * in the triangle of the same piece it falls in on the flat pattern, or carries on past the nearest edge. Null when a
 * piece is new or has grown too far beyond the old one to say.
 */
export function carry(was, positions, now, { reach = 160, redrawn = false } = {}) {
  const out = new Float32Array(now.positions.length), A = was.material, B = redrawn ? now.material.slice() : now.material, T = was.triangles, cell = 45;
  for (const p of now.pieces) {
    const o = was.pieces.find(q => q.id === p.id); if (!o) return null;
    // A block drafted again for another size: the two pieces are laid corner to corner first.
    if (redrawn) for (const k of [0, 1]) {
      const span = (M, q) => { let lo = Infinity, hi = -Infinity; for (let v = q.offset; v < q.offset + q.count; v++) { lo = Math.min(lo, M[v * 2 + k]); hi = Math.max(hi, M[v * 2 + k]); } return [lo, hi - lo || 1]; }, [a, l] = span(A, o), [b, m] = span(B, p);
      for (let v = p.offset; v < p.offset + p.count; v++) B[v * 2 + k] = a + (B[v * 2 + k] - b) / m * l;
    }
    const grid = new Map(), put = (i, j, t) => { const k = i * 4096 + j, l = grid.get(k); if (l) l.push(t); else grid.set(k, [t]); }, at = v => Math.floor(v / cell) + 2048;
    for (let t = 0; t < T.length; t += 3) { if (T[t] < o.offset || T[t] >= o.offset + o.count) continue; const x = [0, 1, 2].map(j => A[T[t + j] * 2]), y = [0, 1, 2].map(j => A[T[t + j] * 2 + 1]); for (let i = at(Math.min(...x)); i <= at(Math.max(...x)); i++) for (let j = at(Math.min(...y)); j <= at(Math.max(...y)); j++) put(i, j, t); }
    for (let v = p.offset; v < p.offset + p.count; v++) {
      const x = B[v * 2], y = B[v * 2 + 1]; let best = Infinity, tri = -1, ba = 0, bb = 0;
      for (let ring = 0; ring < 6; ring++) {
        if (best < Math.max(0, (ring - 1) * cell)) break;
        for (let i = at(x) - ring; i <= at(x) + ring; i++) for (let j = at(y) - ring; j <= at(y) + ring; j++) {
          if (Math.max(Math.abs(i - at(x)), Math.abs(j - at(y))) !== ring) continue;
          for (const t of grid.get(i * 4096 + j) || []) {
            const a = T[t], b = T[t + 1], c = T[t + 2], ux = A[b * 2] - A[a * 2], uy = A[b * 2 + 1] - A[a * 2 + 1], vx = A[c * 2] - A[a * 2], vy = A[c * 2 + 1] - A[a * 2 + 1], det = ux * vy - uy * vx; if (Math.abs(det) < 4) continue;
            const px = x - A[a * 2], py = y - A[a * 2 + 1], s = (px * vy - py * vx) / det, r = (ux * py - uy * px) / det;
            // How far outside: to the point with its shares brought back into the triangle.
            let cs = Math.max(0, s), cr = Math.max(0, r); const sum = cs + cr; if (sum > 1) { cs /= sum; cr /= sum; }
            const d = Math.hypot(ux * cs + vx * cr - px, uy * cs + vy * cr - py); if (d < best) { best = d; tri = t; ba = s; bb = r; }
          }
        }
        if (best < 1e-3) break;
      }
      if (tri < 0 || best > reach) return null;
      const a = T[tri] * 3, b = T[tri + 1] * 3, c = T[tri + 2] * 3; for (let k = 0; k < 3; k++) out[v * 3 + k] = positions[a + k] + (positions[b + k] - positions[a + k]) * ba + (positions[c + k] - positions[a + k]) * bb;
    }
  }
  return out;
}

/**
 * Stretch of the settled cloth against its flat pattern, per particle: along each thread, the share of what the cloth
 * gives in that direction that is in use (1 = it has none left), or, where it is gathered in, how much shorter it lies
 * than it was cut (negative). Cloths that give less than 4% are read as if they gave that: less is not seen in a drape
 * this coarse, nor felt in a garment.
 */
const LEAST = .04;
export function strainOf(cloth, positions, fabric) {
  const all = cloth.positions.length / 3, M = cloth.material, T = cloth.triangles, sum = new Float32Array(all), weight = new Float32Array(all), base = physicsOf(fabric), of = new Int32Array(all); cloth.pieces.forEach((p, k) => of.fill(k, p.offset, p.offset + p.count));
  const each = cloth.pieces.map(p => p.cloth ? physicsOf({ ...fabric, ...p.cloth }) : base);
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2], g = cloth.pieces[of[a]].grain, sn = Math.sin(g) / 1000, cs = Math.cos(g) / 1000, x1 = M[b * 2] - M[a * 2], y1 = M[b * 2 + 1] - M[a * 2 + 1], x2 = M[c * 2] - M[a * 2], y2 = M[c * 2 + 1] - M[a * 2 + 1];
    const u1 = x1 * sn + y1 * cs, u2 = x2 * sn + y2 * cs, v1 = x1 * cs - y1 * sn, v2 = x2 * cs - y2 * sn, det = u1 * v2 - u2 * v1; if (Math.abs(det) < 5e-6) continue;
    let warp = 0, weft = 0; for (let k = 0; k < 3; k++) { const e = positions[b * 3 + k] - positions[a * 3 + k], f = positions[c * 3 + k] - positions[a * 3 + k]; warp += ((e * v2 - f * v1) / det) ** 2; weft += ((f * u1 - e * u2) / det) ** 2; }
    const q = each[of[a]]; warp = Math.sqrt(warp) - 1; weft = Math.sqrt(weft) - 1; const x = warp > 0 ? warp / Math.max(LEAST, q.limitWarp) : warp, y = weft > 0 ? weft / Math.max(LEAST, q.limitWeft) : weft, v = Math.max(x, y) > 0 ? Math.max(x, y) : (x + y) / 2, area = Math.abs(det);
    for (const i of [a, b, c]) { sum[i] += v * area; weight[i] += area; }
  }
  for (let i = 0; i < all; i++) sum[i] = weight[i] ? sum[i] / weight[i] : 0;
  return sum;
}

/**
 * The drawn cloth in a grid, for asking what lies near a point or across a short line (which skin is covered). `points`
 * may name a part of its particles: `open`, those on an edge that is not sewn (hems, necklines, cuffs).
 */
export function clothGrid(P, index, open, cell = .03) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], count = P.length / 3; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  const dims = lo.map((v, k) => Math.max(1, Math.min(200, Math.floor((hi[k] - v) / cell) + 1))), [nx, ny, nz] = dims, at = (v, k) => Math.max(0, Math.min(dims[k] - 1, Math.floor((v - lo[k]) / cell)));
  // Each cell's list sits in one array, one cell after another.
  const lists = (n, each) => { const start = new Int32Array(nx * ny * nz + 1); for (let i = 0; i < n; i++) each(i, c => start[c + 1]++); for (let c = 1; c < start.length; c++) start[c] += start[c - 1]; const items = new Int32Array(start[start.length - 1]), fill = start.slice(); for (let i = 0; i < n; i++) each(i, c => { items[fill[c]++] = i; }); return { start, items }; };
  const cellOf = i => at(P[i * 3], 0) + nx * (at(P[i * 3 + 1], 1) + ny * at(P[i * 3 + 2], 2));
  const points = lists(count, (i, put) => put(cellOf(i))), rims = lists(count, (i, put) => { if (open[i]) put(cellOf(i)); });
  const tris = lists(index.length / 3, (t, put) => {
    const a = index[t * 3] * 3, b = index[t * 3 + 1] * 3, c = index[t * 3 + 2] * 3, r = [0, 1, 2].map(k => [at(Math.min(P[a + k], P[b + k], P[c + k]), k), at(Math.max(P[a + k], P[b + k], P[c + k]), k)]);
    for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) put(x + nx * (y + ny * z));
  });
  const outside = (x0, x1, k) => x1 < lo[k] || x0 > hi[k];
  return {
    /** Whether a particle (`rim`: of an open edge) lies within r of a point. */
    near(x, y, z, r, rim = false) {
      if (outside(x - r, x + r, 0) || outside(y - r, y + r, 1) || outside(z - r, z + r, 2)) return false; const { start, items } = rim ? rims : points, r2 = r * r;
      for (let k = at(z - r, 2); k <= at(z + r, 2); k++) for (let j = at(y - r, 1); j <= at(y + r, 1); j++) for (let i = at(x - r, 0); i <= at(x + r, 0); i++) { const c = i + nx * (j + ny * k); for (let q = start[c]; q < start[c + 1]; q++) { const v = items[q] * 3; if ((P[v] - x) ** 2 + (P[v + 1] - y) ** 2 + (P[v + 2] - z) ** 2 < r2) return true; } }
      return false;
    },
    /** Whether the cloth crosses the line from a to b; with `hit`, called for every triangle that does. */
    crosses(ax, ay, az, bx, by, bz, hit = null) {
      const dx = bx - ax, dy = by - ay, dz = bz - az; let any = false;
      if (outside(Math.min(ax, bx), Math.max(ax, bx), 0) || outside(Math.min(ay, by), Math.max(ay, by), 1) || outside(Math.min(az, bz), Math.max(az, bz), 2)) return false;
      const { start, items } = tris;
      for (let k = at(Math.min(az, bz), 2); k <= at(Math.max(az, bz), 2); k++) for (let j = at(Math.min(ay, by), 1); j <= at(Math.max(ay, by), 1); j++) for (let i = at(Math.min(ax, bx), 0); i <= at(Math.max(ax, bx), 0); i++) {
        const c = i + nx * (j + ny * k);
        for (let q = start[c]; q < start[c + 1]; q++) {
          const t = items[q] * 3, a = index[t] * 3, b = index[t + 1] * 3, e = index[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[a], vy = P[e + 1] - P[a + 1], vz = P[e + 2] - P[a + 2];
          const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-14) continue;
          const sx = ax - P[a], sy = ay - P[a + 1], sz = az - P[a + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
          const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
          const w = (vx * qx + vy * qy + vz * qz) / det; if (w < 0 || w > 1) continue; if (!hit) return true; any = true; hit(index[t], index[t + 1], index[t + 2]);
        }
      }
      return any;
    }
  };
}
/** Which particles lie on an edge that is not sewn to anything. */
export function openEdges(cloth) {
  const T = cloth.triangles, n = cloth.positions.length / 3, rep = leaders(n, cloth.pairs), once = new Map(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = rep[T[t + k]], b = rep[T[t + (k + 1) % 3]], key = Math.min(a, b) * n + Math.max(a, b); once.set(key, (once.get(key) || 0) + 1); }
  const rim = new Uint8Array(n), out = new Uint8Array(n); for (const [key, c] of once) if (c === 1) { rim[key % n] = 1; rim[Math.floor(key / n)] = 1; } for (let i = 0; i < n; i++) out[i] = rim[rep[i]]; return out;
}
