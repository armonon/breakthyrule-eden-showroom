// Gallery garments remade in 3D: our own bodies (site/garment-stage.js viewer) dyed to the photographed cloth, wearing
// the print lifted from the photo (tools/site/build-recreations.py), at the size and place it has on the real piece.
import { prepareGraphicBase, graphicBaseURL } from '/site/graphic-base.mjs?v=1';
import { decalMaterial, blankTex, isFabric } from '/site/garment-print.mjs?v=graphics-editor-4';

// Where the torso is on each body, in the model's own metres: half its width, the shoulder's height at the neck, the hem.
export const BODIES = {
  tee: { url: '/models/blanks/tee.glb', half: .202, top: 1.462, hem: .836 },
  crewneck: { url: '/models/blanks/crewneck.glb', half: .236, top: 1.468, hem: .842 },
  hoodie: { url: '/models/blanks/hoodie.glb', half: .231, top: 1.455, hem: .712 },
  longsleeve: { url: graphicBaseURL('/graphic-models/models/eternal-thermal.glb'), half: .243, top: .264, hem: -.331, smooth: true },
  tank: { url: graphicBaseURL('/graphic-models/models/family-tank.glb'), half: .172, top: .303, hem: -.53 }
};
let list = null;
export const recreations = () => list ||= fetch('/site/data/recreations.json?v=1').then(r => { if (!r.ok) throw new Error('No list'); return r.json(); }).then(d => d.items).catch(e => { list = null; throw e; });
const picture = src => new Promise((ok, no) => { const T = window.THREE, i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; ok(t); }; i.onerror = () => no(new Error('The print could not be loaded.')); i.src = src; });

// One wearer per viewer. show(piece) resolves true once the garment stands there, false when a newer one took over.
export function createWearer(viewer) {
  let token = 0, prints = [];
  async function show(piece) {
    const my = ++token, T = window.THREE, body = BODIES[piece.body];
    const [front, back] = await Promise.all([piece.front && picture(piece.front.art), piece.back && picture(piece.back.art)]);
    const mine = [front, back].filter(Boolean), drop = () => { for (const t of mine) t.dispose(); return false; };
    if (my !== token) return drop();
    if (!await viewer.load(body.url) || my !== token) return drop();
    const model = viewer.model(), garment = model.children[0]; prepareGraphicBase(model);
    // The real piece's proportions: the body made longer or shorter for its width, within what still looks like cloth.
    const tall = (body.top - body.hem) / (body.half * 2), k = Math.min(1.15, Math.max(.7, piece.tall / tall));
    model.userData.plain ??= model.scale.x; model.scale.set(model.userData.plain, model.userData.plain * k, model.userData.plain);
    model.rotation.set(0, 0, 0); model.updateMatrixWorld(true); const high = new T.Box3().setFromObject(model); model.scale.multiplyScalar(Math.min(1, 1.8 / (high.max.y - high.min.y))); // a long tank fits the view too
    const cloth = new T.Color(piece.cloth), place = box => { const w = body.half * 2, h = body.top - body.hem;
      return new T.Vector4(-body.half + (box[0] + box[2]) / 2 * w, body.top - (box[1] + box[3]) / 2 * h, (box[2] - box[0]) / 2 * w, (box[3] - box[1]) / 2 * h); };
    model.traverse(n => { if (!n.isMesh || n.userData.studioOriginalArtwork) return;
      for (const m of [].concat(n.material)) {
        if (m.map) { m.map = null; m.needsUpdate = true; }
        m.color.copy(cloth); if ('sheen' in m) m.sheen = 0; // sheen would lay a pale film over the photographed colour
        if (body.smooth && m.normalMap && /fabric/i.test(m.name)) { m.normalMap = null; m.needsUpdate = true; } // a smooth jersey, not the thermal's waffle
        if (!isFabric(m) || /seams/i.test(m.name)) { m.color.lerp(new T.Color(1, 1, 1), .12); continue; }
        const u = decalMaterial(m); u.decalMap.value = front || blankTex(); u.decalMapBack.value = back || blankTex();
        if (front) u.decalFront.value.copy(place(piece.front.box));
        if (back) { const b = place(piece.back.box); b.x = -b.x; u.decalBack.value.copy(b); }
        u.decalFlags.value.set(front ? 1 : 0, back ? 1 : 0);
        if (!n.userData.decalHook) { n.userData.decalHook = true; n.onBeforeRender = () => { const d = n.material.userData.decal; if (d) d.decalRootInv.value.copy(garment.matrixWorld).invert(); }; }
      } });
    for (const t of prints) t.dispose(); prints = mine; viewer.redraw(); return true;
  }
  return { show, stop() { token++; } };
}
