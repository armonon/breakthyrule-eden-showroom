// node --test tools/performance/load-shed.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../../eden-quality.js',import.meta.url),'utf8');
function make(){const window={};const ctx=vm.createContext({window,performance,Math,Map,Set,WeakMap,Array,Float32Array,Object,console});vm.runInContext(source,ctx);const levels=[];const shed=window.createLoadShed({onLevel:n=>levels.push(n)});let now=1000;
 return {window,levels,shed,run(seconds,gap,work){for(let t=0;t<seconds*1000;t+=gap){now+=gap;shed.frame(now,work);}}};}
test('a phone that keeps up never leaves level 0',()=>{const m=make();m.run(60,16.7,9);assert.deepEqual(m.levels,[]);assert.equal(m.window.edenShed,0);});
test('late frames caused by the page itself step up, one level at a time, to 3',()=>{const m=make();m.run(12,30,26);assert.deepEqual(m.levels,[1,2,3]);});
test('late frames with little work are the graphics chip: nothing is left out',()=>{const m=make();m.run(12,33,5);assert.deepEqual(m.levels,[]);});
test('it comes back only after ten easy seconds',()=>{const m=make();m.run(1.6,30,26);assert.equal(m.window.edenShed,1);m.run(8,16.7,4);assert.equal(m.window.edenShed,1);m.run(5,16.7,4);assert.equal(m.window.edenShed,0);});
test('a level that settles in between is held, not fluttered',()=>{const m=make();m.run(1.6,30,26);m.run(60,16.7,9);assert.deepEqual(m.levels,[1]);});
test('a pause does not count as a slow frame',()=>{const m=make();for(let i=0;i<20;i++){m.run(.5,16.7,9);m.run(1,1000,900);}assert.deepEqual(m.levels,[]);});
