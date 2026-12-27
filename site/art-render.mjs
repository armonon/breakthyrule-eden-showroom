// Draws the Garment Lab's layered artwork (labkit/art-doc.mjs): on the 3D garment, on a pattern and into print files.
// Everything is worked out in proportion to the layer, so a print file at 300 dots an inch looks like the preview.
import { FONTS, visible } from '/labkit/art-doc.mjs?v=1';
import { uploadedArtworkUrl } from '/labkit/custom-artwork.mjs';
import { artworkThumb } from '/labkit/artwork-pool.mjs';
import { picture, toBlob } from './art-store.mjs?v=1';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const coarse = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
const WORK = coarse ? 1000 : 1500; // px on the longer side of the copy the preview is drawn from
let uploadRefs = () => []; export const setUploads = f => { uploadRefs = f; };
export const archiveFull = id => '/images/breakthyrule/graphics/full/' + id + '.webp';

// ---------- type ----------
const loaded = new Map();
export function loadFont(key) {
  if (!loaded.has(key)) { const f = FONTS.find(x => x[0] === key) || FONTS[0], face = new FontFace('Lab ' + f[0], `url(${f[2] || '/site/fonts/lab/' + f[0] + '.woff2'})`); document.fonts.add(face); loaded.set(key, face.load().catch(() => { loaded.delete(key); throw new Error('A type style could not be loaded.'); })); }
  return loaded.get(key);
}
/** A text layer drawn with letters `size` px high, on a canvas cut close to the words. */
export function drawText(t, size) {
  const probe = canvas(1, 1).getContext('2d'), font = `${size}px "Lab ${t.font}", "Arial Black", sans-serif`; probe.font = font;
  const lines = t.words.replace(/\r/g, '').split('\n').slice(0, 8), gap = t.spacing * size, wide = s => { let w = 0; for (const ch of s) w += probe.measureText(ch).width + gap; return Math.max(0, w - (s ? gap : 0)); };
  // Letters that join (cursive) keep their own spacing: they are drawn a whole line at a time unless spread or bent.
  const joined = !t.spacing && !t.arc, widths = lines.map(s => joined ? probe.measureText(s).width : wide(s)), W = Math.max(1, ...widths), step = size * 1.05 * t.line, line = t.outline * size, pad = size * .45 + line;
  const paint = (x, s, px, py) => { if (line) { x.lineJoin = 'round'; x.lineWidth = line * 2; x.strokeStyle = t.outlineColor; x.strokeText(s, px, py); } x.fillStyle = t.color; x.fillText(s, px, py); };
  let c, x;
  if (t.arc) {
    // Bent round a circle: the angle is how much of it the longest line covers; negative bends the other way.
    const a = Math.max(-355, Math.min(355, t.arc)) * Math.PI / 180, R = Math.max(size * .6, W / Math.abs(a)), up = a > 0, side = 2 * (R + step * lines.length + pad) + size; c = canvas(side, side); x = c.getContext('2d'); x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.translate(c.width / 2, c.height / 2);
    for (const pass of line ? [0, 1] : [1]) lines.forEach((s, n) => { const r = up ? R + step * (lines.length - 1 - n) : R + step * n + size * .72, spread = widths[n] / R; let at = -spread / 2; for (const ch of s) { const w = probe.measureText(ch).width, th = at + w / 2 / R; x.save(); x.rotate(up ? th : -th); if (pass || !line) { x.fillStyle = t.color; x.fillText(ch, 0, up ? -r : r); } else { x.lineJoin = 'round'; x.lineWidth = line * 2; x.strokeStyle = t.outlineColor; x.strokeText(ch, 0, up ? -r : r); } x.restore(); at += (w + gap) / R; } });
  } else {
    c = canvas(W + pad * 2, step * (lines.length - 1) + size * 1.5 + pad * 2); x = c.getContext('2d'); x.font = font; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    lines.forEach((s, n) => { let px = pad + (t.align === 'left' ? 0 : t.align === 'right' ? W - widths[n] : (W - widths[n]) / 2); const py = pad + size * 1.05 + step * n; if (joined) paint(x, s, px, py); else for (const ch of s) { paint(x, ch, px, py); px += probe.measureText(ch).width + gap; } });
  }
  return cut(c) || c;
}
function cut(c) { const b = edges(c); if (!b) return null; const o = canvas(b.w, b.h); o.getContext('2d').drawImage(c, -b.x, -b.y); return o; }
function edges(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = new Uint32Array(d.buffer), w = c.width, h = c.height, row = y => { for (let i = y * w, e = i + w; i < e; i++) if (a[i] >>> 24) return true; return false; };
  let y0 = 0, y1 = h - 1; while (y0 < h && !row(y0)) y0++; if (y0 === h) return null; while (!row(y1)) y1--;
  let x0 = w, x1 = 0; for (let y = y0; y <= y1; y++) { const o = y * w; for (let x = 0; x < x0; x++) if (a[o + x] >>> 24) { x0 = x; break; } for (let x = w - 1; x > x1; x--) if (a[o + x] >>> 24) { x1 = x; break; } }
  return { x: x0, y: y0, w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1) };
}

