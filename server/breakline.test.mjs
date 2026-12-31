// node --test server/breakline.test.mjs
// The online room: the same simulation as the page, driven by messages. Time is ours (timers off, step(dt) by hand).
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createSim, blankInput } from '../breakline/sim.js';
import { mapLayout } from '../breakline/maps.js';
import { navGrid } from '../breakline/arena.js';
import { createHooks } from '../breakline/hooks.js';
import { WEAPONS } from '../breakline/rules.js';
import { packInput, applyInput } from '../breakline/net-wire.js';
import { createBreakline, loadRuntime, LIMITS, cleanLook } from './breakline.mjs';

const R = loadRuntime();

// ---------------------------------------------------------------- determinism
function play(map, seed, scripted, others = 0) {
  const L = mapLayout(map), nav = navGrid(L.boxes), hooks = createHooks();
  const sim = createSim({ L, nav, hooks, settings: { difficulty: 'normal', flag: true, recharge: false, size: 4 }, seed, makeController: () => R.make(L) });
  const h = crypto.createHash('sha256');
  for (const n of ['fire', 'hit', 'died', 'explode', 'roundEnd', 'round', 'smoke', 'flag']) hooks.on(n, (...a) => h.update(n + a.map(x => typeof x === 'object' && x ? (x.id ?? '') : typeof x === 'number' ? x.toFixed(3) : String(x)).join(',')));
  const humans = scripted ? [0, 5] : [];
  sim.newMatch({ size: 4, humans, seed });
  return { sim, g: sim.game, h, humans, hooks };
}
function drive(m, n) {
  for (const i of m.humans) { const f = m.g.fighters[i]; if (f.bot) continue; const I = f.in, t = n / 60;
    I.held = (n % 300 < 200 ? 1 : 0) | (n % 400 < 100 ? 16 : 0) | (n % 250 < 50 ? 4 : 8); I.yaw = Math.sin(t * .3 + i) * 3; I.pitch = Math.sin(t) * .2; I.fire = n % 90 < 30; if (n % 90 === 0) I.click = true; if (n % 500 === 0) I.edges |= 1; if (n % 700 === 0) I.frag = true; }
}
function digest(m) { m.h.update(JSON.stringify([m.g.score, m.g.round, m.g.fighters.map(f => [f.x.toFixed(3), f.z.toFixed(3), f.kills, f.shield.toFixed(2)])])); return m.h.digest('hex'); }
function finish(m, maxTicks = 60 * 60 * 20) { let n = 0; while (m.g.phase !== 'over' && n < maxTicks) { n++; drive(m, n); m.sim.tick(); } return { n, hash: digest(m), score: [...m.g.score], over: m.g.phase === 'over' }; }

for (const map of ['nuapple', 'hall']) {
  test(`${map}: a whole match, twice from one seed, is the same match (bots only, and with two people)`, () => {
    for (const scripted of [false, true]) {
      const a = finish(play(map, 4242, scripted)), b = finish(play(map, 4242, scripted));
      assert.ok(a.over, 'the match ends');
      assert.deepEqual(a, b);
      assert.ok(a.score[0] >= 5 || a.score[1] >= 5);
    }
    assert.notEqual(finish(play(map, 4242, false)).hash, finish(play(map, 4243, false)).hash, 'another seed is another match');
  });
}
test('two rooms stepped turn about do not touch each other (sides and everything else belong to the match)', () => {
  const solo = finish(play('nuapple', 77, true));
  const a = play('nuapple', 77, true), b = play('hall', 91, true); let n = 0;
  while ((a.g.phase !== 'over' || b.g.phase !== 'over') && n < 60 * 60 * 20) { n++; if (a.g.phase !== 'over') { drive(a, n); a.sim.tick(); } if (b.g.phase !== 'over') { drive(b, n); b.sim.tick(); } }
  assert.equal(digest(a), solo.hash);
  assert.ok(a.g.round > 4 && b.g.round > 4, 'both matches went past the side swap');
  assert.deepEqual(a.g.side, a.g.swapped ? [1, -1] : [-1, 1]);
});

