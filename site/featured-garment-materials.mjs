// What the four FW27 cards on the products page print on their garments (site/featured-garments.mjs): a graphic from the archive on the
// front, and the eye sun on every back.
import { changing, measures } from '/site/recreations.mjs?v=11';

// Our own bodies (models/gallery/) and where the prints go, in metres on the flat pattern: the front's top edge and the most room it may
// take, and the eye sun's top edge and height (on the hoodie below the lying hood).
const CUT = {
  tee: { body: 'tee', front: [.135, .34, .36], eye: [.115, .47] },
  hoodie: { body: 'hood', front: [.125, .30, .26], eye: [.255, .37] },
  crewneck: { body: 'crew', front: [.14, .33, .33], eye: [.115, .45] },
  polo: { body: 'polo', front: [.25, .33, .33], eye: [.125, .46] } // below the placket, and below the collar behind
};
// Artwork kept lying on its side in the archive, and how far to turn it (degrees) so it can be read.
import { FW27_TURN as TURN } from '/labkit/fw27.mjs';
const picture = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error('Artwork could not load: ' + src)); i.src = src; });
const texture = source => { const T = window.THREE, t = source instanceof HTMLCanvasElement ? new T.CanvasTexture(source) : new T.Texture(source); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t; };

// A graphic turned the right way up and cut to its ink, with what is needed to choose a cloth it can be read on.
export async function loadGraphic(id, size = 'thumb') {
  const image = await picture(`/images/breakthyrule/graphics/${size}/${id}.webp`), turned = (TURN[id] || 0) * Math.PI / 180, flat = Math.abs(Math.sin(turned)) > .5;
  const w = image.naturalWidth, h = image.naturalHeight, whole = document.createElement('canvas'), W = whole.width = flat ? h : w, H = whole.height = flat ? w : h, x = whole.getContext('2d', { willReadFrequently: true });
  x.translate(W / 2, H / 2); x.rotate(turned); x.drawImage(image, -w / 2, -h / 2);
  const d = x.getImageData(0, 0, W, H).data, ink = []; let l = W, r = 0, t = H, b = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; if (d[k + 3] < 40) continue; l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); if (!((i + j * 3) % 7) && d[k + 3] > 128) ink.push([d[k], d[k + 1], d[k + 2]]); }
  if (r < l) throw new Error('Artwork is empty: ' + id);
  const c = document.createElement('canvas'); c.width = r - l + 1; c.height = b - t + 1; c.getContext('2d').drawImage(whole, -l, -t);
  return { id, canvas: c, get texture() { return this.map ||= texture(c); }, aspect: c.width / c.height, ink };
}
// How much of a graphic stands out from a cloth of this colour, 0 to 1.
export function reads(ink, hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), light = (r, g, b) => r * .3 + g * .59 + b * .11, cloth = light(r, g, b);
  return ink.filter(p => { const step = Math.abs(light(...p) - cloth); return step > 102 || step > 30 && Math.hypot(p[0] - r, p[1] - g, p[2] - b) > 210; }).length / Math.max(1, ink.length);
}
// An FW27 garment as a piece like the gallery's (site/recreations.mjs: createWearer, standing), with this graphic on the front. Its cloth is the one
// of the shop's two, black or white, that the graphic reads best on.
export async function fw27Piece(kind, id, size = 'full') {
  const cut = CUT[kind], [art, body] = await Promise.all([loadGraphic(id, size), measures(cut.body)]), [y, w, h] = cut.front, k = Math.min(w / art.aspect, h), [top, tall] = cut.eye;
  const box = (wide, y, high) => [.5 - wide / 2 / body.w, y / body.h, .5 + wide / 2 / body.w, (y + high) / body.h], best = reads(art.ink, '#151619') > reads(art.ink, '#eeeae0') ? 'black' : 'white';
  return { id: `fw27-${kind}-${id}`, body: cut.body, cloth: best === 'black' ? '#151619' : '#eeeae0', best, tall: null, front: { art: art.canvas, box: box(k * art.aspect, y, k) }, back: { art: '/images/breakthyrule/eye-sun.webp', box: box(tall * 589 / 700, top, tall) }, photos: [] };
}
let eye = null; // one copy for the four cards
export async function prepareFeaturedGarment(kind) {
  const cut = CUT[kind], [piece, sun] = await Promise.all([changing(cut.body), eye ||= picture('/images/breakthyrule/eye-sun.webp').then(i => ({ map: texture(i), aspect: i.naturalWidth / i.naturalHeight }))]);
  const [top, tall] = cut.eye, wide = tall * sun.aspect; piece.print('back', sun.map, [-wide / 2, top, wide, tall]);
  return {
    model: piece.model,
    setColors: piece.dye,
    setGraphic(graphic) { const [y, w, h] = cut.front, k = Math.min(w / graphic.aspect, h); piece.print('front', graphic.texture, [-k * graphic.aspect / 2, y, k * graphic.aspect, k]); }
  };
}
