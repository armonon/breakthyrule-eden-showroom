// Where a character build's time goes: a first build of an outfit, then a face edit and a hair edit on it (which reuse
// the settled cloth), with the generator's own step timings.   node tools/character/build-times.mjs
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const p=await openPage({width:1280,height:800});
await p.goto('http://127.0.0.1:8761/showroom.html?nocover=1');await p.ready().catch(()=>{});await sleep(2500);
const run=async(name,app,outfit)=>{const r=await p.evaluate(`(async()=>{const A=BTRAra,R=BTRCharacterRecipe,W=BTRWardrobe,T=window.THREE;const s=await A.loadSchema();await W.load();
 const items=${JSON.stringify(outfit)}.map(id=>{const e=W.entries().find(x=>x.id===id);return {slot:e.slot,config:W.defaultConfig(e,{color:'black'})};});
 const def={version:2,family:'ara3d',id:'x',appearance:{...R.defaults(s),...R.PRESETS.Male,...${JSON.stringify(app)},noseWidth:+(Math.random()-.5).toFixed(2)},outfit:{items}};
 const pl=A.plan(def);const orig=Worker.prototype.postMessage;const t0=performance.now();const {entry}=await A.prepare(T,def);const total=performance.now()-t0;
 return JSON.stringify({total:Math.round(total),worker:entry.buildMs,shape:entry.shapeMs,steps:entry.steps,parse:entry.parseMs,MB:+(entry.bytes/1e6).toFixed(1)});})()`);console.log(name,r);};
await run('warmup',{hair:'buzz',facialHair:'none'},[]);
await run('tee 1st',{hair:'buzz',facialHair:'none'},['core-tee']);
await run('tee face edit',{hair:'buzz',facialHair:'none'},['core-tee']);
await run('tee hair edit',{hair:'wild_coils',facialHair:'none'},['core-tee']);
await run('tee + beard',{hair:'buzz'},['core-tee']);
await run('hoodie 1st',{hair:'buzz',facialHair:'none'},['core-hoodie']);
await run('hoodie face edit',{hair:'buzz',facialHair:'none'},['core-hoodie']);
process.exit(0);
