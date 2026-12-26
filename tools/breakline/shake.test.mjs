// SHAKE IT UP in Node: the plan, the ways up and down, what breaks and how hard, what falls, and whole bot matches.
//   node --test tools/breakline/shake.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLayout, MAPS } from '../../breakline/maps.js';
import { navGrid, rayBoxes, floorAt } from '../../breakline/arena.js';
import { createSim, findHolds } from '../../breakline/sim.js';
import { createHooks } from '../../breakline/hooks.js';
import { WEAPONS } from '../../breakline/rules.js';
import { loadRuntime } from '../../server/breakline.mjs';
import { NX, NZ, MAT } from '../../breakline/shake-world.js';
import { smashOf } from '../../breakline/shake-sim.js';

function match({ seed = 5, size = 4, human } = {}) {
  const L = mapLayout('shake'), nav = navGrid(L.boxes), holds = findHolds(L, nav), hooks = createHooks(), game = { phase: 'menu', me: null };
  const sim = createSim({ game, L, nav, holds, hooks, settings: { size, difficulty: 'normal' }, seed, quiet: () => false, makeController: human?.(L) });
  return { L, W: L.boxes.world, nav, holds, hooks, game, sim };
}

test('the plan is the same from both sides', () => {
  const { world: W } = mapLayout('shake'); let odd = 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) for (let k = 0; k < W.NY; k++) if (W.mat[W.at(i, j, k)] !== W.mat[W.at(NX - 1 - i, NZ - 1 - j, k)]) odd++;
  assert.equal(odd, 0);
});

test('nothing falls down by itself', () => {
  const { world: W } = mapLayout('shake'), groups = W.settle(); assert.equal(groups.length, 0); assert.equal(W.broken.length, 0);
});

test('every pickup, landing and hold can be stood on; every storey can be reached by foot', () => {
  const { L, nav, holds } = match();
  for (const p of L.pickups) assert.ok(nav.free(p.x, p.z, p.y), `${p.kind} ${p.x},${p.y},${p.z}`);
  for (const p of L.shields) assert.ok(nav.free(p.x, p.z, p.y), `shield ${p.x},${p.y},${p.z}`);
  for (const l of L.landings.flat()) assert.ok(nav.stand(l.x, l.z, l.y), `landing ${JSON.stringify(l)}`);
  for (const h of holds) for (const y of L.floors) assert.ok(h.filter(q => q[2] === y).length >= 4, 'holds on storey ' + y);
  const from = L.landings[0][0];
  for (const p of L.pickups) { const path = nav.path(from.x, from.z, p.x, p.z, 0, p.y, 30000), e = path.at(-1); assert.ok(e && Math.hypot(e[0] - p.x, e[1] - p.z) < 1 && Math.abs(e[2] - p.y) < .3, `way to ${p.kind} at ${p.x},${p.y},${p.z}: ${e}`); }
});

test('several ways up: each still works with the others gone', () => {
  const ways = { stair: [[-19, -7, -17, -14.5]], crates: [[-15.5, -11, 12, 14]], deck: [[-9, -1, 8, 12.5]] };
  for (const keep of Object.keys(ways)) {
    const { W, nav } = match();
    for (const [name, rects] of Object.entries(ways)) if (name !== keep) for (const [a, b, c, d] of rects) { W.fill(a, b, c, d, 0, 5.5, 0); W.fill(-b, -a, -d, -c, 0, 5.5, 0); }
    W.done(); const e = nav.path(-14.5, 5, -12, 2, 0, 6, 60000).at(-1); assert.ok(e && Math.abs(e[2] - 6) < .3, keep + ' ends at ' + e);
  }
  // From the emporium to the hotel: the long stair alone, or the pavilion's roof and its crate alone.
  for (const keep of ['stair', 'roof']) {
    const { W, nav } = match(), cut = keep === 'stair' ? [-18.5, -10, -13, -8] : [-15.5, -3, 14.5, 17];
    W.fill(...cut, 6, 11.5, 0); W.fill(-cut[1], -cut[0], -cut[3], -cut[2], 6, 11.5, 0); W.done(); const e = nav.path(-14.5, 2.5, -19, 3, 6, 12, 90000).at(-1); assert.ok(e && Math.abs(e[2] - 12) < .3, keep + ' ends at ' + e);
  }
  // From the hotel to the baths: the stair across the lounge alone, or room 12's trunks alone.
  for (const keep of ['stair', 'trunks']) {
    const { W, nav } = match(), cut = keep === 'stair' ? [-6.5, -2, -14, -12] : [-20, -8, 12, 14];
    W.fill(...cut, 12, 17.5, 0); W.fill(-cut[1], -cut[0], -cut[3], -cut[2], 12, 17.5, 0); W.done(); const e = nav.path(-14.5, 2.5, -15, 1, 12, 18, 90000).at(-1); assert.ok(e && Math.abs(e[2] - 18) < .3, keep + ' ends at ' + e);
  }
});

