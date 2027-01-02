// The Garment Lab · production marks and pattern files for Make your garment.
// One place computes everything a cutter needs from a Form garment project, so the editor, the customer's download and
// the studio's commission view show exactly the same thing:
//   sewing line (the drafted outline), cutting line (seam allowance per edge: hems 25 mm, the rest the piece's own),
//   notches (matched across every seam, double on back pieces), grainline, dart drill holes, pleat fold and placement lines and the piece label.
// Files: SVG (1:1 millimetres, layered), DXF (AAMA / ASTM D6673 layer numbers, one block per piece, R12) and PDF
// (tiled at 100% on A4 or US Letter with page letters, match marks and a test square, or one plotter sheet).
// Pattern coordinates are millimetres with y up; a piece is drawn at `position` (rotation is not used by the Lab).

export const HEM_ALLOWANCE = 25;
const HEM = /hem|cuff/i;
const r1 = v => Math.round(v * 10) / 10;
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y }), mul = (a, k) => ({ x: a.x * k, y: a.y * k });
const unit = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
const area = pts => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;

/** Seam allowance of edge `i` in millimetres: an edge's own setting, else 25 mm on hems and cuffs, else the piece's. */
export function allowanceOf(p, i) {
  const own = p.edgeAllowance?.[i];
  if (Number.isFinite(own)) return own;
  return HEM.test(p.edgeNames?.[i] || '') ? Math.max(HEM_ALLOWANCE, p.seamAllowance ?? 10) : (p.seamAllowance ?? 10);
}
const edges = (F, p) => p.points.map((_, i) => { try { return F.samplePatternEdge(p, i); } catch { return [p.points[i], p.points[(i + 1) % p.points.length]]; } });
/** The sewing line as one closed polyline (curves sampled). */
export function sewLine(F, p) { try { return F.patternOutline(p).points; } catch { return p.points; } }

function lineX(a, da, b, db) {
  const c = da.x * db.y - da.y * db.x; if (Math.abs(c) < 1e-9) return null;
  const t = ((b.x - a.x) * db.y - (b.y - a.y) * db.x) / c; return { x: a.x + da.x * t, y: a.y + da.y * t };
}
/** The cutting line: every edge offset outward by its own allowance, corners mitred (bevelled past 4× the allowance). */
export function cutLine(F, p) {
  // An edge with no length (two points on one spot) has no way out to offset along: it is left out, and the allowance
  // goes round the corner from the edges either side of it.
  const n0 = p.points.length, gone = new Set(p.points.map((q, i) => { const r = p.points[(i + 1) % n0]; return Math.hypot(q.x - r.x, q.y - r.y) < .5 && !(p.curves || []).some(c => c.edgeIndex === i) ? i : -1; }).filter(i => i >= 0));
  if (gone.size && n0 - gone.size >= 3) {
    const keep = p.points.map((_, i) => i).filter(i => !gone.has(i)), at = new Map(keep.map((i, k) => [i, k]));
    return cutLine(F, { ...p, points: keep.map(i => p.points[i]), edgeNames: keep.map(i => p.edgeNames?.[i]), curves: (p.curves || []).filter(c => at.has(c.edgeIndex)).map(c => ({ ...c, edgeIndex: at.get(c.edgeIndex) })), edgeAllowance: p.edgeAllowance ? keep.map(i => p.edgeAllowance[i]) : p.edgeAllowance });
  }
  const E = edges(F, p), outline = E.flatMap(e => e.slice(0, -1)), sign = area(outline.length >= 3 ? outline : p.points) >= 0 ? 1 : -1;
  const off = E.map((pts, i) => {
    const d = allowanceOf(p, i);
    return pts.map((q, k) => {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], t = unit(sub(b, a));
      return add(q, mul({ x: t.y * sign, y: -t.x * sign }, d));
    });
  });
  const out = [];
  off.forEach((pts, i) => {
    const prev = off[(i - 1 + off.length) % off.length], d = Math.max(allowanceOf(p, i), allowanceOf(p, (i - 1 + off.length) % off.length));
    // Corner with the previous edge: where the two offset lines meet.
    const pa = prev[prev.length - 2] || prev[0], pb = prev[prev.length - 1], ca = pts[0], cb = pts[1] || pts[0];
    const x = lineX(pb, sub(pb, pa), ca, sub(cb, ca)), corner = E[i][0];
    // Where two edges run on almost in line with different allowances their offset lines meet far off: a plain step instead.
    const u = unit(sub(pb, pa)), w = unit(sub(cb, ca)), step = allowanceOf(p, i) !== allowanceOf(p, (i - 1 + off.length) % off.length) && u.x * w.x + u.y * w.y > .8;
    const j = (i - 1 + off.length) % off.length, hemHere = HEM.test(p.edgeNames?.[i] || '') && !HEM.test(p.edgeNames?.[j] || ''), hemBefore = HEM.test(p.edgeNames?.[j] || '') && !HEM.test(p.edgeNames?.[i] || '');
    // A hem's corner is the seam beside it reflected across the hem's fold, so the turned-up allowance lies under the
    // seam allowance exactly (on a tapered leg or sleeve it flares out; a plain mitre would pull the hem tight).
    const reflected = (hemHere || hemBefore) && (() => {
      const fold = hemHere ? unit(sub(E[i][1], E[i][0])) : unit(sub(E[j].at(-1), E[j].at(-2)));
      const sideP = hemHere ? pb : ca, sideD = hemHere ? sub(pb, pa) : sub(cb, ca), hemP = hemHere ? ca : pb, hemD = hemHere ? sub(cb, ca) : sub(pb, pa);
      const X = lineX(sideP, sideD, corner, fold); if (!X) return null;
      const k = sideD.x * fold.x + sideD.y * fold.y, Y = lineX(X, sub(mul(fold, 2 * k), sideD), hemP, hemD);
      if (!Y || Math.hypot(X.x - corner.x, X.y - corner.y) > d * 3 || Math.hypot(Y.x - corner.x, Y.y - corner.y) > d * 4) return null;
      return hemHere ? [X, Y] : [Y, X];
    })();
    if (reflected) out.push(...reflected);
    else if (!step && x && Math.hypot(x.x - corner.x, x.y - corner.y) <= d * 4) out.push(x); else out.push(pb, ca);
    for (let k = 1; k < pts.length - 1; k++) out.push(pts[k]);
  });
  return out;
}

/** Notches, as the trade cuts them: a 5 mm slit from the cutting line in towards the sewing line, so it shows on the cut
 *  cloth. One at the middle of every sewn edge (at a quarter and three quarters on seams over 40 cm); double only where a
 *  back meets a sleeve (the back armhole and the back of the sleeve cap), so a sleeve cannot go in the wrong way round;
 *  one at the top of a set-in sleeve's cap, for the shoulder seam; plus the piece's own notches. */
const isSleeve = p => p.part === 'sleeve' || p.stockPlacement?.region === 'sleeve' || /sleeve/i.test(p.name || '');
const joinsBack = (project, sm) => {
  const a = project.pieces.find(x => x.id === sm.a.pieceId), b = project.pieces.find(x => x.id === sm.b.pieceId); if (!a || !b) return false;
  return (a.role === 'back' && isSleeve(b)) || (b.role === 'back' && isSleeve(a));
};
export function notches(F, project, p) {
  const out = [], sign = area(sewLine(F, p)) >= 0 ? 1 : -1;
  const at = (edge, f, double = false) => {
    let r; try { r = F.pointAlongPatternEdge(p, edge, f); } catch { return; }
    const n = { x: r.tangent.y * sign, y: -r.tangent.x * sign }, sa = allowanceOf(p, edge), len = Math.min(5, Math.max(1.5, sa * .8));
    const slit = o => { const s = add(add(r.point, mul(r.tangent, o)), mul(n, sa)); return [s, add(s, mul(n, -len))]; };
    if (double) out.push(slit(-2.5), slit(2.5)); else out.push(slit(0));
  };
  for (const sm of project.seams || []) for (const ref of [sm.a, sm.b]) {
    if (ref.pieceId !== p.id || sm.enabled === false) continue;
    if (isDartSeam(sm)) continue;
    let len = 0; try { len = F.patternEdgeLength(p, ref.edgeIndex); } catch {}
    const two = joinsBack(project, sm);
    // Symmetric about the middle, so they match whichever way round the two edges are sewn.
    for (const f of len > 400 ? [.25, .75] : [.5]) at(ref.edgeIndex, f, two);
  }
  // The crown of a set-in sleeve: where its front and back cap edges meet.
  if (isSleeve(p)) { const names = p.edgeNames || [], m = names.length; for (let i = 0; i < m; i++) if (/^attach-/.test(names[i] || '') && /^attach-/.test(names[(i - 1 + m) % m] || '')) at(i, 0); }
  for (const n of p.notches || []) at(n.edgeIndex, n.fraction);
  // Both lines of every pleat are notched where they meet the edge.
  for (const pl of pleats(F, project, p)) { at(pl.edges[0], 0); at(pl.edges[1], 1); }
  return out;
}
/** The two edges of a seam on one piece that meet at a point, as indices: [first, apex, last], or null. */
function sameSeamApex(sm, n) {
  const [i, j] = [sm.a.edgeIndex, sm.b.edgeIndex].sort((x, y) => x - y);
  const apexIndex = (i + 1) % n === j ? j : (j + 1) % n === i ? i : null;
  return apexIndex == null ? null : [(apexIndex - 1 + n) % n, apexIndex, (apexIndex + 1) % n];
}
/** A pleat is a dart with no depth: its point lies on the line between its legs, so sewing the legs folds the cloth over. */
function isPleatShape(l0, apex, l1) {
  const dx = l1.x - l0.x, dy = l1.y - l0.y, len = Math.hypot(dx, dy) || 1;
  return Math.abs((apex.x - l0.x) * dy - (apex.y - l0.y) * dx) / len < 1.5;
}
export function pleatSeam(project, p, sm) {
  if (sm.a.pieceId !== p.id || sm.b.pieceId !== p.id) return false;
  const k = sameSeamApex(sm, p.points.length); return !!k && isPleatShape(p.points[k[0]], p.points[k[1]], p.points[k[2]]);
}
/**
 * Pleats on a piece: `place` is the line the fold is brought to, `fold` the line that is folded, each drawn into the piece
 * from the edge; `intake` is how much the pleat takes in (twice its depth).
 */
