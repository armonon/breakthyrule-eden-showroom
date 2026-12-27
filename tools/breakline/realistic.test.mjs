// The realistic rules (rules.sim) in Node: the body of sim-walk.js, stamina, the hop, handling times, recoil, accuracy,
// reloads, leaning, and whole bot matches under both sets of rules.
//   node --test tools/breakline/realistic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLayout } from '../../breakline/maps.js';
import { navGrid } from '../../breakline/arena.js';
import { createSim, findHolds, DT } from '../../breakline/sim.js';
import { createHooks } from '../../breakline/hooks.js';
import { WEAPONS, SIM, PRESET } from '../../breakline/rules.js';
import { makeMover } from '../../breakline/sim-move.js';
import { createWalker } from '../../breakline/sim-walk.js';
import { packInput, checkInput, applyInput } from '../../breakline/net-wire.js';

const W = 1, S = 2, A = 4, D = 8, SHIFT = 16, CROUCH = 64, LEAN_L = 128, LEAN_R = 256, WALK = 512;
// An open floor with one low wall (0.9 m), one chest-high block (1.5 m) and one tall block (2.4 m) to try the climbs on.
function yard() {
  const boxes = [
    { kind: 'cover', minX: 4, maxX: 4.5, minZ: -2, maxZ: 2, minY: 0, maxY: .9 },
    { kind: 'cover', minX: -6, maxX: -4, minZ: -2, maxZ: 2, minY: 0, maxY: 1.5 },
    { kind: 'cover', minX: -2, maxX: 2, minZ: 8, maxZ: 10, minY: 0, maxY: 2.4 },
  ];
  return { id: 'yard', boxes, barriers: [], spawns: [[], []], landings: [[], []], pickups: [] };
}
const input = (o = {}) => ({ heldMask: 0, edges: 0, yaw: 0, pitch: 0, aim: false, adsT: .24, outT: .22, weight: .45, flag: false, breath: false, shaken: false, ...o });
let walk = function (c, secs, o) { const I = input(o); let first = true; for (let i = 0; i < Math.round(secs * 60); i++) { c.step(first ? I : { ...I, edges: 0 }, c.tick + 1); first = false; } };
const speed = c => Math.hypot(c.state.vx, c.state.vz);

// A match with a person in seat 0 on the realistic body, in the open middle of the Proving Hall.
function duel({ arcade = false, map = 'hall', seed = 7 } = {}) {
  const L = mapLayout(map), nav = navGrid(L.boxes), hooks = createHooks(), game = { phase: 'menu' };
  const events = [];
  for (const n of ['fire', 'hit', 'kit', 'reload', 'launch']) hooks.on(n, (...a) => events.push([n, ...a]));
  const ctl = arcade ? null : makeMover({}, L);
  const sim = createSim({ game, L, nav, holds: findHolds(L, nav), hooks, settings: { size: 1, difficulty: 'normal', flag: false, arcade, kit: 'turn' }, seed, makeController: ctl ? () => ctl : null });
  sim.newMatch({ size: 1, humans: ctl ? [0] : [] });
  const me = game.fighters[0], foe = game.fighters[1];
  const run = (secs, fn) => { for (let i = 0; i < Math.round(secs * 60); i++) { fn?.(i); sim.tick(); } };
  // Out of the bay: into the open, the other one parked far away and harmless.
  const place = (x, z, yaw = Math.PI / 2) => { ctl.reset({ x, z, y: 0, yaw, nextTick: ctl.tick }); me.in.yaw = yaw; me.in.pitch = 0; me.in.held = 0; foe.x = 20; foe.z = 14; foe.brain.think = () => { }; foe.wantFire = false; foe.brain.B.wantX = foe.brain.B.wantZ = 0; };
  return { L, sim, game, me, foe, ctl, run, place, events };
}
function live(o) { const d = duel(o); d.run(d.game.rules.introTime + .1); assert.equal(d.game.phase, 'live'); return d; }

test('the realistic rules are the default; arcade and SHAKE IT UP keep the earlier kit', () => {
  assert.equal(duel().game.rules.sim, true);
  assert.equal(duel({ arcade: true }).game.rules.sim, false);
  const L = mapLayout('shake'), nav = navGrid(L.boxes), sim = createSim({ game: { phase: 'menu' }, L, nav, hooks: createHooks(), settings: {}, seed: 1 });
  assert.equal(sim.rules.sim, false);
  assert.ok(makeMover({}, mapLayout('hall')).walker);
});

