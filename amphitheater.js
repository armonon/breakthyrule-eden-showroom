'use strict';
window.createAmphitheater=function(T,scene,{reduced=false}={}){
 const origin=window.showroomAmphitheaterPosition;
 const root=new T.Group();root.name='Eden amphitheater';root.position.set(origin.x,0,origin.z);scene.add(root);
 const picks=[],lamps=[];
 const stone=new T.MeshStandardMaterial({color:0xc6ceca,roughness:.91});
 const wood=new T.MeshStandardMaterial({color:0x8a6041,roughness:.72});
 const dark=new T.MeshStandardMaterial({color:0x172522,roughness:.56,metalness:.22});
 const cone=new T.MeshStandardMaterial({color:0x333c3d,roughness:.87});
 const brass=new T.MeshStandardMaterial({color:0xcab477,roughness:.38,metalness:.58});
 const stoneMap=new T.TextureLoader().load('/assets/eden-stone-color.jpg');stoneMap.colorSpace=T.SRGBColorSpace;stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping;stoneMap.repeat.set(3,3);stone.map=stoneMap;
 // The forecourt is laid in rings of slabs round the stage: joints, a tone for each slab and a worn edge, all in the shader.
 const paved=stone.clone();paved.customProgramCacheKey=()=>'amphitheater-paving-1';
 paved.onBeforeCompile=s=>{s.uniforms.uCourt={value:new T.Vector2(origin.x,origin.z)};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCourt;').replace('#include <project_vertex>','#include <project_vertex>\nvCourt=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vCourt;uniform vec2 uCourt;float slabHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}`)
   .replace('#include <map_fragment>',`vec2 cp=vCourt.xz-uCourt;float cr=length(cp),ringAt=(cr-3.05)/.86,ring=floor(ringAt),mid=3.05+(ring+.5)*.86;
    float n=max(6.,floor(6.28318*mid/1.15)),turn=(atan(cp.y,cp.x)/6.28318+.5+slabHash(vec2(ring,3.)))*n,seg=mod(floor(turn),n);
    float gap=min(min(fract(ringAt),1.-fract(ringAt))*.86,min(fract(turn),1.-fract(turn))*6.28318*cr/n),aa=max(length(fwidth(vCourt.xz)),.002);
    float h=slabHash(vec2(ring,seg)),h2=slabHash(vec2(seg,ring+9.));
    // each slab is its own cut of the stone photo
    vec2 cut=vCourt.xz*.55+vec2(h,h2)*7.;vec4 slab=texture2D(map,cut,-.4);diffuseColor*=slab;
    diffuseColor.rgb*=.86+.3*h;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,1.,.88),h2*.7);
    float seen=1.-smoothstep(.02,.09,aa);// joints fade out before they are finer than a pixel
    diffuseColor.rgb*=mix(1.,.36+.64*smoothstep(.012-aa*.5,.022+aa,gap),max(seen,.35));diffuseColor.rgb*=mix(1.,.86+.14*smoothstep(.0,.12,gap),seen);`);};
 // Grain for everything of wood: one drawn picture, laid along each piece's length in metres.
 const grain=document.createElement('canvas');grain.width=grain.height=512;{const g=grain.getContext('2d'),hash=n=>{const t=Math.sin(n*127.1)*43758.5453;return t-Math.floor(t);};g.fillStyle='#e2d8cc';g.fillRect(0,0,512,512);
  for(let i=0;i<10;i++){g.fillStyle=`rgba(${hash(i)>.5?'92,60,36':'255,240,214'},${(.05+hash(i+30)*.12).toFixed(3)})`;g.fillRect(0,hash(i+7)*512,512,20+hash(i+50)*70);}
  for(let i=0;i<230;i++){const y=hash(i+100)*512,k=1+Math.floor(hash(i+400)*2);g.strokeStyle=hash(i+200)>.3?`rgba(74,44,24,${(.08+hash(i+500)*.3).toFixed(3)})`:'rgba(255,238,210,.2)';g.lineWidth=.5+hash(i+300)*1.7;g.beginPath();for(let x=0;x<=512;x+=16){const q=y+Math.sin(x/512*6.2832*k+i)*(1+hash(i+600)*4);x?g.lineTo(x,q):g.moveTo(x,q);}g.stroke();}
  for(let i=0;i<5;i++){const x=60+hash(i+900)*400,y=40+hash(i+950)*430;for(let r=9;r>1;r-=2){g.strokeStyle='rgba(58,32,16,.4)';g.lineWidth=1.3;g.beginPath();g.ellipse(x,y,r*2.4,r,0,0,6.3);g.stroke();}}}
 const grainMap=new T.CanvasTexture(grain);grainMap.colorSpace=T.SRGBColorSpace;grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping;grainMap.anisotropy=8;wood.map=grainMap;wood.color.set(0x9c7048);
 let planks=0;function alongGrain(g,w,h,d){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,L=w>=h&&w>=d?'X':h>=d?'Y':'Z',off=(++planks*.377)%1;
  for(let i=0;i<p.count;i++){const at={X:p.getX(i),Y:p.getY(i),Z:p.getZ(i)},side={X:Math.abs(n.getX(i)),Y:Math.abs(n.getY(i)),Z:Math.abs(n.getZ(i))},across='XYZ'.split('').find(a=>a!==L&&side[a]<.5)||'X';u.setXY(i,at[L]*.55+off*3,at[across]*1.5+off);}return g;}
 function mesh(geometry,material,x=0,y=0,z=0,parent=root){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 function box(w,h,d,x,y,z,mat=stone,parent=root){const g=new T.BoxGeometry(w,h,d);return mesh(mat===wood?alongGrain(g,w,h,d):g,mat,x,y,z,parent);}
 function disc(radius,height,x,y,z,mat){return mesh(new T.CylinderGeometry(radius,radius,height,64),mat,x,y,z);}
 const paving=disc(8.2,.12,0,-.08,0,paved);paving.name='Amphitheater forecourt';
 disc(3,.26,0,.05,0,dark);
 for(let z=-2.83;z<2.9;z+=.26){const width=2*Math.sqrt(9-z*z);box(width,.06,.245,0,.21,z,wood);}
 // Three stepped seating arcs with a central aisle and two open side entrances.
 for(let row=0;row<4;row++){
  const inner=3.75+row*1.02,outer=inner+.92,height=.14+row*.22;
  for(const [start,end] of [[-1.30,-.12],[.12,1.30]]){
   const shape=new T.Shape();
   for(let i=0;i<=48;i++){const a=start+(end-start)*i/48,x=Math.sin(a)*outer,z=Math.cos(a)*outer;if(!i)shape.moveTo(x,z);else shape.lineTo(x,z);}
   for(let i=48;i>=0;i--){const a=start+(end-start)*i/48;shape.lineTo(Math.sin(a)*inner,Math.cos(a)*inner);}shape.closePath();
   const terrace=mesh(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}),stone,0,height,0);terrace.rotation.x=Math.PI/2;
   const count=7+row*2;
   for(let i=0;i<count;i++){
    const a=start+(end-start)*(i+.5)/count,r=inner+.48;
    const seat=new T.Group();seat.position.set(Math.sin(a)*r,height,Math.cos(a)*r);seat.rotation.y=a;root.add(seat);
    box(.62,.29,.41,0,.145,0,stone,seat);box(.71,.075,.49,0,.32,0,wood,seat);
   }
  }
  box(1,.10,.86,0,height-.055,inner+.46,stone);
 }
 for(const z of [-1.6,-.7,.2]){
  const points=[];for(let i=0;i<=40;i++){const a=Math.PI*i/40;points.push(new T.Vector3(Math.cos(a)*3.3,.7+Math.sin(a)*3.6,z));}
  const rib=new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.105,8,false),ru=rib.attributes.uv;for(let i=0;i<ru.count;i++)ru.setXY(i,ru.getX(i)*6.5+z,ru.getY(i)*.9);mesh(rib,wood);
  for(const x of [-3.3,3.3])box(.21,.7,.21,x,.35,z,wood);
 }
 for(let i=1;i<16;i++){const a=Math.PI*i/16;box(.075,.08,2.2,Math.cos(a)*3.3,.7+Math.sin(a)*3.6,-.7,wood);}
 const sign=document.createElement('canvas');sign.width=1024;sign.height=256;
 const ctx=sign.getContext('2d');ctx.fillStyle='#17332d';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#eff5ee';ctx.textAlign='center';ctx.font='600 78px sans-serif';ctx.fillText('EDEN',512,112);ctx.font='28px sans-serif';ctx.fillText('S O U N D   G A R D E N',512,180);
 const signMap=new T.CanvasTexture(sign);signMap.colorSpace=T.SRGBColorSpace;
 mesh(new T.PlaneGeometry(2.55,.64),new T.MeshStandardMaterial({map:signMap,roughness:.9}),0,2.48,-1.64);
 const lampMat=new T.MeshStandardMaterial({color:0xffe4a4,emissive:0xffc477,emissiveIntensity:.7});
 for(let i=0;i<9;i++){const x=-2.8+i*.7;mesh(new T.SphereGeometry(.045,8,6),lampMat,x,3.0-.30*(1-(x/2.8)**2),-.35);}
 for(const x of [-3.05,3.05]){
  const speaker=new T.Group();speaker.position.set(x,.08,.75);root.add(speaker);
  // A two-way stage cabinet: soft-edged box on a plinth, a bass driver and a midrange each in a bolted ring with a
  // rubber surround and a dished cone, a wide horn on top, corner irons and a handle; the front is a shade lighter.
  const q=new T.Shape();q.moveTo(-.36,.02);q.lineTo(.36,.02);q.lineTo(.39,.05);q.lineTo(.39,1.64);q.lineTo(.36,1.67);q.lineTo(-.36,1.67);q.lineTo(-.39,1.64);q.lineTo(-.39,.05);
  mesh(new T.ExtrudeGeometry(q,{depth:.64,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2}),dark,0,.06,-.34,speaker);box(.9,.09,.8,0,.045,0,wood,speaker);
  box(.7,1.5,.012,0,.9,.326,cone,speaker);
  for(const [y,r] of [[.5,.285],[1.06,.2]]){
   const turn=(pts,mat,z)=>{const m=mesh(new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(a*r,b*r)),40),mat,0,y,z,speaker);m.rotation.x=Math.PI/2;m.castShadow=false;return m;};
   turn([[1.16,0],[1.16,.05],[1.12,.08],[1.02,.08],[1,.04]],brass,.332);// the ring
   turn([[1.01,.05],[.96,.11],[.9,.11],[.85,.04],[.82,.02]],dark,.332);// the surround
   turn([[.83,.03],[.6,-.0],[.34,-.02],[.3,.0]],cone,.336);turn([[.32,-.02],[.29,.08],[.2,.15],[.08,.18],[0,.185]],dark,.336);
   for(let k=0;k<8;k++){const a=(k+.5)/8*Math.PI*2,b=mesh(new T.CylinderGeometry(.009,.009,.012,6),dark,Math.cos(a)*r*1.08,y+Math.sin(a)*r*1.08,.332+r*.085,speaker);b.rotation.x=Math.PI/2;b.castShadow=false;}
  }
  {const mouth=[[-.27,.12],[.27,.12],[.27,-.12],[-.27,-.12]],throat=[[-.07,.05],[.07,.05],[.07,-.05],[-.07,-.05]],P=[],N=[],uv=[];// the horn: four flared faces and a dark throat
   for(let k=0;k<4;k++){const a=mouth[k],b=mouth[(k+1)%4],c=throat[(k+1)%4],d=throat[k];for(const [p,z] of [[a,.05],[d,.004],[c,.004],[a,.05],[c,.004],[b,.05]]){P.push(p[0],p[1],z);uv.push(0,0);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=mesh(g,cone,0,1.48,.334,speaker);m.castShadow=false;box(.14,.1,.004,0,1.48,.338,dark,speaker);
   for(const s of [1,-1]){box(.58,.02,.055,0,1.48+s*.13,.358,brass,speaker);box(.02,.28,.055,s*.28,1.48,.358,brass,speaker);}}
  for(const x of [-.39,.39])for(const y of [.12,1.69])for(const z of [-.32,.3])box(.05,.09,.09,x,y,z,brass,speaker);
  for(const s of [-1,1]){box(.02,.05,.24,s*.44,1.15,0,brass,speaker);for(const z of [-.1,.1])box(.04,.04,.03,s*.425,1.15,z,brass,speaker);}
  const led=box(.05,.02,.012,.31,1.28,.336,lampMat.clone(),speaker);lamps.push(led.material);
  // Joined by material before they are marked as pressable: a handful of draws, not seventy.
  window.mergeStaticMeshes?.(T,speaker,{skip:o=>o===led});
  speaker.traverse(n=>{if(n.isMesh){n.userData.amphitheater=true;picks.push(n);}});
 }
 const desk=new T.Group();desk.position.set(0,.22,-.55);root.add(desk);
 box(1.95,.10,.8,0,.90,0,dark,desk);
 // Slats face the audience, with a brass line under the lip; the side where you play is open, with a shelf.
 for(let i=0;i<17;i++)box(.085,.74,.035,-.84+i*.105,.46,.33,wood,desk);box(1.76,.74,.02,0,.46,.30,dark,desk);box(1.95,.018,.012,0,.86,.404,brass,desk);box(1.56,.03,.42,0,.24,.02,wood,desk);
 // The top: a drawn face plate read from the playing side (-z), its lit parts glowing by themselves.
 const plate=document.createElement('canvas'),glow=document.createElement('canvas');plate.width=glow.width=1280;plate.height=glow.height=512;{const g=plate.getContext('2d'),l=glow.getContext('2d'),both=f=>{f(g);f(l);};
  const base=g.createLinearGradient(0,0,0,512);base.addColorStop(0,'#2b3232');base.addColorStop(1,'#1b2121');g.fillStyle=base;g.fillRect(0,0,1280,512);l.fillStyle='#000';l.fillRect(0,0,1280,512);g.strokeStyle='#4b5552';g.lineWidth=4;g.strokeRect(10,10,1260,492);
  const inks=['#e8483c','#f0b429','#58c98b','#5aa9e6'];
  for(const s of [0,1]){const cx=s?1003:277;// a deck: jog wheel ring, screen with a wave, pads
   g.strokeStyle='#59635f';g.lineWidth=3;g.beginPath();g.arc(cx,256,190,0,6.3);g.stroke();for(let i=0;i<72;i++){const a=i/72*6.2832,q=i%6?178:170;g.strokeStyle=i%6?'#59635f':'#cab477';g.lineWidth=2;g.beginPath();g.moveTo(cx+Math.cos(a)*q,256+Math.sin(a)*q);g.lineTo(cx+Math.cos(a)*186,256+Math.sin(a)*186);g.stroke();}
   both(c=>{for(let i=0;i<4;i++){c.fillStyle=inks[i];c.fillRect((s?1205:37),92+i*86,38,56);}});}
  both(c=>{c.fillStyle='#07110f';c.fillRect(490,34,300,108);for(let i=0;i<96;i++){const v=Math.abs(Math.sin(i*.37)*Math.sin(i*.11+1))*38+4;c.fillStyle=inks[Math.floor(i/24)];c.fillRect(498+i*3,88-v,2,v*2);}c.fillStyle='#f7f1df';c.fillRect(639,40,2,96);});
  g.fillStyle='#d9d2bd';g.textAlign='center';g.font='bold 30px sans-serif';g.fillText('StemDeck',640,176);
  g.font='20px sans-serif';['Drums','Bass','Voice','Rest'].forEach((t,i)=>{const x=527+i*75;g.fillText(t,x,214);g.fillStyle='#0c1110';g.fillRect(x-5,300,10,150);g.fillStyle='#d9d2bd';for(let k=0;k<6;k++)g.fillRect(x-20,302+k*29,9,2);});}
 const plateMap=new T.CanvasTexture(plate),glowMap=new T.CanvasTexture(glow);for(const m of [plateMap,glowMap]){m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;}
 const top=mesh(new T.PlaneGeometry(1.87,.748),new T.MeshStandardMaterial({map:plateMap,roughness:.5,metalness:.3,emissive:0xffffff,emissiveMap:glowMap,emissiveIntensity:.75}),0,.953,0,desk);top.rotation.set(-Math.PI/2,0,Math.PI);top.castShadow=false;
 const px=x=>-(x-640)/1280*1.87,pz=y=>-(y-256)/512*.748;// a place on the plate, in the desk's metres
 for(let i=0;i<4;i++){const x=px(527+i*75);const knob=mesh(new T.CylinderGeometry(.017,.021,.028,14),dark,x,.967,pz(252),desk);box(.004,.004,.016,x,.983,pz(252)+.008,brass,desk);knob.castShadow=false;box(.036,.022,.02,x,.964,pz([330,392,346,420][i]),brass,desk);}
 for(const x of [-.81,.81])box(.09,.85,.68,x,.42,0,dark,desk);
 for(const x of [-.53,.53]){
  const platter=mesh(new T.CylinderGeometry(.23,.23,.025,36),dark,x,.97,0,desk);
  mesh(new T.CylinderGeometry(.07,.07,.03,24),brass,x,.985,0,desk);for(const r of [.12,.165,.21]){const groove=mesh(new T.TorusGeometry(r,.0022,4,40),cone,x,.9835,0,desk);groove.rotation.x=Math.PI/2;groove.castShadow=false;}
 }
 window.mergeStaticMeshes?.(T,desk);
 desk.traverse(n=>{if(n.isMesh){n.userData.amphitheater=true;n.userData.stemdeck=true;picks.push(n);}});
 for(let i=0;i<10;i++)box(.72,.045,.46,4.0+i*.46,-.015,-1.2-i*.28,stone);
 const marker=root.position.clone().add(new T.Vector3(0,1.35,-.55));
 return {root,pickables:picks,marker,
  blocks(p){const x=p.x-root.position.x,z=p.z-root.position.z,r=Math.hypot(x,z),a=Math.abs(Math.atan2(x,z));return z>0&&a>.15&&a<1.30&&[4.23,5.25,6.27,7.29].some(v=>Math.abs(r-v)<.35);},
  contains(p){return Math.hypot(p.x-root.position.x,p.z-root.position.z)<8.3;},
  groundHeight(p){const x=p.x-root.position.x,z=p.z-root.position.z,rr=x*x+z*z;if(rr>=59.9076)return 0;const r=Math.sqrt(rr);if(r<3)return .24;if(z>0&&Math.abs(Math.atan2(x,z))<1.30&&r>=3.75&&r<7.74)return .14+Math.min(3,Math.floor((r-3.75)/1.02))*.22;return 0;},
  update(time,playing){for(const material of lamps)material.emissiveIntensity=playing?(reduced?1:.85+.2*Math.sin(time*2)):.15;},
  inspect(){return {position:root.position.toArray(),seats:80,speakers:2};}
 };
};
