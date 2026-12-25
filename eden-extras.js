'use strict';
// World extras that tie the garden to the collection and give the road and the ring some beats:
// three hidden garments, hourly timed drops, the mile marker, the Fool's toll gate (a riddle),
// and Fight Night bouts in the amphitheater with a personal Fools' Ladder and the Fool's Wraps.
window.createEdenExtras=function({T,scene,camera,garden,combat,secrets,collection,reduced=false,stage,getPlayer,inspectGarment,expeditionActive=()=>false,ambience=null,requestDraw=()=>{},addPickable=()=>{}}){
 const now=()=>performance.now()/1000,progress=secrets.progress,world=stage.closest('#world')||stage.parentElement;
 const door=garden.skybox.door,roadX=door.x,theater=window.showroomAmphitheaterPosition;
 const stone=new T.MeshStandardMaterial({color:0xc9c4b2,roughness:.9}),iron=new T.MeshStandardMaterial({color:0x2a2c2d,metalness:.6,roughness:.45});
 function textPlane(width,height,draw,px=512){const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*height/width);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({map:texture,roughness:.9}));mesh.userData.redraw=(...args)=>{draw(c.getContext('2d'),c.width,c.height,...args);texture.needsUpdate=true;};mesh.userData.redraw();return mesh;}
 const glowTexture=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(255,236,170,.9)');grad.addColorStop(.4,'rgba(255,214,120,.35)');grad.addColorStop(1,'rgba(255,214,120,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
 function glow(size){const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));s.scale.set(size,size,1);return s;}
 function indexOf(...needles){for(const n of needles){const i=collection.findIndex(c=>(c.name+' '+(c.model||'')).toLowerCase().includes(n));if(i>=0)return i;}return 0;}
 async function garmentModel(index,height=.55){
  const item=collection[index],url=item.rackModel||item.model;let model;
  if(url&&window.showroomAssets&&window.prepareCollectionModel){try{model=window.prepareCollectionModel(T,(await window.showroomAssets.model(url)).scene);}catch{}}
  if(!model){const image=item.images?.[0]||item.image;const t=new T.TextureLoader().load(image);t.colorSpace=T.SRGBColorSpace;model=new T.Mesh(new T.PlaneGeometry(.5,.6),new T.MeshStandardMaterial({map:t,side:T.DoubleSide,transparent:true,alphaTest:.1}));model.userData.size=[.5,.6,.01];}
  const size=model.userData.size||[1,1,1];model.scale.setScalar(height/Math.max(.01,size[1]));return model;
 }
 // ---------- Hidden garments ----------
 const hidden=[
  {id:'backstage',index:indexOf('hermetic','hoodie'),at:new T.Vector3(.7,.95,-19.4),reach:5,hint:'behind the crew’s crate'},
  {id:'road',index:indexOf('star gate','stargate','all-seeing','all seeing'),at:new T.Vector3(roadX+3.4,1.0,-17.5),reach:5,hint:'along the bricks',requires:()=>!!progress.toll},
  {id:'tree',index:indexOf('eternal','adonai','cross'),at:new T.Vector3(1.75,3.55,-6.2),reach:9,hint:'in the oldest tree'}
 ];
 function placeHidden(h){
  if(progress.found.includes(h.id)||h.group||(h.requires&&!h.requires()))return;
  const group=new T.Group();group.position.copy(h.at);group.name='Hidden garment: '+h.id;scene.add(group);h.group=group;
  const halo=glow(.9);group.add(halo);
  if(h.id==='backstage'){const crate=new T.Mesh(new T.BoxGeometry(.7,.6,.7),new T.MeshStandardMaterial({color:0x7a5b3a,roughness:.9}));crate.position.set(h.at.x,.3,h.at.z);scene.add(crate);}
  if(h.id==='road'){const plinth=new T.Mesh(new T.CylinderGeometry(.32,.38,.65,16),stone);plinth.position.set(h.at.x,.32,h.at.z);scene.add(plinth);}
  halo.userData.onPick=()=>claim(h);addPickable(halo);
 }
 // The garment itself (a full collection model, 1.5-2 MB) loads only once someone is close enough to see it; the glow is
 // the clue from further away.
 function loadHidden(h){
  if(h.loading||!h.group?.parent)return;h.loading=true;
  garmentModel(h.index,.5).then(model=>{if(!h.group.parent)return;model.traverse(n=>{if(n.isMesh){n.userData.onPick=()=>claim(h);addPickable(n);}});h.group.add(model);h.model=model;requestDraw();}).catch(()=>{h.loading=false;});
 }
 for(const h of hidden)placeHidden(h);
 function claim(h){
  const p=getPlayer();if(!p||Math.hypot(p.position.x-h.at.x,p.position.z-h.at.z)>h.reach){secrets.notify('Something glints there. Get closer.');return;}
  if(progress.found.includes(h.id))return;progress.found.push(h.id);secrets.changed();h.group.traverse(n=>{n.userData.onPick=null;n.layers.set(31);});h.group.removeFromParent();
  secrets.notify('Found: '+collection[h.index].name+' — hidden '+h.hint+' ('+progress.found.length+'/3)','found');
  inspectGarment(h.index);
 }
 // ---------- Hourly drops (same schedule for every visitor, no server needed) ----------
 const DROP_AT=new T.Vector3(4.6,0,15.4),DROP_MINUTES=10;
 const force=new URLSearchParams(location.search).get('drop')==='1',forcedAt=Date.now();
 const crate=new T.Group();crate.name='The Drop';crate.visible=false;scene.add(crate);
 {const logo=new T.TextureLoader().load('/products/web/logo.webp');logo.colorSpace=T.SRGBColorSpace;
  const body=new T.Mesh(new T.BoxGeometry(1,1,1),[...Array(6)].map((_,i)=>new T.MeshStandardMaterial({color:i===2||i===3?0x1d1d1f:0xf3f0e8,map:i===2||i===3?null:logo,roughness:.6,metalness:.1})));body.position.y=.5;crate.add(body);
  for(const y of [.04,.96])for(const z of [-.5,.5]){const band=new T.Mesh(new T.BoxGeometry(1.04,.06,.04),iron);band.position.set(0,y,z);crate.add(band);}
  crate.traverse(n=>{if(n.isMesh){n.castShadow=true;n.userData.onPick=()=>openDrop();addPickable(n);}});}
 const beam=new T.Mesh(new T.CylinderGeometry(.55,.9,40,24,1,true),new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,uniforms:{strength:{value:.22}},
  // Light, not a glass tube: it thins out towards its sides, towards the top and as you walk into it.
  vertexShader:'varying vec3 vN,vV;varying float vUp;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;vUp=uv.y;gl_Position=projectionMatrix*m;}',
  fragmentShader:`uniform float strength;varying vec3 vN,vV;varying float vUp;void main(){vec2 n=normalize(vN.xz+1e-5),v=normalize(vV.xz+1e-5);float f=abs(dot(n,v));f=f*f*(3.-2.*f);gl_FragColor=vec4(vec3(1.,.88,.55),strength*.9*f*f*f*pow(1.-vUp,1.4)*smoothstep(1.5,5.,length(vV)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));beam.position.set(DROP_AT.x,20,DROP_AT.z);beam.visible=false;scene.add(beam);
 function dropState(){
  const ms=force?Date.now()-forcedAt:Date.now()%3600000,minutes=ms/60000,hour=Math.floor((force?forcedAt:Date.now())/3600000);
  return {live:minutes<DROP_MINUTES,age:ms/1000,untilNext:(3600000-ms)/1000,featured:hour%collection.length};
 }
 function openDrop(){const s=dropState();if(!s.live)return;const p=getPlayer();if(p&&Math.hypot(p.position.x-DROP_AT.x,p.position.z-DROP_AT.z)>9){secrets.notify('Move closer to open this crate.');return;}inspectGarment(s.featured);if(!progress.drops?.includes(Math.floor(Date.now()/3600000))){(progress.drops??=[]).push(Math.floor(Date.now()/3600000));progress.drops=progress.drops.slice(-24);secrets.changed();}}
 function updateDrop(t){
  const s=dropState();
  crate.visible=beam.visible=s.live;
  if(s.live){
   const fall=Math.min(1,s.age/6),ease=1-(1-fall)**3;crate.position.set(DROP_AT.x,30*(1-ease),DROP_AT.z);crate.rotation.y=reduced?0:t*.3;
   beam.material.uniforms.strength.value=.22*(fall<1?1:Math.max(.25,1-(s.age-6)/30));
  }
  return s.live&&s.age<7;
 }
 // ---------- Mile marker ----------
 const marker=new T.Group();marker.position.set(roadX+2.9,0,-36.5);marker.rotation.y=Math.PI;scene.add(marker);
 const post=new T.Mesh(new T.BoxGeometry(.5,1.5,.32),stone);post.position.y=.75;post.castShadow=true;marker.add(post);
 const plaque=textPlane(.46,.62,(c,w,h)=>{c.fillStyle='#e7e0cc';c.fillRect(0,0,w,h);c.fillStyle='#3b3226';c.textAlign='center';c.font='600 40px Georgia';c.fillText('YOU HAVE',w/2,90);c.fillText('WALKED',w/2,140);c.font='700 96px Georgia';c.fillText(String(Math.floor(progress.roadMeters||0)),w/2,265);c.font='600 34px Georgia';c.fillText('METRES OF',w/2,330);c.fillText('THE LONG',w/2,375);c.fillText('BRICK ROAD',w/2,420);c.font='italic 26px Georgia';c.fillText('(your steps only)',w/2,480);},360);
 plaque.position.set(.255,1.05,0);plaque.rotation.y=Math.PI/2;marker.add(plaque);
 let last=null,shownMeters=Math.floor(progress.roadMeters||0);
 function updateMiles(){
  const p=getPlayer();if(!p){last=null;return;}const at=p.position;
  if(last&&at.z<door.z-.5&&!expeditionActive()){const d=Math.hypot(at.x-last.x,at.z-last.z);if(d<3){progress.roadMeters=(progress.roadMeters||0)+d;}}
  last=at.clone();const m=Math.floor(progress.roadMeters||0);if(m-shownMeters>=5){shownMeters=m;plaque.userData.redraw();secrets.changed();}
 }
 // ---------- The Fool's toll (a roadside booth; answering reveals the road's hidden garment) ----------
 const TOLL=new T.Vector3(roadX-4.4,0,-12),tollGroup=new T.Group();tollGroup.name='The Fool\'s toll';tollGroup.position.copy(TOLL);scene.add(tollGroup);
 // Two piers of coursed stone with a harlequin panel, a moulded cap and a gilt ball; between them a framed board on an iron
 // rail with three bells, and the striped arm on its pivot with a counterweight. What stands still is joined by material.
 const still=new T.Group();tollGroup.add(still);
 const speck=document.createElement('canvas');speck.width=speck.height=128;{const c=speck.getContext('2d');c.fillStyle='#f1ede2';c.fillRect(0,0,128,128);let n=19;const rnd=()=>(n=(n*16807)%2147483647)/2147483647;
  for(let k=0;k<26;k++){const x=rnd()*128,y=rnd()*128,r=12+rnd()*26,g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,rnd()<.5?'rgba(120,112,92,.2)':'rgba(255,252,240,.25)');g.addColorStop(1,'rgba(120,112,92,0)');c.fillStyle=g;c.fillRect(0,0,128,128);}
  for(let k=0;k<900;k++){c.fillStyle=rnd()<.6?'rgba(84,76,60,.22)':'rgba(255,255,250,.3)';c.fillRect(rnd()*128,rnd()*128,1+rnd()*1.6,1+rnd());}}
 const speckMap=new T.CanvasTexture(speck);speckMap.wrapS=speckMap.wrapT=T.RepeatWrapping;speckMap.colorSpace=T.SRGBColorSpace;
 const ashlar=['#cfc6ae','#c2b99f','#b7ad94'].map(color=>new T.MeshStandardMaterial({color,map:speckMap,roughness:.92})),mortar=new T.MeshStandardMaterial({color:0x8d846f,roughness:1}),
  gilt=new T.MeshStandardMaterial({color:0xd8b250,metalness:.8,roughness:.32}),plum=new T.MeshStandardMaterial({color:0x5b2a86,roughness:.6}),ivory=new T.MeshStandardMaterial({color:0xeee4cc,roughness:.7}),oak=new T.MeshStandardMaterial({color:0x4d3524,roughness:.8});
 const put=(geo,mat,x,y,z,parent=still)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
 const slab=(w,h,d,mat,x,y,z,parent)=>put(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);
 // a block with its edges taken off, so the courses catch the light
 const block=(w,h,d,b=.018)=>{const q=new T.Shape(),a=w/2-b,c=d/2-b;q.moveTo(-a,-c);q.lineTo(a,-c);q.lineTo(a,c);q.lineTo(-a,c);return new T.ExtrudeGeometry(q,{depth:h-b*2,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:1}).rotateX(-Math.PI/2).translate(0,b-h/2,0);};
 for(const s of [-1,1]){const z=s*1.3;put(block(.62,.2,.62,.03),ashlar[2],0,.1,z);put(block(.54,.1,.54,.03),ashlar[0],0,.25,z);slab(.42,1.75,.42,mortar,0,1.15,z);
  for(let k=0;k<6;k++)put(block(.46,.28,.46),ashlar[(k*2+(s>0?1:0))%3],0,.45+k*.29,z);
  put(block(.52,.07,.52,.02),ashlar[0],0,2.08,z);put(block(.64,.1,.64,.03),ashlar[0],0,2.17,z);put(block(.5,.08,.5,.02),ashlar[1],0,2.26,z);
  put(new T.LatheGeometry([[.15,0],[.15,.03],[.07,.07],[.06,.12],[.1,.15],[.155,.24],[.165,.3],[.14,.38],[.07,.44],[.02,.47],[.018,.55],[0,.58]].map(([r,y])=>new T.Vector2(r,y)),20),gilt,0,2.3,z);
  for(let r=0;r<3;r++)for(let c=0;c<2;c++){const d=slab(.012,.085,.085,(r+c)%2?gilt:plum,.236,.66+r*.13,z-.065+c*.13);d.rotation.x=Math.PI/4;}}
 const rail=put(new T.CylinderGeometry(.022,.022,2.2,10),iron,.06,2.03,0);rail.rotation.x=Math.PI/2;
 for(const s of [-1,1])put(new T.CylinderGeometry(.007,.007,.1,6),iron,.2,2.1,s*.68);
 slab(.05,.72,1.72,oak,.222,1.72,0);for(const y of [1.385,2.055]){slab(.075,.05,1.76,gilt,.232,y,0);}for(const s of [-1,1])slab(.075,.72,.05,gilt,.232,1.72,s*.855);
 for(const s of [-1,1]){slab(.2,.035,.035,iron,.13,1.5,s*.98);slab(.035,.035,.2,iron,.222,1.5,s*.93);}
 const arm=new T.Group();arm.position.set(.05,1.0,-1.1);tollGroup.add(arm);
 {const pivot=put(new T.CylinderGeometry(.085,.085,.2,18),iron,.23,1,-1.1);pivot.rotation.z=Math.PI/2;const nut=put(new T.CylinderGeometry(.04,.04,.03,6),gilt,.345,1,-1.1);nut.rotation.z=Math.PI/2;slab(.2,.05,.06,iron,.24,.98,1.12);slab(.03,.16,.06,iron,.33,1.02,1.12);}
 const bars=new T.Group();arm.add(bars);for(let i=0;i<9;i++)slab(.075,.13-i*.005,.256,i%2?ivory:plum,.23,0,.13+i*.256,bars);slab(.1,.24,.3,iron,.23,0,-.2,bars);slab(.08,.09,.03,gilt,.23,0,2.32,bars);
 const bells=[];for(let i=0;i<3;i++){const b=put(new T.LatheGeometry([[0,.055],[.018,.052],[.034,.03],[.04,-.01],[.055,-.045],[.05,-.045],[0,.02]].map(([r,y])=>new T.Vector2(r,y)),14),gilt,.23,-.12,.6+i*.7,arm);bells.push(b);}
 window.mergeStaticMeshes?.(T,still);window.mergeStaticMeshes?.(T,bars);
 const tollSign=textPlane(1.66,.62,(c,w,h)=>{c.fillStyle='#2a2238';c.fillRect(0,0,w,h);c.fillStyle='#f3d27a';c.textAlign='center';c.font='700 52px Georgia';c.fillText('THE FOOL\'S TOLL',w/2,68);c.font='italic 30px Georgia';c.fillStyle='#e8ddff';c.fillText('Pay in wit, not coin.',w/2,118);c.fillText('The road repays the honest.',w/2,156);},512);
 tollSign.position.set(.26,1.72,0);tollSign.rotation.y=Math.PI/2;tollGroup.add(tollSign);
 let armLift=progress.toll?1:0;
 const RIDDLES=[
  {q:'The more of me you take, the more you leave behind. What am I?',a:['Footsteps','Time','Breath'],c:0},
  {q:'I have a door but no house, a sky but no weather. Where are you?',a:['A dream','A stage set','A painting'],c:1},
  {q:'What can you catch but never throw?',a:['A cold','A ball','A punch'],c:0},
  {q:'A fool and his money are soon parted. What is a fool and his riddle?',a:['Soon solved','Never answered','Still a fool'],c:2},
  {q:'What has keys but opens no locks?',a:['A jailer','A piano','A door'],c:1},
  {q:'What breaks the moment you say its name?',a:['Silence','A promise','A mirror'],c:0}
 ];
 const dialog=document.createElement('dialog');dialog.id='toll-dialog';dialog.innerHTML='<header><h2>The Fool\'s toll</h2><button class="icon-button" data-close aria-label="Close">✕</button></header><p class="toll-question"></p><div class="toll-answers"></div><p class="toll-note" role="status"></p>';document.body.append(dialog);
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 let riddleIndex=Math.floor(Math.random()*RIDDLES.length);
 function askRiddle(){
  if(progress.toll){secrets.notify('The toll is paid. The Fool bows you through.');return;}
  const r=RIDDLES[riddleIndex%RIDDLES.length];dialog.querySelector('.toll-question').textContent=r.q;dialog.querySelector('.toll-note').textContent='';
  dialog.querySelector('.toll-answers').replaceChildren(...r.a.map((text,i)=>{const b=document.createElement('button');b.textContent=text;b.onclick=()=>{
   if(i===r.c){progress.toll=true;secrets.changed();dialog.close();placeHidden(hidden[1]);secrets.notify('Correct! The arm lifts with a jingle — and something glints to the right of the door.','found');ambience?.chime?.();requestDraw();}
   else{riddleIndex++;dialog.querySelector('.toll-note').textContent='HA-HA! Wrong. The Fool offers another…';setTimeout(()=>{if(dialog.open)askRiddle();},1300);}
  };return b;}));
  if(!dialog.open)dialog.showModal();
 }
 secrets.register({position:TOLL.clone().setX(TOLL.x+1.2),radius:2.6,height:1.4,enabled:()=>!progress.toll,label:'ANSWER THE FOOL\'S TOLL',action:askRiddle});
 // ---------- Fight Night ----------
 let sharedLadder=[];
 const bellAt=new T.Vector3(theater.x+5.6,0,theater.z+4.4);
 const bellPost=new T.Mesh(new T.CylinderGeometry(.06,.08,1.6,10),iron);bellPost.position.set(bellAt.x,.8,bellAt.z);scene.add(bellPost);
 const bell=new T.Mesh(new T.CylinderGeometry(.08,.22,.26,20,1,true),new T.MeshStandardMaterial({color:0xd6b14a,metalness:.9,roughness:.25,side:T.DoubleSide}));bell.position.set(bellAt.x,1.72,bellAt.z);scene.add(bell);
 const board=textPlane(1.2,.8,(c,w,h)=>{const r=progress.ring;c.fillStyle='#1e1a2b';c.fillRect(0,0,w,h);c.fillStyle='#f3d27a';c.textAlign='center';c.font='700 46px Georgia';c.fillText('FOOLS\' LADDER',w/2,64);
  if(sharedLadder.length){c.font='26px Georgia';c.fillStyle='#efe7ff';sharedLadder.slice(0,4).forEach((e,i)=>c.fillText((i+1)+'. '+e.name+' · '+e.wins+'W'+(e.best?' · '+e.best.toFixed(1)+'s':''),w/2,112+i*36,w-30));c.font='italic 22px Georgia';c.fillStyle='#bcb2d6';c.fillText('You: '+r.wins+'W '+r.losses+'L'+(r.best?' · best '+r.best.toFixed(1)+'s':''),w/2,282);return;}
  c.font='30px Georgia';c.fillStyle='#efe7ff';c.fillText('Wins '+r.wins+'   ·   Losses '+r.losses,w/2,130);c.fillText(r.best?'Best bout '+r.best.toFixed(1)+'s '+'★'.repeat(r.stars||0):r.round?'Reached round '+r.round:'No win yet',w/2,180);c.font='italic 24px Georgia';c.fillStyle='#bcb2d6';c.fillText('Ring the bell to fight the Trickster',w/2,240);c.fillText(secrets.online?'(the room\'s ladder appears after a bout)':'(your record, on this device)',w/2,280);},480);
 board.position.set(bellAt.x+.9,1.25,bellAt.z);board.rotation.y=-Math.PI/4;scene.add(board);
 const boardPost=new T.Mesh(new T.BoxGeometry(.08,1.2,.08),iron);boardPost.position.set(bellAt.x+.9,.6,bellAt.z-.05);scene.add(boardPost);
 const banner=document.createElement('div');banner.id='eden-bout';banner.hidden=true;world.append(banner);
 let bout=null;const SPOT={x:theater.x,z:theater.z-8.7,yaw:0};
 function ringBell(){
  if(bout)return;const p=getPlayer();if(!p)return;
  // Always on the open ground before the stage: the paving on the arch's far side; benches stand round the bell.
  window.breakThyRuleShowroom?.teleport?.(SPOT.x,SPOT.z,SPOT.yaw);
  const at=new T.Vector3(SPOT.x,0,SPOT.z+2.6),yaw=Math.PI;
  if(!combat?.startBout(at,yaw)){secrets.notify('The Trickster is still seeing stars. Try again in a moment.');return;}
  bout={start:now(),round:1,from:now(),dealt:0,downs:0,rest:0};document.body.classList.add('fight-night');ambience?.setCrowd?.(1);ambience?.bell?.();rematch.hidden=true;card(1);requestDraw();
 }
 // The bout: three rounds, a new trick in each. Put him down to win the round; stay down for the count and it is over.
 const ROUND=90,NAMES=['','THE FOOL','THE TRICKSTER','THE KING OF FOOLS'],TIPS=['','Gold ring: block. Red ring: dodge. Then hit back.','He swings in twos and threes now, and he tackles.','He fakes. He vanishes. Watch your sides.'];
 const intro=document.createElement('div');intro.id='eden-round';intro.hidden=true;intro.setAttribute('role','status');world.append(intro);let introTimer=0;
 const rematch=document.createElement('button');rematch.id='eden-rematch';rematch.type='button';rematch.hidden=true;rematch.textContent='Fight again';rematch.onclick=()=>{rematch.hidden=true;ringBell();stage?.focus?.({preventScroll:true});};world.append(rematch);
 function card(n){intro.innerHTML='<small></small><strong></strong><span></span>';intro.children[0].textContent=n===3?'Final round':'Round '+n;intro.children[1].textContent=NAMES[n];intro.children[2].textContent=TIPS[n];intro.hidden=false;intro.className='';void intro.offsetWidth;intro.className='show';clearTimeout(introTimer);introTimer=setTimeout(()=>{intro.hidden=true;},2700);banner.hidden=false;}
 const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function endBout(result){
  if(!bout)return;const b=bout,seconds=now()-b.start,r=progress.ring;bout=null;intro.hidden=true;if(result==='win')combat.cheer?.();combat.endBout();ambience?.setCrowd?.(0);
  const stars=result==='win'?3-Math.min(2,b.downs):0;r.round=Math.max(r.round||0,result==='win'?3:b.round);r.stars=Math.max(r.stars||0,stars);
  if(result==='win'){r.wins++;r.best=r.best?Math.min(r.best,seconds):seconds;}else r.losses++;
  r.history=[{result,seconds:+seconds.toFixed(1),round:b.round,at:Date.now()},...(r.history||[])].slice(0,10);secrets.changed();board.userData.redraw();
  // Signed in to the Eden server: the bout goes on the room's ladder (server/world.mjs).
  if(secrets.online)secrets.call('ladder',{result,seconds:+seconds.toFixed(1)}).then(d=>{sharedLadder=d.ladder||[];board.userData.redraw();}).catch(()=>{});
  banner.textContent=result==='win'?'YOU BEAT THE KING OF FOOLS · '+clock(seconds)+' · '+'★'.repeat(stars)+'☆'.repeat(3-stars):'THE FOOL WINS · YOU REACHED ROUND '+b.round+' OF 3';banner.className='show '+result;banner.hidden=false;rematch.hidden=false;
  setTimeout(()=>{if(bout)return;document.body.classList.remove('fight-night');banner.hidden=true;banner.className='';rematch.hidden=true;},8000);
  if(b.round>1&&!progress.wraps){progress.wraps=true;secrets.changed();combat.setWraps(true);setTimeout(()=>secrets.notify('Unlocked: the Fool\'s Wraps. Your hands are taped in violet.','found'),1500);}
 }
 // He is down: the crowd, the bell, and either the next round or the end.
 function roundWon(){if(!bout||bout.rest)return;if(bout.round>=3){bout.rest=now();setTimeout(()=>endBout('win'),1300);return;}bout.rest=now();ambience?.setCrowd?.(1);banner.textContent='ROUND '+bout.round+' IS YOURS';}
 combat?.on('landed',e=>{if(bout&&e.target==='jester')bout.dealt+=e.damage;});
 combat?.on('jesterKO',roundWon);
 combat?.on('playerDown',()=>{if(bout)bout.downs++;});
 combat?.on('playerKO',()=>{if(bout)endBout('loss');});
 if(progress.wraps)combat?.setWraps(true);
 secrets.onChange(p=>{if(p.wraps)combat?.setWraps(true);});
 secrets.onWorld(data=>{if(Array.isArray(data.ladder)){sharedLadder=data.ladder;board.userData.redraw();}});
 secrets.register({position:bellAt,radius:2.6,height:1.9,enabled:()=>!bout,label:'RING THE BELL · FIGHT NIGHT',action:ringBell});
 bell.userData.onPick=()=>{const p=getPlayer();if(p&&Math.hypot(p.position.x-bellAt.x,p.position.z-bellAt.z)<4)ringBell();};addPickable(bell);
 function updateBout(){
  if(!bout)return false;const state=combat.inspect(),p=getPlayer();banner.className='';
  // Walked off (or into another world): the bout is his.
  if(p&&bellAt&&Math.hypot(p.position.x-SPOT.x,p.position.z-SPOT.z)>12){endBout('loss');return true;}
  if(bout.rest){if(bout.round<3&&now()-bout.rest>2.5&&combat.resting()){bout.rest=0;bout.round++;bout.from=now();combat.nextRound(bout.round);ambience?.bell?.();card(bout.round);}return true;}
  const left=ROUND-(now()-bout.from);banner.textContent='ROUND '+bout.round+' OF 3 · '+NAMES[bout.round]+' · '+clock(Math.max(0,Math.ceil(left)));
  if(left<=0&&!state.player.down){if(state.player.hp>=state.jester.hp){if(bout.round>=3)endBout('win');else{bout.round++;bout.from=now();combat.nextRound(bout.round);ambience?.bell?.();card(bout.round);}}else endBout('loss');}
  return true;
 }
 function update(time,dt){
  const t=now();let busy=false;
  const viewer=getPlayer();
  for(const h of hidden)if(h.group?.parent){h.group.rotation.y=reduced?0:t*.6;h.group.position.y=h.at.y+(reduced?0:Math.sin(t*1.6)*.04);if(viewer&&!h.loading&&Math.hypot(viewer.position.x-h.at.x,viewer.position.z-h.at.z)<16)loadHidden(h);}
  busy=updateDrop(t)||busy;updateMiles();busy=updateBout()||busy;
  const target=progress.toll?1:0;if(Math.abs(armLift-target)>.001){armLift+=Math.sign(target-armLift)*Math.min(Math.abs(target-armLift),dt*.9);busy=true;}
  arm.rotation.x=-armLift*1.35;bells.forEach((b,i)=>{b.position.y=-.12+Math.sin(t*9+i)*.02*(armLift>0&&armLift<1?1:0);});
  bell.rotation.z=bout&&now()-bout.start<1.2?Math.sin(t*30)*.3:0;
  return busy;
 }
 return {
  // The Play menu's fight: beside the bell, on open ground, facing the ring; the bell goes at once.
  fightNight:{...SPOT,start:ringBell,get on(){return !!bout;}},
  update,
  blocks(next){return Math.hypot(next.x-bellAt.x,next.z-bellAt.z)<.35||(Math.abs(next.x-TOLL.x)<.5&&Math.abs(Math.abs(next.z-TOLL.z)-1.3)<.45);},
  inspect:()=>({hidden:hidden.map(h=>({id:h.id,found:progress.found.includes(h.id),loaded:!!h.model})),drop:dropState(),toll:!!progress.toll,roadMeters:Math.round(progress.roadMeters||0),bout:bout?{seconds:+(now()-bout.start).toFixed(1),dealt:bout.dealt}:null,ring:progress.ring})
 };
};
