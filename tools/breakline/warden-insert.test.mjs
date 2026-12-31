// Guards the Warden's magazine: hidden inside the scanned grip until it is pulled, never a slab across the gloves.
// viewguns.js needs a browser, so these read its source.   node --test tools/breakline/warden-insert.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../breakline/viewguns.js', import.meta.url), 'utf8');
const inserts = [...src.matchAll(/insert\(block\(([\d.]+), ([\d.]+), ([\d.]+),[^)]*\), (-?[\d.]+)\)/g)].map(m => m.slice(1).map(Number));

test('only the held gun takes the fitted insert', () => {
  const calls = [...src.matchAll(/(?<!function )addons\(([^)]*)\)/g)].map(m => m[1]);
  assert.equal(calls.filter(a => /,\s*true$/.test(a)).length, 1);
  assert.ok(calls.length > 1, 'the world copy still builds its own');
});
test('the insert is drawn only while it is out of the grip', () => {
  assert.match(src, /gun\.mag\.visible = magShow && \(!\(SCAN && !REFINISH && A\.kind === 'warden'\) \|\| magY < 0\)/);
});
test('the insert is slimmer than the grip it slides into', () => {
  assert.equal(inserts.length, 3);
  for (const [w, , d] of inserts) { assert.ok(w <= .02, `width ${w}`); assert.ok(d <= .025, `depth ${d}`); }
});
test('hand and magazine travel together', () => {
  assert.match(src, /gun\.mag\.position\.set\(W\?\.perShell \? 0 : magX, W\?\.perShell \? 0 : magY, W\?\.perShell \? 0 : magZ\)/);
  assert.match(src, /A\.kind === 'warden'\) \{\s*mix\(Lh, hold\.mag, gun\.root, lMag, magX [-+] [\d.]+, magY [-+] [\d.]+, magZ [-+] [\d.]+\)/);
});
test('the magazine keeps its detail in the one merged mesh', () => {
  assert.match(src, /witness holes with brass/);
  assert.match(src, /insert\(turned\(/, 'the top round');
  assert.ok((src.match(/insert\(disc\(/g) || []).length >= 4, 'witness holes');
});