test('speeds: aimed walk, walk, jog, sprint, crouch, and slower sideways and backwards', () => {
  const at = o => { const c = createWalker(yard()); c.reset({ x: 0, z: o.heldMask & S ? -5 : -12 }); walk(c, 2, { weight: 0, ...o }); return speed(c); };
  assert.ok(Math.abs(at({ heldMask: W }) - SIM.speed.jog) < .05, 'jog ' + at({ heldMask: W }));
  assert.ok(Math.abs(at({ heldMask: W | SHIFT }) - SIM.speed.sprint) < SIM.momentum.speed * .5, 'sprint ' + at({ heldMask: W | SHIFT }));
  assert.ok(Math.abs(at({ heldMask: W | WALK }) - SIM.speed.walk) < .05, 'walk');
  assert.ok(Math.abs(at({ heldMask: W | CROUCH }) - SIM.speed.crouch) < .05, 'crouch');
  assert.ok(Math.abs(at({ heldMask: W, aim: true }) - SIM.speed.aim) < .05, 'aimed ' + at({ heldMask: W, aim: true }));
  assert.ok(Math.abs(at({ heldMask: D }) - SIM.speed.jog * SIM.strafe) < .05, 'strafe');
  assert.ok(Math.abs(at({ heldMask: S }) - SIM.speed.jog * SIM.back) < .05, 'back');
  assert.ok(at({ heldMask: W, weight: 1 }) < at({ heldMask: W, weight: 0 }), 'a long gun is slower');
  assert.ok(at({ heldMask: S | SHIFT }) < SIM.speed.jog * SIM.back + .1, 'no sprinting backwards');
});

test('weight: speed takes time to gain and to lose, and a reversal has to stop first', () => {
  const c = createWalker(yard()); c.reset({ x: 0, z: -16 });
  const walk0 = walk; { const w = walk0; walk = (c, t, o) => w(c, t, { weight: 0, ...o }); }
  walk(c, .1, { heldMask: W }); assert.ok(speed(c) < SIM.speed.jog * .6, 'not at a jog in a tenth of a second: ' + speed(c));
  walk(c, .5, { heldMask: W }); assert.ok(speed(c) > SIM.speed.jog - .1);
  walk(c, .5, { heldMask: W | SHIFT }); assert.ok(speed(c) > SIM.speed.jog + .5 && speed(c) < SIM.speed.sprint, 'the sprint builds: ' + speed(c));
  walk(c, 1, { heldMask: W | SHIFT }); const z0 = c.state.z; assert.ok(speed(c) > SIM.speed.sprint - .2);
  walk(c, .1, {}); assert.ok(speed(c) > 2.5, 'still moving a tenth of a second after letting go');
  walk(c, .6, {}); assert.equal(speed(c), 0); assert.ok(c.state.z - z0 > .6 && c.state.z - z0 < 1.3, 'a stop from a sprint is a step, not a slide: ' + (c.state.z - z0));
  walk(c, 1, { heldMask: W }); walk(c, .1, { heldMask: S }); assert.ok(c.state.vz > 0, 'still going forward just after reversing'); walk = walk0;
});

test('the jump: about a metre, costs stamina, free to take wherever you are', () => {
  const c = createWalker(yard()); c.reset({ x: 0, z: -10 });
  let top = 0; c.step(input({ edges: 1 }), 1); while (c.state.air) { c.step(input(), c.tick + 1); top = Math.max(top, c.state.y); }
  assert.ok(top > SIM.jump - .08 && top < SIM.jump + .03, 'apex ' + top);
  assert.ok(c.state.stam <= 100 - SIM.jumpCost + 1, 'stamina ' + c.state.stam);
  // Pressed a moment before the feet touch it still counts (the buffer), and so does a moment after walking off an edge.
  const d = createWalker(yard()); d.reset({ x: 0, z: -10 }); d.step(input({ edges: 1 }), 1); let n = 0; while (d.state.air && n++ < 200) d.step(input({ edges: d.state.y < .12 && d.state.vy < 0 ? 1 : 0 }), d.tick + 1);
  walk(d, .15, {}); assert.equal(d.state.air, 1, 'a jump pressed just before landing');
  const e = createWalker(yard()); e.reset({ x: -5, z: 0, y: 1.5, yaw: -Math.PI / 2 }); let off = 0; while (!e.state.air && off++ < 200) e.step(input({ yaw: -Math.PI / 2, heldMask: W }), e.tick + 1);
  e.step(input({ yaw: -Math.PI / 2, heldMask: W }), e.tick + 1); e.step(input({ yaw: -Math.PI / 2, heldMask: W, edges: 1 }), e.tick + 1); assert.ok(e.state.vy > 3, 'a jump just after the edge: ' + e.state.vy);
  // With no breath left the jump is lower, not gone.
  const g = createWalker(yard()); g.reset({ x: 0, z: -10 }); g.state.stam = 2; g.step(input({ edges: 1 }), 1); let low = 0; while (g.state.air) { g.step(input(), g.tick + 1); low = Math.max(low, g.state.y); }
  assert.ok(low > .4 && low < top - .1, 'tired jump ' + low);
});

