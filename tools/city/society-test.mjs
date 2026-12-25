// Checks Nu Apple's society (nu-apple-society.js) in Node, on the real walking map and layout:
//   node tools/city/society-test.mjs
// residents and their days, the ways of life, the changing city, what the city remembers of players, saving.
import assert from 'node:assert/strict';
import fs from 'node:fs';
await import('../../npc-brain.js');await import('../../nu-apple-works.js');await import('../../nu-apple-society.js');
const {NuAppleSociety:City}=globalThis;
const walk=JSON.parse(fs.readFileSync('assets/city/nu-apple-walk.json','utf8')),layout=JSON.parse(fs.readFileSync('night-layout.json','utf8'));
const make=(o={})=>City.create({seed:7,walk,layout,...o});
const run=(c,seconds,step=.5,each=null)=>{for(let t=0;t<seconds;t+=step){c.tick(step);each?.(c);c.events.length=0;}};
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);// --only=endless runs one check that stands on its own
const ok=(name,fn)=>{if(only&&!name.startsWith(only))return;const t=Date.now();fn();console.log('PASS',name,`(${((Date.now()-t)/1000).toFixed(1)} s)`);};
const H=City.HOUR,D=H*24;
const grid=City.decodeWalk(walk),cell=(x,z)=>grid.cells[Math.floor(x-grid.x0)+Math.floor(z-grid.z0)*grid.w];

