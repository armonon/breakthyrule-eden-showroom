// The Garment Lab's layered artwork: what somebody put on the front and the back of a garment, as plain data.
// Pure (no DOM), shared by the editor (site/art-studio.mjs), the painter (site/art-render.mjs) and the server, which
// checks a shared design with it (server/lab/looks.mjs). Positions are fractions of the whole side of the garment
// (sleeves, hood and legs included), from its top left as seen; scale 1 fits a layer inside the whole side.
import { isUploadId, normalizeUploadRefs } from './custom-artwork.mjs';
import { layoutFrame, remapGraphicLayer } from './graphic-layout.mjs';

export const ART_VERSION = 2, MAX_LAYERS = 24, MAX_TEXT = 160;
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'difference'];
export const EFFECTS = ['none', 'ink', 'bitmap', 'halftone', 'invert', 'faded'];
/** The type styles, all under open licences: key, name, file in site/fonts/lab (or a full address). */
export const FONTS = [
  ['anton', 'Anton'], ['bebas-neue', 'Bebas Neue'], ['archivo-black', 'Archivo Black'], ['unifrakturcook', 'Blackletter'], ['pirata-one', 'Pirata'], ['ballet', 'Cursive', '/fonts/ballet-latin.woff2'],
  ['special-elite', 'Typewriter', '/fonts/special-elite-latin.woff2'], ['permanent-marker', 'Marker'], ['sedgwick-ave-display', 'Graffiti'], ['rubik-wet-paint', 'Wet paint'], ['metal-mania', 'Metal'], ['creepster', 'Creepy'], ['nosifer', 'Dripping'],
  ['rubik-glitch', 'Glitch'], ['press-start-2p', 'Pixel'], ['bungee', 'Bungee'], ['monoton', 'Neon lines'], ['cinzel-decorative', 'Cinzel'], ['old-standard-tt', 'Old book']
];
const FONT_KEYS = new Set(FONTS.map(f => f[0])), HEX = /^#[0-9a-f]{6}$/i, ID = /^[a-z0-9_-]{1,64}$/i;
const num = (v, lo, hi, d, k = 1e4) => { v = Number(v); return Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * k) / k : d; };
const words = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').slice(0, max) : '';
const hex = (v, d) => typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d;
export const emptyArt = () => ({ version: ART_VERSION, front: [], back: [] });
export const artCount = art => (art?.front?.length || 0) + (art?.back?.length || 0);
export const visible = layers => (layers || []).filter(l => !l.hidden);
let n = 0; export const layerId = () => 'l' + Date.now().toString(36) + (n++).toString(36);

