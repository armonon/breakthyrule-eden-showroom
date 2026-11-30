// node --test server/fort.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createFortService,FortError} from './fort.mjs';
import {createFortServer} from './fort-server.mjs';
import {openFortStorage} from './fort-storage.mjs';
const F=globalThis.FortRules;

// A simulated player: keeps its own copy of the world purely from what the server sends, as the browser does.
function client(service,entry){
  const c={token:entry.token,id:entry.you,team:entry.team,code:entry.code,world:null,events:[],players:[],messages:0};
  c.close=service.subscribe(c.token,message=>{c.messages++;
    if(message.type==='world')c.world=F.deserialise(message.world);
    else if(message.type==='event'){assert.equal(message.event.n,c.world.events+1,'events arrive in order with no gap');F.applyEvent(c.world,message.event);c.events.push(message);}
    else if(message.type==='players')c.players=message.players;});
  c.pose=(x,y,z)=>service.command({action:'pose',token:c.token,p:[x,y,z],yaw:0});
  c.op=op=>service.command({action:'op',token:c.token,op});
  return c;
}
const text=world=>JSON.stringify(F.serialise(world).pieces);
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'fort-test-'));

test('two players build and break one castle; the server decides and both follow',()=>{
  let now=1000;const service=createFortService({clock:()=>now});
  const a=client(service,service.command({action:'create',name:'Ada',team:'red'})),b=client(service,service.command({action:'join',code:a.code,name:'Bo',team:'red'}));
  assert.match(a.code,/^[A-F0-9]{6}$/);assert.equal(a.players.length,2);assert.notEqual(a.id,b.id);
  a.pose(1.5,1.75,6);b.pose(1.5,1.75,7);
  // A places a tower; B sees every piece arrive.
  for(const [type,x,y,z,rot] of [['wall',0,0,0,0],['wall',0,0,5,0],['wall',0,0,0,1],['wall',5,0,0,1],['floor',0,6,0,0],['wall',0,7,0,0],['wall',0,7,5,0],['wall',0,7,0,1],['wall',5,7,0,1],['floor',0,13,0,0]])
    assert.equal(a.op({t:'place',type,mat:'stone',x,y,z,rot,filled:true}).ok,true);
  assert.equal(b.world.pieces.size,10);assert.equal(text(b.world),text(service._world(a.code)));
  // B places an outline and both hammer it.
  const placed=b.op({t:'place',type:'wall',mat:'wood',x:6,y:0,z:0,rot:0});assert.equal(placed.ok,true);
  const outline=b.events.at(-1).event.id;
  assert.equal(a.op({t:'fillNear',id:outline,n:4,p:[4.5,.3,.25]}).ok,true);assert.equal(b.op({t:'fillNear',id:outline,n:4,p:[4.5,.3,.25]}).ok,true);
  assert.equal(F.popcount(a.world.pieces.get(outline).mask),8);
  // The server chooses the damage: a client cannot send its own.
  now+=1;const shot=b.op({t:'hit',o:[1.5,1.75,7],d:[.3,-.05,-1],dmg:99999,weapon:'rifle'});assert.equal(shot.ok,true);
  assert.equal(a.events.at(-1).by,b.id);assert.equal(a.events.at(-1).event.hit.broke,false);
  // A rocket under the tower: one collapse event with a seed and the ordered falling groups; all three worlds agree.
  now+=1;assert.equal(b.op({t:'blast',weapon:'c4',c:[1.5,.25,1.5]}).ok,true);now+=1;assert.equal(a.op({t:'blast',weapon:'c4',c:[1.5,.75,1.5]}).ok,true);
  const isFall=d=>d.kind==='fall'||d.kind==='piece',collapse=a.events.map(e=>e.event).filter(e=>e.t==='blast').sort((x,y)=>y.debris.filter(isFall).length-x.debris.filter(isFall).length)[0],falls=collapse.debris.filter(isFall);
  assert.ok(Number.isInteger(collapse.seed)&&falls.length>=5,'collapse carries its seed and groups');assert.ok(collapse.del.length>=8);
  for(const d of falls)assert.ok(Number.isInteger(d.id)&&d.cells.length>0&&d.delay>=0);
  assert.equal(text(a.world),text(b.world));assert.equal(text(a.world),text(service._world(a.code)));
  assert.equal(JSON.stringify(a.events.map(e=>e.event)),JSON.stringify(b.events.map(e=>e.event)),'both got the same events');
  service.close();
});

