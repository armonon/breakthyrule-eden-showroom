// Minds for the villagers of Thy Valley (valley.html), from a small language model running on this same computer (Ollama).
// The game never needs it: valley-sim.js asks, goes on living, and uses its own rules and written lines if nothing comes.
//
//   const mind = createValleyMind({...}) ; await mind.handle(req, res, url, {readBody, send, ip})   true if it was ours
//   GET  /api/valley/mind          {on, model, waiting}
//   POST /api/valley/mind {kind, data}   {ok, answer, ms, cached} or {ok:false, why}
//
// What may come in: numbers, and words from the game's own lists (names, trades, traits, buildings, events, places). There is
// no field for free text, so nothing a visitor typed can reach the model, and the prompt is always written here.
// What may go out: an answer that fits a schema, then passes `clean`. The game checks it once more and may still refuse it.
// Limits: one question at a time, a short queue, so many a minute for each visitor and for everybody, a time limit, and a
// rest after failures. EDEN_VALLEY_MIND=0 turns it off. EDEN_OLLAMA_URL and EDEN_VALLEY_MODEL change where and what.
import crypto from 'node:crypto';
import fs from 'node:fs';

const game=globalThis;for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim','valley-siege'])await import(`../${f}.js`);
const {TRADES,TRAITS,FACTS,WONDERS,tell}=game.ValleyFolk,{KINDS,LAWS,SIDES}=game.ValleyWorks,{CALLINGS,titles}=game.ValleyLearning,NAMES=new Set(game.ValleySim.NAMES);
const WHERE=new Set(['by the river','near the fire','on the high ground',...SIDES.map(s=>'to the '+s)]),HOW=new Set(['old age','hunger','struck by lightning','dropped from heaven','the sickness','the earth opened','killed by raiders']);
const EVENTS={lightning:'The god struck the ground with lightning right beside you.',miracle:'The god sent down a light that healed everyone standing in it, you too.',quake:'The god shook the earth and split the ground.',plague:'The god sent a sickness on the village.',rain:'The fields were dying of thirst and the god sent rain, on your field, when you asked.',raid:'Raiders attacked the village in the night and took food.',held:'You and the others beat the raiders back.'};
const TOPICS={friend:'that you are glad of their company',grudge:'that you have not forgiven them',love:'your trust in the god',fear:'your fear of the god',doubt:'your doubt that the god is listening',hungry:'being hungry',tired:'being tired',grief:'somebody who died',merry:'a joke about the work',child:'wanting to be grown up'};
// the books on the valley's shelf, from our own copy, so that a day's facts can only name one of those
let BOOKS=new Set();try{BOOKS=new Set(JSON.parse(fs.readFileSync(new URL('../assets/valley/books/index.json',import.meta.url),'utf8')).books.map(b=>(titles.set(b.id,b.title),b.id)));}catch{}
const SAW={rain:'rain came when the field was dying',growth:'trees rose out of the ground in front of them',blessing:'gold light lay on their house',killing:'the god killed someone with lightning',lightning:'lightning fell close by',miracle:'a light came down and healed people',risen:'a dead person got up again',quake:'the ground opened',plague:'the god sent a sickness',hand:'a hand came out of the sky and lifted them',thrown:'the god threw them through the air',answered:'a prayer of theirs was answered',silence:'they prayed and nothing came',forbidden:'the god forbade what they wanted to build',praised:'the god praised their work',warned:'the god warned them'};
const FEELINGS=['awe','gratitude','terror','anger','doubt','grief','pride'];
// words that show a line is about one building and not another
const ABOUT={hut:/\b(hut|huts|house|houses|roof|bed|beds|sleep)/i,farm:/\b(field|fields|grain|crop|crops|sow|bread|harvest)/i,store:/\b(store|stores|granary|barn|storehouse)/i,workshop:/\b(workshop|shed|forge|tools?)\b/i,tower:/\b(tower|lookout|watchtower|watch)\b/i,orchard:/\b(orchard|fruit|apples?)\b/i,table:/\b(table|feast|eat together)\b/i,monument:/\b(stone that|standing stone|monument)\b/i,shrine:/\bshrine\b/i,temple:/\btemple\b/i,wall:/\b(wall|walls|palisade)\b/i,gate:/\bgate\b/i,trap:/\b(trap|traps|pit|pits)\b/i,bridge:/\bbridge\b/i,library:/\b(library|books?|read|reading|shelf|shelves)\b/i};

