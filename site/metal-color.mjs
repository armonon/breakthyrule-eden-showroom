// Belts and necklaces in one solid colour. Everywhere a silver piece is shown as a picture, a film or a finished 3D canvas, the colour is
// laid on by an SVG filter (the piece's own light and shade times the colour), so no second set of pictures is needed; a 3D model that
// has parts to leave alone (a belt's strap on its product page) is tinted through its materials by tintMetal.
import { METAL_COLORS, METAL_COLOR_ADD_CENTS } from '/labkit/product-options.mjs';
export { METAL_COLORS, METAL_COLOR_ADD_CENTS };
export const COLOURED = Object.keys(METAL_COLORS).filter(k => k !== 'silver');
export const isMetalColor = key => Object.hasOwn(METAL_COLORS, key) && key !== 'silver';
// Previews are mostly silver: three in four, the rest a colour picked at random (owner's choice).
export const pickMetal = (random = Math.random) => random() < .75 ? 'silver' : COLOURED[Math.floor(random() * COLOURED.length)];
const chosen = new Map();
// One answer per piece for a visit to a page, so a small picture and its large preview agree.
export function metalOf(id) { if (!chosen.has(id)) chosen.set(id, pickMetal()); return chosen.get(id); }
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
export function metalFilter(key) {
  if (!isMetalColor(key) || typeof document === 'undefined') return '';
  const id = 'btr-metal-' + key;
  if (!document.getElementById(id)) {
    let svg = document.getElementById('btr-metal-filters');
    if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'btr-metal-filters'; svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none'; document.body.append(svg); }
    const [r, g, b] = rgb(METAL_COLORS[key].hex), dark = key === 'black', gain = dark ? .55 : 1.35, lift = dark ? 0 : .04, row = c => [.3, .59, .11].map(l => (l * c * gain).toFixed(4)).join(' ') + ' 0 ' + (c * lift).toFixed(4);
    svg.insertAdjacentHTML('beforeend', `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="${row(r)} ${row(g)} ${row(b)} 0 0 0 1 0"/></filter>`);
  }
  return 'url(#' + id + ')';
}
export function paint(element, key) { if (element) element.style.filter = metalFilter(key); }
// 3D: every material but those of the meshes named in `leave` takes the colour; silver puts the first colours back.
export function tintMetal(T, root, key, leave = []) {
  root?.traverse(o => {
    if (!o.isMesh || leave.includes(o.name)) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m?.color) continue; m.userData.btrSilver ??= m.color.clone();
      if (isMetalColor(key)) m.color.set(METAL_COLORS[key].hex); else m.color.copy(m.userData.btrSilver);
    }
  });
}
