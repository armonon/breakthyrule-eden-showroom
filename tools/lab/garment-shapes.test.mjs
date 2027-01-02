// Garment shapes in the pattern bank: the waist seam and its skirts (gathered, flared, peplum, cut as a sector of a ring),
// raglan and batwing sleeves, the shirt collar on a stand, and fronts that open (button, zip), cut as two fronts.
// Run: node --test tools/lab/garment-shapes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../node_modules/three/build/three.module.js';
globalThis.THREE = THREE; globalThis.window = globalThis;
const F = await import('../../site/form/form-fabric.mjs');
const K = await import('../../site/lab-blocks.mjs?v=3');
const B = await import('../../site/lab-pattern-bank.mjs');
const L = await import('../../site/lab-launch.mjs');
const M = await import('../../site/lab-pattern-marks.mjs');
const T = await import('../../site/lab-techpack.mjs');

const run = (kind, ids) => { let pr = K.draftBlock(kind, { size: 'M' }); for (const id of ids) { const it = B.item(id), why = it.check(pr); assert.equal(why, null, `${kind} takes ${id}`); pr = it.apply(pr, F).project; } return pr; };
const shape = p => JSON.stringify([p.points, p.edgeNames]);
function sound(pr, label) {
  for (const p of pr.pieces) assert.doesNotThrow(() => F.updatePatternPiece(pr, p), `${label}: ${p.name} is a valid outline`);
  for (const s of pr.seams) for (const x of [s.a, s.b]) { const p = pr.pieces.find(q => q.id === x.pieceId); assert.ok(p && p.edgeNames[x.edgeIndex] != null, `${label}: seam ${s.name} names a real edge`); }
  for (const r of M.seamReport(F, pr)) if (!r.dart) assert.notEqual(r.state, 'mismatch', `${label}: ${r.seam.name} matches`);
  assert.ok(L.canLaunch(pr), `${label}: the Lab's launcher dresses it`);
  const t = L.launchGarment(F, pr); assert.ok(t.positions.length > 0 && t.positions.every(Number.isFinite), `${label}: it drapes`);
  return t;
}
const bounds = (pr, t, name) => { const r = t.pieceParticleRanges.find(x => pr.pieces.find(p => p.id === x.pieceId)?.name === name), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = r.offset; i < r.offset + r.count; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], t.positions[i * 3 + k]); hi[k] = Math.max(hi[k], t.positions[i * 3 + k]); } return { lo, hi }; };

test('a waist seam cuts a dress into bodice and skirt, and comes out again exactly', () => {
  const dress = K.draftBlock('dress', { size: 'M' }), cut = run('dress', ['body-waist']);
  assert.equal(cut.pieces.length, dress.pieces.length + 2);
  sound(cut, 'waist seam');
  const back = run('dress', ['body-waist', 'skirt-gathered', 'body-nowaist']);
  for (const p of dress.pieces) assert.equal(shape(back.pieces.find(q => q.id === p.id)), shape(p), `${p.name} is as drafted again`);
});

test('a gathered skirt says how much it gathers, and grades with the bodice', () => {
  const pr = run('dress', ['body-waist', 'skirt-gathered']), waist = pr.seams.filter(s => s.kind === 'waist');
  assert.equal(waist.length, 2);
  for (const s of waist) assert.ok(s.gather > 1.5 && s.stated > 1.5, 'the skirt is gathered onto the bodice');
  sound(pr, 'gathered');
  for (const size of ['XS', 'XXL']) {
    const g = K.regrade(pr, { size, body: null }), bodice = g.pieces.find(p => p.role === 'front' && p.part === 'front'), skirt = g.pieces.find(p => p.part === 'skirt-front');
    const low = Math.min(...bodice.points.map(q => q.y)), top = Math.max(...skirt.points.map(q => q.y));
    assert.ok(Math.abs(low - top) < 2, `${size}: skirt top meets the bodice's waist (${low} / ${top})`);
  }
});

test('flared skirts and peplums are cut as a sector of a ring and hang all round', () => {
  for (const [kind, ids] of [['tshirt', ['body-peplum']], ['dress', ['body-waist', 'skirt-flared']], ['skirt', ['skirt-full']]]) {
    const pr = run(kind, ids), panel = pr.pieces.find(p => p.part === 'skirt-front');
    assert.ok(panel.bank.sector, `${ids.at(-1)}: a sector`);
    const waist = panel.edgeNames.findIndex(n => /^waist/.test(n)), c = panel.curves.find(x => x.edgeIndex === waist);
    assert.ok(c && c.c1.y < panel.points[waist].y - 10, `${ids.at(-1)}: its waist is an arc`);
    const t = sound(pr, ids.at(-1)), b = bounds(pr, t, panel.name);
    // Front in front of the body (y < 0 in the fitting frame), reaching round to the sides.
    assert.ok(b.lo[1] < -.15 && b.hi[0] > .2, `${ids.at(-1)}: hangs round the front`);
  }
  // Regraded, a sector stays a sector.
  const g = K.regrade(run('dress', ['body-waist', 'skirt-flared']), { size: 'XL', body: null });
  assert.ok(g.pieces.find(p => p.part === 'skirt-front').curves.length === 2);
});

