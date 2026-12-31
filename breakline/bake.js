// BREAKLINE bake: an Eden character (the character system's parsed entry, ~20 skinned sections with textures) turned into one
// small skinned mesh with its colours painted on the vertices, and back. The same code runs offline (tools/breakline/
// bake-residents.mjs writes the residents' files into assets/breakline/residents/) and in the page (your own saved look,
// other players' looks), so a baked person is always the one the character system would have drawn, just cheaper:
// one draw, one shared material, two levels of detail.
//   bake(T, entry)        -> { name, height, joints, lods: [{ pos, nrm, col, hr, si, sw, idx }, ...] }   (typed arrays)
//   encode(baked)         -> ArrayBuffer (a JSON header and quantised arrays: positions 16 bit, normals 8 bit, colours 8 bit)
//   decode(buffer)        -> the same object back
//   toEntry(T, baked)     -> a character-system entry (joints, one section) that BTRAra.adopt() hands to GardenCharacter.create
// Hair is kept, in the same mesh and draw. Solid hair (spikes, braids, a crop) is painted like everything else. Hair made of
// cards (strands, beards: a picture with holes in the character system) keeps where it is on its card (`hr`: two bytes a
// vertex, across and along, and what kind of card), and the shared material cuts the strands out of each card with a few
// lines of arithmetic (HAIR_GLSL), so no picture is needed. Cards are drawn from both sides, and thinned to a budget: fewer
// still far away. Left out because they never read at game distance: brows, lashes, teeth, tongue, jewellery, seams and
// anything see-through. Under the hair the scalp is painted hair-coloured, so thin hair never shows bare skin.
const OUT = /^(Skin details|Teeth|Tongue|Eyelashes|Eyebrows|Silver|Gold|Rose gold|Pearl.*|Earring.*|.*stubble.*|.*lens.*|.*glass.*)$/i;
const HAIRY = /^(Hair|Beard|Braids|Buzz cut|Facial hair|Mustache|Goatee)/i, FACIAL = /beard|mustache|goatee/i;
// Hair kinds in `hr` (second byte = kind * 64 + how far along the card, 0..63): 0 body, 1 strand card, 2 beard card, 3 solid hair.
export const HAIR = { strand: 1, beard: 2, solid: 3 };
const CARDS = [9000, 2600];        // card triangles a look keeps (near, far)
const toLin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4), toSrgb = c => c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055;
const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) LUT[i] = toLin(i / 255);

// The cut: kept where a strand (or a beard's tuft) covers the card. Columns across the card each have their own length, more
// of them and longer towards the middle, like the character system's own strand picture. Used by the material below and
// by the thermal scope (thermal.js), so the hair has one shape in every view.
export const HAIR_GLSL = {
  vertex: 'attribute vec2 aHair; varying vec2 vHair;',
  vertexMain: 'vHair = aHair;',
  fragment: `varying vec2 vHair;
    float blHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
    bool blHairCut(vec2 h) {
      float kind = floor(h.y + .005), v = h.y - kind;
      if (kind < .5 || kind > 2.5) return false;
      if (kind < 1.5) { float c = floor(h.x * 80.), r = blHash(c), r2 = fract(r * 7.31);
        if (h.x < .52) return v > .7 + .25 * r2;                          // the full part of a lock
        return r < .3 || v > .25 + .6 * r2; }                             // loose strands beside it
      float c = floor(h.x * 14.), r = blHash(c + 31.);
      return 1. - v > mix(.55, 1., r) - abs(fract(h.x * 14.) - .5) * .6;
    }`,
  fragmentMain: 'if (blHairCut(vHair)) discard;',
};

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

