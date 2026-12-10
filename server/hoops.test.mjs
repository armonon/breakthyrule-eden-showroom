// node --test server/hoops.test.mjs — the pickup game's rules, ball and bots, and the online rooms around them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoops} from './hoops.mjs';
const S = globalThis.HoopsSim, {HOOP, COURT, STEP} = S;
const bots = (size, seed, levels = ['regular', 'regular']) => S.create({size, seed, players: [0, 1].flatMap(t => Array.from({length: size}, () => ({team: t, level: levels[t]})))});
function play(g, seconds = 900, each = () => {}) { for (let i = 0; i < seconds * 60 && g.state.phase !== 'over'; i++) { g.step(); each(g, g.events.splice(0)); } return g; }
const until = (g, f, seconds = 20) => { for (let i = 0; i < seconds * 60; i++) { if (f(g)) return true; g.step(); } return false; };

test('a game between bots ends at eleven, every point comes from a made shot', () => {
  for (const size of [2, 3]) for (let seed = 1; seed <= 6; seed++) {
    const sum = [0, 0]; const g = play(bots(size, seed * 13), 900, (g, ev) => { for (const e of ev) if (e.e === 'score') sum[e.team] += e.pts; for (const p of g.players) assert.ok(Number.isFinite(p.x + p.y + p.z + p.yaw)); });
    assert.equal(g.state.phase, 'over'); assert.deepEqual(sum, g.state.score); assert.ok(Math.max(...g.state.score) >= 11 && Math.max(...g.state.score) <= 12); assert.equal(g.state.winner, g.state.score[0] > g.state.score[1] ? 0 : 1);
    for (const t of [0, 1]) assert.equal(g.players.filter(p => p.team === t).reduce((a, p) => a + p.stats.pts, 0), g.state.score[t]);
  }
});
test('the same seed plays the same game', () => {
  const a = play(bots(3, 77)), b = play(bots(3, 77)); assert.deepEqual(a.state, b.state); assert.deepEqual(a.players.map(p => p.stats), b.players.map(p => p.stats));
});
test('better bots win more often, and games look like basketball', () => {
  let wins = 0, shots = 0, made = 0, out = 0; const n = 24;
  for (let i = 0; i < n; i++) { const g = play(bots(2, 500 + i * 7, ['legend', 'rookie']), 900, (g, ev) => { for (const e of ev) if (e.e === 'whistle' && e.why === 'out') out++; }); if (g.state.winner === 0) wins++; for (const p of g.players) { shots += p.stats.fga; made += p.stats.fg; } }
  assert.ok(wins >= n * .65, `legend bots won ${wins} of ${n}`); assert.ok(made / shots > .3 && made / shots < .62, `shooting ${(made / shots).toFixed(2)}`); assert.ok(out / n < 3, `${out / n} out of bounds a game`);
});
test('the arc separates ones from twos', () => {
  assert.equal(S.isTwo(0, HOOP.z - COURT.arc - .05), true); assert.equal(S.isTwo(0, HOOP.z - COURT.arc + .05), false);
  assert.equal(S.isTwo(COURT.corner + .05, -.5), true); assert.equal(S.isTwo(COURT.corner - .05, -.5), false);
});
// One person with the ball, nobody near.
function alone(seed, x, z) {
  const g = S.create({size: 2, seed, first: 0, players: [{id: 'me', team: 0, human: true}, {team: 0}, {team: 1}, {team: 1}]});
  assert.ok(until(g, () => g.state.phase === 'live' && g.ball.owner === 'me')); const m = g.byId('me'); m.act = null; Object.assign(m, {x, z, vx: 0, vz: 0}); for (const p of g.players) if (p !== m) Object.assign(p, {x: -7, z: -12.5, vx: 0, vz: 0, act: {k: 'fall', t: 0, d: 9, dx: 0, dz: 0}}); return g;
}
function shoot(g, hold) { g.events.length = 0; g.input('me', {shoot: true}); for (let i = 0; i < Math.round(hold * 60); i++) g.step(); g.input('me', {shoot: false}); const seen = []; for (let i = 0; i < 200; i++) { g.step(); seen.push(...g.events.splice(0)); } return seen; }
test('a release inside the window always drops; a bad one rarely does', () => {
  let sweet = 0, late = 0;
  for (let i = 0; i < 30; i++) {
    const good = shoot(alone(i + 1, 0, -9), S.RELEASE.jumper); if (good.some(e => e.e === 'score' && e.pts === 2)) sweet++; assert.equal(good.find(e => e.e === 'shot').tag, 'sweet');
    if (shoot(alone(i + 1, 0, -9), .78).some(e => e.e === 'score')) late++;
  }
  assert.equal(sweet, 30); assert.ok(late <= 8, `${late} of 30 late shots fell`);
});
test('a quick tap is a fake: the ball stays in hand', () => { const g = alone(3, 0, -6), seen = shoot(g, .08); assert.ok(seen.some(e => e.e === 'pump')); assert.ok(!seen.some(e => e.e === 'shot')); assert.equal(g.ball.owner, 'me'); });
test('stepping over the line gives the ball away', () => { const g = alone(4, 6.6, -6); g.input('me', {mx: 1, turbo: true}); const seen = []; for (let i = 0; i < 90; i++) { g.step(); seen.push(...g.events.splice(0)); } assert.ok(seen.some(e => e.e === 'whistle' && e.why === 'out' && e.team === 1)); });
test('a steal has to be taken back before it counts', () => { const g = alone(5, 0, -5); g.state.cleared = false; const seen = shoot(g, .5); assert.ok(seen.some(e => e.e === 'clear-first')); assert.ok(!seen.some(e => e.e === 'shot')); });

