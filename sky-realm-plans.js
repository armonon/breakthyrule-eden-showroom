'use strict';
// The Sky Realm's plans (Free World): where the floating islands are and what gets built on them.
// Pure: no THREE, no DOM, no clock, no Math.random (integer hashing), so node can test every plan against
// fort-rules.js (tools/world/sky-realm.test.mjs). sky-realm.js is the part that draws and plays.
//
//   SkyPlans.layout(seed, {x, z, rivals}) -> islands: [{id, home, lord, title, style, x, z, y, R, a, b, colour}]
//   SkyPlans.inside(island, x, z)   SkyPlans.edge(island, angle) -> radius   SkyPlans.strips(island) -> surfaces
//   SkyPlans.plan(kind, mat) -> [{type, mat, x, y, z, rot}] in cells from the plan's corner (1 cell = 0.5 m)
//   SkyPlans.turn(ops, quarter) the same plan turned;  SkyPlans.cost(ops);  SkyPlans.PRICES, .CATALOGUE, .THINGS
(function(root){
 const hash=(a,b=0,c=0)=>{let h=(a|0)^0x9e3779b9;h=Math.imul(h^(b|0),0x85ebca6b);h^=h>>>13;h=Math.imul(h^(c|0),0xc2b2ae35);h^=h>>>16;return h>>>0;};
 const rnd=(a,b,c)=>hash(a,b,c)/4294967296;
 // The lords are Thy Valley's people (valley-sim.js NAMES) with a trade's bent to what they build.
 const LORDS=[['Juno','the mason','citadel','#b8a27a'],['Noor','the preacher','abbey','#c9b458'],['Bram','the smith','spire','#8fa3b8'],['Vesna','the builder','ziggurat','#b87a5c'],['Odo','the farmer','village','#7fae6a'],['Cass','the guard','bastion','#a86a8f']];

 /* --------------------------------------------------------------- islands */
 function layout(seed,{x=0,z=0,y=0,rivals=5,reach=150}={}){const base=Math.min(40,Math.max(0,Math.round(y)));
  const out=[{id:0,home:true,lord:'You',title:'your island',style:'home',x:Math.round(x/3)*3,z:Math.round(z/3)*3,y:base+56,R:40,a:rnd(seed,1,1)*6.28,b:rnd(seed,1,2)*6.28,colour:'#e8d9a8'}];
  for(let k=0;k<Math.min(rivals,LORDS.length);k++){const t=(k*60+30)*Math.PI/180,L=LORDS[(k+hash(seed,7)%LORDS.length)%LORDS.length];
   out.push({id:k+1,home:false,lord:L[0],title:L[1],style:L[2],colour:L[3],x:Math.round((x+Math.sin(t)*reach)/3)*3,z:Math.round((z+Math.cos(t)*reach)/3)*3,y:base+46+(hash(seed,k,3)%5)*4,R:40,a:rnd(seed,k,4)*6.28,b:rnd(seed,k,5)*6.28});}
  return out;
 }
 // The rim wanders a little, never under 0.88 R: a siege's attackers arrive 27 to 33 m from the banner and must find ground.
 const edge=(I,t)=>I.R*(.94+.04*Math.sin(3*t+I.a)+.02*Math.sin(7*t+I.b));
 function inside(I,x,z,grow=0){const dx=x-I.x,dz=z-I.z,d2=dx*dx+dz*dz,far=I.R+grow;if(d2>far*far)return false;const lo=I.R*.88+grow;if(d2<lo*lo)return true;return Math.sqrt(d2)<edge(I,Math.atan2(dx,dz))+grow;}
 // Walkable boxes for the game's movement: two-metre strips across the island, open underneath.
 function strips(I){const out=[];for(let z=-I.R;z<I.R;z+=2){let lo=null,hi=null;for(let x=-I.R;x<=I.R;x+=.5)if(inside(I,I.x+x,I.z+z+1)){if(lo===null)lo=x;hi=x;}
   if(lo!==null)out.push({minX:I.x+lo,maxX:I.x+hi+.5,minZ:I.z+z,maxZ:I.z+z+2,top:I.y,bottom:I.y-3,id:'isle-'+I.id});}return out;}

 /* ----------------------------------------------------------------- plans */
 // Everything is laid on a 3 m grid: a bay is 6 cells, a storey 7 (a wall of 6 and the floor on it).
 function kit(mat){
  const ops=[],put=(type,x,y,z,rot=0,m=mat)=>{ops.push({type,mat:m,x,y,z,rot});};
  const K={ops,put,
   // the four walls of bays i0..i1 by k0..k1 on storey l; gate: 's' | 'n' | 'e' | 'w' puts a gate in the middle of that side
   ring(i0,k0,i1,k1,l,{gate=null,m=mat}={}){const y=l*7,mi=(i0+i1)>>1,mk=(k0+k1)>>1;
    for(let i=i0;i<=i1;i++){put(gate==='n'&&i===mi?'gate':'wall',i*6,y,k0*6,0,m);put(gate==='s'&&i===mi?'gate':'wall',i*6,y,k1*6+5,0,m);}
    for(let k=k0;k<=k1;k++){put(gate==='w'&&k===mk?'gate':'wall',i0*6,y,k*6,1,m);put(gate==='e'&&k===mk?'gate':'wall',i1*6+5,y,k*6,1,m);}},
   deck(i0,k0,i1,k1,l,m=mat){for(let i=i0;i<=i1;i++)for(let k=k0;k<=k1;k++)put('floor',i*6,l*7+6,k*6,0,m);},
   // a low wall of beams round a roof
   parapet(i0,k0,i1,k1,l,m=mat){const y=l*7;for(let i=i0;i<=i1;i++){put('beam',i*6,y,k0*6,0,m);put('beam',i*6,y,k1*6+5,0,m);}for(let k=k0;k<=k1;k++){put('beam',i0*6,y,k*6,1,m);put('beam',i1*6+5,y,k*6,1,m);}},
   // a roof of two pitches meeting over the middle of bays i and i+1
   gable(i,k0,k1,l,m=mat){for(let k=k0;k<=k1;k++){put('roof',i*6,l*7+6,k*6,0,m);put('roof',(i+1)*6,l*7+6,k*6,2,m);}},
   tower(i,k,storeys,{gate=null,m=mat}={}){for(let l=0;l<storeys;l++){K.ring(i,k,i,k,l,{gate:l?null:gate,m});K.deck(i,k,i,k,l,m);}K.parapet(i,k,i,k,storeys,m);}};
  return K;
 }
 const PLANS={
  hut(m){const K=kit(m);K.ring(0,0,0,0,0,{gate:'s'});K.put('roof',0,6,0,0,'thatch');return K.ops;},
  cottage(m){const K=kit(m);K.ring(0,0,1,0,0,{gate:'s'});K.gable(0,0,0,0,m==='wood'?'thatch':m);return K.ops;},
  tower(m){const K=kit(m);K.tower(0,0,3,{gate:'s'});return K.ops;},
  wall(m){const K=kit(m);for(let i=0;i<5;i++)K.put(i===2?'gate':'wall',i*6,0,0,0);return K.ops;},
  hall(m){const K=kit(m);K.ring(0,0,1,2,0,{gate:'s'});K.gable(0,0,2,0,m==='wood'?'thatch':m);return K.ops;},
  keep(m){const K=kit(m);K.ring(0,0,1,1,0,{gate:'s'});K.deck(0,0,1,1,0);K.ring(0,0,1,1,1);K.deck(0,0,1,1,1);K.parapet(0,0,1,1,2);K.ring(0,0,0,0,2);K.deck(0,0,0,0,2);return K.ops.filter((o,i,a)=>a.findIndex(p=>p.type===o.type&&p.x===o.x&&p.y===o.y&&p.z===o.z&&p.rot===o.rot)===i);},
  castle(m){const K=kit(m);
   for(const [i,k] of [[0,0],[4,0],[0,4],[4,4]])K.tower(i,k,2);
   for(let i=1;i<=3;i++){K.put('wall',i*6,0,0,0);K.put(i===2?'gate':'wall',i*6,0,29,0);K.put('wall',0,0,i*6,1);K.put('wall',29,0,i*6,1);}
   K.tower(2,2,3,{gate:'s'});return K.ops;},
  // what only the lords raise
  abbey(m){const K=kit(m);K.ring(0,0,1,3,0,{gate:'s'});K.gable(0,0,3,0);K.tower(2,0,4,{gate:'s'});K.ring(3,2,3,2,0,{gate:'w'});K.put('roof',18,6,12,2,'thatch');return K.ops;},
  spire(m){const K=kit(m);K.ring(0,0,2,2,0,{gate:'s'});K.deck(0,0,2,2,0);K.parapet(0,0,2,2,1);for(let l=1;l<5;l++){K.ring(1,1,1,1,l);K.deck(1,1,1,1,l);}K.parapet(1,1,1,1,5);return K.ops;},
  ziggurat(m){const K=kit(m);K.ring(0,0,4,4,0,{gate:'s'});K.deck(0,0,4,4,0);K.ring(1,1,3,3,1,{gate:'s'});K.deck(1,1,3,3,1);K.ring(2,2,2,2,2,{gate:'s'});K.deck(2,2,2,2,2);return K.ops;},
  bastion(m){const K=kit(m);for(const [i,k] of [[0,0],[3,0],[0,3],[3,3]])K.tower(i,k,3);
   for(let i=1;i<=2;i++){K.put('wall',i*6,0,0,0);K.put('wall',i*6,0,23,0);K.put('wall',0,0,i*6,1);K.put('wall',23,0,i*6,1);K.put('floor',i*6,6,0,0);K.put('floor',i*6,6,18,0);}
   K.ring(1,1,2,2,0,{gate:'s'});K.deck(1,1,2,2,0);K.parapet(1,1,2,2,1);return K.ops;}};
 function plan(kind,mat='stone'){const make=PLANS[kind];return make?make(mat):[];}
 const SIZE={foundation:[6,6],wall:[6,1],floor:[6,6],pillar:[1,1],beam:[6,1],stairs:[6,3],ramp:[6,3],roof:[6,6],gate:[6,1],door:[2,1],ladder:[2,1],banner:[1,1]};
 // A quarter turn clockwise seen from above (x east, z south), the way fort-rules.js turns a piece.
 function turn(ops,quarter=1){let out=ops;for(let q=0;q<(quarter&3);q++)out=out.map(o=>{const s=SIZE[o.type],d=o.rot&1?s[0]:s[1];return {...o,x:-(o.z+d),z:o.x,rot:(o.rot+1)&3};});
  if(!out.length)return out;const mx=Math.min(...out.map(o=>o.x)),mz=Math.min(...out.map(o=>o.z));return out.map(o=>({...o,x:o.x-mx,z:o.z-mz}));}
 const extent=ops=>{let x=0,z=0;for(const o of ops){const s=SIZE[o.type];x=Math.max(x,o.x+(o.rot&1?s[1]:s[0]));z=Math.max(z,o.z+(o.rot&1?s[0]:s[1]));}return [x,z];};

 /* ----------------------------------------------------------------- money */
 const PRICES={thatch:2,wood:5,stone:12,metal:26},WEIGHT={foundation:2,wall:1,floor:1,pillar:.4,beam:.4,stairs:1.5,ramp:1,roof:1,gate:1.6,door:.6,ladder:.4,banner:0};
 const priceOf=o=>Math.ceil((PRICES[o.mat]||5)*(WEIGHT[o.type]??1));
 const cost=ops=>Math.ceil(ops.reduce((s,o)=>s+priceOf(o),0)*.8);   // a whole building comes a fifth cheaper than its pieces
 const CATALOGUE=[['hut','Hut','wood','A room with a thatch roof'],['cottage','Cottage','wood','Two bays under a gable'],['wall','Curtain wall','stone','Fifteen metres with a gate'],['tower','Watchtower','stone','Three storeys and a parapet'],
  ['hall','Great hall','wood','A long hall under one roof'],['keep','Keep','stone','Two storeys and a turret'],['castle','Castle','stone','Four towers, a curtain wall and a keep']];
 // Traps and altars: bought, set down on your own island, and worked by sky-realm.js.
 const THINGS={
  spikes:{name:'Spike trap',kind:'trap',price:120,r:1.3,text:'Raiders who step on it bleed. Wears out after 40 hits.'},
  brazier:{name:'Fire brazier',kind:'trap',price:260,r:3.2,text:'Burns every raider within three metres.'},
  gust:{name:'Gust plate',kind:'trap',price:340,r:1.5,text:'Throws whoever steps on it off the island. Four seconds to wind up again.'},
  gold:{name:'Altar of Gold',kind:'altar',price:400,r:0,text:'Two more crowns every five seconds. Four at the most.',max:4},
  storm:{name:'Altar of Storm',kind:'altar',price:650,r:0,text:'In a siege, lightning finds a raider every five seconds.',max:2},
  mending:{name:'Altar of Mending',kind:'altar',price:500,r:0,text:'Your banner mends itself while it is under attack.',max:1}};
 // What each lord raises, in order, and where on the island (in bays from its middle).
 const WORKS={citadel:[['castle','stone',-2,-2],['hut','wood',-6,3],['hut','wood',4,-6]],abbey:[['abbey','stone',-2,-2],['cottage','wood',-6,2],['hut','wood',3,4]],spire:[['spire','metal',-1,-1],['wall','stone',-2,4],['hut','wood',-5,-4]],
  ziggurat:[['ziggurat','stone',-2,-2],['hut','wood',-6,4]],village:[['hall','wood',-1,-2],['cottage','wood',-5,-3],['hut','wood',3,-4],['hut','wood',-4,3],['tower','stone',3,2],['cottage','wood',0,4]],bastion:[['bastion','stone',-2,-2],['hut','wood',-6,-5],['cottage','wood',3,4]]};
 // The whole list of pieces a lord will place, in order, in cells from the island's middle.
 function works(style){const out=[];for(const [kind,mat,i,k] of WORKS[style]||[])for(const o of plan(kind,mat))out.push({...o,x:o.x+i*6,z:o.z+k*6,of:kind});return out;}

 const api={hash,rnd,LORDS,layout,edge,inside,strips,plan,turn,extent,cost,priceOf,PRICES,CATALOGUE,THINGS,WORKS,works,PLANS};
 root.SkyPlans=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
