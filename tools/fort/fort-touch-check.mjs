// node tools/fort/fort-touch-check.mjs <base-url> [out-dir] [--page=lab|open|both] [--open=<base-url>]
// Ladders and phone building, through real input:
//   1. fort-lab.html?fresh=1&scene=empty: a platform with a ladder placed by the Build tool; the player walks to it
//      with real key events (W held) and climbs it, and must end up standing on the platform.
//   2. With a phone emulated (touch, 844x390, ?phone=1): a whole building session with real touch events on the real
//      DOM buttons (tool bar, options bar, the round pads) and touch drags for looking and walking. Nothing calls the
//      page's own functions to act; they are read only to check the result (and to put the player somewhere to start).
//   3. The same touch session in open-world.html (needs the eden server: --open=http://127.0.0.1:8793).
// Example: node server/fort-server.mjs --port 8795 & node tools/fort/fort-touch-check.mjs http://127.0.0.1:8795 /tmp/out
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {openPage, sleep} from '../agent/headless-chrome.mjs';

const args=process.argv.slice(2),plain=args.filter(a=>!a.startsWith('--')),opt=n=>args.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3);
const base=plain[0]||'http://127.0.0.1:8797',out=plain[1]||path.join(os.tmpdir(),'fort-touch-check'),only=opt('page')||'both',openBase=opt('open');
fs.mkdirSync(out,{recursive:true});
const results=[];
const LOOK=[560,175];   // a free spot of the right half (the look area): below the options, left of the pads, above the tools

