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
// Changes made to the pinned source as it is built (the checkout itself stays untouched). Each must match exactly once.
// Beards: the stock card beard is about 67,000 triangles on a short beard, more than the whole body. Fewer, wider,
// shorter-stepped hairs over the painted stubble look the same at game distances for under a third of that.
const PATCHES = [
  { file: 'src/core/looks/hair.ts', why: 'beard: half the hairs', from: '(c.low ? 0.5 : 1) * 100,', to: '(c.low ? 0.5 : 1) * 50,' },
  { file: 'src/core/looks/hair.ts', why: 'beard: each hair a third wider', from: '(width * thinned) / 2', to: '(width * thinned * 1.35) / 2' },
  { file: 'src/core/looks/hair.ts', why: 'beard: two steps along a hair, not three', from: 'segs: 3, W,', to: 'segs: 2, W,' },
];
const patchSource = { name: 'btr-patches', enforce: 'pre', transform(code, id) {
  const mine = PATCHES.filter((p) => id.split('?')[0].replaceAll('\\', '/').endsWith(p.file));
  if (!mine.length) return null;
  for (const p of mine) { if (code.split(p.from).length !== 2) throw Error(`Patch "${p.why}" no longer matches ${p.file} exactly once.`); code = code.replace(p.from, p.to); p.applied = true; }
  return { code, map: null };
} };
const { build } = await import(pathToFileURL(resolve(src, 'node_modules/vite/dist/node/index.js')).href);
const out = resolve(repo, 'assets/ara3d');
mkdirSync(out, { recursive: true });
await build({
  configFile: false, root: src, logLevel: 'warn', publicDir: false,
  resolve: { alias: { '@ara': src } }, plugins: [patchSource],
  build: { outDir: out, emptyOutDir: false, target: 'es2022', minify: true, sourcemap: false,
    lib: { entry: resolve(import.meta.dirname, 'ara-ext/worker.ts'), formats: ['es'], fileName: () => 'btr-ara-worker.js' },
    rollupOptions: { output: { inlineDynamicImports: true } } },
});
for (const p of PATCHES) if (!p.applied) throw Error(`Patch "${p.why}" was never applied.`);
const code = readFileSync(resolve(out, 'btr-ara-worker.js'));
const provenance = { ...PIN, builtFrom: head, ext: 'tools/character/ara-ext', patches: PATCHES.map(({ file, why }) => ({ file, why })), sha256: createHash('sha256').update(code).digest('hex'), bytes: code.length };
writeFileSync(resolve(out, 'PROVENANCE.json'), JSON.stringify(provenance, null, 1) + '\n');
// The page loads the worker by content hash, so a rebuilt worker is never served from an old cache.
const adapter = resolve(repo, 'character-ara.js');
writeFileSync(adapter, readFileSync(adapter, 'utf8').replace(/btr-ara-worker\.js\?v=[0-9a-f]+/, 'btr-ara-worker.js?v=' + provenance.sha256.slice(0, 12)));
console.log('assets/ara3d/btr-ara-worker.js', code.length, 'bytes', provenance.sha256.slice(0, 12));
