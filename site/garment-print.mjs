import { drawGraphicLayer } from '/site/graphic-treatment.mjs?v=1';
// Prints artwork onto a loaded 3D blank — shared by the Garment Lab and the shop hero.
// Planar projection in the fabric shader, in garment space: the front gets a composition of up to three graphics,
// the back one big print (16 × 20 in on every size). It follows the folds, turns with the garment and spans
// multi-part pieces.
import { BACK_SIZES, FRONT_SIZES } from '/labkit/catalog.mjs';
import { isUploadId, uploadForId, uploadedArtworkUrl } from '/labkit/custom-artwork.mjs';

const IN = .0254;
export const BLANKS = { tee: '/models/blanks/tee.glb', hoodie: '/models/blanks/hoodie.glb', crewneck: '/models/blanks/crewneck.glb', sweatpants: '/models/blanks/pants.glb' };
const FRONT_ZONES = { // fractions of garment width/height: centre x, centre y, print width
  tee: { front: [0, .64, .46], chest: [.2, .78, .16] },
  hoodie: { front: [0, .57, .34], chest: [.17, .64, .13] },
  crewneck: { front: [0, .66, .42], chest: [.2, .78, .15] },
  pants: { front: [.22, .66, .26], chest: [.22, .86, .14] }
};
const BACK_TOP_GAP = { tee: .075, crewneck: .08, hoodie: .30 }; // metres below the top of the garment (hoodies: below the hood)
// Edge to edge: the whole body panel. half: half its width as a fraction of the garment's width (sleeves included);
// top / bottom: metres below the garment's top and above its hem (above the rib); backTop: on the back, below the hood.
// Measured on the blanks: the hem's width is the body's, the sleeves lie outside it.
const EDGE_PANEL = { tee: { half: .30, top: .05, bottom: .02 }, hoodie: { half: .33, top: .11, backTop: .31, bottom: .07 }, crewneck: { half: .34, top: .06, bottom: .07 }, longsleeve: { half: .30, top: .05, bottom: .02 } };
const imageCache = new Map();
const loadImage = src => { if (!imageCache.has(src)) imageCache.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imageCache.delete(src); no(new Error('Artwork could not be loaded.')); }; i.src = src; })); return imageCache.get(src); };
export const fullArt = (id, uploads = []) => {
  if (!isUploadId(id)) return '/images/breakthyrule/graphics/full/' + id + '.webp';
  const asset = uploadForId(id, uploads);
  if (!asset) throw new Error('An uploaded graphic is missing. Upload it again before ordering.');
  return uploadedArtworkUrl(asset);
};
export const preloadArt = (ids, uploads = []) => Promise.all(ids.map(async id => {
  try { return await loadImage(fullArt(id, uploads)); }
  catch (error) { if (isUploadId(id)) throw new Error('An uploaded graphic could not be loaded. Try again or upload it again.'); return null; }
}));

