// Generation races: five rapid edits while a build runs must put only the newest revision on screen, whenReady() must
// resolve to it, and a failed newest request must not be replaced by an older success.
//   node tools/character/race-test.mjs [baseUrl]
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8761', p = await openPage({ width: 400, height: 400 });
await p.goto(base + '/tools/character/pages/ara-smoke.html'); await sleep(1200);
const r = await p.evaluate(`(async()=>{const T=THREE;await BTRAra.loadSchema();const seen=[];const s=BTRAra.createSession(T,{onModel:m=>seen.push(m.revision)});
 for(let i=0;i<5;i++)s.request({appearance:{shoulders:Number((-1+i*.4).toFixed(2))}});
 const done=await s.whenReady();const builds=BTRAra.stats.builds;
 // Then a request the server will refuse (invalid), right after a valid one.
 s.request({appearance:{shoulders:.2}});s.request({appearance:{shoulders:9}});let failed=false;try{await s.whenReady();}catch{failed=true;}
 return {seen,final:done.revision,shoulders:done.definition.appearance.shoulders,accepted:s.accepted,revision:s.revision,failed,builds};})()`);
console.log(JSON.stringify(r));
assert.deepEqual(r.seen, [5], 'only the newest of five rapid edits is shown');
assert.equal(r.final, 5); assert.equal(r.shoulders, 0.6);
assert.ok(r.builds <= 2, 'intermediate edits are coalesced, not built');
assert.equal(r.failed, true, 'a failed newest request is reported, not hidden behind an older result');
assert.equal(r.accepted, 5, 'the older successful result is never accepted after the newer request');
console.log('race test passed'); await p.close();
