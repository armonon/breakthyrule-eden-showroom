#!/usr/bin/env node
// Build assets/spark/spark.min.js: the Spark Gaussian-splat renderer (MIT, @sparkjsdev/spark) as window.Spark for the
// classic-script site. It shares the page's window.THREE (assets/three.min.js) instead of bundling a second copy, so
// splats render inside the same scenes as the meshes. Loaded on demand by splats.js, never at page start.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
const shareThree = {
  name: 'share-window-three',
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'window-three' }));
    b.onLoad({ filter: /.*/, namespace: 'window-three' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' }));
  },
};
mkdirSync('assets/spark', { recursive: true });
await build({
  stdin: { contents: "import * as Spark from '@sparkjsdev/spark'; window.Spark = Spark;", resolveDir: process.cwd() },
  bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'none', plugins: [shareThree],
  outfile: 'assets/spark/spark.min.js',
  banner: { js: '// Spark 2.4.0 Gaussian splat renderer (MIT, see spark-LICENSE.txt). Built by tools/pipeline/build-spark-bundle.mjs' },
});
copyFileSync('node_modules/@sparkjsdev/spark/LICENSE', 'assets/spark/spark-LICENSE.txt');