// ---------- a layer's own picture ----------
const work = new Map(), LIMIT = 48; // key -> promise of a canvas
const keep = (map, key, make) => { if (map.has(key)) { const v = map.get(key); map.delete(key); map.set(key, v); return v; } const p = make(); map.set(key, p); p.catch(() => map.delete(key)); while (map.size > LIMIT) map.delete(map.keys().next().value); return p; };
const sourceKey = l => l.type === 'text' ? 't:' + JSON.stringify(l.text) : l.src?.archive ? 'a:' + l.src.archive : l.src?.upload ? 'u:' + l.src.upload : 'l:' + l.src?.local;
async function blobOf(l) {
  if (l.src?.local) { const rec = await picture(l.src.local); if (!rec) throw new Error(`“${l.name || 'A picture'}” is no longer on this device. Bring it in again.`); return rec.blob; }
  const ref = l.src?.upload && uploadRefs().find(u => u.id === l.src.upload); if (l.src?.upload && !ref) throw new Error('A picture in this design is missing.');
  const r = await fetch(ref ? uploadedArtworkUrl(ref) : archiveFull(l.src.archive)); if (!r.ok) throw new Error('A picture in this design could not be loaded.'); return r.blob();
}
/** px: the longer side wanted (0: all of it). */
async function sourceOf(l, px) {
  if (l.type === 'text') { await loadFont(l.text.font); let c = drawText(l.text, 160); const k = px / Math.max(c.width, c.height); return Math.abs(k - 1) < .2 ? c : drawText(l.text, Math.max(8, Math.min(1400, 160 * k))); }
  const b = await createImageBitmap(await blobOf(l)), k = px ? Math.min(1, px / Math.max(b.width, b.height)) : 1, c = canvas(b.width * k, b.height * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); return c;
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
const smooth = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t; };
/** Colour, saturation and the effect, on a new canvas; the picture itself when nothing is asked for. */
export function treat(c, l) {
  const turn = l.hue || l.saturation !== 100, fx = l.effect; if (!turn && fx === 'none') return c;
  const w = c.width, h = c.height, o = canvas(w, h), x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); const img = x.getImageData(0, 0, w, h), d = img.data;
  if (turn) {
    // The colour matrices CSS filters use, worked by hand so every browser gives the same print.
    const a = l.hue * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), s = l.saturation / 100, H = [.213 + cs * .787 - sn * .213, .715 - cs * .715 - sn * .715, .072 - cs * .072 + sn * .928, .213 - cs * .213 + sn * .143, .715 + cs * .285 + sn * .14, .072 - cs * .072 - sn * .283, .213 - cs * .213 - sn * .787, .715 - cs * .715 + sn * .715, .072 + cs * .928 + sn * .072], S = [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s], M = []; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) M.push(S[r * 3] * H[q] + S[r * 3 + 1] * H[3 + q] + S[r * 3 + 2] * H[6 + q]);
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const r = d[i], g = d[i + 1], b = d[i + 2]; d[i] = M[0] * r + M[1] * g + M[2] * b; d[i + 1] = M[3] * r + M[4] * g + M[5] * b; d[i + 2] = M[6] * r + M[7] * g + M[8] * b; }
  }
  if (fx === 'invert') for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
  else if (fx === 'faded') { const k = 260 / Math.max(w, h); for (let y = 0, i = 3; y < h; y++) for (let q = 0; q < w; q++, i += 4) if (d[i]) { const u = q * k, v = y * k, crack = Math.abs(smooth(u * .16 + 40, v * .16) - .5) * 9 + smooth(u * .9, v * .9) * .55, wear = smooth(u * .035, v * .035 + 9) * .55 + smooth(u * 1.7, v * 1.7) * .75; d[i] *= Math.min(1, Math.max(0, (crack - .28) * 5)) * Math.min(1, Math.max(0, (1.02 - wear) * 5)); } }
  else if (fx !== 'none') {
    // One ink: how much of it lands is how dark (or, for light art, how light) the picture is there.
    let sum = 0, n = 0, lo = 255, hi = 0, clear = 0; const jump = Math.max(1, d.length / 4 / 60000 | 0) * 4, lum = i => d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114, seen = new Uint32Array(256);
    for (let i = 0; i < d.length; i += jump) { if (d[i + 3] < 40) { clear++; continue; } const v = lum(i); sum += v; n++; seen[v | 0]++; }
    let acc = 0; for (let v = 0; v < 256; v++) { acc += seen[v]; if (acc < n * .02) lo = v; if (acc <= n * .98) hi = v; } if (lo === 255) lo = 0;
    const light = clear > n * .05 && sum / Math.max(1, n) > 128, span = Math.max(1, hi - lo), flat = span < 40, cover = i => d[i + 3] / 255 * (flat ? 1 : Math.max(0, Math.min(1, light ? (lum(i) - lo) / span : (hi - lum(i)) / span))), [R, G, B] = rgb(l.ink);
    if (fx === 'ink') for (let i = 0; i < d.length; i += 4) { const a = cover(i); d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = a * 255; }
    else {
      const cell = Math.max(1, Math.max(w, h) / (fx === 'bitmap' ? 200 : 78)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), at = (q, y) => { q = Math.min(w - 1, Math.max(0, q | 0)); y = Math.min(h - 1, Math.max(0, y | 0)); return cover((y * w + q) * 4); };
      const mean = (q, y) => { const r = cell * .3; return (at(q, y) * 2 + at(q - r, y - r) + at(q + r, y - r) + at(q - r, y + r) + at(q + r, y + r)) / 6; };
      const shapes = [];
      if (fx === 'bitmap') for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { if (mean((q + .5) * cell, (r + .5) * cell) > (BAYER[(r & 7) * 8 + (q & 7)] + 1) / 65) shapes.push(q * cell, r * cell); }
      else { const s = cell * Math.SQRT1_2, m = Math.ceil((w + h) / cell) + 2; for (let r = -m; r < m; r++) for (let q = -m; q < m; q++) { const px = (q - r) * s, py = (q + r) * s; if (px < -cell || py < -cell || px > w + cell || py > h + cell) continue; const v = mean(px, py); if (v > .04) shapes.push(px, py, Math.sqrt(v) * cell * .72); } }
      x.clearRect(0, 0, w, h); x.fillStyle = l.ink; x.beginPath();
      if (fx === 'bitmap') { const e = cell + .35; for (let i = 0; i < shapes.length; i += 2) x.rect(shapes[i], shapes[i + 1], e, e); } else for (let i = 0; i < shapes.length; i += 3) { x.moveTo(shapes[i] + shapes[i + 2], shapes[i + 1]); x.arc(shapes[i], shapes[i + 1], shapes[i + 2], 0, 6.2832); }
      x.fill(); return o;
    }
  }
  x.putImageData(img, 0, 0); return o;
}
const treated = new Map(), lookKey = l => `${sourceKey(l)}|${l.hue}|${l.saturation}|${l.effect}|${/ink|bitmap|halftone/.test(l.effect) ? l.ink : ''}`;
/** What the preview draws for a layer. */
export const layerCanvas = l => keep(treated, lookKey(l), async () => treat(await keep(work, sourceKey(l), () => sourceOf(l, WORK)), l));
export const thumbOf = l => l.src?.archive ? artworkThumb(l.src.archive) : null;
/** Width over height of a layer as it is drawn. */
export async function ratioOf(l) { const c = await layerCanvas({ ...l, effect: 'none', hue: 0, saturation: 100 }); return c.width / c.height; }

