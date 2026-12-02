// The Garment Lab · Make your garment.
// Pattern drafting, sewing and cloth drape come from Form Studio's Fabric Studio (site/form/form-fabric.mjs, built
// from armonon/form-studio by tools/lab/form-fabric/). This file is the lab's own interface around it:
// start from a block, reshape or draw pattern pieces, place artwork on a piece, see the cloth fall on a body
// (your Eden character's proportions, a random body, or the garment alone), then send it to the studio for a quote.
const $ = id => document.getElementById(id);
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
const BASES = [['tshirt', 'T-shirt'], ['hoodie', 'Hoodie'], ['shorts', 'Shorts'], ['trousers', 'Trousers'], ['skirt', 'Skirt'], ['dress', 'Dress'], ['custom', 'Blank page']];
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const SWATCHES = ['#f2efe6', '#1b1a18', '#7a1f2b', '#2f3d2c', '#415b79', '#b9a27a', '#c9473b', '#6d6966'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let F = null, T = null, project = null, history = [], selected = null, tool = 'select', dirty = false;
let view = 'model', modelKind = 'yours', body = null, character = null;
const stage = {};

// ---------------------------------------------------------------- bodies
function findCharacter() {
  let best = null;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!/^eden-character-(draft|worn)-v2-/.test(key)) continue;
      const e = JSON.parse(localStorage.getItem(key) || 'null');
      if (e?.appearance?.version === 2 && (!best || (e.at || 0) > best.at)) best = { c: e.appearance, at: e.at || 0 };
    }
  } catch {}
  return best?.c || null;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Your Eden character's proportions on Form's fitting body (sex, build, height, shoulders, waist, hips, bust). */
function bodyFromCharacter(c) {
  const a = c.appearance || {}, n = (k, d) => Number.isFinite(a[k]) ? a[k] : d;
  const sex = n('sex', .5) >= .5 ? 'male' : 'female';
  const build = Math.round(clamp((n('weight', .5) * .75 + n('belly', 0) * .15 + .12) * 100, 5, 95));
  const heightMm = clamp(Math.round((Number.isFinite(c.metrics?.heightCm) ? c.metrics.heightCm : 175) * 10), 1450, 2100);
  const profile = { sex, build, pose: 'neutral' }, m = F.bodyMeasurementsForProfile(profile, heightMm);
  m.shoulder = Math.round(m.shoulder * (1 + n('shoulders', 0) * .08));
  m.waist = Math.round(m.waist * (1 + n('waist', 0) * .1 + n('belly', 0) * .06));
  m.hip = Math.round(m.hip * (1 + n('hips', 0) * .08));
  if (sex === 'female') m.bust = Math.round(m.bust * (1 + n('bust', 0) * .06));
  return { profile, measurements: m, label: (c.name ? c.name + ' · ' : '') + Math.round(heightMm / 10) + ' cm' };
}
function randomBody() {
  const sex = Math.random() < .5 ? 'female' : 'male', build = Math.round(10 + Math.random() * 80);
  const heightMm = Math.round((sex === 'male' ? 1680 : 1560) + Math.random() * 260), profile = { sex, build, pose: 'neutral' };
  return { profile, measurements: F.bodyMeasurementsForProfile(profile, heightMm), label: `${sex === 'male' ? 'Male' : 'Female'} · ${Math.round(heightMm / 10)} cm · build ${build}` };
}
function standardBody(size) {
  const preset = F.AVATAR_PRESETS.find(p => p.size === size) || F.AVATAR_PRESETS[2];
  return { profile: { ...F.DEFAULT_AVATAR_PROFILE }, measurements: structuredClone(preset.measurements), label: `Studio fit model · ${preset.size}` };
}
function chooseBody() {
  if (modelKind === 'yours' && character) body = bodyFromCharacter(character);
  else if (modelKind === 'random') body = body?.random ? body : { ...randomBody(), random: true };
  else body = standardBody($('make-size').value);
  $('make-model-label').textContent = body.label;
}

