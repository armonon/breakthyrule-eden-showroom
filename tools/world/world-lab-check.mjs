// node tools/world/world-lab-check.mjs http://127.0.0.1:8763 <out-dir> [--mobile]
// Loads the endless-world lab in headless Chrome, runs it by itself and reports how smoothly it streamed.
import fs from 'node:fs';
import path from 'node:path';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [base = 'http://127.0.0.1:8763', out = '.', ...flags] = process.argv.slice(2), mobile = flags.includes('--mobile');
fs.mkdirSync(out, { recursive: true });
const runs = [
  { name: 'run', query: 'auto=1', seconds: 20 },
  { name: 'glide-30', query: 'fly=30', seconds: 20 },
  { name: 'glide-80', query: 'fly=80', seconds: 15 },
  { name: 'far-out', query: 'fly=30&at=40000000,-40000000', seconds: 10 },
  ...(mobile ? [] : [{ name: 'run-no-shadows', query: 'auto=1&shadows=0', seconds: 15 }]),
];
const results = [];
for (const run of runs) {
  const p = await openPage(mobile ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 });
  try {
    await p.goto(`${base}/world-lab.html?${run.query}`);
    for (let i = 0; i < 100 && !(await p.evaluate('!!window.worldLab?.ready').catch(() => false)); i++) await sleep(200);
    await sleep(2500);                                             // let start-up settle before measuring
    const before = JSON.parse(await p.evaluate('JSON.stringify(worldLab.stats())'));
    await sleep(run.seconds * 1000);
    const s = JSON.parse(await p.evaluate('JSON.stringify(worldLab.stats())'));
    // The player stands on the ground the generator describes, whatever distance was covered.
    const feet = await p.evaluate('(()=>{const s=worldLab.stats().position;return s[1]-worldLab.groundAt(s[0],s[2]);})()');
    await p.shot(path.join(out, `world-lab-${mobile ? 'mobile-' : ''}${run.name}.jpg`));
    results.push({ run: run.name, fps: +s.fps.toFixed(1), frameAvg: +s.frameMs.avg.toFixed(1), frameP95: +s.frameMs.p95.toFixed(1), frameMax: +s.frameMs.max.toFixed(1), chunks: s.chunks, built: s.built - before.built, dropped: s.dropped - before.dropped,
      buildAvg: +s.buildMs.avg.toFixed(2), buildMax: +s.buildMs.max.toFixed(1), draws: s.drawCalls, triangles: s.triangles, geometries: s.geometries, metres: Math.round(s.travelled - before.travelled), rebases: s.rebases, heapMB: s.heapMB && Math.round(s.heapMB), feet: +Number(feet).toFixed(2), problems: p.problems.slice(0, 3) });
  } finally { await p.close(); }
}
console.table(results.map(({ problems, ...r }) => r));
for (const r of results) if (r.problems.length) console.log(r.run, 'problems:', r.problems);
fs.writeFileSync(path.join(out, `world-lab-${mobile ? 'mobile' : 'desktop'}.json`), JSON.stringify(results, null, 1));
