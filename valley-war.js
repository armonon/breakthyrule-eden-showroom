'use strict';
// Thy Valley: what a fight does to the ground and the houses (valley.html). Buildings come down as beams, stones and thatch
// that fall, bounce and lie as rubble (of what the building was made of), leaving a scorched patch and a low ruin heap;
// powder kegs and thrown bombs burst into fire and smoke; badly damaged buildings smoke and smoulder. All drawn here with
// instanced meshes (blocks, logs, puffs, scorches, shock rings) and one lamp; nothing moves while there is nothing to show.
//   createValleyWar(THREE, game, {height}) -> {event(e, sim), update(dt, night), impact(x, y, z), spark(x, y, z)}
(function(root){
 root.createValleyWar=function(T,game,{height}){
  const {scene,view,mobile}=game,CAP=mobile?260:700,PUFFS=mobile?150:360,PI=Math.PI,G=-17;
  const rnd=(a=0,b=1)=>a+Math.random()*(b-a),ground=(x,z)=>Math.max(0,height(x,z)),few=n=>Math.max(1,Math.round(n*(mobile?.55:1)));
  // ---------------------------------------------------------------- chunks: unit boxes and unit logs (pointed at one end), oldest first
  const M=new T.Matrix4(),C=new T.Color(),P=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),AX=new T.Vector3(),UP=new T.Vector3(0,1,0);
  const logGeo=(()=>{const g=new T.CylinderGeometry(.5,.5,.82,7,1).translate(-0,-.09,0),tip=new T.ConeGeometry(.5,.18,7).translate(0,.41,0),P0=[],N0=[];for(const q of [g,tip]){const n=q.toNonIndexed();P0.push(...n.attributes.position.array);N0.push(...n.attributes.normal.array);}const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(P0,3));out.setAttribute('normal',new T.Float32BufferAttribute(N0,3));return out.rotateZ(-PI/2);})();// lies along x, like a beam
  const chunkMesh=(geo,name)=>{const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.93,metalness:0}),CAP);m.name=name;m.castShadow=!mobile;m.receiveShadow=true;m.frustumCulled=false;m.setColorAt(0,C.set('#fff'));m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.visible=false;scene.add(m);return m;};
  const meshes=[chunkMesh(new T.BoxGeometry(1,1,1),'Valley rubble'),chunkMesh(logGeo,'Valley fallen logs')];
  const chunks=[],KEEPS=Math.floor(CAP*.3);let cursor=0,keeps=0;
  // size along x, y, z; colours; 1: drawn as a log
  const STUFF={beam:{s:[1.35,.17,.17],c:['#8e6846','#a37b52','#6e4a2c','#b08a60']},plank:{s:[.85,.08,.27],c:['#cfa978','#b58d62','#c09a6c']},
   stone:{s:[.46,.32,.38],c:['#a39a8c','#b6ad9d','#8a8276','#77716a']},ashlar:{s:[.62,.36,.38],c:['#d2cabb','#c2b9a9','#ded6c6','#aca394']},slate:{s:[.5,.07,.36],c:['#5d646c','#474d55','#6d727a']},
   thatch:{s:[.72,.2,.5],c:['#e0c07a','#c8a662','#ecd292','#a98d52']},plaster:{s:[.7,.14,.52],c:['#eedab6','#e2caa0','#f4e6cc']},stake:{s:[1.5,.22,.22],c:['#7a5636','#8e6846','#62432a','#9c7450'],log:1},pole:{s:[2.3,.24,.24],c:['#8e6846','#6e4a2c','#a37b52'],log:1},char:{s:[.4,.14,.16],c:['#2b211b','#43332a','#5a4634']}};
  function chunk(kind,x,y,z,vx,vy,vz,{yaw=rnd(0,6.283),tilt=0,wait=0,life=rnd(24,32),pile=0,size=1,spin=1,keep=0,still=false,lean=.4,owner=0}={}){
   const K=STUFF[kind],k=rnd(.75,1.18)*size,q=new T.Quaternion().setFromEuler(E.set(tilt?rnd(-.1,.1):rnd(-lean,lean),yaw,tilt||rnd(-lean,lean),'YZX'));
   const c={x,y,z,vx,vy,vz,sx:K.s[0]*k,sy:K.s[1]*k,sz:K.s[2]*k,m:K.log?1:0,q,col:K.c[Math.random()*K.c.length|0],wx:rnd(-6,6)*spin,wy:rnd(-4,4)*spin,wz:rnd(-6,6)*spin,wait,age:0,life,pile,hits:0,rest:still?1:0,flat:still?q:null,keep,owner,paint:true,draw:true};
   if(keep)keeps++;
   if(chunks.length<CAP){chunks.push(c);return c;}
   // full: the newcomer takes the place of an old bit that was not part of a ruin
   for(let i=0;i<CAP;i++){cursor=(cursor+1)%CAP;if(!chunks[cursor].keep)break;}
   if(chunks[cursor].keep)keeps--;if(chunks[cursor].m!==c.m)repaint=true;chunks[cursor]=c;return c;}
  let repaint=false;const count=[0,0],dirty=[false,false],painted=[false,false];
  function moveChunks(dt){let n=0,gone=false;count[0]=count[1]=0;
   for(let i=0;i<chunks.length;i++){const c=chunks[i];c.age+=dt;if(c.age>=c.life){if(c.keep)keeps--;gone=true;continue;}
    if(c.wait>0)c.wait-=dt;
    else if(c.rest<1){const floor=ground(c.x,c.z)+c.sy*.5+c.pile;
     if(!c.flat){c.vy+=G*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;const w=Math.hypot(c.wx,c.wy,c.wz);if(w>.01)c.q.premultiply(Q.setFromAxisAngle(AX.set(c.wx/w,c.wy/w,c.wz/w),w*dt));
      if(c.y<floor+c.sx*.12&&c.vy<0){c.y=Math.max(c.y,floor);if(c.y<=floor+.001||c.hits){c.y=floor;c.hits++;if(c.vy>-2.4||c.hits>2){AX.set(1,0,0).applyQuaternion(c.q);c.flat=new T.Quaternion().setFromEuler(E.set(rnd(-.12,.12),Math.atan2(-AX.z,AX.x),rnd(-.16,.16),'YZX'));}else{c.vy*=-.28;c.vx*=.5;c.vz*=.5;c.wx*=.45;c.wy*=.5;c.wz*=.45;}}}}
     else{c.rest=Math.min(1,c.rest+dt*3);c.q.slerp(c.flat,Math.min(1,dt*14));c.y+=(floor-c.y)*Math.min(1,dt*14);c.vx*=.8;c.vz*=.8;c.x+=c.vx*dt;c.z+=c.vz*dt;}
     c.draw=true;}
    if(c.life-c.age<3)c.draw=true;
    const j=count[c.m]++;if(c.slot!==j){c.slot=j;c.paint=true;}
    if(repaint)c.paint=true;
    if(c.draw||c.paint)write(j,c);
    chunks[n++]=c;}
   if(gone)chunks.length=n;repaint=false;
   for(let k=0;k<2;k++){const m=meshes[k];m.count=count[k];m.visible=count[k]>0;if(dirty[k]){m.instanceMatrix.needsUpdate=true;dirty[k]=false;}if(painted[k]){m.instanceColor.needsUpdate=true;painted[k]=false;}}}
  // one chunk into its slot; at the end of its life it sinks into the ground
  function write(n,c){const left=c.life-c.age,k=left<1.2?Math.max(.01,left/1.2):1,sink=left<3?(1-Math.max(0,left)/3)*(c.sy+c.pile+.05):0,m=meshes[c.m];M.compose(P.set(c.x,c.y-sink,c.z),c.q,S.set(c.sx*k,c.sy*k,c.sz*k));m.setMatrixAt(n,M);dirty[c.m]=true;if(c.paint){m.setColorAt(n,C.set(c.col));painted[c.m]=true;}c.paint=c.draw=false;}
  // ruins go when somebody builds there again; the oldest go first when there are too many
  function sweep(x,z,r){for(const c of chunks)if(c.keep&&Math.hypot(c.x-x,c.z-z)<r){c.keep=0;keeps--;c.life=c.age+rnd(1.5,3);}for(const d of scorches)if(Math.hypot(d.x-x,d.z-z)<r)d.life=Math.min(d.life,d.age+4);}
  function trim(){for(let i=0;i<chunks.length&&keeps>KEEPS;i++){const c=chunks[i];if(c.keep){c.keep=0;keeps--;c.life=Math.min(c.life,c.age+rnd(2,5));}}}
  // ---------------------------------------------------------------- scorched earth where something stood or burst
  // burnt earth, not a shadow: warm brown, a ragged edge, streaks thrown outward, flecks of pale ash
  const blotTex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');let n=7;const r=()=>(n=n*16807%2147483647)/2147483647;const blob=(x,y,q,c,a)=>{const f=g.createRadialGradient(x,y,0,x,y,q);f.addColorStop(0,`rgba(${c},${a})`);f.addColorStop(.6,`rgba(${c},${a*.5})`);f.addColorStop(1,`rgba(${c},0)`);g.fillStyle=f;g.fillRect(x-q,y-q,q*2,q*2);};
   blob(64,64,40,'50,32,18',.6);for(let i=0;i<34;i++){const a=r()*6.283,d=r()*34;blob(64+Math.cos(a)*d,64+Math.sin(a)*d,5+r()*13,r()<.3?'22,15,10':'66,44,24',.55);}
   g.lineCap='round';for(let i=0;i<46;i++){const a=r()*6.283,d=14+r()*22,l=8+r()*20;g.strokeStyle=`rgba(32,20,12,${.35+r()*.4})`;g.lineWidth=1+r()*2.6;g.beginPath();g.moveTo(64+Math.cos(a)*d,64+Math.sin(a)*d);g.lineTo(64+Math.cos(a)*Math.min(62,d+l),64+Math.sin(a)*Math.min(62,d+l));g.stroke();}
   for(let i=0;i<130;i++){const a=r()*6.283,d=r()*46;g.fillStyle=`rgba(${r()<.6?'136,122,104':'20,14,10'},${.45+r()*.45})`;g.fillRect(64+Math.cos(a)*d,64+Math.sin(a)*d,1+r()*2,1+r()*2);}const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t;})();
  // one mesh of small grids laid over the land itself (a flat patch would sink into every hummock), a slot for each scorch
  const MARKED=mobile?14:30,N=8,V=(N+1)*(N+1),scorches=[],slots=Array.from({length:MARKED},(_,i)=>i);
  const burnt=(()=>{const g=new T.BufferGeometry(),uv=new Float32Array(MARKED*V*2),index=[];for(let s=0;s<MARKED;s++)for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const v=s*V+j*(N+1)+i;uv.set([i/N,j/N],v*2);if(i<N&&j<N)index.push(v,v+N+1,v+1,v+1,v+N+1,v+N+2);}
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(MARKED*V*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(new Float32Array(MARKED*V*4),4).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(index);
   const m=new T.Mesh(g,new T.MeshBasicMaterial({map:blotTex,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.name='Valley scorched ground';m.frustumCulled=false;m.visible=false;m.renderOrder=2;scene.add(m);return m;})();
  const fade=(d,a)=>{const c=burnt.geometry.attributes.color;for(let v=d.slot*V,end=v+V;v<end;v++)c.setXYZW(v,1,1,1,a);c.needsUpdate=true;};
  function scorch(x,z,w,d,yaw=rnd(0,6.283),life=240){if(!slots.length){const old=scorches.shift();slots.push(old.slot);}const q={x,z,age:0,life,slot:slots.pop()},P_=burnt.geometry.attributes.position,cs=Math.cos(yaw),sn=Math.sin(yaw);
   for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const lx=(i/N-.5)*w,lz=(j/N-.5)*d,px=x+lx*cs+lz*sn,pz=z-lx*sn+lz*cs;P_.setXYZ(q.slot*V+j*(N+1)+i,px,ground(px,pz)+.07,pz);}P_.needsUpdate=true;fade(q,.92);scorches.push(q);burnt.visible=true;}
  function moveScorches(dt){let k=0;for(const d of scorches){d.age+=dt;if(d.age>=d.life){fade(d,0);slots.push(d.slot);continue;}if(d.life-d.age<4)fade(d,.92*(d.life-d.age)/4);scorches[k++]=d;}scorches.length=k;burnt.visible=k>0;}
  function clearScorches(){for(const d of scorches){fade(d,0);slots.push(d.slot);}scorches.length=0;burnt.visible=false;}
  // ---------------------------------------------------------------- the shock ring of a blast, running over the ground
  const RINGS=4,ringMesh=new T.InstancedMesh(new T.RingGeometry(.86,1,48,1).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),RINGS),rings=[];
  ringMesh.name='Valley shock ring';ringMesh.frustumCulled=false;ringMesh.count=0;ringMesh.visible=false;ringMesh.renderOrder=6;ringMesh.setColorAt(0,C.set('#000'));scene.add(ringMesh);
  function moveRings(dt){let k=0;for(const q of rings){q.age+=dt;if(q.age>=.45)continue;const u=q.age/.45,s=q.r*(.25+1.5*(1-(1-u)*(1-u)));ringMesh.setMatrixAt(k,M.compose(P.set(q.x,q.y+.25+u*.2,q.z),Q.identity(),S.set(s,1,s)));ringMesh.setColorAt(k,C.set('#ffd9a0').multiplyScalar((1-u)*(1-u)*.5));rings[k++]=q;}rings.length=k;ringMesh.count=k;ringMesh.visible=k>0;if(k){ringMesh.instanceMatrix.needsUpdate=true;ringMesh.instanceColor.needsUpdate=true;}}
  // ---------------------------------------------------------------- puffs: soft lumps of smoke, dust and fire
  const tex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),blob=(x,y,r,a)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,`rgba(255,255,255,${a})`);f.addColorStop(.55,`rgba(255,255,255,${a*.6})`);f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,128,128);};
   blob(64,64,46,.75);for(let i=0;i<16;i++){const a=i*2.4,d=14+(i*7)%20;blob(64+Math.cos(a)*d,64+Math.sin(a)*d,14+(i*5)%12,.4);}return new T.CanvasTexture(cv);})();
  const quad=new T.PlaneGeometry(1,1),iP=new T.InstancedBufferAttribute(new Float32Array(PUFFS*4),4),iC=new T.InstancedBufferAttribute(new Float32Array(PUFFS*4),4),iA=new T.InstancedBufferAttribute(new Float32Array(PUFFS*2),2);for(const a of [iP,iC,iA])a.setUsage(T.DynamicDrawUsage);quad.setAttribute('iP',iP);quad.setAttribute('iC',iC);quad.setAttribute('iA',iA);
  // premultiplied, so one mesh both covers (smoke) and adds light (fire)
  const cloud=new T.InstancedMesh(quad,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uM:{value:tex}},
   vertexShader:'attribute vec4 iP,iC;attribute vec2 iA;varying vec2 vU;varying vec4 vC;varying float vAdd;void main(){vU=uv;vC=iC;vAdd=iA.x;float s=sin(iA.y),c=cos(iA.y);vec4 q=viewMatrix*vec4(iP.xyz,1.);vC.a*=smoothstep(.5,3.,-q.z);q.xy+=mat2(c,s,-s,c)*position.xy*iP.w;gl_Position=projectionMatrix*q;}',
   fragmentShader:'uniform sampler2D uM;varying vec2 vU;varying vec4 vC;varying float vAdd;void main(){float a=texture2D(uM,vU).a*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*(.8+.4*vU.y),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vAdd));}'}),PUFFS);
  cloud.name='Valley smoke and fire';cloud.frustumCulled=false;cloud.renderOrder=8;cloud.count=0;cloud.visible=false;scene.add(cloud);
  const puffs=[],columns=[];
  // colour goes from a to b over its life; add: 1 glows, 0 covers
  function puff(x,y,z,vx,vy,vz,{life=1.5,s0=.5,s1=2,a='#8a7a60',b=a,alpha=.8,add=0,drag=1.5,g=0,wait=0,wind=0,turn=rnd(-.6,.6)}={}){if(puffs.length>=PUFFS)puffs.shift();puffs.push({x,y,z,vx,vy,vz,life,s0,s1,a:new T.Color(a),b:new T.Color(b),alpha,add,drag,g,wind,age:-wait,rot:rnd(0,6.283),turn});}
  function movePuffs(dt,night){const dim=1-night*.68;let n=0,k=0;
   for(let i=0;i<puffs.length;i++){const p=puffs[i];p.age+=dt;if(p.age>=p.life)continue;puffs[k++]=p;if(p.age<0)continue;const d=Math.exp(-p.drag*dt),bx=p.wind*.75,bz=p.wind*.28;p.vx=bx+(p.vx-bx)*d;p.vz=bz+(p.vz-bz)*d;p.vy=p.vy*d+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rot+=p.turn*dt;if(p.g<-5){const h=ground(p.x,p.z);if(p.y<h){p.y=h;p.vy*=-.3;}}
    const u=p.age/p.life,grow=1-(1-u)*(1-u),lit=p.add?1+night*p.add*1.3:dim;C.copy(p.a).lerp(p.b,Math.min(1,u*1.6));iP.setXYZW(n,p.x,p.y,p.z,p.s0+(p.s1-p.s0)*grow);iC.setXYZW(n,C.r*lit,C.g*lit,C.b*lit,p.alpha*Math.min(1,u*12)*(1-u*u));iA.setXY(n,p.add,p.rot);n++;}
   puffs.length=k;cloud.count=n;cloud.visible=n>0;if(n)for(const a of [iP,iC,iA]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}}
  // ---------------------------------------------------------------- the lamp of a blast, and of what still burns after dark
  const lamp=new T.PointLight('#ff9a3c',0,34,1.4);lamp.name='Valley blast light';scene.add(lamp);let flash=0,dark=0,glowed=0;
  // ---------------------------------------------------------------- what happens
  function dust(x,z,r,n,up=1){for(let i=0;i<few(n);i++){const a=rnd(0,6.283),d=Math.sqrt(Math.random())*r,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,v=rnd(.8,3.2);puff(px,ground(px,pz)+rnd(.2,1.2)*up,pz,Math.cos(a)*v,rnd(.2,1.2)*up,Math.sin(a)*v,{life:rnd(1.6,3.2),s0:rnd(.6,1.2),s1:rnd(2,3.3),a:'#bda883',b:'#8d8068',alpha:rnd(.45,.68),wait:rnd(0,.55),wind:.5});}}
  function embers(x,y,z,n,v,up){for(let i=0;i<few(n);i++){const a=rnd(0,6.283),q=rnd(.3,1)*v;puff(x+rnd(-.3,.3),y,z+rnd(-.3,.3),Math.cos(a)*q,rnd(.5,1)*up,Math.sin(a)*q,{life:rnd(1.4,3.2),s0:rnd(.16,.3),s1:.07,a:'#ffc45a',b:'#e0340a',add:1,alpha:1,drag:.9,g:-3.2,wind:1,wait:rnd(0,.2)});}}
  function blast(x,z,r){const y=ground(x,z),R=r/5;
   view.mark(1,x,z,r*1.7,.45,'#ffc880',.9);view.mark(4,x,z,r*2.1,.7,'#ff8a30',.9);view.flash?.(.45);game.shake?.(1.2);lamp.position.set(x,y+2.2,z);flash=1;if(rings.length>=RINGS)rings.shift();rings.push({x,y,z,r,age:0});scorch(x,z,r*1.5,r*1.5);
   puff(x,y+1,z,0,0,0,{life:.16,s0:2.6*R,s1:6*R,a:'#fff6dc',b:'#ffd070',add:.95,alpha:1});puff(x,y+1,z,0,0,0,{life:.34,s0:2.4*R,s1:9.5*R,a:'#ffc050',b:'#ff5a08',add:.75,alpha:.9});
   for(let i=0;i<few(6);i++)puff(x+rnd(-.8,.8)*R,y+rnd(.8,2.2)*R,z+rnd(-.8,.8)*R,rnd(-1,1),rnd(.8,2.6),rnd(-1,1),{life:rnd(.6,1.1),s0:1.6*R,s1:rnd(3,4.2)*R,a:'#ffc030',b:'#e0480a',add:.92,alpha:.85,drag:2,wait:rnd(0,.15)});
   for(let i=0;i<few(26);i++){const a=rnd(0,6.283),v=rnd(1,8)*R,up=rnd(.5,6)*R;puff(x+Math.cos(a)*.4,y+rnd(.3,1.4),z+Math.sin(a)*.4,Math.cos(a)*v,up,Math.sin(a)*v,{life:rnd(.55,1.15),s0:rnd(1.2,1.9)*R,s1:rnd(2.6,4.1)*R,a:i%3?'#ff8c10':'#ffdc48',b:'#c23804',add:i%3?.55:.85,alpha:1,drag:3.2,g:1.5});}
   for(let i=0;i<few(13);i++){const a=rnd(0,6.283),v=rnd(1,5.5)*R;puff(x,y+rnd(.4,1.8),z,Math.cos(a)*v,rnd(1.5,4.5),Math.sin(a)*v,{life:rnd(2.4,4.2),s0:1.1*R,s1:rnd(2.8,4.6)*R,a:'#5a3a28',b:'#68625c',alpha:.5,drag:1.7,g:1.1,wait:rnd(.2,.5),wind:1});}
   for(let i=0;i<few(38);i++){const a=rnd(0,6.283),v=rnd(3,12)*R;puff(x,y+.6,z,Math.cos(a)*v,rnd(3,11),Math.sin(a)*v,{life:rnd(.6,1.4),s0:rnd(.24,.42),s1:.09,a:'#fff0b8',b:'#ff6a10',add:1,alpha:1,drag:.6,g:-14});}
   embers(x,y+.9,z,22,3.5*R,6);
   for(let i=0;i<few(28);i++){const a=rnd(0,6.283),v=rnd(2.5,8.5)*R;chunk(i%3===0?'stone':i%3===1?'char':'plank',x+Math.cos(a)*.6,y+rnd(.2,1),z+Math.sin(a)*.6,Math.cos(a)*v,rnd(4,10),Math.sin(a)*v,{size:rnd(.45,.8),spin:1.6,life:rnd(14,20)});}
   dust(x,z,r*.6,6,.6);columns.push({x,y,z,left:4.5,next:.25,R});}
  // how big each thing stood: wide, high, deep
  function box(kind,tier){if(kind==='tower')return tier===3?[3.4,6.8,3.4]:tier===2?[2.6,6,2.6]:[2.2,4.8,2.2];if(kind==='hut')return tier===3?[5.3,4.2,4.2]:[4.4,3,3.6];if(kind==='temple')return [12,6,12];if(kind==='store')return tier===1?[2.8,3,2.5]:[4.4+(tier-2)*1.2,3.6,3.8];if(kind==='workshop'||kind==='armory')return [4.6+(tier-1)*.6,2.9+(tier-1)*.2,3.4+(tier-1)*.4];if(kind==='orchard'||kind==='farm'||kind==='table'||kind==='trap')return [3.6,1,2.4];return [3.6,2.8,3];}
  // what it was made of: its roof and its walls, each a list in which the commoner stuff is named more often
  function made(kind,tier){if(kind==='wall'||kind==='gate')return tier>=3?{wall:['ashlar','ashlar','ashlar','stone','beam']}:tier===2?{wall:['stake','stake','stone','stone','plank']}:{wall:kind==='gate'?['plank','plank','stake','beam']:['stake','stake','stake','plank']};
   if(kind==='tower')return {wall:tier>=3?['ashlar','ashlar','stone','beam','plank']:tier===2?['stone','beam','plank','ashlar']:['beam','plank','stake']};
   if(tier>=3)return {roof:['slate','slate','thatch','beam'],wall:['ashlar','ashlar','stone','beam','plank']};
   if(kind==='workshop'||kind==='armory')return {roof:['thatch','plank','beam'],wall:tier===2?['plank','stone','beam','stone']:['plank','plank','beam']};
   if(kind==='store')return {roof:['thatch','thatch','plank','beam'],wall:tier===2?['plank','beam','stone','plank']:['plank','plank','beam','stake']};
   return {roof:['thatch','thatch','thatch','beam'],wall:tier===2?['plaster','plaster','beam','stone','plank']:['plaster','plaster','stake','beam','thatch']};}
  const any=l=>l[Math.random()*l.length|0];
  function razed(e){const tier=e.tier||1,cs=Math.cos(e.yaw||0),sn=Math.sin(e.yaw||0),kind_=e.kind||(e.wall?'wall':'hut'),of=made(e.wall?(kind_==='gate'?'gate':'wall'):kind_,tier),id=e.id||0;
   // local x, z of the house (or of the wall, which runs along x) to the world
   const at=(lx,lz)=>[e.x+lx*cs+lz*sn,e.z-lx*sn+lz*cs],put=(kind,lx,ly,lz,out,o)=>{const [x,z]=at(lx,lz),d=Math.hypot(lx,lz)||1,dx=(lx*cs+lz*sn)/d,dz=(-lx*sn+lz*cs)/d,v=rnd(.2,out);chunk(kind,x,ground(x,z)+ly,z,dx*v+rnd(-.7,.7),rnd(-.5,1.8),dz*v+rnd(-.7,.7),o);};
   if(e.wall){const len=e.len||4,n=few(Math.min(80,len*8)),H=2.4;
    for(let i=0;i<n;i++){const lx=rnd(-.5,.5)*len,h=rnd(.1,H),kind=any(of.wall),up=(kind==='stake'||kind==='beam')&&tier<3,[x,z]=at(lx,0),side=(i&1?1:-1)*rnd(.3,2.4);
     chunk(kind,x,ground(x,z)+h,z,sn*side+rnd(-.4,.4),rnd(-.3,1.6),cs*side+rnd(-.4,.4),{yaw:(e.yaw||0),tilt:up?PI/2:0,wait:h*.09+rnd(0,.12),spin:.55,pile:rnd(0,.22),size:tier>=3?1.15:1});}
    // the broken foot of it stays: stumps of stakes, or the lowest course of stone
    for(let i=0;i<few(9);i++){const lx=(i/Math.max(1,few(9)-1)-.5)*len*.92,[x,z]=at(lx,rnd(-.15,.15)),stone=tier>=3||tier===2&&i%2,kind=stone?(tier>=3?'ashlar':'stone'):'stake',k=rnd(.45,.75);
     chunk(kind,x,ground(x,z)+(stone?.16:k*.45),z,0,0,0,{yaw:e.yaw||0,tilt:stone?0:PI/2+rnd(-.22,.22),lean:.12,size:stone?rnd(.9,1.2):k,still:true,keep:1,life:rnd(110,150),owner:id});}
    scorch(e.x,e.z,len*1.15,2.6,e.yaw||0,120);for(let i=-1;i<=1;i++){const [x,z]=at(i*len*.33,0);dust(x,z,1.3,6);}game.shake?.(.35);trim();return;}
   const [w,h,d]=box(e.kind,tier),n=few(Math.max(30,Math.min(140,w*h*d*1.6))),tall=e.kind==='tower';
   for(let i=0;i<n;i++){const u=i/n,roof=!tall&&of.roof&&u>.64,side=Math.random()*4|0;let lx,ly,lz,kind=any(roof?of.roof:of.wall),o={wait:0,spin:.6};
    if(roof){const q=rnd(-.5,.5);lx=rnd(-.55,.55)*w;lz=q*d*1.1;ly=h*(.68+(.5-Math.abs(q))*.85);o.yaw=(e.yaw||0);}
    else{const q=rnd(-.5,.5);lx=side<2?q*w:(side===2?.5:-.5)*w;lz=side<2?(side?.5:-.5)*d:q*d;ly=rnd(.1,h*(tall?1:.7));o.yaw=(e.yaw||0)+(side<2?0:PI/2);if((kind==='beam'||kind==='stake')&&Math.random()<.6)o.tilt=PI/2;}
    const mid=1-Math.min(1,Math.hypot(lx/w,lz/d)*1.5);o.wait=ly*(tall?.04:.07)+rnd(0,.2);o.pile=rnd(0,.25)+mid*rnd(0,.55);put(kind,lx,ly,lz,tall?3:1.3,o);}
   // the long timbers of the frame, the last to lie still
   for(let i=0;i<few(tall?8:9);i++)put(tall?'pole':'beam',rnd(-.4,.4)*w,rnd(.5,h*.9),rnd(-.4,.4)*d,1.6,{size:tall?1:1.7,wait:rnd(.1,.45),pile:rnd(.2,.7),spin:.4});
   // and what stays lying for a long while: a low heap of the heavy bits, and the stumps of the corner posts
   const stays=190;
   for(let i=0;i<few(22);i++){const a=rnd(0,6.283),q=Math.sqrt(Math.random()),lx=Math.cos(a)*q*w*.45,lz=Math.sin(a)*q*d*.45,roof=of.roof&&i%4===0,kind=i%7===6?'char':any(roof?of.roof:of.wall),[x,z]=at(lx,lz);
    chunk(kind,x,ground(x,z)+rnd(.6,1.6),z,rnd(-.3,.3),0,rnd(-.3,.3),{wait:rnd(.15,.5),pile:(1-q)*rnd(.15,.6),spin:.25,size:rnd(.9,1.3),keep:1,life:rnd(.75,1)*stays,owner:id});}
   for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const stone=tier>=3,k=rnd(.55,1.15),[x,z]=at(sx*w*.4,sz*d*.4);
    if(stone)for(let j=0;j<(k*2.6|0);j++)chunk('ashlar',x+rnd(-.08,.08),ground(x,z)+.18+j*.34,z+rnd(-.08,.08),0,0,0,{yaw:(e.yaw||0)+rnd(-.2,.2),lean:.05,still:true,keep:1,life:stays,owner:id});
    else chunk('stake',x,ground(x,z)+k*.68,z,0,0,0,{tilt:PI/2+rnd(-.2,.2),lean:.1,size:k,still:true,keep:1,life:stays,owner:id});}
   scorch(e.x,e.z,w*2.9,d*2.9,e.yaw||0);view.mark(1,e.x,e.z,Math.max(w,d)*1.5,.8,'#c9a878',.8);dust(e.x,e.z,Math.max(w,d)*.6,22,1.3);embers(e.x,ground(e.x,e.z)+1,e.z,8,2,4);game.shake?.(.5);trim();}
  // a blow that does not bring it down: splinters of what it is made of
  function hit(b){const [w,h,d]=box(b.kind,b.tier||1),of=made(b.ends?'wall':b.kind,b.tier||1),a=rnd(0,6.283),r=(b.ends?.4:Math.min(w,d)*.55),x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r,y=ground(x,z)+rnd(.4,.7)*(b.ends?2.4:h);
   for(let i=3+Math.random()*3|0;i>0;i--)chunk(any(of.wall),x,y,z,Math.cos(a)*rnd(1,3.2)+rnd(-.8,.8),rnd(1,4),Math.sin(a)*rnd(1,3.2)+rnd(-.8,.8),{size:rnd(.35,.55),life:rnd(8,12)});
   puff(x,y,z,Math.cos(a),.4,Math.sin(a),{life:.9,s0:.5,s1:1.8,a:'#c4ad86',alpha:.55,wind:.4});puff(x,y,z,0,0,0,{life:.12,s0:.5,s1:1.3,a:'#fff4d8',add:.8,alpha:.8});}
  // a stone landing, and the sputter of a fuse: for valley-battle.js
  function impact(x,y,z){for(let i=0;i<3;i++)puff(x,y,z,rnd(-1.2,1.2),rnd(.2,1.4),rnd(-1.2,1.2),{life:rnd(.35,.7),s0:.25,s1:.9,a:'#c4ad86',alpha:.6,drag:3});}
  function spark(x,y,z){puff(x,y,z,0,0,0,{life:.12,s0:.35,s1:.55,a:'#fff0b0',b:'#ff9a20',add:.9,alpha:1});for(let i=0;i<2;i++)puff(x,y,z,rnd(-1.4,1.4),rnd(.8,2.6),rnd(-1.4,1.4),{life:rnd(.2,.5),s0:.12,s1:.04,a:'#ffe9a0',b:'#ff6a10',add:1,alpha:1,g:-9,drag:.5});puff(x,y+.2,z,0,.8,0,{life:.9,s0:.2,s1:.8,a:'#8a8178',alpha:.4,wind:.6});}
  // ---------------------------------------------------------------- the damaged: smoke from the hurt, small fires in the worst
  const SPARED={temple:1,shrine:1,bridge:1,trap:1,orchard:1,table:1};let look=0;
  function smoulder(sim){let n=0;for(const b of sim.state.buildings){if(!b.done||b.hp>=65||SPARED[b.kind])continue;if(++n>(mobile?10:20))break;const bad=1-b.hp/65;if(Math.random()>.6+bad*.4)continue;const [w,h]=box(b.kind,b.tier||1),r=b.ends?.6:w*.22,x=b.x+rnd(-r,r),z=b.z+rnd(-r,r),y=ground(x,z)+(b.ends?2.3:h*1.12);
     puff(x,y,z,0,rnd(.7,1.2),0,{life:rnd(2.2,3.4),s0:.95,s1:2.3+bad*1.8,a:'#161311',b:'#4a4542',alpha:.72+bad*.28,drag:.3,wind:1});
     if(b.hp<35){puff(x,y-.25,z,0,rnd(.5,1.1),0,{life:rnd(.35,.65),s0:.55,s1:.9,a:'#ffa018',b:'#a82402',add:.55,alpha:.9});if(Math.random()<.35)embers(x,y,z,1,.8,2.2);}}}
  function event(e,sim){
   if(e.type==='blast')blast(e.x,e.z,e.r||5);
   else if(e.type==='razed')razed(e);
   else if(e.type==='shake'){const b=sim?.building(e.id);if(b)hit(b);}
   else if(e.type==='drop'){view.mark(1,e.x,e.z,1.8,.8,'#ffdca0',.65);dust(e.x,e.z,.7,8,.3);}
   else if(e.type==='felled'||e.type==='downed')impact(e.x,ground(e.x,e.z)+.3,e.z);
   else if((e.type==='built'||e.type==='site'||e.type==='laid')&&e.x!==undefined)sweep(e.x,e.z,e.kind==='temple'?12:4);}
  let of=game.sim;
  function update(dt,night=0){
   // another village on the screen: its ground is clean
   if(game.sim!==of){of=game.sim;chunks.length=puffs.length=columns.length=rings.length=0;clearScorches();keeps=0;cursor=0;flash=0;lamp.intensity=0;for(const m of [...meshes,ringMesh,cloud]){m.count=0;m.visible=false;}}
   dark=night;if(flash>0)flash=Math.max(0,flash-dt*2.2);
   let glow=0;
   for(let i=columns.length-1;i>=0;i--){const c=columns[i];c.left-=dt;c.next-=dt;if(c.left<=0){columns.splice(i,1);continue;}const k=c.left/4.5;glow=Math.max(glow,k);if(flash<=0&&k>=glow)lamp.position.set(c.x,c.y+1.6,c.z);
    if(c.next<=0){c.next=mobile?.28:.17;puff(c.x+rnd(-.5,.5),c.y+.4,c.z+rnd(-.5,.5),rnd(-.1,.3),rnd(1.8,3),rnd(-.2,.2),{life:rnd(2.8,4.4),s0:.7*c.R,s1:rnd(2.6,4.2)*c.R,a:'#3c332e',b:'#77726c',alpha:.24+.34*k,drag:.35,wind:1.2});
     if(c.left>1){for(let j=0;j<2;j++)puff(c.x+rnd(-1.1,1.1),c.y+.15,c.z+rnd(-1.1,1.1),rnd(-.2,.2),rnd(1.4,2.8),rnd(-.2,.2),{life:rnd(.3,.6),s0:rnd(.45,.7),s1:.2,a:'#ffc030',b:'#c02c02',add:.65,alpha:.9,drag:.8});if(Math.random()<.4)embers(c.x,c.y+.6,c.z,1,1.2,3);}}}
   const light=flash>0?flash*flash*(95+dark*75):glow*dark*(34+Math.random()*12);if(light||glowed)lamp.intensity=glowed=light;
   if((look-=dt)<0){look=mobile?.36:.24;if(game.sim)smoulder(game.sim);}
   if(chunks.length||meshes[0].visible||meshes[1].visible)moveChunks(dt);
   if(scorches.length)moveScorches(dt);
   if(rings.length||ringMesh.visible)moveRings(dt);
   if(puffs.length||cloud.visible)movePuffs(dt,night);}
  return {event,update,impact,spark,get stats(){return {chunks:chunks.length,keeps,puffs:puffs.length,scorches:scorches.length};}};};
})(window);
