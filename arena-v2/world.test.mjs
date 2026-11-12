import test from "node:test";
import assert from "node:assert/strict";
import { arenaWorld as w } from "./world.mjs";
import { createArena } from "./simulation.mjs";
test("five landmarks, eight pages and closed collision schema", () => {
  assert.equal(w.landmarks.length, 5);
  assert.equal(w.pages.length, 8);
  assert.equal(new Set(w.boxes.map((b) => b.id)).size, w.boxes.length);
  assert.doesNotThrow(() => createArena({ world: w }));
  for (const page of w.pages) {
    assert(page.x > w.bounds.minX && page.x < w.bounds.maxX);
    assert(page.z > w.bounds.minZ && page.z < w.bounds.maxZ);
    assert(
      !w.boxes.some(
        (b) =>
          page.x > b.minX &&
          page.x < b.maxX &&
          page.z > b.minZ &&
          page.z < b.maxZ &&
          page.y >= b.minY &&
          page.y < b.maxY - 1e-5,
      ),
      `${page.id} inside solid`,
    );
  }
});
test("all landmark stairs ascend in .4 metre increments to roof", () => {
  for (const site of w.landmarks) {
    const steps = w.boxes.filter((b) => b.id.startsWith(site.id + "-step-"));
    assert.equal(steps.length, Math.round(site.h / 0.4));
    assert(Math.abs(steps.at(-1).maxY - site.h) < 1e-6);
  }
});
test("arena is structurally independent of showroom resources", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
  for (const token of [
    "garment-catalog",
    "librarian",
    "stemdeck",
    "/app.js",
    "/room.js",
  ])
    assert(!html.includes(token));
});
