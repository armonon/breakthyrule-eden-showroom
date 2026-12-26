'use strict';
// Eden's desktop menus in one place. Before this, desktop showed three bars at once (the site header, a floating
// Garment Lab / Library / Shop pill, and the footer's places + Play + Shop Photos) plus two loose Chat / Character
// buttons. Now the floating pill is the one Eden bar: PLAY, GARMENT LAB, SHOP, your character, chat, and MENU,
// which opens a panel holding everything else (places, games, reading, residents, sound, settings, controls).
// The footer keeps only the places. Phones keep their own layout (eden-mobile.js), which hides this bar.
// Every entry clicks the original button, so app.js, multiplayer.js and play-menu.js keep owning what they do.
(()=>{
 const $=id=>document.getElementById(id);
 const ICON={
  play:'<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>'
 };
 const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
 // Free World and COWNinja are their own pages; Free World is shared when this page is served by the game host.
 const leave=path=>()=>{location.href=path+location.search;};
 const GROUPS=[
  ['Play',[
   // MULTIPLAYER (play-online.js): the same button in every game; Eden opens alone and goes online only from here.
   ['@multiplayer','Multiplayer',()=>window.btrMultiplayer?.note('eden')||'Play in the shared garden with everyone who\'s in',()=>window.btrMultiplayer?.go('eden')],
   ['play-launch','All games','Nu Apple, basketball, the Jester, the range, the hunt'],
   ['battle-launch','Nu Apple','The open match: pistols, bots and rooftop parkour in the night city'],
   ['@hoops','The Orchard Court','Pickup basketball in the garden, 2v2 or 3v3',()=>window.breakThyRuleShowroom?.hoops?.()?.open?.()],
   ['@dementor','Dementor Mad','You, him, one torch and eight pages in a dead city',()=>{location.href='/open-world.html?hunt=1';}],
   ['@free','Free World','Build forts and knock things down in an endless land',leave('/open-world.html')],
   ['@breakline','BREAKLINE','Four against four with bots, one life a round',leave('/breakline.html')],
   ['@cow','COWNinja','Free the cows and lead the herd out',leave('/cowninja.html')],
   ['@valley','Thy Valley','Be the god of a small valley',leave('/valley.html')]
  ]],
  ['Discover',[
   ['@discover','Discover','What Nu Apple is saying, its charts, and videos (U)',()=>window.btrDiscoverOpen?.()]
  ]],
  ['Go somewhere',[
   ['spawn','The garden','Back to the apple tree'],
   ['library-view','Library','Books under the tree'],
   ['approach','The vault','The collection up close'],
   ['wall-view','Museum','Art & The Daily Apple'],
   ['film-view','Screen','Films in the garden'],
   ['amphitheater-view','Amphitheater','Music in the garden']
  ]],
  ['Your garden',[
   ['@bag','Your bag','Your shirts, World\'s Fair pages and armour (O)',()=>window.edenBag?.open()],
   ['character-launcher','Your character','Make or change how you look'],
   ['social-launcher','Garden chat','Talk with whoever is here'],
   ['open-library','Read a book','Open the shelf under the tree'],
   ['open-residents','Meet residents','The characters who live here'],
   ['garden-effects','Garden sound','Turn the garden sounds on or off'],
   ['@settings','Settings','Graphics, look speed, aiming',()=>{$('play-launch')?.click();const s=document.querySelector('#play-menu .play-settings');if(s)s.open=true;}],
   ['controls-help','Controls & help','Every key, for what you are doing']
  ]],
  ['Shop & make',[
   ['view-product','Shop the pieces','Photos and sizes of every garment'],
   ['open-garment-lab','Garment Lab','Design your own piece ↗'],
   ['@site','Back to the website','Products, gallery, archive ↗',()=>{location.href='/';}]
  ]]
 ];

 let bar=null,menuButton=null,sheet=null;
 function build(){
  const actions=document.querySelector('.btr-world-tools .header-actions');
  if(!actions||bar)return !!bar;
  bar=actions;bar.classList.add('eden-bar');
  document.body.classList.add('eden-menus');
  menuButton=document.createElement('button');menuButton.type='button';menuButton.id='eden-menu-open';
  menuButton.className='eden-bar-menu';menuButton.title='Menu (P)';menuButton.setAttribute('aria-haspopup','dialog');menuButton.setAttribute('aria-expanded','false');
  menuButton.innerHTML=svg(ICON.menu)+'<span>MENU</span>';
  bar.append(menuButton);
  sheet=document.createElement('dialog');sheet.id='eden-menu';sheet.setAttribute('aria-labelledby','eden-menu-title');
  sheet.innerHTML='<header><div><small>BREAK THY RULE</small><h2 id="eden-menu-title">Eden</h2></div><button type="button" class="eden-menu-close" aria-label="Close menu">×</button></header><div class="eden-menu-body"></div>';
  document.body.append(sheet);
  sheet.querySelector('.eden-menu-close').onclick=()=>sheet.close();
  // Close on a click outside the panel's contents (the backdrop), not on blank space inside the full-height panel.
  sheet.addEventListener('click',e=>{if(e.target!==sheet)return;const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();});
  sheet.addEventListener('close',()=>menuButton.setAttribute('aria-expanded','false'));
  menuButton.onclick=open;
  adopt();
  return true;
 }
 // PLAY, your character and chat join the bar. They keep their ids, so every rule that hides them in a game still works.
 function adopt(){
  if(!bar)return;
  const play=$('play-launch');
  if(play&&play.parentElement!==bar){play.classList.add('eden-bar-play');play.innerHTML=svg(ICON.play)+'<span>PLAY</span>';bar.prepend(play);}
  // Their contents stay as multiplayer.js made them: it keeps updating the chat label ("3 in the garden") and dot by id.
  for(const id of ['character-launcher','social-launcher']){
   const b=$(id);if(!b||b.parentElement===bar)continue;
   b.classList.add('eden-bar-person');
   if(!b.title)b.title=id==='social-launcher'?'Garden chat':'Your character';
   bar.insertBefore(b,menuButton);
  }
 }
 function entry([id,label,note,run]){
  if(id==='@multiplayer'&&!window.btrMultiplayer)return null; // solo only (play-online.js)
  const original=id.startsWith('@')?null:$(id);
  if(!id.startsWith('@')&&(!original||original.hidden))return null;
  const b=document.createElement('button');b.type='button';b.dataset.command=id;
  b.disabled=!!original?.disabled;
  if(typeof note==='function')note=note();
  if(id==='@multiplayer'&&window.btrMultiplayer){label=window.btrMultiplayer.label();b.classList.add('eden-menu-online');}
  const t=document.createElement('strong');t.textContent=label;b.append(t);
  if(note){const s=document.createElement('small');s.textContent=note;b.append(s);}
  if(id==='garden-effects'&&original){const on=original.getAttribute('aria-pressed')==='true';t.textContent=on?'Garden sound: on':'Garden sound: off';}
  if(original?.getAttribute('aria-pressed')==='true'&&/-view$|^spawn$|^approach$/.test(id))b.classList.add('here');
  b.onclick=()=>{sheet.close();if(run)run();else original.click();};
  return b;
 }
 function open(){
  adopt();
  const body=sheet.querySelector('.eden-menu-body');body.replaceChildren();
  for(const [title,items] of GROUPS){
   const buttons=items.map(entry).filter(Boolean);if(!buttons.length)continue;
   const sec=document.createElement('section');const h=document.createElement('h3');h.textContent=title;
   const grid=document.createElement('div');grid.className='eden-menu-grid';grid.append(...buttons);
   sec.append(h,grid);body.append(sec);
  }
  if(!sheet.open)sheet.showModal();menuButton.setAttribute('aria-expanded','true');
  sheet.querySelector('.eden-menu-body button:not(:disabled)')?.focus();
 }
 // The bar is built by shared-header.js and PLAY by play-menu.js / app.js, chat and character by multiplayer.js,
 // all after load in no fixed order: keep adopting until everything has arrived.
 const start=()=>{
  build();adopt();
  const done=()=>bar&&$('play-launch')?.parentElement===bar&&$('social-launcher')?.parentElement===bar&&$('character-launcher')?.parentElement===bar;
  if(done())return;
  const mo=new MutationObserver(()=>{build();adopt();if(done())mo.disconnect();});
  mo.observe(document.body,{childList:true,subtree:true});
  setTimeout(()=>mo.disconnect(),120000);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 // While the mouse is held by the game, the bar can't be clicked: a small card says P opens the menu (play-menu.js
 // sends P here), so nobody has to find Esc first.
 const hint=document.createElement('div');hint.id='eden-menu-hint';hint.setAttribute('aria-hidden','true');hint.innerHTML='Menu <kbd>P</kbd>';hint.hidden=true;
 const sync=()=>{hint.hidden=!document.pointerLockElement||!!document.querySelector('dialog[open]');};
 document.addEventListener('pointerlockchange',sync);setInterval(()=>{if(!document.hidden)sync();},500);document.addEventListener('DOMContentLoaded',()=>document.body.append(hint),{once:true});if(document.body)document.body.append(hint);
 // DISCOVER (discover.js), fetched the first time it is opened: here, from the phone menu, or with U anywhere in Eden or Nu Apple.
 let discover=null;
 window.btrDiscoverOpen=tab=>{discover??=new Promise((yes,no)=>{const tag=document.querySelector('script[type="text/x-lazy"][src^="/discover.js"]'),s=document.createElement('script');s.src=tag?.getAttribute('src')||'/discover.js';s.onload=yes;s.onerror=()=>{discover=null;s.remove();no(Error('Discover did not load'));};document.head.append(s);
   const look=document.querySelector('link[href^="/discover.css"]');if(look)look.rel='stylesheet';});
  return discover.then(()=>window.btrDiscover.open(tab)).catch(e=>console.warn(e.message));};
 document.addEventListener('keydown',e=>{if(e.code!=='KeyU'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')||document.querySelector('dialog[open]')||document.getElementById('hoops')?.hidden===false)return;e.preventDefault();window.btrDiscoverOpen();});
 window.edenMenus={open:()=>{if(!build())return false;open();sync();return true;},close:()=>sheet?.close(),inspect:()=>({bar:!!bar,items:bar?[...bar.children].map(c=>c.id||c.textContent.trim()):[],open:!!sheet?.open})};
})();
