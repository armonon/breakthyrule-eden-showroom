// The Garment Lab · trims on the draped cloth: patch pockets and flaps, and the ribbed knit of cuffs, bands and collars.
// A patch pocket is a second layer sewn on top of a panel. The cloth solver works with one layer, so a patch is not
// simulated: it is cut from its own pattern piece, laid on the panel it is sewn to (`applied` in lab-blocks.mjs) and
// moves with it, standing off by the fullness it has when sewn. Drawing only: nothing here changes the drape.
// A front that opens (button or zip, `bank.opening`) drapes as one piece; its buttons and zip are laid on it here.
import { openingLine, buttonsOn, pocketGap } from './lab-pattern-marks.mjs?v=11';
import { zipPull } from '../labkit/made.mjs';

// The zip pulls' outlines (site/data/zip-pulls.json, from tools/lab/build-zip-pulls.py): fetched once; until they are
// in (and in Node, where there is nothing to fetch) the pull is a plain tab.
let PULLS = null;
const pullsReady = (typeof fetch === 'function' && typeof location !== 'undefined' ? fetch(new URL('./data/zip-pulls.json?v=1', import.meta.url)).then(r => r.ok ? r.json() : null) : Promise.resolve(null)).then(d => (PULLS = d)).catch(() => null);
const FINISH = { silver: { color: 0xd6d6dc, metalness: .95, roughness: .2 }, gold: { color: 0xd8ac4c, metalness: .95, roughness: .26 }, black: { color: 0x1e1e22, metalness: .55, roughness: .38 }, red: { color: 0xa3121c, metalness: .15, roughness: .22 } };
/** A pull cast from its outline: `size` mm tall, its top (the eye) at the origin, hanging down -y, face towards +z. */
function pendantGeometry(T, pull) {
  const d = PULLS?.[pull.shape]; if (!d) { const g = new T.BoxGeometry(.009, .022, .003); g.translate(0, -.011, .0015); return g; }
  const ys = d.outline.map(q => q[1]), top = Math.max(...ys), k = pull.size / (top - Math.min(...ys)); // mm per unit
  const v = q => new T.Vector2(q[0] * k, (q[1] - top) * k), shape = new T.Shape(d.outline.map(v));
  for (const hole of d.holes) shape.holes.push(new T.Path(hole.map(v)));
  const depth = Math.max(1.8, pull.size * .035), bevel = Math.min(.9, depth * .35);
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .8, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, -3.5, bevel); g.scale(.001, .001, .001); g.computeVertexNormals();
  // The jump ring it hangs from, through the top of the casting.
  const ring = new T.TorusGeometry(.0032, .0008, 8, 20); ring.rotateY(Math.PI / 2);
  const all = [g.index ? g.toNonIndexed() : g, ring.index ? ring.toNonIndexed() : ring], out = new T.BufferGeometry(), n = all.reduce((t, x) => t + x.attributes.position.count, 0);
  for (const name of ['position', 'normal']) { const arr = new Float32Array(n * 3); let o = 0; for (const x of all) { arr.set(x.attributes[name].array, o); o += x.attributes[name].array.length; } out.setAttribute(name, new T.BufferAttribute(arr, 3)); }
  for (const x of new Set([g, ring, ...all])) x.dispose();
  return out;
}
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
  // A pocket sewn across a front that opens stops short of it on both sides (as it is cut: openFronts in lab-pattern-marks).
  const across = (p, host) => { const panel = project.pieces.find(x => x.id === host.pieceId), kind = panel?.bank?.opening?.kind; if (!kind || !openingLine(panel)) return [host];
    const sx = host.sx || 1, c = -(host.ox || 0) * sx, xs = p.points.map(q => q.x); if (!(Math.min(...xs) < c - 20 && Math.max(...xs) > c + 20)) return [host];
    const g = pocketGap(kind); return [{ ...host, to: Math.min(host.to, c - g), cutR: true }, { ...host, from: Math.max(host.from, c + g), cutL: true }]; };
  for (const p of patchesOf(project)) for (const host of p.applied.hosts.flatMap(h => across(p, h))) {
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
      const px = a + (b - a) * i / cols, side = Math.min((host.cutR ? b : s[1]) - px, px - (host.cutL ? a : s[0])), foot = py - B.y0, head = B.y1 - py;
      // Flat where it is sewn, full within the first centimetre and a half; a flap hangs free but for its top edge.
      const full = flap ? Math.min(1, head / 9) : Math.min(1, Math.min(side, foot, head * 3) / 14), h = .0028 + (lift - .0028) * Math.sin(full * Math.PI / 2);
      grid2[j].push(put(px, py, h)); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = grid2[j][i], b = grid2[j][i + 1], c = grid2[j + 1][i + 1], d = grid2[j + 1][i]; if (a >= 0 && b >= 0 && c >= 0) idx.push(a, b, c); if (a >= 0 && c >= 0 && d >= 0) idx.push(a, c, d); }
    // Its edge has the cloth's thickness: a narrow wall down to the panel (or, under a flap, a turned hem).
    for (let i = 0; i < cols; i++) rim.push([[0, i], [0, i + 1]], [[rows, i + 1], [rows, i]]); for (let j = 0; j < rows; j++) { if (host.from < -9000 || host.cutL) rim.push([[j + 1, 0], [j, 0]]); if (host.to > 9000 || host.cutR) rim.push([[j, cols], [j + 1, cols]]); }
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