test('free running: with momentum a jump along a wall runs on it, Space kicks off it; without momentum it is only a wall', () => {
  const lane = () => ({ ...yard(), boxes: [{ kind: 'wall', minX: 1, maxX: 2, minZ: -30, maxZ: 30, minY: 0, maxY: 5 }] });
  const go = mo => { const c = createWalker(lane()); c.reset({ x: .5, z: -14, yaw: 0 }); walk(c, .8, { heldMask: W | SHIFT }); c.state.mo = mo; c.state.stam = 100; c.step(input({ heldMask: W | SHIFT, edges: 1 }), c.tick + 1); return c; };
  const c = go(.8); let ran = 0, high = 0; for (let i = 0; i < 50; i++) { c.step(input({ heldMask: W }), c.tick + 1); if (c.state.wr > 0) ran++; high = Math.max(high, c.state.y); }
  assert.ok(ran > 30, 'on the wall for ' + ran + ' ticks'); assert.equal(c.state.ws, -1, 'the wall is on the left (x+ with yaw 0)'); assert.ok(speed(c) > SIM.speed.sprint * .9, 'speed kept: ' + speed(c));
  c.step(input({ heldMask: W, edges: 1 }), c.tick + 1); assert.ok(c.state.wr === 0 && c.state.vx < -3 && c.state.vy > 4, `kicked off: ${c.state.vx}, ${c.state.vy}`);
  const d = go(0); let ran2 = 0; for (let i = 0; i < 50; i++) { d.step(input({ heldMask: W }), d.tick + 1); if (d.state.wr > 0) ran2++; } assert.equal(ran2, 0, 'no wall run without momentum');
  // It ends by itself, and the ground clears it.
  const e = go(1); let t = 0; while (e.state.air && t++ < 400) e.step(input({ heldMask: W }), e.tick + 1); assert.ok(t < 200 && e.state.wr === 0, 'down again after ' + t);
  // A wall brushed at a run on the ground is told (to the left here), standing still it is not.
  const f = createWalker(lane()); f.reset({ x: .5, z: -14, yaw: 0 }); walk(f, .6, { heldMask: W | SHIFT }); assert.equal(f.state.bs, -1); walk(f, .6, {}); assert.equal(f.state.bs, 0);
});

test('a landing from a height slows you', () => {
  const c = createWalker(yard()); c.reset({ x: 0, z: -10, y: 0 }); c.motion.set(2.5, 0);
  while (c.state.air) c.step(input({ heldMask: W }), c.tick + 1);
  assert.ok(c.state.land > .2, 'land ' + c.state.land);
  walk(c, .15, { heldMask: W }); const slow = speed(c);
  const e = createWalker(yard()); e.reset({ x: 0, z: -10 }); walk(e, .15 + .2, { heldMask: W });
  assert.ok(slow < speed(e) * .8, `${slow} against ${speed(e)}`);
});

test('stamina: about ten seconds of sprint, then a jog until it is back; it returns at rest', () => {
  const c = createWalker({ ...yard(), boxes: [] }); c.reset({ x: -20, z: 0, yaw: Math.PI / 2 });
  let t = 0; while (c.state.stam > 0 && t < 30) { walk(c, .1, { heldMask: W | SHIFT, yaw: Math.PI / 2, weight: 0 }); t += .1; if (c.state.x > 20) c.state.x = -20; }
  assert.ok(t > 8.5 && t < 11, 'sprint lasts ' + t);
  walk(c, .5, { heldMask: W | SHIFT, yaw: Math.PI / 2, weight: 0 }); assert.ok(speed(c) < SIM.speed.jog + SIM.momentum.jog + .1, 'spent: no sprint, ' + speed(c));
  walk(c, 1.5, {}); assert.ok(c.state.stam > 5 && c.state.stam < 25);
  walk(c, .5, { heldMask: W | SHIFT, yaw: Math.PI / 2 }); assert.equal(c.state.sprint, 0, 'not until a quarter is back');
  walk(c, 8, {}); assert.equal(c.state.stam, 100);
});

test('momentum: a sprint kept going is faster, a stop loses it, a wall takes it', () => {
  const c = createWalker({ ...yard(), boxes: [] }); c.reset({ x: -20, z: 0, yaw: Math.PI / 2 });
  walk(c, 1.2, { heldMask: W | SHIFT, yaw: Math.PI / 2, weight: 0 }); const early = speed(c);
  walk(c, 3.5, { heldMask: W | SHIFT, yaw: Math.PI / 2, weight: 0 }); assert.ok(c.state.mo > .9, 'momentum ' + c.state.mo);
  assert.ok(speed(c) > early + .6 && speed(c) <= SIM.speed.sprint + SIM.momentum.speed + .01, `${early} then ${speed(c)}`);
  walk(c, 1.2, {}); assert.equal(c.state.mo, 0, 'gone after standing still');
});

test('running at low cover vaults it without a key, keeps the speed and adds momentum', () => {
  const c = createWalker(yard()); c.reset({ x: -1.5, z: 0, yaw: Math.PI / 2 });
  let vaulted = false, t = 0; while (t < 3 && c.state.x < 6) { c.step(input({ yaw: Math.PI / 2, heldMask: W | SHIFT, weight: 0 }), c.tick + 1); if (c.state.mk === 1) vaulted = true; t += 1 / 60; }
  assert.ok(vaulted, 'a vault at a run'); assert.ok(c.state.x >= 6 && c.state.y === 0, 'over and on: ' + c.state.x);
  assert.ok(speed(c) > SIM.speed.jog, 'still running: ' + speed(c)); assert.ok(c.state.mo > 0, 'momentum ' + c.state.mo);
  // A jog into it without Space stops at it, as before.
  const d = createWalker(yard()); d.reset({ x: 1.5, z: 0, yaw: Math.PI / 2 }); walk(d, 2, { yaw: Math.PI / 2, heldMask: W }); assert.ok(d.state.x < 4 && d.state.mk === 0, 'no vault at a jog: ' + d.state.x);
});

