'use strict';
window.createGardenMultiplayer=function({T,scene,camera,getPose,enter,lookAt,requestDraw,stopMoving,inExpedition=()=>false,hidden=null}){
 const $=id=>document.getElementById(id),avatars=new Map();
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const hosted=!!window.showroomDeployment?.socialApi,preview=window.showroomDeployment?.mode==='preview'&&!hosted;
 const apiBase=window.showroomDeployment?.socialApi||'/api/social/',connectionId=crypto.randomUUID();
 let user=null,selfId=null,timer=0,running=false,failures=0,generation=0,register=true,lastId=0,unread=0,firstSnapshot=true,people=[],messages=[],muted=new Set(),selected=null,pendingChat=null,spawned=false;
 let characterAuth=null;
 let nightSuspended=false;
 // Live mode (local Eden server): one WebSocket carries snapshots in and poses out instead of 400 ms polling.
 const liveUrl=window.showroomDeployment?.realtime;let socket=null,socketEpoch=-1,liveRetry=0,liveTimer=0,lastPoseSent='';const liveListeners=new Set();
 function closeLive(){clearTimeout(liveTimer);if(socket){const old=socket;socket=null;old.onclose=null;old.close();}}
 function connectLive(){
  if(socket||document.hidden||preview)return;
  const epoch=generation,ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+liveUrl+'?connectionId='+connectionId);
  socket=ws;socketEpoch=epoch;
  ws.onopen=()=>{liveRetry=0;failures=0;$('social-error').textContent='';if(window.GardenCharacterMotion)GardenCharacterMotion.serverDecides=true;};
  ws.onmessage=event=>{if(epoch!==generation||socket!==ws)return;let data;try{data=JSON.parse(event.data);}catch{return;}if(data.t==='snapshot')snapshot(data);else for(const listener of liveListeners)listener(data);};
  ws.onclose=()=>{if(socket!==ws)return;if(window.GardenCharacterMotion)GardenCharacterMotion.serverDecides=false;socket=null;failures++;setConnected(false,'Reconnecting...');if(failures>3)clearAvatars();if(!document.hidden)liveTimer=setTimeout(poll,Math.min(10000,500*2**liveRetry++));};
 }
 if(liveUrl)setInterval(()=>{if(socket?.readyState!==1||socketEpoch!==generation)return;const pose=getPose();if(!pose)return;const key=pose.x.toFixed(2)+','+pose.z.toFixed(2)+','+pose.yaw.toFixed(2)+','+(pose.zone||'')+','+(pose.weapon||'')+','+(pose.blocking?1:0)+','+(pose.pitch??0).toFixed(2)+','+(pose.y??0).toFixed(2)+','+(pose.air??0)+','+(pose.crouch??0)+','+(pose.move||'')+','+(pose.look??0);if(key===lastPoseSent)return;lastPoseSent=key;socket.send(JSON.stringify({t:'pose',...pose,ts:Math.round(performance.now())}));},66);
 const icons=()=>window.lucide?.createIcons();
 async function api(action,data){
  if(preview)throw new Error('Accounts and shared rooms are not enabled on this public preview.');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),['register','login'].includes(action)?60000:10000);
  try{
   const response=await fetch(apiBase+action,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify({...data,connectionId}),signal:controller.signal});
   const result=await response.json();if(!response.ok){const error=new Error(result.error||'The garden could not connect.');error.status=response.status;throw error;}return result;
  }catch(error){if(error.name==='AbortError'||error instanceof TypeError)throw new Error('Connection lost. Reconnecting...');throw error;}
  finally{clearTimeout(timeout);}
 }
 function iconButton(name,label,click){const b=document.createElement('button');b.className='icon-button';b.type='button';b.title=label;b.setAttribute('aria-label',label);const i=document.createElement('i');i.dataset.lucide=name;b.append(i);b.onclick=click;return b;}
 const editor=window.createCharacterEditor({T,stopMoving,preview,draftOwner:()=>user?.id||'guest',save:async character=>{
  if(preview)throw new Error('Character saving is not enabled on this public preview. Your draft is still here.');
  if(!user)await new Promise((resolve,reject)=>{characterAuth={resolve,reject};$('social-auth-error').textContent='';$('social-auth').showModal();stopMoving();});
  const result=await api('character',{character});setUser(result.user);showPanel();
 }});
 const canInteract=()=>!!user?.character;
 function gate(){if(preview){editor.open(null);return;}if(!user){$('social-auth').showModal();stopMoving();}else editor.open(user.character);}
 function accountUI(){
  const active=canInteract();$('social-account-name').textContent=user?user.name+(active?'':' / Ghost'):'Guest / Ghost';
  $('social-message').disabled=!active;$('social-send').disabled=!active;$('social-wave').disabled=!active;$('social-gate').hidden=active;
  $('social-gate').textContent=user?'Create your character':'Create an account';$('social-logout').hidden=!user;
  $('character-launch-label').textContent=active?'Edit character':user?'Create character':'Become a character';
  if(preview){$('social-gate').disabled=true;$('social-gate').textContent='Accounts unavailable in preview';$('social-wave').disabled=true;}
  $('social-delete').hidden=!hosted||!user;
 }
 const labelProbe=new T.Vector3();
 function destroyAvatar(a){GardenCharacter.dispose(a);}
 function clearAvatars(){for(const a of avatars.values())destroyAvatar(a);avatars.clear();requestDraw();}
 function avatar(person){
  const model=GardenCharacter.create(T,person.character,person.ghost),root=model.root;root.name='Visitor: '+person.name;root.userData.visitorId=person.id;
  const label=document.createElement('canvas');label.width=512;label.height=96;const ctx=label.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,512,96);ctx.fillStyle='#22372d';ctx.font='500 30px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(person.name,256,48,470);
  const labelMap=new T.CanvasTexture(label);labelMap.colorSpace=T.SRGBColorSpace;
  const name=new T.Sprite(new T.SpriteMaterial({map:labelMap,depthTest:true,toneMapped:false}));name.scale.set(1.1/root.scale.x,.21/root.scale.y,1);name.position.y=(model.height+.2)/root.scale.y;root.add(name);
  root.position.set(person.x,.02,person.z);root.rotation.y=person.yaw;scene.add(root);
  return {...model,label:name,labelRest:name.position.clone(),signature:JSON.stringify([person.ghost,person.character,person.name]),target:new T.Vector3(person.x,.02,person.z),yaw:person.yaw,wave:0,moving:0};
 }
 function setConnected(live,label){$('social-dot').classList.toggle('live',live&&!preview);$('social-status').textContent=preview?'Public preview / shared room offline':label;$('social-launch-label').textContent=preview?'Public preview':(canInteract()?'':'Ghost / ')+(live?people.length+' in the garden':failures?'Reconnecting':'Connecting');}
 function renderPeople(){
  $('social-people').replaceChildren(...people.map(p=>{
   const li=document.createElement('li');li.classList.toggle('selected',selected===p.id);li.dataset.userId=p.id;
   const dot=document.createElement('span');dot.className='person-swatch';dot.style.background=p.color;
   const name=document.createElement('span');name.className='person-name';name.textContent=p.name+(p.id===selfId?' (you)':'');name.classList.toggle('muted',muted.has(p.id));li.append(dot,name);
   if(p.id!==selfId){li.append(iconButton('scan-eye','Look at '+p.name,()=>{const latest=people.find(person=>person.id===p.id);if(latest)lookAt(latest);selected=p.id;renderPeople();}));if(!p.ghost)li.append(iconButton(muted.has(p.id)?'volume-2':'volume-x',(muted.has(p.id)?'Unmute ':'Mute ')+p.name,()=>{muted.has(p.id)?muted.delete(p.id):muted.add(p.id);try{localStorage.setItem('eden-muted-'+(user?.id||'guest'),JSON.stringify([...muted]));}catch{}renderPeople();renderMessages();}));}return li;
  }));$('social-people-tab').textContent='Visitors ('+people.length+')';icons();
 }
 function renderMessages(){
  const log=$('social-messages'),atBottom=log.scrollHeight-log.scrollTop-log.clientHeight<55;
  log.replaceChildren(...messages.filter(m=>!muted.has(m.userId)).map(m=>{
   const li=document.createElement('li');li.classList.toggle('own',m.userId===user?.id);li.dataset.messageId=m.id;
   const who=document.createElement('strong'),time=document.createElement('time'),text=document.createElement('p');who.textContent=m.name;time.textContent=new Date(m.time*1000).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});text.textContent=m.text;if(m.kind==='wave')text.className='wave-message';li.append(who,time,text);return li;
  }));if(atBottom)log.scrollTop=log.scrollHeight;$('social-empty').hidden=messages.some(m=>!muted.has(m.userId))||$('social-messages').hidden;
  if(typeof renderFeed==='function')renderFeed();
 }
 // ---------- On-screen chat: the latest messages over the game, and a quick box (Enter) to answer without the panel ----------
 // Same messages, mutes, limits and send path as the panel. Messages that arrive while you play show for a few seconds;
 // the history you join into stays quiet. With the box open the feed shows recent history and scrolls.
 const FEED_SHOWN=6,FEED_FADE=10000,overlay=document.createElement('div');overlay.className='chat-overlay';overlay.id='chat-overlay';
 overlay.innerHTML='<ol class="chat-feed" aria-live="polite" aria-label="Garden chat"></ol><form class="chat-quick" hidden><input class="chat-quick-input" maxlength="280" autocomplete="off" enterkeyhint="send" aria-label="Chat message" placeholder="Say something. Enter to send, Esc to close"><p class="chat-quick-note" hidden></p></form><button type="button" class="chat-touch" aria-label="Open chat"><i data-lucide="message-circle"></i></button>';
 document.body.append(overlay);
 const feed=overlay.querySelector('.chat-feed'),quick=overlay.querySelector('.chat-quick'),quickInput=quick.querySelector('input'),quickNote=quick.querySelector('.chat-quick-note'),arrived=new Map();
 let feedTimer=0;
 function renderFeed(){
  const open=!quick.hidden,now=Date.now(),list=messages.filter(m=>!muted.has(m.userId)),age=m=>now-(arrived.get(m.id)??-1e12);
  const shown=open?list.slice(-40):$('social-panel').hidden?list.filter(m=>age(m)<FEED_FADE).slice(-FEED_SHOWN):[];
  feed.replaceChildren(...shown.map(m=>{const li=document.createElement('li');li.classList.toggle('own',m.userId===user?.id);li.classList.toggle('wave',m.kind==='wave');li.classList.toggle('fading',!open&&age(m)>FEED_FADE-1500);
   const who=document.createElement('strong'),text=document.createElement('span');who.textContent=m.name;text.textContent=m.text;li.append(who,text);return li;}));
  if(open)feed.scrollTop=feed.scrollHeight;overlay.classList.toggle('has-feed',shown.length>0);
  clearTimeout(feedTimer);if(!open&&shown.length)feedTimer=setTimeout(renderFeed,500);
 }
 function chatNote(text,action=null){quickNote.textContent=text;quickNote.hidden=!text;quickNote.onclick=action;quickNote.classList.toggle('action',!!action);}
 function openChat(){
  if(inExpedition()||window.btrSolo)return false;
  if(!quick.hidden){if(!quickInput.disabled)quickInput.focus({preventScroll:true});return true;}
  quick.hidden=false;overlay.classList.add('open');stopMoving();document.exitPointerLock?.();quickInput.placeholder=matchMedia('(pointer:coarse)').matches?'Say something…':'Say something. Enter to send, Esc to close';
  if(preview){quickInput.disabled=true;chatNote('Chat needs the shared garden server. This public preview has no rooms.');}
  else if(!canInteract()){quickInput.disabled=true;chatNote(user?'Ghosts can read but not talk: create your character to chat.':'Sign in and create a character to chat.',()=>{closeChat();gate();});}
  else{quickInput.disabled=false;chatNote('');}
  renderFeed();if(!quickInput.disabled)quickInput.focus({preventScroll:true});return true;
 }
 function closeChat(){if(quick.hidden)return;quick.hidden=true;overlay.classList.remove('open');quickInput.blur();chatNote('');renderFeed();}
 quick.onsubmit=event=>event.preventDefault();
 quickInput.addEventListener('keydown',async event=>{event.stopPropagation();if(event.isComposing)return;
  if(event.key==='Escape'){event.preventDefault();closeChat();}
  else if(event.key==='Enter'){event.preventDefault();if(!quickInput.value.trim()){closeChat();return;}chatNote('');if(await send('chat',quickInput))closeChat();}});
 // A box that cannot take text (preview, ghost) still closes from the keyboard.
 window.addEventListener('keydown',event=>{if(quick.hidden||!quickInput.disabled||!['Escape','Enter'].includes(event.key))return;event.preventDefault();event.stopPropagation();closeChat();},true);
 overlay.querySelector('.chat-touch').onclick=()=>quick.hidden?openChat():closeChat();
 // Network smoothing (visitor-smoothing.js): visitors are drawn a little in the past, between real samples.
 function remember(a,p){if(!window.createVisitorSmoothing)return;(a.smoothing??=window.createVisitorSmoothing()).add(performance.now()/1000,p.x,p.z,p.yaw,+p.ts||+p.at||0);}
 const smoothPose={x:0,z:0,yaw:0};
 function snapshot(data){
  selfId=data.selfId;user=data.user;accountUI();
  const signature=JSON.stringify(data.people.map(p=>[p.id,p.name,p.color]));const previous=JSON.stringify(people.map(p=>[p.id,p.name,p.color]));people=data.people;if(signature!==previous)renderPeople();
  const ids=new Set();const zone=getPose()?.zone||'garden';for(const p of people){if(p.id===selfId||(p.zone||'garden')!==zone)continue;ids.add(p.id);let a=avatars.get(p.id);const signature=JSON.stringify([p.ghost,p.character,p.name]);if(a&&a.signature!==signature){destroyAvatar(a);a=null;}if(!a){a=avatar(p);avatars.set(p.id,a);}a.target.set(p.x,.02,p.z);a.yaw=p.yaw;a.wave=p.wave;a.body=p.body||null;remember(a,p);}
  for(const [id,a] of avatars)if(!ids.has(id)){destroyAvatar(a);avatars.delete(id);}
  const nextId=data.messages.at(-1)?.id||0;if(JSON.stringify(data.messages)!==JSON.stringify(messages)||firstSnapshot){if(!firstSnapshot){const now=Date.now();for(const m of data.messages)if(m.id>lastId&&!arrived.has(m.id))arrived.set(m.id,now);for(const id of arrived.keys())if(!data.messages.some(m=>m.id===id))arrived.delete(id);}if(!firstSnapshot&&$('social-panel').hidden)unread+=data.messages.filter(m=>m.id>lastId&&m.userId!==selfId&&!muted.has(m.userId)).length;messages=data.messages;lastId=nextId;firstSnapshot=false;renderMessages();}
  $('social-unread').hidden=!unread;$('social-unread').textContent=String(unread);setConnected(true,'Live room / '+people.length+' online');requestDraw();
 }
 async function poll(){
  if(preview||document.hidden)return;
  if(inExpedition()){if(!nightSuspended){nightSuspended=true;closeLive();leave();clearAvatars();}timer=setTimeout(poll,500);return;}nightSuspended=false;
  if(liveUrl){if(!socket||socketEpoch!==generation){closeLive();connectLive();}clearTimeout(timer);timer=setTimeout(poll,1000);return;}
  if(running)return;const epoch=generation;running=true;
  try{const pose=getPose();if(!pose){timer=setTimeout(poll,500);return;}const data=await api('sync',{pose:document.hidden?null:pose});if(epoch!==generation)return;if(failures)$('social-error').textContent='';snapshot(data);failures=0;}
  catch(error){if(epoch!==generation)return;failures++;setConnected(false,'Reconnecting...');if(failures>3)clearAvatars();if(error.status===401){setUser(null);$('social-error').textContent='Your session ended. Sign in again.';return;}$('social-error').textContent=error.message;}
  finally{running=false;clearTimeout(timer);if(!document.hidden)timer=setTimeout(poll,failures?Math.min(15000,1000*2**failures):hosted?900:400);}
 }
 function setUser(value){
  window.GardenPlayerCharacter=value?.character||null;generation++;clearTimeout(timer);closeLive();user=value;failures=0;people=[];messages=[];lastId=0;firstSnapshot=true;unread=0;pendingChat=null;$('social-message').value='';clearAvatars();muted=new Set();
  try{muted=new Set(JSON.parse(localStorage.getItem('eden-muted-'+(user?.id||'guest'))||'[]'));}catch{}
  if(!spawned){spawned=true;enter();}timer=setTimeout(poll,50);$('social-move').hidden=false;setConnected(false,'Connecting...');
  accountUI();renderMessages();renderPeople();$('social-unread').hidden=true;
 }
 function showPanel(tab='chat'){$('social-panel').hidden=false;unread=0;$('social-unread').hidden=true;switchTab(tab);closeChat();renderFeed();}
 function switchTab(tab){const chat=tab==='chat';$('social-messages').hidden=!chat;$('social-people').hidden=chat;$('social-chat-form').hidden=!chat;$('social-chat-tab').setAttribute('aria-selected',String(chat));$('social-people-tab').setAttribute('aria-selected',String(!chat));$('social-empty').hidden=!chat||messages.some(m=>!muted.has(m.userId));if(chat)$('social-messages').scrollTop=$('social-messages').scrollHeight;}
 $('social-launcher').onclick=()=>{if(!$('social-panel').hidden){$('social-panel').hidden=true;renderFeed();}else showPanel();};
 $('character-launcher').onclick=()=>editor.open(user?.character);
 // Build the character ahead: as soon as the player reaches for the button, and on a desktop once the page has
 // settled (the builder runs in its own thread; nothing is read into the page until the creator opens).
 {const warm=()=>editor.warm?.(user?.character);for(const e of ['pointerenter','pointerdown','focus'])$('character-launcher').addEventListener(e,warm,{passive:true});
  const later=()=>setTimeout(()=>(window.requestIdleCallback||setTimeout)(warm,{timeout:8000}),6000);
  if(!matchMedia('(pointer:coarse)').matches){if(document.readyState==='complete')later();else addEventListener('load',later,{once:true});}}$('social-gate').onclick=gate;$('social-edit').onclick=gate;
 $('social-close').onclick=()=>{$('social-panel').hidden=true;$('social-launcher').focus();renderFeed();};
 $('social-chat-tab').onclick=()=>switchTab('chat');$('social-people-tab').onclick=()=>switchTab('people');
 $('social-auth-close').onclick=()=>$('social-auth').close();
 let recovering=false;
 function authMode(){
  $('social-auth-title').textContent=recovering?'Recover account':register?'Create an account':'Welcome back';
  $('social-auth-submit').textContent=recovering?'Reset password':register?'Create account':'Sign in';
  $('social-auth-switch').textContent=register||recovering?'Already have an account? Sign in':'Create a showroom account';
  $('social-password').autocomplete=register||recovering?'new-password':'current-password';
  $('social-recovery-field').hidden=!recovering;$('social-recovery-code').required=recovering;$('social-auth-error').textContent='';
 }
 $('social-auth-switch').onclick=()=>{register=recovering?false:!register;recovering=false;authMode();};
 $('social-recover').hidden=!hosted;$('social-recover').onclick=()=>{recovering=true;authMode();};
 const recovery=window.createGardenAccountTools({api,stopMoving,onDelete:()=>setUser(null)});
 $('social-delete').onclick=()=>recovery.remove();
 $('social-auth-form').onsubmit=async event=>{event.preventDefault();$('social-auth-submit').disabled=true;$('social-auth-error').textContent='';try{const result=await api(recovering?'recover':register?'register':'login',{name:$('social-name').value.trim(),password:$('social-password').value,recoveryCode:$('social-recovery-code').value});$('social-password').value='';$('social-recovery-code').value='';const waiting=characterAuth;characterAuth=null;setUser(result.user);$('social-auth').close();if(result.recoveryCode)await recovery.showCode(result.user.name,result.recoveryCode);recovering=false;authMode();if(waiting)waiting.resolve();else if(!result.user.character)editor.open(null);else showPanel();}catch(error){$('social-auth-error').textContent=error.message;}finally{$('social-auth-submit').disabled=false;}};
 $('social-logout').onclick=async()=>{try{await api('logout',{});setUser(null);}catch(error){$('social-error').textContent=error.message;}};
 // input: the panel's box or the quick box. Returns whether the message was posted.
 async function send(kind,input=$('social-message')){if(!canInteract()){gate();return false;}const text=input.value.trim();if(kind==='chat'&&!text)return false;const quickBox=input===quickInput,button=quickBox?quickInput:$(kind==='chat'?'social-send':'social-wave');button.disabled=true;$('social-error').textContent='';const payload=kind==='chat'&&pendingChat?.text===text?pendingChat:{text,nonce:crypto.randomUUID()};if(kind==='chat')pendingChat=payload;try{await api(kind,payload);if(kind==='chat'){pendingChat=null;if(input.value.trim()===text)input.value='';}clearTimeout(timer);await poll();return true;}catch(error){$('social-error').textContent=error.message;if(quickBox)chatNote(error.message);return false;}finally{button.disabled=false;if(quickBox&&!quick.hidden)quickInput.focus({preventScroll:true});}}
 // Brawling: the server decides who each punch hits and when it knocks them down; play what it says.
 window.addEventListener('eden-punch-thrown',()=>{if(socket?.readyState===1&&canInteract())socket.send(JSON.stringify({t:'punch'}));});
 liveListeners.add(data=>{if(data.t!=='brawl'||!window.GardenCharacterMotion)return;let moved=false;
  for(const e of data.events){if(e.type!=='punch'||!e.target)continue;const dir={x:e.dir[0],z:e.dir[1]};
   if(e.target===selfId)window.dispatchEvent(new CustomEvent('eden-punched',{detail:{direction:dir,knockdown:e.knockdown,by:e.attacker}}));
   else if(e.attacker!==selfId||e.knockdown){GardenCharacterMotion.applyHit(e.target,dir,{knockdown:e.knockdown});moved=true;}}
  if(moved)requestDraw();});
 $('social-chat-form').onsubmit=event=>{event.preventDefault();send('chat');};$('social-wave').onclick=()=>send('wave');
 $('social-message').onkeydown=event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!$('social-send').disabled)send('chat');}};
 $('social-panel').addEventListener('focusin',stopMoving);$('social-auth').addEventListener('close',()=>{stopMoving();if(characterAuth){const waiting=characterAuth;characterAuth=null;waiting.reject(new Error('Your changes are still here. Sign in when you are ready to save and enter.'));}});
 function leave(){if(!preview)navigator.sendBeacon(apiBase+'leave',new Blob([JSON.stringify({connectionId})],{type:'application/json'}));}
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(document.hidden){generation++;closeLive();leave();setConnected(false,'Away from the garden');}else poll();});
 window.addEventListener('pagehide',leave);
 function fitKeyboard(){const viewport=window.visualViewport;if(!viewport)return;const panel=$('social-panel'),covered=innerHeight-viewport.height-viewport.offsetTop;panel.style.bottom=covered>100?covered+12+'px':'';panel.style.height=covered>100?Math.max(220,Math.min(430,viewport.height-32))+'px':'';}
 window.visualViewport?.addEventListener('resize',fitKeyboard);
 if(preview){setUser(null);clearTimeout(timer);}else api('me').then(result=>setUser(result.user)).catch(()=>{setUser(null);setConnected(false,'Server unavailable');});icons();
 return {
  update(time,dt){const away=inExpedition();if(overlay.hidden!==away){overlay.hidden=away;if(away)closeChat();}let active=false;for(const a of avatars.values()){
   a.root.visible=!inExpedition()&&!hidden?.(a.root.position);const distance=a.root.position.distanceTo(a.target);active=active||(a.ghost&&!reducedMotion)||distance>.005||Date.now()/1000-a.wave<3;
   const smooth=!!window.GardenCharacterMotion?.natural?.net&&a.motion&&!(a.ghost&&reducedMotion);
   let drawn=smooth&&!!a.smoothing?.draw(performance.now()/1000,smoothPose);
   // Standing still (no new samples to interpolate): ease to the last reported spot, and still show what the body does.
   if(smooth&&!drawn){const k=1-Math.exp(-10*dt);smoothPose.x=a.root.position.x+(a.target.x-a.root.position.x)*k;smoothPose.z=a.root.position.z+(a.target.z-a.root.position.z)*k;smoothPose.yaw=a.yaw;drawn=true;}
   if(drawn){
    // Drawn on the ground under them, at their interpolated spot; the gait reads their real speed from the motion.
    // What their body is doing (server relays it from their game): off the ground in a jump, crouched, in a parkour move,
    // looking up or down. The move's clock runs here from the moment it changed.
    const B=a.body,M=window.GardenCharacterMotion;a.air=(a.air||0)+((B?.air||0)-(a.air||0))*(1-Math.exp(-16*dt));
    if((B?.move||'')!==(a.moveKind||'')){a.moveKind=B?.move||'';a.moveT=0;}else a.moveT=(a.moveT||0)+dt;
    const loops=['hang','wallrun','bar','pipe','rope','scramble','wallclimb','dive'].includes(a.moveKind),tr=a.moveKind&&a.moveKind!=='dive'&&(loops||a.moveT<(B.moveFor||.8)+.1)?{kind:a.moveKind,time:a.moveT,duration:loops?0:B.moveFor||.8,side:B.side||0}:null;
    const gy=(a.root.position.y||0)-(a.airShown||0),g=M.ground?.(smoothPose.x,smoothPose.z,gy+.6);a.airShown=tr&&!['roll','slide','dash','vault'].includes(tr.kind)?a.air:Math.max(0,a.air);a.root.position.set(smoothPose.x,(Number.isFinite(g)?g+.02:.02)+a.airShown,smoothPose.z);
    a.motion.airborne?.(a.air>.15&&!tr);a.motion.crouch?.(B?.crouch?1:0);
    if(B&&Math.abs(B.look)>.05){const h=1.6*(a.root.scale.y||1),y=a.root.rotation.y,c=Math.cos(B.look);a.motion.lookAt?.((a.lookPoint??=new T.Vector3()).set(a.root.position.x+Math.sin(y)*c*6,a.root.position.y+h+Math.sin(B.look)*6,a.root.position.z+Math.cos(y)*c*6));}else a.motion.lookAt?.(null);
    if(M.traverseBody&&a.byName){a.trav??={handRise:0,handsOn:false};a.travModel??={root:a.root,motion:a.motion,byName:a.byName,skeleton:{bones:[],boneInverses:[]}};a.trav=M.traverseBody(T,a.travModel,{hands:null,handRise:a.trav.handRise,handsOn:a.trav.handsOn,pose:{traversal:tr,dive:a.moveKind==='dive'?Math.min(1,a.moveT*4):0,slide:0},dt});}
    a.root.rotation.y+=Math.atan2(Math.sin(smoothPose.yaw-a.root.rotation.y),Math.cos(smoothPose.yaw-a.root.rotation.y))*(1-Math.exp(-14*dt));
    active=active||!!a.smoothing?.recent(performance.now()/1000)||a.air>.02||!!a.moveKind||!!a.body?.crouch;
    a.motion.update(dt,{wave:Date.now()/1000-a.wave<3});
   }else{
   // A ghost has no skeleton to pose, but it still leaves the ground when its player jumps.
   a.air=(a.air||0)+((a.body?.air||0)-(a.air||0))*(1-Math.exp(-16*dt));active=active||a.air>.02;
   a.root.position.y-=a.airShown||0;a.root.position.lerp(a.target,1-Math.exp(-10*dt));a.airShown=a.air;a.root.position.y+=a.airShown;a.root.rotation.y+=Math.atan2(Math.sin(a.yaw-a.root.rotation.y),Math.cos(a.yaw-a.root.rotation.y))*(1-Math.exp(-10*dt));
   a.moving=T.MathUtils.lerp(a.moving,distance>.02?1:0,.18);const stride=Math.sin(time*9)*.35*a.moving;
   a.animate(a.ghost&&reducedMotion?0:time,stride,Date.now()/1000-a.wave<3);}
   // Knocked down: the name tag follows the head to the ground and back up instead of floating where they stood.
   const down=a.motion?.downAmount()||0;
   if(down>0&&a.byName?.head){const head=a.byName.head.getWorldPosition(labelProbe);head.y+=.32;a.root.worldToLocal(head);a.label.position.lerpVectors(a.labelRest,head,Math.min(1,down*1.5));}
   else if(a.label&&!a.label.position.equals(a.labelRest))a.label.position.copy(a.labelRest);
  }return active;},
  // Arena hooks: live messaging, the room roster and visitor avatars.
  send(message){if(socket?.readyState!==1)return false;socket.send(JSON.stringify(message));return true;},
  onLive(listener){liveListeners.add(listener);return()=>liveListeners.delete(listener);},
  people:()=>people,selfId:()=>selfId,avatar:id=>avatars.get(id),
  openChat,closeChat,chatOpen:()=>!quick.hidden,
  canFight:()=>!!(liveUrl&&user?.character),live:()=>socket?.readyState===1,openAccount:gate,
  pick(raycaster,maxDistance=Infinity){const hit=raycaster.intersectObjects([...avatars.values()].map(a=>a.root),true)[0];if(!hit||hit.distance>maxDistance)return false;let n=hit.object;while(n&&!n.userData.visitorId)n=n.parent;if(n){if(!canInteract()){gate();return true;}selected=n.userData.visitorId;showPanel('people');renderPeople();return true;}return false;},
  inspect:()=>({userId:user?.id,selfId,ghost:!canInteract(),character:user?.character,people:people.map(p=>({...p})),avatars:[...avatars.keys()],connected:!preview&&!document.hidden&&!failures&&!firstSnapshot})
 };
};