export function pleats(F, project, p, reach = 100) {
  const n = p.points.length, out = [], sign = area(p.points) >= 0 ? 1 : -1;
  for (const sm of project.seams || []) {
    if (!pleatSeam(project, p, sm)) continue;
    const [i0, m, i1] = sameSeamApex(sm, n), A = p.points[i0], B = p.points[i1], t = unit(sub(B, A)), inward = { x: -t.y * sign, y: t.x * sign };
    out.push({ place: [A, add(A, mul(inward, reach))], fold: [B, add(B, mul(inward, reach))], intake: Math.hypot(B.x - A.x, B.y - A.y), edges: [i0, m], points: [i0, m, i1] });
  }
  return out;
}
/** A dart is a seam joining two neighbouring edges of one piece; its apex is the point they share. */
export const isDartSeam = sm => sm.a.pieceId === sm.b.pieceId && sm.kind !== 'join';
export function darts(F, project, p) {
  const n = p.points.length, out = [];
  for (const sm of project.seams || []) {
    if (sm.a.pieceId !== p.id || sm.b.pieceId !== p.id || pleatSeam(project, p, sm)) continue;
    const [i, j] = [sm.a.edgeIndex, sm.b.edgeIndex].sort((x, y) => x - y);
    const apexIndex = (i + 1) % n === j ? j : (j + 1) % n === i ? i : null; if (apexIndex == null) continue;
    const apex = p.points[apexIndex], l0 = p.points[(apexIndex - 1 + n) % n], l1 = p.points[(apexIndex + 1) % n];
    const mouth = mul(add(l0, l1), .5), toMouth = unit(sub(mouth, apex));
    out.push({ apexIndex, apex, legs: [l0, l1], drill: add(apex, mul(toMouth, 10)), intake: Math.hypot(l1.x - l0.x, l1.y - l0.y), depth: Math.hypot(mouth.x - apex.x, mouth.y - apex.y) });
  }
  return out;
}
function centroid(pts) {
  let a = 0, x = 0, y = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], c = p.x * q.y - q.x * p.y; a += c; x += (p.x + q.x) * c; y += (p.y + q.y) * c; });
  return Math.abs(a) < 1e-6 ? { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length } : { x: x / (3 * a), y: y / (3 * a) };
}
/** Grainline through the piece's centre, along the warp: (sin a, cos a) for grain angle a (0 = straight up the piece). */
export function grainline(F, p) {
  const pts = sewLine(F, p), c = centroid(pts), ys = pts.map(q => q.y), a = (p.grainAngle || 0) * Math.PI / 180, d = { x: Math.sin(a), y: Math.cos(a) };
  const half = Math.max(30, Math.min(220, (Math.max(...ys) - Math.min(...ys)) * .3));
  return { a: add(c, mul(d, -half)), b: add(c, mul(d, half)), centre: c, dir: d };
}
export function labelLines(project, p, size) {
  return [p.name, cutText(p), [size && `Size ${size}`, project.fabric?.name].filter(Boolean).join(' · '), `Allowance ${p.seamAllowance ?? 10} mm · hems ${HEM_ALLOWANCE} mm`, p.applied ? 'Sewn on top of the panel' : p.role === 'facing' ? 'Facing: cut again in fusible interfacing' : null, p.fold ? 'Fold along the middle line' : null].filter(Boolean);
}
/**
 * Bands drawn to a fold (`foldEdge`: ribs, cuffs, waistbands), opened out to the whole shape the cutter needs, with the
 * fold as `fold` [from, to]. Seams and notches follow: both layers are caught in the seam, so each half keeps its marks.
 */
export function unfolded(project) {
  const at = new Map(), pieces = project.pieces.map(p => {
    const n = p.points.length, f = p.foldEdge == null ? -1 : p.edgeNames?.[p.foldEdge] === 'Fold' ? p.foldEdge : (p.edgeNames || []).indexOf('Fold'); if (f < 0 || f >= n) return p;
    const A = p.points[f], B = p.points[(f + 1) % n], d = unit(sub(B, A)), flip = q => { const v = sub(q, A), k = v.x * d.x + v.y * d.y; return { x: r1(2 * (A.x + d.x * k) - q.x), y: r1(2 * (A.y + d.y * k) - q.y) }; };
    // The ring from the fold's end round to its start (n - 1 edges), then the same mirrored, walked back.
    const m = n - 1, old = k => (f + 1 + k) % n, points = [...Array.from({ length: n }, (_, k) => p.points[old(k)]), ...Array.from({ length: n - 2 }, (_, k) => flip(p.points[old(m - 1 - k)]))];
    const same = e => (e - f - 1 + n) % n, twin = e => 2 * m - 1 - same(e), from = k => old(k < m ? k : 2 * m - 1 - k), each = Array.from({ length: 2 * m }, (_, k) => from(k));
    at.set(p.id, { same, twin });
    return { ...p, foldEdge: undefined, gradeRules: undefined, points, fold: [A, B], edgeNames: each.map(e => p.edgeNames?.[e]), edgeAllowance: p.edgeAllowance && each.map(e => p.edgeAllowance[e] ?? null),
      curves: (p.curves || []).filter(c => c.edgeIndex !== f).flatMap(c => [{ ...c, edgeIndex: same(c.edgeIndex) }, { ...c, edgeIndex: twin(c.edgeIndex), c1: flip(c.c2), c2: flip(c.c1) }]),
      notches: (p.notches || []).filter(x => x.edgeIndex !== f).flatMap(x => [{ ...x, edgeIndex: same(x.edgeIndex) }, { ...x, edgeIndex: twin(x.edgeIndex), fraction: 1 - x.fraction }]) };
  });
  if (!at.size) return openFronts(project);
  const ref = (x, k) => at.has(x.pieceId) ? { ...x, edgeIndex: at.get(x.pieceId)[k](x.edgeIndex) } : x;
  return openFronts({ ...project, pieces, seams: (project.seams || []).flatMap(sm => at.has(sm.a.pieceId) || at.has(sm.b.pieceId) ? [{ ...sm, a: ref(sm.a, 'same'), b: ref(sm.b, 'same') }, { ...sm, a: ref(sm.a, 'twin'), b: ref(sm.b, 'twin') }] : [sm]) });
}

// ---------------------------------------------------------------- fronts that open
// A front with `bank.opening` (the bank's Button front or Zip front) drapes as one piece, closed as worn. The cutter gets
// it as a right and a left front split down the centre front (x = 0): a button front adds an 18 mm button stand beyond
// the centre front on each side and a pair of facings; a zip front is split on the line. Buttons and buttonholes are
// marked on the centre front: buttons on the wearer's right front, holes on the left (menswear).
export const OPEN_EXT = { button: 18, zip: 0 };
/** How far a pocket sewn across an opening stops short of its centre front: clear of a zip's teeth, or of the stand. */
export const pocketGap = kind => kind === 'zip' ? 8 : (OPEN_EXT[kind] ?? 0) + 10;
const bz = (a, c1, c2, b, t) => { const u = 1 - t; return { x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y }; };
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function splitBz(a, c1, c2, b, t) { const p = lerp(a, c1, t), q = lerp(c1, c2, t), r = lerp(c2, b, t), pq = lerp(p, q, t), qr = lerp(q, r, t), m = lerp(pq, qr, t); return { left: { c1: p, c2: pq }, m, right: { c1: qr, c2: r } }; }
const curveAt = (p, e) => (p.curves || []).find(c => c.edgeIndex === e);
/** The centre front of an opened front: where its outline crosses x = 0, top and bottom, and the length between. */
export function openingLine(p) {
  if (!p?.bank?.opening) return null;
  const ys = [], n = p.points.length;
  for (let e = 0; e < n; e++) { const a = p.points[e], b = p.points[(e + 1) % n], c = curveAt(p, e), N = c ? 32 : 1; let prev = a; for (let i = 1; i <= N; i++) { const q = c ? bz(a, c.c1, c.c2, b, i / N) : (i === N ? b : lerp(a, b, i / N)); if ((prev.x <= 0 && q.x >= 0) || (prev.x >= 0 && q.x <= 0)) { if (Math.abs(q.x - prev.x) < 1e-9) ys.push(prev.y, q.y); else ys.push(prev.y + (q.y - prev.y) * (0 - prev.x) / (q.x - prev.x)); } prev = q; } }
  if (ys.length < 2) return null;
  const top = Math.max(...ys), bottom = Math.min(...ys);
  return { kind: p.bank.opening.kind, top: { x: 0, y: r1(top) }, bottom: { x: 0, y: r1(bottom) }, length: r1(top - bottom) };
}
/** Where the buttons go down a centre front: the first 15 mm below the neck (70 mm under a collar stand, whose own
 *  button is the top one), about every 95 mm, the last at least 90 mm above the hem. */
export function buttonsOn(line, stand = false) {
  if (!line || line.kind !== 'button') return [];
  const y0 = line.top.y - (stand ? 70 : 15), y1 = line.bottom.y + 90; if (y0 <= y1) return [{ x: 0, y: r1((line.top.y + line.bottom.y) / 2) }];
  const k = Math.max(1, Math.round((y0 - y1) / 95));
  return Array.from({ length: k + 1 }, (_, i) => ({ x: 0, y: r1(y0 - (y0 - y1) * i / k) }));
}
const hasStand = project => (project.pieces || []).some(p => p.bank?.style === 'shirt' && p.bank?.open);
/** One side of a piece cut down x = 0 (side -1 keeps x <= 0, the wearer's right): its outline with every edge that
 *  crosses the line split there, and the centre front as the closing edge. `whole[e]` is where an old edge that stayed
 *  whole went. */
