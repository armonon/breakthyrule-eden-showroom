// Fists and tackles without a browser: who a blow finds, that a press is kept, and what running into somebody does.
// node --test tools/cowninja/fight-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
function stage() {
  let time = 10; const s = vm.createContext({ console, Math, performance: { now: () => time * 1000 }, setTimeout, clearTimeout, gameSeconds: () => time }); s.window = s; s.globalThis = s;
  const inner = name => vm.runInContext(read('cowninja/' + name).replace(/^import .*;$/gm, '').replace(/^export const /gm, 'var ').replace(/^export /gm, ''), s);
  vm.runInContext(read('melee-core.js'), s); inner('config.js'); inner('fight.js');
  const state = { active: true, busy: false, climbing: false, airborne: false, hidden: false, crouched: false, x: 0, y: 0, z: 0, yaw: 0, velocity: { x: 0, y: 0, z: 0 } }, log = { knocks: [], hurts: [], stuns: [], planted: 0, dashes: [] };
  const man = (x, z, extra = {}) => ({ p: { x, z }, state: 'chase', hp: 400, role: 'guard', stun: 0, ...extra }), people = [];
  const farmers = { farmers: people, knock(f, x, z, by) { f.ragdoll = true; log.knocks.push({ f, x, z, by }); }, hurt(f, d) { f.hp -= d; log.hurts.push({ f, d }); return { ko: false }; },
    fell(f, d, x, z, by) { f.ragdoll = true; f.hp -= d; f.floored = f.hp > 0; log.knocks.push({ f, x, z, by, d }); return { ko: f.hp <= 0 }; }, finish(f, d) { f.hp -= d; log.stamps = (log.stamps || 0) + 1; return { ko: f.hp <= 0 }; }, floored: () => people.filter(f => f.floored), stun: (f, t) => log.stuns.push(t) };
  let held = null; const foot = { state, play() {}, face() {}, plant() { log.planted++; }, planted: () => false, dash(x, z, t) { held = { x, z, until: time + t }; log.dashes.push({ x, z }); } };
  const fight = s.createFight({ foot, farmers, hooks: { yaw: () => state.yaw, blocked: () => log.wall === true } });
  const step = n => { for (let i = 0; i < n; i++) { time += 1 / 60; if (held && time < held.until) { state.x += held.x / 60; state.z += held.z / 60; } else { state.x += state.velocity.x / 60; state.z += state.velocity.z / 60; } fight.update(1 / 60); } };
  return { state, log, man, people, fight, step, tap() { fight.attack(true); fight.attack(false); }, TUNE: s.TUNE };
}

test('a blow finds a man behind you, and carries you to him', () => {
  const g = stage(); g.people.push(g.man(0, -3)); g.tap(); g.step(40);
  assert.equal(g.log.hurts.length, 1); assert.ok(g.state.z < -1.5 && g.state.z > -3); assert.ok(g.log.planted > 0);
});

test('the man after you comes before the one who is not, and nobody is hit through a wall', () => {
  const g = stage(), calm = g.man(1.5, 0, { state: 'patrol' }), angry = g.man(-1.5, 0); g.people.push(calm, angry); g.tap(); g.step(40);
  assert.equal(g.log.hurts[0].f, angry);
  const w = stage(); w.log.wall = true; w.people.push(w.man(0, -2)); w.tap(); w.step(40); assert.equal(w.log.hurts.length, 0);
});

test('a press during a blow is kept and follows on', () => {
  const g = stage(); g.people.push(g.man(0, 1.2)); g.tap(); g.step(8); g.tap(); g.step(60); assert.equal(g.log.hurts.length, 2);
});

test('running into somebody takes him down; jogging, creeping or a wall between does not', () => {
  const run = (speed, change = () => {}) => { const g = stage(); g.people.push(g.man(0, 5)); g.state.velocity.z = speed; change(g); g.step(120); return g; };
  const g = run(7); assert.equal(g.log.knocks.length, 1); assert.equal(g.log.knocks[0].by, 'tackle'); assert.ok(g.log.knocks[0].z > 5);
  assert.equal(run(3.4).log.knocks.length, 0); assert.equal(run(7, g => { g.state.crouched = true; }).log.knocks.length, 0); assert.equal(run(7, g => { g.log.wall = true; }).log.knocks.length, 0);
});

test('a heavy unit is rocked, not felled', () => {
  const g = stage(); g.people.push(g.man(0, 5, { role: 'heavy' })); g.state.velocity.z = 7; g.step(120);
  assert.equal(g.log.knocks.length, 0); assert.ok(g.log.hurts.length >= 1); assert.ok(g.log.stuns.length >= 1);
});

test('a grabbed man is swung round and thrown at the one the stick points to', () => {
  const g = stage(), a = g.man(0, 1), b = g.man(-4, 0); g.people.push(a, b); g.state.yaw = -Math.PI / 2;
  assert.equal(g.fight.grab(a), true); assert.ok(a.held); g.step(60);
  assert.equal(g.log.knocks.length, 1); const k = g.log.knocks[0]; assert.equal(k.by, 'thrown'); assert.equal(k.f, a); assert.ok(k.x < -5 && Math.abs(k.z) < 1.5); assert.equal(a.held, null); assert.equal(g.fight.holding(), false);
});

test('a man who is down is stamped on, and one out of reach cannot be grabbed', () => {
  const g = stage(), f = g.man(0, 1, { ragdoll: { pelvis: () => ({ x: 0, y: .2, z: 1 }) }, floored: true, down: 1, hp: 20 }); g.people.push(f); g.tap(); g.step(60); assert.equal(g.log.stamps, 1);
  const far = stage(), m = far.man(0, 5); far.people.push(m); assert.equal(far.fight.grab(m), false);
});
