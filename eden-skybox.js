'use strict';
// The garden is a painted enclosure: four tall walls that render the same sky as the real dome,
// with a matte-painted treeline at the horizon. Up close the panel seams shimmer through, and the
// wall behind the "where is god ?" sign hides a door onto the long brick road.
window.createEdenSkybox=function(T,scene,{sky,roadX,reduced=false,bounds={minX:-23,maxX:23,minZ:-21.5,maxZ:32}}){
 const height=26;
 const door={x:roadX,z:bounds.minZ,width:2.2,height:3.3};
 const root=new T.Group();root.name='Eden sky box';scene.add(root);
 const uniforms={
  roadNight:sky.material.uniforms.roadNight,photoMap:sky.material.uniforms.photoMap,photoSky:sky.material.uniforms.photoSky,photoSun:sky.material.uniforms.photoSun,time:{value:0},
  doorRect:{value:new T.Vector4(door.x-door.width/2,0,door.x+door.width/2,door.height)},
  doorZ:{value:door.z},doorGlow:{value:0},
  glitch:{value:0},flicker:{value:0},flash:{value:0},flashAt:{value:new T.Vector3()}
 };
 const vertexShader='varying vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
 const fragmentShader=`varying vec3 vWorld;uniform float roadNight,time,doorZ,doorGlow,glitch,flicker,flash;uniform vec3 flashAt;uniform vec4 doorRect;${window.edenPhotoSkyChunk}
 float hash(float n){return fract(sin(n)*43758.5453);}
 float noise(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}
 vec3 skyColor(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.87,.91,.79),vec3(.24,.58,.79),pow(h,.55));
  vec3 sun=normalize(vec3(-.38+glitch*.09*sign(sin(time*37.)),.32+glitch*.05*sign(sin(time*23.)),-.8));float s=max(dot(d,sun),0.);c+=vec3(1.,.72,.34)*pow(s,45.)*.36;c+=vec3(1.,.92,.7)*smoothstep(.9993,.9998,s)*2.;
  vec3 night=mix(vec3(.075,.11,.095),vec3(.009,.019,.023),pow(h,.45));float moon=max(dot(d,normalize(vec3(-.38,.62,-.64))),0.);night+=vec3(.72,.83,.71)*smoothstep(.99965,.9999,moon)*1.4;return mix(c,night,roadNight);}
 float hash2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);}
 float fbm2(vec2 p){return noise2(p)*.55+noise2(p*2.17+7.3)*.29+noise2(p*4.71+3.1)*.16;}
 // One row of trees all round: n crowns, each its own width and height. x: how far below the crown's edge, y: across the crown (-1..1), z: its own shade.
 vec3 treeRow(float turn,float e,float n,float tall,float seed){
  float a=turn*n,cell=floor(a);vec3 best=vec3(-1.,0.,0.);
  for(int k=-1;k<=1;k++){float id=mod(cell+float(k)+n,n)+seed,r1=hash(id*1.37),r2=hash(id*2.91+4.);
   float x=(a-cell-float(k)-.5-(r1-.5)*.5)/(.55+.4*r2),top=tall*(.45+.55*hash(id*.73+9.))*sqrt(max(0.,1.-x*x))-e;
   if(top>best.x)best=vec3(top,x,r2);}
  return best;}
 vec3 landBeyond(vec3 col,vec3 dir){
  float e=dir.y,turn=atan(dir.x,dir.z)/6.2831853+.5;vec2 round=normalize(dir.xz);float lap=abs(turn-.5); // for the fine detail: no seam where the turn starts over
  vec3 mist=vec3(.70,.76,.68),sunward=normalize(vec3(-.38,0.,-.8));float glow=.5+.5*dot(vec3(round.x,0.,round.y),sunward);
  mist=mix(mist,vec3(.86,.83,.66),glow*glow*.7);vec3 land=col;float cover=0.;
  if(e>=-.01){
   // Three ranges of hills, each nearer one lower, greener and clearer of the haze.
   for(int i=0;i<3;i++){float f=float(i),q=fbm2(round*(2.1+f*1.9)+f*13.7),ridge=(.155-.047*f)*(.3+1.1*q*q*1.6);
    float edge=smoothstep(ridge+.0016,ridge-.0016,e);
    float fold=fbm2(vec2(lap*(150.+f*110.),e*(46.+f*22.)+f*5.));
    vec3 c=mix(vec3(.40,.53,.58),vec3(.24,.32,.19),f*.5)*(.82+.36*fold);
    c=mix(c,mist,.72-.2*f+.22*(1.-smoothstep(0.,max(ridge,.001),e)));land=mix(land,c,edge);cover=max(cover,edge);}
  }else{
   // Meadow: where the look meets the ground, so its patches pass by properly as you walk.
   float far=1.7/max(-e,.012);vec2 g=cameraPosition.xz+round*far;
   float broad=fbm2(g*.021+4.),mid=fbm2(g*.13),fine=noise2(g*vec2(1.7,1.9));
   vec3 c=mix(vec3(.17,.225,.085),vec3(.36,.335,.16),smoothstep(.36,.66,broad));
   c*=.72+.4*mid+.16*(fine-.5)*(1.-smoothstep(25.,70.,far));
   c=mix(c,vec3(.10,.14,.06),smoothstep(.56,.68,noise2(g*.055+21.))*.45);
   // The real lawn ends at the wall's foot: the meadow starts out in the lawn's own colour and drifts into its own, in
   // patches, over the first stretch beyond, so no line shows where one takes over from the other.
   float past=far-length(vWorld.xz-cameraPosition.xz)+(mid-.5)*14.;
   float turf=(noise2(g*11.)+noise2(g*27.)-1.)*(1.-smoothstep(9.,30.,far));
   c=mix(vec3(.52,.49,.345)*(.86+.28*mid+.16*turf),c,smoothstep(1.,24.,past));
   land=mix(c,mist,.62*(1.-exp(-far*.012)));cover=1.;
  }
  // Two rows of trees standing on the far edge of the meadow, lit from the sun's side.
  if(e<.075&&e>-.03){for(int i=0;i<2;i++){float f=float(i),foot=-.006-.012*f;
   vec3 t=treeRow(turn+f*.0031,e-foot+(.017+.008*f)*(fbm2(vec2(lap*(1500.-f*500.),e*(239.-f*80.)))-.5),310.-f*110.,.034+.026*f,f*331.);
   float gap=smoothstep(.34,.46,noise2(round*(5.+f*2.)+f*31.)+.12*(1.-f));
   float body=smoothstep(0.,.0022,t.x)*smoothstep(foot-.001,foot+.0015,e)*gap;
   if(body>0.){float leaf=fbm2(vec2(lap*(2600.-f*900.),e*(414.-f*143.))),up=clamp((e-foot)/.05,0.,1.);
    vec3 c=mix(vec3(.085,.125,.055),vec3(.33,.35,.14),clamp(.02+.62*up+1.1*(leaf-.45)+.18*t.y,0.,1.)*(.7+.3*glow));
    c=mix(c,c*vec3(1.25,1.05,.7),t.z*.5);land=mix(land,mix(c,mist,.42-.2*f),body);cover=max(cover,body);}}}
  land*=mix(vec3(1.),vec3(.10,.155,.15),roadNight);
  return mix(col,land,cover);}
 void main(){
  float u=vWorld.x+vWorld.z,y=vWorld.y,dist=distance(cameraPosition,vWorld);
  if(gl_FrontFacing){
   vec3 dir=normalize(vWorld-cameraPosition);vec3 col=skyColor(dir);
   // The painted country beyond the walls (landBeyond): drawn by view direction, so it stays at eye level wherever you stand.
   if(dir.y<.2&&(photoSky.x<.5||roadNight>.01))col=landBeyond(col,dir);
   if(photoSky.x>.5)col=mix(edenPhotoSky(dir),col,roadNight);
   float near=max(1.-smoothstep(3.5,10.5,dist),flicker*.85);
   vec2 g=abs(fract(vec2(u,y)/3.)-.5);float seam=smoothstep(.484,.497,max(g.x,g.y));
   col=mix(col,col*.74,seam*near);col+=vec3(.55,.8,1.)*seam*near*(.16+.1*sin(time*2.+y*.7+u*.3));
   col+=vec3(.6,.78,1.)*near*.05*smoothstep(.96,1.,sin(y*11.-time*2.6));
   float onDoor=1.-step(.25,abs(vWorld.z-doorZ));
   vec2 dd=min(abs(vWorld.xy-doorRect.xy),abs(vWorld.xy-doorRect.zw));
   float inside=step(doorRect.x-.02,vWorld.x)*step(vWorld.x,doorRect.z+.02)*step(vWorld.y,doorRect.w+.02);
   float frame=inside*onDoor*(1.-smoothstep(.018,.05,min(dd.x,dd.y)));
   float doorNear=1.-smoothstep(2.5,8.,dist);
   col=mix(col,vec3(1.,.93,.7),frame*clamp(doorNear*.6+doorGlow,0.,.8));
   // Glitches: the painted sky tears in horizontal bands, and impacts light up the panels.
   float row=floor(y*1.6+time*24.);float tear=step(.93,fract(sin(row*91.7)*43758.5))*glitch;
   col=mix(col,col.brg*1.15,tear);col+=vec3(.6,.85,1.)*flash*exp(-distance(vWorld,flashAt)*.9);
   gl_FragColor=vec4(col,1.);
  }else{
   // The outside is plain scaffold panelling, like the back of a stage set.
   vec2 g=abs(fract(vec2(u,y)/3.)-.5);float seam=smoothstep(.47,.495,max(g.x,g.y));
   vec3 col=mix(vec3(.30,.33,.33),vec3(.10,.12,.13),roadNight)*(.9+.1*noise(u*.5+floor(y/3.)*13.));
   col=mix(col,col*.45,seam);col+=vec3(.25,.35,.42)*seam*.12*(1.-smoothstep(4.,20.,dist));
   gl_FragColor=vec4(col,1.);
  }
 }`;
 // Front faces only: the walls face into the garden, so from beyond Eden (the brick road, the battle) the box is
 // invisible instead of showing its back as grey scaffold panelling.
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.FrontSide});
 // From Nu Apple the near walls show nothing (front faces only) but the far ones stood as dark slabs against the night sky: out there none is drawn.
 const walls=[];let inside=true;
 function wall(width,x,z,rotation,y=height/2,h=height){
  const mesh=new T.Mesh(new T.PlaneGeometry(width,h),material);mesh.position.set(x,y,z);mesh.rotation.y=rotation;mesh.name='Sky box wall';root.add(mesh);walls.push(mesh);return mesh;
 }
 const w=bounds.maxX-bounds.minX,d=bounds.maxZ-bounds.minZ,cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;
 wall(w,cx,bounds.maxZ,Math.PI);
 wall(d,bounds.maxX,cz,-Math.PI/2);
 wall(d,bounds.minX,cz,Math.PI/2);
 // North wall is cut around the hidden door.
 const left=door.x-door.width/2-bounds.minX,right=bounds.maxX-(door.x+door.width/2);
 // Pieces overlap the opening slightly (the door sits just in front) so no hairline cracks show.
 const lap=.04;
 wall(left+lap,bounds.minX+(left+lap)/2,bounds.minZ,0);
 wall(right+lap,bounds.maxX-(right+lap)/2,bounds.minZ,0);
 wall(door.width,door.x,bounds.minZ,0,door.height-lap+(height-door.height+lap)/2,height-door.height+lap);
 const hinge=new T.Group();hinge.name='Sky box door';hinge.position.set(door.x-door.width/2,0,door.z+.012);root.add(hinge);
 const panel=new T.Mesh(new T.PlaneGeometry(door.width,door.height),material);panel.position.set(door.width/2,door.height/2,0);panel.userData.skyDoor=true;panel.name='Sky box door panel';hinge.add(panel);
 const brass=new T.MeshStandardMaterial({color:0xcfae62,metalness:.85,roughness:.28,emissive:0x3b2a08,emissiveIntensity:.4});
 const knob=new T.Mesh(new T.SphereGeometry(.055,16,12),brass);knob.position.set(door.width-.22,1.08,.06);knob.userData.skyDoor=true;hinge.add(knob);
 const backKnob=knob.clone();backKnob.position.z=-.06;hinge.add(backKnob);
 const keyhole=new T.Mesh(new T.CircleGeometry(.018,12),new T.MeshBasicMaterial({color:0x14100a}));keyhole.position.set(door.width-.22,.96,.012);hinge.add(keyhole);
 const frameMaterial=new T.MeshStandardMaterial({color:0x2b2f30,roughness:.8,metalness:.3});
 for(const x of [-door.width/2-.06,door.width/2+.06]){const post=new T.Mesh(new T.BoxGeometry(.12,door.height+.12,.3),frameMaterial);post.position.set(door.x+x,(door.height+.12)/2,door.z-.16);root.add(post);}
 const lintel=new T.Mesh(new T.BoxGeometry(door.width+.24,.12,.3),frameMaterial);lintel.position.set(door.x,door.height+.06,door.z-.16);root.add(lintel);
 const threshold=new T.Mesh(new T.BoxGeometry(door.width,.04,.5),frameMaterial);threshold.position.set(door.x,.02,door.z-.3);threshold.receiveShadow=true;root.add(threshold);
 // Warm light spills through the gap when the door opens.
 const spill=new T.PointLight(0xffd9a0,0,9,1.6);spill.position.set(door.x,2.2,door.z-.8);root.add(spill);
 // The way to the arena is never a secret: a lit sign over the door, a glowing frame and arrows on the ground.
 const glowMat=color=>new T.MeshBasicMaterial({color,transparent:true,toneMapped:false,fog:false,depthWrite:false});
 const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=256;
 {const c=signCanvas.getContext('2d');c.fillStyle='rgba(18,12,8,.92)';c.fillRect(0,0,1024,256);c.strokeStyle='#ffc56b';c.lineWidth=10;c.strokeRect(14,14,996,228);
  c.textAlign='center';c.textBaseline='middle';c.shadowColor='#ff5a3c';c.shadowBlur=36;c.fillStyle='#fff1d6';c.font='700 132px "Barlow Condensed","Arial Narrow",sans-serif';c.fillText('NU APPLE',512,112);
  c.shadowBlur=12;c.fillStyle='#ffc56b';c.font='600 46px "DM Sans",Arial,sans-serif';c.fillText('OPEN MATCH  ·  WALK THROUGH THE DOOR',512,206);}
 const signTex=new T.CanvasTexture(signCanvas);signTex.colorSpace=T.SRGBColorSpace;signTex.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(2.7,.675),new T.MeshBasicMaterial({map:signTex,transparent:true,toneMapped:false,fog:false}));
 sign.position.set(door.x,door.height+.66,door.z+.225);sign.name='Arena sign';root.add(sign);
 // The door's own front, in the manner of a fair pavilion: bronze jambs on plinths, a cornice, the sign in a marquee ringed
 // with bulbs, a sunburst over it and a lantern either side. All fixed, joined by material, nothing in the way of the door.
 {const front=new T.Group();front.name='Nu Apple door front';front.position.set(door.x,0,door.z);root.add(front);
  const bronze=new T.MeshStandardMaterial({color:0x6d5130,metalness:.72,roughness:.42,emissive:0x1d1206,emissiveIntensity:.5}),night=new T.MeshStandardMaterial({color:0x182026,roughness:.7,metalness:.2}),stoneM=new T.MeshStandardMaterial({color:0xbcb29b,roughness:.9}),lit=new T.MeshBasicMaterial({color:0xffe3a8,toneMapped:false});
  const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);front.add(o);return o;},slab=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z),W=door.width/2,H=door.height;
  for(const s of [-1,1]){const x=s*(W+.27);
   slab(.44,.34,.36,stoneM,x,.17,.17);slab(.38,.06,.31,bronze,x,.37,.16);slab(.3,H-.45,.2,night,x,.4+(H-.45)/2,.12);
   for(let k=-1;k<=1;k++)add(new T.CylinderGeometry(.036,.036,H-.85,10),bronze,x+k*.085,.55+(H-.85)/2,.225);
   slab(.34,.05,.25,bronze,x,.5,.14);slab(.34,.05,.25,bronze,x,H-.27,.14);slab(.42,.2,.32,bronze,x,H-.03,.16);
   // the lantern: an iron arm, a cap, four bars and the lit glass
   const lx=s*(W+.27),ly=2.2;slab(.04,.04,.34,bronze,lx,ly+.32,.39);add(new T.ConeGeometry(.13,.12,6),bronze,lx,ly+.24,.52);add(new T.CylinderGeometry(.075,.055,.26,6),lit,lx,ly+.05,.52);add(new T.CylinderGeometry(.07,.04,.05,6),bronze,lx,ly-.1,.52);
   for(let k=0;k<6;k++){const q=k*Math.PI/3+Math.PI/6;add(new T.CylinderGeometry(.007,.007,.28,4),bronze,lx+Math.cos(q)*.074,ly+.05,.52+Math.sin(q)*.074);}}
  slab(door.width+1.05,.1,.36,bronze,0,H+.12,.18);slab(door.width+1.2,.06,.42,bronze,0,H+.2,.2);
  const y=H+.66,w=2.94,h=.9;slab(w,h,.2,night,0,y,.11);for(const s of [-1,1]){slab(w+.06,.04,.25,bronze,0,y+s*(h/2),.125);slab(.04,h+.04,.25,bronze,s*(w/2+.01),y,.125);}
  const bulb=new T.SphereGeometry(.026,8,6);for(let k=0;k<=18;k++){const x=-1.4+k*2.8/18;for(const s of [-1,1])add(bulb,lit,x,y+s*.392,.226);}for(let k=1;k<5;k++)for(const s of [-1,1])add(bulb,lit,s*1.4,y-.392+k*.157,.226);
  const top=y+h/2+.02;for(let k=0;k<=10;k++){const q=k*Math.PI/10,L=k%2?.4:.56,r=slab(.05,L,.04,bronze,Math.cos(q)*(L/2+.16),top+Math.sin(q)*(L/2+.16),.1);r.rotation.z=q-Math.PI/2;}
  add(new T.CylinderGeometry(.17,.17,.08,24,1,false,-Math.PI/2,Math.PI),bronze,0,top,.1).rotation.x=-Math.PI/2;add(new T.SphereGeometry(.07,14,10),lit,0,top+.07,.14);
  slab(door.width+1.1,.07,.55,stoneM,0,.035,.3);// one low step
  window.mergeStaticMeshes?.(T,front);
  // Seen from Nu Apple, the same board names the way home.
  const cv=document.createElement('canvas');cv.width=1024;cv.height=314;const c=cv.getContext('2d');c.fillStyle='#10201a';c.fillRect(0,0,1024,314);c.strokeStyle='#d9b468';c.lineWidth=9;c.strokeRect(18,18,988,278);c.lineWidth=3;c.strokeRect(34,34,956,246);
  c.textAlign='center';c.textBaseline='middle';c.shadowColor='#8fd07a';c.shadowBlur=30;c.fillStyle='#f3f6dc';c.font='700 150px "Barlow Condensed","Arial Narrow",sans-serif';c.fillText('EDEN',512,130);c.shadowBlur=8;c.fillStyle='#d9b468';c.font='600 46px "DM Sans",Arial,sans-serif';c.fillText('BACK TO THE GARDEN',512,238);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;const home=new T.Mesh(new T.PlaneGeometry(2.88,.883),new T.MeshBasicMaterial({map:tex,toneMapped:false}));home.name='Way back to Eden';home.position.set(0,y,-.03);home.rotation.y=Math.PI;front.add(home);}
 const frameGlow=glowMat(0xffc56b),edge=.07;
 for(const [w,h,x,y] of [[edge,door.height,door.x-door.width/2-edge/2,door.height/2],[edge,door.height,door.x+door.width/2+edge/2,door.height/2],[door.width+edge*2,edge,door.x,door.height+edge/2]]){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),frameGlow);m.position.set(x,y,door.z+.04);m.name='Arena door glow';root.add(m);}
 const arrowShape=new T.Shape();arrowShape.moveTo(-.5,-.2);arrowShape.lineTo(0,.25);arrowShape.lineTo(.5,-.2);arrowShape.lineTo(.5,.05);arrowShape.lineTo(0,.5);arrowShape.lineTo(-.5,.05);arrowShape.closePath();
 const arrows=[0,1,2].map(i=>{const m=new T.Mesh(new T.ShapeGeometry(arrowShape),glowMat(0xff7a4a));m.rotation.x=-Math.PI/2;m.position.set(door.x,.035,door.z+1.6+i*1.5);m.name='Arena arrow';root.add(m);return m;});
 const doorBeacon=new T.PointLight(0xffb36b,1.4,7,1.8);doorBeacon.position.set(door.x,door.height+.5,door.z+1.1);root.add(doorBeacon);
 root.traverse(n=>{if(n.isMesh){n.castShadow=false;n.frustumCulled=n.material!==material;}});
 // Standing open, the doorway is a sheet of light: what is past it only exists once you step through (garden.js nightNear).
 const veil=(()=>{const c=document.createElement('canvas');c.width=64;c.height=96;const g=c.getContext('2d'),r=g.createRadialGradient(32,50,4,32,50,62);r.addColorStop(0,'#ffffff');r.addColorStop(.45,'#ffeec2');r.addColorStop(1,'#f0a95c');g.fillStyle=r;g.fillRect(0,0,64,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(door.width,door.height),new T.MeshBasicMaterial({map:t,fog:false,toneMapped:false}));m.name='Light in the doorway';m.position.set(door.x,door.height/2,door.z-.06);m.visible=false;m.userData.noHit=true;m.raycast=()=>{};root.add(m);return m;})();
 let open=0,target=0,found=false,lastNear=0;const glitches=[];
 const marker=new T.Vector3(door.x,1.75,door.z+.35);
 function passable(){return open>.72;}
 return {
  bounds,door,marker,root,pickables:[panel,knob],
  isOpen:()=>target===1,
  get found(){return found;},
  open(){target=1;found=true;},
  close(){target=0;},
  toggle(){target=target?0:1;if(target)found=true;},
  distance(position){return Math.hypot(position.x-door.x,position.z-door.z);},
  blocks(next,previous){
   const pad=.4,halfGap=door.width/2-.32;
   const crossing=(previous.z-door.z)*(next.z-door.z)<=0||Math.abs(next.z-door.z)<pad;
   if(!crossing)return false;
   if(next.x<bounds.minX||next.x>bounds.maxX)return false;
   return !(passable()&&Math.abs(next.x-door.x)<halfGap);
  },
  update(time,viewer,dt=.016){
   if(viewer){const within=viewer.position.z>bounds.minZ-.6;if(within!==inside){inside=within;for(const w of walls)w.visible=within;}}
   const clock=performance.now()/1000;let g=0,f=0,fl=0;
   for(let i=glitches.length-1;i>=0;i--){const e=glitches[i],age=clock-e.start,life=e.kind==='flash'?.8:e.kind==='seams'?1.6:1.1;if(age>life){glitches.splice(i,1);continue;}
    const k=e.strength*(1-age/life)*(age<.05?age/.05:1);
    if(e.kind==='sun')g=Math.max(g,k*(Math.sin(age*60)>0?1:.3));if(e.kind==='seams')f=Math.max(f,k*(Math.sin(age*31)>-.2?1:0));if(e.kind==='flash'){fl=Math.max(fl,k);uniforms.flashAt.value.copy(e.at);}}
   uniforms.glitch.value=g;uniforms.flicker.value=f;uniforms.flash.value=fl;
   uniforms.time.value=reduced?0:time;
   const step=reduced?1:Math.min(1,dt*1.4);open+=Math.sign(target-open)*Math.min(Math.abs(target-open),step);
   const eased=open*open*(3-2*open);hinge.rotation.y=eased*1.72;spill.intensity=eased*6;veil.visible=open>.01;
   const near=viewer?Math.hypot(viewer.position.x-door.x,viewer.position.z-door.z):99;
   knob.visible=backKnob.visible=keyhole.visible=true;
   uniforms.doorGlow.value=found?.8:.6;
   // Arrows pulse towards the door while anyone is in sight of it; the frame breathes.
   let pulsing=false;
   if(!reduced&&near<40){pulsing=true;arrows.forEach((a,i)=>{a.material.opacity=.35+.65*Math.max(0,Math.sin(clock*3-i*.9));});frameGlow.opacity=.75+.25*Math.sin(clock*2);}
   else{arrows.forEach(a=>{a.material.opacity=.85;});frameGlow.opacity=1;}
   // Close quietly once everyone has wandered away again.
   if(target&&near>26&&viewer.position.z>door.z){if(!lastNear)lastNear=time;else if(time-lastNear>6)target=0;}else lastNear=0;
   return Math.abs(target-open)>.001||glitches.length>0||pulsing;
  },
  // Brief faults in the painted sky, driven by eden-secrets.js.
  glitch(kind,{at,strength=1}={}){if(reduced)return;glitches.push({kind,start:performance.now()/1000,strength,at:at?.clone()});},
  inspect:()=>({bounds:{...bounds},door:{...door},open:+open.toFixed(3),target,found,glitches:glitches.length})
 };
};
