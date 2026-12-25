// What Nu Apple's residents build (nu-apple-works.js, and the building part of nu-apple-society.js):
//   node --test tools/city/works.test.mjs
import assert from 'node:assert/strict';import fs from 'node:fs';import test from 'node:test';
for(const f of ['npc-brain','nu-apple-works','nu-apple-society'])await import(`../../${f}.js`);
const {obstacles,blocked}=await import('./works-clear.mjs');
const {NuAppleSociety:City,NuAppleWorks:W}=globalThis;
const walk=JSON.parse(fs.readFileSync('assets/city/nu-apple-walk.json','utf8')),layout=JSON.parse(fs.readFileSync('night-layout.json','utf8')),D=City.HOUR*24;
const make=(o={})=>City.create({seed:7,walk,layout,...o});
// a day goes by at once: the clock jumps and the city's daily round is run
const days=(c,n)=>{for(let i=0;i<n;i++){c.state.t+=D;c.tick(.01);c.events.length=0;}};
test('every lot stands on open pavement with a way round it, and off the roofs of nothing',()=>{
 const g=City.decodeWalk(walk),cell=(x,z)=>g.cells[Math.floor(x-g.x0)+Math.floor(z-g.z0)*g.w];
 for(const s of W.SITES){if(s.size==='roof'){const l=layout.landmarks.find(l=>l.id===s.lm);assert.ok(Math.abs(s.x-l.x)+s.w/2<l.w/2&&Math.abs(s.z-l.z)+s.d/2<l.d/2+1,s.id);continue;}
  for(let x=s.x-s.w/2-1.4;x<=s.x+s.w/2+1.4;x+=.5)for(let z=s.z-s.d/2-1.4;z<=s.z+s.d/2+1.4;z+=.5)assert.equal(cell(x,z),1,`${s.id} at ${x},${z}`);}
 for(const a of W.SITES)for(const b of W.SITES)if(a!==b&&a.size!=='roof'&&b.size!=='roof')assert.ok(Math.abs(a.x-b.x)>(a.w+b.w)/2+1||Math.abs(a.z-b.z)>(a.d+b.d)/2+1,a.id+' '+b.id);});
test('nothing is built over the climbing practice, the rooftop routes, the zip lines or the leaf carts',()=>{const list=obstacles();assert.ok(list.length>300);for(const s of W.SITES)assert.deepEqual(blocked(s,{lot:14,yard:6,corner:3.4,roof:3.4}[s.size],list),[],s.id);});
test('the timetable only grows, never two works on a site, and only what fits',()=>{let last=0;
 for(let d=W.START;d<460;d+=1.5){const p=W.plan(d);assert.ok(p.length>=last);last=p.length;assert.equal(new Set(p.map(w=>w.site)).size,p.length);for(const w of p){assert.ok(W.clean(w),w.site+' '+w.kind);assert.ok(w.t0<=Math.max(d,W.START));}assert.ok(p.filter(w=>W.progress(w,d)<1).length<=2);}
 assert.equal(last,W.SITES.length);});
