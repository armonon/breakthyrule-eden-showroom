// The Garment Lab's cloth kernel: one garment, stepped with XPBD in small substeps (one solver pass per substep), so a
// fabric's stiffness is what its numbers say and not a result of how many passes the machine had time for.
//
// Units: metres, kilograms, seconds. z is up. Built by build.mjs into site/lab-cloth-kernel.mjs, as WebAssembly and,
// from the same binary, as plain JavaScript for browsers without it, so both give the same numbers.
//
// The page's side (site/lab-cloth.mjs) lays the arrays out with alloc(), fills them and calls step().
typedef float f32; typedef int i32; typedef unsigned char u8;
#define EXPORT(name) __attribute__((export_name(#name))) name
#define SQRT __builtin_sqrtf
#define ABS __builtin_fabsf
#define FLOOR __builtin_floorf
static inline f32 min2(f32 a, f32 b) { return a < b ? a : b; }
static inline f32 max2(f32 a, f32 b) { return a > b ? a : b; }

// ---- memory: one bump allocator, cleared whole when the module gets another garment
extern u8 __heap_base; static u8 *top = 0;
void EXPORT(reset)(void) { top = &__heap_base; }
void *EXPORT(alloc)(i32 bytes) {
  if (!top) top = &__heap_base;
  u8 *at = (u8 *)(((unsigned long)top + 15) & ~15ul); top = at + bytes;
  unsigned long need = ((unsigned long)top + 65535) >> 16, have = __builtin_wasm_memory_size(0);
  if (need > have && __builtin_wasm_memory_grow(0, need - have) == (unsigned long)-1) return 0;
  for (i32 i = 0; i < bytes; i++) at[i] = 0;
  return at;
}
i32 EXPORT(mark)(void) { return (i32)(unsigned long)top; }
void EXPORT(release)(i32 to) { top = (u8 *)(unsigned long)to; }

// ---- the garment
static i32 nv, nt, nh;
static f32 *x, *p, *v, *w;          // positions, positions at the start of the substep, velocities, inverse masses
static i32 *tri; static f32 *tr;    // triangles; per triangle: flat inverse (a1,b1 warp; a2,b2 weft), area, scale of its cloth
static i32 *hin; static f32 *hk;    // hinges (edge a,b, opposite c,d); per hinge: four weights and its stiffness (N/m)
static f32 *anchor, *hold;          // where a particle is held and how firmly (share per second)
static f32 *mu;                     // friction against the body, per particle
static f32 *extra;                  // extra distance to the body, per particle (open edges)
static f32 *press;                  // how much closer to the body than its cushion a particle lies, because its cloth has no give left (m)
static f32 *slack, *flatSlack;      // how far a particle (a triangle's middle) still is from the body: it need not ask again until it has moved that far
void EXPORT(garment)(i32 n, i32 t, i32 h, f32 *x_, f32 *p_, f32 *v_, f32 *w_, i32 *tri_, f32 *tr_, i32 *hin_, f32 *hk_, f32 *an, f32 *ho, f32 *mu_, f32 *ex, f32 *sl, f32 *fs) {
  nv = n; nt = t; nh = h; x = x_; p = p_; v = v_; w = w_; tri = tri_; tr = tr_; hin = hin_; hk = hk_; anchor = an; hold = ho; mu = mu_; extra = ex; slack = sl; flatSlack = fs;
}
// Cloth: stiffness in N/m along the warp, the weft and in shear, the strain each way where it stops giving.
static f32 kWarp, kWeft, kShear, limWarp, limWeft, squash;
void EXPORT(cloth)(f32 warp, f32 weft, f32 shear, f32 lw, f32 lf, f32 sq) { kWarp = warp; kWeft = weft; kShear = shear; limWarp = lw; limWeft = lf; squash = sq; }

