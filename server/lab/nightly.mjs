// A copy of the shop's records every night, kept apart from the live ones for 30 days (netlify/functions/nightly-backup.mjs).
// Only records that changed are copied: `copy/<record>/<version>`, and `days/<YYYY-MM-DD>` lists which version of
// each record belonged to that day. Sign-in records, secrets and counters stay out, as in the owner's own download.
// Undoing damage: restore({ live, kept, day, prefix }) writes a day's records back (docs/lab/BACKUPS.md).
export const PREFIXES = ['orders/', 'unmatched-payments/', 'commissions/', 'commission-files/', 'designs/', 'customer-artwork/', 'uploads/', 'archive/', 'waitlist/', 'capacity', 'inventory', 'settings'];
export const KEEP_DAYS = 30;
const dayOf = ms => new Date(ms).toISOString().slice(0, 10);
// No # ? or % in a name: the storage client makes an address of it and drops what follows.
const copyKey = (key, etag) => `copy/${key}/${String(etag).replace(/[^A-Za-z0-9]/g, '')}`;
async function together(list, n, fn) {
  let at = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (at < list.length) await fn(list[at++]); }));
}
// live and kept: { list(prefix) -> [{ key, etag }], get(key) -> value or null, set(key, value), delete(key) }
export async function backUp({ live, kept, now = Date.now, budget = 20_000 }) {
  const started = now(), day = dayOf(started);
  if (await kept.get('days/' + day)) return { day, state: 'already done' };
  const records = [];
  for (const prefix of PREFIXES) for (const r of await live.list(prefix)) records.push(r);
  const have = new Set((await kept.list('copy/')).map(r => r.key));
  const wanted = records.filter(r => !have.has(copyKey(r.key, r.etag)));
  let copied = 0, gone = 0, late = false;
  await together(wanted, 12, async r => {
    if (late || now() - started > budget) { late = true; return; }
    const value = await live.get(r.key);
    if (value === null || value === undefined) { gone++; return; } // removed while this ran
    await kept.set(copyKey(r.key, r.etag), value); copied++;
  });
  // Out of time: what was copied stays, and the next hour's run carries on from there.
  if (late) return { day, state: 'more next time', copied, left: wanted.length - copied };
  // The day only counts once every copy is seen to be there. A record deleted while this ran is left out.
  const there = new Set((await kept.list('copy/')).map(r => r.key)), safe = records.filter(r => there.has(copyKey(r.key, r.etag)));
  if (records.length - safe.length > gone) throw new Error(`Nightly backup: ${records.length - safe.length - gone} of ${records.length} copies are missing`);
  await kept.set('days/' + day, { at: started, records: Object.fromEntries(safe.map(r => [r.key, r.etag])) });
  // Days past their time go, then the copies no remaining day needs.
  const oldest = dayOf(started - KEEP_DAYS * 864e5), needed = new Set();
  for (const { key } of await kept.list('days/')) {
    if (key.slice(5) < oldest) { await kept.delete(key); continue; }
    const kept1 = await kept.get(key);
    for (const [k, etag] of Object.entries(kept1?.records || {})) needed.add(copyKey(k, etag));
  }
  let removed = 0;
  await together((await kept.list('copy/')).filter(r => !needed.has(r.key)), 12, async r => { await kept.delete(r.key); removed++; });
  return { day, state: 'done', records: safe.length, copied, removed };
}
// Writes that day's records back. Records made since are left alone; `only missing` never overwrites a live record.
export async function restore({ live, kept, day, prefix = '', onlyMissing = true }) {
  const manifest = await kept.get('days/' + day);
  if (!manifest) throw new Error('There is no backup for ' + day);
  let written = 0; const lost = [];
  for (const [key, etag] of Object.entries(manifest.records)) {
    if (!key.startsWith(prefix) || onlyMissing && await live.get(key) !== null) continue;
    const value = await kept.get(copyKey(key, etag));
    if (value === null) { lost.push(key); continue; }
    await live.set(key, value); written++;
  }
  return { written, lost };
}
export function overBlobs(store) {
  return {
    async list(prefix) { return (await store.list({ prefix })).blobs.map(({ key, etag }) => ({ key, etag })); },
    async get(key) { return await store.get(key, { type: 'json' }); },
    async set(key, value) { await store.setJSON(key, value); },
    async delete(key) { await store.delete(key); }
  };
}