test('a new city builds by itself, and every open way stays open',()=>{const c=make(),S=c.state;assert.equal(S.works.length,0);S.finds.push('tram');S.era=3;days(c,130);
 console.log('  after 130 days:',S.works.map(w=>w.kind+w.level).join(' '),'| fund',Math.round(S.fund));
 assert.ok(S.works.length>=10,'works: '+S.works.length);assert.ok(S.works.filter(w=>!w.done).length<=1);assert.equal(new Set(S.works.map(w=>w.site)).size,S.works.length);
 assert.ok(new Set(S.works.map(w=>w.kind)).size>=5,'kinds');assert.ok(S.works.every(w=>w.name&&w.by));
 // every shop's stand and every door can still be reached from the first
 const g=c.grid,seen=new Uint8Array(g.cells.length),q=[g.snap(-15,-30)];seen[q[0]]=1;while(q.length){const i=q.pop();for(const j of [i-1,i+1,i-g.w,i+g.w])if(j>=0&&j<seen.length&&!seen[j]&&g.cells[j]){seen[j]=1;q.push(j);}}
 let open=0,reach=0;for(let i=0;i<seen.length;i++)if(g.cells[i]){open++;reach+=seen[i];}assert.ok(reach/open>.99,'reached '+reach/open);
 const f=c.full();assert.ok(f.works.every(w=>W.clean(w)));assert.ok(!f.blocks.some(b=>/^work/.test(b.id)));assert.ok(f.people.some(p=>/House$/.test(p.homeName||'')),'somebody lives in a new house');
 for(const w of S.works.filter(w=>W.site(w.site).size!=='roof')){const s=W.site(w.site);assert.ok(!S.residents.some(r=>!r.inside&&Math.abs(r.x-s.x)<s.w/2-.5&&Math.abs(r.z-s.z)<s.d/2-.5),'nobody inside '+w.site);}
 const back=make({saved:JSON.parse(c.save())});assert.deepEqual(back.full().works,f.works);assert.ok(back.view('nobody')===null);});
test('a city from before starts with the timetable, named, and lives on',()=>{const c=make();days(c,3);const old=JSON.parse(c.save());delete old.works;delete old.fund;old.t+=D*300;const b=make({saved:old});
 assert.ok(b.state.works.length>=9);assert.ok(b.state.works.every(w=>w.by&&w.name));const n=b.state.works.length;for(let i=0;i<400;i++)b.tick(.5);days(b,30);assert.ok(b.state.works.length>n);});
test('cash builds a city of your own: four payments finish a house, a paid storey comes next, nothing else is let through',()=>{
 let L=W.local(null,()=>'Finch'),going=()=>L.works().filter(w=>W.progress(w,L.clock())<1);assert.deepEqual(L.works().map(w=>w.site),W.plan(300).map(w=>w.site));
 const w=going()[0],up=L.works().find(q=>W.offer(q,L.clock())==='grow');assert.equal(going().length,1);assert.equal(L.chip(w.id,'grow',1),false);assert.equal(L.chip(999,'work',1),false);
 assert.ok(L.chip(up.id,'grow',W.price(up,'grow')));assert.equal(L.chip(up.id,'grow',1),false,'never paid twice');assert.equal(W.offer(w,L.clock()),'grow','what the crew was on is finished');assert.equal(going()[0].id,up.id);assert.equal(up.level,2);
 for(let i=0;i<200;i++)L.tick(1);assert.equal(W.progress(up,L.clock()),1,'up within minutes');
 L=W.local(null,()=>'Finch');const h=going()[0];
 for(let i=0;i<3;i++){assert.equal(W.offer(h,L.clock()),'work');assert.ok(L.chip(h.id,'work',W.price(h,'work')));}assert.equal(W.offer(h,L.clock()),'grow');assert.equal(h.gift,'Finch');
 L=W.local(JSON.parse(L.save()),()=>'Finch');assert.equal(L.works().find(q=>q.id===h.id).gift,'Finch','kept');for(let i=0;i<90;i++)L.tick(1);assert.equal(going().length,1,'the next one begins by itself');
 // paid for to the end, everything the city has room for stands, one at a time
 for(let i=0;i<4000;i++){L.tick(60);const g=going();assert.ok(g.length<2);if(g[0])L.chip(g[0].id,'work',1);}assert.equal(L.works().length,W.SITES.length);assert.ok(L.works().every(q=>W.clean(q)));
 for(const bad of [{},{v:1},{v:1,d:NaN,works:[]},{v:1,d:301,works:[{site:'x'}]},'x',[]])assert.equal(W.local(bad).works().length,10);
 for(const k of Object.keys(W.KINDS))assert.ok(W.price({kind:k},'work')>=40&&W.price({kind:k},'grow')>W.price({kind:k},'work'));});