export const defaultText = () => ({ words: 'YOUR WORDS', font: 'anton', color: '#f4f1ea', spacing: 0, line: 1, align: 'center', arc: 0, outline: 0, outlineColor: '#101010' });
export function newLayer(type, props = {}) {
  return { id: layerId(), type, name: '', x: .5, y: .4, scale: .35, rotation: 0, ratio: 1, opacity: 1, blend: 'normal', flipX: false, flipY: false, hue: 0, saturation: 100, effect: 'none', ink: '#f4f1ea', repeat: 0, hidden: false, locked: false, ...props };
}
/** One layer, checked and rounded, or null. src: { archive: id } | { upload: id } (kept with the order service) | { local: id } (this device). */
export function cleanLayer(raw, { archive = null, uploads = null, local = false } = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type === 'text' ? 'text' : 'image', out = { id: ID.test(raw.id) ? raw.id : layerId(), type, name: words(raw.name, 80).trim() };
  if (type === 'image') {
    const s = raw.src || {};
    if (typeof s.archive === 'string' && ID.test(s.archive) && (!archive || archive.has(s.archive))) out.src = { archive: s.archive };
    else if (isUploadId(s.upload) && (!uploads || uploads.has(s.upload))) out.src = { upload: s.upload };
    else if (local && typeof s.local === 'string' && ID.test(s.local)) out.src = { local: s.local };
    else return null;
  } else {
    const t = raw.text || {}, d = defaultText();
    out.text = { words: words(t.words, MAX_TEXT), font: FONT_KEYS.has(t.font) ? t.font : d.font, color: hex(t.color, d.color), spacing: num(t.spacing, -.2, 1, 0), line: num(t.line, .6, 2, 1), align: ['left', 'center', 'right'].includes(t.align) ? t.align : 'center', arc: num(t.arc, -360, 360, 0, 1), outline: num(t.outline, 0, .3, 0), outlineColor: hex(t.outlineColor, d.outlineColor) };
    if (!out.text.words.trim()) return null;
  }
  return { ...out, x: num(raw.x, -.2, 1.2, .5), y: num(raw.y, -.2, 1.2, .4), scale: num(raw.scale, .01, 4, .35), rotation: num(raw.rotation, -180, 180, 0, 10), ratio: num(raw.ratio, .02, 50, 1),
    opacity: num(raw.opacity, 0, 1, 1, 100), blend: BLENDS.includes(raw.blend) ? raw.blend : 'normal', flipX: raw.flipX === true, flipY: raw.flipY === true, hue: num(raw.hue, 0, 360, 0, 1), saturation: num(raw.saturation, 0, 200, 100, 1),
    effect: EFFECTS.includes(raw.effect) ? raw.effect : 'none', ink: hex(raw.ink, '#f4f1ea'), repeat: num(raw.repeat, 0, 1, 0, 100), hidden: raw.hidden === true, locked: raw.locked === true };
}
export function cleanArt(raw, options = {}) {
  const out = emptyArt(); if (!raw || typeof raw !== 'object') return out;
  for (const side of ['front', 'back']) { const seen = new Set(); for (const layer of (Array.isArray(raw[side]) ? raw[side] : []).slice(0, MAX_LAYERS)) { const l = cleanLayer(layer, options); if (!l) continue; if (seen.has(l.id)) l.id = layerId(); seen.add(l.id); out[side].push(l); } }
  return out;
}
/** Every upload a design needs, checked; null when a reference is broken. More than an order's four, as a design may hold many layers. */
export function cleanUploads(raw, max = MAX_LAYERS) {
  const out = []; if (raw == null) return out; if (!Array.isArray(raw) || raw.length > max) return null;
  for (const ref of raw) { const r = normalizeUploadRefs([ref]); if (!r.ok || !r.uploads.length) return null; if (!out.some(u => u.id === r.uploads[0].id)) out.push(r.uploads[0]); }
  return out;
}

// ---------- the older way of placing graphics (picks and a graphicLayout) ----------
/** Layers from a design made before layers, or one laid out by the studio. ratioOf(id): width over height of a graphic. */
export function artFromPicks({ garment, picks, graphicLayout, frontSize, backSize, uploads = [] }, ratioOf = () => 1) {
  const art = emptyArt();
  for (const side of ['front', 'back']) {
    const ids = picks?.[side] || [], area = side === 'front' ? frontSize || 'standard' : backSize || 'full', from = layoutFrame(garment, side, area)?.rect, to = layoutFrame(garment, side, 'all')?.rect;
    ids.forEach((id, i) => {
      const saved = graphicLayout?.[side]?.find(l => l.id === id), ratio = ratioOf(id) || 1;
      let at = saved || { x: .5, y: ids.length === 1 ? .5 : i ? .8 : .33, scale: ids.length === 1 ? 1 : i ? .45 : .64, rotation: 0, hue: 0, saturation: 100 };
      if (!saved && ids.length === 3 && i) at = { ...at, x: i === 1 ? .22 : .78 };
      if (from && to && area !== 'all') at = remapGraphicLayer(at, from, to, ratio, side === 'back');
      const up = isUploadId(id);
      art[side].push(newLayer('image', { name: up ? uploads.find(u => u.id === id)?.name || 'Your picture' : '', src: up ? { upload: id } : { archive: id }, ratio, x: at.x, y: at.y, scale: at.scale, rotation: at.rotation || 0, hue: at.hue || 0, saturation: at.saturation ?? 100 }));
    });
  }
  return art;
}
/** The same artwork as an order's picks, when it needs nothing they can't say: then the studio prints from its own
 *  originals. null: the sides are drawn into print files instead. */
