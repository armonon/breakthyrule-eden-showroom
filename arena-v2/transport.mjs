import { createArena } from "./simulation.mjs";
import { arenaWorld } from "./world.mjs";
export function soloTransport(name = "Wanderer") {
  const sim = createArena({ world: arenaWorld }),
    id = "solo";
  sim.join(id, { name });
  return {
    kind: "solo",
    id,
    code: "SOLO",
    step: (dt) => sim.step(dt),
    snapshot: () => sim.snapshot(),
    input: (i) => sim.input(id, i),
    command: (c) => sim.command(id, c),
    close() {},
    checkpoint: () => sim.checkpoint(),
  };
}
export async function roomTransport(mode, { name, code, onError = () => {} }) {
  let token = "",
    id = "",
    closed = false,
    snapshot = null,
    inFlight = false,
    latest = null,
    jumpQueued = false,
    jumpRelease = false,
    previousJump = false;
  const controller = new AbortController();
  async function request(path, body) {
    const r = await fetch("/api/arena-v2/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        "X-Arena-Version": "2",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    let data;
    try {
      data = await r.json();
    } catch {
      throw Error(
        "Local room server is unavailable. Start the arena service or choose solo.",
      );
    }
    if (!r.ok) throw Error(data.error || `Request failed (${r.status})`);
    return data;
  }
  const result = await request(mode === "create" ? "rooms" : "join", {
    name,
    code,
  });
  token = result.token;
  id = result.playerId;
  snapshot = result.snapshot;
  code = result.code;
  let failures = 0;
  async function poll() {
    if (closed || inFlight) return;
    inFlight = true;
    try {
      if (latest) {
        const input = { ...latest, jump: false };
        latest = null;
        if (jumpRelease) {
          input.jump = false;
          jumpRelease = false;
        } else if (jumpQueued) {
          input.jump = true;
          jumpQueued = false;
          jumpRelease = true;
        }
        try {
          await request("input", { input });
        } catch (e) {
          if (e.name === "AbortError") throw e;
        }
      }
      const value = await request("state");
      snapshot = value.snapshot || value;
      failures = 0;
    } catch (e) {
      if (e.name !== "AbortError") {
        failures++;
        onError(
          failures > 2
            ? "Connection interrupted. Your character remains vulnerable; retry the connection."
            : e.message,
        );
      }
    } finally {
      inFlight = false;
    }
  }
  const timer = setInterval(poll, 50);
  return {
    kind: "room",
    id,
    code,
    step() {},
    snapshot: () => snapshot,
    input(i) {
      if (i.jump && !previousJump) jumpQueued = true;
      previousJump = !!i.jump;
      latest = i;
    },
    async command(command) {
      try {
        const result = await request("action", { command });
        if (result.snapshot) snapshot = result.snapshot;
        return result;
      } catch (e) {
        return { ok: false, error: e.message };
      }
    },
    async close() {
      clearInterval(timer);
      closed = true;
      try {
        await request("leave", {});
      } catch {}
      controller.abort();
    },
    get connected() {
      return failures < 3;
    },
  };
}
