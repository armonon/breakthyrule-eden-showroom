// Plays one raid of Thy Valley again, or grows a village nobody owns, away from the thread that serves everybody else.
// One job per worker, then it ends (server/valley-raids.mjs).
import {parentPort,workerData} from 'node:worker_threads';
for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim','valley-siege','valley-renown'])await import(`../${f}.js`);
const {ValleySim:Sim,ValleySiege:Siege,ValleyRenown:Renown}=globalThis;
if(workerData.plan){const s=Siege.run(workerData.plan,workerData.log,Sim);parentPort.postMessage({result:s.result,recording:s.recording,steps:s.n,sent:s.log.filter(q=>String(q[1]).startsWith('drop-')).length});}
else{// a village that grew by itself for some days, with a god who only rained and healed; a stronghold of the road is then fortified
  const {seed,days,rung}=workerData.grow,s=Sim.create({seed}),S=s.state;let d=0;for(let i=0;i<days*2400&&!S.over;i++){s.tick(.1);S.faith=Math.max(S.faith,60);if(i%600===0){const f=S.farms.find(q=>q.done);if(f)s.cast('bless',f.x,f.z);s.cast('miracle',0,8);}if(s.day()!==d){d=s.day();S.food=Math.max(S.food,40);}s.events.length=0;}
  S.food=Math.max(S.food,s.cap('food')*.7);S.wood=Math.max(S.wood,s.cap('wood')*.5);S.stone=Math.max(S.stone,s.cap('stone')*.4);if(rung)Renown.fortify(s,rung);parentPort.postMessage({village:Siege.check(JSON.parse(JSON.stringify(Siege.pack(s))))});}
