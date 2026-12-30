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
'ancient architecture|architecture','world.s fair|international exhibition|great exhibition','ruined building|ruined temple|ancient ruins','historic building|old building|old house','ancient map|old map|cartograph|maps',
'invention|inventor','engineering|aqueduct|machines','electricity|electrical','automata|automaton|mechanical figure','airship|flying machine|balloon|aviation',
'sun myth|solar myth|sun.god|sun worship','temple of the sun|sun.temple|solar temple|temple.{1,60}sun|sun.{1,60}temple','gaz.{1,20}sun|look.{1,20}at the sun|sun worship','astronom|heliacal','solstic|equinox',
'geometr|sacred proportion','sacred building|temple|sanctuary','cathedral|church symbol','labyrinth|maze','megalith|stone circle|stonehenge',
'interpretation of dream|interpret.{1,24}dream|dream.{1,24}interpret','lucid dream|know.{1,18}dreaming|conscious.{1,24}dreaming|control.{1,16}dream','dream diary|dream journal|record.{1,18}dream|dream.{1,18}record','incubation.{1,80}temple|incubation.{1,80}sanctuar|incubation.{1,80}dream|sleep.{1,32}temple|temple.{1,32}sleep','sleep.{1,40}spirit|dream.{1,30}folklore|sleep.{1,30}soul',
'gardening|gardens?\\b','vegetable garden|cultivation|planting','seed.{1,40}keep|keep.{1,40}seed|seed.{1,40}save|seed corn','permaculture|soil fertility|rotation of crops|companion planting|intercropping','herb',
'fasting|abstinence','nutrition|nourishment','ferment','preserv.{1,24}food|dried meat|drying corn|salting','sleep|resting',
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
  if(!used.has(p.slug)&&used.size>=7||used.get(p.slug)>=3)continue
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
 const cutoff=Math.max(.59,(t.ranked[0]?.n||0)-.08)
 const selected=new Map(),more=[]
 for(const {r,n} of t.ranked){
  const [slug,c,b,w]=r,d=volumes.find(d=>d.slug===slug)
  const text=d.chapters[c].b[b][1]
  if(text===text.toUpperCase()||text.length<105||/\bVol\. .{1,10}p\. [0-9]+/.test(text))continue
  if(t.name==='Ancient Astronomy'&&(!/star|solar|sun|egypt|planets?|ancient|moon/i.test(text)||text.length<150))continue
  if((n<cutoff&&!(n>.53&&d.areaId===area&&/Sleep & Rest|Heritage Gardening|Forgotten Cities|Underground Worlds|Lost Architecture|Mystery Schools/.test(t.name)))||/Maize Hill/i.test(d.chapters[c].b[b][1]))continue
  if(t.name==='Heritage Gardening'&&d.areaId!==area)continue
  if(t.name==='Dream Temples'&&!/temple|shrine|sanctuar/i.test(d.chapters[c].b[b][1]))continue
  const direct=w.some(term=>term.toLowerCase()===t.name.toLowerCase()||term.toLowerCase()===t.name.toLowerCase().replace(/s$/,''))||d.title.toLowerCase().includes(t.name.toLowerCase())
  r[3]=[...new Set(w.filter(x=>x.length<=36))].slice(0,2)
  r.push(direct?'Direct match':n>=.65?'Related passage':'Historical context')
  if(!selected.has(slug)&&selected.size<4)selected.set(slug,r)
  else if(selected.has(slug)&&!more.some(x=>x[0]===slug)&&n>=.64)more.push(r)
 }
 t.refs=[...selected.values()].sort((a,b)=>Number(b[0]==='hamilton-incubation'&&t.name==='Dream Temples')-Number(a[0]==='hamilton-incubation'&&t.name==='Dream Temples')).concat(more)
 const useful=r=>{
  const [slug,c,b]=r,d=volumes.find(d=>d.slug===slug),text=d.chapters[c].b[b][1]
  return (text.length>145&&text.length<660&&/[.!?”]$/.test(text)?2:0)+(area===d.areaId?1:0)+(t.name==='Dream Temples'&&slug.startsWith('hamilton')?3:0)
 }
 const best=t.refs.slice().sort((a,b)=>useful(b)-useful(a))[0]
 if(best){const rest=t.refs.filter(r=>r!==best);t.refs=[best,...rest.filter(r=>r[0]!==best[0]),...rest.filter(r=>r[0]===best[0])]}
 delete t.ranked
 t.near=all.filter(a=>a!==t&&a.refs.length).map(a=>[a.name,sim('search_query: '+a.name,'search_query: '+t.name)+(group.includes(a)?.09:0)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(a=>a[0])
}
for(const t of all)t.near=t.near.filter(name=>all.find(a=>a.name===name).refs.length)
for(const a of parts){
 const d=volumes[a.i],links=[],seen=new Set()
 function add(slug,c,b,label){
  if(slug===d.slug||seen.has(slug)||links.length>=3)return
  seen.add(slug);links.push([slug,c,b,label])
 }
 for(const t of all)if(t.refs.some(r=>r[0]===d.slug&&r[1]===a.c))
  for(const [slug,c,b] of t.refs)add(slug,c,b,t.name)
 const matches=links.length>=2?[]:parts.filter(b=>a.i!==b.i).map(b=>[b,sim(a.text,b.text)]).filter(([,n])=>n>=.75).sort((a,b)=>b[1]-a[1])
 for(const [b] of matches){
  const common=new Set(a.text.slice(17).toLowerCase().match(/[a-z]{6,}/g))
  if(!(b.text.slice(17).toLowerCase().match(/[a-z]{6,}/g)||[]).some(w=>common.has(w)&&!['chapter','continued','section','introduction','without','before','should','however'].includes(w)))continue
  add(volumes[b.i].slug,b.c,b.b,volumes[b.i].chapters[b.c].t)}
 if(links.length)sourceMap[d.slug+'/'+a.c]=links
}
console.log('coverage',Object.keys(sourceMap).length,all.filter(t=>t.refs.length).length)
fs.writeFileSync('paths.mjs','export const paths='+JSON.stringify(sourceMap)+'\n')
fs.writeFileSync('topics.json',JSON.stringify(result))
