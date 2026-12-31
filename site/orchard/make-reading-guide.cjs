// Local, deterministic reading effort estimates. Sample prose across the book.
// Not an age rating. Poetry, unusual spelling and OCR can skew the estimate.
const fs=require('node:fs')
const guide={}
const syllables=w=>Math.max(1,(w.toLowerCase().replace(/(?:[^laeiouy]e|ed|es)$/,'').match(/[aeiouy]+/g)||[]).length)
for(const dir of ['../data/reading','collection']){
 for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const d=JSON.parse(fs.readFileSync(dir+'/'+f))
  if(!d.slug||!Array.isArray(d.chapters))continue
  const text=d.chapters.flatMap((ch,c)=>(ch.b||[]).flatMap(([kind,line],b)=>{
   if(kind!=='p'||typeof line!=='string'||line.length<80||/gutenberg|illustration:|copyright|http|\bOCR\b/i.test(line))return []
   return line.split(/(?<=[.?!])\s+(?=[A-Z])/).filter(t=>t.length>=35&&t.length<460&&/[.?!]$/.test(t)).map(t=>({t,c,b}))
  }))
  const sample=text.filter((_,i)=>i%Math.max(1,Math.floor(text.length/300))===0)
  const words=sample.flatMap(x=>x.t.match(/[A-Za-z]+/g)||[])
  const score=206.835-1.015*words.length/sample.length-84.6*words.reduce((n,w)=>n+syllables(w),0)/words.length
  guide[d.slug]={level:words.length<120?'Unknown':score>64?'Lighter':score>46?'Moderate':'Challenging'}
 }
}
fs.writeFileSync('reading-guide.json',JSON.stringify(guide,null,2)+'\n')
