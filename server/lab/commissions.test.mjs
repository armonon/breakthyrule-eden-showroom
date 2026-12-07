import test from 'node:test';
import assert from 'node:assert/strict';
import { createLab, MemoryStore, createHandler } from './storefront-api.mjs';

const project = { version: 1, kind: 'tshirt', name: 'My tee', fabric: { name: 'Jersey', color: '#7a1f2b' },
  pieces: [{ id: 'a', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }] }, { id: 'b', points: [{ x: 0, y: 0 }, { x: 90, y: 0 }, { x: 90, y: 90 }] }],
  seams: [{ id: 's', a: { pieceId: 'a', edgeIndex: 0 }, b: { pieceId: 'b', edgeIndex: 0 } }], graphics: [] };

function setup() {
  const lab = createLab({ store: new MemoryStore(), env: { LAB_SESSION_SECRET: 'x'.repeat(40) } });
  const handle = createHandler(async () => lab, {});
  const call = (method, path, body, headers = {}) => handle({ method, url: new URL('http://shop.test' + path), headers, rawBody: body ? JSON.stringify(body) : '' })
    .then(r => ({ status: r.status, body: JSON.parse(r.body) }));
  return { lab, call };
}

test('a customer submits a Make commission and can read its status with the private key', async () => {
  const { call } = setup();
  const r = await call('POST', '/api/lab/commissions', { name: 'Ada', email: 'ADA@example.com', size: 'M', note: 'Boxy', project, preview: 'data:image/jpeg;base64,AAAA' });
  assert.equal(r.status, 201); assert.match(r.body.id, /^MAKE-/); assert.match(r.body.key, /^[a-f0-9]{64}$/);
  const view = await call('GET', `/api/lab/commissions/${r.body.id}?key=${r.body.key}`);
  assert.equal(view.status, 200); assert.equal(view.body.status, 'new'); assert.equal(view.body.garment.pieces, 2);
  assert.equal(view.body.customer, undefined, 'the public view leaves out contact details');
  assert.equal((await call('GET', `/api/lab/commissions/${r.body.id}?key=${'0'.repeat(64)}`)).status, 404);
});

test('invalid designs and contact details are refused', async () => {
  const { call } = setup();
  assert.equal((await call('POST', '/api/lab/commissions', { name: 'Ada', email: 'nope', project })).status, 400);
  assert.equal((await call('POST', '/api/lab/commissions', { name: 'Ada', email: 'a@b.co', project: { ...project, seams: [{ a: { pieceId: 'zz' }, b: { pieceId: 'a' } }] } })).status, 400);
  assert.equal((await call('POST', '/api/lab/commissions', { name: 'Ada', email: 'a@b.co', project }, { origin: 'https://evil.test' })).status, 403);
});

test('only signed-in staff list, open, quote and move commissions', async () => {
  const { lab, call } = setup();
  const { id } = (await call('POST', '/api/lab/commissions', { name: 'Ada', email: 'a@b.co', project })).body;
  assert.equal((await call('GET', '/api/lab/admin/commissions')).status, 401);
  lab.staffFromToken = async () => ({ email: 'owner@btr.test', role: 'owner' });
  const auth = { authorization: 'Bearer t' };
  const list = await call('GET', '/api/lab/admin/commissions', null, auth);
  assert.equal(list.status, 200); assert.equal(list.body[0].customer.email, 'a@b.co'); assert.equal(list.body[0].keyHash, undefined);
  const full = await call('GET', `/api/lab/admin/commissions/${id}`, null, auth);
  assert.equal(JSON.parse(full.body.project).name, 'My tee');
  const quoted = await call('POST', `/api/lab/admin/commissions/${id}`, { status: 'quoted', quoteCents: 18000, quoteNote: 'Heavyweight jersey' }, auth);
  assert.equal(quoted.body.status, 'quoted'); assert.equal(quoted.body.quote.cents, 18000);
  assert.equal((await call('POST', `/api/lab/admin/commissions/${id}`, { status: 'teleported' }, auth)).status, 400);
});

test('a Make design saves to a link anyone can open and only its owner can update', async () => {
  const { call } = setup();
  const saved = await call('POST', '/api/lab/designs', { project: JSON.stringify(project) });
  assert.equal(saved.status, 201); assert.match(saved.body.id, /^D-[A-Z2-9]{12}$/); assert.match(saved.body.key, /^[a-f0-9]{64}$/);
  const open = await call('GET', '/api/lab/designs/' + saved.body.id);
  assert.equal(open.status, 200); assert.equal(JSON.parse(open.body.project).name, 'My tee'); assert.equal(open.body.keyHash, undefined);
  const renamed = { ...project, name: 'My second tee' };
  assert.equal((await call('PUT', '/api/lab/designs/' + saved.body.id, { key: '0'.repeat(64), project: renamed })).status, 404, 'a wrong key cannot overwrite it');
  assert.equal((await call('PUT', '/api/lab/designs/' + saved.body.id, { key: saved.body.key, project: renamed })).status, 200);
  assert.equal(JSON.parse((await call('GET', '/api/lab/designs/' + saved.body.id)).body.project).name, 'My second tee');
  assert.equal((await call('GET', '/api/lab/designs/D-AAAAAAAAAAAA')).status, 404);
  assert.equal((await call('GET', '/api/lab/designs/../../etc')).status, 404);
  assert.equal((await call('POST', '/api/lab/designs', { project: { ...project, pieces: [] } })).status, 400);
  assert.equal((await call('POST', '/api/lab/designs', { project }, { origin: 'https://evil.test' })).status, 403);
});
