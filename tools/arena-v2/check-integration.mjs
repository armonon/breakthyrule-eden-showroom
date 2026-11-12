/** Read-only source guard. This never applies files, downloads, or changes a repository. */
import { readFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
const target = process.argv[2];
if (!target) {
  console.error(
    "Usage: node check-integration.mjs /absolute/path/to/GitHub-layout-checkout",
  );
  process.exit(2);
}
const base = new URL("../../", import.meta.url),
  manifest = JSON.parse(
    await readFile(new URL("arena-v2/BASELINE.json", base), "utf8"),
  );
let failures = 0;
for (const [file, expected] of Object.entries(manifest.files)) {
  try {
    const bytes = await readFile(path.join(target, file)),
      hash = createHash("sha256").update(bytes).digest("hex");
    if (hash !== expected) {
      console.log(`DIFFERENT ${file}: manual reconciliation needed`);
      failures++;
    } else console.log(`MATCH ${file}`);
  } catch {
    console.log(`MISSING ${file}: source layout may differ`);
    failures++;
  }
}
console.log(
  failures
    ? "Do not apply the integration patch without reconciling these files."
    : "Baseline files match. Still preserve uncommitted work and review all new paths before applying.",
);
process.exitCode = failures ? 1 : 0;
