// The Garment Lab · Make your garment.
// Pattern drafting, sewing and cloth drape come from Form Studio's Fabric Studio (site/form/form-fabric.mjs, built
// from armonon/form-studio by tools/lab/form-fabric/). This file is the lab's own interface around it:
// start from a block, reshape or draw pattern pieces, place artwork on a piece, see the cloth fall on a body
// (your Eden character's proportions, a random body, or the garment alone), then send it to the studio for a quote.
import { openCreator } from './lab-character.mjs?v=17';
import { loadFabric, createFittingRoom, newRandomModel, fitTemplateLength, bodyVariant, widen, EASE } from './lab-fitting.mjs?v=114';
import { FABRICS, fabricFacts } from './lab-fabrics.mjs?v=1';
import { pieceMarks, seamReport, productionCheck, allowanceOf, patternSvg, patternDxf, patternPdf, nestSvg, nestDxf, nestPdf, pleatSeam, pleats as pleatsOn, fabricNeeded, openingLine, buttonsOn } from './lab-pattern-marks.mjs?v=11';
import * as B from './lab-blocks.mjs?v=3';
const $ = id => document.getElementById(id);
import * as Bank from './lab-pattern-bank.mjs?v=31';
import * as Mirror from './lab-mirror.mjs?v=2';
import * as T from './lab-techpack.mjs?v=6';
// The same test the fitting room makes before it hands a drafted block to the Lab's own launcher.
const LAUNCH_PARTS = new Set(['front', 'back', 'sleeve', 'cuff', 'hemband', 'neckband', 'hood', 'leg-front', 'leg-back', 'waistband', 'skirt-front', 'skirt-back']);
const launchable = pr => !!pr?.draft && pr.pieces.every(p => p.role === 'facing' || LAUNCH_PARTS.has(p.part));
import { ARTWORK_POOL, artworkThumb, PICKER_TAGS } from '/labkit/artwork-pool.mjs';
import { normalizeItem, priceItem } from '/labkit/pricing.mjs';
import { madeFacts, MADE_GARMENTS, isCotton, ZIP_PULLS, PULL_FINISHES, TRIM_PRICES, zipPull, pullCents } from '/labkit/made.mjs';
import { OFFERINGS } from '/labkit/catalog.mjs';
import { cart, labStatus, money } from '/site/cart-store.mjs?v=site-audit-1';
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => { const n = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
// The starting blocks are drafted by lab-blocks.mjs; lab.html carries the same buttons.
const BASES = [...B.BLOCKS.map(b => [b.id, b.label]), ['custom', 'Blank page']];
const SIZES = [...B.BLOCK_SIZES];
const SWATCHES = ['#f2efe6', '#1b1a18', '#7a1f2b', '#2f3d2c', '#415b79', '#b9a27a', '#c9473b', '#6d6966'];

let F = null, project = null, history = [], future = [], selected = null, tool = 'select', room = null;
let mirrorSaid = false, userView = null, symmetric = true, pendingSew = null, fitMapOn = false, wantLook = null;
// The 3D view flies to a piece picked on the pattern (or added from the bank, once its drape shows it).
// Mirror: a left piece and its right twin (sleeves, cuffs, pockets, a Mirror copy) take the same edits.
const twinFor = p => symmetric && p ? Mirror.twinOf(project, p) : null;
const lookAt = id => { if (!room || !id) return; wantLook = room.look?.(id) ? null : id; };
// Artwork tool: the graphic being placed (archive item or upload), the graphic selected on the pattern, drawer filters.
let artPick = null, selGraphic = null, artFilter = 'All', artQuery = '', artShown = 48;
// The selected point on the selected piece (its index), production marks on or off, the copied piece.
let selPoint = null, marksOn = true, clipboard = null;
const DRAFT_KEY = 'btr-make-draft-v1', EARLIER_KEY = 'btr-make-earlier-v1';
// Cut for: 'body' (made to the model's own measurements) or a standard size (XS–XXL), which is draped on the model so
// a size that is too small reads tight. An order always carries a standard size: the nearest one when made to measure.
let cutFor = 'body', sizeTouched = false;
// Fit: Slim, Regular or Relaxed (EASE in lab-fitting.mjs).
let ease = 'regular';
const measure = () => cutFor === 'body' ? null : B.bodyOfSize(cutFor);
/** The standard size nearest a body, by chest (hip for legwear), the way a size chart is read. */
function nearestSize(m, kind = project?.kind) {
  if (!m) return 'M';
  return B.nearestBlockSize(m, kind);
}
// A pattern reopened from the cart keeps the size it was ordered in until a new one is picked.
let savedSize = null, opening = false;
const orderSize = kind => savedSize ? savedSize : cutFor === 'body' ? nearestSize(room?.body?.measurements || project?.avatar, kind) : cutFor;
/** What a drafted block is cut to: the model's own measurements, or a standard size from the grade table. */
let handX = 0, followEnds = 0;
/** Piece `id` is being reshaped: the cloth on the model follows. On a phone, where the pattern hides the 3D view, that view
 *  shows small in the corner away from the finger meanwhile, and for 2.5 seconds after (`is-following` in lab-make.css). */
function follow(id) {
  const make = $('make'); room?.live(project, id);
  if (make.dataset.phone === 'pattern' && !make.classList.contains('is-following')) make.classList.toggle('follow-left', handX > innerWidth / 2);
  make.classList.add('is-following'); clearTimeout(followEnds); followEnds = setTimeout(() => make.classList.remove('is-following'), 2500);
}
const cutTo = (body, kind) => { const own = cutFor === 'body' && !savedSize && room?.body === body; return { size: orderSize(kind), body: own ? body.measurements : null, torso: own ? Math.round((body.torsoDrop || 0) * 1000) : 0 }; };
/** A pattern begun from a drafted block, for another size, body or fit: drafted again, with every change to it kept. */
function redraft(to) {
  const next = F.parseGarment(F.serializeGarment({ ...B.regrade(project, to), graphics: [] }));
  next.graphics = carryGraphics(project, next); return next;
}
/** The Fit card follows the pattern that undo, a draft or a link brings back. */
function syncFit() { const d = project?.draft; if (!d) return; ease = d.options?.fit || ease; if (!savedSize) cutFor = d.body ? 'body' : d.size; }
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A drape that waited (for the body) gives way when an edit has already scheduled the next one.
const startDrape = () => { clearTimeout(drapeTimer); drapeTimer = 0; return room?.drape(project, { stale: () => !!drapeTimer }); };

// ---------------------------------------------------------------- project and history
// The starting block on the table while nobody has changed it: another body gets it cut afresh, not graded from this one.
// `origin` is the same for a garment handed over from Design: as it came, before it was graded to anybody.
let block = '', origin = null;
function remember() { drafted = true; block = ''; origin = null; history.push(F.serializeGarment(project)); if (history.length > 60) history.shift(); future = []; syncHistory(); }
function syncHistory() { $('make-undo').disabled = !history.length; $('make-redo').disabled = !future.length; }
function undo() { const prev = history.pop(); if (!prev) return; future.push(F.serializeGarment(project)); project = F.parseGarment(prev); selected = project.pieces.some(p => p.id === selected) ? selected : project.pieces[0]?.id || null; syncHistory(); syncFit(); changed(); }
// A refused edit goes back to the state before it without becoming something to redo.
function revert() { const prev = history.pop(); if (prev) project = F.parseGarment(prev); syncHistory(); drawPattern(); renderPiecePanel(); }
function redo() { const next = future.pop(); if (!next) return; history.push(F.serializeGarment(project)); project = F.parseGarment(next); selected = project.pieces.some(p => p.id === selected) ? selected : project.pieces[0]?.id || null; syncHistory(); syncFit(); changed(); }
const formKind = id => B.BLOCKS.find(b => b.id === id)?.kind || id;
async function newProject(kind, { standard = false, keep = false } = {}) {
  // A block is cut to the measurements of the very body it drapes on (see bodyVariant): a dress cut to another build of
  // the same character (6 mm across the shoulders apart) tore open at the hips.
  const body = room && (room.body || !standard) ? await room.prepareBody(bodyVariant(formKind(kind))) : { measurements: F.AVATAR_PRESETS[2].measurements, profile: F.DEFAULT_AVATAR_PROFILE };
  const fitting = { avatar: structuredClone(measure() || body.measurements), avatarProfile: structuredClone(body.profile) };
  const fabric = project?.fabric, before = project?.pieces ? project : null;
  // Another block picked by hand can be undone, back to the pattern that was on the table.
  if (keep && before) remember();
  const empty = { ...F.emptyGarmentProject(), ...fitting };
  project = kind === 'custom' ? empty : B.draftBlock(kind, { ...cutTo(body, kind), options: { fit: ease }, base: empty, fabric: structuredClone(F.FABRIC_PRESETS.find(f => f.id === B.fabricOf(kind)) || F.FABRIC_PRESETS[0]) });
  if (fabric) project.fabric = { ...project.fabric, color: fabric.color };
  project.graphics = carryGraphics(before, project);
  userView = null; pendingSew = null; block = kind === 'custom' ? '' : kind; origin = null;
  selected = project.pieces[0]?.id || null; selGraphic = null; tool = kind === 'custom' ? 'draw' : 'select'; renderArtDrawer();
  // Another garment is seen whole, from the front: the last one's close-up would fill the view with cloth.
  room?.resetView?.('front'); wantLook = null;
  changed();
}
/** Refit the same pattern to a different body: Form grades every piece to the new measurements. */
async function refit() {
  if (!room) return;
  const body = await room.prepareBody(bodyVariant(project?.kind));
  if (!project?.pieces) return;
  if (project.draft) {
    if (!savedSize) try { project = { ...redraft(cutTo(body)), avatarProfile: structuredClone(body.profile) }; } catch (err) { console.warn('Lab refit:', err?.message); }
  } else if (savedSize) { /* already cut to the size in the cart: drape it as it is */ }
  else if (project.kind !== 'custom' && project.pieces.length) {
    const target = measure() || body.measurements;
    try { const graded = F.gradeGarment(origin || project, target, orderSize()); project = fitTemplateLength({ ...graded, avatarProfile: structuredClone(body.profile) }, body); }
    catch (err) { console.warn('Lab refit:', err?.message); project = fitTemplateLength({ ...project, avatar: structuredClone(target), avatarProfile: structuredClone(body.profile) }, body); }
  } else project = { ...project, avatar: structuredClone(measure() || body.measurements), avatarProfile: structuredClone(body.profile) };
  if (!sizeTouched && cutFor !== 'body') cutFor = 'body';
  renderFit(); changed();
}
// Drafts are kept on this device, so a design survives a refresh. Only the visitor's own work is kept: the starting
// block never takes a draft's place, and a draft that was not reopened is put aside before another one is written.
let waiting = null;
function saveDraft() {
  saveTimer = 0;
  if (!drafted || !project?.pieces) return;
  if (waiting) { try { localStorage.setItem(EARLIER_KEY, JSON.stringify(waiting)); } catch {} waiting = null; }
  const write = p => localStorage.setItem(DRAFT_KEY, JSON.stringify({ at: Date.now(), project: F.serializeGarment(p), cutFor, sizeTouched, ease }));
  try { write(project); } catch { try { write({ ...project, graphics: [] }); status('This browser is out of room, so the artwork is not kept in your draft. Download the design file to keep everything.', true); } catch {} }
}
// Leaving the page does not wait for the pause above.
addEventListener('pagehide', () => { if (saveTimer) { clearTimeout(saveTimer); saveDraft(); } });
/** Opens a kept draft just as it was: the same cut, size and fit. */
function openDraft(d) {
  project = F.parseGarment(d.project); block = ''; origin = null; drafted = true;
  if (d.cutFor === 'body' || SIZES.includes(d.cutFor)) { cutFor = d.cutFor; sizeTouched = !!d.sizeTouched; }
  if (EASE[d.ease] != null) ease = d.ease;
  selected = project.pieces[0]?.id || null; selPoint = null; selGraphic = null; userView = null; renderFabric(); changed();
}
let drapeTimer = 0;
let saveTimer = 0;
function changed({ drape = true, soon = false } = {}) {
  // Bands from the pattern bank (collars, cuffs, hem bands, waistbands) follow their edges' lengths.
  if (drape && project?.pieces?.some(p => p.bank)) { try { project = Bank.refresh(F, project); } catch (err) { console.warn('Lab bank refresh:', err?.message); } }
  drawPattern(); renderBank(); renderPiecePanel(); renderFit(); renderTrims(); renderAudit(); renderCheck(); renderBuy(); markSwatch();
  // Start from shows the block this pattern is, however it got here (a new block, Design, a saved link, a draft, undo).
  for (const b of $('make-bases').children) if (b.dataset.kind) b.setAttribute('aria-pressed', String(b.dataset.kind === (project.block || project.kind)));
  if (drafted) { clearTimeout(saveTimer); saveTimer = setTimeout(saveDraft, 600); }
  if (drape) { clearTimeout(drapeTimer); drapeTimer = setTimeout(startDrape, soon ? 120 : 450); }
}

// ---------------------------------------------------------------- pattern canvas (millimetres, y up)
let viewBox = null, dragging = null, drawing = [], hold = null;
const pointers = new Map();
// Touch: points are drawn larger, and press-and-hold stands in for double-click (add a point on an edge, remove a point).
const coarse = matchMedia('(pointer: coarse)').matches;
const piece = id => project.pieces.find(p => p.id === id);
const outline = p => { try { return F.patternOutline(p).points; } catch { return p.points; } };
/** The points to show at a given spacing (pattern mm): the selected one, then each that is at least `gap` from every
 *  point already shown, corners (the sharpest turns) first. */
function reachablePoints(points, gap, keep) {
  const n = points.length, turn = i => { const a = points[(i + n - 1) % n], b = points[i], c = points[(i + 1) % n];
    const u = Math.atan2(b.y - a.y, b.x - a.x), v = Math.atan2(c.y - b.y, c.x - b.x); let d = Math.abs(v - u); if (d > Math.PI) d = 2 * Math.PI - d; return d; };
  const order = points.map((_, i) => i).sort((a, b) => (b === keep) - (a === keep) || turn(b) - turn(a)), out = [];
  for (const i of order) if (out.every(j => Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y) >= gap)) out.push(i);
  return out.sort((a, b) => a - b);
}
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
  // The selected piece's twin is outlined too, so Mirror shows which piece will follow.
  const twinId = dragging?.twin?.piece.id || (selected && !dragging ? twinFor(piece(selected))?.piece.id : null) || null;
  if (!dragging || dragging.kind === 'pan' || dragging.kind === 'pinch') { viewBox = userView || layoutBox(); svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); }
  const unit = Math.max(viewBox.w, viewBox.h) / 700; svg.style.setProperty('--u', unit);
  // One screen pixel in pattern millimetres (the drawing is fitted, so the smaller scale wins): point dots keep the
  // same size on a phone as on a desk, and fingers get a larger invisible target round each.
  const rect = svg.getBoundingClientRect(), px = rect.width > 40 ? Math.max(viewBox.w / rect.width, viewBox.h / rect.height) : unit;
  svg.replaceChildren();
  let off = new Map(); try { for (const r of seamReport(F, project)) if (r.state === 'mismatch' && !r.dart) off.set(r.index, r); } catch {}
  // Pieces the 3D fitting leaves out: none on a drafted block the Lab's launcher places whole (lab-launch.mjs canLaunch);
  // facings and pockets laid on the cloth (`applied`) are cut, not draped, so never loose.
  let unplaced = new Set(); try { if (!launchable(project)) { const plan = F.placementPlan(project); unplaced = new Set([...plan].filter(([k, v]) => v.type === 'none' && piece(k)?.role !== 'facing').map(([k]) => k)); } } catch {}
  // A 10 cm grid, like pattern paper.
  // The drawing is fitted and centred, so the canvas shows more than the view box along one side: rule all of it.
  const grid = s('g', { class: 'mk-grid' }), seen = rect.width > 40 ? { w: rect.width * px, h: rect.height * px } : viewBox;
  const gx = viewBox.x - (seen.w - viewBox.w) / 2, gy = viewBox.y - (seen.h - viewBox.h) / 2;
  for (let x = Math.ceil(gx / 100) * 100; x < gx + seen.w; x += 100) grid.append(s('line', { x1: x, x2: x, y1: gy, y2: gy + seen.h }));
  for (let y = Math.ceil(gy / 100) * 100; y < gy + seen.h; y += 100) grid.append(s('line', { y1: y, y2: y, x1: gx, x2: gx + seen.w }));
  svg.append(grid);
  const defs = s('defs'), mk = s('marker', { id: 'mk-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' });
  mk.append(s('path', { d: 'M0 0L10 5L0 10z', class: 'mk-arrowhead' })); defs.append(mk); svg.append(defs);
  for (const p of project.pieces) {
    const g = s('g', { class: 'mk-piece' + (p.id === selected ? ' is-selected' : p.id === twinId ? ' is-twin' : ''), transform: `translate(${p.position.x} ${-p.position.y})` });
    const pts = outline(p).map(q => `${q.x},${-q.y}`).join(' ');
    // Production marks: the cutting line (seam allowance) outside the sewing line, notches, grainline, dart drill holes.
    let marks = null;
    if (marksOn) { try { marks = pieceMarks(F, project, p); } catch {} }
    if (marks) g.append(s('polygon', { points: marks.cut.map(q => `${q.x},${-q.y}`).join(' '), class: 'mk-cut' }));
    const poly = s('polygon', { points: pts, 'data-piece': p.id }); poly.style.setProperty('--fill', project.fabric.color);
    g.append(poly);
    // A front that opens: its centre front and the buttons down it (cut as two fronts in the pattern files).
    const opening = p.bank?.opening && openingLine(p);
    if (opening) {
      g.append(s('line', { x1: 0, y1: -opening.top.y, x2: 0, y2: -opening.bottom.y, class: 'mk-cf' + (opening.kind === 'zip' ? ' is-zip' : '') }));
      for (const q of buttonsOn(opening, project.pieces.some(x => x.bank?.style === 'shirt' && x.bank?.open))) g.append(s('circle', { cx: q.x, cy: -q.y, r: 5.75, class: 'mk-button' }));
    }
    if (marks) {
      for (const [a, b] of marks.notches) g.append(s('line', { x1: a.x, y1: -a.y, x2: b.x, y2: -b.y, class: 'mk-notch' }));
      g.append(s('line', { x1: marks.grain.a.x, y1: -marks.grain.a.y, x2: marks.grain.b.x, y2: -marks.grain.b.y, class: 'mk-grain', 'marker-start': 'url(#mk-arrow)', 'marker-end': 'url(#mk-arrow)' }));
      for (const d of marks.darts) g.append(s('circle', { cx: d.drill.x, cy: -d.drill.y, r: 3 * unit, class: 'mk-drill' }));
      for (const q of marks.pleats) for (const [k, [a, b]] of [q.fold, q.place].entries()) g.append(s('line', { x1: a.x, y1: -a.y, x2: b.x, y2: -b.y, class: k ? 'mk-pleat' : 'mk-pleat is-fold' }));
    }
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
    // Pockets from the bank are drawn where they sit on this piece (dashed); drag one to move it.
    for (const pk of project.pieces) {
      if (pk.place?.type !== 'patch' || pk.place.host !== p.id) continue;
      const o = Bank.patchOutline(project, pk, outline); if (!o) continue;
      g.append(s('polygon', { points: o.points.map(q => `${q.x},${-q.y}`).join(' '), class: 'mk-patch' + (pk.id === selected ? ' is-selected' : ''), 'data-patch': pk.id }));
    }
    // A piece the cloth cannot place (sewn to nothing on the body) is drawn dashed: it is left out of the fitting.
    if (unplaced.has(p.id)) poly.classList.add('is-loose');
    // The name sits in the middle of the piece (its area's centre), never across an edge.
    const mid = (() => { let a = 0, cx = 0, cy = 0; p.points.forEach((q, i) => { const r = p.points[(i + 1) % p.points.length], c = q.x * r.y - r.x * q.y; a += c; cx += (q.x + r.x) * c; cy += (q.y + r.y) * c; });
      return Math.abs(a) > 1e-6 ? { x: cx / (3 * a), y: cy / (3 * a) } : { x: p.points.reduce((t, q) => t + q.x, 0) / p.points.length, y: p.points.reduce((t, q) => t + q.y, 0) / p.points.length }; })();
    const label = s('text', { x: mid.x, y: -mid.y, class: 'mk-label' }); label.textContent = p.name; g.append(label);
    // On a narrow piece the name shrinks to 70% of the piece's widest span (the font is monospace, about 0.6 em a letter).
    { const xs = p.points.map(q => q.x), fit = (Math.max(...xs) - Math.min(...xs)) * .7 / (.6 * Math.max(1, p.name.length)); if (fit < 14 * unit) label.style.fontSize = Math.max(fit, 7 * unit) + 'px'; }
    // Edges: seams drawn in their seam's colour (the matching edge on the other piece has the same colour and number),
    // edge lengths on the selected piece, and wide invisible hit lines for the Sew and Curve tools.
    p.points.forEach((_, i) => {
      let pts; try { pts = F.samplePatternEdge(p, i); } catch { return; }
      const d = pts.map((q, k) => (k ? 'L' : 'M') + q.x + ' ' + (-q.y)).join(' ');
      const si = seamIndex(p.id, i);
      if (si >= 0) { const e = s('path', { d, class: 'mk-seam' + (off.has(si) ? ' is-off' : '') }); e.style.setProperty('--seam', seamColor(si)); g.append(e); }
      // Select tool, selected piece: drag an edge to bow it into a curve (back to straight near the chord).
      if (tool === 'select' && p.id === selected) g.append(s('path', { d, class: 'mk-edge-bend', 'data-bend': i, 'data-piece': p.id }));
      if (pendingSew && pendingSew.pieceId === p.id && pendingSew.edgeIndex === i) g.append(s('path', { d, class: 'mk-edge-pending' }));
      if (EDGE_TOOLS.has(tool)) g.append(s('path', { d, class: 'mk-edge-hit', 'data-edge': i, 'data-piece': p.id }));
      // The edge's midpoint along its length: a straight edge is sampled at its two ends only, so a middle sample
      // would be a corner (where the point handles cover a label).
      let mid = pts[0]; { let L = 0; for (let k = 1; k < pts.length; k++) L += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); let run = L / 2;
        for (let k = 1; k < pts.length; k++) { const q = pts[k - 1], r = pts[k], l = Math.hypot(r.x - q.x, r.y - q.y); if (run <= l && l > 0) { mid = { x: q.x + (r.x - q.x) * run / l, y: q.y + (r.y - q.y) * run / l }; break; } run -= l; } }
      const a = pts[0], b = pts[pts.length - 1];
      const tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1, off_ = 14 * unit;
      if (p.id === selected) {
        let len = 0; try { len = F.patternEdgeLength(p, i); } catch {}
        // A label only where its edge is longer on screen than the label, so short edges round a neckline stay readable.
        if (len > Math.max(25, 46 * unit)) { const t = s('text', { x: mid.x + ty / tl * off_, y: -(mid.y - tx / tl * off_), class: 'mk-measure' }); t.textContent = (len / 10).toFixed(1); g.append(t); }
      }
      if (si >= 0 && (p.id === selected || tool === 'sew' || off.has(si)) && tl > 30 * unit) {
        const t = s('text', { x: mid.x - ty / tl * off_ * 1.4, y: -(mid.y + tx / tl * off_ * 1.4), class: 'mk-seam-no' + (off.has(si) ? ' is-off' : '') });
        // A seam whose two edges differ by more than half a centimetre says so on the pattern: "3 ≠ 1.2 cm".
        t.textContent = off.has(si) ? `${si + 1} ≠ ${cm(off.get(si).diff)} cm` : String(si + 1); t.style.setProperty('--seam', seamColor(si)); g.append(t);
        if (off.has(si)) { const tt = s('title'); tt.textContent = `Seam ${si + 1}: ${cm(off.get(si).la)} cm against ${cm(off.get(si).lb)} cm. Select the piece and press Match under Seams to even it.`; t.append(tt); }
      }
    });
    if (p.id === selected && tool === 'select') {
      for (const c of p.curves || []) {
        const a = p.points[c.edgeIndex], b = p.points[(c.edgeIndex + 1) % p.points.length];
        g.append(s('line', { x1: a.x, y1: -a.y, x2: c.c1.x, y2: -c.c1.y, class: 'mk-handle-line' }), s('line', { x1: b.x, y1: -b.y, x2: c.c2.x, y2: -c.c2.y, class: 'mk-handle-line' }));
        for (const k of ['c1', 'c2']) g.append(s('rect', { x: c[k].x - 7 * unit, y: -c[k].y - 7 * unit, width: 14 * unit, height: 14 * unit, class: 'mk-handle', 'data-handle': k, 'data-curve': c.edgeIndex, 'data-piece': p.id }));
      }
      // On touch, points closer than a fingertip (28 px on screen) to one already shown are left out until zoomed in,
      // so a curved neckline's many points do not pile up into one clump no finger can pick from.
      const shown = coarse ? reachablePoints(p.points, 28 * px, selPoint) : p.points.map((_, i) => i);
      if (coarse) shown.forEach(i => { const q = p.points[i]; g.append(s('circle', { cx: q.x, cy: -q.y, r: 15 * px, class: 'mk-point-hit', 'data-point': i, 'data-piece': p.id })); });
      shown.forEach(i => { const q = p.points[i]; g.append(s('circle', { cx: q.x, cy: -q.y, r: (i === selPoint ? 8 : 6) * px, class: 'mk-point' + (i === selPoint ? ' is-selected' : ''), 'data-point': i, 'data-piece': p.id })); });
    }
    svg.append(g);
  }
  if (tool === 'draw' && drawing.length) {
    svg.append(s('polyline', { points: drawing.map(q => `${q.x},${-q.y}`).join(' '), class: 'mk-drawing' }));
    drawing.forEach((q, i) => svg.append(s('circle', { cx: q.x, cy: -q.y, r: (i ? 7 : 12) * unit, class: 'mk-draw-point' + (i ? '' : ' is-first') })));
  }
  const ghost = ghostOutline();
  if (ghost) svg.append(s('polygon', { points: ghost.map(q => `${q.x},${-q.y}`).join(' '), class: 'mk-ghost' }));
  if (ghost && !drawing.length) {
    const top = ghost[0].y;
    const t = s('text', { x: 0, y: -(top + 60 + 4 * 24 * unit), class: 'mk-empty' });
    const lines = [`Pick Top, Long top or Dress above for a body cut to your model in one ${coarse ? 'tap' : 'click'},`, `or draw your own: ${coarse ? 'tap' : 'click'} the faint front’s corners in turn (they snap), then the first again.`, 'Its back is made and sewn for you, and it drapes.', 'Then add sleeves, a neckline and pockets from the pattern bank.'];
    lines.forEach((line, i) => { const ts = s('tspan', { x: 0, dy: i ? 24 * unit : 0 }); ts.textContent = line; t.append(ts); });
    svg.append(t);
  }
  for (const b of document.querySelectorAll('[data-make-tool]')) b.setAttribute('aria-pressed', String(b.dataset.makeTool === tool));
  svg.dataset.tool = tool;
  $('make-hint').textContent = (coarse ? TOUCH_HINTS : HINTS)[tool] || '';
}
/** A blank page's faint front, to the model's size (bust at the underarm, hips at the hem, plus ease): drawn under the
 *  first piece, and clicks near its corners snap to them, so the first front is a good one. Null once a piece exists. */
