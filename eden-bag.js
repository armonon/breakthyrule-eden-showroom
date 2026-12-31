'use strict';
// YOUR BAG: the shirts you made in the Garment Lab and the lost pages you picked up in Nu Apple. The pages are real ones,
// from The Daily Apple's World's Fairs book in the library, printed on old paper (tools/paper/bake-paper.mjs). Every game
// deals out random pages, the ones you miss first. Find all of them and the diamond armour is yours.
(()=>{
 const hunt=new URLSearchParams(location.search).get('hunt')==='1'&&document.documentElement.classList.contains('hunt');
 let resumeLook=false;
 const PAGES=[[0,'','The Daily Apple'],[2,'1853–1854','New York'],[3,'1876','Philadelphia'],[4,'1881','Atlanta'],[5,'1883–1887','Louisville'],[6,'1883–1884','Boston'],[7,'1884–1885','New Orleans'],[8,'1884–1885','New Orleans'],[9,'1884–1885','New Orleans'],[10,'1887','Atlanta'],[11,'1888','Cincinnati'],[12,'1893','Chicago'],[13,'1893','Chicago'],[14,'1894','San Francisco'],[15,'1895','Atlanta'],[16,'1895','Atlanta'],[17,'1895','Atlanta'],[18,'1897','Nashville'],[19,'1898','Omaha'],[20,'1898','Omaha'],[21,'1901','Buffalo'],[22,'1901–1902','Charleston'],[23,'1904','St. Louis'],[24,'1904','St. Louis'],[25,'1904','St. Louis'],[26,'1904','St. Louis'],[27,'1904','St. Louis'],[28,'1904','St. Louis'],[29,'1904','St. Louis'],[30,'1904','St. Louis'],[31,'1904','St. Louis'],[32,'1905','Portland'],[33,'1905','Portland'],[34,'1905','Portland'],[35,'1905','Portland'],[36,'1905','Portland'],[37,'1909','Seattle'],[38,'1909','Seattle'],[39,'1909','Seattle'],[40,'1909','Seattle'],[41,'1909','Seattle'],[42,'1910','Knoxville'],[43,'1915–1916','San Diego'],[44,'1915','San Francisco'],[45,'1918','Bronx'],[46,'1926','Philadelphia']].map(([id,year,city])=>({id,year,city,title:year?year+' · '+city:'The front page'}));
 const SAVE='eden-bag-v1',LOCKER='btr-locker-v1',CART='btr-lab-cart-v1',DRAFT='btr-make-draft-v1',ARMOUR=100;
 const read=(k,v)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??v;}catch{return v;}};
 const bag={pages:{},armour:false,wear:false,...read(SAVE,{})},byId=new Map(PAGES.map(p=>[p.id,p]));
 const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(bag));}catch{}};
 const src=(id,small)=>'/assets/old-paper/pages/'+String(id).padStart(2,'0')+(small?'-s':'')+'.webp?v=1';
 const have=()=>PAGES.filter(p=>bag.pages[p.id]),mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
 const collection=()=>have().sort((a,b)=>bag.pages[b.id]-bag.pages[a.id]);
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

 // Random pages for one game: those still missing first, then ones you have. `not`: already out there.
 function deal(n,not=[]){const free=PAGES.filter(p=>!not.includes(p.id)),out=[...mix(free.filter(p=>!bag.pages[p.id])),...mix(free.filter(p=>bag.pages[p.id]))].slice(0,n);return mix(out).map(p=>p.id);}
 function collect(id){
  const page=byId.get(id);if(!page)return null;const fresh=!bag.pages[id];if(fresh){bag.pages[id]=Date.now();save();}
  const n=have().length;if(n===PAGES.length&&!bag.armour){bag.armour=bag.wear=true;save();setTimeout(won,1600);}
  if(hunt)chip.querySelector('span').textContent='Pages · '+n;
  if(dialog?.open)draw();
  return {page,fresh,n,total:PAGES.length,line:(fresh?'New in your bag':'You have this one')+' · '+n+' of '+PAGES.length,src:src(id,true)};
 }

 /* -------------------------------------------------- a page in the world: a curled sheet of real paper */
 const maps=new Map();let sheetGeo=null;
 function material(T,id){
  let m=maps.get(id);if(m)return m;
  const map=new T.TextureLoader().load(src(id,true));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  m=new T.MeshStandardMaterial({map,color:0xb3aa9a,roughness:.96,alphaTest:.5,side:T.DoubleSide,emissive:0xffe9c4,emissiveMap:map,emissiveIntensity:.13,envMapIntensity:.5});m.name='Old page '+id;m.userData.shared=true;maps.set(id,m);return m;
 }
 function sheet(T,id,h=.52){
  if(!sheetGeo){sheetGeo=new T.PlaneGeometry(1/1.4,1,10,12);const p=sheetGeo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)*1.4,y=p.getY(i);p.setZ(i,.05*x*x*4*(.4+y)+.045*Math.sin(y*3.6+x*1.3)+.05*Math.max(0,x+y-.62)*4);}sheetGeo.computeVertexNormals();}
  const m=new T.Mesh(sheetGeo,material(T,id));m.scale.setScalar(h);m.name='Lost page';m.userData.fair=id;return m;
 }

 /* -------------------------------------------------- diamond armour: cut plates that ride the wearer's bones */
 let gem=null,edge=null;
 function dress(T,model){
  const sk=model.skeleton,B=model.byName;if(!sk||!B?.neck01)return null;
  gem??=new T.MeshPhysicalMaterial({name:'Diamond',color:0x7fe3f7,metalness:.45,roughness:.1,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.3,emissive:0x0a6d8c,emissiveIntensity:.1,flatShading:true,side:T.DoubleSide});
  edge??=new T.LineBasicMaterial({color:0xe9fdff,transparent:true,opacity:.55});gem.userData.shared=edge.userData.shared=true;
  const at=n=>{const i=sk.bones.indexOf(B[n]);return i<0?null:new T.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert());};
  // The body as it stands in its bind pose, so the plates fit whoever wears them.
  const pts=[],v=new T.Vector3();model.root.traverse(n=>{if(!n.isSkinnedMesh||n.userData.diamond||n.userData.worn)return;const p=n.geometry.attributes.position,step=Math.max(1,Math.floor(p.count/2500));for(let i=0;i<p.count;i+=step)pts.push(v.fromBufferAttribute(p,i).applyMatrix4(n.bindMatrix).clone());});
  const neck=at('neck01'),shL=at('upperarm01.L'),hip=at('upperleg01.L');if(!neck||!shL||!hip||!pts.length)return null;
  const H=neck.y/1.47,mid=neck.x,arm=Math.abs(shL.x-mid),made=[];
  const ring=(y,lim)=>{let x=0,a=-9,b=9;for(const p of pts)if(Math.abs(p.y-y)<.035*H&&Math.abs(p.x-mid)<lim){x=Math.max(x,Math.abs(p.x-mid));a=Math.max(a,p.z);b=Math.min(b,p.z);}return x?{y,x,z:(a+b)/2,d:(a-b)/2}:null;};
  function plate(bone,geo){const i=sk.bones.indexOf(B[bone]);if(i<0)return;const m=new T.Mesh(geo,gem),e=new T.LineSegments(new T.EdgesGeometry(geo,12),edge);m.add(e);m.matrixAutoUpdate=false;m.matrix.copy(sk.boneInverses[i]);m.castShadow=true;m.userData.diamond=e.userData.diamond=true;m.userData.noHit=e.userData.noHit=true;m.raycast=e.raycast=()=>{};B[bone].add(m);made.push(m);}
  // A shell through rings of cut corners; `open` leaves the ends open so the body passes through.
  function shell(rings,sides=10,twist=0){const pos=[],idx=[];rings.forEach((r,j)=>{for(let k=0;k<sides;k++){const a=(k+(j%2?.5:0)+twist)/sides*Math.PI*2;pos.push(r.cx+Math.cos(a)*r.x,r.y,r.z+Math.sin(a)*r.d);}});
   for(let j=0;j<rings.length-1;j++)for(let k=0;k<sides;k++){const n=(k+1)%sides,a=j*sides+k,b=j*sides+n,c=a+sides,d=b+sides;if(j%2)idx.push(a,c,d,a,d,b);else idx.push(a,c,b,b,c,d);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const f=g.toNonIndexed();f.computeVertexNormals();return f;}
  // Breastplate, from the hips to the collar.
  {const y0=hip.y-.03*H,y1=shL.y+.045*H,rows=[],cutX=[1.12,.97,.92,1,1.03,.66],cutZ=[1.16,1.04,1.02,1.14,1.12,.9];for(let k=0;k<=5;k++){const r=ring(y0+(y1-y0)*k/5,k>3?arm*.86:arm*.95);if(r)rows.push({cx:mid,y:r.y,x:Math.max(r.x*.9,(Math.min(r.x,arm*.95)+.03*H)*cutX[k]),z:r.z,d:(r.d+.034*H)*cutZ[k]});}
   if(rows.length>2){const cut=Math.ceil(rows.length/2);const low=B.spine04||B.spine03?(['spine04','spine03','spine05','spine01'].find(n=>B[n])):'spine01',top=['spine02','spine01'].find(n=>B[n]);
    plate(low,shell(rows.slice(0,cut)));plate(top,shell(rows.slice(cut-1),10,(cut-1)%2?.5:0));}}
  // Limbs: a six-sided cut sleeve between two joints.
  function limb(a,b,from,to,grow){const p=at(a),q=at(b);if(!p||!q)return;const ax=q.clone().sub(p),L=ax.length();if(L<.02)return;ax.normalize();const t=new T.Vector3(),ds=[];for(const s of pts){if((s.x-mid)*(p.x-mid)<0)continue;t.subVectors(s,p);const u=t.dot(ax);if(u>L*(from+.1)&&u<L*(to-.1)){const d=t.addScaledVector(ax,-u).length();if(d<(/leg/.test(a)?.115:.085)*H)ds.push(d);}}ds.sort((x,y)=>x-y);const r=(ds[Math.floor(ds.length*.8)]||.05*H)+grow*H;
   const g=shell([{cx:0,y:L*from,x:r*.92,z:0,d:r*.92},{cx:0,y:L*(from+(to-from)*.35),x:r*1.16,z:0,d:r*1.16},{cx:0,y:L*to,x:r*.84,z:0,d:r*.84}],6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),ax));g.translate(p.x,p.y,p.z);plate(a,g);return r;}
  for(const s of ['L','R']){
   limb('lowerarm01.'+s,'wrist.'+s,.12,.9,.014);limb('upperleg01.'+s,'lowerleg01.'+s,.16,.86,.026);limb('lowerleg01.'+s,'foot.'+s,.1,.92,.026);
   const p=at('upperarm01.'+s);if(p){const o=Math.sign(p.x-mid);
    // Two stacked cut plates over each shoulder, the upper one sweeping up and out.
    for(const [r,dx,dy,sy,tilt] of [[.082,.028,-.035,.85,-.5],[.096,.012,.012,.8,-.28]]){const g=shell([{cx:0,y:0,x:r*H,z:0,d:r*1.02*H},{cx:0,y:r*.55*sy*H,x:r*.86*H,z:0,d:r*.88*H},{cx:0,y:r*sy*H,x:r*.3*H,z:0,d:r*.34*H},{cx:0,y:r*1.12*sy*H,x:.001,z:0,d:.001}],8);g.rotateZ(o*tilt);g.translate(p.x+o*dx*H,p.y+dy*H,p.z);plate('upperarm01.'+s,g);}}
   const k=at('lowerleg01.'+s);if(k){const g=new T.OctahedronGeometry(.058*H,0);g.scale(.85,1.2,.6);g.translate(k.x,k.y,k.z+.062*H);plate('lowerleg01.'+s,g);}
  }
  // Helmet: open at the face, with a crest.
  {const h=at('head');if(h){const top=pts.reduce((m,p)=>Math.max(m,p.y),0),cy=h.y+(top-h.y)*.55,r=ring(cy,.14*H)||{x:.08*H,z:h.z,d:.1*H};const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,keep=[];for(let i=0;i<p.count;i+=3){let y=0,z=0;for(let k=0;k<3;k++){y+=p.getY(i+k)/3;z+=p.getZ(i+k)/3;}if(z>.42&&y<.42||y<-.45)continue;for(let k=0;k<3;k++)keep.push(mid+p.getX(i+k)*(r.x+.035*H),cy+p.getY(i+k)*((top-cy)+.035*H),r.z+p.getZ(i+k)*(r.d+.035*H));}
    const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(keep,3));f.computeVertexNormals();plate('head',f);
    const c=new T.OctahedronGeometry(.05*H,0);c.scale(.3,1.15,2);c.translate(mid,top+.03*H,r.z-.01*H);plate('head',c);}}
  return {bone:B.neck01,remove(){for(const m of made){m.parent?.remove(m);m.geometry.dispose();m.children[0].geometry.dispose();}}};
 }
 // The shirt you put on (eden-shirt.js): read once per choice, never per frame.
 const clothed=new WeakMap();let chosen;
 function wearing(){if(chosen===undefined){chosen=bag.shirt?shirts().find(s=>s.id===bag.shirt&&canWear(s))||null:null;}return chosen;}
 const canWear=s=>!s.draft&&!!window.EdenShirt?.can(s.config);
 function clothe(T,model){const s=wearing(),had=clothed.get(model);if(!s){if(had){had.remove?.();clothed.delete(model);}return;}
  if(had&&had.shirt===s&&had.bone===model.byName?.neck01)return;had?.remove?.();let on=null;try{on=window.EdenShirt.dress(T,model,s);}catch(e){console.warn('Shirt:',e.message);}clothed.set(model,Object.assign(on||{bone:model.byName?.neck01},{shirt:s}));}
 function wear(id){bag.shirt=bag.shirt===id?null:id;chosen=undefined;save();window.dispatchEvent(new CustomEvent('eden-shirt'));}

 // Kept on whoever `model` is, through every rebuild of the body (player-body.js calls this each frame).
 const worn=new WeakMap();
 function fit(T,model){clothe(T,model);const on=bag.armour&&bag.wear,had=worn.get(model);if(!on){if(had){had.remove?.();worn.delete(model);}return;}
  if(had&&had.bone===model.byName?.neck01)return;had?.remove?.();let suit=null;try{suit=dress(T,model);}catch(e){console.warn('Armour:',e.message);}worn.set(model,suit||{bone:model.byName?.neck01});}

 /* -------------------------------------------------- shirts: kept by the Lab (site/shirts.mjs), and whatever is in the cart */
 function shirts(){
  const list=read(LOCKER,[]).filter(s=>s&&s.id),seen=new Set(list.map(s=>s.id)),cartIds=new Set(read(CART,[]).map(l=>l?.id));
  for(const l of read(CART,[])){const c=l?.config;if(!c||seen.has(l.id)||!(c.product==='made'||c.product==='garment'&&c.artwork!=='product-design'))continue;list.push({id:l.id,config:c,image:c.thumb||''});}
  const out=list.map(s=>({...s,name:NAMES[s.config?.garment||s.config?.kind]||'Garment',href:s.config?.product==='made'&&/^D-[A-Z2-9]{12}$/.test(s.config.design||'')?'/lab#make='+s.config.design:(cartIds.has(s.id)?'/lab?edit=':'/lab?shirt=')+encodeURIComponent(s.id)}));
  const d=read(DRAFT,null);if(d?.project)out.push({id:'draft',name:'Unfinished pattern',href:'/lab#make',draft:true,config:{},image:''});
  return out;
 }
 const NAMES={tee:'T-shirt',tshirt:'T-shirt',longsleeve:'Long sleeve',hoodie:'Hoodie',crewneck:'Crewneck',shorts:'Shorts',sweatpants:'Sweatpants',trousers:'Trousers',skirt:'Skirt',dress:'Dress',custom:'Your own pattern',crop:'Crop top'};
 const cloth=c=>c.color==='black'?'#1b1b1e':c.color==='white'||!c.color?'#eeeae0':/^#[0-9a-f]{6}$/i.test(c.customColor||c.colour||'')?(c.customColor||c.colour):'#87665c';
 const shape=c=>`<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 14 12 25 4 48l15 5 5-11v46h52V42l5 11 15-5-8-23-22-11c-3 8-29 8-32 0z" fill="${cloth(c)}" stroke="#0006" stroke-width="2"/>${c.color==='random'?'<text x="50" y="68" text-anchor="middle" font-family="Georgia,serif" font-size="38" fill="#fff3cf">?</text>':''}</svg>`;

 /* -------------------------------------------------- the bag itself */
 let dialog=null,reading=null;
 function build(){
  dialog=el('dialog');dialog.id='eden-bag';dialog.setAttribute('aria-labelledby','eden-bag-title');
  dialog.innerHTML='<header><h2 id="eden-bag-title">Your bag</h2><button type="button" class="bag-close" aria-label="Close your bag">×</button></header><div class="bag-body"><section class="bag-armour"></section><section class="bag-shirts"><h3>Shirts you made</h3><div class="bag-grid"></div></section><section class="bag-pages"><h3></h3><p></p><div class="bag-grid"></div></section></div><div class="bag-reader" hidden><div class="bag-view"><img alt="" title="Closer / further"></div><nav><button type="button" data-go="-1">Previous</button><button type="button" data-go="0">Back to the bag</button><button type="button" data-go="1">Next</button></nav></div>';
  if(hunt){
   dialog.querySelector('h2').textContent='Page inventory';
   dialog.querySelector('.bag-close').setAttribute('aria-label','Return to the hunt');
   dialog.querySelector('[data-go="0"]').textContent='All pages';
  }
  document.body.append(dialog);dialog.querySelector('.bag-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();if(e.target.matches('.bag-reader img')){const r=e.target.closest('.bag-reader'),b=e.target.getBoundingClientRect(),fx=(e.clientX-b.left)/b.width,fy=(e.clientY-b.top)/b.height;r.classList.toggle('zoom');const v=r.querySelector('.bag-view');v.scrollTo(v.scrollWidth*fx-v.clientWidth/2,v.scrollHeight*fy-v.clientHeight/2);}const g=e.target.closest?.('[data-go]');if(g){const s=+g.dataset.go;if(!s)show(null);else{const l=hunt?collection():have(),i=l.findIndex(p=>p.id===reading);show(l[(i+s+l.length)%l.length].id);}}});
  dialog.addEventListener('cancel',e=>{if(reading!=null){e.preventDefault();show(null);}});
  dialog.addEventListener('keydown',e=>{e.stopPropagation();if(reading!=null&&/^Arrow(Left|Right)$/.test(e.key))dialog.querySelector(`[data-go="${e.key==='ArrowLeft'?-1:1}"]`).click();else if(!e.repeat&&key(e)&&reading==null){e.preventDefault();dialog.close();}});
  dialog.addEventListener('close',()=>{reading=null;if(hunt&&resumeLook){resumeLook=false;window.openWorld?.lock();}});
 }
 function show(id){
  const was=reading;reading=id;const r=dialog.querySelector('.bag-reader');r.hidden=id==null;r.classList.remove('zoom');dialog.classList.toggle('reading',id!=null);
  if(id==null){dialog.querySelector(`[data-page="${was}"]`)?.focus();return;}
  const p=byId.get(id),img=r.querySelector('img');img.src=src(id);img.alt='Page from The Daily Apple, American World’s Fairs: '+p.title;const one=have().length<2;for(const b of r.querySelectorAll('[data-go]:not([data-go="0"])'))b.hidden=one;r.querySelector('[data-go="0"]').focus();
 }
 function draw(){
  const n=have().length,all=PAGES.length,A=dialog.querySelector('.bag-armour');
  A.classList.toggle('won',bag.armour);A.innerHTML='<img src="/assets/old-paper/diamond.webp?v=1" alt=""><div><h3>Diamond armour</h3><p></p><div class="bag-bar"><i></i></div></div>';
  A.querySelector('p').textContent=bag.armour?`You found every page. In Nu Apple it gives you ${ARMOUR} armour each time you start.`:`Find all ${all} pages in Nu Apple to win it. ${all-n} to go.`;
  if(bag.armour){A.querySelector('.bag-bar').remove();const b=el('button','',bag.wear?'Take it off':'Put it on');b.type='button';b.onclick=()=>{bag.wear=!bag.wear;save();draw();dialog.querySelector('.bag-armour button').focus();};A.querySelector('div').append(b);}
  else A.querySelector('.bag-bar i').style.width=n/all*100+'%';
  if(hunt){
   const pages=collection();
   dialog.querySelector('.bag-pages h3').textContent='World’s Fair collection · '+n+' / '+all;
   dialog.querySelector('.bag-pages p').textContent=n?'Newest first · Select a page to read it. Tap the paper to zoom.':'No pages yet. Follow the loose paper and listen for rustling. Pages you find stay here between hunts.';
   dialog.querySelector('.bag-pages .bag-grid').replaceChildren(...pages.map(p=>{
    const b=el('button','bag-slot bag-page'),img=el('img');b.type='button';b.dataset.page=p.id;
    img.loading='lazy';img.src=src(p.id,true);img.alt='';b.append(img,el('span','',p.title));b.onclick=()=>show(p.id);return b;
   }));
   return;
  }
  const S=shirts(),sg=dialog.querySelector('.bag-shirts .bag-grid');
  sg.replaceChildren(...S.map(s=>{const a=el('a','bag-slot');a.href=s.href;a.title=s.draft?'Carry on with it in the Garment Lab':'Open it in the Garment Lab';if(/^data:image\/(jpeg|png|webp);/.test(s.image||'')){const i=el('img');i.src=s.image;i.alt='';a.append(i);}else a.innerHTML=shape(s.config||{});a.append(el('span','',s.name));
    const box=el('div','bag-shirt'+(bag.shirt===s.id?' on':''));box.append(a);if(canWear(s)){const w=el('button','',bag.shirt===s.id?'Take off':'Wear');w.type='button';w.dataset.wear=s.id;w.setAttribute('aria-pressed',String(bag.shirt===s.id));w.setAttribute('aria-label',(bag.shirt===s.id?'Take off the ':'Wear the ')+s.name.toLowerCase());w.onclick=()=>{wear(s.id);draw();[...dialog.querySelectorAll('[data-wear]')].find(b=>b.dataset.wear===s.id)?.focus();};box.append(w);}return box;}),
   (()=>{const a=el('a','bag-slot bag-new');a.href='/lab';a.innerHTML='<b aria-hidden="true">+</b>';a.append(el('span','',S.length?'Make another':'Make your first shirt'));return a;})());
  dialog.querySelector('.bag-pages h3').textContent=`World’s Fair pages · ${n} of ${all}`;
  dialog.querySelector('.bag-pages p').textContent=n?'Pick a page to read it.':'They lie around Nu Apple. Walk up to one and pick it up.';
  dialog.querySelector('.bag-pages .bag-grid').replaceChildren(...PAGES.map((p,i)=>{const got=bag.pages[p.id],b=el(got?'button':'div','bag-slot bag-page'+(got?'':' empty'));if(got){b.type='button';b.dataset.page=p.id;const im=el('img');im.loading='lazy';im.src=src(p.id,true);im.alt='';b.append(im,el('span','',p.title));b.onclick=()=>show(p.id);}else{b.append(el('b','',i+1));b.setAttribute('aria-label',`Page ${i+1}, not found yet`);}return b;}));
 }
 function open(id=null){
  if(hunt&&!document.body.classList.contains('dead-city'))return;
  if(hunt&&!dialog?.open)resumeLook=!!document.pointerLockElement;
  if(!dialog)build();if(document.pointerLockElement)document.exitPointerLock();document.querySelector('dialog[open]:not(#eden-bag)')?.close();draw();if(!dialog.open)dialog.showModal();show(id!=null&&bag.pages[id]?id:null);}

 // The reward: said once, over whatever you are doing.
 function won(){
  const b=el('div');b.id='bag-won';b.setAttribute('role','status');b.innerHTML='<img src="/assets/old-paper/diamond.webp?v=1" alt=""><small>EVERY PAGE FOUND</small><strong>Diamond armour</strong><span>You are wearing it. Your bag keeps it for you.</span>';document.body.append(b);requestAnimationFrame(()=>b.classList.add('show'));
  try{const c=new (window.AudioContext||window.webkitAudioContext)();[523,659,784,1047,1319,1568].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.11;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0006,t+1.6);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1.7);});setTimeout(()=>c.close(),4000);}catch{}
  window.dispatchEvent(new CustomEvent('eden-armour'));setTimeout(()=>{b.classList.remove('show');setTimeout(()=>b.remove(),700);},8000);
 }
 const key=e=>(window.edenControls?.key?.(e)??(e.key?.toLowerCase()==='o'?'bag':''))==='bag';
 document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,[contenteditable]')||!key(e)||document.querySelector('dialog[open]'))return;e.preventDefault();open();});
 // A button for it, in the garden and in Nu Apple alike.
 const chip=el('button');chip.id='bag-launcher';chip.type='button';chip.setAttribute('aria-haspopup','dialog');chip.setAttribute('aria-label','Your bag');chip.title='Your bag (O)';chip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 9c0-2 1-3 3-3h6c2 0 3 1 3 3l1 10c0 1.3-.7 2-2 2H7c-1.3 0-2-.7-2-2zM9 6V5a3 3 0 0 1 6 0v1M9 13h6v3H9z"/></svg><span>Bag</span>';if(hunt){
  chip.title='Read collected pages (O)';chip.setAttribute('aria-label',chip.title);
  chip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h6l2 2 2-2h6v14h-6l-2 2-2-2H4zM12 7v14M6 9h4m4 0h4M6 13h4m4 0h4"/></svg><span>Pages · '+have().length+'</span><kbd>O</kbd>';
 }
 chip.onclick=()=>open();(document.getElementById('world')||document.body).append(chip);
 window.edenBag={PAGES,deal,collect,sheet,material,src,page:id=>byId.get(id),fit,dress,open,shirts,wear,wearing,armour:()=>bag.armour&&bag.wear?{id:'diamond',name:'Diamond armour',armor:ARMOUR,rarity:'epic',diamond:true,image:'/assets/old-paper/diamond.webp?v=1'}:null,inspect:()=>({pages:have().map(p=>p.id),total:PAGES.length,armour:bag.armour,wear:bag.wear,shirt:bag.shirt||null})};
})();
