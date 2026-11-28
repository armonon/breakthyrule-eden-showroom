// What the main thread does while Beyond Eden loads: a CPU profile from stepping through the door to a live match.
//   node tools/agent/profile-beyond-entry.mjs URL OUTPUT.json [low|medium|high]
// Reports the long tasks, self time by function, and time by "owner": for each sample, the nearest caller that is the
// game's own code (not three.js or a loader), so library time is charged to whoever asked for it.
import fs from 'node:fs';
import path from 'node:path';
import {openPage,sleep} from './headless-chrome.mjs';
const [url='http://127.0.0.1:8798/showroom.html',out='/private/tmp/beyond-entry.json',preset='medium']=process.argv.slice(2);
fs.mkdirSync(path.dirname(out),{recursive:true});
const p=await openPage({width:1280,height:800,deviceScaleFactor:1,mobile:false}),S='breakThyRuleShowroom',ev=e=>p.evaluate(e);
const wait=async(f,ms=240000)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(f))return;await sleep(400);}throw Error('timeout '+f);};
try{
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('eden-graphics',${JSON.stringify(preset)});window.__long=[];new PerformanceObserver(list=>{for(const e of list.getEntries())__long.push({start:e.startTime,ms:e.duration});}).observe({type:'longtask',buffered:true});`});
 await p.goto(url);await p.ready();await sleep(3000);
 await p.send('Profiler.enable');await p.send('Profiler.setSamplingInterval',{interval:500});await p.send('Profiler.start');
 const t0=await ev('performance.now()');await ev('__long.length=0');
 await ev(`${S}.teleport(11.7,-29)`);
 await wait(`${S}.worlds().world()==='beyond'&&!${S}.worlds().loading()&&${S}.battle().inspect().active`);
 const ms=await ev('performance.now()')-t0;await sleep(1500);
 const {profile}=await p.send('Profiler.stop');
 const nodes=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();for(const n of profile.nodes)for(const c of n.children||[])parent.set(c,n.id);
 const name=f=>(f.functionName||'(anon)')+' '+(f.url.split('/').pop().split('?')[0]||'-')+':'+(f.lineNumber+1);
 const lib=f=>!f.url||/three\.min|GLTFLoader|DRACOLoader|KTX2|meshopt|jolt|vendor|BufferGeometryUtils/i.test(f.url);
 const self=new Map(),owner=new Map(),file=new Map(),add=(m,k,v)=>m.set(k,(m.get(k)||0)+v);
 const dt=profile.timeDeltas||[];let busy=0;
 (profile.samples||[]).forEach((id,i)=>{const n=nodes.get(id),f=n.callFrame,us=dt[i]||0;if(/^\((idle|program)\)$/.test(f.functionName))return;busy+=us;add(self,name(f),us);
  let q=id,o=null;while(q!==undefined){const g=nodes.get(q).callFrame;if(!lib(g)&&g.functionName!=='(root)'){o=g;break;}q=parent.get(q);}
  add(owner,o?name(o):'(library, no game caller) '+name(f),us);add(file,o?(o.url.split('/').pop().split('?')[0]):'(library)',us);});
 const top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,us])=>[k,Math.round(us/1000)]);
 const long=await ev(`(()=>{const l=__long;return {count:l.length,totalMs:Math.round(l.reduce((a,e)=>a+e.ms,0)),worst:l.sort((a,b)=>b.ms-a.ms).slice(0,10).map(e=>[Math.round(e.start),Math.round(e.ms)])}})()`);
 const result={url,preset,entryMs:Math.round(ms),busyMs:Math.round(busy/1000),longTasks:long,byFile:top(file,20),byOwner:top(owner,40),bySelf:top(self,30)};
 fs.writeFileSync(out,JSON.stringify(result,null,1));
 console.log(JSON.stringify({entryMs:result.entryMs,busyMs:result.busyMs,long}));console.log('FILES',JSON.stringify(result.byFile));console.log('OWNERS',JSON.stringify(result.byOwner));console.log('SELF',JSON.stringify(result.bySelf));
}catch(e){console.log("FAILED",e.stack||e);}finally{await p.close?.();process.exit(0);}
