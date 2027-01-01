'use strict';
// Gets pictures ready for the 3D garments off the page's thread (site/pictures.mjs): fetched, unpacked, made smaller, and for an archive
// graphic turned upright, cut to its ink, measured and, when asked, printed in one ink. What comes back is a bitmap the graphics chip takes
// at once; before this the page stood still while it was done.
const HOW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const load = async src => { const r = await fetch(src); if (!r.ok) throw new Error('Could not load ' + src); return createImageBitmap(await r.blob(), HOW); };
async function picture({ src, max }) {
  const whole = await load(src), k = max ? max / Math.max(whole.width, whole.height) : 1; if (k >= 1) return { bitmap: whole };
  const bitmap = await createImageBitmap(whole, { ...HOW, resizeWidth: Math.max(1, Math.round(whole.width * k)), resizeHeight: Math.max(1, Math.round(whole.height * k)), resizeQuality: 'high' }); whole.close(); return { bitmap };
}
// The same sums as loadGraphic in site/featured-garment-materials.mjs, which still does them where a worker cannot.
function oneInk(im, hex) {
  const d = im.data, [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  let lo = 255, hi = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { const l = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; if (l < lo) lo = l; if (l > hi) hi = l; }
  const span = hi - lo, flat = span < 60;
  for (let k = 0; k < d.length; k += 4) { if (!d[k + 3]) continue; const l = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; if (!flat) d[k + 3] = Math.round(d[k + 3] * Math.min(1, 1.12 * (1 - (l - lo) / span) ** .8)); d[k] = r; d[k + 1] = g; d[k + 2] = b; }
}
async function graphic({ src, turn, ink, max }) {
  const image = await load(src), turned = (turn || 0) * Math.PI / 180, flat = Math.abs(Math.sin(turned)) > .5, w = image.width, h = image.height, W = flat ? h : w, H = flat ? w : h;
  const x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); x.translate(W / 2, H / 2); x.rotate(turned); x.drawImage(image, -w / 2, -h / 2); image.close();
  const d = x.getImageData(0, 0, W, H).data, seen = []; let l = W, r = 0, t = H, b = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; if (d[k + 3] < 40) continue; if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > b) b = j; if (!((i + j * 3) % 7) && d[k + 3] > 128) seen.push(d[k], d[k + 1], d[k + 2]); }
  if (r < l) throw new Error('Artwork is empty: ' + src);
  const cut = x.getImageData(l, t, r - l + 1, b - t + 1); if (ink) oneInk(cut, ink);
  const k = max ? max / Math.max(cut.width, cut.height) : 1, size = k < 1 ? { resizeWidth: Math.max(1, Math.round(cut.width * k)), resizeHeight: Math.max(1, Math.round(cut.height * k)), resizeQuality: 'high' } : {};
  return { bitmap: await createImageBitmap(cut, { ...HOW, ...size }), aspect: cut.width / cut.height, ink: Uint8Array.from(seen) };
}
onmessage = async ({ data }) => {
  try { const out = await (data.graphic ? graphic : picture)(data); postMessage({ id: data.id, ...out }, out.ink ? [out.bitmap, out.ink.buffer] : [out.bitmap]); }
  catch (e) { postMessage({ id: data.id, error: e.message }); }
};
