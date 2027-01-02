// What the five FW27 cards on the products page print on their garments (site/featured-garments.mjs): a graphic from the archive on the
// front, and the eye sun on every back.
import { changing, measures } from '/site/recreations.mjs?v=13';
import { graphicOf, LIMIT } from './pictures.mjs?v=1';

// Our own bodies (models/gallery/) and where the prints go, in metres on the flat pattern: the front's top edge and the most room it may
// take, and the eye sun's top edge and height (on the hoodie below the lying hood).
export const CUT = {
  tee: { body: 'tee', front: [.135, .34, .36], eye: [.115, .47] },
  // The hoodie's front starts below the neck and keeps clear of the shoulders; its back is centred, and the lying hood may fall over it (owner's choice).
  hoodie: { body: 'hood', front: [.19, .27, .24], eye: [.12, .42] },
  crewneck: { body: 'crew', front: [.14, .33, .33], eye: [.115, .45] },
  polo: { body: 'polo', front: [.25, .31, .27], eye: [.125, .46] }, // below the placket, and below the collar behind
  thermal: { body: 'thermal', front: [.135, .33, .35], eye: [.115, .46] }, // long ribbed cuffs
  longsleeve: { body: 'long-open', front: [.13, .34, .31], eye: [.11, .43] } // a little cropped, sleeves open at the wrist
};
// Artwork kept lying on its side in the archive, and how far to turn it (degrees) so it can be read.
import { FW27_TURN as TURN, FW27_INKS as INKS } from '/labkit/fw27.mjs';
const picture = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error('Artwork could not load: ' + src)); i.src = src; });
const texture = source => { const T = window.THREE, t = source instanceof HTMLCanvasElement ? new T.CanvasTexture(source) : new T.Texture(source); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t; };

