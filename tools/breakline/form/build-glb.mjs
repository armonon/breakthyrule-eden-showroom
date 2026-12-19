#!/usr/bin/env node
// Rebuilds BREAKLINE's Nu Apple look (assets/breakline/form/nuapple.glb) from its Form Studio document.
//
//   node tools/breakline/export-layout.mjs          the game's boxes, spawns, pads and pickups -> nuapple-layout.json
//   node tools/breakline/form/author-nuapple.mjs    the level document over that layout       -> nuapple.level.json
//   node tools/breakline/form/build-glb.mjs         Form bakes the night light and writes      -> nuapple.glb
//
// The baker is Form Studio's scripts/build-game-level.mjs (Form branch claude/game-levels: level kit, night lighting,
// game export). FORM_STUDIO points at a checkout of it (default ~/Projects/form-studio-levels).
// Options pass through: --size=1024 --samples=12 --bounces=2 --workers=N. --quick bakes a small, noisy lightmap.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir, cpus } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const form = resolve(process.env.FORM_STUDIO || join(homedir(), 'Projects/form-studio-levels'));
const script = join(form, 'scripts/build-game-level.mjs');
if (!existsSync(script)) {
  console.error(`Form Studio's level baker not found at ${script}. Set FORM_STUDIO to a Form checkout with scripts/build-game-level.mjs.`);
  process.exit(1);
}
const args = process.argv.slice(2);
const quick = args.includes('--quick');
const pass = args.filter(a => a !== '--quick');
const has = k => pass.some(a => a.startsWith(`--${k}=`));
const dir = join(root, 'assets/breakline/form');
const defaults = [
  !has('size') && `--size=${quick ? 512 : 1024}`,
  !has('samples') && `--samples=${quick ? 2 : 12}`,
  !has('bounces') && `--bounces=${quick ? 1 : 2}`,
  !has('workers') && `--workers=${Math.max(1, Math.min(8, cpus().length - 1))}`,
  !has('report') && `--report=${join(dir, 'nuapple.bake.json')}`,
].filter(Boolean);
const run = spawnSync(process.execPath, ['--experimental-strip-types', script, join(dir, 'nuapple.level.json'), join(dir, 'nuapple.glb'), ...defaults, ...pass], { cwd: form, stdio: 'inherit' });
process.exit(run.status ?? 1);
