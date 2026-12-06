// Bakes EZ-Tree trees (MIT, ~/Projects/eden-asset-library/ez-tree) to assets/look-pilot/trees.glb for eden-look-pilot.js.
// One-off tool; the game loads only the result. Steps:
//   1. a folder with bake.html, three r187's build/three.module.js + three.core.js and examples/jsm/exporters/GLTFExporter.js
//      (npm i three@0.187.0), and ez-tree's build/ez-tree.es.js; serve it: python3 -m http.server 8841 --bind 127.0.0.1
//   2. node tools/look/bake-trees/bake.mjs http://127.0.0.1:8841/bake.html <rawDir>     (one GLB per tree, uncompressed)
//   3. cd <rawDir>; npx @gltf-transform/cli merge oak_a.glb oak_b.glb oak_c.glb ash_a.glb merged.glb --merge-scenes, then
//      dedup, resize --width 1024 --height 1024, webp --quality 82, quantize (no meshopt: the game's loader lacks it)
// Node names are kept (<kind>, <kind>_branches, <kind>_leaves); the pilot finds each kind by name.
import fs from 'node:fs';
import { openPage, sleep } from '../../agent/headless-chrome.mjs';
const [url, out] = process.argv.slice(2);
const list = [['oak_a', 'Oak Medium', 4021], ['oak_b', 'Oak Medium', 5150], ['oak_c', 'Oak Large', 777], ['ash_a', 'Ash Medium', 31]];
fs.mkdirSync(out, { recursive: true });
const p = await openPage({ width: 400, height: 300 });
try {
  await p.goto(url);
  for (let i = 0; i < 50 && !(await p.evaluate('!!window.bakeReady').catch(() => false)); i++) await sleep(200);
  for (const [name, preset, seed] of list) {
    const r = await Promise.race([p.evaluate(`bake(${JSON.stringify(preset)}, ${seed}, ${JSON.stringify(name)})`), sleep(60000).then(() => { throw new Error('timeout ' + name); })]);
    // The GLB comes back in pieces: one multi-megabyte reply stalls the DevTools connection.
    let b64 = ''; for (let i = 0; i < r.len; i += 500000) b64 += await p.evaluate(`lastB64.slice(${i}, ${i + 500000})`);
    fs.writeFileSync(`${out}/${name}.glb`, Buffer.from(b64, 'base64')); console.log(name, JSON.stringify(r));
  }
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await p.close(); }
