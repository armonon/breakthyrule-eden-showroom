// node --test tools/world/world-chunks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../world-chunks.js';
const make = seed => globalThis.createWorldGenerator({ seed });
const plain = c => JSON.stringify({ ...c, heights: [...c.heights] });
// The nearest built-up chunk to the origin, found by walking outward.
function town(g) { for (let r = 0; r < 80; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r && g.urban(x * 64 + 32, z * 64 + 32) > .9) return [x, z]; throw Error('no town within 5 km'); }

test('the same seed gives the same chunk, a different seed a different one', () => {
  for (const [x, z] of [[0, 0], [-3, 7], [1200, -900]]) assert.equal(plain(make(7).chunk(x, z)), plain(make(7).chunk(x, z)));
  assert.notEqual(plain(make(7).chunk(0, 0)), plain(make(8).chunk(0, 0)));
});

test('ground heights agree along every shared chunk edge', () => {
  const g = make(7), n = g.RES + 3;
  for (const [x, z] of [[0, 0], [-1, -1], [15625, -15625]]) {
    const a = g.chunk(x, z), east = g.chunk(x + 1, z), south = g.chunk(x, z + 1);
    for (let k = 0; k < n; k++) {
      assert.equal(a.heights[k * n + g.RES + 1], east.heights[k * n + 1]);      // a's east edge is east's west edge
      assert.equal(a.heights[(g.RES + 1) * n + k], south.heights[n + k]);
    }
  }
});

test('surface height matches the lattice and has no steps', () => {
  const g = make(7);
  assert.equal(g.surface(128, -64), g.height(128, -64));
  let worst = 0; for (let i = 0; i < 4000; i++) { const x = -300 + i * .37, z = 50 + i * .11; worst = Math.max(worst, Math.abs(g.surface(x + .05, z) - g.surface(x, z))); }
  assert.ok(worst < .08, 'steepest 5 cm step was ' + worst);
});

test('main roads continue across chunk edges', () => {
  const g = make(7), [tx, tz] = town(g);
  let checked = 0;
  for (let x = tx - 3; x <= tx + 3; x++) for (let z = tz - 3; z <= tz + 3; z++) {
    const a = g.chunk(x, z), east = g.chunk(x + 1, z);
    for (const r of a.roads) if (r.main && r.x1 === a.x0 + 64 && r.x1 - r.x0 > 12) { checked++; assert.ok(east.roads.some(o => o.x0 === r.x1 && o.z0 === r.z0 && o.z1 === r.z1), 'road stops at an edge'); }
  }
  assert.ok(checked > 3, 'no roads crossed an edge in the sample');
});

test('buildings sit in exactly one chunk, off the roads, and apart from each other', () => {
  const g = make(7), [tx, tz] = town(g), roads = [], buildings = [];
  for (let x = tx - 3; x <= tx + 3; x++) for (let z = tz - 3; z <= tz + 3; z++) { const c = g.chunk(x, z); roads.push(...c.roads); buildings.push(...c.buildings); }
  assert.ok(buildings.length > 40, 'a town should have buildings, found ' + buildings.length);
  assert.equal(new Set(buildings.map(b => [b.x0, b.z0, b.x1, b.z1].join())).size, buildings.length, 'a building appears in two chunks');
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
  for (const b of buildings) { assert.ok(b.top > b.base + 3 && b.x1 - b.x0 >= 5 && b.z1 - b.z0 >= 5); for (const r of roads) assert.ok(!hit(b, r), 'building on a road'); }
  for (let i = 0; i < buildings.length; i++) for (let j = i + 1; j < buildings.length; j++) assert.ok(!hit(buildings[i], buildings[j]), 'buildings overlap');
});

test('far from the origin the world is still varied and finite', () => {
  const g = make(7), far = g.chunk(160000, -160000);       // about 10 000 km out
  assert.ok(far.heights.every(Number.isFinite));
  assert.ok(Math.max(...far.heights) - Math.min(...far.heights) > .05);
});

test('colliders are walls in the shape the movement code takes', () => {
  const g = make(7), [tx, tz] = town(g), c = g.chunk(tx, tz), w = g.colliders(c).walls;
  assert.equal(w.length, c.buildings.length);
  for (const wall of w) assert.ok(wall.length === 5 && wall.every(Number.isFinite) && wall[2] > 0 && wall[3] > 0);
});

test('a chunk is quick to make', () => {
  const g = make(7), [tx, tz] = town(g), t = performance.now(); let n = 0;
  for (let x = 0; x < 12; x++) for (let z = 0; z < 12; z++, n++) g.chunk(tx + x, tz + z);
  const each = (performance.now() - t) / n; console.log('  ' + each.toFixed(2) + ' ms per chunk');
  assert.ok(each < 25);
});
