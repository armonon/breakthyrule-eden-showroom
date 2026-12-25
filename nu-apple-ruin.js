'use strict';
// NU APPLE RUIN: what the residents build can be blown up, and they build it again. Rockets, charges and grenades reach it
// through the landmarks' breaker (district.breaker.listeners); it breaks through a breaker of its own with smaller cells
// (landmark-breaker.js). Made by nu-apple-build.js, which draws the works while they are whole:
//   createNuAppleRuin({T, district, group, mobile, materials, find, models, ask, meshes, solid, day, stand})
//     find(site)  the drawn work: {w, y, by, i, solids, limit, hide(on)}     solid()  the collision has changed
//     stand(w)  how far on the city itself has it, 0..1; stand.list()  all of them
//   .at(site)  null while it is whole, else {part, solids}     .update(t)     .follow(list)     .installed()     .gone(site)
// How it goes: the first blast in reach copies the work's own triangles out of its part of town (nothing is modelled
// again; the storeys' floors, papered walls and furniture that were kept unseen come along), long triangles are cut to
// the size of a cell, and the breaker does the rest: holes, falling walls, a house tipping over into the street if there
// is room. Its lamps go out once it is badly hurt. When it has been quiet for a while the crew comes: what lies about is
// cleared, scaffolding goes up, and a hurt building is mended from the foot up while one that fell is laid again piece by
// piece. This is each visitor's own page: the city on the server only hears who did it (report 'wreck').
(function(root){
root.createNuAppleRuin=function({T,district,group,mobile,materials:M,find,models,ask,meshes,solid,stand}){
 const W=root.NuAppleWorks,main=district.breaker;if(!main?.listeners||!root.createLandmarkBreaker)return null;
 const CELL=.9,QUIET=16,works=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z),hooks=()=>district.breakerHooks||{};
 const HITS={townhouse:l=>3+l,clubhouse:l=>2+l,shrine:()=>2,bandstand:()=>2,tramstop:()=>1.4,stall:()=>1,garden:()=>2},SECONDS={townhouse:l=>50+l*20,clubhouse:l=>50+l*15,shrine:()=>45,bandstand:()=>45,tramstop:()=>35,stall:()=>30,garden:()=>45};
 const RUBBLE={townhouse:0x9a6a52,clubhouse:0x8a5a44,shrine:0x9c9484,bandstand:0x8f8878,stall:0x7a5a3a,tramstop:0x6a6a62,garden:0x7d5f42};
 const brk=root.createLandmarkBreaker({T,phone:mobile,cell:CELL,onChange:st=>{const R=works.get(st.id);if(R){R.solids=null;touched=true;}},
  hurt:(...a)=>hooks().hurt?.(...a),sound:(...a)=>hooks().sound?.(...a),draw:()=>hooks().draw?.()});
 // What lies about afterwards: broken brick, or splintered board.
 const SHARD={townhouse:[.24,.085,.13],clubhouse:[.24,.085,.13],shrine:[.3,.12,.2],bandstand:[.7,.035,.11],stall:[.75,.03,.12],tramstop:[.5,.04,.12],garden:[.7,.035,.13]};
 // Dark panes for a house whose lamps are out.
 const dark=new T.MeshStandardMaterial({color:0x0d1216,roughness:.16,metalness:.1});dark.name='works dark glass';
 let touched=false,last=0,now=0,crewAt=0;

 // ------------------------------------------------------------------ taking a work out of its part of town
 // Its own corners and triangles, long ones halved until no edge is over L (an edge is cut by its own length alone, so
 // two triangles that share it are cut alike and no crack opens between them).
 const L=1.25;
 function cut(b,i,limit=Infinity,mat){const r=b.ranges[i];if(!r)return null;const [i0,i1,v0,v1]=r,end=Math.min(i1,limit);if(end<=i0)return null;
  let idx=Array.from(b.index.subarray(i0,end),k=>k-v0),n=v1-v0;const src=[['position',b.pos,3],['normal',b.nor,4,true],['uv',b.uv,2],['color',b.col,b.col instanceof Uint8Array?4:3,b.col instanceof Uint8Array],['aLamp',b.lamp,4,true],['aPane',b.pane,3],['aPaneSize',b.size,2]].filter(a=>a[1]),pos=Array.from(b.pos.subarray(v0*3,v1*3)),pairs=[];
  const far=(a,c)=>{const x=pos[a*3]-pos[c*3],y=pos[a*3+1]-pos[c*3+1],z=pos[a*3+2]-pos[c*3+2];return x*x+y*y+z*z>L*L;};
  for(let pass=0;pass<5;pass++){const mids=new Map(),out=[];let any=false;const mid=(a,c)=>{const key=a<c?a*1e6+c:c*1e6+a;let m=mids.get(key);if(m===undefined){m=n++;pairs.push(a,c);for(let q=0;q<3;q++)pos.push((pos[a*3+q]+pos[c*3+q])/2);mids.set(key,m);}return m;};
   for(let t=0;t<idx.length;t+=3){const a=idx[t],c=idx[t+1],d=idx[t+2],e=far(a,c),f=far(c,d),g=far(d,a),k=e+f+g;if(!k){out.push(a,c,d);continue;}any=true;
    if(k===3){const x=mid(a,c),y=mid(c,d),z=mid(d,a);out.push(a,x,z,x,c,y,z,y,d,x,y,z);}
    else if(k===1){if(e){const x=mid(a,c);out.push(a,x,d,x,c,d);}else if(f){const x=mid(c,d);out.push(a,c,x,a,x,d);}else{const x=mid(d,a);out.push(a,c,x,x,c,d);}}
    else if(!g){const x=mid(a,c),y=mid(c,d);out.push(x,c,y,a,x,y,a,y,d);}else if(!e){const y=mid(c,d),z=mid(d,a);out.push(y,d,z,a,c,y,a,y,z);}else{const x=mid(a,c),z=mid(d,a);out.push(a,x,z,x,c,d,x,d,z);}}
   idx=out;if(!any)break;}
  const g=new T.BufferGeometry(),old=v1-v0;for(const [name,a,s,norm] of src){const o=new a.constructor(n*s);o.set(a.subarray(v0*s,v1*s));for(let j=0;j<pairs.length;j+=2)for(let q=0;q<s;q++)o[(old+j/2)*s+q]=(o[pairs[j]*s+q]+o[pairs[j+1]*s+q])/2;g.setAttribute(name,new T.BufferAttribute(o,s,!!norm));}
  g.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(idx):new Uint16Array(idx),1));g.computeBoundingSphere();return g;}
 function join(list){if(list.length===1)return list[0];const g=new T.BufferGeometry(),n=list.map(q=>q.attributes.position.count),all=n.reduce((a,b)=>a+b,0);
  for(const name of Object.keys(list[0].attributes)){const A=list[0].attributes[name],o=new A.array.constructor(all*A.itemSize);let at=0;for(const q of list){o.set(q.attributes[name].array,at);at+=q.attributes[name].array.length;}g.setAttribute(name,new T.BufferAttribute(o,A.itemSize,A.normalized));}
  const idx=new (all>65535?Uint32Array:Uint16Array)(list.reduce((a,q)=>a+q.index.count,0));let at=0,v=0;list.forEach((q,i)=>{const a=q.index.array;for(let j=0;j<a.length;j++)idx[at+j]=a[j]+v;at+=a.length;v+=n[i];});g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();return g;}
 // Cutting one up takes some tens of milliseconds, too long for the frame of a blast. So the nearest within reach of a
 // rocket is made ready beforehand, a step a frame, and kept unseen until another is nearer.
 let made=null;
 const keysOf=F=>Object.keys(F.by).filter(k=>k!=='pool'&&k!=='pool~'&&F.by[k].ranges?.[F.i]);
 const piece=(F,key)=>cut(F.by[key],F.i,key.endsWith('~')?(F.limit?0:Infinity):F.limit?.(key));
 function ahead(){const v=root.edenCamera?.position;if(!v||works.size&&brk.inspect().chunks)return;if(now>=(ahead.at||0)||now<ahead.at-5){ahead.at=now+1;let best=null,d=mobile?26:42;for(const w of stand.list()){const s=W.site(w.site);if(!s||works.has(s.id))continue;const q=Math.hypot(v.x-s.x,v.z-s.z)-(made?.id===s.id?4:0);if(q<d){d=q;best=s.id;}}
   const F=best&&find(best);if(!F||F.limit){if(!best)made=forget();}else if(made?.id!==best||made.by!==F.by||made.i!==F.i){forget();made={id:best,by:F.by,i:F.i,todo:keysOf(F),got:new Map()};}}
  // (its part of town may have been drawn anew, or taken away, since the last step)
  if(!made||made.st)return;const F=find(made.id);if(!F||F.limit||F.by!==made.by||F.i!==made.i){forget();return;}
  if(made.todo.length){const k=made.todo.pop();made.got.set(k,piece(made,k));}else if(!made.g){made.g=body(F,made.id,made.got);made.g.visible=false;}else{made.site=siteOf(F,made.id);made.st=brk.prepare(made.site,made.g);if(!made.st)forget();}}
 function forget(){if(made?.g){group.remove(made.g);made.g.traverse(o=>o.geometry?.dispose());}else if(made)for(const g of made.got.values())g?.dispose();return made=null;}
 // Is there open street that way for something this tall to lie down in?
 const mine=o=>o.works||o.extra&&o[4]<.4;
 function room(s){return (dir,tall)=>{const side=Math.abs(dir.x)*s.d+Math.abs(dir.z)*s.w,reach=Math.abs(dir.x)*s.w/2+Math.abs(dir.z)*s.d/2;let bad=0,all=0;
  for(let a=1;a<tall-.5;a+=1.2)for(const l of [-.38,0,.38]){const x=s.x+dir.x*(reach+a)-dir.z*side*l,z=s.z+dir.z*(reach+a)+dir.x*side*l;all++;if(district.walls.some(o=>!mine(o)&&o[4]>1&&Math.abs(x-o[0])<o[2]/2+.1&&Math.abs(z-o[1])<o[3]/2+.1)||W.SITES.some(q=>q!==s&&q.size!=='roof'&&Math.abs(x-q.x)<q.w/2+.6&&Math.abs(z-q.z)<q.d/2+.6))bad++;}
  return bad<=all*.06;};}
 const label=w=>w.name||'the '+W.KINDS[w.kind].name;
 // Its broken self: a mesh a material, in pieces a cell can hold.
 function body(F,id,got){const g=new T.Group();g.name='Broken '+label(F.w);
  // Broken pieces are many and small: what differs only in its shine is one material here, so each is a few draws.
  const parts=new Map();for(const key of keysOf(F)){let mat=key.replace('~','');const geo=got?.has(key)?got.get(key):piece(F,key);if(!geo)continue;
   if(mat==='stone'||mat==='iron'){const c=M[mat].color,a=geo.attributes.color.array,k=[c.r,c.g,c.b].map(Math.sqrt);for(let j=0;j<a.length;j+=4)for(let q=0;q<3;q++)a[j+q]*=k[q];mat='trim';}
   (parts.get(mat)||parts.set(mat,[]).get(mat)).push(geo);}
  for(const [mat,geos] of parts){const geo=join(geos),key=mat;
   const m=new T.Mesh(geo,M[mat]);m.name='Broken '+key;m.userData.works=mat;m.castShadow=!['pane','glow','shade','sign','leaf'].includes(mat);m.receiveShadow=!['glow','shade'].includes(mat);if(mat==='shade'){m.userData.noBreak=true;m.renderOrder=1;}if(mat==='pane')m.renderOrder=3;m.userData.noBack=!['brick','plaster'].includes(mat);m.raycast=()=>{};m.matrixAutoUpdate=false;g.add(m);}
  group.add(g);g.updateMatrixWorld(true);return g;}
 function siteOf(F,id){const w=F.w,s=W.site(id),tall=!!W.storeys(w);return {id,x:s.x,z:s.z,w:s.w+1.6,d:s.d+1.6,floor:F.y,strikes:F.limit?.5:HITS[w.kind](w.level),color:RUBBLE[w.kind],name:label(w),shard:SHARD[w.kind],keep:tall?4:2,flat:!tall||!!F.limit,clear:tall?room(s):null};}
 // rise: a half-built one, with its scaffolding, instead of what the part of town has there.
 function take(id,rise=null){let F=find(id);if(!F)return null;if(rise){const n=new Map(rise.ms.map(m=>[m.userData.works,m.geometry.drawRange.count]));F={...F,by:rise.by,i:0,solids:rise.solids,limit:k=>n.get(k)??0};}const w=F.w,s=W.site(id),y=F.y;
  const m=!rise&&!F.limit&&made?.id===id&&made.by===F.by&&made.i===F.i?made:null;if(m)made=null;
  const g=m?.g||body(F,id,m?.got),R={id,w,s,y,g,F,phase:'hit',since:now,solidsWas:F.solids,solids:null,level:w.level,lost:0};g.visible=true;
  R.site=m?.site||siteOf(F,id);R.st=brk.place(R.site,g,m?.st);if(!R.st){group.remove(g);return null;}works.set(id,R);root.edenBaked?.registerStatic?.(g);F.hide(true);touched=true;return R;}
 // Everything as it was: the whole work is shown again by its part of town.
 function drop(R,show=true){works.delete(R.id);brk.remove(R.id);if(R.rise)lift(R);root.edenBaked?.unregisterStatic?.(R.g);group.remove(R.g);R.g.traverse(o=>o.geometry?.dispose());if(show)find(R.id)?.hide(false);city()?.crew?.(R.id,null);touched=true;}
 function lift(R){const g=R.rise.g;R.rise=null;root.edenBaked?.unregisterStatic?.(g);group.remove(g);g.traverse(o=>o.geometry?.dispose());}
 const city=()=>root.breakThyRuleShowroom?.garden?.()?.city||null;
 // The lamps go out: no more light worked into the walls, no bulbs, dark windows.
 function lightsOut(R){R.out=true;for(const m of R.g.children)off(m,m.userData.works);
  const mine=new Map(R.g.children.filter(m=>m.userData.works).map(m=>[m.geometry.attributes.position,m.userData.works]));group.getObjectByName('Landmark debris')?.traverse(o=>{const k=o.isMesh&&o.name!=='Broken stone'&&mine.get(o.geometry.attributes.position);if(k)off(o,k);});}
 function off(m,k){if(k==='glow')m.visible=false;else if(k==='glass')m.material=dark;if(m.geometry.attributes.aLamp)m.geometry.deleteAttribute('aLamp');}

 // ------------------------------------------------------------------ a blast
 const reaches=(s,y,h,p,r)=>Math.hypot(Math.max(0,Math.abs(p.x-s.x)-s.w/2-.7),Math.max(0,y-p.y,p.y-y-h),Math.max(0,Math.abs(p.z-s.z)-s.d/2-.7))<r;
 const heightOf=w=>W.height(w)?W.height(w)+2.2:w.kind==='bandstand'?6.4:w.kind==='shrine'?5:3.4;
 function blast(p,radius,power,{strike,quiet,player}={}){const r=radius*Math.max(.12,1-Math.pow(100/Math.max(101,power),1/1.3))+.35,hit=[];
  for(const w of stand.list()){const s=W.site(w.site);if(!s)continue;const F=works.get(s.id);if(F?.phase==='gone')continue;const y=F?.y??find(s.id)?.y;if(y==null||!reaches(s,y,heightOf(w),p,r))continue;
   let R=F;
   if(R?.rise){// a building site: what stands of it comes down with its scaffolding
    if(R.phase==='mend'){const at=R.rise.g.position;brk.dust(s.x,y+1.5+at.y,s.z,4);lift(R);}else{const rise=R.rise;drop(R,false);R=take(s.id,rise);}}
   else if(R&&R.phase!=='hit'&&R.st.toppled)continue;
   if(!R)R=take(s.id);if(R){R.phase='hit';R.since=now;hit.push(R);}}
  if(!works.size)return;const before=new Map(hit.map(R=>[R,R.st.toppled]));
  const at=V(p.x,p.y,p.z);brk.blast(at,radius,power,{strike,quiet});
  for(const R of hit){R.solids=null;const share=brk.lostFraction(R.id);if(share>.3||R.st.toppled)lightsOut(R);const down=!before.get(R)&&R.st.toppled;
   if(share>.62&&!R.st.toppled){brk.fall(R.id,at);lightsOut(R);if(!quiet)hooks().sound?.('topple',[R.s.x,R.y,R.s.z],{size:20,whole:true,name:R.site.name});}
   for(const m of R.g.children)if(m.userData.works==='shade'&&R.st.toppled)m.visible=false;
   if(!quiet&&player&&!R.told&&(down||R.st.toppled)){R.told=true;tell(R);}}
  touched=true;}
 // The city hears of it (where there is one): its people remember, and the block thinks the less of you.
 async function tell(R){try{const C=root.nuAppleResidents,r=await C?.report?.('wreck',{x:R.s.x,z:R.s.z,work:R.w.id});if(r?.witnesses)C.toast?.(`${r.witnesses===1?'Somebody':r.witnesses+' people'} saw you bring down ${label(R.w)}. They will remember it.`,4200);}catch{}}

 // ------------------------------------------------------------------ what is solid of a broken one
 // The plain boxes it was made of, tile by tile, where its cells still stand; inside a house, its floors.
 function solidsOf(R){const st=R.st,out=[],C=CELL,has=(ix,iy,iz)=>{if(ix<0||iy<0||iz<0||ix>=st.NX||iy>=st.NY||iz>=st.NZ)return null;const k=ix+st.NX*(iy+st.NY*iz);return st.solid[k]?!st.gone[k]:null;};
  const house=W.storeys(R.w),decks=house?Array.from({length:house+1},(_,f)=>R.y+.45+f*3.2):[];
  for(const [X,Z,ww,dd,top,bottom,ground] of R.solidsWas||[]){const x0=X-ww/2,z0=Z-dd/2,ax=Math.max(0,Math.floor((x0-st.x0)/C)),bx=Math.floor((x0+ww-.02-st.x0)/C),az=Math.max(0,Math.floor((z0-st.z0)/C)),bz=Math.floor((z0+dd-.02-st.z0)/C),hollow=house&&ww>2.5&&dd>2.5&&top-bottom>2.5,rows=[];
   for(let iz=az;iz<=bz;iz++){let run=null;for(let ix=ax;ix<=bx;ix++){const X0=Math.max(x0,st.x0+ix*C),X1=Math.min(x0+ww,st.x0+(ix+1)*C),Z0=Math.max(z0,st.z0+iz*C),Z1=Math.min(z0+dd,st.z0+(iz+1)*C);if(X1-X0<.03||Z1-Z0<.03)continue;
     const spans=[],edge=!hollow||ix<=ax+(ax*C+st.x0+C-x0<.35?1:0)||ix>=bx-(x0+ww-(bx*C+st.x0)<.35?1:0)||iz<=az+(az*C+st.z0+C-z0<.35?1:0)||iz>=bz-(z0+dd-(bz*C+st.z0)<.35?1:0);
     if(edge){let a=null;const ya=Math.max(0,Math.floor((Math.max(bottom,R.y)-st.y0)/C)),yb=Math.min(st.NY-1,Math.floor((top-.02-st.y0)/C));for(let iy=ya;iy<=yb+1;iy++){let h=iy<=yb?has(ix,iy,iz):false;if(h===null)h=has(ix,iy-1,iz)!==false&&has(ix,iy+1,iz)!==false;if(h&&a===null)a=iy;if(!h&&a!==null){spans.push([a<=ya?bottom:st.y0+a*C,Math.min(top,st.y0+iy*C)]);a=null;}}}
     else for(const yd of decks)if(has(ix,Math.floor((yd-.06-st.y0)/C),iz))spans.push([yd-.25,yd]);
     const key=spans.map(q=>q.map(v=>v.toFixed(2)).join()).join('|');if(run&&run.key===key)run.x1=X1;else{if(run?.key)rows.push(run);run={key,spans,x0:X0,x1:X1,z0:Z0,z1:Z1};}}
    if(run?.key)rows.push(run);}
   // rows that carry on from the one before are one box
   const open=new Map();for(const q of rows){const k=q.key+'@'+q.x0.toFixed(2)+','+q.x1.toFixed(2),p=open.get(k);if(p&&Math.abs(p.z1-q.z0)<.02)p.z1=q.z1;else{open.set(k,q);q.keep=true;}}
   for(const q of rows)if(q.keep)for(const [b,t] of q.spans)if(t-b>.04)out.push([(q.x0+q.x1)/2,(q.z0+q.z1)/2,q.x1-q.x0,q.z1-q.z0,t,b,ground]);}
  for(const b of brk.ruins(R.id))out.push([(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2,Math.max(.4,b.maxX-b.minX),Math.max(.4,b.maxZ-b.minZ),b.top,R.y,true]);
  return out;}

 // ------------------------------------------------------------------ the crew
 const near=(R,m)=>{const v=root.edenCamera?.position;return !!v&&Math.abs(v.x-R.s.x)<R.s.w/2+m&&Math.abs(v.z-R.s.z)<R.s.d/2+m&&v.y>R.y-2&&v.y<R.y+14;};
 const sfx=(k,R,gain)=>{try{root.btrSfx?.(k,{pos:V(R.s.x,R.y+1.4,R.s.z),gain});}catch{}};
 function scaffold(R,all){if(R.asked)return;R.asked=true;const w={...R.w};models([ask(w,true,all?{fresh:true}:{only:true})]).then(r=>{R.asked=false;if(works.get(R.id)!==R||R.phase!==(all?'raise':'mend')||R.rise)return;
   const g=new T.Group();g.name=(all?'Building again ':'Mending ')+label(R.w);group.add(g);const ms=meshes(r.by,g,'Again');R.rise={g,ms,by:r.by,solids:r.solids[0],at:-1};g.updateMatrixWorld(true);root.edenBaked?.registerStatic?.(g);
   if(all){// the ground is clear: the old one's remains are gone for good
    brk.remove(R.id);R.st=null;for(const m of R.g.children)m.visible=false;touched=true;}
   crew(R);grow(R);}).catch(e=>{R.asked=false;console.warn('Nu Apple crew',e);R.phase='hit';R.since=now;});}
 function crew(R){if(R.s.lm)return;const s=R.s,at=[];for(const [a,b] of [[-.3,1],[.35,1],[1,.1],[-1,-.2]]){const x=s.x+(Math.abs(a)===1?a*(s.w/2+1.35):a*s.w),z=s.z+(b===1?s.d/2+1.5:b*s.d);at.push({x,z,yaw:Math.atan2(s.x-x,s.z-z)});}city()?.crew?.(R.id,at);}
 function grow(R){if(!R.rise)return;const p=R.phase==='mend'?1:R.p;if(Math.abs(p-R.rise.at)<.002)return;const step=R.rise.at<0||Math.floor(p*12)!==Math.floor(R.rise.at*12);R.rise.at=p;for(const m of R.rise.ms){let n=0;for(const [o,c] of m.userData.marks){if(o<=p)n=c;else break;}m.geometry.setDrawRange(0,n);m.visible=n>0;}if(step)touched=true;hooks().draw?.();}
 const aim=R=>Math.max(.03,stand(R.w));// how far on it was meant to be: 1, or as far as the city's own builders are
 function step(R,dt){const quiet=now-R.since;
  if(R.phase==='gone'){if(quiet>9)drop(R,false);return;}
  if(R.phase==='hit'){if(quiet<(R.help?3:QUIET)||near(R,1.6))return;R.phase='clear';R.tick=now;return;}
  if(R.phase==='clear'){if(now<R.tick||brk.inspect().chunks)return;R.tick=now+1.1;const p=brk.sweep(R.id);if(p){sfx('build-remove',R,.5);return;}if(near(R,1.6))return;
   const share=brk.lostFraction(R.id);if(!share){drop(R);return;}R.phase=R.st.toppled||share>.5?'raise':'mend';R.p=.03;if(R.phase==='mend'){R.st.toppled=false;R.left=R.st.gone.reduce((a,b)=>a+(b?1:0),0);R.every=Math.max(.16,Math.min(1.1,(12+SECONDS[R.w.kind](R.w.level)*.4)/R.left));R.tick=now+3;}scaffold(R,R.phase==='raise');return;}
  if(!R.rise){scaffold(R,R.phase==='raise');return;}
  if(now>(R.knock||0)){R.knock=now+.55+Math.random()*1.6;sfx(Math.random()<.75?'build-hammer':'build-place',R,.42);}
  if(R.phase==='mend'){if(now<R.tick||near(R,-.4))return;R.tick=now+R.every/(R.help?3:1);const back=brk.heal(R.id,1);if(back?.length){const c=back[0];if(Math.random()<.35)brk.dust(c.x,c.y,c.z,.9);return;}finish(R);return;}
  if(near(R,.2))return;R.p=Math.min(aim(R),R.p+dt*(R.help?3:1)/SECONDS[R.w.kind](R.w.level));grow(R);if(R.p>=aim(R)-.001)finish(R);}
 function finish(R){brk.dust(R.s.x,R.y+1,R.s.z,3.2);sfx('build-upgrade',R,.4);drop(R);}
 function update(t){if(t<now-5||t>now+5)last=t;now=t;const dt=Math.min(.1,Math.max(0,t-last));last=t;
  if(works.size)for(const R of [...works.values()])step(R,dt);
  brk.update(dt);ahead();if(touched){touched=false;solid();}}

 const heard={blast,reset(){for(const R of [...works.values()])drop(R);brk.reset();}};main.listeners.add(heard);
 return {update,breaker:brk,
  at(id){const R=works.get(id);if(!R)return null;if(R.phase==='gone')return {part:1,solids:[]};if(R.rise&&R.phase==='raise')return {part:R.p,solids:R.rise.solids};if(!R.st)return {part:1,solids:[]};return {part:1,solids:R.solids||=solidsOf(R)};},
  // The city's list has changed: one that is no longer what it was (taken down, a storey added) is the city's again.
  follow(list){for(const R of [...works.values()]){if(R.phase==='gone')continue;const w=list.find(w=>w.site===R.id);if(!w||w.kind!==R.w.kind||w.style!==R.w.style||w.level!==R.level)drop(R);else R.w=w;}},
  installed(){for(const R of works.values())find(R.id)?.hide(true);},
  // The roof under a garden has fallen in: the garden goes down with it.
  gone(id){const R=works.get(id)||take(id);if(!R?.st)return;if(R.rise)lift(R);R.phase='gone';R.since=now;R.site.land=0;brk.fall(id);lightsOut(R);},
  busy:()=>works.size>0,
  // Somebody pays for the repairs (nu-apple-chip.js): a bigger crew, at once.
  hurt(id){const R=works.get(id);return !!R&&R.phase!=='gone'&&!R.help;},help(id){const R=works.get(id);if(!R||R.phase==='gone'||R.help)return false;return R.help=true;},
  inspect:()=>({works:[...works.values()].map(R=>({site:R.id,kind:R.w.kind,phase:R.phase,lost:R.st?+brk.lostFraction(R.id).toFixed(2):1,toppled:!!R.st?.toppled,strikes:R.st?+R.st.strikes.toFixed(2):null,p:R.p==null?null:+R.p.toFixed(2),rise:!!R.rise,solids:R.solids?.length??null})),...(({chunks,topples,ruins,fragments,dust})=>({chunks,topples,ruins,fragments,dust}))(brk.inspect())}),
  ahead:()=>made&&{site:made.id,left:made.todo.length+!made.g+!made.st},dispose(){forget();main.listeners.delete(heard);for(const R of [...works.values()])try{drop(R);}catch{works.delete(R.id);}brk.reset();}};};
})(window);
