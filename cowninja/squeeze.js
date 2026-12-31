// Pictures take most of a graphics card's memory: a 512-pixel one is 1.3 MB as it comes, and the yard has several hundred.
// Here each is packed into the card's own compressed format while the yard loads, in workers (squeeze-worker.js), at a quarter
// to an eighth of the size; the card reads it straight from there, which is quicker too. The texture object stays the same one,
// so nothing that holds it needs to know. Where a device has no such format, or anything fails, the picture stays as it came.
import * as THREE from 'three/webgpu';

const FORMAT = { bc7: THREE.RGBA_BPTC_Format, bc1: THREE.RGB_S3TC_DXT1_Format, bc5: THREE.RED_GREEN_RGTC2_Format, etc: THREE.RGB_ETC2_Format, etca: THREE.RGBA_ETC2_EAC_Format, eac: THREE.RG11_EAC_Format };

export function createSqueeze({ renderer, off = false }) {
  const web = !!renderer.backend?.isWebGPUBackend, has = n => { try { return renderer.hasFeature(n); } catch { return false; } }, ext = n => { try { return !!renderer.backend.gl.getExtension(n); } catch { return false; } };
  // What this card reads, for each use: { colour, colour with a cut-out, surface data, normals }.
  let use = null;
  if (off || !window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) use = null;
  else if (has('texture-compression-bc')) { const s3 = web || ext('WEBGL_compressed_texture_s3tc'), rg = web || ext('EXT_texture_compression_rgtc'); use = { colour: 'bc7', cut: 'bc7', data: s3 ? 'bc1' : 'bc7', normal: rg ? 'bc5' : 'bc7' }; }
  else if (has('texture-compression-etc2')) use = { colour: 'etc', cut: 'etca', data: 'etc', normal: 'eac' };
  const stats = { on: !!use, formats: use, packed: 0, left: 0, bytes: 0, was: 0 }, jobs = new Map(), done = new Map(), workers = []; let next = 0, turn = 0;
  function hire() {
    const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    for (let i = 0; i < n; i++) { const w = new Worker('/cowninja/squeeze-worker.js'); w.onmessage = e => { jobs.get(e.data.id)?.(e.data); jobs.delete(e.data.id); }; w.onerror = () => { for (const [id, give] of jobs) if (id % n === i) { give({ error: 'worker' }); jobs.delete(id); } w.dead = true; }; workers.push(w); }
  }
  const ask = (image, task) => new Promise(give => { if (!workers.length) hire(); const id = next++, w = workers[id % workers.length]; if (w.dead) { give({ error: 'worker' }); return; } jobs.set(id, give); w.postMessage({ id, image, ...task }, [image]); });
  // `role`: 'colour' | 'data' | 'normal'; `cutout`: the material reads its alpha; `most`: the longest side it may have.
  async function pack(texture, { role = 'colour', cutout = false, most = 0 } = {}) {
    const image = texture?.image, W = image?.width || 0, H = image?.height || 0; if (!use || !texture.isTexture || texture.isCompressedTexture || !W || !H || Math.max(W, H) < 64 || texture.isDataTexture) return false;
    const key = texture.source; let work = done.get(key);
    if (!work) {
      const k = most && Math.max(W, H) > most ? most / Math.max(W, H) : 1, four = v => Math.max(4, Math.round(v * k / 4) * 4), width = four(W), height = four(H);
      work = (async () => {
        // The picture itself stays usable until the packed one is here: a copy goes to the worker.
        const copy = await createImageBitmap(image, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        const r = await ask(copy, { width, height, flip: texture.flipY, srgb: texture.colorSpace === THREE.SRGBColorSpace, cutout, formats: { plain: use[role], alpha: role === 'colour' ? use.cut : null } });
        if (!r.mips) return null; r.width = width; r.height = height; r.waiting = 0; stats.packed++; stats.was += width * height * 16 / 3; for (const m of r.mips) stats.bytes += m.data.length; return r;
      })().catch(() => null); done.set(key, work);
    }
    const r = await work; if (!r) { stats.left++; return false; }
    if (texture.isCompressedTexture) return true;
    const old = texture.image; r.waiting++;
    texture.isCompressedTexture = true; texture.format = FORMAT[r.kind]; texture.type = THREE.UnsignedByteType; texture.flipY = false; texture.generateMipmaps = false; texture.mipmaps = r.mips;
    texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter; texture.image = { width: r.width, height: r.height }; texture.needsUpdate = true;
    old?.close?.();
    // Once it is on the card the copy here is of no more use.
    texture.onUpdate = () => { texture.onUpdate = null; if (--r.waiting <= 0) for (const m of r.mips) m.data = EMPTY; };
    return true;
  }
  // Everything a set of materials wears. Pictures drawn in code (canvases) are left alone: some are drawn again.
  async function materials(list, options = {}) {
    const all = new Map(); for (const m of list) { const cutout = m.alphaTest > 0 || m.transparent; for (const [k, role] of ROLES) { const t = m[k]; if (!t?.isTexture || t.isCanvasTexture || all.has(t)) { if (t && cutout && k === 'map' && all.has(t)) all.get(t).cutout = true; continue; } all.set(t, { role, cutout: cutout && k === 'map', ...options }); } }
    await Promise.all([...all].map(([t, o]) => pack(t, o)));
  }
  return { on: !!use, pack, materials, stats, finish() { for (const w of workers) w.terminate(); workers.length = 0; jobs.clear(); done.clear(); } };
}
const EMPTY = new Uint8Array(0), ROLES = [['map', 'colour'], ['normalMap', 'normal'], ['roughnessMap', 'data'], ['metalnessMap', 'data'], ['aoMap', 'data'], ['emissiveMap', 'colour']];
