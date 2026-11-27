// Builds assets/ara3d/btr-ara-worker.js: the BreakThyRule worker (tools/character/ara-ext) over the pinned ara3d source.
//   ARA_SRC=~/Projects/vendor/3d-gen node tools/character/build-ara-worker.mjs
// ARA_SRC must be a checkout of https://github.com/olatunde85/3d-gen at the pinned commit with `npm ci` run in it.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const PIN = JSON.parse(readFileSync(new URL('./ara-pin.json', import.meta.url), 'utf8'));
const src = resolve(process.env.ARA_SRC || `${process.env.HOME}/Projects/vendor/3d-gen`), repo = resolve(import.meta.dirname, '../..');
const head = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (head !== PIN.commit) throw Error(`ARA_SRC is at ${head}; the pin is ${PIN.commit}.`);
const dirty = execFileSync('git', ['-C', src, 'status', '--porcelain', '--', 'src', 'packages'], { encoding: 'utf8' }).trim();
if (dirty) throw Error('ARA_SRC has local changes under src/ or packages/:\n' + dirty);
const { build } = await import(pathToFileURL(resolve(src, 'node_modules/vite/dist/node/index.js')).href);
const out = resolve(repo, 'assets/ara3d');
mkdirSync(out, { recursive: true });
await build({
  configFile: false, root: src, logLevel: 'warn', publicDir: false,
  resolve: { alias: { '@ara': src } },
  build: { outDir: out, emptyOutDir: false, target: 'es2022', minify: true, sourcemap: false,
    lib: { entry: resolve(import.meta.dirname, 'ara-ext/worker.ts'), formats: ['es'], fileName: () => 'btr-ara-worker.js' },
    rollupOptions: { output: { inlineDynamicImports: true } } },
});
const code = readFileSync(resolve(out, 'btr-ara-worker.js'));
const provenance = { ...PIN, builtFrom: head, ext: 'tools/character/ara-ext', sha256: createHash('sha256').update(code).digest('hex'), bytes: code.length };
writeFileSync(resolve(out, 'PROVENANCE.json'), JSON.stringify(provenance, null, 1) + '\n');
// The page loads the worker by content hash, so a rebuilt worker is never served from an old cache.
const adapter = resolve(repo, 'character-ara.js');
writeFileSync(adapter, readFileSync(adapter, 'utf8').replace(/btr-ara-worker\.js\?v=[0-9a-f]+/, 'btr-ara-worker.js?v=' + provenance.sha256.slice(0, 12)));
console.log('assets/ara3d/btr-ara-worker.js', code.length, 'bytes', provenance.sha256.slice(0, 12));
