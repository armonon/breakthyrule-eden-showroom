// BREAKLINE bake: an Eden character (the character system's parsed entry, ~20 skinned sections with textures) turned into one
// small skinned mesh with its colours painted on the vertices, and back. The same code runs offline (tools/breakline/
// bake-residents.mjs writes the residents' files into assets/breakline/residents/) and in the page (your own saved look,
// other players' looks), so a baked person is always the one the character system would have drawn, just cheaper:
// one draw, one shared material, two levels of detail.
//   bake(T, entry)        -> { name, height, joints, lods: [{ pos, nrm, col, si, sw, idx }, ...] }   (typed arrays)
//   encode(baked)         -> ArrayBuffer (a JSON header and quantised arrays: positions 16 bit, normals 8 bit, colours 8 bit)
//   decode(buffer)        -> the same object back
//   toEntry(T, baked)     -> a character-system entry (joints, one section) that BTRAra.adopt() hands to GardenCharacter.create
// Left out because they never read at game distance (the helmet covers the head and the face is small): hair, brows, lashes,
// teeth, tongue, jewellery, seams and anything see-through. The scalp is painted hair-coloured instead.
const OUT = /^(Skin details|Teeth|Tongue|Eyelashes|Eyebrows|Silver|Gold|Rose gold|Pearl.*|Earring.*|Hair.*|.*beard.*|.*mustache.*|.*stubble.*|.*lens.*|.*glass.*)$/i;
const toLin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4), toSrgb = c => c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055;
const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) LUT[i] = toLin(i / 255);

export const CELL = [.012, .03];   // how coarse each level of detail is, in body heights
const pictures = new Map();
function picture(map) {
  if (pictures.has(map)) return pictures.get(map);
  let out = null;
  try {
    const img = map.image, w = Math.min(256, img.width || img.videoWidth || 256), h = Math.min(256, img.height || 256), cv = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(img, 0, 0, w, h); out = { w, h, d: c2.getImageData(0, 0, w, h).data, flip: map.flipY };
  } catch {}
  pictures.set(map, out); return out;
}
// The colour (sRGB bytes) a section's material gives the vertex at `uv`.
function paint(mat, u, v, out) {
  const c = mat.color || { r: 1, g: 1, b: 1 }; let r = c.r, g = c.g, b = c.b;
  if (mat.map) {
    const p = picture(mat.map);
    if (p) { const x = Math.min(p.w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * p.w))), yv = v - Math.floor(v), y = Math.min(p.h - 1, Math.max(0, Math.floor((p.flip ? 1 - yv : yv) * p.h))), i = (y * p.w + x) * 4; r *= LUT[p.d[i]]; g *= LUT[p.d[i + 1]]; b *= LUT[p.d[i + 2]]; }
  }
  out[0] = Math.round(toSrgb(Math.min(1, r)) * 255); out[1] = Math.round(toSrgb(Math.min(1, g)) * 255); out[2] = Math.round(toSrgb(Math.min(1, b)) * 255);
}