export function picksFromArt(art) {
  const picks = { front: [], back: [] }, layout = { version: 1, front: [], back: [] };
  for (const [side, max] of [['front', 3], ['back', 1]]) for (const l of visible(art[side])) {
    const id = l.src?.archive;
    if (!id || l.effect !== 'none' || l.blend !== 'normal' || l.opacity < 1 || l.flipX || l.flipY || l.repeat || picks[side].includes(id) || picks[side].length >= max || l.x < 0 || l.x > 1 || l.y < 0 || l.y > 1 || l.scale < .08 || l.scale > 3) return null;
    picks[side].push(id); layout[side].push({ id, x: l.x, y: l.y, scale: l.scale, rotation: l.rotation, hue: l.hue, saturation: l.saturation });
  }
  return { picks, graphicLayout: layout };
}

// ---------- the garment changes ----------
/** Layers keep their size and their place on the body when another garment is put on. */
export function moveArt(art, from, to) {
  const out = structuredClone(art);
  for (const side of ['front', 'back']) {
    const key = side === 'front' ? 'standard' : 'full', a = layoutFrame(from, side, 'all')?.rect, b = layoutFrame(to, side, 'all')?.rect, ha = layoutFrame(from, side, key)?.rect, hb = layoutFrame(to, side, key)?.rect;
    if (!a || !b || !ha || !hb) continue;
    const dx = hb.x - ha.x, dy = (hb.y + hb.w) - (ha.y + ha.w); // measured from the top of the usual print area, as a print shop does
    for (const l of out[side]) {
      const r = l.ratio || 1, sx = side === 'back' ? -1 : 1, px = a.x + sx * (l.x - .5) * 2 * a.z + dx, py = a.y - (l.y - .5) * 2 * a.w + dy, fit = q => Math.min(2 * q.w, 2 * q.z / r);
      l.x = num(.5 + sx * (px - b.x) / (2 * b.z), -.2, 1.2, .5); l.y = num(.5 - (py - b.y) / (2 * b.w), -.2, 1.2, .4); l.scale = num(l.scale * fit(a) / fit(b), .01, 4, .35);
    }
  }
  return out;
}
/** Width and height of a layer on the garment, in metres; frame: { x, y, z, w } of the whole side. */
export const sizeOn = (layer, frame) => { const h = Math.min(2 * frame.w, 2 * frame.z / (layer.ratio || 1)) * layer.scale; return { w: h * (layer.ratio || 1), h }; };
/** Usual places for a print, as a print shop names them. Returns { x, y, scale } for a layer of this ratio. */
export function placeAt(name, garment, side, ratio = 1) {
  const all = layoutFrame(garment, side, 'all')?.rect, std = layoutFrame(garment, side, side === 'front' ? 'standard' : 'full')?.rect;
  if (!all || !std) return garment === 'shorts' || garment === 'sweatpants' ? name === 'small' ? { x: .3, y: .16, scale: .1 } : name === 'full' ? { x: .5, y: .5, scale: 1 } : { x: .3, y: .4, scale: .3 } : { x: .5, y: .4, scale: .35 };
  const fit = Math.min(2 * all.w, 2 * all.z / ratio), box = (cx, cy, w, h) => ({ x: num(.5 + (side === 'back' ? -1 : 1) * (cx - all.x) / (2 * all.z), 0, 1, .5), y: num(.5 - (cy - all.y) / (2 * all.w), 0, 1, .4), scale: num(Math.min(h, w / ratio) / fit, .01, 4, .35) });
  if (name === 'small') { const s = .1; return box(std.x + (side === 'front' ? .09 : 0), std.y + std.w - .06, s, s); } // wearer's left chest, or the nape
  if (name === 'full') return { x: .5, y: .5, scale: num(Math.max(1, (all.z / all.w) / ratio, ratio / (all.z / all.w)), .01, 4, 1) };
  const w = Math.min(std.z * 2, .34), h = Math.min(std.w * 2, w * 1.25), tall = Math.min(h, w / ratio); // the top edge keeps to the top of the usual area
  return box(std.x, std.y + std.w - tall / 2, w, h);
}