/** Where a point of a piece's flat pattern lies in the cloth: the triangle round it and its weights (or null). */
function locator(ranges, k, triangles, M) {
  const r = ranges[k], tris = []; for (let t = 0; t < triangles.length; t += 3) if (triangles[t] >= r.offset && triangles[t] < r.offset + r.count) tris.push([triangles[t], triangles[t + 1], triangles[t + 2]]);
  return (x, y) => { let best = null, far = Infinity; for (const f of tris) { const [ax, ay, bx, by, cx, cy] = [M[f[0] * 2], M[f[0] * 2 + 1], M[f[1] * 2], M[f[1] * 2 + 1], M[f[2] * 2], M[f[2] * 2 + 1]], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (!d) continue;
    const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, w = 1 - u - v, out = Math.max(0, -u) + Math.max(0, -v) + Math.max(0, -w);
    if (out < far) { far = out; best = [f, [u, v, w]]; if (!out) break; } }
    return far < .05 ? best : null; };
}
/**
 * The buttons and zip of a front that opens, on the draped `cloth` (same arguments as addPatches): buttons as small
 * four-hole discs down the centre front, a zip as a run of teeth with its pull at the top. They follow the cloth.
 */
export function addClosures(T, cloth, { project, ranges, material, triangles }) {
  const stand = project.pieces.some(p => p.bank?.style === 'shirt' && p.bank?.open);
  const jobs = [];
  for (const p of project.pieces) {
    const line = openingLine(p); if (!line) continue;
    const zip = line.kind === 'zip', teeth = Math.max(2, Math.floor(line.length / 4));
    jobs.push({ p, zip, lift: zip ? .0012 : .0016, spots: zip ? Array.from({ length: teeth }, (_, i) => ({ x: 0, y: line.top.y - 4 - (line.length - 8) * i / (teeth - 1) })) : buttonsOn(line, stand) });
    // A shirt's collar stand closes with a button of its own, at the end that laps over the other.
    const st = !zip && project.pieces.find(q => q.bank?.style === 'shirt' && q.bank?.open);
    if (st) { const xs = st.points.map(q => q.x), ys = st.points.map(q => q.y); jobs.push({ p: st, zip: false, lift: .0075, spots: [{ x: Math.min(...xs) + 10, y: (Math.min(...ys) + Math.max(...ys)) / 2 }] }); }
  }
  // (The stand's button sits on its extension past the centre front, which the drape leaves out: it is lifted clear of the collar.)
  for (const { p, zip, spots, lift } of jobs) {
    const k = ranges.findIndex(r => r.pieceId === p.id); if (k < 0) continue;
    const at = locator(ranges, k, triangles, material);
    const found = spots.map(q => at(q.x, q.y)).filter(Boolean); if (!found.length) continue;
    const shape = zip ? new T.BoxGeometry(.0052, .0022, .0016) : new T.CylinderGeometry(.00575, .00575, .0022, 20);
    if (!zip) shape.rotateX(Math.PI / 2); else shape.translate(0, 0, .0004);
    const mat = new T.MeshStandardMaterial(zip ? { color: 0x9a9aa0, metalness: .85, roughness: .35 } : { color: 0xe9e4d8, roughness: .35, metalness: 0 });
    const many = new T.InstancedMesh(shape, mat, found.length); many.frustumCulled = false; many.raycast = () => {}; many.userData.closures = p.id;
    const parts = [many];
    // A zip's pull, at the top; a button's four holes, as a small dark cross on its face.
    let pull = null, slider = null;
    if (zip) {
      // The slider on the teeth, and the pull the visitor chose hanging from it (Pattern › Zip pull).
      const choice = zipPull(p.bank.opening.pull), pm = new T.MeshStandardMaterial(FINISH[choice.finish]);
      const sg = new T.BoxGeometry(.008, .014, .004); sg.translate(0, -.004, .002); slider = new T.Mesh(sg, mat);
      pull = new T.Mesh(pendantGeometry(T, choice), pm); pull.userData.zipPull = choice;
      // Where its foot rests: the cloth one pendant-length down the zip (it lies on the chest, not through it).
      const line = openingLine(p); pull.userData.rest = at(0, Math.max(line.bottom.y + 2, line.top.y - 10 - choice.size));
      for (const o of [slider, pull]) { o.frustumCulled = false; o.raycast = () => {}; parts.push(o); }
      if (!PULLS) pullsReady.then(() => { if (!PULLS || !pull.parent) return; pull.geometry.dispose(); pull.geometry = pendantGeometry(T, choice); });
      cloth.geometry.addEventListener('dispose', () => pm.dispose());
    }
    const holes = zip ? null : new T.InstancedMesh(new T.CylinderGeometry(.0008, .0008, .0004, 6).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2a2620 }), found.length * 4);
    if (holes) { holes.frustumCulled = false; holes.raycast = () => {}; parts.push(holes); }
    const down = new T.Vector3(), side = new T.Vector3(), basis = new T.Matrix4(), foot = new T.Vector3(), footN = new T.Vector3(), face = new T.Vector3(), hang = new T.Vector3();
    const parts0 = Array.isArray(cloth.material) ? cloth.material : [cloth.material], hostMat = parts0[k], m4 = new T.Matrix4(), q = new T.Quaternion(), z = new T.Vector3(0, 0, 1), up = new T.Vector3(), pos = new T.Vector3(), nrm = new T.Vector3(), one = new T.Vector3(1, 1, 1), hole = new T.Vector3();
    let seen = -1;
    const follow = () => {
      const P = cloth.geometry.attributes.position, N = cloth.geometry.attributes.normal; if (!P || P.version === seen) return; seen = P.version;
      const way = hostMat.userData.outward?.value ?? 1;
      found.forEach(([f, w], i) => {
        pos.set(0, 0, 0); nrm.set(0, 0, 0); up.set(0, 0, 0);
        for (let c = 0; c < 3; c++) { const v = f[c] * 3; pos.x += P.array[v] * w[c]; pos.y += P.array[v + 1] * w[c]; pos.z += P.array[v + 2] * w[c]; nrm.x += N.array[v] * w[c]; nrm.y += N.array[v + 1] * w[c]; nrm.z += N.array[v + 2] * w[c]; }
        nrm.normalize().multiplyScalar(way); pos.addScaledVector(nrm, lift); q.setFromUnitVectors(z, nrm); m4.compose(pos, q, one); many.setMatrixAt(i, m4);
        if (holes) for (let h = 0; h < 4; h++) { hole.set(h & 1 ? .0015 : -.0015, h & 2 ? .0015 : -.0015, .0012).applyQuaternion(q).add(pos); m4.compose(hole, q, one); holes.setMatrixAt(i * 4 + h, m4); }
        if (pull && i === 0) {
          slider.position.copy(pos); slider.quaternion.copy(q);
          // It hangs from the slider to where it rests on the cloth below, its face on the cloth.
          const rest = pull.userData.rest; foot.copy(pos); footN.copy(nrm);
          if (rest) { const [rf, rw] = rest; foot.set(0, 0, 0); footN.set(0, 0, 0); for (let c = 0; c < 3; c++) { const v = rf[c] * 3; foot.x += P.array[v] * rw[c]; foot.y += P.array[v + 1] * rw[c]; foot.z += P.array[v + 2] * rw[c]; footN.x += N.array[v] * rw[c]; footN.y += N.array[v + 1] * rw[c]; footN.z += N.array[v + 2] * rw[c]; } footN.normalize().multiplyScalar(way); }
          const top = hang.copy(pos).addScaledVector(nrm, .004);
          foot.addScaledVector(footN, .0055); down.subVectors(foot, top); if (down.lengthSq() < 1e-8) down.set(0, 0, -1); down.normalize();
          face.addVectors(nrm, footN).normalize(); face.addScaledVector(down, -face.dot(down)).normalize(); side.crossVectors(face, down).normalize(); // x = up × face
          basis.makeBasis(side, down.clone().negate(), face); pull.quaternion.setFromRotationMatrix(basis); pull.position.copy(top);
        }
      });
      many.instanceMatrix.needsUpdate = true; if (holes) holes.instanceMatrix.needsUpdate = true;
    };
    const own = many.updateMatrixWorld; many.updateMatrixWorld = function (force) {
      // Hidden while the fit map stands in for the cloth's own material.
      const shown = cloth.material === hostMat || (Array.isArray(cloth.material) && cloth.material[k] === hostMat); for (const o of parts) o.visible = shown;
      if (shown) follow(); own.call(this, force);
    };
    cloth.geometry.addEventListener('dispose', () => { for (const o of parts) { cloth.remove(o); o.geometry.dispose(); } mat.dispose(); holes?.material.dispose(); });
    for (const o of parts) cloth.add(o);
  }
}