/* ----------------------------------------------------------------- input */
function driver(p){
  const J=async code=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`)??'null');
  const KEYS={KeyW:87,KeyA:65,KeyS:83,KeyD:68,Space:32,Digit4:52};
  const key=(code,type)=>p.send('Input.dispatchKeyEvent',{type,code,key:code==='Space'?' ':code.slice(-1).toLowerCase(),windowsVirtualKeyCode:KEYS[code]});
  // Touches: every call sends the full list of fingers that are down, as a real screen does.
  const down=new Map();
  const points=()=>[...down.entries()].map(([id,q])=>({x:q[0],y:q[1],id,radiusX:6,radiusY:6,force:1}));
  const touch=async(type,id,x,y)=>{if(type==='touchEnd')down.delete(id);else down.set(id,[x,y]);await p.send('Input.dispatchTouchEvent',{type,touchPoints:points()});};
  const tap=async(x,y,hold=60,id=1)=>{await touch('touchStart',id,x,y);await sleep(hold);await touch('touchEnd',id);await sleep(120);};
  async function drag(x0,y0,x1,y1,{steps=12,id=2,ms=16,hold=0}={}){
    await touch('touchStart',id,x0,y0);
    for(let i=1;i<=steps;i++){await touch('touchMove',id,x0+(x1-x0)*i/steps,y0+(y1-y0)*i/steps);await sleep(ms);}
    if(hold)await sleep(hold);await touch('touchEnd',id);await sleep(100);
  }
  // Where a DOM button is (read only), so the tap lands on the real element.
  const rect=async(sel,text)=>{const r=await J(`(()=>{const b=[...document.querySelectorAll(${JSON.stringify(sel)})].find(b=>b.offsetParent&&(${JSON.stringify(text||'')}===''||b.textContent.replace(/^\\d/,'').trim()===${JSON.stringify(text||'')}));if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
    if(!r)throw Error(`No visible button ${sel} "${text}"`);return r;};
  // Is the centre of this button really the top element there (not covered by the help, a panel or the other bar)?
  const reachable=async(sel,text)=>{const r=await rect(sel,text);return J(`(()=>{const e=document.elementFromPoint(${r.x+r.w/2},${r.y+r.h/2});return !!e&&!!e.closest(${JSON.stringify(sel)})&&e.closest(${JSON.stringify(sel)}).textContent.replace(/^\\d/,'').trim()===${JSON.stringify(text||'')}||${JSON.stringify(text||'')}===''})()`);};
  async function press(sel,text,hold=60){const r=await rect(sel,text);
    assert.ok(await reachable(sel,text),`button ${text||sel} is covered by something else`);
    assert.ok(r.w>=40&&r.h>=34,`button ${text||sel} is too small for a finger: ${Math.round(r.w)}x${Math.round(r.h)}`);
    await tap(r.x+r.w/2,r.y+r.h/2,hold);}
  return {J,key,touch,tap,drag,rect,reachable,press};
}
const waitFor=async(p,expr,tries=200,every=250)=>{for(let i=0;i<tries;i++){if(await p.evaluate(`!!(${expr})`).catch(()=>false))return true;await sleep(every);}throw Error('never became true: '+expr);};

/* ----------------------------------------------------- 1. ladder, by keys */
async function ladderCheck(){
  const p=await openPage({width:1280,height:720}),d=driver(p),shot=t=>p.shot(path.join(out,`touch-lab-ladder-${t}.jpg`));
  const r={name:'lab ladder (keys)'};results.push(r);
  try{
    await p.goto(`${base}/fort-lab.html?fresh=1&scene=empty&phone=0`);await waitFor(p,'window.fortLab?.ready');
    // The platform (setup): two walls and a wooden floor 3 m up.
    const made=await d.J(`[['wall','stone',0,0,0,1],['wall','stone',5,0,0,1],['floor','wood',0,6,0,0]].map(([type,mat,x,y,z,rot])=>fortLab.send({t:'place',type,mat,x,y,z,rot,filled:true}).ok)`);
    assert.deepEqual(made,[true,true,true],'platform');
    // The ladder, with the Build tool: pick Ladder in the options bar by a real click, aim at the wall's outer face, place filled.
    await p.evaluate('fortLab.tool("build")');await sleep(200);
    const lr=await d.rect('#options button','Ladder');
    for(const type of ['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,x:lr.x+lr.w/2,y:lr.y+lr.h/2,button:'left',clickCount:1});
    await sleep(150);assert.equal(await d.J('fortLab.build.state.type'),'ladder','Ladder picked from the options bar');
    await p.evaluate('fortLab.teleport(6,1.5,-Math.PI/2,0);fortLab.lookAt(3,.4,1.5);fortLab.step(2)');
    const ghost=await d.J('fortLab.build.state.check');r.ghost=ghost.level;assert.ok(ghost.ok,'ladder ghost is buildable: '+JSON.stringify(ghost));
    await p.evaluate('fortLab.alt();fortLab.step(3)');
    const ladder=await d.J('[...fortLab.world.pieces.values()].filter(p=>p.type==="ladder").map(p=>fortLab.F.pieceBox(p))[0]');
    assert.ok(ladder,'a ladder was placed');r.ladderBox=ladder;
    assert.ok(ladder[0]>=2.99&&ladder[4]>=2.9,'ladder stands against the wall, up to the floor: '+ladder);
    // Walk to it and climb it: W held as real key events, the player facing the ladder from 3 m away.
    await p.evaluate(`fortLab.teleport(${ladder[3]+2.5},${(ladder[2]+ladder[5])/2},-Math.PI/2,0)`);
    await d.key('KeyW','keyDown');const track=[];
    for(let i=0;i<40;i++){await sleep(100);const q=await d.J('fortLab.stats().position');track.push(q);if(q[1]>3.3&&q[0]<ladder[0]-.4)break;}
    await d.key('KeyW','keyUp');await sleep(800);
    const end=await d.J('fortLab.stats().position');r.track=track.filter((_,i)=>i%3===0).map(q=>q.map(v=>+v.toFixed(2)));r.end=end.map(v=>+v.toFixed(2));
    r.maxY=Math.max(...track.map(q=>q[1]));
    assert.ok(r.maxY>3.3,'climbed to the platform: highest feet '+r.maxY.toFixed(2));
    assert.ok(Math.abs(end[1]-3.5)<.1&&end[0]>-.6&&end[0]<3,'standing on the platform after letting go: '+end.map(v=>v.toFixed(2)));
    await p.evaluate(`fortLab.freeCam=[7,4.5,5,1.5,2.4,1.5]`);await sleep(600);await shot('on-top');
    assert.deepEqual(p.problems,[]);r.ok=true;
  }catch(e){r.ok=false;r.error=e.message;await shot('error').catch(()=>{});}
  finally{await p.close();}
}

/* ------------------------------------------------- 2. phone building, by touch */
// host: {url, ready, api (page handle name), setup(p) -> start position, piecesExpr}
async function touchCheck(host){
  const p=await openPage({width:844,height:390,deviceScaleFactor:2,mobile:true}),d=driver(p),shot=t=>p.shot(path.join(out,`touch-${host.tag}-${t}.jpg`));
  const r={name:host.tag+' touch building',steps:[]};results.push(r);const step=(s,v=true)=>{r.steps.push(v===true?s:s+': '+JSON.stringify(v));};
  const L=host.lab;   // expression for the fort lab handle on the page
  const pieces=()=>d.J(`[...${L}.world.pieces.values()].map(p=>({id:p.id,type:p.type,mat:p.mat,rot:p.rot,cells:${L}.F.popcount(p.mask),full:${L}.F.isFull(p),box:${L}.F.pieceBox(p)}))`);
    try{
    await p.goto(host.url);await waitFor(p,host.ready,400,300);await sleep(1500);
    const coarse=await d.J('matchMedia("(pointer:coarse)").matches');assert.ok(coarse,'phone emulation is on');
    await host.setup(p,d);await sleep(400);
    const n0=(await pieces()).length;
    await shot('1-start');
    // Build, from the tool bar, by tap.
    await d.press('#tools button','Build');assert.equal(await d.J(`${L}.activeTool`),'build');step('Build picked by tap');
    await shot('2-build-bar');
    // The options bar: every piece type and material must be on screen and not covered.
    const opts=await d.J(`[...document.querySelectorAll('#options button')].map(b=>b.textContent)`);
    const covered=[];for(const o of opts)if(!(await d.reachable('#options button',o)))covered.push(o);
    const box=await d.J(`(()=>{const r=document.getElementById('bar').getBoundingClientRect();return [r.top,r.bottom];})()`);
    step('options',{count:opts.length,barTop:Math.round(box[0])});
    assert.deepEqual(covered,[],'options covered or off screen');
    // Nothing that takes touches may sit on the crosshair (you aim there), and the options must not lie over the HUD.
    const layout=await d.J(`(()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2),o=document.getElementById('options').getBoundingClientRect(),h=document.getElementById('hud').getBoundingClientRect();
      return {centre:e&&(e.tagName==='CANVAS'?'canvas':e.closest('button')?'button '+e.textContent:e.id||e.tagName),overHud:o.width>0&&o.left<h.right&&o.right>h.left&&o.top<h.bottom&&o.bottom>h.top,options:[o.left,o.top,o.right,o.bottom].map(Math.round)};})()`);
    step('layout',layout);
    assert.equal(layout.centre,'canvas','the crosshair is covered by '+layout.centre);assert.equal(layout.overHud,false,'the options bar lies over the HUD');
    await d.press('#options button','Wall');await d.press('#options button','wood');
    assert.deepEqual(await d.J(`[${L}.build.state.type,${L}.build.state.mat]`),['wall','wood']);step('Wall + wood picked by tap');
    // Aim: a touch drag on the right half pitches the view down to the ground a few metres ahead.
    await d.drag(LOOK[0],LOOK[1],LOOK[0],LOOK[1]+70);
    const g1=await d.J(`${L}.build.state.check`);step('aimed by drag',g1&&g1.level);
    assert.ok(g1&&g1.ok,'the ghost is buildable after aiming: '+JSON.stringify(g1));
    // Place an outline with USE (tap).
    await d.press('#pads button','USE');await sleep(200);
    let list=await pieces();assert.equal(list.length,n0+1,'USE placed a piece');const wall=list[list.length-1];
    assert.deepEqual([wall.type,wall.mat,wall.cells],['wall','wood',0]);step('outline placed with USE');
    // Turn with TURN, look aside a little, place filled with ALT.
    const rot0=await d.J(`${L}.build.state.rot`);await d.press('#pads button','TURN');await sleep(100);
    assert.equal(await d.J(`${L}.build.state.rot`),(rot0+1)&3,'TURN rotated the ghost');
    await d.drag(LOOK[0],LOOK[1],LOOK[0]-140,LOOK[1]);await sleep(150);
    const g2=await d.J(`${L}.build.state.check`);step('turned and aimed',g2&&g2.level);
    await d.press('#pads button','ALT');await sleep(200);
    list=await pieces();assert.equal(list.length,n0+2,'ALT placed a second piece: '+JSON.stringify(g2));const turned=list[list.length-1];
    assert.equal(turned.rot,(rot0+1)&3);assert.equal(turned.full,true,'ALT places it filled');step('turned piece placed filled with ALT');
    await shot('3-placed');
    // Back to the first wall (look back), hammer it in by holding USE.
    await d.drag(LOOK[0],LOOK[1],LOOK[0]+140,LOOK[1]-30);   // and a little up, onto the face of the outline
    await d.press('#tools button','Hammer');assert.equal(await d.J(`${L}.activeTool`),'hammer');
    await d.press('#pads button','USE',4500);
    list=await pieces();let first=list.find(q=>q.id===wall.id);step('hammered',first.cells);
    assert.equal(first.full,true,'holding USE with the hammer filled the outline ('+first.cells+' cells)');
    // Chisel a few cells out (hold), then repair them (hold).
    await d.press('#tools button','Chisel');await d.press('#pads button','USE',500);
    list=await pieces();first=list.find(q=>q.id===wall.id);step('chiselled',first.cells);assert.ok(first.cells<36,'chisel cut cells');
    await d.press('#tools button','Repair');await d.press('#pads button','USE',2500);
    list=await pieces();first=list.find(q=>q.id===wall.id);step('repaired',first.cells);assert.equal(first.cells,36,'repair refilled it');
    // Upgrade to stone: pick the material in the options bar, then tap USE.
    await d.press('#tools button','Upgrade');await d.press('#options button','stone');await d.press('#pads button','USE');await sleep(200);
    list=await pieces();first=list.find(q=>q.id===wall.id);assert.equal(first.mat,'stone','upgraded by tap');step('upgraded to stone');
    await shot('4-upgraded');
    // Demolish the turned piece: look at it again and tap USE.
    await d.press('#tools button','Demolish');await d.drag(LOOK[0],LOOK[1],LOOK[0]-140,LOOK[1]);await d.press('#pads button','USE');await sleep(200);
    list=await pieces();assert.ok(!list.some(q=>q.id===turned.id),'demolished by tap');step('demolished');
    // A ladder by touch, against the remaining wall, then walk to it with the left stick and climb.
    if(host.ladder!==false){
      await d.press('#tools button','Build');await d.press('#options button','Ladder');
      // Flat against the wall: turn until it faces the same way as the wall (rot even, or odd for a turned wall).
      for(let i=0;i<4&&((await d.J(`${L}.build.state.rot`))&1)!==(first.rot&1);i++)await d.press('#pads button','TURN');
      await host.faceForLadder(p,d,first);await sleep(200);
      const g3=await d.J(`${L}.build.state.check`);step('ladder ghost',g3&&g3.level);
      await d.press('#pads button','ALT');await sleep(200);
      list=await pieces();const lad=list.filter(q=>q.type==='ladder').sort((a,b)=>b.id-a.id)[0];assert.ok(lad,'ladder placed by ALT: '+JSON.stringify(g3));step('ladder placed',lad.box.map(v=>+v.toFixed(2)));
      assert.ok(Math.abs(lad.box[2]-first.box[5])<.01,'the ladder stands flush against the wall face: ladder '+lad.box+' wall '+first.box);
      // Walk: the left half is the stick. Push up and keep the finger down.
      const y0=await d.J(`${host.feet}`);
      await d.touch('touchStart',5,160,250);for(let i=1;i<=6;i++){await d.touch('touchMove',5,160,250-i*10);await sleep(16);}
      let top=y0;for(let i=0;i<50;i++){await sleep(100);top=Math.max(top,await d.J(host.feet));}
      await d.touch('touchEnd',5);await sleep(600);
      const y1=await d.J(host.feet);step('climbed by stick',{from:+y0.toFixed(2),highest:+top.toFixed(2),end:+y1.toFixed(2)});
      assert.ok(top>y0+2.6,'climbed the ladder with the touch stick: highest '+top.toFixed(2)+' from '+y0.toFixed(2));
      await shot('5-ladder');
    }
    // Demolish's "Clear everything": only when playing alone, and only on a second tap.
    await d.press('#tools button','Demolish');
    const shared=await d.J(`!!${L}.net&&${L}.net.state!=='local'`),clearOpts=await d.J(`[...document.querySelectorAll('#options button')].map(b=>b.textContent)`);
    if(shared){assert.deepEqual(clearOpts,[],'no world-clearing buttons in a shared world');step('shared world: no clear buttons');}
    else{const before=(await pieces()).length;await d.press('#options button','Clear everything');
      assert.equal((await pieces()).length,before,'one tap does not clear the world');
      await d.press('#options button','Sure? Tap again');assert.equal((await pieces()).length,0,'the second tap clears it');step('clear needs two taps');}
    assert.deepEqual(p.problems.filter(x=>!host.ignore?.test(x)),[]);r.ok=true;
  }catch(e){r.ok=false;r.error=e.message;await shot('error').catch(()=>{});}
  finally{r.problems=p.problems.slice(0,8);await p.close();}
}

const LAB={tag:'lab',lab:'fortLab',url:`${base}/fort-lab.html?fresh=1&scene=empty&phone=1`,ready:'window.fortLab?.ready',feet:'fortLab.stats().position[1]',
  setup:p=>p.evaluate('fortLab.teleport(1.5,7,Math.PI,0)'),
  // Stand east of the wall (which runs along x at z≈0..0.5 from x 0 to 3) facing it... the hammered wall is at the aim point
  // 6 m ahead, so walk round to its south face: face north at it, aim low at its face.
  async faceForLadder(p,d,wall){const b=wall.box;await p.evaluate(`fortLab.teleport(${(b[0]+b[3])/2+.3},${b[5]+3},Math.PI,0)`);await d.drag(LOOK[0],LOOK[1],LOOK[0],LOOK[1]+30);}};
// The open world joins its seed's shared fort world by default (--shared=0 builds alone); a fresh seed each run keeps runs apart.
const shared=opt('shared')!=='0',openSeed=1000+Date.now()%90000;
const OPEN=openBase&&{tag:shared?'open-shared':'open',lab:'openWorld.fort',url:`${openBase}/open-world.html?seed=${openSeed}${shared?'':'&fort=local'}`,
  ready:`window.openWorld?.ready&&window.openWorld?.fortReady${shared?"&&window.openWorld.fort.net?.state==='online'":''}`,feet:'openWorld.stats().position[1]',
  ignore:/WebGL|GPU stall|favicon|Baked light/i,
  async setup(p){await p.evaluate(`(()=>{const w=openWorld;for(let r=60;r<4000;r+=40)for(let a=0;a<6.28;a+=.4){const x=Math.round(Math.cos(a)*r+200),z=Math.round(Math.sin(a)*r+200);let flat=true;const g=w.groundAt(x,z);for(const [dx,dz] of [[-8,-8],[8,-8],[-8,8],[8,8],[0,-10]])if(Math.abs(w.groundAt(x+dx,z+dz)-g)>.25)flat=false;if(flat&&!w.buildingAhead?.(x,z)){w.teleport(x,z);w.turn(Math.PI,0);window.__spot=[x,z];return;}}})()`);
    await waitFor(p,'window.openWorld.ready',200,300);},
  async faceForLadder(p,d,wall){const b=wall.box;await p.evaluate(`(()=>{const s=openWorld.fort.pos;openWorld.teleport(${(b[0]+b[3])/2+.3},${b[5]+3});openWorld.turn(Math.PI,0);})()`);await d.drag(LOOK[0],LOOK[1],LOOK[0],LOOK[1]+30);}};

if(only!=='open'){await ladderCheck();await touchCheck(LAB);}
if(OPEN&&only!=='lab')await touchCheck(OPEN);
fs.writeFileSync(path.join(out,'fort-touch-check.json'),JSON.stringify(results,null,1));
for(const r of results)console.log((r.ok?'PASS ':'FAIL ')+r.name+(r.ok?'':' — '+r.error)+(r.steps?'\n   '+r.steps.join('\n   '):'')+(r.maxY?'\n   highest feet '+r.maxY.toFixed(2)+', end '+r.end:''));
process.exitCode=results.every(r=>r.ok)?0:1;
