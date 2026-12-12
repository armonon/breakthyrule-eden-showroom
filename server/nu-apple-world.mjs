// Nu Apple's residents, lived on this server (nu-apple-society.js in server/nu-apple-world-worker.mjs), so everybody
// in Beyond Eden's open match sees the same people in the same places doing the same things.
//   GET  /api/nu-apple/world?full=N&me=ID  -> {n, day, watching, fresh, frame, full?, you?}
//     frame  who is out of doors and what they are doing, every half second: p:[[id,x,z,yaw,pose,act],...], shows
//     full   who everybody is (names, jobs, homes, lives, friends, memories), the shops, the age; sent when the
//            caller's copy (N) is older than ours
//     me     a random id the page keeps (localStorage), only so the city can remember what that player did; `you` is what
//            the city thinks of them: wanted (0..5), each block's opinion, the residents who have one
//   POST /api/nu-apple/report  {me, name, kind, x, z, victim?}  a player did something in the street the city should know:
//     carjack, gunfire, hurt, kill, runover, blast, kindness. -> {ok, witnesses, wanted}
// Nothing else about a visitor is kept. Kept in DATA/nu-apple/city.json, saved every minute and on shutdown.
// EDEN_NU_APPLE=0 turns it off (the page then falls back to its own random crowd, as on the static site).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {Worker} from 'node:worker_threads';

const KINDS=new Set(['carjack','gunfire','hurt','kill','runover','blast','kindness']);
export function createNuAppleWorld({dir,root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..'),on=process.env.EDEN_NU_APPLE!=='0',seed=Number(process.env.EDEN_NU_APPLE_SEED)||0,people=Number(process.env.EDEN_NU_APPLE_PEOPLE)||118,warm}={}){
  if(!on)return {handle:async()=>false,close(){},state:()=>null};
  let walk,layout;
  try{walk=JSON.parse(fs.readFileSync(path.join(root,'assets/city/nu-apple-walk.json'),'utf8'));layout=JSON.parse(fs.readFileSync(path.join(root,'night-layout.json'),'utf8'));}
  catch(e){console.warn('Nu Apple world: no walking map or layout, so no shared city:',e.message);return {handle:async()=>false,close(){},state:()=>null};}
  fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,'city.json');
  let saved=null;try{saved=JSON.parse(fs.readFileSync(file,'utf8'));}catch{}
  let frame=null,views={},full=null,fullNo=0,day=0,worker=null,closing=false,lastFrameAt=0,reportNo=0;
  const seen=new Map(),waiting=new Map(),rate=new Map();// watcher id -> last ask; report id -> resolve; me/ip -> recent report times
  const watching=()=>{const now=Date.now();for(const [k,t] of seen)if(now-t>8000)seen.delete(k);return seen.size;};
  const write=json=>{try{fs.writeFileSync(file+'.tmp',json);fs.renameSync(file+'.tmp',file);}catch(e){console.warn('Nu Apple world: could not save',e.message);}};
  function start(){
    worker=new Worker(new URL('./nu-apple-world-worker.mjs',import.meta.url),{workerData:{saved,seed:seed||Math.floor(Math.random()*999983)+1,walk,layout,people,...(warm!=null?{warm}:{})},resourceLimits:{maxOldGenerationSizeMb:256}});
    worker.on('message',m=>{
      if(m.frame){frame=m.frame;views=m.views||{};lastFrameAt=Date.now();}
      if(m.full){full=m.full;fullNo++;day=m.day;}
      if(m.saved){saved=JSON.parse(m.saved);write(m.saved);}
      if(m.reported){const f=waiting.get(m.reported.id);waiting.delete(m.reported.id);f?.(m.reported.result);}
      if(m.log)console.log('Nu Apple world:',m.log);
    });
    worker.on('error',e=>console.warn('Nu Apple world stopped:',e.message));
    worker.on('exit',()=>{worker=null;for(const f of waiting.values())f({ok:false,error:'the city is restarting'});waiting.clear();if(!closing)setTimeout(start,5000);});// it starts again from the last save
  }
  start();
  const beat=setInterval(()=>{watching();worker?.postMessage({watchers:[...seen.keys()].filter(k=>!k.startsWith('ip:')).slice(0,400)});},1000);beat.unref?.();
  const idOf=(url,ip)=>String(url.searchParams.get('me')||'').slice(0,24).replace(/[^a-z0-9]/gi,'')||'ip:'+ip;
  async function handle(req,res,url,{send:raw,readBody,ip}){
    if(!url.pathname.startsWith('/api/nu-apple/'))return false;
    const send=(status,data)=>raw(res,status,JSON.stringify(data),{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    if(url.pathname==='/api/nu-apple/world'){
      if(req.method!=='GET'){send(405,{error:'GET only'});return true;}
      if(!frame||!full){send(503,{error:'Nu Apple is waking up.'});return true;}
      if(url.searchParams.has('peek')){send(200,{day,watching:watching()});return true;}
      const me=idOf(url,ip);seen.delete(me);seen.set(me,Date.now());if(seen.size>5000)seen.delete(seen.keys().next().value);
      const want=Number(url.searchParams.get('full'))||0,withFull=want!==fullNo,you=views[me];
      // the frame and the city are already JSON: put them together without reading them again
      const body=`{"n":${fullNo},"day":${day},"watching":${watching()},"fresh":${Date.now()-lastFrameAt<3000},"frame":${frame}${withFull?`,"full":${full}`:''}${you?`,"you":${JSON.stringify(you)}`:''}}`;
      const zip=/\bgzip\b/.test(req.headers['accept-encoding']||'');
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(zip?{'Content-Encoding':'gzip'}:{})});
      res.end(zip?zlib.gzipSync(body,{level:6}):body);return true;
    }
    if(url.pathname==='/api/nu-apple/report'){
      if(req.method!=='POST'){send(405,{error:'POST only'});return true;}
      let b;try{b=JSON.parse(await readBody(req,2048));}catch{send(400,{error:'Bad request.'});return true;}
      const me=String(b?.me||'').slice(0,24).replace(/[^a-z0-9]/gi,'');
      if(!me||!KINDS.has(b.kind)||!Number.isFinite(+b.x)||!Number.isFinite(+b.z)){send(400,{error:'Bad report.'});return true;}
      // a few a minute is plenty for anybody playing: more is a script
      const key=me+'|'+ip,now=Date.now(),times=(rate.get(key)||[]).filter(t=>now-t<60000);if(times.length>=24){send(429,{error:'Too many reports.'});return true;}times.push(now);rate.set(key,times);if(rate.size>4000)rate.delete(rate.keys().next().value);
      if(!worker){send(503,{error:'Nu Apple is waking up.'});return true;}
      const id=++reportNo,data={pid:me,name:String(b.name||'').slice(0,24),kind:b.kind,x:Math.max(-120,Math.min(140,+b.x)),z:Math.max(-140,Math.min(0,+b.z)),victim:b.victim!=null&&Number.isInteger(+b.victim)?+b.victim:null};
      const result=await new Promise(r=>{waiting.set(id,r);worker.postMessage({report:{id,data}});setTimeout(()=>{if(waiting.delete(id))r({ok:false,error:'timeout'});},4000);});
      send(result.ok?200:400,result);return true;
    }
    send(404,{error:'Not found.'});return true;
  }
  function close(){closing=true;clearInterval(beat);if(saved)write(JSON.stringify(saved));worker?.terminate();}
  return {handle,close,state:()=>({day,fullNo,watching:watching()})};
}