test('the baths: a pool holds its water, slows whoever wades, and runs out where it is broken', () => {
  const m = match(), { L, W, game, sim, hooks } = m; sim.newMatch({}); while (game.phase !== 'live') sim.tick(); for (const f of game.fighters) { f.alive = false; f.x = 24; } let leaks = 0; hooks.on('leak', () => leaks++);
  const secs = n => { for (let i = 0; i < n * 60; i++) { game.phase = 'live'; game.timer = 99; sim.tick(); for (const f of game.fighters) if (!f.alive) f.downFor = 0; } }, [a, b, c] = L.pools; assert.equal(L.pools.length, 4);
  secs(1); assert.equal(a.level, .75); assert.equal(leaks, 0); const cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2; assert.ok(Math.abs(game.wet(cx, 18, cz) - .75) < 1e-6); assert.equal(game.wet(cx, 12, cz), 0); assert.equal(game.wet(0, 18, 6), 0);
  W.fill(b.x0, b.x0 + .5, cz * -1 - .5, cz * -1 + .5, 18.5, 19, 0); W.rev++; secs(20); assert.ok(Math.abs(b.level - .5) < 1e-6, 'a notch in the rim lets out what stands above it: ' + b.level); assert.equal(leaks, 1);
  W.blast(cx, 17.9, cz, 1.2, 900); secs(12); assert.equal(a.level, 0); assert.equal(c.level, .75); assert.ok(a.leaks.length > 0 && leaks === 2); assert.equal(game.wet(cx, 18, cz), 0);
  sim.newMatch({}); assert.equal(a.level, .75);
});

test('footing: water, stairs and a hard landing all cost pace, and it comes back', () => {
  const { make } = loadRuntime(), m = match({ human: L => { const c = make(L); return () => c; } }), { L, game, sim } = m; sim.newMatch({}); while (game.phase !== 'live' || game.me.launch) sim.tick();
  const f = game.me; for (const o of game.fighters) if (o !== f) { o.alive = false; o.x = 24; }
  const run = (x, y, z, yaw, secs, held = 1) => { f.ctl.reset({ x, y, z, yaw, pitch: 0 }); Object.assign(f, { x, y, z, alive: true, health: 100, foot: null, pace: undefined }); f.in.yaw = yaw; f.in.held = held; for (let i = 0; i < secs * 60; i++) { game.phase = 'live'; game.timer = 99; for (const o of game.fighters) if (!o.alive) o.downFor = 0; sim.tick(); } f.in.held = 0; return Math.hypot(f.vx, f.vz); };
  const p = L.pools[0], flat = run(-12, 0, 2, Math.PI / 2, 1), wade = run(p.x0 + 2.5, 18, (p.z0 + p.z1) / 2 + 1.6, Math.PI / 2, 1), stair = run(-20.5, 0, -15.8, Math.PI / 2, 1.4);
  assert.ok(flat > 3.6 && flat < 4.4, 'flat ' + flat); assert.ok(wade < flat * .72, `wading ${wade} against ${flat}`); assert.ok(stair < flat * .92 && stair > flat * .6, `stair ${stair}`);
  run(-12, 3.4, 2.5, 0, .72, 0); assert.ok(f.y < .05, 'down ' + f.y); assert.ok(f.pace < .8, 'heavy legs ' + f.pace); run(f.x, 0, f.z, 0, 1.5, 0); assert.ok(f.pace > .85);
});

