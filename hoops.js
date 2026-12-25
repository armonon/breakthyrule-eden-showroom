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
 // The way in: from the end of the garden's stone path, between the jacaranda and the cypresses, to the half line. The
 // lawn in front of the court is open on both sides of it, so nobody walking at the court meets a wall that is not there.
 const path=[[.5,20.6],[1.2,23.4],[2.9,26.6],[5.6,29.2],[9.2,31.4]],lawn={x0:-2,x1:21.2,z0:25.9,z1:31.1};
 const onPath=(px,pz,w=1.1)=>{if(px<-1||px>11||pz<19||pz>33)return false;for(let i=1;i<path.length;i++){const [ax,az]=path[i-1],dx=path[i][0]-ax,dz=path[i][1]-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz)));if(Math.hypot(px-ax-dx*t,pz-az-dz*t)<w)return true;}return false;};
 return {x,z,rect:r,maxX:r.x1,center:[x,39.6],path,onPath,signs:[],
  covers:(px,pz,m=0)=>out(px,pz,m)<=0,reaches:(px,pz)=>out(px,pz,0)<=0||px>=lawn.x0&&px<=lawn.x1&&pz>=lawn.z0&&pz<=lawn.z1,
  // 0 on the court, 1 in the rolling ground beyond it.
  settle:(px,pz)=>{const d=Math.hypot(Math.max(r.x0-px,px-r.x1,0),Math.max(r.z0-pz,pz-r.z1,0)),t=Math.min(1,Math.max(0,(d-2.4)/9));return t*t*(3-2*t);},
  far:(px,pz)=>Math.hypot(px-x,pz-39.6)};
})();

// The stones of that path and two wooden signs: one where visitors arrive (they face away from the court), one where the
// path leaves the garden. Built with the garden. The scanned stones of eden-photoreal.js stand in for the slabs later.
window.createCourtWay=function(T,garden,{stone,shape,stones,spots}){
 const C=window.edenCourt,hash=n=>{const t=Math.sin(n*127.1)*43758.5453;return t-Math.floor(t);};spots.court=[];
 const curve=new T.CatmullRomCurve3(C.path.map(([x,z])=>new T.Vector3(x,0,z))),n=Math.round(curve.getLength()/.9);
 for(let i=0;i<=n;i++)for(const s of [-1,1]){const k=i*2+(s+1)/2,p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n),o=s*.46,slab=new T.Mesh(shape,stone);if(p.z+Math.abs(t.x*o)>C.rect.z0-.42)continue;// (none under the court's edge)
  slab.position.set(p.x-t.z*o+(hash(k)-.5)*.14,-.015,p.z+t.x*o+(hash(k+40)-.5)*.2);slab.scale.set(.45+hash(k+80)*.13,1,.38+hash(k+120)*.12);slab.rotation.y=hash(k+160)*6.28;slab.receiveShadow=true;stones.add(slab);spots.court.push(slab);}
 const grain=(g,w,h)=>{g.fillStyle='#a98559';g.fillRect(0,0,w,h);for(let i=0;i<h/2;i++){const y=hash(i)*h;g.strokeStyle=hash(i+9)>.5?'rgba(62,37,19,.16)':'rgba(239,211,162,.18)';g.lineWidth=.5+hash(i+5)*1.6;g.beginPath();for(let x=0;x<=w;x+=24){const q=y+Math.sin(x*.009+i)*3;x?g.lineTo(x,q):g.moveTo(x,q);}g.stroke();}};
 const wood=new T.MeshStandardMaterial({color:0x7c5a38,roughness:.92});
 // arrow: -1 left, 1 right, 0 none, as read on that face
 function face(title,line,arrow){const c=document.createElement('canvas');c.width=512;c.height=176;const g=c.getContext('2d');grain(g,512,176);g.strokeStyle='rgba(58,34,16,.55)';g.lineWidth=5;g.strokeRect(9,9,494,158);
  const mid=256-arrow*42;g.textAlign='center';g.textBaseline='middle';for(const [c1,o] of [['rgba(255,236,200,.55)',1.5],['#2c1c10',0]]){g.fillStyle=c1;g.font='600 50px Georgia';g.fillText(title,mid,68+o,400);g.font='italic 31px Georgia';g.fillText(line,mid,124+o,400);}
  if(arrow){const x=256+arrow*205;g.strokeStyle='#8f1f1a';g.lineWidth=13;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(x-arrow*38,88);g.lineTo(x+arrow*22,88);g.moveTo(x-arrow*4,62);g.lineTo(x+arrow*22,88);g.lineTo(x-arrow*4,114);g.stroke();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,roughness:.92});}
 function sign(x,z,turn,front,back,size=1){const g=new T.Group();g.name='Orchard Court sign';g.position.set(x,0,z);g.rotation.y=turn;g.scale.setScalar(size);const post=new T.Mesh(new T.BoxGeometry(.1,1.75,.1),wood);post.position.set(0,.85,-.07);const board=new T.Mesh(new T.BoxGeometry(1.36,.47,.055),[wood,wood,wood,wood,front,back||wood]);board.position.y=1.42;for(const m of [post,board]){m.castShadow=m.receiveShadow=true;g.add(m);}garden.add(g);C.signs.push([x,z,.4]);}
 sign(2.2,5.9,-.2,face('ORCHARD COURT','basketball, right behind you',0),null,.95);
 const a=Math.PI+.3;sign(-.6,24.2,a,face('ORCHARD COURT','basketball',-1),face('GARDEN OF EDEN','back the way you came',-1));
};

