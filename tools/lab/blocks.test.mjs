// The Garment Lab's drafted starting blocks (site/lab-blocks.mjs), checked on Form's own engine in every size: seams
// walk, outlines are sound, sleeve caps and crotch curves are drawn as they should be, the garments grow with the size,
// and what the shop does with them (price, saved designs, cutting files) holds.
// Run: node --test tools/lab/blocks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as B from '../../site/lab-blocks.mjs';
import * as M from '../../site/lab-pattern-marks.mjs';
import * as L from '../../site/lab-launch.mjs';
import { madeFacts, pricedAs } from '../../labkit/made.mjs';
import { validateCommissionProject } from '../../server/lab/commissions.mjs';

// Form's engine reads the page's own three.js from the global scope.
const stub = () => ({ style: {}, getContext: () => null, addEventListener() {} });
globalThis.self ??= globalThis; globalThis.window ??= globalThis;
globalThis.document ??= { createElementNS: stub, createElement: stub, currentScript: { src: 'http://x/three.min.js' }, baseURI: 'http://x/' }; globalThis.location ??= { href: 'http://x/' };
if (!globalThis.THREE) vm.runInThisContext(readFileSync(new URL('../../assets/three.min.js', import.meta.url), 'utf8'));
const F = await import('../../site/form/form-fabric.mjs');

const all = B.BLOCKS.flatMap(b => B.BLOCK_SIZES.map(size => [b.id, size]));
const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
const outline = p => p.points.flatMap((_, e) => B.edgePoints(p, e, 12).slice(0, -1));
const area = q => Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a.x * b.y - b.x * a.y; }, 0) / 2);
function crossesItself(q) {
  const n = q.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue;
    const [a, b, c, d] = [q[i], q[i + 1], q[j], q[(j + 1) % n]];
    if (cross(a, b, c) * cross(a, b, d) < -1e-3 && cross(c, d, a) * cross(c, d, b) < -1e-3) return true;
  }
  return false;
}
const named = (project, id) => project.pieces.find(p => p.id === id);

test('every block in every size is a sound pattern the engine and the server accept', () => {
  for (const [id, size] of all) {
    const p = B.draftBlock(id, { size }), at = `${id} ${size}`;
    for (const x of p.pieces) {
      const q = outline(x); assert.ok(area(q) > 1000, `${at} ${x.name}: no area`); assert.ok(!crossesItself(q), `${at} ${x.name} crosses itself`);
      assert.equal(x.edgeNames.length, x.points.length, `${at} ${x.name}: a name for every edge`); assert.ok(Number.isFinite(x.grainAngle ?? 0));
      F.updatePatternPiece(p, x);
    }
    const audit = F.auditGarment(p); assert.ok(audit.ready, `${at}: ${audit.findings.filter(f => f.severity === 'error').map(f => f.message).join('; ')}`);
    const back = F.parseGarment(F.serializeGarment(p));
    assert.equal(back.block, id); assert.ok(B.isUnedited(back), `${at}: still itself after a save`);
    validateCommissionProject(JSON.parse(F.serializeGarment(p)));
    assert.deepEqual(M.productionCheck(F, p).filter(i => i.level !== 'info'), [], at);
  }
});

test('seams walk: equal lengths, or the ease they are drafted with', () => {
  for (const [id, size] of all) {
    const p = B.draftBlock(id, { size });
    for (const s of p.seams) {
      const a = named(p, s.a.pieceId), b = named(p, s.b.pieceId), la = B.edgeLen(a, s.a.edgeIndex), lb = B.edgeLen(b, s.b.edgeIndex), ratio = lb / la / (s.stated || 1);
      const cap = a.part === 'sleeve' || b.part === 'sleeve', legs = /leg/.test(a.part || '');
      assert.ok(Math.abs(ratio - 1) <= (cap || legs ? .016 : .006), `${id} ${size}: ${a.name} ${a.edgeNames[s.a.edgeIndex]} ${la.toFixed(1)} to ${b.name} ${lb.toFixed(1)}`);
      if (s.stated) assert.ok(s.stated > .65 && s.stated < 1.02, `${id}: stated ${s.stated}`);
    }
  }
});

