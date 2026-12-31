// Keep the catalogue's metal finishes and the independently dyed belt strap
// consistent across models, stills, films and product links.
import { STUDIO_PRODUCTS, METAL_COLORS, METAL_COLOR_ADD_CENTS } from '../labkit/product-options.mjs';
export { METAL_COLORS, METAL_COLOR_ADD_CENTS };
export const COLOURED = Object.keys(METAL_COLORS).filter(k => k !== 'silver');
export const isMetalColor = key => Object.hasOwn(METAL_COLORS, key) && key !== 'silver';
// Avoid repeats both across successive pieces and when a cached piece returns.
// Prefer bright finishes against the dark shelf. Silver and black remain
// available on the product page. Keep the buckle distinct from the leather.
const similar = {red:['#bd2847'],orange:['#a65a32'],yellow:['#e2c99e'],blue:['#4854bf'],violet:['#4854bf'],green:['#238768'],pink:['#e692bc','#bd2847']};
const straps = ['#151619','#e2c99e','#bd2847','#4854bf','#238768','#a65a32','#e692bc','#eeeae1'];
export function nextFinish(belt, previous, current, random = Math.random) {
  const pick = choices => choices[Math.floor(random() * choices.length)];
  const metal = pick(COLOURED.filter(k => k !== 'black' && k !== previous?.metal && k !== current?.metal));
  const strapColor = belt ? pick(straps.filter(c => !similar[metal]?.includes(c) && c !== previous?.strapColor && c !== current?.strapColor)) : undefined;
  return {metal, strapColor};
}
const chosen = new Map();
export function finishOf(id) {
  if (!chosen.has(id)) chosen.set(id, nextFinish(id.startsWith('belt-')));
  return chosen.get(id);
}
export function rotateFinish(id, previous) {
  const finish = nextFinish(id.startsWith('belt-'), previous, chosen.get(id));
  chosen.set(id, finish);
  return finish;
}
export function finishLink(href, {metal, strapColor}) {
  const url = new URL(href, location.href);
  url.searchParams.set('metal', metal);
  if (strapColor) url.searchParams.set('strapColor', strapColor.slice(1));
  return url.pathname + url.search + url.hash;
}
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
export function metalFilter(key) {
  if (!isMetalColor(key) || typeof document === 'undefined') return '';
  const id = 'btr-metal-' + key;
  if (!document.getElementById(id)) {
    let svg = document.getElementById('btr-metal-filters');
    if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'btr-metal-filters'; svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none'; document.body.append(svg); }
    const [r, g, b] = rgb(METAL_COLORS[key].hex), dark = key === 'black', gain = dark ? 1.65 : 1.35, lift = dark ? .12 : .04, row = c => [.3, .59, .11].map(l => (l * c * gain).toFixed(4)).join(' ') + ' 0 ' + (c * lift).toFixed(4);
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

export function tintPreview(root, {metal, strapColor}) {
  tintMetal(null, root, metal, ['BTR_Strap']);
  if (strapColor) root?.traverse(o => {
    if (o.name === 'BTR_Strap') for (const material of [].concat(o.material)) {
      shadeStrap(material);
      material.color.set(strapColor);
    }
  });
}

// The still encodes the lit metal and strap in separate channels. Reuse one
// matrix per image even when the native colour picker sends continuous input.
let serial = 0;
const matrices = new WeakMap();
export function paintBelt(image, id, {metal, strapColor}) {
  if (!image) return;
  let matrix = matrices.get(image);
  if (!matrix) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
    svg.setAttribute('aria-hidden','true');
    const key = 'btr-belt-' + ++serial;
    svg.innerHTML = `<filter id="${key}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix"/></filter>`;
    document.body.append(svg);
    matrix = svg.querySelector('feColorMatrix');
    matrices.set(image, matrix);
    image.style.filter = 'url(#' + key + ')';
  }
  const hardware = rgb(METAL_COLORS[metal]?.hex || '#f1f4fa'), leather = rgb(strapColor);
  matrix.setAttribute('values', hardware.map((c,i) => [c*1.45,leather[i]*1.4,0,0,0].join(' ')).join(' ') + ' 0 0 0 1 0');
  const src = '/btr-belts/colors/' + encodeURIComponent(id) + '.png';
  if (image.getAttribute('src') !== src) image.src = src;
}

export function paintCard(card, id, finish) {
  const product = STUDIO_PRODUCTS[id];
  if (!product) return;
  for (const link of card.querySelectorAll('a[href*="item="]')) link.href = finishLink(link.href, finish);
  const price = card.querySelector('.accessory-price');
  if (price) price.textContent = price.textContent.replace(/\$[0-9,]+/, () => '$' + ((product.priceCents + METAL_COLOR_ADD_CENTS)/100).toLocaleString('en-US'));
  if (finish.strapColor) {
    const image = card.querySelector('img');
    paintBelt(image, id, finish);
    if (image) image.alt = product.name + ', ' + METAL_COLORS[finish.metal].name + ' buckle and ' + finish.strapColor + ' strap';
  } else paint(card.querySelector('transparent-spin'), finish.metal);
}

// The reflection rig is exposed for silver. Keep the dyed strap close to its
// sRGB swatch, with soft directional shading even at the darkest settings.
export function shadeStrap(material) {
  if (material.userData.btrStrap) return;
  material.userData.btrStrap = true;
  material.toneMapped = false;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float facing = dot(normal, normalize(vec3(-0.32, 0.58, 0.75)));
      outgoingLight = diffuseColor.rgb * (0.74 + 0.30 * facing) + reflectedLight.directSpecular * 0.12;
      #include <opaque_fragment>`);
  };
  material.needsUpdate = true;
}

// Transition only the materials on the displayed model. Cached meshes and
// fast reversals start from the color actually on screen.
const transitions = new WeakMap();
export function changeFinish(root, finish, animate = true) {
  if (!root) return;
  const pending = transitions.get(root);
  if (pending) cancelAnimationFrame(pending);
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    tintPreview(root,finish);
    return;
  }
  const start = new Map();
  root.traverse(o => {
    if (o.isMesh) for (const m of [].concat(o.material)) if (m?.color) start.set(m.color,m.color.clone());
  });
  tintPreview(root,finish);
  const values = Array.from(start,([color,from])=>[color,from,color.clone()]);
  const begin = performance.now();
  function tick(now) {
    const t = Math.min(1,Math.max(0,(now-begin)/420));
    for(const [color,from,to] of values)color.lerpColors(from,to,t*t*(3-2*t));
    if (t < 1) transitions.set(root,requestAnimationFrame(tick));
    else transitions.delete(root);
  }
  tick(begin);
}