function halve(p, side) {
  const n = p.points.length, parts = [];
  for (let e = 0; e < n; e++) {
    const a = p.points[e], b = p.points[(e + 1) % n], c = curveAt(p, e), X = t => c ? bz(a, c.c1, c.c2, b, t).x : a.x + (b.x - a.x) * t, ts = [];
    // Where it crosses (a side counted as x < 0 or not, so a crossing on a sample is found once); an end on the line is a
    // point of the outline already.
    for (let i = 0; i < 24; i++) { const t0 = i / 24, t1 = (i + 1) / 24, x0 = X(t0), x1 = X(t1); if ((x0 < 0) !== (x1 < 0)) { let lo = t0, hi = t1; for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2; if ((X(m) < 0) === (x0 < 0)) lo = m; else hi = m; } const t = (lo + hi) / 2; if (t > 1e-4 && t < 1 - 1e-4 && !ts.some(u => Math.abs(u - t) < 1e-4)) ts.push(t); } }
    let cur = { a, b, c1: c?.c1, c2: c?.c2 }, done = 0;
    for (const t of ts) {
      const k = (t - done) / (1 - done);
      if (c) { const sp = splitBz(cur.a, cur.c1, cur.c2, cur.b, k), m = { x: 0, y: sp.m.y }; parts.push({ a: cur.a, b: m, c1: sp.left.c1, c2: sp.left.c2, e, whole: false }); cur = { a: m, b: cur.b, c1: sp.right.c1, c2: sp.right.c2 }; }
      else { const m = { x: 0, y: cur.a.y + (cur.b.y - cur.a.y) * k }; parts.push({ a: cur.a, b: m, e, whole: false }); cur = { a: m, b: cur.b }; }
      done = t;
    }
    parts.push({ ...cur, e, whole: !ts.length });
  }
  const mid = q => q.c1 ? bz(q.a, q.c1, q.c2, q.b, .5) : lerp(q.a, q.b, .5), kept = parts.filter(q => Math.sign(mid(q).x) === side && Math.abs(mid(q).x) > .3);
  // Start just after the gap (the centre front): where a kept part does not begin where the one before it ended.
  const same = (u, v) => Math.hypot(u.x - v.x, u.y - v.y) < .5, k0 = kept.findIndex((q, i) => !same(kept[(i - 1 + kept.length) % kept.length].b, q.a));
  const run = k0 < 0 ? kept : [...kept.slice(k0), ...kept.slice(0, k0)];
  const points = run.map(q => ({ x: r1(q.a.x), y: r1(q.a.y) })), edgeNames = run.map(q => p.edgeNames[q.e]), curves = [], whole = {};
  run.forEach((q, i) => { if (q.c1) curves.push({ edgeIndex: i, c1: { x: r1(q.c1.x), y: r1(q.c1.y) }, c2: { x: r1(q.c2.x), y: r1(q.c2.y) } }); if (q.whole) whole[q.e] = i; });
  return { points, edgeNames, curves, whole, end: run.at(-1).b, start: run[0].a, from: run.map(q => q.e) };
}
/** The cutting pattern of a project whose fronts open: each opened front split in two (see above), a button stand on
 *  the collar stand's ends to match. Seams and allowances follow the edges that stayed whole. */
export function openFronts(project) {
  const open = (project.pieces || []).filter(p => p.bank?.opening && openingLine(p));
  if (!open.length) return project;
  const kind = open[0].bank.opening.kind, ext = OPEN_EXT[kind] ?? 0, stand = hasStand(project), pieces = [], remap = new Map();
  // A pocket sewn across the opening (a hoodie's kangaroo pocket) is cut as a right and a left pocket, each stopping
  // short of it: 8 mm from a zip's teeth, or clear of the button stand. Each half keeps its place on its own front.
  const split = pk => {
    const h = pk.applied?.hosts?.[0], host = h && open.find(p => p.id === h.pieceId); if (!host || pk.applied.hosts.length !== 1) return null;
    const c = -(h.ox || 0) * (h.sx || 1), xs = pk.points.map(q => q.x); if (!(Math.min(...xs) < c - 20 && Math.max(...xs) > c + 20)) return null;
    const gap = pocketGap(kind);
    return [[-1, 'Right', 'right'], [1, 'Left', 'left']].map(([sd, word, key]) => {
      const off = c + sd * gap, moved = { ...pk, points: pk.points.map(q => ({ x: q.x - off, y: q.y })), curves: (pk.curves || []).map(k => ({ ...k, c1: { x: k.c1.x - off, y: k.c1.y }, c2: { x: k.c2.x - off, y: k.c2.y } })) };
      // The host's right front lies at negative x: a pocket half on it is the part below (h.sx * x) < c.
      const want = (h.sx || 1) > 0 ? sd : -sd, half = halve(moved, want), back = q => ({ x: r1(q.x + off), y: r1(q.y) });
      const points = [...half.points, { x: 0, y: half.end.y }].map(back), edgeNames = [...half.edgeNames, 'Pocket centre'];
      const curves = (half.curves || []).map(k => ({ ...k, c1: back(k.c1), c2: back(k.c2) }));
      return { ...pk, id: `${pk.id}-${key}`, name: `${word} ${pk.name.replace(/^./, m => m.toLowerCase())}`, mirror: false, cutOnFold: false, cutQuantity: 1, points, edgeNames, curves,
        edgeAllowance: [...half.from.map(e => pk.edgeAllowance?.[e] ?? null), 10], notches: undefined,
        position: { x: (pk.position?.x || 0) + sd * (gap + 20), y: pk.position?.y || 0 },
        applied: { ...pk.applied, hosts: [{ ...h, pieceId: `${host.id}-${word.toLowerCase()}` }] } };
    });
  };
  for (const p of project.pieces) {
    if (p.bank?.style === 'shirt' && p.bank?.open && ext) {
      // The stand reaches past the centre front by the button stand at both ends.
      const xs = p.points.map(q => q.x), lo = Math.min(...xs), hi = Math.max(...xs);
      pieces.push({ ...p, points: p.points.map(q => ({ x: q.x <= lo + .5 ? r1(q.x - ext) : q.x >= hi - .5 ? r1(q.x + ext) : q.x, y: q.y })) });
      continue;
    }
    const over = split(p);
    if (over) { pieces.push(...over); continue; }
    if (!open.includes(p)) { pieces.push(p); continue; }
    const line = openingLine(p), holes = buttonsOn(line, stand);
    for (const [side, word] of [[-1, 'Right'], [1, 'Left']]) {
      const h = halve(p, side), points = [...h.points], edgeNames = [...h.edgeNames], out = -side; // the stand reaches across the centre front
      // The closing edges: from the end of the run (on the centre front) across to the start.
      const endAt = { x: 0, y: r1(h.end.y) }, last = edgeNames.at(-1), first = edgeNames[0];
      if (ext) { points.push(endAt, { x: r1(out * ext), y: r1(h.end.y) }, { x: r1(out * ext), y: r1(h.start.y) }); edgeNames.push(last, 'front-edge', first); }
      else { points.push(endAt); edgeNames.push('front-edge'); }
      const id = `${p.id}-${word.toLowerCase()}`, allow = [...h.from.map(e => p.edgeAllowance?.[e] ?? null), ...(ext ? [p.edgeAllowance?.[h.from.at(-1)] ?? null, null, p.edgeAllowance?.[h.from[0]] ?? null] : [kind === 'zip' ? 15 : null])];
      // The centre front line and the fastenings, for the marks (buttons on the right front, holes on the left).
      const cf = [{ x: 0, y: line.top.y }, { x: 0, y: line.bottom.y }];
      pieces.push({ ...p, id, name: `${word} ${/skirt/i.test(p.name) ? 'skirt front' : 'front'}`, role: 'front', cutOnFold: false, mirror: false, cutQuantity: 1, points, edgeNames, curves: h.curves, edgeAllowance: allow, notches: undefined,
        position: { x: (p.position?.x || 0) + side * (ext + 25), y: p.position?.y || 0 },
        openMarks: { cf, kind, side, buttons: kind === 'button' && side < 0 ? holes : [], holes: kind === 'button' && side > 0 ? holes.map(q => [{ x: q.x, y: q.y + 7 }, { x: q.x, y: q.y - 7 }]) : [] } });
      remap.set(`${p.id}:${side}`, { id, whole: h.whole });
    }
    if (ext) {
      // Facings: turned back inside the front edge, 60 mm past the stand, from the neck to the hem. A pair, interfaced.
      const w = ext + 60, L = line.length, x0 = (p.position?.x || 0) + Math.max(...p.points.map(q => q.x)) + w + 60;
      pieces.push({ id: `${p.id}-facing`, name: /skirt/i.test(p.name) ? 'Skirt front facing' : 'Front facing', role: 'facing', mirror: true, cutQuantity: 1, seamAllowance: p.seamAllowance ?? 10, grainAngle: 0,
        points: [{ x: 0, y: line.bottom.y }, { x: w, y: line.bottom.y }, { x: w, y: line.top.y }, { x: 0, y: line.top.y }], edgeNames: ['hem', 'facing-edge', 'neck', 'front-edge'], position: { x: x0, y: p.position?.y || 0 } });
    }
  }
  // Seams on edges that stayed whole go to the half that has them; seams on an edge the centre front cut are left to the
  // pattern (the cutter's notches there come from the other piece).
  const seams = [];
  for (const sm of project.seams || []) {
    const ends = [sm.a, sm.b].map(x => { if (!open.some(p => p.id === x.pieceId)) return [x]; return [-1, 1].map(sd => { const r = remap.get(`${x.pieceId}:${sd}`); return r && r.whole[x.edgeIndex] != null ? { pieceId: r.id, edgeIndex: r.whole[x.edgeIndex] } : null; }).filter(Boolean); });
    if (ends[0].length && ends[1].length) seams.push({ ...sm, a: ends[0][0], b: ends[1][0] });
  }
  return { ...project, pieces, seams };
}
/** Where the pockets sewn on `host` go: a drill hole 10 mm inside each corner of each pocket (hidden under it once sewn),
 *  as the cutter marks a placement. Bank patches sit by `place` (fractions of the host's box), drafted ones by `applied`. */
