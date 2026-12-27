// How the Garment Lab's cloth is drawn from where the solver has it: ripples one cell wide are washed out (Taubin, which
// keeps the garment's size), the cloth beside a seam is eased so the seam reads as a seam and not as a fin, normals are
// joined across stitches, and the whole lies a hair off the body, its real thickness, so skin never flickers through.
// The simulation itself is never touched. Runs in the cloth worker for a cloth that moves and on the page for one that
// comes back settled; no three.js.
/** `cloth` from clothOf, `s` its structure, `lift` in metres. Returns look(sim) → { pos, nrm, outward } in the arrays given. */
export function makeLook(cloth, s, lift = .005) {
  const { tri, to, n } = s, all = s.all, nt = tri.length / 3, near = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = tri[t + k], b = tri[t + (k + 1) % 3]; if (a !== b) { near[a].add(b); near[b].add(a); } }
  const start = new Int32Array(n + 1); for (let i = 0; i < n; i++) start[i + 1] = start[i] + near[i].size;
  const next = new Int32Array(start[n]); { let k = 0; for (const l of near) for (const j of l) next[k++] = j; }
  // Hems and necklines are smoothed along their own edge only, or they would creep inward.
  const edge = new Map(); for (const [a, b] of s.rimEdges) for (const [u, v] of [[to[a], to[b]], [to[b], to[a]]]) (edge.get(u) || edge.set(u, []).get(u)).push(v);
  // Points sewn from more than one particle, and two rings of cloth around them.
  const count = new Uint8Array(n); for (let i = 0; i < all; i++) count[to[i]] = Math.min(9, count[to[i]] + 1);
  const seam = new Set(); for (let i = 0; i < n; i++) if (count[i] > 1) { seam.add(i); for (const j of near[i]) { seam.add(j); for (const k of near[j]) seam.add(k); } }
  const beside = Int32Array.from(seam).filter(i => !s.rim[i]);
  const P = new Float32Array(n * 3), S = new Float32Array(n * 3), L = new Float32Array(n * 3), N = new Float32Array(n * 3), pieces = cloth.pieces, outward = new Float32Array(pieces.length).fill(1), triPiece = Int32Array.from({ length: nt }, (_, t) => s.pieceOf[cloth.triangles[t * 3]]);
  const middle = (i, k) => { const e = edge.get(i); let sum = 0; if (e) { for (const j of e) sum += P[j * 3 + k]; return sum / e.length; } for (let q = start[i]; q < start[i + 1]; q++) sum += P[next[q] * 3 + k]; return sum / (start[i + 1] - start[i] || 1); };
  /**
   * Which side of each piece is its outside. A mirrored copy is cut the other way round, so its front faces point into
   * the body. Cloth round a body is convex: the cloth within 12 cm of a point has its middle on the inner side.
   */
  const pick = pieces.map(p => { const step = Math.max(1, Math.floor(p.count / 160)), l = []; for (let i = p.offset; i < p.offset + p.count; i += step) l.push(to[i]); return l; }), refs = []; for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 900))) refs.push(i);
  const F = new Float32Array(all * 3); let turns = 0;
  const orient = () => pick.forEach((list, k) => {
    let vote = 0; const p = pieces[k];
    for (let q = 0; q < list.length; q++) {
      const v = p.offset + q * Math.max(1, Math.floor(p.count / 160)), i = list[q] * 3, x = P[i], y = P[i + 1], z = P[i + 2]; let cx = 0, cy = 0, cz = 0, m = 0;
      for (const j of refs) { const dx = P[j * 3] - x, dy = P[j * 3 + 1] - y, dz = P[j * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < .0144) { cx += dx; cy += dy; cz += dz; m++; } }
      if (m > 3) vote -= Math.sign(F[v * 3] * cx + F[v * 3 + 1] * cy + F[v * 3 + 2] * cz);
    }
    if (vote) outward[k] = vote > 0 ? 1 : -1;
  });
  return (sim, pos = new Float32Array(all * 3), nrm = new Float32Array(all * 3)) => {
    for (let i = 0; i < all; i++) { const j = to[i] * 3; P[j] = sim[i * 3]; P[j + 1] = sim[i * 3 + 1]; P[j + 2] = sim[i * 3 + 2]; }
    S.set(P);
    for (const f of [.5, -.53, .5, -.53]) { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) L[i * 3 + k] = middle(i, k) - P[i * 3 + k]; for (let i = 0; i < n * 3; i++) P[i] += L[i] * f; }
    for (const f of [.5, -.52, .5, -.52]) { for (const i of beside) for (let k = 0; k < 3; k++) L[i * 3 + k] = middle(i, k) - P[i * 3 + k]; for (const i of beside) for (let k = 0; k < 3; k++) P[i * 3 + k] += L[i * 3 + k] * f; }
    const face = t => { const a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, c = tri[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
    if (turns++ % 12 === 0) { F.fill(0); for (let t = 0; t < nt; t++) { const [x, y, z] = face(t); for (let k = 0; k < 3; k++) { const v = cloth.triangles[t * 3 + k] * 3; F[v] += x; F[v + 1] += y; F[v + 2] += z; } } orient(); }
    // One normal for each point, turned to the outside, so a seam between pieces cut opposite ways is lit as one cloth.
    N.fill(0); for (let t = 0; t < nt; t++) { const [x, y, z] = face(t), o = outward[triPiece[t]]; for (let k = 0; k < 3; k++) { const v = tri[t * 3 + k] * 3; N[v] += x * o; N[v + 1] += y * o; N[v + 2] += z * o; } }
    for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    // Smoothing flattens a ridge (the top of a shoulder), which would let the skin out: no point is drawn further in than it lies.
    for (let i = 0; i < n * 3; i += 3) { const d = (P[i] - S[i]) * N[i] + (P[i + 1] - S[i + 1]) * N[i + 1] + (P[i + 2] - S[i + 2]) * N[i + 2]; if (d < 0) for (let k = 0; k < 3; k++) P[i + k] -= N[i + k] * d; }
    for (let i = 0; i < all; i++) { const j = to[i] * 3, o = outward[s.pieceOf[i]]; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[j + k] + N[j + k] * lift; nrm[i * 3 + k] = N[j + k] * o; } }
    return { pos, nrm, outward };
  };
}