test('intents are checked: reach, position, rate, unknown operations',()=>{
  let now=50;const service=createFortService({clock:()=>now});
  const a=client(service,service.command({action:'create',name:'Ada'}));
  assert.throws(()=>a.op({t:'place',type:'wall',mat:'stone',x:0,y:0,z:0,rot:0}),/too far/,'no pose yet');
  a.pose(0,1.75,5);
  assert.throws(()=>a.op({t:'place',type:'wall',mat:'stone',x:400,y:0,z:0,rot:0}),/too far/);
  assert.throws(()=>a.op({t:'place',type:'castle',mat:'stone',x:0,y:0,z:0,rot:0}),/Bad request/);
  assert.throws(()=>a.op({t:'hit',o:[90,1,90],d:[0,0,1]}),/not where you are/);
  assert.throws(()=>a.op({t:'drop-table'}),/Unknown fort operation/);
  assert.deepEqual(a.op({t:'place',type:'floor',mat:'wood',x:0,y:12,z:0,rot:0,filled:true}),{ok:false,why:'unsupported'});
  assert.equal(a.op({t:'place',type:'wall',mat:'stone',x:0,y:0,z:0,rot:0,filled:true}).ok,true);
  assert.equal(a.op({t:'blast',weapon:'rocket',c:[1.5,1.5,.25]}).ok,true);
  assert.throws(()=>a.op({t:'blast',weapon:'rocket',c:[1.5,1.5,.25]}),/Slow down/,'rockets have a rate');
  assert.throws(()=>{for(let i=0;i<60;i++)a.op({t:'hit',o:[0,1.75,5],d:[0,0,-1]});},e=>e instanceof FortError&&e.status===429);
  assert.throws(()=>service.command({action:'op',token:'f'.repeat(64),op:{t:'hit'}}),/expired/);
  assert.throws(()=>service.command({action:'join',code:'ZZZZZZ'}),/not found/);
  service.close();
});

test('a banner keeps other teams from building, and ten is the limit',()=>{
  const service=createFortService({});
  const red=client(service,service.command({action:'create',name:'Red',team:'red'})),blue=client(service,service.command({action:'join',code:red.code,name:'Blue',team:'blue'}));
  red.pose(0,1.75,4);blue.pose(0,1.75,4);
  assert.equal(red.op({t:'place',type:'banner',mat:'wood',x:0,y:0,z:0,rot:0,filled:true}).ok,true);
  assert.deepEqual(blue.op({t:'place',type:'wall',mat:'wood',x:6,y:0,z:0,rot:0,filled:true}),{ok:false,why:'claimed'});
  assert.equal(red.op({t:'place',type:'wall',mat:'wood',x:6,y:0,z:0,rot:0,filled:true}).ok,true);
  assert.equal(blue.world.pieces.size,2);assert.equal([...blue.world.pieces.values()][0].team,'red');
  assert.equal(blue.op({t:'hit',o:[0,1.75,4],d:[.9,-.1,-1]}).ok,true,'but anyone can attack');
  for(let i=0;i<8;i++)service.command({action:'join',code:red.code,name:'P'+i});
  assert.throws(()=>service.command({action:'join',code:red.code,name:'Eleven'}),/already has 10/);
  service.close();
});

