// Garments made to the customer's own pattern (Make your garment → cart → checkout).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLab, MemoryStore } from './storefront-api.mjs';
import { madeFacts, pricedAs } from '../../labkit/made.mjs';
import { normalizeItem, priceItem } from '../../labkit/pricing.mjs';

const sq = (w, h) => [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
const project = (over = {}) => ({ version: 1, kind: 'tshirt', name: 'My tee', fabric: { name: 'Cotton jersey', color: '#1b1a18' },
  pieces: [{ id: 'f', points: sq(550, 700) }, { id: 'b', points: sq(550, 700) }],
  seams: [{ id: 's', a: { pieceId: 'f', edgeIndex: 1 }, b: { pieceId: 'b', edgeIndex: 3 } }], graphics: [], ...over });
const env = { CONTEXT: 'deploy-preview', LAB_PREVIEW: 'true', LAB_SESSION_SECRET: 'fixture-secret-'.repeat(4), LAB_PAYMENT_PROVIDER: 'test-gateway', LAB_ALLOW_TEST_GATEWAY: 'true' };
let n = 0; const key = () => 'made_fixture_key_' + String(++n).padStart(6, '0');

test('facts come from the pattern: area counts copies and mirrored pairs, facings are left out', () => {
  const f = madeFacts(project({ pieces: [{ id: 'a', points: sq(500, 500), mirror: true }, { id: 'b', points: sq(500, 500), cutQuantity: 2 }, { id: 'c', points: sq(500, 500), role: 'facing' }] }));
  assert.equal(f.areaM2, 1); assert.equal(f.pieces, 3); assert.equal(f.kind, 'tshirt');
  // Pieces marked as facings cost what they are once they outweigh a quarter of the rest.
  assert.equal(madeFacts(project({ pieces: [{ id: 'a', points: sq(300, 300) }, { id: 'b', points: sq(1000, 1000), role: 'facing' }] })).areaM2, 1.07);
  assert.equal(pricedAs('custom', .5), 'tee'); assert.equal(pricedAs('custom', 1.2), 'crewneck'); assert.equal(pricedAs('custom', 2), 'hoodie');
});

test('only cotton patterns are sold through the cart; colours other than black and white are custom', () => {
  const base = { product: 'made', design: 'D-ABCDEFGHJKLM', kind: 'hoodie', size: 'L', pieces: 5, seams: 6, areaM2: 1.6 };
  assert.equal(normalizeItem({ ...base, fabric: 'Silk charmeuse', color: '#000000' }).ok, false);
  assert.equal(priceItem(normalizeItem({ ...base, fabric: 'Cotton jersey', color: '#f2efe6' }).item).unitCents, 18500);
  assert.equal(priceItem(normalizeItem({ ...base, fabric: 'Cotton jersey', color: '#415b79' }).item).unitCents, 22500);
  assert.equal(normalizeItem({ ...base, fabric: 'Cotton jersey', quantity: 2 }).ok, false, 'one of one');
});

test('checkout prices the saved pattern, not what the browser says, and freezes a copy for the order', async () => {
  const store = new MemoryStore(), lab = createLab({ store, env });
  await store.set('capacity', { slots: { 'cut-sew:hoodie': { limit: 5, used: 0, reserved: 0, open: true } } });
  const saved = await lab.designs.save({ project: JSON.stringify(project({ kind: 'hoodie', fabric: { name: 'Cotton poplin', color: '#7a1f2b' } })) });
  const lie = { product: 'made', design: saved.id, kind: 'tshirt', size: 'M', pieces: 2, seams: 1, areaM2: .3, fabric: 'Cotton jersey', color: '#000000', unitCents: 1 };
  const r = await lab.checkout({ items: [lie], idempotencyKey: key(), origin: 'https://fixture.invalid' });
  const order = await lab.customerOrder(r.orderId, new URL(r.url).searchParams.get('key'));
  const it = order.items[0];
  assert.equal(it.kind, 'hoodie'); assert.equal(it.unitCents, 18500 + 4000, 'hoodie price plus the custom colour');
  assert.notEqual(it.design, saved.id, 'the order keeps its own copy');
  assert.ok(it.spec.some(s => s.includes('/lab#make=' + it.design)));
  const frozen = await lab.designs.get(it.design);
  assert.equal(JSON.parse(frozen.project).kind, 'hoodie');
  await assert.rejects(() => lab.designs.update(it.design, { key: '0'.repeat(64), project: project() }), e => e.status === 404);
  const status = await lab.publicStatus();
  assert.equal(status.slots['cut-sew:hoodie'].available, 4, 'holds one of the Cut & Sew hoodie slots');
});

test('a missing or silk pattern is refused at checkout', async () => {
  const lab = createLab({ store: new MemoryStore(), env });
  const item = { product: 'made', design: 'D-ABCDEFGHJKLM', kind: 'tshirt', size: 'M', pieces: 2, seams: 1, areaM2: .8, fabric: 'Cotton jersey', color: '#000000' };
  await assert.rejects(() => lab.checkout({ items: [item], idempotencyKey: key(), origin: 'https://fixture.invalid' }), e => e.status === 400 && /no longer saved/.test(e.message));
  const silk = await lab.designs.save({ project: JSON.stringify(project({ fabric: { name: 'Silk charmeuse', color: '#000000' } })) });
  await assert.rejects(() => lab.checkout({ items: [{ ...item, design: silk.id }], idempotencyKey: key(), origin: 'https://fixture.invalid' }), e => e.status === 400 && /cotton/.test(e.message));
});

test('trims are priced from the saved pattern: buttons each, a zip, and the pull chosen (the centaur cast by the millimetre)', async () => {
  const front = (opening, h = 600) => ({ id: 'f', points: [{ x: -250, y: 0 }, { x: 250, y: 0 }, { x: 250, y: h }, { x: -250, y: h }], bank: { opening } });
  const buttons = madeFacts(project({ pieces: [front({ kind: 'button' }), { id: 'b', points: sq(500, 600) }] }));
  assert.deepEqual(buttons.trims, { buttons: 6 }, 'every ~95 mm from 15 mm under the neck to 90 mm above the hem');
  const base = { design: 'D-ABCDEFGHJKLM', size: 'M', fabric: 'Cotton jersey', color: '#000000' };
  const p1 = priceItem(normalizeItem({ product: 'made', ...base, ...buttons }).item);
  assert.equal(p1.unitCents, 9000 + 6 * 200); assert.ok(p1.lines.some(l => /6 buttons/.test(l.label)));
  const zip = pull => madeFacts(project({ pieces: [front({ kind: 'zip', pull }), { id: 'b', points: sq(500, 600) }] }));
  assert.deepEqual(zip().trims, { zipCm: 60, pull: { shape: 'tab', size: 30, finish: 'silver' } }, 'a plain tab unless chosen');
  assert.equal(priceItem(normalizeItem({ product: 'made', ...base, ...zip() }).item).unitCents, 9000 + 1500, 'the plain tab comes with the zip');
  const big = zip({ shape: 'centaur', size: 110, finish: 'gold' });
  assert.equal(priceItem(normalizeItem({ product: 'made', ...base, ...big }).item).unitCents, 9000 + 1500 + 2000 + 70 * 50);
  assert.deepEqual(zip({ shape: 'centaur', size: 900, finish: 'plutonium' }).trims.pull, { shape: 'centaur', size: 120, finish: 'silver' }, 'kept to what can be cast');
  // The server reads the design again: a browser that leaves the trims out (or lies about them) still pays for them.
  const store = new MemoryStore(), lab = createLab({ store, env });
  await store.set('capacity', { slots: { 'cut-sew:tee': { limit: 5, used: 0, reserved: 0, open: true } } });
  const saved = await lab.designs.save({ project: JSON.stringify(project({ pieces: [front({ kind: 'zip', pull: { shape: 'centaur', size: 110, finish: 'red' } }), { id: 'b', points: sq(500, 600) }] })) });
  const r = await lab.checkout({ items: [{ product: 'made', ...base, design: saved.id, kind: 'tshirt', pieces: 2, seams: 1, areaM2: .6, trims: { buttons: 1 } }], idempotencyKey: key(), origin: 'https://fixture.invalid' });
  const it = (await lab.customerOrder(r.orderId, new URL(r.url).searchParams.get('key'))).items[0];
  assert.equal(it.unitCents, 9000 + 1500 + 2000 + 70 * 50);
  assert.ok(it.spec.some(s => /Centaur pendant, 110 mm tall, Red enamel/.test(s)), 'the studio sees the pull to cast');
});