let city;
ok('the first residents',()=>{city=make();const S=city.state;
 assert.equal(S.residents.length,118);assert.equal(new Set(S.residents.map(r=>r.id)).size,118);
 for(const r of S.residents){assert.match(r.first+' '+r.last,/^[A-Z][a-z]+ [A-Z][A-Za-z']+$/);assert.ok(City.JOBS[r.job],r.job);assert.ok(r.brain);}
 const homes=new Set(layout.landmarks.map(l=>l.id));assert.ok(S.residents.every(r=>r.home===null||homes.has(r.home)));
 assert.ok(S.residents.filter(r=>r.life==='homeless').length>=4,'a few sleep rough');
 assert.ok(S.residents.filter(r=>r.job==='cop').length>=6,'police');assert.ok(S.residents.some(r=>r.life==='preacher'),'a preacher');
 assert.ok(S.shops.length>=14&&S.shops.length<=22,'shop fronts: '+S.shops.length);assert.ok(S.shops.filter(s=>s.open&&s.owner).length>=10,'kept shops');
 for(const s of S.shops)assert.notEqual(cell(s.stand.x,s.stand.z),0,'a shop stand on open ground');
 const friends=S.residents.filter(r=>Object.keys(r.friends).length).length;assert.ok(friends>90,'most know someone: '+friends);});

ok('the same seed lives the same city',()=>{const a=make(),b=make();run(a,600);run(b,600);assert.equal(a.save(),b.save());});

let acts=new Map(),offGround=0,samples=0,inside=[];
ok('three days: they walk the streets, work, eat, sleep and meet',()=>{const start=new Map(city.state.residents.map(r=>[r.id,[r.x,r.z]]));
 run(city,D*3,.5,c=>{if(Math.floor(c.state.t*2)%600)return;let n=0;for(const r of c.state.residents){if(r.inside||r.jail||r.hosp||r.away)continue;n++;samples++;if(cell(r.x,r.z)===0)offGround++;const a=City.ACTS[r.act];acts.set(a,(acts.get(a)||0)+1);}inside.push(c.state.residents.length-n);});
 const moved=city.state.residents.filter(r=>{const s=start.get(r.id);return s&&Math.hypot(r.x-s[0],r.z-s[1])>3;}).length;
 console.log('  doings seen out of doors:',JSON.stringify(Object.fromEntries([...acts].sort((a,b)=>b[1]-a[1]))));
 console.log('  indoors over the days:',Math.min(...inside),'to',Math.max(...inside),'of',city.state.residents.length,'| off the walking map:',offGround,'of',samples);
 assert.ok(moved>80,'people get about: '+moved);assert.ok(offGround/samples<.01,'people stay on the walking map');
 for(const a of ['work','stroll','social','eat'])assert.ok(acts.get(a)>0,a+' seen');assert.ok(acts.size>=10,'many kinds of doing: '+acts.size);
 assert.ok(Math.max(...inside)-Math.min(...inside)>15,'people go in and come out');
 const hungry=city.state.residents.filter(r=>r.brain.needs.hunger>95).length;assert.ok(hungry<15,'nobody starves: '+hungry);
 assert.ok(city.state.residents.some(r=>r.mem.length>0),'memories');
 const doing=city.doing(city.state.residents.find(r=>!r.inside));assert.ok(typeof doing==='string'&&doing.length>3);});

ok('ways of life: preacher, followers, monks, magicians, thieves, cops, the homeless, gangs, a mayor',()=>{
 run(city,D*4);const S=city.state,lives={};for(const r of S.residents)if(r.life)lives[r.life]=(lives[r.life]||0)+1;
 console.log('  lives:',JSON.stringify(lives),'| gangs:',JSON.stringify(Object.values(S.gangs).map(g=>[g.name,g.block,S.residents.filter(r=>r.gang===g.id).length])),'| stats:',JSON.stringify(S.stats));
 console.log('  mayor:',S.mayor&&city.byId(S.mayor.id)?.first+' '+city.byId(S.mayor.id)?.last,S.mayor?.plan,'| demigod:',S.demigod&&city.byId(S.demigod)?.first);
 assert.ok(lives.follower>0,'the preacher has followers');assert.ok(lives.monk>0,'monks');assert.ok(lives.magician>0,'magicians');
 assert.ok(S.mayor,'a mayor was elected');assert.ok(S.news.some(n=>n.kind==='civic'),'election news');
 assert.ok(S.stats.stolen>0,'thieves steal');assert.ok(S.stats.jailed>0,'cops catch someone');
 assert.equal(Object.keys(S.gangs).length,2);assert.ok(Object.values(S.gangs).every(g=>layout.landmarks.some(l=>l.id===g.block)),'each gang holds a block');
 assert.ok(S.residents.filter(r=>r.life==='demigod').length<=1,'one demigod at a time');
 // monks keep their order by the Sunken Gardens at dawn
 const c2=make({seed:11});const order=[];run(c2,D*2,.5,c=>{const h=c.hour();if(h>5.5&&h<6.5){for(const r of c.state.residents)if(r.life==='monk'&&City.ACTS[r.act]==='meditate'&&!r.inside)order.push(r.z);}});
 assert.ok(order.length>0,'monks meditate at dawn');assert.ok(order.every(z=>z<-80),'beside the gardens, by the pyramid');});

ok('a sermon draws followers and a trick draws watchers',()=>{const c=make({seed:3});const seen={sermon:0,trick:0,watch:0};
 run(c,D*2,.5,c=>{for(const s of c.state.shows)seen[s.kind==='sermon'?'sermon':s.kind==='trick'?'trick':'other']=1;for(const r of c.state.residents)if(City.ACTS[r.act]==='watch'&&!r.inside)seen.watch++;});
 assert.ok(seen.sermon&&seen.trick,'shows: '+JSON.stringify(seen));assert.ok(seen.watch>0,'people stop to watch');});

ok('a homeless person can be taken in',()=>{const c=make({seed:5});const S=c.state;const h=S.residents.find(r=>r.life==='homeless');const host=S.residents.find(r=>r.home&&r.traits.includes('kind'))||S.residents.find(r=>r.home);
 host.traits=['kind','generous'];host.money=400;host.tookIn=0;h.x=host.x+3;h.z=host.z;h.inside=false;run(c,D*2);assert.ok(S.stats.taken>0,'someone was taken in');assert.ok(S.residents.some(r=>r.mem.some(m=>/took me in/.test(m.text))));});

ok('the city changes: discoveries, ages, businesses',()=>{const c=make({seed:9});const S=c.state;const open0=S.shops.filter(s=>s.open).length;
 S.know=700;for(const r of S.residents)if(r.age<60&&r.traits.includes('diligent'))r.money=500;
 c.debug.daily();assert.ok(S.finds.length>=7,'discoveries: '+S.finds.join());assert.ok(S.era>=4,'the age of '+City.ERAS[S.era].name);
 run(c,D*4);const kinds=S.shops.filter(s=>s.open||s.fitting).map(s=>City.BIZ[s.biz]);
 console.log('  shops:',open0,'open at first, now',S.shops.filter(s=>s.open).length,'| new kinds:',kinds.filter(b=>b.find).map(b=>b.name).join(', '),'| people:',S.residents.length);
 assert.ok(S.stats.opened>0,'a business opened');assert.ok(kinds.some(b=>b.find),'a business only an age could bring');
 assert.ok(S.residents.length>118,'denser with the ages: '+S.residents.length);
 const f=c.full();assert.equal(f.era,S.era);assert.ok(f.shops.every(s=>typeof s.name==='string'));});

ok('the city remembers what a player does, block by block',()=>{const c=make({seed:13});run(c,H*2);const S=c.state;
 const crowd=S.residents.filter(r=>!r.inside);const at=crowd[0];const before=c.view('p1');assert.equal(before,null);
 const res=c.report({pid:'p1',name:'Rook',kind:'carjack',x:at.x,z:at.z});assert.ok(res.ok&&res.witnesses>0,'witnesses: '+JSON.stringify(res));
 const v=c.view('p1');assert.ok(v.wanted>0,'someone called the cops');assert.ok(Object.values(v.blocks).some(x=>x<0),'a block thinks less of them');assert.ok(Object.values(v.people).every(x=>x<0));
 const w=S.residents.find(r=>r.op.p1<-20);assert.ok(w.mem.some(m=>/drag a driver/.test(m.text)),'a witness remembers');
 // they tell their friends
 const friend=S.residents.find(r=>!(r.op.p1)&&r!==w);c.debug.talk(w,friend);c.debug.talk(w,friend);assert.ok(friend.op.p1<0,'news travels');
 // a victim of kindness remembers it too, and the block warms
 const poor=S.residents.find(r=>r.life==='homeless')||S.residents.find(r=>r.money<30&&r!==w)||S.residents[1];/* all of them may have been taken in by now */poor.inside=false;const k=c.report({pid:'p2',name:'Wren',kind:'kindness',x:poor.x,z:poor.z,victim:poor.id});assert.ok(k.ok);assert.ok(poor.op.p2>30);assert.ok(poor.mem.some(m=>/five dollars/.test(m.text)));
 const hurtOne=S.residents.find(r=>!r.inside&&r.job!=='cop');c.report({pid:'p1',name:'Rook',kind:'hurt',x:hurtOne.x,z:hurtOne.z,victim:hurtOne.id});assert.ok(hurtOne.hosp>0,'to the clinic');
 run(c,H*20);assert.ok(!hurtOne.hosp,'back from the clinic');assert.ok(hurtOne.op.p1<=-60,'and does not forget');
 // a building of theirs brought down: whoever built it never forgives it, wherever they were; a made-up one is refused
 if(!S.works.some(w=>w.done))S.works.push({...globalThis.NuAppleWorks.plan(100)[0],id:900,done:true});const wk=S.works.find(w=>w.done),spot=globalThis.NuAppleWorks.site(wk.site),maker=S.residents.find(r=>r.job!=='cop');wk.by=maker.id;
 assert.ok(c.report({pid:'p4',name:'Finch',kind:'wreck',x:spot.x,z:spot.z,work:wk.id}).ok);assert.equal(maker.op.p4,-100);assert.ok(maker.mem.some(m=>/^Finch blew up .+, which I built$/.test(m.text)));
 assert.equal(c.report({pid:'p5',kind:'wreck',x:spot.x,z:spot.z,work:99999}).ok,false);assert.equal(c.report({pid:'p5',kind:'wreck',x:spot.x+60,z:spot.z,work:wk.id}).ok,false);
 // cash in the box: a quarter of the work done, a name on the plate, and whoever builds it thinks well of the giver
 {const W=globalThis.NuAppleWorks,now=()=>(S.t/W.HOUR+W.START_HOUR)/24;for(const w of S.works)w.done=true;const h=S.works.find(w=>w.id===wk.id);Object.assign(h,{kind:h.kind,level:1,done:false,t0:now(),t1:now()+2});const chip=(what,o={})=>c.report({pid:'p6',name:'Finch',kind:'chip',x:spot.x,z:spot.z,work:h.id,what,...o});
  const first=chip('work');assert.ok(first.ok);assert.ok(Math.abs(W.progress(h,now())-.25)<.02);assert.equal(h.gift,'Finch');assert.ok(maker.op.p6>=30);assert.ok(maker.mem.some(m=>/^Finch chipped in for .+, which I am building$/.test(m.text)));
  assert.equal(chip('grow').ok,false);assert.equal(chip('work',{x:spot.x+60}).ok,false);assert.equal(chip('nonsense').ok,false);for(let i=0;i<3;i++)assert.ok(chip('work').ok);assert.ok(h.done,'finished at once');assert.equal(chip('work').ok,false);assert.ok(chip('mend').ok);
  const g=S.works.find(w=>w.done&&w.level<W.KINDS[w.kind].levels)||Object.assign(h,{kind:'townhouse'}),gs=W.site(g.site),lv=g.level,fund=S.fund;assert.ok(c.report({pid:'p7',name:'Wren',kind:'chip',x:gs.x,z:gs.z,work:g.id,what:'grow'}).ok);assert.equal(g.level,lv+1);assert.equal(g.done,false);assert.equal(S.fund,fund,'the fund pays nothing');assert.ok(c.full().works.find(w=>w.id===g.id).gift);}
 assert.equal(c.report({pid:'p3',kind:'nonsense',x:0,z:-40}).ok,false);});

ok('saving and coming back',()=>{const json=city.save();const back=City.create({walk,layout,saved:JSON.parse(json)});assert.equal(back.state.residents.length,city.state.residents.length);assert.equal(back.state.mayor?.id,city.state.mayor?.id);
 run(back,H*3);assert.ok(back.state.residents.filter(r=>!r.inside).length>10);
 const f=JSON.stringify(city.frame()),full=JSON.stringify(city.full());console.log('  a frame is',f.length,'bytes; who everybody is',full.length,'bytes; a save',json.length,'bytes');assert.ok(f.length<9000);});
ok('endless: after the last discovery new ages keep coming, each needing more; hard times and booms come round',()=>{const c=make(),S=c.state;S.finds=City.FINDS.map(f=>f.id);S.era=City.ERAS.length-1;S.know=City.FINDS.at(-1).know+460;
 const seen=new Set();run(c,D*1.05,.5);assert.equal(S.later,1,'one later age');const n1=c.full().eraName;assert.ok(!City.ERAS.some(e=>e.name===n1),n1);
 S.know=1e6;run(c,D*3,.5);assert.ok(S.later>=3);assert.notEqual(c.full().eraName,n1);
 /* they come by chance (7 and 8 days in a hundred), so watch until both have been, not a fixed few weeks */for(let i=0;i<160&&!(seen.has('bust')&&seen.has('boom'));i++){S.times.until=0;run(c,D,1);seen.add(S.times.kind);}assert.ok(seen.has('bust')&&seen.has('boom'),[...seen].join());
 const b=City.create({seed:7,walk,layout,saved:JSON.parse(c.save())});assert.equal(b.full().eraName,c.full().eraName);assert.equal(b.state.later,S.later);});
console.log('all society checks passed');