// Merge nearby vertices of the same bone into one (a coarser body for far away): `cell` metres on a side.
function coarse(L, cell) {
  const n = L.pos.length / 3, rep = new Int32Array(n).fill(-1), seen = new Map(), map = new Int32Array(n);
  let m = 0; const keep = [];
  for (let i = 0; i < n; i++) {
    let best = 0, bw = -1; for (let k = 0; k < 4; k++) if (L.sw[i * 4 + k] > bw) { bw = L.sw[i * 4 + k]; best = L.si[i * 4 + k]; }
    const key = Math.floor(L.pos[i * 3] / cell) + ',' + Math.floor(L.pos[i * 3 + 1] / cell) + ',' + Math.floor(L.pos[i * 3 + 2] / cell) + ',' + best + ',' + ((L.col[i * 3] / 24) | 0);
    let j = seen.get(key); if (j === undefined) { j = m++; seen.set(key, j); keep.push(i); }
    map[i] = j;
  }
  const idx = []; for (let t = 0; t < L.idx.length; t += 3) { const a = map[L.idx[t]], b = map[L.idx[t + 1]], c = map[L.idx[t + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const o = { pos: new Float32Array(m * 3), nrm: new Float32Array(m * 3), col: new Uint8Array(m * 3), si: new Uint8Array(m * 4), sw: new Uint8Array(m * 4), idx: new Uint16Array(idx) };
  keep.forEach((s, d) => { for (let k = 0; k < 3; k++) { o.pos[d * 3 + k] = L.pos[s * 3 + k]; o.nrm[d * 3 + k] = L.nrm[s * 3 + k]; o.col[d * 3 + k] = L.col[s * 3 + k]; } for (let k = 0; k < 4; k++) { o.si[d * 4 + k] = L.si[s * 4 + k]; o.sw[d * 4 + k] = L.sw[s * 4 + k]; } });
  return o;
}

export function bake(T, entry, { names, name = 'look' } = {}) {
  const GE = names, head = GE.indexOf('head');
  // The sections' own names are in their material ('Skin', 'Sweatpants'...).
  const matOf = s => Array.isArray(s.material) ? s.material[0] : s.material, partOf = s => matOf(s).name || '';
  const kept = entry.sections.filter(s => { const m = matOf(s); return !OUT.test(partOf(s)) && !(m.transparent) && !(m.alphaTest > 0); });
  const hairMat = entry.sections.map(matOf).find(m => /^Hair/i.test(m.name || ''));
  let eyeY = -9; for (const s of entry.sections) if (/^Eyes$/i.test(partOf(s))) { const p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) eyeY = Math.max(eyeY, p.getY(i)); }
  const hair = [0, 0, 0]; if (hairMat) paint(hairMat, .5, .5, hair);
  const used = new Map(), tmp = [0, 0, 0], list = [];
  const L = { pos: [], nrm: [], col: [], si: [], sw: [], idx: [] };
  for (const s of kept) {
    const g = s.geometry, a = g.attributes, m = matOf(s), idx = g.index.array, skin = /^Skin$/i.test(partOf(s));
    const local = new Map();
    for (let t = 0; t < idx.length; t++) {
      const v = idx[t]; let d = local.get(v);
      if (d === undefined) {
        d = L.pos.length / 3; local.set(v, d);
        L.pos.push(a.position.getX(v), a.position.getY(v), a.position.getZ(v)); L.nrm.push(a.normal.getX(v), a.normal.getY(v), a.normal.getZ(v));
        paint(m, a.uv ? a.uv.getX(v) : 0, a.uv ? a.uv.getY(v) : 0, tmp);
        // The scalp: skin of the head above the eyes takes the hair's colour.
        if (skin && hairMat && eyeY > -9 && a.position.getY(v) > eyeY + .055) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = a.skinWeight.getComponent(v, k); if (w > bw) { bw = w; best = a.skinIndex.getComponent(v, k); } } if (best === head) { tmp[0] = hair[0]; tmp[1] = hair[1]; tmp[2] = hair[2]; } }
        L.col.push(tmp[0], tmp[1], tmp[2]);
        let sum = 0; for (let k = 0; k < 4; k++) sum += a.skinWeight.getComponent(v, k) || 0; sum = sum || 1;
        for (let k = 0; k < 4; k++) { L.si.push(a.skinIndex.getComponent(v, k)); L.sw.push(Math.round(255 * (a.skinWeight.getComponent(v, k) || 0) / sum)); }
      }
      L.idx.push(d);
    }
  }
  const full = { pos: Float32Array.from(L.pos), nrm: Float32Array.from(L.nrm), col: Uint8Array.from(L.col), si: Uint8Array.from(L.si), sw: Uint8Array.from(L.sw), idx: Uint16Array.from(L.idx) };
  if (full.pos.length / 3 > 65535) throw Error('a baked look needs fewer than 65536 vertices');
  return { name, height: entry.height, joints: entry.joints.map(j => j.map(v => Math.round(v * 1e4) / 1e4)), lods: [coarse(full, entry.height * CELL[0]), coarse(full, entry.height * CELL[1])] };
}