// ---------------------------------------------------------------- the room
function world() {
  let t = 1e6; const out = new Map();
  const bl = createBreakline({ send(cid, p) { (out.get(cid) || out.set(cid, []).get(cid)).push(p); }, who: cid => ({ name: 'guest ' + cid }), now: () => t, timers: false });
  const client = cid => {
    const c = { cid, seq: 0, msgs: () => out.get(cid) || [], take() { const m = out.get(cid) || []; out.set(cid, []); return m; }, bytes: 0, snaps: 0,
      join(m = {}) { bl.message(cid, { a: 'join', ...m }); }, input(I) { bl.message(cid, { a: 'in', q: c.seq++, i: [packInput({ ...blankInput(), ...I })], v: 0 }); } };
    return c;
  };
  const run = (secs, each = null) => { for (let i = 0; i < secs * 60; i++) { each?.(i); t += 1000 / 60; bl.step(1 / 60); } };
  return { bl, client, run, out, time: () => t, advance: ms => { t += ms; } };
}
const parse = m => typeof m === 'string' ? JSON.parse(m) : m;
const snaps = c => c.msgs().map(parse).filter(m => m.k === 's');

test('joining makes a room, sends the roster, then snapshots 20 times a second with bots in the other seats', () => {
  const w = world(), a = w.client('a'); a.join();
  const first = parse(a.msgs()[0]); assert.equal(first.k, 'welcome'); assert.equal(first.roster.length, 8); assert.equal(first.roster[first.you][3], 'GUEST A'); assert.equal(first.roster[first.you][4], 0, 'the seat is a person now');
  w.run(2, () => a.input({}));
  const s = snaps(a); assert.ok(s.length >= 38 && s.length <= 42, `snapshots ${s.length}`);
  assert.equal(s[0].f.length, 8);
  const room = w.bl.inspect().rooms[0]; assert.equal(room.people, 1);
  assert.equal(w.bl.room('a').game.fighters.filter(f => !f.bot).length, 1);
});
test('eight people fill a room; the ninth is turned away; a code makes a private room', () => {
  const w = world(), cs = Array.from({ length: 9 }, (_, i) => w.client('p' + i));
  for (let i = 0; i < 9; i++) { cs[i].join(); w.advance(2000); }
  assert.equal(w.bl.inspect().rooms.length, 2, 'the ninth got a room of their own');
  const r = w.bl.inspect().rooms; assert.equal(r.find(x => x.people === 8) ? 1 : 0, 1);
  const sides = [0, 1].map(t => w.bl.room('p0').game.fighters.filter(f => !f.bot && f.team === t).length); assert.deepEqual(sides, [4, 4]);
  const z = w.client('z'); z.join({ code: 'ab12' }); const y = w.client('y'); w.advance(2000); y.join({ code: 'AB12' });
  assert.equal(w.bl.room('z'), w.bl.room('y')); const q = w.client('q'); w.advance(2000); q.join(); assert.notEqual(w.bl.room('q'), w.bl.room('z'), 'quick join never lands in a private room');
  const bad = w.client('bad'); w.advance(2000); bad.join({ code: 'no' }); assert.equal(parse(bad.msgs().at(-1)).k, 'full');
});
test('rooms are limited, joins are slowed, and leaving frees the seat for a bot', () => {
  const w = world();
  for (let i = 0; i < LIMITS.rooms + 2; i++) { const c = w.client('c' + i); w.advance(2000); c.join({ code: 'R' + String(i).padStart(3, '0') }); }
  assert.equal(w.bl.inspect().rooms.length, LIMITS.rooms);
  const x = w.client('x'); x.join(); x.join(); // a second join at once is refused while the first stands
  w.bl.leave('c0'); assert.equal(w.bl.room('c0'), null);
  const room = w.bl.room('c1'); assert.equal(room.game.fighters.filter(f => !f.bot).length, 1);
});
test('leave, rejoin, and bots take over the seat and play on', () => {
  const w = world(), a = w.client('a'), b = w.client('b'); a.join({ code: 'TEST' }); w.advance(2000); b.join({ code: 'TEST' });
  const room = w.bl.room('a'); w.run(8, () => { a.input({}); b.input({}); });
  const idx = w.bl.seat('b').idx; assert.equal(room.game.fighters[idx].bot, false);
  w.bl.leave('b'); assert.equal(room.game.fighters[idx].bot, true); assert.ok(room.game.fighters[idx].brain);
  w.run(2, () => a.input({})); assert.ok(room.game.fighters[idx].alive || room.game.round >= 1);
  w.advance(2000); const b2 = w.client('b2'); b2.join({ code: 'TEST' }); assert.equal(w.bl.room('b2'), room); assert.equal(room.game.fighters.filter(f => !f.bot).length, 2);
});
test('a person is idle after 25 seconds of silence and the room goes when the last person has gone', () => {
  const w = world(), a = w.client('a'); a.join(); w.run(1, () => a.input({}));
  w.advance(26000); w.run(.1); assert.equal(w.bl.room('a'), null); w.advance(8000); w.run(.1); assert.equal(w.bl.inspect().rooms.length, 0);
});

