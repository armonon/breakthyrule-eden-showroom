#!/usr/bin/env node
// Build assets/recast.min.js for the classic-script site: recast-navigation (Recast + Detour + DetourCrowd + TileCache,
// MIT/zlib, see assets/recast-LICENSE.txt) as window.RecastNav. The WebAssembly is inlined (the wasm-compat build), so
// there is no second file to find. @recast-navigation/three's helpers use the page's own window.THREE: `three` is never
// bundled a second time. Nothing initialises at load: call `await RecastNav.ready()` (city-nav.js loads this file
// only when the city first needs it).
import { build } from 'esbuild';
import fs from 'node:fs';
const version = JSON.parse(fs.readFileSync('node_modules/recast-navigation/package.json', 'utf8')).version;
const entry = `
import * as core from '@recast-navigation/core';
import * as generators from '@recast-navigation/generators';
import { NavMeshHelper, CrowdHelper, TileCacheHelper } from '@recast-navigation/three';
import RecastWasm from '@recast-navigation/wasm/wasm-compat';
let ready = null;
window.RecastNav = { ...core, ...generators, NavMeshHelper, CrowdHelper, TileCacheHelper, version: ${JSON.stringify(version)},
  ready: () => (ready ??= core.init(RecastWasm).then(() => window.RecastNav)) };
`;
// 'three' (and only the bare module) resolves to the page's global: the addons the helpers import (Line2 and friends)
// are bundled, and they in turn import 'three', which lands here too.
const pageThree = { name: 'page-three', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'page-three' }));
  b.onLoad({ filter: /.*/, namespace: 'page-three' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' }));
} };
await build({ stdin: { contents: entry, resolveDir: process.cwd() }, bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none',
  plugins: [pageThree], define: { 'import.meta.url': 'location.href' }, logLevel: 'warning',
  outfile: 'assets/recast.min.js', banner: { js: `// recast-navigation ${version} (MIT; Recast & Detour zlib, see recast-LICENSE.txt), wasm inlined, uses window.THREE. Built by tools/pipeline/build-recast-bundle.mjs` } });
console.log('assets/recast.min.js', (fs.statSync('assets/recast.min.js').size / 1024).toFixed(0) + ' KB', 'recast-navigation ' + version);
