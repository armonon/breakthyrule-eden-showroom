'use strict';
// A bowl in the ground south of the amphitheatre's back rows; the black box sits on its floor, out of sight of the
// library and the spawn path. garden.js sinks the terrain by height(), app.js walks on it, eden-flora rings it.
window.edenValley=(()=>{
 const x=-12,z=42,floor=6.8,rim=15,depth=5,ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 // The path in: from the garden's south edge round to the east rim, so the gap in the trees faces away from the library.
 const path=[[-2.4,25.2],[-1.6,30],[3,34.5],[3.6,40.6]];
 const near=(px,pz,A,Bp)=>{const ax=A[0],az=A[1],bx=Bp[0],bz=Bp[1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(px-ax-dx*t,pz-az-dz*t)<1.6;};
 return {x,z,floor,rim,depth,path,
  // Beyond the garden's south edge only the path and the valley can be walked.
  reaches:(px,pz)=>{if(Math.hypot(px-x,pz-z)<rim+.5)return true;for(let i=1;i<path.length;i++)if(near(px,pz,path[i-1],path[i]))return true;return false;},
  // Asked for tens of thousands of times a frame in a match (every foot, every bot), nearly always far from here: leave early.
  height:(px,pz)=>{const dx=px-x,dz=pz-z,d=dx*dx+dz*dz;return d>=rim*rim?0:-depth*(1-ease((Math.sqrt(d)-floor)/(rim-floor)));}};
})();

// The black box: a plain black cube, white inside, with a doorway in its north wall onto a white world much larger
// than the cube: a 57 m corridor, Hall One with hanging white cubes, Hall Two with a smaller floating black box, and
// a corridor that fades into white without end. Laid out in the doorway's frame (+x through the doorway).
window.createBlackBox=function createBlackBox(T,pockets){
 const valley=window.edenValley,width=2.2,height=3.4;
 const outer={x0:-7.65,x1:.75,z0:-4.2,z1:4.2,h:8.4},shell=.25;
 const inner={x0:outer.x0+shell,x1:outer.x1-shell,z0:outer.z0+shell,z1:outer.z1-shell,h:outer.h-shell};
 const door={x0:-2.15,x1:-.35,h:3},frame=inner.x1-1; // entrance in the +z face; the doorway frame stands into the room
 const hallOne={x0:18.5,x1:42.5,z0:-25.3,z1:-1.3,h:12},hallTwo={x0:56.7,x1:86.7,z0:-15,z1:15,h:16},corridorB={x0:44.5,x1:46.7,z0:1.3,z1:119.5};
 const m=.3,{rect}=pockets,within=(q,r)=>q.x>r[0]&&q.x<r[1]&&q.z>r[2]&&q.z<r[3];
 const footprint=rect(outer.x0-m,outer.x1+m,outer.z0-m,outer.z1+m),room=rect(inner.x0+m,inner.x1-m,inner.z0+m,inner.z1-m);
 const entrance=rect(door.x0+m,door.x1-m,inner.z1-1,outer.z1+m+.01),tunnel=rect(frame-1,inner.x1-.25,-width/2+m,width/2-m),jambs=rect(frame-m,outer.x1,-width/2-.4-m,width/2+.4+m);
 // Who may go in: everyone who has broken all ten rules (eden-rules.js keeps them in localStorage), and anyone the
 // story already let in (keys, ticket, cube, garment), so nobody loses a way they had. ?box=open for checks.
 const FORCE=/[?&]box=open\b/.test(location.search),RULES=10;let brokenN=0,readAt=-1e9,tick=null;
 function broken(){const now=performance.now();if(now-readAt>900){readAt=now;try{brokenN=(JSON.parse(localStorage.getItem('eden-rules-v1')||'{}').broken||[]).length;}catch{brokenN=0;}}return brokenN;}
  // Open for everyone (owner's choice, 25 December 2026: the ten rules game is gone, so nothing could unseal it).
 const open=()=>true;
 const printerAt={x:-5.3,z:-.2,turn:-.42},printerBlock=rect(printerAt.x-1.05,printerAt.x+1.05,printerAt.z-1.2,printerAt.z+1.2);
 const monolith=new T.Vector3((hallTwo.x0+hallTwo.x1)/2,3.2,(hallTwo.z0+hallTwo.z1)/2);
 const place=pockets.place({name:'Black box',caption:['THE WHITE WORLD','BREAKTHYRULE / INSIDE THE BLACK BOX'],
  // The cube's centre is 3.45 m behind the doorway; turned so the entrance faces east, up the valley path.
  position:new T.Vector3(valley.x,-valley.depth,valley.z-3.45),rotation:Math.PI/2,offset:new T.Vector3(1000,valley.depth,0),
  width,height,beyond:outer.x1,behind:1.5,
  walk:[rect(frame+.25,56.5-m,-width/2+m,width/2-m),
   rect(28.5+m,31.5-m,hallOne.z1-.5,-width/2+.5),rect(hallOne.x0+m,hallOne.x1-m,hallOne.z0+m,hallOne.z1-m),
   rect(55.5,hallTwo.x0+.5,-width/2+m,width/2-m),rect(hallTwo.x0+m,hallTwo.x1-m,hallTwo.z0+m,hallTwo.z1-m),
   rect(corridorB.x0+m,corridorB.x1-m,width/2-.5,corridorB.z1-m)],
  solid:[rect(monolith.x-2.1-m,monolith.x+2.1+m,monolith.z-2.1-m,monolith.z+2.1+m)],
  // The entrance is sealed until every rule is broken (owner's choice); the printer inside is solid.
  blocksOutside:q=>within(q,footprint)&&(!open()&&within(q,entrance)||within(q,printerBlock)||!within(q,tunnel)&&!within(q,entrance)&&(!within(q,room)||within(q,jambs))),
  update:(eye,inside)=>tick?.(eye,inside),
  enclosedOutside:q=>q.x>inner.x0&&q.x<inner.x1&&q.z>inner.z0&&q.z<inner.z1,
  seen:q=>q.x>outer.x0&&q.z>outer.z0&&q.z<outer.z1+14});

 // Stepping stones along the valley path and down its side to the entrance.
 const stone=new T.MeshStandardMaterial({color:0xcfccbb,roughness:.95}),slabShape=new T.CylinderGeometry(1,1.07,.065,9);
 const points=[...valley.path,[valley.x+5.4,valley.z-2.3]].map(([x,z])=>new T.Vector3(x,0,z));let i=0;
 for(let k=1;k<points.length;k++)for(let j=0,n=Math.ceil(points[k-1].distanceTo(points[k])/.9);j<n;j++,i++){
  const p=points[k-1].clone().lerp(points[k],j/n),slab=new T.Mesh(slabShape,stone);
  slab.position.set(p.x+Math.sin(i*1.7)*.12,valley.height(p.x,p.z)-.015,p.z);slab.scale.set(.5,1,.44);slab.rotation.y=i*.8;slab.receiveShadow=true;place.real.parent.add(slab);
 }

 // Outside: a matte black cube, solid but for the entrance.
 const black=new T.MeshStandardMaterial({color:0x060606,roughness:.72});
 function slab(x0,x1,y0,y1,z0,z1){
  const mesh=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),black);mesh.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  mesh.castShadow=mesh.receiveShadow=true;place.real.add(mesh);
 }
 const lining=.02; // the white lining sits just in front of the shell's inner faces
 slab(outer.x0,outer.x1,0,outer.h,outer.z0,inner.z0-lining);
 slab(outer.x0,door.x0-.01,0,outer.h,inner.z1+lining,outer.z1);
 slab(door.x1+.01,outer.x1,0,outer.h,inner.z1+lining,outer.z1);
 slab(door.x0-.01,door.x1+.01,door.h+.01,outer.h,inner.z1+lining,outer.z1);
 slab(outer.x0,inner.x0-lining,0,outer.h,inner.z0-lining,inner.z1+lining);
 slab(inner.x1+lining,outer.x1,0,outer.h,inner.z0-lining,inner.z1+lining);
 slab(inner.x0-lining,inner.x1+lining,inner.h+lining,outer.h,inner.z0-lining,inner.z1+lining);

 // Inside the cube: empty white, with a deep frame around the doorway.
 const here=pockets.white('Black box interior',place.real);
 here.room(inner.x0,inner.x1,inner.z0,inner.z1,inner.h,[{side:'s',from:door.x0,to:door.x1,height:door.h}]);
 for(const [z0,z1,y0,y1] of [[-width/2-.4,-width/2,0,height+.4],[width/2,width/2+.4,0,height+.4],[-width/2,width/2,height,height+.4]])
  here.edges(here.solid(frame,inner.x1,y0,y1,z0,z1));
 here.finish();

 // The white world.
 const there=place.white,rng=(seed=>()=>(seed=(seed*16807)%2147483647)/2147483647)(7);
 there.room(frame,56.5,-width/2,width/2,height,[{side:'n',from:28.5,to:31.5},{side:'s',from:corridorB.x0,to:corridorB.x1},{side:'e',from:-width/2,to:width/2}]);
 there.room(hallOne.x0,hallOne.x1,hallOne.z0,hallOne.z1,hallOne.h,[{side:'s',from:28.5,to:31.5,height}]);
 there.room(hallTwo.x0,hallTwo.x1,hallTwo.z0,hallTwo.z1,hallTwo.h,[{side:'w',from:-width/2,to:width/2,height}]);
 there.room(corridorB.x0,corridorB.x1,corridorB.z0,corridorB.z1,height,[{side:'n',from:corridorB.x0,to:corridorB.x1}]);
 // Hall One: white cubes hanging in the air, each turned a little.
 for(let i=0;i<14;i++){
  const size=.5+rng()*2.4,g=new T.BoxGeometry(size,size,size).toNonIndexed();
  g.rotateX((rng()-.5)*.9);g.rotateY(rng()*Math.PI);
  g.translate(hallOne.x0+3+rng()*(hallOne.x1-hallOne.x0-6),3.6+rng()*6.4,hallOne.z0+3+rng()*(hallOne.z1-hallOne.z0-6));
  there.edges(there.add(g));
 }
 there.finish();
 // Hall Two: the black box again, smaller, hovering over a soft shadow.
 const cube=new T.Mesh(new T.BoxGeometry(4.2,4.2,4.2),new T.MeshBasicMaterial({color:0x000000,fog:false}));
 cube.position.copy(monolith);cube.name='Black box within';place.far.add(cube);
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const ctx=shade.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,'rgba(0,0,0,.28)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 const pool=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,fog:false}));
 pool.rotation.x=-Math.PI/2;pool.position.set(monolith.x,.01,monolith.z);place.far.add(pool);

 // ---------------------------------------------------------------- the seal, the printer, the way into the Garment Lab
 // The seal: a black slab in the entrance that counts the rules broken; it is gone once all ten are.
 const sealArt=document.createElement('canvas');sealArt.width=512;sealArt.height=768;const sealTex=new T.CanvasTexture(sealArt);sealTex.colorSpace=T.SRGBColorSpace;let sealShown=-1;
 function paintSeal(n){if(n===sealShown)return;sealShown=n;const g=sealArt.getContext('2d');g.fillStyle='#050505';g.fillRect(0,0,512,768);g.textAlign='center';g.fillStyle='#e9e4d8';
  g.font='600 30px Georgia,serif';g.fillText('BREAK ALL TEN RULES',256,300);g.font='700 120px Georgia,serif';g.fillText(n+' / '+RULES,256,440);
  g.font='22px Georgia,serif';g.fillStyle='#8c887e';g.fillText('THE BOX OPENS FOR THOSE WHO DO',256,500);sealTex.needsUpdate=true;}
 const seal=new T.Mesh(new T.BoxGeometry(door.x1-door.x0+.02,door.h+.02,shell*.6),[black,black,black,black,new T.MeshBasicMaterial({map:sealTex}),black]);
 seal.position.set((door.x0+door.x1)/2,door.h/2,outer.z1-shell*.3);seal.name='Black box seal';place.real.add(seal);

 // A direct-to-garment printer in the cube's white room (an original machine, no maker's name): a white body on a
 // stand, a platen with a tee that slides in and out under the bridge, ink bottles, a lit screen. Built of boxes that
 // share six materials; drawn only from close by, since the cube hides it from everywhere else.
 const printer=new T.Group();printer.name='Garment printer';printer.position.set(printerAt.x,0,printerAt.z);printer.rotation.y=printerAt.turn;printer.visible=false;place.real.add(printer);
 const lit=(color,glow=.55,rough=.6)=>new T.MeshStandardMaterial({color,roughness:rough,emissive:color,emissiveIntensity:glow});
 const M={body:lit(0xe2e5ea,.4,.45),trim:lit(0xc9ccd0,.45,.4),dark:lit(0x1c1d20,.25,.35),steel:lit(0x8f949b,.3,.3),tee:lit(0xffffff,.7,.9)};
 const part=(w,h,d,x,y,z,m,parent=printer)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;};
 for(const z of [-.62,.62]){part(.74,.66,.06,0,.33,z,M.dark);part(.9,.05,.12,0,.025,z,M.dark);}
 part(.7,.04,1.24,0,.3,0,M.dark);part(.06,.5,1.24,-.3,.4,0,M.dark);
 part(1.04,.4,1.56,0,.88,0,M.body);part(1.06,.05,1.58,0,.675,0,M.trim);           // body and its base rail
 part(.62,.24,1.5,-.16,1.2,0,M.body);part(.64,.04,1.52,-.16,1.33,0,M.trim);        // the bridge over the platen
 part(.03,.13,1.1,.16,1.2,0,M.dark);                                               // window into the bridge
 part(.05,.17,.98,.5,.93,-.1,M.dark);                                              // the mouth the platen runs into
 part(.3,.2,.36,-.2,1.44,.5,M.trim);                                               // ink bay
 [0x19b5e6,0xe6198f,0xf2d61f,0x111111,0xffffff,0xffffff].forEach((c,i)=>part(.07,.14,.07,-.29+(i%3)*.09,1.5,.42+Math.floor(i/3)*.14,lit(c,.6,.4)));
 const panel=part(.05,.26,.34,.5,1.06,.56,M.dark);panel.rotation.z=-.35;
 const screenArt=document.createElement('canvas');screenArt.width=256;screenArt.height=160;const screenTex=new T.CanvasTexture(screenArt);screenTex.colorSpace=T.SRGBColorSpace;
 const screen=new T.Mesh(new T.PlaneGeometry(.26,.16),new T.MeshBasicMaterial({map:screenTex}));screen.rotation.y=Math.PI/2;screen.position.set(.03,0,0);panel.add(screen);
 const lamp=part(.035,.035,.035,.52,1.17,-.62,new T.MeshBasicMaterial({color:0x35ff7a}));
 const platen=new T.Group();platen.position.set(.5,.845,-.1);printer.add(platen);
 part(.66,.03,.46,0,0,0,M.dark,platen);part(.08,.05,.3,-.1,-.04,0,M.steel,platen);
 const teeArt=document.createElement('canvas');teeArt.width=teeArt.height=256;{const g=teeArt.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);g.fillStyle='#c8102e';g.beginPath();g.arc(118,136,44,0,7);g.arc(144,136,44,0,7);g.fill();g.fillStyle='#1d6b2c';g.beginPath();g.ellipse(150,78,22,9,-.6,0,7);g.fill();g.fillStyle='#111';g.font='700 20px Georgia,serif';g.textAlign='center';g.fillText('BREAK THY RULE',128,222);}
 const teeTex=new T.CanvasTexture(teeArt);teeTex.colorSpace=T.SRGBColorSpace;
 const tee=new T.Mesh(new T.BoxGeometry(.56,.012,.4),[M.tee,M.tee,new T.MeshBasicMaterial({map:teeTex}),M.tee,M.tee,M.tee]);tee.position.y=.022;tee.rotation.y=Math.PI/2;platen.add(tee);
 const head=part(.12,.09,.16,.16,1.2,0,M.steel);
 function paintScreen(text){const g=screenArt.getContext('2d');g.fillStyle='#07131a';g.fillRect(0,0,256,160);g.fillStyle='#7fe7ff';g.textAlign='center';g.font='700 22px ui-monospace,Menlo,monospace';g.fillText('GARMENT LAB',128,52);g.font='18px ui-monospace,Menlo,monospace';g.fillStyle='#e9fbff';g.fillText(text,128,98);g.fillStyle='#35ff7a';g.fillRect(40,122,176,8);screenTex.needsUpdate=true;}
 paintScreen('READY TO PRINT');
 // The room's sign, on the wall behind the machine.
 const signArt=document.createElement('canvas');signArt.width=1024;signArt.height=256;{const g=signArt.getContext('2d');g.clearRect(0,0,1024,256);g.fillStyle='#0a0a0a';g.textAlign='center';g.font='700 92px Georgia,serif';g.fillText('THE GARMENT LAB',512,120);g.font='30px Georgia,serif';g.fillStyle='#555';g.fillText('YOU BROKE EVERY RULE · NOW MAKE YOUR OWN',512,196);}
 const signTex=new T.CanvasTexture(signArt);signTex.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(4.4,1.1),new T.MeshBasicMaterial({map:signTex,transparent:true}));sign.rotation.y=Math.PI/2;sign.position.set(inner.x0+.04,3.4,0);sign.visible=false;place.real.add(sign);

 // Walking up to it offers the door: the real Garment Lab (/lab), carrying the free piece if one was made in the cube.
 let prompt=null,near=false,leaving=false;
 const touch=matchMedia('(pointer:coarse)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const b64=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 function labUrl(){let d=null;try{d=JSON.parse(localStorage.getItem('eden-free-garment-v1')||'null')?.design;}catch{}return d&&(d.picks?.front?.length||d.picks?.back?.length)?'/lab?design='+b64(d)+'#build':'/lab#build';}
 function enter(){
  if(leaving||!near||!open())return false;leaving=true;try{document.exitPointerLock?.();}catch{}paintScreen('PRINTING…');
  const veil=document.createElement('div');veil.setAttribute('role','status');
  veil.style.cssText='position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:#fff;color:#0a0a0a;font:700 clamp(22px,4vw,44px)/1.2 Georgia,serif;letter-spacing:.12em;text-align:center;opacity:0;transition:opacity .6s ease';
  veil.textContent='THE GARMENT LAB';document.body.append(veil);requestAnimationFrame(()=>{veil.style.opacity='1';});
  setTimeout(()=>{location.assign(labUrl());},reduced?60:750);return true;
 }
 function showPrompt(on){
  if(on&&!prompt){prompt=document.createElement('button');prompt.type='button';prompt.id='blackbox-prompt';
   prompt.style.cssText='position:fixed;left:50%;bottom:calc(22% + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:10px;min-height:44px;padding:10px 18px;border:1px solid #0a0a0a;border-radius:4px;background:#fff;color:#0a0a0a;font:600 13px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;cursor:pointer';
   prompt.innerHTML=(touch?'':'<kbd style="padding:4px 8px;border:1px solid #0a0a0a;border-radius:3px;font:inherit">E</kbd>')+'<span>ENTER THE GARMENT LAB</span>';
   prompt.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();enter();});document.body.append(prompt);}
  if(prompt)prompt.hidden=!on;
 }
 addEventListener('keydown',event=>{if(!near||event.repeat||event.code!=='KeyE'&&event.code!=='KeyF'||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName||''))return;if(enter()){event.preventDefault();event.stopPropagation();}},true);
 tick=(eye,inside)=>{
  const l=place.toReal(eye),lx=l.x,ly=l.y,lz=l.z,isOpen=open(),close=!inside&&Math.abs(lx)<26&&Math.abs(lz)<26;
  seal.visible=!isOpen;if(!isOpen&&close)paintSeal(broken());
  const inRoom=!inside&&lx>inner.x0-1&&lx<inner.x1+1&&lz>inner.z0-1&&lz<outer.z1+9&&Math.abs(ly-1.7)<6;
  printer.visible=sign.visible=inRoom;
  const was=near;near=inRoom&&isOpen&&!leaving&&Math.hypot(lx-printerAt.x,lz-printerAt.z)<2.7&&lz<inner.z1;
  if(near!==was)showPrompt(near);
  if(inRoom&&!reduced){const t=performance.now()/1000,cycle=(t%9)/9,out=cycle<.18?cycle/.18:cycle<.3?1:cycle<.48?1-(cycle-.3)/.18:0,e=out*out*(3-2*out);
   platen.position.x=.1+.46*e;head.position.z=out<.02?Math.sin(t*5.2)*.52:0;lamp.material.color.setHex(out<.02?0xffb020:0x35ff7a);}
 };
 place.printer={inspect:()=>({open:open(),broken:broken(),near,sealed:seal.visible,shown:printer.visible}),enter};
 return place;
};
