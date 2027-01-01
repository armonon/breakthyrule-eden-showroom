// The Garment Lab · the starting blocks of Pattern, drafted from body measurements.
// Pure: no page, no three.js, no engine, so the browser, Node tests and the export all draft the same thing. A block is
// drafted afresh for every size or body (never scaled from another), and comes back in Form's project format:
// millimetres, y up, pieces run counterclockwise, `curves` are cubics on an edge, and the length axis is Form's (y = 0
// at half the body's height, the high point of the shoulder at 30% of the height above it).
//
// Beyond Form's own fields a piece may carry
//   part       what it is ('front', 'sleeve', 'neckband'…): lab-launch.mjs places it on the body by this;
//   foldEdge   the edge that lies on a fold: the piece is drawn once and cut double (ribs, cuffs, waistbands);
//   applied    a patch sewn on top of other pieces (pockets, flaps): { lift, hosts: [{ pieceId, ox, oy, sx, from, to, edge }] }: its
//              point (x, y) lies on the host at (ox + sx·x, oy + y); with `edge`, x is counted from the host's right (1) or left (-1) side.
//              Role 'facing', so it is cut but not simulated: lab-patches.mjs lays it on its panel in the 3D view;
// a seam may carry `stated`, the length ratio it is drafted with (a rib is cut shorter than the edge it joins).
// The project itself carries `draft` { block, size, options, body, sign }: enough to draft it again for another size.
import { SHAKA_CHARTS, GARMENT_CHART_IDS } from '../labkit/sizing.mjs';

export const BLOCKS = Object.freeze([
  { id: 'tshirt', label: 'T-shirt', kind: 'tshirt' }, { id: 'hoodie', label: 'Hoodie', kind: 'hoodie' }, { id: 'crewneck', label: 'Crewneck', kind: 'hoodie' },
  { id: 'cargo', label: 'Cargo', kind: 'trousers' }, { id: 'trousers', label: 'Trousers', kind: 'trousers' }, { id: 'shorts', label: 'Shorts', kind: 'shorts' },
  { id: 'skirt', label: 'Skirt', kind: 'skirt' }, { id: 'dress', label: 'Dress', kind: 'dress' }]);
export const BLOCK_SIZES = Object.freeze(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
const blockOf = id => BLOCKS.find(b => b.id === id);
export const isBlock = id => !!blockOf(id);

// ---------------------------------------------------------------- the grade table
// The body each size is cut for, in millimetres. XS to XL are Form's own size bodies (the same figures its avatars
// use); XXL carries the grade on. The differences between columns are the grade rules.
const GRADE = {
  height: [1580, 1640, 1700, 1750, 1780, 1800], bust: [800, 860, 920, 1010, 1120, 1230], waist: [620, 680, 760, 860, 980, 1100], hip: [860, 920, 990, 1070, 1180, 1290],
  neck: [330, 350, 370, 390, 420, 450], shoulder: [370, 390, 410, 435, 465, 495], armLength: [570, 590, 610, 625, 640, 650], inseam: [730, 760, 790, 810, 825, 835]
};
export const GRADE_RULES = Object.freeze(Object.fromEntries(Object.entries(GRADE).map(([k, v]) => [k, Object.freeze(v.slice(1).map((x, i) => x - v[i]))])));
export function bodyOfSize(size) { const i = BLOCK_SIZES.indexOf(size); if (i < 0) throw new Error('Unknown size ' + size); return Object.fromEntries(Object.entries(GRADE).map(([k, v]) => [k, v[i]])); }
/** Where a measurement falls among the sizes: 0 is XS, 2 is M, 2.5 halfway to L. */
const place = (key, mm) => { const v = GRADE[key], n = v.length; let i = 0; while (i < n - 2 && mm > v[i + 1]) i++; return clamp(i + (mm - v[i]) / (v[i + 1] - v[i]), -1, n); };
const at = (v, s) => { const i = clamp(Math.floor(s), 0, v.length - 2); return v[i] + (v[i + 1] - v[i]) * (s - i); };
// Trousers go by the hips, unless the waist is more than the elastic gives (about a seventh).
export const nearestBlockSize = (body, id) => BLOCK_SIZES[clamp(Math.round(LEGS.has(id) ? Math.max(place('hip', body.hip), body.waist ? place('waist', body.waist / 1.14) : -1) : place('bust', body.bust)), 0, 5)];
const LEGS = new Set(['cargo', 'trousers', 'shorts', 'skirt']);
// The store's published size charts (labkit/sizing.mjs), S to XXL in inches laid flat; XS is one step below S.
function chart(garment, label) {
  const c = SHAKA_CHARTS.find(x => x.id === GARMENT_CHART_IDS[garment][0]), v = c.rows.find(r => r.label === label).values.map(x => +x * 25.4);
  return [2 * v[0] - v[1], ...v];
}
const CHARTS = { tshirt: { chest: chart('tee', 'Chest'), length: chart('tee', 'Length') }, hoodie: { chest: chart('hoodie', 'Chest'), length: chart('hoodie', 'Length') },
  crewneck: { chest: chart('crewneck', 'Chest'), length: chart('crewneck', 'Length') }, legs: { waist: chart('sweatpants', 'Waist'), opening: chart('sweatpants', 'Leg Opening') },
  shorts: { waist: chart('shorts', 'Waist'), outseam: chart('shorts', 'Outseam') } };

/** What the drafts need beyond the eight body measurements, worked out from them unless given. */
export function fullBody(b) {
  const h = b.height || 1700, bust = b.bust || 920, hip = b.hip || 990;
  return { height: h, bust, waist: b.waist || 760, hip, neck: b.neck || 370, shoulder: b.shoulder || 410, armLength: b.armLength || 610, inseam: b.inseam || h * .465,
    bicep: b.bicep || bust * .32, wrist: b.wrist || 95 + bust * .075, thigh: b.thigh || hip * .58 };
}

// ---------------------------------------------------------------- geometry
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), r1 = v => Math.round(v * 10) / 10 || 0, pt = (x, y) => ({ x: r1(x), y: r1(y) });
const bez = (a, c1, c2, b, t) => { const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: w[0] * a.x + w[1] * c1.x + w[2] * c2.x + w[3] * b.x, y: w[0] * a.y + w[1] * c1.y + w[2] * c2.y + w[3] * b.y }; };
const curveLength = (a, c1, c2, b, n = 64) => { let L = 0, q = a; for (let i = 1; i <= n; i++) { const r = bez(a, c1, c2, b, i / n); L += Math.hypot(r.x - q.x, r.y - q.y); q = r; } return L; };
const curveOf = (p, e) => (p.curves || []).find(c => c.edgeIndex === e);
/** Points along edge `e` of a piece (a straight edge gives its two ends). */
export function edgePoints(p, e, n = 32) { const a = p.points[e], b = p.points[(e + 1) % p.points.length], c = curveOf(p, e); return c ? Array.from({ length: n + 1 }, (_, i) => bez(a, c.c1, c.c2, b, i / n)) : [a, b]; }
/**
 * A flared skirt or peplum panel cut as a sector of a ring, as the trade cuts circle skirts: the waist and the hem are
 * arcs about one centre and the sides run straight out from it, so the flare falls evenly all round instead of at the
 * side seams. `base` is the panel as first cut (its waist edge gives the length sewn to the bodice or band), `cut` one
 * of { hem: × the base's hem } or { hemOfTop: × the waist, length: mm }. Never narrower than the base at the hip. Null when
 * it would hardly flare (a straight panel serves). Returns { points, edgeNames, curves }: waist right, hem right, hem
 * left, waist left, as the bank's skirts are.
 */
