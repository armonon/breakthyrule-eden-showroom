// Checks the One World's rules (one-world-sim.js, one-world-shape.js) without a browser: node tools/one-world/sim-test.mjs
// Years of it are lived in seconds: it must keep growing, stay the same world when lived twice, and never build badly.
import assert from 'node:assert/strict';
const R=new URL('../../',import.meta.url);await import(new URL('one-world-shape.js',R));await import(new URL('one-world-sim.js',R));
const {OneWorldSim:Sim,OneWorldShape:G}=globalThis,Y=Sim.YEAR;
const w=Sim.create({seed:21,names:['Tavi','Petra']}),S=w.state,marks=[];
assert.equal(S.cities.length,1);assert.equal(S.people[0].n,'Tavi','the first people take the names they are given');assert.equal(S.b.length,0,'it starts with a fire and nothing else');
for(let y=1;y<=12;y++){for(let i=0;i<Y;i++)w.beat();marks.push([w.people(),S.stats.built,S.cities.length,S.found.length,S.works.length]);}
console.log(marks.map((m,i)=>`y${i+1}: ${m[0]} people, ${m[1]} built, ${m[2]} towns, ${m[3]} arts, ${m[4]} landmarks`).join('\n'));
for(let i=1;i<marks.length;i++){assert.ok(marks[i][1]>marks[i-1][1]+150,'building never stops (year '+(i+1)+')');assert.ok(marks[i][3]>marks[i-1][3],'something new is found every year');}
assert.ok(marks[11][0]>marks[3][0]*2.5&&marks[3][0]>marks[0][0]*1.5,'more and more people');assert.ok(marks[11][2]>12,'new towns are founded');assert.ok(marks[11][4]>20,'landmarks are imagined');
assert.ok(S.found.length>Sim.ARTS.length,'arts go on after the ones that have names: '+S.found.slice(-2).map(a=>a.n).join(', '));
assert.ok(Math.max(...S.b.map(b=>b.f))>=9,'they build high');assert.ok(new Set(S.cities.map(c=>c.plan)).size>=3,'towns lay their streets differently');
// nothing stands on anything else, in the water, or in a street
let over=0,wet=0;const live=S.b.filter(b=>b.u!=='field');for(let i=0;i<live.length;i++){const a=live[i];if(w.land.height(a.x,a.z)<.5)wet++;for(let j=i+1;j<live.length;j++){const b=live[j];if(Math.abs(a.x-b.x)<40&&Math.abs(a.z-b.z)<40&&w.boxes(a,b,-.3))over++;}}
assert.equal(over,0,'buildings overlap');assert.equal(wet,0,'buildings in the water');
// every design can be drawn, and a child differs from its parent
for(const d of S.d){const p=G.parts(d,{s:3,f:5,w:d.w,d:d.d});assert.ok(p.length&&p.every(q=>q.length===13&&q.every(Number.isFinite)),'a design that cannot be drawn');}
assert.ok(new Set(S.d.map(d=>[d.plan,d.roof,d.mat].join())).size>40,'many kinds of building: '+new Set(S.d.map(d=>[d.plan,d.roof,d.mat].join())).size);
// what is sent
const now=w.now(0);assert.ok(now.regions.length>50&&now.cities.length===S.cities.length&&now.news.length>10);assert.ok(JSON.stringify(now).length<60000,'the poll stays small');
let n=0;for(const [k] of now.regions){const r=w.region(k);n+=r.b.length;for(const b of r.b)if(b[7])assert.ok(r.d[b[7]],'a building without its design');assert.ok(JSON.stringify(r).length<140000,'a square of the world stays small');}assert.equal(n,S.b.length);
assert.equal(w.now(S.beat+1).regions.length,0,'nothing has changed since now');
// the same saved world lived twice is the same world; and a dream from outside is made safe
const sv=w.save(),a=Sim.create({saved:JSON.parse(sv)}),b=Sim.create({saved:JSON.parse(sv)});for(let i=0;i<Y;i++){a.beat();b.beat();}assert.equal(a.save(),b.save(),'the same beats give the same world');
let q=null;for(let i=0;i<Y&&!q;i++){a.beat();q=a.wish();}assert.ok(q&&q.what&&q.limit.h>8,'somebody wishes for a landmark');
assert.equal(a.give(q.id,{parts:'no'}),false);assert.equal(a.give(q.id+1,{parts:[]}),false);
const wild={name:'<b>The Test</b> Tower{}',what:'x'.repeat(900),why:'because',parts:[{solid:'box',x:0,y:0,z:0,w:9e9,h:5,d:6,material:'stone',colour:'zz'},{solid:'nonsense',x:1e9,y:400,z:-1e9,w:2,h:900,d:2},{solid:'dome',x:0,y:50,z:0,w:4,h:3,d:4,colour:'ff8800'},null,7]};
assert.equal(a.give(q.id,wild),true);for(let i=0;i<3;i++)a.beat();const made=a.state.works[a.state.works.length-1];assert.equal(made.n,'bThe Testb Tower');assert.ok(made.what.length<=120&&made.h<=q.limit.h+.01);
for(const p of made.parts){assert.ok(p.every(Number.isFinite));assert.ok(Math.abs(p[1])<=q.limit.r&&Math.abs(p[3])<=q.limit.r&&p[4]<=q.limit.r*2,'a part outside its plot');}
assert.ok(made.parts.some(p=>p[0]===5&&p[2]<=5.01),'the floating dome was let down onto the box');
assert.equal(G.work({parts:[]},{}),null);assert.equal(G.work(null,{}),null);
// with a shelf of old pages (one-world-pages.js): they are read one after another, built as they say, copied, and drift
await import(new URL('one-world-pages.js',R));const pages=globalThis.OneWorldPages,book=JSON.parse((await import('node:fs')).readFileSync(new URL('one-world-pages.json',R),'utf8'));
assert.deepEqual(pages.map(p=>p.id),book.map(p=>p.id),'the two files tell of the same pages');
for(const p of book){const flat=p.parts.flat(3);assert.ok(p.quote.length>20&&p.by&&p.title&&p.page&&flat.every(Number.isFinite)&&p.parts.every(q=>p.mats[q[1]]),'a page that cannot be shown: '+p.id);assert.ok(Math.hypot(p.w,p.d)/2<40,'too wide for the search round a building: '+p.id);}
{const before=Sim.create({seed:21,names:['Tavi','Petra']});for(let i=0;i<2*Y;i++)before.beat();const sv=JSON.parse(before.save());assert.ok(!('read' in sv),'a world without the shelf knows nothing of it');
 const v=Sim.create({saved:sv,pages}),V=v.state;for(let i=0;i<9*Y;i++)v.beat();const own=V.works.filter(k=>k.pg),B=V.b.filter(b=>b.u!=='field'),P=new Map(pages.map(p=>[p.id,p])),of=b=>P.get(byId(V.works,b.wk)?.pg||byId(V.d,b.g)?.pg);function byId(a,i){return i?a.find(q=>q.i===i):null;}
 assert.ok(own.length>25,'pages are read: '+own.length);assert.equal(new Set(own.map(k=>k.pg)).size,own.length,'no page twice');for(const k of own)assert.ok(P.get(k.pg).needs.every(a=>V.found.some(f=>f.k===a&&f.t<=k.t)),'built before its art was found: '+k.pg);
 let copies=0;for(const b of B){const p=of(b);if(!p)continue;copies++;assert.ok(Math.abs(b.w-p.w)<.06&&Math.abs(b.d-p.d)<.06&&b.f===1,'a page building keeps its size: '+p.id);}assert.ok(copies>own.length,'neighbours copy');assert.ok(V.d.some(d=>d.pr&&!d.pg),'and make it their own');
 let bad=0;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(Math.abs(B[i].x-B[j].x)<90&&Math.abs(B[i].z-B[j].z)<90&&v.boxes(B[i],B[j],-.3))bad++;assert.equal(bad,0,'buildings overlap beside a page building');
 const s2=v.save(),a=Sim.create({saved:JSON.parse(s2),pages}),b=Sim.create({saved:JSON.parse(s2),pages});for(let i=0;i<Y/2;i++){a.beat();b.beat();}assert.equal(a.save(),b.save(),'with pages too, the same beats give the same world');
 const off=Sim.create({saved:JSON.parse(s2)});for(let i=0;i<Y;i++)off.beat();assert.ok(off.state.b.length>0,'and the shelf can be taken away again');
 console.log('pages:',own.length,'read,',copies-own.length,'copies,',B.filter(b=>byId(V.d,b.g)?.pr).length,'houses descended from a page');}
console.log('PASS the One World: year',w.year(),'·',w.people(),'people ·',S.cities.length,'towns ·',S.b.length,'standing ·',S.found.length,'arts · save',Math.round(sv.length/1024),'KB');
