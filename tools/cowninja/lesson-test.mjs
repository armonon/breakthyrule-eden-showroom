// The first fight: time slows before a blow until each thing has been done once, and nobody dies learning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../../cowninja/lesson.js', import.meta.url), 'utf8');
function make() {
  const kept = {}, s = vm.createContext({ console, Math, localStorage: { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, removeItem: k => { delete kept[k]; } } }); s.window = s;
  vm.runInContext(source.replace(/^import .*;$/gm, '').replace(/^export /gm, ''), s);
  const el = { hidden: true, innerHTML: '', textContent: '', classList: { toggle() {}, add() {}, remove() {} }, dataset: {}, querySelector: () => ({ textContent: '' }) };
  const say = new Proxy({}, { get: () => () => 'words' });
  return { kept, make: () => s.createLesson({ el, settings: { hints: true }, words: say, flash() {}, safe: () => true }) };
}
test('it is over once dodge, hit, tackle and throw have been done, and stays over', () => {
  const box = make(), l = box.make(); assert.equal(l.done, false);
  for (const k of ['dodge', 'hit', 'tackle', 'throw']) l.did(k); assert.equal(l.done, true); assert.equal(box.make().done, true);
  l.forget(); assert.equal(box.make().done, false);
});
test('a blow while learning never takes the last of his health', () => { const l = make().make(); assert.ok(l.soften(90, 20) < 20); });
test('afterwards nothing is softened or slowed', () => { const l = make().make(); for (const k of ['dodge', 'hit', 'tackle', 'throw']) l.did(k); assert.equal(l.soften(30, 100), 30); assert.equal(l.pace(), 1); });
