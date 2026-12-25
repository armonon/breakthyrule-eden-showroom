// Discover's pure half (discover.js): what residents post and how the charts count. node --test tools/city/discover.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
await import('../../discover.js');const {voice,posts,charts,ranks}=globalThis.BtrDiscover;
const person=(id,o={})=>({id,name:'Person '+id,age:30,look:id*7,job:'cook',jobName:'cook',life:null,lifeName:null,homeName:null,work:null,traits:[],fame:0,doing:'asleep at home',friends:[],mem:[],...o});
const city=(people,news=[])=>({day:5,people,news,finds:[],shops:[]});
test('a memory is put in the first person with its own facts and nothing added',()=>{
 const v=voice('had 15.569307315208562 dollars lifted by Bram Abernathy',1);assert.match(v.text,/16/);assert.match(v.text,/Bram Abernathy/);assert.equal(v.tag,'crime');
 assert.equal(voice('something nobody has written a line for',1),null);assert.match(voice('lost my rent and my room',1).text,/room/);
 assert.match(voice('had to close THE BIJOU',3).text,/The Bijou/);});
test('every number and name in a post comes from what the city said',()=>{
 for(const [mem,...facts] of [['lost 17 dollars somewhere near The False Gate','17','The False Gate'],['bought a bottle of Silver Water from Kit Quill','Silver Water'],['arrested Rafe Fairweather','Rafe Fairweather'],['Finch blew up Hobb House, which I built','Finch','Hobb House'],['Finch blew up the house I live in','Finch'],['Finch chipped in for Hobb House, which I am building','Finch'],['Finch paid for another storey on Hobb House','Finch','another storey','Hobb House'],['Finch paid to mend Hobb House, which I built','Finch','Hobb House'],['was hurt by Kit Quill','Kit Quill'],['heard a stranger shooting in the street on the Moon Temple block','stranger','Moon Temple']])for(let id=0;id<12;id++){const t=voice(mem,id).text;for(const f of facts)assert.ok(t.includes(f),t);for(const d of t.match(/\d+/g)||[])assert.ok(mem.includes(d),t);}});
test('the feed is the same for the same city, holds two posts a person and one goodbye per loss',()=>{
 const people=Array.from({length:20},(_,i)=>person(i,{mem:['lost Ada Fenn','lost Bo Rook','gave alms to Sister Wren','worked out radio']})),c=city(people,[{d:5,h:14,kind:'people',text:'Someone came.'}]);
 const a=posts(c);assert.deepEqual(a,posts(c));assert.equal(new Set(a.map(p=>p.id)).size,a.length);assert.equal(a[0].when,'today, 2 pm');
 const by=new Map();for(const p of a)if(p.by)by.set(p.by.id,(by.get(p.by.id)||0)+1);assert.ok([...by.values()].every(n=>n<=2));
 assert.equal(a.filter(p=>/Ada Fenn/.test(p.text)).length<=1,true);assert.equal(a.filter(p=>p.tag==='goodbye').length<=2,true);});
test('charts count the people, order them and show movement since the last visit',()=>{
 const c=city([person(1,{fame:9,doing:'eating at CAFE 1893'}),person(2,{fame:40,doing:'working at CAFE 1893',friends:['Person 1'],mem:['had 5 dollars lifted by Person 1','had 7 dollars lifted by Person 1']}),person(3,{doing:'being odd'})]),list=charts(c),of=id=>list.find(x=>x.id===id);
 assert.deepEqual(of('fame').rows.map(r=>r.name),['Person 2','Person 1']);assert.equal(of('places').rows[0].value,2);assert.equal(of('places').rows[0].name,'Cafe 1893');
 assert.deepEqual([of('fingers').rows[0].label,of('fingers').rows[0].note],['$12','2 pockets']);assert.equal(of('doing').rows.reduce((a,r)=>a+r.value,0),3);
 const now=charts(c,{...ranks(list),fame:['Person 1','Person 9']}).find(x=>x.id==='fame').rows;assert.equal(now[0].move,'new');assert.equal(now[1].move,-1);});
test('what the city can say today has a voice',()=>{
 const src=fs.readFileSync(new URL('../../nu-apple-society.js',import.meta.url),'utf8');assert.match(src,/lifted by/);
 for(const v of JSON.parse(fs.readFileSync(new URL('../../assets/discover/videos.json',import.meta.url))).music)for(const f of [v.audio,v.file,v.cover,...(v.scenes||[])].filter(Boolean))assert.ok(fs.existsSync(new URL('../..'+f,import.meta.url)),f);});