test('raglan sleeves take the shoulder, keep the neckline sewn and set in again', () => {
  for (const kind of ['tshirt', 'crewneck', 'dress']) {
    const tee = K.draftBlock(kind, { size: 'M' }), pr = run(kind, ['sleeve-raglan']);
    const s = pr.pieces.find(p => p.part === 'sleeve');
    assert.ok(s.edgeNames.some(n => /^neck-raglan-/.test(n)), `${kind}: the sleeve carries part of the neckline`);
    assert.ok(pr.seams.some(x => / shoulder dart$/.test(x.name)), `${kind}: a dart over the shoulder`);
    assert.ok(!pr.seams.some(x => /^(left|right) shoulder$/.test(x.name)), `${kind}: no shoulder seam`);
    sound(pr, `${kind} raglan`);
    const back = run(kind, ['sleeve-raglan', 'sleeve-long']);
    for (const b of back.pieces.filter(p => p.part === 'front' || p.part === 'back')) assert.equal(shape(b), shape(tee.pieces.find(p => p.id === b.id)), `${kind}: ${b.name} set in again`);
  }
  // A neckline and a collar on a raglan run over the sleeves too.
  const pr = run('tshirt', ['sleeve-raglan', 'neck-v', 'collar-mock']);
  assert.ok(pr.seams.some(s => [s.a, s.b].some(x => /^neck-raglan-/.test(pr.pieces.find(p => p.id === x.pieceId).edgeNames[x.edgeIndex]))), 'the collar is sewn to the sleeves\' neck edges');
  sound(pr, 'raglan v mock');
});

test('a batwing deepens the armhole, and the next sleeve puts it and the sleeve back', () => {
  const tee = K.draftBlock('tshirt', { size: 'M' }), pr = run('tshirt', ['sleeve-batwing']);
  const f0 = tee.pieces.find(p => p.part === 'front'), f1 = pr.pieces.find(p => p.part === 'front'), under = p => p.points[p.edgeNames.indexOf('right-side')].y;
  assert.ok(under(f0) - under(f1) > 100, 'the underarm is lower');
  sound(pr, 'batwing');
  // Back to a short sleeve: the same pattern as picking a short sleeve straight away.
  const back = run('tshirt', ['sleeve-batwing', 'sleeve-short']), plain = run('tshirt', ['sleeve-short']);
  for (const p of plain.pieces) assert.equal(shape(back.pieces.find(q => q.id === p.id)), shape(p), `${p.name} as a short sleeve makes it`);
});

test('a shirt collar is a stand and a collar, firm, and turns down over the stand', () => {
  const pr = run('tshirt', ['sleeve-long', 'collar-shirt']), stand = pr.pieces.find(p => p.name === 'Collar stand'), leaf = pr.pieces.find(p => p.name === 'Collar');
  assert.ok(stand && leaf);
  assert.ok(!pr.seams.some(s => s.a.pieceId === stand.id && s.b.pieceId === stand.id), 'the stand is open at the front');
  const t = sound(pr, 'shirt collar'), sb = bounds(pr, t, 'Collar stand'), lb = bounds(pr, t, 'Collar');
  assert.ok(lb.lo[2] < sb.lo[2] + .015 && lb.hi[2] < sb.hi[2] + .02, 'the collar turns down over the stand (it stands barely above it)');
  assert.ok(T.sewingOrder(pr).some(s => /Collar/.test(s.title)));
  const off = run('tshirt', ['sleeve-long', 'collar-shirt', 'collar-none']);
  assert.ok(!off.pieces.some(p => p.name === 'Collar' || p.name === 'Collar stand'), 'No collar takes both off');
});