// reuse: the side's current texture. While a graphic is dragged or resized the print is redrawn every frame; drawing
// into the same canvas and texture (instead of a new 1024 px canvas and texture each time) keeps that smooth.
// aspect: the print area's width over its height (the canvas is 1024 px high).
// plan.kind 'doc': the Garment Lab's layers (site/art-render.mjs); plan.ready() loads them and returns draw(ctx, W, H).
async function sideCanvas(plan, inkLight, aspect, uploads, reuse = null, tall = 1024) {
  const width = Math.max(256, Math.min(plan.kind === 'doc' ? 2560 : 2048, Math.round(tall * aspect)));
  if (plan.kind === 'big' || plan.kind === 'refs') await preloadArt(plan.ids, uploads); // a failure throws before anything is drawn
  const same = reuse?.image?.width === width && reuse.image.height === tall;
  const docKey = plan.kind === 'doc' ? JSON.stringify(plan.layers) : ''; if (same && docKey && reuse.userData.docKey === docKey) return reuse; // this side did not change
  const c = same ? reuse.image : document.createElement('canvas'); if (!same) { c.width = width; c.height = tall; }
  const x = c.getContext('2d'), W = c.width, H = c.height; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H);
  const ink = inkLight ? 'rgba(245,240,230,.92)' : 'rgba(20,18,16,.88)';
  const fit = (img, cx, cy, w, h) => { if (!img) return; const k = Math.min(w / img.width, h / img.height); x.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); };
  if (plan.kind === 'doc') plan.draw?.(x, W, H);
  else if (plan.kind === 'big' || plan.kind === 'refs') {
    const imgs = await preloadArt(plan.ids, uploads);
    if (plan.layers?.length) { for (const layer of plan.layers) { const index=plan.ids.indexOf(layer.id);if(imgs[index])drawGraphicLayer(x,imgs[index],layer,W,H); } }
    else if (plan.kind === 'big' || imgs.length === 1) fit(imgs[0], W / 2, H / 2, W, H);
    else if (imgs.length === 2) { fit(imgs[0], W / 2, H * .33, W * .9, H * .62); fit(imgs[1], W / 2, H * .8, W * .7, H * .38); }
    else { fit(imgs[0], W / 2, H * .44, W * .78, H * .7); fit(imgs[1], W * .22, H * .82, W * .4, H * .34); fit(imgs[2], W * .78, H * .82, W * .4, H * .34); }
  } else if (plan.kind === 'minimal') {
    x.fillStyle = ink; x.translate(W / 2, H / 2);
    for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(-40, -60); x.lineTo(40, -60); x.lineTo(150, -380); x.quadraticCurveTo(0, -320, -150, -380); x.closePath(); x.fill(); x.rotate(Math.PI / 2); }
    x.beginPath(); x.arc(0, 0, 72, 0, Math.PI * 2); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0);
  } else if (plan.kind === 'expressive') {
    x.lineCap = 'round'; x.lineJoin = 'round'; x.scale(W / 1024, H / 1024);
    for (const [col, w, pts] of [['#c9473b', 130, [120, 300, 420, 60, 640, 760, 920, 380]], ['#e0b44c', 100, [90, 720, 420, 470, 600, 940, 940, 660]], ['#3554a5', 70, [200, 900, 380, 560, 700, 780, 840, 140]]]) {
      x.strokeStyle = col; x.lineWidth = w; x.globalAlpha = .9; x.beginPath(); x.moveTo(pts[0], pts[1]); x.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]); x.stroke();
    }
    x.globalAlpha = .85; x.fillStyle = ink; for (const [cx, cy, r] of [[300, 230, 28], [760, 820, 22], [820, 260, 36], [210, 560, 18], [540, 520, 46]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0);
  }
  const whole = docKey && !plan.draw?.missing.length ? docKey : '';
  if (same) { reuse.userData.docKey = whole; reuse.needsUpdate = true; return reuse; }
  const T = window.THREE, tex = new T.CanvasTexture(c); tex.userData.docKey = whole; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
const DECAL_VERT = `#include <begin_vertex>
  mat4 decalM = decalRootInv * modelMatrix;
  vDecalPos = (decalM * vec4(transformed, 1.0)).xyz; vDecalNrm = normalize(mat3(decalM) * objectNormal);`;
const DECAL_FRAG = `#include <map_fragment>
  {
    vec4 d = vec4(0.0);
    if (decalFlags.x > .5 && DECAL_OUT && vDecalNrm.z > .2) d = decalAt(decalMap, (vDecalPos.xy - decalFront.xy) / (2.0 * decalFront.zw) + .5);
    if (decalFlags.y > .5 && DECAL_OUT && vDecalNrm.z < -.2) d = decalAt(decalMapBack, vec2(-(vDecalPos.x - decalBack.x), vDecalPos.y - decalBack.y) / (2.0 * decalBack.zw) + .5);
    diffuseColor.rgb = mix(diffuseColor.rgb, d.rgb, d.a * .96);
  }`;
