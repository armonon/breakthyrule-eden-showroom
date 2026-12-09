#!/usr/bin/env node
// Build assets/three.webgpu.min.js: the opt-in renderer path (?renderer=webgpu, see renderer-select.js).
// Same window globals as assets/three.min.js (THREE, ShowroomGLTFLoader, ShowroomBufferGeometryUtils,
// showroomEnableKTX2) so every classic script runs unchanged, but THREE comes from three/webgpu: WebGPURenderer
// (WebGL2 fallback backend), node materials and PostProcessing. window.THREE_TSL is three/tsl for node shaders.
// WebGLRenderer, ShaderChunk, ShaderLib, UniformsLib and UniformsUtils are added from 'three' (both builds share
// three.core.js, so the classes are the same objects): side viewers (spin viewer, character creator) keep their own
// WebGL canvas, and code that only builds GLSL strings does not crash before its WebGPU guard skips the effect.
// Entry: tools/pipeline/three-webgpu/entry.js; WebGPU compatibility hooks (GLSL ports, renderer shims): compat.js.
// Afterwards refreshes the bundle's ?v= hash inside renderer-select.js.
import { build } from 'esbuild';
import fs from 'node:fs';
import crypto from 'node:crypto';
await build({ entryPoints: ['tools/pipeline/three-webgpu/entry.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none', define: { 'import.meta.url': 'location.href' },
  outfile: 'assets/three.webgpu.min.js', banner: { js: '// three.js r187 WebGPU build and addons (MIT, see three-LICENSE.txt). Built by tools/pipeline/build-three-webgpu-bundle.mjs' } });
const hash = crypto.createHash('sha256').update(fs.readFileSync('assets/three.webgpu.min.js')).digest('hex').slice(0, 16);
const select = fs.readFileSync('renderer-select.js', 'utf8'), next = select.replace(/three\.webgpu\.min\.js\?v=[0-9a-f]*/, 'three.webgpu.min.js?v=' + hash);
if (next !== select) fs.writeFileSync('renderer-select.js', next);
console.log('assets/three.webgpu.min.js', fs.statSync('assets/three.webgpu.min.js').size, 'bytes, v=' + hash);
