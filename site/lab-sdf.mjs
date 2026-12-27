// The body's collision field for the Lab's fitting room, as plain arrays in and out, so it runs in a worker
// (lab-sdf-worker.mjs) and, where workers are missing, on the page with pauses. lab-fitting.mjs quickSdf gathers the
// meshes; this does the work.
//
// Same grid and the same signed distances as Form's buildBodySdf (tools/lab/form-fabric/btr-sdf.ts): each triangle
// writes its exact distance into the cells within `reach` of it, signed by the side of the closest point's smoothed
// normal; cells farther out take their distance and side from the nearest exact cell by a chamfer sweep.
//
// meshes: [{ W: Float32Array world positions (xyz per vertex), idx: Uint32Array | Uint16Array | null }]
// grid:   { min: [x,y,z], h: [cell x,y,z], dims: [nx,ny,nz], reach: cells }
// pause:  optional async function, called every so often (the page's breather); never in the worker.
export async function sdfField(meshes, { min, h, dims, reach = 3 }, pause = null) {
  const parts = [];
  for (const { W, idx } of meshes) {
    const n = W.length / 3;
    // Smoothed normals: area-weighted face normals summed over every vertex at the same place (UV seams split them).
    // Same place = the same position to 0.1 mm, as one number (each axis within ±3 m), not a text key per vertex.
    const ids = new Map(), id = new Int32Array(n);
    for (let i = 0; i < n; i++) { const k = ((Math.round(W[i * 3] * 1e4) + 3e4) * 6e4 + Math.round(W[i * 3 + 1] * 1e4) + 3e4) * 6e4 + Math.round(W[i * 3 + 2] * 1e4) + 3e4; let j = ids.get(k); if (j === undefined) ids.set(k, j = ids.size); id[i] = j; }
    const N = new Float32Array(ids.size * 3), count = idx ? idx.length : n, at = t => idx ? idx[t] : t;
    for (let t = 0; t < count; t += 3) {
      const a = at(t) * 3, b = at(t + 1) * 3, c = at(t + 2) * 3;
      const ux = W[b] - W[a], uy = W[b + 1] - W[a + 1], uz = W[b + 2] - W[a + 2], wx = W[c] - W[a], wy = W[c + 1] - W[a + 1], wz = W[c + 2] - W[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const q of [a, b, c]) { const j = id[q / 3] * 3; N[j] += nx; N[j + 1] += ny; N[j + 2] += nz; }
    }
    for (let j = 0; j < N.length; j += 3) { const l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; N[j] /= l; N[j + 1] /= l; N[j + 2] /= l; }
    const pt = new Float32Array(count * 3), pn = new Float32Array(count * 3);
    for (let t = 0; t < count; t++) { const q = at(t), j = id[q] * 3; pt[t * 3] = W[q * 3]; pt[t * 3 + 1] = W[q * 3 + 1]; pt[t * 3 + 2] = W[q * 3 + 2]; pn[t * 3] = N[j]; pn[t * 3 + 1] = N[j + 1]; pn[t * 3 + 2] = N[j + 2]; }
    parts.push([pt, pn]);
    await pause?.();
  }
  const total3 = parts.reduce((a, [pt]) => a + pt.length, 0), tri = new Float32Array(total3), nor = new Float32Array(total3);
  { let o = 0; for (const [pt, pn] of parts) { tri.set(pt, o); nor.set(pn, o); o += pt.length; } }
  if (!tri.length) return null;
  const [dx, dy, dz] = dims, cell = Math.max(...h);
  const total = dx * dy * dz, R = reach * cell, best = new Float32Array(total).fill(R * R), values = new Float32Array(total), near = new Uint8Array(total);
  // Exact distances by triangle (closest point on a triangle: Ericson, Real-Time Collision Detection 5.1.5).
  let bu = 0, bv = 0, bw = 0;
  const closest = (px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) { bu = 1; bv = 0; bw = 0; return; }
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { bu = 0; bv = 1; bw = 0; return; }
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); bu = 1 - t; bv = t; bw = 0; return; }
    const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) { bu = 0; bv = 0; bw = 1; return; }
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); bu = 1 - t; bv = 0; bw = t; return; }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / ((d4 - d3) + (d5 - d6)); bu = 0; bv = 1 - t; bw = t; return; }
    const den = 1 / (va + vb + vc); bv = vb * den; bw = vc * den; bu = 1 - bv - bw;
  };
  const lo = (x, k) => Math.max(0, Math.ceil((x - R - min[k]) / h[k])), hi = (x, k) => Math.min(dims[k] - 1, Math.floor((x + R - min[k]) / h[k]));
  for (let t = 0; t < tri.length; t += 9) {
    const ax = tri[t], ay = tri[t + 1], az = tri[t + 2], bx = tri[t + 3], by = tri[t + 4], bz = tri[t + 5], cx = tri[t + 6], cy = tri[t + 7], cz = tri[t + 8];
    const x0 = lo(Math.min(ax, bx, cx), 0), x1 = hi(Math.max(ax, bx, cx), 0), y0 = lo(Math.min(ay, by, cy), 1), y1 = hi(Math.max(ay, by, cy), 1), z0 = lo(Math.min(az, bz, cz), 2), z1 = hi(Math.max(az, bz, cz), 2);
    for (let z = z0; z <= z1; z++) { const pz = min[2] + z * h[2]; for (let y = y0; y <= y1; y++) { const py = min[1] + y * h[1]; let i = x0 + dx * (y + dy * z); for (let x = x0; x <= x1; x++, i++) {
      const px = min[0] + x * h[0];
      closest(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz);
      const qx = ax * bu + bx * bv + cx * bw, qy = ay * bu + by * bv + cy * bw, qz = az * bu + bz * bv + cz * bw, ex = px - qx, ey = py - qy, ez = pz - qz, d2 = ex * ex + ey * ey + ez * ez;
      if (d2 >= best[i]) continue;
      best[i] = d2; near[i] = 1;
      const nx = nor[t] * bu + nor[t + 3] * bv + nor[t + 6] * bw, ny = nor[t + 1] * bu + nor[t + 4] * bv + nor[t + 7] * bw, nz = nor[t + 2] * bu + nor[t + 5] * bv + nor[t + 8] * bw, d = Math.sqrt(d2);
      values[i] = ex * nx + ey * ny + ez * nz >= 0 ? d : -d;
    } } }
    if (pause && t % 900 === 891) await pause();
  }
  // Far cells: distance and side from the nearest exact cell, by a chamfer sweep both ways over the 26 neighbours.
  const D = new Float32Array(total), S = new Float32Array(total);
  for (let i = 0; i < total; i++) { D[i] = near[i] ? Math.abs(values[i]) : Infinity; S[i] = values[i] < 0 ? -1 : 1; }
  const half = []; for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { if (z === 0 && (y > 0 || (y === 0 && x >= 0))) continue; half.push([x, y, z, Math.hypot(x * h[0], y * h[1], z * h[2])]); }
  // Visits cells in the same order as one flat pass (z, then y, then x; reversed for dir -1), with flat neighbour tables.
  const OX = Int8Array.from(half, o => o[0]), OY = Int8Array.from(half, o => o[1]), OZ = Int8Array.from(half, o => o[2]), OW = Float32Array.from(half, o => o[3]), K = half.length;
  const sweep = async dir => {
    const OI = Int32Array.from(half, o => dir * (o[0] + dx * (o[1] + dy * o[2])));
    for (let zi = 0; zi < dz; zi++) {
      const z = dir > 0 ? zi : dz - 1 - zi;
      for (let yi = 0; yi < dy; yi++) {
        const y = dir > 0 ? yi : dy - 1 - yi;
        for (let xi = 0; xi < dx; xi++) {
          const x = dir > 0 ? xi : dx - 1 - xi, i = x + dx * (y + dy * z); if (near[i]) continue;
          let d = D[i], s = S[i];
          for (let k = 0; k < K; k++) {
            const X = x + OX[k] * dir, Y = y + OY[k] * dir, Z = z + OZ[k] * dir;
            if (X < 0 || Y < 0 || Z < 0 || X >= dx || Y >= dy || Z >= dz) continue;
            const j = i + OI[k], e = D[j] + OW[k]; if (e < d) { d = e; s = S[j]; }
          }
          D[i] = d; S[i] = s;
        }
      }
      await pause?.();
    }
  };
  await sweep(1); await sweep(-1);
  for (let i = 0; i < total; i++) if (!near[i]) values[i] = S[i] * Math.max(R, Number.isFinite(D[i]) ? D[i] : R);
  return sides(values, dims, h);
}

