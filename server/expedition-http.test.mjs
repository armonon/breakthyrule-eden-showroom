import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// A busy development host can take longer to schedule Node. Readiness remains
// bounded, and every failed start must reap its child instead of hanging the suite.
const STARTUP_TIMEOUT=30000;
async function stopServer(child){
  if(!child?.pid||child.exitCode!==null||child.signalCode!==null)return;
  await new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(force);clearTimeout(deadline);child.removeListener('exit',exited);};
    const exited=()=>{cleanup();resolve();};
    const force=setTimeout(()=>child.kill('SIGKILL'),3000);
    const deadline=setTimeout(()=>{cleanup();reject(Error('Test server did not exit after SIGKILL'));},8000);
    // Subscribe before signalling: a fast exit must not be missed. Signal exits
    // have exitCode === null, so signalCode also matters on subsequent cleanup.
    child.once('exit',exited);child.kill('SIGTERM');
    if(child.exitCode!==null||child.signalCode!==null)exited();
  });
}
async function startServer(directory,env=process.env){
  const child=spawn(process.execPath,['server/eden-server.mjs','--port','0','--data',directory],{cwd:fileURLToPath(new URL('../',import.meta.url)),env,stdio:['ignore','pipe','pipe']});
  let output='',errors='';
  // Drain both pipes, including after readiness, so logging cannot stall the child.
  child.stderr.on('data',chunk=>{errors=(errors+chunk).slice(-4000);});
  try{
    const base=await new Promise((resolve,reject)=>{
      let settled=false;
      const cleanup=()=>{clearTimeout(timer);child.removeListener('exit',exited);child.removeListener('error',failed);};
      const finish=(error,url)=>{if(settled)return;settled=true;cleanup();if(error)reject(error);else resolve(url);};
      const failed=error=>finish(error);
      const exited=(code,signal)=>finish(Error('Server exited during startup ('+(signal||code)+')'+(errors?'\n'+errors:'')));
      const timer=setTimeout(()=>finish(Error('Server startup timed out after '+STARTUP_TIMEOUT+'ms'+(errors?'\n'+errors:''))),STARTUP_TIMEOUT);
      child.stdout.on('data',chunk=>{if(settled)return;output=(output+chunk).slice(-4000);const match=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(match)finish(null,match[0]);});
      child.once('exit',exited);child.once('error',failed);
    });
    return {child,base};
  }catch(error){await stopServer(child);throw error;}
}

test('real HTTP rooms, accounts, readiness, streaming, invalid origins, resume and leave', {timeout:120000}, async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'eden-expedition-test-'));
  let child,stream;
  try {
    const started=await startServer(directory,{...process.env,EDEN_ALLOWED_ORIGINS:'https://game.example.test'});child=started.child;const base=started.base;
    async function post(route,body,cookie='',origin=base){const response=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});return {response,data:await response.json()};}
    assert.equal((await (await fetch(base+'/api/expedition')).json()).available,true);
    const physics=await fetch(base+'/assets/vendor/jolt-physics-1.1.1/jolt-physics.wasm.wasm',{method:'HEAD'});assert.equal(physics.status,200);assert.equal(physics.headers.get('content-type'),'application/wasm','physics supports streaming compilation instead of a warned fallback');
    const registration=await post('/api/social/register',{name:'Temporary Tester',password:'temporary-test-only-password'});
    assert.equal(registration.response.status,200);
    const cookie=registration.response.headers.get('set-cookie').split(';')[0];
    assert.equal((await post('/api/expedition',{action:'create'},cookie)).response.status,400,'save a character before entry');
    assert.equal((await post('/api/social/character',{character:{version:1,height:999}},cookie)).response.status,400);
    assert.equal((await post('/api/social/character',{character:{version:1,height:180}},cookie)).response.status,200);
    const host=(await post('/api/expedition',{action:'create'},cookie)).data;
    assert.equal(host.players[0].name,'Temporary Tester');
    assert.equal((await post('/api/expedition',{action:'join',code:host.code})).response.status,401,'guests stay in solo');
    const peerRegistration=await post('/api/social/register',{name:'Temporary Peer',password:'temporary-peer-only-password'}),peerCookie=peerRegistration.response.headers.get('set-cookie').split(';')[0];
    await post('/api/social/character',{character:{version:1,height:145}},peerCookie);
    const guest=(await post('/api/expedition',{action:'join',code:host.code},peerCookie)).data;
    assert.equal(guest.players.length,2);
    assert.equal((await post('/api/expedition',{action:'sync',token:guest.token},peerCookie,'https://game.example.test')).response.status,200);
    assert.equal((await post('/api/expedition',{action:'resume',token:host.token})).response.status,401);
    assert.equal((await post('/api/expedition',{action:'start',token:host.token},cookie)).response.status,400);
    await post('/api/expedition',{action:'ready',ready:true,token:host.token},cookie);
    await post('/api/expedition',{action:'ready',ready:true,token:guest.token},peerCookie);
    assert.equal((await post('/api/expedition',{action:'start',token:host.token},cookie)).data.phase,'playing');
    assert.equal((await post('/api/expedition',{action:'join',code:host.code},peerCookie)).response.status,200);
    assert.equal((await post('/api/expedition',{action:'resume',token:guest.token},peerCookie,'https://attacker.invalid')).response.status,403);
    const abort=new AbortController();
    stream=await fetch(base+'/api/expedition/events',{method:'POST',headers:{'Content-Type':'application/json',Origin:base,Cookie:peerCookie},body:JSON.stringify({token:guest.token}),signal:abort.signal});
    assert.equal(stream.status,200);assert.match(stream.headers.get('content-type'),/ndjson/);
    const reader=stream.body.getReader(),chunk=await reader.read();
    const snapshot=JSON.parse(new TextDecoder().decode(chunk.value).trim().split('\n')[0]);
    assert.equal(snapshot.selfId,guest.selfId);assert.equal(snapshot.generation,guest.generation);assert.equal(snapshot.token,undefined);
    abort.abort();
    const resumed=(await post('/api/expedition',{action:'resume',token:guest.token},peerCookie)).data;
    assert.equal(resumed.selfId,guest.selfId);
    const pose=await post('/api/expedition',{action:'pose',token:guest.token,seq:1,pose:{x:999,y:99,z:999,yaw:0}},peerCookie);
    assert.equal(pose.response.status,200,pose.data.error);
    assert.notEqual(pose.data.players.find(p=>p.id===guest.selfId).x,999);
    assert.equal((await post('/api/expedition',{action:'leave',token:guest.token},peerCookie)).data.ok,true);
    assert.equal((await post('/api/expedition',{action:'resume',token:guest.token},peerCookie)).response.status,401);
    await post('/api/expedition',{action:'leave',token:host.token},cookie);
  } finally {
    try{await stopServer(child);}finally{await rm(directory,{recursive:true,force:true});}
  }
});

