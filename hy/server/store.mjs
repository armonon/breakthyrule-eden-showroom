// Small JSON key-value stores behind one interface: get(key), update(key, fn), list(prefix).
// update() is read-modify-write and is retried when another writer got in first (Netlify Blobs etags).
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function memoryStore(seed = {}) {
  const data = new Map(Object.entries(seed).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    kind: 'memory',
    async get(key) { return data.has(key) ? JSON.parse(data.get(key)) : null; },
    async update(key, fn) { const next = await fn(data.has(key) ? JSON.parse(data.get(key)) : null); if (next !== undefined) data.set(key, JSON.stringify(next)); return next; },
    async list(prefix) { return [...data.keys()].filter(k => k.startsWith(prefix)).sort(); }
  };
}

export function fileStore(dir) {
  const file = key => join(dir, ...key.split('/').map(encodeURIComponent)) + '.json';
  const read = key => existsSync(file(key)) ? JSON.parse(readFileSync(file(key), 'utf8')) : null;
  return {
    kind: 'file',
    async get(key) { return read(key); },
    async update(key, fn) { const next = await fn(read(key)); if (next !== undefined) { mkdirSync(dirname(file(key)), { recursive: true }); const tmp = file(key) + '.tmp'; writeFileSync(tmp, JSON.stringify(next, null, 1)); renameSync(tmp, file(key)); } return next; },
    async list(prefix) { const base = join(dir, ...prefix.split('/').filter(Boolean).map(encodeURIComponent)); if (!existsSync(base)) return []; return readdirSync(base).filter(f => f.endsWith('.json')).map(f => prefix + decodeURIComponent(f.slice(0, -5))).sort(); }
  };
}

export async function blobStore(name) {
  const { getStore } = await import('@netlify/blobs');
  const blobs = getStore({ name, consistency: 'strong' });
  return {
    kind: 'netlify-blobs',
    async get(key) { return await blobs.get(key, { type: 'json' }); },
    async update(key, fn) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const current = await blobs.getWithMetadata(key, { type: 'json' });
        const next = await fn(current ? current.data : null);
        if (next === undefined) return next;
        const result = await blobs.setJSON(key, next, current?.etag ? { onlyIfMatch: current.etag } : { onlyIfNew: true });
        if (!result || result.modified !== false) return next;
      }
      throw new Error(`could not write ${key}: too many concurrent updates`);
    },
    async list(prefix) { const { blobs: found } = await blobs.list({ prefix }); return found.map(b => b.key).sort(); }
  };
}
