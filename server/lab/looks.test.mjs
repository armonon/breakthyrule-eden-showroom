// Shared designs: what a stranger may put behind a link, and what comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHandler, createLab, MemoryStore } from './storefront-api.mjs';
import { ARTWORK_POOL } from '../../labkit/artwork-pool.mjs';
import { newLayer, defaultText } from '../../labkit/art-doc.mjs';
import { rewrite } from '../../netlify/edge-functions/look-meta.js';

const env = { CONTEXT: 'deploy-preview', LAB_PREVIEW: 'true', LAB_SESSION_SECRET: 'fixture-secret-'.repeat(4) };
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAGAAwDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDBoooqCD//2Q=='; // 12 x 6
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const setup = () => {
  const store = new MemoryStore(), lab = createLab({ store, env }), handle = createHandler(() => lab, env);
  return { store, http: async (path, body, headers = {}, clientIP = '192.0.2.1') => { const r = await handle({ url: new URL('https://shop.example.test/api/lab/' + path), method: body ? 'POST' : 'GET', rawBody: body ? JSON.stringify(body) : '', headers, clientIP }); return { ...r, data: typeof r.body === 'string' ? JSON.parse(r.body) : r.body }; } };
};
const look = (over = {}) => ({ garment: 'tee', color: 'custom', customColor: '#7A1F2B', art: { front: [newLayer('image', { src: { archive: ARTWORK_POOL[0].id } }), newLayer('text', { text: { ...defaultText(), words: 'HELLO' } })], back: [] }, uploads: [], picture: JPEG, ...over });

test('a shared design comes back as it was, with its picture apart', async () => {
  const { http } = setup(), made = await http('looks', look()); assert.equal(made.status, 201, made.body); assert.match(made.data.id, /^K-[A-Z2-9]{12}$/);
  const got = await http('looks/' + made.data.id); assert.equal(got.status, 200); assert.equal(got.data.customColor, '#7a1f2b'); assert.equal(got.data.art.front.length, 2); assert.equal(got.data.picture, undefined);
  const pic = await http('looks/' + made.data.id + '/picture'); assert.equal(pic.headers['Content-Type'], 'image/jpeg'); assert.equal(pic.headers['X-Content-Type-Options'], 'nosniff');
  assert.equal((await http('looks/K-222222222222')).status, 404); assert.equal((await http('looks/..%2Fsettings')).status, 404);
});
test('an uploaded picture needs its own key, and one kept on a device is refused', async () => {
  const { http } = setup(), { data: { asset } } = await http('artwork', { name: 'a.png', dataUrl: PNG }), art = { front: [newLayer('image', { src: { upload: asset.id } })], back: [] };
  assert.equal((await http('looks', look({ art, uploads: [asset] }))).status, 201);
  assert.ok((await http('looks', look({ art, uploads: [{ ...asset, key: '0'.repeat(64) }] }))).status >= 400);
  assert.equal((await http('looks', look({ art }))).status, 400);
  assert.equal((await http('looks', look({ art: { front: [newLayer('image', { src: { local: 'abc' } })], back: [] } }))).status, 400);
});
test('nothing but known values gets in', async () => {
  const { http } = setup();
  for (const over of [{ garment: 'gown' }, { color: 'random' }, { customColor: 'red"><script>' }, { picture: PNG }, { picture: 'data:image/jpeg;base64,AAAA' }, { art: { front: [], back: [] } }]) assert.equal((await http('looks', look(over))).status, 400, JSON.stringify(over).slice(0, 80));
  const l = newLayer('image', { src: { archive: ARTWORK_POOL[0].id }, x: 1e9, blend: '<b>', extra: 'x' }), { data } = await http('looks', look({ art: { front: [l], back: [] } })), kept = (await http('looks/' + data.id)).data.art.front[0];
  assert.equal(kept.x, 1.2); assert.equal(kept.blend, 'normal'); assert.equal(kept.extra, undefined);
  assert.equal((await http('looks', look(), { origin: 'https://elsewhere.example' })).status, 403);
});
test('sharing has a limit per visitor', async () => {
  const { http } = setup(); let last; for (let i = 0; i < 41; i++) last = await http('looks', look(), {}, '198.51.100.8'); assert.equal(last.status, 429); assert.equal((await http('looks', look(), {}, '203.0.113.4')).status, 201);
});
test('a link preview shows the design and stays out of search; a made-up id changes nothing', () => {
  const html = readFileSync(new URL('../../lab.html', import.meta.url), 'utf8'), out = rewrite(html, 'K-23456789ABCD');
  assert.equal(out.match(/property="og:image"/g).length, 1); assert.match(out, /looks\/K-23456789ABCD\/picture/); assert.match(out, /content="noindex"/); assert.equal(rewrite(html, '"><script>'), html);
});
