// The Garment Lab · Make your garment.
// Pattern drafting, sewing and cloth drape come from Form Studio's Fabric Studio (site/form/form-fabric.mjs, built
// from armonon/form-studio by tools/lab/form-fabric/). This file is the lab's own interface around it:
// start from a block, reshape or draw pattern pieces, place artwork on a piece, see the cloth fall on a body
// (your Eden character's proportions, a random body, or the garment alone), then send it to the studio for a quote.
import { openCreator } from './lab-character.mjs?v=7';
import { loadFabric, createFittingRoom, newRandomModel, fitTemplateLength, bodyVariant } from './lab-fitting.mjs?v=11';
import { patternSvg } from './lab-admin-commissions.mjs?v=2';
const $ = id => document.getElementById(id);
import { ARTWORK_POOL, artworkThumb, PICKER_TAGS } from '/labkit/artwork-pool.mjs';
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
const BASES = [['tshirt', 'T-shirt'], ['hoodie', 'Hoodie'], ['shorts', 'Shorts'], ['trousers', 'Trousers'], ['skirt', 'Skirt'], ['dress', 'Dress'], ['custom', 'Blank page']];
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const SWATCHES = ['#f2efe6', '#1b1a18', '#7a1f2b', '#2f3d2c', '#415b79', '#b9a27a', '#c9473b', '#6d6966'];

let F = null, project = null, history = [], future = [], selected = null, tool = 'select', room = null;
let userView = null, symmetric = true, pendingSew = null, fitMapOn = false;
// Artwork tool: the graphic being placed (archive item or upload), the graphic selected on the pattern, drawer filters.
let artPick = null, selGraphic = null, artFilter = 'All', artQuery = '', artShown = 48;
const DRAFT_KEY = 'btr-make-draft-v1';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const startDrape = () => room?.drape(project);

// ---------------------------------------------------------------- project and history
function remember() { history.push(F.serializeGarment(project)); if (history.length > 60) history.shift(); future = []; syncHistory(); }
function syncHistory() { $('make-undo').disabled = !history.length; $('make-redo').disabled = !future.length; }
function undo() { const prev = history.pop(); if (!prev) return; future.push(F.serializeGarment(project)); project = F.parseGarment(prev); selected = project.pieces.some(p => p.id === selected) ? selected : project.pieces[0]?.id || null; syncHistory(); changed(); }
// A refused edit goes back to the state before it without becoming something to redo.
function revert() { const prev = history.pop(); if (prev) project = F.parseGarment(prev); syncHistory(); drawPattern(); renderPiecePanel(); }
function redo() { const next = future.pop(); if (!next) return; history.push(F.serializeGarment(project)); project = F.parseGarment(next); selected = project.pieces.some(p => p.id === selected) ? selected : project.pieces[0]?.id || null; syncHistory(); changed(); }
async function newProject(kind, { standard = false } = {}) {
  // A block is cut to the measurements of the very body it drapes on (see bodyVariant): a dress cut to another build of
  // the same character (6 mm across the shoulders apart) tore open at the hips.
  const body = room && (room.body || !standard) ? await room.prepareBody(bodyVariant(kind)) : { measurements: F.AVATAR_PRESETS[2].measurements, profile: F.DEFAULT_AVATAR_PROFILE };
  const fitting = { avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) };
  const fabric = project?.fabric, before = project?.pieces ? project : null;
  project = kind === 'custom' ? { ...F.emptyGarmentProject(), ...fitting } : fitTemplateLength(F.createGarmentTemplate(kind, $('make-size').value, fitting), body);
  if (fabric) project.fabric = { ...project.fabric, color: fabric.color };
  project.graphics = carryGraphics(before, project);
  history = []; future = []; syncHistory(); userView = null; pendingSew = null;
  selected = project.pieces[0]?.id || null; selGraphic = null; tool = kind === 'custom' ? 'draw' : 'select'; renderArtDrawer();
  for (const b of $('make-bases').children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  changed();
}
/** Refit the same pattern to a different body: Form grades every piece to the new measurements. */
async function refit() {
  if (!room) return;
  const body = await room.prepareBody(bodyVariant(project?.kind));
  if (!project?.pieces) return;
  if (project.kind !== 'custom' && project.pieces.length) {
    try { const graded = F.gradeGarment(project, body.measurements, $('make-size').value); project = fitTemplateLength({ ...graded, avatarProfile: structuredClone(body.profile) }, body); }
    catch (err) { console.warn('Lab refit:', err?.message); project = fitTemplateLength({ ...project, avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) }, body); }
  } else project = { ...project, avatar: structuredClone(body.measurements), avatarProfile: structuredClone(body.profile) };
  changed();
}
let drapeTimer = 0;
let saveTimer = 0;
function changed({ drape = true } = {}) {
  drawPattern(); renderPiecePanel(); renderAudit();
  // Drafts are kept on this device, so a design survives a refresh.
  clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ at: Date.now(), project: F.serializeGarment(project) })); } catch { try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ at: Date.now(), project: F.serializeGarment({ ...project, graphics: [] }) })); } catch {} } }, 600);
  if (drape) { clearTimeout(drapeTimer); drapeTimer = setTimeout(startDrape, 450); }
}

