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
  const boxes = c.buildings.reduce((n, b) => n + 1 + !!b.tier + !!b.hut, 0) + c.props.length + c.rubble.length + c.sites.length * 2;
  assert.equal(w.length, boxes);
  for (const wall of w) assert.ok(wall.length === 5 && wall.every(Number.isFinite) && wall[2] > 0 && wall[3] > 0);
});

test('a chunk is quick to make', () => {
  const g = make(7), [tx, tz] = town(g), t = performance.now(); let n = 0;
  for (let x = 0; x < 12; x++) for (let z = 0; z < 12; z++, n++) g.chunk(tx + x, tz + z);
  const each = (performance.now() - t) / n; console.log('  ' + each.toFixed(2) + ' ms per chunk');
  assert.ok(each < 25);
});

/* ---- the open world: a hand-made core, landmark sites, saved differences, and the mesh builder ---- */
import fs from 'node:fs';
import '../../open-world-config.js';
import '../../world-mesh.js';
const layout = JSON.parse(fs.readFileSync(new URL('../../night-layout.json', import.meta.url), 'utf8'));
const open = (seed = 7) => globalThis.createWorldGenerator(globalThis.openWorldOptions(layout, seed));

test('the core is flat and empty, and the land rises smoothly away from it', () => {
  const g = open(), c = g.core;
  for (let x = c.minX; x <= c.maxX; x += 9) for (let z = c.minZ; z <= c.maxZ; z += 9) assert.equal(g.height(x, z), 0);
  for (let cx = -3; cx <= 3; cx++) for (let cz = -4; cz <= 1; cz++) {
    const d = g.chunk(cx, cz), m = c.keep;
    for (const b of d.buildings) assert.ok(b.x1 < c.minX - m + 1e-9 || b.x0 > c.maxX + m - 1e-9 || b.z1 < c.minZ - m + 1e-9 || b.z0 > c.maxZ + m - 1e-9, 'building inside the core');
    for (const r of d.roads) assert.ok(r.x1 <= c.minX || r.x0 >= c.maxX || r.z1 <= c.minZ || r.z0 >= c.maxZ, 'road inside the core');
    for (const p of d.props) assert.ok(p.x < c.minX || p.x > c.maxX || p.z < c.minZ || p.z > c.maxZ, 'tree inside the core');
  }
  // No cliff at the rim or anywhere in the blend: under 40 cm of rise per metre.
  for (let a = 0; a < 16; a++) { const dx = Math.cos(a * .3927), dz = Math.sin(a * .3927); let last = g.height(12, -94);
    for (let r = 1; r < 420; r++) { const h = g.height(12 + dx * r, -94 + dz * r); assert.ok(Math.abs(h - last) < .4, 'step of ' + (h - last).toFixed(2) + ' m'); last = h; } }
});

test('the district layout fits inside the core with room to spare', () => {
  const c = globalThis.openWorldCore, [minX, maxX, minZ, maxZ] = layout.bounds;
  assert.ok(minX - 10 > c.minX && maxX + 10 < c.maxX && maxZ + 5 < c.maxZ && minZ - 50 > c.minZ);      // the pyramid lies beyond the south bound
  for (const s of layout.landmarks) assert.ok(s.x - s.w / 2 > c.minX && s.x + s.w / 2 < c.maxX && s.z - s.d / 2 > c.minZ && s.z + s.d / 2 < c.maxZ);
});

test('landmark sites are fixed, sit in towns away from the core, and keep their plaza clear', () => {
  const g = open(), found = [];
  for (let x = -70; x < 70; x++) for (let z = -70; z < 70; z++) for (const s of g.chunk(x, z).sites) found.push([s, x, z]);
  assert.ok(found.length >= 10, 'only ' + found.length + ' sites in 80 square km');
  assert.equal(new Set(found.map(([s]) => s.id)).size, found.length);
  for (const [s, x, z] of found) {
    assert.deepEqual(open().chunk(x, z).sites.find(o => o.id === s.id), s);
    assert.ok(s.kind >= 0 && s.kind < layout.landmarks.length && s.w === layout.landmarks[s.kind].w);
    assert.ok(g.urban(s.x, s.z) > .5 && s.base - s.low <= 2.66);
    for (let cx = x - 2; cx <= x + 2; cx++) for (let cz = z - 2; cz <= z + 2; cz++) { const d = g.chunk(cx, cz);
      for (const b of d.buildings) assert.ok(b.x1 <= s.x0 || b.x0 >= s.x1 || b.z1 <= s.z0 || b.z0 >= s.z1, 'building on a plaza');
      for (const p of d.props) assert.ok(p.x <= s.x0 || p.x >= s.x1 || p.z <= s.z0 || p.z >= s.z1, 'tree on a plaza'); }
  }
});

