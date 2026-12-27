// Destruction on maps of boxes (breakline/breach.js): what a blast cuts, that it stays cut round after round, and that
// only a new match mends it.   node --test tools/breakline/breach.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLayout } from '../../breakline/maps.js';
import { navGrid, rayBoxes, floorAt, movementWorld } from '../../breakline/arena.js';
import { carve, replay, mend, rects, breakable, BREACH } from '../../breakline/breach.js';
import { createSim, findHolds } from '../../breakline/sim.js';
import { createHooks } from '../../breakline/hooks.js';
import { createWalker } from '../../breakline/sim-walk.js';
import { EVENTS, encodeEvent, decodeEvent } from '../../breakline/net-wire.js';

const vol = b => (b.maxX - b.minX) * (b.maxY - (b.minY || 0)) * (b.maxZ - b.minZ);
const total = L => L.boxes.reduce((s, b) => s + vol(b), 0);
const holeVol = h => (h[3] - h[0]) * (h[4] - h[1]) * (h[5] - h[2]);
const overlap = (a, b) => Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > 1e-6 && Math.min(a.maxY, b.maxY) - Math.max(a.minY || 0, b.minY || 0) > 1e-6 && Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > 1e-6;
const key = L => JSON.stringify(L.boxes.map(b => [b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ, b.kind, b.tag]));
// One thick block and one thin wall on an open floor.
const yard = () => ({ id: 'yard', breakable: true, barriers: [], spawns: [[], []], landings: [[], []], pickups: [], boxes: [
  { kind: 'post', tag: 'block', mat: 'plaster', minX: -4, maxX: 4, minY: 0, maxY: 6, minZ: 5, maxZ: 11 },
  { kind: 'post', tag: 'screen', mat: 'plaster', minX: -5, maxX: 5, minY: 0, maxY: 4, minZ: -3, maxZ: -2.4 },
  { kind: 'cover', tag: 'crate', mat: 'wood', minX: 8, maxX: 9.2, minY: 0, maxY: 1.2, minZ: 0, maxZ: 1.2 },
] });

test('a box less a hole is slabs that do not overlap and whose volumes add up', () => {
  const L = yard(), before = total(L);
  const cut = carve(L, 0, 2.5, 4.9, 7, 'rocket');   // against the block's face, off the ground
  assert.equal(cut.length, 1); assert.equal(cut[0].whole, false); assert.equal(cut[0].tag, 'block');
  const h = cut[0].hole; assert.deepEqual(h, [-1.3, 1.2, 5, 1.3, 3.8, 6.2]);   // a cavity in the face: 1.2 m deep, the core's width and height
  assert.ok(Math.abs(before - total(L) - holeVol(h)) < 1e-9);
  const parts = L.boxes.filter(b => b.tag === 'block'); assert.equal(parts.length, 5);   // under, over, either side, behind
  for (const a of parts) for (const b of parts) if (a !== b) assert.ok(!overlap(a, b));
  for (const b of parts) assert.ok(!overlap(b, { minX: h[0], minY: h[1], minZ: h[2], maxX: h[3], maxY: h[4], maxZ: h[5] }));
  assert.deepEqual(parts[0].whole, { minX: -4, minY: 0, minZ: 5, maxX: 4, maxY: 6, maxZ: 11 });
});

test('a blast on the ground by a thin wall opens a way through it, for a shot and for a body', () => {
  const L = yard(), c = createWalker(L, () => { });
  const run = secs => { for (let i = 0; i < secs * 60; i++) c.step({ heldMask: 1, edges: 0, yaw: Math.PI, pitch: 0, aim: false, adsT: .24, outT: .22, weight: .45, flag: false, breath: false, shaken: false }, c.tick + 1); };
  c.reset({ x: 0, z: 0, y: 0, yaw: Math.PI }); run(3);
  assert.ok(c.state.z > -2.4, 'the wall stops a body');
  assert.ok(rayBoxes(L.boxes, 0, 1, 0, 0, 0, -1, 20).t < 3);
  const cut = carve(L, 0, .1, -2.3, 5, 'frag');
  assert.equal(cut.length, 1); assert.deepEqual(cut[0].hole, [-.9, 0, -3, .9, 1.8, -2.4]);   // through, standing on the ground
  assert.ok(rayBoxes(L.boxes, 0, 1, 0, 0, 0, -1, 20).t >= 20);
  c.reset({ x: 0, z: 0, y: 0, yaw: Math.PI }); run(3);
  assert.ok(c.state.z < -3.5, `walked through to z ${c.state.z}`);
});

