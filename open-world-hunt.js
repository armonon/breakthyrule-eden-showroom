'use strict';
// DIMINTORMAN (open-world.html?hunt=1): the dead city of the Free World as a game of its own. You, him, one torch and
// eight pages. Nobody else is in the city, there is nothing to shoot, and the land outside is shut. All eight pages lie
// in the streets; with them you break into the Moon Temple and have got away. The third time he reaches you, he takes
// you and the hunt is over. The rules of the city, the clues and him are the Free World's own (open-world-apple.js,
// battle-arena.js o.deadCity with `alone`, open-world-stalker.js); this file is what is different: the name, the title
// card, the edge of the city, the clock, the ending. Without ?hunt=1 it does nothing. Rename the game here (NAME), in
// open-world.html's loading line, and on the cards (showroom-start.html, eden-menu.js, app.js).
(function(G){
const NAME='DimintorMan',SAVE='dimintorman:v1',$=id=>document.getElementById(id);
if(new URLSearchParams(location.search).get('hunt')!=='1')return;
document.documentElement.classList.add('hunt');document.title='Break Thy Rule · '+NAME;
let book={tries:0,best:0,most:0};try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&typeof s==='object')for(const k in book)if(Number.isFinite(s[k]))book[k]=s[k];}catch{}
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(book));}catch{}};
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
let time=0,over=null,o=null,edgeAt=0,busy=false;
const record=()=>book.best?'Best escape '+clock(book.best):book.most?'Most pages so far: '+book.most+' of 8':'Nobody has got away yet';
// SIGHT: the fog. Nothing further than twelve feet off can be seen, by torchlight or not (eden-post.js, open-world-stalker.js).
G.OpenWorldHunt={NAME,SIGHT:3.66,get over(){return over;},get time(){return time;},book:()=>({...book}),
 // open-world.js: again() starts a new hunt, unlock() frees the mouse, lock() takes it, note() is the city's own card.
 start(h){o=h;},
 title(el,phone){el.querySelector('.wl-kicker').textContent='BREAK THY RULE';$('fw-title-name').textContent=NAME;
  el.querySelector('.fw-pitch').textContent='A dead city, one torch, and him. Eight pages lie in the streets. Follow the loose paper and listen. Past four pages he comes for you: when the screen flashes, run. Three times and he takes you. With all eight, break into the Moon Temple.';
  el.querySelector('.fw-keys').innerHTML=(phone?[['Left thumb','walk · push far to run'],['Right thumb','look'],['LIGHT','the torch'],['USE','take · break the door'],['PAGES','read collection']]:[['W A S D','move'],['Shift','run'],['Mouse','look'],['V','torch'],['F','take · break the door'],['Space','jump'],['O','read pages']]).map(([k,v])=>`<li><kbd>${k}</kbd><span>${v}</span></li>`).join('');
  $('fw-newland').hidden=true;for(const b of el.querySelectorAll('[data-multiplayer]'))b.hidden=true;
  const all=document.createElement('a');all.className='fw-link';all.href='/showroom-start.html';all.textContent='All games';el.querySelector('.fw-actions').append(all);},
 progress:record,
 // Nu Apple's workshop streams nearby models. The grove reuses its road's
 // geometry and materials, with the original surveyed courtyard placements.
 scenery(T,district,forest,bark,layout,mobile){
  const plan=G.worldPropsLayout?.courtyard,props=G.createDistrictProps?.(T,district);
  if(!plan||!props)return;
  const clear=district.clearGround;district.clearGround=(x,z)=>props.covers(x,z)||clear(x,z);
  const grove=new T.Group();grove.name='DimintorMan · courtyard';district.root.add(grove);
  const groups=forest.trees.map(()=>[]),ferns=[],dummy=new T.Object3D();
  function stamp(list,x,z,h,angle){
   dummy.position.set(x,-.09,z);dummy.rotation.set(0,angle,0);dummy.scale.setScalar(h);dummy.updateMatrix();list.push(dummy.matrix.clone());
  }
  function put(geo,mat,list){
   if(!list.length)return;
   const mesh=new T.InstancedMesh(geo,mat,list.length);
   list.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.receiveShadow=true;grove.add(mesh);
  }
  const free=(x,z,r)=>Math.abs(x-11.7)>3+r&&Math.abs(z+63.5)>2.5+r&&Math.hypot(x-plan.x,z-plan.z)>8.6+r&&
   !props.covers(x,z,r)&&!layout.landmarks.some(l=>Math.abs(x-l.x)<l.w/2+r+.6&&Math.abs(z-l.z)<l.d/2+r+1.8)&&
   !district.walls.some(w=>Math.abs(x-w[0])<w[2]/2+r&&Math.abs(z-w[1])<w[3]/2+r);
  for(const [i,t] of plan.trees.entries()){
   if(!free(t.x,t.z,.36))continue;
   const k=t.k==='cypress'?groups.length-1:i%2;
   stamp(groups[k],t.x,t.z,7.2*t.s/forest.trees[k].height,i*2.4);
   district.surfaces.push({minX:t.x-.2,maxX:t.x+.2,minZ:t.z-.2,maxZ:t.z+.2,bottom:-1,top:3.5*t.s,wall:true});
   for(let j=0;j<(mobile?3:7);j++){
    const a=i+j*2.4,r=.65+.23*j,x=t.x+r*Math.cos(a),z=t.z+r*Math.sin(a);
    if(free(x,z,.25))stamp(ferns,x,z,.65+.14*(j%4),a);
   }
  }
  groups.forEach((list,k)=>{const t=forest.trees[k];put(t.wood,t.woodMaterial||bark,list);put(t.foliage,t.material,list)});
  put(forest.fern.geometry,forest.fern.material,ferns);
  return {update:props.update,inspect:()=>({trees:groups.flat().length,ferns:ferns.length,props:props.inspect()})};
 },
 tick(dt){if(!over)time+=dt;},
 // The streets end in the dark. You are held at the edge and told so, now and then.
 edge(pos,core,south){const x=Math.max(core.minX+1.5,Math.min(core.maxX-1.5,pos.x)),z=Math.max(core.minZ+1.5,Math.min(south-1.6,pos.z));if(x===pos.x&&z===pos.z)return false;pos.x=x;pos.z=z;
  const now=performance.now();if(now-edgeAt>9000){edgeAt=now;o?.note('THE CITY ENDS HERE','There is no way out','ONLY THE PAGES');}return true;},
 end(won,pages){if(over||!o)return;const best=won&&(!book.best||time<book.best);over={won,pages,time};book.tries++;if(best)book.best=Math.round(time*10)/10;if(!won)book.most=Math.max(book.most,pages);else book.most=8;save();
  const el=$('hunt-over');el.className=won?'won':'lost';el.querySelector('.wl-kicker').textContent=won?'ALL EIGHT PAGES':'THE HUNT IS OVER';el.querySelector('.fw-name').textContent=won?'You got away':'He took you';
  el.querySelector('.fw-pitch').textContent=won?(best&&book.tries>1?'Your fastest yet. ':'')+'The door is down and the pages are home. He is still out there.':pages?`You had ${pages} of 8 pages. They are back in the streets.`:'He has your pages now.';
  el.querySelector('.hunt-facts').innerHTML=`<span>Time <b>${clock(time)}</b></span><span>Pages <b>${pages}/8</b></span><span>${record()}</span>`;
  setTimeout(()=>{o.unlock();el.hidden=false;void el.offsetWidth;el.classList.add('in');$('hunt-again').focus({preventScroll:true});},won?1500:900);},
 async again(){if(!over||busy||$('hunt-over').hidden)return;busy=true;const b=$('hunt-again');b.textContent='He is hiding…';o.lock();
  try{await o.again();}finally{const el=$('hunt-over');el.classList.remove('in');el.hidden=true;b.textContent='TRY AGAIN';over=null;time=0;busy=false;}}
};
addEventListener('DOMContentLoaded',()=>{$('hunt-again').addEventListener('click',()=>G.OpenWorldHunt.again());});
})(window);
