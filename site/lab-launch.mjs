// The Garment Lab · dressing a drafted block: cuts its pieces into cloth and puts them round Form's fitting body, sewn,
// for the solver. Form's own builder (buildGarmentClothTopology) places the pieces of its own simple templates; the
// drafted blocks (lab-blocks.mjs) have ribs, bands and shaped seams it knows nothing of, so they are placed here by what
// each piece is (`part`): a body goes round the chest and over the shoulders, a sleeve round the arm, a leg round the
// leg, a band along the edge it is sewn to. The sewn edges are then joined and the whole relaxed towards the lengths
// it was cut to, clear of the body, so the solver starts from a garment that already has its own size.
// No page and no three.js of its own: `F` is Form's engine. Runs in lab-topo-worker.js, in the page if that fails, and in Node.
const V = (x, y, z) => [x, y, z], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const PARTS = new Set(['front', 'back', 'sleeve', 'cuff', 'hemband', 'neckband', 'hood', 'leg-front', 'leg-back', 'waistband', 'skirt-front', 'skirt-back']);
const BANDS = new Set(['cuff', 'hemband', 'neckband', 'waistband']);

/** Whether every piece that is worn is one this builder knows how to place (a hand-drawn piece among them: Form's builder does it). */
export const canLaunch = project => !!project?.draft && project.pieces.every(p => p.role === 'facing' || PARTS.has(p.part));

/** The body as this builder needs it: how near its surface is and which way is out, its landmarks, its sections. With
 *  `onto` ({ field, marks }: a character's collision field and joints) the garment is dressed on that character, else
 *  on Form's own fitting body for the project's measurements. */
export function bodyOf(F, project, onto = null) { return onto?.field && onto.marks ? characterOf(onto) : formOf(F, project); }

const STEP = .02, HANG = 260, HOOD_BACK = 2.5; // how far a hood is laid back, radians
/** Sections and shoulder height from rows of the trunk (half width, front, back) every 2 cm. */
function sections(rows) {
  const row = k => { for (let d = 0; d < 12; d++) for (const q of [k - d, k + d]) if (rows.has(q)) return rows.get(q); return { x: .15, y0: -.1, y1: .1 }; };
  return z => { const k = z / STEP, i = Math.floor(k), t = k - i, a = row(i), b = row(i + 1), l = (p, q) => p + (q - p) * t; const y0 = l(a.y0, b.y0), y1 = l(a.y1, b.y1); return { a: l(a.x, b.x), b: (y1 - y0) / 2, cy: (y0 + y1) / 2 }; };
}
// How far out the trunk may reach at a height before it is the arm.
const armLine = marks => z => { const s = marks['l-shoulder'], w = marks['l-wrist']; return z > s[2] - .03 ? Infinity : s[0] + (w[0] - s[0]) * clamp((s[2] - z) / (s[2] - w[2]), 0, 1.4) - .055; };

function characterOf({ field, marks, floor = -Infinity, rise = 0 }) {
  const { min, max, dimensions: [nx, ny, nz] } = field, h = [0, 1, 2].map(k => (max[k] - min[k]) / Math.max(1, field.dimensions[k] - 1)), values = field.values; // inside and outside told apart by sides() in lab-sdf.mjs
  const at = (x, y, z) => { const u = [x, y, z].map((v, k) => clamp((v - min[k]) / h[k], 0, field.dimensions[k] - 1.001)), i = u.map(Math.floor), [a, b, c] = u.map((v, k) => v - i[k]), v = (p, q, r) => values[i[0] + p + nx * (i[1] + q + ny * (i[2] + r))]; const l = (p, q, t) => p + (q - p) * t; return l(l(l(v(0, 0, 0), v(1, 0, 0), a), l(v(0, 1, 0), v(1, 1, 0), a), b), l(l(v(0, 0, 1), v(1, 0, 1), a), l(v(0, 1, 1), v(1, 1, 1), a), b), c); };
  const near = (x, y, z) => { if (x < min[0] || y < min[1] || z < min[2] || x > max[0] || y > max[1] || z > max[2]) return null; const d = at(x, y, z), e = .008; if (!Number.isFinite(d)) return null; const n = [at(x + e, y, z) - at(x - e, y, z), at(x, y + e, z) - at(x, y - e, z), at(x, y, z + e) - at(x, y, z - e)]; return len(n) > 1e-7 ? { d, n: unit(n) } : null; };
  const rows = new Map(), armX = armLine(marks), tops = new Map(), roof = marks['l-shoulder'][2] + .13;
  for (let k = 0; k < nz; k++) { const z = min[2] + k * h[2], lim = armX(z), q = Math.round(z / STEP); let r = null;
    for (let j = 0; j < ny; j++) {
      const y = min[1] + j * h[1], row = nx * (j + ny * k);
      if (z < roof) for (let i = 0; i < nx; i++) if (values[i + row] < 0) { const c = Math.round(Math.abs(min[0] + i * h[0]) / .01), t = tops.get(c); if (!t || z > t.z) tops.set(c, { z, y, n: 1 }); else if (z === t.z) { t.y = (t.y * t.n + y) / (t.n + 1); t.n++; } }
      // The trunk (or a leg) runs outwards from the middle without a break; a hand hanging beside it does not count.
      for (const dir of [1, -1]) for (let i = Math.round(-min[0] / h[0]), inside = false; i >= 0 && i < nx; i += dir) {
        const ax = Math.abs(min[0] + i * h[0]), hit = values[i + row] < 0; if (ax > lim || (inside && !hit) || (!inside && ax > .14)) break; if (!hit) continue; inside = true;
        r ||= rows.get(q) || rows.set(q, { x: 0, y0: 9, y1: -9 }).get(q); r.x = Math.max(r.x, ax + h[0] / 2); r.y0 = Math.min(r.y0, y - h[1] / 2); r.y1 = Math.max(r.y1, y + h[1] / 2);
      }
    }
  }
  const topAt = x => { let z = -9, y = 0, n = 0; const c = Math.round(x / .01); for (let d = -1; d <= 1; d++) { const t = tops.get(c + d); if (t) { z = Math.max(z, t.z); y += t.y; n++; } } return { z: z + h[2] / 2, y: n ? y / n : 0 }; };
  return { marks, near, at, floor, rise, section: sections(rows), topAt };
}

