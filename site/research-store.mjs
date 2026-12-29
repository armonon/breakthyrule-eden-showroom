const key='btr-research-v1'
export function desk(){
 try{const d=JSON.parse(localStorage.getItem(key));if(d?.projects?.[d.current])return d}catch{}
 return {current:0,projects:[{name:'Reading notes',items:[]}]}
}
export function writeDesk(d){
 try{localStorage.setItem(key,JSON.stringify(d))}catch{return false}
 document.dispatchEvent(new Event('btr:research'))
 return true
}
export function reference(data,c,b,text,page){
 const {slug,title,year,author,scan}=data
 return {slug,title,year,author,scan,c,b,text,page,note:'',heading:data.chapters[c].t}
}
export function saveRef(ref){
 const d=desk(),items=d.projects[d.current].items
 if(items.some(x=>x.slug===ref.slug&&x.c===ref.c&&x.b===ref.b&&x.text===ref.text))return 'Already saved'
 items.unshift(ref)
 return writeDesk(d)?'Saved to '+d.projects[d.current].name:'Storage unavailable'
}
export const link=x=>'https://breakthyrule.com/archive#read/'+x.slug+'/'+(x.c+1)+'/b'+x.b
export const cite=x=>[x.author,x.title,x.year,'ch. '+(x.c+1),'block '+(x.b+1),x.page?'p. '+x.page:''].filter(Boolean).join(', ')