export function pocketHoles(F, project, host) {
  const out = [], hb = (() => { const x = host.points.map(q => q.x), y = host.points.map(q => q.y); return { x0: Math.min(...x), w: Math.max(...x) - Math.min(...x), y0: Math.min(...y), h: Math.max(...y) - Math.min(...y) }; })();
  const span = y => { const pts = sewLine(F, host); let lo = Infinity, hi = -Infinity; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) { const x = a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); lo = Math.min(lo, x); hi = Math.max(hi, x); } } return lo <= hi ? [lo, hi] : null; };
  const corners = pts => { const x = pts.map(q => q.x), y = pts.map(q => q.y), x0 = Math.min(...x) + 10, x1 = Math.max(...x) - 10, y0 = Math.min(...y) + 10, y1 = Math.max(...y) - 10; return x1 > x0 && y1 > y0 ? [{ x: x0, y: y1 }, { x: x1, y: y1 }, { x: x0, y: y0 }, { x: x1, y: y0 }] : []; };
  for (const pk of project.pieces) {
    if (pk.id === host.id) continue;
    if (pk.place?.type === 'patch' && pk.place.host === host.id) {
      const pb = (() => { const x = pk.points.map(q => q.x), y = pk.points.map(q => q.y); return { cx: (Math.min(...x) + Math.max(...x)) / 2, cy: (Math.min(...y) + Math.max(...y)) / 2 }; })(), a = (pk.place.angle || 0) * Math.PI / 180, at = { x: hb.x0 + hb.w * pk.place.u, y: hb.y0 + hb.h * pk.place.v };
      out.push(...corners(pk.points.map(q => { const lx = q.x - pb.cx, ly = q.y - pb.cy; return { x: at.x + lx * Math.cos(a) - ly * Math.sin(a), y: at.y + lx * Math.sin(a) + ly * Math.cos(a) }; })));
    }
    if (pk.place?.type === 'patch') continue;
    for (const h of pk.applied?.hosts || []) {
      if (h.pieceId !== host.id) continue;
      // The part of the pocket on this panel (a pocket over a seam is shared out by `from`/`to`), in the panel's coordinates.
      const xs = pk.points.map(q => q.x), ys = pk.points.map(q => q.y), px0 = Math.max(Math.min(...xs), h.from), px1 = Math.min(Math.max(...xs), h.to);
      if (px1 - px0 < 1) continue;
      const to = (px, py) => { const y = h.oy + py, s = h.edge ? span(y) : null; return { x: (s ? (h.edge > 0 ? s[1] : s[0]) : h.ox) + h.sx * px, y }; };
      const pts = [to(px0, Math.min(...ys)), to(px1, Math.min(...ys)), to(px0, Math.max(...ys)), to(px1, Math.max(...ys))];
      // Over a seam, the seam itself places that side: only the corners away from it are drilled.
      const seamAt = y => { const s = h.edge ? span(y) : null; return s ? (h.edge > 0 ? s[1] : s[0]) : null; };
      const mid = { x: pts.reduce((t, q) => t + q.x, 0) / 4, y: pts.reduce((t, q) => t + q.y, 0) / 4 };
      const inset = pts.map(q => ({ x: q.x + Math.sign(mid.x - q.x) * 10, y: q.y + Math.sign(mid.y - q.y) * 10 }));
      out.push(...inset.filter(q => { const x = seamAt(q.y); return x == null || Math.abs(q.x - x) > 20; }));
    }
  }
  return out.map(q => ({ drill: q, apex: q, legs: [q, q], intake: 0, depth: 0, pocket: true }));
}
/** The cutter's instruction, as the trade words it: a piece cut with its mirror is a pair. */
export const cutText = (p, fold = p.cutOnFold) => { const n = p.cutQuantity || 1; return (p.mirror ? `Cut ${n} pair${n > 1 ? 's' : ''} (${n * 2})` : `Cut ${n}`) + (fold ? ' on the fold' : ''); };
/** Everything for one piece, in its own coordinates. */
export function pieceMarks(F, project, p, size) {
  let holes = []; try { holes = pocketHoles(F, project, p); } catch { /* no placement marks */ }
  const om = p.openMarks || (p.bank?.opening ? (() => { const l = openingLine(p); return l && { cf: [l.top, l.bottom], buttons: buttonsOn(l, hasStand(project)), holes: [] }; })() : null);
  const lines = om ? [om.cf, ...om.holes].map(([a, b]) => ({ place: [a, b], fold: [a, b], intake: 0, edges: [], points: [], line: true })) : [];
  const buttons = om ? om.buttons.map(q => ({ drill: q, apex: q, legs: [q, q], intake: 0, depth: 0, button: true })) : [];
  return { sew: sewLine(F, p), cut: cutLine(F, p), notches: notches(F, project, p), darts: [...darts(F, project, p), ...holes, ...buttons], pleats: [...pleats(F, project, p), ...lines], grain: grainline(F, p), label: labelLines(project, p, size) };
}

/** Seams whose two edges differ: ease (eased in on purpose, like a sleeve cap) up to 1.5 cm or 10% of the seam, a
 *  mismatch beyond. */
export function seamReport(F, project) {
  return (project.seams || []).map((sm, i) => {
    const pa = project.pieces.find(p => p.id === sm.a.pieceId), pb = project.pieces.find(p => p.id === sm.b.pieceId);
    let la = 0, lb = 0; try { la = F.patternEdgeLength(pa, sm.a.edgeIndex); lb = F.patternEdgeLength(pb, sm.b.edgeIndex); } catch {}
    // A sleeve cap from the pattern bank is cut longer than its armhole on purpose (eased in, or gathered for a puff).
    const capped = [[pa, sm.a], [pb, sm.b]].some(([p, x]) => p?.bank?.style && /^attach-/.test(p.edgeNames?.[x.edgeIndex] || ''));
    const stated = sm.stated > 0 && Math.abs(lb - la * sm.stated) <= Math.max(5, lb * .02); // a rib is cut shorter than the edge it is stretched on to
    const diff = Math.abs(la - lb); return { index: i, seam: sm, a: pa, b: pb, la, lb, diff, stated, dart: isDartSeam(sm), state: stated ? 'match' : diff <= 5 ? 'match' : capped || diff <= Math.max(15, Math.max(la, lb) * .1) ? 'ease' : 'mismatch' };
  });
}
/** What still stands between this pattern and the cutting table. */
export function productionCheck(F, project) {
  const issues = [], sewn = new Set();
  for (const sm of project.seams || []) { sewn.add(sm.a.pieceId); sewn.add(sm.b.pieceId); }
  if (!project.pieces.length) issues.push({ level: 'error', text: 'There are no pattern pieces yet.' });
  for (const p of project.pieces) if (project.pieces.length > 1 && !sewn.has(p.id) && !p.applied) issues.push({ level: 'error', text: `${p.name} is not sewn to anything.`, pieceId: p.id });
  for (const r of seamReport(F, project)) if (r.state === 'mismatch' && !r.dart) issues.push({ level: 'warn', text: `Seam ${r.index + 1} (${r.a?.name} ↔ ${r.b?.name}) differs by ${r1(r.diff / 10)} cm: true it up or keep it as gathers.`, pieceId: r.a?.id, seam: r.index });
  for (const p of project.pieces) {
    const xs = p.points.map(q => q.x), ys = p.points.map(q => q.y), w = Math.max(...xs) - Math.min(...xs), hgt = Math.max(...ys) - Math.min(...ys);
    if (w > 1500 || hgt > 1500) issues.push({ level: 'warn', text: `${p.name} is ${r1(w / 10)} × ${r1(hgt / 10)} cm, wider than most cloth (150 cm).`, pieceId: p.id });
    if (/^Piece \d+$/.test(p.name)) issues.push({ level: 'info', text: `${p.name} has no name yet: name it so the cutter knows it.`, pieceId: p.id });
  }
  return issues;
}

// ---------------------------------------------------------------- marker (fabric needed)
/**
 * How much fabric the pattern takes: every piece to cut (cut quantity, twice for a mirrored pair) laid out on cloth
 * `width` mm wide with its grainline along the length, turned 0° or 180°, nested by profile on a `cell` mm grid (a piece's
 * bottom edge settles onto the tops of the pieces already down, so curved edges nest). An estimate in the way a cutting
 * room's first marker is: real markers with free placement and hand tweaking use a few percent less.
 * Returns { width, length (mm), used (share of the laid cloth that is pieces), count, placed: [{ name, x, y, turned }] }.
 */
export function marker(F, project, { width = 1500, cell = 5, gap = 4 } = {}) {
  const cols = Math.floor(width / cell), sky = new Float64Array(cols), placed = []; let area = 0;
  const shapes = []; project = unfolded(project);
  for (const p of project.pieces) {
    const a = (p.grainAngle || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    // Turn the piece so its grain (sin g, cos g) runs straight along the fabric's length (+y).
    const pts = cutLine(F, p).map(q => ({ x: q.x * c - q.y * s, y: q.x * s + q.y * c }));
    const copies = (p.cutQuantity || 1) * (p.mirror ? 2 : 1);
    for (let k = 0; k < copies; k++) shapes.push({ name: p.name, pts: k % 2 && p.mirror ? pts.map(q => ({ x: -q.x, y: q.y })) : pts });
    area += Math.abs(polyArea(pts)) * copies;
  }
  // Each shape as column profiles: lowest and highest cloth in every column (cell wide).
  const profile = pts => {
    const xs = pts.map(q => q.x), x0 = Math.min(...xs), n = Math.max(1, Math.ceil((Math.max(...xs) - x0) / cell)), lo = new Float64Array(n).fill(Infinity), hi = new Float64Array(n).fill(-Infinity);
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i], B = pts[(i + 1) % pts.length];
      // Sample each edge finely enough to touch every column it crosses.
      const steps = Math.max(1, Math.ceil(Math.hypot(B.x - A.x, B.y - A.y) / (cell / 2)));
      for (let k = 0; k <= steps; k++) { const t = k / steps, x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t, j = Math.min(n - 1, Math.max(0, Math.floor((x - x0) / cell))); if (y < lo[j]) lo[j] = y; if (y > hi[j]) hi[j] = y; }
    }
    for (let j = 0; j < n; j++) if (!Number.isFinite(lo[j])) { lo[j] = lo[j - 1] ?? 0; hi[j] = hi[j - 1] ?? 0; }
    return { n, lo, hi, x0 };
  };
  const big = shapes.map(sh => ({ ...sh, size: Math.abs(polyArea(sh.pts)) })).sort((a, b) => b.size - a.size);
  for (const sh of big) {
    let best = null;
    for (const turned of [false, true]) {
      const P = profile(turned ? sh.pts.map(q => ({ x: -q.x, y: -q.y })) : sh.pts); if (P.n > cols) continue;
      for (let x = 0; x + P.n <= cols; x++) {
        let y = -Infinity; for (let j = 0; j < P.n; j++) y = Math.max(y, sky[x + j] + gap - P.lo[j]);
        let top = 0; for (let j = 0; j < P.n; j++) top = Math.max(top, y + P.hi[j]);
        if (!best || top < best.top - 1e-6) best = { x, y, top, P, turned };
      }
    }
    if (!best) return { width, length: Infinity, used: 0, count: shapes.length, placed, tooWide: sh.name };
    for (let j = 0; j < best.P.n; j++) sky[best.x + j] = Math.max(sky[best.x + j], best.y + best.P.hi[j]);
    placed.push({ name: sh.name, x: best.x * cell - best.P.x0, y: best.y, turned: best.turned });
  }
  const length = Math.max(0, ...sky);
  return { width, length, used: length ? area / (width * length) : 0, count: shapes.length, placed };
}
/** The marker in words: "1.35 m of 150 cm wide cloth (the pieces use 72% of it, 8 pieces)", rounded up to 5 cm. */
export function fabricNeeded(F, project, width = 1500) {
  const m = marker(F, project, { width });
  if (m.tooWide) return `${m.tooWide} is wider than ${width / 10} cm cloth: turn its grain or choose wider cloth.`;
  if (!m.count) return '';
  return `${(Math.ceil(m.length / 50) * .05).toFixed(2)} m of ${width / 10} cm wide cloth (the ${m.count} pieces use ${Math.round(m.used * 100)}% of it)`;
}
const polyArea = pts => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p.x * q.y - q.x * p.y; }, 0) / 2;