class Bad extends Error{}
const int=(v,a,b)=>{if(typeof v!=='number'||!Number.isFinite(v))throw new Bad('number');return Math.max(a,Math.min(b,Math.round(v)));};
const one=(v,list)=>{if(typeof v!=='string'||!(list.has?list.has(v):Array.isArray(list)?list.includes(v):Object.hasOwn(list,v)))throw new Bad('word');return v;};
const name=v=>{if(typeof v!=='string'||!(NAMES.has(v)||/^Pilgrim \d{1,6}$/.test(v)))throw new Bad('name');return v;};
const person=p=>{if(!p||typeof p!=='object')throw new Bad('person');return {name:name(p.name),age:int(p.age,3,120),trade:p.trade==='child'?'child':one(p.trade,TRADES),traits:(Array.isArray(p.traits)?p.traits:[]).slice(0,2).map(t=>one(t,TRAITS)),love:int(p.love,0,100),fear:int(p.fear,0,100),doubt:int(p.doubt,0,100)};};
const kindOf=v=>{const [k,t]=String(v).split(':');one(k,KINDS);return KINDS[k].name[int(+(t||1),1,KINDS[k].name.length)-1].toLowerCase();};
function fact(q){one(q?.k,FACTS);const o={k:q.k,a:q.a?name(q.a):'',b:q.b?name(q.b):'',x:'',n:int(+q.n||1,1,99)},x=String(q.x||'');if(x){if(q.k==='died'){const [how,age]=x.split(':');o.x=one(how,HOW)+':'+int(+age||0,0,130);}else if(q.k==='arrived')o.x=one(x,TRADES);else if(q.k==='book'){if(!BOOKS.has(x))throw new Bad('book');o.x=x;}else if(q.k==='calling')o.x=one(x,CALLINGS);else if(q.k==='trial')o.x=one(x,['yes','no']);else if(q.k==='raid')o.x=one(x,SIDES);else if(q.k==='life')o.x=one(x,['monk','mage','demigod','thief','charlatan','vagrant','outcast']);else if(q.k==='found')o.x=one(x,globalThis.ValleySociety.FINDS.map(f=>f.id));else if(q.k==='era')o.x=String(int(+x,0,9));else{kindOf(x);o.x=x;}}return o;}

const feels=p=>[p.love>65?'loves the god':p.love>38?'trusts the god':p.love>15?'is cool towards the god':'has no love for the god',p.fear>45?'is terrified of the god':p.fear>20?'is wary of the god':'',p.doubt>60?'doubts the god is there at all':''].filter(Boolean).join(', ');
const who=p=>`${p.name}, ${p.age} years old, ${p.trade==='child'?'a child':'a '+TRADES[p.trade].name}${p.traits.length?', '+p.traits.join(' and '):''}. ${p.name} ${feels(p)}.`;
const VOICE='You write for a small village in an ancient valley whose god really acts in the world. Plain words, concrete, dry, sometimes funny. No modern things, no slogans, no exclamation marks, no poetry. Speak as the person, never about them. Do not invent events, relatives, deaths or places that were not given to you. Answer with JSON only.';

