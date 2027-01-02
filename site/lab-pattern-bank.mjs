// Garment Lab pattern bank: ready pattern pieces and styles for the Pattern mode (site/lab-make.mjs), each drafted to
// the fitting model's own measurements (project.avatar, mm) and attached to the garment's pieces by itself: a sleeve
// takes its armhole's length, a collar its neckline's, cuffs their sleeve hems', a pocket sits on a piece.
//
// Every item is { id, cat, name, note, icon, check(project) → null | why not, apply(project, F, opts) → { project,
// message, select } }. Items work on pieces by their edge NAMES (Form's stock names: 'neck-0'…, 'hem', 'attach-left-
// front', 'waist'…), never by point numbers, so they still work after a visitor has added points or reshaped a piece.
// Pieces added from the bank carry `bank: { item, … }`, so a style can be swapped (a new collar replaces the old one).
// How added pieces sit on the body is the cloth engine's job (tools/lab/form-fabric/btr-topology.ts): pieces sewn to
// the garment continue from the edge they are sewn to; pockets (`place: { type: 'patch' }`) lie on their host piece.
// Pure: no DOM, so it is tested in Node (tools/lab/pattern-bank.test.mjs).
import { draftBlock, isBlock, sectorSkirt } from './lab-blocks.mjs?v=3';

export const CATEGORIES = [
  ['sleeves', 'Sleeves'], ['necks', 'Necklines'], ['collars', 'Collars & hoods'], ['bands', 'Cuffs & bands'],
  ['pockets', 'Pockets'], ['bodies', 'Body'], ['legs', 'Legs & skirts'],
];

const uid = p => p + '-' + Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const LEGWEAR = new Set(['trousers', 'shorts']);

// ------------------------------------------------------------------ reading a garment
// Drafted blocks (lab-blocks.mjs) name what each piece is (`part`): their cuffs and ribs are bands, not sleeves or bodies.
const PART_BAND = { cuff: 'cuff', hemband: 'hemband', neckband: 'neckband', waistband: 'waistband' };
const region = p => PART_BAND[p.part] ? 'band' : p.part === 'pocket' || p.part === 'flap' ? 'pocket' : p.stockPlacement?.region || p.bank?.region || '';
// A garment drawn by hand (no block pieces) wears its drawn front and back as the torso, as the cloth does.
const drawnTorso = pr => !pr.pieces.some(p => p.stockPlacement?.region === 'torso' || p.stockPlacement?.region === 'leg');
export const torsos = pr => pr.pieces.filter(p => (region(p) === 'torso' || (!p.stockPlacement && !p.place && !p.bank?.item && drawnTorso(pr))) && (p.role === 'front' || p.role === 'back'));
/** Tops: front and back bodices with an armhole or a neckline (a T-shirt, hoodie or dress; not a skirt). */
export const bodices = pr => torsos(pr).filter(p => (region(p) === 'torso' || p.edgeNames.some(n => /^attach-(left|right)-/.test(n))) && p.edgeNames.some(n => /^(attach-(left|right)-|neck-|attach-hood-)/.test(n)));
export const sleeves = pr => pr.pieces.filter(p => region(p) === 'sleeve');
export const legs = pr => pr.pieces.filter(p => region(p) === 'leg');
const skirtPanels = pr => torsos(pr).filter(p => !bodices(pr).includes(p) && p.edgeNames.some(n => n === 'waist' || n === 'waist-seam' || n === 'waist-join'));
/** What a piece is to the bank: its own `bank`, or for a drafted band or pocket the same item. */
const bankOf = p => p.bank || (PART_BAND[p.part] ? { item: PART_BAND[p.part], drafted: true } : p.part === 'pocket' || p.part === 'flap' ? { item: 'pocket', style: 'drafted', drafted: true } : null);
// A drafted rib neckband counts as the bank's rib neckband.
const styleOf = p => bankOf(p)?.style || (p.part === 'neckband' ? 'neckband' : undefined);
const banked = (pr, item) => pr.pieces.filter(p => { const b = bankOf(p); return b && (typeof item === 'string' ? b.item === item : item(b)); });
const edge = (p, name, from = 0) => p.edgeNames.indexOf(name, from);
const edgeLen = (p, i) => { const a = p.points[i], b = p.points[(i + 1) % p.points.length]; return Math.hypot(b.x - a.x, b.y - a.y); };
const len = (F, p, i) => { try { return F.patternEdgeLength(p, i); } catch { return edgeLen(p, i); } };
/** The run of consecutive edges whose names match, as [first, last] (in order round the outline), or null. */
function run(p, test) {
  const n = p.points.length, hits = p.edgeNames.map(test);
  if (!hits.some(Boolean)) return null;
  let first = hits.findIndex((h, i) => h && !hits[(i - 1 + n) % n]);
  if (first < 0) return null;
  let last = first; while (hits[(last + 1) % n] && (last + 1) % n !== first) last = (last + 1) % n;
  return [first, last];
}
const sleeveSide = s => s.stockPlacement?.side ?? s.bank?.side ?? (/left/i.test(s.name) ? 1 : -1);
const sideWord = side => side > 0 ? 'left' : 'right';
const hasHood = pr => pr.pieces.some(p => region(p) === 'hood');

// ------------------------------------------------------------------ changing a garment
/** A piece's outline replaced; its seams follow their edges by name (the n-th 'under-right' to the n-th), and seams on
 *  edges whose names are gone are dropped. Curves are kept on edges that keep their name and both ends, if asked. */
/** A piece turned over (x mirrored), its points kept in the same turning order: edge names and curves go with their edges. */
function mirrored(points, names, curves = []) {
  const n = points.length, ord = [0, ...Array.from({ length: n - 1 }, (_, k) => n - 1 - k)], m = q => ({ x: -q.x, y: q.y });
  const from = k => ord[(k + 1) % n]; // the old edge that new edge k is, run backwards
  return { points: ord.map(i => m(points[i])), names: ord.map((_, k) => names[from(k)]),
    curves: curves.map(c => ({ ...c, edgeIndex: ord.findIndex((_, k) => from(k) === c.edgeIndex), c1: m(c.c2), c2: m(c.c1) })) };
}
function reshape(pr, id, points, names, { curves = [], keepCurves = false } = {}) {
  const old = pr.pieces.find(p => p.id === id);
  const occurrence = (list, i) => list.slice(0, i).filter(x => x === list[i]).length;
  const newIndex = i => { const name = old.edgeNames[i], k = occurrence(old.edgeNames, i); let seen = -1; for (let j = 0; j < names.length; j++) if (names[j] === name && ++seen === k) return j; return -1; };
  const seams = [];
  for (const s of pr.seams) {
    let a = s.a, b = s.b;
    if (a.pieceId === id) { const j = newIndex(a.edgeIndex); if (j < 0) continue; a = { ...a, edgeIndex: j }; }
    if (b.pieceId === id) { const j = newIndex(b.edgeIndex); if (j < 0) continue; b = { ...b, edgeIndex: j }; }
    seams.push({ ...s, a, b });
  }
  const kept = keepCurves ? (old.curves || []).map(c => ({ ...c, edgeIndex: newIndex(c.edgeIndex) })).filter(c => c.edgeIndex >= 0 && !curves.some(x => x.edgeIndex === c.edgeIndex)) : [];
  const allCurves = [...kept, ...curves];
  const next = { ...old, points: points.map(q => ({ x: r1(q.x), y: r1(q.y) })), edgeNames: names, curves: allCurves.length ? allCurves : undefined, notches: undefined, gradeRules: undefined,
    edgeAllowance: old.edgeAllowance ? names.map((_, j) => { const i = old.edgeNames.findIndex((n, k) => newIndex(k) === j); return i >= 0 ? old.edgeAllowance[i] : old.seamAllowance; }) : undefined };
  return { ...pr, pieces: pr.pieces.map(p => p.id === id ? next : p), seams };
}
const seam = (name, a, ai, b, bi) => ({ id: uid('seam'), name, a: { pieceId: a, edgeIndex: ai }, b: { pieceId: b, edgeIndex: bi }, type: 'plain', easeRatio: 1, enabled: true });
function newPiece(name, role, points, edgeNames, extra = {}) {
  return { id: uid('piece'), name, role, points: points.map(q => ({ x: r1(q.x), y: r1(q.y) })), edgeNames, grainAngle: 0, seamAllowance: 10, cutQuantity: 1, mirror: false, rotation: 0, position: { x: 0, y: 0 }, ...extra };
}
/** New pieces get a provisional spot; `arrange` lays the whole table out once the change is made. */
function lay(pr, added) { for (const p of added) p.position = { x: 0, y: 0 }; }
/** The pattern table laid out in rows like a cutting plan: bodices and legs, then sleeves, hoods and skirt panels, then
 *  bands, then pockets and the rest, each row as wide as the garment's widest row needs. */
