// node --test tools/world/jester-guard.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const m = {exports: {}}; new Function('module', readFileSync(new URL('../../jester-guard.js', import.meta.url), 'utf8'))(m);
const {create} = m.exports;
const make = () => create({door: {x: -9, z: -1}, out: {x: 1, z: 0}});
const run = (g, o, seconds = 1, from = 0) => { let r; const events = []; for (let t = from; t < from + seconds; t += .05) { r = g.update({t, dt: .05, ...o}); if (r.event) events.push(r.event); } return {...r, events}; };
const north = Math.PI, south = 0; // yaw 0 looks along +z

test('walking up in front of him: he sees you, stands in the way and blocks the door', () => {
  const g = make(), r = run(g, {jester: {x: -4, z: -3, yaw: south}, player: {x: -4, z: 3, speed: 2}});
  assert.equal(r.state, 'alert'); assert.deepEqual(r.events, ['curious', 'seen']); assert.equal(r.block, false);
  assert.ok(r.post.x < -6 && r.post.x > -7.5);
  assert.equal(run(g, {jester: {x: r.post.x, z: r.post.z, yaw: 1.57}, player: {x: -7, z: -1, speed: 2}}, .1, 1).block, true);
});
test('behind his back you get in; running close by, he hears you; crouched, he does not', () => {
  const j = {x: -5.2, z: -4, yaw: north};
  assert.equal(run(make(), {jester: j, player: {x: -7, z: -1, speed: 2}}, 5).block, false);
  assert.equal(run(make(), {jester: j, player: {x: -7, z: -1, speed: 7}}).block, true);
  assert.equal(run(make(), {jester: j, player: {x: -5.2, z: -2.6, speed: 2}}).state, 'alert');
  assert.equal(run(make(), {jester: j, player: {x: -5.2, z: -2.6, speed: 1, crouch: true}}, 5).state, 'calm');
});
test('dancing or with something in between, he sees nothing', () => {
  const o = {jester: {x: -4, z: -3, yaw: south}, player: {x: -4, z: 3, speed: 2}};
  assert.equal(run(make(), {...o, busy: true}, 5).state, 'calm');
  assert.equal(run(make(), {...o, clear: () => false}, 5).state, 'calm');
});
test('walk away and he goes back to his round', () => {
  const g = make(), jester = {x: -6.6, z: -1, yaw: 1.57}; run(g, {jester, player: {x: -4, z: -1, speed: 2}});
  assert.deepEqual(run(g, {jester, player: {x: 2, z: -1, speed: 2}}, 1, 1).events, ['gone']);
});
test('knocked out, he guards nothing for a while', () => {
  const g = make(), at = {jester: {x: -6.6, z: -1, yaw: 1.57}, player: {x: -7, z: -1, speed: 2}};
  assert.equal(run(g, {...at, fight: true}).block, true); g.knockedOut(10);
  assert.equal(run(g, at, 30, 10).block, false); assert.equal(run(g, at, 2, 51).block, true);
});
test('inside he never minds you, nor on the way out until you have walked off', () => {
  const g = make(), jester = {x: -6.6, z: -1, yaw: 1.57}; run(g, {jester, player: {x: -4, z: -1, speed: 2}});
  assert.equal(run(g, {jester, player: {x: -1005, z: -1}, inside: true}, 5, 1).state, 'calm');
  assert.equal(run(g, {jester, player: {x: -7, z: -1, speed: 2}}, 5, 6).state, 'calm');
  run(g, {jester, player: {x: 5, z: -1, speed: 2}}, 1, 12);
  assert.equal(run(g, {jester, player: {x: -5, z: -1, speed: 2}}, 1, 13).state, 'alert');
});
