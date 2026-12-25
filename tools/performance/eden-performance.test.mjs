import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import * as T from 'three';
const source=name=>readFileSync(new URL('../../'+name,import.meta.url),'utf8');
function warmer(){
 const timers=[],idles=[],uploads=[],scene=new T.Scene(),document={hidden:false};let allowed=true;
 const scope={console,performance:{now:()=>0},document,setTimeout:fn=>timers.push(fn),requestIdleCallback:fn=>idles.push(fn)};scope.window=scope;
 vm.runInNewContext(source('prewarm.js'),scope);
 const renderer={properties:{get:()=>({})},initTexture:t=>uploads.push(t),compileAsync:()=>{throw Error('hidden compilation must not occur');}};
 const w=scope.createPrewarm({T,renderer,scene,camera:new T.Camera(),canRun:()=>allowed});
 const tick=(spare=10)=>{timers.shift()?.();idles.shift()?.({timeRemaining:()=>spare,didTimeout:spare===0});};
 return {w,scene,document,uploads,timers,idles,tick,allow:v=>allowed=v};
}
test('idle preparation uploads only visible-world textures and coalesces rescans',()=>{
 const f=warmer(),shown=new T.Texture({width:4,height:4}),hidden=new T.Texture({width:4,height:4});
 f.scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:shown})));
 const room=new T.Group();room.visible=false;room.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:hidden})));f.scene.add(room);
 f.w.start();for(let i=0;i<50;i++)f.w.rescan();assert.equal(f.w.inspect().queued,1);
 for(let i=0;i<4;i++)f.tick();assert.deepEqual(f.uploads,[shown]);assert.equal(f.w.inspect().compiled,0);
 room.visible=true;f.w.rescan();for(let i=0;i<4;i++)f.tick();assert.deepEqual(f.uploads,[shown,hidden]);
});
test('timed-out idle callbacks, player input and hidden tabs never force background work',()=>{
 const f=warmer();let ran=0;f.w.start();f.w.add(()=>ran++);f.tick();f.tick(0);assert.equal(ran,0);
 f.allow(false);f.tick();assert.equal(ran,0);f.allow(true);f.document.hidden=true;f.tick();assert.equal(ran,0);
 f.document.hidden=false;for(let i=0;i<5;i++)f.tick();assert.equal(ran,1);f.w.stop();f.w.add(()=>ran++);f.tick();assert.equal(ran,1);
});
test('async warm-up tasks finish before later work starts',async()=>{
 const f=warmer();let release,second=false;f.w.start();f.w.add(()=>{second=true;});f.w.add(()=>new Promise(r=>release=r));
 for(let i=0;i<5;i++)f.tick();assert.equal(second,false);release();await new Promise(r=>setImmediate(r));
 for(let i=0;i<5;i++)f.tick();assert.equal(second,true);
});
test('rack preparation preserves geometry and upload orientation while bounding texture size',async()=>{
 const uploaded=[],scope={setTimeout,document:{createElement:()=>({getContext:()=>({drawImage(){}})})}};scope.window=scope;vm.runInNewContext(source('world-model-prep.js'),scope);
 const geometry=new T.BoxGeometry(),image={width:4096,height:2048},texture=new T.Texture(image),mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map:texture}));let compiled=false;
 await scope.prepareWorldModel(T,mesh,{renderer:{initTexture:t=>uploaded.push(t),compileAsync:async()=>{compiled=true;}},camera:new T.Camera(),scene:new T.Scene()});
 assert.equal(mesh.geometry,geometry);assert.deepEqual([texture.image.width,texture.image.height],[1024,512]);assert.equal(texture.flipY,true);assert.deepEqual(uploaded,[texture]);assert.ok(compiled);
});
test('failed texture resize retains the usable original map',async()=>{
 const scope={setTimeout,document:{createElement:()=>({getContext:()=>null})}};scope.window=scope;vm.runInNewContext(source('world-model-prep.js'),scope);
 const image={width:2048,height:2048},texture=new T.Texture(image),mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:texture}));
 await scope.prepareWorldModel(T,mesh,{renderer:{initTexture(){}},camera:new T.Camera(),scene:new T.Scene()});assert.equal(texture.image,image);
});
function portal(){
 let now=1000,fail=false;const scope={performance:{now:()=>now},matchMedia:()=>({matches:false})};scope.window=scope;vm.runInNewContext(source('pocket-worlds.js'),scope);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,100),draws=[];let target=null;
 const renderer={shadowMap:{needsUpdate:true},getDrawingBufferSize:v=>v.set(800,800),getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},render(){draws.push({target,visible:scene.children.filter(c=>c.visible).map(c=>c.name)});if(fail)throw Error('lost context');}};
 const world=scope.createPocketWorlds(T,scene,renderer,camera),p=world.place({name:'Room',position:new T.Vector3(),offset:new T.Vector3(1000,0,0),width:3,height:4,beyond:1,behind:1});
 camera.position.set(-12,2,0);camera.lookAt(0,2,0);camera.updateMatrixWorld();
 return {world,p,camera,renderer,draws,target:()=>target,time:t=>now=t,fail:()=>{fail=true;}};
}
test('portal passes reveal only their destination, then restore hidden interiors and targets',()=>{
 const f=portal();f.world.render();assert.equal(f.p.far.visible,false);assert.ok(f.draws[0].visible.includes('Room (inside)'));assert.equal(f.target(),null);assert.equal(f.renderer.shadowMap.needsUpdate,true);
 assert.equal(f.draws[0].target.width,400);f.world.render();assert.equal(f.draws.length,1,'stationary view reuses the last portal frame');
 f.time(1040);f.world.render();assert.equal(f.draws.length,2);f.camera.position.set(1002,2,0);f.camera.lookAt(1000,2,0);f.world.render();assert.equal(f.p.far.visible,true);assert.ok(!f.draws.at(-1).visible.includes('Room (inside)'));
});
test('a failed portal render still restores render target, visibility and shadow state',()=>{
 const f=portal();f.fail();assert.throws(()=>f.world.render(),/lost context/);assert.equal(f.p.far.visible,false);assert.equal(f.target(),null);assert.equal(f.renderer.shadowMap.needsUpdate,true);
});
// Adaptive resolution on a vsync'd display: a frame's interval is its work rounded up to whole refreshes.
function adaptive({hz=60,work,spikes=[],seconds=40}={}){
 const scope={devicePixelRatio:2,matchMedia:()=>({matches:false})};scope.window=scope;vm.runInNewContext(source('eden-quality.js'),scope);
 let ratio=0;const renderer={setPixelRatio:r=>{ratio=r;}},log=[];
 const q=scope.createAdaptiveResolution(renderer,{max:1.5,min:.75,warmupFrames:30,onChange:r=>log.push(r)});
 const vs=1000/hz;let t=0;q.frame(t,false);
 while(t<seconds*1000){const w=spikes.some(s=>Math.abs(s-t)<vs)?300:work(ratio);t+=Math.max(1,Math.ceil(w/vs-1e-9))*vs;q.frame(t,true);}
 return {ratio,log,state:q.inspect()};
}
test('adaptive resolution lowers the ratio until a 60 Hz display holds 60 frames a second',()=>{
 // 12 ms of GPU work per unit of pixel ratio squared: 27 ms at 1.5 (two refreshes), 18.75 at 1.25 (still two), 12 at 1.
 const r=adaptive({work:ratio=>12*ratio*ratio});
 assert.equal(r.ratio,1,'stops at the first ratio that fits a refresh: '+JSON.stringify(r));
 assert.equal(r.state.cpuBound,false,'a step that shows no gain under vsync is not taken for a busy CPU');
});
test('one long frame does not cost resolution',()=>{
 const r=adaptive({work:()=>10,spikes:[12000,20000]});assert.equal(r.ratio,1.5);assert.deepEqual(r.log,[]);
});
test('a 120 Hz display is not chased past 60 frames a second',()=>{
 const r=adaptive({hz:120,work:()=>13});assert.equal(r.ratio,1.5,JSON.stringify(r));
});
test('slowness that pixels cannot fix gives the sharpness back',()=>{
 const r=adaptive({work:()=>24,seconds:60});assert.equal(r.state.cpuBound,true);assert.equal(r.ratio,1.5,JSON.stringify(r));
});