export function arrange(pr) {
  const rank = p => { const r = region(p); return r === 'torso' || r === 'leg' ? 0 : r === 'sleeve' ? 1 : r === 'hood' ? 2 : r === 'band' || (p.bank?.item && p.bank.item !== 'pocket') ? 3 : r === 'pocket' || p.place ? 4 : 5; };
  const box = p => { const xs = p.points.map(q => q.x), ys = p.points.map(q => q.y); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  const list = pr.pieces.map((p, i) => ({ p, i, b: box(p) })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i);
  const main = list.filter(x => rank(x.p) === 0).reduce((t, x) => t + x.b.x1 - x.b.x0 + 100, 0);
  const limit = Math.max(1200, main, ...list.map(x => x.b.x1 - x.b.x0 + 100));
  let x = 0, y = 0, rowH = 0, lastRank = null;
  const pos = new Map();
  for (const it of list) {
    const w = it.b.x1 - it.b.x0, hgt = it.b.y1 - it.b.y0, r = Math.min(rank(it.p), 4);
    if ((x > 0 && x + w > limit) || (lastRank !== null && r !== lastRank && r <= 1 && x > 0)) { x = 0; y -= rowH + 100; rowH = 0; }
    pos.set(it.p.id, { x: Math.round(x - it.b.x0), y: Math.round(y - it.b.y1) });
    x += w + 100; rowH = Math.max(rowH, hgt); lastRank = r;
  }
  return { ...pr, pieces: pr.pieces.map(p => ({ ...p, position: pos.get(p.id) })) };
}
function removePieces(pr, ids) {
  const gone = new Set(ids);
  return { ...pr, pieces: pr.pieces.filter(p => !gone.has(p.id)), seams: pr.seams.filter(s => !gone.has(s.a.pieceId) && !gone.has(s.b.pieceId)),
    graphics: pr.graphics?.filter(g => !gone.has(g.pieceId)) };
}
const finish = (F, pr) => (pr = asDrafted(pr), { ...arrange(pr), seams: F.recalculateSeamEase ? F.recalculateSeamEase(arrange(pr)) : pr.seams, drapeValidation: undefined, updatedAt: new Date().toISOString() });

const PART_OF = { cuff: 'cuff', hemband: 'hemband', neckband: 'neckband', waistband: 'waistband', collar: 'neckband' };
/** Bank pieces told apart the way drafted blocks are (`part`), so the Lab's own launcher (lab-launch.mjs) places them;
 *  a pocket becomes a patch laid on the draped cloth (`applied`, lab-trims.mjs), cut but not simulated, at its spot. */
export function asDrafted(pr) {
  return { ...pr, pieces: pr.pieces.map(p => {
    if (!p.bank) return p;
    if (p.bank.item === 'pocket' && p.place?.type === 'patch') {
      const host = pr.pieces.find(x => x.id === p.place.host); if (!host) return p;
      const hb = bbox(host), pb = bbox(p), at = { x: hb.x0 + hb.w * p.place.u, y: hb.y0 + hb.h * p.place.v };
      return { ...p, role: 'facing', part: 'pocket', applied: { lift: p.bank.style === 'cargo' ? 13 : 7, hosts: [{ pieceId: host.id, ox: r1(at.x - (pb.x0 + pb.w / 2)), oy: r1(at.y - (pb.y0 + pb.h / 2)), sx: 1, from: -9999, to: 9999 }] } };
    }
    const part = PART_OF[p.bank.item] || (p.stockPlacement?.region === 'sleeve' ? 'sleeve' : p.stockPlacement?.region === 'hood' ? 'hood' : p.part);
    // On a drafted block a band carries the place the block's own bands carry: Form meshes a piece with one four times
    // finer, and a coarse rib is stiff enough to drag a low neckline up to the throat.
    const placed = pr.draft && PART_BAND[part] && !p.stockPlacement ? bandPlace(pr, p, part) : null;
    return (part && part !== p.part) || placed ? { ...p, ...(part ? { part } : {}), ...(placed ? { stockPlacement: placed } : {}) } : p;
  }) };
}
/** Where a drafted block keeps a band of this kind: a cuff on its sleeve's side, any other band on the body. */
function bandPlace(pr, p, part) {
  if (part !== 'cuff') return { region: 'torso' };
  const host = pr.seams.map(s => s.a.pieceId === p.id ? s.b.pieceId : s.b.pieceId === p.id ? s.a.pieceId : null).map(id => id && pr.pieces.find(x => x.id === id)).find(x => x && x.id !== p.id);
  const side = host?.stockPlacement?.side ?? p.bank?.side; return side === 1 || side === -1 ? { region: 'sleeve', side } : null;
}
/** A band sewn along a chain of host edges: its bottom edges match them one for one, in order, so each band edge sews
 *  to one host edge. `ends`: sew the band's two short ends together (a ring: cuffs, collars, waistbands). */
function bandAlong(F, pr, chain, { name, height, item, ends = true, topName = 'band-edge', ratio = 1, region: reg = 'band', extra = {} }) {
  const lens = chain.map(c => len(F, pr.pieces.find(p => p.id === c.piece), c.edge) * ratio), total = lens.reduce((a, b) => a + b, 0);
  const pts = [], names = [];
  let x = -total / 2;
  pts.push({ x, y: 0 });
  lens.forEach((l, k) => { x += l; pts.push({ x, y: 0 }); names.push('band-join-' + k); });
  // pts runs left to right along the bottom; the outline goes on up the right end, back along the top, down the left.
  names.push('band-end-b'); pts.push({ x: total / 2, y: height });
  names.push(topName); pts.push({ x: -total / 2, y: height });
  names.push('band-end-a');
  // Outline order: bottom points, then the two top corners; edges: chain…, end-b, top, end-a. The last point closes to
  // the first. Counter-clockwise: the band lies above its bottom edge.
  const p = newPiece(name, 'free', pts, names, { bank: { item, height, region: reg, ...extra, ...(ratio !== 1 ? { ratio } : {}) } });
  // A rib is cut shorter than the edge it is stretched on to: the seam says so (`stated`, as on the drafted blocks), so the
  // pattern check and the cloth take it as meant.
  const seams = chain.map((c, k) => ratio !== 1 ? { ...seam(`${name} ${k + 1}`, c.piece, c.edge, p.id, k), stated: ratio } : seam(`${name} ${k + 1}`, p.id, k, c.piece, c.edge));
  if (ends) seams.push(seam(`${name} ends`, p.id, chain.length, p.id, chain.length + 2));
  return { piece: p, seams };
}

// ------------------------------------------------------------------ sleeves
const SLEEVES = [
  // id, name, note, length (× arm, from the top of the cap as a sleeve is measured from the shoulder; a cuff is part of
  // it), cuff (× the sleeve's width at the underarm, null: by length), cap (× armhole), cap ease, hem curve (mm).
  // The drafted blocks' own: a T-shirt's short sleeve is .39 of the arm, a crewneck's long sleeve and cuff .94.
  ['cap', 'Cap sleeve', 'Just over the shoulder', .2, 1.02, .52, 1, 0],
  ['short', 'Short sleeve', 'T-shirt length', .39, null, .48, 1, 0],
  ['elbow', 'Elbow sleeve', 'To the elbow', .58, null, .48, 1, 0],
  ['three-quarter', '¾ sleeve', 'Between elbow and wrist', .78, null, .48, 1, 0],
  ['long', 'Long sleeve', 'To the wrist', .95, null, .48, 1, 0],
  ['bell', 'Bell sleeve', 'Long, flared to the hem', .9, 1.75, .48, 1, 30],
  ['puff', 'Puff sleeve', 'Short, gathered high cap', .4, .95, .62, 1.14, 0],
  ['bishop', 'Bishop sleeve', 'Long, full, gathered into a cuff', .92, 1.3, .48, 1, 22],
  ['drop', 'Drop shoulder', 'Shoulder seam on the arm', .95, null, .30, 1, 0],
  ['wide', 'Wide sleeve', 'To the elbow, loose and open', .56, 1.45, .48, 1, 14],
  ['fitted', 'Fitted sleeve', 'Long and close at the wrist', .95, .5, .5, 1, 0],
  // A batwing's armhole is cut deep, most of the way to the waist (`setUnderDrop`); its cap is low and wide.
  ['batwing', 'Batwing sleeve', 'Deep armhole, wide at the body, close at the wrist', .95, .34, .16, 1, 0],
];
const cuffByLength = L => .92 - (.92 - .59) * clamp((L - .39) / .56, 0, 1);
// Where the hem goes: the length below the top of the cap, and at least 4 cm below the underarm.
const hemAt = (capTop, length) => Math.min(capTop - length, -40);
/** The armhole of a bodice on one side: its front and back attach edges and their length. */
function armhole(F, pr, side) {
  const name = sideWord(side), parts = [];
  for (const b of bodices(pr)) { const role = b.role, i = edge(b, `attach-${name}-${role}`); if (i >= 0) parts.push({ piece: b.id, edge: i, role, length: len(F, b, i) }); }
  return parts.length === 2 ? parts : null;
}
/** The underarm points of the bodices moved down towards the waist and a little out (a batwing's deep armhole), or back
 *  where they were (`bank.underAt`). Front and back move alike, so side seams and armholes still match. `share` of 15 cm
 *  on a 1.70 m body, never closer than 4 cm to the next point down the side. */
function setUnderDrop(pr, share) {
  for (const b of bodices(pr)) {
    const next = { ...b, points: b.points.map(q => ({ ...q })), curves: (b.curves || []).map(c => ({ ...c })), bank: { ...(b.bank || {}) } };
    for (const w of ['right', 'left']) {
      const h = armholeAt(next, w); if (!h) continue;
      const was = b.bank?.underAt?.[w];
      if (!share) { if (was) { next.points[h.under] = { ...was.at }; next.curves = next.curves.filter(c => c.edgeIndex !== h.ai); if (was.curve) next.curves.push({ ...was.curve, edgeIndex: h.ai }); } continue; }
      const U = was?.at || next.points[h.under], T = next.points[h.tip], n = next.points.length;
      // How far down it can go: towards the waist, never past the next point down the side.
      const other = h.under === (h.ai + 1) % n ? (h.under + 1) % n : (h.under + n - 1) % n, below = next.points[other];
      const y = U.y - Math.max(0, Math.min((pr.avatar?.height || 1700) * .088 * share, U.y - below.y - 40));
      const sx = Math.sign(U.x) || (w === 'left' ? 1 : -1), at = { x: r1(U.x + sx * (U.y - y) * .12), y: r1(y) };
      if (!was) next.bank.underAt = { ...(next.bank.underAt || {}), [w]: { at: { ...U }, curve: (b.curves || []).find(c => c.edgeIndex === h.ai) || null } };
      next.points[h.under] = at;
      // A long shallow curve from the shoulder down to the new underarm.
      const a = h.A[0] === h.tip ? T : at, c = h.A[0] === h.tip ? at : T;
      next.curves = next.curves.filter(x => x.edgeIndex !== h.ai);
      next.curves.push({ edgeIndex: h.ai, c1: { x: r1(a.x + (c.x - a.x) * .33 - sx * 6), y: r1(a.y + (c.y - a.y) * .33) }, c2: { x: r1(a.x + (c.x - a.x) * .67 - sx * 10), y: r1(a.y + (c.y - a.y) * .67) } });
    }
    if (!share && next.bank.underAt) delete next.bank.underAt;
    if (!Object.keys(next.bank).length) next.bank = undefined;
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? next : p) };
  }
  return pr;
}
const deepened = pr => bodices(pr).some(b => b.bank?.underAt);
/** Shoulder points of the bodices moved out (drop shoulder) or back to the stock line. */
function setShoulderDrop(F, pr, drop) {
  for (const b of bodices(pr)) {
    let next = { ...b, points: b.points.map(q => ({ ...q })) };
    for (const side of ['right', 'left']) {
      const e = edge(b, `attach-${side}-${b.role}`); if (e < 0) continue;
      // The shoulder point: where the right armhole edge starts, where the left one ends.
      const i = side === 'right' ? e : (e + 1) % b.points.length;
      const q = next.points[i], base = b.bank?.shoulderAt?.[side] ?? { x: q.x, y: q.y };
      const sx = Math.sign(base.x) || (side === 'left' ? 1 : -1);
      next.points[i] = { x: base.x + sx * drop, y: base.y - drop * .22 };
      next.bank = { ...(next.bank || {}), shoulderAt: { ...(next.bank?.shoulderAt || {}), [side]: base } };
    }
    if (!drop && next.bank?.shoulderAt) { const { shoulderAt, ...rest } = next.bank; next.bank = Object.keys(rest).length ? rest : undefined; }
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? next : p) };
  }
  return pr;
}
function sleeveItem([id, name, note, L, cuffK, capK, capEase, hemCurve]) {
  return {
    id: 'sleeve-' + id, cat: 'sleeves', name, note, icon: sleeveIcon(L, cuffK ?? cuffByLength(L), capK),
    current: pr => { const s = sleeves(pr)[0]; return !!s && (s.bank?.style || (Math.abs(s.points[0].y - s.points[2]?.y) > pr.avatar.armLength * .6 ? 'long' : 'short')) === id; },
    check: pr => bodices(pr).length < 2 ? 'Sleeves go on tops: start from a T-shirt, hoodie or dress.' : null,
    apply(pr, F) {
      pr = unraglan(F, pr); // a raglan is set in again first
      pr = unscoop(pr); // a vest's armholes go back to the block's before a sleeve is set in
      const dropped = bodices(pr).some(b => b.bank?.shoulderAt);
      if (id === 'drop' && !dropped) pr = setShoulderDrop(F, pr, 55);
      if (id !== 'drop' && dropped) pr = setShoulderDrop(F, pr, 0);
      pr = setUnderDrop(pr, id === 'batwing' ? 1 : 0);
      // Cuffs (the bank's or a drafted block's) are cut again for the new sleeves, which give them their length.
      // A bishop sleeve's own cuff (gathered) goes with it; anyone else's cuffs are cut again for the new sleeves.
      const own = banked(pr, 'cuff').filter(p => p.bank?.gathered); if (own.length) pr = uncuffAll(pr, own);
      const cuffed = banked(pr, 'cuff'), cuffH = cuffed.length ? (cuffed[0].bank?.height ?? Math.round(bbox(cuffed[0]).h)) : 0;
      if (cuffed.length) pr = removePieces(pr, cuffed.map(p => p.id));
      // A dropped shoulder's seam sits 55 mm down the arm, so its sleeve is that much shorter.
      const arm = pr.avatar.armLength * L - (id === 'drop' ? 55 : 0), made = [];
      for (const side of [-1, 1]) {
        const hole = armhole(F, pr, side); if (!hole) throw new Error('This top has no armhole on the ' + sideWord(side) + ' to set a sleeve in.');
        const A = (hole[0].length + hole[1].length) / 2 * capEase, cap = A * capK, hw = Math.sqrt(Math.max(1, A * A - cap * cap));
        const cuff = hw * (cuffK ?? cuffByLength(L)), w = sideWord(side), foot = hemAt(cap, arm);
        let points = [{ x: 0, y: cap }, { x: -hw, y: 0 }, { x: -cuff, y: foot }, { x: cuff, y: foot }, { x: hw, y: 0 }];
        let names = [`attach-${w}-front`, `under-${w}`, 'hem', `under-${w}`, `attach-${w}-back`];
        let curves = [];
        // A set-in cap is a curve: rounded over the top, hollow at the front underarm.
        curves.push({ edgeIndex: 0, c1: { x: -hw * .28, y: cap * .98 }, c2: { x: -hw * .72, y: cap * .32 } });
        curves.push({ edgeIndex: 4, c1: { x: hw * .72, y: cap * .38 }, c2: { x: hw * .3, y: cap * .99 } });
        if (hemCurve) curves.push({ edgeIndex: 2, c1: { x: -cuff * .4, y: foot - hemCurve }, c2: { x: cuff * .4, y: foot - hemCurve } });
        // A drafted block cuts its right sleeve as the left one turned over (front edge on the other side): so does the bank.
        if (pr.draft && side < 0) ({ points, names, curves } = mirrored(points, names, curves));
        let old = sleeves(pr).find(s => sleeveSide(s) === side);
        // A batwing keeps the sleeve it replaced (`bank.before`): any other sleeve starts from that again.
        if (old?.bank?.before && id !== 'batwing') {
          const b = old.bank.before; pr = reshape(pr, old.id, b.points, b.edgeNames, { curves: b.curves });
          pr = { ...pr, pieces: pr.pieces.map(p => p.id === old.id ? { ...p, bank: (({ before, ...r }) => r)(p.bank) } : p) };
          old = pr.pieces.find(p => p.id === old.id);
        }
        const before = id === 'batwing' && old && !old.bank?.before && old.bank?.style !== 'batwing' ? shape(old) : old?.bank?.before;
        // A drafted block keeps its own sleeve cap, drafted to its armhole: only the length and the hem change.
        const hem = old ? old.edgeNames.findIndex(n => n === 'hem' || n === 'rib-join') : -1;
        if (old && pr.draft && old.part === 'sleeve' && hem >= 0 && !['puff', 'drop', 'batwing'].includes(id)) {
          const n = old.points.length, j = (hem + 1) % n, under = Math.max(...old.points.map(q => Math.abs(q.x)).filter((_, k) => k !== hem && k !== j));
          const top = Math.max(...old.points.map(q => q.y)), low = hemAt(top, arm);
          const w2 = under * (cuffK ?? cuffByLength(L)), pts = old.points.map((q, k) => k === hem || k === j ? { x: Math.sign(q.x || (k === hem ? -1 : 1)) * w2, y: low } : q);
          const keep = (old.curves || []).filter(c => c.edgeIndex !== hem), names2 = old.edgeNames.map((x, k) => k === hem ? 'hem' : x);
          const a = pts[hem], b = pts[j], hc = hemCurve ? [{ edgeIndex: hem, c1: { x: a.x + (b.x - a.x) * .3, y: low - hemCurve }, c2: { x: a.x + (b.x - a.x) * .7, y: low - hemCurve } }] : [];
          pr = reshape(pr, old.id, pts, names2, { curves: [...keep, ...hc] });
          pr = { ...pr, pieces: pr.pieces.map(p => p.id === old.id ? { ...p, bank: { ...(({ cuffLift, ...b }) => b)(p.bank || {}), style: id } } : p) };
          continue;
        }
        if (old) {
          pr = reshape(pr, old.id, points, names, { curves });
          pr = { ...pr, pieces: pr.pieces.map(p => p.id === old.id ? { ...p, bank: { ...(({ cuffLift, ...b }) => b)(p.bank || {}), style: id, ...(before ? { before } : {}) } } : p) };
        } else {
          const s = newPiece(`${w[0].toUpperCase() + w.slice(1)} sleeve`, 'free', points, names, { curves, stockPlacement: { region: 'sleeve', side }, bank: { style: id } });
          made.push(s);
          pr = { ...pr, pieces: [...pr.pieces, s], seams: [...pr.seams,
            seam(`sleeve ${w} front`, hole.find(h => h.role === 'front').piece, hole.find(h => h.role === 'front').edge, s.id, names.indexOf(`attach-${w}-front`)),
            seam(`sleeve ${w} back`, hole.find(h => h.role === 'back').piece, hole.find(h => h.role === 'back').edge, s.id, names.indexOf(`attach-${w}-back`)),
            seam(`underarm ${w}`, s.id, names.indexOf(`under-${w}`), s.id, names.lastIndexOf(`under-${w}`))] };
        }
      }
      if (made.length) lay(pr, made);
      if (cuffH && id !== 'bishop') for (const s of sleeves(pr)) pr = addCuff(F, pr, s, cuffH);
      // A bishop sleeve is gathered into a cuff at the wrist.
      if (id === 'bishop') for (const s of sleeves(pr)) { const hem = edge(s, 'hem'), wide = hem >= 0 ? len(F, s, hem) : 0, wrist = (pr.avatar.wrist || 95 + (pr.avatar.bust || 920) * .075) * 1.15; pr = addCuff(F, pr, s, 55, wide ? clamp(wrist / wide, .35, .8) : .5, { gathered: true }); }
      pr = refreshBands(F, pr);
      return { project: finish(F, pr), message: `${name}: both sleeves recut to your model's armholes (${Math.round(L * 100)}% of the arm).` };
    },
  };
}
/** Without sleeves a top's shoulder ends short of the arm and its armhole is cut in (a vest's), or the shoulder line meant
 *  for a sleeve stands out past the arm. Front and back alike, so the shoulder seams still match. What it changed, each
 *  side's shoulder tip and armhole curve, is kept by edge name (`armBase`) and put back when sleeves are set in again
 *  (`unscoop`), whatever else (a neckline) changed meanwhile. */
function armholeAt(b, w) {
  const n = b.points.length, ai = b.edgeNames.findIndex(e => e.startsWith(`attach-${w}-`)), si = edge(b, `shoulder-${w}`); if (ai < 0 || si < 0) return null;
  const A = [ai, (ai + 1) % n], S = [si, (si + 1) % n], tip = A.find(i => S.includes(i)); if (tip == null) return null;
  return { ai, A, tip, neck: S.find(i => i !== tip), under: A.find(i => i !== tip) };
}
function scoopArmholes(pr) {
  for (const b of bodices(pr)) {
    if (b.bank?.armBase) continue;
    const pts = b.points.map(q => ({ ...q })), base = {}; let curves = (b.curves || []).slice();
    for (const w of ['right', 'left']) {
      const h = armholeAt(b, w); if (!h) continue;
      const N = b.points[h.neck], T = b.points[h.tip], U = b.points[h.under], t = { x: N.x + (T.x - N.x) * .62, y: N.y + (T.y - N.y) * .62 }, d = t.y - U.y;
      base[w] = { tip: { ...T }, curve: curves.find(c => c.edgeIndex === h.ai) || null };
      pts[h.tip] = { x: r1(t.x), y: r1(t.y) };
      const nearTip = { x: r1(t.x), y: r1(t.y - d * .45) }, nearUnder = { x: r1(t.x + (U.x - t.x) * .3), y: r1(U.y + d * .08) };
      curves = curves.filter(c => c.edgeIndex !== h.ai);
      curves.push(h.A[0] === h.tip ? { edgeIndex: h.ai, c1: nearTip, c2: nearUnder } : { edgeIndex: h.ai, c1: nearUnder, c2: nearTip });
    }
    if (Object.keys(base).length) pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? { ...p, points: pts, curves, bank: { ...(p.bank || {}), armBase: base } } : p) };
  }
  return pr;
}
function unscoop(pr) {
  return { ...pr, pieces: pr.pieces.map(p => {
    if (!p.bank?.armBase) return p;
    const pts = p.points.map(q => ({ ...q })); let curves = (p.curves || []).slice();
    for (const [w, was] of Object.entries(p.bank.armBase)) {
      const h = armholeAt(p, w); if (!h) continue;
      pts[h.tip] = { ...was.tip }; curves = curves.filter(c => c.edgeIndex !== h.ai); if (was.curve) curves.push({ ...was.curve, edgeIndex: h.ai });
    }
    return { ...p, points: pts, curves, bank: (({ armBase, ...rest }) => rest)(p.bank) };
  }) };
}
const NO_SLEEVES = {
  id: 'sleeve-none', cat: 'sleeves', name: 'Sleeveless', note: 'Open armholes', icon: 'M8 6h24v30H8z M8 6l-3 10 M32 6l3 10',
  current: pr => bodices(pr).length >= 2 && !sleeves(pr).length,
  check: pr => bodices(pr).length < 2 ? 'For tops only.' : !sleeves(pr).length ? 'This top has no sleeves already.' : null,
  apply(pr, F) {
    pr = unraglan(F, pr);
    const cuffs = banked(pr, 'cuff').map(p => p.id);
    pr = removePieces(pr, [...sleeves(pr).map(p => p.id), ...cuffs]);
    if (bodices(pr).some(b => b.bank?.shoulderAt)) pr = setShoulderDrop(F, pr, 0);
    pr = setUnderDrop(pr, 0);
    pr = scoopArmholes(pr);
    return { project: finish(F, pr), message: 'Sleeves taken off: the shoulders are narrowed and the armholes cut in, as on a vest. Add a facing from the piece panel to finish them.' };
  },
};

// ------------------------------------------------------------------ necklines
const NECKS = [
  // id, name, note, half width (× neck/5), front depth (× height), back depth, shape
  ['crew', 'Crew neck', 'Round, close to the neck', 1, .045, .014, 'round'],
  ['scoop', 'Scoop neck', 'Wide and low', 1.45, .10, .02, 'round'],
  ['v', 'V-neck', 'Straight to a point', 1.1, .12, .014, 'v'],
  ['deep-v', 'Deep V', 'Low V to the chest', 1.2, .19, .016, 'v'],
  ['boat', 'Boat neck', 'Wide, shallow, shoulder to shoulder', 2.1, .022, .016, 'round'],
  ['square', 'Square neck', 'Straight across', 1.5, .085, .02, 'square'],
  ['u', 'U-neck', 'Narrow and deep, rounded', .95, .14, .014, 'round'],
  ['wide', 'Wide crew', 'A crew opened out at the sides', 1.3, .055, .016, 'round'],
];
const neckRun = b => run(b, n => /^neck(-\d+|-left|-right)?$/.test(n) || /^attach-hood-/.test(n)); // drafted blocks: neck-left, neck-right
/**
 * A neckline as the drafted blocks draw it: from the left shoulder point to the middle (`neck-left`) and on to the right
 * (`neck-right`), each one smooth curve (straight for a V), with a straight bottom between two corners for a square. Few,
 * smooth edges keep the rib round it to a few seams, as on the drafted blocks.
 */
