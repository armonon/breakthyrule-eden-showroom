// node tools/fort/fort-lab-check.mjs [out-dir] [--only=desktop|phone]
// Serves this checkout on a free local port, opens fort-lab.html in headless Chrome and measures it: idle, under
// fire, a rocket, and a tower collapse, at 1440x810 and at a phone-sized screen with the phone tier forced on.
// Saves screenshots and fort-lab-check.json to out-dir. Uses the repo's own DevTools driver; no dependencies.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openPage, sleep} from '../agent/headless-chrome.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url)),args=process.argv.slice(2);
const out=args.find(a=>!a.startsWith('--'))||path.join(os.tmpdir(),'fort-lab-check'),only=args.find(a=>a.startsWith('--only='))?.slice(7);
fs.mkdirSync(out,{recursive:true});
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
export function serve(){
  const server=http.createServer((req,res)=>{
    const name=decodeURIComponent(new URL(req.url,'http://local').pathname),file=path.join(root,path.normalize(name));
    if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('not found');return;}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve=>{const listen=()=>server.listen(0,'127.0.0.1',()=>{const port=server.address().port;if(port===8763||port===8796){server.close(listen);return;}resolve({server,base:`http://127.0.0.1:${port}`});});listen();});
}
const round=(v,d=1)=>v==null?null:+Number(v).toFixed(d);
async function run(base,name,view,query){
  const p=await openPage(view),J=async code=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`)),shot=tag=>p.shot(path.join(out,`fort-${name}-${tag}.jpg`));
  const result={view:name};
  try{
    await p.goto(`${base}/fort-lab.html?fresh=1&${query}`);
    for(let i=0;i<150&&!(await p.evaluate('!!window.fortLab?.ready').catch(()=>false));i++)await sleep(200);
    if(!(await p.evaluate('!!window.fortLab?.ready').catch(()=>false)))throw Error('fort lab never became ready: '+p.problems.join(' | '));
    await sleep(2500);await p.evaluate('fortLab.resetFrames()');await sleep(4000);
    const idle=await J('fortLab.stats()');await shot('1-start');
    result.idle={fps:round(idle.fps),worstMs:round(idle.frameMs.max),draws:idle.drawCalls,triangles:idle.triangles,pieces:idle.pieces,cells:idle.cells,colliders:idle.walls+idle.surfaces,physics:idle.physics,joltInitMs:idle.joltInitMs,joltHeapMB:idle.joltHeapMB,heapMB:idle.heapMB,pixelRatio:idle.pixelRatio,phoneTier:idle.phone,shadows:idle.shadows};

    // Walk: up the stairs onto the curtain wall, using the game's movement on the fort's boxes.
    await p.evaluate('fortLab.resetFrames();fortLab.teleport(2.2,-4.75,Math.PI/2,0);fortLab.hold("w")');await sleep(3200);
    const walked=await J('fortLab.stats()');await p.evaluate('fortLab.hold("w",false)');
    result.walk={metres:round(walked.position[0]-2.2,1),highest:round(walked.highest,2),climbedStairs:walked.highest>2.6};

    // Rifle: chip the wooden wall, then the stone one.
    await p.evaluate('fortLab.teleport(4.5,6,Math.PI,0);fortLab.resetFrames()');
    const rev0=(await J('fortLab.stats()')).rev;
    for(let i=0;i<24;i++){await p.evaluate(`fortLab.shoot(4.5,1.6,6,${(-.1+(i%6)*.04).toFixed(3)},${(-.12+Math.floor(i/6)*.05).toFixed(3)},-1)`);await sleep(70);}
    for(let i=0;i<30;i++){await p.evaluate(`fortLab.shoot(-3,1.6,6,${(-.02+(i%3)*.02).toFixed(3)},-.03,-1)`);await sleep(70);}
    await sleep(1500);const shots=await J('fortLab.stats()');
    await p.evaluate('fortLab.freeCam=[3.2,1.7,4.4,4.4,1.4,1.2]');await sleep(400);await shot('2-rifle-wood');
    result.rifle={fps:round(shots.fps),worstMs:round(shots.frameMs.max),shots:shots.shots,hits:shots.hits,cellsLost:idle.cells-shots.cells,collisionRebuilds:shots.rev-rev0};

    // Rockets: one into the stone curtain wall, one into the hut.
    await p.evaluate('fortLab.freeCam=null;fortLab.teleport(-4.5,6,Math.PI,0);fortLab.resetFrames();fortLab.rocket(-4.5,1.7,5,0,-.01,-1)');
    await sleep(700);await p.evaluate('fortLab.freeCam=[-4.5,1.9,0.5,-4.5,1.5,-6]');await sleep(150);await shot('3-rocket-stone-blast');
    await sleep(3200);await shot('4-rocket-stone-hole');
    await p.evaluate('fortLab.freeCam=[-6.8,1.6,-2.2,-4.2,1.4,-6]');await sleep(300);await shot('5-rocket-stone-hole-close');
    const afterStone=await J('fortLab.stats()');
    await p.evaluate('fortLab.freeCam=[-11,2.2,3,-12,1.6,-3.5];fortLab.rocket(-11,1.7,3,-.12,-.02,-1)');await sleep(3600);await shot('6-rocket-wood-hut');
    const afterWood=await J('fortLab.stats()');
    result.rocket={fps:round(afterWood.fps),worstMs:round(afterWood.frameMs.max),stoneCellsLost:shots.cells-afterStone.cells,woodCellsLost:afterStone.cells-afterWood.cells,rubble:afterWood.rubble};

    // Collapse: a charge under the tower takes out the base of all four walls.
    await p.evaluate('fortLab.freeCam=[21,5.5,7,13.5,4.5,-4.5]');await sleep(500);await shot('7-tower-before');
    const before=await J('fortLab.stats()');await p.evaluate('fortLab.resetFrames()');
    const blast=await J('fortLab.blast(13.5,.3,-4.5,2.3,900)');let peak=0,peakGroups=0;
    for(let i=0;i<70;i++){await sleep(100);const s=await J('(()=>{const s=fortLab.stats();return [s.moving,s.groups,s.pending]})()');peak=Math.max(peak,s[0]);peakGroups=Math.max(peakGroups,s[1]+s[2]);
      if(i===5)await shot('8-tower-falling-a');if(i===13)await shot('8-tower-falling-b');if(i===24)await shot('8-tower-falling-c');}
    const fall=await J('fortLab.stats()');await sleep(5000);const rest=await J('fortLab.stats()');await shot('9-tower-rubble');
    await p.evaluate('fortLab.freeCam=null;fortLab.teleport(13.5,3,Math.PI,-.25)');await sleep(600);await shot('9-tower-rubble-on-foot');
    // Walk into the rubble pile: the player ends up on or against it, not inside it.
    await p.evaluate('fortLab.hold("w")');await sleep(2500);await p.evaluate('fortLab.hold("w",false)');const onRubble=await J('fortLab.stats().position');
    result.collapse={debrisGroups:blast?.debris,piecesDeleted:blast?.deleted,fps:round(fall.fps),avgMs:round(fall.frameMs.avg),p95Ms:round(fall.frameMs.p95),worstMs:round(fall.frameMs.max),peakMoving:peak,budget:fall.budget,peakGroups,
      toDust:fall.dusted-before.dusted,rubble:rest.rubble,piecesLeft:rest.pieces,movingAtRest:rest.moving,rubbleBoxes:rest.surfaces,playerHeightOnRubble:round(onRubble[1],2)};
    result.end={draws:rest.drawCalls,triangles:rest.triangles,geometries:rest.geometries,textures:rest.textures,heapMB:rest.heapMB,joltHeapMB:rest.joltHeapMB,staticBodies:rest.staticBodies};
    result.problems=p.problems.slice(0,6);
  }catch(error){result.error=String(error.message||error);result.problems=p.problems.slice(0,6);await shot('error').catch(()=>{});}
  finally{await p.close();}
  return result;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const {server,base}=await serve(),results=[];
  try{
    if(only!=='phone')results.push(await run(base,'desktop',{width:1440,height:810},'phone=0'));
    if(only!=='desktop')results.push(await run(base,'phone',{width:844,height:390,deviceScaleFactor:3,mobile:true},'phone=1'));
  }finally{server.close();server.closeAllConnections?.();}
  for(const r of results){console.log('\n== '+r.view+' ==');for(const [k,v] of Object.entries(r))if(k!=='view')console.log(k.padEnd(9),typeof v==='object'?JSON.stringify(v):v);}
  fs.writeFileSync(path.join(out,'fort-lab-check.json'),JSON.stringify(results,null,1));
  console.log('\nScreenshots and fort-lab-check.json in '+out);
  if(results.some(r=>r.error))process.exitCode=1;
}