test('a small loose box goes whole; a nearly-through hole leaves no thin shell', () => {
  const L = yard();
  const cut = carve(L, 7.5, .1, .6, 5, 'frag');
  assert.deepEqual(cut.map(e => [e.tag, e.whole]), [['crate', true]]);
  assert.ok(!L.boxes.some(b => b.tag === 'crate'));
  // 0.25 m of wall would be left beyond the core: the hole goes out to the face instead.
  const M = { ...yard(), boxes: [{ kind: 'post', tag: 'wall', minX: -5, maxX: 5, minY: 0, maxY: 4, minZ: -3.45, maxZ: -2.4 }] };
  assert.equal(carve(M, 0, .1, -2.3, 5, 'frag')[0].hole[2], -3.45);
  for (const b of M.boxes) for (const [a, c] of [['minX', 'maxX'], ['minY', 'maxY'], ['minZ', 'maxZ']]) assert.ok(b[c] - b[a] >= BREACH.sliver);
});

test('Nu Apple: the barriers and launch decks never break, the outer wall only takes a recess, no hole opens beside a barrier', () => {
  const L = mapLayout('nuapple'); assert.equal(L.breakable, true);
  const keep = L.boxes.filter(b => !breakable(b)).map(b => ({ ...b }));
  assert.deepEqual([...new Set(keep.map(b => b.tag))].sort(), ['barrier', 'roofdeck']);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) carve(L, r() * 56 - 28, r() * 5, r() * 36 - 18, 7, r() < .5 ? 'rocket' : 'frag');
  for (const k of keep) assert.ok(L.boxes.some(b => b.tag === k.tag && b.minX === k.minX && b.maxX === k.maxX && b.minZ === k.minZ && b.maxZ === k.maxZ && b.maxY === k.maxY));
  assert.ok(L.breach.holes <= BREACH.max);
  // Still closed all round: a ray out from anywhere inside meets something before the world's edge is a metre behind it.
  for (let i = 0; i < 300; i++) { const x = r() * 50 - 25, z = r() * 30 - 15, a = r() * 6.283, t = rayBoxes(L.boxes, x, 1 + r() * 4, z, Math.sin(a), 0, Math.cos(a), 200).t, px = x + Math.sin(a) * t, pz = z + Math.cos(a) * t; assert.ok(Math.abs(px) <= 27.61 && Math.abs(pz) <= 17.61, `a way out at ${px}, ${pz}`); }
  // Round each barrier's ends the wall stands as built at body height.
  for (const g of L.barriers) for (const z of [g.minZ - .5, g.maxZ + .5]) for (const dx of [.2, 1]) for (const y of [.1, .7, 1.3, 1.9]) { const x = g.minX + .15 + g.side * dx; assert.ok(L.boxes.some(b => b.kind === 'wall' && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && (b.minY || 0) <= y && b.maxY >= y), 'a hole beside a barrier'); }
  for (const a of L.boxes) assert.ok(vol(a) > 0);
});

