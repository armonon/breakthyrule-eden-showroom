'use strict';
// Photo likeness, checkpoint only. Status: BLOCKED.
// The Digital Human project (armonon/digital-human-mvp) has photo upload, identity records and processing jobs, but its
// face reconstruction is a placeholder (FlameProvider stub, mesh_placeholder.obj, landmark heuristics on a bent sphere)
// and its working engines (MuseTalk, LivePortrait) output talking-head video, not face geometry. Nothing produces the
// output this creator needs: ara3d face settings (MakeHuman modifiers) or a face texture on the base mesh UVs.
// So this module provides the parts that do work, on this device only: neutral (plus optional side) photo capture,
// a private job tied to the character ID and recipe revision with queued/processing/failed/complete states and cancel,
// a reconstruction adapter interface, and deletion of the source photos. The adapter reports "blocked" and no likeness
// is ever shown or applied; photos never leave the browser.
(function(root){
 const DB='btr-likeness',STORE='jobs';
 const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function tx(mode,fn){const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction(STORE,mode),s=t.objectStore(STORE);const out=fn(s);t.oncomplete=()=>{db.close();resolve(out?.result??out);};t.onerror=()=>{db.close();reject(t.error);};});}
 const put=job=>tx('readwrite',s=>s.put(job)),get=id=>tx('readonly',s=>s.get(id)),all=()=>tx('readonly',s=>s.getAll()),del=id=>tx('readwrite',s=>s.delete(id));
 // The reconstruction adapter: photos in, ara3d face modifiers / face texture out. No compatible engine exists yet.
 const adapter={name:'none',status:'blocked',
  reason:'No available engine turns a photo into ara3d face settings. The Digital Human project’s FLAME/MICA path is a stub and its working engines make talking-head video.',
  async reconstruct(){const e=new Error(this.reason);e.code='blocked';throw e;}};
 const controllers=new Map();
 async function createJob({characterId,revision,photos}){
  if(!/^chr_[a-z0-9]{8,32}$/.test(characterId||''))throw Error('Save or open a character first.');
  const id='lk_'+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(36).padStart(2,'0')).join('').slice(0,16);
  const job={id,characterId,revision,state:'queued',createdAt:new Date().toISOString(),photos:photos.map(p=>({angle:p.angle,type:p.blob.type,blob:p.blob})),result:null,error:null};
  await put(job);run(job.id);return job;
 }
 async function run(id){
  const ctl=new AbortController();controllers.set(id,ctl);
  const job=await get(id);if(!job||job.state!=='queued')return;
  job.state='processing';await put(job);emit(job);
  try{const result=await adapter.reconstruct(job.photos,{signal:ctl.signal});if(ctl.signal.aborted)return;job.state='complete';job.result=result;}
  catch(e){if(ctl.signal.aborted)return;job.state='failed';job.error=e.code==='blocked'?'Blocked: '+adapter.reason:e.message;}
  controllers.delete(id);await put(job);emit(job);
 }
 async function cancel(id){controllers.get(id)?.abort();controllers.delete(id);const job=await get(id);if(job&&['queued','processing'].includes(job.state)){job.state='canceled';await put(job);emit(job);}}
 // Deleting removes the source photos everywhere they exist (this browser's private store); the job record goes too.
 async function remove(id){await cancel(id);await del(id);emit({id,state:'deleted'});}
 const listeners=new Set();function emit(job){for(const l of listeners)l(job);}
 // The panel: capture or upload a neutral front photo (optional left/right), start, cancel, delete.
 let dialog=null;
 function ui({characterId,revision}){
  dialog?.remove();dialog=document.createElement('dialog');dialog.className='btr-likeness';dialog.setAttribute('aria-labelledby','lk-title');
  dialog.innerHTML=`<h2 id="lk-title">Photo likeness</h2><p class="lk-status"><strong>Status: blocked.</strong> ${adapter.reason} The capture and job steps below work and stay on this device, but no face is generated, so nothing is applied to your character.</p>
  <div class="lk-shots">${['front','left','right'].map(a=>`<label>${a==='front'?'Neutral front (required)':a+' (optional)'}<input type="file" accept="image/*" capture="user" data-angle="${a}"></label>`).join('')}</div>
  <p class="lk-note">Body measurements are separate and optional; a face photo cannot measure a body. Your current outfit is kept whatever happens here.</p>
  <ol class="lk-jobs" aria-live="polite"></ol><div class="lk-actions"><button type="button" data-act="start">Start private job</button><button type="button" data-act="close">Close</button></div>`;
  document.body.append(dialog);
  const files={},list=dialog.querySelector('.lk-jobs');
  dialog.querySelectorAll('input[type=file]').forEach(i=>i.onchange=()=>{files[i.dataset.angle]=i.files[0]||null;});
  async function render(){const jobs=(await all()).filter(j=>j.characterId===characterId);list.replaceChildren(...jobs.map(j=>{const li=document.createElement('li');li.textContent=`${j.id} · revision ${j.revision} · ${j.state}${j.error?' — '+j.error:''} · ${j.photos.length} photo(s) stored locally `;
   const c=document.createElement('button');c.type='button';c.textContent='Cancel';c.disabled=!['queued','processing'].includes(j.state);c.onclick=()=>cancel(j.id);
   const d=document.createElement('button');d.type='button';d.textContent='Delete photos';d.onclick=()=>remove(j.id);li.append(c,d);return li;}));}
  listeners.add(render);render();
  dialog.querySelector('[data-act=start]').onclick=async()=>{if(!files.front){alert('Add a neutral front photo first.');return;}const photos=Object.entries(files).filter(([,f])=>f).map(([angle,blob])=>({angle,blob}));await createJob({characterId,revision,photos});};
  dialog.querySelector('[data-act=close]').onclick=()=>{listeners.delete(render);dialog.close();dialog.remove();dialog=null;};
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.showModal();
 }
 root.BTRLikeness={status:'blocked',adapter,createJob,cancel,remove,list:all,get,on:fn=>{listeners.add(fn);return()=>listeners.delete(fn);},open:ui};
})(typeof window==='object'?window:globalThis);