// ---------------------------------------------------------------- sheet layout
function placed(F, project, size) {
  project = unfolded(project);
  return project.pieces.map(p => {
    const m = pieceMarks(F, project, p, size), o = p.position || { x: 0, y: 0 }, mv = q => ({ x: q.x + o.x, y: q.y + o.y });
    return { p, sew: m.sew.map(mv), cut: m.cut.map(mv), notches: m.notches.map(s => s.map(mv)), darts: m.darts.map(d => ({ ...d, apex: mv(d.apex), legs: d.legs.map(mv), drill: mv(d.drill) })), pleats: m.pleats.map(q => ({ ...q, place: q.place.map(mv), fold: q.fold.map(mv) })), grain: { a: mv(m.grain.a), b: mv(m.grain.b), centre: mv(m.grain.centre), dir: m.grain.dir }, label: m.label, offset: o, crease: p.fold?.map(mv) };
  });
}
function bounds(list) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of list) for (const q of it.nest ? it.nest.flatMap(z => z.cut) : it.cut) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
/** A piece that is the same on both sides of its centre line is printed as its right half, placed on the fold. */
function symmetricAxis(sew) {
  const xs = sew.map(q => q.x), axis = (Math.min(...xs) + Math.max(...xs)) / 2, w = Math.max(...xs) - Math.min(...xs);
  if (w < 60) return null;
  // Every sewing-line point has a partner across the axis within 1.5 mm (measured against the outline's segments).
  const near = (x, y) => { let best = Infinity; for (let i = 0; i < sew.length; i++) { const a = sew[i], b = sew[(i + 1) % sew.length], vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy || 1, u = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / l)); best = Math.min(best, Math.hypot(a.x + vx * u - x, a.y + vy * u - y)); } return best; };
  return sew.every(q => near(2 * axis - q.x, q.y) < 1.5) ? axis : null;
}
function clipRight(pts, axis) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ina = a.x >= axis - 1e-6, inb = b.x >= axis - 1e-6;
    if (ina) out.push(a);
    if (ina !== inb) { const t = (axis - a.x) / (b.x - a.x); out.push({ x: axis, y: a.y + (b.y - a.y) * t }); }
  }
  return out;
}
function onFold(it) {
  const axis = symmetricAxis(it.sew); if (axis == null) return it;
  const ys = it.sew.filter(q => Math.abs(q.x - axis) < 1).map(q => q.y), cut = clipRight(it.cut, axis), cys = cut.filter(q => Math.abs(q.x - axis) < 1e-3).map(q => q.y);
  const top = Math.max(...(cys.length ? cys : ys)), bottom = Math.min(...(cys.length ? cys : ys)), xs = it.sew.map(q => q.x), right = Math.max(...xs);
  const gx = axis + (right - axis) * .45, g = it.grain, half = Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) / 2;
  return { ...it, fold: { x: axis, top, bottom }, sew: clipRight(it.sew, axis), cut, notches: it.notches.filter(([a]) => a.x > axis + .5),
    darts: it.darts.filter(d => d.drill.x > axis), pleats: it.pleats.filter(q => q.place[0].x > axis && q.fold[0].x > axis), grain: { ...g, a: { x: gx, y: g.centre.y - half }, b: { x: gx, y: g.centre.y + half }, centre: { x: gx, y: g.centre.y }, dir: { x: 0, y: 1 } },
    label: [it.label[0], cutText(it.p, true), ...it.label.slice(2)] };
}
/** Pieces packed in shelves for printing (cutting lines 15 mm apart), no wider than `maxWidth`. */
function packed(list, maxWidth) {
  const gap = 15, items = list.map(it => ({ it, b: bounds([it]) })).sort((a, b) => b.b.h - a.b.h);
  let x = 0, y = 0, shelf = 0; const out = [];
  for (const { it, b } of items) {
    if (x > 0 && x + b.w > maxWidth) { x = 0; y -= shelf + gap; shelf = 0; }
    const dx = x - b.x0, dy = y - b.y1, mv = q => ({ x: q.x + dx, y: q.y + dy });
    out.push({ ...it, sew: it.sew.map(mv), cut: it.cut.map(mv), notches: it.notches.map(s => s.map(mv)), darts: it.darts.map(d => ({ ...d, apex: mv(d.apex), legs: d.legs.map(mv), drill: mv(d.drill) })), pleats: it.pleats.map(q => ({ ...q, place: q.place.map(mv), fold: q.fold.map(mv) })), grain: { ...it.grain, a: mv(it.grain.a), b: mv(it.grain.b), centre: mv(it.grain.centre) }, crease: it.crease?.map(mv), nest: it.nest?.map(z => ({ ...z, cut: z.cut.map(mv), sew: z.sew.map(mv) })), offset: { x: it.offset.x + dx, y: it.offset.y + dy } });
    x += b.w + gap; shelf = Math.max(shelf, b.h);
  }
  return out;
}
const num = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
// Designs arrive from visitors: only a complete base64 image is ever placed on the sheet.
const imageData = v => /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '';
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------------------------------------------------------------- SVG
/** A 1:1 SVG (millimetres): layers for cutting line, sewing line, notches, grain, drill holes, labels and artwork. */
export function patternSvg(F, project, { size = project.size || '', art = true } = {}) {
  const list = placed(F, project, size), b = bounds(list), pad = 30, top = 70;
  const W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2 + top), X = q => r1(q.x - b.x0 + pad), Y = q => r1(b.y1 - q.y + pad + top);
  const path = (pts, close = true) => pts.map((q, i) => (i ? 'L' : 'M') + X(q) + ' ' + Y(q)).join(' ') + (close ? ' Z' : '');
  const L = { cut: [], sew: [], notch: [], grain: [], drill: [], pleat: [], label: [], art: [] };
  for (const it of list) {
    L.cut.push(`<path d="${path(it.cut)}" data-piece="${esc(it.p.name)}"/>`);
    L.sew.push(`<path d="${path(it.sew)}"/>`);
    for (const [a, c] of it.notches) L.notch.push(`<line x1="${X(a)}" y1="${Y(a)}" x2="${X(c)}" y2="${Y(c)}"/>`);
    if (it.crease) L.pleat.push(`<line x1="${X(it.crease[0])}" y1="${Y(it.crease[0])}" x2="${X(it.crease[1])}" y2="${Y(it.crease[1])}" stroke-dasharray="8 3"/>`);
    for (const d of it.darts) L.drill.push(`<circle cx="${X(d.drill)}" cy="${Y(d.drill)}" r="1.5"/>`);
    // Pleats: the fold line dashed, the line it is brought to solid, an arrow from one to the other.
    for (const q of it.pleats) {
      const [f0, f1] = q.fold, [p0, p1] = q.place, fm = { x: f0.x + (f1.x - f0.x) * .25, y: f0.y + (f1.y - f0.y) * .25 }, pm = { x: p0.x + (p1.x - p0.x) * .25, y: p0.y + (p1.y - p0.y) * .25 };
      L.pleat.push(`<line x1="${X(f0)}" y1="${Y(f0)}" x2="${X(f1)}" y2="${Y(f1)}" stroke-dasharray="4 2"/><line x1="${X(p0)}" y1="${Y(p0)}" x2="${X(p1)}" y2="${Y(p1)}"/><line x1="${X(fm)}" y1="${Y(fm)}" x2="${X(pm)}" y2="${Y(pm)}" marker-end="url(#arrow)"/>`);
    }
    L.grain.push(`<line x1="${X(it.grain.a)}" y1="${Y(it.grain.a)}" x2="${X(it.grain.b)}" y2="${Y(it.grain.b)}" marker-start="url(#arrow)" marker-end="url(#arrow)"/>`);
    const c = it.grain.centre; it.label.forEach((t, k) => L.label.push(`<text x="${X(c) + 6}" y="${Y(c) - 10 + k * 7}" font-size="${k ? 5 : 7}"${k ? '' : ' font-weight="bold"'}>${esc(t)}</text>`));
    if (art) for (const g of (project.graphics || []).filter(g => g.pieceId === it.p.id)) {
      const cx = X({ x: num(g.x) + it.offset.x }), cy = Y({ y: num(g.y) + it.offset.y }), w = num(g.width), h = num(g.height), href = imageData(g.dataUrl);
      if (href) L.art.push(`<g clip-path="url(#clip-${esc(it.p.id)})"><image href="${href}" x="${r1(cx - w / 2)}" y="${r1(cy - h / 2)}" width="${w}" height="${h}" opacity="${num(g.opacity ?? 1, 1)}" transform="rotate(${-num(g.rotation)} ${cx} ${cy})" preserveAspectRatio="none"/></g>`);
    }
  }
  const clips = list.map(it => `<clipPath id="clip-${esc(it.p.id)}"><path d="${path(it.sew)}"/></clipPath>`).join('');
  const sq = `<g id="test-square" font-family="Arial" font-size="4"><rect x="${pad}" y="10" width="100" height="40" fill="none" stroke="#000" stroke-width=".4"/><path d="M${pad + 50} 10V50" stroke="#000" stroke-width=".3"/><text x="${pad + 2}" y="56">10 cm × 4 cm: measure this to check the print scale</text>
<rect x="${pad + 115}" y="10" width="101.6" height="25.4" fill="none" stroke="#000" stroke-width=".4"/><text x="${pad + 117}" y="40">4 in × 1 in</text>
<text x="${pad + 230}" y="18" font-size="6" font-weight="bold">${esc(project.name || 'Garment')} · Break Thy Rule · ${esc(size)}</text><text x="${pad + 230}" y="26">Solid: cutting line · dashed: sewing line · ticks: notches · arrow: grainline · dot: dart drill hole · dashed to solid with an arrow: pleat, fold on the dashed line and bring it to the solid one</text><text x="${pad + 230}" y="32">${project.pieces.length} pieces · ${(project.seams || []).length} seams · ${esc(project.fabric?.name || '')}</text></g>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>${esc(project.name || 'Garment')} — Break Thy Rule pattern, 1:1 in millimetres</title>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker>${clips}</defs>
${sq}
<g id="artwork" opacity=".9">${L.art.join('')}</g>
<g id="cutting-line" fill="none" stroke="#000" stroke-width=".5">${L.cut.join('')}</g>
<g id="sewing-line" fill="none" stroke="#555" stroke-width=".3" stroke-dasharray="3 2">${L.sew.join('')}</g>
<g id="notches" stroke="#000" stroke-width=".5">${L.notch.join('')}</g>
<g id="grainlines" stroke="#000" stroke-width=".4">${L.grain.join('')}</g>
<g id="drill-holes" fill="#000">${L.drill.join('')}</g>
<g id="pleats" fill="none" stroke="#000" stroke-width=".35">${L.pleat.join('')}</g>
<g id="labels" font-family="Arial">${L.label.join('')}</g>
</svg>
`;
}