test('sitesIn finds the same plazas as the chunks, without building them', () => {
  const g = open(), fromChunks = [];
  for (let x = -30; x < 30; x++) for (let z = -30; z < 30; z++) for (const s of g.chunk(x, z).sites) fromChunks.push(s.id);
  assert.deepEqual(open().sitesIn(-30 * 64, -30 * 64, 30 * 64, 30 * 64).map(s => s.id), fromChunks.sort());
});

test('trees and rocks stand on the ground, off roads and buildings, the same every time', () => {
  const g = open(); let trees = 0;
  for (let x = 8; x < 20; x++) for (let z = 2; z < 14; z++) { const d = g.chunk(x, z);
    assert.deepEqual(open().chunk(x, z).props, d.props);
    for (const p of d.props) { trees += p.kind === 'tree'; assert.ok(Math.abs(p.y - g.surface(p.x, p.z)) < 1e-9 && p.x >= d.x0 && p.x < d.x0 + 64 && p.z >= d.z0 && p.z < d.z0 + 64);
      for (const r of d.roads) assert.ok(p.x <= r.x0 || p.x >= r.x1 || p.z <= r.z0 || p.z >= r.z1);
      for (const b of d.buildings) assert.ok(p.x <= b.x0 || p.x >= b.x1 || p.z <= b.z0 || p.z >= b.z1); } }
  assert.ok(trees > 50, 'only ' + trees + ' trees in 144 chunks');
});

test('a saved difference removes exactly that building and nothing else', () => {
  const g = open(), [tx, tz] = town(g), before = g.chunk(tx, tz), id = before.buildings[1].id, after = g.chunk(tx, tz, { gone: [id] });
  assert.equal(after.buildings.length, before.buildings.length - 1);
  assert.ok(!after.buildings.some(b => b.id === id) && after.rubble.length === 1 && after.rubble[0].id === id);
  assert.deepEqual(after.buildings, before.buildings.filter(b => b.id !== id));
  assert.deepEqual([...after.heights], [...before.heights]);
  assert.equal(plain(g.chunk(tx, tz)), plain(before));            // the generator itself is unchanged
  const low = g.colliders(after).walls.find(w => Math.abs(w[0] - (before.buildings[1].x0 + before.buildings[1].x1) / 2) < 1e-9 && Math.abs(w[1] - (before.buildings[1].z0 + before.buildings[1].z1) / 2) < 1e-9);
  assert.ok(low && low[4] < before.buildings[1].base + 1);      // what is left is a low pile you can climb over
});

test('the mesh builder gives finite, indexed geometry for wild, town and core chunks', () => {
  const g = open(), [tx, tz] = town(g);
  for (const [x, z] of [[tx, tz], [0, -1], [11, 5], [-40, 33]]) {
    const d = g.chunk(x, z), m = globalThis.buildWorldChunkMesh(g, d);
    for (const part of [m.land, m.built].filter(Boolean)) {
      assert.ok(part.position.length % 3 === 0 && part.normal.length === part.position.length && part.color.length === part.position.length && part.index.length % 3 === 0);
      assert.ok(part.position.every(Number.isFinite) && part.color.every(v => v >= 0 && v <= 1.5));
      assert.ok(Math.max(...part.index) < part.position.length / 3);
    }
    assert.equal(!!m.built, d.buildings.length > 0);
    assert.equal(m.triangles, m.land.index.length / 3 + (m.built ? m.built.index.length / 3 : 0));
    assert.ok(m.triangles < 20000, m.triangles + ' triangles in one chunk');
  }
});
