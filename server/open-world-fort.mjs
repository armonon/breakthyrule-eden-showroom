// Forts in the open world. Each world seed has one shared fort world that always exists, reached by a fixed code
// (the seed in hex), so everyone walking a seed builds and breaks in the same place. The fort rules run with that
// seed's own generated ground (world-chunks.js), so a wall on a hillside is supported exactly as it is in the browser.
//   POST /api/open-world/<seed>/fort          a fort command (join, op, pose, sync, leave, team)
//   POST /api/open-world/<seed>/fort/events   {token} -> newline-delimited JSON stream
import path from 'node:path';
import {createFortService} from './fort.mjs';

export const fortCodeFor=seed=>((seed>>>0)&0xffffff).toString(16).toUpperCase().padStart(6,'0');
// At most maxSeeds of these run at once. Only joining starts one; when all places are taken, the one that has been empty
// longest is saved and put away (it is loaded again when somebody joins it), and one visitor can start only `each`.
export function createOpenWorldForts({directory=null,runtime,maxSeeds=8,each=3,buildingBoxes=null,clock=Date.now}={}){
 const services=new Map();// seed -> {service, used, by}
 const idle=createFortService({}).available();// what any of them would answer before it runs
 const refuse=(status,message)=>{throw Object.assign(new Error(message),{status});};
 function putAway(seed){const s=services.get(seed);services.delete(seed);s.service.close();}
 // Nobody in it, or only people whose stream has been gone for a while (they join again with the same code).
 const empty=s=>{const n=s.service.stats();return !n.players||!n.online&&clock()-s.used>15e3;};
 function makeRoom(list){
  const free=list.filter(([,s])=>empty(s)).sort((a,b)=>a[1].used-b[1].used);if(!free.length)return false;
  try{putAway(free[0][0]);}catch(error){console.error('Open world fort did not close cleanly:',error.message);}return true;
 }
 function serviceFor(seed,ip){
  let s=services.get(seed);if(s){s.used=clock();return s.service;}
  const mine=[...services].filter(([,q])=>q.by===ip);
  if(mine.length>=each&&!makeRoom(mine))refuse(503,'Too many open worlds are running from here.');
  if(services.size>=maxSeeds&&!makeRoom([...services]))refuse(503,'Too many open worlds are running. Try again shortly.');
  const gen=runtime.generator(seed);
  const service=createFortService({storageDir:directory?path.join(directory,'fort-'+seed):null,groundAt:gen.surface,permanent:[fortCodeFor(seed)],obstacles:buildingBoxes?(x,z,r)=>buildingBoxes(seed,x,z,r):null});
  services.set(seed,{service,used:clock(),by:ip});return service;
 }
 async function handle(req,res,url,readBody,ip=req.socket?.remoteAddress||'local'){
  const m=/^\/api\/open-world\/(-?\d{1,10})\/fort(\/events)?$/.exec(url.pathname);if(!m)return false;
  const reply=(status,value)=>{if(!res.headersSent)res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  try{
   const seed=Number(m[1]);if(!Number.isInteger(seed)||Math.abs(seed)>2147483647)return reply(400,{error:'Unknown world.'}),true;
   if(req.method==='GET'&&!m[2])return reply(200,{...idle,durable:!!directory,...services.get(seed)?.service.available(),code:fortCodeFor(seed)}),true;
   if(req.method!=='POST')return reply(405,{error:'Method not allowed.'}),true;
   let body;try{body=JSON.parse(await readBody(req,65536));}catch(e){return reply(e.status||400,{error:e.status?e.message:'Bad request.'}),true;}
   // Only this seed's own world can be joined through this address.
   if(body?.action==='create'||(body?.action==='join'&&String(body.code||'').toUpperCase()!==fortCodeFor(seed)))return reply(404,{error:'That fort code was not found.'}),true;
   // Everything but joining needs somebody who has joined, so a fort that is not running has nobody to answer.
   if(!services.has(seed)&&body?.action!=='join')return reply(401,{error:'This fort connection expired. Join again with the code.'}),true;
   const service=serviceFor(seed,ip);
   if(m[2]){
    let opened=false;
    const unsubscribe=service.subscribe(body?.token,value=>{
     if(!opened){res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'});opened=true;}
     if(res.destroyed)return;if(res.writableLength>4*1024*1024){res.destroy();return;}
     res.write(JSON.stringify(value)+'\n');},()=>res.end());
    res.on('close',unsubscribe);return true;
   }
   reply(200,service.command(body,{ip}));
  }catch(error){if(!error.status)console.error('Open world fort request failed:',error);reply(error.status||500,{error:error.status?error.message:'The fort server had a problem.'});}
  return true;
 }
 return {handle,tick(){for(const s of services.values())s.service.tick();},close(){let failed;for(const seed of [...services.keys()])try{putAway(seed);}catch(error){failed=error;}if(failed)throw failed;},stats:()=>[...services.entries()].map(([seed,s])=>({seed,...s.service.stats()}))};
}
