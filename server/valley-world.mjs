// The shared valley of Thy Valley: one village that lives on this server, which everybody can watch at the same moment.
// Nobody plays its god; its people get on with their lives by the game's own rules (server/valley-world-worker.mjs).
//   GET /api/valley/world?full=N&me=ID   -> {frame, full?, n, watching}
//     frame  what moved in the last half second (positions, poses, stores, works, what was said)
//     full   the whole valley (ValleySim save), sent when the caller's copy (N) is older than ours
//     me     a random id the page makes up, only to count who is watching; nothing else about a visitor is kept
// Kept in DATA/valley/world.json, saved every minute and on shutdown. EDEN_VALLEY_WORLD=0 turns it off.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {Worker} from 'node:worker_threads';

export function createValleyWorld({dir,root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'),on=process.env.EDEN_VALLEY_WORLD!=='0',seed=Number(process.env.EDEN_VALLEY_WORLD_SEED)||0}={}){
  if(!on)return {handle:async()=>false,close(){},state:()=>null};
  fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,'world.json');
  let saved=null;try{saved=JSON.parse(fs.readFileSync(file,'utf8'));}catch{}
  let books=[];try{books=JSON.parse(fs.readFileSync(path.join(root,'assets/valley/books/index.json'),'utf8')).books||[];}catch{}
  let frame=null,frameZ=null,full=null,fullZ=null,fullNo=0,day=0,worker=null,closing=false,lastFrameAt=0;
  const seen=new Map();// watcher id -> last time asked (at most a few thousand, then the oldest go)
  const watching=()=>{const now=Date.now();for(const [k,t] of seen)if(now-t>8000)seen.delete(k);return seen.size;};
  const write=json=>{try{fs.writeFileSync(file+'.tmp',json);fs.renameSync(file+'.tmp',file);}catch(e){console.warn('valley world: could not save',e.message);}};
  function start(){
    worker=new Worker(new URL('./valley-world-worker.mjs',import.meta.url),{workerData:{saved,seed:seed||Math.floor(Math.random()*999983)+1,books},resourceLimits:{maxOldGenerationSizeMb:256}});
    worker.on('message',m=>{
      if(m.frame){frame=m.frame;frameZ=null;lastFrameAt=Date.now();}
      if(m.full){full=m.full;fullZ=null;fullNo++;day=m.day;}
      if(m.saved){saved=JSON.parse(m.saved);write(m.saved);}
      if(m.log)console.log('valley world:',m.log);
    });
    worker.on('error',e=>console.warn('valley world stopped:',e.message));
    worker.on('exit',()=>{worker=null;if(!closing)setTimeout(start,5000);});// a fall is not the end of the valley: start again from the last save
  }
  start();
  setInterval(()=>worker?.postMessage({watchers:watching()}),1000).unref();
  const gz=s=>zlib.gzipSync(s,{level:6});
  async function handle(req,res,url,{send:raw,ip}){
    const send=(res,status,data)=>raw(res,status,JSON.stringify(data),{'Content-Type':'application/json; charset=utf-8'});
    if(url.pathname!=='/api/valley/world')return false;
    if(req.method!=='GET'){send(res,405,{error:'GET only'});return true;}
    if(!frame||!full){send(res,503,{error:'The shared valley is waking up.'});return true;}
    if(url.searchParams.has('peek')){send(res,200,{day,watching:watching()});return true;}
    const me=String(url.searchParams.get('me')||'').slice(0,24).replace(/[^a-z0-9]/gi,'');seen.delete(me||'ip:'+ip);seen.set(me||'ip:'+ip,Date.now());if(seen.size>5000)seen.delete(seen.keys().next().value);
    const want=Number(url.searchParams.get('full'))||0,withFull=want!==fullNo;
    // the frame and the whole valley are already JSON: put them together without reading them again
    const body=`{"n":${fullNo},"day":${day},"watching":${watching()},"fresh":${Date.now()-lastFrameAt<3000},"frame":${frame}${withFull?`,"full":${full}`:''}}`;
    const zip=/\bgzip\b/.test(req.headers['accept-encoding']||'');
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(zip?{'Content-Encoding':'gzip'}:{})});
    res.end(zip?gz(body):body);return true;
  }
  function close(){closing=true;if(full)write(full);worker?.terminate();}
  return {handle,close,state:()=>({day,fullNo,watching:watching()})};
}
