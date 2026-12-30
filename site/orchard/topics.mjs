// Build a local passage index from the original area headings and the shared Archive edition.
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
'interpretation of dream|interpret.{1,24}dream|dream.{1,24}interpret','lucid dream|know.{1,18}dreaming|conscious.{1,24}dreaming|control.{1,16}dream','dream diary|dream journal|record.{1,18}dream|dream.{1,18}record','incubation|sleep.{1,32}temple|temple.{1,32}sleep','sleep.{1,40}spirit|dream.{1,30}folklore|sleep.{1,30}soul',
'gardening|garden','vegetable garden|cultivation|planting','seed.{1,40}keep|keep.{1,40}seed|seed.{1,40}save|seed corn','permaculture|soil fertility|rotation of crops|manure|soil|maize','herb',
'fasting|abstinence','nutrition|nourishment','ferment','preserv.{1,24}food|dried meat|drying corn|salting','sleep|resting',
'habit','self.knowledge|introspection|self.conscious','psycholog','philosoph','diary|journal',
'symbol|emblem','apocryph|scripture','mytholog','grimoire|occult|esoteric','alchemy|alchemist',
'currency|bank notes|paper money|coinage','propaganda|public opinion|political pamphlet','hypnot|mesmer|mental control','newspaper|printing press','political|government']
const corpus=[]
for(const {slug} of JSON.parse(read('../data/reading/index.json')).books){
 const d=edition(JSON.parse(read('../data/reading/'+slug+'.json')))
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
  if(!used.has(p.slug)&&used.size>=5||used.get(p.slug)>=2)continue
  used.set(p.slug,(used.get(p.slug)||0)+1)
  refs.push([p.slug,p.c,p.b,v.words])
 }
 if(!refs.length)console.log('No matches',name)
 return {name,refs}
})]))
if(id!==65||groups.length!==13)throw Error('Check headings '+id)
fs.writeFileSync('topics.json',JSON.stringify(result))
console.log(id,corpus.length)
