// Design your garment · On your model.
// Turns the Design flow's current choice (garment, colour, picked graphics and print position, from site/lab.js) into a
// Form Studio garment and drapes it in the shared fitting room (site/lab-fitting.mjs) on your Eden character, a random
// model, or the studio fit model. Graphics are placed at their real print sizes: up to 10 in across the chest, and the
// back print at 16 × 20 in (full) or 12 × 13 in (medium). It is a preview; the studio places every print by hand.
import { openCreator } from './lab-character.mjs?v=3';
import { loadFabric, createFittingRoom, newRandomModel } from './lab-fitting.mjs?v=2';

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
    const bmp = await createImageBitmap(await r.blob()), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return { dataUrl: c.toDataURL('image/png'), ratio: c.height / c.width };
  })().catch(e => { pngCache.delete(url); throw e; }));
  return pngCache.get(url);
}
const fullArt = id => '/images/breakthyrule/graphics/full/' + id + '.webp';

async function projectFor(cfg, body) {
  const kind = KIND[cfg.garment] || 'tshirt';
  let p = F.createGarmentTemplate(kind, SIZE[cfg.size] || 'M', { avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) });
  if (NO_HOOD.has(cfg.garment)) {
    // A crewneck / long sleeve is the hoodie block without its hood.
    const hood = new Set(p.pieces.filter(x => x.stockPlacement?.region === 'hood' || /hood/i.test(x.name)).map(x => x.id));
    p = { ...p, name: cfg.garment === 'crewneck' ? 'Crewneck' : 'Long sleeve', pieces: p.pieces.filter(x => !hood.has(x.id)), seams: p.seams.filter(s => !hood.has(s.a.pieceId) && !hood.has(s.b.pieceId)) };
    if (cfg.garment === 'longsleeve') p.fabric = structuredClone(F.FABRIC_PRESETS.find(f => f.id === 'jersey') || p.fabric);
  }
  const color = cfg.color === 'custom' ? (/^#[0-9a-f]{6}$/i.test(cfg.customColor || '') ? cfg.customColor : '#7a1f2b') : COLOR[cfg.color] || '#8d8676';
  p.fabric = { ...p.fabric, color };
  p.graphics = [];
  const front = p.pieces.find(x => x.role === 'front' && (x.stockPlacement?.region === 'torso' || /front/i.test(x.name))) || p.pieces.find(x => x.role === 'front');
  const back = p.pieces.find(x => x.role === 'back' && (x.stockPlacement?.region === 'torso' || /back/i.test(x.name))) || p.pieces.find(x => x.role === 'back');
  const picks = cfg.artwork === 'pick' ? cfg.picks || { front: [], back: [] } : { front: [], back: [] };
  const print = cfg.print || { x: 0, y: 0, scale: 1 };
  const place = async (id, piece, cx, cy, width) => {
    const url = window.btrLabDesign?.artUrl?.(id, true) || fullArt(id), art = await pngOf(url);
    p.graphics.push({ id: crypto.randomUUID(), name: String(id), pieceId: piece.id, dataUrl: art.dataUrl, x: Math.round(cx), y: Math.round(cy), width: Math.round(width), height: Math.round(width * art.ratio), rotation: 0, opacity: 1 });
  };
  const jobs = [];
  if (front && picks.front.length && !['sweatpants', 'shorts'].includes(cfg.garment)) {
    const b = F.patternGraphicBounds(front), n = picks.front.length, scale = print.scale || 1;
    const width = Math.min(10 * IN, b.width * .55) * scale / (n > 1 ? n * .8 : 1);
    const cy = b.minY + b.height * (.66 + (print.y || 0) * -.5), span = width * 1.08;
    picks.front.forEach((id, i) => jobs.push(place(id, front, b.minX + b.width / 2 + (print.x || 0) * b.width * .5 + (i - (n - 1) / 2) * span, cy, width)));
  }
  if (back && picks.back.length && !['sweatpants', 'shorts'].includes(cfg.garment)) {
    const b = F.patternGraphicBounds(back), w = (cfg.backSize === 'medium' ? 12 : 16) * IN;
    jobs.push(place(picks.back[0], back, b.minX + b.width / 2, b.minY + b.height * .58, Math.min(w, b.width * .82)));
  }
  await Promise.allSettled(jobs);
  return p;
}

function note(cfg) {
  const bits = [];
  if (cfg.color === 'random') bits.push('Random colour: the studio picks it, shown here in stone');
  if (cfg.artwork !== 'pick') bits.push(cfg.artwork === 'product-design' ? 'Collection design: printed as shown in the collection' : 'Artwork stays a surprise');
  if (['crewneck', 'longsleeve'].includes(cfg.garment)) bits.push('Cut from the hoodie block without the hood');
  return bits.join(' · ');
}

async function refresh() {
  if (!room || !design) return;
  const cfg = design;
  const body = await room.prepareBody();
  if (cfg !== design) return;
  try { const p = await projectFor(cfg, body); if (cfg === design) { $('stage-model-note').textContent = note(cfg); room.drape(p, { maxFrames: 200 }); } }
  catch (err) { $('stage-model-status').textContent = 'This garment could not be shown on a model: ' + err.message; }
}
const schedule = () => { clearTimeout(timer); timer = setTimeout(refresh, 300); };

export async function showOnModel(on) {
  const frame = $('stage-frame'), overlay = $('stage-model');
  overlay.hidden = !on; frame.classList.toggle('is-on-model', on);
  for (const b of document.querySelectorAll('[data-stage-view]')) b.setAttribute('aria-pressed', String((b.dataset.stageView === 'model') === on));
  if (!on) { room?.stop(); return; }
  if (!mounted) {
    mounted = true;
    $('stage-model-status').textContent = 'Opening the fitting room…';
    F = await loadFabric();
    room = createFittingRoom($('stage-model-3d'), { onStatus: (t, err) => { $('stage-model-status').textContent = t; $('stage-model-status').classList.toggle('is-error', !!err); }, onLabel: t => { $('stage-model-label').textContent = t; }, size: () => SIZE[design?.size] || 'M', frameLift: .1 });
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