function neckShape(left, right, top, depth, shape) {
  const w = left.x, bottom = top - depth;
  if (shape === 'v') return { points: [left, { x: 0, y: bottom }], names: ['neck-left', 'neck-right'], curves: [] };
  if (shape === 'square') { const cx = w * .96, cy = bottom; return { points: [left, { x: cx, y: cy }, { x: -cx, y: cy }], names: ['neck-left', 'neck-0', 'neck-right'], curves: [] }; }
  // A round neck: a quarter ellipse each side, leaving the shoulder a little inwards as a drafted crew does.
  return { points: [left, { x: 0, y: bottom }], names: ['neck-left', 'neck-right'], curves: [
    { at: 0, c1: { x: w * .9, y: top - depth * .55 }, c2: { x: w * .55, y: bottom } },
    { at: 1, c1: { x: right.x * .55, y: bottom }, c2: { x: right.x * .9, y: top - depth * .55 } }] };
}
/** The bodices' necklines redrawn (see neckShape), from the left shoulder point round to the right. */
function setNeckline(F, pr, spec) {
  const [id, , , wk, df, db, shape] = spec, h = pr.avatar.height, neck = pr.avatar.neck / 5;
  for (const b of bodices(pr)) {
    const r = neckRun(b); if (!r) throw new Error(`${b.name} has no neckline to reshape.`);
    const n = b.points.length, [first, last] = r, startPt = first, endPt = (last + 1) % n;
    const top = (b.points[startPt].y + b.points[endPt].y) / 2;
    // Keep the shoulder seam: its outer point stays, the neck point slides along the shoulder line.
    const sh = edge(b, 'shoulder-left'), shR = edge(b, 'shoulder-right');
    const outerL = sh >= 0 ? b.points[sh] : { x: neck * 2.8, y: top - h * .012 }, outerR = shR >= 0 ? b.points[(shR + 1) % n] : { x: -neck * 2.8, y: top - h * .012 };
    const w = clamp(neck * wk, neck * .8, Math.min(Math.abs(outerL.x), Math.abs(outerR.x)) - 25);
    const along = (outer, inner, x) => ({ x, y: inner.y + (outer.y - inner.y) * (x - inner.x) / ((outer.x - inner.x) || 1) });
    const left = along(outerL, b.points[startPt], w), right = along(outerR, b.points[endPt], -w);
    // A neckline stops 45 mm short of the bottom of its bodice (a waist seam, or the hem of a short top), or it cuts through it.
    const ntop = (left.y + right.y) / 2, floor = Math.min(...b.points.map(q => q.y)) + 45, depth = Math.max(20, Math.min(h * (b.role === 'front' ? df : db), ntop - floor));
    const shaped = neckShape(left, right, ntop, depth, shape);
    // Rebuild the outline: points before the run's start point, start point, interior, then from the end point on.
    const pts = [], names = [];
    for (let k = 0; k < n; k++) {
      const i = (endPt + k) % n; // walk from the end point round to the start point
      if (i === startPt) break;
      pts.push(i === endPt ? right : b.points[i]); names.push(b.edgeNames[i]);
    }
    const at0 = pts.length; shaped.points.forEach((q, k) => { pts.push(q); names.push(shaped.names[k]); });
    // Each name is the edge starting at the point of the same index. Keep Form's order (edge 0 the right shoulder).
    const rot = Math.max(0, names.indexOf('shoulder-right')), n2 = pts.length, idx = i => (i - rot + n2) % n2;
    const P = [...pts.slice(rot), ...pts.slice(0, rot)], N = [...names.slice(rot), ...names.slice(0, rot)];
    // The old neckline's curves go: the new one brings its own.
    const plain = { ...b, curves: (b.curves || []).filter(c => !/^neck/.test(b.edgeNames[c.edgeIndex] || '')) };
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? plain : p) };
    pr = reshape(pr, b.id, P, N, { keepCurves: true, curves: shaped.curves.map(({ at, c1, c2 }) => ({ edgeIndex: idx(at0 + at), c1, c2 })) });
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? { ...p, bank: { ...(p.bank || {}), neck: id } } : p) };
  }
  return pr;
}
function neckItem(spec) {
  const [id, name, note, wk, df, , shape] = spec;
  return {
    id: 'neck-' + id, cat: 'necks', name, note, icon: neckIcon(wk, df, shape),
    current: pr => !hasHood(pr) && bodices(pr).length >= 2 && (bodices(pr)[0].bank?.neck || 'crew') === id,
    check: pr => bodices(pr).length < 2 ? 'Necklines are for tops.' : null,
    apply(pr, F) {
      const rag = isRaglan(pr); pr = unraglan(F, pr);
      const hood = hasHood(pr);
      if (hood) pr = removeHood(F, pr);
      // A collar or rib keeps going round the new neckline: recut at its height.
      const band = banked(pr, 'neckband')[0], style = band && styleOf(band), height = band?.bank?.height ?? (band ? Math.round(bbox(band).h) : 0);
      // A square neck is faced, not ribbed: a band cannot turn its corners and knots on the chest.
      const faced = shape === 'square' && !!band;
      if (faced) pr = removePieces(pr, [band.id]);
      pr = setNeckline(F, pr, spec);
      if (band && !faced && !band.bank) { pr = removePieces(pr, [band.id]); pr = addNeckband(F, pr, height, band.name, 'neckband', style); }
      if (rag) pr = raglanize(F, pr);
      pr = refreshBands(F, pr);
      return { project: finish(F, pr), message: `${name}${hood ? ' (the hood came off)' : ''}${faced ? ' (finished with a facing: the rib came off)' : ''}: front and back necklines redrawn; the shoulder seams still match.` };
    },
  };
}

// ------------------------------------------------------------------ collars and hoods
/** The neckline as one ring of host edges: the front's neck edges, then the back's in reverse (round the neck). */
function neckChain(pr) {
  const f = bodices(pr).find(b => b.role === 'front'), k = bodices(pr).find(b => b.role === 'back');
  if (!f || !k) return null;
  const edges = b => { const r = neckRun(b); if (!r) return []; const out = []; for (let i = r[0]; ; i = (i + 1) % b.points.length) { out.push({ piece: b.id, edge: i }); if (i === r[1]) break; } return out; };
  const a = edges(f), c = edges(k);
  if (!a.length || !c.length) return null;
  // Raglan sleeves carry part of the neckline: front, right sleeve, back (right to left), left sleeve.
  const onSleeve = (side, roles) => { const s = sleeves(pr).find(x => sleeveSide(x) === side); return s ? roles.map(r => ({ piece: s.id, edge: edge(s, `neck-raglan-${r}`) })).filter(x => x.edge >= 0) : []; };
  return [...a, ...onSleeve(-1, ['front', 'back']), ...c.reverse(), ...onSleeve(1, ['back', 'front'])];
}
const COLLARS = [
  ['neckband', 'Rib neckband', 'A narrow band round a crew', 25],
  ['mock', 'Mock neck', 'A short stand up the neck', 65],
  ['turtle', 'Turtleneck', 'A tall tube up the neck', 140],
  ['funnel', 'Funnel neck', 'A wide stand half way up the neck', 100],
];
function addNeckband(F, pr, height, label, item = 'neckband', style) {
  const chain = neckChain(pr); if (!chain) throw new Error('This top has no neckline for a collar.');
  const { piece, seams } = bandAlong(F, pr, chain, { name: label, height, item, ratio: style === 'neckband' ? ((bodices(pr)[0]?.bank?.neck || 'crew') === 'crew' ? .86 : .95) : 1, extra: { style } });
  lay(pr, [piece]);
  return { ...pr, pieces: [...pr.pieces, piece], seams: [...pr.seams, ...seams] };
}
function collarItem([id, name, note, height]) {
  return {
    id: 'collar-' + id, cat: 'collars', name, note, icon: collarIcon(height),
    current: pr => banked(pr, 'neckband').some(p => styleOf(p) === id),
    check: pr => bodices(pr).length < 2 ? 'Collars go on tops.' : null,
    apply(pr, F) {
      if (hasHood(pr)) pr = removeHood(F, pr);
      pr = dropCollars(pr);
      // A collar that stands up the neck (mock, turtle) needs a round neck under it: a V, scoop or boat is made a crew first.
      // So does any band on a square neck, as a rib cannot turn its corners.
      const neck = bodices(pr)[0].bank?.neck, round = neck && neck !== 'crew' && (height > 30 || neck === 'square');
      if (round || (!neck && bodices(pr).some(b => !neckRun(b) || b.edgeNames.some(n => /^attach-hood-/.test(n))))) { const rag = isRaglan(pr); pr = setNeckline(F, unraglan(F, pr), NECKS[0]); if (rag) pr = raglanize(F, pr); }
      pr = addNeckband(F, pr, height, name, 'neckband', id);
      return { project: finish(F, pr), message: `${name} added: cut to the neckline's length (${(neckLength(F, pr) / 10).toFixed(1)} cm) and sewn round it${round ? (height > 30 ? ', on a crew neckline (it stands up the neck)' : ', on a crew neckline (a rib cannot turn a square corner)') : ''}.` };
    },
  };
}
const neckLength = (F, pr) => (neckChain(pr) || []).reduce((t, c) => t + len(F, pr.pieces.find(p => p.id === c.piece), c.edge), 0);
function removeHood(F, pr) {
  pr = removePieces(pr, pr.pieces.filter(p => region(p) === 'hood').map(p => p.id));
  // The hood's two-edge neckline becomes a crew again.
  return setNeckline(F, pr, NECKS[0]);
}
const HOOD = {
  id: 'collar-hood', cat: 'collars', name: 'Hood', note: 'Two-piece hood on the neckline', icon: 'M12 34c-6-10-4-26 8-28 12 2 14 18 8 28 M15 34c2-6 8-6 10 0',
  current: pr => hasHood(pr),
  check: pr => bodices(pr).length < 2 ? 'A hood goes on a top.' : hasHood(pr) ? 'This top has a hood already.' : null,
  apply(pr, F) {
    // On raglan sleeves: the hood goes on the set-in neckline, then the sleeves are made raglan again, taking their share of it.
    if (isRaglan(pr)) { const r = HOOD.apply(unraglan(F, pr), F); return { ...r, project: finish(F, raglanize(F, r.project)) }; }
    pr = dropCollars(pr);
    // Form's hoodie: its neckline, hood pieces and seams, drafted to this model, onto this garment's bodices.
    // A drafted block takes the drafted hoodie's hood (same size, body and options), which the Lab's launcher lays round
    // the head; anything else takes Form's.
    const hoodie = pr.draft && isBlock(pr.draft.block) ? draftBlock('hoodie', { size: pr.draft.size || pr.size || 'M', body: pr.draft.body || null, options: pr.draft.options || {} })
      : F.createGarmentTemplate('hoodie', pr.size || 'M', { avatar: pr.avatar, avatarProfile: pr.avatarProfile, fitBody: pr.fitBody });
    const hoods = hoodie.pieces.filter(p => p.stockPlacement?.region === 'hood');
    for (const b of bodices(pr)) {
      const r = neckRun(b); const n = b.points.length, [first, last] = r, startPt = first, endPt = (last + 1) % n;
      // The hoodie's own neckline (width, depth and its curves), so the hood's neck edge is sewn to a line of its length.
      const hb = hoodie.pieces.find(p => p.stockPlacement?.region === 'torso' && p.role === b.role), hi = hb ? hb.edgeNames.findIndex(x => /^attach-hood-left-/.test(x)) : -1;
      const hs = hi >= 0 ? hb.points[hi] : null, hc = hi >= 0 ? hb.points[(hi + 1) % hb.points.length] : null;
      const depth = hs && hc ? hs.y - hc.y : pr.avatar.height * (b.role === 'front' ? .045 : .014), w = hs ? Math.abs(hs.x) : pr.avatar.neck / 5;
      // Walk from the run's end point round to its start, then the centre point.
      const pts = [], names = [];
      for (let k = 0; k < n; k++) { const i = (endPt + k) % n; if (i === startPt) break; pts.push(i === endPt ? { x: -w, y: b.points[endPt].y } : b.points[i]); names.push(b.edgeNames[i]); }
      const ny = (b.points[startPt].y + b.points[endPt].y) / 2;
      pts.push({ x: w, y: b.points[startPt].y }); names.push(`attach-hood-left-${b.role}`);
      pts.push({ x: 0, y: ny - depth }); names.push(`attach-hood-right-${b.role}`);
      const sr = names.indexOf('shoulder-right'), P = [...pts.slice(sr), ...pts.slice(0, sr)], N = [...names.slice(sr), ...names.slice(0, sr)];
      pr = reshape(pr, b.id, P, N, { keepCurves: true });
      const dy = ny - (hs ? (hs.y + hb.points[(hb.edgeNames.findIndex(x => /^shoulder-right$/.test(x)) + hb.points.length) % hb.points.length].y) / 2 : ny), shift = q => ({ x: q.x, y: q.y + dy });
      pr = { ...pr, pieces: pr.pieces.map(p => {
        if (p.id !== b.id) return p;
        const curves = (p.curves || []).filter(c => !/^attach-hood-/.test(p.edgeNames[c.edgeIndex] || ''));
        if (hb) for (const c of hb.curves || []) { const nm = hb.edgeNames[c.edgeIndex]; if (!/^attach-hood-/.test(nm)) continue; const k = p.edgeNames.indexOf(nm); if (k >= 0) curves.push({ edgeIndex: k, c1: shift(c.c1), c2: shift(c.c2) }); }
        return { ...p, curves, bank: { ...(p.bank || {}), neck: undefined } };
      }) };
    }
    const ids = new Map(hoods.map(p => [p.id, uid('piece')]));
    const added = hoods.map(p => ({ ...structuredClone(p), id: ids.get(p.id), part: 'hood', bank: { item: 'hood' } }));
    const bodiceOf = role => bodices(pr).find(b => b.role === role);
    const seams = [];
    for (const s of hoodie.seams) {
      const ends = [s.a, s.b].map(x => {
        if (ids.has(x.pieceId)) return { pieceId: ids.get(x.pieceId), edgeIndex: x.edgeIndex };
        const src = hoodie.pieces.find(p => p.id === x.pieceId); if (src.stockPlacement?.region !== 'torso') return null;
        const tgt = bodiceOf(src.role), name = src.edgeNames[x.edgeIndex], i = tgt ? tgt.edgeNames.indexOf(name) : -1;
        return i >= 0 && /^attach-hood-/.test(name) ? { pieceId: tgt.id, edgeIndex: i } : null;
      });
      if (ends.every(Boolean) && (ids.has(s.a.pieceId) || ids.has(s.b.pieceId))) seams.push({ ...s, id: uid('seam'), a: ends[0], b: ends[1] });
    }
    lay(pr, added);
    pr = { ...pr, pieces: [...pr.pieces, ...added], seams: [...pr.seams, ...seams] };
    return { project: finish(F, pr), message: 'Hood added: two pieces, sewn up the crown and onto the neckline.', select: added[0].id };
  },
};
const NO_COLLAR = {
  id: 'collar-none', cat: 'collars', name: 'No collar', note: 'Bare neckline', icon: 'M8 10c6 8 18 8 24 0',
  current: pr => bodices(pr).length >= 2 && !hasHood(pr) && !banked(pr, 'neckband').length,
  check: pr => bodices(pr).length < 2 ? 'For tops.' : !hasHood(pr) && !banked(pr, 'neckband').length ? 'The neckline is bare already.' : null,
  apply(pr, F) {
    if (hasHood(pr)) pr = removeHood(F, pr);
    pr = dropCollars(pr);
    return { project: finish(F, pr), message: 'Collar taken off: the neckline is bare. Add a facing from the piece panel to finish it.' };
  },
};

// ------------------------------------------------------------------ shirt collar, fronts that open
/** Collars off: every band round the neck and a shirt collar's leaf with its stand. */
const dropCollars = pr => removePieces(pr, banked(pr, b => b.item === 'neckband' || b.item === 'collar').map(p => p.id));
/** The collar that was on, put back on a neckline that changed. */
const readdCollar = (F, pr, band, height, style) => style === 'shirt' ? addShirtCollar(F, pr) : addNeckband(F, pr, height, band.name, 'neckband', style);
/** A shirt collar's leaf on a stand whose top is T long: its neck edge as long as the stand's top, 45 mm deep at the
 *  centre back and 70 mm at the points, which reach 10 mm past the stand's ends. */
function collarLeaf(T) {
  const h = T / 2;
  return { points: [{ x: -h, y: 0 }, { x: h, y: 0 }, { x: r1(h + 10), y: 70 }, { x: r1(-h - 10), y: 70 }], edgeNames: ['collar-join', 'collar-point', 'collar-edge', 'collar-point'],
    curves: [{ edgeIndex: 2, c1: { x: r1(h * .45), y: 38 }, c2: { x: r1(-h * .45), y: 38 } }] };
}
/** The neckline run from the centre front round and back to it, so an open band's two ends meet at the centre front. */
function fromCentreFront(pr, chain) {
  const k = chain.findIndex(c => { const p = pr.pieces.find(q => q.id === c.piece); return p?.role === 'front' && Math.abs(p.points[c.edge].x) < 1; });
  return k > 0 ? [...chain.slice(k), ...chain.slice(0, k)] : chain;
}
function addShirtCollar(F, pr) {
  let chain = neckChain(pr); if (!chain) throw new Error('This top has no neckline for a collar.');
  chain = fromCentreFront(pr, chain);
  // The stand: a band 32 mm high round the neck, open at the centre front (its ends are not sewn together).
  const { piece: stand, seams } = bandAlong(F, pr, chain, { name: 'Collar stand', height: 32, item: 'neckband', ends: false, topName: 'stand-top', extra: { style: 'shirt', open: true } });
  const L = collarLeaf(edgeLen(stand, edge(stand, 'stand-top')));
  const leaf = newPiece('Collar', 'free', L.points, L.edgeNames, { curves: L.curves, bank: { item: 'collar', of: stand.id } });
  lay(pr, [stand, leaf]);
  return { ...pr, pieces: [...pr.pieces, stand, leaf], seams: [...pr.seams, ...seams, seam('collar to stand', stand.id, edge(stand, 'stand-top'), leaf.id, 0)] };
}
const SHIRT_COLLAR = {
  id: 'collar-shirt', cat: 'collars', name: 'Shirt collar', note: 'A collar on a stand, as a shirt has', icon: 'M8 14c6 4 18 4 24 0v-5c-6 4-18 4-24 0z M8 14l4 10 8-9 8 9 4-10',
  current: pr => banked(pr, 'neckband').some(p => styleOf(p) === 'shirt'),
  check: pr => bodices(pr).length < 2 ? 'Collars go on tops.' : null,
  apply(pr, F) {
    if (hasHood(pr)) pr = removeHood(F, pr);
    pr = dropCollars(pr);
    // A collar on a stand sits on a round neck: any other neckline is made a crew first.
    const neck = bodices(pr)[0].bank?.neck, round = neck && neck !== 'crew';
    if (round || (!neck && bodices(pr).some(b => !neckRun(b) || b.edgeNames.some(n => /^attach-hood-/.test(n))))) { const rag = isRaglan(pr); pr = setNeckline(F, unraglan(F, pr), NECKS[0]); if (rag) pr = raglanize(F, pr); }
    pr = addShirtCollar(F, pr);
    const open = bodices(pr).some(b => b.bank?.opening);
    return { project: finish(F, pr), message: `Shirt collar: a stand cut to the neckline (${(neckLength(F, pr) / 10).toFixed(1)} cm) and a collar on it${round ? ', on a crew neckline' : ''}.${open ? '' : ' Add a button front (Body) to open it.'}` };
  },
};
/** Fronts that open down the centre front. The cloth drapes the front as one piece (closed, as worn); the cutting files
 *  split it into a right and a left front with the opening's extension and facings (lab-pattern-marks.mjs `openFronts`),
 *  and the bill of materials counts the buttons or the zip. */