test('a button front drapes as one front and is cut as two, with a stand, facings and buttons', () => {
  const pr = run('tshirt', ['sleeve-long', 'collar-shirt', 'front-button']);
  sound(pr, 'button front');
  const u = M.unfolded(pr), right = u.pieces.find(p => p.name === 'Right front'), left = u.pieces.find(p => p.name === 'Left front');
  assert.ok(right && left && u.pieces.some(p => p.name === 'Front facing' && p.role === 'facing'));
  for (const p of u.pieces) assert.doesNotThrow(() => F.updatePatternPiece(u, p), `${p.name} is a valid outline`);
  assert.equal(Math.max(...right.points.map(q => q.x)), M.OPEN_EXT.button, 'the right front reaches 18 mm past the centre front');
  assert.equal(Math.min(...left.points.map(q => q.x)), -M.OPEN_EXT.button, 'so does the left');
  assert.ok(M.pieceMarks(F, u, right, 'M').darts.filter(d => d.button).length >= 4, 'buttons marked on the right front');
  const bom = T.bom(pr);
  assert.ok(bom.some(r => r.item === 'Buttons') && bom.some(r => r.item === 'Fusible interfacing'));
  for (const file of [M.patternSvg(F, pr), M.patternDxf(F, pr)]) assert.ok(/Right front/.test(file) || /RIGHT/i.test(file));
  const closed = run('tshirt', ['front-button', 'front-closed']);
  assert.ok(!M.unfolded(closed).pieces.some(p => p.name === 'Right front'));
});

test('a zip front is split on the centre front and a zip of its length is listed', () => {
  for (const kind of ['hoodie', 'dress']) {
    const pr = run(kind, ['front-zip']), u = M.unfolded(pr);
    for (const p of u.pieces) assert.doesNotThrow(() => F.updatePatternPiece(u, p), `${kind}: ${p.name} is a valid outline`);
    const r = u.pieces.find(p => p.name === 'Right front');
    assert.equal(Math.max(...r.points.map(q => q.x)), 0, `${kind}: split on the line`);
    assert.ok(T.bom(pr).some(x => x.item === 'Zip'), `${kind}: a zip on the list`);
  }
});

test('buttons and a zip are laid on the draped front and follow it', async () => {
  const Tr = await import('../../site/lab-trims.mjs');
  for (const [kind, ids, want] of [['tshirt', ['collar-shirt', 'front-button'], 4], ['hoodie', ['front-zip'], 40]]) {
    const pr = run(kind, ids), t = L.launchGarment(F, pr), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(t.positions), 3)); geo.setIndex(Array.from(t.triangles)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, pr.pieces.map(() => new THREE.MeshStandardMaterial()));
    Tr.addClosures(THREE, mesh, { project: pr, ranges: t.pieceParticleRanges, material: t.materialCoordinates, triangles: t.triangles });
    mesh.updateMatrixWorld(true);
    const many = mesh.children.find(c => c.isInstancedMesh && c.userData.closures);
    assert.ok(many && many.count >= want, `${kind}: ${many?.count} closures`);
    const m = new THREE.Matrix4(), p = new THREE.Vector3(); many.getMatrixAt(0, m); p.setFromMatrixPosition(m);
    assert.ok(p.length() > .1 && Number.isFinite(p.x), `${kind}: placed on the cloth`);
  }
});

test('a kangaroo pocket over an opening front is cut and laid as two pockets, clear of the opening', () => {
  for (const [id, gap] of [['front-zip', 8], ['front-button', 28]]) {
    const pr = run('hoodie', [id]), u = M.unfolded(pr), halves = u.pieces.filter(p => /kangaroo pocket/i.test(p.name));
    assert.deepEqual(halves.map(p => p.name).sort(), ['Left kangaroo pocket', 'Right kangaroo pocket'], id);
    for (const p of halves) assert.doesNotThrow(() => F.updatePatternPiece(u, p), `${id}: ${p.name} is valid`);
    const r = halves.find(p => /Right/.test(p.name)), l = halves.find(p => /Left/.test(p.name));
    assert.equal(Math.max(...r.points.map(q => q.x)), -gap); assert.equal(Math.min(...l.points.map(q => q.x)), gap);
    assert.ok(u.pieces.some(p => p.id === r.applied.hosts[0].pieceId), `${id}: sewn to the right front`);
  }
  assert.ok(!M.unfolded(run('hoodie', ['front-zip', 'front-closed'])).pieces.some(p => /Right kangaroo/.test(p.name)));
});

test('a shirt collar\'s stand opens at the centre front, on every top that takes one', () => {
  for (const [kind, ids] of [['tshirt', ['collar-shirt']], ['crewneck', ['sleeve-raglan', 'collar-shirt']], ['dress', ['collar-shirt', 'front-button']]]) {
    const pr = run(kind, ids), st = pr.pieces.find(p => p.name === 'Collar stand'), first = pr.seams.find(s => [s.a, s.b].some(x => x.pieceId === st.id && st.edgeNames[x.edgeIndex] === 'band-join-0'));
    const o = first.a.pieceId === st.id ? first.b : first.a, host = pr.pieces.find(p => p.id === o.pieceId);
    assert.equal(host.role, 'front', `${kind}: the stand starts on the front`);
    assert.ok(Math.abs(host.points[o.edgeIndex].x) < 1, `${kind}: at the centre front`);
  }
});

