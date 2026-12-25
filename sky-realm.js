'use strict';
// The Sky Realm (Free World): everybody gets a floating island of their own.
// Yours is home: crowns buy whole buildings from a menu (B), single pieces from the fort's own Build tool, and traps
// and altars. Each other island has a lord out of Thy Valley whose people raise something of their own, piece by
// piece, through the same fort rules. Step on a lord's island and stay, or break what is theirs, and it is war:
// their guards come for you there and their raiders come for your banner more often. Lords besiege you now and then
// anyway. sky-realm-plans.js holds the islands and the plans; this file draws them and plays them.
//
// The host (open-world.js) makes it before the fort layer, because the fort's ground and collision need the islands:
//   const realm = createSkyRealm({T, seed, phone, Q, home:{x, z}});
//   realm.top(x, z) -> an island's top there, or null        realm.surfaces: walkable boxes for the movement
//   realm.noBuild(x, z, op)  the fort layer's veto (crowns)    realm.start({fort, parent, pos, teleport, tint})
//   realm.key(event) / realm.press() -> true when it took the key or the click
// Debug: openWorld.realm (.state, .give(n), .war(id), .siege(), .visit(id), .buy(kind), .inspect()).  ?realm=0 leaves it out.
(function(G){
 G.createSkyRealm=function({T,seed=7,phone=false,Q=new URLSearchParams(),home={x:0,z:0,y:0}}){
  const P=G.SkyPlans,islands=P.layout(seed,{x:home.x,z:home.z,y:home.y,rivals:phone?3:5}),HOME=islands[0];
  const surfaces=[];for(const I of islands)for(const s of P.strips(I))surfaces.push(s);
  const islandAt=(x,z,grow=0)=>{for(const I of islands)if(P.inside(I,x,z,grow))return I;return null;};
  const top=(x,z)=>{const I=islandAt(x,z);return I?I.y:null;};
  const KEY='free-world:realm:'+seed,fresh=()=>({v:1,coins:800,clock:0,lords:{},things:[],nextSiege:150,sieges:0,won:0,lost:0});
  let S=fresh();try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&saved.v===1)S={...S,...saved};}catch{}
  if(Q.get('realm')==='new')S=fresh();
  const lordOf=I=>S.lords[I.id]||(S.lords[I.id]={at:0,war:false,trespass:0,yield:0});
  let saveAt=0;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch{}};
  let fort=null,ctx=null,F=null,world=null,parent=null,pos=null,teleport=null,charge=null,started=false,botOp=false;
  const cells=v=>Math.round(v*2),say=t=>fort?.status(t);

  /* ----------------------------------------------------------------- money */
  let purse=null;
  function pay(n){if(S.coins<n)return false;S.coins-=n;drawPurse();return true;}
  function earn(n,why){S.coins+=Math.round(n);drawPurse();if(why)say(`+${Math.round(n)} crowns · ${why}`);}
  // The fort layer asks before every piece the player places. Crowns are taken when the piece really goes up.
  function noBuild(x,z,op){
   charge=null;if(!started||!op||botOp)return false;
   const I=islandAt(x*.5,z*.5,1);
   if(I&&!I.home){noBuild.why=`${I.lord}'s island. Their banner forbids it.`;return true;}
   const price=P.priceOf(op);if(S.coins<price){noBuild.why=`That costs ${price} crowns. You have ${S.coins}.`;return true;}
   charge=price;return false;
  }
  noBuild.why='No building here';

  /* --------------------------------------------------------------- islands */
  function islandMesh(I,tint){
   const SEG=56,pos=[],col=[],idx=[],c=new T.Color(),rim=[];
   const put=(x,y,z,r,g,b)=>{pos.push(x,y,z);col.push(r,g,b);return pos.length/3-1;};
   const n2=(a,b)=>P.rnd(seed^(I.id*977),Math.round(a*7),Math.round(b*7));
   // the top: rings of turf, worn pale toward the rim
   const TOP=[0,.3,.55,.78,.93,1],rings=[];
   for(const f of TOP){const ring=[];for(let s=0;s<SEG;s++){const t=s/SEG*Math.PI*2,r=P.edge(I,t)*f,x=Math.sin(t)*r,z=Math.cos(t)*r,k=.75+.5*n2(x*.11,z*.11);
     const worn=n2(x*.031+40,z*.031)>.62?.55:0;c.setRGB(.11*k,.21*k,.09*k).lerp(new T.Color(.2,.17,.12),worn).lerp(new T.Color(.2,.19,.17),f>.9?.8:0);ring.push(put(x,0,z,c.r,c.g,c.b));if(f===0)break;}rings.push(ring);}
   for(let s=0;s<SEG;s++)idx.push(rings[0][0],rings[1][s],rings[1][(s+1)%SEG]);
   for(let k=1;k<TOP.length-1;k++)for(let s=0;s<SEG;s++){const a=rings[k][s],b=rings[k][(s+1)%SEG],d=rings[k+1][s],e=rings[k+1][(s+1)%SEG];idx.push(a,d,e,a,e,b);}
   // the rock under it: a cliff, then a root that narrows and hangs
   const DOWN=[[1,0],[1.02,-2.5],[.9,-7],[.68,-14],[.42,-23],[.2,-31],[.04,-38]],under=[];
   for(const [f,y] of DOWN){const ring=[];for(let s=0;s<SEG;s++){const t=s/SEG*Math.PI*2,j=y<-3?.78+.44*n2(Math.sin(t)*9+y,Math.cos(t)*9-y):1,r=P.edge(I,t)*f*j,k=.6+.5*n2(t*5,y*.4)+(y>-3?.15:0);
     ring.push(put(Math.sin(t)*r,y*(y<-3?.8+.4*n2(t*3,y):1),Math.cos(t)*r,.2*k,.175*k,.165*k));}under.push(ring);}
   for(let k=0;k<DOWN.length-1;k++)for(let s=0;s<SEG;s++){const a=under[k][s],b=under[k][(s+1)%SEG],d=under[k+1][s],e=under[k+1][(s+1)%SEG];idx.push(a,e,d,a,b,e);}
   const tip=put(0,-44,0,.08,.08,.09);for(let s=0;s<SEG;s++)idx.push(under[DOWN.length-1][s],under[DOWN.length-1][(s+1)%SEG],tip);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,islandMat(tint));m.position.set(I.x,I.y,I.z);m.name='Sky island: '+I.lord;m.matrixAutoUpdate=false;m.updateMatrix();
   for(let s=0;s<SEG;s+=4){const t=s/SEG*Math.PI*2,r=P.edge(I,t)-1.2;rim.push([I.x+Math.sin(t)*r,I.y,I.z+Math.cos(t)*r]);}
   return {mesh:m,rim};
  }
  const NOISE=`float sh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}
float sf(vec2 p){return sn(p)*.5+sn(p*2.07+17.)*.3+sn(p*4.3+41.)*.2;}`;
  const clock={value:0};
  // An island's surface, per pixel from where it is in the world: turf with patches and blade grain on top, banded rock
  // with moss under the lip and a cold light from below on the sides. No textures; the vertex colours still lead.
  let landMat=null;const islandMat=tint=>{if(landMat)return landMat;landMat=new T.MeshLambertMaterial({vertexColors:true,color:new T.Color(tint||0xffffff).multiplyScalar(1.5),fog:false});
   landMat.onBeforeCompile=sh=>{sh.uniforms.uWorld={value:parent.position};      // the land's origin shifts under a far traveller: measure from the land, not the scene
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSkyW;varying vec3 vSkyL;varying float vSkyUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSkyL=transformed;vSkyW=(modelMatrix*vec4(transformed,1.)).xyz;vSkyUp=normal.y;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSkyW;varying vec3 vSkyL;varying float vSkyUp;uniform vec3 uWorld;\n'+NOISE).replace('#include <color_fragment>',`#include <color_fragment>
{vec2 w=vSkyW.xz-uWorld.xz;float dist=length(vSkyW-cameraPosition),near=1.-smoothstep(5.,34.,dist),top=smoothstep(.55,.8,vSkyUp)*step(-.4,vSkyL.y);
 float broad=sf(w*.045),blade=sn(w*7.)*.6+sn(w*19.)*.4,flowers=smoothstep(.7,.86,sf(w*.11+120.));
 vec3 turf=diffuseColor.rgb*mix(vec3(.7,.8,.6),vec3(1.3,1.25,.9),broad)*mix(1.,.7+.6*blade,near);
 turf=mix(turf,turf*vec3(1.7,1.45,.8),flowers*.5);
 float ang=atan(vSkyL.x,vSkyL.z),band=sn(vec2(ang*3.,vSkyL.y*.9+sn(vec2(ang*7.,vSkyL.y*.2))*2.5)),crack=smoothstep(.55,.5,sn(vec2(ang*26.,vSkyL.y*.35)));
 vec3 rock=diffuseColor.rgb*(.62+.75*band)*(1.-.35*crack);
 rock=mix(rock,vec3(.09,.2,.08)*(.8+.5*broad),smoothstep(-5.,-.3,vSkyL.y)*smoothstep(.35,.7,sn(vec2(ang*9.,vSkyL.y*.5)))*.8);   // moss hangs from the lip
 rock+=vec3(.05,.09,.16)*smoothstep(-8.,-40.,vSkyL.y)*(.5+.5*band);                                                    // the cold glow of the crystals below
 diffuseColor.rgb=mix(rock,turf,top);}`);};
   landMat.customProgramCacheKey=()=>'sky-island-2';return landMat;};
  let plainMat=null;const stoneMat=()=>plainMat||(plainMat=new T.MeshLambertMaterial({color:new T.Color(.3,.29,.28).multiply(dress.tint||new T.Color(1,1,1))}));
  const glow=[];   // [mesh, phase] things that pulse
  function dress(){
   const rims=[];for(const I of islands){const built=islandMesh(I,dress.tint);parent.add(built.mesh);for(const p of built.rim)rims.push([p,I]);}
   // lanterns round every rim and crystals under every island: unlit and fog-free, so an island reads from far off at night
   const lamp=new T.InstancedMesh(new T.SphereGeometry(.34,8,6),new T.MeshBasicMaterial({color:0xffffff,fog:false}),rims.length),m4=new T.Matrix4(),c=new T.Color();
   rims.forEach(([p,I],i)=>{lamp.setMatrixAt(i,m4.makeTranslation(p[0],p[1]+1.5,p[2]));lamp.setColorAt(i,c.set(I.colour).multiplyScalar(2.4));});
   const post=new T.InstancedMesh(new T.CylinderGeometry(.05,.07,1.5,6),stoneMat(),rims.length);rims.forEach(([p],i)=>post.setMatrixAt(i,m4.makeTranslation(p[0],p[1]+.75,p[2])));
   const N=7,shard=new T.InstancedMesh(new T.ConeGeometry(.9,5,5),new T.MeshBasicMaterial({color:0xffffff,fog:false}),islands.length*N),q=new T.Quaternion(),s3=new T.Vector3(),p3=new T.Vector3(),e=new T.Euler();
   islands.forEach((I,k)=>{for(let j=0;j<N;j++){const t=P.rnd(seed,k*31+j,9)*6.28,r=P.rnd(seed,k*31+j,10)*I.R*.5,sc=1+P.rnd(seed,k*31+j,11)*1.6;
     p3.set(I.x+Math.sin(t)*r,I.y-9-(1-r/(I.R*.5))*22-sc*2,I.z+Math.cos(t)*r);e.set(Math.PI+(P.rnd(seed,j,12)-.5)*.5,t,(P.rnd(seed,j,13)-.5)*.5);
     shard.setMatrixAt(k*N+j,m4.compose(p3,q.setFromEuler(e),s3.set(sc,sc,sc)));shard.setColorAt(k*N+j,c.set(I.colour).multiplyScalar(1.5));}});
   for(const o of [lamp,post,shard]){o.frustumCulled=false;o.matrixAutoUpdate=false;parent.add(o);}lamp.name='Sky realm lanterns';shard.name='Sky realm crystals';
   // a thread of light under home, to find it again from the land
   const beam=new T.Mesh(new T.CylinderGeometry(.5,1.6,HOME.y-40,10,1,true),new T.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:.16,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));
   beam.position.set(HOME.x,(HOME.y-40)/2-2,HOME.z);beam.name='Sky realm home beam';parent.add(beam);glow.push([beam,0]);
   // The cloud sea the islands ride on: two drifting sheets of noise under them (two draws), thin enough to see the land
   // through from above and the islands through from below, gone at the edge of the realm and where the eye crosses it.
   const lowest=Math.min(...islands.map(I=>I.y));
   for(const [dy,scale,op,speed] of phone?[[-30,1,.7,1]]:[[-30,1,.62,1],[-21,1.9,.34,-.6]]){      // one sheet on phones
    const sea=new T.Mesh(new T.PlaneGeometry(1500,1500).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,
     uniforms:{uT:clock,uWorld:{value:parent.position},uFar:{value:900},uC:{value:new T.Vector3(HOME.x,lowest+dy,HOME.z)},uS:{value:scale},uO:{value:op},uV:{value:speed},uTint:{value:dress.tint?dress.tint.clone().multiplyScalar(1.5):new T.Color(1,1,1)}},
     vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
     fragmentShader:NOISE+`uniform float uT,uS,uO,uV,uFar;uniform vec3 uC,uTint,uWorld;varying vec3 vW;
void main(){vec2 w=vW.xz-uWorld.xz,p=w*.006*uS+vec2(uT*.004*uV,uT*.0017);float n=sf(p+sf(p*2.3+uT*.003)*.6),puff=smoothstep(.38,.78,n);
 float edge=1.-smoothstep(380.,720.,length(w-uC.xz)),cross=smoothstep(1.5,14.,abs(cameraPosition.y-vW.y)),far=1.-smoothstep(uFar*.35,uFar*.92,length(vW-cameraPosition));
 vec3 c=mix(vec3(.13,.17,.25),vec3(.6,.66,.78),smoothstep(.45,.95,n))*uTint;
 gl_FragColor=vec4(c,puff*uO*edge*cross*far);if(gl_FragColor.a<.004)discard;}`}));
    sea.position.set(HOME.x,lowest+dy,HOME.z);sea.renderOrder=3;sea.frustumCulled=false;sea.name='Sky realm cloud sea';sea.onBeforeRender=(r,sc,cam)=>{sea.material.uniforms.uFar.value=Math.min(980,cam.far);};   // thinned out before the draw distance cuts it in a straight line
    sea.matrixAutoUpdate=false;sea.updateMatrix();parent.add(sea);}
   // Water off the rim of every island: two falls each, long thin sheets whose streaks run downward and fade into mist.
   const fallGeos=[],FALL=34;
   islands.forEach((I,k)=>{for(let j=0;j<2;j++){const t=P.rnd(seed,k*17+j,21)*6.283,r=P.edge(I,t)+.2,wide=1.6+P.rnd(seed,k*17+j,22)*2.2,g=new T.PlaneGeometry(wide,FALL,1,8);
     const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const d=(FALL/2-pa.getY(i))/FALL;pa.setZ(i,d*d*2.4);pa.setX(i,pa.getX(i)*(1+d*.9));}   // it leans out and spreads as it falls
     g.rotateY(t).translate(I.x+Math.sin(t)*r,I.y-FALL/2+.05,I.z+Math.cos(t)*r);fallGeos.push(g);}});
   const merge=list=>{const P3=[],U=[],IX=[];let base=0;for(const g of list){P3.push(...g.attributes.position.array);U.push(...g.attributes.uv.array);for(const i of g.index.array)IX.push(i+base);base+=g.attributes.position.count;}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P3,3));o.setAttribute('uv',new T.Float32BufferAttribute(U,2));o.setIndex(IX);return o;};
   if(merge){const falls=new T.Mesh(merge(fallGeos),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.AdditiveBlending,uniforms:{uT:clock,uTint:{value:dress.tint?dress.tint.clone().multiplyScalar(3.2):new T.Color(1,1,1)}},
     vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:NOISE+`uniform float uT;uniform vec3 uTint;varying vec2 vU;
void main(){float d=1.-vU.y,streak=sn(vec2(vU.x*22.,vU.y*5.+uT*1.9))*.6+sn(vec2(vU.x*61.,vU.y*11.+uT*3.1))*.4;
 float side=smoothstep(0.,.22,vU.x)*smoothstep(1.,.78,vU.x),a=side*(.25+.75*streak)*smoothstep(1.,.55,d)*smoothstep(0.,.03,d);
 a+=side*smoothstep(.6,1.,d)*sn(vec2(vU.x*6.,uT*.7+vU.y*3.))*.35*smoothstep(1.,.86,d);                       // mist where it thins out
 gl_FragColor=vec4(vec3(.55,.72,.95)*uTint*a*.5,1.);}`}));
    falls.renderOrder=4;falls.frustumCulled=false;falls.name='Sky realm waterfalls';falls.matrixAutoUpdate=false;parent.add(falls);}
   // Loose rock drifting round each island (one draw).
   const RN=phone?5:9,rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),islandMat(dress.tint),islands.length*RN);
   {const rc=new T.Color();islands.forEach((I,k)=>{for(let j=0;j<RN;j++){const t=P.rnd(seed,k*53+j,31)*6.283,r=I.R*(1.12+P.rnd(seed,k*53+j,32)*.55),sc=.7+P.rnd(seed,k*53+j,33)*2.6,v=.14+.1*P.rnd(seed,k*53+j,36);
      p3.set(I.x+Math.sin(t)*r,I.y-3-P.rnd(seed,k*53+j,34)*20,I.z+Math.cos(t)*r);e.set(P.rnd(seed,j,35)*3,t,P.rnd(seed,j,37)*3);
      rocks.setMatrixAt(k*RN+j,m4.compose(p3,q.setFromEuler(e),s3.set(sc,sc*(.6+.5*P.rnd(seed,j,38)),sc)));rocks.setColorAt(k*RN+j,rc.setRGB(v*1.1,v,v*.95));}});}
   rocks.frustumCulled=false;rocks.matrixAutoUpdate=false;rocks.name='Sky realm drifting rock';parent.add(rocks);
   // Walls no longer go black at night up here: every fort material gives back a little of its own texture as warm light.
   for(const m of Object.values(fort.render?.materials||{}))if(m.map&&!m.emissiveMap){m.emissiveMap=m.map;m.emissive=new T.Color(.2,.17,.13);m.needsUpdate=true;}
  }

  /* ---------------------------------------------------------------- pieces */
  // A lord's or a stamped building's piece: straight through the rules, past the player's veto and purse.
  let lordWork=false;
  function raise(o,x,y,z,actor){botOp=true;lordWork=actor!==fort.actor;let e=null;try{e=F.apply(world,{t:'place',type:o.type,mat:o.mat,x:x+o.x,y:y+o.y,z:z+o.z,rot:o.rot,filled:true},actor);if(e.ok)fort.handle(e);}finally{botOp=false;lordWork=false;}return !!e?.ok;}
  const bannerOn=I=>{for(const id of world.banners){const b=world.pieces.get(id);if(b&&F.popcount(b.mask)&&P.inside(I,b.x*.5,b.z*.5,2))return b;}return null;};
  const piecesOn=I=>{let n=0;for(const p of world.pieces.values())if(P.inside(I,p.x*.5,p.z*.5,3))n++;return n;};

  /* ------------------------------------------------------------ build menu */
  let armed=null,ghost=null,menu=null,lordsBox=null,quarter=0;
  function aimPoint(){const r=fort.aimRay(),h=ctx.groundRay(r.o,r.d,70);return h?h.point:null;}
  function arm(item){armed=item;quarter=0;closeMenus();ctx.lab&&G.openWorld?.lock?.();say(`${item.name}: click where it goes · R turns it · Esc cancels`);drawPurse();}
  function disarm(){armed=null;if(ghost)ghost.visible=false;drawPurse();}
  function ghostAt(){
   if(!armed){if(ghost)ghost.visible=false;return null;}
   const p=aimPoint();if(!p){if(ghost)ghost.visible=false;return null;}
   if(!ghost){ghost=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),new T.LineBasicMaterial({color:0x9dffb0,fog:false,depthTest:false}));ghost.renderOrder=20;ghost.frustumCulled=false;parent.add(ghost);}
   let w=2,h=1.2,d=2,x=p[0],z=p[2],ok=!!islandAt(p[0],p[2])?.home&&S.coins>=armed.price,at=null;
   if(armed.ops){const ops=P.turn(armed.ops,quarter),e=P.extent(ops);w=e[0]*.5;d=e[1]*.5;h=Math.max(...ops.map(o=>o.y+7))*.5;
    const cx=Math.round((p[0]-w/2)*2/3)*3,cz=Math.round((p[2]-d/2)*2/3)*3;x=cx*.5+w/2;z=cz*.5+d/2;at={ops,cx,cz};
    ok=ok&&[[0,0],[w,0],[0,d],[w,d]].every(([a,b])=>islandAt(cx*.5+a,cz*.5+b)?.home);}
   ghost.visible=true;ghost.position.set(x,p[1]+h/2,z);ghost.scale.set(w,h,d);ghost.material.color.set(ok?0x9dffb0:0xff6a5a);
   return {ok,p,at};
  }
  function place(){
   const g=ghostAt();if(!armed)return false;
   if(!g){say('Look at your island');return true;}
   if(!g.ok){say(S.coins<armed.price?`${armed.name} costs ${armed.price} crowns. You have ${S.coins}.`:'Only on your own island, with room for all of it');return true;}
   if(armed.ops){const y=cells(HOME.y);let up=0;for(const o of g.at.ops)if(raise(o,g.at.cx,y,g.at.cz,fort.actor))up++;
    if(!up){say('Something is in the way');return true;}
    const price=Math.ceil(armed.price*up/g.at.ops.length);pay(price);say(`${armed.name} raised · ${price} crowns`);ctx.sound?.('place',g.p,{});}
   else{const def=P.THINGS[armed.kind],have=S.things.filter(t=>t.k===armed.kind).length;
    if(def.max&&have>=def.max){say(`No more than ${def.max} of those`);disarm();return true;}
    pay(armed.price);const t={k:armed.kind,x:+g.p[0].toFixed(2),z:+g.p[2].toFixed(2),n:0};S.things.push(t);thingMesh(t);say(`${armed.name} set down`);}
   save();if(S.coins<armed.price||!armed.ops)disarm();return true;
  }

  /* ------------------------------------------------------ traps and altars */
  const things=new Map();
  function thingMesh(t){
   const def=P.THINGS[t.k],g=new T.Group(),lit=c=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(.7)}),stone=stoneMat();g.position.set(t.x,HOME.y,t.z);
   const add=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;};
   let live=null;
   if(t.k==='spikes'){add(new T.BoxGeometry(2.4,.08,2.4),stone,0,.04,0);for(let i=0;i<16;i++)add(new T.ConeGeometry(.09,.55,5),lit(0x59616b),(i%4-1.5)*.55,.33,((i>>2)-1.5)*.55);}
   else if(t.k==='brazier'){add(new T.CylinderGeometry(.5,.25,.9,10),stone,0,.45,0);live=add(new T.ConeGeometry(.42,1.3,7),lit(0xffa030),0,1.5,0);const ring=add(new T.RingGeometry(def.r-.08,def.r,40),new T.MeshBasicMaterial({color:0xff8030,transparent:true,opacity:.35,side:T.DoubleSide,fog:false}),0,.06,0);ring.rotation.x=-Math.PI/2;}
   else if(t.k==='gust'){add(new T.CylinderGeometry(1.4,1.4,.1,24),stone,0,.05,0);live=add(new T.TorusGeometry(1,.07,6,28),lit(0x8fe9ff),0,.16,0);live.rotation.x=Math.PI/2;}
   else{add(new T.BoxGeometry(1.6,.5,1.6),stone,0,.25,0);add(new T.BoxGeometry(1,1.1,1),stone,0,1.05,0);live=add(new T.OctahedronGeometry(.3),lit(t.k==='gold'?0xffd45a:t.k==='storm'?0x9fc4ff:0x8dffb0),0,2.3,0);}
   parent.add(g);things.set(t,{g,live,cool:0});
  }
  let bolt=null,boltFor=0,goldAt=0,stormAt=0;
  function strike(a){
   if(!bolt){bolt=new T.Line(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18),3)),new T.LineBasicMaterial({color:0xcfe4ff,fog:false}));bolt.frustumCulled=false;parent.add(bolt);}
   const p=bolt.geometry.attributes.position;for(let i=0;i<6;i++){const k=i/5;p.setXYZ(i,a.x+(i&&i<5?(Math.random()-.5)*2.4:0),a.y+1+(1-k)*34,a.z+(i&&i<5?(Math.random()-.5)*2.4:0));}p.needsUpdate=true;bolt.visible=true;boltFor=.16;
   fort.fx.puff(a.x,a.y+1,a.z,1.6,'stone',3);ctx.sound?.('blast',[a.x,a.y,a.z],{r:.6});
  }
  function workThings(dt){
   const siege=fort.lab.siege,A=siege&&siege.state.phase==='wave'?siege.state.attackers:[];
   if((goldAt-=dt)<=0){goldAt=5;const n=S.things.filter(t=>t.k==='gold').length;S.coins+=1+n*2;drawPurse();}
   if(A.length&&(stormAt-=dt)<=0){const n=S.things.filter(t=>t.k==='storm').length;stormAt=n?5/n:5;if(n){const alive=A.filter(a=>a.hp>0);if(alive.length){const a=alive[Math.floor(Math.random()*alive.length)];strike(a);siege.hurt(a,90);}}}
   if(A.length&&S.things.some(t=>t.k==='mending'))siege.state.bannerHp=Math.min(siege.state.bannerMax,siege.state.bannerHp+dt*2.2);
   for(let i=S.things.length-1;i>=0;i--){const t=S.things[i],v=things.get(t),def=P.THINGS[t.k];if(!v||def.kind!=='trap')continue;v.cool-=dt;
    for(const a of A){if(a.hp<=0)continue;const dx=a.x-t.x,dz=a.z-t.z;if(dx*dx+dz*dz>def.r*def.r)continue;
     if(t.k==='spikes'){siege.hurt(a,55*dt);t.n+=dt*2;}
     else if(t.k==='brazier')siege.hurt(a,24*dt);
     else if(v.cool<=0){v.cool=4;fort.fx.puff(a.x,a.y+1,a.z,2.4,'thatch',4);siege.hurt(a,9999);say('A raider goes over the edge');}}
    if(t.k==='spikes'&&t.n>=40){parent.remove(v.g);things.delete(t);S.things.splice(i,1);say('A spike trap has worn out');}}
  }

  /* ----------------------------------------------------------------- lords */
  const lords=[];     // {I, queue, team, builders:[figure], site, wait, guards:[]}
  function startLords(){
   for(const I of islands){if(I.home)continue;const L=lordOf(I),queue=P.works(I.style),team='lord:'+I.lord,bx=cells(I.x),by=cells(I.y),bz=cells(I.z);
    const lord={I,L,queue,team,bx,by,bz,builders:[],guards:[],wait:2+I.id,site:null,hold:0,spawn:0};lords.push(lord);
    // the first time (or after a wiped world) the island is found part built
    if(!bannerOn(I)&&piecesOn(I)<4){raise({type:'banner',mat:'wood',x:0,y:0,z:0,rot:0},bx+1,by,bz+34,{team});L.at=0;const head=Math.floor(queue.length*.45);for(;L.at<head;L.at++)raise(queue[L.at],bx,by,bz,{team});}
    for(let k=0;k<(phone?1:2);k++){const f=G.createFortFigure?.(T,{kind:'raider',color:new T.Color(I.colour).multiplyScalar(.7).getHex(),skin:I.id+k});if(!f)continue;
     f.object.position.set(I.x+k*2-1,I.y,I.z+12);f.x=I.x+k*2-1;f.z=I.z+12;f.face=0;parent.add(f.object);lord.builders.push(f);}}
  }
  const near=(I,r)=>Math.hypot(pos.x-I.x,pos.z-I.z)<r;
  function walk(f,tx,tz,speed,dt,I){const dx=tx-f.x,dz=tz-f.z,d=Math.hypot(dx,dz);if(d<.05)return 0;const step=Math.min(d,speed*dt),nx=f.x+dx/d*step,nz=f.z+dz/d*step;
   if(P.inside(I,nx,nz,-1)){f.x=nx;f.z=nz;}f.face=Math.atan2(dx,dz);return d-step;}
  function workLords(dt){
   for(const lord of lords){const {I,L,queue}=lord,seen=near(I,260);
    for(const f of lord.builders)f.object.visible=seen;
    if(L.war&&L.yield<=S.clock&&!bannerOn(I)){conquer(lord);continue;}
    if(L.yield>S.clock)continue;
    // the next piece: walk a builder to it, then it goes up
    if(!lord.site){lord.wait-=dt;if(lord.wait>0){if(seen)for(const f of lord.builders)f.update(dt,{speed:0,state:'idle',cool:0});continue;}
     if(!L.war&&!bannerOn(I))raise({type:'banner',mat:'wood',x:0,y:0,z:0,rot:0},lord.bx+1,lord.by,lord.bz+34,{team:lord.team});   // a lord at peace always flies a banner
     let tries=0;while(tries++<30){const o=queue[L.at%queue.length];L.at++;
      if(L.at>queue.length*4)L.at=queue.length;                       // after the first pass it only mends what is missing
      const probe=F.preview?F.preview(world,{t:'place',type:o.type,mat:o.mat,x:lord.bx+o.x,y:lord.by+o.y,z:lord.bz+o.z,rot:o.rot},{team:lord.team}):{ok:true};
      if(probe.ok){lord.site=o;lord.hold=seen?7:0;break;}}
     if(!lord.site){lord.wait=20;if(!bannerOn(I))raise({type:'banner',mat:'wood',x:0,y:0,z:0,rot:0},lord.bx+1,lord.by,lord.bz+34,{team:lord.team});continue;}}
    const o=lord.site,tx=I.x+(o.x+3)*.5,tz=I.z+(o.z+3)*.5;let reached=!seen;lord.hold-=dt;
    if(seen)lord.builders.forEach((f,k)=>{const left=walk(f,tx+(k?1.2:-1.2),tz+1.6,3.2,dt,I);if(left<2.2)reached=true;f.object.position.set(f.x,I.y,f.z);f.object.rotation.y=f.face;f.update(dt,{speed:left<2.2?0:3.2,state:left<2.2?'attack':'walk',cool:(S.clock*1.4)%1});});
    if(reached||lord.hold<=0){if(raise(o,lord.bx,lord.by,lord.bz,{team:lord.team})&&seen)fort.fx.puff(tx,I.y+o.y*.5+1,tz,1.4,o.mat==='wood'||o.mat==='thatch'?'wood':'stone',2);lord.site=null;lord.wait=(phone?4:2.4)*(L.at>queue.length?4:1);}
   }
  }
  function declare(lord,why){const L=lord.L;if(L.war||L.yield>S.clock)return;L.war=true;S.nextSiege=Math.min(S.nextSiege,S.clock+45);save();say(`${lord.I.lord} ${lord.I.title} declares war: ${why}`);ctx.sound?.('siege-plant',[pos.x,pos.y,pos.z],{});drawPurse();drawLords();}
  function conquer(lord){const L=lord.L;L.war=false;L.trespass=0;L.yield=S.clock+600;for(const g of lord.guards){parent.remove(g.f.object);g.f.dispose?.();}lord.guards.length=0;earn(600,`${lord.I.lord}'s banner is down. They yield`);save();drawLords();}
  function tribute(lord){const L=lord.L;if(!L.war)return;if(!pay(200)){say('Tribute is 200 crowns');return;}L.war=false;L.trespass=0;for(const g of lord.guards){parent.remove(g.f.object);g.f.dispose?.();}lord.guards.length=0;say(`${lord.I.lord} takes your tribute. Peace, for now`);save();drawLords();}
  // Standing on somebody's island: a warning, then war. At war their guards come for you while you are there.
  let warned=0;
  function workBorders(dt){
   const feet=pos.y-1.75,I=islandAt(pos.x,pos.z),on=I&&!I.home&&feet>I.y-1&&feet<I.y+40?lords.find(l=>l.I===I):null;
   if(on&&!on.L.war&&on.L.yield<=S.clock){on.L.trespass+=dt;if(S.clock-warned>6&&on.L.trespass<12){warned=S.clock;say(`${I.lord} ${I.title}'s island. Stay and it is war (${Math.ceil(12-on.L.trespass)} s)`);}if(on.L.trespass>=12)declare(on,'you would not leave');}
   for(const lord of lords){const here=lord===on&&lord.L.war,J=lord.I;
    if(here&&lord.guards.length<(phone?2:4)&&(lord.spawn-=dt)<=0){lord.spawn=5;const b=bannerOn(J),f=G.createFortFigure?.(T,{kind:'ram',color:new T.Color(J.colour).multiplyScalar(.45).getHex(),skin:lord.guards.length});
     if(f){const g={f,x:b?b.x*.5+1:J.x,z:b?b.z*.5+1:J.z,y:J.y,hp:80,cool:1};f.x=g.x;f.z=g.z;parent.add(f.object);lord.guards.push(g);}}
    for(let i=lord.guards.length-1;i>=0;i--){const g=lord.guards[i];
     if(g.hp<=0||!lord.L.war){fort.fx.puff(g.x,g.y+1,g.z,1,'wood',2);parent.remove(g.f.object);g.f.dispose?.();lord.guards.splice(i,1);if(g.hp<=0)earn(15);continue;}
     g.f.x=g.x;g.f.z=g.z;const left=here?walk(g.f,pos.x,pos.z,3.6,dt,J):0;g.x=g.f.x;g.z=g.f.z;g.cool-=dt;const close=here&&Math.hypot(pos.x-g.x,pos.z-g.z)<1.7&&Math.abs(feet-g.y)<2.4;
     if(close&&g.cool<=0){g.cool=.9;fort.hurt(13,'siege');}
     g.f.object.position.set(g.x,g.y,g.z);g.f.object.rotation.y=g.f.face||0;g.f.update(dt,{speed:close||!here?0:3.6,state:close?'fight':here?'chase':'idle',cool:Math.max(0,g.cool)});}}
  }

  /* ---------------------------------------------------------------- sieges */
  let phaseWas='idle',killsWas=0,siegeBy=null,warnAt=0,endAt=0;
  function workSieges(dt){
   const siege=fort.lab.siege;if(!siege)return;const st=siege.state,mine=bannerOn(HOME);
   // A fallen banner comes back by itself after a breather (else one lost siege would end them all): at the middle, or
   // the nearest clear spot round it when something was built there.
   if(mine)workSieges.back=0;
   else if(st.phase==='idle'&&S.clock>5){
    if(!workSieges.back){workSieges.back=S.clock+15;say('Your banner is down. A new one goes up in fifteen seconds');}
    else if(S.clock>workSieges.back){workSieges.back=S.clock+15;
     for(const [dx,dz] of [[0,0],[6,0],[-6,0],[0,6],[0,-6],[14,14],[-14,14],[14,-14],[-14,-14],[28,0],[-28,0],[0,28],[0,-28]]){raise({type:'banner',mat:'wood',x:0,y:0,z:0,rot:0},cells(HOME.x)+dx,cells(HOME.y),cells(HOME.z)+dz,fort.actor);if(bannerOn(HOME))break;}
     if(bannerOn(HOME)){say('Your banner flies again');S.nextSiege=Math.max(S.nextSiege,S.clock+90);save();}}}
   if(st.phase==='idle'&&mine){const left=S.nextSiege-S.clock;
    if(left<=20&&!siegeBy){const hostile=lords.filter(l=>l.L.war),free=lords.filter(l=>l.L.yield<=S.clock),from=hostile.length?hostile:free;if(!from.length){S.nextSiege=S.clock+240;return;}
     siegeBy=from[P.hash(seed,S.sieges,77)%from.length];warnAt=S.clock;say(`${siegeBy.I.lord} ${siegeBy.I.title} sends raiders for your banner. Twenty seconds`);ctx.sound?.('siege-plant',[pos.x,pos.y,pos.z],{});drawPurse();}
    if(left<=0&&siegeBy){if(siege.start(mine.id)){st.waves=Math.min(5,2+Math.floor(S.sieges/2)+(siegeBy.L.war?1:0));S.sieges++;killsWas=0;}else siegeBy=null;
     S.nextSiege=S.clock+(lords.some(l=>l.L.war)?150:270)+P.hash(seed,S.sieges,78)%120;save();}}
   if(st.killed>killsWas){earn((st.killed-killsWas)*10);killsWas=st.killed;}
   if(st.phase!==phaseWas){
    if(st.phase==='won'){S.won++;earn(90*st.waves,'your island held');endAt=S.clock+8;}
    else if(st.phase==='lost'){S.lost++;const loss=Math.floor(S.coins*.3);S.coins-=loss;drawPurse();say(`Your banner fell. The raiders carry off ${loss} crowns`);endAt=S.clock+8;}
    phaseWas=st.phase;save();drawPurse();}
   if(endAt&&S.clock>endAt&&(st.phase==='won'||st.phase==='lost')){endAt=0;siege.stop();siegeBy=null;phaseWas='idle';drawPurse();}
  }

  /* -------------------------------------------------------------------- UI */
  function ui(){
   const style=document.createElement('style');style.id='sky-realm-style';style.textContent=`
#sky-purse{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 8px);transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:8px;padding:6px 8px 6px 12px;border-radius:10px;background:rgba(10,14,18,.72);border:1px solid rgba(232,217,168,.35);color:#f3ead0;font:600 13px/1.2 system-ui,sans-serif;max-width:calc(100vw - 16px)}
#sky-purse b{font-size:15px;color:#ffd45a;white-space:nowrap}#sky-purse span{opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sky-purse button,.sky-panel button{font:600 12px/1 system-ui,sans-serif;color:#f3ead0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);border-radius:7px;min-height:32px;padding:0 10px;cursor:pointer;touch-action:manipulation}
#sky-purse button:hover,.sky-panel button:hover{background:rgba(255,255,255,.18)}#sky-purse button.hot{background:#ffd45a;color:#1a1408;border-color:#ffd45a}
.sky-panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;width:min(560px,calc(100vw - 20px));max-height:min(78vh,640px);overflow:auto;padding:14px;border-radius:14px;background:rgba(12,15,20,.94);border:1px solid rgba(232,217,168,.4);color:#f3ead0;font:13px/1.35 system-ui,sans-serif;display:none}
.sky-panel.on{display:block}.sky-panel h2{margin:0 0 2px;font:700 17px/1.2 system-ui,sans-serif;letter-spacing:.06em}.sky-panel h3{margin:14px 0 6px;font:700 12px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
.sky-panel p{margin:0 0 6px;opacity:.8}.sky-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
.sky-item{display:flex;flex-direction:column;align-items:flex-start;gap:4px;height:auto!important;min-height:72px!important;padding:9px 10px!important;text-align:left;line-height:1.25!important}
.sky-item i{font-style:normal;color:#ffd45a;font-weight:700}.sky-item small{font-weight:400;font-size:12px;opacity:.75}.sky-item[disabled]{opacity:.42;cursor:default}
.sky-row{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid rgba(255,255,255,.1)}.sky-row em{font-style:normal;flex:1;min-width:0}.sky-row em small{display:block;opacity:.7;font-size:12px}.sky-row .war{color:#ff8a7a}
.sky-x{float:right}
@media (pointer:fine){#sky-purse{left:auto;right:12px;top:auto;bottom:12px;transform:none}}
@media (pointer:fine) and (max-width:1240px){#sky-purse{top:112px;bottom:auto}} /* narrow windows: the tools wrap to several rows, so under the keys instead */
@media (pointer:coarse){#sky-purse button,.sky-panel button{min-height:44px}#sky-purse span{display:none}}`;document.head.appendChild(style);
   purse=document.createElement('div');purse.id='sky-purse';document.body.appendChild(purse);
   menu=document.createElement('div');menu.className='sky-panel';menu.id='sky-menu';document.body.appendChild(menu);
   lordsBox=document.createElement('div');lordsBox.className='sky-panel';lordsBox.id='sky-lords';document.body.appendChild(lordsBox);
   for(const box of [purse,menu,lordsBox])for(const type of ['mousedown','pointerdown','click','touchstart'])box.addEventListener(type,e=>e.stopPropagation());
   purse.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.a;if(a==='home')goHome();else if(a==='build')toggle(menu);else if(a==='lords')toggle(lordsBox);else if(a==='place')place();else if(a==='turn')quarter=(quarter+1)&3;else if(a==='cancel')disarm();});
   menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='close')return closeMenus();const k=b.dataset.k;if(!k)return;
    if(b.dataset.t==='plan'){const c=P.CATALOGUE.find(c=>c[0]===k),ops=P.plan(c[0],c[2]);arm({name:c[1],ops,price:P.cost(ops)});}else{const d=P.THINGS[k];arm({name:d.name,kind:k,price:d.price});}});
   lordsBox.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='close')return closeMenus();const lord=lords.find(l=>l.I.id===+b.dataset.id);if(!lord)return;if(b.dataset.a==='visit'){closeMenus();visit(lord.I);}else if(b.dataset.a==='tribute')tribute(lord);});
   drawPurse();
  }
  const openNow=()=>menu?.classList.contains('on')||lordsBox?.classList.contains('on');
  function closeMenus(){menu?.classList.remove('on');lordsBox?.classList.remove('on');}
  function toggle(box){const on=!box.classList.contains('on');closeMenus();if(on){disarm();box.classList.add('on');if(box===menu)drawMenu();else drawLords();G.openWorld?.unlock?.();}}
  let purseText='';
  function drawPurse(){
   if(!purse)return;const siege=fort?.lab.siege?.state,left=Math.ceil(S.nextSiege-S.clock),wars=lords.filter(l=>l.L.war).length;
   const note=armed?`${armed.name} · ${armed.price}`:siege&&siege.phase!=='idle'?'Under siege: hold your banner':siegeBy&&left>0?`${siegeBy.I.lord}'s raiders in ${left} s`:wars?`At war with ${wars}`:'Your island';
   const html=`<b>◈ ${S.coins}</b><span>${note}</span>`+(armed?`<button data-a="place" class="hot">Place</button><button data-a="turn">Turn</button><button data-a="cancel">Cancel</button>`:`<button data-a="home" title="H">Home</button><button data-a="build" title="B" class="hot">Build</button><button data-a="lords" title="L">Lords</button>`);
   if(html!==purseText){purseText=html;purse.innerHTML=html;}
  }
  function drawMenu(){
   const item=(t,k,name,price,text,off)=>`<button class="sky-item" data-t="${t}" data-k="${k}"${off?' disabled':''}><span>${name} <i>◈ ${price}</i></span><small>${text}</small></button>`;
   menu.innerHTML=`<button class="sky-x" data-a="close">Close</button><h2>BUILD</h2><p>You have <b style="color:#ffd45a">◈ ${S.coins}</b>. Pick one, then click where it goes on your island. Single pieces come from the Build tool (4) and cost crowns too.</p>
<h3>Buildings</h3><div class="sky-grid">${P.CATALOGUE.map(c=>{const price=P.cost(P.plan(c[0],c[2]));return item('plan',c[0],c[1],price,c[3],S.coins<price);}).join('')}</div>
<h3>Traps</h3><div class="sky-grid">${Object.entries(P.THINGS).filter(([,d])=>d.kind==='trap').map(([k,d])=>item('thing',k,d.name,d.price,d.text,S.coins<d.price)).join('')}</div>
<h3>Altars</h3><div class="sky-grid">${Object.entries(P.THINGS).filter(([,d])=>d.kind==='altar').map(([k,d])=>item('thing',k,d.name,d.price,d.text,S.coins<d.price||S.things.filter(t=>t.k===k).length>=d.max)).join('')}</div>
<p style="margin-top:12px">Crowns come in slowly on their own, faster with Altars of Gold, and from beating raiders, holding a siege and taking a lord's banner.</p>`;
  }
  function drawLords(){
   if(!lordsBox?.classList.contains('on')&&lordsBox)return void 0;
   lordsBox.innerHTML=`<button class="sky-x" data-a="close">Close</button><h2>THE LORDS OF THE SKY</h2><p>Each has an island and builds on it. Visit and they watch you. Stay, or break what is theirs, and it is war: take their banner down to make them yield.</p>`+
    lords.map(l=>{const done=Math.min(100,Math.round(l.L.at/l.queue.length*100)),state=l.L.yield>S.clock?'Yielded to you':l.L.war?'<span class="war">At war with you</span>':done<100?`Building a ${l.I.style} · ${done}%`:`Keeps a ${l.I.style}`;
     return `<div class="sky-row"><em>${l.I.lord} ${l.I.title}<small>${state}</small></em><button data-a="visit" data-id="${l.I.id}">Visit</button>${l.L.war?`<button data-a="tribute" data-id="${l.I.id}">Tribute ◈ 200</button>`:''}</div>`;}).join('');
  }

  /* ---------------------------------------------------------------- travel */
  function goHome(){closeMenus();const b=bannerOn(HOME);teleport(b?b.x*.5+.5:HOME.x,HOME.y,(b?b.z*.5:HOME.z)+4,Math.PI);say('Home');}
  function visit(I){const t=Math.atan2(HOME.x-I.x,HOME.z-I.z),r=P.edge(I,t)-4;teleport(I.x+Math.sin(t)*r,I.y,I.z+Math.cos(t)*r,t+Math.PI);say(`${I.lord} ${I.title}'s island`);}
  let fellAt=0,told=false;

  /* ----------------------------------------------------------------- start */
  function start(host){
   ({fort,parent,pos,teleport}=host);ctx=fort.context;F=fort.F;world=fort.world;dress.tint=host.tint||null;
   dress();ui();
   if(!bannerOn(HOME))raise({type:'banner',mat:'wood',x:0,y:0,z:0,rot:0},cells(HOME.x),cells(HOME.y),cells(HOME.z),fort.actor);
   startLords();for(const t of S.things)thingMesh(t);
   ctx.onEvent(e=>{
    if(botOp)return;
    if(e.t==='place'&&charge){S.coins-=charge;charge=null;drawPurse();}
    // breaking what is a lord's is an act of war
    if((e.t==='hit'||e.t==='strike'||e.t==='blast'||e.t==='carve'||e.t==='remove')&&e.origin&&fort.lab.siege?.state.phase!=='wave'){const I=islandAt(e.origin[0],e.origin[2],4),lord=I&&lords.find(l=>l.I===I);if(lord&&(e.set.length||e.del.length))declare(lord,'you broke what is theirs');
     if(e.t==='blast')for(const l of lords)for(const g of l.guards){const d=Math.hypot(g.x-e.origin[0],g.y+1-e.origin[1],g.z-e.origin[2]),reach=(e.r||1)*3.2;if(d<reach)g.hp-=220*(1-d/reach);}}});
   // bullets reach the guards
   ctx.addTarget((o,d,range)=>{const all=[];for(const l of lords)for(const g of l.guards)all.push(g);const h=all.length&&G.FortSiege?.hitRayOn(all,o,d,range);
    return h&&{t:h.t,point:h.point,hit(dmg){h.attacker.hp-=h.head?dmg*2:dmg;fort.fx.chips(h.point[0],h.point[1],h.point[2],-d[0],.3,-d[2],'wood',5);}};});
   ctx.onTick(dt=>{S.clock+=dt;workThings(dt);workLords(dt);workBorders(dt);workSieges(dt);
    // off the edge and down to the land: say how to get back, once a fall
    if(pos.y<HOME.y-30&&S.clock-fellAt>30){fellAt=S.clock;say('H carries you home to your island');}
    if(!told&&S.clock>3&&!islandAt(pos.x,pos.z)){told=true;say('You hold an island in the sky. H takes you there · B builds');}
    if((saveAt-=dt)<0){saveAt=8;save();}});
   ctx.onDraw(dt=>{clock.value+=dt;ghostAt();if(bolt&&(boltFor-=dt)<=0)bolt.visible=false;const t=S.clock;
    for(const [t0,v] of things)if(v.live){if(t0.k==='brazier')v.live.scale.set(1+Math.sin(t*13)*.12,1+Math.sin(t*9+1)*.2,1+Math.cos(t*11)*.12);else if(t0.k==='gust'){v.live.rotation.z=t*2;v.live.material.color.setHex(v.cool>0?0x3a5560:0x8fe9ff);}else{v.live.rotation.y=t*1.2;v.live.position.y=2.3+Math.sin(t*2)*.12;}}
    for(const [m] of glow)m.material.opacity=.13+.05*Math.sin(t*1.3);
    if(Math.floor(t*2)!==drawPurse.at){drawPurse.at=Math.floor(t*2);drawPurse();}});
   started=true;
  }
  function key(e){
   if(!started||e.repeat)return false;
   if(e.code==='Escape'&&(armed||openNow())){disarm();closeMenus();return true;}
   if(openNow())return e.code!=='KeyB'&&e.code!=='KeyL'?true:(toggle(e.code==='KeyB'?menu:lordsBox),true);
   if(e.code==='KeyH'){goHome();return true;}
   if(e.code==='KeyB'){toggle(menu);return true;}
   if(e.code==='KeyL'){toggle(lordsBox);return true;}
   if(armed&&e.code==='KeyR'){quarter=(quarter+1)&3;return true;}
   if(armed&&(e.code==='Enter'||e.code==='KeyE'))return place();
   return false;
  }
  const api={get lordWork(){return lordWork;},free(fn){botOp=true;try{return fn();}finally{botOp=false;}},islands,surfaces,top,islandAt,noBuild,start,key,press:()=>armed?place():false,busy:openNow,home:HOME,
   get state(){return S;},give(n){earn(n);save();},war(id){const l=lords.find(l=>l.I.id===id);if(l)declare(l,'you asked for it');},siege(){S.nextSiege=S.clock+21;},visit(id){const I=islands[id];if(I)(I.home?goHome:visit)(I);},goHome,
   buy(kind){const c=P.CATALOGUE.find(c=>c[0]===kind);if(c){const ops=P.plan(c[0],c[2]);arm({name:c[1],ops,price:P.cost(ops)});}else if(P.THINGS[kind])arm({name:P.THINGS[kind].name,kind,price:P.THINGS[kind].price});},place,
   reset(){S=fresh();save();},
   inspect:()=>({coins:S.coins,clock:Math.round(S.clock),nextSiege:Math.round(S.nextSiege-S.clock),sieges:S.sieges,won:S.won,lost:S.lost,things:S.things.length,armed:armed?.name||null,
    lords:lords.map(l=>({id:l.I.id,lord:l.I.lord,style:l.I.style,at:l.L.at,of:l.queue.length,pieces:piecesOn(l.I),war:l.L.war,guards:l.guards.length,banner:!!bannerOn(l.I)})),homePieces:piecesOn(HOME),banner:!!bannerOn(HOME)})};
  return api;
 };
})(window);
