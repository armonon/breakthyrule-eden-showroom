// Temporary folders for test tools (Chrome profiles above all) that are removed however the script ends:
// a normal close, process.exit, an uncaught error, Ctrl-C, SIGTERM or SIGHUP. Only SIGKILL escapes, and
// tools/agent/clean-chrome-profiles.mjs sweeps those up later.
//
//   import { tempDir } from '../agent/chrome-profile.mjs';
//   const profile = tempDir('eden-cdp-');            // profile.dir is the folder
//   const chrome = profile.adopt(spawn(CHROME, [`--user-data-dir=${profile.dir}`, ...]));
//   ...
//   await profile.remove();                           // optional: kills the browser, waits, deletes
//
// Scripts that keep the folder as a plain string: `const profile = tempDir('eden-move-').dir;` then
// `adopt(profile, chrome)` after spawning the browser.
//
// Each Chrome profile is about 200 MB once a page has run; the batch of 2026-12 filled the disk with them.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const live = new Set();
let hooked = false;

function hook() {
  if (hooked) return; hooked = true;
  // 'exit' runs for normal ends, process.exit and uncaught errors; it must be synchronous.
  process.on('exit', () => { for (const t of [...live]) t.removeNow(); });
  // Signals end the process without 'exit' unless something listens. Turn them into an exit, unless the script
  // already handles the signal itself (then its handler decides, and its process.exit still reaches 'exit').
  for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
    process.once(signal, () => { if (process.listenerCount(signal) === 0) process.exit(code); });
  }
}

// Remove a folder that a dying browser may still be writing to: try now, and if anything is left, hand the
// job to a tiny detached shell that waits for the browser to be gone and deletes the rest.
function removeDir(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch { }
  if (!fs.existsSync(dir)) return;
  try { spawn('/bin/sh', ['-c', 'sleep 3; rm -rf "$1"', 'sh', dir], { detached: true, stdio: 'ignore' }).unref(); } catch { }
}

export function tempDir(prefix = 'eden-cdp-') {
  hook();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const children = new Set();
  const t = {
    dir,
    // Tie a process (the browser, a server) to this folder: it is killed before the folder is removed.
    adopt(child) { children.add(child); return child; },
    removeNow() {
      live.delete(t);
      for (const c of children) { try { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); } catch { } }
      removeDir(dir);
    },
    // The polite version: SIGTERM, wait up to 3 s for each child to go, then delete.
    async remove() {
      live.delete(t);
      await Promise.all([...children].map(c => new Promise(resolve => {
        if (c.exitCode !== null || c.signalCode !== null) return resolve();
        const done = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } resolve(); }, 3000);
        c.once('exit', () => { clearTimeout(done); resolve(); });
        try { c.kill('SIGTERM'); } catch { resolve(); }
      })));
      removeDir(dir);
    },
  };
  live.add(t);
  return t;
}

// Tie a process to a folder made by tempDir, by the folder's path.
export function adopt(dir, child) {
  for (const t of live) if (t.dir === dir) return t.adopt(child);
  return child;
}