test('how much a floor takes: many bullets, a few shells, one blow', () => {
  const shots = (kind) => { const { world: W, boxes } = mapLayout('shake'), K = WEAPONS[kind]; let n = 0;
    for (; n < 400; n++) { const r = rayBoxes(boxes, -11.8, 7.6, -3.3, 0, -1, 0); if (floorAt(boxes, -11.8, -3.3, 6) < 5) break; for (let p = 0; p < (K.pellets || 1); p++) W.hurt(r.box.cell, K.dmg * smashOf(K), K.pellets ? .5 : .32); }
    return n; };
  const rifle = shots('stinger'), pump = shots('breach'); assert.ok(rifle >= 12 && rifle <= 60, 'rifle ' + rifle); assert.ok(pump >= 1 && pump <= 4 && pump * 5 < rifle, 'shotgun ' + pump);
});

test('with its piers shot out the floor comes down and leaves rubble', () => {
  const { L, W, hooks, sim, game } = match(); sim.newMatch({}); while (game.phase !== 'live') sim.tick(); let fell = 0, landed = 0; hooks.on('falling', g => fell += g.size); hooks.on('landed', () => landed++);
  for (const [x, z] of [[-3.5, -3.5], [-9.5, -3.5], [-3.5, -10.5], [-9.5, -10.5], [-16, -3.5], [-16, -10.5]]) W.fill(x - .5, x + .5, z - .5, z + .5, 0, 5.5, 0);
  W.fill(-12.5, -12, -15, -14.5, 0, 5.5, 0); W.unsettled = true; for (let i = 0; i < 240; i++) sim.tick();
  assert.ok(fell > 40, 'fell ' + fell); assert.ok(landed > 0); assert.ok(W.mat.includes(MAT.rubble)); void L;
});

test('a fresh building every round, and the same match from the same seed', () => {
  const run = seed => { const m = match({ seed }); m.sim.newMatch({}); for (let i = 0; i < 60 * 60; i++) m.sim.tick(); return m; };
  const a = run(9), b = run(9);
  assert.deepEqual(a.game.fighters.map(f => [f.x, f.y, f.z, f.health]), b.game.fighters.map(f => [f.x, f.y, f.z, f.health]));
  const before = mapLayout('shake').world.mat; a.W.reset(); assert.deepEqual(Buffer.from(a.W.mat), Buffer.from(before));
});

test('sixteen play it, everybody for themselves: the match ends, all four storeys are used, whoever falls comes back', () => {
  let deaths = 0, backs = 0; const on = [0, 0, 0, 0]; let changes = 0, broke = 0, quakes = 0; const kinds = {};
  for (const seed of [1, 2]) {
    const m = match({ seed }), last = new Map(); m.sim.newMatch({ autoplay: true }); m.game.botSeat = true;
    m.hooks.on('broke', b => broke += b.length / 2); m.hooks.on('shake', k => { if (k === 'quake') quakes++; }); m.hooks.on('died', (f, by, info) => { const k = info?.weapon || info?.kind || '?'; kinds[k] = (kinds[k] || 0) + 1; deaths++; assert.ok(!by || by === f || by.team !== f.team); }); m.hooks.on('back', () => backs++);
    assert.equal(m.game.fighters.length, 16); assert.equal(new Set(m.game.fighters.map(f => f.name)).size, 16); assert.equal(new Set(m.game.fighters.map(f => f.team)).size, 16);
   
    for (let i = 0; i < 60 * 1500 && m.game.phase !== 'over'; i++) {
      m.sim.tick();
      if (i % 30 === 0 && m.game.phase === 'live') for (const f of m.game.fighters) if (f.alive) { assert.ok(f.shield >= 0 && f.shield <= 50); assert.ok(Number.isFinite(f.x + f.y + f.z)); const s = Math.max(0, Math.min(3, (f.y + 1) / 6 | 0)); on[s]++; if (last.has(f.id) && last.get(f.id) !== s) changes++; last.set(f.id, s); }
    }
    assert.equal(m.game.phase, 'over', 'seed ' + seed + ' ends'); const top = m.game.ranking(); assert.ok(top[0].kills >= top[1].kills && top[0].kills > 5); assert.ok(m.game.pickups.length < 60, 'guns on the floor ' + m.game.pickups.length);
  }
  console.log({ on, changes, deaths, backs, broke, quakes, kinds });
  assert.ok(deaths > 100 && backs > deaths - 40, `deaths ${deaths} back ${backs}`);
  const all = on.reduce((a, b) => a + b); for (const n of on) assert.ok(n > all * .12, 'storeys ' + on); assert.ok(changes > 40, 'changed storey ' + changes);
});