function formOf(F, project) {
  const group = F.createFittingBody(project.avatarProfile, project.avatar), marks = group.userData.landmarks, P = [], N = [];
  group.updateMatrixWorld?.(true);
  group.traverse(m => { const g = m.geometry; if (!m.isMesh || !g?.attributes?.position || !/body surface/i.test(m.name || 'body surface')) return; if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } });
  const cell = .04, grid = new Map(), key = (i, j, k) => (i + 512) * 1048576 + (j + 512) * 1024 + k + 512, at = v => Math.floor(v / cell);
  for (let i = 0; i < P.length / 3; i++) { const k = key(at(P[i * 3]), at(P[i * 3 + 1]), at(P[i * 3 + 2])); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
  /** Signed distance to the body and which way is out, or null when nothing is near. */
  const near = (x, y, z) => {
    const a = at(x), b = at(y), c = at(z); let best = Infinity, id = -1;
    for (let r = 0; r <= 3; r++) {
      if (id >= 0 && best <= ((r - 1) * cell) ** 2) break;
      for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++) for (let k = c - r; k <= c + r; k++) {
        if (Math.max(Math.abs(i - a), Math.abs(j - b), Math.abs(k - c)) !== r) continue;
        const l = grid.get(key(i, j, k)); if (l) for (const v of l) { const d = (P[v * 3] - x) ** 2 + (P[v * 3 + 1] - y) ** 2 + (P[v * 3 + 2] - z) ** 2; if (d < best) { best = d; id = v; } }
      }
    }
    if (id < 0) return null;
    const n = [N[id * 3], N[id * 3 + 1], N[id * 3 + 2]]; return { d: (x - P[id * 3]) * n[0] + (y - P[id * 3 + 1]) * n[1] + (z - P[id * 3 + 2]) * n[2], n };
  };
  const rows = new Map(), armX = armLine(marks);
  for (let i = 0; i < P.length / 3; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x > armX(z)) continue; const k = Math.round(z / STEP), r = rows.get(k) || { x: 0, y0: 9, y1: -9 }; r.x = Math.max(r.x, x); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y); rows.set(k, r); }
  const section = sections(rows);
  // The top of the shoulder at a distance x from the middle: the highest point there below the neck.
  const topAt = x => { let z = -9, y = 0; const s = marks['l-shoulder'][2]; for (let i = 0; i < P.length / 3; i++) if (Math.abs(P[i * 3] - x) < .012 && P[i * 3 + 2] > z && P[i * 3 + 2] < s + .13) { z = P[i * 3 + 2]; y = P[i * 3 + 1]; } return { z, y }; };
  return { marks, near, section, topAt };
}

// An ellipse by its half width, given depth-to-width and perimeter; points on it by arc length from the front middle.
const ringOf = (perimeter, shape) => { const f = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); const a = perimeter / f(1, shape), b = a * shape, n = 72, S = [0]; let q = [0, -b]; const P = [q]; for (let i = 1; i <= n; i++) { const t = i / n * Math.PI, r = [a * Math.sin(t), -b * Math.cos(t)]; S.push(S[i - 1] + Math.hypot(r[0] - q[0], r[1] - q[1])); P.push(q = r); } const half = S[n];
  return { a, b, half, at(s) { const sg = Math.sign(s) || 1, u = clamp(Math.abs(s), 0, half); let i = 1; while (i < n && S[i] < u) i++; const t = (u - S[i - 1]) / (S[i] - S[i - 1] || 1); return [sg * (P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t), P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } }; };
