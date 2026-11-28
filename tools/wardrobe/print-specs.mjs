// Reads each wearable product's source GLB and records where its artwork sits (assets/wardrobe/manifest.json,
// products[*].prints): the rectangle on the garment, front or back, and how the artwork image maps onto it.
// The generator projects that rectangle onto the garment it cuts for the character (tools/character/ara-ext/cut.ts).
//   node tools/wardrobe/print-specs.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const repo = resolve(import.meta.dirname, '../..'), file = resolve(repo, 'assets/wardrobe/manifest.json'), manifest = JSON.parse(readFileSync(file, 'utf8'));
function glb(path) {
  const b = readFileSync(path), n = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n);
  const index = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0); return Array.from({ length: a.count }, (_, k) => a.componentType === 5125 ? bin.readUInt32LE(o + k * 4) : a.componentType === 5123 ? bin.readUInt16LE(o + k * 2) : bin.readUInt8(o + k)); };
  const read = (i) => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], size = { VEC2: 2, VEC3: 3 }[a.type], stride = v.byteStride || size * 4, out = [];
    for (let k = 0; k < a.count; k++) { const o = (v.byteOffset || 0) + (a.byteOffset || 0) + k * stride; out.push(Array.from({ length: size }, (_, c) => bin.readFloatLE(o + c * 4))); } return out; };
  return json.nodes.filter((nd) => nd.mesh !== undefined).map((nd) => ({ name: nd.name || json.meshes[nd.mesh].name, moved: !!(nd.translation || nd.rotation || nd.scale),
    prims: json.meshes[nd.mesh].primitives.map((p) => ({ material: json.materials[p.material]?.name || '', pos: read(p.attributes.POSITION), index: p.indices !== undefined ? index(p.indices) : null, uv: p.attributes.TEXCOORD_0 !== undefined ? read(p.attributes.TEXCOORD_0) : null })) }));
}
// Least-squares affine fit: value = a*x + b*y + c.
function fit(pts, vals) {
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, s1 = 0, sxv = 0, syv = 0, sv = 0;
  pts.forEach(([x, y], i) => { sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; s1++; sxv += x * vals[i]; syv += y * vals[i]; sv += vals[i]; });
  const M = [[sxx, sxy, sx, sxv], [sxy, syy, sy, syv], [sx, sy, s1, sv]];
  for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return [0, 0, sv / s1];
    for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; } }
  return [0, 1, 2].map((i) => +(M[i][3] / M[i][i]).toFixed(5));
}
// Artwork pictures that lie on their side in the source (top of the garment at the picture's left edge).
const TURNED = { 'war-witnesses-tee': ['decor0'] };
let count = 0;
for (const [key, product] of Object.entries(manifest.products)) {
  const decor = Object.entries(product.materials || {}).filter(([k]) => /^decor/.test(k));
  delete product.prints;
  if (!decor.length) continue;
  const nodes = glb(resolve(repo, product.source));
  if (nodes.some((n) => n.moved)) throw Error(key + ': source nodes carry transforms');
  const cloth = nodes.flatMap((n) => n.prims).filter((p) => /fabric|cloth/i.test(p.material)).sort((a, b) => b.pos.length - a.pos.length)[0];
  if (!cloth) throw Error(key + ': no cloth');
  const top = Math.max(...cloth.pos.map((p) => p[1]));
  product.prints = decor.map(([part, m]) => {
    const prim = nodes.find((n) => n.name === m.source)?.prims[0] || nodes.flatMap((n) => n.prims).find((p) => p.material === m.name);
    if (!prim) throw Error(`${key}: ${part} (${m.source}) has no mesh`);
    const xy = prim.pos.map((p) => [p[0], p[1] - top]), xs = xy.map((p) => p[0]), ys = xy.map((p) => p[1]), z = prim.pos.reduce((s, p) => s + p[2], 0) / prim.pos.length;
    if (!prim.uv) {
      // Stitched marks (the Core logo) are solid shapes, not pictures: their outline is kept and laid on the cloth.
      // Only the face of the mark that looks outward is needed (the model's is a solid with sides and a back).
      const facing = z >= 0 ? 1 : -1, keep = [], remap = new Map(), pts = [];
      for (let f = 0; f < prim.index.length; f += 3) {
        const [a, b, c] = [0, 1, 2].map((q) => prim.pos[prim.index[f + q]]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (nz * facing <= 1e-9) continue;
        for (let q = 0; q < 3; q++) { const src = prim.index[f + q], key = Math.round(xy[src][0] * 2e4) + ',' + Math.round(xy[src][1] * 2e4); let id = remap.get(key); if (id === undefined) { id = pts.length / 2; remap.set(key, id); pts.push(xy[src][0], xy[src][1]); } keep.push(id); }
      }
      const data = JSON.stringify({ format: 'btr-flat-mesh', version: 1, xy: Buffer.from(Float32Array.from(pts).buffer).toString('base64'), index: Buffer.from(Uint32Array.from(keep).buffer).toString('base64') });
      const name = createHash('sha256').update(data).digest('hex').slice(0, 12) + '.json';
      mkdirSync(resolve(repo, 'assets/wardrobe/marks'), { recursive: true }); writeFileSync(resolve(repo, 'assets/wardrobe/marks', name), data);
      return { part, side: z >= 0 ? 'front' : 'back', flat: '/assets/wardrobe/marks/' + name };
    }
    return { part, side: z >= 0 ? 'front' : 'back', ...(TURNED[key]?.includes(part) ? { turn: 1 } : {}), rect: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => +v.toFixed(4)), u: fit(xy, prim.uv.map((t) => t[0])), v: fit(xy, prim.uv.map((t) => t[1])) };
  });
  count++;
}
manifest.cut = { version: 2, note: 'Tees, crewnecks and hoodies are cut on the body by the generator; prints are projected from products[*].prints.' };
writeFileSync(file, JSON.stringify(manifest, null, 1) + '\n');
console.log('prints recorded for', count, 'products');