function ghostOutline() {
  if (project?.pieces?.length || project?.kind !== 'custom') return null;
  return bodyOutline(project.avatar);
}
/** A front to the model's size: `longer` (× height) below the hip, flaring out a little as a long body does so it can be
 *  walked in. The blank page's faint front is the hip length one. */
function bodyOutline(av = {}, longer = 0) {
  const H = av.height || 1750, chest = Math.round((av.bust || 920) / 4 + 30), hip = Math.round(Math.max(av.bust || 920, av.hip || 960) / 4 + 40);
  const nk = Math.round((av.neck || 380) / 6.5), sh = Math.round((av.shoulder || 460) / 2), top = Math.round(H * .19), hem = -Math.round(H * (.17 + longer)), flare = Math.round(hip + H * longer * .22);
  return [[-nk, top], [-sh, top - 45], [-chest, top - 230], [-flare, hem], [flare, hem], [chest, top - 230], [sh, top - 45], [nk, top], [0, top - 90]].map(([x, y]) => ({ x, y }));
}
// One click to a garment from nothing: a front and back cut to the model, sewn, draping; then sleeves and the rest from
// the bank. id, label, length below the hip (× height).
const STARTERS = [['top', 'Top', 0], ['long', 'Long top', .1], ['dress', 'Dress', .26]];
function startBody(id) {
  const st = STARTERS.find(x => x[0] === id); if (!st || project.pieces.length) return;
  const was = symmetric; symmetric = true; setTool('draw');
  drawing = bodyOutline(project.avatar, st[2]); closeDrawing({ quiet: true }); symmetric = was;
  const f = project.pieces.find(p => p.role === 'front'), b = project.pieces.find(p => p.role === 'back');
  if (f) { f.name = st[1] === 'Dress' ? 'Dress front' : 'Front'; if (b) b.name = st[1] === 'Dress' ? 'Dress back' : 'Back'; }
  // A body starts with a crew neck (the outline's own neck is a plain V), in the same undo step.
  const crew = Bank.item('neck-crew');
  if (crew && !crew.check(project)) try { project = crew.apply(structuredClone(project), F).project; } catch { /* keeps the drawn neck */ }
  project.name = st[1]; bankCat = 'sleeves'; fitView(); changed();
  status(`${st[1]} cut to your model: front and back, sewn at the shoulders and sides. Add sleeves, a neckline or pockets from the pattern bank, or drag any point to reshape it (Mirror keeps both sides alike).`);
}
const EDGE_TOOLS = new Set(['sew', 'curve', 'dart', 'pleat', 'notch']);
const HINTS = {
  select: 'Drag a point to reshape (snaps to 5 mm; hold Alt for free) · drag an edge to curve it · double-click an edge to add a point, a point to remove it · drag a dashed pocket to move it · drag empty paper to pan, scroll or pinch to zoom.',
  draw: 'Click to place points. Click the first point to close the piece. Esc cancels.',
  curve: 'Click an edge to curve it, then drag its two handles. Click a curved edge again to straighten it.',
  sew: 'Click one edge, then the edge it sews to. Click a sewn edge to unpick that seam. Matching seams share a colour and number.',
  art: 'Pick a graphic (or upload your own), then click any piece, on the pattern or on the 3D garment, to print it there; click again to add more. Drag artwork to move it, its corner to resize, its top handle to turn it; Delete removes it, arrow keys nudge. You can also drop an image file straight onto a piece.',
  dart: 'Click an edge where the dart should open: a 2 cm × 9 cm dart is cut in and its legs sewn together. Set its width and depth in the piece panel. Click a dart leg to take the dart out.',
  pleat: 'Click an edge where a pleat should fold: the piece is slashed there and spread 5 cm, and the two fold lines are sewn together at the edge (a 2.5 cm pleat). Set its depth in the piece panel. Click a pleat to take it out.',
  notch: 'Click an edge to add a notch there (seams get matching notches on their own). Click your notch again to remove it.'
};
const TOUCH_HINTS = {
  select: 'Drag a point to reshape (snaps to 5 mm) · drag an edge to curve it · press and hold an edge to add a point, a point to remove it · drag empty paper to pan, pinch to zoom (points close together show as you zoom in).',
  draw: 'Tap to place points. Tap the first point to close the piece.',
  curve: 'Tap an edge to curve it, then drag its two handles. Tap a curved edge again to straighten it.',
  sew: 'Tap one edge, then the edge it sews to. Tap a sewn edge to unpick that seam. Matching seams share a colour and number.',
  art: 'Pick a graphic (or upload your own), then tap any piece, on the pattern or on the 3D garment, to print it there. Drag artwork to move it, its corner to resize, its top handle to turn it.',
  dart: 'Tap an edge where the dart should open. Set its width and depth in the piece panel. Tap a dart leg to take it out.',
  pleat: 'Tap an edge where a pleat should fold: the piece is spread there and the fold sewn at the edge. Tap a pleat to take it out.',
  notch: 'Tap an edge to add a notch. Tap your notch again to remove it.'
};
// Seam colours: hues 47° apart, each dark enough for white numbers on it (contrast 4.5:1 or more).
const seamColor = i => {
  const hue = (i * 47) % 360, lum = ([r, g, b]) => [r, g, b].map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, k) => s + c * [.2126, .7152, .0722][k], 0);
  const rgb = l => { const a = .7 * Math.min(l, 1 - l), f = n => { const k = (n + hue / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
  let l = .38; while (l > .14 && 1.05 / (lum(rgb(l)) + .05) < 4.6) l -= .02;
  return `hsl(${hue} 70% ${Math.round(l * 100)}%)`;
};
/** The settled drape in words, per piece (for the 3D view's description and the fit map's announcement). */
function fitWords() {
  const rep = room?.fitReport?.(); if (!rep?.length) return '';
  const groups = new Map();
  for (const r of rep) {
    const name = piece(r.pieceId)?.name || 'A piece', pct = Math.round(r.tight * 100);
    const word = r.tight >= .15 ? `tight at the ${r.where} (${pct}% of it past half the cloth's stretch)` : r.snug >= .15 ? `snug at the ${r.where}` : r.eased >= .35 ? 'loose, with cloth gathered in' : 'an easy fit';
    groups.set(word, [...(groups.get(word) || []), name]);
  }
  return 'Fit: ' + [...groups].map(([w, names]) => `${names.join(', ')}: ${w}`).join('. ') + '.';
}
function describeFit() {
  const d = $('make-3d-desc'); if (!d) return;
  d.textContent = [`${project?.name || 'Your garment'} in ${project?.fabric?.name || 'cloth'}, draped on ${$('make-model-label')?.textContent || 'a model'}.`, fitWords()].filter(Boolean).join(' ');
}
function seamIndex(pieceId, edge) { return project.seams.findIndex(sm => (sm.a.pieceId === pieceId && sm.a.edgeIndex === edge) || (sm.b.pieceId === pieceId && sm.b.edgeIndex === edge)); }
function onPointerDown(e) {
  clearTimeout(hold?.timer); hold = null;
  if (e.pointerType !== 'mouse' && tool === 'select' && (e.target.dataset.point != null || e.target.dataset.piece)) {
    const target = e.target, x = e.clientX, y = e.clientY;
    const held = () => {
      if (!hold) return; hold = null;
      if (dragging) { const d = dragging; dragging = null; history.pop(); $('make-undo').disabled = !history.length; if (d.kind === 'piece') {} }
      onDoubleClick({ target, clientX: x, clientY: y });
      navigator.vibrate?.(15);
    };
    // A second, short wait lets finger moves queued behind a slow frame be read first: a drag is never taken for a hold.
    hold = { x, y, timer: setTimeout(() => { if (hold) hold.timer = setTimeout(held, 60); }, 520) };
  }
  const target = e.target;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; if (dragging && dragging.kind !== 'pan') { if (dragging.moved) revert(); else history.pop(); syncHistory(); } dragging = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), view: { ...viewBox } }; clearTimeout(hold?.timer); hold = null; return; }
  if (tool === 'sew' && target.dataset.edge != null) { sewClick(target.dataset.piece, +target.dataset.edge); return; }
  if (tool === 'curve' && target.dataset.edge != null) { curveClick(target.dataset.piece, +target.dataset.edge); return; }
  if (tool === 'dart' && target.dataset.edge != null) { const p = piece(target.dataset.piece); dartClick(p.id, +target.dataset.edge, toPattern(e, p)); return; }
  if (tool === 'pleat' && target.dataset.edge != null) { const p = piece(target.dataset.piece); pleatClick(p.id, +target.dataset.edge, toPattern(e, p)); return; }
  if (tool === 'notch' && target.dataset.edge != null) { const p = piece(target.dataset.piece); notchClick(p.id, +target.dataset.edge, toPattern(e, p)); return; }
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
  if (target.dataset.patch && (tool === 'select' || tool === 'art')) {
    const pk = piece(target.dataset.patch), host = piece(pk.place.host), q = toPattern(e, host), o = Bank.patchOutline(project, pk);
    const cx = o.points.reduce((t, r) => t + r.x, 0) / o.points.length, cy = o.points.reduce((t, r) => t + r.y, 0) / o.points.length;
    selected = pk.id; selPoint = null; selGraphic = null; remember();
    dragging = { kind: 'patch', piece: pk.id, host: host.id, dx: cx - q.x, dy: cy - q.y, moved: false };
    $('make-svg').setPointerCapture(e.pointerId); drawPattern(); renderPiecePanel(); return;
  }
  if (target.dataset.bend != null && tool === 'select') {
    remember(); dragging = withTwinOf({ kind: 'bend', piece: target.dataset.piece, edge: +target.dataset.bend, moved: false, from: { x: e.clientX, y: e.clientY } });
    $('make-svg').setPointerCapture(e.pointerId); return;
  }
  if (target.dataset.handle) { remember(); dragging = withTwinOf({ kind: 'handle', piece: target.dataset.piece, edge: +target.dataset.curve, key: target.dataset.handle }); $('make-svg').setPointerCapture(e.pointerId); return; }
  if (tool === 'draw') {
    let q = toPattern(e);
    if (drawing.length >= 3 && Math.hypot(q.x - drawing[0].x, q.y - drawing[0].y) < Math.max(viewBox.w, viewBox.h) / 45) return closeDrawing();
    const near = (ghostOutline() || []).find(g => Math.hypot(q.x - g.x, q.y - g.y) < Math.max(viewBox.w, viewBox.h) / 40);
    if (near) q = { ...near };
    drawing.push(q); drawPattern(); return;
  }
  const pid = target.dataset.piece || target.closest('g.mk-piece')?.querySelector('polygon')?.dataset.piece;
  if (target.dataset.point != null) {
    selPoint = +target.dataset.point; announcePoint();
    remember(); dragging = withTwinOf({ kind: 'point', piece: target.dataset.piece, index: +target.dataset.point });
    const p = piece(target.dataset.piece), xs = p.points.map(q => q.x), axis = (Math.min(...xs) + Math.max(...xs)) / 2, me = p.points[dragging.index];
    // A point's mirror partner: the point nearest its reflection across the piece's centre line, within 3 mm.
    let best = -1, dist = 3; p.points.forEach((q, k) => { const d = Math.hypot(q.x - (2 * axis - me.x), q.y - me.y); if (d < dist) { dist = d; best = k; } });
    Object.assign(dragging, { axis, mirror: best >= 0 ? best : null });
  } else if (target.dataset.graphic) {
    const p = piece(target.closest('g.mk-piece').querySelector('polygon').dataset.piece); selected = p.id; selGraphic = target.dataset.graphic;
    const gr = project.graphics.find(g => g.id === target.dataset.graphic), q = toPattern(e, p);
    remember(); dragging = { kind: 'graphic', id: gr.id, piece: p.id, dx: gr.x - q.x, dy: gr.y - q.y };
  } else if (pid) {
    if (selected !== pid) { selPoint = null; lookAt(pid); } selected = pid; selGraphic = null; const p = piece(pid), q = toPattern(e);
    remember(); dragging = { kind: 'piece', piece: pid, dx: p.position.x - q.x, dy: p.position.y - q.y, moved: false };
  } else {
    // Empty paper: pan the view (a click without moving deselects).
    dragging = { kind: 'pan', view: { ...viewBox }, from: { x: e.clientX, y: e.clientY }, moved: false };
  }
  $('make-svg').setPointerCapture(e.pointerId); drawPattern(); renderPiecePanel();
}
function onPointerMove(e) {
  if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 3) { clearTimeout(hold.timer); hold = null; }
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
  if (dragging.kind === 'patch') {
    const host = piece(dragging.host), q = toPattern(e, host), at = Bank.patchAt(project, p, { x: q.x + dragging.dx, y: q.y + dragging.dy });
    if (at) { p.place = { ...p.place, ...at }; dragging.moved = true; drawPattern(); }
    return;
  }
  if (dragging.kind === 'gresize' || dragging.kind === 'grotate') {
    const gr = project.graphics.find(g => g.id === dragging.id), q = toPattern(e, p);
    let change;
    if (dragging.kind === 'gresize') { const w = clamp(Math.round(dragging.w0 * Math.hypot(q.x - gr.x, q.y - gr.y) / dragging.d0), 10, 1500); change = { width: w, height: Math.round(w * dragging.ratio) }; }
    else { let a = Math.atan2(q.y - gr.y, q.x - gr.x) * 180 / Math.PI - 90; if (!e.altKey) a = Math.round(a / 15) * 15; a = ((a + 540) % 360) - 180; change = { rotation: Math.round(a) }; }
    project.graphics = project.graphics.map(g => g.id === dragging.id ? { ...g, ...change } : g); dragging.moved = true; drawPattern(); return;
  }
  if (dragging.kind === 'bend') {
    if (!dragging.moved && Math.hypot(e.clientX - dragging.from.x, e.clientY - dragging.from.y) < 4) return;
    // The edge's middle follows the pointer, across the chord only: a cubic with both handles moved by d bows by ¾ d.
    const n = p.points.length, a = p.points[dragging.edge], b = p.points[(dragging.edge + 1) % n], q = toPattern(e, p);
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    const bow = ((q.x - (a.x + b.x) / 2) * nx + (q.y - (a.y + b.y) / 2) * ny) * 4 / 3, straight = Math.abs(bow) < 4;
    const c = { edgeIndex: dragging.edge, c1: { x: Math.round(a.x + (b.x - a.x) / 3 + nx * bow), y: Math.round(a.y + (b.y - a.y) / 3 + ny * bow) }, c2: { x: Math.round(a.x + (b.x - a.x) * 2 / 3 + nx * bow), y: Math.round(a.y + (b.y - a.y) * 2 / 3 + ny * bow) } };
    const curves = [...(p.curves || []).filter(x => x.edgeIndex !== dragging.edge), ...(straight ? [] : [c])];
    tryStep({ ...p, curves: curves.length ? curves : undefined });
    if (dragging) status(straight ? 'Straight edge.' : `Curved ${cm(Math.abs(bow) * .75)} cm from straight. Let go to keep it.`);
    return;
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
function toggleMirror() {
  symmetric = !symmetric; $('make-symmetric').setAttribute('aria-pressed', String(symmetric)); drawPattern();
  status(symmetric ? 'Mirror on: both halves of a piece, and a left piece and its right twin, change together.' : 'Mirror off: each piece, and each side of it, is shaped on its own.');
}
/** A drag on a piece with a twin carries the twin and the piece as they were, to copy each step through. */
/** With Mirror on, the point facing `i` across a symmetric piece's centre line (within 3 mm, as a drag finds it) moves
 *  with it, turned over: `next` is `before` with point `i` moved. */
function mirrorHalf(before, next, i) {
  if (!symmetric) return next;
  const xs = before.points.map(q => q.x), axis = (Math.min(...xs) + Math.max(...xs)) / 2, me = before.points[i];
  let best = -1, dist = 3; before.points.forEach((q, k) => { const d = Math.hypot(q.x - (2 * axis - me.x), q.y - me.y); if (d < dist) { dist = d; best = k; } });
  if (best < 0 || best === i) return next;
  const t = next.points[i]; return F.movePatternPoint(next, best, { x: Math.round(2 * axis - t.x), y: t.y });
}
function withTwinOf(d) { const p = piece(d.piece), tw = twinFor(p); return tw ? { ...d, before: structuredClone(p), twin: tw } : d; }
/** One step of a point or handle drag: kept only if the outline stays valid, so a drag stops at the last good shape. */
function tryStep(next) {
  dragging.moved = true;
  let t = null;
  try {
    F.updatePatternPiece(project, next);
    if (dragging.twin) { t = Mirror.follow(dragging.before, next, dragging.twin.piece, dragging.twin); F.updatePatternPiece(project, t); }
  } catch (err) { if (!dragging.warned) { dragging.warned = true; status(err.message || 'That would make the outline cross itself.', true); } return; }
  if (dragging.warned) { dragging.warned = false; status('Reshaping…'); }
  project = { ...project, pieces: project.pieces.map(x => x.id === next.id ? next : t && x.id === t.id ? t : x) }; drawPattern();
  follow(next.id); if (t) follow(t.id); // the cloth on the model follows
}
function onPointerUp(e) {
  clearTimeout(hold?.timer); hold = null;
  if (e?.pointerId != null) pointers.delete(e.pointerId);
  if (!dragging) return;
  const d = dragging; dragging = null;
  if (d.kind === 'pan') { if (!d.moved) { selected = null; selPoint = null; drawPattern(); renderPiecePanel(); } return; }
  if (d.kind === 'pinch') return;
  if (d.kind === 'bend' && !d.moved) { history.pop(); syncHistory(); return; }
  if (d.kind === 'handle' || d.kind === 'point' || d.kind === 'bend') {
    if (!d.moved) { revert(); renderPiecePanel(); return; }
    try { project = F.updatePatternPiece(project, piece(d.piece)); if (d.twin) project = F.updatePatternPiece(project, piece(d.twin.piece.id)); } catch (err) { status(err.message, true); revert(); return; }
    changed({ soon: true }); if (d.kind === 'point') announcePoint();
    if (d.twin && !mirrorSaid) { mirrorSaid = true; status(`${d.twin.piece.name} changed with ${piece(d.piece)?.name} (Mirror is on; turn it off in the toolbar to shape one alone).`); }
  } else if (d.kind === 'graphic' || d.kind === 'gresize' || d.kind === 'grotate') { if (!d.moved) { revert(); return; } changed(); }
  else if (d.kind === 'patch') { if (!d.moved) { history.pop(); syncHistory(); return; } changed(); status(`${piece(d.piece)?.name || 'Pocket'} moved on the ${piece(d.host)?.name || 'piece'}.`); }
  // A piece moved on the table: its own undo step (it changes no shape, so the drape stays).
  else { if (!d.moved) { history.pop(); syncHistory(); return; } changed({ drape: false }); }
}
// Double-click an edge to add a point there; double-click a point to remove it (a piece keeps at least three).
function onDoubleClick(e) {
  if (tool !== 'select') return;
  const t = e.target;
  if (t.dataset.point != null) { removePoint(t.dataset.piece, +t.dataset.point); return; }
  const pid = t.dataset.piece; if (!pid) return;
  const p = piece(pid), q = toPattern(e, p);
  let best = 0, dist = Infinity;
  p.points.forEach((a, i) => { const b = p.points[(i + 1) % p.points.length], vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy || 1, u = clamp(((q.x - a.x) * vx + (q.y - a.y) * vy) / l, 0, 1), dx = a.x + vx * u - q.x, dy = a.y + vy * u - q.y; const d = dx * dx + dy * dy; if (d < dist) { dist = d; best = i; } });
  remember();
  const at = { x: Math.round(q.x), y: Math.round(q.y) }, r = withInserted(p, best, [at], [p.edgeNames[best] || 'Edge']), tw = twinFor(p);
  const also = d => { if (!tw) return d; const t = d.pieces.find(x => x.id === tw.piece.id), o = Mirror.insertOn(p, t, tw, best, at), r2 = withInserted(t, o.at, [o.q], [t.edgeNames[o.at] || 'Edge']); return editIn(d, r2.piece, t, r2.map).draft; };
  applyPieceEdit(r.piece, p, r.map, also); selPoint = best + 1; renderPiecePanel();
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
  if (project.draft) {
    const o = project.draft.options, by = kind === 'width' ? delta * 2 : delta;
    remember();
    try { const next = redraft({ options: { [kind]: (o[kind] || 0) + by } }); if (next.draft.options[kind] === o[kind]) { history.pop(); syncHistory(); status('That is as far as this block goes. Drag the points on the pattern to go further.'); return; } project = next; changed(); }
    catch (err) { history.pop(); syncHistory(); status(err.message, true); }
    return;
  }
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
    project = Bank.forgetBases(draft); changed();
  } catch (err) { history.pop(); status(err.message, true); }
}
/** Fit: Slim, Regular or Relaxed (room in the body of a top), applied on top of whatever the pattern is now. */
function setEase(next) {
  if (!EASE.hasOwnProperty(next) || next === ease) return;
  if (project.draft) {
    remember();
    try { project = redraft({ options: { fit: next } }); ease = next; changed(); const m = B.finishedMeasurements(project).find(x => /^(chest|hip)$/.test(x.key)); status(`${{ slim: 'Slim', regular: 'Regular', relaxed: 'Relaxed' }[next]} fit${m ? `: ${m.label.toLowerCase()} ${(m.mm / 10).toFixed(1)} cm, laid flat` : ''}.`); }
    catch (err) { history.pop(); syncHistory(); status(err.message, true); }
    return;
  }
  if (!project.pieces.some(p => p.stockPlacement?.region === 'torso')) { ease = next; renderFit(); return; }
  remember();
  try { project = Bank.forgetBases(widen(project, EASE[next] - EASE[ease])); ease = next; changed(); const skirt = project.kind === 'skirt'; status({ slim: 'Slim fit: close to the body.', regular: skirt ? 'Regular fit: about 8 cm more room round the hips than slim; the waistband stays snug.' : 'Regular fit: about 8 cm more room round the chest than slim.', relaxed: skirt ? 'Relaxed fit: roomy over the hips and hem; the waistband stays snug.' : 'Relaxed fit: roomy, with the shoulders dropped a little.' }[next]); }
  catch (err) { history.pop(); syncHistory(); status(err.message, true); }
}
/** Cut for your measurements or a standard size: the pattern is graded to it, with every change you made kept. */
async function setCutFor(next) {
  savedSize = null; cutFor = next === 'body' || SIZES.includes(next) ? next : 'body'; sizeTouched = true;
  if (!project?.pieces?.length || project.kind === 'custom') { renderFit(); renderBuy(); return; }
  const body = room?.body, target = measure() || body?.measurements; if (!target) { renderFit(); return; }
  remember();
  try { project = project.draft ? redraft(cutTo(body)) : fitTemplateLength(F.gradeGarment(project, target, orderSize()), body); changed(); status(cutFor === 'body' ? 'Cut to your model’s own measurements.' : `Cut as a standard ${cutFor}, draped on your model: red on the fit map means it is too small for them.`); }
  catch (err) { history.pop(); syncHistory(); status(err.message, true); }
}
function renderFit() {
  const box = $('make-fit'); if (!box || !project?.pieces) return;
  if ($('make-size').value !== cutFor) $('make-size').value = cutFor;
  const m = room?.body?.measurements, near = nearestSize(m), cm = v => Math.round(v / 10);
  $('make-size-hint').textContent = m ? (savedSize ? `Ordered as ${savedSize}, the size in your cart.` : cutFor === 'body' ? `Ordered as ${near}, the nearest size (${['trousers', 'cargo', 'shorts', 'skirt'].includes(project?.kind) ? `hips ${cm(m.hip)}` : `chest ${cm(m.bust)}`} cm, waist ${cm(m.waist)} cm).` : near === cutFor ? `${cutFor} is this model’s size.` : `This model is nearest an ${near}.`) : '';
  const top = project.pieces.some(x => x.stockPlacement?.region === 'torso'), sleeve = project.pieces.some(x => x.stockPlacement?.region === 'sleeve');
  const drafted = !!project.draft, legs = drafted && !top;
  $('make-ease').hidden = !top && !legs;
  for (const b of document.querySelectorAll('#make-ease [data-ease]')) b.setAttribute('aria-pressed', String(b.dataset.ease === ease));
  const step = (label, kind, d, title) => { const b = h('button', { type: 'button', className: 'ghost', textContent: label, title }); b.onclick = () => shape(kind, d); return b; };
  const row = (name, kind, d, unit) => h('div', { className: 'mk-shape-row' }, h('span', { textContent: name }), step('−', kind, -d, `${name}: ${unit} less`), step('+', kind, d, `${name}: ${unit} more`));
  $('make-shape').replaceChildren(...(legs ? [row('Length', 'length', 20, '2 cm'), row('Width', 'width', 10, '4 cm round')] : top ? [row('Length', 'length', 20, '2 cm'), row('Width', 'width', 10, '4 cm round'), sleeve ? row('Sleeves', 'sleeve', 20, '2 cm') : null] : [h('p', { className: 'fine', textContent: project.kind === 'custom' ? 'Draw pieces on the pattern, then sew them: the cloth drapes as you go.' : 'Reshape the pieces on the pattern: drag a point, or select it and type its position.' })]).filter(Boolean));
  const made = $('make-finished'); if (!made) return;
  const list = B.finishedMeasurements(project); made.hidden = !list.length;
  made.lastElementChild.replaceChildren(...list.map(x => h('div', { title: x.how }, h('dt', { textContent: x.label }), h('dd', { textContent: (x.mm / 10).toFixed(1) + ' cm' }))));
}
/** Buttons and zips: what they cost, and the zip's pull (a plain tab, a ring, or the brand's centaur cast as a pendant,
 *  from 3 to 12 cm tall, in four finishes). The pull is kept on every opened piece's `bank.opening.pull`. */
