// What the game does when its picture stops for good (cowninja/rescue.js).
import test from 'node:test'; import assert from 'node:assert/strict';
const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) };
globalThis.document = { hidden: false }; if (!globalThis.navigator) globalThis.navigator = { userAgent: 'test' };
const { createRescue, rescued, planFor } = await import('../../cowninja/rescue.js');
const make = () => { kept.clear(); const said = [], renderer = { onDeviceLost() { said.push('lost'); }, onError() { said.push('error'); } }; const r = createRescue({ renderer, run: () => ({ gates: ['pen1'], at: { x: 1, z: 2, yaw: 0 } }), notice: g => said.push(g ? 'give up' : 'notice'), reload: () => said.push('reload') }); return { r, renderer, said }; };
test('a lost card: the run is kept, the next load is light and on WebGL, and the run is handed over once', () => {
  const { renderer, said } = make(); renderer.onDeviceLost({ message: 'out of memory' }); renderer.onDeviceLost({ message: 'again' });
  assert.deepEqual(said.filter(s => s === 'notice').length, 1); const a = rescued(); assert.equal(a.webgl && a.lite, true); assert.deepEqual(a.run.gates, ['pen1']); assert.equal(rescued().run, null); assert.equal(rescued().webgl, true);
  assert.equal(rescued(Date.now() + 4 * 864e5).webgl, false);   // tried again after three days
});
test('one refused command is nothing, thirty refused frames are a stopped picture', () => {
  const { r, renderer, said } = make(); for (let i = 0; i < 40; i++) renderer.onError({ message: 'x' }); assert.ok(!said.includes('notice')); assert.equal(r.gone, false);
  for (let i = 0; i < 31; i++) { r.beat(i * 16, true, 5); renderer.onError({ message: 'x' }); } assert.ok(r.gone);
});
test('a script error that keeps coming loads again without blaming the graphics', () => {
  const { r } = make(), e = console.error; console.error = () => {}; for (let i = 0; i < 44; i++) r.threw(new Error('a')); r.ok(); assert.equal(r.gone, false); for (let i = 0; i < 45; i++) r.threw(new Error('a')); console.error = e; assert.ok(r.gone); assert.equal(rescued().webgl, false);
});
test('it never loads again and again', () => { let b = null; const now = 1e12; for (let i = 0; i < 3; i++) { b = planFor('lost', b, now + i); assert.equal(b.give, false); } assert.equal(planFor('lost', b, now + 9).give, true); assert.equal(planFor('lost', b, now + 36e5).give, false); });
test('long stops in play are remembered with their cause', () => { const { r } = make(); r.beat(1000, true, 4); r.mark('resolution'); r.beat(1500, true, 4); r.beat(1516, true, 4); r.beat(9000, false, 4); assert.deepEqual(r.stops.map(s => [s.ms, s.what]), [[500, 'resolution']]); assert.match(r.report('x'), /500/); });
