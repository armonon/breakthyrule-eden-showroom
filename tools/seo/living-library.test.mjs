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
  assert(!html.includes('[object Object]'),url)
 }
})
test('All books are linked from the tree and their subjects. Every transcription paragraph matches its edition.',()=>{
 assert(books.length>=50)
 for(const b of books){
  for(const parent of ['/knowledge/',b.areaUrl])assert(docs.get(parent).includes('href="'+b.url+'"'),b.url)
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