// ---- the body: signed distances on a grid
static f32 *field; static i32 fx, fy, fz; static f32 ox, oy, oz, sx, sy, sz;
void EXPORT(body)(f32 *values, i32 nx, i32 ny, i32 nz, f32 x0, f32 y0, f32 z0, f32 hx, f32 hy, f32 hz) {
  field = values; fx = nx; fy = ny; fz = nz; ox = x0; oy = y0; oz = z0; sx = 1.f / hx; sy = 1.f / hy; sz = 1.f / hz;
}
void EXPORT(blend)(f32 *out, f32 *a, f32 *b, i32 n, f32 t) { for (i32 i = 0; i < n; i++) out[i] = a[i] + (b[i] - a[i]) * t; }
// Distance and, in g, its slope (not normalised). Outside the grid: far away.
static inline f32 sample(f32 X, f32 Y, f32 Z, f32 *g) {
  f32 u = (X - ox) * sx, q = (Y - oy) * sy, r = (Z - oz) * sz;
  if (!(u >= 0.f && q >= 0.f && r >= 0.f && u < (f32)(fx - 1) && q < (f32)(fy - 1) && r < (f32)(fz - 1))) return 9.f;
  i32 i = (i32)u, j = (i32)q, k = (i32)r; u -= (f32)i; q -= (f32)j; r -= (f32)k;
  const f32 *c = field + i + fx * (j + fy * k), *d = c + fx * fy;
  f32 a0 = c[0], a1 = c[1], a2 = c[fx], a3 = c[fx + 1], b0 = d[0], b1 = d[1], b2 = d[fx], b3 = d[fx + 1];
  f32 x00 = a0 + (a1 - a0) * u, x10 = a2 + (a3 - a2) * u, x01 = b0 + (b1 - b0) * u, x11 = b2 + (b3 - b2) * u;
  f32 y0 = x00 + (x10 - x00) * q, y1 = x01 + (x11 - x01) * q;
  if (g) {
    f32 g0 = (a1 - a0) + ((a3 - a2) - (a1 - a0)) * q, g1 = (b1 - b0) + ((b3 - b2) - (b1 - b0)) * q;
    g[0] = (g0 + (g1 - g0) * r) * sx; g[1] = ((x10 - x00) + ((x11 - x01) - (x10 - x00)) * r) * sy; g[2] = (y1 - y0) * sz;
  }
  return y0 + (y1 - y0) * r;
}
static f32 probe[4];
f32 *EXPORT(distance)(f32 X, f32 Y, f32 Z) { probe[0] = sample(X, Y, Z, probe + 1); return probe; }

