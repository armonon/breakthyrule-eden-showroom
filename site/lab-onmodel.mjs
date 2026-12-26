// Design your garment · On your model.
// Turns the Design flow's current choice (garment, colour, picked graphics and print position, from site/lab.js) into a
// Form Studio garment and drapes it in the shared fitting room (site/lab-fitting.mjs) on your Eden character, a random
// model, or the studio fit model. Graphics are placed at their real print sizes: up to 10 in across the chest, and the
// back print at 16 × 20 in (full) or 12 × 13 in (medium). It is a preview; the studio places every print by hand.
import { openCreator } from './lab-character.mjs?v=16';
import { treatedGraphic } from '/site/graphic-treatment.mjs?v=1';
import { layerOnPiece, layoutFrame } from '/labkit/graphic-layout.mjs';
import { loadFabric, createFittingRoom, newRandomModel, fitTemplateLength, bodyVariant, widen, EASE } from './lab-fitting.mjs?v=85';

const KIND = { tee: 'tshirt', hoodie: 'hoodie', crewneck: 'hoodie', longsleeve: 'hoodie', sweatpants: 'trousers', shorts: 'shorts' };
const NO_HOOD = new Set(['crewneck', 'longsleeve']);
const COLOR = { black: '#141414', white: '#f4f1ea' };
const SIZE = { XS: 'XS', S: 'S', M: 'M', L: 'L', XL: 'XL', XXL: 'XL', '2XL': 'XL', '3XL': 'XL' };
const IN = 25.4;
const $ = id => document.getElementById(id);
let F = null, room = null, design = null, timer = 0, mounted = false;
const pngCache = new Map();

