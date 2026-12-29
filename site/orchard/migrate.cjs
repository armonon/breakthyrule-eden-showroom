// Carry over only edits with matching whole-token counts for that chapter.
const fs=require('fs'),ops=require('./repairs.json'),changes={}
let count=0
for(const {slug} of require('../data/reading/index.json').books){
 const data=require('../data/reading/'+slug+'.json')
 data.chapters.forEach(({b},c)=>{
  const groups=new Map()
  for(let [,a,z] of ops['books/'+slug+'/'+(c+1)+'.html']||[]){
   const clean=x=>x.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
   a=clean(a);z=clean(z)
   if(!/^[\p{L}¬ -]+$/u.test(a)||!/^\p{L}+$/u.test(z)||a===z)continue
   const group=groups.get(a)||{z,n:0};if(group.z!==z)group.skip=true
   group.n++;groups.set(a,group)
  }
  for(const [a,{n,z,skip}] of groups){
   if(skip)continue
   const re=new RegExp('(?<![\\p{L}])'+a+'(?![\\p{L}])','gu')
   const matches=b.flatMap(([t,s],j)=>t==='p'||t==='h'?[...s.matchAll(re)].map(m=>[c,j,m.index,a,z]):[])
   if(matches.length===n){(changes[slug]??=[]).push(...matches);count+=n}
  }
 })
}
fs.writeFileSync('edition.mjs','export const fixes='+JSON.stringify(changes)+'\n'+`export function edition(data){
 for(const [c,b,i,before,after] of (fixes[data.slug]||[]).slice().sort((a,b)=>b[2]-a[2])){
  const row=data.chapters[c]?.b[b]
  if(typeof row?.[1]==='string'&&row[1].startsWith(before,i))row[1]=row[1].slice(0,i)+after+row[1].slice(i+before.length)
 }
 return data
}
`)
console.log(count)
