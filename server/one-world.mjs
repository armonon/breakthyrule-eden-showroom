// The One World: one world for everybody, lived on this server without a pause (one-world-sim.js in one-world-worker.mjs).
//   GET /api/one-world/now?since=BEAT&me=ID   the date, the towns, what is being built, the news, and which squares of land
//                                             changed after that beat: regions:[[key, version, buildings], ...]
//   GET /api/one-world/region?k=X,Z&v=VERSION everything standing in one square of 128 m. A version never changes, so when
//                                             it is the one asked for the answer may be kept for good
//   GET /api/one-world/story                  its history, arts, landmarks and the people known by name
// Kept in DATA/one-world/world.json, with the copy before it beside it. Nothing about a visitor is kept; `me` is a random
// id, only counted. The first people take their names from the valley's own (DATA/valley/world.json), if there is one.
// EDEN_ONE_WORLD=0 turns it off. EDEN_ONE_WORLD_PAGES=1 lets people there read pages of old books (one-world-pages.js).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {Worker} from 'node:worker_threads';
import {createOneWorldMind} from './one-world-mind.mjs';

const read=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){return e.code==='ENOENT'?null:{bad:e.message};}};
export function createOneWorld({dir,valley=null,on=process.env.EDEN_ONE_WORLD!=='0',seed=Number(process.env.EDEN_ONE_WORLD_SEED)||0,lived=0,beat=10000,pages=process.env.EDEN_ONE_WORLD_PAGES==='1',mind=createOneWorldMind()}={}){
  if(!on)return {handle:async()=>false,close(){},state:()=>null};
  fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'world.json');
  let saved=read(file);
  if(saved?.bad){console.warn('One World: the save could not be read, trying the one before:',saved.bad);const old=read(file+'.before');fs.renameSync(file,file+'.bad-'+Date.now());saved=old?.bad?null:old;}
  let names=[];if(!saved&&valley){const v=read(valley);names=(v?.followers||v?.state?.followers||[]).slice(0,9).map(f=>String(f.name||'')).filter(Boolean);}
  let worker=null,now=null,at=0,closing=false,no=0,fails=0,upAt=0;const seen=new Map(),waiting=new Map(),kept=new Map(),flying=new Map();
  const watching=()=>{const t=Date.now();for(const [k,s] of seen)if(t-s>30000)seen.delete(k);return seen.size;};
  const write=json=>{try{fs.writeFileSync(file+'.tmp',json);if(fs.existsSync(file))fs.copyFileSync(file,file+'.before');fs.renameSync(file+'.tmp',file);}catch(e){console.warn('One World: could not save',e.message);}};
  function start(){upAt=Date.now();
    worker=new Worker(new URL('./one-world-worker.mjs',import.meta.url),{workerData:{saved,seed:seed||Math.floor(Math.random()*999983)+1,names,lived,beat,pages},resourceLimits:{maxOldGenerationSizeMb:768}});saved=null;
    worker.on('message',m=>{
      if(m.now){now=JSON.parse(m.now);at=m.beat;}
      if(m.saved)write(m.saved);
      if(m.region){waiting.get(m.region.id)?.(m.region);waiting.delete(m.region.id);}
      if(m.story){waiting.get(m.story.id)?.(m.story);waiting.delete(m.story.id);}
      if(m.wish)mind.imagine(m.wish).then(raw=>{if(raw)worker?.postMessage({dream:{id:m.wish.id,raw}});});
      if(m.log)console.log('One World:',m.log);
    });
    worker.on('error',e=>console.warn('One World stopped:',e.message));
    worker.on('exit',()=>{worker=null;for(const f of waiting.values())f(null);waiting.clear();if(closing)return;fails=Date.now()-upAt>600000?0:fails+1;saved=read(file);if(saved?.bad)saved=read(file+'.before');setTimeout(start,Math.min(600000,5000*2**fails));});
  }
  start();
  const askWorker=msg=>new Promise(r=>{if(!worker)return r(null);const id=++no;waiting.set(id,r);worker.postMessage(msg(id));setTimeout(()=>{if(waiting.delete(id))r(null);},9000);});
  const zip=body=>zlib.gzipSync(body,{level:6});
  async function handle(req,res,url,{send:raw,ip}){
    if(!url.pathname.startsWith('/api/one-world/'))return false;
    const say=(status,data)=>raw(res,status,JSON.stringify(data),{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    if(req.method!=='GET'){say(405,{error:'GET only'});return true;}
    if(!now){say(503,{error:'The world is waking up.'});return true;}
    const gz=/\bgzip\b/.test(req.headers['accept-encoding']||''),out=(plain,packed,cache)=>{res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache,Vary:'Accept-Encoding, Origin',...(gz?{'Content-Encoding':'gzip'}:{})});res.end(gz?packed||zip(plain):plain);};
    if(url.pathname==='/api/one-world/now'){
      const me=String(url.searchParams.get('me')||'').replace(/[^a-z0-9]/gi,'').slice(0,20)||'ip'+ip;seen.delete(me);seen.set(me,Date.now());if(seen.size>20000)seen.delete(seen.keys().next().value);
      const since=Number(url.searchParams.get('since'))||0;
      out(JSON.stringify({...now,at:Date.now(),watching:watching(),regions:now.regions.filter(r=>r[1]>since)}),null,'no-store');return true;
    }
    if(url.pathname==='/api/one-world/region'){
      const k=String(url.searchParams.get('k')||''),v=Number(url.searchParams.get('v'))||0;if(!/^-?\d{1,6},-?\d{1,6}$/.test(k)){say(400,{error:'Which square?'});return true;}
      const have=now.regions.find(r=>r[0]===k);if(!have){say(404,{error:'Nobody has built there.'});return true;}
      let c=kept.get(k);
      if(!c||c.v<have[1]){// many may ask for the same square at once: it is read once
        let f=flying.get(k);if(!f){f=askWorker(id=>({region:k,id})).finally(()=>flying.delete(k));flying.set(k,f);}
        const r=await f;if(!r?.body){say(503,{error:'Try again.'});return true;}
        c={v:r.v,packed:zip(r.body)};kept.delete(k);kept.set(k,c);if(kept.size>900)kept.delete(kept.keys().next().value);
      }
      out(gz?null:zlib.gunzipSync(c.packed),c.packed,c.v===v?'public, max-age=31536000, immutable':'no-store');return true;
    }
    if(url.pathname==='/api/one-world/story'){
      if(!kept.story||kept.story.at<at-5){const r=await askWorker(id=>({story:id}));if(!r){say(503,{error:'Try again.'});return true;}kept.story={at,packed:zip(r.body)};}
      out(gz?null:zlib.gunzipSync(kept.story.packed),kept.story.packed,'no-store');return true;
    }
    say(404,{error:'Not found.'});return true;
  }
  // the save on closing is not waited for: the beats since the last one are simply lived again
  function close(){closing=true;worker?.terminate();}
  return {handle,close,state:()=>({at,watching:watching(),mind:mind.state?.()}),save:()=>worker?.postMessage({save:true})};
}