test('worlds outlive their players: saved one file each, there again after a restart',()=>{
  const dir=tmp();let now=10;
  let service=createFortService({storageDir:dir,clock:()=>now});
  const a=client(service,service.command({action:'create',name:'Ada'}));a.pose(0,1.75,5);
  a.op({t:'place',type:'wall',mat:'stone',x:0,y:0,z:0,rot:0,filled:true});a.op({t:'place',type:'wall',mat:'stone',x:6,y:0,z:0,rot:0,filled:true});
  a.op({t:'blast',weapon:'rocket',c:[1.5,1.5,.25]});
  const before=text(service._world(a.code)),code=a.code;
  assert.throws(()=>createFortService({storageDir:dir}),/locked/,'one writer at a time');
  a.close();service.command({action:'leave',token:a.token});
  assert.ok(fs.existsSync(path.join(dir,code+'.json')));assert.deepEqual(fs.readdirSync(dir).filter(n=>n.endsWith('.tmp')),[]);
  // Everyone gone for a while: the world leaves memory but not the disk.
  now+=1000;service.tick();assert.equal(service.stats().worlds,0);assert.equal(service.stats().saved,1);
  service.close();
  service=createFortService({storageDir:dir,clock:()=>now});
  const b=client(service,service.command({action:'join',code,name:'Bo'}));
  assert.equal(text(b.world),before);assert.equal(b.world.pieces.size,2);
  b.pose(0,1.75,5);assert.equal(b.op({t:'place',type:'wall',mat:'stone',x:12,y:0,z:0,rot:0,filled:true}).ok,true,'and building goes on');
  // A crash (no close) loses at most the last second: saves are written within a second of a change.
  now+=1.1;service.tick();
  const saved=JSON.parse(fs.readFileSync(path.join(dir,code+'.json'),'utf8'));assert.equal(saved.world.pieces.length,3);
  service.close();fs.rmSync(dir,{recursive:true});
});

test('the piece limit holds',()=>{
  const service=createFortService({maxPieces:3});
  const a=client(service,service.command({action:'create'}));a.pose(0,1.75,5);
  for(let i=0;i<3;i++)assert.equal(a.op({t:'place',type:'wall',mat:'stone',x:i*6,y:0,z:0,rot:0,filled:true}).ok,true);
  assert.deepEqual(a.op({t:'place',type:'wall',mat:'stone',x:18,y:0,z:0,rot:0,filled:true}),{ok:false,why:'full'});
  service.close();
});