// ---------------------------------------------------------------- DXF (AAMA / ASTM D6673)
const dxfTxt = t => String(t).replace(/[^\x20-\x7e]/g, ' ').slice(0, 200);
const pair = (c, v) => `${c}\n${v}\n`;
/**
 * DXF R12 in millimetres, laid out as on the drafting table. Each piece is a block holding AAMA layers:
 * 1 cutting line, 14 sewing line, 4 notches, 7 grainline, 13 drill holes, 8 internal lines (pleat fold and placement lines),
 * and the AAMA piece text (name, size, quantity, material) on 15, the annotation layer. Opens in Gerber, Lectra, Optitex, CLO, Valentina, Inkscape, LibreCAD and Illustrator.
 */
export function patternDxf(F, project, { size = project.size || '' } = {}) {
  const list = placed(F, project, size);
  return dxfFile(list.map((it, k) => ({ it, size, name: dxfName(it.p, k) })), project, bounds(list), project.name || 'Garment');
}
const dxfName = (p, k) => `P${k + 1}_` + dxfTxt(p.name).replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 24);
/** `rows`: [{ it (a placed piece), name (its block), size, colour (of its lines; by layer without one) }]. */
function dxfFile(rows, project, b, title) {
  let hue = '';
  const poly = (pts, layer) => pair(0, 'POLYLINE') + pair(8, layer) + hue + pair(66, 1) + pair(70, 1) + pts.map(q => pair(0, 'VERTEX') + pair(8, layer) + pair(10, q.x.toFixed(3)) + pair(20, q.y.toFixed(3))).join('') + pair(0, 'SEQEND') + pair(8, layer);
  const line = (a, b, layer) => pair(0, 'LINE') + pair(8, layer) + hue + pair(10, a.x.toFixed(3)) + pair(20, a.y.toFixed(3)) + pair(11, b.x.toFixed(3)) + pair(21, b.y.toFixed(3));
  const text = (q, h, t, layer = '15') => pair(0, 'TEXT') + pair(8, layer) + hue + pair(10, q.x.toFixed(3)) + pair(20, q.y.toFixed(3)) + pair(40, h) + pair(1, dxfTxt(t));
  const point = (q, layer) => pair(0, 'POINT') + pair(8, layer) + pair(10, q.x.toFixed(3)) + pair(20, q.y.toFixed(3));
  const layers = [['1', 7, 'Cutting line'], ['2', 7, 'Turn points'], ['3', 7, 'Curve points'], ['14', 5, 'Sewing line'], ['4', 1, 'Notches'], ['6', 4, 'Mirror line'], ['7', 3, 'Grain line'], ['13', 6, 'Drill holes'], ['8', 4, 'Internal lines'], ['15', 2, 'Annotation']];
  let blocks = '', inserts = '';
  for (const { it, name, size, colour } of rows) {
    const o = it.offset, loc = q => ({ x: q.x - o.x, y: q.y - o.y }); hue = colour ? pair(62, colour) : '';
    const cut = it.cut.map(loc); let e = poly(cut, '1') + poly(it.sew.map(loc), '14');
    // ASTM D6673: every boundary vertex is a turn point (layer 2, where the line changes direction) or a curve point (3).
    cut.forEach((q, i) => { const a = cut[(i - 1 + cut.length) % cut.length], b = cut[(i + 1) % cut.length], u = unit(sub(q, a)), w = unit(sub(b, q)); e += point(q, u.x * w.x + u.y * w.y < .94 ? '2' : '3'); });
    for (const [a, c] of it.notches) e += line(loc(a), loc(c), '4');
    e += line(loc(it.grain.a), loc(it.grain.b), '7');
    if (it.crease) e += line(loc(it.crease[0]), loc(it.crease[1]), '6');
    for (const d of it.darts) e += point(loc(d.drill), '13');
    for (const q of it.pleats) e += line(loc(q.fold[0]), loc(q.fold[1]), '8') + line(loc(q.place[0]), loc(q.place[1]), '8');
    const c = loc(it.grain.centre);
    // The piece's fields on the boundary layer, as ASTM D6673 names them, so a CAD import reads them; notes on 15.
    const qty = (it.p.cutQuantity || 1) * (it.p.mirror ? 2 : 1);
    [`Piece Name: ${it.p.name}`, `Size: ${size || 'base'}`, `Quantity: ${qty}`, `Material: ${it.p.role === 'facing' ? 'Self + fusible' : (project.fabric?.name || 'Self')}`, `Category: ${project.kind || 'garment'}`, `Annotation: ${it.p.mirror ? 'cut as a pair' : it.p.cutOnFold ? 'on the fold' : 'face up'}`].forEach((t, i) => { e += text({ x: c.x + 5, y: c.y - 6 - i * 7 }, 5, t, '1'); });
    if (it.p.seamAllowance != null || it.p.edgeAllowance) e += text({ x: c.x + 5, y: c.y - 6 - 6 * 7 }, 4, `Allowance ${it.p.seamAllowance ?? 10} mm, hems ${HEM_ALLOWANCE} mm`, '15');
    blocks += pair(0, 'BLOCK') + pair(8, '0') + pair(2, name) + pair(70, 0) + pair(10, 0) + pair(20, 0) + pair(3, name) + e + pair(0, 'ENDBLK') + pair(8, '0');
    inserts += pair(0, 'INSERT') + pair(8, '0') + pair(2, name) + pair(10, o.x.toFixed(3)) + pair(20, o.y.toFixed(3));
  }
  hue = '';
  return pair(0, 'SECTION') + pair(2, 'HEADER') + pair(9, '$ACADVER') + pair(1, 'AC1009') + pair(9, '$INSUNITS') + pair(70, 4) + pair(9, '$MEASUREMENT') + pair(70, 1)
    + pair(9, '$EXTMIN') + pair(10, b.x0.toFixed(1)) + pair(20, b.y0.toFixed(1)) + pair(9, '$EXTMAX') + pair(10, b.x1.toFixed(1)) + pair(20, b.y1.toFixed(1)) + pair(0, 'ENDSEC')
    + pair(0, 'SECTION') + pair(2, 'TABLES') + pair(0, 'TABLE') + pair(2, 'LTYPE') + pair(70, 1) + pair(0, 'LTYPE') + pair(2, 'CONTINUOUS') + pair(70, 0) + pair(3, 'Solid line') + pair(72, 65) + pair(73, 0) + pair(40, 0) + pair(0, 'ENDTAB')
    + pair(0, 'TABLE') + pair(2, 'LAYER') + pair(70, layers.length + 1)
    + pair(0, 'LAYER') + pair(2, '0') + pair(70, 0) + pair(62, 7) + pair(6, 'CONTINUOUS')
    + layers.map(([n, c]) => pair(0, 'LAYER') + pair(2, n) + pair(70, 0) + pair(62, c) + pair(6, 'CONTINUOUS')).join('') + pair(0, 'ENDTAB') + pair(0, 'ENDSEC')
    + pair(0, 'SECTION') + pair(2, 'BLOCKS') + blocks + pair(0, 'ENDSEC')
    + pair(0, 'SECTION') + pair(2, 'ENTITIES') + inserts
    + [`Style Name: ${(project.style || project.name || 'Garment').replace(/\s(XS|S|M|L|XL|XXL)$/, '')}`, `Sample Size: ${rows[0]?.size || 'base'}`, 'Units: METRIC', `Creation Date: ${new Date().toISOString().slice(0, 10)}`].map((t, i) => text({ x: b.x0, y: b.y1 + 60 - i * 10 }, 6, t, '1')).join('')
    + text({ x: b.x0, y: b.y1 + 20 }, 8, `${title} - Break Thy Rule - millimetres - AAMA/ASTM D6673 layers 1 cut, 2 turn, 3 curve, 14 sew, 4 notch, 6 mirror, 7 grain, 8 internal, 13 drill, 15 text`, '15') + pair(0, 'ENDSEC') + pair(0, 'EOF');
}