const money2 = c => '$' + (c / 100).toFixed(c % 100 ? 2 : 0);
function renderTrims() {
  const box = $('make-trims'); if (!box || !project?.pieces) return;
  const opens = project.pieces.filter(p => p.bank?.opening), kind = opens[0]?.bank.opening.kind;
  box.hidden = !kind; if (!kind) return;
  const zip = kind === 'zip', facts = madeFacts(project), pull = zipPull(opens[0].bank.opening.pull), t = ZIP_PULLS[pull.shape];
  $('make-trims-title').textContent = zip ? 'Zip pull' : 'Buttons';
  for (const id of ['make-pull-shape', 'make-pull-size-row', 'make-pull-finish']) $(id).hidden = !zip;
  if (!zip) { const n = facts.trims?.buttons || 0; $('make-trims-price').textContent = `${n} button${n === 1 ? '' : 's'} down the front, ${money2(TRIM_PRICES.buttonCents)} each with its hole: ${money2(n * TRIM_PRICES.buttonCents)}.`; return; }
  const set = next => { remember(); const p2 = zipPull({ ...pull, ...next }); for (const p of project.pieces) if (p.bank?.opening) p.bank = { ...p.bank, opening: { ...p.bank.opening, pull: p2 } }; changed(); };
  const seg = (host, list, now, pick) => $(host).replaceChildren(...Object.entries(list).map(([k, v]) => { const b = h('button', { type: 'button', textContent: typeof v === 'string' ? v : v.name }); b.setAttribute('aria-pressed', String(k === now)); b.onclick = () => pick(k); return b; }));
  seg('make-pull-shape', ZIP_PULLS, pull.shape, shape => set({ shape, size: Math.max(ZIP_PULLS[shape].minMm, Math.min(ZIP_PULLS[shape].maxMm, shape === 'centaur' && pull.shape !== 'centaur' ? 90 : pull.size)) }));
  seg('make-pull-finish', PULL_FINISHES, pull.finish, finish => set({ finish }));
  const r = $('make-pull-size'); Object.assign(r, { min: t.minMm, max: t.maxMm }); r.value = pull.size; $('make-pull-size-out').textContent = (pull.size / 10).toFixed(1) + ' cm';
  r.oninput = () => { $('make-pull-size-out').textContent = (r.value / 10).toFixed(1) + ' cm'; $('make-trims-price').textContent = priceLine(zipPull({ ...pull, size: +r.value })); };
  r.onchange = () => set({ size: +r.value });
  const priceLine = q => `Zip ${money2(TRIM_PRICES.zipCents)} · pull ${pullCents(q) ? money2(pullCents(q)) : 'included'}${ZIP_PULLS[q.shape].perMm && q.size > ZIP_PULLS[q.shape].freeMm ? ` (${money2(ZIP_PULLS[q.shape].perMm)} a mm over ${ZIP_PULLS[q.shape].freeMm / 10} cm)` : ''}`;
  $('make-trims-price').textContent = priceLine(pull);
}
function savedDraft(key = DRAFT_KEY) { try { const d = JSON.parse(localStorage.getItem(key) || 'null'); return d?.project ? d : null; } catch { return null; } }
/**
 * Adding or removing points renumbers that piece's edges: seams, curves, notches and per-edge allowances follow their
 * edges (`map`: old edge index → new, or null where an edge was split or merged; a seam on such an edge is unpicked).
 */
/** `draft` with piece `before` replaced by `next`, its seams following the edge map (a seam on a changed edge goes). */
function editIn(draft, next, before, map) {
  let dropped = 0;
  const ref = r => { if (r.pieceId !== before.id) return r; const e = map(r.edgeIndex); return e == null ? null : { ...r, edgeIndex: e }; };
  const seams = draft.seams.flatMap(sm => { const a = ref(sm.a), b = ref(sm.b); if (!a || !b) { dropped++; return []; } return [{ ...sm, a, b }]; });
  return { draft: F.updatePatternPiece({ ...draft, pieces: draft.pieces.map(x => x.id === before.id ? next : x), seams }, next), dropped };
}
function applyPieceEdit(next, before, map, extra = d => d) {
  try {
    let { draft, dropped } = editIn(project, next, before, map);
    draft = extra(draft);
    project = draft; changed();
    if (dropped) status(`${dropped} seam${dropped > 1 ? 's were' : ' was'} on the edge you changed and ${dropped > 1 ? 'have' : 'has'} been unpicked: sew ${dropped > 1 ? 'them' : 'it'} again.`);
    return true;
  } catch (err) { history.pop(); syncHistory(); status(err.message, true); drawPattern(); return false; }
}
/** `pts` inserted after point `at` (splitting edge `at`); `names` for the new edges after it. */
function withInserted(p, at, pts, names) {
  const k = pts.length, n = p.points.length, map = e => e === at ? null : e > at ? e + k : e;
  const points = [...p.points]; points.splice(at + 1, 0, ...pts);
  const edgeNames = [...p.edgeNames]; edgeNames.splice(at + 1, 0, ...names);
  let edgeAllowance; if (p.edgeAllowance) { edgeAllowance = Array.from({ length: n }, (_, i) => p.edgeAllowance[i] ?? null); edgeAllowance.splice(at + 1, 0, ...pts.map(() => edgeAllowance[at])); }
  const curves = (p.curves || []).filter(c => c.edgeIndex !== at).map(c => ({ ...c, edgeIndex: map(c.edgeIndex) }));
  const notches = (p.notches || []).filter(x => x.edgeIndex !== at).map(x => ({ ...x, edgeIndex: map(x.edgeIndex) }));
  return { piece: { ...p, points, edgeNames, edgeAllowance, curves: curves.length ? curves : undefined, notches: notches.length ? notches : undefined, gradeRules: undefined }, map };
}
/** The piece without the points in `gone` (a Set of indices): an edge whose end point goes merges into the next. */
function withoutPoints(p, gone) {
  const n = p.points.length, kept = i => !gone.has(i), rank = []; let r = 0; for (let i = 0; i < n; i++) { rank[i] = r; if (kept(i)) r++; }
  const map = e => kept(e) && kept((e + 1) % n) ? rank[e] : null;
  const curves = (p.curves || []).filter(c => map(c.edgeIndex) != null).map(c => ({ ...c, edgeIndex: map(c.edgeIndex) }));
  const notches = (p.notches || []).filter(x => map(x.edgeIndex) != null).map(x => ({ ...x, edgeIndex: map(x.edgeIndex) }));
  return { piece: { ...p, points: p.points.filter((_, i) => kept(i)), edgeNames: p.edgeNames.filter((_, i) => kept(i)), edgeAllowance: p.edgeAllowance?.filter((_, i) => kept(i)), curves: curves.length ? curves : undefined, notches: notches.length ? notches : undefined, gradeRules: undefined }, map };
}
function removePoint(pieceId, i) {
  const p = piece(pieceId); if (p.points.length <= 3) return status('A piece needs at least three points.', true);
  const tw = twinFor(p); remember(); const r = withoutPoints(p, new Set([i]));
  const also = d => { if (!tw) return d; const t = d.pieces.find(x => x.id === tw.piece.id), r2 = withoutPoints(t, new Set([tw.map[i]])); return editIn(d, r2.piece, t, r2.map).draft; };
  if (applyPieceEdit(r.piece, p, r.map, also)) { selPoint = null; renderPiecePanel(); status(`Point removed from ${p.name}${tw ? ` and ${tw.piece.name} (Mirror)` : ''}.`); }
}
/** Names for a drawn outline's edges by where they lie, in Form's words (negative x is the body's right): the hem
 *  (bottom), a wide top (a waist), the neckline (neck-0, neck-1…: the edges round the top middle), shoulders (sloping
 *  edges at the top), sides (upright edges). Auto-sew joins shoulders to shoulders and sides to sides, and leaves the
 *  hem, top and neckline open; the cloth holds a garment by its neckline or waist. */
function edgeNamesFor(pts, role = 'front') {
  const ys = pts.map(q => q.y), xs = pts.map(q => q.x), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const cx = (x0 + x1) / 2, w = x1 - x0 || 1, H = y1 - y0 || 1, tol = Math.max(8, H * .06);
  let neck = 0;
  const names = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], dx = b.x - a.x, dy = b.y - a.y, mx = (a.x + b.x) / 2;
    const flat = Math.abs(dy) <= Math.abs(dx) * .5, upright = Math.abs(dx) <= Math.abs(dy) * .6, side = mx < cx ? 'right' : 'left';
    if (flat && Math.max(a.y, b.y) - y0 <= tol) return 'hem';
    const top = y1 - Math.min(a.y, b.y) <= H * .22;
    if (top && flat && Math.abs(dx) >= w * .6) return 'top';
    if (top && Math.max(Math.abs(a.x - cx), Math.abs(b.x - cx)) <= w * .3) return 'neck-' + neck++;
    if (top && !upright) return 'shoulder-' + side;
    if (upright) return 'side-' + side;
    return 'Edge ' + (i + 1);
  });
  // An armhole: the side edge that starts where a shoulder ends (its outer point) and stays in the top half. Named as
  // Form names a block's armhole, so sleeves from the pattern bank set into it; Auto-sew leaves it open.
  const n = pts.length, same = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) < 1;
  names.forEach((name, i) => {
    const m = /^shoulder-(left|right)$/.exec(name); if (!m) return;
    const a = pts[i], b = pts[(i + 1) % n], outer = Math.abs(a.x - cx) > Math.abs(b.x - cx) ? a : b;
    for (const j of [(i + 1) % n, (i - 1 + n) % n]) {
      const c = pts[j], d = pts[(j + 1) % n];
      if (names[j] === 'side-' + m[1] && (same(c, outer) || same(d, outer)) && y1 - Math.min(c.y, d.y) <= H * .45) { names[j] = `attach-${m[1]}-${role}`; break; }
    }
  });
  return names;
}
/** Drawn front and back sewn by their edge names: right shoulder to right shoulder, the second right side edge to the
 *  second right side edge, and so on (matching by position alone crosses sides once the pieces lie side by side). */
