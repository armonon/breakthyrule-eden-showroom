'use strict';
// Fort building tools for the lab (and later the game): place outlines on the grid, hammer cells in, chisel them
// out, repair, change material, demolish. Every action is an operation of fort-rules.js sent through ctx.send, so
// it works the same alone and in a shared world.
//
//   Build     aim, R / wheel / TURN to rotate, click to place an outline; hold and sweep to lay a run; right click
//             (ALT) places it already filled. The ghost is green, yellow or red by how well it would be supported.
//   Hammer    hold on an outline or a damaged piece: cells fill in, lowest and nearest first.
//   Chisel    hold to cut the cell you aim at: windows, doorways, arrow slits, battlements.
//   Repair    hold: heals cracks and refills missing cells.
//   Upgrade   click a piece to turn it into the chosen material.     Demolish   click a piece to remove it.
(window.fortLabPlugins=window.fortLabPlugins||[]).push(function(ctx){
 const {F,world,render,send,aimHit,aimRay,status}=ctx,CELL=F.CELL;
 const state={type:'wall',mat:'stone',rot:0,op:null,key:'',check:null,anchor:null,run:[]};
 const WHY={unsupported:'Nothing holds it up there',overlap:'Something is already there',claimed:'Another team has claimed this ground',full:'This world is full',position:'Out of bounds',complete:'Nothing left to do',missing:'Nothing there',material:'Already that material',empty:'Nothing there',cells:'Nothing there'};
 const report=e=>{if(e&&!e.ok&&e.why!=='miss')status(WHY[e.why]||e.why);return e;};
 const LABEL={foundation:'Found.',wall:'Wall',floor:'Floor',pillar:'Pillar',beam:'Beam',stairs:'Stairs',ramp:'Ramp',roof:'Roof',gate:'Gate',door:'Door',ladder:'Ladder',banner:'Banner'};
 const typeOptions=()=>F.TYPE_NAMES.map(name=>({label:LABEL[name],on:state.type===name,pick(){state.type=name;state.key='';}}));
 const matOptions=()=>F.MATERIAL_NAMES.map(name=>({label:name,on:state.mat===name,pick(){state.mat=name;state.key='';}}));
 const nextMat=()=>{state.mat=F.MATERIAL_NAMES[(F.MATERIAL_NAMES.indexOf(state.mat)+1)%4];state.key='';ctx.renderBar();};

 // Where the piece would go: on the ground, on top of what you aim at, or against its side.
 function wish(){
  const h=aimHit(16,'full');if(!h)return null;
  const d=F.worldDims({type:state.type,rot:state.rot});let x=h.point[0],y=h.point[1],z=h.point[2];
  if(!h.ground){const p=world.pieces.get(h.id),b=F.pieceBox(p),n=h.normal;
   if(n[1]>0)y=F.TYPES[p.type].slope?Math.round(h.point[1]/CELL)*CELL:b[4];
   else if(n[1]<0)y=b[1]-d[1]*CELL;
   else if(d[1]<=3){
    // A flat piece aimed at a wall goes on top of it: towards you if that holds, else away from you.
    const make=sign=>{const q=F.snap(state.type,state.rot,x+sign*n[0]*(d[0]*CELL/2+.01),b[4],z+sign*n[2]*(d[2]*CELL/2+.01));return {t:'place',type:state.type,mat:state.mat,x:q.x,y:q.y,z:q.z,rot:state.rot};};
    const near=make(1);if(F.preview(world,near,ctx.actor).ok)return near;const far=make(-1);return F.preview(world,far,ctx.actor).ok?far:near;}
   else{x+=n[0]*(d[0]*CELL/2+.01);z+=n[2]*(d[2]*CELL/2+.01);y=b[1];
    // A ladder goes flush against the face you aim at; the grid alone would leave it a cell off one side of a wall.
    if(F.TYPES[state.type].climb){const s=F.snap(state.type,state.rot,x,y,z),f=h.point;
     if(n[0])s.x=Math.round((n[0]>0?f[0]:f[0]-d[0]*CELL)/CELL);if(n[2])s.z=Math.round((n[2]>0?f[2]:f[2]-d[2]*CELL)/CELL);
     return {t:'place',type:state.type,mat:state.mat,x:s.x,y:s.y,z:s.z,rot:state.rot};}}}
  const s=F.snap(state.type,state.rot,x,y,z);return {t:'place',type:state.type,mat:state.mat,x:s.x,y:s.y,z:s.z,rot:state.rot};
 }
 // The pieces of a run from the anchor to the piece aimed at, along whichever way the sweep mostly goes.
 function runOf(a,b){
  const d=F.worldDims(a),dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,out=[a];
  const axis=Math.abs(dx)>=Math.abs(dz)?(Math.abs(dx)>=Math.abs(dy)*1?'x':'y'):(Math.abs(dz)>=Math.abs(dy)?'z':'y'),size=axis==='x'?d[0]:axis==='z'?d[2]:d[1],delta=axis==='x'?dx:axis==='z'?dz:dy;
  if(size<3)return out;
  const n=Math.min(11,Math.floor(Math.abs(delta)/size+.5));
  for(let i=1;i<=n;i++)out.push({...a,[axis]:a[axis]+Math.sign(delta)*size*i});
  return out;
 }
 function refresh(){
  const op=wish();state.op=op;
  if(!op){render.ghost(null);state.key='';return;}
  const key=[op.type,op.mat,op.x,op.y,op.z,op.rot,world.rev,world.pieces.size].join(',');
  if(key!==state.key){state.key=key;state.check=F.preview(world,op,ctx.actor);}
  render.ghost(op,state.check.level);
 }
 const turn=()=>{state.rot=(state.rot+1)&3;state.key='';};
 function placeRun(filled){
  const list=state.anchor&&state.op?runOf(state.anchor,state.op):state.op?[state.op]:[];state.anchor=null;let placed=0,last=null;
  for(const op of list){last=send({...op,filled});if(last&&!last.ok)break;placed++;}
  if(!placed)report(last);else if(list.length>1)status(placed+' placed');
  state.key='';
 }
 ctx.addTool({id:'build',label:'Build',hint:'Build: click places an outline (hold and sweep for a run), right click places it filled.\nR or wheel turns it · Q changes material',
  options:()=>typeOptions().concat(matOptions()),
  enter(){state.key='';},leave(){render.ghost(null);state.anchor=null;},
  press(){refresh();state.anchor=state.op;},release(){placeRun(false);},alt(){refresh();state.anchor=null;placeRun(true);},
  turn,wheel:turn,key(code){if(code==='KeyQ')nextMat();},
  update(dt,on){if(!on)return;refresh();if(state.anchor&&state.op){const n=runOf(state.anchor,state.op).length;if(n>1)status('Run of '+n);}}});

 // Tools that work on the piece you aim at.
 let cool=0;ctx.onTick(dt=>{cool-=dt;});
 const aimed=(mode='full',range=7)=>{const r=aimRay(),h=F.raycast(world,r.o,r.d,range,mode);return h&&{...h,piece:world.pieces.get(h.id)};};
 const cellBox=(p,i)=>{const c=F.cellCentre(p,i);return [c[0]-.25,c[1]-.25,c[2]-.25,c[0]+.25,c[1]+.25,c[2]+.25];};
 function pieceTool(def){
  ctx.addTool({...def,leave(){render.mark(null);},
   update(dt,on){if(!on)return;const h=aimed(def.mode||'full');render.mark(h?(def.cell?cellBox(h.piece,h.cell):F.pieceBox(h.piece)):null,def.color);},
   hold:def.every?()=>{if(cool>0)return;cool=def.every;const h=aimed(def.mode||'full');if(h)def.act(h,true);}:undefined,
   press:def.every?undefined:()=>{const h=aimed(def.mode||'full');if(h)report(def.act(h));else status('Aim at a piece');}});
 }
 let told=0,sure=null,sureUntil=0;
 ctx.onTick(()=>{if(sure&&ctx.clock>sureUntil){sure=null;ctx.renderBar();}});
 pieceTool({id:'hammer',label:'Hammer',hint:'Hammer: hold on an outline or a broken piece to fill its cells.',every:.09,color:0x7dff9a,
  act(h){const e=send({t:'fillNear',id:h.id,n:2,p:h.point});if(e&&!e.ok&&ctx.clock-told>1.5){told=ctx.clock;report(e);}return e;}});
 pieceTool({id:'chisel',label:'Chisel',hint:'Chisel: hold to cut away the cell you aim at.',every:.14,mode:'present',cell:true,color:0xffd75e,
  act(h){return send({t:'carve',id:h.id,cells:[h.cell]});}});
 pieceTool({id:'repair',label:'Repair',hint:'Repair: hold on a damaged piece to mend cracks and refill holes.',every:.15,color:0x8fd3ff,
  act(h){const e=send({t:'repair',id:h.id,n:3,p:h.point});if(e&&!e.ok&&ctx.clock-told>1.5){told=ctx.clock;report(e);}return e;}});
 pieceTool({id:'upgrade',label:'Upgrade',hint:'Upgrade: click a piece to rebuild it in the chosen material · Q changes material',color:0xd9a8ff,options:matOptions,key(code){if(code==='KeyQ')nextMat();},
  act(h){return send({t:'upgrade',id:h.id,mat:state.mat});}});
 pieceTool({id:'demolish',label:'Demolish',hint:'Demolish: click a piece to take it down. What it carried falls.',color:0xff6a5e,
  // Clearing only changes this page's copy, so it is offered only when playing alone; and it asks for a second tap,
  // because on a phone the button sits where a finger lands.
  options:()=>{const net=ctx.lab.net;if(net&&net.state!=='local')return [];
   const ask=(id,label,fn)=>({label:sure===id&&ctx.clock<sureUntil?'Sure? Tap again':label,on:sure===id&&ctx.clock<sureUntil,pick(){if(sure===id&&ctx.clock<sureUntil){sure=null;fn();}else{sure=id;sureUntil=ctx.clock+3;}}});
   return [ask('clear','Clear everything',()=>{ctx.resetWorld(false);status('Cleared');}),ask('demo','Rebuild the demo',()=>{ctx.resetWorld(true);status('Demo rebuilt');})];},
  act(h){return send({t:'remove',id:h.id});}});

 // Ladders: push into one (W) and you climb it; hold S or C on one and you climb down instead of dropping.
 ctx.onTick(()=>{
  const up=ctx.held.has('w'),down=!up&&(ctx.held.has('s')||ctx.held.has('c'));if(!up&&!down)return;const pos=ctx.pos,feet=pos.y-1.75;
  for(const p of world.pieces.values()){if(p.type!=='ladder'||!F.popcount(p.mask))continue;const b=F.pieceBox(p);
   if(pos.x<b[0]-.45||pos.x>b[3]+.45||pos.z<b[2]-.45||pos.z>b[5]+.45||feet<b[1]-.2||feet>b[4]+.05)continue;
   const m=ctx.motion.inspect();if(down&&m.height<=.02)return;ctx.motion.set(down?Math.max(0,m.height-2.2/60):m.height+2.6/60,0);return;}
 });
 ctx.lab.build={state,wish,refresh};
});
