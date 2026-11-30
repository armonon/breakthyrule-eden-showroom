'use strict';
// Simple walking figures for the fort mode: siege attackers and other players in a shared world.
// A body of a few boxes with arms and legs that swing as it walks, a head, and what it carries (axe, ram, charge,
// rifle). Geometry is shared by every figure; each figure has its own small set of materials so it can be tinted.
//
//   const f = createFortFigure(T, {kind:'raider', color:0x7a2f2a});  scene.add(f.object);
//   f.update(dt, {speed, state, cool});   // state: walk | chase | attack | fight | banner | fuse | idle
(function(root){
 let geo=null;
 function shared(T){
  if(geo)return geo;
  const box=(w,h,d,y=0)=>new T.BoxGeometry(w,h,d).translate(0,y,0);
  geo={
   torso:box(.42,.62,.24,.31),hips:box(.38,.16,.22,-.04),head:new T.SphereGeometry(.13,12,9).translate(0,.13,0),
   helm:new T.SphereGeometry(.145,12,7,0,Math.PI*2,0,Math.PI/2).translate(0,.15,0),
   arm:box(.11,.56,.11,-.27),leg:box(.14,.8,.15,-.4),foot:box(.14,.07,.24,-.8).translate(0,0,.05),
   haft:box(.04,.8,.04,0),blade:box(.03,.16,.2,0),log:new T.CylinderGeometry(.13,.14,1.5,10).rotateX(Math.PI/2),
   pack:box(.32,.36,.16,0),charge:box(.24,.16,.12,0),gun:box(.07,.09,.7,0)};
  return geo;
 }
 const SKIN=[0xc79a7c,0x8d5f43,0xe0b898,0x5c3b28];
 root.createFortFigure=function(T,{kind='raider',color=0x7a2f2a,skin=0}={}){
  const g=shared(T),object=new T.Group(),mats=[];
  const mat=c=>{const m=new T.MeshLambertMaterial({color:c});mats.push(m);return m;};
  const cloth=mat(color),dark=mat(new T.Color(color).multiplyScalar(.55).getHex()),skinMat=mat(SKIN[skin%SKIN.length]),leather=mat(0x3b2c22),steel=mat(0x8a8f96),wood=mat(0x6b4a2c);
  const mesh=(geometry,m,x=0,y=0,z=0,parent=object)=>{const o=new T.Mesh(geometry,m);o.position.set(x,y,z);parent.add(o);return o;};
  // Origin at the feet.
  const body=new T.Group();body.position.y=.84;object.add(body);
  mesh(g.hips,dark,0,0,0,body);const torso=mesh(g.torso,cloth,0,.02,0,body);
  const head=mesh(g.head,skinMat,0,.66,0,body);if(kind!=='player')mesh(g.helm,kind==='ram'?steel:leather,0,0,0,head);
  const limb=(geometry,m,x,y)=>{const pivot=new T.Group();pivot.position.set(x,y,0);body.add(pivot);mesh(geometry,m,0,0,0,pivot);return pivot;};
  const armL=limb(g.arm,cloth,-.27,.6),armR=limb(g.arm,cloth,.27,.6),legL=limb(g.leg,dark,-.1,-.04),legR=limb(g.leg,dark,.1,-.04);
  mesh(g.foot,leather,0,0,0,legL);mesh(g.foot,leather,0,0,0,legR);
  // What it carries.
  let tool=null;
  if(kind==='raider'){tool=new T.Group();mesh(g.haft,wood,0,0,0,tool);mesh(g.blade,steel,0,.34,.1,tool);tool.position.set(0,-.5,.08);tool.rotation.x=Math.PI/2.4;armR.add(tool);}
  else if(kind==='ram'){tool=mesh(g.log,wood,0,.32,.5,body);armL.rotation.x=armR.rotation.x=-1.1;}
  else if(kind==='sapper'){mesh(g.pack,leather,0,.32,-.2,body);tool=mesh(g.charge,mat(0xc9c2a5),0,-.55,.08,armR);}
  else if(kind==='player'){tool=mesh(g.gun,mat(0x2a2c2f),.05,-.45,.25,armR);armR.rotation.x=-1.2;armL.rotation.x=-1;armL.rotation.z=-.45;}
  let phase=0,swing=0;
  function update(dt,{speed=0,state='walk',cool=0}={}){
   const moving=speed>.15;phase+=dt*(moving?speed*3.1:0);
   const stride=moving?Math.min(.75,.25+speed*.16):0,s=Math.sin(phase)*stride;
   legL.rotation.x=s;legR.rotation.x=-s;body.position.y=.84+(moving?Math.abs(Math.cos(phase))*.035:0);
   if(kind==='ram'){armL.rotation.x=armR.rotation.x=-1.1;const thrust=state==='attack'||state==='fight'?Math.max(0,cool)*.6:0;tool.position.z=.5-thrust;}
   else if(kind==='player'){armR.rotation.x=-1.2;}
   else{
    // A blow: the right arm comes over and down while the cooldown runs out.
    const busy=state==='attack'||state==='fight'||state==='banner';swing+=((busy?1:0)-swing)*Math.min(1,dt*8);
    const blow=busy?Math.sin(Math.min(1,Math.max(0,cool))*Math.PI):0;
    armR.rotation.x=-s*.8*(1-swing)-swing*(.6+blow*1.8);armL.rotation.x=s*.8*(1-swing)-swing*.3;
    if(state==='fuse'){armR.rotation.x=-.4;body.rotation.x=.35;}else body.rotation.x=0;}
   torso.rotation.y=moving?Math.sin(phase)*.08:0;
  }
  function dispose(){for(const m of mats)m.dispose();}
  return {object,update,dispose,head};
 };
})(typeof window!=='undefined'?window:globalThis);