test('no shield at the start; health comes back; the shield is a pickup that does not', () => {
  const d = live(), me = d.me; d.place(-10, 0);
  assert.equal(me.shield, 0); assert.equal(me.health, PRESET.health);
  d.sim.damage(me, 40, d.foe, {}); const hurt = me.health; assert.ok(hurt < PRESET.health);
  d.run(PRESET.heal.delay - .5); assert.equal(me.health, hurt, 'not yet');
  d.run(PRESET.heal.time + 1); assert.equal(me.health, PRESET.health, 'healed');
  d.run(PRESET.shieldFirst); const p = d.game.pickups.find(q => q.ready && q.kind === 'shield'); assert.ok(p, 'a shield lies on the map');
  d.place(p.x, p.z); d.run(.1); assert.equal(me.shield, PRESET.shield, 'taken by walking over it'); assert.ok(!p.ready);
  d.sim.damage(me, 30, d.foe, {}); const left = me.shield; assert.ok(left < PRESET.shield && me.health === PRESET.health, 'the shield takes it first');
  d.run(PRESET.heal.delay + PRESET.heal.time + 1); assert.equal(me.shield, left, 'a shield does not come back');
});

test('low cover is vaulted, chest height is mantled slowly, nothing higher is climbed', () => {
  const c = createWalker(yard());
  // Low cover: Space held at a jog (or a sprint with nothing pressed) goes over it; a tap of Space is a plain jump.
  c.reset({ x: 2.2, z: 0, yaw: Math.PI / 2 }); let n0 = 0; while (!c.state.mk && n0++ < 120) c.step(input({ yaw: Math.PI / 2, heldMask: W | 32 }), c.tick + 1);
  assert.equal(c.state.mk, 1, 'a vault over the low wall'); assert.ok(c.parkour.active());
  walk(c, SIM.vaultTime + .1, { yaw: Math.PI / 2 }); assert.ok(c.state.x > 4.8 && c.state.y === 0, `over: ${c.state.x}, ${c.state.y}`);
  c.reset({ x: 3.5, z: 0, yaw: Math.PI / 2 }); c.step(input({ yaw: Math.PI / 2, heldMask: W, edges: 1 }), 1); assert.ok(c.state.mk === 0 && c.state.air === 1, 'a tap is a jump');
  // Space half way over pushes off the cover into a jump.
  c.reset({ x: 2.2, z: 0, yaw: Math.PI / 2 }); n0 = 0; while (!c.state.mk && n0++ < 120) c.step(input({ yaw: Math.PI / 2, heldMask: W | 32 }), c.tick + 1);
  walk(c, c.state.md * .5, { yaw: Math.PI / 2, heldMask: W }); c.step(input({ yaw: Math.PI / 2, heldMask: W, edges: 1 }), c.tick + 1); assert.ok(c.state.mk === 0 && c.state.vy > 3 && c.state.vx > 3, 'out of the vault in a jump');
  c.reset({ x: -3.5, z: 0, yaw: -Math.PI / 2 }); c.step(input({ yaw: -Math.PI / 2, heldMask: W, edges: 1 }), 1);
  assert.equal(c.state.mk, 3, 'a mantle onto the chest-high block');
  walk(c, .6, { yaw: -Math.PI / 2 }); assert.ok(c.state.mk === 3 && c.state.raise < 1, 'still climbing, gun down');
  walk(c, SIM.mantleTime, { yaw: -Math.PI / 2 }); assert.equal(c.state.y, 1.5);
  c.reset({ x: 0, z: 7.5, yaw: 0 }); c.step(input({ heldMask: W, edges: 1 }), 1); assert.equal(c.state.mk, 0, 'no climb onto 2.4 m');
  let top = 0; for (let i = 0; i < 90; i++) { c.step(input({ heldMask: W }), c.tick + 1); top = Math.max(top, c.state.y); }
  assert.ok(top < SIM.jump * 1.35 + .05 && c.state.z < 8, 'a wall is a wall');
  // Space held in the air takes hold of a ledge a jump reaches (2.2 m), never of a wall (2.4 m).
  const led = { ...yard(), boxes: [{ kind: 'cover', minX: -2, maxX: 2, minZ: 8, maxZ: 10, minY: 0, maxY: 2.2 }] };
  for (const [L2, want] of [[led, 2.2], [yard(), 0]]) { const d = createWalker(L2); d.reset({ x: 0, z: 7.5, yaw: 0 }); d.step(input({ heldMask: W | 32, edges: 1 }), 1); let up = 0; for (let i = 0; i < 110; i++) { d.step(input({ heldMask: W | 32 }), d.tick + 1); up = Math.max(up, d.state.y); } assert.ok(want ? up === want : up < 1.2, 'held Space at ' + (want || 2.4) + ' m: ' + up); }
});