const FRONTS = [
  ['closed', 'Closed front', 'No opening', 'M10 6h20v28H10z'],
  ['button', 'Button front', 'Buttons down the centre front', 'M10 6h20v28H10z M20 6v28 M22 11h.1 M22 18h.1 M22 25h.1 M22 32h.1'],
  ['zip', 'Zip front', 'A separating zip down the centre front', 'M10 6h20v28H10z M20 6v28 M18 10h4 M18 14h4 M18 18h4 M18 22h4 M18 26h4 M18 30h4'],
];
// The fronts, and a skirt front cut from one at a waist seam: a shirtdress opens all the way down.
const openable = pr => { const f = bodices(pr).filter(b => b.role === 'front'), ids = new Set(f.map(b => b.id)); return [...f, ...pr.pieces.filter(p => p.cutFrom && ids.has(p.cutFrom) && p.role === 'front')]; };
function frontItem([id, name, note, icon]) {
  return {
    id: 'front-' + id, cat: 'body', name, note, icon,
    current: pr => openable(pr).length > 0 && (openable(pr)[0].bank?.opening?.kind || 'closed') === id,
    check: pr => !openable(pr).length ? 'For tops and dresses.' : openable(pr).some(f => { const x = f.points.map(q => q.x); return Math.abs(Math.min(...x) + Math.max(...x)) > 4; }) ? 'The front must be centred on its middle line (as the blocks are) to open down it.' : (openable(pr)[0].bank?.opening?.kind || 'closed') === id ? `It has a ${name.toLowerCase()} already.` : null,
    apply(pr, F) {
      pr = { ...pr, pieces: pr.pieces.map(p => openable(pr).includes(p) ? { ...p, bank: id === 'closed' ? ((({ opening, ...r }) => Object.keys(r).length ? r : undefined)(p.bank || {})) : { ...(p.bank || {}), opening: { kind: id } } } : p) };
      return { project: finish(F, pr), message: id === 'closed' ? 'Closed front: the front is cut in one piece again.' : id === 'button' ? 'Button front: cut as a right and a left front with an 18 mm button stand and facings; buttons down the centre front (see the pattern files).' : 'Zip front: cut as a right and a left front, with a separating zip down the centre front (see the pattern files).' };
    },
  };
}

// ------------------------------------------------------------------ cuffs and bands
/** Bands from the bank kept to their edges: a band whose host edges changed length (a new neckline, sleeve, body or
 *  size) is recut in place (same piece, name, position and artwork); one whose edges are gone is taken off. */
export function refresh(F, pr) {
  // A drafted band (a rib on a block) left with no seam, as when the bank recut its sleeve or neckline, goes with it.
  const sewn = id => pr.seams.some(s => (s.a.pieceId === id) !== (s.b.pieceId === id));
  const loose = pr.pieces.filter(p => !p.bank && PART_BAND[p.part] && !sewn(p.id)).map(p => p.id);
  if (loose.length) pr = removePieces(pr, loose);
  for (const b of pr.pieces.filter(p => p.bank && ['neckband', 'cuff', 'hemband', 'waistband'].includes(p.bank.item))) {
    const own = pr.seams.filter(s => (s.a.pieceId === b.id) !== (s.b.pieceId === b.id));
    const chain = own.map(s => { const me = s.a.pieceId === b.id ? s.a : s.b, other = s.a.pieceId === b.id ? s.b : s.a, k = /^band-(?:seam|join)-(\d+)$/.exec(b.edgeNames[me.edgeIndex] || '');
      return k ? { k: +k[1], piece: other.pieceId, edge: other.edgeIndex } : null; }).filter(Boolean).sort((x, y) => x.k - y.k);
    if (!chain.length) { pr = removePieces(pr, [b.id]); continue; }
    const ratio = b.bank.ratio ?? 1, want = chain.map(c => len(F, pr.pieces.find(p => p.id === c.piece), c.edge) * ratio), have = chain.map(c => edgeLen(b, Math.max(b.edgeNames.indexOf('band-join-' + c.k), b.edgeNames.indexOf('band-seam-' + c.k))));
    const height = b.bank.height ?? 40;
    if (chain.length === b.edgeNames.filter(n => /^band-(seam|join)-/.test(n)).length && want.every((w, i) => Math.abs(w - have[i]) < 1.5)) continue;
    const made = bandAlong(F, pr, chain, { name: b.name, height, item: b.bank.item, ratio, ends: !b.bank.open, topName: b.bank.item === 'waistband' ? 'waist' : b.bank.open ? 'stand-top' : 'band-edge', extra: { ...b.bank } });
    const next = { ...made.piece, id: b.id, name: b.name, position: b.position, bank: b.bank };
    const seams = made.seams.map(s => ({ ...s, a: { ...s.a, pieceId: s.a.pieceId === made.piece.id ? b.id : s.a.pieceId }, b: { ...s.b, pieceId: s.b.pieceId === made.piece.id ? b.id : s.b.pieceId } }));
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? next : p), seams: [...pr.seams.filter(s => s.a.pieceId !== b.id && s.b.pieceId !== b.id), ...seams] };
  }
  // A shirt collar's leaf is cut to its stand's top, however the stand was recut.
  for (const leaf of banked(pr, 'collar')) {
    const stand = pr.pieces.find(p => p.id === leaf.bank.of), top = stand ? edge(stand, 'stand-top') : -1;
    if (top < 0) { pr = removePieces(pr, [leaf.id]); continue; }
    const T = edgeLen(stand, top); if (Math.abs(edgeLen(leaf, 0) - T) < 1.5 && pr.seams.some(s => [s.a, s.b].some(x => x.pieceId === leaf.id) && [s.a, s.b].some(x => x.pieceId === stand.id && x.edgeIndex === top))) continue;
    const L = collarLeaf(T);
    pr = reshape(pr, leaf.id, L.points, L.edgeNames, { curves: L.curves });
    pr = { ...pr, seams: [...pr.seams.filter(s => !(s.a.pieceId === leaf.id || s.b.pieceId === leaf.id)), seam('collar to stand', stand.id, top, leaf.id, 0)] };
  }
  // Moved pockets carry their patch on the cloth with them.
  return asDrafted(pr);
}
const refreshBands = (F, pr) => refresh(F, pr);
/** Styles remember the shape they started from (so boxy then fitted is fitted, not both); a hand reshape or a new fit
 *  makes that the new start. */
export function forgetBases(pr) {
  return { ...pr, pieces: pr.pieces.map(p => p.bank && (p.bank.bodyBase || p.bank.sideBase || p.bank.legBase || p.bank.kneeBase || p.bank.skirtBase) ? { ...p, bank: (({ bodyBase, sideBase, legBase, kneeBase, skirtBase, ...rest }) => rest)(p.bank) } : p) };
}
function uncuffAll(pr, cuffs) { for (const c of cuffs) pr = uncuff(pr, c.id); return removePieces(pr, cuffs.map(c => c.id)); }
/** The sleeve a cuff was sewn to gets back the length it gave the cuff. */
function uncuff(pr, id) {
  for (const sm of pr.seams.filter(x => x.a.pieceId === id || x.b.pieceId === id)) {
    const o = sm.a.pieceId === id ? sm.b : sm.a, s = pr.pieces.find(p => p.id === o.pieceId), lift = s?.bank?.cuffLift; if (!lift) continue;
    const n = s.points.length, i = o.edgeIndex, j = (i + 1) % n, { cuffLift, ...rest } = s.bank;
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === s.id ? { ...s, points: s.points.map((q, k) => k === i || k === j ? { x: q.x, y: q.y - lift } : q), bank: rest } : p) };
  }
  return pr;
}
const TAKE_OFF = { 'band-cuffs': 'cuff', 'band-hem': 'hemband', 'band-waist': 'waistband' };
export const canTakeOff = id => !!TAKE_OFF[id] || /^pocket-|^collar-(neckband|mock|turtle|funnel|hood|shirt)$/.test(id);
/** The bank item taken off again: its pieces (and their seams) go. */
export function takeOff(F, pr, id) {
  if (TAKE_OFF[id]) { for (const p of banked(pr, TAKE_OFF[id])) pr = removeBankPiece(F, pr, p.id); return finish(F, pr); }
  if (id.startsWith('pocket-')) return finish(F, removePieces(pr, banked(pr, b => b.item === 'pocket' && b.style === id.slice(7)).map(p => p.id)));
  return NO_COLLAR.apply(pr, F).project;
}
function addCuff(F, pr, s, height, ratio = .8, extra = {}) {
  let i = edge(s, 'hem'); if (i < 0) return pr;
  const side = sleeveSide(s), w = sideWord(side);
  // A long sleeve gives the cuff its length (as a drafted one does), so the arm is not lengthened by it.
  const tall = bbox(s).h, lift = tall > pr.avatar.armLength * .55 ? Math.round(height * .9) : 0;
  if (lift) { const n = s.points.length, j = (i + 1) % n; s = { ...s, points: s.points.map((q, k) => k === i || k === j ? { x: q.x, y: q.y + lift } : q), bank: { ...(s.bank || {}), cuffLift: lift } }; pr = { ...pr, pieces: pr.pieces.map(p => p.id === s.id ? s : p) }; }
  const { piece, seams } = bandAlong(F, pr, [{ piece: s.id, edge: i }], { name: `${w[0].toUpperCase() + w.slice(1)} cuff`, height, item: 'cuff', ratio, extra: { side, ...extra } });
  lay(pr, [piece]);
  return { ...pr, pieces: [...pr.pieces, piece], seams: [...pr.seams, ...seams] };
}
const CUFFS = {
  id: 'band-cuffs', cat: 'bands', name: 'Rib cuffs', note: 'A band on each sleeve hem', icon: 'M10 6l4 24h12l4-24 M14 30v6h12v-6',
  current: pr => banked(pr, 'cuff').length > 0,
  check: pr => !sleeves(pr).length ? 'Cuffs go on sleeves: add sleeves first.' : banked(pr, 'cuff').length ? 'Already cuffed (pick it to take them off).' : null,
  apply(pr, F) {
    for (const s of sleeves(pr)) pr = addCuff(F, pr, s, 65);
    return { project: finish(F, pr), message: 'Rib cuffs added: each cut to its sleeve hem and sewn into a ring.' };
  },
};
function addHemBand(F, pr, height) {
  // Under a waist seam the hem is the skirt's (as when the seam is cut across a top that has a band already).
  const below = b => (b && pr.pieces.find(p => p.cutFrom === b.id)) || b;
  const f = below(bodices(pr).find(b => b.role === 'front')), k = below(bodices(pr).find(b => b.role === 'back'));
  // A drafted top whose band was taken off still calls its hem the band's join.
  const hemOf = b => b ? (edge(b, 'hem') >= 0 ? edge(b, 'hem') : edge(b, 'band-join')) : -1, fi = hemOf(f), ki = hemOf(k);
  if (fi < 0 || ki < 0) throw new Error('This top has no hem for a band.');
  const { piece, seams } = bandAlong(F, pr, [{ piece: f.id, edge: fi }, { piece: k.id, edge: ki }], { name: 'Hem band', height, item: 'hemband', ratio: .86 });
  lay(pr, [piece]);
  return { ...pr, pieces: [...pr.pieces, piece], seams: [...pr.seams, ...seams] };
}
const HEMBAND = {
  id: 'band-hem', cat: 'bands', name: 'Hem band', note: 'Rib band round the bottom', icon: 'M8 6h24v24H8z M8 30h24v6H8z',
  current: pr => banked(pr, 'hemband').length > 0,
  check: pr => bodices(pr).length < 2 ? 'For tops.' : banked(pr, 'hemband').length ? 'It has a hem band already.' : null,
  apply(pr, F) { pr = addHemBand(F, pr, 70); return { project: finish(F, pr), message: 'Hem band added round the bottom of the front and back.' }; },
};
const WAISTBAND = {
  id: 'band-waist', cat: 'bands', name: 'Waistband', note: 'A band at the waist (trousers, shorts, skirts)', icon: 'M8 8h24v6H8z M10 14l-2 22h10l2-12 2 12h10l-2-22',
  current: pr => banked(pr, 'waistband').length > 0,
  check: pr => !(legs(pr).length || skirtPanels(pr).filter(p => !p.bank?.onBodice).length) ? 'For trousers, shorts and skirts.' : banked(pr, 'waistband').length ? 'It has a waistband already.' : null,
  apply(pr, F) {
    // Round the waist: right front, left front, left back, right back (legwear) or front, back (skirt).
    const order = legs(pr).length
      ? [[-1, 'front'], [1, 'front'], [1, 'back'], [-1, 'back']].map(([side, role]) => legs(pr).find(p => p.stockPlacement?.side === side && p.role === role)).filter(Boolean)
      : skirtPanels(pr);
    const chain = order.map(p => ({ piece: p.id, edge: edge(p, 'waist') })).filter(c => c.edge >= 0);
    if (!chain.length) throw new Error('No waist edge to sew a band to.');
    // The band's top is the new waist (Form holds a garment by the edge called 'waist'); the old waist becomes a seam.
    for (const c of chain) pr = { ...pr, pieces: pr.pieces.map(p => p.id === c.piece ? { ...p, edgeNames: p.edgeNames.map((n, i) => i === c.edge ? 'waist-seam' : n) } : p) };
    const { piece, seams } = bandAlong(F, pr, chain, { name: 'Waistband', height: 40, item: 'waistband', topName: 'waist' });
    lay(pr, [piece]);
    pr = { ...pr, pieces: [...pr.pieces, piece], seams: [...pr.seams, ...seams] };
    return { project: finish(F, pr), message: 'Waistband added: 4 cm, cut to the waist and sewn on; it now holds the garment up.' };
  },
};

