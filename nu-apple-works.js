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
 function plan(day){
  const d=Math.max(START,Number.isFinite(day)?day:START),out=FIRST.map(([s,k,v],i)=>work(i+1,s,k,v,START-40+i*3,KINDS[k].days));
  const queue=[...NEXT.map(n=>({n})),...['southyard','hotelroof','eastgate','palaceroof','southwest','southyard','gateroof','hotelroof2','chapelyard','southyard','palaceroof2','eastgate','gateroof2'].map(up=>({up}))];
  queue.forEach((q,i)=>{const t0=START-1+i*EVERY;if(t0>d)return;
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
 // Only what the page understands goes in: a work from the server is read through this.
 function clean(w){const s=w&&site(w.site),k=w&&KINDS[w.kind];if(!s||!k||!k.sizes.includes(s.size))return null;const n=v=>Number.isFinite(+v)?+v:0;
  return {id:n(w.id)|0,site:w.site,kind:w.kind,style:Math.abs(n(w.style)|0)%64,level:Math.max(1,Math.min(k.levels,n(w.level)|0)),t0:n(w.t0),t1:n(w.t1),name:String(w.name||'').slice(0,40),who:w.who==null?null:String(w.who).slice(0,24)};}
 root.NuAppleWorks=Object.freeze({SITES,KINDS,STALLS,START,EVERY,HOUR:150,START_HOUR:18,/* the city's clock, as nu-apple-society.js runs it */site,plan,progress,foot,storeys,height,clean,covers});
})(typeof window==='undefined'?globalThis:window);
