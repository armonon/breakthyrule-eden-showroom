'use strict';
// The local player's own body in first person: the shared character stands under the camera with its head hidden, so
// looking down shows torso, arms, legs and feet. The procedural motion layer then reacts to the world: hands brace on
// walls the player walks into, reach for things in arm's length and grab what is clicked, a guard comes up when
// someone is close, and F throws alternating punches that knock the other character back.
(function(root){
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),smooth=(l,h,n)=>{const t=clamp((n-l)/(h-l),0,1);return t*t*(3-2*t);};
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 // Visual follow-through only. Use the controller's vertical speed, never camera bob.
 function createStridePose(){
  const p={drive:0,rise:0,brace:0,compress:0,bank:0,brake:0};
  let last=0,fall=0,age=1,impact=0;
  function step(dt,speed,vy,air,turn,off){
   dt=clamp(dt,0,.1);
   if(off||!dt){
    if(off){for(const k in p)p[k]=0;fall=impact=0;age=1;last=0;}
    return p;
   }
   if(air){fall=Math.max(fall,-vy);age=1;}
   else if(fall){impact=smooth(1.5,9,fall);age=fall=0;}
   age+=dt;
   // Fast absorption, slower extension, no rebound on a small step.
   p.compress=impact*smooth(0,.09,age)*(1-smooth(.09,.42,age));
   const k=1-Math.exp(-14*dt),run=smooth(2.8,6.8,speed);
   p.drive+=((air?0:run)-p.drive)*k;
   p.rise+=((air?smooth(0,5,vy):0)-p.rise)*k;
   p.brace+=((air?smooth(.5,6,-vy):0)-p.brace)*k;
   p.brake=Math.max(p.brake*Math.exp(-10*dt),air?0:smooth(3,11,(last-speed)/dt)*smooth(2,5,last));
   p.bank+=(clamp(turn*.23,-1,1)*run-p.bank)*(1-Math.exp(-8*dt));
   last=speed;return p;
  }
  return {step,p};
 }
 root.createStridePose=createStridePose;
 function createPlayerBody({T,scene,camera,pickables=[],enabled=()=>true,canPunch=()=>true,requestDraw=()=>{},hitStop=()=>{}}){
  const stride=createStridePose();
  const push=root.createFoliagePush?.(T,scene);
  root.GardenCharacterRocketbox?.textureListeners.add(requestDraw);
  let headClearance=Infinity,headVisible=false;
  let physicsActive=false,disposed=false,thirdView=0,lastView=null,lastPitch=null;
  let bodyAppearance=null;
  let travelYaw=null,handsOn=false,handRise=0,heldMesh=null,heldId=null,baseFov=null,ownFov=null,model=null,signature='',defaults=null,loading=null,checked=-1e9,clock=0,frame=0,yaw=null,turning=false,guardUntil=0,grabUntil=0,grabPoint=null,hover=null,wall=null;
  const eye=new T.Vector3(),headQ=new T.Quaternion(),turnAround=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
  const forward=new T.Vector3(),left=new T.Vector3(),up=new T.Vector3(0,1,0),probe=new T.Vector3(),ray=new T.Raycaster(),center=new T.Vector2();
  // The character comes from the signed-in account, else the creator's latest draft, else the schema defaults.
  function appearance(){
   if(root.GardenPlayerCharacter)return {...defaults,...root.GardenPlayerCharacter};
   let best=null;try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key.startsWith('eden-character-draft-v1-')&&!key.startsWith('eden-character-worn-v2-'))continue;const entry=JSON.parse(localStorage.getItem(key));if([1,2].includes(entry?.appearance?.version)&&(!best||entry.at>best.at))best=entry;}}catch{}
   // A v2 character (worn into Eden from the creator without an account) is used whole; v1 drafts fill the defaults.
   if(best)return best.appearance.version===2?{...defaults,...best.appearance}:{...defaults,...best.appearance};
   // No account character and nothing from the creator: a guest, dressed as others see guests (character-model.js GUEST).
   return {...defaults,...(root.GardenCharacter?.GUEST||{})};
  }
  async function refresh(){
   if(disposed)return;
   // One schema fetch shared by every refresh; a body is only built once the defaults are really in.
   loading??=fetch('/character-schema.json').then(r=>r.json()).then(schema=>{defaults=Object.fromEntries([['version',1],...Object.values(schema).filter(v=>v&&typeof v==='object').flatMap(g=>Object.entries(g).map(([k,s])=>[k,s.default]))]);}).catch(()=>{loading=null;});
   await loading;if(disposed||!defaults||physicsActive)return;
   const look=appearance(),next=JSON.stringify(look);if(next===signature)return;signature=next;
   try{await GardenCharacter.load(look);}catch{}if(disposed||next!==signature)return;if(physicsActive){signature='';return;}
   const old=model;try{model=GardenCharacter.create(T,look);}catch{model=old;return;}
   if(old)GardenCharacter.dispose(old);
   bodyAppearance={...look};model.root.name='Player body';model.root.userData.noHit=true;model.root.userData.baseScale=model.root.scale.x;model.byName.neck01?.scale.setScalar(.001);model.motion.tune.guardLift=.05;model.motion.tune.wadeLift=.33;scene.add(model.root);requestDraw();
  }
  // Walls are found by chest-height rays against the static meshes near the player (refreshed each second), so a
  // knee-high birdbath does not raise the hands but a wall, shelf or pillar does, with its true surface normal.
  let nearby=[],gathered=-1e9;const sphere=new T.Sphere();
  function gather(){
   nearby=[];scene.traverseVisible(node=>{if(!node.isMesh||node.isSkinnedMesh||node.isInstancedMesh||node.isSprite||node.material?.transparent)return;for(let p=node.parent;p;p=p.parent)if(p.userData.characterStyle)return;const g=node.geometry;if(!g?.attributes.position?.count)return;if(!g.boundingSphere){if(!g.attributes.position.array.every(Number.isFinite))return;g.computeBoundingSphere();}if(!Number.isFinite(g.boundingSphere.radius))return;sphere.copy(g.boundingSphere).applyMatrix4(node.matrixWorld);if(sphere.radius<40&&(g.index?g.index.count:g.attributes.position.count)<24000&&sphere.distanceToPoint(camera.position)<2.5){if(!g.boundingBox)g.computeBoundingBox();nearby.push(node);}});
  }
  // Brush: shrubs, ferns and tall grass are instanced; index every plant that reaches the waist in a 2 m grid.
  let plants=new Map(),indexed=-1e9,brush=0;
  function indexPlants(){
   plants=new Map();const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();
   scene.traverseVisible(node=>{if(!node.isInstancedMesh)return;const g=node.geometry;if(!g.boundingBox)g.computeBoundingBox();const box=g.boundingBox;if(!box||!Number.isFinite(box.max.y))return;
    // Grass-sized meshes are skipped after a small sample, so the index stays cheap.
    let tall=false;for(let i=0;i<Math.min(node.count,24)&&!tall;i++){node.getMatrixAt(i,m);m.premultiply(node.matrixWorld);m.decompose(p,q,sc);tall=p.y+box.max.y*sc.y>=.6;}if(!tall)return;
    for(let i=0;i<node.count;i++){node.getMatrixAt(i,m);m.premultiply(node.matrixWorld);m.decompose(p,q,sc);const k=Math.max(sc.x,sc.z),top=p.y+box.max.y*sc.y,bottom=p.y+box.min.y*sc.y,r=Math.max(-box.min.x,box.max.x,-box.min.z,box.max.z)*k;
     if(top<.75||top>2.4||bottom>.6||r>2.2||r<.05)continue;const key=Math.floor(p.x/2)+','+Math.floor(p.z/2);if(!plants.has(key))plants.set(key,[]);plants.get(key).push([p.x,p.z,r]);}});
  }
  function brushAt(x,z){let d=0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const [px,pz,r] of plants.get((Math.floor(x/2)+i)+','+(Math.floor(z/2)+j))||[]){const gap=Math.hypot(px-x,pz-z)-r*.75;if(gap<.45)d+=clamp(1-gap/.45,0,1);}return clamp(d,0,1);}
  function wallAt(offset){
   probe.copy(camera.position).addScaledVector(left,offset);probe.y-=.4;ray.set(probe,forward);ray.far=.85;
   const hit=ray.intersectObjects(nearby,false).find(h=>h.face);if(!hit)return null;
   const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);if(normal.dot(forward)>0)normal.negate();
   return Math.abs(normal.y)<.55?{distance:hit.distance,point:hit.point,normal}:null;
  }
  const inScene=node=>{while(node.parent)node=node.parent;return node===scene;};
  function nearestOther(range){
   let best=null,bestDistance=range;
   for(const other of root.GardenCharacterMotion.bodies){if(other===model||!other.root.visible||!inScene(other.root))continue;const p=other.root.getWorldPosition(new T.Vector3()),d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z);
    const facing=((p.x-camera.position.x)*forward.x+(p.z-camera.position.z)*forward.z)/Math.max(d,1e-3);if(d<bestDistance&&facing>.55){best=other;bestDistance=d;}}
   return best;
  }
  function onKey(event){
   if(event.repeat||(window.edenControls?.blockedModifiers(event)??(event.ctrlKey||event.metaKey||event.altKey||event.isComposing))||(root.edenControls?.key(event)??event.key.toLowerCase())!=='f'||root.edenControls&&root.edenControls.context()!=='walk'||!model?.root.visible||!enabled()||!canPunch()||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(event.target?.tagName)||event.target?.isContentEditable||(window.edenControls?.modalOpen?.()??!!document.querySelector('dialog[open]')))return;
   event.preventDefault();api.press(true);
  }
  // Releasing F lets a tapped punch go (holding it throws the heavy one: the shared melee rule in melee-core.js).
  function onKeyUp(event){if((root.edenControls?.key(event)??event.key?.toLowerCase())==='f')api.press(false);}
  const punchHold=root.EdenMelee?.charge({light:()=>api.punch(false),heavy:()=>api.punch(true)});
  document.addEventListener('keydown',onKey);document.addEventListener('keyup',onKeyUp);
  // Someone else's punch landed on us: the body flinches (no first-person knockdown yet).
  // The size a body is drawn at under the first-person camera: its neck at the standard body's (1.46 m at the 175 cm
  // eye height). From the skeleton's own bind pose, so a body built at its real height (character-ara.js, root scale 1)
  // is fitted as well as one scaled to it.
  const NECK=1.47;let neckFor=null,neckFit=1;
  function firstPersonScale(){const sk=model.skeleton,nk=model.byName.neck01;if(!sk||!nk)return 1;
   if(neckFor!==sk){neckFor=sk;const i=sk.bones.indexOf(nk),inv=sk.boneInverses?.[i];const y=inv?new T.Vector3().setFromMatrixPosition(inv.clone().invert()).y:0;neckFit=y>.5?clamp(NECK/y,.75,1.3):1;}
   return neckFit;}
  const ride={base:null,f:0,l:0,out:new T.Vector3()};
  const onPunched=event=>{const d=event.detail?.direction;if(!physicsActive&&model&&d){const dir=camera.position.clone().set(d.x,0,d.z);if(event.detail.knockdown)model.motion.knockdown(dir,1.7);else model.motion.hit(dir,1.1);}requestDraw();};
  root.addEventListener?.('eden-punched',onPunched);
  const api={
   // crouch: metres the eye is lowered; fovKick: degrees added while sprinting.
   // pose: {dive 0..1 (lying forward in the air), slide 0..1 (leaning back into a slide)}.
   update(dt,{aiming=false,aim,velocity=null,airborne=false,crouch=0,fovKick=0,pose=null,hands=null,position=null,eyeOffset=0,sprint=0,effects=null,manageFov=true,hideArms=false,afterPose=null}={}){
    if(disposed)return;
    clock+=dt;frame++;
    if(!physicsActive&&clock-checked>1.5){checked=clock;refresh();}
    // Plants part around you and the five nearest characters.
    if(push){const near=[{x:camera.position.x,y:camera.position.y-1.75,z:camera.position.z,d:0}];
     for(const other of root.GardenCharacterMotion?.bodies||[])if(other!==model&&other.root.visible&&inScene(other.root)){const p=other.root.getWorldPosition(probe),d=p.distanceTo(camera.position);if(d<15)near.push({x:p.x,y:p.y,z:p.z,d});}
     push.update(near.sort((a,b)=>a.d-b.d),clock);}
    if(!model)return;
    root.edenBag?.fit(T,model);
    if(physicsActive){model.root.visible=true;requestDraw();return;}
    const on=enabled();model.root.visible=on;root.GardenCharacterMotion.attention=on?camera.position:null;if(!on){yaw=null;lastView=lastPitch=null;if(ownFov!==null&&Math.abs(camera.fov-ownFov)<.01){camera.fov=baseFov;camera.updateProjectionMatrix();}ownFov=null;return;}
    // Knocked down: the body ragdolls where it stood and the camera rides its head (eyes forward of the skull),
    // then hands the view back to the player's camera as the body gets up.
    // A respawn restores the whole rest pose, head included: fold it away again unless the view has pulled back.
    {const nk=model.byName.neck01,want=headVisible?1:.001;if(nk&&nk.scale.x!==want)nk.scale.setScalar(want);}
    const down=model.motion.downAmount();
    if(down>0){
     model.motion.update(dt,{});const head=model.byName.head,nk=model.byName.neck01;
     // In first person the neck is folded away (scaled to nothing), which pulls the head down onto the base of the neck:
     // its own world position would put the eyes inside the chest. Rebuild where the head is from the neck at full size.
     if(nk&&head?.parent===nk){nk.getWorldPosition(eye);nk.getWorldQuaternion(headQ);const s=nk.parent?nk.parent.getWorldScale(probe).x:model.root.scale.x;
      eye.add(probe.copy(head.position).multiplyScalar(s).applyQuaternion(headQ));headQ.multiply(head.quaternion);}
     else{head.getWorldPosition(eye);head.getWorldQuaternion(headQ);}
     eye.add(probe.set(0,.035,.09).multiplyScalar(model.root.scale.x).applyQuaternion(headQ));headQ.multiply(turnAround);eye.y=Math.max(eye.y,model.root.position.y+.26); // never inside the ground
     const k=down>=1?1:smooth(0,1,down);camera.position.lerp(eye,k);camera.quaternion.slerp(headQ,k*.6);/* the eyes go with the head; the horizon only partly, so a tumble reads without spinning the whole view */requestDraw();return;
    }
    forward.subVectors(aim,position||camera.position);if(position)forward.y-=eyeOffset;const pitch=Math.atan2(forward.y,Math.hypot(forward.x,forward.z));forward.y=0;forward.normalize();left.set(forward.z,0,-forward.x);
    // The body turns with the view only once the head is twisted far enough, or while walking, like a real neck.
    const view=Math.atan2(forward.x,forward.z),speed=velocity?Math.hypot(velocity.x,velocity.z):0;if(yaw===null)yaw=view;
    const flow=stride.step(dt,speed,pose?.verticalSpeed||0,airborne,lastView===null||!dt?0:wrap(view-lastView)/dt,
     !pose||pose.comfort||effects?.cameraEffects===false||aiming||hideArms||heldMesh||hands||pose.traversal||pose.balance||pose.skim||pose.dive||pose.slide||crouch>.1);
    model.motion.presentation?.({firstPerson:1-thirdView,sprint,lookYawRate:lastView===null||dt<=0?0:clamp(wrap(view-lastView)/dt,-6,6),lookPitchRate:lastPitch===null||dt<=0?0:clamp((pitch-lastPitch)/dt,-6,6),effects});lastView=view;lastPitch=pitch;
    // On a wall or a ledge the body faces it, wherever you look (seen from outside; through your own eyes it goes with the view).
    const faced=thirdView>.3&&pose?.traversal?.face;
    if(faced){yaw+=wrap(Math.atan2(-faced[0],-faced[1])-yaw)*(1-Math.exp(-14*dt));turning=false;}
    // Seen from outside with nothing to aim, the body goes where it runs (and stays facing that way when it stops), as
    // in a freerunning game: S turns you round instead of backpedalling. Aiming a weapon, or through your own eyes, it
    // keeps to the view.
    else{const free=thirdView>.5&&!aiming;
     if(free&&speed>1.2)travelYaw=Math.atan2(velocity.x,velocity.z);else if(!free)travelYaw=null;
     ({yaw,turning}=root.GardenCharacterMotion.turnBody(yaw,turning,free&&travelYaw!==null?travelYaw:view,Math.max(speed,free&&travelYaw!==null?.31:0),dt));}
    model.root.rotation.y=yaw;
    // The eyes sit ahead of the neck: looking down, the chest and toes should be below the view, not behind it.
    const back=(1-thirdView)*(.06+.22*smooth(-.25,-1.1,pitch));
    // Looking down widens the view like peripheral vision, so chest, legs and feet come into frame together.
    // Whatever field of view the app set last is the base; only our own widening is undone.
    if(manageFov){if(ownFov===null||Math.abs(camera.fov-ownFov)>.01)baseFov=camera.fov;
    // The master comfort control owns all visual FOV changes; the speed option
    // only controls sprint/impact kicks. Callers without preferences keep the existing framing.
    const visualFov=effects?.cameraEffects===false?0:(hideArms?0:30*smooth(-.3,-1.2,pitch))/* a weapon keeps its own framing */+(effects?.speedFov===false?0:fovKick);
    const fov=baseFov+visualFov;if(Math.abs(fov-camera.fov)>.01){camera.fov=fov;camera.updateProjectionMatrix();}ownFov=camera.fov;}
    // An explicit player eye anchor keeps the feet independent of visual camera bob.
    // The camera sits at the standard eye height (1.75 m) whatever height the character is, and the body is scaled to its
    // height (character-model.js). A tall body under that camera puts its shoulders and neck at the lens; seen through
    // the eyes it is drawn at the standard size, and grows back to its own as the view pulls out to third person.
    // (Not while down: the knockdown keeps the size it fell at.)
    {const base=model.root.userData.baseScale||1,fit=firstPersonScale(),want=fit+(base-fit)*thirdView;if(Math.abs(model.root.scale.x-want)>1e-4)model.root.scale.setScalar(want);}
    const anchor=position||camera.position;model.root.position.set(anchor.x-Math.sin(yaw)*back,anchor.y-1.75+(position?0:crouch),anchor.z-Math.cos(yaw)*back);
    model.motion.airborne(airborne);model.motion.crouch?.(crouch/.55);
    // Walls: both palms meet the surface ahead at chest height, harder and earlier when walking into it.
    if(clock-gathered>2){gathered=clock;gather();}
    if(clock-indexed>(plants.size?30:4)){indexed=clock;indexPlants();}
    if(frame%4===0)brush=brushAt(camera.position.x,camera.position.z)*smooth(.4,2.5,speed);
    if(frame%3===0){const hits=[wallAt(0),wallAt(.18),wallAt(-.18)].filter(Boolean).sort((a,b)=>a.distance-b.distance);wall=hits[0]||null;}
    const along=new T.Vector3();
    for(const [side,sign] of [['L',1],['R',-1]]){
     let weight=0,point=null;
     if(wall){weight=smooth(1.08,.78,wall.distance);along.copy(left).addScaledVector(wall.normal,-left.dot(wall.normal)).normalize();// Centred on the view and high on the wall: this close, the wall fills the frame and lower hands would be off-screen.
      point=camera.position.clone().addScaledVector(wall.normal,-camera.position.clone().sub(wall.point).dot(wall.normal)).addScaledVector(along,sign*.13).addScaledVector(wall.normal,.025);point.y=camera.position.y-(sign>0?.19:.15);}
     if(side==='R'&&clock<grabUntil&&grabPoint){weight=1;point=grabPoint;}
     else if(side==='R'&&hover&&!weight){weight=.4;point=hover;}
     model.motion.touch(side,point,wall&&point!==grabPoint&&point!==hover?wall.normal:null,weight,point===grabPoint||point===hover?'grab':'press');
    }
    // Reach: anything clickable inside arm's length draws the right hand towards it before it is grabbed.
    if(frame%4===0){center.set(0,0);ray.setFromCamera(center,camera);ray.far=1.25;const hit=ray.intersectObjects(pickables,false)[0];hover=hit?hit.point.clone().addScaledVector(ray.ray.direction,-.14):null;}
    const near=nearestOther(1.9);model.motion.guard(clock<guardUntil?1:near?.85:0);
    // The gun (third person) and the slide / dive pose.
    // Parkour: both hands on the ledge while hanging or climbing. Each hand takes the grip on its own side, and the body
    // rises under the ledge so the arms actually reach it.
    ({handRise,handsOn}=root.GardenCharacterMotion.traverseBody(T,model,{hands,handRise,handsOn,pose,dt,probe}));
    model.root.rotation.z-=flow.bank*.085*(1-Math.exp(-12*dt));
    model.root.position.y-=.095*flow.compress;
    if(model.motion.held?.()?.mesh!==heldMesh)model.motion.hold?.(heldMesh,heldId);
    if(heldMesh)model.motion.aimAt?.(aim);
    model.motion.update(dt,{velocity,wade:brush,flow});
    afterPose?.(dt);// physics that rides on this frame's pose (a blow taken as an active ragdoll, battle-arena.js)
    // First person with something in the hands (a gun, fists): the weapon's own arms are drawn over the view, so the body's
    // arms fold away into the shoulders; chest, hips and legs stay in the world under you.
    {const hide=!!hideArms&&thirdView<.15&&!hands,arm=model.byName['upperarm01.L'];if(arm&&(arm.scale.x<.5)!==hide)for(const n of ['upperarm01.L','upperarm01.R'])model.byName[n]?.scale.setScalar(hide?.001:1);}
    // The view rides the body: where the head goes beyond its usual place over the hips (a lean into a sprint, the sway of a
    // stride, a blow that rocks you back), the eyes go with it. Only the change counts (a held lean settles out), it is
    // smoothed and kept within a hand's width; looking around stays entirely the player's (app.js adds this to the camera).
    {const head=model.byName.head;if(head&&dt>0&&root.GardenCharacterMotion.natural?.camera){head.getWorldPosition(eye);eye.sub(model.root.position);
      const f=eye.x*Math.sin(yaw)+eye.z*Math.cos(yaw),l=eye.x*Math.cos(yaw)-eye.z*Math.sin(yaw);
      if(ride.base===null||Math.abs(f-ride.base)>.6)ride.base=f;ride.base+=(f-ride.base)*(1-Math.exp(-dt/2.2));
      const k=1-Math.exp(-dt/.07);ride.f+=(clamp(f-ride.base,-.13,.13)-ride.f)*k;ride.l+=(clamp(l,-.09,.09)-ride.l)*k;
      ride.out.set(Math.sin(yaw)*ride.f+Math.cos(yaw)*ride.l,0,Math.cos(yaw)*ride.f-Math.sin(yaw)*ride.l).multiplyScalar(1-thirdView);}
     else ride.out.set(0,0,0);}
    if(heldMesh)heldMesh.visible=(thirdView>.15||!hideArms)/* your own arms are in view: so is what they hold */&&!hands&&model.root.visible;
   },
   // Click on something within reach: the hand gets there first, then the caller opens it.
   // The body's own vertical bob for the first-person camera, or null when the body is not what the camera rides.
   // How far the head has carried the eyes off the capsule this frame (world metres, horizontal), or null.
   ride:()=>model&&model.root.visible&&!physicsActive&&model.motion.downAmount()===0?ride.out:null,
   bob:()=>model&&model.root.visible&&!physicsActive&&model.motion.downAmount()===0&&root.GardenCharacterMotion.natural?.camera?model.motion.bob?.()??null:null,
   getModel:()=>model,
   bodyDimensions:()=>root.playerBodyProfile?.(bodyAppearance)||{height:1.75,radius:.26,crouch:1.19},
   getAppearance:()=>bodyAppearance,
   setPhysicsActive(on){physicsActive=!!on;lastView=lastPitch=null;if(!on)yaw=null;},
   downed:()=>physicsActive||!!model&&model.motion.downAmount()>0,
   // Third person (app.js): the head shows once the camera has pulled back.
   third(k){thirdView=clamp(k,0,1);if(!model||physicsActive)return;const show=k>.15&&headClearance>(headVisible?.45:.7);headVisible=show;if(show!==!!model.root.userData.third){model.root.userData.third=show;model.byName.neck01.scale.setScalar(show?1:.001);}},
   cameraClearance(distance){headClearance=Math.max(0,distance);api.third(thirdView);},
   // What you hold, in the right hand (same placement as the match's bots).
   // Authored clips on your own character (character-anim.js through character-motion.js).
   // The character model (the horror chapter dresses it in the free garment).
   model:()=>model,
   anim(id,opts){if(id==='roll'&&window.GardenAnim?.has?.('pkRoll'))id='pkRoll';return !physicsActive&&model?.motion.play?.(id,opts)||null;},
   stopAnim(id,fade){model?.motion.stop?.(id,fade);},
   animPlaying:id=>!!model?.motion.playing?.(id),
   // What you hold, gripped in both hands and pointed where you look (character-motion.js hold/aimAt).
   hold(mesh,id){heldMesh=mesh;heldId=id;if(model)model.motion.hold?.(mesh,id);requestDraw();},
   grab(point){if(!model?.root.visible||!point||point.distanceTo(camera.position)>1.6)return 0;grabPoint=point.clone();grabUntil=clock+.55;requestDraw();return 230;},
   // A blow at a point (the ground hold's punches): the arm reaches it by IK; returns the seconds until it lands.
   strikeAt(point){if(!model||physicsActive||!point)return 0;guardUntil=0;const land=model.motion.punch(point);requestDraw();return land;},
   press(down){if(!punchHold){if(down)api.punch();return;}if(down)punchHold.down();else punchHold.up();},
   // heavy: a held punch that hits twice as hard and knocks people over more often.
   punch(heavy=false){
    if(!model||physicsActive)return;root.dispatchEvent?.(new CustomEvent('eden-punch-thrown'));
    const M=root.EdenMelee,reach=M?.move('shove')?.reach??1.4;
    M?.sound(heavy?'swoosh':'whoosh',.7);
    const target=nearestOther(reach),head=target?.byName?.head?.getWorldPosition(new T.Vector3());
    const aimPoint=head||camera.position.clone().addScaledVector(forward,.75).add(new T.Vector3(0,-.12,0));
    const land=model.motion.punch(aimPoint);guardUntil=clock+2.2;requestDraw();
    if(!target)setTimeout(()=>M?.whiff(),land*1000);
    if(target)setTimeout(()=>{if(!target.root.parent)return;const p=target.root.getWorldPosition(new T.Vector3());if(Math.hypot(p.x-camera.position.x,p.z-camera.position.z)<reach+.1){const direction=p.sub(camera.position).setY(0).normalize(),finisher=!!M?.wouldFinish(heavy?'heavy':'light'),result=target.motion.hit(direction,finisher?3:heavy?2.4:1.2);
     if(finisher)M.sound('finisher');
     M?.land(finisher?'finisher':result==='down'?'ko':heavy?'heavy':'light',{hitStop,label:result==='down'?null:heavy?'HAYMAKER':null});
     // Tell the room: multiplayer can relay this so everyone sees the same hit or knockdown.
     if(target.root.userData.visitorId)root.dispatchEvent?.(new CustomEvent('eden-punch',{detail:{visitorId:target.root.userData.visitorId,direction:{x:direction.x,z:direction.z},knockdown:result==='down'}}));}
    requestDraw();},land*1000);
   },
   stridePose:()=>({...stride.p}),
   inspect:()=>({firstPerson:+(1-thirdView).toFixed(3),ready:!!model,visible:!!model?.root.visible,yaw:yaw===null?null:+yaw.toFixed(3),wall:wall?+wall.distance.toFixed(2):null,brush:+brush.toFixed(2),nearestBrush:(()=>{let best=null,bd=1e9;for(const list of plants.values())for(const [x,z,r] of list){const d=Math.hypot(x-camera.position.x,z-camera.position.z);if(d<bd){bd=d;best=[+x.toFixed(2),+z.toFixed(2),+r.toFixed(2)];}}return best;})(),plants:[...plants.values()].reduce((n,a)=>n+a.length,0),hover:!!hover,motion:model?.motion.inspect()}),
   dispose(){if(disposed)return;disposed=true;signature='';document.removeEventListener('keydown',onKey);document.removeEventListener('keyup',onKeyUp);punchHold?.cancel();root.removeEventListener?.('eden-punched',onPunched);root.GardenCharacterRocketbox?.textureListeners.delete(requestDraw);if(model)GardenCharacter.dispose(model);model=null;heldMesh=null;nearby=[];plants.clear();}
  };
  return api;
 }
 root.createPlayerBody=createPlayerBody;
})(typeof window==='object'?window:globalThis);
