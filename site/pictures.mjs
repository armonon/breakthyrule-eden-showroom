// Pictures for the 3D garments, fetched and unpacked off the page's thread (site/picture-worker.js), so nothing stops while one arrives:
//   bitmapOf(src, max)                 a picture as an ImageBitmap, its longer side no more than max (0: as it is)
//   graphicOf(src, turn, ink, max)     an archive graphic turned upright and cut to its ink: { bitmap, aspect, ink: Uint8Array r,g,b,… }
// Both answer null where the browser cannot do this in a worker; the caller then does it the old way.
let worker = null, off = typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || typeof createImageBitmap !== 'function', count = 0;
const ua = globalThis.navigator?.userAgent || '', safari = /^((?!chrome|android).)*safari/i.test(ua); if (safari && !(+(ua.match(/Version\/(\d+)/) || [])[1] >= 17)) off = true; // its bitmaps were unreliable before (asset-loader.js)
const waiting = new Map(), absolute = src => new URL(src, globalThis.location?.href || 'http://localhost/').href;
function stop() { off = true; worker?.terminate(); worker = null; for (const [, ok] of waiting) ok(null); waiting.clear(); }
function ask(job) {
  if (off) return Promise.resolve(null);
  try {
    if (!worker) { worker = new Worker('/site/picture-worker.js?v=1'); worker.onmessage = ({ data }) => { const ok = waiting.get(data.id); waiting.delete(data.id); ok?.(data.error ? null : data); }; worker.onerror = e => { e.preventDefault?.(); stop(); }; }
    return new Promise(ok => { const id = ++count; waiting.set(id, ok); worker.postMessage({ ...job, id }); });
  } catch { stop(); return Promise.resolve(null); }
}
export const bitmapOf = (src, max = 0) => ask({ src: absolute(src), max }).then(r => r?.bitmap || null);
export const graphicOf = (src, turn = 0, ink = '', max = 0) => ask({ graphic: true, src: absolute(src), turn, ink, max });
// A phone's screen shows a garment a few hundred pixels tall: larger pictures only cost it time and memory.
export const LIMIT = globalThis.matchMedia?.('(pointer:coarse)').matches ? 1024 : 2048;