// Each kind: check the question, write the prompt, describe the answer, check the answer.
const QUESTIONS={
 council:{tokens:80,check(d){const L=d.land||{},o=(Array.isArray(d.options)?d.options:[]).slice(0,3).map((q,i)=>({key:one(q.key,['A','B','C']),kind:q.kind==='upgrade'?'upgrade':one(q.kind,KINDS),name:NAMED.has(q.name)?q.name:(()=>{throw new Bad('building');})(),where:one(q.where,WHERE),by:name(q.by)}));if(!o.length)throw new Bad('options');
   return {head:person(d.head),options:o,land:{people:int(L.people,0,200),beds:int(L.beds,0,400),food:int(L.food,0,5000),wood:int(L.wood,0,5000),stone:int(L.stone,0,5000),day:int(L.day,0,99999),raids:int(L.raids,0,999),laws:(Array.isArray(L.laws)?L.laws:[]).slice(0,3).map(k=>one(k,LAWS))}};},
  prompt(d){const L=d.land,short=L.people-L.beds,need=o=>({hut:short>0?`${short} people have no bed`:'nobody needs a bed',farm:`there is food for ${Math.max(0,Math.round(L.food/Math.max(1,L.people)*1.4))} days`,tower:L.raids?`raiders came ${L.raids} times`:'no raid has ever come',store:`stores hold ${L.food} food, ${L.wood} wood, ${L.stone} stone`,shrine:'there is nowhere to pray',temple:'the god has no house'}[o.kind]||'');
   return `Village council, day ${L.day}. ${L.people} people. The last word goes to ${who(d.head)}\n${L.laws.length?'The god commanded: '+L.laws.map(k=>LAWS[k].name).join('; ')+'.\n':''}What could be built next:\n${d.options.map(o=>`${o.key} = ${o.name} ${o.where}, asked for by ${o.by===d.head.name?d.head.name+' personally':o.by}${need(o)?' ('+need(o)+')':''}`).join('\n')}\nFirst choose one letter, as this person would. Then "say": what ${d.head.name} tells the others about that building, one sentence of at most 15 words, no letter.`;},
  schema:d=>({type:'object',properties:{choice:{type:'string',enum:d.options.map(o=>o.key)},say:{type:'string',maxLength:120}},required:['choice','say']}),
  answer(a,d){const o=d.options.find(q=>q.key===a.choice);if(!o)return null;let say=clean(a.say,120);
   // a speech about some other building than the one chosen is dropped; the choice itself still counts
   if(say){const others=d.options.filter(q=>q!==o&&q.kind!==o.kind&&ABOUT[q.kind]?.test(say));if(others.length&&!(ABOUT[o.kind]?.test(say)))say='';}return {choice:o.key,say:say||''};}},
 reaction:{tokens:70,check:d=>({who:person(d.who),event:one(d.event,EVENTS)}),prompt:d=>`${who(d.who)}\nJust now: ${EVENTS[d.event]}\nWhat does ${d.who.name} feel, and what do they say out loud? One sentence of at most 14 words.`,schema:()=>({type:'object',properties:{feeling:{type:'string',enum:FEELINGS},say:{type:'string',maxLength:110}},required:['feeling','say']}),answer(a){const say=clean(a.say,110);return say&&FEELINGS.includes(a.feeling)?{feeling:a.feeling,say}:null;}},
 aloud:{tokens:50,check:d=>({who:person(d.who),to:name(d.to),topic:one(d.topic,TOPICS)}),prompt:d=>`${who(d.who)}\n${d.who.name} is talking with ${d.to} about ${TOPICS[d.topic]}. Write what ${d.who.name} says: one sentence of at most 13 words.`,schema:()=>SAY(100),answer:a=>{const say=clean(a.say,100);return say?{say}:null;}},
 view:{tokens:60,check:d=>({who:person(d.who),recall:d.recall?one(d.recall,WONDERS):''}),prompt:d=>`${who(d.who)}${d.recall?` Once, ${SAW[d.recall]}.`:` The god has done nothing ${d.who.name} can remember.`}\nWrite what ${d.who.name} thinks about the god, speaking to the god as "you": one or two short sentences, at most 22 words.`,schema:()=>SAY(150),answer:a=>{const say=clean(a.say,150);return say?{say}:null;}},
 chronicle:{tokens:110,check:d=>{const f=(Array.isArray(d.facts)?d.facts:[]).slice(0,4).map(fact);if(!f.length)throw new Bad('facts');return {day:int(d.day,0,99999),people:int(d.people,0,200),facts:f};},prompt:d=>`The village keeps a book. Today was day ${d.day}; ${d.people} people live here. What happened:\n${d.facts.map(f=>'- '+tell(f)).join('\n')}\nWrite today's entry: two or three short sentences, at most 45 words. Use only these facts and names. Add no event, reason or detail that is not listed. Dry and human.`,schema:()=>SAY(300),
  answer(a,d){const say=clean(a.say,320);if(!say)return null;// names that were not in the facts mean it made something up
   const known=new Set(d.facts.flatMap(f=>[f.a,f.b]));for(const n of NAMES)if(!known.has(n)&&new RegExp(`\\b${n}\\b`).test(say))return null;return {say};}}};
