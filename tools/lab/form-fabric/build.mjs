// Rebuilds site/form/form-fabric.mjs and site/form/form-fabric-worker.mjs from a Form Studio checkout.
//   cd tools/lab/form-fabric && npm install && node build.mjs [path/to/form-studio]
// Default path: ../form-studio next to this repository. See README.md.
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
const formApp = path.resolve(process.argv[2] || path.join(repo, '..', 'form-studio'), 'app');
if (!fs.existsSync(path.join(formApp, 'fabric-engine.ts'))) { console.error('Form Studio not found at ' + formApp + ' (pass its path).'); process.exit(1); }
const out = path.join(repo, 'site', 'form'), entry = path.join(here, '.entry.ts');
const sdf = path.join(here, '.btr-sdf.ts'), topology = path.join(here, '.btr-topology.ts');
fs.writeFileSync(sdf, fs.readFileSync(path.join(here, 'btr-sdf.ts'), 'utf8').replaceAll('FORM_APP', formApp));
fs.writeFileSync(topology, fs.readFileSync(path.join(here, 'btr-topology.ts'), 'utf8').replaceAll('FORM_APP', formApp));
fs.writeFileSync(entry, fs.readFileSync(path.join(here, 'entry.ts'), 'utf8').replaceAll('FORM_APP', formApp).replace('BTR_DIR/btr-sdf.ts', sdf).replace('BTR_DIR/btr-topology.ts', topology));
const banner = '// Form Studio fabric engine (armonon/form-studio, app/fabric-*), bundled for the Break Thy Rule Garment Lab.\n// Rebuild: tools/lab/form-fabric/README.md. Includes cdt2d (MIT) and three-mesh-bvh (MIT); see site/form/LICENSES.txt.';
const toGlobalThree = { name: 'three-global', setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(here, 'three-global.js') }));
  b.onResolve({ filter: /^three\/examples\/jsm\/loaders\// }, () => ({ path: path.join(here, 'stub-loader.js') }));
} };
const common = { bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'eof', banner: { js: banner }, nodePaths: [path.join(here, 'node_modules')], logLevel: 'warning' };
try {
  await esbuild.build({ ...common, entryPoints: [entry], outfile: path.join(out, 'form-fabric.mjs'), plugins: [toGlobalThree], loader: { '.json': 'json' } });
  // The cloth solver runs in a worker with no window.THREE; it does not use three.
  await esbuild.build({ ...common, entryPoints: [path.join(formApp, 'fabric-solver.worker.ts')], outfile: path.join(out, 'form-fabric-worker.mjs') });
  // The Lab's own staged worker (settle on Form's body, morph to the character, rest), on Form's solver.
  const staged = path.join(here, '.btr-cloth-worker.ts');
  fs.writeFileSync(staged, fs.readFileSync(path.join(here, 'btr-cloth-worker.ts'), 'utf8').replaceAll('FORM_APP', formApp));
  try { await esbuild.build({ ...common, entryPoints: [staged], outfile: path.join(out, 'btr-cloth-worker.mjs') }); } finally { fs.rmSync(staged, { force: true }); }
} finally { fs.rmSync(entry, { force: true }); fs.rmSync(sdf, { force: true }); fs.rmSync(topology, { force: true }); }
console.log('Built site/form/form-fabric.mjs, form-fabric-worker.mjs and btr-cloth-worker.mjs from ' + formApp);