// ------------------------------------------------------------------ pockets
const rect = (w, h, round = 0) => {
  if (!round) return { points: [{ x: -w / 2, y: h / 2 }, { x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 }, { x: w / 2, y: h / 2 }], names: ['pocket-side', 'pocket-bottom', 'pocket-side', 'pocket-top'], open: [3] };
  return { points: [{ x: -w / 2, y: h / 2 }, { x: -w / 2, y: -h / 2 + round }, { x: -w / 2 + round, y: -h / 2 }, { x: w / 2 - round, y: -h / 2 }, { x: w / 2, y: -h / 2 + round }, { x: w / 2, y: h / 2 }],
    names: ['pocket-side', 'pocket-corner', 'pocket-bottom', 'pocket-corner', 'pocket-side', 'pocket-top'], open: [5],
    curves: [{ edgeIndex: 1, c1: { x: -w / 2, y: -h / 2 + round * .45 }, c2: { x: -w / 2 + round * .45, y: -h / 2 } }, { edgeIndex: 3, c1: { x: w / 2 - round * .45, y: -h / 2 }, c2: { x: w / 2, y: -h / 2 + round * .45 } }] };
};
function pocketItem(id, name, note, hosts, make, icon) {
  return {
    id: 'pocket-' + id, cat: 'pockets', name, note, icon,
    current: pr => banked(pr, b => b.item === 'pocket' && b.style === id).length > 0,
    check: pr => hosts(pr).length ? null : 'There is no piece of the right kind for this pocket.',
    apply(pr, F, opts = {}) {
      const list = hosts(pr), added = [];
      const targets = opts.host ? [{ host: pr.pieces.find(p => p.id === opts.host), u: opts.u, v: opts.v }] : list;
      for (const t of targets) {
        if (!t.host) continue;
        const s = make(pr, t.host), b = bbox(t.host);
        // Keep it inside its host.
        const pw = Math.max(...s.points.map(q => q.x)) - Math.min(...s.points.map(q => q.x)), ph = Math.max(...s.points.map(q => q.y)) - Math.min(...s.points.map(q => q.y));
        const u = clamp(t.u ?? .5, (pw / 2 + 15) / (b.w || 1), 1 - (pw / 2 + 15) / (b.w || 1)), v = clamp(t.v ?? .5, (ph / 2 + 15) / (b.h || 1), 1 - (ph / 2 + 15) / (b.h || 1));
        added.push(newPiece(s.name || name, 'free', s.points, s.names, { curves: s.curves, place: { type: 'patch', host: t.host.id, u: r3(u), v: r3(v), open: s.open }, bank: { item: 'pocket', style: id } }));
      }
      if (!added.length) throw new Error('Nowhere to put this pocket.');
      lay(pr, added);
      pr = { ...pr, pieces: [...pr.pieces, ...added] };
      return { project: finish(F, pr), message: `${name} placed on the ${hostNames(pr, added)}: drag its outline there to move it.`, select: added[0].id };
    },
  };
}
const r3 = v => Math.round(v * 1000) / 1000;
const bbox = p => { const xs = p.points.map(q => q.x), ys = p.points.map(q => q.y); return { x0: Math.min(...xs), y0: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
const hostNames = (pr, added) => [...new Set(added.map(a => pr.pieces.find(p => p.id === a.place.host)?.name.toLowerCase()))].join(' and ');
/** Where on a bodice a height (mm above the pattern's hip line) falls, as a fraction of its box. */
const vAt = (p, y) => { const b = bbox(p); return (y - b.y0) / (b.h || 1); };
/** Front tops for a pocket at a height above the hip line: a block bodice by its own hip line (y = 0), a drawn front
 *  by its distance under the shoulders (a torso is about 0.3 of the height from shoulder to hip). */
const fronts = (pr, aboveHip) => [
  ...bodices(pr).filter(b => b.role === 'front').map(host => ({ host, v: vAt(host, pr.avatar.height * aboveHip) })),
  ...torsos(pr).filter(b => b.role === 'front' && !region(b)).map(host => ({ host, v: Math.min(.92, Math.max(.08, 1 - pr.avatar.height * (.3 - aboveHip) / (bbox(host).h || 1))) })),
];
const POCKETS = [
  pocketItem('patch', 'Patch pocket', 'Square, sewn on three sides',
    pr => [...fronts(pr, .07).map(f => ({ ...f, u: .32 })),
      ...skirtPanels(pr).filter(p => p.role === 'front').flatMap(host => [{ host, u: .28, v: .62 }, { host, u: .72, v: .62 }])],
    () => ({ ...rect(150, 165) }), 'M10 10h20v22H10z M10 14h20'),
  pocketItem('rounded', 'Rounded pocket', 'Patch pocket with rounded corners',
    pr => [...fronts(pr, .07).map(f => ({ ...f, u: .32 })),
      ...skirtPanels(pr).filter(p => p.role === 'front').flatMap(host => [{ host, u: .28, v: .62 }, { host, u: .72, v: .62 }])],
    () => ({ ...rect(150, 165, 40) }), 'M10 10v16c0 4 2 6 6 6h8c4 0 6-2 6-6V10z'),
  pocketItem('pointed', 'Pointed pocket', 'Patch pocket with a shield point, as on jeans',
    pr => [...fronts(pr, .07).map(f => ({ ...f, u: .32 })),
      ...skirtPanels(pr).filter(p => p.role === 'front').flatMap(host => [{ host, u: .28, v: .62 }, { host, u: .72, v: .62 }])],
    () => ({ points: [{ x: -72, y: 80 }, { x: -72, y: -45 }, { x: 0, y: -82 }, { x: 72, y: -45 }, { x: 72, y: 80 }], names: ['pocket-side', 'pocket-bottom', 'pocket-bottom', 'pocket-side', 'pocket-top'], open: [4] }),
    'M10 8h20v18l-10 8-10-8z'),
  pocketItem('chest', 'Chest pocket', 'Small, on the left chest',
    pr => fronts(pr, .215).map(f => ({ ...f, u: .7 })),
    () => ({ ...rect(105, 125) }), 'M20 12h12v14H20z M6 6h28v30H6z'),
  pocketItem('kangaroo', 'Kangaroo pocket', 'Hoodie pouch, open at the sides',
    pr => fronts(pr, .05).map(f => ({ ...f, u: .5 })),
    (pr, host) => { const w = bbox(host).w * .62, hh = pr.avatar.height * .12;
      return { points: [{ x: -w / 2 + hh * .45, y: hh / 2 }, { x: -w / 2, y: -hh / 2 }, { x: w / 2, y: -hh / 2 }, { x: w / 2 - hh * .45, y: hh / 2 }], names: ['pocket-opening', 'pocket-bottom', 'pocket-opening', 'pocket-top'], open: [0, 2] }; },
    'M14 16h12l6 14H8z'),
  pocketItem('back', 'Back pockets', 'One on each seat',
    pr => legs(pr).filter(p => p.role === 'back').map(host => ({ host, u: host.stockPlacement?.side > 0 ? .55 : .45, v: vAt(host, pr.avatar.height * .03) })),
    () => ({ points: [{ x: -70, y: 75 }, { x: -62, y: -55 }, { x: 0, y: -80 }, { x: 62, y: -55 }, { x: 70, y: 75 }], names: ['pocket-side', 'pocket-bottom', 'pocket-bottom', 'pocket-side', 'pocket-top'], open: [4] }),
    'M12 10h16l-2 16-6 4-6-4z'),
  pocketItem('cargo', 'Cargo pockets', 'Big pockets on the outer thighs',
    pr => legs(pr).filter(p => p.role === 'front').map(host => ({ host, u: .78, v: vAt(host, -pr.avatar.height * .13) })),
    () => ({ ...rect(150, 190) }), 'M12 12h16v20H12z M12 12l-1-4h18l-1 4'),
];

// ------------------------------------------------------------------ body shapes (tops)
/** Named points of a bodice: underarm, waist, hip and hem on each side (the start points of Form's side edges). */
function sidePoints(b) {
  const n = b.points.length, start = name => edge(b, name), end = name => { const i = edge(b, name); return i < 0 ? -1 : (i + 1) % n; };
  // A drafted dress names its side upper (underarm to waist), middle (to the hip) and lower (to the hem).
  if (start('right-side-upper') >= 0) return { right: { underarm: start('right-side-upper'), waist: start('right-side-middle'), hip: start('right-side-lower'), hem: end('right-side-lower') },
    left: { underarm: end('left-side-upper'), waist: start('left-side-upper'), hip: start('left-side-middle'), hem: start('left-side-lower') } };
  return { right: { underarm: start('right-side-chest'), waist: start('right-side-waist'), hip: start('right-side-hem'), hem: start('hem') },
    left: { underarm: end('left-side-chest'), waist: start('left-side-chest'), hip: start('left-side-waist'), hem: start('left-side-hem') } };
}
const fullSides = b => ['right', 'left'].every(side => Object.values(sidePoints(b)[side]).every(i => i >= 0));
// A drafted top's side is one edge, underarm to hem: its shape is the hem corner and a curve along it.
const oneSide = b => edge(b, 'right-side') >= 0 && edge(b, 'left-side') >= 0;
/** Reshapes a one-edge side (drafted T-shirt, hoodie, crewneck): `wy` is the body's waist on the pattern. */
function shapeOneSide(pr, b, id, wy) {
  const n = b.points.length, rs = edge(b, 'right-side'), ls = edge(b, 'left-side');
  const at = { right: { U: rs, H: (rs + 1) % n, e: rs }, left: { U: (ls + 1) % n, H: ls, e: ls } };
  const base = b.bank?.sideBase || Object.fromEntries(Object.entries(at).map(([side, k]) => [side, { U: { x: Math.abs(b.points[k.U].x), y: b.points[k.U].y }, H: { x: Math.abs(b.points[k.H].x), y: b.points[k.H].y } }]));
  const pts = b.points.map(q => ({ ...q })), curves = (b.curves || []).filter(c => c.edgeIndex !== rs && c.edgeIndex !== ls);
  for (const [side, k] of Object.entries(at)) {
    const { U, H } = base[side], sign = side === 'right' ? -1 : 1, y = clamp(wy, H.y + 40, U.y - 40), along = t => U.x + (H.x - U.x) * (U.y - t) / ((U.y - H.y) || 1);
    let h = H;
    if (id === 'boxy') h = { x: U.x, y: H.y };
    // Flared, the hem corner is raised so the hem still meets the side at about a right angle (else it juts out as a point).
    else if (id === 'swing') h = { x: H.x * 1.25, y: H.y + H.x * .25 * .45 };
    else if (id === 'longline') h = { x: H.x * 1.03, y: H.y - 100 };
    else if (id === 'cropped') { const cy = Math.min(U.y - 80, wy + 40); h = { x: along(cy) * 1.02, y: cy }; }
    pts[k.U] = { x: sign * U.x, y: U.y }; pts[k.H] = { x: sign * h.x, y: h.y };
    if (id === 'fitted') {
      // In to the body's waist and 3 cm, never wider than the side was there: both control points at the waist, placed
      // so the curve passes through that point half way along.
      const want = Math.min(along(y) * .97, Math.max((pr.avatar.waist || 760) / 4 + 30, U.x * .72)), cx = (8 * want - U.x - h.x) / 6, cy = (8 * y - U.y - h.y) / 6;
      curves.push({ edgeIndex: k.e, c1: { x: sign * cx, y: cy }, c2: { x: sign * cx, y: cy } });
    }
  }
  return { ...b, points: pts.map(q => ({ x: r1(q.x), y: r1(q.y) })), curves, bank: { ...(b.bank || {}), body: id, sideBase: base } };
}
const BODIES = [
  ['straight', 'Straight', 'As drafted to the model', null],
  ['boxy', 'Boxy', 'Chest width all the way down', (q, s) => ({ waist: { x: s.underarm.x }, hip: { x: s.underarm.x }, hem: { x: s.underarm.x } })],
  ['fitted', 'Fitted', 'Shaped in at the waist', (q, s) => ({ waist: { x: s.waist.x * .9 } })],
  ['swing', 'Swing', 'Flares out to the hem', (q, s) => ({ hem: { x: s.hip.x * 1.28 } })],
  ['cropped', 'Cropped', 'Ends above the waist', (q, s) => ({ hip: { x: s.waist.x * 1.01, y: s.waist.y - 24 }, hem: { x: s.waist.x * 1.02, y: s.waist.y - 40 } })],
  ['longline', 'Longline', 'Ten centimetres longer', (q, s) => ({ hem: { x: s.hem.x * 1.03, y: s.hem.y - 100 } })],
];
function bodyItem([id, name, note, change]) {
  return {
    id: 'body-' + id, cat: 'bodies', name, note, icon: bodyIcon(id),
    current: pr => bodices(pr).length >= 2 && (bodices(pr)[0].bank?.body || 'straight') === id,
    check: pr => bodices(pr).length < 2 ? 'Body shapes are for tops.' : isSeamed(pr) ? 'This top is cut at the waist: shape its skirt under Legs & skirts, or take the waist seam out first.' : bodices(pr).some(b => !fullSides(b) && !oneSide(b)) ? 'Body shapes work on a block’s side seams: on a drawn top, drag its side points instead.' : pr.kind === 'dress' && (id === 'cropped' || id === 'longline') ? 'Lengthen or shorten a dress with the Length steps under Size & fit.' : null,
    apply(pr, F) {
      // The body's waist on the pattern: a back waist length (a quarter of the height) below the top of the front.
      const front = bodices(pr).find(b => b.role === 'front'), wy = front ? Math.max(...front.points.map(q => q.y)) - (pr.avatar.height || 1700) * .25 : 0;
      const before = new Map(bodices(pr).map(b => [b.id, Math.min(...b.points.map(q => q.y))]));
      for (const b of bodices(pr)) {
        if (!fullSides(b) && oneSide(b)) { const shaped = shapeOneSide(pr, b, id, wy); pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? shaped : p) }; continue; }
        // The side points as first drafted are kept, so styles never compound (boxy, then fitted, is fitted).
        const ix = sidePoints(b), pts = b.points.map(q => ({ ...q }));
        const base = b.bank?.bodyBase || Object.fromEntries(['right', 'left'].map(side => [side, Object.fromEntries(Object.entries(ix[side]).map(([k, i]) => [k, i >= 0 ? { x: Math.abs(b.points[i].x), y: b.points[i].y } : null]))]));
        for (const side of ['right', 'left']) {
          const s = base[side]; if (Object.values(ix[side]).some(i => i < 0) || Object.values(s).some(v => !v)) continue;
          const sign = side === 'right' ? -1 : 1, d = change ? change(null, s) : {};
          for (const k of ['waist', 'hip', 'hem']) pts[ix[side][k]] = { x: sign * (d[k]?.x ?? s[k].x), y: d[k]?.y ?? s[k].y };
        }
        pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? { ...p, points: pts.map(q => ({ x: r1(q.x), y: r1(q.y) })), curves: p.curves?.filter(c => !/side|^hem$/.test(p.edgeNames[c.edgeIndex])), bank: { ...(p.bank || {}), body: id, bodyBase: base } } : p) };
      }
      // Pockets keep their distance from the hem; one with no room left below the underarm comes off.
      let lost = 0;
      for (const b of bodices(pr)) {
        const dy = Math.min(...b.points.map(q => q.y)) - before.get(b.id); if (Math.abs(dy) < 1) continue;
        const under = Math.max(...[edge(b, 'right-side'), (edge(b, 'left-side') + 1) % b.points.length].filter(i => i >= 0).map(i => b.points[i]?.y ?? -Infinity));
        const gone = [];
        pr = { ...pr, pieces: pr.pieces.map(p => {
          const at = p.applied?.hosts?.findIndex(x => x.pieceId === b.id) ?? -1; if (at < 0) return p;
          const host = p.applied.hosts[at], oy = r1(host.oy + dy), top = Math.max(...p.points.map(q => q.y)) + oy;
          if (Number.isFinite(under) && top > under - 20) { gone.push(p.id); return p; }
          return { ...p, applied: { ...p.applied, hosts: p.applied.hosts.map((x, k) => k === at ? { ...x, oy } : x) } };
        }) };
        // A bank pocket sits at a fraction of its host's height, so it moves by itself: it only has to fit.
        for (const p of pr.pieces) if (p.place?.host === b.id && Number.isFinite(under) && bbox(p).h > (under - Math.min(...b.points.map(q => q.y))) * .85) gone.push(p.id);
        if (gone.length) { lost += gone.length; pr = removePieces(pr, gone); }
      }
      // A drafted hem band is cut again to the new hem (the bank's own bands are kept to their edges below).
      const drafted = pr.pieces.find(p => p.part === 'hemband' && !p.bank);
      if (drafted && id !== 'straight') { const h = Math.round(bbox(drafted).h); pr = removePieces(pr, [drafted.id]); pr = addHemBand(F, pr, h); }
      const hem = bodices(pr)[0]?.bank?.hem; if (hem && hem !== 'straight') pr = setHem(pr, hem);
      pr = refreshBands(F, pr);
      return { project: finish(F, pr), message: `${name} body: front and back side seams reshaped together${lost ? `; the pocket${lost > 1 ? 's' : ''} came off (no room left)` : ''}.` };
    },
  };
}

// ------------------------------------------------------------------ legs and skirts
const LEGS = [
  // id, name, note, hem (× drafted), knee (× drafted): a leg is shaped down its whole length, not only at the hem.
  ['straight', 'Straight leg', 'As drafted', 1, 1], ['tapered', 'Tapered leg', 'Narrows to the ankle', .74, .86],
  ['wide', 'Wide leg', 'Full to the hem', 1.55, 1.22], ['flared', 'Flared leg', 'Wider at the hem than the hip', 1.9, .96],
];
function legItem([id, name, note, k, kk]) {
  return {
    id: 'leg-' + id, cat: 'legs', name, note, icon: legIcon(k),
    current: pr => legs(pr).length > 0 && (legs(pr)[0].bank?.leg || 'straight') === id,
    check: pr => legs(pr).length ? null : 'For trousers and shorts.',
    apply(pr, F) {
      for (const p of legs(pr)) {
        const h = edge(p, 'hem'); if (h < 0) continue;
        const n = p.points.length, a = h, b = (h + 1) % n, base = p.bank?.legBase || [p.points[a], p.points[b]].map(q => ({ ...q }));
        const mid = (base[0].x + base[1].x) / 2, half = Math.abs(base[1].x - base[0].x) / 2 * k;
        const pts = p.points.map(q => ({ ...q })); pts[a] = { x: r1(mid + Math.sign(base[0].x - mid) * half), y: base[0].y }; pts[b] = { x: r1(mid + Math.sign(base[1].x - mid) * half), y: base[1].y };
        // The knee: where the inseam's lower part and the outseam's middle part start (trousers; shorts have none).
        const ki = p.edgeNames.findIndex(e => /inseam-lower$/.test(e)), ko = p.edgeNames.findIndex(e => /outseam-middle$/.test(e));
        const knee = ki >= 0 && ko >= 0 ? (p.bank?.kneeBase || [p.points[ki], p.points[ko]].map(q => ({ ...q }))) : null;
        if (knee) { const km = (knee[0].x + knee[1].x) / 2; [ki, ko].forEach((i, t) => { pts[i] = { x: r1(km + (knee[t].x - km) * kk), y: knee[t].y }; }); }
        pr = { ...pr, pieces: pr.pieces.map(x => x.id === p.id ? { ...x, points: pts, bank: { ...(x.bank || {}), leg: id, legBase: base, ...(knee ? { kneeBase: knee } : {}) } } : x) };
      }
      return { project: finish(F, pr), message: `${name}: every leg panel's hem recut, inseams and outseams still match.` };
    },
  };
}
const SKIRTS = [['aline', 'A-line skirt', 'As drafted', 1], ['pencil', 'Pencil skirt', 'Straight down from the hip', .74], ['flared', 'Flared skirt', 'Full and swinging', 1.6], ['full', 'Full skirt', 'Very full hem', 2.2], ['gathered', 'Gathered skirt', 'Full, gathered into the waist', 1.5]];
function skirtItem([id, name, note, k]) {
  return {
    id: 'skirt-' + id, cat: 'legs', name, note, icon: skirtIcon(k),
    current: pr => skirtPanels(pr).length > 0 && (skirtPanels(pr)[0].bank?.skirt || 'aline') === id,
    check: pr => skirtPanels(pr).length ? null : 'For skirts, and dresses with a waist seam (Body › Waist seam).',
    apply(pr, F) {
      pr = shapeSkirts(F, pr, id);
      const g = SKIRT_CUT[id]?.top > 1.05;
      return { project: finish(F, pr), message: `${name}: front and back recut together${g ? `, ${SKIRT_CUT[id].top}× the waist, gathered onto it` : ''}.` };
    },
  };
}

