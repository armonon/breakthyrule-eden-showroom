'use strict';
// Why anybody raids twice (valley.html): renown, standing, the road of strongholds, spoils, the War Table, deeds and the songs.
// Pure rules, shared by the browser, the game server and its worker, so that all three add up the same. Nothing here keeps
// anything: the server holds every player's record (server/valley-raids.mjs); the browser only shows it.
//
//   ValleyRenown.rankOf(renown)                 0..6, an index into RANKS
//   ValleyRenown.standing(record)               what a player is told about themselves
//   ValleyRenown.cost(line, level)              spoils to go up TO that level (null if there is no such level)
//   ValleyRenown.canBuy(standing, line)         null, or why not: 'line' | 'max' | 'rank' | 'spoils'
//   ValleyRenown.gain({kind,stars,ruin,mine,theirs,back,rung,best})   what a verified raid pays the attacker
//   ValleyRenown.defend(gained, stars, sent, size)                    what it does to the defender
//   ValleyRenown.earn(record)                   marks newly done deeds, pays them, returns their ids
//   ValleyRenown.tune({attack:{line:level}, defence:{line:level}})     levels as the numbers a raid uses (valley-raid.js)
//   ValleyRenown.fortify(sim, rung)             makes a grown village into that stronghold of the road
(function(root){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),HOUR=3600e3;
 const RANKS=[[0,'Unsung'],[40,'Spoken of'],[100,'Named'],[200,'Sung'],[350,'Feared'],[550,'Storied'],[800,'Undying']].map(([at,name],i)=>({i,at,name}));
 const rankOf=r=>RANKS.reduce((n,q)=>r>=q.at?q.i:n,0);
 // ------------------------------------------------------------------ what a raid pays
 const PAY={renown:[-8,8,16,26],tilt:200,least:.5,most:1.6,lose:.6,held:6,heldSpoils:4,back:1.5,backHours:24,star:4,starRung:2,perStar:6,perRuin:10,rung:8,perRung:4,again:2,wait:20*60e3};
 function gain({kind,stars=0,ruin=0,mine=0,theirs=0,back=false,rung=0,best=0}){
  if(kind==='road'){const n=Math.max(0,stars-best);return {renown:n*(PAY.star+PAY.starRung*rung),spoils:n*(PAY.rung+PAY.perRung*rung)+(stars-n)*PAY.again,newStars:n,back:false};}
  // a village that grew by itself and is not on the road: nobody to beat, so nobody sings of it
  if(kind!=='player')return {renown:0,spoils:stars*PAY.again,newStars:0,back:false};
  // the stronger they are, the more there is to win and the less there is to lose: a loss is divided by the tilt, not multiplied
  const b=back&&stars>0?PAY.back:1,base=PAY.renown[stars],tilt=clamp(1+(theirs-mine)/PAY.tilt,PAY.least,PAY.most);return {renown:Math.round(base<0?base/tilt:base*tilt*b),spoils:Math.round((PAY.perStar*stars+Math.floor(ruin/PAY.perRuin))*b),newStars:0,back:b>1};}
 // a village has thrown an attack back only if the attacker really came: at least half of their people sent in
 function defend(gained,stars,sent,size){if(stars>0)return {renown:-Math.round(Math.max(0,gained)*PAY.lose),spoils:0,held:false};const came=sent*2>=size&&size>0;return {renown:came?PAY.held:0,spoils:came?PAY.heldSpoils:0,held:came};}

 // ------------------------------------------------------------------ the War Table
 const LINES=[['taker','Carriers','Hardier carriers who bring home one more each.','attack',5],['breaker','Hammers','Hardier hammers that hit walls and houses harder.','attack',5],['slinger','Slingers','Hardier slingers with a surer aim from further off.','attack',5],['bomber','Powder','Wider, fiercer blasts.','attack',5],['muster','Muster','One more goes out with you.','attack',3],
  ['watch','Watch','Stones from the towers hit harder and reach further.','defence',5],['stake','Stakes','Walls and gates take more breaking.','defence',5],['pit','Pits','Traps hold longer and bite deeper.','defence',5],['heart','Heart','Your defenders are bolder and hit harder.','defence',5]].map(([id,name,text,side,max])=>({id,name,text,side,max}));
 const byId=Object.fromEntries(LINES.map(l=>[l.id,l]));
 const cost=(line,level)=>Object.hasOwn(byId,line)&&Number.isInteger(level)&&level>=1&&level<=byId[line].max?15*level*(level+1)/2:null;
 const clean=w=>Object.fromEntries(LINES.map(l=>[l.id,clamp(Math.floor(Number(w?.[l.id])||0),0,l.max)]));
 function canBuy(standing,line){if(typeof line!=='string'||!Object.hasOwn(byId,line))return 'line';const n=(standing.war?.[line]||0)+1;if(n>byId[line].max)return 'max';if(n>2&&rankOf(standing.peak||0)<n-1)return 'rank';if((standing.spoils||0)<cost(line,n))return 'spoils';return null;}
 const split=w=>{const c=clean(w),of=side=>Object.fromEntries(LINES.filter(l=>l.side===side).map(l=>[l.id,c[l.id]]));return {attack:of('attack'),defence:of('defence')};};
 function tune(war){const a=clean(war?.attack),d=clean(war?.defence),kind=(o={})=>({hp:1,smash:1,aim:1,reach:0,load:0,...o});
  return {kind:{taker:kind({hp:1+.08*a.taker,load:a.taker}),breaker:kind({hp:1+.08*a.breaker,smash:1+.1*a.breaker}),slinger:kind({hp:1+.08*a.slinger,aim:1+.08*a.slinger,reach:.6*a.slinger}),bomber:kind()},blast:1+.1*a.bomber,
   tower:1+.08*d.watch,range:d.watch,wall:1+.1*d.stake,hold:.5*d.pit,bite:1+.2*d.pit,heart:1+.05*d.heart,nerve:.03*d.heart,
   // carriers who bring more home would fill the bags and end the raid for everybody; an army that has learned to carry stays to fight
   stay:a.taker>0||a.muster>0};}

 // ------------------------------------------------------------------ deeds: each once
 const total=r=>Object.values(r.road||{}).reduce((s,n)=>s+n,0),t=(r,k)=>r.tally?.[k]||0;
 const DEEDS=[
  ['spark','First Spark','Earn your first star.',10,r=>t(r,'stars')>=1],
  ['sweep','Clean Sweep','Earn three stars in one raid.',20,r=>t(r,'three')>=1],
  ['unmarked','Not a Scratch','Earn three stars without one of yours knocked down.',40,r=>t(r,'clean')>=1],
  ['rubble1','Loose Stones','Bring down 25 buildings.',20,r=>t(r,'razed')>=25],
  ['rubble2','Dust on the Road','Bring down 100 buildings.',50,r=>t(r,'razed')>=100],
  ['rubble3','Nothing Standing','Bring down 400 buildings.',120,r=>t(r,'razed')>=400],
  ['haul','Full Barns','Carry home 500 in all.',60,r=>t(r,'loot')>=500],
  ['door1','The Door Held','Throw back an attack.',15,r=>t(r,'held')>=1],
  ['door2','Hard to Rob','Throw back five attacks.',40,r=>t(r,'held')>=5],
  ['door3','Nobody Gets In','Throw back twenty attacks.',100,r=>t(r,'held')>=20],
  ['mile1','Past the First Bend','Win a star at the third stronghold.',20,r=>r.road?.[3]>=1],
  ['mile2','Halfway Walker','Win a star at the sixth stronghold.',40,r=>r.road?.[6]>=1],
  ['mile3','Long Way Out','Win a star at the ninth stronghold.',70,r=>r.road?.[9]>=1],
  ['mile4','Road’s End','Win a star at the last stronghold.',120,r=>r.road?.[12]>=1],
  ['whole','Every Stone Turned','Three stars on all twelve strongholds.',200,r=>total(r)>=36],
  ['named','A Name Abroad','Come to be Named.',40,r=>rankOf(r.peak||0)>=2],
  ['feared','Doors Barred at Dusk','Come to be Feared.',100,r=>rankOf(r.peak||0)>=4],
  ['undying','Sung for Good','Come to be Undying.',250,r=>rankOf(r.peak||0)>=6]].map(([id,name,text,spoils,done])=>({id,name,text,spoils,done}));
 function earn(r){const got=[];r.deeds??=[];for(const d of DEEDS)if(!r.deeds.includes(d.id)&&d.done(r)){r.deeds.push(d.id);r.spoils=(r.spoils||0)+d.spoils;got.push(d.id);}return got;}
 function standing(r){const renown=r.renown||0,rank=rankOf(renown);return {renown,rank,rankName:RANKS[rank].name,next:RANKS[rank+1]?.at??null,peak:r.peak||0,spoils:r.spoils||0,war:clean(r.war),road:{...r.road},deeds:[...(r.deeds||[])],tally:{raids:0,stars:0,three:0,clean:0,razed:0,loot:0,held:0,...r.tally}};}

 // ------------------------------------------------------------------ the road: twelve strongholds that belong to nobody
 // people: how many live there; houses: how many buildings besides the defences; walls: share of the ring raised, at step wall; towers/traps: how many, at step; armory: its
 // step; full: how full the stores are; war: the War Table levels its defenders have. VERSION grows them again if changed.
 const VERSION=1;
 const ROAD=[
  //  name              seed days people houses walls wall towers tower traps armory full  watch stake pit heart
  ['Low Fold',          101,  6,   5,     4,    0,   1,  0,     1,    0,    0,     .5,   0,0,0,0],
  ['Goose Landing',     102,  8,   6,     5,    0,   1,  0,     1,    0,    0,     .5,   0,0,0,0],
  ['Crooked Acre',      103, 10,   7,     7,    .2,  1,  1,     1,    0,    0,     .55,  0,0,0,0],
  ['Sallow Crossing',   104, 12,   8,     8,    .35, 1,  1,     1,    1,    0,     .55,  0,0,0,0],
  ['Kettle Rise',       105, 15,   9,    10,    .5,  1,  2,     1,    2,    0,     .6,   0,0,0,0],
  ['Drumstone',         106, 17,  10,    11,    .6,  1,  2,     1,    2,    1,     .6,   0,0,0,0],
  ['Cold Chimneys',     107, 20,  11,    12,    .75, 1,  2,     2,    3,    1,     .65,  0,0,0,0],
  ['The Narrows',       108, 22,  12,    14,    1,   1,  3,     2,    3,    1,     .65,  0,1,0,0],
  ['Hawthorn Bank',     109, 25,  13,    15,    1,   2,  3,     2,    4,    1,     .7,   1,1,0,0],
  ['Greywater Keep',    110, 28,  14,    16,    1,   2,  4,     2,    4,    2,     .7,   1,1,1,0],
  ['High Lantern',      111, 31,  15,    18,    1,   2,  4,     2,    5,    2,     .75,  1,2,1,1],
  ['The Last Door',     112, 34,  16,    20,    1,   3,  5,     2,    6,    2,     .8,   2,2,2,1]
 ].map(([name,seed,days,people,houses,walls,wall,towers,tower,traps,armory,full,watch,stake,pit,heart],i)=>({rung:i+1,name,seed,days,people,houses,walls,wall,towers,tower,traps,armory,full,war:{watch,stake,pit,heart}}));
 // the grown village is stripped of whatever defences it built by itself and given exactly its stronghold's, finished
 function fortify(sim,rung){const q=ROAD[rung-1],S=sim.state,W=sim.works,L=root.ValleyLand;if(!q)throw Error('no such rung');
  const you=S.followers.filter(f=>f.god==='you');S.followers=you.slice(0,q.people);
  S.buildings=S.buildings.filter(b=>!b.ends&&!['tower','trap','armory'].includes(b.kind));S.ring=null;
  for(const b of [...S.buildings,...S.farms]){b.done=true;b.hp=100;b.work=9999;delete b.up;}
  // no holy houses (nobody can bring those down, so they would only spoil the count) and no more other buildings than the rung has,
  // the stores kept first
  {const rest=S.buildings.filter(b=>!['temple','shrine','bridge'].includes(b.kind)),keep=new Set([...rest.filter(b=>b.kind==='store'),...rest.filter(b=>b.kind!=='store')].slice(0,q.houses));S.buildings=S.buildings.filter(b=>keep.has(b));}
  const put=(kind,tier,dist,angle)=>{// the nearest ground that takes it, from the wished spot outward
   for(let r=0;r<=16;r+=2)for(let i=0;i<14;i++){const x=L.HEARTH.x+Math.sin(angle)*dist+Math.sin(i*.4488)*r,z=L.HEARTH.z+Math.cos(angle)*dist+Math.cos(i*.4488)*r;if(!W.fits(kind,x,z))continue;S.buildings.push({id:S.nextId++,kind,tier,x:Math.round(x*4)/4,z:Math.round(z*4)/4,yaw:0,work:9999,done:true,hp:100,woodIn:0,stoneIn:0});return true;}return false;};
  if(q.armory)for(const [d,a] of [[12,2.4],[14,.8],[16,4],[20,5.5],[24,1.6],[9,3.2]])if(put('armory',q.armory,d,a))break;for(let i=0;i<q.towers;i++)put('tower',q.tower,17,i*6.2832/q.towers+.4);for(let i=0;i<q.traps;i++)put('trap',q.tower>1?2:1,26,i*6.2832/q.traps);
  if(q.walls){const R=W.walls.ring();if(R){const all=[...Array(W.walls.POSTS).keys()].filter(i=>!R.none.includes(i)),run=all.slice(0,Math.round(all.length*q.walls));W.walls.raise({run},{by:'',byId:0,why:'',votes:0,of:0,mind:'rule',day:1,bid:false});for(const b of S.buildings)if(b.ends){b.done=true;b.work=9999;b.hp=100;b.tier=q.wall;}}}
  S.food=sim.cap('food')*q.full;S.wood=sim.cap('wood')*q.full;S.stone=sim.cap('stone')*q.full;return sim;}

 root.ValleyRenown={RANKS,rankOf,PAY,gain,defend,LINES,cost,canBuy,clean,split,tune,DEEDS,earn,standing,ROAD,VERSION,fortify,HOUR};
})(typeof window!=='undefined'?window:globalThis);