function sewByName(pr) {
  const used = new Set(pr.seams.flatMap(sm => [sm.a.pieceId + ':' + sm.a.edgeIndex, sm.b.pieceId + ':' + sm.b.edgeIndex]));
  const drawn = pr.pieces.filter(p => !p.stockPlacement && !p.place && !p.bank?.item && p.role !== 'facing');
  const seams = [...pr.seams];
  for (const f of drawn.filter(p => p.role === 'front')) for (const b of drawn.filter(p => p.role === 'back')) {
    const count = {};
    f.edgeNames.forEach((name, i) => {
      if (!/^(shoulder|side)-(left|right)$/.test(name)) return;
      const k = count[name] = (count[name] || 0) + 1;
      let seen = 0; const j = b.edgeNames.findIndex(n => n === name && ++seen === k);
      if (j < 0 || used.has(f.id + ':' + i) || used.has(b.id + ':' + j)) return;
      const la = F.patternEdgeLength(f, i), lb = F.patternEdgeLength(b, j); if (Math.abs(la - lb) > Math.max(15, .12 * Math.max(la, lb))) return;
      used.add(f.id + ':' + i); used.add(b.id + ':' + j);
      seams.push({ id: 'seam-' + crypto.randomUUID().slice(0, 8), name: `${f.name} ${name.replace('-', ' ')} to ${b.name}`, a: { pieceId: f.id, edgeIndex: i }, b: { pieceId: b.id, edgeIndex: j }, type: 'plain', easeRatio: 1, enabled: true });
    });
  }
  return { ...pr, seams };
}
/** A seam that joins a right side to a left side (or a shoulder to a side) of drawn pieces is a wrong guess. */
function crossed(pr, sm) {
  const name = x => { const p = pr.pieces.find(q => q.id === x.pieceId); return p && !p.stockPlacement ? p.edgeNames[x.edgeIndex] || '' : ''; };
  const a = /^(shoulder|side)-(left|right)$/.exec(name(sm.a)), b = /^(shoulder|side)-(left|right)$/.exec(name(sm.b));
  return !!(a && b && (a[1] !== b[1] || a[2] !== b[2]));
}
/** Openings: the top, hem and neckline of drawn pieces (no block placement) are left unsewn by Auto-sew. */
const isOpening = (p, i) => !p.stockPlacement && /^(hem|top|neck-\d+|attach-(left|right)-\w+)$/.test(p.edgeNames[i] || '');
function closeDrawing({ quiet = false } = {}) {
  if (drawing.length < 3) return;
  remember();
  const cx = drawing.reduce((a, q) => a + q.x, 0) / drawing.length, cy = drawing.reduce((a, q) => a + q.y, 0) / drawing.length;
  const n = project.pieces.length + 1, id = 'piece-' + crypto.randomUUID().slice(0, 8), names = edgeNamesFor(drawing, n === 1 ? 'front' : n === 2 ? 'back' : 'free');
  const p = { id, name: n === 1 ? 'Front' : n === 2 ? 'Back' : 'Piece ' + n, role: n === 1 ? 'front' : n === 2 ? 'back' : 'free', points: drawing.map(q => ({ x: Math.round(q.x - cx), y: Math.round(q.y - cy) })), edgeNames: names, grainAngle: 0, seamAllowance: 10, cutQuantity: 1, mirror: false, position: { x: Math.round(cx), y: Math.round(cy) }, rotation: 0 };
  drawing = [];
  try { let draft = { ...project, pieces: [...project.pieces, p] }; draft = F.updatePatternPiece(draft, p); const had = draft.seams.length; try { draft = F.autoBindPatternEdges(sewByName(draft)); const find = id => draft.pieces.find(x => x.id === id); draft = { ...draft, seams: [...draft.seams.slice(0, had), ...draft.seams.slice(had).filter(sm => !crossed(draft, sm) && !(isOpening(find(sm.a.pieceId), sm.a.edgeIndex) && isOpening(find(sm.b.pieceId), sm.b.edgeIndex)))] }; } catch {} project = draft; selected = id; selPoint = null; tool = 'select'; changed();
    // The first piece drawn is a front: with Mirror on its back is made from it and sewn straight away, so it drapes.
    if (n === 1 && symmetric && p.edgeNames.some(x => /^shoulder-/.test(x)) && p.edgeNames.some(x => /^(side|attach)-/.test(x))) {
      const h0 = history.length; copyPiece(piece(id), { mirror: true }); autoSew(); history.length = Math.min(history.length, h0); future = []; syncHistory(); selected = id; renderPiecePanel();
      if (!quiet) status(`Front drawn; its back was made from it and sewn at the shoulders and sides, so it drapes now. Add sleeves, a neckline or pockets from the pattern bank.`);
      return;
    }
    status(`${p.name} drawn (${p.points.length} points).${n === 1 ? ' Make its back with Mirror copy or draw another piece, then Auto-sew.' : project.seams.length ? ` ${project.seams.length} seams sewn by matching edges.` : ' Press Auto-sew, or use the Sew tool.'}`);
    if (!coarse && !quiet) setTimeout(() => $('make-piece').querySelector('input')?.select(), 0); }
  catch (err) { history.pop(); status(err.message, true); drawPattern(); }
}


/** A piece typed by size: widths at the top and hem and a length (mm), placed to the right of the others. */
function addPieceBySize(w, b, len, name) {
  if (![w, b, len].every(v => v >= 30 && v <= 2000)) return status('Give widths and a length between 3 cm and 2 m.', true);
  const right = project.pieces.reduce((m, p) => Math.max(m, p.position.x + Math.max(...p.points.map(q => q.x))), -Infinity);
  const cx = Number.isFinite(right) ? right + Math.max(w, b) / 2 + 80 : 0, cy = 0;
  drawing = [{ x: cx - w / 2, y: cy + len / 2 }, { x: cx - b / 2, y: cy - len / 2 }, { x: cx + b / 2, y: cy - len / 2 }, { x: cx + w / 2, y: cy + len / 2 }];
  closeDrawing();
  if (name && selected) { const p = piece(selected); if (p) { p.name = name; changed({ drape: false }); renderPiecePanel(); } }
  fitView();
}

// ---------------------------------------------------------------- precision, darts, notches, copies
const cm = mm => (Math.round(mm) / 10).toFixed(1);
const signOf = p => { const o = outline(p); return o.reduce((t, q, i) => { const r = o[(i + 1) % o.length]; return t + q.x * r.y - r.x * q.y; }, 0) >= 0 ? 1 : -1; };
function announcePoint() {
  const p = selected && piece(selected); if (!p || selPoint == null || !p.points[selPoint]) return;
  const q = p.points[selPoint]; let len = 0; try { len = F.patternEdgeLength(p, selPoint); } catch {}
  status(`${p.name}, point ${selPoint + 1} of ${p.points.length}: x ${cm(q.x)} cm, y ${cm(q.y)} cm; edge to the next point ${cm(len)} cm.`);
}
/** Moves point i+1 so edge i measures `target` mm (along its own direction; curves keep their handles relative to it). */
function setEdgeLength(p, i, target) {
  const n = p.points.length, j = (i + 1) % n, a = p.points[i];
  let next = p;
  for (let it = 0; it < 6; it++) {
    const cur = F.patternEdgeLength(next, i); if (!(cur > 0) || Math.abs(cur - target) < .2) break;
    const b = next.points[j], k = target / cur, nb = { x: Math.round((a.x + (b.x - a.x) * k) * 10) / 10, y: Math.round((a.y + (b.y - a.y) * k) * 10) / 10 }, dx = nb.x - b.x, dy = nb.y - b.y;
    next = { ...F.movePatternPoint(next, j, nb) };
    // Handles of the curves on either side of the moved point move with it, so the curve keeps its shape.
    next.curves = next.curves?.map(c => c.edgeIndex === i ? { ...c, c2: { x: c.c2.x + dx, y: c.c2.y + dy } } : c.edgeIndex === j ? { ...c, c1: { x: c.c1.x + dx, y: c.c1.y + dy } } : c);
  }
  return next;
}
function editPiece(next, message) {
  remember();
  const before = piece(next.id), tw = before && before.points.length === next.points.length ? twinFor(before) : null;
  try {
    project = F.updatePatternPiece(project, next);
    if (tw) { const t = Mirror.follow(before, next, tw.piece, tw); project = F.updatePatternPiece(project, t); }
    changed(); if (message) status(message + (tw ? ` ${tw.piece.name} follows (Mirror).` : '')); return true; }
  catch (err) { history.pop(); syncHistory(); status(err.message || 'That would make the outline cross itself.', true); renderPiecePanel(); return false; }
}
/** A point on edge i's cubic (or straight line) at parameter u, and the cubic split there (de Casteljau). */
function edgeCurve(p, i) {
  const n = p.points.length, A = p.points[i], B = p.points[(i + 1) % n], c = (p.curves || []).find(x => x.edgeIndex === i);
  const P = c ? [A, c.c1, c.c2, B] : [A, { x: A.x + (B.x - A.x) / 3, y: A.y + (B.y - A.y) / 3 }, { x: A.x + (B.x - A.x) * 2 / 3, y: A.y + (B.y - A.y) * 2 / 3 }, B];
  const at = u => { const v = 1 - u; return { x: v * v * v * P[0].x + 3 * v * v * u * P[1].x + 3 * v * u * u * P[2].x + u * u * u * P[3].x, y: v * v * v * P[0].y + 3 * v * v * u * P[1].y + 3 * v * u * u * P[2].y + u * u * u * P[3].y }; };
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  /** The part of the curve between parameters u0 and u1, as [start, c1, c2, end]. */
  const part = (u0, u1) => {
    const split = (Q, t) => { const a = lerp(Q[0], Q[1], t), b = lerp(Q[1], Q[2], t), cc = lerp(Q[2], Q[3], t), d = lerp(a, b, t), e = lerp(b, cc, t), f = lerp(d, e, t); return [[Q[0], a, d, f], [f, e, cc, Q[3]]]; };
    const right = split(P, u0)[1], t = u0 < 1 ? (u1 - u0) / (1 - u0) : 0; return split(right, t)[0];
  };
  const N = 240, table = [0]; let prev = at(0);
  for (let k = 1; k <= N; k++) { const q = at(k / N); table.push(table[k - 1] + Math.hypot(q.x - prev.x, q.y - prev.y)); prev = q; }
  const uAt = len => { const L = clamp(len, 0, table[N]); let k = 1; while (k < N && table[k] < L) k++; const t = (L - table[k - 1]) / Math.max(1e-9, table[k] - table[k - 1]); return (k - 1 + t) / N; };
  return { curved: !!c, at, part, length: table[N], uAt, lenAt: u => table[Math.round(clamp(u, 0, 1) * N)] };
}
/** The edge of the other piece that edge (pieceId, edge) is sewn to, and whether it runs the other way round. */
function seamPartner(pieceId, edge) {
  const si = project.seams.findIndex(sm => (sm.a.pieceId === pieceId && sm.a.edgeIndex === edge) || (sm.b.pieceId === pieceId && sm.b.edgeIndex === edge));
  if (si < 0) return null;
  const sm = project.seams[si], other = sm.a.pieceId === pieceId && sm.a.edgeIndex === edge ? sm.b : sm.a;
  if (other.pieceId === pieceId) return null;
  const p = piece(pieceId), q = piece(other.pieceId), a0 = p.points[edge], a1 = p.points[(edge + 1) % p.points.length], b0 = q.points[other.edgeIndex], b1 = q.points[(other.edgeIndex + 1) % q.points.length];
  // Pattern pieces lie upright: a mostly vertical seam joins top to top; a mostly horizontal one joins the ends nearest
  // each piece's centre line (the neck end of a shoulder, say) to each other.
  let reversed;
  if (Math.abs(a1.y - a0.y) >= Math.abs(a1.x - a0.x)) reversed = Math.sign(a1.y - a0.y) !== Math.sign(b1.y - b0.y);
  else { const cx = r => { const xs = r.points.map(t => t.x); return (Math.min(...xs) + Math.max(...xs)) / 2; }, pc = cx(p), qc = cx(q); reversed = (Math.abs(a0.x - pc) < Math.abs(a1.x - pc)) !== (Math.abs(b0.x - qc) < Math.abs(b1.x - qc)); }
  return { si, seam: sm, ref: other, reversed };
}
/** Dart tool: a 2 cm wide, 9 cm deep dart (shallower on small pieces) opened where the edge was clicked, its legs sewn.
 *  Curved edges keep their curve on both sides of the dart; a dart in a sewn edge (a bust dart in a side seam) splits
 *  the edge it was sewn to at the matching point and sews both parts again. */
function dartClick(pieceId, edge, at) {
  const p = piece(pieceId), n = p.points.length;
  // A click on a dart leg takes that dart out.
  const dart = project.seams.find(sm => sm.a.pieceId === p.id && sm.b.pieceId === p.id && [sm.a.edgeIndex, sm.b.edgeIndex].includes(edge));
  if (dart && pleatSeam(project, p, dart)) return status('That edge is a pleat: use the Pleat tool or the piece panel to take it out.', true);
  if (dart) return removeDart(p, dart);
  const E = edgeCurve(p, edge);
  if (E.length < 50) return status('That edge is too short for a dart (it needs 5 cm).', true);
  // The clicked place along the edge, kept 1 cm clear of both ends.
  let best = 0, bestD = Infinity; for (let k = 0; k <= 200; k++) { const q = E.at(k / 200), d = Math.hypot(q.x - at.x, q.y - at.y); if (d < bestD) { bestD = d; best = k / 200; } }
  const half = Math.min(10, E.length * .2), s0 = clamp(E.lenAt(best), half + 10, E.length - half - 10), u = E.uAt(s0), u0 = E.uAt(s0 - half), u1 = E.uAt(s0 + half);
  const mid = E.at(u), q0 = E.at(u0), q1 = E.at(u1), tl = Math.hypot(q1.x - q0.x, q1.y - q0.y) || 1, tx = (q1.x - q0.x) / tl, ty = (q1.y - q0.y) / tl;
  const sg = signOf(p), inward = { x: -ty * sg, y: tx * sg };
  const ys = p.points.map(q => q.y), xs = p.points.map(q => q.x), depth = Math.min(90, Math.max(30, Math.min(Math.max(...ys) - Math.min(...ys), Math.max(...xs) - Math.min(...xs)) * .3));
  const r = q => ({ x: Math.round(q.x), y: Math.round(q.y) }), L0 = r(q0), L1 = r(q1), apex = r({ x: mid.x + inward.x * depth, y: mid.y + inward.y * depth });
  const partner = seamPartner(p.id, edge);
  remember();
  const ins = withInserted(p, edge, [L0, apex, L1], ['Dart leg', 'Dart leg', p.edgeNames[edge] || 'Edge']);
  if (E.curved) {
    const a = E.part(0, u0), b = E.part(u1, 1), rr = q => ({ x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 });
    ins.piece.curves = [...(ins.piece.curves || []), { edgeIndex: edge, c1: rr(a[1]), c2: rr(a[2]) }, { edgeIndex: edge + 3, c1: rr(b[1]), c2: rr(b[2]) }];
  }
  let partnerNote = '';
  const extra = d => {
    d = F.bindPatternEdges(d, { pieceId: p.id, edgeIndex: edge + 1 }, { pieceId: p.id, edgeIndex: edge + 2 });
    if (!partner) return d;
    const f = E.lenAt(u0) / (E.lenAt(u0) + (E.length - E.lenAt(u1)));
    ({ d, note: partnerNote } = resewSplit(d, p.id, edge, edge + 3, partner, f));
    return d;
  };
  const ok = applyPieceEdit(ins.piece, p, ins.map, extra);
  if (ok) { selPoint = edge + 2; tool = 'select'; drawPattern(); renderPiecePanel(); status(`Dart cut into ${p.name}: ${cm(half * 2)} cm wide, ${cm(depth)} cm deep. Its legs are sewn; set the size in the piece panel.${partnerNote}`); }
}
/**
 * After an edge of piece `pid` was split into a first part `e0` and a last part `e1` (a dart or pleat cut into it), the
 * edge it was sewn to (`partner`, from seamPartner before the edit) is split at fraction `f` of its sewn length and both
 * parts are sewn again.
 */
