'use strict';
// How the people of Thy Valley live apart from their trade, and how their village grows up (valley.html, and the shared
// valley on the game server). Pure logic like valley-sim.js: no THREE, no DOM, no clock, no Math.random.
//
// Ways of life. Anyone grown may take one, from who they are and what happened to them, and may leave it again:
//   monk       the devout and unmarried keep vows, sit at dawn and dusk, copy what was read; with two or more, a cloister
//   magician   the curious and the merry do tricks by the fire at night; some are real (what the books taught), some are not
//   demigod    one at a time: the most renowned person alive is taken for something more; they heal, bless fields and are
//              followed, and the proud among them ask for a share of the stores
//   thief      the hungry and the jealous take from the stores at night; guards may catch them; the kind may take them in
//   charlatan  the proud and the glib sell cures and fortunes; a healer or a reader may show them up
//   wanderer   whoever has had no roof for days sleeps rough; when there are several, shacks go up at the edge (the low quarter)
// The age of the village. What they read, copy and try adds up (S.society.know); an inventor turns it into a discovery at
// the workshop, each one real and each with an effect in the game, and the discoveries make the age: camp, village, town,
// learned town, city of lamps.
//
//   const society = ValleySociety.create(W)   W is the world valley-sim.js hands over
//   society.ACTIONS / tick() / boost(k) / need(kind) / score(kind, at) / life(f) / era() / KINDS / LIVES / FINDS / ERAS
(function(root){
 const L=root.ValleyLand,clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n,dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
 const LIVES={monk:{name:'monk',few:'monks'},mage:{name:'magician',few:'magicians'},demigod:{name:'demigod',few:'demigods'},thief:{name:'thief',few:'thieves'},charlatan:{name:'charlatan',few:'charlatans'},vagrant:{name:'wanderer',few:'wanderers'}};
 // each discovery is something people really found, the way they could have found it here
 const FINDS=[
  {id:'pots',name:'Fired pots',know:12,text:'Clay left in the fire comes out hard, and the mice cannot get at grain kept in it.',does:'the stores hold a fifth more'},
  {id:'wheel',name:'The wheel',know:30,text:'A log rolled under a load turns into a wheel on an axle, and one person moves what took three.',does:'more is carried in each load'},
  {id:'letters',name:'Letters',know:52,text:'Marks scratched on bark keep a voice after the speaker has gone.',does:'what is read is copied and kept; the monks write'},
  {id:'bronze',name:'Bronze',know:78,text:'Copper with a little tin, melted together, makes a blade that keeps its edge.',does:'building goes a quarter faster'},
  {id:'mill',name:'The water wheel',know:108,text:'The river can turn a stone, so nobody has to grind the grain by hand.',does:'a mill by the river; harvests feed a fifth more'},
  {id:'lamps',name:'Oil lamps',know:142,text:'Oil pressed from seed and a twist of flax burn steady all night.',does:'the village can read and work after dark'},
  {id:'lenses',name:'Lenses',know:180,text:'A drop of clear glass makes the far near and the small large.',does:'the lookouts see further'},
  {id:'jar',name:'The jar that bites',know:222,text:'Copper and iron in a jar of vinegar give a small tingling force, the same one that lives in lightning.',does:'the first spark made by hands'},
  {id:'press',name:'The press',know:268,text:'Letters carved once, inked and pressed, make a hundred pages in a day.',does:'whatever one person reads, everybody can'},
  {id:'clock',name:'The water clock',know:340,text:'A pot with a small hole empties in the same time every day; mark the side and you have the hours.',does:'the day has hours that everybody shares'},
  {id:'compass',name:'The compass',know:430,text:'A needle rubbed on a lodestone and floated on a leaf always turns to the north.',does:'nobody gets lost in the hills'},
  {id:'pile',name:'The pile',know:540,text:'Coins of two metals stacked with cloth soaked in brine between them give a steady spark that does not run out at once.',does:'a spark that lasts'},
  {id:'steam',name:'The steam ball',know:680,text:'A closed kettle with two bent spouts spins on its own when the water boils.',does:'the first thing that moves by itself'},
  {id:'engine',name:'The beam engine',know:840,text:'Steam let into a cylinder pushes a piston, and the piston rocks a beam that lifts water out of the quarry.',does:'building goes faster again'},
  {id:'rails',name:'Rails',know:1010,text:'A cart on two wooden rails rolls with a quarter of the pull it needs on the mud.',does:'loads come in quicker'},
  {id:'icehouse',name:'The ice house',know:1190,text:'Ice cut from the pond in winter and packed in straw in a deep pit is still there at harvest.',does:'the stores keep more'},
  {id:'telescope',name:'The far-glass',know:1380,text:'Two lenses at the ends of a tube show mountains on the moon and riders on the far ridge.',does:'the lookouts see further still'},
  {id:'paper',name:'Paper',know:1580,text:'Old rags beaten to pulp in water and dried on a screen make pages far cheaper than bark.',does:'learning comes faster'},
  {id:'small',name:'Small life',know:1790,text:'A drop of pond water under a strong lens is full of tiny swimming things, and boiling kills them.',does:'the healers boil the water and sickness spreads less'},
  {id:'balloon',name:'The sky lantern',know:2010,text:'A bag of thin cloth over a fire fills with hot air and rises, and it can lift a child, then a grown one.',does:'a lookout can rise above the trees'},
  {id:'picture',name:'The picture box',know:2250,text:'Light through a pinhole onto a silvered plate leaves the picture behind, if the plate is held over warm mercury.',does:'faces and pages are kept as they were'},
  {id:'wire',name:'The talking wire',know:2510,text:'A current sent down a long wire moves a needle at the far end, and the needle can spell.',does:'news and learning travel at once'},
  {id:'glow',name:'The glowing thread',know:2790,text:'A thread of burnt cotton in a glass with the air pumped out glows when the current runs through it.',does:'the workshops run after dark'},
  {id:'dynamo',name:'The dynamo',know:3090,text:'A coil turned between the ends of a magnet makes a current, and the river can turn the coil.',does:'the mill grinds more'},
  {id:'voice',name:'Voices in the air',know:3410,text:'A spark sends a wave through the air that a coil far away catches and turns back into a voice.',does:'everybody learns what anybody learns'},
  {id:'glider',name:'The glider',know:3760,text:'A frame of cane and cloth, shaped like a gull’s wing, carries a person down from the hill.',does:'the lookouts fly'}];
 // after the last discovery the valley keeps getting better at what it knows; each step is small and a run of them is a new age
 const REFINE={store:['keeps grain drier','Sealed jars, waxed lids, a cooler cellar: the stores hold more.'],haul:['carries more in a load','Better wheels, better harness, better roads: the loads grow.'],build:['builds faster','Better tools and better plans: the walls go up quicker.'],farm:['grows more','Seed kept from the best plants and fields rested in turn: the harvest grows.'],see:['sees further','Clearer glass and higher towers: the lookouts see further.'],learn:['learns faster','Better schools and cheaper books: everybody learns faster.'],health:['falls sick less','Cleaner water and better healers: sickness spreads less.']};
 const LATER=['Age of Fine Work','Age of Long Bridges','Age of Many Books','Age of Clear Water','Age of Bright Rooms','Age of Quiet Engines','Age of Open Doors','Age of High Towers','Age of Small Wonders','Age of Gardens','Age of the Far Sky','Age of Plenty'];
 const ERAS=[{at:0,name:'Camp'},{at:2,name:'Village'},{at:4,name:'Town'},{at:6,name:'Learned town'},{at:8,name:'City of lamps'},{at:11,name:'City of engines'},{at:15,name:'City of rails'},{at:21,name:'City of wires'},{at:26,name:'City of flight'}];
 // the new buildings, in the same shape as the catalogue in valley-works.js
 const KINDS={
  cloister:{name:['Cloister'],foot:3.2,span:4.2,max:1,cost:[{wood:14,stone:14,work:90}]},
  shack:{name:['Shack'],foot:1.6,span:2.2,max:10,cost:[{wood:3,work:16}]},
  mill:{name:['Water mill'],foot:2.4,span:3.4,max:1,cost:[{wood:16,stone:10,work:80}]}};
 const TRICKS=[['makes fire leap from two stones',1],['pulls a coin out of a child’s ear',0],['makes water climb up a strip of cloth',1],['turns a needle on a leaf to point north',1],['makes an egg stand in a bowl of salt water',1],['swallows a burning twig',0],['lifts a stick by rubbing it with wool',1],['vanishes a pebble from an open hand',0],['bends a stick in a bowl of water without touching it',1],['makes a ring fly from one cup to another',0]];
 const PITCHES=['This root cures any fever. Two fish and it is yours.','I read the smoke. Your child will be great. Leave a little bread.','Rub this mud on the wound and you will not need the healer.','Give me grain and I will ask the god for you; it hears me first.','Sleep with this stone under your head and your dreams will tell you where water is.'];
 const BEG=['Anything to spare? Even the burnt end.','I built half these walls once.','Just for tonight. I will be gone in the morning.'];
 const MONK=['Sit still long enough and the river says everything twice.','I have given up the things I wanted. Most of them came back as quieter things.','Copying a page is reading it slowly enough to hear it.'];
 const GOD=['The god walks in me. Bring the sick.','I was in the river three days and came out knowing.','Kneel if you like. Stand if you like. The fields will grow either way.'];

 function create(W){
  const {S,rnd,between,pick,day,hour,now,note,emit,folk,fact,DAY}=W;
  const H=L.HEARTH,arrived=f=>!f.path||!f.path.length,face=(f,x,z)=>{f.yaw=Math.atan2(x-f.x,z-f.z);};
  S.society??={know:0,finds:[],working:null,quarter:null,last:0,taken:0};const Q=S.society;Q.refine??={};Q.refines??=0;Q.keep??={};Q.lost??=0;
  const has=(f,t)=>f.traits?.includes(t),mine=()=>W.mine(),grown=()=>mine().filter(f=>folk.adult(f)),found=id=>Q.finds.includes(id),one=k=>W.one(k);
  const life=f=>f.life&&LIVES[f.life]?f.life:'',all=k=>mine().filter(f=>f.life===k);
  const era=()=>{let e=0;for(let i=0;i<ERAS.length;i++)if(Q.finds.length>=ERAS[i].at)e=i;return e;};
  // past the last named age, every five refinements is an age of its own; the list goes round again with a count
  const later=()=>Q.finds.length>=FINDS.length&&Q.refines>=5?Math.floor(Q.refines/5)-1:-1;
  const ordinal=n=>['','','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'][n]||n+'th';
  function eraName(){const l=later();if(l<0)return ERAS[era()].name;const r=Math.floor(l/LATER.length)+1,name=LATER[l%LATER.length];return r>1?`${name}, the ${ordinal(r)}`:name;}
  function base(k){switch(k){case 'store':return (found('pots')?1.2:1)*(found('icehouse')?1.15:1);case 'haul':return (found('wheel')?1.35:1)*(found('rails')?1.2:1);case 'build':return (found('bronze')?1.25:1)*(found('engine')?1.15:1)*(found('glow')?1.1:1);case 'farm':return found('mill')&&one('mill')?1.2*(found('dynamo')?1.1:1):1;case 'see':return (found('lenses')?1.4:1)*(found('telescope')?1.2:1)*(found('balloon')?1.15:1)*(found('glider')?1.1:1);
   case 'learn':return (found('paper')?1.15:1)*(found('picture')?1.1:1)*(found('wire')?1.15:1)*(found('voice')?1.2:1);case 'health':return found('small')?1.5:1;}return 1;}
  // each refinement adds 3%, up to twenty of them in one thing
  function boost(k){return base(k)*(1+.03*Math.min(20,Q.refine[k]||0));}
  // what the council thinks of the new buildings (valley-works.js asks)
  function need(kind){const n=mine().length,c=S.buildings.filter(b=>b.kind===kind).length;
   if(kind==='cloister')return all('monk').length>=2&&one('shrine')&&!c?.9:0;
   if(kind==='mill'){if(!found('mill')||n<8||c)return 0;// only when there is a place for it on the bank, or the council would wait for nothing
    if(Q.bankAt!==day()){Q.bankAt=day();Q.bankOk=!!(W.works&&bank(W.works.fits));}return Q.bankOk?1.45:0;}
   return 0;}// shacks are not the council's business: the poor put them up themselves
  function score(kind,{x,z,d,river,near}){if(kind==='cloister'){const s=one('shrine');return (s?clamp(1-dist(x,z,s.x,s.z)/30):0)*1.1+clamp(1-Math.abs(d-26)/20)*.6-near(18)*.6;}if(kind==='mill')return 8-Math.min(river,40)*.6+near(50)*.2;if(kind==='shack'){const q=Q.quarter;return q?clamp(1-dist(x,z,q[0],q[1])/12)*2:0;}return 0;}
  // the mill stands on the near bank, close enough for its wheel to dip
  let fitsNow=null;const bankOk=(x,z)=>ok(x,z);
  function ok(x,z){const r=KINDS.mill.span;if(fitsNow?.('mill',x,z))return true;if(Math.hypot(x,z)>60||dist(x,z,L.TEMPLE.x,L.TEMPLE.z)<16||dist(x,z,L.QUIET.x,L.QUIET.z)<24||S.buildings.some(b=>dist(b.x,b.z,x,z)<(b.ends?3.5:5.6))||S.farms.some(b=>dist(b.x,b.z,x,z)<5.6)||S.ring&&W.works?.walls?.upTo&&W.works.walls.upTo(x,z)<r+2.5||dist(x,z,root.ValleyWalls.BRIDGE.x0,root.ValleyWalls.BRIDGE.z)<r+4||dist(x,z,root.ValleyWalls.BRIDGE.x1,root.ValleyWalls.BRIDGE.z)<r+4)return false;
    let lo=99,hi=-99;for(let a=0;a<8;a++){const px=x+Math.cos(a*.785)*r*.8,pz=z+Math.sin(a*.785)*r*.8,c=L.index(px,pz),h=L.height(px,pz);if(c<0||!W.open[c]||W.blocked[c]||!W.reachable(c))return false;lo=Math.min(lo,h);hi=Math.max(hi,h);}return hi-lo<1.6&&lo>.1;}
  function bank(fits){let best=null;fitsNow=fits;
   for(let z=-44;z<=40;z+=2)for(const off of [6,7,8.5,10,12]){const x=L.riverX(z)-off;if(!ok(x,z))continue;const v=-Math.abs(z-H.z)*.04-off*.25;if(!best||v>best.v)best={x:Math.round(x*4)/4,z,v};}return best;}
  const why=kind=>({cloister:'the monks need somewhere quiet',mill:'the river can grind for us now'})[kind]||'';

  // ---------------------------------------------------------------- who takes up which life, once a day each
  function renown(f){let r=0;for(const k in f.skills)if(f.skills[k]>=72)r+=10;r+=(f.memories||[]).filter(m=>/rescued|saved|held the|stood at the front|pulled .* through|master/i.test(m.t)).length*4;r+=folk.age(f)>40?6:0;r+=has(f,'proud')?4:0;r+=has(f,'devout')?3:0;return r+(f.renown||0);}
  function choose(f){if(!folk.adult(f)||f.god!=='you')return;const was=life(f),hungry=S.food<mine().length*1.5,dev=W.devotion?W.devotion(f):50,d=day();
   if(was==='vagrant'&&f.home){set(f,'',`${f.name} has a roof again.`);return;}
   if(was==='thief'&&(f.caught||0)<2&&(f.spouse||has(f,'kind'))&&rnd()<.08){set(f,'',`${f.name} has stopped stealing.`);folk.remember(f,'I gave up taking what was not mine.',6);return;}
   if(was==='charlatan'&&(f.shown||0)>=2&&rnd()<.25){set(f,'',`${f.name} has stopped selling cures.`);return;}
   if(was==='demigod'){if(f.sick>0&&rnd()<.3){set(f,'',`${f.name} fell sick like anyone. Nobody calls them a demigod now.`,'cold');}return;}
   if(was==='monk'||was==='mage')return;
   if(was)return;
   if(!f.home){f.roofless=(f.roofless||0)+1;if(f.roofless>=2&&!f.spouse){set(f,'vagrant',`${f.name} has had no roof for days and sleeps rough now.`);return;}}else f.roofless=0;
   if(has(f,'devout')&&!f.spouse&&folk.age(f)>=19&&one('shrine')&&all('monk').length<Math.max(1,mine().length/9)&&rnd()<.06){f.vow=1;set(f,'monk',`${f.name} has taken vows and gone to live as a monk.`,'love');folk.remember(f,'I gave up a family of my own to sit with the god.',8);return;}
   if((has(f,'curious')||has(f,'merry'))&&(folk.skill(f,'craft')>40||W.learning?.known(f)?.length>2)&&all('mage').length<Math.max(1,mine().length/12)&&rnd()<.05){set(f,'mage',`${f.name} has started doing tricks by the fire. People call them a magician.`);return;}
   if((has(f,'jealous')||has(f,'lazy'))&&(hungry||!f.home||mine().length>14)&&dev<80&&all('thief').length<Math.max(1,mine().length/15)&&rnd()<.07){set(f,'thief',null);folk.remember(f,'I took grain that was not mine, and nobody saw.',5);return;}
   if((has(f,'proud')||has(f,'doubter'))&&folk.skill(f,'speak')>18&&!has(f,'kind')&&all('charlatan').length<1&&rnd()<.06){set(f,'charlatan',`${f.name} has begun selling cures and fortunes.`);return;}
   if(!all('demigod').length&&mine().length>=12&&d-(Q.godAt||-99)>8){const r=renown(f);if(r>=30&&r>=Math.max(...grown().map(renown))&&rnd()<.25){Q.godAt=d;set(f,'demigod',`People have begun to say ${f.name} is more than a person. They follow ${f.name} as a demigod.`,'big');folk.remember(f,'They kneel when I pass. I did not ask them to.',9);for(const o of mine())if(o!==f&&folk.tie(o,f)>20)folk.remember(o,`I believe ${f.name} carries the god in them.`,4);}}}
  function set(f,k,line,tone=''){if(k&&root.ValleySociety.skip?.has(k))return;const was=life(f);f.life=k;f.lifeAt=now();if(was==='monk'&&k!=='monk')f.vow=0;if(line)note(line,tone);if(k)fact('life',f.name,'',k);emit('life',{id:f.id,life:k,was,x:f.x,z:f.z});}

  // ---------------------------------------------------------------- discoveries
  function think(){const know=W.learning?Object.values(S.lore||{}).reduce((s,l)=>s+Object.keys(l).length,0):0;
   // what was read counts once; copying and sitting count every day
   const gain=Math.max(0,know-(Q.read||0))*.3+all('monk').length*(found('letters')?1:.5)+all('mage').length*.3+grown().filter(f=>has(f,'curious')).length*.12+(one('library')?.8:0)+(one('workshop')?.5:0)+.3;
   Q.read=know;Q.know=Math.round((Q.know+gain*boost('learn'))*10)/10;
   keepers();
   const next=FINDS.find(q=>!found(q.id))||refineNext();if(!next||Q.know<next.know||!one('workshop')||day()-(Q.foundAt||-99)<4)return;
   if(!Q.working||!W.byId(Q.working.who)){const who=grown().filter(f=>!['thief','vagrant','charlatan'].includes(life(f))).sort((a,b)=>(folk.skill(b,'craft')+(has(b,'curious')?25:0)+(b.calling==='The Engineer'?30:0))-(folk.skill(a,'craft')+(has(a,'curious')?25:0)+(a.calling==='The Engineer'?30:0)))[0];if(!who)return;Q.working={who:who.id,id:next.id,t:0};note(`${who.name} is working on something at the workshop. They will not say what yet.`);}}
  // the next refinement: the thing least improved yet, needing more each time
  function refineNext(){const k=Object.keys(REFINE).filter(k=>(Q.refine[k]||0)<20).sort((a,b)=>(Q.refine[a]||0)-(Q.refine[b]||0)||a.localeCompare(b))[0];if(!k)return null;
   return {id:'refine:'+k,k,know:FINDS[FINDS.length-1].know+(Q.refines+1)*320+Q.refines*Q.refines*12};}
  function refined(f,k){const before=eraName();Q.refine[k]=(Q.refine[k]||0)+1;Q.refines++;Q.foundAt=day();f.renown=(f.renown||0)+4;const [what,text]=REFINE[k];
   folk.speak(f,text,{for:7});note(`${f.name} has found a better way. Thy Valley ${what}.`,'big');folk.remember(f,'I found a better way to do something we already knew.',7);emit('found',{id:f.id,find:'refine',x:f.x,z:f.z});
   if(eraName()!==before){note(`A new age begins in Thy Valley: the ${eraName()}.`,'big');emit('era',{era:era()});}}
  // a discovery lives in the people who know it. It spreads by teaching; once the valley can write and keeps a library it is safe.
  // When the last one who knew it dies unwritten, it is gone, and has to be found again.
  const written=()=>found('letters')&&!!one('library');
  function keepers(){const alive=new Set(grown().map(f=>f.id));
   for(const id of Q.finds){let k=(Q.keep[id]||(Q.keep[id]=grown().map(f=>f.id))).filter(x=>alive.has(x));
    for(const x of k.slice())if(rnd()<.35){const o=pick(grown());if(o&&!k.includes(o.id))k.push(o.id);}
    Q.keep[id]=k.slice(0,40);}
   if(written()){if(Q.refines&&!one('library'))lose();return;}
   const gone=Q.finds.filter(id=>!Q.keep[id].length);if(!gone.length)return;
   const before=era();for(const id of gone){const q=FINDS.find(x=>x.id===id);Q.finds=Q.finds.filter(x=>x!==id);delete Q.keep[id];Q.lost++;
    note(`The last one who knew ${q?q.name.toLowerCase():'it'} is dead, and nobody wrote it down. Thy Valley has forgotten it.`,'big');emit('forgot',{find:id});}
   Q.know=Math.min(Q.know,Q.finds.length?FINDS[FINDS.findIndex(q=>q.id===Q.finds[Q.finds.length-1])].know:0);
   if(era()<before)note(`Thy Valley has fallen back to a ${ERAS[era()].name.toLowerCase()}.`,'big');}
  // with no library the refinements wear away, one every so often
  function lose(){if(rnd()>.12)return;const k=Object.keys(Q.refine).filter(k=>Q.refine[k]>0).sort((a,b)=>Q.refine[b]-Q.refine[a])[0];if(!k)return;Q.refine[k]--;Q.refines--;note('Without a library, Thy Valley is letting one of its crafts slip away.');}
  function discover(f){if(Q.working.id.startsWith('refine:')){const k=Q.working.id.slice(7);Q.working=null;if(REFINE[k])refined(f,k);return;}
   const q=FINDS.find(x=>x.id===Q.working.id);Q.working=null;if(!q||found(q.id))return;const before=era();Q.finds.push(q.id);Q.finds.sort((a,b)=>FINDS.findIndex(x=>x.id===a)-FINDS.findIndex(x=>x.id===b));Q.keep[q.id]=[f.id];Q.foundAt=day();f.renown=(f.renown||0)+8;
   folk.speak(f,q.text,{for:9});note(`${f.name} has found ${q.name.toLowerCase()}: ${q.does}.`,'big');fact('found',f.name,'',q.id);folk.remember(f,`I found ${q.name.toLowerCase()}.`,9);emit('found',{id:f.id,find:q.id,x:f.x,z:f.z});
   if(era()>before){note(`Thy Valley is a ${ERAS[era()].name.toLowerCase()} now.`,'big');fact('era','','',era());emit('era',{era:era()});}}

  // the low quarter: where the shacks go, chosen once, away from the temple and the big houses but still near the fire
  function quarter(){if(Q.quarter)return Q.quarter;const t=L.TEMPLE,away=(x,z)=>dist(x,z,L.TEMPLE.x,L.TEMPLE.z)>24&&dist(x,z,L.QUIET.x,L.QUIET.z)>20&&dist(x,z,L.QUARRY.x,L.QUARRY.z)>14;let best=null,bv=-1e9;for(let i=0;i<24;i++){const a=i/24*6.283,r=30+(i%3)*4,x=H.x+Math.sin(a)*r,z=H.z+Math.cos(a)*r,c=L.index(x,z);if(c<0||!W.open[c]||W.blocked[c]||!W.reachable(c)||!away(x,z))continue;const v=dist(x,z,t.x,t.z)*.3-S.buildings.filter(b=>dist(b.x,b.z,x,z)<10).length*12;if(v>bv){bv=v;best=[Math.round(x),Math.round(z)];}}return Q.quarter=best;}
  function shacks(){const poor=all('vagrant').filter(f=>!f.shack||!W.building(f.shack));if(poor.length<2||S.wood<6)return;const q=quarter();if(!q)return;const live=S.buildings.filter(b=>b.kind==='shack');if(live.length>=KINDS.shack.max||live.some(b=>!b.done))return;
   for(let k=0;k<10;k++){const [x,z]=W.spot(q[0],q[1],1,9),c=L.index(x,z);if(c<0||W.blocked[c]||dist(x,z,L.TEMPLE.x,L.TEMPLE.z)<18||S.buildings.some(b=>dist(b.x,b.z,x,z)<4.2)||S.farms.some(q=>dist(q.x,q.z,x,z)<6.5))continue;const b=W.place('shack',x,z);if(!b)return;b.yaw=Math.atan2(q[0]-x,q[1]-z)+Math.PI;b.card={by:poor[0].name,byId:poor[0].id,why:'we had nowhere else'};for(const f of poor.slice(0,2))f.shack=b.id;if(live.length===0)note('Some who had no roof have begun knocking shacks together at the edge of the village. People call it the low quarter.','cold');return;}}

  // ---------------------------------------------------------------- once every ten steps, from valley-sim.js
  function tick(){const d=day();if(Q.last!==d){Q.last=d;for(const f of mine())choose(f);think();shacks();
    const g=all('demigod')[0];if(g&&has(g,'proud')&&S.food>mine().length*2){const n=Math.min(6,Math.floor(S.food*.04));S.food-=n;Q.taken+=n;if(d%3===0){const o=pick(grown().filter(q=>q!==g&&(has(q,'doubter')||has(q,'jealous'))));if(o){folk.quarrel(o,g,'the share of the stores');note(`${o.name} says the stores are not for feeding a demigod.`,'cold');}}}}
   for(const f of all('vagrant'))if(f.home){f.life='';emit('life',{id:f.id,life:'',was:'vagrant'});}}

  // ---------------------------------------------------------------- what they do with it
  const free=b=>b.f.god==='you'&&!S.raid&&b.f.sick<=0&&!b.f.held,cool=(f,k,t)=>now()-(f['at_'+k]??-1e9)>DAY*t,mark=(f,k)=>{f['at_'+k]=now();};
  const crowd=(f,r,max,react,data)=>{const near=mine().filter(o=>o!==f&&dist(o.x,o.z,f.x,f.z)<r&&!o.inside&&o.sick<=0&&!o.task?.kind?.startsWith('build')).slice(0,max);for(const o of near)o.brain().react(react,{for:16,power:.45,...data},W.ctx);return near;};
  const ACTIONS=[
   // the monks sit at dawn and dusk, at the cloister if there is one
   {id:'sit_still',block:['pray'],keep:2,can:b=>free(b)&&b.f.life==='monk',score:b=>b.block==='pray'?1.4:-Infinity,start(b){b.data.t=0;const c=one('cloister')||one('shrine')||{x:H.x,z:H.z};return W.walk(b.f,...W.spot(c.x,c.z,3.5,6.5));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='kneel';b.data.t+=dt;if(!b.data.said&&b.data.t>6&&rnd()<.25){b.data.said=1;folk.speak(f,pick(MONK),{for:6});}if(b.data.t>30)return 'done';},stop(b){b.f.pose='';}},
   {id:'copy',block:['work'],keep:1.5,can:b=>free(b)&&b.f.life==='monk'&&found('letters')&&(b.current==='copy'||cool(b.f,'copy',.5)),score:b=>b.block==='work'?.9:-Infinity,start(b){mark(b.f,'copy');b.data.t=0;const c=one('cloister')||one('library')||one('shrine')||{x:H.x,z:H.z};return W.walk(b.f,...W.spot(c.x,c.z,2.5,4.5));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='sit';f.book=1;if((b.data.t+=dt)>24){Q.know+=1.2;return 'done';}},stop(b){b.f.pose='';b.f.book=0;}},
   // the magician's show, at the fire after dark: three tricks, short enough that the crowd still goes to bed by eleven
   {id:'show',block:['social'],keep:2,can:b=>free(b)&&b.f.life==='mage'&&(b.current==='show'||cool(b.f,'show',.8))&&(b.current==='show'||hour()>19&&hour()<21.5),score:b=>b.block==='social'?1.5:-Infinity,start(b){mark(b.f,'show');b.data.t=0;b.data.n=0;return W.walk(b.f,...W.spot(H.x,H.z,2.4,3.6));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;face(f,H.x,H.z);f.pose='talk';b.data.t+=dt;
     if(b.data.t>3+b.data.n*5&&b.data.n<3){b.data.n++;const [trick,real]=pick(TRICKS);const seen=crowd(f,16,9,'cheer',{x:f.x,z:f.z,dance:false,for:5});emit('magic',{id:f.id,x:f.x,z:f.z,real});folk.speak(f,`Watch: ${f.name} ${trick}!`,{for:5});
      for(const o of seen){folk.bond(o,f,1.2);if(real&&has(o,'curious'))folk.learn(o,'craft',.6);if(!real&&has(o,'doubter')&&rnd()<.3)folk.speak(o,'There is a trick to it. I saw the sleeve move.',{for:5});}if(real)Q.know+=.4;}
     if(b.data.t>18)return 'done';},stop(b){b.f.pose='';}},
   // the demigod speaks to whoever comes, heals the sick near them and walks the fields
   {id:'preach_god',block:['pray'],keep:2,can:b=>free(b)&&b.f.life==='demigod'&&(b.current==='preach_god'||cool(b.f,'preach',.9)),score:b=>b.block==='pray'?1.6:-Infinity,start(b){mark(b.f,'preach');b.data.t=0;return W.walk(b.f,...W.spot(H.x,H.z,2.4,3.6));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='talk';f.up=Math.min(.6,(f.up||0)+dt*.2);b.data.t+=dt;
     if(!b.data.said&&b.data.t>2){b.data.said=1;folk.speak(f,pick(GOD),{for:7});const seen=crowd(f,18,12,'gaze',{x:f.x,z:f.z});emit('magic',{id:f.id,x:f.x,z:f.z,real:2});for(const o of seen){if(o.sick>0){o.sick=0;o.health=Math.max(o.health,80);folk.remember(o,`${f.name} touched me and the sickness left.`,7);emit('gain',{x:o.x,z:o.z,text:'healed'});}else if(!has(o,'doubter'))folk.bond(o,f,2);}
      const farm=S.farms.filter(q=>q.done).sort((a,b2)=>dist(a.x,a.z,f.x,f.z)-dist(b2.x,b2.z,f.x,f.z))[0];if(farm)farm.health=Math.min(1,(farm.health||1)+.2);}
     if(b.data.t>22)return 'done';},stop(b){b.f.pose='';b.f.up=0;}},
   // the thief at night: to the stores, and away with a sack
   {id:'steal',block:['sleep'],keep:2,can:b=>free(b)&&b.f.life==='thief'&&(b.current==='steal'||cool(b.f,'steal',1.6))&&S.food>8&&(b.current==='steal'||hour()>23||hour()<4),score:b=>b.block==='sleep'?2.2:-Infinity,start(b){mark(b.f,'steal');b.data.t=0;const s=one('store')||{x:H.x+3,z:H.z+3};b.data.at=[s.x,s.z];return W.walk(b.f,...W.spot(s.x,s.z,2.2,3.5));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='look';if((b.data.t+=dt)<5)return;const n=Math.min(Math.floor(S.food*.08)+2,10);S.food-=n;f.stash=(f.stash||0)+n;Q.stolen=(Q.stolen||0)+n;
     const watch=mine().find(o=>o!==f&&(o.trade==='guard'||o.life==='demigod')&&!o.inside&&dist(o.x,o.z,f.x,f.z)<16*boost('see'));
     if(watch){f.caught=(f.caught||0)+1;S.food+=n;f.stash-=n;folk.quarrel(watch,f,'the stores');folk.remember(f,`${watch.name} caught me at the stores.`,7);emit('caught',{id:f.id,by:watch.id,x:f.x,z:f.z});
      if(f.caught>=3){note(`${f.name} was caught stealing a third time and was put out of the village.`,'cold');fact('life',f.name,'','outcast');f.life='vagrant';f.home=0;}else note(`${watch.name} caught ${f.name} at the stores in the night.`,'cold');}
     else if(rnd()<.3)note('Someone has been at the stores in the night.','cold');return 'done';},stop(b){b.f.pose='';}},
   // the charlatan works the crowd in the day
   {id:'peddle',block:['work'],keep:1.4,can:b=>free(b)&&b.f.life==='charlatan'&&(b.current==='peddle'||cool(b.f,'peddle',.4)),score:b=>b.block==='work'?1.3:-Infinity,start(b){mark(b.f,'peddle');b.data.t=0;const o=pick(mine().filter(q=>q!==b.f&&folk.adult(q)&&!q.inside));if(!o)return false;b.data.who=o.id;return W.walk(b.f,...W.spot(o.x,o.z,1,1.8));},
    step(b,c,dt){const f=b.f,o=W.byId(b.data.who);if(!o)return 'fail';if(!arrived(f))return;face(f,o.x,o.z);f.pose='talk';if((b.data.t+=dt)<3)return;folk.speak(f,pick(PITCHES),{for:6});
     const sharp=mine().find(q=>q!==f&&(q.trade==='healer'||(W.learning?.known(q)?.length||0)>3||has(q,'doubter'))&&dist(q.x,q.z,f.x,f.z)<10);
     if(sharp&&rnd()<.5){f.shown=(f.shown||0)+1;folk.speak(sharp,`Do not pay ${f.name}. That cure is mud and nothing else.`,{for:6});folk.quarrel(sharp,f,'cures');emit('caught',{id:f.id,by:sharp.id,x:f.x,z:f.z});note(`${sharp.name} showed up ${f.name}'s cures for what they are.`,'cold');}
     else{const n=2;if(S.food>n){S.food-=n;f.stash=(f.stash||0)+n;}folk.remember(o,`I paid ${f.name} for a cure.`,2);}return 'done';},stop(b){b.f.pose='';}},
   // the wanderer sits by the fire and asks; somebody kind may share
   {id:'beg',block:['work'],keep:1.4,can:b=>free(b)&&b.f.life==='vagrant'&&(b.current==='beg'||cool(b.f,'beg',.45)),score:b=>b.block==='work'?1:-Infinity,start(b){mark(b.f,'beg');b.data.t=0;return W.walk(b.f,...W.spot(H.x,H.z,4,7));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='sit';if((b.data.t+=dt)<4)return;if(!b.data.said){b.data.said=1;folk.speak(f,pick(BEG),{for:5});const o=mine().find(q=>q!==f&&(has(q,'kind')||has(q,'generous'))&&dist(q.x,q.z,f.x,f.z)<14);if(o){folk.bond(o,f,4);folk.remember(f,`${o.name} shared their bread with me.`,4);if(rnd()<.15&&!o.spouse&&o.home){f.home=o.home;note(`${o.name} took ${f.name} in.`,'love');}}}if(b.data.t>20)return 'done';},stop(b){b.f.pose='';}},
   {id:'rough',block:['sleep'],keep:1.8,can:b=>free(b)&&b.f.life==='vagrant'&&!b.f.home&&b.needs.energy>12,score:b=>b.block==='sleep'?1.9:-Infinity,start(b){const s=b.f.shack&&W.building(b.f.shack);b.data.t=0;return s?W.walk(b.f,...W.spot(s.x,s.z,.4,1.2)):W.walk(b.f,...W.spot(H.x,H.z,6,9));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='lie';b.needs.energy=Math.max(0,b.needs.energy-dt*.9);if(b.needs.energy<4)return 'done';},stop(b){b.f.pose='';}},
   // the inventor at the workshop
   {id:'invent',block:['work'],keep:2,can:b=>free(b)&&Q.working?.who===b.f.id&&one('workshop'),score:b=>b.block==='work'?1.6:-Infinity,start(b){b.data.t=0;const w=one('workshop');return W.walk(b.f,...W.spot(w.x,w.z,3,4.6));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;const w=one('workshop');if(w)face(f,w.x,w.z);f.pose='look';b.data.t+=dt;if(!Q.working)return 'done';Q.working.t+=dt;folk.learn(f,'craft',dt*.05);if(Q.working.t>70){discover(f);return 'done';}if(b.data.t>28)return 'done';},stop(b){b.f.pose='';}}];

  const line=f=>{const k=life(f);return k?LIVES[k].name:'';};
  return {ACTIONS,tick,boost,need,score,why,bank,bankOk,life:line,era,eraName,KINDS,LIVES,FINDS,ERAS,state:Q,count:k=>all(k).length,working:()=>Q.working};
 }
 root.ValleySociety={create,LIVES,FINDS,ERAS,KINDS};
})(typeof window!=='undefined'?window:globalThis);
