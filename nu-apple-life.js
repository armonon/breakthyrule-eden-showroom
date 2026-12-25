'use strict';
// Nu Apple life: the night district as a living city. A browser-only ambient layer (never server-simulated, so it may use
// Math.random): crowds walking between the landmarks, a few cars with their lights on, lit shop fronts on the ground floor
// of some buildings, the big NU APPLE gateway over the road in and a sign on the Hotel on the Hill, and street sound. Gunfire
// and blasts nearby (window.edenNoise, called by combat.js and battle-arena.js) send people screaming and running from the
// source and make the cars speed off; they calm down after a while.
//
// Cheap by design (a match is already CPU-bound at ~500-600 draw calls): about ten draw calls in all, no lights.
//  people   the game's own Rocketbox people (character-rocketbox.js) walking with the shared clips (character-anim.js),
//           baked once into a vertex animation texture per person (walk, run, idle; skinned on the CPU in idle time) and
//           drawn as one InstancedMesh per person, unlit, tinted by the baked night light where each one stands
//           (eden-baked-light.js sampleBeyond). Only the near ones are drawn; far ones step four times a second.
//  cars     the CC0 low-poly pickup (assets/cowninja/props/pickup.glb) merged into one instanced mesh: paint per car,
//           head and tail lights in the same draw; light pools on the road share one additive instanced quad with the
//           shop glows. They keep to a clearance grid (wide streets), slow and stop for anyone ahead.
//  shops    an instanced, atlas-textured shop front per spot on the landmarks' long side walls; hidden once that
//           landmark starts to come down (landmark-breaker.js).
//  walking  a 1 m grid over the district from district.blocks / props / footprints, with a distance-to-wall field;
//           A* on it (one search per frame at most), paths pulled straight where the line is clear.
// Debug: window.nuAppleLife (.inspect(), .alarm(x,z,'blast'), .grid()).
(function(root){
 // A tiny noise channel: combat.js / battle-arena.js report shots and blasts here; anyone may listen.
 if(!root.edenNoise){const listeners=[];const noise=function(p,kind,meta){for(let i=0;i<listeners.length;i++){try{listeners[i](p,kind,meta);}catch(e){}}};noise.listeners=listeners;noise.on=f=>{listeners.push(f);return()=>{const i=listeners.indexOf(f);if(i>=0)listeners.splice(i,1);};};root.edenNoise=noise;}

 const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
 // Hats as turned profiles [radius, height above the brow] for a head of radius r (the far crowd's baked hats; city-life.js
 // turns the same ones for its near bodies, through handover.hats).
 const HATS=r=>({fedora:[[r+.075,-.008],[r+.07,.004],[r+.01,0],[r*1.01,.005],[r*.98,.045],[r*.91,.085],[r*.8,.106],[r*.5,.1],[0,.094]],
  bowler:[[r+.045,.0],[r+.04,.012],[r+.005,.004],[r*1.04,.03],[r*.98,.08],[r*.78,.118],[r*.4,.135],[0,.137]],
  top:[[r+.055,-.004],[r+.05,.008],[r*1.0,.004],[r*.98,.19],[r*1.02,.205],[r*.6,.21],[0,.21]],
  cloche:[[r*1.24,-.03],[r*1.15,-.018],[r*1.08,.02],[r*1.02,.052],[r*.89,.082],[r*.66,.103],[r*.35,.113],[0,.116]],
  cap:[[r*1.06,-.006],[r*1.07,.022],[r*1.0,.05],[r*.84,.073],[r*.5,.09],[0,.095]]});
 const angleTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

 function createNuAppleLife({T,scene,camera,district,layout,mobile=false,ground=()=>0,covers=()=>false,bots=()=>null,player=null,active=()=>true,renderer=null,armed=()=>false,onBystander=null,moonLight=null,carsOn=()=>true,bakeOnly=false}){
  // bakeOnly (BREAKLINE's roof crowd): stop after the baker is defined and hand it back, so a page can have these same baked
  // people (one instanced draw each, vertex animation texture) without a city. Nothing else here changes when it is off.
  // When a fuller city layer (city-life.js) draws the people near you, it takes them over one by one through handover
  // (below) and the two cross-dissolve; carsOn()=false leaves the pickups out (that layer brings its own traffic).
  const CFG=mobile?{peds:16,people:['midnight','marina'],outfits:2,cars:2,slot:256,draw:42,shops:10}:{peds:60,people:['boulevard','harbor','riviera','garden'],outfits:2,cars:6,slot:512,draw:78,shops:22};
  const group=new T.Group();group.name='Nu Apple life';scene.add(group);group.visible=false;
  const noHit=o=>{o.userData.noHit=true;o.raycast=()=>{};o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;o.matrixAutoUpdate=false;o.updateMatrix();};
  const B=layout.bounds||[-78,98,-111,-22];

  // ------------------------------------------------------------------ the walking grid
  const X0=B[0]-1,Z0=B[2]-1,NX=Math.ceil(B[1]-B[0]+2),NZ=Math.ceil((B[3]-4)-B[2]+1),N=NX*NZ;
  let clear=new Float32Array(N),building=null,gridReady=false,gridWalls=-1,gridAt=-1e9;
  const P={x:0,z:0};
  const inFoot=(x,z)=>{for(const s of layout.landmarks)if(Math.abs(x-s.x)<s.w/2+.6&&Math.abs(z-s.z)<s.d/2+.6)return true;return false;};
  const cellOf=(x,z)=>{const ix=Math.floor(x-X0),iz=Math.floor(z-Z0);return ix<0||iz<0||ix>=NX||iz>=NZ?-1:ix+iz*NX;};
  const clearAt=(x,z)=>{const i=cellOf(x,z);return i<0?0:clear[i];};
  function buildRows(budget){
   // Blocked cells first (a few rows per call), then a two-pass chamfer distance to the nearest blocked cell.
   const b=building;const until=Math.min(NZ,b.row+budget);
   for(;b.row<until;b.row++){const z=Z0+b.row+.5;for(let ix=0;ix<NX;ix++){const x=X0+ix+.5;P.x=x;P.z=z;
    b.d[ix+b.row*NX]=(ix===0||ix===NX-1||b.row===0||b.row===NZ-1||district.blocks(P)||inFoot(x,z)||covers(x,z))?0:1e4;}}
   if(b.row<NZ)return false;
   const d=b.d,D=1.4142;
   for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const i=ix+iz*NX;if(!d[i])continue;let v=d[i];if(ix>0)v=Math.min(v,d[i-1]+1);if(iz>0){v=Math.min(v,d[i-NX]+1);if(ix>0)v=Math.min(v,d[i-NX-1]+D);if(ix<NX-1)v=Math.min(v,d[i-NX+1]+D);}d[i]=v;}
   for(let iz=NZ-1;iz>=0;iz--)for(let ix=NX-1;ix>=0;ix--){const i=ix+iz*NX;if(!d[i])continue;let v=d[i];if(ix<NX-1)v=Math.min(v,d[i+1]+1);if(iz<NZ-1){v=Math.min(v,d[i+NX]+1);if(ix<NX-1)v=Math.min(v,d[i+NX+1]+D);if(ix>0)v=Math.min(v,d[i+NX-1]+D);}d[i]=v;}
   for(let i=0;i<N;i++)d[i]=d[i]?d[i]-.5:0;
   clear=d;building=null;gridReady=true;return true;
  }
  // A* over the grid (8 neighbours, no corner cutting). minClear keeps the agent's half-width off walls; cars pay to near walls.
  const gS=new Float32Array(N),came=new Int32Array(N),seen=new Uint32Array(N),shut=new Uint32Array(N),hI=new Int32Array(N*4),hF=new Float32Array(N*4);let stampId=0,hN=0;
  function hPush(i,f){let k=hN++;while(k>0){const p=(k-1)>>1;if(hF[p]<=f)break;hI[k]=hI[p];hF[k]=hF[p];k=p;}hI[k]=i;hF[k]=f;}
  function hPop(){const top=hI[0],li=hI[--hN],lf=hF[hN];let k=0;for(;;){let c=2*k+1;if(c>=hN)break;if(c+1<hN&&hF[c+1]<hF[c])c++;if(hF[c]>=lf)break;hI[k]=hI[c];hF[k]=hF[c];k=c;}hI[k]=li;hF[k]=lf;return top;}
  function astar(sx,sz,gx,gz,minClear,car,maxExp=6000){
   const s=cellOf(sx,sz),g=cellOf(gx,gz);if(s<0||g<0||clear[g]<minClear)return null;
   stampId++;hN=0;gS[s]=0;seen[s]=stampId;came[s]=-1;const gix=g%NX,giz=(g/NX)|0;
   const hw=car?1.6:1.15,h=i=>{const dx=Math.abs(i%NX-gix),dz=Math.abs(((i/NX)|0)-giz);return (dx>dz?dx+.4142*dz:dz+.4142*dx)*hw;};
   hPush(s,h(s));let exp=0;
   while(hN){const c=hPop();if(shut[c]===stampId)continue;if(c===g){const out=[];for(let k=c;k>=0;k=came[k])out.push(k);return out.reverse();}
    shut[c]=stampId;if(++exp>maxExp)return null;const cx=c%NX;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=cx+dx;if(nx<0||nx>=NX)continue;const n=c+dx+dz*NX;if(n<0||n>=N||clear[n]<minClear)continue;
     if(dx&&dz&&(clear[c+dx]<minClear||clear[c+dz*NX]<minClear))continue;
     const cl=clear[n],step=(dx&&dz?1.4142:1)*(car?1+3/cl:(cl>4.5?1.2:1)),ng=gS[c]+step;
     if(seen[n]!==stampId||ng<gS[n]){seen[n]=stampId;gS[n]=ng;came[n]=c;hPush(n,ng+h(n));}}}
   return null;
  }
  function los(ax,az,bx,bz,minClear){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.5);for(let i=1;i<n;i++){const t=i/n;if(clearAt(ax+(bx-ax)*t,az+(bz-az)*t)<minClear)return false;}return true;}
  // Cells to points, pulled straight wherever the straight line keeps its clearance.
  function smooth(cells,minClear){
   const pts=cells.map(i=>[X0+i%NX+.5,Z0+((i/NX)|0)+.5]),out=[pts[0]];let a=0;
   while(a<pts.length-1){let b=Math.min(pts.length-1,a+28);while(b>a+1&&!los(pts[a][0],pts[a][1],pts[b][0],pts[b][1],minClear))b--;out.push(pts[b]);a=b;}
   return out;
  }
  function randomSpot(x,z,rMin,rMax,minClear,tries=14){for(let k=0;k<tries;k++){const a=Math.random()*6.283,r=rand(rMin,rMax),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(clearAt(px,pz)>=minClear)return [px,pz];}return null;}
  function anySpot(minClear,far=null,tries=200){for(let k=0;k<tries;k++){const x=rand(B[0]+2,B[1]-2),z=rand(B[2]+2,B[3]-4);if(clearAt(x,z)<minClear)continue;if(far&&Math.hypot(x-far.x,z-far.z)<far.r)continue;return [x,z];}return null;}
  const searches=[];// agents waiting for a path, one search per frame

  // ------------------------------------------------------------------ people (baked once into a vertex animation texture)
  const CLIPS=[['walk',20,['walkM','walk'],['walkF','walk']],['run',14,['runM','jog'],['runM','jog']],['idle',24,['idleM','idle'],['idleF','idle']],
   ['talk',20,['idleTalk','talk'],['idleTalk','talk']],['look',20,['lookAround','idle'],['lookAround','idle']],['fold',14,['foldArms','idle'],['foldArms','idle']],
   ['cower',14,['crouchIdle','idle'],['crouchIdle','idle']],['wave',18,['wave','idle'],['wave','idle']],['die',22,['death'],['death']]];
  const FEMININE=new Set(['riviera','marina','garden','sunset']);
  // Dressed for Nu Apple at night: long coats, hats and hoods over the base people's summer clothes (a coat over torso and
  // arms, a skirt hung from the hips that swings with the legs, a hat or hood on the head, the legs dyed as trousers).
  const OUTFITS={
   trench:{coat:['#6e5638','#5a4a32','#7a6646'],len:'long',hat:'fedora',hatC:['#231f1c','#3a3027'],legs:'#26262a'},
   overcoat:{coat:['#2a2c31','#2c2f36','#232835'],len:'long',hat:'bowler',hatC:['#121214'],legs:'#1d1f24'},
   greatcoat:{coat:['#3a3e2e','#43302a'],len:'long',hat:'top',hatC:['#101012'],legs:'#24251e'},
   suit:{coat:['#3a3d44','#2d3240','#45392e'],len:'short',hat:'fedora',hatC:['#1b1b1e','#4a3d2d'],legs:'#30333a'},
   jacket:{coat:['#26324c','#3e2c25','#2f3a30'],len:'short',hat:'cap',hatC:['#38362f','#2a2c30'],legs:'#2a2c32'},
   cloak:{coat:['#2b2834','#33242a'],len:'long',hood:true,legs:'#17161b'},
   dress:{coat:['#521f2e','#2e2644','#1f3c3c','#5c3c20'],len:'long',hat:'cloche',hatC:['#2a1a20','#1a1a24'],legs:'#211a1d'},
   shawl:{coat:['#5a4a3a','#4a3a4a'],len:'long',hood:true,legs:'#262022'}
  };
  const WARDROBE={boulevard:['trench','overcoat'],harbor:['suit','greatcoat'],riviera:['dress','cloak'],garden:['shawl','dress'],midnight:['jacket','cloak'],marina:['dress','trench'],coast:['suit','jacket'],sunset:['dress','shawl']};
  const kinds=[],heads={};// heads: per person, the hat's place on the head bone (city-life.js puts the same hats on near bodies)
  // per person: {id, mesh, aAnim, aLight, clips:{walk:{start,len,period}}, list:[]}
  const vatShader=(shader,u)=>{
   Object.assign(shader.uniforms,u);
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
uniform sampler2D uVat;uniform float uTime;uniform int uN;uniform int uW;attribute float aVid;attribute vec4 aAnim;attribute vec4 aPrev;attribute vec2 aFade;attribute vec3 aLight;attribute float aHide;attribute vec3 aKey;attribute vec3 aKeyDir;varying vec3 vShade;varying float vHide;
vec3 nuVat(float f){int i=int(aAnim.x+f)*uN+int(aVid);return texelFetch(uVat,ivec2(i%uW,i/uW),0).xyz;}
vec3 nuPose(vec4 a){float f=mod(uTime*a.z+a.w,a.y),f0=floor(f);int b=int(a.x+f0)*uN+int(aVid),c=int(a.x+mod(f0+1.,a.y))*uN+int(aVid);return mix(texelFetch(uVat,ivec2(b%uW,b/uW),0).xyz,texelFetch(uVat,ivec2(c%uW,c/uW),0).xyz,f-f0);}`)
    .replace('#include <begin_vertex>',`vec3 transformed=nuPose(aAnim);
 // A change of clip (walk to stand, stand to run, a fall) eases from the pose that was playing over aFade.y seconds.
 float nuB=clamp((uTime-aFade.x)/aFade.y,0.,1.);if(nuB<1.){nuB=nuB*nuB*(3.-2.*nuB);transformed=mix(nuPose(aPrev),transformed,nuB);}
 {vec3 nuN=normalize(mat3(instanceMatrix)*normal);vShade=aLight*(.55+.45*max(0.,dot(nuN,vec3(.33,.82,.47))))+aKey*max(0.,dot(nuN,aKeyDir));vHide=aHide;}`);
   // aHide: how far the fuller city layer's body for this person has faded in; this one keeps the other pixels (the same
   // noise as character-rocketbox.js NU_FADE), so the two cross-dissolve and never both cover a pixel.
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vShade;varying float vHide;').replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vShade;\n if(vHide>.001&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<vHide)discard;');
  };
  const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  const loadImage=src=>new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=rej;i.src=src;});
  async function bakePerson(id,count,opt={}){
   const RB=root.GardenCharacterRocketbox,A=root.GardenAnim;await RB.load(id);await A.load();
   const holder=new T.Group(),rig=RB.build(T,id,{character:id,height:175,weight:72},holder),body=holder.children.find(c=>c.isSkinnedMesh);holder.updateMatrixWorld(true);
   const geo=body.geometry,pos=geo.attributes.position.array,nor=geo.attributes.normal.array,uv=geo.attributes.uv.array,si=geo.attributes.skinIndex.array,sw=geo.attributes.skinWeight.array,idx=geo.index.array,V=pos.length/3;
   const matName=g=>body.material[g.materialIndex]?.name?.replace('Rocketbox ','');
   const kindsOf=[...new Set(geo.groups.map(matName))].filter(Boolean),SL=kindsOf.length+1,CS=kindsOf.length;// the last atlas slot holds the costume's cloth
   const BODY=kindsOf.indexOf('body'),HEAD=kindsOf.indexOf('head'),OPAC=kindsOf.indexOf('opacity');
   const bones=body.skeleton.bones,bi=n=>bones.findIndex(b=>b.name===n),setOf=a=>new Set(a.map(bi).filter(i=>i>=0));
   const B_ROOT=Math.max(0,bi('root')),B_HEAD=Math.max(0,bi('head')),B_LL=bi('upperleg01.L'),B_LR=bi('upperleg01.R');
   const TORSO=setOf(['root','spine03','spine02','spine01','neck01','clavicle.L','clavicle.R','upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R']),LEGS=setOf(['upperleg01.L','upperleg01.R','lowerleg01.L','lowerleg01.R']),NECKHEAD=setOf(['head','neck01']);
   const wIn=(v,set)=>{let s=0;for(let k=0;k<4;k++)if(set.has(si[v*4+k]))s+=sw[v*4+k];return s;};
   const slotOfV=new Int8Array(V).fill(-1);for(const g of geo.groups){const s=kindsOf.indexOf(matName(g));for(let k=g.start;k<g.start+g.count;k++)if(slotOfV[idx[k]]<0)slotOfV[idx[k]]=s;}
   // ---- costume pieces, in the rig's rest pose (front is +z), skinned like the body so they bake into the same texture
   const XP=[],XN=[],XS=[],XW=[],XU=[],pieces={shell:[],long:[],short:[],hood:[],fedora:[],bowler:[],top:[],cap:[],cloche:[]};
   const clothV=y=>clamp((y-.2)/1.45,.03,.97);
   const addV=(x,y,z,nx,ny,nz,s4,w4,u,v)=>{XP.push(x,y,z);const l=Math.hypot(nx,ny,nz)||1;XN.push(nx/l,ny/l,nz/l);XS.push(...s4);XW.push(...w4);XU.push(u,v);return V+XP.length/3-1;};
   const copyV=(v,off,u,vv)=>{const l=Math.hypot(nor[v*3],nor[v*3+1],nor[v*3+2])||1,nx=nor[v*3]/l,ny=nor[v*3+1]/l,nz=nor[v*3+2]/l;return addV(pos[v*3]+nx*off,pos[v*3+1]+ny*off,pos[v*3+2]+nz*off,nx,ny,nz,[si[v*4],si[v*4+1],si[v*4+2],si[v*4+3]],[sw[v*4],sw[v*4+1],sw[v*4+2],sw[v*4+3]],u,vv);};
   const shellOf=(test,offOf,list,uOf)=>{const map=new Int32Array(V).fill(-1);for(let v=0;v<V;v++)if(test(v))map[v]=copyV(v,offOf(v),uOf(v),clothV(pos[v*3+1]));
    for(let k=0;k<idx.length;k+=3){const a=map[idx[k]],b=map[idx[k+1]],c=map[idx[k+2]];if(a>=0&&b>=0&&c>=0)list.push(a,b,c);}};
   // the coat over torso and arms, down to the wrists
   shellOf(v=>slotOfV[v]===BODY&&pos[v*3+1]>.8&&wIn(v,TORSO)>.6,v=>.02,pieces.shell,v=>.03+.44*clamp(.5+pos[v*3]*.7,0,1));
   // the skull, without the hair, for hats and the hood: hats once took their size from long hair and stood on the head like
   // buckets. `line` is where a hat sits; under one, hair above it is left out (here per triangle, on near bodies in the look).
   let top=0;for(let v=0;v<V;v++)if(slotOfV[v]===HEAD&&Math.abs(pos[v*3])<.05)top=Math.max(top,pos[v*3+1]);
   if(!top)top=1.74;
   const line=top-.07;let hx=0,hz0=1e9,hz1=-1e9;for(let v=0;v<V;v++){if(slotOfV[v]!==HEAD||Math.abs(pos[v*3+1]-line)>.022)continue;hx=Math.max(hx,Math.abs(pos[v*3]));hz0=Math.min(hz0,pos[v*3+2]);hz1=Math.max(hz1,pos[v*3+2]);}
   if(!hx){hx=.085;hz0=-.1;hz1=.1;}
   const hr=clamp(hx+.012,.085,.12),hrz=clamp((hz1-hz0)/2+.012,.095,.135),hzc=(hz0+hz1)/2,brow=line;
   shellOf(v=>{const y=pos[v*3+1];if(!(slotOfV[v]===HEAD||slotOfV[v]===BODY&&y>1.36&&wIn(v,NECKHEAD)>.5))return false;const l=Math.hypot(nor[v*3],nor[v*3+1],nor[v*3+2])||1;return !((nor[v*3+2]/l>.28||pos[v*3+2]>hzc+.03)&&y<brow+.02);},v=>.042+(pos[v*3+1]>brow?.02:0)+(pos[v*3+1]>brow&&pos[v*3+2]<hzc?.025:0),pieces.hood,v=>.03+.44*clamp(.5+pos[v*3]*2,0,1));
   // a skirt hung from the hips: long to below the knee, or short to the seat of a jacket; it leans with the legs as they swing
   let rx0=0,z0=1e9,z1=-1e9;for(let v=0;v<V;v++){const y=pos[v*3+1],x=pos[v*3];if(slotOfV[v]!==BODY||Math.abs(y-1.0)>.05||Math.abs(x)>.32)continue;rx0=Math.max(rx0,Math.abs(x));z0=Math.min(z0,pos[v*3+2]);z1=Math.max(z1,pos[v*3+2]);}
   if(!rx0){rx0=.17;z0=-.12;z1=.11;}
   const zc=(z0+z1)/2,rz0=(z1-z0)/2+.035;rx0+=.035;
   for(const [name,yb,R,rxb,rzb] of [['long',.33,7,.31,.29],['short',.74,2,rx0+.025,rz0+.02]]){const K=22,ring=[];
    for(let j=0;j<=R;j++){const t=j/R,e=Math.pow(t,.85),y=1.06+(yb-1.06)*t,rx=rx0+(rxb-rx0)*e,rz=rz0+(rzb-rz0)*e,row=[];
     for(let k=0;k<=K;k++){const a=k/K*6.2832,x=Math.sin(a)*rx,z=zc+Math.cos(a)*rz,s=name==='long'?t*.6*Math.min(1,Math.abs(x)/(.6*rx)):0,leg=x>0?B_LL:B_LR;
      row.push(addV(x,y,z,Math.sin(a),.12,Math.cos(a),[B_ROOT,leg<0?B_ROOT:leg,0,0],[1-s,leg<0?0:s,0,0],.03+.44*k/K,clothV(y)));}ring.push(row);}
    for(let j=0;j<R;j++)for(let k=0;k<K;k++){const a=ring[j][k],b=ring[j+1][k],c=ring[j][k+1],d=ring[j+1][k+1];pieces[name].push(a,b,c,c,b,d);}}
   // hats: turned profiles [radius, height above the brow] on the head bone
   const lathe=(list,prof,K=20)=>{const ring=prof.map(([r,y])=>{const row=[];for(let k=0;k<=K;k++){const a=k/K*6.2832,s=Math.sin(a),c=Math.cos(a);row.push(addV(s*r,brow+y,hzc+c*r*hrz/hr,s,.3,c,[B_HEAD,0,0,0],[1,0,0,0],.53+.44*k/K,.5));}return row;});
    for(let j=0;j<ring.length-1;j++)for(let k=0;k<K;k++){const a=ring[j][k],b=ring[j+1][k],c=ring[j][k+1],d=ring[j+1][k+1];list.push(a,c,b,c,d,b);}};
   const r=hr;
   {const hb=new T.Vector3(),rb=new T.Vector3();bones[B_HEAD].getWorldPosition(hb);bones[B_ROOT].getWorldPosition(rb);heads[id]={x:-hb.x,y:brow-hb.y,z:hzc-hb.z,r:hr,rz:hrz,line,hip:{x:-rb.x,y:-rb.y,z:zc-rb.z,rx:rx0,rz:rz0}};}
   const HP=HATS(r);for(const h of ['fedora','bowler','top','cloche','cap'])lathe(pieces[h],HP[h]);
   {
    // the peak of the cap, at the front
    const K=8,row0=[],row1=[];for(let k=0;k<=K;k++){const a=(k/K-.5)*2.2,s=Math.sin(a),c=Math.cos(a);row0.push(addV(s*r*1.04,brow-.004,hzc+c*r*1.04*hrz/hr,0,1,0,[B_HEAD,0,0,0],[1,0,0,0],.6,.5));row1.push(addV(s*(r+.02),brow-.016,hzc+c*(r+.075)*hrz/hr,0,1,0,[B_HEAD,0,0,0],[1,0,0,0],.6,.5));}
    for(let k=0;k<K;k++)pieces.cap.push(row0[k],row1[k],row0[k+1],row0[k+1],row1[k],row1[k+1]);}
   const EX=XP.length/3,VB=V+EX;
   // ---- the bake: rest pose, one clip pose, skin every vertex (body and costume) on the CPU, half floats
   const allP=new Float32Array(VB*3),allS=new Uint16Array(VB*4),allW=new Float32Array(VB*4);allP.set(pos);allP.set(XP,V*3);allS.set(si);allS.set(XS,V*4);allW.set(sw);allW.set(XW,V*4);
   const rest=bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]),inv=body.skeleton.boneInverses,model={skeleton:body.skeleton,userData:{}};
   const female=FEMININE.has(id),clips={};let frames=0;for(const [name,len,m,f] of (opt.clips?CLIPS.filter(c=>opt.clips.includes(c[0])):CLIPS)){const c=(female?f:m).find(n=>A.has(n));clips[name]={start:frames,len,id:c,period:c?(A.clip(c).n-1)/A.clip(c).fps:1};frames+=len;}
   const W=2048,H=Math.ceil(frames*VB/W),vat=new Uint16Array(W*H*4),mats=new Float32Array(bones.length*16),tmp=new T.Matrix4(),half=T.DataUtils.toHalfFloat,ONE=half(1);
   let last=performance.now();
   for(const name of Object.keys(clips)){const c=clips[name];
    for(let f=0;f<c.len;f++){
     bones.forEach((b,i)=>{b.position.copy(rest[i][0]);b.quaternion.copy(rest[i][1]);b.scale.copy(rest[i][2]);});
     if(c.id)A.apply(T,model,[{id:c.id,t:name==='die'?f/(c.len-1)*c.period:f/c.len*c.period,weight:1,loop:name!=='die'}]);
     holder.updateMatrixWorld(true);
     for(let j=0;j<bones.length;j++){tmp.multiplyMatrices(bones[j].matrixWorld,inv[j]);mats.set(tmp.elements,j*16);}
     const o0=(c.start+f)*VB*4;
     for(let v=0;v<VB;v++){const x=allP[v*3],y=allP[v*3+1],z=allP[v*3+2];let ox=0,oy=0,oz=0;
      for(let k=0;k<4;k++){const w=allW[v*4+k];if(w<=0)continue;const e=allS[v*4+k]*16;ox+=w*(mats[e]*x+mats[e+4]*y+mats[e+8]*z+mats[e+12]);oy+=w*(mats[e+1]*x+mats[e+5]*y+mats[e+9]*z+mats[e+13]);oz+=w*(mats[e+2]*x+mats[e+6]*y+mats[e+10]*z+mats[e+14]);}
      const o=o0+v*4;vat[o]=half(ox);vat[o+1]=half(oy);vat[o+2]=half(oz);vat[o+3]=ONE;}
     if(performance.now()-last>4){await nextFrame();last=performance.now();}
    }}
   const tex=new T.DataTexture(vat,W,H,T.RGBAFormat,T.HalfFloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
   const u={uVat:{value:tex},uTime:{value:0},uN:{value:VB},uW:{value:W}};
   // ---- the body's own vertices, split where two atlas sections share one; costume vertices appended after them
   const owner=new Int16Array(V).fill(-1),extra=[],remap=new Map(),newIdx=new Uint32Array(idx.length),triSlot=new Int8Array(idx.length/3);
   for(const g of geo.groups){const slot=kindsOf.indexOf(matName(g));
    for(let k=g.start;k<g.start+g.count;k++){const v=idx[k];triSlot[(k/3)|0]=slot;if(owner[v]<0||owner[v]===slot){owner[v]=slot;newIdx[k]=v;}else{const key=v*8+slot;let n=remap.get(key);if(n===undefined){n=V+extra.length;extra.push([v,slot]);remap.set(key,n);}newIdx[k]=n;}}}
   const M=V+extra.length,MT=M+EX,P3=new Float32Array(MT*3),N3=new Float32Array(MT*3),U2=new Float32Array(MT*2),VID=new Float32Array(MT);
   const put=(n,v,slot)=>{for(let c=0;c<3;c++){P3[n*3+c]=pos[v*3+c];N3[n*3+c]=nor[v*3+c];}U2[n*2]=(Math.max(0,slot)+clamp(uv[v*2],0,1))/SL;U2[n*2+1]=uv[v*2+1];VID[n]=v;};
   for(let v=0;v<V;v++)put(v,v,owner[v]);extra.forEach(([v,slot],k)=>put(V+k,v,slot));
   for(let j=0;j<EX;j++){const n=M+j;for(let c=0;c<3;c++){P3[n*3+c]=XP[j*3+c];N3[n*3+c]=XN[j*3+c];}U2[n*2]=(CS+XU[j*2])/SL;U2[n*2+1]=XU[j*2+1];VID[n]=V+j;}
   const toOut=i=>i<V?i:M+(i-V);
   // trousers: the legs' triangles in the body texture (shoes and feet are other bones)
   const legTris=[];for(let k=0;k<idx.length;k+=3){if(triSlot[k/3]!==BODY)continue;let ok=true;for(let q=0;q<3;q++){const v=idx[k+q];if(wIn(v,LEGS)<.6||pos[v*3+1]<.16){ok=false;break;}}if(ok)legTris.push(idx[k],idx[k+1],idx[k+2]);}
   // ---- the person's textures, loaded once
   const S=opt.slot||CFG.slot,base=RB.thumb(id).replace(/thumb\.webp.*$/,''),ver=(RB.thumb(id).match(/\?v=[^&]*/)||['?v=2'])[0];
   const imgs=await Promise.all(kindsOf.map(k=>loadImage(base+k+'.webp'+ver).catch(()=>{console.warn('Nu Apple: '+id+' '+k+' texture unavailable');return null;})));
   geo.dispose();body.skeleton.dispose();
   const outfits=(WARDROBE[id]||['overcoat','cloak']).slice(0,opt.outfits||CFG.outfits),out=[];
   const seed=[...id].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7);
   outfits.forEach((name,oi)=>{const O=OUTFITS[name],coat=O.coat[Math.abs(seed+oi*5)%O.coat.length],hatC=O.hatC?O.hatC[Math.abs(seed+oi*3)%O.hatC.length]:coat;
    const cv=document.createElement('canvas');cv.width=S*SL;cv.height=S;const cx=cv.getContext('2d');
    imgs.forEach((im,i)=>{if(im)cx.drawImage(im,i*S,0,S,S);else{cx.fillStyle='#777';cx.fillRect(i*S,0,S,S);}});
    // trousers over bare legs or shorts: the cloth colour, with the old folds multiplied through
    if(BODY>=0&&legTris.length){cx.save();cx.beginPath();const bx=BODY*S;for(let k=0;k<legTris.length;k+=3){for(let q=0;q<3;q++){const v=legTris[k+q],x=bx+clamp(uv[v*2],0,1)*S,y=(1-uv[v*2+1])*S;q?cx.lineTo(x,y):cx.moveTo(x,y);}cx.closePath();}
     cx.clip();cx.fillStyle=O.legs;cx.fillRect(bx,0,S,S);if(imgs[BODY]){cx.globalAlpha=.42;cx.globalCompositeOperation='multiply';cx.drawImage(imgs[BODY],bx,0,S,S);}cx.restore();
     cx.save();cx.strokeStyle=O.legs;cx.lineWidth=2;cx.globalAlpha=.8;cx.beginPath();for(let k=0;k<legTris.length;k+=3){for(let q=0;q<3;q++){const v=legTris[k+q],x=bx+clamp(uv[v*2],0,1)*S,y=(1-uv[v*2+1])*S;q?cx.lineTo(x,y):cx.moveTo(x,y);}cx.closePath();}cx.stroke();cx.restore();}
    // the cloth: coat on the left of the last slot, hat on the right; lighter at the shoulders, a faint weave
    const fabric=(x0,w,col)=>{const c=new T.Color(col),g=cx.createLinearGradient(0,0,0,S),hex=k=>'#'+c.clone().multiplyScalar(k).getHexString();g.addColorStop(0,hex(1.25));g.addColorStop(.55,hex(1));g.addColorStop(1,hex(.72));cx.fillStyle=g;cx.fillRect(x0,0,w,S);
     for(let i=0;i<S*2;i++){cx.fillStyle=Math.random()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.06)';cx.fillRect(x0+Math.random()*w,Math.random()*S,1+Math.random()*2,4+Math.random()*14);}};
    fabric(CS*S,S/2,coat);fabric(CS*S+S/2,S/2,hatC);
    const atlas=new T.CanvasTexture(cv);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;
    // the triangles this outfit wears
    const tri=[];for(let k=0;k<newIdx.length;k+=3){if(triSlot[k/3]===OPAC&&(O.hood||O.hat&&pos[idx[k]*3+1]+pos[idx[k+1]*3+1]+pos[idx[k+2]*3+1]>line*3))continue;tri.push(newIdx[k],newIdx[k+1],newIdx[k+2]);}
    const wear=['shell',O.len,O.hood?'hood':O.hat].filter(Boolean);for(const w of wear)for(const i of pieces[w])tri.push(toOut(i));
    const g2=new T.BufferGeometry();g2.setAttribute('position',new T.BufferAttribute(P3,3));g2.setAttribute('normal',new T.BufferAttribute(N3,3));g2.setAttribute('uv',new T.BufferAttribute(U2,2));g2.setAttribute('aVid',new T.BufferAttribute(VID,1));g2.setIndex(new T.BufferAttribute(new Uint32Array(tri),1));
    g2.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.2);
    const mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.45,side:T.DoubleSide});mat.onBeforeCompile=sh=>vatShader(sh,u);mat.customProgramCacheKey=()=>'nu-apple-crowd';
    const aAnim=new T.InstancedBufferAttribute(new Float32Array(count*4),4),aPrev=new T.InstancedBufferAttribute(new Float32Array(count*4).fill(1),4),aFade=new T.InstancedBufferAttribute(new Float32Array(count*2).fill(1),2),aLight=new T.InstancedBufferAttribute(new Float32Array(count*3).fill(.4),3),aHide=new T.InstancedBufferAttribute(new Float32Array(count),1),aKey=new T.InstancedBufferAttribute(new Float32Array(count*3),3),aKeyDir=new T.InstancedBufferAttribute(new Float32Array(count*3),3);aKey.setUsage(T.DynamicDrawUsage);aKeyDir.setUsage(T.DynamicDrawUsage);aAnim.setUsage(T.DynamicDrawUsage);aPrev.setUsage(T.DynamicDrawUsage);aFade.setUsage(T.DynamicDrawUsage);aLight.setUsage(T.DynamicDrawUsage);aHide.setUsage(T.DynamicDrawUsage);
    g2.setAttribute('aAnim',aAnim);g2.setAttribute('aPrev',aPrev);g2.setAttribute('aFade',aFade);g2.setAttribute('aLight',aLight);g2.setAttribute('aHide',aHide);g2.setAttribute('aKey',aKey);g2.setAttribute('aKeyDir',aKeyDir);
    const mesh=new T.InstancedMesh(g2,mat,count);mesh.name='Nu Apple people: '+id+' in a '+name;mesh.count=0;noHit(mesh);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);
    // what a near body needs to wear the same (city-life.js, character-rocketbox.js look nuCoat)
    const look={id,outfit:name,female,coat,hatC,legs:O.legs,long:O.len==='long',hat:O.hood?null:O.hat||null,hood:!!O.hood};
    out.push({id:id+':'+name,outfit:name,female,look,mesh,aAnim,aPrev,aFade,aLight,aHide,aKey,aKeyDir,u,clips,frames,vertices:MT,list:[]});});
   return out;
  }

  if(bakeOnly)return {bake:bakePerson,group,kinds,heads,CFG};

  // ------------------------------------------------------------------ shared textures
  function radial(stops){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(([o,col])=>r.addColorStop(o,col));g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);return t;}
  const glowTex=radial([[0,'rgba(255,255,255,1)'],[.35,'rgba(255,255,255,.45)'],[1,'rgba(255,255,255,0)']]);
  // Ground light: shop pools, gateway pool, headlight beams and tail glows, one additive instanced quad.
  const GLOWS=CFG.shops+4+CFG.cars*3;
  const glowGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const glowMesh=new T.InstancedMesh(glowGeo,new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,fog:true}),GLOWS);
  glowMesh.name='Nu Apple light pools';noHit(glowMesh);glowMesh.count=0;glowMesh.renderOrder=2;glowMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(glowMesh);
  glowMesh.setColorAt(0,new T.Color(0,0,0));
  const staticGlows=[];// [x,z,sx,sz,yaw,color]
  // Blob shadows under people and cars (the people cast no real shadows).
  const blobTex=root.GardenCharacterDetails?.blobTexture?.(T)||radial([[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]);
  const blobMesh=new T.InstancedMesh(glowGeo,new T.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}),CFG.peds+CFG.cars);
  blobMesh.name='Nu Apple blob shadows';noHit(blobMesh);blobMesh.count=0;blobMesh.renderOrder=1;blobMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(blobMesh);

  // ------------------------------------------------------------------ signs: the NU APPLE gateway and the hotel's roof sign
  function signTexture(){
   const c=document.createElement('canvas');c.width=2048;c.height=512;const g=c.getContext('2d');
   g.fillStyle='#07090c';g.fillRect(0,0,2048,512);g.strokeStyle='#2a2f36';g.lineWidth=18;g.strokeRect(9,9,2030,494);
   // marquee bulbs round the edge
   for(let x=40;x<2020;x+=56)for(const y of [34,478]){g.fillStyle='#ffd27a';g.beginPath();g.arc(x,y,11,0,6.283);g.fill();}
   for(let y=90;y<440;y+=56)for(const x of [34,2014]){g.fillStyle='#ffd27a';g.beginPath();g.arc(x,y,11,0,6.283);g.fill();}
   // the apple
   const ax=300,ay=262;g.save();g.shadowColor='#ff3048';g.shadowBlur=60;g.fillStyle='#ff2b45';g.beginPath();g.moveTo(ax,ay-95);g.bezierCurveTo(ax+70,ay-150,ax+170,ay-70,ax+140,ay+30);g.bezierCurveTo(ax+120,ay+120,ax+50,ay+150,ax,ay+115);g.bezierCurveTo(ax-50,ay+150,ax-120,ay+120,ax-140,ay+30);g.bezierCurveTo(ax-170,ay-70,ax-70,ay-150,ax,ay-95);g.fill();
   g.fillStyle='#5dff8a';g.shadowColor='#5dff8a';g.beginPath();g.ellipse(ax+38,ay-140,44,18,-.6,0,6.283);g.fill();g.restore();
   g.save();g.font='900 250px "Arial Black", Impact, sans-serif';g.textBaseline='middle';g.textAlign='left';
   g.shadowColor='#ffb347';g.shadowBlur=70;g.fillStyle='#ffe2a6';g.fillText('NU APPLE',500,232,1480);g.shadowBlur=20;g.fillStyle='#fff6e0';g.fillText('NU APPLE',500,232,1480);g.restore();
   g.save();g.font='600 64px Georgia, serif';g.textAlign='left';g.textBaseline='middle';g.shadowColor='#ff8a5c';g.shadowBlur=24;g.fillStyle='#ffc9a0';g.fillText('WHERE THE FAIR NEVER ENDED',510,412,1460);g.restore();
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  const signMat=new T.MeshBasicMaterial({map:signTexture(),toneMapped:false,color:new T.Color(1.6,1.45,1.3),side:T.DoubleSide});
  const frameParts=[],signParts=[];
  const boxGeo=(w,h,d,x,y,z,col)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);const c=new T.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g;};
  function merge(list){let nv=0,ni=0;for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
   const out=new T.BufferGeometry(),names=Object.keys(list[0].attributes),arrays={};for(const n of names)arrays[n]=new Float32Array(nv*list[0].attributes[n].itemSize);const index=new Uint32Array(ni);let ov=0,oi=0;
   for(const g of list){const n=g.attributes.position.count;for(const k of names)arrays[k].set(g.attributes[k].array,ov*g.attributes[k].itemSize);if(g.index){for(let i=0;i<g.index.count;i++)index[oi+i]=g.index.array[i]+ov;oi+=g.index.count;}else{for(let i=0;i<n;i++)index[oi+i]=ov+i;oi+=n;}ov+=n;}
   for(const k of names)out.setAttribute(k,new T.BufferAttribute(arrays[k],list[0].attributes[k].itemSize));out.setIndex(new T.BufferAttribute(index,1));out.computeBoundingSphere();return out;}
  const gate={x:11.7,z:-36,half:4};
  function placeSigns(){
   // The gateway: the first spot along the road in where both posts stand clear of props and walls.
   const R=layout.spawn?.[0]??11.7;let found=null;
   for(let z=-34;z>=-44&&!found;z-=.5)for(let half=3.2;half<=6.5&&!found;half+=.3){const ok=[-1,1].every(s=>{for(const [dx,dz] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){P.x=R+s*half+dx;P.z=z+dz;if(district.blocks(P)||covers(P.x,P.z))return false;}return true;});if(ok)found={x:R,z,half};}
   if(found)Object.assign(gate,found);
   const {x,z,half}=gate,y0=ground(x,z),top=7.2;
   for(const s of [-1,1]){frameParts.push(boxGeo(.7,top,.7,x+s*half,y0+top/2,z,0x1b1e22),boxGeo(.95,.4,.95,x+s*half,y0+.2,z,0x2a2d31),boxGeo(.85,.3,.85,x+s*half,y0+top+.15,z,0x2a2d31));
    district.walls.push([x+s*half,z,.8,.8,top]);}
   const signW=half*2-.75;frameParts.push(boxGeo(half*2+.7,.35,.6,x,y0+top+.45,z,0x22262b),boxGeo(signW,.25,.5,x,y0+top-2.95,z,0x22262b));
   const face=new T.PlaneGeometry(signW,2.8);face.translate(x,y0+top-1.4+.05,z+.26);
   // the side seen walking in faces north (+z); the back faces the district
   const b2=new T.PlaneGeometry(signW,2.8);b2.rotateY(Math.PI);b2.translate(x,y0+top-1.4+.05,z-.26);signParts.push(face,b2);
   frameParts.push(boxGeo(signW,2.9,.4,x,y0+top-1.4+.05,z,0x0b0d10));
   staticGlows.push([x,z+3,signW*1.3,7,0,new T.Color(1,.62,.32)],[x,z-3,signW*1.3,7,0,new T.Color(1,.62,.32)]);
   // Hollywood-style on the hotel's roof, seen across the district.
   const H=layout.landmarks.find(s=>s.id==='hotel');
   if(H){const sx=H.x,sz=H.z,sy=17.5,w=13;for(const s of [-1,1]){frameParts.push(boxGeo(.25,7,.25,sx+s*w*.38,sy-2,sz+.6,0x30343a),boxGeo(.25,7,.25,sx+s*w*.38,sy-2,sz-.6,0x30343a));}
    frameParts.push(boxGeo(w+.3,.3,.3,sx,sy-1.6,sz,0x30343a));
    const f=new T.PlaneGeometry(w,w/4);f.translate(sx,sy+1.2,sz+.08);const f2=new T.PlaneGeometry(w,w/4);f2.rotateY(Math.PI);f2.translate(sx,sy+1.2,sz-.08);signParts.push(f,f2);frameParts.push(boxGeo(w,w/4+.1,.12,sx,sy+1.2,sz,0x0b0d10));}
   const sg=merge(signParts.map(g=>{g.deleteAttribute('normal');return g;}));const signMesh=new T.Mesh(sg,signMat);signMesh.name='NU APPLE signs';noHit(signMesh);group.add(signMesh);
   const fg=merge(frameParts.map(g=>{g.deleteAttribute('normal');return g;}));const frameMesh=new T.Mesh(fg,new T.MeshBasicMaterial({vertexColors:true}));frameMesh.name='NU APPLE sign frames';noHit(frameMesh);group.add(frameMesh);
  }

  // ------------------------------------------------------------------ shop fronts
  // Nu Apple's trades: the band over the window, and the one word on the neon blade that juts from the wall over the door.
  const SHOPS=[['APPLE PAWN','#ffcf7a','#3a1d0b','PAWN'],['NOODLE BAR','#ff7b5c','#2a0d08','NOODLE'],['RECORDS','#7bd8ff','#0b1d2a','RECORDS'],['PENNY ARCADE','#e47bff','#1d0b2a','ARCADE'],['BARBER','#ff5e7a','#2a0b12','BARBER'],['MADAME FORTUNE','#ffd35c','#2a1a08','FORTUNE'],['ALL-NITE DINER','#9dffb0','#0b2a14','DINER'],['TAILOR & SON','#ffe9b8','#2a2010','TAILOR'],['BTR SUPPLY','#ffffff','#111111','BTR'],['THE BIJOU','#ffe066','#1e1a08','BIJOU'],['OLD BOOKS','#ffc58a','#2a1608','BOOKS'],['LAST CALL','#a6e6ff','#0b202a','BAR'],['FLOWERS','#ff9ad1','#2a0b1d','FLOWERS'],['PHARMACY','#7dff9a','#082a10','DRUGS'],['CAFE 1893','#ffb877','#2a1608','CAFE'],['TATTOO','#ff6b6b','#2a0808','TATTOO'],
   // the trades that open as the city finds new things (nu-apple-society.js BIZ 16-23), then the boarded front of a shop that closed
   ['NEON WORKS','#ff3df0','#2a0826','NEON'],['TRAM STOP CAFE','#ffd08a','#2a1a08','TRAM'],['RADIO REPAIR','#8affe0','#08261f','RADIO'],['JUKE JOINT','#ff9f3d','#2a1404','JUKE'],['MOTOR CO','#c8d8ff','#0e1426','MOTORS'],['SHARP SUITS','#f5f5f5','#18181c','SUITS'],['TV SALON','#7fa8ff','#0b1230','TV'],['PHOTO BOOTH','#fff27a','#26220a','PHOTO'],
   // and the later ones (BIZ 24-32)
   ['ESPRESSO','#ffb36b','#2a1606','ESPRESSO'],['LAUNDROMAT','#9fe8ff','#081f2a','WASH'],['TRANSISTORS','#b6ff6b','#14260a','RADIOS'],['HI-FI','#ff6bd0','#2a0a22','HI-FI'],['COMPUTING','#6bffb6','#0a2618','COMPUTE'],['VIDEO GAMES','#ff4d6b','#2a0a10','GAMES'],['SYNTH CLUB','#c46bff','#1a0a2a','SYNTH'],['PHONES','#6bc4ff','#0a1a2a','PHONES'],['NET CAFE','#ffe66b','#2a240a','NET'],
   ['CLOSED','#6b6258','#1a1714','SHUT']];
  const SHUT=SHOPS.length-1,SC=6,BC=13,BR=3;// shop atlas 6x6 cells, blade atlas 13x3 cells
  function bladeAtlas(){
   const c=document.createElement('canvas');c.width=BC*128;c.height=BR*384;const g=c.getContext('2d');
   SHOPS.forEach(([,neon,bg,word],j)=>{const x0=(j%BC)*128;g.save();g.translate(0,((j/BC)|0)*384);g.fillStyle=bg;g.fillRect(x0,0,128,384);g.fillStyle='#0b0c0e';g.fillRect(x0+6,6,116,372);
    g.save();g.strokeStyle=neon;g.lineWidth=5;g.shadowColor=neon;g.shadowBlur=14;g.strokeRect(x0+12,12,104,360);g.restore();
    const L=[...word],fs=Math.min(64,330/L.length);g.save();g.font=`900 ${fs}px "Arial Black", Impact, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.shadowColor=neon;g.shadowBlur=22;g.fillStyle=neon;
    L.forEach((ch,k)=>g.fillText(ch,x0+64,192+(k-(L.length-1)/2)*fs*1.02));g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.75)';L.forEach((ch,k)=>g.fillText(ch,x0+64,192+(k-(L.length-1)/2)*fs*1.02));g.restore();g.restore();});
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  // Half a blade sign (its twin is turned about): the face, half its depth, with the neon tube run round the edge, and two iron
  // arms to the shop front. aCell.z says which way the wall is, and the arms on the other side fold away in the shader.
  function bladeGeometry(){
   const P=[],U=[],I=[],D=.07,quad=(v,u)=>{const n=P.length/3;P.push(...v.flat());U.push(...u.flat());I.push(n,n+1,n+2,n,n+2,n+3);};
   const w=.31,a=2.85,b=4.65,E=.05,N=12/128,F=8/128;
   quad([[-w,a,D],[w,a,D],[w,b,D],[-w,b,D]],[[0,0],[1,0],[1,1],[0,1]]);
   for(const [p,q] of [[[w,a],[w,b]],[[w,b],[-w,b]],[[-w,b],[-w,a]],[[-w,a],[w,a]]])quad([[...p,D],[...p,0],[...q,0],[...q,D]],[[E,.5],[N,.5],[N,.5],[E,.5]]);
   for(const y of [3,3.32])for(const s of [-1,1]){const x0=s<0?-.52:w,x1=s<0?-w:.52,r=.022,c=[[F,.03],[F,.03],[F,.03],[F,.03]];
    quad([[x0,y-r,r],[x1,y-r,r],[x1,y+r,r],[x0,y+r,r]],c);quad([[x0,y+r,r],[x1,y+r,r],[x1,y+r,0],[x0,y+r,0]],c);quad([[x0,y-r,0],[x1,y-r,0],[x1,y-r,r],[x0,y-r,r]],c);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;
  }
  let shopMesh=null,bladeMesh=null,bladeMat=null;const shops=[];
  function placeShops(){
   if(!window.nuAppleShopArt)return;// the pictures and the glass shader: nu-apple-shops.js
   const climbs=district.climbs||[],spots=[];
   for(const s of layout.landmarks){if(s.id==='gardens')continue;
    for(const side of [-1,1]){const fx=s.x+side*(s.w/2+.25+.04),out=fx+side*2.6;
     for(let z=s.z-s.d/2+2.6;z<=s.z+s.d/2-2.6;z+=4.2){if(clearAt(out,z)<1||clearAt(out,z-1.4)<.6||clearAt(out,z+1.4)<.6)continue;if(climbs.some(c=>Math.abs(c.x-fx)<3.2&&Math.abs(c.z-z)<2.6))continue;if(window.nuAppleWallOut(s.id,side,z-s.z)===null)continue;spots.push({s,x:fx,z,yaw:side>0?Math.PI/2:-Math.PI/2,side});}}}
   // a few per street side, not every bay
   spots.sort(()=>Math.random()-.5);const per=new Map();
   for(const sp of spots){const k=sp.s.id+sp.side;if((per.get(k)||0)>=2||shops.length>=CFG.shops)continue;if(shops.some(o=>o.s===sp.s&&o.side===sp.side&&Math.abs(o.z-sp.z)<4))continue;per.set(k,(per.get(k)||0)+1);shops.push(sp);}
   if(!shops.length)return;
   // spare bays, kept empty, for when the shared city keeps more shops than this screen found room for
   while(shops.length<CFG.shops)shops.push({none:true,s:{id:''},x:0,z:0,yaw:0,side:1});
   const zero=new T.Matrix4().makeScale(0,0,0);
   const art=window.nuAppleShopArt(T,SHOPS,{cols:SC,cell:mobile?256:384,shut:SHUT}),geo=art.geometry();
   const cell=new T.InstancedBufferAttribute(new Float32Array(shops.length*2),2);geo.setAttribute('aCell',cell);
   const mat=art.material();
   shopMesh=new T.InstancedMesh(geo,mat,shops.length);shopMesh.name='Nu Apple shop fronts';noHit(shopMesh);
   const m=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0);
   shops.forEach((sp,i)=>{const k=i%16;cell.setXY(i,k%SC,SC-1-((k/SC)|0));sp.y=ground(sp.x,sp.z);q.setFromAxisAngle(up,sp.yaw);builtOut(sp);m.compose(new T.Vector3(sp.x+sp.side*sp.out,sp.y,sp.z),q,new T.Vector3(1,1,sp.out+.12));shopMesh.setMatrixAt(i,m);sp.matrix=sp.none?zero.clone():m.clone();if(sp.none)shopMesh.setMatrixAt(i,zero);
    // the window's light on the pavement
    staticGlows.push([sp.x+sp.side*(1.6+sp.out),sp.z,3.4,4.2,0,new T.Color(SHOPS[k][1]).lerp(new T.Color(1,.7,.4),.6).multiplyScalar(1.8),!!sp.none]);sp.glow=staticGlows.length-1;});
   group.add(shopMesh);
   // the blades: two back-to-back faces each, one draw for all of them
   const bg=bladeGeometry(),bc=new T.InstancedBufferAttribute(new Float32Array(shops.length*6),3);bg.setAttribute('aCell',bc);
   const bm=bladeMat=new T.MeshBasicMaterial({map:bladeAtlas(),color:new T.Color(1.35,1.3,1.25),toneMapped:false});
   bm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aCell;').replace('#include <begin_vertex>','#include <begin_vertex>\n if(transformed.x*aCell.z<-.311)transformed.x=-.31*sign(aCell.z);').replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=vec2((vMapUv.x+aCell.x)/'+BC.toFixed(1)+',(vMapUv.y+aCell.y)/'+BR.toFixed(1)+');');};bm.customProgramCacheKey=()=>'nu-apple-blade-2';
   bladeMesh=new T.InstancedMesh(bg,bm,shops.length*2);bladeMesh.name='Nu Apple shop blades';noHit(bladeMesh);
   shops.forEach((sp,i)=>{const k=i%16;sp.blade=[];for(const f of [0,1]){bc.setXYZ(i*2+f,k%BC,BR-1-((k/BC)|0),(f?1:-1)*sp.side);q.setFromAxisAngle(up,f*Math.PI);m.compose(new T.Vector3(sp.x+sp.side*(.5+sp.out),sp.y,sp.z+1.45),q,one);const b=sp.none?zero:m;bladeMesh.setMatrixAt(i*2+f,b);sp.blade.push(b.clone());}});
   group.add(bladeMesh);shopWalls();
  }
  // A front stands clear of the buttresses and bay windows behind it (nuAppleWallOut); no room for one: sp.none.
  function builtOut(sp){const o=sp.none?0:window.nuAppleWallOut(sp.s.id,sp.side,sp.z-sp.s.z);if(o===null)sp.none=true;sp.out=o||0;}
  // One built out by more than a hand is something you walk round, not into.
  let myWalls=[];
  function shopWalls(){
   const W=district.walls;if(!W)return;const old=new Set(myWalls),had=myWalls.length;for(let i=W.length-1;had&&i>=0;i--)if(old.has(W[i]))W.splice(i,1);myWalls=[];
   for(const sp of shops)if(!sp.none&&sp.out>.15&&!hiddenSites.has(sp.s.id)){const w=[sp.x+sp.side*sp.out/2,sp.z,sp.out,3.4,sp.y+3.4];w.extra=true;myWalls.push(w);W.push(w);}
   if(had||myWalls.length)W.revision=(W.revision||0)+1;
  }
  let hiddenSites=new Set(),siteCheck=0;
  // The shared city (nu-apple-residents.js): its shops take the bays, by name, open or boarded up, and the neon follows the age.
  let citySig='',cityCheck=0;
  function followCity(t){
   if(t<cityCheck||!shopMesh)return;cityCheck=t+2;
   const f=window.nuAppleResidents?.ready?.()&&window.nuAppleResidents.city?.();if(!f?.shops?.length)return;
   const neon=f.finds?.includes('neon'),sig=f.era+'|'+neon+'|'+f.shops.map(s=>[s.x,s.z,s.biz,s.open?1:0,s.fitting?1:0].join()).join(';');if(sig===citySig)return;citySig=sig;
   // the open ones first, so a phone's fewer bays show the living street
   const list=f.shops.map((s,i)=>({...s,i})).sort((a,b)=>(b.open-a.open)||(a.i-b.i)).slice(0,shops.length);
   const m=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),zero=new T.Matrix4().makeScale(0,0,0);
   const cell=shopMesh.geometry.attributes.aCell,bc=bladeMesh.geometry.attributes.aCell;
   shops.forEach((sp,i)=>{const s=list[i];
    if(!s){sp.matrix=zero.clone();sp.blade=[zero.clone(),zero.clone()];staticGlows[sp.glow][6]=true;sp.none=true;return;}
    sp.none=false;sp.s=layout.landmarks.find(l=>l.id===s.lm)||sp.s;sp.x=s.x;sp.z=s.z;sp.yaw=s.yaw;sp.side=s.side;sp.y=ground(s.x,s.z);sp.biz=s.biz;sp.open=s.open;builtOut(sp);
    if(sp.none){sp.matrix=zero.clone();sp.blade=[zero.clone(),zero.clone()];staticGlows[sp.glow][6]=true;return;}
    const k=sp.k=s.open||s.fitting?Math.min(s.biz,SHUT-1):SHUT;cell.setXY(i,k%SC,SC-1-((k/SC)|0));
    q.setFromAxisAngle(up,s.yaw);m.compose(new T.Vector3(s.x+s.side*sp.out,sp.y,s.z),q,new T.Vector3(1,1,sp.out+.12));sp.matrix=m.clone();
    // gaslight: only every other shop has a blade yet; once neon is found every open shop has one
    const blade=s.open&&(neon||i%2===0);sp.blade=[];
    for(const fc of [0,1]){bc.setXYZ(i*2+fc,k%BC,BR-1-((k/BC)|0),(fc?1:-1)*s.side);q.setFromAxisAngle(up,fc*Math.PI);m.compose(new T.Vector3(s.x+s.side*(.5+sp.out),sp.y,s.z+1.45),q,one);sp.blade.push(blade?m.clone():zero.clone());}
    const g=staticGlows[sp.glow];g[0]=s.x+s.side*(1.6+sp.out);g[1]=s.z;g[7]=undefined;g[6]=false;
    g[5]=s.open?new T.Color(SHOPS[k][1]).lerp(new T.Color(1,.7,.4),.6-Math.min(4,f.era)*.08).multiplyScalar(1.5+Math.min(4,f.era)*.17):new T.Color(.12,.1,.08);});
   cell.needsUpdate=true;bc.needsUpdate=true;
   if(bladeMat)bladeMat.color.setRGB(1.35,1.3,1.25).multiplyScalar(.8+Math.min(4,f.era)*.12);
   shops.forEach((sp,i)=>{const off=sp.none||hiddenSites.has(sp.s.id);shopMesh.setMatrixAt(i,off?zero:sp.matrix);for(const fc of [0,1])bladeMesh.setMatrixAt(i*2+fc,off?zero:sp.blade[fc]);if(off)staticGlows[sp.glow][6]=true;});
   shopMesh.instanceMatrix.needsUpdate=true;bladeMesh.instanceMatrix.needsUpdate=true;shopWalls();
  }
  function followRuins(t){
   if(t<siteCheck||!shopMesh||!district.breaker?.inspect)return;siteCheck=t+2;
   let sites=[];try{sites=district.breaker.inspect().sites||[];}catch{}
   const down=new Set(sites.filter(s=>(s.gone||0)>0).map(s=>s.id));if(down.size===hiddenSites.size&&[...down].every(id=>hiddenSites.has(id)))return;hiddenSites=down;
   const zero=new T.Matrix4().makeScale(0,0,0);shops.forEach((sp,i)=>{const off=down.has(sp.s.id)||sp.none;shopMesh.setMatrixAt(i,off?zero:sp.matrix);if(bladeMesh)for(const f of [0,1])bladeMesh.setMatrixAt(i*2+f,off?zero:sp.blade[f]);staticGlows[sp.glow][6]=off;});shopMesh.instanceMatrix.needsUpdate=true;if(bladeMesh)bladeMesh.instanceMatrix.needsUpdate=true;shopWalls();
  }

  // ------------------------------------------------------------------ cars
  let carMesh=null,carLen=4.8;const cars=[];
  const PAINT=[0x1c1e21,0xc9a227,0x4a1a1d,0xcfc6b0,0x1f3328,0xc9a227,0x262c3d,0x4a4c50];// two taxis among them
  async function buildCars(){
   const gltf=await root.showroomAssets.model('/assets/cowninja/props/pickup.glb');const sc=gltf.scene;sc.updateMatrixWorld(true);
   const list=[];const lights={head:new T.Vector3(),headN:0};
   sc.traverse(o=>{if(!o.isMesh)return;const mats=[].concat(o.material);const g0=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g0.applyMatrix4(o.matrixWorld);
    const groups=g0.groups.length?g0.groups:[{start:0,count:g0.attributes.position.count,materialIndex:0}];
    for(const gr of groups){const m=mats[gr.materialIndex]||mats[0],name=m.name||'',n=gr.count,p=new Float32Array(n*3),c=new Float32Array(n*3),paint=new Float32Array(n),glow=new Float32Array(n);
     p.set(g0.attributes.position.array.subarray(gr.start*3,(gr.start+n)*3));const col=m.color||new T.Color(1,1,1),isPaint=/dark-green/.test(name),gl=/headlights/.test(name)?1:/rear-lights/.test(name)?2:0;
     for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b;paint[i]=isPaint?1:0;glow[i]=gl;if(gl===1){lights.head.x+=p[i*3];lights.head.y+=p[i*3+1];lights.head.z+=p[i*3+2];lights.headN++;}}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aPaint',new T.BufferAttribute(paint,1));g.setAttribute('aGlow',new T.BufferAttribute(glow,1));list.push(g);}});
   let geo=merge(list);geo.computeBoundingBox();const bb=geo.boundingBox,size=bb.getSize(new T.Vector3()),ctr=bb.getCenter(new T.Vector3());
   // Front along +z, wheels on y = 0, about 4.8 m long.
   const alongX=size.x>size.z,head=lights.headN?lights.head.divideScalar(lights.headN):ctr.clone();
   geo.translate(-ctr.x,-bb.min.y,-ctr.z);
   if(alongX)geo.rotateY((head.x>ctr.x)?Math.PI/2:-Math.PI/2);else if(head.z<ctr.z)geo.rotateY(Math.PI);
   const k=4.8/Math.max(size.x,size.z);geo.scale(k,k,k);geo.computeBoundingBox();carLen=geo.boundingBox.max.z-geo.boundingBox.min.z;
   // a taxi's roof sign over the cab (shown only on yellow cars, in the shader)
   {const P=geo.attributes.position.array,top=geo.boundingBox.max.y;let zs=0,n=0;for(let i=0;i<P.length;i+=3)if(P[i+1]>top-.06){zs+=P[i+2];n++;}const zc=n?zs/n:0;
    const b=new T.BoxGeometry(.6,.17,.24).toNonIndexed();b.translate(0,top+.085,zc);const nb=b.attributes.position.count,arr=v=>new T.BufferAttribute(new Float32Array(nb).fill(v),1);
    b.setAttribute('color',new T.BufferAttribute(new Float32Array(nb*3).fill(1),3));b.setAttribute('aPaint',arr(0));b.setAttribute('aGlow',arr(3));b.deleteAttribute('normal');b.deleteAttribute('uv');
    const names=Object.keys(geo.attributes);for(const a of Object.keys(b.attributes))if(!names.includes(a))b.deleteAttribute(a);geo=merge([geo,b]);geo.computeBoundingBox();}geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);
   const aLight=new T.InstancedBufferAttribute(new Float32Array(CFG.cars*4).fill(.4),4);aLight.setUsage(T.DynamicDrawUsage);geo.setAttribute('aLight',aLight);
   const mat=new T.MeshBasicMaterial({vertexColors:true});
   mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aPaint;attribute float aGlow;attribute vec4 aLight;varying float vPaint;varying float vGlow;varying vec4 vLit;varying float vShadeC;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\n #ifdef USE_INSTANCING_COLOR\n if(aGlow>2.5&&!(instanceColor.r>.35&&instanceColor.b<.1))transformed=vec3(0.);\n #endif\n vPaint=aPaint;vGlow=aGlow;vLit=aLight;vShadeC=.6+.4*max(0.,dot(normalize(mat3(instanceMatrix)*normal),vec3(.3,.85,.4)));');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vPaint;varying float vGlow;varying vec4 vLit;varying float vShadeC;')
     .replace('#include <color_fragment>',`#include <color_fragment>
 if(vGlow>2.5)diffuseColor.rgb=vec3(1.7,1.35,.5);else if(vGlow>1.5)diffuseColor.rgb=vec3(1.,.06,.04)*(1.2+vLit.w*2.5);else if(vGlow>.5)diffuseColor.rgb=vec3(1.6,1.45,1.15);else diffuseColor.rgb*=vLit.rgb*vShadeC;`);
   };mat.customProgramCacheKey=()=>'nu-apple-car';
   // vColor already carries instanceColor (paint) times the vertex colour; keep the paint on the body only.
   const colors=new Float32Array(geo.attributes.color.array.length);colors.set(geo.attributes.color.array);
   for(let i=0;i<geo.attributes.aPaint.count;i++)if(geo.attributes.aPaint.array[i]>.5){colors[i*3]=colors[i*3+1]=colors[i*3+2]=1;}
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   carMesh=new T.InstancedMesh(geo,mat,CFG.cars);carMesh.name='Nu Apple cars';noHit(carMesh);carMesh.count=0;carMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   // Non-paint parts must not take the paint: their instanceColor multiply is undone per vertex (aPaint 0 -> white tint).
   mat.onBeforeCompile=(base=>sh=>{base(sh);sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n #ifdef USE_INSTANCING_COLOR\n vColor.rgb=mix(color.rgb,color.rgb*instanceColor.rgb,aPaint);\n #endif');})(mat.onBeforeCompile);
   for(let i=0;i<CFG.cars;i++)carMesh.setColorAt(i,new T.Color(PAINT[i%PAINT.length]));
   carMesh.carLight=aLight;group.add(carMesh);
  }
  function spawnCar(c,far){const sp=anySpot(2.2,far?{x:camera.position.x,z:camera.position.z,r:45}:null)||anySpot(2.2);if(!sp)return false;c.x=sp[0];c.z=sp[1];c.yaw=Math.random()*6.283;c.speed=0;c.path=null;c.pi=0;c.wait=rand(0,2);c.stuck=0;c.panic=0;c.brake=0;c.light=[.4,.4,.4];c.lightT=0;c.cruise=rand(6,8.5);c.y=ground(c.x,c.z);return true;}

  // ------------------------------------------------------------------ agents
  const peds=[];let built=false,t0=performance.now(),now=0;
  function spawnPed(p){const sp=anySpot(1)||[layout.spawn[0],layout.spawn[1]-6];p.x=sp[0];p.z=sp[1];p.yaw=Math.random()*6.283;p.vx=p.vz=0;p.state='idle';p.wait=rand(0,4);p.path=null;p.pi=0;p.panic=0;p.anim=null;p.light=[.35,.35,.35];p.key=[0,0,0];p.keyDir=[0,1,0];p.lightT=Math.random();p.y=ground(p.x,p.z);p.yAt=0;p.acc=0;p.scale=rand(.93,1.07);p.walk=rand(1.05,1.5);p.noticeAt=rand(0,3);p.wary=0;p.idleAnim='idle';p.sink=0;p.partner=null;p.deadAt=0;p.seed=Math.random()*2**31|0;}
  async function build(){
   if(!root.GardenCharacterRocketbox||!root.GardenAnim)throw Error('people unavailable');
   // every kind can draw the whole crowd: a resident takes the kind their look calls for (lookFor), whoever else wears it
   const per=Math.ceil(CFG.peds/(CFG.people.length*CFG.outfits));
   for(const id of CFG.people){try{kinds.push(...await bakePerson(id,CFG.peds));}catch(e){console.warn('Nu Apple: person '+id+' unavailable',e);}}
   for(let i=0;i<CFG.peds&&kinds.length;i++){const k=kinds[i%kinds.length];if(k.list.length>=per)continue;const p={kind:k,voice:k.female?'f':'m'};spawnPed(p);k.list.push(p);peds.push(p);}
   if(carsOn())try{await buildCars();for(let i=0;i<CFG.cars;i++){const c={i};if(spawnCar(c,false))cars.push(c);}}catch(e){console.warn('Nu Apple: cars unavailable',e);}
   if(renderer?.compileAsync){group.visible=true;try{await renderer.compileAsync(group,camera,scene);}catch{}}
   built=true;
  }
  let building_=null;

  // ------------------------------------------------------------------ alarm: gunfire and blasts
  // Gunfire nearby sends people running or cowering; a blast sends them further, kills those right beside it, and the ones
  // further off stop to stare at it. Every alarm leaves a danger zone that new walks avoid for half a minute; after that the
  // crowd drifts back, and a few come to look at what happened.
  let lastScream=0,sirenAt=-1e9,bystanders=0,heat=0,heatAt=0;const alarms=[],danger=[];const sound=()=>root.btrSound;
  function panicOne(p,x,z,mode,dur){if(p.state==='dead')return;p.state=mode;p.path=null;p.partner=null;p.from=[x,z];p.panic=Math.max(p.panic||0,now+dur);p.speed=rand(3.8,4.8);p.fleeAt=0;if(mode==='gawk')p.gawkAnim=Math.random()<.35?'wave':'look';}
  function alarm(x,z,kind='shot',meta=null){
   alarms.push({t:+now.toFixed(1),x:+x.toFixed(1),z:+z.toFixed(1),kind});if(alarms.length>12)alarms.shift();
   const cam=camera.position,mine=Math.hypot(x-cam.x,z-cam.z)<2;
   const r=kind==='blast'?40:kind==='aim'?6:mine?22:12;danger.push({x,z,t:now,r:kind==='blast'?34:r});if(danger.length>24)danger.shift();
   if(!built)return;let fresh=0,nearest=1e9;
   for(const p of peds){if(p.state==='dead'||p.off)continue;if(heldOf(p))continue;/* a full body near you: the city layer has them */const d=Math.hypot(p.x-x,p.z-z);
    if(kind==='blast'&&d<4.6){killPed(p,(p.x-x)/(d||1),(p.z-z)/(d||1),meta?.player!==false&&!!meta?.player,true);continue;}
    if(d>r){if(kind==='blast'&&d<r*1.9&&p.state!=='flee'&&p.state!=='cower'&&Math.random()<.5)panicOne(p,x,z,'gawk',rand(6,11));continue;}
    const calm=p.state!=='flee'&&p.state!=='cower';
    let mode='flee';if(kind!=='blast'&&Math.random()<.28&&d>3)mode='cower';else if(kind==='blast'&&d>r*.6&&Math.random()<.3)mode='gawk';
    panicOne(p,x,z,mode,rand(6,11)*(kind==='blast'?1.4:1));
    if(calm){fresh++;const dc=Math.hypot(p.x-cam.x,p.z-cam.z);if(dc<nearest)nearest=dc;}}
   for(const c of cars){const d=Math.hypot(c.x-x,c.z-z);if(d<r*1.3){c.panic=now+rand(6,10);if(c.path==null||Math.random()<.5){c.path=null;}}}
   // a few screams from the crowd (positioned by distance to you)
   if(fresh&&nearest<45){const n=Math.min(3,1+(fresh/4|0));for(let k=0;k<n;k++){if(now-lastScream<.35*k+1.1&&k===0)break;const g=.42*clamp(1-nearest/45,.15,1);sound()?.play?.(Math.random()<.5?'scream-f':'scream-m',{gain:g*(k?.6:1),delay:k*rand(.15,.5)});}lastScream=now;}
   if(kind==='blast'&&now-sirenAt>45){sirenAt=now;sound()?.play?.(Math.random()<.5?'siren':'vice-police-siren',{gain:.16,delay:rand(3,7)});}
  }
  const inDanger=(x,z,age=30)=>danger.some(d=>now-d.t<age&&Math.hypot(x-d.x,z-d.z)<d.r);
  // A bystander killed: falls with the hit, lies a while, then is gone (and someone else walks in far from you). Your own
  // shots and blasts cost you, more for each one close together.
  function killPed(p,kx,kz,byPlayer,blast=false){
   if(p.state==='dead')return;p.state='dead';p.deadAt=now;p.path=null;p.partner=null;p.vx=p.vz=0;p.kx=kx*(blast?4:1.4);p.kz=kz*(blast?4:1.4);p.sink=0;
   const c=p.kind.clips.die;if(p.len){p.prev=[p.start,p.len,p.rate,p.phase];p.fadeAt=p.kind.u.uTime.value;p.fadeFor=.14;}p.anim='die';p.rate=c.len/c.period;p.phase=-p.kind.u.uTime.value*p.rate;p.start=c.start;p.len=c.len;p.yaw=Math.atan2(-kx,-kz);
   const cam=camera.position,dc=Math.hypot(p.x-cam.x,p.z-cam.z);if(dc<40)sound()?.play?.(p.voice==='f'?'scream-f':'scream-m',{gain:.36*clamp(1-dc/40,.2,1)});
   for(const o of peds){if(o===p||o.state==='dead')continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<14)panicOne(o,p.x,p.z,Math.random()<.25&&d>3?'cower':'flee',rand(8,13));}
   danger.push({x:p.x,z:p.z,t:now,r:16});
   if(byPlayer&&p.res!=null){try{root.nuAppleResidents?.report?.('kill',{x:p.x,z:p.z,victim:p.res});}catch{}}
   if(byPlayer){heat=heat*Math.exp(-(now-heatAt)/120)+1;heatAt=now;bystanders++;const fine=Math.min(600,150*Math.ceil(heat));root.EdenWallet?.add?.(-fine,'bystander');try{onBystander?.({fine,count:bystanders,heat:+heat.toFixed(2)});}catch{}}
  }
  // The city's residents (nu-apple-residents.js): with a game server every far person here is one of its named people,
  // drawn where the server has them; the nearest of them are city-life.js's full bodies (handover). Without one: random walkers.
  let resAt=0,resOn=false;
  function assignResidents(cam){const R=root.nuAppleResidents;const on=!!(R&&R.ready&&R.ready());
   if(!on){if(resOn){resOn=false;for(const p of peds){if(p.res!=null){p.res=null;p.off=false;respawnFar(p);}}}return;}resOn=true;
   const pre=R.city()?.preacher,list=R.all().filter(s=>!(s.id===pre&&s.act==='preach')).map(s=>[s,Math.hypot(s.x-cam.x,s.z-cam.z)]).filter(([,d])=>d<CFG.draw+8).sort((a,b)=>a[1]-b[1]).slice(0,peds.length);
   const want=new Map(list.map(([s])=>[s.id,s])),taken=new Set();
   for(const p of peds){if(p.res!=null&&want.has(p.res)&&p.state!=='dead'){taken.add(p.res);continue;}if(p.state==='dead')continue;p.res=null;p.off=true;}
   for(const [id,s] of want){if(taken.has(id))continue;const who=R.person(id);const female=who?.sex==='f';
    const p=peds.find(q=>q.res==null&&q.state!=='dead');if(!p)break;
    // the same look as their near body (city-life.js asks lookFor with the same seed)
    const k=kindFor(who?.look??id,female);p.kind=k;p.voice=k.female?'f':'m';p.scale=scaleFor(who?.look??id);
    p.res=id;p.off=false;p.x=s.x;p.z=s.z;p.yaw=s.yaw;p.state='idle';p.path=null;p.panic=0;p.y=ground(p.x,p.z);p.yAt=now+.5;}}
  // One look per seed, the same on every screen and on both layers: a kind of the person's sex, and a height.
  const mix32=n=>{n=Math.imul((n|0)^0x9e3779b9,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return (n^n>>>16)>>>0;};
  function kindFor(seed,female){const L=kinds.filter(k=>k.female===!!female),A=L.length?L:kinds;return A[mix32(+seed||0)%A.length];}
  const scaleFor=seed=>.93+mix32((+seed||0)+7919)%1000/1000*.14;
  // Hand-over with the fuller city layer (city-life.js), which draws the people near you as full bodies. Whoever it takes is
  // held here (key: the ped, or 'r'+resident id) by a live record {x,z,yaw,v,run,a} it writes every frame: a held person is
  // not stepped, scared or hit here, stands where the body is, and is drawn dissolved by a (that body's opacity), so the two
  // cross-dissolve and are never both whole. Released, they walk on from where the body left them.
  const held=new Map();
  const heldOf=p=>p.res!=null?held.get('r'+p.res):held.get(p);
  function follow(p,h){p.x=h.x;p.z=h.z;p.yaw=h.yaw;p.vx=p.vz=0;p.path=null;p.partner=null;p.state=h.v>.35?'walk':'idle';
   if(now>p.yAt){p.yAt=now+.5;p.y=ground(p.x,p.z);}
   if(h.run&&h.v>1.2)setAnim(p,'run',h.v/4.4);else if(h.v>.35)setAnim(p,'walk',clamp(h.v/1.32,.6,1.5));else setAnim(p,'idle',1);}
  function puppet(p,dt){const s=root.nuAppleResidents?.at?.(p.res);if(!s){p.off=true;return true;}
   if(p.state==='flee'||p.state==='cower'||p.state==='gawk'||p.state==='dead')return false;// frightened here: the old steps run, then they rejoin
   const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);if(d>6){p.x=s.x;p.z=s.z;}else{const k=1-Math.exp(-dt*6);p.x+=dx*k;p.z+=dz*k;}
   const v=s.moving?(s.run?4.2:1.3):0;p.yaw+=angleTo(p.yaw,s.yaw)*Math.min(1,dt*6);p.state=v?'walk':'idle';
   if(now>p.yAt){p.yAt=now+.5;p.y=ground(p.x,p.z);}
   if(s.run)setAnim(p,'run',1);else if(v)setAnim(p,'walk',1);else setAnim(p,{talk:'talk',fold:'fold',cower:'cower',call:'wave',clap:'look',cheer:'wave'}[s.pose]||'idle',1);
   return true;}
  function respawnFar(p){const cam=camera.position,sp=anySpot(1,{x:cam.x,z:cam.z,r:45})||anySpot(1);if(sp){p.x=sp[0];p.z=sp[1];}p.state='idle';p.wait=rand(1,4);p.anim=null;p.sink=0;p.panic=0;p.path=null;p.y=ground(p.x,p.z);p.lightT=0;}
  // The player's shots (combat.js through the page's shotHook): a ray against each person's upright capsule.
  function shotHook(o,d,maxDist,meta={}){
   if(!built||!group.visible)return null;let best=null,bt=maxDist;const a=d.x*d.x+d.z*d.z;if(a<1e-8)return null;
   for(const p of peds){if(p.state==='dead'||p.off||heldOf(p))continue;const ox=o.x-p.x,oz=o.z-p.z;if(Math.abs(ox)>bt+1&&Math.abs(oz)>bt+1)continue;
    const b=ox*d.x+oz*d.z,c=ox*ox+oz*oz-.08,disc=b*b-a*c;if(disc<0)continue;const t=(-b-Math.sqrt(disc))/a;if(t<0||t>bt)continue;
    const y=o.y+d.y*t;if(y<p.y-.05||y>p.y+1.8*p.scale)continue;bt=t;best={p,t,y};}
   if(!best)return null;const {p,t,y}=best,head=y>p.y+1.5*p.scale,dl=Math.sqrt(a);
   return {distance:t,head,zone:head?'head':'chest',bystander:true,point:new T.Vector3(o.x+d.x*t,y,o.z+d.z*t),
    apply:(dmg,m={})=>{if(m.melee||meta.weapon==='melee'){panicOne(p,o.x,o.z,'flee',rand(6,9));return {killed:false};}killPed(p,d.x/dl,d.z/dl,true);return {killed:false,bystander:true};}};
  }
  root.edenNoise.on((p,kind,meta)=>{if(p&&group.visible)alarm(p.x,p.z,kind,meta);});

  // ------------------------------------------------------------------ per-frame
  const m4=new T.Matrix4(),qq=new T.Quaternion(),vp=new T.Vector3(),vs=new T.Vector3(),up=new T.Vector3(0,1,0),probe={color:new T.Color(),direction:new T.Vector3(),lamps:0,moon:0},pp=new T.Vector3();
  let botList=[],botAt=0,soundAt=0,carPassAt=0,frameMs=0;
  function lightAt(o,x,y,z,k){if(now<o.lightT)return;o.lightT=now+rand(.6,1);pp.set(x,y,z);
   const ok=root.edenBaked?.sampleBeyond?.(pp,probe);let r=.36,g=.36,b=.4;if(ok){{const l=(probe.color.r+probe.color.g+probe.color.b)/3;r=(probe.color.r+l)*.5*k;g=(probe.color.g+l)*.5*k;b=(probe.color.b+l)*.5*k;}const m=Math.max(r,g,b);if(m>1.4){r*=1.4/m;g*=1.4/m;b*=1.4/m;}r=Math.max(r,.075);g=Math.max(g,.08);b=Math.max(b,.095);
    // People are matched to the lit near bodies (measured side by side with the same person in the same clothes): those
    // read much less of the bake's lamp hot spots and more of the night sky's floor (eden-baked-light.js beyondTune), so
    // their light barely follows the bake: a floor, a soft rise with it, the bake's hue at half strength.
    if(o.key){const l=Math.max(1e-4,(probe.color.r+probe.color.g+probe.color.b)/3),v=PEOPLE_FLOOR+.9*l/(1+8*l);r=(probe.color.r/l+1)*.5*v;g=(probe.color.g/l+1)*.5*v;b=(probe.color.b/l+1)*.5*v;}}
   o.light[0]=r;o.light[1]=g;o.light[2]=b;
   // People only: the moon as a key light from its own side, where the bake says it reaches, as the near bodies (lit,
   // character-rocketbox.js night set) get it from the live moon. Lamps and sky are in the bake already (aLight).
   if(!o.key||!ok)return;let kr=0,kg=0,kb=0,dx=0,dy=0,dz=0;
   const M=moonLight?.();if(M&&probe.moon>.01){const e=M.intensity*probe.moon;M.getWorldPosition(mv);mv.sub(M.target.getWorldPosition(mt)).normalize();kr+=M.color.r*e;kg+=M.color.g*e;kb+=M.color.b*e;dx+=mv.x*e;dy+=mv.y*e;dz+=mv.z*e;}
   const dl=Math.hypot(dx,dy,dz)||1,m2=Math.max(kr,kg,kb,1e-6),cap=Math.min(1,1.6/(m2*KEY_K));
   o.key[0]=kr*KEY_K*cap;o.key[1]=kg*KEY_K*cap;o.key[2]=kb*KEY_K*cap;o.keyDir[0]=dx/dl;o.keyDir[1]=dy/dl;o.keyDir[2]=dz/dl;}
  function setAnim(p,name,rate){
   const c=p.kind.clips[name]||p.kind.clips[name='idle'],r=c.len/c.period*rate;if(p.anim===name&&Math.abs(r-p.rate)<p.rate*.12)return;
   const ut=p.kind.u.uTime.value;let phase;if(p.anim===name){const fr=((ut*p.rate+p.phase)%c.len+c.len)%c.len;phase=fr-ut*r;}else{
    // The pose playing now is kept for the shader to ease out of; a walk and a run hand over on the same footfall.
    if(p.anim&&p.len){p.prev=[p.start,p.len,p.rate,p.phase];p.fadeAt=ut;p.fadeFor=.3;}
    const gaits=(p.anim==='walk'||p.anim==='run')&&(name==='walk'||name==='run')&&p.len;
    if(gaits){const at=(((ut*p.rate+p.phase)%p.len+p.len)%p.len)/p.len;phase=at*c.len-ut*r;}else phase=Math.random()*c.len;}
   p.anim=name;p.rate=r;p.phase=phase;p.start=c.start;p.len=c.len;
  }
  let armedNow=false,fwdX=0,fwdZ=1;
  function stepPed(p,dt,cam){
   if(p.state==='dead'){
    const c=p.kind.clips.die,age=now-p.deadAt;
    if(p.anim==='die'&&age>c.period*.97){p.anim='dead';p.rate=0;p.phase=c.len-1.01;}
    if(age<.5){const k=1-age/.5;let nx=p.x+p.kx*k*dt,nz=p.z+p.kz*k*dt;if(clearAt(nx,nz)>=.25){p.x=nx;p.z=nz;}}
    if(age>28){p.sink+=dt*.22;if(p.sink>.7)respawnFar(p);}
    return;}
   // Panic and its moods run out; then a while wary (quicker, steering clear of trouble).
   if((p.state==='flee'||p.state==='cower'||p.state==='gawk')&&now>p.panic){p.state='idle';p.wait=rand(1,3);p.wary=now+rand(15,25);p.idleAnim=Math.random()<.5?'look':'idle';}
   if(p.state==='stare'&&now>p.stareUntil){p.state='idle';p.wait=rand(.3,1.4);p.idleAnim='idle';}
   if(p.state==='talk'&&(now>p.talkUntil||p.partner&&p.partner.state!=='talk')){p.state='idle';p.wait=rand(.2,1.2);p.partner=null;p.idleAnim='idle';}
   if(p.state==='flee'&&now>(p.fleeAt||0)){p.fleeAt=now+.4;let best=-1e9,bx=0,bz=0;const ax=p.x-p.from[0],az=p.z-p.from[1],al=Math.hypot(ax,az)||1;
    for(let k=0;k<12;k++){const a=k/12*6.283,dx=Math.cos(a),dz=Math.sin(a),c1=clearAt(p.x+dx*2,p.z+dz*2),c2=clearAt(p.x+dx*5,p.z+dz*5);if(c1<.5)continue;const s=(dx*ax+dz*az)/al*2+Math.min(c2,3)*.5+Math.min(c1,2)*.3;if(s>best){best=s;bx=dx;bz=dz;}}
    p.fx=bx;p.fz=bz;}
   // Noticing you: calm people close by look you over now and then (more with a weapon out); a gun pointed at them is enough.
   if((p.state==='walk'||p.state==='idle'||p.state==='talk')&&now>p.noticeAt){p.noticeAt=now+rand(1.2,2.4);const dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz);
    // aimed at: down the sights within 18 m, or a gun pointed square at them from close by
    if(armedNow&&d>.5&&(armedNow>1?d<18&&(dx*fwdX+dz*fwdZ)/d>.99:d<7&&(dx*fwdX+dz*fwdZ)/d>.996)){panicOne(p,cam.x,cam.z,Math.random()<.45?'cower':'flee',rand(5,8));if(now-lastScream>2&&d<12){lastScream=now;sound()?.play?.(p.voice==='f'?'scream-f':'scream-m',{gain:.22});}}
    else if(d<6.5&&p.state!=='talk'&&Math.random()<(armedNow?.5:.18)){p.state='stare';p.stareUntil=now+rand(1.8,3.6);p.stareAnim=armedNow?(Math.random()<.6?'look':'fold'):(Math.random()<.5?'idle':'fold');p.path=null;}}
   let tx=0,tz=0,want=0;
   if(p.state==='flee'){tx=p.fx||0;tz=p.fz||0;want=p.speed;}
   else if(p.state==='walk'&&p.path){const w=p.path[p.pi];let dx=w[0]-p.x,dz=w[1]-p.z,d=Math.hypot(dx,dz);
    if(d<.7){p.pi++;if(p.pi>=p.path.length){p.path=null;arrive(p);}else{const w2=p.path[p.pi];dx=w2[0]-p.x;dz=w2[1]-p.z;d=Math.hypot(dx,dz);}}
    if(p.path){tx=dx/(d||1);tz=dz/(d||1);want=p.walk*(now<p.wary?1.25:1);}}
   else if(p.state==='idle'){p.wait-=dt;if(p.wait<=0&&!p.queued){p.queued=true;searches.push(p);}}
   // Keep a little space: other people, you, the bots, the cars.
   let sx=0,sz=0;const still=p.state==='talk'||p.state==='cower'||p.state==='gawk'||p.state==='stare';
   for(const o of peds){if(o===p||o.state==='dead')continue;const dx=p.x-o.x;if(dx>1.1||dx<-1.1)continue;const dz=p.z-o.z;if(dz>1.1||dz<-1.1)continue;const d2=dx*dx+dz*dz,rr=o===p.partner?.64:1.21;if(d2<rr&&d2>1e-6){const d=Math.sqrt(d2),f=(Math.sqrt(rr)-d)/Math.sqrt(rr);sx+=dx/d*f;sz+=dz/d*f;}}
   const push=(ox,oz,r,k)=>{const dx=p.x-ox,dz=p.z-oz,d2=dx*dx+dz*dz;if(d2<r*r&&d2>1e-6){const d=Math.sqrt(d2),f=(r-d)/r;sx+=dx/d*f*k;sz+=dz/d*f*k;if(p.state==='walk'&&d<r*.7)want*=.5;}};
   push(cam.x,cam.z,1.7,2.2);for(let i=0;i<botList.length;i+=2)push(botList[i],botList[i+1],1.4,1.6);
   for(const c of cars){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);push(c.x+fx*1.2,c.z+fz*1.2,2.1,2.5);push(c.x-fx*1.2,c.z-fz*1.2,2.1,2.5);if(c.speed>1.5)push(c.x+fx*4.5,c.z+fz*4.5,2.4,1.8);}
   if(still){sx*=.6;sz*=.6;}
   let vx=tx*want+sx*1.6,vz=tz*want+sz*1.6;const sp=Math.hypot(vx,vz),cap=Math.max(want,1)*1.3;if(sp>cap){vx*=cap/sp;vz*=cap/sp;}
   const k=1-Math.exp(-dt*(p.state==='flee'?6:4));p.vx+=(vx-p.vx)*k;p.vz+=(vz-p.vz)*k;
   let nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;
   if(clearAt(nx,nz)<.3){if(clearAt(nx,p.z)>=.3)nz=p.z;else if(clearAt(p.x,nz)>=.3)nx=p.x;else{nx=p.x;nz=p.z;p.vx*=.3;p.vz*=.3;if(p.state==='walk'){p.state='idle';p.path=null;p.wait=rand(.2,1);}}}
   p.x=nx;p.z=nz;const v=Math.hypot(p.vx,p.vz);
   // Facing: along the way when moving; at you, at the blast, or at the one they talk to when standing.
   const face=p.state==='stare'?[cam.x,cam.z]:p.state==='gawk'?p.from:p.state==='talk'&&p.partner?[p.partner.x,p.partner.z]:null;
   if(face&&v<.6)p.yaw+=angleTo(p.yaw,Math.atan2(face[0]-p.x,face[1]-p.z))*Math.min(1,dt*4);
   else if(v>.15)p.yaw+=angleTo(p.yaw,Math.atan2(p.vx,p.vz))*Math.min(1,dt*(p.state==='flee'?10:6));
   if(now>p.yAt){p.yAt=now+.5;p.y=ground(p.x,p.z);}
   if(p.state==='flee'&&v>1.2)setAnim(p,'run',v/4.4);else if(v>.35)setAnim(p,'walk',clamp(v/1.32,.6,1.5));
   else setAnim(p,p.state==='cower'?'cower':p.state==='gawk'?p.gawkAnim:p.state==='stare'?p.stareAnim:p.state==='talk'?'talk':p.idleAnim||'idle',1);
  }
  // At the end of a walk: a stranger close by and standing becomes someone to talk to; otherwise a pause, looking about.
  function arrive(p){
   p.state='idle';const long=Math.random()<.45;p.wait=long?rand(5,14):rand(.5,2.5);p.idleAnim='idle';
   if(!long)return;
   let mate=null,md=2.8;for(const o of peds){if(o===p||o.state!=='idle'||o.partner)continue;const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<md){md=d;mate=o;}}
   if(mate){const until=now+rand(7,16);for(const [a,b] of [[p,mate],[mate,p]]){a.state='talk';a.partner=b;a.talkUntil=until;a.path=null;}return;}
   p.idleAnim=pick(['idle','idle','look','fold']);
  }
  function thinkOne(){
   // One path search per frame: walkers to a spot 12-48 m away along the streets; cars to one 25-90 m away.
   const p=searches.shift();if(!p)return;p.queued=false;
   if(p.car){const g=randomSpot(p.x,p.z,25,90,2,30);const path=g&&astar(p.x,p.z,g[0],g[1],1.5,true,9000);if(path&&path.length>3){p.path=smooth(path,1.5);p.pi=1;}else p.wait=rand(1,3);return;}
   if(p.state!=='idle'||heldOf(p))return;
   let g=null;const roll=Math.random();
   // a third go to stand with someone already standing; a few come back to look where trouble was a minute ago
   if(roll<.3){const others=peds.filter(o=>o!==p&&o.state==='idle'&&!o.partner&&Math.hypot(o.x-p.x,o.z-p.z)<40);if(others.length){const o=pick(others);g=randomSpot(o.x,o.z,1,1.6,.9,6);}}
   else if(roll<.42){const old=danger.filter(d=>now-d.t>30&&now-d.t<120&&Math.hypot(d.x-p.x,d.z-p.z)<60);if(old.length){const d=pick(old);g=randomSpot(d.x,d.z,6,12,1,8);}}
   for(let k=0;k<5&&(!g||inDanger(g[0],g[1]));k++)g=randomSpot(p.x,p.z,12,48,1.1);
   if(g&&inDanger(g[0],g[1])&&!inDanger(p.x,p.z)){p.wait=rand(1,3);return;}
   const path=g&&astar(p.x,p.z,g[0],g[1],.7,false);
   if(path&&path.length>1){p.path=smooth(path,.7);p.pi=Math.min(1,p.path.length-1);p.state='walk';}else p.wait=rand(.5,2);
  }
  function stepCar(c,dt,cam){
   if(!c.path){c.speed=Math.max(0,c.speed-dt*6);c.wait-=dt;if(c.wait<=0&&!c.queued){c.queued=true;c.car=true;searches.push(c);c.wait=2;}c.brake=1;return;}
   // Pure pursuit to a point ~5 m down the path; slow for bends; stop for anyone in the lane ahead.
   let w=c.path[c.pi];while(c.pi<c.path.length-1&&Math.hypot(w[0]-c.x,w[1]-c.z)<4.5){c.pi++;w=c.path[c.pi];}
   const dEnd=Math.hypot(w[0]-c.x,w[1]-c.z);if(c.pi>=c.path.length-1&&dEnd<2){c.path=null;c.wait=rand(1,4);return;}
   const want=Math.atan2(w[0]-c.x,w[1]-c.z),turn=angleTo(c.yaw,want);
   const panic=now<c.panic,cruise=panic?12.5:c.cruise;let target=cruise*clamp(1.15-Math.abs(turn)/1.6,.25,1);if(c.pi>=c.path.length-1)target=Math.min(target,dEnd*1.2);
   const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);let block=1e9;
   const look=(ox,oz,r)=>{const dx=ox-c.x,dz=oz-c.z,a=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);if(a>0&&a<14&&l<1.4+r)block=Math.min(block,a);};
   for(const p of peds)look(p.x,p.z,.3);look(cam.x,cam.z,.5);for(let i=0;i<botList.length;i+=2)look(botList[i],botList[i+1],.4);for(const o of cars)if(o!==c)look(o.x,o.z,1);
   if(block<1e9){target=Math.min(target,Math.max(0,(block-carLen*.5-2.2))*1.4);if(target<.3){c.stuck+=dt;if(c.stuck>1.6&&now>(c.honk||0)&&Math.hypot(c.x-cam.x,c.z-cam.z)<30){c.honk=now+6;sound()?.play?.('vice-car-horn',{gain:.18*clamp(1-Math.hypot(c.x-cam.x,c.z-cam.z)/30,.2,1)});}}else c.stuck=Math.max(0,c.stuck-dt);}else c.stuck=Math.max(0,c.stuck-dt);
   if(c.stuck>9){c.path=null;c.stuck=0;c.wait=1;}
   const acc=target>c.speed?(panic?6:2.8):9;c.brake=target<c.speed-.3?1:0;c.speed+=clamp(target-c.speed,-acc*dt,acc*dt);
   const maxTurn=c.speed/5;c.yaw+=clamp(turn,-maxTurn*dt,maxTurn*dt)*(c.speed>.1?1:0);
   const nx=c.x+Math.sin(c.yaw)*c.speed*dt,nz=c.z+Math.cos(c.yaw)*c.speed*dt;
   if(clearAt(nx,nz)<.9){c.speed=0;c.path=null;c.wait=rand(.5,2);}else{c.x=nx;c.z=nz;}
   if(now>(c.yAt||0)){c.yAt=now+.4;c.y=ground(c.x,c.z);}
   // the pass-by
   const dc=Math.hypot(c.x-cam.x,c.z-cam.z);if(dc<9&&c.speed>5&&now-carPassAt>4){carPassAt=now;sound()?.play?.(c.speed>10?'vice-muscle-car':'car-pass',{gain:.3*clamp(1-dc/9,.3,1)});}
  }
  const glowCol=new T.Color();
  function draw(cam){
   camera.getWorldDirection(dirV);const ut=(performance.now()/1000)%1000,R=CFG.draw,fwdX=dirV.x,fwdZ=dirV.z;
   for(const k of kinds){k.u.uTime.value=ut;k.n=0;}
   for(const p of peds){if(p.off)continue;const h=heldOf(p),hide=h?clamp(h.a,0,1):0;if(hide>.999)continue;// whole in the city layer
    const dx=p.x-cam.x,dz=p.z-cam.z,d2=dx*dx+dz*dz;if(d2>R*R)continue;if(d2>36&&dx*fwdX+dz*fwdZ<-.35*Math.sqrt(d2))continue;
    const k=p.kind,n=k.n++,A=k.aAnim.array,L=k.aLight.array;
    lightAt(p,p.x,p.y+1.1,p.z,LIGHT_K);
    qq.setFromAxisAngle(up,p.yaw);vs.set(p.scale,p.scale,p.scale);m4.compose(vp.set(p.x,p.y-(p.sink||0),p.z),qq,vs);k.mesh.setMatrixAt(n,m4);
    A[n*4]=p.start;A[n*4+1]=p.len;A[n*4+2]=p.rate;A[n*4+3]=p.phase;if(p.prev&&k.u.uTime.value-p.fadeAt<p.fadeFor){k.aPrev.array.set(p.prev,n*4);k.aFade.array[n*2]=p.fadeAt;k.aFade.array[n*2+1]=p.fadeFor;}else{k.aFade.array[n*2]=-9;k.aFade.array[n*2+1]=1;}L[n*3]=p.light[0];L[n*3+1]=p.light[1];L[n*3+2]=p.light[2];k.aHide.array[n]=hide;k.aKey.array.set(p.key,n*3);k.aKeyDir.array.set(p.keyDir,n*3);
    if(hide<.5&&blobN<blobMesh.instanceMatrix.count){vs.set(.62*p.scale,1,.45*p.scale);m4.compose(vp.set(p.x,p.y+.02,p.z),qq,vs);blobMesh.setMatrixAt(blobN++,m4);}}
   for(const k of kinds){k.mesh.count=k.n;k.shown=(k.shown||0)+1;if(!(k.mesh.visible=k.n>0||k.shown<240))continue;/* nobody of this kind near: no draw, nothing to send (the first seconds draw it empty, so its shader is ready) */k.mesh.instanceMatrix.needsUpdate=true;k.aAnim.needsUpdate=true;k.aPrev.needsUpdate=true;k.aFade.needsUpdate=true;k.aLight.needsUpdate=true;k.aHide.needsUpdate=true;k.aKey.needsUpdate=true;k.aKeyDir.needsUpdate=true;}
   // static light pools
   let g=0;for(const s of staticGlows){if(s[6])continue;const dx=s[0]-cam.x,dz=s[1]-cam.z;if(dx*dx+dz*dz>90*90)continue;qq.setFromAxisAngle(up,s[4]);vs.set(s[2],1,s[3]);s[7]??=ground(s[0],s[1])+.04;m4.compose(vp.set(s[0],s[7],s[1]),qq,vs);glowMesh.setMatrixAt(g,m4);glowMesh.setColorAt(g,glowCol.copy(s[5]).multiplyScalar(.45));g++;}
   if(carMesh){let n=0;const L=carMesh.carLight.array;
    for(const c of cars){const dx=c.x-cam.x,dz=c.z-cam.z,d2=dx*dx+dz*dz;if(d2>(R+20)*(R+20))continue;
     lightAt(c,c.x,c.y+1,c.z,LIGHT_K);qq.setFromAxisAngle(up,c.yaw);m4.compose(vp.set(c.x,c.y,c.z),qq,vs.set(1,1,1));carMesh.setMatrixAt(n,m4);
     L[n*4]=c.light[0];L[n*4+1]=c.light[1];L[n*4+2]=c.light[2];L[n*4+3]=c.brake;
     // the carriage colour stays on the car; matching instanceColor follows the instance slot
     carMesh.setColorAt(n,glowCol.set(PAINT[c.i%PAINT.length]));
     if(blobN<blobMesh.instanceMatrix.count){vs.set(2.3,1,carLen*1.05);m4.compose(vp.set(c.x,c.y+.025,c.z),qq,vs);blobMesh.setMatrixAt(blobN++,m4);}
     const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
     if(g<GLOWS-2){vs.set(3.4,1,9);m4.compose(vp.set(c.x+fx*(carLen*.5+4.3),c.y+.05,c.z+fz*(carLen*.5+4.3)),qq,vs);glowMesh.setMatrixAt(g,m4);glowMesh.setColorAt(g,glowCol.setRGB(.55,.5,.4));g++;
      vs.set(2.4,1,1.6);m4.compose(vp.set(c.x-fx*(carLen*.5+.6),c.y+.05,c.z-fz*(carLen*.5+.6)),qq,vs);glowMesh.setMatrixAt(g,m4);glowMesh.setColorAt(g,glowCol.setRGB(.45+c.brake*.4,.02,.01));g++;}
     n++;}
    carMesh.count=n;carMesh.instanceMatrix.needsUpdate=true;carMesh.carLight.needsUpdate=true;if(carMesh.instanceColor)carMesh.instanceColor.needsUpdate=true;}
   glowMesh.count=g;glowMesh.visible=g>0;glowMesh.instanceMatrix.needsUpdate=true;if(glowMesh.instanceColor)glowMesh.instanceColor.needsUpdate=true;
   blobMesh.count=blobN;blobMesh.visible=blobN>0;blobMesh.instanceMatrix.needsUpdate=true;
  }
  let blobN=0;const LIGHT_K=3.6,KEY_K=.95,PEOPLE_FLOOR=.16;const dirV=new T.Vector3(),mv=new T.Vector3(),mt=new T.Vector3();
  let signsPlaced=false,lastT=0,crowdGain=0;
  function update(time,dt){
   const on=!!(active()&&district.root.visible);group.visible=on&&built;
   if(!on){if(crowdGain){crowdGain=0;sound()?.layer?.('amb-crowd',0);}return;}
   const t1=performance.now();now=time;dt=Math.min(.1,dt||.016);
   // the grid (and again when the walls change: ruins, the altar), a few rows a frame
   if(building){buildRows(mobile?6:10);}else if(district.walls.length!==gridWalls&&time-gridAt>(gridReady?8:0)){gridWalls=district.walls.length;gridAt=time;building={row:0,d:new Float32Array(N)};}
   if(!gridReady){frameMs=performance.now()-t1;return;}
   if(!signsPlaced){signsPlaced=true;placeSigns();placeShops();gridWalls=myWalls.length?-1:district.walls.length;}
   if(!building_){building_=build().catch(e=>console.warn('Nu Apple life unavailable',e));}
   followRuins(time);followCity(time);
   if(!built){frameMs=performance.now()-t1;return;}
   const cam=camera.position;
   if(time>botAt){botAt=time+.2;botList.length=0;try{const bs=bots();if(bs)for(const b of bs)if(b.alive&&b.root)botList.push(b.root.position.x,b.root.position.z);}catch{}}
   try{armedNow=+armed()||0;}catch{armedNow=0;}camera.getWorldDirection(dirV);{const l=Math.hypot(dirV.x,dirV.z)||1;fwdX=dirV.x/l;fwdZ=dirV.z/l;}
   thinkOne();
   if(time>resAt){resAt=time+.5;assignResidents(cam);}
   for(const p of peds){{const h=heldOf(p);if(h){follow(p,h);continue;}}if(resOn&&(p.off||(p.res!=null&&puppet(p,dt))))continue;const d=Math.abs(p.x-cam.x)+Math.abs(p.z-cam.z);if(d>CFG.draw*1.3&&p.state!=='flee'&&p.state!=='dead'){p.acc+=dt;if(p.acc<.25)continue;stepPed(p,p.acc,cam);p.acc=0;}else stepPed(p,dt,cam);}
   for(const c of cars)stepCar(c,dt,cam);
   blobN=0;draw(cam);
   // street sound: the crowd's murmur with how many are near
   if(time>soundAt){soundAt=time+.3;let near=0,panicked=0;for(const p of peds){const d=Math.hypot(p.x-cam.x,p.z-cam.z);if(d<22){near++;if(p.state==='flee')panicked++;}}
    crowdGain=clamp(near/9,0,1)*.16*(panicked?.6:1);sound()?.layer?.('amb-crowd',crowdGain);}
   frameMs=frameMs*.9+(performance.now()-t1)*.1;
  }
  const lookOut=(k,scale)=>({...k.look,scale});
  const handover={ready:()=>built&&group.visible&&kinds.length>0,heads,hats:HATS,
   near(x,z,r,max){const out=[];for(const p of peds){if(p.off||p.res!=null||p.state==='dead'||held.has(p))continue;const d=Math.hypot(p.x-x,p.z-z);if(d<r)out.push([p,d]);}return out.sort((a,b)=>a[1]-b[1]).slice(0,max).map(a=>a[0]);},
   lookOf:p=>lookOut(p.kind,p.scale),lookFor:(seed,female)=>kinds.length?lookOut(kindFor(seed,female),scaleFor(seed)):null,
   hold(key,h){held.set(typeof key==='object'?key:'r'+key,h);},
   release(key,{dead=false}={}){const k=typeof key==='object'?key:'r'+key;if(!held.delete(k)||typeof key!=='object')return;const p=key;
    if(dead){respawnFar(p);return;}p.state='idle';p.wait=rand(.3,1.5);p.panic=0;p.idleAnim='idle';p.lightT=0;}};
  const api={group,update,alarm,shotHook,handover,active:()=>group.visible,
   grid:()=>({ready:gridReady,nx:NX,nz:NZ,x0:X0,z0:Z0,clearAt,path:(ax,az,bx,bz,car=false)=>{const c=astar(ax,az,bx,bz,car?1.5:.7,car,car?9000:6000);return c&&smooth(c,car?1.5:.7);},hist:()=>{const h={};for(let i=0;i<N;i++){const k=Math.min(6,Math.floor(clear[i]));h[k]=(h[k]||0)+1;}return h;}}),
   inspect:()=>({built,visible:group.visible,shopFronts:shops.map(sp=>sp.none?null:{x:+sp.x.toFixed(1),z:+sp.z.toFixed(1),side:sp.side,out:sp.out,site:sp.s.id,name:SHOPS[sp.k??(shops.indexOf(sp)%16)]?.[0],open:sp.open??true}).filter(Boolean),fromCity:!!citySig,grid:gridReady,people:kinds.map(k=>({id:k.id,count:peds.filter(p=>p.kind===k&&!p.off).length,drawn:k.mesh.count,frames:k.frames,vertices:k.vertices})),held:held.size,peds:peds.length,fleeing:peds.filter(p=>p.state==='flee').length,walking:peds.filter(p=>p.state==='walk').length,states:peds.reduce((m,p)=>(m[p.state]=(m[p.state]||0)+1,m),{}),bystanders,heat:+heat.toFixed(2),danger:danger.filter(d=>now-d.t<30).length,
    cars:cars.map(c=>({x:+c.x.toFixed(1),z:+c.z.toFixed(1),speed:+c.speed.toFixed(1),path:!!c.path,panic:now<c.panic})),shops:shops.length,gate:{...gate},ms:+frameMs.toFixed(3),alarms:alarms.slice(-5),light:peds.slice(0,3).map(p=>p.light.map(v=>+v.toFixed(3)))}),
   peds:()=>peds.map(p=>({x:+p.x.toFixed(1),z:+p.z.toFixed(1),y:+p.y.toFixed(2),state:p.state,kind:p.kind.id,anim:p.anim,res:p.res,off:!!p.off,held:heldOf(p)?+heldOf(p).a.toFixed(2):null})),
   kill:i=>{const p=peds[i];if(p)killPed(p,0,1,false);},debugPed:i=>peds[i]};
  return api;
 }
 root.createNuAppleLife=createNuAppleLife;
})(window);