// ---------------------------------------------------------------- graded nest: every size of each piece on one sheet
const NEST_COLOURS = [[0, 0, 0], [200, 30, 30], [20, 90, 200], [10, 130, 60], [170, 90, 0], [130, 30, 150], [0, 130, 140], [90, 90, 90]];
const NEST_DASH = ['', '6 2', '2 2', '8 2 2 2', '10 3', '4 1'], NEST_ACI = [7, 1, 5, 3, 30, 6, 4, 8];
/** Where a size's name is written on its own cutting line: a little further along the outline for each size. */
const nestTag = (cut, k, n) => { const q = cut[Math.floor(cut.length * (.06 + .5 * k / Math.max(1, n)))]; return { x: q.x + 1.5, y: q.y + 1.5 }; };
/** `sets`: [{ size, project }] of one garment. One item per piece, drawn from the middle size, with every size as `nest`. */
function nested(F, sets, fold = false) {
  const each = sets.map(s => ({ size: s.size, items: placed(F, s.project, s.size) })), mid = each[Math.floor((each.length - 1) / 2)];
  return mid.items.map(it => {
    const sizes = each.flatMap(({ size, items }) => {
      const x = items.find(y => y.p.id === it.p.id); if (!x) return [];
      const mv = q => ({ x: q.x - x.offset.x + it.offset.x, y: q.y - x.offset.y + it.offset.y });
      return [{ size, cut: x.cut.map(mv), sew: x.sew.map(mv), notches: x.notches.map(n => n.map(mv)), grain: { a: mv(x.grain.a), b: mv(x.grain.b), centre: mv(x.grain.centre) }, crease: x.crease?.map(mv), p: x.p }];
    });
    return { ...it, nest: sizes, notches: sizes.flatMap(z => z.notches), label: [it.p.name, it.label[1], `Sizes ${sizes[0].size} to ${sizes.at(-1).size}`, ...it.label.slice(3)] };
  });
}
const nestName = sets => (sets[0].project.name || 'Garment').replace(/\s(XS|S|M|L|XL|XXL)$/, '');
/** Every size of every piece, one inside another, 1:1 in millimetres; a layer for each size, so sizes can be shown alone. */
export function nestSvg(F, sets) {
  const list = packed(nested(F, sets), 2400), b = bounds(list), pad = 30, top = 50, W = Math.ceil(b.w + pad * 2), H = Math.ceil(b.h + pad * 2 + top), X = q => r1(q.x - b.x0 + pad), Y = q => r1(b.y1 - q.y + pad + top);
  const path = pts => pts.map((q, i) => (i ? 'L' : 'M') + X(q) + ' ' + Y(q)).join(' ') + ' Z', hex = k => '#' + NEST_COLOURS[k % NEST_COLOURS.length].map(v => v.toString(16).padStart(2, '0')).join('');
  const layers = sets.map((s, k) => `<g id="size-${esc(s.size)}" stroke="${hex(k)}" fill="none" stroke-width=".5">${list.map(it => { const z = it.nest.find(x => x.size === s.size); if (!z) return ''; const q = nestTag(z.cut, k, sets.length); return `<path d="${path(z.cut)}"${NEST_DASH[k % NEST_DASH.length] ? ` stroke-dasharray="${NEST_DASH[k % NEST_DASH.length]}"` : ''} data-piece="${esc(it.p.name)}"/><path d="${path(z.sew)}" stroke-width=".2" stroke-dasharray="3 2"/><text x="${X(q)}" y="${Y(q)}" font-size="5" fill="${hex(k)}" stroke="none">${esc(s.size)}</text>`; }).join('')}</g>`).join('\n');
  const marks = list.map(it => `<line x1="${X(it.grain.a)}" y1="${Y(it.grain.a)}" x2="${X(it.grain.b)}" y2="${Y(it.grain.b)}" marker-start="url(#arrow)" marker-end="url(#arrow)"/>` + it.notches.map(([a, c]) => `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(c)}" y2="${Y(c)}"/>`).join('') + (it.crease ? `<line x1="${X(it.crease[0])}" y1="${Y(it.crease[0])}" x2="${X(it.crease[1])}" y2="${Y(it.crease[1])}" stroke-dasharray="8 3"/>` : '')).join('');
  const labels = list.map(it => it.label.map((t, k) => `<text x="${X(it.grain.centre) + 6}" y="${Y(it.grain.centre) - 10 + k * 7}" font-size="${k ? 5 : 7}">${esc(t)}</text>`).join('')).join('');
  const key = sets.map((s, k) => `<g transform="translate(${pad + 130 + k * 45} 18)"><line x2="20" stroke="${hex(k)}" stroke-width=".8"${NEST_DASH[k % NEST_DASH.length] ? ` stroke-dasharray="${NEST_DASH[k % NEST_DASH.length]}"` : ''}/><text x="23" y="2" font-size="6">${esc(s.size)}</text></g>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>${esc(nestName(sets))} · graded nest ${esc(sets[0].size)} to ${esc(sets.at(-1).size)}, 1:1 in millimetres</title>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>
<g id="key" font-family="Arial"><rect x="${pad}" y="8" width="100" height="20" fill="none" stroke="#000" stroke-width=".4"/><text x="${pad + 2}" y="35" font-size="4">10 cm × 2 cm: measure this to check the print scale</text>${key}<text x="${pad + 130}" y="35" font-size="5">${esc(nestName(sets))} · Break Thy Rule · every size of each piece on one origin</text></g>
${layers}
<g id="marks" stroke="#000" stroke-width=".4">${marks}</g>
<g id="labels" font-family="Arial">${labels}</g>
</svg>
`;
}
/** DXF with a block for every piece in every size (named PIECE_SIZE, AAMA layers as in patternDxf), inserted on one origin per piece. */
export function nestDxf(F, sets) {
  const list = packed(nested(F, sets), 2400);
  return dxfFile(list.flatMap((it, k) => it.nest.map((z, j) => ({ it: { ...it, ...z, darts: [], pleats: [], size: z.size, label: it.label }, size: z.size, colour: NEST_ACI[j % NEST_ACI.length], name: dxfName(it.p, k) + '_' + z.size }))), sets[0].project, bounds(list), `${nestName(sets)} graded nest ${sets.map(s => s.size).join(' ')}`);
}
/** The nest as a PDF at 100%: plotter sheets by default. */
export const nestPdf = (F, sets, { paper = 'a0' } = {}) => patternPdf(F, { ...sets[0].project, name: nestName(sets) }, { size: `${sets[0].size} to ${sets.at(-1).size}`, paper, nest: nested(F, sets) });

// ---------------------------------------------------------------- PDF
const PT = 72 / 25.4;
export const PAPERS = { a4: { name: 'A4', w: 210, h: 297 }, letter: { name: 'US Letter', w: 215.9, h: 279.4 }, a0: { name: 'A0 plotter', w: 841, h: 1189 } };
// Text in the fonts' WinAnsi encoding: Latin-1 as it is (½ ² × · é…), dashes, quotes and the bullet at their own
// codes, written as octal escapes; anything else becomes a space.
const WIN = { 0x2013: 0x96, 0x2014: 0x97, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2026: 0x85, 0x20ac: 0x80 };
const pdfStr = t => '(' + [...String(t)].map(c => { const u = c.codePointAt(0); if (c === '\\' || c === '(' || c === ')') return '\\' + c; if (u >= 0x20 && u <= 0x7e) return c; const b = u >= 0xa0 && u <= 0xff ? u : WIN[u]; return b ? '\\' + b.toString(8).padStart(3, '0') : ' '; }).join('') + ')';
function buildPdf(pages) {
  const enc = new TextEncoder(), objs = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  const ids = pages.map((_, i) => 4 + i * 2);
  objs[2] = `<< /Type /Pages /Count ${pages.length} /Kids [${ids.map(i => i + ' 0 R').join(' ')}] >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  const mono = 4 + pages.length * 2; objs[mono] = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>';
  pages.forEach((pg, i) => {
    objs[ids[i]] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${(pg.w * PT).toFixed(2)} ${(pg.h * PT).toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 ${mono} 0 R >> >> /Contents ${ids[i] + 1} 0 R >>`;
    objs[ids[i] + 1] = `<< /Length ${enc.encode(pg.content).length} >>\nstream\n${pg.content}\nendstream`;
  });
  let out = '%PDF-1.4\n%âã\n', offs = [0];
  for (let i = 1; i < objs.length; i++) { offs[i] = enc.encode(out).length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xref = enc.encode(out).length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info << /Producer (Break Thy Rule Garment Lab) >> >>\nstartxref\n${xref}\n%%EOF`;
  return enc.encode(out);
}
/**
 * The pattern as a PDF at 100%: on A4 or US Letter, pieces are packed and the sheet is tiled into pages lettered A1, A2…
 * with a 10 mm margin, a trim box, half-diamond match marks on every shared edge and a cover page (test square, page
 * map, cutting list, how to tape it up); on 'a0', one plotter sheet per 1189 × 841 mm.
 */
export function patternPdf(F, project, { size = project.size || '', paper = 'a4', nest = null, sheets = [] } = {}) {
  const P = PAPERS[paper] || PAPERS.a4, margin = 10, pw = P.w - margin * 2, ph = P.h - margin * 2;
  const plotter = paper === 'a0';
  const sheetW = plotter ? P.h : P.w, sheetH = plotter ? P.w : P.h, tileW = sheetW - margin * 2, tileH = sheetH - margin * 2;
  // Symmetric pieces print as halves on the fold (as paper patterns do); the layout is packed for the fewest pages.
  const pieces = nest || placed(F, project, size).map(onFold);
  let list = null, b = null, cols = 1, rows = 1;
  for (const across of plotter ? [1] : [2, 3, 4, 5]) {
    const l = packed(pieces, across * tileW - 15), bb = bounds(l), c = Math.max(1, Math.ceil(bb.w / tileW)), r = Math.max(1, Math.ceil(bb.h / tileH));
    if (!list || c * r < cols * rows) { list = l; b = bb; cols = c; rows = r; }
  }
  const f = v => (v * PT).toFixed(2);
  const draw = (ox, oy) => {
    // Sheet millimetres → page points, with (ox, oy) the sheet coordinate at the page's lower-left printable corner.
    const X = x => f(x - ox + margin), Y = y => f(y - oy + margin);
    const path = pts => pts.map((q, i) => `${X(q.x)} ${Y(q.y)} ${i ? 'l' : 'm'}`).join(' ') + ' h';
    let c = '';
    for (const it of list) {
      if (it.nest) it.nest.forEach((z, k) => {
        const rgb = NEST_COLOURS[k % NEST_COLOURS.length].map(v => (v / 255).toFixed(3)).join(' '), q = nestTag(z.cut, k, it.nest.length);
        c += `${rgb} RG ${rgb} rg 0.6 w [${NEST_DASH[k % NEST_DASH.length]}] 0 d ${path(z.cut)} S BT /F1 7 Tf 1 0 0 1 ${X(q.x)} ${Y(q.y)} Tm ${pdfStr(z.size)} Tj ET `;
      });
      else {
        c += `0 0 0 RG 0.6 w [] 0 d ${path(it.cut)} S `;
        c += `0.35 0.35 0.35 RG 0.35 w [3 2] 0 d ${path(it.sew)} S `;
      }
      c += '[] 0 d 0 0 0 RG 0 0 0 rg 0.6 w ';
      for (const [a, e] of it.notches) c += `${X(a.x)} ${Y(a.y)} m ${X(e.x)} ${Y(e.y)} l S `;
      const g = it.grain, ah = 5, perp = { x: -g.dir.y, y: g.dir.x };
      c += `0.45 w ${X(g.a.x)} ${Y(g.a.y)} m ${X(g.b.x)} ${Y(g.b.y)} l S `;
      for (const [tip, s] of [[g.b, -1], [g.a, 1]]) c += `${X(tip.x)} ${Y(tip.y)} m ${X(tip.x + (g.dir.x * s * ah) + perp.x * 2)} ${Y(tip.y + g.dir.y * s * ah + perp.y * 2)} l ${X(tip.x + g.dir.x * s * ah - perp.x * 2)} ${Y(tip.y + g.dir.y * s * ah - perp.y * 2)} l h f `;
      if (it.crease) c += `0.4 w [8 3] 0 d ${X(it.crease[0].x)} ${Y(it.crease[0].y)} m ${X(it.crease[1].x)} ${Y(it.crease[1].y)} l S [] 0 d 0.6 w `;
      for (const d of it.darts) c += `${X(d.drill.x - 1.5)} ${Y(d.drill.y - 1.5)} ${f(3)} ${f(3)} re f `;
      for (const q of it.pleats) c += `0.4 w [3 1.5] 0 d ${X(q.fold[0].x)} ${Y(q.fold[0].y)} m ${X(q.fold[1].x)} ${Y(q.fold[1].y)} l S [] 0 d ${X(q.place[0].x)} ${Y(q.place[0].y)} m ${X(q.place[1].x)} ${Y(q.place[1].y)} l S 0.6 w `;
      if (it.fold) {
        // The fold: a heavy line with a bracketed arrow pointing at it and PLACE ON FOLD.
        const fx = it.fold.x, t = it.fold.top - 15, bo = it.fold.bottom + 15, ax = fx + 12;
        c += `1.6 w ${X(fx)} ${Y(it.fold.bottom)} m ${X(fx)} ${Y(it.fold.top)} l S 0.6 w ${X(ax)} ${Y(t)} m ${X(ax)} ${Y(bo)} l S ${X(ax)} ${Y(t)} m ${X(fx + 1)} ${Y(t)} l S ${X(ax)} ${Y(bo)} m ${X(fx + 1)} ${Y(bo)} l S `;
        c += `${X(fx + 1)} ${Y(t)} m ${X(fx + 5)} ${Y(t + 2)} l ${X(fx + 5)} ${Y(t - 2)} l h f ${X(fx + 1)} ${Y(bo)} m ${X(fx + 5)} ${Y(bo + 2)} l ${X(fx + 5)} ${Y(bo - 2)} l h f `;
        c += `BT /F1 8 Tf 0 1 -1 0 ${X(ax + 5)} ${Y((t + bo) / 2 - 15)} Tm (PLACE ON FOLD) Tj ET `;
      }
      c += 'BT /F1 9 Tf ' + it.label.map((t, k) => `1 0 0 1 ${X(g.centre.x + 6)} ${Y(g.centre.y - 4 - k * 5)} Tm ${k ? '/F1 6.5 Tf ' : ''}${pdfStr(t)} Tj`).join(' ') + ' ET ';
    }
    return c;
  };
  const pages = [];
  // Cover: test squares, page map, cutting list.
  const cut = list.map(it => `${it.p.name}: ${cutText(it.p, it.fold).toLowerCase()}`);
  let cover = `BT /F1 16 Tf ${f(margin)} ${f(P.h - margin - 8)} Td ${pdfStr((project.name || 'Garment') + ' - Break Thy Rule pattern')} Tj ET `;
  cover += `BT /F1 9 Tf ${f(margin)} ${f(P.h - margin - 16)} Td ${pdfStr(`Size ${size || 'base'} | ${project.fabric?.name || ''} | ${plotter ? '1 plotter sheet' : `${cols * rows} pages, ${cols} across x ${rows} down`} | print at 100% (actual size), no scaling`)} Tj ET `;
  const sx = margin, sy = P.h - margin - 70;
  cover += `0 0 0 RG 0.6 w ${f(sx)} ${f(sy)} ${f(100)} ${f(40)} re S ${f(sx + 50)} ${f(sy)} m ${f(sx + 50)} ${f(sy + 40)} l S ${f(sx + 110)} ${f(sy)} ${f(101.6)} ${f(25.4)} re S `;
  cover += `BT /F1 8 Tf ${f(sx)} ${f(sy - 5)} Td (Test square: 10 cm x 4 cm) Tj ET BT /F1 8 Tf ${f(sx + 110)} ${f(sy - 5)} Td (4 in x 1 in) Tj ET `;
  if (!plotter) {
    const mapW = Math.min(P.w - margin * 2, 150), k = mapW / (cols * tileW), mx = margin, my = sy - 25 - rows * tileH * k;
    for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) cover += `0.6 0.6 0.6 RG 0.4 w ${f(mx + cI * tileW * k)} ${f(my + (rows - 1 - r) * tileH * k)} ${f(tileW * k)} ${f(tileH * k)} re S BT /F1 7 Tf ${f(mx + cI * tileW * k + 2)} ${f(my + (rows - 1 - r) * tileH * k + 2)} Td ${pdfStr(String.fromCharCode(65 + r) + (cI + 1))} Tj ET `;
    for (const it of list) cover += `0 0 0 RG 0.3 w ${it.cut.map((q, i) => `${f(mx + (q.x - b.x0) * k)} ${f(my + (q.y - b.y0) * k)} ${i ? 'l' : 'm'}`).join(' ')} h S `;
    let ty = Math.min(my - 10, sy - 25);
    const how = ['How to put it together:', '1. Print every page at 100% / actual size. Check the test square measures 10 cm.', '2. Trim each page along its grey box on the right and top edges.', '3. Lay the pages out by their letters (rows) and numbers (columns); match the half-diamonds and tape.', '4. Cut on the solid line. The dashed line is where you sew; ticks are notches to match.'];
    if (ty < 80) { pages.push({ w: P.w, h: P.h, content: cover }); cover = ''; ty = P.h - margin - 10; }
    for (const t of [...how, '', 'Cutting list:', ...cut]) { cover += `BT /F1 8 Tf ${f(margin)} ${f(ty)} Td ${pdfStr(t)} Tj ET `; ty -= 5; if (ty < margin) break; }
  } else { let ty = sy - 20; for (const t of ['Cutting list:', ...cut]) { cover += `BT /F1 8 Tf ${f(margin)} ${f(ty)} Td ${pdfStr(t)} Tj ET `; ty -= 5; } }
  pages.push({ w: P.w, h: P.h, content: cover });
  // The sampler's pages (spec, construction): monospaced, wrapped to the page, as many pages as they need.
  for (const sh of sheets) {
    const per = Math.floor((P.w - margin * 2) / (8 * .6 / PT)), wrap = t => { const out = []; let rest = String(t); const lead = rest.match(/^\s*(- )?/)[0].replace('- ', '  '); while (rest.length > per) { let k = rest.lastIndexOf(' ', per); if (k < per * .5) k = per; out.push(rest.slice(0, k)); rest = lead + rest.slice(k).trimStart(); } out.push(rest); return out; };
    let c = '', y = P.h - margin - 8;
    const head = t => { c += `BT /F1 14 Tf ${f(margin)} ${f(y)} Td ${pdfStr(t)} Tj ET `; y -= 10; };
    head(`${project.name || 'Garment'}: ${sh.title}`);
    for (const line of sh.lines.flatMap(wrap)) {
      if (y < margin + 5) { pages.push({ w: P.w, h: P.h, content: c }); c = ''; y = P.h - margin - 8; head(`${sh.title} (continued)`); }
      c += `BT /F2 8 Tf ${f(margin)} ${f(y)} Td ${pdfStr(line)} Tj ET `; y -= 4.2;
    }
    pages.push({ w: P.w, h: P.h, content: c });
  }
  for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
    const ox = b.x0 + cI * tileW, oy = b.y1 - (r + 1) * tileH, tag = String.fromCharCode(65 + r) + (cI + 1);
    let c = `q ${f(margin)} ${f(margin)} ${f(tileW)} ${f(tileH)} re W n ${draw(ox, oy)} Q `;
    // Trim box, page letter and half-diamond match marks on edges shared with a neighbour.
    c += `0.6 0.6 0.6 RG 0.4 w ${f(margin)} ${f(margin)} ${f(tileW)} ${f(tileH)} re S `;
    const dia = (x, y, dx, dy) => `${f(x - dy * 5)} ${f(y - dx * 5)} m ${f(x + dx * 5)} ${f(y + dy * 5)} l ${f(x + dy * 5)} ${f(y + dx * 5)} l h S `;
    c += '0.3 0.3 0.3 RG 0.5 w ';
    if (cI < cols - 1) c += dia(margin + tileW, margin + tileH / 2, -1, 0); if (cI > 0) c += dia(margin, margin + tileH / 2, 1, 0);
    if (r > 0) c += dia(margin + tileW / 2, margin + tileH, 0, -1); if (r < rows - 1) c += dia(margin + tileW / 2, margin, 0, 1);
    c += `BT /F1 14 Tf ${f(margin + 3)} ${f(margin + tileH - 8)} Td ${pdfStr(tag)} Tj ET BT /F1 6 Tf ${f(margin + 3)} ${f(margin / 2)} Td ${pdfStr(`${project.name || 'Garment'} | page ${tag} of ${String.fromCharCode(64 + rows)}${cols} | 100% scale`)} Tj ET `;
    pages.push({ w: sheetW, h: sheetH, content: c });
  }
  return buildPdf(pages);
}
