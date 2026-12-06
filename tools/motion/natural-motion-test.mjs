// Natural motion (character-motion.js), measured on the real rig without a browser: planted feet stay put in the
// world, feet follow the ground, standing turns step, landings sink into the knees, clip changes do not pop.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import * as T from 'three';

const root=new URL('../../',import.meta.url);
async function rig({ground=null,natural=true}={}){
 const scope={console,atob,AbortController,setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>JSON.parse(readFileSync(new URL('assets/anim/clips.json',root),'utf8'))})};scope.window=scope;
 for(const name of ['movement-state.js','assets/character-human-base.js','character-anim.js','motion-match.js','character-motion.js'])vm.runInNewContext(readFileSync(new URL(name,root),'utf8'),scope);
 await scope.GardenAnim.load();
 const M=scope.GardenCharacterMotion;for(const k of Object.keys(M.natural))M.natural[k]=natural;M.ground=ground;
 const data=scope.GardenHumanBase,group=new T.Group(),scale=1.75/16.6589;
 const points=data.bones.map(b=>new T.Vector3(b.position[0],b.position[1]+8.1676,b.position[2]).multiplyScalar(scale));
 const bones=data.bones.map((b,i)=>{const bone=new T.Bone();bone.name=b.name;bone.position.copy(points[i]);if(b.parent>=0)bone.position.sub(points[b.parent]);return bone;});
 data.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);else group.add(bones[i]);});
 const scene=new T.Group();scene.add(group);
 const skeleton=new T.Skeleton(bones);group.updateMatrixWorld(true);skeleton.calculateInverses();
 const model={root:group,skeleton},motion=M.create(T,model);
 const foot=n=>skeleton.getBoneByName(n).getWorldPosition(new T.Vector3());
 return {M,motion,group,skeleton,foot,bone:n=>skeleton.getBoneByName(n)};
}
const flat=()=>0;
// Walk the root forward at `speed` for `seconds`, turning at `turn` rad/s, sampling both feet each frame.
function walk(r,{speed=1.6,seconds=3,turn=0,dt=1/60,ground=null}={}){
 const out=[];let yaw=0;
 for(let t=0;t<seconds;t+=dt){yaw+=turn*dt;r.group.rotation.y=yaw;r.group.position.x+=Math.sin(yaw)*speed*dt;r.group.position.z+=Math.cos(yaw)*speed*dt;if(ground)r.group.position.y=ground(r.group.position.x,r.group.position.z);
  r.motion.update(dt,{});r.group.updateMatrixWorld(true);out.push({L:r.foot('foot.L'),R:r.foot('foot.R'),root:r.group.position.clone()});}
 return out;
}
// Mean horizontal speed of a foot while it is down (within 2 cm of its lowest point over the run).
function slide(frames,side,dt=1/60){const lowest=Math.min(...frames.map(f=>f[side].y-f.root.y));let sum=0,n=0;
 for(let i=1;i<frames.length;i++){const a=frames[i-1][side],b=frames[i][side];if(a.y-frames[i-1].root.y<lowest+.02&&b.y-frames[i].root.y<lowest+.02){sum+=Math.hypot(b.x-a.x,b.z-a.z)/dt;n++;}}
 return {speed:sum/Math.max(1,n),frames:n};}

test('planted feet stay put in the world while walking, also through a turn',async()=>{
 for(const turn of [0,1.2]){
  const off=await rig({natural:false,ground:flat}),on=await rig({ground:flat});
  const a=walk(off,{turn}).slice(60),b=walk(on,{turn}).slice(60);
  const before=(slide(a,'L').speed+slide(a,'R').speed)/2,after=(slide(b,'L').speed+slide(b,'R').speed)/2;
  assert.ok(slide(b,'L').frames>20,'feet spend time planted');
  assert.ok(after<.08,`planted feet barely move (turn ${turn}): ${after.toFixed(3)} m/s, was ${before.toFixed(3)}`);
  // On a straight walk both are already near zero; which foot the walk starts on moves either by a few thousandths.
  assert.ok(after<before*1.05,`no worse than before: ${after.toFixed(4)} vs ${before.toFixed(4)} (turn ${turn})`);
 }
});