function resewSplit(d, pid, e0, e1, partner, f) {
    const r = q => ({ x: Math.round(q.x), y: Math.round(q.y) });
    const q = d.pieces.find(x => x.id === partner.ref.pieceId), e = partner.ref.edgeIndex, PE = edgeCurve(q, e);
    const su = PE.uAt((partner.reversed ? 1 - f : f) * PE.length), split = r(PE.at(su));
    const qi = withInserted(q, e, [split], [q.edgeNames[e] || 'Edge']);
    if (PE.curved) { const a = PE.part(0, su), b = PE.part(su, 1); qi.piece.curves = [...(qi.piece.curves || []), { edgeIndex: e, c1: a[1], c2: a[2] }, { edgeIndex: e + 1, c1: b[1], c2: b[2] }]; }
    const qref = rf => rf.pieceId === q.id ? (qi.map(rf.edgeIndex) == null ? null : { ...rf, edgeIndex: qi.map(rf.edgeIndex) }) : rf;
    d = { ...d, pieces: d.pieces.map(x => x.id === q.id ? qi.piece : x), seams: d.seams.flatMap(sm => { const a = qref(sm.a), b = qref(sm.b); return a && b ? [{ ...sm, a, b }] : []; }) };
    d = F.updatePatternPiece(d, qi.piece);
    const first = partner.reversed ? e + 1 : e, second = partner.reversed ? e : e + 1;
    d = F.bindPatternEdges(d, { pieceId: pid, edgeIndex: e0 }, { pieceId: q.id, edgeIndex: first });
    d = F.bindPatternEdges(d, { pieceId: pid, edgeIndex: e1 }, { pieceId: q.id, edgeIndex: second });
    return { d, note: ` ${q.name}’s edge was split to match and both parts sewn again.` };
}
function dartsOf(p) {
  const n = p.points.length;
  return project.seams.map((sm, si) => ({ sm, si })).filter(({ sm }) => sm.a.pieceId === p.id && sm.b.pieceId === p.id && !pleatSeam(project, p, sm)).map(({ sm, si }) => {
    const [i, j] = [sm.a.edgeIndex, sm.b.edgeIndex].sort((x, y) => x - y), apex = (i + 1) % n === j ? j : (j + 1) % n === i ? i : null;
    return apex == null ? null : { si, apex, l0: (apex - 1 + n) % n, l1: (apex + 1) % n };
  }).filter(Boolean);
}
function removeDart(p, sm) {
  const d = dartsOf(p).find(x => project.seams[x.si] === sm); if (!d) return;
  remember(); const r = withoutPoints(p, new Set([d.l0, d.apex, d.l1]));
  if (applyPieceEdit(r.piece, p, r.map)) { selPoint = null; renderPiecePanel(); status(`Dart taken out of ${p.name}.`); }
}
/** Width (between the legs at the edge) and depth (edge to point) of a dart, in mm. */
function setDart(p, d, width, depth) {
  const L0 = p.points[d.l0], L1 = p.points[d.l1], apex = p.points[d.apex], mid = { x: (L0.x + L1.x) / 2, y: (L0.y + L1.y) / 2 };
  let tx = L1.x - L0.x, ty = L1.y - L0.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
  let ix = apex.x - mid.x, iy = apex.y - mid.y; const il = Math.hypot(ix, iy) || 1; ix /= il; iy /= il;
  const pts = [...p.points], r = v => Math.round(v);
  pts[d.l0] = { x: r(mid.x - tx * width / 2), y: r(mid.y - ty * width / 2) }; pts[d.l1] = { x: r(mid.x + tx * width / 2), y: r(mid.y + ty * width / 2) }; pts[d.apex] = { x: r(mid.x + ix * depth), y: r(mid.y + iy * depth) };
  editPiece({ ...p, points: pts }, `Dart set to ${cm(width)} cm wide, ${cm(depth)} cm deep.`);
}
// ---------------------------------------------------------------- pleats (slash and spread)
/** The first point hit going from `from` along `dir` across the piece, skipping edge `skip`: { edge, u, point, dist }. */
function castAcross(p, from, dir, skip) {
  let best = null; const n = p.points.length, K = 48;
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    const E = edgeCurve(p, i); let prev = E.at(0);
    for (let k = 1; k <= K; k++) {
      const q = E.at(k / K), ex = q.x - prev.x, ey = q.y - prev.y, den = dir.x * ey - dir.y * ex;
      if (Math.abs(den) > 1e-9) {
        const wx = prev.x - from.x, wy = prev.y - from.y, lam = (wx * ey - wy * ex) / den, mu = (wx * dir.y - wy * dir.x) / den;
        if (lam > 1 && mu >= 0 && mu <= 1 && (!best || lam < best.dist)) best = { edge: i, u: (k - 1 + mu) / K, point: { x: from.x + dir.x * lam, y: from.y + dir.y * lam }, dist: lam };
      }
      prev = q;
    }
  }
  return best;
}
/** The point where a pleat's spread meets the far edge again (B′ of the pair B′, B), found by its shift. */
function pleatEnd(p, pl) {
  const n = p.points.length, [i0, , i1] = pl.points, A = p.points[i0], A2 = p.points[i1], sx = A2.x - A.x, sy = A2.y - A.y;
  for (let k = 1, j = (i1 + 1) % n; k < n; k++, j = (j + 1) % n) { const a = p.points[j], b = p.points[(j + 1) % n]; if (Math.hypot(a.x - sx - b.x, a.y - sy - b.y) < 1.5) return j; }
  return null;
}
/** Pleat tool: slashes the piece from the clicked place straight across, spreads it by twice the depth and sews the fold. */
function pleatClick(pieceId, edge, at, depth = 25) {
  const p = piece(pieceId), n = p.points.length;
  const hit = pleatsOn(F, project, p).find(q => q.edges.includes(edge)); if (hit) return removePleat(p, hit);
  const onDart = e => project.seams.some(sm => sm.a.pieceId === p.id && sm.b.pieceId === p.id && [sm.a.edgeIndex, sm.b.edgeIndex].includes(e));
  if (onDart(edge)) return status('That edge is part of a dart: put the pleat on another edge.', true);
  const E = edgeCurve(p, edge); if (E.length < 40) return status('That edge is too short for a pleat (it needs 4 cm).', true);
  let best = 0, bestD = Infinity; for (let k = 0; k <= 200; k++) { const q = E.at(k / 200), d = Math.hypot(q.x - at.x, q.y - at.y); if (d < bestD) { bestD = d; best = k / 200; } }
  const s0 = clamp(E.lenAt(best), 15, E.length - 15), u = E.uAt(s0), A = E.at(u), qa = E.at(E.uAt(s0 - 2)), qb = E.at(E.uAt(s0 + 2));
  const tl = Math.hypot(qb.x - qa.x, qb.y - qa.y) || 1, t = { x: (qb.x - qa.x) / tl, y: (qb.y - qa.y) / tl }, sg = signOf(p), inward = { x: -t.y * sg, y: t.x * sg };
  const cut = castAcross(p, A, inward, edge);
  if (!cut) return status('A pleat needs a straight line across the piece from that edge.', true);
  if (onDart(cut.edge)) return status('The pleat line would run into a dart: try another place.', true);
  const f = cut.edge, s = depth * 2, sh = { x: t.x * s, y: t.y * s }, r = q => ({ x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 }), mv = q => ({ x: q.x + sh.x, y: q.y + sh.y });
  const chain = new Set(); for (let i = (edge + 1) % n; ; i = (i + 1) % n) { chain.add(i); if (i === f) break; }
  const B = cut.point, points = [], names = [], allow = [], idx = [], al = i => p.edgeAllowance?.[i] ?? null;
  for (let i = 0; i < n; i++) {
    idx[i] = points.length; points.push(r(chain.has(i) ? mv(p.points[i]) : p.points[i])); names.push(p.edgeNames[i] || 'Edge'); allow.push(al(i));
    if (i === edge) { points.push(r(A), r({ x: A.x + sh.x / 2, y: A.y + sh.y / 2 }), r(mv(A))); names.push('Pleat', 'Pleat', p.edgeNames[i] || 'Edge'); allow.push(al(i), al(i), al(i)); }
    if (i === f) { points.push(r(mv(B)), r(B)); names.push(p.edgeNames[i] || 'Edge', p.edgeNames[i] || 'Edge'); allow.push(al(i), al(i)); }
  }
  const map = i => i === edge || i === f ? null : idx[i];
  const curves = [];
  for (const c of p.curves || []) {
    const i = c.edgeIndex;
    if (i === edge) { const a = E.part(0, u), b = E.part(u, 1); curves.push({ edgeIndex: idx[i], c1: r(a[1]), c2: r(a[2]) }, { edgeIndex: idx[i] + 3, c1: r(mv(b[1])), c2: r(mv(b[2])) }); }
    else if (i === f) { const F2 = edgeCurve(p, f), a = F2.part(0, cut.u), b = F2.part(cut.u, 1); curves.push({ edgeIndex: idx[i], c1: r(mv(a[1])), c2: r(mv(a[2])) }, { edgeIndex: idx[i] + 2, c1: r(b[1]), c2: r(b[2]) }); }
    else curves.push(chain.has(i) ? { ...c, edgeIndex: idx[i], c1: r(mv(c.c1)), c2: r(mv(c.c2)) } : { ...c, edgeIndex: idx[i] });
  }
  const notches = (p.notches || []).filter(x => map(x.edgeIndex) != null).map(x => ({ ...x, edgeIndex: map(x.edgeIndex) }));
  const next = { ...p, points, edgeNames: names, edgeAllowance: p.edgeAllowance ? allow : undefined, curves: curves.length ? curves : undefined, notches: notches.length ? notches : undefined, gradeRules: undefined };
  const partner = seamPartner(p.id, edge), farSewn = project.seams.some(sm => [sm.a, sm.b].some(x => x.pieceId === p.id && x.edgeIndex === f));
  remember();
  let partnerNote = '';
  const extra = d => {
    d = F.bindPatternEdges(d, { pieceId: p.id, edgeIndex: idx[edge] + 1 }, { pieceId: p.id, edgeIndex: idx[edge] + 2 });
    if (partner) ({ d, note: partnerNote } = resewSplit(d, p.id, idx[edge], idx[edge] + 3, partner, E.lenAt(u) / E.length));
    return d;
  };
  if (applyPieceEdit(next, p, map, extra)) {
    selPoint = idx[edge] + 1; drawPattern(); renderPiecePanel();
    status(`Pleat folded into ${p.name}: ${cm(depth)} cm deep, the piece spread ${cm(s)} cm from “${p.edgeNames[edge] || 'the edge'}” to “${p.edgeNames[f] || 'the far edge'}”, and the fold sewn at the edge.${partnerNote}${farSewn ? ` The seam on “${p.edgeNames[f] || 'the far edge'}” was unpicked: sew it again.` : ''}`);
  }
}
/** The pleat's points: A, its fold point M, A′; the spread side's points after A′ up to B′ move with it. */
function setPleat(p, pl, depth) {
  const n = p.points.length, [i0, m, i1] = pl.points, j = pleatEnd(p, pl); if (j == null) return;
  const A = p.points[i0], A2 = p.points[i1], len = Math.hypot(A2.x - A.x, A2.y - A.y) || 1, t = { x: (A2.x - A.x) / len, y: (A2.y - A.y) / len };
  const d = (depth * 2 - len), dv = { x: t.x * d, y: t.y * d }, mv = q => ({ x: Math.round((q.x + dv.x) * 10) / 10, y: Math.round((q.y + dv.y) * 10) / 10 });
  const moving = new Set(); for (let i = i1; ; i = (i + 1) % n) { moving.add(i); if (i === j) break; }
  const points = p.points.map((q, i) => moving.has(i) ? mv(q) : q); points[m] = { x: Math.round((A.x + points[i1].x) * 5) / 10, y: Math.round((A.y + points[i1].y) * 5) / 10 };
  const curves = (p.curves || []).map(c => moving.has(c.edgeIndex) && moving.has((c.edgeIndex + 1) % n) ? { ...c, c1: mv(c.c1), c2: mv(c.c2) } : c);
  editPiece({ ...p, points, curves: p.curves ? curves : undefined }, `Pleat set to ${cm(depth)} cm deep (the piece spread ${cm(depth * 2)} cm).`);
}
/** Takes a pleat out: the spread side moves back and the points the pleat added go. */
function removePleat(p, pl) {
  const n = p.points.length, [i0, m, i1] = pl.points, j = pleatEnd(p, pl);
  if (j == null) return status('That pleat no longer runs across the piece: undo (Ctrl+Z) to take it out.', true);
  const A = p.points[i0], A2 = p.points[i1], sh = { x: A.x - A2.x, y: A.y - A2.y }, back = q => ({ x: Math.round((q.x + sh.x) * 10) / 10, y: Math.round((q.y + sh.y) * 10) / 10 });
  const moving = new Set(); for (let i = i1; ; i = (i + 1) % n) { moving.add(i); if (i === j) break; }
  const gone = new Set([m, i1, j]), points = [], names = [], allow = [], curves = [], notches = [], newIdx = [];
  // Each kept point starts a new edge; it takes the data of the old edge that runs on from it (after A, the edge after A′).
  for (let i = 0; i < n; i++) {
    if (gone.has(i)) continue;
    const src = i === i0 ? i1 : i;
    newIdx[i] = points.length; points.push(moving.has(i) ? back(p.points[i]) : p.points[i]);
    names.push(p.edgeNames[src] || 'Edge'); allow.push(p.edgeAllowance?.[src] ?? null);
    const c = (p.curves || []).find(x => x.edgeIndex === src);
    if (c) { const shifted = moving.has(src); curves.push({ ...c, edgeIndex: newIdx[i], c1: shifted ? back(c.c1) : c.c1, c2: shifted ? back(c.c2) : c.c2 }); }
    for (const x of (p.notches || []).filter(x => x.edgeIndex === src)) notches.push({ ...x, edgeIndex: newIdx[i] });
  }
  // Old edges map to the new edge starting at the same kept point; the pleat legs and the spread edge go.
  const map = e => e === i0 || e === m || e === j ? null : e === i1 ? newIdx[i0] : gone.has(e) ? null : newIdx[e];
  const next = { ...p, points, edgeNames: names, edgeAllowance: p.edgeAllowance ? allow : undefined, curves: curves.length ? curves : undefined, notches: notches.length ? notches : undefined, gradeRules: undefined };
  remember();
  if (applyPieceEdit(next, p, map)) { selPoint = null; renderPiecePanel(); status(`Pleat taken out of ${p.name}.`); }
}
// ---------------------------------------------------------------- facings
const isSewn = (pid, e) => project.seams.some(sm => [sm.a, sm.b].some(x => x.pieceId === pid && x.edgeIndex === e));
const firstWord = name => String(name || '').toLowerCase().split(/[\s-]+/)[0];
/** The run of unsewn edges around `edge` that share its first word (neck-left, neck-right…): the opening a facing finishes. */
function openingRun(p, edge) {
  const n = p.points.length, w = firstWord(p.edgeNames[edge]), same = e => !isSewn(p.id, e) && firstWord(p.edgeNames[e]) === w;
  if (!same(edge)) return [edge];
  let a = edge, b = edge;
  for (let k = 0; k < n - 1 && same((a - 1 + n) % n) && (a - 1 + n) % n !== b; k++) a = (a - 1 + n) % n;
  for (let k = 0; k < n - 1 && same((b + 1) % n) && (b + 1) % n !== a; k++) b = (b + 1) % n;
  const run = []; for (let e = a; ; e = (e + 1) % n) { run.push(e); if (e === b) break; }
  return run;
}
/** The openings of a piece a facing can finish: one entry per run of unsewn edges. */
function openingsOf(p) {
  const seen = new Set(), out = [];
  for (let e = 0; e < p.points.length; e++) { if (seen.has(e) || isSewn(p.id, e)) continue; const run = openingRun(p, e); run.forEach(x => seen.add(x)); out.push(run); }
  return out;
}
/**
 * A facing for the opening along edges `run` of piece `p`: a band `width` wide cut to the opening's own shape (its outer
 * edges are the opening's edges, curves and all), ending along the neighbouring edges, sewn to the opening, and left out
 * of the drape (role 'facing').
 */
function addFacing(p, run, width = 50) {
  const n = p.points.length, sg = signOf(p), r = q => ({ x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10 });
  const curveOf = e => (p.curves || []).find(c => c.edgeIndex === e);
  const tangent = (e, end) => { const E = edgeCurve(p, e), u0 = end ? .98 : 0, u1 = end ? 1 : .02, a = E.at(u0), b = E.at(u1), l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };
  const inward = t => ({ x: -t.y * sg, y: t.x * sg });
  const outer = run.map(e => p.points[e]).concat([p.points[(run.at(-1) + 1) % n]]);
  // Inner corners: each joint moved `width` in along the mean of its two edges' inward normals (mitred).
  const inner = outer.map((q, k) => {
    const ns = []; if (k > 0) ns.push(inward(tangent(run[k - 1], true))); if (k < run.length) ns.push(inward(tangent(run[k], false)));
    const m = { x: ns.reduce((s, v) => s + v.x, 0) / ns.length, y: ns.reduce((s, v) => s + v.y, 0) / ns.length }, ml = Math.hypot(m.x, m.y) || 1, cos = Math.max(.5, ml);
    return { x: q.x + m.x / ml * width / cos, y: q.y + m.y / ml * width / cos };
  });
  // The two ends follow the edges either side of the opening (a neck facing ends along the shoulder seams).
  const along = (e, fromEnd) => { const E = edgeCurve(p, e); if (E.length < width * 1.2) return null; return E.at(E.uAt(fromEnd ? E.length - width : width)); };
  const before = (run[0] - 1 + n) % n, after = (run.at(-1) + 1) % n;
  if (!run.includes(before)) { const q = along(before, true); if (q) inner[0] = q; }
  if (!run.includes(after)) { const q = along(after, false); if (q) inner[inner.length - 1] = q; }
  // Outline: outer edges forward, the end, inner edges back, the other end.
  const pts = [...outer, ...inner.slice().reverse()], k = run.length;
  const names = [...run.map(e => p.edgeNames[e] || 'Edge'), p.edgeNames[after] || 'End', ...run.map(() => 'Facing edge'), p.edgeNames[before] || 'End'];
  const curves = [];
  run.forEach((e, i) => {
    const c = curveOf(e); if (!c) return;
    curves.push({ edgeIndex: i, c1: r(c.c1), c2: r(c.c2) });
    // The inner edge runs the other way: its handles are the outer ones moved in, swapped.
    const d0 = { x: inner[i].x - outer[i].x, y: inner[i].y - outer[i].y }, d1 = { x: inner[i + 1].x - outer[i + 1].x, y: inner[i + 1].y - outer[i + 1].y };
    curves.push({ edgeIndex: 2 * k - i, c1: r({ x: c.c2.x + d1.x, y: c.c2.y + d1.y }), c2: r({ x: c.c1.x + d0.x, y: c.c1.y + d0.y }) });
  });
  const xs = pts.map(q => q.x), ys = pts.map(q => q.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, mv = q => r({ x: q.x - cx, y: q.y - cy });
  const right = project.pieces.reduce((m, x) => Math.max(m, x.position.x + Math.max(...x.points.map(q => q.x))), -Infinity), w = Math.max(...xs) - Math.min(...xs);
  const label = firstWord(p.edgeNames[run[0]]) || 'opening', id = newPieceId();
  const facing = { id, name: `${p.name} ${label} facing`, role: 'facing', points: pts.map(mv), edgeNames: names, curves: curves.length ? curves.map(c => ({ ...c, c1: mv(c.c1), c2: mv(c.c2) })) : undefined,
    grainAngle: p.grainAngle || 0, seamAllowance: p.seamAllowance ?? 10, cutQuantity: p.cutQuantity || 1, mirror: !!p.mirror, position: { x: Math.round(right + w / 2 + 80), y: Math.round(p.position.y + cy) }, rotation: 0 };
  remember();
  try {
    let d = { ...project, pieces: [...project.pieces, facing] };
    d = F.updatePatternPiece(d, facing);
    run.forEach((e, i) => { d = F.bindPatternEdges(d, { pieceId: p.id, edgeIndex: e }, { pieceId: id, edgeIndex: i }); });
    project = d; selected = id; selPoint = null; changed({ drape: false }); renderPiecePanel(); fitView();
    status(`${facing.name} added: ${cm(width)} cm wide, cut to the opening’s shape and sewn to it. Facings are cut with interfacing and turned inside, so they are in the files but not on the drape.`);
  } catch (err) { history.pop(); syncHistory(); status(err.message || 'That facing would cross itself: try a narrower one.', true); }
}
/** Notch tool: adds a notch where the edge was clicked, or removes one of yours within 1 cm. */
function notchClick(pieceId, edge, at) {
  const p = piece(pieceId); let pts; try { pts = F.samplePatternEdge(p, edge); } catch { return; }
  let total = 0, best = 0, bestD = Infinity; const lens = [];
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], l = Math.hypot(b.x - a.x, b.y - a.y), u = l ? clamp(((at.x - a.x) * (b.x - a.x) + (at.y - a.y) * (b.y - a.y)) / (l * l), 0, 1) : 0, d = Math.hypot(a.x + (b.x - a.x) * u - at.x, a.y + (b.y - a.y) * u - at.y); if (d < bestD) { bestD = d; best = total + l * u; } total += l; lens.push(l); }
  const fraction = total ? best / total : .5, mine = (p.notches || []).find(x => x.edgeIndex === edge && Math.abs(x.fraction - fraction) * total < 10);
  const notches = mine ? p.notches.filter(x => x !== mine) : [...(p.notches || []), { id: 'notch-' + crypto.randomUUID().slice(0, 8), edgeIndex: edge, fraction: Math.round(fraction * 1000) / 1000, depth: 6, label: '' }];
  editPiece({ ...p, notches: notches.length ? notches : undefined }, mine ? 'Notch removed.' : `Notch added ${cm(best)} cm along the edge.`);
}
const newPieceId = () => 'piece-' + crypto.randomUUID().slice(0, 8);
function widthOf(p) { const xs = outline(p).map(q => q.x); return Math.max(...xs) - Math.min(...xs); }
/** A copy of piece `p` (and its artwork) beside it; mirrored for the other side of the body when `mirror` is set. */
function copyPiece(p, { mirror = false, graphics = project.graphics || [], at = null } = {}) {
  remember();
  const id = newPieceId(), copy = { ...structuredClone(p), id, name: mirror ? `${p.name} (other side)` : `${p.name} copy`, position: at || { x: Math.round(p.position.x + widthOf(p) + 60), y: p.position.y } };
  if (mirror && p.stockPlacement?.side) copy.stockPlacement = { ...p.stockPlacement, side: -p.stockPlacement.side };
  // A drawn front mirrored is its back (and the other way round): the cloth then wraps one round the front of the body
  // and the other round the back, instead of both on the front.
  if (mirror && !p.stockPlacement && (p.role === 'front' || p.role === 'back') && !project.pieces.some(x => x.id !== p.id && x.role === (p.role === 'front' ? 'back' : 'front'))) {
    copy.role = p.role === 'front' ? 'back' : 'front';
    if (/^(front|back)$/i.test(p.name)) copy.name = copy.role === 'back' ? 'Back' : 'Front';
    copy.edgeNames = copy.edgeNames.map(n => n.replace(/^attach-(left|right)-(front|back)$/, `attach-$1-${copy.role}`));
  }
  try {
    let draft = { ...project, pieces: [...project.pieces, copy], graphics: [...(project.graphics || []), ...graphics.filter(g => g.pieceId === p.id).map(g => ({ ...g, id: crypto.randomUUID(), pieceId: id }))].slice(0, 32) };
    draft = F.updatePatternPiece(draft, copy);
    // A front copied to the back keeps its orientation: pattern pieces are drawn as the body is seen from the front, so
    // its left side sews to the front's left side. Anything else mirrored is flipped (a left sleeve from a right one).
    if (mirror && copy.role === p.role) draft = F.mirrorPatternPiece(draft, id, 'x');
    project = draft; selected = id; selPoint = null; changed();
    status(mirror ? (copy.role !== p.role ? `${copy.name} added for the ${copy.role} of the body. Press Auto-sew (More tools) to join the sides and shoulders.` : `${copy.name} added as a mirror image. Sew it to ${p.name} with Auto-sew or the Sew tool.`) : `${copy.name} added.`);
  } catch (err) { history.pop(); syncHistory(); status(err.message, true); }
}
/** Trues up seam `si`: its second edge is made the same length as the first. */
function trueUp(si) {
  const sm = project.seams[si], pa = piece(sm.a.pieceId), pb = piece(sm.b.pieceId);
  try { const target = F.patternEdgeLength(pa, sm.a.edgeIndex); editPiece(setEdgeLength(pb, sm.b.edgeIndex, target), `Seam ${si + 1} trued up: both edges ${cm(target)} cm.`); }
  catch (err) { status(err.message, true); }
}
let clothWidth = 1500;
/** Fabric to buy: the pieces nested on cloth of the chosen width, grain down its length (see marker()). */
function fabricLine() {
  let words = ''; try { words = fabricNeeded(F, project, clothWidth); } catch {}
  if (!words) return null;
  const pick = h('select', { ariaLabel: 'Cloth width' }, ...[[1120, '112 cm'], [1400, '140 cm'], [1500, '150 cm'], [1600, '160 cm']].map(([v, t]) => h('option', { value: v, textContent: t, selected: v === clothWidth })));
  pick.onchange = () => { clothWidth = +pick.value; renderCheck(); $('make-check').querySelector('select')?.focus(); };
  return h('p', { className: 'mk-fabric-need' }, h('strong', { textContent: 'Fabric: ' }), `about ${words}. `, h('label', {}, 'Cloth width ', pick));
}
function renderCheck() {
  const box = $('make-check'); if (!box || !project?.pieces) return;
  let issues = []; try { issues = productionCheck(F, project); } catch {}
  const errors = issues.filter(i => i.level === 'error').length, warns = issues.filter(i => i.level === 'warn').length;
  box.replaceChildren(h('p', { className: 'field-label', textContent: 'Production check' }),
    h('p', { className: 'mk-check-sum ' + (errors ? 'is-error' : warns ? 'is-warn' : 'is-ok'), textContent: errors ? `${errors} thing${errors > 1 ? 's' : ''} to fix before cutting` : warns ? `Ready to cut · ${warns} note${warns > 1 ? 's' : ''}` : 'Ready to cut: every piece is sewn, notched, grained and allowanced.' }),
    h('ul', { className: 'mk-check-list' }, ...issues.slice(0, 8).map(i => { const li = h('li', { className: 'is-' + i.level }); const b = h('button', { type: 'button', className: 'mk-linkish', textContent: i.text }); b.onclick = () => { if (i.pieceId) { selected = i.pieceId; selPoint = null; drawPattern(); renderPiecePanel(); } }; li.append(b); return li; })),
    fabricLine());
}
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const fileBase = () => (project.name || 'garment').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'garment';
function exportAs(kind) {
  const size = orderSize();
  try {
    if (kind.startsWith('nest-')) {
      // Every size on one sheet, each graded from this pattern with its changes kept.
      if (!project.draft) return status('A graded set needs a pattern begun from one of the blocks above.', true);
      const sets = B.gradedSet(project), as = kind.slice(5), base = fileBase().replace(/-(XS|S|M|L|XL|XXL)$/, '') + '-XS-XXL';
      if (as === 'dxf') download(base + '.dxf', nestDxf(F, sets), 'application/dxf'); else if (as === 'svg') download(base + '.svg', nestSvg(F, sets), 'image/svg+xml'); else download(base + '.pdf', nestPdf(F, sets, { paper: 'a0' }), 'application/pdf');
      return status('All sizes, XS to XXL, downloaded as one graded nest.');
    }
    if (kind === 'svg') download(fileBase() + '-pattern.svg', patternSvg(F, project, { size }), 'image/svg+xml');
    else if (kind === 'dxf') download(fileBase() + '-pattern.dxf', patternDxf(F, project, { size }), 'application/dxf');
    else if (kind === 'design') download(fileBase() + '.btrgarment.json', F.serializeGarment(project), 'application/json');
    else if (kind === 'spec') download(fileBase().replace(/-(XS|S|M|L|XL|XXL)$/, '') + '-spec.csv', T.specCsv(T.specFor(project, B, size), project.name || ''), 'text/csv');
    else if (kind === 'bom') download(fileBase().replace(/-(XS|S|M|L|XL|XXL)$/, '') + '-bom.csv', T.bomCsv(T.bom(project, { cloth: fabricNeeded(F, project) }), project.name || ''), 'text/csv');
    else if (kind === 'sewing') download(fileBase() + '-construction.txt', T.constructionLines(project).join('\n') + '\n', 'text/plain');
    else download(fileBase() + `-pattern-${kind}.pdf`, patternPdf(F, project, { size, paper: kind, sheets: T.sheetsFor(project, B, size, { cloth: fabricNeeded(F, project) }) }), 'application/pdf');
    status({ svg: 'SVG pattern downloaded (1:1, millimetres).', dxf: 'DXF downloaded (AAMA / ASTM D6673 layers, millimetres).', spec: 'Spec sheet downloaded: every point of measure in every size, with tolerances.', bom: 'Bill of materials downloaded: cloth, trims, thread and labels.', sewing: 'Construction downloaded: the sewing order and the stitch on every seam.', design: 'Design file downloaded: open it here on any device.', a4: 'A4 PDF downloaded, with the spec and the sewing order: print at 100% and tape the pages by their letters.', letter: 'US Letter PDF downloaded: print at 100% and tape the pages by their letters.', a0: 'Plotter PDF downloaded.' }[kind]);
  } catch (err) { console.warn('Lab export:', err); status('The pattern could not be exported: ' + (err.message || err), true); }
}
function openDesign(text, label = 'Design') {
  try { const next = F.parseGarment(text); if (project?.pieces) remember(); block = ''; project = next; syncFit(); selected = project.pieces[0]?.id || null; selPoint = null; userView = null; renderFabric(); changed(); status(`${label} opened: ${project.pieces.length} pieces, ${project.seams.length} seams.`); return true; }
  catch (err) { status('That file is not a Garment Lab design: ' + (err.message || ''), true); return false; }
}
/** Saved online: a link that opens this design on any device (/lab#make=ID). */
async function saveOnline() {
  const btn = $('make-save-link'); btn.disabled = true; status('Saving your design…');
  try {
    let saved = {}; try { saved = JSON.parse(localStorage.getItem('btr-make-saved') || '{}'); } catch {}
    const mine = saved.id && saved.key ? saved : null;
    const res = await fetch(mine ? '/api/lab/designs/' + mine.id : '/api/lab/designs', { method: mine ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: mine?.key, project: F.serializeGarment(project) }) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404 && mine) { localStorage.removeItem('btr-make-saved'); btn.disabled = false; return saveOnline(); }
    if (!res.ok) throw new Error(data.error || 'The design could not be saved.');
    localStorage.setItem('btr-make-saved', JSON.stringify({ id: data.id, key: mine?.key || data.key }));
    const link = location.origin + '/lab#make=' + data.id;
    try { await navigator.clipboard.writeText(link); } catch {}
    $('make-link').replaceChildren(h('a', { href: link, textContent: link }), ' · copied');
    status('Saved. The link opens this design on any device.');
  } catch (err) { status(err.message || 'The design could not be saved.', true); }
  btn.disabled = false;
}
async function loadOnline(id) {
  try {
    const res = await fetch('/api/lab/designs/' + encodeURIComponent(id)), data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'That design link has expired.');
    return openDesign(data.project, 'Shared design');
  } catch (err) { status(err.message, true); return false; }
}