test('no thrust, hover, ground pound or shoulder charge under the realistic rules; all still there in arcade', async () => {
  const d = live(); d.place(0, 0);
  d.me.in.thrust = true; d.me.in.held = W | SHIFT; d.run(1.2); d.me.in.melee = true; d.run(.1);
  assert.ok(!d.events.some(e => e[0] === 'kit' && ['thrust', 'charge', 'pound'].includes(e[2])), 'no kit moves');
  assert.ok(!d.events.some(e => e[0] === 'launch'), 'nobody is thrown out of the bay');
  assert.equal(d.me.k.thrust.t, 0); assert.equal(d.me.k.charge, null);
  // Arcade: the shared controller in a vm, as the server loads it.
  const { loadRuntime } = await import('../../server/breakline.mjs');
  const L = mapLayout('hall'), nav = navGrid(L.boxes), hooks = createHooks(), game = { phase: 'menu' }, kit = [];
  hooks.on('kit', (f, kind) => kit.push(kind)); let launched = 0; hooks.on('launch', () => launched++);
  const R = loadRuntime(), ctl = makeMover(R.scope, L, () => { }, { arcade: true });
  assert.ok(!ctl.walker);
  const sim = createSim({ game, L, nav, hooks, settings: { size: 1, arcade: true, flag: false }, seed: 3, makeController: () => ctl });
  sim.newMatch({ size: 1, humans: [0] }); const me = game.fighters[0];
  for (let i = 0; i < 60 * 7; i++) { if (i === 60 * 6) me.in.thrust = true; sim.tick(); }
  assert.ok(launched >= 2, 'the pads still throw'); assert.ok(kit.includes('thrust'), 'thrust still works: ' + kit);
});

test('handling: the gun comes up after a sprint in its own time, and the sights in theirs', () => {
  for (const kind of ['warden', 'stinger', 'halflight']) {
    const d = live(); d.place(-10, 0); d.me.weapons[d.me.slot].kind = kind; const H = WEAPONS[kind];
    d.me.in.held = W | SHIFT; d.run(1); assert.ok(d.me.sprinting && d.me.raise === 0, 'gun down at a sprint');
    const n0 = d.events.filter(e => e[0] === 'fire').length;
    d.me.in.held = 0; d.me.in.fire = true; let t = 0; while (d.events.filter(e => e[0] === 'fire').length === n0 && t < 2) { d.me.in.click = true; d.run(DT); t += DT; }
    assert.ok(t >= H.sprintOut - .02 && t < H.sprintOut + .12, `${kind}: first shot ${t.toFixed(3)} s after the sprint (sprint-out ${H.sprintOut})`);
    d.me.in.fire = false; d.run(.5); d.me.in.aim = true; t = 0; while (d.me.ads < 1 && t < 2) { d.run(DT); t += DT; }
    assert.ok(Math.abs(t - H.ads) < .04, `${kind}: sights up in ${t.toFixed(3)} (ads ${H.ads})`);
  }
  assert.ok(WEAPONS.warden.ads < WEAPONS.stinger.ads && WEAPONS.stinger.ads < WEAPONS.halflight.ads);
});

test('recoil climbs, and only part of it comes back', () => {
  const d = live(); d.place(-10, 0); const w = d.me.weapons[d.me.slot]; assert.equal(w.kind, 'stinger');
  d.me.in.aim = true; d.run(.6);
  d.me.in.fire = true; let peak = 0; d.run(1, () => { d.sim.takeRecoil(d.me); peak = Math.max(peak, d.me.in.pitch); });
  const shots = d.events.filter(e => e[0] === 'fire').length; assert.ok(shots >= 12, shots + ' shots');
  assert.ok(peak > .05, `a second of automatic fire climbs ${peak.toFixed(3)} rad`);
  d.me.in.fire = false; d.run(2, () => d.sim.takeRecoil(d.me));
  const rest = d.me.in.pitch; assert.ok(rest < peak - .005, 'some of it settles');
  assert.ok(rest > peak * .5, `most of it stays: ${rest.toFixed(3)} of ${peak.toFixed(3)}`);
  // From the hip it kicks harder than aimed; crouched less.
  const climb = set => { const e = live(); e.place(-10, 0); set(e.me); e.run(.6); e.me.in.fire = true; e.run(.5, () => e.sim.takeRecoil(e.me)); return e.me.in.pitch; };
  const aimed = climb(m => { m.in.aim = true; }), hip = climb(() => { }), low = climb(m => { m.in.aim = true; m.in.held = CROUCH; });
  assert.ok(hip > aimed * 1.2, `hip ${hip} aimed ${aimed}`); assert.ok(low < aimed, `crouched ${low} aimed ${aimed}`);
});

