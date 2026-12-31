// Lives the One World in a worker thread (one-world-sim.js). A beat is ten seconds of real time counted from the first fire,
// so beats missed while this server was off are lived again on waking, before anything is shown.
//   out: {now} each beat, {region:{key,v,body}} when asked, {story}, {wish} once for each, {saved}, {log}
//   in:  {region:key, id} {story:id} {dream:{id,raw}} {save:true}
import {parentPort,workerData} from 'node:worker_threads';
await import('../one-world-shape.js');await import('../one-world-sim.js');
if(workerData.pages)await import('../one-world-pages.js');
const {OneWorldSim:Sim}=globalThis,BEAT=workerData.beat||10000,pages=workerData.pages?globalThis.OneWorldPages:null;
let W=null,began=0,asked=0,lastSave=0;const post=m=>parentPort.postMessage(m);
const saved=workerData.saved;
try{W=Sim.create({seed:workerData.seed,names:workerData.names,saved:saved?.world,pages});}
catch(e){post({log:'the saved world could not be read: '+e.stack});throw e;}// never start another over it: the host keeps the file
began=saved?.world?saved.began:Date.now()-(workerData.lived||0)*BEAT;
const save=()=>{lastSave=Date.now();const world=W.save();W=Sim.create({saved:JSON.parse(world),pages});post({saved:`{"began":${began},"world":${world}}`});};
const due=()=>Math.floor((Date.now()-began)/BEAT);
if(due()-W.state.beat>60)post({log:`living the ${due()-W.state.beat} beats that went by while nobody was here`});
let quiet=due()-W.state.beat>60;
const tell=()=>post({now:JSON.stringify({began,ms:BEAT,...W.now(0)}),beat:W.state.beat});
function turn(){
  const t=Date.now();let n=0;while(W.state.beat<due()&&Date.now()-t<120){W.beat();n++;}
  if(W.state.beat>=due()){if(quiet){quiet=false;save();post({log:`it is year ${W.year()}`});}
    if(n)tell();const q=W.wish();if(q&&q.id!==asked){asked=q.id;post({wish:q});}
    // the same beats give the same world, so a save only spares living them again: often while small, seldom once it is big
    if(Date.now()-lastSave>(W.state.b.length>6000?1800000:300000))save();
    setTimeout(turn,Math.max(40,began+(W.state.beat+1)*BEAT-Date.now()));}
  else setImmediate(turn);
}
parentPort.on('message',m=>{
  if(m.region!=null){const r=W.region(m.region);post({region:{id:m.id,v:r?.v||0,body:r?JSON.stringify(r):null}});}
  if(m.story)post({story:{id:m.story,body:JSON.stringify(W.story())}});
  if(m.dream&&W.give(m.dream.id,m.dream.raw))save();// a dream is the one thing from outside, so it is written down at once
  if(m.save)save();
});
turn();
