'use strict';
// Simple walking figures for the fort mode: siege attackers and other players in a shared world.
// A body of a few boxes with jointed arms and legs (knees and elbows) and a real walk cycle, a head, and what it carries (axe, ram, charge,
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
   arm:box(.11,.3,.11,-.14),fore:box(.1,.29,.1,-.14),leg:box(.14,.42,.15,-.2),shin:box(.125,.41,.135,-.2),foot:box(.14,.07,.24,-.4).translate(0,0,.05),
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
  // Limbs have a joint in the middle: thigh and shin (the foot on the shin), upper arm and forearm (what is carried on the forearm).
  const limb=(upper,lower,m,x,y,len)=>{const pivot=new T.Group();pivot.position.set(x,y,0);body.add(pivot);mesh(upper,m,0,0,0,pivot);const joint=new T.Group();joint.position.y=-len;pivot.add(joint);mesh(lower,m,0,0,0,joint);return {pivot,joint};};
  const armL=limb(g.arm,g.fore,cloth,-.27,.6,.28),armR=limb(g.arm,g.fore,cloth,.27,.6,.28),legL=limb(g.leg,g.shin,dark,-.1,-.04,.4),legR=limb(g.leg,g.shin,dark,.1,-.04,.4);
  mesh(g.foot,leather,0,0,0,legL.joint);mesh(g.foot,leather,0,0,0,legR.joint);
  // What it carries.
  let tool=null;
  if(kind==='raider'){tool=new T.Group();mesh(g.haft,wood,0,0,0,tool);mesh(g.blade,steel,0,.34,.1,tool);tool.position.set(0,-.22,.08);tool.rotation.x=Math.PI/2.4;armR.joint.add(tool);}
  else if(kind==='ram'){tool=mesh(g.log,wood,0,.32,.5,body);}
  else if(kind==='sapper'){mesh(g.pack,leather,0,.32,-.2,body);tool=mesh(g.charge,mat(0xc9c2a5),0,-.27,.08,armR.joint);}
  else if(kind==='player'){tool=mesh(g.gun,mat(0x2a2c2f),.02,-.2,.22,armR.joint);tool.rotation.x=1.25;}
  // The walk: each leg swings from the hip with the knee folding as the foot comes through and straightening for the
  // heel, the hips drop on each footfall and lift over the standing leg, the shoulders turn against the hips, the trunk
  // leans with pace and into a change of pace, and the head stays level. Standing, the figure breathes and shifts.
  const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  const seed=(Number(skin)||0)%97;let phase=(seed*.37)%1*6.28,swing=0,pace=0,last=0,lean=0,idle=seed*1.7,fuse=0;
  function leg(L,p,amp,run){
   // p: 0 at heel strike, stance to pi (foot goes back), swing from pi to 2pi (foot comes forward, knee folds)
   const c=Math.cos(p),stance=p<Math.PI,sw=stance?0:Math.sin(p-Math.PI);
   const hip=-c*amp-(stance?0:sw*amp*(.35+.5*run));
   const knee=(stance?.1+.25*Math.sin(p)*run:.12+sw*(.75+.9*run))*Math.min(1,amp*4);
   L.pivot.rotation.x=hip;L.joint.rotation.x=knee;
  }
  function update(dt,{speed=0,state='walk',cool=0}={}){
   dt=Math.min(dt||0,.1);pace+=(speed-pace)*Math.min(1,dt*7);
   const accel=dt>0?(pace-last)/dt:0;last=pace;lean+=(Math.max(-.18,Math.min(.22,pace*.035+accel*.03))-lean)*Math.min(1,dt*5);
   const go=sm(.1,.6,pace),run=sm(2.6,5,pace);phase=(phase+dt*pace*(2.5+.35*run)*go)%(Math.PI*2);idle+=dt;
   const amp=go*Math.min(.62,.2+pace*.1),still=1-go;
   leg(legL,phase,amp,run);leg(legR,(phase+Math.PI)%(Math.PI*2),amp,run);
   const breath=Math.sin(idle*1.5)*still,shift=Math.sin(idle*.31+seed)*still;
   // Lowest just after each heel strike, highest in mid stance.
   body.position.y=.84-go*(.012+.03*run)*(1+Math.cos(2*phase-.5))+breath*.004-Math.abs(shift)*.006;
   body.position.x=shift*.02;body.rotation.z=shift*.025-Math.sin(phase)*.03*go;
   const hipTurn=Math.sin(phase)*.1*go;body.rotation.y=hipTurn;torso.rotation.y=-hipTurn*2.1;torso.rotation.x=breath*.012;
   fuse+=((state==='fuse'?1:0)-fuse)*Math.min(1,dt*6);body.rotation.x=lean+fuse*.35;
   head.rotation.x=-(lean+fuse*.35)*.8;head.rotation.y=hipTurn*1.1+Math.sin(idle*.23+seed*2)*.35*still*(state==='idle'||state==='walk'?1:0);
   const armSwing=Math.cos(phase)*amp*(.9+.5*run),bend=.15+.9*run;
   if(kind==='ram'){for(const A of [armL,armR]){A.pivot.rotation.x=-.75;A.joint.rotation.x=-.7;}const thrust=state==='attack'||state==='fight'?Math.max(0,cool)*.6:0;tool.position.z=.5-thrust+Math.sin(2*phase)*.02*go;}
   else if(kind==='player'){armR.pivot.rotation.x=-.55+breath*.01;armR.joint.rotation.x=-1.0;armL.pivot.rotation.set(-.95,0,-.5);armL.joint.rotation.x=-.75;}
   else{
    // A blow: the right arm winds up behind the head, comes over and down while the cooldown runs out, and the trunk goes with it.
    const busy=state==='attack'||state==='fight'||state==='banner';swing+=((busy?1:0)-swing)*Math.min(1,dt*8);
    const blow=busy?Math.sin(Math.min(1,Math.max(0,cool))*Math.PI):0;
    armR.pivot.rotation.x=-armSwing*(1-swing)-swing*(.5+blow*1.9)-fuse*.4;armR.joint.rotation.x=-(bend*(1-swing)+swing*(1.1-blow*.9));
    armL.pivot.rotation.x=armSwing*(1-swing)-swing*.35;armL.joint.rotation.x=-(bend+swing*.5);
    torso.rotation.y+=swing*(.25-blow*.55);body.rotation.x+=swing*blow*.12;}
  }
  function dispose(){for(const m of mats)m.dispose();}
  return {object,update,dispose,head};
 };
})(typeof window!=='undefined'?window:globalThis);
