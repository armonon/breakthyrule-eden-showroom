// The one shared valley of Thy Valley, lived here so that everybody who watches sees the same people at the same moment
// (server/valley-world.mjs). Runs in its own thread: the rules (valley-sim.js) tick here, and every half second a frame
// of what moved goes to the server thread; every so often the whole valley as well.
//   in:  {watchers:n} how many are watching now (1x while anyone watches, a day an hour while nobody does)
//        {stop:true}  save and end
//   out: {frame}  {full, day}  {saved:json}  {log:text}
import {parentPort,workerData} from 'node:worker_threads';
for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim'])await import(`../${f}.js`);
const {ValleySim:Sim}=globalThis,{saved,seed,books=[],warm=6}=workerData;
const QUIET=new Set(['prayer','ignored','answered','ask','wish','wished','grab','release','landed','thud']);// the god's own business, or nothing to see
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100;
let sim,watchers=0,rev=0,lastFull=-1e9,lastSave=0,step=0,events=[],evN=0,frames=0;
function found(s,old){sim=Sim.create({seed:s,saved:old});sim.books(books);sim.keep(true);if(!old){for(let i=0;i<warm*2400&&!sim.state.over;i++){sim.tick(.1);sim.events.length=0;}}
 sim.events.length=0;rev++;lastFull=-1e9;}
found(saved?.seed||seed,saved&&saved.version===Sim.VERSION?saved:null);
// what a watcher needs each frame: where everybody is and what they are doing, the stores, the weather, the works
function frame(){const S=sim.state,see=frames++%4===0;
 return {rev,t:r2(S.t),day:sim.day(),faith:Math.round(S.faith),food:Math.round(S.food),wood:Math.round(S.wood),stone:Math.round(S.stone),stage:S.stage,festival:S.festival,weather:S.weather,era:sim.society?.era?.()??0,
  p:S.followers.map(f=>[f.id,r2(f.x),r2(f.z),r2(f.y||0),r2(f.yaw||0),f.pose||'',(f.run?1:0)|(f.inside?2:0)|(f.away?4:0)|(f.path&&f.path.length?8:0)|(f.held?16:0)|(f.drift?32:0)|(f.sick>0?64:0),f.carry||0,f.book||0,r2(f.up||0),f.pace||1,f.path?.length?[r1(f.path.at(-1)[0]),r1(f.path.at(-1)[1])]:0,see?sim.doing(f):0,f.calling2||'']),
  b:S.buildings.map(b=>({...b})),f:S.farms,fires:S.fires,pours:S.pours,clouds:S.clouds,mists:S.mists,graves:S.graves.length,events:events.slice(-60)};}
let at=Date.now(),carry=0,beat=0;
setInterval(()=>{const now=Date.now(),gone=Math.min(2,(now-at)/1000);at=now;
 // a day an hour while nobody watches (the pace of a valley left alone), the plain speed of the game while anyone does
 carry+=gone*(watchers>0?1:240/3600);while(carry>=.1){carry-=.1;sim.tick(.1);step++;for(const e of sim.events.splice(0))if(!QUIET.has(e.type)){e.k=++evN;events.push(e);}if(events.length>60)events.splice(0,events.length-60);
  if(sim.state.over){parentPort.postMessage({log:`the shared valley ended on day ${sim.day()} (${sim.state.over}); a new people come`});const old=sim.state.chronicle.slice(-6);found((sim.state.seed*7+13)%999983+1,null);sim.state.chronicle.unshift(...old.map(c=>({...c,d:0})));}}
 if(watchers>0||beat++%20===0)parentPort.postMessage({frame:JSON.stringify(frame())});
 if(now-lastFull>(watchers>0?15000:60000)){lastFull=now;parentPort.postMessage({full:sim.save(),rev,day:sim.day()});}
 if(now-lastSave>60000){lastSave=now;parentPort.postMessage({saved:sim.save()});}
},500);
parentPort.on('message',m=>{if(m.watchers!==undefined)watchers=m.watchers;if(m.stop){parentPort.postMessage({saved:sim.save(),last:true});}});
