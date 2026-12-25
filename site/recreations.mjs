// Gallery garments remade in 3D. The bodies are our own: real patterns hung on an unseen mannequin with cloth physics
// (tools/site/garment-bodies/), whose texture coordinates are the flat pattern itself, so a print measured on a photo of the
// piece lying flat (tools/site/build-recreations.py) lies on the cloth where it is on the real one and follows its folds.
const V = '2', json = src => fetch(src).then(r => { if (!r.ok) throw new Error('Could not load ' + src); return r.json(); });
const once = make => { let p = null; return () => p ||= make().catch(e => { p = null; throw e; }); };
export const recreations = once(() => json('/site/data/recreations.json?v=' + V).then(d => d.items));
const bodies = once(() => json('/site/data/gallery-bodies.json?v=' + V));
export const LOOK = { spin: .35, exposure: 1.26, trueColour: true, studio: true };

const picture = (src, colour, repeat) => new Promise((ok, no) => { const T = window.THREE, i = new Image(); i.decoding = 'async';
  i.onload = () => { const t = new T.Texture(i); if (colour) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; ok(t); };
  i.onerror = () => no(new Error('Could not load ' + src)); i.src = src; });

const VERT = '#include <begin_vertex>\n  vOpen = _open; vFlat = uv;';
const HEAD = `varying float vOpen; varying vec2 vFlat;
uniform sampler2D uWeave, uCrease, uFront, uBack; uniform vec4 uFrontBox, uBackBox; uniform vec3 uSheet, uKnit; uniform vec2 uOn; uniform float uLong;
vec2 place; float inkOn = 0.;
vec4 printAt(sampler2D art, vec4 box) { vec2 q = (place - box.xy) / box.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec4(0.); return texture2D(art, q); }`;
const COLOUR = `
  { bool back = vFlat.y > .5; vec2 q = vec2(vFlat.x, back ? vFlat.y * 2. - 1. : vFlat.y * 2.);
    place = vec2(q.x * 2. * uSheet.x - uSheet.x, q.y * uSheet.y - uSheet.z); // metres on the flat pattern: right of the middle, down from the shoulder
    vec4 ink = back ? (uOn.y > .5 ? printAt(uBack, uBackBox) : vec4(0.)) : (uOn.x > .5 ? printAt(uFront, uFrontBox) : vec4(0.));
    float yarn = texture2D(uWeave, place * vec2(1., uLong) / .032).b;
    diffuseColor.rgb *= .80 + .32 * yarn;
    inkOn = gl_FrontFacing ? ink.a : ink.a * .12; // the inside shows only a ghost of the print
    diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb * (.88 + .19 * yarn), inkOn);
    vec3 sewn = texture2D(normalMap, vFlat).rgb; diffuseColor.rgb *= mix(1., .55, 1. - sewn.b);
  }`;
const RELIEF = `
  { vec3 bump = texture2D(normalMap, vNormalMapUv).xyz * 2. - 1.; bump.xy *= normalScale;
    vec2 at = place * vec2(1., uLong); vec2 knit = texture2D(uWeave, at / .032).xy * 2. - 1.; vec2 fold = texture2D(uCrease, at / .40).xy * 2. - 1.; vec2 fold2 = texture2D(uCrease, at.yx / .71 + .37).xy * 2. - 1.;
    vec2 more = knit * uKnit.x * (1. - .45 * inkOn) + (fold + fold2 * .8) * uKnit.y; bump.xy += more * vec2(1., -1.); bump.z = max(.3, bump.z);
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
    uSheet: { value: new T.Vector3(body.half, body.tall, body.high) }, uKnit: { value: new T.Vector3(body.ribbed ? .12 : .34, body.thick ? .11 : .14, 0) }, uLong: { value: 1 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float _open; varying float vOpen; varying vec2 vFlat;\n' + s.vertexShader.replace('#include <begin_vertex>', VERT);
    s.fragmentShader = HEAD + '\n' + s.fragmentShader.replace('#include <map_fragment>', COLOUR).replace('#include <normal_fragment_maps>', RELIEF).replace('#include <aomap_fragment>', SHADE); };
  m.customProgramCacheKey = () => 'btr-cloth-2'; return m;
}

// One wearer per viewer. show(piece) resolves true once the garment stands there, false when a newer one took over.
export function createWearer(viewer) {
  let token = 0, prints = [], size = null; const shared = {}, load = (key, make) => shared[key] ||= make().catch(e => { delete shared[key]; throw e; });
  async function show(piece) {
    const my = ++token, T = window.THREE, all = await bodies(), body = all[piece.body]; if (!body) throw new Error('No body ' + piece.body);
    const [front, back, weave, crease, sewing] = await Promise.all([piece.front && picture(piece.front.art, true), piece.back && picture(piece.back.art, true),
      load('weave', () => picture('/models/gallery/weave.webp?v=' + V, false, true)), load('crease', () => picture('/models/gallery/crease.webp?v=' + V, false, true)), load(body.sewing, () => picture(body.sewing + '?v=' + V))]);
    const mine = [front, back].filter(Boolean), drop = () => { for (const t of mine) t.dispose(); return false; };
    if (my !== token) return drop();
    if (!await viewer.load(body.url + '?v=' + V) || my !== token) return drop();
    const model = viewer.model(); let mesh = null; model.traverse(n => { if (n.isMesh) mesh = n; });
    if (!mesh.material.userData.u) { mesh.material.dispose(); mesh.material = clothMaterial(body, { weave, crease, sewing }); mesh.castShadow = mesh.receiveShadow = true; }
    // The real piece's proportions: the body a little longer or shorter for its width.
    const k = Math.min(1.12, Math.max(.88, piece.tall / (body.h / body.w))); model.userData.plain ??= model.scale.x; const s = model.userData.plain; model.scale.set(s, s * k, s);
    model.rotation.set(0, 0, 0); model.updateMatrixWorld(true); const high = new T.Box3().setFromObject(model).getSize(new T.Vector3()); const fit = Math.min(1, 1.8 / high.y); model.scale.multiplyScalar(fit); size = high.multiplyScalar(fit);
    const m = mesh.material, u = m.userData.u, cloth = new T.Color(piece.cloth), box = b => new T.Vector4((b[0] - .5) * body.w, b[1] * body.h, (b[2] - b[0]) * body.w, (b[3] - b[1]) * body.h);
    for (const c of ['r', 'g', 'b']) cloth[c] = .012 + cloth[c] * .988; m.color.copy(cloth); // no cloth is blacker than its own fluff
    const l = cloth.r * .3 + cloth.g * .59 + cloth.b * .11; m.sheenColor.copy(cloth).lerp(new T.Color(1, 1, 1), .25).multiplyScalar(.10 + .10 * (1 - Math.min(1, l * 4)));
    u.uLong.value = k; u.uFront.value = front || null; u.uBack.value = back || null; u.uOn.value.set(front ? 1 : 0, back ? 1 : 0); if (front) u.uFrontBox.value.copy(box(piece.front.box)); if (back) u.uBackBox.value.copy(box(piece.back.box));
    for (const t of prints) t.dispose(); prints = mine; viewer.stand(); viewer.redraw(); return true;
  }
  // How far to zoom in so the whole piece fills a stage of this shape (the viewer's camera: 30 degrees, 4.4 m away or further on narrow screens).
  function zoom(w, h) { if (!size) return 1.25; const tall = Math.max(2.358, 1.833 * h / w); return Math.min(tall * .84 / (size.y * 1.05), tall * w / h * .90 / (size.x * 1.03)); }
  return { show, zoom, stop() { token++; } };
}
