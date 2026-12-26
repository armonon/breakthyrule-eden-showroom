'use strict';
// The followers of Thy Valley, drawn (valley.html). The game's own people in robes cut to their bodies:
//  close by   real characters (character-model.js: GardenCharacter.create), posed on the shared clips with crossfades,
//             wearing a robe skinned to the same skeleton; only the nearest few.
//  further    the same body and robe skinned on the graphics card from a small texture of bone matrices per person
//             (no vertex bake, exact normals), one instanced draw per person kind.
//  far        a light copy of that mesh (vertices merged on a 3 cm grid, one bone each).
// (one-world-view.js draws the people of the One World with it too: cast, crisp and reach are its own there.)
// createValleyPeople(THREE, scene, {mobile}) -> {ready, update(sim, camera, t, dt), pick(ray), headOf(id, v), inspect()}
(function(root){
 const FEMININE=new Set(['riviera','marina','garden','sunset']);
 // pose: [clips (first that exists), frames, speed]. 'kneel' and 'sit' are shaped further below.
 const POSES={idle:[['idleM','idle'],24,1],idleF:[['idleF','idle'],24,1],walk:[['walkM','walk'],20,1.45],walkF:[['walkF','walk'],20,1.45],run:[['jog'],16,1.15],talk:[['talk','idleTalk'],32,1],look:[['lookAround','idle'],24,1],
  work:[['interact'],20,1],kneel:[['idleM','idle'],16,1],sit:[['sitIdle','idle'],12,1],cheer:[['cheer','wave'],36,1],dance:[['danceCool','dance'],56,1],cower:[['crouchIdle'],14,1.6],ill:[['zIdle','idle'],18,.8],fall:[['kFall','jumpLoop'],16,1.6],carry:[['walkCarry','walk'],20,1.25],still:[['foldArms','idle'],14,.5],lie:[['death'],2,0]};
 const ROBES=['#e9dcc0','#d8b67e','#b9683f','#7d8f5e','#5f7f92','#a8766a'],GREY='#6d7076';
 const TRIM=['#8c5a34','#7a3b2a','#e0c48a','#e6d9b8','#d9c79c','#6a3f48'];

 root.createValleyPeople=function(T,scene,{mobile=false,height=(x,z)=>0,cast=root.ValleySim?.PEOPLE,crisp=mobile?20:34,reach=mobile?15:21}={}){
  const A=root.GardenAnim,RB=root.GardenCharacterRocketbox,kinds=[],group=new T.Group();group.name='Valley people';scene.add(group);
  // Only the slots in use go to the GPU each frame, from buffers marked as changing.
  const up=(a,n)=>{if(a.usage!==T.DynamicDrawUsage)a.setUsage(T.DynamicDrawUsage);const A=a.array,w=Math.min(A.length,n*a.itemSize);let o=a._sent,lo=0,hi=w-1;if(!o)o=a._sent=A.slice();else{lo=-1;for(let i=0;i<w;i++)if(A[i]!==o[i]){if(lo<0)lo=i;hi=i;}if(lo<0)return;o.set(A.subarray(lo,hi+1),lo);}if(hi>=lo){a.addUpdateRange(lo,hi-lo+1);a.needsUpdate=true;}};// only what changed since it was last sent (three.js clears the ranges once they are uploaded)
  const CAP=80,TYPES=mobile?5:8,NEAR=mobile?2:5,ids=cast.slice(0,TYPES),slot=mobile?256:512;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),time={value:0},nextFrame=()=>new Promise(r=>setTimeout(r,0));
  const colour=h=>new T.Color(h),V=new T.Vector3(),Q=new T.Quaternion(),X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1),ASIDE=new Set(['idle','idleF','walk','walkF','look','ill']);
  const poseName=(f,female)=>{
   if(f.fall||f.pose==='held'||f.pose==='fall')return 'fall';if(f.path&&f.path.length)return f.run?'run':f.carry?'carry':female?'walkF':'walk';
   const p=f.pose;if(p&&POSES[p])return p;return female?'idleF':'idle';};

  // ---- a pose on a skeleton: the clip, then the shaping that no clip has (kneeling, sitting on the ground)
  function strike(rig,name,t){
   const [list,,]=POSES[name],id=list.find(n=>A.has(n));
   for(let i=0;i<rig.bones.length;i++){rig.bones[i].position.copy(rig.rest[i]);rig.bones[i].quaternion.identity();}
   if(id)A.apply(T,rig.model,[{id,t:name==='lie'?A.duration(id)-.02:t,weight:1,loop:name!=='lie'}]);
   const B=rig.by,turn=(n,a)=>{const b=B[n];if(b)b.quaternion.premultiply(Q.setFromAxisAngle(X,a));},set=(n,a)=>{const b=B[n];if(b)b.quaternion.setFromAxisAngle(X,a);};
   // room for the skirt: arms that hang are carried a little away from the body
   if(ASIDE.has(name))for(const k of 'LR'){const b=B['upperarm01.'+k];if(b)b.quaternion.premultiply(Q.setFromAxisAngle(Z,(k==='L'?1:-1)*rig.side*.13));}
   if(name==='kneel'){const s=Math.sin(t*1.05)*.5+.5;for(const k of 'LR'){set('upperleg01.'+k,-.42);set('lowerleg01.'+k,2.02);set('foot.'+k,.75);turn('upperarm01.'+k,-.95-.12*s);turn('lowerarm01.'+k,-1.15);}B.root.position.y=rig.thigh*.91+.07;B.root.quaternion.identity();turn('spine03',.12+.1*s);turn('spine02',.1+.1*s);turn('neck01',.22+.12*s);}
   if(name==='sit'){B.root.position.y-=.27;}
  }
  function rigOf(bones,skeleton,host){const by=Object.fromEntries(bones.map(b=>[b.name,b])),w=n=>by[n].getWorldPosition(new T.Vector3());host.updateMatrixWorld(true);
   return {bones,by,rest:bones.map(b=>b.position.clone()),model:{skeleton,userData:{}},side:Math.sign(w('upperarm01.L').x)||1,thigh:w('upperleg01.L').distanceTo(w('lowerleg01.L'))};}

  // ---- the robe, cut from the body itself: a shell over torso and arms, a skirt to the ankles, a sash, and a hood or a hat
  function tailor(geo,skeleton,kind){
   const P=geo.attributes.position.array,N=geo.attributes.normal.array,SI=geo.attributes.skinIndex.array,SW=geo.attributes.skinWeight.array,I=geo.index.array,n=P.length/3,names=skeleton.bones.map(b=>b.name),bi=x=>names.indexOf(x),set=a=>new Set(a.map(bi));
   const TORSO=set(['root','spine03','spine02','spine01','neck01','clavicle.L','clavicle.R','upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R']),LEG=set(['upperleg01.L','upperleg01.R','lowerleg01.L','lowerleg01.R']),LOW=set(['lowerarm01.L','lowerarm01.R']),HEAD=set(['head','neck01']);
   const w=(v,s)=>{let o=0;for(let k=0;k<4;k++)if(s.has(SI[v*4+k]))o+=SW[v*4+k];return o;};
   const body=new Uint8Array(n),head=new Uint8Array(n);geo.groups.forEach((g,k)=>{for(let i=g.start;i<g.start+g.count;i++)(k===0?body:head)[I[i]]=1;});
   const out={p:[],n:[],si:[],sw:[],m:[],i:[]},add=(x,y,z,nx,ny,nz,si,sw,m)=>{out.p.push(x,y,z);const l=Math.hypot(nx,ny,nz)||1;out.n.push(nx/l,ny/l,nz/l);out.si.push(...si);out.sw.push(...sw);out.m.push(m);return out.m.length-1;};
   const shell=(test,off,m)=>{const map=new Int32Array(n).fill(-1);for(let v=0;v<n;v++)if(test(v)){const o=off(v);map[v]=add(P[v*3]+N[v*3]*o,P[v*3+1]+N[v*3+1]*o,P[v*3+2]+N[v*3+2]*o,N[v*3],N[v*3+1],N[v*3+2],SI.slice(v*4,v*4+4),SW.slice(v*4,v*4+4),m);}
    for(let k=0;k<I.length;k+=3){const a=map[I[k]],b=map[I[k+1]],c=map[I[k+2]];if(a>=0&&b>=0&&c>=0)out.i.push(a,b,c);}return map;};
   const wristX=Math.abs(new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[bi('wrist.L')].clone().invert()).x);
   // Sleeves: the body wears a short-sleeved shirt, and a plain shell shows its hem. From the shoulder down the cloth takes
   // an even round of its own about the arm, as wide as the widest thing under it.
   const jointAt=k=>new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[bi(k)].clone().invert()),ARM=set(['upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R','wrist.L','wrist.R']),BINS=18,sleeves={};
   for(const e of 'LR'){const A0=jointAt('upperarm01.'+e),E0=jointAt('lowerarm01.'+e),W0=jointAt('wrist.'+e),l1=A0.distanceTo(E0),l2=E0.distanceTo(W0);sleeves[e]={A0,E0,W0,l1,l2,r:new Float32Array(BINS+1)};}
   const onArm=v=>{if(!body[v]||w(v,ARM)<.5)return null;const q=sleeves[P[v*3]>0===sleeves.L.A0.x>0?'L':'R'],p=new T.Vector3(P[v*3],P[v*3+1],P[v*3+2]);let best=null;for(const [a,b,l,o] of [[q.A0,q.E0,q.l1,0],[q.E0,q.W0,q.l2,q.l1]]){const d=b.clone().sub(a).divideScalar(l),h=clamp(p.clone().sub(a).dot(d),0,l),c=a.clone().addScaledVector(d,h),r=p.distanceTo(c);if(!best||r<best.r)best={q,c,r,t:(o+h)/(q.l1+q.l2),out:p.clone().sub(c)};}return best;};
   const arms=new Map();for(let v=0;v<n;v++){const a=onArm(v);if(a){arms.set(v,a);const i=Math.round(a.t*BINS);if(a.t>.12&&a.t<.9)a.q.r[i]=Math.max(a.q.r[i],a.r);}}
   for(const q of Object.values(sleeves)){const a=[...q.r];for(let i=0;i<=BINS;i++)if(!a[i])a[i]=a[i-1]||a.slice(i).find(x=>x)||.05;const b=a.map((v,i)=>Math.max(v,a[i-1]||0,a[i+1]||0));q.r=b.map((v,i)=>(b[Math.max(0,i-1)]+b[i]*2+b[Math.min(BINS,i+1)])/4);}
   const covered=shell(v=>body[v]&&P[v*3+1]>.78&&P[v*3+1]<1.5&&w(v,TORSO)>.55,v=>{const s=w(v,LOW),x=Math.abs(P[v*3])/wristX;return .022+s*.035*clamp((x-.62)/.38,0,1);},1);
   for(const [v,a] of arms){const o=covered[v];if(o<0||a.r<1e-4)continue;const f=a.t*BINS,i=Math.min(BINS-1,Math.floor(f)),R=a.q.r[i]+(a.q.r[i+1]-a.q.r[i])*(f-i)+.014+.026*clamp((a.t-.45)/.5,0,1),u=clamp((a.t-.07)/.2,0,1),k=u*u*(3-2*u);if(!k)continue;a.out.divideScalar(a.r);
    for(let j=0;j<3;j++){const c=a.c.getComponent(j)+a.out.getComponent(j)*R;out.p[o*3+j]+=(c-out.p[o*3+j])*k;out.n[o*3+j]+=(a.out.getComponent(j)-out.n[o*3+j])*k;}const l=Math.hypot(out.n[o*3],out.n[o*3+1],out.n[o*3+2])||1;for(let j=0;j<3;j++)out.n[o*3+j]/=l;}
   // the skirt
   let rx=0,z0=9,z1=-9;for(let v=0;v<n;v++){const y=P[v*3+1],x=Math.abs(P[v*3]);if(!body[v]||Math.abs(y-.98)>.06||x>.3)continue;rx=Math.max(rx,x);z0=Math.min(z0,P[v*3+2]);z1=Math.max(z1,P[v*3+2]);}
   const zc=(z0+z1)/2,rz=(z1-z0)/2+.03;rx+=.03;const K=28,R=8,LL=bi('upperleg01.L'),LR=bi('upperleg01.R'),KL=bi('lowerleg01.L'),KR=bi('lowerleg01.R'),RT=bi('root'),rings=[],hem=kind.short?.36:.085;
   for(let j=0;j<=R;j++){const t=j/R,y=1.07+(hem-1.07)*t,row=[];for(let k=0;k<=K;k++){const a=k/K*6.28318,fold=1+.055*t*Math.sin(a*9+1)+.03*t*Math.sin(a*5),x=Math.sin(a)*(rx+(.29-rx)*Math.pow(t,.8))*fold,z=zc+Math.cos(a)*(rz+(.27-rz)*Math.pow(t,.8))*fold,s=t*.72*Math.min(1,Math.abs(x)/(.45*rx)),kn=clamp((t-.45)*1.4,0,.62);
     const dr=Math.cos(a*9+1)*.5*t;row.push(add(x,y,z,Math.sin(a)-Math.cos(a)*dr,.14,Math.cos(a)+Math.sin(a)*dr,[RT,x>0?LL:LR,x>0?KL:KR,0],[1-s,s*(1-kn),s*kn,0],1));}rings.push(row);}
   const strip=rows=>{for(let j=0;j<rows.length-1;j++)for(let k=0;k<rows[j].length-1;k++){const a=rows[j][k],b=rows[j+1][k],c=rows[j][k+1],d=rows[j+1][k+1];out.i.push(a,b,c,c,b,d);}};strip(rings);
   // the waist fills out to the sash, or the sash would stand off like a hoop when somebody leans
   for(let v=0;v<n;v++){const o=covered[v];if(o<0||arms.has(v)||P[v*3+1]>1.36)continue;const x=out.p[o*3],z=out.p[o*3+2]-zc,l=Math.hypot(x/rx,z/rz)||1,h=clamp((P[v*3+1]-1.1)/.26,0,1),k=1-h*h*(3-2*h),want=1.02;if(l<want&&l>.2){const m=1+(want/l-1)*k;out.p[o*3]=x*m;out.p[o*3+2]=z*m+zc;}}
   const S1=bi('spine03'),band=[];for(const [y,o] of [[1.115,.012],[1.11,.026],[1.05,.028],[1.045,.012]]){const row=[];for(let k=0;k<=K;k++){const a=k/K*6.28318;row.push(add(Math.sin(a)*(rx+o),y,zc+Math.cos(a)*(rz+o),Math.sin(a),.1,Math.cos(a),[RT,S1,0,0],[.35,.65,0,0],2));}band.push(row);}strip(band);
   // the head: a hood, a head cloth or a straw hat
   let hx=0,hz0=9,hz1=-9,top=0;for(let v=0;v<n;v++){if(!head[v])continue;const x=Math.abs(P[v*3]),y=P[v*3+1],z=P[v*3+2];if(y<1.48||x>.2)continue;hx=Math.max(hx,x);hz0=Math.min(hz0,z);hz1=Math.max(hz1,z);top=Math.max(top,y);}
   const hc=(hz0+hz1)/2,hr=Math.max(hx,(hz1-hz0)/2)+.012,HB=bi('head');
   // A cowl of its own cloth, measured over the head and the hair that lies on it: rows from the shoulders to the crown,
   // open in front of the face, so no strand can break through (a copy of the hair's cards came out in shreds).
   if(kind.head==='hood'){
    const own=[];{const q=geo.groups[1],seen=new Set();for(let i=q.start;i<q.start+q.count;i++)seen.add(I[i]);for(const v of seen)if(P[v*3+1]>1.44&&Math.abs(P[v*3])<.24)own.push(v);}
    const crown=own.reduce((m,v)=>Math.max(m,P[v*3+1]),0),mid=own.filter(v=>P[v*3+1]>1.56),zf=mid.reduce((m,v)=>Math.max(m,P[v*3+2]),-9),zb=mid.reduce((m,v)=>Math.min(m,P[v*3+2]),9),c0=(zf+zb)/2,HR=16,HK=26,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
    const gap=y=>.3+.72*ss(1.47,1.56,y)-1.02*ss(crown-.105,crown-.04,y),rows=[];
    for(let j=0;j<=HR;j++){const t=j/HR,y=t<.25?1.385+(1.5-1.385)*t*4:1.5+(crown+.05-1.5)*Math.sin((t-.25)/.75*1.5708);
     let ex=.075,eb=.08,ef=.075;for(const v of own)if(Math.abs(P[v*3+1]-y)<.034){ex=Math.max(ex,Math.abs(P[v*3]));eb=Math.max(eb,c0-P[v*3+2]);ef=Math.max(ef,P[v*3+2]-c0);}
     let far=1;for(const v of own)if(Math.abs(P[v*3+1]-y)<.034){const x=P[v*3],z=P[v*3+2]-c0,a=Math.atan2(Math.abs(x),z);if(a>gap(y)*.8)far=Math.max(far,Math.hypot(x/ex,z/(z<0?eb:ef)));}
     rows.push({y,ex:ex*far,eb:eb*far,ef:ef*far});}
    // an even shape: each row at least as full as its neighbours nearly are, then smoothed; the crown closes over
    for(const k of ['ex','eb','ef']){const a=rows.map(r=>r[k]),b=a.map((v,j)=>Math.max(v,(a[j-1]??0)*.94,(a[j+1]??0)*.94));rows.forEach((r,j)=>{r[k]=(b[Math.max(0,j-1)]+2*b[j]+b[Math.min(HR,j+1)])/4;});}
    const full=rows.reduce((m,r)=>({ex:Math.max(m.ex,r.ex),eb:Math.max(m.eb,r.eb),ef:Math.max(m.ef,r.ef)}),{ex:0,eb:0,ef:0}),NK=bi('neck01'),SP=bi('spine01'),grid=[],TOP=crown+.05;
    // the round of the crown, as wide as whatever stands furthest out of it needs
    let wide=1;for(const v of own){const y=P[v*3+1],u=(y-1.6)/(TOP-1.6);if(u<=0)continue;const d=Math.sqrt(1-u*u),z=P[v*3+2]-c0;if(z>0&&Math.abs(P[v*3])<z)continue;wide=Math.max(wide,Math.hypot(P[v*3]/((full.ex+.01)*d),z/((z<0?full.eb:full.ef)+.01)/d));}wide=Math.min(1.22,wide);const X0=(full.ex+.02)*wide,B0=(full.eb+.026)*wide,F0=(full.ef+.014)*wide;
    rows.forEach((r,j)=>{const low=1-ss(1.385,1.52,r.y),up=clamp((r.y-1.6)/(TOP-1.6),0,1),dome=j===HR?0:Math.sqrt(Math.max(0,1-up*up)),row=[],g0=Math.max(0,gap(r.y));
     const fx=up>0?X0*dome:r.ex+(X0-full.ex)*ss(1.5,1.6,r.y)+.022*(1-ss(1.5,1.6,r.y)),fb=up>0?B0*dome:r.eb+(B0-full.eb)*ss(1.5,1.6,r.y)+.03*(1-ss(1.5,1.6,r.y)),ff=up>0?F0*dome:r.ef+(F0-full.ef)*ss(1.5,1.6,r.y)+.016*(1-ss(1.5,1.6,r.y));
     for(let k=0;k<=HK;k++){const e=k/HK*2-1,a=e*(3.14159-g0),brim=ss(.82,1,Math.abs(e))*ss(1.5,1.58,r.y)*(1-up*.4),x=Math.sin(a)*(fx*(1-low)+.205*low)*(1+.05*brim),back=Math.cos(a),z=c0-back*((back>0?fb:ff)*(1-low)+(back>0?.15:.135)*low)+.022*brim-.012*Math.sin(up*3.14)+(low>0?.004*Math.sin(a*7)*low:0);row.push([x,r.y+.012*brim*up-.03*low*Math.abs(Math.sin(a)),z]);}
     grid.push(row);});
    const at=(j,k)=>grid[clamp(j,0,HR)][clamp(k,0,HK)],ids=grid.map((row,j)=>row.map((p,k)=>{const u=at(j,k+1).map((v,q)=>v-at(j,k-1)[q]),w=at(j+1,k).map((v,q)=>v-at(j-1,k)[q]);let nn=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...nn);if(l<1e-7||j===HR)nn=[0,1,0];else if(nn[0]*p[0]+nn[1]*(p[1]-1.58)*.3+nn[2]*(p[2]-c0)<0)nn=nn.map(v=>-v);
     const h=ss(1.44,1.54,p[1]),nk=(1-h)*.45;return add(...p,...nn,[HB,NK,SP,0],[h,nk,1-h-nk,0],1);}));
    for(let j=0;j<HR;j++)for(let k=0;k<HK;k++){const a=ids[j][k],b=ids[j+1][k],c=ids[j][k+1],d=ids[j+1][k+1];out.i.push(a,b,c,c,b,d);}
   }
   if(kind.head==='hat'){const rows=[];for(const [r,y] of [[hr+.15,-.015],[hr+.145,0],[hr+.03,.045],[hr*.72,.1],[hr*.3,.145],[0,.155]]){const row=[];for(let k=0;k<=20;k++){const a=k/20*6.28318;row.push(add(Math.sin(a)*r,top-.085+y,hc+Math.cos(a)*r,Math.sin(a)*.5,1,Math.cos(a)*.5,[HB,0,0,0],[1,0,0,0],3));}rows.push(row);}for(let j=0;j<rows.length-1;j++)for(let k=0;k<20;k++){const a=rows[j][k],b=rows[j+1][k],c=rows[j][k+1],d=rows[j+1][k+1];out.i.push(a,c,b,c,d,b);}}
   // what the robe hides is not drawn at all
   const keep=[];for(let k=0;k<I.length;k+=3){const a=I[k],b=I[k+1],c=I[k+2],hid=v=>body[v]&&(covered[v]>=0&&P[v*3+1]<1.42&&Math.abs(P[v*3])<wristX*.93||!kind.short&&w(v,LEG)>.6&&P[v*3+1]>.2);if(!(hid(a)&&hid(b)&&hid(c)))keep.push(a,b,c);}
   return {out,keep,n};
  }
  // Merge vertices on a grid: the light copy for far people.
  function lighten(g,cell){const P=g.p,map=new Map(),re=new Int32Array(P.length/3),firsts=[];for(let v=0;v<re.length;v++){const k=(Math.round(P[v*3]/cell)+','+Math.round(P[v*3+1]/cell)+','+Math.round(P[v*3+2]/cell)+','+(g.m[v]>0?1:0));let i=map.get(k);if(i===undefined){i=firsts.length;firsts.push(v);map.set(k,i);}re[v]=i;}
   const idx=[];for(let k=0;k<g.i.length;k+=3){const a=re[g.i[k]],b=re[g.i[k+1]],c=re[g.i[k+2]];if(a!==b&&b!==c&&a!==c)idx.push(a,b,c);}
   const take=(a,s)=>{const o=new Float32Array(firsts.length*s);firsts.forEach((v,i)=>{for(let k=0;k<s;k++)o[i*s+k]=a[v*s+k];});return o;};
   return {p:take(g.p,3),n:take(g.n,3),uv:take(g.uv,2),si:take(g.si,4),sw:take(g.sw,4),m:take(g.m,1),i:idx};}

  const CLOTH=`
   float vpH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   vec3 vpCloth(vec3 c,vec3 q,float m){float weave=.93+.1*vpH(floor(q*vec3(160.,160.,160.)));float low=1.-smoothstep(.08,.5,q.y);c*=weave*(1.-.28*low);if(m>2.5)c=vec3(.62,.47,.24)*(.8+.35*step(.5,fract(q.y*60.+q.x*4.)));return c;}
`;
  // Instanced material: skinned from the bone texture, robe dyed per person.
  function crowdMaterial(map,bones,count,light){
   const mat=new T.MeshLambertMaterial({map,alphaTest:.45,side:T.DoubleSide}),u={uBones:{value:bones},uT:time};
   const head=`uniform sampler2D uBones;uniform float uT;attribute vec4 aSi;attribute vec4 aSw;attribute float aM;attribute vec4 iA;attribute vec4 iB;attribute float iK;attribute vec3 iC;attribute vec3 iD;varying float vM;varying vec3 vC;varying vec3 vD;varying vec3 vQ;
    mat4 vpB(int f,int b){vec4 x=texelFetch(uBones,ivec2(b*3,f),0),y=texelFetch(uBones,ivec2(b*3+1,f),0),z=texelFetch(uBones,ivec2(b*3+2,f),0);return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.);}
    mat4 vpF(int f){${light?'return vpB(f,int(aSi.x));':'return vpB(f,int(aSi.x))*aSw.x+vpB(f,int(aSi.y))*aSw.y+vpB(f,int(aSi.z))*aSw.z+vpB(f,int(aSi.w))*aSw.w;'}}
    mat4 vpP(vec4 a){float f=mod(uT*a.z+a.w,a.y),f0=floor(f);${light?'return vpF(int(a.x+f0));':'float k=f-f0;return vpF(int(a.x+f0))*(1.-k)+vpF(int(a.x+mod(f0+1.,a.y)))*k;'}}\n`;
   const skin=`mat4 vpM=vpP(iA);${light?'':'if(iK<1.)vpM=vpP(iB)*(1.-iK)+vpM*iK;'}\n`;
   const edit=(sh,depth)=>{Object.assign(sh.uniforms,u);sh.vertexShader=head+sh.vertexShader.replace('#include <beginnormal_vertex>',skin+'vec3 objectNormal=mat3(vpM)*normal;').replace('#include <begin_vertex>',(depth?skin:'')+'vec3 transformed=(vpM*vec4(position,1.)).xyz;vM=aM;vC=iC;vD=iD;vQ=position;');
    if(!depth)sh.fragmentShader='varying float vM;varying vec3 vC;varying vec3 vD;varying vec3 vQ;\n'+CLOTH+sh.fragmentShader.replace('#include <map_fragment>',`
     if(vM<.5){
      #include <map_fragment>
     }else diffuseColor.rgb=vpCloth(vM<1.5?vC:vD,vQ,vM);`);
    else sh.fragmentShader='varying float vM;varying vec3 vC;varying vec3 vD;varying vec3 vQ;\n'+sh.fragmentShader;};
   mat.onBeforeCompile=sh=>edit(sh,false);mat.customProgramCacheKey=()=>'valley-crowd'+light;
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','');edit(sh,true);};depth.customProgramCacheKey=()=>'valley-crowd-depth'+light;
   return {mat,depth};
  }
  function crowdMesh(g,map,bones,light,name){
   const geo=new T.BufferGeometry(),F=(a,s)=>new T.BufferAttribute(a instanceof Float32Array?a:new Float32Array(a),s);
   geo.setAttribute('position',F(g.p,3));geo.setAttribute('normal',F(g.n,3));geo.setAttribute('uv',F(g.uv,2));geo.setAttribute('aSi',F(g.si,4));geo.setAttribute('aSw',F(g.sw,4));geo.setAttribute('aM',F(g.m,1));geo.setIndex(g.i);geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2);
   const at={};for(const [k,s] of [['iA',4],['iB',4],['iK',1],['iC',3],['iD',3]]){at[k]=new T.InstancedBufferAttribute(new Float32Array(CAP*s),s);at[k].setUsage(T.DynamicDrawUsage);geo.setAttribute(k,at[k]);}
   const {mat,depth}=crowdMaterial(map,bones,CAP,light),m=new T.InstancedMesh(geo,mat,CAP);m.customDepthMaterial=depth;m.castShadow=true;m.receiveShadow=!light;m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.name=name;group.add(m);return {mesh:m,at,tris:g.i.length/3};
  }
  const loadImage=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;});
  async function dress(id,n){
   await RB.load(id);const holder=new T.Group(),built=RB.build(T,id,{character:id,height:175,weight:72},holder),body=holder.children.find(c=>c.isSkinnedMesh),geo=body.geometry,sk=body.skeleton;holder.updateMatrixWorld(true);
   const rig=rigOf(sk.bones,sk,holder),style={head:['hood','cloth','hat','hood','cloth','hat','cloth','hood'][n%8],short:false},cut=tailor(geo,sk,style);
   // bone matrices for every frame of every pose
   const poses={};let frames=0;for(const [k,[list,len]] of Object.entries(POSES)){const c=list.find(x=>A.has(x));poses[k]={start:frames,len,period:c?A.duration(c):1};frames+=len;}
   const W=sk.bones.length*3,data=new Float32Array(W*frames*4),m=new T.Matrix4();
   for(const [k,p] of Object.entries(poses)){const span=k==='kneel'?Math.PI*2/1.05:p.period;p.period=span;for(let f=0;f<p.len;f++){strike(rig,k,f/p.len*span);holder.updateMatrixWorld(true);
     for(let b=0;b<sk.bones.length;b++){m.multiplyMatrices(sk.bones[b].matrixWorld,sk.boneInverses[b]);const e=m.elements,o=((p.start+f)*W+b*3)*4;data[o]=e[0];data[o+1]=e[4];data[o+2]=e[8];data[o+3]=e[12];data[o+4]=e[1];data[o+5]=e[5];data[o+6]=e[9];data[o+7]=e[13];data[o+8]=e[2];data[o+9]=e[6];data[o+10]=e[10];data[o+11]=e[14];}}}
   const bones=new T.DataTexture(data,W,frames,T.RGBAFormat,T.FloatType);bones.needsUpdate=true;await nextFrame();
   // one atlas for body, head and hair
   const mats=geo.groups.map(g=>body.material[g.materialIndex].name.replace('Rocketbox ','')),SL=mats.length,base=RB.thumb(id).replace(/thumb\.webp.*$/,''),ver=(RB.thumb(id).match(/\?v=[^&]*/)||[''])[0],imgs=await Promise.all(mats.map(k=>loadImage(base+k+'.webp'+ver)));
   const cv=document.createElement('canvas');cv.width=slot*SL;cv.height=slot;const cx=cv.getContext('2d');imgs.forEach((im,i)=>{if(im)cx.drawImage(im,i*slot,0,slot,slot);});const atlas=new T.CanvasTexture(cv);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
   // body vertices (split where atlas slots meet) and the robe, in one mesh
   const P=geo.attributes.position.array,N=geo.attributes.normal.array,U=geo.attributes.uv.array,SI=geo.attributes.skinIndex.array,SW=geo.attributes.skinWeight.array,I=geo.index.array,g={p:[],n:[],uv:[],si:[],sw:[],m:[],i:[]},map=new Map(),slotOf=new Int8Array(I.length/3);
   geo.groups.forEach((q,s)=>{for(let k=q.start/3;k<(q.start+q.count)/3;k++)slotOf[k]=s;});const triOf=new Map();for(let k=0;k<I.length;k+=3)triOf.set(I[k]+','+I[k+1]+','+I[k+2],slotOf[k/3]);
   for(let k=0;k<cut.keep.length;k+=3){const s=triOf.get(cut.keep[k]+','+cut.keep[k+1]+','+cut.keep[k+2]);if(style.head==='hood'&&s===2)continue;for(let c=0;c<3;c++){const v=cut.keep[k+c],key=v*4+s;let i=map.get(key);if(i===undefined){i=g.m.length;map.set(key,i);g.p.push(P[v*3],P[v*3+1],P[v*3+2]);g.n.push(N[v*3],N[v*3+1],N[v*3+2]);g.uv.push((s+clamp(U[v*2],.002,.998))/SL,U[v*2+1]);for(let w=0;w<4;w++){g.si.push(SI[v*4+w]);g.sw.push(SW[v*4+w]);}g.m.push(0);}g.i.push(i);}}
   const base0=g.m.length,o=cut.out;g.p.push(...o.p);g.n.push(...o.n);for(let i=0;i<o.m.length;i++)g.uv.push(0,0);g.si.push(...o.si);g.sw.push(...o.sw);g.m.push(...o.m);for(const i of o.i)g.i.push(i+base0);
   const full=crowdMesh(g,atlas,bones,false,'Valley people: '+id),far=crowdMesh(lighten(g,.038),atlas,bones,true,'Valley people, far: '+id);
   const robe=new T.BufferGeometry();robe.setAttribute('position',new T.Float32BufferAttribute(o.p,3));robe.setAttribute('normal',new T.Float32BufferAttribute(o.n,3));robe.setAttribute('skinIndex',new T.Uint16BufferAttribute(o.si,4));robe.setAttribute('skinWeight',new T.Float32BufferAttribute(o.sw,4));robe.setAttribute('aM',new T.Float32BufferAttribute(o.m,1));robe.setIndex(o.i);
   geo.dispose();
   kinds[n]={id,female:FEMININE.has(id),poses,full,far,robe,keep:cut.keep,hood:style.head==='hood',hairStart:geo.groups[2]?.start??1e9};
  }
  const ready=(async()=>{await A.load();for(let n=0;n<ids.length;n++){try{await dress(ids[n],n);}catch(e){console.warn('Follower '+ids[n]+' could not be dressed:',e.message);}if(n===1)api.first?.();}})();

  // ---- the nearest few, as real characters
  const actors=[],robeMaterial=()=>{const m=new T.MeshLambertMaterial({side:T.DoubleSide}),u={rC:{value:new T.Color()},rD:{value:new T.Color()}};m.userData.u=u;m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader='attribute float aM;varying float vM;varying vec3 vQ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;vQ=position;');sh.fragmentShader='varying float vM;varying vec3 vQ;uniform vec3 rC;uniform vec3 rD;\n'+CLOTH+sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb=vpCloth(vM<1.5?rC:rD,vQ,vM);');};m.customProgramCacheKey=()=>'valley-robe';return m;};
  function actor(kind){let a=actors.find(q=>q.kind===kind&&!q.who);if(a)return a;if(actors.length>=NEAR*2)a=actors.find(q=>!q.who);if(a){remove(a);}
   const model=root.GardenCharacter.create(T,{character:kind.id,height:175,weight:72});if(!model.skeleton)return null;
   // This page poses the skeleton itself (one clip and a crossfade), so the shared motion layer stands aside.
   root.GardenCharacterMotion?.bodies.delete(model);const host=new T.Group();host.add(model.root);group.add(host);const body=model.root.children.find(c=>c.isSkinnedMesh);
   if(body){const g=body.geometry,idx=g.index;const keep=kind.keep;// the same hidden triangles as the crowd
    const src=idx.array,out=[],groups=[];const has=new Set();for(let k=0;k<keep.length;k+=3)has.add(keep[k]+','+keep[k+1]+','+keep[k+2]);for(const q of g.groups){const s=out.length;for(let k=q.start;k<q.start+q.count;k+=3){if(kind.hood&&q.materialIndex===2)continue;if(has.has(src[k]+','+src[k+1]+','+src[k+2]))out.push(src[k],src[k+1],src[k+2]);}groups.push([s,out.length-s,q.materialIndex]);}
    g.setIndex(out);g.clearGroups();for(const q of groups)g.addGroup(...q);body.castShadow=true;body.receiveShadow=true;}
   const robe=new T.SkinnedMesh(kind.robe,robeMaterial());robe.frustumCulled=false;robe.castShadow=true;robe.receiveShadow=true;model.root.add(robe);robe.bind(model.skeleton,new T.Matrix4());
   a={kind,model,host,robe,rig:rigOf(model.skeleton.bones,model.skeleton,model.root),who:0,pose:'',t:0,mix:1,from:null,fromRoot:new T.Vector3()};actors.push(a);return a;}
  function remove(a){actors.splice(actors.indexOf(a),1);a.host.removeFromParent();a.robe.material.dispose();a.model.skeleton?.dispose();for(const c of a.model.root.children)if(c.isSkinnedMesh&&c!==a.robe)c.geometry.dispose();}

  const seen=new Map(),M=new T.Matrix4(),E=new T.Euler(0,0,0,"YXZ"),P3=new T.Vector3(),S3=new T.Vector3(),C=new T.Color(),D=new T.Color(),grey=colour(GREY),robes=ROBES.map(colour),trims=TRIM.map(colour),shown=[];let nearIds=new Set();
  const stools=new T.InstancedMesh(new T.CylinderGeometry(.14,.155,.24,10),new T.MeshLambertMaterial({color:'#7b5a3c'}),CAP);stools.count=0;stools.castShadow=true;stools.frustumCulled=false;group.add(stools);
  function update(sim,camera,t,dt){
   time.value=t;const cam=camera.position,live=kinds.filter(Boolean);for(const k of live)k.full.n=k.far.n=0;if(!live.length)return;shown.length=0;let seats=0;
   const raid=sim.state.raid,all=raid?[...sim.state.followers,...raid.raiders.filter(r=>!r.gone)]:sim.state.followers;
   for(const f of all){
    let v=seen.get(f.id);if(!v){v={x:f.x,y:0,z:f.z,yaw:f.yaw,pose:'',k:1,a:[0,1,0,0],b:[0,1,0,0],col:f.god==='quiet'?1:0,tilt:0,size:1};seen.set(f.id,v);}v.at=t;
    const kind=kinds[f.body%ids.length]||live[f.body%live.length];
    // follow the simulation smoothly (far people move in steps there)
    const x0=v.x,z0=v.z,yaw0=v.yaw;
    const k=f.held||f.fall?1:Math.min(1,dt*9),jump=Math.hypot(f.x-v.x,f.z-v.z)>9;v.x+=(f.x-v.x)*(jump?1:k);v.z+=(f.z-v.z)*(jump?1:k);const gy=f.held||f.fall?f.y:f.up?Math.max(0,height(f.x,f.z))+f.up:Math.max(.02,height(v.x,v.z));v.y+=(gy-v.y)*(jump||f.held||f.fall?1:Math.min(1,dt*14));
    let d=(f.yaw-v.yaw)%6.2832;if(d>3.1416)d-=6.2832;if(d<-3.1416)d+=6.2832;v.yaw+=d*Math.min(1,dt*8);v.col+=((f.god==='quiet'?1:f.drift?.45:0)-v.col)*Math.min(1,dt*1.2);v.f=f;v.size=f.raider?1.04:sim.folk?sim.folk.size(f):1;
    // How they really move on screen: the stride keeps time with the ground covered, the body leans into its pace and
    // banks into a turn (the simulation's steps are eased here, so a fixed cadence slid the feet).
    if(dt>0){const e=Math.min(1,dt*6),sp=jump?0:Math.hypot(v.x-x0,v.z-z0)/dt;let dy=(v.yaw-yaw0)%6.2832;if(dy>3.1416)dy-=6.2832;if(dy<-3.1416)dy+=6.2832;
     const was=v.sp||0;v.sp=was+(sp-was)*e;v.acc=(v.acc||0)+((v.sp-was)/dt-(v.acc||0))*e;v.turn=(v.turn||0)+(dy/dt-(v.turn||0))*e;
     v.lean=clamp(v.sp*.025+v.acc*.02,-.12,.2);v.bank=clamp(-v.turn*.045*Math.min(1,v.sp),-.14,.14);}
    if(f.inside||f.away){v.hidden=true;continue;}v.hidden=false;
    const name=poseName(f,kind.female),p=kind.poses[name];if(name!==v.pose||v.kind!==kind){v.b=v.a;v.a=[p.start,p.len,name==='lie'?0:p.len/p.period*POSES[name][2]*(f.pace||1),f.id*7.3%p.len];v.k=v.pose?0:1;v.pose=name;v.kind=kind;v.since=t;v.gait=1;}
    {const stride=name==='run'?3.3:name==='walk'||name==='walkF'||name==='carry'?1.32*POSES[name][2]:0;
     if(stride){const g=clamp((v.sp||0)/stride,.45,1.7);if(Math.abs(g-v.gait)>v.gait*.1){const base=p.len/p.period*POSES[name][2]*(f.pace||1),r=base*g,fr=t*v.a[2]+v.a[3];v.a=[v.a[0],v.a[1],r,((fr-t*r)%p.len+p.len)%p.len];v.gait=g;}}}
    v.k=Math.min(1,v.k+dt*4.5);v.dist=Math.hypot(v.x-cam.x,v.y+1-cam.y,v.z-cam.z);v.who=f.id;shown.push(v);
    C.copy(robes[f.tint%robes.length]).lerp(grey,v.col);D.copy(trims[f.tint%trims.length]).lerp(grey,v.col*.8);if(f.god==='raid'){C.set('#6e2f24').offsetHSL(0,0,(f.tint%3-1)*.035);D.set('#2c2420');}if(f.sick>0){C.lerp(colour('#7e8a55'),.35);}v.c=[C.r,C.g,C.b];v.d=[D.r,D.g,D.b];v.tilt+=((f.held?.35:f.fall?.9:0)-v.tilt)*Math.min(1,dt*6);
    if(name==='sit'&&seats<CAP){M.makeScale(v.size,v.size,v.size).setPosition(v.x-Math.sin(v.yaw)*.02,v.y+.11*v.size,v.z-Math.cos(v.yaw)*.02);stools.setMatrixAt(seats++,M);}
   }
   stools.count=seats;up(stools.instanceMatrix,seats);
   for(const [id,v] of seen)if(v.at!==t){const a=actors.find(q=>q.who===id);if(a){a.who=0;a.host.visible=false;}seen.delete(id);}
   // who gets a real body: the nearest, with a little loyalty so they do not flicker in and out
   const close=shown.filter(v=>v.dist<reach*(nearIds.has(v.who)?1.15:1)).sort((a,b)=>a.dist*(nearIds.has(a.who)?.85:1)-b.dist*(nearIds.has(b.who)?.85:1)).slice(0,NEAR);nearIds=new Set(close.map(v=>v.who));
   for(const a of actors)if(a.who&&!nearIds.has(a.who)){a.who=0;a.host.visible=false;}
   let made=0;for(const v of close){let a=actors.find(q=>q.who===v.who);if(!a){if(made)continue;made++;a=actor(v.kind);if(!a)continue;a.who=v.who;a.pose=v.pose;a.mix=1;a.host.visible=true;}v.actor=a;act(a,v,t,dt);}
   for(const v of shown){if(nearIds.has(v.who)&&actors.some(a=>a.who===v.who))continue;const L=v.dist<crisp?v.kind.full:v.kind.far,i=L.n++;if(i>=CAP)continue;
    E.set(v.tilt+(v.lean||0),v.yaw,v.tilt*.5*Math.sin(t*3+v.who)+(v.bank||0));M.compose(P3.set(v.x,v.y,v.z),Q.setFromEuler(E),S3.setScalar(v.size));L.mesh.setMatrixAt(i,M);const at=L.at;at.iA.array.set(v.a,i*4);at.iB.array.set(v.b,i*4);at.iK.array[i]=v.k;at.iC.array.set(v.c,i*3);at.iD.array.set(v.d,i*3);}
   for(const k of live)for(const L of [k.full,k.far]){L.mesh.count=Math.min(L.n,CAP);if(L.mesh.count){up(L.mesh.instanceMatrix,L.mesh.count);for(const q of Object.values(L.at))up(q,L.mesh.count);}}
  }
  const hold=[];
  function act(a,v,t,dt){
   if(a.pose!==v.pose){a.from=a.rig.bones.map(b=>b.quaternion.clone());a.fromRoot.copy(a.rig.by.root.position);a.mix=0;a.pose=v.pose;}a.mix=Math.min(1,a.mix+dt*4);
   const p=v.kind.poses[v.pose],ct=(t*v.a[2]+v.a[3])/p.len*p.period;strike(a.rig,v.pose,ct);
   if(a.mix<1&&a.from){const k=a.mix*a.mix*(3-2*a.mix);a.rig.bones.forEach((b,i)=>{hold[i]??=new T.Quaternion();hold[i].copy(b.quaternion);b.quaternion.copy(a.from[i]).slerp(hold[i],k);});a.rig.by.root.position.lerpVectors(a.fromRoot,V.copy(a.rig.by.root.position),k);}
   a.host.position.set(v.x,v.y,v.z);a.host.scale.setScalar(v.size);a.host.rotation.set(v.tilt+(v.lean||0),v.yaw,v.tilt*.5*Math.sin(t*3+v.who)+(v.bank||0),'YXZ');const u=a.robe.material.userData.u;u.rC.value.setRGB(...v.c);u.rD.value.setRGB(...v.d);
  }
  // The follower under a ray: the closest body axis within arm's reach of it, wider for a finger.
  const seg0=new T.Vector3(),seg1=new T.Vector3(),on=new T.Vector3();
  function pick(ray,slack=.55){let best=null,bd=1e9;for(const v of shown){seg0.set(v.x,v.y+.15,v.z);seg1.set(v.x,v.y+1.7,v.z);const d=Math.sqrt(ray.distanceSqToSegment(seg0,seg1,on));const lim=slack+v.dist*.006;if(d<lim&&d+v.dist*.002<bd){bd=d+v.dist*.002;best=v.who;}}return best;}
  const api={group,ready,first:null,update,pick,headOf(id,out){const v=seen.get(id);if(!v||v.hidden)return null;return out.set(v.x,v.y+2.05,v.z);},visible:id=>{const v=seen.get(id);return !!v&&!v.hidden;},
   inspect:()=>({kinds:kinds.filter(Boolean).length,actors:actors.filter(a=>a.who).map(a=>({who:a.who,pose:a.pose,style:a.model.root.userData.characterStyle})),full:kinds.reduce((s,k)=>s+(k?.full.mesh.count||0),0),far:kinds.reduce((s,k)=>s+(k?.far.mesh.count||0),0),tris:kinds.filter(Boolean).map(k=>[k.full.tris,k.far.tris])})};
  return api;
 };
})(window);
