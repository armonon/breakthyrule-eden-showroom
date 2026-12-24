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
console.log('PASS the One World: year',w.year(),'·',w.people(),'people ·',S.cities.length,'towns ·',S.b.length,'standing ·',S.found.length,'arts · save',Math.round(sv.length/1024),'KB');