export function sectorSkirt(base, cut) {
  const n = base.points.length, w = base.edgeNames.findIndex(m => /^waist(-join|-seam)?$/.test(m)), h = base.edgeNames.indexOf('hem'); if (w < 0 || h < 0) return null;
  const lenOf = e => { const q = edgePoints(base, e); let l = 0; for (let i = 1; i < q.length; i++) l += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y); return l; };
  const Wt = lenOf(w), wMid = Math.min(...edgePoints(base, w).map(q => q.y)), hemY = Math.min(...base.points.map(q => q.y)), L = cut.length || (wMid - hemY);
  if (!(Wt > 10 && L > 20)) return null;
  const Wh = cut.hemOfTop ? Wt * cut.hemOfTop : lenOf(h) * (cut.hem || 1);
  // Wide enough at every depth for what the base covered there (the hip), with a little to spare.
  let theta = (Wh - Wt) / L;
  for (let e = 0; e < n; e++) for (const q of edgePoints(base, e, 8)) { const d = wMid - q.y; if (d > 20 && d <= L) theta = Math.max(theta, (Math.abs(q.x) * 2 * 1.03 - Wt) / d); }
  theta = Math.min(theta, 2.6); if (theta < .12) return null;
  const r = Wt / theta, cy = wMid + r, R = r + L, at = (rho, f) => ({ x: rho * Math.sin(f), y: cy - rho * Math.cos(f) });
  const arc = (rho, f0, f1) => { const k = 4 / 3 * Math.tan((f1 - f0) / 4), a = at(rho, f0), b = at(rho, f1); return { c1: { x: a.x + k * rho * Math.cos(f0), y: a.y + k * rho * Math.sin(f0) }, c2: { x: b.x - k * rho * Math.cos(f1), y: b.y - k * rho * Math.sin(f1) } }; };
  const t = theta / 2, r1 = v => Math.round(v * 10) / 10, rp = q => ({ x: r1(q.x), y: r1(q.y) }), rc = c => ({ c1: rp(c.c1), c2: rp(c.c2) });
  return { points: [at(r, -t), at(R, -t), at(R, t), at(r, t)].map(rp), edgeNames: ['right-side', 'hem', 'left-side', base.edgeNames[w]], curves: [{ edgeIndex: 1, ...rc(arc(R, -t, t)) }, { edgeIndex: 3, ...rc(arc(r, t, -t)) }] };
}
export function edgeLen(p, e) { const a = p.points[e], b = p.points[(e + 1) % p.points.length], c = curveOf(p, e); return c ? curveLength(a, c.c1, c.c2, b) : Math.hypot(b.x - a.x, b.y - a.y); }
const lenOf = (p, name) => p.edgeNames.reduce((t, n, i) => n === name ? t + edgeLen(p, i) : t, 0);
/** v so that f(v) = want, f rising between lo and hi. */
const solve = (f, want, lo, hi) => { for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; f(m) < want ? lo = m : hi = m; } return (lo + hi) / 2; };
/** Draws an outline edge by edge; the last edge ends on the first point. */
function outline(x, y) {
  const points = [pt(x, y)], edgeNames = [], curves = [];
  const add = (name, q) => { edgeNames.push(name); points.push(pt(q.x, q.y)); return o; };
  const o = { line: (name, q) => add(name, q), curve(name, c1, c2, q) { curves.push({ edgeIndex: edgeNames.length, c1: pt(c1.x, c1.y), c2: pt(c2.x, c2.y) }); return add(name, q); }, done: () => { points.pop(); return { points, edgeNames, ...(curves.length ? { curves } : {}) }; } };
  return o;
}
/** The outline seen in a mirror (x turned round), still counterclockwise; `rename` swaps names that say a side. */
function mirrored(o, rename = n => n) {
  const n = o.points.length, points = o.points.map(q => ({ x: r1(-q.x), y: q.y })).reverse(), edgeNames = Array.from({ length: n }, (_, i) => rename(o.edgeNames[(2 * n - 2 - i) % n]));
  const flip = e => (2 * n - 2 - e) % n, m = q => ({ x: r1(-q.x), y: q.y });
  return { points, edgeNames, ...(o.curves ? { curves: o.curves.map(c => ({ edgeIndex: flip(c.edgeIndex), c1: m(c.c2), c2: m(c.c1) })).sort((a, b) => a.edgeIndex - b.edgeIndex) } : {}) };
}