// ---------------------------------------------------------------- pattern canvas (millimetres, y up)
let viewBox = null, dragging = null, drawing = [], hold = null;
const pointers = new Map();
// Touch: points are drawn larger, and press-and-hold stands in for double-click (add a point on an edge, remove a point).
const coarse = matchMedia('(pointer: coarse)').matches;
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
  if (!dragging || dragging.kind === 'pan' || dragging.kind === 'pinch') { viewBox = userView || layoutBox(); svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); }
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
    // Artwork is printed inside the piece: clipped to its outline, the way it will be cut.
    const mine = (project.graphics || []).filter(x => x.pieceId === p.id);
    if (mine.length) {
      const clip = s('clipPath', { id: 'mk-clip-' + p.id }); clip.append(s('polygon', { points: pts })); g.append(clip);
      const art = s('g', { 'clip-path': `url(#mk-clip-${p.id})` });
      for (const gr of mine) art.append(s('image', { href: gr.dataUrl, x: gr.x - gr.width / 2, y: -gr.y - gr.height / 2, width: gr.width, height: gr.height, opacity: gr.opacity, transform: `rotate(${-gr.rotation} ${gr.x} ${-gr.y})`, class: 'mk-graphic', 'data-graphic': gr.id, preserveAspectRatio: 'none' }));
      g.append(art);
      const sel = mine.find(x => x.id === selGraphic);
      if (sel && (tool === 'select' || tool === 'art')) {
        const box = s('g', { transform: `rotate(${-sel.rotation} ${sel.x} ${-sel.y})` }), hw = sel.width / 2, hh = sel.height / 2, r = (coarse ? 14 : 8) * unit;
        box.append(s('rect', { x: sel.x - hw, y: -sel.y - hh, width: sel.width, height: sel.height, class: 'mk-graphic-box' }),
          s('line', { x1: sel.x, y1: -sel.y - hh, x2: sel.x, y2: -sel.y - hh - 34 * unit, class: 'mk-handle-line' }),
          s('circle', { cx: sel.x, cy: -sel.y - hh - 34 * unit, r, class: 'mk-graphic-turn', 'data-grotate': sel.id, 'data-piece': p.id }),
          s('rect', { x: sel.x + hw - r, y: -sel.y + hh - r, width: r * 2, height: r * 2, class: 'mk-graphic-size', 'data-gresize': sel.id, 'data-piece': p.id }));
        g.append(box);
      }
    }
    const label = s('text', { x: 0, y: 0, class: 'mk-label' }); label.textContent = p.name; g.append(label);
    // Edges: seams drawn in their seam's colour (the matching edge on the other piece has the same colour and number),
    // edge lengths on the selected piece, and wide invisible hit lines for the Sew and Curve tools.
    p.points.forEach((_, i) => {
      let pts; try { pts = F.samplePatternEdge(p, i); } catch { return; }
      const d = pts.map((q, k) => (k ? 'L' : 'M') + q.x + ' ' + (-q.y)).join(' ');
      const si = seamIndex(p.id, i);
      if (si >= 0) { const e = s('path', { d, class: 'mk-seam' }); e.style.setProperty('--seam', seamColor(si)); g.append(e); }
      if (pendingSew && pendingSew.pieceId === p.id && pendingSew.edgeIndex === i) g.append(s('path', { d, class: 'mk-edge-pending' }));
      if (tool === 'sew' || tool === 'curve') g.append(s('path', { d, class: 'mk-edge-hit', 'data-edge': i, 'data-piece': p.id }));
      const mid = pts[Math.floor(pts.length / 2)] || pts[0], a = pts[0], b = pts[pts.length - 1];
      const tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1, off = 14 * unit;
      if (p.id === selected) {
        let len = 0; try { len = F.patternEdgeLength(p, i); } catch {}
        if (len > 25) { const t = s('text', { x: mid.x + ty / tl * off, y: -(mid.y - tx / tl * off), class: 'mk-measure' }); t.textContent = (len / 10).toFixed(1); g.append(t); }
      }
      if (si >= 0 && (p.id === selected || tool === 'sew')) { const t = s('text', { x: mid.x - ty / tl * off * 1.4, y: -(mid.y + tx / tl * off * 1.4), class: 'mk-seam-no' }); t.textContent = String(si + 1); t.style.setProperty('--seam', seamColor(si)); g.append(t); }
    });
    if (p.id === selected && tool === 'select') {
      for (const c of p.curves || []) {
        const a = p.points[c.edgeIndex], b = p.points[(c.edgeIndex + 1) % p.points.length];
        g.append(s('line', { x1: a.x, y1: -a.y, x2: c.c1.x, y2: -c.c1.y, class: 'mk-handle-line' }), s('line', { x1: b.x, y1: -b.y, x2: c.c2.x, y2: -c.c2.y, class: 'mk-handle-line' }));
        for (const k of ['c1', 'c2']) g.append(s('rect', { x: c[k].x - 7 * unit, y: -c[k].y - 7 * unit, width: 14 * unit, height: 14 * unit, class: 'mk-handle', 'data-handle': k, 'data-curve': c.edgeIndex, 'data-piece': p.id }));
      }
      p.points.forEach((q, i) => g.append(s('circle', { cx: q.x, cy: -q.y, r: (coarse ? 16 : 9) * unit, class: 'mk-point', 'data-point': i, 'data-piece': p.id })));
    }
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
  svg.dataset.tool = tool;
  $('make-hint').textContent = (coarse ? TOUCH_HINTS : HINTS)[tool] || '';
}
const HINTS = {
  select: 'Drag a point to reshape (snaps to 5 mm; hold Alt for free) · double-click or press-and-hold an edge to add a point, a point to remove it · drag a curve handle to bend an edge · drag empty paper to pan, scroll or pinch to zoom.',
  draw: 'Click to place points. Click the first point to close the piece. Esc cancels.',
  curve: 'Click an edge to curve it, then drag its two handles. Click a curved edge again to straighten it.',
  sew: 'Click one edge, then the edge it sews to. Click a sewn edge to unpick that seam. Matching seams share a colour and number.',
  art: 'Pick a graphic (or upload your own), then click any piece to print it there; click again to add more. Drag artwork to move it, its corner to resize, its top handle to turn it; Delete removes it, arrow keys nudge. You can also drop an image file straight onto a piece.'
};
const TOUCH_HINTS = {
  select: 'Drag a point to reshape (snaps to 5 mm) · press and hold an edge to add a point, a point to remove it · drag a curve handle to bend an edge · drag empty paper to pan, pinch to zoom.',
  draw: 'Tap to place points. Tap the first point to close the piece.',
  curve: 'Tap an edge to curve it, then drag its two handles. Tap a curved edge again to straighten it.',
  sew: 'Tap one edge, then the edge it sews to. Tap a sewn edge to unpick that seam. Matching seams share a colour and number.',
  art: 'Pick a graphic (or upload your own), then tap any piece to print it there. Drag artwork to move it, its corner to resize, its top handle to turn it.'
};
const seamColor = i => `hsl(${(i * 47) % 360} 70% 38%)`;
function seamIndex(pieceId, edge) { return project.seams.findIndex(sm => (sm.a.pieceId === pieceId && sm.a.edgeIndex === edge) || (sm.b.pieceId === pieceId && sm.b.edgeIndex === edge)); }
function onPointerDown(e) {
  clearTimeout(hold?.timer); hold = null;
  if (e.pointerType !== 'mouse' && tool === 'select' && (e.target.dataset.point != null || e.target.dataset.piece)) {
    const target = e.target, x = e.clientX, y = e.clientY;
    hold = { x, y, timer: setTimeout(() => {
      if (!hold) return; hold = null;
      if (dragging) { const d = dragging; dragging = null; history.pop(); $('make-undo').disabled = !history.length; if (d.kind === 'piece') {} }
      onDoubleClick({ target, clientX: x, clientY: y });
      navigator.vibrate?.(15);
    }, 550) };
  }
  const target = e.target;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; if (dragging && dragging.kind !== 'pan') history.pop(); dragging = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), view: { ...viewBox } }; clearTimeout(hold?.timer); hold = null; return; }
  if (tool === 'sew' && target.dataset.edge != null) { sewClick(target.dataset.piece, +target.dataset.edge); return; }
  if (tool === 'curve' && target.dataset.edge != null) { curveClick(target.dataset.piece, +target.dataset.edge); return; }
  if (target.dataset.gresize || target.dataset.grotate) {
    const gr = project.graphics.find(g => g.id === (target.dataset.gresize || target.dataset.grotate)), p = piece(target.dataset.piece), q = toPattern(e, p);
    remember(); dragging = { kind: target.dataset.gresize ? 'gresize' : 'grotate', id: gr.id, piece: p.id, d0: Math.hypot(q.x - gr.x, q.y - gr.y) || 1, w0: gr.width, ratio: gr.height / gr.width };
    $('make-svg').setPointerCapture(e.pointerId); return;
  }
  if (tool === 'art' && !target.dataset.graphic) {
    const pid = target.dataset.piece;
    if (!pid) { selGraphic = null; drawPattern(); return; }
    if (!artPick) { status('Pick a graphic from the artwork drawer first.'); return; }
    const p = piece(pid); selected = pid; placeArt(artPick, p, toPattern(e, p)); return;
  }
  if (target.dataset.handle) { remember(); dragging = { kind: 'handle', piece: target.dataset.piece, edge: +target.dataset.curve, key: target.dataset.handle }; $('make-svg').setPointerCapture(e.pointerId); return; }
  if (tool === 'draw') {
    const q = toPattern(e);
    if (drawing.length >= 3 && Math.hypot(q.x - drawing[0].x, q.y - drawing[0].y) < Math.max(viewBox.w, viewBox.h) / 45) return closeDrawing();
    drawing.push(q); drawPattern(); return;
  }
  const pid = target.dataset.piece || target.closest('g.mk-piece')?.querySelector('polygon')?.dataset.piece;
  if (target.dataset.point != null) {
    remember(); dragging = { kind: 'point', piece: target.dataset.piece, index: +target.dataset.point };
    const p = piece(target.dataset.piece), xs = p.points.map(q => q.x), axis = (Math.min(...xs) + Math.max(...xs)) / 2, me = p.points[dragging.index];
    // A point's mirror partner: the point nearest its reflection across the piece's centre line, within 3 mm.
    let best = -1, dist = 3; p.points.forEach((q, k) => { const d = Math.hypot(q.x - (2 * axis - me.x), q.y - me.y); if (d < dist) { dist = d; best = k; } });
    Object.assign(dragging, { axis, mirror: best >= 0 ? best : null });
  } else if (target.dataset.graphic) {
    const p = piece(target.closest('g.mk-piece').querySelector('polygon').dataset.piece); selected = p.id; selGraphic = target.dataset.graphic;
    const gr = project.graphics.find(g => g.id === target.dataset.graphic), q = toPattern(e, p);
    remember(); dragging = { kind: 'graphic', id: gr.id, piece: p.id, dx: gr.x - q.x, dy: gr.y - q.y };
  } else if (pid) {
    selected = pid; selGraphic = null; const p = piece(pid), q = toPattern(e);
    remember(); dragging = { kind: 'piece', piece: pid, dx: p.position.x - q.x, dy: p.position.y - q.y, moved: false };
  } else {
    // Empty paper: pan the view (a click without moving deselects).
    dragging = { kind: 'pan', view: { ...viewBox }, from: { x: e.clientX, y: e.clientY }, moved: false };
  }
  $('make-svg').setPointerCapture(e.pointerId); drawPattern(); renderPiecePanel();
}
function onPointerMove(e) {
  if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) { clearTimeout(hold.timer); hold = null; }
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!dragging) return;
  if (dragging.kind === 'pinch') {
    if (pointers.size < 2) return; const [a, b] = [...pointers.values()], k = dragging.dist / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y));
    zoomTo(dragging.view, k, dragging.view.x + dragging.view.w / 2, dragging.view.y + dragging.view.h / 2); return;
  }
  if (dragging.kind === 'pan') {
    const dx = e.clientX - dragging.from.x, dy = e.clientY - dragging.from.y; if (Math.hypot(dx, dy) > 3) dragging.moved = true; if (!dragging.moved) return;
    const r = $('make-svg').getBoundingClientRect(), v = dragging.view, sc = Math.max(v.w / r.width, v.h / r.height);
    userView = { ...v, x: v.x - dx * sc, y: v.y - dy * sc }; drawPattern(); return;
  }
  const p = piece(dragging.piece);
  if (dragging.kind === 'gresize' || dragging.kind === 'grotate') {
    const gr = project.graphics.find(g => g.id === dragging.id), q = toPattern(e, p);
    let change;
    if (dragging.kind === 'gresize') { const w = clamp(Math.round(dragging.w0 * Math.hypot(q.x - gr.x, q.y - gr.y) / dragging.d0), 10, 1500); change = { width: w, height: Math.round(w * dragging.ratio) }; }
    else { let a = Math.atan2(q.y - gr.y, q.x - gr.x) * 180 / Math.PI - 90; if (!e.altKey) a = Math.round(a / 15) * 15; a = ((a + 540) % 360) - 180; change = { rotation: Math.round(a) }; }
    project.graphics = project.graphics.map(g => g.id === dragging.id ? { ...g, ...change } : g); dragging.moved = true; drawPattern(); return;
  }
  if (dragging.kind === 'handle') {
    const q = toPattern(e, p), curves = (p.curves || []).map(c => c.edgeIndex === dragging.edge ? { ...c, [dragging.key]: { x: Math.round(q.x), y: Math.round(q.y) } } : c);
    tryStep({ ...p, curves }); return;
  }
  if (dragging.kind === 'point') {
    const q = toPattern(e, p), snap = v => e.altKey ? Math.round(v) : Math.round(v / 5) * 5;
    const target = { x: snap(q.x), y: snap(q.y) };
    try {
      let next = F.movePatternPoint(p, dragging.index, target);
      // Symmetric pieces: the mirror point across the piece's centre line follows.
      if (symmetric && dragging.mirror != null && dragging.mirror !== dragging.index) next = F.movePatternPoint(next, dragging.mirror, { x: Math.round(2 * dragging.axis - target.x), y: target.y });
      tryStep(next); return;
    } catch {}
  } else if (dragging.kind === 'graphic') {
    const q = toPattern(e, p);
    project.graphics = project.graphics.map(g => g.id === dragging.id ? { ...g, x: Math.round(q.x + dragging.dx), y: Math.round(q.y + dragging.dy) } : g); dragging.moved = true;
  } else { const q = toPattern(e); p.position = { x: Math.round(q.x + dragging.dx), y: Math.round(q.y + dragging.dy) }; dragging.moved = true; }
  drawPattern();
}
/** One step of a point or handle drag: kept only if the outline stays valid, so a drag stops at the last good shape. */
function tryStep(next) {
  dragging.moved = true;
  try { F.updatePatternPiece(project, next); } catch (err) { if (!dragging.warned) { dragging.warned = true; status(err.message || 'That would make the outline cross itself.', true); } return; }
  if (dragging.warned) { dragging.warned = false; status('Reshaping…'); }
  project = { ...project, pieces: project.pieces.map(x => x.id === next.id ? next : x) }; drawPattern();
}
function onPointerUp(e) {
  clearTimeout(hold?.timer); hold = null;
  if (e?.pointerId != null) pointers.delete(e.pointerId);
  if (!dragging) return;
  const d = dragging; dragging = null;
  if (d.kind === 'pan') { if (!d.moved) { selected = null; drawPattern(); renderPiecePanel(); } return; }
  if (d.kind === 'pinch') return;
  if (d.kind === 'handle' || d.kind === 'point') {
    if (!d.moved) { revert(); return; }
    try { project = F.updatePatternPiece(project, piece(d.piece)); } catch (err) { status(err.message, true); revert(); return; }
    changed();
  } else if (d.kind === 'graphic' || d.kind === 'gresize' || d.kind === 'grotate') { if (!d.moved) { revert(); return; } changed(); }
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
function zoomTo(v, k, cx, cy) {
  const w = clamp(v.w * k, 120, 6000), h2 = w * v.h / v.w, kk = w / v.w;
  userView = { x: cx - (cx - v.x) * kk, y: cy - (cy - v.y) * kk, w, h: h2 }; drawPattern();
}
function onWheel(e) {
  e.preventDefault(); const svg = $('make-svg'), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform(svg.getScreenCTM().inverse()); zoomTo(viewBox, e.deltaY > 0 ? 1.12 : 1 / 1.12, q.x, q.y);
}
function fitView() { userView = null; drawPattern(); }
/** Sew tool: first edge, then the edge it joins. Clicking a sewn edge with nothing pending unpicks that seam. */
function sewClick(pieceId, edge) {
  const si = seamIndex(pieceId, edge);
  if (!pendingSew && si >= 0) { remember(); const sm = project.seams[si]; project = { ...project, seams: project.seams.filter((_, k) => k !== si) }; status(`Unpicked ${sm.name || 'the seam'}.`); changed(); return; }
  if (!pendingSew) { pendingSew = { pieceId, edgeIndex: edge }; status('Now click the edge it sews to.'); drawPattern(); return; }
  if (pendingSew.pieceId === pieceId && pendingSew.edgeIndex === edge) { pendingSew = null; drawPattern(); return; }
  remember();
  try {
    const a = pendingSew, b = { pieceId, edgeIndex: edge }, used = r => sm => !((sm.a.pieceId === r.pieceId && sm.a.edgeIndex === r.edgeIndex) || (sm.b.pieceId === r.pieceId && sm.b.edgeIndex === r.edgeIndex));
    project = F.bindPatternEdges({ ...project, seams: project.seams.filter(used(a)).filter(used(b)) }, a, b);
    const la = F.patternEdgeLength(piece(a.pieceId), a.edgeIndex), lb = F.patternEdgeLength(piece(b.pieceId), b.edgeIndex);
    status(`Sewn: ${(la / 10).toFixed(1)} cm to ${(lb / 10).toFixed(1)} cm${Math.abs(la - lb) > 5 ? ` · ${(Math.abs(la - lb) / 10).toFixed(1)} cm is eased in` : ''}.`);
    pendingSew = null; changed();
  } catch (err) { history.pop(); pendingSew = null; status(err.message || 'Those edges cannot be sewn.', true); drawPattern(); }
}
/** Curve tool: bend a straight edge (handles at a third and two thirds, bowed 15 mm outward); a curved edge straightens. */
function curveClick(pieceId, edge) {
  const p = piece(pieceId), has = (p.curves || []).some(c => c.edgeIndex === edge);
  remember();
  let curves;
  if (has) curves = p.curves.filter(c => c.edgeIndex !== edge);
  else {
    const a = p.points[edge], b = p.points[(edge + 1) % p.points.length], cx = p.points.reduce((t, q) => t + q.x, 0) / p.points.length, cy = p.points.reduce((t, q) => t + q.y, 0) / p.points.length;
    let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny; }
    const at = t => ({ x: Math.round(a.x + (b.x - a.x) * t + nx * 15), y: Math.round(a.y + (b.y - a.y) * t + ny * 15) });
    curves = [...(p.curves || []), { edgeIndex: edge, c1: at(1 / 3), c2: at(2 / 3) }];
  }
  try { project = F.updatePatternPiece(project, { ...p, curves }); selected = pieceId; tool = 'select'; status(has ? 'Edge straightened.' : 'Edge curved: drag its two handles to shape it.'); changed(); }
  catch (err) { history.pop(); status(err.message, true); }
}
/** Shape controls on blocks: body length, body width, sleeve length, applied to the matching pieces together. */
function shape(kind, delta) {
  const torso = p => p.stockPlacement?.region === 'torso', sleeve = p => p.stockPlacement?.region === 'sleeve';
  remember();
  let draft = project;
  try {
    for (const p of project.pieces) {
      // One mapping per control, applied to the outline points and to curve handles alike, so curved edges keep their shape.
      const ys = p.points.map(q => q.y), xs = p.points.map(q => q.x), neck = i => /^(neck|attach-hood)/.test(p.edgeNames[i] || '');
      let map;
      if (kind === 'length' && torso(p)) { const top = Math.max(...ys), bottom = Math.min(...ys), pivot = top - (top - bottom) * .4; map = q => q.y < pivot ? { ...q, y: Math.round(q.y - delta * (pivot - q.y) / (pivot - bottom)) } : q; }
      else if (kind === 'width' && torso(p)) {
        // The neckline keeps its place; the sides move out or in.
        const c = (Math.min(...xs) + Math.max(...xs)) / 2, half = (Math.max(...xs) - Math.min(...xs)) / 2;
        map = q => ({ ...q, x: Math.round(q.x + Math.sign(q.x - c) * delta * Math.min(1, Math.abs(q.x - c) / half)) });
      }
      else if (kind === 'sleeve' && sleeve(p)) { const cuff = Math.min(...ys), capBottom = [...ys].sort((x, y) => x - y)[2]; map = q => q.y < capBottom ? { ...q, y: Math.round(q.y - delta * (capBottom - q.y) / Math.max(1, capBottom - cuff)) } : q; }
      else continue;
      const keep = i => kind === 'width' && neck(i);
      const points = p.points.map((q, i) => keep(i) ? q : map(q));
      const curves = p.curves?.map(c => keep(c.edgeIndex) && keep((c.edgeIndex + 1) % p.points.length) ? c : { ...c, c1: map(c.c1), c2: map(c.c2) });
      draft = F.updatePatternPiece(draft, { ...p, points, curves });
    }
    project = draft; changed();
  } catch (err) { history.pop(); status(err.message, true); }
}
async function exportSvg() {
  const svg = await patternSvg(project), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const a = h('a', { href: url, download: (project.name || 'garment').replace(/[^\w-]+/g, '-') + '-pattern.svg' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function savedDraft() { try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); return d?.project ? d : null; } catch { return null; } }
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
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', className: 'mk-file' }), upload = h('label', { className: 'ghost mk-add-art' }, file, 'Upload artwork');
  const archive = h('button', { type: 'button', className: 'solid mk-add-art', textContent: 'Add artwork from the archive' }); archive.onclick = () => { setTool('art'); $('make-art').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  const add = h('div', { className: 'mk-piece-row' }, archive, upload);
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
    const rm = h('button', { type: 'button', className: 'ghost', textContent: 'Remove', ariaLabel: 'Remove ' + g.name }); rm.onclick = () => removeGraphic(g.id);
    list.append(h('div', { className: 'mk-graphic-row' }, h('img', { src: g.dataUrl, alt: '' }), h('span', { textContent: g.name }), h('label', {}, 'Size ', size), h('label', {}, 'Turn ', turn), rm));
  }
  // Seams on this piece: both lengths, the ease between them, and a way to unpick.
  const seamList = h('div', { className: 'mk-seams' });
  project.seams.forEach((sm, si) => {
    if (sm.a.pieceId !== p.id && sm.b.pieceId !== p.id) return;
    const pa = piece(sm.a.pieceId), pb = piece(sm.b.pieceId); let la = 0, lb = 0; try { la = F.patternEdgeLength(pa, sm.a.edgeIndex); lb = F.patternEdgeLength(pb, sm.b.edgeIndex); } catch {}
    const diff = Math.abs(la - lb), dot = h('span', { className: 'mk-seam-dot', textContent: String(si + 1) }); dot.style.setProperty('--seam', seamColor(si));
    const rm = h('button', { type: 'button', className: 'ghost', textContent: 'Unpick', ariaLabel: 'Unpick seam ' + (si + 1) }); rm.onclick = () => { remember(); project = { ...project, seams: project.seams.filter((_, k) => k !== si) }; changed(); };
    seamList.append(h('div', { className: 'mk-seam-row' + (diff > 15 ? ' is-off' : '') }, dot, h('span', { textContent: `${pa.name} ↔ ${pb.name}` }), h('span', { className: 'mk-seam-len', textContent: `${(la / 10).toFixed(1)} / ${(lb / 10).toFixed(1)} cm${diff > 5 ? ` · ease ${(diff / 10).toFixed(1)}` : ''}` }), rm));
  });
  const step = (label, kind, d) => { const b = h('button', { type: 'button', className: 'ghost', textContent: label }); b.onclick = () => shape(kind, d); return b; };
  const hasTorso = project.pieces.some(x => x.stockPlacement?.region === 'torso'), hasSleeve = project.pieces.some(x => x.stockPlacement?.region === 'sleeve');
  const shapes = hasTorso ? h('div', { className: 'mk-shape' }, h('span', { className: 'field-label', textContent: 'Shape the garment' }),
    h('div', { className: 'mk-shape-row' }, h('span', { textContent: 'Length' }), step('− 2 cm', 'length', -20), step('+ 2 cm', 'length', 20)),
    h('div', { className: 'mk-shape-row' }, h('span', { textContent: 'Width' }), step('− 1 cm', 'width', -10), step('+ 1 cm', 'width', 10)),
    hasSleeve ? h('div', { className: 'mk-shape-row' }, h('span', { textContent: 'Sleeves' }), step('− 2 cm', 'sleeve', -20), step('+ 2 cm', 'sleeve', 20)) : null) : null;
  box.replaceChildren(h('div', { className: 'mk-piece-head' }, name, h('span', { className: 'fine', textContent: `${p.points.length} points · ${seams} seam${seams === 1 ? '' : 's'}` })),
    h('div', { className: 'mk-piece-row' }, role, mirror, del), shapes, seams ? h('span', { className: 'field-label', textContent: 'Seams on this piece' }) : null, seamList, add, list,
    h('p', { className: 'fine', textContent: 'Drag artwork on the pattern to move it; select it for corner (size) and top (turn) handles. It is printed inside the piece and stays on it as the cloth drapes and as you reshape.' }));
}
let nudgeTimer = 0;
/**
 * Artwork follows a change of block: each graphic moves to the new piece with the same name, or the same body region
 * and side, keeping its place relative to the piece and its size relative to the piece's width.
 */