test('accuracy: the first aimed shot standing still is exact; the hip, moving, the air and a hit open it', () => {
  const d = live(); d.place(-10, 0); const me = d.me, w = me.weapons[me.slot];
  assert.ok(d.sim.cone(me, w) >= SIM.spread.hipMin, 'the hip is loose: ' + d.sim.cone(me, w));
  me.in.aim = true; d.run(.6); assert.equal(me.ads, 1); assert.equal(d.sim.cone(me, w), 0, 'sights up, still, settled');
  const still = d.sim.cone(me, w);
  me.in.held = D; d.run(.5); const moving = d.sim.cone(me, w); assert.ok(moving > still + .002, 'moving ' + moving);
  me.in.held = 0; d.run(.6); me.in.edges = 1; d.run(.1); assert.ok(me.air); assert.ok(d.sim.cone(me, w) > .04, 'in the air');
  d.run(4); assert.equal(d.sim.cone(me, w), 0);
  d.sim.damage(me, 10, d.foe, {}); assert.ok(me.flinch > 0 && d.sim.cone(me, w) > .005, 'just hit');
  d.run(1.5); assert.equal(me.flinch, 0);
  // The shot itself: dead on the mark.
  const e = live(); e.place(-10, 0); e.foe.x = 5; e.foe.z = 0; e.foe.y = 0; e.me.in.aim = true; e.me.in.pitch = Math.atan2(1.1 - 1.62, 15); e.run(.6);
  e.me.sy = e.me.sp = 0; e.me.in.click = true; const hp = e.foe.health; e.sim.tickWeapon(e.me, DT, { held: true, pressed: true, reload: false, sprinting: false });
  assert.ok(e.foe.health < hp, 'hit at 15 m');
});

test('sway: the sights wander while aimed, more when tired, and a held breath stills them', () => {
  const d = live(); d.place(-10, 0); const me = d.me; me.weapons[me.slot].kind = 'sentry';
  me.in.aim = true; let a = 0; d.run(3, () => { a = Math.max(a, Math.abs(me.sy)); }); assert.ok(a > .001 && a < .01, 'sway ' + a);
  d.ctl.state.stam = 20; let tired = 0; d.run(.6, () => { d.ctl.state.stam = 20; tired = Math.max(tired, Math.hypot(me.sy, me.sp)); });
  d.ctl.state.stam = 100; me.in.held = SHIFT; d.run(.3); assert.ok(me.hold, 'holding breath'); let held = 0; d.run(1.5, () => { held = Math.max(held, Math.hypot(me.sy, me.sp)); });
  assert.ok(held < a * .4, `held ${held} against ${a}`); assert.ok(tired > a, `tired ${tired} against ${a}`);
  assert.ok(d.ctl.state.stam < 85, 'it costs breath');
  d.sim.damage(me, 8, d.foe, {}); d.run(.05); assert.ok(!me.hold, 'a hit lets the breath go');
  d.run(3); me.weapons[me.slot].kind = 'stinger'; me.in.held = SHIFT; d.run(.3); assert.ok(!me.hold, 'only on the guns made for it');
});

test('reloads: a round stays in the barrel, an empty gun takes longer, a sprint before the magazine is in loses it', () => {
  const d = live(); d.place(-10, 0); const me = d.me, w = me.weapons[me.slot], H = WEAPONS.stinger;
  w.mag = 10; me.in.reload = true; d.run(H.reload + .1); assert.equal(w.mag, H.mag + 1, 'mag + 1');
  w.mag = 0; w.reserve = 90; me.in.reload = true; d.run(.05); assert.ok(Math.abs(w.full - H.reload * SIM.emptyReload) < 1e-6);
  d.run(H.reload * SIM.emptyReload + .1); assert.equal(w.mag, H.mag, 'from empty: no extra round');
  w.mag = 5; me.in.reload = true; d.run(.3); assert.ok(w.reloading > 0); me.in.held = W | SHIFT; d.run(.3); assert.equal(w.reloading, 0); assert.equal(w.mag, 5, 'lost');
  me.in.held = 0; d.run(.6); me.in.reload = true; d.run(H.reload * SIM.seat + .08); assert.equal(w.mag, H.mag + 1, 'seated');
  me.in.held = W | SHIFT; d.run(.3); assert.equal(w.mag, H.mag + 1, 'a sprint after that keeps it');
  // Arcade: as it was.
  assert.equal(WEAPONS.maul.chamber, undefined);
});

test('lean: the eye and the shot move out to the side, the head others shoot at goes with it, a wall stops it', () => {
  const d = live(); d.place(0, 0, 0); const me = d.me;
  const [x0] = d.sim.eyeOf(me); me.in.held = LEAN_R; d.run(.4);
  const [x1, y1] = d.sim.eyeOf(me); assert.ok(Math.abs(x1 - x0 + SIM.lean.reach) < .01, `eye moved ${x1 - x0} (right of +z is -x)`); assert.ok(y1 < 1.62);
  assert.ok(Math.abs(me.lx + SIM.lean.reach) < .01 && Math.abs(me.lean - 1) < 1e-6);
  // A shot down the old head line misses the head now; one at the leaned head hits it.
  assert.equal(d.sim.hitFighter(me, 0, 1.68, 5, 0, 0, -1)?.head, undefined);
  assert.equal(d.sim.hitFighter(me, me.lx, 1.68, 5, 0, 0, -1)?.head, true);
  me.in.held = LEAN_L; d.run(.6); assert.ok(d.sim.eyeOf(me)[0] > x0 + .25);
  me.in.held = LEAN_L | W | SHIFT; d.run(.6); assert.ok(Math.abs(me.lean) < .01, 'no lean at a sprint');
  const c = createWalker(yard()); c.reset({ x: 3.5, z: 0, yaw: 0 }); walk(c, .5, { heldMask: LEAN_L }); assert.ok(c.position.x - 3.5 < .5 - .36 + .2 && c.position.x < 4, 'stopped by the wall: ' + c.position.x);
});

