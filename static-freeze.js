'use strict';
// Stops Three recomposing the local matrix of world objects that never move.
//
// Every frame Three rebuilds each object's matrix from its position, rotation and scale (matrixAutoUpdate) and
// multiplies it into the world matrix: thousands of buildings, props and batches in Eden and Beyond Eden that have
// not moved since they were placed. Twice a second this looks over the named world roots: an object whose transform
// has stayed put for three seconds is frozen (its matrix composed once, then left alone); a frozen object found moved
// is thawed at once (so something that starts moving is at most half a second behind). Objects that already manage
// their own matrix (matrixAutoUpdate false when first seen) are never touched.
(function(root){
 function createStaticFreeze(T,scene,names,{settle=3,every=.5}={}){
  const seen=new WeakMap(),own=new WeakSet(),tracked=new Set();let next=0,lastScan=-1,jobs=[],stats={frozen:0,thawed:0,tracked:0};
  const snap=(o,s)=>{const p=o.position,q=o.quaternion,c=o.scale;s[0]=p.x;s[1]=p.y;s[2]=p.z;s[3]=q.x;s[4]=q.y;s[5]=q.z;s[6]=q.w;s[7]=c.x;s[8]=c.y;s[9]=c.z;};
  const same=(o,s)=>{const p=o.position,q=o.quaternion,c=o.scale;return s[0]===p.x&&s[1]===p.y&&s[2]===p.z&&s[3]===q.x&&s[4]===q.y&&s[5]===q.z&&s[6]===q.w&&s[7]===c.x&&s[8]===c.y&&s[9]===c.z;};
  function rescan(){
   tracked.clear();
   for(const child of scene.children){if(!names.includes(child.name))continue;
    child.traverse(o=>{if(o===child)return;if(!seen.has(o)){if(!o.matrixAutoUpdate){own.add(o);seen.set(o,null);return;}const s=new Float64Array(10);snap(o,s);seen.set(o,{s,since:null,frozen:false});}
     if(!own.has(o))tracked.add(o);});}
   stats.tracked=tracked.size;markStill();
  }
  // Where everything under an object is frozen, Three need not walk that branch at all: its matrices cannot have
  // changed. The branch is walked again as soon as something in it is found moved, is added to it, or its parent moves.
  // Branches holding bones, cameras or objects that manage their own matrix are always walked.
  function markStill(){
   stats.still=0;const solid=o=>{let ok=!own.has(o)&&!!seen.get(o)?.frozen&&!o.isBone&&!o.isSkinnedMesh&&!o.isCamera;const kids=[];
     for(const c of o.children){const s=solid(c);kids.push([c,s]);if(!s)ok=false;}
     if(ok)for(const [c] of kids)c.__still=false;else for(const [c,s] of kids)if(s&&c.children.length)still(c);
     return ok;};
   for(const child of scene.children)if(names.includes(child.name))solid(child);
  }
  function still(o){stats.still++;o.__still=true;if(o.__stillWalk)return;o.__stillWalk=true;const base=o.updateMatrixWorld;
   o.updateMatrixWorld=function(force){if(this.__still&&!force&&!this.matrixWorldNeedsUpdate)return;return base.call(this,force);};}
  const stir=o=>{for(let q=o;q;q=q.parent){if(q.__still)q.__still=false;if(q.btrBare)q.btrBare=false;}};
  const add=T.Object3D.prototype.add;T.Object3D.prototype.add=function(){stir(this);return add.apply(this,arguments);};
  // A hidden world (the museum, the library, the amphitheater while you are in Beyond Eden) is not drawn, but Three
  // still walked it and recomposed every matrix in it each frame. Its root now skips that while hidden and refreshes
  // the whole subtree the frame it shows again. A forced call (someone asking for exact matrices) still goes through.
  const keepWalking=new Set(['Player body']),POOLS=new Set(['Arena','Combat effects','Eden combat range']);
  // Three takes a parent that composes its own matrix as moved, and then works out everything under it afresh, still or
  // not. A world's root never moves, so it composes only when its transform has really changed; without this none of the
  // skipping here (still branches, resting bodies, bodies held between poses) ever happened.
  function calm(o){if(o.__calm||!o.matrixAutoUpdate||o.isCamera||o.isLight)return;o.__calm=true;const s=new Float64Array(10);snap(o,s);o.updateMatrix();o.matrixAutoUpdate=false;const base=o.updateMatrixWorld;
   o.updateMatrixWorld=function(force){if(!same(this,s)){snap(this,s);this.updateMatrix();}return base.call(this,force);};}
  // Choosing what to draw visits every object shown, and a fighter's fifty bones (and any branch of empty holders) have nothing
  // to draw. Such a branch is marked, and the patched assets/three.min.js does not go down it; anything added to it unmarks it.
  function markBare(o){if(!o.visible)return false;let bare=!(o.isMesh||o.isLine||o.isPoints||o.isSprite||o.isLight||o.isLOD||o.isCamera);const kids=o.children;for(let i=0;i<kids.length;i++)if(!markBare(kids[i]))bare=false;o.btrBare=bare;return bare;}
  // One material on both a single mesh and a batch makes Three look its shader up afresh at every change from one to the other,
  // every frame. The odd kind gets a view of the material: its own entry with the renderer, every property still the original's.
  const kinds=new WeakMap(),views=new WeakSet();
  function splitKinds(o){const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||views.has(m))return;const kind=(o.isInstancedMesh?1:0)|(o.instanceColor?2:0)|(o.isSkinnedMesh?4:0);let e=kinds.get(m);if(!e){kinds.set(m,{kind,by:{}});return;}
   if(e.kind===kind)return;let v=e.by[kind];if(!v){v=e.by[kind]=Object.create(m);Object.defineProperty(v,'id',{value:-m.id*8-kind});v.uuid=T.MathUtils.generateUUID();views.add(v);}o.material=v;}
  // A pool's hidden members are not even asked: hundreds of resting sparks and tracers cost a call each, every frame.
  function walkShown(o){if(o.__walkShown)return;o.__walkShown=true;let stale=false;o.updateMatrixWorld=function(force){if(!this.visible&&!force){stale=true;return;}if(stale){stale=false;force=true;}if(this.matrixAutoUpdate)this.updateMatrix();
    if(this.matrixWorldNeedsUpdate||force){if(this.parent)this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);else this.matrixWorld.copy(this.matrix);this.matrixWorldNeedsUpdate=false;force=true;}
    const kids=this.children;for(let i=0;i<kids.length;i++)if(kids[i].visible||force)kids[i].updateMatrixWorld(force);};}
  function skipHidden(o){if(o.__skipHidden||o.isCamera||keepWalking.has(o.name))return;o.__skipHidden=true;let stale=false;const base=o.updateMatrixWorld;
   o.updateMatrixWorld=function(force){if(!this.visible&&!force){stale=true;return;}if(stale){stale=false;force=true;}return base.call(this,force);};}
  return {
   update(time){
    // Its jobs take turns, one a frame: all of them in one frame was a hitch every other second on a phone.
    if(jobs.length)return jobs.shift()(time/1000);
    const t=time/1000;if(t<next)return;next=t+every;
    for(const child of scene.children){skipHidden(child);if(names.includes(child.name))calm(child);}
    if(lastScan<0||t-lastScan>2){lastScan=t;rescan();jobs.push(()=>{for(const child of scene.children)markBare(child);},()=>{for(const o of tracked)splitKinds(o);
     // The same for pools of things that come and go (loot and its gun models, sparks, targets), two levels down.
     for(const root of scene.children)if(POOLS.has(root.name)){walkShown(root);calm(root);for(const a of root.children){skipHidden(a);for(const b of a.children)skipHidden(b);}}},settleDown);}
    else settleDown(t);
   },
   inspect:()=>({...stats,frozenNow:[...tracked].filter(o=>seen.get(o)?.frozen).length})
  };
  function settleDown(t){
    for(const o of tracked){const e=seen.get(o);if(!e)continue;
     if(e.frozen){if(!same(o,e.s)){o.matrixAutoUpdate=true;e.frozen=false;e.since=t;snap(o,e.s);stir(o);stats.thawed++;}continue;}
     if(!same(o,e.s)){snap(o,e.s);e.since=t;continue;}
     if(e.since===null)e.since=t;
     if(t-e.since>=settle){o.updateMatrix();o.matrixAutoUpdate=false;e.frozen=true;stats.frozen++;}}
  }
 }
 root.createStaticFreeze=createStaticFreeze;
})(window);
