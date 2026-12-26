import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('the bullseye is drawn by complete pictures and leaves writing and disabled controls alone', () => {
  const css = read('site/bullseye.css'), pictures = [...css.matchAll(/data:image\/svg\+xml,([^"]+)"/g)].map(m => decodeURIComponent(m[1]));
  assert.equal(pictures.length, 2);
  for (const svg of pictures) { assert.match(svg, /^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' width='24' height='24'>/); assert.match(svg, /<\/svg>$/); }
  assert.match(css, /textarea[^}]+cursor:text/); assert.match(css, /:disabled\{cursor:not-allowed/);
});
test('the games and the studio keep their own cursor', () => {
  const rule = new RegExp(/if \(!(\/\^\(showroom.*?\/)\.test\(page\)/.exec(read('site/shared-header.js'))[1].slice(1, -1));
  for (const page of ['showroom', 'beyond-eden', 'lab-admin', 'studio']) assert.ok(rule.test(page), page);
  for (const page of ['index', 'product', 'lab', 'gallery', 'archive', 'about']) assert.ok(!rule.test(page), page);
});
