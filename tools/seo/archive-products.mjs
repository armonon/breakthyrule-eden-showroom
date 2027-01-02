import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {archiveItem,availableCuts,archivePiece,listed} from '../../labkit/archive-01.mjs'
import {normalizeItem,priceItem} from '../../labkit/pricing.mjs'
import {illustrations} from '../../netlify/edge-lib/illustrations.mjs'
import {pictureLink} from '../../site/archive-links.mjs'

const dir=fileURLToPath(new URL('../../archive-01/',import.meta.url))
const template=fs.readFileSync(dir+'index.html','utf8')
const pieces=JSON.parse(fs.readFileSync(dir+'pieces.json'))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const path=id=>'/archive-01/'+id+'/'
const host='https://breakthyrule.com'
export function shirt(id){
  const href=pictureLink(id)
  return href? `<a href="${href}" aria-label="Shop this illustration" title="Shop this illustration"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 3Q12 9 15 3L22 7 19 12 17 11V21H7V11L5 12 2 7Z"/></svg></a>`:''
}
export const archiveProducts=Object.values(pieces).filter(p=>listed(p.id)).map(p=>{
  const ref=archivePiece(p.id)
  if(ref?.name!==p.name||ref.color!==p.color||ref.cloth!==p.cloth||illustrations.get(p.picture)?.original!==p.original||!pictureLink(p.picture))throw Error('Refresh archive records '+p.id)
  const links=availableCuts(p.picture).map(([cut,label])=>{
    const target=pieces[p.picture+'-'+cut]
    return `<a href="${path(target.id)}"${target.id===p.id?' aria-current="page"':''}>${label}</a>`
  }).join('')
  const url=host+path(p.id),image='/archive-01/stills/'+p.id+'.webp'
  const offers=['oversized','regular','slim'].map(fit=>{
    const result=normalizeItem(archiveItem(p.id,'cut-sew','M',fit))
    if(!result.ok)throw Error(p.id)
    return {'@type':'Offer',url:url+'?fit='+fit,name:fit[0].toUpperCase()+fit.slice(1),priceCurrency:'USD',price:priceItem(result.item).unitCents/100}
  })
  const product={'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description,sku:p.id,url,image:host+image,color:p.color,brand:{'@type':'Brand',name:'Break Thy Rule'},offers}
  const html=template.replace(/<meta name="description".*\n<title>.*?<\/title>/,`<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="product"><meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${host+image}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(product).replaceAll('<','\\u003c')}</script>`)
    .replace('<body data-page="home">','<body data-page="home" class="silkroad-product">')
    .replace('id="detail" hidden','id="detail"')
    .replace('<p id="volume"></p>',`<p id="volume"><a class="read-volume" href="/archive?picture=${p.picture}&amp;nosplash=1&amp;reader=1"><span><span class="volume">${esc(p.book)}</span><span class="byline">${esc(p.author)} · ${esc(p.year)}</span></span></a></p>`)
    .replace('id="name">','id="name">'+esc(p.name))
    .replace('id="copy">','id="copy">'+esc(p.description))
    .replace('id="cuts">','id="cuts">'+links)
    .replace('id="source" target="_blank" rel="noopener">',`id="source" target="_blank" rel="noopener" href="/archive?picture=${p.picture}&amp;nosplash=1&amp;reader=1">${esc(p.book)}`)
    .replace('id="book"',`id="book" href="${esc(p.url.replace('https://breakthyrule.com','')+'&reader=1')}"`)
    .replace('id="stage"',`id="stage" style="background:center/contain no-repeat url(${image})"`)
    .replace('<form id="buy">',`<noscript>From $${offers[0].price}. Enable JavaScript to choose your size and order.</noscript><form id="buy">`)
  return {path:path(p.id),image,html}
})
export function writeArchive(){
  for(const p of archiveProducts){
    const folder=dir+p.path.split('/')[2]
    fs.mkdirSync(folder,{recursive:true})
    fs.writeFileSync(folder+'/index.html',p.html)
  }
}
