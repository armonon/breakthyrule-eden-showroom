// The Evensong's stock is deeper than its class's: its firing hand needs a grip of its own, in first person only.
//   node --test tools/breakline/evensong-grip.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../breakline/viewguns.js', import.meta.url), 'utf8');
const grip = src.match(/evensong: \{ \.\.\.HOLD\.evensong, right: G\((\[[^\]]+\]), (\[[^\]]+\]), (\[[^\]]+\])/)?.slice(1).map(a => JSON.parse(a.replace(/(?<![\d])\./g, '0.')));

test('the wrist stays outside the 2 cm half-width of the stock', () => { assert.ok(grip); assert.ok(grip[0][0] > .05, `x ${grip[0][0]}`); });
test('fingers and thumb are unit directions at right angles', () => {
  const [, f, t] = grip, len = a => Math.hypot(...a), dot = f.reduce((s, x, i) => s + x * t[i], 0);
  assert.ok(Math.abs(len(f) - 1) < .01); assert.ok(Math.abs(len(t) - 1) < .01); assert.ok(Math.abs(dot) < .25, `dot ${dot}`);
});
test('the view uses it and the world copy does not', () => {
  assert.match(src, /hold = HELD\[A\.kind\] \|\| HOLD\[A\.kind\]/);
  assert.match(src, /const m = VIEW\[kind\]\.muzzle\[1\], h = HOLD\[kind\]/);
});
