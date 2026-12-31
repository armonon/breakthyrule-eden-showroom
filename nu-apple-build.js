'use strict';
// NU APPLE BUILD: puts what the city's residents build on the street (nu-apple-works.js says what and where: the game
// host's city, or the timetable while the host sends none; nu-apple-models.js has the shapes). The walls wear the
// district's own scans (matrix-world.js); lamps are worked into the shapes round them, there are no lights here.
//   createNuAppleBuild({T, district, ground, mobile, clock, works, waiting})   (app.js, with the city's layer)
//     clock()  the city's day with its fraction, or null        works()  the server's list, or null        waiting()  the server is still being asked
//   .update(t)   .group   .inspect()   .show([{site,kind,style,level,t0,t1,name}]|null, day)  (for pictures; a promise)
// How it is kept cheap: a worker models them; finished works are folded into one mesh per material for their part of town,
// so all of them together are a few dozen draws; only the one going up has meshes of its own, and going up is only a longer
// drawRange. Bullets and rays meet a few plain boxes instead of the detail. ?works=0 leaves it out. Blowing them up and
// building them again is nu-apple-ruin.js (.ruin): it takes a work out of its part of town and gives it back whole.
(function(root){
root.createNuAppleBuild=function({T,district,ground=()=>0,mobile=false,clock=()=>null,works=()=>null,waiting=()=>false}){
 const W=root.NuAppleWorks,group=new T.Group();group.name='Nu Apple works';district.root.add(group);
 const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;

 // ------------------------------------------------------------------ pictures
 const canvas=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
// a seeded chance for the pictures
 const rng=seed=>{let s=(seed*2654435761>>>0)||1;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
 // Phones have no scans for the walls: a drawn brick bond, one metre to a tile.
 const brickMap=mobile?canvas(256,256,(g,w)=>{const r=rng(5);g.fillStyle='#8a8378';g.fillRect(0,0,w,w);const h=w/12;for(let j=0;j<12;j++)for(let i=-1;i<4;i++){const x=(i+(j%2)*.5)*w/4,v=170+r()*70|0;g.fillStyle=`rgb(${v},${v-8},${v-14})`;g.fillRect(x+1.5,j*h+1.5,w/4-3,h-3);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x+1.5,j*h+1.5,w/4-3,2);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+1.5,j*h+h-4,w/4-3,2.5);}}):null;
 if(brickMap)brickMap.wrapS=brickMap.wrapT=T.RepeatWrapping;
 // Wood grain along u, 2 m by .5 m to a tile; a tile is four boards.
 const woodMap=canvas(512,256,(g,w,h)=>{const r=rng(9);for(let b=0;b<4;b++){const y=b*h/4,v=196+r()*40|0;g.fillStyle=`rgb(${v},${v-6},${v-14})`;g.fillRect(0,y,w,h/4);for(let i=0;i<70;i++){g.strokeStyle=`rgba(60,40,24,${.05+r()*.16})`;g.lineWidth=.5+r()*1.3;const yy=y+r()*h/4,k=(r()-.5)*7;g.beginPath();g.moveTo(0,yy);g.bezierCurveTo(w*.3,yy+k,w*.7,yy-k,w,yy);g.stroke();}
   if(r()<.7){const x=r()*w,yy=y+h/8;g.fillStyle='rgba(50,30,16,.5)';g.beginPath();g.ellipse(x,yy,9,4,0,0,7);g.fill();}g.fillStyle='rgba(20,12,6,.75)';g.fillRect(0,y,w,2);g.fillStyle='rgba(255,240,215,.2)';g.fillRect(0,y+2,w,1.5);}});
 woodMap.wrapS=woodMap.wrapT=T.RepeatWrapping;
 const LEAF={agapanthus:0,daisies:1,lavender:2,poppies:3,roses:4,frond:5,spray:6,crop:7},LS=mobile?192:320;// in step with nu-apple-models.js
 // Flowers and leaves share one picture: the garden's own cut-outs, two jacaranda fronds and a spray of real leaves.
 const leafCanvas=document.createElement('canvas');leafCanvas.width=LS*4;leafCanvas.height=LS*2;const leafMap=new T.CanvasTexture(leafCanvas);leafMap.colorSpace=T.SRGBColorSpace;leafMap.anisotropy=4;
 (async()=>{const g=leafCanvas.getContext('2d'),load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u;});
  const at=i=>[(i%4)*LS,(i>>2)*LS],put=(i,img,sx,sy,sw,sh)=>{const [x,y]=at(i),k=Math.min((LS-6)/sw,(LS-6)/sh);g.drawImage(img,sx,sy,sw,sh,x+(LS-sw*k)/2,y+LS-2-sh*k,sw*k,sh*k);};
  await Promise.allSettled(['agapanthus','daisies','lavender','poppies','roses-2'].map(async(n,i)=>{const im=await load('/assets/flora/flower-'+n+'.webp');put(i,im,0,0,im.width,im.height);}));
  await Promise.allSettled([load('/assets/eden-photo/jacaranda-leaves.webp').then(im=>{const k=im.width/380,[x,y]=at(5);g.save();g.translate(x+LS/2,y+LS);for(const a of [-.95,-.5,-.12,.3,.75]){g.save();g.rotate(a-PI/2);g.drawImage(im,60*k,10*k,320*k,172*k,0,-LS*.17,LS*.94,LS*.34);g.restore();}g.restore();}),
   load('/assets/eden-photo/hero-leaves.webp').then(im=>{const k=im.width/380,r=rng(31),leaves=[[14,16,62,40],[94,20,50,34],[14,64,72,40],[90,64,56,36],[92,104,52,34],[14,120,72,42],[92,150,72,44],[14,170,66,40],[264,14,28,56],[214,58,48,38],[264,64,54,48],[268,134,58,36],[216,166,50,34]];
    for(const [cell,n,size,low] of [[6,150,.21,0],[7,64,.3,.45]]){const [x,y]=at(cell);for(let i=0;i<n;i++){const [a,b,c,d]=leaves[r()*leaves.length|0],t=r()*2*PI,q=Math.sqrt(r())*LS*.39,s=LS*size*(.7+.5*r())/c,px=x+LS/2+Math.cos(t)*q,py=low?y+LS*(.98-r()*.6*(1-Math.abs(px-x-LS/2)/LS*1.6)):y+LS/2+Math.sin(t)*q;
     g.save();g.translate(px,py);g.rotate(low?-PI/2+(px-x-LS/2)/LS*2.2:r()*6.28);g.filter=`brightness(${(.55+.7*i/n).toFixed(2)})`;g.drawImage(im,a*k,b*k,c*k,d*k,-c*s/2,-d*s/2,c*s,d*s);g.restore();}}})]);
  leafMap.needsUpdate=true;})().catch(()=>{});
 // Everything written: one cell a sign, drawn when a work is made.
 const SC=mobile?[4,8,256,64]:[4,8,384,96],signCanvas=document.createElement('canvas');signCanvas.width=SC[0]*SC[2];signCanvas.height=SC[1]*SC[3];const signMap=new T.CanvasTexture(signCanvas);signMap.colorSpace=T.SRGBColorSpace;signMap.anisotropy=8;let signNo=0;const signs=new Map();
 function sign(text,{bg='#16221c',ink='#e9cf8f',line='#a98945',face='Jersey 15'}={},ratio=4){const key=[text,bg,ink,ratio.toFixed(1)].join('|');if(signs.has(key))return signs.get(key);const i=signNo++%(SC[0]*SC[1]),x=(i%SC[0])*SC[2],y=Math.floor(i/SC[0])*SC[3],w=SC[2],h=SC[3],g=signCanvas.getContext('2d');for(const [k,v] of signs)if(v.i===i)signs.delete(k);
  const l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,bg);l.addColorStop(1,'#0b0d0b');g.fillStyle=bg;g.fillRect(x,y,w,h);g.globalAlpha=.45;g.fillStyle=l;g.fillRect(x,y,w,h);g.globalAlpha=1;g.strokeStyle=line;g.lineWidth=h*.035;g.strokeRect(x+h*.09,y+h*.09,w-h*.18,h-h*.18);
  g.save();g.translate(x+w/2,y+h/2);g.scale(w/h/ratio,1);const wide=h*ratio;g.textAlign='center';g.textBaseline='middle';let s=h*.62;do{g.font=`bold ${s}px "${face}",serif`;s*=.94;}while(g.measureText(text).width>wide-h*.55&&s>8);g.fillStyle='rgba(0,0,0,.6)';g.fillText(text,h*.025,h*.06);g.fillStyle=ink;g.fillText(text,0,h*.03);g.restore();signMap.needsUpdate=true;
  const W0=signCanvas.width,H0=signCanvas.height,e={i,u0:x/W0,u1:(x+w)/W0,v0:1-(y+h)/H0,v1:1-y/H0};signs.set(key,e);return e;}

 // ------------------------------------------------------------------ materials (one of each for the whole city)
 // Every solid thing here is also lit by the lamps worked into its corners (aLamp), added after the district's baked light;
 // its colours are kept as square roots, which bytes hold better. flat: leaves are lit the same from both sides.
 const lamps=(m,flat)=>{m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec3 aLamp;varying vec3 vLampW;\n'+sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb*=vColor.rgb;vLampW=aLamp*3.;');
   sh.fragmentShader='varying vec3 vLampW;\n'+(flat?sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;'):sh.fragmentShader).replace('#include <lights_fragment_end>','reflectedLight.indirectDiffuse+=diffuseColor.rgb*vLampW;\n#include <lights_fragment_end>'+(flat?'\nreflectedLight.directSpecular*=.06;reflectedLight.indirectSpecular*=.06;':''));/* no gloss: a grazing moon turned leaves white */};m.customProgramCacheKey=()=>'works2'+(flat?'f':'');return m;};
 const std=(p,kind,layer,more={})=>{const m=lamps(new T.MeshStandardMaterial({vertexColors:true,roughness:.9,...p}));m.userData.mxKind=kind;m.userData.mxWash=false;m.userData.mxFill=true;if(layer)m.userData.mxLayer=layer;Object.assign(m,more);return m;};
 const M={
  brick:mobile?std({map:brickMap},'model'):std({},'facade','brick'),
  plaster:mobile?std({},'model'):std({},'facade','plaster'),
  stone:std({roughness:.9,color:0xb9b2a4},'plain'),
  trim:std({roughness:.72},'plain'),
  wood:std({map:woodMap,roughness:.8},'plain'),
  iron:std({roughness:.48,metalness:.55},'form'),
  cloth:std({roughness:.95,side:T.DoubleSide},'form'),
  glass:(()=>{const m=std({color:0x223038,roughness:.1},'interior');m.vertexColors=false;m.onBeforeCompile=()=>{};m.customProgramCacheKey=()=>'';m.emissive=new T.Color(0xffc37a);m.emissiveIntensity=.3;return m;})(),
  pane:new T.MeshStandardMaterial({color:0xa9c6c0,roughness:.08,metalness:.1,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}),
  leaf:lamps(new T.MeshStandardMaterial({map:leafMap,vertexColors:true,alphaTest:.42,side:T.DoubleSide,roughness:1,emissive:0x2a3320,emissiveIntensity:.6,emissiveMap:leafMap}),true),
  sign:new T.MeshStandardMaterial({map:signMap,roughness:.7,emissive:0xffffff,emissiveMap:signMap,emissiveIntensity:.32}),
  glow:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  pool:new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,map:canvas(128,128,(g,w)=>{const l=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);l.addColorStop(0,'#fff');l.addColorStop(.3,'#8c8c8c');l.addColorStop(.65,'#262626');l.addColorStop(1,'#000');g.fillStyle=l;g.fillRect(0,0,w,w);})}),
  shade:new T.MeshBasicMaterial({color:0,transparent:true,depthWrite:false,opacity:.62,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,alphaMap:canvas(64,64,(g,w)=>{const d=g.createImageData(w,w);for(let y=0;y<w;y++)for(let x=0;x<w;x++){const a=Math.max(0,Math.abs(x+.5-w/2)-w*.34)/(w*.16),b=Math.max(0,Math.abs(y+.5-w/2)-w*.34)/(w*.16),v=Math.max(0,1-Math.hypot(a,b));const i=(y*w+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=255*v*v;d.data[i+3]=255;}g.putImageData(d,0,0);},false)})};
 for(const k in M)M[k].name='works '+k;
 const FLAT=new Set(['pane','glow','pool','shade','sign','leaf']);

 const floors=new Map();// measured once, before anything of ours stands there
 function floorOf(s){if(floors.has(s.id))return floors.get(s.id);let y=Infinity;for(const [a,b] of [[0,0],[1,1],[1,-1],[-1,1],[-1,-1]])y=Math.min(y,ground(s.x+a*s.w*.4,s.z+b*s.d*.4)||0);floors.set(s.id,y);return y;}
 function geometry(b,mat){const g=new T.BufferGeometry(),A=(n,a,s,norm)=>a&&g.setAttribute(n,new T.BufferAttribute(a,s,norm));
  if(mat==='sign'){for(const q of b.signs){const S=sign(q.text,q.opt,q.ratio);for(let i=0;i<4;i++){const u=(q.at+i)*2;b.uv[u]=b.uv[u]?S.u1:S.u0;b.uv[u+1]=b.uv[u+1]?S.v1:S.v0;}}}
  A('position',b.pos,3);A('normal',b.nor,4,true);A('uv',b.uv,2);if(b.col)A('color',b.col,b.col instanceof Uint8Array?4:3,b.col instanceof Uint8Array);if(b.lamp)A('aLamp',b.lamp,4,true);if(b.pane){A('aPane',b.pane,3);A('aPaneSize',b.size,2);}g.setIndex(new T.BufferAttribute(b.index,1));g.computeBoundingSphere();return g;}
 function meshes(by,parent,name){const out=[];for(const mat of Object.keys(by)){const b=by[mat];if(!b.index.length||mat.endsWith('~'))continue;const m=new T.Mesh(geometry(b,mat),M[mat]);m.name=name+' '+mat;m.userData.works=mat;m.userData.marks=b.marks;m.castShadow=!FLAT.has(mat);m.receiveShadow=!['glow','pool','shade'].includes(mat);if(mat==='pool'||mat==='shade')m.renderOrder=mat==='shade'?1:2;if(mat==='pane')m.renderOrder=3;m.raycast=()=>{};m.matrixAutoUpdate=false;parent.add(m);out.push(m);}
  root.edenMatrix?.surface(T,parent,{kind:'plain',skip:o=>FLAT.has(o.userData.works)});return out;}
 // ------------------------------------------------------------------ asking for shapes
 let worker=null,here=null,asked=0;const asks=new Map(),inPage=list=>(here||=root.createNuAppleModels(T,mobile)).make(list);
 const url=n=>{const s=[...document.scripts].find(s=>s.src.includes('/'+n));return s?s.src:new URL('/'+n,location.href).href;};
 function models(list){return new Promise(ok=>{const id=++asked;
   if(worker===null)try{worker=new Worker('/nu-apple-build-worker.js?m='+(url('nu-apple-models.js').split('?v=')[1]||'1'));worker.onmessage=({data})=>{const a=asks.get(data.id);if(!a)return;asks.delete(data.id);if(data.error){console.warn('Nu Apple works worker:',data.error);a.ok(inPage(a.list));}else a.ok(data);};
     worker.onerror=e=>{e.preventDefault?.();worker=false;for(const a of asks.values())a.ok(inPage(a.list));asks.clear();};}catch{worker=false;}
   if(!worker)return ok(inPage(list));asks.set(id,{ok,list});worker.postMessage({id,mobile,list,scripts:[url('assets/three.min.js'),url('nu-apple-works.js'),url('nu-apple-models.js')]});});}

 // ------------------------------------------------------------------ what stands now
 const quarter=s=>s.x<-34?'west':s.x<10?'middle':'east',HIDDEN=new T.MeshBasicMaterial({visible:false});
 const solidsOf=new Map(),quarters=new Map(),wanted=new Map();let sig='',active=null,shown=null,checkAt=0,myWalls=[],mySurfaces=[],proxy=null,ruined=new Set(),forced=null,lastDay=null,busy=0,seen=null,towns=Promise.resolve();
 const keyOf=(w,sc)=>[w.site,w.kind,w.style,w.level,w.name,w.who,w.gift,sc?1:0].join('|'),ask=(w,sc,more)=>({w,scaffold:sc,...more,y:W.site(w.site).y??floorOf(W.site(w.site))});
 // Collision: houses and stalls are walls the whole district knows; what stands on a roof is only for whoever is up there.
 function collide(list){const Wl=district.walls,Sf=district.surfaces,oldW=new Set(myWalls),oldS=new Set(mySurfaces);for(let i=Wl.length-1;i>=0;i--)if(oldW.has(Wl[i]))Wl.splice(i,1);for(let i=Sf.length-1;i>=0;i--)if(oldS.has(Sf[i]))Sf.splice(i,1);myWalls=[];mySurfaces=[];
  const pos=[];const boxG=new T.BoxGeometry(1,1,1).toNonIndexed().attributes.position,v=V();
  for(const m of list){const part=m.part;m.s=W.site(m.w.site);m.y=m.s.y??floorOf(m.s);// while it goes up, what is there already is solid as far as it has come
   for(const [X,Z,ww,dd,top,bottom,ground] of m.solids){const h=top-m.y;if(part<1&&h>.6&&!ground&&!m.s.lm)continue;const y1=part<1&&h>.6?m.y+Math.max(1.1,h*Math.min(1,part*1.3)):top;
    if(ground&&!m.s.lm&&h>=.6){const b=[X,Z,ww,dd,y1];if(bottom>m.y+.35)b.push(bottom);b.extra=true;b.works=true;myWalls.push(b);}
    else mySurfaces.push({minX:X-ww/2,maxX:X+ww/2,minZ:Z-dd/2,maxZ:Z+dd/2,top:y1,bottom,wall:y1-bottom>.65||undefined,works:true});
    for(let i=0;i<boxG.count;i++){v.fromBufferAttribute(boxG,i);pos.push(X+v.x*ww,(bottom+y1)/2+v.y*(y1-bottom),Z+v.z*dd);}}}
  Wl.push(...myWalls);Sf.push(...mySurfaces);Wl.revision=(Wl.revision||0)+1;
  if(proxy){group.remove(proxy);proxy.geometry.dispose();proxy=null;}if(pos.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();proxy=new T.Mesh(g,HIDDEN);proxy.name='Nu Apple works solid';proxy.matrixAutoUpdate=false;group.add(proxy);}}
 function drop(g){root.edenBaked?.unregisterStatic?.(g);group.remove(g);g.traverse(o=>o.geometry?.dispose());}
 function follow(){
  const day=clock(),server=works();if(day!=null)lastDay=day;const d=forced?.day??day??lastDay??W.START;
  let list=(forced?.list||(server?server:W.plan(d))).map(W.clean).filter(Boolean).filter(w=>!ruined.has(W.site(w.site).lm));
  // One that was paid for goes up before your eyes (grow): it is not finished until that has caught up.
  if(active){const w=list.find(w=>w.id===active.w.id&&w.level===active.w.level&&w.kind===active.w.kind);if(w)active.w=w;}
  const eye=root.edenCamera?.position,late=w=>active&&active.w===w&&active.at>=0&&active.at<.999&&!(eye&&Math.hypot(eye.x-W.site(w.site).x,eye.z-W.site(w.site).z)>45),going=list.filter(w=>W.progress(w,d)<1||late(w)),done=list.filter(w=>!going.includes(w));shown={list,going,d,from:forced?'forced':server?'city':'timetable'};
  const s=done.map(w=>keyOf(w)).sort().join(';')+'#'+going.map(w=>keyOf(w,1)+(W.progress(w,d)*8|0)).join(';');
  if(s!==sig){sig=s;
   // only the parts of town that changed are made again; the old one stays until the new one is there
   const parts=new Map();for(const w of done){const q=quarter(W.site(w.site));(parts.get(q)||parts.set(q,[]).get(q)).push(w);}
   for(const q of ['west','middle','east']){const ws=parts.get(q)||[];want(q,ws.map(w=>keyOf(w)).sort().join(';'),ws,false);}
   ruin?.follow(list);const w=going[0];want('active',w?keyOf(w,1):'',w?[w]:[],true);if(!busy)solid();}
 }
 // Two going up at once (the timetable never does, a city might): the second waits its turn as an empty lot.
 function want(q,key,ws,sc){const have=wanted.get(q);if(have===key)return;wanted.set(q,key);busy++;
  // (the one going up stays until its part of town has it finished, so nothing blinks out)
  const job=Promise.resolve(ws.length?models(ws.map(w=>ask(w,sc))):{by:{},solids:[]}).then(r=>sc?towns.then(()=>r):r).then(r=>{busy--;if(wanted.get(q)!==key)return;ws.forEach((w,i)=>solidsOf.set(keyOf(w,sc),r.solids[i]));
   const g=new T.Group();g.name='Nu Apple works '+q;group.add(g);const ms=meshes(r.by,g,sc?'Going up':'Works '+q),old=quarters.get(q);quarters.set(q,{key,g,ws,by:r.by,ms,sc});ruin?.installed();if(old)drop(old.g);if(sc){const w=ws[0],p=active,same=w&&p&&p.w.id===w.id&&p.w.level===w.level;active=w?{ms,w:same?p.w:w,at:same?p.at:-1,fresh:true}:null;}if(ms.length)root.edenBaked?.registerStatic?.(g);solid();grow(sc?seen:null);}).catch(e=>{busy--;console.warn('Nu Apple works',e);});if(!sc)towns=Promise.all([towns,job]);}
 // The work standing on a site as it is drawn, for whoever takes it apart: hide(on) leaves its triangles out.
 function find(id){for(const Q of quarters.values()){const i=Q.ws.findIndex(w=>w.site===id);if(i<0)continue;const w=Q.ws[i],s=W.site(id);return {w,i,by:Q.by,y:s.y??floorOf(s),solids:solidsOf.get(keyOf(w,Q.sc)),limit:Q.sc?k=>Q.ms.find(m=>m.userData.works===k)?.geometry.drawRange.count??0:null,
   hide(on){for(const m of Q.ms){const r=Q.by[m.userData.works].ranges[i];if(!r)continue;const at=m.geometry.index,a=at.array;Q.kept??=new Map();const key=m.userData.works+i;if(on===Q.kept.has(key))continue;if(on){Q.kept.set(key,a.slice(r[0],r[1]));a.fill(r[2],r[0],r[1]);}else{a.set(Q.kept.get(key),r[0]);Q.kept.delete(key);}at.addUpdateRange(r[0],r[1]-r[0]);at.needsUpdate=true;}}};}return null;}
 function solid(){const list=[];for(const w of shown.list){const part=W.progress(w,shown.d),s=solidsOf.get(keyOf(w,part<1)),R=ruin?.at(w.site);if(R)list.push({w,part:R.part,solids:R.solids});else if(s)list.push({w,part,solids:s});}collide(list);if(solidsOf.size>80)solidsOf.clear();}
 // How much of the one going up is there: as far as the city has it; money in the box is laid over some seconds.
 function grow(t=null){if(!active)return;let p=Math.max(.03,W.progress(active.w,shown.d));if(t!=null&&active.at>=0&&p>active.at)p=Math.min(p,active.at+Math.min(.1,Math.max(0,t-(active.t??t)))*Math.max(.02,(p-active.at)*.09));if(active.t==null)active.t=t;if(!active.fresh&&Math.abs(p-active.at)<(p>=1?1e-6:.0015)){if(t!=null&&t-active.t>.5)active.t=t-.1;return;}active.t=t;active.fresh=false;active.at=p;for(const m of active.ms){const marks=m.userData.marks;let n=0;for(const [o,c] of marks){if(o<=p)n=c;else break;}m.geometry.setDrawRange(0,n);m.visible=n>0;}}
 // A roof that has been blown away takes its garden with it, until the reboot.
 function ruins(){const now=new Set();for(const s of W.SITES)if(s.lm&&!now.has(s.lm)){const st=district.breaker?.inspect?.().sites?.find(q=>q.id===s.lm);const c=st&&!st.toppled&&st.gone?district.breaker.column?.(s.lm,s.x,s.z):null;if(st?.toppled||c?.gone&&c.top<s.y-1.6)now.add(s.lm);}if([...now].join()!==[...ruined].join()){for(const id of now)if(!ruined.has(id))for(const s of W.SITES)if(s.lm===id)ruin?.gone(s.id);ruined=now;sig='';}}
 function update(t){seen=t;if(t>=checkAt||t<checkAt-10){checkAt=t+2;ruins();if(!waiting())follow();}grow(t);
  // A fault in the breaking must not cost the town its buildings: they stand whole again and can no longer be broken.
  if(ruin&&!ruin.off)try{ruin.update(t);}catch(e){console.warn('Nu Apple ruins stopped.',e);ruin.off=true;ruin.dispose();solid();}}
 const progressOf=w=>shown?W.progress(w,shown.d):1;progressOf.list=()=>shown?.list||[];
 const ruin=root.createNuAppleRuin?.({T,district,group,mobile,materials:M,find,models,ask,meshes,solid:()=>shown&&solid(),stand:progressOf})||null;
 const drawn=f=>{for(const c of group.children)if(c.visible&&c.name!=='Landmark debris')c.traverse(o=>{if(o.isMesh&&o.geometry.index)f(o);});};
 return {group,update,follow,sign,ruin,list:()=>shown?.list||[],day:()=>shown?.d??null,active:()=>active&&{w:active.w,at:active.at},
  show(list,day=1000){forced=list?{list:list.map((w,i)=>({id:i+1,style:0,level:1,t0:0,t1:1,name:'',...w})),day}:null;sig='';follow();return new Promise(ok=>{const f=()=>busy?setTimeout(f,30):(grow(),ok(shown.list.length));f();});},
  inspect:()=>({from:shown?.from,day:shown?.d,works:shown?.list.map(w=>`${w.site}:${w.kind}${w.level}${W.progress(w,shown.d)<1?' '+Math.round(W.progress(w,shown.d)*100)+'%':''}`),busy,worker:!!worker,draws:(()=>{let n=0;drawn(()=>n++);return n;})(),triangles:(()=>{let n=0;drawn(o=>n+=o.geometry.index.count/3);return Math.round(n);})(),bytes:(()=>{let n=0;group.traverse(o=>{if(o.isMesh&&o.geometry.index){n+=o.geometry.index.array.byteLength;for(const a of Object.values(o.geometry.attributes))n+=a.array.byteLength;}});return n;})(),walls:myWalls.length,surfaces:mySurfaces.length})};};
})(window);
