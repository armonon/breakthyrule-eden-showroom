// Records Nu Apple's walking map from the real page, for the city's residents who live on the game server
// (nu-apple-society.js, server/nu-apple-world.mjs). The server has no buildings, props or roads of its own: it walks
// people on the same 1 m grid city-life.js builds in the browser. Run again whenever the district's streets change:
//   node tools/city/bake-walk.mjs http://127.0.0.1:8889
// Writes assets/city/nu-apple-walk.json: {x0,z0,w,h,rle} where the cells are 0 blocked, 1 open, 2 road, 3 crossing
// (parked cars, which differ from one visit to the next, count as open), run-length coded as [value,count,...].
import fs from 'node:fs';
import {openPage,sleep} from '../agent/headless-chrome.mjs';
const base=process.argv[2]||'http://127.0.0.1:8889',S='breakThyRuleShowroom';
const p=await openPage({width:960,height:600});
try{
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('eden-graphics','low');"});
 await p.goto(base+'/showroom.html');await p.ready();
 // a key press starts the game's loop (it draws only while something happens)
 await p.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW'});await p.send('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW'});
 await p.evaluate(`${S}.teleport(11.7,-29)`);
 for(let i=0;i<240;i++){if(await p.evaluate(`${S}.worlds().world()==='beyond'&&!${S}.worlds().loading()&&${S}.garden().nightBuilt()`).catch(()=>false))break;await sleep(500);}
 await p.evaluate(`${S}.teleport(11.7,-40)`);
 let got=null;
 for(let i=0;i<240&&!got;i++){await sleep(500);got=await p.evaluate(`(()=>{const c=${S}.garden()?.city;if(!c||!c.inspect().grid)return null;const d=c.debug;return {cells:[...d.cells]}})()`).catch(()=>null);}
 if(!got)throw Error('the city never built its walking grid');
 const cells=got.cells.map(v=>v===4?1:v),rle=[];
 for(let i=0;i<cells.length;){let n=1;while(i+n<cells.length&&cells[i+n]===cells[i])n++;rle.push(cells[i],n);i+=n;}
 // the grid's origin and size are city-life.js's (GX0, GZ0, GW, GH)
 const out={note:'Nu Apple walking grid, baked from city-life.js by tools/city/bake-walk.mjs. 0 blocked, 1 open, 2 road, 3 crossing.',x0:-78,z0:-111,w:180,h:91,rle};
 if(cells.length!==out.w*out.h)throw Error('grid size changed: '+cells.length);
 fs.mkdirSync('assets/city',{recursive:true});fs.writeFileSync('assets/city/nu-apple-walk.json',JSON.stringify(out));
 const count=[0,0,0,0];for(const v of cells)count[v]++;
 console.log('wrote assets/city/nu-apple-walk.json:',{blocked:count[0],open:count[1],road:count[2],crossing:count[3],bytes:JSON.stringify(out).length});
 if(p.problems.length)console.log('page problems:',p.problems.slice(0,5));
}finally{await p.close();}
