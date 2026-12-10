// Bot against bot at the Orchard Court, many games at once, to see what a change to hoops-sim.js does to the game:
// node tools/hoops/balance.mjs [games]   prints, per game: wins, length, margin and how often each thing happens.
import '../../hoops-sim.js';
const H=globalThis.HoopsSim,N=+process.argv[2]||60;
for(const size of [2,3])for(const [A,B] of [['regular','regular'],['legend','rookie']]){const tot={},ev={};let len=0,win=[0,0],diff=0,unfinished=0;const t0=Date.now();let ticks=0;
 for(let i=0;i<N;i++){const pl=[];for(const t of [0,1])for(let k=0;k<size;k++)pl.push({team:t,level:t?B:A});const g=H.create({size,seed:i*77+5,players:pl});let n=0;while(g.state.phase!=='over'&&n<60*900){g.step();n++;for(const e of g.events){const k=e.e+(e.e==='shot'?'-'+e.kind+e.pts:e.e==='whistle'?'-'+e.why:e.e==='score'?'-'+e.kind+e.pts:'');ev[k]=(ev[k]||0)+1;}g.events.length=0;for(const p of g.players)if(!Number.isFinite(p.x+p.z+p.y+p.yaw+g.ball.x+g.ball.y+g.ball.z))throw Error('NaN at '+n+' seed '+i);}
  ticks+=n;len+=n/60;if(g.state.winner===null)unfinished++;else win[g.state.winner]++;diff+=Math.abs(g.state.score[0]-g.state.score[1]);}
 console.log(size+'v'+size,A,B,'wins',win,'unfinished',unfinished,'avg s',(len/N).toFixed(0),'margin',(diff/N).toFixed(1),'us/tick',((Date.now()-t0)*1000/ticks).toFixed(1));
 console.log(Object.entries(ev).sort().map(([k,v])=>k+':'+(v/N).toFixed(1)).join(' '));}
