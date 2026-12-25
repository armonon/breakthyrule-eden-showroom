'use strict';
// NU APPLE SOCIETY: the people who live in Nu Apple, the night district of Beyond Eden, as one city that goes on living.
// Every resident has a name, a home in one of the district's buildings, a job, a daily round, needs (npc-brain.js),
// friends and memories, and some take up a way of life the city makes room for. It runs on the game server
// (server/nu-apple-world.mjs) so that every player in the open match sees the same person in the same place; the page
// only draws them (nu-apple-residents.js puppets city-life.js's near crowd and nu-apple-life.js's far crowd).
// Pure logic: no THREE, no DOM, no clock, no Math.random, so it runs the same on the server and in a test.
//
//   const city = NuAppleSociety.create({seed, saved, walk, layout})
//      walk    assets/city/nu-apple-walk.json (the 1 m walking grid city-life.js builds, baked by tools/city/bake-walk.mjs)
//      layout  night-layout.json (the landmarks: every home, workplace and block is one of them)
//   city.tick(dt)                 seconds of play; a city day is an hour (HOUR seconds a city hour)
//   city.report({pid,name,kind,x,z,victim})   a player did something: carjack, gunfire, hurt, kill, runover, blast, kindness,
//                                           wreck (work: the id of a building of theirs that was brought down)
//   city.frame() / city.full() / city.view(pid) / city.save()   what the server sends (see server/nu-apple-world.mjs)
//   city.state                    everything; city.byId(id); city.doing(r) a resident's doing in words
//
// Stage 1, residents: jobs, homes, shifts, needs, friends, memory. Stage 2, ways of life: the street preacher and the
// followers, monks with vows in an order by the Sunken Gardens (beside the pyramid's clearing), street magicians with
// real and fake tricks, one demigod at a time, pickpockets and car thieves the cops catch, hustlers selling fake cures,
// the homeless in doorways (the kind take them in), two gangs that each hold a block, an elected mayor. Stage 3, a city
// that changes: businesses open and close in the lit shopfronts; discoveries make ages (more neon, trams, new cars,
// new clothes) and the city grows denser, never bigger; its people build on the empty lots, corners and flat roofs
// (nu-apple-works.js: houses that gain storeys, gangs' clubhouses, shrines, bandstands, stalls, tram stops, roof gardens),
// paid for out of the rent. Stage 4, the city remembers players: what a player does is seen
// by witnesses, told to friends, reported to the cops, and every block keeps its own opinion of every player.
// Everything here is original: names, gangs, tricks, cures and businesses are made up for this game.
(function(root){
 const Brain=root.NpcBrain,Works=root.NuAppleWorks;
 const VERSION=1,HOUR=150,START_HOUR=18;
 const clamp=(n,l=0,h=100)=>n<l?l:n>h?h:n,dist=(a,b,c,d)=>Math.hypot(a-c,b-d);

 // ------------------------------------------------------------------ words
 const FIRST={f:['Mira','Odette','Juno','Calla','Rosalind','Inez','Tamsin','Wren','Delphine','Opal','Saffi','Nell','Ida','Lucia','Bettina','Marisol','Hattie','Zora','Pearl','Agnes','Vida','Ottilie','Clem','Noor','Ruby','Esme','Dot','Fenna','Liesl','Maeve'],
  m:['Abel','Cosmo','Teodor','Rafe','Lionel','Otis','Gus','Ignatius','Mack','Benedek','Emeric','Silas','Dario','Hollis','Augie','Pim','Lazlo','Rudy','Cyprian','Monty','Ezra','Basil','Fitz','Nico','Walt','Jules','Oren','Sol','Bram','Kit']};
 const LAST=['Vance','Okafor','Lindqvist','Barrow','Moreau','Quill','Tanaka','Delacroix','Fenn','Halloran','Szabo','Pike','Romero','Ashdown','Kowal','Merriweather','Achebe','Dunmore','Castellan','Ferro','Gallo','Bright','Novak','Oyelaran','Price','Rook','Santangelo','Thorne','Underhill','Weller','Yoon','Zeller','Abernathy','Bellweather','Cuthbert','Dasgupta','Esterhazy','Fairweather','Greaves','Hobb'];
 const TRAITS=['kind','proud','timid','brave','lazy','diligent','curious','jealous','devout','doubter','merry','stern','generous','restless'];
 const APART=[['brave','timid'],['lazy','diligent'],['devout','doubter'],['merry','stern'],['kind','jealous'],['generous','jealous']];

 // ------------------------------------------------------------------ the buildings, as the city uses them
 // Every landmark is a block, homes above and behind; some also hold a place everybody goes to.
 const USE={temple:'shrine',observatory:'precinct',playhouse:'theatre',hotel:'hall',gardens:'order',latheatre:'school',stjames:'chapel',baptist:'clinic',firstcong:'workshop'};
 const PLAZA={x:-66,z:-32},PULPIT={x:-57.8,z:-31.2},COMMONS={x:12,z:-62},CARPARK={x:66,z:-62},ORDER={x:-14,z:-91};
 // businesses: the first sixteen are the shop fronts nu-apple-life.js already paints; the rest arrive with the ages
 const BIZ=[
  {name:'APPLE PAWN',kind:'pawn'},{name:'NOODLE BAR',kind:'food'},{name:'RECORDS',kind:'shop'},{name:'PENNY ARCADE',kind:'fun'},
  {name:'BARBER',kind:'barber'},{name:'MADAME FORTUNE',kind:'fortune'},{name:'ALL-NITE DINER',kind:'food'},{name:'TAILOR & SON',kind:'tailor'},
  {name:'BTR SUPPLY',kind:'shop'},{name:'THE BIJOU',kind:'fun'},{name:'OLD BOOKS',kind:'shop'},{name:'LAST CALL',kind:'bar'},
  {name:'FLOWERS',kind:'shop'},{name:'PHARMACY',kind:'cure'},{name:'CAFE 1893',kind:'food'},{name:'TATTOO',kind:'shop'},
  {name:'NEON WORKS',kind:'shop',find:'neon'},{name:'TRAM STOP CAFE',kind:'food',find:'tram'},{name:'RADIO REPAIR',kind:'shop',find:'radio'},{name:'JUKE JOINT',kind:'bar',find:'jukebox'},
  {name:'MOTOR CO',kind:'shop',find:'coupe'},{name:'SHARP SUITS',kind:'tailor',find:'tailoring'},{name:'TV SALON',kind:'fun',find:'television'},{name:'PHOTO BOOTH',kind:'fun',find:'flashbulb'},
  {name:'ESPRESSO',kind:'food',find:'espresso'},{name:'LAUNDROMAT',kind:'shop',find:'laundromat'},{name:'TRANSISTORS',kind:'shop',find:'transistor'},{name:'HI-FI',kind:'shop',find:'hifi'},
  {name:'COMPUTING',kind:'shop',find:'computer'},{name:'VIDEO GAMES',kind:'fun',find:'videogame'},{name:'SYNTH CLUB',kind:'bar',find:'synth'},{name:'PHONES',kind:'shop',find:'phone'},{name:'NET CAFE',kind:'food',find:'net'}];
 // discoveries: what the city's inventors, students and shops work out, each with something you can see
 const FINDS=[
  {id:'neon',name:'Neon tubes',know:40,text:'A glass tube of thin gas glows red when a current runs through it, and can be bent into any word.',does:'every open shop hangs a neon blade, and the signs burn brighter'},
  {id:'flashbulb',name:'The flashbulb',know:90,text:'A wisp of metal foil in a glass bulb burns white for an instant: enough light for a photograph at night.',does:'a photo booth may open'},
  {id:'tram',name:'The electric tram',know:150,text:'A car on rails that takes its power from a wire overhead carries forty people and never needs a horse.',does:'trams run on the north road'},
  {id:'radio',name:'Radio',know:230,text:'A spark sends a wave through the air that a coil of wire far away can catch and turn into a voice.',does:'radio repair; music from the shops'},
  {id:'coupe',name:'The two-tone coupe',know:320,text:'A low car with a big engine and paint in two colours: built to be seen on a night street.',does:'new kinds of car in the traffic'},
  {id:'jukebox',name:'The jukebox',know:420,text:'A cabinet that plays the record you pay for, picked from a hundred.',does:'juke joints open'},
  {id:'tailoring',name:'Sharp tailoring',know:530,text:'Cloth cut to the person instead of the size, with sharp shoulders and a narrow waist.',does:'people dress up: jackets, hats and glasses'},
  {id:'television',name:'Television',know:660,text:'A picture sent the way radio sends a voice, drawn line by line on a glass screen.',does:'TV salons; the city stays up later'},
  {id:'espresso',name:'The espresso machine',know:810,text:'Steam forced through ground coffee at high pressure makes a small, strong cup in half a minute.',does:'espresso bars open'},
  {id:'laundromat',name:'The coin washer',know:980,text:'A washing machine that runs for a coin, so nobody needs to own one.',does:'laundromats open'},
  {id:'transistor',name:'The transistor',know:1170,text:'A crystal sandwich does the work of a hot glass valve, cold, and small enough to carry.',does:'pocket radios; transistor shops'},
  {id:'hifi',name:'High fidelity',know:1380,text:'Two speakers and a finer needle put the band in the room, one side each.',does:'hi-fi shops'},
  {id:'computer',name:'The computer',know:1610,text:'Thousands of switches that set each other can add a column of figures faster than a room of clerks.',does:'a computing bureau opens'},
  {id:'videogame',name:'The video game',know:1860,text:'A dot bounced between two bats on a television screen, and a coin to play again.',does:'video game parlours'},
  {id:'synth',name:'The synthesizer',know:2130,text:'A box of circuits makes sounds no instrument makes, from a keyboard.',does:'synth clubs'},
  {id:'phone',name:'The pocket phone',know:2420,text:'A telephone with no wire, talking by radio to a mast on the roof.',does:'phone shops'},
  {id:'net',name:'The net',know:2730,text:'Computers wired to each other across the world, sending pages instead of voices.',does:'net cafes'}];
 // after the last discovery the city keeps going: each new age needs more, and brings more shops and a quicker city
 const LATER=['Age of Glass Towers','Age of Night Markets','Age of Quiet Streets','Age of Small Screens','Age of Big Ideas','Age of Old Neon','Age of Gardens on Roofs','Age of Bright Mornings','Age of Many Voices','Age of the Long Boom'];
 const ERAS=[{at:0,name:'Gaslight'},{at:1,name:'Neon'},{at:3,name:'Tram lines'},{at:5,name:'Chrome'},{at:7,name:'Bright nights'},{at:10,name:'Transistor'},{at:13,name:'Arcade light'},{at:16,name:'Wired'}];
 // jobs: where the work is and how it is done
 const JOBS={
  shopkeeper:{name:'shopkeeper',at:'shop',pose:'work',wage:9,n:14},cook:{name:'cook',at:'food',pose:'work',wage:8,n:6},bartender:{name:'bartender',at:'bar',pose:'work',wage:8,n:3},
  cop:{name:'police officer',at:'patrol',pose:'stand',wage:10,n:7},sweeper:{name:'street sweeper',at:'streets',pose:'sweep',wage:6,n:4},driver:{name:'cab driver',at:'cab',wage:8,n:5},
  musician:{name:'street musician',at:'pitch',pose:'clap',wage:5,n:3},newsvendor:{name:'newspaper seller',at:'corner',pose:'call',wage:5,n:2},mechanic:{name:'mechanic',at:'carpark',pose:'work',wage:9,n:3},
  nurse:{name:'nurse',at:'clinic',wage:10,n:4},teacher:{name:'teacher',at:'school',wage:9,n:3},student:{name:'student',at:'school',wage:0,n:9},inventor:{name:'inventor',at:'workshop',wage:7,n:3},
  builder:{name:'builder',at:'build',pose:'work',wage:9,n:4},clerk:{name:'clerk',at:'hall',wage:9,n:4},usher:{name:'usher at the theatre',at:'theatre',wage:7,n:3},
  preacher:{name:'street preacher',at:'pulpit',pose:'preach',wage:0,n:1},retired:{name:'retired',at:null,wage:0,n:10},none:{name:'out of work',at:null,wage:0,n:0}};
 const LIVES={preacher:'street preacher',follower:'follower of the preacher',monk:'monk',magician:'street magician',demigod:'demigod',pickpocket:'pickpocket',carthief:'car thief',hustler:'hustler',homeless:'homeless',gang:'gang member',mayor:'mayor'};
 const GANGS=[{id:'lanterns',name:'the Lanterns',colour:'#ffb347'},{id:'halfmoons',name:'the Half Moons',colour:'#8fb7ff'}];
 const TRICKS={real:['makes a coin vanish and finds it behind your ear','threads a ring through a knotted string','tears a card in four and hands it back whole','pours milk into a paper cone that comes back empty'],
  fake:['claims to read your future in a cup of tea','claims to bend a spoon with the mind alone','swears to stop a heart and start it again','claims the cards whisper the winning number']};
 const CURES=['Moon Tonic','Doctor Pell\'s Night Drops','Silver Water','Nine-Herb Elixir'];
 // what the page draws: poses and doings travel as small numbers
 const POSES=['stand','walk','talk','work','sit','sleep','pray','cheer','preach','trick','beg','sweep','call','fold','dance','cower','clap','run'];
 const ACTS=['idle','home','sleep','eat','work','social','stroll','pray','vote','preach','sermon','meditate','alms','perform','watch','pickpocket','boost','hustle','beg','corner','bless','takein','campaign','jail','hospital','flee','chase','cab','gone'];
 const P=Object.fromEntries(POSES.map((p,i)=>[p,i])),A=Object.fromEntries(ACTS.map((a,i)=>[a,i]));

 // ------------------------------------------------------------------ the walking grid
 function decodeWalk(w){const cells=new Uint8Array(w.w*w.h);let i=0;for(let k=0;k<w.rle.length;k+=2){cells.fill(w.rle[k],i,i+w.rle[k+1]);i+=w.rle[k+1];}return {x0:w.x0,z0:w.z0,w:w.w,h:w.h,cells};}
 function makeGrid(G){
  const {x0,z0,w,h,cells}=G,N=w*h,g=new Float32Array(N),from=new Int32Array(N),stamp=new Uint32Array(N),closed=new Uint32Array(N),f=new Float32Array(N);let gen=1;
  const heap=[],hf=[];
  const cellOf=(x,z)=>{const gx=Math.floor(x-x0),gz=Math.floor(z-z0);return gx<0||gz<0||gx>=w||gz>=h?-1:gx+gz*w;};
  const cx=i=>x0+(i%w)+.5,cz=i=>z0+Math.floor(i/w)+.5;
  const open=i=>i>=0&&cells[i]!==0,side=i=>i>=0&&(cells[i]===1||cells[i]===3),cost=i=>cells[i]===2?7:1;
  function push(i){const v=f[i];heap.push(i);hf.push(v);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(hf[p]<=v)break;heap[k]=heap[p];hf[k]=hf[p];k=p;}heap[k]=i;hf[k]=v;}
  function pop(){const top=heap[0],last=heap.pop(),lv=hf.pop(),n=heap.length;if(n){let k=0;for(;;){const l=k*2+1;if(l>=n)break;const r=l+1,c=r<n&&hf[r]<hf[l]?r:l;if(hf[c]>=lv)break;heap[k]=heap[c];hf[k]=hf[c];k=c;}heap[k]=last;hf[k]=lv;}return top;}
  // the nearest open cell to a point, keeping off the roads where it can
  function snap(x,z,road=false){let i=cellOf(x,z);if(i>=0&&(road?open(i):side(i)))return i;
   for(let r=1;r<9;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;i=cellOf(x+dx,z+dz);if(i>=0&&(road?open(i):side(i)))return i;}
   return -1;}
  function los(a,b){let ax=a%w,az=a/w|0;const bx=b%w,bz=b/w|0,dx=Math.abs(bx-ax),dz=Math.abs(bz-az),sx=ax<bx?1:-1,sz=az<bz?1:-1;let e=dx-dz;
   const road=cells[a]===2&&cells[b]===2;
   for(;;){const i=ax+az*w;if(!open(i)||(!road&&cells[i]===2))return false;if(ax===bx&&az===bz)return true;const e2=2*e,mx=e2>-dz,mz=e2<dx;if(mx&&mz&&(!open(ax+sx+az*w)||!open(ax+(az+sz)*w)))return false;/* no cutting a blocked corner */if(mx){e-=dz;ax+=sx;}if(mz){e+=dx;az+=sz;}}}
  function path(a,b,limit=14000){
   if(a<0||b<0)return null;if(a===b)return [[cx(b),cz(b)]];
   gen++;heap.length=0;hf.length=0;const bx=b%w,bz=b/w|0;
   const H=i=>{const dx=Math.abs(i%w-bx),dz=Math.abs((i/w|0)-bz);return (dx+dz)+(1.4142-2)*Math.min(dx,dz);};
   g[a]=0;stamp[a]=gen;from[a]=-1;f[a]=H(a);push(a);let n=0;
   while(heap.length){const c=pop();if(closed[c]===gen)continue;closed[c]=gen;if(c===b)break;if(++n>limit)return null;
    const ccx=c%w,ccz=c/w|0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=ccx+dx,nz=ccz+dz;if(nx<0||nz<0||nx>=w||nz>=h)continue;const j=nx+nz*w;if(!open(j)||closed[j]===gen)continue;
     if(dx&&dz&&(!open(c+dx)||!open(c+dz*w)))continue;
     const ng=g[c]+(dx&&dz?1.4142:1)*cost(j);if(stamp[j]===gen&&ng>=g[j])continue;stamp[j]=gen;g[j]=ng;from[j]=c;f[j]=ng+H(j);push(j);}}
   if(closed[b]!==gen)return null;
   const cellsOut=[];for(let c=b;c!==-1;c=from[c])cellsOut.push(c);cellsOut.reverse();
   // pulled straight where the way is clear, so nobody zigzags down a pavement
   const out=[cellsOut[0]];let k=0;while(k<cellsOut.length-1){let j=cellsOut.length-1;while(j>k+1&&!los(cellsOut[k],cellsOut[j]))j--;out.push(cellsOut[j]);k=j;}
   return out.map(i=>[cx(i),cz(i)]);}
  return {cellOf,cx,cz,open,side,snap,path,cells,w,h,x0,z0};
 }

 // ------------------------------------------------------------------ the city
 function create({seed=1,saved=null,walk,layout,people=118}={}){
  const grid=makeGrid(walk.cells?walk:decodeWalk(walk));
  const LM=(layout.landmarks||[]).map(s=>({...s,use:USE[s.id]||'homes'})),houses=new Map();// houses: the ones residents built, by 'work-<id>'
  const S=saved?restore(saved):{version:VERSION,seed,rng:(seed*2654435761>>>0)||7,t:0,next:1,residents:[],shops:[],news:[],players:{},wanted:{},alerts:[],
   know:0,finds:[],era:0,mayor:null,election:null,demigod:null,gangs:{},preacher:null,day:0,target:people,shows:[],base:people,stats:{born:0,arrived:0,left:0,died:0,jailed:0,taken:0,opened:0,closed:0,stolen:0,exposed:0}};
  S.works??=!saved?[]:Works.plan((S.t/HOUR+START_HOUR)/24).map(w=>({...w,done:w.t1<=(S.t/HOUR+START_HOUR)/24}));S.fund??=0;S.lastWork??=0;S.nextWork??=100;
  S.later??=0;S.times??={kind:'steady',until:0};
  const rnd=()=>{S.rng=(Math.imul(S.rng,1664525)+1013904223)>>>0;return S.rng/4294967296;};
  const pick=a=>a[Math.floor(rnd()*a.length)],between=(a,b)=>a+rnd()*(b-a);
  const byId=new Map(),events=[];
  const day=()=>Math.floor((S.t/HOUR+START_HOUR)/24),hour=()=>(S.t/HOUR+START_HOUR)%24;

  // places
  const spotOf=(x,z,road=false)=>{const i=grid.snap(x,z,road);return i<0?{x,z}:{x:grid.cx(i),z:grid.cz(i)};};
  for(const s of LM){s.front=spotOf(s.x,s.z+s.d/2+1.2);s.back=spotOf(s.x,s.z-s.d/2-1.2);s.homes=s.use==='order'?0:Math.max(4,Math.round(s.w*s.d/34));
   s.corners=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([a,b])=>spotOf(s.x+a*(s.w/2+2),s.z+b*(s.d/2+2)));}
  const lm=id=>houses.get(id)||LM.find(s=>s.id===id)||LM[0];const bn=b=>String(b.name).replace(/^The /,'');// "on the Hotel block", not "on the The Hotel block"
  const useOf=u=>LM.find(s=>s.use===u)||LM[0];
  const blockOf=(x,z)=>{let best=LM[0],bd=1e9;for(const s of LM){const d=dist(x,z,s.x,s.z);if(d<bd){bd=d;best=s;}}return best;};
  // the shop fronts, in the same bays nu-apple-life.js uses, chosen the same way for everybody
  const shopSpots=[];{const all=[];const clear=(x,z)=>grid.side(grid.cellOf(x,z));
   for(const s of LM){if(s.id==='gardens')continue;for(const side of [-1,1]){const fx=s.x+side*(s.w/2+.29),out=fx+side*2.6;
    for(let z=s.z-s.d/2+2.6;z<=s.z+s.d/2-2.6;z+=4.2){if(!clear(out,z)||!clear(out,z-1.4)||!clear(out,z+1.4))continue;all.push({lm:s.id,x:+fx.toFixed(2),z:+z.toFixed(2),yaw:side>0?Math.PI/2:-Math.PI/2,side,stand:spotOf(fx+side*1.3,z),h:((Math.imul((s.x*73+z*31+side*7)|0,2654435761)>>>0)%1000)});}}}
   all.sort((a,b)=>a.h-b.h);const per=new Map();
   for(const sp of all){const k=sp.lm+sp.side;if((per.get(k)||0)>=2||shopSpots.length>=22)continue;if(shopSpots.some(o=>o.lm===sp.lm&&o.side===sp.side&&Math.abs(o.z-sp.z)<4))continue;per.set(k,(per.get(k)||0)+1);delete sp.h;shopSpots.push(sp);}}
  const pitches=[spotOf(PLAZA.x+6,PLAZA.z-4),spotOf(COMMONS.x-13,COMMONS.z),spotOf(COMMONS.x+13,COMMONS.z-3),spotOf(lm('playhouse').x,lm('playhouse').z+lm('playhouse').d/2+3)];
  const streets=[];for(let i=0;i<grid.cells.length;i+=37)if(grid.cells[i]===1)streets.push(i);
  const anyStreet=()=>{let i=pick(streets);for(let k=0;k<8&&!grid.open(i);k++)i=pick(streets);return {x:grid.cx(i),z:grid.cz(i)};};
  const doorways=LM.filter(s=>['chapel','shrine','theatre','hall'].includes(s.use)||s.id==='vibiana').flatMap(s=>[s.front,s.back]);

  // ------------------------------------------------------------------ people
  const note=(text,kind='city')=>{S.news.push({d:day(),h:Math.floor(hour()),text,kind});if(S.news.length>40)S.news.shift();events.push({type:'news',text,kind});};
  const nameOf=r=>r?r.first+' '+r.last:'someone';
  const has=(r,t)=>r.traits.includes(t);
  function remember(r,text,w=0,about=null){r.mem.push({d:day(),text,w,about});if(r.mem.length>8){let k=0;for(let i=1;i<r.mem.length;i++)if(Math.abs(r.mem[i].w)<Math.abs(r.mem[k].w))k=i;r.mem.splice(k,1);}}
  function bond(a,b,d){if(!a||!b||a===b)return;for(const [x,y] of [[a,b],[b,a]]){const v=clamp((x.friends[y.id]||0)+d,-100,100);if(Math.abs(v)<1)delete x.friends[y.id];else x.friends[y.id]=v;
   const ids=Object.keys(x.friends);if(ids.length>12){ids.sort((p,q)=>Math.abs(x.friends[p])-Math.abs(x.friends[q]));delete x.friends[ids[0]];}}}
  function homeFor(r){const counts=new Map();for(const o of S.residents)if(o.home)counts.set(o.home,(counts.get(o.home)||0)+1);
   const room=[...LM,...houses.values()].filter(s=>s.homes+(s.built?0:Math.min(S.era,5)*1.5)>(counts.get(s.id)||0));return room.length?pick(room).id:null;}
  function makeResident({job=null,life=null,home,age}={}){
   const sex=rnd()<.5?'f':'m',traits=[];while(traits.length<2){const t=pick(TRAITS);if(!traits.includes(t)&&!APART.some(([a,b])=>(t===a&&traits.includes(b))||(t===b&&traits.includes(a))))traits.push(t);}
   let first=pick(FIRST[sex]),last=pick(LAST);for(let k=0;k<12&&S.residents.some(o=>o.first===first&&o.last===last);k++){first=pick(FIRST[sex]);last=pick(LAST);}// nobody shares a whole name
   const r={id:S.next++,first,last,sex,age:age??Math.round(between(19,74)),traits,job:job||'none',life,home:home===undefined?homeFor():home,work:null,
    shift:pick(['day','day','late','late','night']),look:Math.floor(rnd()*1e9),money:Math.round(between(20,140)),health:100,faith:has({traits},'devout')?40:10,fame:0,
    friends:{},mem:[],op:{},x:0,z:0,yaw:0,pose:P.stand,act:A.idle,inside:true,run:false,path:null,pi:0,goal:null,gang:null,vows:0,jail:0,hosp:0,brain:null,born:day()};
   return r;}
  // a home and a door; homeless people have neither
  const doorOf=r=>r.home?(lm(r.home).id==='gardens'?spotOf(ORDER.x,ORDER.z):lm(r.home).front):null;

  // ------------------------------------------------------------------ getting about
  const queue=[];const cache=new Map();
  function goTo(r,spot,{run=false}={}){if(!spot)return false;r.goal={x:spot.x,z:spot.z};r.run=run;r.path=null;r.pi=0;r.wait=true;if(!queue.includes(r))queue.push(r);return true;}
  function route(r){r.wait=false;if(!r.goal)return;const a=grid.snap(r.x,r.z,true),b=grid.snap(r.goal.x,r.goal.z);const key=a*65536+b;let p=cache.get(key);
   if(p===undefined){p=grid.path(a,b);cache.set(key,p);if(cache.size>3000)cache.delete(cache.keys().next().value);}
   r.path=p?p.slice():[[r.goal.x,r.goal.z]];r.pi=0;}
  // true once there; walking (or running) along the path meanwhile
  function arrive(r,dt){if(!r.goal)return true;if(r.inside)leave(r);if(r.wait||!r.path){r.pose=P.stand;return false;}
   const w=r.path[r.pi];if(!w){r.goal=null;r.path=null;r.pose=P.stand;r.run=false;return true;}
   const dx=w[0]-r.x,dz=w[1]-r.z,d=Math.hypot(dx,dz),sp=(r.run?3.6:r.age>66?1.05:1.3)*(r.slow||1);
   if(d<=sp*dt){r.x=w[0];r.z=w[1];r.pi++;}else{r.x+=dx/d*sp*dt;r.z+=dz/d*sp*dt;r.yaw=Math.atan2(dx,dz);}
   r.pose=r.run?P.run:P.walk;return false;}
  function enter(r){if(!r.inside){r.inside=true;r.pose=P.stand;}}
  function leave(r){r.inside=false;}
  const face=(r,x,z)=>{r.yaw=Math.atan2(x-r.x,z-r.z);};

  // ------------------------------------------------------------------ what the residents build (nu-apple-works.js)
  const now=()=>(S.t/HOUR+START_HOUR)/24,taken=new Set();// taken: the works whose ground is closed to walkers
  const wordOf=w=>w.name||Works.KINDS[w.kind].word;
  const placeOf=w=>{const s=Works.site(w.site);return s.lm?`the roof of the ${bn(lm(s.lm))}`:`the ${bn(blockOf(s.x,s.z))} block`;};
  // Where the builders of the work under way stand: round the lot, or in at the door of the building under the roof.
  function site(){const w=S.works.find(w=>!w.done);if(!w)return null;const s=Works.site(w.site);if(s.lm)return {w,roof:true,stand:lm(s.lm).front,x:s.x,z:s.z};
   return {w,x:s.x,z:s.z,around:[[1,.3],[-1,-.2],[.3,1],[-.4,-1]].map(([a,b])=>spotOf(s.x+a*(s.w/2+1),s.z+b*(s.d/2+1)))};}
  // A work on the ground closes the cells it stands on; whoever is standing there steps aside.
  function stand(w){const s=Works.site(w.site);if(s.lm||taken.has(w.id))return;taken.add(w.id);
   for(let x=Math.floor(s.x-s.w/2);x<s.x+s.w/2;x++)for(let z=Math.floor(s.z-s.d/2);z<s.z+s.d/2;z++){const i=grid.cellOf(x+.5,z+.5);if(i>=0)grid.cells[i]=0;}
   for(const r of S.residents)if(!r.inside&&Math.abs(r.x-s.x)<s.w/2+.6&&Math.abs(r.z-s.z)<s.d/2+.6){const p=spotOf(r.x,r.z);r.x=p.x;r.z=p.z;}
   cache.clear();for(const r of S.residents)if(r.goal&&!r.wait){r.path=null;r.pi=0;r.wait=true;if(!queue.includes(r))queue.push(r);}}// everybody under way plans again
  // A finished house has rooms to let.
  function letRooms(w){if(w.kind!=='townhouse'||!w.done&&w.level<2)return;const s=Works.site(w.site),f=[Math.sin(s.face),Math.cos(s.face)],out=(Math.abs(f[0])>.5?s.w:s.d)/2+1.2;
   houses.set('work-'+w.id,{id:'work-'+w.id,name:w.name||'New House',x:s.x,z:s.z,w:s.w,d:s.d,use:'homes',built:true,homes:3*(w.done?w.level:w.level-1),front:spotOf(s.x+f[0]*out,s.z+f[1]*out),back:spotOf(s.x-f[0]*out,s.z-f[1]*out),corners:[spotOf(s.x+f[0]*out,s.z+f[1]*out)]});}
  // Who wants what: every kind has people behind it, and a reason they would give.
  function wishes(){const n=k=>S.works.filter(w=>w.kind===k).length,out=[],add=(weight,kind,by,name,why,who=null)=>{if(by&&weight>0&&S.era>=Works.KINDS[kind].era)out.push({weight,kind,by,name,why,who});};
   const some=f=>{const l=S.residents.filter(r=>!r.jail&&!r.hosp&&f(r));return l.length?pick(l):null;};
   const roofless=S.residents.filter(r=>r.life==='homeless').length,founder=some(r=>r.age>=30&&r.job!=='none'&&!r.life&&(has(r,'diligent')||has(r,'generous')||has(r,'proud')));
   add(3+roofless,'townhouse',founder,founder&&founder.last+' House',roofless>2?`so ${roofless} people sleeping out can have a door of their own`:'because every room in the city is let');
   for(const g of Object.values(S.gangs)){const m=S.residents.filter(r=>r.gang===g.id);if(m.length>3&&!S.works.some(w=>w.who===g.id))add(4,'clubhouse',m.sort((a,b)=>b.fame-a.fame)[0],`${cap(g.name)}' clubhouse`,'to have somewhere to meet out of the rain',g.id);}
   if(n('shrine')<1+Math.floor(monks().length/3)){const m=monks();add(3,'shrine',m[0],'Shrine of the quiet order','for anyone who wants a minute of silence');}
   {const m=some(r=>r.job==='musician');add(3-n('bandstand'),'bandstand',m,m&&m.first+"'s bandstand",'so there is music without standing in the road');}
   {const m=some(r=>(r.job==='none'||r.job==='newsvendor'||r.job==='retired')&&!r.life&&!has(r,'lazy')),v=Works.STALLS.find((k,i)=>!S.works.some(w=>w.kind==='stall'&&w.style%4===i));add(4-n('stall'),'stall',m,m&&v&&`${m.last}'s ${v} stall`,'to earn a living from it',v?'stall:'+Works.STALLS.indexOf(v):null);}
   if(S.finds.includes('tram')){const m=some(r=>r.job==='clerk'||r.job==='driver');add(3-n('tramstop'),'tramstop',m,'Tram stop','so nobody waits for the tram in the wet');}
   {const m=some(r=>r.home&&!r.life&&(has(r,'kind')||has(r,'curious')||r.age>60));add(4+(S.later>6?3:0),'garden',m,m&&m.first+"'s roof garden",'because nothing green grew up there');}
   return out;}
  function works(d){
   for(const w of S.works)if(!w.done&&now()>=w.t1){w.done=true;letRooms(w);const by=byId.get(w.by);if(by){by.fame=clamp(by.fame+8);remember(by,`finished ${wordOf(w)} on ${placeOf(w)}`,8);}
     for(const r of S.residents.filter(r=>r.job==='builder').slice(0,2))remember(r,`put the last piece on ${wordOf(w)}`,5);note(`${cap(wordOf(w))} on ${placeOf(w)} is finished${w.level>1?', and bigger than before':''}.`,'building');}
   const start=(w,by,text)=>{S.lastWork=d;S.fund-=Works.KINDS[w.kind].cost;w.t0=now();w.t1=w.t0+Works.KINDS[w.kind].days;w.done=false;stand(w);S.stats.built=(S.stats.built||0)+1;if(by){by.fame=clamp(by.fame+5);remember(by,`started building ${wordOf(w)} on ${placeOf(w)}`,6);}note(text,'building');};
   // What somebody has paid for comes first, and costs the fund nothing.
   if(!S.works.some(w=>!w.done)){const w=S.works.find(w=>w.paid);if(w){w.paid=false;if(w.level<Works.KINDS[w.kind].levels){w.level++;S.fund+=Works.KINDS[w.kind].cost;start(w,byId.get(w.by),`${cap(wordOf(w))} on ${placeOf(w)} is getting ${w.kind==='garden'?'a greenhouse':'another storey'}, paid for by ${w.gift||'a stranger'}.`);w.t1=w.t0+Works.KINDS[w.kind].days/4;/* more hands than usual */letRooms(w);return;}}}
   if(S.works.some(w=>!w.done)||d-S.lastWork<Works.EVERY-1||S.times.kind==='bust')return;
   const list=wishes().map(q=>({...q,sites:Works.SITES.filter(s=>Works.KINDS[q.kind].sizes.includes(s.size)&&!S.works.some(w=>w.site===s.id))})),open=list.filter(q=>q.sites.length&&S.fund>=Works.KINDS[q.kind].cost);
   if(open.length){let k=rnd()*open.reduce((a,q)=>a+q.weight,0),q=open[0];for(const o of open){q=o;k-=o.weight;if(k<=0)break;}
    const s=pick(q.sites),stall=/^stall:/.test(q.who||''),w={id:S.nextWork++,site:s.id,kind:q.kind,style:stall?+q.who.slice(6):q.who==='halfmoons'?1:q.who?0:Math.floor(rnd()*12),level:1,by:q.by.id,name:q.name,who:stall?null:q.who};S.works.push(w);
    start(w,q.by,`${nameOf(q.by)} has started building ${stall||q.kind==='tramstop'?Works.KINDS[q.kind].word:cap(q.name)} on ${placeOf(w)}, ${q.why}.`);return;}
   if(list.some(q=>q.sites.length))return;// something is wanted and there is room for it: the fund saves up
   const more=S.works.filter(w=>w.level<Works.KINDS[w.kind].levels&&S.fund>=Works.KINDS[w.kind].cost);
   if(more.length){const w=pick(more),by=byId.get(w.by);w.level++;start(w,by,`${cap(wordOf(w))} on ${placeOf(w)} is getting ${w.kind==='garden'?'a greenhouse':'another storey'}.`);letRooms(w);return;}
   // everything stands: now and then the oldest small thing makes way for a new one
   if(d-S.lastWork>=12){const old=S.works.filter(w=>['yard','corner'].includes(Works.site(w.site).size)&&S.fund>=Works.KINDS[w.kind].cost).sort((a,b)=>a.t0-b.t0)[0];if(!old)return;const was=wordOf(old);
    old.gifts=[];old.gift='';if(old.kind!=='stall')old.style=(old.style+1)%12;start(old,byId.get(old.by),`${cap(was)} on ${placeOf(old)} has been taken down, to be built again better.`);}}
  // A city that was here before its people could build starts with what the timetable says; each work gets somebody.
  for(const w of S.works){if(w.by==null&&S.residents.length){const by=pick(S.residents);w.by=by.id;const g=w.kind==='clubhouse'&&Object.values(S.gangs)[w.style%2];if(g)w.who=g.id;
    w.name=g?`${g.name[0].toUpperCase()+g.name.slice(1)}' clubhouse`:w.kind==='townhouse'?by.last+' House':w.kind==='garden'?by.first+"'s roof garden":w.kind==='stall'?`${by.last}'s ${Works.STALLS[w.style%4]} stall`:w.kind==='bandstand'?by.first+"'s bandstand":w.kind==='shrine'?'Shrine of the quiet order':'Tram stop';}
   S.nextWork=Math.max(S.nextWork,w.id+1);stand(w);letRooms(w);}

  // ------------------------------------------------------------------ work
  function workplace(r){const J=JOBS[r.job];if(!J?.at)return null;
   switch(J.at){
    case 'shop':case 'food':case 'bar':{const shop=S.shops[r.work];if(shop&&shop.open)return {...shop.stand,pose:P.work,face:shop};return null;}
    case 'patrol':return null;case 'streets':return null;case 'cab':return {cab:true};
    case 'pitch':return {...pitches[r.id%pitches.length],pose:P.clap};case 'corner':{const s=LM[r.id%LM.length];return {...s.corners[r.id%4],pose:P.call};}
    case 'carpark':return {...spotOf(CARPARK.x+(r.id%5)*2-4,CARPARK.z+2),pose:P.work};
    case 'pulpit':return {...spotOf(PULPIT.x,PULPIT.z),pose:P.preach,face:{x:PULPIT.x+5,z:PULPIT.z}};
    case 'build':{const on=site();if(on)return on.roof?{...on.stand,inside:true}:{...on.around[r.id%on.around.length],pose:P.work,face:on};const s=S.shops.find(s=>s.fitting);return s?{...s.stand,pose:P.work,face:s}:{...useOf('workshop').front,inside:true};}
    default:{const s=useOf(J.at);return {...s.front,inside:true};}}}
  function earn(r,dtH){const J=JOBS[r.job];r.money+=J.wage*dtH;}

  // ------------------------------------------------------------------ actions (npc-brain.js)
  const R=b=>byId.get(b.id);
  const free=['free'];
  const shows=()=>S.shows;// [{id,kind,x,z,until}] sermons, performances, a demigod's blessing: people stop to watch
  function at(r,dt,spot,then){if(!r.goal&&dist(r.x,r.z,spot.x,spot.z)>1.2)goTo(r,spot);if(!arrive(r,dt))return false;then?.();return true;}
  const ACTIONS=[
   {id:'sleep',block:'sleep',need:'rest',keep:1.5,
    start:b=>{const r=R(b);r.act=A.sleep;const d=r.home?doorOf(r):pick(doorways);r.bed=d;return goTo(r,d);},
    step:(b,ctx,dt)=>{const r=R(b);if(!at(r,dt,r.bed))return;if(r.home)enter(r);else{r.pose=P.sleep;r.act=A.sleep;}
     b.satisfy('rest',dt*ctx.hoursPerSecond*16);if(b.needs.rest<3&&b.block!=='sleep')return 'done';},
    stop:b=>{const r=R(b);r.act=A.idle;}},
   {id:'eat',need:'hunger',keep:1.3,
    start:b=>{const r=R(b);const food=S.shops.filter(s=>s.open&&['food','bar'].includes(BIZ[s.biz].kind));r.act=A.eat;
     if(r.money>=4&&food.length){const s=food.reduce((m,s)=>dist(r.x,r.z,s.stand.x,s.stand.z)<dist(r.x,r.z,m.stand.x,m.stand.z)?s:m);r.meal=s;return goTo(r,s.stand);}
     if(r.home){r.meal=null;return goTo(r,doorOf(r));}return false;},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;enter(r);r.eatT=(r.eatT||0)+dt*ctx.hoursPerSecond;
     if(r.eatT>.5){r.eatT=0;b.satisfy('hunger',70);if(r.meal){r.money-=4;r.meal.till+=4;}return 'done';}}},
   {id:'work',block:'work',keep:1.25,can:b=>{const r=R(b);return !!JOBS[r.job]?.at&&!r.jail&&!r.hosp;},
    start:b=>{const r=R(b);r.act=A.work;r.spot=workplace(r);if(r.spot?.cab){r.act=A.cab;return goTo(r,lm(r.home||'girard').front);}
     if(r.job==='cop'||r.job==='sweeper'){r.spot=null;return true;}if(!r.spot){r.act=A.stroll;return goTo(r,anyStreet());}return goTo(r,r.spot);},
    step:(b,ctx,dt)=>{const r=R(b),dtH=dt*ctx.hoursPerSecond;
     if(r.job==='cop')return patrol(r,dt);
     if(r.job==='sweeper'){if(arrive(r,dt)){r.pose=P.sweep;r.sweepT=(r.sweepT||0)+dt;if(r.sweepT>20){r.sweepT=0;goTo(r,nearStreet(r,18));}}earn(r,dtH);return;}
     if(!arrive(r,dt))return;earn(r,dtH);
     if(r.act===A.cab){enter(r);return;}
     if(!r.spot){return 'done';}
     if(r.spot.inside){enter(r);if(r.job==='inventor')S.know+=dtH*.8;if(r.job==='student'||r.job==='teacher')S.know+=dtH*.22;return;}
     r.pose=r.spot.pose??P.work;if(r.spot.face)face(r,r.spot.face.x+(r.spot.face.side||0)*4,r.spot.face.z);
     if(r.job==='musician'||r.job==='newsvendor')r.money+=dtH*between(0,4);},
    stop:b=>{const r=R(b);r.act=A.idle;}},
   {id:'social',need:'social',block:free,
    start:b=>{const r=R(b);r.act=A.social;
     const mates=Object.entries(r.friends).filter(([,v])=>v>15).map(([id])=>byId.get(+id)).filter(o=>o&&!o.inside&&!o.jail&&!o.hosp&&dist(o.x,o.z,r.x,r.z)<70);
     if(mates.length){const o=pick(mates);r.mate=o.id;return goTo(r,spotOf(o.x+.9,o.z));}
     const bar=S.shops.find(s=>s.open&&BIZ[s.biz].kind==='bar');r.mate=null;return goTo(r,bar&&r.money>3?bar.stand:spotOf(PLAZA.x+between(-6,6),PLAZA.z+between(-3,3)));},
    step:(b,ctx,dt)=>{const r=R(b);const o=r.mate&&byId.get(r.mate);if(o&&!o.inside&&r.goal&&dist(o.x,o.z,r.goal.x,r.goal.z)>4)goTo(r,spotOf(o.x+.9,o.z));
     if(!arrive(r,dt))return;r.pose=P.talk;
     const near=o&&dist(o.x,o.z,r.x,r.z)<2.5?o:S.residents.find(q=>q!==r&&!q.inside&&dist(q.x,q.z,r.x,r.z)<2.2);
     if(near){face(r,near.x,near.z);r.talkT=(r.talkT||0)+dt;if(r.talkT>12){r.talkT=0;talk(r,near);b.satisfy('social',45);return 'done';}}
     else{r.talkT=(r.talkT||0)+dt;if(r.talkT>40){r.talkT=0;b.satisfy('social',15);return 'done';}}}},
   {id:'stroll',base:.12,block:free,
    start:b=>{const r=R(b);r.act=A.stroll;return goTo(r,nearStreet(r,40));},
    step:(b,ctx,dt)=>{const r=R(b);if(arrive(r,dt)){r.pose=P.stand;r.lookT=(r.lookT||0)+dt;if(r.lookT>8){r.lookT=0;return 'done';}}}},
   {id:'home',base:.05,block:free,can:b=>!!R(b).home,
    start:b=>{const r=R(b);r.act=A.home;return goTo(r,doorOf(r));},step:(b,ctx,dt)=>{const r=R(b);if(arrive(r,dt)){enter(r);r.homeT=(r.homeT||0)+dt*ctx.hoursPerSecond;if(r.homeT>1.2){r.homeT=0;return 'done';}}}},
   {id:'pray',need:'spirit',can:b=>!has(R(b),'doubter'),
    start:b=>{const r=R(b);r.act=A.pray;const s=rnd()<.5?useOf('shrine'):useOf('chapel');return goTo(r,spotOf(s.front.x+between(-3,3),s.front.z+1));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.pray;r.prayT=(r.prayT||0)+dt*ctx.hoursPerSecond;if(r.prayT>.6){r.prayT=0;b.satisfy('spirit',60);r.faith=clamp(r.faith+2);return 'done';}}},
   {id:'vote',base:0,score:b=>{const r=R(b),E=S.election;return E&&!E.voted.includes(r.id)&&r.age>=18&&!r.jail&&!r.hosp?1.4:-Infinity;},
    start:b=>{const r=R(b);r.act=A.vote;const h=useOf('hall');return goTo(r,spotOf(h.front.x+between(-4,4),h.front.z+between(0,2)));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.stand;r.voteT=(r.voteT||0)+dt;if(r.voteT>10){r.voteT=0;castVote(r);return 'done';}}},
   // ---------------- ways of life
   {id:'sermon',block:free,score:b=>{const r=R(b),s=shows().find(s=>s.kind==='sermon');return r.life==='follower'&&s?1.3:-Infinity;},
    start:b=>{const r=R(b);r.act=A.sermon;const k=r.id%9;return goTo(r,spotOf(PULPIT.x+6.5+(k%3)*1.2,PULPIT.z-1.6+Math.floor(k/3)*1.4));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.cheer;face(r,PULPIT.x,PULPIT.z);b.satisfy('spirit',dt*ctx.hoursPerSecond*30);if(!shows().some(s=>s.kind==='sermon'))return 'done';}},
   {id:'watch',block:free,score:b=>{const r=R(b);const s=shows().find(s=>s.kind!=='sermon'&&dist(s.x,s.z,r.x,r.z)<20&&s.by!==r.id&&(s.crowd||0)<8);return s&&!r.inside?-.3+(has(r,'curious')?.5:0)+(has(r,'merry')?.3:0)+(s.kind==='bless'&&r.faith>40?.8:0):-Infinity;},
    start:b=>{const r=R(b);const s=shows().find(s=>s.kind!=='sermon'&&dist(s.x,s.z,r.x,r.z)<20&&(s.crowd||0)<8);if(!s)return false;s.crowd=(s.crowd||0)+1;r.show=s;r.act=A.watch;const a=rnd()*6.283;return goTo(r,spotOf(s.x+Math.cos(a)*2.6,s.z+Math.sin(a)*2.6));},
    step:(b,ctx,dt)=>{const r=R(b),s=r.show;if(!arrive(r,dt))return;face(r,s.x,s.z);r.pose=s.kind==='bless'?P.pray:P.clap;b.satisfy('social',dt*ctx.hoursPerSecond*20);if(!S.shows.includes(s))return 'done';
     if(s.kind==='trick'&&r.judged!==s.trick){r.watchT=(r.watchT||0)+dt;if(r.watchT>12){r.watchT=0;r.judged=s.trick;judgeTrick(r,byId.get(s.by),s);}}
     r.seenT=(r.seenT||0)+dt;if(r.seenT>90){r.seenT=0;return 'done';}},
    stop:b=>{const r=R(b);if(r.show)r.show.crowd=Math.max(0,(r.show.crowd||1)-1);r.show=null;}},
   {id:'preach',block:'work',score:b=>R(b).life==='preacher'?1.2:-Infinity,
    start:b=>{const r=R(b);r.act=A.preach;return goTo(r,spotOf(PULPIT.x,PULPIT.z));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.preach;face(r,PULPIT.x+5,PULPIT.z);show(r,'sermon',r.x,r.z,ctx);preach(r,dt);},
    stop:b=>endShow(R(b))},
   {id:'meditate',score:(b,ctx)=>{const r=R(b),h=ctx.hour;return r.life==='monk'&&((h>=5&&h<7)||(h>=19&&h<21))?2:-Infinity;},
    start:b=>{const r=R(b);r.act=A.meditate;const k=monks().indexOf(r);return goTo(r,spotOf(ORDER.x-6+(k%6)*2.2,ORDER.z+Math.floor(k/6)*2));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.pray;r.yaw=0;b.satisfy('spirit',dt*ctx.hoursPerSecond*40);b.satisfy('social',dt*ctx.hoursPerSecond*8);}},
   {id:'alms',block:'work',score:b=>R(b).life==='monk'?1.3:-Infinity,
    start:b=>{const r=R(b);r.act=A.alms;return goTo(r,nearStreet(r,60));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.beg;r.almsT=(r.almsT||0)+dt;if(r.almsT>30){r.almsT=0;const giver=S.residents.find(o=>!o.inside&&o!==r&&dist(o.x,o.z,r.x,r.z)<8&&o.money>20&&(has(o,'generous')||has(o,'devout')));if(giver){giver.money-=2;feedPoor(2);remember(giver,`gave alms to ${r.sex==='f'?'Sister':'Brother'} ${r.first}`,2);}goTo(r,nearStreet(r,30));}}},
   {id:'perform',block:['work','free'],score:(b,ctx)=>{const r=R(b),h=ctx.hour;return r.life==='magician'&&(h>=17||h<1)?1.4:-Infinity;},
    start:b=>{const r=R(b);r.act=A.perform;return goTo(r,pitches[(r.id+2)%pitches.length]);},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.trick;const s=show(r,'trick',r.x,r.z,ctx);if(!s.trick||(r.trickT=(r.trickT||0)+dt)>40){r.trickT=0;s.fake=has(r,'proud')||(r.fame>40&&rnd()<.4)?rnd()<.6:rnd()<.15;s.trick=pick(s.fake?TRICKS.fake:TRICKS.real);}},
    stop:b=>endShow(R(b))},
   {id:'bless',block:['work','free'],score:b=>R(b).life==='demigod'?1.5:-Infinity,
    start:b=>{const r=R(b);r.act=A.bless;return goTo(r,pick([spotOf(PLAZA.x,PLAZA.z+2),spotOf(COMMONS.x,COMMONS.z+14),lm('temple').front]));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.preach;show(r,'bless',r.x,r.z,ctx);r.blessT=(r.blessT||0)+dt;
     if(r.blessT>25){r.blessT=0;for(const o of S.residents)if(!o.inside&&o!==r&&dist(o.x,o.z,r.x,r.z)<6){o.brain.satisfy('spirit',40);o.health=clamp(o.health+10);if(has(r,'proud')&&o.money>10){o.money-=5;r.money+=5;}}}},
    stop:b=>endShow(R(b))},
   {id:'pickpocket',block:['work','free'],score:b=>{const r=R(b);return r.life==='pickpocket'&&!r.jail&&S.shows.length?1.3:r.life==='pickpocket'?.6:-Infinity;},
    start:b=>{const r=R(b);r.act=A.pickpocket;const s=S.shows.length?pick(S.shows):{x:PLAZA.x,z:PLAZA.z};return goTo(r,spotOf(s.x+between(-4,4),s.z+between(-4,4)));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.stand;r.liftT=(r.liftT||0)+dt;if(r.liftT<18)return;r.liftT=0;
     if(rnd()<.5)return;const mark=S.residents.find(o=>o!==r&&!o.inside&&o.money>15&&dist(o.x,o.z,r.x,r.z)<4&&o.life!=='monk');if(!mark){goTo(r,nearStreet(r,15));return;}
     const take=Math.min(mark.money,Math.round(between(5,25)));mark.money-=take;r.money+=take;S.stats.stolen++;
     if(rnd()<(has(mark,'stern')||has(mark,'doubter')?.45:.25)){remember(mark,`had ${take} dollars lifted by ${nameOf(r)}`,-6,r.id);bond(mark,r,-30);crime(r,'pickpocket',r.x,r.z);}
     else remember(mark,`lost ${take} dollars somewhere near ${blockOf(r.x,r.z).name}`,-3);}},
   {id:'boost',score:(b,ctx)=>{const r=R(b),h=ctx.hour;return r.life==='carthief'&&!r.jail&&(h>=22||h<4)?1.4:-Infinity;},
    start:b=>{const r=R(b);r.act=A.boost;return goTo(r,spotOf(CARPARK.x+between(-8,8),CARPARK.z+between(-2,2)));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.work;r.boostT=(r.boostT||0)+dt;if(r.boostT<20)return;r.boostT=0;
     S.stats.stolen++;r.money+=Math.round(between(40,90));events.push({type:'boost',who:r.id,x:r.x,z:r.z});note(`A car was taken from the car park by the Observatory.`,'crime');crime(r,'carthief',r.x,r.z,.5);r.away=between(.5,1.2)*HOUR;r.inside=true;r.act=A.cab;r.goal=null;b.hold(true);return 'done';}},
   {id:'hustle',block:'work',score:b=>R(b).life==='hustler'&&!R(b).jail?1.3:-Infinity,
    start:b=>{const r=R(b);r.act=A.hustle;const s=LM[(r.id*3)%LM.length];return goTo(r,s.corners[r.id%4]);},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.call;r.sellT=(r.sellT||0)+dt;if(r.sellT<25)return;r.sellT=0;
     const mark=S.residents.find(o=>o!==r&&!o.inside&&dist(o.x,o.z,r.x,r.z)<9&&o.money>12&&!o.cured&&(o.health<80||o.age>58||has(o,'timid')));if(!mark)return;
     const cure=r.cure||=pick(CURES);mark.money-=12;r.money+=12;mark.cured={by:r.id,d:day(),cure};remember(mark,`bought a bottle of ${cure} from ${nameOf(r)}`,1,r.id);}},
   {id:'beg',block:['work','free'],score:b=>R(b).life==='homeless'?1.1:-Infinity,
    start:b=>{const r=R(b);r.act=A.beg;return goTo(r,pick(doorways));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.beg;r.begT=(r.begT||0)+dt;if(r.begT>40){r.begT=0;const o=S.residents.find(o=>o!==r&&!o.inside&&dist(o.x,o.z,r.x,r.z)<7&&o.money>15&&(has(o,'kind')||has(o,'generous')||rnd()<.15));
      if(o){o.money-=2;r.money+=2;b.satisfy('hunger',10);bond(o,r,4);remember(r,`${nameOf(o)} gave a little`,3,o.id);}}}},
   {id:'corner',score:(b,ctx)=>{const r=R(b),h=ctx.hour;return r.gang&&!r.jail&&!r.hosp&&(h>=20||h<3)?1.35:-Infinity;},
    start:b=>{const r=R(b);r.act=A.corner;const s=lm(S.gangs[r.gang]?.block||'girard');return goTo(r,spotOf(s.corners[r.id%4].x+between(-1.5,1.5),s.corners[r.id%4].z+between(-1.5,1.5)));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.fold;b.satisfy('social',dt*ctx.hoursPerSecond*20);r.turfT=(r.turfT||0)+dt;if(r.turfT>45){r.turfT=0;turf(r);}}},
   {id:'takein',score:b=>{const r=R(b);return r.home&&!r.tookIn&&(has(r,'kind')||has(r,'generous'))&&r.money>40&&homeless().length&&!r.jail?.25+(S.mayor?.plan==='shelter'?.5:0):-Infinity;},
    start:b=>{const r=R(b);const h=homeless().reduce((m,o)=>dist(o.x,o.z,r.x,r.z)<dist(m.x,m.z,r.x,r.z)?o:m);r.guest=h.id;r.act=A.takein;return goTo(r,spotOf(h.x+.8,h.z));},
    step:(b,ctx,dt)=>{const r=R(b),h=byId.get(r.guest);if(!h||h.life!=='homeless')return 'fail';if(r.goal&&dist(h.x,h.z,r.goal.x,r.goal.z)>3)goTo(r,spotOf(h.x+.8,h.z));if(!arrive(r,dt))return;
     r.tookIn=day();h.life=null;h.home=r.home;bond(r,h,45);remember(h,`${nameOf(r)} took me in, off the street`,9,r.id);remember(r,`took ${nameOf(h)} in`,5,h.id);S.stats.taken++;note(`${nameOf(r)} took ${nameOf(h)} in off the street.`,'life');return 'done';}},
   {id:'campaign',block:free,score:b=>{const E=S.election;return E&&E.candidates.includes(R(b).id)?1.2:-Infinity;},
    start:b=>{const r=R(b);r.act=A.campaign;return goTo(r,pick([spotOf(PLAZA.x+3,PLAZA.z+3),spotOf(COMMONS.x,COMMONS.z+13),useOf('hall').front]));},
    step:(b,ctx,dt)=>{const r=R(b);if(!arrive(r,dt))return;r.pose=P.preach;show(r,'speech',r.x,r.z,ctx);r.fame=clamp(r.fame+dt*.01);},stop:b=>endShow(R(b))},
   {id:'flee',reaction:true,start:b=>{const r=R(b);r.act=A.flee;const f=b.data;const a=Math.atan2(r.x-f.x,r.z-f.z);return goTo(r,spotOf(r.x+Math.sin(a)*25,r.z+Math.cos(a)*25),{run:true});},
    step:(b,ctx,dt)=>{const r=R(b);if(arrive(r,dt)){r.pose=P.cower;}},stop:b=>{const r=R(b);r.run=false;}},
   {id:'chase',reaction:true,start:b=>{const r=R(b);r.act=A.chase;const t=b.data;return goTo(r,spotOf(t.x,t.z),{run:true});},
    step:(b,ctx,dt)=>{const r=R(b),q=b.data.who&&byId.get(b.data.who);if(q&&!q.inside&&r.goal&&dist(q.x,q.z,r.goal.x,r.goal.z)>3)goTo(r,spotOf(q.x,q.z),{run:true});
     if(!arrive(r,dt))return;if(q&&!q.jail&&dist(q.x,q.z,r.x,r.z)<3){arrest(r,q);}return 'done';},stop:b=>{const r=R(b);r.run=false;}},
  ];
  function nearStreet(r,range){for(let k=0;k<8;k++){const s=anyStreet();if(dist(s.x,s.z,r.x,r.z)<range)return s;}return anyStreet();}

  // cops walk their beat block by block and run to trouble
  function patrol(r,dt){r.act=A.work;const al=S.alerts.find(a=>!a.taken&&dist(a.x,a.z,r.x,r.z)<120);
   if(al){al.taken=r.id;goTo(r,spotOf(al.x,al.z),{run:true});r.alert=al;}
   if(arrive(r,dt)){if(r.alert){const a=r.alert;r.alert=null;const who=a.who&&byId.get(a.who);if(who&&!who.inside&&dist(who.x,who.z,r.x,r.z)<25)r.brain.react('chase',{for:40,power:2,x:who.x,z:who.z,who:who.id});return;}
    r.pose=P.stand;r.beatT=(r.beatT||0)+dt;if(r.beatT>15){r.beatT=0;const s=LM[(r.id+Math.floor(S.t/600))%LM.length];goTo(r,s.corners[Math.floor(rnd()*4)]);}}
   earn(r,dt/HOUR);}
  function crime(r,kind,x,z,chance=1){// someone saw it: cops close by give chase, others call it in
   for(const c of S.residents){if(c.job!=='cop'||c.inside||c.jail||c.hosp)continue;const d=dist(c.x,c.z,x,z);if(d<18&&rnd()<chance*.7){c.brain.react('chase',{for:40,power:2,x,z,who:r.id});return;}}
   if(rnd()<chance*.5)S.alerts.push({x,z,who:r.id,t:S.t});}
  function arrest(cop,q){q.jail=HOUR*between(10,16);q.act=A.jail;q.brain.hold(true);q.inside=true;q.goal=null;S.stats.jailed++;
   remember(q,`was arrested by Officer ${cop.last}`,-7,cop.id);remember(cop,`arrested ${nameOf(q)}`,3,q.id);bond(cop,q,-20);note(`Officer ${cop.last} arrested ${nameOf(q)}${q.life?`, ${LIVES[q.life]||q.life}`:''}.`,'crime');
   // a spell inside makes some go straight
   if(q.life&&['pickpocket','carthief','hustler'].includes(q.life)&&rnd()<.35){q.reform=true;}}
  function talk(a,b){bond(a,b,between(2,7)*(has(a,'merry')||has(b,'merry')?1.4:1));
   // news travels: a strong opinion of a player, and the reason for it, passes to a friend (monks under a vow of silence keep it)
   if(a.life==='monk'&&a.vows)return;
   for(const [x,y] of [[a,b],[b,a]]){for(const [pid,v] of Object.entries(x.op)){if(Math.abs(v)<20)continue;const trust=(y.friends[x.id]||0)>0?.35:.15;const before=y.op[pid]||0;y.op[pid]=clamp(before+(v-before)*trust,-100,100);
     if(Math.abs(before)<10&&rnd()<.6){const m=x.mem.find(m=>m.about==='p:'+pid&&/^saw /.test(m.text));if(m)remember(y,`${x.first} told me ${x.sex==='f'?'she':'he'} ${m.text}`,Math.sign(v)*3,'p:'+pid);}}
    // and the hustler's cures: one who found out tells the other
    if(x.cured?.found&&y.cured&&!y.cured.found&&y.cured.by===x.cured.by){y.cured.found=true;remember(y,`found out ${y.cured.cure} is coloured water`,-5,x.cured.by);}}}

  // ------------------------------------------------------------------ shows: sermons, tricks, blessings, speeches
  function show(r,kind,x,z,ctx){let s=S.shows.find(s=>s.by===r.id);if(!s){s={by:r.id,kind,x,z,since:S.t};S.shows.push(s);}return s;}
  function endShow(r){const i=S.shows.findIndex(s=>s.by===r.id);if(i>=0)S.shows.splice(i,1);}
  function preach(r,dt){r.preachT=(r.preachT||0)+dt;if(r.preachT<40)return;r.preachT=0;
   for(const o of S.residents){if(o===r||o.inside||dist(o.x,o.z,r.x,r.z)>10)continue;
    const pull=(has(o,'devout')?5:has(o,'doubter')?-3:has(o,'timid')?1.5:.5)*(o.v===0||o.pose!==P.walk?1.6:1);o.faith=clamp(o.faith+pull);
    if(o.faith>62&&!o.life&&!o.gang&&o.job!=='cop'){o.life='follower';o.leader=r.id;bond(o,r,20);remember(o,`started following ${nameOf(r)}`,5,r.id);note(`${nameOf(o)} has joined ${r.first} ${r.last}'s followers.`,'life');}}
   r.fame=clamp(r.fame+.4);}
  function judgeTrick(o,mag,s){if(!mag)return;
   if(s.fake){if(has(o,'doubter')||has(o,'stern')||(o.job==='inventor'&&rnd()<.6)){if(rnd()<.3){mag.fame=clamp(mag.fame-12);mag.exposed=(mag.exposed||0)+1;S.stats.exposed++;remember(o,`caught ${nameOf(mag)} faking a trick`,2,mag.id);bond(o,mag,-15);
      if(mag.exposed%3===1)note(`${nameOf(o)} caught the magician ${nameOf(mag)} faking it: ${nameOf(mag)} ${s.trick}.`,'life');
      if(S.demigod===mag.id&&mag.exposed>2)fall(mag,'was caught faking a wonder');}}
    else{o.faith=clamp(o.faith+3);mag.fame=clamp(mag.fame+2);bond(o,mag,3);}}
   else{mag.fame=clamp(mag.fame+1.2);if(o.money>5){o.money-=1;mag.money+=1;}bond(o,mag,2);}}

  // ------------------------------------------------------------------ gangs and the blocks they hold
  function turf(r){const g=S.gangs[r.gang];if(!g)return;const s=lm(g.block);
   // a shop on the block pays them, or the keeper remembers it
   const shop=S.shops.find(sh=>sh.open&&sh.lm===s.id&&!sh.paid);if(shop){shop.paid=day();shop.till=Math.max(0,shop.till-15);r.money+=15;const k=byId.get(shop.owner);if(k){remember(k,`paid ${g.name} to be left alone`,-4,r.id);bond(k,r,-10);}}
   // the other gang on this block: a fight
   const rival=S.residents.find(o=>o.gang&&o.gang!==r.gang&&!o.inside&&dist(o.x,o.z,r.x,r.z)<10);
   if(rival){const lose=rnd()<.5?r:rival,win=lose===r?rival:r;hurt(lose,`was beaten by ${nameOf(win)} of ${S.gangs[win.gang].name}`,win.id);S.gangs[win.gang].power+=1;S.gangs[lose.gang].power-=1;crime(win,'fight',win.x,win.z,.8);
    if(S.gangs[win.gang].power-S.gangs[lose.gang].power>6&&S.gangs[lose.gang].block===blockOf(r.x,r.z).id){const b=S.gangs[lose.gang].block;S.gangs[lose.gang].block=pick(LM.filter(x=>x.use==='homes'&&x.id!==S.gangs[win.gang].block)).id;S.gangs[win.gang].power-=3;note(`${cap(S.gangs[win.gang].name)} ran ${S.gangs[lose.gang].name} off the ${lm(b).name} block.`,'crime');}}}
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  function hurt(r,why,by){r.hosp=HOUR*between(6,14);r.act=A.hospital;r.brain.hold(true);r.inside=true;r.goal=null;r.health=40;remember(r,why,-8,by??null);const c=useOf('clinic');r.x=c.front.x;r.z=c.front.z;}

  // ------------------------------------------------------------------ the life of the city, once a city hour and once a day
  const monks=()=>S.residents.filter(r=>r.life==='monk');
  const homeless=()=>S.residents.filter(r=>r.life==='homeless');
  function feedPoor(n){const h=homeless();if(h.length)pick(h).money+=n;}
  function hourly(){
   // demand and takings, debts and closings
   const openN=S.shops.filter(s=>s.open).length||1;for(const s of S.shops){if(!s.open)continue;const kind=BIZ[s.biz].kind;s.till+=(kind==='food'||kind==='bar'?0:between(0,2.6)*14/openN)-1.2;const keeper=byId.get(s.owner);if(keeper&&keeper.jail)s.till-=2;}
   // a cure found out
   for(const r of S.residents)if(r.cured&&!r.cured.found&&day()>r.cured.d&&rnd()<.04){r.cured.found=true;remember(r,`found out ${r.cured.cure} is coloured water`,-5,r.cured.by);const h=byId.get(r.cured.by);if(h){bond(r,h,-30);if(rnd()<.5)crime(h,'hustle',h.x,h.z,.6);}}
   S.alerts=S.alerts.filter(a=>S.t-a.t<HOUR*1.5);
   for(const [pid,w] of Object.entries(S.wanted)){S.wanted[pid]=Math.max(0,w-.5);if(!S.wanted[pid])delete S.wanted[pid];}
  }
  function daily(){
   const d=day();
   // ages, and the old leave the city for good one way or another
   for(const r of [...S.residents]){r.age+=1;if(r.age>84&&rnd()<.12){remove(r,`${nameOf(r)} died in ${r.sex==='f'?'her':'his'} sleep, at ${r.age}.`,'died');continue;}
    if(r.money<-60&&rnd()<.3&&r.life!=='homeless'&&r.life!=='monk'){r.life='homeless';r.home=null;remember(r,'lost my rent and my room',-9);note(`${nameOf(r)} lost ${r.sex==='f'?'her':'his'} room and sleeps out now.`,'life');}
    // rent
    if(r.home&&r.life!=='monk'){r.money-=6;S.fund=Math.min(2000,S.fund+1.2);}}// a part of every rent goes to what the city builds next
   works(d);
   // newcomers keep the city at its size; it grows denser with each age
   S.target=(S.base||118)+Math.min(S.era,5)*10;
   while(S.residents.length<S.target){const job=wantedJob();const r=addResident({job,age:Math.round(between(18,40))});S.stats.arrived++;note(`${nameOf(r)} came to Nu Apple${JOBS[job]?.at?' to work as a '+JOBS[job].name:''}.`,'people');if(rnd()<.6)break;}
   // ways of life taken up and given up
   for(const r of S.residents){
    if(r.reform&&!r.jail){r.reform=false;r.life=null;remember(r,'went straight',4);}
    if(!r.life&&!r.gang&&r.age>=20&&r.job!=='cop'){
     if(has(r,'devout')&&!has(r,'proud')&&r.faith>50&&rnd()<.06&&monks().length<10){r.life='monk';r.vows=1;r.home='gardens';r.job='none';r.money=Math.min(r.money,5);remember(r,'took vows and joined the order by the Sunken Gardens',8);note(`${nameOf(r)} took vows and joined the order by the Sunken Gardens.`,'life');continue;}
     if((has(r,'curious')||has(r,'merry'))&&rnd()<.04&&S.residents.filter(o=>o.life==='magician').length<4){r.life='magician';remember(r,'started doing tricks on the street',5);note(`${nameOf(r)} has started doing magic in the street.`,'life');continue;}
     if((has(r,'jealous')||r.money<5)&&rnd()<.05&&S.residents.filter(o=>['pickpocket','carthief'].includes(o.life)).length<6){r.life=rnd()<.6?'pickpocket':'carthief';continue;}
     if(has(r,'proud')&&rnd()<.03&&S.residents.filter(o=>o.life==='hustler').length<3){r.life='hustler';r.cure=pick(CURES);continue;}}
    if(r.life==='monk'&&r.vows&&(has(r,'restless')&&rnd()<.08)){r.life=null;r.vows=0;r.home=homeFor();r.job=wantedJob();remember(r,'left the order',-2);note(`${nameOf(r)} left the order and went back to the city.`,'life');}
    if(r.life==='homeless'&&r.home)r.life=null;
    if(!r.job||r.job==='none'){if(r.life!=='monk'&&r.life!=='homeless'&&r.age<66&&rnd()<.4){r.job=wantedJob();}}
    // the young and poor are drawn into a gang
    if(!r.gang&&!r.life&&r.age<30&&r.job!=='cop'&&(has(r,'brave')||has(r,'jealous'))&&r.money<60&&rnd()<.08){const g=GANGS[rnd()<.5?0:1].id;r.gang=g;remember(r,`joined ${S.gangs[g].name}`,3);}}
   for(const r of S.residents){if(!has(r,'devout'))r.faith=clamp(r.faith-2);if(r.life==='follower'&&r.faith<45){r.life=null;remember(r,'stopped going to the sermons',-1);}}
   // the preacher: if the pulpit is empty, the most faithful follower takes it
   if(!byId.get(S.preacher)||byId.get(S.preacher).life!=='preacher'){const f=S.residents.filter(r=>r.life==='follower').sort((a,b)=>b.faith-a.faith)[0]||S.residents.filter(r=>!r.life&&!r.gang&&r.job!=='cop'&&r.age>=25&&has(r,'devout')).sort((a,b)=>b.faith-a.faith)[0];if(f){f.life='preacher';f.job='preacher';S.preacher=f.id;for(const o of S.residents)if(o.life==='follower')o.leader=f.id;note(`${nameOf(f)} has taken up the street preacher's pulpit.`,'life');}}
   // one demigod at a time: the most renowned person is taken for something more
   if(!S.demigod){const c=S.residents.filter(r=>r.fame>=55&&!r.jail&&r.life!=='monk'&&r.life!=='preacher'&&r.life!=='mayor').sort((a,b)=>b.fame-a.fame)[0];if(c&&rnd()<.5){const was=c.life;c.life='demigod';c.was=was;S.demigod=c.id;note(`People have started saying ${nameOf(c)} is more than a person.`,'life');remember(c,'was taken for a demigod',6);}}
   else{const g=byId.get(S.demigod);if(!g)S.demigod=null;else if(g.fame<30)fall(g,'was forgotten');else g.fame=clamp(g.fame-1.5);}
   // shops: a quiet one closes, a free bay opens with whoever has saved enough
   for(const s of S.shops){if(!s.open)continue;s.paid=0;const keeper=byId.get(s.owner);
    if(s.till<0||(!keeper||keeper.jail>HOUR*8)){close(s);continue;}
    if(keeper){keeper.money+=s.till*.5;s.till*=.4;}}
   for(const s of S.shops)if(s.fitting&&d>=s.fitting){s.fitting=0;s.open=true;s.since=d;const k=byId.get(s.owner);note(`${BIZ[s.biz].name} opened on the ${bn(lm(s.lm))} block${k?', kept by '+nameOf(k):''}.`,'business');S.stats.opened++;}
   const free=S.shops.filter(s=>!s.open&&!s.fitting);
   if(free.length&&S.times.kind!=='bust'&&S.shops.filter(s=>s.open).length<6+Math.min(S.era,5)*3+5+Math.min(S.later,8)){const b=S.residents.filter(r=>r.money>(S.times.kind==='boom'?100:150)&&!r.life&&r.age<70&&r.job!=='cop'&&(has(r,'diligent')||has(r,'proud')||has(r,'curious'))).sort((a,b)=>b.money-a.money)[0];
    if(b){const s=pick(free);const kinds=BIZ.map((z,i)=>i).filter(i=>!BIZ[i].find||S.finds.includes(BIZ[i].find)).filter(i=>!S.shops.some(x=>(x.open||x.fitting)&&x.biz===i));const newer=kinds.filter(i=>BIZ[i].find);
     s.biz=newer.length&&rnd()<.6?pick(newer):kinds.length?pick(kinds):s.biz;s.owner=b.id;s.fitting=d+1;s.till=20;b.money-=120;b.job='shopkeeper';b.work=S.shops.indexOf(s);remember(b,`put my savings into ${BIZ[s.biz].name}`,6);note(`Builders are fitting out a new ${BIZ[s.biz].name} on the ${bn(lm(s.lm))} block.`,'business');}}
   // good times and hard times come round: in hard times money is short, weak shops close and nobody opens; in a boom it is the other way
   {const T=S.times;if(d>=T.until){if(T.kind==='steady'){const r=rnd();if(r<.07){T.kind='bust';T.until=d+3+Math.floor(rnd()*4);note('Hard times in Nu Apple: money is short and the shops are struggling.','business');}
     else if(r<.15){T.kind='boom';T.until=d+3+Math.floor(rnd()*3);note('Boom times in Nu Apple: money is moving and everybody wants to open something.','business');}}
    else{note(T.kind==='bust'?'The hard times are easing in Nu Apple.':'The boom is over in Nu Apple; things are settling.','business');T.kind='steady';T.until=d+2;}}
    if(T.kind==='bust'){for(const r of S.residents)r.money=Math.max(0,r.money*.93);for(const s of S.shops)if(s.open&&s.till<40&&rnd()<.12)close(s);}
    if(T.kind==='boom')for(const r of S.residents)if(r.job&&r.job!=='none')r.money+=6;}
   // discoveries make ages
   for(const f of FINDS)if(!S.finds.includes(f.id)&&S.know>=f.know){S.finds.push(f.id);const inv=S.residents.filter(r=>r.job==='inventor').sort((a,b)=>b.fame-a.fame)[0];if(inv){inv.fame=clamp(inv.fame+15);remember(inv,`worked out ${f.name.toLowerCase()}`,8);}
    note(`${f.name}! ${inv?nameOf(inv)+' worked it out. ':''}${f.text}`,'discovery');const era=ERAS.reduce((e,x,i)=>S.finds.length>=x.at?i:e,0);if(era>S.era){S.era=era;note(`Nu Apple enters the age of ${ERAS[era].name}.`,'age');}}
   // past the last discovery, each new age needs more than the one before
   if(S.finds.length>=FINDS.length&&S.know>=FINDS[FINDS.length-1].know+(S.later+1)*450+S.later*S.later*20){S.later++;note(`Nu Apple enters the ${laterName()}.`,'age');}
   S.know+=S.shops.filter(s=>s.open).length*.3*(1+.05*Math.min(S.later,10))*(S.times.kind==='bust'?.6:S.times.kind==='boom'?1.3:1);
   // the mayor: an election every third day
   if(!S.election&&(d%3===0||!S.mayor))callElection();else if(S.election&&d>=S.election.closes)countVotes();
   // the order keeps its vows: what a monk is given goes to the poor
   for(const m of monks())if(m.money>5){feedPoor(m.money-5);m.money=5;}
  }
  function close(s){s.open=false;const k=byId.get(s.owner);note(`${BIZ[s.biz].name} on the ${bn(lm(s.lm))} block has closed.`,'business');S.stats.closed++;if(k){remember(k,`had to close ${BIZ[s.biz].name}`,-7);k.job='none';k.work=null;}s.owner=null;s.till=0;}
  function fall(g,why){g.life=g.was&&g.was!=='demigod'?g.was:null;S.demigod=null;g.fame=clamp(g.fame-25);remember(g,'stopped being taken for a demigod',-6);note(`${nameOf(g)} ${why}; nobody calls ${g.sex==='f'?'her':'him'} a demigod now.`,'life');}
  const PLANS={police:'more police on the streets',shelter:'a roof for everyone who sleeps out',lights:'brighter streets and new shops'};
  function callElection(){const c=S.residents.filter(r=>r.age>=30&&!r.jail&&!['monk','homeless','pickpocket','carthief'].includes(r.life)&&!r.gang).map(r=>[r,Object.values(r.friends).filter(v=>v>20).length*3+r.fame+Math.min(30,r.money/10)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([r])=>r);
   if(c.length<2)return;for(const r of c)r.plan=has(r,'stern')||has(r,'brave')?'police':has(r,'kind')||has(r,'generous')||has(r,'devout')?'shelter':'lights';
   S.election={opened:day(),closes:day()+1,candidates:c.map(r=>r.id),votes:{},voted:[]};note(`An election! ${c.map(r=>`${nameOf(r)} (${PLANS[r.plan]})`).join(', ')} want to be mayor.`,'civic');}
  function castVote(r){const E=S.election;if(!E||E.voted.includes(r.id))return;let best=null,bs=-1e9;
   for(const id of E.candidates){const c=byId.get(id);if(!c)continue;let s=(r.friends[id]||0)+c.fame*.3+rnd()*10;if(c.plan==='police'&&(has(r,'timid')||has(r,'stern')||r.job==='cop'))s+=20;if(c.plan==='shelter'&&(has(r,'kind')||r.life==='homeless'))s+=20;if(c.plan==='lights'&&(has(r,'merry')||r.job==='shopkeeper'))s+=20;if(r.gang&&c.plan==='police')s-=30;if(s>bs){bs=s;best=id;}}
   if(best!=null){E.votes[best]=(E.votes[best]||0)+1;E.voted.push(r.id);}}
  function countVotes(){const E=S.election;S.election=null;const ranked=E.candidates.map(id=>[id,E.votes[id]||0]).sort((a,b)=>b[1]-a[1]);const w=byId.get(ranked[0][0]);if(!w)return;
   const old=S.mayor&&byId.get(S.mayor.id);if(old&&old!==w&&old.life==='mayor')old.life=null;
   S.mayor={id:w.id,plan:w.plan,since:day(),votes:ranked[0][1]};if(!w.life||w.life==='follower')w.life='mayor';w.fame=clamp(w.fame+20);remember(w,'was elected mayor',9);
   note(`${nameOf(w)} is mayor of Nu Apple with ${ranked[0][1]} votes, promising ${PLANS[w.plan]}.`,'civic');
   if(w.plan==='police'){const c=S.residents.filter(r=>r.job==='none'&&r.age<55&&!r.life&&!r.gang).slice(0,2);for(const r of c){r.job='cop';remember(r,'joined the police',4);}}}
  function wantedJob(){const count={};for(const r of S.residents)count[r.job]=(count[r.job]||0)+1;
   const open=S.shops.filter(s=>s.open&&!byId.get(s.owner));if(open.length)return 'shopkeeper';
   const short=Object.entries(JOBS).filter(([k,j])=>j.n&&k!=='preacher'&&k!=='retired'&&(count[k]||0)<j.n);return short.length?pick(short)[0]:'none';}
  function remove(r,text,why){const i=S.residents.indexOf(r);if(i<0)return;S.residents.splice(i,1);byId.delete(r.id);mind.remove(r.brain);S.stats[why==='died'?'died':'left']++;note(text,'people');
   for(const o of S.residents){if((o.friends[r.id]||0)>40)remember(o,`lost ${nameOf(r)}`,-6);delete o.friends[r.id];}
   for(const s of S.shops)if(s.owner===r.id)close(s);if(S.demigod===r.id)S.demigod=null;if(S.mayor?.id===r.id)S.mayor=null;endShow(r);}

  // ------------------------------------------------------------------ players: what the city remembers of them
  const WEIGHT={carjack:-35,gunfire:-10,hurt:-40,kill:-60,runover:-45,blast:-30,wreck:-50,kindness:30,chip:14};
  const SAW={carjack:n=>`saw ${n} drag a driver out of a car`,gunfire:n=>`heard ${n} shooting in the street`,hurt:n=>`saw ${n} attack someone`,kill:n=>`saw ${n} shoot someone dead`,runover:n=>`saw ${n} run someone down`,blast:n=>`saw ${n} blow something up`,wreck:(n,w)=>`saw ${n} blow up ${wordOf(w)}`,kindness:n=>`saw ${n} give money to someone in need`,chip:(n,w)=>`saw ${n} put money in the box for ${wordOf(w)}`};
  function report({pid,name,kind,x,z,victim=null,work=null,what=null}){
   if(!WEIGHT[kind]||!pid)return {ok:false};pid=String(pid).slice(0,24);const who=String(name||'').replace(/[^\p{L}\p{N} ._'-]/gu,'').slice(0,20).trim()||'a stranger';
   // A building of theirs: one that stands, and where it stands.
   const W_=kind==='wreck'?S.works.find(q=>q.id===+work&&q.done):null;if(kind==='wreck'){const s=W_&&Works.site(W_.site);if(!s||dist(s.x,s.z,x,z)>12)return {ok:false};}
   // Money in the box on a building site: a quarter of the work done sooner, the next storey paid for, or help with what was broken.
   const C_=kind==='chip'?S.works.find(q=>q.id===+work):null;if(kind==='chip'){const s=C_&&Works.site(C_.site),o=C_&&Works.offer(C_,now());if(!s||dist(s.x,s.z,x,z)>12||!(what==='mend'?C_.done:o===what&&(what==='grow'?C_.done:what==='work')))return {ok:false};}
   const P_=S.players[pid]||={name:who,first:day(),crimes:0,kind:0};P_.name=who;P_.last=day();P_.lastT=S.t;if(WEIGHT[kind]<0)P_.crimes++;else P_.kind++;
   const R_=kind==='gunfire'||kind==='blast'||W_?40:28,w=WEIGHT[kind],blk=blockOf(x,z),seen=[];
   for(const r of S.residents){if(r.inside||r.jail||r.hosp)continue;const d=dist(r.x,r.z,x,z);if(d>R_)continue;seen.push(r);
    const k=(1-d/R_*.5)*(has(r,'kind')&&w>0?1.3:1)*(has(r,'stern')&&w<0?1.3:1);r.op[pid]=clamp((r.op[pid]||0)+w*k,-100,100);
    remember(r,`${SAW[kind](who,W_||C_)} on the ${bn(blk)} block`,Math.sign(w)*Math.min(9,Math.abs(w)/6),'p:'+pid);
    if(w<0&&d<20&&r.job!=='cop'&&kind!=='kindness')r.brain.react('flee',{for:12,power:1,x,z});
    // cops near enough come running; others call it in
    if(w<0&&r.job==='cop'&&d<30){S.alerts.push({x,z,t:S.t,pid});S.wanted[pid]=Math.min(5,(S.wanted[pid]||0)+.6);}
    else if(w<0&&rnd()<(has(r,'timid')?.2:.4)+(has(r,'brave')||has(r,'stern')?.2:0)){S.wanted[pid]=Math.min(5,(S.wanted[pid]||0)+.35);S.alerts.push({x,z,t:S.t,pid});}}
   // Whoever built it hears of it wherever they are, and so do the ones who live there.
   if(W_){const by=byId.get(W_.by);if(by){by.op[pid]=-100;remember(by,`${who} blew up ${wordOf(W_)}, which I built`,-9,'p:'+pid);}
    for(const r of S.residents)if(r!==by&&r.home===`work-${W_.id}`){r.op[pid]=clamp((r.op[pid]||0)-70,-100,100);remember(r,`${who} blew up the house I live in`,-9,'p:'+pid);}}
   if(C_){const by=byId.get(C_.by),first=!(C_.gifts||[]).some(g=>g.id===pid),up=C_.kind==='garden'?'a greenhouse':'another storey';if(what!=='mend')Works.thank(C_,pid,who,Works.price(C_,what));
    if(by){by.op[pid]=clamp((by.op[pid]||0)+(what==='mend'?60:30),-100,100);if(first||what!=='work')remember(by,what==='mend'?`${who} paid to mend ${wordOf(C_)}, which I built`:what==='grow'?`${who} paid for ${up} on ${wordOf(C_)}`:`${who} chipped in for ${wordOf(C_)}, which I am building`,8,'p:'+pid);}
    if(what!=='work')for(const r of S.residents)if(r!==by&&r.home===`work-${C_.id}`)r.op[pid]=clamp((r.op[pid]||0)+(what==='mend'?40:15),-100,100);
    if(what==='work'){Works.hurry(C_);if(C_.t1-now()<.002)C_.t1=now();if(first)note(`${cap(who)} chipped in for ${wordOf(C_)} on ${placeOf(C_)}.`,'building');}
    else if(what==='grow'){C_.paid=true;note(`${cap(who)} has paid for ${up} on ${wordOf(C_)}, on ${placeOf(C_)}.`,'building');}
    works(day());return {ok:true,witnesses:seen.length,wanted:+(S.wanted[pid]||0).toFixed(2)};}
   const v=victim!=null&&byId.get(+victim);
   if(v){if(kind==='kindness'){v.money+=5;v.brain.satisfy('hunger',10);v.op[pid]=clamp((v.op[pid]||0)+45,-100,100);remember(v,`${who} gave me five dollars`,6,'p:'+pid);}
    else if(kind==='hurt'||kind==='kill'||kind==='runover'){v.op[pid]=-100;hurt(v,`was ${kind==='runover'?'run down':kind==='kill'?'shot and left for dead':'hurt'} by ${who} on the ${bn(blk)} block`,'p:'+pid);
     for(const [fid,b] of Object.entries(v.friends))if(b>30){const f=byId.get(+fid);if(f){f.op[pid]=clamp((f.op[pid]||0)-30,-100,100);remember(f,`${who} put my friend ${v.first} in the clinic`,-7,'p:'+pid);}}}
    else if(kind==='carjack'){v.op[pid]=-90;remember(v,`${who} dragged me out of my own car`,-9,'p:'+pid);}}
   if(Math.abs(w)>=30&&seen.length)note(`${cap(who)} ${({carjack:'stole a car from its driver',hurt:'attacked someone',kill:'shot someone',runover:'ran someone down',blast:'set off an explosion',wreck:W_&&`blew up ${wordOf(W_)}`,kindness:'helped someone out'})[kind]} on the ${bn(blk)} block; ${seen.length} saw it${W_?', and the builders are on their way':''}.`,w>0?'kindness':'crime');
   const ids=Object.keys(S.players);if(ids.length>600){ids.sort((a,b)=>(S.players[a].lastT||0)-(S.players[b].lastT||0));for(const id of ids.slice(0,100)){delete S.players[id];delete S.wanted[id];for(const r of S.residents)delete r.op[id];}}
   return {ok:true,witnesses:seen.length,wanted:+(S.wanted[pid]||0).toFixed(2)};}
  function view(pid){pid=String(pid||'');const P_=S.players[pid];if(!P_)return null;
   const blocks={},sum={};for(const r of S.residents){const v=r.op[pid];if(v==null)continue;const b=r.home&&!houses.has(r.home)?lm(r.home).id:blockOf(r.x,r.z).id;blocks[b]=(blocks[b]||0)+v;sum[b]=(sum[b]||0)+1;}
   for(const b in blocks)blocks[b]=Math.round(blocks[b]/Math.max(3,sum[b]));
   const people={};for(const r of S.residents)if(r.op[pid]&&Math.abs(r.op[pid])>=5)people[r.id]=Math.round(r.op[pid]);
   return {name:P_.name,wanted:+(S.wanted[pid]||0).toFixed(2),blocks,people,crimes:P_.crimes,kind:P_.kind};}

  // ------------------------------------------------------------------ the brains
  const mind=Brain.group({near:1e9,far:2e9,budget:16});
  const NEEDS={hunger:{rate:3.4,start:20},rest:{rate:4.6,start:15},social:{rate:3,start:25},spirit:{rate:1.2,start:20}};
  const SHIFTS={day:[[0,'sleep'],[7,'free'],[8,'work'],[16,'free'],[23,'sleep']],late:[[0,'free'],[3,'sleep'],[11,'free'],[12,'work'],[20,'free']],night:[[0,'work'],[5,'free'],[8,'sleep'],[16,'free'],[20,'work']]};
  const RETIRED=[[0,'sleep'],[8,'free'],[22,'sleep']];
  function wire(r,state=null){r.brain=Brain.create({id:r.id,seed:r.look||r.id,needs:{...NEEDS,spirit:{...NEEDS.spirit,rate:has(r,'devout')?2.4:has(r,'doubter')?.2:1}},schedule:JOBS[r.job]?.at?SHIFTS[r.shift]:RETIRED,actions:ACTIONS,offset:(r.id%5)-2,state});byId.set(r.id,r);mind.add(r.brain);}
  function addResident(o){const r=makeResident(o);const d=doorOf(r)||pick(doorways);r.x=d.x;r.z=d.z;r.inside=!!r.home;S.residents.push(r);wire(r);return r;}
  function restore(saved){const s=JSON.parse(JSON.stringify(saved));s.shows=[];s.alerts=[];return s;}
  if(saved){for(const r of S.residents){const st=r.brain;r.brain=null;r.path=null;r.goal=null;wire(r,st);if(r.jail||r.hosp)r.brain.hold(true);}}
  else{
   // the first people: jobs filled from the table, the gaps left for newcomers; a few with no roof; the shops' keepers
   S.shops=shopSpots.map((sp,i)=>({...sp,biz:i%16,open:i<15,owner:null,till:20,since:0,fitting:0,paid:0}));
   for(const [job,J] of Object.entries(JOBS))for(let k=0;k<J.n;k++)if(job!=='none')addResident({job,age:job==='retired'?Math.round(between(66,82)):job==='student'?Math.round(between(18,23)):undefined});
   for(let k=0;k<5;k++)addResident({job:'none',life:'homeless',home:null});
   while(S.residents.length<people)addResident({job:'none'});
   const keepers=S.residents.filter(r=>['shopkeeper','cook','bartender'].includes(r.job));
   for(const s of S.shops.filter(s=>s.open)){const kind=BIZ[s.biz].kind,want=kind==='food'?'cook':kind==='bar'?'bartender':'shopkeeper';const k=keepers.find(r=>r.job===want&&r.work==null)||keepers.find(r=>r.work==null);if(k){k.work=S.shops.indexOf(s);s.owner=k.id;}}
   for(const r of keepers)if(r.work==null)r.job='none';
   // friends: neighbours and workmates know each other a little, some well
   for(const r of S.residents){const near=S.residents.filter(o=>o!==r&&((o.home&&o.home===r.home)||(o.job===r.job&&JOBS[o.job]?.at)));for(let k=0;k<3&&near.length;k++)bond(r,pick(near),between(10,45));}
   // the preacher, the gangs and their blocks, a magician or two
   const pr=S.residents.find(r=>r.job==='preacher');if(pr){pr.life='preacher';pr.sex='m';pr.first=pick(FIRST.m);pr.age=52;S.preacher=pr.id;pr.fame=30;}
   const homesL=LM.filter(s=>s.use==='homes');GANGS.forEach((g,i)=>{S.gangs[g.id]={...g,block:homesL[(i*3+1)%homesL.length].id,power:10};});
   for(const r of S.residents.filter(r=>r.age<30&&!r.life&&r.job!=='cop').slice(0,10)){r.gang=GANGS[r.id%2].id;}
   for(const r of S.residents.filter(r=>!r.life&&!r.gang&&has(r,'merry')).slice(0,2))r.life='magician';
   for(const r of S.residents.filter(r=>!r.life&&!r.gang&&has(r,'jealous')).slice(0,2))r.life='pickpocket';
   for(const r of S.residents.filter(r=>!r.life&&!r.gang&&has(r,'proud')).slice(0,1))r.life='hustler';
   for(const r of S.residents.filter(r=>!r.life&&!r.gang&&has(r,'devout')).slice(0,3)){r.life='monk';r.vows=1;r.home='gardens';r.job='none';}
   for(const r of S.residents.filter(r=>!r.life&&!r.gang&&has(r,'restless')&&r.money<60).slice(0,1))r.life='carthief';
   for(const r of S.residents)if(!r.brain||r.life==='monk'){mind.remove(r.brain);wire(r);}
   // everybody starts where the hour finds them: outdoors near home, or inside
   for(const r of S.residents){const d=doorOf(r)||pick(doorways);r.x=d.x;r.z=d.z;r.inside=!!r.home&&rnd()<.4;}
   note('Nu Apple wakes: '+S.residents.length+' people, '+S.shops.filter(s=>s.open).length+' shops open.','city');}

  // ------------------------------------------------------------------ the clock
  let hourMark=Math.floor(S.t/HOUR),dayMark=day(),acc=0;
  function tick(dt){
   S.t+=dt;const ctx={hour:hour(),hoursPerSecond:1/HOUR,day:day()};
   for(let k=0;k<6&&queue.length;k++)route(queue.shift());
   for(const r of S.residents){
    if(r.jail){r.jail-=dt;r.act=A.jail;if(r.jail<=0){r.jail=0;r.brain.hold(false);const p=useOf('precinct').front;r.x=p.x;r.z=p.z;r.inside=false;remember(r,'was let out of the cells',-2);}continue;}
    if(r.hosp){r.hosp-=dt;r.act=A.hospital;if(r.hosp<=0){r.hosp=0;r.health=100;r.brain.hold(false);const c=useOf('clinic').front;r.x=c.x;r.z=c.z;r.inside=false;}continue;}
    if(r.away){r.away-=dt;if(r.away<=0){r.away=0;r.inside=false;r.brain.hold(false);}else continue;}
   }
   mind.tick(dt,ctx);
   if(S.shows.length)S.shows=S.shows.filter(s=>byId.has(s.by)&&!byId.get(s.by).inside);
   const h=Math.floor(S.t/HOUR);if(h!==hourMark){hourMark=h;hourly();}
   const d=day();if(d!==dayMark){dayMark=d;S.day=d;daily();}
  }

  // ------------------------------------------------------------------ what the page sees
  const r2=v=>Math.round(v*100)/100;
  // every half second: where the people out of doors are and what they are doing
  function frame(){const p=[];for(const r of S.residents){if(r.inside||r.jail||r.hosp||r.away)continue;p.push([r.id,r2(r.x),r2(r.z),r2(r.yaw),r.pose,r.act]);}
   return {t:r2(S.t),hour:+hour().toFixed(2),day:day(),era:S.era,p,shows:S.shows.map(s=>[s.by,s.kind,r2(s.x),r2(s.z),s.trick||'',s.fake?1:0])};}
  // every so often: who everybody is
  const ordinal=n=>['','','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'][n]||n+'th';
  function laterName(){const l=S.later-1,r=Math.floor(l/LATER.length)+1,n=LATER[l%LATER.length];return r>1?`${n}, the ${ordinal(r)}`:n;}
  const eraName=()=>S.later>0?laterName():ERAS[S.era].name;
  function full(){return {version:VERSION,era:S.era,eraName:eraName(),later:S.later,times:S.times.kind,finds:S.finds.slice(),know:Math.round(S.know),day:day(),works:S.works.map(w=>({id:w.id,site:w.site,kind:w.kind,style:w.style,level:w.level,t0:r2(w.t0*10)/10,t1:r2(w.t1*10)/10,name:w.name,who:w.who,...(w.gift?{gift:w.gift}:{}),...(w.paid?{paid:true}:{})})),
   mayor:S.mayor?{...S.mayor,plan:PLANS[S.mayor.plan]}:null,election:S.election?{candidates:S.election.candidates,closes:S.election.closes,voted:S.election.voted.length}:null,demigod:S.demigod,preacher:S.preacher,
   gangs:Object.values(S.gangs).map(g=>({id:g.id,name:g.name,block:g.block,colour:g.colour,members:S.residents.filter(r=>r.gang===g.id).length})),
   shops:S.shops.map(s=>({x:s.x,z:s.z,yaw:s.yaw,side:s.side,lm:s.lm,biz:s.biz,name:BIZ[s.biz].name,open:s.open,fitting:!!s.fitting,owner:s.owner})),
   blocks:LM.map(s=>({id:s.id,name:s.name,x:s.x,z:s.z})),news:S.news.slice(-12),
   people:S.residents.map(r=>({id:r.id,name:nameOf(r),sex:r.sex,age:r.age,look:r.look,job:r.job,jobName:JOBS[r.job]?.name||r.job,life:r.life,lifeName:r.life?LIVES[r.life]:null,gang:r.gang,home:r.home,homeName:r.home?(r.home==='gardens'?'the order by the Sunken Gardens':lm(r.home).name):null,
    work:r.work!=null&&S.shops[r.work]?BIZ[S.shops[r.work].biz].name:null,traits:r.traits,fame:Math.round(r.fame),doing:doing(r),inside:!!r.inside,
    friends:Object.entries(r.friends).filter(([,v])=>v>25).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id])=>nameOf(byId.get(+id))).filter(n=>n!=='someone'),
    mem:r.mem.slice(-4).map(m=>m.text)}))};}
  function doing(r){const J=JOBS[r.job],sh=r.work!=null?S.shops[r.work]:null;
   switch(ACTS[r.act]){
    case 'sleep':return r.home?'asleep at home':'asleep in a doorway';case 'home':return 'at home';case 'eat':return r.meal?'eating at '+BIZ[r.meal.biz].name:'having something to eat at home';
    case 'work':return sh?`working at ${BIZ[sh.biz].name}`:r.job==='cop'?'on the beat':r.job==='sweeper'?'sweeping the street':r.job==='builder'&&S.works.some(w=>!w.done)?`building ${wordOf(S.works.find(w=>!w.done))}`:J?.at?`at work (${J.name})`:'looking for work';
    case 'cab':return r.job==='driver'?'driving a cab':'out of town for a while';case 'social':return 'meeting a friend';case 'stroll':return 'out for a walk';case 'pray':return 'praying';case 'vote':return 'queueing to vote';
    case 'preach':return 'preaching to the street';case 'sermon':return 'listening to the preacher';case 'meditate':return 'sitting in silence with the order';case 'alms':return 'asking for alms';
    case 'perform':return 'doing magic tricks for a crowd';case 'watch':return 'watching a show';case 'pickpocket':return 'loitering in the crowd';case 'boost':return 'looking over the parked cars';
    case 'hustle':return `selling ${r.cure||'a cure'} on the corner`;case 'beg':return 'asking for spare change';case 'corner':return `holding the corner for ${S.gangs[r.gang]?.name||'the gang'}`;case 'bless':return 'blessing people who come';
    case 'takein':return 'helping someone off the street';case 'campaign':return 'giving a speech: vote for me';case 'jail':return 'in the cells at the precinct';case 'hospital':return 'in the clinic';case 'flee':return 'running from trouble';case 'chase':return 'chasing someone';
    default:return 'standing about';}}
  function save(){return JSON.stringify({...S,residents:S.residents.map(r=>({...r,brain:r.brain.toJSON(),path:null,goal:null,wait:false,show:null,meal:null,spot:null,bed:null,alert:null}))});}
  return {state:S,tick,report,view,frame,full,save,byId:id=>byId.get(+id),doing,day,hour,grid,events,shops:()=>S.shops,
   debug:{daily,hourly,callElection,countVotes,crime,arrest,talk,PLANS}};
 }
 root.NuAppleSociety={create,decodeWalk,VERSION,HOUR,JOBS,LIVES,BIZ,FINDS,ERAS,POSES,ACTS,GANGS};
})(typeof window!=='undefined'?window:globalThis);