// ------------------------------------------------------------------ waist seams, peplums, skirts on a bodice
// A top or dress cut across at the waist: the bodice keeps its id (and everything sewn to it above the waist), the
// part below becomes a skirt panel (`part` skirt-front / skirt-back, `cutFrom` the bodice it came from, which regrade
// grades it by), sewn back on along the new edges 'waist-seam' (bodice) and 'waist-join' (skirt). Side seams cut in two
// are sewn in two. The skirt styles in Legs & skirts then shape the skirt, and the gathered and peplum styles widen its
// top as well: the seam's `stated` ratio is the gathering, and the cloth gathers it (the seam pairs points by share).
const bezAt = (a, c1, c2, b, t) => { const u = 1 - t; return { x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y }; };
const lerp = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
/** A cubic cut at t (de Casteljau): the two halves' control points and the point between them. */
function splitCubic(a, c1, c2, b, t) { const p = lerp(a, c1, t), q = lerp(c1, c2, t), r = lerp(c2, b, t), s = lerp(p, q, t), u = lerp(q, r, t), m = lerp(s, u, t); return { left: { c1: p, c2: s }, m, right: { c1: u, c2: r } }; }
/** Where an edge crosses the height y: { t, q } or null. */
function crossAt(p, e, y) {
  const n = p.points.length, a = p.points[e], b = p.points[(e + 1) % n], c = p.curves?.find(x => x.edgeIndex === e);
  if ((Math.max(a.y, b.y) < y - .5) || (Math.min(a.y, b.y) > y + .5)) return null;
  const at = t => c ? bezAt(a, c.c1, c.c2, b, t) : lerp(a, b, t);
  let lo = 0, hi = 1; const up = at(1).y > at(0).y;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if ((at(m).y < y) === up) lo = m; else hi = m; }
  const t = (lo + hi) / 2; return t > .005 && t < .995 ? { t, q: at(t) } : null;
}
const SIDE = /^(right|left)-side/;
/** The two side points at the waist of a bodice (indices), adding points on its side edges where there are none. */
function waistPoints(p, wy) {
  let piece = { ...p, points: p.points.map(q => ({ ...q })), edgeNames: p.edgeNames.slice(), curves: (p.curves || []).map(c => ({ ...c })) };
  const origin = piece.points.map((_, i) => ({ e: i, half: null })); // new edge k came from old edge origin[k].e
  const found = {}, added = {};
  for (const side of ['right', 'left']) {
    const n = piece.points.length;
    // A corner already within 15 mm of the waist, on the side.
    let best = -1, far = 15;
    for (let i = 0; i < n; i++) { const before = piece.edgeNames[(i + n - 1) % n], after = piece.edgeNames[i]; if (!(SIDE.test(before) && SIDE.test(after)) || !before.startsWith(side) || Math.sign(piece.points[i].x) !== (side === 'right' ? -1 : 1)) continue; const d = Math.abs(piece.points[i].y - wy); if (d < far) { far = d; best = i; } }
    if (best >= 0) { found[side] = best; continue; }
    const e = piece.edgeNames.findIndex((nm, i) => nm.startsWith(side + '-side') && crossAt(piece, i, wy)); if (e < 0) return null;
    const a = piece.points[e], b = piece.points[(e + 1) % n], c = piece.curves.find(x => x.edgeIndex === e), { t, q } = crossAt(piece, e, wy);
    const at = e + 1, shift = i => i >= at ? i + 1 : i;
    piece.curves = piece.curves.filter(x => x !== c).map(x => ({ ...x, edgeIndex: shift(x.edgeIndex) }));
    if (c) { const s = splitCubic(a, c.c1, c.c2, b, t); piece.curves.push({ edgeIndex: e, ...s.left }, { edgeIndex: at, ...s.right }); }
    piece.points.splice(at, 0, { x: r1(q.x), y: r1(wy) }); piece.edgeNames.splice(at, 0, piece.edgeNames[e]);
    origin.splice(at, 0, { e: origin[e].e, half: 'lower' }); origin[e] = { e: origin[e].e, half: 'upper' };
    for (const s of ['right', 'left']) if (found[s] != null) found[s] = shift(found[s]);
    found[side] = at; added[side] = r3(t);
  }
  return { piece, origin, right: found.right, left: found.left, added };
}
/** Cuts one bodice at the waist: { bodice, skirt, map(oldEdge) → [{ piece, edge, upper }] }. */
function cutPiece(p, wy) {
  const w = waistPoints(p, wy); if (!w) return null;
  const { piece, origin, right, left, added } = w, n = piece.points.length;
  // Round the outline: right waist point, down the right side, hem, up the left side to the left waist point is the skirt.
  const walk = (from, to) => { const out = []; for (let i = from; ; i = (i + 1) % n) { out.push(i); if (i === to) break; } return out; };
  const low = walk(right, left), high = walk(left, right);
  if (high.some(i => /^shoulder|^neck|^attach/.test(piece.edgeNames[i])) === false) return null; // not a bodice
  const make = (idx, closing) => {
    const pts = idx.map(i => piece.points[i]), names = idx.map((i, k) => k === idx.length - 1 ? closing : piece.edgeNames[i]);
    const curves = piece.curves.filter(c => idx.indexOf(c.edgeIndex) >= 0 && idx.indexOf(c.edgeIndex) < idx.length - 1).map(c => ({ ...c, edgeIndex: idx.indexOf(c.edgeIndex) }));
    return { pts, names, curves, from: idx.map((i, k) => k === idx.length - 1 ? null : origin[i]) };
  };
  const top = make(high, 'waist-seam'), bot = make(low, 'waist-join');
  // Keep Form's order on the bodice (edge 0 the right shoulder) where there is one.
  const rot = Math.max(0, top.names.indexOf('shoulder-right')), turn = (a, k) => [...a.slice(k), ...a.slice(0, k)], m = top.pts.length;
  const T = { pts: turn(top.pts, rot), names: turn(top.names, rot), from: turn(top.from, rot), curves: top.curves.map(c => ({ ...c, edgeIndex: (c.edgeIndex - rot + m) % m })) };
  const skirtPart = p.role === 'back' ? 'skirt-back' : 'skirt-front';
  const bodice = { ...p, points: T.pts.map(q => ({ x: r1(q.x), y: r1(q.y) })), edgeNames: T.names, curves: T.curves.length ? T.curves : undefined, notches: undefined,
    edgeAllowance: undefined, bank: { ...(p.bank || {}), waist: true, ...(Object.keys(added).length ? { waistAdded: added } : {}) } };
  const skirt = newPiece(p.role === 'back' ? 'Skirt back' : 'Skirt front', p.role, bot.pts, bot.names, { curves: bot.curves.length ? bot.curves : undefined, part: skirtPart, cutFrom: p.id,
    stockPlacement: { region: 'torso' }, seamAllowance: p.seamAllowance ?? 10, grainAngle: p.grainAngle || 0, cutQuantity: p.cutQuantity || 1, mirror: !!p.mirror, bank: { skirt: 'aline', onBodice: p.id, ...(p.bank?.opening ? { opening: p.bank.opening } : {}) } });
  const map = new Map();
  T.from.forEach((o, k) => { if (o) (map.get(o.e) || map.set(o.e, []).get(o.e)).push({ piece: bodice.id, edge: k, upper: true }); });
  bot.from.forEach((o, k) => { if (o) (map.get(o.e) || map.set(o.e, []).get(o.e)).push({ piece: skirt.id, edge: k, upper: false }); });
  return { bodice, skirt, map };
}
const waistY = pr => (pr.avatar?.height || 1700) * .115;
/** Why a top cannot be cut at the waist, or null. */
const neckFoot = b => { const r = neckRun(b); if (!r) return Infinity; let lo = Infinity; for (let i = r[0]; ; i = (i + 1) % b.points.length) { lo = Math.min(lo, b.points[i].y, b.points[(i + 1) % b.points.length].y); if (i === r[1]) break; } return lo; };
const uncut = pr => bodices(pr).some(b => Math.min(...b.points.map(q => q.y)) > waistY(pr) - 50) ? 'This top ends above the waist.' : bodices(pr).some(b => neckFoot(b) < waistY(pr) + 45) ? 'The neckline reaches the waist: pick a shallower neckline first.' : bodices(pr).some(b => !cutPiece(b, waistY(pr))) ? 'A waist seam needs side seams that cross the waist (a top from one of the blocks; on a drawn top, cut it by hand).' : null;
const isSeamed = pr => bodices(pr).some(b => b.bank?.waist);
const skirtsOn = pr => pr.pieces.filter(p => p.bank?.onBodice);
/** The bodices cut at the waist and their skirts sewn on. */
function seamWaist(F, pr) {
  const cuts = new Map();
  for (const b of bodices(pr)) { const c = cutPiece(b, waistY(pr)); if (!c) throw new Error(`${b.name} does not reach the waist.`); cuts.set(b.id, c); }
  if (cuts.size < 2) throw new Error('A waist seam needs a front and a back.');
  const seams = [];
  for (const s of pr.seams) {
    const ends = [s.a, s.b].map(x => cuts.has(x.pieceId) ? (cuts.get(x.pieceId).map.get(x.edgeIndex) || []).map(m => ({ pieceId: m.piece, edgeIndex: m.edge, upper: m.upper })) : [{ pieceId: x.pieceId, edgeIndex: x.edgeIndex, upper: null }]);
    if (!ends[0].length || !ends[1].length) continue;
    if (ends[0].length === 1 && ends[1].length === 1) { seams.push({ ...s, a: { pieceId: ends[0][0].pieceId, edgeIndex: ends[0][0].edgeIndex }, b: { pieceId: ends[1][0].pieceId, edgeIndex: ends[1][0].edgeIndex } }); continue; }
    // An edge cut in two: the upper halves sewn together, and the lower ones.
    for (const half of [true, false]) { const a = ends[0].find(e => e.upper === half || e.upper === null), b = ends[1].find(e => e.upper === half || e.upper === null); if (a && b) seams.push({ ...s, id: half ? s.id : uid('seam'), name: s.name + (half ? ', bodice' : ', skirt'), a: { pieceId: a.pieceId, edgeIndex: a.edgeIndex }, b: { pieceId: b.pieceId, edgeIndex: b.edgeIndex } }); }
  }
  const pieces = [], graphics = [];
  for (const p of pr.pieces) { const c = cuts.get(p.id); if (!c) { pieces.push(p); continue; } pieces.push(c.bodice, c.skirt); seams.push({ ...seam(`waist, ${p.role}`, c.bodice.id, c.bodice.edgeNames.indexOf('waist-seam'), c.skirt.id, c.skirt.edgeNames.indexOf('waist-join')), kind: 'waist' }); }
  for (const g of pr.graphics || []) { const c = cuts.get(g.pieceId); graphics.push(c && g.y < waistY(pr) ? { ...g, pieceId: c.skirt.id } : g); }
  // Pockets go with the half their middle is on.
  const out = { ...pr, pieces: pieces.map(p => {
    const c = p.place?.type === 'patch' && cuts.get(p.place.host); if (!c) return p;
    const host = pr.pieces.find(x => x.id === p.place.host), hb = bbox(host), y = hb.y0 + hb.h * p.place.v, onSkirt = y < waistY(pr), nb = bbox(onSkirt ? c.skirt : c.bodice);
    return { ...p, place: { ...p.place, host: onSkirt ? c.skirt.id : c.bodice.id, u: r3(clamp((hb.x0 + hb.w * p.place.u - nb.x0) / (nb.w || 1), .1, .9)), v: r3(clamp((y - nb.y0) / (nb.h || 1), .1, .9)) } };
  }), seams, graphics: pr.graphics ? graphics : pr.graphics };
  return out;
}
/** A piece's points renumbered to start at point k (its outline unchanged): curves and seams follow. */
function rotatePiece(pr, id, k) {
  const p = pr.pieces.find(x => x.id === id), n = p.points.length; if (!k) return pr;
  const at = i => (i - k + n) % n, turn = a => [...a.slice(k), ...a.slice(0, k)];
  const next = { ...p, points: turn(p.points), edgeNames: turn(p.edgeNames), curves: p.curves?.map(c => ({ ...c, edgeIndex: at(c.edgeIndex) })), edgeAllowance: p.edgeAllowance ? turn(p.edgeAllowance) : p.edgeAllowance, notches: p.notches?.map(x => ({ ...x, edgeIndex: at(x.edgeIndex) })) };
  const re = e => e.pieceId === id ? { ...e, edgeIndex: at(e.edgeIndex) } : e;
  return { ...pr, pieces: pr.pieces.map(x => x.id === id ? next : x), seams: pr.seams.map(s => ({ ...s, a: re(s.a), b: re(s.b) })) };
}
/** The skirt sewn back into its bodice: one piece again, the bodice's waist corners kept; a side point the waist seam
 *  added is taken out again and its two halves made one edge (the cut curve put back whole). */
function unseamWaist(F, pr) {
  for (const sk of skirtsOn(pr)) {
    const b = pr.pieces.find(p => p.id === sk.bank.onBodice), bi = b ? edge(b, 'waist-seam') : -1, si = edge(sk, 'waist-join');
    if (bi < 0 || si < 0) { pr = removePieces(pr, [sk.id]); continue; }
    const n = b.points.length, m = sk.points.length, pts = [], names = [], curves = [], mapB = new Map(), mapS = new Map();
    // The bodice from its left waist point (bi + 1) round to its right (bi), then the skirt from its right waist point
    // (si + 1) round to just before its left (si), which is the bodice's left waist point again.
    for (let j = 0, i = (bi + 1) % n; j < n - 1; j++, i = (i + 1) % n) { pts.push(b.points[i]); names.push(b.edgeNames[i]); mapB.set(i, names.length - 1); const c = b.curves?.find(x => x.edgeIndex === i); if (c) curves.push({ edgeIndex: names.length - 1, c1: c.c1, c2: c.c2 }); }
    pts.push(b.points[bi]);
    for (let j = 0, i = (si + 1) % m; j < m - 1; j++, i = (i + 1) % m) { if (j) pts.push(sk.points[i]); names.push(sk.edgeNames[i]); mapS.set(i, names.length - 1); const c = sk.curves?.find(x => x.edgeIndex === i); if (c) curves.push({ edgeIndex: names.length - 1, c1: c.c1, c2: c.c2 }); }
    let piece = { ...b, points: pts.map(q => ({ ...q })), edgeNames: names, curves, bank: (({ waist, waistAdded, ...rest }) => rest)(b.bank || {}) };
    let seams = pr.seams.filter(s => !((s.a.pieceId === b.id && s.a.edgeIndex === bi) || (s.b.pieceId === b.id && s.b.edgeIndex === bi))).map(s => {
      const re = x => x.pieceId === b.id ? { pieceId: b.id, edgeIndex: mapB.get(x.edgeIndex) } : x.pieceId === sk.id ? { pieceId: b.id, edgeIndex: mapS.get(x.edgeIndex) } : x;
      return { ...s, a: re(s.a), b: re(s.b) };
    }).filter(s => s.a.edgeIndex != null && s.b.edgeIndex != null);
    pr = { ...pr, pieces: pr.pieces.filter(p => p.id !== sk.id).map(p => p.id === b.id ? piece : p), seams, graphics: pr.graphics?.map(g => g.pieceId === sk.id ? { ...g, pieceId: b.id } : g) };
    pr = { ...pr, pieces: pr.pieces.map(p => p.place?.host === sk.id ? { ...p, place: { ...p.place, host: b.id } } : p) };
    pr = rotatePiece(pr, b.id, Math.max(0, piece.edgeNames.indexOf('shoulder-right')));
    // A side point the seam added: the two edges round it (the same name) joined again.
    for (const side of ['right', 'left']) {
      const t = b.bank?.waistAdded?.[side]; if (t == null) continue;
      piece = pr.pieces.find(p => p.id === b.id); const N = piece.points.length;
      const k = piece.points.findIndex((q, i) => Math.abs(q.y - waistY(pr)) < 1.5 && Math.sign(q.x) === (side === 'right' ? -1 : 1) && piece.edgeNames[i] === piece.edgeNames[(i + N - 1) % N] && SIDE.test(piece.edgeNames[i]));
      if (k < 0) continue;
      const e0 = (k + N - 1) % N, a = piece.points[e0], c = piece.points[(k + 1) % N], h1 = piece.curves?.find(x => x.edgeIndex === e0), h2 = piece.curves?.find(x => x.edgeIndex === k);
      const whole = h1 && h2 ? { c1: { x: r1(a.x + (h1.c1.x - a.x) / t), y: r1(a.y + (h1.c1.y - a.y) / t) }, c2: { x: r1(c.x + (h2.c2.x - c.x) / (1 - t)), y: r1(c.y + (h2.c2.y - c.y) / (1 - t)) } } : null;
      const keep = [...piece.points.keys()].filter(i => i !== k), at = i => keep.indexOf(i);
      const next = { ...piece, points: keep.map(i => piece.points[i]), edgeNames: keep.map(i => piece.edgeNames[i]),
        curves: [...(piece.curves || []).filter(x => x.edgeIndex !== e0 && x.edgeIndex !== k).map(x => ({ ...x, edgeIndex: at(x.edgeIndex) })), ...(whole ? [{ edgeIndex: at(e0), ...whole }] : [])] };
      // Its two seams (the same two pieces) become one again.
      const onK = s => (s.a.pieceId === b.id && s.a.edgeIndex === k) || (s.b.pieceId === b.id && s.b.edgeIndex === k);
            pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? next : p), seams: pr.seams.filter(s => !onK(s)).map(s => ({ ...s, a: s.a.pieceId === b.id ? { ...s.a, edgeIndex: at(s.a.edgeIndex) } : s.a, b: s.b.pieceId === b.id ? { ...s.b, edgeIndex: at(s.b.edgeIndex) } : s.b, name: s.name.replace(/, bodice$/, '') })) };
    }
  }
  // The partner bodice's added points go in a second pass (its own skirt is gone by now): by the same rule.
  return pr;
}