function host() { const out = new Map(); let t = 1e6; const h = createHoops({send: (id, m) => { if (!out.has(id)) out.set(id, []); out.get(id).push(structuredClone(m)); }, who: id => ({name: id, character: {version: 1}}), now: () => t, timers: false}); return {h, out, run(s) { for (let i = 0; i < s * 60; i++) { t += 1000 / 60; h.step(STEP); } }}; }
test('people share a room, on opposite sides, and leavers become bots', () => {
  const {h, out, run} = host(); h.message('ann', {a: 'join', size: 2, style: 'slasher'}); h.message('bo', {a: 'join', size: 2, style: 'nonsense'});
  const card = out.get('bo').find(m => m.k === 'room'), mine = card.roster.find(p => p.id === card.you); assert.equal(h.inspect().rooms.length, 1); assert.equal(h.inspect().rooms[0].people, 2); assert.equal(mine.name, 'bo');
  assert.notEqual(mine.team, card.roster.find(p => p.name === 'ann').team); run(3); const snaps = out.get('ann').filter(m => m.k === 's'); assert.ok(snaps.length > 80 && snaps.length < 95); assert.ok(JSON.stringify(snaps.at(-1)).length < 1500);
  h.leave('bo'); assert.equal(h.inspect().rooms[0].people, 1); h.leave('ann'); assert.equal(h.inspect().rooms.length, 0);
});
test('what a page sends cannot break or cheat the game', () => {
  const {h, run} = host(); h.message('x', {a: 'in', x: 1}); h.message('ann', {a: 'join', size: 99});
  for (const m of [{a: 'in', x: 1e9, z: NaN, f: 'q'}, {a: 'in', x: {}, z: []}, {a: 'k', k: 'score'}, {a: 'k', k: '__proto__'}, {a: 'in', x: 'Infinity', z: -5, f: 1}, {a: 'zzz'}, {}]) h.message('ann', m);
  run(6); const g = h.room('ann').game; for (const p of g.players) { assert.ok(Number.isFinite(p.x + p.z)); assert.ok(Math.hypot(p.vx, p.vz) < 9); }
});
test('an idle person gives up the place', () => { const {h, out, run} = host(); h.message('ann', {a: 'join'}); run(80); assert.equal(h.inspect().rooms.length, 0); assert.ok(out.get('ann').some(m => m.k === 'out' && m.why === 'idle')); });
test('after a game the court deals the next one', () => { const {h, run} = host(); h.message('ann', {a: 'join'}); const room = h.room('ann'); room.game.state.score[0] = 10; let n = 0; while (room.games === 1 && n++ < 900) { h.message('ann', {a: 'in', x: n % 2 ? .3 : -.3}); run(1); } assert.equal(room.games, 2); });
