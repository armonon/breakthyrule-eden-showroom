import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {books, existingPages} from './living-library.mjs'
import {pages,addresses,SITE,booksSitemap} from './build.mjs'
const docs=existingPages()
for(const b of books.filter(b=>b.added))docs.set(b.url,pages.get(b.url).html)
const decode=s=>s.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&amp;','&')
test('Every library document has one canonical, one heading, a unique title and readable structured data',()=>{
 const urls=new Set(addresses()),titles=new Set(),descriptions=new Set()
 for(const [url,html] of docs){
  assert(urls.has(url),url)
  assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[SITE+url])
  assert.equal(html.match(/<h1\b/g)?.length,1,url)
  const title=html.match(/<title>(.+?)<\/title>/)?.[1],description=html.match(/<meta name="description" content="([^"]+)"/)?.[1]
  assert(title&&description&&!titles.has(title)&&!descriptions.has(description),url)
  titles.add(title);descriptions.add(description)
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
  assert.equal(graph[0].url,SITE+url)
  assert(!/<meta name="robots"[^>]*noindex/i.test(html),url)
  for(const field of ['title','description','image']){
   const tags=prefix=>[...html.matchAll(new RegExp('<meta (?:name|property)="'+prefix+':'+field+'" content="([^"]+)"','g'))].map(m=>m[1])
   assert.equal(tags('og').length,1,url+' '+field)
   assert.deepEqual(tags('twitter'),tags('og'),url+' '+field)
   if(field==='image'){
    const asset=new URL(tags('og')[0])
    assert.equal(asset.origin,SITE)
    assert(fs.existsSync(new URL('../..'+asset.pathname,import.meta.url)),asset.pathname)
   }
  }
  assert(!html.includes('[object Object]'),url)
 }
})
test('The tree lists books in structured data. The subject directory and subjects link every book. Every transcription paragraph matches its edition.',()=>{
 assert(books.length>=50)
 const tree=docs.get('/knowledge/')
 assert(!tree.includes('All books by subject')&&!tree.includes('data-footer-only'))
 assert(tree.includes('href="areas.html"'))
 const graph=JSON.parse(tree.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
 const listed=new Set(graph[0].mainEntity.itemListElement.map(item=>item.url))
 assert.equal(listed.size,books.length)
 for(const b of books){
  assert(listed.has(SITE+b.url),b.url)
  for(const parent of ['/knowledge/areas.html',b.areaUrl])assert(docs.get(parent).includes('href="'+b.url+'"'),b.url)
  const html=docs.get(b.url)
  assert(html.includes('href="'+b.reader+'"'),b.slug)
  if(!b.added)continue
  const article=html.match(/<article>([\s\S]+)<\/article>/)[1]
  const text=[...article.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m=>decode(m[1]))
  assert.deepEqual(text,b.chapters.flatMap(c=>c.b.filter(r=>r[0]==='p'&&r[1]).map(r=>r[1])),b.slug)
  assert.equal(article.match(/<section id=/g).length,b.chapters.length)
 }
})

test('The SVG tree retains all its accessible labels',()=>{
 const original=fs.readFileSync(new URL('../../knowledge/index.html',import.meta.url),'utf8')
 const labels=html=>html.match(/<svg[^>]+id="ktTree"[\s\S]*?<\/svg>/)[0].match(/<title>[^<]*<\/title>/g)
 assert.deepEqual(labels(docs.get('/knowledge/')),labels(original))
})

test('The books sitemap contains exactly one canonical address per volume',()=>{
 const urls=[...booksSitemap().matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
 assert.deepEqual(urls.sort(),books.map(b=>SITE+b.url).sort())
})
test('Both ends of reader navigations opt into view transitions before rendering',()=>{
 for(const [url,html] of docs){
  const head=html.split('</head>')[0]
  assert.equal(head.match(/@view-transition\{navigation:auto\}/g)?.length,1,url)
 }
})
