// The base battle of Thy Valley, checked without a browser: node tools/valley/battle-test.mjs
// A raid you lead: the army an armory gives, sending people in one by one, the thrown bomb, the stars, and that the server,
// playing the same list of moves again (valley-siege.js run), finds exactly the same raid.
import assert from 'node:assert/strict';import path from 'node:path';import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim','valley-siege'])await import(path.join(ROOT,f+'.js'));
const {ValleySim:Sim,ValleySiege:Siege,ValleyRaid:Raid,ValleyLand:L}=globalThis;let n=0;const check=(name,f)=>{f();n++;console.log('ok  '+name);},copy=o=>JSON.parse(JSON.stringify(o));
const grow=(seed,days)=>{const s=Sim.create({seed}),S=s.state;for(let i=0;i<days*2400;i++){s.tick(.1);S.faith=Math.max(S.faith,60);if(i%600===0){const f=S.farms.find(q=>q.done);if(f)s.cast('bless',f.x,f.z);s.cast('miracle',0,8);}s.events.length=0;}S.food=66;S.wood=40;S.stone=20;return s;};
// a village with an armory of the given step (put in by hand beside the fire if the village has not built one), or with none
function packed(sim,tier){const S=sim.state,kept=S.buildings;S.buildings=kept.filter(b=>b.kind!=='armory');if(tier){const from=kept.find(b=>b.kind==='armory'&&b.done)||kept.find(b=>b.kind==='workshop'&&b.done)||kept.find(b=>b.kind==='store'&&b.done)||kept.find(b=>b.done&&!b.ends);S.buildings.push({...from,id:S.nextId++,kind:'armory',tier,done:true,hp:100,x:L.HEARTH.x+11,z:L.HEARTH.z-9});}const p=copy(Siege.pack(sim));S.buildings=kept;return p;}
const home=grow(7,9),away=grow(21,9),ours=packed(home,2),bare=packed(home,0),theirs=packed(away,1);
const plan={village:Siege.check(copy(theirs)),army:Siege.army(Siege.check(copy(ours))),seed:12345,side:'south'};
const HOME=(a)=>[L.HEARTH.x+Math.sin(a)*40,L.HEARTH.z+Math.cos(a)*40];
const held=s=>s.result.taken.food+s.result.taken.wood+s.result.taken.stone;
// send everybody in, a kind at a time, and throw one bomb at the nearest thing still standing
function lead(p){const s=Siege.create(p,Sim),sent={};let bombed=false,i=0;const sides=[0,.5,-.5,1];
 while(!s.result){if(s.n%8===0&&s.reserve.length){const kind=s.reserve[0].kind,[x,z]=HOME(Siege.ANGLE[p.side]+sides[i++%4]*.3),r=s.drop(kind,x,z);assert.ok(r.ok,r.why);sent[kind]=(sent[kind]||0)+1;}
  if(!bombed&&s.n===200){const b=s.sim.state.buildings.find(b=>b.done&&!b.ends&&!['temple','shrine','bridge','trap'].includes(b.kind));assert.ok(b);assert.ok(s.cast('bomb',b.x,b.z).ok);bombed=true;}
  s.step();s.sim.events.length=0;}
 return {s,sent,bombed};}

check('a village with an armory passes the server\'s check unchanged',()=>{for(const p of [ours,theirs]){assert.ok(p.b.some(b=>b[0]==='armory'&&b[5]));assert.equal(JSON.stringify(Siege.check(copy(p))),JSON.stringify(p));}const two=copy(ours);two.b.push([...two.b.find(b=>b[0]==='armory')]);assert.equal(Siege.check(two),null,'two armories');});
check('an armory adds fighters and powder',()=>{const a=Siege.army(Siege.check(copy(ours))),b=Siege.army(Siege.check(copy(bare))),powder=l=>l.filter(q=>q.kind==='bomber').length;console.log('      without',b.length,'with armory 2:',a.length,'of them powder',powder(a));assert.ok(a.length>b.length);assert.ok(powder(a)>0);assert.equal(powder(b),0);assert.ok(a[0].strong>b[0].strong);});
const {s:live,sent,bombed}=lead(plan);
check('a raid you lead: every kind sent in, a bomb thrown, something falls, nobody who defends dies',()=>{const r=live.result,cap=Math.max(3,Siege.worth(plan.village));console.log('      sent',JSON.stringify(sent),'ruin',r.ruin+'%','razed',r.razed,'stars',r.stars,'loot',held(live),'of',cap,'t',r.t);
 assert.deepEqual(Object.keys(sent).sort(),[...Raid.TROOPS].sort());assert.ok(bombed);assert.ok(r.razed>=1);assert.ok(r.ruin>0);assert.equal(r.stars,(r.ruin>=40?1:0)+(r.ruin>=75?1:0)+(held(live)>=cap*.6?1:0));assert.deepEqual(r.dead,[]);assert.equal(live.sim.mine().length,plan.village.p.length);assert.ok(held(live)<=cap);});
check('the same list of moves gives the identical raid',()=>{const again=Siege.run(copy(plan),copy(live.log),Sim);assert.equal(JSON.stringify(again.result),JSON.stringify(live.result));assert.equal(again.n,live.n);assert.deepEqual(again.log,live.log);});
check('the list of moves is accepted, and a made-up kind is refused',()=>{assert.ok(Siege.checkLog(live.log));assert.ok(live.log.some(q=>q[1]==='drop-bomber'));assert.ok(!Siege.checkLog([[1,'drop-dragon',0,30]]));assert.ok(!Siege.checkLog([[1,'drop-',0,30]]));});
check('with nothing ever sent in, the raid ends by itself and takes nothing',()=>{const s=Siege.run(copy(plan),[],Sim);assert.equal(held(s),0);assert.equal(s.result.ruin,0);assert.equal(s.result.stars,0);assert.ok(s.result.t<=Raid.LIMIT+1);console.log('      over after',s.result.t,'s');});
check('nobody can be sent in twice, and a bomb needs somebody who carries powder',()=>{const s=Siege.create(copy(plan),Sim),all=plan.army.length;let ok=0;for(const k of Raid.TROOPS){const have=plan.army.filter(a=>a.kind===k).length;for(let i=0;i<have;i++){assert.ok(s.drop(k,0,48).ok);ok++;}assert.equal(s.drop(k,0,48).ok,false,'one more '+k);}assert.equal(ok,all);assert.equal(s.reserve.length,0);assert.equal(s.log.length,all);
 const forged=Siege.run(copy(plan),Array.from({length:40},(_,i)=>[i,'drop-taker',0,48]),Sim);assert.equal(forged.log.length,plan.army.filter(a=>a.kind==='taker').length);
 const plain={...plan,army:Siege.army(Siege.check(copy(bare)))},t=Siege.create(copy(plain),Sim);assert.equal(t.cast('bomb',0,8).ok,false);assert.equal(t.drop('bomber',0,48).ok,false);assert.equal(t.log.length,0);});
console.log(n+' checks passed');