test('the real movement: up the stair, up the crates, off the spring, and down through a hole', () => {
  const { make } = loadRuntime(), m = match({ human: L => { const c = make(L); return () => c; } }), { game, sim, W } = m; sim.newMatch({}); while (game.phase !== 'live' || game.me.launch) sim.tick();
  const f = game.me, keys = { w: 1, sprint: 16, jump: 32 }; for (const o of game.fighters) if (o !== f) { o.alive = false; o.x = 24; } game.timer = 999;
  const put = (x, y, z, yaw) => { f.ctl.reset({ x, y, z, yaw, pitch: 0 }); f.x = x; f.y = y; f.z = z; f.in.yaw = yaw; f.in.pitch = 0; f.alive = true; f.health = 100; };
  const hold = (secs, held, until = () => false) => { f.in.held = held; let i = 0; for (; i < secs * 60 && !until(); i++) { game.phase = 'live'; sim.tick(); } f.in.held = 0; return i / 60; };
  put(-20.5, 0, -15.8, Math.PI / 2); const climb = hold(6, keys.w | keys.sprint, () => f.y > 5.95); assert.ok(f.y > 5.9, `the stair: ${f.x} ${f.y} ${f.z}`); assert.ok(climb < 4, 'took ' + climb);
  put(-17, 0, 13, Math.PI / 2); for (let i = 0; i < 9 && f.y < 5.9; i++) { hold(.5, keys.w); f.in.edges |= 1; hold(.7, keys.w | keys.jump); } assert.ok(f.y > 5.9, `the crates: ${f.x} ${f.y} ${f.z}`);
  put(-19.25, 0, 11.4, 0); hold(3, keys.w, () => f.launch); f.in.held = 0; hold(1.5, 0); assert.ok(Math.abs(f.y - 6) < .1, `the spring: ${f.x} ${f.y} ${f.z}`);
  put(-12, 6, 2.5, 0); W.blast(-12, 5.8, 2.5, 1.6, 900); const drop = hold(2, 0, () => f.y < .05); assert.ok(f.y < .05, `the hole: ${f.x} ${f.y} ${f.z}`); assert.ok(drop < 1.3, 'fell for ' + drop); assert.equal(f.health, 100);
  const x0 = f.x, z0 = f.z; hold(.8, keys.w); assert.ok(Math.hypot(f.x - x0, f.z - z0) > 1, 'moves on after the drop');
});

test('the practice range works here too', () => {
  const m = match({ size: 4 }); m.sim.newMatch({ practice: true }); for (let i = 0; i < 60 * 20; i++) m.sim.tick();
  for (const f of m.game.fighters) if (f.alive) assert.ok([f.x, f.y, f.z].every(Number.isFinite) && f.y > -.1, `${f.name} at ${f.x} ${f.y} ${f.z}`);
});

test('what holds the building up is kept right as it breaks', () => {
  const { world: W } = mapLayout('shake'); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let q = 0; q < 40; q++) {
    for (let a = 0; a < 3; a++) W.blast(rnd() * 42 - 21, rnd() * 17, rnd() * 32 - 16, .6 + rnd() * 1.5, 60 + rnd() * 300);
    for (const g of W.settle()) W.land(g); W.settle(); const kept = W.support.sup.slice(); W.support.all();
    let odd = 0; for (let n = 0; n < W.N; n++) if (W.mat[n] && kept[n] !== W.support.sup[n]) odd++; assert.equal(odd, 0, 'after ' + q);
  }
});

test('online rooms never pick it', () => { assert.equal(MAPS.shake.solo, true); });

test('nobody starts with a shield; the pickup comes onto the map and gives one', () => {
  const { sim, game, L } = match(); sim.newMatch({ size: 4, humans: [] });
  assert.ok(game.fighters.every(f => f.shield === 0));
  for (let i = 0; i < 60 * 30 && !game.pickups.some(p => p.kind === 'shield' && p.ready); i++) sim.tick();
  assert.equal(game.pickups.filter(p => p.kind === 'shield' && p.ready).length > 0, true); assert.equal(L.shields.length, 4);
  for (let i = 0; i < 60 * 90 && !game.fighters.some(f => f.shield > 0); i++) sim.tick();
  assert.ok(game.fighters.some(f => f.shield > 0 && f.shield <= 50), 'somebody picked one up');
});
