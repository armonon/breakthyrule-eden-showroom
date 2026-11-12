import test from "node:test";
import assert from "node:assert/strict";
import { createArena, constants as C } from "./simulation.mjs";
const makeWorld = () => ({
  bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
  spawn: { x: 0, y: 0, z: 0 },
  boxes: [],
  pages: Array.from({ length: 8 }, (_, i) => ({
    id: `p${i}`,
    title: `Page ${i}`,
    x: 0,
    y: 0,
    z: 0,
  })),
  bell: { x: 0, y: 0, z: 0 },
  exit: { x: 0, y: 0, z: 0 },
  watcherSpawn: { x: 25, y: 0, z: 25 },
});
const ticks = (a, n, keepInput = false) => {
  for (let i = 0; i < n; i++) {
    if (keepInput && i % 12 === 0)
      for (const p of a.snapshot().players)
        if (p.connected && p.status === "active")
          a.input(p.id, { ...p.input, seq: p.seq + 1 });
    a.step(C.TICK);
  }
};
const start = (a) => {
  for (const p of a.snapshot().players) a.command(p.id, { type: "ready" });
  assert.equal(a.command(a.snapshot().leader, { type: "ringBell" }).ok, true);
  ticks(a, 180);
  assert.equal(a.snapshot().phase, "hunt");
};
const patch = (a, fn) => {
  const c = a.checkpoint();
  fn(c.state);
  return createArena({ world: c.world, checkpoint: c });
};
const intent = (seq, extra = {}) => ({
  seq,
  moveX: 0,
  moveZ: 0,
  yaw: 0,
  ...extra,
});
test("solo complete lifecycle: ready bell, eight shared pages, individual escape", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  assert.equal(a.command("a", { type: "ringBell" }).ok, false);
  start(a);
  assert.equal(a.join("late").error, "round-locked");
  assert.equal(a.command("a", { type: "escape" }).ok, false);
  for (let i = 0; i < 8; i++)
    assert.equal(
      a.command("a", { type: "collectPage", pageId: `p${i}` }).ok,
      true,
    );
  assert.equal(a.command("a", { type: "escape" }).ok, true);
  assert.equal(a.snapshot().phase, "finished");
  assert.equal(a.snapshot().players[0].status, "escaped");
});
test("six player capacity, leader bell, shared pages and independent outcomes", () => {
  const a = createArena({ world: makeWorld() });
  for (let i = 0; i < 6; i++) assert.equal(a.join(`u${i}`).ok, true);
  assert.equal(a.join("extra").error, "full");
  for (let i = 0; i < 6; i++) a.command(`u${i}`, { type: "ready" });
  assert.equal(a.command("u1", { type: "ringBell" }).ok, false);
  start(a);
  for (let i = 0; i < 8; i++)
    a.command("u1", { type: "collectPage", pageId: `p${i}` });
  a.command("u0", { type: "escape" });
  assert.equal(a.snapshot().phase, "hunt");
  assert.equal(a.snapshot().pages.length, 8);
  for (let i = 1; i < 6; i++) a.command(`u${i}`, { type: "escape" });
  assert.equal(a.snapshot().phase, "finished");
});
test("reject stale, nonfinite and malformed intent without moving", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  assert.equal(a.input("a", intent(1, { moveX: 1 })).ok, true);
  assert.equal(a.input("a", intent(1)).error, "stale-sequence");
  assert.equal(a.input("a", intent(2, { moveZ: NaN })).error, "invalid-input");
  assert.equal(
    a.input("a", intent(2, { sprint: "true" })).error,
    "invalid-input",
  );
  assert.equal(a.snapshot().players[0].seq, 1);
  assert.equal(a.step(Infinity).ok, false);
  assert.equal(a.step(100).ticks, 15);
});
test("deterministic checkpoint continuation and detached snapshots", () => {
  const a = createArena({ world: makeWorld(), seed: 42 });
  a.join("a");
  a.input("a", intent(1, { moveX: 0.4, moveZ: 0.5, sprint: true }));
  ticks(a, 40);
  const b = createArena({ world: makeWorld(), checkpoint: a.checkpoint() });
  ticks(a, 50);
  ticks(b, 50);
  assert.deepEqual(a.snapshot(), b.snapshot());
  const snap = a.snapshot();
  snap.players[0].x = 1e9;
  assert.notEqual(a.snapshot().players[0].x, 1e9);
});
test("movement wall collision, sprint, crouch, jump and ceiling", () => {
  const w = makeWorld();
  w.boxes = [
    { id: "wall", minX: 2, maxX: 3, minY: 0, maxY: 5, minZ: -5, maxZ: 5 },
  ];
  const a = createArena({ world: w });
  a.join("a");
  a.input("a", intent(1, { moveX: 1, sprint: true }));
  ticks(a, 120);
  assert.ok(a.snapshot().players[0].x <= 1.701);
  a.input("a", intent(2, { jump: true }));
  ticks(a, 10);
  assert.ok(a.snapshot().players[0].y > 0.1);
  ticks(a, 90);
  assert.ok(a.snapshot().players[0].y < 0.001);
  a.input("a", intent(3, { crouch: true }));
  ticks(a, 1);
  assert.equal(a.snapshot().players[0].height, 1);
});
test("jump buffer triggers when landing and coyote permits short ledge grace", () => {
  let a = createArena({ world: makeWorld() });
  a.join("a");
  a = patch(a, (s) => {
    s.players.a.y = 0.05;
    s.players.a.vy = -2;
    s.players.a.grounded = false;
    s.players.a.coyote = 0;
  });
  a.input("a", intent(1, { jump: true }));
  ticks(a, 4);
  assert.ok(a.snapshot().players[0].vy > 0);
  a = patch(a, (s) => {
    s.players.a.y = 0.1;
    s.players.a.vy = 0;
    s.players.a.coyote = 0.1;
    s.players.a.input.jump = false;
    s.players.a.jumpHeld = false;
  });
  a.input("a", intent(2, { jump: true }));
  ticks(a, 1);
  assert.ok(a.snapshot().players[0].vy > 0);
});
test("disconnected players remain vulnerable, can reconnect only within window", () => {
  let a = createArena({ world: makeWorld() });
  a.join("a");
  a.join("b");
  start(a);
  a.disconnect("a");
  ticks(a, 10);
  assert.equal(a.join("a").ok, true);
  a.disconnect("a");
  a = patch(a, (s) => {
    s.watcher.x = s.players.a.x;
    s.watcher.z = s.players.a.z;
  });
  ticks(a, 1);
  assert.equal(a.snapshot().players.find((p) => p.id === "a").status, "caught");
  assert.equal(a.join("a").ok, false);
});
test("disconnect cancels countdown; exploration expiry releases slot and leadership", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  a.join("b");
  a.command("a", { type: "ready" });
  a.command("b", { type: "ready" });
  a.command("a", { type: "ringBell" });
  a.disconnect("a");
  assert.equal(a.snapshot().phase, "exploration");
  ticks(a, 1201);
  assert.equal(a.snapshot().leader, "b");
  assert.equal(a.snapshot().players.length, 1);
});
test("flare has ammo cooldown reload and repels without killing", () => {
  let a = createArena({ world: makeWorld() });
  a.join("a");
  start(a);
  a = patch(a, (s) => {
    s.watcher.x = 0;
    s.watcher.z = 5;
  });
  assert.equal(a.command("a", { type: "flare" }).ok, true);
  assert.ok(a.snapshot().watcher.repelled > 0);
  assert.equal(a.command("a", { type: "flare" }).ok, false);
  ticks(a, 73);
  assert.equal(a.command("a", { type: "flare" }).ok, true);
  assert.equal(a.snapshot().players[0].ammo, 0);
  assert.equal(a.command("a", { type: "reload" }).ok, true);
  assert.equal(a.command("a", { type: "flare" }).ok, false);
  ticks(a, 121);
  assert.equal(a.snapshot().players[0].ammo, 1);
  assert.equal(a.snapshot().players[0].reserve, 0);
  assert.ok(a.snapshot().watcher);
});
test("walls obstruct flare; solid ceiling prevents capture", () => {
  const w = makeWorld();
  w.boxes = [
    { id: "wall", minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: 2, maxZ: 3 },
  ];
  let a = createArena({ world: w });
  a.join("a");
  start(a);
  a = patch(a, (s) => {
    s.watcher.x = 0;
    s.watcher.z = 5;
  });
  a.command("a", { type: "flare" });
  assert.equal(a.snapshot().watcher.repelled, 0);
  const roof = makeWorld();
  roof.spawn.y = 3;
  roof.bell.y = 3;
  roof.boxes = [
    { id: "ceiling", minX: -5, maxX: 5, minY: 2, maxY: 3, minZ: -5, maxZ: 5 },
  ];
  a = createArena({ world: roof });
  a.join("a");
  start(a);
  a = patch(a, (s) => {
    s.watcher.x = 0;
    s.watcher.y = 0;
    s.watcher.z = 0;
  });
  ticks(a, 120);
  assert.equal(a.snapshot().players[0].status, "active");
});
test("vault/hang/mantle require ledge, blocked overhead rejected, drop and recovery", () => {
  const w = makeWorld();
  w.autoImpactRagdoll = true;
  w.boxes = [
    { id: "ledge", minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: 0.7, maxZ: 2 },
  ];
  let a = createArena({ world: w });
  a.join("a");
  assert.equal(a.command("a", { type: "hang" }).ok, true);
  assert.equal(a.snapshot().players[0].mode, "hang");
  assert.equal(a.command("a", { type: "drop" }).ok, true);
  assert.equal(a.command("a", { type: "vault" }).ok, true);
  assert.equal(a.snapshot().players[0].y, 1);
  a = patch(a, (s) => {
    Object.assign(s.players.a, { x: 5, y: 6, z: 5, vy: -11 });
  });
  ticks(a, 40);
  assert.equal(a.snapshot().players[0].mode, "ragdoll");
  assert.equal(a.command("a", { type: "recover" }).ok, false);
  ticks(a, 80);
  assert.equal(a.snapshot().players[0].mode, "walk");
});
test("watcher follows navigation around cover and cannot cross walls", () => {
  const w = makeWorld();
  w.spawn = { x: 0, y: 0, z: 0 };
  w.watcherSpawn = { x: 0, y: 0, z: 8 };
  w.boxes = [
    { id: "wall", minX: -2, maxX: 2, minY: 0, maxY: 4, minZ: 3, maxZ: 4 },
  ];
  w.nav = {
    nodes: [
      { id: "a", x: 0, y: 0, z: 8 },
      { id: "b", x: 3, y: 0, z: 8 },
      { id: "c", x: 3, y: 0, z: 1 },
      { id: "d", x: 0, y: 0, z: 0 },
    ],
    links: [
      ["a", "b"],
      ["b", "c"],
      ["c", "d"],
    ],
  };
  const a = createArena({ world: w });
  a.join("a");
  start(a);
  ticks(a, 400);
  assert.equal(a.snapshot().players[0].status, "caught");
});
test("grounded stair assist climbs .4m steps and crouch cannot stand into ceiling", () => {
  const w = makeWorld();
  w.boxes = [
    { id: "step", minX: -2, maxX: 2, minY: 0, maxY: 0.4, minZ: 1, maxZ: 3 },
  ];
  const a = createArena({ world: w });
  a.join("a");
  a.input("a", intent(1, { moveZ: 1 }));
  ticks(a, 35);
  assert.ok(a.snapshot().players[0].y >= 0.399);
  const w2 = makeWorld();
  w2.boxes = [
    { id: "roof", minX: -2, maxX: 2, minY: 1.15, maxY: 2, minZ: 1, maxZ: 4 },
  ];
  const b = createArena({ world: w2 });
  b.join("a");
  b.input("a", intent(1, { moveZ: 1, crouch: true }));
  ticks(b, 70, true);
  assert.ok(b.snapshot().players[0].z > 1);
  b.input("a", intent(b.snapshot().players[0].seq + 1));
  ticks(b, 1);
  assert.equal(b.snapshot().players[0].height, 1);
});
test("bail is opt-in recovery, retry resets exploration only, permanent leave releases slot", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  a.input("a", intent(1, { moveX: 1 }));
  ticks(a, 30);
  a.input("a", intent(2));
  assert.equal(a.command("a", { type: "retry" }).ok, true);
  assert.equal(a.snapshot().players[0].x, 0);
  assert.equal(a.command("a", { type: "bail" }).ok, true);
  assert.equal(a.command("a", { type: "recover" }).ok, false);
  ticks(a, 37);
  assert.equal(a.snapshot().players[0].mode, "walk");
  a.join("b");
  a.disconnect("b", { permanent: true });
  assert.equal(a.snapshot().players.length, 1);
  start(a);
  assert.equal(a.command("a", { type: "retry" }).ok, false);
  a.disconnect("a", { permanent: true });
  assert.equal(a.snapshot().phase, "finished");
});
test("invalid identifiers and bad world reject; hunt reconnect expiry finishes", () => {
  assert.throws(() => createArena({ world: { ...makeWorld(), pages: [] } }));
  const a = createArena({ world: makeWorld() });
  assert.equal(a.join("toString").ok, false);
  a.join("a");
  start(a);
  a.disconnect("a");
  ticks(a, 1201);
  assert.equal(a.snapshot().phase, "finished");
  assert.equal(a.join("a").ok, false);
});
test("authored elevated nav climbs stairs to roof instead of capturing through its base", () => {
  const w = makeWorld();
  w.spawn = { x: 0, y: 1.2, z: 4 };
  w.bell = { ...w.spawn };
  w.watcherSpawn = { x: 0, y: 0, z: 0 };
  w.boxes = [
    { id: "s1", minX: -1, maxX: 1, minY: 0, maxY: 0.4, minZ: 1, maxZ: 1.7 },
    { id: "s2", minX: -1, maxX: 1, minY: 0, maxY: 0.8, minZ: 1.7, maxZ: 2.4 },
    { id: "roof", minX: -2, maxX: 2, minY: 0, maxY: 1.2, minZ: 2.4, maxZ: 5 },
  ];
  w.nav = {
    nodes: [
      { id: "a", x: 0, y: 0, z: 0 },
      { id: "b", x: 0, y: 0.4, z: 1.35 },
      { id: "c", x: 0, y: 0.8, z: 2.05 },
      { id: "d", x: 0, y: 1.2, z: 3 },
    ],
    links: [
      ["a", "b"],
      ["b", "c"],
      ["c", "d"],
    ],
  };
  const a = createArena({ world: w });
  a.join("a");
  start(a);
  ticks(a, 180);
  assert.equal(a.snapshot().players[0].status, "caught");
  assert.ok(a.snapshot().watcher.y >= 1.19);
});
test("input action rejects atomically without consuming sequence or mutating intent", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  a.input("a", intent(1));
  const before = a.snapshot();
  for (const action of ["unknown", "bail", "ready", null, undefined]) {
    assert.equal(
      a.input("a", intent(2, { moveX: 1, jump: true, action })).error,
      "actions-require-command",
    );
    assert.deepEqual(a.snapshot(), before);
  }
  assert.equal(a.input("a", intent(2, { moveX: 1 })).ok, true);
});
test("missing input neutralizes movement after .4s and fresh input resumes it", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  a.input("a", intent(1, { moveX: 1, sprint: true }));
  ticks(a, 25);
  const stopped = a.snapshot().players[0];
  assert.equal(stopped.input.moveX, 0);
  assert.ok(
    stopped.x > 1 && stopped.x <= C.SPRINT_SPEED * C.INPUT_TIMEOUT + 0.01,
  );
  ticks(a, 120);
  assert.equal(a.snapshot().players[0].x, stopped.x);
  a.input("a", intent(2, { moveX: 1 }));
  ticks(a, 1);
  assert.ok(a.snapshot().players[0].x > stopped.x);
});
test("held jump does not retrigger after input timeout; release and fresh press do", () => {
  const a = createArena({ world: makeWorld() });
  a.join("a");
  a.input("a", intent(1, { jump: true }));
  ticks(a, 90);
  assert.ok(a.snapshot().players[0].y < 0.001);
  a.input("a", intent(2, { jump: true }));
  ticks(a, 5);
  assert.ok(a.snapshot().players[0].y < 0.001);
  a.input("a", intent(3, { jump: false }));
  a.input("a", intent(4, { jump: true }));
  ticks(a, 5);
  assert.ok(a.snapshot().players[0].y > 0.1);
});
test("bail and successful parkour cancel reload without consuming reserve", () => {
  for (const action of ["bail", "hang", "vault"]) {
    const w = makeWorld();
    w.boxes = [
      { id: "ledge", minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: 0.7, maxZ: 2 },
    ];
    let a = createArena({ world: w });
    a.join("a");
    a = patch(a, (s) => {
      s.players.a.ammo = 0;
    });
    assert.equal(a.command("a", { type: "reload" }).ok, true);
    assert.equal(a.command("a", { type: action }).ok, true);
    assert.equal(a.snapshot().players[0].reloadUntil, 0);
    ticks(a, 121);
    assert.equal(a.snapshot().players[0].ammo, 0);
    assert.equal(a.snapshot().players[0].reserve, 1);
  }
});
test("ragdoll and hanging deny reload and flare without changing ammo", () => {
  for (const mode of ["ragdoll", "hang"]) {
    let a = createArena({ world: makeWorld() });
    a.join("a");
    a = patch(a, (s) => {
      s.phase = "hunt";
      s.players.a.mode = mode;
      s.players.a.ammo = 1;
    });
    assert.equal(a.command("a", { type: "reload" }).ok, false);
    assert.equal(a.command("a", { type: "flare" }).ok, false);
    assert.equal(a.snapshot().players[0].ammo, 1);
  }
});
test("bail preserves airborne momentum; recovery cannot stop a fall midair", () => {
  let a = createArena({ world: makeWorld() });
  a.join("a");
  a = patch(a, (s) => {
    Object.assign(s.players.a, { y: 15, vy: 2, vx: 3, vz: 0 });
  });
  a.command("a", { type: "bail" });
  assert.equal(a.snapshot().players[0].vy, 2);
  ticks(a, 40);
  let p = a.snapshot().players[0];
  assert.equal(p.mode, "ragdoll");
  assert.ok(p.x > 1);
  assert.ok(p.y > 2);
  const vy = p.vy;
  assert.equal(a.command("a", { type: "recover" }).ok, false);
  assert.equal(a.snapshot().players[0].vy, vy);
  ticks(a, 200);
  assert.equal(a.snapshot().players[0].mode, "walk");
});
test("ragdoll cannot recover into overhead cover even when grounded and settled", () => {
  const w = makeWorld();
  w.boxes = [
    { id: "roof", minX: 2, maxX: 5, minY: 1.1, maxY: 2, minZ: -2, maxZ: 2 },
  ];
  let a = createArena({ world: w });
  a.join("a");
  a = patch(a, (s) => {
    Object.assign(s.players.a, {
      x: 3,
      y: 0,
      mode: "ragdoll",
      modeUntil: 0,
      vy: 0,
      vx: 0,
      vz: 0,
    });
  });
  ticks(a, 90);
  assert.equal(a.snapshot().players[0].mode, "ragdoll");
  assert.equal(a.command("a", { type: "recover" }).ok, false);
  a = patch(a, (s) => {
    s.players.a.x = 0;
  });
  assert.equal(a.command("a", { type: "recover" }).ok, true);
  assert.equal(a.snapshot().players[0].height, C.HEIGHT);
});
test("successful mantle clears restored reload and interruption also guards completion tick", () => {
  const w = makeWorld();
  w.boxes = [
    { id: "ledge", minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: 0.7, maxZ: 2 },
  ];
  let a = createArena({ world: w });
  a.join("a");
  a.command("a", { type: "hang" });
  a = patch(a, (s) => {
    s.players.a.reloadUntil = 1;
    s.players.a.ammo = 0;
  });
  assert.equal(a.command("a", { type: "mantle" }).ok, true);
  assert.equal(a.snapshot().players[0].reloadUntil, 0);
  a = patch(a, (s) => {
    s.players.a.mode = "ragdoll";
    s.players.a.reloadUntil = 0.001;
  });
  ticks(a, 1);
  assert.equal(a.snapshot().players[0].ammo, 0);
  assert.equal(a.snapshot().players[0].reloadUntil, 0);
});