/**
 * Which side of the body each cell is on, told from the whole field. A character is several open shells (a head set into
 * a neck, a mouth, eyelids); at their rims the nearest normal can point the wrong way, and a wedge of "inside" then
 * stands out of the nape into the open air, where a collar shakes on it. Told level by level, where the openings (no skin
 * under a starter top, trouser legs open at the hem) do not show: at each height the air reaches in from the edge of the
 * grid through every cell clear of a surface; whatever it cannot reach is inside. Cells right at a surface side with the
 * cells round them. Distances stay as they are. Changes `values` in place.
 */
export function sides(values, [dx, dy, dz], h) {
  const total = values.length, skin = .75 * Math.max(...h), up = dx * dy, air = new Uint8Array(total), queue = new Int32Array(total); let head = 0, tail = 0;
  const reach = i => { if (!air[i] && Math.abs(values[i]) >= skin) { air[i] = 1; queue[tail++] = i; } };
  for (let z = 0; z < dz; z++) for (let y = 0; y < dy; y++) for (let x = 0; x < dx; x++) if (!x || !y || x === dx - 1 || y === dy - 1) reach(x + dx * y + up * z);
  while (head < tail) { const i = queue[head++], x = i % dx, y = ((i % up) / dx) | 0; if (x) reach(i - 1); if (x < dx - 1) reach(i + 1); if (y) reach(i - dx); if (y < dy - 1) reach(i + dx); }
  const close = []; for (let i = 0; i < total; i++) { const d = Math.abs(values[i]); if (d >= skin) values[i] = air[i] ? d : -d; else close.push(i); }
  const near = []; for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y || z) near.push(x + dx * y + up * z);
  for (let pass = 0; pass < 3; pass++) for (const i of close) { let sum = 0; for (const o of near) sum += values[i + o] ?? 0; if (Math.abs(sum) > 26 * .12 * skin) values[i] = Math.sign(sum) * Math.abs(values[i]); }
  return values;
}
