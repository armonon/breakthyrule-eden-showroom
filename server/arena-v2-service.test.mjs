import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import os from "node:os";
import http from "node:http";
import path from "node:path";
import { createArenaService } from "./arena-v2-service.mjs";

function fakeArena() {
  const players = new Map();
  let steps = 0;
  return {
    join(id, { name }) {
      players.set(id, { id, name });
      return { ok: true };
    },
    input(id, input) {
      if (input.bad) return { ok: false, error: "Invalid input" };
      players.get(id).seq = input.seq;
      return { ok: true };
    },
    command(id, command) {
      return command.type === "ready"
        ? { ok: true }
        : { ok: false, error: "Unknown command" };
    },
    disconnect(id) {
      players.delete(id);
    },
    step() {
      steps++;
    },
    snapshot() {
      return { players: [...players.values()], steps };
    },
  };
}
async function setup(t, options = {}) {
  const service = await createArenaService({
    createArena: fakeArena,
    world: {},
    ...options,
  });
  const base = await service.listen(0);
  t.after(() => service.close());
  const request = async (route, body, token, headers = {}) => {
    const response = await fetch(base + "/api/arena-v2/" + route, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "X-Arena-Version": "2",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  return { service, base, request };
}
test("private six-player rooms, sequences, commands, leave and isolation", async (t) => {
  const { request } = await setup(t);
  const owner = await request("rooms", { name: "Owner" });
  assert.equal(owner.status, 201);
  assert.equal(owner.body.mode, "local-demo");
  assert.match(owner.body.code, /^[A-F0-9]{12}$/);
  const peers = [];
  for (let i = 0; i < 5; i++)
    peers.push(
      await request("join", { code: owner.body.code, name: `Peer ${i}` }),
    );
  assert.ok(peers.every((peer) => peer.status === 200));
  assert.equal(
    (await request("join", { code: owner.body.code, name: "Seven" })).status,
    409,
  );
  assert.equal(
    (await request("state", undefined, owner.body.token)).body.snapshot.players
      .length,
    6,
  );
  const other = await request("rooms", { name: "Elsewhere" });
  assert.equal(other.body.snapshot.players.length, 1);
  assert.equal(
    (await request("input", { input: { seq: 1 } }, owner.body.token)).status,
    200,
  );
  assert.equal(
    (await request("input", { input: { seq: 1 } }, owner.body.token)).status,
    409,
  );
  assert.equal(
    (await request("input", { input: { seq: 2, bad: true } }, owner.body.token))
      .status,
    400,
  );
  assert.equal(
    (await request("input", { input: { seq: 2 } }, owner.body.token)).status,
    200,
  );
  assert.equal(
    (
      await request(
        "action",
        { command: { type: "unknown" } },
        owner.body.token,
      )
    ).status,
    400,
  );
  assert.equal(
    (await request("action", { command: { type: "ready" } }, owner.body.token))
      .status,
    200,
  );
  assert.equal((await request("leave", {}, peers[0].body.token)).status, 200);
  assert.equal(
    (await request("state", undefined, peers[0].body.token)).status,
    401,
  );
  assert.equal(
    (await request("join", { code: owner.body.code, name: "Replacement" }))
      .status,
    200,
  );
  assert.equal((await request("state")).status, 401);
});
test("version, origin, host, names, body limit and capacity fail safely", async (t) => {
  const { request, base } = await setup(t, { maxRooms: 1 });
  assert.equal(
    (
      await request("rooms", { name: "x" }, undefined, {
        "X-Arena-Version": "1",
      })
    ).status,
    426,
  );
  assert.equal(
    (
      await request("rooms", { name: "x" }, undefined, {
        Origin: "https://evil.example",
      })
    ).status,
    403,
  );
  const badHostStatus = await new Promise((resolve) => {
    http.get(base + "/", { headers: { Host: "evil.example" } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    });
  });
  assert.equal(badHostStatus, 403);
  assert.equal((await request("rooms", { name: "" })).status, 400);
  assert.equal(
    (await request("rooms", { name: "x".repeat(5000) })).status,
    413,
  );
  const invalid = await fetch(base + "/api/arena-v2/rooms", {
    method: "POST",
    headers: { "X-Arena-Version": "2", "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(invalid.status, 400);
  assert.equal((await request("rooms", { name: "x" })).status, 201);
  assert.equal((await request("rooms", { name: "y" })).status, 503);
});
test("bounded ticks and expired sessions/empty rooms are cleaned up", async (t) => {
  let time = 1000;
  const { request, service } = await setup(t, {
    now: () => time,
    sessionTTL: 1000,
    roomTTL: 1000,
    maxRooms: 1,
  });
  const owner = (await request("rooms", { name: "x" })).body;
  time += 500;
  service.tick();
  const state = await request("state", undefined, owner.token);
  assert.ok(state.body.snapshot.steps <= 6);
  time += 1001;
  service.tick();
  assert.equal((await request("state", undefined, owner.token)).status, 401);
  time += 1001;
  service.tick();
  assert.equal(
    (await request("join", { name: "x", code: owner.code })).status,
    404,
  );
  assert.equal((await request("rooms", { name: "new" })).status, 201);
});
test("join rate limit protects local room allocation", async (t) => {
  const { request } = await setup(t);
  for (let i = 0; i < 30; i++)
    assert.equal(
      (await request("join", { code: "missing", name: "x" })).status,
      404,
    );
  assert.equal(
    (await request("join", { code: "missing", name: "x" })).status,
    429,
  );
});
test("static serving denies secrets, backend source, traversal and symlink escapes", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arena-static-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "arena-v2"));
  await writeFile(path.join(root, "arena-v2/index.html"), "<h1>Demo</h1>");
  await writeFile(path.join(root, "index.html"), "<h1>Eden</h1>");
  await symlink("/etc/passwd", path.join(root, "escape.js"));
  const { base } = await setup(t, { root });
  assert.equal(await (await fetch(base + "/")).text(), "<h1>Eden</h1>");
  assert.equal(await (await fetch(base + "/arena/")).text(), "<h1>Demo</h1>");
  assert.equal((await fetch(base + "/arena-v2/")).status, 200);
  for (const item of [
    "/server/arena.mjs",
    "/.git/config",
    "/%2egit/config",
    "/escape.js",
    "/%2e%2e/etc/passwd",
  ]) {
    const response = await fetch(base + item);
    assert.ok(
      [403, 404].includes(response.status),
      `${item}: ${response.status}`,
    );
  }
});
test("production mode fails closed", async () => {
  await assert.rejects(
    () =>
      createArenaService({
        mode: "production",
        createArena: fakeArena,
        world: {},
      }),
    /Production startup refused/,
  );
});
test("real shared simulation accepts sequenced intent and rejects invalid authority changes", async (t) => {
  const service = await createArenaService();
  const base = await service.listen(0);
  t.after(() => service.close());
  const post = async (route, body, token) => {
    const response = await fetch(base + "/api/arena-v2/" + route, {
      method: "POST",
      headers: {
        "X-Arena-Version": "2",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  const owner = await post("rooms", { name: "Authority test" });
  assert.equal(owner.status, 201);
  assert.equal(owner.body.snapshot.players.length, 1);
  const valid = await post(
    "input",
    { input: { seq: 0, moveX: 1, moveZ: 0, yaw: 0 } },
    owner.body.token,
  );
  assert.equal(valid.status, 200);
  assert.equal(
    (
      await post(
        "input",
        { input: { seq: 1, moveX: 999, moveZ: 0, yaw: 0 } },
        owner.body.token,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await post(
        "action",
        { command: { type: "teleport", x: 99 } },
        owner.body.token,
      )
    ).status,
    400,
  );
  for (let i = 0; i < 5; i++)
    assert.equal(
      (await post("join", { name: `Guest ${i}`, code: owner.body.code }))
        .status,
      200,
    );
  assert.equal((await post("leave", {}, owner.body.token)).status, 200);
  assert.equal(
    (await post("join", { name: "Replacement", code: owner.body.code })).status,
    200,
  );
});