// ---- cloth on cloth: a sleeve against the body of the garment, a hood or a pocket lying on it. Each point against the
// triangles of other parts it is close to; the outer layer is kept outside, parts of one layer on the side they are on.
// Folds within a part may pass through one another: telling a fold from a tangle costs more than it shows.
static f32 gap; static i32 maxc, nc; static i32 *ci; static f32 *cf;   // contacts: point, a, b, c / weights, side, distance wanted
static i32 cellsN, *cellStart, *cellItem, maxItem; static i32 *ns, *ni; static i32 *order, *over;   // which part of the garment a particle and a triangle are of: layer * 16 + part (a seam between two: -1)
void EXPORT(layers)(f32 thickness, i32 cap, i32 *ci_, f32 *cf_, i32 cells, i32 *cs, i32 *cit, i32 items, i32 *nearS, i32 *nearI, i32 *order_, i32 *over_) {
  gap = thickness; maxc = cap; ci = ci_; cf = cf_; cellsN = cells; cellStart = cs; cellItem = cit; maxItem = items; ns = nearS; ni = nearI; order = order_; over = over_; nc = 0;
}
static inline i32 hash(i32 i, i32 j, i32 k) { return (i32)(((unsigned)i * 73856093u ^ (unsigned)j * 19349663u ^ (unsigned)k * 83492791u) % (unsigned)cellsN); }
#define F3(a, i) a[(i) * 3], a[(i) * 3 + 1], a[(i) * 3 + 2]
static void findContacts(f32 cell, f32 reach) {
  nc = 0; if (gap <= 0.f) return;
  f32 inv = 1.f / cell;
  for (i32 i = 0; i <= cellsN; i++) cellStart[i] = 0;
  for (i32 pass = 0; pass < 2; pass++) {
    for (i32 t = 0; t < nt; t++) {
      const f32 *A = x + tri[t * 3] * 3, *B = x + tri[t * 3 + 1] * 3, *C = x + tri[t * 3 + 2] * 3; i32 lo[3], hi[3];
      for (i32 k = 0; k < 3; k++) { lo[k] = (i32)FLOOR((min2(A[k], min2(B[k], C[k])) - reach) * inv); hi[k] = (i32)FLOOR((max2(A[k], max2(B[k], C[k])) + reach) * inv); if (hi[k] - lo[k] > 6) hi[k] = lo[k] + 6; }
      for (i32 i = lo[0]; i <= hi[0]; i++) for (i32 j = lo[1]; j <= hi[1]; j++) for (i32 k = lo[2]; k <= hi[2]; k++) {
        i32 h = hash(i, j, k);
        if (!pass) cellStart[h]++; else { i32 at = --cellStart[h]; if (at < maxItem) cellItem[at] = t; }
      }
    }
    if (!pass) { for (i32 i = 1; i <= cellsN; i++) cellStart[i] += cellStart[i - 1]; if (cellStart[cellsN] > maxItem) return; }
  }
  for (i32 i = 0; i < nv && nc < maxc; i++) {
    f32 X = x[i * 3], Y = x[i * 3 + 1], Z = x[i * 3 + 2];
    if (order[i] < 0) continue;
    i32 h = hash((i32)FLOOR(X * inv), (i32)FLOOR(Y * inv), (i32)FLOOR(Z * inv));
    for (i32 at = cellStart[h]; at < cellStart[h + 1] && nc < maxc; at++) {
      i32 t = cellItem[at]; if (over[t] == order[i]) continue; i32 a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2];
      f32 ax = x[a * 3], ay = x[a * 3 + 1], az = x[a * 3 + 2], ux = x[b * 3] - ax, uy = x[b * 3 + 1] - ay, uz = x[b * 3 + 2] - az, qx = x[c * 3] - ax, qy = x[c * 3 + 1] - ay, qz = x[c * 3 + 2] - az, rx = X - ax, ry = Y - ay, rz = Z - az;
      f32 nx = uy * qz - uz * qy, ny = uz * qx - ux * qz, nz = ux * qy - uy * qx, nn = nx * nx + ny * ny + nz * nz; if (nn < 1e-16f) continue;
      f32 d = (rx * nx + ry * ny + rz * nz) / SQRT(nn); if (ABS(d) > reach) continue;
      // Where on the triangle the point stands (a little past its edges still counts, so no gap is left between two).
      f32 cx = ry * qz - rz * qy, cy = rz * qx - rx * qz, cz = rx * qy - ry * qx; f32 bb = (cx * nx + cy * ny + cz * nz) / nn;
      cx = uy * rz - uz * ry; cy = uz * rx - ux * rz; cz = ux * ry - uy * rx; f32 bc = (cx * nx + cy * ny + cz * nz) / nn, ba = 1.f - bb - bc;
      if (ba < -.05f || bb < -.05f || bc < -.05f) continue;
      i32 skip = 0;
      for (i32 k = ns[i]; k < ns[i + 1]; k++) { i32 q = ni[k]; if (q == a || q == b || q == c) { skip = 1; break; } }
      if (skip) continue;
      f32 side = d >= 0.f ? 1.f : -1.f, want = gap, have = ABS(d);
      if ((order[i] >> 4) != (over[t] >> 4) && field) { // one piece is laid on the other: the outer one belongs further from the body
        f32 g[3]; if (sample(X, Y, Z, g) < 1.f) { f32 out = g[0] * nx + g[1] * ny + g[2] * nz; f32 s = (order[i] > over[t]) == (out > 0.f) ? 1.f : -1.f; if (s != side) { side = s; have = -have; } }
      }
      if (want > have + .0008f) want = have + .0008f; // eased apart, never thrown
      ci[nc * 4] = i; ci[nc * 4 + 1] = a; ci[nc * 4 + 2] = b; ci[nc * 4 + 3] = c;
      cf[nc * 5] = ba; cf[nc * 5 + 1] = bb; cf[nc * 5 + 2] = bc; cf[nc * 5 + 3] = side; cf[nc * 5 + 4] = want; nc++;
    }
  }
}
static void solveContacts(void) {
  for (i32 q = 0; q < nc; q++) {
    i32 i = ci[q * 4], a = ci[q * 4 + 1], b = ci[q * 4 + 2], c = ci[q * 4 + 3]; f32 ba = cf[q * 5], bb = cf[q * 5 + 1], bc = cf[q * 5 + 2], side = cf[q * 5 + 3], want = cf[q * 5 + 4];
    f32 ax = x[a * 3], ay = x[a * 3 + 1], az = x[a * 3 + 2], ux = x[b * 3] - ax, uy = x[b * 3 + 1] - ay, uz = x[b * 3 + 2] - az, qx = x[c * 3] - ax, qy = x[c * 3 + 1] - ay, qz = x[c * 3 + 2] - az;
    f32 nx = uy * qz - uz * qy, ny = uz * qx - ux * qz, nz = ux * qy - uy * qx, nn = nx * nx + ny * ny + nz * nz; if (nn < 1e-16f) continue;
    f32 l = side / SQRT(nn); nx *= l; ny *= l; nz *= l;
    f32 rx = x[i * 3] - ax - ux * bb - qx * bc, ry = x[i * 3 + 1] - ay - uy * bb - qy * bc, rz = x[i * 3 + 2] - az - uz * bb - qz * bc;
    f32 d = rx * nx + ry * ny + rz * nz; if (d >= want) continue;
    f32 sum = w[i] + w[a] * ba * ba + w[b] * bb * bb + w[c] * bc * bc; if (sum <= 0.f) continue;
    f32 s = (want - d) / sum * .5f;
    #define MOVE(k, by) { f32 m = w[k] * (by) * s; x[(k) * 3] += nx * m; x[(k) * 3 + 1] += ny * m; x[(k) * 3 + 2] += nz * m; }
    MOVE(i, 1.f) MOVE(a, -ba) MOVE(b, -bb) MOVE(c, -bc)
    // Cloth drags on cloth: part of the sliding between the two is taken out.
    f32 dx = x[i * 3] - p[i * 3], dy = x[i * 3 + 1] - p[i * 3 + 1], dz = x[i * 3 + 2] - p[i * 3 + 2], ex = (x[a * 3] - p[a * 3]) * ba + (x[b * 3] - p[b * 3]) * bb + (x[c * 3] - p[c * 3]) * bc, ey = (x[a * 3 + 1] - p[a * 3 + 1]) * ba + (x[b * 3 + 1] - p[b * 3 + 1]) * bb + (x[c * 3 + 1] - p[c * 3 + 1]) * bc, ez = (x[a * 3 + 2] - p[a * 3 + 2]) * ba + (x[b * 3 + 2] - p[b * 3 + 2]) * bb + (x[c * 3 + 2] - p[c * 3 + 2]) * bc;
    dx -= ex; dy -= ey; dz -= ez; f32 dn = dx * nx + dy * ny + dz * nz; dx -= dn * nx; dy -= dn * ny; dz -= dn * nz;
    f32 k = .3f * w[i] / sum; x[i * 3] -= dx * k; x[i * 3 + 1] -= dy * k; x[i * 3 + 2] -= dz * k;
  }
}

