// node tools/world/free-world-hitch.mjs <url> [--mobile] [--seconds=30]
// Walks a fixed route through the dead city from the first moment you may play, records every frame, and says for each
// long one what the page was doing in it (a CPU profile lined up with the frames) and what was new (shaders, textures).
import {openPage,sleep} from '../agent/headless-chrome.mjs';
const args=process.argv.slice(2),mobile=args.includes('--mobile'),secs=+(args.find(a=>a.startsWith('--seconds='))||'=30').split('=')[1],url=(args.find(a=>!a.startsWith('--'))||'http://127.0.0.1:8947').replace(/\/$/,'');
const p=await openPage(mobile?{width:390,height:844,deviceScaleFactor:3,mobile:true}:{width:1440,height:900,deviceScaleFactor:2}),ev=c=>p.evaluate(c);
try{
 await p.goto(url+'/open-world.html?server=0&hollow=9999');
 for(let i=0;i<600&&(await ev('openWorld?.mode?.phase').catch(()=>0))!=='title';i++)await sleep(100);const t9=Date.now();while(await ev(`document.body.classList.contains('fw-warming')`))await sleep(50);console.log('warm-up after the title appeared:',Date.now()-t9,'ms');await sleep(500);
 await ev(`window.__f=[];(()=>{const R=openWorld.renderer.info;let q=performance.now();const f=t=>{const n=performance.now();__f.push([n,n-q,R.programs.length,R.memory.textures,R.memory.geometries]);q=n;requestAnimationFrame(f);};requestAnimationFrame(f);})();0`);
 await p.send('Profiler.enable');await p.send('Profiler.setSamplingInterval',{interval:500});await p.send('Profiler.start');const zero=await ev('performance.now()');
 {const [x,y]=JSON.parse(await ev(`(()=>{const r=document.getElementById('fw-start').getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2]);})()`));for(const type of ['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});}// a real click: sound may start
 for(let i=0;i<200&&(await ev('openWorld.mode.phase'))!=='play';i++)await sleep(50);await sleep(600);
 const route=[[12,-30],[12,-62],[36,-62],[36,-100],[0,-100],[-40,-90],[-60,-62],[-20,-60],[20,-60],[70,-60],[90,-90],[60,-120]],t0=Date.now();
 await ev(`openWorld.held.add('w');openWorld.held.add('shift');0`);let i=1;
 while(Date.now()-t0<secs*1000){const [x,z]=route[i%route.length],r=JSON.parse(await ev(`JSON.stringify((()=>{const q=openWorld.pos,d=Math.hypot(${x}-q.x,${z}-q.z);openWorld.turn(Math.atan2(${x}-q.x,${z}-q.z),0);return d;})())`));if(r<3||Date.now()-(route.at||t0)>7000){if(r>=3)await ev(`openWorld.teleport(${x},${z})`);i++;route.at=Date.now();}await sleep(120);}
 await ev(`openWorld.held.clear();0`);const {profile}=await p.send('Profiler.stop'),F=JSON.parse(await ev('JSON.stringify(__f)'));
 const by=new Map(profile.nodes.map(n=>[n.id,n])),up=new Map();for(const n of profile.nodes)for(const c of n.children||[])up.set(c,n.id);
 let t=0;const at=profile.timeDeltas.map(d=>t+=d),name=n=>n.callFrame.functionName||'('+n.callFrame.url.split('/').pop().split('?')[0]+':'+n.callFrame.lineNumber+')';
 const d=F.map(f=>f[1]).slice(2),s=[...d].sort((a,b)=>a-b),q=k=>+s[Math.floor(k*(s.length-1))].toFixed(1);
 console.log((mobile?'phone':'desktop')+': '+JSON.stringify({frames:d.length,fps:Math.round(1000/(d.reduce((a,b)=>a+b)/d.length)),p95:q(.95),p99:q(.99),worst:q(1),over25:d.filter(x=>x>25).length,over50:d.filter(x=>x>50).length,ratio:await ev('openWorld.renderer.getPixelRatio()'),draws:await ev('openWorld.stats().drawCalls')}));
 F.forEach((f,k)=>{if(k<2||f[1]<25)return;const a=(f[0]-f[1]-zero)*1000,b=(f[0]-zero)*1000,self={},own={};
  for(let j=0;j<at.length;j++){if(at[j]<a||at[j]>b)continue;const n=by.get(profile.samples[j]),w=profile.timeDeltas[j]/1000;self[name(n)]=(self[name(n)]||0)+w;const seen=new Set();for(let id=n.id;id;id=up.get(id)){const m=by.get(id),u=m.callFrame.url;if(/three\.min|^$/.test(u))continue;const l=u.split('/').pop().split('?')[0]+':'+name(m)+':'+m.callFrame.lineNumber;if(!seen.has(l)){seen.add(l);own[l]=(own[l]||0)+w;}}}
  const top=o=>Object.entries(o).sort((x,y)=>y[1]-x[1]).slice(0,6).map(([k,v])=>k+' '+v.toFixed(0)).join(', ');
  if(f[1]>32)console.log(`${((f[0]-zero)/1000).toFixed(1)}s ${f[1].toFixed(0)}ms +${f[2]-F[k-1][2]}sh +${f[3]-F[k-1][3]}tex +${f[4]-F[k-1][4]}geo | ${top(self)} || ${top(own)}`);});
}finally{await p.close();}