const bez = (a, p, q, b, t) => { const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: w[0] * a.x + w[1] * p.x + w[2] * q.x + w[3] * b.x, y: w[0] * a.y + w[1] * p.y + w[2] * q.y + w[3] * b.y }; };
const edgeLine = (p, e, n = 24) => { const a = p.points[e], b = p.points[(e + 1) % p.points.length], c = p.curves?.find(x => x.edgeIndex === e); return Array.from({ length: n + 1 }, (_, i) => c ? bez(a, c.c1, c.c2, b, i / n) : { x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); };
/** The point at a share of the length of a run of points. */
const along = (line, f) => { const S = [0]; for (let i = 1; i < line.length; i++) S.push(S[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y)); const u = clamp(f, 0, 1) * S.at(-1); let i = 1; while (i < line.length - 1 && S[i] < u) i++; const t = (u - S[i - 1]) / (S[i] - S[i - 1] || 1); return { x: line[i - 1].x + (line[i].x - line[i - 1].x) * t, y: line[i - 1].y + (line[i].y - line[i - 1].y) * t }; };
const spanAt = p => { const lines = p.points.map((_, e) => edgeLine(p, e, 12)), ys = lines.flat().map(q => q.y), lo = Math.min(...ys), hi = Math.max(...ys); const cache = new Map();
  return y => { const k = Math.round(clamp(y, lo + 1, hi - 1)); if (cache.has(k)) return cache.get(k); let a = Infinity, b = -Infinity; const v = k + .37; for (const l of lines) for (let i = 1; i < l.length; i++) if ((l[i - 1].y - v) * (l[i].y - v) <= 0 && l[i].y !== l[i - 1].y) { const x = l[i - 1].x + (l[i].x - l[i - 1].x) * (v - l[i - 1].y) / (l[i].y - l[i - 1].y); a = Math.min(a, x); b = Math.max(b, x); } const r = a < b ? [a, b] : [-1, 1]; cache.set(k, r); return r; }; };
const vertex = (p, name, last = false) => { const i = p.edgeNames.findIndex(n => n === name); return i < 0 ? null : p.points[(i + (last ? 1 : 0)) % p.points.length]; };
const topOf = p => Math.max(...p.points.map(q => q.y)), footOf = p => Math.min(...p.points.map(q => q.y));

/** Where each point of each piece starts (metres): (piece, {x, y}) => [x, y, z]. */
function placer(project, B) {
  const worn = project.pieces.filter(p => p.role !== 'facing'), get = part => worn.find(p => p.part === part), M = B.marks, how = new Map();
  let below = null; // a skirt sewn to a bodice hangs in the bodice's frame
  const front = get('front'), back = get('back'), gap = .012;
  // Raglan sleeves (lab-pattern-bank.mjs) are placed from the set-in garment they were cut from: bodices and the sleeve
  // below the old cap as the set-in pieces hang, and each wedge the sleeve took from a bodice where it was on that bodice.
  const rag = worn.filter(p => p.part === 'sleeve' && p.bank?.raglan?.setIn);
  if (rag.length) {
    const setIn = p => p.bank?.setIn ? { ...p, points: p.bank.setIn.points, edgeNames: p.bank.setIn.edgeNames, curves: p.bank.setIn.curves, bank: undefined } : p;
    const V = placer({ ...project, pieces: worn.filter(p => ['front', 'back', 'sleeve', 'skirt-front', 'skirt-back', 'hood'].includes(p.part)).map(setIn), seams: [] }, B);
    for (const p of worn) if (V.has(p.id) && p.part !== 'sleeve') how.set(p.id, V.get(p.id));
    below = V.below ?? null;
    const outline = p => p.points.flatMap((_, e) => edgeLine(p, e, 10).slice(0, -1)), inside = (poly, q) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / ((b.y - a.y) || 1e-9) + a.x) c = !c; } return c; };
    const inv = (m, v) => { const det = m[0] * m[3] - m[1] * m[2] || 1, x = v.x - m[4], y = v.y - m[5]; return { x: (m[3] * x - m[1] * y) / det, y: (-m[2] * x + m[0] * y) / det }; };
    for (const s of worn.filter(p => p.part === 'sleeve')) {
      const own = V.get(s.id); if (!own) continue; if (!s.bank?.raglan) { how.set(s.id, own); continue; }
      const cap = outline(setIn(s)), parts = Object.values(s.bank.raglan.wedges || {}).map(w => ({ ...w, body: worn.find(p => p.id === w.bodice) })).filter(w => w.body && V.has(w.body.id)).map(w => ({ ...w, poly: outline(setIn(w.body)) }));
      how.set(s.id, v => {
        if (inside(cap, v)) return own(v);
        let best = null; for (const w of parts) { const q = inv(w.m, v), hit = inside(w.poly, q), d = hit ? 0 : Math.min(...w.poly.map(r => Math.hypot(r.x - q.x, r.y - q.y))); if (!best || d < best.d) best = { d, q, w }; }
        return best && best.d < 40 ? V.get(best.w.body.id)(best.q) : own(v);
      });
    }
  }
  if (front && back && !rag.length) {
    const nw = Math.abs(vertex(front, 'shoulder-left', true).x), S = vertex(front, 'shoulder-left'), sh = Math.abs(S.x), top = topOf(back), slope = (top - S.y) / Math.max(1, sh - nw), i = front.edgeNames.indexOf('attach-left-front'), U = front.points[i];
    // The garment hangs from the high point of its shoulder, set down on the body's.
    const seat = B.topAt(nw / 1000), lift = seat.z + .012 - top / 1000; below = lift; const spans = [spanAt(front), spanAt(back)], rings = new Map(), ridge = seat.y;
    const ring = y => { const k = Math.round(Math.min(y, U.y) / 6); if (!rings.has(k)) { const v = Math.max(k * 6, footOf(front)), z = v / 1000 + lift, s = B.section(z), P = spans.reduce((t, f) => { const [a, b] = f(v); return t + b - a; }, 0) / 1000; rings.set(k, { ...ringOf(Math.max(P, .3), clamp((s.b + gap + .02) / (s.a + gap + .02), .45, 1)), cy: s.cy }); } return rings.get(k); };
    const line = x => x <= nw ? top : top - (x - nw) * slope; // the shoulder seam's height at a distance from the middle
    for (const [p, face] of [[front, -1], [back, 1]]) how.set(p.id, q => {
      const r = ring(q.y), ax = Math.abs(q.x), arc = r.half / 2, [, w] = spans[face < 0 ? 0 : 1](Math.min(q.y, U.y)); // the side seam lies at the side, whichever panel is wider
      const s = clamp(q.x / w, -1, 1) * arc, [rx, ry] = r.at(s), t = clamp((line(ax) - q.y) / Math.max(20, line(ax) - U.y), 0, 1), k = q.y >= U.y ? Math.sqrt(1 - (1 - t) ** 2) : 1, x = q.y >= U.y ? q.x / 1000 + (rx - q.x / 1000) * k : rx;
      return [x, ridge * (1 - k) + (r.cy + (face < 0 ? ry : -ry)) * k, q.y / 1000 + lift];
    });
    for (const p of worn.filter(p => p.part === 'sleeve')) {
      const sg = p.stockPlacement?.side === -1 ? -1 : 1, name = sg > 0 ? 'left' : 'right', L = p.points[p.edgeNames.indexOf('attach-' + name + '-front')], cap = topOf(p), span = spanAt(p), foot = footOf(p);
      const A = [sg * sh / 1000, ridge, S.y / 1000 + lift], sh0 = M['l-shoulder'], el = M['l-elbow'], wr = M['l-wrist'], m = v => [v[0] * sg, v[1], v[2]], dir = unit(sub(m(el), m(sh0))), low = unit(sub(m(wr), m(el))), bend = len(sub(el, sh0)), start = dot(sub(A, m(sh0)), dir);
      const axis = s => { const d = s + start, on = d < bend ? add(m(sh0), mul(dir, d)) : add(m(el), mul(low, d - bend)); return on; };
      how.set(p.id, v => {
        const q = { x: v.x * sg, y: v.y }, [a, b] = span(Math.min(q.y, 0)).map(k => k * sg).sort((m, k) => m - k), mid = (a + b) / 2, half = (b - a) / 2 || 1, th = clamp((q.x - (q.y > 0 ? 0 : mid * smooth(-q.y / 120))) / (q.x < 0 && q.y > 0 ? -a : q.y > 0 ? b : half), -1, 1) * Math.PI, r = Math.max(.02, (b - a) / 1000 / (2 * Math.PI)), s = (cap - q.y) / 1000;
        const d = s + start < bend ? dir : low, up = unit(cross(cross(d, [0, 0, 1]), d)), side = [0, 1, 0]; // up: away from the body, over the arm; q.x < 0 is the front
        return add(axis(s), add(mul(up, Math.cos(th) * r), mul(side, Math.sin(th) * r)));
      });
    }
    // A hood starts up, round the head; launchGarment then lays it back, as it would hide the face.
    for (const p of worn.filter(p => p.part === 'hood')) {
      const sg = p.stockPlacement?.side === -1 ? -1 : 1, name = sg > 0 ? 'left' : 'right', turn = l => l.map(q => ({ x: q.x * sg, y: q.y })), line = n => { const l = turn(edgeLine(p, p.edgeNames.indexOf(n))); return l[0].x < l.at(-1).x ? l : l.reverse(); };
      const seamF = line(`attach-hood-${name}-front`).reverse(), seamB = line(`attach-hood-${name}-back`), spine = p.edgeNames.flatMap((n, e) => /^hood-/.test(n) ? turn(edgeLine(p, e, 10)) : []), fx = -seamF.at(-1).x, kx = seamB.at(-1).x; // each from the shoulder to the middle
      const outward = l => Math.abs(l[0].x) < Math.abs(l.at(-1).x) ? l.reverse() : l, neckF = outward(edgeLine(front, front.edgeNames.indexOf(`attach-hood-${name}-front`))), neckB = outward(edgeLine(back, back.edgeNames.indexOf(`attach-hood-${name}-back`)));
      how.set(p.id, v => {
        const q = { x: v.x * sg, y: v.y }, f = clamp(q.x < 0 ? -q.x / fx : q.x / kx, 0, 1), foot = how.get((q.x < 0 ? front : back).id)(along(q.x < 0 ? neckF : neckB, f)), edge = along(q.x < 0 ? seamF : seamB, f).y, h = Math.max(0, q.y - edge) / 1000, off = Math.min(...spine.map(w => Math.hypot(w.x - q.x, w.y - q.y))) / 1000, k = smooth(h / .08), wide = .105 * Math.sqrt(clamp(1 - (1 - off / .1) ** 2 * (off < .1 ? 1 : 0), 0, 1));
        return [foot[0] + (sg * wide - foot[0]) * k, foot[1] + (ridge + q.x / 1000 * .9 - .01 - foot[1]) * k, foot[2] + h * .97];
      });
    }
  }
  // The wearer was moved up or down so the shoulders meet the drafted ones: what hangs from the waist moves as much. A long
  // hem starts over the shoe and on the ground, not through them.
  const rise = B.rise || 0, over = ([x, y, z]) => { for (let k = 0; k < 40 && z < B.floor + .2 && B.at(x, y, z) < .008; k++) z += .005; return [x, y, z]; }, set = B.at ? over : v => v;
  const lf = get('leg-front'), lb = get('leg-back');
  if (lf && lb) {
    const crotch = p => p.points[p.edgeNames.findIndex(n => /rise-lower/.test(n)) + (p.stockPlacement?.side === -1 ? 0 : 1)] || p.points[0], yc = Math.min(crotch(lf).y, crotch(lb).y), base = lf.stockPlacement?.side === -1 ? -1 : 1, spans = [spanAt(lf), spanAt(lb)];
    const hip = M['l-hip'], knee = M['l-knee'], ankle = M['l-ankle'], axis = z => z > knee[2] ? mix(hip, knee, clamp((hip[2] - z) / (hip[2] - knee[2]), -.5, 1)) : mix(knee, ankle, clamp((knee[2] - z) / (knee[2] - ankle[2]), 0, 1.3));
    for (const p of worn.filter(p => /^leg-/.test(p.part || ''))) {
      const sg = p.stockPlacement?.side === -1 ? -1 : 1, i = p.part === 'leg-back' ? 1 : 0, face = i ? 1 : -1, waist = Math.min(...[lf, lb].flatMap(p => p.points.filter((_, e) => p.edgeNames[e] === 'waist-join' || p.edgeNames[(e + p.points.length - 1) % p.points.length] === 'waist-join')).map(q => q.y));
      how.set(p.id, q => {
        const x = q.x * sg, y = q.y, ys = Math.min(y, waist - 6), [a, b] = spans[i](ys).map(v => v * base).sort((m, n) => m - n), f = clamp((x - a) / (b - a || 1), 0, 1); // 0 at the inside, 1 at the outseam
        const z = (y > waist && i ? waist + (y - waist) * .6 : y) / 1000, P = spans.reduce((t, s) => { const [m, n] = s(ys); return t + n - m; }, 0) / 1000, r = P / (2 * Math.PI), th = (1 - f) * Math.PI, ax = axis(Math.min(z, yc / 1000) + rise), tube = [ax[0] + Math.cos(th) * r, ax[1] + face * Math.sin(th) * r];
        const s = B.section(z + rise), rg = ringOf(P * 2, clamp((s.b + .03) / (s.a + .03), .5, 1)), h = rg.at(f * rg.half / 2), trunk = [h[0], s.cy + (face < 0 ? h[1] : -h[1])], k = smooth((y - yc + 25) / 130);
        return set([sg * (tube[0] + (trunk[0] - tube[0]) * k), tube[1] + (trunk[1] - tube[1]) * k, z + rise]);
      });
    }
  }
  const sf = get('skirt-front'), sb = get('skirt-back');
  // A skirt cut as part of a ring (flared, full, a peplum) hangs by angle and depth, not by height on the pattern: its
  // waist is an arc whose ends stand well above its middle. Angle round the body, distance below the waist arc as depth.
  const polar = p => {
    const w = p.edgeNames.findIndex(m => /^waist(-join|-seam)?$/.test(m)); if (w < 0) return null;
    const pts = edgeLine(p, w, 16), a = pts[0], b = pts.at(-1), m = pts[8], chord = Math.hypot(b.x - a.x, b.y - a.y), sag = Math.abs((b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x)) / (chord || 1);
    if (sag < chord * .06) return null;
    // The circle through its two ends and middle.
    const d = 2 * (a.x * (m.y - b.y) + m.x * (b.y - a.y) + b.x * (a.y - m.y)); if (!Math.abs(d)) return null;
    const A = a.x * a.x + a.y * a.y, M = m.x * m.x + m.y * m.y, Bq = b.x * b.x + b.y * b.y, c = { x: (A * (m.y - b.y) + M * (b.y - a.y) + Bq * (a.y - m.y)) / d, y: (A * (b.x - m.x) + M * (a.x - b.x) + Bq * (m.x - a.x)) / d };
    const r0 = Math.hypot(m.x - c.x, m.y - c.y), ang = q => Math.atan2(q.x - c.x, c.y - q.y), f0 = ang(a), f1 = ang(b), lo = Math.min(f0, f1), hi = Math.max(f0, f1);
    return { c, r0, mid: (lo + hi) / 2, span: hi - lo, top: m.y, ang };
  };
  if (sf && sb && polar(sf) && polar(sb)) for (const [p, face] of [[sf, -1], [sb, 1]]) {
    const o = polar(p);
    how.set(p.id, q => {
      const rho = Math.hypot(q.x - o.c.x, q.y - o.c.y), u = clamp((o.ang(q) - o.mid) / o.span, -.5, .5), z = (o.top - Math.max(0, rho - o.r0)) / 1000 + (below ?? rise), s = B.section(z);
      const P = Math.max(2 * rho * o.span / 1000, 2 * Math.PI * Math.sqrt((s.a * s.a + s.b * s.b) / 2) + .04), r = ringOf(P, clamp((s.b + .03) / (s.a + .03), .5, 1)), [x, y] = r.at(u * r.half);
      return set([x, s.cy + (face < 0 ? y : -y), z]);
    });
  }
  else if (sf && sb) { const spans = [spanAt(sf), spanAt(sb)], low = Math.min(...[sf, sb].map(p => topOf(p))) - 14; for (const [p, face, i] of [[sf, -1, 0], [sb, 1, 1]]) how.set(p.id, q => { const [a, b] = spans[i](Math.min(q.y, low)), P = 2 * (b - a) / 1000, z = q.y / 1000 + (below ?? rise), s = B.section(z), r = ringOf(P, clamp((s.b + .03) / (s.a + .03), .5, 1)), [x, y] = r.at((q.x - (a + b) / 2) / (b - a) * r.half); return set([x, s.cy + (face < 0 ? y : -y), z]); }); }
  // Bands follow the edges they are sewn to.
  for (const p of worn.filter(p => BANDS.has(p.part))) {
    const n = p.points.length, segs = [];
    p.edgeNames.forEach((name, e) => { if (!/join/.test(name)) return; const sm = project.seams.find(s => (s.a.pieceId === p.id && s.a.edgeIndex === e) || (s.b.pieceId === p.id && s.b.edgeIndex === e)); if (!sm) return; const o = sm.a.pieceId === p.id ? sm.b : sm.a, host = worn.find(x => x.id === o.pieceId), a = p.points[e], b = p.points[(e + 1) % n]; if (!host || !how.has(host.id)) return;
      segs.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y: a.y, line: edgeLine(host, o.edgeIndex), map: how.get(host.id) }); });
    if (!segs.length) continue;
    segs.sort((a, b) => a.x0 - b.x0);
    const up = segs[0].y < (topOf(p) + footOf(p)) / 2, end = (s, rev, last) => s.map(along(s.line, (last ? 1 : 0) ^ (rev ? 1 : 0))); let best = null;
    const arm = p.part === 'cuff' ? unit(mul(sub(M['l-wrist'], M['l-elbow']), -1)) : [0, 0, 1]; if (p.part === 'cuff' && p.stockPlacement?.side === -1) arm[0] *= -1;
    for (let bits = 0; bits < 1 << segs.length; bits++) {
      const rev = segs.map((_, i) => bits >> i & 1); let open = 0; segs.forEach((s, i) => { const j = (i + 1) % segs.length; open += len(sub(end(s, rev[i], true), end(segs[j], rev[j], false))); });
      const pts = segs.flatMap((s, i) => [0, .25, .5, .75].map(f => s.map(along(s.line, rev[i] ? 1 - f : f)))), mid = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length); let area = 0; pts.forEach((q, i) => { area += dot(cross(sub(q, mid), sub(pts[(i + 1) % pts.length], mid)), arm); });
      const cost = open + (area > 0 ? 0 : .02); if (!best || cost < best.cost) best = { cost, rev, mid };
    }
    how.set(p.id, q => {
      let i = segs.findIndex(s => q.x <= s.x1); if (i < 0) i = segs.length - 1; const s = segs[i], f = clamp((q.x - s.x0) / (s.x1 - s.x0 || 1), 0, 1), at = s.map(along(s.line, best.rev[i] ? 1 - f : f)), h = Math.abs(q.y - s.y) / 1000, out = sub(at, best.mid), flat = unit([out[0], out[1], 0]);
      if (p.part === 'cuff') return add(at, mul(arm, -h));
      // Up and in, towards the neck; a tall collar (mock, turtle) leans in no further than a rib does, then stands up.
      // A shirt collar's leaf stands a little up off its stand, then turns down over it and out onto the shoulders.
      if (p.bank?.item === 'collar') { const up = Math.min(h, .008), fall = Math.max(0, h - .008); return add(at, add(mul(flat, fall * .45 - up * .2), [0, 0, up - fall * .88])); }
      if (p.part === 'neckband') { const inn = Math.min(h * .55, .011); return add(at, add(mul(flat, -inn), [0, 0, inn < h * .55 ? Math.sqrt(h * h - inn * inn) : h * .83])); }
      return add(at, [0, 0, up ? h : -h]);
    });
  }
  how.below = below;
  return how;
}

