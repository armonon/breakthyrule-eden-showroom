import {variants as pairs} from './concepts.mjs'
// Candidate variants require review before they affect search. Never alter the edition.
const approved=new Set('condusion fumished centrès deamess mernnon omament æneas hatfielcl ægean nivemais tavemier charnpollion capricomus bohrnen hoemle handsorn'.split(' '))
export const recognized=pairs.filter(a=>a.some(v=>approved.has(v)))
import index from './neighbors.mjs'
const addresses=[],ids=new Map()
for(const [slug,chs] of Object.entries(index.runs))for(const [c,blocks] of Object.entries(chs)){
 for(const b of blocks){
  const r=[slug,+c,b]
  ids.set(r.join('/'),addresses.length)
  addresses.push(r)
 }
}
export function related(key){
 return (index.matches[ids.get(key)]||[]).map(([id,...words])=>{
  const terms=words.map(i=>index.words[i])
  return [...addresses[id],terms.join(' · '),terms[0]]
 })
}
export const names=new Map(index.names)
export const paragraphCount=addresses.length
const aliases=['dream|dreams|drearn|drearns','temple|temples|ternple|ternples','symbolism|sjTubolism','Epidaurus|Epidauros','Asklepios|Asclepius|Aesculapius|Æsculapius|Asklepius|iEsculapius','Daedalus|Dædalus','Giza|Gizeh|Ghizeh','Ampère|Ampere','Cuzco|Cusco','Knossos|Cnossos','colour|color','centre|center','labour|labor','connexion|connection','symbolise|symbolize','archaeology|archæology|archeology','pharaoh|pharao','dreamt|dreamed','Egyptian|Ægyptian','phenomenon|phenomena|phænomena','analysis|analyses','city|cities','library|libraries','man|men','woman|women','child|children']
const families=new Map()
for(const group of [...aliases,...recognized.map(a=>a.join('|'))]){
 const words=group.toLowerCase().split('|')
 for(const w of words)families.set(w,words)
}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
function variants(w){
 const word=w.toLowerCase(),set=new Set(families.get(word)||[word])
 if(names.has(word[0]?.toUpperCase()+word.slice(1))||/^(homer|zeus|isis|apollo|athena|hermes|plato|socrates|venus|egypt|rome|athens|paris)$/.test(word))return [...set].map(escape).join('|')
 if(word.length>=4&&!/(us|ss|is|ous|ness|ics|ionism|ies|as)$/.test(word)){
  if(word.endsWith('s'))set.add(word.slice(0,-1))
  else if(/[^aeiou]y$/.test(word))set.add(word.slice(0,-1)+'ies')
  else set.add(word+(/(x|ch|sh)$/.test(word)?'es':'s'))
 }else if(word.endsWith('ies'))set.add(word.slice(0,-3)+'y')
 return [...set].map(escape).join('|')
}
export function pattern(s){
 const words=s.trim().split(/[\s‐‑–—-]+/u).filter(Boolean)
 const body=words.map(w=>'(?:'+variants(w)+')').join('[\\s‐‑–—-]+')
 return new RegExp('(?<![\\p{L}\\p{N}])(?:'+(body||escape(s))+')(?![\\p{L}\\p{N}])','iu')
}
export function proper(text){
 const words=text.match(/[A-Z][a-z]{3,}/g)||[],result=new Set()
 for(let i=0;i<words.length;i++){
  const pair=words[i]+' '+words[i+1]
  if(names.has(pair)&&text.includes(pair))result.add(pair)
  else if(names.has(words[i]))result.add(words[i])
 }
 return [...result]
}
