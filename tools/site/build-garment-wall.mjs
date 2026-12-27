// Writes site/data/garment-wall.json: every garment cut-out (the 480 px copies in products/thumb/) once, for the
// product page's garment wall (site/garment-wall-shape.mjs). Sources: the store's garments (garment-catalog.js,
// linked to their product page, one picture each) and the archive cut-outs in site/data/product-gallery.json
// (front and back of the same piece count once). Each gets its main colour (hue, lightness) so the wall can lay
// them out as a colour wheel; that needs python3 with Pillow, and without it the wall keeps catalogue order.
//   node tools/site/build-garment-wall.mjs
// tools/ship.sh runs it.
import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';import vm from 'node:vm';import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const window={};vm.runInNewContext(read('garment-catalog.js'),{window,console});
const key=url=>{const m=/\/([^/?]+)\.(?:png|jpe?g|webp)(\?.*)?$/i.exec(url||'');return m?m[1].toLowerCase():null;};
const thumbOf=k=>k&&fs.existsSync(path.join(root,'products/thumb',k+'.webp'))?'/products/thumb/'+k+'.webp':null;
// A garment remade in 3D shows its new picture (images/remade/, tools/site/build-remade-stills.cjs) and turns in 3D under the pointer (`piece`).
// One scale for every piece (owner's request, 27 December 2026): a still and the turning shirt each fill their frame, so a tee was drawn
// larger than a crewneck. `fit` is how much smaller a piece is shown than its frame, so that all are in the scale of the widest (REF, in the
// models' own units: about a long sleeve with its arms out). Sizes are read from the bodies' files; the same stretch as `longer` in recreations.mjs.
const REF=32000,FRAME=360/408,pieces=JSON.parse(fs.readFileSync(path.join(root,'site/data/recreations.json'),'utf8')).items,bodyInfo=JSON.parse(fs.readFileSync(path.join(root,'site/data/gallery-bodies.json'),'utf8')),sizes={};
const sizeOf=body=>sizes[body]||=(()=>{const b=fs.readFileSync(path.join(root,bodyInfo[body].url)),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));let lo=[1e9,1e9],hi=[-1e9,-1e9];for(const n of j.nodes){if(n.mesh==null)continue;const s=n.scale||[1,1,1];for(const p of j.meshes[n.mesh].primitives){const a=j.accessors[p.attributes.POSITION];for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],a.min[i]*s[i]);hi[i]=Math.max(hi[i],a.max[i]*s[i]);}}}return[hi[0]-lo[0],hi[1]-lo[1]];})();
const fitOf=id=>{const p=pieces.find(x=>x.id===id),b=p&&bodyInfo[p.body];if(!b)return 1;const[w,t]=sizeOf(p.body),long=p.tall?Math.min(1.12,Math.max(.88,p.tall/(b.h/b.w))):1;return Math.min(1,+(Math.max(w,t*long*FRAME)/REF).toFixed(3));};
const still=id=>id&&fs.existsSync(path.join(root,'images/remade',id+'.webp'))?{piece:id,fit:fitOf(id),still:'/images/remade/'+id+'.webp?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'images/remade',id+'.webp'))).digest('hex').slice(0,8)}:{};
const remade=JSON.parse(read('site/data/recreations.json')).items,shown=new Set();
const items=[],seenThumb=new Set(),seenName=new Set(),byKey=new Map();
const usd=n=>typeof n==='number'?'$'+n:(n&&/^\$/.test(n)?n:'');
for(const g of window.showroomCollection||[]){
 if(g.available===false)continue;
 for(const img of g.images||[])byKey.set(key(img),g);
 const thumb=thumbOf(key(g.images?.[0]))||still(g.remade).still;if(!thumb||seenThumb.has(thumb))continue;
 seenThumb.add(thumb);seenName.add(g.name.toLowerCase());
 items.push({thumb,src:thumb.replace('/thumb/','/web/'),name:g.name,price:usd(g.price),href:'/product?item='+encodeURIComponent(g.slug),alt:g.imageAlt||g.name,...still(g.remade)});if(g.remade)shown.add(g.remade);
}
// Taken off the wall at the owner's request (26 December 2026); still in the gallery.
const OFF=new Set(['cave-painting-tee']);
// The shop's pieces go by collection and number now; the gallery's photos are still labelled with the working names (`was`).
const {PRODUCT_DESIGNS}=await import('../../labkit/product-options.mjs');for(const d of Object.values(PRODUCT_DESIGNS))if(d.was)seenName.add(d.was.toLowerCase());
const gallery=JSON.parse(read('site/data/product-gallery.json')).items||[];
for(const it of gallery){
 if(it.category!=='garments'||!it.thumb?.startsWith('/products/thumb/')||seenThumb.has(it.thumb))continue;
 const piece=remade.find(r=>r.photos.includes(it.id));if(piece&&shown.has(piece.id))continue;if(piece&&OFF.has(piece.id))continue;
 const g=byKey.get(key(it.src));if(g)continue; // the other side of a store garment already on the wall
 if(key(it.thumb)==='083-img_5474')continue; // the Bulletproof Tee again, black on black: it is already on the wall
 const named=/^(.*?) original product photograph$/.exec(it.alt||'')?.[1]||'';
 if(named&&seenName.has(named.toLowerCase()))continue;
 seenThumb.add(it.thumb);if(named)seenName.add(named.toLowerCase());
 items.push({thumb:it.thumb,src:it.src,name:named,price:'',href:'',alt:named?named+' from the Break Thy Rule archive':'A Break Thy Rule garment from the archive',...still(piece?.id)});if(piece)shown.add(piece.id);
}
// The gallery's other remade garments, which have no cut-out of their own.
for(const r of remade)if(!shown.has(r.id)&&!OFF.has(r.id)){const s=still(r.id);if(s.still)items.push({thumb:s.still,src:s.still,name:'',price:'',href:'',alt:'A Break Thy Rule garment from the archive',...s});}
// Shop garments first, then the archive's; within each, what has a 3D version before what has only a photo.
const place=it=>(it.href?0:2)+(it.piece?0:1);items.sort((a,b)=>place(a)-place(b));
// Pieces photographed lying on their side (the neck to the left) are turned upright on the wall: the same photos
// site/gallery-wall.js keeps in clockwisePhotos.
const SIDEWAYS=new Set(['100-img_6652','101-img_6653','war-tee-back']);
for(const it of items)if(SIDEWAYS.has(key(it.thumb)))it.turn=90;
// Main colour of each cut-out: its hue (the mean of its coloured pixels), lightness and chroma (how colourful it is
// overall); transparent pixels are ignored.
try{
 const py=`import sys,json,colorsys
from PIL import Image
out=[]
for f in json.load(sys.stdin):
  im=Image.open(f).convert('RGBA');im.thumbnail((64,64));px=[p for p in im.getdata() if p[3]>200]
  hs=[colorsys.rgb_to_hls(p[0]/255,p[1]/255,p[2]/255) for p in px]
  col=[h for h in hs if h[2]<.93 and h[2]>.07 and h[1]*(1-abs(2*h[2]-1))>.12]
  chroma=round(sum(h[2]*(1-abs(2*h[1]-1)) for h in hs)/max(1,len(hs)),3)
  if len(col)>len(hs)*.3:
    import math;x=sum(math.cos(h[0]*6.2832) for h in col);y=sum(math.sin(h[0]*6.2832) for h in col)
    out.append([round((math.atan2(y,x)/6.2832)%1,3),round(sum(h[1] for h in hs)/max(1,len(hs)),3),1,chroma])
  else:out.append([0,round(sum(h[1] for h in hs)/max(1,len(hs)),3),0,chroma])
print(json.dumps(out))`;
 const tones=JSON.parse(execFileSync('python3',['-W','ignore','-c',py],{input:JSON.stringify(items.map(i=>path.join(root,(i.still||i.thumb).split('?')[0]))),encoding:'utf8'}));
 items.forEach((it,n)=>{it.hue=tones[n][0];it.light=tones[n][1];it.colour=tones[n][2];it.chroma=tones[n][3];});
}catch(e){ // keep the colours worked out last time for pieces already on the wall
 console.warn('no new colours (python3 with Pillow needed):',e.message.split('\n')[0]);
 let before=[];try{before=JSON.parse(read('site/data/garment-wall.json')).items||[];}catch{}
 const old=new Map(before.map(b=>[b.thumb,b]));
 for(const it of items){const b=old.get(it.thumb);if(b)for(const k of ['hue','light','colour','chroma'])if(k in b)it[k]=b[k];}
}
const out=path.join(root,'site/data/garment-wall.json');
fs.writeFileSync(out,JSON.stringify({generated:'tools/site/build-garment-wall.mjs',items},null,0).replace(/\},\{/g,'},\n{')+'\n');
console.log('garment wall:',items.length,'garments ->',path.relative(root,out));
