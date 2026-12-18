// node --test tools/breakline/map.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { nuAppleLayout, audit, reach, mapLayout } from '../../breakline/maps.js?v=67161fc3532c';
import { movementWorld, rayBoxes, floorAt } from '../../breakline/arena.js?v=67161fc3532c';

const L = nuAppleLayout(), a = audit(L);

test('both maps have the same fields', () => {
  for (const id of ['nuapple', 'hall']) for (const k of ['boxes', 'barriers', 'spawns', 'landings', 'pickups']) assert.ok(mapLayout(id)[k]?.length, `${id}.${k}`);
});
test('point symmetric', () => assert.deepEqual(a.unmirrored, []));
test('no long sightline out of a bay, no spot sees both', () => {
  assert.ok(a.longest <= 31, `longest ${a.longest} from ${a.from} to ${a.to}`);
  assert.deepEqual(a.both, []);
});
test('every pickup can be reached', () => assert.deepEqual(a.unreachable, []));
test('no gaps narrower than a body', () => assert.deepEqual(a.gaps, []));
test('cover within 6 m on the way to the flag', () => assert.ok(a.cover.worst <= 6, `${a.cover.worst} at ${a.cover.at}`));
test('the walkway has two ways up in each half', () => {
  const up = { x: -8, y: 3, z: 11 };
  for (const tag of ['stair', 'crate']) assert.ok(reach(L, { without: b => b.tag === tag }).near(up), `without the ${tag}s`);
  assert.ok(!reach(L, { without: b => b.tag === 'stair' || b.tag === 'crate' }).near(up));
});
test('under the walkway and arcade is open, on top is solid', () => {
  assert.equal(floorAt(L.boxes, -8, 11, 0.5), 0);
  assert.equal(floorAt(L.boxes, -8, 11, 3.2), 3);
  // A level ray passes under the deck; one coming down hits its top, one going up its underside.
  assert.ok(rayBoxes(L.boxes, -8, 1.6, 8, 0, 0, 1, 6).t > 5.9);
  assert.equal(rayBoxes(L.boxes, -8, 5, 11, 0, -1, 0).t, 2);
  assert.ok(Math.abs(rayBoxes(L.boxes, -8, 1, 11, 0, 1, 0).t - 1.7) < 1e-9);
  const w = movementWorld(L.boxes), deck = w.surfaces.find(s => s.top === 3 && s.bottom > 0);
  assert.equal(deck.bottom, 2.7);
});

test('everyone lands with an open view, cover beside them, and no shot at the other team\'s landing spots', () => {
  const solid = L.boxes.filter(b => b.kind !== 'barrier');
  const clear = (x, y, z, dx, dz, m) => rayBoxes(solid, x, y, z, dx, 0, dz, m).t >= m - 1e-6;
  for (const t of [0, 1]) for (const [i, l] of L.landings[t].entries()) {
    const yaw = L.spawns[t][i].yaw, at = `team ${t} slot ${i} (${l.x}, ${l.z})`;
    // Ten metres of view at eye height, straight ahead and 8 degrees either side.
    for (let g = -8; g <= 8; g += 2) { const a = yaw + g * Math.PI / 180; assert.ok(clear(l.x, 1.62, l.z, Math.sin(a), Math.cos(a), 10), `${at} is walled in at ${g} degrees`); }
    const cover = Math.min(...solid.filter(b => b.kind !== 'wall' && b.maxY >= 1 && b.minY < 1).map(b => Math.hypot(Math.max(b.minX - l.x, 0, l.x - b.maxX), Math.max(b.minZ - l.z, 0, l.z - b.maxZ))));
    assert.ok(cover <= 4, `${at} has no cover within ${cover.toFixed(1)} m`);
    // Room to stand, and a flight from the deck that goes through nothing.
    assert.ok(!solid.some(b => b.minY < 1.7 && b.maxY > .45 && l.x > b.minX - .3 && l.x < b.maxX + .3 && l.z > b.minZ - .3 && l.z < b.maxZ + .3), `${at} is inside something`);
    const s = L.spawns[t][i];
    for (let k = .02; k <= 1; k += .02) {
      const x = s.x + (l.x - s.x) * k, z = s.z + (l.z - s.z) * k, y = s.y * (1 - k) + Math.sin(k * Math.PI) * 4.2 + 1.62;
      assert.ok(!solid.some(b => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && y > b.minY && y < b.maxY), `${at} flies through something at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  const sees = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return rayBoxes(solid, ...a, (b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d, d).t >= d - .05; };
  for (const p of L.landings[0]) for (const q of L.landings[1]) for (const h of [.5, 1.1, 1.62]) {
    assert.ok(!sees([p.x, 1.62, p.z], [q.x, h, q.z]) && !sees([q.x, 1.62, q.z], [p.x, h, p.z]), `(${p.x}, ${p.z}) and (${q.x}, ${q.z}) see each other`);
  }
});
