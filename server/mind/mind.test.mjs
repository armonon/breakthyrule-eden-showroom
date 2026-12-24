// node --test server/mind/mind.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMind, cleanAsk } from './mind.mjs';
// the parts of server/lab/store.mjs this uses, in memory
class MemoryStore { map = new Map(); async get(key) { return this.map.has(key) ? { value: structuredClone(this.map.get(key)) } : null; } async update(key, fn) { const next = await fn((await this.get(key))?.value ?? null); if (next !== undefined) this.map.set(key, structuredClone(next)); return this.map.get(key) ?? null; } }
const make = extra => { const handle = createMind({ store: new MemoryStore(), ...extra }); return { get: async () => (await handle(new Request('https://site.test/api/mind'))).json(), post: (body, ip = '1.1.1.1', headers = {}) => handle(new Request('https://site.test/api/mind', { method: 'POST', headers: { origin: 'https://site.test', ...headers }, body: JSON.stringify(body) }), ip) }; };
test('a vote counts once for each visitor', async () => {
  const mind = make(); await mind.post({ kind: 'vote', id: 'thebes' }); const again = await (await mind.post({ kind: 'vote', id: 'thebes' })).json(); await mind.post({ kind: 'vote', id: 'thebes' }, '2.2.2.2');
  assert.equal(again.again, true); assert.equal((await mind.get()).votes.thebes, 2);
});
test('a wish is a few plain words, and the same wish is counted together', async () => {
  const mind = make(); assert.equal((await mind.post({ kind: 'ask', q: 'Clockwork birds' })).status, 200); await mind.post({ kind: 'ask', q: 'clockwork  Birds' }, '3.3.3.3');
  assert.deepEqual((await mind.get()).asks, [{ q: 'Clockwork birds', n: 2 }]);
  for (const bad of ['', 'ab', 'call me on 0123456789', 'see www.example.com', '<script>x</script>=', 'a@b.co', 'x'.repeat(80), 'porn']) { assert.equal(cleanAsk(bad), '', bad); }
});
test('only the studio decides on a shelf, and other sites cannot post', async () => {
  const shut = make(), open = make({ staff: async request => request.headers.get('authorization') === 'Bearer good' && { role: 'owner' } });
  assert.equal((await shut.post({ kind: 'decide', id: 'thebes', yes: true })).status, 401); assert.equal((await open.post({ kind: 'decide', id: 'thebes', yes: true }, '1.1.1.1', { authorization: 'Bearer good' })).status, 200);
  assert.equal((await open.get()).decisions.thebes, 'yes'); assert.equal((await shut.post({ kind: 'vote', id: 'x1' }, '1.1.1.1', { origin: 'https://other.test' })).status, 403);
});
test('too many wishes in an hour are refused', async () => { const mind = make({ limits: { vote: 2, ask: 2, decide: 2 } }); await mind.post({ kind: 'ask', q: 'Bells' }); await mind.post({ kind: 'ask', q: 'Wells' }); assert.equal((await mind.post({ kind: 'ask', q: 'Towers' })).status, 429); });
