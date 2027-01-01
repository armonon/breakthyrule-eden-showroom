// Gallery garments remade in 3D. The bodies are our own: real patterns hung on an unseen mannequin with cloth physics
// (tools/site/garment-bodies/), whose texture coordinates are the flat pattern itself, so a print measured on a photo of the
// piece lying flat (tools/site/build-recreations.py) lies on the cloth where it is on the real one and follows its folds.
// Used by the gallery (site/gallery-3d.mjs), the product pages (site/product.js: `remade` in garment-catalog.js), site/product-portals.mjs and Eden (collection.js).
import { bitmapOf, LIMIT } from './pictures.mjs?v=1';
const V = '9', json = src => fetch(src).then(r => { if (!r.ok) throw new Error('Could not load ' + src); return r.json(); });
const once = make => { let p = null; return () => p ||= make().catch(e => { p = null; throw e; }); };
export const recreations = once(() => json('/site/data/recreations.json?v=' + V).then(d => d.items));
const bodies = once(() => json('/site/data/gallery-bodies.json?v=' + V));
export const LOOK = { spin: .35, exposure: 1.26, trueColour: true, studio: true }; // site/product.js has the same numbers, as its viewer is made before this file has come

const dressed = (image, colour, repeat) => { const T = window.THREE, t = new T.Texture(image); if (colour) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t; };
const isBitmap = x => typeof ImageBitmap === 'function' && x instanceof ImageBitmap;
// Unpacked off the page's thread (site/pictures.mjs); an <img> is the way for browsers that cannot, and there the page waits while it is unpacked.
const picture = async (src, colour, repeat) => { if (isBitmap(src)) return dressed(src, colour, repeat); const ready = typeof src === 'string' && await bitmapOf(src, LIMIT); return ready ? dressed(ready, colour, repeat) : slowPicture(src, colour, repeat); };
const slowPicture = (src, colour, repeat) => new Promise((ok, no) => { const T = window.THREE;
  if (src instanceof HTMLCanvasElement) { const t = new T.CanvasTexture(src); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return ok(t); } // a print drawn here (the FW27 fronts)
  const i = new Image(); i.decoding = 'async';
  i.onload = () => { const t = new T.Texture(i); if (colour) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; ok(t); };
  i.onerror = () => no(new Error('Could not load ' + src)); i.src = src; });

const VERT = '#include <begin_vertex>\n  vOpen = _open; vFlat = uv;';
const HEAD = `varying float vOpen; varying vec2 vFlat;
uniform sampler2D uWeave, uCrease, uFront, uBack; uniform vec4 uFrontBox, uBackBox; uniform vec3 uSheet, uKnit; uniform vec2 uOn; uniform float uLong; uniform vec4 uSheer; // the real piece's cloth, and how far its colour is taken out of the ink
const float WAFFLE = .0066; vec2 place; float inkOn = 0., waffle = 0.;
vec4 printAt(sampler2D art, vec4 box) { vec2 q = (place - box.xy) / box.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec4(0.); return texture2D(art, q); }`;
const COLOUR = `
  { bool back = vFlat.y > .5; vec2 q = vec2(vFlat.x, back ? vFlat.y * 2. - 1. : vFlat.y * 2.);
    place = vec2(q.x * 2. * uSheet.x - uSheet.x, q.y * uSheet.y - uSheet.z); // metres on the flat pattern: right of the middle, down from the shoulder
    vec4 ink = back ? (uOn.y > .5 ? printAt(uBack, uBackBox) : vec4(0.)) : (uOn.x > .5 ? printAt(uFront, uFrontBox) : vec4(0.));
    if (!back && uSheer.w > .5) { float through = clamp(dot(ink.rgb, uSheer.rgb) / dot(uSheer.rgb, uSheer.rgb), 0., 1.05); vec3 other = ink.rgb - uSheer.rgb * through; ink.rgb = mix(diffuse * through, ink.rgb, smoothstep(.28, .5, length(other) / (length(ink.rgb) + .03))); } // an ink of its own colour stays as it is
    float yarn = texture2D(uWeave, place * vec2(1., uLong) / .032).b;
    diffuseColor.rgb *= .80 + .32 * yarn;
    if (uKnit.z > 0.) { vec2 w = place / WAFFLE, c = abs(fract(w) - .5) * 2.; float pit = (1. - smoothstep(.35, .95, max(c.x, c.y))) * clamp(1.5 - 2.2 * max(fwidth(w.x), fwidth(w.y)), 0., 1.); waffle = pit * uKnit.z; diffuseColor.rgb *= 1. - .17 * waffle * (1. - .5 * ink.a) + .035 * uKnit.z; } // a thermal's waffle knit: small square pits between raised ribs, fading where a cell is under two pixels
    inkOn = gl_FrontFacing ? ink.a : ink.a * .12; // the inside shows only a ghost of the print
    diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb * (.88 + .19 * yarn), inkOn);
    vec3 sewn = texture2D(normalMap, vFlat).rgb; diffuseColor.rgb *= mix(1., .55, 1. - sewn.b);
  }`;