export function decalMaterial(m) {
  if (m.userData.decal) return m.userData.decal;
  const T = window.THREE;
  const u = { decalMap: { value: null }, decalMapBack: { value: null }, decalRootInv: { value: new T.Matrix4() }, decalFront: { value: new T.Vector4() }, decalBack: { value: new T.Vector4() }, decalFlags: { value: new T.Vector2() } };
  const cloth = m.userData.u ? { compile: m.onBeforeCompile, key: m.customProgramCacheKey() } : null; // our own bodies' cloth (site/recreations.mjs) keeps its shader, the print goes over it
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = 'uniform mat4 decalRootInv;\nvarying vec3 vDecalPos;\nvarying vec3 vDecalNrm;\n' + shader.vertexShader.replace('#include <begin_vertex>', DECAL_VERT);
    // Our own bodies show their inside at the neck: the print is on the outside only.
    shader.fragmentShader = '#define DECAL_OUT ' + (cloth ? 'gl_FrontFacing' : 'true') + '\nuniform sampler2D decalMap;\nuniform sampler2D decalMapBack;\nuniform vec4 decalFront;\nuniform vec4 decalBack;\nuniform vec2 decalFlags;\nvarying vec3 vDecalPos;\nvarying vec3 vDecalNrm;\nvec4 decalAt(sampler2D map, vec2 uv){ if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0); return texture2D(map, uv); }\n'
      + shader.fragmentShader.replace('#include <map_fragment>', DECAL_FRAG); cloth?.compile(shader);
  };
  m.customProgramCacheKey = () => 'btr-lab-decal-3' + (cloth?.key || '');
  m.needsUpdate = true;
  m.userData.decal = u;
  return u;
}
let blank = null;
export const blankTex = () => { const T = window.THREE; blank ||= new T.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; return blank; };
export const isFabric = m => !/topstitch|thread/i.test(m.name);
// The blanks' sheen is a fixed pale grey, which lay over every dye and washed dark colours out (black read as mid
// grey, oxblood as pink). Dyed cloth's sheen takes the dye: the same strength, tinted, and fainter on dark cloth.
function dyeSheen(mat, color) {
  if (!mat.sheenColor) return;
  const base = mat.userData.baseSheen ??= mat.sheenColor.clone();
  mat.sheenColor.copy(color).lerp(new window.THREE.Color(1, 1, 1), .3).multiply(base);
}

