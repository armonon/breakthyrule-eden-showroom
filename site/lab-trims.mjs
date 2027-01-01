// The Garment Lab · trims on the draped cloth: patch pockets and flaps, and the ribbed knit of cuffs, bands and collars.
// A patch pocket is a second layer sewn on top of a panel. The cloth solver works with one layer, so a patch is not
// simulated: it is cut from its own pattern piece, laid on the panel it is sewn to (`applied` in lab-blocks.mjs) and
// moves with it, standing off by the fullness it has when sewn. Drawing only: nothing here changes the drape.
const outlineAt = (p, y) => { let lo = Infinity, hi = -Infinity; const n = p.points.length; for (let e = 0; e < n; e++) { const a = p.points[e], b = p.points[(e + 1) % n], c = p.curves?.find(x => x.edgeIndex === e), steps = c ? 16 : 1; let q = a; for (let i = 1; i <= steps; i++) { const t = i / steps, u = 1 - t, r = c ? { x: u * u * u * a.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * b.y } : b; if ((q.y - y) * (r.y - y) <= 0) { const k = r.y === q.y ? 0 : (y - q.y) / (r.y - q.y), x = q.x + (r.x - q.x) * k; lo = Math.min(lo, x); hi = Math.max(hi, x); } q = r; } } return lo <= hi ? [lo, hi] : null; };
const bounds = p => { const x = p.points.map(q => q.x), y = p.points.map(q => q.y); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; };
/** Pieces drawn as patches on `cloth`, and what a patch may be sewn to. */
export const patchesOf = project => project.pieces.filter(p => p.applied?.hosts?.length);

/**
 * Adds the patches of `project` to the draped `cloth` (a mesh with one group a piece in `ranges`, flat coordinates in
 * `material`). They follow every later change of the cloth's shape by themselves and go when its geometry does.
 * `fabric(bounds)` makes the cloth's own material.
 */
