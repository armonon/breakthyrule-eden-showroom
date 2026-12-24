import test from 'node:test';
import assert from 'node:assert/strict';
import { backUp, restore, overBlobs, KEEP_DAYS } from './nightly.mjs';
function blobs(name) { // a small stand-in for Netlify Blobs
  const map = new Map(); let n = 0;
  return { map, name, async list({ prefix }) { return { blobs: [...map].filter(([k]) => k.startsWith(prefix)).map(([key, v]) => ({ key, etag: v.etag })) }; },
    async get(key) { return map.has(key) ? JSON.parse(map.get(key).json) : null; }, async setJSON(key, value) { map.set(key, { json: JSON.stringify(value), etag: `"e${++n}"` }); }, async delete(key) { map.delete(key); } };
}
const setup = async () => {
  const a = blobs(), b = blobs(), live = overBlobs(a), kept = overBlobs(b);
  await live.set('orders/one', { total: 60 }); await live.set('orders/two', { total: 80 }); await live.set('settings', { open: true });
  await live.set('staff/owner', { password: 'hash' }); await live.set('sessions/x', { secret: 1 });
  return { live, kept, a, b, day: Date.UTC(2026, 0, 10, 3) };
};
test('copies the shop records, never sign-ins, once a day, and only what changed the next day', async () => {
  const { live, kept, b, day } = await setup();
  assert.deepEqual(await backUp({ live, kept, now: () => day }), { day: '2026-01-10', state: 'done', records: 3, copied: 3, removed: 0 });
  assert.ok(![...b.map.keys()].some(k => /staff|sessions/.test(k)));
  assert.equal((await backUp({ live, kept, now: () => day + 36e5 })).state, 'already done');
  await live.set('orders/one', { total: 61 });
  assert.equal((await backUp({ live, kept, now: () => day + 864e5 })).copied, 1);
});
test('a lost or damaged order comes back as it was', async () => {
  const { live, kept, day } = await setup(); await backUp({ live, kept, now: () => day });
  await live.delete('orders/two'); await live.set('orders/one', { total: 0 });
  assert.deepEqual(await restore({ live, kept, day: '2026-01-10' }), { written: 1, lost: [] });
  assert.deepEqual(await live.get('orders/two'), { total: 80 }); assert.deepEqual(await live.get('orders/one'), { total: 0 });
  await restore({ live, kept, day: '2026-01-10', prefix: 'orders/', onlyMissing: false });
  assert.deepEqual(await live.get('orders/one'), { total: 60 });
  await assert.rejects(restore({ live, kept, day: '2025-01-01' }), /no backup/);
});
test('old days and the copies only they used are removed', async () => {
  const { live, kept, b, day } = await setup(); await backUp({ live, kept, now: () => day });
  await live.delete('orders/two');
  const later = await backUp({ live, kept, now: () => day + (KEEP_DAYS + 2) * 864e5 });
  assert.equal(later.removed, 1); assert.equal([...b.map.keys()].filter(k => k.startsWith('day/')).length, 1);
});
test('out of time: the day is not called finished, and the next run carries on', async () => {
  const { live, kept, day } = await setup(); let t = day; const slow = { ...live, get: async k => { t += 9000; return live.get(k); } };
  const first = await backUp({ live: slow, kept, now: () => t, budget: 5000 }); assert.equal(first.state, 'more next time');
  assert.equal((await backUp({ live, kept, now: () => day + 36e5 })).state, 'done');
});