test('lethality: body hits cost more, legs less, a precision head hit goes past the armour', () => {
  const d = live(); d.place(-10, 0); const foe = d.foe, me = d.me; foe.x = -5; foe.z = 0; foe.y = 0;
  const shoot = (kind, pitch) => { foe.shield = 70; foe.health = 30; foe.alive = true; me.weapons[me.slot] = { kind, mag: 5, reserve: 5, cool: 0, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0 }; me.ads = 1; me.vx = me.vz = 0; me.sy = me.sp = 0; me.in.pitch = me.pitch = pitch; d.sim.tickWeapon(me, DT, { held: true, pressed: true, reload: false, sprinting: false }); return 100 - foe.shield - foe.health; };
  const eye = d.sim.eyeOf(me)[1], body = shoot('sentry', Math.atan2(1.2 - eye, 5)), leg = shoot('sentry', Math.atan2(.4 - eye, 5));
  assert.ok(Math.abs(body - WEAPONS.sentry.dmg * SIM.dmg) < .01, 'body ' + body); assert.ok(Math.abs(leg - WEAPONS.sentry.dmg * SIM.dmg * SIM.leg) < .01, 'leg ' + leg);
  shoot('warden', Math.atan2(1.68 - eye, 5)); assert.equal(foe.alive, false, 'a pistol to the head ends it, armour or not');
  shoot('stinger', Math.atan2(1.68 - eye, 5)); assert.equal(foe.alive, true, 'a carbine round on the helmet does not');
});

test('the wire carries the lean and walk keys', () => {
  const I = { held: W | LEAN_L | LEAN_R | WALK, edges: 0, yaw: 1, pitch: 0, swap: -1 }, a = packInput(I);
  assert.ok(checkInput(a)); const J = { edges: 0 }; applyInput(J, a); assert.equal(J.held, I.held);
  assert.equal(checkInput([1024, 0, 0, 0]), null);
});

test('the state of the body goes through capture and restore, and the same keys give the same run', () => {
  const run = c => { walk(c, 1, { heldMask: W | SHIFT }); walk(c, .4, { heldMask: W | D, edges: 1 }); };
  const a = createWalker(yard()), b = createWalker(yard()); a.reset({ x: 0, z: -10 }); b.reset({ x: 9, z: 9 });
  walk(a, .7, { heldMask: W | LEAN_R }); b.restoreState(JSON.parse(JSON.stringify(a.captureState())));
  run(a); run(b); assert.deepEqual(b.captureState(), a.captureState());
});

for (const arcade of [false, true]) test(`a whole bot match ends with a winner (${arcade ? 'arcade' : 'realistic'})`, () => {
  for (const map of ['hall', 'nuapple']) {
    const L = mapLayout(map), nav = navGrid(L.boxes), hooks = createHooks(), game = { phase: 'menu' };
    const sim = createSim({ game, L, nav, holds: findHolds(L, nav), hooks, settings: { size: 4, difficulty: 'normal', flag: true, arcade }, seed: 11 });
    let launches = 0, moves = 0; hooks.on('launch', () => launches++); hooks.on('kit', (f, k) => { if (k === 'thrust' || k === 'charge') moves++; });
    sim.newMatch({ size: 4, humans: [] });
    let n = 0; while (game.phase !== 'over' && n++ < 60 * 60 * 30) sim.tick();
    assert.equal(game.phase, 'over', `${map}: not over after ${n} ticks, ${game.score}`);
    assert.ok(Math.max(...game.score) === game.rules.toWin, `${map}: ${game.score}`);
    assert.ok(game.roundWins.length <= 2 * game.rules.toWin + 6, `${map}: ${game.roundWins.length} rounds`);
    if (!arcade) { assert.equal(launches, 0); assert.ok(game.fighters.every(f => f.stam >= 0 && f.stam <= 100)); } else assert.ok(launches > 0);
  }
});

