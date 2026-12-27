import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { createWords, weigh } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../../cowninja/words.js', import.meta.url), 'utf8')));
const make = () => { let t = 0; const seen = [], w = createWords({ now: () => t, show: (kind, v) => seen.push([kind, v?.text ?? v]) }); return { w, seen, run(s) { for (let i = 0; i < s * 20; i++) { t += .05; w.update(); } }, last: () => seen.at(-1) }; };
test('one thing at a time: news, then the narrator, then a tip once it is quiet', () => {
  const g = make(); g.w.tip('C crouches'); g.w.caption({ text: 'A fact' }); g.w.say('DAISY IS FREE', 2); assert.deepEqual(g.last(), ['news', 'DAISY IS FREE']);
  g.run(2.2); assert.deepEqual(g.last(), ['caption', 'A fact']); g.w.caption(null); g.run(1); assert.equal(g.last()[0], 'none'); g.run(1); assert.deepEqual(g.last(), ['tip', 'C crouches']);
});
test('danger cuts in, small things never wait, old news is dropped', () => {
  const g = make(); g.w.say('DAISY IS FREE', 6); g.w.say('SPOTTED'); g.run(.5); g.w.say('POLICE ON THE ROAD', 2); g.run(1); assert.equal(g.last()[1], 'POLICE ON THE ROAD'); g.run(2.5); assert.equal(g.last()[0], 'none');
  g.w.say('HEAVY UNITS', 5); g.run(.1); g.w.say('PEN OPEN'); g.run(8); assert.ok(!g.seen.some(s => s[1] === 'PEN OPEN' || s[1] === 'SPOTTED'));
});
test('the lesson silences everything', () => { const g = make(); g.w.say('POLICE', 3); g.w.lesson(true); g.run(.1); assert.equal(g.last()[0], 'lesson'); g.w.lesson(false); g.run(.1); assert.equal(g.last()[0], 'news'); });
test('weights', () => { assert.equal(weigh('PIP IS DEAD'), 3); assert.equal(weigh('ON FOOT'), 1); assert.equal(weigh('DAISY AND 2 MORE ARE FREE'), 2); });
