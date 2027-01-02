// Tests for the production marks and files (site/lab-pattern-marks.mjs), on a small stand-in for Form's pattern engine.
// Run: node --test tools/lab/pattern-marks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../site/lab-pattern-marks.mjs';

// The four engine calls the marks module makes: straight edges, or cubics from `curves`.
const cubic = (P, u) => { const v = 1 - u; return { x: v * v * v * P[0].x + 3 * v * v * u * P[1].x + 3 * v * u * u * P[2].x + u * u * u * P[3].x, y: v * v * v * P[0].y + 3 * v * v * u * P[1].y + 3 * v * u * u * P[2].y + u * u * u * P[3].y }; };
const F = {
  samplePatternEdge(p, i) {
    const A = p.points[i], B = p.points[(i + 1) % p.points.length], c = (p.curves || []).find(x => x.edgeIndex === i);
    if (!c) return [A, B];
    return Array.from({ length: 25 }, (_, k) => cubic([A, c.c1, c.c2, B], k / 24));
  },
  patternOutline(p) { return { points: p.points.flatMap((_, i) => F.samplePatternEdge(p, i).slice(0, -1)) }; },
  patternEdgeLength(p, i) { const s = F.samplePatternEdge(p, i); let L = 0; for (let k = 1; k < s.length; k++) L += Math.hypot(s[k].x - s[k - 1].x, s[k].y - s[k - 1].y); return L; },
  pointAlongPatternEdge(p, i, f) {
    const s = F.samplePatternEdge(p, i), L = F.patternEdgeLength(p, i); let want = f * L;
    for (let k = 1; k < s.length; k++) {
      const a = s[k - 1], b = s[k], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (want <= l || k === s.length - 1) { const t = l ? Math.min(1, want / l) : 0; return { point: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, tangent: { x: (b.x - a.x) / (l || 1), y: (b.y - a.y) / (l || 1) } }; }
      want -= l;
    }
  }
};
const rect = (id, w, h, extra = {}) => ({ id, name: id, role: 'front', points: [{ x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 }, { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }], edgeNames: ['hem', 'side-right', 'waist', 'side-left'], seamAllowance: 10, cutQuantity: 1, position: { x: 0, y: 0 }, ...extra });
const box = pts => { const xs = pts.map(q => q.x), ys = pts.map(q => q.y); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const near = (a, b, tol = .5) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('the cutting line takes each edge\'s allowance, 25 mm on hems', () => {
  const p = rect('P', 200, 300), b = box(M.cutLine(F, p));
  near(b.y0, -150 - 25); near(b.y1, 150 + 10); near(b.x0, -100 - 10); near(b.x1, 100 + 10);
  assert.equal(M.allowanceOf({ ...p, edgeAllowance: [null, 15] }, 1), 15);
});

test('a dart has its drill hole 10 mm in from the point, and its legs carry no notches', () => {
  // Waist edge with a dart: legs at x = ±10, point 90 mm down.
  const p = { ...rect('D', 200, 300), points: [{ x: -100, y: -150 }, { x: 100, y: -150 }, { x: 100, y: 150 }, { x: 10, y: 150 }, { x: 0, y: 60 }, { x: -10, y: 150 }, { x: -100, y: 150 }], edgeNames: ['hem', 'side', 'waist', 'Dart leg', 'Dart leg', 'waist', 'side'] };
  const project = { pieces: [p], seams: [{ a: { pieceId: 'D', edgeIndex: 3 }, b: { pieceId: 'D', edgeIndex: 4 }, enabled: true }] };
  const d = M.darts(F, project, p);
  assert.equal(d.length, 1); near(d[0].drill.x, 0); near(d[0].drill.y, 70); near(d[0].intake, 20); near(d[0].depth, 90);
  assert.equal(M.pleats(F, project, p).length, 0);
});

test('a pleat (a dart with no depth) gets fold and placement lines and two notches, and is not a dart', () => {
  // Waist edge with a 25 mm pleat: A (0,150), fold point M (25,150), A′ (50,150) all on the waist line.
  const p = { ...rect('Q', 250, 300), points: [{ x: -125, y: -150 }, { x: 125, y: -150 }, { x: 125, y: 150 }, { x: 50, y: 150 }, { x: 25, y: 150 }, { x: 0, y: 150 }, { x: -125, y: 150 }], edgeNames: ['hem', 'side', 'waist', 'Pleat', 'Pleat', 'waist', 'side'] };
  const project = { pieces: [p], seams: [{ a: { pieceId: 'Q', edgeIndex: 3 }, b: { pieceId: 'Q', edgeIndex: 4 }, enabled: true }] };
  assert.equal(M.darts(F, project, p).length, 0);
  const [pl] = M.pleats(F, project, p);
  near(pl.intake, 50);
  // Both lines run from the edge straight down into the piece.
  for (const [a, b] of [pl.place, pl.fold]) { near(a.y, 150); assert.ok(b.y < a.y - 50); near(a.x, b.x); }
  assert.deepEqual([pl.place[0].x, pl.fold[0].x].sort((x, y) => x - y), [0, 50]);
  const n = M.notches(F, project, p);
  // A notch is cut from the cutting line (10 mm out) 5 mm in, so it shows on the cut cloth.
  const at = x => n.some(([a, b]) => Math.abs(a.x - x) < .5 && Math.abs(a.y - 160) < .5 && Math.abs(b.y - 155) < .5);
  assert.ok(at(0) && at(50), 'pleat lines are notched on the cutting line');
});

test('the DXF carries AAMA layers: cut 1, sew 14, notches 4, grain 7, internal lines 8, text 15', () => {
  const p = { ...rect('Q', 250, 300), points: [{ x: -125, y: -150 }, { x: 125, y: -150 }, { x: 125, y: 150 }, { x: 50, y: 150 }, { x: 25, y: 150 }, { x: 0, y: 150 }, { x: -125, y: 150 }], edgeNames: ['hem', 'side', 'waist', 'Pleat', 'Pleat', 'waist', 'side'] };
  const project = { name: 'Test', pieces: [p], seams: [{ a: { pieceId: 'Q', edgeIndex: 3 }, b: { pieceId: 'Q', edgeIndex: 4 }, enabled: true }], fabric: { name: 'Poplin' } };
  const dxf = M.patternDxf(F, project, { size: 'M' }), lines = dxf.split('\n');
  const entities = []; for (let i = 0; i < lines.length - 3; i += 2) if (lines[i] === '0' && ['POLYLINE', 'LINE', 'TEXT', 'POINT'].includes(lines[i + 1]) && lines[i + 2] === '8') entities.push(lines[i + 1] + '@' + lines[i + 3]);
  const has = k => entities.includes(k);
  assert.ok(has('POLYLINE@1') && has('POLYLINE@14') && has('LINE@4') && has('LINE@7') && has('LINE@8'), entities.join(' '));
  assert.ok(entities.filter(e => e.startsWith('TEXT')).every(e => e === 'TEXT@15' || e === 'TEXT@1'), 'text is piece fields (1) or notes (15)');
  assert.ok(has('POINT@2') && has('TEXT@1'), 'turn points and the ASTM piece fields');
  assert.ok(dxf.includes('LTYPE\n70\n1\n0\nLTYPE\n2\nCONTINUOUS') && dxf.includes('Style Name: Test') && dxf.includes('Units: METRIC'), 'line types and the style header');
  assert.ok(dxf.includes('Piece Name: Q') && dxf.includes('$INSUNITS\n70\n4\n') && dxf.endsWith('0\nEOF\n'));
});

test('the SVG has a pleats layer and the PDF opens with the right page size', () => {
  const project = { name: 'Test', pieces: [rect('A', 300, 400)], seams: [], fabric: { name: 'Poplin' } };
  const svg = M.patternSvg(F, project);
  for (const id of ['cutting-line', 'sewing-line', 'notches', 'grainlines', 'drill-holes', 'pleats', 'labels']) assert.ok(svg.includes(`id="${id}"`), id);
  const pdf = new TextDecoder('latin1').decode(M.patternPdf(F, project, { paper: 'a4' }));
  assert.ok(pdf.startsWith('%PDF-1.4') && pdf.includes('/MediaBox [0 0 595.28 841.89]') && pdf.trimEnd().endsWith('%%EOF'));
});

test('a facing is labelled to be cut again in interfacing', () => {
  assert.ok(M.labelLines({}, { ...rect('F', 100, 50), role: 'facing' }, 'M').some(t => /interfacing/.test(t)));
  assert.ok(!M.labelLines({}, rect('F', 100, 50), 'M').some(t => /interfacing/.test(t)));
});

test('the marker lays pieces across the fabric and counts mirrored pairs and quantities', () => {
  // Two 480 × 480 pieces (500 × 500 cut) sit side by side on 150 cm cloth: about half a metre.
  const two = M.marker(F, { pieces: [rect('A', 480, 480, { edgeNames: ['side', 'side', 'side', 'side'] }), rect('B', 480, 480, { edgeNames: ['side', 'side', 'side', 'side'] })] }, { width: 1500 });
  assert.equal(two.count, 2); near(two.length, 500, 6); assert.ok(two.used > .6 && two.used <= 1);
  // Cut 2 as a mirrored pair: four pieces, three across, so two rows.
  const four = M.marker(F, { pieces: [rect('A', 480, 480, { cutQuantity: 2, mirror: true, edgeNames: ['side', 'side', 'side', 'side'] })] }, { width: 1500 });
  assert.equal(four.count, 4); near(four.length, 1004, 10);
  // A long piece with its grain across (90°) is turned so its grain runs down the cloth: 1 m long, not 20 cm.
  const cross = M.marker(F, { pieces: [rect('L', 1000, 180, { grainAngle: 90, edgeNames: ['side', 'side', 'side', 'side'] })] }, { width: 1500 });
  near(cross.length, 1020, 6);
  // Wider than the cloth: reported, not laid.
  const wide = M.marker(F, { pieces: [rect('W', 1600, 100, { edgeNames: ['side', 'side', 'side', 'side'] })] }, { width: 1500 });
  assert.equal(wide.tooWide, 'W');
});

test('the marker nests shaped pieces closer than their boxes', () => {
  // Two right triangles 600 × 600 (cut size about 640): boxes need 1.3 m in a column; nested, one turned, far less.
  const tri = id => ({ id, name: id, role: 'free', points: [{ x: 0, y: 0 }, { x: 600, y: 0 }, { x: 0, y: 600 }], edgeNames: ['side', 'side', 'side'], seamAllowance: 10, cutQuantity: 1, position: { x: 0, y: 0 } });
  const m = M.marker(F, { pieces: [tri('A'), tri('B')] }, { width: 700 });
  assert.ok(m.length < 1000, `nested length ${Math.round(m.length)} mm`);
});

test('the seam report matches equal edges and flags a mismatch', () => {
  const a = rect('A', 200, 300), b = rect('B', 200, 280);
  const r = M.seamReport(F, { pieces: [a, b], seams: [{ a: { pieceId: 'A', edgeIndex: 1 }, b: { pieceId: 'B', edgeIndex: 3 }, enabled: true }, { a: { pieceId: 'A', edgeIndex: 0 }, b: { pieceId: 'B', edgeIndex: 0 }, enabled: true }] });
  assert.equal(r.length, 2);
  assert.equal(r[1].state, 'match');
  assert.equal(r[0].state, 'ease');
});

test('a hem corner is the side seam reflected across the fold: a tapered leg flares out at the hem allowance', () => {
  // A leg 300 wide at the top narrowing to 200 at the hem (edge 0, y = -150).
  const p = { ...rect('L', 200, 300), points: [{ x: -100, y: -150 }, { x: 100, y: -150 }, { x: 150, y: 150 }, { x: -150, y: 150 }], edgeNames: ['hem', 'side', 'waist', 'side'] };
  const cut = M.cutLine(F, p), low = cut.filter(q => q.y < -160), xs = low.map(q => q.x);
  // At the fold the side's cut line is at x ≈ 111; folded up, the side narrows outwards, so the hem's cut edge is wider still.
  const atFold = cut.filter(q => Math.abs(q.y + 150) < 1).map(q => q.x);
  assert.ok(Math.abs(Math.max(...xs) - Math.max(...atFold) - 25 * 50 / 300) < .6, `the hem allowance flares: ${Math.max(...xs).toFixed(1)} vs ${Math.max(...atFold).toFixed(1)}`);
  // Straight sides keep a square corner.
  const sq = M.cutLine(F, rect('S', 200, 300)), b = box(sq); near(b.x1, 110); near(b.y0, -175);
});

test('an edge with no length does not take the seam allowance off its corner', () => {
  const p = { id: 'z', name: 'Z', role: 'free', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], edgeNames: ['a', 'b', 'c', 'd', 'e'], seamAllowance: 10, position: { x: 0, y: 0 } };
  const c = M.cutLine(F, p), xs = c.map(q => q.x), ys = c.map(q => q.y);
  assert.ok(Math.max(...xs) >= 109.5 && Math.min(...ys) <= -9.5, 'the allowance goes all the way round');
});