// ---------------------------------------------------------------- building a project
function sheet(id, spec) {
  const pieces = [], seams = [], byName = name => pieces.find(p => p.name === name);
  return { pieces, seams,
    piece(name, part, role, region, side, shape, extra = {}) {
      const p = { id: `${id}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`, name, role, part, ...shape, grainAngle: 0, seamAllowance: 10, cutQuantity: 1, mirror: false, rotation: 0, position: { x: 0, y: 0 },
        stockPlacement: { region, ...(region === 'torso' ? {} : { side: side || 1 }) }, ...extra };
      pieces.push(p); return p;
    },
    /** Sews edge `ea` of piece a to edge `eb` of piece b. `stated`: the ratio b is drafted at (1: they walk). */
    sew(a, ea, b, eb, name, { stated = 1, more = {} } = {}) {
      const A = byName(a), B = byName(b), i = typeof ea === 'number' ? ea : A.edgeNames.indexOf(ea), j = typeof eb === 'number' ? eb : B.edgeNames.indexOf(eb);
      if (i < 0 || j < 0) throw new Error(`${id}: no edge for ${name}`);
      seams.push({ id: `${id}-seam-${seams.length + 1}`, name, a: { pieceId: A.id, edgeIndex: i }, b: { pieceId: B.id, edgeIndex: j }, type: 'plain', easeRatio: edgeLen(B, j) / edgeLen(A, i), enabled: true, ...(stated !== 1 ? { stated } : {}), ...more });
    },
    /** A notch `mm` along edge `name`, measured from its lower end. */
    notch(p, name, mm, label = '', double = false) {
      const e = typeof name === 'number' ? name : p.edgeNames.indexOf(name), L = edgeLen(p, e), up = p.points[e].y <= p.points[(e + 1) % p.points.length].y;
      for (const d of double ? [mm - 5, mm + 5] : [mm]) { const f = clamp(d / L, .02, .98); (p.notches ||= []).push({ id: `${p.id}-n${(p.notches?.length || 0) + 1}`, edgeIndex: e, fraction: Math.round((up ? f : 1 - f) * 1e4) / 1e4, depth: 6, label }); }
    },
    /** Lays the pieces out on the table in rows. */
    layout(rows) {
      let y = 0;
      for (const row of rows) {
        const list = row.map(byName).filter(Boolean); if (!list.length) continue;
        const box = list.map(p => { const q = p.points.flatMap((_, e) => edgePoints(p, e, 8)), xs = q.map(v => v.x), ys = q.map(v => v.y); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
        const total = box.reduce((t, b) => t + b.x1 - b.x0, 0) + 90 * (list.length - 1), tall = Math.max(...box.map(b => b.y1 - b.y0)); let x = -total / 2;
        list.forEach((p, i) => { p.position = { x: Math.round(x - box[i].x0), y: Math.round(y - box[i].y1) }; x += box[i].x1 - box[i].x0 + 90; });
        y -= tall + 100;
      }
    } };
}
/**
 * A folded band (rib, cuff, waistband): `segs` are its joining edges in order, seen from outside, left to right. `up`:
 * it stands on the edge it joins (neck, waist); otherwise it hangs from it (hem, wrist). Drawn to the fold: cut double.
 */
function band(segs, height, up, foldName = 'Fold') {
  const total = segs.reduce((t, s) => t + s.len, 0), x0 = -total / 2, join = up ? 0 : height, fold = up ? height : 0;
  const o = up ? outline(x0, join) : outline(-x0, join); let x = up ? x0 : -x0;
  for (const s of up ? segs : segs.slice().reverse()) { x += up ? s.len : -s.len; o.line(s.name, { x, y: join }); }
  o.line('Band end', { x, y: fold }).line(foldName, { x: -x, y: fold }).line('Band end', { x: up ? x0 : -x0, y: join });
  return { ...o.done(), foldEdge: segs.length + 1 };
}
const endSeam = (S, name) => { const p = S.pieces.find(x => x.name === name), e = p.edgeNames.flatMap((n, i) => n === 'Band end' ? [i] : []); S.sew(name, e[0], name, e[1], `${name} ends`, { more: { kind: 'join' } }); };

// ---------------------------------------------------------------- tops
const FIT = { tshirt: { slim: -22, regular: 0, relaxed: 25 }, crewneck: { slim: -40, regular: 0, relaxed: 25 }, hoodie: { slim: -40, regular: 0, relaxed: 25 }, dress: { slim: -12, regular: 0, relaxed: 25 } };
const RIB = { neck: .86, hem: .86, cuff: .8 };
/** The measurements a top is cut to: finished chest (flat) and length from the store's chart, the rest from the body. */
function topSpec(id, b, o) {
  const s = place('bust', b.bust), c = CHARTS[id], knit = id === 'hoodie' || id === 'crewneck';
  let chest = id === 'dress' ? b.bust / 2 + 40 : at(c.chest, s); chest = Math.max(chest + FIT[id][o.fit], b.bust / 2 + (id === 'dress' ? 25 : 30)) + o.width;
  const w = chest / 2, spare = w - b.bust / 4, top = b.height * .3;
  // Cut to a body: the chart's length, in proportion to the height, and never past just below the crotch. A standard size keeps the chart's own.
  const torso = b.torso || top + b.height / 2 - b.inseam;
  let length = id === 'dress' ? top + b.height * .26 : at(c.length, s); if (o.made && id !== 'dress') length = Math.min(length * b.height / at(GRADE.height, clamp(s, 0, 5)), torso + (knit ? 25 : 15)); length += o.length;
  const nw = b.neck * .2 + (id === 'hoodie' ? 14 : id === 'dress' ? 20 : 12), drop = clamp(spare * .55 + 10, 0, 90) + o.drop, sh = clamp(b.shoulder / 2 + drop, nw + 60, w - 6);
  const slope = .32, depth = b.bust * .175 + (knit ? 98 : 88) + spare * .3;
  return { id, b, knit, chest, w, top, length, nw, sh, slope, depth, drop: sh - b.shoulder / 2, front: b.neck * .2 + (id === 'hoodie' ? 18 : 24) + o.neck, back: 20 + b.neck * .012, neckRib: id === 'tshirt' ? 20 : 25, hemRib: knit && !o.plainHem ? 65 : 0, cuffRib: knit ? 65 : 0, o };
}
/** Front or back of a top. The front armhole is scooped deeper than the back, both square to the shoulder and to the side. */
function torso(t, which) {
  const front = which === 'front', { w, top, nw, sh, slope, depth } = t, k = Math.hypot(1, slope), px = -slope / k, py = -1 / k; // into the piece, square to the shoulder
  const N = { x: nw, y: top }, S = { x: sh, y: top - (sh - nw) * slope }, U = { x: w, y: top - depth }, D = S.y - U.y, hemY = top - t.length + t.hemRib, dip = front ? t.front : t.back;
  const a1 = D * .5, scoop = (w - sh) + (front ? 34 : 18), A1 = { x: S.x + px * a1 - (front ? 11 : 0), y: S.y + py * a1 }, A2 = { x: U.x - scoop, y: U.y };
  const n1 = front ? dip * .55 : dip * .35, B1 = { x: N.x + px * n1, y: N.y + py * n1 }, B2 = { x: nw * (front ? .56 : .6), y: top - dip }, m = q => ({ x: -q.x, y: q.y });
  const attach = side => `attach-${side}-${which}`, neck = side => t.id === 'hoodie' ? `attach-hood-${side}-${which}` : `neck-${side}`;
  const o = outline(-nw, top).line('shoulder-right', m(S)).curve(attach('right'), m(A1), m(A2), m(U));
  if (t.id === 'dress') { // shaped at the waist, then out over the hip to the hem
    const waistY = t.b.height * .115, W = { x: Math.max(t.b.waist / 4 + 24, w - 24), y: waistY }, H = { x: Math.max(t.b.hip / 4 + 24, w), y: t.b.height * .01 }, E = { x: H.x + 95, y: hemY + 10 };
    const pull = (H.y - E.y) * .4, d1 = U.y - W.y, d2 = W.y - H.y, U1 = { x: U.x - 9, y: U.y - d1 * .3 }, W1 = { x: W.x, y: W.y + d1 * .4 }, W2 = { x: W.x, y: W.y - d2 * .4 }, H1 = { x: H.x - 5, y: H.y + d2 * .4 }, H2 = { x: H.x + 12, y: H.y - pull }, E1 = { x: E.x - 30, y: E.y + pull };
    o.curve('right-side-upper', m(U1), m(W1), m(W)).curve('right-side-middle', m(W2), m(H1), m(H)).curve('right-side-lower', m(H2), m(E1), m(E))
      .curve('hem', { x: -E.x * .5, y: hemY - 3 }, { x: E.x * .5, y: hemY - 3 }, E)
      .curve('left-side-lower', E1, H2, H).curve('left-side-middle', H1, W2, W).curve('left-side-upper', W1, U1, U);
  } else {
    // Straight and boxy; a ribbed body narrows a little into its band. Cut to somebody whose hips need more room, it widens to them.
    const e = Math.max(w - (t.hemRib ? 10 : 2), Math.min(w + 45, t.b.hip / 4 + (t.o.fit === 'slim' ? 20 : 30)));
    o.line('right-side', { x: -e, y: hemY }).line(t.hemRib ? 'band-join' : 'hem', { x: e, y: hemY }).line('left-side', U);
  }
  return o.curve(attach('left'), A2, A1, S).line('shoulder-left', N).curve(neck('left'), B1, B2, { x: 0, y: top - dip }).curve(neck('right'), m(B2), m(B1), m(N)).done();
}
/** A set-in sleeve whose cap is drawn to the armhole it goes into: each half as long as its armhole plus the ease. */
function sleeve(t, frontHole, backHole, D) {
  const { b, o } = t, ease = t.knit ? 1.01 : 1.012, ch = D * clamp(.62 - Math.max(0, t.drop) * .0036, .3, .64);
  const half = (len, c1, c2) => solve(v => curveLength({ x: 0, y: ch }, { x: v * c1, y: ch }, { x: v * c2, y: 0 }, { x: v, y: 0 }), len * ease, 40, 420);
  const F1 = .5, F2 = .56, K1 = .47, K2 = .46, f = half(frontHole, F1, F2), k = half(backHole, K1, K2), shift = (k - f) / 2, bicep = f + k;
  // Length from the crown, so the sleeve ends at the wrist (or a third of the way down) whatever the shoulder drop.
  const long = b.armLength + b.shoulder / 2 + (t.knit ? 34 : 0) - t.sh, short = b.armLength * .42 + b.shoulder / 2 - t.sh * .96, cuff = b.wrist * 1.32;
  const length = Math.max(ch + 50, (t.knit ? long - t.cuffRib : short) + o.sleeve), hw = t.knit ? Math.min(cuff / RIB.cuff / 2, bicep / 2 - 8) : bicep * .455, y = ch - length;
  const L = outline(0, ch).curve('attach-left-front', { x: -f * F1, y: ch }, { x: -f * F2, y: 0 }, { x: -f, y: 0 }).line('under-left', { x: shift - hw, y }).line(t.cuffRib ? 'rib-join' : 'hem', { x: shift + hw, y }).line('under-left', { x: k, y: 0 }).curve('attach-left-back', { x: k * K2, y: 0 }, { x: k * K1, y: ch }, { x: 0, y: ch }).done();
  return { left: L, right: mirrored(L, n => n.replace('left', 'right')), hw, length, bicep, cap: ch };
}
function hood(t, frontNeck, backNeck) {
  // One side of a two-piece hood: the neck edge dips to the front, the back seam bulges over the head and runs into the crown.
  const { b } = t, H = b.height * .205 + b.neck * .05, dipF = 34, rise = 16;
  const fx = solve(x => curveLength({ x: -x, y: -dipF }, { x: -x * .6, y: -dipF }, { x: -x * .3, y: -4 }, { x: 0, y: 0 }), frontNeck, 20, 400), kx = solve(x => curveLength({ x: 0, y: 0 }, { x: x * .3, y: 3 }, { x: x * .65, y: rise }, { x, y: rise }), backNeck, 20, 400);
  const back = { x: Math.max(kx + 46, b.neck * .36), y: H * .56 }, K = { x: back.x * .52, y: H - 6 }, T = { x: -fx - 6, y: H - 26 };
  const R = 'attach-hood-left-';
  const o = outline(T.x, T.y).curve('opening', { x: T.x - 6, y: T.y - H * .35 }, { x: -fx - 8, y: H * .22 }, { x: -fx, y: -dipF }).curve(R + 'front', { x: -fx * .6, y: -dipF }, { x: -fx * .3, y: -4 }, { x: 0, y: 0 }).curve(R + 'back', { x: kx * .3, y: 3 }, { x: kx * .65, y: rise }, { x: kx, y: rise })
    .curve('hood-back', { x: kx + 10, y: rise + H * .16 }, { x: back.x, y: back.y - H * .2 }, back).curve('hood-crown-back', { x: back.x, y: back.y + H * .22 }, { x: K.x + H * .2, y: K.y + 4 }, K).curve('hood-crown', { x: K.x - H * .22, y: K.y - 4 }, { x: T.x + H * .16, y: T.y + 14 }, T).done();
  return { left: o, right: mirrored(o, n => n.replace('left', 'right')) };
}
function draftTop(id, b, o) {
  const t = topSpec(id, b, o), S = sheet(id), front = S.piece('Front', 'front', 'front', 'torso', 0, torso(t, 'front')), back = S.piece('Back', 'back', 'back', 'torso', 0, torso(t, 'back'));
  const fh = lenOf(front, 'attach-left-front'), bh = lenOf(back, 'attach-left-back'), D = t.depth - (t.sh - t.nw) * t.slope, sl = sleeve(t, fh, bh, D);
  for (const side of ['left', 'right']) {
    const Side = side[0].toUpperCase() + side.slice(1), sg = side === 'left' ? 1 : -1, p = S.piece(`${Side} sleeve`, 'sleeve', 'free', 'sleeve', sg, sl[side]);
    // One notch in front, two behind, the same distance up from the underarm on the sleeve and on the body.
    S.notch(front, `attach-${side}-front`, fh * .42, 'Front'); S.notch(p, `attach-${side}-front`, fh * .42 * 1.004, 'Front');
    S.notch(back, `attach-${side}-back`, bh * .45, 'Back', true); S.notch(p, `attach-${side}-back`, bh * .45 * 1.004, 'Back', true);
  }
  for (const side of ['right', 'left']) S.sew('Front', `shoulder-${side}`, 'Back', `shoulder-${side}`, `${side} shoulder`);
  for (const side of ['right', 'left']) for (const e of id === 'dress' ? ['upper', 'middle', 'lower'].map(x => `${side}-side-${x}`) : [`${side}-side`]) S.sew('Front', e, 'Back', e, `${side} side`);
  for (const [side, Side] of [['left', 'Left'], ['right', 'Right']]) {
    const name = `${Side} sleeve`, p = S.pieces.find(x => x.name === name), under = p.edgeNames.flatMap((n, i) => n === `under-${side}` ? [i] : []);
    S.sew('Front', `attach-${side}-front`, name, `attach-${side}-front`, `${side} armhole, front`); S.sew('Back', `attach-${side}-back`, name, `attach-${side}-back`, `${side} armhole, back`);
    S.sew(name, under[0], name, under[1], `${side} underarm`, { more: { kind: 'join' } });
    if (t.cuffRib) {
      const cuff = `${Side} cuff`; S.piece(cuff, 'cuff', 'free', 'sleeve', side === 'left' ? 1 : -1, band([{ name: 'rib-join', len: sl.hw * 2 * RIB.cuff }], t.cuffRib, false));
      S.sew(name, 'rib-join', cuff, 'rib-join', `${side} cuff`, { stated: RIB.cuff }); endSeam(S, cuff);
    }
  }
  if (t.hemRib) {
    const len = lenOf(front, 'band-join') * RIB.hem; S.piece('Hem band', 'hemband', 'free', 'torso', 0, band([{ name: 'band-join-back', len }, { name: 'band-join-front', len }], t.hemRib, false));
    S.sew('Front', 'band-join', 'Hem band', 'band-join-front', 'hem band, front', { stated: RIB.hem }); S.sew('Back', 'band-join', 'Hem band', 'band-join-back', 'hem band, back', { stated: RIB.hem }); endSeam(S, 'Hem band');
  }
  if (id === 'hoodie') {
    const hd = hood(t, lenOf(front, 'attach-hood-left-front'), lenOf(back, 'attach-hood-left-back'));
    S.piece('Left hood', 'hood', 'free', 'hood', 1, hd.left); S.piece('Right hood', 'hood', 'free', 'hood', -1, hd.right);
    for (const e of ['hood-back', 'hood-crown-back', 'hood-crown']) S.sew('Left hood', e, 'Right hood', e, 'hood centre');
    for (const [side, Side] of [['left', 'Left'], ['right', 'Right']]) for (const [part, name] of [['front', 'Front'], ['back', 'Back']]) S.sew(name, `attach-hood-${side}-${part}`, `${Side} hood`, `attach-hood-${side}-${part}`, `hood to neck, ${side} ${part}`);
    // Kangaroo pocket: sewn on at the top and the short sides, its foot caught in the hem band, slanted openings.
    const W = clamp(t.chest * .29, 160, 215), hp = clamp(t.length * .29, 175, 215), side = 62, topW = W * .66, y0 = Math.min(...front.points.map(q => q.y));
    S.piece('Kangaroo pocket', 'pocket', 'facing', 'torso', 0, outline(-W, 0).line('Pocket foot', { x: W, y: 0 }).line('Pocket side', { x: W, y: side }).curve('Pocket opening', { x: W * .93, y: side + (hp - side) * .4 }, { x: topW + (W - topW) * .3, y: hp - (hp - side) * .25 }, { x: topW, y: hp }).line('Pocket top', { x: -topW, y: hp }).curve('Pocket opening', { x: -topW - (W - topW) * .3, y: hp - (hp - side) * .25 }, { x: -W * .93, y: side + (hp - side) * .4 }, { x: -W, y: side }).line('Pocket side', { x: -W, y: 0 }).done(),
      { edgeAllowance: [10, 10, 25, 10, 25, 10], applied: { lift: 7, hosts: [{ pieceId: front.id, ox: 0, oy: r1(y0 + 1), sx: 1, from: -9999, to: 9999 }] } });
  } else if (id !== 'dress') {
    const f = lenOf(front, 'neck-left') * RIB.neck, k = lenOf(back, 'neck-left') * RIB.neck;
    S.piece('Neck rib', 'neckband', 'free', 'torso', 0, band([{ name: 'rib-join-back-left', len: k }, { name: 'rib-join-back-right', len: k }, { name: 'rib-join-front-right', len: f }, { name: 'rib-join-front-left', len: f }], t.neckRib, true));
    for (const side of ['left', 'right']) { S.sew('Front', `neck-${side}`, 'Neck rib', `rib-join-front-${side}`, `neck rib, ${side} front`, { stated: RIB.neck }); S.sew('Back', `neck-${side}`, 'Neck rib', `rib-join-back-${side}`, `neck rib, ${side} back`, { stated: RIB.neck }); }
    endSeam(S, 'Neck rib');
  }
  S.layout([['Front', 'Back'], ['Left sleeve', 'Right sleeve'], ['Left hood', 'Right hood', 'Kangaroo pocket'], ['Left cuff', 'Right cuff'], ['Neck rib'], ['Hem band']]);
  return S;
}

// ---------------------------------------------------------------- trousers and shorts
const LEG_FIT = { slim: -45, regular: 0, relaxed: 55 };
function legSpec(id, b, o) {
  const s = place('hip', b.hip), short = id === 'shorts', c = CHARTS[short ? 'shorts' : 'legs'], bandH = 40;
  const hipRound = Math.max(b.hip + (id === 'cargo' ? 150 : short ? 145 : 130) + LEG_FIT[o.fit], b.hip + 60) + o.width * 2;
  // The waistband is elasticated: the chart's relaxed waist, or for a body its own waist held in a little.
  const waistband = o.made ? Math.max(b.waist * .97, at(c.waist, s) * 2 * .9) : at(c.waist, s) * 2, opening = short ? hipRound * .27 : at(CHARTS.legs.opening, s) + LEG_FIT[o.fit] * .22 + (id === 'cargo' ? 6 : 0);
  const waistY = b.height * .115 - bandH * .5, crotchY = -b.height / 2 + b.inseam - 34, hemY = short ? (o.made ? waistY + bandH - at(c.outseam, s) * b.height / at(GRADE.height, clamp(s, 0, 5)) : waistY + bandH - at(c.outseam, s)) : -b.height / 2 + 46;
  return { id, short, b, o, bandH, hipRound, waistband, opening, waistY, crotchY, hemY: hemY - o.length, hipY: crotchY + (waistY - crotchY) * .34 };
}
/** Left leg, front or back, drawn with the inside of the leg at negative x. */
function leg(t, which, inseam = null) {
  const back = which === 'back', { hipRound, waistY, crotchY, hipY, hemY } = t, wide = hipRound / 4 + (back ? 10 : -10), ext = hipRound * (back ? .105 : .045);
  // The crease runs down the middle of the leg, from halfway across the crotch line; the hem and knee are set out from it.
  const legW = wide + ext, C = -legW / 2, xc = C + ext, side = legW / 2, crease = 0, hw = t.opening / 2 + (back ? 8 : -8);
  const kneeY = t.short ? null : crotchY + (hemY - crotchY) * .5, kw = kneeY == null ? 0 : (hw + (legW / 2 - hw) * .38), tilt = back ? 34 : 6, lift = back ? 32 : -8;
  // Front rise: straight from the waist, then round into the crotch. Back rise: tilted in at the waist, higher, and longer in the fork.
  const W0 = { x: xc + tilt, y: waistY + lift }, H0 = { x: xc + (back ? 7 : 0), y: hipY }, dir = { x: H0.x - W0.x, y: H0.y - W0.y }, dl = Math.hypot(dir.x, dir.y), dropIn = back ? inseam : 0, K = { x: C, y: crotchY - dropIn }, r = hipY - crotchY;
  const W1 = { x: side - (back ? 8 : 12), y: waistY }, hem0 = { x: crease - hw, y: hemY }, hem1 = { x: crease + hw, y: hemY };
  const o = outline(W0.x, W0.y).line(`${which}-rise-upper`, H0).curve(`${which}-rise-lower`, { x: H0.x + dir.x / dl * r * .55, y: H0.y + dir.y / dl * r * .55 }, { x: K.x + ext * (back ? .62 : .72), y: K.y + (back ? 5 : 1) }, K);
  if (kneeY == null) o.line('inseam', hem0).line('hem', hem1).line('outseam-lower', { x: side, y: hipY });
  else o.curve('inseam-upper', { x: K.x + (back ? 12 : 7), y: K.y - (K.y - kneeY) * .35 }, { x: crease - kw - 3, y: kneeY + (K.y - kneeY) * .35 }, { x: crease - kw, y: kneeY }).line('inseam-lower', hem0).line('hem', hem1).line('outseam-lower', { x: crease + kw, y: kneeY }).curve('outseam-middle', { x: crease + kw + 4, y: kneeY + (hipY - kneeY) * .3 }, { x: side, y: hipY - (hipY - kneeY) * .4 }, { x: side, y: hipY });
  return o.curve('outseam-upper', { x: side, y: hipY + (waistY - hipY) * .4 }, { x: W1.x + 2, y: waistY - (waistY - hipY) * .3 }, W1).line('waist-join', W0).done();
}
function draftLegs(id, b, o) {
  const t = legSpec(id, b, o), S = sheet(id), inside = p => p.edgeNames.reduce((s, n, i) => /^inseam/.test(n) ? s + edgeLen(p, i) : s, 0), out = p => p.edgeNames.reduce((s, n, i) => /^outseam/.test(n) ? s + edgeLen(p, i) : s, 0);
  const front = leg(t, 'front');
  // The back fork is dropped until both inseams are the same length, the way it is trued on paper.
  const upper = p => lenOf(p, t.short ? 'inseam' : 'inseam-upper'), drop = solve(d => -upper(leg(t, 'back', d)), -upper(front), -20, 60), back = leg(t, 'back', drop);
  for (const [side, Side, sg] of [['left', 'Left', 1], ['right', 'Right', -1]]) for (const [which, shape] of [['front', front], ['back', back]]) {
    const s = sg > 0 ? structuredClone(shape) : mirrored(shape); s.edgeNames = s.edgeNames.map(n => /^(in|out)seam/.test(n) ? `${Side}-${n}` : n);
    S.piece(`${Side} leg ${which}`, `leg-${which}`, which, 'leg', sg, s);
  }
  for (const Side of ['Left', 'Right']) {
    const f = S.pieces.find(p => p.name === `${Side} leg front`), k = S.pieces.find(p => p.name === `${Side} leg back`);
    for (const n of f.edgeNames.filter(n => /seam/.test(n)).sort()) S.sew(f.name, n, k.name, n, `${Side.toLowerCase()} ${/in/.test(n.split('-')[1]) ? 'inseam' : 'outseam'}`);
    if (!t.short) for (const p of [f, k]) { S.notch(p, `${Side}-inseam-upper`, 4, 'Knee'); S.notch(p, `${Side}-outseam-lower`, edgeLen(p, p.edgeNames.indexOf(`${Side}-outseam-lower`)) - 4, 'Knee'); }
  }
  for (const w of ['front', 'back']) for (const part of ['upper', 'lower']) S.sew(`Left leg ${w}`, `${w}-rise-${part}`, `Right leg ${w}`, `${w}-rise-${part}`, `${w} rise`);
  const f = lenOf(S.pieces[0], 'waist-join'), k = lenOf(S.pieces[1], 'waist-join'), ratio = Math.min(1, t.waistband / (2 * (f + k)));
  S.piece('Waistband', 'waistband', 'free', 'torso', 0, band([{ name: 'waist-join-back-right', len: k * ratio }, { name: 'waist-join-front-right', len: f * ratio }, { name: 'waist-join-front-left', len: f * ratio }, { name: 'waist-join-back-left', len: k * ratio }], t.bandH, true, 'waist'));
  for (const Side of ['Left', 'Right']) for (const w of ['front', 'back']) S.sew(`${Side} leg ${w}`, 'waist-join', 'Waistband', `waist-join-${w}-${Side.toLowerCase()}`, `waistband, ${Side.toLowerCase()} ${w}`, { stated: Math.round(ratio * 1e4) / 1e4 });
  endSeam(S, 'Waistband');
  if (id === 'cargo') {
    // Patch pockets over the outseam at the thigh, half on the front and half on the back, with a flap above each.
    const w = 95, tall = 215, flap = 62, top = t.crotchY - 62, xf = q => sideAt(S.pieces[0], q), xb = q => sideAt(S.pieces[1], q);
    for (const [Side, sg] of [['Left', 1], ['Right', -1]]) {
      const hosts = (y, h) => { const m = y + h / 2, a = xf(m), c = xb(m), F = `cargo-${Side.toLowerCase()}-leg-`; return sg > 0 ? [{ pieceId: F + 'front', edge: 1, ox: r1(a), oy: r1(y), sx: 1, from: -9999, to: 0 }, { pieceId: F + 'back', edge: 1, ox: r1(c), oy: r1(y), sx: -1, from: 0, to: 9999 }] : [{ pieceId: F + 'front', edge: -1, ox: r1(-a), oy: r1(y), sx: 1, from: 0, to: 9999 }, { pieceId: F + 'back', edge: -1, ox: r1(-c), oy: r1(y), sx: -1, from: -9999, to: 0 }]; };
      S.piece(`${Side} cargo pocket`, 'pocket', 'facing', 'leg', sg, outline(-w, 0).line('Pocket foot', { x: w, y: 0 }).line('Pocket side', { x: w, y: tall }).line('Pocket opening', { x: -w, y: tall }).line('Pocket side', { x: -w, y: 0 }).done(), { edgeAllowance: [30, 30, 25, 30], applied: { lift: 13, hosts: hosts(top - tall, tall) } });
      S.piece(`${Side} pocket flap`, 'flap', 'facing', 'leg', sg, outline(-w - 4, 0).line('Flap edge', { x: w + 4, y: 0 }).line('Flap end', { x: w + 4, y: flap }).line('Flap top', { x: -w - 4, y: flap }).line('Flap end', { x: -w - 4, y: 0 }).done(), { cutQuantity: 2, applied: { lift: 19, hosts: hosts(top - flap + 16, flap) } });
    }
  }
  S.layout([['Right leg back', 'Right leg front', 'Left leg front', 'Left leg back'], ['Left cargo pocket', 'Right cargo pocket', 'Left pocket flap', 'Right pocket flap'], ['Waistband']]);
  return S;
}
/** The outseam's x at height y of a left leg. */
function sideAt(p, y) { for (let e = 0; e < p.points.length; e++) if (/outseam/.test(p.edgeNames[e])) { const q = edgePoints(p, e); for (let i = 1; i < q.length; i++) if ((q[i - 1].y - y) * (q[i].y - y) <= 0) return q[i - 1].x + (q[i].x - q[i - 1].x) * (y - q[i - 1].y) / (q[i].y - q[i - 1].y || 1); } return Math.max(...p.points.map(q => q.x)); }

// ---------------------------------------------------------------- skirt
function draftSkirt(id, b, o) {
  const S = sheet(id), ease = { slim: 20, regular: 60, relaxed: 130 }[o.fit] + o.width * 2, bandH = 35, waistY = b.height * .115 - bandH / 2, hipY = b.height * .01, hemY = -b.height * .245 - o.length;
  const wb = b.waist + 16, hip = (b.hip + ease) / 4, hemW = hip + 34 + ease * .12;
  for (const which of ['front', 'back']) {
    const w = wb / 4, dip = which === 'back' ? 14 : 8, H = { x: hip, y: hipY }, W = { x: w + 12, y: waistY + 6 }, E = { x: hemW, y: hemY + 8 }, m = q => ({ x: -q.x, y: q.y }), up = W.y - H.y, dn = H.y - E.y;
    // The waist is eased onto its band; the side runs in a curve over the hip.
    S.piece(which === 'front' ? 'Skirt front' : 'Skirt back', `skirt-${which}`, which, 'torso', 0, outline(-W.x, W.y).curve('right-hip', m({ x: W.x + 12, y: W.y - up * .3 }), m({ x: H.x - 1, y: H.y + up * .4 }), m(H)).curve('right-side', m({ x: H.x + 1, y: H.y - dn * .2 }), m({ x: E.x - 8, y: E.y + dn * .35 }), m(E))
      .curve('hem', { x: -E.x * .55, y: hemY - 2 }, { x: E.x * .55, y: hemY - 2 }, E).curve('left-side', { x: E.x - 8, y: E.y + dn * .35 }, { x: H.x + 1, y: H.y - dn * .2 }, H).curve('left-hip', { x: H.x - 1, y: H.y + up * .4 }, { x: W.x + 12, y: W.y - up * .3 }, W)
      .curve('waist-join', { x: W.x * .5, y: waistY - dip + 6 }, { x: -W.x * .5, y: waistY - dip + 6 }, m(W)).done());
  }
  for (const e of ['right-hip', 'right-side', 'left-side', 'left-hip']) S.sew('Skirt front', e, 'Skirt back', e, `${e.split('-')[0]} side`);
  const f = lenOf(S.pieces[0], 'waist-join'), k = lenOf(S.pieces[1], 'waist-join'), ratio = Math.min(1, wb / (f + k));
  S.piece('Waistband', 'waistband', 'free', 'torso', 0, band([{ name: 'waist-join-back', len: k * ratio }, { name: 'waist-join-front', len: f * ratio }], bandH, true, 'waist'));
  S.sew('Skirt front', 'waist-join', 'Waistband', 'waist-join-front', 'waistband, front', { stated: Math.round(ratio * 1e4) / 1e4 }); S.sew('Skirt back', 'waist-join', 'Waistband', 'waist-join-back', 'waistband, back', { stated: Math.round(ratio * 1e4) / 1e4 }); endSeam(S, 'Waistband');
  S.layout([['Skirt front', 'Skirt back'], ['Waistband']]);
  return S;
}

// ---------------------------------------------------------------- the public drafts
const FABRIC = { jersey: { id: 'jersey', name: 'Cotton jersey', color: '#759083', weight: 180, thickness: .48, stretchWarp: 18, stretchWeft: 42, stretchBias: 35, bend: .35, friction: .48, shrinkage: 5 }, 'cotton-poplin': { id: 'cotton-poplin', name: 'Cotton poplin', color: '#d8d4c4', weight: 120, thickness: .28, stretchWarp: 2, stretchWeft: 3, stretchBias: 14, bend: .64, friction: .42, shrinkage: 3 } };
export const fabricOf = id => LEGS.has(id) ? 'cotton-poplin' : 'jersey';
const OPTIONS = { fit: 'regular', length: 0, width: 0, sleeve: 0, drop: 0, neck: 0, plainHem: false };
const STEP_LIMITS = { length: [-160, 260], width: [-60, 160], sleeve: [-200, 420], drop: [-40, 60], neck: [-25, 90] };
export function blockOptions(o = {}) {
  const out = { ...OPTIONS, fit: ['slim', 'regular', 'relaxed'].includes(o.fit) ? o.fit : 'regular', plainHem: !!o.plainHem }; // plainHem: a crewneck without its hem band, which is a long-sleeve tee
  for (const [k, [lo, hi]] of Object.entries(STEP_LIMITS)) out[k] = clamp(Number(o[k]) || 0, lo, hi);
  return out;
}
/**
 * Drafts block `id`. `size` drafts a standard size from the grade table; `body` (measurements in millimetres) drafts to
 * those measurements, with `size` only as the name it is ordered under. `torso` is the body's own height from the
 * shoulder to the crotch, when it is known. `base` is an empty project to fill (Form's emptyGarmentProject()).
 */
export function draftBlock(id, { size = 'M', body = null, torso: drop = 0, options = {}, base = {}, fabric = null } = {}) {
  const block = blockOf(id); if (!block) throw new Error('Unknown block ' + id);
  const kept = blockOptions(options), b = fullBody(body || bodyOfSize(size)); if (drop) b.torso = drop;
  const S = (id === 'skirt' ? draftSkirt : LEGS.has(id) ? draftLegs : draftTop)(id, b, { ...kept, made: !!body }), now = new Date().toISOString();
  const avatar = Object.fromEntries(Object.keys(GRADE).map(k => [k, Math.round(b[k])]));
  const project = { version: 1, id: 'garment-' + Math.random().toString(36).slice(2, 9), avatarProfile: { sex: 'female', build: 50, pose: 'neutral' }, fitBody: { kind: 'procedural-reference', name: 'Form anatomical fitting reference', surfaceReady: false, rightsConfirmed: true }, details: [], createdAt: now, ...base,
    name: `${block.label} ${size}`, kind: block.kind, size, block: id, fabric: structuredClone(fabric || FABRIC[fabricOf(id)]), avatar, pieces: S.pieces, seams: S.seams, graphics: [], updatedAt: now };
  project.draft = { block: id, size, options: kept, body: body ? { ...avatar, ...(drop ? { torso: Math.round(drop) } : {}) } : null, sign: shapeSign(project) };
  return project;
}
/** The cut of a pattern as a short text: pieces, points, curves and seams (not names, colour, artwork or where a piece lies on the table). */
export function shapeSign(project) {
  const n = v => Math.round(v * 10), q = v => n(v.x) + ',' + n(v.y);
  const text = JSON.stringify([project.pieces.map(p => [p.id, p.role, p.points.map(q), (p.curves || []).map(c => [c.edgeIndex, q(c.c1), q(c.c2)]), (p.notches || []).map(x => [x.edgeIndex, Math.round(x.fraction * 1e3)]), p.seamAllowance, p.edgeAllowance || 0, p.cutQuantity, !!p.mirror, p.grainAngle || 0]), project.seams.map(s => [s.a, s.b, s.enabled !== false])]);
  let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36);
}
/** A block nobody has reshaped (artwork, colour and names do not count): it can be drafted again instead of graded. */
export const isUnedited = project => !!project?.draft && isBlock(project.draft.block) && project.draft.sign === shapeSign(project);
/**
 * The same garment for another size, body or option. An untouched block is drafted again; a reshaped one keeps every
 * change: each point moves by what the draft itself moves there between the two (points that were added follow the
 * drafted points around them), and pieces that were drawn by hand stay as they are.
 */
export function regrade(project, to = {}) {
  const d = project.draft; if (!d || !isBlock(d.block)) throw new Error('This pattern was not started from a drafted block');
  const target = { size: to.size || d.size, body: to.body === undefined ? d.body : to.body, torso: to.torso ?? (to.body === undefined ? d.body?.torso : 0), options: { ...d.options, ...to.options } };
  const make = x => draftBlock(d.block, { ...x, fabric: project.fabric, base: { id: project.id, createdAt: project.createdAt, avatarProfile: project.avatarProfile, fitBody: project.fitBody, details: project.details } });
  const next = make(target); if (isUnedited(project)) return { ...next, name: renamed(project, target.size) };
  const from = make({ size: d.size, body: d.body, torso: d.body?.torso, options: d.options });
  const moved = project.pieces.map(p => {
    // A piece cut from a drafted one (a skirt cut off at a waist seam) grades with the piece it came from.
    const src = p.cutFrom || p.id, a = from.pieces.find(x => x.id === src), b = next.pieces.find(x => x.id === src); if (!a || !b || a.points.length !== b.points.length) return p;
    const same = !p.cutFrom && p.points.length === a.points.length, base = a.points.map((q, i) => ({ q, d: { x: b.points[i].x - q.x, y: b.points[i].y - q.y } }));
    for (const c of a.curves || []) { const e = b.curves?.find(x => x.edgeIndex === c.edgeIndex); if (e) for (const k of ['c1', 'c2']) base.push({ q: c[k], d: { x: e[k].x - c[k].x, y: e[k].y - c[k].y } }); }
    // A point added on a drafted straight edge stays on it: it takes the grade of the edge's two ends, in proportion.
    const onEdge = q => { const n = a.points.length; for (let j = 0; j < n; j++) { if ((a.curves || []).some(c => c.edgeIndex === j)) continue; const A = a.points[j], C = a.points[(j + 1) % n], L = (C.x - A.x) ** 2 + (C.y - A.y) ** 2; if (L < 1) continue; const t = ((q.x - A.x) * (C.x - A.x) + (q.y - A.y) * (C.y - A.y)) / L; if (t <= .02 || t >= .98) continue; const px = A.x + t * (C.x - A.x) - q.x, py = A.y + t * (C.y - A.y) - q.y; if (px * px + py * py > 4) continue; const d0 = base[j].d, d1 = base[(j + 1) % n].d; return pt(q.x + d0.x + t * (d1.x - d0.x), q.y + d0.y + t * (d1.y - d0.y)); } return null; };
    const near = q => { const e = onEdge(q); if (e) return e; let x = 0, y = 0, w = 0; for (const s of base) { const k = 1 / ((s.q.x - q.x) ** 2 + (s.q.y - q.y) ** 2 + 1) ** 1.5; x += s.d.x * k; y += s.d.y * k; w += k; } return pt(q.x + x / w, q.y + y / w); };
    const applied = p.applied && b.applied ? { applied: { ...p.applied, hosts: p.applied.hosts.map((h, i) => { const u = a.applied.hosts[i], v = b.applied.hosts[i]; return u && v ? { ...h, ox: r1(h.ox + v.ox - u.ox), oy: r1(h.oy + v.oy - u.oy) } : h; }) } } : {};
    // A point takes its drafted counterpart's grade only if that drafted point is still its nearest and within 6 cm: after a point was
    // taken out and another added elsewhere the counts match but the list has moved on, and the point follows the draft round it.
    const own = (q, i) => { let best = -1, far = Infinity; a.points.forEach((r, j) => { const dd = (r.x - q.x) ** 2 + (r.y - q.y) ** 2; if (dd < far) { far = dd; best = j; } }); return best === i && far < 60 * 60; };
    // A cut piece (a skirt off a waist seam) may have been restyled (gathered, flared): its waist and hem corners move as
    // the corners of the skirt as first cut do (which lie on drafted points), wider in proportion; its first cut grades too.
    const corners = x => { const n = x.points.length, w = x.edgeNames.findIndex(m => /^waist(-join|-seam)?$/.test(m)), h = x.edgeNames.indexOf('hem'); return w < 0 || h < 0 ? [] : [w, (w + 1) % n, h, (h + 1) % n]; };
    const cut0 = p.bank?.shapeBase, own4 = p.cutFrom ? corners(p) : [], base4 = cut0 ? corners(cut0).map(i => cut0.points[i]) : own4.map(i => p.points[i]);
    const scale = k => { const A = base4[k], G = near(A); return { A, G, s: G.x / (A.x || 1) }; }, full = own4.length === 4 && base4.length === 4 && Math.abs(p.points[own4[0]].x) > Math.abs(base4[0].x) * 1.05;
    // A gathered top keeps its fullness all the way down: its hem widens as its waist does.
    const waistCorner = (q, i) => { const k = own4.indexOf(i); if (k < 0 || !base4[k]) return null; const { A, G, s } = scale(k), w = full && k >= 2 ? scale(Math.sign(q.x) === Math.sign(p.points[own4[0]].x) ? 0 : 1).s : s; return pt(q.x * w, q.y + G.y - A.y); };
    const shapeBase = cut0 && { ...cut0, points: cut0.points.map(near), curves: (cut0.curves || []).map(c => ({ ...c, c1: near(c.c1), c2: near(c.c2) })) };
    const sector = shapeBase && p.bank?.sector && sectorSkirt(shapeBase, p.bank.sector);
    if (sector) return { ...p, ...applied, bank: { ...p.bank, shapeBase }, ...sector };
    return { ...p, ...applied, ...(shapeBase ? { bank: { ...p.bank, shapeBase } } : {}), points: p.points.map((q, i) => waistCorner(q, i) || (same && own(q, i) ? pt(q.x + base[i].d.x, q.y + base[i].d.y) : near(q))), ...(p.curves ? { curves: p.curves.map(c => { const u = same && a.curves?.find(x => x.edgeIndex === c.edgeIndex), v = u && b.curves?.find(x => x.edgeIndex === c.edgeIndex); return v ? { ...c, c1: pt(c.c1.x + v.c1.x - u.c1.x, c.c1.y + v.c1.y - u.c1.y), c2: pt(c.c2.x + v.c2.x - u.c2.x, c.c2.y + v.c2.y - u.c2.y) } : { ...c, c1: near(c.c1), c2: near(c.c2) }; }) } : {}) };
  });
  const seams = project.seams.map(s => { const A = moved.find(p => p.id === s.a.pieceId), B = moved.find(p => p.id === s.b.pieceId), fresh = next.seams.find(x => x.id === s.id); return { ...s, ...(s.stated && fresh?.stated ? { stated: fresh.stated } : {}), easeRatio: A && B ? edgeLen(B, s.b.edgeIndex) / Math.max(.001, edgeLen(A, s.a.edgeIndex)) : s.easeRatio }; });
  return { ...project, name: renamed(project, target.size), size: target.size, avatar: next.avatar, pieces: moved, seams, draft: next.draft };
}
const renamed = (project, size) => { const own = project.name || ''; return /\s(XS|S|M|L|XL|XXL)$/.test(own) ? own.replace(/\s(XS|S|M|L|XL|XXL)$/, ' ' + size) : own; };
/** The pattern in every size, each with its changes kept: [{ size, project }]. */
export function gradedSet(project, sizes = BLOCK_SIZES) { return sizes.map(size => ({ size, project: { ...regrade(project, { size, body: null }), graphics: [] } })); }

// ---------------------------------------------------------------- finished measurements
const span = (p, y) => { let lo = Infinity, hi = -Infinity; for (let e = 0; e < p.points.length; e++) { const q = edgePoints(p, e); for (let i = 1; i < q.length; i++) if ((q[i - 1].y - y) * (q[i].y - y) <= 0) { const k = q[i].y === q[i - 1].y ? 0 : (y - q[i - 1].y) / (q[i].y - q[i - 1].y), x = q[i - 1].x + (q[i].x - q[i - 1].x) * k; lo = Math.min(lo, x); hi = Math.max(hi, x); } } return Math.max(0, hi - lo); };
const heightOf = p => { const y = p.points.map(q => q.y); return Math.max(...y) - Math.min(...y); };
/**
 * What the garment measures when made, taken from the pattern as it is now (so changes count): [{ key, label, mm, how }].
 * Widths are laid flat, as in the store's charts.
 */
export function finishedMeasurements(project) {
  const get = part => project.pieces.filter(p => p.part === part), out = [], add = (key, label, mm, how) => { if (mm > 0) out.push({ key, label, mm: Math.round(mm), how }); };
  const sum = (p, re) => p.edgeNames.reduce((t, n, i) => re.test(n) ? t + edgeLen(p, i) : t, 0), [front] = get('front'), [back] = get('back'), [slv] = get('sleeve'), [lf] = get('leg-front'), [lb] = get('leg-back'), [sf] = get('skirt-front'), [sb] = get('skirt-back'), [wb] = get('waistband'), [cuff] = get('cuff'), [hemband] = get('hemband'), [neck] = get('neckband');
  if (front && back) {
    const e = front.edgeNames.indexOf('attach-right-front'), y = e < 0 ? 0 : Math.min(front.points[e].y, front.points[(e + 1) % front.points.length].y) - 1, sh = Math.max(...['shoulder-left', 'shoulder-right'].flatMap(n => { const i = back.edgeNames.indexOf(n); return i < 0 ? [0] : [Math.abs(back.points[i].x), Math.abs(back.points[(i + 1) % back.points.length].x)]; }));
    add('chest', '½ Chest', (span(front, y) + span(back, y)) / 2, 'flat, at the underarm'); const onWaist = get('skirt-back').find(p => p.cutFrom === back.id), low = onWaist ? Math.min(...onWaist.points.map(q => q.y)) : null;
    add('length', 'Length', low != null ? Math.max(...back.points.map(q => q.y)) - low : heightOf(back) + (hemband ? heightOf(hemband) : 0), 'from the high point of the shoulder');
    if (onWaist) { const fw = get('skirt-front').find(p => p.cutFrom === front.id); add('waist', '½ Waist', (sum(front, /^waist-seam$/) + sum(back, /^waist-seam$/)) / 2, 'flat, at the waist seam'); if (fw) add('hem', 'Hem', (sum(fw, /^hem$/) + sum(onWaist, /^hem$/)) / 2, 'flat'); }
    add('shoulder', 'Shoulders', sh * 2, 'seam to seam'); if (slv) { add('sleeve', 'Sleeve', heightOf(slv) + (cuff ? heightOf(cuff) : 0), 'from the shoulder seam'); add('bicep', '½ Upper arm', span(slv, 0.5) / 2, 'flat, at the underarm'); }
    if (neck) add('neck', 'Neck rib', sum(neck, /^waist$|^Fold$/), 'round, relaxed'); if (hemband) add('band', '½ Hem band', sum(hemband, /^Fold$/) / 2, 'flat, relaxed'); if (cuff) add('cuff', '½ Cuff', sum(cuff, /^Fold$/) / 2, 'flat, relaxed');
  }
  if (lf && lb) {
    const y = Math.min(...lf.points.filter((_, i) => /rise/.test(lf.edgeNames[i]) || /rise/.test(lf.edgeNames[(i + lf.points.length - 1) % lf.points.length])).map(q => q.y)), hip = lf.points[lf.edgeNames.findIndex(n => /-rise-(lower|upper)$/.test(n))], hy = lf.points.filter((_, i) => { const n = lf.points.length, a = lf.edgeNames[i], z = lf.edgeNames[(i + n - 1) % n]; return /rise/.test(a) && /rise/.test(z); })[0]?.y ?? hip.y;
    if (wb) add('waist', '½ Waist', sum(wb, /^waist$/) / 2, 'flat, relaxed'); add('hip', '½ Hip', span(lf, hy) + span(lb, hy), 'flat, at the seat'); add('thigh', '½ Thigh', (span(lf, y - 25) + span(lb, y - 25)) / 2, 'flat, 2.5 cm below the crotch');
    add('rise', 'Front rise', sum(lf, /rise/) + (wb ? heightOf(wb) : 0), 'with the waistband'); add('backrise', 'Back rise', sum(lb, /rise/) + (wb ? heightOf(wb) : 0), 'with the waistband'); add('inseam', 'Inseam', sum(lf, /inseam/), ''); add('outseam', 'Outseam', sum(lf, /outseam/) + (wb ? heightOf(wb) : 0), 'with the waistband');
    add('opening', '½ Leg opening', (sum(lf, /^hem$/) + sum(lb, /^hem$/)) / 2, 'flat');
  }
  if (sf && sb && !sf.cutFrom) { const xs = sf.points.map(q => q.y).sort((a, b) => b - a); if (wb) add('waist', '½ Waist', sum(wb, /^waist$/) / 2, 'flat'); add('hip', '½ Hip', (span(sf, xs[2] - .5) + span(sb, xs[2] - .5)) / 2, 'flat'); add('length', 'Length', heightOf(sf) + (wb ? heightOf(wb) : 0), 'with the waistband'); add('hem', 'Hem', (sum(sf, /^hem$/) + sum(sb, /^hem$/)) / 2, 'flat'); }
  return out;
}
