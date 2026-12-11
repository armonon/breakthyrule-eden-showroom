// Brings the books that have been read (~/Projects/eden-library; its reader.mjs runs a free AI on this computer) into Thy
// Valley: assets/valley/books/index.json for the villagers, and one page for each book with every page's summary.
//   node tools/valley/import-books.mjs [library folder]
// Players get new books with the next release; nothing here publishes anything.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';
const LIB=path.resolve(process.argv[2]||path.join(os.homedir(),'Projects/eden-library')),OUT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../assets/valley/books'),load=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const RISKY=/\b(gun|powder|poison|acid|explo\w*|fire|burn\w*|flame|knife|bleed\w*|mercury|lead pipe|drug|opium|bullet|cannon|shoot\w*|shot|weapon|sword|varnish|electric shock)\b/i,TALK=/\b(the (writer|author|page|text|petitioners?|book) |as the note|by the note|printed table|true Christian)/i;
// Things people have tried for centuries and nobody can do. The valley may try them too, and learns why not.
const NEVER=[[/equal weights on a light wheel/i,'A wheel with weights stops in the end, however they are hung. What you get out is never more than you put in.'],[/whether the heavier weight rises/i,'A light weight does not lift a heavier one by itself. It has to fall further than the heavy one rises.']];
const list=[];fs.mkdirSync(OUT,{recursive:true});
for(const b of load(path.join(LIB,'shelf.json')).books.filter(b=>b.status==='read').sort((a,c)=>(a.readOn||'').localeCompare(c.readOn||''))){const d=path.join(LIB,'books',b.id),pages=load(path.join(d,'pages.json')),w=load(path.join(d,'book.json')),all=[];
 for(const p of pages)for(const [k,t] of [['t',p.useful],['w',p.wisdom]]){const s=String(t||'').replace(/\s+/g,' ').trim();if(s.length<30||s.length>(k==='t'?175:118)||RISKY.test(s)||TALK.test(s))continue;const l={i:p.i,p:p.page||'',k,t:s},no=k==='t'&&NEVER.find(q=>q[0].test(s));if(no)l.no=no[1];all.push(l);}
 // forty at most, spread over the whole book, and never without the impossible ones
 const thin=(l,n)=>l.length<=n?l:l.filter((q,i)=>q.no||Math.floor(i*n/l.length)!==Math.floor((i-1)*n/l.length)),lessons=[...thin(all.filter(l=>l.k==='t'),18),...thin(all.filter(l=>l.k==='w'),24)].sort((a,c)=>a.i-c.i);
 list.push({id:b.id,title:b.title.replace(/\s*\((ed|trans)\..*\)$/,''),author:b.author,year:String(b.year||''),ia:b.ia,reader:b.reader,pages:pages.length,short:w.short,lessons});
 fs.writeFileSync(path.join(OUT,b.id+'.html'),fs.readFileSync(path.join(d,'index.html'),'utf8').replace('<a href="../../index.html">The valley library</a>','<a href="/valley.html">Thy Valley</a>').replace(/<div class="pg( soft)?">(<a href="[^"]*\/page\/n(\d+)")/g,'<div class="pg$1" id="p$3">$2'));}
for(const f of fs.readdirSync(OUT))if(f.endsWith('.html')&&!list.some(b=>b.id+'.html'===f))fs.rmSync(path.join(OUT,f));
fs.writeFileSync(path.join(OUT,'index.json'),JSON.stringify({books:list})+'\n');console.log(list.map(b=>`${b.title}: ${b.lessons.filter(l=>l.k==='t').length} to try, ${b.lessons.filter(l=>l.k==='w').length} to live by`).join('\n')||'no finished book yet');
