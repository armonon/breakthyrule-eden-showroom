// The rules of COWNinja that can be checked without a browser: node --test tools/cowninja/rules-test.mjs
// Names and tempers, the game clock, the cows' voices, and the slaughter line on a small open field.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../../cowninja/' + name, import.meta.url), 'utf8');
const exported = /^export (?:const|function) (\w+)/gm;
function load(name, globals = {}) {   // a module without its imports, run on its own
  const text = read(name), names = [...text.matchAll(exported)].map(m => m[1]), s = vm.createContext({ console, performance, Math, ...globals });
  vm.runInContext(text.replace(/^import .*;$/gm, '').replace(/^export /gm, '') + `\n;globalThis.out = { ${names.join(', ')} };`, s); return s.out;
}
const names = load('names.js'), { TUNE } = load('config.js');

test('thirty-eight cows, every one with her own name and a known temper', () => {
  const all = Array.from({ length: 38 }, (_, i) => names.cowIdentity(i));
  assert.equal(new Set([...all.map(c => c.name), names.RIDDEN.name]).size, 39);
  for (const c of all) assert.ok(names.TEMPERS[c.temper], c.name);
});

test('game time moves only when it is told to', () => {
  const clock = load('clock.js'), at = clock.gameNow(); assert.equal(clock.gameNow(), at); clock.advanceClock(250);
  assert.equal(clock.gameNow() - at, 250); assert.equal(clock.gameSeconds(), clock.gameNow() / 1000);
});

test('no rule of the game reads the machine clock', () => {
  for (const f of ['farmers.js', 'fight.js', 'herd.js', 'slaughter.js']) assert.ok(!/performance\.now|Date\.now/.test(read(f)), f);
});

test('every voice is a finite, full-scale sound that starts and ends in silence', () => {
  const { cowVoice } = load('cowvoice.js', { Float32Array });
  for (const kind of ['call', 'low', 'distress']) { const v = cowVoice(16000, { kind, seed: 5 }); let top = 0; for (const x of v) { assert.ok(Number.isFinite(x)); top = Math.max(top, Math.abs(x)); }
    assert.ok(top > .8 && top <= 1, kind); assert.ok(Math.abs(v[0]) < .02 && Math.abs(v[v.length - 1]) < .02, kind); }
});

// A field with one pen: the real slaughter line, with stand-ins for the herd, the staff and the pictures.
function field() {
  class V { set() { return this; } copy() { return this; } add() { return this; } sub() { return this; } normalize() { return this; } multiplyScalar() { return this; } distanceTo() { return 1; } }
  const mesh = () => ({ position: new V(), scale: new V(), quaternion: { setFromUnitVectors() {} }, visible: false });
  const THREE = { Vector3: V, MeshStandardMaterial: class {}, CylinderGeometry: class {}, Mesh: function () { return mesh(); } };
  const createNav = () => ({ field: (x, z) => ({ steps: (a, b) => Math.hypot(a - x, b - z), dir: () => null }) });
  const gate = { id: 'hall', x: 12, z: 16, n: [-1, 0], open: false }, pen = { id: 'hall' }, events = [], lead = { x: 100, z: 100 };
  const cow = (name, x, z, state, i) => ({ name, temper: 'calm', slot: i, p: { x, z }, yaw: 0, speed: 0, pen, state });
  const cows = [cow('A', 16, 16, 'penned', 0), cow('B', 17, 18, 'penned', 1)];
  const man = (role, x, z) => ({ role, p: { x, z }, yaw: 0, state: 'patrol', alert: 0, stun: 0, job: null });
  const men = [man('drover', -5, 13), man('drover', -5, 24), man('guard', 40, 40)];
  const herd = { cows, order: { type: 'follow' }, nav: createNav(), lost: 0, get penned() { return cows.filter(c => c.state === 'penned').length; },
    rope(c) { c.state = 'led'; c.leadTo = { ...c.p }; return true; }, cut(c) { c.state = c.p.x > 12 ? 'penned' : 'free'; }, kill(c) { c.state = 'lost'; herd.lost++; } };
  const { createSlaughter } = load('slaughter.js', { THREE, createNav, TUNE, temperOf: names.temperOf });
  const line = createSlaughter({ scene: { add() {} }, world: { gates: [gate], blockedButGates: () => false, ajar() {} }, herd, farmers: { farmers: men, callout() {}, spawn(role, x, z) { men.push(Object.assign(man(role, x, z), { fresh: true })); } }, leader: () => lead, onEvent: e => events.push(e.type) });
  let t = 0; const run = (seconds, until = () => false, opts = {}) => { for (let i = 0; i < seconds * 30; i++) { if (until()) return true; const dt = 1 / 30; t += dt; line.update(dt, t, { live: true, ...opts });
    for (const f of men) if (f.job && f.state === 'patrol') { const d = Math.hypot(f.job.x - f.p.x, f.job.z - f.p.z), s = Math.min(d, f.job.pace * dt); if (d > .01) { f.p.x += (f.job.x - f.p.x) / d * s; f.p.z += (f.job.z - f.p.z) / d * s; } }
    for (const c of cows) if (c.state === 'led' && c.leadTo) { const d = Math.hypot(c.leadTo.x - c.p.x, c.leadTo.z - c.p.z), s = Math.min(d, 2 * dt); if (d > .01) { c.p.x += (c.leadTo.x - c.p.x) / d * s; c.p.z += (c.leadTo.z - c.p.z) / d * s; } } } return until(); };
  return { line, herd, cows, men, gate, events, run, lead };
}