const SAY=n=>({type:'object',properties:{say:{type:'string',maxLength:n}},required:['say']}),NAMED=new Set(Object.values(KINDS).flatMap(k=>k.name).concat('Better building'));

// Letters, plain punctuation, no links, no talk of models, nothing coarse. null means: use the written line.
const COARSE=/\b(f+u+c+k|sh[i1]t|bitch|cunt|whore|slut|rape|nazi|nigg|fag|penis|vagina|porn|sex|suicide|kill (your|my)self)/i,MODERN=/\b(ai|json|model|assistant|prompt|option|language model|computer|phone|internet|player|game|simulation|schema)\b/i;
export function clean(t,n){if(typeof t!=='string')return null;t=t.replace(/[“”"]/g,'').replace(/[‘’]/g,"'").replace(/[—–]/g,',').replace(/\s+/g,' ').replace(/!+/g,'.').trim();if(t.length<4)return null;if(/[^\p{L}\p{N} .,;:'?()-]/u.test(t)||/https?|www\.|\.(com|net|org)/i.test(t)||COARSE.test(t)||MODERN.test(t))return null;
 if(t.length>n){const cut=t.slice(0,n),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('? '));if(end<12)return null;t=cut.slice(0,end+1);}else if(!/[.?]$/.test(t))t=/[,;:]$/.test(t)?null:t+'.';return t&&t[0].toUpperCase()+t.slice(1);}
// Things a line may only mention when the question did. A small model likes to add a flood or a dead wife; nobody in the
// valley may remember what never happened.
const CLAIMS=[/\b(flood|floods|flooded|drown\w*)\b/i,/\b(rain|rains|rained|storm|storms)\b/i,/\b(lightning|thunder|struck|strike|strikes|bolt)\b/i,/\b(quake|earthquake|shook|shake|shakes|ground opened|split)\b/i,/\b(plague|sick|sickness|ill|illness|fever|disease|cough\w*)\b/i,/\b(fires?|burn|burns|burned|burnt|ash|ashes|flames?)\b/i,
 /\b(die|dies|died|dead|death|deaths|dying|grave|graves|buried|bury|kill|kills|killed|murder\w*|corpse|bones)\b/i,/\b(wife|husband|widow|married|marry|wedding)\b/i,/\b(son|sons|daughter|daughters|baby|child|children|kids|mother|father|brother|sister)\b/i,/\b(raid|raids|raider|raiders|attack\w*|bandits?|enem\w+|wolf|wolves)\b/i,/\b(stole|steal|stolen|thief|took my|take my|ruin|ruins|ruined|destroy\w*|broke|broken)\b/i,/\b(king|queen|priest|soldiers?|army|war|sword|swords|ship|ships|gold|coin|coins|money)\b/i];
export const invents=(say,prompt)=>CLAIMS.some(c=>c.test(say)&&!c.test(prompt));
export function ask(kind,data){const q=Object.hasOwn(QUESTIONS,kind)?QUESTIONS[kind]:null;if(!q)throw new Bad('kind');const d=q.check(data||{});return {d,prompt:q.prompt(d),schema:q.schema(d),tokens:q.tokens,heat:kind==='chronicle'?.35:kind==='view'?.55:.75,read(a){const r=a&&typeof a==='object'?q.answer(a,d):null;if(r?.say&&invents(r.say,q.prompt(d)+(TOPICS[d.topic]===TOPICS.grief?' dead':''))){if(kind!=='council')return null;r.say='';}return r;}};}

