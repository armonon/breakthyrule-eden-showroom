// node tools/mobile/pad-check.mjs <out> [game ...]: every game's touch buttons on a phone, upright and sideways: a
// picture of each, and no button off the screen, under 40 px or on top of another. Games: garden fight bout match court
// expedition cowninja world fort valley. (BREAKLINE has its own: tools/breakline/upright-check.mjs.) Run a few at a time.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {openPage,sleep} from '../agent/headless-chrome.mjs';
const root=process.cwd(),out=process.argv[2]||'reports/pad';fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
const server=http.createServer((q,r)=>{const p=path.normalize(path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname)));if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404).end();return;}r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`;
const S='window.breakThyRuleShowroom',ready=`!!${S}?.getState?.().ready`;
const GAMES={
 garden:['showroom.html',ready,`true`],
 fight:['showroom.html',ready,`document.querySelector('[data-command=fight]').click()`],
 bout:['showroom.html',ready,`document.body.classList.add('fight-night')`],
 match:['showroom.html',ready,`document.getElementById('battle-launch').click()`,`!!${S}.battle?.()?.active?.()&&document.body.classList.contains('touch-arena')`],
 court:['showroom.html',ready,`${S}.hoops().open({start:true})`,`!!document.querySelector('#hoops.touching:not(.menu) .tb.shoot')`],
 expedition:['expedition.html',`!!document.querySelector('#night-solo')?.getClientRects().length&&!document.querySelector('#night-solo').disabled`,`document.querySelector('#night-solo').click()`,`!!document.querySelector('#touch-controls:not([hidden])')`],
 cowninja:['cowninja.html',`!document.querySelector('#cn-gate').hidden`,`document.querySelector('#cn-gate button').click()`],
 world:['open-world.html',`!!document.querySelector('#fw-title:not([hidden]) #fw-start')&&!document.querySelector('.world-loading:not([hidden])')`,`document.querySelector('#fw-start').click()`,`document.querySelector('#fw-title').hidden`],
 fort:['fort-lab.html',`!!window.fortLab`,`true`],
 valley:['valley.html',`document.querySelector('#veil').dataset.state!=='loading'`,`document.querySelector('#veil button').click()`]};
const measure=`(()=>{const seen=e=>{const r=e.getBoundingClientRect();if(!r.width)return false;for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.visibility==='hidden'||s.display==='none'||+s.opacity<.05)return false;}return true;};
 const L=[...document.querySelectorAll('button[data-xb]')].filter(seen).map(e=>{const r=e.getBoundingClientRect(),w=document.createRange();w.selectNodeContents(e);const t=w.getBoundingClientRect();return{n:(e.dataset.xb+' '+e.textContent.trim()).trim(),x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,wide:t.width>r.width-2};});
 const bad=[];for(const a of L){if(a.x-a.w/2<0||a.y-a.h/2<0||a.x+a.w/2>innerWidth||a.y+a.h/2>innerHeight)bad.push('off '+a.n);if(Math.min(a.w,a.h)<40)bad.push('small '+a.n+' '+Math.round(a.w)+'x'+Math.round(a.h));if(a.wide)bad.push('caption '+a.n);
  for(const b of L)if(b!==a&&b.n>a.n){const pill=r=>Math.abs(r.w-r.h)>8,dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);if(pill(a)||pill(b)?dx<(a.w+b.w)/2-1&&dy<(a.h+b.h)/2-1:Math.hypot(dx,dy)<(a.w+b.w)/2-2)bad.push(a.n+' / '+b.n);}}
 return JSON.stringify({buttons:L.map(a=>a.n),bad});})()`;
let failed=0;
await Promise.all((process.argv.length>3?process.argv.slice(3):Object.keys(GAMES)).map(async name=>{const [url,when,go,then]=GAMES[name],p=await openPage({width:390,height:844,deviceScaleFactor:2,mobile:true});
 try{const until=async(e,ms=90000)=>{const t=Date.now();while(!await p.evaluate(e).catch(()=>false)){if(Date.now()-t>ms)throw Error('timed out: '+e);await sleep(250);}};
  await p.goto(base+url);await until(when);await sleep(1500);await p.evaluate(`(()=>{${go}})();true`);if(then)await until(then);await sleep(6000);
  for(const [tag,width,height] of [['upright',390,844],['small',360,640],['sideways',844,390]]){await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true});await sleep(1500);
   const m=JSON.parse(await p.evaluate(measure));if(m.bad.length||!m.buttons.length&&name!=='valley')failed++;console.log(m.bad.length?'LOOK':'ok  ',name,tag,m.buttons.length,m.bad.join(' | '));if(tag==='upright')console.log('     ',m.buttons.join(', '));await p.shot(path.join(out,`${name}-${tag}.jpg`));}
  // A real finger on A (or X, where there is no A): the button must take the press and let it go.
  const at=JSON.parse(await p.evaluate(`(()=>{const e=[...document.querySelectorAll('button[data-xb=A],button[data-xb=X],button[data-fight=f]')].find(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width&&(t===e||e.contains(t));});if(!e)return 'null';window.padSeen=0;new MutationObserver(()=>{if(e.matches('.on,.down'))padSeen|=1;else if(padSeen)padSeen|=2;}).observe(e,{attributes:true});e.addEventListener('pointerdown',()=>{if(e.dataset.fight)padSeen|=1;});e.addEventListener('pointerup',()=>{if(e.dataset.fight)padSeen|=2;});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;window.padTop=e.textContent.trim();return JSON.stringify({x,y});})()`));
  if(at){await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});await sleep(300);await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(300);let took=0;for(let i=0;i<20&&(took=await p.evaluate('padSeen'))!==3;i++)await sleep(250);if(took!==3)failed++;console.log(took===3?'ok  ':'LOOK',name,'takes a press',took,await p.evaluate('padTop'));}
  const e=p.problems.filter(x=>x.startsWith('EXC'));if(e.length){failed++;console.log('LOOK',name,e.slice(0,2).join('\n'));}
 }catch(e){failed++;console.log('LOOK',name,e.message);await p.shot(path.join(out,`${name}-stuck.jpg`)).catch(()=>{});}finally{await p.close();}}));
server.close();console.log(failed?failed+' to look at':'all fine');process.exit(failed?1:0);
