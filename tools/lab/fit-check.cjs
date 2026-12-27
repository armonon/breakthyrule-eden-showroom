// Garment Lab fit check: drapes garments on a saved Eden character and measures poke-through with site/lab-fitcheck.mjs.
// Run the local server (node server/eden-server.mjs --port 8791), then (BASE=http://host:port to use another server): BODY="sex=0,weight=.85" node tools/lab/fit-check.cjs <tag> tshirt hoodie trousers shorts skirt dress
// Prints flagged pixels per view (8 around + top); saves overlays to $OUT (default /tmp)/q-<tag>-<garment>-<view>.png. Needs Playwright.
// BODY="k=v,..." node fitq.cjs <tag> kinds... — drape, wait for rest, run clipCheck, save 9-view sheets.
const {chromium}=require('playwright');const fs=require('fs');
const tag=process.argv[2],kinds=process.argv.slice(3);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1440,height:1000}});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('ERR '+m.text().slice(0,200))});
await p.goto((process.env.BASE||'http://127.0.0.1:8791')+'/lab');await p.waitForTimeout(800);
await p.evaluate(async(BODY)=>{const s=await (await fetch('/character-schema-v2.json?v=5')).json();const a={};for(const [k,v] of Object.entries(s.numbers))a[k]=v.default;for(const [k,v] of Object.entries(s.choices))a[k]=v.default;for(const [k,v] of Object.entries(s.colors))a[k]=v.default;a.sex=1;a.weight=.55;for(const kv of BODY.split(',').filter(Boolean)){const [k,v]=kv.split('=');a[k]=+v;}
 localStorage.setItem('eden-character-worn-v2-guest',JSON.stringify({at:Date.now(),appearance:{version:2,name:'Fit',appearance:a,outfit:{}}}));},process.env.BODY||'');
await p.goto((process.env.BASE||'http://127.0.0.1:8791')+'/lab#make');
const rest=async()=>{await p.waitForTimeout(3000);for(let i=0;i<240;i++){await p.waitForTimeout(1000);const ok=await p.evaluate(()=>{const r=window.btrMake?.room;if(!r)return false;const d=r.debug();return !!d.cloth&&!d.solving&&d.st.hung?.block===btrMake.project.block&&d.st.hung.draft===btrMake.project.draft?.sign&&/Draped/.test(document.getElementById('make-status').textContent);});if(ok)break;}await p.waitForTimeout(800);};
await rest();
for(const k of kinds){
 const cur=await p.evaluate(()=>btrMake.project.block||btrMake.project.kind);if(cur!==k){await p.click(`#make-bases button[data-kind=${k}]`);await rest();}
 const r=await p.evaluate(async()=>{const m=await import('/site/lab-fitcheck.mjs?t='+Date.now());const x=await m.clipCheck(btrMake.room,{images:true});return x;});
 if(r.error){console.log(k,r.error);continue;}
 console.log(k.padEnd(9),'total',String(r.total).padStart(5),'|',r.views.map(v=>`${v.pitch>45?'top':v.yaw}:${v.clips}`).join(' '));
 r.pictures.forEach((d,i)=>fs.writeFileSync((process.env.OUT||'/tmp')+`/q-${tag}-${k}-${i}.png`,Buffer.from(d.split(',')[1],'base64')));
}
console.log(errs.slice(0,6).join('\n'));await b.close();})();
