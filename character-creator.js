'use strict';
// The Eden dressing chamber: a game-style character creator over the ara3d generator (character-ara.js) with the real
// store wardrobe (character-wardrobe.js). Same contract as before: createCharacterEditor({T,save,stopMoving,draftOwner,
// preview}) -> {open(character)}; save() receives the character record to store.
// Version-1 (classic) characters stay as they are until their owner converts them into an editable new draft.
window.createCharacterEditor=function({T,save,stopMoving,draftOwner=()=> 'guest',preview=false,wearLabel=''}){
 const R=window.BTRCharacterRecipe,A=window.BTRAra,W=window.BTRWardrobe;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dialog=document.createElement('dialog');dialog.id='character-dialog';dialog.className='btr-creator';dialog.setAttribute('aria-labelledby','character-title');
 dialog.innerHTML=`<div class="cc-stage" id="cc-stage"><div class="cc-stage-head"><small>BREAKTHYRULE · EDEN DRESSING CHAMBER</small><h2 id="character-title">Create your character</h2></div>
  <p class="cc-status" id="cc-status" role="status" aria-live="polite"></p><p class="cc-measure" id="cc-measure"></p>
  <div class="cc-view" role="toolbar" aria-label="View">
   <button type="button" data-view="left" title="Turn left" aria-label="Turn left"><i data-lucide="rotate-ccw"></i></button>
   <button type="button" data-view="front" title="Front" aria-label="Front view">Front</button><button type="button" data-view="back" title="Back" aria-label="Back view">Back</button>
   <button type="button" data-view="right" title="Turn right" aria-label="Turn right"><i data-lucide="rotate-cw"></i></button>
   <button type="button" data-view="in" title="Zoom in" aria-label="Zoom in"><i data-lucide="zoom-in"></i></button><button type="button" data-view="out" title="Zoom out" aria-label="Zoom out"><i data-lucide="zoom-out"></i></button>
   <button type="button" data-view="reset" title="Reset camera" aria-label="Reset camera"><i data-lucide="scan"></i></button>
  </div>
  <div class="cc-pose" role="radiogroup" aria-label="Preview pose">${['idle:Idle','turn:Turn','walk:Walk','arms:Arms up','crouch:Crouch'].map(p=>{const [id,l]=p.split(':');return `<button type="button" role="radio" data-pose="${id}" aria-checked="${id==='idle'}">${l}</button>`;}).join('')}</div>
  <div class="cc-light" role="radiogroup" aria-label="Lighting"><button type="button" role="radio" data-light="studio" aria-checked="true">Studio</button><button type="button" role="radio" data-light="eden" aria-checked="false">Eden</button></div>
  <button type="button" class="cc-mirror-exit" id="cc-mirror-exit" hidden>Leave mirror</button></div>
 <aside class="cc-panel" aria-label="Character settings"><nav class="cc-tabs" role="tablist" aria-label="Categories"></nav>
  <div class="cc-panel-head"><h3 id="cc-tab-title"></h3><label class="cc-advanced"><input type="checkbox" id="cc-advanced"> Advanced</label><button type="button" id="cc-reset-tab" class="cc-small">Reset category</button></div>
  <div class="cc-fields" id="cc-fields"></div></aside>
 <footer class="cc-footer"><div class="cc-footer-tools">
   <button type="button" id="cc-undo" title="Undo (Ctrl+Z)" aria-label="Undo"><i data-lucide="undo-2"></i></button><button type="button" id="cc-redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><i data-lucide="redo-2"></i></button>
   <button type="button" id="cc-random" title="Randomize unlocked parts"><i data-lucide="shuffle"></i> Randomize</button>
   <span class="cc-locks" role="group" aria-label="Randomize locks">${['body','face','details','outfit'].map(k=>`<label><input type="checkbox" data-lock="${k}"> Lock ${k}</label>`).join('')}</span>
   <button type="button" id="cc-reset-all" class="cc-small">Full reset</button><button type="button" id="cc-mirror" title="Mirror mode"><i data-lucide="eye"></i> Mirror</button>
   <button type="button" id="cc-sound" aria-pressed="false" title="Interface sound"><i data-lucide="volume-x"></i></button>
  </div><p id="character-error" class="cc-error" role="alert"></p>
  <div class="cc-actions"><button type="button" id="cc-close" class="cc-small">Close</button><button type="button" id="cc-save-outfit">Save outfit</button><button type="button" id="cc-save">Save character</button><button type="button" id="character-save" class="cc-primary">Wear into Eden</button></div></footer>`;
 document.body.append(dialog);
 const $=id=>dialog.querySelector('#'+id),stage=$('cc-stage');
 const TABS=[['identity','Identity','id-card'],['body','Body','person-standing'],['face','Face','scan-face'],['details','Hair & Details','scissors'],['wardrobe','Wardrobe','shirt']];
 let schema=null,draft=null,saved=null,legacy=null,session=null,renderer=null,scene=null,camera=null,model=null,light={},frame=0,opened=0,tab='identity',advanced=false,busy=false;
 let angle=0,zoom=1,pose='idle',mirror=false,sound=false,drag=null,pinch=null,lastEntry=null,history=[],future=[],wardCat=null,ready=false;
 const draftKey=()=> 'eden-character-draft-v2-'+draftOwner(),outfitKey=()=> 'eden-outfits-v1-'+draftOwner();
 const newId=()=> 'chr_'+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,16);
 // Nobody starts undressed: a new character wears the plain black tee until something else is chosen.
 const starter=()=>{try{const e=W.entries().find(x=>x.id==='core-tee'&&x.wearable)||W.entries().find(x=>x.wearable&&x.slot==='top');return {items:e?[{slot:'top',config:W.defaultConfig(e,{color:'black'})}]:[]};}catch{return {items:[]};}};
 // A new character starts with rainbow skin; it stays until the skin tone slider is touched.
 const fresh=(body='Male')=>({...R.defaults(schema),...R.PRESETS[body],skin:'rainbow'});
 const defaults=()=>({version:2,family:'ara3d',id:newId(),name:'',appearance:fresh(),outfit:starter(),visibility:'public',legacy:null});
 // ---------------------------------------------------------------- state, history and drafts
 const snapshot=()=>JSON.stringify({appearance:draft.appearance,outfit:draft.outfit,name:draft.name});
 function remember(){const s=snapshot();if(history[history.length-1]!==s){history.push(s);if(history.length>80)history.shift();future=[];}updateHistoryButtons();}
 function restoreSnap(s){const v=JSON.parse(s);Object.assign(draft,v);renderFields();rebuild();}
 function updateHistoryButtons(){$('cc-undo').disabled=history.length<2;$('cc-redo').disabled=!future.length;}
 function storeDraft(){try{localStorage.setItem(draftKey(),JSON.stringify({at:Date.now(),appearance:draft}));}catch{}}
 // Drafts expire after 30 days, as before; v1 drafts are left untouched (they belong to the classic look).
 function restoreDraft(after=0){try{const e=JSON.parse(localStorage.getItem(draftKey())||'null');if(!e||!Number.isFinite(e.at)||e.at<=after||Date.now()-e.at>30*86400000||e.appearance?.version!==2)return null;R.validate(schema,e.appearance.appearance);return e.appearance;}catch{return null;}}
 function change(mutate,{record=true,quick=false}={}){mutate(draft);storeDraft();rebuild(quick);if(record)remember();click();}
 // ---------------------------------------------------------------- sound (off by default, remembered)
 let audio=null;try{sound=localStorage.getItem('btr-creator-sound')==='on';}catch{}
 function click(f=660){if(!sound)return;try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.value=.025;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.08);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.09);}catch{}}
 // ---------------------------------------------------------------- 3D stage
 function initScene(){
  if(renderer)return;
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Your character. Drag or use the arrow keys to turn; pinch or plus and minus to zoom.');stage.prepend(renderer.domElement);
  scene=new T.Scene();camera=new T.PerspectiveCamera(30,1,.05,40);
  // The dais: worn stone ringed in gold, with a lit ring of marks cut into it (stone for the old world, light for the new).
  const dais=(()=>{const S=1024,mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c;},base=mk(),glow=mk(),b=base.getContext('2d'),g=glow.getContext('2d'),C=S/2;
   const grad=b.createRadialGradient(C,C,40,C,C,C);grad.addColorStop(0,'#473a2a');grad.addColorStop(.7,'#2f261b');grad.addColorStop(1,'#1a150e');b.fillStyle=grad;b.fillRect(0,0,S,S);
   for(let i=0;i<5000;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*C;b.fillStyle=Math.random()<.5?'#ffffff0a':'#00000018';b.fillRect(C+Math.cos(a)*r,C+Math.sin(a)*r,2+Math.random()*3,2+Math.random()*3);}
   const ring=(x,r,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.arc(C,C,r,0,6.2832);x.stroke();};
   b.strokeStyle='#0f0b07';b.lineWidth=3;for(let k=0;k<12;k++){const a=k/12*6.2832;b.beginPath();b.moveTo(C+Math.cos(a)*150,C+Math.sin(a)*150);b.lineTo(C+Math.cos(a)*C,C+Math.sin(a)*C);b.stroke();}ring(b,150,3,'#0f0b07');
   ring(b,498,18,'#6b5222');ring(b,498,6,'#e2c170');ring(b,470,3,'#8a6c2c');
   g.fillStyle='#000';g.fillRect(0,0,S,S);ring(g,420,5,'#e0a743');ring(g,330,2,'#a8742a');ring(g,150,3,'#a8742a');ring(g,498,3,'#7a5f24');
   g.strokeStyle='#e0a743';for(let k=0;k<72;k++){const a=k/72*6.2832,l=k%6?10:26;g.lineWidth=k%6?2:4;g.beginPath();g.moveTo(C+Math.cos(a)*420,C+Math.sin(a)*420);g.lineTo(C+Math.cos(a)*(420-l),C+Math.sin(a)*(420-l));g.stroke();}
   // Marks between the rings: each a few straight cuts, no two alike.
   g.lineWidth=4;g.lineCap='round';for(let k=0;k<24;k++){const a=(k+.5)/24*6.2832;g.save();g.translate(C+Math.cos(a)*367,C+Math.sin(a)*367);g.rotate(a+Math.PI/2);g.strokeStyle=k%4?'#d08a2e':'#e2c170';g.beginPath();g.moveTo(0,-16);g.lineTo(0,16);const n=(k*7)%5;if(n!==1){g.moveTo(0,-16+n*4);g.lineTo(11,-6+n*3);}if(n>1){g.moveTo(0,6);g.lineTo(-10,n%2?16:-2);}if(n===0){g.moveTo(-9,-16);g.lineTo(9,-16);}g.stroke();g.restore();}
   const tb=new T.CanvasTexture(base),tg=new T.CanvasTexture(glow);tb.colorSpace=tg.colorSpace=T.SRGBColorSpace;tb.anisotropy=tg.anisotropy=8;
   return new T.MeshStandardMaterial({map:tb,emissiveMap:tg,emissive:'#ffffff',emissiveIntensity:1.6,roughness:.85});})();
  const floor=new T.Mesh(new T.CircleGeometry(1.6,64).rotateX(-Math.PI/2),dais);floor.name='Dais';scene.add(floor);
  // The studio (soft environment, shaped lights, shadows) comes from character-look.js; plain lights are the fallback.
  if(window.BTRLook){Object.assign(light,BTRLook.stage(T,renderer,scene));floor.receiveShadow=true;}
  else{light.hemi=new T.HemisphereLight('#fff6ea','#3a342e',1.25);light.key=new T.DirectionalLight('#fff1dc',2.1);light.key.position.set(2.2,4,3);light.rim=new T.DirectionalLight('#c9d6ff',1.1);light.rim.position.set(-2.5,3,-3);light.fill=new T.DirectionalLight('#ffd9b0',.4);light.fill.position.set(-3,1.5,2);
  scene.add(light.hemi,light.key,light.rim,light.fill);}
  setLight('studio');
  const el=renderer.domElement,pointers=new Map();
  el.onpointerdown=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});el.setPointerCapture(e.pointerId);if(pointers.size===1)drag={x:e.clientX,angle};else if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),zoom};drag=null;}};
  el.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];zoom=Math.max(.6,Math.min(3.2,pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d));}else if(drag){angle=drag.angle+(e.clientX-drag.x)*.012;}};
  el.onpointerup=el.onpointercancel=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;if(!pointers.size)drag=null;};
  el.onwheel=e=>{e.preventDefault();zoom=Math.max(.6,Math.min(3.2,zoom*(e.deltaY<0?1.1:.9)));};
  el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();angle+=(e.key==='ArrowLeft'?-1:1)*.25;}if(e.key==='+'||e.key==='=')zoom=Math.min(3.2,zoom*1.15);if(e.key==='-')zoom=Math.max(.6,zoom/1.15);};
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();status('The 3D view was interrupted. Close and reopen the creator.','error');});
  W.onTexture=()=>{};
 }
 function setLight(kind){
  const eden=kind==='eden';scene.background=new T.Color(eden?'#16201a':'#0d0b09');scene.fog=eden?new T.Fog('#16201a',4,11):null;
  const look=!!window.BTRLook;light.hemi.color.set(eden?'#d9ecd2':'#fff6ea');light.hemi.groundColor.set(eden?'#243020':'#3a342e');light.hemi.intensity=look?(eden?.45:.35):eden?.9:1.25;light.key.color.set(eden?'#ffd59a':look?'#fff9f2':'#fff1dc');light.key.intensity=look?(eden?2.8:2.5):eden?2.6:2.1;light.rim.color.set(eden?'#88c9ff':'#c9d6ff');
  for(const b of dialog.querySelectorAll('[data-light]'))b.setAttribute('aria-checked',String(b.dataset.light===kind));
 }
 // Contextual framing: the face tab frames the head; wardrobe slots frame their region; everything else the full body.
 function framing(){
  const h=model?.height||1.75,f=tab==='face'||(tab==='details'&&!advanced)?{y:.92,d:.95}:tab==='wardrobe'?({head:{y:.93,d:1.1},neck:{y:.78,d:1.4},waist:{y:.55,d:1.8},hands:{y:.5,d:2}}[wardCat]||{y:.6,d:3.4}):{y:.55,d:4.1};
  return {y:h*f.y,d:f.d/zoom};
 }
 let camY=1,camD=4;
 // The part of the stage no control covers. The camera frames the character inside it, so on a phone (where headings
 // and buttons take a third of the stage) the whole character is still in view.
 let safe={top:0,bottom:0,left:0,right:0,at:-1};
 function safeArea(w,h){
  if(mirror)return safe={top:0,bottom:0,left:0,right:0,at:0};
  const s=stage.getBoundingClientRect(),box=q=>{const e=stage.querySelector(q);if(!e||e.hidden)return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
  let top=0,bottom=0,left=0,right=0;
  for(const q of ['.cc-stage-head','.cc-measure','.cc-light']){const r=box(q);if(r&&r.bottom-s.top<h*.4)top=Math.max(top,r.bottom-s.top);}
  for(const q of ['.cc-pose','.cc-view','.cc-light']){const r=box(q);if(!r||r.top-s.top<h*.5)continue;
   // A bar across the bottom takes height; a column at one side takes width.
   if(r.width>w*.5||(r.left-s.left<w*.75&&r.right-s.left>w*.25))bottom=Math.max(bottom,s.bottom-r.top);else if(r.left-s.left<w/2)left=Math.max(left,r.right-s.left);else right=Math.max(right,s.right-r.left);}
  if(w>900)left=right=0; // on a wide stage the side columns are far from the character
  return safe={top:Math.min(top+6,h*.3),bottom:Math.min(bottom+6,h*.35),left:Math.min(left,w*.3),right:Math.min(right,w*.3),at:0};
 }
 function draw(t){
  frame=requestAnimationFrame(draw);if(!dialog.open||!renderer)return;
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  if(renderer.domElement.width!==Math.round(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  if(safe.at<0||++safe.at>20)safeArea(w,h);
  const freeH=h-safe.top-safe.bottom,freeW=w-safe.left-safe.right,fit=Math.max(h/freeH,camera.aspect<.62?(.62/camera.aspect)*(w/freeW):1);
  camera.setViewOffset(w,h,(safe.right-safe.left)/2,(safe.bottom-safe.top)/2,w,h);
  const f=framing(),k=reduced?1:.12;f.d*=fit;camY+=(f.y-camY)*k;camD+=(f.d-camD)*k;
  camera.position.set(0,camY+(camD>2?.1:0),camD);camera.lookAt(0,camY,0);
  if(model){const s=t/1000;if(pose==='turn'&&!reduced)angle+=.006;model.root.rotation.y=angle;
   model.motion.crouch?.(pose==='crouch'?.8:0);
   model.animate(s,pose==='walk'?Math.sin(s*7)*.42:0);
   if(pose==='arms'){for(const [side,dir] of [['L',1],['R',-1]]){const u=model.byName['upperarm01.'+side],l=model.byName['lowerarm01.'+side];if(u){u.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),dir*1.9);l?.quaternion.identity();}}model.root.updateMatrixWorld(true);}
   model.blink?.(s);model.sway?.(s);}
  renderer.render(scene,camera);
 }
 function swapModel(result){
  const group=new T.Group(),inst=A.instantiate(T,result.entry,group),m={root:group,skeleton:inst.skeleton,byName:inst.byName,height:result.entry.height,release:inst.release};
  m.motion=GardenCharacterMotion.create(T,{root:group,skeleton:inst.skeleton});m.animate=m.motion.animate;m.blink=A.blinker(inst.meshes);window.BTRLook?.apply(T,inst.meshes);m.sway=window.BTRLook?.sway(T,{root:group,byName:inst.byName,meshes:inst.meshes,height:result.entry.height,rainbow:result.entry.rainbow&&(m.look=R.skinLook(draft.appearance))});
  group.rotation.y=angle;scene.add(group);
  // The previous complete character stays on screen until this one is ready; then it goes, with its GPU resources.
  if(model){scene.remove(model.root);model.skeleton.dispose();model.release();GardenCharacterMotion.bodies?.delete?.(model);}
  model=m;lastEntry=result.entry;
  $('cc-measure').textContent=Math.round(result.entry.height*100)+' cm'+(result.entry.missing?.length?' · '+result.entry.missing.length+' item(s) shown as product photos only':'');
 }
 function status(text,kind=''){const s=$('cc-status');s.textContent=text;s.dataset.kind=kind;}
 // `quick`: a slider is mid-drag, so clothes get a short settle; letting go asks for the full one.
 // A full build that has to settle cloth again (the first one, a body or face change, other clothes) shows a quick look first:
 // the undressed body when there is nothing on screen yet, otherwise the cloth with a short settle.
 let asked=null;
 function rebuild(quick=false){if(!session||!draft)return;{const l=R.skinLook(draft.appearance);if(l&&model?.look)model.look.hue=l.hue;}
  const def={appearance:draft.appearance,outfit:draft.outfit,...(quick?{draft:true}:{})};let preview=null;
  if(!quick&&draft.outfit?.items?.length){
   // Any body or face number can move the body under the cloth (the neck under a collar), so the cloth settles again.
   const bodyKeys=Object.keys(schema.numbers);
   if(!model)preview={appearance:draft.appearance,outfit:{items:[]}};
   else if(!asked||JSON.stringify(asked.outfit)!==JSON.stringify(draft.outfit)||bodyKeys.some(k=>asked.appearance[k]!==draft.appearance[k]))preview={...def,draft:true};
  }
  // (Only full builds count as asked: the quick builds of a drag must not hide the change from the full one.)
  if(!quick)asked=structuredClone({appearance:draft.appearance,outfit:draft.outfit});
  session.request(def,{preview});}
 // ---------------------------------------------------------------- panels
 function renderTabs(){
  const nav=dialog.querySelector('.cc-tabs');nav.replaceChildren();
  for(const [id,label,icon] of TABS){const b=document.createElement('button');b.type='button';b.role='tab';b.id='cc-tab-'+id;b.setAttribute('aria-selected',String(id===tab));b.tabIndex=id===tab?0:-1;b.innerHTML=`<i data-lucide="${icon}" aria-hidden="true"></i><span>${label}</span>`;b.onclick=()=>{tab=id;wardCat=null;renderTabs();renderFields();click(520);};
   b.onkeydown=e=>{const i=TABS.findIndex(x=>x[0]===tab);if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){e.preventDefault();const n=TABS[(i+(['ArrowDown','ArrowRight'].includes(e.key)?1:TABS.length-1))%TABS.length][0];tab=n;renderTabs();renderFields();nav.querySelector('#cc-tab-'+n).focus();}};nav.append(b);}
  window.lucide?.createIcons();
 }
 const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);for(const k of kids.flat())if(k!=null)e.append(k);return e;};
 function slider(key,s){
  const v=draft.appearance[key],id='cc-n-'+key,out=el('output',{htmlFor:id});
  const fmt=x=>s.unit?Math.round(x)+' '+s.unit:s.display==='sex'?(x>.85?'Masculine':x<.15?'Feminine':'Blend '+Math.round(x*100)+'%'):s.display==='height'?(lastEntry?Math.round(lastEntry.height*100)+' cm':Math.round(x*100)+'%'):s.min<0?(x>0?'+':'')+Math.round(x*100):Math.round(x*100)+'%';
  const input=el('input',{type:'range',id,min:s.min,max:s.max,step:s.step,value:v});out.value=fmt(v);
  const needs=s.needs&&Object.entries(s.needs).some(([k,[lo,hi]])=>draft.appearance[k]<lo||draft.appearance[k]>hi);if(needs){input.disabled=true;out.value='Not used for this body';}
  input.oninput=()=>{const n=Number(input.value);out.value=fmt(n);change(d=>{d.appearance[key]=n;},{record:false,quick:true});};input.onchange=()=>{remember();rebuild();};
  return el('label',{className:'cc-field',htmlFor:id},el('span',{className:'cc-label'},s.label,out),input);
 }
 function choice(key,s){
  const id='cc-c-'+key,select=el('select',{id});for(const [v,l] of Object.entries(s.options))select.append(el('option',{value:v,textContent:l,selected:draft.appearance[key]===v}));
  select.onchange=()=>change(d=>{d.appearance[key]=select.value;});
  const cycle=d=>{const k=Object.keys(s.options),i=k.indexOf(draft.appearance[key]);change(x=>{x.appearance[key]=k[(i+d+k.length)%k.length];});renderFields();};
  return el('div',{className:'cc-field'},el('label',{className:'cc-label',htmlFor:id,textContent:s.label}),el('div',{className:'cc-cycle'},el('button',{type:'button',textContent:'‹',ariaLabel:'Previous '+s.label,onclick:()=>cycle(-1)}),select,el('button',{type:'button',textContent:'›',ariaLabel:'Next '+s.label,onclick:()=>cycle(1)})));
 }
 function colors(key,s){
  const group=el('div',{className:'cc-swatches',role:'radiogroup',ariaLabel:s.label});
  for(const [hex,name] of Object.entries(s.named)){const b=el('button',{type:'button',role:'radio',title:name,ariaLabel:name,className:'cc-swatch'});b.style.setProperty('--c',hex);b.setAttribute('aria-checked',String(draft.appearance[key]===hex));b.onclick=()=>{change(d=>{d.appearance[key]=hex;});renderFields();};group.append(b);}
  // Any colour at all: a free picker beside the named swatches.
  if(s.custom){const pick=el('input',{type:'color',value:draft.appearance[key],title:'Any colour',ariaLabel:s.label+': any colour',className:'cc-swatch cc-swatch-any'});pick.oninput=()=>change(d=>{d.appearance[key]=pick.value.toLowerCase();});pick.onchange=()=>renderFields();group.append(pick);}
  const named=s.named[draft.appearance[key]];
  return el('div',{className:'cc-field'},el('span',{className:'cc-label'},s.label,el('output',{value:named||'Custom'})),group);
 }
 function section(title,...kids){return el('section',{className:'cc-section'},el('h4',{textContent:title}),...kids);}
 // Male or Female: sets the body to that starting shape and leaves face, skin, hair colour and clothes as they are.
 function bodyCards(){
  const grid=el('div',{className:'cc-presets',role:'group',ariaLabel:'Body'}),now=draft.appearance.sex>=.5?'Male':'Female';
  for(const [name,p] of Object.entries(R.PRESETS)){const b=el('button',{type:'button',className:'cc-preset',ariaPressed:String(name===now),textContent:name});
   b.onclick=()=>{change(d=>{const base=R.defaults(schema);for(const k of Object.keys({...R.PRESETS.Male,...R.PRESETS.Female}))d.appearance[k]=base[k];Object.assign(d.appearance,p);});renderFields();status(name+' body. Every setting stays editable.');};grid.append(b);}
  return grid;
 }
 // Any colour on the rainbow: dragging holds the skin at that colour; "Keep changing" goes back to the full rainbow.
 // Between rainbow looks nothing is rebuilt (the colour is handed straight to the character on screen).
 function hueSlider(){
  const a=()=>draft.appearance,input=el('input',{type:'range',id:'cc-hue',min:0,max:100,step:1,value:Math.round((a().skinHue||0)*100)}),label=el('span',{className:'cc-label'});
  const cycle=el('button',{type:'button',className:'cc-small',textContent:'Keep changing'});
  const name=()=>{label.textContent=a().skin==='colour'?'Rainbow colour':a().skin==='rainbow'?'Rainbow colour: changing, drag to pick one':'Rainbow colour: drag to pick one';cycle.hidden=a().skin==='rainbow';};name();
  const set=(skin,hue,record)=>{const live=model?.look&&R.skinLook(a());
   if(live){if(hue!==null)draft.appearance.skinHue=hue;draft.appearance.skin=skin;model.look.hue=skin==='colour'?draft.appearance.skinHue:null;storeDraft();if(record)remember();click();}
   else change(d=>{if(hue!==null)d.appearance.skinHue=hue;d.appearance.skin=skin;},{record});
   name();dialog.querySelector('.cc-tone .cc-label').textContent='Skin tone'+(skin==='rainbow'?': rainbow until you touch this':'');};
  input.oninput=()=>set('colour',Number(input.value)/100,false);input.onchange=()=>remember();
  input.addEventListener('click',()=>{if(a().skin!=='colour')set('colour',Number(input.value)/100,true);});
  cycle.onclick=()=>set('rainbow',null,true);
  const f=el('div',{className:'cc-field cc-tone cc-hue'},el('label',{htmlFor:'cc-hue'},label),input,cycle);f.addEventListener('cc-sync',name);
  f.style.setProperty('--tones','linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)');return f;
 }
 function toneSlider(){
  const input=el('input',{type:'range',id:'cc-tone',min:0,max:100,step:1,value:Math.round(R.toneOf(draft.appearance)*100)});
  input.oninput=()=>change(d=>{R.setTone(d.appearance,Number(input.value)/100);},{record:false,quick:true});input.onchange=()=>{remember();rebuild();};
  // Rainbow skin lasts until this slider is touched; a tap that leaves it where it is counts too.
  const label=el('span',{className:'cc-label'}),name=()=>{label.textContent=draft.appearance.skin==='rainbow'?'Skin tone: rainbow until you touch this':'Skin tone';};name();
  input.addEventListener('input',name);input.addEventListener('click',()=>{if(draft.appearance.skin!=='rainbow')return;change(d=>{R.setTone(d.appearance,Number(input.value)/100);});name();});
  input.addEventListener('input',()=>dialog.querySelector('.cc-hue')?.dispatchEvent(new Event('cc-sync')));
  const f=el('label',{className:'cc-field cc-tone',htmlFor:'cc-tone'},label,input);f.style.setProperty('--tones','linear-gradient(90deg,'+R.TONE_SHOW.join(',')+')');return f;
 }
 function renderFields(){
  if(!schema||!draft)return;const box=$('cc-fields');box.replaceChildren();
  $('cc-tab-title').textContent=TABS.find(t=>t[0]===tab)[1];$('cc-advanced').checked=advanced;$('cc-advanced').parentElement.hidden=tab==='wardrobe'||tab==='identity';
  const nums=Object.entries(schema.numbers).filter(([,s])=>s.tab===tab&&(advanced||s.simple)),chs=Object.entries(schema.choices).filter(([,s])=>s.tab===tab),cols=Object.entries(schema.colors).filter(([,s])=>s.tab===tab);
  if(tab==='identity'){
   const name=el('input',{id:'cc-name',maxLength:40,value:draft.name||'',autocomplete:'off',placeholder:'Optional'});name.oninput=()=>{draft.name=name.value;storeDraft();};name.onchange=()=>remember();
   box.append(section('Name',el('label',{className:'cc-field',htmlFor:'cc-name'},el('span',{className:'cc-label',textContent:'Character name'}),name)),section('Body',bodyCards()));
   if(legacy)box.append(section('Your classic character',el('p',{className:'cc-note',textContent:'Your saved character uses the classic look. It stays exactly as it is in Eden until you save a new character here. Height and body proportions were carried over; the face, hair and clothes start fresh because the classic look has no matching settings.'}),el('button',{type:'button',className:'cc-small',textContent:'Keep my classic character and close',onclick:()=>{draft=null;dialog.close();}})));
   box.append(section('Skin and age',toneSlider(),hueSlider(),...Object.entries(schema.numbers).filter(([,s])=>s.tab==='identity'&&s.to[0][0]!=='ancestry').map(([k,s])=>slider(k,s))));
   const vis=el('select',{id:'cc-vis'},el('option',{value:'public',textContent:'Everyone in Eden sees this character'}),el('option',{value:'private',textContent:'Only I see it (others see a ghost)'}));vis.value=draft.visibility||'public';vis.onchange=()=>{draft.visibility=vis.value;storeDraft();};
   box.append(section('Visibility',el('label',{className:'cc-field',htmlFor:'cc-vis'},el('span',{className:'cc-label',textContent:'Public avatar'}),vis)));
  }else if(tab==='wardrobe')renderWardrobe(box);
  else{
   if(tab==='face'){const regions=[...new Set(nums.map(([,s])=>s.region||''))];for(const r of regions)box.append(section(r?r[0].toUpperCase()+r.slice(1):'Shape',...nums.filter(([,s])=>(s.region||'')===r).map(([k,s])=>slider(k,s))));}
   else if(nums.length)box.append(section(tab==='body'?'Body':'Settings',...nums.map(([k,s])=>slider(k,s))));
   if(chs.length)box.append(section(tab==='details'?'Hair, skin and eyes':'Choices',...chs.map(([k,s])=>choice(k,s))));
   if(cols.length)box.append(section('Colours',...cols.map(([k,s])=>colors(k,s))));
   if(!advanced&&Object.values(schema.numbers).some(s=>s.tab===tab&&!s.simple))box.append(el('p',{className:'cc-note',textContent:'More detailed controls are under Advanced.'}));
  }
  window.lucide?.createIcons();
 }
 // ---------------------------------------------------------------- wardrobe
 function equipped(slot){return draft.outfit.items.find(i=>i.slot===slot);}
 function setItem(slot,config){change(d=>{d.outfit.items=d.outfit.items.filter(i=>i.slot!==slot);if(config)d.outfit.items.push({slot,config});});renderFields();}
 function renderWardrobe(box){
  const entries=W.entries();if(!entries.length){box.append(el('p',{className:'cc-note',textContent:'Loading the store wardrobe…'}));W.load().then(renderFields).catch(e=>status(e.message,'error'));return;}
  const cats=[...new Set(entries.map(e=>e.slot))];wardCat??=cats[0];
  const chips=el('div',{className:'cc-chips',role:'tablist',ariaLabel:'Wardrobe'});
  for(const c of cats){const b=el('button',{type:'button',role:'tab',textContent:W.CATEGORY[c]});b.setAttribute('aria-selected',String(c===wardCat));b.onclick=()=>{wardCat=c;renderFields();};chips.append(b);}
  box.append(chips);
  const cur=equipped(wardCat);
  if(cur){const e=W.entryFor(cur.config);if(e)box.append(itemConfig(e,cur));}
  const grid=el('div',{className:'cc-cards'});
  for(const e of entries.filter(x=>x.slot===wardCat)){
   const on=cur&&W.entryFor(cur.config)?.id===e.id;
   const card=el('button',{type:'button',className:'cc-card'+(on?' is-on':'')+(e.wearable?'':' is-photo'),title:e.name},el('img',{src:e.poster||'',alt:'',loading:'lazy'}),el('span',{className:'cc-card-name',textContent:e.name}),el('span',{className:'cc-card-tag',textContent:e.wearable?'Try on':'Photo only'}));
   card.setAttribute('aria-pressed',String(!!on));
   card.onclick=()=>{if(!e.wearable){status(e.name+': on-character preview is not ready yet; the product photo is shown. '+(e.note||''));showPhoto(e);return;}try{setItem(wardCat,W.defaultConfig(e,{}));}catch(err){status(err.message,'error');}};
   grid.append(card);
  }
  box.append(grid);
  box.append(section('Base layer (not sold in the store)',choice('baseBottom',schema.choices.baseBottom),colors('baseBottomColor',schema.colors.baseBottomColor),choice('baseShoes',schema.choices.baseShoes)));
  const outfits=savedOutfits();
  if(outfits.length){box.append(section('Saved outfits',...outfits.map((o,i)=>el('div',{className:'cc-outfit'},el('button',{type:'button',textContent:o.name,onclick:()=>{const items=o.outfit.items.map(it=>({...it,n:W.normalize(it.config)})).filter(it=>it.n.ok).map(it=>({slot:it.slot,config:it.n.config}));change(d=>{d.outfit={items};});renderFields();if(items.length<o.outfit.items.length)status('Some pieces of that outfit are no longer in the store and were left out.');}}),el('button',{type:'button',className:'cc-small',textContent:'Delete',ariaLabel:'Delete outfit '+o.name,onclick:()=>{const l=savedOutfits();l.splice(i,1);try{localStorage.setItem(outfitKey(),JSON.stringify(l));}catch{}renderFields();}})))));}
 }
 function showPhoto(e){const d=$('cc-fields'),old=d.querySelector('.cc-photo');old?.remove();d.prepend(el('figure',{className:'cc-photo'},el('img',{src:e.poster,alt:e.name}),el('figcaption',{textContent:e.name+' · product photo. On-character preview is still being prepared for this piece.'}),el('a',{href:e.eden,target:'_blank',rel:'noopener',textContent:'View product'})));}
 function itemConfig(e,item){
  const c=item.config,box=el('div',{className:'cc-item'});
  box.append(el('div',{className:'cc-item-head'},el('strong',{textContent:e.name}),el('span',{className:'cc-small-text',textContent:e.cut||e.family||''})));
  if(c.product==='garment'){
   const color=el('div',{className:'cc-swatches',role:'radiogroup',ariaLabel:'Garment color'});
   for(const [v,name,hex] of [['black','Black','#151619'],['white','White','#eeeae0']]){const b=el('button',{type:'button',role:'radio',className:'cc-swatch',title:name,ariaLabel:name});b.style.setProperty('--c',hex);b.setAttribute('aria-checked',String(c.color===v));b.onclick=()=>update({color:v});color.append(b);}
   // Any colour: the store's custom colour, named by the picked hex. Dragging recolours the character without redrawing
   // this panel (that would close the picker); letting go records it.
   const hexNow=c.color==='custom'&&/^#[0-9a-f]{6}$/i.test(c.customColor||'')?c.customColor:c.color==='white'?'#eeeae0':'#151619';
   const any=el('input',{type:'color',value:hexNow,title:'Any colour',ariaLabel:'Garment: any colour',className:'cc-swatch cc-swatch-any'});any.setAttribute('aria-checked',String(c.color==='custom'));
   const recolour=record=>{const n=W.normalize({...c,color:'custom',customColor:any.value.toLowerCase()});if(!n.ok){status(n.errors.join(' '),'error');return;}
    change(d=>{d.outfit.items=d.outfit.items.filter(i=>i.slot!==item.slot);d.outfit.items.push({slot:item.slot,config:n.config});},{record});if(record)renderFields();};
   any.oninput=()=>recolour(false);any.onchange=()=>recolour(true);color.append(any);
   const size=el('div',{className:'cc-sizes',role:'radiogroup',ariaLabel:'Size'});for(const s of W.sizes(c)){const b=el('button',{type:'button',role:'radio',textContent:s});b.setAttribute('aria-checked',String(c.size===s));b.onclick=()=>update({size:s});size.append(b);}
   const art=el('select',{ariaLabel:'Artwork'},el('option',{value:'product-design',textContent:'This design'}),el('option',{value:'artists-choice',textContent:'Studio surprise (not previewed)'}));art.value=c.artwork;art.onchange=()=>update({artwork:art.value});
   const ev=W.sizeEvidence(c);
   box.append(el('div',{className:'cc-field'},el('span',{className:'cc-label',textContent:'Color'}),color),el('div',{className:'cc-field'},el('span',{className:'cc-label',textContent:'Size'}),size),el('p',{className:'cc-note',textContent:ev.text},...(ev.guide?.href?[' ',el('a',{href:ev.guide.href,target:'_blank',rel:'noopener',textContent:ev.guide.label})]:[])),el('label',{className:'cc-field'},el('span',{className:'cc-label',textContent:'Artwork'}),art));
  }else if(c.options?.color&&['headband','skully'].includes(e.family)){const color=el('div',{className:'cc-swatches'});for(const [v,hex] of [['black','#151619'],['white','#eeeae0']]){const b=el('button',{type:'button',className:'cc-swatch',title:v,ariaLabel:v});b.style.setProperty('--c',hex);b.setAttribute('aria-checked',String(c.options.color===v));b.onclick=()=>update({options:{...c.options,color:v}});color.append(b);}box.append(color);}
  const price=W.price(c);
  box.append(el('div',{className:'cc-item-actions'},el('span',{className:'cc-price',textContent:price?W.format(price.totalCents):''}),el('a',{href:e.eden,target:'_blank',rel:'noopener',className:'cc-small',textContent:'View product'}),el('button',{type:'button',className:'cc-small',textContent:'Take off',onclick:()=>setItem(item.slot,null)})));
  function update(patch){const n=W.normalize({...c,...patch});if(!n.ok){status(n.errors.join(' '),'error');return;}setItem(item.slot,n.config);}
  return box;
 }
 function savedOutfits(){try{const l=JSON.parse(localStorage.getItem(outfitKey())||'[]');return Array.isArray(l)?l.slice(0,8):[];}catch{return [];}}
 // ---------------------------------------------------------------- randomize, reset
 function randomize(){
  const locks=new Set([...dialog.querySelectorAll('[data-lock]:checked')].map(i=>i.dataset.lock)),a={...draft.appearance},rnd=(lo,hi)=>lo+Math.random()*(hi-lo);
  for(const [k,s] of Object.entries(schema.numbers)){const t=s.tab==='identity'?'body':s.tab;if(locks.has(t))continue;if(s.to[0][0]==='ancestry')continue;if(s.tab==='identity'&&k==='ageYears'){a[k]=Math.round(rnd(19,60));continue;}
   const span=s.min<0?.6:1;a[k]=Number((s.min<0?rnd(-span,span):rnd(s.min,s.max)).toFixed(2));}
  if(!locks.has('details'))for(const [k,s] of Object.entries(schema.choices))if(s.tab==='details'){const o=Object.keys(s.options);a[k]=o[Math.floor(Math.random()*o.length)];}
  if(!locks.has('details'))for(const [k,s] of Object.entries(schema.colors))if(s.tab==='details'){const o=Object.keys(s.named);a[k]=o[Math.floor(Math.random()*o.length)];}
  if(!locks.has('body'))R.setTone(a,Math.random());
  change(d=>{d.appearance=a;if(!locks.has('outfit')){const top=W.entries().filter(e=>e.wearable&&e.slot==='top');d.outfit={items:top.length?[{slot:'top',config:W.defaultConfig(top[Math.floor(Math.random()*top.length)],{})}]:[]};}});renderFields();
 }
 function resetTab(){const base=R.defaults(schema);change(d=>{if(tab==='wardrobe')d.outfit={items:[]};else for(const group of ['numbers','choices','colors'])for(const [k,s] of Object.entries(schema[group]))if(s.tab===tab)d.appearance[k]=base[k];});renderFields();}
 // ---------------------------------------------------------------- saving
 async function record(){
  status('Finishing your character…');
  const result=await session.whenReady();
  const out={...draft,generator:{...schema.generator},rig:schema.rig,metrics:{heightCm:Math.round(result.entry.height*1000)/10},savedAt:new Date().toISOString()};
  out.appearance=R.validate(schema,out.appearance);
  return out;
 }
 async function saveCharacter(close){
  if(busy)return;busy=true;$('character-error').textContent='';for(const b of dialog.querySelectorAll('.cc-actions button'))b.disabled=true;
  try{
   const rec=await record();
   // Without an account (or on the public preview) the character is kept on this device and worn locally in Eden.
   try{localStorage.setItem('eden-character-worn-v2-'+draftOwner(),JSON.stringify({at:Date.now(),appearance:rec}));}catch{}
   try{localStorage.removeItem(draftKey());}catch{}
   if(preview){status(close?'Worn into Eden on this device. Accounts are not enabled on this preview, so others do not see it.':'Saved on this device.');saved=rec;if(close)setTimeout(()=>dialog.close(),600);return;}
   await save(rec);saved=rec;legacy=null;try{localStorage.removeItem(draftKey());}catch{}
   status('Saved.');if(close)dialog.close();
  }catch(e){$('character-error').textContent=e.message;status('');}
  finally{busy=false;for(const b of dialog.querySelectorAll('.cc-actions button'))b.disabled=false;}
 }
 // ---------------------------------------------------------------- controls
 dialog.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{const v=b.dataset.view;if(v==='left')angle-=Math.PI/4;if(v==='right')angle+=Math.PI/4;if(v==='front')angle=0;if(v==='back')angle=Math.PI;if(v==='in')zoom=Math.min(3.2,zoom*1.2);if(v==='out')zoom=Math.max(.6,zoom/1.2);if(v==='reset'){angle=0;zoom=1;}click(440);});
 dialog.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{pose=b.dataset.pose;for(const x of dialog.querySelectorAll('[data-pose]'))x.setAttribute('aria-checked',String(x===b));if(pose!=='arms'&&model)for(const bone of model.skeleton.bones)bone.quaternion.identity();});
 dialog.querySelectorAll('[data-light]').forEach(b=>b.onclick=()=>setLight(b.dataset.light));
 $('cc-advanced').onchange=e=>{advanced=e.target.checked;renderFields();};
 $('cc-reset-tab').onclick=resetTab;
 $('cc-reset-all').onclick=()=>{if(!confirm('Reset every setting and go back to the plain tee?'))return;change(d=>{d.appearance=fresh();d.outfit=starter();});renderFields();};
 $('cc-undo').onclick=()=>{if(history.length<2)return;future.push(history.pop());restoreSnap(history[history.length-1]);updateHistoryButtons();};
 $('cc-redo').onclick=()=>{if(!future.length)return;const s=future.pop();history.push(s);restoreSnap(s);updateHistoryButtons();};
 $('cc-random').onclick=randomize;
 $('cc-mirror').onclick=()=>{mirror=true;dialog.classList.add('is-mirror');$('cc-mirror-exit').hidden=false;$('cc-mirror-exit').focus();};
 $('cc-mirror-exit').onclick=()=>{mirror=false;dialog.classList.remove('is-mirror');$('cc-mirror-exit').hidden=true;$('cc-mirror').focus();};
 $('cc-sound').onclick=()=>{sound=!sound;$('cc-sound').setAttribute('aria-pressed',String(sound));$('cc-sound').innerHTML=`<i data-lucide="${sound?'volume-2':'volume-x'}"></i>`;window.lucide?.createIcons();try{localStorage.setItem('btr-creator-sound',sound?'on':'off');}catch{}click();};
 $('cc-save-outfit').onclick=()=>{const name=(prompt('Name this outfit','Outfit '+(savedOutfits().length+1))||'').trim().slice(0,30);if(!name)return;const l=savedOutfits().filter(o=>o.name!==name);l.unshift({name,outfit:structuredClone(draft.outfit)});try{localStorage.setItem(outfitKey(),JSON.stringify(l.slice(0,8)));status('Outfit saved: '+name);}catch{status('This browser cannot save outfits.','error');}if(tab==='wardrobe')renderFields();};
 $('cc-save').onclick=()=>saveCharacter(false);$('character-save').onclick=()=>saveCharacter(true);
 $('cc-close').onclick=()=>close();
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(mirror)$('cc-mirror-exit').click();else close();});
 // Creator input never reaches gameplay: keys stop at the dialog.
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){if(e.target.matches('input[type=text],input:not([type]),textarea'))return;e.preventDefault();(e.shiftKey?$('cc-redo'):$('cc-undo')).click();}});
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 function close(){if(busy)return;dialog.close();}
 dialog.addEventListener('close',()=>{opened++;cancelAnimationFrame(frame);session?.dispose();session=null;if(model){scene.remove(model.root);model.skeleton.dispose();model.release();model=null;}renderer?.renderLists.dispose();A.trim(1);stopMoving();});
