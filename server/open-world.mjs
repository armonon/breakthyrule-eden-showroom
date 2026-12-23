// The server's side of the open world. It runs the very same generator file the browser runs (world-chunks.js),
// so both agree on every hill, road and building without sending the map. What it keeps on disk is only the
// differences players made (buildings knocked down so far), one small file per world, written crash-safely.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const base=new URL('../',import.meta.url);
export const openWorldFiles=['world-chunks.js','open-world-config.js','night-layout.json'];
export class OpenWorldError extends Error{constructor(status,message){super(message);this.status=status;}}

export function loadOpenWorldRuntime(){
 const scope=vm.createContext({});scope.globalThis=scope;
 for(const file of ['world-chunks.js','open-world-config.js'])vm.runInContext(fs.readFileSync(new URL(file,base),'utf8'),scope,{filename:file});
 const layout=JSON.parse(fs.readFileSync(new URL('night-layout.json',base),'utf8'));
 const revision=crypto.createHash('sha256').update(openWorldFiles.map(f=>fs.readFileSync(new URL(f,base))).reduce((a,b)=>Buffer.concat([a,b]))).digest('hex').slice(0,16);
 const generators=new Map();
 function generator(seed){let g=generators.get(seed);if(!g){g=scope.createWorldGenerator(scope.openWorldOptions(layout,seed));generators.set(seed,g);if(generators.size>8)generators.delete(generators.keys().next().value);}return g;}
 return {revision,layout,generator,core:scope.openWorldCore};
}
// A short fingerprint of a chunk. The page computes the same one; if they differ, the two sides are out of step.
export function chunkFingerprint(data){let h=2166136261;const eat=v=>{h^=v;h=Math.imul(h,16777619);};
 for(let i=0;i<data.heights.length;i+=7)eat(Math.round(data.heights[i]*1000)|0);
 for(const b of data.buildings){eat(Math.round(b.x0*100)|0);eat(Math.round(b.z1*100)|0);eat(Math.round(b.top*100)|0);}
 for(const p of data.props)eat(Math.round(p.x*100)|0);eat(data.roads.length);eat(data.sites.length);return (h>>>0).toString(16);}