// ---------------------------------------------------------------- cheating
function live(w, a) { w.run(6, () => a.input({})); const f = w.bl.room(a.cid).game.fighters[w.bl.seat(a.cid).idx]; assert.equal(w.bl.room(a.cid).game.phase, 'live'); return f; }
test('speed: holding every key cannot outrun the movement the page has', () => {
  const w = world(), a = w.client('a'); a.join(); const f = live(w, a);
  w.run(2, () => a.input({ held: 1 | 16, yaw: 1.57 })); const x0 = f.x, z0 = f.z;
  w.run(2, () => a.input({ held: 1 | 16 | 32, yaw: 1.57 })); const d = Math.hypot(f.x - x0, f.z - z0);
  assert.ok(d < 2 * 7.6 + .5, `ran ${d.toFixed(1)} m in 2 s`);
  // A flood of inputs in one message cannot be more than the six it is allowed to hold, and queues are capped.
  const before = w.bl.room('a').game.fighters[w.bl.seat('a').idx].x;
  for (let k = 0; k < 40; k++) w.bl.message('a', { a: 'in', q: a.seq, i: Array.from({ length: 6 }, () => packInput({ ...blankInput(), held: 1 | 16, yaw: 1.57 })), v: 0 }), a.seq += 6;
  w.run(.0166 * 3); const moved = Math.hypot(f.x - before, 0); assert.ok(moved < 1.5, `three ticks moved ${moved.toFixed(2)}`);
});
test('fire rate and ammo belong to the server', () => {
  const w = world(), a = w.client('a'); a.join(); const f = live(w, a), room = w.bl.room('a'); let shots = 0; room.hooks.on('fire', ff => { if (ff === f) shots++; });
  const mag = f.weapons[f.slot].mag, W = WEAPONS[f.weapons[f.slot].kind]; shots = 0;
  w.run(3, () => a.input({ fire: true, click: true }));
  const maxShots = Math.ceil(3 / W.rate) + 2; assert.ok(shots <= maxShots + (W.mag), `${shots} shots`);
  assert.ok(f.weapons[f.slot].mag >= 0 && f.weapons[f.slot].mag <= W.mag);
  assert.ok(mag - f.weapons[f.slot].mag <= shots);
  // The page claims everything at once: grenades beyond the stock are not thrown.
  const n = f.frags; w.run(2, () => a.input({ frag: true })); assert.ok(f.frags >= 0 && n - f.frags <= n);
});
test('aim that is not a number, a string, too big or a wrong shape is refused and never reaches the fighter', () => {
  const w = world(), a = w.client('a'); a.join(); const f = live(w, a);
  const send = i => w.bl.message('a', { a: 'in', q: a.seq++, i: [i], v: 0 });
  const yaw0 = f.yaw;
  for (const bad of [[1, 0, NaN, 0], [1, 0, Infinity, 0], [1, 0, 'x', 0], [1, 0, 1e9, 0], [1, 0, 0, 9999], [200, 0, 0, 0], [1, 99999, 0, 0], [1, 0, 0], [1.5, 0, 0, 0], null, 'x', {}, [[]]]) send(bad);
  w.bl.message('a', { a: 'in', q: -1, i: [[0, 0, 0, 0]] }); w.bl.message('a', { a: 'in', q: 0, i: [] }); w.bl.message('a', { a: 'in', q: 0, i: Array.from({ length: 7 }, () => [0, 0, 0, 0]) });
  w.bl.message('a', { a: 'in', q: 0, i: [[0, 0, 0, 0]], r: [NaN, 0, 0], v: -4 }); w.bl.message('a', { a: 'x' }); w.bl.message('a', null); w.bl.message('a', 'x'); w.bl.message('a', { a: 7 });
  w.run(1, () => a.input({ yaw: 1 })); assert.ok(Number.isFinite(f.yaw) && Number.isFinite(f.x) && Number.isFinite(f.z)); assert.notEqual(f.yaw, NaN);
  assert.ok(w.bl.seat('a'), 'a few bad messages do not cost the seat');
});
test('floods: past the rate a person is ignored and in the end dropped; nothing is queued beyond the limit', () => {
  const w = world(), a = w.client('a'); a.join(); live(w, a);
  for (let k = 0; k < 3000; k++) w.bl.message('a', { a: 'in', q: 1e6 + k, i: [[0, 0, 0, 0]] });
  assert.equal(w.bl.seat('a'), null, 'dropped');
  const b = world(), c = b.client('c'); c.join(); live(b, c);
  for (let k = 0; k < 5000; k++) b.bl.message('c', { a: 'in', q: 1e6 + k, i: Array.from({ length: 6 }, () => [0, 0, 0, 0]), v: 0 });
  const s = b.bl.seat('c'); if (s) assert.ok(s.queue.length <= LIMITS.queue);
  for (const j of Array.from({ length: 100 }, (_, i) => 'j' + i)) { const q = b.client(j); q.join(); } assert.ok(b.bl.inspect().people <= LIMITS.people);
});
test('a person cannot reach into another seat or a room they are not in', () => {
  const w = world(), a = w.client('a'), z = w.client('z'); a.join(); w.advance(2000); z.join({ code: 'ZZZZ' });
  w.bl.message('z', { a: 'in', q: 0, i: [[1, 0, 0, 0]], idx: 0, room: w.bl.room('a').id });
  assert.equal(w.bl.room('z').game.fighters[w.bl.seat('a').idx].in.held, 0);
});

