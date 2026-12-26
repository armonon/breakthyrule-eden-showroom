'use strict';
// The library's west garden, where the old pavilion stood: a flagstone walk from the reading deck to the museum's portico,
// two stones wide like the garden's other paths and laid with them (garden.js; eden-photoreal.js swaps in the scanned rock).
window.createLibraryWalk=function(T,{stone,shape,stones,spots}){
 const hash=n=>{const t=Math.sin(n*127.1)*43758.5453;return t-Math.floor(t);},from=[-1.1,-3.5],to=[-5.7,-1],dx=to[0]-from[0],dz=to[1]-from[1],L=Math.hypot(dx,dz),n=Math.round(L/.85);spots.library=[];
 for(let i=0;i<=n;i++)for(const s of [-1,1]){const k=300+i*2+(s+1)/2,o=s*.44,slab=new T.Mesh(shape,stone);
  slab.position.set(from[0]+dx*i/n-dz/L*o+(hash(k)-.5)*.14,-.015,from[1]+dz*i/n+dx/L*o+(hash(k+40)-.5)*.14);slab.scale.set(.44+hash(k+80)*.12,1,.38+hash(k+120)*.1);slab.rotation.y=hash(k+160)*6.28;slab.receiveShadow=true;stones.add(slab);spots.library.push(slab);}
};