test('feet follow the ground: on a slope each foot meets the ground under it',async()=>{
 const slope=(x,z)=>z*.25,r=await rig({ground:slope}),frames=walk(r,{ground:slope,speed:1.4}).slice(90);
 const lowest=[];for(const f of frames)for(const s of ['L','R'])lowest.push(f[s].y-slope(f[s].x,f[s].z));
 const contact=Math.min(...lowest);
 // the lowest point of each step sits on the ground under that foot (ankle height above it), not on the root's level
 const off=await rig({natural:false,ground:slope}),frames2=walk(off,{ground:slope,speed:1.4}).slice(90);
 const err=f=>Math.min(...['L','R'].map(s=>Math.abs(f[s].y-slope(f[s].x,f[s].z)-contact)));
 const mean=a=>a.reduce((s,f)=>s+err(f),0)/a.length;
 assert.ok(mean(frames)<mean(frames2),`closer to the ground under the foot: ${mean(frames).toFixed(3)} vs ${mean(frames2).toFixed(3)}`);
});

test('a step: the pelvis drops so the lower foot can reach',async()=>{
 const step=(x)=>x>.05?-.2:0,ground=(x,z)=>step(x),r=await rig({ground});
 r.group.position.set(0,0,0);for(let i=0;i<60;i++)r.motion.update(1/60,{});r.group.updateMatrixWorld(true);
 const L=r.foot('foot.L'),R=r.foot('foot.R'),low=L.x>R.x?L:R,high=L.x>R.x?R:L;
 assert.ok(high.y-low.y>.12,`the foot over the drop stands lower: ${(high.y-low.y).toFixed(3)} m`);
});

test('turning on the spot steps: both feet lift and come down, and stay put while down',async()=>{
 const r=await rig({ground:flat});for(let i=0;i<30;i++)r.motion.update(1/60,{});
 const frames=[];for(let i=0;i<150;i++){r.group.rotation.y+=1.4/60;r.motion.update(1/60,{});r.group.updateMatrixWorld(true);frames.push({L:r.foot('foot.L'),R:r.foot('foot.R'),root:r.group.position.clone()});}
 for(const s of ['L','R']){const ys=frames.map(f=>f[s].y),low=Math.min(...ys);let lifts=0,up=false;for(const y of ys){if(!up&&y>low+.025){lifts++;up=true;}else if(up&&y<low+.01)up=false;}
  assert.ok(lifts>=2,`${s} foot lifts ${lifts} times`);assert.ok(slide(frames,s).speed<.08,`${s} foot stays put while down: ${slide(frames,s).speed.toFixed(3)} m/s`);}
});

test('a landing sinks into the knees, deeper from higher up',async()=>{
 const dip=async(height)=>{const r=await rig({ground:flat});const hip=r.bone('root');for(let i=0;i<30;i++)r.motion.update(1/60,{});r.group.updateMatrixWorld(true);const rest=hip.getWorldPosition(new T.Vector3()).y;
  // fall from `height`: airborne while the root drops, then land
  r.motion.airborne(true);let y=height,v=0;while(y>0){v-=15/60;y=Math.max(0,y+v/60);r.group.position.y=y;r.motion.update(1/60,{});}
  r.motion.airborne(false);let low=rest;for(let i=0;i<40;i++){r.group.position.y=0;r.motion.update(1/60,{});r.group.updateMatrixWorld(true);low=Math.min(low,hip.getWorldPosition(new T.Vector3()).y);}
  return rest-low;};
 const small=await dip(.4),big=await dip(2.5);
 assert.ok(big>small+.02,`a 2.5 m fall dips the hips more (${big.toFixed(3)} m) than a hop (${small.toFixed(3)} m)`);
 assert.ok(big<.45,'but stays a dip, not a collapse');
});

test('a clip change blends instead of popping',async()=>{
 const pop=async(natural)=>{const r=await rig({ground:flat,natural});r.motion.animTune.loco=false;for(let i=0;i<20;i++)r.motion.update(1/60,{});
  const names=['spine01','neck01','upperarm01.L','upperarm01.R','lowerarm01.L','lowerarm01.R'],q=()=>names.map(n=>r.bone(n).quaternion.clone());
  let before=q(),worst=0;r.motion.play('wave',{fade:0,arms:true});
  for(let i=0;i<10;i++){r.motion.update(1/60,{});const now=q();worst=Math.max(worst,...now.map((x,j)=>x.angleTo(before[j])));before=now;}return worst;};
 const hard=await pop(false),soft=await pop(true);
 assert.ok(soft<hard*.7,`largest single-frame bone turn: ${(soft*57.3).toFixed(1)} deg with blending, ${(hard*57.3).toFixed(1)} deg without`);
});