export function createValleyMind({url=process.env.EDEN_OLLAMA_URL||'http://127.0.0.1:11434',model=process.env.EDEN_VALLEY_MODEL||'qwen3.5:4b-q4_K_M',enabled=process.env.EDEN_VALLEY_MIND!=='0',get=globalThis.fetch,clock=Date.now,timeout=12000,perMinute=14,perMinuteAll=30,queueMax=5}={}){
 const cache=new Map(),hits=new Map();let all=[],chain=Promise.resolve(),waiting=0,failures=0,restUntil=0,known={on:false,at:-1e12};const total={asked:0,answered:0,cached:0,refused:0,failed:0};
 let probe=null;
 async function on(){if(!enabled||clock()<restUntil)return false;if(clock()-known.at<60000)return known.on;// everybody who asks while it is being looked up waits for the same look
  return probe??=(async()=>{let ok=false;try{const r=await get(url+'/api/tags',{signal:AbortSignal.timeout(1500)}),j=await r.json();ok=!!j.models?.some(m=>m.name===model);}catch{}known={on:ok,at:clock()};probe=null;return ok;})();}
 function allowed(ip){const t=clock(),since=t-60000;all=all.filter(x=>x>since);const mine=(hits.get(ip)||[]).filter(x=>x>since);if(mine.length>=perMinute||all.length>=perMinuteAll){hits.set(ip,mine);return false;}mine.push(t);all.push(t);hits.set(ip,mine);if(hits.size>500)for(const [k,v] of hits)if(!v.some(x=>x>since))hits.delete(k);return true;}
 async function think(q){const r=await get(url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(timeout),body:JSON.stringify({model,stream:false,think:false,keep_alive:'10m',format:q.schema,options:{temperature:q.heat,num_predict:q.tokens,num_ctx:2048},messages:[{role:'system',content:VOICE},{role:'user',content:q.prompt}]})});if(!r.ok)throw Error('model '+r.status);return JSON.parse((await r.json()).message.content);}
 // One question at a time. Whoever would wait behind too many is told so at once, and the game carries on alone.
 async function answer(kind,data,ip=''){
  const q=ask(kind,data),key=crypto.createHash('sha1').update(q.prompt).digest('hex'),hit=cache.get(key);if(hit&&clock()-hit.at<600000){total.cached++;return {ok:true,answer:hit.a,ms:0,cached:true};}
  if(!await on())return {ok:false,why:'off'};if(waiting>=queueMax){total.refused++;return {ok:false,why:'busy'};}if(!allowed(ip)){total.refused++;return {ok:false,why:'limit'};}
  waiting++;total.asked++;const asked=clock(),turn=chain.then(async()=>{if(clock()-asked>timeout)return {ok:false,why:'busy'};const t=clock();let raw;try{raw=await think(q);failures=0;}catch{total.failed++;if(++failures>=3){restUntil=clock()+60000;failures=0;}return {ok:false,why:'slow'};}
   const a=q.read(raw);if(!a){total.refused++;return {ok:false,why:'unfit'};}total.answered++;cache.set(key,{a,at:clock()});if(cache.size>300)cache.delete(cache.keys().next().value);return {ok:true,answer:a,ms:clock()-t,cached:false};});
  chain=turn.catch(()=>{});try{return await turn;}finally{waiting--;}}
 async function handle(req,res,address,{readBody,send,ip}){if(address.pathname!=='/api/valley/mind')return false;const json=(s,v)=>send(res,s,JSON.stringify(v),{'Content-Type':'application/json'});
  if(req.method==='GET'){json(200,{on:await on(),model:enabled?model:'',waiting});return true;}if(req.method!=='POST'){json(405,{ok:false,why:'method'});return true;}
  let body;try{body=JSON.parse(await readBody(req,6000));}catch(e){json(e.status||400,{ok:false,why:'bad'});return true;}try{json(200,await answer(body?.kind,body?.data,ip));}catch(e){if(!(e instanceof Bad))throw e;json(400,{ok:false,why:'bad'});}return true;}
 return {handle,answer,on,total,get waiting(){return waiting;}};
}