// ---------------------------------------------------------------- load and bandwidth
test('a full room of eight, a whole round of fighting: under 25 kB/s a person and a small slice of one core', () => {
  const w = world(), cs = Array.from({ length: 8 }, (_, i) => w.client('p' + i)); for (const c of cs) { c.join(); w.advance(1500); }
  const room = w.bl.room('p0'), bytes = new Map(cs.map(c => [c.cid, 0]));
  const sizes = []; let ticks = 0, spent = 0;
  const c0 = process.cpuUsage();   // CPU time, not wall time: a busy machine must not count against the server
  // Everyone runs about, aims at the nearest foe and fires, throws grenades now and then.
  w.run(70, i => {
    for (const [k, c] of cs.entries()) { const f = room.game.fighters[w.bl.seat(c.cid).idx], t = i / 60; const foe = room.game.fighters.filter(o => o.team !== f.team && o.alive).sort((p, q) => Math.hypot(p.x - f.x, p.z - f.z) - Math.hypot(q.x - f.x, q.z - f.z))[0];
      const yaw = foe ? Math.atan2(foe.x - f.x, foe.z - f.z) : t; c.input({ held: (1 | (Math.sin(t + k) > 0 ? 4 : 8)) | (i % 240 < 60 ? 16 : 0), yaw: Math.max(-6, Math.min(6, yaw)), pitch: 0, fire: !!foe && i % 100 < 50, click: i % 100 === 0, frag: i % 700 === k * 10, aim: i % 300 < 60, swap: f.weapons[f.slot].mag + f.weapons[f.slot].reserve === 0 ? 1 - f.slot : -1 }); }   // a dry gun is put away, as a person would
    for (const c of cs) for (const m of c.take()) { const n = typeof m === 'string' ? m.length : JSON.stringify(m).length; bytes.set(c.cid, bytes.get(c.cid) + n); }
  });
  const used = process.cpuUsage(c0), ms = (used.user + used.system) / 1000;
  const perSecond = [...bytes.values()].map(b => b / 70);
  console.log(`   8 people: ${(Math.max(...perSecond) / 1000).toFixed(1)} kB/s the busiest, ${(perSecond.reduce((a, b) => a + b, 0) / perSecond.length / 1000).toFixed(1)} kB/s average; ${ms.toFixed(0)} ms of work for 70 s = ${(ms / 700).toFixed(1)}% of a core (with the test's own inputs)`);
  assert.ok(Math.max(...perSecond) < 25000, `${Math.max(...perSecond)} B/s`);
  assert.ok(ms / 70000 < .1, `${(ms / 700).toFixed(1)}% of a core`);
  assert.ok(room.game.round >= 1 && room.game.fighters.filter(f => f.kills > 0).length > 0 || room.game.score[0] + room.game.score[1] > 0, 'fighting happened');
});
test('a whole match online ends, shows the roster again for a rematch, and keeps people in their seats', () => {
  const w = world(), a = w.client('a'); a.join({ code: 'GAME' }); const room = w.bl.room('a');
  // The bots play on their own; time is run quickly with the one person standing still.
  let guard = 0; while (room.game.phase !== 'over' && guard++ < 60 * 60 * 20) { a.input({}); w.advance(1000 / 60); w.bl.step(1 / 60); }
  assert.equal(room.game.phase, 'over'); const matches = room.matches;
  // Like the page, the client numbers its inputs from 0 again once it hears of the new match.
  let renumbered = false; w.run(13, () => { if (!renumbered && room.matches > matches) { renumbered = true; a.seq = 0; } a.input({}); });
  assert.equal(room.matches, matches + 1); assert.equal(room.game.fighters.filter(f => !f.bot).length, 1); assert.ok(room.game.round >= 1);
  const welcomes = a.msgs().map(parse).filter(m => m.k === 'welcome'); assert.ok(welcomes.length >= 2);
  // Those inputs are taken, not passed over as old ones (the count of the last match used to stay).
  { const ack = w.bl.seat('a').ack; assert.ok(ack >= a.seq - 3 && ack < 60 * 14, `inputs of the new match taken: up to ${ack} of ${a.seq}`); }
});