// What a device settled on is kept by place, so the freeze of finding it is met once and not at every visit.
function phoneVisits(){
 const kept=new Map(),scope={devicePixelRatio:3,matchMedia:()=>({matches:true}),localStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}};scope.window=scope;vm.runInNewContext(source('eden-quality.js'),scope);
 return {kept,visit(work,{place='eden',seconds=40}={}){const log=[];let ratio=0;const q=scope.createAdaptiveResolution({setPixelRatio:r=>{ratio=r;}},{max:1,min:.5,targetFps:60,warmupFrames:90,pressureFrames:24,remember:'k',place,onChange:r=>log.push(r)});
  const vs=1000/60;let t=0;const run=s=>{const end=t+s*1000;while(t<end){t+=Math.max(1,Math.ceil(work(ratio)/vs-1e-9))*vs;q.frame(t,true);}};run(seconds);return {q,log,run,ratio:()=>ratio};}};
}
test('a phone starts its next visit at the sharpness it settled on',()=>{
 const p=phoneVisits(),pixels=r=>24*r*r,first=p.visit(pixels);assert.equal(first.ratio(),.75);assert.equal(first.log[0],.75);assert.ok(first.log.length<=3);
 first.run(600);assert.ok(first.log.length<=3,'one failed climb is enough: '+first.log);
 const next=p.visit(pixels);assert.equal(next.ratio(),.75);assert.deepEqual(next.log,[],'no change of canvas in play');
});
test('a phone with a slow processor is not made to try lower sharpness again',()=>{
 const p=phoneVisits(),first=p.visit(()=>30);assert.equal(first.q.inspect().cpuBound,true);assert.ok(first.log.length>=3);
 const next=p.visit(()=>30);assert.equal(next.ratio(),1);assert.deepEqual(next.log,[]);
});
test('a frame the game itself fills is not cut in sharpness, and one the picture fills still is',()=>{
 const run=(js,gpu)=>{const vs=1000/60,log=[];let ratio=0;const scope={devicePixelRatio:3,matchMedia:()=>({matches:true}),localStorage:{getItem:()=>null,setItem(){}}};scope.window=scope;vm.runInNewContext(source('eden-quality.js'),scope);
  let floors=0;const q=scope.createAdaptiveResolution({setPixelRatio:r=>{ratio=r;}},{max:1,min:.5,targetFps:60,warmupFrames:90,pressureFrames:24,onChange:r=>log.push(r),onFloor:()=>floors++});
  for(let t=0;t<30000;){t+=Math.max(1,Math.ceil(Math.max(js,gpu*ratio*ratio)/vs-1e-9))*vs;q.frame(t,true);q.worked(js);}return {log,ratio,floors};};
 const cpu=run(24,10);assert.deepEqual(cpu.log,[]);assert.ok(cpu.floors>0,'cheaper drawing is asked for instead');
 assert.equal(run(6,24).ratio,.75);assert.ok(run(20,45).log[0]<1,'three refreshes a frame, of which the game needs two: pixels do matter');
});
test('sharpness is kept for each world on its own, and a phone that keeps up writes nothing down',()=>{
 const p=phoneVisits();p.visit(()=>8);assert.deepEqual(JSON.parse(p.kept.get('k')||'{}'),{});
 let heavy=false;const v=p.visit(r=>heavy?24*r*r:8);v.q.place('beyond');heavy=true;v.run(30);assert.equal(v.ratio(),.75);
 heavy=false;v.q.place('eden');assert.equal(v.ratio(),1);heavy=true;v.q.place('beyond');assert.equal(v.ratio(),.75);
});
test('a phone that once fell to half sharpness still starts its next visit at three quarters',()=>{
 const p=phoneVisits(),v=p.visit(r=>50*r*r);assert.equal(v.ratio(),.5);assert.equal(p.visit(()=>8,{seconds:3}).ratio(),.75);
});
