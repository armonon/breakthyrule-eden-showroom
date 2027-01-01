// Mirror mode for the Lab's pattern editor: a left and a right piece (sleeves, cuffs, pockets, a piece and its Mirror
// copy) are one shape, and an edit on one is made on the other. Pure: no DOM, no Form; tested in
// tools/lab/mirror.test.mjs.
//
// Two pieces are twins when one is the other moved (and, for a left/right pair, turned over) point for point: every
// point of one lies within TOL of a point of the other, once both are centred on their points' middle. The link says
// which point is which (`map`) and whether it is turned over (`flip`); an edit of one is then copied through it.

const TOL = 4; // mm

const middle = pts => { let x = 0, y = 0; for (const q of pts) { x += q.x; y += q.y; } return { x: x / pts.length, y: y / pts.length }; };

/** How `b` is `a` (point `i` of a is point `map[i]` of b, `flip` when turned over left to right), or null. */
export function link(a, b, turned = true) {
  if (!a?.points || !b?.points || a.points.length !== b.points.length || a.points.length < 3) return null;
  const ca = middle(a.points), cb = middle(b.points), tries = [];
  for (const flip of [turned, !turned]) {
    const map = [], used = new Set(); let worst = 0, ok = true;
    for (const q of a.points) {
      const x = (q.x - ca.x) * (flip ? -1 : 1) + cb.x, y = q.y - ca.y + cb.y;
      let best = -1, d = Infinity;
      b.points.forEach((r, j) => { const e = Math.hypot(r.x - x, r.y - y); if (e < d && !used.has(j)) { d = e; best = j; } });
      if (best < 0 || d > TOL) { ok = false; break; }
      used.add(best); map.push(best); worst = Math.max(worst, d);
    }
    // The points must also go round in order (forwards or backwards), or it is a different outline that happens to share
    // its corners.
    if (ok && order(map)) tries.push({ flip, map, worst });
  }
  // A left/right pair is a turned-over copy; an outline that fits both ways (a rectangle) is mirrored as one.
  return tries[0] || null;
}
function order(map) {
  const n = map.length, step = (map[1] - map[0] + n) % n;
  if (step !== 1 && step !== n - 1) return false;
  return map.every((j, i) => (map[(i + 1) % n] - j + n) % n === step);
}

const LR = /\b(left|right)\b/i;
/** The piece that mirrors `a` in `project`, with the link, or null. Only pieces of the same kind on the other side:
 *  a front and a back are never twins (their necklines differ), nor is a piece its own. */
export function twinOf(project, a) {
  if (!a) return null;
  const side = p => p.stockPlacement?.side ?? p.bank?.side ?? (LR.exec(p.name || '')?.[1]?.toLowerCase() === 'left' ? 1 : LR.exec(p.name || '') ? -1 : 0);
  const base = p => (p.name || '').replace(LR, '').replace(/\s*\((other side|copy)\)\s*$/i, '').replace(/\s+copy$/i, '').trim().toLowerCase();
  const cands = project.pieces.filter(b => b.id !== a.id && b.role === a.role && (b.part || '') === (a.part || '') && b.points.length === a.points.length && b.role !== 'facing');
  // Sides that say they are opposite first, then the same name, then any copy that fits.
  const rank = b => (side(a) && side(b) === -side(a) ? 0 : 2) + (base(a) === base(b) ? 0 : 1);
  for (const b of cands.sort((x, y) => rank(x) - rank(y))) {
    if (rank(b) >= 3 && !/(other side|copy)/i.test(a.name + b.name)) continue;
    // A plain copy (Ctrl+D) is the same way round; a left/right pair or an "(other side)" copy is turned over.
    const plain = /\bcopy\b/i.test(a.name + ' ' + b.name) && !/other side/i.test(a.name + ' ' + b.name) && !(side(a) && side(b) === -side(a));
    const l = link(a, b, !plain); if (l) return { piece: b, ...l };
  }
  return null;
}

const turnX = (flip, v) => flip ? -v : v;
/**
 * `twin` changed as `a` changed from `before` to `after` (the same number of points): each point of the twin is where
 * the matching point of `a` went, turned over when the twin is; curves follow their edges (an edge that runs the other
 * way round on the twin has its two handles swapped). Everything else on the twin (id, names, place) is kept.
 */
export function follow(before, after, twin, { map, flip }) {
  const n = twin.points.length, o = before.points[0], ot = twin.points[map[0]];
  // Handles are placed from one matched pair of points; points move by exactly what theirs moved (turned over), so a
  // point that did not move stays exactly where it was.
  const put = q => ({ x: ot.x + turnX(flip, q.x - o.x), y: ot.y + q.y - o.y });
  const points = twin.points.map(q => ({ ...q }));
  after.points.forEach((q, i) => { const was = before.points[i], t = twin.points[map[i]]; points[map[i]] = { x: t.x + turnX(flip, q.x - was.x), y: t.y + q.y - was.y }; });
  const curves = [];
  for (const c of after.curves || []) {
    const i = c.edgeIndex, j0 = map[i], j1 = map[(i + 1) % n];
    if ((j0 + 1) % n === j1) curves.push({ ...c, edgeIndex: j0, c1: put(c.c1), c2: put(c.c2) });
    else if ((j1 + 1) % n === j0) curves.push({ ...c, edgeIndex: j1, c1: put(c.c2), c2: put(c.c1) });
  }
  return { ...twin, points, curves: curves.length ? curves : undefined };
}

/** Where on the twin a point inserted on edge `edge` of `a` at `q` goes: { edge, at, q } (insert after point `at`). */
export function insertOn(before, twin, { map, flip }, edge, q) {
  const n = twin.points.length, o = before.points[edge], ot = twin.points[map[edge]];
  const j0 = map[edge], j1 = map[(edge + 1) % n], at = (j0 + 1) % n === j1 ? j0 : j1;
  return { at, q: { x: Math.round(ot.x + turnX(flip, q.x - o.x)), y: Math.round(ot.y + q.y - o.y) } };
}
