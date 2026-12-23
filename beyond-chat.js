'use strict';
// Beyond Eden chat: one channel for everyone on the Beyond Eden page (server/eden-server.mjs 'beyond' and 'beyond-chat'),
// kept apart from the garden chat. T (the remappable Chat binding) opens it; Enter sends, Escape closes.
// Closed, new messages show for a few seconds bottom left (#beyond-feed). The Game tab also lists the expedition's own
// event lines (expedition.js calls beyondChat.game). Text is always set as text, never as HTML.
(function(){
 const $=id=>document.getElementById(id),panel=$('night-chat'),log=$('night-chat-log'),input=$('night-chat-input'),feed=$('beyond-feed');
 if(!panel||!log||!input)return;
 const api=window.showroomDeployment?.socialApi||null,connectionId=(crypto.randomUUID?.()||String(Math.random()).slice(2)).slice(0,32);
 const FEED_SHOWN=5,FEED_FADE=9000,MAX_LINES=120;
 const lines=[];let lastId=0,user=null,online=0,filter='all',pollTimer=0,busy=false,first=true,lineId=0;
 const isOpen=()=>!panel.hidden;
 const canTalk=()=>!!api&&!!user?.character;
 function line(kind,name,text,own=false){lines.push({key:++lineId,kind,name,text,own,at:Date.now(),fresh:!first});if(lines.length>MAX_LINES)lines.shift();}
 function row(m,fading){
  const li=document.createElement('li');li.className='rs-line rs-'+m.kind+(m.own?' rs-own':'')+(fading?' fading':'');
  if(m.name){const who=document.createElement('strong');who.textContent=m.name+':';li.append(who,' ');}
  const text=document.createElement('span');text.textContent=m.text;li.append(text);return li;
 }
 function render(){
  const shown=lines.filter(m=>filter==='all'||(filter==='game'?m.kind==='game':m.kind==='public'));
  const atBottom=log.scrollHeight-log.scrollTop-log.clientHeight<40;
  log.replaceChildren(...shown.map(m=>row(m,false)));if(atBottom||isOpen())log.scrollTop=log.scrollHeight;
  $('night-chat-online').textContent=api?online+' here':'';
  $('night-chat-name').textContent=(user?.name||'You')+':';
  renderFeed();
 }
 let feedTimer=0;
 function renderFeed(){
  if(!feed)return;clearTimeout(feedTimer);
  const now=Date.now(),recent=isOpen()?[]:lines.filter(m=>m.fresh&&now-m.at<FEED_FADE).slice(-FEED_SHOWN);
  feed.replaceChildren(...recent.map(m=>row(m,now-m.at>FEED_FADE-1500)));
  if(recent.length)feedTimer=setTimeout(renderFeed,500);
 }
 function note(text,action=null){const el=$('night-chat-note');el.textContent=text||'';el.hidden=!text;el.onclick=action;el.classList.toggle('action',!!action);}
 function gate(){
  input.disabled=!canTalk();$('night-chat-send').disabled=!canTalk();
  if(!api)note(window.btrSolo?'You are playing solo. Messages from the game appear here.':'The Nu Apple chat needs the shared game server. This public preview has none.');
  else if(!user)note('Sign in and create your character in Eden to talk. You can still read.',()=>location.assign('/showroom'));
  else if(!user.character)note('Create your character in Eden to talk. You can still read.',()=>location.assign('/showroom'));
  else note('');
 }
 async function post(action,body){const r=await fetch(api+action,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'The chat is unavailable.');return data;}
 async function poll(){
  clearTimeout(pollTimer);if(!api)return;
  if(!document.hidden){try{const data=await post('beyond',{after:lastId,connectionId});const hadUser=!!user?.character;user=data.user||null;online=data.online||0;
   let added=false;for(const m of data.messages||[]){if(m.id<=lastId)continue;lastId=m.id;line('public',m.name,m.text,m.userId===user?.id);added=true;}
   if(added&&!isOpen()&&!first)$('night-chat-open')?.classList.add('unread');
   first=false;if(isOpen()&&hadUser!==!!user?.character)gate();render();}catch{}}
  pollTimer=setTimeout(poll,isOpen()?1500:4000);
 }
 async function send(){
  const text=input.value.trim();if(!text){close();return;}if(busy||!canTalk())return;busy=true;$('night-chat-send').disabled=true;
  try{await post('beyond-chat',{text,nonce:crypto.randomUUID?.()||String(Date.now())});if(input.value.trim()===text)input.value='';note('');poll();}
  catch(error){note(error.message);}
  finally{busy=false;$('night-chat-send').disabled=!canTalk();}
 }
 function open(){
  if(isOpen()){if(!input.disabled)input.focus({preventScroll:true});return;}
  panel.hidden=false;document.body.classList.add('beyond-chat-open');$('night-chat-open')?.classList.remove('unread');
  document.exitPointerLock?.();input.placeholder=matchMedia('(pointer:coarse)').matches?'Say something…':'Enter sends · Esc closes';gate();render();log.scrollTop=log.scrollHeight;
  if(!input.disabled)input.focus({preventScroll:true});poll();
 }
 function close(){if(!isOpen())return;panel.hidden=true;document.body.classList.remove('beyond-chat-open');input.blur();renderFeed();}
 function toggle(){isOpen()?close():open();}
 $('night-chat-form').addEventListener('submit',event=>{event.preventDefault();send();});
 input.addEventListener('keydown',event=>{event.stopPropagation();if(event.isComposing)return;if(event.key==='Escape'){event.preventDefault();close();}else if(event.key==='Enter'){event.preventDefault();send();}});
 // A box that cannot take text (preview, guest) still closes from the keyboard.
 window.addEventListener('keydown',event=>{if(!isOpen()||document.activeElement===input||!['Escape','Enter'].includes(event.key))return;event.preventDefault();event.stopPropagation();close();},true);
 $('night-chat-close').onclick=close;
 for(const tab of panel.querySelectorAll('[data-filter]'))tab.onclick=()=>{filter=tab.dataset.filter;for(const t of panel.querySelectorAll('[data-filter]'))t.setAttribute('aria-pressed',String(t===tab));render();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
 window.beyondChat={open,close,toggle,isOpen,
  // Expedition event lines ("You take the page.") go to the Game tab, like a game's own messages.
  game(text){if(!text)return;const last=lines.findLast?.(m=>m.kind==='game');if(last?.text===text)return;line('game','',String(text).slice(0,200));lines[lines.length-1].fresh=false;render();},
  inspect:()=>({api,user:user&&{name:user.name,character:!!user.character},online,lines:lines.length,open:isOpen(),filter})};
 render();poll();
})();
