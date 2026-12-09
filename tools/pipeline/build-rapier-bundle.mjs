#!/usr/bin/env node
// Build assets/rapier.min.js for the classic-script site: the Rapier 3D physics engine (compat build, its wasm inlined
// as base64, so there is no second file to fetch) as window.RAPIER. Call `await RAPIER.init()` once before use.
// city-physics.js loads it lazily (only when Nu Apple's city runs). Licence: assets/rapier-LICENSE.txt (Apache-2.0).
import { build } from 'esbuild';
import { copyFileSync, readFileSync } from 'node:fs';
const version = JSON.parse(readFileSync('node_modules/@dimforge/rapier3d-compat/package.json', 'utf8')).version;
const entry = `import RAPIER from '@dimforge/rapier3d-compat';\nwindow.RAPIER = RAPIER;\n`;
await build({ stdin: { contents: entry, resolveDir: process.cwd() }, bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none',
  outfile: 'assets/rapier.min.js', banner: { js: `// Rapier 3D ${version} (@dimforge/rapier3d-compat, Apache-2.0, see rapier-LICENSE.txt). Built by tools/pipeline/build-rapier-bundle.mjs` } });
copyFileSync('node_modules/@dimforge/rapier3d-compat/LICENSE', 'assets/rapier-LICENSE.txt');