test('the body reports its own bob for the camera',async()=>{
 const r=await rig({ground:flat});const bobs=walk(r,{speed:2.4,seconds:2}).map(()=>0);let lo=9,hi=-9;
 for(let i=0;i<120;i++){r.group.position.z+=2.4/60;r.motion.update(1/60,{});const b=r.motion.bob();lo=Math.min(lo,b);hi=Math.max(hi,b);}
 assert.ok(hi-lo>.01&&hi-lo<.12,`bob range ${(hi-lo).toFixed(3)} m`);
});

test('switched off, the motion matches the original exactly',async()=>{
 const a=await rig({natural:false,ground:null}),b=await rig({natural:false,ground:flat});
 walk(a,{seconds:1});walk(b,{seconds:1});
 for(const n of ['foot.L','foot.R','upperarm01.L','spine01'])assert.ok(a.foot(n).distanceTo(b.foot(n))<1e-9,n);
});

test('wall run: the hand on the wall side lies on the wall face',async()=>{
 const run=async({natural=true,wall=.41}={})=>{
  const r=await rig({natural,ground:flat}),model={root:r.group,skeleton:r.skeleton,motion:r.motion,byName:{}};
  r.skeleton.bones.forEach(b=>model.byName[b.name]=b);r.group.updateMatrixWorld(true);
  // The wall stands on the side of the right hand, `wall` metres from the body; its normal points back at the body.
  const sx=Math.sign(r.bone('wrist.R').getWorldPosition(new T.Vector3()).x),face=sx*wall,normal=[-sx,0];
  let handRise=0,handsOn=false;const gaps=[],ys=[],dt=1/60;
  for(let t=0;t<1.2;t+=dt){r.group.position.set(0,0,r.group.position.z+6*dt);
   ({handRise,handsOn}=r.M.traverseBody(T,model,{hands:null,handRise,handsOn,pose:{traversal:{kind:'wallrun',time:t,duration:0,side:1,normal,wall:Number.isFinite(wall)?wall:undefined}},dt}));
   r.motion.update(dt,{velocity:new T.Vector3(0,0,6)});r.group.updateMatrixWorld(true);
   if(t>.5){const h=r.bone('wrist.R').getWorldPosition(new T.Vector3());gaps.push(Math.abs(face-h.x));ys.push(h.y);}}
  run.height=Math.max(...ys)-Math.min(...ys);return gaps.reduce((s,x)=>s+x,0)/gaps.length;
 };
 const on=await run(),steady=run.height,off=await run({natural:false}),far=await run({wall:.55});
 console.log('wall-run wrist to wall face (m):',{on:+on.toFixed(3),off:+off.toFixed(3),widerGap:+far.toFixed(3)});
 assert.ok(on<.07,`the wrist sits a palm's thickness off the wall, got ${on.toFixed(3)} m`);
 assert.ok(steady<.2,`the hand stays put on the wall instead of paddling, moved ${steady.toFixed(2)} m`);
 assert.ok(far<.08,`a wider gap still reaches the wall, got ${far.toFixed(3)} m`);
 assert.ok(off>on+.15,'with natural hands off the hand does not reach for the wall');
});

