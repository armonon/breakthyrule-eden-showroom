// DimintorMan's torch throws more light on what you stand beside than the open Free World does, and none once it is out.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const src=fs.readFileSync(new URL('../../open-world-dark.js',import.meta.url),'utf8');
test('the hunt has its own bounce and the Free World keeps the old one',()=>{
 const m=src.match(/THROW=G\.OpenWorldHunt\?(\.\d+):(\.\d+);/);assert.ok(m);
 assert.equal(+m[2],.05);assert.ok(+m[1]>=.1&&+m[1]<=.2,'readable, still night');
});
test('the bounce goes out with the torch',()=>assert.match(src,/bounce\.intensity=\.0035\+THROW\*level\+burst/));