// The triangles a level keeps (every body triangle and a share of the hair cards), and nearby vertices
// of the same bone merged into one (a coarser body for far away): `cell` metres on a side. Card vertices are never merged.
function coarse(L, cell, keepCard, anatomy) {
  const n = L.pos.length / 3, tris = [], cardTris = [];
  for (let t = 0; t < L.idx.length / 3; t++) {
    const card = L.card[t];
    if (card < 0) tris.push(L.idx[t * 3], L.idx[t * 3 + 1], L.idx[t * 3 + 2]);
    else if (keepCard(card)) cardTris.push(L.idx[t * 3], L.idx[t * 3 + 1], L.idx[t * 3 + 2]);
  }
  const bodyCount = tris.length; for (const v of cardTris) tris.push(v);
  const used = new Uint8Array(n); for (const v of tris) used[v] = 1;
  const seen = new Map(), map = new Int32Array(n).fill(-1), keep = [];
  for (let i = 0; i < n; i++) {
    if (!used[i]) continue;
    const kind = L.hr[i * 2 + 1] >> 6;
    if (kind === HAIR.strand || kind === HAIR.beard) { map[i] = keep.length; keep.push(i); continue; }
    let best = 0, bw = -1; for (let k = 0; k < 4; k++) if (L.sw[i * 4 + k] > bw) { bw = L.sw[i * 4 + k]; best = L.si[i * 4 + k]; }
    // Preserve the silhouette of lips, eyelids and individual fingers at near LOD.
    // Separate material seams even when skin and eyes share a dominant bone.
    const detail=anatomy?.[best]||1;
    const pitch=cell/detail;
    const key = (detail>1 ? L.part[i]+':' : '') + Math.floor(L.pos[i * 3] / pitch) + ',' + Math.floor(L.pos[i * 3 + 1] / pitch) + ',' + Math.floor(L.pos[i * 3 + 2] / pitch) + ',' + best + ',' + ((L.col[i * 3] / 24) | 0) + ',' + kind;
    let j = seen.get(key); if (j === undefined) { j = keep.length; seen.set(key, j); keep.push(i); }
    map[i] = j;
  }
  // Card triangles go last (`cards` of them, each stored once: toEntry adds their backs).
  const m = keep.length, idx = []; let cards = 0;
  for (let t = 0; t < tris.length; t += 3) { const a = map[tris[t]], b = map[tris[t + 1]], c = map[tris[t + 2]]; if (a !== b && b !== c && a !== c) { idx.push(a, b, c); if (t >= bodyCount) cards++; } }
  const o = { cards, pos: new Float32Array(m * 3), nrm: new Float32Array(m * 3), col: new Uint8Array(m * 3), hr: new Uint8Array(m * 2), si: new Uint8Array(m * 4), sw: new Uint8Array(m * 4), idx: new Uint16Array(idx) };
  keep.forEach((s, d) => { for (let k = 0; k < 3; k++) { o.pos[d * 3 + k] = L.pos[s * 3 + k]; o.nrm[d * 3 + k] = L.nrm[s * 3 + k]; o.col[d * 3 + k] = L.col[s * 3 + k]; } o.hr[d * 2] = L.hr[s * 2]; o.hr[d * 2 + 1] = L.hr[s * 2 + 1]; for (let k = 0; k < 4; k++) { o.si[d * 4 + k] = L.si[s * 4 + k]; o.sw[d * 4 + k] = L.sw[s * 4 + k]; } });
  return o;
}
// The average colour (linear) of the parts of a card's picture that are drawn.
function cardColour(mat) {
  const c = mat.color || { r: 1, g: 1, b: 1 }, p = mat.map && picture(mat.map); let r = 0, g = 0, b = 0, n = 0;
  if (p) for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3] > 128) { r += LUT[p.d[i]]; g += LUT[p.d[i + 1]]; b += LUT[p.d[i + 2]]; n++; }
  return n ? [c.r * r / n, c.g * g / n, c.b * b / n] : [c.r * .7, c.g * .7, c.b * .7];
}
const hash01 = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

