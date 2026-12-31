import fs from 'node:fs'
import assert from 'node:assert/strict'
import {paths} from './paths.mjs'
import {edition} from './edition.mjs'
import {proof} from './proof.mjs'
const read=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)))
const books=new Map(read('../data/reading/index.json').books.map(({slug})=>[slug,proof(edition(read('../data/reading/'+slug+'.json')))]))
const topics=Object.values(read('topics.json')).flat()
assert.equal(topics.length,65)
function passage([slug,c,b]){
 const row=books.get(slug)?.chapters[c]?.b[b]
 assert.equal(row?.[0],'p',slug+'/'+c+'/'+b)
 return row[1]
}
for(const t of topics){
 assert(t.refs.length||t.near.length)
 for(const r of t.refs){
  const s=passage(r)
  for(const word of r[3])assert(s.includes(word),word)
  if(t.name==='Permaculture')assert(!s.includes('Maize Hill'))
 }
 for(const name of t.near)assert(topics.some(a=>a.name===name&&a.refs.length))
}
for(const [from,links] of Object.entries(paths)){
 const [id,c]=from.split('/')
 assert(books.get(id)?.chapters[c])
 assert(new Set(links.map(x=>x[0])).size===links.length)
 for(const r of links){assert.notEqual(id,r[0]);passage(r)}
}
console.log(topics.flatMap(t=>t.refs).length,'passages,',Object.keys(paths).length,'indexed source paragraphs,',Object.values(paths).flat().length,'cross-book links')

import {onward} from './discovery.mjs'
import {byPassage,bySubject} from './paths.mjs'
let routes=0,hops=0
for(const [from,links] of [...Object.entries(paths),...Object.entries(byPassage)]){
 passage(from.split('/'))
 for(const r of links){
  const s=passage(r)
  if(r[4])assert(s.includes(r[4]))
  assert.notEqual(from.split('/')[0],r[0])
 }
}
for(const t of topics){
 const available=new Set(t.refs.map(r=>r[0]))
 assert.equal(bySubject[t.name].length,t.refs.length)
 for(const start of t.refs){
  let [slug,c,b]=start
  const seen=[]
  while(true){
   assert(!seen.includes(slug))
   seen.push(slug)
   const next=onward({slug,c,b,subject:t.name,seen})
   assert.equal(new Set(next.map(r=>r[0])).size,next.length)
   for(const r of next){
    assert(!seen.includes(r[0]))
    assert.equal(r[3],t.name)
    assert(passage(r).includes(r[4]))
   }
   if(!next.length)break
   ;[slug,c,b]=next[0]
   hops++
  }
  assert.equal(seen.length,available.size)
  if(start===t.refs[0]&&seen.length>1)routes++
 }
}
const lucid=bySubject['Lucid Dreaming']
assert(lucid.length>=2&&lucid.every(r=>!/dreaming family|logorrhoea/i.test(passage(r))))
console.log(routes,'multi-book subjects,',hops,'steps tested from every indexed starting point')

const hamilton=books.get('hamilton-incubation')
assert(hamilton.chapters[1].b[17][1].startsWith('ἐφίστασθαι'))
assert(hamilton.chapters[1].b[21][1].includes('ἀφανὴς γίγνεσθαι'))
assert.equal(hamilton.chapters[2].b[1][1],'EPIDAUROS')

import {adjacent} from './paths.mjs'
import {entities,scanURL} from './atlas.mjs'
for(const [subject,links] of Object.entries(adjacent)){
 assert(Object.hasOwn(bySubject,subject))
 for(const other of links)assert(other!==subject&&bySubject[other]?.length)
}
for(const [key,links] of Object.entries(paths)){
 const text=passage(key.split('/')).toLowerCase()
 for(const r of links)for(const word of r[3].split(' · ')){
  assert(text.includes(word.toLowerCase()))
  assert(passage(r).toLowerCase().includes(word.toLowerCase()))
 }
}
assert.match(passage(bySubject['Early Electricity'][0]),/currents of electricity/i)
assert(!bySubject['Fermentation'].some(r=>/metallic medecine|burning ground/i.test(passage(r))))
assert(!bySubject['Historical Maps'].some(r=>r[0].startsWith('arnold-forster')))
assert(entities('Asklepios at Epidauros').some(x=>x.name==='Epidaurus'))
assert(!entities('Homeric').some(x=>x.name==='Homer'))
assert.equal(scanURL({scan:hamilton.scan,page:7},true),'https://archive.org/embed/incubationorcure00hami/page/7/mode/1up')
const allPlates=[...books.values()].flatMap(d=>(d.pics||[]).filter(p=>p.cap&&p.src&&d.chapters[p.c]))
for(const p of allPlates)assert(fs.existsSync(new URL('../..'+p.src,import.meta.url)),p.src)
console.log(allPlates.length,'captioned illustrations')

import {paragraphCount,pattern,related} from './lexicon.mjs'
let links=0,indexed=0
for(const [slug,d] of books){
 d.chapters.forEach((ch,c)=>ch.b.forEach(([tag,s],b)=>{
  if(tag!=='p')return
  indexed++
  const list=related([slug,c,b].join('/'))
  assert.equal(list.length,new Set(list.map(r=>r[0])).size)
  for(const ref of list){
   assert.notEqual(ref[0],slug)
   for(const term of ref[3].split(' · ')){
    assert(s.toLowerCase().includes(term),term)
    assert(passage(ref).toLowerCase().includes(term),term)
   }
   links++
  }
 }))
}
assert.equal(paragraphCount,indexed)
for(const [query,text] of [['temple sleep','temple-sleep'],['dream','dreams'],['dreams','dream'],['Asclepius','Asklepios'],['dream','drearn'],['cities','city']])assert(pattern(query).test(text),query)
assert(!pattern('dream').test('daydream'))
console.log(indexed,'paragraphs indexed,',links,'locally ranked links verified')

// Relevance regressions. Structural verification alone cannot establish historical relevance.
import {matchContext} from './context.mjs'
const temple=passage(bySubject['Dream Temples'][0])
const healing=passage(bySubject['Dream Temples'][1])
const alternate=matchContext('temple sleep',temple)(healing)
assert(alternate?.terms.includes('sleeping')&&alternate.terms.includes('temple'))
const ribot=books.get('ribot-psychology-of-attention').chapters.flatMap(ch=>ch.b).find(([tag,t])=>tag==='p'&&/antecedent incubation/i.test(t))[1]
const sense=matchContext('incubation',temple)
assert(sense(ribot,true).conflict)
assert(!sense(temple,true).conflict)
assert(matchContext('mercury','planet orbit')('metal chemical mercury',true).conflict)
assert(pattern('Æneas').test('Aeneas'))
assert(!pattern('comets').test('cornets'))
assert(!pattern('clearly').test('dearly'))
assert(!pattern('danger').test('clanger'))
for(const d of books.values())d.chapters.forEach((ch,c)=>ch.b.forEach(([tag],b)=>{
 if(tag!=='p')return
 for(const r of related([d.slug,c,b].join('/'))){
  const words=r[3].split(' · ')
  assert(!words.some(w=>/^(thee|thou|shalt|hast|fourth|fifth)$/.test(w)))
  assert(!words.some(w=>words.includes(w+'s')))
 }
}))
console.log('Context, alternative wording, ambiguous spellings and evidence checks passed')
const hospitality=matchContext('wine','A guest brought a jar and a goblet to the feast')
assert(hospitality('Wine fermentation yeast distillation',true).conflict)
assert(!hospitality('The guest brought a jar of wine',true).conflict)
assert(matchContext('power','laws government king')('electricity engine power machinery',true).conflict)