function carryGraphics(from, to) {
  if (!from?.graphics?.length || !to.pieces.length) return [];
  const key = p => (p.stockPlacement?.region || '') + ':' + p.role;
  const out = [];
  for (const g of from.graphics) {
    const a = from.pieces.find(p => p.id === g.pieceId); if (!a) continue;
    const b = to.pieces.find(p => p.name === a.name) || to.pieces.find(p => key(p) === key(a)) || to.pieces.find(p => p.role === a.role);
    if (!b) continue;
    try {
      const ba = F.patternGraphicBounds(a), bb = F.patternGraphicBounds(b), k = bb.width / ba.width;
      out.push({ ...g, pieceId: b.id, x: Math.round(bb.minX + (g.x - ba.minX) / ba.width * bb.width), y: Math.round(bb.minY + (g.y - ba.minY) / ba.height * bb.height), width: Math.round(g.width * k), height: Math.round(g.height * k) });
    } catch {}
  }
  return out.slice(0, 32);
}
function setTool(t) { tool = t; drawing = []; pendingSew = null; if (t !== 'select' && t !== 'art') selGraphic = null; renderArtDrawer(); drawPattern(); }
function removeGraphic(id) { if (!project.graphics?.some(g => g.id === id)) return; remember(); project.graphics = project.graphics.filter(g => g.id !== id); if (selGraphic === id) selGraphic = null; changed(); }

