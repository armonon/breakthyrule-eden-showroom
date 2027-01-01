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
import { draftBlock, isBlock } from './lab-blocks.mjs?v=2';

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

const PART_OF = { cuff: 'cuff', hemband: 'hemband', neckband: 'neckband', waistband: 'waistband' };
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
      pr = unscoop(pr); // a vest's armholes go back to the block's before a sleeve is set in
      const dropped = bodices(pr).some(b => b.bank?.shoulderAt);
      if (id === 'drop' && !dropped) pr = setShoulderDrop(F, pr, 55);
      if (id !== 'drop' && dropped) pr = setShoulderDrop(F, pr, 0);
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
        const old = sleeves(pr).find(s => sleeveSide(s) === side);
        // A drafted block keeps its own sleeve cap, drafted to its armhole: only the length and the hem change.
        const hem = old ? old.edgeNames.findIndex(n => n === 'hem' || n === 'rib-join') : -1;
        if (old && pr.draft && old.part === 'sleeve' && hem >= 0 && !['puff', 'drop'].includes(id)) {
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
          pr = { ...pr, pieces: pr.pieces.map(p => p.id === old.id ? { ...p, bank: { ...(({ cuffLift, ...b }) => b)(p.bank || {}), style: id } } : p) };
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
    const cuffs = banked(pr, 'cuff').map(p => p.id);
    pr = removePieces(pr, [...sleeves(pr).map(p => p.id), ...cuffs]);
    if (bodices(pr).some(b => b.bank?.shoulderAt)) pr = setShoulderDrop(F, pr, 0);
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
    const depth = h * (b.role === 'front' ? df : db), ntop = (left.y + right.y) / 2;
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
      const hood = hasHood(pr);
      if (hood) pr = removeHood(F, pr);
      // A collar or rib keeps going round the new neckline: recut at its height.
      const band = banked(pr, 'neckband')[0], style = band && styleOf(band), height = band?.bank?.height ?? (band ? Math.round(bbox(band).h) : 0);
      // A square neck is faced, not ribbed: a band cannot turn its corners and knots on the chest.
      const faced = shape === 'square' && !!band;
      if (faced) pr = removePieces(pr, [band.id]);
      pr = setNeckline(F, pr, spec);
      if (band && !faced && !band.bank) { pr = removePieces(pr, [band.id]); pr = addNeckband(F, pr, height, band.name, 'neckband', style); }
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
  return a.length && c.length ? [...a, ...c.reverse()] : null;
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
      pr = removePieces(pr, banked(pr, 'neckband').map(p => p.id));
      // A collar that stands up the neck (mock, turtle) needs a round neck under it: a V, scoop or boat is made a crew first.
      // So does any band on a square neck, as a rib cannot turn its corners.
      const neck = bodices(pr)[0].bank?.neck, round = neck && neck !== 'crew' && (height > 30 || neck === 'square');
      if (round || (!neck && bodices(pr).some(b => !neckRun(b) || b.edgeNames.some(n => /^attach-hood-/.test(n))))) pr = setNeckline(F, pr, NECKS[0]);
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
    pr = removePieces(pr, banked(pr, 'neckband').map(p => p.id));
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
    pr = removePieces(pr, banked(pr, 'neckband').map(p => p.id));
    return { project: finish(F, pr), message: 'Collar taken off: the neckline is bare. Add a facing from the piece panel to finish it.' };
  },
};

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
    const made = bandAlong(F, pr, chain, { name: b.name, height, item: b.bank.item, ratio, topName: b.bank.item === 'waistband' ? 'waist' : 'band-edge', extra: { ...b.bank } });
    const next = { ...made.piece, id: b.id, name: b.name, position: b.position, bank: b.bank };
    const seams = made.seams.map(s => ({ ...s, a: { ...s.a, pieceId: s.a.pieceId === made.piece.id ? b.id : s.a.pieceId }, b: { ...s.b, pieceId: s.b.pieceId === made.piece.id ? b.id : s.b.pieceId } }));
    pr = { ...pr, pieces: pr.pieces.map(p => p.id === b.id ? next : p), seams: [...pr.seams.filter(s => s.a.pieceId !== b.id && s.b.pieceId !== b.id), ...seams] };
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
export const canTakeOff = id => !!TAKE_OFF[id] || /^pocket-|^collar-(neckband|mock|turtle|hood)$/.test(id);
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
  const f = bodices(pr).find(b => b.role === 'front'), k = bodices(pr).find(b => b.role === 'back');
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
  check: pr => !(legs(pr).length || skirtPanels(pr).length) ? 'For trousers, shorts and skirts.' : banked(pr, 'waistband').length ? 'It has a waistband already.' : null,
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
    check: pr => bodices(pr).length < 2 ? 'Body shapes are for tops.' : bodices(pr).some(b => !fullSides(b) && !oneSide(b)) ? 'Body shapes work on a block’s side seams: on a drawn top, drag its side points instead.' : pr.kind === 'dress' && (id === 'cropped' || id === 'longline') ? 'Lengthen or shorten a dress with the Length steps under Size & fit.' : null,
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
const SKIRTS = [['aline', 'A-line skirt', 'As drafted', 1], ['pencil', 'Pencil skirt', 'Straight down from the hip', .74], ['flared', 'Flared skirt', 'Full and swinging', 1.6], ['full', 'Full skirt', 'Very full hem', 2.2]];
function skirtItem([id, name, note, k]) {
  return {
    id: 'skirt-' + id, cat: 'legs', name, note, icon: skirtIcon(k),
    current: pr => skirtPanels(pr).length > 0 && (skirtPanels(pr)[0].bank?.skirt || 'aline') === id,
    check: pr => skirtPanels(pr).length ? null : 'For skirts.',
    apply(pr, F) {
      for (const p of skirtPanels(pr)) {
        const h = edge(p, 'hem'); if (h < 0) continue;
        const n = p.points.length, a = h, b = (h + 1) % n, base = p.bank?.skirtBase || [p.points[a], p.points[b]].map(q => ({ ...q }));
        const hip = Math.max(...p.points.filter(q => q.y > base[0].y + 10).map(q => Math.abs(q.x)));
        const w = Math.max(hip * .98, Math.abs(base[0].x) * k);
        const pts = p.points.map(q => ({ ...q })); pts[a] = { x: r1(Math.sign(base[0].x) * w), y: base[0].y }; pts[b] = { x: r1(Math.sign(base[1].x) * w), y: base[1].y };
        pr = { ...pr, pieces: pr.pieces.map(x => x.id === p.id ? { ...x, points: pts, curves: k > 1.3 ? [{ edgeIndex: h, c1: { x: pts[a].x * .4, y: pts[a].y - w * .08 }, c2: { x: pts[b].x * .4, y: pts[b].y - w * .08 } }] : x.curves?.filter(c => c.edgeIndex !== h), bank: { ...(x.bank || {}), skirt: id, skirtBase: base } } : x) };
      }
      return { project: finish(F, pr), message: `${name}: front and back hems recut together.` };
    },
  };
}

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
    check: pr => bodices(pr).length < 2 ? 'For tops and dresses.' : bodices(pr).some(b => hemEdge(b) < 0) ? 'Take the hem band off first: a band keeps the hem straight.' : banked(pr, 'hemband').length ? 'Take the hem band off first: a band keeps the hem straight.' : null,
    apply(pr, F) { return { project: finish(F, setHem(pr, id)), message: id === 'straight' ? 'The hem is level all round again.' : `${name}: the hem is curved, front and back alike at the sides, so the side seams still match.` }; },
  };
}

export const ITEMS = [
  ...SLEEVES.map(sleeveItem), NO_SLEEVES,
  ...NECKS.map(neckItem),
  ...COLLARS.map(collarItem), HOOD, NO_COLLAR,
  CUFFS, HEMBAND, WAISTBAND,
  ...POCKETS,
  ...BODIES.map(bodyItem), ...HEMS.map(hemItem),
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
