// Build a local passage index from the original area headings and the shared Archive edition.
import {proof} from './proof.mjs'
import fs from 'node:fs'
import {edition} from './edition.mjs'
const read=f=>fs.readFileSync(f,'utf8')
const groups=[...read('../../knowledge/areas.html').matchAll(/href="areas\/([^/]+)\/"[^>]*>.*?class="cd">([^<]+)</g)].map(m=>[m[1],m[2].replaceAll('&amp;','&').replaceAll('&#x27;',"'").split(' · ')])
const keys=[
'secret societ|freemason','mystery school|ancient mysteries|eleusinian','initiation|initiatory|ritual','rosicruc|alchemical brother','masonic|fraternal symbol',
'lost city|forgotten cit|ruined cit|nineveh|ancient cit','buried cit|excavat','underground|subterranean','ancient librar|library of|libraries','deserted cit|ancient capital|abandoned cit',
'historical myster|historical enigma','ancient civil|civilisation|civilization','tartaria|tartary|tartar empire','atlantis|atlantean|legendary land','historical myster|unsolved|mysterious death',
'ancient architecture|architecture','world.s fair|international exhibition|great exhibition','ruined building|ruined temple|ancient ruins','historic building|old building|old house','ancient map|old map|cartograph|maps|survey of|map of',
'invention|inventor','engineering|aqueduct|machines','electricity|electrical|galvanism|voltaic|electric current|electro.magnet','automata|automaton|mechanical figure','airship|flying machine|balloon|aviation',
'sun myth|solar myth|sun.god|sun worship','temple of the sun|sun.temple|solar temple|temple.{1,60}sun|sun.{1,60}temple','gaz.{1,20}sun|look.{1,20}at the sun|sun worship','astronom|heliacal','solstic|equinox',
'geometr|sacred proportion','sacred building|temple|sanctuary','cathedral|church symbol','labyrinth|maze','megalith|stone circle|stonehenge',
'interpretation of dream|interpret.{1,24}dream|dream.{1,24}interpret','lucid dream|this is only a dream|know.{1,18}I am dreaming|while still dreaming|consciously control dreaming|control of dreams','dream diary|dream journal|record.{1,18}dream|dream.{1,18}record','incubation.{1,80}temple|incubation.{1,80}sanctuar|incubation.{1,80}dream|sleep.{1,32}temple|temple.{1,32}sleep','sleep.{1,40}spirit|dream.{1,30}folklore|sleep.{1,30}soul',
'gardening|gardens?\\b','vegetable garden|cultivation|planting','seed.{1,40}keep|keep.{1,40}seed|seed.{1,40}save|seed corn','permaculture|soil fertility|rotation of crops|companion planting|intercropping','herb',
'fasting|abstinence','nutrition|nourishment','ferment|yeast|brewing|leaven|wine.press','preserv.{1,24}food|dried meat|drying corn|salting','sleep|resting',
'habit','self.knowledge|introspection|self.conscious','psycholog','philosoph','diary|journal',
'symbol|emblem','apocryph|scripture','mytholog','grimoire|occult|esoteric','alchemy|alchemist',
'currency|bank notes|paper money|coinage','propaganda|public opinion|political pamphlet','hypnot|mesmer|mental control','newspaper|printing press','political|government']
const corpus=[]
for(const {slug} of JSON.parse(read('../data/reading/index.json')).books){
 const d=proof(edition(JSON.parse(read('../data/reading/'+slug+'.json'))))
 d.chapters.forEach((ch,c)=>ch.b.forEach(([type,s],b)=>{
  if(type==='p'&&s.length>60)corpus.push({slug,c,b,s,area:d.areaId})
 }))
}
const avg=corpus.reduce((a,p)=>a+p.s.length,0)/corpus.length
let id=0
const result=Object.fromEntries(groups.map(([area,names])=>[area,names.map(name=>{
 const pattern=keys[id++],scores=new Map()
 for(const term of pattern.split('|')){
  const re=new RegExp('\\b(?:'+term+')[a-z]*','gi'),hits=[]
  for(const p of corpus){const found=p.s.match(re);if(found)hits.push([p,found])}
  const weight=Math.log(1+(corpus.length-hits.length+.5)/(hits.length+.5))
  for(const [p,found] of hits){
   const current=scores.get(p)||{score:0,words:[]}
   current.score+=weight*found.length*2.2/(found.length+1.2*(.25+.75*p.s.length/avg))*(p.area===area?1.6:1)
   current.words.push(found[0]);scores.set(p,current)
  }
 }
 const refs=[],used=new Map()
 for(const [p,v] of [...scores].sort((a,b)=>b[1].score-a[1].score)){
  if(!used.has(p.slug)&&used.size>=14||used.get(p.slug)>=8)continue
  used.set(p.slug,(used.get(p.slug)||0)+1)
  refs.push([p.slug,p.c,p.b,v.words])
 }
 if(!refs.length)console.log('No matches',name)
 return {name,refs}
})]))
if(id!==65||groups.length!==13)throw Error('Check headings '+id)
// Offline retrieval model. Only ranked source references ship to the browser.
const docs=new Map(),parts=[],cache=process.env.EMBED_CACHE
const vectors=new Map(cache&&fs.existsSync(cache)?read(cache).trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)):[])
const embed=text=>{if(!vectors.has(text))docs.set(text,null);return text}
const entries=JSON.parse(read('../data/reading/index.json')).books
const volumes=entries.map(e=>proof(edition(JSON.parse(read('../data/reading/'+e.slug+'.json')))))
for(const [i,d] of volumes.entries())d.chapters.forEach((ch,c)=>{
 const b=ch.b.findIndex(([tag,s])=>tag==='p'&&s.length>125)
 if(b>=0)parts.push({i,c,b,text:embed('search_document: '+ch.t+' '+ch.b[b][1].slice(0,480))})
})
for(const t of Object.values(result).flat()){
 t.q=embed('search_query: '+t.name)
 t.rows=t.refs.map(([slug,c,b,w])=>{
  const d=volumes.find(x=>x.slug===slug),ch=d.chapters[c],s=ch.b[b][1],start=Math.max(0,s.toLowerCase().indexOf(w[0].toLowerCase())-220)
  return embed('search_document: '+ch.t+' '+s.slice(start,start+670))
 })
}
const evidence=new Map()
for(const t of Object.values(result).flat())t.refs.forEach((r,i)=>evidence.set(r,t.rows[i]))
const pending=[...docs.keys()]
console.log('embedding',pending.length)
for(let i=0;i<pending.length;i+=12){
 const input=pending.slice(i,i+12)
 const res=await fetch('http://127.0.0.1:18977/v1/embeddings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input})})
 const {data}=await res.json()
 if(data?.length!==input.length)throw Error('local embedding server unavailable')
 for(const {index,embedding} of data){
  vectors.set(input[index],embedding)
  if(cache)fs.appendFileSync(cache,JSON.stringify([input[index],embedding])+'\n')
 }
 if(i%240===0)console.log(i)
}
const sim=(a,b)=>{let v=vectors.get(a),w=vectors.get(b),sum=0;for(let i=0;i<v.length;i++)sum+=v[i]*w[i];return sum}
for(const t of Object.values(result).flat()){
 const ranked=t.refs.map((r,i)=>({r,n:sim(t.q,t.rows[i]),i})).sort((a,b)=>b.n-a.n)
 console.log(t.name,ranked.map(({r,n})=>r[0].split('-')[0]+':'+n.toFixed(2)).slice(0,5).join(' '))
 t.ranked=ranked;delete t.rows;delete t.q
}
const all=Object.values(result).flat()
const sourceMap={}
for(const [area,group] of Object.entries(result))for(const t of group){
 const cutoff=Math.max(/^(Early Electricity|Fermentation)$/.test(t.name)?.52:.59,(t.ranked[0]?.n||0)-.08)
 const selected=new Map(),more=[]
 for(const {r,n} of t.ranked){
  const [slug,c,b,w]=r,d=volumes.find(d=>d.slug===slug)
  const text=d.chapters[c].b[b][1]
  if(t.name==='Early Electricity'&&(!/current|conduct|electro|circuit|battery|volta|amp[eè]re|galvan|discharge|friction|lightning|leyden/i.test(text)||/ghost|haunt|hypothesis of electricity|Proteus-force|new formulation of conceptions/i.test(text)))continue
  if(t.name==='Historical Maps'&&/dream|apparition/i.test(d.chapters[c].t+' '+text))continue
  if(t.name==='Cathedral Symbolism'&&/dream/i.test(d.chapters[c].t))continue
  if(t.name==='Fermentation'&&(!/food|bread|fruit|drink|sour|milk|yeast|beer|brew|grain|cider|vinegar|wine|liquor|malt|leaven/i.test(text)||/metallic|transmut|burning ground|hay.stack|court for fermentation/i.test(text+' '+d.chapters[c].t)))continue
  if(t.name==='Sun Temples'&&!/sun[- ]temple|temple of the sun|solar temple/i.test(text))continue
  if(t.name==='Dream Journals'&&(!/\b(?:records?|recording|recorded|journal|diary|notebook)\b/i.test(text)||/novel|unrecorded|records similar/i.test(text)))continue
  if(t.name==='Airships & Early Aviation'&&/nocturnal|dream|toy balloon/i.test(text))continue
  if(t.name==='Herbs'&&!/\bherbs?\b/i.test(text))continue
  if(t.name==='Herbs'&&!/medicin|garden|plant|remed|healing|herbal|cultivat|physic|kitchen|leaves/i.test(text))continue
  if(t.name==='Historical Maps'&&!/ancient|centur|early|histor|old|survey|geograph|chart|atlas|cartograph/i.test(text))continue
  if(t.name==='Sacred Geometry'&&!/sacred|temple|mystic|divine|religio|symbol|church|cathedral|ritual|mason/i.test(text))continue
  if(t.name==='Cathedral Symbolism'&&!/symbol|emblem|signif|allegor/i.test(text))continue
  if(text===text.toUpperCase()||text.length<105||/\bVol\. .{1,10}p\. [0-9]+/.test(text))continue
  if(t.name==='Ancient Astronomy'&&(!/star|solar|sun|egypt|planets?|ancient|moon/i.test(text)||text.length<150))continue
  if((n<cutoff&&!(n>.53&&d.areaId===area&&/Sleep & Rest|Heritage Gardening|Forgotten Cities|Underground Worlds|Lost Architecture|Mystery Schools/.test(t.name)))||/Maize Hill/i.test(d.chapters[c].b[b][1]))continue
  if(t.name==='Heritage Gardening'&&d.areaId!==area)continue
  if(t.name==='Dream Temples'&&!/temple|shrine|sanctuar/i.test(d.chapters[c].b[b][1]))continue
  const direct=w.some(term=>term.toLowerCase()===t.name.toLowerCase()||term.toLowerCase()===t.name.toLowerCase().replace(/s$/,''))||d.title.toLowerCase().includes(t.name.toLowerCase())
  r[3]=[...new Set(w.filter(x=>x.length<=40).sort((a,b)=>a.length-b.length))].slice(0,2)
  r.push(direct?'Direct match':n>=.65?'Related passage':'Historical context')
  if(!r[3].length)continue
  if(!selected.has(slug))selected.set(slug,r)
  else if(selected.has(slug)&&!more.some(x=>x[0]===slug)&&n>=.64)more.push(r)
 }
 t.refs=[...selected.values()].sort((a,b)=>Number(b[0]==='hamilton-incubation'&&t.name==='Dream Temples')-Number(a[0]==='hamilton-incubation'&&t.name==='Dream Temples')).concat(more)
 const useful=r=>{
  if(t.name==='Dream Journals'&&r[3].some(w=>/record of a long dream/i.test(w)))return 8
  if(t.name==='Lucid Dreaming'&&r[3].includes('consciously control dreaming'))return 8
  const [slug,c,b]=r,d=volumes.find(d=>d.slug===slug),text=d.chapters[c].b[b][1]
  if(t.name==='Early Electricity'&&/current[s]? of electricity|voltaic|galvanism/i.test(text))return 9
  return (text.length>145&&text.length<660&&/[.!?”]$/.test(text)?2:0)+(area===d.areaId?1:0)+(t.name==='Dream Temples'&&slug.startsWith('hamilton')?3:0)
 }
 const best=t.refs.slice().sort((a,b)=>useful(b)-useful(a))[0]
 if(best){const rest=t.refs.filter(r=>r!==best);t.refs=[best,...rest.filter(r=>r[0]!==best[0]),...rest.filter(r=>r[0]===best[0])]}
 delete t.ranked
 t.near=all.filter(a=>a!==t&&a.refs.length).map(a=>[a.name,sim('search_query: '+a.name,'search_query: '+t.name)+(group.includes(a)?.09:0)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(a=>a[0])
}
for(const t of all)t.near=t.near.filter(name=>all.find(a=>a.name===name).refs.length)
// Score individual paragraphs. Keep the subject as part of each edge.
const nodes=all.flatMap(t=>t.refs.map(r=>({t,r,v:evidence.get(r)})))
const index={}
for(const {t,r,v} of nodes){
 const key=r.slice(0,3).join('/')
 const group=index[key]??=[]
 const links=nodes.filter(x=>x.t===t&&x.r[0]!==r[0])
  .map(x=>({r:x.r,score:sim(v,x.v)+.35*sim('search_query: '+t.name,x.v)}))
  .sort((a,b)=>b.score-a.score)
 const seen=new Set()
 for(const {r:[slug,c,b,words],score} of links){
  if(seen.has(slug)||score<.70)continue
  seen.add(slug);group.push([slug,c,b,t.name,words[0]||''])
 }
}
// Unscoped reading. Use a shared, uncommon literal phrase in both
// paragraphs in addition to similarity between their embedded excerpts.
const fragments=new Map()
function addFragment(slug,c,b,v){
 const text=volumes.find(d=>d.slug===slug).chapters[c].b[b][1]
 const words=new Map()
 for(const [word] of text.matchAll(/\b[A-Za-z]{5,}\b/g)){
  if(v.includes(word))words.set(word.toLowerCase(),word)
 }
 fragments.set([slug,c,b].join('/'),{slug,c,b,v,words})
}
for(const p of parts)addFragment(volumes[p.i].slug,p.c,p.b,p.text)
for(const [[s,c,b],v] of evidence)addFragment(s,c,b,v)
const df=new Map()
for(const {words} of fragments.values())for(const w of words.keys())df.set(w,(df.get(w)||0)+1)
for(const [id,a] of fragments){
 const ranks=[]
 for(const b of fragments.values()){
  if(a.slug===b.slug)continue
  const common=[]
  for(const w of a.words.keys())if(df.get(w)<fragments.size*.025&&b.words.has(w))common.push(w)
  if(!common.length)continue
  if(common.length===1&&df.get(common[0])>12)continue
  const n=sim(a.v,b.v)
  if(n<(common.length>1?.765:.83))continue
  common.sort((a,b)=>df.get(a)-df.get(b))
  const word=b.words.get(common[0])
  ranks.push({score:n+.012*Math.min(4,common.length),ref:[b.slug,b.c,b.b,common.slice(0,3).map(w=>b.words.get(w)).join(' · '),word]})
 }
 const seen=new Set()
 for(const {ref} of ranks.sort((a,b)=>b.score-a.score)){
  if(seen.has(ref[0]))continue
  seen.add(ref[0]);(sourceMap[id]??=[]).push(ref)
  if(seen.size===3)break
 }
}
console.log('coverage',Object.keys(sourceMap).length,all.filter(t=>t.refs.length).length)
fs.writeFileSync('paths.mjs','export const paths='+JSON.stringify(sourceMap)+'\nexport const byPassage='+JSON.stringify(index)+'\nexport const bySubject='+JSON.stringify(Object.fromEntries(all.map(t=>[t.name,t.refs.map(([s,c,b,w])=>[s,c,b,t.name,w[0]||''])])))+'\n')
fs.appendFileSync('paths.mjs','export const adjacent='+JSON.stringify(Object.fromEntries(all.map(t=>[t.name,t.near])))+'\n')
fs.writeFileSync('topics.json',JSON.stringify(result))
