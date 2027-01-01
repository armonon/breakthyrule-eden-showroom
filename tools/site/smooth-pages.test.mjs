// node --test tools/site/smooth-pages.test.mjs : what the smooth wall of shirts relies on
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root = new URL('../../', import.meta.url), read = p => fs.readFileSync(new URL(p, root));
const glb = p => { const b = read(p); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); };
const triangles = j => j.meshes.reduce((n, m) => n + m.primitives.reduce((k, p) => k + j.accessors[p.indices].count / 3, 0), 0);

test('every gallery body has a light copy', () => {
  const bodies = fs.readdirSync(new URL('models/gallery/', root)).filter(f => f.endsWith('.glb'));
  assert.ok(bodies.length >= 12);
  for (const f of bodies) {
    const full = glb('models/gallery/' + f), lite = glb('models/gallery/lite/' + f);
    assert.ok(triangles(lite) < 12000, f + ' is light');
    assert.ok(triangles(lite) < triangles(full), f + ' is lighter than the full one');
    assert.ok(read('models/gallery/lite/' + f).length < read('models/gallery/' + f).length, f + ' is a smaller file');
  }
});

test('the picture helper can be imported where there is no browser, and steps aside', async () => {
  const m = await import('../../site/pictures.mjs');
  assert.equal(await m.bitmapOf('/x.webp', 512), null);
});
