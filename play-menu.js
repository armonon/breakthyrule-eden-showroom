'use strict';
// PLAY: one place for every game in the garden (expeditions, the battle, the firing range, the jester, the online
// arena) instead of a launch button each in the footer, plus a controls card that opens on "?" and highlights the
// controls for whatever the visitor is doing right now.
//
// Host hooks (app.js): createPlayMenu({nav, after, stage, items:[{id,title,text,keys,run,available,note}],
//                                      context:()=>'walk'|'armed'|'range'|'battle'|'arena'|'fists'|'expedition',
//                                      onOpen, onClose})
// Settings shared by app.js and combat.js (read live, saved on this device).
window.edenSettings=(()=>{
 const DEFAULTS={touchSens:1,sens:1,adsSens:1,fov:70,invertY:false,jumpAssist:true,crowdKnock:true,shoulder:'right',aim:'hold',aimAssist:'high',bodycamAim:true,style:'none'};let v={...DEFAULTS};
 try{Object.assign(v,JSON.parse(localStorage.getItem('eden-settings')||'{}'));}catch{}
 const subs=new Set();
 return {DEFAULTS,get:k=>v[k],all:()=>({...v}),set(k,val){v[k]=val;try{localStorage.setItem('eden-settings',JSON.stringify(v));}catch{}subs.forEach(f=>f(k,val));},reset(){v={...DEFAULTS};try{localStorage.removeItem('eden-settings');}catch{}subs.forEach(f=>f());},on(f){subs.add(f);}};
})();
window.createPlayMenu=function({nav,after,stage,items,graphics=null,context=()=>'walk',onOpen=()=>{},onClose=()=>{}}){
 const button=document.createElement('button');button.id='play-launch';button.type='button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.textContent='PLAY';
 (after||nav.lastElementChild).after(button);

 const menu=document.createElement('dialog');menu.id='play-menu';menu.setAttribute('aria-labelledby','play-menu-title');
 menu.innerHTML=`<header><div><small>BREAK THY RULE</small><h2 id="play-menu-title">Play</h2></div><button type="button" class="icon-button play-close" aria-label="Close" title="Close">×</button></header>
  <div class="play-items"></div>
  <details class="play-settings"><summary>SETTINGS</summary><div class="play-settings-grid"></div></details>
  <div class="play-graphics" hidden><span>GRAPHICS</span><div class="play-graphics-options" role="group" aria-label="Graphics quality"></div><small>Lower it if things feel slow.</small></div>
  <footer><button type="button" class="play-controls">CONTROLS <kbd>?</kbd></button><span><kbd>P</kbd> opens the menu while you play. <kbd>Esc</kbd> leaves any game.</span></footer>`;
 document.body.append(menu);
 const list=menu.querySelector('.play-items');
 // The one list of games: Eden's MENU (eden-menu.js) shows the same entries, so a game added to app.js's items is in both.
 const shown=()=>items.filter(item=>!(item.online&&window.btrSolo)); // btrSolo: online play is switched off (play-online.js)
 window.edenGames=()=>shown().map(item=>({id:item.id,title:displayTitle(item.title),text:item.text,note:item.note,ok:item.available?.()??true,run:item.run}));
 // Titles are written in capitals; the menu sets them in the book face as title case.
 const small=new Set(['a','an','and','at','by','for','in','of','on','or','the','to','vs']);
 function displayTitle(title=''){
  if(title!==title.toUpperCase()||title==='BREAKLINE')return title;
  return title.toLowerCase().split(' ').map((w,i)=>i&&small.has(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
 }
 function render(){
  list.replaceChildren(...shown().map(item=>{
   const ok=item.available?.()??true,card=document.createElement('button');card.type='button';card.className='play-item';card.dataset.id=item.id;card.disabled=!ok;
   card.innerHTML=`<strong></strong><span class="play-text"></span><span class="play-keys"></span>`;
   card.querySelector('strong').textContent=displayTitle(item.title);card.querySelector('.play-text').textContent=ok?item.text:(item.note||item.text);card.querySelector('.play-keys').textContent=ok?item.keys||'':'';
   card.onclick=()=>{menu.close();item.run();};return card;
  }));
 }
 function renderGraphics(){
  if(!graphics)return;const box=menu.querySelector('.play-graphics'),row=box.querySelector('.play-graphics-options');box.hidden=false;
  row.replaceChildren(...graphics.levels.map(l=>{const b=document.createElement('button');b.type='button';b.textContent=l.label;b.setAttribute('aria-pressed',String(graphics.get()===l.id));b.onclick=()=>{graphics.set(l.id);renderGraphics();};return b;}));
 }
 // Settings: look sensitivity, aiming sensitivity, field of view, invert Y, third-person shoulder, how to aim.
 const S=window.edenSettings;
 function renderSettings(){
  const box=menu.querySelector('.play-settings-grid');box.replaceChildren();
  const row=(label,input,out)=>{const l=document.createElement('label');l.className='ps-row';const t=document.createElement('span');t.textContent=label;l.append(t,input);if(out)l.append(out);box.append(l);};
  const range=(key,label,min,max,step,fmt)=>{const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=S.get(key);const o=document.createElement('output');o.textContent=fmt(S.get(key));i.oninput=()=>{S.set(key,+i.value);o.textContent=fmt(+i.value);};row(label,i,o);};
  const choice=(key,label,opts)=>{const g=document.createElement('div');g.className='ps-choice';for(const [val,txt] of opts){const b=document.createElement('button');b.type='button';b.textContent=txt;b.setAttribute('aria-pressed',String(S.get(key)===val));b.onclick=e=>{e.preventDefault();S.set(key,val);renderSettings();};g.append(b);}row(label,g);};
  // Phones get their own look speed (touch-controls.js multiplies every touch look by it).
  const coarse=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
  if(coarse)range('touchSens','TOUCH LOOK SENSITIVITY',.4,2.5,.05,v=>v.toFixed(2)+'×');
  range('sens','LOOK SENSITIVITY',.3,2.5,.05,v=>v.toFixed(2)+'×');
  range('adsSens','AIMING SENSITIVITY',.3,2,.05,v=>v.toFixed(2)+'×');
  range('fov','FIELD OF VIEW',60,100,1,v=>v+'°');
  choice('invertY','INVERT Y',[[false,'OFF'],[true,'ON']]);
  choice('shoulder','THIRD-PERSON SHOULDER',[['right','RIGHT'],['left','LEFT']]);
  choice('aimAssist','AIM ASSIST',[['off','OFF'],['low','LOW'],['medium','MEDIUM'],['high','HIGH']]);
  choice('bodycamAim','NU APPLE: FREE AIM',[[true,'ON'],[false,'OFF']]);
  choice('jumpAssist','JUMP ASSIST',[[true,'ON'],[false,'OFF']]);
  choice('crowdKnock','SPRINTING KNOCKS PEOPLE DOWN',[[true,'ON'],[false,'OFF']]);
  // The name on the brass plate of a building you chip in for (nu-apple-chip.js); the same one the library and the Forum fill in.
  {const i=document.createElement('input');i.type='text';i.className='ps-select';i.maxLength=20;i.autocomplete='nickname';i.placeholder='a stranger';i.enterKeyHint='done';try{i.value=(localStorage.getItem('btr-name')||'').slice(0,20);}catch{}i.oninput=()=>{try{localStorage.setItem('btr-name',i.value.trim());}catch{}};i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();i.blur();}};row('NAME ON YOUR BRASS PLATES',i);}
  // Visual styles (eden-styles.js): a whole-picture look over the game.
  if(window.edenStyleList){const sel=document.createElement('select');sel.className='ps-select';const groups={};for(const st of window.edenStyleList){const k=st.group||'classic';if(!groups[k]){groups[k]=document.createElement('optgroup');groups[k].label=k==='trippy'?'TRIPPY':'LOOKS';sel.append(groups[k]);}const o=document.createElement('option');o.value=st.id;o.textContent=st.label;groups[k].append(o);}const stack=String(S.get('style')||'none').split('+'),top=stack.at(-1);sel.value=window.edenStyleList.some(s=>s.id===top)?top:'none';sel.onchange=()=>{S.set('style',sel.value);renderSettings();};row('VISUAL STYLE',sel);const pick=window.edenStyleList.find(s=>s.id===top);if(pick){const n=document.createElement('small');n.className='ps-style-note';n.textContent=(stack.length>1?'Stacked: '+stack.map(id=>window.edenStyleList.find(s=>s.id===id)?.label).filter(Boolean).join(' + ')+'. Choosing here replaces the stack. ':pick.note+' ')+(matchMedia('(pointer:coarse)').matches?'':'Press [ or ] while playing to flip through styles.');box.append(n);}if(window.edenStyleLab){const lab=document.createElement('button');lab.type='button';lab.className='ps-style-lab';lab.textContent=coarse?'OPEN STYLE LAB':'OPEN STYLE LAB (\\)';lab.onclick=()=>window.edenStyleLab.open();box.append(lab);}}
  if(window.beyondAudio){const g=document.createElement('div');g.className='ps-choice';for(const [val,txt] of [[true,'ON'],[false,'OFF']]){const b=document.createElement('button');b.type='button';b.textContent=txt;b.setAttribute('aria-pressed',String(!!window.beyondAudio.mic===val));b.onclick=e=>{e.preventDefault();window.beyondAudio.setMic(val);renderSettings();};g.append(b);}row('NU APPLE: BODY-CAM SOUND',g);}
  if(!coarse)choice('aim','AIM WITH',[['wheel','WHEEL / PINCH'],['hold','HOLD RIGHT MOUSE']]);
  const reset=document.createElement('button');reset.type='button';reset.className='ps-reset';reset.textContent='RESET';reset.onclick=()=>{S.reset();window.beyondAudio?.setMic(true);renderSettings();};box.append(reset);
  const note=document.createElement('small');note.textContent=coarse?'Touch look sensitivity sets how far a swipe turns; aim assist only steers while you fire or aim.':S.get('aim')==='hold'?'Hold right mouse to aim; B is melee.':'Wheel or pinch to aim; right mouse is melee.';box.append(note);
 }
 let openedAt=-1e9;
 function open(){render();renderGraphics();renderSettings();if(!menu.open){openedAt=performance.now();onOpen();menu.showModal();button.setAttribute('aria-expanded','true');}}
 menu.addEventListener('close',()=>{menu.classList.remove('settings-only');menu.querySelector('#play-menu-title').textContent='Play';button.setAttribute('aria-expanded','false');onClose();});
 // A tap that opened the menu (touch gear) is followed by a click at the same spot: not a tap outside to close.
 menu.addEventListener('click',event=>{if(event.target===menu&&performance.now()-openedAt>450)menu.close();});
 menu.querySelector('.play-close').onclick=()=>menu.close();
 button.onclick=open;

 // Controls card.
 const SECTIONS=[
  ['walk','Getting around',[['Click the scene','look with the mouse'],['Esc','free the cursor'],['W A S D','walk'],['Shift','sprint'],['Space','jump'],['Hold C','crouch'],['Shift + tap C','slide'],['Shift + hold C','dolphin dive'],['Wheel out / in','third / first person'],['T','emote: wave, cheer, clap, dance, nod'],['[ / ]','flip through visual styles'],['\\','style lab: try every visual style'],['V','swap shoulder (third person)'],['Jump into something low','vault over it'],['Run at a tall wall, hold W','climb it: W A S D to move, Shift faster, round the corners'],['Space on a wall','leap to the next hold; with S, kick off'],['C on a wall','let go'],['Run off a roof at a leaf cart','leap of faith'],['Space under a zip line','grab it and ride down to the next roof (Space jumps off, C lets go)'],['Timber walkways','cross between roofs on foot; your steps keep to the plank'],['C off a roof edge (walking or sliding)','catch the ledge; S climbs down, and you drop the last bit'],['Controller','left stick moves (push further to go faster), right stick looks, A jump, B crouch, RB or L3 sprint, RT fire, LT aim'],['Hold a direction landing a dive','roll'],['Click','use what is under the dot'],['E','open the hidden door (near the sign)'],['F','punch'],['Drag (touch)','look around']]],
  ['armed','Weapons',[['1 – 7 or Q','draw / swap weapon'],['Hold right mouse','aim down the sights (or the wheel, in settings)'],['Wheel out','third person'],['Shift (scoped)','hold your breath to steady the sniper'],['B','melee bash (right click, when the wheel aims)'],['Click','fire'],['R','reload'],['G','detonate C4'],['X, 0 or the same number','put it away'],['Esc','release the mouse']]],
  ['parkour','Parkour (beyond the door)',[['Run + jump at a wall','climb it, or run up it and grab the top'],['Jump beside a tall wall','wall-run; jump again to kick off'],['In the air into a ledge','grab it (hold W to climb straight up)'],['Hanging: A / D','shimmy'],['Hanging: W or Space','climb up'],['Hanging: S or C','let go'],['Hanging: Space + A / D','leap to the next ledge'],['Hanging: Space + S','kick off backwards'],['Walk off an edge holding C','catch it and hang'],['Jump across a gap','guided onto the roof or ledge'],['C just before landing','roll out of a long fall'],['Crates beside every building','the way up to the roofs']]],
  ['fists','Fist fight with the jester',[['F or click','jab, then cross'],['G','haymaker'],['Hold Q','block'],['Double-tap A / D','dodge to the side'],['Walk away','he goes back to dancing']]],
  ['battle','Open match',[['Goal','find the 8 lost pages (walk over them)'],['Moon Temple','opens at night: deliver pages for points'],['Most pages','you get pinged to everyone'],['Die at night','your soul is taken to the pyramid'],['Hidden door','walk through to play, back through to rest'],['Tab','scores'],['Shield','recharges after 4 s without damage'],['F','open chests, pick up loot'],['H','heal'],['1 – 7','your weapons'],['Double-tap A / D','dodge'],['Slide or dive into someone','tackle: they drop their weapon'],['F on a gun in the air','catch it'],['Dodge as a bot charges','it misses and falls'],['Melee a downed bot','finisher (double damage)'],['Charge through a door','smash it open'],['Wheel or pinch','zoom in; out for third person']]],
  ['arena','Online arena',[['Click','lock the mouse'],['1 / 2 or Q','sword / crossbow'],['Click','attack'],['Hold right click','block'],['Tab','scores']]],
  ['expedition','Nu Apple',[['W A S D','walk'],['E','ring temple bell / collect page'],['F','flashlight'],['G / R','fire flare / reload (2 + 1 reserve)'],['B','manual bail / recover'],['View button','first / third person']]]
 ];
 // On a phone or tablet: the buttons on the screen (touch-controls.js, parkour-touch.js), not a keyboard's keys.
 const TOUCH=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches?[
  ['walk','Getting around',[['Left stick','walk; a light push goes slowly'],['Stick past its ring','sprint'],['Drag the view','look around'],['JUMP','jump, vault, grab a ledge'],['CROUCH','hold to crouch; while sprinting, slide'],['USE','doors, chests, whatever is in front of you'],['PUNCH','throw a punch'],['VIEW','first or third person']]],
  ['combat','Weapons',[['SWAP','next weapon, then empty hands'],['FIRE','shoot; drag from it to keep aiming'],['AIM','down the sights, press again to stop'],['RELOAD','a fresh magazine'],['NADE','throw a grenade; the number is how many you have'],['HIT','strike; hold for a slam'],['BLOCK','hold to guard; just before a blow, a parry']]],
  ['parkour','Climbing',[['Sprint at a wall + JUMP','climb it, or take its top'],['Stick on a wall','climb up, down and round'],['DOWN','climb down'],['KICK OFF','push away from the wall'],['LET GO','drop from a wall, bar or ledge'],['HANG','at a roof edge: catch it and hang']]],
  ['battle','Nu Apple',[['Goal','find the eight lost pages, then take them to the Moon Temple'],['BUY','the black market'],['Bag','what you carry'],['EDEN','leave and go back to the garden']]]
 ]:null;
 const card=document.createElement('dialog');card.id='controls-card';card.setAttribute('aria-labelledby','controls-title');
 card.innerHTML=`<header><div><small>BREAK THY RULE</small><h2 id="controls-title">Controls</h2></div><button type="button" class="icon-button play-close" aria-label="Close" title="Close">×</button></header><div class="controls-grid"></div><footer><span>Press <kbd>?</kbd> any time to open this card.</span></footer>`;
 document.body.append(card);
 const grid=card.querySelector('.controls-grid');
 grid.append(...(TOUCH||SECTIONS).map(([id,title,rows])=>{const s=document.createElement('section');s.dataset.context=id;const h=document.createElement('h3');h.textContent=title;const dl=document.createElement('dl');
  for(const [k,v] of rows){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);}s.append(h,dl);return s;}));
 function refreshBindings(){if(TOUCH||!window.edenControls)return;const groups=[['walk','Getting around'],['combat','Weapons'],['expedition','Nu Apple'],['fists','Fist fight'],['battle','Open match'],['arena','Online arena'],['horror','Story interactions']];grid.replaceChildren(...groups.map(([id,title])=>{const section=document.createElement('section');section.dataset.context=id;const h=document.createElement('h3');h.textContent=title;const dl=document.createElement('dl');for(const action of window.edenControls.actions.filter(a=>a.contexts.includes(id))){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=window.edenControls.hint(action.id);dd.textContent=action.label;dl.append(dt,dd);}section.append(h,dl);return section;}));}
 const remap=document.createElement('button');remap.type='button';remap.textContent='Remap keyboard and mouse';remap.onclick=()=>{card.close();const panel=document.querySelector('.expedition-preferences'),target=document.getElementById('night-dialog');if(panel&&target){panel.open=true;const nested=panel.querySelector('details');if(nested)nested.open=true;onOpen();if(!target.open)target.showModal();panel.querySelector('summary')?.focus();}};if(TOUCH)card.querySelector('footer').remove();else card.querySelector('footer').append(remap);
 function openControls(){
  refreshBindings();const now=window.edenControls?.context()||context();for(const s of grid.children)s.classList.toggle('current',s.dataset.context===now);
  const current=grid.querySelector('.current');if(current)grid.prepend(current);
  if(menu.open)menu.close();if(!card.open){onOpen();card.showModal();}
 }
 card.addEventListener('close',onClose);card.addEventListener('click',event=>{if(event.target===card)card.close();});
 card.querySelector('.play-close').onclick=()=>card.close();
 menu.querySelector('.play-controls').onclick=openControls;
 // "?" from anywhere except text fields; the help chip on the stage does the same for touch and mouse.
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.repeat||(window.edenControls?.blockedModifiers(event)??(event.isComposing||event.ctrlKey||event.metaKey||event.altKey))||event.target.isContentEditable||['INPUT','TEXTAREA','SELECT','BUTTON','A'].includes(event.target.tagName))return;const key=window.edenControls?window.edenControls.key(event):event.key;if(key==='menu'&&!document.querySelector('dialog[open]')){event.preventDefault();if(document.pointerLockElement)document.exitPointerLock();if(!window.edenMenus?.open?.())open();return;}if(key!=='?')return;
  if(document.querySelector('dialog[open]:not(#controls-card):not(#play-menu)'))return;
  event.preventDefault();if(card.open)card.close();else{if(document.pointerLockElement)document.exitPointerLock();openControls();}
 });
 const help=document.createElement('button');help.id='controls-help';help.type='button';help.className='icon-button';help.textContent='?';help.title='Controls (?)';help.setAttribute('aria-label','Controls');help.onclick=openControls;stage.after(help);

 // One-off tip banner (first battle, first range visit...), dismissed by time or a click.
 const tip=document.createElement('div');tip.id='play-tip';tip.setAttribute('role','status');tip.hidden=true;document.body.append(tip);let tipTimer=0;
 tip.onclick=()=>{tip.hidden=true;};
 function hint(key,text,ms=7000){
  try{const seen=JSON.parse(localStorage.getItem('play-tips')||'{}');if(seen[key]>=2)return;seen[key]=(seen[key]||0)+1;localStorage.setItem('play-tips',JSON.stringify(seen));}catch{}
  tip.textContent=text;tip.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>{tip.hidden=true;},ms);
 }
 // Straight to the settings (the touch gear button): open the menu and bring the settings into view.
 function openSettings(){menu.classList.add('settings-only');menu.querySelector('.play-settings').open=true;menu.querySelector('#play-menu-title').textContent='Settings';open();}
 return {open,openSettings,openControls,hint,isOpen:()=>menu.open||card.open,button};
};
