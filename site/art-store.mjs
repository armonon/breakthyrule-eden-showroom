// Pictures somebody brings into the Garment Lab, kept whole on their own device (IndexedDB "btr-lab-art"). Nothing is
// sent anywhere until a design is shared or ordered. A picture is never changed: a cut-out is a new picture.
const DB = 'btr-lab-art'; let open = null; const memory = new Map();
const db = () => open ||= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore('pictures', { keyPath: 'id' }); r.result.createObjectStore('designs', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(() => null);
async function run(store, mode, f) { const d = await db(); if (!d) return null; return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result ?? null); t.onerror = t.onabort = () => no(t.error || new Error('Storage is full.')); }); }
/** picture: { blob, width, height, name }. Returns its id. A device that keeps nothing (private windows) still has it until the page closes. */
export async function keepPicture(picture) { const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), rec = { id, at: Date.now(), ...picture }; memory.set(id, rec); try { await run('pictures', 'readwrite', s => s.put(rec)); } catch { rec.unsaved = true; } return id; }
export async function picture(id) { if (memory.has(id)) return memory.get(id); const rec = await run('pictures', 'readonly', s => s.get(id)).catch(() => null); if (rec) memory.set(id, rec); return rec; }
/** The layers behind something put in the bag or shared, so it opens as layers again on this device. */
export const keepDesignLayers = (id, art) => run('designs', 'readwrite', s => s.put({ id, at: Date.now(), art })).catch(() => {});
export const designLayers = async id => (await run('designs', 'readonly', s => s.get(id)).catch(() => null))?.art || null;
/** Pictures no design on this device uses any more are dropped after a month. used: a Set of ids in the design at hand. */
export async function tidyPictures(used) {
  try {
    const kept = new Set(used), designs = await run('designs', 'readonly', s => s.getAll()) || [];
    for (const d of designs) for (const side of ['front', 'back']) for (const l of d.art?.[side] || []) if (l.src?.local) kept.add(l.src.local);
    const ids = await run('pictures', 'readonly', s => s.getAllKeys()) || [], old = Date.now() - 30 * 864e5;
    for (const id of ids) if (!kept.has(id)) { const rec = await run('pictures', 'readonly', s => s.get(id)); if (rec && rec.at < old) await run('pictures', 'readwrite', s => s.delete(id)); }
  } catch {}
}

// ---------- bringing a file in ----------
const MOST = 40e6, LONGEST = 8192; // pixels kept of a picture; more than a full front needs at 300 dots an inch
const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
export const ACCEPT = 'image/*,.svg,.heic,.heif,.pdf,application/pdf';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const toBlob = (c, type = 'image/png', q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('The picture could not be saved.')), type, q));
const image = async url => { const i = new Image(); i.decoding = 'async'; i.src = url; await i.decode(); return i; };
async function svgCanvas(file) {
  // An SVG is drawn as a picture (its scripts never run), 4096 px on its longer side.
  const text = await file.text(), doc = new DOMParser().parseFromString(text, 'image/svg+xml'), root = doc.documentElement;
  if (root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) throw new Error('That SVG could not be read.');
  const box = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), px = v => /^[\d.]+(px)?$/.test(v || '') ? parseFloat(v) : 0;
  let w = px(root.getAttribute('width')) || box[2] || 1000, h = px(root.getAttribute('height')) || box[3] || 1000; if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const k = 4096 / Math.max(w, h); w *= k; h *= k; root.setAttribute('width', Math.round(w)); root.setAttribute('height', Math.round(h));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' }));
  try { const i = await image(url), c = canvas(w, h); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); c.getContext('2d').getImageData(0, 0, 1, 1); return c; } catch { throw new Error('That SVG could not be drawn. Export it as a PNG and bring that in.'); } finally { URL.revokeObjectURL(url); }
}
async function pdfCanvas(file) {
  const lib = await import('/site/vendor/pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/site/vendor/pdfjs/pdf.worker.min.mjs';
  const pdf = await lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise, page = await pdf.getPage(1), v = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: Math.min(3600 / Math.max(v.width, v.height), 12) }), c = canvas(view.width, view.height);
  await page.render({ canvasContext: c.getContext('2d'), viewport: view, background: 'rgba(0,0,0,0)' }).promise; pdf.destroy?.(); return c;
}
/** The see-through margin round a picture, so it is placed and measured by what can be seen. */
export function inkBox(c, step = 1) {
  const w = c.width, h = c.height, k = Math.min(1, 700 / Math.max(w, h)), s = canvas(w * k, h * k), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, s.width, s.height);
  const d = x.getImageData(0, 0, s.width, s.height).data; let x0 = s.width, y0 = s.height, x1 = -1, y1 = -1;
  for (let j = 0; j < s.height; j += step) for (let i = 0; i < s.width; i += step) if (d[(j * s.width + i) * 4 + 3] > 6) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  if (x1 < 0) return null;
  const pad = 2, a = Math.max(0, (x0 - pad) / k), b = Math.max(0, (y0 - pad) / k); return { x: Math.floor(a), y: Math.floor(b), w: Math.ceil(Math.min(w, (x1 + 1 + pad) / k)) - Math.floor(a), h: Math.ceil(Math.min(h, (y1 + 1 + pad) / k)) - Math.floor(b) };
}
/** A file as a picture kept on this device: { id, width, height, name }. PNG, JPEG, WebP, AVIF, GIF, SVG, the first page
 *  of a PDF, and HEIC where the browser can open it (Safari). */
