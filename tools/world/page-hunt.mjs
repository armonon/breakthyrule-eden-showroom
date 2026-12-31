// node tools/world/page-hunt.mjs <url> [seconds=130] [seed ...]: an automatic player who knows only what the game shows
// (the side and loudness of a rustle, paper seen in the torch, the card) looks for pages at a walk. Two cities at a time.
// Prints per city: pages found of four, seconds and metres for each, and how long the last search had been going.
import fs from 'node:fs';import {openPage,sleep} from '../agent/headless-chrome.mjs';
const [url,lim=130,...given]=process.argv.slice(2),seeds=given.length?given:['7','21'],src=fs.readFileSync(new URL('./page-hunt-player.js',import.meta.url),'utf8');
async function hunt(s){const p=await openPage({width:480,height:270}),ev=c=>p.evaluate(c);
 try{await p.goto(url.replace(/\/$/,'')+'/open-world.html?server=0&title=0&warm=0&hollow=9999&seed='+s);for(let i=0;i<1200&&(await ev('openWorld?.mode?.phase').catch(()=>0))!=='play';i++)await sleep(50);await sleep(2500);
  await ev(src+';window.R=null;PLAY('+lim+').then(r=>window.R=r);0');for(let i=0;i<lim*1.3+10&&!(await ev('!!R'));i++)await sleep(1000);console.log('city',s,JSON.stringify(await ev('R')));}
 catch(e){console.log('city',s,e.message);process.exitCode=1;}finally{await p.close();}}
await Promise.all([0,1].map(async()=>{while(seeds.length)await hunt(seeds.shift());}));
