/** Loopback-only, ephemeral local demo. Not a production identity or lease service. */
import http from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROTOCOL_VERSION = "2";
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const hash = (value) => createHash("sha256").update(value).digest("hex");
const failure = (status, message) =>
  Object.assign(new Error(message), { status });
const object = (value) =>
  value && typeof value === "object" && !Array.isArray(value);
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

async function jsonBody(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || ""))
    throw failure(415, "JSON content type required");
  if (+req.headers["content-length"] > 4096)
    throw failure(413, "Request too large");
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 4096) throw failure(413, "Request too large");
    chunks.push(chunk);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw failure(400, "Invalid JSON");
  }
  if (!object(body)) throw failure(400, "JSON object required");
  return body;
}

export async function createArenaService(options = {}) {
  if (options.mode === "production" || process.env.NODE_ENV === "production") {
    throw new Error(
      "Production startup refused: verified identity adapter and persistent single-session leases are not implemented. This service is local-demo only.",
    );
  }
  const createArena =
    options.createArena ||
    (await import("../arena-v2/simulation.mjs")).createArena;
  const world =
    options.world || (await import("../arena-v2/world.mjs")).arenaWorld;
  const root = await realpath(options.root || ROOT);
  const snapshotFor = (arena, id) => {
    const { world, ...snapshot } = arena.snapshot(id);
    return { ...snapshot, worldVersion: world?.version ?? 1 };
  };
  const now = options.now || Date.now;
  const rooms = new Map(),
    sessions = new Map(),
    buckets = new Map();
  const sessionTTL = options.sessionTTL ?? 60_000;
  const roomTTL = options.roomTTL ?? 120_000;
  const maxRooms = options.maxRooms ?? 64;
  let accumulator = 0,
    lastTick = now();
  const send = (res, status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(body));
  };
  function detach(key) {
    const session = sessions.get(key);
    if (!session) return;
    const room = rooms.get(session.code);
    if (room) {
      room.arena.disconnect(session.playerId, { permanent: true });
      room.members.delete(key);
      room.lastUsed = now();
    }
    sessions.delete(key);
  }
  function tick() {
    const time = now();
    accumulator += Math.max(0, Math.min((time - lastTick) / 1000, 0.1));
    lastTick = time;
    let steps = 0;
    while (accumulator >= 1 / 60 && steps++ < 6) {
      for (const room of rooms.values()) room.arena.step(1 / 60);
      accumulator -= 1 / 60;
    }
    for (const [key, session] of sessions)
      if (time - session.seen > sessionTTL) detach(key);
    for (const [code, room] of rooms)
      if (!room.members.size && time - room.lastUsed > roomTTL)
        rooms.delete(code);
    for (const [key, bucket] of buckets)
      if (time - bucket.start > 60_000) buckets.delete(key);
  }
  function rateLimit(key, limit) {
    let bucket = buckets.get(key);
    if (!bucket || now() - bucket.start >= 10_000) {
      bucket = { start: now(), count: 0 };
      buckets.set(key, bucket);
    }
    if (++bucket.count > limit)
      throw failure(429, "Rate limit exceeded; retry later");
  }
  function authenticate(req) {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(
      req.headers.authorization || "",
    );
    const key = match && hash(match[1]);
    const session = key && sessions.get(key);
    if (!session || now() - session.seen > sessionTTL) {
      if (session) detach(key);
      throw failure(401, "Session expired or invalid");
    }
    session.seen = now();
    rateLimit(`session:${key}`, 1000);
    return { session, key, room: rooms.get(session.code) };
  }
  function addPlayer(room, code, body) {
    if (room.members.size >= 6)
      throw failure(409, "Room is full (six players maximum)");
    if (
      typeof body.name !== "string" ||
      !body.name.trim() ||
      body.name.trim().length > 24 ||
      /[\x00-\x1f\x7f]/.test(body.name)
    )
      throw failure(400, "Name must be 1–24 printable characters");
    const token = randomBytes(32).toString("hex"),
      key = hash(token),
      playerId = randomBytes(12).toString("hex");
    const result = room.arena.join(playerId, { name: body.name.trim() });
    if (result?.ok === false)
      throw failure(409, result.error || "Unable to join");
    room.members.add(key);
    room.lastUsed = now();
    sessions.set(key, { code, playerId, seen: now(), sequence: -1 });
    return {
      token,
      playerId,
      code,
      snapshot: snapshotFor(room.arena, playerId),
      mode: "local-demo",
      version: PROTOCOL_VERSION,
    };
  }
  const server = http.createServer(async (req, res) => {
    try {
      const address = server.address();
      const allowedHosts = [
        `127.0.0.1:${address.port}`,
        `localhost:${address.port}`,
      ];
      if (!allowedHosts.includes(req.headers.host))
        throw failure(403, "Invalid local host");
      if (
        req.headers.origin &&
        !allowedHosts.some((host) => req.headers.origin === `http://${host}`)
      )
        throw failure(403, "Cross-origin requests denied");
      if (req.headers["sec-fetch-site"] === "cross-site")
        throw failure(403, "Cross-site requests denied");
      const url = new URL(req.url, `http://${req.headers.host}`);
      if (url.pathname.startsWith("/api/")) {
        if (req.headers["x-arena-version"] !== PROTOCOL_VERSION)
          throw failure(
            426,
            "Client version mismatch; X-Arena-Version: 2 required",
          );
        rateLimit(`ip:${req.socket.remoteAddress}`, 6000);
        const route = url.pathname;
        if (
          req.method === "POST" &&
          (route === "/api/arena-v2/rooms" || route === "/api/arena-v2/join")
        ) {
          rateLimit(`join:${req.socket.remoteAddress}`, 30);
          const body = await jsonBody(req);
          if (route.endsWith("/rooms")) {
            if (rooms.size >= maxRooms)
              throw failure(503, "Local room capacity reached");
            let code;
            do {
              code = randomBytes(6).toString("hex").toUpperCase();
            } while (rooms.has(code));
            const room = {
              arena: createArena({ world }),
              members: new Set(),
              lastUsed: now(),
            };
            const result = addPlayer(room, code, body);
            rooms.set(code, room);
            return send(res, 201, result);
          }
          const code =
            typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
          const room = rooms.get(code);
          if (!room) throw failure(404, "Room not found");
          return send(res, 200, addPlayer(room, code, body));
        }
        const { session, key, room } = authenticate(req);
        if (req.method === "GET" && route === "/api/arena-v2/state")
          return send(res, 200, {
            snapshot: snapshotFor(room.arena, session.playerId),
            code: session.code,
            mode: "local-demo",
            version: PROTOCOL_VERSION,
          });
        if (req.method === "POST" && route === "/api/arena-v2/leave") {
          await jsonBody(req);
          detach(key);
          return send(res, 200, { ok: true });
        }
        if (req.method === "POST" && route === "/api/arena-v2/input") {
          const { input } = await jsonBody(req);
          if (
            !object(input) ||
            !Number.isSafeInteger(input.seq) ||
            input.seq < 0
          )
            throw failure(400, "Input requires a nonnegative safe integer seq");
          if (input.seq <= session.sequence)
            throw failure(409, "Stale input sequence");
          const result = room.arena.input(session.playerId, input);
          if (result?.ok === false)
            throw failure(400, result.error || "Invalid input");
          session.sequence = input.seq;
          return send(res, 200, { ok: true, ack: input.seq });
        }
        if (req.method === "POST" && route === "/api/arena-v2/action") {
          rateLimit(`action:${key}`, 100);
          const { command } = await jsonBody(req);
          if (!object(command)) throw failure(400, "Command object required");
          const result = room.arena.command(session.playerId, command);
          if (result?.ok === false)
            throw failure(400, result.error || "Invalid command");
          return send(res, 200, {
            ok: true,
            result: result ?? null,
            snapshot: snapshotFor(room.arena, session.playerId),
          });
        }
        throw failure(404, "Unknown API route");
      }
      if (!["GET", "HEAD"].includes(req.method))
        throw failure(405, "Method not allowed");
      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        throw failure(400, "Invalid path");
      }
      if (
        pathname.includes("\\") ||
        pathname.includes("\0") ||
        pathname
          .split("/")
          .some(
            (segment) =>
              segment.startsWith(".") ||
              ["server", "node_modules", "docs", "tools"].includes(segment),
          )
      )
        throw failure(403, "Path denied");
      if (
        pathname === "/" ||
        pathname === "/showroom" ||
        pathname === "/showroom/"
      )
        pathname = "/index.html";
      if (["/arena", "/arena/", "/arena-v2/"].includes(pathname))
        pathname = "/arena-v2/index.html";
      const candidate = path.resolve(root, "." + pathname);
      if (!candidate.startsWith(root + path.sep))
        throw failure(403, "Path denied");
      const resolved = await realpath(candidate).catch(() => {
        throw failure(404, "File not found");
      });
      if (
        !resolved.startsWith(root + path.sep) ||
        path
          .relative(root, resolved)
          .split(path.sep)
          .some(
            (segment) =>
              segment.startsWith(".") ||
              ["server", "node_modules", "docs", "tools"].includes(segment),
          )
      )
        throw failure(403, "Path denied");
      const mime = MIME[path.extname(resolved)];
      if (!mime || !(await stat(resolved)).isFile())
        throw failure(404, "File not found");
      const content = await readFile(resolved);
      res.writeHead(200, {
        "Content-Type": mime,
        "Content-Length": content.length,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : content);
    } catch (error) {
      if (!res.headersSent)
        send(res, error.status || 500, {
          error: error.status ? error.message : "Internal service error",
        });
      else res.end();
    }
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  server.keepAliveTimeout = 3000;
  const timer = setInterval(tick, 1000 / 60);
  timer.unref();
  server.on("close", () => clearInterval(timer));
  return {
    server,
    tick,
    async listen(port = 8788) {
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", () => {
          server.removeListener("error", reject);
          resolve();
        });
      });
      return `http://127.0.0.1:${server.address().port}`;
    },
    async close() {
      clearInterval(timer);
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      });
    },
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const index = process.argv.indexOf("--port");
  const port = index < 0 ? 8788 : Number(process.argv[index + 1]);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid --port");
  const service = await createArenaService();
  const url = await service.listen(port);
  console.log(
    `Arena v2 LOCAL DEMO: ${url}/arena-v2/ (ephemeral identities and rooms; no production account authentication)`,
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      await service.close();
      process.exit(0);
    });
}