test('over HTTP: commands by POST, events as newline-delimited JSON, files but not server code',async()=>{
  const service=createFortService({}),server=createFortServer({service});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  const post=async(url,body)=>{const r=await fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
  try{
    assert.equal((await (await fetch(base+'/api/fort')).json()).transport,'ndjson');
    const entry=(await post('/api/fort',{action:'create',name:'Ada'})).body;assert.match(entry.code,/^[A-F0-9]{6}$/);
    const stream=await fetch(base+'/api/fort/events',{method:'POST',body:JSON.stringify({token:entry.token})});
    assert.equal(stream.headers.get('content-type'),'application/x-ndjson');
    const reader=stream.body.getReader(),decoder=new TextDecoder();let buffer='';const messages=[];
    const next=async type=>{for(;;){const found=messages.findIndex(m=>m.type===type);if(found>=0)return messages.splice(found,1)[0];const {value,done}=await reader.read();if(done)throw Error('stream ended');buffer+=decoder.decode(value,{stream:true});
      let i;while((i=buffer.indexOf('\n'))>=0){messages.push(JSON.parse(buffer.slice(0,i)));buffer=buffer.slice(i+1);}}};
    assert.equal((await next('world')).code,entry.code);
    await post('/api/fort',{action:'pose',token:entry.token,p:[0,1.75,5],yaw:0});
    const placed=await post('/api/fort',{action:'op',token:entry.token,op:{t:'place',type:'wall',mat:'stone',x:0,y:0,z:0,rot:0,filled:true}});assert.equal(placed.body.ok,true);
    const event=await next('event');assert.equal(event.event.add[0][1],'wall');
    assert.equal((await post('/api/fort',{action:'op',token:entry.token,op:{t:'nope'}})).status,400);
    assert.equal((await fetch(base+'/api/fort',{method:'POST',headers:{Origin:'https://elsewhere.example'},body:'{}'})).status,403);
    assert.equal((await fetch(base+'/fort-rules.js')).status,200);assert.equal((await fetch(base+'/assets/vendor/jolt-physics-1.1.1/jolt-physics.wasm.wasm',{method:'HEAD'})).headers.get('content-type'),'application/wasm');
    for(const hidden of ['/server/fort.mjs','/.git/config','/package.json/../server/fort.mjs'])assert.equal((await fetch(base+hidden)).status,404,hidden);
    await reader.cancel();
  }finally{service.close();server.close();server.closeAllConnections?.();}
});

test('storage refuses bad codes and never leaves a partial file',()=>{
  const dir=tmp(),store=openFortStorage(dir);
  assert.throws(()=>store.write('../oops',{}),/Invalid fort world code/);
  store.write('ABC123',{v:1});assert.deepEqual(store.read('ABC123'),{v:1});assert.deepEqual(store.list(),['ABC123']);assert.equal(store.read('FFFFFF'),null);
  store.close();assert.throws(()=>store.read('ABC123'),/closed/);fs.rmSync(dir,{recursive:true});
});

test('team keys: the first player may lock a team; others need the key to join it, and it survives a restart',()=>{
  const dir=tmp();let now=1000;let service=createFortService({clock:()=>now,storageDir:dir});
  const a=service.command({action:'create',name:'Ada',team:'red',key:'oak tree'});assert.equal(a.team,'red');assert.deepEqual(a.locked,['red']);
  assert.throws(()=>service.command({action:'join',code:a.code,team:'red'}),e=>e.status===403&&/locked/.test(e.message));
  assert.throws(()=>service.command({action:'join',code:a.code,team:'red',key:'pine'}),e=>e.status===403);
  assert.equal(service.command({action:'join',code:a.code,team:'red',key:'oak tree'}).team,'red');
  // No team asked for: a key finds its team; no key goes to an open team, never a locked one.
  assert.equal(service.command({action:'join',code:a.code,key:'oak tree'}).team,'red');
  const c=service.command({action:'join',code:a.code});assert.notEqual(c.team,'red');
  // Switching into a locked team needs the key too; locking your own team works.
  assert.throws(()=>service.command({action:'team',token:c.token,team:'red'}),e=>e.status===403);
  assert.equal(service.command({action:'lock',token:c.token,key:'birch'}).ok,true);
  service.close();service=createFortService({clock:()=>now,storageDir:dir});
  assert.throws(()=>service.command({action:'join',code:a.code,team:'red'}),e=>e.status===403);
  assert.equal(service.command({action:'join',code:a.code,team:c.team,key:'birch'}).team,c.team);
  assert.equal(service.command({action:'join',code:a.code,team:'red',key:'oak tree'}).team,'red');
  service.close();
});

test('a shared siege runs on the server: everyone sees the same attackers, they strike players, and shots count',()=>{
  let now=1000;const service=createFortService({clock:()=>now});
  const entry=service.command({action:'create',name:'Ada',team:'red'}),a=client(service,entry),b=client(service,service.command({action:'join',code:entry.code,name:'Bo'}));
  const seen={a:[],b:[]},hurt=[];
  // Watch the siege messages on both streams.
  for(const [who,c] of [['a',a],['b',b]]){c.close();c.close=service.subscribe(c.token,m=>{if(m.type==='world')c.world=F.deserialise(m.world);else if(m.type==='event')F.applyEvent(c.world,m.event);
    else if(m.type==='siege')seen[who].push(m.s);else if(m.type==='hurt')hurt.push([who,m.dmg]);});}
  a.pose(0,1.75,-3);b.pose(-10,1.75,10);
  assert.equal(service.command({action:'siege',token:a.token,cmd:'start'}).why,'nobanner');
  assert.equal(a.op({t:'place',type:'banner',mat:'wood',x:0,y:0,z:0,rot:0,filled:true}).ok,true);
  assert.equal(service.command({action:'siege',token:a.token,cmd:'start'}).ok,true);
  let shot=false;
  for(let i=0;i<300;i++){now+=.1;service.tick();
    // Keep both players' poses fresh (the server drops silent ones only after the grace period anyway).
    const s=seen.a.at(-1);if(!shot&&s&&s.a.length){const t=s.a[0],o=[t[2]+2,t[3]+1.2,t[4]];b.pose(o[0],o[1]+.55,o[2]);
      const r=service.command({action:'siegeHit',token:b.token,o,d:[-1,0,0],weapon:'rifle'});if(r.hit)shot=true;}}
  assert.ok(seen.a.length>100,'a stream of siege states');assert.deepEqual(seen.a.at(-1),seen.b.at(-1),'both players see the same siege');
  assert.ok(seen.a.some(s=>s.phase==='wave'&&s.a.length>0),'a wave came');
  assert.ok(shot,'a player shot an attacker');assert.ok(hurt.length>0,'attackers struck a player');
  assert.equal(text(a.world),text(service._world(entry.code)));
  assert.equal(service.command({action:'siege',token:a.token,cmd:'stop'}).ok,true);
  service.close();
});
