// The shop's safeguards: designs from strangers, sign-in, rate limits, and orders that need a person to look.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler, createLab, MemoryStore } from './storefront-api.mjs';
import { hashPassword } from './auth.mjs';
import { validateCommissionProject } from './commissions.mjs';
import { madeFacts, pricedAs } from '../../labkit/made.mjs';
import { rewrite } from '../../netlify/edge-functions/product-meta.js';
import pages from '../../netlify/edge-lib/product-pages.mjs';

const sq = (w, h) => [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
const project = (over = {}) => ({ version: 1, kind: 'tshirt', name: 'My tee', fabric: { name: 'Cotton jersey', color: '#000000' },
  pieces: [{ id: 'f', points: sq(550, 700) }, { id: 'b', points: sq(550, 700) }],
  seams: [{ id: 's', a: { pieceId: 'f', edgeIndex: 1 }, b: { pieceId: 'b', edgeIndex: 3 } }], graphics: [], ...over });
const graphic = over => ({ id: 'g', pieceId: 'f', x: 1, y: 1, width: 5, height: 5, dataUrl: 'data:image/png;base64,iVBORw0KGgo=', ...over });
const env = { CONTEXT: 'deploy-preview', LAB_PREVIEW: 'true', LAB_SESSION_SECRET: 'fixture-secret-'.repeat(4), LAB_PAYMENT_PROVIDER: 'test-gateway', LAB_ALLOW_TEST_GATEWAY: 'true', LAB_BOOTSTRAP_OWNER: 'owner@example.test:' + hashPassword('correct horse battery') };
const setup = () => {
  const store = new MemoryStore(), lab = createLab({ store, env }), handle = createHandler(() => lab, env);
  const http = async (path, body, clientIP = '192.0.2.1', headers = {}) => { const r = await handle({ url: new URL('https://shop.example.test/api/lab/' + path), method: body ? 'POST' : 'GET', rawBody: body ? JSON.stringify(body) : '', headers, clientIP }); return { status: r.status, body: JSON.parse(r.body) }; };
  return { store, lab, http };
};

test('artwork in a commission must be a whole PNG with real numbers', () => {
  assert.ok(validateCommissionProject(project({ graphics: [graphic()] })));
  for (const bad of [{ dataUrl: 'data:image/png;base64,AAAA"/><b>' }, { width: '5" x="' }, { x: null }, { opacity: '1"' }, { rotation: '0)' }])
    assert.throws(() => validateCommissionProject(project({ graphics: [graphic(bad)] })), undefined, JSON.stringify(bad));
});

test('guesses sent at the same moment cannot pass the sign-in limit, and only lock out whoever is guessing', async () => {
  const { http } = setup(), email = 'owner@example.test';
  const tries = await Promise.all(Array.from({ length: 24 }, () => http('admin/login', { email, password: 'wrong password' }, '198.51.100.7')));
  assert.ok(tries.filter(r => r.status === 401).length <= 8);
  assert.equal((await http('admin/login', { email, password: 'correct horse battery' }, '198.51.100.7')).status, 429);
  assert.equal((await http('admin/login', { email, password: 'correct horse battery' }, '203.0.113.9')).status, 200);
});

test('signing in many times is not mistaken for guessing', async () => {
  const { http } = setup();
  for (let i = 0; i < 12; i++) assert.equal((await http('admin/login', { email: 'owner@example.test', password: 'correct horse battery' })).status, 200);
});

test('one connection cannot try account after account, and an unknown email costs the same check as a real one', async () => {
  const { http, lab } = setup();
  let last; for (let i = 0; i < 61; i++) last = await http('admin/login', { email: `guess${i}@example.test`, password: 'x' }, '198.51.100.20');
  assert.equal(last.status, 429);
  assert.equal((await http('admin/login', { email: 'owner@example.test', password: 'correct horse battery' }, '203.0.113.9')).status, 200);
  const timed = async email => { const t = process.hrtime.bigint(); await lab.login(email, 'wrong password here').catch(() => {}); return Number(process.hrtime.bigint() - t) / 1e6; };
  await timed('nobody@example.test'); // makes the throwaway hash
  const known = await timed('owner@example.test'), unknown = await timed('nobody@example.test');
  assert.ok(unknown > known / 4, `unknown ${unknown} ms, known ${known} ms`);
});

test('changing a password ends the sign-ins made with the old one', async () => {
  const { http, store } = setup();
  const { token } = (await http('admin/login', { email: 'owner@example.test', password: 'correct horse battery' })).body, auth = { authorization: 'Bearer ' + token };
  assert.equal((await http('admin/me', null, '192.0.2.1', auth)).status, 200);
  await store.update('staff/owner@example.test', r => ({ ...r, passwordHash: hashPassword('another long password') }));
  assert.equal((await http('admin/me', null, '192.0.2.1', auth)).status, 401);
});

test('the open forms have a limit per visitor, and a whole IPv6 /64 is one visitor', async () => {
  const { http } = setup(), send = (i, ip) => http('waitlist', { email: `a${i}@example.test`, slot: 'canvas:hoodie' }, ip);
  let last; for (let i = 0; i < 21; i++) last = await send(i, `2001:db8:1:2::${(i + 1).toString(16)}`);
  assert.equal(last.status, 429);
  assert.equal((await send(99, '2001:db8:1:3::1')).status, 200);
});

test('one damaged order record does not hide the others', async () => {
  const { lab, store } = setup();
  await store.set('capacity', { slots: { 'canvas:hoodie': { limit: 5, used: 0, reserved: 0, open: true } } });
  await lab.checkout({ items: [{ product: 'garment', construction: 'canvas', labMode: 'blank', garment: 'hoodie', size: 'M', fit: 'blank', color: 'black', artwork: 'artists-choice', quantity: 1 }], idempotencyKey: 'safety_fixture_key_01', origin: 'https://fixture.invalid' });
  await store.set('orders/BTR-BROKEN22', { id: 'BTR-BROKEN22' });
  const quiet = console.error; console.error = () => {};
  try { assert.equal((await lab.listOrders({ email: 'owner@example.test', role: 'owner' }, {})).length, 1); } finally { console.error = quiet; }
});

test('a pattern is priced by its cloth: resized, curved, crossed or hidden in facings', () => {
  const price = p => { const f = madeFacts(p); return pricedAs(f.kind, f.areaM2); };
  assert.equal(price(project()), 'tee');
  assert.equal(price(project({ pieces: [{ id: 'f', points: sq(1200, 900) }, { id: 'b', points: sq(1200, 900) }] })), 'hoodie');
  assert.equal(price(project({ pieces: [{ id: 'f', points: sq(300, 300) }, { id: 'b', points: sq(1500, 1500), role: 'facing' }] })), 'hoodie');
  const bow = [{ x: 0, y: 0 }, { x: 1500, y: 1500 }, { x: 1500, y: 0 }, { x: 0, y: 1500 }];
  assert.ok(madeFacts(project({ pieces: [{ id: 'f', points: bow }] })).areaM2 >= 2);
  const bulge = { id: 'f', points: sq(500, 500), curves: [{ edgeIndex: 0, c1: { x: 0, y: -2000 }, c2: { x: 500, y: -2000 } }] };
  assert.ok(madeFacts(project({ pieces: [bulge] })).areaM2 > .8);
});

test('an outline that touches itself cannot cancel its own cloth out of the price', () => {
  const area = points => madeFacts(project({ kind: 'custom', pieces: [{ id: 'f', points }] })).areaM2, S = 1500;
  // Two big triangles drawn in opposite directions through one shared point: 4.5 m² of cloth, not 0.03.
  const pinched = [{ x: -S, y: -S }, { x: -S, y: S }, { x: 0, y: 0 }, { x: S, y: -S - 40 }, { x: S, y: S }, { x: 0, y: 0 }];
  assert.ok(area(pinched) > 4.4 && area(pinched) < 4.7);
  assert.equal(pricedAs('custom', area(pinched)), 'hoodie');
  // The same when the second pass only touches an edge of the first, without a point of its own there.
  const onEdge = [{ x: -S, y: -S }, { x: -S, y: S }, { x: 300, y: -300 }, { x: S, y: -S - 40 }, { x: S, y: S }, { x: 0, y: 0 }];
  assert.ok(area(onEdge) > 3);
  // A cut-out joined to the edge by a slit is charged as the cloth around it at most.
  const ring = [{ x: 0, y: 0 }, { x: 1500, y: 0 }, { x: 1500, y: 1500 }, { x: 0, y: 1500 }, { x: 0, y: 0 }, { x: 20, y: 20 }, { x: 20, y: 1480 }, { x: 1480, y: 1480 }, { x: 1480, y: 20 }, { x: 20, y: 20 }];
  assert.ok(area(ring) >= 2.2 && area(ring) <= 2.25);
  // Ordinary outlines are priced exactly as before: a square, a doubled point, a slit cut into the cloth and back.
  assert.equal(area([{ x: 0, y: 0 }, { x: 500, y: 0 }, { x: 500, y: 500 }, { x: 0, y: 500 }]), .25);
  assert.equal(area([{ x: 0, y: 0 }, { x: 500, y: 0 }, { x: 500, y: 0 }, { x: 500, y: 500 }, { x: 0, y: 500 }]), .25);
  assert.equal(area([{ x: 0, y: 0 }, { x: 250, y: 0 }, { x: 250, y: 200 }, { x: 250, y: 0 }, { x: 500, y: 0 }, { x: 500, y: 500 }, { x: 0, y: 500 }]), .25);
});

test('prices with dollar signs reach the link preview unchanged', () => {
  const html = '<!DOCTYPE html><head><meta charset="UTF-8"><title>x</title><meta name="twitter:card" content="summary_large_image"></head>';
  for (const id of Object.keys(pages)) { const out = rewrite(html, id); assert.ok(!/<meta charset="UTF-8">[\s\S]*<meta charset="UTF-8">/.test(out), id); }
});

test('the owner can take a complete backup in parts; staff records and secrets stay out', async () => {
  const { lab, store } = setup(), owner = { email: 'owner@example.test', role: 'owner' };
  for (let i = 0; i < 9; i++) await store.set('uploads/img_' + i, { data: 'x'.repeat(7e5) });
  for (const key of ['orders/BTR-A', 'waitlist/a', 'capacity', 'staff/owner@example.test', 'login-failures/x', 'preview-session-secret']) await store.set(key, { key });
  await assert.rejects(() => lab.backup({ email: 'a@example.test', role: 'artist' }), e => e.status === 403);
  const found = []; let after = '', parts = 0;
  do { const r = await lab.backup(owner, after); found.push(...Object.keys(r.records)); after = r.next; parts++; } while (after);
  assert.ok(parts > 1); assert.equal(new Set(found).size, found.length); assert.equal(found.length, 12);
  assert.ok(!found.some(key => /^(staff|login|preview)/.test(key)));
});