export function addPatches(T, cloth, { project, ranges, material, triangles, fabric }) {
  for (const p of patchesOf(project)) for (const host of p.applied.hosts) {
    const k = ranges.findIndex(r => r.pieceId === host.pieceId), panel = project.pieces.find(x => x.id === host.pieceId); if (k < 0 || !panel) continue;
    const r = ranges[k], B = bounds(p), W = B.x1 - B.x0, H = B.y1 - B.y0, rows = Math.max(2, Math.ceil(H / 11)), cols = Math.max(2, Math.ceil(W / 11)), lift = p.applied.lift / 1000, flap = p.part === 'flap';
    // The panel's triangles in a coarse grid, to find the one under each point of the patch.
    const cell = 40, grid = new Map(), M = material, tris = []; for (let t = 0; t < triangles.length; t += 3) if (triangles[t] >= r.offset && triangles[t] < r.offset + r.count) { const f = [triangles[t], triangles[t + 1], triangles[t + 2]], i = tris.push(f) - 1, xs = f.map(v => M[v * 2]), ys = f.map(v => M[v * 2 + 1]); for (let a = Math.floor(Math.min(...xs) / cell); a <= Math.floor(Math.max(...xs) / cell); a++) for (let b = Math.floor(Math.min(...ys) / cell); b <= Math.floor(Math.max(...ys) / cell); b++) { const key = a + ':' + b; (grid.get(key) || grid.set(key, []).get(key)).push(i); } }
    const under = (x, y) => { let best = null, far = Infinity; for (let ring = 0; ring < 3 && far > 1e-6; ring++) for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== ring) continue; for (const i of grid.get((Math.floor(x / cell) + a) + ':' + (Math.floor(y / cell) + b)) || []) { const [p0, p1, p2] = tris[i], ax = M[p0 * 2], ay = M[p0 * 2 + 1], bx = M[p1 * 2] - ax, by = M[p1 * 2 + 1] - ay, cx = M[p2 * 2] - ax, cy = M[p2 * 2 + 1] - ay, d = bx * cy - cx * by || 1e-9, u = ((x - ax) * cy - cx * (y - ay)) / d, v = (bx * (y - ay) - (x - ax) * by) / d, w = 1 - u - v, out = Math.max(0, -u, -v, -w); if (out < far) { far = out; best = [i, w, u, v]; } } } return best; };
    const seamX = y => { const s = outlineAt(panel, y); return s ? (host.edge > 0 ? s[1] : s[0]) : host.ox; };
    const verts = [], where = [], off = [], uv = [], idx = [];
    const put = (px, py, height) => { const y = host.oy + py, x = (host.edge ? seamX(y) : host.ox) + host.sx * px, q = under(x, y); if (!q) return -1; where.push(tris[q[0]][0], tris[q[0]][1], tris[q[0]][2]); verts.push(q[1], q[2], q[3]); off.push(height); uv.push((px - B.x0) / W, (py - B.y0) / H); return off.length - 1; };
    const grid2 = [], rim = [];
    for (let j = 0; j <= rows; j++) { const py = B.y0 + H * j / rows, s = outlineAt(p, Math.min(B.y1 - .01, Math.max(B.y0 + .01, py))), a = Math.max(s[0], host.from), b = Math.min(s[1], host.to); grid2.push([]); for (let i = 0; i <= cols; i++) {
      const px = a + (b - a) * i / cols, side = Math.min(s[1] - px, px - s[0]), foot = py - B.y0, head = B.y1 - py;
      // Flat where it is sewn, full within the first centimetre and a half; a flap hangs free but for its top edge.
      const full = flap ? Math.min(1, head / 9) : Math.min(1, Math.min(side, foot, head * 3) / 14), h = .0028 + (lift - .0028) * Math.sin(full * Math.PI / 2);
      grid2[j].push(put(px, py, h)); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = grid2[j][i], b = grid2[j][i + 1], c = grid2[j + 1][i + 1], d = grid2[j + 1][i]; if (a >= 0 && b >= 0 && c >= 0) idx.push(a, b, c); if (a >= 0 && c >= 0 && d >= 0) idx.push(a, c, d); }
    // Its edge has the cloth's thickness: a narrow wall down to the panel (or, under a flap, a turned hem).
    for (let i = 0; i < cols; i++) rim.push([[0, i], [0, i + 1]], [[rows, i + 1], [rows, i]]); for (let j = 0; j < rows; j++) { if (host.from < -9000) rim.push([[j + 1, 0], [j, 0]]); if (host.to > 9000) rim.push([[j, cols], [j + 1, cols]]); }
    const low = new Map(), lower = v => { if (!low.has(v)) { for (let c = 0; c < 3; c++) { where.push(where[v * 3 + c]); verts.push(verts[v * 3 + c]); } off.push(Math.max(-.001, flap ? off[v] - .004 : -.001)); uv.push(uv[v * 2], uv[v * 2 + 1]); low.set(v, off.length - 1); } return low.get(v); };
    for (const [[j0, i0], [j1, i1]] of rim) { const a = grid2[j0][i0], b = grid2[j1][i1]; if (a < 0 || b < 0) continue; const c = lower(a), d = lower(b); idx.push(a, c, b, b, c, d); }
    if (!idx.length) continue;
    const geo = new T.BufferGeometry(), n = off.length; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(idx);
    const mat = fabric({ width: W, height: H }); mat.map = stitching(T, p, B); mat.needsUpdate = true;
    printOn(mat, project, p, B);
    const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.userData.patch = p.id; mesh.renderOrder = 1; mesh.raycast = () => {};
    let seen = -1; const parts = Array.isArray(cloth.material) ? cloth.material : [cloth.material], hostMat = parts[k];
    const follow = () => {
      const P = cloth.geometry.attributes.position, N = cloth.geometry.attributes.normal; if (!P || P.version === seen) return; seen = P.version;
      const p0 = P.array, n0 = N.array, out = geo.attributes.position.array, way = hostMat.userData.outward?.value ?? 1;
      for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0; for (let c = 0; c < 3; c++) { const v = where[i * 3 + c] * 3, w = verts[i * 3 + c]; x += p0[v] * w; y += p0[v + 1] * w; z += p0[v + 2] * w; nx += n0[v] * w; ny += n0[v + 1] * w; nz += n0[v + 2] * w; } const l = off[i] * way / (Math.hypot(nx, ny, nz) || 1); out[i * 3] = x + nx * l; out[i * 3 + 1] = y + ny * l; out[i * 3 + 2] = z + nz * l; }
      geo.computeVertexNormals(); geo.attributes.position.needsUpdate = true;
      // Which way the patch itself faces, for the shading of its inside.
      const g = geo.attributes.normal.array; let vote = 0; for (let i = 0; i < n; i += 7) { const v = where[i * 3] * 3; vote += Math.sign((g[i * 3] * n0[v] + g[i * 3 + 1] * n0[v + 1] + g[i * 3 + 2] * n0[v + 2]) * way); } if (mat.userData.outward) mat.userData.outward.value = vote >= 0 ? 1 : -1;
    };
    // Runs whenever the scene is about to be drawn; the cloth's own code needs to know nothing about it.
    const up = mesh.updateMatrixWorld; mesh.updateMatrixWorld = function (force) {
      const own = cloth.material === hostMat || (Array.isArray(cloth.material) && cloth.material[k] === hostMat); mesh.visible = own; // the fit map shows the panel itself
      if (own) { follow(); if (mat.opacity !== hostMat.opacity || mat.transparent !== hostMat.transparent) { mat.opacity = hostMat.opacity; mat.transparent = hostMat.transparent; mat.depthWrite = hostMat.depthWrite; mat.needsUpdate = true; } if (!mat.userData.plain?.equals(hostMat.color) && !hostMat.map) { mat.userData.plain = hostMat.color.clone(); if (mat.userData.reprint) mat.userData.reprint(hostMat.color); else mat.color.copy(hostMat.color); } }
      up.call(this, force);
    };
    cloth.geometry.addEventListener('dispose', () => { cloth.remove(mesh); geo.dispose(); mat.map?.dispose(); mat.normalMap?.dispose(); mat.dispose(); });
    cloth.add(mesh);
  }
}
/** Rows of topstitching inside a patch's sewn edges, as a map the cloth's colour is multiplied by. */
/** Artwork placed on the pocket's own piece is printed on the patch, under its stitching, on the cloth's colour. */
function printOn(mat, project, p, B) {
  const art = (project.graphics || []).filter(g => g.pieceId === p.id && g.dataUrl); if (!art.length) return;
  Promise.all(art.map(g => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = g.dataUrl; }))).then(images => {
    const t = mat.map, c = t?.image; if (!c?.getContext) return;
    const k = c.width / (B.x1 - B.x0), ctx = c.getContext('2d'), keep = document.createElement('canvas'); keep.width = c.width; keep.height = c.height; keep.getContext('2d').drawImage(c, 0, 0);
    // The cloth's colour goes into the picture, so the material itself is white; a new colour paints it again.
    mat.userData.reprint = color => {
      ctx.save(); ctx.fillStyle = '#' + color.getHexString(); ctx.fillRect(0, 0, c.width, c.height);
      ctx.setTransform(k, 0, 0, -k, -B.x0 * k, c.height + B.y0 * k);
      art.forEach((g, i) => { if (!images[i]) return; ctx.save(); ctx.translate(g.x, g.y); ctx.rotate((g.rotation || 0) * Math.PI / 180); ctx.scale(1, -1); ctx.globalAlpha = g.opacity ?? 1; ctx.drawImage(images[i], -g.width / 2, -g.height / 2, g.width, g.height); ctx.restore(); });
      ctx.restore(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(keep, 0, 0); ctx.globalCompositeOperation = 'source-over';
      t.needsUpdate = true; mat.color.set(0xffffff); mat.needsUpdate = true;
    };
    mat.userData.reprint(mat.userData.plain || mat.color.clone());
  }).catch(() => {});
}
function stitching(T, p, B) {
  const W = B.x1 - B.x0, H = B.y1 - B.y0, k = 512 / Math.max(W, H), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2;
  for (const inset of [4, 10]) { ctx.beginPath(); p.points.forEach((q, i) => { const n = p.points.length, curve = p.curves?.find(v => v.edgeIndex === i), map = v => [(v.x + Math.sign(cx - v.x) * inset - B.x0) * k, c.height - (v.y + Math.sign(cy - v.y) * inset - B.y0) * k], to = p.points[(i + 1) % n]; if (!i) ctx.moveTo(...map(q)); curve ? ctx.bezierCurveTo(...map(curve.c1), ...map(curve.c2), ...map(to)) : ctx.lineTo(...map(to)); });
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(0,0,0,.10)'; ctx.lineWidth = 2.6 * k; ctx.stroke(); ctx.setLineDash([3 * k, 1.2 * k]); ctx.strokeStyle = 'rgba(0,0,0,.42)'; ctx.lineWidth = .8 * k; ctx.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
let ribs = null;
/** A 2x2 rib as a normal map: upright ribs, eight to a 32 mm tile. */
export function ribNormal(T) {
  if (ribs) return ribs; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const ctx = c.getContext('2d'), img = ctx.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * 8 * Math.PI * 2, v = y / N * 22 * Math.PI * 2, nx = Math.sin(u) * .85, ny = Math.sin(v + (Math.cos(u) > 0 ? 0 : Math.PI)) * .16, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4; img.data[i] = (nx / l * .5 + .5) * 255; img.data[i + 1] = (ny / l * .5 + .5) * 255; img.data[i + 2] = (1 / l * .5 + .5) * 255; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0); ribs = new T.CanvasTexture(c); ribs.wrapS = ribs.wrapT = T.RepeatWrapping; ribs.anisotropy = 8; return ribs;
}
export const isRib = piece => /^(neckband|cuff|hemband)$/.test(piece?.part || '') && !(piece?.bank?.item === 'collar' || (piece?.bank?.style === 'shirt' && piece?.bank?.open));
