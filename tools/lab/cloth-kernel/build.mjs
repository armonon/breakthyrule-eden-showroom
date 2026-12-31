// Builds the Garment Lab's cloth kernel: kernel.c -> site/lab-cloth-kernel.mjs (the WebAssembly as text, and the same
// binary turned into plain JavaScript in site/lab-cloth-kernel-js.mjs, fetched only where WebAssembly is missing).
//   cd tools/lab/cloth-kernel && npm install && node build.mjs
// Needs clang with the wasm32 target and wasm-ld (Debian/Ubuntu: apt install clang lld; macOS: brew install llvm lld,
// then CLANG=$(brew --prefix llvm)/bin/clang). binaryen comes from npm.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../../../site'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cloth-kernel-'));
const bin = path.join(path.dirname(createRequire(import.meta.url).resolve('binaryen/package.json')), 'bin');
const wasm = path.join(tmp, 'kernel.wasm'), run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 26 });
try {
  // Plain MVP WebAssembly: no SIMD, threads or bulk memory, so it runs everywhere and turns into JavaScript exactly.
  run(process.env.CLANG || 'clang', ['--target=wasm32', '-mcpu=mvp', '-O3', '-ffreestanding', '-fno-builtin', '-ffp-contract=off', '-fno-math-errno', '-nostdlib', '-Wl,--no-entry', '-Wl,--export=__heap_base', '-Wl,-z,stack-size=65536', '-o', wasm, path.join(here, 'kernel.c')]);
  run(process.execPath, [path.join(bin, 'wasm-opt'), wasm, '-O3', '--mvp-features', '-o', wasm]);
  const head = '// Built from tools/lab/cloth-kernel/kernel.c by tools/lab/cloth-kernel/build.mjs. Do not edit.\n', bytes = fs.readFileSync(wasm);
  fs.writeFileSync(path.join(site, 'lab-cloth-kernel.mjs'), `${head}export const WASM = '${bytes.toString('base64')}';\n`);
  const js = run(process.execPath, [path.join(bin, 'wasm2js'), wasm, '-O3', '--mvp-features']).toString();
  // wasm2js ends by making one kernel; the Lab makes one per garment.
  const cut = js.search(/\nvar retasmFunc = asmFunc\(/); if (cut < 0) throw new Error('wasm2js output has changed');
  fs.writeFileSync(path.join(site, 'lab-cloth-kernel-js.mjs'), head + js.slice(0, cut) + '\nexport const make = () => asmFunc({});\n');
  console.log('wasm', bytes.length, 'bytes; js', js.length, 'bytes');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