// ---------- a side of the garment ----------
const MODE = { normal: 'source-over', multiply: 'multiply', screen: 'screen', overlay: 'overlay', difference: 'difference' };
export function drawLayer(x, c, l, W, H) {
  const h = Math.min(H, W / (l.ratio || 1)) * l.scale, w = h * (l.ratio || 1);
  x.save(); x.globalAlpha = l.opacity; x.globalCompositeOperation = MODE[l.blend] || 'source-over'; x.imageSmoothingQuality = 'high'; x.translate(l.x * W, l.y * H); x.rotate(l.rotation * Math.PI / 180);
  const one = (px, py) => { x.save(); x.translate(px, py); x.scale(l.flipX ? -1 : 1, l.flipY ? -1 : 1); x.drawImage(c, -w / 2, -h / 2, w, h); x.restore(); };
  if (!l.repeat) one(0, 0);
  else { // the same picture over and over, every other row half a step along
    const gap = 1 + (l.repeat - .01) * 1.6, sx = Math.max(8, w * gap), sy = Math.max(8, h * gap), far = Math.hypot(W, H), nx = Math.min(60, Math.ceil(far / sx)), ny = Math.min(60, Math.ceil(far / sy));
    for (let r = -ny; r <= ny; r++) for (let q = -nx; q <= nx; q++) one((q + (r & 1 ? .5 : 0)) * sx, r * sy);
  }
  x.restore();
}
/** Everything a side needs, loaded: returns draw(ctx, W, H). A layer that can't be loaded is left out and named in draw.missing. */
export async function readySide(layers, get = layerCanvas) {
  const list = visible(layers), got = await Promise.allSettled(list.map(l => get(l))), missing = got.filter(r => r.status === 'rejected').map(r => r.reason?.message || 'A picture could not be loaded.');
  const draw = (x, W, H) => { list.forEach((l, i) => { if (got[i].status === 'fulfilled') drawLayer(x, got[i].value, l, W, H); }); }; draw.missing = missing; draw.count = list.length - missing.length; return draw;
}