// ---- one substep's constraints
// What each triangle and hinge pulled with in the last substep, kept: a substep begins with part of it already applied
// and its one pass only has to find what has changed. Without this the pass has to hold the whole weight anew each time
// and cannot: every cloth then hangs as soft as the substep is long, whatever its own stiffness and weight are.
static f32 *lt, *lh, carried = .5f, folded = .5f, heft = 1e9f;
void EXPORT(pulls)(f32 *triangles, f32 *hinges, f32 share, f32 fold, f32 cap, f32 *closer) { press = closer; lt = triangles; lh = hinges; carried = share; folded = fold; heft = cap; }
static f32 h2; static inline f32 within(f32 v, f32 cap) { return v > cap ? cap : v < -cap ? -cap : v; }
static void pull(void) {
  for (i32 t = 0; t < nt; t++) {
    const f32 *r = tr + t * 6; if (r[5] <= 0.f) continue; f32 *l = lt + t * 3; { f32 cap = heft * h2 * r[4] * r[5]; for (i32 c = 0; c < 3; c++) l[c] = within(l[c] * carried, cap); }
    i32 a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; f32 *A = x + a * 3, *B = x + b * 3, *C = x + c * 3, s = r[0], q = r[1], o = -(s + q), s2 = r[2], q2 = r[3], o2 = -(s2 + q2);
    f32 ux = A[0] * o + B[0] * s + C[0] * q, uy = A[1] * o + B[1] * s + C[1] * q, uz = A[2] * o + B[2] * s + C[2] * q, qx = A[0] * o2 + B[0] * s2 + C[0] * q2, qy = A[1] * o2 + B[1] * s2 + C[1] * q2, qz = A[2] * o2 + B[2] * s2 + C[2] * q2;
    f32 lu = SQRT(ux * ux + uy * uy + uz * uz), lq = SQRT(qx * qx + qy * qy + qz * qz); if (lu < 1e-6f || lq < 1e-6f) continue;
    // The two directions' pull on the cloth, shared out to the corners by how each one stretches it.
    f32 m = l[0] / lu, k = l[1] / lq, e = l[2], X = ux * m + qx * e, Y = uy * m + qy * e, Z = uz * m + qz * e, X2 = qx * k + ux * e, Y2 = qy * k + uy * e, Z2 = qz * k + uz * e, wa = w[a], wb = w[b], wc = w[c];
    A[0] += (X * o + X2 * o2) * wa; A[1] += (Y * o + Y2 * o2) * wa; A[2] += (Z * o + Z2 * o2) * wa; B[0] += (X * s + X2 * s2) * wb; B[1] += (Y * s + Y2 * s2) * wb; B[2] += (Z * s + Z2 * s2) * wb; C[0] += (X * q + X2 * q2) * wc; C[1] += (Y * q + Y2 * q2) * wc; C[2] += (Z * q + Z2 * q2) * wc;
  }
  for (i32 h = 0; h < nh; h++) {
    const f32 *k = hk + h * 5; f32 *l = lh + h * 3; if (folded <= 0.f) { l[0] = l[1] = l[2] = 0.f; continue; } l[0] *= folded; l[1] *= folded; l[2] *= folded;
    for (i32 c = 0; c < 4; c++) { i32 i = hin[h * 4 + c]; f32 m = w[i] * k[c]; x[i * 3] += l[0] * m; x[i * 3 + 1] += l[1] * m; x[i * 3 + 2] += l[2] * m; }
  }
}
static inline void stretch(i32 t, f32 idt2) {
  i32 a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; const f32 *r = tr + t * 6; f32 *had = lt + t * 3, wa = w[a], wb = w[b], wc = w[c]; if (wa + wb + wc <= 0.f || r[5] <= 0.f) return;
  f32 *A = x + a * 3, *B = x + b * 3, *C = x + c * 3, k = r[4] * r[5];
  for (i32 way = 0; way < 2; way++) {
    f32 s = r[way * 2], q = r[way * 2 + 1], o = -(s + q); // how the three corners pull on this direction
    f32 fx_ = A[0] * o + B[0] * s + C[0] * q, fy_ = A[1] * o + B[1] * s + C[1] * q, fz_ = A[2] * o + B[2] * s + C[2] * q;
    f32 l = SQRT(fx_ * fx_ + fy_ * fy_ + fz_ * fz_); if (l < 1e-6f) continue;
    f32 e = l - 1.f, sum = wa * o * o + wb * s * s + wc * q * q; if (sum <= 0.f) continue;
    f32 stiff = (way ? kWeft : kWarp) * k; if (e < 0.f) stiff *= squash;
    f32 soft = idt2 / stiff, more = (-e - soft * had[way]) / (sum + soft), lim = way ? limWeft : limWarp;
    if (e + more * sum > lim) more = (lim - e) / sum;
    had[way] += more; f32 m = more / l; fx_ *= m; fy_ *= m; fz_ *= m;
    f32 ga = wa * o, gb = wb * s, gc = wc * q;
    A[0] += fx_ * ga; A[1] += fy_ * ga; A[2] += fz_ * ga; B[0] += fx_ * gb; B[1] += fy_ * gb; B[2] += fz_ * gb; C[0] += fx_ * gc; C[1] += fy_ * gc; C[2] += fz_ * gc;
  }
  f32 s = r[0], q = r[1], o = -(s + q), s2 = r[2], q2 = r[3], o2 = -(s2 + q2);
  f32 ux = A[0] * o + B[0] * s + C[0] * q, uy = A[1] * o + B[1] * s + C[1] * q, uz = A[2] * o + B[2] * s + C[2] * q, qx = A[0] * o2 + B[0] * s2 + C[0] * q2, qy = A[1] * o2 + B[1] * s2 + C[1] * q2, qz = A[2] * o2 + B[2] * s2 + C[2] * q2;
  f32 cs = ux * qx + uy * qy + uz * qz;
  f32 gax = qx * o + ux * o2, gay = qy * o + uy * o2, gaz = qz * o + uz * o2, gbx = qx * s + ux * s2, gby = qy * s + uy * s2, gbz = qz * s + uz * s2, gcx = qx * q + ux * q2, gcy = qy * q + uy * q2, gcz = qz * q + uz * q2;
  f32 sum = wa * (gax * gax + gay * gay + gaz * gaz) + wb * (gbx * gbx + gby * gby + gbz * gbz) + wc * (gcx * gcx + gcy * gcy + gcz * gcz); if (sum <= 1e-12f) return;
  f32 soft = idt2 / (kShear * k), m = (-cs - soft * had[2]) / (sum + soft); had[2] += m; wa *= m; wb *= m; wc *= m;
  A[0] += gax * wa; A[1] += gay * wa; A[2] += gaz * wa; B[0] += gbx * wb; B[1] += gby * wb; B[2] += gbz * wb; C[0] += gcx * wc; C[1] += gcy * wc; C[2] += gcz * wc;
}
// Cloth gives as far as it gives and no further, and pushed together it folds instead of shrinking: triangles still
// beyond either, once more. Most are not, and cost a glance.
#define PACKED .8f
#define CLOSEST .0065f
static inline void limit(i32 t, f32 closer) {
  i32 a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; const f32 *r = tr + t * 6; if (r[5] <= 0.f) return;
  f32 *A = x + a * 3, *B = x + b * 3, *C = x + c * 3;
  for (i32 way = 0; way < 2; way++) {
    f32 s = r[way * 2], q = r[way * 2 + 1], o = -(s + q), lim = 1.f + (way ? limWeft : limWarp);
    f32 X = A[0] * o + B[0] * s + C[0] * q, Y = A[1] * o + B[1] * s + C[1] * q, Z = A[2] * o + B[2] * s + C[2] * q, l = X * X + Y * Y + Z * Z; if (l <= lim * lim) { if (l >= PACKED * PACKED || l < 1e-8f) continue; lim = PACKED; }
    else if (closer > 0.f && l > lim * lim * 1.01f) { press[a] = min2(CLOSEST, press[a] + closer); press[b] = min2(CLOSEST, press[b] + closer); press[c] = min2(CLOSEST, press[c] + closer); }
    f32 ga = w[a] * o, gb = w[b] * s, gc = w[c] * q, sum = ga * o + gb * s + gc * q; if (sum <= 0.f) continue;
    l = SQRT(l); f32 m = (lim - l) / (sum * l); X *= m; Y *= m; Z *= m;
    A[0] += X * ga; A[1] += Y * ga; A[2] += Z * ga; B[0] += X * gb; B[1] += Y * gb; B[2] += Z * gb; C[0] += X * gc; C[1] += Y * gc; C[2] += Z * gc;
  }
}
static inline void bend(i32 h, f32 idt2) {
  i32 a = hin[h * 4], b = hin[h * 4 + 1], c = hin[h * 4 + 2], d = hin[h * 4 + 3]; const f32 *k = hk + h * 5;
  f32 *A = x + a * 3, *B = x + b * 3, *C = x + c * 3, *D = x + d * 3;
  f32 sum = w[a] * k[0] * k[0] + w[b] * k[1] * k[1] + w[c] * k[2] * k[2] + w[d] * k[3] * k[3]; if (sum <= 0.f || k[4] <= 0.f) return;
  f32 soft = idt2 / k[4], m = -1.f / (sum + soft), *had = lh + h * 3;
  f32 lx = (A[0] * k[0] + B[0] * k[1] + C[0] * k[2] + D[0] * k[3] + soft * had[0]) * m, ly = (A[1] * k[0] + B[1] * k[1] + C[1] * k[2] + D[1] * k[3] + soft * had[1]) * m, lz = (A[2] * k[0] + B[2] * k[1] + C[2] * k[2] + D[2] * k[3] + soft * had[2]) * m; had[0] += lx; had[1] += ly; had[2] += lz;
  f32 ga = w[a] * k[0], gb = w[b] * k[1], gc = w[c] * k[2], gd = w[d] * k[3];
  A[0] += lx * ga; A[1] += ly * ga; A[2] += lz * ga; B[0] += lx * gb; B[1] += ly * gb; B[2] += lz * gb; C[0] += lx * gc; C[1] += ly * gc; C[2] += lz * gc; D[0] += lx * gd; D[1] += ly * gd; D[2] += lz * gd;
}
// How far a point at distance d is moved out. The last of the way it is stopped dead; the rest of the room it keeps (its
// own thickness, air) gives like a cushion, so where there is no room for all of it, in an armpit, cloth lies squeezed
// and still instead of being thrown from side to side.
static inline f32 room(f32 want, f32 d) { f32 least = max2(want * .3f, .0027f), soft = (want - d) * .2f; return d < least && least - d > soft ? least - d : soft; }
static i32 touching;
static void collide(f32 thick, f32 loosen) {
  touching = 0; if (!field) return;
  for (i32 i = 0; i < nv; i++) {
    if (w[i] <= 0.f) continue;
    f32 *X = x + i * 3, *P = p + i * 3, dx = X[0] - P[0], dy = X[1] - P[1], dz = X[2] - P[2];
    f32 s = slack[i] - SQRT(dx * dx + dy * dy + dz * dz); if (s > 0.f) { slack[i] = s; continue; }
    f32 g[3], d = sample(X[0], X[1], X[2], g), want = max2(thick + extra[i] - press[i], .003f); press[i] = max2(0.f, press[i] - loosen);
    if (d >= want) { slack[i] = (d - want) * .7f; continue; }
    slack[i] = 0.f; touching++;
    f32 l = SQRT(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]); if (l < 1e-6f) continue;
    l = 1.f / l; f32 nx = g[0] * l, ny = g[1] * l, nz = g[2] * l;
    f32 push = room(want, d); if (push > .02f) push = .02f; X[0] += nx * push; X[1] += ny * push; X[2] += nz * push;
    // Friction (Coulomb): the slide along the skin is held back by as much as the skin presses.
    dx = X[0] - P[0]; dy = X[1] - P[1]; dz = X[2] - P[2]; f32 dn = dx * nx + dy * ny + dz * nz; dx -= dn * nx; dy -= dn * ny; dz -= dn * nz;
    if (dn > push) dn = push; if (dn > 0.f) { P[0] += nx * dn; P[1] += ny * dn; P[2] += nz * dn; } // it comes to rest on the skin, it does not bounce off
    f32 slide = SQRT(dx * dx + dy * dy + dz * dz), grip = mu[i] * push; f32 k = slide <= grip ? 1.f : grip * .8f / slide;
    X[0] -= dx * k; X[1] -= dy * k; X[2] -= dz * k;
  }
  // The middle of each triangle too, or a shoulder, an elbow or a thin arm comes through between the points.
  for (i32 t = 0; t < nt; t++) {
    i32 a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; f32 *A = x + a * 3, *B = x + b * 3, *C = x + c * 3;
    f32 s = flatSlack[t]; if (s > 0.f) {
      const f32 *PA = p + a * 3, *PB = p + b * 3, *PC = p + c * 3; f32 dx = A[0] + B[0] + C[0] - PA[0] - PB[0] - PC[0], dy = A[1] + B[1] + C[1] - PA[1] - PB[1] - PC[1], dz = A[2] + B[2] + C[2] - PA[2] - PB[2] - PC[2];
      s -= SQRT(dx * dx + dy * dy + dz * dz) * (1.f / 3.f); if (s > 0.f) { flatSlack[t] = s; continue; }
    }
    f32 g[3], d = sample((A[0] + B[0] + C[0]) * (1.f / 3.f), (A[1] + B[1] + C[1]) * (1.f / 3.f), (A[2] + B[2] + C[2]) * (1.f / 3.f), g), want = thick * .8f + (extra[a] + extra[b] + extra[c] - press[a] - press[b] - press[c]) * (1.f / 3.f);
    if (d >= want) { flatSlack[t] = (d - want) * .7f; continue; }
    flatSlack[t] = 0.f; f32 sum = w[a] + w[b] + w[c], l = SQRT(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]); if (l < 1e-6f || sum <= 0.f) continue;
    f32 push = room(want, d); if (push > .02f) push = .02f; push *= 3.f / (sum * l); f32 ka = push * w[a], kb = push * w[b], kc = push * w[c];
    A[0] += g[0] * ka; A[1] += g[1] * ka; A[2] += g[2] * ka; B[0] += g[0] * kb; B[1] += g[1] * kb; B[2] += g[2] * kb; C[0] += g[0] * kc; C[1] += g[1] * kc; C[2] += g[2] * kc;
  }
}