test('the walking grid made again round a blast is the grid made from scratch', () => {
  const L = mapLayout('nuapple'), nav = navGrid(L.boxes);
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const way = n => { const out = []; let q = 11; const u = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) out.push(n.path(u() * 50 - 25, u() * 30 - 15, u() * 50 - 25, u() * 30 - 15, u() < .3 ? 3 : 0, u() < .3 ? 3 : 0)); return JSON.stringify(out); };
  const before = way(nav);
  for (const [x, y, z, kind] of [[-12.6, .1, -5.5, 'rocket'], [-8, 3.1, 11, 'frag'], [-7, .1, -14.3, 'frag'], [9.4, .1, 4.5, 'rocket'], [0, .1, 12.9, 'frag']]) {
    const cut = carve(L, x, y, z, 6, kind); assert.ok(cut.length, `nothing broke at ${x}, ${z}`);
    nav.rebuild(rects(cut));
    const fresh = navGrid(L.boxes);
    assert.equal(nav.nodes, fresh.nodes); assert.deepEqual(nav.perches, fresh.perches); assert.equal(way(nav), way(fresh));
  }
  assert.notEqual(way(nav), before);
  // A hole in the walkway's deck: nothing to stand on there, and a drop to the street.
  assert.equal(floorAt(L.boxes, -8, 11, 3.2), 0); assert.ok(!nav.free(-8, 11, 3));
});

function match(map = 'nuapple') {
  const L = mapLayout(map), nav = navGrid(L.boxes), hooks = createHooks(), seen = [];
  hooks.on('breach', (list, x, y, z, kind) => seen.push({ list, x, y, z, kind }));
  const sim = createSim({ L, nav, hooks, holds: findHolds(L, nav), settings: { difficulty: 'normal', flag: true, size: 2 }, seed: 5 });
  return { L, nav, hooks, sim, game: sim.game, seen };
}

test('what a blast breaks stays broken next round and is whole again in a new match', () => {
  const { L, nav, sim, game, seen } = match();
  const whole = key(L), count = L.boxes.length;
  sim.newMatch({ size: 2, humans: [], seed: 5 });
  const lancer = game.pickups.find(p => p.kind !== 'frag' && p.y === 3 && p.x < 0); assert.ok(lancer, 'a gun lies on the walkway');
  sim.explode(-8, 3.1, 11, null, 100, 5, 'frag');            // the deck under it
  sim.explode(-12.6, .1, -5.5, null, 100, 7, 'rocket');      // a poster wall between two lanes
  assert.equal(seen.length, 2); assert.ok(seen[0].list.some(e => e.tag === 'walkway' && !e.whole));
  assert.equal(lancer.y, 0, 'it fell to the street');
  assert.notEqual(key(L), whole);
  assert.ok(nav.free(-8, 11, 3), 'the grid follows a few ticks on, not on the blast\'s tick');
  for (let i = 0; i < 4; i++) sim.tick();
  assert.ok(!nav.free(-8, 11, 3));
  const broken = key(L);
  sim.startRound();
  assert.equal(key(L), broken); assert.ok(!nav.free(-8, 11, 3));
  assert.equal(game.pickups.find(p => p.pad === lancer.pad).y, 0, 'the pad\'s gun lies where the deck was');
  assert.ok(rayBoxes(L.boxes, -12.6, 1, -3.5, 0, 0, -1, 3).t >= 3, 'the lane wall is still open');
  sim.newMatch({ size: 2, humans: [], seed: 6 });
  assert.equal(key(L), whole); assert.equal(L.boxes.length, count); assert.ok(nav.free(-8, 11, 3));
  assert.equal(game.pickups.find(p => p.pad === lancer.pad).y, 3);
  assert.equal(L.breach.log.length, 0);
});

test('a whole bot match on a map that breaks runs to its end', () => {
  const { L, sim, game, seen } = match();
  sim.newMatch({ size: 4, humans: [], seed: 9 });
  let lost = 0;
  for (let i = 0; i < 60 * 60 * 14 && game.phase !== 'over'; i++) { sim.tick(); if (i % 600 === 0) for (const f of game.fighters) if (f.alive && (Math.abs(f.x) > 27 || Math.abs(f.z) > 17 || f.y < -.01 || !Number.isFinite(f.x))) lost++; }
  assert.equal(game.phase, 'over'); assert.equal(lost, 0);
  assert.ok(seen.length > 0, 'no grenade broke anything in a whole match');
  assert.ok(L.boxes.length < 115 + BREACH.max * 5);
});