// ---------------------------------------------------------------- project and history
function remember() { history.push(F.serializeGarment(project)); if (history.length > 40) history.shift(); $('make-undo').disabled = false; }
function undo() { const prev = history.pop(); if (!prev) return; project = F.parseGarment(prev); selected = project.pieces.some(p => p.id === selected) ? selected : project.pieces[0]?.id || null; $('make-undo').disabled = !history.length; changed(); }
function newProject(kind) {
  chooseBody();
  const fitting = { avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) };
  const fabric = project?.fabric;
  project = kind === 'custom' ? { ...F.emptyGarmentProject(), ...fitting } : F.createGarmentTemplate(kind, $('make-size').value, fitting);
  if (fabric) project.fabric = { ...project.fabric, color: fabric.color };
  project.graphics = [];
  history = []; $('make-undo').disabled = true;
  selected = project.pieces[0]?.id || null; tool = kind === 'custom' ? 'draw' : 'select';
  for (const b of $('make-bases').children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  changed();
}
/** Refit the same pattern to a different body: Form grades every piece to the new measurements. */
function refit() {
  chooseBody();
  if (!project) return;
  if (project.kind !== 'custom' && project.pieces.length) {
    try { const graded = F.gradeGarment(project, body.measurements, $('make-size').value); project = { ...graded, avatarProfile: structuredClone(body.profile) }; }
    catch { project = { ...project, avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) }; }
  } else project = { ...project, avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) };
  changed();
}
let drapeTimer = 0;
function changed({ drape = true } = {}) {
  dirty = true; drawPattern(); renderPiecePanel(); renderAudit();
  if (drape) { clearTimeout(drapeTimer); drapeTimer = setTimeout(startDrape, 450); }
}

