// Render the same transcriptions as the reader. Only the Netlify build writes HTML.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const base='https://breakthyrule.com', home='/knowledge/', collection='site/orchard/collection'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const clean=s=>s.replace(/\s+/g,' ').trim()
const slug=s=>s.normalize('NFKD').replace(/\p{Mark}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const names={13575:'How to Observe in Archaeology',1727:'The Odyssey',19347:'The Myths of the New World',205:'Walden and Civil Disobedience',15489:'Dream Psychology'}
const extra=fs.readdirSync(path.join(root,collection)).filter(f=>/^ll-pg-\d+\.json$/.test(f)).sort().map(f=>JSON.parse(read(collection+'/'+f)))
const original=JSON.parse(read('site/data/reading/index.json')).books
export const books=[...original,...extra].map(b=>{
 const added=b.slug.startsWith('ll-pg-'),name=names[b.slug.slice(6)]||clean(b.title)
 const author=clean(b.author),id=added?slug(author.split(';')[0].replace(/\(.+?\)/g,'')+' '+name):b.slug
 return {...b,name,author,added,url:home+'books/'+id+'/',areaUrl:home+'areas/'+b.areaId+'/',reader:home+'#read/'+b.slug}
})
if(new Set(books.map(b=>b.url)).size!==books.length)throw Error('Duplicate book address')
const groups=new Map()
for(const b of books){
 if(!groups.has(b.areaId))groups.set(b.areaId,[])
 groups.get(b.areaId).push(b)
}
const anchor=(url,name)=>'<a href="'+esc(url)+'">'+esc(name)+'</a>'
const entry=b=>'<li>'+anchor(b.url,b.name)+' <span>· '+esc(b.author)+'</span></li>'
const amount=n=>n+(n===1?' book':' books')
const cover=b=>b.cover?.startsWith('/images/')&&fs.existsSync(path.join(root,b.cover))?base+b.cover:null
const schema=b=>({'@type':'Book','@id':base+b.url+'#book',url:base+b.url,name:clean(b.title),author:b.author.split('; ').map(name=>({'@type':name==='British Museum'?'Organization':'Person',name})),inLanguage:'en',isAccessibleForFree:true,...(cover(b)?{image:cover(b)}:{}),...(b.added?{sameAs:b.source}:{})})
const crumb=rows=>({'@type':'BreadcrumbList',itemListElement:rows.map(([url,name],i)=>({'@type':'ListItem',position:i+1,name,item:base+url}))})
const trail=[[home,'Knowledge Tree']]
const list=(url,title,items)=>({'@type':'CollectionPage',url:base+url,name:title,inLanguage:'en',isAccessibleForFree:true,isPartOf:{'@type':'WebSite',name:'Break Thy Rule',url:base+'/'},mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.map((b,i)=>({'@type':'ListItem',position:i+1,url:base+b.url,name:b.name}))}})
const marker=/<!--library:start-->[\s\S]*?<!--library:end-->/g
const section=s=>'<!--library:start-->'+s+'<!--library:end-->'
// Match the site-wide stylesheet before first paint, including on direct reader navigations.
const transition='<style>@view-transition{navigation:auto}</style>'
const style='<link rel="stylesheet" href="/site/orchard/editions.css">'
function head(url,title,description,graph){
 const image=graph[0].image||graph[0].isPartOf?.image||base+'/site/orchard/knowledge-tree.jpg'
 return section(style+'<title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+base+url+'">'+
 '<meta name="robots" content="max-image-preview:large"><meta name="twitter:card" content="summary_large_image">'+
 Object.entries({title,description,image}).map(([k,v])=>'<meta name="twitter:'+k+'" content="'+esc(v)+'">').join('')+
 Object.entries({url:base+url,title,description,type:graph[0]['@type']==='Book'?'book':'website',image,'site_name':'Break Thy Rule'}).map(([k,v])=>'<meta property="og:'+k+'" content="'+esc(v)+'">').join('')+
 '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')+'</script>')
}
const siblings=b=>groups.get(b.areaId).filter(x=>x!==b)
function related(b){
 const others=siblings(b)
 return '<nav class="ll-index" aria-label="Related books">'+anchor(home,'Knowledge Tree')+' / '+anchor(b.areaUrl,b.area)+(others.length?'<ul>'+others.map(entry).join('')+'</ul>':'')+'</nav>'
}
export function edition(b){
 const title=b.name+' by '+b.author+' | Full Text'
 const description='Read '+b.name+' by '+b.author+' online for free. Browse the full text, open sections in the reader and compare passages across the Living Library.'
 const graph=[schema(b),crumb([...trail,[b.areaUrl,b.area],[b.url,b.name]])]
 const contents=b.chapters.map((c,i)=>'<li>'+anchor('#section-'+(i+1),c.t)+'</li>').join('')
 const text=b.chapters.map((c,i)=>{
  const rows=c.b.map(([tag,t],j)=>{
   if(!t||(!j&&tag==='h'&&c.t===t))return ''
   return tag==='h'?'<h3>'+esc(t)+'</h3>':'<p>'+esc(t)+'</p>'
  }).join('\n')
  return '<section id="section-'+(i+1)+'"><h2>'+esc(c.t)+'</h2>'+rows+'<nav>'+anchor(b.reader+'/'+(i+1),'Open section in reader')+' · '+anchor('#contents','Contents')+'</nav></section>'
 }).join('\n')
 const html='<!doctype html><html lang="en"><head><meta charset="utf-8">'+transition+'<meta name="viewport" content="width=device-width, initial-scale=1">'+head(b.url,title,description,graph)+'</head><body class="ll-edition">'+
 '<header><a href="/?splash"><img src="/assets/brand/logo-night-480.webp" width="154" alt="Break Thy Rule"></a>'+anchor(home,'Knowledge Tree')+'</header><main><nav>'+anchor(b.areaUrl,b.area)+'</nav><h1>'+esc(clean(b.title))+'</h1><p>'+esc(b.author)+'</p><a class="ll-open" href="'+b.reader+'">Open interactive reader</a><p>'+anchor(b.source,'Project Gutenberg #'+b.slug.slice(6))+'</p>'+
 '<details id="contents"><summary>Contents · '+b.chapters.length+' sections</summary><ol>'+contents+'</ol></details><article>'+text+'</article>'+related(b)+'</main></body></html>'
 return {html,title,description,h1:b.title,kw:[b.name+' '+b.author+' full text'],images:[]}
}
export function existingPages(){
 const output=new Map()
 function update(url,title,description,graph,body){
  const input=read(url+(url.endsWith('/')?'index.html':'')).replace(marker,'')
  const html=input.replace(/(<a class="card area" href="areas\/([a-z-]+)\/"[^>]*>.*?<span class="cm">)[^<]+/g,(entry,start,id)=>groups.has(id)?start+amount(groups.get(id).length):entry)
   .replace(/<head>[\s\S]*?<\/head>/i,old=>{
    const metadata=old.replace(transition,'').replace(/<meta charset="utf-8">/i,tag=>tag+transition).replace(/<title>[^<]*<\/title>|<meta (?:name="(?:description|twitter:(?:card|title|image|description))"|property="og:[^"]+")[^>]*>|<link rel="canonical"[^>]*>/gi,'')
    return metadata.replace('</head>',()=>head(url,title,description,graph)+'</head>')
   })
  output.set(url,body(html))
 }
 const ordered=[...groups.values()].flat()
 const title='Digital Eden Knowledge Tree | Free Books & Research Library'
 const description='Read '+books.length+' free books across '+groups.size+' subjects, from dreams and mythology to science and history. Search original passages and trace connections between books.'
 const directory=[...groups.values()].map(items=>'<h3>'+anchor(items[0].areaUrl,items[0].area)+'</h3><ul>'+items.map(entry).join('')+'</ul>').join('')
 update(home,title,description,[list(home,title,ordered)],html=>html
  .replace(/<p class="lede">.*?<\/p>/,'<p class="lede">'+esc(description)+'</p>')
  .replace(/<ul class="figures">.*?<\/ul>/,'<ul class="figures"><li><b>'+books.length+'</b> books</li><li><b>'+books.reduce((n,b)=>n+b.chapters.length,0)+'</b> sections</li><li><b>'+groups.size+'</b> subjects</li></ul>'))
 update(home+'areas.html','Browse books by subject | Knowledge Tree','Browse all '+books.length+' free books by subject. Find authors, chapters and original texts in the Digital Eden Knowledge Tree.',[list(home+'areas.html','Books by subject',ordered),crumb([...trail,[home+'areas.html','Subjects']])],html=>html.replace('</main>',()=>section('<details class="ll-index"><summary>Books by subject</summary>'+directory+'</details>')+'</main>'))
 for(const items of groups.values()){
  const {area,areaUrl}=items[0],names=items.map(b=>b.name).join(', ')
  update(areaUrl,area+' | Knowledge Tree','Read '+amount(items.length)+' on '+area+' online. '+(names.length>100?names.slice(0,98).replace(/\s+\S*$/,'')+'…':names),[list(areaUrl,area,items),crumb([...trail,[areaUrl,area]])],html=>html
   .replace(/<p class="lede">\d+ books? · \d+ waiting<\/p>/,'<p class="lede">'+amount(items.length)+'</p>')
   .replace('<section id="books">',()=>section('<nav class="ll-index" aria-label="All books"><h2>Full texts</h2><ul>'+items.map(entry).join('')+'</ul></nav>')+'<section id="books">'))
 }
 for(const b of books.filter(b=>!b.added)){
  const parent=[...trail,[b.areaUrl,b.area],[b.url,b.name]]
  update(b.url,b.name+' by '+b.author+' | Knowledge Tree','Read '+b.name+' by '+b.author+' online. Browse chapters, open the interactive reader and find other books in '+b.area+'.',[schema(b),crumb(parent)],html=>html
   .replace('</h1>',()=>'</h1>'+section('<p>'+anchor(b.reader,'Open interactive reader')+'</p>'))
   .replace('</main>',()=>section(related(b))+'</main>'))
  for(const file of fs.readdirSync(path.join(root,b.url)).filter(f=>/^\d+\.html$/.test(f))){
   const url=b.url+file,n=parseInt(file),heading=clean(b.chapters[n-1]||'Section '+n)
   const chapter={'@type':'Chapter',name:heading,url:base+url,position:n,isPartOf:schema(b),isAccessibleForFree:true}
   update(url,heading+' | '+b.name+' · '+n,heading+' — '+b.name+' by '+b.author+', section '+n+'.',[chapter,crumb([...parent,[url,heading]])],html=>html.replace('</h1>',()=>'</h1>'+section('<p>'+anchor(b.reader+'/'+n,'Open in reader')+'</p>')))
  }
 }
 return output
}
