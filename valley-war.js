'use strict';
// Thy Valley: what a fight does to the ground and the houses (valley.html). Buildings come down as beams, stones and thatch
// that fall, bounce and lie as rubble; powder kegs and thrown bombs burst into fire and smoke. All drawn here with two
// instanced meshes (chunks and puffs) and one lamp; nothing runs while there is nothing to show.
//   createValleyWar(THREE, game, {height}) -> {event(e, sim), update(dt, night)}
(function(root){
 root.createValleyWar=function(T,game,{height}){
  const {scene,view,mobile}=game,CAP=mobile?260:700,PUFFS=mobile?150:360,PI=Math.PI,G=-17;
  const rnd=(a=0,b=1)=>a+Math.random()*(b-a),ground=(x,z)=>Math.max(0,height(x,z)),few=n=>Math.max(1,Math.round(n*(mobile?.55:1)));
  // ---------------------------------------------------------------- chunks: unit boxes, oldest first
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.93,metalness:0}),CAP),M=new T.Matrix4(),C=new T.Color(),P=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),AX=new T.Vector3();
  mesh.name='Valley rubble';mesh.castShadow=!mobile;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.setColorAt(0,C.set('#fff'));mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.visible=false;scene.add(mesh);
  const chunks=[];let dirty=false,painted=false;
  // size along x, y, z; colours
  const STUFF={beam:{s:[1.35,.17,.17],c:['#6e4a2c','#8e6846','#5c4028','#a37b52']},plank:{s:[.85,.08,.27],c:['#b58d62','#a97f55','#c09a6c']},stone:{s:[.46,.32,.38],c:['#958d80','#aaa293','#80786c','#6d675e']},thatch:{s:[.66,.17,.46],c:['#b89a5e','#a2844c','#c8ab70']},char:{s:[.4,.14,.16],c:['#2b211b','#43332a','#5a4634']}};
  function chunk(kind,x,y,z,vx,vy,vz,{yaw=rnd(0,6.283),tilt=0,wait=0,life=rnd(22,28),pile=0,size=1,spin=1}={}){
   if(chunks.length>=CAP){chunks.shift();for(const c of chunks)c.paint=true;}const K=STUFF[kind],k=rnd(.7,1.2)*size,q=new T.Quaternion().setFromEuler(E.set(tilt?rnd(-.1,.1):rnd(-.4,.4),yaw,tilt||rnd(-.4,.4),'YZX'));
   chunks.push({x,y,z,vx,vy,vz,sx:K.s[0]*k,sy:K.s[1]*k,sz:K.s[2]*k,q,col:K.c[Math.random()*K.c.length|0],wx:rnd(-6,6)*spin,wy:rnd(-4,4)*spin,wz:rnd(-6,6)*spin,wait,age:0,life,pile,hits:0,rest:0,flat:null,paint:true,draw:true});}
  function moveChunks(dt){let n=0;
   for(let i=0;i<chunks.length;i++){const c=chunks[i];c.age+=dt;if(c.age>=c.life)continue;
    if(c.wait>0)c.wait-=dt;
    else if(c.rest<1){const floor=ground(c.x,c.z)+c.sy*.5+c.pile;
     if(!c.flat){c.vy+=G*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;const w=Math.hypot(c.wx,c.wy,c.wz);if(w>.01)c.q.premultiply(Q.setFromAxisAngle(AX.set(c.wx/w,c.wy/w,c.wz/w),w*dt));
      if(c.y<floor+c.sx*.12&&c.vy<0){c.y=Math.max(c.y,floor);if(c.y<=floor+.001||c.hits){c.y=floor;c.hits++;if(c.vy>-2.4||c.hits>2){AX.set(1,0,0).applyQuaternion(c.q);c.flat=new T.Quaternion().setFromEuler(E.set(rnd(-.12,.12),Math.atan2(-AX.z,AX.x),rnd(-.16,.16),'YZX'));}else{c.vy*=-.28;c.vx*=.5;c.vz*=.5;c.wx*=.45;c.wy*=.5;c.wz*=.45;}}}}
     else{c.rest=Math.min(1,c.rest+dt*3);c.q.slerp(c.flat,Math.min(1,dt*14));c.y+=(floor-c.y)*Math.min(1,dt*14);c.vx*=.8;c.vz*=.8;c.x+=c.vx*dt;c.z+=c.vz*dt;}
     c.draw=true;}
    const left=c.life-c.age;if(left<3)c.draw=true;
    if(c.draw||c.paint)write(n,c);
    chunks[n++]=c;}
   // some are gone: the rest moved down a slot, so write them all again
   if(n<chunks.length){chunks.length=n;moveAll();}
   mesh.count=n;mesh.visible=n>0;if(dirty){mesh.instanceMatrix.needsUpdate=true;dirty=false;}if(painted){mesh.instanceColor.needsUpdate=true;painted=false;}}
  function moveAll(){chunks.forEach((c,i)=>{c.paint=true;write(i,c);});}
  // one chunk into its slot; at the end of its life it sinks into the ground
  function write(n,c){const left=c.life-c.age,k=left<1.2?Math.max(.01,left/1.2):1,sink=left<3?(1-Math.max(0,left)/3)*(c.sy+c.pile+.05):0;M.compose(P.set(c.x,c.y-sink,c.z),c.q,S.set(c.sx*k,c.sy*k,c.sz*k));mesh.setMatrixAt(n,M);dirty=true;if(c.paint){mesh.setColorAt(n,C.set(c.col));painted=true;}c.paint=c.draw=false;}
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
  function puff(x,y,z,vx,vy,vz,{life=1.5,s0=.5,s1=2,a='#8a7a60',b=a,alpha=.8,add=0,drag=1.5,g=0,wait=0,turn=rnd(-.6,.6)}={}){if(puffs.length>=PUFFS)puffs.shift();puffs.push({x,y,z,vx,vy,vz,life,s0,s1,a:new T.Color(a),b:new T.Color(b),alpha,add,drag,g,age:-wait,rot:rnd(0,6.283),turn});}
  function movePuffs(dt,night){const dim=1-night*.68;let n=0,k=0;
   for(let i=0;i<puffs.length;i++){const p=puffs[i];p.age+=dt;if(p.age>=p.life)continue;puffs[k++]=p;if(p.age<0)continue;const d=Math.exp(-p.drag*dt);p.vx*=d;p.vz*=d;p.vy=p.vy*d+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rot+=p.turn*dt;if(p.g<-5){const h=ground(p.x,p.z);if(p.y<h){p.y=h;p.vy*=-.3;}}
    const u=p.age/p.life,grow=1-(1-u)*(1-u),lit=p.add?1:dim;C.copy(p.a).lerp(p.b,Math.min(1,u*1.6));iP.setXYZW(n,p.x,p.y,p.z,p.s0+(p.s1-p.s0)*grow);iC.setXYZW(n,C.r*lit,C.g*lit,C.b*lit,p.alpha*Math.min(1,u*12)*(1-u*u));iA.setXY(n,p.add,p.rot);n++;}
   puffs.length=k;cloud.count=n;cloud.visible=n>0;if(n)for(const a of [iP,iC,iA]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}}
  // ---------------------------------------------------------------- the lamp of a blast
  const lamp=new T.PointLight('#ff9a3c',0,30,1.4);scene.add(lamp);let flash=0;
  // ---------------------------------------------------------------- what happens
  function dust(x,z,r,n,up=1){for(let i=0;i<few(n);i++){const a=rnd(0,6.283),d=Math.sqrt(Math.random())*r,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,v=rnd(.8,3.2);puff(px,ground(px,pz)+rnd(.2,1.2)*up,pz,Math.cos(a)*v,rnd(.2,1.2)*up,Math.sin(a)*v,{life:rnd(1.8,3.6),s0:rnd(.6,1.2),s1:rnd(2.2,3.6),a:'#b29c78',b:'#8d8068',alpha:rnd(.55,.8),wait:rnd(0,.55)});}}
  function blast(x,z,r){const y=ground(x,z),R=r/5;
   view.mark(2,x,z,r*.55,45,'#fff',.95);view.mark(1,x,z,r*1.6,.55,'#ffb45a',1.2);view.flash?.(.3);game.shake?.(1.2);lamp.position.set(x,y+2,z);flash=1;
   puff(x,y+1,z,0,0,0,{life:.22,s0:2*R,s1:8*R,a:'#ffd070',b:'#ff7010',add:.8,alpha:.9});
   for(let i=0;i<few(30);i++){const a=rnd(0,6.283),v=rnd(1,8)*R,up=rnd(.5,6)*R;puff(x+Math.cos(a)*.4,y+rnd(.3,1.4),z+Math.sin(a)*.4,Math.cos(a)*v,up,Math.sin(a)*v,{life:rnd(.6,1.25),s0:rnd(1.2,1.9)*R,s1:rnd(2.8,4.4)*R,a:i%3?'#ff6a00':'#ffc020',b:'#8a1c02',add:i%3?.12:.5,alpha:1,drag:3.2,g:1.5});}
   for(let i=0;i<few(16);i++){const a=rnd(0,6.283),v=rnd(1,6)*R;puff(x,y+rnd(.4,1.8),z,Math.cos(a)*v,rnd(1,4.5),Math.sin(a)*v,{life:rnd(1.8,3.2),s0:1.2*R,s1:rnd(2.6,4.2)*R,a:'#4a2c1c',b:'#35302d',alpha:.72,drag:2.4,g:.9,wait:rnd(.08,.3)});}
   for(let i=0;i<few(46);i++){const a=rnd(0,6.283),v=rnd(3,13)*R;puff(x,y+.6,z,Math.cos(a)*v,rnd(3,11),Math.sin(a)*v,{life:rnd(.5,1.4),s0:rnd(.14,.3),s1:.06,a:'#ffe39a',b:'#ff5a10',add:1,alpha:1,drag:.6,g:-14});}
   for(let i=0;i<few(28);i++){const a=rnd(0,6.283),v=rnd(2.5,8.5)*R;chunk(i%3===0?'stone':i%3===1?'char':'plank',x+Math.cos(a)*.6,y+rnd(.2,1),z+Math.sin(a)*.6,Math.cos(a)*v,rnd(4,10),Math.sin(a)*v,{size:rnd(.45,.8),spin:1.6,life:rnd(14,20)});}
   dust(x,z,r*.6,6,.6);columns.push({x,y,z,left:4,next:.25,R});}
  // how big each thing stood: wide, high, deep
  function box(kind,tier){if(kind==='tower')return tier===3?[3.4,6.8,3.4]:tier===2?[2.6,6,2.6]:[2.2,4.8,2.2];if(kind==='hut')return tier===3?[5.3,4.2,4.2]:[4.4,3,3.6];if(kind==='temple')return [12,6,12];if(kind==='store')return tier===1?[2.8,3,2.5]:[4.4+(tier-2)*1.2,3.6,3.8];if(kind==='workshop'||kind==='armory')return [4.6+(tier-1)*.6,2.9+(tier-1)*.2,3.4+(tier-1)*.4];if(kind==='orchard'||kind==='farm'||kind==='table'||kind==='trap')return [3.6,1,2.4];return [3.6,2.8,3];}
  const pick=(tier,roof)=>{const q=Math.random();if(tier>=3)return q<.68?'stone':q<.9?'beam':'plank';if(tier===2)return roof?(q<.6?'thatch':'beam'):(q<.42?'stone':q<.72?'beam':'plank');return roof?(q<.75?'thatch':'beam'):(q<.5?'beam':q<.8?'plank':'thatch');};
  function razed(e){const tier=e.tier||1,y=ground(e.x,e.z),cs=Math.cos(e.yaw||0),sn=Math.sin(e.yaw||0);
   // local x, z of the house (or of the wall, which runs along x) to the world
   const put=(kind,lx,ly,lz,out,o)=>{const x=e.x+lx*cs+lz*sn,z=e.z-lx*sn+lz*cs,d=Math.hypot(lx,lz)||1,dx=(lx*cs+lz*sn)/d,dz=(-lx*sn+lz*cs)/d,v=rnd(.2,out);chunk(kind,x,ground(x,z)+ly,z,dx*v+rnd(-.7,.7),rnd(-.5,1.8),dz*v+rnd(-.7,.7),o);};
   if(e.wall){const len=e.len||4,n=few(Math.min(90,len*9)),H=2.4;
    for(let i=0;i<n;i++){const lx=rnd(-.5,.5)*len,h=rnd(.1,H),kind=tier>=3?(i%8?'stone':'beam'):tier===2?(h<1.1?'stone':i%3?'beam':'plank'):(i%4?'beam':'plank'),up=kind==='beam'&&tier<3;const x=e.x+lx*cs,z=e.z-lx*sn,side=(i&1?1:-1)*rnd(.3,2.4);
     chunk(kind,x,ground(x,z)+h,z,sn*side+rnd(-.4,.4),rnd(-.3,1.6),cs*side+rnd(-.4,.4),{yaw:(e.yaw||0),tilt:up?PI/2:0,wait:h*.09+rnd(0,.12),spin:.55,pile:rnd(0,.22),size:tier>=3?1.2:1});}
    for(let i=-1;i<=1;i++){const x=e.x+i*len*.33*cs,z=e.z-i*len*.33*sn;dust(x,z,1.3,6);}game.shake?.(.35);return;}
   const [w,h,d]=box(e.kind,tier),n=few(Math.max(30,Math.min(150,w*h*d*1.7))),tall=e.kind==='tower';
   for(let i=0;i<n;i++){const u=i/n,roof=!tall&&u>.68,side=Math.random()*4|0;let lx,ly,lz,kind=pick(tier,roof),o={wait:0,spin:.6};
    if(roof){const q=rnd(-.5,.5);lx=rnd(-.55,.55)*w;lz=q*d*1.1;ly=h*(.68+(.5-Math.abs(q))*.85);o.yaw=(e.yaw||0);}
    else{const q=rnd(-.5,.5);lx=side<2?q*w:(side===2?.5:-.5)*w;lz=side<2?(side?.5:-.5)*d:q*d;ly=rnd(.1,h*(tall?1:.7));o.yaw=(e.yaw||0)+(side<2?0:PI/2);if(kind==='beam'&&Math.random()<.6)o.tilt=PI/2;}
    const mid=1-Math.min(1,Math.hypot(lx/w,lz/d)*1.5);o.wait=ly*(tall?.04:.07)+rnd(0,.2);o.pile=rnd(0,.25)+mid*rnd(0,.55);if(tier>=3&&kind==='stone')o.size=1.15;put(kind,lx,ly,lz,tall?3:1.3,o);}
   // the long timbers of the frame, the last to lie still
   for(let i=0;i<few(tall?8:10);i++)put('beam',rnd(-.4,.4)*w,rnd(.5,h*.9),rnd(-.4,.4)*d,1.6,{size:1.7,wait:rnd(.1,.45),pile:rnd(.2,.7),spin:.4});
   view.mark(1,e.x,e.z,Math.max(w,d)*1.5,.8,'#c9a878',.8);dust(e.x,e.z,Math.max(w,d)*.6,26,1.3);game.shake?.(.5);}
  function hit(b){const [w,h,d]=box(b.kind,b.tier||1),a=rnd(0,6.283),r=(b.ends?.4:Math.min(w,d)*.55),x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r,y=ground(x,z)+rnd(.5,.75)*(b.ends?2.4:h);
   for(let i=2+Math.random()*3|0;i>0;i--)chunk(pick(b.tier||1,false),x,y,z,Math.cos(a)*rnd(1,3.2)+rnd(-.8,.8),rnd(1,4),Math.sin(a)*rnd(1,3.2)+rnd(-.8,.8),{size:rnd(.45,.7),life:rnd(9,13)});
   puff(x,y,z,Math.cos(a),.4,Math.sin(a),{life:1,s0:.5,s1:1.8,a:'#b29c78',alpha:.5});}
  function event(e,sim){
   if(e.type==='blast')blast(e.x,e.z,e.r||5);
   else if(e.type==='razed')razed(e);
   else if(e.type==='shake'){const b=sim?.building(e.id);if(b)hit(b);}
   else if(e.type==='drop'){view.mark(1,e.x,e.z,1.8,.8,'#ffdca0',.65);dust(e.x,e.z,.7,8,.3);}}
  let of=game.sim;
  function update(dt,night=0){
   // another village on the screen: its ground is clean
   if(game.sim!==of){of=game.sim;chunks.length=puffs.length=columns.length=0;flash=0;lamp.intensity=0;mesh.count=cloud.count=0;mesh.visible=cloud.visible=false;}
   if(flash>0){flash=Math.max(0,flash-dt*2.6);lamp.intensity=flash*flash*80;}
   for(let i=columns.length-1;i>=0;i--){const c=columns[i];c.left-=dt;c.next-=dt;if(c.left<=0){columns.splice(i,1);continue;}if(c.next<=0){c.next=mobile?.26:.15;const k=c.left/4;puff(c.x+rnd(-.5,.5),c.y+.4,c.z+rnd(-.5,.5),rnd(-.1,.5),rnd(2,3.2),rnd(-.2,.2),{life:rnd(2.2,3.2),s0:.8*c.R,s1:rnd(2.4,3.6)*c.R,a:'#3c332e',b:'#6d6862',alpha:.3+.35*k,drag:.35});if(c.left>2.2)puff(c.x+rnd(-.6,.6),c.y+.3,c.z+rnd(-.6,.6),0,rnd(.6,1.6),0,{life:.5,s0:.5,s1:1.1,a:'#ff8a10',b:'#8a1c02',add:.4,alpha:.8});}}
   if(chunks.length||mesh.visible)moveChunks(dt);
   if(puffs.length||cloud.visible)movePuffs(dt,night);}
  return {event,update};};
})(window);