const RELIEF = `
  { vec3 bump = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.; bump.xy *= normalScale;
    vec2 at = place * vec2(1., uLong); vec2 knit = texture2D(uWeave, at / .032).xy * 2. - 1.; vec2 fold = texture2D(uCrease, at / .40).xy * 2. - 1.; vec2 fold2 = texture2D(uCrease, at.yx / .71 + .37).xy * 2. - 1.;
    vec2 more = knit * uKnit.x * (1. - .45 * inkOn) + (fold + fold2 * .8) * uKnit.y; bump.xy += more * vec2(1., -1.);
    if (uKnit.z > 0.) { vec2 w = place / WAFFLE, c = fract(w) - .5, wall = smoothstep(.17, .47, abs(c)) * sign(c); float keep = clamp(1.5 - 2.2 * max(fwidth(w.x), fwidth(w.y)), 0., 1.); bump.xy += wall * vec2(1., -1.) * .26 * uKnit.z * keep * (1. - .55 * inkOn); }
    bump.z = max(.3, bump.z);
    normal = normalize(tbn * normalize(bump)); }`;
const SHADE = `
  { float open = clamp(vOpen, 0., 1.); if (!gl_FrontFacing) open = mix(.10 + open * .34, .46, smoothstep(.0, -.08, place.y)); /* inside the body it is dim; a hood's lining lies open */  vec3 a = diffuseColor.rgb; float o = open * open * .55 + open * .45;
    vec3 soft = max(vec3(o), ((a * 2.0404 - .3324) * o + (-a * 4.7951 + .6417)) * o * o + (a * 2.7552 + .6903) * o * o * o); // light that bounces in a fold takes the cloth's colour
    reflectedLight.indirectDiffuse *= min(vec3(1.), mix(vec3(o), soft, .6)); reflectedLight.directDiffuse *= mix(1., open, gl_FrontFacing ? .35 : .8);
    #ifdef USE_SHEEN
      sheenSpecularIndirect *= o; sheenSpecularDirect *= open;
    #endif
  }`;

function clothMaterial(body, parts) {
  const T = window.THREE, m = new T.MeshPhysicalMaterial({ roughness: .92, metalness: 0, side: T.DoubleSide, specularIntensity: .28, sheen: 1, sheenRoughness: .55, normalMap: parts.sewing, normalScale: new T.Vector2(.9, -.9) });
  const u = m.userData.u = { uWeave: { value: parts.weave }, uCrease: { value: parts.crease }, uFront: { value: null }, uBack: { value: null }, uFrontBox: { value: new T.Vector4() }, uBackBox: { value: new T.Vector4() }, uOn: { value: new T.Vector2() },
    uSheet: { value: new T.Vector3(body.half, body.tall, body.high) }, uKnit: { value: new T.Vector3(body.ribbed ? .12 : .34, body.thick ? .11 : .14, body.waffle ? 1 : 0) }, uLong: { value: 1 }, uSheer: { value: new T.Vector4() } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float _open; varying float vOpen; varying vec2 vFlat;\n' + s.vertexShader.replace('#include <begin_vertex>', VERT);
    s.fragmentShader = HEAD + '\n' + s.fragmentShader.replace('#include <map_fragment>', COLOUR).replace('#include <normal_fragment_maps>', RELIEF).replace('#include <aomap_fragment>', SHADE); };
  m.customProgramCacheKey = () => 'btr-cloth-4'; return m;
}