// host: {T,scene,renderer,camera,requestDraw,world(),blocked(),position(),appearance(),stand(x,z,lx,lz),mobile,reduced,socket()}
window.createHoops=function createHoops(host){
 const C=window.edenCourt,SHELL=62,NEAR=26,jobs=new Map();let court=null,game=null,state='away',failed=false,wanted=null,prompt=null,shown=false,lastBuild=0;
 function load(name){if(!jobs.has(name))jobs.set(name,new Promise((yes,no)=>{const tag=document.querySelector(`script[type="text/x-lazy"][src^="/${name}"]`),s=document.createElement('script');s.src=tag?.getAttribute('src')||'/'+name;s.onload=yes;s.onerror=()=>{jobs.delete(name);no(Error(name+' did not load'));};document.head.append(s);}));return jobs.get(name);}
 const idle=()=>new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:900}):setTimeout(r,60));
 let shellJob=null,gameJob=null;
 function shell(){return shellJob??=(async()=>{await load('hoops-sim.js');await load('hoops-court.js');await idle();court=await window.createHoopsCourt(host,C);court.show(shown);host.requestDraw();return court;})().catch(e=>{shellJob=null;failed=performance.now();throw e;});}
 function play(){return gameJob??=(async()=>{await Promise.all([shell(),load('hoops-body.js'),load('hoops-game.js')]);game=window.createHoopsGame(host,C,court);await game.ready;host.requestDraw();return game;})().catch(e=>{gameJob=null;failed=performance.now();throw e;});}
 function sayPrompt(on){if(on===!!prompt?.classList.contains('on'))return;if(on&&!prompt){prompt=document.createElement('button');prompt.type='button';prompt.id='hoops-prompt';prompt.innerHTML=host.mobile?'<b>PLAY BALL</b><span>The Orchard Court</span>':'<kbd>E</kbd><b>PLAY BALL</b><span>The Orchard Court</span>';prompt.addEventListener('click',()=>open());document.body.append(prompt);}prompt?.classList.toggle('on',on);}
 window.addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&prompt?.classList.contains('on')&&!game?.playing()&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')){e.preventDefault();e.stopImmediatePropagation();open();}},true);
 async function open(options={}){
  if(game?.playing()||wanted)return;wanted=options;sayPrompt(false);document.body.classList.add('hoops-loading');if(!document.getElementById('hoops-loading')){const el=document.createElement('div');el.id='hoops-loading';el.setAttribute('role','status');el.innerHTML='<span class="btr-apple" aria-hidden="true"><i></i></span>The Orchard Court';document.body.append(el);}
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
  playing:()=>!!game?.playing(),busy:()=>!!game?.busy(),pose:()=>game?.pose()||null,blocks:p=>C.signs.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r)||!!court?.blocks(p)&&shown,
  leave:()=>game?.quit(),receive:m=>game?.receive?.(m),inspect:()=>({shown,court:!!court,game:game?.inspect()||null}),get game(){return game;},get court(){return court;},get camera(){return host.camera;},load:()=>play()};
};
