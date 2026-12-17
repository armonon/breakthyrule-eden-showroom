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