test('real process restart releases ownership and resumes authenticated room generation', {timeout:120000}, async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'eden-restart-test-'));let child,base;
  async function start(){({child,base}=await startServer(directory));}
  async function stop(){await stopServer(child);child=null;}
  async function post(route,body,cookie=''){const response=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:base,Cookie:cookie},body:JSON.stringify(body)});return {response,data:await response.json()};}
  try{await start();
    const registration=await post('/api/social/register',{name:'Restart Tester',password:'temporary-restart-test-password'});
    const cookie=registration.response.headers.get('set-cookie').split(';')[0];
    await post('/api/social/character',{character:{version:1,shirtColor:'#123456'}},cookie);
    const first=(await post('/api/expedition',{action:'create'},cookie)).data;
    await post('/api/expedition',{action:'chat',text:'Restart checkpoint',token:first.token,generation:first.generation},cookie);
    await stop();await start();
    const resumed=await post('/api/expedition',{action:'resume',token:first.token,generation:first.generation},cookie);
    assert.equal(resumed.response.status,200);assert.equal(resumed.data.selfId,first.selfId);assert.equal(resumed.data.generation,first.generation);
    assert.equal(resumed.data.players[0].character.shirtColor,'#123456');assert.equal(resumed.data.chat[0].text,'Restart checkpoint');
    assert.ok(resumed.data.serverTime>=first.serverTime);
    assert.equal((await post('/api/expedition',{action:'resume',token:first.token,generation:'old-generation'},cookie)).response.status,409);
  }finally{try{await stop();}finally{await rm(directory,{recursive:true,force:true});}}
});

// A minimal WebSocket client over a raw TCP socket, so the test can also send what a browser never would.
async function openSocket(base,cookie,origin=base){
  const {connect}=await import('node:net'),url=new URL(base),socket=connect(Number(url.port),url.hostname);
  const messages=[],waiters=[];let buffer=Buffer.alloc(0),upgraded=false,status='';
  const closed=new Promise(resolve=>socket.on('close',resolve));socket.on('error',()=>{});
  socket.write(`GET /api/expedition/live HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nOrigin: ${origin}\r\n${cookie?'Cookie: '+cookie+'\r\n':''}\r\n`);
  const opened=new Promise(resolve=>socket.on('data',chunk=>{buffer=Buffer.concat([buffer,chunk]);
    if(!upgraded){const end=buffer.indexOf('\r\n\r\n');if(end<0)return;status=buffer.subarray(0,end).toString().split('\r\n')[0];buffer=buffer.subarray(end+4);upgraded=true;resolve(status);}
    while(buffer.length>=2){let length=buffer[1]&0x7f,offset=2;if(length===126){if(buffer.length<4)return;length=buffer.readUInt16BE(2);offset=4;}else if(length===127){if(buffer.length<10)return;length=Number(buffer.readBigUInt64BE(2));offset=10;}
      if(buffer.length<offset+length)return;const opcode=buffer[0]&0x0f,payload=buffer.subarray(offset,offset+length);buffer=buffer.subarray(offset+length);
      if(opcode===1){const value=JSON.parse(payload.toString());const waiter=waiters.findIndex(w=>w.test(value));if(waiter>=0)waiters.splice(waiter,1)[0].resolve(value);else messages.push(value);}}
  }));
  const raw=(payload,{mask=true,opcode=1}={})=>{const length=payload.length,head=length<126?Buffer.from([0x80|opcode,(mask?0x80:0)|length]):Buffer.from([0x80|opcode,(mask?0x80:0)|126,length>>8,length&255]);const key=Buffer.from([1,2,3,4]),body=Buffer.from(payload);if(mask)for(let i=0;i<body.length;i++)body[i]^=key[i&3];socket.write(Buffer.concat([head,...(mask?[key]:[]),body]));};
  return {status:await Promise.race([opened,closed.then(()=>'closed')]),closed,raw,send:value=>raw(Buffer.from(typeof value==='string'?value:JSON.stringify(value))),
    next(test=()=>true,ms=5000){const i=messages.findIndex(test);if(i>=0)return Promise.resolve(messages.splice(i,1)[0]);return new Promise((resolve,reject)=>{const w={test,resolve};waiters.push(w);setTimeout(()=>{const k=waiters.indexOf(w);if(k>=0){waiters.splice(k,1);reject(Error('No message in '+ms+' ms'));}},ms);});},
    end:()=>socket.destroy()};
}

