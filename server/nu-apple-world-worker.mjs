// The one Nu Apple, lived here so that everybody in the open match sees the same people in the same places
// (server/nu-apple-world.mjs). Runs in its own thread: the city's rules (nu-apple-society.js) tick here ten times a
// second; every half second a frame of who is out of doors goes to the server thread, every ten seconds who everybody is.
//   in:  {watchers:[ids]}  who is watching now (their views of what the city thinks of them come with each frame)
//        {report:{pid,name,kind,x,z,victim}}  a player did something in the street
//        {stop:true}  save and end
//   out: {frame, views}  {full}  {saved:json}  {log:text}  {reported:{id,result}}
import {parentPort,workerData} from 'node:worker_threads';
for(const f of ['npc-brain','nu-apple-works','nu-apple-society'])await import(`../${f}.js`);
const {NuAppleSociety:City}=globalThis,{saved,seed,walk,layout,people,warm=1800}=workerData;
let city,watchers=[],lastFull=-1e9,lastSave=Date.now(),frames=0;
function found(old){city=City.create({seed,saved:old,walk,layout,people});city.events.length=0;
 if(!old)for(let i=0;i<warm;i++){city.tick(.5);city.events.length=0;}}// a few city hours lived before anyone looks
try{found(saved&&saved.version===City.VERSION?saved:null);}catch(e){parentPort.postMessage({log:'the saved city could not be read ('+e.message+'); a new one starts'});found(null);}
let at=Date.now(),carry=0;
setInterval(()=>{const now=Date.now(),gone=Math.min(2,(now-at)/1000);at=now;carry+=gone;
 // ten steps a second while anyone watches; two while nobody does (the city keeps its pace, just in coarser steps)
 const step=watchers.length?.1:.5;while(carry>=step){carry-=step;city.tick(step);city.events.length=0;}
 if(watchers.length||frames++%20===0){const views={};for(const id of watchers){const v=city.view(id);if(v)views[id]=v;}parentPort.postMessage({frame:JSON.stringify(city.frame()),views});}
 if(now-lastFull>(watchers.length?10000:60000)){lastFull=now;parentPort.postMessage({full:JSON.stringify(city.full()),day:city.day()});}
 if(now-lastSave>60000){lastSave=now;parentPort.postMessage({saved:city.save()});}
},500);
parentPort.on('message',m=>{
 if(m.watchers)watchers=m.watchers;
 if(m.report){let result;try{result=city.report(m.report.data);}catch(e){result={ok:false,error:e.message};}if(m.report.data.kind==='chip'&&result.ok)lastFull=0;parentPort.postMessage({reported:{id:m.report.id,result}});}
 if(m.stop)parentPort.postMessage({saved:city.save(),last:true});
});