// ---------------------------------------------------------------- pattern canvas (millimetres, y up)
let viewBox = null, dragging = null, drawing = [];
const piece = id => project.pieces.find(p => p.id === id);
const outline = p => { try { return F.patternOutline(p).points; } catch { return p.points; } };
function layoutBox() {
  if (!project.pieces.length) return { x: -700, y: -900, w: 1400, h: 1500 };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of project.pieces) for (const q of outline(p)) { const X = q.x + p.position.x, Y = -(q.y + p.position.y); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  const pad = 90; return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
}
function toPattern(event, p) {
  const svg = $('make-svg'), pt = svg.createSVGPoint(); pt.x = event.clientX; pt.y = event.clientY;
  const q = pt.matrixTransform(svg.getScreenCTM().inverse());
  return p ? { x: q.x - p.position.x, y: -q.y - p.position.y } : { x: q.x, y: -q.y };
}
function drawPattern() {
  const svg = $('make-svg');
  if (!dragging) { viewBox = layoutBox(); svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); }
  const unit = Math.max(viewBox.w, viewBox.h) / 700; svg.style.setProperty('--u', unit);
  svg.replaceChildren();
  // A 10 cm grid, like pattern paper.
  const grid = s('g', { class: 'mk-grid' });
  for (let x = Math.ceil(viewBox.x / 100) * 100; x < viewBox.x + viewBox.w; x += 100) grid.append(s('line', { x1: x, x2: x, y1: viewBox.y, y2: viewBox.y + viewBox.h }));
  for (let y = Math.ceil(viewBox.y / 100) * 100; y < viewBox.y + viewBox.h; y += 100) grid.append(s('line', { y1: y, y2: y, x1: viewBox.x, x2: viewBox.x + viewBox.w }));
  svg.append(grid);
  for (const p of project.pieces) {
    const g = s('g', { class: 'mk-piece' + (p.id === selected ? ' is-selected' : ''), transform: `translate(${p.position.x} ${-p.position.y})` });
    const pts = outline(p).map(q => `${q.x},${-q.y}`).join(' ');
    const poly = s('polygon', { points: pts, 'data-piece': p.id }); poly.style.setProperty('--fill', project.fabric.color);
    g.append(poly);
    for (const gr of (project.graphics || []).filter(x => x.pieceId === p.id)) {
      const img = s('image', { href: gr.dataUrl, x: gr.x - gr.width / 2, y: -gr.y - gr.height / 2, width: gr.width, height: gr.height, opacity: gr.opacity, transform: `rotate(${-gr.rotation} ${gr.x} ${-gr.y})`, class: 'mk-graphic', 'data-graphic': gr.id, preserveAspectRatio: 'none' });
      g.append(img);
    }
    const label = s('text', { x: 0, y: 0, class: 'mk-label' }); label.textContent = p.name; g.append(label);
    if (p.id === selected && tool === 'select') p.points.forEach((q, i) => g.append(s('circle', { cx: q.x, cy: -q.y, r: 9 * unit, class: 'mk-point', 'data-point': i, 'data-piece': p.id })));
    svg.append(g);
  }
  if (tool === 'draw' && drawing.length) {
    svg.append(s('polyline', { points: drawing.map(q => `${q.x},${-q.y}`).join(' '), class: 'mk-drawing' }));
    drawing.forEach((q, i) => svg.append(s('circle', { cx: q.x, cy: -q.y, r: (i ? 7 : 12) * unit, class: 'mk-draw-point' + (i ? '' : ' is-first') })));
  }
  if (!project.pieces.length && !drawing.length) {
    const t = s('text', { x: viewBox.x + viewBox.w / 2, y: viewBox.y + viewBox.h / 2, class: 'mk-empty' }); t.textContent = 'Click to place points. Click the first point to close the piece.'; svg.append(t);
  }
  for (const b of document.querySelectorAll('[data-make-tool]')) b.setAttribute('aria-pressed', String(b.dataset.makeTool === tool));
}
function onPointerDown(e) {
  const target = e.target;
  if (tool === 'draw') {
    const q = toPattern(e);
    if (drawing.length >= 3 && Math.hypot(q.x - drawing[0].x, q.y - drawing[0].y) < Math.max(viewBox.w, viewBox.h) / 45) return closeDrawing();
    drawing.push(q); drawPattern(); return;
  }
  const pid = target.dataset.piece || target.closest('[data-graphic]')?.parentNode?.querySelector('polygon')?.dataset.piece;
  if (target.dataset.point != null) {
    remember(); dragging = { kind: 'point', piece: target.dataset.piece, index: +target.dataset.point };
  } else if (target.dataset.graphic) {
    const p = piece(target.closest('g').querySelector('polygon').dataset.piece); selected = p.id;
    const gr = project.graphics.find(g => g.id === target.dataset.graphic), q = toPattern(e, p);
    remember(); dragging = { kind: 'graphic', id: gr.id, piece: p.id, dx: gr.x - q.x, dy: gr.y - q.y };
  } else if (pid) {
    selected = pid; const p = piece(pid), q = toPattern(e);
    remember(); dragging = { kind: 'piece', piece: pid, dx: p.position.x - q.x, dy: p.position.y - q.y, moved: false };
  } else { selected = null; }
  $('make-svg').setPointerCapture(e.pointerId); drawPattern(); renderPiecePanel();
}
function onPointerMove(e) {
  if (!dragging) return;
  const p = piece(dragging.piece);
  if (dragging.kind === 'point') {
    const q = toPattern(e, p);
    try { const next = F.movePatternPoint(p, dragging.index, { x: Math.round(q.x), y: Math.round(q.y) }); project = { ...project, pieces: project.pieces.map(x => x.id === p.id ? next : x) }; } catch {}
  } else if (dragging.kind === 'graphic') {
    const q = toPattern(e, p);
    project.graphics = project.graphics.map(g => g.id === dragging.id ? { ...g, x: Math.round(q.x + dragging.dx), y: Math.round(q.y + dragging.dy) } : g);
  } else { const q = toPattern(e); p.position = { x: Math.round(q.x + dragging.dx), y: Math.round(q.y + dragging.dy) }; dragging.moved = true; }
  drawPattern();
}
function onPointerUp() {
  if (!dragging) return;
  const d = dragging; dragging = null;
  if (d.kind === 'point') {
    try { project = F.updatePatternPiece(project, piece(d.piece)); } catch (err) { status(err.message, true); undo(); return; }
    changed();
  } else if (d.kind === 'graphic') changed();
  else { history.pop(); $('make-undo').disabled = !history.length; changed({ drape: false }); }
}
// Double-click an edge to add a point there; double-click a point to remove it (a piece keeps at least three).
function onDoubleClick(e) {
  if (tool !== 'select') return;
  const t = e.target;
  if (t.dataset.point != null) {
    const p = piece(t.dataset.piece); if (p.points.length <= 3) return status('A piece needs at least three points.', true);
    remember(); const i = +t.dataset.point;
    const next = { ...p, points: p.points.filter((_, k) => k !== i), edgeNames: p.edgeNames.filter((_, k) => k !== i), curves: undefined, notches: undefined, gradeRules: undefined };
    applyPieceEdit(next, p); return;
  }
  const pid = t.dataset.piece; if (!pid) return;
  const p = piece(pid), q = toPattern(e, p);
  let best = 0, dist = Infinity;
  p.points.forEach((a, i) => { const b = p.points[(i + 1) % p.points.length], vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy || 1, u = clamp(((q.x - a.x) * vx + (q.y - a.y) * vy) / l, 0, 1), dx = a.x + vx * u - q.x, dy = a.y + vy * u - q.y; const d = dx * dx + dy * dy; if (d < dist) { dist = d; best = i; } });
  remember();
  const points = [...p.points]; points.splice(best + 1, 0, { x: Math.round(q.x), y: Math.round(q.y) });
  const edgeNames = [...p.edgeNames]; edgeNames.splice(best + 1, 0, (p.edgeNames[best] || 'Edge') + ' b');
  applyPieceEdit({ ...p, points, edgeNames, curves: undefined, notches: undefined, gradeRules: undefined }, p);
}
/** Adding or removing points renumbers edges, so that piece's seams are re-made by Form's edge matcher. */
function applyPieceEdit(next, before) {
  try {
    let draft = { ...project, pieces: project.pieces.map(x => x.id === before.id ? next : x), seams: project.seams.filter(sm => sm.a.pieceId !== before.id && sm.b.pieceId !== before.id) };
    draft = F.updatePatternPiece(draft, next);
    try { draft = F.autoBindPatternEdges(draft); } catch {}
    project = draft; changed();
  } catch (err) { history.pop(); status(err.message, true); }
}
function closeDrawing() {
  if (drawing.length < 3) return;
  remember();
  const cx = drawing.reduce((a, q) => a + q.x, 0) / drawing.length, cy = drawing.reduce((a, q) => a + q.y, 0) / drawing.length;
  const n = project.pieces.length + 1, id = 'piece-' + crypto.randomUUID().slice(0, 8);
  const p = { id, name: 'Piece ' + n, role: n === 1 ? 'front' : n === 2 ? 'back' : 'free', points: drawing.map(q => ({ x: Math.round(q.x - cx), y: Math.round(q.y - cy) })), edgeNames: drawing.map((_, i) => 'Edge ' + (i + 1)), grainAngle: 90, seamAllowance: 10, cutQuantity: 1, mirror: false, position: { x: Math.round(cx), y: Math.round(cy) }, rotation: 0 };
  drawing = [];
  try { let draft = { ...project, pieces: [...project.pieces, p] }; draft = F.updatePatternPiece(draft, p); try { draft = F.autoBindPatternEdges(draft); } catch {} project = draft; selected = id; tool = 'select'; changed(); }
  catch (err) { history.pop(); status(err.message, true); drawPattern(); }
}

