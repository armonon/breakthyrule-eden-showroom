'use strict';
// Style Lab: a panel for trying every visual style (eden-styles.js) while the game keeps running behind it.
// Opens with \ (Backslash), from Play > Settings, or window.edenStyleLab.open(). Click a tile or use the arrow keys
// to switch at once; star favourites (kept in localStorage); TOUR steps through the shown styles on its own.
(function(){
 if(window.edenStyleLab)return;
 const FAV='eden-style-favourites-v1',TOUR_MS=[2500,4000,7000];
 let favs=new Set();try{favs=new Set(JSON.parse(localStorage.getItem(FAV)||'[]'));}catch{}
 const saveFavs=()=>{try{localStorage.setItem(FAV,JSON.stringify([...favs]));}catch{}};
 let stackMode=false,layersEl=null,root=null,grid=null,search=null,count=null,nowName=null,nowNote=null,tourBtn=null,speedBtn=null,filter='all',tour=0,speed=1,lastFocus=null,unhear=null;

 const css=`
#style-lab{position:fixed;top:12px;right:12px;bottom:12px;width:min(400px,calc(100vw - 24px));z-index:9000;display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:10px;
 background:rgba(12,11,10,.86);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(230,200,140,.28);color:#f1e8d4;font:13px/1.35 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5)}
#style-lab[hidden]{display:none}
#style-lab header{display:flex;align-items:center;gap:8px}
#style-lab h2{margin:0;flex:1;font:700 14px/1 ui-monospace,Menlo,monospace;letter-spacing:.16em}
#style-lab .sl-now{padding:10px 12px;border-radius:8px;background:rgba(255,255,255,.06)}
#style-lab .sl-now b{display:block;font:700 15px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.1em}
#style-lab .sl-now small{display:block;opacity:.75;margin-top:3px;min-height:2.6em}
#style-lab .sl-row{display:flex;gap:6px;flex-wrap:wrap}
#style-lab button{font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:inherit;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:8px 10px;cursor:pointer;min-height:32px}
#style-lab button:hover{background:rgba(255,255,255,.16)}
#style-lab button:focus-visible{outline:2px solid #e8c47a;outline-offset:1px}
#style-lab button[aria-pressed="true"]{background:#e8c47a;color:#1a140c;border-color:#e8c47a}
#style-lab input{flex:1;min-width:0;font:13px system-ui;color:inherit;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.18);border-radius:6px;padding:8px 10px}
#style-lab .sl-grid{flex:1;overflow:auto;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start;padding:2px;overscroll-behavior:contain}
#style-lab .sl-item{position:relative;display:flex}
#style-lab .sl-tile{flex:1;text-align:left;padding:9px 30px 9px 10px;min-height:44px;letter-spacing:.06em;line-height:1.2}
#style-lab .sl-tile i{display:block;font:400 10px/1.2 system-ui;letter-spacing:0;opacity:.6;margin-top:3px;text-transform:uppercase}
#style-lab .sl-tile[aria-current="true"]{background:#e8c47a;color:#1a140c;border-color:#e8c47a}
#style-lab .sl-star{position:absolute;top:4px;right:4px;width:24px;height:24px;min-height:0;padding:0;border:0;background:none;font-size:14px;opacity:.45}
#style-lab .sl-star[aria-pressed="true"]{opacity:1;color:#ffcc4d;background:none}
#style-lab .sl-tile[aria-current="true"]+.sl-star{color:#1a140c}
#style-lab .sl-tile[aria-current="true"]+.sl-star[aria-pressed="true"]{color:#7a4a00}
#style-lab .sl-stack{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#style-lab .sl-layers{display:flex;gap:4px;flex-wrap:wrap;flex:1;min-width:0}
#style-lab .sl-layers:empty::before{content:'one style at a time';opacity:.45;font-size:11px}
#style-lab .sl-chip{padding:6px 8px;min-height:28px;background:rgba(232,196,122,.18);border-color:rgba(232,196,122,.5)}
#style-lab .sl-tile[data-layer]::after{content:attr(data-layer);position:absolute;right:30px;top:6px;width:18px;height:18px;border-radius:9px;background:#e8c47a;color:#1a140c;font:700 11px/18px ui-monospace,Menlo,monospace;text-align:center}
#style-lab .sl-tile{position:relative}
#style-lab .sl-count{opacity:.6;font-size:11px}
#style-lab .sl-keys{opacity:.55;font-size:11px}
#style-lab .sl-empty{grid-column:1/-1;opacity:.6;padding:12px}
@media (max-width:640px),(pointer:coarse) and (max-height:560px){
 #style-lab{top:auto;left:8px;right:8px;bottom:8px;width:auto;height:min(62vh,580px);overflow:auto;overscroll-behavior:contain;padding-top:0}
 #style-lab .sl-keys{display:none}
 #style-lab header{position:sticky;top:0;z-index:3;margin:0 -14px;padding:10px 14px 8px;background:#14120f}
 #style-lab .sl-grid{flex:none;overflow:visible}
 #style-lab .sl-now small{min-height:0;font-size:13px}#style-lab .sl-count{font-size:13px}
 #style-lab button{min-height:44px;font-size:12px}#style-lab input{min-height:44px;font-size:16px;box-sizing:border-box}
 #style-lab .sl-stack button[data-act="flip"]{min-width:44px}
 #style-lab .sl-tile{padding-right:46px;min-height:52px}#style-lab .sl-tile i{font-size:12px}
 #style-lab .sl-star{top:0;right:0;width:44px;height:100%;font-size:18px}
 #style-lab .sl-tile[data-layer]::after{right:44px}
}
/* A phone on its side: down the right, so the picture being styled stays in view beside it. */
@media (pointer:coarse) and (max-height:560px) and (min-width:560px){
 #style-lab{top:8px;left:auto;right:max(8px,env(safe-area-inset-right));width:min(46vw,370px);height:auto}
}`;

 function build(){
  const st=document.createElement('style');st.textContent=css;document.head.append(st);
  root=document.createElement('section');root.id='style-lab';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','false');root.setAttribute('aria-labelledby','style-lab-title');
  root.innerHTML=`<header><h2 id="style-lab-title">STYLE LAB</h2><span class="sl-count" aria-live="polite"></span><button type="button" class="sl-close" aria-label="Close style lab">CLOSE</button></header>
  <div class="sl-now" aria-live="polite"><b></b><small></small></div>
  <div class="sl-row"><button type="button" data-act="prev" aria-label="Previous style">◀ PREV</button><button type="button" data-act="next" aria-label="Next style">NEXT ▶</button><button type="button" data-act="random">RANDOM</button><button type="button" data-act="none">ORIGINAL</button></div>
  <div class="sl-stack"><button type="button" data-act="stackmode" aria-pressed="false" title="Tap styles to lay them over each other, up to four">+ STACK</button><span class="sl-layers" aria-label="Layers, bottom first"></span><button type="button" data-act="flip" title="Reverse the layer order" aria-label="Reverse layer order">⇅</button><button type="button" data-act="clear">CLEAR</button></div>
  <div class="sl-row"><button type="button" data-act="tour" aria-pressed="false">TOUR</button><button type="button" data-act="speed" aria-label="Tour speed">4 S</button><input type="search" placeholder="Search styles" aria-label="Search styles"></div>
  <div class="sl-row" role="group" aria-label="Show"><button type="button" data-filter="all" aria-pressed="true">ALL</button><button type="button" data-filter="classic" aria-pressed="false">LOOKS</button><button type="button" data-filter="trippy" aria-pressed="false">TRIPPY</button><button type="button" data-filter="fav" aria-pressed="false">★ FAVOURITES</button></div>
  <div class="sl-grid" role="list"></div>
  <div class="sl-keys">Arrow keys switch · F stars · + STACK layers styles · Esc or \\ closes · [ ] work in play too</div>`;
  document.body.append(root);
  grid=root.querySelector('.sl-grid');search=root.querySelector('input');count=root.querySelector('.sl-count');nowName=root.querySelector('.sl-now b');nowNote=root.querySelector('.sl-now small');
  layersEl=root.querySelector('.sl-layers');tourBtn=root.querySelector('[data-act="tour"]');speedBtn=root.querySelector('[data-act="speed"]');
  root.querySelector('.sl-close').onclick=close;
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.filter){filter=b.dataset.filter;for(const f of root.querySelectorAll('[data-filter]'))f.setAttribute('aria-pressed',String(f===b));render();return;}
   if(b.dataset.layer){const st=stack();st.splice(+b.dataset.layer,1);window.edenStyle.setStack(st);render();return;}
   const act=b.dataset.act;if(act==='stackmode'){setStackMode(!stackMode);return;}if(act==='clear'){setTour(false);window.edenStyle.set('none');render();return;}if(act==='flip'){window.edenStyle.setStack(stack().reverse());render();return;}
   if(act==='prev')step(-1);else if(act==='next')step(1);else if(act==='random')random();else if(act==='none')pick('none');
   else if(act==='tour')setTour(!tour);else if(act==='speed'){speed=(speed+1)%TOUR_MS.length;speedBtn.textContent=TOUR_MS[speed]/1000+' S';if(tour)setTour(true);}
  });
  search.addEventListener('input',render);
  // Keys inside the panel stay in the panel (the game ignores keys aimed at buttons and inputs).
  root.addEventListener('keydown',e=>{
   if(e.key==='Escape'||((e.code==='Backslash'||e.key==='\\')&&e.target!==search)){e.preventDefault();e.stopPropagation();close();return;}
   if(e.target===search){e.stopPropagation();if(e.key==='ArrowDown'){e.preventDefault();grid.querySelector('.sl-tile')?.focus();}return;}
   const tiles=[...grid.querySelectorAll('.sl-tile')],i=tiles.indexOf(document.activeElement.closest?.('.sl-tile'));
   if(e.code==='KeyF'&&i>=0){e.preventDefault();e.stopPropagation();toggleFav(tiles[i].dataset.id);return;}
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)||i<0)return;
   e.preventDefault();e.stopPropagation();const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2}[e.key],t=tiles[Math.max(0,Math.min(tiles.length-1,i+d))];t.focus();pick(t.dataset.id);
  });
 }
 const list=()=>window.edenStyleList||[];
 function shown(){const q=search.value.trim().toLowerCase();return list().filter(s=>{
  if(filter==='classic'&&(s.group||s.id==='none'))return false;if(filter==='trippy'&&s.group!=='trippy')return false;if(filter==='fav'&&!favs.has(s.id))return false;
  return !q||s.label.toLowerCase().includes(q)||s.id.includes(q)||(s.note||'').toLowerCase().includes(q);});}
 function render(){
  if(!root)return;const cur=window.edenStyle?.get()||'none',items=shown(),focused=document.activeElement?.closest?.('.sl-tile')?.dataset.id;grid.textContent='';
  for(const s of items){
   const w=document.createElement('div');w.className='sl-item';w.setAttribute('role','listitem');const t=document.createElement('button');t.type='button';t.className='sl-tile';t.dataset.id=s.id;t.setAttribute('aria-current',String(s.id===cur));t.title=s.note||'';t.setAttribute('aria-label',s.label+(s.note?': '+s.note:''));
   t.append(s.label);const g=document.createElement('i');g.textContent=s.id==='none'?'no style':s.group||'look';t.append(g);
   const star=document.createElement('button');star.type='button';star.className='sl-star';star.textContent='★';star.setAttribute('aria-pressed',String(favs.has(s.id)));star.setAttribute('aria-label',(favs.has(s.id)?'Unstar ':'Star ')+s.label);
   star.onclick=e=>{e.stopPropagation();toggleFav(s.id);};t.onclick=()=>{setTour(false);if(stackMode)toggleLayer(s.id);else pick(s.id);};w.append(t,star);grid.append(w);
   if(s.id===focused)queueMicrotask(()=>t.focus());
  }
  if(!items.length){const e=document.createElement('div');e.className='sl-empty';e.textContent=filter==='fav'?'No favourites yet: tap ★ on a style to keep it here.':'No style matches.';grid.append(e);}
  mark();
 }
 // A style change only moves the highlight and the caption; the tiles (and keyboard focus) stay put.
 function mark(){
  if(!root)return;const cur=window.edenStyle?.get()||'none',st=stack(),all=list(),i=all.findIndex(s=>s.id===cur),s=all[i]||all[0],n=grid.querySelectorAll('.sl-tile').length,name=id=>all.find(x=>x.id===id)?.label||id;
  for(const t of grid.querySelectorAll('.sl-tile')){t.setAttribute('aria-current',String(t.dataset.id===cur));const k=st.indexOf(t.dataset.id);if(st.length>1&&k>=0)t.dataset.layer=k+1;else delete t.dataset.layer;}
  nowName.textContent=st.length>1?st.map(name).join(' + '):s?s.label:'';
  nowNote.textContent=stackMode?(st.length>=window.edenStyle.max?'Four layers is the most. Tap a layer to take it off, or tap a style to swap the top one.':'Tap styles to lay them over each other, bottom first. Arrows, NEXT and TOUR change the top layer.'):(s?.note||'');
  layersEl.textContent='';if(st.length>1||stackMode)st.forEach((id,k)=>{const c=document.createElement('button');c.type='button';c.className='sl-chip';c.dataset.layer=k;c.textContent=`${k+1} ${name(id)} ×`;c.setAttribute('aria-label',`Remove layer ${k+1}, ${name(id)}`);layersEl.append(c);});count.textContent=`${Math.max(0,i)} / ${all.length-1}`+(n<all.length?` · ${n} shown`:'');
 }
 const stack=()=>window.edenStyle?.stack()||[];
 // In stack mode switching changes only the top layer (and never doubles a lower one).
 function pick(id){const below=stackMode?stack().slice(0,-1):[];if(below.length&&id!=='none'&&!below.includes(id))window.edenStyle.setStack([...below,id]);else if(!below.length)window.edenStyle?.set(id);mark();grid.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'});}
 function step(d){const below=stackMode?stack().slice(0,-1):[],all=shown().length?shown():list(),items=below.length?all.filter(s=>s.id!=='none'&&!below.includes(s.id)):all,cur=window.edenStyle?.get()||'none';if(!items.length)return;let i=items.findIndex(s=>s.id===cur);i=(i<0?(d>0?-1:0):i)+d;pick(items[(i+items.length)%items.length].id);}
 function random(){const items=shown().filter(s=>s.id!=='none'&&s.id!==window.edenStyle?.get());if(items.length)pick(items[Math.floor(Math.random()*items.length)].id);}
 function toggleLayer(id){const st=stack();if(id==='none')return window.edenStyle.set('none');const k=st.indexOf(id);if(k>=0)st.splice(k,1);else if(st.length<window.edenStyle.max)st.push(id);else st[st.length-1]=id;window.edenStyle.setStack(st);mark();}
 function setStackMode(on){stackMode=on;root.querySelector('[data-act="stackmode"]').setAttribute('aria-pressed',String(on));mark();}
 function toggleFav(id){if(favs.has(id))favs.delete(id);else favs.add(id);saveFavs();render();}
 function setTour(on){clearInterval(tour);tour=0;if(on){tour=setInterval(()=>step(1),TOUR_MS[speed]);step(1);}tourBtn?.setAttribute('aria-pressed',String(!!on));}
 function open(){
  if(!window.edenStyle||!list().length)return;if(!root)build();
  if(document.pointerLockElement)document.exitPointerLock();
  // Close any open dialog (the play menu, when opened from Settings) so the game shows behind the panel.
  for(const d of document.querySelectorAll('dialog[open]'))try{d.close();}catch{}
  lastFocus=document.activeElement;root.hidden=false;if(stack().length>1)setStackMode(true);unhear=window.edenStyle.on(mark);render();
  (grid.querySelector('[aria-current="true"]')||grid.querySelector('.sl-tile'))?.focus();grid.querySelector('[aria-current="true"]')?.scrollIntoView({block:'center'});
 }
 function close(){if(!root||root.hidden)return;setTour(false);root.hidden=true;unhear?.();unhear=null;try{lastFocus?.focus?.();}catch{}}
 function toggle(){root&&!root.hidden?close():open();}
 addEventListener('keydown',e=>{
  if(!(e.code==='Backslash'||e.key==='\\')||e.ctrlKey||e.metaKey||e.altKey||e.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return;
  if(root&&root.contains(e.target))return;if(!root?.hidden&&root)return close();if(document.querySelector('dialog[open]'))return;e.preventDefault();open();
 });
 window.edenStyleLab={open,close,toggle,isOpen:()=>!!root&&!root.hidden,tour:setTour};
})();