// Skirt styles for a skirt on a bodice or a skirt block: how full the top is (× the bodice's waist), hem (× the top), and length.
const WAIST = {
  id: 'body-waist', cat: 'bodies', name: 'Waist seam', note: 'Bodice and skirt cut apart at the waist', icon: 'M11 4h18l-3 14H14z M14 18h12l6 18H8z',
  current: pr => isSeamed(pr),
  check: pr => bodices(pr).length < 2 ? 'For tops and dresses.' : isSeamed(pr) ? 'It has a waist seam already (No waist seam takes it out).' : uncut(pr),
  apply(pr, F) { pr = seamWaist(F, pr); return { project: finish(F, pr), message: 'Cut at the waist: a bodice and a skirt, front and back, sewn together again. Pick a skirt style under Legs & skirts.', select: skirtsOn(pr)[0]?.id }; },
};
const NO_WAIST = {
  id: 'body-nowaist', cat: 'bodies', name: 'No waist seam', note: 'Bodice and skirt in one piece', icon: 'M11 4h18l-2 14 5 18H8l5-18z',
  current: pr => bodices(pr).length >= 2 && !isSeamed(pr),
  check: pr => !isSeamed(pr) ? 'There is no waist seam.' : null,
  apply(pr, F) { pr = unseamWaist(F, shapeSkirts(F, pr, 'aline')); return { project: finish(F, pr), message: 'The waist seam is gone: front and back are one piece each again, the skirt as it was first cut.' }; },
};
const PEPLUM = {
  id: 'body-peplum', cat: 'bodies', name: 'Peplum', note: 'A short flared skirt from the waist', icon: 'M12 4h16l-2 18H14z M14 22h12l8 10H6z',
  current: pr => skirtsOn(pr).some(p => p.bank?.skirt === 'peplum'),
  check: pr => bodices(pr).length < 2 ? 'For tops.' : pr.kind === 'dress' && !isSeamed(pr) ? 'A dress is long: give it a waist seam and pick a skirt style instead.' : !isSeamed(pr) ? uncut(pr) : null,
  apply(pr, F) {
    if (!isSeamed(pr)) pr = seamWaist(F, pr);
    pr = shapeSkirts(F, pr, 'peplum');
    return { project: finish(F, pr), message: 'Peplum: the body is cut at the waist and a short flared skirt sewn on.', select: skirtsOn(pr)[0]?.id };
  },
};
// How each skirt style cuts a panel from the skirt as first cut (`shapeBase`), so styles never compound:
// hem (× the drafted hem's width), top (× the waist; > 1 is gathered), length (mm below the waist; 0 keeps it).
const SKIRT_CUT = {
  // `sector`: cut as part of a ring (sectorSkirt in lab-blocks.mjs), so the flare falls evenly all round.
  aline: null, pencil: { hem: .74 }, flared: { hem: 1.6, sector: true }, full: { hem: 2.2, sector: true },
  gathered: { top: 1.6, hemOfTop: 1.08 }, peplum: { hemOfTop: 1.9, length: 165, sector: true },
};
/** The panel's waist corners and hem corners by edge name, in the panel's own order. */
function skirtCorners(p) {
  const n = p.points.length, w = p.edgeNames.findIndex(x => x === 'waist-join' || x === 'waist' || x === 'waist-seam'), h = edge(p, 'hem');
  return w < 0 || h < 0 ? null : { w0: w, w1: (w + 1) % n, h0: h, h1: (h + 1) % n };
}
/** Side seams between the skirt front and back, sewn again edge by edge (by name) after their outlines changed. */
function resewSkirtSides(pr, f, k) {
  const sides = n => /^(right|left)-/.test(n) && n !== 'waist-join';
  let seams = pr.seams.filter(s => !((s.a.pieceId === f.id && s.b.pieceId === k.id) || (s.a.pieceId === k.id && s.b.pieceId === f.id)));
  const used = new Set();
  f.edgeNames.forEach((n, i) => { if (!sides(n)) return; const j = k.edgeNames.findIndex((m, jj) => m === n && !used.has(jj)); if (j < 0) return; used.add(j); seams.push({ ...seam(`${n.split('-')[0]} side, skirt`, f.id, i, k.id, j), kind: 'side' }); });
  return { ...pr, seams };
}
function shapeSkirts(F, pr, style) {
  const cut = SKIRT_CUT[style], panels = skirtPanels(pr);
  for (const p0 of panels) {
    const base = p0.bank?.shapeBase || { points: p0.points.map(q => ({ ...q })), edgeNames: p0.edgeNames.slice(), curves: (p0.curves || []).map(c => ({ ...c })) };
    let p = { ...p0, points: base.points.map(q => ({ ...q })), edgeNames: base.edgeNames.slice(), curves: base.curves.map(c => ({ ...c })) };
    const c = skirtCorners(p); if (!c) continue;
    const W0 = p.points[c.w0], W1 = p.points[c.w1], H0 = p.points[c.h0], H1 = p.points[c.h1], hemW = Math.max(Math.abs(H0.x), Math.abs(H1.x)), top = Math.max(Math.abs(W0.x), Math.abs(W1.x));
    const ring = cut?.sector && sectorSkirt(base, cut);
    if (ring) p = { ...p, ...ring };
    else if (cut?.top || cut?.length) {
      // A new panel: straight sides from the (widened) waist to the hem.
      const wt = top * (cut.top || 1), hemY = cut.length ? Math.max(W0.y, W1.y) - cut.length : Math.min(H0.y, H1.y), wh = Math.max(wt * (cut.hemOfTop || 1), cut.length ? 0 : hemW * .9);
      // In the panel's own turning: hem corners h0 → h1, waist corners w0 → w1; whichever hem corner is on the right comes first.
      const right = q => q.x < 0, wR = right(W0) ? W0 : W1;
      // The four corners in order round: waist right, hem right, hem left, waist left (the dress skirt's and the skirt block's own order).
      const pts = [{ x: -wt, y: wR.y }, { x: -wh, y: hemY }, { x: wh, y: hemY }, { x: wt, y: (right(W0) ? W1 : W0).y }];
      const names = ['right-side', 'hem', 'left-side', p.edgeNames[c.w0]];
      const curves = [];
      // The waist a little lower at the middle front and back, as it was cut; the hem curved to hang level where it flares.
      const dip = Math.max(0, Math.max(W0.y, W1.y) - Math.min(...base.points.filter(q => Math.abs(q.x) < top * .2).map(q => q.y).concat([W0.y])));
      if (cut.curve) { const d = (wh - wt) * (cut.length ? .16 : .1); curves.push({ edgeIndex: 1, c1: { x: -wh * .45, y: hemY - d }, c2: { x: wh * .45, y: hemY - d } }); }
      if (dip > 1) curves.push({ edgeIndex: 3, c1: { x: wt * .5, y: pts[3].y - dip }, c2: { x: -wt * .5, y: pts[0].y - dip } });
      p = { ...p, points: pts.map(q => ({ x: r1(q.x), y: r1(q.y) })), edgeNames: names, curves };
    } else if (cut) {
      const w = Math.max(top * .98, hemW * cut.hem);
      p.points[c.h0] = { x: r1(Math.sign(H0.x) * w), y: H0.y }; p.points[c.h1] = { x: r1(Math.sign(H1.x) * w), y: H1.y };
      p.curves = p.curves.filter(x => x.edgeIndex !== c.h0);
      if (cut.curve) p.curves.push({ edgeIndex: c.h0, c1: { x: p.points[c.h0].x * .4, y: p.points[c.h0].y - w * .08 }, c2: { x: p.points[c.h1].x * .4, y: p.points[c.h1].y - w * .08 } });
    }
    const next = { ...p, curves: p.curves.length ? p.curves : undefined, notches: undefined, bank: { ...(({ sector, ...b }) => b)(p0.bank || {}), skirt: style, shapeBase: base, ...(ring ? { sector: { hem: cut.hem, hemOfTop: cut.hemOfTop, length: cut.length } } : {}) }, name: style === 'peplum' ? p0.name.replace(/^Skirt/, 'Peplum') : p0.name.replace(/^Peplum/, 'Skirt') };
    // Its seams: the waist by name, the sides sewn again below.
    const wi = next.edgeNames.findIndex(x => x === 'waist-join' || x === 'waist' || x === 'waist-seam'), wOld = p0.edgeNames.findIndex(x => x === 'waist-join' || x === 'waist' || x === 'waist-seam');
    pr = { ...pr, pieces: pr.pieces.map(x => x.id === p0.id ? next : x), seams: pr.seams.map(s => {
      const re = e => e.pieceId === p0.id && e.edgeIndex === wOld ? { ...e, edgeIndex: wi } : e;
      const s2 = { ...s, a: re(s.a), b: re(s.b) };
      // A gathered top: the seam says how much is gathered in (the skirt's edge over the bodice's or band's).
      if ((s.a.pieceId === p0.id && s.a.edgeIndex === wOld) || (s.b.pieceId === p0.id && s.b.edgeIndex === wOld)) {
        const g = cut?.top > 1.05 ? cut.top : null, was = s.gather ? s.statedBase : s.stated, out = { ...s2, gather: g || undefined, statedBase: g ? was : undefined, stated: was };
        if (g) { const A = s2.a.pieceId === p0.id ? next : pr.pieces.find(x => x.id === s2.a.pieceId), B = s2.b.pieceId === p0.id ? next : pr.pieces.find(x => x.id === s2.b.pieceId); out.stated = r3(len(F, B, s2.b.edgeIndex) / Math.max(1, len(F, A, s2.a.edgeIndex))); }
        return out;
      }
      return s2;
    }) };
  }
  const [f, k] = ['front', 'back'].map(r => skirtPanels(pr).find(p => p.role === r));
  if (f && k) pr = resewSkirtSides(pr, f, k);
  return pr;
}

// ------------------------------------------------------------------ raglan and batwing sleeves
// A raglan: the seam runs from the underarm up to the neckline. Each bodice loses a wedge (its top of armhole,
// shoulder and a little of the neckline), which is turned onto the sleeve cap it sewed to; the two wedges on a sleeve meet
// along the old shoulder seam, now a dart over the shoulder. The set-in shapes are kept (`bank.setIn`): the cloth is
// placed from them (lab-launch.mjs), and any other sleeve, neckline or hood first puts them back.
const edgeAt = (p, e) => { const n = p.points.length, c = p.curves?.find(x => x.edgeIndex === e); return { a: p.points[e], b: p.points[(e + 1) % n], c }; };
const pointOn = ({ a, b, c }, t) => c ? bezAt(a, c.c1, c.c2, b, t) : lerp(a, b, t);
/** t along an edge where a share of its length lies behind. */
function tAtShare(E, share) { const N = 60, pts = Array.from({ length: N + 1 }, (_, i) => pointOn(E, i / N)), L = [0]; for (let i = 1; i <= N; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)); const u = share * L[N]; let i = 1; while (i < N && L[i] < u) i++; return (i - 1 + (u - L[i - 1]) / ((L[i] - L[i - 1]) || 1)) / N; }
/** The sub-curve of an edge between t0 and t1 (either way round): { a, b, c1, c2 } (no c1/c2: straight). */
function subEdge(E, t0, t1) {
  const a = pointOn(E, t0), b = pointOn(E, t1); if (!E.c) return { a, b };
  const lo = Math.min(t0, t1), hi = Math.max(t0, t1), first = splitCubic(E.a, E.c.c1, E.c.c2, E.b, lo), rest = first.right, k = (hi - lo) / (1 - lo || 1), second = splitCubic(first.m, rest.c1, rest.c2, E.b, k);
  const seg = { a: first.m, b: second.m, c1: second.left.c1, c2: second.left.c2 };
  return t0 <= t1 ? seg : { a: seg.b, b: seg.a, c1: seg.c2, c2: seg.c1 };
}
const apply2 = (m, q) => ({ x: r1(m[0] * q.x + m[1] * q.y + m[4]), y: r1(m[2] * q.x + m[3] * q.y + m[5]) });
/** The rigid move (or its mirror, `flip`) taking p0 to q0 and the direction p0→p1 onto q0→q1. */
function moveOnto(p0, p1, q0, q1, flip) {
  const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x), a2 = Math.atan2(q1.y - q0.y, q1.x - q0.x);
  // A mirror in the line through p0 along p0→p1 first, then the turn.
  const F = flip ? [Math.cos(2 * a1), Math.sin(2 * a1), Math.sin(2 * a1), -Math.cos(2 * a1)] : [1, 0, 0, 1];
  const r = a2 - a1, R = [Math.cos(r), -Math.sin(r), Math.sin(r), Math.cos(r)];
  const M = [R[0] * F[0] + R[1] * F[2], R[0] * F[1] + R[1] * F[3], R[2] * F[0] + R[3] * F[2], R[2] * F[1] + R[3] * F[3]];
  const t = { x: q0.x - (M[0] * p0.x + M[1] * p0.y), y: q0.y - (M[2] * p0.x + M[3] * p0.y) };
  return [M[0], M[1], M[2], M[3], t.x, t.y];
}
const inside = (poly, q) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / ((b.y - a.y) || 1e-9) + a.x) c = !c; } return c; };
const outlineOf = p => p.points.flatMap((_, e) => { const E = edgeAt(p, e); return Array.from({ length: E.c ? 12 : 1 }, (_, i) => pointOn(E, i / (E.c ? 12 : 1))); });
const isRaglan = pr => sleeves(pr).some(s => s.bank?.raglan);
const shape = p => ({ points: p.points.map(q => ({ ...q })), edgeNames: p.edgeNames.slice(), curves: (p.curves || []).map(c => ({ ...c })) });
/** The set-in shapes back on the bodices and sleeves: seams follow by edge name, the shoulder seams are sewn again. */
/** A hood on raglan sleeves: each of its neck edges is cut where the sleeve's share of the neckline begins (from the
 *  shoulder end), and that part sewn to the sleeve's `neck-raglan-*` edge. Its set-in shape is kept (`bank.setIn`), which
 *  the launcher places from and unraglan puts back. */
