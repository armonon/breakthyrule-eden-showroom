// The pace-keeper of btr-film.js: steps down when frames run late, climbs back when calm, settles when a climb fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const window = {}; new Function('window', readFileSync(new URL('../../btr-film.js', import.meta.url), 'utf8'))(window);
// cost(level) is how long a frame takes at that level; a 60 Hz display shows it at the next refresh
function run(pace, cost, seconds, level, from = 0) { let now = from; const end = from + seconds * 1000; while (now < end) { now += Math.ceil(cost(level()) / (1000 / 60) - 1e-6) * (1000 / 60); pace.frame(now); } return now; }
test('a fast machine stays on the full picture', () => {
  let level = 0; const pace = window.createBtrPace({ levels: 6, apply: i => { level = i; } });
  run(pace, () => 9, 60, () => level); assert.equal(level, 0); assert.equal(pace.inspect().drops, 0);
});
test('late frames walk down the ladder until 60 holds, within seconds', () => {
  let level = 0; const pace = window.createBtrPace({ levels: 6, apply: i => { level = i; } });
  run(pace, l => 26 - l * 4, 12, () => level);   // needs level 3 to fit 16.7 ms
  assert.equal(level, 3); assert.ok(pace.inspect().frameMs < 17.5);
});
test('a failed climb doubles the wait, so it settles instead of bouncing', () => {
  let level = 0, changes = 0; const pace = window.createBtrPace({ levels: 6, apply: i => { level = i; changes++; } });
  run(pace, l => 26 - l * 4, 300, () => level);
  assert.equal(level, 3); assert.ok(changes < 16, `changed ${changes} times in five minutes`); assert.ok(pace.inspect().climbWaitS >= 40);
});
test('room to spare climbs back to the full picture', () => {
  let level = 0, heavy = true; const pace = window.createBtrPace({ levels: 6, apply: i => { level = i; } });
  const at = run(pace, l => heavy ? 26 - l * 4 : 8, 10, () => level); assert.equal(level, 3); heavy = false;
  run(pace, () => 8, 120, () => level, at); assert.equal(level, 0);
});
test('a pause is not slowness', () => {
  let level = 0; const pace = window.createBtrPace({ levels: 6, apply: i => { level = i; } });
  let now = run(pace, () => 9, 5, () => level); for (let i = 0; i < 20; i++) { now += 3000; pace.frame(now); now = run(pace, () => 9, 1, () => level, now); }
  assert.equal(level, 0);
});
test('with `remember`, the next visit starts where this one settled, with no steps to walk down again', () => {
  const kept = new Map(), was = globalThis.localStorage; globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) };
  try {
    let level = 0; const first = window.createBtrPace({ levels: 6, remember: 'k', apply: i => { level = i; } }); run(first, l => 26 - l * 4, 8, () => level); assert.equal(level, 3);
    let steps = 0; const next = window.createBtrPace({ levels: 6, remember: 'k', apply: i => { level = i; steps++; } }); assert.equal(level, 3); run(next, l => 26 - l * 4, 25, () => level); assert.equal(steps, 1, 'only the start itself');
    kept.set('k', JSON.stringify({ level: 3, at: Date.now() - 4 * 864e5 })); window.createBtrPace({ levels: 6, remember: 'k', apply: i => { level = i; } }); assert.equal(level, 0, 'forgotten after three days');
  } finally { globalThis.localStorage = was; }
});