// ---------------------------------------------------------------- selected piece: name, role, mirror, graphics
function renderPiecePanel() {
  const p = selected && piece(selected), box = $('make-piece');
  if (!p) { box.replaceChildren(h('p', { className: 'fine', textContent: project.pieces.length ? 'Select a piece on the pattern to edit it or put artwork on it.' : 'Draw your first piece, or start from a block above.' })); return; }
  const seams = project.seams.filter(sm => sm.a.pieceId === p.id || sm.b.pieceId === p.id).length;
  const name = h('input', { value: p.name, maxLength: 60, ariaLabel: 'Piece name' });
  name.onchange = () => { remember(); p.name = name.value.trim() || p.name; changed({ drape: false }); };
  const role = h('select', { ariaLabel: 'Where this piece sits on the body' }, ...[['front', 'Front of the body'], ['back', 'Back of the body'], ['free', 'Free (sleeve, panel…)']].map(([v, t]) => h('option', { value: v, textContent: t, selected: p.role === v })));
  role.onchange = () => { remember(); p.role = role.value; changed(); };
  const mirror = h('button', { type: 'button', className: 'ghost', textContent: 'Mirror' }); mirror.onclick = () => { remember(); try { project = F.mirrorPatternPiece(project, p.id, 'x'); changed(); } catch (err) { history.pop(); status(err.message, true); } };
  const del = h('button', { type: 'button', className: 'ghost', textContent: 'Delete piece' }); del.onclick = () => { remember(); project = { ...project, pieces: project.pieces.filter(x => x.id !== p.id), seams: project.seams.filter(sm => sm.a.pieceId !== p.id && sm.b.pieceId !== p.id), graphics: (project.graphics || []).filter(g => g.pieceId !== p.id) }; selected = project.pieces[0]?.id || null; changed(); };
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', className: 'mk-file' }), add = h('label', { className: 'solid mk-add-art' }, file, 'Add artwork to this piece');
  file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) addGraphic(f, p); };
  const list = h('div', { className: 'mk-graphics' });
  for (const g of (project.graphics || []).filter(x => x.pieceId === p.id)) {
    const size = h('input', { type: 'range', min: 20, max: 600, step: 5, value: Math.round(g.width), ariaLabel: 'Artwork width in millimetres' });
    const turn = h('input', { type: 'range', min: -180, max: 180, step: 5, value: g.rotation, ariaLabel: 'Artwork rotation' });
    const set = change => { project.graphics = project.graphics.map(x => x.id === g.id ? { ...x, ...change } : x); drawPattern(); };
    size.oninput = () => { const w = +size.value; set({ width: w, height: w * g.height / g.width }); };
    turn.oninput = () => set({ rotation: +turn.value });
    size.onchange = turn.onchange = () => changed();
    size.onpointerdown = turn.onpointerdown = () => remember();
    const rm = h('button', { type: 'button', className: 'ghost', textContent: 'Remove', ariaLabel: 'Remove ' + g.name }); rm.onclick = () => { remember(); project.graphics = project.graphics.filter(x => x.id !== g.id); changed(); };
    list.append(h('div', { className: 'mk-graphic-row' }, h('img', { src: g.dataUrl, alt: '' }), h('span', { textContent: g.name }), h('label', {}, 'Size ', size), h('label', {}, 'Turn ', turn), rm));
  }
  box.replaceChildren(h('div', { className: 'mk-piece-head' }, name, h('span', { className: 'fine', textContent: `${p.points.length} points · ${seams} seam${seams === 1 ? '' : 's'}` })),
    h('div', { className: 'mk-piece-row' }, role, mirror, del), add, list,
    h('p', { className: 'fine', textContent: 'Drag artwork on the pattern to move it. It stays on this piece as the cloth drapes.' }));
}
/** Any image becomes a PNG on the piece (Form's graphics take PNG), downscaled to 2048 px. */
async function addGraphic(file, p) {
  if (file.size > 12 * 1024 * 1024) return status('Choose an image under 12 MB.', true);
  try {
    const bitmap = await createImageBitmap(file), k = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const c = h('canvas', { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) }); c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
    let dataUrl = c.toDataURL('image/png');
    if (dataUrl.length > 2_700_000) { const k2 = Math.sqrt(2_400_000 / dataUrl.length); c.width = Math.round(c.width * k2); c.height = Math.round(c.height * k2); c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height); dataUrl = c.toDataURL('image/png'); }
    const b = F.patternGraphicBounds(p), width = Math.min(b.width * .5, b.height * .5 * c.width / c.height);
    remember();
    project.graphics = [...(project.graphics || []), { id: crypto.randomUUID(), name: file.name.slice(0, 60), pieceId: p.id, dataUrl, x: Math.round(b.minX + b.width / 2), y: Math.round(b.minY + b.height * .58), width: Math.round(width), height: Math.round(width * c.height / c.width), rotation: 0, opacity: 1 }];
    F.validateGarmentGraphics(project.graphics, new Set(project.pieces.map(x => x.id)));
    changed();
  } catch (err) { status(err.message || 'That image could not be used.', true); }
}