// The character the creator opens with: the saved one (or the one last worn into Eden on this device), a classic
 // character converted into a draft, or a new one; an unsaved draft newer than the saved character wins.
 function firstDraft(character){
  if(!character){try{const w=JSON.parse(localStorage.getItem('eden-character-worn-v2-'+draftOwner())||'null');if(w?.appearance?.version===2)character=w.appearance;}catch{}}
  const legacy=character&&character.version!==2?character:null;let draft;
  if(character?.version===2){const n=structuredClone(character);n.appearance=R.validate(schema,n.appearance);draft=n;}
  else{draft=defaults();if(legacy){const e=legacy,a=draft.appearance;
    // Only fields with a real equivalent are carried over: stature and proportions. No face is invented.
    a.sex=(e.hips||1)-(e.shoulders||1)>.05?0:1;a.height=Math.max(0,Math.min(1,((e.height||175)-150)/50));a.weight=Math.max(0,Math.min(1,((e.weight||72)-48)/80));a.muscle=Math.max(0,Math.min(1,e.build??.35));
    a.shoulders=Math.max(-1,Math.min(1,((e.shoulders||1)-1)/.2));a.waist=Math.max(-1,Math.min(1,((e.waist||1)-1)/.2));a.hips=Math.max(-1,Math.min(1,((e.hips||1)-1)/.2));a.legLength=Math.max(-1,Math.min(1,((e.legLength||1)-1)/.06));draft.legacy=e;}
   }
  const restored=restoreDraft(character?.savedAt?Date.parse(character.savedAt):0);if(restored&&!legacy)draft=restored;
  return {draft,legacy,restored:restored&&!legacy?restored:null};
 }
 // Build the character the creator would open with before it is opened (the bytes wait unread until then), so it
 // appears at once. Called when the player reaches for the button, and once the page is idle on a desktop.
 let warming=null;
 function warm(character){
  if(dialog.open||warming)return warming;
  warming=(async()=>{try{[schema]=await Promise.all([A.loadSchema(),W.load().catch(()=>{}),A.starters?.()]);const d=firstDraft(character).draft;await A.prefetch({appearance:d.appearance,outfit:d.outfit});}catch{}finally{warming=null;}})();
  return warming;
 }
 return {warm,async open(character){
  if(dialog.open)return;const epoch=++opened;dialog.showModal();asked=null;stopMoving();ready=false;history=[];future=[];tab='identity';advanced=false;mirror=false;dialog.classList.remove('is-mirror');
  status('Opening the dressing chamber…');$('character-error').textContent='';
  try{
   [schema]=await Promise.all([A.loadSchema(),W.load().catch(()=>{}),A.starters?.()]);if(epoch!==opened)return;
   let restored;({draft,legacy,restored}=firstDraft(character));
   initScene();
   session=A.createSession(T,{onModel:swapModel,onState:s=>{if(s.state==='building')status(s.label?s.label+'…':'Building your character…');else if(s.state==='ready'){status(ready?'':'Ready.');if(!ready){const d=structuredClone({appearance:draft.appearance,outfit:draft.outfit});setTimeout(()=>{if(dialog.open)A.wake?.(d);},1200);}ready=true;renderFieldsIfHeight();}else if(s.state==='error'){status('This change could not be built: '+s.error.message+' ','error');const retry=el('button',{type:'button',className:'cc-small',textContent:'Retry',onclick:()=>rebuild()});$('cc-status').append(retry);}}});
   renderTabs();renderFields();remember();rebuild();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
   $('character-title').textContent=legacy?'Convert your character':character?'Edit your character':'Create your character';
   $('character-save').textContent=wearLabel?wearLabel:preview?'Wear into Eden (this device)':'Wear into Eden';
   if(restored&&!legacy)status('Restored your unsaved draft.');
   window.lucide?.createIcons();
  }catch(e){status('');$('character-error').textContent=e.message;}
 }};
 function renderFieldsIfHeight(){const out=dialog.querySelector('#cc-n-height')?.parentElement?.querySelector('output');if(out&&lastEntry)out.value=Math.round(lastEntry.height*100)+' cm';}
};
