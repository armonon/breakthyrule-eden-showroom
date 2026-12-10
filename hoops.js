'use strict';
// The Orchard Court: pickup basketball in the garden, east of the path to the black box valley.
//
// This file is the only part that is always loaded: the court's ground (garden.js flattens it, eden-flora.js keeps it
// clear, the visitor may walk on it) and a doorman that does nothing until somebody comes near or asks to play. The rest
// comes in then: hoops-sim.js (rules, ball and bots, also run by server/hoops.mjs), hoops-court.js (the place itself)
// and hoops-game.js (players, camera, buttons, sound, score). Their tags sit in showroom.html with type "text/x-lazy",
// which a browser does not load, so build-revision.mjs versions them like every other script.
window.edenCourt=(()=>{
 // Court coordinates (hoops-sim.js) are the world's, moved: x from the middle, z from the line under the hoop.
 const x=12.8,z=46,r={x0:4.3,x1:21.2,z0:31,z1:47.2};
 const out=(px,pz,m)=>Math.max(r.x0-m-px,px-r.x1-m,r.z0-m-pz,pz-r.z1-m);
 return {x,z,rect:r,maxX:r.x1,center:[x,39.6],
  covers:(px,pz,m=0)=>out(px,pz,m)<=0,reaches:(px,pz)=>out(px,pz,0)<=0,
  // 0 on the court, 1 in the rolling ground beyond it.
  settle:(px,pz)=>{const d=Math.hypot(Math.max(r.x0-px,px-r.x1,0),Math.max(r.z0-pz,pz-r.z1,0)),t=Math.min(1,Math.max(0,(d-2.4)/9));return t*t*(3-2*t);},
  far:(px,pz)=>Math.hypot(px-x,pz-39.6)};
})();

// host: {T,scene,renderer,camera,requestDraw,world(),blocked(),position(),appearance(),stand(x,z,lx,lz),mobile,reduced,socket()}
window.createHoops=function createHoops(host){
 const C=window.edenCourt,SHELL=62,NEAR=26,jobs=new Map();let court=null,game=null,state='away',failed=false,wanted=null,prompt=null,shown=false,lastBuild=0;
 function load(name){if(!jobs.has(name))jobs.set(name,new Promise((yes,no)=>{const tag=document.querySelector(`script[type="text/x-lazy"][src^="/${name}"]`),s=document.createElement('script');s.src=tag?.getAttribute('src')||'/'+name;s.onload=yes;s.onerror=()=>{jobs.delete(name);no(Error(name+' did not load'));};document.head.append(s);}));return jobs.get(name);}
 const idle=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:900}):setTimeout(r,60));
 let shellJob=null,gameJob=null;
 function shell(){return shellJob??=(async()=>{await load('hoops-sim.js');await load('hoops-court.js');await idle();court=await window.createHoopsCourt(host,C);court.show(shown);host.requestDraw();return court;})().catch(e=>{shellJob=null;failed=performance.now();throw e;});}
 function play(){return gameJob??=(async()=>{await Promise.all([shell(),load('hoops-game.js')]);game=window.createHoopsGame(host,C,court);await game.ready;host.requestDraw();return game;})().catch(e=>{gameJob=null;failed=performance.now();throw e;});}
 function sayPrompt(on){if(on===!!prompt?.classList.contains('on'))return;if(on&&!prompt){prompt=document.createElement('button');prompt.type='button';prompt.id='hoops-prompt';prompt.innerHTML=host.mobile?'<b>PLAY BALL</b><span>The Orchard Court</span>':'<kbd>E</kbd><b>PLAY BALL</b><span>The Orchard Court</span>';prompt.addEventListener('click',()=>open());document.body.append(prompt);}prompt?.classList.toggle('on',on);}
 window.addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&prompt?.classList.contains('on')&&!game?.playing()&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')){e.preventDefault();e.stopImmediatePropagation();open();}},true);
 async function open(options={}){
  if(game?.playing()||wanted)return;wanted=options;sayPrompt(false);document.body.classList.add('hoops-loading');
  try{if(C.far(host.position().x,host.position().z)>14)host.stand(C.x-6,C.z-9.5,C.x,C.z-1.6);await play();game.open(options);}
  catch(e){console.warn('The court is unavailable:',e.message);host.note?.('The court could not load. Check the connection and try again.');}
  finally{wanted=null;document.body.classList.remove('hoops-loading');host.requestDraw();}
 }
 return {open,
  update(time,dt){
   const p=host.position(),d=C.far(p.x,p.z),here=host.world()==='eden'&&p.z>-9;// behind the garden's doors nothing of the court is kept
   const vis=here&&d<SHELL;if(vis!==shown){shown=vis;court?.show(vis);if(!vis)game?.sleep();}
   if(!vis){sayPrompt(false);return;}
   if(failed&&performance.now()-failed<20000)return;
   if(!shellJob&&d<SHELL-8)shell().catch(()=>{});
   if(!gameJob&&d<NEAR&&court)play().catch(()=>{});
   court?.update(time,dt,d);game?.update(time,dt,d);
   sayPrompt(!game?.playing()&&!host.blocked()&&C.covers(p.x,p.z,1.2));
  },
  playing:()=>!!game?.playing(),busy:()=>!!game?.busy(),pose:()=>game?.pose()||null,blocks:p=>!!court?.blocks(p)&&shown,
  leave:()=>game?.quit(),receive:m=>game?.receive?.(m),inspect:()=>({shown,court:!!court,game:game?.inspect()||null}),get game(){return game;},get court(){return court;},get camera(){return host.camera;},load:()=>play()};
};
