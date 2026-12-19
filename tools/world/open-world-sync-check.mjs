// node tools/world/open-world-sync-check.mjs http://127.0.0.1:8777 <out-dir>
// Against a running eden-server (EDEN_OPEN_WORLD_RESET=1, as it wipes seed 7's differences): the open world sends only
// the chunks it changed, a pull that lands in the middle of a change keeps the local change, and a second visitor
// picks up new changes through partial pulls (?since=). Clears the world at the end.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
import '../../world-chunks.js';
import '../../open-world-config.js';
const [base = 'http://127.0.0.1:8777', out = '.'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const layout = JSON.parse(fs.readFileSync(new URL('../../night-layout.json', import.meta.url), 'utf8')), gen = globalThis.createWorldGenerator(globalThis.openWorldOptions(layout, 7));
function town() { for (let r = 2; r < 80; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r && gen.urban(x * 64 + 32, z * 64 + 32) > .95 && gen.chunk(x, z).buildings.length > 3 && gen.chunk(x + 1, z).buildings.length > 1) return [x, z]; throw Error('no town'); }
const [cx, cz] = town(), A = gen.chunk(cx, cz).buildings.map(b => b.id), B = gen.chunk(cx + 1, cz).buildings.map(b => b.id), ka = cx + ',' + cz, kb = (cx + 1) + ',' + cz;
const ev = async (p, js) => JSON.parse(await p.evaluate(`(async()=>JSON.stringify(await (async()=>{${js}})()))()`));
const view = { width: 960, height: 540 }, report = { chunks: [ka, kb] };
async function open() {
  const p = await openPage(view); await p.goto(`${base}/open-world.html?title=0&at=${cx * 64 + 32},${cz * 64 + 32}`);
  for (let i = 0; i < 400 && !(await p.evaluate('!!(window.openWorld?.ready&&openWorld.sync.online)').catch(() => false)); i++) await sleep(200);
  await p.evaluate(`window.__puts=[];const f=window.fetch;window.fetch=(u,o)=>{if(o?.method==='PUT')__puts.push(JSON.parse(o.body));return f(u,o);}`);
  return p;
}
const down = (p, id, k) => p.evaluate(`openWorld.demolish({id:${JSON.stringify(id)},cx:${k.split(',')[0]},cz:${k.split(',')[1]}})&&1`);
const a = await open();
let b = null;
try {
  await a.evaluate('openWorld.resetEdits()'); await sleep(1500); await a.evaluate('__puts.length=0');
  // One building down: the push carries that chunk alone.
  await down(a, A[0], ka); await sleep(1500);
  await down(a, B[0], kb); await sleep(1500);
  report.puts = await ev(a, 'return __puts.map(p=>({chunks:Object.keys(p.edits),since:p.since}))');
  assert.deepEqual(report.puts.map(p => p.chunks), [[ka], [kb]], 'each push sends only the chunk it changed');
  // A pull that lands mid-change: somebody else brings down another building in the same chunk, then this page knocks
  // one down and pulls at once, before its push goes. Both must stay down.
  await fetch(`${base}/api/open-world/7`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ edits: { [ka]: { gone: [A[2]] } } }) });
  report.midChange = await ev(a, `openWorld.demolish({id:${JSON.stringify(A[1])},cx:${cx},cz:${cz}});const p=openWorld.sync.pull();const during=openWorld.sync.dirty;await p;const g=openWorld.edits()[${JSON.stringify(ka)}].gone,kept=g.includes(${JSON.stringify(A[1])})&&g.includes(${JSON.stringify(A[2])});await new Promise(r=>setTimeout(r,1500));return {during,kept,dirtyAfter:openWorld.sync.dirty}`);
  assert.ok(report.midChange.kept, 'the local change survives a pull that lands mid-change');
  assert.deepEqual(report.midChange.dirtyAfter, [], 'and then reaches the server');
  report.server = (await (await fetch(`${base}/api/open-world/7`)).json()).edits;
  assert.deepEqual(report.server[ka].gone, [A[0], A[1], A[2]].sort()); assert.deepEqual(report.server[kb].gone, [B[0]]);
  // A second visitor sees all four, then picks up a fourth through a partial pull.
  b = await open();
  report.second = await ev(b, `return {down:Object.values(openWorld.edits()).reduce((n,e)=>n+e.gone.length,0),version:openWorld.sync.version}`);
  assert.equal(report.second.down, 4);
  await b.evaluate(`window.__gets=[];const g=window.fetch;window.fetch=(u,o)=>{if(!o?.method&&/open-world\\/7(\\?|$)/.test(String(u)))__gets.push(String(u));return g(u,o);}`);
  await down(a, B[1], kb);
  let seen = false; for (let i = 0; i < 50 && !seen; i++) { await sleep(250); seen = await b.evaluate(`!!openWorld.edits()[${JSON.stringify(kb)}]?.gone.includes(${JSON.stringify(B[1])})`); }
  report.secondSees = { seen, gets: (await ev(b, 'return __gets')).slice(-2) };
  assert.ok(seen, 'the second visitor picks up the new change');
  assert.ok(report.secondSees.gets.every(u => /since=\d+/.test(u)), 'with partial pulls');
  report.problems = [...a.problems, ...b.problems].filter(m => !/Texture has been resized|parameter 'color'/.test(m)).slice(0, 6);
  assert.deepEqual(report.problems, []);
  console.log(JSON.stringify(report, null, 1));
  console.log('Open world sync check passed: chunk-only pushes, local changes kept through a pull, partial pulls.');
} catch (e) { console.log(JSON.stringify(report, null, 1)); console.error(e.message); process.exitCode = 1; }
finally { try { await a.evaluate('openWorld.resetEdits()'); await sleep(800); } catch {} await a.close(); if (b) await b.close(); }