// The pictures a piece needs: its own prints, and those every piece on this body shares. keep() decides what is shared: a viewer keeps the common ones.
async function pictures(piece, body, keep) {
  const [front, back, weave, crease, sewing] = await Promise.all([piece.front && picture(piece.front.art, true), piece.back && picture(piece.back.art, true),
    keep('weave', () => picture('/models/gallery/weave.webp?v=' + V, false, true)), keep('crease', () => picture('/models/gallery/crease.webp?v=' + V, false, true)), keep(body.sewing, () => picture(body.sewing + '?v=' + V))]);
  return { front, back, weave, crease, sewing };
}
const meshOf = model => { let mesh = null; model.traverse(n => { if (n.isMesh) mesh = n; }); return mesh; };
// The real piece's proportions: the body a little longer or shorter for its width.
const longer = (piece, body) => piece.tall ? Math.min(1.12, Math.max(.88, piece.tall / (body.h / body.w))) : 1;
// The cloth's colour for a choice in the shop: white or black is the photographed cloth when the real piece is white or black.
export function clothFor(piece, choice, custom) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(piece.cloth.slice(i, i + 2), 16)), grey = Math.max(r, g, b) - Math.min(r, g, b) < 34, light = (r + g + b) / 3;
  if (choice === 'white') return grey && light > 195 ? piece.cloth : '#eeeae0';
  if (choice === 'black') return grey && light < 60 ? piece.cloth : '#151619';
  return choice === 'random' ? '#a6a28f' : choice === 'custom' && /^#[0-9a-f]{6}$/i.test(custom) ? custom : piece.cloth;
}
// Which picture of a print this cloth takes: the photographed one, or on dark cloth (and strong colours, unless the print is black line work)
// the one with white laid under it (tools/site/build-dark-prints.py), so faces stay light and black letters can be read.
export function printFor(piece, side, hex) {
  const print = piece[side]; if (!print?.dark && !print?.light || hex === piece.cloth) return print || null;
  const [r, g, b] = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return (r * .3 + g * .59 + b * .11 < (print.sheer ? .16 : .34) ? print.dark : print.light) || print; // light: an eye sun drawn for dark cloth, on a light one
}
const boxOf = (b, body) => new window.THREE.Vector4((b[0] - .5) * body.w, b[1] * body.h, (b[2] - b[0]) * body.w, (b[3] - b[1]) * body.h);
function colour(m, hex) {
  const T = window.THREE, cloth = new T.Color(hex);
  for (const c of ['r', 'g', 'b']) cloth[c] = .012 + cloth[c] * .988; m.color.copy(cloth); // no cloth is blacker than its own fluff
  const l = cloth.r * .3 + cloth.g * .59 + cloth.b * .11; m.sheenColor.copy(cloth).lerp(new T.Color(1, 1, 1), .25).multiplyScalar(.10 + .10 * (1 - Math.min(1, l * 4)));
}
function dye(mesh, piece, body, { front, back }) {
  const m = mesh.material, u = m.userData.u, box = b => boxOf(b, body);
  colour(m, piece.cloth); u.uSheer.value.w = 0;
  u.uLong.value = longer(piece, body); u.uFront.value = front || null; u.uBack.value = back || null; u.uOn.value.set(front ? 1 : 0, back ? 1 : 0); if (front) u.uFrontBox.value.copy(box(piece.front.box)); if (back) u.uBackBox.value.copy(box(piece.back.box));
}

// One piece on its own, for a scene that is not a viewer (the products page's Garment Lab icon).
export async function garment(id, kind) {
  const found = (await recreations()).find(i => i.id === id); if (!found) throw new Error('No piece ' + id); return standing(await version(found, kind));
}
export async function standing(piece) {
  const body = (await bodies())[piece.body]; if (!body) throw new Error('No body ' + piece.body);
  const own = (key, make) => make(), [gltf, parts] = await Promise.all([window.showroomAssets.model(body.url + '?v=' + V), pictures(piece, body, own)]);
  const mesh = meshOf(gltf.scene); mesh.material.dispose(); mesh.material = clothMaterial(body, parts); dye(mesh, piece, body, parts); gltf.scene.scale.y *= longer(piece, body); gltf.scene.userData.backFirst = !piece.front; gltf.scene.userData.maps = Object.values(parts).filter(Boolean); return gltf.scene;
}

