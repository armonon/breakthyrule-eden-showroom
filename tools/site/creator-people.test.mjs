import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync, statSync } from 'node:fs';
const root = new URL('../../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8'), index = JSON.parse(read('models/creator-people/people.json'));
test('the creator\'s ready-made people belong to today\'s character generator', () => {
  assert.equal(index.worker, /WORKER='([^']+)'/.exec(read('character-ara.js'))[1], 'run tools/site/build-creator-people.cjs');
  assert.deepEqual(index.people.map(p => p.who), ['Male', 'Female'], 'the first is the one a new visitor opens with');
  for (const p of index.people) { assert.ok(p.key && p.height > 1); assert.ok(!/127\.0\.0\.1|localhost/.test(p.key)); assert.ok(statSync(new URL('models/creator-people/' + p.file, root)).size < 2.5e6); }
});
test('the creator\'s small library holds the poses its buttons play', () => {
  const small = JSON.parse(read('assets/anim/creator-clips.json')), full = JSON.parse(read('assets/anim/clips.json'));
  for (const id of ['kIdle', 'kWalkF', 'kWalkL', 'kTurnL', 'crouchIdle', 'crouchWalk']) assert.deepEqual(small.clips[id], full.clips[id], id + ': run tools/lab/bake-lab-clips.mjs');
});
test('the home page brings its 3D in after the page itself', () => {
  const html = read('index.html'), later = [...html.matchAll(/<script type="text\/x-later"[^>]* src="([^"?]+)/g)].map(m => m[1]);
  assert.equal(later[0], '/assets/three.min.js'); assert.ok(later.length > 15); assert.ok(!/<script (?:defer|type="module") src="\/assets\/three/.test(html));
  for (const f of later) assert.ok(existsSync(new URL('.' + f, root)), f);
  for (const f of ['btr-belts/home.js', 'accessory-collection/integration.js']) assert.match(read(f), /window\.btrLater\?run\(\)/, f);
});
