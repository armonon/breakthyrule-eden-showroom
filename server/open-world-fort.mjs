// Forts in the open world. Each world seed has one shared fort world that always exists, reached by a fixed code
// (the seed in hex), so everyone walking a seed builds and breaks in the same place. The fort rules run with that
// seed's own generated ground (world-chunks.js), so a wall on a hillside is supported exactly as it is in the browser.
//   POST /api/open-world/<seed>/fort          a fort command (join, op, pose, sync, leave, team)
//   POST /api/open-world/<seed>/fort/events   {token} -> newline-delimited JSON stream
import path from 'node:path';
import {createFortService} from './fort.mjs';

export const fortCodeFor=seed=>((seed>>>0)&0xffffff).toString(16).toUpperCase().padStart(6,'0');
export function createOpenWorldForts({directory=null,runtime,maxSeeds=4,buildingBoxes=null}){
 const services=new Map();
 function serviceFor(seed){
  let s=services.get(seed);if(s)return s;
  if(services.size>=maxSeeds){const err=new Error('Too many open worlds are running.');err.status=503;throw err;}
  const gen=runtime.generator(seed);
  s=createFortService({storageDir:directory?path.join(directory,'fort-'+seed):null,groundAt:gen.surface,permanent:[fortCodeFor(seed)],obstacles:buildingBoxes?(x,z,r)=>buildingBoxes(seed,x,z,r):null});
  services.set(seed,s);return s;
 }
 async function handle(req,res,url,readBody){
  const m=/^\/api\/open-world\/(-?\d{1,10})\/fort(\/events)?$/.exec(url.pathname);if(!m)return false;
  const reply=(status,value)=>{if(!res.headersSent)res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  try{
   const seed=Number(m[1]);if(!Number.isInteger(seed)||Math.abs(seed)>2147483647)return reply(400,{error:'Unknown world.'}),true;
   const service=serviceFor(seed);
   if(req.method==='GET'&&!m[2])return reply(200,{...service.available(),code:fortCodeFor(seed)}),true;
   if(req.method!=='POST')return reply(405,{error:'Method not allowed.'}),true;
   let body;try{body=JSON.parse(await readBody(req,65536));}catch(e){return reply(e.status||400,{error:e.status?e.message:'Bad request.'}),true;}
   // Only this seed's own world can be joined through this address.
   if(body?.action==='create'||(body?.action==='join'&&String(body.code||'').toUpperCase()!==fortCodeFor(seed)))return reply(404,{error:'That fort code was not found.'}),true;
   if(m[2]){
    let opened=false;
    const unsubscribe=service.subscribe(body?.token,value=>{
     if(!opened){res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Accel-Buffering':'no'});opened=true;}
     if(res.destroyed)return;if(res.writableLength>4*1024*1024){res.destroy();return;}
     res.write(JSON.stringify(value)+'\n');},()=>res.end());
    res.on('close',unsubscribe);return true;
   }
   reply(200,service.command(body,{ip:req.socket.remoteAddress||'local'}));
  }catch(error){if(!error.status)console.error('Open world fort request failed:',error);reply(error.status||500,{error:error.status?error.message:'The fort server had a problem.'});}
  return true;
 }
 return {handle,tick(){for(const s of services.values())s.tick();},close(){for(const s of services.values())s.close();services.clear();},stats:()=>[...services.entries()].map(([seed,s])=>({seed,...s.stats()}))};
}