test('the Proving Hall and SHAKE IT UP are untouched', () => {
  for (const map of ['hall', 'shake']) {
    const { L, sim, seen } = match(map), was = map === 'hall' ? key(L) : null;
    sim.newMatch({ size: 2, humans: [], seed: 5 });
    sim.explode(-12.5, .1, 1.2, null, 100, 7, 'rocket');
    assert.equal(seen.length, 0); assert.equal(L.breach, undefined); assert.equal(carve(L, -12.5, .1, 1.2, 7, 'rocket').length, 0);
    if (was) assert.equal(key(L), was);
  }
});

test('the cuts cross the wire and make the same boxes on the other side', () => {
  const A = mapLayout('nuapple'), B = mapLayout('nuapple');
  for (const [x, y, z, kind] of [[-12.6, .1, -5.5, 'rocket'], [-8, 3.1, 11, 'frag'], [-12.3, .1, -5.2, 'frag'], [-26.9, 1, -10, 'rocket'], [3, .1, -16.9, 'rocket']]) {
    const cut = carve(A, x, y, z, 6, kind);
    const wire = JSON.parse(JSON.stringify(encodeEvent('breach', [cut, x, y, z, kind])));
    const [name, args] = decodeEvent(wire, {}); assert.equal(name, 'breach');
    assert.equal(replay(B, args[0]).length, cut.length);
  }
  assert.ok(EVENTS.breach); assert.equal(B.boxes.length, A.boxes.length);
  const near = (a, b) => Math.abs(a - b) < .006;
  A.boxes.forEach((a, i) => { const b = B.boxes[i]; for (const k of ['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ']) assert.ok(near(a[k], b[k]), `${k} of box ${i}`); });
});

test('arcade bodies: the shared controller\'s walls follow the cuts and come back', () => {
  const L = yard(), w = movementWorld(L.boxes), walls = w.walls.length;
  carve(L, 0, .1, -2.3, 5, 'frag');
  const live = w.walls.filter(v => v[2] > 0);
  assert.equal(live.length, L.boxes.length); assert.ok(w.walls.length > walls);
  assert.ok(!live.some(v => Math.abs(v[0]) < .9 && v[1] < -2 && (v[5] || 0) < 1.7), 'a wall still stands in the hole');
  carve(L, 7.5, .1, .6, 5, 'frag'); assert.equal(w.surfaces.length, 0);
  mend(L);
  assert.equal(w.walls.filter(v => v[2] > 0).length, 3); assert.equal(w.surfaces.length, 1);
});

test('what a blast leaves with nothing under it comes down too, and the other side gets the same boxes', () => {
  const L = mapLayout('nuapple'), M = mapLayout('nuapple');
  const list = carve(L, -12.1, .1, -5.5, 7, 'rocket');   // the foot of a 4 m poster screen
  assert.ok(list.some(e => !e.whole) && list.some(e => e.whole && e.tag === 'screen'), 'the top of the screen went after its foot');
  assert.ok(!L.boxes.some(b => b.tag === 'screen' && b.minX === -13 && b.minZ === -7 && b.minY > .1), 'nothing of it hangs in the air');
  for (let i = 0; i < 60; i++) carve(L, -24 + (i * 37 % 48), (i % 4) * 1.4, -15 + (i * 53 % 30), 5, i % 3 ? 'frag' : 'rocket');
  // Everything that can break stands on the ground or on something that does.
  const B = L.boxes, held = new Set(B.filter(b => (b.minY || 0) <= .02 || !breakable(b)));
  for (let grew = true; grew;) { grew = false; for (const b of B) if (!held.has(b) && [...held].some(a => Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > -.02 && Math.min(a.maxY, b.maxY) - Math.max(a.minY || 0, b.minY || 0) > -.02 && Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > -.02)) { held.add(b); grew = true; } }
  assert.equal(held.size, B.length, 'no box is left hanging');
  replay(M, L.breach.log);
  const key = b => [b.minX, b.minY || 0, b.minZ, b.maxX, b.maxY, b.maxZ].map(v => v.toFixed(3)).join();
  assert.deepEqual(M.boxes.map(key).sort(), L.boxes.map(key).sort());
});