test('a sleeve cap is a real cap: a curve with 0 to 2.5% ease over the armhole, and its notches', () => {
  for (const [id, size] of all.filter(([id]) => ['tshirt', 'hoodie', 'crewneck', 'dress'].includes(id))) {
    const p = B.draftBlock(id, { size });
    for (const sleeve of p.pieces.filter(x => x.part === 'sleeve')) {
      let cap = 0, hole = 0;
      for (const s of p.seams) {
        const [mine, other] = s.a.pieceId === sleeve.id ? [s.a, s.b] : [s.b, s.a]; if (mine.pieceId !== sleeve.id || !['front', 'back'].includes(named(p, other.pieceId).part)) continue;
        cap += B.edgeLen(sleeve, mine.edgeIndex); hole += B.edgeLen(named(p, other.pieceId), other.edgeIndex);
        assert.ok(sleeve.curves.some(c => c.edgeIndex === mine.edgeIndex), `${id}: the cap is curved`);
      }
      assert.ok(hole > 300, `${id} ${size}: armhole ${hole}`); assert.ok(cap / hole >= 1 && cap / hole <= 1.025, `${id} ${size}: cap ease ${(cap / hole).toFixed(4)}`);
      assert.ok(sleeve.notches?.length >= 2, `${id}: cap notches`);
    }
  }
});

test('the crotch is one smooth curve from rise to inseam seam, longer at the back', () => {
  for (const [id, size] of all.filter(([id]) => ['cargo', 'trousers', 'shorts'].includes(id))) {
    const p = B.draftBlock(id, { size }), rise = {};
    for (const x of p.pieces.filter(q => /^leg-/.test(q.part))) {
      const es = x.edgeNames.map((n, i) => /rise/.test(n) ? i : -1).filter(i => i >= 0); assert.equal(es.length, 2, 'a rise in two parts');
      rise[x.part] = es.reduce((t, e) => t + B.edgeLen(x, e), 0);
      const [e] = es.filter(i => es.includes((i + 1) % x.points.length)), a = B.edgePoints(x, e, 64), b = B.edgePoints(x, (e + 1) % x.points.length, 64);
      const u = { x: a.at(-1).x - a.at(-2).x, y: a.at(-1).y - a.at(-2).y }, v = { x: b[1].x - b[0].x, y: b[1].y - b[0].y };
      const turn = Math.abs(Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y)) * 180 / Math.PI; assert.ok(turn < 6, `${id} ${size} ${x.name}: the crotch turns ${turn.toFixed(1)}° at the join`);
    }
    assert.ok(rise['leg-back'] > rise['leg-front'] + 20, `${id} ${size}: the back rise is longer`);
  }
});

test('finished measurements grow with the size and with the fit', () => {
  for (const { id } of B.BLOCKS) {
    const rows = B.BLOCK_SIZES.map(size => B.finishedMeasurements(B.draftBlock(id, { size })));
    assert.ok(rows[0].length >= 4, id + ': a readout');
    // The shop's shorts chart gives M and L the same outseam while the rise grows, so that inseam may shorten once.
    for (const { key } of rows[0]) if (!(id === 'shorts' && key === 'inseam')) for (let i = 1; i < rows.length; i++) {
      const was = rows[i - 1].find(x => x.key === key).mm, now = rows[i].find(x => x.key === key).mm;
      assert.ok(now >= was - 1, `${id} ${key}: ${B.BLOCK_SIZES[i - 1]} ${was} mm, ${B.BLOCK_SIZES[i]} ${now} mm`);
    }
    const key = rows[0].some(x => x.key === 'chest') ? 'chest' : 'hip', girth = fit => B.finishedMeasurements(B.draftBlock(id, { options: { fit } })).find(x => x.key === key).mm;
    assert.ok(girth('slim') < girth('regular') && girth('regular') < girth('relaxed'), id + ': fits');
  }
});

test('a block cut to a body follows its measurements, and a reshaped one keeps its changes in another size', () => {
  const body = { height: 1830, bust: 1000, waist: 840, hip: 1020, neck: 385, shoulder: 440, armLength: 650, inseam: 860 };
  for (const { id } of B.BLOCKS) {
    const own = B.draftBlock(id, { size: 'L', body }); assert.ok(F.auditGarment(own).ready, id); assert.ok(own.pieces.every(x => !crossesItself(outline(x))), id);
    const L = B.draftBlock(id, { size: 'L' }); assert.notEqual(B.shapeSign(own), B.shapeSign(L), id);
  }
  const tee = B.draftBlock('tshirt', { size: 'M' }), front = tee.pieces.find(p => p.part === 'front'), hem = front.edgeNames.indexOf('hem');
  const cut = structuredClone(tee), q = cut.pieces.find(p => p.id === front.id).points[hem]; q.y -= 80;
  assert.ok(!B.isUnedited(cut));
  const big = B.regrade(cut, { size: 'XL' }), plain = B.draftBlock('tshirt', { size: 'XL' }), a = big.pieces.find(p => p.id === front.id).points[hem], b = plain.pieces.find(p => p.id === front.id).points[hem];
  assert.ok(Math.abs(b.y - a.y - 80) < 1.5 && Math.abs(b.x - a.x) < 1.5, 'the 8 cm longer corner is 8 cm longer in XL');
  const round = B.regrade(B.regrade(cut, { size: 'XXL' }), { size: 'M' }), z = round.pieces.find(p => p.id === front.id).points[hem];
  assert.ok(Math.hypot(z.x - q.x, z.y - q.y) < 1.5, 'and there and back is the same pattern');
});