test('nobody comes before the first call; then a cow is led away and killed', () => {
  const f = field(); f.run(TUNE.line.first - 1); assert.equal(f.line.lines.length, 0);
  assert.ok(f.run(90, () => f.herd.lost === 1)); assert.deepEqual(f.events, ['line-call', 'line-led', 'line-hold']); assert.equal(f.line.lines.length, 0);
});
test('cut loose, she is out of the line and the next call waits', () => {
  const f = field(); f.run(200, () => f.line.lines[0]?.phase === 'hold'); const cow = f.line.lines[0].cow; assert.ok(f.line.cut(cow));
  assert.equal(cow.state, 'free'); assert.ok(f.line.clock >= TUNE.line.afterRescue); assert.equal(f.men.some(m => m.job), false); f.run(20); assert.equal(f.herd.lost, 0);
});
test('a drover who sees you, or goes down, lets go of the rope', () => {
  for (const what of [m => { m.state = 'flee'; }, m => { m.ragdoll = true; }]) { const f = field(); f.run(200, () => f.line.lines[0]?.phase === 'lead'); const l = f.line.lines[0]; what(l.by); f.run(.1); assert.notEqual(l.cow.state, 'led'); assert.equal(f.line.lines.length, 0); }
});
test('no drovers, no line', () => { const f = field(); f.men[0].ragdoll = f.men[1].ragdoll = true; f.run(TUNE.line.relief - 2); assert.equal(f.herd.lost, 0); assert.deepEqual(f.events, ['line-stopped']); });
test('another man comes on shift, only so many times, and only while there are cows', () => {
  const f = field(); f.herd.kill = () => {}; for (const m of f.men) if (m.role === 'drover') m.ragdoll = true;
  f.run(TUNE.line.relief * (TUNE.line.reliefs + 3), () => { for (const m of f.men) if (m.fresh) { m.ragdoll = true; m.fresh = false; } return false; });
  assert.equal(f.events.filter(e => e === 'line-relief').length, TUNE.line.reliefs); assert.equal(f.line.status().relief, 0);
});
test('every cow they take brings the next call sooner, down to a floor', () => {
  const f = field(), first = f.line.between(); assert.equal(first, TUNE.line.every); f.run(200, () => f.herd.lost === 1); assert.ok(f.line.between() < first); assert.ok(f.line.between() >= TUNE.line.least);
  f.line.setPace(2); assert.ok(f.line.between() > first);
});
test('the way out: a real run, on the herd\'s own map, with room to pass every car', () => {
  const e = TUNE.finish.exit; assert.ok(-62 - e.z > 120); for (const [x, z] of [...TUNE.response.roadblock, ...TUNE.response.road]) { assert.ok(z > e.z + e.radius); assert.ok(Math.abs(x) < 6); }
});
test('an open pen is not robbed', () => { const f = field(); f.gate.open = true; f.run(300); assert.equal(f.herd.lost, 0); });
test('a loose cow is roped when you are away, and left alone when you are with her', () => {
  const away = field(); Object.assign(away.cows[0], { state: 'free', p: { x: 30, z: 38 } }); assert.ok(away.run(60, () => away.cows[0].state === 'led'));
  const here = field(); Object.assign(here.cows[0], { state: 'free', p: { x: 30, z: 38 } }); Object.assign(here.lead, { x: 31, z: 38 }); here.run(60); assert.equal(here.cows[0].state, 'free');
});
