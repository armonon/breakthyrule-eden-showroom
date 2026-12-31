// site/landing.js: ?then= may only name a page of this site.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../../site/landing.js', import.meta.url), 'utf8');
function landing(search) {
  const location = new URL('https://breakthyrule.com/' + search);
  const window = { performance: { getEntriesByType: () => [{ type: 'navigate' }] } };
  window.top = window;
  vm.runInNewContext(source, { window, location, document: { referrer: '' }, navigator: { userAgent: 'test' }, history: {}, addEventListener() {}, scrollTo() {}, URL, URLSearchParams });
  return window.btrLanding;
}

test('a deep page of this site is offered after the splash', () => {
  assert.equal(landing('?then=' + encodeURIComponent('/product?item=core-tee#photos')).then, '/product?item=core-tee#photos');
  assert.equal(landing('?then=%2Farchive%23read').then, '/archive#read');
  assert.equal(landing('?then=%2F').then, null);
});

test('?then= never leads to another site', () => {
  for (const raw of ['//evil.example', 'https://evil.example/', '/.//evil.example/a', '/x/..//evil.example', '/./\\evil.example', '/\\evil.example', 'javascript:alert(1)', '/..//evil.example']) {
    const then = landing('?then=' + encodeURIComponent(raw)).then;
    if (then !== null) assert.equal(new URL(then, 'https://breakthyrule.com/').origin, 'https://breakthyrule.com', raw);
    assert.ok(then === null || !then.startsWith('//'), raw);
  }
});
