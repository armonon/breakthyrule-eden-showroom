import {concepts} from './concepts.mjs'
import {pattern} from './lexicon.mjs'

const groups=[
 'temple temples shrine shrines sanctuary sanctuaries',
 'sleep sleeps sleeping slept slumber slumbering asleep dreams dream dreaming dreamt dreamed',
 'incubation temple-sleep asklepieion',
 'sun solar solstice solstitial sunrise sunset','moon lunar moonlight',
 'astronomy astronomical astronomers stars celestial stellar',
 'healing cure cures cured recovery sick medicine remedies disease',
 'cultivation agriculture farming husbandry agricultural',
 'water irrigation irrigated canals aqueducts',
 'oracle oracles prophecy divination prophetic omens',
 'geometry geometrical triangle triangles angles',
 'labyrinth maze labyrinths','burial tomb sepulchre tombs funerary',
 'electric electricity electrical current galvanism','hypnosis hypnotism mesmerism hypnotic',
 'memory remembrance recollection recollections','attention concentration mental unconscious cerebral imagination',
 'egypt egyptian egyptians','greece greek greeks','worship worshipped ritual rites sacred'
].map(s=>s.split(' '))
const ignored=new Set('with which their there these those have been from this they about would could should other where when were them said also more into upon that some than what such these first very only must part every then most many under after before between great might though through without shall being another those same called thee thou thine hath hast shalt among again what each still does itself himself chapter book according'.split(' '))
export const keywords=t=>[...new Set((t.toLowerCase().match(/[\p{L}]{4,}/gu)||[]).filter(x=>!ignored.has(x)))]
export function matchContext(query,context=''){
 const words=keywords(query)
 const groupsFor=w=>groups.filter(g=>g.includes(w))
 const facets=words.map(w=>new Set([w,...groupsFor(w).flat()]))
 const basis=keywords(context).filter(w=>!words.includes(w))
 const anchors=new Set(basis.flatMap(groupsFor))
 const latent=new Set(words.flatMap(w=>Object.hasOwn(concepts,w)?concepts[w]:[]))
 const domains={
  wine:['wine jar goblet feast guest bowl hospitality','sacred offering libation sacrifice ritual','fermentation alcohol spirit distillation yeast','vine vineyard grapes cultivation harvest'],
  fire:['sacred rites ritual deity perpetual temple','house houses buildings danger destruction engines flames','oxygen combustion heat flame burning chemical'],
  light:['vision rays optics reflection waves lens solar','mind truth soul spirit divine'],
  nature:['virtue justice soul reason human philosophy','plant species trees garden natural plants'],
  power:['government rights king political authority laws','electricity current engine steam machinery'],
  dreams:['sleep dream waking night dreaming','ambition future hope aspirations ideals'],
  needle:['magnetic magnet compass pole poles current','sewing cloth thread stitch'],
  sun:['worship sacred temple deity gods','orbit gravitation planets earth astronomy'],
  school:['pupils education children teacher teaching','philosopher disciples socrates plato'],
  incubation:['temple temples sanctuary healing asklepios ritual sleep shrine sacred','mental imagination cerebral unconscious creative attention brain','eggs breeding chicks birds chickens'],
  mercury:['planet orbit astronomy planets sun','hermes messenger gods jupiter','metal liquid quicksilver silver chemical'],
  venus:['planet orbit astronomy planets sun','aphrodite goddess gods jupiter'],
  temple:['temples worship goddess oracle sacred shrine','head skull eyes face brain'],
  current:['electric electricity circuit battery wire','river water stream ocean flow'],
  spirit:['alcohol distilled wine fermented','ghost soul gods apparition'],
  column:['architecture pillars shaft capital doric','newspaper editor printed journal']
 }
 const senses=(domains[words.find(w=>Object.hasOwn(domains,w))]||[]).map(s=>s.split(' '))
 const sense=ws=>{
  const scores=senses.map(g=>g.filter(w=>ws.has(w)).length),best=Math.max(0,...scores)
  return best&&scores.indexOf(best)===scores.lastIndexOf(best)?senses[scores.indexOf(best)]:null
 }
 const initial=sense(new Set(basis))
 function localWords(text){
  const offset=text.toLowerCase().indexOf(query.toLowerCase())
  return new Set(keywords(offset<0?text:text.slice(Math.max(0,offset-210),offset+query.length+210)))
 }
 const gate=[...new Set([...facets.flatMap(s=>[...s]),...latent])]
 const re=gate.length?new RegExp('\\b(?:'+gate.join('|')+')\\b','iu'):null
 return (text,literal=false)=>{
  if(!literal&&(!re||!re.test(text)))return null
  const set=new Set(keywords(text)),other=sense(localWords(text))||sense(set)
  const conflict=!!(initial&&other&&initial!==other)
  const echoes=basis.filter(w=>set.has(w))
  const overlap=[...anchors].filter(g=>g.some(w=>set.has(w))).length
  const evidence=facets.map(g=>[...g].find(w=>set.has(w))).filter(Boolean)
  const neighbours=[...latent].filter(w=>set.has(w)&&!words.includes(w))
  const score=words.filter(w=>set.has(w)||set.has(w+'ing')||set.has(w+'s')).length*4+Math.min(4,echoes.length)*1.3+Math.min(3,overlap)+Math.min(2,neighbours.length)+(conflict?-12:0)
  const unique=[...new Set(evidence)]
  const distant=words.length===1&&!context&&neighbours.length>=2&&unique.length
  const near=words.length>1&&unique.length===words.length&&text.toLowerCase().split(unique[0]).some((s,i,a)=>i&&unique.slice(1).every(w=>(a[i-1].slice(-100)+' '+s.slice(0,100)).includes(w)))
  const alternate=words.length===1&&((unique.length&&overlap>=2)||neighbours.length>=2&&echoes.length>=1)
  return {score,conflict,terms:near||alternate||distant?[...new Set([...unique,...neighbours,...echoes])].slice(0,3):[]}
 }
}
export function commonTerms(a,b){
 const candidates=new Set(keywords(a))
 return keywords(b).filter(w=>candidates.has(w)&&!/^\d+$/.test(w)).sort((a,b)=>b.length-a.length).slice(0,8)
}
export function markEvidence(node,terms){
 if(!terms.length)return
 const re=new RegExp(terms.map(t=>pattern(t).source).join('|'),'giu')
 const text=node.textContent
 node.replaceChildren()
 let i=0
 for(const m of text.matchAll(re)){
  const mark=document.createElement('mark');mark.textContent=m[0]
  node.append(text.slice(i,m.index),mark);i=m.index+m[0].length
 }
 node.append(text.slice(i))
}
