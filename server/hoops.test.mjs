// node --test server/hoops.test.mjs — the pickup game's rules, ball and bots, and the online rooms around them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoops} from './hoops.mjs';
const S = globalThis.HoopsSim, {HOOP, COURT, STEP} = S;
const bots = (size, seed, levels = ['regular', 'regular']) => S.create({size, seed, players: [0, 1].flatMap(t => Array.from({length: size}, () => ({team: t, level: levels[t]})))});
function play(g, seconds = 900, each = () => {}) { for (let i = 0; i < seconds * 60 && g.state.phase !== 'over'; i++) { g.step(); each(g, g.events.splice(0)); } return g; }
const until = (g, f, seconds = 20) => { for (let i = 0; i < seconds * 60; i++) { if (f(g)) return true; g.step(); } return false; };

test('a game between bots ends at eleven, every point comes from a made shot (and the one for a foul on it)', () => {
  for (const size of [2, 3]) for (let seed = 1; seed <= 6; seed++) {
    const sum = [0, 0]; const g = play(bots(size, seed * 13), 900, (g, ev) => { for (const e of ev) if (e.e === 'score') sum[e.team] += e.pts + (e.plus || 0); for (const p of g.players) assert.ok(Number.isFinite(p.x + p.y + p.z + p.yaw)); });
    assert.equal(g.state.phase, 'over'); assert.deepEqual(sum, g.state.score); assert.ok(Math.max(...g.state.score) >= 11 && Math.max(...g.state.score) <= 13 /* a two with the foul: three */); assert.equal(g.state.winner, g.state.score[0] > g.state.score[1] ? 0 : 1);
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
  assert.ok(until(g, () => g.state.phase === 'live' && g.ball.owner === 'me')); const m = g.byId('me'); m.act = null; Object.assign(m, {x, z, vx: 0, vz: 0, hold: null}); /* already dribbling */ for (const p of g.players) if (p !== m) Object.assign(p, {x: -7, z: -12.5, vx: 0, vz: 0, act: {k: 'fall', t: 0, d: 9, dx: 0, dz: 0}}); return g;
}
function shoot(g, hold) { g.events.length = 0; g.input('me', {shoot: true}); for (let i = 0; i < Math.round(hold * 60); i++) g.step(); g.input('me', {shoot: false}); const seen = []; for (let i = 0; i < 200; i++) { g.step(); seen.push(...g.events.splice(0)); } return seen; }
const level = seed => { const g = alone(seed, 0, -9); g.byId('me').form = 'level'; return g; };
test('a release inside the window always drops; a bad one rarely does', () => {
  let sweet = 0, late = 0;
  for (let i = 0; i < 30; i++) {
    const good = shoot(level(i + 1), S.RELEASE.jumper); if (good.some(e => e.e === 'score' && e.pts === 2)) sweet++; assert.equal(good.find(e => e.e === 'shot').tag, 'sweet');
    if (shoot(level(i + 1), .78).some(e => e.e === 'score')) late++;
  }
  assert.equal(sweet, 30); assert.ok(late <= 8, `${late} of 30 late shots fell`);
});
test('every release style has its own right moment, and the grade says how far off you were', () => {
  for (const form of Object.keys(S.FORMS)) { const g = alone(9, 0, -7), m = g.byId('me'); m.form = form; const shot = shoot(g, S.FORMS[form].ideal).find(e => e.e === 'shot'); assert.equal(shot.tag, 'sweet', form); }
  assert.deepEqual([-.3, -.1, -.06, 0, .06, .1, .3].map(e => S.gradeOf(e, .03)), ['very-early', 'early', 'bit-early', 'sweet', 'bit-late', 'late', 'very-late']);
});
// The same shot with a man standing `gap` in front of it, hands up, jumping at `jump` seconds.
function guarded(seed, gap, hold = .56, jump = null) {
  const g = alone(seed, 0, -5.5), d = g.players.find(p => p.team === 1); g.byId('me').form = 'level'; d.human = true; Object.assign(d, {x: 0, z: -5.5 + gap, yaw: Math.PI, act: null}); g.events.length = 0;
  g.input('me', {shoot: true}); let shot = null, made = false;
  for (let i = 0; i < 200; i++) { g.input(d.id, {guard: true}); if (jump !== null && i === Math.round(jump * 60)) g.press(d.id, 'jump'); if (i === Math.round(hold * 60)) g.input('me', {shoot: false}); g.step(); for (const e of g.events.splice(0)) { if (e.e === 'shot') shot = e; if (e.e === 'score') made = true; } }
  return {shot, made};
}
test('a hand in the face shrinks the window, and a jump at it is a block or a miss', () => {
  const far = guarded(1, 2.6).shot, near = guarded(1, .8).shot; assert.ok(far.c < .05 && near.c > .4, `${far.c} ${near.c}`); assert.ok(near.win < far.win * .8);
  let open = 0, close = 0, n = 0; for (let i = 0; i < 60; i++) { if (guarded(i + 1, 2.6).made) open++; const r = guarded(i + 1, .72, .56, .2); if (r.shot) { n++; if (r.made) close++; } }
  assert.equal(open, 60); assert.ok(close / 60 < .55, `${close} of 60 fell over a jumping hand`);
});
test('tired legs, drifting feet and distance cost; hiding the meter gives a little back', () => {
  const win = (f, z = -5.5) => { const g = alone(2, 0, z), m = g.byId('me'); m.form = 'level'; f(m); g.input('me', {shoot: true}); g.step(); return m.act.win; }, base = win(() => {});
  assert.ok(win(m => { m.stam = .05; }) < base * .85); assert.ok(win(m => { m.vx = 4; }) < base * .9); assert.ok(win(() => {}, -10.5) < base * .8); assert.ok(win(m => { m.plain = true; }) > base * 1.05);
});
test('how you come into it decides the shot', () => {
  const kind = (f, input = {}, z = -5) => { const g = alone(3, 0, z), m = g.byId('me'), d = g.players.find(p => p.team === 1); f(m, d); g.input('me', {...input, shoot: true}); g.step(); return m.act?.type; };
  assert.equal(kind(() => {}), 'set'); assert.equal(kind(m => { m.vx = 3; }), 'pull'); assert.equal(kind(() => {}, {mz: -1}), 'fade'); assert.equal(kind(m => { m.recent = 'step'; m.sinceMove = .1; }), 'step');
  assert.equal(kind(m => { m.vz = 3.5; }, {mz: 1, guard: true}, -3.6), 'layup'); assert.equal(kind(m => { m.vz = 3.5; }, {mz: 1}, -3.6), 'dunk', 'a jump at the ring is a dunk, without sprinting'); assert.equal(kind((m, d) => { m.vz = 3.5; Object.assign(d, {x: 0, z: -3, act: null}); }, {mz: 1, guard: true}), 'floater');
  assert.equal(kind(m => { m.vz = 4.5; m.rate.fin = .8; }, {mz: 1, turbo: true}, -3.6), 'dunk');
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

// ---- handling the ball
// One man in front of the ball, with the velocity his weight is carrying.
function duel(k, {vx = 0, vz = 0, gap = 1.1, seed = 4, guard = false, lock = 0} = {}) {
  const g = alone(seed, 0, -7), m = g.byId('me'), d = g.players.find(p => p.team === 1); m.hand = 1; m.yaw = 0; d.human = true; d.act = null; g.events.length = 0;
  g.press('me', k); const ev = [];
  for (let i = 0; i < 30; i++) { if (i < 14 && !d.act) Object.assign(d, {x: m.x, z: m.z + gap, vx, vz, yaw: Math.PI, ...(lock ? {lock} : {})}); g.input(d.id, {guard}); g.step(); ev.push(...g.events.splice(0)); }
  return {g, m, d, ev, broke: ev.some(e => e.e === 'break')};
}
test('every dribble move starts, and only the crossing ones change hands', () => {
  for (const k of S.MOVES) { const {m, ev} = duel(k); assert.ok(ev.some(e => e.e === 'move' && e.k === k), k); assert.equal(m.hand, S.HANDLES[k].swap ? -1 : 1, k); }
});
test('a flick is read against the ball hand', () => {
  assert.equal(S.flick(1, 0), 'size'); assert.equal(S.flick(0, 1), 'hesi'); assert.equal(S.flick(0, -1), 'cross'); assert.equal(S.flick(-1, 0), 'step');
  assert.equal(S.flick(.7, .7), 'inout'); assert.equal(S.flick(.7, -.7), 'legs'); assert.equal(S.flick(-.7, -.7), 'behind');
});
test('a defender stumbles because of where his weight is, and the same way every time', () => {
  const dir = Math.sign(duel('cross').m.x), wrong = {vx: -dir * 4.2, gap: .8};
  for (let seed = 1; seed < 12; seed++) { assert.ok(!duel('cross', {seed, gap: 1.3, guard: true}).broke, 'set feet hold'); assert.ok(!duel('cross', {seed, vx: dir * 4, gap: .8}).broke, 'going the right way holds'); assert.equal(duel('cross', {seed, ...wrong}).broke, duel('cross', {seed: 1, ...wrong}).broke); }
  assert.ok(duel('cross', wrong).broke, 'running the wrong way does not hold');
});
test('a string of the same move fools less, tires you and leaves the ball out', () => {
  const g = alone(5, 0, -7), m = g.byId('me'), start = m.stam, sell = []; for (let i = 0; i < 6; i++) { g.press('me', 'cross'); g.step(); if (m.fake) sell.push(m.fake.s); for (let j = 0; j < 24; j++) g.step(); }
  assert.ok(m.heat > 3); assert.ok(m.stam < start - .25, String(m.stam)); assert.ok(sell.at(-1) < sell[0] * .5);
});
test('a move asked for a touch early comes out as the last one ends', () => {
  const g = alone(6, 0, -7), m = g.byId('me'); g.events.length = 0; g.press('me', 'cross'); for (let i = 0; i < 10; i++) g.step(); g.press('me', 'behind'); g.step(); assert.equal(m.act.k, 'cross'); for (let i = 0; i < 14; i++) g.step();
  assert.equal(m.act?.k, 'behind'); assert.equal(m.combo, 2);
});

test('two flicks in rhythm grow into a move of their own', () => {
  for (const [a, next] of Object.entries(S.CHAIN)) for (const [b, k] of Object.entries(next)) {
    const g = alone(6, 0, -7), m = g.byId('me'); g.press('me', a); g.step(); let n = 0; while (m.act && n++ < 60) g.step(); g.press('me', b); g.step(); assert.equal(m.act?.k, k, `${a}+${b}`); assert.ok(S.HANDLES[k].title); for (let i = 0; i < 60; i++) g.step(); assert.ok(Number.isFinite(m.x + g.ball.x + g.ball.y));
  }
});
test('flicks in the air turn a dunk into something else, each with more hang time, and it still goes down', () => {
  const tricks = ['legs', 'spin', 'behind'], g = alone(3, 0, -4.2), m = g.byId('me'); m.vz = 4; g.input('me', {mz: 1}); g.press('me', 'jump'); const ev = []; let top = 0, at = 0, i = 0;
  for (; i < 200 && !(i > 20 && !m.act); i++) { if (i === 14 || i === 22 || i === 30) g.press('me', tricks[(i - 14) / 8]); g.step(); const e = g.events.splice(0); ev.push(...e); if (m.y > top) { top = m.y; at = i; } if (e.some(q => q.e === 'dunk')) assert.ok(Math.abs(i - at) < 4, 'the ball goes down at the top of the jump'); }
  assert.equal(ev.filter(e => e.e === 'trick').length, 3); const d = ev.find(e => e.e === 'dunk'); assert.equal(d.style, 'round'); assert.ok(d.turn > Math.PI * 2 - .01); assert.ok(top > 1 && top < 1.5, String(top)); assert.ok(ev.some(e => e.e === 'score') || (run(g, 60).some(e => e.e === 'score')));
});
test('up tight, the feet follow the ball by themselves and the window shrinks, but ankles go sooner', () => {
  const g = alone(4, 0, -7), m = g.byId('me'), d = g.players.find(p => p.team === 1); d.human = true; d.act = null; Object.assign(d, {x: 0, z: -5.8, yaw: Math.PI});
  run(g, 50, () => { g.input('me', {mx: 1}); g.input(d.id, {turbo: true}); }); assert.ok(d.lock > .9); assert.ok(m.x > 1.5 && Math.abs(d.x - m.x) < 1.1, `${m.x} ${d.x}`);
  const tight = guardedTight(true), loose = guardedTight(false); assert.ok(tight.win < loose.win, `${tight.win} ${loose.win}`); assert.ok(tight.c > loose.c);
  let a = 0, b = 0; for (let v = -3; v <= 3; v += .5) { if (duel('cross', {vx: v, gap: 1}).broke) a++; if (duel('cross', {vx: v, gap: 1, lock: 1}).broke) b++; } assert.ok(b > a, `${b} ${a}`);
});
function guardedTight(on) { const g = alone(3, 0, -6), d = g.players.find(p => p.team === 1); d.human = true; d.act = null; Object.assign(d, {x: 0, z: -5}); run(g, 25, () => g.input(d.id, on ? {turbo: true} : {guard: true})); Object.assign(d, {x: 0, z: -5, vx: 0, vz: 0}); g.input('me', {shoot: true}); g.step(); return {win: g.byId('me').act.win, c: g.contest('me')}; }
test('a person reaching at a ball that crosses in front gets it more often than not', () => {
  let n = 0; for (let seed = 1; seed <= 60; seed++) { const g = alone(seed, 0, -7), m = g.byId('me'), d = g.players.find(p => p.team === 1); m.yaw = 0; d.human = true; d.act = null; Object.assign(d, {x: 0, z: -5.95, yaw: Math.PI}); g.press('me', 'cross'); run(g, 4); g.press(d.id, 'steal'); if (run(g, 20).some(e => e.e === 'steal' || e.e === 'poke')) n++; } assert.ok(n > 30 && n < 58, `${n} of 60`);
});

test('a stuffed ball that drops through the hoop is loose, not stuck in the net', () => {
  const g = alone(3, 0, -5); Object.assign(g.ball, {owner: null, mode: 'shot', x: 0, z: S.HOOP.z, y: S.HOOP.y + .1, vx: 0, vy: -2, vz: 0, shot: {by: 'me', team: 0, blocked: true, t: 1, flight: .1, rim: true}});
  run(g, 20); assert.notEqual(g.ball.mode, 'net'); assert.ok(until(g, () => g.ball.owner || g.state.phase !== 'live', 12));
});

// ---- feet, bodies and screens
const run = (g, n, f) => { const ev = []; for (let i = 0; i < n; i++) { f?.(i); g.step(); ev.push(...g.events.splice(0)); } return ev; };
test('speed has to be built, turned and stopped: no instant reversals', () => {
  const g = alone(7, 0, -11), m = g.byId('me'); g.input('me', {mz: 1, turbo: true}); run(g, 6); const early = m.vz; run(g, 40); const top = m.vz; assert.ok(early > 1 && early < 2.2, `${early}`); assert.ok(top > 5, `${top}`);
  g.input('me', {mz: -1, turbo: true}); let t = 0, planted = false; while (m.vz > -1 && t++ < 90) { g.step(); planted ||= m.plant > 0; } assert.ok(planted); assert.ok(t > 15 && t < 34, `${t} ticks to turn round`);
  const h = alone(7, -3, -10), q = h.byId('me'); Object.assign(q, {vz: 5.5}); h.input('me', {mx: 1, turbo: true}); run(h, 10); assert.ok(q.vz > 1 && q.vx > 1, 'a turn at a run is an arc');
});
test('triple threat, jab, jump stop: the dribble is used once', () => {
  const g = alone(8, 0, -8), m = g.byId('me'); m.hold = 'triple'; m.holdT = 0; m.pivot = {x: .15, z: -8}; run(g, 20); assert.equal(m.hold, 'triple'); assert.ok(Math.hypot(m.x, m.z + 8) < .01);
  g.press('me', 'cross'); g.step(); assert.equal(m.act.k, 'jab'); assert.ok(m.fake); run(g, 20); assert.ok(Math.hypot(m.x, m.z + 8) < .12, 'the foot comes back'); assert.equal(m.hold, 'triple');
  g.input('me', {mz: 1, turbo: true}); run(g, 25); assert.equal(m.hold, null); const z = m.z; assert.ok(z > -7.4);
  g.input('me', {mz: 1, turbo: true, guard: true}); const ev = run(g, 20); assert.ok(ev.some(e => e.e === 'picked')); assert.equal(m.hold, 'dead'); const at = {x: m.x, z: m.z};
  g.input('me', {mx: 1}); g.press('me', 'cross'); run(g, 60); assert.ok(Math.hypot(m.x - at.x, m.z - at.z) < .4, 'only a pivot is left'); assert.equal(m.act, null); g.input('me', {shoot: true}); g.step(); assert.equal(m.act.k, 'jumper');
});
test('backing a smaller defender down gains ground, and the shot out of it is a hook or a fade', () => {
  const g = alone(9, 0, -5.4), m = g.byId('me'), d = g.players.find(p => p.team === 1); d.act = null; d.human = true; Object.assign(d, {x: 0, z: -4.6}); m.rate.reb = .8; d.rate.reb = .2;
  g.input('me', {mz: 1, guard: true}); run(g, 60, () => g.input(d.id, {guard: true})); assert.ok(m.post); assert.ok(m.z > -5.1, `${m.z}`); assert.ok(Math.abs(Math.cos(m.yaw) + 1) < .1, 'back to the ring');
  g.input('me', {shoot: true}); g.step(); assert.equal(m.act.type, 'hook');
});
test('a set body stops a man who runs into it and hardly moves', () => {
  const g = alone(10, 4, -9), m = g.byId('me'), q = g.players.find(p => p.team === 0 && p !== m), d = g.players.find(p => p.team === 1); for (const p of [q, d]) { p.act = null; p.human = true; } Object.assign(q, {x: 0, z: -7}); Object.assign(d, {x: 1.6, z: -7});
  const ev = run(g, 45, () => { g.input(q.id, {guard: true}); g.input(d.id, {mx: -1}); g.input('me', {mx: -1, turbo: true}); }); assert.ok(q.set); assert.ok(Math.abs(q.x) < .25, `${q.x}`); assert.ok(d.x > q.x + .6); assert.ok(ev.some(e => e.e === 'screen' && e.id === q.id));
});
test('a called screen brings a mate to the defender, and they roll', () => {
  let set = 0, roll = 0; for (let seed = 1; seed < 9; seed++) { const g = alone(seed, 0, -9.5), m = g.byId('me'), q = g.players.find(p => p.team === 0 && p !== m), d = g.players.find(p => p.team === 1); q.act = d.act = null; Object.assign(q, {x: 4, z: -7}); Object.assign(d, {x: 0, z: -8}); d.human = true; m.hold = null;
    g.press('me', 'screen'); let was = false; run(g, 200, () => { if (q.set) { was = true; g.input('me', {mx: Math.sign(q.x - m.x) * .5, mz: 1, turbo: true}); } if (was && q.bot.cut) roll++; }); if (was) set++; }
  assert.ok(set >= 7, `${set} set`); assert.ok(roll > 0);
});
test('a man sealed behind a box-out loses the ball to the one in front', () => {
  let front = 0, n = 0; for (let seed = 1; seed < 30; seed++) { const g = alone(seed, 5, -10), m = g.byId('me'), a = g.players.find(p => p.team === 0 && p !== m), d = g.players.find(p => p.team === 1); for (const p of [a, d]) { p.act = null; p.human = true; } Object.assign(d, {x: 0, z: -3.2}); Object.assign(a, {x: 0, z: -4}); m.hold = null;
    Object.assign(g.ball, {owner: null, mode: 'loose', x: 0, y: 4.2, z: -3, vx: 0, vy: 0, vz: 0, shot: null}); run(g, 80, () => { g.input(d.id, {guard: true}); g.input(a.id, {mz: 1}); }); if (g.ball.owner) { n++; if (g.ball.owner === d.id) front++; } }
  assert.ok(n > 20 && front / n > .8, `${front} of ${n}`);
});
test('online, your own running is shown at once and matches what the server then does', () => {
  const {h, out, run: go} = host(); h.message('ann', {a: 'join', size: 2, style: 'shot'}); const room = h.room('ann'), g = room.game; for (let i = 0; i < 900 && g.state.phase !== 'live'; i++) go(1 / 60); const card = out.get('ann').find(m => m.k === 'room'), me = g.byId(card.you); assert.equal(g.state.phase, 'live');
  // Everyone else is out of the way; ten ticks (a sixth of a second) each way.
  const D = 10, up = [], down = [], log = [], guess = [], real = []; let seq = 0, snap = null, seen = out.get('ann').length; const still = [];
  const stick = t => t < 30 ? [0, 1] : t < 70 ? [1, 0] : t < 105 ? [-1, -.2] : t < 130 ? [0, 0] : [.6, .8];
  for (const p of g.players) if (p !== me) p.act = {k: 'fall', t: 0, d: 99, dx: 0, dz: 0}; Object.assign(me, {x: -3, z: -11, vx: 0, vz: 0, act: null, hold: null}); g.state.clock = 99; g.ball.owner = null; g.ball.mode = 'dead';
  for (let t = 0; t < 170; t++) {
    const [x, z] = stick(t), last = log.at(-1); if (!last || last.x !== x || last.z !== z || t - last.at > 12) { log.push({q: ++seq, at: t, x, z, f: 1}); up.push({t: t + D, m: {a: 'in', x, z, f: 1, q: seq}}); }
    while (up[0]?.t <= t) h.message('ann', up.shift().m); h.step(1 / 60 + 1e-7); g.state.clock = 99; real[t] = [me.x, me.z];
    const list = out.get('ann'); for (; seen < list.length; seen++) if (list[seen].k === 's') down.push({t: t + D, m: list[seen]}); while (down[0]?.t <= t) snap = down.shift().m;
    if (!snap?.y?.[0] || !(snap.y[2] & 1)) continue; const i = card.roster.findIndex(p => p.id === card.you), c = snap.p[i], y = snap.y; let j = log.findLastIndex(q => q.q <= y[0]); const T = log[j].at + y[1];
    const b = S.ahead({x: c[0], z: c[2], yaw: c[3], vx: c[4], vz: c[5], plant: y[5], kick: y[6]}, [1, y[3], y[4], y[2] >> 1], t - T, k => { while (j < log.length - 1 && log[j + 1].at <= T + k) j++; return log[j]; }); guess[t] = [b.x, b.z]; still[t] = [c[0], c[2]];
  }
  let worst = 0, lag = 0, n = 0; for (let t = 30; t < 155; t++) if (guess[t] && real[t + D]) { n++; worst = Math.max(worst, Math.hypot(guess[t][0] - real[t + D][0], guess[t][1] - real[t + D][1])); lag = Math.max(lag, Math.hypot(still[t][0] - real[t + D][0], still[t][1] - real[t + D][1])); }
  assert.ok(n > 80, `${n}`); assert.ok(lag > 1, `${lag}`); assert.ok(worst < .2, `${worst.toFixed(2)} m off at worst, ${lag.toFixed(2)} m without`);
});

// ---- passing and finishing off a pass
function pair(seed, q0, m0 = {x: -2, z: -8}) { const g = alone(seed, m0.x, m0.z), m = g.byId('me'), q = g.players.find(p => p.team === 0 && p !== m); q.act = null; q.rate.fin = .75; Object.assign(q, q0); g.state.clock = 18; m.hold = null; g.events.length = 0; return {g, m, q, go(n, each = () => {}) { const ev = []; for (let i = 0; i < n; i++) { each(i); g.step(); ev.push(...g.events.splice(0)); } return ev; }}; }
test('sent to the ring, a mate steps away, cuts, and a lob is caught in the air and put down: an assist', () => {
  let down = 0, offered = 0; for (let seed = 1; seed <= 12; seed++) { const {g, m, q, go} = pair(seed, {x: 3.4, z: -6.5}); g.press('me', 'cut'); let sent = false; const ev = go(260, () => { if (!sent && g.lobFor('me') === q.id) { sent = true; offered++; g.press('me', 'pass'); } });
    assert.ok(ev.some(e => e.e === 'cut' && e.id === q.id)); const s = ev.find(e => e.e === 'score'); if (s?.kind === 'oop') { down++; assert.equal(s.assist, 'me'); assert.equal(m.stats.ast, 1); assert.equal(q.stats.dunk, 1); assert.ok(S.DUNKS.includes(s.style)); } }
  assert.ok(offered >= 10, `${offered} offered`); assert.ok(down >= 9, `${down} of 12 put down`);
});
test('no lob to somebody far out, walking away, or with a man between him and the ring', () => {
  const far = pair(3, {x: 3, z: -9}); assert.equal(far.g.lobFor('me'), null);
  const away = pair(3, {x: 1, z: -5, vz: -3}); assert.equal(away.g.lobFor('me'), null);
  const open = pair(3, {x: 1.5, z: -5, vz: 4}); assert.equal(open.g.lobFor('me'), open.q.id);
  const d = open.g.players.find(p => p.team === 1); d.act = null; Object.assign(d, {x: .8, z: -3.2}); assert.equal(open.g.lobFor('me'), null);
});
test('holding the shot button while a pass is on its way goes straight up off the catch, with more room for the timing', () => {
  const {g, m, q, go} = pair(5, {x: 5, z: -7}, {x: 0, z: -9}); g.press('me', 'pass'); go(2); assert.equal(g.ball.mode, 'pass'); until(g, () => g.ball.owner === q.id, 2); q.human = true; g.press(q.id, 'pass'); go(2); assert.equal(g.ball.pass?.to, 'me'); g.input('me', {shoot: true});
  let left = false; const ev = go(60, () => { if (g.ball.mode === 'pass' && m.y > 0) left = true; }); assert.ok(!left, 'no jump before the ball is there'); const e = ev.find(e => e.e === 'gather'); assert.equal(e?.id, 'me'); assert.equal(e.type, 'catch'); assert.ok(S.TYPES.catch.win > S.TYPES.set.win);
});
test('a pass with a hand in the way is bounced: once on the floor, then to the hands', () => {
  const {g, q, go} = pair(6, {x: 0, z: -4.2}, {x: 0, z: -9}); q.human = true; const d = g.players.find(p => p.team === 1); Object.assign(d, {act: null, human: true, x: .72, z: -6.6}); g.press('me', 'pass'); let low = 9; const ev = go(60, () => { if (g.ball.mode === 'pass') low = Math.min(low, g.ball.y); });
  assert.equal(ev.find(e => e.e === 'pass').k, 'bounce'); assert.ok(low < .2); assert.ok(ev.some(e => e.e === 'catch' && e.id === q.id) || ev.some(e => e.e === 'steal'));
});
test('caught on the run, the feet do not stop', () => {
  const {g, m, q, go} = pair(8, {x: 5, z: -9}, {x: -4, z: -9}); g.press('me', 'pass'); until(g, () => g.ball.owner === q.id, 2); q.human = true; Object.assign(m, {vx: 0, vz: 4}); g.input('me', {mz: 1}); go(12); g.press(q.id, 'pass'); let slow = 9; go(50, () => { slow = Math.min(slow, Math.hypot(m.vx, m.vz)); if (g.ball.owner === 'me') assert.notEqual(m.hold, 'triple'); }); assert.ok(slow > 3, `${slow}`);
});
test('three baskets in a row off the pass and the side is in bloom, until the others answer', () => {
  const g = alone(2, 0, -6); g.state.flow[0] = 3; const wide = g.windowOf('me'); g.state.flow[0] = 0; assert.ok(wide > g.windowOf('me') * 1.1);
  let bloom = 0; for (let seed = 1; seed < 9; seed++) play(bots(3, seed * 31), 900, (g, ev) => { for (const e of ev) if (e.e === 'bloom') { bloom++; assert.equal(g.state.flow[e.team], S.FLOW); } }); assert.ok(bloom > 0);
});
test('the snapshot carries how it is thrown and finished, and who is there for a lob', () => {
  const {h, out, run} = host(); h.message('ann', {a: 'join'}); const g = h.room('ann').game; for (let i = 0; i < 900 && g.state.phase !== 'live'; i++) run(1 / 60); const me = g.byId(out.get('ann').find(m => m.k === 'room').you), q = g.players.find(p => p.team === me.team && p !== me);
  for (const p of g.players) if (p.team !== me.team) p.act = {k: 'fall', t: 0, d: 99, dx: 0, dz: 0}; Object.assign(me, {x: -2, z: -8, act: null, hold: null}); g.state.cleared = true; g.ball.owner = me.id; g.ball.mode = 'drib'; q.rate.fin = .8; Object.assign(q, {x: 1.5, z: -5, vx: 0, vz: 4, act: null}); run(1 / 30); const s = out.get('ann').at(-1); assert.equal(s.y[7], q.id); assert.equal(s.s.length, 11);
  h.message('ann', {a: 'k', k: 'pass'}); run(1 / 20); assert.equal(out.get('ann').at(-1).b[9], 'lob'); run(.7); assert.ok(out.get('ann').some(m => m.k === 's' && m.p.some(p => p[12] && p[12][0] === 'oop' && S.DUNKS.includes(p[12][7]))));
});
test('a person has a kinder perfect window than a bot: wide open against rookies, less against legends, never a needle', () => {
  const win = (level, human, gap = 9) => { const g = alone(2, 0, -5.5), m = g.byId('me'), d = g.players.find(p => p.team === 1); m.form = 'level'; m.level = S.LEVELS[level]; m.human = human; if (gap < 9) { d.act = null; d.human = true; Object.assign(d, {x: 0, z: -5.5 + gap, guard: true, hands: 1}); } return g.windowOf('me'); };
  assert.ok(win('rookie', true) > win('regular', true) && win('regular', true) > win('legend', true) && win('legend', true) > win('legend', false) * 1.4); assert.ok(win('regular', true) > .07, `${win('regular', true)}`); assert.ok(win('legend', true, .6) >= .03);
});

// ------------------------------------------------------------------ weight, contact and real blocks
test('a block is a hand on the ball: touched, it cannot go in, and nobody else is ever credited with one', () => {
  let blocks = 0, touchedIn = 0;
  for (let i = 0; i < 40; i++) {
    const g = alone(i + 1, 0, -5.5), d = g.players.find(p => p.team === 1); g.byId('me').form = 'level'; d.human = true; Object.assign(d, {x: 0, z: -4.75, yaw: Math.PI, act: null}); g.events.length = 0; g.input('me', {shoot: true});
    let touched = false;
    for (let k = 0; k < 200; k++) {
      g.input(d.id, {guard: true}); if (k === 12) g.press(d.id, 'jump'); if (k === 34) g.input('me', {shoot: false});
      const before = g.ball.mode; g.step();
      for (const e of g.events.splice(0)) { if (e.e === 'block') { blocks++; touched = true; assert.equal(e.id, d.id); assert.ok(d.paw, 'a block comes from a hand that is up'); } if (e.e === 'score' && touched) touchedIn++; }
      if (touched) assert.ok(g.ball.shot === null || g.ball.shot.blocked, before);
    }
  }
  assert.ok(blocks >= 5, `${blocks} blocks from 40 jumps straight in the shooter's face`); assert.equal(touchedIn, 0);
});
test('nobody blocks a shot from the floor out of reach, and a hand nowhere near the ball touches nothing', () => {
  for (let i = 0; i < 20; i++) { const r = guarded(i + 1, 2.2); assert.ok(r.shot); }
  let blocks = 0; for (let i = 0; i < 20; i++) { const g = alone(i + 1, 0, -5.5), d = g.players.find(p => p.team === 1); d.human = true; Object.assign(d, {x: 0, z: -4.75, yaw: Math.PI, act: null}); g.input('me', {shoot: true}); blocks += run(g, 160, k => { g.input(d.id, {guard: true}); if (k === 34) g.input('me', {shoot: false}); }).filter(e => e.e === 'block').length; }
  assert.ok(blocks <= 2, `${blocks} shots blocked by a man who never left the floor`);
});
test('a ball meets a body and comes off it: nothing goes through a person', () => {
  const g = alone(5, 4, -8), d = g.players.find(p => p.team === 1); d.act = null; Object.assign(d, {x: 0, z: -6, vx: 0, vz: 0}); d.human = true;
  Object.assign(g.ball, {owner: null, mode: 'loose', x: 0, y: 1, z: -8, vx: 0, vy: 1.5, vz: 6});
  let thud = false, past = false; for (let i = 0; i < 40; i++) { g.input(d.id, {}); g.step(); if (g.ball.owner) break; if (g.events.splice(0).some(e => e.e === 'thud')) thud = true; if (g.ball.z > d.z + .3 && Math.abs(g.ball.y - 1) < .6) past = true; }
  assert.ok(g.ball.owner === d.id || thud, 'he either caught it or it came off him'); assert.ok(!past, 'it never came out the other side of him');
});
test('bodies never stand inside each other, and a braced defender is not run over', () => {
  play(bots(3, 41), 240, g => { const ps = g.players.filter(p => p.act?.k !== 'fall' && p.y < .3); for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const a = ps[i], b = ps[j]; if (a.team !== b.team) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .5, 'two bodies in one place'); } });
  const g = alone(6, 0, -8), d = g.players.find(p => p.team === 1); d.human = true; Object.assign(d, {x: 0, z: -5.8, act: null, vx: 0, vz: 0}); const z0 = d.z;
  const m = g.byId('me'); let slow = 9, met = false; run(g, 90, () => { g.input('me', {mz: 1, turbo: true}); g.input(d.id, {guard: true}); if (Math.hypot(m.x - d.x, m.z - d.z) < .9) met = true; if (met) slow = Math.min(slow, Math.hypot(m.vx, m.vz)); });
  // He bounces off (and may be called for the charge): stopped, and never through him.
  assert.ok(d.z - z0 < .5, `pushed back ${(d.z - z0).toFixed(2)} m`); assert.ok(slow < 1.5, 'the driver is stopped by him'); assert.ok(m.z < d.z, 'not through him');
});
test('landing from a jump costs the first steps', () => {
  const g = alone(7, 0, -8), m = g.byId('me'); g.ball.owner = null; g.ball.mode = 'dead'; m.act = null; g.input('me', {shoot: true}); g.step(); g.input('me', {shoot: false});
  assert.ok(until(g, () => m.y === 0 && (m.land || 0) > 0, 3), 'came down heavy'); const sp = []; run(g, 20, () => { g.input('me', {mx: 1}); sp.push(Math.hypot(m.vx, m.vz)); });
  const fresh = alone(7, 0, -8), f = fresh.byId('me'); fresh.ball.owner = null; fresh.ball.mode = 'dead'; const sp2 = []; run(fresh, 20, () => { fresh.input('me', {mx: 1}); sp2.push(Math.hypot(f.vx, f.vz)); });
  assert.ok(sp[12] < sp2[12] * .9, `${sp[12].toFixed(2)} after landing, ${sp2[12].toFixed(2)} from a standstill`);
});
test('Shift on defence: you are on your man by yourself, on or off the ball, with a hand up when he shoots', () => {
  const g = alone(8, 0, -6), m = g.byId('me'), d = g.players.find(p => p.team === 1); d.human = true; Object.assign(d, {x: .5, z: -5, act: null});
  // Swap sides: the man in front has it, you defend him with only Shift held.
  m.team = 1; d.team = 0; g.state.offense = 0; g.ball.owner = d.id; g.ball.mode = 'drib'; d.hold = null; m.hold = null;
  run(g, 40, () => { g.input('me', {turbo: true}); g.input(d.id, {mx: 1}); }); assert.ok(m.lock > .9); assert.ok(Math.hypot(m.x - d.x, m.z - d.z) < 1.3, 'stayed on him');
  let up = false; g.input(d.id, {shoot: true}); run(g, 30, () => { g.input('me', {turbo: true}); if (m.paw && m.paw[1] > m.y + 1.9) up = true; }); assert.ok(up, 'the hand went up');
  // Off the ball: Shift sits you on your man, on the ball side of him.
  const h = alone(9, 0, -6), m2 = h.byId('me'), o = h.players.find(p => p.team === 0 && p !== m2), q = h.players.find(p => p.team === 1); for (const p of h.players) { p.act = null; }
  m2.team = 1; q.team = 0; h.state.offense = 0; Object.assign(q, {x: 0, z: -6}); Object.assign(o, {x: 4, z: -4}); Object.assign(m2, {x: 2, z: -7}); h.ball.owner = q.id; q.hold = null; m2.bot.assign = o.id;
  run(h, 60, () => { h.input('me', {turbo: true}); }); assert.ok(m2.lock > .9 && Math.hypot(m2.x - o.x, m2.z - o.z) < 1.2, 'on his man');
  assert.ok(Math.hypot(m2.x - q.x, m2.z - q.z) < Math.hypot(o.x - q.x, o.z - q.z), 'between him and the ball');
});

// ------------------------------------------------------------------ hits, staggers, fumbles and fouls (hoops-sim.js contact)
const facer = (g, z, more = {}) => { const d = g.players.find(p => p.team === 1); d.human = true; Object.assign(d, {x: 0, z, yaw: Math.PI, act: null, ...more}); g.events.length = 0; return d; };
const seen = (g, n, each) => { const ev = []; for (let k = 0; k < n; k++) { each?.(k); g.step(); ev.push(...g.events.splice(0)); } return ev; };
test('a hard hit staggers the lighter body for a real moment, and a dribbler can lose the handle without losing the ball', () => {
  let staggers = 0, fumbles = 0, kept = 0;
  for (let i = 1; i <= 30; i++) {
    const g = alone(i, 0, -8), m = g.byId('me'), d = facer(g, -5.2); m.rate.reb = .2; m.rate.hnd = .3; d.rate.reb = .9;
    let reeled = null, pushed = 9, off = false;
    const ev = seen(g, 90, k => {
      g.input('me', {mz: 1, turbo: true}); g.input(d.id, {mz: -1, turbo: true});
      if (m.act?.k === 'stumble' && m.act.hit) { reeled ??= m.act.d; if (m.act.t > .15) pushed = Math.min(pushed, m.vz); }
      if (g.ball.mode === 'loose' && !off) { off = true; assert.equal(g.state.offense, 0, 'a fumble is not a turnover by itself'); }
    });
    const st = ev.filter(e => e.e === 'stagger'); staggers += st.length;
    for (const e of st) assert.equal(e.id, 'me', 'the lighter one is knocked back, not the heavier');
    if (st.length) { assert.ok(reeled >= .4, `a stagger lasts ${reeled} s`); assert.ok(pushed < .5, 'holding the stick forward does not run you through it'); }
    if (ev.some(e => e.e === 'fumble')) { fumbles++; if (g.ball.owner === 'me' || ev.filter(e => e.e === 'catch').at(-1)?.id === 'me') kept++; }
    assert.ok(!ev.some(e => e.e === 'foul'), 'two men running into each other is nobody\'s foul');
  }
  assert.ok(staggers >= 20, `${staggers} staggers from 30 head-on hits`); assert.ok(fumbles >= 4 && fumbles <= 24, `${fumbles} fumbles from 30`);
});
test('a soft bump is only a bump: nobody staggers, nobody fumbles', () => {
  for (let i = 1; i <= 10; i++) { const g = alone(i, 0, -8), d = facer(g, -7.1); const ev = seen(g, 60, () => { g.input('me', {mz: .5}); g.input(d.id, {guard: true}); }); assert.ok(!ev.some(e => e.e === 'stagger' || e.e === 'fumble' || e.e === 'foul')); }
});
// A shot with a defender running into it: d starts 3 m out, already at full speed.
const closeout = (seed, hold) => { const g = alone(seed, 0, -9); g.byId('me').form = 'level'; const d = facer(g, -5.9, {vz: -4.6}); g.input('me', {shoot: true}); return {g, d, ev: seen(g, 330, k => { if (k === Math.round(hold * 60)) g.input('me', {shoot: false}); g.input(d.id, {mz: -1}); })}; };
test('a body into a shooter is a foul: made, it counts one more and the shooter keeps the ball', () => {
  let calls = 0;
  for (let i = 1; i <= 40; i++) {
    const {g, d, ev} = closeout(i, S.RELEASE.jumper), f = ev.find(e => e.e === 'foul');
    if (!f) { assert.ok(ev.some(e => e.e === 'ball-to' && e.team === 1), 'no call: a make goes the other way'); continue; }
    calls++; assert.equal(f.kind, 'shot'); assert.equal(f.id, d.id); assert.equal(f.on, 'me'); assert.equal(f.wait, 1, 'play on while the shot is up');
    const s = ev.find(e => e.e === 'score'); assert.ok(s, 'a perfect release still drops'); assert.equal(s.pts, 2); assert.equal(s.plus, 1);
    assert.ok(ev.some(e => e.e === 'and-one' && e.id === 'me')); assert.equal(g.state.score[0], 3); assert.equal(g.byId('me').stats.pts, 3);
    assert.ok(ev.some(e => e.e === 'ball-to' && e.team === 0), 'and the ball stays'); assert.equal(d.stats.pf, 1); assert.equal(g.state.fouls[1], 1);
  }
  assert.ok(calls >= 4 && calls <= 20, `${calls} calls from 40 closeouts at full speed: called, but not every time`);
});
test('fouled on a miss, the shooter\'s side keeps the ball; a block after the body is a foul, not a block', () => {
  let missed = 0, blockFouls = 0;
  for (let i = 1; i <= 40; i++) {
    const {g, ev} = closeout(i, .95), f = ev.find(e => e.e === 'foul'); if (!f) continue;
    if (ev.some(e => e.e === 'foul-ball')) { missed++; assert.ok(!ev.some(e => e.e === 'and-one')); assert.equal(g.state.score[0], 0); }
    if (f.kind === 'block') { blockFouls++; const b = ev.find(e => e.e === 'block'); assert.equal(b.foul, 1); assert.equal(g.players.find(p => p.team === 1).stats.blk, 0, 'no block on the sheet'); }
    assert.ok(ev.some(e => e.e === 'ball-to' && e.team === 0), `${f.kind}: the shooter's side keeps it`);
  }
  assert.ok(missed >= 2, `${missed} fouled misses`); assert.ok(blockFouls >= 2, `${blockFouls} blocks after a body`);
});
test('a clean block, hand first, is never a foul', () => {
  for (let i = 1; i <= 20; i++) { const g = alone(i, 0, -5.5), d = facer(g, -4.75); g.byId('me').form = 'level'; g.input('me', {shoot: true}); const ev = seen(g, 200, k => { g.input(d.id, {guard: true}); if (k === 12) g.press(d.id, 'jump'); if (k === 34) g.input('me', {shoot: false}); }); assert.ok(!ev.some(e => e.e === 'foul' && e.kind === 'block')); }
});
test('a hand that meets the ball still in his hands from below is a foul on the shot', () => {
  let hands = 0;
  for (let i = 1; i <= 60; i++) { const g = alone(i, 0, -5.5), d = facer(g, -4.75); g.byId('me').form = 'level'; g.input('me', {shoot: true}); const ev = seen(g, 200, k => { g.input(d.id, {guard: true}); if (k === 12) g.press(d.id, 'jump'); if (k === 34) g.input('me', {shoot: false}); });
    const f = ev.find(e => e.e === 'foul' && e.hand); if (!f) continue; hands++; assert.equal(f.kind, 'shot'); assert.ok(ev.some(e => e.e === 'ball-to' && e.team === 0) || ev.some(e => e.e === 'and-one'), 'his side keeps it'); }
  assert.ok(hands >= 1 && hands <= 12, `${hands} hand fouls from 60 jumps at a shot`);
});
test('a reach from behind hits the arm far more often than one from in front, and the ball side keeps it', () => {
  const reach = z => { let fouls = 0, reaches = 0; for (let i = 1; i <= 30; i++) { const g = alone(i, 0, -9), d = facer(g, z, {x: .1, yaw: 0}); const ev = seen(g, 120, k => { if (g.state.phase === 'live' && k % 30 === 5) g.press(d.id, 'steal'); });
    reaches += ev.filter(e => e.e === 'reach').length; const f = ev.find(e => e.e === 'foul'); if (f) { fouls++; assert.equal(f.kind, 'reach'); assert.equal(f.keep, 0); assert.equal(g.state.next, 0); } } return [fouls, reaches]; };
  const [behind, nb] = reach(-9.62), [front, nf] = reach(-8.3);
  assert.ok(behind / nb > .25, `from behind ${behind} of ${nb}`); assert.ok(front / nf < .12, `from in front ${front} of ${nf}`); assert.ok(front >= 1, 'even in front, a reach can hit the arm');
});
test('running over a man with his feet set is a charge, but nobody takes one under the ring', () => {
  let charges = 0;
  for (let i = 1; i <= 20; i++) { const g = alone(i, 0, -8), d = facer(g, -5.8); const ev = seen(g, 70, () => { g.input('me', {mz: 1, turbo: true}); g.input(d.id, {guard: true}); }), f = ev.find(e => e.e === 'foul');
    if (!f) continue; charges++; assert.equal(f.kind, 'charge'); assert.equal(f.id, 'me'); assert.equal(f.keep, 1); assert.equal(g.state.next, 1); assert.equal(g.byId('me').stats.tov, 1); assert.equal(d.act?.k, 'fall', 'he goes down with it'); }
  assert.ok(charges >= 4 && charges <= 17, `${charges} charges from 20`);
  for (let i = 1; i <= 20; i++) { const g = alone(i, 0, -5), d = facer(g, -2.3); const ev = seen(g, 70, () => { g.input('me', {mz: 1, turbo: true}); g.input(d.id, {guard: true}); }); assert.ok(!ev.some(e => e.e === 'foul' && e.kind === 'charge'), 'no charge under the ring'); }
});
test('pickup games see a few calls, not dozens, and the same seed calls the same fouls', () => {
  let fouls = 0; for (let s = 1; s <= 6; s++) { const g = play(bots(2, s * 31)); fouls += g.state.fouls[0] + g.state.fouls[1]; }
  assert.ok(fouls / 6 >= .5 && fouls / 6 <= 8, `${(fouls / 6).toFixed(1)} fouls a game`);
  const a = play(bots(2, 99)), b = play(bots(2, 99)); assert.deepEqual(a.state.fouls, b.state.fouls);
});