// One printer per viewer. apply() dyes the loaded model and prints the plan onto it.
//   kind      'tee' | 'hoodie' | 'crewneck' | 'pants'
//   plan      { front: {kind:'refs', ids}|{kind:'minimal'}|{kind:'expressive'}|null, back: {kind:'big', ids}|…|null, small? }
//   color     a THREE.Color for the fabric
//   backSize  'full' | 'medium' | 'edge' (the whole back panel, tops only)
//   frontSize 'standard' | 'edge' (the whole front panel, tops only)
//   print     { x, y, scale } — the customer's nudge of the front print
// Returns { front, back } textures (null when a side has no print), or null when a newer apply() took over.
export function createPrinter(viewer) {
  let token = 0, lastKey = '', texKey = '', texF = null, texB = null, model = null, frames = null;
  async function apply({ kind, plan, color, backSize = 'full', frontSize = 'standard', print = { x: 0, y: 0, scale: 1 }, uploads = [] }) {
    const T = window.THREE, m = viewer.model(); if (!m || !T) return null;
    if (m !== model) { model = m; lastKey = ''; texKey = ''; }
    const my = ++token;
    // Dye
    m.traverse(n => { if (!n.isMesh || n.userData.studioOriginalArtwork) return; for (const mat of [].concat(n.material)) { if (isFabric(mat)) { if (mat.map) { mat.map = null; mat.needsUpdate = true; } mat.color.copy(color); } else mat.color.copy(color).multiplyScalar(.55); dyeSheen(mat, color); } });
    // (Colour and sheen are uniforms: a new dye needs no shader rebuild, only dropping the map does.)
    // Measure the garment in its own space
    const garmentRoot = m.children[0] || m; garmentRoot.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(garmentRoot.matrixWorld).invert();
    const fabric = [], box = new T.Box3();
    m.traverse(n => { if (!n.isMesh || n.userData.studioOriginalArtwork) return; const rel = new T.Matrix4().multiplyMatrices(inv, n.matrixWorld);
      if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); box.union(n.geometry.boundingBox.clone().applyMatrix4(rel));
      for (const mat of [].concat(n.material)) if (isFabric(mat)) fabric.push([n, mat]); });
    const size = box.getSize(new T.Vector3()), min = box.min.clone(), max = box.max;
    // Whole garment: everything the garment covers seen from the front or the back, sleeves, hood and legs included.
    const whole = new T.Vector4((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, size.x / 2, size.y / 2), hasLayers = side => plan[side]?.kind === 'doc' || !!plan[side]?.layers?.length;
    // The sizes below are fractions of a blank's whole width, sleeves hanging. A body whose sleeves reach out says how wide its trunk is.
    if (m.userData.trunk) { const mid = (min.x + max.x) / 2; size.x = m.userData.trunk / (2 * (EDGE_PANEL[kind] || EDGE_PANEL.tee).half); min.x = mid - size.x / 2; }
    const zones = FRONT_ZONES[kind] || FRONT_ZONES.tee, pr = print;
    const fz = plan.small ? zones.chest : plan.front?.kind === 'expressive' ? [zones.front[0], zones.front[1] - .04, Math.min(.66, zones.front[2] * 1.4)] : zones.front;
    const panel = EDGE_PANEL[kind], edge = back => { const top = max.y - (back ? panel.backTop ?? panel.top : panel.top), bottom = min.y + panel.bottom; return new T.Vector4(min.x + size.x * .5, (top + bottom) / 2, size.x * panel.half, (top - bottom) / 2); };
    const frontEdge = !!(panel && FRONT_SIZES[frontSize]?.edge && !plan.small);
    const frontAll = !!(FRONT_SIZES[frontSize]?.all && hasLayers('front')), backAll = !!(BACK_SIZES[backSize]?.all && hasLayers('back'));
    const frontStd = new T.Vector4(min.x + size.x * (.5 + fz[0] + pr.x), min.y + size.y * (fz[1] + pr.y), size.x * fz[2] * pr.scale / 2, size.x * fz[2] * pr.scale / 2);
    const front = frontAll ? whole : frontEdge ? edge(false) : new T.Vector4(min.x + size.x * (.5 + fz[0] + pr.x), min.y + size.y * (fz[1] + pr.y), size.x * fz[2] * pr.scale / 2, size.x * fz[2] * pr.scale / 2);
    // The back: one big print, 16 × 20 in (whatever the size), centred, starting just below the collar (or the hood).
    const backOf = backSize => { let back;
    if (kind === 'pants') back = new T.Vector4(min.x + size.x * .28, min.y + size.y * .62, size.x * .13, size.x * .13 / .9);
    else if (panel && BACK_SIZES[backSize]?.edge) back = edge(true);
    else {
      const bs = BACK_SIZES[backSize]?.w && !BACK_SIZES[backSize].edge ? BACK_SIZES[backSize] : BACK_SIZES.full;
      let hw = bs.w / 2 * IN, hh = bs.h / 2 * IN;
      const k = Math.min(1, (size.x * .33) / hw); hw *= k; hh *= k; // stays on the body, off the sleeves
      const top = max.y - (BACK_TOP_GAP[kind] ?? .08); let cy = top - hh;
      if (cy - hh < min.y + .03) { const room = (top - min.y - .03) / 2; const s2 = room / hh; hw *= s2; hh *= s2; cy = top - hh; }
      back = new T.Vector4(min.x + size.x * .5, cy, hw, hh);
    }
    return back; };
    const back = backAll ? whole : backOf(backSize);
    // areas: every print area of each side, so a graphic can keep its place when the area changes (the editor).
    frames={kind,top:max.y,mid:min.x+size.x*.5,root:garmentRoot,front:{rect:front,z:max.z,areas:{standard:frontStd,...(panel&&!plan.small?{edge:edge(false)}:{}),all:whole}},back:{rect:back,z:min.z,areas:{full:backOf('full'),medium:backOf('medium'),...(panel&&kind!=='pants'?{edge:edge(true)}:{}),all:whole}}};
    const light = (color.r * .3 + color.g * .59 + color.b * .11) < .35;
    const aspects = [front.z / front.w, back.z / back.w].map(a => +a.toFixed(3));
    const key = JSON.stringify([plan, light, pr, backSize, frontSize, color.getHex(), uploads]);
    if (key === lastKey) { viewer.redraw(); return { front: texF, back: texB }; }
    const tk = JSON.stringify([plan, light, aspects, uploads, frontAll, backAll]);
    let f = texF, b = texB;
    if (texKey !== tk) {
      // Dispose a successfully loaded side if its partner fails; keep the last
      // complete print until the caller reports the problem and can retry.
      // Images first, so a newer apply() that took over never has its canvas drawn into by this one.
      const want = [plan.front, plan.back].filter(side => side && (side.kind === 'big' || side.kind === 'refs' || side.kind === 'doc'));
      const loaded = await Promise.allSettled(want.map(side => side.kind === 'doc' ? side.ready().then(draw => { side.draw = draw; }) : preloadArt(side.ids, uploads)));
      const missing = loaded.find(result => result.status === 'rejected');
      if (missing) { if (my === token) lastKey = ''; throw missing.reason; }
      if (my !== token || viewer.model() !== m) { lastKey = ''; return null; }
      const sides = await Promise.allSettled([plan.front ? sideCanvas(plan.front, light, aspects[0], uploads, texF, plan.front.tall || (frontAll ? 1280 : 1024)) : null, plan.back ? sideCanvas(plan.back, light, aspects[1], uploads, texB, plan.back.tall || (backAll ? 1280 : 1024)) : null]);
      const failure = sides.find(result => result.status === 'rejected');
      if (failure) { for (const result of sides) if (result.status === 'fulfilled' && result.value !== texF && result.value !== texB) result.value?.dispose(); if (my === token) lastKey = ''; throw failure.reason; }
      [f, b] = sides.map(result => result.value);
      if (my !== token || viewer.model() !== m) { lastKey = ''; for (const t of [f, b]) if (t && t !== texF && t !== texB) t.dispose(); return null; }
      for (const t of [texF, texB]) if (t && t !== f && t !== b) t.dispose();
      texF = f; texB = b; texKey = tk;
    }
    lastKey = key;
    for (const [mesh, mat] of fabric) {
      const u = decalMaterial(mat);
      u.decalMap.value = f || blankTex(); u.decalMapBack.value = b || blankTex();
      u.decalFront.value.copy(front); u.decalBack.value.copy(back);
      u.decalFlags.value.set(f ? 1 : 0, b ? 1 : 0);
      if (!mesh.userData.decalHook) { mesh.userData.decalHook = true; mesh.onBeforeRender = () => { const d = mat.userData.decal; if (d) d.decalRootInv.value.copy(garmentRoot.matrixWorld).invert(); }; }
    }
    viewer.redraw();
    return { front: f, back: b, missing: [plan.front, plan.back].flatMap(p => p?.draw?.missing || []) };
  }
  // The prints as they sit on the garment, small enough to keep, for wearing it in Eden (eden-shirt.js): the picture,
  // metres across from the middle and down from the collar, half its width and half its height.
  function placed(side) {
    const t = side === 'front' ? texF : texB, r = frames?.[side]?.rect; if (!t?.image || !r) return null;
    const c = document.createElement('canvas'), k = 448 / Math.max(t.image.width, t.image.height); c.width = Math.max(1, Math.round(t.image.width * k)); c.height = Math.max(1, Math.round(t.image.height * k));
    c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height);
    const collar = frames.kind === 'hoodie' ? (side === 'front' ? .06 : .24) : .03;
    try { return { image: c.toDataURL('image/webp', .82), x: +(r.x - frames.mid).toFixed(4), drop: +(frames.top - collar - r.y).toFixed(4), w: +r.z.toFixed(4), h: +r.w.toFixed(4) }; } catch { return null; }
  }
  return { apply, placed, frame:side=>frames?{root:frames.root,...frames[side]}:null, textures: () => ({ front: texF, back: texB }), reset() { lastKey = ''; texKey = ''; } };
}