test('online Nu Apple over the live socket: one open room, poses up and snapshots down, bad messages close only that socket', {timeout:120000}, async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'eden-socket-test-'));let child;const sockets=[];
  try{
    const started=await startServer(directory);child=started.child;const base=started.base;
    async function post(route,body,cookie=''){const response=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:base,...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});return {response,data:await response.json()};}
    async function account(name){const r=await post('/api/social/register',{name,password:'temporary-socket-test-password'}),cookie=r.response.headers.get('set-cookie').split(';')[0];await post('/api/social/character',{character:{version:1,height:175}},cookie);return cookie;}
    const deployment=await (await fetch(base+'/deployment.js')).text();assert.match(deployment,/"expeditionRealtime":"\/api\/expedition\/live"/);
    const a=await account('Socket One'),b=await account('Socket Two');
    const one=(await post('/api/expedition',{action:'open'},a)).data,two=(await post('/api/expedition',{action:'open'},b)).data;
    assert.equal(one.code,two.code,'both walk into the same open room');assert.equal(two.players.length,2);assert.equal(two.phase,'playing');
    const foreign=await openSocket(base,a,'https://attacker.invalid');assert.match(foreign.status,/403|closed/);
    const ws1=await openSocket(base,a),ws2=await openSocket(base,b);sockets.push(ws1,ws2);assert.match(ws1.status,/101/);
    ws1.send({t:'hello',token:one.token,generation:one.generation});ws2.send({t:'hello',token:two.token,generation:two.generation});
    const first=await ws1.next(v=>v.selfId);assert.equal(first.selfId,one.selfId);assert.equal(first.token,undefined);await ws2.next(v=>v.selfId);
    const start=first.players.find(p=>p.id===one.selfId);
    for(let i=1;i<=6;i++){ws1.send({t:'pose',seq:i,pose:{x:start.x,y:start.y||0,z:start.z-i*.4,yaw:Math.PI,pitch:0,movement:'walk'}});await new Promise(r=>setTimeout(r,120));}
    const seen=await ws2.next(v=>v.players?.find(p=>p.id===one.selfId)?.seq===6);
    assert.ok(Math.abs(seen.players.find(p=>p.id===one.selfId).z-(start.z-2.4))<.01,'the other player sees the move');
    // A stolen token on another account's socket is refused, and the owner's socket keeps going.
    const thief=await openSocket(base,b);sockets.push(thief);thief.send({t:'hello',token:one.token});assert.equal((await thief.next(v=>v.t==='error')).status,401);await thief.closed;
    // Garbage, an unmasked frame and an oversized frame each close only the socket that sent them; the server stays up.
    const junk=await openSocket(base,b);junk.send('{not json');await junk.closed;
    const unmasked=await openSocket(base,b);unmasked.raw(Buffer.from('{}'),{mask:false});await unmasked.closed;
    const huge=await openSocket(base,b);huge.raw(Buffer.alloc(20000,32));await huge.closed;
    const flood=await openSocket(base,b);for(let i=0;i<60;i++)flood.send({t:'ping'});await flood.closed;
    ws1.send({t:'pose',seq:7,pose:{x:'far',y:0,z:0}});assert.equal((await ws1.next(v=>v.t==='error')).status,400);
    assert.equal((await fetch(base+'/api/expedition')).status,200);
    await ws1.next(v=>v.selfId);ws1.end();await ws1.closed;
    // The page falls back to the ndjson stream, whose subscription reconnects the player (sync does the same here).
    await new Promise(r=>setTimeout(r,200));assert.equal((await post('/api/expedition',{action:'sync',token:one.token,generation:one.generation},a)).response.status,200);
    const fallback=await post('/api/expedition',{action:'pose',token:one.token,generation:one.generation,seq:8,pose:{x:start.x,y:start.y||0,z:start.z-2.6,yaw:Math.PI,pitch:0}},a);
    assert.equal(fallback.response.status,200,'the HTTP path still works when the socket is gone');
  }finally{for(const s of sockets)s.end();try{await stopServer(child);}finally{await rm(directory,{recursive:true,force:true});}}
});