/** Makes both sides of every seam carry the same points along their length, and says which way each runs. */
function matchSeams(project, meshes, where) {
  const byId = new Map(project.pieces.map(p => [p.id, p])), out = [];
  const shares = (mesh, chain) => { const l = [0]; for (let i = 1; i < chain.length; i++) { const a = mesh.points[chain[i - 1]], b = mesh.points[chain[i]]; l.push(l[i - 1] + Math.hypot(b.x - a.x, b.y - a.y)); } if (!(l.at(-1) > 1e-6)) throw new Error('A sewn edge has no length'); return l.map(v => v / l.at(-1)); };
  const insert = (mesh, edge, ts, eps) => {
    const chain = mesh.edgeVertices[edge], fs = shares(mesh, chain), next = [];
    for (let i = 0; i < chain.length - 1; i++) {
      let from = chain[i]; const to = chain[i + 1], a = mesh.points[from], b = mesh.points[to]; next.push(from);
      for (const t of ts) if (t > fs[i] + eps && t < fs[i + 1] - eps) {
        const u = (t - fs[i]) / (fs[i + 1] - fs[i]), id = mesh.points.length; mesh.points.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
        const at = mesh.triangles.findIndex(f => [0, 1, 2].some(c => (f[c] === from && f[(c + 1) % 3] === to) || (f[c] === to && f[(c + 1) % 3] === from))); if (at < 0) throw new Error('A sewn edge is not part of its piece');
        const f = mesh.triangles[at], c = [0, 1, 2].find(c => (f[c] === from && f[(c + 1) % 3] === to) || (f[c] === to && f[(c + 1) % 3] === from)), [x, y, z] = [f[c], f[(c + 1) % 3], f[(c + 2) % 3]];
        mesh.triangles.splice(at, 1, [x, id, z], [id, y, z]); next.push(id); from = id;
      }
    }
    next.push(chain.at(-1)); mesh.edgeVertices[edge] = next;
  };
  for (const s of project.seams) {
    if (s.enabled === false) continue;
    const A = byId.get(s.a.pieceId), C = byId.get(s.b.pieceId), a = meshes.get(s.a.pieceId), b = meshes.get(s.b.pieceId); if (!a || !b) throw new Error(`${s.name} joins a piece that is not there`);
    const la = edgeLine(A, s.a.edgeIndex), lb = edgeLine(C, s.b.edgeIndex), F5 = [0, .25, .5, .75, 1], pa = F5.map(f => where.get(A.id)(along(la, f))), pb = F5.map(f => where.get(C.id)(along(lb, f))), cost = r => pa.reduce((t, p, i) => t + len(sub(p, pb[r ? 4 - i : i])) ** 2, 0), back = cost(true) < cost(false);
    const fa = shares(a, a.edgeVertices[s.a.edgeIndex]), fb = shares(b, b.edgeVertices[s.b.edgeIndex]).map(t => back ? 1 - t : t), L = Math.max(...[la, lb].map(l => l.slice(1).reduce((t, q, i) => t + Math.hypot(q.x - l[i].x, q.y - l[i].y), 0))), eps = Math.min(.45, 5 / L);
    // One set of points for both sides: the finer side's, and any of the other's that fall clear of them.
    const [lead, rest] = fa.length >= fb.length ? [fa, fb] : [fb, fa], all = lead.slice(); for (const t of rest) if (all.every(v => Math.abs(v - t) > eps)) all.push(t); all.sort((x, y) => x - y);
    // A point already close to one of them stands for it; otherwise it is put in.
    const missing = own => { const free = own.slice(); return all.filter(t => { const i = free.findIndex(v => Math.abs(v - t) <= eps + 1e-9); if (i < 0) return true; free.splice(i, 1); return false; }); };
    insert(a, s.a.edgeIndex, missing(fa), 1e-5); insert(b, s.b.edgeIndex, missing(fb).map(t => back ? 1 - t : t).sort((x, y) => x - y), 1e-5);
    const sa = shares(a, a.edgeVertices[s.a.edgeIndex]), sb = shares(b, b.edgeVertices[s.b.edgeIndex]).map(t => back ? 1 - t : t), pairs = new Set(), nearest = (l, t) => l.reduce((m, v, i) => Math.abs(v - t) < Math.abs(l[m] - t) ? i : m, 0);
    sa.forEach((t, i) => pairs.add(i + ':' + nearest(sb, t))); if (sb.length > sa.length) sb.forEach((t, j) => pairs.add(nearest(sa, t) + ':' + j));
    out.push({ s, pairs: [...pairs].map(k => k.split(':').map(Number)) });
  }
  return out;
}

