import test from 'node:test';
import assert from 'node:assert/strict';
import {createRuins, REBOOT_MS} from './ruins.mjs';
test('blasts are checked, passed on to everyone else, and kept until the reboot', () => {
  let t = 5 * REBOOT_MS + 1000; const sent = [];
  const ruins = createRuins({now: () => t, emit: (payload, except) => sent.push({payload, except})});
  assert.equal(ruins.add('a', {x: -12, y: 1, z: -35, r: 4, p: 252, s: null}), true);
  assert.equal(sent.length, 1); assert.equal(sent[0].except, 'a'); assert.equal(sent[0].payload.t, 'ruin');
  // Out of the district, too big, or not numbers: refused.
  assert.equal(ruins.add('a', {x: 500, y: 1, z: -35, r: 4, p: 252}), false);
  assert.equal(ruins.add('a', {x: -12, y: 1, z: -35, r: 40, p: 252}), false);
  assert.equal(ruins.add('a', {x: '1', y: 1, z: -35, r: 4, p: 252}), false);
  assert.equal(ruins.add('a', {x: -12, y: 1, z: -35, r: 4, p: 252, s: 9}), false);
  assert.equal(ruins.state().blasts.length, 1);
  // More than six a second from one player is not a real game.
  for (let i = 0; i < 10; i++) ruins.add('b', {x: -12, y: 1, z: -35, r: 4, p: 100});
  assert.equal(ruins.state().blasts.length, 1 + 6);
  // The quarter hour turns: the list starts again.
  t += REBOOT_MS; const s = ruins.state();
  assert.equal(s.blasts.length, 0); assert.equal(s.cycle, 6); assert.equal(s.rebootMs, REBOOT_MS);
});