test('every block can be put round the body sewn, without a piece torn from its neighbour', () => {
  for (const { id } of B.BLOCKS) {
    const t = L.launchGarment(F, { ...F.emptyGarmentProject(), ...B.draftBlock(id, { size: 'M' }), avatarProfile: F.emptyGarmentProject().avatarProfile });
    assert.ok(t.positions.every(Number.isFinite), id + ': finite');
    let worst = 0; for (const c of t.constraints) if (c.kind === 'structural' || c.type === 'structural') { const d = Math.hypot(...[0, 1, 2].map(k => t.positions[c.a * 3 + k] - t.positions[c.b * 3 + k])); worst = Math.max(worst, d); }
    assert.ok(worst < .09, `${id}: an edge ${(worst * 100).toFixed(1)} cm long at the start`);
  }
});

test('a plain block costs what its garment costs, in every size and fit', () => {
  const garment = { tshirt: 'tee', hoodie: 'hoodie', crewneck: 'crewneck', cargo: 'sweatpants', trousers: 'sweatpants', shorts: 'shorts', skirt: 'shorts', dress: 'hoodie' };
  for (const [id, size] of all) for (const fit of ['slim', 'regular', 'relaxed']) { const f = madeFacts(B.draftBlock(id, { size, options: { fit } })); assert.equal(pricedAs(f.kind, f.areaM2), garment[id], `${id} ${size} ${fit} ${f.areaM2}`); }
  const crew = B.draftBlock('crewneck', { size: 'M' }), hood = B.draftBlock('hoodie', { size: 'M' }).pieces.find(p => p.part === 'hood');
  assert.equal(madeFacts({ ...crew, pieces: [...crew.pieces, hood] }).kind, 'hoodie', 'a crewneck with a hood is a hoodie');
  assert.equal(madeFacts({ kind: 'trousers', block: 'crewneck', pieces: [] }).kind, 'trousers');
});

test('bands are opened out for the cutter, with both halves marked and the fold drawn', () => {
  const p = B.draftBlock('hoodie', { size: 'M' }), whole = M.unfolded(p);
  for (const x of p.pieces.filter(q => q.foldEdge != null)) {
    const y = named(whole, x.id); assert.ok(Math.abs(area(outline(y)) / area(outline(x)) - 2) < .01, x.name + ': twice the cloth'); assert.ok(!crossesItself(outline(y)), x.name); assert.equal(y.fold.length, 2);
  }
  assert.ok(whole.seams.length > p.seams.length);
  for (const s of whole.seams) for (const r of [s.a, s.b]) assert.ok(r.edgeIndex >= 0 && r.edgeIndex < named(whole, r.pieceId).points.length);
  assert.equal(M.seamReport(F, whole).filter(r => r.state === 'mismatch').length, 0);
});

test('the graded set is one nest: every size of every piece in the DXF, the SVG and the PDF', () => {
  for (const id of ['tshirt', 'cargo']) {
    const p = B.draftBlock(id, { size: 'L' }), sets = B.gradedSet(p); assert.deepEqual(sets.map(s => s.size), [...B.BLOCK_SIZES]);
    const dxf = M.nestDxf(F, sets), blocks = dxf.match(/\nBLOCK\n/g).length; assert.equal(blocks, p.pieces.length * 6); for (const z of B.BLOCK_SIZES) assert.ok(dxf.includes(`Size: ${z}`)); assert.ok(dxf.trim().endsWith('EOF'));
    const svg = M.nestSvg(F, sets); for (const z of B.BLOCK_SIZES) assert.ok(svg.includes(`id="size-${z}"`)); assert.ok(!/NaN|undefined/.test(svg + dxf));
    const pdf = Buffer.from(M.nestPdf(F, sets)).toString('latin1'); assert.ok(pdf.startsWith('%PDF-1.4') && !/NaN|undefined/.test(pdf));
  }
});
test('no cutting line crosses itself', async () => {
  const { cutLine } = await import('../../site/lab-pattern-marks.mjs');
  const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  for (const { id } of B.BLOCKS) for (const size of B.BLOCK_SIZES) for (const p of B.draftBlock(id, { size }).pieces) {
    const l = cutLine(F, p).filter((q, i, a) => { const n = a[(i + 1) % a.length]; return Math.hypot(q.x - n.x, q.y - n.y) > .01; });
    for (let i = 0; i < l.length; i++) for (let j = i + 2; j < l.length; j++) {
      if (i === 0 && j === l.length - 1) continue; const a = l[i], b = l[i + 1], c = l[j], d = l[(j + 1) % l.length];
      assert.ok(!(side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6), `${id} ${size} ${p.name}`);
    }
  }
});