// ---------------------------------------------------------------- 3D drape (Form's cloth solver in a worker)
function initStage() {
  T = window.THREE;
  const el = $('make-3d'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setClearColor(0x000000, 0);
  window.showroomEnableKTX2?.(renderer); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); el.append(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .05, 50); camera.up.set(0, 0, 1);
  scene.add(new T.HemisphereLight(0xfff8ee, 0x6e6458, 1.9));
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-2, -3, 4); scene.add(key);
  const rim = new T.DirectionalLight(0xe8eeff, 1.1); rim.position.set(3, 2.5, 2); scene.add(rim);
  const turn = new T.Group(); scene.add(turn);
  Object.assign(stage, { el, renderer, scene, camera, turn, yaw: .45, pitch: .06, zoom: 1, frame: 0, solver: null, cloth: null, body: null, run: 0 });
  let drag = null;
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: stage.yaw, pitch: stage.pitch }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!drag) return; stage.yaw = drag.yaw + (e.clientX - drag.x) * .01; stage.pitch = clamp(drag.pitch + (e.clientY - drag.y) * .005, -.5, .6); render(); });
  el.addEventListener('pointerup', () => drag = null); el.addEventListener('pointercancel', () => drag = null);
  el.addEventListener('wheel', e => { e.preventDefault(); stage.zoom = clamp(stage.zoom * (e.deltaY > 0 ? .92 : 1.08), .7, 3); render(); }, { passive: false });
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); stage.yaw += d * Math.PI / 8; render(); } });
  new ResizeObserver(() => { const w = el.clientWidth, hh = el.clientHeight; if (!w || !hh) return; renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix(); render(); }).observe(el);
}
function render() {
  if (stage.frame) return;
  stage.frame = requestAnimationFrame(() => {
    stage.frame = 0; const { camera, renderer, scene, turn } = stage;
    turn.rotation.z = stage.yaw;
    // Frame the whole body on a model; frame just the cloth when the garment is shown alone.
    const box = stage.bodyBox, hgt = box ? box.max.z - box.min.z : 1.7;
    const focus = view === 'solo' && stage.focus ? stage.focus : box ? new T.Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, box.min.z + hgt * .52) : new T.Vector3(0, 0, .9);
    const dist = (view === 'solo' && stage.focusSize ? stage.focusSize * 2.2 : hgt * 2.15) / stage.zoom;
    camera.position.set(focus.x, focus.y - dist * Math.cos(stage.pitch), focus.z + dist * Math.sin(stage.pitch)); camera.lookAt(focus);
    renderer.render(scene, camera);
  });
}
let collider = null, colliderKey = '';
async function startDrape() {
  if (!project || !stage.renderer) return;
  const run = ++stage.run;
  stage.solver?.terminate(); stage.solver = null;
  if (stage.cloth) { stage.turn.remove(stage.cloth); stage.cloth.geometry.dispose(); for (const m of [].concat(stage.cloth.material)) { m.map?.dispose(); m.dispose(); } stage.cloth = null; }
  const bodyKey = JSON.stringify([project.avatar, project.avatarProfile]);
  if (bodyKey !== colliderKey || !stage.body) {
    if (stage.body) { stage.turn.remove(stage.body); stage.body.traverse(n => { n.geometry?.dispose(); }); }
    stage.body = F.createBuiltInAvatar(project.avatarProfile, project.avatar).object;
    stage.body.traverse(n => { if (n.isMesh) n.material = new T.MeshStandardMaterial({ color: 0x9a8f86, roughness: .75 }); });
    stage.turn.add(stage.body); stage.bodyBox = new T.Box3().setFromObject(stage.body);
    // Turn about the body's own axis, not the world origin.
    const c = stage.bodyBox.getCenter(new T.Vector3()); stage.turn.position.set(c.x, c.y, 0); for (const n of stage.turn.children) n.position.set(-c.x, -c.y, 0); stage.bodyBox.translate(new T.Vector3(-c.x, -c.y, 0)).translate(new T.Vector3(c.x, c.y, 0));
  }
  stage.body.visible = view === 'model';
  if (!project.pieces.length || !project.seams.length) { status(project.pieces.length ? 'Sew the pieces together to drape them: draw more pieces or press Auto-sew.' : 'Draw a piece to begin.'); render(); return; }
  status('Cutting and sewing the pattern…');
  await new Promise(r => setTimeout(r, 0));
  try {
    if (bodyKey !== colliderKey) { collider = await F.builtInAvatarCollider(project.avatarProfile, project.avatar); colliderKey = bodyKey; }
    if (run !== stage.run) return;
    const topo = F.buildGarmentClothTopology(project, 3, false, true, true);
    const geo = new T.BufferGeometry(), count = topo.inverseMass.length;
    geo.setAttribute('position', new T.BufferAttribute(topo.positions.slice(), 3));
    const uv = new Float32Array(count * 2), owner = new Int32Array(count).fill(-1), mats = [];
    for (const [k, range] of topo.pieceParticleRanges.entries()) {
      const p = project.pieces.find(x => x.id === range.pieceId), b = F.patternGraphicBounds(p);
      for (let i = range.offset; i < range.offset + range.count; i++) { uv.set(F.garmentUV(p, topo.materialCoordinates[i * 2], topo.materialCoordinates[i * 2 + 1], b), i * 2); owner[i] = k; }
      const mat = new T.MeshStandardMaterial({ color: project.fabric.color, roughness: .92, side: T.DoubleSide }); mats.push(mat);
      F.garmentPieceTexture(project, p).then(tex => { if (!tex || run !== stage.run) return tex?.dispose(); tex.anisotropy = 4; mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; render(); }).catch(() => {});
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    // One draw group per pattern piece, so each piece can carry its own printed texture.
    const byPiece = mats.map(() => []), tris = topo.triangles;
    for (let t = 0; t < tris.length; t += 3) byPiece[Math.max(0, owner[tris[t]])].push(tris[t], tris[t + 1], tris[t + 2]);
    const index = []; byPiece.forEach((list, k) => { geo.addGroup(index.length, list.length, k); index.push(...list); });
    geo.setIndex(index); geo.computeVertexNormals();
    stage.cloth = new T.Mesh(geo, mats); stage.turn.add(stage.cloth); stage.cloth.position.copy(stage.body.position); frameGarment(); render();
    const worker = new Worker(new URL('./form/form-fabric-worker.mjs', import.meta.url), { type: 'module' }); stage.solver = worker;
    let frames = 0;
    worker.onmessage = e => {
      if (run !== stage.run || !e.data.positions) return;
      geo.attributes.position.array.set(e.data.positions); geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      if (++frames % 20 === 0) frameGarment();
      render();
      if (frames === 40) status('Draped. Drag to turn it; keep editing the pattern and it re-drapes.');
      if (frames > 240 || (reduced && frames > 60)) { worker.terminate(); if (stage.solver === worker) stage.solver = null; }
    };
    const { positions, triangles, constraints, capsules, solverProfile } = topo;
    worker.postMessage({ type: 'init', runId: String(run), positions, triangles, inverseMass: new Float32Array(topo.inverseMass), layers: new Uint16Array(topo.layers), constraints,
      config: { iterations: 8, selfCollision: false, adaptiveSubsteps: true, maxSubsteps: 4, collisionThickness: solverProfile.collisionThickness, selfCollisionRadius: solverProfile.selfCollisionRadius, dressingGuide: solverProfile.dressingGuide },
      colliders: capsules, meshCollider: collider ? { ...collider, values: collider.values.slice() } : null });
    worker.postMessage({ type: 'start' });
    status('Draping the cloth…');
  } catch (err) { status('This pattern cannot be sewn yet: ' + (err.message || 'check the pieces and seams.'), true); render(); }
}
function frameGarment() {
  if (!stage.cloth) return;
  const box = new T.Box3().setFromObject(stage.cloth); if (box.isEmpty()) return;
  stage.focus = box.getCenter(new T.Vector3()); stage.focusSize = Math.max(.35, box.getSize(new T.Vector3()).length());
}

// ---------------------------------------------------------------- fabric, audit, send to the studio
function renderFabric() {
  const row = $('make-swatches'); row.replaceChildren();
  for (const c of SWATCHES) { const b = h('button', { type: 'button', className: 'mk-swatch', title: c, ariaLabel: 'Fabric colour ' + c }); b.style.background = c; b.onclick = () => setColor(c); row.append(b); }
  const pick = h('input', { type: 'color', value: project?.fabric.color || '#7a1f2b', ariaLabel: 'Pick any fabric colour' }); pick.onchange = () => setColor(pick.value); row.append(pick);
  const fabrics = $('make-fabric'); fabrics.replaceChildren(...F.FABRIC_PRESETS.map(f => h('option', { value: f.id, textContent: f.name })));
  fabrics.onchange = () => { remember(); const f = F.FABRIC_PRESETS.find(x => x.id === fabrics.value); project.fabric = { ...structuredClone(f), color: project.fabric.color }; changed(); };
}
function setColor(c) { remember(); project.fabric = { ...project.fabric, color: c }; changed(); }
function renderAudit() {
  if (!project) return;
  $('make-fabric').value = project.fabric.id;
  try {
    const a = F.auditGarment(project);
    $('make-audit').replaceChildren(
      h('span', {}, h('strong', { textContent: project.pieces.length }), ' pieces'),
      h('span', {}, h('strong', { textContent: project.seams.length }), ' seams'),
      h('span', {}, h('strong', { textContent: Math.round(a.areaCm2 / 100) / 100 + ' m²' }), ' of fabric'),
      h('span', {}, h('strong', { textContent: Math.round(a.estimatedMassGrams) + ' g' }), ' estimated'));
  } catch { $('make-audit').textContent = `${project.pieces.length} pieces · ${project.seams.length} seams`; }
}
function autoSew() {
  remember();
  try { project = F.autoBindPatternEdges(project); status(`${project.seams.length} seams sewn.`); changed(); }
  catch (err) { history.pop(); status(err.message || 'No matching edges were found.', true); }
}
function snapshot() {
  const wasSolo = view, r = stage.renderer; if (!r) return '';
  const c = h('canvas', { width: 720, height: 900 }), ctx = c.getContext('2d');
  ctx.fillStyle = '#efe8da'; ctx.fillRect(0, 0, 720, 900);
  const src = r.domElement, k = Math.min(720 / src.width, 900 / src.height);
  ctx.drawImage(src, (720 - src.width * k) / 2, (900 - src.height * k) / 2, src.width * k, src.height * k); void wasSolo;
  return c.toDataURL('image/jpeg', .82);
}
async function send(e) {
  e.preventDefault();
  const form = $('make-send'), msg = $('make-send-status'), button = form.querySelector('button[type=submit]');
  if (!project.pieces.length) { msg.textContent = 'Draw or choose a garment first.'; return; }
  if (!project.seams.length) { msg.textContent = 'Sew the pieces together first (Auto-sew).'; return; }
  button.disabled = true; msg.textContent = 'Sending your pattern to the studio…';
  try {
    const res = await fetch('/api/lab/commissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      name: form.elements.name.value, email: form.elements.email.value, phone: form.elements.phone.value, size: $('make-size').value, note: form.elements.note.value,
      model: view === 'solo' ? 'solo' : modelKind, project: F.serializeGarment(project), preview: snapshot() }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'The studio could not receive it. Please try again.');
    try { localStorage.setItem('btr-make-commission-' + data.id, JSON.stringify({ id: data.id, key: data.key, at: Date.now() })); } catch {}
    form.replaceChildren(h('p', { className: 'mk-sent' }, h('strong', { textContent: 'Sent to the studio · ' + data.id }), ' We will look over your pattern and email you a quote. Nothing is charged until you accept it.'));
  } catch (err) { msg.textContent = err.message; button.disabled = false; }
}
function status(text, error = false) { const el = $('make-status'); el.textContent = text; el.classList.toggle('is-error', error); }