// ---------------------------------------------------------------- selected piece: name, role, mirror, graphics
const openFolds = new Set();
/** A section of the piece panel that can be folded away; it stays as the visitor left it across redraws. */
function fold(key, title, open, ...kids) {
  const d = h('details', { className: 'mk-sub' }, h('summary', { textContent: title }), ...kids.filter(Boolean));
  d.dataset.fold = key; d.open = openFolds.has(key) || (open && !openFolds.has('!' + key));
  d.addEventListener('toggle', () => { openFolds.delete(d.open ? '!' + key : key); openFolds.add(d.open ? key : '!' + key); });
  return d;
}
function renderPiecePanel() {
  const p = selected && piece(selected), box = $('make-piece');
  // Every piece as a button: the keyboard (and screen reader) way to choose one.
  const list = project.pieces.length ? h('div', { className: 'mk-piece-list', role: 'group', ariaLabel: 'Pieces' }, ...project.pieces.map(x => { const b = h('button', { type: 'button', className: 'mk-chip', textContent: x.name, ariaPressed: String(x.id === selected) }); b.onclick = () => { selected = x.id; selPoint = null; selGraphic = null; lookAt(x.id); drawPattern(); renderPiecePanel(); status(`${x.name} selected: ${x.points.length} points. Arrow keys move it; [ and ] step through its points.`); }; return b; })) : null;
  if (!p) { box.replaceChildren(...[list, h('p', { className: 'fine', textContent: project.pieces.length ? 'Select a piece on the pattern (or above) to edit it or put artwork on it.' : 'Draw your first piece, or start from a block above.' })].filter(Boolean)); renderCheck(); return; }
  if (selPoint != null && !p.points[selPoint]) selPoint = null;
  const seams = project.seams.filter(sm => sm.a.pieceId === p.id || sm.b.pieceId === p.id).length;
  const name = h('input', { value: p.name, maxLength: 60, ariaLabel: 'Piece name' });
  name.onchange = () => { remember(); p.name = name.value.trim() || p.name; changed({ drape: false }); };
  const role = h('select', { ariaLabel: 'Where this piece sits on the body' }, ...[['front', 'Front of the body'], ['back', 'Back of the body'], ['free', 'Free (sleeve, panel…)'], ['facing', 'Facing (cut and sewn inside, not draped)']].map(([v, t]) => h('option', { value: v, textContent: t, selected: p.role === v })));
  role.onchange = () => { remember(); p.role = role.value; changed(); };
  const btn = (label, title, fn) => { const b = h('button', { type: 'button', className: 'ghost', textContent: label, title }); b.onclick = fn; return b; };
  const mirror = btn('Mirror copy', 'Add this piece flipped, for the other side of the body (Ctrl+M)', () => copyPiece(p, { mirror: true }));
  const flip = btn('Flip', 'Flip this piece left to right in place', () => { remember(); try { project = F.mirrorPatternPiece(project, p.id, 'x'); changed(); } catch (err) { history.pop(); status(err.message, true); } });
  const dup = btn('Duplicate', 'Copy this piece and its artwork (Ctrl+D)', () => copyPiece(p));
  const del = btn('Delete piece', 'Delete this piece and its seams', () => { remember(); if (p.bank) { project = Bank.removeBankPiece(F, project, p.id); selected = project.pieces[0]?.id || null; selPoint = null; changed(); status(`${p.name} taken off. Undo brings it back.`); return; } project = { ...project, pieces: project.pieces.filter(x => x.id !== p.id), seams: project.seams.filter(sm => sm.a.pieceId !== p.id && sm.b.pieceId !== p.id), graphics: (project.graphics || []).filter(g => g.pieceId !== p.id) }; selected = project.pieces[0]?.id || null; selPoint = null; changed(); status(`${p.name} deleted. Undo brings it back.`); });
  // Measurements: the selected point and the edge that starts at it, typed in centimetres.
  const num = (label, value, step, onSet, unitLabel = 'cm', extra = {}) => {
    const input = h('input', { type: 'number', step, value, inputMode: 'decimal', ...extra }); input.setAttribute('aria-label', label);
    input.onchange = () => { const v = parseFloat(input.value); if (Number.isFinite(v)) onSet(v); };
    return h('label', { className: 'mk-num' }, h('span', { textContent: label }), input, h('small', { textContent: unitLabel }));
  };
  let inspector;
  if (selPoint != null) {
    const i = selPoint, q = p.points[i], n = p.points.length, j = (i + 1) % n, b = p.points[j];
    let len = 0; try { len = F.patternEdgeLength(p, i); } catch {}
    const ang = Math.round(Math.atan2(b.y - q.y, b.x - q.x) * 1800 / Math.PI) / 10;
    const move = (x, y) => { try { editPiece(F.movePatternPoint(p, i, { x, y }), `Point ${i + 1} moved to ${cm(x)}, ${cm(y)} cm.`); } catch (err) { status(err.message, true); } };
    inspector = h('div', { className: 'mk-inspector' },
      h('span', { className: 'field-label', textContent: `Point ${i + 1} of ${n}` + (p.edgeNames[i] ? ` · edge “${p.edgeNames[i]}”` : '') }),
      h('div', { className: 'mk-num-row' },
        num('X', (q.x / 10).toFixed(1), .1, v => move(Math.round(v * 10), q.y)), num('Y', (q.y / 10).toFixed(1), .1, v => move(q.x, Math.round(v * 10))),
        num('Edge length', (len / 10).toFixed(1), .1, v => { if (v <= 0) return; try { editPiece(setEdgeLength(p, i, v * 10), `Edge ${i + 1} is now ${v.toFixed(1)} cm.`); } catch (err) { status(err.message, true); } }),
        num('Angle', ang, 1, v => { const a = v * Math.PI / 180; try { editPiece(F.movePatternPoint(p, j, { x: Math.round(q.x + Math.cos(a) * len), y: Math.round(q.y + Math.sin(a) * len) }), `Edge ${i + 1} turned to ${v}°.`); } catch (err) { status(err.message, true); } }, '°'),
        num('Allowance', allowanceOf(p, i), 1, v => { const ea = Array.from({ length: n }, (_, k) => p.edgeAllowance?.[k] ?? null); ea[i] = clamp(Math.round(v), 0, 80); editPiece({ ...p, edgeAllowance: ea }, `Edge ${i + 1} seam allowance ${ea[i]} mm.`); }, 'mm', { min: 0, max: 80 })),
      coarse ? h('div', { className: 'mk-nudge', role: 'group', ariaLabel: 'Nudge the point' }, ...[['←', -1, 0], ['↑', 0, 1], ['↓', 0, -1], ['→', 1, 0]].map(([t, dx, dy]) => btn(t, 'Move the point 1 mm', () => move(q.x + dx, q.y + dy)))) : null,
      h('p', { className: 'fine', textContent: 'Arrow keys move the point 1 mm (Shift: 1 cm); [ and ] step to the previous or next point; Delete removes it.' }));
  } else inspector = h('p', { className: 'fine mk-inspector-hint', textContent: 'Click a point (or press ]) to type its position, the length and angle of the edge after it, and that edge’s seam allowance.' });
  // Cutting: seam allowance, grain, how many to cut.
  const cutting = h('div', { className: 'mk-num-row mk-cutting' },
    num('Seam allowance', p.seamAllowance ?? 10, 1, v => editPiece({ ...p, seamAllowance: clamp(Math.round(v), 0, 50) }, `Seam allowance ${clamp(Math.round(v), 0, 50)} mm (hems ${25} mm unless set per edge).`), 'mm', { min: 0, max: 50 }),
    num('Grain', p.grainAngle || 0, 5, v => editPiece({ ...p, grainAngle: clamp(Math.round(v), -180, 180) }, `Grainline at ${Math.round(v)}° (0 runs straight up the piece; 45 is the bias).`), '°'),
    num('Cut', p.cutQuantity || 1, 1, v => editPiece({ ...p, cutQuantity: clamp(Math.round(v), 1, 12) }), '×', { min: 1, max: 12 }));
  const pair = h('label', { className: 'mk-check' }, h('input', { type: 'checkbox', checked: !!p.mirror }), ' Cut as a mirrored pair (for the cutter)');
  pair.firstChild.onchange = e => editPiece({ ...p, mirror: e.target.checked });
  // Darts on this piece.
  const dl = dartsOf(p), darts = dl.length ? h('div', { className: 'mk-darts' }, h('span', { className: 'field-label', textContent: 'Darts' }), ...dl.map((d, k) => {
    const L0 = p.points[d.l0], L1 = p.points[d.l1], A = p.points[d.apex], w = Math.hypot(L1.x - L0.x, L1.y - L0.y), dep = Math.hypot(A.x - (L0.x + L1.x) / 2, A.y - (L0.y + L1.y) / 2);
    return h('div', { className: 'mk-num-row' }, h('span', { className: 'mk-seam-dot', textContent: String(k + 1) }), num('Width', (w / 10).toFixed(1), .1, v => setDart(p, d, clamp(v * 10, 4, 120), dep)), num('Depth', (dep / 10).toFixed(1), .5, v => setDart(p, d, w, clamp(v * 10, 15, 400))), btn('Take out', 'Remove this dart', () => removeDart(p, project.seams[d.si])));
  })) : null;
  // Pleats on this piece: depth (the piece is spread twice that), take out.
  const pls = pleatsOn(F, project, p), pleatRows = pls.length ? h('div', { className: 'mk-darts' }, h('span', { className: 'field-label', textContent: 'Pleats' }), ...pls.map((pl, k) =>
    h('div', { className: 'mk-num-row' }, h('span', { className: 'mk-seam-dot', textContent: String(k + 1) }), num('Depth', (pl.intake / 20).toFixed(1), .5, v => setPleat(p, pl, clamp(v * 10, 5, 150))), btn('Take out', 'Remove this pleat', () => removePleat(p, pl))))) : null;
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', className: 'mk-file' }), upload = h('label', { className: 'ghost mk-add-art' }, file, 'Upload artwork');
  const archive = h('button', { type: 'button', className: 'solid mk-add-art', textContent: 'Add artwork from the archive' }); archive.onclick = () => { setTool('art'); $('make-art').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  const add = h('div', { className: 'mk-piece-row' }, archive, upload);
  file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) addGraphic(f, p); };
  const glist = h('div', { className: 'mk-graphics' });
  const mineG = (project.graphics || []).filter(x => x.pieceId === p.id);
  for (const g of mineG) {
    const size = h('input', { type: 'range', min: 20, max: 1200, step: 5, value: Math.round(g.width), ariaLabel: 'Artwork width in millimetres' });
    const turn = h('input', { type: 'range', min: -180, max: 180, step: 5, value: g.rotation, ariaLabel: 'Artwork rotation' });
    const fade = h('input', { type: 'range', min: 10, max: 100, step: 5, value: Math.round((g.opacity ?? 1) * 100), ariaLabel: 'Artwork opacity' });
    const set = change => { project.graphics = project.graphics.map(x => x.id === g.id ? { ...x, ...change } : x); drawPattern(); };
    size.oninput = () => { const w = +size.value; set({ width: w, height: Math.round(w * g.height / g.width) }); };
    turn.oninput = () => set({ rotation: +turn.value }); fade.oninput = () => set({ opacity: +fade.value / 100 });
    size.onchange = turn.onchange = fade.onchange = () => changed();
    size.onpointerdown = turn.onpointerdown = fade.onpointerdown = () => remember();
    const order = d => { remember(); const all = [...project.graphics], k = all.findIndex(x => x.id === g.id), to = clamp(k + d, 0, all.length - 1); all.splice(to, 0, all.splice(k, 1)[0]); project.graphics = all; changed(); status(d > 0 ? `${g.name} brought forward.` : `${g.name} sent back.`); };
    const rm = btn('Remove', 'Remove ' + g.name, () => removeGraphic(g.id));
    glist.append(h('div', { className: 'mk-graphic-row' }, h('img', { src: g.dataUrl, alt: '' }), h('span', { textContent: g.name }), h('label', {}, 'Size ', size), h('label', {}, 'Turn ', turn), h('label', {}, 'Ink ', fade),
      h('span', { className: 'mk-graphic-tools' }, btn('Forward', 'Bring forward', () => order(1)), btn('Back', 'Send back', () => order(-1)), btn('Repeat', 'Fill the whole piece with this artwork as an all-over print', () => repeatGraphic(g, p)), rm)));
  }
  // Seams on this piece: both lengths, the ease between them, true up, unpick.
  const seamList = h('div', { className: 'mk-seams' });
  for (const r of seamReport(F, project)) {
    if (r.seam.a.pieceId !== p.id && r.seam.b.pieceId !== p.id) continue;
    const si = r.index, dot = h('span', { className: 'mk-seam-dot', textContent: String(si + 1) }); dot.style.setProperty('--seam', seamColor(si));
    const rm = btn('Unpick', 'Unpick seam ' + (si + 1), () => { remember(); project = { ...project, seams: project.seams.filter((_, k) => k !== si) }; changed(); });
    const fix = r.diff > 5 && !r.dart && !r.stated ? btn('Match', `Make ${r.b.name}’s edge ${cm(r.la)} cm, the same as ${r.a.name}’s`, () => trueUp(si)) : null;
    seamList.append(h('div', { className: 'mk-seam-row' + (r.state === 'mismatch' && !r.dart ? ' is-off' : '') }, dot, h('span', { textContent: r.dart ? `Dart in ${r.a.name}` : `${r.a.name} ↔ ${r.b.name}` }), h('span', { className: 'mk-seam-len', textContent: `${cm(r.la)} / ${cm(r.lb)} cm${r.diff > 5 ? ` · ${r.stated ? 'stretched' : r.state === 'ease' ? 'ease' : 'off by'} ${cm(r.diff)}` : ''}` }), fix, rm));
  }
  // A facing for one of the piece's openings (neck, armhole, hem, waist…).
  const opens = p.role === 'facing' ? [] : openingsOf(p).filter(run => run.reduce((t, e) => t + edgeCurve(p, e).length, 0) >= 40);
  let facingRow = null;
  if (opens.length) {
    const pick = h('select', { ariaLabel: 'Opening to face' }, ...opens.map((run, k) => h('option', { value: k, textContent: `${run.map(e => p.edgeNames[e] || 'edge ' + (e + 1)).join(' + ')} (${cm(run.reduce((t, e) => t + edgeCurve(p, e).length, 0))} cm)` })));
    const width = h('input', { type: 'number', min: 2, max: 15, step: .5, value: 5, ariaLabel: 'Facing width in centimetres' });
    facingRow = h('div', { className: 'mk-facing' }, h('span', { className: 'field-label', textContent: 'Facing' }), h('div', { className: 'mk-piece-row' }, pick, h('label', {}, width, ' cm'),
      btn('Add facing', 'Add a facing cut to the shape of this opening', () => addFacing(p, opens[+pick.value], clamp(+width.value || 5, 2, 15) * 10))));
  }
  const nSeams = project.seams.filter(sm => sm.a.pieceId === p.id || sm.b.pieceId === p.id).length;
  // Bands and patches: what the outline on the table means, and what the 3D view does with it.
  const note = p.applied ? 'Cut and sewn on top of the panel. The 3D view lays it on the draped cloth; it is not simulated as cloth of its own.' : p.foldEdge != null ? 'Drawn to the fold: cut double and folded along the edge named Fold.' : '';
  const off = seamReport(F, project).filter(r => (r.seam.a.pieceId === p.id || r.seam.b.pieceId === p.id) && r.state === 'mismatch' && !r.dart).length;
  // Where this piece goes on the body: on its host (pockets), on the edge it is sewn to (bank bands), or nowhere yet.
  let where = null;
  { let how = null; try { how = p.role === 'facing' || launchable(project) ? null : F.placementPlan(project).get(p.id); } catch {}
    const host = p.place?.host && piece(p.place.host), takeOff = p.bank ? btn('Take it off', 'Take this piece off the garment (undo brings it back)', () => del.click()) : null;
    const text = (how?.type === 'patch' || p.place?.type === 'patch') && host ? `Sits on the ${host.name}: drag its dashed outline there to move it.`
      : how?.type === 'band' ? `On the body: it carries on from the ${[...new Set(how.run.map(r => piece(r.host)?.name).filter(Boolean))].join(' and ')}, where it is sewn.`
      : how?.type === 'none' ? (p.place ? 'Its piece is gone, so it is left out of the fitting: delete it or undo.' : 'Not on the body yet: sew one of its edges to a piece of the garment (Sew tool), or add pieces from the pattern bank. Until then it is left out of the 3D fitting.')
      : null;
    if (text || takeOff) where = h('p', { className: 'mk-where' + (how?.type === 'none' ? ' is-off' : '') }, h('span', { textContent: text || 'From the pattern bank.' }), takeOff); }
  box.replaceChildren(...[list,
    h('div', { className: 'mk-piece-head' }, name, h('span', { className: 'fine', textContent: `${p.points.length} points · ${seams} seam${seams === 1 ? '' : 's'}` })),
    where,
    note ? h('p', { className: 'fine', textContent: note }) : null,
    selPoint != null ? inspector : null,
    h('span', { className: 'field-label', textContent: 'Artwork on this piece' }), add, glist,
    fold('piece', 'Piece: copy, mirror, flip, delete', false, h('div', { className: 'mk-piece-row' }, role, mirror, flip, dup, del), selPoint == null ? inspector : null),
    darts || pleatRows ? fold('darts', 'Darts & pleats', true, darts, pleatRows) : null,
    fold('cutting', 'Cutting & finishing', false, cutting, pair, facingRow),
    nSeams ? fold('seams', `Seams (${nSeams})${off ? ` · ${off} to match` : ''}`, !!off, seamList) : null].filter(Boolean));
  renderCheck();
}
/** All-over print: the graphic tiled across the whole piece (the tile keeps the size it has now). */
async function repeatGraphic(g, p) {
  try {
    const b = F.patternGraphicBounds(p), img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = g.dataUrl; });
    const pxPerMm = Math.min(2, 1600 / Math.max(b.width, b.height)), c = h('canvas', { width: Math.round(b.width * pxPerMm), height: Math.round(b.height * pxPerMm) }), ctx = c.getContext('2d');
    const tw = g.width * pxPerMm, th = g.height * pxPerMm, gap = tw * .15;
    for (let y = 0, row = 0; y < c.height + th; y += th + gap, row++) for (let x = row % 2 ? -(tw + gap) / 2 : 0; x < c.width + tw; x += tw + gap) ctx.drawImage(img, x, y, tw, th);
    let dataUrl = c.toDataURL('image/png'); if (dataUrl.length > 2_600_000) { const k = Math.sqrt(2_400_000 / dataUrl.length), d = h('canvas', { width: Math.round(c.width * k), height: Math.round(c.height * k) }); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); dataUrl = d.toDataURL('image/png'); }
    remember();
    project.graphics = project.graphics.map(x => x.id === g.id ? { ...x, name: (x.name + ' · repeat').slice(0, 60), dataUrl, x: Math.round(b.minX + b.width / 2), y: Math.round(b.minY + b.height / 2), width: Math.round(b.width), height: Math.round(b.height), rotation: 0 } : x);
    changed(); status(`${g.name} now repeats over all of ${p.name}.`);
  } catch (err) { status('That artwork could not be repeated.', true); }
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
// ---------------------------------------------------------------- pattern bank
let bankCat = null;
const bankIcon = d => { const svg = document.createElementNS(SVG, 'svg'); svg.setAttribute('viewBox', '0 0 40 40'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('mk-bank-icon'); svg.append(s('path', { d })); return svg; };
function renderBank() {
  const cats = $('make-bank-cats'), row = $('make-bank-row'); if (!cats || !project?.pieces || !F) return;
  const fits = it => !it.check(project) || it.current?.(project), count = c => Bank.ITEMS.filter(it => it.cat === c && fits(it)).length;
  const any = Bank.CATEGORIES.some(([c]) => count(c));
  $('make-bank').classList.toggle('is-empty', !any);
  if (!any) {
    cats.replaceChildren();
    // A blank page: start with a body in one press (sleeves and the rest then appear here).
    const blank = !project.pieces.length && project.kind === 'custom';
    row.replaceChildren(...(blank ? [h('div', { className: 'mk-starters', role: 'group', ariaLabel: 'Start with a body' }, h('span', { className: 'fine', textContent: 'Start with a body cut to your model:' }), ...STARTERS.map(([id, label]) => {
      const b = h('button', { type: 'button', className: 'mk-starter', textContent: label }); b.dataset.starter = id; b.onclick = () => startBody(id); return b;
    }))] : []), h('p', { className: 'fine mk-bank-wait', textContent: blank ? 'Or draw your own front on the pattern. Sleeves, collars, cuffs and pockets appear here once there is a body.' : 'Sleeves, collars, cuffs and pockets go on a garment: draw a front and a back first (or start from one above), and they appear here.' }));
    return;
  }
  if (!bankCat || !count(bankCat)) bankCat = Bank.CATEGORIES.find(([c]) => count(c))?.[0] || 'pockets';
  cats.replaceChildren(...Bank.CATEGORIES.map(([c, label]) => {
    const b = h('button', { type: 'button', className: 'mk-bank-cat', textContent: label, disabled: !count(c) });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(c === bankCat)); b.setAttribute('aria-controls', 'make-bank-row');
    b.onclick = () => { bankCat = c; renderBank(); $('make-bank-row').scrollLeft = 0; }; return b;
  }));
  row.replaceChildren(...Bank.ITEMS.filter(it => it.cat === bankCat).map(it => {
    const why = it.check(project), on = !!it.current?.(project), off = !!why && !on;
    const b = h('button', { type: 'button', className: 'mk-bank-item' + (off ? ' is-off' : ''), title: off ? why : it.note });
    b.setAttribute('aria-pressed', String(on)); b.dataset.bank = it.id;
    b.append(bankIcon(it.icon), h('strong', { textContent: it.name }), h('small', { textContent: on ? (Bank.canTakeOff(it.id) ? 'On · tap to take off' : 'In use') : off ? why : it.note }));
    if (!coarse && !off) { b.draggable = true; b.ondragstart = e => { e.dataTransfer.setData('text/x-btr-bank', it.id); e.dataTransfer.effectAllowed = 'copy'; }; }
    b.onclick = () => useBank(it);
    return b;
  }));
}
/** A bank item on the garment (or, when it is on already and can come off, off again). */
function useBank(it, opts) {
  if (it.current?.(project) && !opts) {
    if (!Bank.canTakeOff(it.id)) return status(`${it.name}: that is what this garment has now.`);
    remember();
    try { project = Bank.takeOff(F, structuredClone(project), it.id); if (selected && !piece(selected)) selected = project.pieces[0]?.id || null; selPoint = null; changed(); status(`${it.name} taken off. Undo brings it back.`); }
    catch (err) { history.pop(); syncHistory(); status(err.message, true); }
    return;
  }
  const why = it.check(project); if (why) return status(why, true);
  remember();
  try {
    const r = it.apply(structuredClone(project), F, opts);
    project = r.project; if (r.select) { selected = r.select; wantLook = r.select; } selPoint = null; selGraphic = null; userView = null;
    changed(); status(r.message);
  } catch (err) { history.pop(); syncHistory(); status(err.message || 'That could not be added to this garment.', true); }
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
    file.onchange = () => { const f = file.files[0]; file.value = ''; if (!f) return; artPick = { file: f, name: f.name.replace(/\.[a-z]+$/i, ''), thumb: URL.createObjectURL(f) }; fillArt(); status('Now click the 3D garment or a pattern piece to print ' + artPick.name + ' on it.'); };
    box.append(h('div', { className: 'mk-art-head' }, q, up), tags, h('p', { className: 'fine mk-art-picked', id: 'make-art-picked' }), h('div', { className: 'mk-art-grid', id: 'make-art-grid' }));
  }
  fillArt();
}
function fillArt() {
  for (const b of $('make-art').querySelectorAll('[data-tag]')) b.setAttribute('aria-pressed', String(b.dataset.tag === artFilter));
  $('make-art-picked').textContent = artPick ? `Placing: ${artPick.display || artPick.name} · click the garment or a piece to print it` : 'Pick a graphic, then click the garment or a piece.';
  const items = ARTWORK_POOL.filter(a => !a.explicit && (artFilter === 'All' || a.tags?.includes(artFilter) || (artFilter === 'From the collection' && a.collection)) && (!artQuery || (a.display || a.name).toLowerCase().includes(artQuery)));
  const grid = $('make-art-grid');
  const cells = items.slice(0, artShown).map(a => {
    const b = h('button', { type: 'button', className: 'mk-art-item', title: a.display || a.name, ariaLabel: 'Use ' + (a.display || a.name), draggable: true }, h('img', { src: artworkThumb(a.id), alt: '', loading: 'lazy', decoding: 'async' }));
    b.setAttribute('aria-pressed', String(artPick?.id === a.id));
    b.onclick = () => { artPick = a; fillArt(); status('Now click the 3D garment or a pattern piece to print ' + (a.display || a.name) + ' there.'); };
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
  for (const c of SWATCHES) { const b = h('button', { type: 'button', className: 'mk-swatch', title: c, ariaLabel: 'Fabric colour ' + c }); b.style.setProperty('background', c, 'important'); b.onclick = () => setColor(c); row.append(b); }
  const pick = h('input', { type: 'color', value: project?.fabric.color || '#1b1a18', ariaLabel: 'Pick any fabric colour' }); pick.onchange = () => setColor(pick.value); row.append(pick); markSwatch();
  const fabrics = $('make-fabric'); // Only cotton is cut and sewn to order: the others say so before they are picked (their patterns go for a quote).
  const buy = FABRICS.filter(f => isCotton(f.name)), quote = FABRICS.filter(f => !isCotton(f.name));
  fabrics.replaceChildren(h('optgroup', { label: 'Made to order' }, ...buy.map(f => h('option', { value: f.id, textContent: f.name }))),
    ...(quote.length ? [h('optgroup', { label: 'For a quote from the studio' }, ...quote.map(f => h('option', { value: f.id, textContent: f.name + ' · quote' })))] : []));
  if (project?.fabric?.id && !FABRICS.some(f => f.id === project.fabric.id)) fabrics.append(h('option', { value: project.fabric.id, textContent: project.fabric.name || project.fabric.id }));
  fabrics.onchange = () => { remember(); const f = FABRICS.find(x => x.id === fabrics.value); if (!f) return; project.fabric = { ...structuredClone(f), color: project.fabric.color }; room?.refabric(project.fabric); changed(); };
}
/** The fabric's colour is pressed among the swatches; the picker shows it too. */
function markSwatch() {
  const now = (project?.fabric?.color || '').toLowerCase();
  for (const b of document.querySelectorAll('#make-swatches .mk-swatch')) b.setAttribute('aria-pressed', String(b.title.toLowerCase() === now));
  const pick = document.querySelector('#make-swatches input[type=color]'); if (pick && /^#[0-9a-f]{6}$/.test(now)) pick.value = now;
}
function setColor(c) { remember(); project.fabric = { ...project.fabric, color: c }; changed(); }
function renderAudit() {
  if (!project) return;
  $('make-fabric').value = project.fabric.id;
  let facts = $('make-fabric-facts'); if (!facts) { facts = h('p', { id: 'make-fabric-facts', className: 'fine' }); $('make-fabric').after(facts); } facts.textContent = fabricFacts(project.fabric);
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
  if (project.pieces.length < 2) return status(project.pieces.length ? 'Auto-sew joins edges of two or more pieces. Add the other side with Mirror copy (or draw it), then press Auto-sew again.' : 'Draw two pieces, or start from a block, to sew them.', true);
  remember(); const before = project.seams.length;
  try {
    project = F.autoBindPatternEdges(sewByName(project));
    project = { ...project, seams: [...project.seams.slice(0, before), ...project.seams.slice(before).filter(sm => !crossed(project, sm))] };
    // Facings are sewn to their opening when they are made; auto-sew never joins anything else to them.
    const facingSeam = sm => [sm.a, sm.b].some(x => piece(x.pieceId)?.role === 'facing');
    const opening = sm => facingSeam(sm) || (isOpening(piece(sm.a.pieceId), sm.a.edgeIndex) && isOpening(piece(sm.b.pieceId), sm.b.edgeIndex));
    const left = project.seams.slice(before).filter(sm => opening(sm) && !facingSeam(sm)).length; project = { ...project, seams: [...project.seams.slice(0, before), ...project.seams.slice(before).filter(sm => !opening(sm))] };
    const added = project.seams.length - before;
    if (!added) { history.pop(); syncHistory(); status(before ? 'Every matching edge is already sewn. Join the rest by hand with the Sew tool (S).' : 'No edges matched closely enough to sew on their own. Use the Sew tool (S): click one edge, then the edge it joins.', true); return; }
    status(`${added} seam${added > 1 ? 's' : ''} sewn by matching edge lengths and positions (${project.seams.length} in all)${left ? `; the top and hem were left open (sew them by hand if you want them closed)` : ''}. Check them in the piece panel.`); changed();
  } catch (err) { history.pop(); syncHistory(); status(err.message || 'No matching edges were found. Use the Sew tool.', true); }
}
async function send(e) {
  e.preventDefault();
  const form = $('make-send'), msg = $('make-send-status'), button = form.querySelector('button[type=submit]');
  if (!project.pieces.length) { msg.textContent = 'Draw or choose a garment first.'; return; }
  if (!project.seams.length) { msg.textContent = 'Sew the pieces together first (Auto-sew).'; return; }
  button.disabled = true; msg.textContent = 'Sending your pattern to the studio…'; window.btrApple?.(msg);
  try {
    const res = await fetch('/api/lab/commissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      name: form.elements.name.value, email: form.elements.email.value, phone: form.elements.phone.value, size: orderSize(), note: form.elements.note.value,
      model: room?.view === 'solo' ? 'solo' : room?.model, project: F.serializeGarment(project), preview: room?.snapshot() || '' }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'The studio could not receive it. Please try again.');
    try { localStorage.setItem('btr-make-commission-' + data.id, JSON.stringify({ id: data.id, key: data.key, at: Date.now() })); } catch {}
    form.replaceChildren(h('p', { className: 'mk-sent' }, h('strong', { textContent: 'Sent to the studio · ' + data.id }), ' We will look over your pattern and email you a quote. Nothing is charged until you accept it.'));
  } catch (err) { msg.textContent = err.message; button.disabled = false; }
}
// ---------------------------------------------------------------- buy it: the store's own cart and checkout
// The pattern is saved as a design (a new link each time) and the cart holds that link; the server reads the design
// again at checkout, prices it as the Cut & Sew garment it is closest to, and keeps a frozen copy with the order.
let editLine = null, slots = null;
const PLACEHOLDER = 'D-AAAAAAAAAAAA';
function buyItem() {
  const facts = madeFacts(project);
  return { facts, n: normalizeItem({ product: 'made', design: PLACEHOLDER, ...facts, size: orderSize() }) };
}
function renderBuy() {
  const btn = $('make-add-cart'); if (!btn || !project?.pieces) return;
  const { facts, n } = buyItem(), why = $('make-buy-why'), garment = MADE_GARMENTS[facts.kind];
  why.replaceChildren();
  if (!n.ok) {
    const reason = n.errors[0];
    $('make-buy-price').textContent = '—'; $('make-buy-sub').textContent = garment.name; $('make-buy-lines').replaceChildren();
    why.append(reason + ' ');
    if (/cotton/i.test(reason)) {
      const sw = h('button', { type: 'button', className: 'mk-linkish', textContent: 'Switch to Cotton jersey' });
      sw.onclick = () => { const f = FABRICS.find(x => x.id === 'jersey'); remember(); project.fabric = { ...structuredClone(f), color: project.fabric.color }; changed(); };
      why.append(sw);
    }
    btn.disabled = true; return;
  }
  const p = priceItem(n.item), slot = slots?.['cut-sew:' + n.item.priced];
  $('make-buy-price').textContent = money(p.unitCents);
  $('make-buy-sub').textContent = `${garment.name}, size ${n.item.size} · ${facts.fabric} · ${facts.pieces} pieces`;
  $('make-buy-lines').replaceChildren(...p.lines.map(l => h('li', {}, h('span', { textContent: l.label }), h('span', { textContent: l.cents ? money(l.cents) : 'included' }))));
  const closed = slot && slot.unlimited !== true && slot.available === 0;
  if (closed) {
    const ask = h('button', { type: 'button', className: 'mk-linkish', textContent: 'Ask for a quote' });
    ask.onclick = () => { const q = $('make-quote'); if (!q) return; q.open = true; q.scrollIntoView({ block: 'start', behavior: 'smooth' }); q.querySelector('input,textarea,select,button')?.focus({ preventScroll: true }); };
    why.append(`The studio's Cut & Sew ${OFFERINGS['cut-sew'][n.item.priced].name.toLowerCase()} slots are full right now. `, ask, ' and we will fit it in.');
  }
  else if (slot?.leadTimeDays) why.textContent = `Made in about ${slot.leadTimeDays} days.`;
  btn.disabled = !!closed || opening;
  btn.textContent = (editLine ? 'Update in cart' : 'Add to cart') + ' · ' + money(p.unitCents);
}
function thumbOf() {
  try {
    if (!room?.debug?.().cloth) return Promise.resolve(''); // nothing draped yet: the cart shows the cloth colour instead
    const src = room.snapshot(); if (!src) return Promise.resolve('');
    return new Promise(res => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = 240; c.height = 300; c.getContext('2d').drawImage(img, 0, 0, 240, 300); let q = .72, out = c.toDataURL('image/jpeg', q); while (out.length > 58000 && q > .3) out = c.toDataURL('image/jpeg', q -= .12); res(out.length <= 58000 ? out : ''); }; img.onerror = () => res(''); img.src = src; });
  } catch { return Promise.resolve(''); }
}
async function addToCart() {
  if (opening) return;
  const btn = $('make-add-cart'), msg = $('make-buy-status');
  const { facts, n } = buyItem(); if (!n.ok) { msg.textContent = n.errors[0]; return; }
  btn.disabled = true; msg.textContent = 'Saving your pattern…'; window.btrApple?.(msg);
  try {
    const [res, thumb] = await Promise.all([fetch('/api/lab/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project: F.serializeGarment(project) }) }), thumbOf()]);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Your pattern could not be saved. Please try again.');
    const config = { product: 'made', design: data.id, ...facts, size: n.item.size, quantity: 1, ...(thumb ? { thumb } : {}) };
    const r = editLine && cart.get(editLine) ? cart.replace(editLine, config) : cart.add(config);
    if (!r.ok) throw new Error(r.errors?.[0] || 'It could not be added to your cart.');
    import('/site/shirts.mjs?v=2').then(m => m.keepShirt(r.id, config)).catch(() => {});
    msg.textContent = editLine ? 'Your cart is updated with this version of the pattern.' : 'Added to your cart. Keep drafting: a later version can be added as another piece.';
    if (editLine) { editLine = null; window.history.replaceState(null, '', location.pathname + '#make=' + data.id); }
    document.dispatchEvent(new CustomEvent('lab:open-cart', { detail: { added: r.id } }));
  } catch (err) { msg.textContent = err.message; }
  renderBuy();
}

function status(text, error = false) { const el = $('make-status'); el.textContent = text; window.btrApple?.(el); el.classList.toggle('is-error', error); }

// ---------------------------------------------------------------- mount
let mounted = false, pendingHandoff = null, pendingSize = null, pendingQuiet = false;
function fromDesign(json, size, quiet = false) {
  // A size picked in Design is the size Pattern cuts and sells; without one, the model's own measurements.
  savedSize = null;
  if (SIZES.includes(size)) { cutFor = size; sizeTouched = true; }
  const own = drafted;
  // Carried over by the tab: Design keeps that work itself, and the next change there may come over again.
  if (openDesign(json, 'Your design')) { if (quiet) { drafted = own; clearTimeout(saveTimer); saveTimer = 0; } ease = 'regular'; origin = project; refit(); status('Your garment from Design is on the pattern, prints in place: reshape it, add darts or artwork, then add it to your cart.'); } }
/** Design hands its current choice over as a Form project (JSON). `quiet`: only if nothing has been drafted yet. */
let drafted = false;
export function handOff(json, { quiet = false, size = null } = {}) { if (quiet && drafted) return; if (F && project?.pieces) fromDesign(json, size, quiet); else { pendingHandoff = json; pendingSize = size; pendingQuiet = quiet; } }
/** A pattern of the visitor's own is on the table, or kept from last time. */
export const hasOwnPattern = () => drafted || (!mounted && !!savedDraft()?.cutFor); // drafts from before cutFor was kept may be the untouched starting block
export async function mountMake() {
  if (mounted) { room?.render(); return; } mounted = true;
  status('Loading the pattern studio…');
  try { F = await loadFabric(); }
  catch { status('The pattern studio could not load. Please refresh.', true); mounted = false; return; }
  $('make-size').replaceChildren(h('option', { value: 'body', textContent: 'Your measurements', selected: true }), ...SIZES.map(z => h('option', { value: z, textContent: 'Standard ' + z })));
  for (const b of document.querySelectorAll('#make-ease [data-ease]')) b.onclick = () => setEase(b.dataset.ease);
  // lab.html already carries these buttons (so the row has its height from the first paint); any missing one is made here.
  for (const [k, label] of BASES) { const b = $('make-bases').querySelector(`button[data-kind="${k}"]`) || $('make-bases').appendChild(h('button', { type: 'button', textContent: label })); b.dataset.kind = k; b.disabled = false; b.onclick = () => newProject(k, { keep: true }); }
  try { room = createFittingRoom($('make-3d'), { onStatus: status, onLabel: t => { $('make-model-label').textContent = t; }, size: () => cutFor === 'body' ? 'M' : cutFor === 'XXL' ? 'XL' : cutFor,
    // A tap on the draped garment: with the Artwork tool and a graphic chosen, it is printed right there; otherwise
    // the piece under the finger is selected on the pattern.
    onPick: (id, at) => {
      const p = piece(id); if (!p) return;
      if (tool === 'art' && artPick) { selected = id; placeArt(artPick, p, at); return; }
      if (selected !== id) lookAt(id); selected = id; if (tool === 'art') status('Pick a graphic from the artwork drawer, then tap the garment where it should go.'); else { tool = 'select'; status(`${p.name} selected on the pattern.`); }
      drawPattern(); renderPiecePanel();
    },
    onDraped: () => { if (wantLook && room.look(wantLook)) wantLook = null; describeFit(); const b = document.querySelector('#make [data-phone-view="3d"]'); if (b && $('make').dataset.phone === 'pattern') b.classList.add('is-new'); } }); }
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
  $('make-size').onchange = () => setCutFor($('make-size').value);
  for (const b of document.querySelectorAll('[data-make-view]')) b.onclick = () => {
    for (const x of document.querySelectorAll('[data-make-view]')) x.setAttribute('aria-pressed', String(x === b));
    document.querySelector('.make-panel').dataset.view = b.dataset.makeView; $('make-model-wrap').hidden = b.dataset.makeView !== 'model'; room?.setView(b.dataset.makeView);
  };
  for (const b of document.querySelectorAll('[data-make-tool]')) b.onclick = () => setTool(b.dataset.makeTool);
  // Images dropped on the pattern: a file, or a graphic dragged from the artwork drawer, lands where it is dropped.
  // The piece under the pointer on the pattern glows on the 3D garment, so a flat piece is easy to find on the body.
  $('make-svg').addEventListener('pointerover', e => { if (e.pointerType === 'touch' || dragging) return; const id = e.target.dataset?.piece || e.target.closest?.('g.mk-piece')?.querySelector('polygon')?.dataset.piece || e.target.dataset?.patch || null; room?.highlight?.(id); });
  $('make-svg').addEventListener('pointerleave', () => room?.highlight?.(null));
  // The pattern table takes the room left in the side column, so the whole pattern is in view without scrolling
  // (a fixed height left its foot under the fold on a laptop). Phones keep the stylesheet's height.
  const side = document.querySelector('#make .make-side'), tableFit = () => {
    const svg = $('make-svg'); if (!side || !svg || matchMedia('(max-width: 900px)').matches) { if (svg) svg.style.height = ''; return; }
    const top = svg.getBoundingClientRect().top - side.getBoundingClientRect().top + side.scrollTop;
    svg.style.height = Math.round(Math.max(330, Math.min(760, side.clientHeight - top - 18))) + 'px';
  };
  if (side) { new ResizeObserver(tableFit).observe(side); for (const x of side.children) if (!x.contains($('make-svg'))) new ResizeObserver(tableFit).observe(x); }
  addEventListener('resize', tableFit); tableFit();
  // The bank's row scrolls sideways: the wheel does it too, and a fade says which end has more.
  const bankRow = $('make-bank-row'), bankEnds = () => { const r = bankRow; r.classList.toggle('more-right', r.scrollLeft + r.clientWidth < r.scrollWidth - 4); r.classList.toggle('more-left', r.scrollLeft > 4); };
  if (bankRow) {
    bankRow.addEventListener('wheel', e => { const r = bankRow, room = e.deltaY > 0 ? r.scrollLeft + r.clientWidth < r.scrollWidth - 2 : r.scrollLeft > 2; if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && room && !e.ctrlKey) { r.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    bankRow.addEventListener('scroll', bankEnds, { passive: true }); new ResizeObserver(bankEnds).observe(bankRow); new MutationObserver(bankEnds).observe(bankRow, { childList: true });
  }
  $('make-svg').addEventListener('dragover', e => { if ([...e.dataTransfer.types].some(t => t === 'Files' || t === 'text/x-btr-art' || t === 'text/x-btr-bank')) e.preventDefault(); });
  $('make-svg').addEventListener('drop', e => {
    e.preventDefault();
    const pid = e.target.dataset?.piece || e.target.closest?.('g.mk-piece')?.querySelector('polygon')?.dataset.piece;
    const bankId = e.dataTransfer.getData('text/x-btr-bank');
    if (bankId) {
      const it = Bank.item(bankId); if (!it) return;
      // A pocket lands where it is dropped, on the piece under it; anything else attaches where it belongs.
      if (it.cat === 'pockets' && pid && !piece(pid).place) { const host = piece(pid), q = toPattern(e, host), xs = host.points.map(r => r.x), ys = host.points.map(r => r.y);
        useBank(it, { host: pid, u: (q.x - Math.min(...xs)) / (Math.max(...xs) - Math.min(...xs) || 1), v: (q.y - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys) || 1) }); }
      else useBank(it);
      return;
    }
    if (!pid) { status('Drop artwork onto a piece.', true); return; }
    const p = piece(pid), at = toPattern(e, p), id = e.dataTransfer.getData('text/x-btr-art'), file = e.dataTransfer.files?.[0];
    const item = id ? ARTWORK_POOL.find(a => a.id === id) : file && /^image\//.test(file.type) ? { file, name: file.name } : null;
    if (item) { selected = pid; placeArt(item, p, at); }
  });
  const newPiece = $('make-newpiece'), openNew = on => { newPiece.hidden = !on; $('make-bysize').setAttribute('aria-expanded', String(on)); if (on) newPiece.elements.w.focus(); };
  $('make-bysize').onclick = () => openNew(newPiece.hidden); $('make-newpiece-cancel').onclick = () => { openNew(false); $('make-bysize').focus(); };
  newPiece.onsubmit = e => { e.preventDefault(); const f = newPiece.elements; addPieceBySize(+f.w.value * 10, +f.b.value * 10, +f.h.value * 10, f.name.value.trim()); openNew(false); };
  $('make-undo').onclick = undo; $('make-redo').onclick = redo; $('make-autosew').onclick = autoSew; $('make-redrape').onclick = startDrape;
  $('make-fit-view').onclick = fitView;
  for (const b of document.querySelectorAll('[data-make-export]')) b.onclick = () => exportAs(b.dataset.makeExport);
  $('make-open-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) openDesign(await f.text(), f.name.replace(/\.btrgarment\.json$|\.json$/i, '')); };
  $('make-save-link').onclick = saveOnline;
  $('make-marks').onclick = () => { marksOn = !marksOn; $('make-marks').setAttribute('aria-pressed', String(marksOn)); drawPattern(); };
  $('make-keys-open').onclick = () => $('make-keys').showModal();
  const guide = $('make-guide'); if (guide) { try { guide.open = localStorage.getItem('btr-make-guide') !== 'done'; } catch {} guide.addEventListener('toggle', () => { if (!guide.open) try { localStorage.setItem('btr-make-guide', 'done'); } catch {} }); }
  $('make-symmetric').onclick = toggleMirror;
  // Phones show the pattern or the 3D fitting, one at a time (desktop shows both side by side; the switch is hidden).
  const make = $('make'), phoneView = v => { make.dataset.phone = v; for (const b of make.querySelectorAll('[data-phone-view]')) b.setAttribute('aria-pressed', String(b.dataset.phoneView === v)); if (v === '3d') { room?.render(); make.querySelector('[data-phone-view="3d"]')?.classList.remove('is-new'); } };
  for (const b of make.querySelectorAll('[data-phone-view]')) b.onclick = () => { phoneView(b.dataset.phoneView); make.querySelector('.make-phone-switch').scrollIntoView({ block: b.dataset.phoneView === '3d' ? 'start' : 'nearest' }); };
  phoneView('pattern');
  $('make-fitmap').onclick = () => { fitMapOn = !fitMapOn; $('make-fitmap').setAttribute('aria-pressed', String(fitMapOn)); $('make-fitmap-legend').hidden = !fitMapOn; const r = room?.setFitMap(fitMapOn); if (r) status(`Fit map: red is tight (using over half the cloth's stretch, ${Math.round(r.tightShare * 100)}% of it), blue is eased. ${fitWords() || ''}`.trim()); };
  $('make-front').onclick = () => room?.turnTo('front'); $('make-back').onclick = () => room?.turnTo('back');
  $('make-svg').addEventListener('pointermove', e => { handX = e.clientX; }, { passive: true });
  const svg = $('make-svg'); svg.addEventListener('wheel', onWheel, { passive: false }); svg.addEventListener('pointerdown', onPointerDown); svg.addEventListener('pointermove', onPointerMove); svg.addEventListener('pointerup', onPointerUp); svg.addEventListener('pointercancel', onPointerUp); svg.addEventListener('dblclick', onDoubleClick);
  addEventListener('keydown', e => {
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    // Ctrl+M and Ctrl+D also work while the new piece's name is being typed (the field is focused after drawing).
    const naming = e.target.closest?.('#make-piece .mk-piece-head input') && mod && (k === 'm' || k === 'd');
    if (document.querySelector('.make-panel')?.hidden || (e.target.closest?.('input,textarea,select') && !naming)) return;
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && k === 'y') { e.preventDefault(); redo(); return; }
    if (mod && k === 'd' && selected) { e.preventDefault(); copyPiece(piece(selected)); return; }
    if (mod && k === 'm' && selected) { e.preventDefault(); copyPiece(piece(selected), { mirror: true }); return; }
    if (mod && k === 'c' && selected && !getSelection()?.toString()) { clipboard = { piece: structuredClone(piece(selected)), graphics: structuredClone((project.graphics || []).filter(g => g.pieceId === selected)) }; status(`${piece(selected).name} copied. Ctrl+V pastes it.`); return; }
    if (mod && k === 'v' && clipboard) { e.preventDefault(); const at = { x: clipboard.piece.position.x + 60, y: clipboard.piece.position.y - 60 }; copyPiece(clipboard.piece, { graphics: clipboard.graphics, at }); clipboard.piece.position = at; return; }
    if (mod && k === 's') { e.preventDefault(); exportAs('design'); return; }
    if (mod) return;
    if (e.key === 'Escape') { drawing = []; pendingSew = null; if (selPoint != null) selPoint = null; else if (selGraphic) selGraphic = null; drawPattern(); renderPiecePanel(); return; }
    if (e.key === '?') { $('make-keys')?.showModal?.(); return; }
    const sp = selected && piece(selected);
    if (sp && (e.key === '[' || e.key === ']')) { e.preventDefault(); const n = sp.points.length; selPoint = selPoint == null ? (e.key === ']' ? 0 : n - 1) : (selPoint + (e.key === ']' ? 1 : n - 1)) % n; if (!EDGE_TOOLS.has(tool)) tool = 'select'; drawPattern(); renderPiecePanel(); announcePoint(); return; }
    if ((e.key === '{' || e.key === '}') && project.pieces.length) {
      e.preventDefault(); const L = project.pieces, at = L.findIndex(x => x.id === selected), next = L[at < 0 ? 0 : (at + (e.key === '}' ? 1 : L.length - 1)) % L.length];
      selected = next.id; selPoint = null; selGraphic = null; lookAt(next.id); drawPattern(); renderPiecePanel(); status(`${next.name} selected (${L.indexOf(next) + 1} of ${L.length}): ${next.points.length} points. [ and ] step through its points.`); return;
    }
    // Enter uses the edge tool on the edge that starts at the selected point, so every edge tool works from the keyboard.
    if (e.key === 'Enter' && e.target.id === 'make-svg' && sp && selPoint != null && EDGE_TOOLS.has(tool)) {
      e.preventDefault(); const at = edgeCurve(sp, selPoint).at(.5), edge = selPoint;
      ({ sew: () => sewClick(sp.id, edge), curve: () => curveClick(sp.id, edge), dart: () => dartClick(sp.id, edge, at), pleat: () => pleatClick(sp.id, edge, at), notch: () => notchClick(sp.id, edge, at) })[tool]();
      if (tool === 'sew' && pendingSew) status(`Edge “${sp.edgeNames[edge] || edge + 1}” of ${sp.name} picked. Select the edge it sews to ({ } for another piece, [ ] for its points) and press Enter.`);
      return;
    }
    if (sp && selPoint != null && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); removePoint(sp.id, selPoint); return; }
    if (sp && !selGraphic && e.key.startsWith('Arrow')) {
      e.preventDefault(); const step = selPoint != null ? (e.shiftKey ? 10 : 1) : (e.shiftKey ? 50 : 5), dx = { ArrowLeft: -step, ArrowRight: step }[e.key] || 0, dy = { ArrowUp: step, ArrowDown: -step }[e.key] || 0;
      if (selPoint != null) {
        // Mirror: the twin piece and the other half of a symmetric piece follow a nudge as they follow a drag.
        const q = sp.points[selPoint], tw = twinFor(sp); let next, t = null;
        try { next = F.movePatternPoint(sp, selPoint, { x: q.x + dx, y: q.y + dy }); next = mirrorHalf(sp, next, selPoint); F.updatePatternPiece(project, next); if (tw) { t = Mirror.follow(sp, next, tw.piece, tw); F.updatePatternPiece(project, t); } } catch (err) { status(err.message || 'That would make the outline cross itself.', true); return; }
        if (!e.repeat) remember(); project = { ...project, pieces: project.pieces.map(x => x.id === sp.id ? next : t && x.id === t.id ? t : x) }; drawPattern(); follow(sp.id);
        clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => { changed({ soon: true }); announcePoint(); }, 400); return;
      }
      if (!e.repeat) remember(); sp.position = { x: sp.position.x + dx, y: sp.position.y + dy }; drawPattern(); clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => changed({ drape: false }), 400); return;
    }
    if (selGraphic && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); removeGraphic(selGraphic); return; }
    if (selGraphic && e.key.startsWith('Arrow')) {
      e.preventDefault(); const step = e.shiftKey ? 20 : 5, dx = { ArrowLeft: -step, ArrowRight: step }[e.key] || 0, dy = { ArrowUp: step, ArrowDown: -step }[e.key] || 0;
      if (!e.repeat) remember(); project.graphics = project.graphics.map(g => g.id === selGraphic ? { ...g, x: g.x + dx, y: g.y + dy } : g); drawPattern(); clearTimeout(nudgeTimer); nudgeTimer = setTimeout(() => changed(), 400); return;
    }
    const t = { v: 'select', p: 'draw', c: 'curve', s: 'sew', a: 'art', d: 'dart', l: 'pleat', n: 'notch' }[k]; if (t) { setTool(t); status({ select: 'Select tool.', draw: 'Draw tool: click to place points.', curve: 'Curve tool.', sew: 'Sew tool.', art: 'Artwork tool.', dart: 'Dart tool.', pleat: 'Pleat tool.', notch: 'Notch tool.' }[t]); return; }
    if (k === 'f') fitView();
    if (k === 'm' && e.shiftKey) { toggleMirror(); return; }
    if (k === 'm') { marksOn = !marksOn; $('make-marks')?.setAttribute('aria-pressed', String(marksOn)); drawPattern(); }
  });
  $('make-send').onsubmit = send;
  $('make-add-cart').onclick = addToCart;
  { const id = new URLSearchParams(location.search).get('edit'); if (id && cart.get(id)?.config?.product === 'made') { editLine = id; const size = cart.get(id).config.size; if (SIZES.includes(size)) savedSize = size; } }
  labStatus().then(st => { slots = st?.slots || null; renderBuy(); }).catch(() => {});
  project = { fabric: { color: '#1b1a18' } };
  // The pattern appears at once on a standard body; when the character is built, the pattern is refitted to it.
  const linked = location.hash.match(/^#make=([A-Za-z0-9-]{6,40})$/)?.[1], draft = savedDraft(), earlier = savedDraft(EARLIER_KEY);
  await newProject('tshirt', { standard: true }); renderFabric(); renderAudit();
  // The pattern this visitor was working on opens by itself, unless a link or a garment from Design was asked for.
  let reopened = false;
  if (draft?.cutFor && !linked && !pendingHandoff) { try { openDraft(draft); reopened = true; status('Your last pattern is open, as you left it.'); } catch (err) { console.warn('Lab draft:', err?.message); } }
  else waiting = draft;
  const other = reopened ? earlier : draft;
  if (other) {
    const b = h('button', { type: 'button', className: 'solid', textContent: reopened ? 'Open an earlier design' : 'Restore your last design' });
    b.onclick = () => { b.remove(); try { remember(); openDraft(other); waiting = null; status('Your design is back. Undo returns to the other one.'); } catch { status('That draft could not be opened.', true); } };
    $('make-bases').append(b);
  }
  // A shared link (/lab#make=ID) or a design handed over from Design your garment opens in place of the default.
  if (linked) { opening = true; renderBuy(); const ok = await loadOnline(linked); opening = false; if (!ok && editLine) { editLine = null; savedSize = null; } renderBuy(); }
  else if (pendingHandoff) { const json = pendingHandoff; pendingHandoff = null; fromDesign(json, pendingSize, pendingQuiet); }
  // A reopened pattern is already cut for its body; anything else is refitted once the character is built.
  if (room) room.prepareBody(reopened ? bodyVariant(project.kind) : undefined).then(() => reopened ? changed() : refit()).catch(() => {});
  window.btrMake = { select(id) { if (!piece(id)) return false; selected = id; selPoint = null; selGraphic = null; drawPattern(); renderPiecePanel(); return true; }, addPieceBySize, get project() { return project; }, set project(v) { project = v; changed(); }, get body() { return room?.body; }, get selPoint() { return selPoint; }, room, F, shape, sewClick, curveClick, dartClick, pleatClick, setPleat, removePleat, addFacing, openingsOf, notchClick, copyPiece, trueUp, setEdgeLength, exportAs, openDesign, autoSew, redo, undo,
    files: () => ({ svg: patternSvg(F, project, { size: orderSize() }), dxf: patternDxf(F, project, { size: orderSize() }), pdf: patternPdf(F, project, { size: orderSize(), sheets: T.sheetsFor(project, B, orderSize(), { cloth: fabricNeeded(F, project) }) }) }), setEase, setCutFor, get ease() { return ease; }, get cutFor() { return cutFor; }, orderSize, nearestSize, check: () => productionCheck(F, project), select: (id, point = null) => { selected = id; selPoint = point; drawPattern(); renderPiecePanel(); } };
}