/** Graphics are stored as WebP; Form's prints take PNG. Converted once per image, at most 1600 px. */
function pngOf(url) {
  if (!pngCache.has(url)) pngCache.set(url, (async () => {
    const r = await fetch(url); if (!r.ok) throw new Error('Graphic unavailable');
    const bmp = await createImageBitmap(await r.blob());
    // Trim transparent margins first, so placement is measured from the visible art, not its frame.
    const probe = document.createElement('canvas'); probe.width = bmp.width; probe.height = bmp.height;
    const pc = probe.getContext('2d', { willReadFrequently: true }); pc.drawImage(bmp, 0, 0);
    const px = pc.getImageData(0, 0, bmp.width, bmp.height).data; let x0 = bmp.width, y0 = bmp.height, x1 = -1, y1 = -1;
    for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) if (px[(y * bmp.width + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = bmp.width - 1; y1 = bmp.height - 1; }
    const sw = x1 - x0 + 1, sh = y1 - y0 + 1, k = Math.min(1, 1600 / Math.max(sw, sh));
    const c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
    c.getContext('2d').drawImage(probe, x0, y0, sw, sh, 0, 0, c.width, c.height);
    return { dataUrl: c.toDataURL('image/png'), ratio: c.height / c.width };
  })().catch(e => { pngCache.delete(url); throw e; }));
  return pngCache.get(url);
}
/** A graphic exactly as it was placed: its whole frame (positions are measured from it), in the colours it was given. */
async function placedPng(url, layer) {
  const r = await fetch(url); if (!r.ok) throw new Error('Graphic unavailable');
  const bmp = await createImageBitmap(await r.blob()), art = treatedGraphic(bmp, layer), k = Math.min(1, 1600 / Math.max(art.width, art.height));
  const c = document.createElement('canvas'); c.width = Math.round(art.width * k); c.height = Math.round(art.height * k);
  c.getContext('2d').drawImage(art, 0, 0, c.width, c.height);
  return { dataUrl: c.toDataURL('image/png'), ratio: c.width / c.height };
}
const fullArt = id => '/images/breakthyrule/graphics/full/' + id + '.webp';

/** The current Design choice as a Form garment project (JSON) cut for the studio fit model: Make your garment opens it
 *  (and grades it to whichever body it then drapes on). Prints keep the sizes and places they have here. */
export async function designAsProject(cfg) {
  F ||= await loadFabric();
  return F.serializeGarment(await projectFor(cfg, { measurements: F.AVATAR_PRESETS[2].measurements, profile: F.DEFAULT_AVATAR_PROFILE }));
}
/** The standard size nearest a body by chest (hip for legwear). */
function nearest(m, kind) { const key = ['trousers', 'shorts'].includes(kind) ? 'hip' : 'bust'; let best = 'M', d = Infinity; for (const p of F.AVATAR_PRESETS) { const e = Math.abs(p.measurements[key] - (m?.[key] ?? 920)); if (e < d) { d = e; best = p.size; } } return best; }
/** A layer's picture at a size a pattern can carry, mirrored as the layer is. */
function small(src, l) { const k = Math.min(1, 1200 / Math.max(src.width, src.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(src.width * k)), height: Math.max(1, Math.round(src.height * k)) }), x = c.getContext('2d'); x.translate(l.flipX ? c.width : 0, l.flipY ? c.height : 0); x.scale(l.flipX ? -1 : 1, l.flipY ? -1 : 1); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; }
async function projectFor(cfg, body) {
  const kind = KIND[cfg.garment] || 'tshirt';
  // Our blanks come in standard sizes: the garment is cut to the size chosen (the model's nearest size until one is),
  // so a size too small for the model looks it, and given a regular fit's room.
  const size = SIZE[cfg.size] || nearest(body.measurements, kind), cut = F.avatarForSize(size);
  let p = fitTemplateLength(widen(F.createGarmentTemplate(kind, size, { avatar: cut, avatarProfile: structuredClone(body.profile) }), EASE.regular), body);
  if (NO_HOOD.has(cfg.garment)) {
    // A crewneck / long sleeve: the hoodie's roomier body and long sleeves, without the hood, finished with the T-shirt's
    // round neckline (both blocks share the shoulder points, so only the neck edge changes and every seam stays put).
    const tee = widen(F.createGarmentTemplate('tshirt', size, { avatar: structuredClone(cut), avatarProfile: structuredClone(body.profile) }), EASE.regular);
    const hood = new Set(p.pieces.filter(x => x.stockPlacement?.region === 'hood' || /hood/i.test(x.name)).map(x => x.id));
    const crew = piece => {
      const t = tee.pieces.find(x => x.role === piece.role && x.stockPlacement?.region === 'torso');
      const keep = piece.points.findIndex((_, i) => /^attach-hood/.test(piece.edgeNames[i]));
      if (!t || keep < 0) return piece;
      const ti = t.edgeNames.findIndex(n => /^neck-0$/.test(n)), dx = piece.points[keep].x - t.points[ti].x, dy = piece.points[keep].y - t.points[ti].y;
      const neck = t.points.slice(ti).map(q => ({ x: q.x + dx, y: q.y + dy })), names = t.edgeNames.slice(ti);
      return { ...piece, points: [...piece.points.slice(0, keep), ...neck], edgeNames: [...piece.edgeNames.slice(0, keep), ...names], curves: piece.curves?.filter(c => c.edgeIndex < keep), notches: piece.notches?.filter(n => n.edgeIndex < keep), gradeRules: piece.gradeRules?.filter(r => r.pointIndex < keep) };
    };
    p = { ...p, name: cfg.garment === 'crewneck' ? 'Crewneck' : 'Long sleeve', pieces: p.pieces.filter(x => !hood.has(x.id)).map(x => x.stockPlacement?.region === 'torso' ? crew(x) : x), seams: p.seams.filter(s => !hood.has(s.a.pieceId) && !hood.has(s.b.pieceId)) };
    if (cfg.garment === 'longsleeve') p.fabric = structuredClone(F.FABRIC_PRESETS.find(f => f.id === 'jersey') || p.fabric);
  }
  const color = cfg.color === 'custom' ? (/^#[0-9a-f]{6}$/i.test(cfg.customColor || '') ? cfg.customColor : '#7a1f2b') : COLOR[cfg.color] || '#8d8676';
  p.fabric = { ...p.fabric, color };
  p.graphics = [];
  const front = p.pieces.find(x => x.role === 'front' && (x.stockPlacement?.region === 'torso' || /front/i.test(x.name))) || p.pieces.find(x => x.role === 'front');
  const back = p.pieces.find(x => x.role === 'back' && (x.stockPlacement?.region === 'torso' || /back/i.test(x.name))) || p.pieces.find(x => x.role === 'back');
  const picks = cfg.artwork === 'pick' && !cfg.art ? cfg.picks || { front: [], back: [] } : { front: [], back: [] };
  const print = cfg.print || { x: 0, y: 0, scale: 1 };
  // Prints are placed by their top edge, the way a print shop does: chest prints 3 in below the lowest point of the
  // neckline, back prints 4 in below the back neck. Tall art is narrowed so it never runs past the waist.
  const neckLow = piece => { const ys = piece.points.filter((_, i) => /^(neck|attach-hood)/.test(piece.edgeNames[i] || '')).map(q => q.y); return ys.length ? Math.min(...ys) : F.patternGraphicBounds(piece).minY + F.patternGraphicBounds(piece).height * .9; };
  const place = async (id, piece, cx, top, width, maxHeight) => {
    const url = window.btrLabDesign?.artUrl?.(id, true) || fullArt(id), art = await pngOf(url);
    // Never past 2 in above the hem.
    maxHeight = Math.min(maxHeight, top - (F.patternGraphicBounds(piece).minY + 2 * IN));
    if (width * art.ratio > maxHeight) width = maxHeight / art.ratio;
    const height = width * art.ratio;
    return { id: crypto.randomUUID(), name: String(id), pieceId: piece.id, dataUrl: art.dataUrl, x: Math.round(cx), y: Math.round(top - height / 2), width: Math.round(width), height: Math.round(height), rotation: 0, opacity: 1 };
  };
  const jobs = [];
  const centred = side => {
  if (side === 'front' && front && picks.front.length && !['sweatpants', 'shorts'].includes(cfg.garment)) {
    const b = F.patternGraphicBounds(front), n = picks.front.length, scale = print.scale || 1;
    const width = Math.min(10 * IN, b.width * .55) * scale / (n > 1 ? n * .8 : 1), span = width * 1.08;
    const top = neckLow(front) - 3 * IN - (print.y || 0) * b.height * .5;
    picks.front.forEach((id, i) => jobs.push(() => place(id, front, b.minX + b.width / 2 + (print.x || 0) * b.width * .5 + (i - (n - 1) / 2) * span, top, width, 12 * IN * scale)));
  }
  if (side === 'back' && back && picks.back.length && !['sweatpants', 'shorts'].includes(cfg.garment)) {
    const b = F.patternGraphicBounds(back), medium = cfg.backSize === 'medium';
    jobs.push(() => place(picks.back[0], back, b.minX + b.width / 2, neckLow(back) - 4 * IN, Math.min((medium ? 12 : 16) * IN, b.width * .82), (medium ? 13 : 20) * IN));
  }
  };
  // Graphics the visitor placed themselves come over as placed: the same spot, size, turn and colours.
  const placed = [], layout = cfg.artwork === 'pick' && !cfg.art && !['sweatpants', 'shorts'].includes(cfg.garment) ? cfg.graphicLayout : null;
  for (const [side, piece] of [['front', front], ['back', back]]) {
    const layers = piece && (layout?.[side] || []).filter(l => picks[side].includes(l.id)); if (!layers?.length || layers.length < picks[side].length) continue;
    const size = side === 'front' ? cfg.frontSize || 'standard' : cfg.backSize || 'full';
    const frame = layoutFrame(cfg.garment, side, size); if (!frame) continue;
    placed.push(side);
    for (const layer of layers) jobs.push(async () => {
      const art = await placedPng(window.btrLabDesign?.artUrl?.(layer.id, true) || fullArt(layer.id), layer);
      return { id: crypto.randomUUID(), name: String(layer.id), pieceId: piece.id, dataUrl: art.dataUrl, ...layerOnPiece(layer, frame, F.patternGraphicBounds(piece), { ratio: art.ratio, back: side === 'back', drop: cfg.garment === 'hoodie' ? 70 : 50 }), opacity: 1 };
    });
  }
  // The Lab's layers: each its own graphic on the piece, so a pattern can go on moving them; a side whose layers mix with
  // each other (blend, repeat) comes as the one picture they make together.
  if (cfg.art) for (const [side, piece] of [['front', front], ['back', back]]) {
    const layers = cfg.art[side].filter(l => !l.hidden), whole = cfg.sideFrame(side), known = layoutFrame(cfg.garment, side, 'all'); if (!piece || !layers.length || !known) continue;
    const frame = { rect: whole, edge: known.edge }, spot = { back: side === 'back', drop: cfg.garment === 'hoodie' ? 70 : 50 }, b = F.patternGraphicBounds(piece), legs = ['sweatpants', 'shorts'].includes(cfg.garment),
      made = (c, name, layer, ratio) => {
        const at = layerOnPiece(layer, frame, b, { ratio, ...spot });
        // A pattern's neckline can sit lower than the blank's: a print across the chest stays clear of it, as it does in Design.
        const over = at.y + at.height / 2 - (neckLow(piece) - 20); if (!legs && over > 0 && Math.abs(at.x - b.minX - b.width / 2) < at.width / 2 && at.height < b.height * .6) at.y = Math.round(at.y - over);
        return { id: crypto.randomUUID(), name, pieceId: piece.id, dataUrl: c.toDataURL('image/png'), ...at, opacity: 1 };
      };
    if (layers.length > 8 || layers.some(l => l.blend !== 'normal' || l.repeat)) jobs.push(async () => { const r = await cfg.printSide(layers, whole, { dpi: 110 }); return made(r.canvas, side === 'front' ? 'Front artwork' : 'Back artwork', { x: r.x, y: r.y, scale: r.scale, rotation: 0 }, r.ratio); });
    else for (const l of layers) jobs.push(async () => { const c = small(await cfg.layerCanvas(l), l); return { ...made(c, l.name || l.text?.words || 'Graphic', l, c.width / c.height), opacity: l.opacity }; });
  }
  else {
  if (!placed.includes('front')) centred('front');
  if (!placed.includes('back')) centred('back');
  }
  // Fetched together, laid down in their own order, so what was on top stays on top.
  for (const done of await Promise.allSettled(jobs.map(job => job()))) if (done.status === 'fulfilled') p.graphics.push(done.value); else console.warn('Lab print:', done.reason?.message);
  return p;
}

function note(cfg) {
  const bits = [];
  if (cfg.color === 'random') bits.push('Random colour: the studio picks it, shown here in stone');
  if (cfg.artwork !== 'pick') bits.push(cfg.artwork === 'product-design' ? 'Collection design: printed as shown in the collection' : 'Artwork stays a surprise');
  return bits.join(' · ');
}

async function refresh() {
  if (!room || !design) return;
  const cfg = design;
  const body = await room.prepareBody(bodyVariant(KIND[cfg.garment] || 'tshirt'));
  if (cfg !== design) return;
  // The visitor's own character is measured: Design suggests the size it would order (nearest by chest, hip for legwear).
  const own = $('stage-model-select')?.value === 'yours' && body.measurements;
  const kind = KIND[cfg.garment] || 'tshirt', legs = ['trousers', 'shorts'].includes(kind);
  window.dispatchEvent(new CustomEvent('btr:lab-model-size', { detail: own ? { size: nearest(body.measurements, kind), by: legs ? 'hip' : 'chest', cm: Math.round((legs ? body.measurements.hip : body.measurements.bust) / 10) } : null }));
  try { const p = await projectFor(cfg, body); if (cfg === design) { $('stage-model-note').textContent = note(cfg); room.drape(p, { maxFrames: 200 }); } }
  catch (err) { $('stage-model-status').textContent = 'This garment could not be shown on a model: ' + err.message; }
}
const schedule = () => { clearTimeout(timer); timer = setTimeout(refresh, 300); };

export async function showOnModel(on) {
  const frame = $('stage-frame'), overlay = $('stage-model');
  overlay.hidden = !on; frame.classList.toggle('is-on-model', on);
  // The flow's price bar can overlap the bottom of the stage (phones): keep the fitting room above it.
  const fit = () => { const foot = document.querySelector('.lab-flow-footer'), f = frame.getBoundingClientRect(), r = foot?.getBoundingClientRect(); overlay.style.bottom = r && r.top < f.bottom && r.bottom > f.top ? Math.max(0, f.bottom - r.top) + 'px' : ''; room?.render(); };
  if (on) { fit(); if (!overlay.dataset.fits) { overlay.dataset.fits = '1'; addEventListener('resize', fit); addEventListener('scroll', fit, { passive: true }); } }
  for (const b of document.querySelectorAll('[data-stage-view]')) b.setAttribute('aria-pressed', String((b.dataset.stageView === 'model') === on));
  if (!on) { room?.stop(); return; }
  if (!mounted) {
    mounted = true;
    $('stage-model-status').textContent = 'Opening the fitting room…'; window.btrApple?.($('stage-model-status'));
    F = await loadFabric();
    room = createFittingRoom($('stage-model-3d'), { onStatus: (t, err) => { $('stage-model-status').textContent = t; window.btrApple?.($('stage-model-status')); $('stage-model-status').classList.toggle('is-error', !!err); }, onLabel: t => { $('stage-model-label').textContent = t; }, size: () => SIZE[design?.size] || 'M', frameLift: .1 });
    const select = $('stage-model-select'), yours = select.querySelector('[value=yours]');
    if (!room.character) { yours.disabled = true; yours.textContent = 'Your model (create one)'; select.value = 'random'; $('stage-model-edit').textContent = 'Create your character'; }
    else select.value = 'yours';
    select.onchange = () => { room.setModel(select.value); schedule(); };
    $('stage-model-reroll').onclick = () => { select.value = 'random'; room.setModel('random'); newRandomModel(); schedule(); };
    $('stage-model-edit').onclick = () => openCreator({ onSaved: c => { yours.disabled = false; yours.textContent = 'Your model'; select.value = 'yours'; $('stage-model-edit').textContent = 'Edit character'; room.setCharacter(c); schedule(); } })
      .catch(err => { $('stage-model-status').textContent = err.message; });
    $('stage-model-front').onclick = () => room.turnTo('front'); $('stage-model-back').onclick = () => room.turnTo('back');
    window.addEventListener('btr:lab-design', e => { design = e.detail; if (!overlay.hidden) schedule(); });
    window.btrOnModel = { room, refresh };
  }
  design = window.btrLabDesign?.config() || design;
  schedule();
}