// ---------------------------------------------------------------- prediction
test('a page that runs its own movement ahead (predictTick) lands where the server does when the inputs arrive in order', () => {
  const w = world(), a = w.client('a'); a.join(); const f = live(w, a), room = w.bl.room('a'), idx = w.bl.seat('a').idx;
  w.run(2, () => a.input({}));   // past the launch, onto the floor
  // The page's own copy: a sim of its own, its controller put where the server holds this one.
  const L = room.L, hooks = createHooks(), cs = createSim({ L, nav: room.nav, hooks, settings: { difficulty: 'normal', flag: true, recharge: false, size: 4 }, seed: 1, makeController: () => R.make(L) });
  cs.newMatch({ size: 4, humans: [idx], seed: 1 }); const me = cs.game.fighters[idx]; me.ctl.restoreState(f.ctl.captureState()); me.weapons = structuredClone(f.weapons); me.slot = f.slot; me.k = cs.blankKit(); cs.game.phase = 'live'; me.alive = true;
  let worst = 0;
  for (let n = 0; n < 60 * 12; n++) {
    const t = n / 60, I = { held: (n % 300 < 220 ? 1 : 0) | (n % 400 < 120 ? 16 : 0) | (n % 250 < 60 ? 4 : n % 250 < 120 ? 8 : 0) | (n % 170 === 0 ? 32 : 0), yaw: Math.sin(t * .4) * 3, pitch: Math.sin(t) * .2, edges: n % 170 === 0 ? 1 : 0, thrust: n % 200 === 100 };
    const packed = packInput({ ...blankInput(), ...I });
    Object.assign(me.in, blankInput()); applyInput(me.in, packed); cs.predictTick(me);
    a.input(I); w.run(1 / 60);
    const e = Math.hypot(me.x - f.x, me.z - f.z, me.y - f.y); if (n > 5) worst = Math.max(worst, e);
  }
  assert.ok(worst < .06, `the page's run and the server's differed by ${worst.toFixed(3)} m at worst`);
});