function hoodOnRaglan(F, pr) {
  for (const h0 of pr.pieces.filter(p => region(p) === 'hood')) {
    let h = h0;
    for (const w of ['left', 'right']) for (const role of ['front', 'back']) {
      const i = edge(h, `attach-hood-${w}-${role}`), s = sleeves(pr).find(x => sideWord(sleeveSide(x)) === w && x.bank?.raglan), j = s ? edge(s, `neck-raglan-${role}`) : -1;
      if (i < 0 || j < 0 || edge(h, `attach-hood-${w}-${role}-sleeve`) >= 0) continue;
      const k = edge(h, `attach-hood-${w}-${role === 'front' ? 'back' : 'front'}`), E = edgeAt(h, i), L = len(F, h, i), share = Math.min(.9, len(F, s, j) / (L || 1));
      const near = (u, v) => Math.hypot(u.x - v.x, u.y - v.y) < .5, K = k >= 0 ? edgeAt(h, k) : null, fromA = K ? near(E.a, K.a) || near(E.a, K.b) : Math.abs(E.a.x) > Math.abs(E.b.x);
      const t = tAtShare(E, fromA ? share : 1 - share), P = pointOn(E, t), one = subEdge(E, 0, t), two = subEdge(E, t, 1);
      const points = [...h.points.slice(0, i + 1), { x: r1(P.x), y: r1(P.y) }, ...h.points.slice(i + 1)];
      const name = h.edgeNames[i], names = [...h.edgeNames.slice(0, i), ...(fromA ? [name + '-sleeve', name] : [name, name + '-sleeve']), ...h.edgeNames.slice(i + 1)];
      const rc = q => ({ x: r1(q.x), y: r1(q.y) }), curves = (h.curves || []).filter(c => c.edgeIndex !== i).map(c => ({ ...c, edgeIndex: c.edgeIndex > i ? c.edgeIndex + 1 : c.edgeIndex }));
      if (E.c) curves.push({ edgeIndex: i, c1: rc(one.c1), c2: rc(one.c2) }, { edgeIndex: i + 1, c1: rc(two.c1), c2: rc(two.c2) });
      const setIn = h.bank?.setIn || shape(h);
      pr = reshape(pr, h.id, points, names, { curves }); pr = { ...pr, pieces: pr.pieces.map(q => q.id === h.id ? { ...q, bank: { ...(q.bank || {}), setIn } } : q) };
      h = pr.pieces.find(q => q.id === h.id);
      pr = { ...pr, seams: [...pr.seams, seam(`hood to ${w} sleeve, ${role}`, h.id, edge(h, name + '-sleeve'), s.id, j)] }; // before the next cut, which renumbers by name
    }
  }
  return pr;
}
function unraglan(F, pr) {
  if (!isRaglan(pr)) return pr;
  const band = banked(pr, 'neckband')[0], style = band && styleOf(band), height = band?.bank?.height ?? (band ? Math.round(bbox(band).h) : 0);
  if (band) pr = dropCollars(pr);
  for (const p of [...bodices(pr), ...sleeves(pr), ...pr.pieces.filter(x => region(x) === 'hood')]) {
    const was = p.bank?.setIn; if (!was) continue;
    pr = reshape(pr, p.id, was.points, was.edgeNames, { curves: was.curves });
    pr = { ...pr, pieces: pr.pieces.map(x => x.id === p.id ? { ...x, bank: (({ setIn, raglan, ...rest }) => Object.keys(rest).length ? rest : undefined)(x.bank || {}) } : x) };
  }
  pr = { ...pr, seams: pr.seams.filter(s => !/ shoulder dart$/.test(s.name)) };
  const f = bodices(pr).find(b => b.role === 'front'), k = bodices(pr).find(b => b.role === 'back');
  for (const w of ['right', 'left']) if (f && k && edge(f, `shoulder-${w}`) >= 0 && !pr.seams.some(s => [s.a, s.b].some(x => x.pieceId === f.id && x.edgeIndex === edge(f, `shoulder-${w}`)))) pr = { ...pr, seams: [...pr.seams, seam(`${w} shoulder`, f.id, edge(f, `shoulder-${w}`), k.id, edge(k, `shoulder-${w}`))] };
  if (band) pr = readdCollar(F, pr, band, height, style);
  return pr;
}
/** Set-in sleeves made raglan. */
function raglanize(F, pr) {
  const band = banked(pr, 'neckband')[0], style = band && styleOf(band), height = band?.bank?.height ?? (band ? Math.round(bbox(band).h) : 0);
  if (band) pr = dropCollars(pr);
  const wedges = {}; // side → role → { poly, armhole, shoulder, neck, raglan, S, U }
  const bodiceNext = new Map();
  for (const b of bodices(pr)) {
    let pts = b.points.map(q => ({ ...q })), names = b.edgeNames.slice(), curves = (b.curves || []).map(c => ({ ...c }));
    const work = { ...b };
    for (const w of ['left', 'right']) {
      const cur = { ...work, points: pts, edgeNames: names, curves }, n = pts.length, ai = edge(cur, `attach-${w}-${b.role}`), si = edge(cur, `shoulder-${w}`);
      if (ai < 0 || si < 0) throw new Error(`${b.name} has no ${w} armhole and shoulder for a raglan.`);
      const A = edgeAt(cur, ai), S0 = edgeAt(cur, si), tip = [A.a, A.b].find(q => q === S0.a || q === S0.b) || ((Math.hypot(A.b.x - S0.a.x, A.b.y - S0.a.y) < .5 || Math.hypot(A.b.x - S0.b.x, A.b.y - S0.b.y) < .5) ? A.b : A.a);
      const S = tip, U = tip === A.a ? A.b : A.a, N = Math.hypot(S0.a.x - S.x, S0.a.y - S.y) < .5 ? S0.b : S0.a;
      // The neck edge that leaves N, and the raglan's point on it.
      const ni = [...cur.points.keys()].find(e => e !== si && (Math.hypot(cur.points[e].x - N.x, cur.points[e].y - N.y) < .5 || Math.hypot(cur.points[(e + 1) % n].x - N.x, cur.points[(e + 1) % n].y - N.y) < .5) && /^neck|^attach-hood/.test(cur.edgeNames[e]));
      if (ni == null) throw new Error(`${b.name} has no neckline beside its shoulder.`);
      const NE = edgeAt(cur, ni), fromN = Math.hypot(NE.a.x - N.x, NE.a.y - N.y) < .5, L = len(F, cur, ni), d = Math.min(L * .4, b.role === 'front' ? 32 : 24), tR = tAtShare(NE, fromN ? d / L : 1 - d / L), R = pointOn(NE, tR);
      const neckPart = subEdge(NE, fromN ? 0 : 1, tR), rest = subEdge(NE, tR, fromN ? 1 : 0); // N → R, and R → the neckline's other end
      // The raglan seam: from the underarm, hollow a little towards the shoulder, then straight to the neck.
      const mid = lerp(U, R, .5), toS = { x: S.x - mid.x, y: S.y - mid.y }, rag = { a: U, b: R, c1: { x: r1(U.x + (R.x - U.x) * .3 - toS.x * .06), y: r1(U.y + (R.y - U.y) * .3 - toS.y * .06) }, c2: { x: r1(U.x + (R.x - U.x) * .68 + toS.x * .04), y: r1(U.y + (R.y - U.y) * .68 + toS.y * .04) } };
      // The wedge, in bodice terms: underarm → along the old armhole → shoulder tip → neck point → raglan point → back down the raglan.
      const arm = U === A.a ? { a: A.a, b: A.b, c1: A.c?.c1, c2: A.c?.c2 } : { a: A.b, b: A.a, c1: A.c?.c2, c2: A.c?.c1 };
      (wedges[w] ||= {})[b.role] = { arm, S, U, N, R, neck: neckPart, rag, bodice: b.id };
      // The bodice: the armhole, shoulder and the first of the neckline become the raglan edge.
      const drop = new Set([ai, si, ni]), kept = [], keptNames = [], keptCurves = [];
      // Walk the outline from the point after the dropped run, and put U → R (raglan) and R → (rest of neck) in its place.
      const order = []; for (let k = 0; k < n; k++) order.push(k);
      // Edges in outline order; the dropped three are consecutive (armhole, shoulder, neck or the reverse).
      let start = order.find(e => !drop.has(e) && drop.has((e + n - 1) % n)); if (start == null) throw new Error('Unexpected outline');
      const seq = []; for (let k = 0, e = start; k < n; k++, e = (e + 1) % n) seq.push(e);
      const keep = seq.filter(e => !drop.has(e)); // the kept edges, then the gap
      const P = [], Nm = [], C = [];
      for (const e of keep) { P.push(cur.points[e]); Nm.push(cur.edgeNames[e]); const c = cur.curves.find(x => x.edgeIndex === e); if (c) C.push({ edgeIndex: Nm.length - 1, c1: c.c1, c2: c.c2 }); }
      // The gap starts where the last kept edge ends: at U (left side: side seam up to U) or at the neck's far end (right side).
      const gapStart = cur.points[(keep.at(-1) + 1) % n];
      if (Math.hypot(gapStart.x - U.x, gapStart.y - U.y) < .5) {
        P.push(U); Nm.push(`attach-${w}-${b.role}`); C.push({ edgeIndex: Nm.length - 1, c1: rag.c1, c2: rag.c2 });
        P.push(R); Nm.push(cur.edgeNames[ni]); if (rest.c1) C.push({ edgeIndex: Nm.length - 1, c1: rest.c1, c2: rest.c2 });
      } else {
        // From the far end of the neck to R, then R down the raglan to U.
        const back = subEdge(NE, fromN ? 1 : 0, tR);
        P.push(gapStart); Nm.push(cur.edgeNames[ni]); if (back.c1) C.push({ edgeIndex: Nm.length - 1, c1: back.c1, c2: back.c2 });
        P.push(R); Nm.push(`attach-${w}-${b.role}`); C.push({ edgeIndex: Nm.length - 1, c1: rag.c2, c2: rag.c1 });
      }
      // P's first point is the start of the first kept edge, which must not be repeated: drop a duplicate at the end.
      if (Math.hypot(P[0].x - P.at(-1).x, P[0].y - P.at(-1).y) < .5) { P.pop(); }
      pts = P.map(q => ({ x: r1(q.x), y: r1(q.y) })); names = Nm; curves = C.map(c => ({ edgeIndex: c.edgeIndex, c1: { x: r1(c.c1.x), y: r1(c.c1.y) }, c2: { x: r1(c.c2.x), y: r1(c.c2.y) } }));
    }
    const rot = Math.max(0, names.findIndex(x => /^attach-right-/.test(x)));
    const turn = a => [...a.slice(rot), ...a.slice(0, rot)], m = pts.length;
    bodiceNext.set(b.id, { points: turn(pts), edgeNames: turn(names), curves: curves.map(c => ({ ...c, edgeIndex: (c.edgeIndex - rot + m) % m })), setIn: shape(b) });
  }
  // Sleeves: each attach edge (underarm → cap top) becomes underarm → raglan point, the neck part, the shoulder to the cap top.
  const sleeveNext = new Map();
  for (const s of sleeves(pr)) {
    const w = sideWord(sleeveSide(s)), n = s.points.length, parts = [], raglan = { wedges: {} };
    const own = shape(s), moves = {};
    // First where each wedge goes: onto its cap edge, outside the sleeve.
    for (let e = 0; e < n; e++) {
      const m = /^attach-(left|right)-(front|back)$/.exec(s.edgeNames[e]); if (!m) continue;
      const role = m[2], W = wedges[w]?.[role]; if (!W) throw new Error(`No ${role} bodice for the ${w} raglan.`);
      const E = edgeAt(s, e), topFirst = E.a.y > E.b.y, T = topFirst ? E.a : E.b, Ur = topFirst ? E.b : E.a, cap = outlineOf(s);
      const test = flip => { const M = moveOnto(W.U, W.S, Ur, T, flip); return { M, out: !inside(cap, apply2(M, lerp(W.N, W.R, .5))) }; };
      moves[role] = { M: ([test(false), test(true)].find(x => x.out) || test(false)).M, T, Ur, W, e, topFirst };
    }
    // On a dropped shoulder the two wedges would cross over the top of the arm: each is turned outwards about the cap top
    // until a small dart opens between them (the raglan seams keep their length; the sleeve is a little wider at the top).
    if (moves.front && moves.back) {
      const T = moves.front.T, ang = r => { const q = apply2(moves[r].M, moves[r].W.N); return Math.atan2(q.y - T.y, q.x - T.x); }, fu = apply2(moves.front.M, moves.front.W.U), bu = apply2(moves.back.M, moves.back.W.U);
      // Opening measured from the back's neck point round to the front's, on the side where the front's underarm lies.
      const side = Math.sign((fu.x - T.x) * (bu.y - T.y) - (fu.y - T.y) * (bu.x - T.x)) || 1;
      let open = (ang('front') - ang('back')) * side; while (open > Math.PI) open -= 2 * Math.PI; while (open < -Math.PI) open += 2 * Math.PI;
      const want = 5 * Math.PI / 180;
      if (open < want) for (const [r, sg] of [['front', 1], ['back', -1]]) {
        const d = (want - open) / 2 * sg * side, c = Math.cos(d), sn = Math.sin(d), M = moves[r].M;
        // Turn about T: x' = R(x − T) + T, applied after M.
        const R = [c, -sn, sn, c], N = [R[0] * M[0] + R[1] * M[2], R[0] * M[1] + R[1] * M[3], R[2] * M[0] + R[3] * M[2], R[2] * M[1] + R[3] * M[3]];
        const t = { x: R[0] * (M[4] - T.x) + R[1] * (M[5] - T.y) + T.x, y: R[2] * (M[4] - T.x) + R[3] * (M[5] - T.y) + T.y };
        moves[r].M = [N[0], N[1], N[2], N[3], t.x, t.y];
      }
    }
    const underAt = new Map(); // a sleeve underarm point moved with its turned wedge
    for (let e = 0; e < n; e++) {
      const nm = s.edgeNames[e], E = edgeAt(s, e), m = /^attach-(left|right)-(front|back)$/.exec(nm);
      if (!m) { parts.push({ a: E.a, name: nm, c: E.c }); continue; }
      const role = m[2], { M, T, Ur, W, topFirst } = moves[role];
      const mv = q => apply2(M, q);
      raglan.wedges[role] = { bodice: W.bodice, m: M };
      const U2 = mv(W.U); underAt.set(`${r1(Ur.x)},${r1(Ur.y)}`, U2);
      const rag = { a: U2, b: mv(W.R), c1: mv(W.rag.c1), c2: mv(W.rag.c2) }, neck = { a: mv(W.R), b: mv(W.N), c1: W.neck.c2 && mv(W.neck.c2), c2: W.neck.c1 && mv(W.neck.c1) };
      if (topFirst) parts.push({ a: T, name: `shoulder-${w}-${role}`, c: null }, { a: neck.b, name: `neck-raglan-${role}`, c: neck.c1 ? { c1: neck.c2, c2: neck.c1 } : null }, { a: rag.b, name: nm, c: { c1: rag.c2, c2: rag.c1 } });
      else parts.push({ a: U2, name: nm, c: { c1: rag.c1, c2: rag.c2 } }, { a: rag.b, name: `neck-raglan-${role}`, c: neck.c1 ? { c1: neck.c1, c2: neck.c2 } : null }, { a: neck.b, name: `shoulder-${w}-${role}`, c: null });
    }
    for (const q of parts) { const u = underAt.get(`${r1(q.a.x)},${r1(q.a.y)}`); if (u) q.a = u; }
    // Collapse repeated points (the cap top is shared by the two attach edges).
    const P = [], Nm = [], C = [];
    for (const q of parts) { if (P.length && Math.hypot(P.at(-1).x - q.a.x, P.at(-1).y - q.a.y) < .5) { Nm[Nm.length - 1] = q.name; if (q.c) C.push({ edgeIndex: Nm.length - 1, ...q.c }); else if (C.at(-1)?.edgeIndex === Nm.length - 1) C.pop(); continue; } P.push(q.a); Nm.push(q.name); if (q.c) C.push({ edgeIndex: Nm.length - 1, ...q.c }); }
    if (P.length > 1 && Math.hypot(P[0].x - P.at(-1).x, P[0].y - P.at(-1).y) < .5) { P.pop(); Nm.pop(); }
    sleeveNext.set(s.id, { points: P.map(q => ({ x: r1(q.x), y: r1(q.y) })), edgeNames: Nm, curves: C.map(c => ({ edgeIndex: c.edgeIndex, c1: { x: r1(c.c1.x), y: r1(c.c1.y) }, c2: { x: r1(c.c2.x), y: r1(c.c2.y) } })), setIn: own, raglan: { ...raglan, setIn: own } });
  }
  for (const [id, x] of bodiceNext) { pr = reshape(pr, id, x.points, x.edgeNames, { curves: x.curves }); pr = { ...pr, pieces: pr.pieces.map(p => p.id === id ? { ...p, bank: { ...(p.bank || {}), setIn: x.setIn } } : p) }; }
  for (const [id, x] of sleeveNext) {
    pr = reshape(pr, id, x.points, x.edgeNames, { curves: x.curves });
    const p = pr.pieces.find(q => q.id === id), w = sideWord(sleeveSide(p)), a = edge(p, `shoulder-${w}-front`), b = edge(p, `shoulder-${w}-back`);
    pr = { ...pr, pieces: pr.pieces.map(q => q.id === id ? { ...q, bank: { ...(q.bank || {}), setIn: x.setIn, raglan: x.raglan } } : q), seams: [...pr.seams, ...(a >= 0 && b >= 0 ? [{ ...seam(`${w} shoulder dart`, id, a, id, b), kind: 'dart' }] : [])] };
  }
  pr = hoodOnRaglan(F, pr);
  if (band) pr = readdCollar(F, pr, band, height, style);
  return pr;
}
const RAGLAN = {
  id: 'sleeve-raglan', cat: 'sleeves', name: 'Raglan sleeve', note: 'Seam from the underarm to the neck', icon: 'M20 6l-6 2-8 26h8l4-18 M20 6l6 2 8 26h-8l-4-18',
  current: pr => isRaglan(pr),
  check: pr => bodices(pr).length < 2 ? 'Sleeves go on tops.' : !pr.draft ? 'Raglan sleeves go on a garment started from one of the Lab’s blocks.' : !sleeves(pr).length ? 'Add sleeves first, then make them raglan.' : isRaglan(pr) ? 'The sleeves are raglan already (pick another sleeve to set them in again).' : bodices(pr).some(b => b.bank?.shoulderAt) || deepened(pr) ? 'Pick a set-in sleeve length first (this sleeve moves the armhole).' : null,
  apply(pr, F) {
    pr = raglanize(F, pr);
    return { project: finish(F, pr), message: 'Raglan: the seams run from the underarm to the neck; each sleeve takes the top of the shoulder, with a dart over it where the shoulder seam was.' };
  },
};

// ------------------------------------------------------------------ icons (40 × 40 line drawings)
function sleeveIcon(L, cuff, cap) { const l = 6 + L * 28, c = 9 * cuff, t = 14 - cap * 12; return `M20 ${t}C26 ${t} 29 10 29 12L${20 + c} ${l}H${20 - c}L11 12C11 10 14 ${t} 20 ${t}z`; }
function neckIcon(w, d, shape) { const x = 6 * w, y = 6 + d * 120; return `M4 6H${20 - x}${shape === 'v' ? `L20 ${y}L${20 + x} 6` : shape === 'square' ? `V${y}H${20 + x}V6` : `Q20 ${y * 2 - 6} ${20 + x} 6`}H36V36H4z`; }
function collarIcon(h) { const t = 30 - h / 6; return `M8 36V24l6-4h12l6 4v12 M14 20V${t}h12v${20 - t}`; }
function bodyIcon(id) { return { straight: 'M12 6h16v30H12z', boxy: 'M10 6h20v30H10z', fitted: 'M11 6h18l-3 15 3 15H11l3-15z', swing: 'M13 6h14l6 30H7z', cropped: 'M11 6h18v18H11z', longline: 'M12 4h16v34H12z' }[id]; }
function legIcon(k) { const w = 4 * k; return `M12 4h16l${w - 4 + 1} 32h-${w + 3}L20 14l-${3 - w + 4} 22h-${w + 3}z`; }
function skirtIcon(k) { const w = 8 * k; return `M14 6h12l${w - 4} 28H${22 - w}z`; }

// ------------------------------------------------------------------ hems
// id, name, note, how far the front and the back hem dip in the middle (mm). Both hems of a top are curved alike at the
// side seams (a curve only bows the middle), so the side seams still match.
const HEMS = [
  ['straight', 'Straight hem', 'Level all round', 0, 0],
  ['curved', 'Curved hem', 'Shirt-tail: dips at the front and back', 45, 45],
  ['highlow', 'High-low hem', 'The back falls longer than the front', 0, 110],
];
const hemEdge = b => edge(b, 'hem');
/** The hem of each front and back bowed down by its dip (0: straight), kept on the pieces so a new body shape keeps it. */
function setHem(pr, id) {
  const h = HEMS.find(x => x[0] === id) || HEMS[0];
  return { ...pr, pieces: pr.pieces.map(b => {
    if (!bodices(pr).some(x => x.id === b.id)) return b;
    const i = hemEdge(b); if (i < 0) return b;
    const d = b.role === 'back' ? h[4] : h[3], n = b.points.length, a = b.points[i], c = b.points[(i + 1) % n];
    const curves = (b.curves || []).filter(x => x.edgeIndex !== i);
    if (d) curves.push({ edgeIndex: i, c1: { x: r1(a.x + (c.x - a.x) / 3), y: r1(a.y + (c.y - a.y) / 3 - d * 4 / 3) }, c2: { x: r1(a.x + (c.x - a.x) * 2 / 3), y: r1(a.y + (c.y - a.y) * 2 / 3 - d * 4 / 3) } });
    return { ...b, curves: curves.length ? curves : undefined, bank: { ...(b.bank || {}), hem: id } };
  }) };
}
function hemItem([id, name, note]) {
  return {
    id: 'hem-' + id, cat: 'bodies', name, note, icon: { straight: 'M10 6h20v26H10z', curved: 'M10 6h20v24q-10 8-20 0z', highlow: 'M10 6h20v30q-10-2-20-8z' }[id],
    current: pr => bodices(pr).length >= 2 && (bodices(pr)[0].bank?.hem || 'straight') === id,
    check: pr => bodices(pr).length < 2 ? 'For tops and dresses.' : isSeamed(pr) ? 'The hem is on the skirt now: shape it under Legs & skirts.' : bodices(pr).some(b => hemEdge(b) < 0) ? 'Take the hem band off first: a band keeps the hem straight.' : banked(pr, 'hemband').length ? 'Take the hem band off first: a band keeps the hem straight.' : null,
    apply(pr, F) { return { project: finish(F, setHem(pr, id)), message: id === 'straight' ? 'The hem is level all round again.' : `${name}: the hem is curved, front and back alike at the sides, so the side seams still match.` }; },
  };
}

export const ITEMS = [
  ...SLEEVES.map(sleeveItem), RAGLAN, NO_SLEEVES,
  ...NECKS.map(neckItem),
  ...COLLARS.map(collarItem), SHIRT_COLLAR, HOOD, NO_COLLAR,
  CUFFS, HEMBAND, WAISTBAND,
  ...POCKETS,
  ...BODIES.map(bodyItem), ...HEMS.map(hemItem), WAIST, NO_WAIST, PEPLUM, ...FRONTS.map(frontItem),
  ...LEGS.map(legItem), ...SKIRTS.map(skirtItem),
];
export const item = id => ITEMS.find(x => x.id === id);

/** Removing a bank piece: its seams go; a waistband gives the waist back its name. */
export function removeBankPiece(F, pr, id) {
  const p = pr.pieces.find(x => x.id === id);
  if (p?.bank?.item === 'cuff') pr = uncuff(pr, id);
  if (p?.bank?.item === 'waistband') {
    const hosts = new Set(pr.seams.filter(s => s.a.pieceId === id || s.b.pieceId === id).map(s => s.a.pieceId === id ? s.b : s.a).map(x => x.pieceId + ':' + x.edgeIndex));
    pr = { ...pr, pieces: pr.pieces.map(q => ({ ...q, edgeNames: q.edgeNames.map((n, i) => hosts.has(q.id + ':' + i) && n === 'waist-seam' ? 'waist' : n) })) };
  }
  return finish(F, removePieces(pr, [id]));
}

/** Pockets drawn on their host: the outline in the host's pattern coordinates. */
export function patchOutline(pr, p, outline = x => x.points) {
  const host = pr.pieces.find(x => x.id === p.place?.host); if (!host) return null;
  const hb = bbox(host), pb = bbox(p), a = (p.place.angle || 0) * Math.PI / 180, cx = pb.x0 + pb.w / 2, cy = pb.y0 + pb.h / 2;
  const at = { x: hb.x0 + hb.w * p.place.u, y: hb.y0 + hb.h * p.place.v };
  return { host, points: outline(p).map(q => { const lx = q.x - cx, ly = q.y - cy; return { x: at.x + lx * Math.cos(a) - ly * Math.sin(a), y: at.y + lx * Math.sin(a) + ly * Math.cos(a) }; }) };
}
/** (u, v) for a pocket whose centre is at host point `q` (host pattern coordinates), kept inside the host. */
export function patchAt(pr, p, q) {
  const host = pr.pieces.find(x => x.id === p.place?.host); if (!host) return null;
  const hb = bbox(host), pb = bbox(p);
  return { u: r3(clamp((q.x - hb.x0) / (hb.w || 1), (pb.w / 2 + 10) / hb.w, 1 - (pb.w / 2 + 10) / hb.w)), v: r3(clamp((q.y - hb.y0) / (hb.h || 1), (pb.h / 2 + 10) / hb.h, 1 - (pb.h / 2 + 10) / hb.h)) };
}
