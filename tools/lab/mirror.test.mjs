// Mirror mode (site/lab-mirror.mjs): a left piece and its right twin take the same edits.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../node_modules/three/build/three.module.js';
globalThis.THREE = THREE; globalThis.window = globalThis;
const F = await import('../../site/form/form-fabric.mjs');
const Bl = await import('../../site/lab-blocks.mjs?v=1');
const Bank = await import('../../site/lab-pattern-bank.mjs?v=1');
const M = await import('../../site/lab-mirror.mjs');

const sleeves = pr => pr.pieces.filter(p => p.part === 'sleeve');
test('a drafted left sleeve finds its right twin, turned over; the front and back have none', () => {
  for (const k of ['tshirt', 'hoodie', 'crewneck', 'dress']) {
    const pr = Bl.draftBlock(k, { size: 'M' }), [a, b] = sleeves(pr), tw = M.twinOf(pr, a);
    assert.ok(tw, `${k}: the sleeves are twins`); assert.equal(tw.piece.id, b.id); assert.equal(tw.flip, true);
    for (const p of pr.pieces.filter(p => p.role === 'front' || p.role === 'back')) assert.equal(M.twinOf(pr, p), null, `${k}: ${p.name} has no twin`);
  }
  const trousers = Bl.draftBlock('trousers', { size: 'M' });
  for (const p of trousers.pieces) { const tw = M.twinOf(trousers, p); if (tw) assert.notEqual(tw.piece.role === p.role && tw.piece.id, p.id); }
});

test('a point moved, an edge curved: the twin changes the same way, turned over, and stays valid', () => {
  const pr = Bl.draftBlock('tshirt', { size: 'M' }), [a] = sleeves(pr), tw = M.twinOf(pr, a);
  const i = 1, moved = { ...a, points: a.points.map((q, k) => k === i ? { x: q.x + 20, y: q.y - 15 } : q), curves: [...(a.curves || []).filter(c => c.edgeIndex !== 0), { edgeIndex: 0, c1: { x: a.points[0].x + 5, y: a.points[0].y + 30 }, c2: { x: a.points[1].x - 5, y: a.points[1].y + 30 } }] };
  const t = M.follow(a, moved, tw.piece, tw), j = tw.map[i], was = tw.piece.points[j];
  assert.deepEqual([t.points[j].x - was.x, t.points[j].y - was.y], [-20, -15], 'the matching point moves the other way across, the same way up');
  t.points.forEach((q, k) => { if (k !== j) assert.deepEqual(q, tw.piece.points[k]); });
  assert.ok(M.link(moved, t), 'the two are still twins');
  F.updatePatternPiece(pr, t);
});

test('bank sleeves, cuffs and a Mirror copy are twins; an inserted point goes on the matching edge', () => {
  let pr = Bl.draftBlock('tshirt', { size: 'M' });
  pr = Bank.item('sleeve-long').apply(pr, F).project; pr = Bank.item('band-cuffs').apply(pr, F).project;
  const [a, b] = sleeves(pr); assert.equal(M.twinOf(pr, a)?.piece.id, b.id, 'long sleeves');
  const cuffs = pr.pieces.filter(p => p.part === 'cuff'); assert.equal(M.twinOf(pr, cuffs[0])?.piece.id, cuffs[1].id, 'cuffs');
  const tw = M.twinOf(pr, a), o = M.insertOn(a, tw.piece, tw, 2, { x: (a.points[2].x + a.points[3].x) / 2, y: (a.points[2].y + a.points[3].y) / 2 });
  const j0 = tw.map[2], j1 = tw.map[3], n = a.points.length; assert.ok(o.at === j0 && (j0 + 1) % n === j1 || o.at === j1 && (j1 + 1) % n === j0, 'on the same edge of the twin');
  const copy = { ...structuredClone(a), id: 'x', name: 'Left sleeve (other side)', points: a.points.map(q => ({ x: -q.x + 300, y: q.y })) };
  assert.ok(M.link(a, copy)?.flip);
  assert.equal(M.link(a, { ...a, points: a.points.map((q, k) => k ? q : { x: q.x + 40, y: q.y }) }), null, 'a different outline is no twin');
});