// ---------------------------------------------------------------- mount
let mounted = false;
export async function mountMake() {
  if (mounted) { stage.renderer && render(); return; } mounted = true;
  status('Loading the pattern studio…');
  try { F = await import('./form/form-fabric.mjs'); }
  catch { status('The pattern studio could not load. Please refresh.', true); mounted = false; return; }
  character = findCharacter();
  $('make-size').replaceChildren(...SIZES.map(z => h('option', { value: z, textContent: z, selected: z === 'M' })));
  for (const [k, label] of BASES) { const b = h('button', { type: 'button', textContent: label }); b.dataset.kind = k; b.onclick = () => newProject(k); $('make-bases').append(b); }
  const yours = $('make-model').querySelector('[value=yours]'); if (!character) { yours.disabled = true; yours.textContent = 'Your model (make one in the showroom)'; modelKind = 'random'; $('make-model').value = 'random'; } else modelKind = 'yours';
  $('make-model').onchange = () => { modelKind = $('make-model').value; if (modelKind === 'random') body = null; refit(); };
  $('make-reroll').onclick = () => { modelKind = 'random'; $('make-model').value = 'random'; body = null; refit(); };
  $('make-size').onchange = () => { if (modelKind === 'standard') refit(); else changed(); };
  for (const b of document.querySelectorAll('[data-make-view]')) b.onclick = () => { view = b.dataset.makeView; for (const x of document.querySelectorAll('[data-make-view]')) x.setAttribute('aria-pressed', String(x === b)); document.querySelector('.make-panel').dataset.view = view; if (stage.body) stage.body.visible = view === 'model'; $('make-model-wrap').hidden = view !== 'model'; render(); };
  for (const b of document.querySelectorAll('[data-make-tool]')) b.onclick = () => { tool = b.dataset.makeTool; drawing = []; drawPattern(); };
  $('make-undo').onclick = undo; $('make-autosew').onclick = autoSew; $('make-redrape').onclick = startDrape;
  $('make-front').onclick = () => { stage.yaw = 0; render(); }; $('make-back').onclick = () => { stage.yaw = Math.PI; render(); };
  const svg = $('make-svg'); svg.addEventListener('pointerdown', onPointerDown); svg.addEventListener('pointermove', onPointerMove); svg.addEventListener('pointerup', onPointerUp); svg.addEventListener('pointercancel', onPointerUp); svg.addEventListener('dblclick', onDoubleClick);
  addEventListener('keydown', e => { if (document.querySelector('.make-panel')?.hidden) return; if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); undo(); } if (e.key === 'Escape' && drawing.length) { drawing = []; drawPattern(); } });
  $('make-send').onsubmit = send;
  try { initStage(); } catch { status('3D is unavailable on this device; the pattern still works.', true); }
  project = { fabric: { color: '#7a1f2b' } };
  newProject('tshirt'); renderFabric(); renderAudit();
  window.btrMake = { get project() { return project; }, F, stage, startDrape };
}