/** The cloth of a drafted block, sewn and dressed (on `onto`, a character, when given): the shape Form's buildGarmentClothTopology returns, plus `dressed`. */
export function launchGarment(F, project, onto = null) {
  const worn = { ...project, pieces: project.pieces.filter(p => p.role !== 'facing') }; const B = bodyOf(F, project, onto), where = placer(worn, B), meshes = F.prepareGarmentPreviewMeshes(worn), seams = matchSeams(worn, meshes, where);
  const pos = [], tri = [], mat = [], mass = [], layers = [], ranges = [], bounds = {}, free = Math.max(.2, 240 / Math.max(40, project.fabric.weight)), starts = new Map();
  worn.pieces.forEach((p, layer) => {
    const m = meshes.get(p.id), offset = mass.length, put = where.get(p.id); if (!put) throw new Error(`${p.name} has no place on the body`); starts.set(p.id, offset);
    for (const q of m.points) { pos.push(...put(q)); mat.push(q.x, q.y); mass.push(free); layers.push(layer); }
    for (const t of m.triangles) tri.push(offset + t[0], offset + t[1], offset + t[2]);
    ranges.push({ pieceId: p.id, offset, count: m.points.length, layer }); bounds[p.id] = m.edgeVertices.map(c => c.map(i => i + offset));
  });
  const n = mass.length, P = Float64Array.from(pos), root = Int32Array.from({ length: n }, (_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, pairs = [];
  // Sewn points: matched by where they lie along their edges.
  for (const { s, pairs: stitches } of seams) for (const [k, l] of stitches) { const i = bounds[s.a.pieceId][s.a.edgeIndex][k], j = bounds[s.b.pieceId][s.b.edgeIndex][l]; pairs.push([i, j]); const x = find(i), y = find(j); if (x !== y) root[x] = y; }
  const id = Int32Array.from({ length: n }, (_, i) => find(i)), members = new Map(); id.forEach((g, i) => { if (!members.has(g)) members.set(g, []); members.get(g).push(i); });
  // What is held while dressing: the neckline with its rib, or the whole waistband.
  const held = new Uint8Array(n), hold = i => { for (const k of members.get(id[i])) held[k] = 1; };
  for (const p of worn.pieces) { if (p.part === 'neckband' || p.part === 'waistband') { const r = ranges.find(x => x.pieceId === p.id); for (let i = r.offset; i < r.offset + r.count; i++) hold(i); } p.edgeNames.forEach((name, e) => { if (/^(neck(?:-|$)|waist$|attach-hood)/.test(name)) for (const i of bounds[p.id][e]) hold(i); }); }
  // Join, spreading each edge's move into its piece so no strip of cloth is torn or crushed along a seam.
  const near = Array.from({ length: n }, () => new Set()); for (let t = 0; t < tri.length; t += 3) for (const [a, b] of [[tri[t], tri[t + 1]], [tri[t + 1], tri[t + 2]], [tri[t + 2], tri[t]]]) { near[a].add(b); near[b].add(a); }
  const move = new Float64Array(n * 3), fixed = new Uint8Array(n);
  for (const g of members.values()) if (g.length > 1) for (let c = 0; c < 3; c++) { const v = g.reduce((t, i) => t + P[i * 3 + c], 0) / g.length; for (const i of g) { move[i * 3 + c] = v - P[i * 3 + c]; fixed[i] = 1; } }
  for (let it = 0; it < 80; it++) for (let i = 0; i < n; i++) if (!fixed[i] && near[i].size) for (let c = 0; c < 3; c++) { let v = 0; for (const j of near[i]) v += move[j * 3 + c]; move[i * 3 + c] = v / near[i].size * .985; }
  for (let i = 0; i < n * 3; i++) P[i] += move[i];
  // One particle a stitch while relaxing.
  const links = [], seen = new Set(), flat = (a, b) => Math.hypot(mat[a * 2] - mat[b * 2], mat[a * 2 + 1] - mat[b * 2 + 1]) / 1000, bends = new Map();
  for (let t = 0; t < tri.length; t += 3) for (const [a, b, o] of [[tri[t], tri[t + 1], tri[t + 2]], [tri[t + 1], tri[t + 2], tri[t]], [tri[t + 2], tri[t], tri[t + 1]]]) { const k = a < b ? a * n + b : b * n + a; if (!seen.has(k)) { seen.add(k); links.push([Math.min(a, b), Math.max(a, b), flat(a, b)]); bends.set(k, [o]); } else bends.get(k).push(o); }
  const G = new Float64Array(n * 3); for (const [g, l] of members) for (let c = 0; c < 3; c++) G[g * 3 + c] = P[l[0] * 3 + c];
  const clear = (i, off, much) => { const q = B.near(G[i * 3], G[i * 3 + 1], G[i * 3 + 2]); if (q && q.d < off) for (let c = 0; c < 3; c++) G[i * 3 + c] += q.n[c] * Math.min(.04, off - q.d) * much; };
  const heads = [...members.keys()], belt = new Set(ranges.filter(r => worn.pieces[r.layer].part === 'waistband').flatMap(r => Array.from({ length: r.count }, (_, i) => id[r.offset + i])));
  for (let k = 0; k < 12; k++) for (const i of heads) if (held[i]) {
    if (!belt.has(i)) { clear(i, .02, .6); continue; }
    // A waistband opens out level from the middle until it clears the body, so it stays an even ring.
    const x = G[i * 3], y = G[i * 3 + 1], z = G[i * 3 + 2], q = B.near(x, y, z); if (!q || q.d >= .014) continue; const cy = B.section(z).cy, l = Math.hypot(x, y - cy) || 1, m = Math.min(.03, .014 - q.d); G[i * 3] += x / l * m; G[i * 3 + 1] += (y - cy) / l * m;
  }
  const soft = [...bends.values()].filter(o => o.length === 2).map(([a, b]) => [id[a], id[b], flat(a, b)]), stiff = links.map(([a, b, l]) => [id[a], id[b], l]).filter(l => l[0] !== l[1]);
  const pull = (list, k, only) => { for (const [a, b, rest] of list) { if (a === b) continue; const wa = held[a] ? 0 : 1, wb = held[b] ? 0 : 1; if (!wa && !wb) continue; const dx = G[b * 3] - G[a * 3], dy = G[b * 3 + 1] - G[a * 3 + 1], dz = G[b * 3 + 2] - G[a * 3 + 2], d = Math.hypot(dx, dy, dz) || 1e-6; if (only && d > rest) continue; const m = (d - rest) / d * k / (wa + wb); G[a * 3] += dx * m * wa; G[a * 3 + 1] += dy * m * wa; G[a * 3 + 2] += dz * m * wa; G[b * 3] -= dx * m * wb; G[b * 3 + 1] -= dy * m * wb; G[b * 3 + 2] -= dz * m * wb; } };
  const hoods = ranges.filter(r => worn.pieces[r.layer].part === 'hood'), cowl = heads.filter(g => !held[g] && members.get(g).some(i => hoods.some(r => i >= r.offset && i < r.offset + r.count)));
  // The hood's own stiffness: each point leans towards the middle of its neighbours, so it folds broadly instead of crumpling.
  const round = cowl.map(g => { const l = new Set(); for (const i of members.get(g)) for (const j of near[i]) if (id[j] !== g) l.add(id[j]); return [g, [...l]]; }), ease = k => { for (const [g, l] of round) for (let c = 0; c < 3; c++) { let v = 0; for (const j of l) v += G[j * 3 + c]; G[g * 3 + c] += (v / l.length - G[g * 3 + c]) * k; } };
  const isHood = new Set(cowl), bodice = cowl.length ? stiff.filter(l => !isHood.has(l[0]) && !isHood.has(l[1])) : stiff, bodiceSoft = cowl.length ? soft.filter(l => !isHood.has(l[0]) && !isHood.has(l[1])) : soft, trunk = heads.filter(g => !isHood.has(g)), start = G.slice(), skin = Math.max(.011, F.garmentSolverProfile(project).collisionThickness * 1.4); // the solver's own distance from the body
  for (let it = 0; it < 140; it++) { pull(bodice, .7); pull(bodiceSoft, .06, true); if (it % 4 === 3) for (const i of trunk) if (!held[i]) clear(i, .012, .8); }
  // On a character a top is then let go and hung without friction, so the neckline and the hem come to rest where their
  // own lengths let them, and nothing is caught half way down.
  if (onto && !worn.pieces.some(p => p.part === 'waistband')) { held.fill(0); for (let it = 0; it < HANG; it++) { const g = .0006 * clamp((HANG - it) / HANG * 2 - .3, .05, 1); for (const i of trunk) G[i * 3 + 2] -= g; for (let j = 0; j < 3; j++) pull(bodice, .8); pull(bodiceSoft, .05, true); for (const i of trunk) clear(i, skin, .7); } }
  // On Form's own figure the neckline only gives a little, so the cloth beside it is not left stretched, and stays held.
  else if (!onto && !belt.size) { const kept = held.slice(); held.fill(0); for (let it = 0; it < 60; it++) { pull(bodice, .7); if (it % 4 === 3) for (const i of trunk) clear(i, .012, .8); } held.set(kept); }
  // The hood goes with the neckline it is sewn to.
  for (let it = 0; it < 90; it++) for (const [g, l] of round) for (let c = 0; c < 3; c++) { let v = 0; for (const j of l) v += G[j * 3 + c] - start[j * 3 + c]; G[g * 3 + c] = start[g * 3 + c] + v / l.length * .99; }
  if (cowl.length && project.hoodDown !== false) {
    // Pushed back off the head: turned about the nape a little at a time, the cloth following, then left to sink.
    held.fill(0); for (const r of hoods) worn.pieces[r.layer].edgeNames.forEach((name, e) => { if (/^attach-hood/.test(name)) for (const i of bounds[r.pieceId][e]) hold(i); });
    const rim = heads.filter(g => held[g]), hy = Math.max(...rim.map(g => G[g * 3 + 1])) - .01, hz = Math.max(...rim.map(g => G[g * 3 + 2])), steps = 70, own = stiff.filter(l => isHood.has(l[0]) || isHood.has(l[1])), ownSoft = soft.filter(l => isHood.has(l[0]) || isHood.has(l[1]));
    for (let k = 0; k < steps + 80; k++) {
      if (k < steps) { const a = HOOD_BACK / steps, ca = Math.cos(a), sa = Math.sin(a); for (const g of cowl) { const u = G[g * 3 + 1] - hy, w = G[g * 3 + 2] - hz; G[g * 3 + 1] = hy + u * ca + w * sa; G[g * 3 + 2] = hz + w * ca - u * sa; } }
      else for (const g of cowl) G[g * 3 + 2] -= .0025;
      for (let j = 0; j < 6; j++) { ease(.3); pull(own, .8); pull(ownSoft, .35, true); }
      if (k > steps * .4) for (const g of cowl) clear(g, skin + .02, .8);
    }
  }
  const positions = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) positions[i * 3 + c] = G[id[i] * 3 + c];
  // The constraints Form's solver works with, resting at the lengths the pieces were cut to.
  const fab = project.fabric, stiffness = s => Math.min(.995, .55 + (1 - clamp(s, 0, 100) / 100) * .44), warp = stiffness(fab.stretchWarp), weft = stiffness(fab.stretchWeft), bias = stiffness(fab.stretchBias), bendK = .04 + fab.bend * .34, constraints = [];
  const hooded = i => worn.pieces[layers[i]].part === 'hood', grain = layers.map(l => { const p = worn.pieces[l]; return (p.grainAngle || 0) * Math.PI / 180; });
  for (const [a, b, rest] of links) { const ang = Math.atan2(mat[b * 2 + 1] - mat[a * 2 + 1], mat[b * 2] - mat[a * 2]) - grain[a], c = Math.abs(Math.cos(ang)), s = Math.abs(Math.sin(ang)), d = 4 * c * c * s * s; constraints.push({ a, b, rest, stiffness: (weft * c * c + warp * s * s) * (1 - d) + bias * d, kind: 'structural' }); }
  for (const o of bends.values()) if (o.length === 2) constraints.push({ a: o[0], b: o[1], rest: flat(o[0], o[1]), stiffness: hooded(o[0]) ? .02 : bendK, kind: 'bend' }); // a hood lies folded over: held to its flat shape it would stand up
  for (const [a, b] of pairs) if (a !== b) constraints.push({ a, b, rest: .001, stiffness: .92, kind: 'seam', activationFrames: 1 });
  const inverseMass = new Float32Array(n); for (let i = 0; i < n; i++) inverseMass[i] = held[id[i]] ? 0 : free;
  return { positions, triangles: new Uint32Array(tri), materialCoordinates: new Float32Array(mat), inverseMass, layers: new Uint16Array(layers), constraints, capsules: [], seamSamples: pairs.length, pieceParticleRanges: ranges, pieceBoundaries: bounds, solverProfile: F.garmentSolverProfile(project), dressed: true, onto: !!onto };
}