test('a hood goes on raglan sleeves: its neck edges are cut where each sleeve takes its share of the neckline', () => {
  for (const [kind, ids] of [['hoodie', ['sleeve-raglan']], ['crewneck', ['sleeve-raglan', 'collar-hood']], ['crewneck', ['collar-hood', 'sleeve-raglan']]]) {
    const pr = run(kind, ids), hood = pr.seams.filter(s => /^hood to (neck|left sleeve|right sleeve)/.test(s.name));
    assert.equal(hood.length, 8, `${kind} ${ids}: four neck seams and four to the sleeves`);
    for (const s of hood) { const a = pr.pieces.find(p => p.id === s.a.pieceId), b = pr.pieces.find(p => p.id === s.b.pieceId); assert.ok(Math.abs(F.patternEdgeLength(a, s.a.edgeIndex) - F.patternEdgeLength(b, s.b.edgeIndex)) < 1.5, `${kind}: ${s.name} matches`); }
    assert.doesNotThrow(() => L.launchGarment(F, pr), `${kind} ${ids} drapes`);
  }
  const back = run('hoodie', ['sleeve-raglan', 'sleeve-long']), plain = run('hoodie', ['sleeve-long']);
  assert.deepEqual(back.pieces.filter(p => /hood$/i.test(p.name)).map(p => p.points), plain.pieces.filter(p => /hood$/i.test(p.name)).map(p => p.points), 'setting the sleeves in again puts the hood back as it was');
});

test('a shirtdress opens all the way down: a skirt front cut at the waist seam opens with the front, in either order', async () => {
  const T = await import('../../site/lab-techpack.mjs');
  for (const ids of [['body-waist', 'front-button'], ['front-button', 'body-waist'], ['body-waist', 'skirt-flared', 'front-button']]) {
    const pr = run('dress', ids), u = M.unfolded(pr), names = u.pieces.map(p => p.name);
    for (const n of ['Right front', 'Left front', 'Right skirt front', 'Left skirt front', 'Front facing', 'Skirt front facing']) assert.ok(names.includes(n), `${ids}: ${n}`);
    for (const p of u.pieces) assert.doesNotThrow(() => F.updatePatternPiece(u, p), `${ids}: ${p.name}`);
    const top = run('dress', ['front-button']), count = x => parseInt(T.bom(x).find(r => r.item === 'Buttons')?.qty, 10);
    assert.ok(count(pr) >= count(top) - 1, `${ids}: buttons all the way down`);
  }
  assert.ok(!M.unfolded(run('dress', ['body-waist', 'front-button', 'front-closed'])).pieces.some(p => /skirt front$/i.test(p.name) && /Right/.test(p.name)));
});

test('a hem band under a waist seam goes on the skirt\'s hem, as when the seam is cut across a banded top', () => {
  for (const ids of [['body-waist', 'band-hem'], ['band-hem', 'body-waist']]) {
    const pr = run('tshirt', ids), band = pr.pieces.find(p => p.name === 'Hem band'), skirts = new Set(pr.pieces.filter(p => p.cutFrom).map(p => p.id));
    const hosts = pr.seams.filter(s => [s.a.pieceId, s.b.pieceId].includes(band.id)).map(s => s.a.pieceId === band.id ? s.b.pieceId : s.a.pieceId).filter(id => id !== band.id);
    assert.ok(hosts.length === 2 && hosts.every(id => skirts.has(id)), `${ids}: sewn to the skirt front and back`);
  }
});

test('a neckline never reaches through a waist seam: a deep V stops above it, and the seam is not cut across a deep V', () => {
  for (const kind of ['hoodie', 'dress', 'tshirt']) {
    const pr = run(kind, ['body-waist', 'neck-deep-v']), f = pr.pieces.find(p => p.role === 'front' && p.part === 'front');
    const v = Math.min(...f.points.filter((_, i) => /^neck/.test(f.edgeNames[i]) || /^neck/.test(f.edgeNames[(i + f.points.length - 1) % f.points.length])).map(q => q.y)), foot = Math.min(...f.points.map(q => q.y));
    assert.ok(v >= foot + 44, `${kind}: the V stops above the waist seam`);
    assert.doesNotThrow(() => L.launchGarment(F, pr), `${kind}: drapes`);
  }
  assert.match(B.item('body-waist').check(run('hoodie', ['neck-deep-v'])) || '', /neckline reaches the waist/);
});