// Strafing and backpedalling: the body keeps facing forward (the look), the hips turn towards the way the feet travel and
// the chest turns back; straight back the stride plays in reverse. Planted feet still do not slide.
function travel(r,{angle=0,speed=3,seconds=2.5,dt=1/60}={}){
 const out=[];
 for(let t=0;t<seconds;t+=dt){r.group.position.x+=Math.sin(angle)*speed*dt;r.group.position.z+=Math.cos(angle)*speed*dt;
  r.motion.update(dt,{});r.group.updateMatrixWorld(true);
  const yawOf=n=>{const f=new T.Vector3(0,0,1).applyQuaternion(r.bone(n).getWorldQuaternion(new T.Quaternion()));return Math.atan2(f.x,f.z);};
  out.push({t,root:r.group.position.clone(),hips:yawOf('root'),chest:yawOf('spine01'),L:r.foot('foot.L'),R:r.foot('foot.R')});}
 return out;
}
test('strafing turns the hips towards travel and keeps the chest on the look',async()=>{
 const r=await rig({ground:flat});r.motion.animTune.dir=false;const f=travel(r,{angle:Math.PI/2}).filter(s=>s.t>1);
 const hips=f.reduce((a,s)=>a+s.hips,0)/f.length,chest=f.reduce((a,s)=>a+s.chest,0)/f.length;
 assert.ok(hips>.8,`hips turned ${hips.toFixed(2)} rad towards travel`);
 assert.ok(Math.abs(chest)<.35,`chest stays near the look (${chest.toFixed(2)} rad)`);
});
test('a diagonal turns the hips part of the way',async()=>{
 const r=await rig({ground:flat});r.motion.animTune.dir=false;const f=travel(r,{angle:-Math.PI/4}).filter(s=>s.t>1),hips=f.reduce((a,s)=>a+s.hips,0)/f.length;
 assert.ok(hips<-.45&&hips>-1.1,`hips ${hips.toFixed(2)}`);
});
test('moving straight back is a backpedal: hips stay square, nothing spins round',async()=>{
 const r=await rig({ground:flat}),all=travel(r,{angle:Math.PI,speed:2.2}),f=all.filter(s=>s.t>1);
 assert.ok(Math.max(...all.map(s=>Math.abs(s.hips)))<.5,'hips never swing round');
 assert.ok(Math.abs(f.reduce((a,s)=>a+s.chest,0)/f.length)<.3,'chest forward');
});
test('planted feet do not slide while strafing or backpedalling',async()=>{
 for(const angle of [Math.PI/2,-Math.PI/2,Math.PI,Math.PI*.75]){const r=await rig({ground:flat}),f=travel(r,{angle,speed:2.6}).filter(s=>s.t>.8);
  const speed=(slide(f,'L').speed+slide(f,'R').speed)/2;assert.ok(slide(f,'L').frames>15,'feet spend time planted');assert.ok(speed<.12,`angle ${angle.toFixed(2)}: planted feet move ${speed.toFixed(3)} m/s`);}
});
test('with the 8-way set, a strafe plays the strafe clips and the hips stay near square',async()=>{
 const r=await rig({ground:flat}),f=travel(r,{angle:Math.PI/2,speed:3}).filter(s=>s.t>1),ids=r.motion.inspect().locomotion.map(l=>l.id);
 assert.ok(ids.some(id=>/^k(Walk|Run)L$/.test(id)),'plays a left strafe: '+ids.join(','));
 const hips=f.reduce((a,s)=>a+s.hips,0)/f.length;assert.ok(Math.abs(hips)<.6,`hips ${hips.toFixed(2)}`);
});
// Motion matching (motion-match.js): drive the root through a plan of [left, forward, turn rate, seconds] in the body's
// own frame and record which clip the matcher chose, in order.
function plan(r,steps,dt=1/60){let yaw=0;const seen=[];
 for(const [vx,vz,turn,sec] of steps)for(let t=0;t<sec;t+=dt){yaw+=turn*dt;r.group.rotation.y=yaw;const c=Math.cos(yaw),s=Math.sin(yaw);
  r.group.position.x+=(vx*c+vz*s)*dt;r.group.position.z+=(-vx*s+vz*c)*dt;r.motion.update(dt,{});const m=r.motion.inspect().match;if(m&&seen.at(-1)!==m.id)seen.push(m.id);}
 return seen;}