export function bake(T, entry, { names, name = 'look' } = {}) {
  const GE = names, head = GE.indexOf('head');
  // The sections' own names are in their material ('Skin', 'Sweatpants'...).
  const matOf = s => Array.isArray(s.material) ? s.material[0] : s.material, partOf = s => matOf(s).name || '';
  const kept = entry.sections.filter(s => { const m = matOf(s); return !OUT.test(partOf(s)) && !m.transparent && (!(m.alphaTest > 0) || HAIRY.test(partOf(s))); });
  const hairMat = entry.sections.map(matOf).find(m => /^Hair/i.test(m.name || ''));
  let eyeY = -9; for (const s of entry.sections) if (/^Eyes$/i.test(partOf(s))) { const p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) eyeY = Math.max(eyeY, p.getY(i)); }
  const hair = [0, 0, 0]; if (hairMat) { const c = hairMat.alphaTest > 0 ? cardColour(hairMat) : null; if (c) for (let k = 0; k < 3; k++) hair[k] = Math.round(toSrgb(Math.min(1, c[k])) * 255); else paint(hairMat, .5, .5, hair); }
  const tmp = [0, 0, 0];
  const L = { part: [], pos: [], nrm: [], col: [], hr: [], si: [], sw: [], idx: [], card: [] };
  let cards = 0, cardTris = 0;
  for (const s of kept) {
    const g = s.geometry, a = g.attributes, m = matOf(s), idx = g.index.array, part = partOf(s), skin = /^Skin$/i.test(part);
    const kind = !HAIRY.test(part) ? 0 : m.alphaTest > 0 ? (FACIAL.test(part) ? HAIR.beard : HAIR.strand) : HAIR.solid, isCard = kind === HAIR.strand || kind === HAIR.beard;
    // Use the two spare body bytes for corneal coordinates. They stay below
    // the strand tag, so the same triangles work in thermal and shadow passes.
    const eyes=/^Eyes$/i.test(part)?[new T.Box3(),new T.Box3()]:null;
    if(eyes){
      const point=new T.Vector3();
      for(const i of idx){
        point.fromBufferAttribute(a.position,i);
        eyes[+(point.x>0)].expandByPoint(point);
      }
    }
    const tone = isCard ? cardColour(m) : null;
    const local = new Map();
    // A card is a run of triangles that share vertices: found once, so a whole card is kept or left out.
    let comp = null;
    if (isCard) {
      const parent = new Map(), find = x => { let r = x; while (parent.get(r) !== r) r = parent.get(r); while (parent.get(x) !== r) { const n = parent.get(x); parent.set(x, r); x = n; } return r; };
      for (const v of idx) if (!parent.has(v)) parent.set(v, v);
      for (let t = 0; t < idx.length; t += 3) { const r0 = find(idx[t]); for (let k = 1; k < 3; k++) { const r = find(idx[t + k]); if (r !== r0) parent.set(r, r0); } }
      const ids = new Map(); comp = new Int32Array(idx.length / 3);
      for (let t = 0; t < idx.length; t += 3) { const r = find(idx[t]); let c = ids.get(r); if (c === undefined) { c = cards++; ids.set(r, c); } comp[t / 3] = c; }
      cardTris += idx.length / 3;
    }
    for (let t = 0; t < idx.length; t++) {
      const v = idx[t]; let d = local.get(v);
      if (d === undefined) {
        L.part.push(part); d = L.pos.length / 3; local.set(v, d);
        L.pos.push(a.position.getX(v), a.position.getY(v), a.position.getZ(v)); L.nrm.push(a.normal.getX(v), a.normal.getY(v), a.normal.getZ(v));
        const u = a.uv ? a.uv.getX(v) : 0, w = a.uv ? a.uv.getY(v) : 0;
        if (isCard) {
          // Roots a little darker than the tips.
          const along = Math.max(0, Math.min(1, w)), shade = .8 + .3 * (kind === HAIR.strand ? along : 1 - along);
          for (let k = 0; k < 3; k++) tmp[k] = Math.round(toSrgb(Math.min(1, tone[k] * shade)) * 255);
          L.hr.push(Math.round(Math.max(0, Math.min(1, u)) * 255), kind * 64 + Math.round(along * 63));
        } else {
          paint(m, u, w, tmp);
          if(eyes){
            const x=a.position.getX(v),y=a.position.getY(v),box=eyes[+(x>0)];
            const center=box.getCenter(new T.Vector3()),span=Math.max(.001,box.max.x-box.min.x,box.max.y-box.min.y);
            L.hr.push(Math.round(127.5+255*(x-center.x)/span),Math.round(31.5+59*(y-center.y)/span));
          }else L.hr.push(0, kind * 64);
          // The scalp: skin of the head above the eyes takes the hair's colour.
          if (skin && hairMat && eyeY > -9 && a.position.getY(v) > eyeY + .055) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = a.skinWeight.getComponent(v, k); if (w > bw) { bw = w; best = a.skinIndex.getComponent(v, k); } } if (best === head) { tmp[0] = hair[0]; tmp[1] = hair[1]; tmp[2] = hair[2]; } }
        }
        L.col.push(tmp[0], tmp[1], tmp[2]);
        let sum = 0; for (let k = 0; k < 4; k++) sum += a.skinWeight.getComponent(v, k) || 0; sum = sum || 1;
        for (let k = 0; k < 4; k++) { L.si.push(a.skinIndex.getComponent(v, k)); L.sw.push(Math.round(255 * (a.skinWeight.getComponent(v, k) || 0) / sum)); }
      }
      L.idx.push(d);
      if (t % 3 === 0) L.card.push(comp ? comp[t / 3] : -1);
    }
  }
  const full = { part:L.part, pos: Float32Array.from(L.pos), nrm: Float32Array.from(L.nrm), col: Uint8Array.from(L.col), hr: Uint8Array.from(L.hr), si: Uint8Array.from(L.si), sw: Uint8Array.from(L.sw), idx: L.idx, card: L.card };
  // Every card is kept or left out as a whole, by its own number, so the near level holds every card the far one has.
  const share = CARDS.map(b => Math.min(1, b / Math.max(1, cardTris)));
  const anatomy=names.map(name=>/head|eye|jaw/i.test(name)?4:/wrist|finger|thumb|palm|hand/i.test(name)?2:1);
  const lods = CELL.map((c, i) => coarse(full, entry.height * c, card => hash01(card) < share[i],i===0?anatomy:null));
  for (const l of lods) if (l.pos.length / 3 > 65535) throw Error('a baked look needs fewer than 65536 vertices');
  return { name, height: entry.height, joints: entry.joints.map(j => j.map(v => Math.round(v * 1e4) / 1e4)), lods };
}

