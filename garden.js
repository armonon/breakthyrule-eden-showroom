'use strict';
window.createEdenGarden=function(T,scene,{reduced=false,mobile=false,onChange=()=>{}}={}){
 const garden=new T.Group();garden.name='Garden of Eden';scene.add(garden);
 const roadX=11.7,roadStart=-10.8,roadWidth=3.8,roadLength=24,roadSections=[];
 const roadSegmentCount=4,roadEnd=roadStart-roadLength*roadSegmentCount;
 let seed=7183;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const between=(a,b)=>a+(b-a)*random();
 const dummy=new T.Object3D(),up=new T.Vector3(0,1,0);
 const assetLoader=new T.TextureLoader(),assetJobs=[];
 function surface(path,repeat,color=true){let texture;assetJobs.push(new Promise(resolve=>{texture=assetLoader.load(path,resolve,undefined,resolve);}));texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(repeat,repeat);texture.anisotropy=8;if(color)texture.colorSpace=T.SRGBColorSpace;return texture;}
 const stone=new T.MeshStandardMaterial({color:0xdad9c7,map:surface('/assets/eden-stone-color.jpg',1),normalMap:surface('/assets/eden-stone-normal.jpg',1,false),normalScale:new T.Vector2(.65,.65),roughness:.93});
 // Photographic bark (Poly Haven CC0) shared by every tree; tubes map U around the trunk and V along it.
 const barkMap=surface('/assets/eden-textures/bark_brown_02_diff.jpg',1),barkNormal=surface('/assets/eden-textures/bark_brown_02_nor.jpg',1,false),barkRough=surface('/assets/eden-textures/bark_brown_02_arm.jpg',1,false);
 for(const texture of [barkMap,barkNormal,barkRough])texture.repeat.set(2,1.1);
 const bark=new T.MeshStandardMaterial({color:0xb9ab98,map:barkMap,normalMap:barkNormal,normalScale:new T.Vector2(1.2,1.2),roughnessMap:barkRough,roughness:1});
 const terrain=new T.Mesh(new T.PlaneGeometry(240,240,100,100),new T.MeshStandardMaterial({color:0xa4bd79,map:surface('/assets/eden-textures/leafy_grass_diff.jpg',80),normalMap:surface('/assets/eden-textures/leafy_grass_nor.jpg',80,false),normalScale:new T.Vector2(.65,.65),roughness:1}));
 terrain.rotation.x=-Math.PI/2;terrain.position.y=-.09;terrain.receiveShadow=true;garden.add(terrain);
 // Break up the tiled lawn texture with large soft patches (greener / drier, lighter / darker) from world position.
 const bakedSun=window.edenBaked?.applyToTerrain(terrain.material);
 const groundMap=(path,repeat)=>{const t=surface(path,repeat);t.anisotropy=8;return t;};
 const groundLitter=groundMap('/assets/eden-textures/ground/forest_leaves_02_diff.jpg',1),groundEarth=groundMap('/assets/eden-textures/ground/grass_path_2_diff.jpg',1);
 const groundWear=new T.TextureLoader().load('/assets/eden-bake/grass-mask.png');groundWear.colorSpace=T.NoColorSpace;groundWear.generateMipmaps=true;groundWear.minFilter=T.LinearMipmapLinearFilter;
 terrain.material.onBeforeCompile=shader=>{
  if(bakedSun){shader.uniforms.edenLitter={value:groundLitter};shader.uniforms.edenEarth={value:groundEarth};shader.uniforms.edenWear={value:groundWear};shader.fragmentShader='uniform sampler2D edenLitter,edenEarth,edenWear;\n'+shader.fragmentShader;shader.uniforms.edenSun={value:bakedSun};shader.fragmentShader='uniform sampler2D edenSun;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
  reflectedLight.directDiffuse*=mix(1.,texture2D(edenSun,vec2(vLawn.x/240.+.5,.5-vLawn.y/240.)).r,edenBake.x*smoothstep(16.,24.,length(vLawn-cameraPosition.xz)));`);}
  shader.vertexShader='varying vec2 vLawn;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLawn=(modelMatrix*vec4(transformed,1.)).xz;');
  shader.fragmentShader=`varying vec2 vLawn;
float lawnHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float lawnNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lawnHash(i),lawnHash(i+vec2(1,0)),f.x),mix(lawnHash(i+vec2(0,1)),lawnHash(i+vec2(1,1)),f.x),f.y);}
`+shader.fragmentShader.replace('#include <map_fragment>',`
 // Anti-tiling: blend a second, rotated, larger-scale sample of the same grass through world-space noise.
 vec2 lawnUvB=mat2(.8,-.6,.6,.8)*vMapUv*.37+vec2(.31,.67);
 vec4 lawnSample=mix(texture2D(map,vMapUv),texture2D(map,lawnUvB),smoothstep(.3,.7,lawnNoise(vLawn*.19+4.)));
 diffuseColor*=lawnSample;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,1.1,.74),.55);
 float lawnBroad=lawnNoise(vLawn*.07)*.65+lawnNoise(vLawn*.23)*.35,lawnDry=smoothstep(.55,.85,lawnNoise(vLawn*.11+17.));
 diffuseColor.rgb*=mix(.84,1.1,lawnBroad);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.04,.78),lawnDry*.6);
 // Scanned ground blends: leaf litter where the bake says canopy shade falls, worn earth around stones and plinths.
 vec2 edenBakeUv=vec2(vLawn.x/240.+.5,.5-vLawn.y/240.);
 float edenShade=(1.-smoothstep(.45,.85,texture2D(edenSun,edenBakeUv).r))*smoothstep(.25,.6,lawnNoise(vLawn*.55+9.)+.25);
 float edenWorn=smoothstep(.05,.5,textureLod(edenWear,vec2(edenBakeUv.x,1.-edenBakeUv.y),3.2).r)*smoothstep(.2,.6,lawnNoise(vLawn*1.3+3.)+.3);
 diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(edenLitter,vLawn*.42).rgb*.8,edenShade*.85);
 diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(edenEarth,vLawn*.36).rgb,edenWorn*.8);
 // The black box's bowl: turf holds the slopes in patches, so they read green where no tufts are drawn (phones, far off).
 {float bowl=length(vLawn-vec2(-12.,42.));bowl=(1.-smoothstep(13.5,17.,bowl))*smoothstep(4.,8.5,bowl);float turf=smoothstep(.28,.62,lawnNoise(vLawn*.9)*.6+lawnNoise(vLawn*3.1)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.9,.92,.72),vec3(.5,.68,.3),turf),bowl);}`);
 };
 window.edenValley.refine?.(T,terrain.geometry,240,100,()=>0);// the bowl's ground four times finer (valley-way.js)
 const p=terrain.geometry.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i),edge=Math.max(0,Math.hypot(x,z)-25),worldZ=-z;
  const roadClearance=worldZ<roadStart?T.MathUtils.smoothstep(Math.abs(x-roadX),95,115):1;  // flat under the widened night district
  // The rolling ground flattens out around the black box's valley, then sinks into it.
  const valley=window.edenValley,settled=T.MathUtils.smoothstep(Math.hypot(x-valley.x,worldZ-valley.z),valley.rim+2,valley.rim+14);
  p.setZ(i,Math.sin(x*.12)*Math.cos(z*.15)*Math.min(6,edge*.15)*roadClearance*settled*(window.edenCourt?.settle(x,worldZ)??1)+valley.height(x,worldZ));
 }
 terrain.geometry.computeVertexNormals();

 const sky=new T.Mesh(new T.SphereGeometry(160,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{roadNight:{value:0},photoMap:{value:null},photoSky:{value:new T.Vector4(0,0,0,1)},photoSun:{value:new T.Vector3(0,1,0)}},vertexShader:'varying vec3 vWorld;void main(){vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vWorld;uniform float roadNight;${window.edenPhotoSkyChunk}
 void main(){vec3 d=normalize(vWorld);float h=max(d.y,0.);vec3 c=mix(vec3(.87,.91,.79),vec3(.24,.58,.79),pow(h,.55));
 vec3 sun=normalize(vec3(-.38,.32,-.8));float s=max(dot(d,sun),0.);c+=vec3(1.,.72,.34)*pow(s,45.)*.36;c+=vec3(1.,.92,.7)*smoothstep(.9993,.9998,s)*2.;if(photoSky.x>.5)c=edenPhotoSky(d);
 vec3 night=mix(vec3(.075,.11,.095),vec3(.009,.019,.023),pow(h,.45));float moon=max(dot(d,normalize(vec3(-.38,.62,-.64))),0.);night+=vec3(.72,.83,.71)*smoothstep(.99965,.9999,moon)*1.4;c=mix(c,night,roadNight);gl_FragColor=vec4(c,1.);}`}));
 garden.add(sky);scene.fog=new T.FogExp2(0xc7d9b8,.016);

 function canvasTexture(size,paint){const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
 // Each foliage card contains individual leaves, with a cutout silhouette for sunlight and shadows.
 const leaves=new T.TextureLoader().load('/assets/eden-textures/foliage/broadleaf-card.webp');leaves.colorSpace=T.SRGBColorSpace;leaves.anisotropy=4;
 const leafMat=new T.MeshStandardMaterial({map:leaves,alphaTest:.45,side:T.DoubleSide,roughness:.88,emissive:0x34421a,emissiveIntensity:.18});
 // Wind displaces only the leaf tips; reduced-motion keeps the same still landscape.
 const wind={value:0};
 leafMat.onBeforeCompile=shader=>{shader.uniforms.edenTime=wind;shader.vertexShader='uniform float edenTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += sin(edenTime*.7+instanceMatrix[3].x*.8+instanceMatrix[3].z)*.07*(position.y+.5);');};

 const pathX=z=>Math.sin((z-3)*.15)*1.5;
 function openGround(x,z){return (z< -9&&Math.abs(x-roadX)<2.5)||(x>6.8&&x<13&&z>-10.8&&z<-7.2)||(x>-4.5&&x<-1.1&&z>-8.2&&z<-5.3)||Math.hypot(x-window.showroomAmphitheaterPosition.x,z-window.showroomAmphitheaterPosition.z)<8.6||Math.hypot(x-3.1,z+5.7)<4.7||(Math.abs(x-pathX(z))<1.45&&z>-6&&z<22)||(x>-14.2&&x<-5.4&&z>-4.8&&z<2.8)||window.edenValley.reaches(x,z)||!!window.edenCourt?.covers(x,z,1)||Math.pow((x-5.7)/3.8,2)+Math.pow((z-3.5)/5.6,2)<1.14;}
 // Trees, shrubs, ferns and wildflowers come from eden-flora.js; the lawn is the terrain texture (no grass geometry).
 // The sculpted hero apple tree and its serpent share one model (tools/blender/build_hero_tree.py).
 const heroModel=window.showroomAssets.model('/assets/eden-hero/hero-tree.glb?v=3');assetJobs.push(heroModel.catch(()=>{}));
 const flora=window.createEdenFlora(T,garden,{bark,openGround,mobile,heroModel});assetJobs.push(flora.ready);
 const terrainHeight=(x,worldZ)=>{const z=-worldZ,edge=Math.max(0,Math.hypot(x,z)-25),roadClearance=worldZ<roadStart?T.MathUtils.smoothstep(Math.abs(x-roadX),95,115):1,valley=window.edenValley,settled=T.MathUtils.smoothstep(Math.hypot(x-valley.x,worldZ-valley.z),valley.rim+2,valley.rim+14);return terrain.position.y+Math.sin(x*.12)*Math.cos(z*.15)*Math.min(6,edge*.15)*roadClearance*settled*(window.edenCourt?.settle(x,worldZ)??1)+valley.height(x,worldZ);};
 // Verges: a strip either side of the brick road, inside the garden up to the sky box wall (the road beyond the door is
 // the open match's ground and keeps its own look).
 // Kept clear: the "where is god ?" sign and the Gilded Sentinel's plinth beside the door.
 const roadVerge=(x,z)=>z>-21.2&&Math.abs(x-roadX)>2.3&&Math.abs(x-roadX)<4.5&&!(x>7.1&&x<9.7&&z>-16.1&&z<-15.1)&&Math.hypot(x-(roadX+2.8),z+19.8)>1.05;
 // No grass on the stones that lead to the court. Kept out of openGround, which the seeded planting is drawn against.
 // Down in the valley grass grows wherever the way and the box leave room (valley-way.js).
 const bareGround=(x,z)=>{const v=window.edenValley;if(v.bare&&z>26&&v.reaches(x,z)&&!window.edenCourt?.covers(x,z,.3))return v.bare(x,z);return openGround(x,z)||!!window.edenCourt?.onPath(x,z);};
 const grass=window.createEdenGrass(T,garden,{openGround:bareGround,height:terrainHeight,lean:window.edenValley.lean,mobile,wind,verge:roadVerge,vergeMin:-21.2});
 let activeGrass=grass,denseGrass=null;

 // Stepping stones and pond rim sit in their own group: the Photoreal setting swaps them for scanned rock (positions kept here).
 const stones=new T.Group();stones.name='Eden stones';garden.add(stones);const stoneSpots={path:[],rim:[]};
 const pathStone=new T.CylinderGeometry(1,1.07,.065,9);
 for(let z=20;z>-6;z-=.9){for(let side=0;side<2;side++){
  const slab=new T.Mesh(pathStone,stone);slab.position.set(pathX(z)+(side-.5)*.92,-.015,z+between(-.1,.1));slab.scale.set(between(.45,.58),1,between(.38,.5));slab.rotation.y=between(0,6.28);slab.receiveShadow=true;stones.add(slab);stoneSpots.path.push(slab);
 }}
 // A second path connects the garden to the product pavilion.
 for(let i=0;i<13;i++){const slab=new T.Mesh(pathStone,stone);slab.position.set(-i*.7,-.015,7-i*.22);slab.scale.set(.48,1,.44);slab.rotation.y=i*.8;slab.receiveShadow=true;stones.add(slab);stoneSpots.path.push(slab);}

 // And a third runs on from the first to the basketball court (hoops.js).
 window.createCourtWay?.(T,garden,{stone,shape:pathStone,stones,spots:stoneSpots});
 window.createValleyWay?.(T,garden,{stone,shape:pathStone,stones,spots:stoneSpots,flora,mobile});

 // Recycled road sections lead from the sign to the distant pyramid court.
 const entrance=new T.CatmullRomCurve3([new T.Vector3(6.8,.025,-7.4),new T.Vector3(9.6,.025,-8.1),new T.Vector3(roadX,.025,roadStart)]);
 for(let i=0;i<=12;i++){const point=entrance.getPoint(i/12),slab=new T.Mesh(pathStone,stone);slab.position.copy(point);slab.scale.set(.86,1,.64);slab.rotation.y=i*.35;slab.receiveShadow=true;garden.add(slab);}
 let brickSeed=4421;const brickRandom=()=>{brickSeed=(brickSeed*1664525+1013904223)>>>0;return brickSeed/4294967296;};
 // A few worn stones peter out toward the edge of the world.
 for(let i=0;i<7;i++){if(i===3||i===5)continue;const slab=new T.Mesh(pathStone,stone);slab.position.set(roadX+(brickRandom()-.5),-.015,roadStart-1.5-i*1.45);slab.scale.set(.55-i*.03,1,.42-i*.025);slab.rotation.y=brickRandom()*6.28;slab.receiveShadow=true;garden.add(slab);}
 // The long brick road: hand-laid running bond in ochre, terracotta and the odd gold brick.
 const brickCanvas=document.createElement('canvas');brickCanvas.width=brickCanvas.height=1024;
 const bricks=brickCanvas.getContext('2d'),brickHeight=1024/16,brickWidth=1024/4;
 bricks.fillStyle='#5b4632';bricks.fillRect(0,0,1024,1024);
 const brickBump=document.createElement('canvas');brickBump.width=brickBump.height=1024;const bump=brickBump.getContext('2d');bump.fillStyle='#000';bump.fillRect(0,0,1024,1024);
 for(let row=0;row<16;row++)for(let col=-1;col<5;col++){
  const x=col*brickWidth+(row%2?brickWidth/2:0)+5,y=row*brickHeight+5,w=brickWidth-10,h=brickHeight-10;
  const tone=brickRandom(),base=tone>.9?[214,170,74]:tone>.45?[178,106,64]:[198,132,78];
  const shade=.82+brickRandom()*.3;bricks.fillStyle='rgb('+base.map(v=>Math.min(255,v*shade|0)).join(',')+')';bricks.fillRect(x,y,w,h);
  for(let k=0;k<26;k++){bricks.fillStyle='rgba('+(brickRandom()>.5?'255,230,190':'60,30,15')+','+(brickRandom()*.12).toFixed(3)+')';bricks.fillRect(x+brickRandom()*w,y+brickRandom()*h,2+brickRandom()*14,1+brickRandom()*5);}
  const g=bump.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#c8c8c8');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#b4b4b4');bump.fillStyle=g;bump.fillRect(x,y,w,h);
 }
 const roadMap=new T.CanvasTexture(brickCanvas),roadBump=new T.CanvasTexture(brickBump);roadMap.colorSpace=T.SRGBColorSpace;
 for(const texture of [roadMap,roadBump]){texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(2,12);texture.anisotropy=8;}
 const roadMaterial=new T.MeshStandardMaterial({map:roadMap,bumpMap:roadBump,bumpScale:.035,color:0xf2ece2,roughness:.88});
 const vergeMap=surface('/assets/eden-grass-color.jpg',1);vergeMap.repeat.set(60,8);
 const vergeMaterial=new T.MeshStandardMaterial({map:vergeMap,color:0xa4bd79,roughness:1});
 // The verge's sheet lies over the garden's ground and began in a ruler-straight line: its first metres now thin out in
 // tongues and tufts of turf, so the worn earth gives way to grass. matrix-world.js chains its night surface onto this.
 vergeMaterial.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vVerge;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vVerge=(modelMatrix*vec4(transformed,1.)).xz;');
  shader.fragmentShader=`varying vec2 vVerge;
float vergeHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vergeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vergeHash(i),vergeHash(i+vec2(1,0)),f.x),mix(vergeHash(i+vec2(0,1)),vergeHash(i+vec2(1,1)),f.x),f.y);}
`+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {float inside=${roadStart.toFixed(1)}-vVerge.y;if(inside<5.){float n=vergeNoise(vVerge*.42)*.55+vergeNoise(vVerge*1.5)*.28+vergeNoise(vVerge*9.)*.17;
  if(smoothstep(0.,1.3,inside-n*4.2+.5)*step(0.,inside)<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.96+.02)discard;}}`);
 };
 const roadGeometry=new T.PlaneGeometry(roadWidth,roadLength),vergeGeometry=new T.PlaneGeometry(180,roadLength);
 const edgeGeometry=kerbs();
 function kerbs(){const g=new T.BoxGeometry(.14,.10,roadLength),n=g.attributes.position.count,out=new T.BufferGeometry(),x=roadWidth/2+.07;
  for(const k of ['position','normal','uv']){const a=g.attributes[k],v=new Float32Array(a.array.length*2);v.set(a.array);v.set(a.array,a.array.length);if(k==='position')for(let i=0;i<n*2;i++)v[i*3]+=i<n?-x:x;out.setAttribute(k,new T.BufferAttribute(v,a.itemSize));}
  out.setIndex([...g.index.array,...Array.from(g.index.array,i=>i+n)]);return out;}
 for(let i=0;i<20;i++){
  const section=new T.Group();section.name='Endless road section';garden.add(section);roadSections.push(section);
  section.userData.roadMeshes=[];
  const verge=new T.Mesh(vergeGeometry,vergeMaterial);verge.rotation.x=-Math.PI/2;verge.position.y=-.085;verge.receiveShadow=true;section.add(verge);
  const surfaceMesh=new T.Mesh(roadGeometry,roadMaterial);surfaceMesh.rotation.x=-Math.PI/2;surfaceMesh.position.y=.024;surfaceMesh.receiveShadow=true;section.add(surfaceMesh);
  section.userData.roadMeshes.push(surfaceMesh);
  {const edge=new T.Mesh(edgeGeometry,stone);edge.position.set(0,.025,0);edge.receiveShadow=true;section.add(edge);section.userData.roadMeshes.push(edge);}// both kerbs, one draw
  // Phones: the pieces of all sections share one draw each (eden-quality.js createTwins).
  if(window.edenTwins)section.children.forEach((m,k)=>{if(m.isMesh)window.edenTwins.add('road '+k,m);});
 }
 let roadFirst=-1,nightRoad=null;
 // The garden side of the first section is grassed over: the road only begins beyond the hidden door.
 const doorZ=-21.5,hiddenLength=roadStart-doorZ;
 function clipRoad(mesh,index){
  const trimmed=index===0,length=trimmed?roadLength-hiddenLength:roadLength;
  if(mesh.geometry===roadGeometry)mesh.scale.y=length/roadLength;else mesh.scale.z=length/roadLength;
  mesh.position.z=trimmed?-hiddenLength/2:0;
 }
 function updateRoad(position){
  const section=Math.floor(Math.max(0,roadStart-Math.max(roadEnd,position.z))/roadLength),first=Math.max(0,section-8);
  if(first!==roadFirst){roadFirst=first;roadSections.forEach((part,i)=>{part.position.set(roadX,0,roadStart-(first+i+.5)*roadLength);part.userData.roadIndex=first+i;part.userData.roadMeshes.forEach(mesh=>{mesh.visible=first+i<roadSegmentCount;clipRoad(mesh,first+i);});nightRoad?.recycle(part,first+i);});}
 }
 updateRoad(new T.Vector3());

 const waterUniforms={time:{value:0}};
 const water=new T.Mesh(new T.CircleGeometry(1,96),new T.ShaderMaterial({uniforms:waterUniforms,transparent:false,vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`uniform float time;varying vec3 vP;
 void main(){vec2 p=vP.xz;float wave=sin(p.x*9.+p.y*7.+time*.7)*.5+sin(p.x*17.-p.y*12.-time*.5)*.25;
 vec3 normal=normalize(vec3(wave*.10,1.,cos(p.y*11.+time)*.055));vec3 eye=normalize(cameraPosition-vP);float fres=pow(1.-max(dot(eye,normal),0.),3.);
 vec3 color=mix(vec3(.10,.32,.27),vec3(.61,.79,.77),fres*.8+.25);float light=pow(max(dot(reflect(-normalize(vec3(-.48,.48,-.55)),normal),eye),0.),90.);color+=vec3(1.,.91,.64)*light*1.5;
 color+=vec3(.1,.16,.09)*pow(max(0.,sin(p.x*12.+sin(p.y*8.+time))),18.)*.35;gl_FragColor=vec4(color,1.);}`}));
 water.rotation.x=-Math.PI/2;water.position.set(5.7,-.005,3.5);water.scale.set(3.8,5.6,1);garden.add(water);
 const rockGeo=new T.DodecahedronGeometry(1,1);
 for(let i=0;i<68;i++){const a=i/68*Math.PI*2,rock=new T.Mesh(rockGeo,stone);rock.position.set(5.7+Math.cos(a)*3.9,between(-.02,.08),3.5+Math.sin(a)*5.7);rock.scale.set(between(.23,.48),between(.12,.27),between(.25,.45));rock.rotation.set(random(),random(),random());rock.castShadow=true;rock.receiveShadow=true;stones.add(rock);stoneSpots.rim.push(rock);}
 // Last, so the stones before it keep their places: the walk from the library's deck to the museum (library-garden.js).
 window.createLibraryWalk?.(T,{stone,shape:pathStone,stones,spots:stoneSpots});
 const lilyMat=new T.MeshStandardMaterial({color:0x497238,roughness:.55,side:T.DoubleSide}),lilies=new T.Group();lilies.name='Eden lilies';garden.add(lilies);
 for(let i=0;i<20;i++){const lily=new T.Mesh(new T.CircleGeometry(between(.12,.28),20,0,Math.PI*1.9),lilyMat);lily.rotation.set(-Math.PI/2,0,random()*6.28);lily.position.set(5.7+between(-2.5,2.5),.006,3.5+between(-3.5,3.5));lilies.add(lily);}

 const cloudTex=canvasTexture(256,(c)=>{for(let i=0;i<28;i++){const x=between(35,221),y=between(85,165),r=between(20,48),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}});
 for(let i=0;i<14;i++){const cloud=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:.65,depthWrite:false,fog:false}));cloud.position.set(between(-90,90),between(27,42),between(-95,-45));cloud.scale.set(between(28,48),between(12,18),1);garden.add(cloud);}
 const dustPos=new Float32Array(90*3);for(let i=0;i<90;i++){dustPos[i*3]=between(-15,15);dustPos[i*3+1]=between(.5,6);dustPos[i*3+2]=between(-15,18);}
 const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3));const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffefb8,size:.026,transparent:true,opacity:.6,depthWrite:false}));garden.add(dust);
 // The serpent is a CC0 photogrammetry scan of a Japanese pit viper (assets/eden-hero/pit-viper-LICENSE.txt).
 const viperModel=window.showroomAssets.model('/assets/eden-hero/pit-viper.glb?v=2');viperModel.catch(()=>{});
 const snake=window.createTreeSnake(T,scene,{bark,reduced,model:heroModel,viper:viperModel,onChange});assetJobs.push(snake.ready);
 // The night section (pyramid court, district, night woodland) is built only when the viewer heads for the road
 // entrance or an expedition starts, one piece per frame so the build never lands as a single long stall.
 let city=null,pyramid=null,district=null,castle=null,altar=null,altarOn=false,courtyard=null,worldProps=null,propWarm=null,nightSteps=null,lastViewer=null,skyMoving=false,lastTime=0;
 // The garden is enclosed in a painted sky box (eden-skybox.js); a hidden door behind the "where is god ?" sign opens
 // onto the brick road. Its south and west walls stand beyond the black-box valley (black-box.js) so the valley stays inside.
 const skybox=window.createEdenSkybox(T,scene,{sky,roadX,reduced,bounds:{minX:-28,maxX:23,minZ:-21.5,maxZ:59}});
 function setAltar(on){if(!altar||on===altarOn)return;altarOn=on;altar.group.visible=on;if(courtyard)courtyard.visible=on;for(const [list,mine] of [[district.walls,altar.walls],[district.surfaces,altar.surfaces]]){if(on)list.push(...mine);else{const keep=list.filter(w=>!mine.includes(w));list.length=0;list.push(...keep);}}}
 const nightBuilders=[
  ()=>{pyramid=window.createRoadPyramid(T,scene,{roadX,roadEnd,stone,onChange,reduced});},
  ()=>{district=window.createNightDistrict(T,scene,{stone,leafMat,layout:window.nightLayout,reduced});window.mergeStaticMeshes?.(T,district.root,{skip:o=>o.name.startsWith('Lost page')||o.userData.landmarkModel})
   // The castle (castle.js) stands in the district's empty south-east corner. Its collision joins the district's, so
   // walking and parkour treat its floors, stairs and walls like any other building; scenery keeps off its footprint.
   castle=window.createCastle?.(T,district.root,{x:87,z:-93})||null;
   if(castle){district.walls.push(...castle.walls);district.surfaces.push(...castle.surfaces);const clear=district.clearGround;district.clearGround=(x,z)=>castle.covers(x,z,4)||clear(x,z);}
   // The altar and the cross at the middle of the Commons, where the chests are (matrix-world.js).
   const A=window.nightLayout?.arena;altar=A&&window.edenMatrix?.altar(T,district.root,{x:A.x,z:A.z})||null;
   if(altar){setAltar(true);}
   window.edenMatrix?.surface(T,district.root,{kind:'auto',wash:true,skip:o=>{for(let p=o;p;p=p.parent)if(p===altar?.group)return true;return false;}});for(const m of [roadMaterial,vergeMaterial])window.edenMatrix?.patch(T,m,m===vergeMaterial?'ground':'road');
   window.edenMatrix?.surface(T,pyramid?.root||scene.getObjectByName('Pyramid at the end of the road'),{kind:'stone',wash:false});
   const plan=window.worldPropsLayout?.courtyard;
   if(plan&&altar){for(const t of plan.trees)altar.walls.push([t.x,t.z,.45*t.s,.45*t.s,3]);setAltar(false);setAltar(true);}
   // The asset workshop's models (world-props.js): their collision joins the district's surfaces, trees keep off them.
   worldProps=window.createDistrictProps?.(T,district,{onChange,warmup:propWarmup})||null;
   if(worldProps){const clear=district.clearGround;district.clearGround=(x,z)=>worldProps.covers(x,z)||clear(x,z);}
   // City life (city-life.js): traffic on the boulevard and the west avenue, people on foot, the protest at the plaza, and
   // the chaos you can start. Scenery keeps off its roads and the plaza.
   city=window.createCityLife?.(T,district.root,{district,props:worldProps,layout:window.nightLayout,mobile,reduced,groundAt:(x,z)=>terrainHeight(x,z)-terrain.position.y,enabled:()=>window.cityLifeHost?.enabled?.()??true})||null;
   if(city){const clear=district.clearGround;district.clearGround=(x,z)=>city.covers(x,z)||clear(x,z);}
   // Eden's trees, shrubs, ferns, flowers and grass, brought into the courtyard between the models.
   // Nothing wild grows on a landmark's floor or across its doorstep.
   const indoors=(x,z,m)=>(window.nightLayout?.landmarks||[]).some(l=>Math.abs(x-l.x)<l.w/2+.6+m&&Math.abs(z-l.z)<l.d/2+.6+m||Math.abs(x-l.x)<1.8+m&&z>l.z&&z<l.z+l.d/2+3+m);
   if(plan){const open=(x,z,m=0)=>Math.hypot(x-plan.x,z-plan.z)>8.6&&Math.abs(x-roadX)>3+m&&Math.abs(z+63.5)>2.5+m&&!worldProps?.covers(x,z,m)&&!indoors(x,z,m)&&!district.walls.some(w=>Math.abs(x-w[0])<w[2]/2+m&&Math.abs(z-w[1])<w[3]/2+m);
    flora.courtyard(district.root,{...plan,free:open}).then(g=>{courtyard=g;if(!g)return;
     const spots=[],tint=new T.Color(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),h=(a,b,c)=>{const t=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return t-Math.floor(t);},cell=mobile?1.1:.43,n=Math.ceil(plan.r/cell);
     for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const x=plan.x+(i+h(i,j,1))*cell,z=plan.z+(j+h(i,j,2))*cell,d=Math.hypot(x-plan.x,z-plan.z);if(d>plan.r-h(i,j,6)*5||h(i,j,5)<.22||!open(x,z,.1))continue;const k=.55+h(i,j,3)*.55;spots.push(new T.Matrix4().compose(p.set(x,-.1,z),q.setFromEuler(e.set(0,h(i,j,4)*6.283,0)),s.set(k*1.1,k*.46,k*1.1)));}
     // Like Eden's own grass, it grows only near you: tufts shrink away between 13 and 21 m from the camera. Drawn all the
     // way across, the far tufts seen low stack up into a thick band of cut-out cards, about 2 ms of a match frame.
     const near=grass.mesh.material.clone(),base=grass.mesh.material.onBeforeCompile;near.onBeforeCompile=(shader,r)=>{base(shader,r);shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#ifdef USE_INSTANCING
 {vec3 courtRoot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed*=1.-smoothstep(13.,21.,distance(courtRoot,cameraPosition));}
 #endif
 #include <project_vertex>`);};near.customProgramCacheKey=()=>'eden-grass-court';
     if(spots.length){const mesh=new T.InstancedMesh(grass.mesh.geometry,near,spots.length);spots.forEach((o,i)=>{mesh.setMatrixAt(i,o);mesh.setColorAt(i,tint.setHSL(.3+h(i,0,7)*.04,.4,.26+h(i,0,8)*.12));});mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.name='Courtyard grass';mesh.userData.noHit=true;mesh.raycast=()=>{};g.add(mesh);}
     onChange();}).catch(error=>console.warn('Courtyard plants unavailable',error));}},
  ()=>{nightRoad=window.createNightRoad(T,scene,{sections:roadSections,roadX,roadStart,nightStart:skybox.door.z,roadLength,clearingStart:-120,district,sky,bark,forest:flora.forest,stone,roadMaterial,vergeMaterial,clouds:garden.children.filter(node=>node.isSprite),reduced,mobile});roadFirst=-1;if(lastViewer)updateRoad(lastViewer.position);onChange();}
 ];
 // The workshop's models prepare their shaders and textures before they are shown (world-props.js).
 function propWarmup(){if(!propWarm){const r=window.breakThyRuleShowroom?.renderer?.(),c=window.edenCamera;if(r&&c)propWarm=window.createRenderWarmup?.(r,c,scene)||null;}return propWarm;}
 const gardenModels=window.createWorldProps?.(T,garden,{props:window.worldPropsLayout?.garden,onChange,warmup:propWarmup})||null;
 // Back in the garden the night section is hidden again, exactly as before it was first built.
 // Only stepping through the doorway builds and shows the district, its forest and pyramid. That happens under Nu Apple's
 // loading screen (app.js updateMatchGate); shown any sooner, its lamps made every material in the garden recompile and
 // the page stood still for seconds as you walked up to the wall. The open door shows only light (eden-skybox.js).
 let nightOn=false;const nightNear=p=>nightOn=p.z<doorZ-.8||(nightOn&&p.z<doorZ+.3);
 function buildNight(all=false){nightSteps??=[...nightBuilders];while(nightSteps.length){nightSteps.shift()();if(!all)break;}}
 const nightBuilt=()=>!!nightRoad;
  function limit(position,previous,feet,body){
  if(previous.z< -20){if(position.z< -111)pyramid.constrain(position);else{const width=T.MathUtils.lerp(2.7,90,T.MathUtils.smoothstep(-position.z,20,30));position.x=T.MathUtils.clamp(position.x,roadX-width,roadX+width);}}
  else{position.x=T.MathUtils.clamp(position.x,-20,position.z>30&&window.edenCourt?window.edenCourt.maxX:20);if(position.z< -20&&Math.abs(position.x-roadX)>2.7)position.z=-20;}
  if((!body&&district?.blocks(position,feet))||pyramid?.blocks(position)||skybox.blocks(position,previous))position.copy(previous);
  if(position.z>26&&!window.edenValley.reaches(position.x,position.z)&&!window.edenCourt?.reaches(position.x,position.z)){if(previous.z>26)position.copy(previous);else position.z=26;}
 }
 return {snake,skybox,get city(){return city;},get castle(){return castle;},get worldProps(){return worldProps;},get altar(){return altar;},setAltar,gardenModels,get nightRoad(){return nightRoad;},get pyramid(){buildNight(true);return pyramid;},get district(){buildNight(true);return district;},nightBuilt,
  // prewarm.js: one Beyond Eden build step per call, in idle time, so its lights exist before its shaders compile.
  warmNight(){buildNight();return !!nightSteps&&!nightSteps.length;},
  ready:Promise.allSettled(assetJobs),constrain(position,previous,feet=null,body=null){
  if(position.z<doorZ-1.2&&!nightBuilt())buildNight(true);
  // An edge stops you or lets you slide along it; it never moves you further than the step you took. Where two limits
  // meet out of line (the district's sides and the pyramid clearing's, at z = -111), clamping alone threw a runner
  // metres sideways each time they crossed it, which read as being dragged back.
  const want=position.clone(),step=Math.hypot(want.x-previous.x,want.z-previous.z);limit(position,previous,feet,body);
  if(Math.hypot(position.x-want.x,position.z-want.z)>step+.05){
   const tries=[[want.x,previous.z],[previous.x,want.z]].map(([x,z])=>{const c=want.clone().set(x,want.y,z);limit(c,previous,feet,body);return {c,err:Math.hypot(c.x-x,c.z-z)};}).filter(t=>t.err<.05).sort((a,b)=>Math.hypot(b.c.x-previous.x,b.c.z-previous.z)-Math.hypot(a.c.x-previous.x,a.c.z-previous.z));
   position.copy(tries[0]?.c||previous);
  }
  return position;
 },
 road:{x:roadX,start:roadStart,end:roadEnd,door:skybox.door.z,inspect:()=>({first:roadFirst,sections:roadSections.length,near:roadStart-roadFirst*roadLength,far:Math.max(roadEnd,roadStart-(roadFirst+roadSections.length)*roadLength)})},update(time,viewer,active=true){
  if(viewer){lastViewer=viewer;if(gardenModels){if(viewer.position.z>-30)gardenModels.update(viewer);else gardenModels.clear();}if(worldProps&&viewer.position.z>-8)worldProps.clear();if(activeGrass.update(viewer.position))onChange();flora.setVisible(viewer.position.z>-45);flora.lod(viewer.position,viewer);if(!nightBuilt()&&(nightSteps||nightNear(viewer.position))){buildNight();onChange();}updateRoad(viewer.position);sky.position.copy(viewer.position);skyMoving=skybox.update(time,viewer,Math.min(.05,Math.max(0,time-lastTime)));lastTime=time;snake.update(time,viewer,active);if(nightBuilt()){const near=nightNear(viewer.position);nightRoad.setEnabled(near);district.root.visible=near;nightRoad.update(time,viewer,active);pyramid.update(viewer,time);if(near){district.update(time,viewer,nightRoad.amount);castle?.update(viewer);altar?.update(time);worldProps?.update(viewer);city?.update(time,viewer);}}}
  if(reduced)return;wind.value=time;flora.update(time);waterUniforms.time.value=time;dust.rotation.y=Math.sin(time*.025)*.07;
 },get animating(){return skyMoving||!!city?.busy;},foliage:flora.leaves,flora,sky,get grassMesh(){return activeGrass.mesh;},pond:{water,lilies,time:waterUniforms.time,bed:groundLitter},stones,stone,stoneSpots,
  // Photoreal: a denser, taller field of the same scanned blades, built the first time it is asked for.
  setDenseGrass(on){denseGrass??=on?window.createEdenGrass(T,garden,{openGround:bareGround,height:terrainHeight,lean:window.edenValley.lean,mobile,wind,cell:.36,radius:24,tall:1.35,verge:roadVerge,vergeMin:-21.2}):null;const next=on&&denseGrass?denseGrass:grass;if(next===activeGrass)return;activeGrass.mesh.visible=false;activeGrass=next;activeGrass.reset();onChange();}};
};
