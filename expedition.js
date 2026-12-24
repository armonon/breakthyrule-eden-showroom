'use strict';
window.createExpedition=function({T,scene,camera,garden,getPose,place,stopMoving,requestDraw,returnHome,layout,onAction=()=>{},preferences=()=>null,entryUrl=null,correct=null,getCharacter=()=>window.GardenPlayerCharacter}){
 const $=id=>document.getElementById(id),dialog=$('night-dialog'),hud=$('night-hud'),avatars=new Map();
 let token=null,state=null,available=false,busy=false,seq=0,controller=null,streamTask=null,streamTime=0,poseTimer=0,poseBusy=0,sentPoses=new Map(),lastSnapshot=0,nearest=null,autoPrompt=false,spectated=null,flashOn=true,soundOn=false,audio=null,osc=null,gain=null,disposed=false,browserSolo=null,soloTimer=0;
 const guide=window.createBeyondGuide?.({T,scene,layout,host:document.getElementById('world')||document.body,fairOf:id=>garden.district.fairOf?.(id)??null});
 let sharedWorldCache=null,suspended=false,roomVersion=null;
 // Online, the live socket (server/eden-server.mjs /api/expedition/live) carries snapshots down and poses up. The
 // ndjson stream and one POST per pose stay as the fallback while the socket is down; it is retried with a backoff.
 const liveUrl=window.showroomDeployment?.expeditionRealtime,counts={corrections:0,rejected:0};let socket=null,socketLive=false,socketRetry=0,socketTimer=0;
 let generation=0,requestAbort=new AbortController();const eventAbort=new AbortController();
 const STORAGE_KEY="eden-expedition-session-v2";
 function remember(value){try{if(value)sessionStorage.setItem(STORAGE_KEY,JSON.stringify({token:value,generation:roomVersion||undefined}));else sessionStorage.removeItem(STORAGE_KEY);}catch{}}
 function savedToken(){try{const raw=sessionStorage.getItem(STORAGE_KEY);if(!raw)return null;try{const saved=JSON.parse(raw);return typeof saved.token==='string'?saved:null;}catch{return {token:raw,generation:null};}}catch{return null;}}
 let checking=!entryUrl&&window.showroomDeployment?.mode!=='preview';
 const flash=new T.SpotLight(0xe4e9d9,0,24,.43,.65,1.4);flash.target=new T.Object3D();scene.add(flash,flash.target);
 const flareLight=new T.PointLight(0xff8940,0,18,2);scene.add(flareLight);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const player=()=>state?.players.find(p=>p.id===state.selfId);
 const active=()=>!!token;
 const live=()=>!!state&&['playing','exploration','countdown','hunt'].includes(state.phase)&&player()?.status==='alive';
 const exploring=()=>live()&&state.huntStarted===false;
 const nearBell=()=>{const p=getPose();return exploring()&&!state.countdownUntil&&state.bell&&p&&Math.hypot(p.x-state.bell.x,(p.y||0)-(state.bell.y||0),p.z-state.bell.z)<2.4;};
 const connected=()=>!!token&&performance.now()-streamTime<4000;
 function errors(text){$('night-error').textContent=text;}
 async function api(data){const pose=['flare','reload','collect','ring-bell'].includes(data.action)?getPose():null;if(pose)data={...data,pose:{...pose,flash:flashOn},seq:++seq};if(browserSolo)return browserSolo.command(data);const response=await fetch('/api/expedition',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,token,generation:roomVersion||undefined}),signal:AbortSignal.any([AbortSignal.timeout(8000),requestAbort.signal])});const result=await response.json();if(!response.ok)throw new Error(result.error||'The expedition service is unavailable.');return result;}
 function open(){if(entryUrl){location.assign(entryUrl);return;}if(!available&&!checking&&window.showroomDeployment?.mode!=='preview')probeService();stopMoving();errors('');if(!dialog.open)dialog.showModal();renderLobby();}
 function renderLobby(){
  // Parties were removed (owner's call, 2026-12-04): Beyond Eden has one way in, and T opens the Beyond Eden chat.
  $('night-solo').disabled=checking||(!available&&!window.createSoloExpedition)||busy||!!token;
  $('night-service').textContent=checking?'Connecting...':(window.btrSolo?'YOU EXPLORE ALONE':(available?'ONLINE':'ALONE')+' / T OPENS THE NU APPLE CHAT');
  $('night-room').hidden=!token;$('night-entry').hidden=!!token;
  $('night-resume').hidden=!state||state.phase==='lobby';
 }
 function closeSocket(){if(socketTimer){clearTimeout(socketTimer);socketTimer=0;}socketLive=false;if(socket){const old=socket;socket=null;old.onclose=old.onmessage=old.onopen=null;try{old.close();}catch{}}}
 function openSocket(){
  if(!liveUrl||!window.WebSocket||!token||browserSolo||suspended||socket)return false;
  const ticket=token,epoch=generation;let ws;try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+liveUrl);}catch{return false;}
  socket=ws;const giveUp=setTimeout(()=>{if(socket===ws&&!socketLive)ws.close();},5000);
  ws.onopen=()=>{if(socket===ws)ws.send(JSON.stringify({t:'hello',token:ticket,generation:roomVersion||undefined}));};
  ws.onmessage=event=>{if(socket!==ws||token!==ticket||generation!==epoch)return;let data;try{data=JSON.parse(event.data);}catch{return;}if(!data||typeof data!=='object')return;
   if(data.t==='error'){$('night-connection').textContent=String(data.error||'Connection error').slice(0,120);return;}
   if(!socketLive){socketLive=true;socketRetry=0;clearTimeout(giveUp);controller?.abort();}receive(data);};
  ws.onclose=()=>{clearTimeout(giveUp);if(socket!==ws)return;socket=null;socketLive=false;if(token!==ticket||generation!==epoch||suspended||browserSolo)return;stream();clearTimeout(socketTimer);socketTimer=setTimeout(openSocket,Math.min(30000,2000*2**socketRetry++));};
  return true;
 }
 function connectLive(){if(!token||browserSolo||suspended)return;if(!socket&&!openSocket())stream();}
 function destroyAvatars(){for(const entry of avatars.values())GardenCharacter.dispose(entry);avatars.clear();}
 function receive(value){
  if(!token)return;
  if(roomVersion&&value.generation&&value.generation!==roomVersion)return;
  if(value.generation)roomVersion=value.generation;
  if(state&&value.serverTime<state.serverTime)return;
  const old=state,oldStatus=player()?.status;const {token:privateToken,...snapshot}=value;state=snapshot;streamTime=performance.now();lastSnapshot=streamTime;
  garden.district.setState(state);garden.pyramid.setPages(state.collected.length);hud.hidden=false;document.body.classList.add('in-expedition');
  $('night-count').textContent=String(state.collected.length).padStart(2,'0')+' / 08';
  $('night-event').textContent=state.message;
  if(state.message&&state.message!==old?.message)window.beyondChat?.game(state.message);
  $('night-phase').textContent=state.phase==='lobby'?'GATHERING':state.countdownUntil?'HUNT IN '+Math.max(0,Math.ceil(state.countdownUntil-state.serverTime))+'s':state.huntStarted===false?'EXPLORE / RING THE TEMPLE BELL':state.collected.length===8?'REACH THE PYRAMID':'THE LOST PAGES';
  const self=player();if(!self)return;
  const previousSelf=old?.players.find(p=>p.id===state.selfId);
  if(previousSelf&&self.flareFiredAt!=null&&self.flareFiredAt!==previousSelf.flareFiredAt)onAction('flare');
  if(self.reloadUntil&&self.reloadUntil!==previousSelf?.reloadUntil)onAction('reload');
  else if(previousSelf?.reloadUntil&&!self.reloadUntil)onAction('reload-end');
  if(old?.phase==='lobby'&&state.phase==='playing'){dialog.close();place(self.x,self.z,self.x,self.z-5,self.y||0);}
  const present=new Set();
  for(const p of state.players){if(p.id===state.selfId||p.status!=='alive')continue;present.add(p.id);let a=avatars.get(p.id);if(!a){a=GardenCharacter.create(T,p.character,!p.character);scene.add(a.root);a.root.position.set(p.x,p.y||0,p.z);avatars.set(p.id,a);}a.target=new T.Vector3(p.x,p.y||0,p.z);a.yaw=p.yaw;a.pitch=p.pitch;a.movement=p.movement||p.mode||'';
   // Drawn a little in the past between snapshots on the server's clock (visitor-smoothing.js), so a late or bunched
   // snapshot neither stalls nor snaps the other players.
   a.smooth??=window.createVisitorSmoothing?.();
   // Samples at least 50 ms apart on the server's clock: an HTTP reply a millisecond after a broadcast would make the
   // smoothing's look-ahead read a huge speed.
   if(a.smooth&&!(value.serverTime-a.sampledAt<.05)){a.sampledAt=value.serverTime;a.smooth.add(performance.now()/1000,p.x,p.z,p.yaw,(value.serverTime||0)*1000);}}
  for(const [id,a] of avatars)if(!present.has(id)){GardenCharacter.dispose(a);avatars.delete(id);}
  const ended=state.phase==='won'||state.phase==='lost',out=self.status!=='alive';
  $('night-outcome').hidden=!(ended||out);
  $('night-outcome-title').textContent=self.status==='escaped'?'You reached the ceremony':self.status==='caught'?'The Attendant found you':self.status==='lost'?'Contact lost':state.phase==='won'?'The ceremony has begun':'No one returned';
  $('night-spectate').hidden=ended||self.status==='escaped'||!state.players.some(p=>p.status==='alive'&&p.id!==state.selfId);
  if(out&&oldStatus!==self.status){stopMoving();if(self.status==='escaped')place(11.7,-117,11.7,-133);else{if(self.status==='caught'&&oldStatus==='alive')guide?.caught({self,w:state.watcher,place,sound:soundOn,solid:(x,z)=>!!browserSolo?.world.solid(x,self.y||0,z,.3)});spectate();}}
  if(ended)stopMoving();
  // Only correct a real disagreement: the server refused a pose, or holds us somewhere other than the pose we sent
  // for that sequence (a reset, an escape). Comparing with where we are now instead pulled every fast runner back by
  // however far they had moved during the round trip.
  const pose=getPose(),sent=sentPoses.get(self.seq),apart=sent?Math.hypot(sent.x-self.x,sent.z-self.z)>1.2||Math.abs(sent.y-(self.y||0))>1.2:pose&&(Math.hypot(pose.x-self.x,pose.z-self.z)>2.4||Math.abs((pose.y||0)-(self.y||0))>1.4);
  if(live()&&pose&&self.seq>=seq-7&&(self.poseRejected||apart)){counts.corrections++;if(self.poseRejected)counts.rejected++;if(correct)correct(self);else place(self.x,self.z,self.x+Math.sin(self.yaw)*5,self.z+Math.cos(self.yaw)*5,self.y||0);}
  if(dialog.open)renderLobby();
  if(JSON.stringify(old?.collected)!==JSON.stringify(state.collected))renderJournal();
  requestDraw();
 }
 async function stream(){
  if(streamTask||!token||browserSolo||suspended||socketLive)return;
  const ticket=token,epoch=generation;controller=new AbortController();const signal=controller.signal;
  streamTask=(async()=>{while(token===ticket&&generation===epoch&&!signal.aborted&&!socketLive){try{const r=await fetch('/api/expedition/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:ticket,generation:roomVersion||undefined}),signal});if(!r.ok)throw new Error('Stream unavailable');const reader=r.body.getReader(),decoder=new TextDecoder();let pending='';while(token===ticket&&generation===epoch){const chunk=await reader.read();if(chunk.done)break;pending+=decoder.decode(chunk.value,{stream:true});let end;while((end=pending.indexOf('\n'))>=0){const line=pending.slice(0,end);pending=pending.slice(end+1);if(line&&token===ticket&&generation===epoch)receive(JSON.parse(line));}}}catch(error){if(signal.aborted)break;$('night-connection').textContent='Reconnecting...';}if(token===ticket&&generation===epoch&&!signal.aborted&&!socketLive)await new Promise(resolve=>setTimeout(resolve,1200));}})();
  try{await streamTask;}finally{streamTask=null;if(token&&!browserSolo&&!suspended)stream();}
 }
 // One way in: online (the server's open room, shared with whoever else is exploring) when the expedition service
 // answers, alone in the browser when it doesn't or won't take us (no account or saved character, full, an error).
 // On the game host (deployment mode 'local') it asks even if the probe timed out, as a busy host can be slow to answer.
 async function join(){
  if(busy||token)return;const ticket=++generation;requestAbort.abort();requestAbort=new AbortController();busy=true;state=null;roomVersion=null;renderLobby();errors('');
  try{
   let data=null,alone='';
   if((available||window.showroomDeployment?.mode==='local')&&!/[?&]solo\b/.test(location.search)){try{data=await api({action:'open'});available=true;}catch(error){if(ticket!==generation)return;alone=error.message;}}
   if(!data){if(!window.createSoloExpedition)throw Error(alone||'The expedition service is unavailable.');browserSolo=window.createSoloExpedition({layout,roofs:window.edenRoofs});data=await api({action:'solo',name:window.GardenPlayerName||undefined,character:getCharacter()||undefined});if(ticket!==generation)return;if(alone)window.beyondChat?.game('Playing alone for now: '+alone);}
   if(ticket!==generation)return;
   token=data.token;roomVersion=data.generation||null;seq=0;flashOn=true;if(!browserSolo)remember(token);$('night-flash').setAttribute('aria-pressed','true');receive(data);
   // Back within the reconnect grace the server returns the membership it kept, with poses up to its seq already taken:
   // carry on from there, or every new pose would be ignored as old until the count caught up.
   seq=Math.max(seq,player()?.seq||0);
   const p=player();place(p.x,p.z,p.x,p.z-5,p.y||0);
   if(browserSolo)soloTimer=setInterval(()=>{if(browserSolo&&token)receive(browserSolo.tick());},100);else connectLive();
   if(data.phase!=='lobby')dialog.close();poseTimer=setInterval(sendPose,120);
  }catch(error){if(ticket===generation){if(!token)browserSolo=null;errors(error.message);}}
  finally{if(ticket===generation){busy=false;renderLobby();}}
 }
 async function resumeSaved(){
  const saved=savedToken();if(!saved||token||busy||!available)return;
  const ticket=++generation;token=saved.token;roomVersion=saved.generation;busy=true;state=null;
  try{const data=await api({action:'resume'});if(ticket!==generation||disposed)return;receive(data);seq=(player()?.seq||0)+1;connectLive();poseTimer=setInterval(sendPose,120);const p=player();place(p.x,p.z,p.x,p.z-5,p.y||0);}
  catch(error){if(ticket===generation&&!disposed){token=null;remember(null);errors('Previous room could not be resumed: '+error.message);}}
  finally{if(ticket===generation){busy=false;renderLobby();}}
 }
 // Up to six pose requests in flight: with one at a time, a slow connection sent a pose only once per round trip,
 // so each covered too much ground for the server's speed check and was rejected (the player was pulled back).
 function sendPose(){
  if(!token)return;
  if(socketLive&&socket?.readyState===1){const pose=getPose();if(!pose||socket.bufferedAmount>65536)return;const mine=++seq;sentPoses.set(mine,{x:pose.x,y:pose.y||0,z:pose.z});for(const k of sentPoses.keys())if(k<mine-64)sentPoses.delete(k);
   socket.send(JSON.stringify({t:'pose',seq:mine,pose:{x:pose.x,y:pose.y||0,z:pose.z,yaw:pose.yaw,pitch:pose.pitch||0,movement:pose.movement,mode:pose.mode}}));return;}
  postPose();
 }
 async function postPose(){if(!token||poseBusy>=6)return;poseBusy++;const ticket=token,epoch=generation;try{const pose=getPose();if(!pose)return;const mine=++seq;sentPoses.set(mine,{x:pose.x,y:pose.y||0,z:pose.z});for(const k of sentPoses.keys())if(k<mine-64)sentPoses.delete(k);const result=await api({action:'pose',seq:mine,pose:{...pose,flash:flashOn}});if(token===ticket&&generation===epoch)receive(result);}catch(error){if(token===ticket&&generation===epoch){$('night-connection').textContent=error.message;if(performance.now()-lastSnapshot>12000){$('night-outcome').hidden=false;$('night-outcome-title').textContent='Connection lost';stopMoving();}}}finally{if(generation===epoch)poseBusy=Math.max(0,poseBusy-1);}}
 function leave(){const oldToken=token,wasBrowserSolo=!!browserSolo;generation++;requestAbort.abort();requestAbort=new AbortController();busy=false;poseBusy=0;sentPoses.clear();remember(null);onAction('leave');token=null;closeSocket();controller?.abort();clearInterval(poseTimer);clearInterval(soloTimer);browserSolo=null;state=null;nearest=null;stopMoving();destroyAvatars();garden.district.setState(null);garden.pyramid.setPages(0);hud.hidden=true;$('night-action').hidden=true;window.beyondChat?.close();document.body.classList.remove('in-expedition');document.body.style.setProperty('--night-threat','0');flash.intensity=0;flareLight.intensity=0;if(gain)gain.gain.setTargetAtTime(0,audio.currentTime,.15);if(dialog.open)dialog.close();if($('night-journal').open)$('night-journal').close();if(oldToken&&!wasBrowserSolo)navigator.sendBeacon('/api/expedition',new Blob([JSON.stringify({action:'leave',token:oldToken})],{type:'application/json'}));autoPrompt=true;renderLobby();}
 function spectate(){const list=state?.players.filter(p=>p.status==='alive'&&p.id!==state.selfId)||[];if(!list.length)return;const index=list.findIndex(p=>p.id===spectated);spectated=list[(index+1)%list.length].id;}
 async function collect(){
  if(!live()||busy)return;
  const bell=nearBell();if(!bell&&(!nearest||exploring()))return;
  const pageId=nearest?.id;if(bell)onAction('interact');
  busy=true;const ticket=token,epoch=generation;
  try{const result=await api(bell?{action:'ring-bell'}:{action:'collect',page:nearest.id});if(token===ticket&&generation===epoch){const newlyCollected=!bell&&!state.collected.includes(pageId)&&result.collected.includes(pageId);receive(result);if(newlyCollected)onAction('pickup');}}
  catch(error){if(token===ticket&&generation===epoch)$('night-event').textContent=error.message;}finally{if(generation===epoch)busy=false;}
 }
 async function fireFlare(){
  if(!live()||exploring()||busy)return;
  busy=true;const ticket=token,epoch=generation;
  try{const result=await api({action:'flare',aimAssist:preferences()?.aimAssist===true});if(token===ticket&&generation===epoch)receive(result);}
  catch(error){if(token===ticket&&generation===epoch)$('night-event').textContent=error.message;}finally{if(generation===epoch)busy=false;}
 }
 async function roomAction(action,extra={}){if(!token||busy)return;busy=true;const ticket=token,epoch=generation;try{const result=await api({action,...extra});if(token===ticket&&generation===epoch){receive(result);if(action==='reset-exploration'){const p=player();place(p.x,p.z,p.x,p.z-5,p.y||0);}}}catch(error){if(token===ticket&&generation===epoch)$('night-event').textContent=error.message;}finally{if(generation===epoch)busy=false;renderLobby();}}
 function renderJournal(){const entries=layout.pages.filter(p=>state?.collected.includes(p.id));$('night-journal-list').replaceChildren(...entries.map(p=>{const item=document.createElement('li'),title=document.createElement('h3'),body=document.createElement('p');title.textContent=String(p.id+1).padStart(2,'0')+' / '+p.title;body.textContent=p.text;const fair=garden.district.fairOf?.(p.id),sheet=fair!=null&&window.edenBag?.page(fair);if(sheet){title.textContent=sheet.title;const b=document.createElement('button'),im=document.createElement('img');b.type='button';b.className='journal-page';b.setAttribute('aria-label','Read this page: '+sheet.title);im.src=window.edenBag.src(fair,true);im.alt='';b.append(im);b.onclick=()=>{$('night-journal').close();window.edenBag.open(fair);};item.append(b);}item.append(title,body);return item;}));$('night-journal-empty').hidden=!!entries.length;}
 function sound(){soundOn=!soundOn;$('night-sound').setAttribute('aria-pressed',String(soundOn));if(soundOn&&!audio){audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain();osc.type='sine';osc.frequency.value=48;gain.gain.value=0;osc.connect(gain).connect(audio.destination);osc.start();}audio?.resume().catch(()=>{});if(!soundOn&&gain)gain.gain.setTargetAtTime(0,audio.currentTime,.15);}
 $('night-launch').onclick=open;$('night-close').onclick=()=>dialog.close();$('night-solo').onclick=()=>{join();if(!soundOn)try{sound();}catch{}};// the click is what lets the page make sound; the button in the night turns it off
 $('night-resume').onclick=()=>dialog.close();$('night-return').onclick=$('night-abandon').onclick=()=>{leave();returnHome();};$('night-spectate').onclick=spectate;
 $('night-retry').onclick=()=>{leave();returnHome();open();};
 // The Beyond Eden chat (beyond-chat.js) owns its panel; the HUD button and the Chat key only open it.
 $('night-chat-open').onclick=()=>{stopMoving();window.beyondChat?.toggle();};
 if($('night-reset'))$('night-reset').onclick=()=>roomAction('reset-exploration');
 if($('night-reload'))$('night-reload').onclick=()=>roomAction('reload');$('night-action').onclick=collect;if($('night-flare'))$('night-flare').onclick=fireFlare;$('night-flash').onclick=()=>{flashOn=!flashOn;$('night-flash').setAttribute('aria-pressed',String(flashOn));};$('night-sound').onclick=sound;
 $('night-journal-open').onclick=()=>{stopMoving();renderJournal();$('night-journal').showModal();};$('night-journal-close').onclick=()=>$('night-journal').close();
 function refreshControlHints(){for(const [id,action,label] of [['night-flash','flashlight','Flashlight'],['night-flare','flare','Fire flare'],['night-reload','reload','Reload'],['night-journal-open','journal','Page journal'],['night-chat-open','chat','Nu Apple chat'],['night-action','interact','Interact']]){const el=$(id),hint=window.edenControls?.hint(action);if(el&&hint)el.title=label+' ('+hint+')';}
  const hint=document.querySelector('.night-exploration-hint'),controls=window.edenControls;
  // Phones read the on-screen button names, not keyboard keys.
  if(hint&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches){hint.textContent='Explore first, then ring the brass bell outside the Moon Temple. Drag anywhere on the screen to look; the stick walks, and pushing past its rim sprints. USE interacts, FLARE fires a nonlethal flare and RELOAD reloads. The light and bail buttons sit in the top bar. Recover all eight pages and reach the pyramid.';return;}
  if(hint&&controls)hint.textContent='Explore first, then ring the brass bell outside the Moon Temple. '+controls.hint('interact')+' interacts. '+controls.hint('flashlight')+' toggles the flashlight. '+controls.hint('flare')+' fires a nonlethal flare; '+controls.hint('reload')+' reloads. '+controls.hint('bail')+' bails or gets up. Recover all eight pages and reach the pyramid.';
 }
 refreshControlHints();const removeBindingHints=window.edenControls?.onChange(refreshControlHints);if(removeBindingHints)eventAbort.signal.addEventListener('abort',removeBindingHints,{once:true});
 document.addEventListener('keydown',e=>{if(!token&&(entryUrl||!window.beyondChat)||e.defaultPrevented||e.repeat||(window.edenControls?.blockedModifiers(e)??(e.isComposing||e.altKey||e.ctrlKey||e.metaKey))||document.querySelector('dialog[open]')||e.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName)||e.target.closest?.('[contenteditable="true"], [role="textbox"]'))return;const key=window.edenControls?window.edenControls.key(e):e.key.toLowerCase();if(!token&&key!=='chat')return;if(key==='e'){e.preventDefault();collect();}else if(key==='f'){e.preventDefault();$('night-flash').click();}else if(key==='g'){e.preventDefault();fireFlare();}else if(key==='r'){e.preventDefault();roomAction('reload');}else if(key==='j'){e.preventDefault();$('night-journal-open').click();}else if(key==='chat'){e.preventDefault();stopMoving();window.beyondChat?.open();}},{signal:eventAbort.signal});
 window.addEventListener('pagehide',()=>{if(disposed)return;suspended=true;if(browserSolo)leave();else{closeSocket();controller?.abort();clearInterval(poseTimer);remember(token);}},{signal:eventAbort.signal});
 window.addEventListener('pageshow',event=>{if(disposed)return;suspended=false;if(event.persisted&&token&&!browserSolo){clearInterval(poseTimer);poseTimer=setInterval(sendPose,120);connectLive();roomAction('sync');requestDraw();}},{signal:eventAbort.signal});
 let probeAttempts=0,probeTimer=null;
 async function probeService(){
  if(disposed)return;checking=true;renderLobby();probeAttempts++;
  try{const response=await fetch('/api/expedition',{signal:AbortSignal.timeout(15000)});const data=response.ok?await response.json():null;available=!!data?.available;}
  catch{available=false;}
  finally{checking=false;if(disposed)return;renderLobby();if(available)resumeSaved();else if(probeAttempts<4){clearTimeout(probeTimer);probeTimer=setTimeout(probeService,2000);}}
 }
 if(entryUrl||window.showroomDeployment?.mode==='preview')renderLobby();else probeService();

 return {active,leave,open,live,dispose({preserveSession=false}={}){if(disposed)return;if(preserveSession&&!browserSolo)remember(token);else leave();disposed=true;suspended=true;eventAbort.abort();clearTimeout(probeTimer);requestAbort.abort();closeSocket();controller?.abort();clearInterval(poseTimer);clearInterval(soloTimer);audio?.close().catch(()=>{});scene.remove?.(flash,flash.target,flareLight);guide?.dispose();destroyAvatars();},interrupt:reason=>roomAction("interrupt",{reason}),world:()=>browserSolo?.world||(sharedWorldCache??=window.createExpeditionWorld?.({layout,roofs:window.edenRoofs})),
  canMove:()=>!token||(live()&&connected()),
  constrain(next,previous){if(!token&&next.z< -24){next.copy(previous);if(!autoPrompt){autoPrompt=true;open();}return next;}if(token){if(!live()||!connected())return next.copy(previous);next.x=T.MathUtils.clamp(next.x,layout.bounds[0],layout.bounds[1]);next.z=T.MathUtils.clamp(next.z,layout.bounds[2],layout.bounds[3]);}return next;},
  update(time,dt){if(!token||!state){guide?.clear();if(camera.position.z> -18)autoPrompt=false;return;}const self=player();$('night-connection').textContent=connected()?(state.solo?'SOLO':'ONLINE'):'Reconnecting...';
   if(self&&self.status!=='alive'&&self.status!=='escaped'){const p=state.players.find(p=>p.id===spectated&&p.status==='alive');if(p)place(p.x,p.z,p.x+Math.sin(p.yaw)*5,p.z+Math.cos(p.yaw)*5,p.y||0);}
   for(const a of avatars.values()){const before=a.root.position.clone(),seen=a.smooth?.draw(performance.now()/1000,a.drawn??={x:0,z:0,yaw:0});
    if(seen){a.root.position.set(a.drawn.x,a.root.position.y+(a.target.y-a.root.position.y)*(1-Math.exp(-10*dt)),a.drawn.z);a.root.rotation.y+=Math.atan2(Math.sin(a.drawn.yaw-a.root.rotation.y),Math.cos(a.drawn.yaw-a.root.rotation.y))*(1-Math.exp(-14*dt));}
    else{a.root.position.lerp(a.target,1-Math.exp(-10*dt));a.root.rotation.y+=Math.atan2(Math.sin(a.yaw-a.root.rotation.y),Math.cos(a.yaw-a.root.rotation.y))*(1-Math.exp(-10*dt));}
    const moving=Math.hypot(a.root.position.x-before.x,a.root.position.z-before.z)>.4*Math.max(dt,1e-3)||a.root.position.distanceTo(a.target)>.025;// What their body is doing, read from how they move: off the ground when they rise or fall fast (a jump, a drop; a climb is slower),
    // crouched or looking up and down when the server says so. The gait itself comes from their measured speed.
    if(a.motion?.airborne){const vy=(a.root.position.y-before.y)/Math.max(dt,1e-3);a.vyS=(a.vyS||0)+(vy-(a.vyS||0))*(1-Math.exp(-12*dt));
     a.flying=a.flying?Math.abs(a.vyS)>.8:Math.abs(a.vyS)>2.6;a.motion.airborne(a.flying);a.motion.crouch?.(/crouch|sneak/.test(a.movement||'')?1:0);
     if(Number.isFinite(a.pitch)&&Math.abs(a.pitch)>.08){const y=a.root.rotation.y,c=Math.cos(a.pitch);a.motion.lookAt?.((a.lookPoint??=new T.Vector3()).set(a.root.position.x+Math.sin(y)*c*6,a.root.position.y+1.6+Math.sin(a.pitch)*6,a.root.position.z+Math.cos(y)*c*6));}else a.motion.lookAt?.(null);}
    a.animate(time,moving?Math.sin(time*8)*.3:0,0);}
   const w=state.watcher,distance=Math.hypot(camera.position.x-w.x,camera.position.z-w.z),threat=live()&&!exploring()?Math.max(self?.dread||0,1-distance/14):0;
   document.body.style.setProperty('--night-threat',String(Math.max(0,threat)*.65));
   const direction=new T.Vector3();camera.getWorldDirection(direction);
   $('night-danger').textContent=threat>.55?'HE IS CLOSE'+(guide?' · '+guide.side(camera.position,direction,w):''):threat>.25?'YOU ARE NOT ALONE':'';
   guide?.update({state,self,pose:getPose()||camera.position,dir:direction,threat:Math.max(0,threat),live:live(),sound:soundOn,time});flash.position.copy(camera.position);flash.target.position.copy(camera.position).addScaledVector(direction,10);flash.intensity=flashOn&&live()||player()?.status==='caught'&&!spectated?20:0;
   if(gain){gain.gain.setTargetAtTime(soundOn&&live()&&!document.hidden ? .009+Math.max(0,threat)*.035 : 0,audio.currentTime,.3);osc.frequency.setTargetAtTime(44+Math.max(0,threat)*22,audio.currentTime,.3);}
   const now=state.serverTime+(performance.now()-lastSnapshot)/1000;
   const flareAge=self?.flareFiredAt==null?Infinity:Math.max(0,now-self.flareFiredAt);
   flareLight.position.copy(camera.position).addScaledVector(direction,1.5);
   // A brief, smoothly fading light rather than a flashing screen overlay.
   flareLight.intensity=live()?Math.max(0,1-flareAge/(reduced?.35:.8))*12:0;
   const flareButton=$('night-flare');
   if(flareButton){
    flareButton.hidden=!live();
    const cooldown=Math.max(0,Math.ceil((self?.flareReadyAt||0)-now));
    flareButton.disabled=!live()||exploring()||busy||!(self?.magazine??self?.flares)||cooldown>0||!!self?.reloadUntil;
    flareButton.textContent=(window.edenControls?.hint('flare')||'G')+' · '+(self?.magazine??self?.flares??0)+' loaded · '+(self?.reserve??0)+' reserve'+(self?.reloadUntil?' · reloading':cooldown?' · '+cooldown+'s':'');
    flareButton.setAttribute('aria-label','Fire nonlethal flare. '+(self?.flares??0)+' remaining'+(cooldown?', ready in '+cooldown+' seconds':''));
   }
   const viewButton=$('night-view');if(viewButton){viewButton.hidden=!live();viewButton.title='First / third person ('+(window.edenControls?.hint('view')||'K')+')';}
   const bail=$('night-bail');if(bail){bail.hidden=!live();const key=window.edenControls?.hint('bail')||(preferences()?.bailKey||'b').toUpperCase();bail.textContent=key+(getPose()?.mode==='ragdoll'?' · Get up':' · Bail');bail.title='Manual bail / recover ('+key+')';}
   const reset=$('night-reset');if(reset){reset.hidden=!state.solo||!exploring();reset.disabled=busy||!!state.countdownUntil;}
   const reload=$('night-reload');if(reload){reload.textContent=(window.edenControls?.hint('reload')||'R')+' · Reload';reload.hidden=!live();reload.disabled=busy||exploring()||!!self?.reloadUntil||!(self?.reserve>0)||self?.magazine>=2;}
   const pose=getPose()||camera.position;
   nearest=live()&&!exploring()?state.pages.filter(p=>!state.collected.includes(p.id)).find(p=>Math.hypot(p.x-pose.x,(p.y||0)-(pose.y||0),p.z-pose.z)<2.4):null;
   const bell=nearBell();
   $('night-action').hidden=(!nearest&&!bell)||!!document.querySelector('dialog[open]')||!$('night-chat').hidden;if(bell)$('night-action-label').textContent='Ring temple bell · Begin hunt';else if(nearest)$('night-action-label').textContent='Take '+nearest.title;
   const landmark=layout.landmarks.find(s=>Math.abs(camera.position.x-s.x)<s.w/2+3&&Math.abs(camera.position.z-s.z)<s.d/2+3);
   $('night-location').textContent=landmark?.name||'The Processional Road';
  },
  inspect:()=>({available,mode:browserSolo?'browser-solo':available?'server':'solo-ready',transport:browserSolo?'browser':socketLive?'socket':token?'http':null,counts:{...counts},active:active(),connected:connected(),state,avatars:avatars.size,others:[...avatars].map(([id,a])=>({id,x:a.root.position.x,y:a.root.position.y,z:a.root.position.z})),nearest:nearest?.id})
 };
};
