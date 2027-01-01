// Regrading a reshaped pattern keeps each change where it was made (site/lab-blocks.mjs `regrade`), and a hood added
// from the bank is cut to the neckline it is sewn to. Run: node --test tools/lab/regrade-edits.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../node_modules/three/build/three.module.js';
globalThis.THREE = THREE; globalThis.window = globalThis;
const F = await import('../../site/form/form-fabric.mjs');
const Bl = await import('../../site/lab-blocks.mjs?v=3');
const Bank = await import('../../site/lab-pattern-bank.mjs?v=27');
const M = await import('../../site/lab-pattern-marks.mjs');

test('a point taken out and another added on the hem (same count) grade by place, not by list position', () => {
  const pr = Bl.draftBlock('tshirt', { size: 'M' }), f = pr.pieces.find(p => p.role === 'front');
  const hem = f.edgeNames.indexOf('hem'), a = f.points[hem], b = f.points[(hem + 1) % f.points.length];
  // Remove the point before the hem's start, add one in the middle of the hem: the count is unchanged.
  const drop = (hem - 1 + f.points.length) % f.points.length;
  const pts = f.points.filter((_, i) => i !== drop), at = pts.indexOf(a) + 1;
  pts.splice(at, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const edited = { ...pr, pieces: pr.pieces.map(p => p.id === f.id ? { ...p, points: pts, curves: [], edgeNames: pts.map(() => 'side') } : p) };
  const big = Bl.regrade(edited, { size: 'XXL', body: null }), g = big.pieces.find(p => p.id === f.id), fresh = Bl.draftBlock('tshirt', { size: 'XXL' }).pieces.find(p => p.role === 'front');
  const fa = fresh.points[hem], fb = fresh.points[(hem + 1) % fresh.points.length], mid = g.points[at];
  // The added point stays on the graded hem line.
  const t = ((mid.x - fa.x) * (fb.x - fa.x) + (mid.y - fa.y) * (fb.y - fa.y)) / ((fb.x - fa.x) ** 2 + (fb.y - fa.y) ** 2);
  const off = Math.hypot(fa.x + t * (fb.x - fa.x) - mid.x, fa.y + t * (fb.y - fa.y) - mid.y);
  assert.ok(off < 2, `added hem point ${off.toFixed(1)} mm off the graded hem`);
});

test('a hood from the bank is sewn to a neckline of its own length on any top', () => {
  for (const [k, pre] of [['dress', []], ['hoodie', ['neck-scoop']], ['tshirt', ['neck-v']]]) {
    let pr = Bl.draftBlock(k, { size: 'M' }); for (const id of [...pre, 'collar-hood']) pr = Bank.item(id).apply(structuredClone(pr), F).project;
    for (const r of M.seamReport(F, pr).filter(x => /hood to neck/.test(x.seam.name))) assert.ok(Math.abs(r.la - r.lb) < 3, `${k} ${r.seam.name}: ${r.la} vs ${r.lb}`);
  }
});
