// The One World: what somebody there imagines, from the language model on this computer (Ollama). The simulation says who
// wants to build what and why (one-world-sim.js wish()); the model answers with a name and a list of simple solids. None of
// it is trusted: one-world-shape.js work() clamps every number and lets down anything that floats. With no model, or a slow
// one, the wish runs out of time and the simulation dreams the landmark up itself, so the world never waits.
// Local and free; never a paid service. EDEN_ONE_WORLD_MIND=0 turns it off; EDEN_OLLAMA_URL and EDEN_ONE_WORLD_MODEL change it.
await import('../one-world-shape.js');
const {OneWorldShape:G}=globalThis;
const SOLIDS=G.SOLIDS,num={type:'number'};
const FORMAT={type:'object',required:['name','what','why','parts'],properties:{name:{type:'string'},what:{type:'string'},why:{type:'string'},parts:{type:'array',minItems:7,maxItems:22,items:{type:'object',required:['solid','x','y','z','w','h','d','material','colour'],properties:{solid:{type:'string',enum:SOLIDS},x:num,y:num,z:num,w:num,h:num,d:num,turn:num,material:{type:'string',enum:G.MATS},colour:{type:'string'}}}}}};
export function ask(q){
  const r=q.limit.r,h=q.limit.h;
  return [{role:'system',content:'You are the imagination of one person in a small invented world. You design one landmark for their town, as a list of simple solids that a builder stacks. Invent something with a clear silhouette that nobody has seen before, that fits its purpose. It must not copy a real building, a real place, a brand, a religion or anything from a film or game. Answer only with the JSON.'},
    {role:'user',content:`${q.by}, a ${q.job} of ${q.town} (${q.people} people, year ${q.year}), who ${q.likes}, wants to build ${q.what}, ${q.why}.${q.style?` Houses there look like this: ${q.style}.`:''}${q.arts.length?` Lately they have found ${q.arts.join(', ').toLowerCase()}.`:''}${q.others.length?` Landmarks already standing: ${q.others.join('; ')}. Make this one different.`:''}
Metres. x and z are the middle of a part, from -${r} to ${r}; y is its underside, 0 is the ground; w, h, d are its size across, up and deep. Nothing higher than ${h}. Every part stands on the ground or on another part. Use 9 to 18 parts, at least three kinds of solid, big ones first, repeated around the middle where that helps. Materials allowed: ${['timber','clay',...q.limit.mats].join(', ')}. colour is a hex like "c8a06a". ring and arch stand upright.
name: two to four words, a proper name. what: what people do there, under 14 words. why: why ${q.by} wanted it, under 24 words, starting with "because" or "so that" or "for".`}];
}
export function createOneWorldMind({url=process.env.EDEN_OLLAMA_URL||'http://127.0.0.1:11434',model=process.env.EDEN_ONE_WORLD_MODEL||'gemma4:12b',on=process.env.EDEN_ONE_WORLD_MIND!=='0',get=globalThis.fetch,timeout=14*60000}={}){
  let busy=false,made=0,failed=0,rest=0;
  async function imagine(q){
    if(!on||busy||Date.now()<rest)return null;busy=true;
    try{
      const r=await get(url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(timeout),body:JSON.stringify({model,stream:false,think:false,keep_alive:'30s',format:FORMAT,options:{temperature:1,num_predict:2600,num_ctx:4096},messages:ask(q)})});
      if(!r.ok)throw Error('model '+r.status);
      const raw=JSON.parse((await r.json()).message.content);if(!G.work(raw,q.limit))throw Error('nothing that stands');made++;return raw;
    }catch(e){failed++;rest=Date.now()+10*60000;console.warn('One World: nobody could imagine it this time:',e.message);return null;}
    finally{busy=false;}
  }
  return {imagine,state:()=>({on,busy,made,failed})};
}
