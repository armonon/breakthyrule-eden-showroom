import test from "node:test";
import assert from "node:assert/strict";
import { roomTransport, soloTransport } from "./transport.mjs";
const initial = {
  phase: "exploration",
  players: [{ id: "p", status: "active" }],
  collected: [],
};
async function harness(run) {
  const oldFetch = globalThis.fetch,
    oldSet = globalThis.setInterval,
    oldClear = globalThis.clearInterval;
  let poll,
    requests = [],
    state = structuredClone(initial),
    rejectInput = false;
  globalThis.setInterval = (fn) => {
    poll = fn;
    return 1;
  };
  globalThis.clearInterval = () => {};
  globalThis.fetch = async (url, options) => {
    const path = url.split("/").pop(),
      body = options.body ? JSON.parse(options.body) : null;
    requests.push({ path, body, headers: options.headers });
    const data =
      path === "rooms"
        ? {
            token: "t",
            playerId: "p",
            code: "ABC",
            snapshot: structuredClone(state),
          }
        : path === "state"
          ? { snapshot: structuredClone(state) }
          : path === "action"
            ? { ok: true, snapshot: structuredClone(state) }
            : path === "input" && rejectInput
              ? { error: "inactive" }
              : { ok: true };
    return { ok: !(path === "input" && rejectInput), json: async () => data };
  };
  try {
    const transport = await roomTransport("create", { name: "Test" });
    await run({
      transport,
      poll: () => poll(),
      requests,
      setState: (s) => (state = s),
      reject: () => (rejectInput = true),
    });
    await transport.close();
  } finally {
    globalThis.fetch = oldFetch;
    globalThis.setInterval = oldSet;
    globalThis.clearInterval = oldClear;
  }
}
test("room state continues after inactive input rejection", async () => {
  await harness(async (h) => {
    h.reject();
    h.setState({ phase: "finished", players: [{ id: "p", status: "caught" }] });
    h.transport.input({ seq: 1, jump: false });
    await h.poll();
    assert.equal(h.transport.snapshot().phase, "finished");
  });
});
test("action applies authoritative snapshot", async () => {
  await harness(async (h) => {
    h.setState({ phase: "countdown" });
    await h.transport.command({ type: "ringBell" });
    assert.equal(h.transport.snapshot().phase, "countdown");
  });
});
test("touch jump survives input coalescing and release is sent", async () => {
  await harness(async (h) => {
    h.transport.input({ seq: 1, jump: true });
    h.transport.input({ seq: 2, jump: false });
    await h.poll();
    h.transport.input({ seq: 3, jump: false });
    await h.poll();
    assert.deepEqual(
      h.requests
        .filter((r) => r.path === "input")
        .map((r) => r.body.input.jump),
      [true, false],
    );
  });
});
test("held jump is not converted to repeated presses", async () => {
  await harness(async (h) => {
    for (let i = 1; i < 5; i++) {
      h.transport.input({ seq: i, jump: true });
      await h.poll();
    }
    const values = h.requests
      .filter((r) => r.path === "input")
      .map((r) => r.body.input.jump);
    assert.deepEqual(values, [true, false, false, false]);
  });
});
test("protocol header present and token not exposed on interface", async () => {
  await harness(async (h) => {
    await h.poll();
    assert.equal(h.requests[0].headers["X-Arena-Version"], "2");
    assert.equal(h.transport.token, undefined);
  });
});
test("solo uses same shared simulation with explicit bell", () => {
  const t = soloTransport();
  assert.equal(t.snapshot().phase, "exploration");
  t.step(1 / 60);
  assert.equal(t.snapshot().phase, "exploration");
});
