'use strict';
// NU APPLE WORKS: what the residents of Nu Apple build, and where. Pure data and rules, shared by the city itself
// (nu-apple-society.js on the game server) and the page that draws it (nu-apple-build.js). No THREE, DOM, clock or
// Math.random.
//
//   SITES   the empty lots, the small corners and the flat roofs, measured on the walking map and the roofs' heights:
//           at least 1.5 m of open pavement is left on every side, so nothing built ever closes a way through.
//           size: 'lot' (houses), 'yard' (5 x 5 m), 'corner' (4 x 3 m), 'roof' (y is the roof, lm the landmark under it)
//           face: the way the front looks (radians about y; 0 is +z)
//   KINDS   what can stand there, from which age, how many city days it takes, what it costs the building fund
//   plan(day)  the works standing on a city day, the same for everybody: what an older city starts from, and what a page
//           shows while the game host does not send any works of its own
// A work: {id, site, kind, style, level, t0, t1, by, name, who}; t0..t1 are city days with their fraction (the hours it is
// under construction); at level 2 and 3 only the new part is being built (levels: extra storeys, a greenhouse).
// Anybody can chip in cash at the box on the site (nu-apple-chip.js): offer(w, day) is what is asked for there, price() how
// much, hurry() what it does to a work under way, thank() whose name goes on the plate (gift). paid: its next level is paid
// for and comes next. local(saved) is a city of one's own for a page without a game host: it grows by what is paid in.
(function(root){
 const S=(id,size,x,z,w,d,face,more={})=>Object.freeze({id,size,x,z,w,d,face,...more}),Q=Math.PI/2;
 const SITES=Object.freeze([
  S('eastgate','lot',95,-39,8,6.6,0),S('southwest','lot',-72,-106,9,7,0),S('chapelyard','lot',-61,-102,6,7,Q),S('southyard','lot',20,-106,7,6,0),
  S('westgate','yard',-74,-34,5,5,0),S('templeside','yard',-23,-61,5,5,Q),S('southcourt','yard',20,-97,5,5,0),S('bellcourt','yard',30,-97,5,5,0),S('hotelback','yard',29,-107,5,5,0),
  S('mill','corner',-74,-69,4,3,0),S('arch','corner',-63,-68,4,3,0),S('schoolfront','corner',-42,-52,4,3,0),S('schoolback','corner',-41,-83,4,3,Math.PI),S('northroad','corner',-5,-31,4,3,0),S('sideroad','corner',43,-59,4,3,Q),
  S('hotelroof','roof',38,-80.8,9,7,0,{y:10,lm:'hotel'}),S('hotelroof2','roof',38,-72.4,9,5.6,0,{y:10,lm:'hotel'}),
  S('palaceroof','roof',-46.5,-62,8,6,0,{y:12,lm:'latheatre'}),S('palaceroof2','roof',-45.5,-71.4,8,6.4,0,{y:12,lm:'latheatre'}),
  S('gateroof','roof',-50.6,-40.4,6.4,4.2,0,{y:7,lm:'girard'}),S('gateroof2','roof',-41.4,-42.8,5,4.4,0,{y:7,lm:'girard'})]);
 const KINDS=Object.freeze({
  townhouse:{name:'house',sizes:['lot'],era:0,days:3,cost:420,levels:3,word:'a house'},
  clubhouse:{name:'clubhouse',sizes:['lot'],era:0,days:3,cost:380,levels:2,word:'a clubhouse'},
  shrine:{name:'shrine',sizes:['yard'],era:0,days:2,cost:220,levels:1,word:'a shrine'},
  bandstand:{name:'bandstand',sizes:['yard'],era:1,days:2,cost:240,levels:1,word:'a bandstand'},
  stall:{name:'market stall',sizes:['corner'],era:0,days:1,cost:90,levels:1,word:'a market stall'},
  tramstop:{name:'tram stop',sizes:['corner'],era:2,days:1.5,cost:160,levels:1,word:'a tram stop'},
  garden:{name:'roof garden',sizes:['roof'],era:1,days:2,cost:260,levels:2,word:'a roof garden'}});
 const STALLS=['fruit','flower','book','lamp'],EVERY=4;
 const site=id=>SITES.find(s=>s.id===id)||null;
 // The timetable a city starts from: site, kind, style. The first ones already stand; one more is begun every EVERY days.
 const FIRST=[['southyard','townhouse',0],['hotelroof','garden',0],['palaceroof','garden',1],['templeside','shrine',0],['schoolfront','stall',0],['southcourt','bandstand',0],['northroad','stall',1],['southwest','clubhouse',1],['gateroof','garden',2]];
 const NEXT=[['eastgate','townhouse',2],['hotelroof2','garden',3],['bellcourt','shrine',1],['sideroad','tramstop',0],['palaceroof2','garden',4],['schoolback','stall',2],['chapelyard','clubhouse',0],['westgate','bandstand',1],['gateroof2','garden',5],['arch','stall',3],['hotelback','shrine',2],['mill','tramstop',1]];
 const START=300;
 function work(id,siteId,kind,style,t0,days,level=1){return {id,site:siteId,kind,style,level,t0,t1:t0+days,by:null,name:'',who:null};}
 const UPS=['southyard','hotelroof','eastgate','palaceroof','southwest','southyard','gateroof','hotelroof2','chapelyard','southyard','palaceroof2','eastgate','gateroof2'],QUEUE=[...NEXT.map(n=>({n})),...UPS.map(up=>({up}))];
 function plan(day){
  const d=Math.max(START,Number.isFinite(day)?day:START),out=FIRST.map(([s,k,v],i)=>work(i+1,s,k,v,START-40+i*3,KINDS[k].days));
  QUEUE.forEach((q,i)=>{const t0=START-1+i*EVERY;if(t0>d)return;
   if(q.n){const [s,k,v]=q.n;out.push(work(FIRST.length+i+1,s,k,v,t0,KINDS[k].days));return;}
   const w=out.find(w=>w.site===q.up);if(w&&w.level<KINDS[w.kind].levels){w.level++;w.t0=t0;w.t1=t0+KINDS[w.kind].days;}});
  return out;}
 // How far on it is at a moment of the city (days with their fraction): 0 the ground is marked out, 1 it is finished.
 const progress=(w,t)=>w.t1<=w.t0?1:Math.max(0,Math.min(1,(t-w.t0)/(w.t1-w.t0)));
 // Storeys: only lots grow upwards. The ground a work covers while it stands, in metres (turned with its front).
 const foot=w=>{const s=site(w.site);if(!s)return null;return {x:s.x,z:s.z,w:s.w,d:s.d,y:s.y||0};};
 const storeys=w=>w.kind==='townhouse'?1+w.level:w.kind==='clubhouse'?w.level:0;
 const height=w=>w.kind==='townhouse'||w.kind==='clubhouse'?.45+storeys(w)*3.2+.9:0;
 // Whether a place on the ground is somebody's building lot (built on or not), with a step's room round it.
 const covers=(x,z,m=.7)=>SITES.some(s=>s.size!=='roof'&&Math.abs(x-s.x)<s.w/2+m&&Math.abs(z-s.z)<s.d/2+m);
 // ------------------------------------------------------------------ chipping in
 const STEP=.25,PLATE=3;// one payment is a quarter of the work; the city remembers the three who gave most to each
 const price=(w,what)=>{const c=KINDS[w.kind].cost;return what==='grow'?Math.round(c*2/50)*50:Math.max(40,Math.round(c*.6/10)*10);};
 const offer=(w,d)=>progress(w,d)<1?(w.t1-w.t0<.06?'paid':'work'):w.level<KINDS[w.kind].levels?(w.paid?'paid':'grow'):null;
 function hurry(w){const by=STEP*(w.t1-w.t0);w.t0-=by;w.t1-=by;}
 function thank(w,id,name,sum){const l=w.gifts||=[];let g=l.find(g=>g.id===id);if(!g)l.push(g={id,name,sum:0});g.name=name;g.sum+=sum;l.sort((a,b)=>b.sum-a.sum);l.length=Math.min(l.length,PLATE+1);w.gift=l[0].name;}
 // Where the box stands: out in front, at the right-hand corner (x and z from the middle, as the front looks).
 function box(w){const s=site(w.site),turned=Math.abs(Math.sin(s.face))>.5,X=(turned?s.d:s.w)/2,Z=(turned?s.w:s.d)/2;const [x,z]=s.size==='lot'?[X-1.2,Z+.95]:s.size==='yard'?[2.78,3.3]:s.size==='corner'?[2.5,1.75]:[X-.55,Z-.35];
  const c=Math.cos(s.face),q=Math.sin(s.face);return {lx:x,lz:z,x:s.x+x*c+z*q,z:s.z-x*q+z*c};}
 function local(saved,name=()=>''){let S=null;
  if(saved&&saved.v===1&&Number.isFinite(saved.d)&&Array.isArray(saved.works)){const l=saved.works.map(w=>{const c=clean(w);if(c&&Array.isArray(w.gifts))c.gifts=w.gifts.filter(g=>g&&Number.isFinite(g.sum)).slice(0,PLATE).map(g=>({id:String(g.id),name:String(g.name).slice(0,24),sum:g.sum}));return c;}).filter(Boolean);
   if(l.length>=FIRST.length&&new Set(l.map(w=>w.site)).size===l.length)S={v:1,d:saved.d,works:l,next:Math.max(0,saved.next|0)};}
  S||={v:1,d:START,works:plan(START),next:1};
  const going=()=>S.works.find(w=>progress(w,S.d)<1);
  // What comes next: a storey somebody paid for, or else the next on the timetable, a little after the last one is done.
  function begin(){const up=w=>{const days=w.paid?SOON:KINDS[w.kind].days;w.level++;w.paid=false;w.t0=S.d;w.t1=S.d+days;};
   const w=S.works.find(w=>w.paid&&w.level<KINDS[w.kind].levels);if(w){up(w);return true;}
   if(S.d<Math.max(...S.works.map(w=>w.t1))+GAP)return false;
   while(S.next<QUEUE.length){const q=QUEUE[S.next++];if(q.up){const w=S.works.find(w=>w.site===q.up);if(w&&w.level<KINDS[w.kind].levels){up(w);return true;}}
    else if(!S.works.some(w=>w.site===q.n[0])){S.works.push(work(Math.max(...S.works.map(w=>w.id))+1,q.n[0],q.n[1],q.n[2],S.d,KINDS[q.n[1]].days));return true;}}
   return false;}
  return {state:S,clock:()=>S.d,works:()=>S.works,
   // time goes by while you are there, an hour to a city day, as it does on the game host
   tick(seconds){S.d+=Math.max(0,seconds)/3600;return !going()&&begin();},
   chip(id,what,sum){const w=S.works.find(w=>w.id===id);if(!w||offer(w,S.d)!==what)return false;thank(w,'me',name()||'a stranger',sum);if(what==='work')hurry(w);else{w.paid=true;// the crew leaves what it is on finished, and comes over
    const g=going();if(g){const by=g.t1-S.d;g.t0-=by;g.t1-=by;}begin();}return true;},
   // the visitor has written down another name: their plates change with it
   rename(){const n=name()||'a stranger';let any=false;for(const w of S.works)for(const g of w.gifts||[])if(g.id==='me'&&g.name!==n){g.name=n;w.gift=w.gifts[0].name;any=true;}return any;},
   save:()=>JSON.stringify(S)};}
 const GAP=.015,SOON=.05;// of a city day: about a minute, and three
 // Only what the page understands goes in: a work from the server is read through this.
 function clean(w){const s=w&&site(w.site),k=w&&KINDS[w.kind];if(!s||!k||!k.sizes.includes(s.size))return null;const n=v=>Number.isFinite(+v)?+v:0;
  return {id:n(w.id)|0,site:w.site,kind:w.kind,style:Math.abs(n(w.style)|0)%64,level:Math.max(1,Math.min(k.levels,n(w.level)|0)),t0:n(w.t0),t1:n(w.t1),name:String(w.name||'').slice(0,40),who:w.who==null?null:String(w.who).slice(0,24),gift:w.gift?String(w.gift).slice(0,24):'',paid:!!w.paid};}
 root.NuAppleWorks=Object.freeze({SITES,KINDS,STALLS,START,EVERY,HOUR:150,START_HOUR:18,/* the city's clock, as nu-apple-society.js runs it */site,plan,progress,foot,storeys,height,clean,covers,offer,price,hurry,thank,box,local});
})(typeof window==='undefined'?globalThis:window);