// A graphic turned the right way up and cut to its ink, with what is needed to choose a cloth it can be read on.
// One ink in place of a graphic's own colours, as a one-colour print: the darkest parts print solid and the lightest are left as cloth.
// A graphic of one flat tone prints solid throughout.
function oneInk(canvas, hex) {
  const x = canvas.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, canvas.width, canvas.height), d = im.data, [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  let lo = 255, hi = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { const l = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; if (l < lo) lo = l; if (l > hi) hi = l; }
  const span = hi - lo, flat = span < 60;
  for (let k = 0; k < d.length; k += 4) { if (!d[k + 3]) continue; const l = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; if (!flat) d[k + 3] = Math.round(d[k + 3] * Math.min(1, 1.12 * (1 - (l - lo) / span) ** .8)); d[k] = r; d[k + 1] = g; d[k + 2] = b; }
  x.putImageData(im, 0, 0);
}
export async function loadGraphic(id, size = 'thumb', tone = '') {
  const src = `/images/breakthyrule/graphics/${size}/${id}.webp`, tint = INKS[tone]?.[1], ready = await graphicOf(src, TURN[id] || 0, tint, LIMIT); // off the page's thread; the lines below are for browsers that cannot
  if (ready) return { id, canvas: ready.bitmap, get texture() { return this.map ||= texture(ready.bitmap); }, aspect: ready.aspect, ink: tint ? Uint8Array.from([1, 3, 5], i => parseInt(tint.slice(i, i + 2), 16)) : ready.ink };
  const image = await picture(src), turned = (TURN[id] || 0) * Math.PI / 180, flat = Math.abs(Math.sin(turned)) > .5;
  const w = image.naturalWidth, h = image.naturalHeight, whole = document.createElement('canvas'), W = whole.width = flat ? h : w, H = whole.height = flat ? w : h, x = whole.getContext('2d', { willReadFrequently: true });
  x.translate(W / 2, H / 2); x.rotate(turned); x.drawImage(image, -w / 2, -h / 2);
  const d = x.getImageData(0, 0, W, H).data, ink = []; let l = W, r = 0, t = H, b = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; if (d[k + 3] < 40) continue; l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); if (!((i + j * 3) % 7) && d[k + 3] > 128) ink.push([d[k], d[k + 1], d[k + 2]]); }
  if (r < l) throw new Error('Artwork is empty: ' + id);
  const c = document.createElement('canvas'); c.width = r - l + 1; c.height = b - t + 1; c.getContext('2d').drawImage(whole, -l, -t);
  const seen = INKS[tone] ? (oneInk(c, INKS[tone][1]), [[1, 3, 5].map(i => parseInt(INKS[tone][1].slice(i, i + 2), 16))]) : ink;
  return { id, canvas: c, get texture() { return this.map ||= texture(c); }, aspect: c.width / c.height, ink: seen };
}
// How much of a graphic stands out from a cloth of this colour, 0 to 1.
export function reads(ink, hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), light = (r, g, b) => r * .3 + g * .59 + b * .11, cloth = light(r, g, b);
  if (ink instanceof Uint8Array) { let seen = 0; for (let i = 0; i < ink.length; i += 3) { const step = Math.abs(light(ink[i], ink[i + 1], ink[i + 2]) - cloth); if (step > 102 || step > 30 && Math.hypot(ink[i] - r, ink[i + 1] - g, ink[i + 2] - b) > 210) seen++; } return seen / Math.max(1, ink.length / 3); }
  return ink.filter(p => { const step = Math.abs(light(...p) - cloth); return step > 102 || step > 30 && Math.hypot(p[0] - r, p[1] - g, p[2] - b) > 210; }).length / Math.max(1, ink.length);
}
// An FW27 garment as a piece like the gallery's (site/recreations.mjs: createWearer, standing), with this graphic on the front. Its cloth is the one
// of the shop's two, black or white, that the graphic reads best on.
// Front print area in pattern metres: top, width, height, horizontal centre.
// The lion crosses the pouch. Positive x is the wearer's left.
export function frontArea(kind, id) {
  if (kind === 'hoodie' && id === 'lion') return [.165, .40, .46, 0];
  if (kind === 'hoodie' && id === 'angel-patch') return [.205, .105, .105, .115];
  return [...CUT[kind].front, 0];
}
export async function fw27Piece(kind, id, size = 'full', ink = '') {
  const cut = CUT[kind], [art, body] = await Promise.all([loadGraphic(id, size, ink), measures(cut.body)]), [y, w, h, x] = frontArea(kind, id), k = Math.min(w / art.aspect, h), [top, tall] = cut.eye;
  const box = (wide, y, high, cx = 0) => [.5 + (cx - wide / 2) / body.w, y / body.h, .5 + (cx + wide / 2) / body.w, (y + high) / body.h], best = kind === 'crewneck' && id === 'spiritual-athlete' && !ink ? 'white' : reads(art.ink, '#151619') > reads(art.ink, '#eeeae0') ? 'black' : 'white';
  return { id: `fw27-${kind}-${id}${ink ? '-' + ink : ''}`, body: cut.body, cloth: best === 'black' ? '#151619' : '#eeeae0', best, tall: null, front: { art: art.canvas, box: box(k * art.aspect, y, k, x) }, back: { art: '/images/breakthyrule/eye-sun.webp', box: box(tall * 589 / 700, top, tall) }, photos: [] };
}
let eye = null; // one copy for the four cards
export async function prepareFeaturedGarment(kind) {
  const cut = CUT[kind], [piece, sun] = await Promise.all([changing(cut.body), eye ||= picture('/images/breakthyrule/eye-sun.webp').then(i => ({ map: texture(i), aspect: i.naturalWidth / i.naturalHeight }))]);
  const [top, tall] = cut.eye, wide = tall * sun.aspect; piece.print('back', sun.map, [-wide / 2, top, wide, tall]);
  return {
    model: piece.model,
    setColors: piece.dye,
    setGraphic(graphic) { const [y, w, h, x] = frontArea(kind, graphic.id), k = Math.min(w / graphic.aspect, h); piece.print('front', graphic.texture, [x - k * graphic.aspect / 2, y, k * graphic.aspect, k]); }
  };
}