// A piece to hang in Eden (its rack, the hidden garments: window.edenGarment in collection.js). A whole rack is up at once, so pieces of one
// shape share one mesh and its sewing, and the pictures are decoded off the page's thread, no larger than `size`.
const hung = {}, share = (key, make) => hung[key] ||= make().catch(e => { delete hung[key]; throw e; });
async function small(src, size, colour, repeat) {
  const ready = await bitmapOf(src, size); if (ready) { const t = dressed(ready, colour, repeat); t.anisotropy = 4; return t; }
  if (typeof createImageBitmap !== 'function') return picture(src, colour, repeat);
  const T = window.THREE, r = await fetch(src); if (!r.ok) throw new Error('Could not load ' + src);
  const how = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let i = await createImageBitmap(await r.blob(), how); const k = size / Math.max(i.width, i.height);
  if (k < 1) { const whole = i; i = await createImageBitmap(whole, { ...how, resizeWidth: Math.max(1, Math.round(i.width * k)), resizeHeight: Math.max(1, Math.round(i.height * k)), resizeQuality: 'high' }); whole.close(); }
  const t = new T.Texture(i); if (colour) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// lite: the lighter copies of the bodies (models/gallery/lite/, tools/site/build-lite-bodies.mjs), for garments shown small.
export async function hanging(id, size = 1024, lite = false) {
  const T = window.THREE, [items, list] = await Promise.all([recreations(), bodies()]), piece = items.find(i => i.id === id), body = piece && list[piece.body]; if (!body) throw new Error('No piece ' + id);
  const at = name => (lite ? name.replace(/^(\/models\/gallery\/)(?!weave|crease)/, '$1lite/') : name) + '?v=' + V, map = (src, repeat) => share(at(src) + size, () => small(at(src), size, false, repeat));
  const [shape, front, back, weave, crease, sewing] = await Promise.all([share(at(body.url), () => window.showroomAssets.model(at(body.url), lite ? { priority: 'low' } : undefined).then(g => meshOf(g.scene))),
    piece.front && small(piece.front.art, size, true), piece.back && small(piece.back.art, size, true), map('/models/gallery/weave.webp', true), map('/models/gallery/crease.webp', true), map(body.sewing)]);
  const mesh = new T.Mesh(shape.geometry, clothMaterial(body, { weave, crease, sewing })), root = new T.Group(); mesh.position.copy(shape.position); mesh.quaternion.copy(shape.quaternion); mesh.scale.copy(shape.scale);
  dye(mesh, piece, body, { front, back }); root.add(mesh); root.scale.y = longer(piece, body); root.userData.backFirst = !piece.front; root.userData.maps = [front, back, weave, crease, sewing].filter(Boolean); return root;
}

// The same garment with nothing printed on it, for the visitor's own graphics (site/garment-print.mjs prints on it). A hood lies down, off the print.
export const plain = piece => ({ ...piece, body: piece.body === 'hood-up' ? 'hood' : piece.body, front: null, back: null });

// The same design on another garment (the shop's tee, hoodie and crewneck versions of every piece): its prints lie on that body's chest and back
// in the same share of the trunk. A piece that already is that garment is returned as it is.
// The eye sun on a piece whose photographs show no back (tools/site/build-eye-backs.py) lies where each body has room for it, below a hood.
const EYE = { tee: [0.1372, 0.1544, 0.8628, 0.7852], hood: [0.2448, 0.3542, 0.7552, 0.8681], crew: [0.1845, 0.1643, 0.8155, 0.8071] };
const FAMILY = { tee: 'tee', 'tee-boxy': 'tee', hood: 'hoodie', 'hood-up': 'hoodie', crew: 'crewneck' }, BODY = { tee: 'tee', hoodie: 'hood', crewneck: 'crew' };
export const familyOf = piece => FAMILY[piece.body] || null;
// A print keeps its own proportions and its share of the trunk's width, made smaller where it would not fit: on a hoodie's front it stays above the pocket.
// Where a print may lie on a garment it was not made for, as shares of the trunk: clear of the collar in front, of the lying hood behind, of the pocket, the ribbed hem, and of the side seams.
const FOOT = { front: { tee: .95, crew: .88, hood: .53 }, back: { tee: .95, crew: .88, hood: .88 } }, CLEAR = { front: { tee: .13, crew: .13, hood: .14 }, back: { tee: .05, crew: .05, hood: .36 } }, WIDE = { tee: .74, crew: .84, hood: .84 }; // a tee's sleeves hide the sides of its chest
function refit(print, from, to, bottom, head, wide) {
  if (!print?.box) return print; const [x0, y0, x1, y1] = print.box, across = (x1 - x0) * from.w, high = (y1 - y0) * from.h;
  const k = Math.min(to.w / from.w, wide * to.w / across, (bottom - head) * to.h / high), w = across * k / to.w, h = high * k / to.h;
  const top = Math.max(head, Math.min(y0, bottom - h)), mid = Math.min(Math.max((x0 + x1) / 2, (1 - wide) / 2 + w / 2), (1 + wide) / 2 - w / 2);
  return eyeOn(print, [mid - w / 2, top, mid + w / 2, top + h]);
}
const eyeOn = (back, box) => ({ ...back, box, ...(back.dark && { dark: { ...back.dark, box } }), ...(back.light && { light: { ...back.light, box } }) });
export async function version(piece, kind) {
  if (!BODY[kind] || FAMILY[piece.body] === kind) return piece; const list = await bodies(), from = list[piece.body], to = list[BODY[kind]];
  return { ...piece, body: BODY[kind], tall: null, versionOf: piece.id, front: piece.front && refit(piece.front, from, to, FOOT.front[BODY[kind]], CLEAR.front[BODY[kind]], WIDE[BODY[kind]]), back: piece.back?.eye ? eyeOn(piece.back, EYE[BODY[kind]]) : piece.back && refit(piece.back, from, to, FOOT.back[BODY[kind]], CLEAR.back[BODY[kind]], WIDE[BODY[kind]]) };
}
// One of our bodies as an undyed blank, for the Garment Lab.
export const measures = async body => (await bodies())[body];
export const blank = async body => { const b = (await bodies())[body]; if (!b) throw new Error('No body ' + body); return { id: 'blank-' + body, body, cloth: '#e6e1d5', tall: b.h / b.w, front: null, back: null, photos: [] }; };

// One of our bodies for a scene that is not a viewer, whose cloth turns from one colour to the next from the hem up and whose prints can be
// changed (the FW27 cards on the products page). Boxes are metres on the flat pattern: left edge from the middle, top down from the shoulder, width, height.
export async function changing(name) {
  const T = window.THREE, body = (await bodies())[name]; if (!body) throw new Error('No body ' + name);
  const [gltf, parts] = await Promise.all([window.showroomAssets.model(body.url + '?v=' + V), pictures({}, body, (key, make) => make())]), mesh = meshOf(gltf.scene), m = clothMaterial(body, parts), u = m.userData.u, sewn = m.onBeforeCompile;
  const dye = { uFrom: { value: new T.Color() }, uTo: { value: new T.Color() }, uTurned: { value: 1 } };
  m.onBeforeCompile = s => { sewn(s); Object.assign(s.uniforms, dye);
    s.fragmentShader = 'uniform vec3 uFrom, uTo; uniform float uTurned;\n' + s.fragmentShader.replace('vec4 ink = back', 'diffuseColor.rgb = mix(uFrom, uTo, smoothstep(-.18, .18, uTurned * 1.4 - .2 - (1. - clamp(place.y / uSheet.y, 0., 1.))) ); vec4 ink = back'); };
  m.customProgramCacheKey = () => 'btr-cloth-3-turning'; mesh.material.dispose(); mesh.material = m; mesh.castShadow = mesh.receiveShadow = true;
  return { model: gltf.scene,
    print(side, art, box) { u[side === 'front' ? 'uFront' : 'uBack'].value = art; u.uOn.value[side === 'front' ? 'x' : 'y'] = art ? 1 : 0; if (art) u[side === 'front' ? 'uFrontBox' : 'uBackBox'].value.set(...box); },
    dye(from, to, turned = 1) { dye.uFrom.value.copy(from); dye.uTo.value.copy(to); dye.uTurned.value = Math.max(0, Math.min(1, turned)); m.sheenColor.copy(to).lerp(new T.Color(1, 1, 1), .25).multiplyScalar(.13); } };
}

// One wearer per viewer. show(piece) resolves true once the garment stands there, false when a newer one took over.
export function createWearer(viewer) {
  let token = 0, prints = [], size = null, worn = null; const kept = {}, keep = (key, make) => kept[key] ||= make().catch(e => { delete kept[key]; throw e; });
  async function show(piece) {
    const my = ++token, T = window.THREE, body = (await bodies())[piece.body]; if (!body) throw new Error('No body ' + piece.body);
    const loading = viewer.preload(body.url + '?v=' + V); loading.catch(() => {}); // the body and its pictures come together
    const parts = await pictures(piece, body, keep), mine = [parts.front, parts.back].filter(Boolean), drop = () => { for (const t of mine) t.dispose(); return false; };
    if (my !== token) return drop();
    // Everything the garment needs is on the graphics chip before it is shown, a picture a frame, so the one turning meanwhile never stops.
    await viewer.upload?.(Object.values(parts).filter(Boolean)); if (my !== token) return drop();
    const cloth = (root, mesh) => { if (mesh.material.userData.u && !mesh.material.userData.decal) return; mesh.material.dispose(); root.userData.trunk = body.w; mesh.userData.decalHook = false; mesh.material = clothMaterial(body, parts); mesh.castShadow = mesh.receiveShadow = true; };
    const next = viewer.upload && await loading; if (my !== token) return drop(); if (next && next !== viewer.model()) cloth(next, meshOf(next)); // dressed first, so its own shader is the one made ready
    if (!await viewer.load(body.url + '?v=' + V) || my !== token) return drop();
    const model = viewer.model(), mesh = meshOf(model); cloth(model, mesh);
    const k = longer(piece, body); model.userData.plain ??= model.scale.x; const s = model.userData.plain; model.scale.set(s, s * k, s);
    model.rotation.set(0, 0, 0); model.updateMatrixWorld(true); const high = new T.Box3().setFromObject(model).getSize(new T.Vector3()); const fit = Math.min(1, 1.8 / high.y); model.scale.multiplyScalar(fit); size = high.multiplyScalar(fit);
    dye(mesh, piece, body, parts); worn = { mesh, piece, body, own: { front: parts.front, back: parts.back }, dark: {} };
    for (const t of prints) t.dispose(); prints = mine; viewer.stand(); viewer.redraw(); return true;
  }
  // Fetch a piece's body and cloth ahead of time, so show() is quick.
  async function preload(piece) { const body = (await bodies())[piece.body]; await Promise.all([viewer.preload(body.url + '?v=' + V), pictures(plain(piece), body, keep)]); }
  function tint(choice, custom) { if (!worn) return; const w = worn, { piece, mesh } = w, m = mesh.material, u = m.userData.u, hex = clothFor(piece, choice, custom), was = new window.THREE.Color(piece.cloth);
    w.hex = hex; colour(m, hex);
    const lay = (side, print, art) => { u[side === 'front' ? 'uFront' : 'uBack'].value = art; u[side === 'front' ? 'uFrontBox' : 'uBackBox'].value.copy(boxOf(print.box, w.body)); if (side === 'front') u.uSheer.value.set(was.r, was.g, was.b, print.sheer && hex !== piece.cloth ? 1 : 0); };
    for (const side of ['front', 'back']) { const print = printFor(piece, side, hex); if (!print) continue;
      if (print === piece[side]) { lay(side, print, w.own[side]); continue; }
      const job = w.dark[side] ||= picture(print.art, true).then(t => { if (worn !== w) { t.dispose(); return null; } prints.push(t); return t; }).catch(() => { w.dark[side] = null; return null; });
      job.then(t => { if (t && worn === w && w.hex === hex) { lay(side, print, t); viewer.redraw(); } }); }
    viewer.redraw(); }
  // How far to zoom in so the whole piece fills a stage of this shape (the viewer's camera: 30 degrees, 4.4 m away or further on narrow screens).
  // foot: pixels at the bottom that something else covers.
  function zoom(w, h, foot = 0) { if (!size) return 1.25; const tall = Math.max(2.358, 1.833 * h / w); return Math.min(tall * (1 - foot / h) * .84 / (size.y * 1.05), tall * w / h * .90 / (size.x * 1.03)); }
  // As large as its still on the wall of shirts (tools/site/build-remade-stills.cjs): 97% of the stage, whichever way it meets first.
  function fill(w, h) { if (!size) return 1.25; const tall = Math.max(2.358, 1.833 * h / w); return Math.min(tall * .955 / size.y, tall * w / h * .952 / size.x); }
  return { show, preload, tint, zoom, fill, stop() { token++; } };
}