// A busy machine: the page stalls and then runs several ticks at once, its messages arrive in bunches, and the server's own
// timer fires late and then catches up. Every input must still be one step on the server, as it was on the page, so the
// server stands exactly where the page stood after the same input, and no correction is ever needed.
test('uneven inputs and late server ticks (a busy machine): the server runs each input as the page did, no corrections', () => {
  const w = world(), a = w.client('a'); a.join(); const f = live(w, a), room = w.bl.room('a'), s = w.bl.seat('a'), idx = s.idx;
  w.run(2, () => a.input({}));
  const L = room.L, cs = createSim({ L, nav: room.nav, hooks: createHooks(), settings: { difficulty: 'normal', flag: true, recharge: false, size: 4 }, seed: 1, makeController: () => R.make(L) });
  cs.newMatch({ size: 4, humans: [idx], seed: 1 }); const me = cs.game.fighters[idx]; me.ctl.restoreState(f.ctl.captureState()); me.weapons = structuredClone(f.weapons); me.slot = f.slot; me.k = cs.blankKit(); cs.game.phase = 'live'; me.alive = true;
  let rnd = 12345; const rand = () => ((rnd = (rnd * 1103515245 + 12345) >>> 0) / 4294967296);
  const where = new Map(), outbox = []; let seq = a.seq, worst = 0, checked = 0, page = 0, corrections = 0;
  let fix = 0; for (const m of a.take().map(parse)) if (m.k === 's' && m.y?.c) fix = m.y.k;   // the page echoes the last correction it took
  let pageAcc = 0, serverAcc = 0, hold = 0;
  for (let frame = 0; frame < 60 * 10; frame++) {
    // One real 60th of a second goes by. The page: now and then a frame stalls, and the next catches up (up to six ticks).
    pageAcc += 1 / 60; serverAcc += 1 / 60;
    const ticks = rand() < .12 ? 0 : Math.min(6, Math.floor(pageAcc * 60 + 1e-6)); pageAcc -= ticks / 60;
    for (let k = 0; k < ticks; k++, page++) {
      const n = page, t = n / 60, I = { held: (n % 300 < 220 ? 1 : 0) | (n % 400 < 120 ? 16 : 0) | (n % 250 < 60 ? 4 : n % 250 < 120 ? 8 : 0), yaw: Math.sin(t * .4) * 3, pitch: Math.sin(t) * .2, edges: n % 170 === 0 ? 1 : 0, thrust: n % 200 === 100 };
      const packed = packInput({ ...blankInput(), ...I });
      Object.assign(me.in, blankInput()); applyInput(me.in, packed); cs.predictTick(me);
      where.set(seq, [me.x, me.y, me.z]);
      outbox.push({ a: 'in', q: seq, i: [packed], v: 0, r: [Math.round(me.x * 100), Math.round(me.y * 100), Math.round(me.z * 100)], k: fix }); seq++;
    }
    // The network: messages held back and then let through in a bunch.
    if (rand() < .7) while (outbox.length) w.bl.message('a', outbox.shift());
    // The server: its timer late now and then, and then two or three ticks at once; twice a stall of 0.4 s.
    if (frame === 200 || frame === 420) hold = 24;
    w.advance(1000 / 60); if (hold > 0) hold--; else if (rand() > .15) { w.bl.step(serverAcc); serverAcc = 0; }
    const p = where.get(s.ack); if (p && s.ack >= a.seq + 2) { worst = Math.max(worst, Math.hypot(p[0] - f.x, p[1] - f.y, p[2] - f.z)); checked++; }
    for (const m of a.take().map(parse)) if (m.k === 's' && m.y?.c) { corrections++; fix = m.y.k; }
    if (f.launch || !f.alive || room.game.phase !== 'live') break;
  }
  assert.ok(checked > 200 && s.checks > 100, `compared ${checked} times here, ${s.checks} on the server`);
  assert.ok(worst < .01, `the server and the page parted by ${worst.toFixed(3)} m`);
  assert.equal(corrections, 0, 'no corrections were needed');
});

test('a look record is only looks: numbers and words, bounded, never anything else', () => {
  assert.deepEqual(cleanLook({ preset: 'v2' }), { preset: 'v2' });
  assert.deepEqual(cleanLook({ height: .55, hair: 'afro01', skin: 'young_african_male' }), { height: .55, hair: 'afro01', skin: 'young_african_male' });
  assert.equal(cleanLook('x'), null); assert.equal(cleanLook([1, 2]), null); assert.equal(cleanLook(null), null);
  const big = cleanLook({ height: 1e9, hair: 'a'.repeat(200), 'bad key!': 1, nested: { a: 1 } });
  assert.ok(big === null || (big.height <= 10 && !('hair' in big) && !('bad key!' in big) && !('nested' in big)));
  assert.ok(JSON.stringify(cleanLook(Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['k' + i, i])))  ?? {}).length < 2000);
});