/**
 * Any image as an embedded PNG (Form's graphics take PNG), with transparent margins trimmed so the art is placed by what
 * is visible, at most `max` pixels across and under Form's 2.8 MB per-graphic limit.
 */
async function imagePng(source, max = 1600) {
  const blob = source instanceof Blob ? source : await (await fetch(source)).blob();
  if (blob.size > 12 * 1024 * 1024) throw new Error('Choose an image under 12 MB.');
  const bmp = await createImageBitmap(blob), probe = h('canvas', { width: bmp.width, height: bmp.height }), pc = probe.getContext('2d', { willReadFrequently: true });
  pc.drawImage(bmp, 0, 0);
  const px = pc.getImageData(0, 0, bmp.width, bmp.height).data; let x0 = bmp.width, y0 = bmp.height, x1 = -1, y1 = -1;
  for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) if (px[(y * bmp.width + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = bmp.width - 1; y1 = bmp.height - 1; }
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1; let k = Math.min(1, max / Math.max(sw, sh)), dataUrl;
  const c = h('canvas');
  for (let tries = 0; tries < 4; tries++) {
    c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
    c.getContext('2d').drawImage(probe, x0, y0, sw, sh, 0, 0, c.width, c.height); dataUrl = c.toDataURL('image/png');
    if (dataUrl.length <= 2_600_000) break; k *= Math.sqrt(2_400_000 / dataUrl.length);
  }
  return { dataUrl, ratio: c.height / c.width };
}
/** Prints `item` (an archive graphic or { file, name }) on piece `p`, centred at `at` (pattern millimetres), sized to sit inside the piece. */
async function placeArt(item, p, at) {
  if ((project.graphics || []).length >= 32) return status('A garment takes up to 32 pieces of artwork.', true);
  status('Placing ' + (item.display || item.name) + '…');
  try {
    const art = await imagePng(item.file || '/images/breakthyrule/graphics/full/' + item.id + '.webp');
    const b = F.patternGraphicBounds(p);
    let width = Math.min(b.width * .45, 260); if (width * art.ratio > b.height * .45) width = b.height * .45 / art.ratio;
    const g = { id: crypto.randomUUID(), name: String(item.display || item.name || 'Artwork').slice(0, 60), pieceId: p.id, dataUrl: art.dataUrl, x: Math.round(at?.x ?? b.minX + b.width / 2), y: Math.round(at?.y ?? b.minY + b.height * .58), width: Math.round(width), height: Math.round(width * art.ratio), rotation: 0, opacity: 1 };
    const next = [...(project.graphics || []), g];
    F.validateGarmentGraphics(next, new Set(project.pieces.map(x => x.id)));
    remember(); project.graphics = next; selGraphic = g.id; selected = p.id;
    status(`${g.name} printed on ${p.name}. Drag it to move, its corner to resize, the top handle to turn it.`);
    changed();
  } catch (err) { status(err.message || 'That image could not be used.', true); }
}
/** The artwork drawer under the toolbar (Artwork tool): the Break Thy Rule archive, searchable by name and theme, and uploads. */
function renderArtDrawer() {
  const box = $('make-art'); if (!box) return;
  box.hidden = tool !== 'art'; if (box.hidden) return;
  if (!box.dataset.built) {
    box.dataset.built = '1';
    const q = h('input', { type: 'search', placeholder: 'Search the archive', ariaLabel: 'Search the artwork archive', className: 'mk-art-search' });
    q.oninput = () => { artQuery = q.value.trim().toLowerCase(); artShown = 48; fillArt(); };
    const tags = h('div', { className: 'mk-art-tags', role: 'group', ariaLabel: 'Themes' }, ...['All', ...PICKER_TAGS].map(t => { const b = h('button', { type: 'button', textContent: t }); b.dataset.tag = t; b.onclick = () => { artFilter = t; artShown = 48; fillArt(); }; return b; }));
    const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', className: 'mk-file' }), up = h('label', { className: 'ghost mk-art-upload' }, file, 'Upload your own');
    file.onchange = () => { const f = file.files[0]; file.value = ''; if (!f) return; artPick = { file: f, name: f.name.replace(/\.[a-z]+$/i, ''), thumb: URL.createObjectURL(f) }; fillArt(); status('Now click a piece to print ' + artPick.name + ' on it.'); };
    box.append(h('div', { className: 'mk-art-head' }, q, up), tags, h('p', { className: 'fine mk-art-picked', id: 'make-art-picked' }), h('div', { className: 'mk-art-grid', id: 'make-art-grid' }));
  }
  fillArt();
}
function fillArt() {
  for (const b of $('make-art').querySelectorAll('[data-tag]')) b.setAttribute('aria-pressed', String(b.dataset.tag === artFilter));
  $('make-art-picked').textContent = artPick ? `Placing: ${artPick.display || artPick.name} · click a piece to print it` : 'Pick a graphic, then click a piece.';
  const items = ARTWORK_POOL.filter(a => !a.explicit && (artFilter === 'All' || a.tags?.includes(artFilter) || (artFilter === 'From the collection' && a.collection)) && (!artQuery || (a.display || a.name).toLowerCase().includes(artQuery)));
  const grid = $('make-art-grid');
  const cells = items.slice(0, artShown).map(a => {
    const b = h('button', { type: 'button', className: 'mk-art-item', title: a.display || a.name, ariaLabel: 'Use ' + (a.display || a.name), draggable: true }, h('img', { src: artworkThumb(a.id), alt: '', loading: 'lazy', decoding: 'async' }));
    b.setAttribute('aria-pressed', String(artPick?.id === a.id));
    b.onclick = () => { artPick = a; fillArt(); status('Now click a piece to print ' + (a.display || a.name) + ' on it.'); };
    b.ondragstart = e => { e.dataTransfer.setData('text/x-btr-art', a.id); e.dataTransfer.effectAllowed = 'copy'; };
    return b;
  });
  if (artPick?.file) cells.unshift(h('button', { type: 'button', className: 'mk-art-item', ariaPressed: 'true', title: artPick.name }, h('img', { src: artPick.thumb, alt: '' })));
  if (items.length > artShown) { const more = h('button', { type: 'button', className: 'ghost mk-art-more', textContent: `Show more (${items.length - artShown})` }); more.onclick = () => { artShown += 48; fillArt(); }; cells.push(more); }
  if (!cells.length) cells.push(h('p', { className: 'fine', textContent: 'Nothing in the archive matches that.' }));
  grid.replaceChildren(...cells);
}
/** Upload from the piece panel: placed in the middle of the piece. */
function addGraphic(file, p) { return placeArt({ file, name: file.name.replace(/\.[a-z]+$/i, '') }, p, null); }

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
async function send(e) {
  e.preventDefault();
  const form = $('make-send'), msg = $('make-send-status'), button = form.querySelector('button[type=submit]');
  if (!project.pieces.length) { msg.textContent = 'Draw or choose a garment first.'; return; }
  if (!project.seams.length) { msg.textContent = 'Sew the pieces together first (Auto-sew).'; return; }
  button.disabled = true; msg.textContent = 'Sending your pattern to the studio…';
  try {
    const res = await fetch('/api/lab/commissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      name: form.elements.name.value, email: form.elements.email.value, phone: form.elements.phone.value, size: $('make-size').value, note: form.elements.note.value,
      model: room?.view === 'solo' ? 'solo' : room?.model, project: F.serializeGarment(project), preview: room?.snapshot() || '' }) });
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
  if (mounted) { room?.render(); return; } mounted = true;
  status('Loading the pattern studio…');
  try { F = await loadFabric(); }
  catch { status('The pattern studio could not load. Please refresh.', true); mounted = false; return; }
  $('make-size').replaceChildren(...SIZES.map(z => h('option', { value: z, textContent: z, selected: z === 'M' })));
  for (const [k, label] of BASES) { const b = h('button', { type: 'button', textContent: label }); b.dataset.kind = k; b.onclick = () => newProject(k); $('make-bases').append(b); }
  try { room = createFittingRoom($('make-3d'), { onStatus: status, onLabel: t => { $('make-model-label').textContent = t; }, size: () => $('make-size').value,
    onPick: id => { selected = id; tool = 'select'; drawPattern(); renderPiecePanel(); status(`${piece(id)?.name || 'Piece'} selected on the pattern.`); } }); }
  catch { status('3D is unavailable on this device; the pattern still works.', true); }
  const yours = $('make-model').querySelector('[value=yours]');
  if (!room?.character) { yours.disabled = true; yours.textContent = 'Your model (create one)'; $('make-model').value = 'random'; $('make-edit-character').textContent = 'Create your character'; }
  $('make-model').onchange = () => { room?.setModel($('make-model').value); refit(); };
  $('make-reroll').onclick = () => { $('make-model').value = 'random'; room?.setModel('random'); newRandomModel(); refit(); };
  // Edit character: the showroom's dressing chamber, over the Lab. A saved character becomes Your model at once.
  $('make-edit-character').onclick = () => openCreator({ onSaved: c => {
    yours.disabled = false; yours.textContent = 'Your model'; $('make-model').value = 'yours'; $('make-edit-character').textContent = 'Edit character';
    room?.setCharacter(c); refit();
  } }).catch(err => status(err.message || 'The dressing chamber could not open.', true));
  $('make-size').onchange = () => { if (room?.model === 'standard') refit(); else if (project.kind !== 'custom') newProject(project.kind); };
  for (const b of document.querySelectorAll('[data-make-view]')) b.onclick = () => {
    for (const x of document.querySelectorAll('[data-make-view]')) x.setAttribute('aria-pressed', String(x === b));
    document.querySelector('.make-panel').dataset.view = b.dataset.makeView; $('make-model-wrap').hidden = b.dataset.makeView !== 'model'; room?.setView(b.dataset.makeView);
  };
  for (const b of document.querySelectorAll('[data-make-tool]')) b.onclick = () => setTool(b.dataset.makeTool);
  // Images dropped on the pattern: a file, or a graphic dragged from the artwork drawer, lands where it is dropped.
  $('make-svg').addEventListener('dragover', e => { if ([...e.dataTransfer.types].some(t => t === 'Files' || t === 'text/x-btr-art')) e.preventDefault(); });
  $('make-svg').addEventListener('drop', e => {
    e.preventDefault();
    const pid = e.target.dataset?.piece || e.target.closest?.('g.mk-piece')?.querySelector('polygon')?.dataset.piece;
    if (!pid) { status('Drop artwork onto a piece.', true); return; }
    const p = piece(pid), at = toPattern(e, p), id = e.dataTransfer.getData('text/x-btr-art'), file = e.dataTransfer.files?.[0];
    const item = id ? ARTWORK_POOL.find(a => a.id === id) : file && /^image\//.test(file.type) ? { file, name: file.name } : null;
    if (item) { selected = pid; placeArt(item, p, at); }
  });
  $('make-undo').onclick = undo; $('make-redo').onclick = redo; $('make-autosew').onclick = autoSew; $('make-redrape').onclick = startDrape;
  $('make-fit-view').onclick = fitView; $('make-export').onclick = () => exportSvg().catch(() => status('The pattern could not be exported.', true));
  $('make-symmetric').onclick = () => { symmetric = !symmetric; $('make-symmetric').setAttribute('aria-pressed', String(symmetric)); };
  $('make-fitmap').onclick = () => { fitMapOn = !fitMapOn; $('make-fitmap').setAttribute('aria-pressed', String(fitMapOn)); $('make-fitmap-legend').hidden = !fitMapOn; const r = room?.setFitMap(fitMapOn); if (r) status(`Fit map: ${Math.round(r.tightShare * 100)}% of the cloth is stretched more than 2%. Red is tight, blue is eased.`); };
  $('make-front').onclick = () => room?.turnTo('front'); $('make-back').onclick = () => room?.turnTo('back');
  const svg = $('make-svg'); svg.addEventListener('wheel', onWheel, { passive: false }); svg.addEventListener('pointerdown', onPointerDown); svg.addEventListener('pointermove', onPointerMove); svg.addEventListener('pointerup', onPointerUp); svg.addEventListener('pointercancel', onPointerUp); svg.addEventListener('dblclick', onDoubleClick);
  addEventListener('keydown', e => {
    if (document.querySelector('.make-panel')?.hidden || e.target.closest?.('input,textarea,select')) return;
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && k === 'y') { e.preventDefault(); redo(); return; }
    if (mod) return;
    if (e.key === 'Escape') { drawing = []; pendingSew = null; drawPattern(); return; }
    if (selGraphic && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); removeGraphic(selGraphic); return; }
    if (selGraphic && e.key.startsWith('Arrow')) {
      e.preventDefault(); const step = e.shiftKey ? 20 : 5, dx = { ArrowLeft: -step, ArrowRight: step }[e.key] || 0, dy = { ArrowUp: step, ArrowDown: -step }[e.key] || 0;
      if (!e.repeat) remember(); project.graphics = project.graphics.map(g => g.id === selGraphic ? { ...g, x: g.x + dx, y: g.y + dy } : g); drawPattern(); clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => changed(), 400); return;
    }
    const t = { v: 'select', p: 'draw', c: 'curve', s: 'sew', a: 'art' }[k]; if (t) { setTool(t); return; }
    if (k === 'f') fitView();
  });
  $('make-send').onsubmit = send;
  project = { fabric: { color: '#7a1f2b' } };
  // The pattern appears at once on a standard body; when the character is built, the pattern is refitted to it.
  const draft = savedDraft();
  await newProject('tshirt', { standard: true }); renderFabric(); renderAudit();
  if (draft) {
    const b = h('button', { type: 'button', className: 'solid', textContent: 'Restore your last design' });
    b.onclick = () => { try { remember(); project = F.parseGarment(draft.project); selected = project.pieces[0]?.id || null; userView = null; b.remove(); renderFabric(); changed(); status('Your last design is back.'); } catch { status('That draft could not be opened.', true); b.remove(); } };
    $('make-bases').append(b);
  }
  if (room) room.prepareBody().then(() => refit()).catch(() => {});
  window.btrMake = { get project() { return project; }, get body() { return room?.body; }, room, F, shape, sewClick, curveClick, redo, undo };
}
