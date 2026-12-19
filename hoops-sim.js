'use strict';
// Pickup basketball at the Orchard Court: the whole game as plain numbers, no THREE, no DOM, no clock and no
// Math.random (a seeded generator), so the page (hoops-game.js) and the server (server/hoops.mjs) run the same file.
//
// Court coordinates are metres: x across, y up, z along. The baseline under the hoop is z = 0 and the court runs towards
// negative z to the half line at -COURT.len; a yaw of 0 faces +z (at the hoop), like the characters' own roots.
//
// Half-court pickup rules: ones inside the arc, twos behind it, first to `target`. The other side gets the ball after a
// basket, checked at the top. A live change of possession has to be taken back past the arc. Last touch loses it out
// of bounds. An 18-second clock keeps it moving. Fouls are called the pickup way (see contact below): a foul on a
// shot that drops counts one more and the shooter's side keeps the ball; any other foul, the side that was hit keeps it.
//
// const game=HoopsSim.create({size:2, seed, players:[{team:0,human:true,name,rate},...]}); each 1/60 s:
// game.input(id,{mx,mz,turbo,shoot,guard}); game.press(id,'pass'|'cross'|'legs'|'spin'|'step'|'steal'|'jump'); game.step();
// then read game.players, game.ball, game.state and drain game.events.
(function(root){
 const STEP=1/60,G=9.81,TAU=Math.PI*2;
 const COURT={hw:7.2,len:12.8,arc:6.5,corner:6.3};
 const HOOP={x:0,y:3.05,z:-1.575,r:.2286},BOARD={z:-1.2,hw:.915,y0:2.9,y1:3.95,t:.04},BALL=.12;
 const CLOCK=18,TOUCH=.36;
 // Contact (create's contact section): impacts are closing speed (m/s) times the share of it the lighter body takes.
 const HIT={stagger:3.3,fumble:2.1,shove:.5,closeout:3.2,charge:3.8,still:.2,under:1.35,reach:.18,hand:4,bodied:.3};
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),hyp=Math.hypot;
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 const rimDist=(x,z)=>hyp(x-HOOP.x,z-HOOP.z);
 // Where the arc meets the straight corner lines.
 const cornerZ=HOOP.z-Math.sqrt(COURT.arc**2-COURT.corner**2);
 const isTwo=(x,z)=>z>cornerZ?Math.abs(x)>COURT.corner:rimDist(x,z)>COURT.arc;
 const inside=(x,z,m=0)=>Math.abs(x)<=COURT.hw-m&&z<=-m&&z>=-COURT.len+m;
 // rate: 0..1 each. three/mid/fin(ish) shooting, hnd(le), def(ence), reb(ounding), spd.
 const RATE={three:.5,mid:.5,fin:.5,hnd:.5,def:.5,reb:.5,spd:.5};
 // The regulars (their bodies are the garden's own characters) and the four ways a visitor can play.
 const CAST=[
  {name:'Moss',form:'hitch',character:'harbor',height:187,rate:{three:.62,mid:.6,fin:.4,hnd:.45,def:.5,reb:.45,spd:.5}},
  {name:'Juniper',form:'snap',character:'marina',height:179,rate:{three:.5,mid:.55,fin:.55,hnd:.72,def:.5,reb:.35,spd:.7}},
  {name:'Cricket',form:'snap',character:'midnight',height:181,rate:{three:.45,mid:.5,fin:.65,hnd:.65,def:.55,reb:.4,spd:.75}},
  {name:'Boulder',form:'tall',character:'boulevard',height:196,rate:{three:.3,mid:.45,fin:.75,hnd:.3,def:.6,reb:.8,spd:.35}},
  {name:'Sable',form:'level',character:'sunset',height:182,rate:{three:.68,mid:.6,fin:.4,hnd:.55,def:.42,reb:.35,spd:.55}},
  {name:'Dune',form:'tall',character:'coast',height:191,rate:{three:.42,mid:.5,fin:.65,hnd:.45,def:.7,reb:.62,spd:.5}},
  {name:'Wren',form:'level',character:'riviera',height:177,rate:{three:.6,mid:.52,fin:.45,hnd:.66,def:.5,reb:.3,spd:.68}},
  {name:'Fig',form:'hitch',character:'garden',height:180,rate:{three:.48,mid:.62,fin:.55,hnd:.5,def:.62,reb:.5,spd:.55}}];
 const STYLES={
  marksman:{title:'Marksman',text:'Wider timing from deep.',rate:{three:.78,mid:.7,fin:.4,hnd:.5,def:.45,reb:.4,spd:.52}},
  slasher:{title:'Slasher',text:'Gets to the ring and finishes over people.',rate:{three:.42,mid:.5,fin:.82,hnd:.6,def:.48,reb:.5,spd:.7}},
  conductor:{title:'Conductor',text:'Best handle. Sends defenders the wrong way.',rate:{three:.55,mid:.56,fin:.5,hnd:.84,def:.46,reb:.35,spd:.68}},
  warden:{title:'Warden',text:'Steals, blocks and owns the glass.',rate:{three:.45,mid:.52,fin:.6,hnd:.45,def:.82,reb:.78,spd:.55}}};
 // Bot levels: how late they read you, how well they shoot and how often they reach.
 const LEVELS={rookie:{ease:2.1,react:.30,skill:.78,gap:1.3,reach:.35,bite:.5,poise:.7},regular:{ease:1.8,react:.21,skill:1,gap:1.08,reach:.6,bite:.3,poise:1},legend:{ease:1.45,react:.14,skill:1.16,gap:.95,reach:.8,bite:.16,poise:1.2}};
 const ACT={jab:.3,stop:.24,cross:.34,legs:.36,behind:.4,spin:.5,step:.44,hesi:.32,inout:.36,size:.4,pump:.34,pass:.26,reach:.42,stumble:.95,fall:2.1,catch:.16,jumper:1.3,hook:1.05,floater:1,layup:1.12,dunk:1.02,oop:1.2,hop:.2,
  double:.5,killer:.44,tween:.48,snatch:.44,wrap:.48,dance:.56,lure:.5,half:.46,slide:.42};
 // Moves with the ball. side: push to the side the ball goes to (m/s), fwd: push ahead, keep: how much of your running
 // speed lives on, swap: ends in the other hand, fake: what it shows the man first (-1 the ball's side, 1 the other,
 // 0 a stop), sell: how well it wrong-foots, open: how exposed the ball is on the way, tire: what it costs.
 const HANDLES={
  cross:{title:'Crossover',side:3.2,fwd:0,keep:.45,swap:true,fake:-1,sell:1,open:.26,tire:.05},
  legs:{title:'Between the legs',side:2,fwd:.2,keep:.55,swap:true,fake:-1,sell:.8,open:.09,tire:.045},
  behind:{title:'Behind the back',side:2.7,fwd:.7,keep:.75,swap:true,fake:-1,sell:.88,open:.05,tire:.055},
  spin:{title:'Spin',side:2,fwd:2.6,keep:.45,swap:true,fake:-1,sell:.9,open:.14,tire:.07},
  step:{title:'Step-back',side:0,fwd:0,keep:.1,swap:false,fake:0,sell:0,open:.04,tire:.07},
  hesi:{title:'Hesitation',side:0,fwd:0,keep:.4,swap:false,fake:0,sell:.72,open:.06,tire:.03},
  inout:{title:'In and out',side:-2.3,fwd:.9,keep:.65,swap:false,fake:1,sell:.95,open:.1,tire:.045},
  size:{title:'Size-up',side:0,fwd:0,keep:.35,swap:false,fake:1,sell:.5,open:.1,tire:.025},
  // What two flicks in rhythm grow into (CHAIN below): never pressed for by name, only strung together.
  double:{title:'Double cross',side:-3.4,fwd:.2,keep:.4,swap:true,fake:1,sell:.95,open:.24,tire:.06,chain:true},
  killer:{title:'Twin fang',side:4,fwd:.9,keep:.5,swap:true,fake:-1,sell:1.25,open:.2,tire:.06,chain:true},
  tween:{title:'Scissor step',side:0,fwd:.9,keep:.5,swap:true,fake:-1,sell:1.05,open:.08,tire:.055,chain:true},
  snatch:{title:'Snatch back',side:1.2,fwd:0,keep:.1,swap:true,fake:0,sell:1.1,open:.06,tire:.07,chain:true},
  wrap:{title:'Vine wrap',side:3.5,fwd:1.5,keep:.7,swap:true,fake:-1,sell:1.1,open:.05,tire:.065,chain:true},
  dance:{title:'Serpent sway',side:0,fwd:0,keep:.3,swap:false,fake:1,sell:1.1,open:.12,tire:.04,chain:true},
  lure:{title:'The lure',side:0,fwd:1.1,keep:.4,swap:false,fake:0,sell:1.2,open:.2,tire:.045,chain:true},
  half:{title:'Half turn',side:-3,fwd:1.5,keep:.4,swap:false,fake:1,sell:1.2,open:.1,tire:.065,chain:true},
  slide:{title:'Side slip',side:4.8,fwd:0,keep:.1,swap:true,fake:-1,sell:.9,open:.08,tire:.07,chain:true}};
 // Last move, this flick -> what comes out when the second starts as the first one ends.
 const CHAIN={cross:{cross:'double',step:'snatch'},inout:{cross:'killer',behind:'wrap'},hesi:{cross:'killer',hesi:'lure'},legs:{legs:'tween',behind:'wrap',step:'snatch'},behind:{behind:'wrap',step:'snatch'},size:{size:'dance',cross:'killer'},spin:{spin:'half'},step:{cross:'slide'}};
 const BACK=new Set(['step','snatch','slide']);
 const MOVES=new Set(Object.keys(HANDLES));
 // Feet. Getting going takes a first step, the last of the speed comes slowly, a turn at a run is an arc (wider at a
 // sprint), and anything sharp at speed costs a foot in the floor first. Pure: the page runs the same steps ahead of the
 // server for your own player. b: {vx,vz,plant,kick} plus the weight below. Returns true on the tick a foot goes down.
 function stride(b,dt,mx,mz,m,top,stance=false,grip=1){
  const s=hyp(b.vx,b.vz),ux=s>.01?b.vx/s:0,uz=s>.01?b.vz/s:0,cos=m>.05?(mx*ux+mz*uz)/m:0;b.kick=Math.max(0,(b.kick||0)-dt);
  const w=weight(b,dt,s,ux,uz,mx,mz,m,cos,top,stance,grip);if(w!==null)return w;
  if(s<.35){const dx=mx*top-b.vx,dz=mz*top-b.vz,d=hyp(dx,dz),k=d>1e-5?Math.min(1,12*(b.kick>0?1.5:1)*grip*dt/d):0;b.vx+=dx*k;b.vz+=dz*k;return false;}
  const dx=mx*top-b.vx,dz=mz*top-b.vz;let al=dx*ux+dz*uz,sx=dx-ux*al,sz=dz-uz*al;
  const pull=al>0?lerp(12,4.6,clamp(s/top,0,1))*(b.kick>0?1.6:1):m<.05?9:cos>.3?6.5:13,hold=stance?19:lerp(lerp(18,9,smooth(1.5,5.6,s)),FEEL.arc.hold,smooth(FEEL.arc.from,FEEL.arc.to,s));
  al=clamp(al,-pull*grip*dt,pull*grip*dt);const l=hyp(sx,sz),k=l>1e-5?Math.min(1,hold*grip*dt/l):0;b.vx+=ux*al+sx*k;b.vz+=uz*al+sz*k;return false;
 }
 // ------------------------------------------------------------------ weight: what the feet are committed to
 // Once a body starts something sharp it sees it through; the stick is read again only at the end. Every number here.
 //  first  from standing, a push-off step `t` s long (`stance` on defence) at `acc` m/s² along the line you pushed;
 //         then the run takes over with the kick. The lean shows on the first frame.
 //  skid   let go of the stick at a sprint (over `from` m/s) and the body slides to a stop: `base`+`per`·(speed-from)
 //         seconds, never more than `max`, stick ignored. Pushing on the way you were going within `forgive` s cancels
 //         it (a key let go for a frame is not a stop); in the last `open` s a push sets you off again.
 //  plant  back the way you came (`back`: cos below, over `from` m/s) or a hard cut at a sprint (`cut`: cos below, over
 //         `cutFrom` m/s): a foot goes down for `base`+`per`·speed s, the stick ignored. A reversal stops on it and
 //         pushes off; a cut bleeds speed at `bleed` m/s² and leaves along the new line with what is left.
 //  arc    sideways grip at a sprint (m/s², reached at `to` m/s): turns at full tilt are wide.
 //  cancel the last stretch of a dribble move, a jab or a stop, in seconds (at most 30% of it): the cancel window, where
 //         the stick, a shot, a jump stop or the next move come in. Before it the move has the feet (`coast`: m/s² of
 //         drift the move still loses).
 const FEEL={first:{t:.12,stance:.05,acc:8.5},skid:{from:5,base:.17,per:.06,max:.3,forgive:.05,open:.06},
  plant:{from:2.5,back:-.4,cutFrom:5,cut:.1,base:.075,per:.03,bleed:11},arc:{from:4.6,to:6.4,hold:6.5},cancel:.1,coast:3};
 const cancelAt=a=>a.d-Math.min(FEEL.cancel,a.d*.3),open=a=>!a||a.t>=cancelAt(a);
 // The committed part of stride: null when the feet are free to do as the stick says.
 function weight(b,dt,s,ux,uz,mx,mz,m,cos,top,stance,grip){
  const P=FEEL.plant,K=FEEL.skid;
  if(b.plant>0){b.plant-=dt;const cut=b.pk===2,k=Math.max(0,1-(cut?P.bleed:19)*grip*dt/Math.max(s,.01));b.vx*=k;b.vz*=k;
   if(b.plant<=0){b.kick=.24;if(cut){const v=hyp(b.vx,b.vz),go=m>.3?[mx/m,mz/m]:[b.gx||0,b.gz||0];b.vx=go[0]*v;b.vz=go[1]*v;}b.pk=0;}return false;}
  if(b.skid>0){b.skid-=dt;b.skT=(b.skT||0)+dt;
   if(m>.3&&(b.skT<=K.forgive&&cos>.5||b.skid<=K.open)){b.skid=0;b.kick=Math.max(b.kick,b.skT>K.forgive?.2:0);}
   else{const k=b.skid>0?b.skid/(b.skid+dt):0;b.vx*=k;b.vz*=k;if(b.skid<=0)b.skid=0;return false;}}
  if(!stance&&grip>.5&&m<.05&&s>K.from){b.skid=Math.min(K.max,K.base+K.per*(s-K.from));b.skT=0;b.go=0;return true;}
  const back=s>P.from&&m>.35&&cos<(stance?-.7:P.back),cut=!back&&!stance&&s>P.cutFrom&&m>.35&&cos<P.cut;
  if(back||cut){b.plant=stance?.04+.024*s:P.base+P.per*s;b.pk=cut?2:1;b.gx=mx/m;b.gz=mz/m;b.go=0;return true;}
  if(b.go>0||s<.35&&m>.3&&!(b.kick>0)&&grip>.5){
   if(!(b.go>0)){b.go=stance?FEEL.first.stance:FEEL.first.t;b.gx=mx/m;b.gz=mz/m;}
   b.go-=dt;if(m<.05){b.go=0;return null;}
   const tx=b.gx*top*Math.min(1,m)-b.vx,tz=b.gz*top*Math.min(1,m)-b.vz,d=hyp(tx,tz),k=d>1e-5?Math.min(1,FEEL.first.acc*grip*dt/d):0;b.vx+=tx*k;b.vz+=tz*k;
   if(b.go<=0){b.go=0;if(!stance)b.kick=Math.max(b.kick,.24);}return false;}
  return null;
 }
 // The feet's state as numbers, for the wire (the server sends everyone's; your own page predicts from it), and back.
 const r3=v=>Math.round((v||0)*1000)/1000;
 const feet=p=>[r3(p.plant>0?p.plant:0),r3(p.kick),r3(p.skid),r3(p.skT),r3(p.go),r3(p.gx),r3(p.gz),p.pk|0,r3(p.grip||1)];
 const unfeet=f=>f?{plant:f[0],kick:f[1],skid:f[2],skT:f[3],go:f[4],gx:f[5],gz:f[6],pk:f[7],grip:f[8]}:{};
 // Your own player as of now: the server's last word, then every input it had not seen yet, step by step.
 // from: {x,z,vx,vz,yaw,plant,kick}; gait as above; inputAt(i) gives {x,z,f} for the i-th step; others: bodies in the way.
 function ahead(from,gait,n,inputAt,others=[],run=false){
  const b={...from};for(let i=0;i<n;i++){const v=inputAt(i);let mx=v.x,mz=v.z,m=hyp(mx,mz);if(m>1){mx/=m;mz/=m;m=1;}const turbo=v.f&1&&m>.4;stride(b,STEP,mx,mz,m,turbo?gait[2]:gait[1],!!gait[3]&&!turbo,gait[4]||1);b.x+=b.vx*STEP;b.z+=b.vz*STEP;
   for(const o of others){const dx=b.x-o[0],dz=b.z-o[1],d=hyp(dx,dz);if(d<TOUCH*2&&d>.01){const nx=dx/d,nz=dz/d,q=(TOUCH*2-d)*.6;b.x+=nx*q;b.z+=nz*q;const rv=b.vx*nx+b.vz*nz;if(rv<0){b.vx-=nx*rv*.6;b.vz-=nz*rv*.6;}}}
   if(run){const sp=hyp(b.vx,b.vz),want=sp>3&&m>.3?Math.atan2(b.vx,b.vz):Math.atan2(HOOP.x-b.x,HOOP.z-b.z);b.yaw=wrap(b.yaw+clamp(wrap(want-b.yaw),-11*STEP,11*STEP));}}
  b.x=clamp(b.x,-COURT.hw-1,COURT.hw+1);b.z=clamp(b.z,-COURT.len-1.6,.75);return b;
 }
 // A flick of the stick, read against the hand the ball is in. f: towards the ring, b: towards the ball's side.
 const flick=(f,b)=>{const a=Math.atan2(b,f)*180/Math.PI,m=Math.abs(a);return m<28?'size':m>148?'step':a>0?a<68?'inout':a<115?'hesi':'step':a>-68?'legs':a>-115?'cross':'behind';};
 // Anything that ends with the ball leaving for the ring, and the ones whose release the shooter times.
 const SHOOT=new Set(['jumper','hook','floater','layup','dunk','oop']),TIMED=new Set(['jumper','hook','floater','layup','dunk']);
// Streetball: no fouls, make it take it, win by two (capped), and three in a row sets you on fire (a wider green).
 const LEAD=.1;/* a dunk's green: let go a tenth of a second before the ball meets the iron */
 const STREET={fouls:false,keep:true,by2:2,cap:4,fire:3,fireWin:1.18};
 // Shot timing: seconds from the press to the perfect release. A jump shot's comes from the shooter's own form.
 const RELEASE={jumper:.56,hook:.46,floater:.36,layup:.5,dunk:.58,oop:.7};
 // Four ways to let a jump shot go. `lift`: when the feet leave the floor; `vy`: how hard. The right moment is always
 // something the body shows: on the way up, hanging at the top, late off a big jump, or after a pause over the head.
 // win: size of the perfect window; bother: how much a hand in the face costs.
 const FORMS={
  level:{title:'Level',text:'Let go as you hang at the top.',ideal:.56,lift:.23,vy:3.15,win:1,bother:1,high:2.04},
  snap:{title:'Snap',text:'Quick. Let go on the way up.',ideal:.44,lift:.25,vy:2.85,win:.93,bother:1.08,high:1.97},
  tall:{title:'Tall',text:'A slow, big jump. Let go at the very top, over a hand.',ideal:.68,lift:.31,vy:3.6,win:1.02,bother:.82,high:2.08},
  hitch:{title:'Hitch',text:'The ball waits over your head. Let go as it moves again.',ideal:.62,lift:.2,vy:3.3,win:1.1,bother:1.04,high:2.02}};
 const FORM_IDS=Object.keys(FORMS),rise=(form,ideal,t)=>{const e=(ideal||.56)-.03;return form==='hitch'?.74*smooth(.14,.36,t)+.26*smooth(e-.1,e,t):smooth(form==='tall'?.24:.16,e,t);};
 // What kind of jump shot it is, from how you came into it. win: window, bother: contest, q: how often a plain one drops.
 const TYPES={set:{win:1.1,bother:1,q:1.06},catch:{win:1.28,bother:.94,q:1.12},pull:{win:.92,bother:1,q:.95},step:{win:.94,bother:.85,q:.95},fade:{win:.8,bother:.62,q:.86},hook:{win:1,bother:.6,q:.96},floater:{win:.95,bother:.55,q:.94},layup:{win:1,bother:1,q:1},dunk:{win:1.6,bother:1,q:1},oop:{win:1.6,bother:.8,q:1}};
 // A lob: the jump starts this long before the ball arrives, and it is put down this long after the jump started.
 const OOP={up:.08,meet:.46,slam:.7};
 // How long an assist stays on the table after the catch, and what a side in bloom (assisted baskets in a row) gets.
 const ASSIST=5,FLOW=3;
 // Ways to finish a dunk and a lay-up. Looks only: what goes in is decided by strength, hands in the way and timing.
 // `turn` is how far round the body goes in the air, on top of whatever the arm does.
 const DUNKS=['one','two','hammer','wheel','under','round','cradle','double'],LAYS=['glass','roll','cradle','euro'];
 // In the air the dribble stick does tricks: what a flick (or a circle) turns the dunk into. Each buys a little more air.
 const TRICK={size:{arm:'hammer'},hesi:{arm:'wheel'},cross:{arm:'cradle'},legs:{arm:'under'},behind:{arm:'round'},inout:{arm:'double'},step:{turn:Math.PI},spin:{turn:TAU}},JAM={up:.16,slam:.6,more:.15,max:3};
 // How far off the perfect moment, in words. `over`: seconds outside the window.
 const gradeOf=(err,w)=>{const over=Math.abs(err)-w,l=err<0;return over<=0?'sweet':over<=.045?(l?'bit-early':'bit-late'):over<=.11?(l?'early':'late'):l?'very-early':'very-late';};

 // How far a bot's release wanders from the right moment, in seconds: a poor shooter's and a good one's.
 const BOT={off:.13,on:.04};

 // The ball magnet (see `magnetOf` in create): how strongly, for a person and for a bot.
 const MAGNET={
  lunge:{human:1.9,bot:1.05},  // the most a jump carries you towards the ball, over its whole flight (m)
  see:{human:3.4,bot:2.6},     // how far off the ball can be and still draw a jump (m)
  drift:{human:4.6,bot:2.2},   // steering in the air towards it (m/s², at most)
  reach:{human:.4,bot:.16},    // more catch and grab, up in the air (m)
  block:{human:.45,bot:.25},   // a block jump's lunge towards the release (m): a little more range, never a late jump saved
  pull:{human:.55,bot:.22},    // how far a run on the floor is bent into a loose ball or a catch (0..1)
  near:2.3};                   // and from how close (m)
 function create({size=2,seed=1,target=11,level='regular',players:list=[],first=null,practice=null}={}){
  let s=seed>>>0||1;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
  const range=(a,b)=>a+(b-a)*rnd(),gauss=()=>(rnd()+rnd()+rnd()+rnd()-2)*1.0;
  const events=[],emit=(e,d)=>events.push(d?{e,...d}:{e});
  const players=[],byId=new Map();
  const ball={x:0,y:1,z:-9,vx:0,vy:0,vz:0,mode:'dead',owner:null,last:null,shot:null,pass:null,spin:0,trail:0,phase:0};
  const state={phase:'walk',t:0,score:[0,0],offense:first??(rnd()<.5?0:1),cleared:true,clock:CLOCK,target,size,time:0,handler:null,winner:null,flow:[0,0],possession:0,why:'start',tick:0,fouls:[0,0]};
  let checks=[0,0],lastPasser=null,lastPassAt=-9;

  function add(def){
   const p={id:def.id??'p'+players.length,team:def.team|0,human:!!def.human,name:def.name||'Player',rate:{...RATE,...def.rate},level:LEVELS[def.level||level]||LEVELS.regular,perk:{...def.perk},
    x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,hand:1,stam:1,act:null,guard:false,hands:0,combo:0,heat:0,same:0,burst:0,fake:null,want:null,comboT:0,cool:0,recover:0,slow:0,plant:0,kick:0,hold:null,holdT:0,pivot:null,post:false,set:false,box:false,jar:0,wide:!!def.wide,plain:!!def.plain,form:FORMS[def.form]?def.form:FORM_IDS[players.length%4],
    caught:-9,ready:-1,in:{mx:0,mz:0,turbo:false,shoot:false,guard:false},was:{shoot:false,guard:false},queue:[],call:0,hist:[],bot:{next:0,plan:null,spot:null,spotT:0,react:0,jumpAt:0,assign:null,probe:0,moves:0},
    stats:{pts:0,fg:0,fga:0,two:0,twoA:0,ast:0,reb:0,stl:0,blk:0,brk:0,tov:0,sweet:0,dunk:0,pf:0}};
   p.grip=gripOf(p);p.lock=0;p.broke=-9;players.push(p);byId.set(p.id,p);return p;
  }
  // Big men take longer to get going and longer to stop.
  function gripOf(p){return clamp(1+.22*(p.rate.spd-.5)-.2*(p.rate.reb-.5),.84,1.12);}
  for(const d of list)add(d);
  const NAMES=['Moss','Juniper','Cricket','Dune','Sable','Wren'];
  for(const team of [0,1])while(players.filter(p=>p.team===team).length<size)add({team,name:NAMES[players.length%NAMES.length]});
  const mates=p=>players.filter(q=>q.team===p.team&&q!==p),foes=p=>players.filter(q=>q.team!==p.team),holder=()=>ball.owner?byId.get(ball.owner):null;
  const busy=p=>!!p.act&&!['hop','catch'].includes(p.act.k),down=p=>p.act?.k==='fall'||p.act?.k==='stumble';
  const toRim=p=>{const dx=HOOP.x-p.x,dz=HOOP.z-p.z,d=hyp(dx,dz)||1;return {x:dx/d,z:dz/d,d};};
  const facing=p=>({x:Math.sin(p.yaw),z:Math.cos(p.yaw)});const F0=facing;
  function act(p,k,extra){p.act={k,t:0,d:ACT[k],...extra};return p.act;}

  // ------------------------------------------------------------------ possession and the check
  const SPOTS={2:[[0,-10.4],[4.5,-6.6]],3:[[0,-10.4],[-4.9,-6.9],[4.9,-6.9]],1:[[0,-10.4]]};
  function startCheck(team,why){
   state.phase='walk';state.t=0;state.offense=team;state.why=why;state.cleared=true;state.clock=CLOCK;state.possession++;ball.mode=ball.mode==='net'||ball.mode==='loose'?ball.mode:'dead';ball.owner=null;ball.shot=ball.pass=null;lastPasser=null;
   const O=players.filter(p=>p.team===team),D=players.filter(p=>p.team!==team);
   // The people in the game take turns bringing it in; a bot only does when its side has nobody real.
   const real=O.filter(p=>p.human),pool=real.length?real:O,h=pool[checks[team]++%pool.length];state.handler=h.id;
   const order=[h,...O.filter(p=>p!==h)],flip=state.possession%2?1:-1;
   order.forEach((p,i)=>{const [x,z]=SPOTS[size][i];p.spot={x:x*flip,z};});
   // Each defender takes the nearest man left, the one on the ball first.
   const free=[...D];order.forEach((p,i)=>{free.sort((a,b)=>hyp(a.x-p.x,a.z-p.z)-hyp(b.x-p.x,b.z-p.z));let k=i===0?Math.max(0,free.findIndex(d=>d.human&&order[0].human!==undefined&&size===1)):0;const d=free.splice(k,1)[0];d.bot.assign=p.id;const r=toRim({x:p.spot.x,z:p.spot.z});d.spot={x:p.spot.x+r.x*(i?1.5:1.9),z:p.spot.z+r.z*(i?1.5:1.9)};});
   state.checker=D.find(d=>d.bot.assign===h.id).id;
   for(const p of players){p.act=down(p)?p.act:null;p.bot.plan=null;p.bot.next=0;p.bot.spot=null;p.queue.length=0;p.call=0;p.combo=p.heat=p.same=p.burst=0;p.fake=p.want=p.hold=null;p.post=p.set=p.box=false;p.plant=p.jar=0;p.caught=-9;p.ready=-1;p.bot.screen=p.bot.cut=null;}
   emit('ball-to',{team,why});
  }
  function give(p,how='catch'){
   const prev=ball.last?byId.get(ball.last):null,live=state.phase==='live';
   ball.owner=p.id;ball.mode='drib';ball.vx=ball.vy=ball.vz=0;ball.phase=0;ball.pass=null;
   if(live){
    if(p.team!==state.offense){state.offense=p.team;state.cleared=isTwo(p.x,p.z);state.clock=CLOCK;state.possession++;lastPasser=null;emit('turn',{team:p.team,cleared:state.cleared});
     for(const q of players){q.bot.plan=null;q.bot.next=0;q.bot.spot=null;}assign();}
    else if(how==='reb'){state.clock=Math.max(state.clock,10);}
    if(ball.shot&&how!=='steal'){p.stats.reb++;emit('rebound',{id:p.id,off:ball.shot.team===p.team});}
   }
   ball.shot=null;ball.last=p.id;state.handler=p.id;p.combo=0;
   // Catch it in the hand further from the nearest man.
   const d=near(p);if(d){const f=facing(p),left={x:f.z,z:-f.x};p.hand=(d.x-p.x)*left.x+(d.z-p.z)*left.z>0?1:-1;}
   // Caught: both hands on it, the dribble still to come.
   p.hold='triple';p.holdT=0;p.post=p.set=p.box=false;plantFoot(p);
   // Caught on the run with somewhere to go: straight into the dribble, no dead feet.
   if(how==='catch'&&live&&!p.in.shoot&&hyp(p.vx,p.vz)>2.4&&p.vx*p.in.mx+p.vz*p.in.mz>1.2){p.hold=null;p.burst=Math.max(p.burst,.3);}
   p.caught=how==='catch'?state.time:-9;
   if(how==='catch'&&!p.act)act(p,'catch');
   p.bot.next=range(.12,.35);p.bot.plan=null;p.bot.called=rnd()<.35;emit('catch',{id:p.id,how});
  }
  const plantFoot=p=>{const f=facing(p);p.pivot={x:p.x+f.z*p.hand*.15,z:p.z-f.x*p.hand*.15};};
  // Man to man: closest pairs first, so a switch happens by itself when the ball changes hands.
  function assign(){const O=players.filter(p=>p.team===state.offense),D=players.filter(p=>p.team!==state.offense),pairs=[];for(const d of D)for(const o of O)pairs.push([hyp(d.x-o.x,d.z-o.z),d,o]);pairs.sort((a,b)=>a[0]-b[0]);const used=new Set();for(const [,d,o] of pairs)if(!used.has(d)&&!used.has(o)){used.add(d);used.add(o);d.bot.assign=o.id;}}
  const near=(p,list=foes(p))=>{let best=null,bd=1e9;for(const q of list){if(q.act?.k==='fall')continue;const d=hyp(q.x-p.x,q.z-p.z);if(d<bd){bd=d;best=q;}}if(best)best._d=bd;return best;};

  // ------------------------------------------------------------------ the ball in the hand
  function handBall(p){
   const f=facing(p),left={x:f.z,z:-f.x},a=p.act;const run=p.hold||a?0:clamp((p.vx*f.x+p.vz*f.z)/6.5,0,1);let side=-p.hand*lerp(.36,.31,run),ahead=.3+.3*run,h;
   const u=Math.abs(2*(ball.phase%1)-1);h=BALL+(lerp(.98,.72,clamp(p.combo/3,0,1))-BALL)*(1-Math.pow(1-u,1.7));
   if(p.hold&&(!a||a.k==='jab'||a.k==='stop'||a.k==='hop')){const d=p.hold==='dead';side=-p.hand*(d?.08:.2);ahead=d?.34:.3;h=d?1.22:1.02;}
   else if(p.post&&!a){side=-p.hand*.34;ahead=.34;h=BALL+.62*(1-Math.pow(1-u,1.7));}
   if(a){const k=clamp(a.t/a.d,0,1);
    if(a.k==='cross'||a.k==='legs'){const from=p.hand*.36,to=-p.hand*.36;side=lerp(from,to,smooth(.12,.8,k));ahead=a.k==='legs'?.12:.42;h=BALL+.62*Math.pow(Math.abs(2*clamp((k-.1)/.8,0,1)-1),1.4);}
    else if(a.k==='behind'){const s=smooth(.15,.85,k);side=lerp(p.hand*.4,-p.hand*.4,s);ahead=lerp(.16,-.34,Math.sin(Math.PI*clamp(k*1.1,0,1)));h=BALL+.66*Math.pow(Math.abs(2*clamp((k-.12)/.76,0,1)-1),1.3);}
    else if(a.k==='hesi'){side=-p.hand*.34;ahead=.26;h=lerp(.72,1.12,Math.sin(Math.PI*smooth(0,1,k)));}
    else if(a.k==='inout'){side=-p.hand*(.4-.36*Math.sin(Math.PI*clamp(k*1.25,0,1)));ahead=.4;h=lerp(.82,.42,Math.sin(Math.PI*k));}
    else if(a.k==='size'){const s=Math.sin(TAU*k);side=-p.hand*(.2+.2*Math.abs(s));ahead=.34;h=BALL+.5*Math.abs(Math.cos(TAU*k));}
    else if(a.k==='double'||a.k==='tween'){// across, back and across again: three low bounces
     const w=Math.cos(TAU*1.5*smooth(.03,.97,k));side=p.hand*.36*w;ahead=a.k==='tween'?.14:.42;h=BALL+.44*Math.pow(Math.abs(w),1.2);}
    else if(a.k==='killer'||a.k==='slide'){const s=smooth(.28,.82,k);side=lerp(p.hand*(.36-.2*Math.sin(Math.PI*clamp(k/.35,0,1))),-p.hand*.42,s);ahead=.44;h=BALL+.56*Math.pow(Math.abs(2*clamp((k-.22)/.7,0,1)-1),1.4);}
    else if(a.k==='snatch'){const s=smooth(.2,.8,k);side=lerp(p.hand*.34,-p.hand*.34,s);ahead=lerp(.62,.2,s);h=BALL+.6*Math.pow(Math.abs(2*clamp((k-.14)/.74,0,1)-1),1.4);}
    else if(a.k==='wrap'){const w=Math.PI*smooth(.06,.8,k);side=p.hand*.42*Math.cos(w);ahead=-.36*Math.sin(w)+.26*smooth(.75,1,k);h=lerp(.95,.7,Math.sin(w));}
    else if(a.k==='dance'){side=-p.hand*(.3*Math.cos(TAU*1.5*k));ahead=.36+.08*Math.sin(TAU*k);h=BALL+.42*Math.abs(Math.cos(TAU*1.5*k));}
    else if(a.k==='lure'){side=-p.hand*.26;ahead=.36+.5*Math.sin(Math.PI*smooth(.05,.95,k));h=BALL+.46*Math.abs(Math.cos(TAU*k));}
    else if(a.k==='half'){side=-p.hand*.36;ahead=.12;h=.55+.2*Math.cos(k*TAU);}
    else if(a.k==='spin'){side=-p.hand*.34;ahead=.1;h=.6+.2*Math.cos(k*TAU);}
    else if(a.k==='step'){side=-p.hand*.32;ahead=.22;}
    else if(a.k==='pump'){side=0;ahead=.34;h=1.15+.75*Math.sin(Math.PI*smooth(0,1,k));}
    else if(a.k==='pass'){side=0;ahead=.34+.2*k;h=1.3;}
    else if(a.k==='catch'){side=-p.hand*.1;ahead=.36;h=1.15;}
    else if(a.k==='jumper'){const F=FORMS[p.form],g=smooth(0,.2,a.t),r=riseOf(p,a);side=lerp(-p.hand*.2,-.12,g);ahead=lerp(.32,a.type==='fade'?.1:.2,r);h=lerp(lerp(.8,1.16,g),F.high,r);}
    else if(a.k==='hook'){const r=smooth(.12,a.ideal-.02,a.t);side=-p.hand*lerp(.3,.46,Math.sin(Math.PI*Math.min(1,r*.8)));ahead=lerp(.12,.16,r);h=lerp(.95,2.16,r);}
    else if(a.k==='floater'){const r=smooth(.06,a.ideal-.02,a.t);side=-p.hand*lerp(.22,.12,r);ahead=lerp(.3,.34,r);h=lerp(1,2.1,r);}
    else if(a.k==='layup'){const r=smooth(.18,a.ideal,a.t),y=a.style;side=lerp(-p.hand*.2,-p.hand*.16,r);ahead=lerp(.3,.36,r);h=lerp(1.05,2.14,r);
     if(y==='roll'){ahead=lerp(.34,.5,r);h=lerp(.8,2.02,smooth(.2,a.ideal,a.t));}
     else if(y==='cradle'){const w=Math.sin(Math.PI*clamp((a.t-.1)/(a.ideal-.12),0,1));side+=p.hand*.42*w;h-=.22*w;}
     else if(y==='euro'){side+=p.hand*.5*Math.sin(Math.PI*clamp(a.t/.34,0,1));}}
    else if(a.k==='dunk'||a.k==='oop')[side,ahead,h]=slamAt(p,a);
   }
   ball.x=p.x+f.x*ahead+left.x*side;ball.z=p.z+f.z*ahead+left.z*side;ball.y=p.y+h;
  }
  // Where the ball is on the way to the iron, from the body: side, ahead, height. Each style its own road, one end.
  function slamAt(p,a){
   const end=a.slam,t0=a.t0??(a.k==='oop'?OOP.meet:.1),q=clamp((a.t-t0)/(end-t0),0,1),r=smooth(0,.82,q),s=-p.hand,y=a.style,back=Math.cos(a.turn||0)<0;let side=lerp(s*.2,s*.1,r),ahead=lerp(.25,.34,r),h=lerp(1.05,2.18,r);
   if(y==='two'||y==='double')side=s*.04;
   if(y==='hammer'){const b=Math.sin(Math.PI*smooth(.3,1,q));ahead-=.5*b;h+=.02*b;}
   else if(y==='wheel'){const w=Math.PI*(1.2-2.05*smooth(.06,.97,q));side=s*.24;ahead=.12+.62*Math.sin(w)*-1*(1-.1*q);h=1.5+.7*Math.cos(w);if(q>.9){ahead=lerp(ahead,.34,(q-.9)*10);h=lerp(h,2.18,(q-.9)*10);}}
   // Through the legs: down under the near knee, into the other hand, and up.
   else if(y==='under'){const d=Math.sin(Math.PI*clamp(q/.72,0,1));side=q<.5?lerp(-s*.2,0,q*2):s*.18*smooth(.5,.7,q);ahead=.3-.08*d;h=lerp(1.2,2.18,smooth(.5,1,q))-.42*d*(q<.5?1:1-smooth(.5,.8,q));}
   // Once round the waist.
   else if(y==='round'){const w=TAU*smooth(0,.66,q),u=smooth(.6,1,q);side=s*.4*Math.cos(w)*(1-u)+s*.1*u;ahead=lerp(.36*Math.sin(w),.34,u);h=lerp(1.16,2.18,u);}
   // Rocked down past the hip and back up the far side.
   else if(y==='cradle'){const w=smooth(.05,.95,q)*TAU*.9;side=s*(.34*Math.cos(w));ahead=.3;h=lerp(1.75+.42*Math.cos(w+.5),2.18,smooth(.72,1,q));}
   // Up, down again, up again.
   else if(y==='double'){ahead=.36;h=1.2+.95*(q<.34?smooth(0,.34,q):q<.62?1-.85*smooth(.34,.62,q):lerp(.15,1,smooth(.62,.95,q)))+.03*q;}
   if(back){const b=smooth(.5,1,q);ahead=lerp(ahead,-.24,b);h+=.03*b;}
   if(a.k==='oop'&&a.t0==null){// already over the head when it arrives; from there only the last of the road is left
    const b=y==='hammer'||y==='wheel'?Math.sin(Math.PI*q):0;side=lerp(0,side,q);ahead=.34-(b?.5*b:0);if(back)ahead=lerp(.3,-.2,q);h=2.12+.06*q;if(y==='two')h-=.3*Math.sin(Math.PI*q);}
   // A trick begins wherever the ball is now.
   if(a.mix){const k=smooth(0,.13,a.t-a.mix[3]);side=lerp(a.mix[0],side,k);ahead=lerp(a.mix[1],ahead,k);h=lerp(a.mix[2],h,k);}
   a.off=[side,ahead,h];
   return [side,ahead,h];
  }
  // Leave the floor so that the top of the jump is the moment the ball gets to the iron.
  function liftTo(p,a,Y){const rem=Math.max(.12,a.slam-a.t);p.vy=2*(Y-p.y)/rem;a.g=p.vy/rem;}
  const jamTurn=(p,a)=>{const d=a.dir||=-p.hand,left=(a.turn||0)-(a.turned||0);if(left<1e-3)return 0;const w=Math.min(left,left/Math.max(STEP,a.slam-.05-a.t)*STEP);a.turned=(a.turned||0)+w;return d*w;};
  // A flick in the air: another way to put it down. They stack: a full turn and through the legs is two.
  function trick(p,k){
   const a=p.act,w=TRICK[k];if(!w||!a||a.done||a.k==='oop'&&!a.got||(a.tricks||0)>=JAM.max||a.t>a.slam-.07)return false;
   a.tricks=(a.tricks||0)+1;if(w.arm){a.mix=[...(a.off||slamAt(p,a)),a.t];a.style=w.arm;a.t0=a.t;a.swap=false;}if(w.turn)a.turn=Math.min(TAU*1.5,(a.turn||0)+w.turn);
   a.slam+=JAM.more+(w.turn?.04:0);a.ideal=a.slam-LEAD;a.d=a.slam+.44;if(a.up)liftTo(p,a,1+.09*a.tricks);emit('trick',{id:p.id,arm:a.style,turn:+(a.turn||0).toFixed(2),n:a.tricks});return true;
  }
  const loose=(vx,vy,vz,by)=>{ball.mode='loose';ball.owner=null;ball.pass=null;ball.vx=vx;ball.vy=vy;ball.vz=vz;if(by)ball.last=by;};

  // ------------------------------------------------------------------ shooting
  // How far up the ball is, 0 at the gather to 1 at the release point: each form has its own rhythm, and it is the cue.
  const riseOf=(p,a)=>rise(p.form,a.ideal,a.t);
  // How bothered a shot is, 0 (open) to 1 (smothered): how near the man is, whether he is in front, and what he does
  // about it. Arms at his sides are little; a hand up is a lot; a jump that peaks with the release is the most.
  function contest(p){let c=0;const r=toRim(p);for(const d of foes(p)){if(down(d))continue;const dx=d.x-p.x,dz=d.z-p.z,q=hyp(dx,dz);if(q>2.3)continue;const front=clamp(.55+.47*((dx*r.x+dz*r.z)/(q||1)),.2,1),tight=d.lock||0,hand=lerp(d.hands>.5||d.guard||paintUp(d,p)?.68:.36,.96,tight),up=d.y>.02?lerp(hand,1.18+.14*tight,smooth(.05,.4,d.y)):hand;c=Math.max(c,clamp(1-(q-.55)/1.15,0,1)*front*up*lerp(.85,1.15,d.rate.def));}return clamp(c,0,1);}
  // In the paint a defender near the ball does not need telling: the hands go up on their own.
  function paintUp(d,p){return rimDist(p.x,p.z)<4.6&&hyp(d.x-p.x,d.z-p.z)<2&&!down(d)&&(d.y>.02||d.lock>.3||rimDist(d.x,d.z)<rimDist(p.x,p.z)+.3);}
  // Somebody hugging you (Shift) makes the green smaller; hugging you and in the air with you, smaller again.
  function smother(p){let m=1;for(const d of foes(p)){if(down(d)||!(d.lock>.3)||hyp(d.x-p.x,d.z-p.z)>1.5)continue;m=Math.min(m,d.y>.1?.45:.72);}return m;}
  function zoneOf(p){const d=rimDist(p.x,p.z);return isTwo(p.x,p.z)?'two':d<2.4?'close':'mid';}
  // The chance an ordinary shot from here drops when the timing is close but not perfect.
  function chance(p,c,kind='jumper',type='set'){
   const d=rimDist(p.x,p.z),z=zoneOf(p),b=c*(TYPES[type]?.bother??1)*(kind==='jumper'?FORMS[p.form].bother:1);let q;
   if(kind==='layup')q=.84+.2*(p.rate.fin-.5)-.62*c;
   else if(z==='two')q=(.45+.22*(p.rate.three-.5)-.09*Math.max(0,d-COURT.arc-.5))*(1-.82*b);
   else q=(lerp(.64,.5,smooth(1.5,5.5,d))+.22*((kind==='jumper'?p.rate.mid:(p.rate.mid+p.rate.fin)/2)-.5))*(1-.78*b);
   return clamp(q*(TYPES[type]?.q??1)*lerp(.74,1,smooth(0,.4,p.stam)),.02,.97);
  }
  // Feet under you or not, .4 to 1: speed going up, drifting sideways and not facing the ring all cost.
  function balanceOf(p,type){const r=toRim(p),sp=hyp(p.vx,p.vz),side=Math.abs(p.vx*r.z-p.vz*r.x),turn=Math.abs(wrap(Math.atan2(r.x,r.z)-p.yaw));let b=1-.035*sp-.05*side-.12*smooth(.5,1.7,turn);if(type==='step')b=Math.max(b,.82);if(type==='fade')b=Math.min(b,.86);if(p.recover>0)b-=.1;if(p.jar>0)b-=.34*Math.min(1,p.jar/.3);if(p.recent==='stop'&&p.sinceMove<.6)b=Math.max(b,.97);return clamp(b,.4,1);}
  // Half the width of the perfect window, in seconds.
  function windowOf(p,kind,c){const d=rimDist(p.x,p.z),z=zoneOf(p),a=p.act,type=SHOOT.has(a?.k)&&TYPES[a.type]?a.type:'set',y=TYPES[type]||TYPES.set,f=kind==='jumper'?FORMS[p.form]:null,r=kind==='layup'||kind==='dunk'||kind==='oop'?p.rate.fin:kind==='hook'||kind==='floater'?(p.rate.fin+p.rate.mid)/2:z==='two'?p.rate.three:p.rate.mid;
   let w=(kind==='layup'||kind==='dunk'||kind==='oop'?.058:z==='two'?.034:.042)+.028*(r-.5)+(p.perk.window||0)+(z==='two'?p.perk.stem||0:0);
   w*=y.win*(f?f.win:1)*smother(p)*(1-(p.human?.7:.66)*clamp(c*y.bother*(f?f.bother:1),0,1))*lerp(.6,1,smooth(0,.45,p.stam))*lerp(.55,1,smooth(.4,.95,a?.bal??1));
   if(d>COURT.arc+1)w*=lerp(1,.5,smooth(1,3,d-COURT.arc));w*=1+.05*state.flow[p.team];if((p.hot||0)>=STREET.fire)w*=STREET.fireWin;if(p.plain)w*=1.12;if(p.wide)w+=.011;
   // People get a kinder window than the bots' arithmetic: kindest against rookies, still there against legends.
   if(p.human)return Math.min(.15,Math.max(smother(p)<1?.014:.03,w*p.level.ease));return Math.max(.011,w);}
  // Which shot this is: the stick, your feet and who is in the way decide, not a menu.
  function startShot(p,jam=false){
   const r=toRim(p),sp=hyp(p.vx,p.vz),toward=(p.vx*r.x+p.vz*r.z),m=hyp(p.in.mx,p.in.mz),lean=m>.35?(p.in.mx*r.x+p.in.mz*r.z)/m:0;
   if(!state.cleared){if(p.human)emit('clear-first',{id:p.id});return false;}
   ball.phase=0;
   const wall=foes(p).filter(d=>!down(d)&&segDist(d,p,HOOP)<.7&&hyp(d.x-p.x,d.z-p.z)<r.d),blocked=wall.length>0;
   const rise=p.rate.fin+(p.perk.rise||0)+(p.human?.06:0),reachOut=3.7+1.5*p.rate.fin,
    // A person who jumps at the ring with the ball is going to dunk it: from further out at a run, off two feet right
    // under it. Held low (C), it is a lay-up. The regulars still have to be able to.
    dunk=p.human?!p.in.guard&&!p.post&&p.stam>.05&&p.in.turbo&&toward>2.4&&(jam||r.d<reachOut):r.d<3.4&&r.d>.9&&p.in.turbo&&toward>3.4&&p.stam>.2&&(blocked?rise>.74:rise>.46)&&rnd()<.04+1.6*Math.max(0,p.rate.fin-.36);
   let k='jumper',type='set',extra={};
   if(dunk){k=type='dunk';const st=slamStyle(p,blocked||(near(p)?._d??9)<1.1),slam=clamp(.5+.095*(r.d-.9)+(sp<1.5?.06:0),.56,.9);extra={from:{x:p.x,z:p.z},c:0,...st,slam};p.stam=Math.max(0,p.stam-.12);}
   else if(p.post&&lean>-.45&&r.d<4.6)k=type='hook';
   else if(!p.post&&(r.d<1.5||r.d<3.3&&toward>1.9)){k=type='layup';
    // Lean the stick across the ring and the ball goes up on the far side, away from the man.
    const own=p.x===0?(p.hand>0?-1:1):Math.sign(p.x),side=m>.35&&Math.abs(p.in.mx)>.45?Math.sign(p.in.mx):own;extra={from:{x:p.x,z:p.z},to:{x:clamp(p.x*.45,-.7,.7)+side*(side===own?.14:.5),z:HOOP.z-Math.max(.35,Math.min(.75,Math.abs(p.z-HOOP.z)*.4))}};
    // Somebody square in the way: a long step one side, then the other. A hand near: the ball is cradled past it. Alone: rolled in.
    const d=near(p),dd=d?d._d:9;extra.style=blocked&&r.d>1.7&&dd<2.1?'euro':dd<1.3?'cradle':rnd()<.6&&sp>3?'roll':'glass';if(extra.style==='euro')extra.way=Math.sign((p.x-d.x)*-r.z+(p.z-d.z)*r.x)||1;}
   else if(!p.post&&r.d<5.4&&toward>2&&blocked&&lean>-.2)k=type='floater';
   else type=p.post||lean<-.45&&!(BACK.has(p.recent)&&p.sinceMove<.45)?'fade':BACK.has(p.recent)&&p.sinceMove<.45?'step':sp>2.2||sp>1.5&&!fed(p)||p.sinceMove<.3?'pull':fed(p)?'catch':'set';
   const F=FORMS[p.form],bal=k==='jumper'?balanceOf(p,type):k==='dunk'||k==='layup'?1-.8*Math.min(.35,p.jar):clamp(1-.02*sp,.7,1),keep=k==='floater'?.6:type==='pull'?.4:.3,tired=.03*(1-smooth(.05,.4,p.stam));
   act(p,k,{type,held:true,bal,vx:p.vx*keep,vz:p.vz*keep,...extra});const a=p.act;
   if(type==='fade'){a.vx=-r.x*1.7+p.in.mx*.5;a.vz=-r.z*1.7+p.in.mz*.5;}
   if(k==='jumper'){a.ideal=F.ideal+(type==='fade'?.03:0)+tired;a.lift=F.lift;a.vy=F.vy*lerp(.88,1,smooth(0,.35,p.stam));a.d=a.ideal+.74;}
   else{a.ideal=a.slam?a.slam-LEAD:RELEASE[k];if(a.slam)a.d=a.slam+.44;a.lift=k==='hook'?.18:k==='floater'?.1:0;a.vy=k==='hook'?2.9:3;}
   a.win=windowOf(p,k,contest(p));p.combo=0;p.post=false;emit('gather',{id:p.id,k,type});return true;
  }
  // Straight off a pass, before a dribble: the feet and hands were ready for it.
  const fed=p=>state.time-p.caught<1&&!!lastPasser&&lastPasser!==p.id&&p.hold!=='dead';
  // The harder the finish the more it shows, and the less anybody is in the way of it.
  function slamStyle(p,crowded,lob=false){const f=p.rate.fin+(p.perk.rise||0)+(p.human?.08:0);if(crowded)return {style:rnd()<.5?'two':'hammer'};const list=['one','two','hammer'];if(f>.5)list.push('back','turn','double');if(f>.56)list.push('wheel','cradle');let k=list[rnd()*list.length|0];if(k===p.lastSlam)k=list[(list.indexOf(k)+1)%list.length];if(lob&&k==='one')k='hammer';p.lastSlam=k;return k==='back'?{style:'two',turn:Math.PI}:k==='turn'?{style:'one',turn:TAU}:{style:k};}
  function release(p,auto=false){
   const a=p.act;if(a.done)return;a.done=true;const c=contest(p),w=windowOf(p,a.k,c),err=a.t-a.ideal,z=zoneOf(p),pts=z==='two'?2:1;handBall(p);
   const grade=gradeOf(err,w),over=Math.max(0,Math.abs(err)-w);let q;
   // A perfect release always drops. What a hand in the face does is make the moment smaller (windowOf), never a liar.
   if(grade==='sweet')q=1;
   else q=chance(p,c,a.k,a.type)*lerp(.7,1,smooth(.4,.95,a.bal))*(over<=.045?lerp(1,.8,over/.045):over<=.11?lerp(.62,.34,(over-.045)/.065):Math.max(.04,.2-over));
   const make=rnd()<q,left=err<0;a.tag=grade;p.stats.fga++;if(pts===2)p.stats.twoA++;if(grade==='sweet')p.stats.sweet++;
   // Aim: a make lands inside the ring; a miss is pushed off it, short when rushed and long when held, so the physics
   // then produces rim-outs, back irons and glass rather than a canned miss.
   const dx=HOOP.x-ball.x,dz=HOOP.z-ball.z,D=hyp(dx,dz)||.01,ux=dx/D,uz=dz/D;
   let radial,side;if(make){const k=grade==='sweet'?.03:.085;radial=range(-k,k);side=range(-k,k);}
   else{const bad=clamp(over/.12,0,1.6),m=range(.19,.33)+.09*bad,dir=grade==='sweet'?(rnd()<.5?-1:1):left?-1:1,ang=range(-.8,.8);radial=dir*m*Math.cos(ang);side=m*Math.sin(ang);}
   let tx=HOOP.x+ux*radial-uz*side,tz=HOOP.z+uz*radial+ux*side,apex;
   apex=Math.max(ball.y,HOOP.y)+(a.k==='layup'?.42:a.k==='floater'?.95+.12*D:a.k==='hook'?.6+.2*D:.55+.2*D);
   const vy=Math.sqrt(2*G*(apex-ball.y)),t=vy/G+Math.sqrt(2*(apex-HOOP.y)/G);
   ball.mode='shot';ball.owner=null;ball.last=p.id;ball.vx=(tx-ball.x)/t;ball.vz=(tz-ball.z)/t;ball.vy=vy;
   ball.shot={by:p.id,team:p.team,pts,t:0,flight:t,kind:a.k,type:a.type,tag:grade,make,assist:lastPasser&&lastPasser!==p.id&&state.time-lastPassAt<ASSIST?lastPasser:null,rim:false,c:+c.toFixed(2)};
   emit('shot',{id:p.id,tag:grade,kind:a.k,type:a.type,pts,c:+c.toFixed(2),err:+err.toFixed(3),win:+w.toFixed(3),bal:+a.bal.toFixed(2),tired:p.stam<.25});
  }
  function scored(){const sh=ball.shot,p=byId.get(sh.by),plus=andOne(sh);ball.mode='net';p.hot=(p.hot||0)+1;if(p.hot===STREET.fire)emit('fire',{id:p.id});for(const q of players)if(q.team!==p.team)q.hot=0;state.score[sh.team]+=sh.pts+plus;p.stats.pts+=sh.pts+plus;p.stats.fg++;if(sh.pts===2)p.stats.two++;if(sh.kind==='dunk'||sh.kind==='oop')p.stats.dunk++;
   const as=sh.assist&&byId.get(sh.assist);if(as)as.stats.ast++;
   // Baskets off a pass, one after another, and the whole side starts to bloom: everybody's window is a little wider.
   const was=state.flow[sh.team];if(as){state.flow[sh.team]=Math.min(FLOW,was+1);state.flow[1-sh.team]=Math.max(0,state.flow[1-sh.team]-1);}if(as&&was<FLOW&&state.flow[sh.team]===FLOW)emit('bloom',{team:sh.team});
   emit('score',{id:p.id,team:sh.team,pts:sh.pts,plus,kind:sh.kind,style:sh.style||null,turn:sh.turn||0,tricks:sh.tricks||0,type:sh.type||null,tag:sh.tag,assist:as?.id||null,swish:!sh.rim,score:[...state.score]});ball.shot=null;
   const mine=state.score[sh.team],theirs=state.score[1-sh.team];if(!prac&&mine>=state.target&&(mine-theirs>=STREET.by2||mine>=state.target+STREET.cap)){state.phase='over';state.t=0;state.winner=sh.team;emit('over',{team:sh.team,score:[...state.score]});}
   else{state.phase='made';state.t=0;state.next=STREET.keep||plus?sh.team:1-sh.team;state.five=as?[as.id,p.id]:null;if(prac)state.next=prac.me().team;}
  }

  // ------------------------------------------------------------------ dribble moves
  // A jab: one foot at him and back again, the other never leaves the floor. He has to honour it; then you go, or shoot.
  function jab(p,k){
   const r=toRim(p),f=facing(p),left={x:f.z,z:-f.x},m=hyp(p.in.mx,p.in.mz),b=-p.hand,sd=k==='hesi'||k==='inout'?b:k==='size'?0:-b;let x=m>.3?p.in.mx/m:r.x*.6+left.x*sd*.8,z=m>.3?p.in.mz/m:r.z*.6+left.z*sd*.8;const l=hyp(x,z)||1;x/=l;z/=l;
   p.same=p.recent==='jab'&&p.sinceMove<2?p.same+1:0;p.fake={x,z,t:.2,s:.95*Math.max(.25,1-.35*p.same)};p.stam=Math.max(0,p.stam-.02);act(p,'jab',{x,z});p.recent='jab';p.sinceMove=-.1;p.holdT=.11;emit('move',{id:p.id,k:'jab',combo:1});return true;
  }
  // Both feet down at once: all the speed goes into the floor, you are balanced, and the dribble is spent.
  function jumpStop(p){act(p,'stop');p.hold='dead';p.recent='stop';p.sinceMove=0;p.burst=0;p.post=false;emit('squeak',{id:p.id,stop:true});emit('picked',{id:p.id});return true;}
  // Ask for a screen: the nearest free mate comes and stands in your man's way.
  function askScreen(p){
   if(!state.cleared||ball.owner!==p.id)return false;const d=near(p);if(!d||d._d>4)return false;const q=mates(p).filter(q=>!q.human&&!busy(q)&&!q.bot.screen).sort((a,b)=>hyp(a.x-p.x,a.z-p.z)-hyp(b.x-p.x,b.z-p.z))[0];if(!q)return false;
   const r=toRim(p),px=-r.z,pz=r.x,m=hyp(p.in.mx,p.in.mz);let side=m>.4?Math.sign(p.in.mx*px+p.in.mz*pz):0;if(!side)side=Math.sign((q.x-p.x)*px+(q.z-p.z)*pz)||1;q.bot.cut=null;q.bot.screen={by:p.id,man:d.id,side,t:3.4,st:0};emit('screen-call',{id:p.id,from:q.id});return q;
  }
  function move(p,k){
   if(p.hold&&(!p.act||p.act.k==='catch'||p.act.k==='jab'&&p.act.t>.2))return p.hold==='triple'&&jab(p,k);
   const a0=p.act;if(a0&&!(MOVES.has(a0.k)&&open(a0))&&a0.k!=='catch')return false;if(p.y>.05||p.recover>0)return false;
   // Rhythm: a move that starts as the last one finishes builds the chain. Doing the same thing again fools nobody, and
   // a string of them tires you and leaves the ball out there.
   const rhythm=p.sinceMove<.34,chained=rhythm&&p.recent!=='step',again=p.asked===k&&p.sinceMove<2.2?(p.again||0)+1:0,up=rhythm&&again<3&&CHAIN[p.recent]?.[k];p.asked=k;p.again=again;if(up)k=up;const w=HANDLES[k],f=facing(p),left={x:f.z,z:-f.x},m=hyp(p.in.mx,p.in.mz);
   p.same=up?again*.6:again;p.heat=Math.min(8,p.heat+1);p.combo=chained?Math.min(5,p.combo+1):1;if(p.stam<.06)p.combo=1;p.stam=Math.max(0,p.stam-w.tire*(1+.45*Math.max(0,p.heat-3)));
   const old=p.hand;if(w.swap)p.hand=-old;const ballSide=-p.hand,quick=lerp(.78,1.12,p.rate.hnd)*lerp(.6,1,smooth(0,.25,p.stam));let bx=0,bz=0;
   if(k==='step'||k==='snatch'){const r=toRim(p);bx=-r.x*4.6+left.x*ballSide*w.side;bz=-r.z*4.6+left.z*ballSide*w.side;if(m>.3){bx+=p.in.mx*1.4;bz+=p.in.mz*1.4;}}
   else{const fw=m>.3?{x:p.in.mx,z:p.in.mz}:p.post?toRim(p):f,sd=(w.side<0?-1:1)*ballSide*w.side;bx=left.x*sd+fw.x*w.fwd;bz=left.z*sd+fw.z*w.fwd;if(m>.3&&w.side){bx+=p.in.mx*1.2;bz+=p.in.mz*1.2;}}
   p.vx=p.vx*w.keep+bx*quick;p.vz=p.vz*w.keep+bz*quick;
   // What the man in front sees first: the ball and shoulders going one way, or the feet stopping.
   const bl=hyp(bx,bz),sh=-ballSide;/* always away from where it ends up */p.fake=w.sell?{x:w.fake?left.x*sh:-f.x,z:w.fake?left.z*sh:-f.z,t:ACT[k]*.5,s:w.sell*Math.max(.25,1-.35*p.same)}:null;
   act(p,k,{turn:p.post||k==='half'?Math.PI:TAU,yaw0:p.yaw,dir:-p.hand,bx:bl?bx/bl:f.x,bz:bl?bz/bl:f.z});p.recent=k;p.sinceMove=-ACT[k]*.72;p.post=false;ball.phase=0;emit('move',{id:p.id,k,combo:p.combo});return true;
  }
  // Half-way through, the ball is already somewhere else. Whether the man in front stumbles is decided by where his weight
  // is: running the wrong way, crowding you, off his stance or just back from a reach. Nothing here is a roll of the dice.
  function shake(p,a){
   const w=HANDLES[a.k];if(!w.sell||p.team!==state.offense)return;const d=near(p);if(!d||d._d>2.1||down(d))return;const f=facing(p),front=((d.x-p.x)*f.x+(d.z-p.z)*f.z)/(d._d||1);if(front<-.15)return;
   const go=['hesi','size','dance','lure'].includes(a.k)?{x:f.x,z:f.z}:{x:a.bx,z:a.bz},wrong=clamp(-(d.vx*go.x+d.vz*go.z),0,4.5),crowd=clamp((1.45-d._d)/.75,0,1);
   let q=.28*wrong+.28*crowd*smooth(.3,1.4,wrong)+.1*(p.combo-1)+.9*(p.rate.hnd-d.rate.def)+(p.perk.shake||0)-(d.perk.roots||0)+(d.recover>0?.28:0)+(d.y>.04?.3:0)-(d.guard&&wrong<.8?.2:0);q*=w.sell*Math.max(.35,1-.3*p.same);
   // Right up on you is where ankles go. And a person's handle counts for more than a regular's: it is the fun of it.
   q+=.34*(d.lock||0)*w.sell*Math.max(.4,1-.3*p.same);if(p.human)q=q*.95*(w.chain?1.1:1)+.1*w.sell*Math.max(0,1-.5*p.same)*smooth(2.1,1.5,d._d);
   if(state.time-d.broke<2.4)q*=.55;
   if(q>=(p.human?.88:.94)){const fall=q>=(p.human?1.12:1.32);d.broke=state.time;d.lock=0;act(d,fall?'fall':'stumble',{dx:go.x,dz:go.z,side:Math.sign(go.x*f.z-go.z*f.x)||1});d.vx*=.4;d.vz*=.4;p.stats.brk++;emit('break',{id:d.id,by:p.id,fall,combo:p.combo,q:+q.toFixed(2)});}
   else if(q>.45){d.slow=Math.max(d.slow,.1+.3*q);emit('squeak',{id:d.id});}
  }

  // ------------------------------------------------------------------ passing
  const segDist=(q,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,t=clamp(((q.x-a.x)*dx+(q.z-a.z)*dz)/l,0,1);return hyp(q.x-a.x-dx*t,q.z-a.z-dz*t);};
  function passRisk(p,q){let r=0;const L=hyp(q.x-p.x,q.z-p.z);for(const d of foes(p)){if(down(d))continue;const s=segDist(d,p,q),from=hyp(d.x-p.x,d.z-p.z);if(from<.7&&L>2)continue;r=Math.max(r,clamp((1.05-s)/.75,0,1));}return r;}
  // Is he there for a lob? Running at the ring, or free beside it with room to jump, and nobody between him and the iron.
  function lobOn(p,q){
   if(!state.cleared||!q||q===p||down(q)||busy(q)||q.y>.05||q.stam<.1)return 0;const r=toRim(q),D=hyp(q.x-p.x,q.z-p.z),go=q.vx*r.x+q.vz*r.z;if(r.d>5.6||r.d<.75||D<1.9||D>10||q.z>HOOP.z+.2)return 0;if(go<1.5&&!(r.d<2.6&&go>-1))return 0;
   const f=q.rate.fin+(q.human?.14:0);if(f<.38)return 0;let room=3;for(const d of foes(q)){if(down(d))continue;room=Math.min(room,segDist(d,q,HOOP)+(rimDist(d.x,d.z)>r.d?.6:0));}if(room<.62)return 0;
   return clamp(.5+.22*(room-.8)+.5*(f-.5)-.03*Math.max(0,D-5)+(go>3?.12:0),.1,1);}
  // How it is thrown follows from where everybody is: past a hand it is bounced, over one it goes high, to the side on the
  // move it goes round the back, and to somebody right there it is just dropped off.
  function passKind(p,q,D,risk){const f=facing(p),dx=(q.x-p.x)/D,dz=(q.z-p.z)/D,cos=dx*f.x+dz*f.z,hnd=p.rate.hnd+(p.perk.vision||0)+(p.human?.1:0),sp=hyp(p.vx,p.vz);
   if(p.y>.05)return 'drop';if(D<2.3)return 'drop';if(cos<.45&&hnd>.55&&D<8&&(sp>1.6||p.act&&MOVES.has(p.act.k)))return cos<-.35?'over':'behind';if(risk>.2&&D<6.5)return 'bounce';if(D>7.2||risk>.45)return 'over';if(Math.abs(cos)<.6&&hnd>.62)return 'look';return rimDist(q.x,q.z)<3&&D<6?'bounce':'chest';}
  function throwPass(p,q,o={}){
   if(!q)return false;const lob=o.check?0:lobOn(p,q);if(o.lob&&!lob)return false;if(lob&&o.lob!==false)return throwLob(p,q);
   const D=hyp(q.x-p.x,q.z-p.z)||.01,k=o.check?'chest':passKind(p,q,D,passRisk(p,q)),sp=lerp(9.5,13,clamp(D/9,0,1))*(k==='bounce'?.92:k==='over'?.95:1),t=Math.max(.16,D/sp),keep=p.act&&p.act.k!=='pass'?p.yaw:null;
   act(p,'pass',{to:q.id,style:k});p.hold=null;p.post=false;handBall(p);const tx=q.x+q.vx*t*.85,tz=q.z+q.vz*t*.85,y0=k==='over'?2.15:k==='drop'?1.15:k==='behind'?1:1.3,ty=k==='bounce'?1:1.25;ball.y=p.y+y0;
   ball.mode='pass';ball.owner=null;ball.last=p.id;ball.vx=(tx-ball.x)/t;ball.vz=(tz-ball.z)/t;ball.vy=(ty-ball.y)/t+G*t/2;ball.pass={by:p.id,to:q.id,t:0,d:t,kind:k,tried:{}};
   if(k==='bounce'){const a=t*.58,b=t-a;ball.vy=(BALL-ball.y)/a+G*a/2;ball.pass.up=(ty-BALL)/b+G*b/2;}
   // A no-look or a ball round the back leaves the eyes where they were: that is the point of it.
   if(k!=='behind'&&k!=='look')p.yaw=Math.atan2(q.x-p.x,q.z-p.z);
   lastPasser=p.id;lastPassAt=state.time+t;emit('pass',{id:p.id,to:q.id,k});
   // Pass and go: the one who gave it up runs at the ring while his man is still looking at the ball.
   if(!p.human&&state.phase==='live'&&state.cleared&&!o.check&&toRim(p).d>3&&rnd()<.5)p.bot.cut={side:Math.sign(p.x-q.x)||1,t:1.7,give:true};
   return true;
  }
  // Up to the iron, and he goes and gets it. The meeting point is in front of the ring; the ball is timed to his jump.
  function throwLob(p,q){
   const side=Math.sign(q.x-HOOP.x)||1,to={x:HOOP.x+side*Math.min(.3,Math.abs(q.x)*.3),z:HOOP.z-.55},D=hyp(q.x-to.x,q.z-to.z),t=clamp(OOP.meet+Math.max(0,D-1.9)/5.6+.1,.62,1.2),far=hyp(q.x-p.x,q.z-p.z),d=near(p),rush=d&&d._d<1.1?.16:0,off=Math.abs(gauss())*(.1+.02*far+rush)*(1.25-(p.rate.hnd+(p.perk.vision||0)));
   act(p,'pass',{to:q.id,style:'lob'});p.hold=null;p.post=false;handBall(p);ball.y=p.y+1.9;p.yaw=Math.atan2(to.x-p.x,to.z-p.z);const an=range(0,TAU),y=3.12;
   ball.mode='pass';ball.owner=null;ball.last=p.id;ball.vx=(to.x+Math.cos(an)*off-ball.x)/t;ball.vz=(to.z-Math.abs(Math.sin(an))*off-ball.z)/t;ball.vy=(y-ball.y)/t+G*t/2;
   ball.pass={by:p.id,to:q.id,t:0,d:t,kind:'lob',lob:true,at:to,off,tried:{}};q.bot.cut=null;q.bot.screen=null;q.call=0;lastPasser=p.id;lastPassAt=state.time+t;emit('pass',{id:p.id,to:q.id,k:'lob'});return true;
  }
  // The man a lob is meant for: his run, his jump and his hands are the pass's business until he has it.
  function meetLob(){
   const L=ball.pass,q=byId.get(L.to);if(down(q)){L.lob=false;L.late=true;return;}
   const left=L.d-L.t,jumping=q.act?.k==='oop';if(!jumping){if(busy(q))q.act=null;steer(q,L.at.x,L.at.z-.2,{turbo:true,stop:.3,full:true});q.in.guard=false;
    if(left<=OOP.meet){const d=near(q);act(q,'oop',{type:'oop',slam:OOP.slam,...slamStyle(q,d&&d._d<.9,true),from:{x:q.x,z:q.z},at:{x:L.at.x,z:L.at.z-.06},ideal:OOP.slam,win:.05,bal:1,held:true});q.hold=null;q.post=q.set=q.box=false;q.plant=0;q.stam=Math.max(0,q.stam-.1);}}
  }
  function takeLob(){
   const L=ball.pass,q=byId.get(L.to),d=hyp(ball.x-q.x,ball.y-(q.y+2.15),ball.z-q.z);
   if(q.act?.k==='oop'&&L.t>=L.d-.02&&d<.95&&L.off<.42){ball.owner=q.id;ball.mode='drib';ball.pass=null;ball.vx=ball.vy=ball.vz=0;ball.last=q.id;state.handler=q.id;q.act.t=Math.max(q.act.t,OOP.meet);q.act.got=q.act.t;q.hold=null;q.caught=state.time;q.bot.plan=null;emit('catch',{id:q.id,how:'lob'});}
   else if(L.t>L.d+.06){ball.mode='loose';ball.pass=null;if(q.act?.k==='oop')q.act.done=true;emit('lob-off',{id:q.id,by:L.by});}
  }
  // Send somebody to the ring: the mate with the clearest road there. He steps away first, then goes.
  function askCut(p){if(!state.cleared||ball.owner!==p.id)return false;let best=null,bs=-9;for(const q of mates(p)){if(q.human||busy(q)||down(q)||q.bot.cut)continue;const v=Math.min(2,lane(q))-.12*rimDist(q.x,q.z)+q.rate.fin+.2*lobOn(p,q);if(v>bs){bs=v;best=q;}}if(!best)return false;best.bot.screen=null;best.bot.cut={side:Math.sign(best.x)||1,t:2.1,fake:.2,sent:true};best.call=1.2;emit('cut',{id:best.id,by:p.id});return best;}
  function pickTarget(p){const m=hyp(p.in.mx,p.in.mz);let best=null,bs=-1e9;for(const q of mates(p)){if(down(q))continue;const dx=q.x-p.x,dz=q.z-p.z,d=hyp(dx,dz)||1,dir=m>.25?(dx*p.in.mx+dz*p.in.mz)/d/m:.3;const s=dir*2.2-passRisk(p,q)*.6+(q.call>0?.6:0)+(lobOn(p,q)?.9:0)-d*.02;if(s>bs){bs=s;best=q;}}return best;}

  // ------------------------------------------------------------------ defence
  function reach(p){if(p.soft||busy(p)||p.recover>0||p.y>.05)return false;act(p,'reach');p.recover=p.human?.46:.62;emit('reach',{id:p.id});return true;}
  // How far out the ball is, for a hand coming from `p`: the middle of a crossover in front of you is the time to go.
  function exposed(p,h){
   const f=facing(h),left={x:f.z,z:-f.x},d=hyp(p.x-h.x,p.z-h.z)||1,sideOf=((p.x-h.x)*left.x+(p.z-h.z)*left.z)/d,front=((p.x-h.x)*f.x+(p.z-h.z)*f.z)/d,a=h.act,ballSide=-h.hand;
   let q=.05+(sideOf*ballSide>.25?.12:-.03)+.035*Math.max(0,h.heat-2)+(hyp(h.vx,h.vz)<.6?.02:0);
   if(a&&MOVES.has(a.k)){const mid=1-Math.abs(2*clamp(a.t/a.d,0,1)-1),w=HANDLES[a.k];q+=w.open*smooth(.25,.8,mid)*(a.k==='behind'||a.k==='spin'?(front<0?3:1):front>.2?1.25:.5);}
   if(h.hold&&!a)q=h.hold==='dead'&&front>0?.1:.04;if(h.post)q*=front>0?1.3:.35;
   if(a&&SHOOT.has(a.k))q*=a.t<.2?.8:.2;if(a?.k==='pump')q+=.05;return q;
  }
  function swipe(p){
   const h=holder();if(!h||h.team===p.team||down(h))return;const d=hyp(ball.x-p.x,ball.z-p.z);if(d>(p.human?1.32:1.08))return;
   // People get a kinder hand: a reach at a ball that is out there comes away with it more often than not.
   const kind=p.human?.11+.6*exposed(p,h)+.06*(p.lock||0):0;
   if(rnd()<clamp(kind+exposed(p,h)+.34*(p.rate.def-h.rate.hnd)+(p.perk.hands||0),.015,.82)){p.stats.stl++;h.stats.tov++;p.recover=.15;emit('steal',{id:p.id,from:h.id});h.act=null;
    if(rnd()<(p.human?.75:.45)){give(p,'steal');}else{const a=Math.atan2(p.x-h.x,p.z-h.z)+range(-.9,.9);loose(Math.sin(a)*3.2,1.6,Math.cos(a)*3.2,p.id);ball.stolen=p.id;}}
   else{p.slow=Math.max(p.slow,.36);reachIn(p,h);}
  }
  function jump(p){if(p.soft||p.y>.01||busy(p)||p.recover>.3)return false;p.vy=3.55+.35*p.rate.reb;p.act={k:'hop',t:0,d:.2};p.tried=false;p.stam=Math.max(0,p.stam-.05);emit('jump',{id:p.id});lunge(p);return true;}
  // A hand at a pass going by: a defender who reads it can take it. Shots are stopped only by touching them (paws).
  function handsOn(p){
   if(down(p))return;const h=holder(),up=p.y>.1,top=p.y+(up?2.45:p.hands>.5||p.guard?2.2:1.95);
   if(ball.mode==='pass'&&ball.pass&&byId.get(ball.pass.by).team!==p.team&&!ball.pass.tried[p.id]&&!p.soft){const d=hyp(ball.x-p.x,ball.z-p.z);if(d<.62+airReach(p)*.5&&ball.y<top&&ball.pass.t>.05){ball.pass.tried[p.id]=true;if(rnd()<(ball.pass.kind==='bounce'?-.08:0)+.3+.45*p.rate.def+(p.perk.hands||0)-(byId.get(ball.pass.by).perk.vision||0)){const by=ball.pass.by;byId.get(by).stats.tov++;p.stats.stl++;emit('steal',{id:p.id,from:by,pass:true});if(rnd()<.6)give(p,'steal');else loose(ball.vx*.25+range(-1.5,1.5),2,ball.vz*.25+range(-1.5,1.5),p.id);}}}
  }

  // ------------------------------------------------------------------ the ball magnet
  // Bodies are drawn to the ball. A jump near a loose ball, a rebound, a pass or a shot goes towards where the ball will
  // be when it can be reached (the lunge); up there the body steers a little more towards it (drift) and the hands reach
  // further (reach); a jump at a shooter drifts at his release, stopping an arm short of him, so a block is still a hand
  // that gets there (paws); on the floor a loose ball or a pass in its last steps bends your run into it (pull).
  // People get more of it than bots: it is there so that your own jump feels like it was meant for the ball.
  const mag=(p,k)=>MAGNET[k][p.human?'human':'bot'];
  // Where the ball goes from here, if nothing gets in its way: the floor bounces it, nothing else does. Once a tick.
  let pathTick=-1;const pathPts=[];
  function ballPath(){
   if(pathTick===state.tick)return pathPts;pathTick=state.tick;pathPts.length=0;let x=ball.x,y=ball.y,z=ball.z,vx=ball.vx,vy=ball.vy,vz=ball.vz;const h=1/30;
   for(let i=1;i<=36;i++){vy-=G*h;x+=vx*h;y+=vy*h;z+=vz*h;if(y<BALL&&vy<0){y=BALL;vy=-vy*.74;vx*=.86;vz*=.86;}pathPts.push({t:i*h,x,y,z,vy});}
   return pathPts;
  }
  const airReach=p=>p.y>.05?mag(p,'reach'):0;
  // What a jump by `p` (going up at vy0, or already up) would go for: {x,z,t,kind,air,max} or nothing.
  function magnetOf(p,vy0){
   if(state.phase!=='live'||down(p)||ball.owner===p.id)return null;
   const h=holder(),y0=p.y,vy=vy0??(p.y>.02?p.vy:3.55+.35*p.rate.reb),air=Math.max(.2,(vy+Math.sqrt(Math.max(0,vy*vy+2*G*y0)))/G);
   if(h){if(h.team===p.team||!SHOOT.has(h.act?.k)||h.act.done)return null;
    // At the shooter: where the ball leaves his hand, an arm's length short of his body.
    const a=h.act,d=hyp(h.x-p.x,h.z-p.z);if(d>2.6)return null;const t=clamp((a.ideal||RELEASE[a.k]||.5)-a.t,.12,air*.6),r=toRim(h),rx=h.x+h.vx*t+r.x*.25,rz=h.z+h.vz*t+r.z*.25,ux=rx-p.x,uz=rz-p.z,l=hyp(ux,uz)||1,stop=Math.min(l,.62);
    return {x:rx-ux/l*stop,z:rz-uz/l*stop,t,kind:'block',air,max:mag(p,'block')};}
   let kind=null;
   if(ball.mode==='loose'||ball.mode==='shot'&&ball.shot?.rim)kind='board';
   else if(ball.mode==='shot'&&ball.shot&&!ball.shot.blocked&&!ball.shot.rim&&ball.shot.team!==p.team)kind='shot';
   else if(ball.mode==='pass'&&ball.pass&&!ball.pass.check&&!ball.pass.lob&&(ball.pass.to===p.id||byId.get(ball.pass.by)?.team!==p.team))kind='pass';
   if(!kind)return null;const far=mag(p,'see');if(hyp(ball.x-p.x,ball.z-p.z)>far+4)return null;
   const top=2.2+.12*p.rate.reb+(p.perk.boards||0)+mag(p,'reach');let best=null,bm=.45;
   for(const q of ballPath()){if(q.t>air)break;if(kind==='shot'&&q.vy<=0)break;/* a shot only on its way up: coming down it is the ring's */
    if(hyp(q.x-p.x,q.z-p.z)>far)continue;const jy=y0+vy*q.t-.5*G*q.t*q.t,miss=Math.max(0,q.y-(jy+top))+Math.max(0,jy+.7-q.y);
    if(miss===0){best=q;break;}if(miss<bm){bm=miss;best=q;}}
   return best&&{x:best.x,z:best.z,t:best.t,kind,air,max:mag(p,'lunge')};
  }
  // Off the floor: the jump goes where the ball will be. You keep what you brought; the lunge and the drift after it add
  // up to `max` metres between them (`p.magLeft`, spent as they go).
  function lunge(p){
   const g=magnetOf(p,p.vy);p.mag=null;p.magLeft=mag(p,'lunge')*.5;if(!g)return;p.magLeft=g.max;const dx=g.x-p.x,dz=g.z-p.z,d=hyp(dx,dz);if(d<.12)return;
   const ux=dx/d,uz=dz/d,wx=-uz,wz=ux,va=p.vx*ux+p.vz*uz,cap=g.max/g.air,want=Math.max(0,d-(g.kind==='block'?0:.28))/Math.max(g.t,.2);
   const along=clamp(want,va-cap*.6,va+cap),side=(p.vx*wx+p.vz*wz)*(1-(p.human?.75:.45));let vx=ux*along+wx*side,vz=uz*along+wz*side;const v=hyp(vx,vz);if(v>7.5){vx*=7.5/v;vz*=7.5/v;}
   const moved=hyp(vx-p.vx,vz-p.vz)*g.air;if(moved>p.magLeft){const q=p.magLeft/moved;vx=p.vx+(vx-p.vx)*q;vz=p.vz+(vz-p.vz)*q;}p.magLeft=Math.max(0,p.magLeft-moved);p.vx=vx;p.vz=vz;p.mag={x:g.x,z:g.z,kind:g.kind};if(moved>.25)emit('lunge',{id:p.id,kind:g.kind,x:+g.x.toFixed(2),z:+g.z.toFixed(2)});
  }
  // In the air: a little steering towards it (a block jump less, so the hand still has to get there).
  function drift(p,dt){
   if(p.y<=.02||down(p)||ball.owner===p.id||SHOOT.has(p.act?.k)||!(p.magLeft>0))return;const g=magnetOf(p);if(!g)return;const dx=g.x-p.x,dz=g.z-p.z,d=hyp(dx,dz);if(d<.15)return;
   const rem=Math.max(.15,g.t),gx=dx/rem-p.vx,gz=dz/rem-p.vz,l=hyp(gx,gz),k=l>1e-5?Math.min(1,mag(p,'drift')*(g.kind==='block'?g.max/mag(p,'lunge'):1)*dt/l):0,air=(p.vy+Math.sqrt(Math.max(0,p.vy*p.vy+2*G*p.y)))/G;
   p.magLeft-=k*l*air;p.vx+=gx*k;p.vz+=gz*k;
  }
  // On the floor: a loose ball or a pass close by bends your run into it. Returns the stick it leaves you, or nothing.
  function pull(p,mx,mz,m){
   p.pulled=false;if(p.y<=.02&&p.vy<=0)p.magLeft=0;/* down again: the jump's magnet is spent */if(state.phase!=='live'||p.y>.02||ball.owner===p.id||down(p)||p.set||p.box||p.lock>.3||busy(p)&&p.act.k!=='reach')return null;
   let tx,tz;const ps=ball.mode==='pass'&&ball.pass;
   if(ps&&ps.to===p.id&&!ps.lob&&!ps.check&&ps.t>ps.d*.35){tx=ball.x+ball.vx*.12;tz=ball.z+ball.vz*.12;}
   else if((ball.mode==='loose'||ball.mode==='shot'&&ball.shot?.rim)&&ball.y<3.3){tx=ball.x+ball.vx*.15;tz=ball.z+ball.vz*.15;}
   else return null;
   const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz);if(d>MAGNET.near||d<.18)return null;const ux=dx/d,uz=dz/d;
   // You have to be going for it (or standing): running away from the ball is never undone.
   if(m>.15&&(mx*ux+mz*uz)/m<.3)return null;const k=mag(p,'pull')*smooth(MAGNET.near,MAGNET.near*.5,d);if(k<.02)return null;
   const sx=m>.15?mx/m:ux,sz=m>.15?mz/m:uz,bx=lerp(sx,ux,k),bz=lerp(sz,uz,k),bl=hyp(bx,bz)||1,nm=Math.max(m,p.human?.5*k/mag(p,'pull'):0);
   if(nm<.05)return null;p.pulled=true;return {x:bx/bl*nm,z:bz/bl*nm,m:nm};
  }

  // ------------------------------------------------------------------ hands and bodies in the ball's way
  // A defender's hand is a real point that moves no faster than a hand can. A block is that hand (or a body) touching the
  // ball: then it cannot go in. Nothing about it is a roll of the dice; getting there in time is the whole skill.
  const SHOULDER=1.47,ARM=.72,PAW=.1,TRUNK=[.08,1.45,.21];
  function paws(dt){
   for(const p of players){
    const own=ball.owner===p.id,def=p.team!==state.offense,h=holder(),shooting=h&&h.team!==p.team&&SHOOT.has(h.act?.k)&&!h.act.done,flying=(ball.mode==='shot'&&ball.shot&&!ball.shot.blocked&&ball.shot.team!==p.team)||ball.mode==='pass'&&ball.pass&&byId.get(ball.pass.by)?.team!==p.team,
     bd=hyp(ball.x-p.x,ball.z-p.z),up=state.phase==='live'&&def&&!own&&!down(p)&&(p.hands>.5||p.lock>.3||p.y>.08||(shooting||flying)&&bd<1.6&&p.hands>.2);
    if(!up){p.paw=p.aim=null;continue;}
    const f=facing(p),left={x:f.z,z:-f.x},side=((ball.x-p.x)*left.x+(ball.z-p.z)*left.z)>=0?1:-1,sx=p.x+left.x*side*.19,sy=p.y+SHOULDER,sz=p.z+left.z*side*.19;
    let tx,ty,tz;
    const high=shooting?ball.y>h.y+1.75:flying;
    // Nobody reads a release exactly: a bot's hand goes for where it guesses the ball will be, a good defender's closer.
    if(high&&!p.aim)p.aim=p.human?aimOf(p,(.62-.26*p.rate.def)*jumpTiming(p),(.26-.14*p.rate.def)*jumpTiming(p)):[range(-1,1)*(.3-.2*p.rate.def),range(-.2,.35)*(.36-.22*p.rate.def),range(-1,1)*(.3-.2*p.rate.def)];if(!high)p.aim=null;
    if(high&&bd<2.2){const o=p.aim;tx=ball.x+ball.vx*.05+o[0];ty=ball.y+ball.vy*.05+.04+o[1];tz=ball.z+ball.vz*.05+o[2];
     // Feet on the floor (and every bot), the hand goes straight up between the ball and the ring rather than swiping:
     // what it touches is what the shooter put into it. A person in the air reaches for the ball; so does anyone at a pass.
     if(!(p.human&&p.y>.08)&&ball.mode!=='pass'){const hx=tx-sx,hz=tz-sz,l=hyp(hx,hz),k=l>.32?.32/l:1;tx=sx+hx*k;tz=sz+hz*k;ty=Math.max(ty,sy+ARM);}}
    else{const l=bd||1;tx=sx+(ball.x-p.x)/l*.24;ty=sy+.64;tz=sz+(ball.z-p.z)/l*.24;}
    let dx=tx-sx,dy=ty-sy,dz=tz-sz;const d=hyp(dx,dy,dz);if(d>ARM){dx*=ARM/d;dy*=ARM/d;dz*=ARM/d;}
    const w=p.paw||[sx+left.x*side*.1,sy-.55,sz+left.z*side*.1],ox=w[0],oy=w[1],oz=w[2],gx=sx+dx-ox,gy=sy+dy-oy,gz=sz+dz-oz,g=hyp(gx,gy,gz),v=(p.human?6.5:5.5)+2.5*p.rate.def,k=g>1e-5?Math.min(1,v*dt/g):0;
    // The hand rides on the body: it goes where the shoulder goes, and then reaches.
    p.paw=[ox+gx*k+(p.vx*dt)*(1-k),oy+gy*k+(p.vy||0)*dt*(1-k),oz+gz*k+(p.vz*dt)*(1-k)];p.pawV=[(p.paw[0]-ox)/dt,(p.paw[1]-oy)/dt,(p.paw[2]-oz)/dt];
    if(hyp(p.paw[0]-sx,p.paw[1]-sy,p.paw[2]-sz)>ARM+.02){const e=hyp(p.paw[0]-sx,p.paw[1]-sy,p.paw[2]-sz),q=ARM/e;p.paw=[sx+(p.paw[0]-sx)*q,sy+(p.paw[1]-sy)*q,sz+(p.paw[2]-sz)*q];}
   }
  }
  // A person's hand is only as good as the jump under it. Up and still rising, or hanging at the top, as the ball leaves:
  // the hand goes where you meant. Already on the way down (jumped early), or still on the floor (late): it wanders.
  // Holding Shift gets you there; the timing is still yours. HUG.k sets how much a bad jump costs.
  const HUG={k:5.2,floor:2.4,best:.06,gap:.8};
  function jumpTiming(p){if(p.y<.08)return HUG.floor;const tp=(p.vy||0)/G;return 1+HUG.k*Math.abs(tp-HUG.best);}
  function aimOf(p,h,v){return [range(-1,1)*h,range(-.1,.3)*v,range(-1,1)*h];}
  // Got a hand on it. A shot is dead from here; where the ball goes is the hand's speed and the angle it met it at.
  function swat(p,inHand){
   const w=p.paw,v=p.pawV||[0,0,0],sh=ball.shot,s=inHand?holder():byId.get(sh?.by),fb=bodiedFirst(s);let nx=ball.x-w[0],ny=ball.y-w[1],nz=ball.z-w[2];const d=hyp(nx,ny,nz)||1;nx/=d;ny/=d;nz/=d;
   ball.x=w[0]+nx*(BALL+PAW);ball.y=w[1]+ny*(BALL+PAW);ball.z=w[2]+nz*(BALL+PAW);
   if(inHand){const a=s.act;s.stats.fga++;a.done=true;if(a.k==='dunk'||a.k==='oop')s.hang=0;ball.vx=s.vx*.4;ball.vy=Math.max(0,s.vy||0)*.4;ball.vz=s.vz*.4;}
   const rv=(ball.vx-v[0])*nx+(ball.vy-v[1])*ny+(ball.vz-v[2])*nz;if(rv<0){ball.vx-=1.45*rv*nx;ball.vy-=1.45*rv*ny;ball.vz-=1.45*rv*nz;}
   ball.vx+=v[0]*.55+nx*1.2;ball.vy+=v[1]*.4+ny*.8;ball.vz+=v[2]*.55+nz*1.2;
   {const sp=hyp(ball.vx,ball.vy,ball.vz),cap=7.5;if(sp>cap){ball.vx*=cap/sp;ball.vy*=cap/sp;ball.vz*=cap/sp;}}
   const hard=hyp(v[0],v[1],v[2])>3.2;loose(ball.vx,ball.vy,ball.vz,p.id);ball.shot={by:s.id,team:s.team,blocked:true};if(!fb)p.stats.blk++;p.tried=true;emit('block',{id:p.id,from:s.id,hard,hand:inHand?1:0,foul:fb?1:0});if(fb)foul('block',fb,s);
  }
  // A green can be blocked, but only by somebody who jumped: a hand or body off the floor that really meets the ball.
  const air=p=>p.y>.05;
  function touches(inHand){
   if(state.phase!=='live')return false;
   for(const p of players){const w=p.paw;if(!w||p.soft)continue;if(hyp(ball.x-w[0],ball.y-w[1],ball.z-w[2])>BALL+PAW)continue;
    // In his hands it is his until it is up past his head, and a hand coming at it from below or the side only meets his fingers.
    if(inHand){const h=holder(),r=h&&toRim(h);if(h&&h.team!==p.team&&SHOOT.has(h.act?.k)&&!h.act.done&&air(p)&&ball.y>h.y+1.75&&w[1]>p.y+SHOULDER+.2&&w[1]>ball.y-.02&&(p.x-h.x)*r.x+(p.z-h.z)*r.z>-.15){swat(p,true);return true;}else if(h&&h.team!==p.team&&SHOOT.has(h.act?.k)&&!h.act.done&&handFoul(p,h))return true;}
    else if(ball.mode==='shot'&&ball.shot&&!ball.shot.blocked&&(ball.shot.tag!=='sweet'||air(p))&&ball.shot.team!==p.team&&!ball.shot.rim){swat(p,false);return true;}
    else if(ball.mode==='pass'&&ball.pass&&byId.get(ball.pass.by).team!==p.team&&!ball.pass.tried[p.id]){ball.pass.tried[p.id]=true;const v=p.pawV||[0,0,0],nx=ball.x-w[0],nz=ball.z-w[2],l=hyp(nx,nz)||1;emit('tip',{id:p.id,from:ball.pass.by});loose(ball.vx*.3+nx/l*1.5+v[0]*.4,Math.max(1,ball.vy*.3+1),ball.vz*.3+nz/l*1.5+v[2]*.4,p.id);return true;}}
   return false;
  }
  // The trunk and head as one upright capsule; arms are the hands above. A ball meets it and comes off it.
  function bodies(){
   for(const p of players){
    if(p.act?.k==='fall'||ball.owner===p.id)continue;
    const sh=ball.mode==='shot'&&ball.shot,ps=ball.mode==='pass'&&ball.pass;
    if(sh&&sh.by===p.id&&sh.t<.45)continue;if(sh&&sh.tag==='sweet'&&!sh.blocked&&!air(p))continue;/* a green goes through anybody on the floor */if(ps&&(ps.by===p.id&&ps.t<.25||ps.to===p.id||byId.get(ps.by).team===p.team))continue;
    const y=clamp(ball.y,p.y+TRUNK[0],p.y+TRUNK[1]),dx=ball.x-p.x,dy=ball.y-y,dz=ball.z-p.z,d=hyp(dx,dy,dz),R=TRUNK[2]+BALL;if(d>=R||d<1e-6)continue;
    const nx=dx/d,ny=dy/d,nz=dz/d;ball.x=p.x+nx*R;ball.y=y+ny*R;ball.z=p.z+nz*R;const rv=(ball.vx-p.vx)*nx+(ball.vy-(p.vy||0))*ny+(ball.vz-p.vz)*nz;if(rv>=0)continue;
    ball.vx-=1.4*rv*nx;ball.vy-=1.4*rv*ny;ball.vz-=1.4*rv*nz;ball.vx=lerp(ball.vx,p.vx,.25);ball.vz=lerp(ball.vz,p.vz,.25);
    if(state.phase==='live'&&sh&&!sh.blocked){const s=byId.get(sh.by);ball.shot={by:sh.by,team:sh.team,blocked:true};ball.mode='loose';if(s.team!==p.team){p.stats.blk++;emit('block',{id:p.id,from:s.id,body:1});}}
    else if(state.phase==='live'&&ps){emit('tip',{id:p.id,from:ps.by,body:1});loose(ball.vx,ball.vy,ball.vz,p.id);}
    if(-rv>1.6)emit('thud',{id:p.id,v:+(-rv).toFixed(1)});
   }
  }

  // ------------------------------------------------------------------ the ball in flight: ring, glass, floor, net
  function collide(h,quiet){
   // Glass.
   {const qx=clamp(ball.x,-BOARD.hw,BOARD.hw),qy=clamp(ball.y,BOARD.y0,BOARD.y1),qz=clamp(ball.z,BOARD.z,BOARD.z+BOARD.t),dx=ball.x-qx,dy=ball.y-qy,dz=ball.z-qz,d=hyp(dx,dy,dz);
    if(d<BALL){const n=d>1e-6?[dx/d,dy/d,dz/d]:[0,0,-1],vn=ball.vx*n[0]+ball.vy*n[1]+ball.vz*n[2];ball.x=qx+n[0]*BALL;ball.y=qy+n[1]*BALL;ball.z=qz+n[2]*BALL;if(vn<0){const e=1.64;ball.vx-=e*vn*n[0];ball.vy-=e*vn*n[1];ball.vz-=e*vn*n[2];if(!quiet&&vn<-.5)emit('board',{v:+(-vn).toFixed(1)});if(ball.shot)ball.shot.rim=true;}}}
   // Ring: nearest point on the circle.
   {const dx=ball.x-HOOP.x,dz=ball.z-HOOP.z,l=hyp(dx,dz);if(l>1e-5){const qx=HOOP.x+dx/l*HOOP.r,qz=HOOP.z+dz/l*HOOP.r,ex=ball.x-qx,ey=ball.y-HOOP.y,ez=ball.z-qz,d=hyp(ex,ey,ez),R=BALL+.01;
    if(d<R&&d>1e-6){const n=[ex/d,ey/d,ez/d],vn=ball.vx*n[0]+ball.vy*n[1]+ball.vz*n[2];ball.x=qx+n[0]*R;ball.y=HOOP.y+n[1]*R;ball.z=qz+n[2]*R;if(vn<0){const e=1.52;ball.vx-=e*vn*n[0];ball.vy-=e*vn*n[1];ball.vz-=e*vn*n[2];ball.vx*=.97;ball.vz*=.97;if(!quiet&&vn<-.6)emit('rim',{v:+(-vn).toFixed(1)});if(ball.shot)ball.shot.rim=true;}}}}
   // The bracket between ring and glass keeps a ball from sitting behind the ring.
   if(Math.abs(ball.x)<.1&&ball.z>HOOP.z+HOOP.r&&ball.z<BOARD.z&&Math.abs(ball.y-HOOP.y)<BALL&&ball.vy<0){ball.vy=Math.abs(ball.vy)*.5+.4;ball.vz-=.9;ball.vx+=.3;ball.y=HOOP.y+BALL;}
  }
  function flight(dt){
   const n=4,h=dt/n;
   for(let i=0;i<n;i++){
    const py=ball.y;ball.vy-=G*h;ball.x+=ball.vx*h;ball.y+=ball.vy*h;ball.z+=ball.vz*h;
    if(ball.y>2.4&&ball.y<4.3&&Math.abs(ball.x)<1.3&&ball.z>-2.4&&ball.z<-.9&&ball.mode!=='net')collide(h);
    if(ball.mode!=='net'&&!touches(false))bodies();
    const l=hyp(ball.x-HOOP.x,ball.z-HOOP.z);
    // Down through the ring.
    if(py>=HOOP.y&&ball.y<HOOP.y&&ball.vy<0&&l<HOOP.r-.02&&ball.mode!=='net'&&ball.mode!=='pass'){
     emit('net',{v:+(-ball.vy).toFixed(1),swish:!ball.shot?.rim});
     if(ball.shot&&!ball.shot.blocked&&state.phase==='live')scored();else if(state.phase==='live'){ball.mode='loose';ball.shot=null;/* a stuffed ball that falls through counts for nobody, and is anybody's */}else ball.mode='net';}
    // Inside the net it is slowed and drawn to the middle.
    if(ball.mode==='net'&&ball.y<HOOP.y&&ball.y>HOOP.y-.42&&l<.3){const k=Math.exp(-9*h);ball.vx*=k;ball.vz*=k;ball.x+=(HOOP.x-ball.x)*6*h;ball.z+=(HOOP.z-ball.z)*6*h;if(ball.vy<-2.6)ball.vy+=(-2.6-ball.vy)*(1-Math.exp(-16*h));}
    if(ball.y<BALL&&ball.vy<0&&ball.pass?.up){ball.y=BALL;emit('bounce',{v:3});ball.vy=ball.pass.up;ball.pass.up=0;}
    else if(ball.y<BALL&&ball.vy<0){ball.y=BALL;const v=-ball.vy;ball.vy=v*.74;ball.vx*=.86;ball.vz*=.86;if(v>.7)emit('bounce',{v:+v.toFixed(1)});else{ball.vy=0;ball.vx*=.97;ball.vz*=.97;}
     if(ball.pass)ball.pass.late=true;}
    // The stanchion and the fence round the court.
    if(ball.z>2.1){ball.z=2.1;ball.vz=-Math.abs(ball.vz)*.4;}if(ball.z<-COURT.len-3.2){ball.z=-COURT.len-3.2;ball.vz=Math.abs(ball.vz)*.4;}if(Math.abs(ball.x)>COURT.hw+1.5){ball.x=Math.sign(ball.x)*(COURT.hw+1.5);ball.vx*=-.4;}
   }
   ball.spin+=hyp(ball.vx,ball.vz)*dt;
  }
  // Where a loose ball or a miss comes back to head height.
  function landing(y=2.2){if(ball.vy<-12)return {x:ball.x,z:ball.z,t:0};let px=ball.x,py=ball.y,pz=ball.z,vx=ball.vx,vy=ball.vy,vz=ball.vz,t=0;
   // A shot still on its way is expected off the far side of the ring.
   if(ball.mode==='shot'&&ball.shot&&!ball.shot.rim){const l=hyp(vx,vz)||1;return {x:clamp(HOOP.x+vx/l*1.1+(ball.shot.bx??=range(-1.3,1.3)),-5,5),z:clamp(HOOP.z+vz/l*.4-1-(ball.shot.bz??=range(0,1.4)),-6,-.4),t:Math.max(.2,ball.shot.flight-ball.shot.t+.5)};}
   while(t<1.6&&!(py<y&&vy<0)){vy-=G*.03;px+=vx*.03;py+=vy*.03;pz+=vz*.03;t+=.03;if(py<BALL){py=BALL;vy=-vy*.7;}if(pz>1)vz=-Math.abs(vz);}return {x:px,z:pz,t};}

  // ------------------------------------------------------------------ bots
  const steer=(p,x,z,{turbo=false,stop=.25,full=false}={})=>{const dx=x-p.x,dz=z-p.z,d=hyp(dx,dz);if(d<stop){p.in.mx=p.in.mz=0;p.in.turbo=false;return d;}const k=full?1:clamp(d/.9,.25,1);p.in.mx=dx/d*k;p.in.mz=dz/d*k;p.in.turbo=turbo&&d>1;return d;};
  const spots=()=>[[-5.9,-1.5],[5.9,-1.5],[-5.5,-6.4],[5.5,-6.4],[0,-9],[-3,-9],[3,-9],[-2.3,-1.1],[2.3,-1.1]];
  function freeSpot(p){const h=holder(),M=mates(p);let best=null,bs=-1e9;for(const [x,z] of spots()){let v=range(0,1.2);const two=isTwo(x,z);v+=two?.9+1.2*(p.rate.three-.4):.35;for(const m of M){const d=hyp(m.x-x,m.z-z);v-=clamp((3.6-d)/1.4,0,3);if(m.bot.spot){const e=hyp(m.bot.spot.x-x,m.bot.spot.z-z);v-=clamp((3-e),0,3);}}if(h)v-=clamp((3.4-hyp(h.x-x,h.z-z)),0,3);v-=hyp(p.x-x,p.z-z)*.11;for(const d of foes(p))v+=clamp(hyp(d.x-x,d.z-z)-1.5,0,2.5)*.12;if(v>bs){bs=v;best={x,z};}}return best;}
  // What a shot from here is worth to a bot: how well it times one, and how hard the hand in its face makes it.
  const shotValue=(p,c=contest(p))=>{const two=isTwo(p.x,p.z),near=rimDist(p.x,p.z)<2.4;return lerp(.33+.5*((two?p.rate.three:near?p.rate.fin:p.rate.mid)-.5)+(near?.4:two?.08:.16),.1,smooth(.12,.8,c))*lerp(.8,1,smooth(0,.4,p.stam))*(two?2:1);};
  function lane(p){let m=9;for(const d of foes(p)){if(down(d))continue;const ahead=rimDist(d.x,d.z)<rimDist(p.x,p.z)-.1;if(ahead)m=Math.min(m,segDist(d,p,HOOP));}return m;}
  // A bot lets go when it thinks the moment is right, and is off by as much as its hands and the pressure make it.
  // Somebody draped on you is a bad time to rise up: make space first (a step back, or across him), unless time is up.
  function shootBot(p){{const d=near(p);if(d&&d.lock>.4&&d._d<1.05&&state.clock>2&&p.hold!=='dead'&&rnd()<.85&&move(p,rnd()<.55?'step':'cross'))return;}if(!startShot(p))return;const a=p.act;if(TIMED.has(a.k)){const r=a.k==='layup'||a.k==='dunk'?p.rate.fin:isTwo(p.x,p.z)?p.rate.three:p.rate.mid;a.hold=a.ideal+clamp(gauss()*lerp(BOT.off,BOT.on,r)/p.level.skill,-.2,a.k==='dunk'?.04:.24);}p.bot.plan=null;}
  // ------------------------------------------------------------------ plays: a pickup team moving together
  // Small reads laid over the bots above. Each one says when it applies and returns true when it has the bot this tick.
  // How likely each read is, before the level's poise (rookie .7, regular 1, legend 1.2) scales it.
  const PLAY={attack:.7,gg:.4,door:.75,drift:.8,seal:.5,beat:.6,kick:.55,dbl:.45,hedge:.6,deny:.7};
  const chose=(p,k)=>rnd()<PLAY[k]*p.level.poise;
  const driving=h=>{if(!h||h.y>.05)return false;const r=toRim(h);return r.d<6.2&&h.vx*r.x+h.vz*r.z>2.4;};
  const rimBusy=p=>mates(p).some(q=>!down(q)&&rimDist(q.x,q.z)<2.6&&q!==p);
  // A cut, called so the man with the ball (a bot, or a person: they see GOING) knows to look.
  function sendCut(p,h,fake=0){p.bot.cut={side:Math.sign(p.x)||1,t:1.7,fake};p.bot.spot=null;p.bot.reloc=null;p.call=1.4;if(h)emit('cut',{id:p.id,by:h.id});return true;}
  // Pass and go: a man who just gave it up cuts if his defender turned to watch the ball.
  function giveGo(p,h){
   const b=p.bot;if(lastPasser!==p.id||b.gg===lastPassAt||!h||h===p)return false;b.gg=lastPassAt;
   const man=near(p);if(!man||rimDist(p.x,p.z)<3.2||rimBusy(p))return false;const r=toRim(p),infront=((man.x-p.x)*r.x+(man.z-p.z)*r.z)/(man._d||1);
   return (man._d>1.3||infront<.35||man.slow>0)&&chose(p,'gg')&&sendCut(p,h);}
  // Back door: a man sitting in the passing lane (denying, or hugging with Shift) gets beaten behind him.
  function backdoor(p,h,dt){
   const b=p.bot,man=near(p);if(!h||h===p||!man||down(man)){b.denied=0;return false;}
   const inLane=man._d<1.6&&segDist(man,h,p)<.6&&hyp(man.x-h.x,man.z-h.z)<hyp(p.x-h.x,p.z-h.z),rd=rimDist(p.x,p.z);
   b.denied=inLane&&rd>2.6&&rd<8?(b.denied||0)+dt:0;if(b.denied<(man.lock>.4?.35:.6)||rimBusy(p))return false;b.denied=-1.5;
   return chose(p,'door')&&sendCut(p,h,.14);}
  // When a team-mate (bot or person) puts it on the floor: get out of his road, then go where he can find you.
  // Shooters drift to the corner on his side; finishers to the spot beside the ring on the far side.
  function relocate(p,h){
   const b=p.bot;if(b.reloc){b.reloc.t-=STEP;if(b.reloc.t<=0||!driving(h)){b.reloc=null;return false;}steer(p,b.reloc.x,b.reloc.z,{turbo:true,stop:.3});return true;}
   if(!driving(h)||h===p)return false;
   const inRoad=segDist(p,h,HOOP)<1.4&&rimDist(p.x,p.z)<rimDist(h.x,h.z);if(!inRoad&&!chose(p,'drift'))return false;
   const side=Math.sign(h.x)||1,big=p.rate.fin>p.rate.three+.1,own=Math.sign(p.x-h.x)||1,spot=inRoad?{x:own*(big?2.4:5.9),z:big?-1.1:-1.5}:big?{x:-side*2.3,z:-1.1}:hyp(p.x-side*5.9,p.z+1.5)<hyp(p.x+side*5.9,p.z+1.5)?{x:side*5.9,z:-1.5}:{x:-side*5.5,z:-6.4};
   if(big&&mates(p).some(q=>q!==p&&hyp(q.x-spot.x,q.z-spot.z)<1.5))return false;
   b.reloc={...spot,t:1.6};p.call=big?.6:1;return true;}
  // A big man with a smaller one on him walks down to the block and calls for it; botBall's post-up takes it from there.
  function sealSpot(p){const man=near(p);if(!man||p.rate.reb-man.rate.reb<.15||p.rate.fin<.5||!chose(p,'seal'))return null;return {x:(Math.sign(p.x)||1)*2.4,z:-3};}
  // Open now, but a man is flying at me to take it away: put it on the floor past him, on the side he is not coming from.
  function attackCloseout(p,d,r,c,cs){
   if(!d||c>.3||cs<.45||r.d<3||p.hold==='dead'||!chose(p,'attack'))return false;const px=-r.z,pz=r.x,from=(d.x-p.x)*px+(d.z-p.z)*pz;
   p.bot.plan={k:'drive',side:-(Math.sign(from)||1),t:2};p.burst=Math.max(p.burst,.35);return true;}
  // Somebody draped on you with Shift: he is square and close, so a first step goes by him, or a move sends him.
  function beatHug(p,d,r){
   const b=p.bot;if(!d||!(d.lock>.4)||d._d>1.15||p.hold==='dead'||r.d<2.4||!state.cleared||!chose(p,'beat'))return false;
   const px=-r.z,pz=r.x,lean=d.vx*px+d.vz*pz,side=Math.abs(lean)>.8?-Math.sign(lean):(rnd()<.5?1:-1),k=rnd();
   if(k<.45){b.plan={k:'iso',side,n:1,gap:.02,t:1.6};return true;}
   if(k<.8){b.plan={k:'drive',side,t:2.2};p.burst=Math.max(p.burst,.3);return true;}
   if(r.d>3.2&&move(p,'step')){b.plan={k:'pull',t:.4};return true;}return false;}
  // On a drive, the man who left his own to help has left somebody open: find that somebody.
  function kickOut(p,r){
   const b=p.bot;b.kick=(b.kick||0)-STEP;if(b.kick>0||r.d>5.5)return false;b.kick=.14;
   for(const f of foes(p)){if(down(f)||f.bot.assign===p.id&&!f.human)continue;if(segDist(f,p,HOOP)>1.1||hyp(f.x-p.x,f.z-p.z)>2.6)continue;
    const left=byId.get(f.bot.assign),m=left&&left.team===p.team&&left!==p?left:null;const best=m&&!down(m)&&passRisk(p,m)<.32?m:null;
    if(best&&shotValue(best)>.4&&chose(p,'kick')){b.plan=null;throwPass(p,best);return true;}}
   return false;}
  // How much hand there will be by the time the ball leaves: every defender carried on by his run for t seconds, the
  // ones already coming at me faster. A bot that is open now but about to be closed out on passes or drives instead.
  function soonContest(p,t=.4){const F=foes(p),keep=F.map(d=>[d.x,d.z]);for(const d of F){if(down(d))continue;const dx=p.x-d.x,dz=p.z-d.z,l=hyp(dx,dz)||1,
   close=clamp((d.vx*dx+d.vz*dz)/l,0,6),run=Math.min(l-.7,close*t+1.4*t);if(run>0){d.x+=dx/l*run;d.z+=dz/l*run;}}
   const c=contest(p);F.forEach((d,i)=>{d.x=keep[i][0];d.z=keep[i][1];});return c;}
  // The same look ahead for a pass: the defenders carried on by their runs to where they will be as it arrives.
  function soonRisk(p,q,t=.3){const now=passRisk(p,q),F=foes(p),keep=F.map(d=>[d.x,d.z]);for(const d of F){d.x+=d.vx*t;d.z+=d.vz*t;}const then=passRisk(p,q);F.forEach((d,i)=>{d.x=keep[i][0];d.z=keep[i][1];});return Math.max(now,then);}
  // Eyes up: whatever he is doing with it, the man with the ball looks for a cutter who has got past his man.
  function hitCutter(p){
   const b=p.bot;b.look=(b.look||0)-STEP;if(b.look>0)return false;b.look=.12;
   for(const m of mates(p)){const c=m.bot.cut;if(down(m)||!(c&&!(c.fake>0))&&!(m.human&&m.call>0))continue;const rd=rimDist(m.x,m.z);if(rd>4.6||rd<.6)continue;
    const man=near(m),risk=soonRisk(p,m),behind=!man||rimDist(man.x,man.z)>rd+.1,free=behind||man._d>.95;
    // A man trailing the cutter is in the passing line, but behind it: a bounce pass gets there first.
    if(free&&risk<(behind?.48:.34)&&rnd()<.65*p.level.poise){b.plan=null;throwPass(p,m);return true;}}
   return false;}
  // Defence. Hedge: the screener's man steps out to slow the ball, then gets back to his own.
  function hedge(p,m,h){
   const b=p.bot,sc=m.bot?.screen,on=(sc&&sc.st===1&&sc.by===h.id||m.set)&&hyp(h.x-m.x,h.z-m.z)<2.6;if(!on){b.hedge=null;return null;}
   if(b.hedge==null)b.hedge=chose(p,'hedge')?.7:0;if(b.hedge<=0)return null;b.hedge-=STEP;const r=toRim(h);p.hands=1;
   return {x:h.x+r.x*.9+(m.x-h.x)*.25,z:h.z+r.z*.9+(m.z-h.z)*.25,turbo:true};}
  // Two on the post: the nearest other man comes down on a big backing in close, and leaves his own to do it.
  function double(p,h){
   const b=p.bot;if(!h||!h.post||rimDist(h.x,h.z)>4.6){b.dbl=null;return null;}
   const others=players.filter(q=>q.team===p.team&&!down(q)&&q.bot.assign!==h.id).sort((a,c)=>hyp(a.x-h.x,a.z-h.z)-hyp(c.x-h.x,c.z-h.z));if(others[0]!==p)return null;
   if(b.dbl==null)b.dbl=chose(p,'dbl')&&(size>2||p.level.poise>=1);if(!b.dbl)return null;const r=toRim(h),f=facing(h);p.hands=1;
   return {x:h.x+r.x*.55-f.z*.5,z:h.z+r.z*.55+f.x*.5,turbo:true};}
  // A man who has just hit two in a row gets no air: crowd him on the ball and sit in his passing lane off it.
  const hot=m=>(m.hot||0)>=2;
  function deny(p,m){const b=p.bot;if(!hot(m))return null;if(b.deny?.pos!==state.possession)b.deny={pos:state.possession,on:chose(p,'deny')};if(!b.deny.on)return null;const bx=ball.x-m.x,bz=ball.z-m.z,l=hyp(bx,bz)||1,q=Math.min(.9,l*.4);return {x:m.x+bx/l*q,z:m.z+bz/l*q};}
  function botBall(p,dt){
   const b=p.bot,d=near(p),open=d?d._d:9,r=toRim(p),c=contest(p);b.next-=dt;p.in.shoot=p.in.guard=false;
   if(p.hold==='dead'&&!busy(p)){// No dribble left: find somebody, or go up with it.
    p.in.mx=p.in.mz=0;if(b.next<=0){b.next=.16;const m=mates(p).filter(m=>!down(m)&&passRisk(p,m)<.35).sort((x,y)=>shotValue(y)-shotValue(x))[0];if(m&&shotValue(m)>shotValue(p,c)*.9)throwPass(p,m);else if(r.d<COURT.arc+1.4||state.clock<3)shootBot(p);}return;}
   if(busy(p)&&!MOVES.has(p.act.k))return;
   if(state.cleared&&!busy(p)&&hitCutter(p))return;
   if(!state.cleared){// take it back past the arc, away from pressure
    let best=null,bs=-1e9;for(const [x,z] of [[-4.6,-8.2],[0,-9.6],[4.6,-8.2],[-6.75,-3.4],[6.75,-3.4]]){let v=-hyp(p.x-x,p.z-z);for(const f of foes(p))v+=Math.min(2.5,segDist(f,p,{x,z}))*.8;if(v>bs){bs=v;best={x,z};}}
    for(const m of mates(p))if(isTwo(m.x,m.z)&&b.next<=0&&passRisk(p,m)<.25&&rnd()<.5){throwPass(p,m);return;}
    steer(p,best.x,best.z,{turbo:open<2.5,stop:.1});if(b.next<=0)b.next=.3;return;}
   const pl=b.plan;
   if(pl?.k==='drive'){
    pl.t-=dt;const side=pl.side,far=r.d>2.6;let tx=HOOP.x+side*(far?.9:.45),tz=HOOP.z-.5;
    // Come off the screen shoulder to shoulder, then turn the corner.
    if(pl.round){const q=byId.get(pl.round),px=-r.z,pz=r.x,s=q?.bot.screen?.side;if(q&&s&&rimDist(p.x,p.z)>rimDist(q.x,q.z)-.2){tx=q.x+px*s*.62+r.x*.3;tz=q.z+pz*s*.62+r.z*.3;}else pl.round=null;}
    // Step round whoever is square in the way.
    for(const f of foes(p)){if(down(f))continue;const fx=f.x-p.x,fz=f.z-p.z,q=hyp(fx,fz);if(q<1.5&&(fx*r.x+fz*r.z)>.2){const px=-r.z,pz=r.x,s=Math.sign((p.x-f.x)*px+(p.z-f.z)*pz)||side;tx+=px*s*1.5;tz+=pz*s*1.5;}}
    steer(p,tx,tz,{turbo:p.stam>.12,full:true,stop:.05});
    if(r.d<2.9&&(r.d<1.9||open>.95||rnd()<.08)){shootBot(p);return;}
    // On the way there, somebody else may have the better road: up top to him.
    if(b.next<=0){b.next=.12;const m=mates(p).find(m=>lobOn(p,m)>.7);if(m&&rnd()<.14*p.level.poise){b.plan=null;throwPass(p,m);return;}}
    if(kickOut(p,r))return;
    const helper=foes(p).find(f=>!down(f)&&segDist(f,p,HOOP)<.85&&hyp(f.x-p.x,f.z-p.z)<1.7&&rimDist(f.x,f.z)<r.d);
    if(helper&&r.d>2.2){b.stuck=(b.stuck||0)+dt;if(b.stuck>.28){b.stuck=0;const m=mates(p).filter(m=>!down(m)&&passRisk(p,m)<.4).sort((a,b)=>shotValue(b)-shotValue(a))[0];if(m&&shotValue(m)>.42&&rnd()<.7){throwPass(p,m);return;}if(r.d<5.4&&rnd()<.45){shootBot(p);return;}if(rnd()<.6)move(p,['cross','spin','behind','inout'][rnd()*4|0]);else{b.plan=null;b.next=.2;}}}else b.stuck=0;
    if(pl.t<=0)b.plan=null;return;}
   if(pl?.k==='iso'){pl.t-=dt;pl.gap-=dt;const px=-r.z*pl.side,pz=r.x*pl.side;p.in.mx=px*.55+r.x*.25;p.in.mz=pz*.55+r.z*.25;p.in.turbo=false;
    if(pl.gap<=0){if(pl.n>0){// Mix them: set the man up, then go the way he is leaning. The same move twice is a waste.
      const lean=d?d.vx*px+d.vz*pz:0,opts=pl.n===1?(d&&d._d<1.25?['cross','spin','behind','inout']:['cross','hesi','behind','inout']):['legs','cross','size','hesi','behind'];let k=opts[rnd()*opts.length|0];if(k===p.recent)k=opts[(opts.indexOf(k)+1)%opts.length];if(pl.n===1&&Math.abs(lean)>1.4&&rnd()<p.level.poise*.6)k=lean*(-p.hand*(px*facing(p).z-pz*facing(p).x)>0?1:-1)>0?'cross':'inout';
      if(move(p,k)){pl.n--;if(HANDLES[k].swap)pl.side=-pl.side;pl.gap=ACT[k]*.8+range(.02,.14)/p.level.poise;}}
     else{const beat=!d||down(d)||open>1.7||lane(p)>.8;if(beat&&r.d>1.5){b.plan={k:'drive',side:pl.side,t:2.2};}else if(rnd()<.4&&r.d>3){move(p,'step');b.plan={k:'pull',t:.42};}else b.plan=null;b.next=.15;}}
    if(pl.t<=0)b.plan=null;return;}
   if(pl?.k==='post'){pl.t-=dt;p.in.guard=true;p.in.turbo=false;p.in.mx=r.x+pl.side*-r.z*.25;p.in.mz=r.z+pl.side*r.x*.25;
    if(!d||d._d>2.2){b.plan=r.d<4?{k:'pull',t:.1}:null;return;}
    // Two on him: give it to whoever they left.
    if(foes(p).filter(f=>!down(f)&&hyp(f.x-p.x,f.z-p.z)<1.9).length>1&&(b.twoOn=(b.twoOn||0)+dt)>.3){b.twoOn=0;const m=mates(p).filter(m=>!down(m)&&passRisk(p,m)<.45).sort((a,c)=>shotValue(c)-shotValue(a))[0];if(m){b.plan=null;throwPass(p,m);return;}}
    if(r.d<2.1||pl.t<=0){if(p.post&&rnd()<.35&&move(p,'spin')){b.plan={k:'drive',side:pl.side,t:.9};return;}const hook=r.d<3.4&&rnd()<.7;p.in.mx=hook?0:-r.x;p.in.mz=hook?0:-r.z;shootBot(p);}return;}
   if(pl?.k==='screen'){pl.t-=dt;const q=byId.get(pl.from),sc=q?.bot.screen;p.in.mx=p.in.mz=0;p.in.turbo=false;if(p.hold==='triple'){p.in.mx=r.x*.7;p.in.mz=r.z*.7;}
    if(q?.set&&sc){pl.hold=(pl.hold||0)+dt;if(pl.hold>.16){b.plan={k:'drive',side:sc.side*(-r.z>0?1:-1),t:2.4,round:q.id};}}else if(!sc||pl.t<=0)b.plan=null;return;}
   if(pl?.k==='pull'){pl.t-=dt;p.in.mx=p.in.mz=0;if(pl.t<=0){if(contest(p)<.5||state.clock<4)shootBot(p);else{b.plan=null;b.next=.1;}}return;}
   // Probe: hold the dribble near the arc, reading the floor a few times a second.
   const home=r.d>COURT.arc+1.6?{x:p.x*.75,z:clamp(p.z+1.2,-9.2,-2)}:{x:p.x+Math.sin(state.time*.9+p.x)*.5,z:p.z};steer(p,clamp(home.x,-6.2,6.2),clamp(home.z,-10.5,-1.8),{stop:.3});p.in.mx*=.6;p.in.mz*=.6;
   if(b.next>0)return;b.next=range(.16,.34);
   if(beatHug(p,d,r))return;
   const cs=soonContest(p),soon=fed(p)&&c<.3?c:cs>.6?cs:c,urgent=1-state.clock/CLOCK,mine=shotValue(p,soon),need=lerp(.74,.18,urgent*urgent)+(b.probe++<1&&!fed(p)?.14:0);
   const ln=lane(p),driveV=r.d>2?clamp(.35+.42*smooth(.45,1.5,ln)+.12*(p.rate.fin-.5)+(d&&(down(d)||d.slow>0)?.3:0),0,.95):.5;
   let pass=null,pv=0;for(const m of mates(p)){if(down(m))continue;const risk=soonRisk(p,m);if(risk>.34&&!(m.human&&m.call>0))continue;let v=shotValue(m,Math.max(contest(m),soonContest(m)))*(1-risk)*.96+(m.call>0?.34:0)+(lane(m)>1.4&&rimDist(m.x,m.z)<3.2?.22:0)-risk*.5;const l=lobOn(p,m);if(m.human&&m.call>0?l>.2:l>.7&&rnd()<.16)v=Math.max(v,.62+.4*l);if(v>pv){pv=v;pass=m;}}
   const sv=mine*p.level.skill;
   if(attackCloseout(p,d,r,c,cs))return;
   if(r.d<2.2&&open>.6||sv>need&&sv>=pv-.05&&(soon<.5||urgent>.7)&&r.d<COURT.arc+1.1){shootBot(p);return;}
   if(pass&&(pass.call>0&&pv>.4||pv>Math.max(sv,driveV)+.07)&&rnd()<.75){throwPass(p,pass);return;}
   if(driveV>.62&&rnd()<.6||state.clock<6&&rnd()<.5){b.plan={k:'drive',side:(p.x>0?1:-1)*(rnd()<.25?-1:1),t:2.6};return;}
   if(!b.called&&rnd()<.2*p.level.poise&&open<2.6&&r.d>4.6&&state.clock>6){const q=askScreen(p);if(q){b.called=true;b.plan={k:'screen',from:q.id,t:2.6};return;}}
   if(d&&r.d<6&&r.d>2&&open<1.6&&rnd()<.8*clamp(p.rate.reb-d.rate.reb+.35,0,.8)){b.plan={k:'post',side:rnd()<.5?1:-1,t:range(1,1.9)};return;}
   if(rnd()<.3*p.level.poise&&open<2.4&&p.stam>.25){b.plan={k:'iso',side:rnd()<.5?1:-1,n:1+(rnd()*3|0),gap:.05,t:2.6};return;}
   if(state.clock<2.2&&r.d<9){shootBot(p);return;}
   if(pass&&rnd()<.14&&passRisk(p,pass)<.2)throwPass(p,pass);
  }
  function botOff(p,dt){
   const b=p.bot,h=holder();b.spotT-=dt;p.in.guard=false;
   if(b.screen){const s=b.screen,q=byId.get(s.by),m=byId.get(s.man);s.t-=dt;
    if(!h||h!==q||s.t<=0||down(m))b.screen=null;
    else{const r=toRim(q),px=-r.z,pz=r.x;
     if(s.st===0){const x=m.x+px*s.side*.72+r.x*.05+m.vx*.2,z=m.z+pz*s.side*.72+r.z*.05+m.vz*.2,d=steer(p,x,z,{turbo:hyp(x-p.x,z-p.z)>2,stop:.2});if(d<.4){s.st=1;s.hold=1.5;}return;}
     // Stand there. Once they have come past, roll to the ring with a hand up, or drift out behind the arc.
     s.hold-=dt;p.in.mx=p.in.mz=0;p.in.guard=true;const gone=hyp(q.x-p.x,q.z-p.z)<1.3&&rimDist(q.x,q.z)<rimDist(p.x,p.z)+.1;
     if(gone||s.hold<=0){b.screen=null;p.in.guard=false;if(p.rate.three>p.rate.fin+.08&&isTwo(p.x*1.4,p.z-1.2)){b.spot={x:clamp(p.x-px*s.side*2,-5.8,5.8),z:-9};b.spotT=2;p.call=1.2;}else{b.cut={side:-Math.sign(q.x-p.x)||1,t:1.9};p.call=1;}}return;}
   }
   // Waiting at the check, or somebody else's shot in the air: one goes to the glass, the rest get back behind the arc.
   if(ball.mode==='shot'||ball.mode==='loose'){chase(p,dt);return;}
   if(b.cut?.fake>0){b.cut.fake-=dt;const r=toRim(p);steer(p,p.x-r.x*1.5-r.z*b.cut.side*.6,p.z-r.z*1.5+r.x*b.cut.side*.6,{full:true});return;}
   if(b.cut){b.cut.t-=dt;const d=steer(p,HOOP.x+b.cut.side*.8,HOOP.z-.7,{turbo:true,stop:.6,full:true});p.call=.2;if(d<.8||b.cut.t<=0){b.cut=null;b.spot=null;}return;}
   if(state.cleared&&(giveGo(p,h)||backdoor(p,h,dt)||relocate(p,h)))return;
   if(!b.spot||b.spotT<=0){const man=near(p);if(man&&state.cleared&&h&&h!==p&&rimDist(p.x,p.z)>4&&(man._d>2.1||lane(p)>1.3)&&!rimBusy(p)&&rnd()<.5){b.cut={side:Math.sign(p.x)||1,t:1.8,fake:rnd()<.5?.18:0};return;}b.spot=(state.cleared&&h&&h!==p&&sealSpot(p))||freeSpot(p);b.spotT=range(1.6,4);}
   steer(p,b.spot.x,b.spot.z,{turbo:hyp(p.x-b.spot.x,p.z-b.spot.z)>3,stop:.35});
   // A little life on the spot: drift along the arc away from the man.
   if(hyp(p.in.mx,p.in.mz)<.01){const man=near(p);if(man&&man._d<1.6){const a=Math.sin(state.time*1.7+p.z)*.5;p.in.mx=a*.5;p.in.mz=-Math.abs(a)*.3;}}
  }
  function chase(p,dt){glass(p,dt);}
  function seen(q,delay){const h=q.hist,i=Math.max(0,h.length-1-Math.round(delay/STEP/2));return h[i]||q;}
  // What a defender believes: where the man was a moment ago, plus whatever he is being shown. Better ones bite less.
  function sold(p,m,tight=false){const k=m.fake;if(!k||k.t<=0)return {x:0,z:0};const g=tight?k.s*(1.25-.5*p.rate.def):k.s*(.35+1.1*p.level.bite)*(1.15-.5*p.rate.def);return {x:k.x*g,z:k.z*g};}
  function botDef(p,dt){
   const b=p.bot,h=holder(),lv=p.level;p.in.shoot=false;p.in.guard=false;p.hands+=((0)-p.hands)*Math.min(1,dt*6);
   if((ball.mode==='loose'||ball.mode==='shot')&&state.phase==='live'){chase(p,dt);const s=ball.shot&&byId.get(ball.shot.by);if(ball.mode==='loose'||!s||b.assign!==s.id)return;}
   let m=byId.get(b.assign);if(!m||m.team===p.team){assign();m=byId.get(b.assign);if(!m)return;}
   // A lob to my man: get under it and go up with him.
   const lobbed=ball.mode==='pass'&&ball.pass?.lob?byId.get(ball.pass.to):null;if(lobbed&&lobbed.team!==p.team&&rimDist(p.x,p.z)<3.4){const L=ball.pass;steer(p,L.at.x,L.at.z-.45,{turbo:true,stop:.2,full:true});p.hands=1;if(L.d-L.t<.3&&!b.jumped&&hyp(p.x-L.at.x,p.z-L.at.z)<1.5){b.jumped=true;if(rnd()<.35+.4*lv.poise*p.rate.def)jump(p);}return;}
   const R=lv.react,onBall=h===m,ms=seen(m,R),r=toRim(ms);let tx,tz,turbo=false;
   if(onBall){
    const shooting=m.act&&SHOOT.has(m.act.k),md=hyp(m.x-p.x,m.z-p.z);
    // Give ground to a driver, close up on a shooter.
    const gap=(r.d>COURT.arc+1.4?1.9:r.d<2.5?.75:lv.gap)+(hyp(ms.vx,ms.vz)>4?.35:0);
    tx=ms.x+r.x*gap+ms.vx*.26;tz=ms.z+r.z*gap+ms.vz*.26;{const k=sold(p,m);tx+=k.x;tz+=k.z;}turbo=hyp(tx-p.x,tz-p.z)>1.1||rimDist(p.x,p.z)>rimDist(m.x,m.z)+.15;p.in.guard=md<3;p.hands+=((md<2.2?1:.3)-p.hands)*Math.min(1,dt*8);
    // Crowd a hot hand; close out on a catch with short steps, not a flying run past him.
    if(hot(m)&&!shooting){tx-=r.x*.25;tz-=r.z*.25;}if(!shooting&&state.time-m.caught<.7&&md>1.3){turbo=md>2.8;p.hands=1;}
    if(rimDist(p.x,p.z)>rimDist(m.x,m.z)+.4){// beaten: run for the ring, not the man
     const k=.55;tx=lerp(m.x+m.vx*.3,HOOP.x,k);tz=lerp(m.z+m.vz*.3,HOOP.z-.6,k);turbo=true;}
    if(shooting){if(b.react<=0&&!b.saw){b.saw=true;b.react=R*range(.8,1.35)*(m.act.k==='jumper'?1:.75);}b.react-=dt;if(b.saw&&b.react<=0&&!b.jumped&&md<1.75&&p.y<.01){b.jumped=true;if(rnd()<.6)jump(p);}// Close out under control: up to him, not through him, and from as far away as you were.
     tx=m.x+r.x*.85;tz=m.z+r.z*.85;turbo=md>2;}
    else if(m.act?.k==='pump'){if(!b.saw&&md<2){b.saw=true;if(rnd()<lv.bite)jump(p);}}
    else{b.saw=b.jumped=false;b.react=0;b.reachT=(b.reachT??range(.6,1.8))-dt;if(b.reachT<=0&&md<1.35&&p.recover<=0){b.reachT=range(1,2.6)/lv.reach;if(rnd()<.6)reach(p);}}
   }else{
    // Off the ball: sag towards the lane the further the ball is, and help when a team-mate has been beaten.
    const bd=hyp(m.x-ball.x,m.z-ball.z),sag=clamp(.75+bd*.16,.9,2.1);tx=ms.x+r.x*sag+(ball.x-ms.x)*.1;tz=ms.z+r.z*sag+(ball.z-ms.z)*.1;turbo=hyp(tx-p.x,tz-p.z)>1.6;
    {const k=(h&&hedge(p,m,h))||double(p,h)||deny(p,m);if(k){tx=k.x;tz=k.z;turbo=k.turbo||hyp(tx-p.x,tz-p.z)>1.2;}}
    if(h&&state.cleared){const hd=rimDist(h.x,h.z),g=players.find(q=>q.team===p.team&&q.bot.assign===h.id),beaten=hd<5.6&&(!g||down(g)||rimDist(g.x,g.z)>hd+.35);
     if(beaten){const others=players.filter(q=>q.team===p.team&&q!==g&&!down(q)).sort((a,b)=>rimDist(a.x,a.z)-rimDist(b.x,b.z));if(others[1]===p&&size>2){// Second rotation: the helper has left a man; stand where both he and mine can be reached.
      const q=byId.get(others[0].bot.assign);if(q){tx=(q.x+m.x)/2*.7+HOOP.x*.3;tz=(q.z+m.z)/2*.7+HOOP.z*.3;turbo=hyp(tx-p.x,tz-p.z)>1;}}
     if(others[0]===p){const rr=toRim(h);tx=h.x+rr.x*Math.min(1.1,hd*.5);tz=h.z+rr.z*Math.min(1.1,hd*.5);turbo=true;p.hands=1;
      if(h.act&&SHOOT.has(h.act.k)&&!b.jumped&&hyp(h.x-p.x,h.z-p.z)<1.6&&h.act.t>.1+R*.6){b.jumped=true;if(rnd()<.75)jump(p);}}}
     if(!h.act)b.jumped=false;}
    if(m.act?.k==='jumper')tx=m.x+r.x*.7,tz=m.z+r.z*.7;
   }
   // A man standing in the way: go round him, and if that loses my man to a team-mate who is nearer, trade.
   for(const q of foes(p))if(q.set){const fx=q.x-p.x,fz=q.z-p.z,d=hyp(fx,fz),gx=tx-p.x,gz=tz-p.z,g=hyp(gx,gz)||1;if(d<1.15&&g>.3&&(fx*gx+fz*gz)/(d*g)>.4){const s=Math.sign(fx*gz-fz*gx)||1;tx+=gz/g*-s*.9*lv.poise;tz+=gx/g*s*.9*lv.poise;
     if(onBall&&p.slow>0&&!b.traded){const o=players.find(o=>!o.human&&o.team===p.team&&o.bot.assign===q.id&&!down(o));if(o&&hyp(o.x-m.x,o.z-m.z)<hyp(p.x-m.x,p.z-m.z)+.5&&rnd()<lv.poise*.7){b.traded=true;o.bot.assign=m.id;b.assign=q.id;}}}}
   if(!(p.slow>0))b.traded=false;
   steer(p,tx,tz,{turbo:turbo&&p.stam>.08,stop:.1});
  }

  // ------------------------------------------------------------------ people's buttons
  function human(p){
   const own=ball.owner===p.id,held=p.in.shoot,pressed=held&&!p.was.shoot,let_=!held&&p.was.shoot;p.was.shoot=held;const low=p.in.guard&&!p.was.guard;p.was.guard=p.in.guard;
   if(state.phase!=='live'){p.queue.length=0;return;}
   if(own){
    if(low&&!pressed&&!p.hold&&(!busy(p)||MOVES.has(p.act.k)&&open(p.act))&&p.y<.02&&hyp(p.vx,p.vz)>2.7)jumpStop(p);
    if(pressed)p.ready=state.time+.3;
    if(held&&p.ready>=state.time&&(!busy(p)||p.act.k==='jab'||p.act.k==='stop'&&p.act.t>.1||MOVES.has(p.act.k)&&open(p.act))&&p.y<.02){p.ready=-1;startShot(p);}
    const a=p.act;if(let_&&a&&SHOOT.has(a.k)&&!a.done){if(a.k==='jumper'&&a.t<.15){act(p,'pump');if(!p.hold){p.hold='dead';emit('picked',{id:p.id});}plantFoot(p);emit('pump',{id:p.id});}else a.letGo=true;}
   }else if(ball.mode==='pass'&&ball.pass?.to===p.id&&!ball.pass.check){if(pressed)p.ready=state.time+1.4;/* asked for before it arrives: up it goes off the catch */}
   else if(pressed&&!down(p))jump(p);
   if(!held&&!own)p.ready=-1;
   if(p.want){if(!own||state.time>p.want.until||move(p,p.want.k))p.want=null;}
   for(const k of p.queue.splice(0)){if(down(p))continue;
    if(own){if(k==='pass'){const a=p.act;if(!a||a.k==='catch'||MOVES.has(a.k)||['pump','jab','stop'].includes(a.k)||SHOOT.has(a.k)&&a.k!=='dunk'&&a.k!=='oop'&&!a.done)throwPass(p,pickTarget(p));}else if(p.act&&(p.act.k==='dunk'||p.act.k==='oop')){if(k==='jump')p.act.letGo=true;/* the jump button again lets go of a dunk */else trick(p,k);}else if(k==='jump'){const r=toRim(p);if(r.d<5.4&&(!busy(p)||MOVES.has(p.act.k))&&p.hold!=='dead')startShot(p,true);}else if(k==='screen')askScreen(p);else if(k==='cut')askCut(p);else if(MOVES.has(k)&&!move(p,k)&&p.act&&(MOVES.has(p.act.k)||p.act.k==='pass'))p.want={k,until:state.time+Math.max(.22,cancelAt(p.act)-p.act.t+.08)};}
    else if(p.team===state.offense&&ball.mode!=='loose'){if(k==='pass'||k==='steal'){p.call=1.6;emit('call',{id:p.id});}}
    else if(k==='steal'||k==='pass')reach(p);else if(k==='jump')jump(p);}
  }

  // ------------------------------------------------------------------ bodies
  function body(p,dt){
   const own=ball.owner===p.id,a=p.act,def=p.team!==state.offense;p.recover=Math.max(0,p.recover-dt);p.slow=Math.max(0,p.slow-dt);p.call=Math.max(0,p.call-dt);p.sinceMove=(p.sinceMove??9)+dt;if(p.sinceMove>.5)p.combo=0;p.heat=Math.max(0,p.heat-.8*dt);p.burst=Math.max(0,p.burst-dt);p.jar=Math.max(0,p.jar-dt);p.land=Math.max(0,(p.land||0)-dt);const load=p.load||0;p.load=0;if(p.fake&&(p.fake.t-=dt)<=0)p.fake=null;
   let top=lerp(4.35,4.95,p.rate.spd),acc=0,free=true,mx=p.in.mx,mz=p.in.mz,m=hyp(mx,mz);if(m>1){mx/=m;mz/=m;m=1;}
   const live=state.phase==='live',act0=a&&a.k!=='hop'&&a.k!=='catch';
   if(own&&live&&!act0){const d=near(p),r=toRim(p);
    if(p.hold){p.holdT+=dt;// Triple threat: lean on the stick and you are dribbling. Hold low, or with the dribble spent, and you pivot.
     if(p.hold==='triple'&&m>.35&&!p.in.guard&&p.holdT>.1&&(p.human||m>.62)){p.hold=null;ball.phase=0;p.burst=Math.max(p.burst,p.recent==='jab'&&p.sinceMove<.5?.45:.16);}
     else{p.turnTo=m>.35&&(p.hold==='dead'||p.in.guard)?Math.atan2(mx,mz):null;mx=mz=m=0;}}
    else{const was=p.post;p.post=p.in.guard&&!!d&&d._d<(was?2.4:1.65)&&r.d<(was?7.8:7)&&hyp(p.vx,p.vz)<3.2;if(p.post&&!was){const f=facing(p);p.hand=((d.x-p.x)*f.z-(d.z-p.z)*f.x)>0?1:-1;emit('post',{id:p.id});}}
   }else if(!own){p.post=false;p.turnTo=null;}
   const lying=ball.mode==='shot'||ball.mode==='loose';p.box=live&&lying&&p.in.guard&&!act0;p.set=live&&!own&&!lying&&p.team===state.offense&&p.in.guard&&!act0&&hyp(p.vx,p.vz)<1.3;if(p.set)mx=mz=m=0;
   // On the ball with a guard up, your feet look for the line to the ring by themselves, a little.
   if(p.human&&def&&live&&p.in.guard&&m>.2&&!p.in.turbo){const h=holder();if(h&&hyp(h.x-p.x,h.z-p.z)<3){const r=toRim(h),tx=h.x+r.x*1.05+h.vx*.22-p.x,tz=h.z+r.z*1.05+h.vz*.22-p.z,l=Math.max(.6,hyp(tx,tz));mx=lerp(mx,tx/l,.35);mz=lerp(mz,tz/l,.35);m=Math.min(1,hyp(mx,mz));}}
   // Shift on defence, near the ball: up into him. Your feet go where he goes, hands up, and you bite on what he shows you.
   // Away from the ball it is your man (or whoever is nearest): you sit on him in the passing lane, between him and the ball.
   // The feet are the game's; pull the stick hard the other way to let go.
   {const h=def&&live?holder():null;let tg=null,d=9;
    if(p.human&&def&&live){if(h&&h.team!==p.team){d=hyp(h.x-p.x,h.z-p.z);if(d<(p.lock>.3?5:4))tg=h;}
     if(!tg){const mine=byId.get(p.bot.assign),o=mine&&mine.team!==p.team&&!down(mine)?mine:near(p);if(o){const dd=hyp(o.x-p.x,o.z-p.z);if(dd<(p.lock>.3?6:4.5)){tg=o;d=dd;}}}}
    const away=!!tg&&m>.7&&(mx*(tg.x-p.x)+mz*(tg.z-p.z))/(d||1)<-.5*m,on=!!tg&&p.in.turbo&&!away&&!act0&&p.y<.05&&p.stam>.02&&state.time-p.broke>1;
    p.lock=clamp((p.lock||0)+(on?dt*7:-dt*6),0,1);p.on=on?tg.id:null;
    if(on){const r=toRim(tg);let tx,tz;
     // Chest to chest on the ball, close enough to touch; when he goes up you stay where you can still jump with him.
     if(tg===h){const k=sold(p,h,true),gap=h.act&&SHOOT.has(h.act.k)?HUG.gap:r.d<2?.68:.74;tx=h.x+r.x*gap+h.vx*.2+k.x-p.x;tz=h.z+r.z*gap+h.vz*.2+k.z-p.z;}
     else{const bx=ball.x-tg.x,bz=ball.z-tg.z,l=hyp(bx,bz)||1,q=Math.min(.78,l*.5);tx=tg.x+bx/l*q+r.x*.22+tg.vx*.22-p.x;tz=tg.z+bz/l*q+r.z*.22+tg.vz*.22-p.z;}
     const l=hyp(tx,tz),go=clamp(l/.42,0,1);mx=tx*go/(l||1);mz=tz*go/(l||1);m=hyp(mx,mz);}}
   {const q=pull(p,mx,mz,m);if(q){mx=q.x;mz=q.z;m=q.m;}}// the ball magnet, on the floor
   const tight=p.lock>.4,turbo=p.in.turbo&&!tight&&!p.post&&m>.4&&p.stam>.02;if(turbo){top*=own?1.3:1.38;p.stam=Math.max(0,p.stam-dt*(own?.155:.125)*(1-(p.perk.wind||0)));}else p.stam=Math.min(1,p.stam+dt*(m<.2?.3:.17)*(p.act&&MOVES.has(p.act.k)?0:1/(1+.6*p.heat)));
   if(own)top*=p.burst>0?1.08:.95;if(p.burst>0)p.kick=Math.max(p.kick,.05);if(tight){top*=1.24;p.stam=Math.max(0,p.stam-dt*.24);}else if(p.guard&&!turbo)top*=.95;if(p.post)top=2.1;if(p.box)top*=.75;if(p.slow>0)top*=.45;if(a?.k==='reach')top*=.5;
   // Weight: coming down from a jump, knocked by a body, or leaning on one that will not move.
   if(p.land>0)top*=1-.55*clamp(p.land/.3,0,1);if(p.jar>0)top*=1-.7*Math.min(.45,p.jar);if(load>0)top*=1-.6*load;
   if(a){a.t+=dt;if(!['hop','catch','reach'].includes(a.k))free=false;
    if(a.k==='jab'&&a.t>.2&&own&&p.in.turbo&&m>.5&&p.hold==='triple'){p.act=null;p.hold=null;ball.phase=0;p.burst=.45;p.vx*=.3;p.vz*=.3;free=true;}
    else if(a.k==='jab'){const q=Math.sin(TAU*clamp(a.t/a.d,0,1))*2.7;p.vx=a.x*q;p.vz=a.z*q;mx=mz=0;acc=0;}
    else if(a.k==='stop'){mx=mz=0;acc=30;if(a.t+dt>=a.d)plantFoot(p);}
    else     if(a.k==='fall'||a.k==='stumble'){const k=a.k==='fall'?3.5:2.2;mx=mz=0;acc=k*2;if(a.k==='stumble'&&a.t<.4){p.vx+=-a.dx*3.5*dt;p.vz+=-a.dz*3.5*dt;}top=1;}
    else if(MOVES.has(a.k)){const k=a.t/a.d;if(k>=.45&&!a.shook){a.shook=true;shake(p,a);}
     // Out of the move: push off the way the ball went, at a run, and the first step is yours.
     acc=k>.55&&turbo?15:7;top*=1.1;if(!open(a)){mx=mz=m=0;acc=FEEL.coast;}if(k>.6&&turbo&&!a.out&&mx*a.bx+mz*a.bz>.2&&!BACK.has(a.k)){a.out=true;p.burst=.38;}}
    else if(a.k==='reach'){if(a.t>=.1&&!a.hit){a.hit=true;swipe(p);}}
    else if(a.k==='pump'){acc=14;top*=.35;}
    else if(a.k==='pass'||a.k==='catch'){acc=a.k==='catch'?14:9;top*=.9;}/* the feet do not stop for a pass */
    else if(a.k==='jumper'||a.k==='hook'||a.k==='floater'){mx=mz=0;const on=a.t<a.lift;acc=on?0:.8;if(on){p.vx+=((a.vx||0)-p.vx)*dt*11;p.vz+=((a.vz||0)-p.vz)*dt*11;}
     if(!on&&!a.up){a.up=true;p.vy=a.vy;emit('jump',{id:p.id,shot:true});}
     const hold=a.hold!==undefined?a.t>=a.hold:a.letGo;if(!a.done&&own){a.win=windowOf(p,a.k,contest(p));if(hold&&a.t>=.15||a.t>a.ideal+.28)release(p);}}
    else if(a.k==='layup'){mx=mz=0;acc=0;const k=smooth(0,.46,a.t),e=a.style==='euro'?.62*Math.sin(Math.PI*clamp(a.t/.4,0,1))*a.way:0,er=Math.atan2(a.to.x-a.from.x,a.to.z-a.from.z);p.vx=(lerp(a.from.x,a.to.x,k)-Math.cos(er)*e-p.x)/dt*.5;p.vz=(lerp(a.from.z,a.to.z,k)+Math.sin(er)*e-p.z)/dt*.5;const cap=6.4,v=hyp(p.vx,p.vz);if(v>cap){p.vx*=cap/v;p.vz*=cap/v;}
     if(a.t>=.2&&!a.up){a.up=true;p.vy=3.75;emit('jump',{id:p.id,shot:true});}
     const hold=a.hold!==undefined?a.t>=a.hold:a.letGo;if(!a.done&&own){a.win=windowOf(p,a.k,contest(p));if(hold&&a.t>=.28||a.t>a.ideal+.24)release(p);}}
    else if(a.k==='dunk'||a.k==='oop'){mx=mz=0;acc=0;const oop=a.k==='oop',slam=a.slam,tx=oop?a.at.x:HOOP.x+clamp(a.from.x-HOOP.x,-.35,.35),tz=oop?a.at.z:HOOP.z-.5;
     // Floor, gather, air: whatever is left of the way over whatever is left of the time, taken up from the run he came with.
     if(!a.done){const rem=Math.max(dt,(oop&&a.t<OOP.meet?OOP.meet:slam-.05)-a.t),vx=(tx-p.x)/rem,vz=(tz-p.z)/rem,k=Math.min(1,dt*(a.up?26:11)+(rem<.14?.5:0));p.vx+=(vx-p.vx)*k;p.vz+=(vz-p.vz)*k;const cap=7.8,v=hyp(p.vx,p.vz);if(v>cap){p.vx*=cap/v;p.vz*=cap/v;}}
     else{const k=Math.exp(-5*dt);p.vx*=k;p.vz*=k;}
     if(a.t>=(oop?OOP.up:JAM.up)&&!a.up){a.up=true;liftTo(p,a,1+.06*(a.tricks||0));emit('jump',{id:p.id,shot:true,dunk:true});}
     if(a.style==='under'&&!a.swap&&a.t0!=null&&(a.t-a.t0)/(slam-a.t0)>.5){a.swap=true;p.hand=-p.hand;a.mix=null;}
     if(!a.done&&own){a.win=windowOf(p,a.k,a.c=contest(p));if(a.letGo||a.hold!==undefined&&a.t>=a.hold)a.let??=a.t;}
     if(!a.done&&own&&a.t>=slam){a.done=true;p.stats.fga++;
      // Nobody there: it goes down. Through a man it takes strength, and letting go as the ball reaches the iron helps.
      // The dunk has a meter too. Green: it goes down, whoever is there. Otherwise the timing and the hands decide.
      const c=a.c||0,oop=a.k==='oop',err=a.let!==undefined?a.let-a.ideal:a.win+.07,grade=oop?(a.let!==undefined?gradeOf(err,a.win):'sweet'):gradeOf(err,a.win),sweet=grade==='sweet',over=Math.max(0,Math.abs(err)-a.win);
      const q=sweet?1:clamp((over<=.045?.8:over<=.11?.5:.22)*(1-.55*c)+.3*(p.rate.fin-.5)-.04*(a.tricks||0),.05,.95);
      if(!oop)emit('shot',{id:p.id,tag:grade,kind:'dunk',type:'dunk',pts:1,c:+c.toFixed(2),err:+err.toFixed(3),win:+a.win.toFixed(3),bal:1});
      if(rnd()>=q){p.hot=0;const wall=foes(p).some(d=>!down(d)&&hyp(d.x-p.x,d.z-p.z)<1.2);emit(wall?'stuffed':'clank',{id:p.id});ball.x=HOOP.x-F0(p).x*.3;ball.z=HOOP.z-.45;ball.y=HOOP.y+.2;ball.shot={by:p.id,team:p.team,blocked:true,rim:true};loose(range(-2.4,2.4),wall?2.2:3.4,-range(1.4,3.6),p.id);p.hang=.05;return;}
      // Somebody under it: down they go. Hugging (Shift) the man who dunks on you always puts you on the floor.
      {const d=foes(p).filter(d=>!down(d)&&d.y<1.2).map(d=>(d._d=hyp(d.x-p.x,d.z-p.z),d)).sort((x,y)=>x._d-y._d)[0];if(d&&(d.lock>.3&&d._d<1.5||d._d<1.05&&c>.45&&rnd()<(p.human?.7:.3))){const f=facing(p);d.broke=state.time;d.vx=p.vx*.5+f.x*1.4;d.vz=p.vz*.5+f.z*.6;act(d,'fall',{dx:-f.x,dz:-f.z,side:1,hard:true});emit('poster',{id:d.id,by:p.id});}}
      ball.shot={by:p.id,team:p.team,pts:1,t:0,flight:.1,kind:a.k,type:a.k,style:a.style,turn:a.turn||0,tricks:a.tricks||0,tag:grade,make:true,assist:lastPasser&&lastPasser!==p.id&&state.time-lastPassAt<ASSIST?lastPasser:null,rim:true,c:0};ball.mode='shot';ball.owner=null;ball.last=p.id;ball.x=HOOP.x;ball.z=HOOP.z;ball.y=HOOP.y+.16;ball.vx=ball.vz=0;ball.vy=-5;emit('dunk',{id:p.id,style:a.style,turn:a.turn||0,tricks:a.tricks||0,oop});p.hang=.22+.08*(a.tricks||0);}}
    if(a.t>=a.d&&p.y<=.01){if(MOVES.has(a.k))ball.phase=0;p.act=null;}
    if(p.act&&SHOOT.has(a.k)&&a.up&&p.y<=0&&p.vy<=0&&a.t>.5){p.act=null;p.recover=Math.max(p.recover,.08);}
   }
   // Momentum: on the run your feet do it; inside a move the move does.
   // What your own page needs to run these same steps ahead of the server: may it, how fast, and how your feet stand.
   if(p.human){const q=own?1.3:1.38,w=turbo?top/q:top;p.gait=[free&&!down(p)&&p.y<=.02&&!(p.lock>.05)&&!(p.land>0)&&!(p.jar>0)&&!(load>.05)&&!(own&&p.hold)&&!p.set&&!p.pulled&&!(ball.pass?.lob&&ball.pass.to===p.id)?1:0,w,p.post||p.stam<=.02?w:w*q,p.guard?1:0,p.grip];}
   if(free){if(stride(p,dt,mx,mz,m,top,p.guard&&!turbo,p.y>.02?.1:p.grip*(p.land>0?1-.55*clamp(p.land/.3,0,1):1))){if((p.sq??0)<state.time){p.sq=state.time+.5;emit('squeak',{id:p.id});}}}
   else{p.plant=p.skid=p.go=0;const gx=mx*top-p.vx,gz=mz*top-p.vz,g=hyp(gx,gz),k=g>1e-5?Math.min(1,acc*(p.y>.02?.12:1)*dt/g):0;p.vx+=gx*k;p.vz+=gz*k;}
   drift(p,dt);// the ball magnet, in the air
   p.x+=p.vx*dt;p.z+=p.vz*dt;
   if(p.hang>0){p.hang-=dt;p.vy=Math.max(p.vy,0);}
   if(p.y>0||p.vy>0){if(!(p.hang>0))p.vy-=(a?.g&&!a.done?a.g:G)*dt;p.y+=p.vy*dt;if(p.y<=0){const hit=-p.vy;p.y=0;p.vy=0;if(!own&&a?.k!=='fall')p.recover=Math.max(p.recover,.14);/* the legs take it: the run is mostly spent, and the first steps after are heavy */if(hit>1.5){p.land=Math.max(p.land||0,clamp(.05+.06*hit,0,.42));const k=clamp(1-.06*hit,.62,.95);p.vx*=k;p.vz*=k;}emit('land',{id:p.id,v:+hit.toFixed(1)});}}
   // Which way the body points: along the run, at the ring with the ball, at the ball on defence.
   let want=p.yaw,rate=11;const h=holder(),sp=hyp(p.vx,p.vz);
   if(a?.k==='half'){const k=clamp(a.t/a.d,0,1);p.yaw=wrap(a.yaw0-a.dir*1.9*Math.sin(Math.PI*smooth(0,1,k)));want=p.yaw;}
   else if(a?.k==='spin'){const k=clamp(a.t/a.d,0,1);p.yaw=wrap(a.yaw0+a.dir*-(a.turn||TAU)*smooth(0,1,k));want=p.yaw;}
   else if(a&&(SHOOT.has(a.k)||a.k==='pump')){want=Math.atan2(HOOP.x-p.x,HOOP.z-p.z)-(a.k==='hook'?p.hand*1.15*(1-smooth(.5,.8,a.t)):0);rate=16;if(rimDist(p.x,p.z)<.35)want=p.yaw;
// Turned in the air: half round to put it down backwards, or all the way, or both.
    if((a.k==='dunk'||a.k==='oop')&&a.turn&&a.up&&!a.done){p.yaw=wrap(p.yaw+jamTurn(p,a));want=p.yaw;}else if(a.done&&a.turn)want=p.yaw;}
   else if(a?.k==='step'||a?.k==='snatch'){want=Math.atan2(HOOP.x-p.x,HOOP.z-p.z);}
   else if(own&&p.hold){want=p.turnTo??Math.atan2(HOOP.x-p.x,HOOP.z-p.z);rate=p.turnTo!=null?6:9;}
   else if(own&&p.post&&!a){want=wrap(Math.atan2(HOOP.x-p.x,HOOP.z-p.z)+Math.PI);rate=8;}
   else if(own){const r=Math.atan2(HOOP.x-p.x,HOOP.z-p.z);want=sp>3&&m>.3?Math.atan2(p.vx,p.vz):r;if(a&&MOVES.has(a.k)){want=p.yaw;}}
   else if(def&&(state.phase==='live'||state.phase==='check')){const at=h||ball,d=hyp(at.x-p.x,at.z-p.z);p.guard=p.human?tight||p.in.guard||!!h&&h.team!==p.team&&d<3.2&&!turbo:p.in.guard;want=turbo&&sp>4.2&&!p.guard?Math.atan2(p.vx,p.vz):Math.atan2(at.x-p.x,at.z-p.z);if(p.human)p.hands+=(((tight||h&&d<2.2&&!turbo)?1:0)-p.hands)*Math.min(1,dt*8);}
   else{p.guard=false;want=sp>1.4?Math.atan2(p.vx,p.vz):Math.atan2(ball.x-p.x,ball.z-p.z);if(sp<.4&&hyp(ball.x-p.x,ball.z-p.z)<.5)want=p.yaw;}
   if(!def){p.guard=false;if(!own)p.hands=0;}
   if(p.set){const d=p.bot.screen&&byId.get(p.bot.screen.man)||near(p);if(d)want=Math.atan2(d.x-p.x,d.z-p.z);}
   const turn=clamp(wrap(want-p.yaw),-rate*dt,rate*dt);p.yaw=wrap(p.yaw+turn);
   // A pivot turns about the planted foot, not about your middle.
   if(own&&p.hold&&p.pivot&&p.turnTo!=null&&!a){const c=Math.cos(turn),n=Math.sin(turn),dx=p.x-p.pivot.x,dz=p.z-p.pivot.z;p.x=p.pivot.x+dx*c+dz*n;p.z=p.pivot.z-dx*n+dz*c;}
   // Nobody leaves the cage.
   p.x=clamp(p.x,-COURT.hw-1,COURT.hw+1);p.z=clamp(p.z,-COURT.len-1.6,.75);if(p.z>-.05&&Math.abs(p.x)<.4)p.z=-.05;
   // With the ball in hand the line is felt before it is crossed: a bot never steps over it, a person has to mean it.
   if(own&&state.phase==='live'){const ex=COURT.hw-.3,z0=-COURT.len+.3,z1=-.3,k=p.human?.35:1;if(Math.abs(p.x)>ex){if(p.vx*p.x>0)p.vx*=1-k;if(!p.human||p.y>.02)p.x=clamp(p.x,-ex,ex);}if(p.z>z1||p.z<z0){if((p.z>z1)===(p.vz>0))p.vz*=1-k;if(!p.human||p.y>.02)p.z=clamp(p.z,z0,z1);}}
   if((state.tick&1)===0){p.hist.push({x:p.x,z:p.z,vx:p.vx,vz:p.vz});if(p.hist.length>24)p.hist.shift();}
  }
  // Bodies have weight: a set man barely moves, a big one gives less, and whoever is moving brings the hit with them.
  const mass=p=>1+.7*(p.rate.reb-.5)+(p.set?4:0)+(p.box?.9:0)+(p.post?1.5:0)+(p.guard&&hyp(p.vx,p.vz)<1.4?1.4:0)+(p.lock>.4?.5:0)-(p.y>.05?.3:0)+(p.seal||0);
  // Holding ground in the paint: a defender square in front of the ball (hugging with Shift, or a bot set to guard) gives
  // nothing toward the ring. The driver is slowed and pushed back by how much heavier the defender plays.
  function paint(){const h=holder();if(!h||state.phase!=='live'||h.y>.05||shooting(h)||rimDist(h.x,h.z)>5.2)return;const r=toRim(h);
   for(const d of foes(h)){if(down(d)||d.y>.05||!(d.lock>.3||!d.human&&d.guard))continue;const dx=d.x-h.x,dz=d.z-h.z,q=hyp(dx,dz);if(q>1.05||(dx*r.x+dz*r.z)<.5*q||-(d.vx*r.x+d.vz*r.z)>1.5)continue;/* holding, not charging in */
    d.hands=1;const md=mass(d),mh=mass(h),s=clamp(md/(md+mh)*lerp(.8,1.25,d.rate.def)*(d.lock>.3?1.15:1),.2,.9),want=-1.1*s+.25,go=h.vx*r.x+h.vz*r.z;
    if(go>want&&go<3.2){/* a full sprint into him is a collision (bump), not a lean */const k=Math.min(1,STEP*9);h.vx+=r.x*(want-go)*k;h.vz+=r.z*(want-go)*k;d.vx+=(h.vx-d.vx)*k*.6;d.vz+=(h.vz-d.vz)*k*.6;if(go>1.2&&(h.heldAt||0)<state.time){h.heldAt=state.time+1;emit('held',{id:h.id,by:d.id});}}
   }}
  function bump(){const h=holder();paint();
   for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){const a=players[i],b=players[j];if(a.act?.k==='fall'||b.act?.k==='fall'||Math.abs(a.y-b.y)>.9)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz)||.001,foe=a.team!==b.team,min=TOUCH*2*(foe?1:.8);
    if(d<min){const nx=dx/d,nz=dz/d,o=min-d,ma=mass(a),mb=mass(b),ka=mb/(ma+mb),kb=ma/(ma+mb),own=ball.owner===a.id?a:ball.owner===b.id?b:null;a.x-=nx*o*ka;a.z-=nz*o*ka;b.x+=nx*o*kb;b.z+=nz*o*kb;
     // Trying to run through somebody who is standing there: it stops you for a beat.
     const st=a.set?a:b.set?b:null,run=st&&foe?st===a?b:a:null;if(run&&!(run.slow>0)&&(run.hit||0)<state.time){const g=run===b?-1:1;if((run.in.mx*nx+run.in.mz*nz)*g>.35&&h&&hyp(h.vx,h.vz)>2&&h.team===st.team){run.slow=.3;run.hit=state.time+1.2;emit('screen',{id:st.id,on:run.id});}}
     const rv=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(rv<0){const k=1.1;a.vx+=nx*rv*k*ka;a.vz+=nz*rv*k*ka;b.vx-=nx*rv*k*kb;b.vz-=nz*rv*k*kb;if(foe)contact(a,b,nx,nz,rv,ka,kb,k);
      if(foe&&own&&rv<-2.4){own.jar=Math.max(own.jar,Math.min(.45,-rv*.07));own.burst=0;emit('bump',{id:own.id,v:+(-rv).toFixed(1)});}
      // Whoever brought less weight to it is knocked back by it; the one who brought more barely notices.
      if(foe&&rv<-1.8){const hitB=ka>kb?a:b,hitA=hitB===a?b:a,share=hitB===a?ka:kb;if(hitB!==own)hitB.jar=Math.max(hitB.jar,Math.min(.45,-rv*.09*share));if((hitB.hitAt||0)<state.time&&-rv*share>1.2){hitB.hitAt=state.time+.35;emit('hit',{id:hitB.id,by:hitA.id,v:+(-rv*share*2).toFixed(1)});}}}
     // Leaning on somebody: you go only as fast as you can move him.
     if(foe){const pa=a.vx*nx+a.vz*nz,pb=-(b.vx*nx+b.vz*nz);if(pa>.3)a.load=Math.max(a.load||0,mb/(ma+mb));if(pb>.3)b.load=Math.max(b.load||0,ma/(ma+mb));}}}
  }
  // ------------------------------------------------------------------ contact: staggers, fumbles and the calls
  // Hard contact staggers whoever brought less weight to it, for a real moment; a dribbler knocked like that can lose the
  // handle (a loose ball, often his again). Fouls are called the pickup way, by whoever was hit, and the game makes the
  // call so nobody argues about it:
  //  · SHOT: a defender's body into a shooter, or a hand on the ball still in his hands. Make it and it counts one more
  //    and the shooter's side keeps the ball; miss and they keep it anyway.
  //  · BLOCK: a hand on the ball is clean, unless the defender's body got to the shooter first: then it is a SHOT foul.
  //  · REACH: a reach that meets the arm instead of the ball (from behind, or across his body). The ball side keeps it.
  //  · CHARGE: running over a defender whose feet were set, outside the circle under the ring. The other side's ball.
  // HIT (at the top) holds every threshold.
  let owed=null;// a SHOT foul while the shot is still to come or in the air: one more if it drops, the ball back if not
  const shooting=p=>!!p&&SHOOT.has(p.act?.k)&&(!p.act.done||p.y>.05);
  // Feet set: barely moved for the last 0.4 s (how fast he came into it is checked by the caller).
  const planted=p=>{const h=p.hist,q=h[h.length-13];return !!q&&hyp(p.x-q.x,p.z-q.z)<HIT.still&&p.y<.03;};
  const facingTo=(p,q)=>{const f=facing(p),d=hyp(q.x-p.x,q.z-p.z)||1;return ((q.x-p.x)*f.x+(q.z-p.z)*f.z)/d;};
  // Two foes meet (n from a to b, rv the closing speed, negative). Called from bump() once they have been pushed apart
  // (k the bounce): who brought it is read from the speeds they came in with.
  function contact(a,b,nx,nz,rv,ka,kb,k){
   if(state.phase!=='live'||-rv<.4)return;
   const va=a.vx*nx+a.vz*nz-rv*k*ka,vb=-(b.vx*nx+b.vz*nz)-rv*k*kb;
   for(const [o,d,vo,vd] of [[a,b,va,vb],[b,a,vb,va]]){
    if(o.team!==state.offense||down(o)||down(d))continue;
    const own=ball.owner===o.id,shot=shooting(o)&&(own||ball.shot?.by===o.id);
    if(shot){
     // Any real lean into a shooter counts against the block that follows it.
     if(vd>1.6&&-rv>2.2)o.bodied={by:d.id,at:state.time};
     // Not every bump on a shot is a call: the harder he came, the surer it is.
     if(STREET.fouls&&!owed&&vd>HIT.closeout&&vd>vo+.6&&-rv>2.8&&rimDist(d.x,d.z)>.6&&rnd()<clamp((vd-HIT.closeout)/5,.06,.3)){foul('shot',d,o,{v:-rv});return;}}
    // Running through a man who was there first, with his feet set and facing you.
    const drive=own&&(!o.act||MOVES.has(o.act.k)||(o.act.k==='layup'||o.act.k==='dunk')&&!o.act.up);
    if(STREET.fouls&&drive&&vo>HIT.charge&&vd<.35&&planted(d)&&facingTo(d,o)>.55&&rimDist(d.x,d.z)>HIT.under&&rnd()<.5){foul('charge',o,d,{ux:o===a?nx:-nx,uz:o===a?nz:-nz});return;}
   }
   // The lighter body takes the hit; the owner of the ball may lose it.
   const L=ka>kb?a:b,H=L===a?b:a,sh=Math.max(ka,kb),I=-rv*sh,ux=L===a?-nx:nx,uz=L===a?-nz:nz;
   const own=ball.owner===a.id?a:ball.owner===b.id?b:null;
   if(I>=HIT.stagger)stagger(L,H,ux,uz,I);
   if(own){const by=own===a?b:a,Io=-rv*(own===a?ka:kb),ox=own===a?-nx:nx,oz=own===a?-nz:nz;if(Io>=HIT.fumble)fumble(own,by,ox,oz,Io);}
  }
  // Knocked off balance: pushed back the way the hit went, no control until the feet are under him again.
  function stagger(p,by,ux,uz,I){
   if(down(p)||p.y>.05||shooting(p)||p.set||p.act?.k==='pass'||state.time<(p.reelT||0))return false;
   const d=clamp(.42+.12*(I-HIT.stagger),.42,.75),s=Math.min(2.4,HIT.shove*I);
   act(p,'stumble',{d,dx:-ux,dz:-uz,side:1,hit:true});p.vx=p.vx*.4+ux*s;p.vz=p.vz*.4+uz*s;p.reelT=state.time+1.6;p.lock=0;p.burst=0;p.post=p.box=false;
   emit('stagger',{id:p.id,by:by.id,v:+I.toFixed(1),x:+ux.toFixed(2),z:+uz.toFixed(2)});return true;
  }
  // The handle goes: the ball squirts off, mostly the way he was going. Not a turnover until somebody else has it.
  function fumble(h,by,ux,uz,I){
   if(ball.owner!==h.id||shooting(h)||h.act?.k==='pass'||h.y>.05)return false;
   const q=clamp(.08+.2*(I-HIT.fumble)-.45*(h.rate.hnd-.5)-(h.hold?.1:0)-(h.post?.08:0)+(by.perk.hands||0),0,.5);
   if(rnd()>=q)return false;
   const s=rnd()<.5?-1:1;if(!down(h))h.act=null;h.hold=null;h.recover=Math.max(h.recover,.25);
   loose(h.vx*.55+ux*.9-uz*s*1.2,1.5,h.vz*.55+uz*.9+ux*s*1.2,h.id);ball.stolen=null;
   emit('fumble',{id:h.id,by:by.id,v:+I.toFixed(1)});return true;
  }
  // A reach that came in on the arm. Only when the steal missed (swipe calls this).
  function reachIn(p,h){
   if(!STREET.fouls||state.phase!=='live'||hyp(p.x-h.x,p.z-h.z)>1.15)return false;
   const f=facing(h),left={x:f.z,z:-f.x},d=hyp(p.x-h.x,p.z-h.z)||1,front=((p.x-h.x)*f.x+(p.z-h.z)*f.z)/d,sideOf=((p.x-h.x)*left.x+(p.z-h.z)*left.z)/d,behind=front<-.2,across=sideOf*-h.hand<-.25;
   let q=behind?HIT.reach*2.6:across?HIT.reach*1.5:HIT.reach*.25;q*=(1.25-.5*p.rate.def)*(p.human?1:.55+.5*p.level.reach)*(h.hold?.5:1);
   if(rnd()>=q)return false;foul('reach',p,h);return true;
  }
  // A hand that met the ball low in his hands: that was his arm.
  function handFoul(p,h){
   const a=h.act;if(!STREET.fouls||!a||a.slap||owed)return false;a.slap=true;const v=p.pawV?hyp(...p.pawV):0;if(v<HIT.hand)return false;foul('shot',p,h,{hand:1});return true;
  }
  // The body got there before the hand: the block stands, the call goes the other way.
  const bodiedFirst=s=>STREET.fouls&&s?.bodied&&state.time-s.bodied.at<HIT.bodied?byId.get(s.bodied.by):null;
  // by: who fouled, on: who was fouled.
  function foul(kind,by,on,o={}){
   if(state.phase!=='live'||!STREET.fouls)return;
   by.stats.pf++;state.fouls[by.team]++;
   const keep=on.team,e={kind,id:by.id,on:on.id,team:by.team,keep,v:+(o.v||0).toFixed(1)};
   if(kind==='shot'){if(o.hand)e.hand=1;
    // A shot still to come, or in the air: play on and see if it drops.
    const live=ball.owner===on.id&&shooting(on)||ball.mode==='shot'&&ball.shot?.by===on.id&&!ball.shot.blocked;
    if(live){owed={team:on.team,on:on.id,by:by.id};e.wait=1;emit('foul',e);return;}}
   if(kind==='charge'){by.stats.tov++;const ux=o.ux||0,uz=o.uz||0;if(!down(on)){act(on,'fall',{d:1.25,dx:-ux,dz:-uz,side:1});on.vx=ux*.5;on.vz=uz*.5;}if(ball.owner===by.id)loose(by.vx*.3,1,by.vz*.3,by.id);/* and he bounces off */if(!down(by)&&by.y<.05){act(by,'stumble',{d:.6,dx:ux,dz:uz,side:1,hit:true});by.vx=-ux*.8;by.vz=-uz*.8;}}
   whistle(keep,kind==='charge'?'charge':'foul');emit('foul',e);
  }
  // The make that was fouled: one more, and they keep it.
  function andOne(sh){const k=owed&&owed.team===sh.team&&owed.on===sh.by?1:0;if(k)emit('and-one',{id:sh.by,by:owed.by,pts:sh.pts});owed=null;return k;}
  function whistle(keep,why){owed=null;state.phase='dead';state.t=0;state.next=keep;state.deadWhy=why;}
  // A SHOT foul whose shot is over without dropping: their ball.
  function settle(){
   if(!owed)return;if(state.phase!=='live'){owed=null;return;}const on=byId.get(owed.on);
   if(ball.mode==='shot'&&!ball.shot?.blocked||ball.mode==='net'||ball.owner===on.id&&shooting(on))return;
   const keep=owed.team;emit('foul-ball',{team:keep,on:owed.on});whistle(keep,'foul');
  }
  const turnover=(team,why)=>{state.phase='dead';state.t=0;state.next=1-team;state.deadWhy=why;const h=holder();if(h)h.stats.tov++;if(ball.owner){const p=h;loose(p.vx*.4,1,p.vz*.4,p.id);}emit('whistle',{why,team:1-team});};

  // ------------------------------------------------------------------ rebounds: a fight for the ball
  // Who gets a loose ball or a miss. Hands go up: two hands as high as the man reaches, and in the air a fingertip more
  // for one. When both sides get there together the higher, better-placed hand takes it; too close to call and it is
  // knocked loose between them. One hand only: an attacker by the ring tips it back up, anybody else may hold on to it
  // or bat it on to a mate. A man sealed behind a box-out reaches over a back and comes up short.
  const BOARDS={// per level, how a bot goes to the glass
   rookie:{crash:.8,box:.3,time:.4,tipIn:.3,secure:.55},regular:{crash:.5,box:.75,time:.7,tipIn:.5,secure:.72},legend:{crash:.4,box:.95,time:.92,tipIn:.7,secure:.86}};
  const boardsOf=p=>p.level===LEVELS.legend?BOARDS.legend:p.level===LEVELS.rookie?BOARDS.rookie:BOARDS.regular;
  const REACH={two:2.2,tip:.24,grab:.68,air:.8,tie:.22,fights:2,fight:1.15,inside:.02};
  const reachOf=p=>{const two=p.y+REACH.two+.12*p.rate.reb+(p.perk.boards||0);return {two,one:two+(p.y>.05?REACH.tip:.06)};};
  // Somebody set and low between me and the ball: my hands come from behind his back.
  function sealedOf(p,d){let s=0;for(const f of foes(p))if(f.y<.3&&!down(f)&&hyp(f.x-p.x,f.z-p.z)<1.05&&hyp(ball.x-f.x,ball.z-f.z)<d-.12)s=Math.max(s,f.box?(f.seal?.42:.3):.1);return s;}
  function boards(){
   const f=ball.fight&&ball.fight.at===state.tick-1?ball.fight:{n:0};f.at=state.tick;ball.fight=f;
   const C=[];
   for(const p of players){
    if(down(p)||p.recover>.2||(p.grab||0)>state.time||p.act&&(SHOOT.has(p.act.k)||p.act.k==='pass'||p.act.k==='reach')&&p.y>.05)continue;
    if(hyp(ball.vx,ball.vy,ball.vz)>10.5)continue;
    const r=reachOf(p),air=p.y>.05;if(ball.y>r.one)continue;
    const d=hyp(ball.x-p.x,ball.z-p.z),near=REACH.grab+(p.reachX||airReach(p)),touch=d<=(air?REACH.air+(p.reachX||airReach(p)):near);if(d>REACH.fight+(p.reachX||airReach(p)))continue;
    const two=ball.y<=r.two&&d<near;
    // Still on the way up and the ball coming down to him: wait for both hands.
    if(!two&&p.vy>.6&&ball.vy<.4)continue;
    const sealed=sealedOf(p,d),v=.7*clamp(r.one-ball.y,0,.45)-d+.12*p.rate.reb+(p.perk.boards||0)*.4+(p.box?.06:0)+(air?.05:0)+(ball.shot&&ball.shot.team!==p.team?REACH.inside+.2*boardsOf(p).box:0)-sealed+range(0,.06);
    C.push({p,v,two:two&&touch,air,d,touch});
   }
   if(!C.some(c=>c.touch))return;
   // Somebody has a hand on it; whoever is close enough to reach in fights him for it.
   C.sort((a,b)=>b.v-a.v);const w=C[0],o=C.find(c=>c.p.team!==w.p.team&&c.v>w.v-REACH.tie);
   if(!w.touch&&!o){const t=C.find(c=>c.touch);if(t.p.team===w.p.team){/* a mate reaching over: the nearer hand has it */}else{scrum(w,t,f);return;}}
   // Both get a hand on it: it squirts out between them.
   if(o&&f.n<REACH.fights){scrum(w,o,f);return;}
   const p=w.p,lv=boardsOf(p),sh=ball.shot,att=sh&&sh.team===p.team;
   const byRing=att&&w.air&&rimDist(ball.x,ball.z)<1.4&&ball.y>HOOP.y-.5;
   // Up by the ring on the attack: put it straight back (a person keeps the shot button down; a bot when it knows how).
   if(byRing&&(p.human?p.in.shoot:rnd()<lv.tipIn*(w.two?.4:1))){tipIn(p);return;}
   if(w.two){emit('grab',{id:p.id,hands:2,scrum:f.n});give(p,sh?'reb':ball.stolen?'steal':'loose');ball.stolen=null;return;}
   // One hand, up in the air: hold on to it, or bat it on.
   const crowd=foes(p).some(q=>!down(q)&&hyp(q.x-p.x,q.z-p.z)<1.3);
   if((p.human?!p.in.shoot:true)&&rnd()<lv.secure*(.8+.4*(p.rate.reb-.5))*(crowd?.7:1)){emit('grab',{id:p.id,hands:1,scrum:f.n});give(p,sh?'reb':ball.stolen?'steal':'loose');ball.stolen=null;return;}
   tipOut(p);
  }
  function scrum(a,b,f){
   f.n++;const mx=(a.p.x+b.p.x)/2,mz=(a.p.z+b.p.z)/2;let dx=ball.x-mx,dz=ball.z-mz;const l=hyp(dx,dz);if(l<.05){const t=range(0,Math.PI*2);dx=Math.cos(t);dz=Math.sin(t);}else{dx/=l;dz/=l;}
   // Sideways off the pair, a little more towards the weaker hand's side.
   const side=rnd()<.5?1:-1,s=range(1.4,3);loose((dx*.6-dz*side*.8)*s,range(1,2.4),(dz*.6+dx*side*.8)*s,a.p.id);
   for(const c of [a,b]){c.p.grab=state.time+.2;c.p.jar=Math.max(c.p.jar,.12);}
   emit('scrum',{id:a.p.id,with:b.p.id,n:f.n});
  }
  function tipIn(p){
   let c=0;for(const q of foes(p))if(q.y>.1&&!down(q)){const d=hyp(q.x-p.x,q.z-p.z);if(d<1.1)c=Math.max(c,1-d/1.1);}
   const q=clamp(.42+.4*(p.rate.fin-.5)+.25*(p.level.skill-1)+(p.perk.boards||0)-.35*c-.25*clamp(rimDist(ball.x,ball.z)-.45,0,1),.08,.78),make=rnd()<q;
   let rad=0,sid=0;if(make){rad=range(-.06,.06);sid=range(-.06,.06);}else{const m=range(.2,.32),t=range(0,Math.PI*2);rad=m*Math.cos(t);sid=m*Math.sin(t);}
   const tx=HOOP.x+sid,tz=HOOP.z+rad,apex=Math.max(ball.y,HOOP.y)+range(.18,.32),vy=Math.sqrt(2*G*(apex-ball.y)),t=vy/G+Math.sqrt(2*(apex-HOOP.y)/G);
   ball.mode='shot';ball.owner=null;ball.pass=null;ball.last=p.id;ball.vx=(tx-ball.x)/t;ball.vz=(tz-ball.z)/t;ball.vy=vy;
   ball.shot={by:p.id,team:p.team,pts:1,t:.3,flight:t+.3,kind:'tip',type:'tip',tag:'tip',make,assist:null,rim:false,c:+c.toFixed(2)};
   p.stats.fga++;p.grab=state.time+.25;emit('tipin',{id:p.id,c:+c.toFixed(2)});
  }
  // Can't hold it: bat it on to the nearest mate, or just away from the crowd.
  function tipOut(p){
   let m=null,md=6;for(const q of mates(p)){if(down(q))continue;const d=hyp(q.x-p.x,q.z-p.z);if(d<md){md=d;m=q;}}
   let tx,tz;if(m){const d=Math.min(md,4.5),k=d/(md||1);tx=ball.x+(m.x-ball.x)*k;tz=ball.z+(m.z-ball.z)*k;}else{const r=toRim(p);tx=p.x-r.x*3;tz=p.z-r.z*3;}
   const t=.5,vx=(tx-ball.x)/t,vz=(tz-ball.z)/t,vy=(1.3-ball.y)/t+G*t/2;
   loose(vx,vy,vz,p.id);p.grab=state.time+.3;emit('tip',{id:p.id,board:1,to:m?.id||null});
  }
  // A box-out that holds: the man behind is body to body and cannot get through, only round.
  function seals(){
   for(const p of players)p.seal=0;
   if(state.phase!=='live'||!(ball.mode==='loose'||ball.mode==='shot'))return;
   for(const p of players){if(!p.box||p.y>.05||down(p))continue;const bx=ball.x-p.x,bz=ball.z-p.z,bl=hyp(bx,bz)||1;
    for(const f of foes(p)){const dx=f.x-p.x,dz=f.z-p.z,d=hyp(dx,dz);if(d>TOUCH*2+.14||f.y>.3||down(f))continue;
     if((dx*bx+dz*bz)/bl>-.25*d)continue;// he is beside or ahead of me, not behind
     p.seal=1.8;const nx=-dx/d,nz=-dz/d,push=f.vx*nx+f.vz*nz;if(push>0){f.vx-=nx*push*.7;f.vz-=nz*push*.7;f.load=Math.max(f.load||0,.6);}
     const told=f.sealed===p.id&&f.sealedOf===(ball.shot||ball);f.sealed=p.id;f.sealedAt=state.time;if(!told){f.sealedOf=ball.shot||ball;emit('boxout',{id:p.id,on:f.id});}}}
  }
  // Bots on a miss. Once per ball each picks a job by level and size: crash the glass, box out his man, or get back.
  // Rookies watch the ball and all go; legends seal first, then go up on time, and leave a guard back.
  function glass(p,dt){
   p.in.guard=false;const b=p.bot,lv=boardsOf(p),off=p.team===state.offense,L=landing(),key=ball.shot||ball;
   if(b.glass?.of!==key){const T=players.filter(q=>q.team===p.team&&!down(q)).sort((x,y)=>hyp(x.x-L.x,x.z-L.z)-hyp(y.x-L.x,y.z-L.z)),rank=T.indexOf(p);let job;
    if(!ball.shot)job=rank<2?'go':'back';
    else if(off)job=rank===0||rank<T.length-1&&rnd()<lv.crash*(.7+.9*(p.rate.reb-.5))?'go':'back';
    else job=rnd()<lv.box?'box':'go';
    b.glass={of:key,job,wait:range(0,.45)*(1-lv.time),side:rnd()<.5?1:-1,swim:rnd()<.85*lv.time};}
   const g=b.glass;if(g.wait>0){g.wait-=dt;p.in.mx=p.in.mz=0;return;}
   const bd=hyp(ball.x-p.x,ball.z-p.z),fall=ball.vy<.5&&ball.y<3.9;
   // The box: between my man and where it is coming down, held until the ball is in reach, then go and get it.
   if(g.job==='box'){const m=byId.get(b.assign);if(m&&!down(m)&&hyp(m.x-p.x,m.z-p.z)<3.2&&!(fall&&bd<1.3)&&ball.y>2.2){const dx=L.x-m.x,dz=L.z-m.z,l=hyp(dx,dz)||1,d=steer(p,m.x+dx/l*.7,m.z+dz/l*.7,{stop:.12,turbo:hyp(m.x-p.x,m.z-p.z)>1.6});if(d<.55)p.in.guard=true;return;}g.job='go';}
   if(g.job==='back'){steer(p,p.x*.9,-8.6,{stop:.5});return;}
   // Go: to the ball. Held off by a box-out, the ones who know how step round him; the rest lean on his back.
   let tx=L.x,tz=L.z;const sealer=p.sealed&&(p.sealedAt||0)>state.time-.4?byId.get(p.sealed):null;
   if(sealer&&sealer.box&&g.swim){const dx=L.x-p.x,dz=L.z-p.z,l=hyp(dx,dz)||1;tx=sealer.x-dz/l*.9*g.side+dx/l*.3;tz=sealer.z+dx/l*.9*g.side+dz/l*.3;}
   steer(p,tx,tz,{turbo:true,stop:.12,full:ball.mode==='loose'});
   if(ball.mode==='loose'||ball.shot?.rim)goUp(p,lv,bd);
   // Under the ring on a miss off the iron: go up early for a putback.
   if(p.team===state.offense&&ball.shot?.rim&&p.y<.01&&rimDist(p.x,p.z)<1.7&&bd<1.4&&ball.y>2.85&&ball.y<3.9&&rnd()<lv.tipIn*.12)jump(p);
  }
  // Jump so the hands are at the top as the ball gets there; better ones get it nearer right.
  function goUp(p,lv,bd){
   if(p.y>.01||bd>1.25||ball.vy>1.5)return;
   const v0=3.55+.35*p.rate.reb,top=v0/G,peak=v0*v0/(2*G),t=top+gauss()*.12*(1-lv.time),y=ball.y+ball.vy*t-G*t*t/2,hand=REACH.two+.12*p.rate.reb+(p.perk.boards||0);
   if(y<hand+.05){if(ball.y<hand+.25&&rnd()<.2)jump(p);return;}// it will come down to me: no need
   if(y<hand+peak+REACH.tip&&rnd()<.25+.6*lv.time)jump(p);
  }

  // ------------------------------------------------------------------ practice
  // A court to learn on (hoops-game.js PRACTICE): no shot clock, no end, and the ball always comes back to the person.
  // `def` is who stands in front: 'none' (the other side stays off the court, one of them behind the baseline to feed it
  // back), 'soft' (one guards you with his hands up but never reaches, jumps or blocks) or 'on' (one guards you for real,
  // at a rookie's level). A mate on your side plays off the ball, takes screens and cuts, and gives it straight back.
  // Created without `practice` none of this runs, so a real game (and the server's) is unchanged.
  const prac=practice?{def:'none',made:.75,dead:.55,loose:0,me:()=>players.find(p=>p.human)||players[0]}:null;
  const REST=[[1.9,.55],[-7.75,-4.2]];
  function practiceSet(def){
   if(!prac)return null;prac.def=['none','soft','on'].includes(def)?def:'none';state.practice=prac.def;const m=prac.me(),D=players.filter(p=>p.team!==m.team);
   prac.feeder=D[0]?.id;prac.guard=prac.def==='none'?null:(D[1]||D[0])?.id??null;
   D.forEach((p,i)=>{p.soft=prac.def==='soft'&&p.id===prac.guard;p.level=LEVELS.rookie;p.rest={x:REST[i%2][0],z:REST[i%2][1]};p.bot.assign=m.id;if(p.soft){p.act=p.act&&down(p)?p.act:null;p.recover=0;}});
   return prac.def;
  }
  // Theirs with the ball, a ball that lies about, a make, a whistle: it is passed back to you from where it is.
  function feed(why,from){
   const m=prac.me(),f=from||byId.get(prac.feeder)||foes(m)[0];prac.loose=0;owed=null;
   Object.assign(state,{phase:'live',t:0,offense:m.team,cleared:true,clock:CLOCK,handler:m.id,five:null});state.possession++;
   for(const p of players){p.bot.plan=null;p.bot.next=0;p.bot.give=0;}
   ball.shot=ball.pass=ball.stolen=null;ball.owner=f.id;ball.mode='drib';f.hold=null;f.post=f.set=f.box=false;if(!from||!down(f))f.act=null;
   throwPass(f,m,{check:true});for(const p of players)ball.pass.tried[p.id]=true;lastPasser=null;
   emit('feed',{id:f.id,to:m.id,why});
  }
  function practiceTick(dt){
   const m=prac.me(),h=holder();state.clock=CLOCK;
   if(h&&h.team!==m.team){if(h.y<.05)feed('stop',h);return;}
   const lying=ball.mode==='loose'||ball.mode==='shot'&&!!ball.shot?.rim;prac.loose=lying?prac.loose+dt:0;if(prac.loose>2.4)feed('loose');
  }
  function practiceBot(p,dt){
   const m=prac.me();
   if(p.team===m.team){// the mate: plays off the ball (botOff), and with it gives it straight back
    if(ball.owner!==p.id){p.bot.give=0;return false;}
    p.in.shoot=p.in.guard=false;p.in.mx=p.in.mz=0;p.in.turbo=false;
    if((!p.act||p.act.k==='catch')&&(p.bot.give=(p.bot.give||0)+dt)>.45&&!down(m)){p.bot.give=0;p.hold=null;throwPass(p,m,{check:true});lastPasser=null;}
    return true;}
   if(down(p)){p.in.mx=p.in.mz=0;return true;}
   if(p.id===prac.guard){p.bot.assign=m.id;botDef(p,dt);if(p.soft){p.in.turbo=false;}return true;}
   p.in.guard=p.in.shoot=false;p.hands=Math.max(0,p.hands-dt*4);steer(p,p.rest.x,p.rest.z,{stop:.15,turbo:hyp(p.rest.x-p.x,p.rest.z-p.z)>3});return true;
  }

  // ------------------------------------------------------------------ one tick
  function step(){
   const dt=STEP;state.tick++;state.time+=dt;state.t+=dt;
   if(state.phase==='walk'||state.phase==='check'){
    // Everyone takes their place; nobody has to walk themselves there.
    let far=0;for(const p of players){const d=hyp(p.spot.x-p.x,p.spot.z-p.z);far=Math.max(far,d);p.in.turbo=false;if(!down(p))steer(p,p.spot.x,p.spot.z,{stop:.12,turbo:d>3});p.was.shoot=p.in.shoot;p.queue.length=0;}
    if(state.phase==='walk'){const c=byId.get(state.checker);if(ball.mode!=='net'&&ball.mode!=='loose'||state.t>.8){ball.mode='drib';ball.owner=c.id;}if((far<.45||state.t>3.4)&&state.t>.9){state.phase='check';state.t=0;emit('check',{id:state.handler,by:state.checker});}}
    else if(state.t>.75&&ball.owner===state.checker){const c=byId.get(state.checker),h=byId.get(state.handler);c.act=null;throwPass(c,h,{check:true});ball.pass.check=true;}
   }else if(state.phase==='made'){for(const p of players)if(!down(p)){p.in.mx*=.9;p.in.mz*=.9;p.in.turbo=false;p.was.shoot=p.in.shoot;p.queue.length=0;}
    // Off a pass: the two of them find each other for a slap of hands on the way back.
    if(state.five){const [a,b]=state.five.map(id=>byId.get(id)),d=hyp(a.x-b.x,a.z-b.z);if(d<1.12&&a.y<.05&&b.y<.05){emit('five',{id:a.id,with:b.id});state.five=null;}else if(state.t>.25)for(const [p,q] of [[a,b],[b,a]])if(!p.human&&!down(p)&&p.y<.05)steer(p,q.x,q.z,{turbo:d>2.5,stop:.95,full:true});}
    if(prac?state.t>prac.made:state.t>1.9)prac?feed('made'):startCheck(state.next,'basket');}
   else if(state.phase==='dead'){for(const p of players){p.in.mx*=.9;p.in.mz*=.9;p.was.shoot=p.in.shoot;p.queue.length=0;}if(prac?state.t>prac.dead:state.t>1.2)prac?feed(state.deadWhy||'dead'):startCheck(state.next,state.deadWhy);}
   else if(state.phase==='over'){for(const p of players){p.in.mx*=.92;p.in.mz*=.92;p.in.turbo=false;}}
   else{// live
    const h=holder();if(prac)practiceTick(dt);else if(h||ball.mode==='pass')state.clock-=dt;
    for(const p of players){if(p.human){human(p);continue;}if(prac&&practiceBot(p,dt))continue;if(down(p)){p.in.mx=p.in.mz=0;continue;}if(ball.owner===p.id)botBall(p,dt);else if(p.team===state.offense)botOff(p,dt);else botDef(p,dt);}
    if(h&&ball.owner===h.id&&!state.cleared&&isTwo(h.x,h.z)){state.cleared=true;emit('cleared',{team:h.team});}
    if(state.clock<=0&&(holder()||ball.mode==='pass')&&!SHOOT.has(holder()?.act?.k)){turnover(state.offense,'clock');}
   }
   if(ball.mode==='pass'&&ball.pass?.lob)meetLob();
   for(const p of players)body(p,dt);seals();bump();paws(dt);settle();
   // The ball.
   const h=holder();
   if(h){const sp=hyp(h.vx,h.vz),was=ball.phase;if(h.hold&&!h.act)ball.phase=0;else if(!h.act||h.act.k==='step'||h.act.k==='stumble'){ball.phase+=dt*(1.65+.16*sp+(h.combo>1?.6:0));if((was%1)<.5&&(ball.phase%1)>=.5)emit('dribble',{id:h.id,v:2.6+sp*.2});if(ball.phase>=1)ball.phase-=1;}
    else if((['size','double','tween','dance'].includes(h.act.k)?!h.act.b&&h.act.t>h.act.d*.25||h.act.b===1&&h.act.t>h.act.d*.75:['cross','legs','behind','killer','slide','snatch','lure'].includes(h.act.k)&&!h.act.b&&h.act.t>h.act.d*.5)){h.act.b=(h.act.b||0)+1;emit('dribble',{id:h.id,v:3.4});}
    handBall(h);if(state.phase==='live'&&SHOOT.has(h.act?.k)&&!h.act.done)touches(true);if(state.phase==='live'&&ball.owner===h.id){for(const p of foes(h))handsOn(p);if(ball.owner===h.id&&!inside(h.x,h.z,-.02)&&h.y<.02)turnover(h.team,'out');}}
   else if(ball.mode!=='dead'){
    if(ball.shot)ball.shot.t+=dt;if(ball.pass)ball.pass.t+=dt;flight(dt);
    if(ball.mode==='pass'&&ball.pass?.lob)takeLob();
    else if(ball.mode==='pass'&&ball.pass){const q=byId.get(ball.pass.to),d=hyp(ball.x-q.x,ball.z-q.z);
     // The throw leads its man: it keeps bending towards his hands for as long as it is in the air.
     const left=Math.max(.06,ball.pass.d-ball.pass.t);if(!down(q)&&!ball.pass.late){const k=.16;ball.vx+=((q.x+q.vx*left*.8-ball.x)/left-ball.vx)*k;ball.vz+=((q.z+q.vz*left*.8-ball.z)/left-ball.vz)*k;}
     if(d<.66+airReach(q)&&ball.y<2.5+airReach(q)&&ball.pass.t>ball.pass.d*.5&&!ball.pass.up&&!down(q)){const check=ball.pass.check;give(q);if(check){state.phase='live';state.t=0;state.clock=CLOCK;lastPasser=null;ball.last=q.id;emit('live',{id:q.id});}}
     else if(ball.pass.t>ball.pass.d+.35){const check=ball.pass.check;if(check){const q2=byId.get(state.handler);give(q2);state.phase='live';state.clock=CLOCK;lastPasser=null;emit('live',{id:q2.id});}else{ball.mode='loose';ball.pass=null;}}}
    if(state.phase==='live')for(const p of players)if(ball.mode==='pass'||ball.mode==='shot')handsOn(p);
    if(state.phase==='live'&&ball.mode==='shot'&&ball.shot&&(ball.shot.rim||ball.y<2.4||ball.shot.t>ball.shot.flight+.15)&&!(ball.y>HOOP.y&&ball.shot.make&&hyp(ball.x,ball.z-HOOP.z)<.3)){if(ball.shot.t>ball.shot.flight*.8&&(ball.y<2.7||ball.vy>0&&ball.shot.t>ball.shot.flight)){ball.mode='loose';emit('miss',{by:ball.shot.by});const s=byId.get(ball.shot.by);if(s)s.hot=0;}}
    if(state.phase==='live'&&(ball.mode==='loose'||ball.mode==='shot'&&ball.shot?.rim&&ball.y<2.9)){
     boards();}
    if(state.phase==='live'&&!ball.owner&&ball.mode!=='net'&&!(ball.mode==='shot'&&!ball.shot?.rim)&&(!inside(ball.x,ball.z,-BALL)&&ball.y<BALL+.06||!inside(ball.x,ball.z,-1.45))){const by=byId.get(ball.last);turnover(by?by.team:state.offense,'out');}
   }
  }
  startCheck(state.offense,'start');for(const p of players){p.x=p.spot.x*1.05+(p.team?1:-1)*.8;p.z=Math.max(-COURT.len-1,p.spot.z-1.6);p.yaw=0;}
  if(prac){practiceSet(practice.def??(typeof practice==='string'?practice:'none'));const m=prac.me();events.length=0;let k=0;
   for(const p of players){if(p===m){p.x=0;p.z=-8.4;}else if(p.team===m.team){p.x=k++%2?-4.6:4.6;p.z=-6.4;}else if(p.id===prac.guard){p.x=0;p.z=-7;}else{p.x=p.rest.x;p.z=p.rest.z;}p.yaw=0;}feed('start');}
  return {players,ball,state,events,step,byId:id=>byId.get(id),contest:id=>contest(byId.get(id)),lobFor:id=>{const p=byId.get(id);if(!p||ball.owner!==id||state.phase!=='live')return null;const q=pickTarget(p);return q&&lobOn(p,q)?q.id:null;},windowOf:id=>{const p=byId.get(id);return windowOf(p,p.act?.k||'jumper',contest(p));},landing,
   input(id,v){const p=byId.get(id);if(!p)return;const n=k=>Number.isFinite(v[k])?clamp(v[k],-1,1):0;p.in.mx=n('mx');p.in.mz=n('mz');p.in.turbo=!!v.turbo;p.in.shoot=!!v.shoot;p.in.guard=!!v.guard;},
   press(id,k){const p=byId.get(id);if(p&&p.queue.length<4&&(MOVES.has(k)||k==='pass'||k==='steal'||k==='jump'||k==='screen'||k==='cut'))p.queue.push(k);},
   // Somebody joins a bot's place (or leaves it to a bot again).
   // Practice only: who stands in front of you now ('none', 'soft', 'on'); null in a real game.
   practice:def=>practiceSet(def),
   seat(id,def){const p=byId.get(id);if(!p)return null;Object.assign(p,{human:!!def.human,name:def.name||p.name,perk:{...def.perk},wide:!!def.wide,plain:!!def.plain});if(FORMS[def.form])p.form=def.form;if(def.rate)p.rate={...RATE,...def.rate};p.grip=gripOf(p);p.queue.length=0;Object.assign(p.in,{mx:0,mz:0,turbo:false,shoot:false,guard:false});p.bot.plan=null;return p;}};
 }
 root.HoopsSim={create,STREET,HIT,CHAIN,TRICK,JAM,BACK,CAST,STYLES,STEP,COURT,HOOP,BOARD,BALL,CLOCK,ACT,RELEASE,FORMS,TYPES,rise,HANDLES,MOVES,flick,stride,ahead,SHOOT,TIMED,DUNKS,LAYS,OOP,ASSIST,FLOW,gradeOf,LEVELS,RATE,isTwo,rimDist,inside,cornerZ,MAGNET,FEEL,feet,unfeet,open,cancelAt};
})(typeof globalThis==='object'?globalThis:window);
