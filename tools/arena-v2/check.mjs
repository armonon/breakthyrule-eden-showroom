import { readFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const base = new URL("../../", import.meta.url);
for (const name of await readdir(new URL("arena-v2/", base))) {
  if (name.endsWith(".mjs")) {
    const r = spawnSync(
      process.execPath,
      ["--check", new URL("arena-v2/" + name, base).pathname],
      { stdio: "inherit" },
    );
    assert.equal(r.status, 0, name);
  }
}
const html = await readFile(new URL("arena-v2/index.html", base), "utf8");
assert(
  !/garment|librarian|stemdeck|room\.js|app\.js/.test(html),
  "Arena must not load Eden-only assets",
);
const renderer = await readFile(new URL("arena-v2/renderer.mjs", base), "utf8");
assert(
  renderer.includes("../assets/arena-v2/three.module.js"),
  "Pinned standalone renderer",
);
const service = spawnSync(
  process.execPath,
  [
    "--test",
    "arena-v2/simulation.test.mjs",
    "arena-v2/transport.test.mjs",
    "arena-v2/world.test.mjs",
    "server/arena-v2-service.test.mjs",
  ],
  { cwd: base, stdio: "inherit" },
);
if (service.error || service.signal || service.status === null) {
  console.error("Arena test runner failed:", service.error ?? service.signal ?? "unknown exit status");
  process.exitCode = 1;
} else {
  process.exitCode = service.status;
}