// ---------------------------------------------------------------- the file
const pad4 = n => (n + 3) & ~3;
export function encode(b) {
  const q = b.lods.map(L => { const n = L.pos.length / 3, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], L.pos[i * 3 + k]); hi[k] = Math.max(hi[k], L.pos[i * 3 + k]); } return { n, t: L.idx.length / 3, lo, size: hi.map((h, k) => Math.max(1e-6, h - lo[k])) }; });
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, name: b.name, height: b.height, joints: b.joints, lods: q }));
  let total = 4 + pad4(head.length);
  for (const l of q) total += pad4(l.n * 6) + pad4(l.n * 3) + pad4(l.n * 3) + l.n * 4 + l.n * 4 + pad4(l.t * 6);
  const out = new ArrayBuffer(total), dv = new DataView(out); dv.setUint32(0, head.length, true); new Uint8Array(out, 4, head.length).set(head);
  let o = 4 + pad4(head.length);
  b.lods.forEach((L, li) => {
    const { n, t, lo, size } = q[li], P = new Int16Array(out, o, n * 3); o += pad4(n * 6);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = Math.round(((L.pos[i * 3 + k] - lo[k]) / size[k]) * 65535 - 32768);
    const N = new Int8Array(out, o, n * 3); o += pad4(n * 3); for (let i = 0; i < n * 3; i++) N[i] = Math.round(Math.max(-1, Math.min(1, L.nrm[i])) * 127);
    new Uint8Array(out, o, n * 3).set(L.col); o += pad4(n * 3); new Uint8Array(out, o, n * 4).set(L.si); o += n * 4; new Uint8Array(out, o, n * 4).set(L.sw); o += n * 4;
    new Uint16Array(out, o, t * 3).set(L.idx); o += pad4(t * 6);
  });
  return out;
}
export function decode(buf) {
  const dv = new DataView(buf), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let o = 4 + pad4(hl); const lods = [];
  for (const { n, t, lo, size } of h.lods) {
    const P = new Int16Array(buf, o, n * 3), pos = new Float32Array(n * 3); o += pad4(n * 6);
    for (let i = 0; i < n * 3; i++) pos[i] = ((P[i] + 32768) / 65535) * size[i % 3] + lo[i % 3];
    const N = new Int8Array(buf, o, n * 3); o += pad4(n * 3); const nrm = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nrm[i] = N[i] / 127;
    const col = new Uint8Array(buf, o, n * 3); o += pad4(n * 3); const si = new Uint8Array(buf, o, n * 4); o += n * 4; const sw = new Uint8Array(buf, o, n * 4); o += n * 4;
    const idx = new Uint16Array(buf, o, t * 3); o += pad4(t * 6); lods.push({ pos, nrm, col, si, sw, idx });
  }
  return { name: h.name, height: h.height, joints: h.joints, lods };
}

// ---------------------------------------------------------------- back into the character system
let shared = null;
export function toEntry(T, b) {
  if (!shared) { shared = new T.MeshStandardMaterial({ name: 'Baked', vertexColors: true, roughness: .78, metalness: 0 }); shared.userData.shared = true; }
  const geos = b.lods.map(L => {
    const g = new T.BufferGeometry(), n = L.pos.length / 3, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = LUT[L.col[i]];
    g.setAttribute('position', new T.BufferAttribute(L.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(L.nrm, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(Uint16Array.from(L.si), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(Float32Array.from(L.sw, v => v / 255), 4)); g.setIndex(new T.BufferAttribute(L.idx, 1));
    g.userData.shared = true; return g;
  });
  return { joints: b.joints, sections: [{ geometry: geos[0], material: shared, name: 'Baked', morphs: null }], geometries: geos, materials: [], users: 0, height: b.height, rainbow: false, baked: true, lods: geos };
}
