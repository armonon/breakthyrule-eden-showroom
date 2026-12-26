import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8'), index = JSON.parse(read('models/lab-people/people.json'));
test('the ready-made fitting models belong to today\'s character generator', () => {
  assert.equal(index.worker, /WORKER='([^']+)'/.exec(read('character-ara.js'))[1], 'run tools/lab/build-ready-people.cjs bodies, then drapes');
});
test('every file of a ready-made model is there, and the first paint knows them', () => {
  const entry = read('site/lab-product-entry.js'); assert.ok(index.people.length >= 4);
  for (const p of index.people) { assert.equal(p.character.person, p.id); assert.ok(p.drapes.length >= 7); assert.ok(entry.includes(JSON.stringify([p.id, p.bodies.bare.file, p.still])));
    for (const f of [p.still, ...Object.values(p.bodies).map(b => b.file), ...p.drapes.map(d => d.file)]) assert.ok(existsSync(new URL('models/lab-people/' + f, root)), f); }
});
test('patterns within two millimetres hang alike; another cut, cloth or seam does not', async () => {
  const kept = globalThis.fetch, base = { kind: 'tshirt', fabric: { weight: 200, color: 1, name: 'a' }, seams: [{ a: { pieceId: 'x', edgeIndex: 0 }, b: { pieceId: 'y', edgeIndex: 1 }, type: 'plain', enabled: true }], pieces: [['x', 0], ['y', 500]].map(([id, x]) => ({ id, role: 'front', points: [{ x, y: 0 }, { x: x + 400, y: 0 }, { x: x + 400, y: 600 }], curves: [], edgeNames: ['a', 'b', 'c'], position: { x: 0 }, rotation: { x: 0 }, grainAngle: 0 })) };
  const { patternOf, readyDrape } = await import('../../site/lab-people.mjs'), person = { drapes: [{ ...patternOf(base), file: 'a.bin' }] }, again = f => { const c = JSON.parse(JSON.stringify(base).replaceAll('"x"', '"x9"').replaceAll('"x9":', '"x":')); f(c); return c; };
  globalThis.fetch = async () => new Response(new Int16Array([10000, -5, 0]));
  try {
    const cloth = await readyDrape(again(() => {}), person); assert.ok(cloth && Math.abs(cloth[0] - 1) < 1e-6);
    assert.ok(await readyDrape(again(c => { c.pieces[0].points[1].x += 1.5; c.fabric.color = 9; }), person));
    for (const f of [c => c.pieces[0].points[1].x += 4, c => c.fabric.weight = 300, c => c.seams[0].enabled = false, c => c.kind = 'hoodie']) assert.equal(await readyDrape(again(f), person), null);
  } finally { globalThis.fetch = kept; }
});