// ---------- print files ----------
const SAFARI = typeof navigator === 'object' && /^((?!chrome|android).)*safari/i.test(navigator.userAgent), MAX_PX = coarse || SAFARI ? 16e6 : 60e6;
/** One side, drawn at print size on a see-through ground and cut to the artwork. frame: the side's half width and half
 *  height in metres. Returns { canvas, dpi, widthIn, heightIn, x, y (its middle, fractions of the side), ratio, scale } or null. */
export async function printSide(layers, frame, { dpi = 300, maxPixels = MAX_PX, least = 0 } = {}) {
  const list = visible(layers); if (!list.length) return null;
  const look = await readySide(list); if (look.missing.length) throw new Error(look.missing[0]);
  const wIn = frame.z * 2 / .0254, hIn = frame.w * 2 / .0254, ph = 900, pw = Math.round(ph * wIn / hIn), p = canvas(pw, ph); look(p.getContext('2d', { willReadFrequently: true }), pw, ph);
  const b = edges(p); if (!b) return null; let x0 = Math.max(0, b.x - 2) / pw, y0 = Math.max(0, b.y - 2) / ph, x1 = Math.min(pw, b.x + b.w + 2) / pw, y1 = Math.min(ph, b.y + b.h + 2) / ph;
  if (y1 - y0 < least) { const m = Math.min(1 - least / 2, Math.max(least / 2, (y0 + y1) / 2)); y0 = m - least / 2; y1 = m + least / 2; } // an order can't name a print smaller than this: it gets clear cloth round it
  if (x1 - x0 < least) { const m = Math.min(1 - least / 2, Math.max(least / 2, (x0 + x1) / 2)); x0 = m - least / 2; x1 = m + least / 2; }
  const bw = (x1 - x0) * wIn, bh = (y1 - y0) * hIn;
  const real = Math.min(dpi, Math.sqrt(maxPixels / (bw * bh)), 8192 / Math.max(bw, bh)), W = wIn * real, H = hIn * real, c = canvas(bw * real, bh * real), x = c.getContext('2d'); x.translate(-x0 * W, -y0 * H);
  for (const l of list) { // one at a time, from the whole picture, so a phone never holds them all
    const h = Math.min(H, W / l.ratio) * l.scale, need = Math.ceil(Math.max(h, h * l.ratio)), s = treat(await sourceOf(l, l.effect === 'none' ? need : Math.min(need, 5000)), l); drawLayer(x, s, l, W, H); s.width = s.width && 1;
  }
  const ratio = bw / bh; return { canvas: c, dpi: Math.round(real), widthIn: bw, heightIn: bh, x: (x0 + x1) / 2, y: (y0 + y1) / 2, ratio, scale: bh / Math.min(hIn, wIn / ratio) };
}
/** How many dots of a picture lie on an inch of cloth. null for type, which is drawn at any size. */
export async function dotsPerInch(l, frame) { if (l.type === 'text') return null; let w = 0; if (l.src?.local) w = (await picture(l.src.local))?.width || 0; else if (l.src?.upload) w = uploadRefs().find(u => u.id === l.src.upload)?.width || 0; else w = (await keep(work, 'size:' + l.src.archive, async () => { const b = await createImageBitmap(await blobOf(l)), s = { width: b.width }; b.close?.(); return s; })).width; const h = Math.min(2 * frame.w, 2 * frame.z / l.ratio) * l.scale; return w ? Math.round(w / (h * l.ratio / .0254)) : null; }

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } return (b, c = 0xffffffff) => { for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }; })();
/** A PNG that says its own print size. */
export async function pngAt(c, dpi) {
  const src = new Uint8Array(await (await toBlob(c)).arrayBuffer()), chunk = new Uint8Array(21), v = new DataView(chunk.buffer); v.setUint32(0, 9); chunk.set([112, 72, 89, 115], 4); const ppm = Math.round(dpi / .0254); v.setUint32(8, ppm); v.setUint32(12, ppm); chunk[16] = 1; v.setUint32(17, CRC(chunk.subarray(4, 17)));
  return new Blob([src.subarray(0, 33), chunk, src.subarray(33)], { type: 'image/png' });
}
/** Files in one ZIP (stored, not packed: PNGs are packed already). files: [{ name, blob }]. */
export async function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0; const now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  for (const f of files) { const data = new Uint8Array(await f.blob.arrayBuffer()), name = enc.encode(f.name), crc = CRC(data), head = (sig, extra) => { const b = new Uint8Array(extra ? 46 : 30), v = new DataView(b.buffer); v.setUint32(0, sig, true); let o = 4; if (extra) { v.setUint16(o, 20, true); o += 2; } v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, date, true); v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, name.length, true); if (extra) v.setUint32(42, at, true); return b; };
    const local = head(0x04034b50, false); dir.push(head(0x02014b50, true), name); parts.push(local, name, data); at += local.length + name.length + data.length; }
  const size = dir.reduce((s, b) => s + b.length, 0), end = new Uint8Array(22), v = new DataView(end.buffer); v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true);
  return new Blob([...parts, ...dir, end], { type: 'application/zip' });
}
/** A copy small enough for the order service (3 MB, 24 megapixels), losing as little as it can. */
export async function fitForOrder(c, name) {
  const most = 3 * 1024 * 1024 * .99; let k = Math.min(1, Math.sqrt(23.5e6 / (c.width * c.height)), 8192 / Math.max(c.width, c.height));
  for (let i = 0; i < 9; i++) {
    let o = c; if (k < 1) { o = canvas(c.width * k, c.height * k); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); }
    if (i === 0) { const b = await toBlob(o); if (b.size <= most) return new File([b], name + '.png', { type: 'image/png' }); }
    for (const q of [.96, .9]) { const b = await toBlob(o, 'image/webp', q).catch(() => null); if (b?.type === 'image/webp' && b.size <= most) return new File([b], name + '.webp', { type: 'image/webp' }); }
    if (i && !SAFARI) { k *= .82; continue; } const b = await toBlob(o); if (b.size <= most) return new File([b], name + '.png', { type: 'image/png' }); k *= .75;
  }
  throw new Error('This artwork is too detailed to send. Make it a little smaller.');
}