export async function importPicture(file) {
  if (!file?.size) throw new Error('That file is empty. Choose another.');
  if (file.size > 150e6) throw new Error('That file is over 150 MB. Save a smaller copy and bring that in.');
  const name = (file.name || 'Picture').replace(/\.[^.]+$/, '').slice(0, 80) || 'Picture', kind = (file.type || '').toLowerCase(), ext = (file.name || '').split('.').pop().toLowerCase();
  let source, untouched = null;
  if (kind === 'image/svg+xml' || ext === 'svg') source = await svgCanvas(file);
  else if (kind === 'application/pdf' || ext === 'pdf') { try { source = await pdfCanvas(file); } catch { throw new Error('That PDF could not be opened. Export the artwork as a PNG and bring that in.'); } }
  else {
    try { source = await createImageBitmap(file); } catch { const url = URL.createObjectURL(file); try { source = await image(url); } catch { throw new Error(/hei[cf]/.test(kind + ext) ? 'This browser cannot open HEIC photos. Save it as a JPEG and bring that in.' : 'That file is not a picture we can open. Use PNG, JPEG, WebP, SVG or PDF.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); } }
    if (/^image\/(png|jpeg|webp)$/.test(kind)) untouched = file;
  }
  const w = source.naturalWidth || source.width, h = source.naturalHeight || source.height, k = Math.min(1, LONGEST / Math.max(w, h), Math.sqrt((coarse() ? 16e6 : MOST) / (w * h)));
  const jpeg = kind === 'image/jpeg', box = jpeg ? null : (() => { const c = source instanceof HTMLCanvasElement ? source : canvas(w * k, h * k); if (c !== source) c.getContext('2d').drawImage(source, 0, 0, c.width, c.height); source.close?.(); source = c; return inkBox(c); })();
  if (!jpeg && !box) throw new Error('That picture is empty: everything in it is see-through.');
  const whole = jpeg || box.w >= source.width * .985 && box.h >= source.height * .985;
  if (untouched && k === 1 && whole) return { id: await keepPicture({ blob: untouched, width: w, height: h, name }), width: w, height: h, name };
  const b = whole ? { x: 0, y: 0, w: jpeg ? w : source.width, h: jpeg ? h : source.height } : box, c = canvas(jpeg ? w * k : b.w, jpeg ? h * k : b.h);
  c.getContext('2d').drawImage(source, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
  return { id: await keepPicture({ blob: await toBlob(c, jpeg ? 'image/jpeg' : 'image/png', .95), width: c.width, height: c.height, name }), width: c.width, height: c.height, name };
}
