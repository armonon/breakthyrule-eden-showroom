// node tools/world/open-world-check.mjs http://127.0.0.1:8791 <out-dir> [--mobile] [--quick]
// Loads the open world in headless Chrome, plays it by itself and reports how smoothly it ran: at the district,
// walking out of it, in a generated town, gliding fast, and very far away. Against a server that answers
// /api/open-world/ it also knocks a building down and checks a second visitor sees it gone.
import fs from 'node:fs';
import path from 'node:path';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
import '../../world-chunks.js';
import '../../open-world-config.js';
const [base = 'http://127.0.0.1:8791', out = '.', ...flags] = process.argv.slice(2), mobile = flags.includes('--mobile'), quick = flags.includes('--quick');
fs.mkdirSync(out, { recursive: true });
const layout = JSON.parse(fs.readFileSync(new URL('../../night-layout.json', import.meta.url), 'utf8')), gen = globalThis.createWorldGenerator(globalThis.openWorldOptions(layout, 7));
// A spot on a main road in the nearest town, looking along the road.
function townStreet() { for (let r = 2; r < 80; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r && gen.urban(x * 64 + 32, z * 64 + 32) > .95) return [gen.line(0, Math.round(x * 64 / gen.GRID / 4) * 4), z * 64 + 32]; throw Error('no town'); }
const [tx, tz] = townStreet(), view = mobile ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 };
const runs = [
  { name: 'district', query: 'server=0&title=0', seconds: 12, settle: 14 },
  { name: 'walk-out', query: 'server=0&auto=1&at=11.7,-16&yaw=0', seconds: 25, settle: 14 },
  { name: 'town-run', query: `server=0&auto=1&at=${tx.toFixed(1)},${tz}&yaw=0`, seconds: 20 },
  { name: 'town-plain', query: `server=0&auto=1&plain=1&at=${tx.toFixed(1)},${tz}&yaw=0`, seconds: 15 },
  { name: 'town-no-worker', query: `server=0&auto=1&worker=0&at=${tx.toFixed(1)},${tz}&yaw=0`, seconds: 15 },
  { name: 'glide-30', query: `server=0&fly=30&at=${tx.toFixed(1)},${tz}&yaw=0.7`, seconds: 20 },
  { name: 'far-out', query: 'server=0&fly=30&at=40000000,-40000000', seconds: 10 },
].filter(r => !quick || ['district', 'town-run', 'glide-30'].includes(r.name));
const ready = async p => { for (let i = 0; i < 300 && !(await p.evaluate('!!window.openWorld?.ready').catch(() => false)); i++) await sleep(200); };
const stats = async p => JSON.parse(await p.evaluate('JSON.stringify(openWorld.stats())'));
const results = [];
for (const run of runs) {
  const p = await openPage(view);
  try {
    await p.goto(`${base}/open-world.html?${run.query}`); await ready(p); await sleep((run.settle || 4) * 1000);
    await p.evaluate('openWorld.clearTimings()'); const before = await stats(p);
    await sleep(run.seconds * 1000); const s = await stats(p);
    const feet = await p.evaluate('(()=>{const s=openWorld.stats().position;return s[1]-openWorld.groundAt(s[0],s[2]);})()');
    await p.shot(path.join(out, `open-world-${mobile ? 'mobile-' : ''}${run.name}.jpg`));
    results.push({ run: run.name, fps: +s.fps.toFixed(1), frameP95: +s.frameMs.p95.toFixed(1), frameMax: +s.frameMs.max.toFixed(1), chunks: s.chunks, built: s.built - before.built, dropped: s.dropped - before.dropped,
      workerMs: +s.buildMs.avg.toFixed(1), attachMax: +s.attachMs.max.toFixed(1), draws: s.drawCalls, ktris: Math.round(s.triangles / 1000), geometries: s.geometries, textures: s.textures, metres: Math.round(s.travelled - before.travelled),
      heapMB: s.heapMB && Math.round(s.heapMB), feet: +Number(feet).toFixed(2), district: s.district, problems: p.problems.slice(0, 3) });
  } finally { await p.close(); }
}
console.table(results.map(({ problems, ...r }) => r));
for (const r of results) if (r.problems.length) console.log(r.run, 'problems:', r.problems);
// Shared differences: one visitor knocks a building down, a second visitor arrives and finds it down.
let shared = null;
if (!mobile) {
  const a = await openPage(view);
  try {
    await a.goto(`${base}/open-world.html?at=${tx.toFixed(1)},${tz}&yaw=0`); await ready(a); await sleep(3000);
    if (await a.evaluate('openWorld.sync.online')) {
      await a.evaluate('openWorld.resetEdits()'); await sleep(1200);
      const agree = await a.evaluate(`openWorld.sync.agree(${Math.floor(tx / 64)},${Math.floor(tz / 64)})`);
      const target = JSON.parse(await a.evaluate('(()=>{for(let k=0;k<64;k++){openWorld.turn(k*.0982,.15);const t=openWorld.buildingAhead(120);if(t)return JSON.stringify(openWorld.demolish(t));}return "null";})()'));
      await sleep(2500); await a.shot(path.join(out, 'open-world-knocked-down.jpg'));
      const b = await openPage(view);
      try { await b.goto(`${base}/open-world.html?at=${tx.toFixed(1)},${tz}&yaw=0`); await ready(b); await sleep(3000);
        const seen = await stats(b), walls = target && await b.evaluate(`openWorld.gen.chunk(${target.cx},${target.cz},openWorld.edits()["${target.cx},${target.cz}"]).rubble.some(r=>r.id==="${target.id}")`);
        shared = { agree, knockedDown: target?.id || null, secondVisitorSees: seen.edits, rubbleForSecondVisitor: walls, problems: [...a.problems, ...b.problems].slice(0, 3) };
        await b.evaluate('openWorld.resetEdits()'); await sleep(800);
      } finally { await b.close(); }
    } else shared = { server: 'no /api/open-world/ at ' + base };
  } finally { await a.close(); }
  console.log('shared world:', JSON.stringify(shared));
}
fs.writeFileSync(path.join(out, `open-world-${mobile ? 'mobile' : 'desktop'}.json`), JSON.stringify({ results, shared }, null, 1));