// ---------------------------------------------------------------- the file
const pad4 = n => (n + 3) & ~3;
export function encode(b) {
  const q = b.lods.map(L => { const n = L.pos.length / 3, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], L.pos[i * 3 + k]); hi[k] = Math.max(hi[k], L.pos[i * 3 + k]); } return { n, t: L.idx.length / 3, c: L.cards || 0, lo, size: hi.map((h, k) => Math.max(1e-6, h - lo[k])) }; });
  const head = new TextEncoder().encode(JSON.stringify({ v: 2, name: b.name, height: b.height, joints: b.joints, lods: q }));
  let total = 4 + pad4(head.length);
  for (const l of q) total += pad4(l.n * 6) + pad4(l.n * 3) + pad4(l.n * 3) + pad4(l.n * 2) + l.n * 4 + l.n * 4 + pad4(l.t * 6);
  const out = new ArrayBuffer(total), dv = new DataView(out); dv.setUint32(0, head.length, true); new Uint8Array(out, 4, head.length).set(head);
  let o = 4 + pad4(head.length);
  b.lods.forEach((L, li) => {
    const { n, t, lo, size } = q[li], P = new Int16Array(out, o, n * 3); o += pad4(n * 6);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = Math.round(((L.pos[i * 3 + k] - lo[k]) / size[k]) * 65535 - 32768);
    const N = new Int8Array(out, o, n * 3); o += pad4(n * 3); for (let i = 0; i < n * 3; i++) N[i] = Math.round(Math.max(-1, Math.min(1, L.nrm[i])) * 127);
    new Uint8Array(out, o, n * 3).set(L.col); o += pad4(n * 3); new Uint8Array(out, o, n * 2).set(L.hr); o += pad4(n * 2); new Uint8Array(out, o, n * 4).set(L.si); o += n * 4; new Uint8Array(out, o, n * 4).set(L.sw); o += n * 4;
    new Uint16Array(out, o, t * 3).set(L.idx); o += pad4(t * 6);
  });
  return out;
}
export function decode(buf) {
  const dv = new DataView(buf), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let o = 4 + pad4(hl); const lods = [];
  for (const { n, t, c, lo, size } of h.lods) {
    const P = new Int16Array(buf, o, n * 3), pos = new Float32Array(n * 3); o += pad4(n * 6);
    for (let i = 0; i < n * 3; i++) pos[i] = ((P[i] + 32768) / 65535) * size[i % 3] + lo[i % 3];
    const N = new Int8Array(buf, o, n * 3); o += pad4(n * 3); const nrm = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nrm[i] = N[i] / 127;
    const col = new Uint8Array(buf, o, n * 3); o += pad4(n * 3); let hr = null; if (h.v >= 2) { hr = new Uint8Array(buf, o, n * 2); o += pad4(n * 2); } const si = new Uint8Array(buf, o, n * 4); o += n * 4; const sw = new Uint8Array(buf, o, n * 4); o += n * 4;
    const idx = new Uint16Array(buf, o, t * 3); o += pad4(t * 6); lods.push({ pos, nrm, col, hr, si, sw, idx, cards: c || 0 });
  }
  return { name: h.name, height: h.height, joints: h.joints, lods };
}

