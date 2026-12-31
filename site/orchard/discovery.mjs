import {related} from './lexicon.mjs'
import {paths,byPassage,bySubject} from './paths.mjs'

export function onward({slug,c,b,subject='',seen=[],literal=false}){
 const key=[slug,c,b].join('/')
 const blocked=new Set([slug,...seen])
 const exact=byPassage[key]||[]
 // Never inherit a second subject solely because it shares a chapter or block.
 const choices=literal?[]:subject?exact.filter(r=>r[3]===subject):exact
 const direct=globalThis.llLinks?.[key]||related(key)
 const areas=globalThis.llAreas||{}
 const semantic=[]
 const remaining=direct.filter(r=>!blocked.has(r[0]))
 while(remaining.length){
  const used=new Set(semantic.map(r=>areas[r[0]]))
  const at=semantic.length?remaining.findIndex(r=>areas[r[0]]&&!used.has(areas[r[0]])):0
  semantic.push(...remaining.splice(Math.max(at,0),1))
 }
 const overlap=new Set(semantic.map(r=>r.slice(0,3).join('/')))
 const ranked=[...choices].sort((a,b)=>Number(overlap.has(b.slice(0,3).join('/')))-Number(overlap.has(a.slice(0,3).join('/'))))
 const candidates=subject?[...ranked,...(bySubject[subject]||[])]:[...semantic,...ranked,...(paths[key]||[])]
 const result=[]
 for(const r of candidates){
  if(blocked.has(r[0]))continue
  blocked.add(r[0])
  result.push(r)
  if(result.length===3)break
 }
 return result
}

import {desk} from '../research-store.mjs'
const storageKey='btr-trails-v1'
export function journeys(){
 try{
  const a=JSON.parse(localStorage.getItem(storageKey))
  if(Array.isArray(a))return a.filter(x=>typeof x?.id==='string'&&Array.isArray(x.steps)&&x.steps.length&&x.steps.every(s=>typeof s?.slug==='string'&&Number.isInteger(s.c)&&Number.isInteger(s.b)))
 }catch{}
 return []
}
export function recordTrip(id,subject,step){
 if(!id||step.c<0)return
 const all=journeys(),existing=all.find(x=>x.id===id),steps=existing?.steps||[]
 const d=desk(),project=existing?.project??d.projects[d.current].name
 const last=steps.at(-1)
 if(last?.slug===step.slug&&last.c===step.c&&last.b===step.b)return
 if(!steps.some(x=>x.slug===step.slug))steps.push(step)
 else return
 try{localStorage.setItem(storageKey,JSON.stringify([{id,subject,steps,project},...all.filter(x=>x.id!==id)].slice(0,20)))}catch{}
}
export function forgetTrips(ids){try{localStorage.setItem(storageKey,JSON.stringify(journeys().filter(t=>!ids.includes(t.id))))}catch{}}