test('bots are under the same rules: gun down at a run, sights take time, the kick moves their aim', () => {
  const L = mapLayout('hall'), nav = navGrid(L.boxes), hooks = createHooks(), game = { phase: 'menu' };
  const sim = createSim({ game, L, nav, holds: findHolds(L, nav), hooks, settings: { size: 2, difficulty: 'normal', flag: false }, seed: 5 });
  let early = 0, shots = 0, kicked = 0, fast = 0;
  hooks.on('fire', f => { shots++; if (f.raise < 1) early++; });
  sim.newMatch({ size: 2, humans: [] });
  for (let n = 0; n < 60 * 240 && game.phase !== 'over'; n++) { sim.tick(); for (const f of game.fighters) if (f.alive && !f.link && !f.push && Math.hypot(f.vx, f.vz) > SIM.speed.sprint + .3) fast++; else if (f.alive && f.brain.B.kp > .002) kicked++; }
  assert.ok(shots > 50, shots + ' shots'); assert.equal(early, 0, 'no shot with the gun down'); assert.ok(kicked > shots, 'their aim carries the kick for a while: ' + kicked); assert.equal(fast, 0, 'nobody faster than a sprint');
});

test('a slide: crouch out of a sprint carries you along the floor, low, and ends by itself; crouch at a jog is just a crouch', () => {
  const C = 64, go = (c, t, o) => walk(c, t, { weight: 0, ...o });
  const c = createWalker(yard()); c.reset({ x: 0, z: -16 }); go(c, 2, { heldMask: W | SHIFT });
  const z0 = c.state.z, stam = c.state.stam; go(c, 1 / 60, { heldMask: W | SHIFT | C });
  assert.ok(c.state.sl > 0, 'it starts'); assert.ok(c.state.stam < stam, 'it costs breath'); assert.equal(c.readPose().movement, 'slide');
  go(c, .4, { heldMask: W | SHIFT | C }); assert.ok(c.state.sl > 0 && c.state.crouch === 1 && speed(c) > SIM.speed.jog, 'still sliding, low and fast: ' + speed(c));
  go(c, 1.2, { heldMask: W | SHIFT | C }); assert.equal(c.state.sl, 0); assert.ok(c.state.z - z0 > 3 && c.state.z - z0 < 8, 'a few metres: ' + (c.state.z - z0));
  assert.ok(speed(c) <= SIM.speed.crouch + .05, 'then a crouch: ' + speed(c));
  const d = createWalker(yard()); d.reset({ x: 0, z: -16 }); go(d, 2, { heldMask: W }); go(d, .1, { heldMask: W | C }); assert.equal(d.state.sl, 0);
  const e = createWalker(yard()); e.reset({ x: 0, z: -16 }); go(e, 2, { heldMask: W | SHIFT }); go(e, .2, { heldMask: W | SHIFT | C }); go(e, 1 / 60, { heldMask: W | SHIFT | C, edges: 1 });
  assert.ok(e.state.air === 1 && e.state.sl === 0, 'a jump out of it');
});

test('a blast you live through: close in it floors you for a moment, further out it only shoves and shakes', () => {
  const d = live(); const { me, foe, game } = d; d.place(0, 0); d.run(.05);
  me.shield = 70; game.grenades.push({ id: 991, f: foe, m: { position: { x: 1.5, y: .2, z: 0 } }, vx: 0, vy: 0, vz: 0, t: .02, bounces: 9 });
  d.run(.1); assert.ok(me.alive, 'the shield takes it'); assert.ok(me.down > .8, 'floored: ' + me.down); assert.ok(me.busy, 'hands off');
  const x0 = d.ctl.state.x; me.in.held = 1; d.run(.5); assert.ok(Math.abs(d.ctl.state.vx) + Math.abs(d.ctl.state.vz) < .5, 'no walking while down'); d.run(2.5); assert.equal(me.down, 0);
  d.place(0, 0); d.run(.05); me.health = 70; me.shield = 0; game.grenades.push({ id: 992, f: foe, m: { position: { x: 4, y: .2, z: 0 } }, vx: 0, vy: 0, vz: 0, t: .02, bounces: 9 });
  d.run(.1); assert.ok(me.alive && !(me.down > 0), 'a stumble only'); assert.ok(me.flinch > .2, 'shaken: ' + me.flinch);
});

test('the rocket: one, off on what it meets, the next one thirty seconds later', () => {
  const d = duel(); d.place(0, 0); const R = PRESET.rocket ?? d.sim.game?.rules?.rocket;
  d.run(16); d.place(0, 0); d.foe.x = 9; d.foe.z = 0; d.foe.y = 0; assert.equal(d.game.phase, 'live'); const hp = d.foe.health + d.foe.shield;
  d.me.in.rocket = true; d.run(.1); assert.ok(d.me.rk > 0 && d.game.grenades.length === 0, 'the tube comes up first'); d.run(.35); assert.equal(d.game.grenades.filter(n => n.rocket).length, 1, 'in the air'); assert.ok(d.me.rocket > 29, 'the wait starts: ' + d.me.rocket);
  d.me.in.rocket = true; d.run(.05); assert.equal(d.game.grenades.filter(n => n.rocket).length, 1, 'no second one');
  d.run(.8); assert.equal(d.game.grenades.length, 0, 'gone off'); assert.equal(d.me.rk, 0, 'the tube is put away'); assert.ok(!d.foe.alive || d.foe.health + d.foe.shield < hp, 'it hurt');
});