// ---------------------------------------------------------------- back into the character system
let shared = null;
export function toEntry(T, b) {
  if (!shared) {
    shared = new T.MeshStandardMaterial({ name: 'Baked', vertexColors: true, roughness: .78, metalness: 0 }); shared.userData.shared = true;
    shared.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + HAIR_GLSL.vertex).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + HAIR_GLSL.vertexMain);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HAIR_GLSL.fragment).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + HAIR_GLSL.fragmentMain);
      sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if(vHair.y>.009 && vHair.y<.985){
          vec2 eye=vec2(vHair.x-.5,(vHair.y-.495)*1.078-.022);
          float d=length(eye),aa=clamp(fwidth(d),.01,.15);
          float rim=smoothstep(.205-aa,.205+aa,d);
          float pupil=smoothstep(.089-aa,.089+aa,d);
          vec3 iris=mix(vec3(.009,.006,.005),vec3(.095,.054,.026),pupil);
          iris*=1.-.62*smoothstep(.15,.21,d);
          diffuseColor.rgb=mix(iris,vec3(.42,.38,.32),rim)*(1.-.42*smoothstep(.0,.18,eye.y));
          diffuseColor.rgb+=vec3(.65)*(1.-smoothstep(.008,.04+aa*.35,length(eye-vec2(-.064,.074))));
        }`);
      // Close portraits receive soft light from the fairground stalls under the cap.
      // Mask in bind space so the fill follows the face during flinches and falls.
      sh.vertexShader = 'attribute float blPortrait; varying float vPortrait;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPortrait=blPortrait;');
      sh.fragmentShader = 'varying float vPortrait;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float portrait=vPortrait*(1.-smoothstep(3.,10.,length(vViewPosition)));
        float wrap=clamp(.44+.56*dot(normal,vec3(-.46,.36,.81)),0.,1.);
        reflectedLight.indirectDiffuse+=portrait*diffuseColor.rgb*(vec3(.09,.11,.16)+vec3(.61,.47,.38)*wrap);
        reflectedLight.indirectSpecular+=portrait*vec3(.014,.012,.01)*pow(wrap,18.);`);
    };
    shared.customProgramCacheKey = () => 'breakline-baked-portrait-eyes';
  }
  const geos = b.lods.map(L => {
    const g = new T.BufferGeometry(), n = L.pos.length / 3, col = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) col[i] = LUT[L.col[i]];
    g.setAttribute('position', new T.BufferAttribute(L.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(L.nrm, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(Uint16Array.from(L.si), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(Float32Array.from(L.sw, v => v / 255), 4)); 
    // The hair cards (the last `cards` triangles) are seen from both sides: their backs are added here, not stored.
    let idx = L.idx; if (L.cards) { const k = L.cards * 3, b = idx.length - k; idx = new Uint16Array(idx.length + k); idx.set(L.idx); for (let i = 0; i < k; i += 3) { idx[idx.length - k + i] = L.idx[b + i]; idx[idx.length - k + i + 1] = L.idx[b + i + 2]; idx[idx.length - k + i + 2] = L.idx[b + i + 1]; } }
    g.setIndex(new T.BufferAttribute(idx, 1));
    // Where each vertex is on its hair card: across, and kind + along (0 for everything that is not a card).
    if (L.hr) { const h = new Float32Array(n * 2); for (let i = 0; i < n; i++) { h[i * 2] = L.hr[i * 2] / 255; h[i * 2 + 1] = (L.hr[i * 2 + 1] >> 6) + (L.hr[i * 2 + 1] & 63) / 63 * .99; } g.setAttribute('aHair', new T.BufferAttribute(h, 2)); }
    // Derive the orbital shadow and brow from each rig's eye sockets in rest
    // space. The colours then follow the face using the existing skin weights.
    const sockets=[new T.Box3(),new T.Box3()],point=new T.Vector3();
    for(let i=0;i<n;i++)if(L.hr?.[2*i+1]>0 && L.hr[2*i+1]<64){
      point.fromArray(L.pos,3*i);
      sockets[+(point.x>0)].expandByPoint(point);
    }
    const centers=sockets.map(box=>box.getCenter(new T.Vector3()));
    const portrait = new Uint8Array(n);
    for(let i=0;i<n;i++){
      const y=L.pos[3*i+1]/b.height;
      if(y>.8 && L.hr?.[2*i+1]===0){
        const x=L.pos[3*i],j=+(x>0),box=sockets[j],c=centers[j];
        const span=box.max.x-box.min.x;
        if(span>.01 && L.pos[3*i+2]>c.z-.019){
          const u=(Math.abs(x)-Math.abs(c.x))/span,v=(L.pos[3*i+1]-c.y)/span;
          const arch=.53+.16*Math.cos((u-.18)*3.3);
          const brow=Math.exp(-(((v-arch)/.116)**2+(Math.abs(u)/.72)**6));
          const shade=Math.exp(-((u/.66)**2+((v-.23)/.35)**2));
          const cheek=Math.exp(-(((u-.32)/.65)**2+((v+.65)/.5)**2));
          const light=(1-.86*brow)*(1-.32*shade);
          col[i*3]*=light*(1+.10*cheek);col[i*3+1]*=light*(1-.055*cheek);col[i*3+2]*=light;
        }
      }
      if(!L.hr || L.hr[2*i+1]<64) portrait[i]=Math.round(255*Math.min(1,Math.max(0,(y-.82)/.055)));
    }
    g.setAttribute('blPortrait',new T.BufferAttribute(portrait,1,true));
    g.userData.shared = true; return g;
  });
  return { joints: b.joints, sections: [{ geometry: geos[0], material: shared, name: 'Baked', morphs: null }], geometries: geos, materials: [], users: 0, height: b.height, rainbow: false, baked: true, lods: geos };
}