test('motion matching picks the clip for each kind of travel',async()=>{
 const cases=[[[[0,0,0,1]],/^kIdle$/],[[[1.6,0,0,1.5]],/^kWalkL$/],[[[-3.4,0,0,1.5]],/^kRunR$/],[[[0,-1.6,0,1.5]],/^kWalkB$/],[[[0,0,2.5,1]],/^kTurnL$/],[[[0,0,-2.5,1]],/^kTurnR$/],
  [[[0,3.4,0,1.5]],/^kRunF$/],[[[0,6,0,1.5]],/^kSprintF$/],[[[2.4,2.4,0,1.5]],/^kRunFL$/],[[[0,1.6,1.2,2]],/^(kWalkF|cTurnWalk)/]];
 for(const [steps,want] of cases){const r=await rig({ground:flat}),seen=plan(r,[[0,0,0,.3],...steps]);assert.match(seen.at(-1),want,JSON.stringify(steps)+' → '+seen.join(','));}
});
test('motion matching: speeding up goes idle, walk, run, sprint; stopping never steps backwards',async()=>{
 const r=await rig({ground:flat}),steps=[[0,0,0,.5]];for(let v=.2;v<=6;v+=.2)steps.push([0,v,0,.08]);for(let v=6;v>=0;v-=.4)steps.push([0,v,0,.06]);steps.push([0,0,0,1]);
 const seen=plan(r,steps),order=['kIdle','kWalkF','kRunF','kSprintF'].map(id=>seen.indexOf(id));
 assert.ok(order.every((i,k)=>i>=0&&(k===0||i>order[k-1])),'in order: '+seen.join(','));
 assert.ok(!seen.some(id=>/B(L|R)?$/.test(id)),'no backward clip: '+seen.join(','));assert.equal(seen.at(-1),'kIdle');
});
test('motion matching off brings back the eight-way blend',async()=>{
 const r=await rig({ground:flat});r.motion.animTune.mm=false;plan(r,[[1.6,0,0,1.5]]);
 assert.equal(r.motion.inspect().match,null);assert.ok(r.motion.inspect().locomotion.some(l=>/^kWalkL$/.test(l.id)));
});
test('a body with its own gait is matched too: the zombie set for every direction, a single clip for the forward loop',async()=>{
 const ids=r=>[...r.motion.inspect().locomotion].map(l=>l.id),Z={set:'z',walk:'zWalkF',jog:'zRunF',sprint:'zRunF',upper:'zWalkF'};
 // A zombie: whatever the matcher picks plays as the zombie motion capture of that direction.
 for(const [steps,match,want] of [[[0,1.2,0,3],/^kWalkF$/,'zWalkF'],[[1.4,0,0,1.5],/^kWalkL$/,'zWalkL'],[[-1.4,0,0,1.5],/^kWalkR$/,'zWalkR'],[[0,-1.2,0,1.5],/^kWalkB$/,'zWalkB'],
  [[0,3.4,0,1.5],/^kRunF$/,'zRunF'],[[0,0,0,1.5],/^kIdle$/,'zIdle']]){
  const r=await rig({ground:flat});r.motion.gait=Z;plan(r,[[0,0,0,.3],steps]);assert.match(r.motion.inspect().match.id,match,JSON.stringify(steps));assert.deepEqual(ids(r),[want],JSON.stringify(steps));}
 // Its arms reach out in front (the clip's own, not the people's swing): wrists ahead of the shoulders.
 {const r=await rig({ground:flat});r.motion.gait=Z;walk(r,{speed:1.2,seconds:2});const g=r.group,inv=g.matrixWorld.clone().invert(),p=n=>r.bone(n).getWorldPosition(new T.Vector3()).applyMatrix4(inv);
  const reach=(p('wrist.L').z-p('upperarm01.L').z+p('wrist.R').z-p('upperarm01.R').z)/2;assert.ok(reach>.2,`zombie arms reach ${reach.toFixed(2)} m forward`);
  const f=walk(r,{speed:1.2,seconds:3}).slice(60),s=(slide(f,'L').speed+slide(f,'R').speed)/2;assert.ok(s<.1,`zombie feet slide ${s.toFixed(3)} m/s`);}
 // An agent: the formal walk, but a run is still a run.
 const r=await rig({ground:flat});r.motion.gait={walk:'walkFormal'};
 plan(r,[[0,0,0,.3],[0,1.4,0,1.5]]);assert.deepEqual(ids(r),['walkFormal']);
 plan(r,[[0,3.4,0,1.5]]);assert.deepEqual(ids(r),['kRunF']);
 const f=walk(r,{speed:1.4,seconds:3}).slice(60),s=(slide(f,'L').speed+slide(f,'R').speed)/2;assert.ok(s<.1,`formal walk feet slide ${s.toFixed(3)} m/s`);
});
test('with natural motion off there is no warp',async()=>{
 const r=await rig({ground:flat,natural:false}),f=travel(r,{angle:Math.PI/2}).filter(s=>s.t>1);
 assert.ok(Math.abs(f.reduce((a,s)=>a+s.hips,0)/f.length)<.25);
});
