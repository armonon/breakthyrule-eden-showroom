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

 // Outside: a cube of polished black stone, solid but for the entrance. Tall panels with hairline joints, faint veins and
 // flecks; what it mirrors is worked out in the shader (the bowl, the ring of cypresses on its rim, the sky), so it costs
 // no picture and looks the same on every device. The sun's own gloss is held down: it turned the stone flat brown.
 const black=new T.MeshStandardMaterial({color:0x060609,roughness:.34,envMapIntensity:0});
 black.onBeforeCompile=s=>{const [gx,gz]=valley.path[valley.path.length-1];
  s.uniforms.uBowl={value:new T.Vector4(valley.x,-valley.depth,valley.z,valley.rim+2)};s.uniforms.uGap={value:Math.atan2(gz-valley.z,gx-valley.x)};
  s.vertexShader='varying vec3 vStone,vFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vStone=(modelMatrix*vec4(transformed,1.)).xyz;vFace=normalize(mat3(modelMatrix)*normal);');
  s.fragmentShader=`varying vec3 vStone,vFace;uniform vec4 uBowl;uniform float uGap;
float sH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 sP=vStone-uBowl.xyz,sF=abs(vFace);vec2 sU=sF.y>.5?sP.xz:sF.x>.5?vec2(sP.z,sP.y):vec2(sP.x,sP.y);
 vec2 sC=vec2((sU.x+4.2)/1.4,sF.y>.5?(sU.y+4.2)/1.4:sU.y/2.8),sI=floor(sC),sE=(.5-abs(fract(sC)-.5))*vec2(1.4,sF.y>.5?1.4:2.8);
 float sW=max(fwidth(sU.x),fwidth(sU.y)),sJ=min(sE.x,sE.y),sJoint=(1.-smoothstep(.004,.004+max(sW,.004),sJ))*clamp(.012/max(sW,.004),0.,1.),sTone=sH(sI+3.7);
 vec2 sV=sU+sTone*17.;float sBend=sN(sV*vec2(.7,.5))*.42+sN(sV*2.7)*.1+sN(sV*9.)*.05,sLine=abs(fract((sV.x*.8+sV.y*.42)*.42+sBend)-.5),sVein=((1.-smoothstep(.0,.006+sW*.5,sLine))*.8+(1.-smoothstep(0.,.05,sLine))*.13)*smoothstep(.42,.85,sN(sV*.9+5.));
 float sFleck=step(.985,sH(floor(sU*160.)))*(1.-smoothstep(.002,.008,sW)),sDust=smoothstep(.5,0.,sP.y-sN(sU*2.6)*.35)*smoothstep(.2,.8,sF.x+sF.z);
 diffuseColor.rgb=diffuseColor.rgb*(.75+.5*sTone)+vec3(.075,.07,.062)*sVein*.55+vec3(.05)*sFleck+vec3(.04,.036,.028)*sDust*.6;diffuseColor.rgb*=1.-.8*sJoint;`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.9,max(sDust*.8,sJoint));')
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
 reflectedLight.directSpecular*=.16;
 {vec3 look=normalize(vStone-cameraPosition),n=normalize(vFace);n=normalize(n+vec3(sTone-.5,sH(sI+9.1)-.5,sH(sI+1.3)-.5)*.012);vec3 r=reflect(look,n);
 vec2 q=sP.xz;float k=dot(q,r.xz),h2=max(dot(r.xz,r.xz),1e-4),t=(-k+sqrt(max(k*k+h2*(uBowl.w*uBowl.w-dot(q,q)),0.)))/h2;vec3 hit=sP+r*t;float y=hit.y+uBowl.y,a=atan(hit.z,hit.x);
 vec3 sky=mix(vec3(.62,.70,.60),vec3(.16,.40,.52),smoothstep(0.,.75,r.y));float far=sN(vec2(a*7.,2.))*1.5+sN(vec2(a*19.,5.))*.5;
 vec3 seen=mix(sky,vec3(.27,.36,.26),1.-smoothstep(1.4+far,2.2+far,y));
 float id=floor(a/.17647+.5),off=abs(a-id*.17647)*uBowl.w,tall=5.6+sH(vec2(id,4.))*1.7,up=clamp(y/tall,0.,1.),gap=step(.38,abs(atan(sin(a-uGap),cos(a-uGap))));
 float wide=.95*pow(1.-up,.45)*smoothstep(-.02,.12,up)+.12;wide*=.86+.28*sN(vec2(y*3.,id));
 seen=mix(seen,vec3(.035,.062,.03)*(.7+.7*sN(vec2(a*60.,y*4.))),(1.-smoothstep(wide-.12,wide+.1,off))*gap*step(y,tall));
 vec3 bank=mix(vec3(.085,.098,.066),vec3(.052,.078,.042),sN(hit.xz*1.1+hit.y))*(.85+.3*sN(hit.xz*3.+hit.y*2.))*mix(.5,1.,smoothstep(-5.,-.5,y));seen=mix(bank,seen,smoothstep(-.5,.35,y+sN(vec2(a*40.,1.))*.35));
 if(n.y>.5||sP.y>8.39)seen=vec3(.2,.27,.25);// (a ledge only takes the sky's light)
 float fres=(.05+.95*pow(1.-clamp(dot(-look,n),0.,1.),5.))*(n.y>.5?.14:1.);reflectedLight.indirectSpecular=seen*fres*(1.-.85*sDust)*(1.-.8*sJoint)*step(.5,1.-step(.5,-vFace.y));}`);};
 black.customProgramCacheKey=()=>'black-box-stone-4';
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

 // What it stands on: a plinth a hand proud of the wall, open at the door, and a raised surround to the entrance.
 {const g=.14,y0=-.2,y1=.2,z=outer.z1;slab(outer.x0-g,outer.x1+g,y0,y1,outer.z0-g,outer.z0);slab(outer.x0-g,outer.x0,y0,y1,outer.z0,z);slab(outer.x1,outer.x1+g,y0,y1,outer.z0,z);
  slab(outer.x0-g,door.x0-.2,y0,y1,z,z+g);slab(door.x1+.2,outer.x1+g,y0,y1,z,z+g);slab(door.x0-.2,door.x1+.2,y0,.012,z-.01,z+g+.1);
  slab(door.x0-.2,door.x0-.012,-.05,door.h+.2,z,z+.09);slab(door.x1+.012,door.x1+.2,-.05,door.h+.2,z,z+.09);slab(door.x0-.012,door.x1+.012,door.h+.012,door.h+.2,z,z+.09);
  slab(outer.x0-.06,outer.x1+.06,outer.h,outer.h+.12,outer.z0-.06,z+.06);}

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

 // A direct-to-garment printer in the cube's white room (an original machine, no maker's name): its operator stands at
 // +x. Two cheeks and a sloping hood round a real mouth; the platen with its tee slides in under a print head that runs
 // along a rail; ink windows, a tilted screen, a stand on castors with folded tees. Everything still is one mesh with its
 // colours and soft shade in the vertices. Drawn only from close by, since the cube hides it from everywhere else.
 const printer=new T.Group();printer.name='Garment printer';printer.position.set(printerAt.x,0,printerAt.z);printer.rotation.y=printerAt.turn;printer.visible=false;place.real.add(printer);
 const enamel=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.5});
 enamel.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.24,.62,smoothstep(.02,.5,vColor.g));').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*.42;');};
 enamel.customProgramCacheKey=()=>'btr-printer-1';
 const WHITE=0xdfe2e6,GRAPHITE=0x2b2e34,BLACK=0x0d0e10,STEEL=0x9aa0a8,RED=0xb01226;
 // A builder: shapes go in with a colour and a shade, one mesh comes out.
 function builder(){
  const P=[],N=[],C=[],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1),c=new T.Color();
  const put=(g,color,x=0,y=0,z=0,{rx=0,ry=0,rz=0,k=1}={})=>{const f=g.index?g.toNonIndexed():g;f.applyMatrix4(m.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one));
   const p=f.attributes.position,n=f.attributes.normal;c.set(color);for(let i=0;i<p.count;i++){const s=k*(.66+.17*(n.getY(i)+1))*(.95+.05*n.getX(i))*(.72+.28*Math.min(1,p.getY(i)/.5));P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.r*s,c.g*s,c.b*s);}
   f.dispose();if(f!==g)g.dispose();};
  // a side view (x, y pairs, corners rounded by r) pushed out along z, with softened edges
  const slab=(pts,z0,z1,color,{r=.02,bevel=.008,k=1}={})=>{const s=new T.Shape(),n=pts.length;for(let i=0;i<n;i++){const [px,py]=pts[(i+n-1)%n],[x,y,own]=pts[i],[nx,ny]=pts[(i+1)%n],R=own??r,a=Math.hypot(px-x,py-y),b=Math.hypot(nx-x,ny-y),A=Math.min(R,a/2)/a,B=Math.min(R,b/2)/b;
    const x0=x+(px-x)*A,y0=y+(py-y)*A;i?s.lineTo(x0,y0):s.moveTo(x0,y0);s.quadraticCurveTo(x,y,x+(nx-x)*B,y+(ny-y)*B);}s.closePath();
   const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,z1-z0-bevel*2),bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:5});g.translate(0,0,z0+bevel);put(g,color,0,0,0,{k});};
  const box=(x0,x1,y0,y1,z0,z1,color,o)=>slab([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,color,{r:.012,bevel:.006,...o});
  const tube=(r,len,color,x,y,z,o)=>put(new T.CylinderGeometry(r,r,len,14),color,x,y,z,o);
  const mesh=parent=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));const o=new T.Mesh(g,enamel);parent.add(o);return o;};
  return {put,slab,box,tube,mesh};
 }
 {const B=builder();
  // the stand: four square legs on castors, rails, a shelf with folded tees and a carton of blanks
  for(const x of [-.4,.4])for(const z of [-.68,.68]){B.box(x-.028,x+.028,.1,.66,z-.028,z+.028,GRAPHITE);B.tube(.045,.035,BLACK,x,.047,z,{rx:Math.PI/2});B.box(x-.02,x+.02,.06,.11,z-.03,z+.03,STEEL);}
  for(const z of [-.68,.68])B.box(-.38,.38,.585,.635,z-.02,z+.02,GRAPHITE);
  B.box(-.42,.42,.22,.245,-.7,.7,STEEL,{k:.8});
  [[0xf4f2ec,-.45],[0x17181a,-.45],[0xf4f2ec,-.45],[RED,-.45],[0x17181a,-.08],[0xd9cfb8,-.08],[0xf4f2ec,-.08]].forEach(([c,z],i)=>{const y=.262+(i<4?i:i-4)*.036;B.box(-.17+.012*(i%2),.17+.012*(i%2),y-.016,y+.017,z-.14,z+.14,c,{r:.015,bevel:.012,k:.92});});
  B.box(-.24,.26,.247,.5,.2,.6,0xb08a58,{k:.85});B.box(-.245,.265,.44,.446,.36,.44,0xd8c49a);
  // the bed the platen runs over, the cheeks, the hood
  B.slab([[-.5,.66],[.5,.66],[.53,.7],[.53,.79],[-.5,.79]],-.6,.4,WHITE);
  B.box(-.48,.48,.79,.797,-.58,.38,BLACK,{r:.002,bevel:.001});for(const z of [-.24,.04])B.box(-.42,.5,.797,.812,z-.012,z+.012,STEEL,{r:.003,bevel:.002});
  const cheek=[[-.52,.655],[.54,.655],[.56,.7],[.56,1.09,.07],[.46,1.17,.05],[-.08,1.395,.12],[-.52,1.33,.08]];
  B.slab(cheek,-.79,-.6,WHITE,{bevel:.014});B.slab(cheek,.4,.79,WHITE,{bevel:.014});
  B.slab([[-.5,1.02],[.5,1.02],[.525,1.05],[.52,1.09,.05],[.44,1.155,.05],[-.08,1.375,.12],[-.5,1.31,.08]],-.6,.4,GRAPHITE);
  B.box(-.5,-.46,.79,1.03,-.6,.4,BLACK);                                                             // the mouth's back wall
  B.slab([[.43,1.166],[-.03,1.359],[-.024,1.374],[.436,1.181]],-.5,.3,BLACK,{r:.004,bevel:.003});      // smoked window in the hood
  B.box(.521,.531,1.035,1.047,-.59,.39,RED,{r:.003,bevel:.002});                                      // a red line over the mouth
  B.tube(.013,.98,STEEL,.16,.985,-.1,{rx:Math.PI/2});B.tube(.013,.98,STEEL,.08,.985,-.1,{rx:Math.PI/2}); // the head's two rails
  // six ink windows in the right cheek, their levels a little different
  B.box(.556,.566,.73,1.02,.45,.74,BLACK,{r:.006,bevel:.003});
  [0x12a8dc,0xd8187f,0xf0cf12,0x050506,0xf4f4f2,0xf4f4f2].forEach((c,i)=>{const z=.482+i*.045,h=[.2,.16,.23,.13,.21,.18][i];B.box(.562,.57,.755,.755+h,z-.014,z+.014,c,{r:.004,bevel:.002});});
  // vents, a stop button, handles, the screen's arm
  for(let i=0;i<7;i++)B.box(-.34,.02,.8+i*.045,.815+i*.045,.785,.794,GRAPHITE,{r:.003,bevel:.002});
  for(let i=0;i<7;i++)B.box(-.34,.02,.8+i*.045,.815+i*.045,-.794,-.785,GRAPHITE,{r:.003,bevel:.002});
  B.tube(.034,.02,0xe0b400,.566,.9,-.695,{rz:Math.PI/2});B.tube(.024,.035,0xc80f1e,.582,.9,-.695,{rz:Math.PI/2});
  B.tube(.016,.16,GRAPHITE,.3,1.27,.6);B.box(.27,.33,1.33,1.36,.57,.63,GRAPHITE);
  B.mesh(printer).castShadow=true;}
 const panel=new T.Group();panel.position.set(.34,1.42,.6);panel.rotation.z=.42;printer.add(panel);
 {const B=builder();B.box(-.018,.014,-.12,.12,-.19,.19,GRAPHITE,{r:.01,bevel:.008});B.mesh(panel);}
 const screenArt=document.createElement('canvas');screenArt.width=512;screenArt.height=320;const screenTex=new T.CanvasTexture(screenArt);screenTex.colorSpace=T.SRGBColorSpace;screenTex.anisotropy=4;
 const screen=new T.Mesh(new T.PlaneGeometry(.336,.21),new T.MeshBasicMaterial({map:screenTex}));screen.rotation.y=Math.PI/2;screen.position.x=.016;panel.add(screen);
 const lamp=new T.Mesh(new T.SphereGeometry(.014,12,8),new T.MeshBasicMaterial({color:0x35ff7a}));lamp.position.set(.565,1.0,-.695);printer.add(lamp);
 // light inside the mouth, so the head and the tee are seen at work
 const strip=new T.Mesh(new T.BoxGeometry(.02,.008,.92),new T.MeshBasicMaterial({color:0xfff3dc}));strip.position.set(.3,1.014,-.1);printer.add(strip);
 const platen=new T.Group();platen.position.set(.5,.845,-.1);printer.add(platen);
 {const B=builder();B.box(-.33,.33,-.014,.012,-.23,.23,BLACK,{r:.05});B.box(-.12,.12,-.034,-.012,-.17,.17,STEEL);B.box(.33,.352,-.02,.014,-.07,.07,RED);B.mesh(platen);}
 const teeArt=document.createElement('canvas');teeArt.width=teeArt.height=512;{const g=teeArt.getContext('2d');g.scale(2,2);g.fillStyle='#fbfaf6';g.fillRect(0,0,256,256);
  g.strokeStyle='rgba(60,55,45,.05)';for(let i=0;i<256;i+=2){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.stroke();}
  g.strokeStyle='#d9d5cb';g.lineWidth=7;g.beginPath();g.arc(128,-14,52,.2,Math.PI-.2);g.stroke();
  g.fillStyle='#c8102e';g.beginPath();g.arc(118,136,44,0,7);g.arc(144,136,44,0,7);g.fill();g.fillStyle='#1d6b2c';g.beginPath();g.ellipse(150,78,22,9,-.6,0,7);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse(98,118,7,15,.5,0,7);g.fill();
  g.fillStyle='#111';g.font='700 20px Georgia,serif';g.textAlign='center';g.fillText('BREAK THY RULE',128,222);}
 const teeTex=new T.CanvasTexture(teeArt);teeTex.colorSpace=T.SRGBColorSpace;teeTex.anisotropy=4;
 const cloth=new T.MeshBasicMaterial({color:0xe9e6de}),tee=new T.Mesh(new T.BoxGeometry(.43,.012,.6),[cloth,cloth,new T.MeshBasicMaterial({map:teeTex}),cloth,cloth,cloth]);tee.position.y=.02;tee.rotation.y=Math.PI/2;platen.add(tee);
 const head=new T.Group();head.position.set(.12,.965,-.1);printer.add(head);
 {const B=builder();B.box(-.08,.09,-.045,.045,-.085,.085,GRAPHITE);B.box(.088,.094,-.02,.02,-.05,.05,RED,{r:.003,bevel:.001});B.box(-.05,.06,-.056,-.044,-.06,.06,STEEL);B.mesh(head);}
 // the shade under the machine: the white room has no shadows of its own
 {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.filter='blur(11px)';g.fillStyle='rgba(20,22,28,.62)';g.fillRect(34,24,60,80);const t=new T.CanvasTexture(c),shade=new T.Mesh(new T.PlaneGeometry(2,2.5),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.position.y=.012;printer.add(shade);}
 // its name plate, on the hood over the mouth
 {const c=document.createElement('canvas');c.width=512;c.height=64;const g=c.getContext('2d');g.fillStyle='#e9e4d8';g.font='700 34px Georgia,serif';g.textBaseline='middle';g.fillText('BREAK THY RULE',64,34);g.fillStyle='#d3122c';g.beginPath();g.arc(25,38,13,0,7);g.arc(39,38,13,0,7);g.fill();g.fillStyle='#3f9a55';g.beginPath();g.ellipse(39,15,10,4.5,-.6,0,7);g.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const plate=new T.Mesh(new T.PlaneGeometry(.4,.05),new T.MeshBasicMaterial({map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));plate.rotation.y=Math.PI/2;const tilt=new T.Group();tilt.position.set(.4835,1.1225,-.32);tilt.rotation.z=Math.atan2(.08,.065);tilt.add(plate);printer.add(tilt);}
 function paintScreen(text){const g=screenArt.getContext('2d');g.setTransform(2,0,0,2,0,0);g.fillStyle='#07131a';g.fillRect(0,0,256,160);g.fillStyle='#0f2a36';g.fillRect(0,0,256,24);g.textAlign='left';g.fillStyle='#7fe7ff';g.font='700 13px ui-monospace,Menlo,monospace';g.fillText('GARMENT LAB',10,16);g.fillStyle='#35ff7a';g.beginPath();g.arc(243,12,4,0,7);g.fill();
  g.fillStyle='#e9fbff';g.font='700 21px ui-monospace,Menlo,monospace';g.fillText(text,10,62);g.font='12px ui-monospace,Menlo,monospace';g.fillStyle='#8fb6c2';g.fillText('ART   APPLE',10,86);g.fillText('BLANK TEE, WHITE',10,103);
  g.strokeStyle='#2b5666';g.strokeRect(10.5,122.5,235,10);g.fillStyle='#35ff7a';g.fillRect(12,124,text.startsWith('READY')?232:96,7);screenTex.needsUpdate=true;}
 paintScreen('READY TO PRINT');
 // The room's sign was taken down at the owner's request (December 2026).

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
  printer.visible=inRoom;window.edenWhiteRoom=inRoom&&lx>inner.x0&&lx<inner.x1&&lz>inner.z0&&lz<inner.z1;
  const was=near;near=inRoom&&isOpen&&!leaving&&Math.hypot(lx-printerAt.x,lz-printerAt.z)<2.7&&lz<inner.z1;
  if(near!==was)showPrompt(near);
  if(inRoom&&!reduced){const t=performance.now()/1000,cycle=(t%9)/9,out=cycle<.18?cycle/.18:cycle<.3?1:cycle<.48?1-(cycle-.3)/.18:0,e=out*out*(3-2*out);
   platen.position.x=.1+.46*e;head.position.z=-.1+(out<.02?Math.sin(t*5.2)*.36:.38);lamp.material.color.setHex(out<.02?0xffb020:0x35ff7a);}
 };
 place.printer={inspect:()=>({open:open(),broken:broken(),near,sealed:seal.visible,shown:printer.visible}),enter};
 return place;
};