/** Steps the garment by `dt` seconds in `n` substeps. drag: velocity lost per second; calm: share of the relative motion
 *  inside a triangle taken out each substep; most: fastest a point may go (m/s).
 *  closer: how fast tight cloth may close in on the body (m/s); 0 while the body itself moves, or a thin arm slips through it.
 *  Returns the mean kinetic energy per particle mass (m²/s²). */
static f32 stats[6];
f32 *EXPORT(step)(f32 dt, i32 n, f32 thick, f32 gravity, f32 drag, f32 calm, f32 most, f32 cell, f32 closer) {
  f32 h = dt / (f32)n, idt2 = 1.f / (h * h), ih = 1.f / h, keep = 1.f / (1.f + drag * h), far = most * h, fastest = 0.f, energy = 0.f;
  for (i32 i = 0; i < nv; i++) slack[i] = 0.f;
  for (i32 t = 0; t < nt; t++) flatSlack[t] = 0.f;
  findContacts(cell, gap + most * dt * .25f < gap * 2.2f ? gap + most * dt * .25f : gap * 2.2f);
  for (i32 q = 0; q < n; q++) {
    for (i32 i = 0; i < nv; i++) {
      f32 *X = x + i * 3, *P = p + i * 3, *V = v + i * 3; P[0] = X[0]; P[1] = X[1]; P[2] = X[2]; if (w[i] <= 0.f) { V[0] = V[1] = V[2] = 0.f; continue; }
      V[2] -= gravity * h; X[0] += V[0] * h; X[1] += V[1] * h; X[2] += V[2] * h;
      f32 k = hold[i] * h; if (k > 0.f) { if (k > .9f) k = .9f; for (i32 c = 0; c < 3; c++) { f32 m = (anchor[i * 3 + c] - X[c]) * k; X[c] += m; P[c] += m; } }
    }
    h2 = h * h; pull(); for (i32 t = 0; t < nt; t++) stretch(t, idt2); for (i32 k = 0; k < nh; k++) bend(k, idt2);
    for (i32 t = nt - 1; t >= 0; t--) limit(t, h * closer);
    for (i32 t = 0; t < nt; t++) limit(t, 0.f);
    solveContacts();
    collide(thick, h * .004f);
    for (i32 i = 0; i < nv; i++) {
      if (w[i] <= 0.f) continue;
      f32 *X = x + i * 3, *P = p + i * 3, *V = v + i * 3, dx = X[0] - P[0], dy = X[1] - P[1], dz = X[2] - P[2], l = SQRT(dx * dx + dy * dy + dz * dz);
      if (l > far) { f32 k = far / l; dx *= k; dy *= k; dz *= k; X[0] = P[0] + dx; X[1] = P[1] + dy; X[2] = P[2] + dz; l = far; }
      f32 k = ih * keep; if (slack[i] <= 0.f) k *= 1.f - .2f * min2(mu[i], .75f); /* lying on something that grips: what little it moves dies away */ V[0] = dx * k; V[1] = dy * k; V[2] = dz * k;
      if (q == n - 1) { if (l > fastest) fastest = l; energy += l * l; }
    }
    if (calm > 0.f) for (i32 t = 0; t < nt; t++) {
      f32 *A = v + tri[t * 3] * 3, *B = v + tri[t * 3 + 1] * 3, *C = v + tri[t * 3 + 2] * 3;
      for (i32 k = 0; k < 3; k++) { f32 m = (A[k] + B[k] + C[k]) * (1.f / 3.f); A[k] += (m - A[k]) * calm; B[k] += (m - B[k]) * calm; C[k] += (m - C[k]) * calm; }
    }
  }
  stats[0] = energy * ih * ih / (f32)(nv ? nv : 1); stats[1] = fastest * ih; stats[2] = (f32)nc; stats[3] = (f32)touching; return stats;
}
