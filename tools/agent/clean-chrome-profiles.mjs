#!/usr/bin/env node
// Remove the throwaway Chrome profiles and temp folders our test tools leave in the temp folder when they are
// killed outright (SIGKILL, a crash of the machine): folders with a known prefix, older than 3 hours, that no running
// process names in --user-data-dir (or anywhere in its command line).
//
//   node tools/agent/clean-chrome-profiles.mjs            delete
//   node tools/agent/clean-chrome-profiles.mjs --dry-run  only list
//   node tools/agent/clean-chrome-profiles.mjs --hours=1  another age limit
//
// Tools make these folders through tools/agent/chrome-profile.mjs, which already deletes them on any normal end.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const hours = +(args.find(a => a.startsWith('--hours='))?.split('=')[1] ?? 3);
const PREFIXES = ['eden-cdp-', 'eden-move-', 'eden-perf-', 'eden-base-', 'night-cap-', 'be-bench-', 'fort-net-', 'fort-siege-net-', 'bl-online-', 'puppeteer_dev_chrome_profile-'];

const dirs = new Set([os.tmpdir(), process.env.TMPDIR, '/tmp'].filter(Boolean).map(d => fs.realpathSync(d)));
let commands = '';
try { commands = execFileSync('ps', ['-axww', '-o', 'command='], { encoding: 'utf8', maxBuffer: 64 << 20 }); }
catch (e) { console.error('cannot read the process list, deleting nothing:', e.message); process.exit(1); }
// Compare real paths too: /var/folders/... and /private/var/folders/... are the same place.
const inUse = name => commands.includes(name);

const size = p => { try { return +execFileSync('du', ['-sk', p], { encoding: 'utf8' }).split('\t')[0] * 1024; } catch { return 0; } };
const now = Date.now(), cutoff = hours * 3600e3;
let removed = 0, kept = 0, bytes = 0;
for (const dir of dirs) {
  let names; try { names = fs.readdirSync(dir); } catch { continue; }
  for (const name of names) {
    if (!PREFIXES.some(p => name.startsWith(p))) continue;
    const full = path.join(dir, name);
    let st; try { st = fs.lstatSync(full); } catch { continue; }
    if (!st.isDirectory()) continue;
    if (now - st.mtimeMs < cutoff) { kept++; continue; }
    if (inUse(name)) { kept++; console.log('in use, kept:', full); continue; }
    const b = size(full);
    if (dry) { console.log('would remove', full, (b / 1048576).toFixed(0) + ' MB'); removed++; bytes += b; continue; }
    try { fs.rmSync(full, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); removed++; bytes += b; }
    catch (e) { console.log('could not remove', full, e.message); }
  }
}
console.log(`${dry ? 'would remove' : 'removed'} ${removed} folders, ${(bytes / 1073741824).toFixed(2)} GB; kept ${kept} (newer than ${hours} h or in use)`);
