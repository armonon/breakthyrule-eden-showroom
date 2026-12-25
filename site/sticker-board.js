'use strict';
// The products page's dark stickerboard (site/backdrop.js) as a still backdrop behind one element: archive graphics
// printed as faint white bitmap dots on black. Used by the product page for pieces that open on their photographs.
window.btrStickerBoard=host=>{
 const graphics=(window.breakthyruleAssets?.graphics||[]).filter(item=>item.thumb);
 if(!host||host.querySelector('.sticker-board-bg'))return;
 host.classList.add('on-stickerboard');
 // Drawn off the page and shown as a layer's background: the product viewer looks for its own canvas in the host.
 const layer=document.createElement('div');layer.className='sticker-board-bg';layer.setAttribute('aria-hidden','true');host.prepend(layer);
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d');if(!ctx||!graphics.length)return;
 const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],rand=(a,b)=>a+Math.random()*(b-a);
 const pool=graphics.slice().sort(()=>Math.random()-.5);
 let sprites=[],timer=0;
 function dither(image){
  const c=document.createElement('canvas');c.width=c.height=96;
  const x=c.getContext('2d',{willReadFrequently:true});if(!x)return null;
  const k=Math.min(92/image.naturalWidth,92/image.naturalHeight),w=image.naturalWidth*k,h=image.naturalHeight*k;
  x.drawImage(image,(96-w)/2,(96-h)/2,w,h);
  const pixels=x.getImageData(0,0,96,96),data=pixels.data;
  // Only cut-out graphics: a picture that fills its square would print as a grey slab.
  let clear=0;for(const [px,py] of [[0,0],[95,0],[0,95],[95,95],[48,0],[0,48],[95,48],[48,95]])if(data[(py*96+px)*4+3]<24)clear++;
  if(clear<6)return null;
  let low=255,high=0;
  for(let i=0;i<data.length;i+=4)if(data[i+3]>24){const l=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;if(l<low)low=l;if(l>high)high=l;}
  const range=Math.max(80,high-low);
  for(let py=0;py<96;py++)for(let px=0;px<96;px++){
   const i=(py*96+px)*4,threshold=(BAYER[(py&3)*4+(px&3)]+.5)/16;
   if(data[i+3]/255<=threshold){data[i+3]=0;continue;}
   const light=Math.min(1,Math.max(0,(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722-low)/range));
   const value=light>threshold?0:255;data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
  }
  x.putImageData(pixels,0,0);return c;
 }
 function draw(){
  const W=host.clientWidth,H=host.clientHeight;if(!W||!H)return;
  // Two CSS pixels per backing pixel, as on the products page.
  canvas.width=Math.ceil(W/2);canvas.height=Math.ceil(H/2);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.imageSmoothingEnabled=false;
  for(const s of sprites){
   if(!s.bitmap)continue;
   ctx.save();ctx.translate(Math.round(s.x*W/2)*2,Math.round(s.y*H/2)*2);ctx.rotate(s.rot);ctx.globalAlpha=s.alpha;
   ctx.drawImage(s.bitmap,-s.size/2,-s.size/2,s.size,s.size);ctx.restore();
  }
  layer.style.backgroundImage='url('+canvas.toDataURL()+')';
 }
 function fill(sprite,tries=0){
  const item=pool.pop();if(!item||tries>10)return;
  const image=new Image();image.decoding='async';
  image.onload=()=>{let b=null;try{b=dither(image);}catch{}if(b){sprite.bitmap=b;draw();}else fill(sprite,tries+1);};
  image.onerror=()=>fill(sprite,tries+1);image.src=item.thumb;
 }
 const cols=3,rows=4;
 sprites=Array.from({length:cols*rows},(_,i)=>({x:((i%cols)+rand(.15,.85))/cols,y:(Math.floor(i/cols)+rand(.15,.85))/rows,size:rand(120,210),rot:rand(-.3,.3),alpha:rand(.07,.12),bitmap:null}));
 const begin=()=>sprites.forEach(s=>fill(s));
 'requestIdleCallback' in window?requestIdleCallback(begin,{timeout:2000}):setTimeout(begin,200);
 addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(draw,160);});
};