const KEY=/^-?\d{1,7},-?\d{1,7}$/,MAX_CHUNKS=4000,MAX_GONE=64;
// Checking a change means generating its chunk, about 15 ms each. Over HTTP that work is bounded: so many new chunks in
// one request, so many a minute for one visitor, one request at a time, a chunk and then a pause as long as it took, so
// the games on this server keep running. Chunks that hold nothing new are not generated at all.
const MAX_NEW=300,PER_MINUTE=600,MAX_WAITING=8,MAX_OPEN=64;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
// allowReset: wiping a whole world (DELETE) is for local testing only; on a shared server anybody could undo everyone's work.
export function createOpenWorldService({directory=null,runtime=loadOpenWorldRuntime(),allowReset=process.env.EDEN_OPEN_WORLD_RESET==='1'}={}){
 if(directory)fs.mkdirSync(directory,{recursive:true,mode:0o700});
 const worlds=new Map();
 const file=seed=>path.join(directory,'world-'+seed+'.json');
 const parseSeed=value=>{const seed=Number(value);if(!Number.isInteger(seed)||Math.abs(seed)>2147483647)throw new OpenWorldError(400,'Unknown world.');return seed;};
 function open(seed){
  let w=worlds.get(seed);if(w)return w;w={seed,version:0,edits:{},at:{},resetAt:0};
  if(directory&&fs.existsSync(file(seed))){const stat=fs.statSync(file(seed));if(stat.size>8*1024*1024)throw new OpenWorldError(500,'World file is too large.');
   const saved=JSON.parse(fs.readFileSync(file(seed),'utf8'));if(saved.seed===seed&&saved.edits&&typeof saved.edits==='object'){w.version=saved.version|0;w.edits=saved.edits;w.resetAt=Math.min(w.version,saved.resetAt|0);
    // Older files have no per-chunk versions: count every chunk as changed at the current version (a full answer at worst).
    for(const k of Object.keys(w.edits))w.at[k]=Math.min(w.version,(saved.at&&saved.at[k])|0||w.version);}}
  worlds.set(seed,w);
  // Worlds nobody changed, or that are safe on disk, are read again when somebody asks.
  if(worlds.size>MAX_OPEN)for(const [k,q] of worlds)if(k!==seed&&(directory||!q.version)){worlds.delete(k);break;}
  return w;
 }
 function persist(w){if(!directory)return;const target=file(w.seed),temporary=target+'.'+process.pid+'.tmp';let fd;
  try{fd=fs.openSync(temporary,'w',0o600);fs.writeFileSync(fd,JSON.stringify({seed:w.seed,version:w.version,revision:runtime.revision,resetAt:w.resetAt,at:w.at,edits:w.edits}));fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temporary,target);}
  finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(temporary))fs.unlinkSync(temporary);}}
 // since: the version a client already has. It then gets only the chunks changed after it (partial:true); a client
 // from before the last reset, or from the future (a server that lost its file), gets the whole world again.
 function view(w,since=null){
  if(!Number.isInteger(since)||since<w.resetAt||since>w.version)return {seed:w.seed,version:w.version,revision:runtime.revision,edits:w.edits};
  const edits={};for(const k of Object.keys(w.edits))if((w.at[k]|0)>since)edits[k]=w.edits[k];
  return {seed:w.seed,version:w.version,revision:runtime.revision,since,partial:true,edits};
 }
 const sinceOf=v=>v===null||v===undefined||v===''?null:Number(v);
 function read(seedValue,since=null){return view(open(parseSeed(seedValue)),sinceOf(since));}
 // Adds differences. Only buildings the generator really put in that chunk can be knocked down, so a client cannot
 // invent state; and merging is add-only, so a stale client can never undo someone else's change.
 function merge(seedValue,edits,since=null){
  const seed=parseSeed(seedValue),todo=changes(seed,edits);
  for(const c of todo)check(seed,c);
  return apply(seed,todo,since);
 }
 // The same, spread out in time. `spend` is called with the number of chunks before any is generated and may refuse.
 let turn=Promise.resolve(),waiting=0;
 async function mergeGently(seedValue,edits,since,spend,gone=()=>false){
  const seed=parseSeed(seedValue),todo=changes(seed,edits);
  if(todo.length>MAX_NEW)throw new OpenWorldError(413,'Too many changes at once.');
  if(todo.length){
   if(waiting>=MAX_WAITING)throw new OpenWorldError(503,'The world server is busy. Try again shortly.');
   spend(todo.length);waiting++;
   const mine=turn.then(async()=>{for(const c of todo){if(gone())throw new OpenWorldError(400,'The request ended.');const t=performance.now();check(seed,c);await pause(performance.now()-t);}});
   turn=mine.catch(()=>{});try{await mine;}finally{waiting--;}
  }
  return apply(seed,todo,since);
 }
 // What a request adds to a world: [{k, ids}], its form checked, nothing generated yet.
 function changes(seed,edits){
  const w=open(seed);
  if(!edits||typeof edits!=='object'||Array.isArray(edits))throw new OpenWorldError(400,'Bad request.');
  const keys=Object.keys(edits);if(keys.length>MAX_CHUNKS)throw new OpenWorldError(413,'Too many changes.');
  const todo=[];
  for(const k of keys){
   if(!KEY.test(k))throw new OpenWorldError(400,'Bad chunk.');const gone=edits[k]?.gone;if(!Array.isArray(gone)||gone.length>MAX_GONE)throw new OpenWorldError(400,'Bad change.');
   if(gone.some(id=>typeof id!=='string'))throw new OpenWorldError(409,'That building is not in this world.');
   const have=new Set(w.edits[k]?.gone||[]),ids=gone.filter(id=>!have.has(id));if(ids.length)todo.push({k,ids});
  }
  return todo;
 }
 function check(seed,{k,ids}){const [cx,cz]=k.split(',').map(Number),real=new Set(runtime.generator(seed).chunk(cx,cz).buildings.map(b=>b.id));
  for(const id of ids)if(!real.has(id))throw new OpenWorldError(409,'That building is not in this world.');}
 // Checked in full before anything is applied: a request refused halfway leaves the world as it was.
 function apply(seed,todo,since){
  const w=open(seed),touched=[];
  for(const {k,ids} of todo){const have=new Set(w.edits[k]?.gone||[]),n=have.size;for(const id of ids)have.add(id);if(have.size>n)touched.push([k,{gone:[...have].sort()}]);}
  if(Object.keys(w.edits).length+touched.filter(([k])=>!w.edits[k]).length>MAX_CHUNKS)throw new OpenWorldError(413,'This world is full.');
  if(touched.length){w.version++;for(const [k,e] of touched){w.edits[k]=e;w.at[k]=w.version;}persist(w);}return view(w,sinceOf(since));
 }
 // Chunks generated for each visitor in the last minute.
 const spent=new Map();
 function spendFor(ip){return n=>{const now=Date.now();for(const [k,b] of spent)if(now>=b.until)spent.delete(k);
  const b=spent.get(ip)||{n:0,until:now+60e3};if(b.n+n>PER_MINUTE)throw new OpenWorldError(429,'Slow down a little.');b.n+=n;spent.set(ip,b);};}
 function reset(seedValue){const w=open(parseSeed(seedValue));if(Object.keys(w.edits).length){w.edits={};w.at={};w.version++;w.resetAt=w.version;persist(w);}return view(w);}
 // What the server believes about a place: used to check a player's reported position against the same world.
 function ground(seedValue,x,z){const seed=parseSeed(seedValue);if(!Number.isFinite(x)||!Number.isFinite(z))throw new OpenWorldError(400,'Bad position.');return runtime.generator(seed).surface(x,z);}
 function chunk(seedValue,cx,cz){const seed=parseSeed(seedValue);if(!Number.isInteger(cx)||!Number.isInteger(cz))throw new OpenWorldError(400,'Bad chunk.');const w=open(seed),data=runtime.generator(seed).chunk(cx,cz,w.edits[cx+','+cz]);
  return {fingerprint:chunkFingerprint(data),buildings:data.buildings.length,down:data.rubble.length,trees:data.props.length,roads:data.roads.length,sites:data.sites.map(s=>s.id)};}
 // The solid boxes of the buildings still standing near (x, z): a shared siege's attackers walk round them.
 function buildingBoxes(seedValue,x,z,r){const seed=parseSeed(seedValue),w=open(seed),gen=runtime.generator(seed),C=gen.CHUNK,out=[];
  for(let cx=Math.floor((x-r)/C);cx<=Math.floor((x+r)/C);cx++)for(let cz=Math.floor((z-r)/C);cz<=Math.floor((z+r)/C);cz++)for(const b of gen.chunk(cx,cz,w.edits[cx+','+cz]).buildings){
   out.push([b.x0,b.base-3,b.z0,b.x1,b.top,b.z1]);if(b.tier)out.push([b.tier.x0,b.top-.1,b.tier.z0,b.tier.x1,b.tier.top,b.tier.z1]);if(b.hut)out.push([b.hut.x0,b.top-.1,b.hut.z0,b.hut.x1,b.hut.top,b.hut.z1]);}
  return out;}
 // A reported move is believable if it stays above the ground, outside every solid box, and within running speed.
 function validPose(seedValue,a,b,dt){
  const seed=parseSeed(seedValue);for(const p of [a,b])if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))return false;
  if(!(dt>0)||dt>1)return false;if(Math.hypot(b.x-a.x,b.z-a.z)>Math.max(.6,dt*24))return false;
  const gen=runtime.generator(seed),w=open(seed),core=gen.core,inCore=core&&b.x>core.minX&&b.x<core.maxX&&b.z>core.minZ&&b.z<core.maxZ;
  if(inCore)return b.y>-.2;                                   // the district has its own authority (expedition-world.js)
  if(b.y<gen.surface(b.x,b.z)-.5)return false;
  const cx=Math.floor(b.x/gen.CHUNK),cz=Math.floor(b.z/gen.CHUNK);
  for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)for(const [wx,wz,ww,wd,top] of gen.colliders(gen.chunk(x,z,w.edits[x+','+z])).walls)
   if(Math.abs(b.x-wx)<ww/2-.05&&Math.abs(b.z-wz)<wd/2-.05&&b.y<top-.3)return false;
  return true;
 }
 // HTTP: GET /api/open-world/<seed>[?since=V], PUT {edits[,since]}, DELETE; GET /api/open-world/<seed>/chunk/<cx>,<cz>. Returns false if the path is not ours.
 async function handle(req,res,url,readBody,ip='local'){
  const m=/^\/api\/open-world\/(-?\d{1,10})(?:\/chunk\/(-?\d{1,7}),(-?\d{1,7}))?$/.exec(url.pathname);if(!m)return false;
  const reply=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  try{
   if(m[2]!==undefined){if(req.method!=='GET')throw new OpenWorldError(405,'Method not allowed.');spendFor(ip)(1);reply(200,chunk(m[1],+m[2],+m[3]));}
   else if(req.method==='GET')reply(200,read(m[1],url.searchParams.get('since')));
   else if(req.method==='PUT'){let body;try{body=JSON.parse(await readBody(req,512*1024));}catch(e){throw e.status?e:new OpenWorldError(400,'Bad request.');}reply(200,await mergeGently(m[1],body?.edits,body?.since,spendFor(ip),()=>!!res.destroyed));}
   else if(req.method==='DELETE'){if(!allowReset)throw new OpenWorldError(403,'Resetting a shared world is turned off on this server.');reply(200,reset(m[1]));}
   else throw new OpenWorldError(405,'Method not allowed.');
  }catch(error){if(!error.status)console.error('Open world request failed:',error);reply(error.status||500,{error:error.status?error.message:'The world server had a problem.'});}
  return true;
 }
 return {read,merge,reset,ground,chunk,buildingBoxes,validPose,handle,runtime,revision:runtime.revision,stats:()=>({worlds:worlds.size})};
}
